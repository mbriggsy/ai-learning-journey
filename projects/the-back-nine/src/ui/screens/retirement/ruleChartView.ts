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
 * row's `events` bits and `noRailsCause`. No gate, age, rate or cause is worked out on the screen.
 *
 * "FIRED" is a `RULE_FIRED` bit on a present rule-track row, never `events === 0` (KTD6); a lane whose rule pass failed
 * returns no rows and the chart shows R16's unread words (`retirementDetailsView.ts`). Whether Floor and Ceiling moved a
 * year is `livingTaken` against `livingEntered` at a cent, never `events`.
 *
 * ONE SCALE PER SIDE ACROSS BOTH FUTURES (item 2): each chart's top is worked out once from both futures' rows, so a
 * change of future never moves the reference a bar is read against; the lines' data is both futures' records together,
 * so the lines hold still too (the menu's 250 ms morph moves only the bars, the area and the marks).
 *
 * ONE COMPOSER PER SENTENCE (item 9): each visible note is built once here, and the chart's spoken description and each
 * blank year's spoken sentence read the very same strings.
 */
import { RULE_EVENT, RULE_FIRED } from '@engine/spendingRule'
import { buildYTicks, niceLattice } from '@viz/bandData'
import type { GuardrailsSettings, LedgerRuleYear, LedgerYearRow, RuleNoRailsCause, SpendingRule } from '@shared/model'
import { copy, slots } from '../../copy'
import { styleName } from '../../spendingStyleName'
import { formatDeltaDollar, mmAxisFormatterFor } from '../../money'
import type { PartView, RuleYield } from '../../workbench/whatIfRun'
import type { TableMeta } from '../../workbench/tableRun'
import type { ComparisonAxis } from '../tax/taxRunsView'
import { agesIn, firstRetiredT, pctWords, yearOf } from './analysisRuns'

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
      readonly meta: TableMeta
      readonly updating: boolean
      readonly answerKey: string
    }

/** A side's rule as the Shell hands it over: the settings its lane runs (so the menu can offer the chart before any row
 *  lands) and its rows. */
export interface SideRule {
  readonly settings: SpendingRule
  readonly rows: RuleRows
}

/** The two futures' parts as one side's rows: an error or a wait in either holds the chart; two answers never mix; a
 *  failed rule pass in either is the unread state. */
export function ruleRowsOf(steady: PartView<RuleYield>, rough: PartView<RuleYield>, refiguring: boolean): RuleRows {
  if (steady.kind === 'error' || rough.kind === 'error') return { kind: 'error' }
  if (steady.kind === 'loading' || rough.kind === 'loading') return { kind: 'loading' }
  if (steady.answerKey !== rough.answerKey) return { kind: 'loading' }
  if (steady.value.kind === 'unread' || rough.value.kind === 'unread') return { kind: 'unread' }
  if (steady.value.kind !== 'rows') return { kind: 'error' }
  return {
    kind: 'ready',
    steady: steady.value.rows,
    rough: rough.value.kind === 'rows' ? rough.value.rows : null,
    meta: steady.value.meta,
    updating: steady.updating || rough.updating || refiguring,
    answerKey: steady.answerKey,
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
  /** The line's spoken description (its name and, where it ends early, the sentence that says so). */
  readonly description: string
}

/** One kind of mark (always present, empty where nothing of its kind happened in this future). */
export interface RuleMarkView {
  readonly id: 'cut' | 'raise' | 'skip'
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
  /** Years with no test: a blank slot, never a bar at 0, each with its own sentence. */
  readonly blanks: readonly RuleYearPoint[]
  readonly lines: readonly RuleLineView[]
  readonly marks: readonly RuleMarkView[]
  readonly ticks: readonly RuleTick[]
  /** The fixed top (raw `x`), one figure across both futures. */
  readonly top: number
  readonly description: string
}

/** A spending chart (Guardrails' right, or Floor and Ceiling's one): the living spending taken as an area, the spending as
 *  entered dashed, Floor and Ceiling's two limits, Guardrails' marks. */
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
  /** The drawn years, the first and the last (both charts share them). */
  readonly years: { readonly from: number; readonly through: number }
  readonly ranOut?: RuleRanOut
  /** The pair's one lead paragraph, across the panel above both charts: the explainer (it names the check it explains) and
   *  the warning that 100% is not on plan. The check's group takes it as its description. */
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
  readonly spend: RuleSpendChart
  readonly years: { readonly from: number; readonly through: number }
  readonly ranOut?: RuleRanOut
  readonly metrics: readonly string[]
  readonly notes: readonly string[]
  readonly updating: boolean
}

/** Where a mark sits above its year's top (a share of the chart's top), and the room the top keeps above every figure
 *  for two marks stacked (a cut and a skip in one year): the plot never clips a triangle (the ruling's "room for a
 *  triangle"; a planted `x` of 2.6 stays inside the frame). */
export const RULE_MARK_LIFT = 0.07
/** The spending chart's room above its highest figure, a share of its top (two marks stacked over it). */
export const RULE_TOP_ROOM = 0.8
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
}

// ── Reading the rows ───────────────────────────────────────────────────────────────────────────────────────────────

const ry = (r: LedgerYearRow): LedgerRuleYear => {
  if (r.ruleYear === undefined) throw new Error('ruleChartView: a row of the rule lane carries no ruleYear (KTD8)')
  return r.ruleYear
}
const has = (r: LedgerYearRow, bit: number): boolean => (ry(r).events & bit) !== 0

/** The rows a rule chart draws: from the run's first retired year, never the money-ran-out row (its band marks it). */
export function ruleDrawnRows(meta: TableMeta, rows: readonly LedgerYearRow[]): readonly LedgerYearRow[] {
  const from = firstRetiredT(meta)
  return rows.filter((r) => r.t >= from && !r.ranOut)
}

/** The years a line is open, both futures' records together (the age reading is the same in both: the futures share
 *  their lifespans), each with the row's own line value. */
export function openLineYears(meta: TableMeta, futures: readonly (readonly LedgerYearRow[])[], line: 'cut' | 'raise'): { readonly year: number; readonly value: number }[] {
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

/** The essentials' words by the plan's frame: a budget's essential lines, or the hold figure (`probabilityView.ts`' own). */
const essentialsWords = (s: SpendingRule): string => ('holdFigureReal' in s && s.holdFigureReal !== undefined ? copy.probabilityRuleEssentialsHold : copy.probabilityRuleEssentialsBudget)

/** The years whose drawn rows carry a bit. */
const yearsWith = (meta: TableMeta, rows: readonly LedgerYearRow[], bit: number): number[] => rows.filter((r) => has(r, bit)).map((r) => yearOf(meta, r))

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

/** The ran-out band and its metric for the shown future (the band only where the year falls in the drawn range). */
function ranOutOf(input: RuleChartInput, shown: readonly LedgerYearRow[], drawn: readonly LedgerYearRow[], pair: boolean): { readonly band?: RuleRanOut; readonly line: string } {
  const steady = input.future === 'steady'
  const last = shown.at(-1)
  if (last === undefined || !last.ranOut) return { line: slots.rdShortNone(steady) }
  const year = yearOf(input.rows.meta, last)
  if (drawn.length === 0 || last.t < firstRetiredT(input.rows.meta)) return { line: slots.analysisRanOut([{ name: input.self, year }], steady, null) }
  const ages = agesIn(input.rows.meta, last)
  return { band: { year, label: copy.rdRanOutBand }, line: pair ? slots.rdRuleRanOut(year, ages, steady) : slots.rdShortRanOut(year, ages, steady) }
}

/** The key figure (both rules): the rule rows' own two sums over the drawn years that carry both. */
function totalLine(input: RuleChartInput, drawn: readonly LedgerYearRow[], rule: string): string | null {
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  if (living.length === 0) return null
  const taken = living.reduce((s, r) => s + ry(r).livingTaken!, 0)
  const entered = living.reduce((s, r) => s + ry(r).livingEntered!, 0)
  return slots.rdRuleTotal(rule, formatDeltaDollar(taken), yearOf(input.rows.meta, living[0]!), yearOf(input.rows.meta, living.at(-1)!), formatDeltaDollar(entered))
}

// ── Guardrails ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** Which visible sentence covers each blank year (the check's blank slots speak it), and every year none covers. */
interface BlankWords {
  readonly sentences: readonly string[]
  readonly byYear: ReadonlyMap<number, string>
  readonly unworded: readonly number[]
}

function blankWords(meta: TableMeta, drawn: readonly LedgerYearRow[]): BlankWords {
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
  for (const r of blanks.filter((x) => has(x, RULE_EVENT.reset))) {
    const s = slots.rdRuleRestart(yearOf(meta, r), drawn.some((x) => x.t > r.t && ry(x).test !== undefined))
    sentences.push(s)
    byYear.set(yearOf(meta, r), s)
  }
  // A year with no rails, by its own cause, each cause one sentence over its years.
  const causes: RuleNoRailsCause[] = ['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-reading']
  for (const cause of causes) {
    const rows = blanks.filter((r) => has(r, RULE_EVENT.noRails) && ry(r).noRailsCause === cause)
    if (rows.length === 0) continue
    const s = slots.rdRuleNoRails(cause, rows.map((r) => yearOf(meta, r)))
    sentences.push(s)
    for (const r of rows) byYear.set(yearOf(meta, r), s)
  }
  const unworded = blanks.map((r) => yearOf(meta, r)).filter((y) => !byYear.has(y))
  return { sentences, byYear, unworded }
}

/** The completeness law (the brief's last word rule): every drawn tested year whose bar is past a DRAWN line carries a
 *  sentence (a cut or raise mark, a held-back flag, the essentials flag, or the blocked record), and every blank year
 *  carries one. Returns each year that has neither, by what it is. Exported for the test over the four rule seeds; the
 *  chart draws whatever it returns, so an empty list is what the test pins. */
export function ruleCompletenessGaps(meta: TableMeta, shown: readonly LedgerYearRow[], futures: readonly (readonly LedgerYearRow[])[]): string[] {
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

/** The fired sentences, in the order cut, raise, skip; the first names the rule. */
function firedSentences(meta: TableMeta, drawn: readonly LedgerYearRow[]): string[] {
  const out: string[] = []
  for (const [kind, bit] of [
    ['cut', RULE_EVENT.cut],
    ['raise', RULE_EVENT.raise],
    ['skip', RULE_EVENT.skip],
  ] as const) {
    const years = yearsWith(meta, drawn, bit)
    if (years.length > 0) out.push(slots.rdRuleFired(kind, out.length === 0, years))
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
  const n = (r: LedgerYearRow) => slots.rdRuleAt(axisTitle, yearOf(meta, r) + axisOffset, yearOf(meta, r))
  const rule = styleName('guardrails')

  // ── The check's top, once across both futures: over 200%, the side's highest x and each mark's room ──
  const xs = allDrawn.flatMap((r) => (ry(r).test !== undefined && Number.isFinite(ry(r).test!.x) ? [ry(r)] : []))
  const ticks = checkAxis(Math.max(0, ...xs.map((y) => y.test!.x)), xs.filter((y) => (y.events & (RULE_EVENT.cut | RULE_EVENT.raise)) !== 0).map((y) => y.test!.x))
  const top = ticks.at(-1)!.value
  // ── The spending's top, the same way, over both futures' taken and entered ──
  const maxSpend = Math.max(0, ...allDrawn.flatMap((r) => [ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0]))
  const spendTicks = dollarTicks(maxSpend / RULE_TOP_ROOM)
  const spendTop = spendTicks.at(-1)!.value

  // ── The lines, both futures' records together, cut at the shown future's last drawn year ──
  const lastYear = yearOf(meta, last)
  const lineOf = (line: 'cut' | 'raise'): { view: RuleLineView | null; note: string | null } => {
    const pts = openLineYears(meta, futures, line).filter((p) => p.year <= lastYear)
    const age = line === 'cut' ? g.cutBeforeAge : g.raiseBeforeAge
    const anyTest = drawn.some((r) => ry(r).test !== undefined)
    if (pts.length === 0) return { view: null, note: anyTest ? slots.rdRuleLineNone(line, age) : null }
    const pct = pctOfX(pts[0]!.value)
    const name = line === 'cut' ? slots.rdRuleCutLine(pct) : slots.rdRuleRaiseLine(pct)
    const ends = pts.at(-1)!.year < lastYear ? slots.rdRuleLineEnds(line, pts.at(-1)!.year, age) : null
    return { view: { id: line, name, points: pts, description: [`${name}.`, ...(ends !== null ? [ends] : [])].join(' ') }, note: ends }
  }
  const cutLine = lineOf('cut')
  const raiseLine = lineOf('raise')

  // ── The sentences, each built once ──
  const fired = firedSentences(meta, drawn)
  const tested = drawn.filter((r) => ry(r).test !== undefined)
  const firstTested = tested[0]
  const calculated = g.startingRate === 'calculated'
  const steadyQuiet = input.future === 'steady' && calculated && fired.length === 0 && tested.length > 0 && tested.every((r) => pctOfX(ry(r).test!.x) === '100')
  const typed =
    !calculated && firstTested !== undefined
      ? slots.rdRuleTypedStart(pctWords(g.startingRate as number), yearOf(meta, firstTested), input.self, pctWords(ry(firstTested).watchedRate), pctOfX(ry(firstTested).test!.x))
      : null
  const explainer = [copy.rdRuleExplainerLead, typed ?? copy.rdRuleExplainerMatch, copy.rdRuleExplainerHigher].join(' ')
  const blanks = blankWords(meta, drawn)
  const held = (kind: 'cut' | 'raise' | 'skip', bit: number): string[] => {
    const years = yearsWith(meta, drawn, bit)
    return years.length > 0 ? [slots.rdRuleHeld(kind, years)] : []
  }
  // A raise the level line alone stopped, grouped by the level line's printed percent (it moves at a first death).
  const blocked = tested.filter((r) => ry(r).test!.raiseBlockedByLevel)
  const blockedGroups = new Map<string, LedgerYearRow[]>()
  for (const r of blocked) {
    const level = pctWords(ry(r).test!.levelLine)
    blockedGroups.set(level, [...(blockedGroups.get(level) ?? []), r])
  }
  const blockedSentences = [...blockedGroups.entries()].map(([level, rows]) =>
    slots.rdRuleBlocked(
      rows.map((r) => ({ year: yearOf(meta, r), pct: pctWords(ry(r).watchedRate), value: ry(r).watchedRate })),
      level,
    ),
  )
  const essentials = yearsWith(meta, drawn, RULE_EVENT.heldAtEssentials)
  const essentialsSentence = essentials.length > 0 ? [slots.rdRuleAtEssentials(essentials, essentialsWords(settings))] : []

  const lead = `${explainer} ${copy.rdRuleNotOnPlan}`
  const checkNotes = [
    ...(steadyQuiet ? [slots.rdRuleSteadyNeverActs(input.self)] : []),
    ...blanks.sentences,
    ...(cutLine.note !== null ? [cutLine.note] : []),
    ...(raiseLine.note !== null ? [raiseLine.note] : []),
    ...held('cut', RULE_EVENT.cutWithheld),
    ...held('raise', RULE_EVENT.raiseWithheld),
    ...blockedSentences,
  ]
  const spendNotes = [...(fired.length > 0 ? fired : steadyQuiet ? [] : [copy.rdRuleNothingFired]), ...essentialsSentence, ...held('skip', RULE_EVENT.skipWithheld)]

  // ── The check chart ──
  const taken = (r: LedgerYearRow) => formatDeltaDollar(ry(r).livingTaken ?? 0)
  const entered = (r: LedgerYearRow) => formatDeltaDollar(ry(r).livingEntered ?? 0)
  const bars: RuleYearPoint[] = tested.map((r) => ({
    year: yearOf(meta, r),
    value: ry(r).test!.x,
    point: slots.rdRuleBarPoint(n(r), pctOfX(ry(r).test!.x), rule, taken(r), entered(r)),
  }))
  const blankPoints: RuleYearPoint[] = drawn
    .filter((r) => ry(r).test === undefined)
    .map((r) => ({ year: yearOf(meta, r), value: 0, point: slots.rdRuleBlankPoint(n(r), blanks.byYear.get(yearOf(meta, r)) ?? '') }))
  const checkMark = (kind: 'cut' | 'raise', bit: number, name: string): RuleMarkView => ({
    id: kind,
    name,
    points: tested.filter((r) => has(r, bit)).map((r) => ({ year: yearOf(meta, r), value: ry(r).test!.x + top * RULE_MARK_LIFT, point: slots.rdRuleMarkPoint(n(r), kind) })),
  })
  const lines = [cutLine.view, raiseLine.view].filter((l): l is RuleLineView => l !== null)
  const lineWords = lines.map((l) => l.description)
  const check: RuleCheckChart = {
    title: copy.rdRuleCheckTitle,
    bars,
    blanks: blankPoints,
    lines,
    marks: [checkMark('cut', RULE_EVENT.cut, copy.rdRuleCut), checkMark('raise', RULE_EVENT.raise, copy.rdRuleRaise)],
    ticks,
    top,
    description: [...lineWords, ...fired, ...blanks.sentences, ...held('cut', RULE_EVENT.cutWithheld), ...held('raise', RULE_EVENT.raiseWithheld), ...blockedSentences, ...(steadyQuiet ? [slots.rdRuleSteadyNeverActs(input.self)] : fired.length === 0 ? [copy.rdRuleNothingFired] : [])].join(' '),
  }

  // ── The spending chart: the marks sit over the year's higher figure, a second mark in one year over the first ──
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  const above = (r: LedgerYearRow) => Math.max(ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0)
  const spendMark = (kind: 'cut' | 'raise' | 'skip', bit: number, name: string): RuleMarkView => ({
    id: kind,
    name,
    points: living
      .filter((r) => has(r, bit))
      .map((r) => {
        // A skip stacks over a cut or a raise in the same year.
        const stack = kind === 'skip' && (has(r, RULE_EVENT.cut) || has(r, RULE_EVENT.raise)) ? 2 : 1
        return { year: yearOf(meta, r), value: above(r) + spendTop * RULE_MARK_LIFT * stack, point: slots.rdRuleMarkPoint(n(r), kind) }
      }),
  })
  const enteredLine: RuleLineView = {
    id: 'entered',
    name: copy.rdRuleEntered,
    points: living.map((r) => ({ year: yearOf(meta, r), value: ry(r).livingEntered! })),
    description: `${copy.rdRuleEntered}.`,
  }
  const spend: RuleSpendChart = {
    title: copy.rdRuleTakenGuardrails,
    takenName: copy.rdRuleTakenGuardrails,
    taken: living.map((r) => ({ year: yearOf(meta, r), value: ry(r).livingTaken!, point: slots.rdRuleSpendPoint(n(r), rule, taken(r), entered(r)) })),
    lines: [enteredLine],
    marks: [spendMark('cut', RULE_EVENT.cut, copy.rdRuleCut), spendMark('raise', RULE_EVENT.raise, copy.rdRuleRaise), spendMark('skip', RULE_EVENT.skip, copy.rdRuleSkip)],
    ticks: spendTicks,
    top: spendTop,
    description: [...(fired.length > 0 ? fired : [copy.rdRuleNothingFired]), ...essentialsSentence, ...held('skip', RULE_EVENT.skipWithheld)].join(' '),
  }

  const short = ranOutOf(input, shown, drawn, true)
  const total = totalLine(input, drawn, rule)
  const counts = slots.rdRuleCounts(
    yearsWith(meta, drawn, RULE_EVENT.cut).length,
    yearsWith(meta, drawn, RULE_EVENT.raise).length,
    yearsWith(meta, drawn, RULE_EVENT.skip).length,
  )
  return {
    kind: 'guardrails',
    ...input.axis,
    check,
    spend,
    years: { from: yearOf(meta, first), through: lastYear },
    ...(short.band !== undefined ? { ranOut: short.band } : {}),
    lead,
    checkNotes,
    spendNotes,
    metrics: [...(total !== null ? [total] : []), counts, short.line],
    notes: input.tail,
    updating: input.updating,
  }
}

/** Does a future of this side fire the rule at all (a `RULE_FIRED` bit on a present drawn row)? Never `events === 0`. */
export function ruleFired(meta: TableMeta, rows: readonly LedgerYearRow[]): boolean {
  return ruleDrawnRows(meta, rows).some((r) => (ry(r).events & RULE_FIRED) !== 0)
}

// ── Floor and Ceiling ──────────────────────────────────────────────────────────────────────────────────────────────

/** A cent, the tolerance whether Floor and Ceiling moved a year (`LedgerRuleYear.events`' own doc). */
const CENT = 0.01

/** Did Floor and Ceiling move this year's spending (its taken against its entered, at a cent)? */
export const floorCeilingMoved = (r: LedgerYearRow): boolean =>
  ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined && Math.abs(ry(r).livingTaken! - ry(r).livingEntered!) >= CENT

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
  const n = (r: LedgerYearRow) => slots.rdRuleAt(axisTitle, yearOf(meta, r) + axisOffset, yearOf(meta, r))
  const rule = styleName('floor-and-ceiling')
  const maxSpend = Math.max(0, ...allDrawn.flatMap((r) => [ry(r).livingTaken ?? 0, ry(r).livingEntered ?? 0, ry(r).bounds?.upper ?? 0]))
  const ticks = dollarTicks(maxSpend * 1.05)
  const living = drawn.filter((r) => ry(r).livingTaken !== undefined && ry(r).livingEntered !== undefined)
  const bounded = drawn.filter((r) => ry(r).bounds !== undefined)
  const lowerName = slots.rdRuleLowerLimit(String(Math.round((1 - settings.lowerShare) * 100)), input.self)
  const upperName = slots.rdRuleUpperLimit(String(Math.round((1 + settings.upperShare) * 100)), input.self)
  const fmt = formatDeltaDollar
  const lines: RuleLineView[] = [
    { id: 'entered', name: copy.rdRuleEntered, points: living.map((r) => ({ year: yearOf(meta, r), value: ry(r).livingEntered! })), description: `${copy.rdRuleEntered}.` },
    { id: 'lower', name: lowerName, points: bounded.map((r) => ({ year: yearOf(meta, r), value: ry(r).bounds!.lower })), description: `${lowerName}.` },
    { id: 'upper', name: upperName, points: bounded.map((r) => ({ year: yearOf(meta, r), value: ry(r).bounds!.upper })), description: `${upperName}.` },
  ]
  const atLower = yearsWith(meta, drawn, RULE_EVENT.atLowerBound)
  const atUpper = yearsWith(meta, drawn, RULE_EVENT.atUpperBound)
  const kept = yearsWith(meta, drawn, RULE_EVENT.heldAtEssentials)
  const moved = living.some(floorCeilingMoved)
  const sentences = [
    ...(atLower.length > 0 ? [slots.rdRuleAtLimit('lower', atLower)] : []),
    ...(atUpper.length > 0 ? [slots.rdRuleAtLimit('upper', atUpper)] : []),
    ...(kept.length > 0 ? [slots.rdRuleEssentialsKept(kept, essentialsWords(settings))] : []),
    ...(moved ? [] : [copy.rdFloorCeilingNothingMoved]),
  ]
  const spend: RuleSpendChart = {
    title: copy.rdRuleTakenFloorCeiling,
    takenName: copy.rdRuleTakenFloorCeiling,
    taken: living.map((r) => {
      const b = ry(r).bounds
      return {
        year: yearOf(meta, r),
        value: ry(r).livingTaken!,
        point:
          b !== undefined
            ? slots.rdRuleLimitPoint(n(r), fmt(ry(r).livingTaken!), fmt(ry(r).livingEntered!), fmt(b.lower), fmt(b.upper))
            : slots.rdRuleSpendPoint(n(r), rule, fmt(ry(r).livingTaken!), fmt(ry(r).livingEntered!)),
      }
    }),
    lines,
    marks: [],
    ticks,
    top: ticks.at(-1)!.value,
    description: [...lines.map((l) => l.description), ...sentences].join(' '),
  }
  const short = ranOutOf(input, shown, drawn, false)
  const total = totalLine(input, drawn, rule)
  return {
    kind: 'floor-ceiling',
    ...input.axis,
    spend,
    years: { from: yearOf(meta, first), through: yearOf(meta, last) },
    ...(short.band !== undefined ? { ranOut: short.band } : {}),
    metrics: [...(total !== null ? [total] : []), short.line],
    notes: [...sentences, ...input.tail],
    updating: input.updating,
  }
}
