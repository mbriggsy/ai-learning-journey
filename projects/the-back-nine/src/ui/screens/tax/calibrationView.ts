/**
 * src/ui/screens/tax/calibrationView.ts: Tax → Tax Strategies → Calibration, the pure composer (gap 6's U8;
 * `docs/plans/features/fill-to-a-line-build-spec.md` R11 to R13, KTD9 to KTD11; RightCapital's Calibration tab, ref §2.17,
 * `rcsite-tax-planning-roth-conversion-modeling.png` and `help-tax-tax-strategies-calibration-tab-05.png`).
 *
 * THE TWO RUNS (KTD9). The with-conversions rows are the committed answer's own (`planRows`, the plan as it stands, on the
 * date route at its crowned stop year as Cash Flows reads it); the without-conversions rows are one slot run of the bundle
 * `{ roth: none }`, asked only while the tab shows and the plan holds a Roth plan. With no Roth plan, the plan's area
 * alone. Every gap and overage is measured from the plan's own rows; the without run is drawn, never measured from, with
 * one exception: the year its conversions take past the marketplace limit ({@link marketplaceCrossing}).
 *
 * THE THREE CHARTS (KTD10), one at a time behind a switcher, as Details switches tables: the bracket tops over the
 * ordinary taxable income the brackets read (`bracketIncome`, gap 6's U6); the Medicare surcharge lines over the income
 * Medicare reads, over the income years it bills (year t is billed when the plan's row t + 2 prices a Medicare bill,
 * Details' own read), so the chart ends two years before the run does; and the marketplace limit over the income the
 * marketplace reads, over the years priced on the marketplace under rules with a limit. A chart with no such year is
 * absent, not empty. Each line is a year-by-year series (it moves with the filing, prices and the people living), its
 * value in the year's own frame through the one line helper (`magiLandscape.lineValueFor`, the engine's frame: the row's
 * filing, the Medicare schedule compared for the year, the year's marketplace table, the people living), named at its
 * right end (R13). A chart draws the lines that bound its income plus the next one above, and the plan's own line.
 *
 * THE READOUT (KTD10, KTD11, R12). The chosen year (Maps' year scrubber, `scrubberYearsOf`): the one sentence that names
 * the year's conversion (floored, `formatActionableDollar`), the year's income (to the dollar, rounded up), and where it
 * sits against each drawn line, with both endpoints: each gap and overage to the dollar from the income as printed, so
 * the figures add up and still lean no way rosy (a gap never above the truth, an overage never below it); the gains chart
 * alone prints the 1040's line 15 instead, since no conversion fills to a gains rate's top. Lines off the
 * shown chart, read against an income the readout does not print, keep `formatActionableDollar`'s floor. A gap is a gap in that line's income, never an amount to add or convert
 * (on `healthss` a converted dollar adds more than a dollar of it). Under U5's ruling a Medicare gap counts from where a
 * fill stops (`magiLandscape.lineAim`, the line already published when the year's money moves), so a year filled to it
 * shows none; an overage counts from the line itself and names the bill it lands on.
 */
import {
  BRACKET_TOP_LINE_PERCENT,
  BRACKET_TOP_LINES,
  isBracketTopLine,
  isMedicareLine,
  isRothStretches,
  MARKETPLACE_LIMIT_LINE,
  MEDICARE_LINE_NUMBER,
  MEDICARE_LINES,
  type ConversionLine,
  type LedgerYearRow,
  type RothConversionPlan,
} from '@shared/model'
import { capitalLossLimit } from '@engine/constants'
import { irmaa } from '@engine/constants/health'
import { capitalGainsBandsFor } from '@engine/taxCore'
import { acaTableForCoverageYear, irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { lineAim, lineValueFor, type LineFrame } from '@engine/magiLandscape'
import type { PriceShift } from '@engine/priceIndex'
import { buildYTicks, niceLattice, type DollarLattice } from '@viz/bandData'
import type { YearSource } from '@viz/charts/incomeSourcesOptions'
import { INHERITED_COLOR_INDEX } from '@viz/palette'
import type { PairSeries, YearPoint } from '@viz/charts/stackedAreasOptions'
import { copy, slots } from '../../copy'
import type { TimeAxis } from '../../displaySettings'
import { formatActionableDollar, formatCeilingDollar, formatEnteredDollar, mmAxisFormatterFor } from '../../money'
import { conversionLineName, lineStretchesOf } from '../../rothLinePlan'
import { marketplaceCrossing } from '../../marketplaceCrossing'
import { sentenceDollars } from '../../yieldDollars'
import { taxableYieldProfile } from '@intake/taxableYield'
import { priceFrameOfMeta, type TableMeta } from '../../workbench/tableRun'
import { stillHeld } from '../retirement/analysisRuns'
import type { RunRows } from '../retirement/cashFlowsView'
import { scrubberStopIndex, scrubberYearsOf, type MapsScrubber } from '../retirement/mapsView'
import { beforeTaxNotes, chosenYear, deductionWords, dollars, isSplit, makesPretaxDeposits, passedYearNote, pastLossesOf, pastLossesWords, printed, printedDeductionOf, printedSigned, printedTaxableOf, type SplitRow } from './taxEstimateView'
import { axisPastNote, comparisonAxis, type ComparisonAxis } from './taxRunsView'

export type CalibrationChart = 'brackets' | 'gains' | 'pieces' | 'medicare' | 'marketplace'

/** The two tops of the long-term gains rates, the gains chart's lines (tax by year). No conversion fills to one, so they
 *  are no {@link ConversionLine}. */
type GainLine = 'gains-0' | 'gains-15'
export type CalibrationLineId = ConversionLine | GainLine
const GAIN_LINES: readonly GainLine[] = ['gains-0', 'gains-15']
const isGainLine = (line: CalibrationLineId): line is GainLine => line === 'gains-0' || line === 'gains-15'

const CHART_LABEL: Readonly<Record<CalibrationChart, string>> = {
  brackets: copy.calibrationChartBrackets,
  gains: copy.calibrationGainsChart,
  pieces: copy.calibrationPiecesChart,
  medicare: copy.calibrationChartMedicare,
  marketplace: copy.calibrationChartMarketplace,
}

const CHART_TITLE: Readonly<Record<CalibrationChart, string>> = {
  brackets: copy.calibrationTitleBrackets,
  gains: copy.calibrationGainsTitle,
  pieces: copy.calibrationPiecesTitle,
  medicare: copy.calibrationTitleMedicare,
  marketplace: copy.calibrationTitleMarketplace,
}

const CHART_ORDER: readonly CalibrationChart[] = ['brackets', 'medicare', 'marketplace', 'pieces', 'gains']

/** A line's ink (`chartTheme.css`'s `.b9-cal-<hue>`). RightCapital's bracket hues, but the 12% top in deep indigo where
 *  theirs is teal: teal merges with the plan's green area under protanopia (0.011), deep indigo clears it (0.281). Every
 *  pairing a chart draws is a row of `palette.ts`'s RC_PAIRS. */
export type LineHue = 'sky' | 'deep-indigo' | 'sand-ink' | 'orange' | 'red' | 'stone'

export const LINE_HUE: Readonly<Record<CalibrationLineId, LineHue>> = {
  'gains-0': 'sand-ink',
  'gains-15': 'orange',
  'bracket-10': 'sky',
  'bracket-12': 'deep-indigo',
  'bracket-22': 'sand-ink',
  'bracket-24': 'orange',
  'bracket-32': 'red',
  'bracket-35': 'stone',
  'medicare-1': 'sand-ink',
  'medicare-2': 'orange',
  'medicare-3': 'red',
  'medicare-4': 'deep-indigo',
  'medicare-5': 'sky',
  'marketplace-limit': 'deep-indigo',
}

/** Each chart's lines, lowest first. */
const FAMILY: Readonly<Record<CalibrationChart, readonly CalibrationLineId[]>> = {
  brackets: BRACKET_TOP_LINES,
  gains: GAIN_LINES,
  pieces: [],
  medicare: MEDICARE_LINES,
  marketplace: [MARKETPLACE_LIMIT_LINE],
}

const GAIN_LINE_PERCENT: Readonly<Record<GainLine, number>> = { 'gains-0': 0, 'gains-15': 15 }

/** A line's label at its right end (R13). */
function endLabel(line: CalibrationLineId): string {
  if (isGainLine(line)) return slots.calibrationBracketEnd(GAIN_LINE_PERCENT[line])
  if (isBracketTopLine(line)) return slots.calibrationBracketEnd(BRACKET_TOP_LINE_PERCENT[line])
  if (isMedicareLine(line)) return slots.calibrationMedicareEnd(MEDICARE_LINE_NUMBER[line])
  return copy.calibrationLimitEnd
}

export interface CalibrationLine {
  readonly id: CalibrationLineId
  /** Printed at the line's right end, and the line's name in the tooltip. */
  readonly end: string
  readonly hue: LineHue
  readonly points: readonly YearPoint[]
}

export interface CalibrationReadLine {
  readonly id: CalibrationLineId
  readonly state: 'under' | 'at' | 'past-aim' | 'over'
  readonly words: string
}

export interface CalibrationReadout {
  /** The year's conversion sentence (KTD11), only where the plan holds a Roth plan. */
  readonly conversion: string | null
  readonly income: string
  /** Where the year's income sits against each drawn line, lowest line first. */
  readonly lines: readonly CalibrationReadLine[]
  /** On every chart: the plan's conversions take the year past the marketplace limit and the run without them stays
   *  under it ({@link marketplaceCrossing}), with what that costs the year. Null otherwise. */
  readonly crossing: string | null
}

export type CalibrationView =
  | { readonly kind: 'waiting' | 'withheld'; readonly words: string; readonly notes: readonly string[] }
  | (ComparisonAxis & {
      readonly kind: 'chart'
      /** The switcher's charts: only those the run has (KTD10: absent, never empty). */
      readonly charts: readonly { readonly id: CalibrationChart; readonly label: string }[]
      readonly chart: CalibrationChart
      readonly title: string
      readonly areas: readonly [PairSeries] | readonly [PairSeries, PairSeries]
      readonly lines: readonly CalibrationLine[]
      readonly lattice: DollarLattice
      readonly axisDollar: (dollars: number) => string
      /** An income area's value as the tooltip prints it: rounded UP to the dollar, the readout's grain, beside lines to
       *  the dollar (U11: the shared $10,000 step printed "~$230,000" beside "Line 1: $232,859" in a year $800 over it). */
      readonly areaFigure: (dollars: number) => string
      readonly scrubber: MapsScrubber
      /** The chosen year as the scrubber prints it ("2027, age 63/61"). */
      readonly heading: string
      readonly readout: CalibrationReadout
      /** Notes on what the shown chart draws, in reading order, under the readout. */
      readonly chartNotes: readonly string[]
      /** The page's notes after the chart's (the unapplied tray change), then the yield lines and the caveat. */
      readonly notes: readonly string[]
      readonly updating: boolean
    })
  | CalibrationPieces

/** What makes up each year's income for tax (tax by year): columns, not areas against lines, so its own shape. */
export type CalibrationPieces = ComparisonAxis & {
  readonly kind: 'pieces'
  readonly charts: readonly { readonly id: CalibrationChart; readonly label: string }[]
  readonly chart: 'pieces'
  readonly title: string
  readonly sources: readonly YearSource[]
  readonly ticks: readonly { readonly value: number; readonly label: string }[]
  readonly ranOut?: { readonly year: number; readonly label: string }
  readonly scrubber: MapsScrubber
  readonly heading: string
  /** The chosen year's pieces, to the dollar, adding up to the total by hand (past losses, in parentheses, come off); then
   *  what is left after deductions. */
  readonly pieces: readonly { readonly id: string; readonly name: string; readonly amount: string }[]
  readonly total: string
  readonly deduction: string
  /** Its row's name: it says which deduction the year used on a plan that holds costs to deduct. */
  readonly deductionName: string
  readonly taxable: string
  readonly crossing: string | null
  readonly chartNotes: readonly string[]
  readonly notes: readonly string[]
  readonly updating: boolean
}

export interface CalibrationInput {
  readonly chart: CalibrationChart
  /** The chosen calendar year, or null for the shown chart's first. */
  readonly year: number | null
  /** The plan as it stands: the committed answer's rows (steady market). */
  readonly plan: RunRows
  /** The same plan with `{ roth: none }`, or null where the plan holds no Roth plan (one area alone). */
  readonly without: RunRows | null
  /** The Roth plan the rows ran under (the committed answer's draft's). */
  readonly rothPlan: RothConversionPlan | undefined
  /** The draft's subsidy rules: the enhanced rules carry no marketplace limit. */
  readonly enhancedSubsidies: boolean
  readonly timeAxis: TimeAxis
  /** The Action Items tray holds a Roth change not yet applied (Scope Boundaries: said, never drawn). */
  readonly trayRoth: boolean
  /** The key of the committed answer `rothPlan` and `enhancedSubsidies` come from (the table run's, null with none), so a
   *  readout never pairs one answer's rows with another's plan or without run (U11: mid-refigure the crossing netted one
   *  answer's tax against another's). Absent: not checked (a composer test's single answer). */
  readonly answerKey?: string | null
  /** Where the brokerage payouts the run counts come from (`taxableYield.ts`): the estimate, typed forms, or both. */
  readonly yieldSource?: YieldSource
  /** The plan's mix shifts, so its brokerage rates move from the forms' or today's estimate (the shifting mix build). */
  readonly mixMoves?: boolean
  /** `makesHsaDeposits` of the committed draft: the income chart says B9 leaves those deposits in the pay. */
  readonly ownHsaDeposits?: boolean
  /** R23's line (gap 9's U9), where the plan holds a spending style: both areas are your plan with spending as entered
   *  (a rule moves pre-tax draws and so the room under a line). The notes' last line on the figured view; null or absent
   *  with none. */
  readonly ruleClause?: string | null
  /** The household's own Social Security cut (`cutLineOf`), which the income chart's benefit counts. */
  readonly cutLine?: string | null
}

export type YieldSource = 'estimate' | 'forms' | 'mixed'

/** Where a draft's brokerage payouts come from, as the run's one producer reads them (`taxableYieldProfile`): no typed
 *  form, every account with dollars typed, or both. */
export function yieldSourceOf(d: Parameters<typeof taxableYieldProfile>[0]): YieldSource {
  const p = taxableYieldProfile(d)
  return p.typedAccounts.length === 0 ? 'estimate' : p.estimatedAccounts.length === 0 ? 'forms' : 'mixed'
}

// ── The chart's years and incomes ──────────────────────────────────────────────────────────────────────────────

/** A dollar figure on the cent grain (insight 146): every comparison and difference reads the snapped cents, so the
 *  float dust a line-mode fill leaves on its line (within $0.0001, `fillToLine.pbt.test.ts`) reads "at" it, never "about
 *  $1 over". */
const cents = (dollars: number): number => Math.round(dollars * 100)

/** The income each chart's lines read, on one row (undefined where the row has none). */
const INCOME: Readonly<Record<CalibrationChart, (r: LedgerYearRow) => number | undefined>> = {
  brackets: (r) => r.bracketIncome,
  // Gains stack on the ordinary part, so the whole taxable income meets the gains rates' tops.
  gains: (r) => (r.taxParts === undefined ? undefined : r.taxParts.ordinaryTaxable + r.taxParts.gainTaxable),
  pieces: (r) => r.taxParts?.agi,
  medicare: (r) => r.irmaaIncome,
  marketplace: (r) => r.acaIncome,
}

/** One row's own frame for its lines (the engine's, `taxOverlay.ts`'s line search): its calendar year, its filing, the
 *  Medicare schedule compared for the year as an income year, the year's marketplace table only where the year is
 *  priced on the marketplace (its ACA income recorded), and the people living. `priceShift` is the run's own price
 *  frame (a stress copy never draws this page), whose dollars every line is in. */
function frameOf(r: LedgerYearRow, calendarYear: number, enhanced: boolean, priceShift: PriceShift): LineFrame {
  return {
    calendarYear,
    priceShift,
    filing: r.filing,
    irmaaSchedule: irmaaScheduleAsCompared(irmaa.value, calendarYear, priceShift),
    acaTable: r.acaIncome !== undefined ? acaTableForCoverageYear(enhanced, calendarYear) : undefined,
    livingCount: r.alive.filter(Boolean).length,
  }
}

/** A chart line's value in one row's own year. */
function valueOf(line: CalibrationLineId, frame: LineFrame): number | null {
  if (!isGainLine(line)) return lineValueFor(line, frame)
  return capitalGainsBandsFor(frame.filing, frame.calendarYear, frame.priceShift).find((b) => Math.round(b.rate * 100) === GAIN_LINE_PERCENT[line])!.upTo
}

/** The plan's rows a chart spans (KTD10): every row for the bracket tops; for Medicare, each income year whose bill two
 *  years on the plan's run prices (`premiums.medicare > 0`, Details' read) and whose Medicare income is recorded; for the
 *  marketplace, each year priced on the marketplace (ACA income recorded) under rules with a limit. */
function chartRows(chart: CalibrationChart, meta: TableMeta, rows: readonly LedgerYearRow[], enhanced: boolean): LedgerYearRow[] {
  if (chart === 'brackets') return [...rows]
  // Tax by year: the years whose tax the engine split; the gains chart only for a plan with a taxable gain in some year.
  if (chart === 'pieces') return rows.filter(isSplit)
  if (chart === 'gains') return rows.some((r) => (r.taxParts?.gainTaxable ?? 0) >= 1) ? rows.filter(isSplit) : []
  if (chart === 'medicare') {
    const billed = new Set(rows.filter((r) => r.premiums.medicare > 0).map((r) => r.t))
    return rows.filter((r) => billed.has(r.t + irmaa.value.magiLookbackYears) && r.irmaaIncome !== undefined)
  }
  return rows.filter((r) => r.acaIncome !== undefined && lineValueFor(MARKETPLACE_LIMIT_LINE, frameOf(r, meta.startCalendarYear + r.t, enhanced, priceFrameOfMeta(meta))) !== null)
}

/** The lines a chart draws (KTD10): the lines that bound its income, judged in each year's own frame (insight 139: a
 *  line's value and the income it is weighed against are the same year's): in every year of either run, the highest
 *  line under that year's income and the lowest line at or over it; plus the plan's own lines where they are this chart's.
 *  A first death halves a bracket top, so a range taken across years would draw lines no year comes near and flatten
 *  the scale (measured: all five Medicare lines up to about $775,000 over incomes under $260,000). Lowest first.
 *  `incomes` is each run's income by the shown year's index (undefined where that run has no such year). */
function drawnLines(
  chart: CalibrationChart,
  values: ReadonlyMap<CalibrationLineId, readonly number[]>,
  incomes: readonly (readonly (number | undefined)[])[],
  planLines: readonly ConversionLine[],
): CalibrationLineId[] {
  // Each chart's lines rise in every year (the 10% top under the 12%, line 1 under line 2), so the family's order is
  // each year's order.
  const family = FAMILY[chart].filter((l) => values.has(l))
  const keep = new Set<CalibrationLineId>()
  for (const run of incomes) {
    run.forEach((income, i) => {
      if (income === undefined) return
      const at = cents(income)
      const under = family.filter((l) => cents(values.get(l)![i]!) < at)
      const over = family.find((l) => cents(values.get(l)![i]!) >= at)
      if (under.length > 0) keep.add(under.at(-1)!)
      if (over !== undefined) keep.add(over)
    })
  }
  for (const line of planLines) if (family.includes(line)) keep.add(line)
  return family.filter((l) => keep.has(l))
}

/** The top of the chart's scale (KTD10: "the lines that bound its income plus the next one above, so its scale stays
 *  readable"): each year's income on either run and the first drawn line at or over it, and every drawn line's last value,
 *  so each line's name at its right end sits inside the plot. A line's years far above the income run off the top: on
 *  `health` the 22% top at a couple's $211,400 set a $250,000 axis over incomes under $55,000 (the fill-to-a-line plan's U9
 *  card, (h)), though it bounds an income only after the first death, at one person's $105,700. */
function scaleTop(
  drawn: readonly CalibrationLineId[],
  values: ReadonlyMap<CalibrationLineId, readonly number[]>,
  incomes: readonly (readonly (number | undefined)[])[],
): number {
  let top = Math.max(1, ...drawn.map((l) => values.get(l)!.at(-1)!))
  for (const run of incomes) {
    run.forEach((income, i) => {
      if (income === undefined) return
      const over = drawn.find((l) => cents(values.get(l)![i]!) >= cents(income))
      top = Math.max(top, income, over === undefined ? 0 : values.get(over)![i]!)
    })
  }
  return top
}

// ── The readout ────────────────────────────────────────────────────────────────────────────────────────────────

/** A line's value as the readout prints it: a whole dollar (a bracket top or another line, in the year's own
 *  dollars), never rounded to a step, so the reader sees the line itself. */
const lineDollar = (v: number): string => formatEnteredDollar(Math.round(v))

/** Where the year's income sits against one line, in that line's income (R12). Over a line counts from the line itself,
 *  a gap under it to the line, and under a Medicare line from where a fill stops (the aim, KTD7 under U5's ruling), so a
 *  year filled to it shows none; each to the dollar from the income as printed ({@link printedApart}). A gap under one
 *  dollar reads "at". */
/** The most a year filled to its own line can sit under its aim (U11 round 2): the search ends on whole dollars, c* under
 *  and c* + 1 over, and one converted dollar moves the line's income by up to about 2.1 dollars (measured on `dip`), so a
 *  filled year lands up to about that far under; 45 of 847 filled seed years read "About $1 under" and missed the
 *  at-the-limit words. A year stopped short by a draw-order jump sits far under (U11's engine area: $41,000 on `buckets`)
 *  and keeps its true gap. */
const FILLED_AT_GRAIN_CENTS = 300

/** A gap under a line (or a Medicare aim) that reads "at" it: under one dollar, or a year filled to that line within the
 *  search's whole-dollar grain ({@link FILLED_AT_GRAIN_CENTS}). */
const readsAt = (gap: number, filled: boolean): boolean => gap < 1 || (filled && gap * 100 < FILLED_AT_GRAIN_CENTS)

/** Where an income at or under a Medicare line sits against it (U5's ruling): past its aim but under the line itself, at
 *  the aim, or a gap under the aim. ONE reading for the Medicare chart's line and its twin on the other charts
 *  ({@link offChartMedicare}). */
function medicareReading(line: ConversionLine, income: number, frame: LineFrame, filled: boolean): { state: 'past-aim' | 'at' | 'under'; gap: number; aim: number } {
  const aim = lineAim(line, frame)!
  if (cents(income) > cents(aim)) return { state: 'past-aim', gap: 0, aim }
  const gap = (cents(aim) - cents(income)) / 100
  return { state: readsAt(gap, filled) ? 'at' : 'under', gap, aim }
}

/** How far the printed income sits from a printed line, to the dollar: the two figures the readout prints, so a reader who
 *  adds or subtracts gets the income line's own figure (the U9 card's (d): "About $25,000 over… ($24,800)" and "About
 *  $51,000 under… ($100,800)" both implied $49,800 beside "$48,943"). The income is printed rounded up and the line to
 *  the dollar, so an over still never prints below the truth and a gap never above it (KTD11's directions). The state is
 *  read from the engine's figures first; a line printed a cent's rounding from the income still prints one dollar. */
const printedApart = (fromDollars: number, toDollars: number): string => formatEnteredDollar(Math.max(1, toDollars - fromDollars))
const printedIncome = (income: number): number => Math.ceil(cents(income) / 100)

/** A line's printed value before its dollar sign: a bracket top rounds UP, as the income does, so a year filled to its top
 *  never prints an income a dollar over the top it sits at (past the plan's first year a top carries cents). */
const printedValue = (line: ConversionLine, value: number): number => (isBracketTopLine(line) ? Math.ceil(cents(value) / 100) : Math.round(value))

/** Where the whole taxable income sits against a gains rate's top. The engine's income sets over, at or under; the figures
 *  printed are `shown`, the 1040's line 15, and the top rounded up as a bracket top is, so the gap is one less the other. */
function readGainLine(line: GainLine, income: number, shown: number, frame: LineFrame): CalibrationReadLine {
  const value = valueOf(line, frame)!
  const printed = Math.ceil(cents(value) / 100)
  const name = slots.calibrationGainsTop(GAIN_LINE_PERCENT[line])
  if (cents(income) > cents(value)) return { id: line, state: 'over', words: slots.calibrationOver(printedApart(printed, shown), name, lineDollar(printed)) }
  if (readsAt((cents(value) - cents(income)) / 100, false)) return { id: line, state: 'at', words: slots.calibrationAt(name, lineDollar(printed)) }
  if (shown === 0 && line === 'gains-0') return { id: line, state: 'under', words: slots.calibrationGainsUnused(lineDollar(printed)) }
  return { id: line, state: 'under', words: slots.calibrationUnder(printedApart(shown, printed), name, lineDollar(printed)) }
}

function readLine(line: ConversionLine, income: number, frame: LineFrame, billYear: number, payout: Payout | null, filled: boolean): CalibrationReadLine {
  const value = lineValueFor(line, frame)!
  const printed = printedValue(line, value)
  const name = conversionLineName(line)
  const inc = cents(income)
  const shown = printedIncome(income)
  if (inc > cents(value)) {
    const fig = printedApart(printed, shown)
    return {
      id: line,
      state: 'over',
      words: isMedicareLine(line) ? slots.calibrationOverMedicare(fig, name, lineDollar(value), billYear) : slots.calibrationOver(fig, name, lineDollar(printed)),
    }
  }
  if (isMedicareLine(line)) {
    const m = medicareReading(line, income, frame, filled)
    const aim = lineDollar(m.aim)
    if (m.state === 'past-aim') return { id: line, state: 'past-aim', words: slots.calibrationPastAimMedicare(name, aim, lineDollar(value)) }
    return m.state === 'at'
      ? { id: line, state: 'at', words: slots.calibrationAtMedicare(name, aim, lineDollar(value)) }
      : { id: line, state: 'under', words: slots.calibrationUnderMedicare(printedApart(shown, Math.round(m.aim)), name, aim, lineDollar(value)) }
  }
  const gap = (cents(value) - inc) / 100
  const atLine = readsAt(gap, filled)
  if (line === MARKETPLACE_LIMIT_LINE) {
    return atLine
      ? {
          id: line,
          state: 'at',
          words: payout !== null ? slots.calibrationAtMarketplace(name, lineDollar(value), frame.calendarYear, payout.dollars, payout.source, payout.mixMoves) : slots.calibrationAt(name, lineDollar(value)),
        }
      : { id: line, state: 'under', words: slots.calibrationUnderMarketplace(printedApart(shown, Math.round(value)), name, lineDollar(value)) }
  }
  if (atLine) return { id: line, state: 'at', words: slots.calibrationAt(name, lineDollar(printed)) }
  // A year whose taxable income prints $0 uses none of a bracket: its gap would be the top itself, one figure said twice.
  if (shown === 0 && isBracketTopLine(line)) return { id: line, state: 'under', words: slots.calibrationBracketUnused(BRACKET_TOP_LINE_PERCENT[line], lineDollar(printed)) }
  return { id: line, state: 'under', words: slots.calibrationUnder(printedApart(shown, printed), name, lineDollar(printed)) }
}

/** The year's brokerage payouts as the run counts them (its `taxableYield`, every part: all of it is income for the
 *  marketplace), in a sentence's dollars, with their source. Null where the year has none to speak of. */
interface Payout {
  readonly dollars: string
  readonly source: YieldSource
  readonly mixMoves: boolean
}

/** The pre-tax money a year may convert: what it opened with, less the required withdrawal and any giving from an IRA past the
 *  part that met it (`taxOverlay.ts`' cMax), and what a set withdrawal took past it, within a cent. */
const mayConvert = (r: LedgerYearRow): number => {
  const left = r.start.pretax - r.rmd - (r.setAboveRequired ?? 0)
  return (r.iraGift === undefined ? left : left - givenPastRequired(r)) - 0.01
}
const givenPastRequired = (r: LedgerYearRow): number => (r.iraGift === undefined ? 0 : r.iraGift.total - r.iraGift.towardRequired)

/** The year's search filled to this line: its row records the line, converts a dollar or more, and was not stopped by
 *  the pre-tax money left (the conversion sentence's own test). */
const filledTo = (r: LedgerYearRow, line: ConversionLine): boolean =>
  r.lineFill?.kind === line && r.conversion >= 1 && r.conversion < mayConvert(r)

function payoutOf(r: LedgerYearRow, source: YieldSource, mixMoves: boolean): Payout | null {
  const y = r.taxableYield
  if (y === undefined) return null
  const dollars = sentenceDollars(y.ordinary + y.qualified + y.capitalGainDistributions + y.taxFree)
  return dollars === null ? null : { dollars, source, mixMoves }
}

/** The marketplace limit on the brackets and Medicare charts (U11): in a year priced on the marketplace under rules with
 *  a limit whose income for the marketplace is at or under it, a line saying so, with its gap where it is under (the
 *  register's Tier 1 *Calibration's readout across its charts…*, (2): a bare "under" read the same at $561 as at
 *  $50,000). Past the limit it says nothing here: the crossing sentence names a year the plan's conversions take past
 *  it, and a year past it on its own has no discount left to lose. */
function offChartMarketplace(r: LedgerYearRow, frame: LineFrame): CalibrationReadLine | null {
  if (r.acaIncome === undefined) return null
  const value = lineValueFor(MARKETPLACE_LIMIT_LINE, frame)
  if (value === null || cents(r.acaIncome) > cents(value)) return null
  const gap = (cents(value) - cents(r.acaIncome)) / 100
  const at = readsAt(gap, filledTo(r, MARKETPLACE_LIMIT_LINE))
  return {
    id: MARKETPLACE_LIMIT_LINE,
    state: at ? 'at' : 'under',
    words: slots.calibrationMarketplaceOffChart(lineDollar(value), at ? null : formatActionableDollar(gap)),
  }
}

/** The next Medicare surcharge line on the brackets and marketplace charts (the register's Tier 1 *Calibration's readout
 *  across its charts…*, (1)): in an income year whose bill the run prices (`billed`: the Medicare chart spans it), the
 *  lowest line at or over the year's income for Medicare, read as the Medicare chart reads it ({@link medicareReading}).
 *  Over every line it says nothing: no line is left to cross. */
function offChartMedicare(r: LedgerYearRow, frame: LineFrame, billYear: number, billed: boolean): CalibrationReadLine | null {
  if (!billed || r.irmaaIncome === undefined) return null
  const income = r.irmaaIncome
  const line = MEDICARE_LINES.find((l) => {
    const v = lineValueFor(l, frame)
    return v !== null && cents(v) >= cents(income)
  })
  if (line === undefined) return null
  const m = medicareReading(line, income, frame, filledTo(r, line))
  const gap = m.state === 'under' ? formatActionableDollar(m.gap) : null
  return {
    id: line,
    state: m.state,
    words: slots.calibrationMedicareOffChart(
      gap,
      m.state === 'past-aim' ? incomeDollar(income) : null,
      conversionLineName(line),
      lineDollar(m.aim),
      lineDollar(lineValueFor(line, frame)!),
      billYear,
      MEDICARE_LINE_NUMBER[line] === 1,
    ),
  }
}

/** Insight 162's guard, said ONCE, on whichever chart it sits: after the gap under the marketplace limit wherever the
 *  readout names one (the cliff a reader can reach; in a year with such a gap the Medicare aim is tens of thousands of
 *  dollars further), else after its last gap under a Medicare aim (U11 round 3: following the last gap left the
 *  marketplace gap bare whenever a Medicare line came after it). */
function guardCliffGap(lines: readonly CalibrationReadLine[]): CalibrationReadLine[] {
  const marketplace = lines.findIndex((l) => l.state === 'under' && l.id === MARKETPLACE_LIMIT_LINE)
  const at = marketplace !== -1 ? marketplace : lines.findLastIndex((l) => l.state === 'under' && !isGainLine(l.id) && isMedicareLine(l.id))
  return lines.map((l, i) => (i === at ? { ...l, words: `${l.words} ${copy.calibrationGapGuard}` } : l))
}

/** The year's conversion sentence (KTD11): a line year floored and named by its line, an amount year floored, a year
 *  with none "converts nothing". Null where the plan holds no Roth plan. */
function conversionSentence(r: LedgerYearRow, year: number, plan: RothConversionPlan | undefined): string | null {
  if (plan === undefined) return null
  if (!(r.conversion >= 1)) return slots.calibrationConvertsNothing(year)
  const fig = formatActionableDollar(r.conversion)
  // `lineFill` is on a row only in a year its plan fills to a line.
  if (r.lineFill !== undefined) {
    // The search stopped at the pre-tax money it may convert ({@link mayConvert}): it did not reach its line, so the sentence never says "up to" it.
    const line = conversionLineName(r.lineFill.kind)
    if (r.conversion >= mayConvert(r)) return slots.calibrationConvertsAllLeft(year, fig, line, r.rmd >= 1, givenPastRequired(r) >= 1, (r.setAboveRequired ?? 0) >= 1)
    return slots.calibrationConvertsToLine(year, fig, line)
  }
  return slots.calibrationConverts(year, fig)
}

/** The year the plan's conversions take past the marketplace limit (the Tier 0 *Calibration names a year past the
 *  marketplace limit…*, b9-cloud-19), judged and priced by the one home the tray's Roth row shares
 *  (`marketplaceCrossing.ts`): the conversions are what cost the year its whole discount, and the over line alone let a
 *  reader take the conversion off the income and read "over anyway" ($144,293 − $34,000 on `dip` 2031). The cost is the
 *  year's tax and net premium, with against without, each rounded up (never a room, KTD9). `startCalendarYear` is the
 *  plan's build year, whose dollars the limit is in. */
function crossingSentence(
  r: LedgerYearRow,
  year: number,
  without: readonly LedgerYearRow[] | null,
  plan: RothConversionPlan | undefined,
  enhanced: boolean,
  onMarketplaceChart: boolean,
  frame: PriceShift,
): string | null {
  // A year converting nothing itself can still be taken past the limit by the plan's earlier conversions (the register's
  // Tier 1 *Calibration's readout across its charts…*, (3): their tax drained the brokerage, so the year draws pre-tax).
  if (plan === undefined || without === null) return null
  const crossing = marketplaceCrossing(r, without.find((x) => x.t === r.t), year, enhanced, frame)
  if (crossing === null) return null
  const { limit, tax, discount } = crossing
  const priced = tax >= 1
  return slots.calibrationMarketplaceCrossing(
    year,
    onMarketplaceChart ? null : lineDollar(limit),
    priced ? formatCeilingDollar(tax + discount) : null,
    priced ? formatCeilingDollar(discount) : null,
    !(r.conversion >= 1),
  )
}

/** The year's income, to the dollar and rounded up (never below the engine's), beside lines printed to the dollar: a
 *  coarser step would print income a reader reads as over a line the row beside it calls "at" (measured on
 *  `healthline`: "about $85,000" beside "At the income limit ($84,600)"). */
const incomeDollar = (income: number): string => formatEnteredDollar(printedIncome(income))

function incomeSentence(chart: CalibrationChart, year: number, income: number, billYear: number): string {
  const fig = incomeDollar(income)
  if (chart === 'brackets') return slots.calibrationIncomeBrackets(year, fig)
  if (chart === 'gains') return slots.calibrationGainsIncome(year, fig)
  if (chart === 'medicare') return slots.calibrationIncomeMedicare(year, fig, billYear)
  return slots.calibrationIncomeMarketplace(year, fig)
}

// ── The view ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Every kind of income a year's return holds, bottom-up; together they are its income before deductions (`agi`). */
const PIECES: readonly { readonly id: string; readonly name: string; readonly colorIndex: number; readonly pattern: YearSource['pattern']; readonly read: (r: SplitRow) => readonly number[] }[] = [
  { id: 'pay', name: copy.calibrationPiecesPay, colorIndex: 10, pattern: 'solid', read: (r) => r.payTaxableByPerson },
  { id: 'other', name: copy.rdSourceOther, colorIndex: 3, pattern: 'vlines', read: (r) => r.otherIncomeByPerson.map((o) => o.taxable) },
  { id: 'social-security', name: copy.calibrationPiecesSocialSecurity, colorIndex: 9, pattern: 'solid', read: (r) => [r.taxParts.socialSecurityTaxed] },
  { id: 'pretax', name: copy.calibrationPiecesPretax, colorIndex: 2, pattern: 'hatch', read: (r) => [r.taxParts.pretaxTaxed] },
  { id: 'conversion', name: copy.calibrationPiecesConversion, colorIndex: 1, pattern: 'dots', read: (r) => [r.conversion] },
  { id: 'inherited', name: copy.form1040RetirementInherited, colorIndex: INHERITED_COLOR_INDEX, pattern: 'zigzag', read: (r) => [r.taxParts.inheritedTaxed] },
  { id: 'investment', name: copy.calibrationPiecesInvestment, colorIndex: 4, pattern: 'lines', read: (r) => [r.taxParts.interest, r.taxParts.enteredInvestment] },
  { id: 'gains', name: copy.calibrationPiecesGains, colorIndex: 0, pattern: 'checks', read: (r) => [r.taxParts.gain] },
]

/** A piece as it prints: its parts each to the dollar, as `printedIncomeOf` sums them. */
const pieceOf = (parts: readonly number[]): number => parts.reduce((s, x) => s + dollars(x), 0)

/** Said on every chart of a plan dated on the essentials alone: its rows spend the essentials once work stops. */
const floorTrackNote = (plan: Extract<RunRows, { kind: 'ready' }>): string[] => (plan.meta.track === 'floor' ? [copy.taxEstimateFloorTrack] : [])

function piecesView(
  input: CalibrationInput,
  plan: Extract<RunRows, { kind: 'ready' }>,
  without: readonly LedgerYearRow[] | null,
  charts: readonly CalibrationChart[],
  rowsCurrent: boolean,
  notes: readonly string[],
): CalibrationPieces {
  const { rows, row, year, scrubber } = chosenYear(plan, input.year)!
  const start = plan.meta.startCalendarYear
  const last = plan.rows.at(-1)!
  const drawn = rows.filter((r) => !r.ranOut)
  const some = PIECES.filter((p) => rows.some((r) => pieceOf(p.read(r)) > 0))
  // The columns stack what comes in: past losses against other income come off the total, never off a column.
  const lattice = niceLattice(Math.max(1_000, ...drawn.map((r) => r.taxParts.agi + (r.taxParts.capitalLoss?.other ?? 0))))
  const pieces = some.map((p) => ({ id: p.id, name: p.name, value: pieceOf(p.read(row)) }))
  const pastLosses = pastLossesOf(row)
  const total = pieces.reduce((s, p) => s + p.value, 0) - pastLosses
  const deduction = printedDeductionOf(row)
  return {
    kind: 'pieces',
    ...comparisonAxis(plan.meta, input.timeAxis, (_name, v) => formatEnteredDollar(dollars(v)), false),
    charts: charts.map((id) => ({ id, label: CHART_LABEL[id] })),
    chart: 'pieces',
    title: slots.taxStratInMarket(CHART_TITLE.pieces, true),
    sources: drawn.length === 0 ? [] : some.map((p) => ({ id: p.id, name: p.name, colorIndex: p.colorIndex, pattern: p.pattern, points: drawn.map((r) => ({ year: start + r.t, value: p.read(r).reduce((s, x) => s + Math.max(0, x), 0) })) })),
    ticks: buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)).map((t) => ({ value: t.dollars, label: t.label })),
    ...(last.ranOut ? { ranOut: { year: start + last.t, label: slots.analysisEndWord(start + last.t) } } : {}),
    scrubber,
    heading: scrubber.years[scrubber.index]!.text,
    pieces: [
      ...pieces.map((p) => ({ id: p.id, name: p.name, amount: printed(p.value) })),
      ...(pastLosses > 0 ? [{ id: 'past-losses', name: copy.calibrationPiecesPastLosses, amount: printedSigned(-pastLosses) }] : []),
    ],
    total: printedSigned(total),
    deduction: printed(deduction),
    deductionName: plan.meta.deducts === undefined ? copy.calibrationPiecesDeduction : row.taxParts.itemized !== undefined ? copy.calibrationPiecesDeductionItemized : copy.calibrationPiecesDeductionStandard,
    taxable: printed(printedTaxableOf(row)),
    crossing: rowsCurrent ? crossingSentence(row, year, without, input.rothPlan, input.enhancedSubsidies, false, priceFrameOfMeta(plan.meta)) : null,
    chartNotes: [
      ...floorTrackNote(plan),
      copy.calibrationPiecesNote,
      ...(input.cutLine != null ? [input.cutLine] : []),
      ...pastLossesWords(row, year, plan.meta),
      ...deductionWords(row, year, plan.meta),
      ...(drawn.some((r) => pastLossesOf(r) > 0) ? [slots.calibrationPiecesPastLossesChart(formatEnteredDollar(capitalLossLimit.value))] : []),
      ...axisPastNote(plan.meta, plan.rows, input.timeAxis),
      ...(makesPretaxDeposits(rows) ? beforeTaxNotes(rows, copy.calibrationPiecesBeforeTaxNote, copy.calibrationPiecesPayNote) : []),
      ...(input.ownHsaDeposits === true && rows.some((r) => r.workingYear !== undefined && dollars(r.contribution.hsa) > 0) ? [copy.taxEstimateHsaNote] : []),
      ...(rows.some((r) => r.taxParts.enteredInvestment >= 1) ? [copy.calibrationPiecesEntered] : []),
      ...(row.ranOut ? [`${copy.calibrationPiecesRanOut}${stillHeld(row)}`] : []),
      ...(last.ranOut ? [slots.calibrationPiecesRunsOut(start + last.t)] : []),
    ],
    notes: [...notes, ...(input.ruleClause != null ? [input.ruleClause] : [])],
    updating: plan.updating,
  }
}

export function calibrationView(input: CalibrationInput): CalibrationView {
  const trayNote = input.trayRoth ? [copy.calibrationTrayRoth] : []
  const plan = input.plan
  if (plan.kind === 'withheld') return { kind: 'withheld', words: plan.words, notes: trayNote }
  if (plan.kind === 'error') return { kind: 'withheld', words: copy.calibrationError, notes: trayNote }
  // A without run from another answer than the plan's rows is not this answer's yet: wait for it, as for one loading.
  const withoutStale = plan.kind === 'ready' && input.without?.kind === 'ready' && input.without.answerKey !== plan.answerKey
  if (plan.kind !== 'ready' || input.without?.kind === 'loading' || withoutStale) return { kind: 'waiting', words: copy.calibrationWaiting, notes: trayNote }
  const without = input.without !== null && input.without.kind === 'ready' ? input.without : null
  const withoutFailed = input.without !== null && without === null
  // The plan's rows are the committed answer's (the one `rothPlan` and the without run belong to): otherwise, mid-refigure,
  // the readout names no conversion and no crossing, the two sentences that pair the rows with the plan.
  const rowsCurrent = input.answerKey === undefined || plan.answerKey === input.answerKey
  const { meta, rows } = plan
  const enhanced = input.enhancedSubsidies
  const start = meta.startCalendarYear

  const spans = new Map(CHART_ORDER.map((c) => [c, chartRows(c, meta, rows, enhanced)] as const))
  const charts = CHART_ORDER.filter((c) => spans.get(c)!.length > 0)
  if (charts.length === 0) return { kind: 'waiting', words: copy.calibrationWaiting, notes: trayNote }
  const chart = charts.includes(input.chart) ? input.chart : charts[0]!
  const shown = spans.get(chart)!
  if (chart === 'pieces') return piecesView(input, plan, without?.rows ?? null, charts, rowsCurrent, [...trayNote])
  const income = INCOME[chart]
  const frames = new Map(shown.map((r) => [r.t, frameOf(r, start + r.t, enhanced, priceFrameOfMeta(plan.meta))] as const))

  // The without run, on the shown chart's years only (it is drawn, never measured from).
  const shownTs = new Set(shown.map((r) => r.t))
  const withoutShown = without === null ? [] : without.rows.filter((r) => shownTs.has(r.t) && income(r) !== undefined)

  // Each family line's values over the shown years (null where the year's rules lack it).
  const values = new Map<CalibrationLineId, number[]>()
  for (const line of FAMILY[chart]) {
    const v = shown.map((r) => valueOf(line, frames.get(r.t)!))
    if (v.every((x): x is number => x !== null)) values.set(line, v)
  }
  const planIncomes = shown.map((r) => Math.max(0, income(r)!))
  const withoutIncomes = withoutShown.map((r) => Math.max(0, income(r)!))
  // What an area draws and prints: on the gains chart the 1040's line 15 (one taxable income, one figure on every page), a
  // dollar or two from the engine's; on the others the engine's income, rounded up where it prints.
  const drawnIncome = (r: LedgerYearRow, engine: number): number => (chart === 'gains' && isSplit(r) ? printedTaxableOf(r) : engine)
  const withoutByIndex = shown.map((r) => {
    const w = withoutShown.findIndex((x) => x.t === r.t)
    return w === -1 ? undefined : withoutIncomes[w]
  })
  const planLines = lineStretchesOf(input.rothPlan)
  // The 15% gains top sits about six times the 0% top, so it is drawn only where some year's income comes near it: drawn for
  // every plan, it set a $600,000 axis over incomes under $65,000. The readout still names it in a year it bounds.
  const nearTop = values.get('gains-15')?.some((top, i) => Math.max(planIncomes[i]!, withoutByIndex[i] ?? 0) >= top / 2) ?? false
  const drawn = drawnLines(chart, values, [planIncomes, withoutByIndex], planLines.map((s) => s.line)).filter((l) => l !== 'gains-15' || nearTop)
  const lines: CalibrationLine[] = drawn.map((id) => ({
    id,
    end: endLabel(id),
    hue: LINE_HUE[id],
    points: shown.map((r, i) => ({ year: start + r.t, value: values.get(id)![i]! })),
  }))

  const hasRoth = input.rothPlan !== undefined
  const withArea: PairSeries = {
    id: 'cal-with',
    name: hasRoth ? copy.calibrationWith : copy.calibrationPlanAlone,
    role: 'alternative',
    points: shown.map((r, i) => ({ year: start + r.t, value: drawnIncome(r, planIncomes[i]!) })),
  }
  const areas: readonly [PairSeries] | readonly [PairSeries, PairSeries] =
    without !== null
      ? [withArea, { id: 'cal-without', name: copy.calibrationWithout, role: 'compared', points: withoutShown.map((r, i) => ({ year: start + r.t, value: drawnIncome(r, withoutIncomes[i]!) })) }]
      : [withArea]
  const lineNames = new Set(lines.map((l) => l.end))
  const lattice = niceLattice(scaleTop(drawn, values, [planIncomes, withoutByIndex]))

  // The scrubber over the shown chart's years, and the chosen year clamped to them.
  const years = scrubberYearsOf(meta, shown)
  const asked = input.year ?? start + shown[0]!.t
  const found = years.findIndex((y) => y.year >= asked)
  const index = found === -1 ? years.length - 1 : found
  const scrubber: MapsScrubber = {
    label: copy.mapsYearLabel,
    years,
    index,
    stopIndex: scrubberStopIndex(years),
    stopMark: copy.mapsWorkStops,
    endMark: shown.at(-1)?.ranOut === true ? copy.cashFlowsShortYear : null,
  }

  const r = shown[index]!
  const year = start + r.t
  const billYear = year + irmaa.value.magiLookbackYears
  const yearIncome = planIncomes[index]!
  const shownIncome = drawnIncome(r, yearIncome)
  // The readout names the chosen year's own bounding lines (the one under its income and the one at or over it) and the
  // plan's own line: where this year sits, not every line the chart draws for other years. Of a list's lines, the one whose
  // stretch holds the year.
  const ownLines = input.rothPlan !== undefined && isRothStretches(input.rothPlan) ? planLines.filter((s) => r.t >= s.startYearOffset && r.t < s.startYearOffset + s.years) : planLines
  const yearLines = drawnLines(chart, values, [shown.map((_, i) => (i === index ? yearIncome : undefined))], ownLines.map((s) => s.line))
  const source = input.yieldSource ?? 'estimate'
  const frame = frames.get(r.t)!
  // The gains chart names its own two tops alone: the other charts' lines are read against other incomes.
  const offChart = chart === 'gains' ? [] : [
    chart === 'marketplace' ? null : offChartMarketplace(r, frame),
    chart === 'medicare' ? null : offChartMedicare(r, frame, billYear, spans.get('medicare')!.some((x) => x.t === r.t)),
  ].filter((l): l is CalibrationReadLine => l !== null)
  const readout: CalibrationReadout = {
    conversion: rowsCurrent ? conversionSentence(r, year, input.rothPlan) : null,
    income: incomeSentence(chart, year, shownIncome, billYear),
    lines: guardCliffGap([...yearLines.map((line) => isGainLine(line) ? readGainLine(line, yearIncome, shownIncome, frame) : readLine(line, yearIncome, frame, billYear, payoutOf(r, source, input.mixMoves === true), filledTo(r, line))), ...offChart]),
    crossing: rowsCurrent ? crossingSentence(r, year, without?.rows ?? null, input.rothPlan, enhanced, chart === 'marketplace', priceFrameOfMeta(plan.meta)) : null,
  }
  // Council `wf_02dc59f7-de3` step 2: where a year of the marketplace chart sits at its limit, the fill's base said once.
  const limits = chart === 'marketplace' ? values.get(MARKETPLACE_LIMIT_LINE) : undefined
  const atLimitSomeYear =
    limits !== undefined &&
    planIncomes.some((inc, i) => {
      const gapCents = cents(limits[i]!) - cents(inc)
      return gapCents >= 0 && (gapCents < 100 || (filledTo(shown[i]!, MARKETPLACE_LIMIT_LINE) && gapCents < FILLED_AT_GRAIN_CENTS))
    })

  // The plan's first year with one person living after a year with two, where the shown chart draws both sides of it:
  // every line steps down there, so the page says why (the register's Tier 2 *Calibration's and the tray line row's
  // 2026-12-07 Caddie leftovers…*, (a); never by stopping the lines: the survivor's lower lines are the survivor's tax).
  // Read off the plan's own rows, since a chart's years can skip (the marketplace's, the Medicare bills').
  const living = (x: LedgerYearRow): number => x.alive.filter(Boolean).length
  const alone = rows.findIndex((x, i) => i > 0 && living(x) === 1 && living(rows[i - 1]!) === 2)
  const aloneNote = (() => {
    if (alone === -1 || !(shown[0]!.t < rows[alone]!.t && rows[alone]!.t <= shown.at(-1)!.t)) return []
    const before = rows[alone - 1]!.alive
    const after = rows[alone]!.alive
    const gone = meta.people.find((_, i) => before[i] === true && after[i] !== true)
    const left = meta.people.find((_, i) => after[i] === true)
    // Then where the many futures lose one of the two sooner, the year they do (the register's Tier 2 *Three "middle" end
    // balances…*, its death-year half: Health Care's "in more than half of the futures, one of you has died by" 2048 on
    // `healthnc` read beside "Alex lives through 2050" as one death on two dates). The halfway year is the run's own
    // (`meta.firstDeathHalfway`, from the engine's survival curves), never Health Care's: its one-left year counts the
    // living futures on Medicare, so on `healthgap` it falls in 2052, after the first year alone here (2051), set by the
    // younger spouse's Medicare start (b9-41's probe). Only where the halfway year comes first: with a much younger spouse
    // it can be the same year (S₂ near 1), and "sooner" would be false.
    if (gone === undefined || left === undefined) return []
    const firstAlone = start + rows[alone]!.t
    const halfway = meta.firstDeathHalfway
    return [
      slots.calibrationOnTheirOwn(gone, left, start + rows[alone - 1]!.t, gone.currentAge + rows[alone - 1]!.t, chart),
      ...(halfway !== undefined && halfway < firstAlone ? [slots.calibrationOnTheirOwnMiddle(gone, halfway, gone.currentAge + (halfway - start))] : []),
    ]
  })()

  const chartNotes = [
    ...floorTrackNote(plan),
    ...(chart === 'brackets' ? [copy.calibrationBracketsNote] : []),
    ...(chart === 'gains' ? [copy.calibrationGainsNote] : []),
    ...(chart === 'gains' && shown.some((x) => dollars(x.taxParts?.surtax ?? 0) > 0) ? [copy.calibrationGainsSurtax] : []),
    // U5's words wherever a Medicare line is drawn (KTD10 under the published-line ruling): what a fill aims at, and why.
    ...(chart === 'medicare' ? [copy.calibrationMedicareIncomeNote, ...(makesPretaxDeposits(shown.filter(isSplit)) ? beforeTaxNotes(shown.filter(isSplit), copy.taxEstimateBeforeTaxNote, copy.taxEstimateDepositsNote) : []), ...(input.ownHsaDeposits === true && shown.some((r) => r.workingYear !== undefined && dollars(r.contribution.hsa) > 0) ? [copy.calibrationMedicareHsaNote] : []), copy.trayRothMedicareLineNote] : []),
    ...(chart === 'marketplace' ? [copy.calibrationMarketplaceIncomeNote, copy.calibrationMarketplaceNote] : []),
    ...(atLimitSomeYear ? [copy.calibrationMarketplaceFillNote] : []),
    ...(shown.some((x) => isSplit(x) && (chart === 'brackets' ? pastLossesOf(x) > 0 : pastLossesWords(x, start + x.t, {}).length > 0)) ? [copy.calibrationPastLossesNote] : []),
    ...aloneNote,
    // The bracket and gain lines open at one person's in the year of a passing, where the law allows the couple's.
    ...(chart === 'brackets' || chart === 'gains' ? passedYearNote(meta, start + shown[0]!.t) : []),
    ...(withoutFailed ? [copy.calibrationWithoutFailed] : []),
  ]

  return {
    kind: 'chart',
    // Spoken point words on the tooltip's grain: a line to the dollar, an income area rounded up to the dollar.
    ...comparisonAxis(meta, input.timeAxis, (name, dollars) => (lineNames.has(name) ? formatEnteredDollar(Math.round(dollars)) : incomeDollar(dollars)), false),
    charts: charts.map((id) => ({ id, label: CHART_LABEL[id] })),
    chart,
    title: slots.taxStratInMarket(CHART_TITLE[chart], true),
    areas,
    lines,
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    areaFigure: (dollars) => `$${incomeDollar(dollars)}`,
    scrubber,
    heading: years[index]!.text,
    readout,
    chartNotes,
    notes: [...trayNote, ...(input.ruleClause != null ? [input.ruleClause] : [])],
    updating: plan.updating || (without?.updating ?? false),
  }
}
