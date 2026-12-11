/**
 * A spending rule that reacts to the markets (map gap 9: Guardrails, and Floor and Ceiling;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD2 to KTD7).
 *
 * ONE home of the rule. Each rule is a multiplier `m` on the year's living spending `L` as entered, with state kept
 * per future. A year loop calls in twice: {@link openRuleYear} before the year runs (the year's `m`), and
 * {@link settleRuleYear} after it (what the year's rate does to next year). {@link ruleDelta} turns `m` into the
 * dollars the year's spending moves by.
 *
 * WHAT A RULE REACTS TO (the rails' council, `wf_f98b61fa-4b1`; the plan's R5p, R5r, KTD4). Both rules are centred
 * on the future's own plan as entered on a steady market. `steadySavings` is what this future would hold had every
 * return since the rule's start been the steady one, on the dollars it draws as entered:
 *
 *     steadySavings ← (steadySavings − enteredDollars) × steadyGrowth + enteredCredits
 *
 * Guardrails' centre in a year is `scale × enteredDollars ÷ steadySavings`. A claim starting, Medicare at 65, a
 * conversion's tax, required withdrawals, a budget window, the planned drawdown and a death move the year's rate
 * and its centre together, so none of them fires a cut or a raise; only markets that carry savings away from the
 * steady path do. A raise must also sit below RightCapital's level line (the starting rate), so this rule never
 * raises where RightCapital's would not.
 *
 * THE ENTERED DOLLARS ARE THE ENTERED PASS'S, never this pass's own. On the rule's own dollars a cut would cancel
 * out of the test (rate over centre becomes steady savings over savings) and repeat every year down to the
 * essentials. On entered dollars a cut lowers the rate against its centre, which brings it back between the rails.
 *
 * PURE: no clock, no entropy, no draw. A non-finite input throws; the rule's pass catches it and marks the whole
 * reading unread (KTD6), since a not-a-number would otherwise pass every rail test in silence (insight 010).
 */
import { watchedRate } from '@engine/sequencing'
import {
  NEVER_DEPLETED,
  RULE_NO_VALUE,
  type DepletionYear,
  type SpendingRule,
  type SpendingRuleRead,
  type SpendingRuleYearTerms,
} from '@shared/model'

/** What a settled year did, as bit flags (a year can carry several). */
export const RULE_EVENT = {
  /** Guardrails: the rate ran past the upper rail; next year's `m` took the cut. */
  cut: 1,
  /** Guardrails: the rate ran under the lower rail; next year's `m` took the raise. */
  raise: 2,
  /** Guardrails: the year's inflation raise is skipped; next year's `m` took the skip. */
  skip: 4,
  /** The year's spending stood at the essentials: `m` asked for less than the cuttable dollars allow. */
  heldAtEssentials: 8,
  /** Guardrails: the year had no rails (see {@link NoRailsCause}); no cut and no raise could fire. */
  noRails: 16,
  /** Guardrails: the first death; the rule started again from this year, which fires no cut and no raise. */
  reset: 32,
  /** Floor and Ceiling: the year's `m` stood at its lower bound. */
  atLowerBound: 64,
  /** Floor and Ceiling: the year's `m` stood at its upper bound. */
  atUpperBound: 128,
} as const

/** Why a Guardrails year had no rails (KTD4). Each is a named, counted case, never a silent fallback. */
export type NoRailsCause = 'none' | 'ran-out-as-entered' | 'no-entered-dollars' | 'no-steady-savings' | 'no-centre'

/** What a future tells the rule before its first year (KTD4's opening facts). */
export interface RuleFutureFacts {
  /** R5a: the first sim year no living person is still working. Before it the rule does nothing. */
  readonly startYear: number
  /** The engine's first-death year (the survivor's first year), or `undefined` when no death falls in the run. */
  readonly firstDeathYear: number | undefined
  /** R5g: the first person's age in sim year 0, living or not; their age in year `t` is this plus `t`. */
  readonly firstPersonAge: number
  /** The year this future runs out as entered, or `undefined` when it lasts. From it on there are no rails. */
  readonly ranOutAsEnteredYear: number | undefined
}

/** One future's rule state. Made by {@link newRuleState}; changed only by the two calls below. */
export interface RuleState {
  /** The multiplier on living spending: the current year's after {@link openRuleYear}, next year's after
   *  {@link settleRuleYear}. */
  m: number
  /** The start year has opened. */
  started: boolean
  /** The start year has settled, so the starting rate and the centre's scale are set. */
  anchored: boolean
  /** The start year's opening savings (Floor and Ceiling's `S_start`). */
  startOpening: number
  /** The steady-market savings at the current year's opening (KTD4's `Smid`). */
  steadySavings: number
  /** Guardrails' `A`: 1 for a calculated rate, the typed rate over the future's own start-year rate for a typed
   *  one, the rule's dollars over the entered dollars after a death. */
  centreScale: number
  /** A typed rate held level: set only where the future's own start-year rate is 0, cleared at a death. */
  levelCentre: number | undefined
  /** Guardrails' `s`, RightCapital's level line: the own start-year rate or the typed one, set again at a death. */
  startingRate: number
  /** Floor and Ceiling: where the current year's `m` stood against its bounds (−1 lower, 1 upper, 0 between). */
  bound: -1 | 0 | 1
  /** The last no-rails year's cause, for the caller that counts them. */
  lastNoRails: NoRailsCause
}

export const newRuleState = (): RuleState => ({
  m: 1,
  started: false,
  anchored: false,
  startOpening: 0,
  steadySavings: 0,
  centreScale: 1,
  levelCentre: undefined,
  startingRate: 0,
  bound: 0,
  lastNoRails: 'none',
})

/**
 * The dollars a multiplier moves the year's spending by (KTD3): `max(−X, (m − 1) × L)`. Add it to the entered
 * spending, and to the year's need before its hold at 0. A cut never takes more than the cuttable dollars; a raise
 * has no cap here. `m` of exactly 1 gives an exact 0, and a year with no living spending has nothing to move.
 */
export function ruleDelta(m: number, terms: SpendingRuleYearTerms): number {
  if (!(terms.living > 0)) return 0
  // `0 − X`, never `−X`: with nothing cuttable the bound is +0, so a cut that changes nothing is a plain 0.
  return Math.max(0 - terms.cuttable, (m - 1) * terms.living)
}

/** The year's living spending under the rule over its living spending as entered (R13). A year with no living
 *  spending counts as 1. */
export function ruleLivingRatio(m: number, terms: SpendingRuleYearTerms): number {
  if (!(terms.living > 0)) return 1
  return (terms.living + ruleDelta(m, terms)) / terms.living
}

/** Did the year's spending stand at the essentials: did `m` ask for less than the cuttable dollars allow? */
const heldAtEssentials = (m: number, terms: SpendingRuleYearTerms): boolean =>
  terms.living > 0 && (m - 1) * terms.living < -terms.cuttable

/**
 * CALL 1, before year `t` runs: the year's multiplier. `opening` is the year's opening savings on the rule's pass
 * (KTD9's figure, after any market drop).
 *
 * Before the start year it is 1. The start year opens at exactly 1 and takes its opening savings as both the start
 * savings and the steady-market savings. After that Guardrails carries the `m` its last settle left, and Floor and
 * Ceiling reads savings against the steady path:
 *
 *     m = min(S ÷ steadySavings, max(1, S ÷ S_start)), held between 1 − lower and 1 + upper
 *
 * Savings behind the steady path lower spending; savings ahead of it raise spending only as far as RightCapital's
 * own formula (S ÷ S_start) would. With no steady savings or no start savings to divide by, `m` holds.
 */
export function openRuleYear(state: RuleState, rule: SpendingRule, facts: RuleFutureFacts, t: number, opening: number): number {
  if (t < facts.startYear) return 1
  if (!Number.isFinite(opening)) throw new Error('[spendingRule] openRuleYear: the opening savings are not a finite number')
  if (!state.started) {
    state.started = true
    state.startOpening = opening
    state.steadySavings = opening
    state.m = 1
    state.bound = 0
    return 1
  }
  if (rule.style === 'floor-and-ceiling' && state.steadySavings > 0 && state.startOpening > 0) {
    const raw = Math.min(opening / state.steadySavings, Math.max(1, opening / state.startOpening))
    const lower = 1 - rule.lowerShare
    const upper = 1 + rule.upperShare
    state.bound = raw < lower ? -1 : raw > upper ? 1 : 0
    state.m = Math.min(upper, Math.max(lower, raw))
  }
  return state.m
}

/** What {@link settleRuleYear} reads of the year that just ran. */
export interface RuleSettleYear {
  readonly t: number
  /** The year's opening savings on the rule's pass (the figure {@link openRuleYear} was given). */
  readonly opening: number
  /** The rule pass's own watched dollars this year (KTD9). */
  readonly ruleDollars: number
  /** The ENTERED pass's watched dollars in this future and year: the centre's dollars. */
  readonly enteredDollars: number
  /** The entered pass's year-end credits (deposits, a left-over credit, one-time money). */
  readonly enteredCredits: number
  /** The steady future's one growth factor (`steadyGrowthFactor(params)`), handed in, never re-derived here. */
  readonly steadyGrowth: number
  /** The year's terms, the ones its `m` was applied to. */
  readonly terms: SpendingRuleYearTerms
  /** Guardrails' skip (KTD5): the factor next year's `m` takes, from {@link ruleSkipFactor}; `undefined` when the
   *  year's return does not skip the raise. */
  readonly skipFactor: number | undefined
}

/**
 * CALL 2, after year `t` has run: what the year's rate does to next year. Returns the year's {@link RULE_EVENT}
 * flags (0 before the start year, and in a year that opened with no savings, which settles nothing: R5o).
 *
 * Guardrails, in order (KTD4):
 *  1. A year that stood at the essentials sets `m` to the multiplier actually taken, `1 − X ÷ L` (R5l).
 *  2. The start year sets the starting rate and the centre's scale (R5r). The first death, when it comes after the
 *     start year, starts the rule again from that year (R5f): the steady savings from its opening savings, the
 *     starting rate from its rate, the scale so the year sits on its centre; it fires nothing and `m` carries.
 *  3. Any other year with rails: a rate more than `(1 + cut trigger) × centre` cuts, under the cut's age; a rate
 *     less than `(1 − raise trigger) × min(centre, starting rate)` raises, under the raise's age. Both strict, and
 *     each fires every year again (R5m).
 *  4. A skip multiplies `m` too (R5j), rails or none.
 * Both rules then step the steady-market savings on the entered pass's dollars and credits.
 */
export function settleRuleYear(state: RuleState, rule: SpendingRule, facts: RuleFutureFacts, y: RuleSettleYear): number {
  if (y.t < facts.startYear || !state.started) return 0
  if (
    !Number.isFinite(y.opening) ||
    !Number.isFinite(y.ruleDollars) ||
    !Number.isFinite(y.enteredDollars) ||
    !Number.isFinite(y.enteredCredits) ||
    !Number.isFinite(y.steadyGrowth) ||
    !Number.isFinite(state.m)
  ) {
    throw new Error('[spendingRule] settleRuleYear: a non-finite figure reached the rule (savings, dollars, credits, growth or the multiplier)')
  }
  if (!(y.opening > 0)) return 0

  let events = 0
  const held = heldAtEssentials(state.m, y.terms)
  if (held) events |= RULE_EVENT.heldAtEssentials

  if (rule.style === 'floor-and-ceiling') {
    if (state.bound < 0) events |= RULE_EVENT.atLowerBound
    else if (state.bound > 0) events |= RULE_EVENT.atUpperBound
  } else {
    if (held) state.m = 1 - y.terms.cuttable / y.terms.living
    const rate = watchedRate(y.ruleDollars, y.opening)
    if (!state.anchored) {
      state.anchored = true
      if (rule.startingRate === 'calculated') {
        state.startingRate = rate
        state.centreScale = 1
      } else {
        state.startingRate = rule.startingRate
        if (rate > 0) state.centreScale = rule.startingRate / rate
        else state.levelCentre = rule.startingRate
      }
      events |= guardrailsRails(state, rule, facts, y, rate)
    } else if (y.t === facts.firstDeathYear) {
      state.steadySavings = y.opening
      state.startingRate = rate
      state.levelCentre = undefined
      state.centreScale = y.ruleDollars > 0 && y.enteredDollars > 0 ? y.ruleDollars / y.enteredDollars : 1
      events |= RULE_EVENT.reset
    } else {
      events |= guardrailsRails(state, rule, facts, y, rate)
    }
    if (y.skipFactor !== undefined) {
      if (!Number.isFinite(y.skipFactor)) throw new Error('[spendingRule] settleRuleYear: the skip factor is not a finite number')
      state.m *= y.skipFactor
      events |= RULE_EVENT.skip
    }
  }

  state.steadySavings = (state.steadySavings - y.enteredDollars) * y.steadyGrowth + y.enteredCredits
  return events
}

/** Guardrails' two rail tests for one year; returns the cut, raise or no-rails flag (0 when a rate sits between its
 *  rails or past its test's age). */
function guardrailsRails(
  state: RuleState,
  rule: Extract<SpendingRule, { style: 'guardrails' }>,
  facts: RuleFutureFacts,
  y: RuleSettleYear,
  rate: number,
): number {
  let cause: NoRailsCause = 'none'
  let centre = 0
  if (facts.ranOutAsEnteredYear !== undefined && y.t >= facts.ranOutAsEnteredYear) cause = 'ran-out-as-entered'
  else if (!(y.enteredDollars > 0)) cause = 'no-entered-dollars'
  else if (!(state.steadySavings > 0)) cause = 'no-steady-savings'
  else {
    centre = state.levelCentre !== undefined ? state.levelCentre : (state.centreScale * y.enteredDollars) / state.steadySavings
    if (!(Number.isFinite(centre) && centre > 0)) cause = 'no-centre'
  }
  if (cause !== 'none') {
    state.lastNoRails = cause
    return RULE_EVENT.noRails
  }
  const age = facts.firstPersonAge + y.t
  if (age < rule.cutBeforeAge && rate > (1 + rule.cutTriggerShare) * centre) {
    state.m *= 1 - rule.cutSize
    return RULE_EVENT.cut
  }
  if (age < rule.raiseBeforeAge && rate < (1 - rule.raiseTriggerShare) * Math.min(centre, state.startingRate)) {
    state.m *= 1 + rule.raiseSize
    return RULE_EVENT.raise
  }
  return 0
}

/**
 * Guardrails' skipped inflation raise (R1, KTD5): after a year whose return, before inflation, was zero or less,
 * next year's spending is held flat in dollars, which in this real-dollar engine multiplies `m` by
 * `1 ÷ (1 + the year's price rate)`. The caller owns the frame: `realReturn` is the year's blended real return
 * (`undefined` when there was no balance to earn one), `zeroNominalReal` is the real return a nominal zero comes to
 * (`1 ÷ (1 + i) − 1`, through `shockYearStockReturn`), and `priceRate` is that year's rate on the price index.
 * Returns the factor, or `undefined` when the rule has no skip or the year does not fire it.
 */
export function ruleSkipFactor(
  rule: SpendingRule,
  realReturn: number | undefined,
  zeroNominalReal: number,
  priceRate: number,
): number | undefined {
  if (rule.style !== 'guardrails' || !rule.skipInflationAfterLoss || realReturn === undefined) return undefined
  if (!Number.isFinite(realReturn) || !Number.isFinite(zeroNominalReal) || !Number.isFinite(priceRate)) {
    throw new Error('[spendingRule] ruleSkipFactor: a non-finite return, line or price rate')
  }
  return realReturn <= zeroNominalReal ? 1 / (1 + priceRate) : undefined
}

// ---------------------------------------------------------------------------
// The reading, reduced to the rule row's four facts (R13, R14; KTD7).
// ---------------------------------------------------------------------------

/** The ages fact 1 may be read at, latest first (R13). */
const DRIFT_AGES = [90, 85, 80] as const

/** R13's four facts and R14's cause, as counts and figures. The words are U7's; nothing here is rounded. */
export interface SpendingRuleFacts {
  readonly style: SpendingRule['style']
  /** How many futures the reading holds. */
  readonly futures: number
  /** FACT 1, the drift: the typical future's living spending under the rule against the plan, at the latest of the
   *  first person's 90, 85 and 80 at which at least half the futures still have someone living. `living` is how
   *  many futures the median is over. `undefined` when no such age falls inside the run. */
  readonly drift: { readonly age: number; readonly year: number; readonly ratio: number; readonly living: number } | undefined
  /** FACT 2, the cuts. Guardrails: futures whose spending was cut at least once outside fact 4's window.
   *  Floor and Ceiling: futures that spent at the rule's limit in some year, the lower bound or the essentials. */
  readonly cutFutures: number
  /** Floor and Ceiling only: of {@link cutFutures}, how many met each limit (a future can meet both). */
  readonly atLowerBoundFutures: number | undefined
  readonly atEssentialsFutures: number | undefined
  /** FACT 2's depth: the 1-in-10 deepest year over ALL futures, as the rule's living spending against that same
   *  year's plan, both dollar figures. `undefined` when that future's rule never asked for less than the plan. */
  readonly deepest: { readonly ratio: number; readonly year: number; readonly ruleLiving: number; readonly planLiving: number } | undefined
  /** FACT 3: futures that still run out under the rule. */
  readonly runOuts: number
  /** FACT 4, Guardrails: futures with a cut landing in the three years after the first death. Never inside
   *  {@link cutFutures}' count of cuts. */
  readonly afterDeathCutFutures: number | undefined
  /** FACT 4, Floor and Ceiling: the survivor years' spending against the plan, read at fact 1's year over the
   *  futures in a survivor year then. `undefined` with no such future or no fact 1 year. */
  readonly survivorDrift: { readonly ratio: number; readonly futures: number } | undefined
  /** R14: futures that run out under the rule and last as entered, and how many of those spent above the plan in
   *  some year (a Guardrails raise, or a Floor and Ceiling year above the plan). */
  readonly lostFutures: number
  readonly lostFuturesAbovePlan: number
}

/**
 * Reduce a rule's reading to R13's facts. `firstPersonAge` is the first person's age in sim year 0 (R5g), and
 * `enteredDepletionYears` the entered pass's own run-out years, future for future, which R14's lost futures are
 * paired against. Probability's row and the date sweep both call this, so a date candidate's facts are its own.
 */
export function reduceRuleFacts(
  read: SpendingRuleRead,
  firstPersonAge: number,
  enteredDepletionYears: readonly DepletionYear[],
): SpendingRuleFacts {
  const futures = read.depletionYears.length
  if (enteredDepletionYears.length !== futures) {
    throw new Error('[spendingRule] reduceRuleFacts: the entered run-out years and the rule’s reading hold different numbers of futures')
  }
  const guardrails = read.style === 'guardrails'

  let drift: SpendingRuleFacts['drift']
  for (const age of DRIFT_AGES) {
    const year = age - firstPersonAge
    if (!Number.isInteger(year) || year < 0 || year >= read.medianRatioByYear.length) continue
    const living = read.livingCountByYear[year] ?? 0
    const ratio = read.medianRatioByYear[year] ?? RULE_NO_VALUE
    if (living * 2 >= futures && living > 0 && ratio !== RULE_NO_VALUE) {
      drift = { age, year, ratio, living }
      break
    }
  }

  let cutFutures = 0
  let atLower = 0
  let atEssentials = 0
  let afterDeath = 0
  let runOuts = 0
  let lost = 0
  let lostAbove = 0
  for (let i = 0; i < futures; i++) {
    if (guardrails) {
      if ((read.cuts[i] ?? 0) - (read.cutsAfterDeath[i] ?? 0) > 0) cutFutures++
      if ((read.cutsAfterDeath[i] ?? 0) > 0) afterDeath++
    } else {
      const lower = (read.yearsAtLowerBound[i] ?? 0) > 0
      const essentials = (read.yearsAtEssentials[i] ?? 0) > 0
      if (lower) atLower++
      if (essentials) atEssentials++
      if (lower || essentials) cutFutures++
    }
    const ranOut = read.depletionYears[i] !== NEVER_DEPLETED
    if (ranOut) {
      runOuts++
      if (enteredDepletionYears[i] === NEVER_DEPLETED) {
        lost++
        if ((read.yearsAbovePlan[i] ?? 0) > 0) lostAbove++
      }
    }
  }

  // The 1-in-10 deepest year, over all futures: rank each future by its lowest ratio (a future the rule never
  // started in counts as 1, never left out) and take the future at the tenth percentile, nearest rank.
  let deepest: SpendingRuleFacts['deepest']
  if (futures > 0) {
    const order = Array.from({ length: futures }, (_, i) => i)
    const ratioOf = (i: number): number => {
      const r = read.lowestRatio[i] ?? RULE_NO_VALUE
      return r === RULE_NO_VALUE ? 1 : r
    }
    order.sort((a, b) => ratioOf(a) - ratioOf(b) || a - b)
    const pick = order[Math.max(0, Math.ceil(futures / 10) - 1)]
    if (pick !== undefined && ratioOf(pick) < 1 && (read.lowestRatioYear[pick] ?? RULE_NO_VALUE) !== RULE_NO_VALUE) {
      deepest = {
        ratio: ratioOf(pick),
        year: read.lowestRatioYear[pick] ?? RULE_NO_VALUE,
        ruleLiving: read.lowestRuleLiving[pick] ?? RULE_NO_VALUE,
        planLiving: read.lowestPlanLiving[pick] ?? RULE_NO_VALUE,
      }
    }
  }

  let survivorDrift: SpendingRuleFacts['survivorDrift']
  if (!guardrails && drift !== undefined) {
    const n = read.survivorCountByYear[drift.year] ?? 0
    const ratio = read.survivorMedianRatioByYear[drift.year] ?? RULE_NO_VALUE
    if (n > 0 && ratio !== RULE_NO_VALUE) survivorDrift = { ratio, futures: n }
  }

  return {
    style: read.style,
    futures,
    drift,
    cutFutures,
    atLowerBoundFutures: guardrails ? undefined : atLower,
    atEssentialsFutures: guardrails ? undefined : atEssentials,
    deepest,
    runOuts,
    afterDeathCutFutures: guardrails ? afterDeath : undefined,
    survivorDrift,
    lostFutures: lost,
    lostFuturesAbovePlan: lostAbove,
  }
}
