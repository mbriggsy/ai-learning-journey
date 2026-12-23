/**
 * The one path to a reload over an app update. Two callers come through it: the update toast's "Refresh now"
 * (`UpdateToast.tsx`) and the door on the "a newer version saved this" faces (`NewerVersionDoor.tsx`).
 *
 * Neither caller skips the gate: {@link applyWhenReady} asks `readyToApplyUpdate` first, so no reload lands on a vault
 * write, on the Save ceremony or on unsaved typed work (`updateGate.ts`; the register's door entry, its NEGATIVE line).
 *
 * The vault session is a DYNAMIC import, as it was in the toast: the crypto and store chain stays out of the entry
 * bundle, and the database is never opened for a person who never presses either button.
 */
import { readyToApplyUpdate } from './updateGate'

/** What the two functions below touch outside themselves: the browser's service workers and the page's reload. A test
 *  hands in its own; the app never does. */
export interface UpdatePage {
  readonly workers: ServiceWorkerContainer | undefined
  readonly reload: () => void
}
const thisPage = (): UpdatePage => ({
  workers: navigator.serviceWorker as ServiceWorkerContainer | undefined,
  reload: () => window.location.reload(),
})

/** Asks the gate, then tells the waiting worker to take over. True when it did; false when the gate refused. */
export async function applyWhenReady(skipWaiting: () => void, page: UpdatePage = thisPage()): Promise<boolean> {
  const { getVaultSession } = await import('./vaultSession')
  const session = await getVaultSession()
  if (!(await readyToApplyUpdate(session))) return false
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
 * What the door's press came to. `reloading`: the page is on its way to the newer build. `held`: the gate refused, and
 * the person saves first. `none`: this address serves no build newer than the one on the page.
 */
export type NewerVersionOutcome = 'reloading' | 'held' | 'none'

/**
 * The door's press: bring the newer build, if this address has one.
 *
 * A plain reload is not enough. While a newer worker waits, the old worker serves the old page again, so the same face
 * comes back (the toast's "Later" leaves exactly that state). So the door looks for a waiting worker first, asks the
 * server for a newer one when none waits, and applies what it finds through the gate. It reloads plainly in two cases
 * only: no service worker serves this page at all (a dev build, or a browser without one), where a reload fetches the
 * server's own files; and a newer worker that took over without waiting, because no page was under the old one.
 */
export async function openNewerVersion(page: UpdatePage = thisPage()): Promise<NewerVersionOutcome> {
  const { workers, reload } = page
  const registration = await workers?.getRegistration()
  if (workers === undefined || registration === undefined) {
    reload()
    return 'reloading'
  }

  let found = registration.waiting !== null
  if (!found) {
    try {
      await registration.update()
    } catch {
      // The server did not answer. What is already here is all the door can offer.
    }
    const installing = registration.installing
    if (installing !== null) found = (await settled(installing)) !== 'redundant'
    else found = registration.waiting !== null
  }

  const waiting = registration.waiting
  if (waiting !== null) {
    const applied = await applyWhenReady(() => {
      // The library reloads a page whose worker changes, but only once its own "waiting" event has fired, about 200 ms
      // after the install. The door can be faster than that, so it listens for the change itself.
      workers.addEventListener('controllerchange', () => reload(), { once: true })
      waiting.postMessage({ type: 'SKIP_WAITING' })
    }, page)
    return applied ? 'reloading' : 'held'
  }
  if (found) {
    reload()
    return 'reloading'
  }
  return 'none'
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
