/**
 * src/ui/screens/tax/strategiesView.ts: Tax → Tax Strategies → Strategies, the one pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC8; ref 2.17; `rc-cashflow-tax/help-tax-tax-strategies-strategies-tab-01.png`,
 * `-51-later.png`, `rcsite-tax-planning-identify-top-tax-strategies.png`; the Winner card from `diy/pl-optimizer-results.png`).
 * `Strategies.tsx` draws what this returns and decides nothing (insight 048: a rule inline in a render is untested).
 *
 * THE STATE AUTHORITY stays `recommendationView.ts` (every honesty decision of the committed payload: the no-dollar
 * register, the inversion and $0-collapse guards, the grade words, the disclosures, the withheld hold). This module
 * arranges its output into RightCapital's screen and adds only what the screen itself owns:
 *
 * - THE EMPTY STATE (before a solve, or beside a stale, held or failed one): the bold sentence, the goal picker (its lead
 *   verdict-gated on the RAW triple, a positive list, the old GoalPicker's §S2 law), the heirs' bracket beside it for
 *   leave-more, and Find. Find is held (pressable, `aria-disabled`, its reason in words at rest) while no goal is
 *   picked or the plan's answer is not ready (in flight: "being worked out"; the fallback: the facts it waits for, by
 *   name); a refused solve's reason (no pre-tax money, an incomplete answer) shows above it. No pre-tax money also holds
 *   Find on those words (a press would only refuse again; a plan edit re-derives the refusal and clears the hold).
 * - THE WINNER CARD: the hero in the goal's words, its skew and median lines, "N strategies compared", the winner's
 *   levers as chips and its sentence, the grade words with what a close call hinges on, the withheld conversions' hold,
 *   Keep (the save gesture; never on a read-only tab) and, once the record on disk is this one and current, Try it in
 *   the plan. An unsaved solve offers Keep alone (RC3's rule: the rail runs only a saved record).
 * - THE RANKED LIST (active mode only): exactly three rows, the winner, the runner-up and the no-change baseline, each
 *   with its levers and its seed-B figure (the hero's statistic, in the hero's dialect), then one line counting every
 *   other ranked candidate (both counts where some rank above your plan today). A pruned candidate is never a row (its
 *   record carries an id, a rank and a never-rendered score; its id names no start year, length or custom order), so
 *   nothing here reads one. No rank column. Shades follow the DISPLAYED value (ties share one), best for the goal
 *   darkest; a runner-up printing a better figure than the winner says why it ranks second; a near-tie (a coin-flip
 *   grade whose named driver is the sampling-noise sentinel AND whose winner-over-runner-up margin sits inside its
 *   band on some B-family member — solver 18: a coin-flip from the conversion demotion alone, the pair clear of every
 *   band, tags no row) is said in words on both rows, on the odds where the grade read the odds.
 * - THE RECORD CARD: a remembered recommendation's face (holds, or superseded with every cause in the producer's order
 *   and the mint year) wherever a record exists: above the empty state, and under the ranked list beside a Winner card
 *   (a household that kept one strategy and found another must still read whether the kept one holds; the old card's
 *   placement ruling, 2026-07-26: the card is gated on its own data, never on the solve).
 *
 * WITH SOMEONE STILL WORKING every strategy is worked out at the year the answer's date gives, so Find waits for the final
 * date, the page names that year before and after a search, and a saved strategy waits for the plan's first one.
 */
import { ownRatesLineOf } from '../../ownRatesLine'
import { solverAssumedHeirBracket } from '@engine/constants'
import { ordinaryBracketsMFJ } from '@engine/constants/tax'
import type { SolveArm, SolveRecommendation } from '@engine/solver/solve'
import { isBaselinePlan as isPlanTodayId } from '@engine/solver/planToday'
import { isDateRoute, stateTaxForRun } from '@intake/intakeMap'
import { isInheritedAccount } from '@intake/inheritedIra'
import { dateStandingOf, firstDateComing, rawDisplayed, type MemoryModelSnapshot, type ModelAnswer } from '@store/memoryModel'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import { RECOMMENDATION_GOALS, isRothLinePlan, isRothStretches, rothStretches, type RecommendationGoal, type SavedRecommendationV3 } from '@shared/model'
import { selectElevatedAnswer } from '../../answerView'
import { answerPlanClock, planClockAnchor } from '../../bandAnnotations'
import { copy, slots, type CopyKey } from '../../copy'
import { formatActionableDollar, formatBracketPercent, formatDeltaDollar, formatEnteredDollar } from '../../money'
import {
  recommendationView,
  shownFigures,
  WINNER_STRATEGY_KEY,
  type GradeSignalState,
  type RecommendationDisclosure,
  type RecommendedView,
} from '../../recommendationView'
import { savedRecordCardView, type RecommendationSaveRefusal, type RecommendationSaveView } from '../../recommendationSaveView'
import { rankedLine, savedRecordCopyFor } from '../../savedRecordCopy'
import { solveFactsFor } from '../../solveFacts'
import { strategyStopLines, workingPickLines, type WorkingPickLines } from '../../workingPickLines'
import { spendsFromFirstStop } from '@intake/laterStop'
import { planCountsCare } from '@intake/longTermCare'
import { composeStrategyStateNote, composeVerdictStateNote } from '../../stateTaxDisclosure'
import { pinnedPageWords } from '../../workbench/pinnedLines'
import type { MissingFactsView } from '../../missingFactDoors'
import { recommendationBundle } from '../../workbench/railChrome'
import { styleName } from '../../spendingStyleName'
import { answerKey, draftStopTimes } from '../../workbench/tableRun'
import type { WhatIfSlotView } from '../../workbench/whatIfRun'
import type { StyledReading } from '../retirement/stressView'
import { lowerNote, styleCells, type StyleTableView } from '../retirement/styleTableView'
import { pickBesidePlan } from '../retirement/trayView'
import { conversionLineName, type CommittedPlanRows } from '../../rothLinePlan'

// ── The view ────────────────────────────────────────────────────────────────────────────────────────────────────

export interface RecordFace {
  readonly heading: string
  readonly standing: 'holds' | 'superseded'
  /** The standing's own words (the holds clause, or "It may no longer fit the two of you."): the non-colour signal. */
  readonly lead: string
  /** Every superseded cause, in the producer's order (insight 101); empty on holds. */
  readonly causes: readonly string[]
  /** The mint year, suppressed for a record minted this calendar year. */
  readonly savedIn?: string
  /** On a plan that holds a spending style, the line saying the record was ranked without it (U10's second read, D-W4). */
  readonly ranked?: string
}

export interface StrategiesNotice {
  readonly kind: 'stale' | 'unavailable' | 'held' | 'waiting'
  readonly heading?: string
  readonly lines: readonly string[]
}

export interface GoalChoice {
  readonly id: RecommendationGoal
  readonly label: string
  readonly gloss: string
}

export interface StrategiesAsk {
  readonly sentence: string
  readonly legend: string
  /** The goal picker's lead: only on an on-track, over-funded or borderline raw outcome. */
  readonly lead?: string
  readonly goals: readonly GoalChoice[]
  readonly goal: RecommendationGoal | undefined
  /** The heirs' bracket, beside the picker for leave-more only (pay-less-tax never reads it: no hollow control). */
  readonly bracket?: { readonly label: string; readonly help: string; readonly items: readonly { readonly value: string; readonly label: string }[]; readonly value: string }
  /** A refused solve's reason, above Find (no pre-tax money; an incomplete answer). */
  readonly steer?: { readonly kind: 'no-pretax' | 'unready'; readonly words: string }
  readonly find: {
    readonly label: string
    /** Held: Find is pressable (it answers with this reason) but starts nothing. `no-pretax`: the steer's own words (a
     *  press would only refuse again; a plan edit re-derives the refusal and clears it, `memoryModel`'s self-healing). */
    readonly held?: {
      readonly kind: 'goal' | 'answer' | 'no-pretax'
      readonly words: string
      /** The answer waits on facts: `words` again as the missing-facts view, drawn in the words' place with a door on
       *  each name a drawer answers (a pressed Find still speaks `words`). */
      readonly missing?: MissingFactsView
    }
    readonly cost: string
  }
}

export interface StrategyRow {
  readonly role: 'winner' | 'runner-up' | 'baseline'
  readonly name: string
  readonly levers: readonly string[]
  /** The arm's seed-B figure, printed (`~$4,240,000`): the hero's statistic in the hero's dialect. */
  readonly value: string
  /** 0 is the best displayed value for the goal (`--blue-ink`, white text), 1 and 2 lighter (stone-900 text). */
  readonly shade: 0 | 1 | 2
  readonly nearTie?: string
  /** The runner-up's figure beats the recommended one's in the goal's direction: why it still ranks second. */
  readonly note?: string
}

export interface StrategiesList {
  readonly caption: string
  readonly strategyHeading: string
  readonly valueHeading: string
  readonly rows: readonly StrategyRow[]
  readonly others?: string
}

export interface WinnerKeep {
  readonly label: string
  readonly noDollarRegister: boolean
  readonly hint: string
}

export interface WinnerView {
  readonly badge: string
  readonly mode: 'active' | 'no-change'
  readonly hero: string
  /** "(average across futures)", beside a figure only. */
  readonly average?: string
  readonly nameplate: string
  readonly skew?: string
  readonly qualifier?: string
  readonly compared: string
  readonly leversLabel: string
  readonly chips: readonly string[]
  readonly sentence?: string
  readonly grade?: { readonly word: string; readonly signal: GradeSignalState }
  readonly notes: readonly string[]
  readonly withheld?: { readonly heading: string; readonly reasons: readonly string[]; readonly coupling: string }
  readonly runnerUp?: { readonly summary: string; readonly why: string }
  readonly keep?: WinnerKeep
  readonly status?: { readonly kind: 'saving' | 'saved'; readonly words: string }
  readonly refused?: { readonly heading: string; readonly body: string }
  readonly tryIt?: { readonly label: string }
  readonly list?: StrategiesList
  /** On a plan whose answer reads its spending style: this strategy's count and your plan's, each with the style, without it and
   *  with what the style takes off spending ({@link styledCounts}). An active card's alone. */
  readonly styled?: StyleTableView
}

export interface StrategiesView {
  readonly title: string
  readonly record?: RecordFace
  readonly notice?: StrategiesNotice
  readonly calculating?: { readonly sentence: string; readonly label: string }
  readonly winner?: WinnerView
  readonly ask?: StrategiesAsk
  /** The re-pick door beside a Winner card ("Change the goal"), which shows the empty state again. */
  readonly repick?: { readonly label: string }
  readonly disclosures: readonly RecommendationDisclosure[]
  /** The footnote row: the shape disclosure and, where no state-tax disclosure already speaks, the state clause. */
  readonly footnotes: readonly string[]
}

/** The plan holds a saved strategy: its card is drawn, or it waits for a working couple's first date. */
export const holdsSaved = (v: StrategiesView): boolean => v.record !== undefined || v.notice?.kind === 'waiting'

export interface StrategiesInput {
  readonly snapshot: MemoryModelSnapshot
  /** The picks held on the page until Find writes them (a pick never demotes a standing solve by itself). */
  readonly picked: { readonly goal: RecommendationGoal | undefined; readonly heirBracket: number }
  readonly save: RecommendationSaveView
  readonly record?: { readonly status: SavedRecommendationStatus; readonly record: SavedRecommendationV3 }
  /** The disk holds a saved strategy that can't be judged until a working couple's first date lands (`firstDateComing`). */
  readonly recordWaiting?: boolean
  readonly readOnly: boolean
  readonly todayEpochDay: number
  readonly wallCalendarYear: number
  /** The re-pick door was pressed: the empty state shows under the Winner card. */
  readonly repick: boolean
  /** The committed answer's rows (gap 6's KTD11): the Winner card names the years a line plan fills to its line. Absent
   *  or null: the line alone. */
  readonly committedRows?: CommittedPlanRows | null
  /** {@link styledCounts}, where the plan's answer reads its style and the card is active; every line that spoke of the page's
   *  figures then leaves its table out. `ruleClause` must be `strategiesRuleScope`'s form for it. */
  readonly styled?: { readonly rule: string; readonly table: StyleTableView }
  /** R23's line (gap 9's U9), where the plan holds a spending style: every strategy is ranked on your plan with spending
   *  as entered (KTD10). Printed with a Winner card or a record card, the page's figures. Null or absent with none. */
  readonly ruleClause?: string | null
}

/**
 * THE WINNER CARD'S COUNTS WITH THE STYLE: this strategy beside your plan, off Probability's own reading of the two
 * (`pickBesidePlan`), at the year the answer itself gives. The one place on the page a figure holds the style: the ranking, the
 * dollars and the card's own counts stay as entered, and nothing is ranked by these. `slotView`: the slot that ran the pick with
 * the style kept; `answer`: the committed one, never the search's own (`strategyAnswerOf`), whose year is the entered one.
 */
export function styledCounts(answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }>, reading: StyledReading, slotView: WhatIfSlotView | null): { readonly rule: string; readonly table: StyleTableView } {
  const rule = styleName(reading.style)
  const { draft, style } = reading
  const plan = { draft, style, base: 'plan', startCalendarYear: draft.startCalendarYear } as const
  // The slot learns of a new answer only at its next ask, after paint: a run of another answer waits, as an updating one does.
  const view = slotView?.kind === 'shown' && slotView.many.kind === 'ready' && slotView.many.answerKey !== answerKey(answer) ? null : slotView
  const pick = pickBesidePlan(answer, view)?.pick ?? null
  const waiting = view === null || (view.kind === 'shown' && (view.many.kind === 'loading' || (view.many.kind === 'ready' && view.many.updating)))
  const entered = pick?.entered ?? (!waiting && view?.kind === 'shown' && view.many.kind === 'ready' ? view.many.value.whatIf : null)
  return {
    rule,
    table: {
      label: slots.taxStratStyledTitle(rule),
      heads: { row: copy.taxStratStyledHead, with: slots.stressTableWith(rule), without: copy.stressTableWithout, cost: copy.stressTableCost },
      rows: [
        { id: 'pick', name: copy.taxStratStyledPick, detail: '', ...styleCells({ half: pick === null ? null : { kind: 'read', pair: pick }, entered, waiting }, plan) },
        { id: 'plan', name: copy.stressBaseline, detail: '', ...styleCells({ half: { kind: 'read', pair: reading }, entered: reading.entered, waiting: false }, plan) },
      ],
      notes: [
        ...(pick === null && !waiting ? [slots.taxStratStyledUnread(rule)] : []),
        ...lowerNote([...(pick === null ? [] : [pick]), reading], rule, draft.startCalendarYear),
        ...(reading.kind === 'working' ? [slots.taxStratStyledStop(draftStopTimes(draft, reading.stop.offsetYears), reading.stop.found)] : []),
      ],
    },
  }
}

// ── The pieces ──────────────────────────────────────────────────────────────────────────────────────────────────

const GOAL_LABEL: Record<RecommendationGoal, CopyKey> = { 'leave-more': 'goalLeaveMoreLabel', 'pay-less-tax': 'goalPayLessTaxLabel' }
const GOAL_GLOSS: Record<RecommendationGoal, CopyKey> = { 'leave-more': 'goalLeaveMoreGloss', 'pay-less-tax': 'goalPayLessTaxGloss' }

/** The heirs' bracket ladder: the shipped federal ordinary rates (the assumption panel's own ladder, derived the same
 *  way, never re-typed). */
export const HEIR_BRACKET_ITEMS: readonly { readonly value: string; readonly label: string }[] = ordinaryBracketsMFJ.value.map((b) => ({
  value: String(b.rate),
  label: slots.assumptionHeirBracketOption(formatBracketPercent(b.rate)),
}))

export const DEFAULT_HEIR_BRACKET = solverAssumedHeirBracket.value

/** The goal picker's lead premise (the old GoalPicker's verdict gate, on the RAW triple: Act 6 · RC4's ruling): a
 *  positive list, so a new outcome state falls to silence. The lead claims nothing about the plan since 2026-12-23
 *  (it said the basics were covered, false on a borderline answer too), so this gate no longer guards a claim. */
export function goalLeadPremiseHolds(answer: MemoryModelSnapshot['answer']): boolean {
  const raw = rawDisplayed(answer)
  return raw !== null && (raw.outcomeState === 'on-track' || raw.outcomeState === 'over-funded' || raw.outcomeState === 'borderline')
}

const REFUSAL_WORDS: Readonly<Record<RecommendationSaveRefusal, { readonly heading: string; readonly body: string }>> = {
  'record-invalid': { heading: copy.recommendSaveRefusalRecordInvalidHeading, body: copy.recommendSaveRefusalRecordInvalidBody },
  write: { heading: copy.recommendSaveRefusalWriteHeading, body: copy.recommendSaveRefusalWriteBody },
  'recovery-locked': { heading: copy.recommendSaveRefusalRecoveryLockedHeading, body: copy.recommendSaveRefusalRecoveryLockedBody },
}

/** The hero in the goal's words, beside its figure (plan RC8, held to critique 2): leave-more's bequest; pay-less-tax's
 *  all-in cost on a run that priced health premiums, else income tax alone (the hero's two shipped arms). The
 *  no-dollar register keeps the compose reassurance, with no figure. Read by the Summary tab's key-metric column too,
 *  so the bars and the hero speak one sentence (insight 099). */
export function heroWords(view: RecommendedView, healthcarePriced: boolean): { readonly hero: string; readonly average?: string } {
  const figure = view.grade.deltaFigure
  if (view.mode === 'no-change' || figure === undefined) return { hero: view.grade.heroLine }
  const hero =
    view.goal === 'leave-more'
      ? slots.taxStratHeroLeaveMore(figure)
      : healthcarePriced
        ? slots.taxStratHeroPayLessTax(figure)
        : slots.taxStratHeroPayLessTaxUnpriced(figure)
  return { hero, average: view.workingNotes !== undefined ? copy.taxStratHeroMiddle : copy.taxStratHeroAverage }
}

/** The ranked list's value heading: what the figure counts, per goal and the run's health pricing. */
export function metricWords(goal: RecommendationGoal, healthcarePriced: boolean): string {
  if (goal === 'leave-more') return copy.taxStratMetricLeaveMore
  return healthcarePriced ? copy.taxStratMetricPayLessTax : copy.taxStratMetricPayLessTaxUnpriced
}

/** An arm's printed figure: the hero's statistic in the hero's own ruler (`formatDeltaDollar`), so a row, a Summary
 *  bar and the hero's delta never speak two dialects. */
export const armFigure = (statistic: number): string => slots.taxStratValue(formatDeltaDollar(statistic))

/** An arm's levers in words: its withdrawal order's shipped label, then its conversion. Your plan today's own conversion
 *  is its amount alone, exactly as entered (`taxStratRothRowOwn`): its window is never quoted, since the household's own
 *  years ride unscreened and could name years nothing was priced over. A compared strategy's grid amount is rounded down
 *  (`formatActionableDollar`'s rail law) with its years, and its first year where that is later than the plan's own: with
 *  someone still working a window opens at the year work stops or at 65, and the two could print alike. */
export function armLevers(arm: SolveArm, isBaseline: boolean, startCalendarYear: number): readonly string[] {
  const order = copy[WINNER_STRATEGY_KEY[arm.policy]]
  const c = arm.conversion
  if (c === null) return [order, copy.taxStratNoConversion]
  // A list of stretches (only ever your plan today's own): how many, since a row has no room for each one's figure.
  if (isRothStretches(c)) return [order, slots.taxStratRothRowStretches(rothStretches(c).length)]
  // A line plan (gap 6's KTD11; only ever your plan today's own): its line, never an amount and never its years in a row.
  if (isRothLinePlan(c)) return [order, slots.taxStratRothRowLine(conversionLineName(c.line))]
  if (isBaseline) return [order, slots.taxStratRothRowOwn(formatEnteredDollar(c.annualAmountReal))]
  return [order, slots.taxStratRothRow(formatActionableDollar(c.annualAmountReal), c.years, c.startYearOffset > 0 ? startCalendarYear + c.startYearOffset : undefined)]
}

/** The three rows (winner, runner-up, baseline; a runner-up that IS the baseline is one row), their shades by the
 *  displayed value, and the line counting the rest. Active mode only (the caller's gate).
 *
 *  The figures are seed-B means; the ranking is survival first, then seed-A means (`select.ts`), so the runner-up can
 *  PRINT a better figure than the recommended strategy. That row then says why it still ranks second, in a reason true
 *  on every crown (`recRunnerUpAheadHere`: ranked on a separate set of futures, ahead there or too close to split), so a
 *  darker runner-up never reads as a contradiction (the old chart's honesty gate, `runnerUpVizFor`, did the same by
 *  drawing nothing). A baseline ahead of the winner is the no-dollar register, which shows no list, unless the winner lasts in more
 *  futures: then the hero says that, and what it costs.
 *
 *  THE BASELINE'S TWIN. For a household with no conversion on a searched order, the roster holds its plan twice: the
 *  injected baseline and the grid's (or conventional) conversion-0 point for the same order. They score identically and
 *  the stable sort puts the twin just before the baseline, so a twin is never counted as "another strategy ranked above
 *  your plan today", and a twin runner-up is the one "Your plan, the runner-up" row. The test is the solve's own
 *  (`@engine/solver/planToday` `isBaselinePlan`, the one home the no-conversion comparator's `isPlanToday` reads too). */
export function rankedList(payload: SolveRecommendation, healthcarePriced: boolean, startCalendarYear: number): StrategiesList {
  const baseline = payload.noActionBaseline
  const working = payload.oddsTrade !== undefined
  const figures = shownFigures(payload)
  // A near-tie: a coin-flip grade whose named driver is the sampling-noise sentinel AND whose shown pair is inside the
  // noise on some B-family member (`memberMargins` is the winner over the runner-up; a member not beyond its band). Keyed
  // on the pair the rows show (insight 099): a coin-flip from the conversion demotion alone, every member of the pair
  // beyond its band (a pair once tagged here read 5.8 to 6.7 SE apart, council wf_61a00a4d-cc4), is a close call against
  // a plan that converts nothing, not a pair "too close to call"; the grade's hinge line says that one, naming the
  // plan it read and the cause, never a tie or a direction (`hingeNote`, council wf_be96737b-9a7). On the survival
  // grade axis (a plan that is not over-funded) the call is on the odds, not on the dollar figures beside it, so it says so.
  // With someone still working the two sit inside the quarter point by the rule itself, so no tie tag: the counts say it.
  const nearTie =
    !working &&
    payload.grade?.grade === 'coin-flip' &&
    payload.namedDriver === 'sampling-noise-near-tie' &&
    payload.grade.memberMargins.some((m) => !m.beyondBand)
  const nearTieWords = payload.gradeStatistic === 'survival' ? copy.taxStratRowNearTieOdds : copy.taxStratRowNearTie
  // The baseline's twin (the docstring above): the solve's own test (`planToday.ts`), bound to this list's baseline.
  const isBaselinePlan = (id: string): boolean => isPlanTodayId(id, baseline)
  const runnerUpIsBaseline = payload.runnerUp !== undefined && isBaselinePlan(payload.runnerUp.id)
  const runnerUp = payload.runnerUp !== undefined && !runnerUpIsBaseline && payload.runnerUp.id !== payload.winner.id ? payload.runnerUp : undefined
  const arms: { readonly role: StrategyRow['role']; readonly arm: SolveArm; readonly name: string }[] = [
    { role: 'winner', arm: payload.winner, name: copy.taxStratRowWinner },
    ...(runnerUp !== undefined ? [{ role: 'runner-up' as const, arm: runnerUp, name: copy.taxStratRowRunnerUp }] : []),
    { role: 'baseline', arm: baseline, name: runnerUpIsBaseline ? copy.taxStratRowBaselineRunnerUp : copy.taxStratRowBaseline },
  ]
  // The shades follow the DISPLAYED figure (two arms that print the same figure share one shade), best for the goal first.
  const higherIsBetter = payload.goal === 'leave-more'
  const figureOf = (role: StrategyRow['role']): number => (role === 'winner' ? figures.winner : role === 'baseline' ? figures.baseline : figures.runnerUp!)
  const shown = arms.map((a) => ({ ...a, figure: figureOf(a.role), value: armFigure(figureOf(a.role)) }))
  const distinct = [...new Map(shown.map((a) => [a.value, a.figure])).entries()].sort((x, y) => (higherIsBetter ? y[1] - x[1] : x[1] - y[1]))
  const shadeOf = (value: string): 0 | 1 | 2 => {
    const i = distinct.findIndex(([v]) => v === value)
    if (i <= 0) return 0
    return i === distinct.length - 1 ? 2 : 1
  }
  const winnerValue = shown[0]!.value
  const beatsWinner = (a: (typeof shown)[number]): boolean =>
    a.value !== winnerValue && (higherIsBetter ? a.figure > figures.winner : a.figure < figures.winner)
  const rows: StrategyRow[] = shown.map((a) => ({
    role: a.role,
    name: a.name,
    levers: armLevers(a.arm, a.arm.id === baseline.id, startCalendarYear),
    value: a.value,
    shade: shadeOf(a.value),
    ...(nearTie && (a.role === 'winner' || a.role === 'runner-up' || (runnerUpIsBaseline && a.role === 'baseline')) ? { nearTie: nearTieWords } : {}),
    ...(a.role === 'runner-up' && beatsWinner(a) ? { note: working ? slots.taxStratRunnerUpAheadWorking() : slots.recRunnerUpAheadHere(higherIsBetter) } : {}),
  }))
  // The rest, counted: `rankedIds` is best-first and the runner-up is always second, so an unshown candidate ranked
  // before your plan today sits between the runner-up and it. Where any does, the line says both counts. The baseline's
  // twin is the same plan as your plan today, so it is never counted as another strategy.
  const shownIds = new Set(arms.map((a) => a.arm.id))
  const baselineAt = payload.rankedIds.indexOf(baseline.id)
  const unshown = payload.rankedIds.flatMap((id, i) => (shownIds.has(id) || isBaselinePlan(id) ? [] : [i]))
  const above = baselineAt < 0 ? 0 : unshown.filter((i) => i < baselineAt).length
  const others = unshown.length === 0 ? undefined : above > 0 ? slots.taxStratOthersAbove(above, unshown.length - above) : slots.taxStratOthers(unshown.length)
  return {
    caption: working ? copy.taxStratListCaptionMiddle : copy.taxStratListCaption,
    strategyHeading: copy.taxStratListStrategy,
    valueHeading: metricWords(payload.goal, healthcarePriced),
    rows,
    ...(others !== undefined ? { others } : {}),
  }
}

/** How many different strategies the ranking holds: your plan once, though the roster can hold it twice ({@link rankedList}'s
 *  twin). The list's rows and the closing line's others add to it. */
const comparedCount = ({ rankedIds, noActionBaseline }: SolveRecommendation): number => rankedIds.filter((id) => !isPlanTodayId(id, noActionBaseline)).length + 1

function recordFace(input: StrategiesInput): RecordFace | undefined {
  if (input.record === undefined) return undefined
  const card = savedRecordCardView(input.record.status, input.record.record, input.todayEpochDay, savedRecordCopyFor(input.snapshot.draft))
  const holds = card.standing.kind === 'holds'
  return {
    heading: card.heading,
    standing: holds ? 'holds' : 'superseded',
    lead: holds ? (card.standing.clauses[0] ?? copy.recommendRecordHolds) : input.snapshot.draft.forOne !== undefined ? copy.taxRecordSupersededOne : copy.recommendRecordSuperseded,
    causes: holds ? [] : card.standing.clauses,
    ...(card.savedIn !== undefined ? { savedIn: card.savedIn } : {}),
    ...rankedLine(input.snapshot.draft),
  }
}

/** The empty state's picker and its Find button. Exported for its tests alone. */
export function askFor(input: StrategiesInput): StrategiesAsk {
  const { snapshot, picked } = input
  const anchor = answerPlanClock(snapshot, input.wallCalendarYear)
  const elevated = selectElevatedAnswer(snapshot, () => undefined, anchor)
  const answerReady = elevated.kind === 'spine' && elevated.view.kind === 'reading'
  const answer = snapshot.answer
  // Only a run in flight is "being worked out"; idle and missing facts are the fallback, which names what it waits for
  // (the pinned box's own words, plan 4.0's fallback state), never a promise that something is under way.
  const answerWorking = answer.kind === 'pending' || (elevated.kind === 'spine' && elevated.view.kind === 'pending')
  const solve = snapshot.solve
  const noPretaxWords = snapshot.draft.enteredAccounts.some(isInheritedAccount) ? copy.recommendNoPretaxInheritedNote : copy.recommendNoPretaxNote
  // With someone still working a solve runs at the year work stops, so it waits for the final date on these very inputs.
  const working = isDateRoute(snapshot.draft)
  const ready = working ? dateStandingOf(snapshot) === 'settled' : answerReady
  // A held date outlives a failed run and a cleared fact, where nothing is being worked out.
  const coming = working ? firstDateComing(snapshot) || (dateStandingOf(snapshot) === 'held' && (snapshot.refiguring || answer.kind === 'date')) : answerWorking
  const blockedWords = solve.kind !== 'blocked' ? undefined : solve.gap === 'no-pretax' ? noPretaxWords : solve.gap === 'no-roth-years' ? copy.recommendNoRothYearsNote : undefined
  const held: StrategiesAsk['find']['held'] =
    picked.goal === undefined
      ? { kind: 'goal', words: copy.goalPickerConfirmBlocked }
      : !ready
        ? { kind: 'answer', ...(coming ? { words: copy.taxStratAnswerWaiting } : elevated.kind === 'fallback' ? pinnedPageWords(snapshot, input.wallCalendarYear, input.readOnly) : { words: copy.recommendSpineUnreadyNote }) }
        : blockedWords !== undefined
          ? { kind: 'no-pretax', words: blockedWords }
          : undefined
  const steer: StrategiesAsk['steer'] =
    blockedWords !== undefined
      ? { kind: 'no-pretax', words: blockedWords }
      : solve.kind === 'blocked' && solve.gap === 'spine-unready' && held?.kind !== 'answer'
        ? { kind: 'unready', words: copy.recommendSpineUnreadyNote }
        : undefined
  return {
    sentence: copy.taxStratAsk,
    legend: copy.goalPickerTitle,
    ...(goalLeadPremiseHolds(answer) ? { lead: copy.goalPickerIntro } : {}),
    goals: RECOMMENDATION_GOALS.map((g) => ({ id: g, label: copy[GOAL_LABEL[g]], gloss: copy[GOAL_GLOSS[g]] })),
    goal: picked.goal,
    ...(picked.goal === 'leave-more'
      ? {
          bracket: {
            label: copy.assumptionHeirBracketLabel,
            // Never chosen yet: the shown rate is the tool's own starting figure, and says so (the line the facts page
            // carried until RC13b; the heirs' bracket's one home is this picker).
            help:
              snapshot.draft.heirBracket === undefined && picked.heirBracket === DEFAULT_HEIR_BRACKET
                ? `${copy.assumptionHeirBracketHelp} ${slots.taxStratHeirDefault(formatBracketPercent(DEFAULT_HEIR_BRACKET))}`
                : copy.assumptionHeirBracketHelp,
            items: HEIR_BRACKET_ITEMS,
            value: String(picked.heirBracket),
          },
        }
      : {}),
    ...(steer !== undefined ? { steer } : {}),
    find: { label: copy.taxStratFind, ...(held !== undefined ? { held } : {}), cost: copy.recommendRecordReopenCost },
  }
}

function winnerFor(input: StrategiesInput, view: RecommendedView, payload: SolveRecommendation, healthcarePriced: boolean, lines: WorkingPickLines | undefined): WinnerView {
  const { save, readOnly, record } = input
  const { hero: plainHero, average } = heroWords(view, healthcarePriced)
  const action = view.winnerAction
  const g = view.grade
  const keep: WinnerKeep | undefined =
    !readOnly && save.kind === 'offer'
      ? { label: copy.snapshotRecKeep, noDollarRegister: view.mode === 'no-change', hint: save.route === 'ceremony' ? copy.recommendSaveHintCeremony : copy.recommendSaveHintUpdate }
      : undefined
  const status = save.kind === 'saved' ? { kind: 'saved' as const, words: copy.recommendSaveSavedBadge } : save.kind === 'saving' ? { kind: 'saving' as const, words: copy.recommendSavePending } : undefined
  // Try it only once the disk carries THIS recommendation as current (the rail runs a saved record only, RC3's rule).
  const tryIt = save.kind === 'saved' && record !== undefined && record.status.current && recommendationBundle(record.record) !== null ? { label: copy.snapshotRecTry } : undefined
  const { styled } = input
  /** The card's own counts are as entered: said, once a table beside them gives the counts with the style. */
  const counts = (s: string | undefined): string | undefined => (s === undefined || styled === undefined ? s : slots.taxStratCountsWithout(styled.rule, s))
  // An active card with no dollar figure leads on more futures (`heroWords`), which the table may not show with the style.
  const hero = styled !== undefined && view.mode === 'active' && g.deltaFigure === undefined ? slots.taxStratHeroWithout(styled.rule, plainHero) : plainHero
  const sentence = action !== undefined ? [action.orderGloss, action.conversionLine, action.conversionNote].filter((s): s is string => s !== undefined).join(' ') : undefined
  return {
    badge: copy.taxStratWinner,
    mode: view.mode,
    hero,
    ...(average !== undefined ? { average } : {}),
    nameplate: view.baselineNameplate,
    ...(view.skew !== undefined ? { skew: view.skew.medianQuote } : {}),
    ...(g.deltaQualifier !== undefined ? { qualifier: g.deltaQualifier } : {}),
    compared: slots.taxStratCompared(comparedCount(payload)),
    leversLabel: copy.taxStratLevers,
    // The winner's levers name what the crowned plan SETS; in the no-change register the hero already says the honest
    // thing, and naming a strategy beside it would be a different, weaker claim (`winnerActionView`'s rule).
    chips: action !== undefined ? armLevers(payload.winner, payload.winner.id === payload.noActionBaseline.id, input.snapshot.draft.startCalendarYear) : [],
    ...(sentence !== undefined && sentence !== '' ? { sentence } : {}),
    ...(g.word !== undefined ? { grade: { word: g.word, signal: g.signalState } } : {}),
    // The no-change card names no strategy, so nothing on it speaks of "this strategy".
    notes: [...(view.mode === 'active' ? [lines?.dates, counts(view.workingNotes?.card), counts(view.countsLine)] : []), g.hingeNote, g.ungradedNote].filter((s): s is string => s !== undefined),
    ...(view.withheldConversion !== undefined
      ? { withheld: { heading: copy.recommendWithheldConversionsHeading, reasons: view.withheldConversion.reasons, coupling: view.withheldConversion.coupling } }
      : {}),
    ...(view.runnerUp !== undefined ? { runnerUp: { summary: copy.recSeeRunnerUp, why: view.runnerUp.why } } : {}),
    ...(keep !== undefined ? { keep } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(save.kind === 'refused' ? { refused: REFUSAL_WORDS[save.reason] } : {}),
    ...(tryIt !== undefined ? { tryIt } : {}),
    ...(view.mode === 'active' && styled !== undefined ? { styled: styled.table } : {}),
    ...(view.mode === 'active' ? { list: rankedList(payload, healthcarePriced, input.snapshot.draft.startCalendarYear) } : {}),
  }
}

// ── The composer ────────────────────────────────────────────────────────────────────────────────────────────────

export function strategiesView(input: StrategiesInput): StrategiesView {
  const { snapshot } = input
  const draft = snapshot.draft
  const { pricedState, healthcarePriced, inheritedHeld, setHeld, forOne } = solveFactsFor(draft)
  const lines = workingPickLines(snapshot, input.styled === undefined ? 'claims' : 'others')
  const solve = snapshot.solve
  const planClock = planClockAnchor(draft.startCalendarYear, input.wallCalendarYear)
  const view = recommendationView(solve, { pricedState, healthcarePriced, inheritedHeld, setHeld, forOne, planClock, committedRows: input.committedRows ?? null })
  // No run built yet prices no state, and that is never "B9 doesn’t work out your state’s income tax" of a state B9 does
  // price: a plan moved to a new year owes last year's income, and a North Carolina couple was told it (2026-12-24).
  const stateClause = composeVerdictStateNote(stateTaxForRun(draft), false, planCountsCare(draft.longTermCareByPerson), spendsFromFirstStop(draft))
  const record = recordFace(input)

  if (view.kind === 'pending') {
    return {
      title: copy.taxStratTopTitle,
      ...(record !== undefined ? { record } : {}),
      calculating: { sentence: copy.recommendPendingLabel, label: copy.taxStratCalculating },
      disclosures: [],
      footnotes: [...(stateClause !== null ? [stateClause] : []), ...(record !== undefined && input.ruleClause != null ? [input.ruleClause] : [])],
    }
  }

  if (view.kind === 'recommended' && solve.kind === 'committed' && solve.payload.kind === 'recommended') {
    const ownRates = ownRatesLineOf(draft)
    const winner = winnerFor(input, view, solve.payload, healthcarePriced, lines)
    const stateNote = composeStrategyStateNote(pricedState, view.disclosures.some((d) => d.id === 'state-tax'), planCountsCare(draft.longTermCareByPerson), spendsFromFirstStop(draft))
    return {
      title: copy.taxStratTopTitle,
      ...(record !== undefined ? { record } : {}),
      winner,
      ...(input.repick ? { ask: askFor(input) } : { repick: { label: copy.recommendRepickCta } }),
      disclosures: view.disclosures,
      footnotes: [
        ...(ownRates !== null ? [ownRates] : []),
        ...(view.grade.shapeNote !== undefined ? [view.grade.shapeNote] : []),
        ...(lines?.stop ?? []),
        ...(view.mode === 'active' ? (view.workingNotes?.scope ?? []).map((s) => (input.styled !== undefined && s === copy.taxStratCountsScope ? copy.taxStratCountsScopeCard : s)) : []),
        ...(lines?.earlyDraw !== undefined ? [lines.earlyDraw] : []),
        ...(stateNote !== null ? [stateNote] : []),
        ...(input.ruleClause != null ? [input.ruleClause] : []),
      ],
    }
  }

  // The year a search would run at, said before Find is pressed.
  const stopAhead = dateStandingOf(snapshot) === 'settled' && snapshot.heldDate !== undefined ? (strategyStopLines(draft, snapshot.heldDate) ?? []) : []
  // Never an invitation to Find beside a saved strategy that is only waiting to be judged.
  if (input.recordWaiting === true) {
    return { title: copy.taxStratTopTitle, notice: { kind: 'waiting', lines: [copy.savedStrategyWaiting] }, disclosures: [], footnotes: [] }
  }

  const notice: StrategiesNotice | undefined =
    view.kind === 'stale'
      ? { kind: 'stale', heading: view.heading, lines: [view.body] }
      : view.kind === 'unavailable'
        ? { kind: 'unavailable', lines: [view.note] }
        : view.kind === 'held'
          ? { kind: 'held', heading: view.heading, lines: view.reasons }
          : undefined
  return {
    title: copy.taxStratTopTitle,
    ...(record !== undefined ? { record } : {}),
    ...(notice !== undefined ? { notice } : {}),
    ask: askFor(input),
    disclosures: [],
    footnotes: [...stopAhead, ...(stateClause !== null ? [stateClause] : []), ...(record !== undefined && input.ruleClause != null ? [input.ruleClause] : [])],
  }
}
