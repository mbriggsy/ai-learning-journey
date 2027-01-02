/**
 * src/ui/screens/profile/drawers/payStepFields.ts: the pure half of a person's dated changes of pay (schema version 52, lane
 * pay-steps), "from 2028, $60,000 a year", under the salary drawer's pay box. A row holds the whole figure from its year, never an
 * amount added to the one before. The rows are the deposit changes' own (`depositStepFields.ts`), but for $0: pay that stops is a
 * stop, and B9 finds the stop.
 */
import { contributionLimitsFor } from '@engine/constants/contributions'
import { rereadIn, shownIn } from '@intake/entryPeriod'
import { carriesWorkingYearCost, oneTimeYearRange, workingYearLeftOverShownState } from '@intake/intakeMap'
import { LEFT_OVER_CARRIES } from '@intake/workingYearLeftOverState'
import { jobOverFrom, laterStopFor, typedStopsFor } from '@intake/laterStop'
import { depositCeilingOf, isEmployerPlanKind, showsAsZero } from '@intake/sanity'
import { stateTaxBelongsInW } from '@intake/workingYearQuote'
import { depositsInYear, everDeposits } from '@shared/depositSteps'
import { payInCalendarYear } from '@shared/paySteps'
import type { PayStep, SpendEntryPeriod } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { runsOn } from '../forOne'
import { shortYearsFrom, type ShortYears } from './shortYears'

/** One change as typed, its dollars the year's. `key` names the row on screen only, never saved. */
export interface PayStepRow {
  readonly key: string
  readonly fromYear: number | undefined
  readonly payReal: number | undefined
}

export const payStepRows = (steps: readonly PayStep[] | undefined): readonly PayStepRow[] => (steps ?? []).map((s, i) => ({ key: String(i), ...s }))

export const newPayStep = (rows: readonly PayStepRow[]): PayStepRow => ({
  key: String(rows.reduce((m, r) => Math.max(m, Number(r.key) + 1), 0)),
  fromYear: undefined,
  payReal: undefined,
})

const blankRow = (r: PayStepRow): boolean => r.fromYear === undefined && r.payReal === undefined

export interface PayStepErrors {
  readonly year?: string
  readonly pay?: string
}

/** What keeps the changes from being saved, by row. A row left wholly blank is no change, and is not saved. */
export function payStepErrors(d: ScenarioDraft, rows: readonly PayStepRow[], period: SpendEntryPeriod): Readonly<Record<string, PayStepErrors>> {
  const { first, last } = oneTimeYearRange(d)
  const out: Record<string, PayStepErrors> = {}
  const taken = new Set<number>()
  for (const r of rows) {
    if (blankRow(r)) continue
    const y = r.fromYear
    const year =
      y === undefined
        ? copy.errDepositStepYear
        : !Number.isInteger(y) || y <= first || (last !== undefined && y > last)
          ? slots.errPurchaseYearRange(first + 1, last)
          : taken.has(y)
            ? copy.errDepositStepSameYear
            : undefined
    if (y !== undefined) taken.add(y)
    const pay = r.payReal === undefined || showsAsZero(shownIn(r.payReal, period)) ? (typedStopsFor(d) === undefined ? copy.errPayStepAmount : copy.errPayStepAmountTyped) : undefined
    if (year !== undefined || pay !== undefined) out[r.key] = { ...(year !== undefined ? { year } : {}), ...(pay !== undefined ? { pay } : {}) }
  }
  return out
}

/** The changes as the person saves them, in order of year. Read only where {@link payStepErrors} finds nothing. */
export function payStepsOf(rows: readonly PayStepRow[]): readonly PayStep[] | undefined {
  const steps = rows
    .filter((r) => !blankRow(r))
    .map((r): PayStep => ({ fromYear: r.fromYear!, payReal: r.payReal! }))
    .sort((a, b) => a.fromYear - b.fromYear)
  return steps.length === 0 ? undefined : steps
}

/** The rows read by the other period, as the box above them is: the digits stay, and what they mean moves. */
export const payStepsReread = (rows: readonly PayStepRow[], from: SpendEntryPeriod, to: SpendEntryPeriod): readonly PayStepRow[] =>
  rows.map((r) => ({ ...r, payReal: r.payReal === undefined ? undefined : rereadIn(r.payReal, from, to) }))

/** The first year, from the first change on, in which person `i`'s own deposits are more than that year's pay. `ira`: where the
 *  household's IRA deposits are more than all its pay, which the law holds a couple's to together (26 U.S.C. §219(b)(1)(B), (c)).
 *  `atWork`: where the plan at work's are over that person's own, the employer's match with them: the law holds those to the pay, a catch-up deposit apart (26 U.S.C.
 *  §§402(g), 414(v)(3), 415(c)(1)(B)), and B9 counts them as entered. Pay and deposits both stand still between two changes, so
 *  only the years one starts in are read. */
export function depositsOverPay(d: ScenarioDraft, i: number): { readonly year: number; readonly over: 'work' | 'ira' | 'all'; readonly match: boolean } | null {
  const person = d.people[i]
  const first = person?.paySteps?.[0]?.fromYear
  if (person === undefined || first === undefined) return null
  const own = d.enteredAccounts.filter((a) => a.ownerIndex === i)
  const base = contributionLimitsFor(d.startCalendarYear).employerPlan.value.electiveDeferral
  const years = [...person.paySteps!, ...own.flatMap((a) => a.depositSteps ?? [])].map((s) => s.fromYear).filter((y) => y >= first)
  for (const year of [...new Set(years)].sort((a, b) => a - b)) {
    const pay = payInCalendarYear(person, year)
    if (pay === undefined) continue
    const goesIn = own.map((a) => ({ work: isEmployerPlanKind(a.kind), ...depositsInYear(a, year) }))
    const sum = (xs: readonly (number | undefined)[]): number => xs.reduce<number>((s, x) => s + (x ?? 0), 0)
    const atWork = sum(goesIn.filter((g) => g.work).map((g) => g.annualContribution))
    const match = sum(goesIn.filter((g) => g.work).map((g) => g.employerMatchAnnual))
    if (atWork > pay || Math.min(atWork, base) + match > pay) return { year, over: 'work', match: match > 0 }
    const workers = d.people.flatMap((p, k) => (p.workStatus === 'working' && d.passed?.personIndex !== k ? [k] : []))
    const iras = sum(d.enteredAccounts.filter((a) => depositCeilingOf(a.kind) === 'ira' && workers.includes(a.ownerIndex)).map((a) => depositsInYear(a, year).annualContribution))
    if (iras > sum(workers.map((k) => payInCalendarYear(d.people[k]!, year)))) return { year, over: 'ira', match: false }
    if (sum(goesIn.map((g) => g.annualContribution)) > pay) return { year, over: 'all', match: false }
  }
  return null
}

/** What the drawer says of the changes typed, each only where it applies. */
export interface PayStepNotes {
  /** What stays as entered while the pay changes. */
  readonly keeps: readonly string[]
  readonly raise: string | null
  readonly smallerJob: boolean
  /** The picture of short years ends at the first stop, and one of them works on. */
  readonly bothOnly: boolean
  readonly over: ReturnType<typeof depositsOverPay>
  /** A plan for one: its words say “your pay”. */
  readonly one: boolean
  readonly short: ShortYears | null
}

/** The notes on the plan this Save would write (`after`); null with no change in it, or none the run reaches: the stop they entered
 *  comes first, and each row says so. */
export function payStepNotes(after: ScenarioDraft, i: 0 | 1): PayStepNotes | null {
  const person = after.people[i]!
  const steps = person.paySteps
  const over = jobOverFrom(after, i)
  if (steps === undefined || (over !== undefined && steps.every((s) => s.fromYear >= over))) return null
  const moves = steps.map((s) => s.payReal - (payInCalendarYear(person, s.fromYear - 1) ?? s.payReal))
  const falls = moves.some((m) => m < 0)
  const run = runsOn(after)
  const counted = carriesWorkingYearCost(run)
  const later = laterStopFor(after)
  return {
    keeps: [
      ...(after.enteredAccounts.some((a) => a.ownerIndex === i && everDeposits(a)) ? [copy.payStepKeepsDeposits] : []),
      ...(falls ? [copy.payStepKeepsCover] : []),
      ...(falls && (person.pia ?? 0) > 0 ? [copy.payStepKeepsSocialSecurity] : []),
      ...(counted && stateTaxBelongsInW(run) ? [copy.payStepKeepsStateTax] : []),
    ],
    raise: !moves.some((m) => m > 0) ? null : LEFT_OVER_CARRIES[workingYearLeftOverShownState(after)] ? copy.payStepRaiseSaved : copy.payStepRaiseSpent,
    smallerJob: later?.personIndex === i && later.payReal !== undefined,
    bothOnly: counted && later !== undefined,
    over: depositsOverPay(after, i),
    one: run.people.length === 1,
    short: shortYearsFrom(run, steps[0]!.fromYear),
  }
}
