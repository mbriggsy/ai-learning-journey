/**
 * src/ui/screens/retirement/analysisRuns.ts: what Analysis's Comparisons, Savings and Retirement Details tabs share
 * (plan docs/plans/6-rightcapital-ui-plan.md, RC17). PURE: the shell hands each tab's composer the rows it already runs
 * (your plan's steady and rough lanes, the what-if slots: no new engine call path), and this file turns them into ready
 * sides, years, ages and windows.
 *
 * THE TWO SIDES are Probability's: the alternative on the left (the what-if, a kept what-if or Recommended; green and
 * solid) and the plan it is compared against on the right (your plan unless its picker says otherwise; blue with the
 * second cue). With no what-if open beside your plan the alternative is absent: the tabs show your plan alone and say so,
 * never a second line copied from the first.
 *
 * A LEDGER ROW IS THE END OF A SIM-YEAR (insight 134; `LedgerLoopRow`): row t is calendar year `startCalendarYear + t`,
 * its flows happened during the year, `start` is the year's opening and `end` its close. The money-ran-out row
 * (`ranOut`) records what the year ASKED for, forfeits its deposits, closes at zero and does not reconcile: no figure
 * here counts its flows as paid, and the rows (and every axis) end there, which the tabs say.
 *
 * THE FIRST RETIRED YEAR is the run's own first year with nobody working (`firstRetiredYear`, which a what-if's stop-year lever moves), or
 * row one on the all-retired route. "What a side holds as retirement begins" is that row's OPENING (`start`): what the
 * household retires with, before the year's first withdrawal.
 *
 * WINDOWS (insight 175): two runs can end in different years (a run whose money runs out stops there). Each figure picks
 * its years here and its sentence names them; nothing sums each run to its own end.
 */
import { marketCaption } from '../../workbench/marketWords'
import { ledgerLaterYears, ledgerRowEndTotal, ledgerRowOpeningSavings, ledgerRowWatchedDollars } from '@engine/sequencing'
import type { BandFanYear, LedgerAfterRunOut, LedgerYearRow } from '@shared/model'
import { answerOnEssentials, enteredStopWords, firstRetiredYear, lastStopYear, stopTimesOf, stopsAlike, type TableMeta } from '../../workbench/tableRun'
import { formatDeltaDollar } from '../../money'
import { inEachYearsDollars, inTodaysDollars, levelAt, raisedByYear, raisedReady, raisedRun } from '../../futureDollars'
import { copy, slots, type EnteredStopPlace, type PlanRunsTo, type RoughStopWords, type SpendPair } from '../../copy'
import { styleName } from '../../spendingStyleName'
import { marketFor } from '@intake/ownRates'
import type { TimeAxis } from '../../displaySettings'
import type { RunRows } from './cashFlowsView'
import type { StyleOnlyPair } from './probabilityView'
import type { EnteredLater, RuleRows, SideRule } from './ruleChartView'
import type { MarketView } from '../../workbench/markets'
import type { EnteredWhy } from '../../workbench/whatIfRun'

export type AnalysisFuture = MarketView
export type SideId = 'alternative' | 'compared'

/** One side as the shell hands it over: its names and its rows in the future shown. */
export interface RunSide {
  readonly id: SideId
  /** As its picker shows it; opens a sentence. */
  readonly title: string
  /** Inside a sentence: a built-in name in lower case, a kept what-if's as typed. */
  readonly mid: string
  readonly rows: RunRows
  /** These rows are your plan's own lane (`analysisSides`). Retirement Details points at Cash Flows' "Your plan beside
   *  the what-if" only where the compared side is your plan and the alternative is not (round 2, R2F2). */
  readonly plan?: boolean
  /** The side's spending rule (map gap 9's U8): the settings its rule lane runs and that lane's rows, present only where
   *  the side's run carries a rule. Retirement Details offers the rule's chart from it; no other tab reads it. */
  readonly rule?: SideRule
  /** The rule this side's bundle holds (gap 9's U9, D5: its copy's style, whether or not its run carries the rule; never
   *  `rule`, which is absent for an unbuilt style and every still-working what-if), with whether the side is Recommended.
   *  Absent where the side's copy keeps pace with inflation. */
  readonly holds?: SideHolds
}

/** What a side's bundle holds (gap 9's U9): the rule's name, and whether the side is the solver's Recommended pick. */
export interface SideHolds {
  readonly rule: string
  readonly recommended: boolean
}

export interface ReadySide {
  readonly id: SideId
  readonly title: string
  readonly mid: string
  readonly rows: readonly LedgerYearRow[]
  /** {@link RunRows}' years from the run-out on, or null where the money lasts. */
  readonly after: LedgerAfterRunOut | null
  readonly meta: TableMeta
  readonly updating: boolean
  /** The answer these rows were run for (`answerKey`, `tableRun.ts`): a figure read beside them from another surface of
   *  an answer (your plan's fan) is read only where it is this answer's. */
  readonly answerKey: string
  readonly plan?: boolean
  readonly rule?: SideRule
  readonly holds?: SideHolds
}

/** Your plan's many-futures fan, keyed to the answer it rode (the spine's `bandFan`, or the date route's crowned band,
 *  the run `buildTableBase` builds the table at: the band's own offset and track). Read beside your plan's own steady
 *  rows only where the keys match and the two stop work in one year, so a fan never meets rows from another answer, nor
 *  the rows of your plan's side of a pair drawn at the headline year (`TableMeta.atHeadline`). */
export interface PlanFan {
  readonly answerKey: string
  /** The calendar year the fan's run stops work in, on the date route: the band's own; absent on the spine. */
  readonly stopYear?: number
  readonly byYear: readonly BandFanYear[]
  /** The same run's per-future run-out years (`distribution.depletionYears`), on the all-retired route only: the date
   *  route's crowned band carries none. Comparisons' low line is followed by the whole plan's run-out share where any future runs out. */
  readonly depletionYears?: readonly number[]
  /** How many of the same run's futures run out with your plan's spending style, on the all-retired route where the style
   *  was read (`hostReadingFor`'s facts): that share then stands beside the one without it. */
  readonly styled?: { readonly rule: string; readonly runOuts: number; readonly futures: number }
}

/** Everything a tab's composer reads. */
export interface AnalysisInput {
  readonly future: AnalysisFuture
  /** The right side: your plan unless its picker says otherwise. Always present. */
  readonly compared: RunSide
  /** The left side, or null: no what-if open beside your plan. */
  readonly alternative: RunSide | null
  readonly timeAxis: TimeAxis
  /** The page's one state clause (`composeVerdictStateNote`), on every chart's notes (plan 4.0's disclosure map). */
  readonly stateClause: string | null
  /** The rough window's years (`RoughYears`): each chart's rough caption is composed from them over the sides shown
   *  (`roughCaption`), since where history's years land depends on each side's own stop year. */
  readonly roughYears: RoughYears
  /** A read-only tab: no door that writes (plan 4.0). */
  readonly readOnly: boolean
  /** Your plan's fan (`PlanFan`), or null where its answer carried none (the no-date route, a run with no positive
   *  year). Comparisons' assets chart reads it for the steady path's middle line (`steadyBesideMiddle`). */
  readonly planFan: PlanFan | null
  /** KTD16 (gap 9's U7): the two sides differ only in their spending style, by Probability's own pair test
   *  (`ProbabilityView.styleOnly`, never a second definition), with where the rule is read there; null on every other
   *  pair and with one side. No table lane carries a rule, so such a pair is one run drawn twice: where a comparison
   *  would print that the sides hold, pay or spend about the same, `styleOnlyLine` stands in its place. */
  readonly styleOnly: StyleOnlyPair | null
  /** Gap 9's U9 (D5): the two sides differ in their spending style AND another lever (`ProbabilityView.styleAndOther`,
   *  the same pair tokens). Optional: false where absent. */
  readonly styleAndOther?: boolean
  /** Still working (the date route): your plan's rule chart opens on the year it starts in. Optional: false where absent. */
  readonly working?: boolean
  /** Why your plan's answer stays as entered with its style (`whatIfRun.ts`' `enteredWhyOf`, the headline reading's own
   *  reason), null on every other reading: your plan's rule chart lead says it. Required: a lead without it would have to
   *  guess. */
  readonly enteredWhy: EnteredWhy | null
  /** The rings on Probability read each side's own style (`whatIfRun.ts`' `ringsReadStyles`), so a line here may send a
   *  side's reading with its style to its ring: false only where your plan's only date is the essentials' own, where
   *  every ring is read on the essentials without a style (S20). */
  readonly ringsReadStyle: boolean
  /** The spending style your plan holds, by name, whether or not your plan is a side shown. Optional: absent with none. */
  readonly planRule?: string
  /** A side shown is Recommended and its saved record ranked on "Leave more behind" (U10's second read, D-H4): the
   *  savings charts say their figures count pre-tax money before the heirs' tax. Optional: false where absent. */
  readonly recommendedHeirs?: boolean
}

// ── Future dollars (`futureDollars.ts`) ──────────────────────────────────────────────────────────────────────────────

/** A side's rule rows with each year in its own dollars: both futures' rows and the three lists by calendar year, on a marked
 *  copy of the lane's facts, with the rows in today's dollars beside them (`today`). `enteredSavingsLeft` is a figure for the
 *  words, which are in today's dollars, so it stays. */
function raisedRule(rows: RuleRows, fixedIncome: boolean): RuleRows {
  if (rows.kind !== 'ready' || rows.today !== undefined) return rows
  const { meta } = rows
  const run = (of: readonly LedgerYearRow[]) => raisedRun({ rows: of, after: null, meta }, fixedIncome)
  const steady = run(rows.steady)
  const list = (l: EnteredLater | undefined): EnteredLater | undefined => (l === undefined ? undefined : raisedByYear(l, meta))
  const both = (l: { readonly steady: EnteredLater | undefined; readonly rough: EnteredLater | undefined }) => ({ steady: list(l.steady), rough: list(l.rough) })
  return {
    ...rows,
    steady: steady.rows,
    rough: rows.rough === null ? null : run(rows.rough).rows,
    meta: steady.meta,
    ...(rows.enteredLivingFromRuleRunOut !== undefined ? { enteredLivingFromRuleRunOut: both(rows.enteredLivingFromRuleRunOut) } : {}),
    ...(rows.ruleLivingFromRunOut !== undefined ? { ruleLivingFromRunOut: both(rows.ruleLivingFromRunOut) } : {}),
    ...(rows.enteredLivingPaid !== undefined ? { enteredLivingPaid: both(rows.enteredLivingPaid) } : {}),
    today: rows,
  }
}

const eachSide = (input: AnalysisInput, f: (s: RunSide) => RunSide): AnalysisInput => ({
  ...input,
  compared: f(input.compared),
  alternative: input.alternative === null ? null : f(input.alternative),
})

/** Both sides with each year in its own dollars, for Savings and Retirement Details alone: Comparisons takes the input as it
 *  was. `fixedIncome`: `hasFixedIncome` of the plan. */
export const raisedAnalysis = (input: AnalysisInput, fixedIncome: boolean): AnalysisInput =>
  eachSide(input, (s) => ({
    ...s,
    rows: raisedReady(s.rows, fixedIncome),
    ...(s.rule !== undefined ? { rule: { ...s.rule, rows: raisedRule(s.rule.rows, fixedIncome) } } : {}),
  }))

/** The input {@link raisedAnalysis} was handed: every sentence, share, total and picked year is read off it. */
export const todaysAnalysis = <T extends AnalysisInput>(input: T): T => ({
  ...input,
  ...eachSide(input, (s) => ({
    ...s,
    rows: s.rows.kind === 'ready' ? inTodaysDollars(s.rows) : s.rows,
    ...(s.rule !== undefined ? { rule: { ...s.rule, rows: (s.rule.rows.kind === 'ready' ? s.rule.rows.today : undefined) ?? s.rule.rows } } : {}),
  })),
})

/** Whether a side came through {@link raisedAnalysis}. */
export const isRaisedAnalysis = (input: Pick<AnalysisInput, 'compared' | 'alternative'>): boolean =>
  [input.compared, input.alternative].some((s) => s !== null && s.rows.kind === 'ready' && inEachYearsDollars(s.rows.meta))

/** One side's ready facts, as handed over. */
export function sideMeta(input: Pick<AnalysisInput, 'compared' | 'alternative'>, id: string | undefined): TableMeta | undefined {
  const side = input.alternative !== null && input.alternative.id === id ? input.alternative : input.compared
  return side.rows.kind === 'ready' ? side.rows.meta : undefined
}

/** Whether any sentence quotes a dollar figure ("$0" is one in any year's dollars). */
export const holdsDollars = (words: readonly string[]): boolean => words.some((w) => /\$[1-9]/.test(w))

/** Today's series, each with the points drawn in future dollars: which series there are never differs with the dollars. */
export const seriesFrom = <S extends { readonly id: string }>(today: readonly S[], raised: readonly S[]): readonly S[] => today.map((s) => raised.find((r) => r.id === s.id) ?? s)

/** KTD16's line for a comparison that came out even on a style-only pair, else null (the comparison's own sentence
 *  stands: a real difference is never hidden). Its sides are named the way the sentence it replaces names them. `why`:
 *  the reason nothing differs on this chart (the charts draw both without a rule, on the one run's own track, unless the
 *  caller's chart draws a day the rule could not have moved: `slots.analysisStyleOnly`). */
export function styleOnlyLine(
  input: Pick<AnalysisInput, 'styleOnly'>,
  alt: ReadySide | undefined,
  cmp: ReadySide,
  even: boolean,
  why: NonNullable<Parameters<typeof slots.analysisStyleOnly>[3]> = { kind: 'charts', track: cmp.meta.track },
): string | null {
  return input.styleOnly === null || alt === undefined || !even ? null : slots.analysisStyleOnly(alt.title, cmp.mid, input.styleOnly, why)
}

export type SidesGate =
  | { readonly kind: 'words'; readonly words: string }
  | { readonly kind: 'ready'; readonly sides: readonly ReadySide[]; readonly updating: boolean }

/** The sides shown, alternative first: the first side's withheld words, else an error, else "working out" until every
 *  side's rows are ready, and two sides only once both stand on one answer (Cash Flows' paired rule). */
export function gateSides(input: Pick<AnalysisInput, 'compared' | 'alternative'>): SidesGate {
  const all = input.alternative === null ? [input.compared] : [input.alternative, input.compared]
  for (const s of all) if (s.rows.kind === 'withheld') return { kind: 'words', words: s.rows.words }
  if (all.some((s) => s.rows.kind === 'error')) return { kind: 'words', words: copy.analysisRunsError }
  const ready: ReadySide[] = []
  for (const s of all) {
    if (s.rows.kind !== 'ready') return { kind: 'words', words: copy.analysisRunsWaiting }
    ready.push({
      id: s.id,
      title: s.title,
      mid: s.mid,
      rows: s.rows.rows,
      after: s.rows.after,
      meta: s.rows.meta,
      updating: s.rows.updating,
      answerKey: s.rows.answerKey,
      ...(s.plan === true ? { plan: true } : {}),
      ...(s.rule !== undefined ? { rule: s.rule } : {}),
      ...(s.holds !== undefined ? { holds: s.holds } : {}),
    })
  }
  const keys = new Set(all.map((s) => (s.rows.kind === 'ready' ? s.rows.answerKey : '')))
  if (keys.size > 1) return { kind: 'words', words: copy.analysisRunsWaiting }
  return { kind: 'ready', sides: ready, updating: ready.some((s) => s.updating) }
}

export const yearOf = (meta: TableMeta, r: LedgerYearRow): number => meta.startCalendarYear + r.t

/** The living people's ages in a row ("ages 62 and 60"). One person left in a couple's plan is named, whoever it is
 *  ("Sam’s age 91", "Alex’s age 92"). A survivor's bare age was read off the first person's axis, a point two years from
 *  the one meant (the register's *The rules line's pre-walk found five things…* (b), Comparisons on `healthnc`); the
 *  first person's bare age matched the axis but named no one, and two fresh readers asked whose it was ("at age 92
 *  (2061)" on `dip`, b9-37 and b9-42; the register's *Comparisons and Snapshot's fan label the same year-end balance with
 *  ages one apart…*). A one-person plan keeps the bare age: there is no one else it could be. */
export function agesIn(meta: TableMeta, r: LedgerYearRow): string {
  const living = meta.people.flatMap((p, i) => (r.alive[i] === false ? [] : [{ p, i }]))
  if (living.length === 0) return slots.analysisAges(meta.people.map((p) => p.currentAge + r.t))
  if (living.length === 1 && meta.people.length > 1) return slots.analysisAgeOf(living[0]!.p.possessive, living[0]!.p.currentAge + r.t)
  return slots.analysisAges(living.map(({ p }) => p.currentAge + r.t))
}

/** The survivor left alone in a row where the first person, whose age the age axis counts, has died; else undefined. */
export function survivorIn(meta: TableMeta, r: LedgerYearRow): TableMeta['people'][number] | undefined {
  const living = meta.people.flatMap((p, i) => (r.alive[i] === false ? [] : [{ p, i }]))
  return living.length === 1 && living[0]!.i !== 0 ? living[0]!.p : undefined
}

/** The first retired row's t: the run's first year with nobody working (`firstRetiredYear`), or row one on the all-retired
 *  route. */
export function firstRetiredT(meta: TableMeta): number {
  const year = firstRetiredYear(meta)
  return year === undefined ? 0 : Math.max(0, year - meta.startCalendarYear)
}

/**
 * THE ROUGH MARKET'S YEARS (section R of U10's fix round 2; the council of 2026-12-14, `wf_fda96909-e52`, option (b):
 * the words change, the engine does not). The rough future is history's window read from the run's FIRST year:
 * `roughMarketScores` (`src/engine/reference/roughSequence.ts`) fills index t with the window's year t (then 0, steady),
 * and `simulate` reads index t in sim year t, working years included (`simulate.ts`, the named future's `sRow[t]`). So on
 * a plan still working, history's first year lands on row one, not on the first retired year, and the decision record's
 * "the worst 30-year start for a retiree" is not this household's retirement start (m1's measurement: on `date` and
 * `dateguardrails`, stopping in 2035, history's 1966 to 1974 fall on working years and 2035 meets history's 1975).
 */
export interface RoughYears {
  /** History's first year in the window (1966). */
  readonly start: number
  /** History's last year in the window (1995). */
  readonly end: number
  /** The window's length (`ROUGH_WINDOW_YEARS`, 30): every year after it reads steady. */
  readonly years: number
  /** The first of the window's two years in a row with the lowest summed stock score (`roughDropStart`: 1973, of the
   *  decision record's "1973–74 fall"). */
  readonly dropStart: number
}

/** The first history year of the window's worst two stock years in a row: the pair with the lowest summed stock score,
 *  ties to the earlier (as the pick ties). `stockZ` is the window's own scores from its first year (`roughMarketScores`).
 *  Computed from the committed series, never typed, so the words follow the series. */
export function roughDropStart(startYear: number, stockZ: readonly number[]): number {
  let at = 0
  for (let i = 1; i + 1 < stockZ.length; i++) if (stockZ[i]! + stockZ[i + 1]! < stockZ[at]! + stockZ[at + 1]!) at = i
  return startYear + at
}

/** Where one run's years meet the rough market's history: the data behind its caption, for any view that says where
 *  history falls (section B's rule charts read it). Every year is a calendar year of this run unless named `history`. */
export interface RoughPlacement {
  /** The run's first retired row (`firstRetiredT`): 0 where retirement opens on history's first year. */
  readonly k: number
  /** The calendar year history's first year lands on: the run's row one (`meta.startCalendarYear`). */
  readonly startLandsOn: number
  /** History's two drop years ([1973, 1974]) and the calendar years they land on. */
  readonly dropHistory: readonly [number, number]
  readonly dropLandsOn: readonly [number, number]
  /** The calendar year the window's last history year lands on: from the next year on the market is steady. */
  readonly windowEndsIn: number
  /** The history year row `k` meets, or null where it falls after the window, and that row against the drop: what a chart that
   *  starts there says. The stop year's own two below part from these only where that year still has pay in it. */
  readonly kMeets: number | null
  readonly kVsDrop: RoughAgainstDrop
  /** The calendar year the last of them stops work in (row one on the all-retired route): the first retired year, or the year
   *  before it where a stop they entered leaves months of pay in it. */
  readonly stopYear: number
  /** That year is the last of two stops: one of them stopped in an earlier year. */
  readonly lastOfTwo: boolean
  /** The history year the stop year meets, or null where it falls after the window (the market there is steady). */
  readonly stopMeets: number | null
  /** The stop year against the drop: before it, its first or second year, or after it (`past` once the window ends). */
  readonly stopVsDrop: RoughAgainstDrop
  /** The stop they entered was in a year before the plan's first, with nobody still to stop: that first year is no stop of
   *  theirs. PRESENT only then. */
  readonly stopPassed?: true
}

/** A year of the run against the drop: before it, its first or second year, after it, or past the window's end. */
export type RoughAgainstDrop = 'before' | 'first' | 'second' | 'after' | 'past'

export function roughPlacement(meta: TableMeta, years: RoughYears): RoughPlacement {
  const k = firstRetiredT(meta)
  const start = meta.startCalendarYear
  const stopYear = Math.max(start, lastStopYear(meta) ?? start)
  const drop = years.dropStart - years.start
  const meets = (t: number): number | null => (t < years.years ? years.start + t : null)
  const against = (t: number): RoughAgainstDrop => (meets(t) === null ? 'past' : t < drop ? 'before' : t === drop ? 'first' : t === drop + 1 ? 'second' : 'after')
  return {
    k,
    kMeets: meets(k),
    kVsDrop: against(k),
    startLandsOn: start,
    dropHistory: [years.dropStart, years.dropStart + 1],
    dropLandsOn: [start + drop, start + drop + 1],
    windowEndsIn: start + years.years - 1,
    stopYear,
    lastOfTwo: meta.lastStop !== undefined,
    stopMeets: meets(stopYear - start),
    stopVsDrop: against(stopYear - start),
    ...(meta.stopPassed === true && meta.lastStop === undefined ? { stopPassed: true as const } : {}),
  }
}

/** One run's stop in the caption's words. */
const roughStopOf = (p: RoughPlacement): RoughStopWords =>
  p.stopPassed === true
    ? { kind: 'stopped' }
    : p.stopMeets === null || p.stopVsDrop === 'past'
      ? { kind: 'past', stopYear: p.stopYear, lastOfTwo: p.lastOfTwo, windowEndsIn: p.windowEndsIn }
      : { kind: 'meets', stopYear: p.stopYear, lastOfTwo: p.lastOfTwo, history: p.stopMeets, drop: p.stopVsDrop }

/** The rough, strong and crash markets are scores against the run's average year, so his own growth moves them: said in
 *  their captions while either growth figure is his, or while his fund and adviser costs come off it. Empty on every other plan. */
export function ownGrowthNote(runs: readonly { readonly meta: Pick<TableMeta, 'ownMarket' | 'investingCostPct'> }[]): string {
  // Against B9's own market at the same cost, so a cost alone is never called a growth figure he entered.
  const growth = runs.some(({ meta: { ownMarket: m, investingCostPct } }) => {
    const b9 = marketFor(investingCostPct === undefined ? {} : { investingCostPct })
    return m !== undefined && (m.stock.mean !== b9.stock.mean || m.bond.mean !== b9.bond.mean)
  })
  const costs = runs.some(({ meta }) => meta.investingCostPct !== undefined)
  return `${growth ? ` ${copy.ownRatesMarketMoved}` : ''}${costs ? ` ${copy.ownCostsMarketMoved}` : ''}`
}

/**
 * The rough market's caption over the runs shown, keyed per run on k = `firstRetiredT(meta)`. Every run retired from
 * row one (k = 0, the all-retired route or a stop this year): `workbenchRoughWhat` word for word, since history's first
 * year IS its retirement's first. Otherwise `workbenchRoughWhatWorking`: where history's first year and its drop land,
 * and each run's stop year against them (the year it stops, not k, where a stop they entered is partway through it); one stop
 * where every run stops in one year, each run's named where they differ
 * (with the line on the gap between them). `where`: `tab` on Analysis's own tabs, `page` elsewhere (Cash Flows, its file).
 */
export function roughCaption(runs: readonly { readonly name: string; readonly meta: TableMeta }[], years: RoughYears, where: 'tab' | 'page'): string {
  const placed = runs.map((r) => ({ name: r.name, p: roughPlacement(r.meta, years) }))
  const own = ownGrowthNote(runs)
  if (placed.every((x) => x.p.k === 0)) return `${slots.workbenchRoughWhat(years.start, years.end, years.years)}${own}`
  const first = placed[0]!.p
  const apart = new Set(placed.map((x) => x.p.stopYear)).size > 1
  return `${slots.workbenchRoughWhatWorking({
    startYear: years.start,
    endYear: years.end,
    years: years.years,
    landsOn: first.startLandsOn,
    dropYear: first.dropHistory[0],
    dropLandsOn: first.dropLandsOn[0],
    stops: apart ? placed.map((x) => ({ name: x.name, stop: roughStopOf(x.p) })) : [{ name: null, stop: roughStopOf(first) }],
    where,
  })}${own}`
}

/** A row's year-end invested total: the engine's own (`ledgerRowEndTotal`, the four buckets plus each inherited IRA). */
export const endTotal = (r: LedgerYearRow): number => ledgerRowEndTotal(r)
/** A row's opening savings: the engine's ONE figure (`ledgerRowOpeningSavings`, map gap 9's KTD9, R29), the opening
 *  invested total less any inherited balance leaving at the year's top (an account left to someone else, the year after
 *  its heir's death): never the household's that year, so a rate over it would read low (gap 3's review, round 3). The
 *  spending rules divide by the same figure, so a screen's rate and a rule's are one statistic. */
export const startTotal = (r: LedgerYearRow): number => ledgerRowOpeningSavings(r)

/** What a year takes from the accounts toward its need: the engine's ONE figure (`ledgerRowWatchedDollars`, KTD9), the
 *  three draws, the HSA's spend and each inherited IRA's spent part (what it paid out less what moved to taxable). Never
 *  a conversion, never a required withdrawal moved to taxable (both move money between accounts), and never an inherited
 *  balance that left the run at the heir's death. Retirement Details divides it by {@link startTotal}, which counts the
 *  inherited ledgers, so it counts their spending too (the Act 5 plan's U12). */
export const withdrawn = (r: LedgerYearRow): number => ledgerRowWatchedDollars(r)

/** What a year took from pre-tax toward its need, giving sent straight from an IRA with it: the charts' one pre-tax part
 *  (Cash Flows and Maps show the giving apart). */
export const pretaxPaid = (r: LedgerYearRow): number => (r.iraGift === undefined ? r.draw.pretax : r.draw.pretax + r.iraGift.total)

/** Said beside a chart whose pre-tax part holds some. */
export const pretaxGivingNote = (rows: readonly LedgerYearRow[]): string[] => (rows.some((r) => (r.iraGift?.total ?? 0) >= 1) ? [copy.pretaxHoldsGiving] : [])

/** The year's health premiums: the marketplace premium after its credit, the Medicare bill (its surcharge already in it,
 *  `irmaaSurcharge` is part of `medicare`) and the entered extras. */
export const premiumsOf = (r: LedgerYearRow): number => r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras

/** The income a year lives on that is not a withdrawal: Social Security and other income, less the part past what the
 *  year spends that B9 does not keep (`incomeNotKept`), or saved (`incomeSaved`: it is not lived on). */
export const keptIncome = (r: LedgerYearRow): number =>
  Math.max(0, r.socialSecurity + r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0) - r.incomeNotKept - (r.incomeSaved ?? 0))

/** What a run-out left in accounts the plan keeps shut until 59½ (`heldAtRunOut`, the separate-stops build's D7), as the
 *  sentence that follows the run-out's own; nothing where it left none. `run` names the side where two are shown. */
export const stillHeld = (row: LedgerYearRow | undefined, run: string | null = null): string =>
  row?.heldAtRunOut === undefined ? '' : ` ${slots.stillHeldAtRunOut(formatDeltaDollar(row.heldAtRunOut), run)}`

/** The run's last row and whether its money ran out there. */
export function endOf(side: ReadySide): { readonly year: number; readonly ranOut: boolean; readonly row: LedgerYearRow | undefined } {
  const last = side.rows.at(-1)
  return { year: side.meta.startCalendarYear + (last?.t ?? 0), ranOut: last?.ranOut === true, row: last }
}

/**
 * The plan's last year where a run's money runs out before it (U10's small read, R-H1), else null: the last year anyone
 * in the run is alive in its named future, from the run's own last ages (`TableMeta.people[].lastAge`, `tableRun.ts`'
 * `lastAges`: alive while t < `sampleDeathYearOffset`, the engine's own rule, so a run that lasts ends on that row,
 * `simulate`'s per-path horizon), with the ages of those living then, as {@link agesIn} names a row's. Both named
 * futures carry the same middle lifespans (`roughFuture` spreads `steadyFuture`), so one last year serves either market.
 */
export function planRunsTo(meta: TableMeta, ranOutYear: number): PlanRunsTo | null {
  if (meta.people.length === 0) return null
  const span = Math.max(...meta.people.map((p) => p.lastAge - p.currentAge))
  const year = meta.startCalendarYear + span
  if (year <= ranOutYear) return null
  const living = meta.people.filter((p) => p.lastAge - p.currentAge === span)
  const ages = living.length === 1 && meta.people.length > 1 ? slots.analysisAgeOf(living[0]!.possessive, living[0]!.lastAge) : slots.analysisAges(living.map((p) => p.lastAge))
  return { ages, year }
}

/** The years a screen may show past a run's run-out: none where it left money shut until 59½ (`heldAtRunOut`), since the
 *  engine prices them with no savings at all, and that money opens in one of them. */
export const shownLaterYears = (rows: readonly LedgerYearRow[], after: LedgerAfterRunOut | null): ReturnType<typeof ledgerLaterYears> =>
  rows.at(-1)?.heldAtRunOut === undefined ? ledgerLaterYears(after) : []

/** What the years past a run-out hold and leave out, said under whatever draws them: Cash Flows' later rows and Retirement
 *  Details' income chart. */
export function laterYearsNotes(shownMeta: TableMeta, shownRows: readonly LedgerYearRow[], shownAfter: LedgerAfterRunOut | null): string[] {
  // Which sentence holds is read in today's dollars: raised with prices, Social Security steps up every year, claim or none.
  const { rows, after, meta } = inTodaysDollars({ rows: shownRows, after: shownAfter, meta: shownMeta })
  const later = shownLaterYears(rows, after)
  const last = rows.at(-1)
  const first = after !== null && 'years' in after ? after.years[0] : undefined
  if (last === undefined || first === undefined) return []
  // The HSA's leftover, in no year shown: said beside the later years, and beside a run-out year shown as paid with none after it.
  const hsaLeft = first.kind === 'run-out' || (first.kind === 'working' && later.length > 0) ? (first.hsaLeft ?? 0) : 0
  const hsa = formatDeltaDollar(hsaLeft) !== '0' ? [slots.afterRunOutHsaNote(formatDeltaDollar(hsaLeft * levelAt(shownMeta, first.t)))] : []
  if (later.length === 0) return hsa
  const missed = [first, ...later].filter((y) => y.payoffsMissed !== undefined)
  const unpaid = [first, ...later].some((y) => y.kind !== 'working' && (y.unpaidBills >= 1 || y.loanOwed - y.loanPaid >= 1))
  // An item no row before the run-out took in: it is dated in that year or later, and no later year holds it.
  const late = (meta.oneTime ?? []).filter((item, k) => item.neverDue !== true && item.bringsNone !== true && (item.takenT !== undefined ? item.takenT >= last.t : !rows.some((r) => !r.ranOut && (r.oneTimeInByItem?.[k] ?? 0) > 0)))
  const lateMoney = late.some((item) => item.kind !== 'lifeInsurance')
  const latePayout = late.some((item) => item.kind === 'lifeInsurance')
  // A claim still ahead at the run-out: the benefit steps up in a year no one died. Not the first full year of one already
  // begun, where a birth month made its start year a part one.
  const fillsUp = (t: number): boolean => {
    const claims = meta.claims ?? []
    // A survivor benefit started at a birthday can fill up the same way.
    if (meta.survivorBenefit !== undefined && t === meta.survivorBenefit.from + 1 && t !== meta.survivorBenefit.ownFrom) return true
    const year = meta.startCalendarYear + t
    return claims.some((c) => c.start?.fullFrom === t && year > c.start.checkYear) && !claims.some((c) => (c.start === undefined ? c.t === t : c.start.checkYear === year))
  }
  const claims = later.some((y, i) => {
    const before = later[i - 1] ?? last
    return y.socialSecurity - before.socialSecurity >= 1 && !fillsUp(y.t) && y.alive.every((a, p) => a === before.alive[p])
  })
  return [
    copy.afterRunOutNote,
    ...(unpaid && first.payoffsMissed === undefined ? [copy.afterRunOutUnpaidNote] : []),
    ...(missed.length > 0 ? [slots.afterRunOutPayoffMissed(missed.map((y) => meta.startCalendarYear + y.t), new Set(missed.flatMap((y) => y.payoffsMissed!)).size)] : []),
    ...(unpaid && first.payoffsMissed !== undefined ? [copy.afterRunOutUnpaidOtherNote] : []),
    ...(lateMoney ? [copy.afterRunOutOneTimeNote] : []),
    ...(latePayout ? [copy.afterRunOutLifeNote] : []),
    ...(claims ? [meta.survivorBenefit !== undefined ? copy.afterRunOutClaimNoteOne : copy.afterRunOutClaimNote] : []),
    ...hsa,
  ]
}

/** The rows a figure may count as paid: every row but the money-ran-out one. */
export const paidRows = (side: ReadySide): readonly LedgerYearRow[] => side.rows.filter((r) => !r.ranOut)

/** The retired rows a figure may count as paid. */
export const retiredPaidRows = (side: ReadySide): readonly LedgerYearRow[] => {
  const from = firstRetiredT(side.meta)
  return side.rows.filter((r) => !r.ranOut && r.t >= from)
}

/** The working rows a figure may count as paid: before the first retired year, never the money-ran-out row. */
export const workingPaidRows = (side: ReadySide): readonly LedgerYearRow[] => {
  const before = firstRetiredT(side.meta)
  return side.rows.filter((r) => !r.ranOut && r.t < before)
}

/** The ran-out note over the sides shown: every run whose money ran out, named with its year, and, where a figure counts
 *  only the years every side reaches, `through` (that last year, said in the note). Absent where no side ran out.
 *  `years` false is for a chart that draws no years (Comparisons' bars): the note then never says "the years shown". It
 *  says so only where EVERY side shown ran out (U10's walk, C-L3): a side that did not goes on drawing past the other's
 *  run-out, so "the years shown stop there" was false beside it. One side whose years stop there short of the plan's
 *  last year names that year ({@link planRunsTo}; U10's small read, R-H1). `runsOn`: the sides whose line runs on past
 *  `through`, each end label printing its own later year (Comparisons' assets, `analysisEndAt`; U10's small read, O-W4).
 *  `scoped`: the note says how the runs spend, each by its own side's track, only where a side that ran out holds a
 *  spending style (Retirement Details alone, whose rule chart can end the other way; `slots.rdShortNone`). */
export function ranOutNote(
  sides: readonly ReadySide[],
  market: MarketView,
  through: number | null,
  years = true,
  paid = false,
  runsOn: readonly { readonly title: string; readonly year: number }[] = [],
  scoped = false,
): string | undefined {
  const out = sides.flatMap((s) => {
    const e = endOf(s)
    return e.ranOut ? [{ name: s.mid, year: e.year, track: s.meta.track }] : []
  })
  if (out.length === 0) return undefined
  // `paid`: the figures count paid years only (Retirement Details' comparisons, `sharedRetiredWindow`), said so only where
  // the window does stop the year before the first run-out (a side whose rows end sooner for another reason keeps the
  // plain words).
  const before = through !== null && through === Math.min(...out.map((r) => r.year)) - 1
  const runsTo = sides.length === 1 ? planRunsTo(sides[0]!.meta, out[0]!.year) : null
  const said = slots.analysisRanOut(out, market, sides.length > 1 ? through : null, years && out.length === sides.length, paid && before, runsTo, runsOn, scoped && sides.some((s) => s.holds !== undefined && endOf(s).ranOut) ? { tracks: out.map((r) => r.track) } : null)
  return `${said}${sides.map((s) => stillHeld(endOf(s).row, sides.length > 1 ? s.title : null)).join('')}`
}

/** The last year every side's rows reach (a run's money-ran-out row included: its close is zero, the money gone). */
export const lastSharedYear = (sides: readonly ReadySide[]): number => Math.min(...sides.map((s) => endOf(s).year))

/** The years both sides' retired rows share, from the later first retired year to the earlier last paid row: one window
 *  for a comparison, so neither side's total differs by its years alone. Null where they share none. */
export function sharedRetiredWindow(sides: readonly ReadySide[]): { readonly from: number; readonly through: number } | null {
  let from = -Infinity
  let through = Infinity
  for (const s of sides) {
    const rows = retiredPaidRows(s)
    if (rows.length === 0) return null
    from = Math.max(from, yearOf(s.meta, rows[0]!))
    through = Math.min(through, yearOf(s.meta, rows.at(-1)!))
  }
  return from <= through ? { from, through } : null
}

/** A difference's direction and its figure in the delta dialect ("the same" where it prints as $0). */
export function direction(ours: number, theirs: number, fig: (n: number) => string): { readonly fig: string; readonly dir: 'more' | 'less' | 'same' } {
  const f = fig(ours - theirs)
  if (f === '0') return { fig: f, dir: 'same' }
  return { fig: f, dir: ours > theirs ? 'more' : 'less' }
}

/** A whole percent's words ("44"); one decimal under 10 ("4.2"), so a withdrawal rate keeps its tenth. */
export const pctWords = (fraction: number): string => {
  const p = fraction * 100
  return p < 10 ? (Math.round(p * 10) / 10).toFixed(1) : String(Math.round(p))
}

/** Whose stop year the rows run at, where the answer found no date (plan 4.0's disclosure map, Cash Flows' `stopLine`):
 *  the tabs then run at the window's last year, which the answer never found, so a side's stop is never read as its date.
 *  One line where every side stops in the same year; where they differ, each side's, named, a stop-year lever's own year
 *  included unless the chart already prints each side's year (`yearsShown`). On the dated route the page's intro
 *  already names the answer's date, so only a stop-year lever's own year is said (milestone 4's review, A6), as Cash
 *  Flows' `stopLine` says it on every route.
 *
 *  Where the plan's spending style puts the answer's date elsewhere (`TableMeta.enteredStop`), the date the page opens on is
 *  not the year these rows stop at, so the chart names its year on every route and what it is, `yearsShown` or not: a bar
 *  that prints its year never says whose date it is. `place`: what the sentence calls the thing it sits under. */
export function stopNotes(sides: readonly ReadySide[], yearsShown: boolean, place: EnteredStopPlace = 'chart'): string[] {
  const noDate = (s: ReadySide) => s.meta.route === 'no-date' && s.meta.stopFrom === 'answer' && s.meta.stopYear !== undefined
  const lever = (s: ReadySide): string[] =>
    !yearsShown && s.meta.stopFrom === 'lever' && s.meta.stopYear !== undefined ? [slots.cashFlowsRunStopsLever(s.title, stopTimesOf(s.meta)!)] : []
  // Your plan's side beside a stop-year lever, drawn at the year its rings read (KTD7): always named, the chart's years or
  // not, since a bar's year never says whose year it is or what it spends.
  const atHeadline = sides.find((s) => s.meta.atHeadline !== undefined && s.meta.stopYear !== undefined)
  if (atHeadline !== undefined) {
    const { route, atHeadline: held } = atHeadline.meta
    const plan = slots.cashFlowsRunStopsHeadline(atHeadline.title, stopTimesOf(atHeadline.meta)!, styleName(held!.style), route === 'dated', 'table')
    return sides.flatMap((s) => (s === atHeadline ? [plan] : lever(s)))
  }
  // One line serves every side only where all of them stop alike, the last stop included: two sides can share the first stop
  // and part at the second (a what-if where one of them works longer).
  const oneYear = sides.every((s) => stopsAlike(s.meta, sides[0]!.meta))
  const stop = sides.map((s) => enteredStopWords(s.meta.enteredStop)).find((w) => w !== null)
  if (stop != null) {
    // Every side but a lever's stops in the plan's entered year, for the one reason.
    if (oneYear) return [slots.enteredStop(place, stopTimesOf(sides[0]!.meta)!, stop)]
    return sides.flatMap((s) => (s.meta.enteredStop === undefined ? lever(s) : [slots.enteredStopOfRun(s.title, s.plan === true, stopTimesOf(s.meta)!, stop)]))
  }
  const first = sides.find(noDate)
  // On a dated answer the intro names your plan's own stops, so a what-if whose last stop is another names its own, whether
  // or not your plan is drawn beside it.
  const lastApart = (s: ReadySide): string[] =>
    s.meta.lastStopMoved === true && s.meta.stopFrom === 'answer'
      ? [s.meta.route === 'typed' ? slots.typedStopOfRun(s.title, stopTimesOf(s.meta)!, true) : slots.cashFlowsRunStopsDated(s.title, stopTimesOf(s.meta)!)]
      : []
  if (first === undefined) return sides.flatMap((s) => [...lever(s), ...lastApart(s)])
  if (oneYear) return [slots.healthNoDate(stopTimesOf(first.meta)!)]
  return sides.flatMap((s) => {
    if (noDate(s)) return [slots.cashFlowsRunStopsNoDate(s.title, stopTimesOf(s.meta)!)]
    return lever(s)
  })
}

/** Which future the chart is drawn in, as {@link futureNotes} opens: the steady caption (or `steadyCaption`), or the
 *  rough caption over the sides shown (`roughCaption`). The Market picker is described by it (the council's item 3). */
export function futureCaption(input: Pick<AnalysisInput, 'future' | 'roughYears'>, sides: readonly ReadySide[], steadyCaption?: string): string {
  const runs = sides.map((s) => ({ name: s.title, meta: s.meta }))
  return marketCaption(input.future, runs, { steady: () => steadyCaption ?? copy.analysisSteadyWhat, rough: () => roughCaption(runs, input.roughYears, 'tab') })
}

/** The notes every tab's chart carries: which future, the essentials-only level where a run reads it (inside the style line
 *  where that line speaks of your plan alone), whose stop year
 *  the rows run at on the no-date route (`stopNotes`), the state clause. `steadyCaption` stands in for the steady
 *  caption where Comparisons' assets chart puts the middle line inside it (`steadyBesideMiddle`,
 *  `slots.analysisSteadyBesideMiddle`): inside the paragraph it costs only its own words' lines, where a note of its own
 *  would add a line gap too, on a frame with about one line to spare (the register's *Three "middle" end balances…*,
 *  b9-36's room). Where your plan alone says how it spends (`ruleScopeNotes`) and its style puts the answer's date
 *  elsewhere, that line carries the stop year, so no stop line stands beside it; with no date at all without the style the
 *  stop line follows it. `place` as {@link stopNotes}'. */
export function futureNotes(
  input: AnalysisInput,
  sides: readonly ReadySide[],
  yearsShown = false,
  steadyCaption?: string,
  ruleScope = true,
  place: EnteredStopPlace = 'chart',
  /** False where the chart's own lead already says the year its rows stop work in and why (a rule chart's). */
  stops = true,
): string[] {
  const alone = ruleScope ? styledPlanAlone(sides) : undefined
  const stop = alone?.meta.enteredStop
  const floor = sides.filter((s) => s.meta.track === 'floor')
  // Your plan alone on the essentials' track, said in its style line ({@link ruleScopeNotes}): that line says what the
  // figures count once work stops, so this one would say it twice (the U11 cold read, W35).
  const floorSaid = alone !== undefined && alone.meta.track === 'floor'
  return [
    futureCaption(input, sides, steadyCaption),
    ...(floor.length > 0 && !floorSaid ? [floor.every((s) => answerOnEssentials(s.meta)) ? copy.analysisFloorTrack : copy.analysisFloorTrackAlone] : []),
    ...(stops && stop === undefined ? stopNotes(sides, yearsShown, place) : []),
    ...(input.stateClause !== null ? [input.stateClause] : []),
    ...(ruleScope ? ruleScopeNotes(input, sides) : []),
    ...(stops && stop?.kind === 'only-with' ? stopNotes(sides, yearsShown, place) : []),
  ]
}

/** Your plan shown alone (`analysisSides` gives one side only then, your plan's lane), where it holds a spending style: the
 *  charts that say so in one line of their own ({@link ruleScopeNotes}). */
function styledPlanAlone(sides: readonly ReadySide[]): (ReadySide & { readonly holds: SideHolds }) | undefined {
  const only = sides.length === 1 ? sides[0]! : undefined
  return only?.plan === true && only.holds !== undefined ? { ...only, holds: only.holds } : undefined
}

/**
 * R23 on the comparing tabs (gap 9's U9, D5): every chart is drawn from table lanes, which carry no spending rule, so a
 * side whose bundle holds a style is drawn without it, with spending as entered or, where the plan's only date is the
 * essentials' one, on the essentials alone: each side's own track (`TableMeta.track`), handed to every line here. The
 * shared lead over all five tabs (A1) gives your plan's count with the style and without it, or its date as entered, but
 * says nothing of the charts, so your plan shown ALONE says its charts are drawn without it (U10's small read, R-H3, on
 * both routes); a what-if or Recommended side that holds a style says it here, with where its reading is. A pair that differs in a style AND another lever says the change of style shows no difference on these charts, once for
 * the pair. A two-sided chart on a style-only pair says nothing here: KTD16's line takes the comparison's metric
 * (`styleOnlyLine`). The caller turns this off (`futureNotes`' `ruleScope`) on a chart a rule cannot move: what each
 * side holds as retirement begins (R5a), Savings' working years, and the rule's own chart.
 */
export function ruleScopeNotes(input: Pick<AnalysisInput, 'styleOnly' | 'styleAndOther' | 'ringsReadStyle'>, sides: readonly ReadySide[]): string[] {
  // Where a side's reading with its style is: its ring, on either route (S21), wherever a ring reads one.
  const ring = input.ringsReadStyle ? 'ring' : 'none'
  if (sides.length === 1 && sides[0]!.plan === true) {
    const alone = styledPlanAlone(sides)
    if (alone === undefined) return []
    // The year its run stops, where that is a date but not the answer's own; a window's last year takes its own line, which
    // says it is no date (`futureNotes`).
    // On the essentials' track it is also the line that says what the figures count once work stops (`futureNotes` drops
    // its own then).
    const { enteredStop, track } = alone.meta
    return [slots.analysisStylePlan(alone.holds.rule, track, enteredStop !== undefined && enteredStop.kind !== 'only-with' ? (stopTimesOf(alone.meta) ?? null) : null, answerOnEssentials(alone.meta))]
  }
  if (sides.length === 2 && input.styleOnly !== null) return []
  // A pair that differs in a style AND another lever says it FIRST, before the chart's comparison (`ruleScopeLead`).
  if (ruleScopeLead(input, sides) !== undefined) return []
  // Your plan's side holds the same rule as the other (U10's second read, C-W4): the line names both sides' basis, never
  // the what-if's alone (the plan's lines read as drawn with the rule). Beside Recommended, which takes your plan's rule,
  // the same: both sides named, then that the ranking leaves the rule out (KTD10; U11 round 1, D1).
  const planHolds = sides.find((s) => s.plan === true)?.holds
  return sides.flatMap((s) => {
    if (s.holds === undefined || s.plan === true) return []
    if (planHolds !== undefined && !planHolds.recommended && planHolds.rule === s.holds.rule) return [slots.analysisStyleBoth(s.holds.rule, s.holds.recommended ? 'recommended' : ring, spendPairOf(sides))]
    return [slots.analysisStyleSide(s.title, s.holds.rule, s.holds.recommended ? 'recommended' : ring, s.meta.track)]
  })
}

/** The two sides of a chart by name, each with its run's track, for the lines that say how both spend. */
const spendPairOf = (sides: readonly ReadySide[]): SpendPair => [
  { name: sides[0]!.mid, track: sides[0]!.meta.track },
  { name: sides[1]!.mid, track: sides[1]!.meta.track },
]

/**
 * The layout's give for {@link ruleScopeNotes}' line on your plan shown alone (U10's small read, R-H3; the rough-start
 * council's item 6, `wf_fda96909-e52`: the layout gives way, never the words): the key-metric column takes the wider
 * share (`AnalysisRunsFrame`'s `split`, its own escape for notes that outrun the chart). Measured at his window, rough
 * market: Retirement Details' spending chart on `dateguardrails` put the ACTION ITEMS handle at 781.2 of 731 with the
 * narrow column (730.9 before the line), at 716.6 with the wide one; on `budgetguardrails` 736.6 against 686.3. Every
 * chart that prints the line takes it, so a household with a style reads one layout across them. A chart a rule cannot
 * move prints no line and its composer asks no give.
 */
export const planStyleSplit = (sides: readonly ReadySide[]): { readonly split?: 'notes' } => (styledPlanAlone(sides) !== undefined ? { split: 'notes' } : {})

/**
 * The same give for your plan shown alone (one side, `plan`), styled or not, where the caller's chart carries a long
 * run-out note (the chair's R3b ruling), keyed by the caller on what it prints: Retirement Details' three plain charts
 * where their run-out line names the plan's last year (`rdShortRanOut` with {@link planRunsTo}; on `date`'s rough future
 * the spending chart's handle sat at 730.6 of 731 with the narrow column), its income chart wherever it draws the years after
 * a run-out (`retired`'s rough future: 758.3 with the narrow column, 625.4 with the wide one), and Comparisons' income tax chart wherever its
 * notes carry the run-out note (`ranOutNote`; on `date`'s rough future its handle sat at 798.4, past his window since
 * round 2). Two sides keep their layout (a landed what-if's frame binds the caveat, plan 6 §4.0).
 */
export const planAloneSplit = (sides: readonly ReadySide[], carries: boolean): { readonly split?: 'notes' } =>
  carries && sides.length === 1 && sides[0]!.plan === true ? { split: 'notes' } : {}

/**
 * Measured ruling 3's C part (b9-100, U10's C-H4): where the two sides shown differ in their spending style AND another
 * lever, the line that says both are drawn without a rule, and how they spend (`slots.analysisStylePair`), comes FIRST in the
 * key-metric column, before any dollar comparison (measured: as entered the plan runs out in 2044 on `budgetguardrails`'
 * rough future, and with its Guardrails never, so a comparison read before its basis read rosier or gloomier than either
 * side's rule). Undefined on every other pair, with one side, and where neither side's bundle holds a style. Every
 * composer that carries the comparing tabs' notes for two sides hands it to the frame as its `lead`.
 */
export function ruleScopeLead(input: Pick<AnalysisInput, 'styleOnly' | 'styleAndOther' | 'ringsReadStyle'>, sides: readonly ReadySide[]): string | undefined {
  if (sides.length !== 2 || input.styleOnly !== null || input.styleAndOther !== true || !sides.some((s) => s.holds !== undefined)) return undefined
  const [a, b] = sides as readonly [ReadySide, ReadySide]
  // Where each side's reading is: the rings of the sides whose own run reads a rule, on either route (S21); the left side on
  // your plan's reading is named as the ring that shows your plan (its picker names the new what-if). Nowhere where no ring
  // reads a style (S20).
  const read = sides.filter((s) => s.holds !== undefined)
  const place = (s: ReadySide): string => (s.id === 'alternative' && s.plan === true ? copy.probabilityRuleSideAsPlan : s.title)
  const where: Parameters<typeof slots.analysisStylePair>[2] = !input.ringsReadStyle
    ? { kind: 'none' }
    : read.length === 2
      ? { kind: 'each' }
      : read.length === 1
        ? { kind: 'one', rule: read[0]!.holds!.rule, side: place(read[0]!) }
        : { kind: 'none' }
  return slots.analysisStylePair(a.title, b.mid, where, spendPairOf(sides))
}

/** {@link ruleScopeLead} as a view's optional `lead` field. */
export const scopeLeadOf = (input: Pick<AnalysisInput, 'styleOnly' | 'styleAndOther' | 'ringsReadStyle'>, sides: readonly ReadySide[]): { readonly lead?: string } => {
  const lead = ruleScopeLead(input, sides)
  return lead === undefined ? {} : { lead }
}

/** The pickers' values and titles, and the rows each candidate side would read, as the shell holds them. */
export interface SidePicks {
  /** Probability's right picker, as it resolved (a pick that can no longer be made reads your plan). */
  readonly rightPick: 'plan' | 'recommended' | `kept:${string}`
  readonly rightTitle: string
  /** The right side's own slot rows (read only where the right side is not your plan). */
  readonly rightRows: RunRows
  /** Probability's left picker. */
  readonly leftPick: 'new' | 'recommended' | `kept:${string}`
  readonly leftTitle: string
  /** The left what-if holds no lever: its empty bundle IS your plan (U14). */
  readonly leftEmpty: boolean
  readonly leftRows: RunRows
  /** Your plan's own lane in the future shown. */
  readonly planRows: RunRows
  /** Your plan's name as its picker shows it. */
  readonly planTitle: string
  /** Each candidate side's spending rule (U8), present only where that side's run carries one: the right side's slot,
   *  the left what-if's slot, your plan's own rule lane. */
  readonly rightRule?: SideRule
  readonly leftRule?: SideRule
  readonly planRule?: SideRule
  /** What each candidate side's bundle holds (gap 9's U9): the right side's, the left what-if's, your plan's. */
  readonly rightHolds?: SideHolds
  readonly leftHolds?: SideHolds
  readonly planHolds?: SideHolds
}

/** The two sides as Probability shows them: the right side is the compared plan (your plan's own lane, or its slot's
 *  rows); the left is the alternative, its own run, except that an empty what-if IS your plan, so beside your plan there
 *  is one side (null), and beside a kept what-if or Recommended it is your plan's rows, named so. A built-in name goes
 *  lower case inside a sentence; a kept what-if's name stays as typed. */
export function analysisSides(p: SidePicks): Pick<AnalysisInput, 'compared' | 'alternative'> {
  const lower = (s: string) => s.toLowerCase()
  const rightPlan = p.rightPick === 'plan'
  // Each side's rule rides with its rows (U8): your plan's lane wherever your plan's rows are the side's.
  const rightRule = rightPlan ? p.planRule : p.rightRule
  const rightHolds = rightPlan ? p.planHolds : p.rightHolds
  const compared: RunSide = {
    id: 'compared',
    title: p.rightTitle,
    mid: rightPlan || p.rightPick === 'recommended' ? lower(p.rightTitle) : p.rightTitle,
    rows: rightPlan ? p.planRows : p.rightRows,
    ...(rightPlan ? { plan: true } : {}),
    ...(rightRule !== undefined ? { rule: rightRule } : {}),
    ...(rightHolds !== undefined ? { holds: rightHolds } : {}),
  }
  const alternative: RunSide | null = p.leftEmpty
    ? rightPlan
      ? null
      : {
          id: 'alternative',
          title: p.planTitle,
          mid: lower(p.planTitle),
          rows: p.planRows,
          plan: true,
          ...(p.planRule !== undefined ? { rule: p.planRule } : {}),
          ...(p.planHolds !== undefined ? { holds: p.planHolds } : {}),
        }
    : {
        id: 'alternative',
        title: p.leftTitle,
        mid: p.leftPick === 'new' || p.leftPick === 'recommended' ? lower(p.leftTitle) : p.leftTitle,
        rows: p.leftRows,
        ...(p.leftRule !== undefined ? { rule: p.leftRule } : {}),
        ...(p.leftHolds !== undefined ? { holds: p.leftHolds } : {}),
      }
  return { compared, alternative }
}
