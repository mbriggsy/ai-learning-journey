/**
 * src/ui/screens/tax/taxEstimateView.ts: Tax → Tax Estimate → Estimate, the pure composer (tax by year;
 * RightCapital's Tax Estimate, ref §2.18). It reads the plan's own rows in the steady market (the ones Cash Flows shows)
 * and works out no tax: each part is the engine's (`LedgerTaxParts`), each bracket the engine's own table for the year
 * (`bracketsFor`, `capitalGainsBandsFor`), in the plan's own dollars (`priceIndex.ts`' frame), as the run charged it.
 *
 * IN FUTURE DOLLARS (`futureDollars.ts`) the year's figures come off the raised row, and the bands' tops, which are on no
 * row, are raised by that row's own level ({@link raisedTops}). The rates, the shares, the charts and which sentence prints are
 * read on the run in today's dollars, so the switch moves none of them.
 *
 * THE RATE is every tax of the year over the income the year's return starts from (Form 1040's total income, before
 * deductions; the Details tab prints the same figure). A year with none has no rate.
 *
 * ONE YEAR'S FIGURES ADD UP BY HAND: every part prints to the dollar and the total is the sum of the printed parts.
 */
import type { LedgerTaxParts, LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { PriceShift } from '@engine/priceIndex'
import { priceFrameOfMeta, type TableMeta } from '../../workbench/tableRun'
import { bracketsFor, capitalGainsBandsFor } from '@engine/taxCore'
import { buildYTicks, niceLattice } from '@viz/bandData'
import type { YearSource } from '@viz/charts/incomeSourcesOptions'
import { copy, slots } from '../../copy'
import type { TimeAxis } from '../../displaySettings'
import { formatEnteredDollar } from '../../money'
import { everOwnDeposit } from '@shared/depositSteps'
import { inTodaysDollars, levelAt } from '../../futureDollars'
import { buysToday, futureLines, wordsOn } from '../../futureDollarsWords'
import type { RunRows } from '../retirement/cashFlowsView'
import { stillHeld } from '../retirement/analysisRuns'
import { scrubberStopIndex, scrubberYearsOf, type MapsScrubber } from '../retirement/mapsView'
import { axisPastNote, comparisonAxis } from './taxRunsView'

export type TaxEstimateChart = 'rate' | 'bracket' | 'gains'

export const TAX_ESTIMATE_CHARTS: readonly { readonly id: TaxEstimateChart; readonly label: string; readonly title: string }[] = [
  { id: 'rate', label: copy.taxEstimateChartRate, title: copy.taxEstimateTitleRate },
  { id: 'bracket', label: copy.taxEstimateChartBracket, title: copy.taxEstimateTitleBracket },
  { id: 'gains', label: copy.taxEstimateChartGains, title: copy.taxEstimateTitleGains },
]

/** A row whose tax the engine split. */
export type SplitRow = LedgerYearRow & { readonly taxParts: LedgerTaxParts }
export const isSplit = (r: LedgerYearRow): r is SplitRow => r.taxParts !== undefined

/** One tax of a year, as the engine wrote it. */
interface TaxPart {
  readonly id: 'federal' | 'gains' | 'surtax' | 'unknown' | 'state' | 'payroll'
  readonly name: string
  readonly read: (r: SplitRow) => number
}

const PARTS: readonly TaxPart[] = [
  { id: 'federal', name: copy.taxEstimatePartFederal, read: (r) => r.taxParts.ordinaryTax },
  { id: 'gains', name: copy.taxEstimatePartGains, read: (r) => r.taxParts.gainsTax },
  { id: 'surtax', name: copy.taxEstimatePartSurtax, read: (r) => r.taxParts.surtax },
  { id: 'unknown', name: copy.taxEstimatePartUnknown, read: (r) => r.taxParts.unknownKindTax },
  { id: 'state', name: copy.taxEstimatePartState, read: (r) => r.taxParts.stateTax },
  { id: 'payroll', name: copy.workbenchLinePayroll, read: (r) => r.workingYear?.payrollTax ?? 0 },
]

/** The rate chart's three kinds, bottom-up (RightCapital's: federal, state, payroll). */
const KINDS: readonly { readonly id: string; readonly name: string; readonly parts: readonly TaxPart['id'][]; readonly colorIndex: number; readonly pattern: YearSource['pattern'] }[] = [
  { id: 'federal', name: copy.taxEstimateKindFederal, parts: ['federal', 'gains', 'surtax', 'unknown'], colorIndex: 0, pattern: 'solid' },
  { id: 'state', name: copy.taxEstimateKindState, parts: ['state'], colorIndex: 1, pattern: 'dots' },
  { id: 'payroll', name: copy.taxEstimateKindPayroll, parts: ['payroll'], colorIndex: 2, pattern: 'hatch' },
]

/** Whole dollars, as every figure of the page prints. */
export const dollars = (n: number): number => Math.round(Math.max(0, n))
export const printed = (n: number): string => `$${formatEnteredDollar(dollars(n))}`
/** A figure that can be under $0 (a year whose past losses are more than its income), in the parentheses every table uses. */
export const printedSigned = (n: number): string => (dollars(-n) > 0 ? `(${printed(-n)})` : printed(n))

/** What a loss from past years takes off a year's OTHER income, as it prints: off the year's income and no single part of it
 *  (`LedgerTaxParts.capitalLoss`). What came off the gains is already off `gain`. */
export const pastLossesOf = (r: SplitRow): number => dollars(r.taxParts.capitalLoss?.other ?? 0)

/** The year's sentence about past losses, or none: the same words on the 1040's line 7a, Tax Estimate and Calibration. */
export function pastLossesWords(r: SplitRow, year: number, meta: Pick<TableMeta, 'pastLossesLowerNc'>): string[] {
  const loss = r.taxParts.capitalLoss
  if (loss === undefined || (dollars(loss.gains) === 0 && dollars(loss.other) === 0)) return []
  const fig = (n: number): string | null => (dollars(n) > 0 ? printed(n) : null)
  return [slots.taxYearPastLosses(year, fig(loss.gains), fig(loss.other), fig(loss.kept), fig(loss.left), meta.pastLossesLowerNc)]
}

/** A year's income before deductions as it prints: the sum of its rounded pieces, so Tax Estimate, the 1040 and
 *  Calibration's pieces never show one figure a dollar apart. Under $0 where past losses are more than the rest. */
export function printedIncomeOf(r: SplitRow): number {
  const p = r.taxParts
  const pieces = [
    ...r.payTaxableByPerson,
    ...r.otherIncomeByPerson.map((o) => o.taxable),
    p.enteredInvestment,
    p.pretaxTaxed,
    r.conversion,
    p.inheritedTaxed,
    p.interest,
    p.gain,
    p.socialSecurityTaxed,
  ]
  return pieces.reduce((s, x) => s + dollars(x), 0) - pastLossesOf(r)
}

/** A year's deductions as they print, one figure a line, adding up by hand: the itemized costs less the high-income cut, or the
 *  standard deduction and the giving allowed beside it; then the senior deduction. */
export interface PrintedDeduction {
  /** PRESENT only in a year the itemized costs beat the standard deduction; `total` is what they come to. */
  readonly itemized?: { readonly stateAndLocal: number; readonly homeInterest: number; readonly giving: number; readonly medical: number; readonly cut: number; readonly total: number }
  readonly standard: number
  readonly giving: number
  readonly senior: number
  readonly total: number
}

export function printedDeductionPartsOf(r: SplitRow): PrintedDeduction {
  const p = r.taxParts
  const senior = dollars(p.seniorBonus)
  if (p.itemized !== undefined) {
    const [stateAndLocal, homeInterest, giving, medical, cut] = [p.itemized.stateAndLocal, p.itemized.homeInterest, p.itemized.giving, p.itemized.medical, p.itemized.cut].map(dollars) as [number, number, number, number, number]
    const total = stateAndLocal + homeInterest + giving + medical - cut
    return { itemized: { stateAndLocal, homeInterest, giving, medical, cut, total }, standard: 0, giving: 0, senior, total: total + senior }
  }
  const total = dollars(p.deduction)
  const giving = dollars(p.nonItemizerGiving ?? 0)
  return { standard: total - senior - giving, giving, senior, total }
}

/** The deductions a year uses, as they print: never more than its printed income, and none against an income under $0. */
export const printedDeductionOf = (r: SplitRow): number => Math.max(0, Math.min(printedIncomeOf(r), printedDeductionPartsOf(r).total))

/** Which deduction the year used and why, on a plan that holds costs to deduct; nothing on any other. Tax Estimate and
 *  Calibration print the same words. The year the money runs out takes the larger deduction as any other does. */
export function deductionWords(r: SplitRow, year: number, meta: Pick<TableMeta, 'deducts'>): string[] {
  if (meta.deducts === undefined) return []
  const { itemized } = printedDeductionPartsOf(r)
  return [itemized !== undefined ? slots.taxYearItemized(year, printed(itemized.total)) : slots.taxYearStandard(year)]
}

/** A year's whole taxable income as the 1040's line 15 prints it. Calibration's gains and income charts print the same one. */
export const printedTaxableOf = (r: SplitRow): number => Math.max(0, printedIncomeOf(r) - printedDeductionOf(r))

/** A share of income as a percent to one decimal. */
const tenths = (share: number): number => Math.round(share * 1000)
const pct = (share: number): string => slots.analysisPercent((tenths(share) / 10).toFixed(1))

/** The top bracket a year's income reaches: the one its last dollar sits in (0 with no taxable income). */
export function topRate(r: SplitRow, year: number, priceShift: PriceShift): number {
  const income = r.taxParts.ordinaryTaxable
  if (dollars(income) === 0) return 0
  return bracketsFor(r.filing, year, priceShift).find((b) => b.upTo === null || dollars(income) <= dollars(b.upTo))!.rate
}

/** Past losses are left after the year, so they would cover its next dollar of gain. */
const lossCoversNextGain = (r: SplitRow): boolean => dollars(r.taxParts.capitalLoss?.left ?? 0) > 0

/** The rate the year's NEXT dollar of long-term gain would pay, on top of its taxable income: the chart and its sentence,
 *  true in a year with gains and in one with none. Income exactly at a rate's top pays the next rate up. While past losses are
 *  left, they cover that dollar: 0%. In the year they run out, the dollar uses up a loss that was coming off the rest of the
 *  income, so it costs that income's own rate. */
export function nextGainRate(r: SplitRow, year: number, priceShift: PriceShift): number {
  if (lossCoversNextGain(r)) return 0
  if (pastLossesOf(r) > 0) return topRate(r, year, priceShift)
  const top = r.taxParts.ordinaryTaxable + r.taxParts.gainTaxable
  return capitalGainsBandsFor(r.filing, year, priceShift).find((b) => b.upTo === null || dollars(top) < dollars(b.upTo))!.rate
}

/** The rate the year's last dollar of gain sits in: the row the gains table marks. */
export function gainRate(r: SplitRow, year: number, priceShift: PriceShift): number {
  const top = r.taxParts.ordinaryTaxable + r.taxParts.gainTaxable
  return capitalGainsBandsFor(r.filing, year, priceShift).find((b) => b.upTo === null || dollars(top) <= dollars(b.upTo))!.rate
}

export interface BandRow {
  readonly id: string
  readonly rate: string
  /** "$24,800 to $100,800". */
  readonly range: string
  /** The year's income in the band, or null for none. */
  readonly inside: string | null
  /** The band the year's last dollar sits in. */
  readonly top: boolean
}

interface Band {
  readonly rate: number
  readonly upTo: number | null
}

/** A year's bands with their tops in the dollars its row stands in: `level` is that row's own ({@link levelAt}), never a rounded one. */
const raisedTops = (bands: readonly Band[], level: number): readonly Band[] => bands.map((b) => ({ rate: b.rate, upTo: b.upTo === null ? null : b.upTo * level }))

/** A table of bands and the part of `[from, to]` in each. */
function bandRows(bands: readonly Band[], from: number, to: number, topAt: number): BandRow[] {
  let floor = 0
  return bands.map((b) => {
    const low = floor
    const high = b.upTo ?? Number.POSITIVE_INFINITY
    floor = high
    const inside = Math.max(0, Math.min(to, high) - Math.max(from, low))
    return {
      id: String(Math.round(b.rate * 100)),
      rate: slots.analysisPercent(String(Math.round(b.rate * 100))),
      range: b.upTo === null ? slots.taxEstimateBandOver(printed(low)) : slots.taxEstimateBand(printed(low), printed(high)),
      inside: dollars(inside) > 0 ? printed(inside) : null,
      top: dollars(inside) > 0 && b.rate === topAt,
    }
  })
}

export type TaxEstimateView =
  | { readonly kind: 'waiting' | 'withheld'; readonly words: string }
  | {
      readonly kind: 'chart'
      readonly chart: TaxEstimateChart
      readonly title: string
      /** The chart's columns, or none where the money runs out in the first year. */
      readonly sources: readonly YearSource[]
      /** Said in the chart's place where it has no column. */
      readonly noChartWords: string
      /** Years with no income for tax: no rate, so a blank slot on the rate chart and never a 0% column. Each with its spoken sentence. */
      readonly blanks: readonly { readonly year: number; readonly point: string }[]
      readonly ticks: readonly { readonly value: number; readonly label: string }[]
      readonly axisTitle: string
      readonly axisOffset: number
      readonly ranOut?: { readonly year: number; readonly label: string }
      readonly scrubber: MapsScrubber
      /** The chosen year as the scrubber prints it. */
      readonly heading: string
      readonly year: number
      /** The chosen year's taxes: only the parts some year of the plan has, so the list holds still as the year moves. */
      readonly parts: readonly { readonly id: string; readonly name: string; readonly amount: string; readonly share: string | null }[]
      readonly total: { readonly amount: string; readonly share: string | null }
      /** The income the shares are of. */
      readonly income: string
      /** That income beside what it is in today's dollars, or null where the two are one. */
      readonly incomeToday: string | null
      /** Said where the printed shares don't add up to the printed total by hand. */
      readonly shareNote: string | null
      readonly bracketWords: string
      readonly gainWords: string
      readonly brackets: readonly BandRow[]
      readonly gainBrackets: readonly BandRow[]
      readonly filingWords: string
      /** What the chosen year's figures leave out, beside them. */
      readonly yearNotes: readonly string[]
      readonly notes: readonly string[]
      readonly updating: boolean
    }

export interface TaxEstimateInput {
  readonly chart: TaxEstimateChart
  /** The chosen calendar year, or null for the plan's first. */
  readonly year: number | null
  readonly plan: RunRows
  readonly timeAxis: TimeAxis
  /** Whether the plan prices the state's income tax, in the words every figured page uses. */
  readonly stateClause: string | null
  readonly ruleClause?: string | null
  /** {@link makesHsaDeposits} of the plan's draft: a row's own HSA figure holds the employer's money too. */
  readonly ownHsaDeposits: boolean
}

/** Whether the household puts its own money in an HSA, now or from a later year. The employer's is never pay, so it leaves nothing uncounted. */
export const makesHsaDeposits = (draft: Pick<ScenarioDraft, 'enteredAccounts'>): boolean =>
  (draft.enteredAccounts ?? []).some((a) => a.kind === 'hsa' && everOwnDeposit(a))

/** The chosen year among the plan's split years, clamped to them, and the slider over them. */
export function chosenYear(plan: Extract<RunRows, { kind: 'ready' }>, asked: number | null): { readonly rows: readonly SplitRow[]; readonly row: SplitRow; readonly year: number; readonly scrubber: MapsScrubber } | null {
  const rows = plan.rows.filter(isSplit)
  if (rows.length === 0) return null
  const years = scrubberYearsOf(plan.meta, rows)
  const found = asked === null ? 0 : years.findIndex((y) => y.year >= asked)
  const index = found === -1 ? years.length - 1 : found
  return {
    rows,
    row: rows[index]!,
    year: years[index]!.year,
    scrubber: {
      label: copy.mapsYearLabel,
      years,
      index,
      stopIndex: scrubberStopIndex(years),
      stopMark: copy.mapsWorkStops,
      endMark: rows.at(-1)!.ranOut ? copy.cashFlowsShortYear : null,
    },
  }
}

/** Whether a year's taxes leave out Pennsylvania's tax on pay: a working year whose cost is the household's own figure. From
 *  `spendingFrom` (`TableMeta.spendingFrom`) a year with pay charges Retirement expenses, and the run prices that tax. */
const leavesOutStateOnPay = (row: SplitRow, stateReading: string, spendingFrom: number | undefined): boolean =>
  row.workingYear !== undefined && stateReading === 'class-based' && (spendingFrom === undefined || row.t < spendingFrom)

/** On a plan for the one left, in the year of the passing alone: why it shows one person's rates. */
export const passedYearNote = (meta: TableMeta, year: number): string[] => (meta.passed?.year === year ? [slots.taxPassedYearOne(meta.passed.who, year)] : [])

/** What one year's taxes leave out, said in a year it touches: Pennsylvania's tax on pay (it sits in the household's own
 *  working-year cost), and the 10% tax on an early withdrawal. Both tabs print it. */
export function yearTaxNotes(row: SplitRow, stateReading: string, spendingFrom: number | undefined): string[] {
  return [
    ...(leavesOutStateOnPay(row, stateReading, spendingFrom) ? [copy.taxYearStateOnPay] : []),
    ...(row.ranOut ? [`${copy.taxYearRanOutPart}${stillHeld(row)}`] : []),
    ...(row.earlyPretaxDraw ? [copy.taxYearEarlyDraw] : []),
  ]
}

/** The page's state line. In a working year of a state whose tax on pay B9 leaves out, it is held back: it says the state's
 *  tax is all counted, and {@link yearTaxNotes} says what isn't. */
export const stateClauseIn = (row: SplitRow, stateReading: string, clause: string | null, spendingFrom: number | undefined): string[] =>
  clause === null || leavesOutStateOnPay(row, stateReading, spendingFrom) ? [] : [clause]

/** Whether some working year takes a pre-tax deposit off its pay. */
export const makesPretaxDeposits = (rows: readonly SplitRow[]): boolean =>
  rows.some((r) => r.workingYear !== undefined && dollars(r.payByPerson.reduce((a, b) => a + b, 0) - r.payTaxableByPerson.reduce((a, b) => a + b, 0)) > 0)

/** What comes off pay before tax, in the words for a plan with health premiums among it or the words for one without; and where
 *  a working year has none left (a smaller job, or cover that ended), that they stop. */
export function beforeTaxNotes(rows: readonly SplitRow[], withPremiums: string, deposits: string): string[] {
  if (!rows.some((r) => (r.pretaxPremium ?? 0) > 0)) return [deposits]
  const stops = rows.some((r) => r.workingYear !== undefined && r.pretaxPremium === undefined)
  return [withPremiums, ...(stops ? [copy.taxBeforeTaxPremiumsStop] : [])]
}

/** What the page's income leaves out, or can't, in the plan's working years: read off the rows, so never said of a plan
 *  that makes no such deposit. */
function depositNotes(rows: readonly SplitRow[], ownHsaDeposits: boolean): string[] {
  return [
    ...(makesPretaxDeposits(rows) ? beforeTaxNotes(rows, copy.taxEstimateBeforeTaxNote, copy.taxEstimateDepositsNote) : []),
    ...(ownHsaDeposits && rows.some((r) => r.workingYear !== undefined && dollars(r.contribution.hsa) > 0) ? [copy.taxEstimateHsaNote] : []),
  ]
}

/** What a year says about its dollars: its income beside what that is in today's dollars, and the lines every turned page
 *  says once. Nothing where the year's dollars are today's. Both tabs print it. */
export function yearDollarLines(meta: TableMeta, row: SplitRow): { readonly incomeToday: string | null; readonly rest: readonly string[] } {
  const [incomeToday = null, ...rest] = futureLines(meta, row.t, { balances: false, income: true, large: buysToday(meta, row.t, printedIncomeOf(row)) })
  return { incomeToday, rest }
}

export function taxEstimateView(input: TaxEstimateInput): TaxEstimateView {
  const { plan, chart } = input
  if (plan.kind === 'withheld') return { kind: 'withheld', words: plan.words }
  if (plan.kind === 'error') return { kind: 'withheld', words: copy.calibrationError }
  if (plan.kind !== 'ready') return { kind: 'waiting', words: copy.calibrationWaiting }
  const chosen = chosenYear(plan, input.year)
  if (chosen === null) return { kind: 'withheld', words: copy.taxYearNoSplit }
  const { row, year, scrubber } = chosen
  const { rows, row: today } = chosenYear(inTodaysDollars(plan), input.year)!
  const { meta } = plan
  const level = levelAt(meta, row.t)
  const start = meta.startCalendarYear
  // The plan's own run (a stress copy never draws this page), so its own price frame with no stress.
  const priceShift = priceFrameOfMeta(meta)
  const last = plan.rows.at(-1)!
  // The year the money runs out is a band, never a column: its tax is on part of a year's money.
  const drawn = rows.filter((r) => !r.ranOut)
  const at = (r: SplitRow, value: number) => ({ year: start + r.t, value })

  const partOf = new Map(PARTS.map((p) => [p.id, p] as const))
  const rateOf = (r: SplitRow, ids: readonly TaxPart['id'][]): number =>
    (ids.reduce((s, id) => s + Math.max(0, partOf.get(id)!.read(r)), 0) / r.taxParts.agi) * 100
  const hasIncome = (r: SplitRow): boolean => dollars(r.taxParts.agi) > 0
  const rated = drawn.filter(hasIncome)
  const sources: YearSource[] =
    (chart === 'rate' ? rated : drawn).length === 0
      ? []
      : chart === 'rate'
      ? KINDS.map((k) => ({ id: k.id, name: k.name, colorIndex: k.colorIndex, pattern: k.pattern, points: rated.map((r) => at(r, rateOf(r, k.parts))) })).filter(
          (s) => s.id === 'federal' || s.points.some((p) => p.value > 0),
        )
      : chart === 'bracket'
        ? [{ id: 'bracket', name: copy.taxEstimateChartBracket, colorIndex: 0, pattern: 'solid', points: drawn.map((r) => at(r, topRate(r, start + r.t, priceShift) * 100)) }]
        : [{ id: 'gains', name: copy.taxEstimateChartGains, colorIndex: 0, pattern: 'solid', points: drawn.map((r) => at(r, nextGainRate(r, start + r.t, priceShift) * 100)) }]
  const tops = (sources[0]?.points ?? []).map((_, i) => sources.reduce((s, src) => s + src.points[i]!.value, 0))
  const lattice = niceLattice(Math.max(10, ...tops))
  const ticks = buildYTicks(lattice, (n) => slots.analysisPercent(String(Math.round(n * 10) / 10))).map((t) => ({ value: t.dollars, label: t.label }))

  const income = printedIncomeOf(today)
  const share = (n: number): string | null => (income <= 0 ? null : pct(n / income))
  // Listed off the rows as they print, so the total holds every dollar shown.
  const parts = PARTS.filter((p) => p.id === 'federal' || chosen.rows.some((r) => dollars(p.read(r)) > 0)).map((p) => ({ id: p.id, name: p.name, value: dollars(p.read(row)), today: dollars(p.read(today)) }))
  const total = parts.reduce((s, p) => s + p.value, 0)
  const totalToday = parts.reduce((s, p) => s + p.today, 0)
  const percentWord = (rate: number): string => slots.analysisPercent(String(Math.round(rate * 100)))
  const top = topRate(today, year, priceShift)
  const gTop = gainRate(today, year, priceShift)
  const gNext = percentWord(nextGainRate(today, year, priceShift))
  const { ordinaryTaxable, gainTaxable } = row.taxParts
  const axis = comparisonAxis(meta, input.timeAxis)
  const { incomeToday, rest } = yearDollarLines(meta, row)

  return {
    kind: 'chart',
    chart,
    title: slots.taxStratInMarket(TAX_ESTIMATE_CHARTS.find((c) => c.id === chart)!.title, true),
    sources,
    noChartWords: drawn.length === 0 ? copy.taxEstimateNoChart : copy.taxEstimateNoRate,
    blanks:
      chart === 'rate'
        ? drawn.filter((r) => !hasIncome(r)).map((r) => ({ year: start + r.t, point: slots.taxEstimateNoRatePoint(axis.axisTitle, start + r.t + axis.axisOffset) }))
        : [],
    ticks,
    axisTitle: axis.axisTitle,
    axisOffset: axis.axisOffset,
    ...(last.ranOut ? { ranOut: { year: start + last.t, label: slots.analysisEndWord(start + last.t) } } : {}),
    scrubber,
    heading: scrubber.years[scrubber.index]!.text,
    year,
    parts: parts.map((p) => ({ id: p.id, name: p.name, amount: printed(p.value), share: share(p.today) })),
    total: { amount: printed(total), share: share(totalToday) },
    income: slots.taxEstimateIncome(year, printedSigned(printedIncomeOf(row))),
    incomeToday,
    shareNote: income > 0 && parts.reduce((s, p) => s + tenths(p.today / income), 0) !== tenths(totalToday / income) ? copy.taxEstimateSharesRounded : null,
    bracketWords: top === 0 ? slots.taxEstimateNoBracket(year) : slots.taxEstimateTopBracket(year, percentWord(top)),
    gainWords: [
      lossCoversNextGain(today) ? copy.taxEstimateGainCovered : dollars(today.taxParts.gainTaxable) > 0 ? slots.taxEstimateGainTop(gNext) : slots.taxEstimateGainNone(gNext),
      ...(dollars(today.taxParts.surtax) > 0 ? [copy.taxEstimateGainSurtax] : []),
    ].join(' '),
    brackets: bandRows(raisedTops(bracketsFor(row.filing, year, priceShift), level), 0, ordinaryTaxable, top),
    gainBrackets: bandRows(raisedTops(capitalGainsBandsFor(row.filing, year, priceShift), level), ordinaryTaxable, ordinaryTaxable + gainTaxable, gTop),
    filingWords: row.filing === 'mfj' ? slots.taxEstimateFilingJoint(year) : slots.taxEstimateFilingSingle(year),
    // The essentials line leads: it explains the drop in the columns beside it, so it shows in the first frame with the total.
    yearNotes: [...passedYearNote(meta, year), ...(meta.track === 'floor' ? [copy.taxEstimateFloorTrack] : []), ...pastLossesWords(row, year, meta), ...deductionWords(row, year, meta), ...(row.workingYear !== undefined ? [copy.taxYearWorking] : []), ...yearTaxNotes(row, meta.stateTaxReading, meta.spendingFrom), ...rest],
    notes: [
      copy.taxEstimateIncomeNote,
      ...axisPastNote(meta, plan.rows, input.timeAxis),
      ...depositNotes(rows, input.ownHsaDeposits),
      wordsOn(meta, 'taxEstimateBandsNote'),
      ...stateClauseIn(row, meta.stateTaxReading, input.stateClause, meta.spendingFrom),
      ...(parts.some((p) => p.id === 'unknown') ? [copy.taxYearUnknownKind] : []),
      ...(last.ranOut ? [slots.taxYearRunsOut(start + last.t)] : []),
      ...(rows.length < plan.rows.length ? [copy.taxYearSomeNoSplit] : []),
      ...(input.ruleClause != null ? [input.ruleClause] : []),
    ],
    updating: plan.updating,
  }
}
