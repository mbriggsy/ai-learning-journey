import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyWhenReady, openNewerVersion, type UpdatePage } from '../updateApply'
import { holdUpdateApply } from '../updateGate'

/**
 * The door's press (`openNewerVersion`) and the gated apply both callers share (`applyWhenReady`): what each does with
 * every state a page's service workers can be in. The workers are fakes that follow a real worker's life in order
 * (installing, installed and waiting, activating, activated), and their listeners are kept by event name. The real
 * thing was proved by hand in Chromium on two builds swapped under one address (the register's closed door entry).
 */
const h = vi.hoisted(() => ({ isWriteInFlight: vi.fn(() => false), whenNoWriteInFlight: vi.fn(() => Promise.resolve()) }))
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ isWriteInFlight: h.isWriteInFlight, whenNoWriteInFlight: h.whenNoWriteInFlight }),
}))

afterEach(() => {
  h.isWriteInFlight.mockClear()
})

type Listeners = Map<string, Set<() => void>>
const listen = (all: Listeners) => (type: string, fn: () => void) => void (all.get(type) ?? all.set(type, new Set()).get(type))?.add(fn)
const fire = (all: Listeners, type: string) => [...(all.get(type) ?? [])].forEach((fn) => fn())

/** A worker that records what it is told and can change state. */
function fakeWorker(state: ServiceWorkerState) {
  const listeners: Listeners = new Map()
  const worker = {
    state,
    postMessage: vi.fn(),
    addEventListener: listen(listeners),
    removeEventListener: (type: string, fn: () => void) => void listeners.get(type)?.delete(fn),
    become(next: ServiceWorkerState) {
      worker.state = next
      fire(listeners, 'statechange')
    },
  }
  return worker
}
type FakeWorker = ReturnType<typeof fakeWorker>
interface FakeRegistration {
  waiting: FakeWorker | null
  installing: FakeWorker | null
  active: FakeWorker | null
  update: ReturnType<typeof vi.fn<() => Promise<void>>>
}

/** A page under a worker (`controlled`) or not, a registration the test fills in, and the address's answer to "would a
 *  reload bring another build?" (`another`; an Error stands for an address that did not answer). */
function fakePage(reg: Partial<Omit<FakeRegistration, 'update'>> | undefined, opts: { controlled?: boolean; another?: boolean | Error } = {}) {
  const reload = vi.fn()
  const containerListeners: Listeners = new Map()
  const registration: FakeRegistration | undefined =
    reg === undefined ? undefined : { waiting: reg.waiting ?? null, installing: reg.installing ?? null, active: reg.active ?? null, update: vi.fn(() => Promise.resolve()) }
  const workers = {
    controller: (opts.controlled ?? true) ? {} : null,
    getRegistration: () => Promise.resolve(registration),
    addEventListener: listen(containerListeners),
  }
  const another = opts.another ?? false
  const servesAnotherBuild = vi.fn(() => (another instanceof Error ? Promise.reject(another) : Promise.resolve(another)))
  const page = { workers: workers as unknown as ServiceWorkerContainer, reload, servesAnotherBuild } satisfies UpdatePage
  return { page, reload, registration: registration as FakeRegistration, servesAnotherBuild, controllerChanges: () => fire(containerListeners, 'controllerchange') }
}

describe('openNewerVersion: a worker is waiting (the state the toast’s "Later" leaves)', () => {
  it('tells it to take over, and reloads when it does: never a plain reload, which the old worker would answer', async () => {
    const waiting = fakeWorker('installed')
    const f = fakePage({ waiting, active: fakeWorker('activated') })
    expect(await openNewerVersion(f.page)).toBe('reloading')
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(f.registration.update).not.toHaveBeenCalled() // one is already here: no need to ask the server
    expect(f.reload).not.toHaveBeenCalled() // not yet: the old worker still answers this page
    f.controllerChanges()
    expect(f.reload).toHaveBeenCalledTimes(1)
  })

  it('PLANTED-FAIL: the gate refuses (a hold is open), so the worker is NOT told to take over and nothing reloads', async () => {
    const waiting = fakeWorker('installed')
    const f = fakePage({ waiting, active: fakeWorker('activated') })
    const release = holdUpdateApply()
    try {
      expect(await openNewerVersion(f.page)).toBe('held')
      expect(h.isWriteInFlight).toHaveBeenCalled() // the gate was asked
      expect(waiting.postMessage).not.toHaveBeenCalled()
      f.controllerChanges() // no listener was armed either
      expect(f.reload).not.toHaveBeenCalled()
    } finally {
      release()
    }
    // The hold gone, the same press applies: the hold, and nothing else, stopped it.
    expect(await openNewerVersion(f.page)).toBe('reloading')
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  })

  it('on a page NO worker controls there is no controller to change: the page reloads when the waiting worker is active', async () => {
    const waiting = fakeWorker('installed')
    const f = fakePage({ waiting, active: fakeWorker('activated') }, { controlled: false })
    expect(await openNewerVersion(f.page)).toBe('reloading')
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(f.reload).not.toHaveBeenCalled()
    waiting.become('activating')
    expect(f.reload).not.toHaveBeenCalled()
    waiting.become('activated')
    expect(f.reload).toHaveBeenCalledTimes(1)
  })
})

describe('openNewerVersion: nothing waits, so it asks the server', () => {
  it('a newer worker that installs and waits is applied the same way', async () => {
    const next = fakeWorker('installing')
    const f = fakePage({ active: fakeWorker('activated') })
    f.registration.update.mockImplementation(() => {
      f.registration.installing = next // the browser found a newer sw.js and began installing it
      return Promise.resolve()
    })
    const pressed = openNewerVersion(f.page)
    await vi.waitFor(() => expect(f.registration.update).toHaveBeenCalledTimes(1))
    f.registration.installing = null
    f.registration.waiting = next
    next.become('installed')
    expect(await pressed).toBe('reloading')
    expect(next.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    f.controllerChanges()
    expect(f.reload).toHaveBeenCalledTimes(1)
  })

  it('on a page no worker controls, the newer worker goes installed, activating, activated by itself, and the reload comes at activated', async () => {
    const next = fakeWorker('installing')
    const f = fakePage({ active: fakeWorker('activated') }, { controlled: false })
    f.registration.update.mockImplementation(() => {
      f.registration.installing = next
      return Promise.resolve()
    })
    const pressed = openNewerVersion(f.page)
    await vi.waitFor(() => expect(f.registration.update).toHaveBeenCalledTimes(1))
    // A real worker always passes through `installed`, with the registration's `waiting` set, before it activates.
    f.registration.installing = null
    f.registration.waiting = next
    next.become('installed')
    expect(await pressed).toBe('reloading')
    expect(f.reload).not.toHaveBeenCalled()
    f.registration.waiting = null
    f.registration.active = next
    next.become('activating')
    expect(f.reload).not.toHaveBeenCalled()
    next.become('activated')
    expect(f.reload).toHaveBeenCalledTimes(1)
  })

  it('the server has nothing newer and a reload would bring this same build: it says so and does NOT reload into the same face', async () => {
    const f = fakePage({ active: fakeWorker('activated') })
    expect(await openNewerVersion(f.page)).toBe('none')
    expect(f.registration.update).toHaveBeenCalledTimes(1)
    expect(f.servesAnotherBuild).toHaveBeenCalledTimes(1)
    expect(f.reload).not.toHaveBeenCalled()
  })

  it('the newer worker is ALREADY active and this page is simply older (a tab left open across an update): it reloads, never "none"', async () => {
    const f = fakePage({ active: fakeWorker('activated') }, { another: true })
    expect(await openNewerVersion(f.page)).toBe('reloading')
    expect(h.isWriteInFlight).toHaveBeenCalled() // through the gate
    expect(f.reload).toHaveBeenCalledTimes(1)
  })

  it('PLANTED-FAIL: that plain reload asks the gate too: with a hold open nothing reloads', async () => {
    const f = fakePage({ active: fakeWorker('activated') }, { another: true })
    const release = holdUpdateApply()
    try {
      expect(await openNewerVersion(f.page)).toBe('held')
      expect(f.reload).not.toHaveBeenCalled()
    } finally {
      release()
    }
  })

  it('a server that does not answer is "failed", never "none": nothing was learned about the address', async () => {
    const f = fakePage({ active: fakeWorker('activated') })
    f.registration.update.mockRejectedValue(new Error('offline'))
    expect(await openNewerVersion(f.page)).toBe('failed') // the old worker still answers the page, so the builds match
    expect(f.reload).not.toHaveBeenCalled()

    const dark = fakePage({ active: fakeWorker('activated') }, { another: new Error('no answer') })
    expect(await openNewerVersion(dark.page)).toBe('failed')
    expect(dark.reload).not.toHaveBeenCalled()
  })

  it('a newer worker that was found and failed to install is "failed", never "none"', async () => {
    const f = fakePage({ active: fakeWorker('activated'), installing: fakeWorker('redundant') })
    expect(await openNewerVersion(f.page)).toBe('failed')
    expect(f.servesAnotherBuild).not.toHaveBeenCalled()
    expect(f.reload).not.toHaveBeenCalled()
  })
})

describe('openNewerVersion: no service worker serves the page (a dev build, or a browser without one)', () => {
  it('reloads when the address now serves another build, through the gate', async () => {
    const reload = vi.fn()
    expect(await openNewerVersion({ workers: undefined, reload, servesAnotherBuild: () => Promise.resolve(true) })).toBe('reloading')
    expect(reload).toHaveBeenCalledTimes(1)

    const unregistered = fakePage(undefined, { another: true })
    expect(await openNewerVersion(unregistered.page)).toBe('reloading')
    expect(unregistered.reload).toHaveBeenCalledTimes(1)
  })

  it('says "none" when it serves this same build, where a reload would only bring the same face back', async () => {
    const reload = vi.fn()
    expect(await openNewerVersion({ workers: undefined, reload, servesAnotherBuild: () => Promise.resolve(false) })).toBe('none')
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('applyWhenReady: the gated apply the toast and the door share', () => {
  it('PLANTED-FAIL: with a hold open it never calls skipWaiting; with none it does, once', async () => {
    const skipWaiting = vi.fn()
    const f = fakePage({ waiting: fakeWorker('installed'), active: fakeWorker('activated') })
    const release = holdUpdateApply()
    expect(await applyWhenReady(skipWaiting, f.page)).toBe(false)
    expect(skipWaiting).not.toHaveBeenCalled()
    release()
    expect(await applyWhenReady(skipWaiting, f.page)).toBe(true)
    expect(skipWaiting).toHaveBeenCalledTimes(1)
  })

  it('on a page no worker controls it reloads at once when the newer worker is already active (the first-visit case, insight 222)', async () => {
    const f = fakePage({ active: fakeWorker('activated') }, { controlled: false })
    expect(await applyWhenReady(() => {}, f.page)).toBe(true)
    expect(f.reload).toHaveBeenCalledTimes(1)
  })
})
