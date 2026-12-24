/**
 * THE ENTRY SLICE of the copy catalog — the words the first-load (entry) chunk renders, and nothing else:
 * `appTitle`, the PWA update toast, the cold-start frame and its three quote links, the passphrase reveal toggle,
 * the ask before a plan nothing can read is deleted, the whole unlock screen (its honesty-critical errors, keyed by `unlockCopy.ts`'s `UnlockCopyKey`, the read-only
 * notice and the reload affordance `AppErrorBoundary` shows), and the R13 `staticDisclosures` App's trailing caveat mounts.
 *
 * WHY IT IS ITS OWN FILE. `copy.ts` is ~100 KB of minified strings, and every module the entry graph imports ships in
 * the first-load JS. While the entry imported `copy.ts`, every feature's words were first-load bytes, though all but
 * these were read only behind the lazy `IntakeApp` / `RecoveryFlow` / `RestoreFlow` boundary — and the initial JS
 * crossed the 300 KiB byte budget then gating it (`verify:bundle`, retired 2026-11-22; CI run 42666885195; the register's *The whole copy catalog ships in the
 * entry JS…*). Now the entry graph imports THIS file only, and `copy.ts` rides the lazy chunks.
 *
 * ONE CATALOG STILL. `copy.ts` composes this slice into `copy` (spread last, so a key typed in both fails to compile),
 * so `copy`, `CopyKey`, every copyGuard sweep and every lazy surface see the whole catalog exactly as before. Lazy
 * code keeps reading these keys through `copy`; only entry-graph modules read `entryCopy` directly.
 *
 * THE OFFLINE NET. `AppErrorBoundary` catches a lazy chunk that fails to load (offline + an evicted cache, or version
 * skew after an update — insight 053). Its words must load WITH the entry, never behind the boundary it guards, and
 * living here is what guarantees that.
 *
 * ADDING A STRING. A string an entry-graph module renders goes HERE (the module imports `entryCopy`); every other
 * string goes in `copy.ts`. An entry-graph module must never import `copy.ts`: the build refuses it
 * (`scripts/entryChunkGuard.ts`, wired in `vite.config.ts`), because it would drag the whole catalog back into the
 * first-load JS. Content outranks bytes: never shorten a string to fit a budget (Briggsy, 2026-10-30).
 */

/** The entry graph's catalog keys — composed into `copy` (and so swept by copyGuard) by `copy.ts`. */
export const entryCopy = {
  appTitle: 'The Back Nine',
  // The plum mark beside the name (the shell's top bar, the stepper's header and, since Act 6 · RC19, the vault cards).
  shellMark: 'B9',
  // --- PWA update toast (prompt mode — the user chooses when) ---
  updateReady: 'A new version of B9 is ready. Refresh when you’re done.',
  updateReload: 'Refresh now',
  updateLater: 'Later',
  // Act 6 · RC19: the name of the toast stack's live region (Base UI's viewport), so no built-in word reads instead.
  updateRegionLabel: 'App updates',
  // The refused tap's reason (2026-09-03): the apply gate holds while a save is landing, the
  // ceremony is between commit and backup, or typed work is unsaved (the leave-page guard). One
  // line true on all three arms — "save first" is the remedy for each.
  updateHeld: 'Save what you’re working on first. Then press “Refresh now” again.',
  // --- the cold-start frame (R1 as the product's face; one calm entry) ---
  coldStartQuestion: 'Can we retire, and how do we do it best?',
  coldStartOrientation: 'B9 works out whether your money lasts, and when you can stop working. Setup has six steps. You can stop and come back.',
  coldStartPreflight:
    'Have your latest account statements, pay stubs and Social Security statements ready. Outside North Carolina, Florida and Pennsylvania, anyone under 65 also needs a health insurance quote.',
  // Act 6 · RC14: RightCapital's first button, which opens the new plan's names (the first-run stepper's start).
  coldStartBegin: 'Start a new plan',
  // A setup kept in this browser before its first Save (2026-12-19): the way back in, and the one way to drop it.
  coldStartResume: 'Pick up where you left off',
  coldStartResumeNote: 'Your entries are still in this browser, just as you left them.',
  coldStartStartOver: 'Start over',
  coldStartStartOverAsk: 'Start over and delete what you entered?',
  coldStartStartOverWarn: 'This deletes every entry kept in this browser. You can’t get them back.',
  coldStartStartOverYes: 'Delete and start over',
  coldStartStartOverNo: 'Keep my entries',
  coldStartUnreadable:
    'Your entries are still in this browser, but this version of B9 can’t open them. A newer version of B9 may open them.',
  // The read itself failed (2026-12-23): the entries may be whole, and a reload reads them again. Its button is `restoreRetry`.
  coldStartUnread: 'Your entries may still be in this browser, but B9 could not read them. Reload the page.',
  coldStartStartOverFailed: 'That didn’t work, and nothing was deleted. Try again.',
  // The quiet returning-user door on the brand-new user's first screen: a WIPED/evicted device
  // probes no-vault → ColdStart, so a saved backup is the only way back. Subordinate to Begin
  // (R11 — invited, never a nag); the button label matches the restore surface's own heading.
  coldStartRestorePrompt: 'Set this up before?',
  coldStartRestoreAction: 'Restore from your backup',
  // --- external resource links (R36: we never fetch these — the user reads the number off the
  //     site and types it in; each opens in a NEW TAB so the unsaved in-progress intake survives) ---
  linkGetQuote: 'Get a quote:',
  linkHealthcareGov: 'healthcare.gov',
  linkKffCalculator: 'KFF calculator',
  // The passphrase field's reveal toggle — the unlock screen reads it, and so does the save step's PassphraseStep.
  passphraseShow: 'Show',
  passphraseHide: 'Hide',

  // --- decrypt-on-return: the unlock screen ---
  unlockHeading: 'Welcome back',
  unlockIntro: 'Your plan is saved in this browser, encrypted. Enter your passphrase to open it.',
  unlockLabel: 'Passphrase',
  unlockButton: 'Open my plan',
  // Act 6 · RC19: the unlock card's link to the recovery flow, named as the page it opens is (`recoverHeading`).
  unlockForgot: 'Use your recovery word',
  restoringStatus: 'Opening your plan…',
  // The honesty-critical error copy (keys match unlockCopy.ts UnlockCopyKey).
  unlockWrongCredential:
    'That didn’t open it. Check for typos and look-alikes: a one and an l, a zero and an O. If your passphrase and your recovery word both fail here, the saved plan may be damaged. Then use your backup file in another browser.',
  // One credential is all this browser has left (2026-12-23): the stored record the other one opened was lost. The two faces
  // that say so (`UnlockScreen` and `RecoveryFlow` with `lost`) draw this one in place of `unlockWrongCredential`, whose
  // "both fail here" cannot happen there, and a quiet lead-in to `coldStartRestoreAction`.
  unlockLostRecoveryIntro:
    'Your plan is saved in this browser, encrypted. B9 can’t use your recovery word in this browser any more. Enter your passphrase to open your plan. B9 may then ask you to set a recovery word again.',
  unlockWrongOnlyCredential:
    'That didn’t open it. Check for typos and look-alikes: a one and an l, a zero and an O. If you’re sure you typed it right, the saved plan may be damaged. Then restore from your backup.',
  lostRestorePrompt: 'Have a backup file and the recovery word that opens it?',
  // The record this card's credential opens was lost while the card stood. A reload brings the card that can open the plan.
  unlockStoreChanged: 'The saved plan has changed. Reload the page to open it.',
  unlockDataDamaged:
    'B9 can’t read the plan saved in this browser. It looks damaged. Your backup file and your recovery word can bring back the plan in your backup.',
  // The plan decrypted whole and this build could not decode it (2026-12-23): not damage, so it never says so, and its
  // face carries the door to a newer version and never a restore.
  unlockDataUnopenable: 'This version of B9 can’t open the plan saved in this browser. A newer version of B9 may open it.',
  // Deleting a saved plan nothing can read, for good (2026-12-23, `StartNewPlan.tsx`): the quiet lead-in to the link, the one
  // ask, and its three refusals. The link and the heading are `coldStartBegin`; the button on `startNewChanged` is `restoreRetry`.
  startNewPrompt: 'Can’t use a backup file?',
  startNewAsk: 'Delete the saved plan and start a new one?',
  startNewWarn:
    'B9 can’t read the plan saved in this browser. If another tab still shows your plan, go to that tab first and save a backup file there. You can’t undo the delete. If you find a backup file later, restore it before you save a new plan here.',
  startNewNo: 'Keep the saved plan',
  startNewYes: 'Delete the saved plan',
  startNewOpenElsewhere:
    'Your plan is open in another tab, so B9 deleted nothing. In that tab, choose “Save a backup file”. That can also repair the saved plan. Then reload this page and open your plan. If it still doesn’t open, close that tab before you press “Delete the saved plan”.',
  startNewChanged: 'The saved plan has changed, so B9 deleted nothing. Reload the page to open it.',
  startNewFailed: 'That didn’t work, and B9 deleted nothing. Try again. If it fails again, reload the page.',
  unlockNewerVersion: 'A newer version of B9 saved this plan. Get the newer version to open it.',
  // The door under that sentence, `unlockDataUnopenable` and the cold start's `coldStartUnreadable` (`NewerVersionDoor.tsx`): its button,
  // the button's words while it looks, and the three ends that leave the person on the page. "Found none" is said only
  // when B9 asked and got an answer; a server that did not answer, or an install that broke, gets the last line.
  newerVersionGet: 'Get the newer version',
  newerVersionLooking: 'Looking for the newer version…',
  newerVersionHeld: 'Save what you’re working on first. Then press “Get the newer version” again.',
  newerVersionNone: 'B9 found no newer version here. B9 changed nothing.',
  newerVersionFailed: 'B9 could not get a newer version. Try again.',
  unlockNoVault: 'B9 can’t find a saved plan in this browser. Reload the page.',
  unlockOpenElsewhere: 'Your plan is open in another tab. Close it there, then try again.',
  // Read-only OPEN (the plan DID open; a second tab holds the writer). A calm standing
  // status, never an alarm — and it steers to RELOAD, not "close the other tab" (this tab
  // won't re-check until reloaded, so "close it there" would promise an edit it can't grant).
  // Renders as the ViewOnlyBanner's icon+WORD+text (color-blind law): the lead carries the
  // state word, so the body no longer repeats "view only" mid-sentence.
  unlockReadOnlyLead: 'View only',
  unlockReadOnly:
    'Your plan is open in another tab, so this tab can’t save changes. Once that tab is gone, reload this page to make changes here.',
  unlockGeneric: 'That didn’t work. Try again.',
  // The reload affordance. It is in the entry slice because `AppErrorBoundary` renders it when a lazy
  // chunk fails to load (insight 053), so it must load with the entry. Lazy surfaces read it through
  // `copy`: RestoreFlow's vault-exists arm, Result's read-only save refusal and IntakeApp's
  // 'restore-failed' phase (an unlocked plan that can't be re-opened onto the result). The vault on
  // disk is untouched; a reload re-runs the probe → unlock.
  restoreRetry: 'Reload the page',
} as const satisfies Record<string, string>

/**
 * Static disclosures — OUTSIDE the copyGuard's input by design (phase-2
 * cross-cutting #4 "surface-scoped"): the R13 honest-limits note is a mandatory
 * directive-shaped line ("You should ask a professional …") that must stay legal
 * while imperative mood stays banned in verdict/recommendation copy. The U7
 * copyGuard enumerates `copy`, never this object.
 */
export const staticDisclosures = {
  honestLimitsScope:
    'B9 gives you information. It isn’t legal, tax or investment advice.',
  honestLimitsValidate:
    'You should ask a professional before any big move you can’t undo.',
} as const satisfies Record<string, string>
