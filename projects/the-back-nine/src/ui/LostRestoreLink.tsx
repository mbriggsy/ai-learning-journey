import { entryCopy } from './entryCopy'
import { TextLink } from './kit/VaultCard'
import type { UnlockCopyKey } from './unlockCopy'

/**
 * The quiet way to the restore on the two cards where one credential is all that is left (`UnlockScreen` and
 * `RecoveryFlow` with `lost`). It stands before any attempt, and beside the refusal of that credential.
 *
 * It goes beside every other alert. `unlockDataDamaged` draws its own restore button, and one card never carries two. Over
 * a plan this build cannot decode the restore ends with nothing written, so the link would lead nowhere. The rest say to
 * reload, close a tab or try again.
 */
export function LostRestoreLink({ errorKey, onRestore }: { readonly errorKey: UnlockCopyKey | null; readonly onRestore: () => void }) {
  if (errorKey !== null && errorKey !== 'unlockWrongOnlyCredential') return null
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-body text-stone-600" data-lost-restore-link="">
      {entryCopy.lostRestorePrompt}
      <TextLink onClick={onRestore}>{entryCopy.coldStartRestoreAction}</TextLink>
    </p>
  )
}
