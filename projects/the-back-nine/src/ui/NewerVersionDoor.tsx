import { useState } from 'react'
import { entryCopy } from './entryCopy'
import { Button } from './kit/Button'
import { openNewerVersion, type NewerVersionOutcome } from './updateApply'

/** How long the button may stay on its busy words. A server that takes the request and never answers would hold it
 *  for good; past this the door says it could not look, and the button can be pressed again. */
const LOOK_LIMIT_MS = 30_000

/**
 * The door on every face that says a newer version of B9 may open what this one cannot: the unlock, recovery and
 * restore faces (`unlockNewerVersion`), the plan the unlock and recovery faces cannot decode (`unlockDataUnopenable`)
 * and the cold start's kept setup (`coldStartUnreadable`). Before it, those faces
 * named an update and gave no way to it (insight 054: a face that names a remedy carries the control for it).
 *
 * It is drawn BESIDE the face's sentence, never inside its alert: the sentence is the refusal, the door is the way on.
 * The press and its ends live in `openNewerVersion` (`updateApply.ts`); this is the button and the line under it.
 * On the cold start it is the card's main button (`variant="primary"`): the only other one there deletes the entries.
 */
export function NewerVersionDoor({ variant = 'secondary' }: { readonly variant?: 'primary' | 'secondary' }) {
  const [state, setState] = useState<'idle' | 'looking' | Exclude<NewerVersionOutcome, 'reloading'>>('idle')

  const press = (): void => {
    if (state === 'looking') return
    setState('looking')
    const limit = new Promise<'failed'>((resolve) => setTimeout(() => resolve('failed'), LOOK_LIMIT_MS))
    void Promise.race([openNewerVersion(), limit]).then(
      // On `reloading` the button keeps its busy words until the page goes.
      (outcome) => {
        if (outcome !== 'reloading') setState(outcome)
      },
      () => setState('failed'),
    )
  }

  const line =
    state === 'held' ? entryCopy.newerVersionHeld : state === 'none' ? entryCopy.newerVersionNone : state === 'failed' ? entryCopy.newerVersionFailed : null

  return (
    <div className="flex flex-col items-start" data-newer-version-door="">
      <Button variant={variant} aria-disabled={state === 'looking'} onClick={press}>
        {state === 'looking' ? entryCopy.newerVersionLooking : entryCopy.newerVersionGet}
      </Button>
      {/* Always mounted and filled later, so a screen reader hears the line when it lands (a region that mounts already
          filled may say nothing). Empty, it takes no room and stays in the page for the reader. */}
      <p role="status" className="text-label text-stone-900 not-empty:mt-2">
        {line}
      </p>
    </div>
  )
}
