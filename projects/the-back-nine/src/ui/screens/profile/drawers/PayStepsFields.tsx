/**
 * src/ui/screens/profile/drawers/PayStepsFields.tsx: a person's pay from a later year on, under the salary drawer's pay box
 * (schema version 52, lane pay-steps). A row for each change: its year, the pay, and Delete, as an account's deposit changes have
 * them (`DepositStepsFields.tsx`). The pay box follows the drawer's own month or year. Every rule is `payStepFields.ts`'s.
 */
import { useEffect, useRef } from 'react'
import type { SpendEntryPeriod } from '@shared/model'
import { annualOf, periodWords, shownIn } from '@intake/entryPeriod'
import { formatMoney } from '@intake/moneyFormat'
import { Button, MoneyInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { newPayStep, type PayStepErrors, type PayStepNotes, type PayStepRow } from './payStepFields'

export function PayStepsFields({
  rows,
  period,
  onRows,
  readOnly,
  rowErrors,
  planYear,
  neverWords,
}: {
  readonly rows: readonly PayStepRow[]
  readonly period: SpendEntryPeriod
  /** Edits the LATEST rows (a blur and a press land in one event, so the rendered list may be one edit behind). */
  readonly onRows: (edit: (rows: readonly PayStepRow[]) => readonly PayStepRow[]) => void
  readonly readOnly: boolean
  /** The last Save's refusals, each on its own box. */
  readonly rowErrors: Readonly<Record<string, PayStepErrors>>
  /** The plan's first year: the dollars every figure here is in. */
  readonly planYear: number
  /** What stands under a change the stop they entered comes before, or null where it happens. */
  readonly neverWords: (fromYear: number | undefined) => string | null
}) {
  const list = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  // A row just added takes focus; a row deleted hands it to the Add button.
  const focusNext = useRef<'new-row' | 'add' | null>(null)
  useEffect(() => {
    const to = focusNext.current
    focusNext.current = null
    if (to === 'add') add.current?.focus()
    if (to === 'new-row') {
      const groups = list.current?.querySelectorAll('[data-pay-step]')
      groups?.[groups.length - 1]?.querySelector('input')?.focus()
    }
  }, [rows.length])
  const patch = (key: string, p: Partial<PayStepRow>) => onRows((was) => was.map((r) => (r.key === key ? { ...r, ...p } : r)))
  if (readOnly && rows.length === 0) return null
  return (
    <div className="flex flex-col gap-4" data-pay-steps="">
      {rows.length === 0 ? null : (
        <div ref={list} className="flex flex-col gap-5">
          {rows.map((r, i) => {
            const e = rowErrors[r.key] ?? {}
            const never = neverWords(r.fromYear)
            return (
              <fieldset key={r.key} className="flex flex-col gap-2 border-t border-stone-300 pt-4" data-pay-step="">
                <legend className="sr-only">{slots.depositStepLegend(i + 1)}</legend>
                <div className="grid grid-cols-1 items-start gap-3 wide:grid-cols-2">
                  <WholeInput
                    label={copy.depositStepYearLabel}
                    value={r.fromYear}
                    invalidMessage={copy.profileInvalidYear}
                    readOnly={readOnly}
                    {...(e.year !== undefined ? { error: e.year } : {})}
                    onCommit={(fromYear) => {
                      if (fromYear !== r.fromYear) patch(r.key, { fromYear })
                    }}
                  />
                  <MoneyInput
                    label={period === 'month' ? copy.payStepLabelMonth : copy.payStepLabel}
                    description={periodWords(r.payReal, period)}
                    value={r.payReal === undefined ? undefined : shownIn(r.payReal, period)}
                    invalidMessage={copy.profileInvalidMoney}
                    readOnly={readOnly}
                    {...(e.pay !== undefined ? { error: e.pay } : {})}
                    onCommit={(v) => patch(r.key, { payReal: v === undefined ? undefined : annualOf(v, period) })}
                  />
                </div>
                {never !== null ? <p className="text-label text-stone-600">{`${never}.`}</p> : null}
                {readOnly ? null : (
                  <Button
                    type="button"
                    variant="quiet"
                    size="sm"
                    className="self-start"
                    aria-label={slots.depositStepDelete(r.fromYear, i + 1)}
                    onClick={() => {
                      focusNext.current = 'add'
                      onRows((was) => was.filter((x) => x.key !== r.key))
                    }}
                  >
                    {copy.holdingRemove}
                  </Button>
                )}
              </fieldset>
            )
          })}
        </div>
      )}
      {readOnly ? null : (
        <div className="flex flex-col items-start gap-1.5">
          <Button
            type="button"
            ref={add}
            variant="secondary"
            size="sm"
            // The box he leaves keeps focus until the press ends: its refusal or a note going at the blur moves the button from under the press.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              focusNext.current = 'new-row'
              onRows((was) => [...was, newPayStep(was)])
            }}
          >
            {copy.depositStepAdd}
          </Button>
          <p className="text-label text-stone-600">{rows.length === 0 ? copy.payStepAddHelp : slots.depositStepRowsHelp(planYear)}</p>
        </div>
      )}
    </div>
  )
}

const FLAG = 'border-l-2 border-stone-900 pl-3 text-body text-stone-900 tabular-nums'

/** What the changes do, and what stays as entered beside them ({@link PayStepNotes}): what can make a year short or the law refuse
 *  first, then the rest. */
export function PayStepsNotes({ notes, whose }: { readonly notes: PayStepNotes; readonly whose: string }) {
  const { short, over } = notes
  return (
    <div className="flex flex-col gap-3" data-pay-step-notes="">
      {over !== null ? (
        <p role="status" className={FLAG} data-pay-step-over="">
          {over.over === 'work' ? slots.payStepOverAtWork(whose, over.year, over.match) : over.over === 'ira' ? slots.payStepOverIra(over.year, notes.one) : slots.payStepOver(whose, over.year)}
        </p>
      ) : null}
      {short !== null ? (
        <p role="status" className={FLAG} data-pay-step-short="">
          {short.count === 1 ? slots.depositStepShortOne(short.first, formatMoney(short.worst)) : slots.depositStepShortMany(short.first, short.last, short.count, formatMoney(short.worst))}{' '}
          {copy.payStepShortWhy}
        </p>
      ) : null}
      {notes.bothOnly ? <p className="text-label text-stone-600">{copy.depositStepBothOnly}</p> : null}
      {notes.raise !== null ? <p className="text-label text-stone-600">{notes.raise}</p> : null}
      {notes.keeps.length > 0 ? (
        <div className="text-label text-stone-600">
          <p>{copy.payStepKeepsLead}</p>
          <ul className="mt-1 list-disc pl-5">
            {notes.keeps.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {notes.smallerJob ? <p className="text-label text-stone-600">{copy.payStepSmallerJob}</p> : null}
    </div>
  )
}
