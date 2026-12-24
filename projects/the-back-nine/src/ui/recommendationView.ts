/*
 * src/ui/recommendationView.ts — U16 §S3a: the recommend-second beat's STATES layer (the pure
 * view-model the render consumes).
 *
 * A DOWNSTREAM RENDERER (insight 020): this maps the store's structured `SolveAnswer` — the committed
 * payload's PRE-COMPUTED flags (`noChange`, `surplusRegime`, the grade, the named driver,
 * `skewDisclosure`, `withheldConversionLevers`) — to a fully copy-RESOLVED view, and
 * RE-DERIVES NONE of it (the held-out A-decides / B-displays split is this surface's CRN; every wall
 * below is a corollary). It handles EVERY payload shape (active rec / surplus / no-change / withheld
 * (token + conversion) / refused / mint-failed / unwitnessable / demotion / aborted / the §S1 stale
 * demotion / compute error) — a payload shape without a render is a broken state.
 *
 * FOUR walls this layer enforces (encoded as tests, not conventions):
 *  · Q6 — the DISPLAYED figure is source-checked against what RANKED before any figure is built:
 *    `assertObjectiveMatchesHeadline` runs on the render path; a payload whose seed-B headline disagrees
 *    with the objective on its own distribution routes to a CALM unavailable, never a lying figure. The
 *    seed-A selection score is NEVER read here (it never crosses into a displayed figure — burned/070).
 *  · Q1 — the SURVIVAL context is SOURCE-BOUND to the spine's rendered confidence object BY REFERENCE:
 *    the second beat REUSES it, it NEVER authors a parallel survival claim (no string to desync — the
 *    U11 six-holes class killed at the root). The delta-as-hero is a DELTA (defensible where the level
 *    is not: both arms share the CRN draw, so regime error is common-mode and cancels).
 *  · Q7 — the baseline is NAMED (a static nameplate), never a rendered A↔B residual number (wall #3).
 *  · Q5 — a withheld reason renders TRUE + humane, never a bare "unavailable"; an unclassified reason
 *    fails CLOSED with the generic hold string (wall #6).
 *
 * PURE: strings from copy.ts, figures pre-formatted by money.ts — no clock, no state, no re-derivation.
 */
import { isRothLinePlan, isRothStretches, NEVER_DEPLETED, rothStretches, sameRothConversionPlan, type RothConversionAmountPlan, type DrawdownPolicy, type RecommendationGoal } from '@shared/model'
import { solverSelectionTieZ } from '@engine/constants'
import type { PricedState } from '@engine/constants/stateTax'
import type { WithheldReason } from '@engine/validation/oracleToken'
import type { NoConversionComparator, SolveRecommendation } from '@engine/solver/solve'
import type { SolvePayload, SolveTokenWithheld, SolveUnwitnessable } from '@engine/solver/solveEntry'
import { assertObjectiveMatchesHeadline } from '@engine/solver/objectiveHeadline'
import { isBaselinePlan } from '@engine/solver/planToday'
import type { SolveAnswer, SolvePreconditionGap } from '@store/memoryModel'
import type { ConfidenceStatementView } from './answerView'
import { copy, slots, type CopyKey } from './copy'
import {
  formatAbsoluteDollar,
  formatActionableDollar,
  formatBracketPercent,
  formatDeltaDollar,
  formatEnteredDollar,
} from './money'
import { rothPlanStartFor, type BandPlanClockAnchor } from './bandAnnotations'
import { composeRecStateTaxDisclosure } from './stateTaxDisclosure'
import { conversionLineName, lineEchoWords, lineFillYears, type CommittedPlanRows } from './rothLinePlan'

// ---- the disclosures adjacent to the delta (§S3 "its nets" — R7 on the recommendation surface) ----

/** The closed vocabulary of disclosures the delta rides beside. A DEDICATED registry (not the
 *  draft-keyed `DRAFT_DISPOSITIONS`): each disclosure is a property of the RUN — ss-claim-fixed
 *  unconditional, all-in-scope the goal + the run's BUILT healthcare pricing, state-tax the run's priced
 *  state, aca-slcsp the named driver, heir-bracket the payload's
 *  `heirBracket` — so the ids are keyed by disclosure, not by draft field, and cannot ride `keyof ScenarioDraft`;
 *  this union is the surface's OWN compile-enforced completeness seat set (a new id fails tsc below). */
export type RecommendationDisclosureId =
  | 'ss-claim-fixed'
  | 'inherited-pace'
  | 'set-withdrawals'
  | 'all-in-scope'
  | 'state-tax'
  | 'heir-bracket'
  | 'aca-slcsp'

export interface RecommendationDisclosure {
  readonly id: RecommendationDisclosureId
  /** The humane, hedge-bearing disclosure text (already copy-resolved). */
  readonly text: string
  /** The R7 DISPOSITION metadata (NOT a rendered control): `r7-editable` names a seat whose editable
   *  home exists (heir-bracket); `disclosure` is a held-fixed / by-reference note. BOTH render here as
   *  read-only notes — no inert editing affordance ships on this surface (wall #5).
   *  ⚠️ THE EDITOR IS NOT AND WILL NOT BE INLINE. It shipped 2026-08-14 as the AssumptionPanel
   *  `heir-bracket` seat, which is where the earlier "inline editor lands with its persisted field"
   *  note pointed wrongly: the panel wins on Result.tsx's measured 67–161px breach and on insight
   *  058's one-editor-home rule. `r7-editable` therefore means "an editable home exists SOMEWHERE",
   *  never "render a control right here". */
  readonly disposition: 'r7-editable' | 'disclosure'
}

/** Compile-enforced completeness: EVERY disclosure id maps to a builder that returns its resolved
 *  disclosure or `null` when it does not apply to this payload. A new id fails `tsc` here until its
 *  builder (and its copy) is authored — the R7 "every assumption visible or accounted for" spirit, on
 *  the surface's own closed vocabulary. Pure; strings from copy.ts, the heir-bracket percent pre-formatted.
 *
 *  `pricedState` is the run's OWN priced-state read (`pricedStateForRun`, threaded from Result — never
 *  `draft.retirementState`, insight 081). It rides beside the payload because the solve payload does
 *  not carry retirement state; the state-tax builder is the only consumer today.
 *
 *  `healthcarePriced` is the run's BUILT `overlay.healthcareEnabled` (build spec D7 — threaded from
 *  Result, the same producer-output read as `pricedState`); the all-in scope builder is its only
 *  consumer here, and the pay-less-tax hero arm in `recommendedView` reads the same value. */
const DISCLOSURE_BUILDERS: Record<
  RecommendationDisclosureId,
  (p: SolveRecommendation, pricedState: PricedState | undefined, healthcarePriced: boolean, inheritedHeld: boolean, setHeld: boolean, forOne: boolean) => RecommendationDisclosure | null
> = {
  // Always: the Social Security claim ages are held FIXED (not optimized in the comparison).
  'ss-claim-fixed': (_p, _pricedState, _healthcarePriced, _inheritedHeld, _setHeld, forOne) => ({ id: 'ss-claim-fixed', text: forOne ? copy.taxClaimAgeFixedOne : copy.recDiscSsClaimFixed, disposition: 'disclosure' }),
  // Only on a run that carries an inherited IRA's ledger (the Act 5 plan's U13, KTD21): the solver never searches the
  // pace in version 1, so every candidate keeps the pace set for each inherited IRA. Its head noun is the pace held
  // (insight 140), the Social Security note's own register.
  'inherited-pace': (_p, _pricedState, _healthcarePriced, inheritedHeld) =>
    inheritedHeld ? { id: 'inherited-pace', text: copy.recDiscInheritedPace, disposition: 'disclosure' } : null,
  // Only on a run that carries set withdrawals: they are the household's instruction, so no strategy drops them.
  'set-withdrawals': (_p, _pricedState, _healthcarePriced, _inheritedHeld, setHeld) =>
    setHeld ? { id: 'set-withdrawals', text: copy.recDiscSetWithdrawals, disposition: 'disclosure' } : null,
  // pay-less-tax on a healthcare-PRICED run ONLY (2026-10-05, HIS words): the objective counts income
  // tax + the premiums a strategy can move, and the hero names "health premiums" — this note
  // names the residual the hero cannot (plan cost-sharing is not counted), so "premiums" is never read
  // as out-of-pocket costs. Off on an unpriced run (no premium was counted — the hero's unpriced arm
  // says "tax" only) and off on leave-more (its objective is the bequest, not a cost).
  'all-in-scope': (p, _pricedState, healthcarePriced) =>
    p.goal === 'pay-less-tax' && healthcarePriced
      ? { id: 'all-in-scope', text: p.oddsTrade !== undefined ? copy.recDiscAllInScopeWorking : copy.recDiscAllInScope, disposition: 'disclosure' }
      : null,
  // Priced-state households DROP it (home #5 — `composeRecStateTaxDisclosure` owns the decision and its
  // exhaustive roster gate): the note says an unpriced state's tax is "left out of this comparison", which
  // is FALSE once the run priced their state, and it co-rendered with a spine that had just named that state.
  'state-tax': (_p, pricedState) => {
    const text = composeRecStateTaxDisclosure(pricedState)
    return text === null ? null : { id: 'state-tax', text, disposition: 'disclosure' }
  },
  // leave-more ONLY (mutant b): the assumed heir bracket the after-tax bequest is computed at. An
  // r7-editable SEAT (its editable home is the assumptions surface); the note names the assumed bracket.
  'heir-bracket': (p) =>
    p.goal === 'leave-more' && p.heirBracket !== undefined
      ? { id: 'heir-bracket', text: slots.recDiscHeirBracket(formatBracketPercent(p.heirBracket)), disposition: 'r7-editable' }
      : null,
  // Only when the delta LEANS ON ACA (the named-driver signal): the SLCSP/CSR caveat, by reference.
  'aca-slcsp': (p) =>
    p.namedDriver === 'aca-enhanced-subsidies'
      ? { id: 'aca-slcsp', text: copy.recDiscAcaSlcsp, disposition: 'disclosure' }
      : null,
}

/** The render order (top→bottom beside the delta). Pinned complete against `DISCLOSURE_BUILDERS` by a
 *  test (a new id must be ordered too). */
export const DISCLOSURE_ORDER: readonly RecommendationDisclosureId[] = [
  'ss-claim-fixed',
  // Beside the other held-fixed note: both say what the comparison keeps as entered.
  'inherited-pace',
  'set-withdrawals',
  // The scope note states what the figure counts; the NIIT note that followed it as its exception (the 2026-10-06
  // pre-land Caddie read) left with the surtax build's U5, once the surtax was counted.
  'all-in-scope',
  'state-tax',
  'heir-bracket',
  'aca-slcsp',
]

/** The applicable disclosures for a committed recommendation, in render order. Pure.
 *
 *  `pricedState` is REQUIRED (explicitly `undefined` for not-priced / 'elsewhere' / unbuilt) — not
 *  optional. This whole defect existed because a value that WAS computed (`Result.tsx`'s
 *  `statePricedNote`) was simply never handed down; an optional parameter would rebuild that exact
 *  trapdoor, where forgetting to pass it silently restores the false sentence. `healthcarePriced`
 *  is REQUIRED for the same reason (the run's BUILT `overlay.healthcareEnabled`, build spec D7), and so is
 *  `inheritedHeld` (the run's BUILT `overlay.inheritedIras`, U13: a forgotten flag would drop the held-pace line). */
export function disclosuresFor(
  payload: SolveRecommendation,
  pricedState: PricedState | undefined,
  healthcarePriced: boolean,
  inheritedHeld: boolean,
  setHeld = false,
  forOne = false,
): readonly RecommendationDisclosure[] {
  return DISCLOSURE_ORDER.map((id) => DISCLOSURE_BUILDERS[id](payload, pricedState, healthcarePriced, inheritedHeld, setHeld, forOne)).filter(
    (d): d is RecommendationDisclosure => d !== null,
  )
}

// ---- the grade lockup (Q1: grade word + delta figure + shape note + coin-flip hinge) --------------

export interface RecommendationGradeView {
  /** The humane grade WORD ("B9 is fairly sure which strategy ranks first" / "A close call"; with someone still working, what
   *  was checked and what was not) — `undefined` when the grade could
   *  not be computed (a one-arm set, or the B-floor unmet; the caveat then rides `ungradedNote`), and on a no-dollar card with
   *  someone still working. */
  readonly word: string | undefined
  /** The non-color GRADE SIGNAL state (the {@link GradeSignal} glyph pick) — `confident` / `coin-flip`
   *  from the grade id, `ungraded` when the grade is undefined or checked only part of what chose the pick. The surface reads THIS, never re-deriving
   *  the glyph from the humane word (word + distinct shape + aria — never color alone). */
  readonly signalState: GradeSignalState
  /** The lockup's hero line: the delta-as-hero comparative (active) OR the no-dollar compose
   *  reassurance (no-change/surplus). ONE line, never both. */
  readonly heroLine: string
  /** The formatted delta MAGNITUDE (tabular-nums face at render) — active mode only; the compose
   *  state carries NO figure (never a fabricated dollar hero). */
  readonly deltaFigure: string | undefined
  /** The hero's MEDIAN qualification (the median-advantage increment): when the shown mean advantage
   *  leans on a few strong futures (upside skew), name what the TYPICAL future gains — the median
   *  quote when it carries a display-distinct positive dollar; the "comes out about $Y or more
   *  behind" arm when the typical is MATERIALLY negative (never "little or nothing" flooring a real
   *  loss — review wf_6f89fe6f-35a P2); the no-dollar "little or nothing" arm when the typical sits
   *  under the display step either side of zero. Lives INSIDE
   *  the grade lockup (it qualifies the hero directly and must repaint with it — the cs-swap
   *  crossfade key covers the whole group, so a fresh hero never sits beside a stale qualifier).
   *  `undefined` when there is no hero to qualify, the skew is not upside (downside understates the
   *  shown figure — conservative, quiet), or the median rounds to the hero's own displayed figure. */
  readonly deltaQualifier: string | undefined
  /** The ShapeDisclosure note (the grade's LEVEL rides still-directional methodology substrate) —
   *  present iff `directionalLevel`. LIVE on essentially every real run (corrected 2026-08-20 — this
   *  line said "dormant" while the note rendered): `methodology.productionMarket` +
   *  `methodology.survivorSpendingRatio` are directional substrate the pinning walk consumes
   *  whenever the run carries the default bytes. */
  readonly shapeNote: string | undefined
  /** The coin-flip HINGE — names WHAT the close call hinges on. Since solver 18 the conversion demotion's
   *  line comes first: when the demotion fired and the shown pair clears every band, the call is on whether
   *  to convert at all, and since council wf_be96737b-9a7 the line names the plan that converts nothing the demotion
   *  read and the cause (`NO_CONVERSION_HINGE`, keyed on `payload.noConversionComparator`; the generic hinge where that
   *  field is missing or the plan ranks below the plan today). Otherwise it reads the payload's named driver
   *  (the sampling-noise sentinel renders the sampling-framed hinge, never a fabricated cause). `undefined`
   *  for a `just-do-it` grade. */
  readonly hingeNote: string | undefined
  /** The calm caveat when the grade could not be computed (paired with `word === undefined`). */
  readonly ungradedNote: string | undefined
}

/** The Summary tab's two bars (Act 6 · RC8, Tax → Tax Strategies → Summary): the winner's and the no-action
 *  baseline's seed-B headline statistic, the SAME figure the hero's delta is the difference of (insight 099: the bars
 *  and the hero read one statistic, `headlineStatisticB`). Both goals: the bars print their values and the key-metric
 *  column carries the goal's own hero words, so a shorter recommended bar on pay-less-tax reads as "less", which it is
 *  (the 2026-09-08 omission came from a chart with no printed values and no metric noun; RC8's plan rules the bars back
 *  on both goals). */
export interface RecommendationBars {
  readonly winner: number
  readonly baseline: number
}

/**
 * THE WINNING-PLAN CARD — what the crowned plan actually SETS, control by control (2026-08-05).
 *
 * The gap this closes: `winnerStrategyKey` was computed here and had ZERO render consumers repo-wide,
 * the winner's conversion figures rendered nowhere, and the hero quoted a dollar no sentence explained.
 * Briggsy's 2026-08-03 ruling is NAME IT, NO DOOR — so this is TEXT, resolved here, with no control
 * back into the sequencing/Roth sheets (following one fires `invalidateStaleSolve` and demotes the very
 * card that pointed there).
 *
 * Every string is RESOLVED here, never a key: the surface is a downstream renderer and does not read the
 * payload (insight 020). `conversionLine`/`conversionNote` are `undefined` when neither plan converts —
 * the row does not render rather than saying "none" to a household that has none.
 */
export interface WinnerActionView {
  /** The winning withdrawal order's plain-language name — the sequencing sheet's own shipped
   *  `leverPolicy*` label, never a re-typed strategy name. */
  readonly orderLabel: string
  /** What that order does, in one sentence (`WINNER_STRATEGY_GLOSS`) — third-person by construction, which is also what
   *  keeps it clear of the universal advice-verb gate. */
  readonly orderGloss: string
  /** The crowned conversion schedule, or the take-it-back-out line when the winner converts nothing and
   *  the household does. `undefined` when NEITHER converts (a pure sequencing crown). */
  readonly conversionLine: string | undefined
  /** The replacement clause — present ONLY when both plans convert on different schedules, where the
   *  row would otherwise read as an addition (the crowned conversion REPLACES theirs; `applyCandidate`
   *  strips the base's first). */
  readonly conversionNote: string | undefined
}

/** The committed RECOMMENDATION view — active / surplus / no-change share ONE lockup shape, mode-keyed. */
export interface RecommendedView {
  readonly kind: 'recommended'
  /** `active` = a delta hero shows; `no-change` = the compose reassurance (`noChange`, the crowned plan IS
   *  the household's, OR a seed-B display inversion where the A-crowned winner shows BEHIND the no-action
   *  baseline OR the goal-dollar delta collapses to a formatted $0: a fabricated positive "keeps ~$X more"
   *  (or a "$0 more" hero) is calm-but-wrong, so the render routes to the no-dollar register, winner and
   *  baseline being display-indistinguishable; the last two stay `active` where the money clearly lasts in more futures, which
   *  the hero then says). The grade's `subTenthCollapse` routes nothing (round 3 of
   *  milestone 2's review: it compares winner and runner-up, never the household's plan). */
  readonly mode: 'active' | 'no-change'
  /** The over-funded pivot flag (A and B agree over the ε) — carried for the surface's framing; the
   *  survival context (source-bound below) already carries the honest over-funded reading. */
  readonly surplusRegime: boolean
  /** The chosen goal (the render vocabulary key; never re-decided here). */
  readonly goal: RecommendationGoal
  /** The winning strategy's plain-language label key (the `leverPolicy*` copy the sequencing sheet
   *  already ships — never a re-typed strategy name). */
  readonly winnerStrategyKey: CopyKey
  /** The winning-plan card — what the crowned plan SETS. Present iff `mode === 'active'` AND the plan
   *  clock rode in on the opts (the conversion line speaks a CALENDAR year and there is no honest
   *  fallback for one). `undefined` in the no-change register, where the hero already says the honest
   *  thing and naming a strategy would be a different, weaker claim. */
  readonly winnerAction: WinnerActionView | undefined
  readonly grade: RecommendationGradeView
  /** The survival context, SOURCE-BOUND to the spine's rendered confidence object BY REFERENCE (Q1) —
   *  never authored here. `undefined` on a route with no rendered confidence object (the delta hero +
   *  grade stand alone; still no fabricated survival claim). */
  readonly survivalContext: ConfidenceStatementView | undefined
  /** The baseline nameplate (Q7) — a STATIC label, NO number. */
  readonly baselineNameplate: string
  /** The retained runner-up, one tap down (R23 — retained + reachable; stripping it fails the suite).
   *  `why` is the hedged "why this beat it" TEXT. Its own figure rides the ranked list (`strategiesView.ts`), so
   *  the old winner-vs-runner-up picture retired with `RecommendationViz` (RC8).
   *  `undefined` only for a one-arm rankable set (never in a live solve). */
  readonly runnerUp: { readonly why: string } | undefined
  /** The §S2 leave-more skew disclosure (QUOTES the median as the typical bequest) — present iff a gain shows (never in
   *  NO-CHANGE mode) and the skew is disclosure-worthy (upside AND the rounded median differs from the mean shown). */
  readonly skew: { readonly medianQuote: string } | undefined
  /** The conversion-only WITHHELD hold (Q5) — the sequencing rec ships, conversions named-held with
   *  their true reason(s) + the coupling caveat. Present iff any lever is withheld (dormant today: the
   *  Medicare trend is sourced, so the whole roster ranks — but the render is built for the day it isn't). */
  readonly withheldConversion: { readonly reasons: readonly string[]; readonly coupling: string } | undefined
  /** The disclosures adjacent to the delta (§S3 nets): the state-tax scope, the SS-claim-held-fixed
   *  note, the leave-more heir bracket (r7-editable seat), the ACA SLCSP caveat by reference when the
   *  delta leans on ACA. Compile-enforced complete over `RecommendationDisclosureId`. */
  readonly disclosures: readonly RecommendationDisclosure[]
  /** The Summary tab's two bars ({@link RecommendationBars}). `undefined` in NO-CHANGE mode (which includes a seed-B
   *  display inversion and a delta that formats to $0): the compose reassurance stands alone, never a fabricated
   *  two-bar delta of ~$0 and never a winner-ahead bar the ranking would contradict. */
  readonly bars: RecommendationBars | undefined
  /** With someone still working: the counts of futures behind the pick (D1). Absent with everyone retired. The figures beside
   *  them are the middle future's ({@link shownFigures}), never an average. `card` is one line, so the Winner card keeps its
   *  one frame; `scope` is the rule the pick was chosen by and whose futures these are, for the page's footnotes. */
  readonly workingNotes?: { readonly card: string; readonly scope: readonly string[] }
  /** With everyone stopped working, where the pick leads on the odds alone: the two counts behind the hero. Apart from
   *  {@link workingNotes}, whose presence says the figures are the middle future's; here they are averages. */
  readonly countsLine?: string
}

/** Each shown plan's figure for the goal, in today's dollars: the middle future's with someone still working, which is what
 *  the goal ranked on there (`payload.oddsTrade`), else the average across futures. Every printed figure, bar and
 *  difference of a recommendation reads this, so none can set an average beside a middle. */
export function shownFigures(payload: SolveRecommendation): { readonly winner: number; readonly baseline: number; readonly runnerUp: number | undefined } {
  const t = payload.oddsTrade
  return t !== undefined
    ? { winner: t.pick.middleReal, baseline: t.today.middleReal, runnerUp: t.runnerUp?.middleReal }
    : { winner: payload.winner.headlineStatisticB, baseline: payload.noActionBaseline.headlineStatisticB, runnerUp: payload.runnerUp?.headlineStatisticB }
}

/** How many futures the money lasts in, with the recommended strategy and with your plan, on the second set of futures (the
 *  set every shown figure is from), and whether the strategy's count is ahead. With everyone stopped working the lead must
 *  clear the noise of the pair: the futures where exactly one of the two lasts, against the solver's own quantile. The odds
 *  chose the winner there by any edge at all, and an edge of a few futures is a tie
 *  (`docs/decisions/survival-tie-tolerance.md`, its known cost), which no line may call more. */
function lastingCounts(payload: SolveRecommendation): { readonly pick: number; readonly today: number; readonly futures: number; readonly ahead: boolean } {
  const t = payload.oddsTrade
  if (t !== undefined) return { pick: t.pick.lasting, today: t.today.lasting, futures: t.futures, ahead: t.pick.lasting > t.today.lasting }
  const lasts = payload.winner.distributionB.depletionYears.map((y) => y === NEVER_DEPLETED)
  const today = payload.noActionBaseline.distributionB.depletionYears.map((y) => y === NEVER_DEPLETED)
  const only = lasts.filter((x, i) => x && today[i] === false).length
  const onlyToday = lasts.filter((x, i) => !x && today[i] === true).length
  return {
    pick: lasts.filter(Boolean).length,
    today: today.filter(Boolean).length,
    futures: lasts.length,
    ahead: only - onlyToday > solverSelectionTieZ.value * Math.sqrt(only + onlyToday),
  }
}

const futuresCount = (n: number): string => n.toLocaleString('en-US')

/** What the quarter-point rule gave up, in counts of futures: the X of 10 rounds every pair it can produce to one number. */
function workingNotesFor(payload: SolveRecommendation): RecommendedView['workingNotes'] {
  const t = payload.oddsTrade
  if (t === undefined) return undefined
  const worse = t.bestOdds.middleReal === t.pick.middleReal ? 'level' : payload.goal === 'pay-less-tax' ? t.bestOdds.middleReal > t.pick.middleReal : t.bestOdds.middleReal < t.pick.middleReal
  const counts = slots.taxStratCounts(futuresCount(t.pick.lasting), futuresCount(t.today.lasting), futuresCount(t.futures))
  const higher = t.bestOdds.id !== t.pick.id && t.bestOdds.lasting > t.pick.lasting
  return {
    card: higher ? `${counts} ${slots.taxStratHigherCount(futuresCount(t.bestOdds.lasting), payload.goal, worse)}` : counts,
    scope: [copy.taxStratRule, copy.taxStratCountsScope],
  }
}

/** The full recommend-second view — every SolveAnswer shape resolved to humane copy + structured flags. */
export type RecommendationView =
  // The ENTRY surfaces (S2 owns their render): named here so the surface has ONE state authority.
  | { readonly kind: 'idle' }
  | { readonly kind: 'blocked'; readonly gap: SolvePreconditionGap }
  | { readonly kind: 'pending' }
  // §S1 invalidation — a fingerprint-changing draft edit demoted a committed rec. Calm status; re-solve
  // INVITED (never auto-re-solved). F-B: ONE coherent card — a `heading` + a `body` (the answer above is
  // current, only the strategy read went stale; TRUE whether the predecessor was held or recommended);
  // the re-open CONTROL is rendered INSIDE the card by the surface (its label pulled at the render).
  | { readonly kind: 'stale'; readonly heading: string; readonly body: string }
  // No honest recommendation could be produced (a refusal / mint-failure / demotion-withhold / compute
  // error / aborted) — ONE calm retry line. `detail` is the MACHINE reason (logging only, never rendered).
  | { readonly kind: 'unavailable'; readonly note: string; readonly detail: string }
  // The honesty-gate HOLD (Q5): the token was WITHHELD (a state certification pending / stale ACA /
  // uncalibrated constant / an un-pinned primary). The REAL reason(s) named, calm-competent, as TEXT.
  | { readonly kind: 'held'; readonly heading: string; readonly reasons: readonly string[] }
  | RecommendedView

// ---- the maps (compile-enforced Records — a new goal / policy / reason fails tsc here) -------------

/** The winning strategy → its plain-language `leverPolicy*` label key. `Record<DrawdownPolicy, …>` is
 *  EXHAUSTIVE: a policy added to the union fails tsc HERE, never silently renders an unnamed strategy. */
export const WINNER_STRATEGY_KEY: Record<DrawdownPolicy, CopyKey> = {
  proportional: 'leverPolicyProportional',
  'taxable-first': 'leverPolicyTaxableFirst',
  'pre-tax-first': 'leverPolicyPreTaxFirst',
  'bracket-fill': 'leverPolicyBracketFill',
  custom: 'leverPolicyCustom',
}

/** The same policy → the card's sentence: its `leverPolicy*Card`, or its `leverPolicy*Help` where that is short enough. A second exhaustive `Record` rather than
 *  a `${key}Help` string concatenation on purpose: concatenation produces a `string`, not a `CopyKey`,
 *  so a renamed or missing gloss would fail at RUNTIME with a blank line instead of at `tsc`. */
/** The ONE resolution of "what is the winning order called" — read by the view field AND by the
 *  winning-plan card, so the card can never name a different strategy than `winnerStrategyKey` does. */
const winnerStrategyKeyFor = (payload: SolveRecommendation): CopyKey =>
  WINNER_STRATEGY_KEY[payload.winner.policy]

const WINNER_STRATEGY_GLOSS: Record<DrawdownPolicy, CopyKey> = {
  proportional: 'leverPolicyProportionalCard',
  'taxable-first': 'leverPolicyTaxableFirstCard',
  'pre-tax-first': 'leverPolicyPreTaxFirstCard',
  'bracket-fill': 'leverPolicyBracketFillHelp',
  custom: 'leverPolicyCustomHelp',
}

/** A priced state → its full-name copy key (the existing `stateOption*` labels — never a re-typed name). */
const STATE_NAME_KEY: Record<PricedState, CopyKey> = {
  NC: 'stateOptionNC',
  PA: 'stateOptionPA',
  FL: 'stateOptionFL',
}

/** The grade WORD keys, keyed by the engine's INTERNAL grade id (which never renders — the id maps to
 *  the humane word HERE). `Record<Grade, …>` would import the heavy gradeCalibration; the two-member map
 *  is inlined instead, guarded by the exhaustive `gradeWord` switch below. */

// ---- withheld-reason → humane TEXT (Q5) -----------------------------------------------------------

/**
 * One humane string per {@link WithheldReason} arm — the TRUE reason, named (state / direction / ~August
 * / refusing-to-guess), never a bare "unavailable". An UNCLASSIFIED reason FAILS CLOSED with the generic
 * hold string (wall #6): the render degrades gracefully rather than blank/crash. (The engine's oracleToken
 * shape test forces every classified arm to be handled upstream; this default is the runtime safety net.)
 */
export function withheldReasonText(reason: WithheldReason): string {
  switch (reason.kind) {
    case 'state-certification-pending':
      return slots.recHoldStateCert(copy[STATE_NAME_KEY[reason.state]])
    case 'medicare-trend-unsourced':
      return copy.recHoldTrend
    case 'aca-unverified':
      return copy.recHoldAcaUnverified
    case 'rec-relevant-primary-directional':
      return copy.recHoldPrimaryDirectional
    case 'epsilon-uncalibrated':
      return copy.recHoldEpsilon
    default:
      // Fail CLOSED, humane (Q5): a reason shape this render doesn't recognize shows the generic hold —
      // never a blank, never a bare "unavailable", never a crash in the render path.
      return copy.recHoldGeneric
  }
}

/**
 * The UNWITNESSABLE household's reason line (2026-09-04). Both household classes read the GENERIC hold
 * — an interim by decision: the ranking IS a number we cannot stand behind here (the harness could not
 * witness it), and the frame is the deliberate-decision HOLD, never the "try again" malfunction card
 * (a retry cannot succeed — the vacuity is structural). NEITHER the reason NOR the heading it renders
 * under (`recommendHeldHeading`, shared with the token-withheld and demotion holds) may promise a
 * later answer: "for now", "yet" and "we'd rather wait" stood here until the plain-words pass of
 * 2026-12-23, and none is keepable for a structurally inert household (insight 109). Any
 * key that lands here is added BY NAME to `isMortalityKey`: this arm's readers INCLUDE the already-failing
 * worst moment (`?seed=failing` is the live witness), so the catastrophe net must hold for the worst
 * reader on the key (`recHoldGeneric` joined that net the day this arm shipped, on the same ground).
 * Insight 101 binds the sentence: it must be true across the predicate's WHOLE extension — every
 * route to an unmoved surface (both arms clamped to the same headroom; a household exhausted inside
 * the window; both arms infeasible — `rankingStability.ts` has them in full) — never its poster-child
 * household, and never "your pool can't take the dollars", which is false on that very seed.
 */
export function unwitnessableReasonText(reason: SolveUnwitnessable['reason']): string {
  switch (reason) {
    case 'perturbation-inert':
    case 'perturbation-infeasible':
      return copy.recHoldGeneric
  }
}

// ---- the entry ------------------------------------------------------------------------------------

export interface RecommendationViewOpts {
  /** The spine's rendered confidence object (Q1 source-bind) — REUSED by reference for the survival
   *  context; never re-derived, never a second survival claim. Absent on a route with no confidence
   *  reading (the date route). */
  readonly spineConfidence?: ConfidenceStatementView
  /** The PricedState THIS run priced (`pricedStateForRun`, intakeMap) — `undefined` for not-priced /
   *  'elsewhere' / unbuilt. Drops the state-tax scope note, which is false for a priced household.
   *  Optional HERE (many in-isolation arms drive the view with no draft in hand) but REQUIRED at the
   *  pure composer `disclosuresFor`, which is where the honesty decision actually lands. */
  readonly pricedState?: PricedState
  /** Did THIS run's BUILT overlay price healthcare (`base.overlay.healthcareEnabled` — build spec D7)?
   *  Threaded from Result as `spineMedicarePriced(draft)`, which reads `buildSpineParams`' own overlay —
   *  the exact builder the solve's base is (`solveDispatch.ts` `buildSolveRequest`), so it IS the
   *  solve's built predicate, never a re-derivation from ages or quotes (insight 080/081). It picks the
   *  pay-less-tax hero's arm and gates the all-in scope disclosure: on an unpriced run all-in ≡ income
   *  tax (D5), so naming premiums would claim a count that never ran. UNREACHABLE false from intake
   *  today (the quote pair is a required fact — D7 ⚑ RESOLVED); kept as defence-in-depth.
   *  ABSENT ⇒ the UNPRICED arm (today's shipped words, no scope note) — the `pricedState` precedent:
   *  omitting it keeps the shipped words and claims nothing more. `RecommendationSurface.test.tsx`
   *  pins that Result passes it, so the absent arm cannot become the shipped state by omission. */
  readonly healthcarePriced?: boolean
  /** Does THIS run's BUILT overlay carry an inherited IRA's ledger (`spineInheritedHeld(draft)`, the Act 5 plan's U13)?
   *  It gates the held-pace disclosure. ABSENT ⇒ no such line, the `healthcarePriced` precedent; Tax Strategies and its
   *  Summary tab pass it, and their tests pin that they do. */
  readonly inheritedHeld?: boolean
  /** Does this run carry set withdrawals ({@link solveFactsFor})? It gates the sentence that every strategy keeps them. */
  readonly setHeld?: boolean
  /** A plan for the one of a couple who is left ({@link solveFactsFor}). Absent: a plan for two. */
  readonly forOne?: boolean
  /** The household's plan clock (`planClockAnchor(draft.startCalendarYear, wallCalendarYear)`) — the
   *  ONE derivation, minted by the caller and passed by reference, never re-derived here (this layer
   *  reads no clock). Feeds the winning-plan card's conversion start, which must speak the CALENDAR
   *  year: `startYearOffset` is sim-year-0-indexed and 0 is the plan's BUILD year, so on an aged vault
   *  "starting this year" is simply false (U17 §S1 — the same defect the start-year render was
   *  rejected for). ABSENT ⇒ the card does not render; there is no honest fallback for a year. */
  readonly planClock?: BandPlanClockAnchor
  /** The committed answer's rows (gap 6's KTD11): where the household's plan fills to a line, the Winner card names the
   *  years they fill to it (`rothLinePlan.lineFillYears`). Absent or null: the line alone, no year named. */
  readonly committedRows?: CommittedPlanRows | null
}

/** Map the store's solve channel to the recommend-second view. Pure; every string resolved. */
export function recommendationView(solve: SolveAnswer, opts?: RecommendationViewOpts): RecommendationView {
  switch (solve.kind) {
    case 'idle':
      return { kind: 'idle' }
    case 'blocked':
      return { kind: 'blocked', gap: solve.gap }
    case 'pending':
      return { kind: 'pending' }
    case 'stale':
      return { kind: 'stale', heading: copy.recommendStaleHeading, body: copy.recommendStaleBody }
    case 'compute-error':
      return { kind: 'unavailable', note: copy.recommendUnavailable, detail: solve.reason }
    case 'committed':
      return committedView(solve.payload, opts)
  }
}

/** Dispatch the committed payload — every SolvePayload shape gets a render. */
function committedView(payload: SolvePayload, opts: RecommendationViewOpts | undefined): RecommendationView {
  switch (payload.kind) {
    case 'recommended': {
      // Q6 — the render path calls the objective≡headline guard BEFORE building any figure: a payload
      // whose displayed statistic disagrees with what ranked (a seed-A leak, a wrong-goal figure) routes
      // to a CALM unavailable, never a lying figure (burned/070). We CATCH + degrade — a render must
      // never throw a lockup at the user, and a defect must never surface AS a confident number.
      try {
        assertObjectiveMatchesHeadline(payload)
      } catch (e) {
        return { kind: 'unavailable', note: copy.recommendUnavailable, detail: `objective-headline: ${(e as Error).message}` }
      }
      return recommendedView(payload, opts)
    }
    case 'token-withheld':
      return heldView(payload)
    case 'withheld':
      // The demotion-axis fail-closed withhold → the HUMANE HOLD shape, not the generic card.
      // ⚠️ Two stale premises died here on 2026-08-03. (1) "Unreachable in a live sequencing-only
      // solve" expired 2026-07-19 when Part B went 'trended' and conversions began ranking live.
      // (2) This arm returned the SAME `copy.recommendUnavailable` as `compute-error` and `aborted`
      // — so a household whose winner converts read a card meaning "something broke", with its real,
      // sayable reason discarded into a `detail` string the UI never renders. Fixing the engine's
      // leave-more crash alone would only have converted a crash into that identical generic card,
      // which is why the two halves shipped together.
      return { kind: 'held', heading: copy.recommendHeldHeading, reasons: [copy.recHoldDemotionAxis] }
    case 'refused':
      return { kind: 'unavailable', note: copy.recommendUnavailable, detail: `${payload.reason}: ${payload.detail}` }
    case 'mint-failed':
      return { kind: 'unavailable', note: copy.recommendUnavailable, detail: `${payload.stage}: ${payload.detail}` }
    case 'unwitnessable':
      // THE HARNESS CANNOT WITNESS THIS HOUSEHOLD (2026-09-04) — a DECISION the surface can explain,
      // routed to the humane HOLD like the demotion withhold above. Until this arm existed the
      // household was binned `mint-failed` and read the generic "try again" line: a retry invitation
      // that cannot succeed, because the +1,000 perturbation is inert on it by construction (every
      // path depletes in year 0, so no recorded statistic can respond to any conversion —
      // `?seed=failing`), not transiently.
      // The engine's `detail` stays INTERNAL; the household reads the humane reason only.
      return { kind: 'held', heading: copy.recommendHeldHeading, reasons: [unwitnessableReasonText(payload.reason)] }
    case 'aborted':
      // A superseded solve (the store holds the aborted bin, never commits it) — defensive calm arm.
      return { kind: 'unavailable', note: copy.recommendUnavailable, detail: payload.detail }
  }
}

/** The honesty-gate HOLD (Q5) — the token was withheld; name every true reason as TEXT. */
function heldView(payload: SolveTokenWithheld): RecommendationView {
  return {
    kind: 'held',
    heading: copy.recommendHeldHeading,
    reasons: payload.reasons.map(withheldReasonText),
  }
}

/** A ranked amount plan's sentence (`rothPlanRanked`: it never says a plan they have not adopted has started). */
function rankedWords(plan: RothConversionAmountPlan, planClock: BandPlanClockAnchor): string {
  const start = rothPlanStartFor(planClock, plan.startYearOffset)
  return slots.rothPlanRanked(formatActionableDollar(plan.annualAmountReal), plan.years, start.year, start.passed, plan.startYearOffset === 0)
}

/**
 * The WINNING-PLAN card — ACTIVE register only, and that scoping is the correctness argument itself,
 * not a scope cut. Three of the 2026-08-03 design panel's five problems are settled here by
 * CONSTRUCTION rather than by branching, because ACTIVE mode proves what the winner IS:
 *
 *  ACTIVE ⇒ `noDollar` false ⇒ `payload.noChange` false ⇒ `sameDecumulationPlan(winner, userBaseline)`
 *  false ⇒ THE CROWNED PLAN IS NOT THE HOUSEHOLD'S OWN ⇒ the winner is a GRID arm. Therefore:
 *
 *  ⚠️ THE THIRD STEP HAS A PRECONDITION, AND IT IS NOT STATED IN `select.ts`. `isNoChange` compares
 *  plans ONLY when a user-baseline candidate is in the set; with none it falls back to
 *  `winner.index === conventionalIndex`, under which `noChange === false` does NOT imply the crowned
 *  plan differs from theirs — and this whole proof loses its first link. Two things keep that fallback
 *  off the production path today: `enumerateSolveCandidates` injects the baseline unconditionally, and
 *  the one route that would DROP it (`solve.ts`'s `rankable` filter, when a conversion lever is
 *  withheld) is unreachable because `solveWithMint` evaluates the SAME trend clause FIRST and returns
 *  `token-withheld` before `solve()` runs. **Re-arm that clause without re-checking this and the card
 *  will start flooring a figure the household typed.** (Traced 2026-08-05; two review lenses called it
 *  live, the hop-by-hop trace showed it is not — yet.)
 *
 *  (1) THE AMOUNT IS RAIL-ANCHORED, so `formatActionableDollar`'s unconditional floor is safe — every
 *      grid amount already sits at or under its ACA-cliff / IRMAA-step / bracket-edge rail IN THE RAIL'S
 *      OWN YEAR (its anchor frame: that year's committed income — for an IRMAA point, `magiYear`), and
 *      flooring a monotone metric can only move further under it there. It is NOT a claim about every
 *      window year: a point carrying a `firstCrossingMagiYear` (IRMAA) or a `firstCrossingYear` (ACA cliff,
 *      bracket edge) crosses its rail from that year on (candidates.ts `railAcrossWindow` — the council
 *      wf_71f675da-8cf, then SOLVER_CODE_VERSION 9). Since the yearly yield build's U4 (SOLVER_CODE_VERSION 17) a later
 *      window year's anchor frame holds year 0's real yield as a SKELETON (`solveAnchor.committedIncomeForYear`, KTD8),
 *      so "under its rail in its own year" is exact for year 0 and holds in a later frame only as far as that year's
 *      yield matches year 0's: a later year's balance change can leave the amount a few dollars over its line there.
 *      Scoring runs the full engine, so the miss costs optimality, never correctness. On the household's OWN unscreened
 *      figure that same floor would be a misquote, which is why the two lines quoting THEIR amount use
 *      `formatEnteredDollar` instead (money.ts states the provenance split in full).
 *  (2) THE WINDOW IS HORIZON-CLAMPED and starts at offset 0 (`conversionWindowFor`), so the card can
 *      never quote a length nothing was priced over. The user-baseline arm rides the household's window
 *      UNSCREENED and its `years` has no upper bound anywhere — the codec checks integer ≥ 1 and the
 *      lever field carries no max — so their window is never quoted at all.
 *  (3) `custom` CANNOT REACH THIS CARD. It is excluded from `SEARCHED_POLICIES`, so the only custom
 *      candidate in the set is the injected user baseline; crowning that makes `sameDecumulationPlan`
 *      compare it with ITSELF ⇒ `noChange` ⇒ the no-change register. The first-person radio caption
 *      `leverPolicyCustom` ("My own order") therefore cannot render inside a card whose whole job is
 *      naming the order — no branch to write, no second bucket vocabulary to mint.
 *
 * The no-change register is DELIBERATELY not served: there the hero already says the honest thing
 * ("your plan already does about as well as anything B9 would recommend"), and naming a strategy beside it is a
 * different, weaker claim — plus `mode === 'no-change'` is NOT "the winner is the plan you run" (it
 * also fires on a seed-B display inversion and a $0 collapse, where the crowned plan genuinely
 * differs), so a single register-gated sentence could not be true on all three arms.
 */
function winnerActionView(
  payload: SolveRecommendation,
  noDollar: boolean,
  planClock: BandPlanClockAnchor | undefined,
  committedRows: CommittedPlanRows | null,
): WinnerActionView | undefined {
  if (noDollar || planClock === undefined) return undefined
  // Unreachable by (3). Kept as the belt to that proof's braces and FAILING CLOSED like every other
  // wall on this layer: were the no-change anchoring ever to change underneath us, rendering "My own
  // order" AS the recommendation would be worse than rendering nothing at all.
  if (payload.winner.policy === 'custom') return undefined

  const ours = payload.winner.conversion
  const theirs = payload.noActionBaseline.conversion

  let conversionLine: string | undefined
  let conversionNote: string | undefined
  const drops = theirs !== null && isRothStretches(theirs) ? rothStretches(theirs).length : 0
  // A LINE plan (gap 6's KTD11) is only ever the household's own (the injected baseline): the card names its line and the
  // years the committed rows fill to it, never an amount. A line plan and an amount plan are never the same plan.
  // A LIST of stretches is only ever the household's own too: each stretch in words, and where another plan replaces it, how
  // many go (Apply swaps the whole plan, never one stretch of it).
  if (ours !== null && isRothStretches(ours)) {
    conversionLine = rothStretches(ours)
      .map((s) => {
        if (isRothLinePlan(s)) return lineEchoWords(s, committedRows, { plan: ours, startCalendarYear: planClock.startCalendarYear })
        const start = rothPlanStartFor(planClock, s.startYearOffset)
        return slots.rothPlanEcho(formatEnteredDollar(s.annualAmountReal), start.year, start.passed, s.years)
      })
      .join(' ')
  } else if (ours !== null && theirs !== null && isRothStretches(theirs)) {
    conversionLine = isRothLinePlan(ours) ? lineEchoWords(ours, committedRows) : rankedWords(ours, planClock)
    conversionNote = slots.rothPlanReplacesStretches(drops)
  } else if (theirs !== null && isRothStretches(theirs)) {
    conversionLine = slots.rothPlanTakenOutStretches(drops)
  } else if (ours !== null && isRothLinePlan(ours)) {
    conversionLine = lineEchoWords(ours, committedRows)
    if (theirs !== null && !sameRothConversionPlan(theirs, ours)) {
      conversionNote = isRothLinePlan(theirs)
        ? slots.rothPlanReplacesLine(conversionLineName(theirs.line), lineFillYears(theirs, committedRows))
        : slots.rothPlanReplaces(formatEnteredDollar(theirs.annualAmountReal))
    }
  } else if (ours !== null) {
    // NOT `rothPlanEcho` — the echo describes a schedule the household OWNS, where its passed arm
    // ("started in 2026") is TRUE. This card describes a plan they have never adopted, and with everyone
    // retired every grid conversion anchors at offset 0 = the plan's BUILD year, so that arm fires on EVERY
    // vault more than a year old. `rothPlanRanked` makes no commencement claim on the passed side. With
    // someone still working the window opens at the year work stops or at 65 instead.
    const oursFormatted = formatActionableDollar(ours.annualAmountReal)
    conversionLine = rankedWords(ours, planClock)
    if (theirs !== null && isRothLinePlan(theirs)) {
      // The household's plan fills to a line: an amount always differs from it (`scheduleDiffers` is always true), and
      // the two LOOK different (a line against a figure), so the replacement is always said.
      conversionNote = slots.rothPlanReplacesLine(conversionLineName(theirs.line), lineFillYears(theirs, committedRows))
    } else if (theirs !== null) {
      // FIELD BY FIELD, never through `sameDecumulationPlan`: that helper short-circuits on POLICY
      // before it reads a single conversion field, so a byte-identical conversion under a different
      // withdrawal order would come back "different" and this card would announce a Roth change that
      // is not happening.
      const scheduleDiffers =
        theirs.annualAmountReal !== ours.annualAmountReal ||
        theirs.startYearOffset !== ours.startYearOffset ||
        theirs.years !== ours.years
      // …AND the two amounts must actually LOOK different. The crowned figure floors and theirs renders
      // exact (the provenance split), so a rail-anchored $21,900 against a typed $21,000 renders
      // "~$21,000" TWICE — a sentence announcing a change the reader cannot see, which is the
      // don't-make-them-think law inverted. Source-bound to the DISPLAYED strings, the same discipline
      // `deltaCollapsesToZero` already uses on this layer.
      const theirsFormatted = formatEnteredDollar(theirs.annualAmountReal)
      if (scheduleDiffers && theirsFormatted !== oursFormatted) {
        conversionNote = slots.rothPlanReplaces(theirsFormatted)
      }
    }
  } else if (theirs !== null) {
    // The winner converts nothing and the household does — the recommendation IS the removal. Silence
    // here is the calm-but-wrong reading: on `?seed=health`'s leave-more solve both arms run the SAME
    // withdrawal order, so without this line the card would render only a row saying nothing changed.
    conversionLine = isRothLinePlan(theirs)
      ? slots.rothPlanTakenOutLine(conversionLineName(theirs.line), lineFillYears(theirs, committedRows))
      : slots.rothPlanTakenOut(formatEnteredDollar(theirs.annualAmountReal))
  }

  return {
    // Resolved THROUGH `winnerStrategyKey`'s own map, not beside it — one fact, one source. Reading
    // `WINNER_STRATEGY_KEY` here and on the view field would be two independent lookups of the same
    // thing, free to drift (insight 020's shape, one layer down).
    orderLabel: copy[winnerStrategyKeyFor(payload)],
    orderGloss: copy[WINNER_STRATEGY_GLOSS[payload.winner.policy]],
    conversionLine,
    conversionNote,
  }
}

/** The committed RECOMMENDATION (active / surplus / no-change). */
function recommendedView(payload: SolveRecommendation, opts: RecommendationViewOpts | undefined): RecommendedView {
  const goal = payload.goal
  // no-change is the crowned plan BEING the household's own (plan R25, keyed by plan since 2026-08-03). The grade's
  // `subTenthCollapse` no longer routes here (milestone 2's review, round 3, a P0): it compares the WINNER with the
  // RUNNER-UP, never with the household's plan, so on `?seed=order` (winner and runner-up both 7 of 10) the card said
  // "already on one of the strongest paths" while switching saved ~$45,000 of lifetime tax and premiums and the plan
  // ranked 14th of 77. S4.4's hazard was an unchanged `X of 10` under "just do it"; its own first remedy is "show the
  // finer figure", and the hero IS that figure now, a dollar delta against today's plan. Every case where that dollar
  // would mislead is the inversion and $0 guards' (below), neither of which reads the flag.
  const isNoChange = payload.noChange

  // The A-decides / B-displays INVERSION (wall #1's render corollary, for winner-vs-baseline; the ranked list
  // in `strategiesView.ts` shows the runner-up's own figure): the seed-A-crowned winner can
  // DISPLAY behind the no-action baseline at seed-B on a near-tie (deltaReal's sign contradicts the goal
  // direction — leave-more wants winnerB ≥ baselineB, pay-less-tax the reverse). formatDeltaDollar strips
  // the sign, so a NEGATIVE advantage would render as a fabricated POSITIVE "keeps ~$X more", a
  // winner-ahead bar, and a positive aria — calm-but-wrong wearing the delta's face. On inversion route
  // to the honest no-dollar register (winner and baseline display-indistinguishable; never a fabricated
  // dollar, never a fabricated cause).
  const figures = shownFigures(payload)
  const winnerDisplaysAhead = goal === 'leave-more' ? figures.winner >= figures.baseline : figures.winner <= figures.baseline

  // The DELTA-as-hero (active only) — the goal-dollar DELTA, oriented by goal (the WORD carries
  // direction, so the magnitude reads sign-free). Both arms share the CRN draw, so the delta cancels
  // common-mode regime error (the fiduciary's grounding) — defensible where an absolute level is not.
  // Computed BEFORE the no-dollar decision so the zero-collapse guard can read the ACTUAL hero figure.
  const deltaReal = goal === 'leave-more' ? figures.winner - figures.baseline : figures.baseline - figures.winner

  // The ZERO-COLLAPSE sibling of the inversion (wall #1's second hole): a winner that DISPLAYS ahead
  // with a real survival edge can still carry a seed-B goal-dollar delta under formatDeltaDollar's
  // smallest step — the formatter has NO zero-floor, so it returns '0' and the hero would render
  // "…about $0 more", an absurd active claim (calm-but-wrong wearing the delta's face). Source-bound
  // predicate: test the ACTUAL formatted figure the hero would show, never a re-typed rounding threshold.
  const deltaCollapsesToZero = formatDeltaDollar(deltaReal) === '0'

  // The no-DOLLAR compose register: a true no-change OR a seed-B display inversion OR a delta that
  // formats to zero. All show the "already does about as well" reassurance (`recComposeAlready`) — never
  // a fabricated positive dollar (a fabricated positive, a $0 hero, and a winner-ahead bar the ranking
  // would contradict are all calm-but-wrong).
  const dollarMisleads = !winnerDisplaysAhead || deltaCollapsesToZero
  // With someone still working the pick can owe its place to the odds alone: no better on the goal's figure than your plan
  // today, and lasting in more futures. "Already does about as well" then hides the odds, so it says what it is.
  // The same with everyone stopped working, where the lead has to clear the noise ({@link lastingCounts}).
  const trade = payload.oddsTrade
  const lasting = lastingCounts(payload)
  const moreFutures = !isNoChange && dollarMisleads && lasting.ahead
  const noDollar = isNoChange || (dollarMisleads && !moreFutures)

  const deltaFigure = noDollar || moreFutures ? undefined : formatDeltaDollar(deltaReal)

  // The run's BUILT healthcare pricing (D7). pay-less-tax ranks on lifetime ALL-IN cost (Briggsy's
  // 2026-10-05 ruling), so on a priced run the delta counts premiums and the hero must say so; on an
  // unpriced run all-in ≡ income tax and the hero keeps today's tax-only words (HIS, both arms).
  const healthcarePriced = opts?.healthcarePriced === true

  const heroLine = noDollar
    ? copy.recComposeAlready
    : moreFutures
    ? slots.taxStratHeroMoreFutures(goal, deltaCollapsesToZero ? null : formatDeltaDollar(deltaReal), trade === undefined)
    : goal === 'leave-more'
      ? slots.recDeltaLeaveMore(deltaFigure!)
      : healthcarePriced
        ? slots.recDeltaPayLessTax(deltaFigure!)
        : slots.recDeltaPayLessTaxUnpriced(deltaFigure!)

  // The ShapeDisclosure note — the grade's LEVEL rides still-directional methodology substrate.
  // `directionalLevel` IS composeShapeDisclosure's own predicate (non-empty), inlined to keep the render
  // path free of the simulate-heavy gradeCalibration import. SEAM (ii): source-bound to the payload's
  // OWN `disclosedDirectional` (the token's `mintedOver.disclosedDirectional`, copied on in solve.ts) —
  // the figure and its disclosure land TOGETHER (the hawk phasing law), never from an empty default.
  const directionalLevel = payload.disclosedDirectional.length > 0

  const hinge = payload.grade?.grade === 'coin-flip' ? hingeNote(payload.grade, payload) : undefined
  // Close WITH THE RUNNER-UP only where that pair is inside the noise on some B-family member (`memberMargins` is the winner
  // over the runner-up). A coin-flip whose every member clears its band comes from the conversion demotion alone, a close
  // call with a plan that converts nothing; where that plan ranks below yours no hinge line names it, so the word is plain.
  const closeWithRunnerUp =
    payload.oddsTrade !== undefined &&
    payload.grade?.grade === 'coin-flip' &&
    hinge === undefined &&
    payload.runnerUp !== undefined &&
    payload.grade.memberMargins.some((m) => !m.beyondBand)
  // With someone still working the pick is the best on the middle future's dollars among strategies close on the odds
  // (`select.ts`), and no grade reads that gap: it reads the odds, or the average dollars where nearly every future lasts.
  // So a confident one says what was checked. The no-dollar card shows no strategy and no dollars for it to speak of.
  const checkedPart = payload.oddsTrade !== undefined && payload.grade?.grade === 'just-do-it'
  const checkedWord = noDollar ? undefined : payload.gradeStatistic === 'survival' ? copy.recommendGradeOddsOnly : copy.recommendGradeAverageOnly
  const grade: RecommendationGradeView = {
    word: closeWithRunnerUp ? copy.recommendGradeCoinFlipRunnerUp : checkedPart ? checkedWord : gradeWord(payload.grade?.grade),
    // The confident silhouette speaks for the ranking, which was not checked whole.
    signalState: checkedPart ? 'ungraded' : gradeSignalState(payload.grade?.grade),
    heroLine,
    deltaFigure,
    deltaQualifier: moreFutures ? typicalCostFor(payload, deltaReal) : deltaQualifierFor(payload, deltaFigure),
    shapeNote: directionalLevel ? copy.recGradeNoteShape : undefined,
    hingeNote: hinge,
    ungradedNote: payload.grade === undefined ? copy.recGradeNoteUngraded : undefined,
  }

  const workingNotes = workingNotesFor(payload)
  return {
    kind: 'recommended',
    mode: noDollar ? 'no-change' : 'active',
    surplusRegime: payload.surplusRegime,
    goal,
    winnerStrategyKey: winnerStrategyKeyFor(payload),
    winnerAction: winnerActionView(payload, noDollar, opts?.planClock, opts?.committedRows ?? null),
    grade,
    survivalContext: opts?.spineConfidence,
    baselineNameplate: copy.recommendBaselineNameplate,
    runnerUp: payload.runnerUp !== undefined ? { why: trade !== undefined ? copy.recRunnerUpWhyWorking : copy.recRunnerUpWhy } : undefined,
    // It says what the average hides, for the strategy the card names: the no-dollar card shows no average and names none.
    skew: noDollar ? undefined : skewQuote(payload),
    withheldConversion: withheldConversionView(payload),
    disclosures: disclosuresFor(payload, opts?.pricedState, healthcarePriced, opts?.inheritedHeld === true, opts?.setHeld === true, opts?.forOne === true),
    // The Summary tab's two bars: ACTIVE mode only. No-change, the seed-B display inversion and a $0 collapse show no
    // bars (the inversion would paint the winner AHEAD against the ranking; a $0 collapse would draw a fabricated
    // compare). Both goals since RC8: the bars print their values and the hero's own goal words sit beside them.
    bars: noDollar ? undefined : { winner: figures.winner, baseline: figures.baseline },
    ...(workingNotes !== undefined ? { workingNotes } : {}),
    ...(moreFutures && trade === undefined ? { countsLine: slots.taxStratCounts(futuresCount(lasting.pick), futuresCount(lasting.today), futuresCount(lasting.futures)) } : {}),
  }
}

/** The engine's INTERNAL grade id → the humane grade word. `undefined` grade ⇒ no word (the caveat
 *  rides `ungradedNote`). Exhaustive over the two ids — a new grade fails tsc here. */
function gradeWord(grade: 'just-do-it' | 'coin-flip' | undefined): string | undefined {
  switch (grade) {
    case undefined:
      return undefined
    case 'just-do-it':
      return copy.recommendGradeConfident
    case 'coin-flip':
      return copy.recommendGradeCoinFlip
    default: {
      const _exhaustive: never = grade
      throw new Error(`[recommendationView] unknown grade ${String(_exhaustive)} — declare its humane word`)
    }
  }
}

/** The engine's INTERNAL grade id → the non-color signal-glyph pick. Exhaustive over the two ids + the
 *  undefined (ungraded) case — a new grade fails tsc here. Keeps the glyph choice source-bound to the
 *  grade FLAG, never re-derived from the humane word (which the render must never parse). */
function gradeSignalState(grade: 'just-do-it' | 'coin-flip' | undefined): GradeSignalState {
  switch (grade) {
    case undefined:
      return 'ungraded'
    case 'just-do-it':
      return 'confident'
    case 'coin-flip':
      return 'coin-flip'
    default: {
      const _exhaustive: never = grade
      throw new Error(`[recommendationView] unknown grade ${String(_exhaustive)} — declare its signal glyph`)
    }
  }
}

/** The conversion demotion's hinge lines, one per branch (council wf_be96737b-9a7; insight 147: an exhaustive Record, so
 *  a new branch fails tsc here). Each value takes two `WINNER_STRATEGY_KEY` labels, the comparator's order and the
 *  recommended plan's; the whole lines ignore both. The plan read is: your plan today (or its twin); the recommended order with no conversion, as the
 *  runner-up or not; or another order, as the runner-up or not, with the pair sentence ranked or not by `winnerTwin`. */
type NoConversionHingeBranch =
  | 'plan-today'
  | 'twin'
  | 'runner-up-twin'
  | 'other-order-ranked'
  | 'other-order-unscored'
  | 'runner-up-other-order-ranked'
  | 'runner-up-other-order-unscored'

const NO_CONVERSION_HINGE: Record<NoConversionHingeBranch, (order: string, winnerOrder: string) => string> = {
  'plan-today': () => copy.recGradeNoteHingeNoConversionPlanToday,
  twin: () => copy.recGradeNoteHingeNoConversionTwin,
  'runner-up-twin': () => copy.recGradeNoteHingeNoConversionRunnerUp,
  'other-order-ranked': slots.recGradeNoteHingeNoConversionOtherOrderRanked,
  'other-order-unscored': slots.recGradeNoteHingeNoConversionOtherOrderUnscored,
  'runner-up-other-order-ranked': slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked,
  'runner-up-other-order-unscored': slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored,
}

/** Which line the plan the demotion read takes, or `undefined` for the generic hinge. The plan today comes first (it
 *  never ranks above itself, so `ranksAboveToday` is false there by its definition). Then the council's fallback: a plan
 *  that ranks below the plan today takes the generic hinge (`copy.recGradeNoteHingeGeneric`, its second role), since
 *  naming it would point at a plan placed below the household's own; its "which strategy ranks first" speaks of the shown
 *  pair loosely, the price the council accepted for that case. EXCEPT when the recommended plan IS the plan today
 *  (`winnerIsPlanToday`: a household that converts today and is told to keep doing so): every other plan ranks below it
 *  by construction, so the fallback would always fire and drop "whether to convert at all" for exactly that household
 *  (review F2, 2026-12-03); the branch is chosen as usual. */
function noConversionHingeBranch(c: NoConversionComparator, runnerUpId: string | undefined, winnerIsPlanToday: boolean): NoConversionHingeBranch | undefined {
  if (c.isPlanToday) return 'plan-today'
  if (!c.ranksAboveToday && !winnerIsPlanToday) return undefined
  const isRunnerUp = c.id === runnerUpId
  switch (c.winnerTwin) {
    case 'is-comparator':
      return isRunnerUp ? 'runner-up-twin' : 'twin'
    case 'ranked-below':
      return isRunnerUp ? 'runner-up-other-order-ranked' : 'other-order-ranked'
    case 'unscored':
      return isRunnerUp ? 'runner-up-other-order-unscored' : 'other-order-unscored'
    default: {
      const _exhaustive: never = c.winnerTwin
      throw new Error(`[recommendationView] unknown winnerTwin ${String(_exhaustive)} — declare its hinge line`)
    }
  }
}

/** The coin-flip HINGE — names what the close call hinges on: first (solver 18) the conversion demotion's
 *  line when it fired with the shown pair clear of every band; otherwise the named driver. The sampling-noise
 *  sentinel renders the sampling-framed hinge; a probe name we don't recognize fails CLOSED to the generic
 *  hinge, never a fabricated cause. */
function hingeNote(grade: NonNullable<SolveRecommendation['grade']>, payload: SolveRecommendation): string | undefined {
  // With someone still working the pick and the runner-up sit close on the odds by the rule itself, so "luck could
  // decide which one ranks first" would explain nothing: only a cause that can be named is said. The rule's own lines
  // (`workingNotes`) say how close, in counts.
  const working = payload.oddsTrade !== undefined
  // The conversion demotion with the shown pair clear of the noise (every B-family member of the winner-over-runner-up
  // margins beyond its band): the close call is on whether to convert at all — against the runner-up when the runner-up
  // itself converts nothing, otherwise (solver 18) against the best-ranked plan that converts nothing
  // (`gradeCalibration.ts`). Either way the pair is not inside the noise, so the named-driver lines ("the top two strategies
  // are so close…", "…which strategy ranks first") would misdescribe it. Keyed on the margins the shown pair carries (insight
  // 099). The line names the plan the demotion read and the cause (the projections can flatter converting: the shape
  // residual the demotion guards), never an odds tie, a direction or a figure (council wf_be96737b-9a7). Where no plan
  // can be named (`noConversionHingeBranch`'s fallback) the generic line stands in, a looser read of the shown pair.
  if (grade.demotionFired && (working || grade.memberMargins.every((m) => m.beyondBand))) {
    const c = payload.noConversionComparator
    const winnerIsPlanToday = payload.noChange || isBaselinePlan(payload.winner.id, payload.noActionBaseline)
    const branch = c !== undefined ? noConversionHingeBranch(c, payload.runnerUp?.id, winnerIsPlanToday) : undefined
    return branch !== undefined
      ? NO_CONVERSION_HINGE[branch](copy[WINNER_STRATEGY_KEY[c!.policy]], copy[winnerStrategyKeyFor(payload)])
      : working ? undefined : copy.recGradeNoteHingeGeneric
  }
  if (working && payload.namedDriver !== 'aca-enhanced-subsidies') return undefined
  switch (payload.namedDriver) {
    case 'aca-enhanced-subsidies':
      return copy.recGradeNoteHingeAca
    case 'sampling-noise-near-tie':
      return copy.recGradeNoteHingeSampling
    default:
      return copy.recGradeNoteHingeGeneric
  }
}

/**
 * The DELTA hero's median qualification (the median-advantage increment, 2026-07-23) — shown iff a
 * hero figure is displayed AND the paired-advantage skew is UPSIDE (the shown mean advantage exceeds
 * what the typical future gains — the calm-but-wrong-OPTIMISTIC direction; downside understates the
 * shown figure, conservative, quiet). Reads `payload.deltaSkew` (the PAIRED winner-vs-baseline diffs)
 * — NEVER `payload.skewDisclosure` (the leave-more LEVEL, a different vector; the level-for-delta
 * swap is mutant-guarded). Four arms, source-bound to the DISPLAYED strings (never a re-typed
 * threshold): a positive median that formats display-distinct → the quote (in the delta's own
 * formatDeltaDollar dialect — one ruler per axis, rule 36); a MATERIALLY negative median → the
 * "comes out about $Y or more behind" arm (review wf_6f89fe6f-35a P2 — flooring a real loss at
 * "little or nothing" is the optimistic sin); a sub-step median either side of zero → the honest
 * "little or nothing" arm; a median that rounds to the hero's own figure → quiet (adds nothing).
 */
function deltaQualifierFor(payload: SolveRecommendation, deltaFigure: string | undefined): string | undefined {
  if (deltaFigure === undefined) return undefined // no hero shown (the no-dollar register) — nothing to qualify
  if (payload.oddsTrade !== undefined) return undefined // the hero is already the middle future's own difference
  const s = payload.deltaSkew
  if (s === undefined || s.skewDirection !== 'upside') return undefined
  const medianFmt = formatDeltaDollar(s.medianReal) // sign-agnostic magnitude, the delta's own ruler
  if (s.medianReal <= 0) {
    // A MATERIALLY negative typical (its magnitude carries a display-distinct dollar) names the
    // setback — "gains little or nothing" would floor a real loss at zero, the optimistic sin
    // inside this very channel (review wf_6f89fe6f-35a P2). A sub-step median (either side of
    // zero) stays the honest "little or nothing".
    return medianFmt === '0'
      ? slots.recDeltaTypicalNone(deltaFigure)
      : slots.recDeltaTypicalBehind(deltaFigure, medianFmt)
  }
  if (medianFmt === '0') return slots.recDeltaTypicalNone(deltaFigure)
  if (medianFmt === deltaFigure) return undefined
  return slots.recDeltaTypical(deltaFigure, medianFmt)
}

/** Under the "lasts in more futures" hero with everyone stopped working: its cost is an average, so where the middle of the
 *  paired futures costs more than it prints, that is said too. Nothing with someone still working: that figure is the middle's. */
function typicalCostFor(payload: SolveRecommendation, deltaReal: number): string | undefined {
  const s = payload.deltaSkew
  if (payload.oddsTrade !== undefined || s === undefined || s.medianReal >= deltaReal) return undefined
  const fig = formatDeltaDollar(s.medianReal)
  return s.medianReal >= 0 || fig === formatDeltaDollar(deltaReal) ? undefined : slots.recDeltaTypicalCost(payload.goal, fig)
}

/** The leave-more skew median quote — shown iff disclosure-worthy: the goal is leave-more, the skew is
 *  UPSIDE (the average overstates the typical — the calm-but-wrong-OPTIMISTIC risk this channel guards),
 *  AND the humane-rounded median differs from the mean shown (else the quote adds nothing). U16 owns
 *  this threshold; the engine names the channel + hands over the numbers (insight 092). */
function skewQuote(payload: SolveRecommendation): { readonly medianQuote: string } | undefined {
  const s = payload.skewDisclosure
  if (payload.goal !== 'leave-more' || s === undefined || s.skewDirection !== 'upside') return undefined
  if (payload.oddsTrade !== undefined) return undefined // no average is shown for it to qualify
  // The quote is a portfolio-scale ABSOLUTE (the typical bequest), so it speaks the humane $X.XM prose
  // dialect (formatAbsoluteDollar), not full grouped digits. The "adds nothing" gate is SOURCE-BOUND to
  // the figure the quote would SHOW: if the median rounds to the same displayed magnitude as the mean at
  // that dialect, quoting it is noise — test the actual formatted string, never a re-typed threshold.
  if (formatAbsoluteDollar(s.meanReal) === formatAbsoluteDollar(s.medianReal)) return undefined
  return { medianQuote: slots.recSkewMedian(formatAbsoluteDollar(s.medianReal)) }
}

/** The conversion-only withheld hold — dedupe the levers' reasons (they share a reason today) to their
 *  humane text + the coupling caveat. `undefined` when no lever is withheld. */
function withheldConversionView(
  payload: SolveRecommendation,
): { readonly reasons: readonly string[]; readonly coupling: string } | undefined {
  if (payload.withheldConversionLevers.length === 0) return undefined
  const seen = new Set<string>()
  const reasons: string[] = []
  for (const lever of payload.withheldConversionLevers) {
    const text = withheldReasonText(lever.reason)
    if (seen.has(text)) continue
    seen.add(text)
    reasons.push(text)
  }
  return { reasons, coupling: copy.recHoldCoupling }
}

// Moved out of `GradeSignal.tsx` by Act 6's RC0, unchanged.

/** The three grade signal states. `confident`/`coin-flip` are the two engine grades; `ungraded` is the
 *  honest could-not-grade state (a one-arm set / the B-floor unmet), and a grade that checked only part of what chose
 *  the pick — its own distinct silhouette. */
export type GradeSignalState = 'confident' | 'coin-flip' | 'ungraded'
