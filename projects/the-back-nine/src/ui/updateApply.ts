/**
 * The one module that reloads the page over an app update. Two callers come through it: the update toast's "Refresh
 * now" (`UpdateToast.tsx`) and the door on the "a newer version saved this" faces (`NewerVersionDoor.tsx`).
 *
 * EVERY reload here asks `readyToApplyUpdate` first, so none lands on a vault write, on the Save ceremony or on unsaved
 * typed work (`updateGate.ts`; the register's door entry, its NEGATIVE line). That holds for the plain reloads too:
 * the door's press waits on the server and on an install, and the person can move on while it does.
 *
 * The vault session is a DYNAMIC import, as it was in the toast: the crypto and store chain stays out of the entry
 * bundle, and the database is never opened for a person who never presses either button.
 */
import { readyToApplyUpdate } from './updateGate'

/** What this module touches outside itself: the browser's service workers, the page's reload, and one question of the
 *  address. A test hands in its own; the app never does. */
export interface UpdatePage {
  readonly workers: ServiceWorkerContainer | undefined
  readonly reload: () => void
  /** Whether a reload would bring a different build from the one on this page. It asks for the page's own address
   *  again (the active worker answers on a page it controls, the server on any other) and compares the entry script
   *  with this document's. It REJECTS when it could not ask. */
  readonly servesAnotherBuild: () => Promise<boolean>
}

const entryScript = (doc: Document): string | null => doc.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null

const thisPage = (): UpdatePage => ({
  workers: navigator.serviceWorker as ServiceWorkerContainer | undefined,
  reload: () => window.location.reload(),
  servesAnotherBuild: async () => {
    const response = await fetch('/', { cache: 'no-store' })
    if (!response.ok) throw new Error(`the address answered ${response.status}`)
    const served = entryScript(new DOMParser().parseFromString(await response.text(), 'text/html'))
    const mine = entryScript(document)
    return served !== null && mine !== null && served !== mine
  },
})

async function gateOpen(): Promise<boolean> {
  const { getVaultSession } = await import('./vaultSession')
  return readyToApplyUpdate(await getVaultSession())
}

/** Asks the gate, then tells the waiting worker to take over. True when it did; false when the gate refused. */
export async function applyWhenReady(skipWaiting: () => void, page: UpdatePage = thisPage()): Promise<boolean> {
  if (!(await gateOpen())) return false
  await reloadOnceActive(page)
  skipWaiting()
  return true
}

/** On the app's first-ever visit no service worker runs the page yet, and the library reloads only a page one runs: "Refresh
 *  now" did nothing there (found 2026-12-19, an update proved on a first visit). Nothing holds the new worker back there
 *  either, so it is usually taking over already, not waiting. The page reloads itself once that worker is active. */
async function reloadOnceActive({ workers, reload }: UpdatePage): Promise<void> {
  if (workers === undefined || workers.controller !== null) return
  const registration = await workers.getRegistration()
  const next = registration?.waiting ?? registration?.active
  if (next?.state === 'activated') reload()
  next?.addEventListener('statechange', () => {
    if (next.state === 'activated') reload()
  })
}

/**
 * What the door's press came to.
 * - `reloading`: the page is on its way to the newer build.
 * - `held`: the gate refused, and the person saves first.
 * - `none`: B9 asked, and a reload would bring the same build that is on the page.
 * - `failed`: B9 could not ask (the server did not answer), or a newer build was found and did not install. Never
 *   reported as `none`: "found no newer version" is a claim about the address, and here nothing was learned.
 */
export type NewerVersionOutcome = 'reloading' | 'held' | 'none' | 'failed'

/**
 * The door's press: bring the newer build, if this address has one.
 *
 * A plain reload is not enough. While a newer worker waits, the old worker serves the old page again, so the same face
 * comes back (the toast's "Later" leaves exactly that state). So the door looks for a waiting worker first, asks the
 * server for a newer one when none waits, and applies what it finds through the gate.
 *
 * With nothing waiting, one question is left: would a reload bring a different build? It would when the newer worker
 * is already the active one and this page is simply older (a tab left open across an update, or a page no worker
 * controls), and when no service worker serves the page at all (a dev build). Then the door reloads, through the gate.
 * Only when the answer is no does it say there is nothing newer.
 */
export async function openNewerVersion(page: UpdatePage = thisPage()): Promise<NewerVersionOutcome> {
  const { workers, reload } = page
  const registration = await workers?.getRegistration()
  let asked = true

  if (workers !== undefined && registration !== undefined) {
    if (registration.waiting === null) {
      try {
        await registration.update()
      } catch {
        asked = false // the server did not answer: whatever is found below, "nothing newer" is not known
      }
      const installing = registration.installing
      if (installing !== null && (await settled(installing)) === 'redundant') return 'failed'
    }
    const waiting = registration.waiting
    if (waiting !== null) {
      const applied = await applyWhenReady(() => {
        // The library reloads a page whose worker changes, but only once its own "waiting" event has fired, about
        // 200 ms after the install. The door can be faster than that, so it listens for the change itself.
        workers.addEventListener('controllerchange', () => reload(), { once: true })
        waiting.postMessage({ type: 'SKIP_WAITING' })
      }, page)
      return applied ? 'reloading' : 'held'
    }
  }

  let another: boolean
  try {
    another = await page.servesAnotherBuild()
  } catch {
    return 'failed'
  }
  if (!another) return asked ? 'none' : 'failed'
  if (!(await gateOpen())) return 'held'
  reload()
  return 'reloading'
}

/** Waits until a worker that is installing has finished, one way or the other, and gives the state it reached. */
function settled(worker: ServiceWorker): Promise<ServiceWorkerState> {
  return new Promise((resolve) => {
    if (worker.state !== 'installing') return resolve(worker.state)
    const onChange = (): void => {
      if (worker.state === 'installing') return
      worker.removeEventListener('statechange', onChange)
      resolve(worker.state)
    }
    worker.addEventListener('statechange', onChange)
  })
}
