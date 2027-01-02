/**
 * src/ui/screens/profile/drawers/DepositStepsFields.tsx: an account's deposits from a later year on, under the account
 * drawer's deposit boxes (schema version 45, lane savesteps). A row for each change: its year, the deposit, the employer's
 * figure where the account carries one, and Delete. The boxes follow the drawer's own month or year. Every rule is
 * `depositStepFields.ts`'s.
 */
import { useEffect, useId, useRef } from 'react'
import { CircleAlert } from 'lucide-react'
import type { SpendEntryPeriod } from '@shared/model'
import { annualOf, periodWords, shownIn } from '@intake/entryPeriod'
import { Button, MoneyInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { employerFieldOf, newDepositStep, stepEmployerOf, type DepositStepErrors, type DepositStepForm, type DepositStepRow } from './depositStepFields'

export function DepositStepsFields({
  form,
  period,
  onRows,
  readOnly,
  rowErrors,
  error,
  limitWords,
  planYear,
  neverWords,
}: {
  readonly form: DepositStepForm
  readonly period: SpendEntryPeriod
  /** Edits the LATEST rows (a blur and a press land in one event, so the rendered list may be one edit behind). */
  readonly onRows: (edit: (rows: readonly DepositStepRow[]) => readonly DepositStepRow[]) => void
  readonly readOnly: boolean
  /** The last Save's refusals, each on its own box. */
  readonly rowErrors: Readonly<Record<string, DepositStepErrors>>
  /** A refusal about a year as a whole (a legal limit), said under the rows. */
  readonly error?: string
  /** The legal limit in a row's own year, in words, once it has one. */
  readonly limitWords: (row: DepositStepRow) => string | null
  /** The plan's first year: the dollars every figure here is in. */
  readonly planYear: number
  /** What stands under a change the stop they entered comes before, or null where it happens. */
  readonly neverWords: (fromYear: number | undefined) => string | null
}) {
  const list = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  const errorId = useId()
  const rows = form.steps
  // A row just added takes focus; a row deleted hands it to the Add button.
  const focusNext = useRef<'new-row' | 'add' | null>(null)
  useEffect(() => {
    const to = focusNext.current
    focusNext.current = null
    if (to === 'add') add.current?.focus()
    if (to === 'new-row') {
      const groups = list.current?.querySelectorAll('[data-deposit-step]')
      groups?.[groups.length - 1]?.querySelector('input')?.focus()
    }
  }, [rows.length])
  const patch = (key: string, p: Partial<DepositStepRow>) => onRows((was) => was.map((r) => (r.key === key ? { ...r, ...p } : r)))
  const field = employerFieldOf(form.kind)
  const byMonth = period === 'month'
  const employerLabel =
    field === 'hsaEmployerAnnual'
      ? byMonth
        ? copy.accountHsaEmployerLabelMonth
        : copy.accountHsaEmployerLabel
      : byMonth
        ? copy.accountMatchLabelMonth
        : copy.accountMatchLabel
  const money = (annual: number | undefined) => ({
    value: annual === undefined ? undefined : shownIn(annual, period),
    description: periodWords(annual, period),
    invalidMessage: copy.profileInvalidMoney,
    readOnly,
  })
  const typed = (v: number | undefined) => (v === undefined ? undefined : annualOf(v, period))
  if (readOnly && rows.length === 0) return null
  return (
    <div className="flex flex-col gap-4" data-deposit-steps="">
      {rows.length === 0 ? null : (
        <div ref={list} className="flex flex-col gap-5">
          {rows.map((r, i) => {
            const e = rowErrors[r.key] ?? {}
            const limit = limitWords(r)
            const never = neverWords(r.fromYear)
            return (
              <fieldset key={r.key} className="flex flex-col gap-2 border-t border-stone-300 pt-4" data-deposit-step="" {...(error !== undefined ? { 'aria-describedby': errorId } : {})}>
                <legend className="sr-only">{slots.depositStepLegend(i + 1)}</legend>
                <div className={field === null ? 'grid grid-cols-1 items-start gap-3 wide:grid-cols-2' : 'grid grid-cols-1 items-start gap-3 wide:grid-cols-3'}>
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
                    label={byMonth ? copy.accountContributionLabelMonth : copy.accountContributionLabel}
                    {...money(r.annualContribution)}
                    {...(e.own !== undefined ? { error: e.own } : {})}
                    onCommit={(v) => patch(r.key, { annualContribution: typed(v) })}
                  />
                  {field === null ? null : (
                    <MoneyInput
                      label={employerLabel}
                      {...money(stepEmployerOf(form, r))}
                      {...(e.employer !== undefined ? { error: e.employer } : {})}
                      onCommit={(v) => patch(r.key, { employer: typed(v), employerTypedAs: field })}
                    />
                  )}
                </div>
                {limit !== null ? <p className="text-label text-stone-600">{limit}</p> : null}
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
      {error !== undefined ? (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-label text-stone-900">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
      {readOnly ? null : (
        <div className="flex flex-col items-start gap-1.5">
          <Button
            type="button"
            ref={add}
            variant="secondary"
            size="sm"
            onClick={() => {
              focusNext.current = 'new-row'
              onRows((was) => [...was, newDepositStep(was)])
            }}
          >
            {copy.depositStepAdd}
          </Button>
          <p className="text-label text-stone-600">{rows.length === 0 ? copy.depositStepAddHelp : slots.depositStepRowsHelp(planYear)}</p>
        </div>
      )}
    </div>
  )
}
