/**
 * src/ui/screens/retirement/ruleChartView.ts: Retirement Details' two spending-rule charts, the pure composer (map gap
 * 9's U8; `docs/plans/features/reacting-spending-build-spec.md`, U8 and its "Step 3 as ruled"; the council's ruling
 * `docs/decisions/spending-rule-council-u8-chart.md`). `retirementDetailsView.ts` calls it for a side whose rule lane
 * (`tableRun.ts`' `RuleLane`) has landed; `RetirementDetails.tsx` draws what it returns.
 *
 * EVERY DRAWN FIGURE IS A ROW FIELD. The rows are the rule lane's own (`LedgerRuleYear` on the `'rule'` ledger track, whose
 * doc comments are the contract): the check's bars are the raw `test.x` (the series holds it as the row has it; only the
 * label multiplies by 100), the lines are `test.cutLine` and `test.raiseLine` in the years `test.cutOpen` and
 * `test.raiseOpen` say each move is still open (the rule's own age reading, never an age worked out here), the spending
 * is `livingTaken` and `livingEntered`, Floor and Ceiling's limits are `bounds`, and every mark and sentence reads the
 * row's `events` bits and `noRailsCause`. No gate, age, rate or cause is worked out on the screen. Two figures no row
 * holds, each an engine list on the lane: from the year the plan as entered runs out, the dashed line is what that plan
 * PAID (`RuleRows.enteredLivingPaid`, {@link enteredDrawnOf}), never the spending it went on asking for; and from the year
 * the rule's own money runs out to the plan's last, both sides are what each paid ({@link ruleLaterOf}).
 *
 * THE YEARS AFTER THE RULE'S RUN-OUT ARE DRAWN, AND NEVER BECOME ROWS. The two charts run to the plan's last year, the
 * run-out year hatched. The spending chart draws each of those years at what it paid, the run-out year included (its row's
 * `livingTaken` is what that year asked for); the check, with no savings to read, holds a blank slot for each, so the two
 * charts' years line up. The sums, the fired sentences, the counts, the two lines' ends and Floor and Ceiling's limits read
 * the drawn rows, which stop the year before: a year handed in as a row would count twice in the key figure, which adds the
 * lists itself.
 *
 * "FIRED" is a `RULE_FIRED` bit on a present rule-track row, never `events === 0` (KTD6); a lane whose rule pass failed
 * returns no rows and the chart shows R16's unread words (`retirementDetailsView.ts`). Whether Floor and Ceiling moved a
 * year is `livingTaken` against `livingEntered` at a cent, never `events`.
 *
 * ONE SCALE PER SIDE ACROSS BOTH FUTURES (item 2): each chart's top is worked out once from both futures' rows and the
 * years each draws after them ({@link laterTop}), so a change of future never moves the reference a bar is read against; the lines' data is both futures' records together,
 * so the lines hold still too (the menu's 250 ms morph moves only the bars, the area and the marks).
 *
 * ONE COMPOSER PER SENTENCE (item 9): each visible note is built once here, and the chart's spoken description and each
 * blank year's spoken sentence read the very same strings.
 */
import { RULE_EVENT } from '@engine/spendingRule'
import { toCents } from '@engine/moneyGrain'
import { framePriceStep } from '@engine/priceIndex'
import { formatPercent } from '@intake/moneyFormat'
import { buildYTicks, niceLattice } from '@viz/bandData'
import type { GuardrailsSettings, LedgerRuleYear, LedgerYearRow, OneYearCost, RuleHeldRecord, RuleNoRailsCause, SpendingRule } from '@shared/model'
import { copy, slots, type RuleEnteredFigure, type RuleEnteredOut, type RuleLaterFacts, type RulePlanNothing, type RuleRoughLead, type RuleSkipMoved, type RuleSkipNext, type RuleSmallFigure } from '../../copy'
import { styleName } from '../../spendingStyleName'
import { addableDollarBlock, deltaDollarBlock, deltaDollarUnder, formatDeltaDollar, formatEnteredDollar, mmAxisFormatterFor, subtractableDollarBlock } from '../../money'
import type { EnteredWhy, PartView, RuleYield } from '../../workbench/whatIfRun'
import { priceFrameOfMeta, firstRetiredYear, stopTimesOf, type RuleLaneMeta, type RuleLineEnd } from '../../workbench/tableRun'
import type { ComparisonAxis } from '../tax/taxRunsView'
import { inEachYearsDollars } from '../../futureDollars'
import { futureLines } from '../../futureDollarsWords'
import { agesIn, endTotal, firstRetiredT, holdsDollars, pctWords, planRunsTo, roughPlacement, startTotal, stillHeld, yearOf, type RoughYears } from './analysisRuns'

/** One side's rule rows, both futures together (the tops are fixed across both, so neither draws until both land). */
export type RuleRows =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  /** The rule's pass failed in a future's run (KTD6): R16's unread words, never "the rule did not fire". */
  | { readonly kind: 'unread' }
  | {
      readonly kind: 'ready'
      readonly steady: readonly LedgerYearRow[]
      /** Null where the rough market is refused by name (a correlated market). */
      readonly rough: readonly LedgerYearRow[] | null
      /** The lane's own facts (`tableRun.ts`' {@link RuleLaneMeta}): every year, axis and word here is read off them, never
       *  off the meta of the table's rows. */
      readonly meta: RuleLaneMeta
      readonly updating: boolean
      readonly answerKey: string
      /** Each future's plan-as-entered run-out year in the lane's own run (`RuleYield`'s `enteredRanOut`: the engine's
       *  `distribution.depletionYears`, the year it hands the rule as `ranOutAsEnteredYear`), a calendar year, or null
       *  where the plan as entered lasts that future (U10's second read, B-H2). Absent: not known, and nothing is said. */
      readonly enteredRanOut?: { readonly steady: number | null | undefined; readonly rough: number | null | undefined }
      /** Each future's later years as entered where the rule ran out (`RuleYield`'s `enteredLivingFromRuleRunOut`,
       *  b9-106): the living spending the plan asks for from the rule's run-out year on. */
      readonly enteredLivingFromRuleRunOut?: { readonly steady: EnteredLater | undefined; readonly rough: EnteredLater | undefined }
      /** The same futures' later years WITH the rule (`RuleYield`'s `ruleLivingFromRunOut`, the after-run-out plan's
       *  U7): what the rule's own run paid for living from its run-out year on, the engine's figure. */
      readonly ruleLivingFromRunOut?: { readonly steady: EnteredLater | undefined; readonly rough: EnteredLater | undefined }
      /** What the plan as entered paid for living where it ran out (`RuleYield`'s `enteredLivingPaid`, the key figure's
       *  council, 2026-12-16), from the rule's start year to the plan's last, the engine's figure. */
      readonly enteredLivingPaid?: { readonly steady: EnteredLater | undefined; readonly rough: EnteredLater | undefined }
      /** The plan as entered's savings at the end of each future it lasts (`RuleYield`'s `enteredSavingsLeft`). */
      readonly enteredSavingsLeft?: { readonly steady: number | undefined; readonly rough: number | undefined }
      /** These rows in today's dollars. PRESENT only where the rows, the lists by year and `meta` stand in each year's own
       *  dollars (`raisedAnalysis`). */
      readonly today?: Extract<RuleRows, { kind: 'ready' }>
    }

/** Years no row carries, as entered or with the rule: `living[i]` is that side's living spending in `fromYear + i`. */
export interface EnteredLater {
  readonly fromYear: number
  readonly living: readonly number[]
}

/** A side's rule as the Shell hands it over: the settings its lane runs (so the menu can offer the chart before any row
 *  lands) and its rows. */
export interface SideRule {
  readonly settings: SpendingRule
  /** The lane leaves an out-of-pocket medical figure out of living spending (`tableRun.ts`' `RuleLane.medicalApart`):
   *  the line under those dollars names it as coming on top (`slots.rdRuleOnTop`). Absent reads false. */
  readonly medicalApart?: boolean
  /** The side's out-of-pocket medical card is blank (`RuleLane.medicalBlank`). Required, like the one-time years: read as
   *  filled, the key figure would say health costs nobody entered are already paid. */
  readonly medicalBlank: boolean
  /** The side's budget lines that end inside the run (`RuleLane.lineEnds`, U10's second read, B-W1). Absent reads none. */
  readonly lineEnds?: readonly RuleLineEnd[]
  /** The years one-time money arrives in (`RuleLane.oneTimeYears`), empty for none. Required: it alone tells the
   *  reader that one side's totals hold money the other's leave out, so a hand-off that drops it must not compile. */
  readonly oneTimeYears: readonly number[]
  /** The side's rough market is refused by name (a correlated market), read off its rule lane's rough REQUEST
   *  (`RuleLane.views.rough`), so it is known before any row lands. A pick of the rule's chart moves the shared future to
   *  the rough market only where it is not (council G, `retirementDetailsView.ts`' `ruleChartOpensRough`). Required: read
   *  as offered, a pick would move every tab to a market this side's chart cannot draw. */
  readonly roughRefused: boolean
  readonly rows: RuleRows
}

/** The two futures' parts as one side's rows: an error or a wait in either holds the chart; two answers never mix; a
 *  failed rule pass in either is the unread state, once neither part is still updating. */
export function ruleRowsOf(steady: PartView<RuleYield>, rough: PartView<RuleYield>, refiguring: boolean): RuleRows {
  if (steady.kind === 'error' || rough.kind === 'error') return { kind: 'error' }
  if (steady.kind === 'loading' || rough.kind === 'loading') return { kind: 'loading' }
  if (steady.answerKey !== rough.answerKey) return { kind: 'loading' }
  // An unread part still being worked out is an older run's (the Shell marks the older key updating, `rulePart`): its
  // words would print as current under the new run's style name, so it reads as loading until it lands (U11's B9).
  if (steady.value.kind === 'unread' || rough.value.kind === 'unread') return steady.updating || rough.updating ? { kind: 'loading' } : { kind: 'unread' }
  if (steady.value.kind !== 'rows') return { kind: 'error' }
  const s = steady.value
  const r = rough.value
  return {
    kind: 'ready',
    steady: s.rows,
    rough: r.kind === 'rows' ? r.rows : null,
    meta: s.meta,
    updating: steady.updating || rough.updating || refiguring,
    answerKey: steady.answerKey,
    enteredRanOut: { steady: s.enteredRanOut, rough: r.kind === 'rows' ? r.enteredRanOut : undefined },
    enteredLivingFromRuleRunOut: { steady: s.enteredLivingFromRuleRunOut, rough: r.kind === 'rows' ? r.enteredLivingFromRuleRunOut : undefined },
    ruleLivingFromRunOut: { steady: s.ruleLivingFromRunOut, rough: r.kind === 'rows' ? r.ruleLivingFromRunOut : undefined },
    enteredLivingPaid: { steady: s.enteredLivingPaid, rough: r.kind === 'rows' ? r.enteredLivingPaid : undefined },
    enteredSavingsLeft: { steady: s.enteredSavingsLeft, rough: r.kind === 'rows' ? r.enteredSavingsLeft : undefined },
  }
}

// ── The shapes the two charts draw (`src/viz/charts/ruleChartsOptions.ts` takes them as they are) ──────────────────────

export interface RuleTick {
  readonly value: number
  readonly label: string
}

/** A year's figure with its own spoken (and hovered) sentence. */
export interface RuleYearPoint {
  readonly year: number
  readonly value: number
  readonly point: string
}

/** One stepped line: each year's figure over that year's whole slot, a gap where its record is absent. */
export interface RuleLineView {
  readonly id: 'cut' | 'raise' | 'lower' | 'upper' | 'entered'
  readonly name: string
  readonly points: readonly { readonly year: number; readonly value: number }[]
  /** The words the line says beyond its name ('' for none): where it ends early, the sentence that says so. The series
   *  speaks its name once and these after it (U10's B-O2: a description that repeated the name read it twice); the
   *  chart's description reads the name and these together ({@link lineWords}). */
  readonly more: string
}

/** A line as the chart's description reads it: its name, then its own further words. */
const lineWords = (l: RuleLineView): string => [`${l.name}.`, ...(l.more !== '' ? [l.more] : [])].join(' ')

/** One kind of mark: the rule's three always present, empty where nothing of their kind happened in this future;
 *  `entered-out`, the year the plan as entered runs out, only where the chart draws it ({@link enteredDrawnOf}). */
export interface RuleMarkView {
  readonly id: 'cut' | 'raise' | 'skip' | 'entered-out'
  readonly name: string
  readonly points: readonly RuleYearPoint[]
}

export interface RuleRanOut {
  readonly year: number
  readonly label: string
}

/** The check chart (left): raw `x` bars on a percent axis from 0, the two lines, the cut and raise marks. */
export interface RuleCheckChart {
  readonly title: string
  readonly bars: readonly RuleYearPoint[]
  /** Years with no test, those after the rule's run-out among them: a blank slot, never a bar at 0, each with its own
   *  sentence. */
  readonly blanks: readonly RuleYearPoint[]
  readonly lines: readonly RuleLineView[]
  readonly marks: readonly RuleMarkView[]
  readonly ticks: readonly RuleTick[]
  /** The fixed top (raw `x`), one figure across both futures. */
  readonly top: number
  readonly description: string
}

/** A spending chart (Guardrails' right, or Floor and Ceiling's one): the living spending taken as an area (what it paid,
 *  from the rule's run-out year on), the spending as entered dashed (what it paid, from its own run-out year on, that year
 *  marked), Floor and Ceiling's two limits, Guardrails' marks. */
export interface RuleSpendChart {
  readonly title: string
  readonly takenName: string
  readonly taken: readonly RuleYearPoint[]
  readonly lines: readonly RuleLineView[]
  readonly marks: readonly RuleMarkView[]
  readonly ticks: readonly RuleTick[]
  readonly top: number
  readonly description: string
}

export interface GuardrailsChartView extends ComparisonAxis {
  readonly kind: 'guardrails'
  readonly check: RuleCheckChart
  readonly spend: RuleSpendChart
  /** The axis's years, the first drawn and the plan's last (both charts share them). */
  readonly years: { readonly from: number; readonly through: number }
  readonly ranOut?: RuleRanOut
  /** The pair's one lead paragraph, across the panel above both charts: in the rough future the market's scope first, and
   *  on the steady market the rule never acts on that fact first (council G); then the explainer (it names the check it
   *  explains), the warning that a bar near its resting level doesn't show whether both fell, and on a still-working plan
   *  the date the pair is drawn at. The check's group takes it as its description. */
  readonly lead: string
  /** Each chart's other visible sentences, under its own plot. */
  readonly checkNotes: readonly string[]
  readonly spendNotes: readonly string[]
  readonly metrics: readonly string[]
  readonly notes: readonly string[]
  readonly updating: boolean
}

export interface FloorCeilingChartView extends ComparisonAxis {
  readonly kind: 'floor-ceiling'
  /** The chart's lead line, above it (U10's B-W6): in the rough future the market's scope first, and on the steady market
   *  the fact that the rule moves no year there first (council G); then what moves spending between the limits, and on a
   *  still-working plan the date the chart is drawn at. */
  readonly lead: string
  /** The lead carries a still-working plan's date sentence (U10's B-H5): the chart takes its shorter height there (U11's
   *  B12, `RetirementDetails.tsx`' `LIMITS_WORKING_HEIGHT`). */
  readonly working: boolean
  /** What dollars the words are in, first in the key-metric column, where the chart is in future dollars. */
  readonly dollars?: string
  readonly spend: RuleSpendChart
  readonly years: { readonly from: number; readonly through: number }
  readonly ranOut?: RuleRanOut
  readonly metrics: readonly string[]
  readonly notes: readonly string[]
  readonly updating: boolean
}

/** Where a mark sits above its year's top (a share of the chart's top): the plot never clips a triangle (the ruling's
 *  "room for a triangle"; a planted `x` of 2.6 stays inside the frame). */
export const RULE_MARK_LIFT = 0.07
/** The spending chart's room above its highest figure, a share of its top: a mark over it and the mark's own room. A year
 *  with two marks stacked raises the top further ({@link spendAxis}). */
export const RULE_TOP_ROOM = 0.8
/** How far a second mark in one year (a skip over a cut or a raise) sits above the first, a share of the spending chart's
 *  top: a mark's 12 px, its two rings' 0.75 px and a pixel between them, on the shortest spending plot drawn, the phone's
 *  82 px under a legend of all six items (`budgetguardrails` at a typed 8% start, rough: 14.5 / 82 is 0.177). Council G's
 *  item 6 and the register's Tier 2 entry on the rule charts' Cut mark: at 7% of the top, 9 px at his window and 6.6 px on
 *  the phone's 94 px plot, the diamond covered the triangle's top and left a chevron that matched no legend shape. */
export const RULE_MARK_STACK = 0.18
/** A spending mark's own room above its centre, a share of the top: its 6 px radius and 1.5 px ring on that 82 px plot
 *  (7.5 / 82 is 0.091). */
export const RULE_SPEND_MARK_ROOM = 0.1
/** The check's floor for its top: 200%, so the lines never sit high on a calm chart (item 2). */
export const RULE_CHECK_MIN_TOP = 2
/** A check mark's own room above its centre, a share of the top: its 6 px radius and 1.5 px ring (7.5 px) on the shortest
 *  check plot drawn, the phone's 115 px (7.5 / 115 is 0.065). */
export const RULE_MARK_ROOM = 0.07

/** The check's axis (round 2): `niceLattice` over the larger of 200% and the side's highest reading plus a mark's room
 *  (its lift and its own room, measured at the 200% floor), so the scale passes 200% only where a bar, or a mark over it,
 *  needs it; then raised a nice step at a time until every marked bar's mark sits inside it too. */
export function checkAxis(highestX: number, markedX: readonly number[]): RuleTick[] {
  let want = Math.max(RULE_CHECK_MIN_TOP, highestX + RULE_CHECK_MIN_TOP * (RULE_MARK_LIFT + RULE_MARK_ROOM))
  for (;;) {
    const ticks = checkTicks(want)
    const top = ticks.at(-1)!.value
    if (markedX.every((x) => x + top * (RULE_MARK_LIFT + RULE_MARK_ROOM) <= top)) return ticks
    // The next nice top up (`niceLattice` never returns one under what it is asked to cover).
    want = top * 1.0001
  }
}

/** The spending chart's axis: `dollarTicks` over its highest figure and the room {@link RULE_TOP_ROOM} keeps, raised a
 *  nice step at a time until every year with two marks stacked holds both inside it (`stacked`: the figure each such
 *  year's marks stand over, either future's), so a stacked skip never leaves the plot and a chart with none keeps its
 *  scale. */
export function spendAxis(highest: number, stacked: readonly number[]): RuleTick[] {
  let want = highest / RULE_TOP_ROOM
  for (;;) {
    const ticks = dollarTicks(want)
    const top = ticks.at(-1)!.value
    if (stacked.every((v) => v + top * (RULE_MARK_LIFT + RULE_MARK_STACK + RULE_SPEND_MARK_ROOM) <= top)) return ticks
    // The next nice top up (`niceLattice` never returns one under what it is asked to cover).
    want = top * 1.0001
  }
}

/** What a rule chart's composer reads beyond the rows. */
export interface RuleChartInput {
  readonly settings: SpendingRule
  readonly rows: Extract<RuleRows, { kind: 'ready' }>
  readonly future: 'steady' | 'rough'
  readonly axis: ComparisonAxis
  /** "your plan" or "this what-if" (the side's own run). */
  readonly self: string
  /** The future's notes (its caption, the stop notes, the state clause). */
  readonly tail: readonly string[]
  readonly updating: boolean
  /** The lane leaves an out-of-pocket medical figure out of living spending ({@link SideRule.medicalApart}). */
  readonly medicalApart: boolean
  /** The out-of-pocket medical card is blank ({@link SideRule.medicalBlank}). */
  readonly medicalBlank: boolean
  /** Still working (the date route, `AnalysisInput.working`): the chart starts in the year your plan's rings read, and its
   *  lead says which year that is and why (RULE CHARTS). */
  readonly working: boolean
  /** Why your plan's answer stays as entered with its style (`AnalysisInput.enteredWhy`, the headline reading's own
   *  reason), null on every other reading and on a what-if's side: the lead's `entered` arm says it. Required, so a lead
   *  can never say the tab reads a date with the style where there is none. */
  readonly enteredWhy: EnteredWhy | null
  /** The side's budget lines that end inside the run ({@link SideRule.lineEnds}); empty for none. */
  readonly lineEnds: readonly RuleLineEnd[]
  /** The years one-time money arrives in ({@link SideRule.oneTimeYears}); empty for none. */
  readonly oneTimeYears: readonly number[]
  /** The rough window's years (`AnalysisInput.roughYears`): on a still-working plan in the rough future the charts say
   *  where history falls against their start (section B of U10's fix round 2, `roughPlacement`). */
  readonly roughYears: RoughYears
}

// ── Reading the rows ───────────────────────────────────────────────────────────────────────────────────────────────

const ry = (r: LedgerYearRow): LedgerRuleYear => {
  if (r.ruleYear === undefined) throw new Error('ruleChartView: a row of the rule lane carries no ruleYear (KTD8)')
  return r.ruleYear
}
const has = (r: LedgerYearRow, bit: number): boolean => (ry(r).events & bit) !== 0

/** A cent: the least change in the spending as entered that a skip's next year is said to hold ({@link skipNextOf}). */
const CENT = 0.01

/** The rows a rule chart draws: from the run's first retired year, never the money-ran-out row, whose living spending is
 *  what the year asked for ({@link ruleLaterOf} holds what it paid). */
export function ruleDrawnRows(meta: RuleLaneMeta, rows: readonly LedgerYearRow[]): readonly LedgerYearRow[] {
  const from = firstRetiredT(meta)
  return rows.filter((r) => r.t >= from && !r.ranOut)
}

/** Where the rule's START-year check put its bar against its two lines (R4 and W12 of the U11 cold read): `cut`, over the
 *  cut line with a cut still open by age, so a cut is due whatever the market does; `raise`, under the raise line with a
 *  raise open; `between` otherwise, a start row with no test included. */
export type RuleStartSits = 'cut' | 'raise' | 'between'

/**
 * The rule's START-year row in one future's rows and where its check sits, read off the engine's record of that check (its
 * bar and both lines, and whether each move was still open by age), never worked out here. The start row is the future's
 * first row the rule's own settle wrote (a test, or any flag); its starting share (its watched rate, but in a year with a
 * one-time cost) is the very rate the engine scales the check by (`settleRuleYear`'s `centreScale = typed ÷ own`), so the bar
 * reads that share over the share typed, before any market move. A raise is due only where the year's own draw, its one-time
 * cost in it, is also under the level line: with such a cost the two can part, and then no raise comes. Undefined where no row is the rule's. Retirement Details' typed-share note reads it, and so does
 * Probability's caption: all retired the start year is the plan's first, which every future opens on the entered savings
 * with everyone living (no lifespan ends before year 1), so its check is the same in every future and one future's row
 * speaks for all of them, except on a plan with a long-term care cost (`CARE_FIRST_CHECK`, copy.ts: a future charged care
 * in its first year draws more). While someone still works it is not: each future reaches the stop year with its own savings.
 */
export function ruleStartOf(rows: readonly LedgerYearRow[]): { readonly row: LedgerYearRow; readonly sits: RuleStartSits } | undefined {
  const row = rows.find((r) => ry(r).test !== undefined || ry(r).events !== 0)
  if (row === undefined) return undefined
  const test = ry(row).test
  const sits: RuleStartSits = test === undefined ? 'between' : test.cutOpen && test.x > test.cutLine ? 'cut' : test.raiseOpen && test.x < test.raiseLine && !test.raiseBlockedByLevel ? 'raise' : 'between'
  return { row, sits }
}

/** The years after the drawn rows where the rule's own money runs out, from that year to the plan's last: what the rule
 *  paid for living in each, and what the plan asks for. */
interface RuleLater {
  readonly from: number
  readonly through: number
  readonly taken: readonly number[]
  readonly asked: readonly number[]
}

/** One future's {@link RuleLater}, from the lane's own two lists; null where the rule's money lasts it, where the market is
 *  refused, and where it runs out before any year the chart draws (the page prints words there). The engine writes both
 *  lists from the run-out row's year over the same years to the plan's last, so one missing or over other years is a
 *  defect, thrown: neither the picture nor the key figure may stop at a run-out. */
function ruleLaterOf(rows: RuleChartInput['rows'], future: 'steady' | 'rough'): RuleLater | null {
  const shown = future === 'steady' ? rows.steady : rows.rough
  const end = shown?.at(-1)
  if (shown === null || end?.ranOut !== true || ruleDrawnRows(rows.meta, shown).length === 0) return null
  const from = yearOf(rows.meta, end)
  const asked = rows.enteredLivingFromRuleRunOut?.[future]
  const ruled = rows.ruleLivingFromRunOut?.[future]
  const through = asked === undefined ? from : asked.fromYear + asked.living.length - 1
  const later = { from, through, asked: yearsFrom(asked, from, through, 'the later years as entered'), taken: yearsFrom(ruled, from, through, 'the rule’s later years') }
  if (asked!.fromYear !== from || ruled!.fromYear !== from || ruled!.living.length !== asked!.living.length) {
    throw new Error(`ruleChartView: the later years as entered run from ${asked!.fromYear} for ${asked!.living.length} years and the rule’s own from ${ruled!.fromYear} for ${ruled!.living.length}, where the rule ran out in ${from}`)
  }
  return later
}

/** What the plan as entered paid over the same years: what it asked for where it lasts the future, else the engine's own
 *  paid list, never the ask of a plan that is out of money. Null where the lane doesn't say what it did (no lane the engine
 *  runs): nothing is drawn of it then. */
function enteredLaterOf(rows: RuleChartInput['rows'], future: 'steady' | 'rough', later: RuleLater): readonly number[] | null {
  const out = rows.enteredRanOut?.[future]
  if (out === undefined) return null
  return out === null ? later.asked : yearsFrom(rows.enteredLivingPaid?.[future], later.from, later.through, PAID_YEARS)
}
const PAID_YEARS = 'the years the plan as entered paid for'

/** The highest figure either future draws after its rows, for the dollar top: 0 where neither draws any. */
const laterTop = (rows: RuleChartInput['rows']): number =>
  Math.max(
    0,
    ...(['steady', 'rough'] as const).flatMap((f) => {
      const later = ruleLaterOf(rows, f)
      return later === null ? [] : [...later.taken, ...(enteredLaterOf(rows, f, later) ?? [])]
    }),
  )

/** The years a line is open, both futures' records together (the age reading is the same in both: the futures share
 *  their lifespans), each with the row's own line value. */
export function openLineYears(meta: RuleLaneMeta, futures: readonly (readonly LedgerYearRow[])[], line: 'cut' | 'raise'): { readonly year: number; readonly value: number }[] {
  const at = new Map<number, number>()
  for (const rows of futures)
    for (const r of ruleDrawnRows(meta, rows)) {
      const test = ry(r).test
      if (test === undefined || at.has(r.t)) continue
      if (line === 'cut' ? test.cutOpen : test.raiseOpen) at.set(r.t, line === 'cut' ? test.cutLine : test.raiseLine)
    }
  return [...at.entries()].sort((a, b) => a[0] - b[0]).map(([t, value]) => ({ year: meta.startCalendarYear + t, value }))
}

/** A whole percent of a raw `x` or line ("120"): the label multiplies, the series never does. */
const pctOfX = (x: number): string => String(Math.round(x * 100))

/** A SETTING as printed (U11's A2/B6, the round's one rule): the entry box's own grain (`formatPercent`, "87.5", "12.25"),
 *  never a whole percent the drawer does not show. The engine's own figures keep their forms (`pctOfX`, `pctWords`). */
const settingPct = (fraction: number): string => formatPercent(fraction)


/** A share of savings drawn to the hundredth of a percent, its trailing zeros dropped ("5.44", "5"): the share the raise's
 *  second test is four fifths of. At one decimal it read apart from the test's own one-decimal figure (4.4% beside 5.4%,
 *  whose four fifths is 4.32: `dateguardrails`' rough future); at the hundredth, four fifths of it rounds to the test's
 *  printed figure (5.44 to 4.35, printed 4.4), so a reader's sum checks. */
const pctFine = (fraction: number): string => String(Math.round(fraction * 10_000) / 100)

/** What the share a sentence quotes for this year leaves out, as the engine recorded it: only where the two shares print
 *  apart, since income that paid for it leaves them the same. `print` is the sentence's own formatter. */
const leftOutOf = (r: LedgerYearRow, print: (x: number) => string): readonly OneYearCost[] => {
  const { startingShare, startingShareWithout, watchedRate } = ry(r)
  return startingShare !== undefined && startingShareWithout !== undefined && print(startingShare) !== print(watchedRate) ? startingShareWithout : []
}

/** A drawn checked or at-essentials row's living figure, which the rows carry from the rule's start year on (`model.ts`,
 *  `LedgerRuleYear`): a row without it is a defect, thrown, never a printed $0 (U11's B5). */
function livingOf(r: LedgerYearRow, k: 'livingTaken' | 'livingEntered'): number {
  const v = ry(r)[k]
  if (v === undefined) throw new Error(`ruleChartView: the drawn row at t ${r.t} prints its ${k === 'livingTaken' ? 'living spending taken' : 'living spending as entered'} and carries none`)
  return v
}

/** The essentials' words by the plan's frame: a budget's essential lines, or the hold figure. Where the run leaves a medical
 *  figure out of living spending, a year at the essentials records the hold LESS that medical (`cashTermsForYear`), and a
 *  budget's essential lines never hold it: the line after the dollars says so (`slots.rdRuleOnTop`), so these words don't. */
const essentialsWords = (s: SpendingRule): string =>
  'holdFigureReal' in s && s.holdFigureReal !== undefined ? copy.probabilityRuleEssentialsHold : copy.probabilityRuleEssentialsBudget

/** The dollars a set of rows at the essentials record: each year's living spending taken, which in such a year IS its
 *  essentials to the cent (Guardrails: `guardrailsAtEssentials` holds only where the recorded cut is the cuttable
 *  dollars; Floor and Ceiling: `heldAtEssentials` records `ruleDelta = −X`), printed whole; the lowest and the highest. */
function essentialsDollars(rows: readonly LedgerYearRow[]): { readonly low: string; readonly high: string } {
  const each = rows.map((r) => Math.round(livingOf(r, 'livingTaken')))
  return { low: formatEnteredDollar(Math.min(...each)), high: formatEnteredDollar(Math.max(...each)) }
}

/** The rule rows' own two sums over the drawn rows that carry both, unrounded, with those years' first and last rows;
 *  null where none does. The years after a run-out are never in them ({@link ruleLaterOf}). The key figure prints them, and the twin's price is their difference. */
function livingSums(drawn: readonly LedgerYearRow[]): { readonly taken: number; readonly entered: number; readonly first: LedgerYearRow; readonly last: LedgerYearRow } | null {
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  if (living.length === 0) return null
  return {
    taken: living.reduce((s, r) => s + ry(r).livingTaken!, 0),
    entered: living.reduce((s, r) => s + ry(r).livingEntered!, 0),
    first: living[0]!,
    last: living.at(-1)!,
  }
}

/**
 * The key figure (both rules: the rule rows' own two sums over the drawn years that carry both), and the plan as entered
 * in this future, right after the rule's own run-out line: where it ran out, the first drawn row carrying the rule's own
 * record of it (Guardrails' no-rails cause 'ran-out-as-entered', Floor and Ceiling's `ranOutAsEntered`), as its sentence;
 * where the rule's own run lasts and the plan as entered lasts too, its twin (U10's second read, B-H2), read from the
 * engine's own fact on the lane (`RuleRows.enteredRanOut`, null: it lasts), never from a missing row marker; where the
 * rule's own run ran out and that fact says the plan as entered lasts, the lost future's sentence (b9-106); where the
 * fact says a year, that year (U11's B1).
 *
 * THE TWIN'S PRICE (U10's small read, CH-W2 (1)): the spending as entered less the spending taken, the key figure's two
 * UNROUNDED sums, never two printed figures. Both passes share this future's years and lifespans and, as entered, no
 * year ran out, so the entered sum is the living spending that run had. Where it prints, the two sums and the price are
 * printed on one grain on which the reader's own subtraction of the printed sums gives the printed price
 * (`subtractableDollarBlock`, U10's second read, D-W5): at the key figure's own grain the walk's Floor and Ceiling
 * household printed $1,100,000 and $970,000 beside a price of $140,000. No price where it rounds to $0 at the key
 * figure's grain (a future the rule moved nothing in), and every other line keeps that grain.
 *
 * WHERE EITHER SIDE RUNS OUT (b9-106's follow-up; the after-run-out plan's U7; the key figure's council, 2026-12-16):
 * {@link totalLines} picks the form from the lane's own two facts, the rule's run-out row and the entered pass's run-out
 * year.
 */
function keyFigures(input: RuleChartInput, shown: readonly LedgerYearRow[], drawn: readonly LedgerYearRow[], later: RuleLater | null, rule: string): { readonly totals: readonly string[]; readonly asEntered: string | null } {
  const { meta } = input.rows
  const sums = livingSums(drawn)
  const ranOutRow = drawn.find((r) => ry(r).ranOutAsEntered === true || ry(r).noRailsCause === 'ran-out-as-entered')
  const lasts = ranOutRow === undefined && shown.at(-1)?.ranOut !== true && input.rows.enteredRanOut?.[input.future] === null
  const priced = lasts && sums !== null && formatDeltaDollar(sums.entered - sums.taken) !== '0'
  // The rule's own run ran out and no drawn row carries the record (U11's B1): the lane's year, where it is one. The rule's
  // run ended in or before it (an earlier entered run-out year leaves the record on a drawn row), so it is said as that year,
  // and how many years after the rule's. Where the lane says the plan as entered lasts (null, never an absent fact), the
  // lost future's own sentence (the register's Tier 0 entry, b9-106), with fact 3's raise clause only where a drawn row,
  // every one a funded year, took living spending a cent or more above the spending as entered (`foldRuleFuture`'s own
  // test for `yearsAbovePlan`).
  const ruleOut = shown.at(-1)?.ranOut === true ? yearOf(meta, shown.at(-1)!) : null
  const enteredOut = input.rows.enteredRanOut?.[input.future]
  const after = ranOutRow === undefined && ruleOut !== null && typeof enteredOut === 'number' ? enteredOut : null
  const lost = ranOutRow === undefined && ruleOut !== null && enteredOut === null
  const pairFig = priced ? subtractableDollarBlock(sums.entered, sums.taken) : formatDeltaDollar
  const totals = sums === null ? [] : totalLines(input, sums, later, { enteredOut, ranOutRow: ranOutRow !== undefined }, rule, pairFig)
  const price = priced ? { fig: pairFig(sums.entered - sums.taken), dir: sums.entered > sums.taken ? ('more' as const) : ('less' as const) } : null
  const raised = drawn.some((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined && toCents(ry(r).livingTaken! - ry(r).livingEntered!) > 0)
  const asEntered =
    ranOutRow !== undefined
      ? slots.rdRuleAsEnteredRanOut(yearOf(meta, ranOutRow))
      : lasts
        ? slots.rdRuleAsEnteredLasts(price)
        : lost
          ? slots.rdRuleAsEnteredLastsRuleOut(rule, raised)
          : after !== null
            ? after >= ruleOut!
              ? slots.rdRuleAsEnteredRanOutAfter(after, ruleOut!, rule)
              : slots.rdRuleAsEnteredRanOut(after)
            : null
  return { totals, asEntered }
}

/** A figure that can be small, on `fig`'s grain; under $10,000 on its own $100 ({@link formatDeltaDollar}), so a line
 *  printed in thousands never says "$1,000" of $620 or "$0" of $400, and "less than $100" only where that is so. */
const smallFigure = (v: number, fig: (v: number) => string): RuleSmallFigure => {
  const printed = v < 10_000 ? formatDeltaDollar(v) : fig(v)
  return printed === '0' ? { kind: 'under' } : { kind: 'about', fig: printed }
}

/** A printed figure as a number, so two can be compared as the reader compares them. */
const printedOf = (f: RuleSmallFigure): number => (f.kind === 'about' ? Number(f.fig.replace(/,/g, '')) : f.kind === 'under' ? 1 : 0)

/** A year's ask on a chart's point: whole dollars as entered, and rounded in future dollars, where every cent past the entered
 *  figure is a guess at prices. */
const askFigure = (asked: number, each: boolean): string => (each ? formatDeltaDollar(asked) : wholeDollars(asked))

/** What a year paid for living, as the key figure and the steps' sentences quote it: "nothing" where not a cent. `asked`:
 *  what the plan has for that year, printed beside it in whole dollars. A year paid in full prints the plan's own figure
 *  ($46,500 paid of $46,500 printed $47,000, the whole-file review), and only such a year does: one paid less whose rounding
 *  reaches that figure ($125,718 of $129,000, at $100,000 and over a $10,000 step) takes the next finer step until it prints
 *  under it, or it would read as paid in full. One paid above it (a rule that raised spending caps a later year at its own
 *  last ask) prints as it is. `each`: the figures are in future dollars ({@link askFigure}). */
const paidFigure = (v: number, asked: number, each = false): RuleSmallFigure => {
  if (toCents(v) <= 0) return { kind: 'nothing' }
  if (toCents(v - asked) === 0) return { kind: 'about', fig: askFigure(asked, each) }
  const printed = smallFigure(v, formatDeltaDollar)
  const ask = printedOf({ kind: 'about', fig: askFigure(asked, each) })
  return toCents(v - asked) > 0 || printed.kind !== 'about' || printedOf(printed) < ask ? printed : { kind: 'about', fig: deltaDollarUnder(v, ask) }
}

/** What the run-out year paid for living on its point, in whole dollars beside its ask in whole dollars: "nothing" where not a cent, the
 *  ask's own figure only where it was paid in full, a dollar under it where only cents part them. */
const paidWhole = (v: number, asked: number): RuleSmallFigure =>
  toCents(v) <= 0 ? { kind: 'nothing' } : toCents(v - asked) >= 0 ? { kind: 'about', fig: wholeDollars(asked) } : v < 1 ? { kind: 'under' } : { kind: 'about', fig: wholeDollars(Math.min(v, Math.round(asked) - 1)) }

/** Dollars paid over several years, on the line's grain: "nothing" where not a cent, never "$0" of a few. */
const paidSum = (v: number, fig: (v: number) => string): RuleSmallFigure => (toCents(v) <= 0 ? { kind: 'nothing' } : fig(v) === '0' ? { kind: 'under' } : { kind: 'about', fig: fig(v) })

/** A list of one side's years from `from` on, each year's living spending; thrown where the lane's list is missing, starts
 *  after it or stops short of `through`: a key figure never falls back to totals that stop at a run-out. */
function yearsFrom(list: EnteredLater | undefined, from: number, through: number, what: string): readonly number[] {
  if (list === undefined || list.fromYear > from || list.fromYear + list.living.length - 1 < through || through < from) {
    throw new Error(`ruleChartView: ${what} should cover ${from} to ${through} and ${list === undefined ? 'are missing' : `run from ${list.fromYear} for ${list.living.length} years`}`)
  }
  return list.living.slice(from - list.fromYear, through - list.fromYear + 1)
}

/** Whether one of a couple is on their own in a year, by the run's own last ages (`RuleLaneMeta.people[].lastAge`, the reading
 *  {@link planRunsTo} ends the plan on): the later years of a run-out have no row whose `alive` could say it. */
const onOwnIn = (meta: RuleLaneMeta, year: number): boolean =>
  meta.people.length === 2 && meta.people.filter((p) => year <= meta.startCalendarYear + p.lastAge - p.currentAge).length === 1

/** What the side's plan has for living in a year, as the key figure quotes it ({@link RuleEnteredFigure}). */
const enteredFigure = (input: RuleChartInput, year: number, v: number): RuleEnteredFigure => ({
  fig: wholeDollars(v),
  self: input.self,
  alone: onOwnIn(input.rows.meta, year),
})

/** The living spending as entered in a year, what the plan asks for: from the rule's run-out year on the lane's own later
 *  years, before it that year's row; undefined where neither carries it. */
function askedIn(input: RuleChartInput, year: number): number | undefined {
  const later = input.rows.enteredLivingFromRuleRunOut?.[input.future]
  if (later !== undefined && year >= later.fromYear) return later.living[year - later.fromYear]
  const row = (input.future === 'steady' ? input.rows.steady : input.rows.rough)?.find((r) => yearOf(input.rows.meta, r) === year)
  return row === undefined ? undefined : ry(row).livingEntered
}

/** {@link askedIn}, thrown where a later year's living spending as entered is on neither the lane's list nor a row. */
function askedFor(input: RuleChartInput, year: number): number {
  const asked = askedIn(input, year)
  if (asked === undefined) throw new Error(`ruleChartView: ${year} comes after a run-out and the lane carries no living spending as entered for it`)
  return asked
}

/** One side's years from `from`, its own run-out year or the chart's first drawn one, to the plan's last, read off the
 *  engine's paid list for what the last year's figure alone would hide ({@link RuleLaterFacts}). Years the plan itself has
 *  nothing for are left out of every answer. */
function laterFacts(input: RuleChartInput, from: number, living: readonly number[]): RuleLaterFacts {
  const years = living.map((paid, i) => ({ paid, asked: askedFor(input, from + i) }))
  const some = years.filter((y) => toCents(y.asked) > 0)
  const leftNothing = (y: { readonly paid: number; readonly asked: number }): boolean => toCents(y.asked) > 0 && toCents(y.paid) <= 0
  const none = years.some(leftNothing)
  const last = years.at(-1)!
  // Back from the last year while each leaves nothing: where that run starts, null for none.
  let start = years.length
  while (start > 0 && leftNothing(years[start - 1]!)) start -= 1
  const noneFrom = start === years.length ? null : from + start
  if (toCents(last.asked) <= 0 || toCents(last.paid) <= 0) return { low: null, none, noneFrom }
  // Under it as the reader sees them: two years that print alike are one level.
  const printed = (y: { readonly paid: number; readonly asked: number }): number => printedOf(paidFigure(y.paid, y.asked))
  const under = some.filter((y) => toCents(y.paid - last.paid) < 0 && printed(y) < printed(last))
  if (under.length === 0) return { low: null, none, noneFrom }
  const low = under.reduce((m, y) => (toCents(y.paid - m.paid) < 0 ? y : m))
  return { low: paidFigure(low.paid, low.asked), none, noneFrom }
}

/** The years up to the plan's last, `through`, in which the side's plan itself has nothing for living
 *  ({@link RulePlanNothing}), never before the chart's first drawn year, `from`; null where it has some in its last. */
function planNothingTo(input: RuleChartInput, from: number, through: number): RulePlanNothing | null {
  const years: number[] = []
  for (let y = through; y >= from; y--) {
    const asked = askedIn(input, y)
    if (asked === undefined || toCents(asked) > 0) break
    years.unshift(y)
  }
  if (years.length === 0) return null
  const careFrom = input.rows.meta.careStopsFrom
  return { years, self: input.self, ...(careFrom !== undefined && years[0]! >= careFrom ? { care: true as const } : {}) }
}

/** Floor and Ceiling's first drawn year from which the rule holds its share, the one its record says the plan as entered had
 *  run out by, where a drawn year follows it: with none the rule keeps nothing, so no sentence may say it does (the
 *  whole-file review, 2026-12-16). Undefined otherwise. */
const keptShareRow = (drawn: readonly LedgerYearRow[]): LedgerYearRow | undefined => {
  const at = drawn.findIndex((r) => ry(r).ranOutAsEntered === true)
  return at >= 0 && at < drawn.length - 1 ? drawn[at] : undefined
}

/** The dashed line, over the drawn years that carry both figures and on over the years after the rule's run-out to the
 *  plan's last: the spending as entered, and from the year the plan as entered runs out (the lane's own fact) what that
 *  plan PAID, the engine's list. `at`: a year's drawn figure; `outOf`: its run-out reading for its spoken sentence; `mark`
 *  and `note`: that run-out year's round mark and the line's change of meaning. `paidAfter`: what a year AFTER that run-out
 *  paid, for the steps' sentences; null wherever the plan as entered still has money. A lane with no such fact (none the
 *  engine runs) draws its rows alone. */
interface EnteredDrawn {
  readonly points: readonly { readonly year: number; readonly value: number }[]
  readonly at: (year: number) => number | undefined
  readonly outOf: (year: number) => RuleEnteredOut
  readonly mark: readonly RuleMarkView[]
  readonly paidAfter: (year: number) => number | null
  readonly note: { readonly year: number; readonly text: string } | null
}
function enteredDrawnOf(input: RuleChartInput, living: readonly LedgerYearRow[], later: RuleLater | null, axisAt: (year: number) => string, top: number): EnteredDrawn {
  const { meta } = input.rows
  const ranOutIn = input.rows.enteredRanOut?.[input.future]
  const paidIn = (y: number): number => yearsFrom(input.rows.enteredLivingPaid?.[input.future], y, y, PAID_YEARS)[0]!
  const after = later === null ? null : enteredLaterOf(input.rows, input.future, later)
  const points = [
    ...living.map((r) => {
      const y = yearOf(meta, r)
      return { year: y, value: typeof ranOutIn === 'number' && y >= ranOutIn ? paidIn(y) : livingOf(r, 'livingEntered') }
    }),
    ...(after ?? []).map((value, i) => ({ year: later!.from + i, value })),
  ]
  const values = new Map(points.map((p) => [p.year, p.value]))
  const through = points.at(-1)?.year
  const out = typeof ranOutIn === 'number' && through !== undefined && ranOutIn <= through ? ranOutIn : null
  const outValue = out === null ? undefined : values.get(out)
  // Floor and Ceiling's two limits, and the share its rule keeps, go by what was entered while the rule has money: to the
  // plan's last year where it lasts, to its own run-out where that comes later, and for no year of the note's otherwise.
  const limits =
    input.settings.style !== 'floor-and-ceiling' || out === null || (later !== null && later.from <= out)
      ? null
      : { kept: keptShareRow(living) !== undefined, ...(later === null ? {} : { until: { rule: styleName(input.settings.style), year: later.from } }) }
  return {
    points,
    at: (y) => values.get(y),
    outOf: (y) => (out === null || y < out ? null : { year: out, same: y === out }),
    // On the line, but never so low that the frame would cut the mark: a year that paid nothing sits on the axis.
    mark: out === null || outValue === undefined ? [] : [{ id: 'entered-out', name: copy.rdRuleEnteredOut, points: [{ year: out, value: Math.max(outValue, top * RULE_MARK_ROOM), point: slots.rdRuleEnteredOutPoint(axisAt(out)) }] }],
    paidAfter: (y) => (typeof ranOutIn === 'number' && y > ranOutIn ? paidIn(y) : null),
    note: out === null ? null : { year: out, text: slots.rdRuleEnteredOutNote(out, out === through, limits) },
  }
}

/** The area's points after its rows: each year from the rule's run-out on at what it paid for living, with the plan as
 *  entered's year beside it; the run-out year beside what it asked for, its own row's figure. `each`: in future dollars. */
function laterPoints(shown: readonly LedgerYearRow[], later: RuleLater | null, dashed: EnteredDrawn, axisAt: (year: number) => string, rule: string, each: boolean): RuleYearPoint[] {
  if (later === null) return []
  const ask = livingOf(shown.at(-1)!, 'livingTaken')
  return later.taken.map((value, i) => {
    const year = later.from + i
    const asked = later.asked[i]!
    const drawn = dashed.at(year)
    // The run-out year's figures stand on one grain on both sides: on two, two sides that paid alike read apart.
    const paid = (v: number, of: number): RuleSmallFigure => (i === 0 && !each ? paidWhole(v, of) : paidFigure(v, of, each))
    const entered = drawn === undefined ? null : { fig: paid(drawn, asked), out: dashed.outOf(year) }
    const point = i === 0 ? slots.rdRuleRanOutPoint(axisAt(year), rule, paid(value, ask), askFigure(ask, each), entered) : slots.rdRuleLaterPoint(axisAt(year), rule, paid(value, asked), entered)
    return { year, value, point }
  })
}

/**
 * The key figure's line or lines (the key figure's council, 2026-12-16), by which side's money runs out in this future. Every figure past a run-out is the engine's own, summed here and never
 * worked out, and both sides always cover exactly the same years (insight 175).
 *
 *  - NEITHER: the two sums over the drawn years.
 *  - THE RULE ALONE (b9-106's lost future): the rows stop at the rule's run-out while both sides go on, so the line
 *    goes on with each side's later years, then, as its own line, the two in all with each side's savings at the end. Its
 *    figures print on one grain on which each total is the sum of its printed parts (`addableDollarBlock`).
 *  - BOTH, in any order: what each side PAID over the whole run, then over the years from the rule's run-out on.
 *  - THE PLAN AS ENTERED ALONE: the rows reach the plan's last, and its figure is what it paid over them, never what
 *    it asked for, closing on its last year's own figure where a year follows its run-out.
 *
 * Where a side runs out, the line closes on the plan's last year and on what that year alone would hide: the lowest figure
 * before it, or since when nothing is left, and why a year leaves nothing for living ({@link laterFacts}). It names no
 * other year, since the chart draws each one. A last year the plan itself has nothing for has no figure: the line closes
 * on those years instead ({@link planNothingTo}).
 *
 * A lane that doesn't say what the plan as entered did (no such fact; every lane the engine runs carries it) prints no
 * total where either side is known to have run out: totals that stop at a run-out are never printed.
 */
function totalLines(
  input: RuleChartInput,
  sums: NonNullable<ReturnType<typeof livingSums>>,
  later: RuleLater | null,
  out: { readonly enteredOut: number | null | undefined; readonly ranOutRow: boolean },
  rule: string,
  pairFig: (v: number) => string,
): readonly string[] {
  const { meta } = input.rows
  const { enteredOut } = out
  const from = yearOf(meta, sums.first)
  const drawnThrough = yearOf(meta, sums.last)
  const sumOf = (living: readonly number[]): number => living.reduce((a, v) => a + v, 0)
  if (enteredOut === undefined && (later !== null || out.ranOutRow)) return []
  if (later === null) {
    if (typeof enteredOut !== 'number') return [slots.rdRuleTotal(rule, pairFig(sums.taken), from, drawnThrough, pairFig(sums.entered))]
    const years = yearsFrom(input.rows.enteredLivingPaid?.[input.future], from, drawnThrough, PAID_YEARS)
    const paid = sumOf(years)
    const fig = deltaDollarBlock(sums.taken, paid)
    const asked = livingOf(sums.last, 'livingEntered')
    const last =
      enteredOut >= drawnThrough
        ? null
        : {
            paid: paidFigure(years.at(-1)!, asked),
            entered: enteredFigure(input, drawnThrough, asked),
            facts: laterFacts(input, Math.max(enteredOut, from), years.slice(Math.max(enteredOut, from) - from)),
            planNothing: planNothingTo(input, from, drawnThrough),
          }
    return [[slots.rdRuleTotalEnteredOut(rule, fig(sums.taken), from, drawnThrough, fig(paid), enteredOut, last, input.medicalBlank), ...oneTimeApart(input, null, enteredOut, rule)].join(' ')]
  }
  // The rule ran out: the years from then on, the very ones the chart draws ({@link ruleLaterOf}).
  const { from: ruleOut, through, asked: askedLater, taken: ruleLater } = later
  const taken = sumOf(ruleLater)
  // The plan's last year on each side, only where it comes after the rule's run-out year (that year's living is partly the
  // last savings, so it is no yearly level).
  const lastAsked = askedLater.at(-1)!
  const last = through === ruleOut ? null : { rule: paidFigure(ruleLater.at(-1)!, lastAsked), entered: enteredFigure(input, through, lastAsked) }
  const ruleFacts = laterFacts(input, ruleOut, ruleLater)
  const planNothing = planNothingTo(input, from, through)
  if (enteredOut === null) {
    const left = input.rows.enteredSavingsLeft?.[input.future]
    if (left === undefined || !Number.isFinite(left)) throw new Error('ruleChartView: the plan as entered lasts this future and the lane carries no savings left at its end')
    const entered = sumOf(askedLater)
    const fig = addableDollarBlock([sums.taken, taken], [sums.entered, entered])
    return [
      slots.rdRuleTotal(rule, fig(sums.taken), from, drawnThrough, fig(sums.entered), {
        from: ruleOut,
        through,
        fig: fig(entered),
        ruleFig: paidSum(taken, fig),
        medicalBlank: input.medicalBlank,
        facts: ruleFacts,
        outNothing: toCents(ruleLater[0]!) <= 0,
        planNothing,
        ...(last === null ? { oneOfYou: onOwnIn(meta, ruleOut) ? input.self : null } : { last }),
      }),
      [slots.rdRuleInAll(rule, from, through, fig(sums.taken + taken), fig(sums.entered + entered), ruleOut, smallFigure(left, fig)), ...oneTimeApart(input, ruleOut, null, rule)].join(' '),
    ]
  }
  const paidList = input.rows.enteredLivingPaid?.[input.future]
  const paidAll = sumOf(yearsFrom(paidList, from, through, PAID_YEARS))
  const paidYears = yearsFrom(paidList, ruleOut, through, PAID_YEARS)
  const paidLater = sumOf(paidYears)
  // The plan's last year on both sides in dollars PAID, beside what was entered (the U8 review): the plan as entered is out
  // of money too, so the rule's figure never stands against the ask alone.
  const bothLast = last === null ? null : { ...last, enteredPaid: paidFigure(paidYears.at(-1)!, lastAsked) }
  // Each side from its OWN run-out year: the plan as entered's can come first, over years the chart drew.
  const enteredFrom = Math.max(enteredOut!, from)
  const enteredFacts = laterFacts(input, enteredFrom, yearsFrom(paidList, enteredFrom, through, PAID_YEARS))
  const fig = deltaDollarBlock(sums.taken + taken, paidAll, taken, paidLater)
  return [
    [
      slots.rdRuleTotalBothOut(rule, from, through, fig(sums.taken + taken), fig(paidAll), ruleOut, paidSum(taken, fig), paidSum(paidLater, fig), bothLast, enteredOut! < through, {
        medicalBlank: input.medicalBlank,
        rule: ruleFacts,
        entered: enteredFacts,
        planNothing,
      }),
      ...oneTimeApart(input, ruleOut, enteredOut!, rule),
    ].join(' '),
  ]
}

/** The stopgap where the plan's one-time money falls in or after a side's run-out year (the key figure's council,
 *  2026-12-16; {@link slots.rdRuleOneTimeApart}): a side counts a year's money only while it is funded that year (the year
 *  that runs out forfeits it, `taxOverlay.ts`), so the money between the two run-outs is in one side's figures alone, and
 *  money after both in neither's. Null for a side whose money lasts. Empty where both sides count every year of it. */
function oneTimeApart(input: RuleChartInput, ruleOut: number | null, enteredOut: number | null, rule: string): string[] {
  const funded = (year: number, out: number | null): boolean => out === null || year < out
  const one = input.oneTimeYears.filter((y) => funded(y, ruleOut) !== funded(y, enteredOut))
  const neither = input.oneTimeYears.filter((y) => !funded(y, ruleOut) && !funded(y, enteredOut))
  if (one.length === 0 && neither.length === 0) return []
  const side = one.length > 0 && funded(one[0]!, ruleOut) ? ('rule' as const) : ('entered' as const)
  const ranOutIn = side === 'rule' ? enteredOut : ruleOut
  const counts = one.length === 0 ? null : { side, ranOutIn: ranOutIn!, years: neither.length === 0 && one.every((y) => y > ranOutIn!) ? null : one }
  return [slots.rdRuleOneTimeApart(rule, input.self, counts, neither)]
}

/** A whole dollar figure as the essentials' and the steps' sentences print it. */
const wholeDollars = (v: number): string => formatEnteredDollar(Math.round(v))

/** The steps the spending chart's notes name, each with its year, in year order, over every year it draws: the first
 *  death's (U10's B-W1), each budget line of the side's that ends (the second read's B-W1: the lines whose last year is the
 *  year before, from `RuleLane.lineEnds`, never inferred from the step), and `dashed.note`, the year the dashed line itself
 *  changes meaning ({@link enteredDrawnOf}). A year's spending as entered is {@link askedIn}'s; who is living is the row's
 *  own `alive` in a drawn year, and from the rule's run-out year on, where no row says it, the run's last ages.
 *
 *  A BUDGET LINE'S END is said where the spending as entered steps down by a cent or more with no change in who is living.
 *  A FIRST DEATH is said once, where something the chart draws steps down by a cent or more in that year:
 *   - the spending as entered, or, after the plan as entered's run-out, what that plan paid (a budget kept whole for one
 *     person asks for no less, and a benefit still goes);
 *   - else, after the rule's run-out with the plan as entered still in money, what the rule paid.
 *  A step in a year after the dashed line's change of meaning takes its paid form: the line steps to what that year paid,
 *  not to the spending entered. */
function enteredSteps(input: RuleChartInput, shown: readonly LedgerYearRow[], drawn: readonly LedgerYearRow[], later: RuleLater | null, dashed: EnteredDrawn, rule: string): string[] {
  const { self, lineEnds } = input
  const { meta } = input.rows
  const steps: { readonly year: number; readonly text: string }[] = []
  const couple = meta.people.length === 2
  /** Whether one of a couple is on their own in a year; undefined in a year before the rows. */
  const aloneIn = (year: number): boolean | undefined => {
    if (!couple) return false
    if (later !== null && year >= later.from) return onOwnIn(meta, year)
    const row = shown.find((r) => yearOf(meta, r) === year)
    return row === undefined ? undefined : row.alive.filter(Boolean).length === 1
  }
  const stepsDown = (before: number | undefined, after: number | undefined): boolean => before !== undefined && after !== undefined && toCents(before - after) > 0
  const paidWithRule = (year: number): number | undefined => later?.taken[year - later.from]
  for (const year of [...drawn.map((r) => yearOf(meta, r)), ...(later === null ? [] : later.taken.map((_, i) => later.from + i))]) {
    const asked = askedIn(input, year)
    const [was, is] = [aloneIn(year - 1), aloneIn(year)]
    if (asked === undefined || was === undefined) continue
    const down = stepsDown(askedIn(input, year - 1), asked)
    const paid = dashed.paidAfter(year)
    // Care takes over at home: that is the step's reason, whoever died and whichever line ended in the same year.
    if (year === meta.careStopsFrom) {
      if (down) steps.push({ year, text: (meta.people.length === 1 ? slots.rdRuleCareStepOne : slots.rdRuleCareStep)(year) })
    } else if (was === is) {
      const ended = down ? lineEnds.filter((l) => l.lastYear === year - 1) : []
      if (ended.length > 0) steps.push({ year, text: slots.rdRuleBudgetLineEnds(ended.map((l) => l.name), year - 1, wholeDollars(asked), paid !== null) })
    } else if (is === true) {
      const ruled = paidWithRule(year)
      const said =
        paid !== null
          ? down || stepsDown(dashed.at(year - 1), paid)
            ? slots.rdRuleSurvivorStep(year, self, wholeDollars(asked), { fig: paidFigure(paid, asked), by: 'dashed' })
            : null
          : down
            ? slots.rdRuleSurvivorStep(year, self, wholeDollars(asked))
            : ruled !== undefined && stepsDown(paidWithRule(year - 1), ruled)
              ? slots.rdRuleSurvivorStep(year, self, wholeDollars(asked), { fig: paidFigure(ruled, asked), by: { rule } })
              : null
      if (said !== null) steps.push({ year, text: said })
    }
  }
  // In one year, the step in what was entered before the line leaving it (the sort is stable).
  if (dashed.note !== null) steps.push(dashed.note)
  return steps.sort((a, b) => a.year - b.year).map((s) => s.text)
}

/** Where history falls against a still-working plan's charts in the rough future (section B of U10's fix round 2), from
 *  section R's placement facts (`roughPlacement`); null in the steady future, and where the charts start in the run's
 *  first year (k = 0: the rough caption's own words already say history's first year is the retirement's). */
function roughLeadOf(input: RuleChartInput): RuleRoughLead | null {
  if (input.future !== 'rough') return null
  const p = roughPlacement(input.rows.meta, input.roughYears)
  if (p.k === 0) return null
  // The chart's own first year, which can be the year after the stop.
  switch (p.kVsDrop) {
    case 'after':
      return { kind: 'after', dropYear: p.dropHistory[0], dropLandsOn: p.dropLandsOn }
    case 'first':
    case 'second':
      return { kind: p.kVsDrop, dropYear: p.dropHistory[0], meets: p.kMeets! }
    case 'before':
      return { kind: 'before', dropYear: p.dropHistory[0], meets: p.kMeets!, dropLandsOn: p.dropLandsOn }
    case 'past':
      return { kind: 'past', years: input.roughYears.years, windowEndsIn: p.windowEndsIn }
  }
}

/** The chart starts in a still-working plan's own stop year (U10's B-H5), or the year after it where that year has pay in it
 *  (`firstRetiredYear`): the lane's own `stopYear` (its answer's, never a what-if lever's) gives the chart's first year, and it is a date, or the window's last year where the style was read and
 *  finds none (`RuleLaneMeta.yearFromStyle`), or the stop they typed. A window's last year the style did not pick says itself in the notes. */
const atOwnDate = (input: RuleChartInput, from: number): boolean => {
  const { meta } = input.rows
  return input.working && (meta.route === 'dated' || meta.route === 'typed' || meta.yearFromStyle) && meta.stopFrom !== 'lever' && firstRetiredYear(meta) === from
}

/** A still-working plan's lead sentence (RULE CHARTS): the chart's first year and whose it is, off the lane's own facts. Your
 *  date with your style, or the window's last year where the style finds none; where the answer is not read with the style
 *  your date as entered, on the lane's own track, with the headline reading's own reason ({@link RuleChartInput.enteredWhy}:
 *  not worked out, or the essentials' own date). In the rough future it also says where history's stock market drop falls
 *  against that start (section B of U10's fix round 2, the council's item 2). Null on every other route, and where the lane
 *  says as entered but the reading gives no reason (rows an older answer left, under the updating veil): no reason is
 *  guessed. */
function stillWorkingLead(input: RuleChartInput, from: number, rule: string, pair: boolean): string | null {
  if (!atOwnDate(input, from)) return null
  const { meta } = input.rows
  const stop = stopTimesOf(meta)!
  if (meta.route === 'typed') return slots.rdRuleStartYear(stop, rule, pair, { kind: 'typed' }, roughLeadOf(input), meta.noPayFrom ?? null)
  if (!meta.yearFromStyle) {
    if (input.enteredWhy === null) return null
    return slots.rdRuleStartYear(stop, rule, pair, { kind: 'entered', track: meta.track, why: input.enteredWhy }, roughLeadOf(input))
  }
  return slots.rdRuleStartYear(stop, rule, pair, meta.route === 'dated' ? { kind: 'style' } : { kind: 'last' }, roughLeadOf(input))
}

/** A still-working plan's lines under the tally in the rough future (section B of U10's fix round 2, the council of
 *  2026-12-14, item 2): the stop year's savings in this future and in the steady one, each the rule lane's own row at
 *  t = k (`ledgerRowOpeningSavings`); Guardrails on a starting share worked out for you says it starts its check from
 *  those savings (never on a typed share, whose check is scaled by typed ÷ own: a smaller pot can cut in its start
 *  year). Empty anywhere else. */
function stopYearLines(input: RuleChartInput, from: number, rule: string): string[] {
  if (input.future !== 'rough' || input.rows.rough === null || !atOwnDate(input, from)) return []
  const k = firstRetiredT(input.rows.meta)
  if (k === 0) return []
  const rough = input.rows.rough.find((r) => r.t === k)
  const steady = input.rows.steady.find((r) => r.t === k)
  if (rough === undefined || steady === undefined) return []
  const s = input.settings
  const calculated = s.style === 'guardrails' && s.startingRate === 'calculated'
  return [
    slots.rdRuleStopSavings(stopTimesOf(input.rows.meta)!, formatDeltaDollar(startTotal(rough)), formatDeltaDollar(startTotal(steady)), input.rows.meta.noPayFrom ?? null),
    ...(calculated ? [slots.rdRuleStopSavingsCheck(rule, input.self, from)] : []),
  ]
}

/** The years whose drawn rows carry a bit. */
const yearsWith = (meta: RuleLaneMeta, rows: readonly LedgerYearRow[], bit: number): number[] => rows.filter((r) => has(r, bit)).map((r) => yearOf(meta, r))

/** Both futures' drawn rows (the rough future's where it is not refused). */
const bothFutures = (rows: RuleChartInput['rows']): readonly (readonly LedgerYearRow[])[] => (rows.rough === null ? [rows.steady] : [rows.steady, rows.rough])

/** The percent axis's ticks for a raw-`x` top: whole percents, and a tick at exactly 100% that reads "100%" and nothing else. */
function checkTicks(top: number): RuleTick[] {
  const lattice = niceLattice(top)
  const ticks = buildYTicks(lattice, (n) => slots.analysisPercent(pctOfX(n))).map((t) => ({ value: t.dollars, label: t.label }))
  if (!ticks.some((t) => Math.abs(t.value - 1) < 1e-9)) ticks.push({ value: 1, label: slots.analysisPercent('100') })
  return ticks.sort((a, b) => a.value - b.value)
}

/** A dollar axis's ticks for a top. */
function dollarTicks(top: number): RuleTick[] {
  const lattice = niceLattice(Math.max(1_000, top))
  return buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)).map((t) => ({ value: t.dollars, label: t.label }))
}

/** The ran-out band and its metric for the shown future (the band only where the year falls in the drawn range). A run
 *  that lasts says so of the RULE's run by name (U10's B-H1: the plan as entered can run out in the same future). `at`:
 *  with the band, the facts its line names (the year, the ages, the plan's last year where it comes later), which
 *  Guardrails' steady fold names too ({@link steadyFold}). */
function ranOutOf(
  input: RuleChartInput,
  shown: readonly LedgerYearRow[],
  drawn: readonly LedgerYearRow[],
  pair: boolean,
  rule: string,
): { readonly band?: RuleRanOut; readonly line: string; readonly at?: { readonly year: number; readonly ages: string; readonly runsTo: ReturnType<typeof planRunsTo> } } {
  const steady = input.future === 'steady'
  const last = shown.at(-1)
  if (last === undefined || !last.ranOut) {
    // The rough relief line carries the rule's own end balance (U10's second read, B-O1 fork (a)): its last drawn row's
    // year-end savings (the rule lane's own rows carry their own balances, KTD8). Where that balance is under the same
    // row's living spending under the rule, the line says so with that spending (U10's small read, CH-H1): both figures
    // from the one row, compared unrounded.
    const end = steady ? undefined : drawn.at(-1)
    if (end === undefined) return { line: slots.rdRuleShortNone(rule, steady, null) }
    const balance = endTotal(end)
    const spent = ry(end).livingTaken
    const thin = spent !== undefined && balance < spent ? { thin: wholeDollars(spent) } : {}
    return { line: slots.rdRuleShortNone(rule, steady, { fig: formatDeltaDollar(balance), year: yearOf(input.rows.meta, end), ...thin }) }
  }
  const year = yearOf(input.rows.meta, last)
  // Where the rule's run ends before the plan's last year, that year named, the plain charts' own clause (U11's H2).
  const runsTo = planRunsTo(input.rows.meta, year)
  if (drawn.length === 0 || last.t < firstRetiredT(input.rows.meta)) return { line: slots.analysisRanOut([{ name: input.self, year }], input.future, null, true, false, runsTo, [], { rule }) + stillHeld(last) }
  const ages = agesIn(input.rows.meta, last)
  // Each rule chart's own run-out slot names the rule (b9-106's follow-up): the plain charts keep `rdShortRanOut`.
  return {
    band: { year, label: copy.rdRanOutBand },
    line: (pair ? slots.rdRuleRanOut(year, ages, steady, rule, runsTo) : slots.rdRuleLimitsRanOut(year, ages, steady, rule, runsTo)) + stillHeld(last),
    at: { year, ages, runsTo },
  }
}

/**
 * Guardrails' key figure and run-out lines on the steady market its lead says it never acts on (council G,
 * `docs/decisions/spending-rule-council-u11-read.md` section G, item 3): the equal totals and the counts fold into one line
 * that carries its scope at its head (`same`), and the rule's run-out line and the plan as entered's fold into one (`out`).
 * Each folds only where the lane's own facts make the folded words true, and is null otherwise, so the caller keeps the
 * lines it would print: `same` where neither side runs out and the two sums print one figure on the key figure's grain
 * (`totalLines`' own, with no price between them); `out` where both last (the rule's last row funded, the lane's entered
 * fact null) or both run out in the same year with no drawn row recording the plan as entered's run-out first. A lane
 * that carries no entered fact folds nothing: what the plan as entered did is never guessed.
 */
function steadyFold(
  input: RuleChartInput,
  shown: readonly LedgerYearRow[],
  drawn: readonly LedgerYearRow[],
  later: RuleLater | null,
  at: ReturnType<typeof ranOutOf>['at'],
  rule: string,
): { readonly same: string | null; readonly out: string | null } {
  const { meta } = input.rows
  const enteredOut = input.rows.enteredRanOut?.[input.future]
  const ruleOut = shown.at(-1)?.ranOut === true ? yearOf(meta, shown.at(-1)!) : null
  const recorded = drawn.some((r) => ry(r).ranOutAsEntered === true || ry(r).noRailsCause === 'ran-out-as-entered')
  const out =
    recorded || enteredOut === undefined
      ? null
      : ruleOut === null && enteredOut === null
        ? slots.rdRuleSteadyOut(rule, null)
        : ruleOut !== null && enteredOut === ruleOut && at !== undefined
          ? slots.rdRuleSteadyOut(rule, at)
          : null
  const sums = livingSums(drawn)
  const fig = sums === null ? null : formatDeltaDollar(sums.taken)
  const same = later === null && enteredOut === null && sums !== null && fig === formatDeltaDollar(sums.entered) ? slots.rdRuleSteadySame(rule, fig, yearOf(meta, sums.first), yearOf(meta, sums.last)) : null
  return { same, out }
}

/** A rule whose money ran out before any year its charts draw (U11's B3, adv-charts [4]: a styled plan that cannot pay for
 *  its first retired year): no chart, so the words in its place, never "no retired years to show": the run-out line
 *  through `ranOutOf`'s own no-drawn-year branch (the plain charts' `analysisRanOut`, with the plan's last year), then the
 *  plan as entered where the lane knows it. Null anywhere else (the charts draw, or the run reached no retired year and did
 *  not run out). */
export function ruleRanOutBeforeDrawn(input: RuleChartInput): string | null {
  const shown = input.future === 'steady' ? input.rows.steady : input.rows.rough
  if (shown === null || shown.at(-1)?.ranOut !== true) return null
  const drawn = ruleDrawnRows(input.rows.meta, shown)
  if (drawn.length > 0) return null
  const rule = styleName(input.settings.style)
  const { asEntered } = keyFigures(input, shown, drawn, null, rule)
  return [ranOutOf(input, shown, drawn, false, rule).line, ...(asEntered !== null ? [asEntered] : [])].join(' ')
}

// ── Future dollars ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Today's spending chart with the points, the axis and each point's figures in future dollars. A mark keeps its own sentence:
 *  what the year after a skipped raise did is read in today's dollars, and only its height is the raised chart's. */
const spendDrawnIn = (today: RuleSpendChart, raised: RuleSpendChart, said: readonly string[]): RuleSpendChart => ({
  ...today,
  taken: raised.taken,
  lines: raised.lines,
  marks: today.marks.map((m, i) => ({ ...m, points: m.points.map((p, k) => ({ ...p, value: raised.marks[i]!.points[k]!.value })) })),
  ticks: raised.ticks,
  top: raised.top,
  description: [...said, today.description].join(' '),
})

const raisedLines = (view: Pick<GuardrailsChartView | FloorCeilingChartView, 'years'>, meta: RuleLaneMeta): readonly string[] =>
  futureLines(meta, view.years.through - meta.startCalendarYear, { balances: false, income: false })

/** The pair as {@link guardrailsChart} composes it from today's dollars (`today`), drawn as it composes the raised lane
 *  (`raised`): every word and count is today's, and only what is drawn turns. `meta` is the raised lane's. */
export function guardrailsInFutureDollars(today: GuardrailsChartView, raised: GuardrailsChartView, meta: RuleLaneMeta): GuardrailsChartView {
  // Under the spending chart, over the first dollar figures the page says.
  const said = [...(holdsDollars([...today.spendNotes, ...today.metrics]) ? [copy.displayWordsToday] : []), copy.rdRuleEnteredRaised]
  return {
    ...today,
    // The bars are shares and stand where they stood: only the spending each one's sentence quotes is raised.
    check: { ...today.check, bars: raised.check.bars, description: `${copy.rdRuleCheckRaised} ${today.check.description}` },
    checkNotes: [copy.rdRuleCheckRaised, ...today.checkNotes],
    spend: spendDrawnIn(today.spend, raised.spend, said),
    spendNotes: [...said, ...today.spendNotes, ...raisedLines(today, meta)],
  }
}

/** {@link guardrailsInFutureDollars} for Floor and Ceiling's one chart. */
export function floorCeilingInFutureDollars(today: FloorCeilingChartView, raised: FloorCeilingChartView, meta: RuleLaneMeta): FloorCeilingChartView {
  const dollars = holdsDollars([...today.metrics, ...today.notes]) ? copy.displayWordsToday : undefined
  return {
    ...today,
    ...(dollars !== undefined ? { dollars } : {}),
    spend: spendDrawnIn(today.spend, raised.spend, [...(dollars !== undefined ? [dollars] : []), copy.rdRuleEnteredRaised]),
    notes: [copy.rdRuleEnteredRaised, ...raisedLines(today, meta), ...today.notes],
  }
}

// ── Guardrails ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** Which visible sentence covers each blank year (the check's blank slots speak it), and every year none covers. */
interface BlankWords {
  readonly sentences: readonly string[]
  readonly byYear: ReadonlyMap<number, string>
  readonly unworded: readonly number[]
  /** The sentence of every year from the rule's run-out on; null where its money lasts. */
  readonly after: string | null
}

/** `later`: the years from the rule's own run-out to the plan's last in the drawn future, else null. Over them the check is
 *  blank slots with no savings to read, said once ({@link BlankWords.after}): by a sentence that already says the
 *  rule makes no check from an earlier year on, where one reaches the last drawn year, else by its own, which takes in any
 *  years with no savings right before it. */
function blankWords(meta: RuleLaneMeta, drawn: readonly LedgerYearRow[], later: RuleLater | null = null): BlankWords {
  const blanks = drawn.filter((r) => ry(r).test === undefined)
  const firstTested = drawn.find((r) => ry(r).test !== undefined)
  const sentences: string[] = []
  const byYear = new Map<number, string>()
  // Before the rule starts: drawn years earlier than its first tested year, with no flag at all.
  const before = firstTested === undefined ? [] : blanks.filter((r) => r.t < firstTested.t && ry(r).events === 0)
  if (before.length > 0 && firstTested !== undefined) {
    const s = slots.rdRuleStarts(yearOf(meta, firstTested))
    sentences.push(s)
    for (const r of before) byYear.set(yearOf(meta, r), s)
  }
  // The first death's restart (the reset flag): its year makes no check; what 100% means after it is said only where this
  // future reads a test after it (round 2: a restart followed only by years with no rails promised a reading never drawn).
  // A restart on or after the first year the plan as entered has run out gets no sentence of its own (U11 round 2's C3,
  // rule-charts [3]): the rule makes no check from that year on, so "B9 starts Guardrails again" beside "no more cuts or raises"
  // contradicted it. Its year speaks the run-out sentence (mapped below, so the completeness check still finds it worded).
  const enteredOut = blanks.find((x) => has(x, RULE_EVENT.noRails) && ry(x).noRailsCause === 'ran-out-as-entered')
  const restartsAfterOut: LedgerYearRow[] = []
  for (const r of blanks.filter((x) => has(x, RULE_EVENT.reset))) {
    if (enteredOut !== undefined && r.t >= enteredOut.t) {
      restartsAfterOut.push(r)
      continue
    }
    const s = slots.rdRuleRestart(yearOf(meta, r), drawn.some((x) => x.t > r.t && ry(x).test !== undefined))
    sentences.push(s)
    byYear.set(yearOf(meta, r), s)
  }
  // A year with no rails, by its own cause, each cause one sentence over its years.
  const causes: RuleNoRailsCause[] = ['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-reading']
  const ofCause = (cause: RuleNoRailsCause) => blanks.filter((r) => has(r, RULE_EVENT.noRails) && ry(r).noRailsCause === cause)
  // The first year of the run-out's own sentence: the years with no savings left that run up to it are its years too.
  let noneFrom = later === null ? null : later.from
  if (noneFrom !== null) for (const r of [...ofCause('no-reading')].reverse()) if (yearOf(meta, r) === noneFrom - 1) noneFrom -= 1
  const onward: string[] = []
  for (const cause of causes) {
    const rows = ofCause(cause).filter((r) => cause !== 'no-reading' || noneFrom === null || yearOf(meta, r) < noneFrom)
    if (rows.length === 0) continue
    const s = slots.rdRuleNoRails(cause, rows.map((r) => yearOf(meta, r)))
    sentences.push(s)
    for (const r of rows) byYear.set(yearOf(meta, r), s)
    // Its "From YEAR" covers a restart year after it.
    if (cause === 'ran-out-as-entered') for (const r of restartsAfterOut) byYear.set(yearOf(meta, r), s)
    if (cause === 'ran-out-as-entered' || cause === 'no-steady-savings') onward.push(s)
  }
  const after = ((): string | null => {
    if (later === null || noneFrom === null) return null
    const said = byYear.get(later.from - 1)
    if (said !== undefined && onward.includes(said)) return said
    const s = slots.rdRuleNoRails('no-reading', [noneFrom], later.through > noneFrom)
    sentences.push(s)
    for (const r of ofCause('no-reading')) if (yearOf(meta, r) >= noneFrom) byYear.set(yearOf(meta, r), s)
    return s
  })()
  const unworded = blanks.map((r) => yearOf(meta, r)).filter((y) => !byYear.has(y))
  return { sentences, byYear, unworded, after }
}

/** The completeness law (the brief's last word rule): every drawn tested year whose bar is past a DRAWN line carries a
 *  sentence (a cut or raise mark, a held-back flag, the essentials flag, or the blocked record), and every blank year
 *  carries one. Returns each year that has neither, by what it is. Exported for the test over the four rule seeds; the
 *  chart draws whatever it returns, so an empty list is what the test pins. */
export function ruleCompletenessGaps(meta: RuleLaneMeta, shown: readonly LedgerYearRow[], futures: readonly (readonly LedgerYearRow[])[]): string[] {
  const drawn = ruleDrawnRows(meta, shown)
  const cut = new Set(openLineYears(meta, futures, 'cut').map((p) => p.year))
  const raise = new Set(openLineYears(meta, futures, 'raise').map((p) => p.year))
  const gaps: string[] = []
  for (const r of drawn) {
    const y = yearOf(meta, r)
    const test = ry(r).test
    if (test === undefined) continue
    const essentials = has(r, RULE_EVENT.heldAtEssentials)
    if (cut.has(y) && test.x > test.cutLine && !(has(r, RULE_EVENT.cut) || has(r, RULE_EVENT.cutWithheld) || essentials)) gaps.push(`${y}: past the cut line with no sentence`)
    if (raise.has(y) && test.x < test.raiseLine && !(has(r, RULE_EVENT.raise) || has(r, RULE_EVENT.raiseWithheld) || test.raiseBlockedByLevel || essentials))
      gaps.push(`${y}: past the raise line with no sentence`)
  }
  for (const y of blankWords(meta, drawn).unworded) gaps.push(`${y}: a blank year with no sentence`)
  return gaps
}

/** What the year after a skipped raise did ({@link RuleSkipNext}; the U8 walk's panel, [15]: "stays the same in dollars"
 *  was said of years a raise or a cut moved too, and of the year the money ran out). Read off the two rows' own living
 *  spending taken: the rows are in today's dollars, so next year's figure times the engine's own price step into that year
 *  (`framePriceStep`, the rate the skip itself is sized by, `ruleRunFor`) is the same year's figure in dollars, and the
 *  two stand still within a dollar or they do not. The step takes no price shift: these lanes are the plan's and a
 *  what-if's own runs, never a stress's. A skip never fires in a future's last year (the engine holds it back), so a year
 *  always follows: a row without one is a defect, thrown. */
function skipNextOf(meta: RuleLaneMeta, shown: readonly LedgerYearRow[], r: LedgerYearRow): RuleSkipNext {
  const next = shown.find((x) => x.t === r.t + 1)
  if (next === undefined) throw new Error(`ruleChartView: the row at t ${r.t} skips a raise and no year follows it`)
  if (next.ranOut) return 'ran-out'
  const moved = livingOf(next, 'livingTaken') * framePriceStep(meta.startCalendarYear, yearOf(meta, r), priceFrameOfMeta(meta)) - livingOf(r, 'livingTaken')
  if (Math.abs(moved) < 1) return 'same'
  if (Math.abs(livingOf(next, 'livingEntered') - livingOf(r, 'livingEntered')) >= CENT) return 'entered'
  if (moved > 0) return has(r, RULE_EVENT.raise) ? 'raise' : 'part'
  return has(r, RULE_EVENT.cut) ? 'cut' : 'entered'
}

/** The year before a future's run-out year, or null where its money lasts: a cut or a raise recorded in it lands in the
 *  run-out year, which the chart draws at what it paid, not at what the move left it asking for (the U8 review). */
const lastFundedYear = (meta: RuleLaneMeta, shown: readonly LedgerYearRow[]): number | null => {
  const end = shown.at(-1)
  return end?.ranOut === true ? yearOf(meta, end) - 1 : null
}

/** The fired sentences, in the order cut, raise, skip; the first names the rule. `cutPct`: the side's cut size, a setting
 *  at the box's grain (U10's second read, B-W6; U11's B6). `nextOf`: each skip year's next year ({@link skipNextOf});
 *  `lastFunded`: the year before the money ran out ({@link lastFundedYear}), whose cut or raise no year shows in full. */
function firedSentences(meta: RuleLaneMeta, drawn: readonly LedgerYearRow[], cutPct: string, nextOf: ReadonlyMap<number, RuleSkipNext>, lastFunded: number | null, fellIn: number | null): string[] {
  const out: string[] = []
  const moved: { readonly next: RuleSkipMoved['next']; readonly years: number[] }[] = []
  for (const [year, next] of nextOf) {
    if (next === 'same') continue
    const group = moved.find((g) => g.next === next)
    if (group === undefined) moved.push({ next, years: [year] })
    else group.years.push(year)
  }
  for (const [kind, bit] of [
    ['cut', RULE_EVENT.cut],
    ['raise', RULE_EVENT.raise],
    ['skip', RULE_EVENT.skip],
  ] as const) {
    const years = yearsWith(meta, drawn, bit)
    const apart = kind === 'skip' ? moved : lastFunded !== null && years.includes(lastFunded) ? [{ next: 'ran-out' as const, years: [lastFunded] }] : []
    if (years.length > 0) out.push(slots.rdRuleFired(kind, out.length === 0, years, cutPct, apart, fellIn !== null && years.includes(fellIn)))
  }
  return out
}

export function guardrailsChart(input: RuleChartInput): GuardrailsChartView | null {
  const settings = input.settings
  if (settings.style !== 'guardrails') return null
  const g: GuardrailsSettings = settings
  const { meta } = input.rows
  const shown = input.future === 'steady' ? input.rows.steady : input.rows.rough
  if (shown === null) return null
  const drawn = ruleDrawnRows(meta, shown)
  const first = drawn[0]
  const last = drawn.at(-1)
  if (first === undefined || last === undefined) return null
  const futures = bothFutures(input.rows)
  const allDrawn = futures.flatMap((rows) => ruleDrawnRows(meta, rows))
  const { axisTitle, axisOffset } = input.axis
  const nAt = (year: number) => slots.rdRuleAt(axisTitle, year + axisOffset, year)
  const n = (r: LedgerYearRow) => nAt(yearOf(meta, r))
  const rule = styleName('guardrails')
  const later = ruleLaterOf(input.rows, input.future)

  // ── The check's top, once across both futures: over 200%, the side's highest x and each mark's room ──
  const xs = allDrawn.flatMap((r) => (ry(r).test !== undefined && Number.isFinite(ry(r).test!.x) ? [ry(r)] : []))
  const ticks = checkAxis(Math.max(0, ...xs.map((y) => y.test!.x)), xs.filter((y) => (y.events & (RULE_EVENT.cut | RULE_EVENT.raise)) !== 0).map((y) => y.test!.x))
  const top = ticks.at(-1)!.value
  // ── The spending's top, the same way, over both futures' taken and entered, the years after a run-out as drawn, and room
  // for each year either future marks twice (a skip with a cut or a raise), over the higher of its two figures (the dashed
  // line there is the spending entered or, after the plan as entered runs out, what it paid, never more) ──
  const maxSpend = Math.max(0, laterTop(input.rows), ...allDrawn.flatMap((r) => [ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0]))
  const stackedAt = allDrawn.filter((r) => has(r, RULE_EVENT.skip) && (has(r, RULE_EVENT.cut) || has(r, RULE_EVENT.raise))).map((r) => Math.max(ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0))
  const spendTicks = spendAxis(maxSpend, stackedAt)
  const spendTop = spendTicks.at(-1)!.value

  // ── The lines, both futures' records together, cut at the last year the shown future's check can read: the lines hold
  // the other future's records too, which would run on over years this one makes no check in ──
  const lastChecked = yearOf(meta, last)
  // The first death's restart year (the futures share their lifespans, so one year for both).
  const restartYear = (() => {
    const r = shown.find((x) => has(x, RULE_EVENT.reset))
    return r === undefined ? null : yearOf(meta, r)
  })()
  const lineOf = (line: 'cut' | 'raise'): { view: RuleLineView | null; note: string | null } => {
    const pts = openLineYears(meta, futures, line).filter((p) => p.year <= lastChecked)
    const age = line === 'cut' ? g.cutBeforeAge : g.raiseBeforeAge
    const anyTest = drawn.some((r) => ry(r).test !== undefined)
    if (pts.length === 0) return { view: null, note: anyTest ? slots.rdRuleLineNone(line, age) : null }
    // The line's name is its setting at the box's grain on EVERY start (U11 round 2's C1): the engine writes the row's
    // line as 1 ± the trigger whatever the start, and a typed start scales only the bars (`centreScale` lives in x).
    const pct = settingPct(pts[0]!.value)
    const name = line === 'cut' ? slots.rdRuleCutLine(pct) : slots.rdRuleRaiseLine(pct)
    // The age sentence keys on the line's RUNS (U11's B2; round 2's C2, rule-charts [2]): an edge is the age's only where a
    // checked row, in either future, records the move closed beside it (before the first run's start, between two runs,
    // after the last run's end). A line that stops because the checks stop (no rails) says nothing of the age there; the
    // no-check sentence says why. Wherever an open year follows the first death's restart, the sentence says the rule then
    // reads the age of the one on their own, and the view never works out whose age that is.
    const runs: { from: number; to: number }[] = []
    for (const p of pts) {
      const run = runs.at(-1)
      if (run !== undefined && p.year === run.to + 1) run.to = p.year
      else runs.push({ from: p.year, to: p.year })
    }
    const closedBetween = (lo: number, hi: number): boolean =>
      futures.some((rows) =>
        ruleDrawnRows(meta, rows).some((r) => {
          const y = yearOf(meta, r)
          return y > lo && y < hi && ry(r).test !== undefined && !(line === 'cut' ? ry(r).test!.cutOpen : ry(r).test!.raiseOpen)
        }),
      )
    const firstRun = runs[0]!
    const lastRun = runs.at(-1)!
    const edges = {
      startsIn: closedBetween(-Infinity, firstRun.from) ? firstRun.from : null,
      gaps: runs.slice(1).flatMap((run, i) => (closedBetween(runs[i]!.to, run.from) ? [{ stopsAfter: runs[i]!.to, comesBack: run.from }] : [])),
      endsAfter: lastRun.to < lastChecked && closedBetween(lastRun.to, Infinity) ? lastRun.to : null,
    }
    const afterRestart = restartYear !== null && pts.some((p) => p.year > restartYear)
    const ends = edges.startsIn !== null || edges.gaps.length > 0 || edges.endsAfter !== null ? slots.rdRuleLineEnds(line, edges, age, afterRestart) : null
    return { view: { id: line, name, points: pts, more: ends ?? '' }, note: ends }
  }
  const cutLine = lineOf('cut')
  const raiseLine = lineOf('raise')

  // ── The sentences, each built once ──
  const skipNext = new Map(drawn.filter((r) => has(r, RULE_EVENT.skip)).map((r) => [yearOf(meta, r), skipNextOf(meta, shown, r)] as const))
  const lastFunded = lastFundedYear(meta, shown)
  const start = ruleStartOf(shown)
  const fell = startsBeforeFall(settings, start?.row)
  const fired = firedSentences(meta, drawn, settingPct(g.cutSize), skipNext, lastFunded, fell ? yearOf(meta, start!.row) : null)
  const markNext = (kind: 'cut' | 'raise' | 'skip', y: number): RuleSkipNext | undefined => (kind === 'skip' ? skipNext.get(y) : y === lastFunded ? 'ran-out' : undefined)
  // With the skip off the rule never skips (`ruleSkipFactor`), so no sentence names a skipped raise (U10's second read,
  // B-O5).
  const nothingFired = g.skipInflationAfterLoss ? copy.rdRuleNothingFired : copy.rdRuleNothingFiredNoSkip
  const tested = drawn.filter((r) => ry(r).test !== undefined)
  const calculated = g.startingRate === 'calculated'
  const steadyQuiet = input.future === 'steady' && !fell && calculated && fired.length === 0 && tested.length > 0 && tested.every((r) => pctOfX(ry(r).test!.x) === '100')
  // The rule's START-year row: the future's first row the rule's own settle wrote (a test, or any flag). Its watched rate
  // is the very rate `settleRuleYear` anchored on, so the level the bars rest at while spending and savings move together
  // is own ÷ typed (`centreScale = typed ÷ own`, kept at 1 where the own rate is 0), worked out ONCE from it, never from
  // the first tested bar (the council of 2026-12-13, wf_94381d87-c55: a start year with no test is not the first bar). The
  // same row says where that year's own check put its bar ({@link ruleStartOf}).
  const startRow = start?.row
  const ownStart = startRow === undefined ? 0 : (ry(startRow).startingShare ?? ry(startRow).watchedRate)
  const typedShare = calculated ? null : (g.startingRate as number)
  // The start row's own bar, where it has one: with a fall today it stands over own ÷ typed by the savings before it over those left.
  const level = typedShare === null || !(ownStart > 0) ? '100' : pctOfX((fell ? ry(startRow!).test?.x : undefined) ?? ownStart / typedShare)
  // The share named is of the savings before the fall wherever the engine worked one out apart from the year's own rate.
  const beforeFall = fell && ry(startRow!).startingShare !== undefined
  const sits: RuleStartSits = start?.sits ?? 'between'
  const typed =
    typedShare !== null && startRow !== undefined
      ? slots.rdRuleTypedStart(settingPct(typedShare), yearOf(meta, startRow), input.self, ownStart > 0 ? pctWords(ownStart) : null, level, sits, leftOutOf(startRow, pctWords), beforeFall)
      : null
  const explainer = [copy.rdRuleExplainerLead, ...(fell ? [copy.rdRuleBeforeFall] : []), typed ?? copy.rdRuleExplainerMatch, copy.rdRuleExplainerHigher].join(' ')
  // The first death's restart (the reset flag): from it the bars rest at 100% whatever the start (`centreScale = m`).
  const resetRow = shown.find((r) => has(r, RULE_EVENT.reset))
  const restartScope =
    typedShare !== null && level !== '100' && resetRow !== undefined && drawn.some((x) => x.t > resetRow.t && ry(x).test !== undefined) ? yearOf(meta, resetRow) : null
  const blanks = blankWords(meta, drawn, later)
  const essentials = essentialsWords(settings)

  // A held cut or skip, with why (the council of 2026-12-13, wf_d239fe29-a5a): one sentence per recorded cause set, each
  // built once and read by the notes, the chart's description and the held year's own point. A row whose flag carries no
  // record (the engine throws on one, so none should reach here) keeps the flag's own fact, never a cause guessed.
  const heldWhy = (kind: 'cut' | 'skip', bit: number): { readonly sentences: readonly string[]; readonly byYear: ReadonlyMap<number, string> } => {
    const groups = new Map<string, { readonly record: RuleHeldRecord | undefined; readonly years: number[] }>()
    for (const r of drawn.filter((x) => has(x, bit))) {
      const record = kind === 'cut' ? ry(r).heldCut : ry(r).heldSkip
      // The savings line's own test (`rdRuleHeldWhy`): this year covered and savings drawn (U11's H3).
      const watched = record !== undefined && record.causes.includes('watched-covered')
      const key = record === undefined ? 'none' : JSON.stringify([record.causes, record.residual ?? null, watched && record.drew])
      const group = groups.get(key) ?? { record, years: [] }
      group.years.push(yearOf(meta, r))
      groups.set(key, group)
    }
    const byYear = new Map<number, string>()
    const sentences = [...groups.values()]
      .sort((a, b) => a.years[0]! - b.years[0]!)
      .map(({ record, years }) => {
        const s = record === undefined ? slots.rdRuleHeld(kind, years) : slots.rdRuleHeldWhy(kind, years, record.causes, record.residual, record.drew, essentials)
        for (const y of years) byYear.set(y, s)
        return s
      })
    return { sentences, byYear }
  }
  const heldCut = heldWhy('cut', RULE_EVENT.cutWithheld)
  const heldSkip = heldWhy('skip', RULE_EVENT.skipWithheld)
  // A raise held back keeps its flag's own fact (a raise's held causes are filed, not recorded).
  const raiseHeldYears = yearsWith(meta, drawn, RULE_EVENT.raiseWithheld)
  const heldRaise = raiseHeldYears.length > 0 ? [slots.rdRuleHeld('raise', raiseHeldYears)] : []

  // A raise the level line alone stopped, grouped by where its level comes from (the start, or the restart after a first
  // death) and its printed percent. The level is the raise trigger's share of the starting share (`guardrailsDue`), the
  // starting share read from its own row: the start year's drawn share, the typed share, or the restart year's.
  const part = slots.rdRuleTriggerPart(settingPct(1 - g.raiseTriggerShare))
  const blockedGroups = new Map<string, LedgerYearRow[]>()
  for (const r of tested.filter((x) => ry(x).test!.raiseBlockedByLevel)) {
    const segment = resetRow !== undefined && r.t > resetRow.t ? 'restart' : 'start'
    const key = `${segment}|${pctWords(ry(r).test!.levelLine)}`
    blockedGroups.set(key, [...(blockedGroups.get(key) ?? []), r])
  }
  const blockedSentences = [...blockedGroups.entries()].map(([key, rows]) => {
    const [segment, level] = key.split('|') as ['start' | 'restart', string]
    const anchor =
      segment === 'restart'
        ? { kind: 'restart' as const, pct: pctFine(ry(resetRow!).startingShare ?? ry(resetRow!).watchedRate), year: yearOf(meta, resetRow!), self: input.self, without: leftOutOf(resetRow!, pctFine) }
        : typedShare !== null
          ? { kind: 'typed' as const, pct: settingPct(typedShare) }
          : { kind: 'start' as const, pct: pctFine(ownStart), year: startRow === undefined ? yearOf(meta, first) : yearOf(meta, startRow), self: input.self, without: startRow === undefined ? [] : leftOutOf(startRow, pctFine), beforeFall }
    return slots.rdRuleBlocked(
      rows.map((r) => ({ year: yearOf(meta, r), pct: pctWords(ry(r).watchedRate), value: ry(r).watchedRate })),
      level,
      part,
      anchor,
    )
  })
  const essentialsRows = drawn.filter((r) => has(r, RULE_EVENT.heldAtEssentials))
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  const dashed = enteredDrawnOf(input, living, later, nAt, spendTop)
  const dashedIn = (r: LedgerYearRow) => dashed.at(yearOf(meta, r))!
  // The rule's run-out line, under the pair and in both descriptions.
  const short = ranOutOf(input, shown, drawn, true, rule)
  const ranOutLine = short.band === undefined ? [] : [short.line]
  const essentialsSentence = (() => {
    if (essentialsRows.length === 0) return []
    const d = essentialsDollars(essentialsRows)
    return [slots.rdRuleAtEssentials(essentialsRows.map((r) => yearOf(meta, r)), essentials, d.low, d.high, input.medicalApart)]
  })()
  const steps = enteredSteps(input, shown, drawn, later, dashed, rule)

  const working = stillWorkingLead(input, yearOf(meta, first), rule, true)
  // The lead's first sentences by future (council G, `docs/decisions/spending-rule-council-u11-read.md` section G, items 2
  // and 3): the rough market's scope, that it is one history and never a forecast or a floor; or, on the steady market the
  // rule never acts on, that fact, before the explainer and above the equal totals it scopes (it was the check's last note,
  // read after them). Where the side's rough market is refused, the steady lead points at Probability alone.
  const opening =
    input.future === 'rough' ? [slots.rdRuleRoughLead(rule)] : steadyQuiet ? [slots.rdRuleSteadyNeverActs(input.self, rule, input.rows.rough !== null)] : []
  const lead = [...opening, explainer, slots.rdRuleBarDoesntShow(level, restartScope), ...(working !== null ? [working] : [])].join(' ')
  // The held sentences sit before the line-ends notes (the council's same-commit list).
  const checkNotes = [
    ...blanks.sentences,
    ...heldCut.sentences,
    ...heldRaise,
    ...(cutLine.note !== null ? [cutLine.note] : []),
    ...(raiseLine.note !== null ? [raiseLine.note] : []),
    ...blockedSentences,
  ]
  const spendNotes = [...(fired.length > 0 ? fired : steadyQuiet ? [] : [nothingFired]), ...essentialsSentence, ...heldSkip.sentences, ...steps]

  // ── The check chart ──
  const taken = (r: LedgerYearRow) => formatDeltaDollar(livingOf(r, 'livingTaken'))
  const entered = (r: LedgerYearRow) => formatDeltaDollar(livingOf(r, 'livingEntered'))
  // A held bar's point carries its year's held sentences after its reading.
  const heldOn = (y: number): string[] => [...(heldCut.byYear.has(y) ? [heldCut.byYear.get(y)!] : []), ...(raiseHeldYears.includes(y) ? heldRaise : [])]
  const bars: RuleYearPoint[] = tested.map((r) => ({
    year: yearOf(meta, r),
    value: ry(r).test!.x,
    point: [slots.rdRuleBarPoint(n(r), pctOfX(ry(r).test!.x), rule, taken(r), entered(r)), ...heldOn(yearOf(meta, r))].join(' '),
  }))
  const blankPoints: RuleYearPoint[] = [
    ...drawn.filter((r) => ry(r).test === undefined).map((r) => ({ year: yearOf(meta, r), value: 0, point: slots.rdRuleBlankPoint(n(r), blanks.byYear.get(yearOf(meta, r)) ?? '') })),
    // A slot for each year from the run-out on, so this chart's years stand under the spending chart's.
    ...(later?.taken ?? []).map((_, i) => ({ year: later!.from + i, value: 0, point: slots.rdRuleBlankPoint(nAt(later!.from + i), blanks.after ?? '') })),
  ]
  const checkMark = (kind: 'cut' | 'raise', bit: number, name: string): RuleMarkView => ({
    id: kind,
    name,
    points: tested.filter((r) => has(r, bit)).map((r) => ({ year: yearOf(meta, r), value: ry(r).test!.x + top * RULE_MARK_LIFT, point: slots.rdRuleMarkPoint(n(r), kind, markNext(kind, yearOf(meta, r))) })),
  })
  const lines = [cutLine.view, raiseLine.view].filter((l): l is RuleLineView => l !== null)
  const check: RuleCheckChart = {
    title: copy.rdRuleCheckTitle,
    bars,
    blanks: blankPoints,
    lines,
    marks: [checkMark('cut', RULE_EVENT.cut, copy.rdRuleCut), checkMark('raise', RULE_EVENT.raise, copy.rdRuleRaise)],
    ticks,
    top,
    description: [
      ...lines.map(lineWords),
      ...fired,
      ...ranOutLine,
      ...blanks.sentences,
      ...heldCut.sentences,
      ...heldRaise,
      ...blockedSentences,
      // On the steady market the rule never acts on, the lead says so, and the lead is the check group's description.
      ...(fired.length === 0 && !steadyQuiet ? [nothingFired] : []),
    ].join(' '),
  }

  // ── The spending chart: the marks sit over the year's higher figure, a second mark in one year over the first, clear of it ──
  const above = (r: LedgerYearRow) => Math.max(ry(r).livingTaken ?? 0, dashedIn(r))
  const spendMark = (kind: 'cut' | 'raise' | 'skip', bit: number, name: string): RuleMarkView => ({
    id: kind,
    name,
    points: living
      .filter((r) => has(r, bit))
      .map((r) => {
        // A skip stacks over a cut or a raise in the same year, a mark's height and a pixel above it ({@link RULE_MARK_STACK}).
        const stacked = kind === 'skip' && (has(r, RULE_EVENT.cut) || has(r, RULE_EVENT.raise))
        return { year: yearOf(meta, r), value: above(r) + spendTop * (RULE_MARK_LIFT + (stacked ? RULE_MARK_STACK : 0)), point: slots.rdRuleMarkPoint(n(r), kind, markNext(kind, yearOf(meta, r))) }
      }),
  })
  const enteredLine: RuleLineView = {
    id: 'entered',
    name: copy.rdRuleEntered,
    points: dashed.points,
    more: '',
  }
  const spend: RuleSpendChart = {
    title: copy.rdRuleTakenGuardrails,
    takenName: copy.rdRuleTakenGuardrails,
    // A year whose skipped raise was held back carries why after its spending (the skip shows on this chart).
    taken: [
      ...living.map((r) => {
        const y = yearOf(meta, r)
        return { year: y, value: ry(r).livingTaken!, point: [slots.rdRuleSpendPoint(n(r), rule, taken(r), formatDeltaDollar(dashedIn(r)), dashed.outOf(y)), ...(heldSkip.byYear.has(y) ? [heldSkip.byYear.get(y)!] : [])].join(' ') }
      }),
      ...laterPoints(shown, later, dashed, nAt, rule, inEachYearsDollars(meta)),
    ],
    lines: [enteredLine],
    marks: [spendMark('cut', RULE_EVENT.cut, copy.rdRuleCut), spendMark('raise', RULE_EVENT.raise, copy.rdRuleRaise), spendMark('skip', RULE_EVENT.skip, copy.rdRuleSkip), ...dashed.mark],
    ticks: spendTicks,
    top: spendTop,
    // The spending chart's notes, then its run-out line (council G's item 5: on the steady market the rule never acts on,
    // no nothing-fired sentence, as the notes print none).
    description: [...(fired.length > 0 ? fired : steadyQuiet ? [] : [nothingFired]), ...essentialsSentence, ...heldSkip.sentences, ...ranOutLine, ...steps].join(' '),
  }

  const { totals, asEntered } = keyFigures(input, shown, drawn, later, rule)
  const counts = slots.rdRuleCounts(
    yearsWith(meta, drawn, RULE_EVENT.cut).length,
    yearsWith(meta, drawn, RULE_EVENT.raise).length,
    g.skipInflationAfterLoss ? yearsWith(meta, drawn, RULE_EVENT.skip).length : null,
  )
  const stopLines = stopYearLines(input, yearOf(meta, first), rule)
  // On the steady market the rule never acts on, the counts go (the lead says it never acts, and every count is none) and
  // the equal totals and the two run-out lines fold where the lane's facts allow ({@link steadyFold}).
  const fold = steadyQuiet ? steadyFold(input, shown, drawn, later, short.at, rule) : { same: null, out: null }
  return {
    kind: 'guardrails',
    ...input.axis,
    check,
    spend,
    years: { from: yearOf(meta, first), through: later?.through ?? lastChecked },
    ...(short.band !== undefined ? { ranOut: short.band } : {}),
    lead,
    checkNotes,
    spendNotes,
    // Under the tally, a still-working plan's stop-year lines in the rough future (section B of U10's fix round 2). Last, the
    // pointer to the side's odds, which no other line gives: the leads point at Probability for what the rule costs, and
    // no line here says whether the plan lasts across many futures.
    metrics: [
      ...(fold.same !== null ? [fold.same] : totals),
      ...(steadyQuiet ? [] : [counts]),
      ...stopLines,
      ...(fold.out !== null ? [fold.out] : [short.line, ...(asEntered !== null ? [asEntered] : [])]),
      slots.rdRuleOddsPointer(input.self),
    ],
    notes: input.tail,
    updating: input.updating,
  }
}

// ── Floor and Ceiling ──────────────────────────────────────────────────────────────────────────────────────────────

/** Whether the run's line starts from savings a stock's fall today has already left ({@link SpendingRule}'s `lostTodayReal`): the
 *  what-if carries one and the rule starts in the plan's first year. */
const startsBeforeFall = (settings: SpendingRule, start: LedgerYearRow | undefined): boolean => settings.lostTodayReal !== undefined && start?.t === 0

/** Did Floor and Ceiling move this year's spending (its taken against its entered, on the cent grain the money prints on:
 *  `toCents`, U11's B10)? */
export const floorCeilingMoved = (r: LedgerYearRow): boolean =>
  ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined && toCents(ry(r).livingTaken! - ry(r).livingEntered!) !== 0

export function floorCeilingChart(input: RuleChartInput): FloorCeilingChartView | null {
  const settings = input.settings
  if (settings.style !== 'floor-and-ceiling') return null
  const { meta } = input.rows
  const shown = input.future === 'steady' ? input.rows.steady : input.rows.rough
  if (shown === null) return null
  const drawn = ruleDrawnRows(meta, shown)
  const first = drawn[0]
  const last = drawn.at(-1)
  if (first === undefined || last === undefined) return null
  const allDrawn = bothFutures(input.rows).flatMap((rows) => ruleDrawnRows(meta, rows))
  const { axisTitle, axisOffset } = input.axis
  const nAt = (year: number) => slots.rdRuleAt(axisTitle, year + axisOffset, year)
  const n = (r: LedgerYearRow) => nAt(yearOf(meta, r))
  const rule = styleName('floor-and-ceiling')
  const later = ruleLaterOf(input.rows, input.future)
  const maxSpend = Math.max(0, laterTop(input.rows), ...allDrawn.flatMap((r) => [ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0, ry(r).bounds?.upper ?? 0]))
  const ticks = dollarTicks(maxSpend * 1.05)
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  const dashed = enteredDrawnOf(input, living, later, nAt, ticks.at(-1)!.value)
  const dashedIn = (r: LedgerYearRow) => dashed.at(yearOf(meta, r))!
  // The limits stop with the rows: a limit is a share of what was entered, and no rule holds spending to it once the money
  // is gone.
  const bounded = drawn.filter((r) => ry(r).bounds !== undefined)
  const lowerName = slots.rdRuleLowerLimit(settingPct(1 - settings.lowerShare))
  const upperName = slots.rdRuleUpperLimit(settingPct(1 + settings.upperShare))
  const fmt = formatDeltaDollar
  const lines: RuleLineView[] = [
    { id: 'entered', name: copy.rdRuleEntered, points: dashed.points, more: '' },
    { id: 'lower', name: lowerName, points: bounded.map((r) => ({ year: yearOf(meta, r), value: ry(r).bounds!.lower })), more: '' },
    { id: 'upper', name: upperName, points: bounded.map((r) => ({ year: yearOf(meta, r), value: ry(r).bounds!.upper })), more: '' },
  ]
  // The years spending STOOD at the lower limit (U10's second read, B-W10): the bound flag, less any year the essentials
  // held spending above it (`heldAtEssentials`: `ruleDelta` took the cuttable dollars, so the year spent its essentials,
  // above the limit, and the kept sentence names it), with those rows' own dollars.
  const atLowerRows = drawn.filter((r) => has(r, RULE_EVENT.atLowerBound) && !has(r, RULE_EVENT.heldAtEssentials))
  const atLower = atLowerRows.map((r) => yearOf(meta, r))
  const atUpper = yearsWith(meta, drawn, RULE_EVENT.atUpperBound)
  const keptRows = drawn.filter((r) => has(r, RULE_EVENT.heldAtEssentials))
  const moved = living.some(floorCeilingMoved)
  // On a steady market the rule reads savings against the steady path itself (`openRuleYear`), so it moves no year for
  // any plan: said as that fact, never as relief (U10's B-H4), at the head of the lead (council G, section G, item 4); a
  // rough future that moved nothing keeps its own words among the notes.
  const fell = startsBeforeFall(settings, first)
  const steadyNever = !moved && !fell && input.future === 'steady'
  const kept = (() => {
    if (keptRows.length === 0) return []
    const d = essentialsDollars(keptRows)
    return [slots.rdRuleEssentialsKept(keptRows.map((r) => yearOf(meta, r)), essentialsWords(settings), d.low, d.high, input.medicalApart)]
  })()
  const steps = enteredSteps(input, shown, drawn, later, dashed, rule)
  // From the plan as entered's run-out on, the rule holds its multiplier and its bound (`openRuleYear`, `spendingRule.ts`;
  // architecture §7): said from the first drawn row carrying the record, "after" it so the view never works out the
  // engine's one-year offset (U11's B4, adv-charts [5]), and only where a drawn year follows it.
  const frozenRow = keptShareRow(drawn)
  const sentences = [
    ...(atLower.length > 0 ? [slots.rdRuleAtLimit('lower', atLower, essentialsDollars(atLowerRows), input.medicalApart)] : []),
    ...(atUpper.length > 0 ? [slots.rdRuleAtLimit('upper', atUpper)] : []),
    ...kept,
    ...(frozenRow !== undefined ? [slots.rdRuleFloorCeilingAfterRanOut(yearOf(meta, frozenRow), shown.at(-1)?.ranOut === true ? yearOf(meta, shown.at(-1)!) : null)] : []),
    ...(moved || steadyNever ? [] : [later !== null ? copy.rdFloorCeilingNothingMovedRanOut : copy.rdFloorCeilingNothingMoved]),
    ...steps,
  ]
  const short = ranOutOf(input, shown, drawn, false, rule)
  const spend: RuleSpendChart = {
    title: copy.rdRuleTakenFloorCeiling,
    takenName: copy.rdRuleTakenFloorCeiling,
    taken: [
      ...living.map((r) => {
        const b = ry(r).bounds
        const out = dashed.outOf(yearOf(meta, r))
        return {
          year: yearOf(meta, r),
          value: ry(r).livingTaken!,
          point:
            b !== undefined
              ? slots.rdRuleLimitPoint(n(r), fmt(ry(r).livingTaken!), fmt(dashedIn(r)), fmt(b.lower), fmt(b.upper), out)
              : slots.rdRuleSpendPoint(n(r), rule, fmt(ry(r).livingTaken!), fmt(dashedIn(r)), out),
        }
      }),
      ...laterPoints(shown, later, dashed, nAt, rule, inEachYearsDollars(meta)),
    ],
    lines,
    marks: dashed.mark,
    ticks,
    top: ticks.at(-1)!.value,
    // The main series first (U10's B-O2: the description opened on the dashed line and never named the area), then the
    // three lines, then the rule's run-out where it has one, then the year sentences.
    description: [`${copy.rdRuleTakenFloorCeiling}.`, ...lines.map(lineWords), ...(short.band === undefined ? [] : [short.line]), ...sentences].join(' '),
  }
  const { totals, asEntered } = keyFigures(input, shown, drawn, later, rule)
  const working = stillWorkingLead(input, yearOf(meta, first), rule, false)
  const stopLines = stopYearLines(input, yearOf(meta, first), rule)
  // The lead's first sentences by future, as Guardrails' (council G, section G, items 2 and 4).
  const opening = input.future === 'rough' ? [slots.rdRuleRoughLead(rule)] : steadyNever ? [slots.rdRuleFloorCeilingSteady(later !== null, input.rows.rough !== null)] : []
  return {
    kind: 'floor-ceiling',
    ...input.axis,
    lead: [...opening, copy.rdFloorCeilingLead, ...(fell ? [copy.rdRuleBeforeFall] : []), ...(working !== null ? [working] : [])].join(' '),
    working: working !== null,
    spend,
    years: { from: yearOf(meta, first), through: later?.through ?? yearOf(meta, last) },
    ...(short.band !== undefined ? { ranOut: short.band } : {}),
    // Last, the pointer to the side's odds, which no other line gives (the leads point at Probability for the rule's cost).
    metrics: [...totals, ...stopLines, short.line, ...(asEntered !== null ? [asEntered] : []), slots.rdRuleOddsPointer(input.self)],
    notes: [...sentences, ...input.tail],
    updating: input.updating,
  }
}
