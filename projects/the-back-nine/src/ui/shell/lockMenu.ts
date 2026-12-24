/**
 * src/ui/shell/lockMenu.ts: the top bar's lock menu, composed from the one save machine (plan
 * docs/plans/6-rightcapital-ui-plan.md, section 3.1, "The lock menu"). Pure: it reads `deriveResultSave`'s view
 * (`src/ui/resultSave.ts`), never the disk, so the menu, the answer page's save slot and the unload guard can never
 * disagree about what is saved.
 *
 * The lock's own word is the plan's save state, on the bar at all times (a state is never hidden inside a menu); the
 * menu adds the state's sentence and the actions that state allows:
 * - no vault yet: Keep, which opens the save ceremony ("Save your plan", whether or not a fact is owed and an answer
 *   shows);
 * - saved: nothing to save (Back up where the tab can write);
 * - unsaved changes: Save your changes;
 * - saving: nothing (the write is in flight);
 * - save failed: the failure's sentence, as an alert, and Try again with Back up beside it (a connection
 *   closed under the tab refuses every retry, and the file is then the only way to keep this tab's plan);
 *   or Reload alone, where the refusal says only a reload can save here: a retry would re-refuse, insight 054. Where
 *   another plan is stored here now, or none is (`saveErrorPlanChanged`), it is Back up, then Reload: the reload drops this tab's plan, so the file comes first;
 * - read-only (a second tab holds the plan): the reason, no Save, and Back up. The file is built from the plan this tab
 *   holds and writes nothing here, and if the stored plan has gone bad this may be the last good copy (2026-12-23);
 * - not saveable (an answer missing facts): the reason, and no Save.
 * Every state ends with the door to Summary, the page he prints (`summary`).
 * Lock itself is left out: the app has no in-session lock today, and a dead control is never drawn. Since RC4 the menu is
 * also the old answer page's backup door: on a returning, writable session with no backup file on record its sentence
 * says so beside Back up.
 */
import { copy } from '../copy'
import type { ResultSaveView } from '../resultSave'

export type LockMenuAction = 'keep' | 'save' | 'retry' | 'reload' | 'backup' | 'summary'

export interface LockMenuItem {
  readonly action: LockMenuAction
  readonly label: string
}

export interface LockMenuView {
  /** The state the bar names, for tests and the e2e harness (`data-save-state`). */
  readonly state: ResultSaveView['kind'] | 'view-only'
  /** The lock's own word on the bar. */
  readonly word: string
  /** The state's sentence, first in the menu. */
  readonly sentence: string
  /** The sentence is a failure: it is spoken as an alert. */
  readonly alert: boolean
  readonly items: readonly LockMenuItem[]
}

export interface LockMenuInput {
  readonly save: ResultSaveView
  readonly readOnly: boolean
  /** A vault exists in this session: the existing backup step can run, in a read-only tab too. */
  readonly canBackUp: boolean
  /** The re-offer (RC4, the old answer page's backup door): a returning, writable session with no backup file on record.
   *  The menu says so after the state's sentence, beside its Back up. */
  readonly backupOffered?: boolean
  /** The plan still owes a fact, so its pages show no answer (`answerOwed`): Keep then names the plan, never "this
   *  answer". */
  readonly answerOwed?: boolean
  /** The door to Summary, the page he prints: last in every state, since a copy on paper needs no saved plan. */
  readonly summary?: boolean
}

export function composeLockMenu({ summary = false, ...input }: LockMenuInput): LockMenuView {
  const view = saveMenu(input)
  return summary ? { ...view, items: [...view.items, { action: 'summary', label: copy.lockMenuSummary }] } : view
}

function saveMenu({ save, readOnly, canBackUp, backupOffered = false, answerOwed = false }: Omit<LockMenuInput, 'summary'>): LockMenuView {
  const backup: readonly LockMenuItem[] = canBackUp ? [{ action: 'backup', label: copy.backupDoorCta }] : []
  // The re-offer's lead rides only where its Back up does (a promise with its door, insight 100).
  const offered = (sentence: string): string => (backupOffered && backup.length > 0 ? `${sentence} ${copy.backupDoorLead}` : sentence)
  // A read-only tab derives `none` (resultSave.ts), the same as an answer that can't be saved: the reason differs.
  if (readOnly) return { state: 'view-only', word: copy.lockWordViewOnly, sentence: copy.saveErrorReadOnly, alert: false, items: backup }
  switch (save.kind) {
    case 'none':
      return { state: 'none', word: copy.lockWordNotSaved, sentence: copy.lockNoneNote, alert: false, items: [] }
    case 'first':
      return { state: 'first', word: copy.lockWordNotSaved, sentence: copy.saveCtaHint, alert: false, items: [{ action: 'keep', label: answerOwed ? copy.saveCtaPlan : copy.saveCta }] }
    case 'clean':
      return { state: 'clean', word: copy.lockWordSaved, sentence: offered(copy.savedBadge), alert: false, items: backup }
    case 'dirty':
      return { state: 'dirty', word: copy.lockWordUnsaved, sentence: offered(copy.resaveHint), alert: false, items: [{ action: 'save', label: copy.resaveCta }, ...backup] }
    case 'saving':
      return { state: 'saving', word: copy.lockWordSaving, sentence: copy.resavePending, alert: false, items: [] }
    case 'failed': {
      const reload: LockMenuItem = { action: 'reload', label: copy.restoreRetry }
      return {
        state: 'failed',
        word: copy.lockWordNotSaved,
        sentence: copy[save.errorKey],
        alert: true,
        items:
          save.errorKey === 'saveErrorPlanChanged'
            ? [...backup, reload]
            : save.errorKey === 'saveErrorReadOnly'
              ? [reload]
              : [{ action: 'retry', label: copy.exportRetry }, ...backup],
      }
    }
    default: {
      const _exhaustive: never = save
      throw new Error(`composeLockMenu: unmapped save view ${String(_exhaustive)}`)
    }
  }
}
