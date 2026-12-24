/**
 * src/ui/screens/profile/drawers/PassedSection.tsx: the foot of a person's drawer: one quiet line, "Sam has passed", that opens
 * three questions in place. They ride the drawer's own buffer, so its Save writes them and its Cancel drops them. Once marked,
 * the questions stand open with "Undo" under them.
 */
import { useEffect, useRef } from 'react'
import type { ScenarioDraft } from '@store/memoryModel'
import { Button, ChoiceGroup, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { Fact } from './Fact'
import type { FieldErrors } from './drawerSave'
import { asksStartedAge, cardsGoingBack, FRESH_PASSED, type PassedField, type PassedForm } from './passedFields'

const YES_NO = [
  { value: 'yes', label: copy.profileYes },
  { value: 'no', label: copy.profileNo },
] as const

export interface PassedSectionProps {
  readonly draft: ScenarioDraft
  readonly index: 0 | 1
  readonly form: PassedForm | undefined
  /** Marked in the saved plan already, so the section offers Undo. */
  readonly marked: boolean
  readonly readOnly: boolean
  readonly errors: FieldErrors<PassedField>
  readonly onChange: (field: PassedField, next: PassedForm | undefined) => void
}

export function PassedSection({ draft, index, form, marked, readOnly, errors, onChange }: PassedSectionProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const opened = useRef(false)
  useEffect(() => {
    if (!opened.current || form === undefined) return
    opened.current = false
    heading.current?.focus()
  }, [form])
  const named = tablePerson(draft, index, 0, 0)
  // Someone with no name typed reads “you” on this card until the mark says which one is left.
  const who = named.you ? { label: copy.passedThisPerson, mid: copy.passedThisPersonMid } : named
  const title = slots.passedLine(who.label)
  if (form === undefined) {
    if (readOnly) return null
    return (
      <div className="border-t border-stone-300 pt-4">
        {marked ? <p role="status" className="pb-2 text-body text-stone-900">{copy.passedUndoOnSave}</p> : null}
        <Button
          variant="quiet"
          size="sm"
          onClick={() => {
            opened.current = true
            onChange('passedYear', FRESH_PASSED)
          }}
          data-passed-open=""
        >
          {title}
        </Button>
      </div>
    )
  }
  const set = (field: PassedField, patch: Partial<PassedForm>) => onChange(field, { ...form, ...patch })
  const back = cardsGoingBack(draft)
  return (
    <section className="flex flex-col gap-4 border-t border-stone-300 pt-6" aria-labelledby="passed-title" data-passed="">
      <h3 id="passed-title" ref={heading} tabIndex={-1} className="text-body font-medium text-stone-900 outline-none">
        {title}
      </h3>
      <Fact stamp="passed">
        <WholeInput
          label={copy.passedYearLabel}
          value={form.year}
          invalidMessage={copy.profileInvalidYear}
          readOnly={readOnly}
          {...(errors.passedYear !== undefined ? { error: errors.passedYear } : {})}
          onCommit={(year) => set('passedYear', { year })}
        />
      </Fact>
      <div className="flex flex-col gap-1">
        <ChoiceGroup<'yes' | 'no'>
          legend={slots.passedStartedLegend(who.mid)}
          name="passed-started"
          items={YES_NO}
          value={form.started === undefined ? null : form.started ? 'yes' : 'no'}
          disabled={readOnly}
          {...(errors.passedStarted !== undefined ? { error: errors.passedStarted } : {})}
          onValueChange={(v) => set('passedStarted', { started: v === 'yes' })}
        />
      </div>
      {asksStartedAge(draft, index, form) ? (
        <WholeInput
          label={slots.passedStartedAgeLabel(who.mid)}
          value={form.startedAge}
          invalidMessage={copy.profileInvalidAge}
          readOnly={readOnly}
          {...(errors.passedStartedAge !== undefined ? { error: errors.passedStartedAge } : {})}
          onCommit={(startedAge) => set('passedStartedAge', { startedAge })}
        />
      ) : null}
      <WholeInput
        label={copy.passedSurvivorAgeLabel}
        description={copy.passedSurvivorAgeHelp}
        value={form.survivorStartAge}
        invalidMessage={copy.profileInvalidAge}
        readOnly={readOnly}
        {...(errors.passedSurvivorAge !== undefined ? { error: errors.passedSurvivorAge } : {})}
        onCommit={(survivorStartAge) => set('passedSurvivorAge', { survivorStartAge })}
      />
      <p className="text-label text-stone-600">{copy.passedStays}</p>
      {readOnly ? null : (
        <div className="flex flex-col items-start gap-2">
          {marked && back.length > 0 ? <p className="text-label text-stone-600">{slots.passedUndoCards(back)}</p> : null}
          <Button variant="secondary" size="sm" onClick={() => onChange('passedYear', undefined)} data-passed-undo="">
            {marked ? copy.passedUndo : copy.passedCancel}
          </Button>
        </div>
      )}
    </section>
  )
}
