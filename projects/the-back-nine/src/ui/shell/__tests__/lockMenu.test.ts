import { describe, expect, it } from 'vitest'
import { composeLockMenu } from '../lockMenu'
import { copy } from '../../copy'
import type { ResultSaveView } from '../../resultSave'

/**
 * The lock menu (Act 6 · RC2; plan 6, section 3.1): each state of the one save machine (`deriveResultSave`) gives its
 * word, its sentence and the actions it allows. Read-only gives no Save; a failed save offers retry; no vault yet opens
 * the save ceremony.
 */

const VIEWS: readonly ResultSaveView[] = [
  { kind: 'none' },
  { kind: 'first' },
  { kind: 'clean' },
  { kind: 'dirty' },
  { kind: 'saving' },
  { kind: 'failed', errorKey: 'saveErrorFailed' },
]
const actions = (save: ResultSaveView, readOnly = false, canBackUp = false) => composeLockMenu({ save, readOnly, canBackUp }).items.map((i) => i.action)

describe('lockMenu — each save state', () => {
  it('names the state on the bar, every state a word', () => {
    expect(VIEWS.map((save) => composeLockMenu({ save, readOnly: false, canBackUp: false }).word)).toEqual([
      copy.lockWordNotSaved,
      copy.lockWordNotSaved,
      copy.lockWordSaved,
      copy.lockWordUnsaved,
      copy.lockWordSaving,
      copy.lockWordNotSaved,
    ])
  })

  it('the page he prints is the last door in every state, a view-only tab included, and changes nothing else', () => {
    for (const save of VIEWS) {
      for (const readOnly of [false, true]) {
        const input = { save, readOnly, canBackUp: true }
        const without = composeLockMenu(input)
        expect(composeLockMenu({ ...input, summary: true })).toEqual({ ...without, items: [...without.items, { action: 'summary', label: 'Open your plan on paper' }] })
      }
    }
  })

  it('no vault yet: Keep, which opens the save ceremony', () => {
    const view = composeLockMenu({ save: { kind: 'first' }, readOnly: false, canBackUp: false })
    expect(view.items).toEqual([{ action: 'keep', label: copy.saveCta }])
    expect(view.sentence).toBe(copy.saveCtaHint)
  })

  // A plan can be saved while a fact is owed (the working-year cost is optional to the codec): its pages show "Still
  // needed" where the answer would be, so Keep names the plan (it does with an answer too).
  it('no vault yet: Keep reads "Save your plan", with a fact still owed or not', () => {
    const view = composeLockMenu({ save: { kind: 'first' }, readOnly: false, canBackUp: false, answerOwed: true })
    expect(view.items).toEqual([{ action: 'keep', label: 'Save your plan' }])
    expect(view.sentence).toBe(copy.saveCtaHint)
    expect(composeLockMenu({ save: { kind: 'first' }, readOnly: false, canBackUp: false, answerOwed: false }).items[0]?.label).toBe('Save your plan')
  })

  it('saved: nothing to save, and Back up where the tab can write', () => {
    expect(actions({ kind: 'clean' })).toEqual([])
    expect(actions({ kind: 'clean' }, false, true)).toEqual(['backup'])
    expect(composeLockMenu({ save: { kind: 'clean' }, readOnly: false, canBackUp: false }).sentence).toBe(copy.savedBadge)
  })

  it('unsaved changes: Save your changes', () => {
    expect(composeLockMenu({ save: { kind: 'dirty' }, readOnly: false, canBackUp: true }).items).toEqual([
      { action: 'save', label: copy.resaveCta },
      { action: 'backup', label: copy.backupDoorCta },
    ])
  })

  it('saving: no action while the write is in flight', () => {
    expect(actions({ kind: 'saving' }, false, true)).toEqual([])
    expect(composeLockMenu({ save: { kind: 'saving' }, readOnly: false, canBackUp: false }).sentence).toBe(copy.resavePending)
  })

  it('a failed save says why, as an alert, and offers retry with the backup beside it; the read-only refusal offers the reload a retry can’t replace', () => {
    const failed = composeLockMenu({ save: { kind: 'failed', errorKey: 'saveErrorFailed' }, readOnly: false, canBackUp: true })
    expect(failed.alert).toBe(true)
    expect(failed.sentence).toBe(copy.saveErrorFailed)
    // The backup stays in reach: a store emptied under the tab refuses every retry, and the file is the way out.
    expect(failed.items).toEqual([
      { action: 'retry', label: copy.exportRetry },
      { action: 'backup', label: copy.backupDoorCta },
    ])
    expect(actions({ kind: 'failed', errorKey: 'saveErrorFailed' }, false, false), 'no backup where the tab cannot make one').toEqual(['retry'])
    expect(actions({ kind: 'failed', errorKey: 'saveErrorReadOnly' })).toEqual(['reload'])
  })

  it('another plan is stored here now: Save a backup file, THEN Reload (the reload drops this tab’s plan), and never a retry', () => {
    const failed: ResultSaveView = { kind: 'failed', errorKey: 'saveErrorPlanChanged' }
    const view = composeLockMenu({ save: failed, readOnly: false, canBackUp: true })
    expect(view.alert).toBe(true)
    expect(view.sentence).toBe(copy.saveErrorPlanChanged)
    expect(view.items).toEqual([
      { action: 'backup', label: copy.backupDoorCta },
      { action: 'reload', label: copy.restoreRetry },
    ])
    expect(actions(failed)).toEqual(['reload'])
  })

  it('read-only gives no Save, in every state, and says why; Back up stays where a plan is saved: this tab may hold the last good copy', () => {
    for (const save of VIEWS) {
      const view = composeLockMenu({ save, readOnly: true, canBackUp: true })
      expect(view.items, save.kind).toEqual([{ action: 'backup', label: copy.backupDoorCta }])
      expect(actions(save, true, false), 'no plan saved: nothing to back up').toEqual([])
      expect(view.word).toBe(copy.lockWordViewOnly)
      expect(view.sentence).toBe(copy.saveErrorReadOnly)
    }
  })

  it('an answer that can’t be saved yet: no Save, and the reason', () => {
    const view = composeLockMenu({ save: { kind: 'none' }, readOnly: false, canBackUp: true })
    expect(view.items).toEqual([])
    expect(view.sentence).toBe(copy.lockNoneNote)
  })

  it('only a failure is an alert', () => {
    for (const save of VIEWS) expect(composeLockMenu({ save, readOnly: false, canBackUp: false }).alert, save.kind).toBe(save.kind === 'failed')
  })

  it('the backup re-offer (RC4, the old answer page’s door): its lead rides only beside its Back up', () => {
    const offered = composeLockMenu({ save: { kind: 'clean' }, readOnly: false, canBackUp: true, backupOffered: true })
    expect(offered.sentence).toBe(`${copy.savedBadge} ${copy.backupDoorLead}`)
    expect(offered.items.map((i) => i.action)).toEqual(['backup'])
    // No Back up (no vault): no lead promising one. A read-only tab has the Back up and its own sentence, never the lead.
    expect(composeLockMenu({ save: { kind: 'clean' }, readOnly: false, canBackUp: false, backupOffered: true }).sentence).toBe(copy.savedBadge)
    expect(composeLockMenu({ save: { kind: 'clean' }, readOnly: true, canBackUp: true, backupOffered: true }).sentence).toBe(copy.saveErrorReadOnly)
    // Not offered: the plain sentence.
    expect(composeLockMenu({ save: { kind: 'clean' }, readOnly: false, canBackUp: true }).sentence).toBe(copy.savedBadge)
  })
})
