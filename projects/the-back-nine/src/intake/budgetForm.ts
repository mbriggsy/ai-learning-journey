/**
 * The budget worksheet's pure rules (`BudgetBuilder.tsx`'s and `BudgetLineItem.tsx`'s, moved out unchanged by Act 6 ·
 * RC13b so the walk's builder and the Profile → Expenses Retirement expenses drawer read one rule): a fresh line, the
 * reconciliation readout's lines, what Apply does with the staged lines, and each line error's words and the box it shows
 * under. Gap 4's U8 adds how a line's cost changes (read off and written to `growthRate`), the rate's and the repeat's
 * read-backs, and the first-year words where a repeat is charged in year 0.
 */
import { copy, slots, type CopyKey } from '@ui/copy'
import type { BudgetLineItem as BudgetLine, PurchaseRecord, SpendEntryPeriod } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { growthRateInRange } from '@shared/spendingBounds'
import type { PriceShift } from '@engine/priceIndex'
import { budgetGoverns, isActiveAt, isRampedBudget, repeatsOnAtYearZero, type BudgetItemError, type BudgetValidation } from '@budget/budgetModel'
import { medicalOwed } from '@budget/budgetToSpending'
import { periodWords } from './entryPeriod'
import { formatMoney, formatPercent } from './moneyFormat'
import { medicalExceedsTotal } from './budgetChecks'
import { lineDisplayName } from './budgetLines'
import { loanEndedBefore } from './loanSchedule'
import { planCountsCare } from './longTermCare'
import { purchasesAhead } from './purchases'
import { anyPre65OrUnknown, healthcarePriced, isDateRoute, oneTimeYearRange, spendStatePriced } from './intakeMap'
import { ratedLineFactor } from './priceFrame'

/** A fresh line: `other` + essentials (the neutral unclassified pick — errs STICKY, insight 055's
 *  conservative direction) with NO amount (NaN blocks Apply until typed — never a silent 0), under the
 *  stable id its Add minted (schema version 6), its amount read in `period` (`nextLinePeriod`). */
export const freshLine = (id: string, period: SpendEntryPeriod = 'year'): BudgetLine => ({
  id,
  category: 'other',
  label: '',
  annualAmountReal: Number.NaN,
  ...(period === 'month' ? { amountPeriod: 'month' as const } : {}),
  tier: 'essentials',
  startYear: 0,
})

// ── A line's amount by the month or by the year (his sit-down's note 16) ────────────────────────────────────────────

/** Whether the line's amount is shown by the month or by the year. A repeating line is neither: its amount is one
 *  occurrence's, so the figure shown is the stored one. */
export const linePeriodOf = (line: BudgetLine): SpendEntryPeriod =>
  line.amountPeriod === 'month' && line.everyYears === undefined ? 'month' : 'year'

/** A new line starts the way the last line that has the choice was typed; the first one starts by the month. */
export function nextLinePeriod(lines: readonly BudgetLine[]): SpendEntryPeriod {
  const last = lines.filter((l) => l.everyYears === undefined).at(-1)
  return last === undefined ? 'month' : linePeriodOf(last)
}

/** The figure in the line's box: the stored year's, or a twelfth of it by the month. Undefined while it is not a figure. */
export function lineAmountShown(line: BudgetLine): number | undefined {
  if (!Number.isFinite(line.annualAmountReal)) return undefined
  return linePeriodOf(line) === 'month' ? line.annualAmountReal / 12 : line.annualAmountReal
}

/** The line with the figure typed in its box. A cleared box is NaN, never a silent 0 (burned/062). */
export const withLineAmount = (line: BudgetLine, entered: number | undefined): BudgetLine => ({
  ...line,
  annualAmountReal: entered === undefined ? Number.NaN : linePeriodOf(line) === 'month' ? entered * 12 : entered,
})

/** The line read by the other period: the digits typed stay, and what they mean moves (`writeSpendPeriod`'s rule for the
 *  one figure). By the year is the key ABSENT, never an undefined-valued one (DND 009). */
export function withLinePeriod(line: BudgetLine, period: SpendEntryPeriod): BudgetLine {
  const entered = lineAmountShown(line)
  const { amountPeriod: _dropped, ...rest } = line
  return withLineAmount(period === 'month' ? { ...rest, amountPeriod: 'month' } : rest, entered)
}

/** The line with how often it comes back. Blank is every year: the key ABSENT. A repeat's amount is one occurrence's, so
 *  the digits in the box stay and the month goes; `periodBefore` gives it back when the repeat is cleared. */
export function withLineRepeat(line: BudgetLine, every: number | undefined, periodBefore: SpendEntryPeriod): BudgetLine {
  const { everyYears: _dropped, ...rest } = line.everyYears === undefined ? withLinePeriod(line, 'year') : line
  return every === undefined ? withLinePeriod(rest, periodBefore) : { ...rest, everyYears: every }
}

/** Under the amount, always one line: the same figure the other way round, so a year's figure typed as a month's shows
 *  itself. Before a figure, what the box will be taken as. */
export function lineAmountWords(line: BudgetLine): string {
  return line.everyYears !== undefined ? copy.budgetAmountHelpEach : periodWords(line.annualAmountReal, linePeriodOf(line))
}

/** A closed line's amount (his sit-down's note 34): in the unit it was typed in, or each time for one that repeats. */
export function foldedLineAmount(line: BudgetLine): string {
  const amount = formatMoney(lineAmountShown(line) ?? 0)
  return line.everyYears !== undefined ? slots.lineAmountRepeats(amount, line.everyYears) : slots.lineAmountIn(amount, linePeriodOf(line) === 'month')
}

/** Whatever a closed retirement line leaves the defaults on, so nothing it holds is hidden by the fold. `yearOf`: the
 *  calendar year a count lands on, once retired (year 0 is then the plan's first year, not their first of retirement). */
export function foldedLineNotes(line: BudgetLine, yearOf: ((offset: number) => number) | null): readonly string[] {
  const change = lineChangeOf(line)
  return [
    ...(line.startYear > 0 ? [yearOf === null ? slots.lineStartsIn(line.startYear) : slots.lineStartsInYear(yearOf(line.startYear))] : []),
    ...(line.endYear !== undefined ? [yearOf === null ? slots.lineEndsAfter(line.endYear) : slots.lineEndsAfterYear(yearOf(line.endYear))] : []),
    ...(change === 'same' ? [copy.lineStaysSame] : []),
    ...(change === 'rate' && line.growthRate !== undefined ? [slots.lineGoesUp(formatPercent(line.growthRate))] : []),
  ]
}

/** The lines' own total, right under "Add a line" (note 34): always one line. The figures typed so far, in the first year;
 *  before any, what will show here. A first year with a repeat in it has no month's figure to give. */
export function linesTotalWords(items: readonly BudgetLine[]): string {
  if (!items.some((it) => Number.isFinite(it.annualAmountReal))) return copy.linesTotalWaiting
  const running = items.reduce((sum, it) => (Number.isFinite(it.annualAmountReal) && isActiveAt(it, 0) ? sum + it.annualAmountReal : sum), 0)
  return firstYearRepeatOf(items) === null ? slots.budgetRunningTotal(formatMoney(running / 12), formatMoney(running)) : slots.budgetRunningTotalFirstYear(formatMoney(running))
}

export const BUDGET_ERROR_COPY: Record<BudgetItemError['kind'], CopyKey> = {
  'non-finite-amount': 'errBudgetAmountBlank',
  'negative-amount': 'errBudgetAmountNegative',
  'non-integer-window': 'errBudgetWindowNonInteger',
  'negative-start': 'errBudgetWindowNegativeStart',
  'reversed-window': 'errBudgetWindowReversed',
  'calendar-year-start': 'errBudgetWindowCalendarYear',
  'calendar-year-end': 'errBudgetWindowCalendarYear',
  'repeat-out-of-range': 'errBudgetRepeatRange',
  'rate-out-of-range': 'errBudgetRateRange',
}

/** A line error's words. `yearZero`: the calendar year year 0 is, where it has one (once retired), named in place of "your
 *  first year of retirement". */
export const lineErrorWords = (kind: BudgetItemError['kind'], yearZero: number | null): string =>
  (kind === 'calendar-year-start' || kind === 'calendar-year-end') && yearZero !== null ? slots.errBudgetWindowCalendarYearFrom(yearZero) : copy[BUDGET_ERROR_COPY[kind]]

/** Where a line shows each error: under its amount, its first year (the window's), its last one, its repeat or its rate box. */
export type LineErrorSlot = 'amount' | 'window' | 'windowEnd' | 'repeat' | 'rate'
const ERROR_SLOT: Record<BudgetItemError['kind'], LineErrorSlot> = {
  'non-finite-amount': 'amount',
  'negative-amount': 'amount',
  'non-integer-window': 'window',
  'negative-start': 'window',
  'reversed-window': 'window',
  'calendar-year-start': 'window',
  'calendar-year-end': 'windowEnd',
  'repeat-out-of-range': 'repeat',
  'rate-out-of-range': 'rate',
}
export const lineErrorSlot = (e: BudgetItemError): LineErrorSlot => ERROR_SLOT[e.kind]

// ── How a line's cost changes (gap 4's U8; KTD4) ────────────────────────────────────────────────────────────────────

/** The three answers, read off the stored field: absent goes up with prices, 0 stays the same dollar amount, anything
 *  else (a percent above 0, or NaN while the box is blank) goes up by the household's own percent. So a 0 typed in the
 *  box reads back as "Stays the same dollar amount", the one meaning 0 has (the plan's readers' minor finding). */
export type LineChange = 'prices' | 'same' | 'rate'
export function lineChangeOf(line: BudgetLine): LineChange {
  if (line.growthRate === undefined) return 'prices'
  return line.growthRate === 0 ? 'same' : 'rate'
}

/** The line with that answer written: "with prices" removes the key (never an undefined-valued one, DND 009); "the same"
 *  writes 0; "up by" keeps a percent already there, or takes `lastRate` (the one this row held before), or stages NaN,
 *  which the validator refuses until a figure is typed (`rate-out-of-range`). */
export function withLineChange(line: BudgetLine, change: LineChange, lastRate: number | undefined): BudgetLine {
  const { growthRate: _dropped, ...rest } = line
  if (change === 'prices') return rest
  if (change === 'same') return { ...rest, growthRate: 0 }
  if (lineChangeOf(line) === 'rate') return line
  return { ...rest, growthRate: lastRate !== undefined && lastRate > 0 ? lastRate : Number.NaN }
}

/** The read-back's year: the plan's first year plus this many (KTD4: the engine's calendar year, never the wall clock). */
export const RATE_READ_BACK_YEARS = 10

/**
 * Under a line that doesn't go up with prices (R11): what it costs `RATE_READ_BACK_YEARS` after the plan's first year, in
 * today's dollars, through the run's own factor (`ratedLineFactor`, never a second derivation), and whether that is
 * slower or faster than prices (within 1 % of the typed amount: about the same). Null while the amount or the rate is not
 * a figure the run would take. A $10,000 line that stays the same dollar amount on a 2026 plan: about $7,882 in 2036.
 */
export function rateReadBack(line: BudgetLine, startCalendarYear: number, frame: PriceShift): string | null {
  const g = line.growthRate
  if (g === undefined || !Number.isFinite(g) || !growthRateInRange(g)) return null
  if (!Number.isFinite(line.annualAmountReal) || line.annualAmountReal < 0) return null
  const factor = ratedLineFactor(g, startCalendarYear, RATE_READ_BACK_YEARS, frame)
  const pace = Math.abs(factor - 1) <= 0.01 ? 'same' : factor < 1 ? 'slower' : 'faster'
  return slots.budgetRateReadBack(pace, startCalendarYear + RATE_READ_BACK_YEARS, formatMoney(line.annualAmountReal * factor), line.everyYears !== undefined)
}

/**
 * What the lines that change at their own rate add to the year-0 levels when those levels are quoted for a later sim
 * year `t` (the date route's first year after work stops, the band's own crowned offset): each such line on in year 0
 * costs its typed amount × (the run's factor at `t` − 1) more, through `ratedLineFactor`, the run's own figure. Exactly 0
 * with no rated line on in year 0, or at t = 0. The year-0 reconcilers stay on typed amounts (gap 4's KTD6); only a
 * sentence that names the first retired year's spending reads this, and the repeat it names beside it is priced at the
 * same `t` (`firstYearRepeatOf`'s `at`). A sentence with no crowned offset to price at never calls a typed figure the
 * first retired year's while a rated line is on in year 0 (`hasRatedLineAtYearZero`). Routes by the compile's own tests:
 * a rated line is one carrying a valid `growthRate` (intakeMap's rated tracks), and essentials ≡ not discretionary.
 */
export function ratedLevelShiftAt(items: readonly BudgetLine[], startCalendarYear: number, t: number, frame: PriceShift): { full: number; essentials: number } {
  let full = 0
  let essentials = 0
  for (const line of items) {
    const g = line.growthRate
    if (g === undefined || !Number.isFinite(g) || !growthRateInRange(g) || !Number.isFinite(line.annualAmountReal) || !isActiveAt(line, 0)) continue
    const extra = line.annualAmountReal * (ratedLineFactor(g, startCalendarYear, t, frame) - 1)
    full += extra
    if (line.tier === 'essentials') essentials += extra
  }
  return { full, essentials }
}

/** Is a line that changes at its own rate on in year 0 (the lines `ratedLevelShiftAt` prices)? Then a typed year-0 figure
 *  is not the first retired year's cost on the date route, wherever the stop falls after the plan's first year. */
export function hasRatedLineAtYearZero(items: readonly BudgetLine[] | undefined): boolean {
  return (items ?? []).some((line) => {
    const g = line.growthRate
    return g !== undefined && Number.isFinite(g) && growthRateInRange(g) && Number.isFinite(line.annualAmountReal) && isActiveAt(line, 0)
  })
}

/** How many charge years the repeat's read-back names before "and so on". */
const REPEAT_YEARS_SHOWN = 3

/**
 * Under a line's repeat: the years it is charged, the first three inside its window and whether more follow, as
 * calendar years where year 0 has one (`yearOf`, the all-retired route) or as counts from the stop (the date route).
 * Read through `isActiveAt`, the one home of a line's years. Null without a repeat the validator takes.
 */
export function repeatReadBack(line: BudgetLine, yearOf: ((offset: number) => number) | null): string | null {
  const n = line.everyYears
  if (n === undefined || !Number.isInteger(n) || n < 2 || !Number.isInteger(line.startYear) || line.startYear < 0) return null
  if (line.endYear !== undefined && (!Number.isInteger(line.endYear) || line.endYear < line.startYear)) return null
  const charged: number[] = []
  for (let k = line.startYear; charged.length <= REPEAT_YEARS_SHOWN && (line.endYear === undefined || k <= line.endYear); k += n) {
    if (isActiveAt(line, k)) charged.push(k)
  }
  const more = charged.length > REPEAT_YEARS_SHOWN
  const shown = charged.slice(0, REPEAT_YEARS_SHOWN)
  return slots.budgetRepeatYears(yearOf === null ? shown : shown.map(yearOf), more, yearOf !== null)
}

/** A repeat charged in the first year, as a sentence names it: the first such line's name, its cost and how often, and
 *  how many more repeat there (gap 4's U8 and U15: the readout, the Expenses card, the verdict and the fan read it). */
export interface FirstYearRepeat {
  readonly name: string
  readonly amount: string
  readonly everyYears: number
  readonly more: number
}

/** The sim year a sentence prices its first year at, where that is not the plan's own first year: the date route's fan
 *  note, at the band's crowned offset (`ratedLevelShiftAt`'s `t`). Without one the cost is the typed amount (t = 0). */
export interface RepeatPricedAt {
  readonly startCalendarYear: number
  readonly t: number
  /** The plan's own price frame. */
  readonly frame: PriceShift
}

/** `at`: a repeat that changes at its own rate is named at its cost in that sim year, through the run's own factor, so the
 *  sentence agrees with the level it sits beside (the fan note's full figure holds the line at that price: the line
 *  half's review, round 2). Every other caller names the typed amount, the plan's first-year price. */
export function firstYearRepeatOf(items: readonly BudgetLine[] | undefined, at?: RepeatPricedAt): FirstYearRepeat | null {
  const repeats = repeatsOnAtYearZero(items ?? [])
  const first = repeats[0]
  if (first === undefined || first.everyYears === undefined) return null
  const g = first.growthRate
  const factor = at !== undefined && g !== undefined && Number.isFinite(g) && growthRateInRange(g) ? ratedLineFactor(g, at.startCalendarYear, at.t, at.frame) : 1
  return { name: lineDisplayName(first), amount: formatMoney(first.annualAmountReal * factor), everyYears: first.everyYears, more: repeats.length - 1 }
}

/** A line charged in the first year that ends inside the plan, as the verdict's clause names it (U10's small read, P-H2,
 *  the second read's B-H3): the first such line's name, its cost, its last calendar year, and how many more there are. */
export interface FirstYearEnding {
  readonly name: string
  readonly amount: string
  readonly lastYear: number
  readonly more: number
}

/** The lines the quoted first-year spend holds that stop being charged before the plan's last year (U10's small read,
 *  P-H2): there the monthly figure is the first year's, never one that holds, so the clause says so. Read through
 *  {@link isActiveAt}, the one home of a line's years, which `compileBudget` charges each year by: a line every year
 *  (a repeat has its own words, {@link firstYearRepeatOf}), on in year 0 at a cost above $0, whose last year comes before
 *  the plan's last (`oneTimeYearRange`, the horizon `buildParams` runs). All-retired plans only: there `simulate.ts`
 *  counts a line's years from the plan's first year (its budget anchor is 0), so the last year is the first year plus
 *  `endYear`; the verdict's clause prints nowhere on the date route. Null with no budget or no such line. */
export function firstYearEndingOf(draft: ScenarioDraft): FirstYearEnding | null {
  if (!budgetGoverns(draft.budget) || isDateRoute(draft)) return null
  const last = oneTimeYearRange(draft).last
  if (last === undefined) return null
  const ends = draft.budget.filter(
    (line) =>
      line.everyYears === undefined &&
      line.endYear !== undefined &&
      isActiveAt(line, 0) &&
      Number.isFinite(line.annualAmountReal) &&
      line.annualAmountReal > 0 &&
      draft.startCalendarYear + line.endYear < last,
  )
  const first = ends[0]
  if (first === undefined || first.endYear === undefined) return null
  return { name: lineDisplayName(first), amount: formatMoney(first.annualAmountReal), lastYear: draft.startCalendarYear + first.endYear, more: ends.length - 1 }
}

/** A budget line that ends before the plan's last year, named as the drawer shows it, with its last calendar year. */
export interface BudgetLineEnd {
  readonly name: string
  readonly lastYear: number
}

/** The budget's lines that end, where they are ALL that moves its living spending from one year to the next (U10's small
 *  read, P-W2): every line on from the budget's first year (`startYear` 0), charged every year (no repeat) at its typed
 *  price (no rate of its own); a line whose last year comes before the plan's last and costs above $0 is one that ends.
 *  The rule's living spending is the budget's sum less the held medical (`simulate.ts`' `cashTermsForYear`), so in each
 *  base, with everyone living or one of you on your own, the only steps in it, and in Floor and Ceiling's lower limit
 *  (that spending times a share, `limitSpentAt`), come the year after one of these lines ends. `stopYear`: the calendar
 *  year the budget's years count from (the plan's first year on the all-retired route, the last work stop on the date route,
 *  `simulate.ts`' anchor), so a line's last year is it plus `endYear`. Null with no budget, no such line, or any other
 *  line that moves the spending. */
export function budgetLineEndsAlone(draft: ScenarioDraft, stopYear: number): readonly BudgetLineEnd[] | null {
  if (!budgetGoverns(draft.budget)) return null
  const last = oneTimeYearRange(draft).last
  if (last === undefined) return null
  const ends: BudgetLineEnd[] = []
  for (const line of draft.budget) {
    if (line.startYear !== 0 || line.everyYears !== undefined || line.growthRate !== undefined) return null
    if (line.endYear === undefined || stopYear + line.endYear >= last || !(line.annualAmountReal > 0)) continue
    ends.push({ name: lineDisplayName(line), lastYear: stopYear + line.endYear })
  }
  return ends.length > 0 ? ends : null
}

/** The year-0 figures' words with a repeat charged in the first year: "in your first year", and the repeat named. */
export function firstYearRepeatNote(items: readonly BudgetLine[] | undefined, at?: RepeatPricedAt): string | null {
  const r = firstYearRepeatOf(items, at)
  return r === null ? null : slots.budgetRepeatInFirstYear(r.name, r.amount, r.everyYears, r.more)
}

/** WHAT TO LEAVE OUT OF THE SPENDING (the register's *The budget view never says what to leave out…*; his sit-down's note
 *  15): the costs the run adds on top, so counting one here counts it twice, and the two it doesn't add, to be counted here.
 *  One list for the two ways of giving the spending, so they agree by construction (insight 086). They differ in one item:
 *  out-of-pocket medical is inside the one figure, and beside a budget it goes on its own card, whose figure the compile
 *  adds on top of the lines. The under-65 premium is named only where someone is under 65 or of unknown age
 *  (`anyPre65OrUnknown`, the gate its question is asked on). Each loan entered on Net Worth is paid on its own. */
export interface SpendLeaveOut {
  readonly lead: string
  readonly items: readonly string[]
  /** What the run never adds, so it is counted here: Part A, and an unpriced state's income tax. */
  readonly countHere: readonly string[]
}

/** The purchases the plan still charges, from its first year to its last: what comes on top of a spending figure. */
export const purchasesToCome = (draft: ScenarioDraft): readonly PurchaseRecord[] => purchasesAhead(draft, oneTimeYearRange(draft).last ?? draft.startCalendarYear + 100)

/** The purchases both expense cards say to leave out, since the run adds them: his own, and a home's costs typed on its sale. */
export function purchasesLeftOut(d: ScenarioDraft): readonly string[] {
  const ahead = purchasesAhead(d, d.startCalendarYear + 100)
  return [...(ahead.some((p) => p.saleSide === undefined) ? [copy.spendLeaveOutPurchases] : []), ...(ahead.some((p) => p.saleSide !== undefined) ? [copy.spendLeaveOutHome] : [])]
}

/** `pastMonth`: the list for a month already spent, which can hold the payment of a loan that has ended since. */
export function spendLeaveOutFor(draft: ScenarioDraft, face: 'one' | 'budget', pastMonth = false): SpendLeaveOut {
  const statePriced = spendStatePriced(draft)
  const loans = (draft.loans ?? []).filter((l) => pastMonth || !loanEndedBefore(l, draft.startCalendarYear)).map((l) => l.name)
  return {
    lead: copy.spendLeaveOutLead,
    items: [
      copy.spendLeaveOutMedicare,
      ...(anyPre65OrUnknown(draft) || healthcarePriced(draft) ? [copy.spendLeaveOutPre65] : []),
      ...(face === 'budget' ? [copy.spendLeaveOutMedical] : []),
      statePriced ? copy.spendLeaveOutFederalState : copy.spendLeaveOutFederal,
      ...(loans.length > 0 ? [slots.spendLoansLeftOut(loans)] : []),
      // Build 1: a care cost entered on Goals is charged on top of this figure, so here it would be counted twice.
      ...(planCountsCare(draft.longTermCareByPerson) ? [copy.spendLeaveOutCare] : []),
      ...purchasesLeftOut(draft),
    ],
    countHere: [copy.spendCountPartA, ...(statePriced ? [] : [copy.spendCountState])],
  }
}

/** One line of the reconciliation readout: muted lines are the quiet ones (what is carried, the ramp note, a warning). */
export interface ReadoutLine {
  readonly text: string
  readonly muted: boolean
}

/** The essential lines' total in the first year (each essentials line on at year 0 with a real dollar figure): the
 *  readout's "Essentials about $X", and the floor gap 9's U7 quotes beside a spending rule (`probabilityView.ts`, R9),
 *  one sum for both. The LINES only: the out-of-pocket medical the budget carries on top of them is not in it (the
 *  readout names it on its own line; the rule never cuts it). */
export function essentialLinesAtYearZero(items: readonly BudgetLine[]): number {
  return items.reduce((sum, it) => (it.tier === 'essentials' && isActiveAt(it, 0) && Number.isFinite(it.annualAmountReal) ? sum + it.annualAmountReal : sum), 0)
}

/**
 * THE BOX UNDER THE MEDICAL QUESTION (his sit-down's note 22; the lines' own total stands above it, right under "Add a
 * line", since note 34: `linesTotalWords`): the tier split, then the out-of-pocket medical, which compileBudget adds on top of the typed lines (so nobody gives it a line
 * too). The figure the plan holds comes last, and only while saving these lines would change it: shown first, beside the
 * lines' total, he could not tell which one counted. When the medical alone is above a figure typed with none of it in
 * lines yet, the exceeds line says so (F10). The total and the split wait for the FIRST real dollar anywhere in the list
 * (a readout that speaks "$0" for lines never valued is the blank-becomes-a-spoken-zero shape). S may be absent: nothing
 * is said of it (never a fabricated figure).
 */
export function budgetReadout(draft: ScenarioDraft, items: readonly BudgetLine[], validation: BudgetValidation): readonly ReadoutLine[] {
  const S = draft.annualSpendingReal
  const M = draft.health.oopMedicalAnnual
  const out: ReadoutLine[] = []
  // A repeat charged in the first year makes every year-0 figure here that year's, never "a year" (gap 4's U8 and its
  // review). The total, the split and the repeat sentence follow the lines on screen; the plan's own figure, S, follows the
  // SAVED lines (round 2: a saved car removed mid-edit left "$118,000 a year" over an S that charges it once).
  const repeatNote = firstYearRepeatNote(items)
  const savedRepeats = budgetGoverns(draft.budget) && firstYearRepeatOf(draft.budget) !== null
  const valued = (it: BudgetLine) => isActiveAt(it, 0) && Number.isFinite(it.annualAmountReal)
  const running = items.reduce((sum, it) => (valued(it) ? sum + it.annualAmountReal : sum), 0)
  const essentialsAt0 = essentialLinesAtYearZero(items)
  const anyDollar = items.some((it) => Number.isFinite(it.annualAmountReal))
  if (anyDollar) {
    const split = repeatNote === null ? slots.budgetTierSplit : slots.budgetTierSplitFirstYear
    out.push({ text: split(formatMoney(essentialsAt0), formatMoney(running - essentialsAt0)), muted: false })
    if (repeatNote !== null) out.push({ text: repeatNote, muted: false })
  }
  if (M !== undefined && M > 0) out.push({ text: slots.budgetMedicalCarried(formatMoney(M)), muted: true })
  else if (M === undefined && anyDollar) out.push({ text: copy.budgetMedicalOwed, muted: false })
  // A saved plan whose out-of-pocket figure is owed has no answer, so B9 uses no figure yet (the 2026-12-10 build's
  // review, finding 6). With every saved line removed, a Save keeps S as the one figure, so nothing differs.
  const governs = budgetGoverns(draft.budget)
  const saveMoves = items.length === 0 ? !governs : Math.round(running + (M ?? 0)) !== Math.round(S ?? 0)
  if (S !== undefined && !medicalOwed(draft.budget, S, M) && saveMoves) {
    if (!governs && M !== undefined && M > 0 && medicalExceedsTotal(S, M)) out.push({ text: slots.budgetMedicalExceedsTotal(formatMoney(M), formatMoney(S)), muted: false })
    out.push({ text: slots.budgetUntilSaved(formatMoney(S), savedRepeats), muted: true })
  }
  if (items.length > 0 && isRampedBudget(items)) out.push({ text: copy.budgetAnchorRampNote, muted: true })
  if (items.length > 0) {
    for (const w of validation.warnings) out.push({ text: w === 'zero-essentials' ? copy.budgetWarnZeroEssentials : copy.budgetWarnNoYearZero, muted: true })
  }
  return out
}

/** What Apply does with the staged lines (Card 9; build-gate 2): with nothing staged and no budget governing there is
 *  nothing to commit (`empty`, said aloud, never a silent close); with nothing staged over a governing budget it is the
 *  escape back to One figure (`escape`, never `budget: []`); a line in error blocks (`blocked`); else `apply`. */
export type BudgetApply = 'empty' | 'escape' | 'blocked' | 'apply'

export function budgetApplyFor(items: readonly BudgetLine[], governs: boolean, hasErrors: boolean): BudgetApply {
  if (items.length === 0) return governs ? 'escape' : 'empty'
  return hasErrors ? 'blocked' : 'apply'
}
