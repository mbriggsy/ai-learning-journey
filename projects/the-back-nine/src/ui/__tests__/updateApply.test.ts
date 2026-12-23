import { afterEach, describe, expect, it, vi } from 'vitest'
import { openNewerVersion, type UpdatePage } from '../updateApply'
import { holdUpdateApply } from '../updateGate'

/**
 * The door's press (`openNewerVersion`): what it does with each state a page's service workers can be in. The workers
 * are fakes, so each arm states the browser's behaviour it stands for; the real thing is proved by hand in Chrome on a
 * built copy (the commit that added this file names the walk).
 */
const h = vi.hoisted(() => ({ isWriteInFlight: vi.fn(() => false), whenNoWriteInFlight: vi.fn(() => Promise.resolve()) }))
vi.mock('../vaultSession', () => ({
  getVaultSession: () => Promise.resolve({ isWriteInFlight: h.isWriteInFlight, whenNoWriteInFlight: h.whenNoWriteInFlight }),
}))

afterEach(() => {
  h.isWriteInFlight.mockClear()
})

/** A worker that records what it is told and can change state. */
function fakeWorker(state: ServiceWorkerState) {
  const listeners = new Set<() => void>()
  const worker = {
    state,
    postMessage: vi.fn(),
    addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
    become(next: ServiceWorkerState) {
      worker.state = next
      for (const fn of [...listeners]) fn()
    },
  }
  return worker
}
type FakeWorker = ReturnType<typeof fakeWorker>

/** A page under a worker (`controlled`), with a registration the test fills in. */
function fakePage(reg: { waiting?: FakeWorker | null; installing?: FakeWorker | null; active?: FakeWorker | null; update?: () => Promise<void> } | undefined, controlled = true) {
  const reload = vi.fn()
  const onControllerChange: Array<() => void> = []
  const registration =
    reg === undefined ? undefined : { waiting: reg.waiting ?? null, installing: reg.installing ?? null, active: reg.active ?? null, update: vi.fn(reg.update ?? (() => Promise.resolve())) }
  const workers = {
    controller: controlled ? {} : null,
    getRegistration: () => Promise.resolve(registration),
    addEventListener: (_type: string, fn: () => void) => onControllerChange.push(fn),
  }
  const page = { workers: workers as unknown as ServiceWorkerContainer, reload } satisfies UpdatePage
  return { page, reload, registration, controllerChanges: () => onControllerChange.forEach((fn) => fn()) }
}

describe('openNewerVersion: the press on the "a newer version saved this" door', () => {
  it('with no service worker at all it reloads the page, which fetches the server’s own files', async () => {
    const reload = vi.fn()
    expect(await openNewerVersion({ workers: undefined, reload })).toBe('reloading')
    expect(reload).toHaveBeenCalledTimes(1)

    const unregistered = fakePage(undefined)
    expect(await openNewerVersion(unregistered.page)).toBe('reloading')
    expect(unregistered.reload).toHaveBeenCalledTimes(1)
  })

  it('a WAITING worker is told to take over, and the page reloads when it does: never a plain reload, which the old worker would answer', async () => {
    const waiting = fakeWorker('installed')
    const f = fakePage({ waiting, active: fakeWorker('activated') })
    expect(await openNewerVersion(f.page)).toBe('reloading')
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(f.registration?.update).not.toHaveBeenCalled() // one is already here: no need to ask the server
    expect(f.reload).not.toHaveBeenCalled() // not yet: the old worker still answers this page
    f.controllerChanges()
    expect(f.reload).toHaveBeenCalledTimes(1)
  })

  it('PLANTED-FAIL: the gate refuses (a hold is open), so the waiting worker is NOT told to take over and nothing reloads', async () => {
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

  it('with none waiting it asks the server; a newer worker that installs and waits is applied the same way', async () => {
    const next = fakeWorker('installing')
    const f = fakePage({ active: fakeWorker('activated') })
    const reg = f.registration as unknown as { waiting: FakeWorker | null; installing: FakeWorker | null; update: ReturnType<typeof vi.fn> }
    reg.update.mockImplementation(() => {
      reg.installing = next // the browser found a newer sw.js and began installing it
      return Promise.resolve()
    })
    const pressed = openNewerVersion(f.page)
    await vi.waitFor(() => expect(reg.update).toHaveBeenCalledTimes(1))
    reg.installing = null
    reg.waiting = next
    next.become('installed')
    expect(await pressed).toBe('reloading')
    expect(next.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  })

  it('a newer worker that took over WITHOUT waiting (no page was under the old one) gets a plain reload', async () => {
    const next = fakeWorker('installing')
    const f = fakePage({ active: fakeWorker('activated') }, false)
    const reg = f.registration as unknown as { waiting: FakeWorker | null; installing: FakeWorker | null; active: FakeWorker | null; update: ReturnType<typeof vi.fn> }
    reg.update.mockImplementation(() => {
      reg.installing = next
      return Promise.resolve()
    })
    const pressed = openNewerVersion(f.page)
    await vi.waitFor(() => expect(reg.update).toHaveBeenCalledTimes(1))
    reg.installing = null
    reg.active = next
    next.become('activated')
    expect(await pressed).toBe('reloading')
    expect(f.reload).toHaveBeenCalledTimes(1)
    expect(next.postMessage).not.toHaveBeenCalled()
  })

  it('the server has nothing newer: it says so and does NOT reload into the same face again', async () => {
    const f = fakePage({ active: fakeWorker('activated') })
    expect(await openNewerVersion(f.page)).toBe('none')
    expect(f.registration?.update).toHaveBeenCalledTimes(1)
    expect(f.reload).not.toHaveBeenCalled()
  })

  it('a server that does not answer, or an install that fails, also ends on "none": no reload loop', async () => {
    const offline = fakePage({ active: fakeWorker('activated'), update: () => Promise.reject(new Error('offline')) })
    expect(await openNewerVersion(offline.page)).toBe('none')
    expect(offline.reload).not.toHaveBeenCalled()

    const broken = fakeWorker('redundant')
    const f = fakePage({ active: fakeWorker('activated'), installing: broken })
    expect(await openNewerVersion(f.page)).toBe('none')
    expect(f.reload).not.toHaveBeenCalled()
  })
})
