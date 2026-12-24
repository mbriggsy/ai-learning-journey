/**
 * src/ui/screens/profile/Notes.tsx: Profile → Notes: one box where he writes why a number is what it is
 * (`ScenarioDraft.planNotes`), saved with the plan.
 *
 * NO SAVE BUTTON OF ITS OWN. The box writes the plan when he leaves it, as every box in the app does, and the plan's own Save
 * holds it from there. A page Save would lose typed words on any menu press, because moving between pages asks nothing.
 * While the words on screen are not in the plan yet, the leave guard is up (`useUnsavedBufferHold`).
 *
 * NO RUN. `model.update` alone, never a drawer's Save, which asks for a new answer: no run reads the notes.
 *
 * His words are drawn as text, never as HTML, and kept as typed. Blank is absence.
 */
import { useState, type Ref } from 'react'
import { bufferMoved, useUnsavedBufferHold } from '@intake/unsavedBuffer'
import { PLAN_NOTES_MAX } from '@shared/nameBounds'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { PageFrame, TextArea } from '../../kit'

export function withPlanNotes(d: ScenarioDraft, text: string): ScenarioDraft {
  const { planNotes: _was, ...rest } = d
  return text.trim() === '' ? rest : { ...rest, planNotes: text }
}

export interface NotesProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly title: string
  readonly draft: ScenarioDraft
  readonly model: MemoryModel
  readonly readOnly: boolean
}

export function Notes({ headingRef, title, draft, model, readOnly }: NotesProps) {
  const saved = draft.planNotes ?? ''
  // What he is typing; null while the box shows the plan's own notes.
  const [typed, setTyped] = useState<string | null>(null)
  const text = typed ?? saved
  useUnsavedBufferHold(!readOnly && bufferMoved(text, saved))
  const commit = () => {
    if (typed !== null && typed !== saved) model.update((d) => withPlanNotes(d, typed))
    setTyped(null)
  }
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="profile-notes">
      <PageFrame bare title={title} headingRef={headingRef} intro={copy.planNotesIntro}>
        {readOnly ? (
          <p className="max-w-[48rem] text-body break-words whitespace-pre-wrap text-stone-900" data-plan-notes="">
            {saved === '' ? copy.planNotesNone : saved}
          </p>
        ) : (
          <div className="flex max-w-[48rem] flex-col gap-2">
            <TextArea label={copy.planNotesLabel} description={copy.planNotesHelp} value={text} maxLength={PLAN_NOTES_MAX} onChange={setTyped} onBlur={commit} />
            {text.length >= PLAN_NOTES_MAX ? (
              <p role="status" className="text-label text-stone-900" data-plan-notes-full="">
                {slots.planNotesFull(PLAN_NOTES_MAX)}
              </p>
            ) : null}
          </div>
        )}
      </PageFrame>
    </div>
  )
}
