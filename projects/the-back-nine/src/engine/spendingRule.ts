/**
 * A spending rule that reacts to the markets (map gap 9: Guardrails, and Floor and Ceiling;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD2 to KTD7).
 *
 * ONE home of the rule. Each rule is a multiplier `m` on the year's living spending `L` as entered, with state kept
 * per future. A year loop calls in twice: {@link openRuleYear} before the year runs (the year's `m`), and
 * {@link settleRuleYear} after it (what the year's rate does to next year). {@link ruleDelta} turns `m` into the
 * dollars the year's spending moves by.
 *
 * WHAT A RULE REACTS TO (the plan's R5p, R5r, KTD4; Guardrails' test is the fourth rails' council's final form,
 * `docs/decisions/spending-rule-council-fourth.md`). Both rules read the future's savings against its own plan as
 * entered on a steady market. `steadySavings` is what this future would hold had every return since the rule's start
 * been the steady one, on the dollars it draws as entered:
 *
 *     steadySavings ← (steadySavings − enteredDollars) × steadyGrowth + enteredCredits
 *
 * Guardrails tests one figure a year, and no dollar of that year is in it, with two exceptions below:
 *
 *     x = m × steadySavings ÷ savings ÷ scale
 *
 * the rule's own multiplier, times the steady-market savings, over the year's opening savings, over the centre's
 * scale. A cut is due when `x` is over 1 plus the cut trigger. A raise is due when `x` is under 1 less the raise
 * trigger AND the year's watched rate is under RightCapital's level line (that share of the starting rate), so this
 * rule never raises where RightCapital's would not. So a claim starting, Medicare at 65, a required withdrawal, a
 * budget window, a loan's last payment or a death makes no cut and no raise come due through `x` in the year it
 * happens (a raise can still be released or held back by the level line, which reads that year's dollars), with two
 * exceptions (`docs/architecture.md` §7.8): the year an inherited balance leaves, which moves the steady path; and,
 * with a typed starting rate, the rule's first year, whose scale is set from that year's own rate, so its check is that
 * year's own rate over the typed one and a plan event in that year can make a cut or a raise come due. The plan still
 * reaches the test in three ways (R5p states each, measured): over later years, once the markets have set savings off
 * the steady path, dollars the plan draws alike from both change how far off it reads; a raise's level line reads the
 * year's dollars; and a first death restarts the rule. Never read the test as "only the markets fire it".
 *
 * A CUT LOWERS `x` BY EXACTLY ITS OWN SIZE, so it never cancels out of the test, and it repeats only while savings
 * stay behind the trigger. A cut buys something only where it lowers a draw, so a cut or a skip is held back where
 * income already covers the year it was watched in or the year it would land in (R5n's gate, {@link settleRuleYear}).
 * THE ENTERED DOLLARS ARE THE ENTERED PASS'S, never this pass's own, and they only step the steady-market savings.
 *
 * THE LABEL LAW (the same council, step 5). A cut, a raise or a skip is flagged as one only where the recorded living
 * spending of the year it lands in moved its way; a due event that moved no recorded cent is flagged held back.
 *
 * GUARDRAILS COMPARES MONEY AT THE CENT (`toCents`, the engine's one printed grain). Is a year covered, did the
 * landing year's recorded spending fall or rise, did a cut change what its landing year recorded, did the year stand at
 * the essentials: each is read at the cent (a difference is snapped whole, never each side). The multiplier's dollars
 * are a float product:
 * `(0.9 − 1) × 60,000` is −5,999.999999999999, so on raw floats a year that draws exactly $6,000 at the plan read as
 * still drawing after a 10% cut, R5n's gate let a second cut through, and the label law called it a cut (the final
 * form's review: 294 of 19,946 flagged cuts on `surplus` and its two sister seeds at 400 futures, their deepest year
 * 0.81 of the plan where it is 0.90). The MONEY is never snapped: the year's net and every recorded figure stay the
 * float figures. Floor and Ceiling reads one thing at the cent, its at-essentials flag (`heldAtEssentials`).
 *
 * PURE: no clock, no entropy, no draw. A non-finite input throws; the rule's pass catches it and marks the whole
 * reading unread (KTD6), since a not-a-number would otherwise pass every rail test in silence (insight 010).
 */
// `median` is the engine's one middle-value convention, in its own leaf: `confidence.ts` imports this module's
// `reduceRuleFacts`, so reading it from there would close a cycle (KTD13's pin, `__tests__/importCycles.test.ts`).
import { median } from '@engine/median'
import { toCents } from '@engine/moneyGrain'
import { watchedRate } from '@engine/sequencing'
import {
  NEVER_DEPLETED,
  RULE_LIMIT, RULE_NO_VALUE, RULE_RATIO_TOLERANCE,
  type DepletionYear,
  type LedgerRuleYear, type OneYearCost, type RuleAfterRunOut, type RuleAfterRunOutBase, type RuleHeldCause, type RuleHeldRecord, type RuleLimitBase, type RuleNoRailsCause,
  type RunOutTailEntry,
  type SpendingRule,
  type SpendingRuleFacts,
  type SpendingRuleRead,
  type SpendingRuleYearTerms,
} from '@shared/model'

/**
 * What a settled year did, as bit flags (a year can carry several).
 *
 * THE LABEL LAW for Guardrails' three moves. Each due cut, raise or skip is flagged by what it did to the RECORDED
 * living spending of the year it lands in ({@link ruleRecordedDelta} on that year's terms, at the multiplier before
 * the move and after it, each at the cent): `cut` or `skip` only where that spending fell, `raise` only where it rose,
 * and otherwise the matching held-back flag. A future's last year has no landing year, so every move due there is flagged held back.
 */
export const RULE_EVENT = {
  /** Guardrails: a cut was due (`x` over 1 plus the cut trigger, under the cut's age) and the landing year's recorded
   *  spending fell. */
  cut: 1,
  /** Guardrails: a raise was due (`x` under 1 less the raise trigger and the watched rate under the level line, under
   *  the raise's age) and the landing year's recorded spending rose. */
  raise: 2,
  /** Guardrails: the year's return called for the skipped inflation raise and the landing year's recorded spending
   *  fell. */
  skip: 4,
  /** The year's recorded spending stood at the essentials. Floor and Ceiling: `m` asked for less than the cuttable
   *  dollars allow. Guardrails: a cut was asked (`m` under 1), `m` is at or under the year's essentials share, and the
   *  give-back did not keep the recorded cut above the cuttable dollars (R5t). */
  heldAtEssentials: 8,
  /** Guardrails: the year had no rails (see {@link NoRailsCause}); no cut and no raise could fire. */
  noRails: 16,
  /** Guardrails: the first death; the rule started again from this year, which fires no cut and no raise. */
  reset: 32,
  /** Floor and Ceiling: the year's `m` stood at its lower bound. */
  atLowerBound: 64,
  /** Floor and Ceiling: the year's `m` stood at its upper bound. */
  atUpperBound: 128,
  /** Guardrails: a cut was due and lowered no recorded spending in the landing year. R5n's gate held it back (income
   *  covers the watched year, or the landing year without the cut: {@link ruleYearCovered}), or both were due and the
   *  gate took the skip alone, or the landing year's essentials share stopped it whole, or the landing year has no living
   *  spending, or the cut's size is 0; in each of these `m` did not move (past a float step). Or the year is the future's
   *  last, where the cut moves `m` and nothing reads it. Or it was taken and lowered the landing year's recorded spending
   *  by less than a cent. Which of these held it is the rule lane's `LedgerRuleYear.heldCut` (the council of 2026-12-13,
   *  wf_d239fe29-a5a), read by the settle after it decides ({@link heldRecordOf}), never by a screen. */
  cutWithheld: 256,
  /** Guardrails: the year's return called for the skip, and it lowered no recorded spending in the landing year, for
   *  the same reasons (the gate taking the cut alone in place of the skip's), or its factor is 1 or more: a year with no
   *  price rise, where there is no raise to skip (`LedgerRuleYear.heldSkip`). */
  skipWithheld: 512,
  /** Guardrails: a raise was due and raised no recorded spending in the landing year. `m` moved where the landing
   *  year's essentials share sits above it (the plan holds spending above the multiplier, so the raise shows only when
   *  spending moves), where the give-back already records what income pays, where the landing year has no living
   *  spending, and in the future's last year. `m` did not move where R5s stopped the raise whole at the plan, or the
   *  raise's size is 0. */
  raiseWithheld: 1024,
} as const

/** The flags that mean a Guardrails rule FIRED in a year (moved next year's recorded spending): a cut, a raise or a
 *  skip. The others (reset, no rails, held at the essentials, a bound, a cut, a skip or a raise held back) are
 *  observations of the year; Floor and Ceiling has no firing event at all (`LedgerRuleYear.events`). */
export const RULE_FIRED = RULE_EVENT.cut | RULE_EVENT.raise | RULE_EVENT.skip

/** Why a Guardrails year had no rails (KTD4). Each is a named, counted case, never a silent fallback. `no-reading`:
 *  the test's figure `x` is not a finite number above 0. The four causes are the row's own type
 *  (`RuleNoRailsCause` in the model, which the ledger's rule track carries). */
export type NoRailsCause = 'none' | RuleNoRailsCause

/** What a future tells the rule before its first year (KTD4's opening facts). */
export interface RuleFutureFacts {
  /** R5a: the first sim year no living person is still working. Before it the rule does nothing. */
  readonly startYear: number
  /** The engine's first-death year (the survivor's first year), or `undefined` when no death falls in the run. */
  readonly firstDeathYear: number | undefined
  /** R5g: the first person's age in sim year 0, living or not; their age in year `t` is this plus `t`. */
  readonly firstPersonAge: number
  /** R5g (the council, 2026-12-11): the second person's age in sim year 0 when the FIRST person is the one who died at
   *  `firstDeathYear`, else `undefined` (one person, no death in the run, or the second person died first). From that
   *  year on the two rail tests read the living person's age ({@link ruleRailAge}); nothing else reads it. */
  readonly survivorAge: number | undefined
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
  /** The start year's opening savings, before a market drop landing in it (Floor and Ceiling's `S_start`; the savings
   *  Guardrails' starting share is a share of, {@link startShareSavings}). */
  startOpening: number
  /** The steady-market savings at the current year's opening (KTD4's `Smid`). */
  steadySavings: number
  /** Guardrails' `A`, the scale `x` is read over: 1 for a calculated rate; the typed rate over the future's own
   *  start-year rate for a typed one (1 where that own rate is 0: the typed rate is then the level line only); the
   *  multiplier as it stood at a first death (R5f), before any skip that year takes, so the survivor's next test reads
   *  their own savings against the steady path from that year. */
  centreScale: number
  /** Guardrails' `s`, RightCapital's level line: the own start-year rate or the typed one, set again at a death. */
  startingRate: number
  /** The share the rule started (or restarted) from and its year, where a cost one event brings, or a fall today, keeps it
   *  from being that year's watched rate, with what it leaves out. An observation, for the ledger; absent otherwise. */
  startingShare?: ShareWithoutOneOffs & { readonly year: number }
  /** Floor and Ceiling: where the current year's `m` stood against its bounds (−1 lower, 1 upper, 0 between). */
  bound: -1 | 0 | 1
  /** The last no-rails year's cause, for the caller that counts them. */
  lastNoRails: NoRailsCause
  /** Guardrails: the last year the test was read (−1 before any), its figure `x` and the level line (a rate) as the
   *  settle read them. An observation the ledger's rule track reads (KTD8, {@link ruleLedgerYear}); no rule figure reads
   *  it back. */
  testYear: number
  testX: number
  testLevelLine: number
  /** Guardrails, the same year's reading (observations for the ledger's rule track; no rule figure reads them back):
   *  whether the year's age ({@link ruleRailAge}) is under the cut's age and under the raise's, and whether a raise
   *  that was otherwise due (open, `x` under its line) was stopped by the level line alone. */
  testCutOpen: boolean
  testRaiseOpen: boolean
  testRaiseBlocked: boolean
  /** Guardrails, the year's held moves (the council of 2026-12-13, wf_d239fe29-a5a): the last year the settle decided a
   *  cut or a skip (−1 before any) and, where it flagged one held back, why ({@link heldRecordOf}). Observations for the
   *  ledger's rule track ({@link ruleLedgerYear}); no rule figure and no tally reads them. */
  heldYear: number
  heldCut: RuleHeldRecord | undefined
  heldSkip: RuleHeldRecord | undefined
}

/** A year's share of savings worked out without its one-year costs, and which they were ({@link withSharesWithoutOneOffs}). */
export interface ShareWithoutOneOffs {
  readonly share: number
  readonly without: readonly OneYearCost[]
}

export const newRuleState = (): RuleState => ({
  m: 1,
  started: false,
  anchored: false,
  startOpening: 0,
  steadySavings: 0,
  centreScale: 1,
  startingRate: 0,
  bound: 0,
  lastNoRails: 'none',
  testYear: -1,
  testX: 0,
  testLevelLine: 0,
  testCutOpen: false,
  testRaiseOpen: false,
  testRaiseBlocked: false,
  heldYear: -1,
  heldCut: undefined,
  heldSkip: undefined,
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

/** A year's living spending, moved by `delta` dollars, over its living spending as entered. A year with no living
 *  spending counts as 1. */
const livingRatioAt = (delta: number, terms: SpendingRuleYearTerms): number =>
  terms.living > 0 ? (terms.living + delta) / terms.living : 1

/** The year's living spending at multiplier `m` over its living spending as entered (R13), before the give-back
 *  ({@link ruleRecordedDelta}). A year with no living spending counts as 1. */
export function ruleLivingRatio(m: number, terms: SpendingRuleYearTerms): number {
  return livingRatioAt(ruleDelta(m, terms), terms)
}

/**
 * R5t, the give-back (the fourth rails' council, 2026-12-11, Q4): the dollars the year's spending is RECORDED as moving
 * by. On the Guardrails pass a cut is recorded only down to what income alone pays that year, up to the plan:
 *
 *     recorded = max(delta, min(0, −netUnclamped))   where delta = ruleDelta(m) is under 0
 *
 * A year income already covers at the plan (`netUnclamped ≤ 0`) records no cut. A year that draws records the cut only
 * as deep as its draw. The part of a cut past that lowers no draw (the year's net is held at 0 either way), so the
 * record spends that income instead. A raise, a year with no cut and every Floor
 * and Ceiling year read {@link ruleDelta} as it is.
 *
 * The year's net is `max(0, netUnclamped + ruleDelta)`, the same number with the recorded figure in its place; the rails,
 * R5n's gate and R5s's cap read `m` and {@link ruleDelta}. The record reads this figure: the year's living spending and
 * its ratio, the ledger row's spending and income not kept, the cut count's comparison and the at-essentials flag.
 *
 * ONE MONEY FIGURE READS IT TOO, since a retired year's income above its spending pays the year's premiums and tax
 * (lane G, 2026-12-23): {@link ruleIncomeAboveSpending} takes that income from the spending recorded here. A dollar the
 * record says was spent can't also pay a bill. So the give-back stays a choice, the cautious one: a cut past what the
 * year draws is spent, not used on the bills. Letting it pay them would save 0 to 23 of 2,000 futures (measured on
 * `budgetguardrails` with $25,000 to $80,000 a year added at several ages), and never cost one.
 *
 * `0 − netUnclamped`, never `−netUnclamped`: a need of exactly 0 records a plain 0. The caller has checked the terms
 * are finite.
 */
export function ruleRecordedDelta(rule: SpendingRule, m: number, terms: SpendingRuleYearTerms): number {
  const delta = ruleDelta(m, terms)
  if (rule.style !== 'guardrails' || !(delta < 0)) return delta
  return Math.max(delta, Math.min(0, 0 - terms.netUnclamped))
}

/** Floor and Ceiling: did the year's spending stand at the essentials, that is, did `m` ask for less than the cuttable
 *  dollars allow? Read at the cent. On a steady market `m` is the year's savings over the steady-market savings, which
 *  can land one float step under 1; on raw floats a year with nothing cuttable then read "held" with its spending at
 *  the plan to the cent (the b9-87 limit probe: 28 steady years on `datefixed`). Only the flag reads this; the money
 *  is `ruleDelta`, never snapped. */
const heldAtEssentials = (m: number, terms: SpendingRuleYearTerms): boolean =>
  terms.living > 0 && toCents((m - 1) * terms.living) < toCents(0 - terms.cuttable)

/**
 * A year's essentials share, `F = 1 − X ÷ L`: the lowest multiplier that still moves a dollar of it. The landing-floor
 * bound reads it. The caller has checked `terms.living > 0`.
 */
const essentialsShare = (terms: SpendingRuleYearTerms): number => 1 - terms.cuttable / terms.living

/**
 * Guardrails: did the year's RECORDED spending stand at the essentials? Three things together, each at the cent: a cut
 * was asked (the multiplier's dollars, `(m − 1) × L`, are under 0; without this a year with nothing cuttable would read
 * "at the essentials" at the plan itself); it asked for the cuttable dollars or more; and the give-back did not lift the
 * recorded cut above the cuttable dollars (R5t: `min(0, −netUnclamped) ≤ −X`, the recorded figure's own bound). Read
 * on dollars, never on the multiplier against the share, so a multiplier a bounded cut left at a year's floor reads as
 * at the floor whichever float step it landed on.
 */
const guardrailsAtEssentials = (m: number, terms: SpendingRuleYearTerms): boolean => {
  if (!(terms.living > 0)) return false
  const asked = toCents((m - 1) * terms.living)
  const cuttable = toCents(0 - terms.cuttable)
  return asked < 0 && asked <= cuttable && toCents(Math.min(0, 0 - terms.netUnclamped)) <= cuttable
}

/**
 * Does income cover the year's spending at multiplier `m`, on the rule's own pass: is `netUnclamped + ruleDelta(m)`,
 * at the cent, 0 or less (the council, 2026-12-11, `docs/decisions/spending-rule-council-reopen.md`, Q1; the plan's
 * R5n)? Such a year draws nothing for its spending, and the give-back records a cut there as spent ({@link
 * ruleRecordedDelta}), so a cut buys nothing. Its premiums and tax can still draw where income does not reach them: the
 * gate asks about spending alone, as ruled. AT THE
 * CENT, because the multiplier's dollars are a float product, and a year that draws exactly its cut's dollars would
 * otherwise read as still drawing a ten-trillionth of a cent and take another cut (the header's note). The caller has
 * checked the terms are finite (a not-a-number would read as "not covered" in silence).
 */
export function ruleYearCovered(terms: SpendingRuleYearTerms, m: number): boolean {
  return toCents(terms.netUnclamped + ruleDelta(m, terms)) <= 0
}

/**
 * R5g: the age Guardrails' two rail tests read in year `t`. The first person's, living or not, until the first death;
 * from that year on, when the first person is the one who died, the living person's (the council, 2026-12-11, Q5).
 * Only the rails read it: fact 1 reads the later of the two people's own years, the YOUNGER's unless the older one's falls
 * after it ({@link reduceRuleFacts}; the after-run-out review), so on a couple far apart in age the two name different people.
 */
export function ruleRailAge(facts: RuleFutureFacts, t: number): number {
  const survivor = facts.survivorAge !== undefined && facts.firstDeathYear !== undefined && t >= facts.firstDeathYear
  return (survivor ? facts.survivorAge : facts.firstPersonAge) + t
}

/**
 * CALL 1, before year `t` runs: the year's multiplier. `opening` is the year's opening savings on the rule's pass
 * (KTD9's figure, after any market drop).
 *
 * Before the start year it is 1. The start year opens at exactly 1 and takes its opening savings as both the start
 * savings and the steady-market savings: `beforeDrop`, what they were before a market drop that lands in that very year
 * or a stock that fell today took from it ({@link rulePassNet}; the opening savings themselves in any other). Taken after the drop, the steady path would start from the fallen
 * savings and neither style would ever see the fall. It only sets that line: the start year still spends the plan. After that Guardrails carries the `m` its last settle left, and Floor and
 * Ceiling reads savings against the steady path:
 *
 *     m = min(S ÷ steadySavings, max(1, S ÷ S_start)), held between 1 − lower and 1 + upper
 *
 * Savings behind the steady path lower spending; savings ahead of it raise spending by no larger share than
 * RightCapital's own formula (S ÷ S_start) would. With no steady savings or no start savings to divide by, `m` holds; after the
 * future has run out as entered (a year past `ranOutAsEnteredYear`) the steady path has no entered dollars to follow,
 * so `m` holds there too, its bound as last set.
 *
 * `enteredExit` is the inherited balance leaving the run this year as entered (an account left to someone else whose
 * heir has died): a plan event, never the markets. The opening savings already leave it out (KTD9), so in every year
 * after the start year the steady-market savings lose it too, here at the year's open, before the year's multiplier
 * and before the settle reads its test. The start year's steady savings are its opening savings, which exclude it
 * already. Absent (or 0) it subtracts nothing.
 */
export function openRuleYear(state: RuleState, rule: SpendingRule, facts: RuleFutureFacts, t: number, opening: number, enteredExit = 0, beforeDrop = opening): number {
  if (t < facts.startYear) return 1
  if (!Number.isFinite(opening) || !Number.isFinite(beforeDrop)) throw new Error('[spendingRule] openRuleYear: the opening savings are not a finite number')
  if (!state.started) {
    state.started = true
    state.startOpening = beforeDrop
    state.steadySavings = beforeDrop
    state.m = 1
    state.bound = 0
    return 1
  }
  if (!Number.isFinite(enteredExit)) throw new Error('[spendingRule] openRuleYear: the entered inherited exit is not a finite number')
  if (enteredExit !== 0) state.steadySavings -= enteredExit
  const ranOutAsEntered = facts.ranOutAsEnteredYear !== undefined && t > facts.ranOutAsEnteredYear
  if (rule.style === 'floor-and-ceiling' && !ranOutAsEntered && state.steadySavings > 0 && state.startOpening > 0) {
    const raw = Math.min(opening / state.steadySavings, Math.max(1, opening / state.startOpening))
    const lower = 1 - rule.lowerShare
    const upper = 1 + rule.upperShare
    state.bound = raw < lower ? -1 : raw > upper ? 1 : 0
    state.m = Math.min(upper, Math.max(lower, raw))
  }
  return state.m
}

/** The steady future's yearly growth, as `steadyGrowthFactor` hands it: one factor for every year, or, on a plan whose
 *  mix shifts, one per sim year. A union on purpose, so a reader that treats it as one number does not compile. */
export type SteadyGrowth = number | readonly number[]

/** The steady factor of sim year `t`. A by-year list with no entry for it throws: a missing year is never a factor. */
export function steadyGrowthAt(growth: SteadyGrowth, t: number): number {
  if (typeof growth === 'number') return growth
  const factor = growth[t]
  if (factor === undefined) throw new Error(`[spendingRule] steadyGrowthAt: no steady growth factor for year ${t} (the list holds ${growth.length})`)
  return factor
}

/** What {@link settleRuleYear} reads of the year that just ran. */
export interface RuleSettleYear {
  readonly t: number
  /** The year's opening savings on the rule's pass (the figure {@link openRuleYear} was given). */
  readonly opening: number
  /** The rule pass's own watched dollars this year (KTD9). */
  readonly ruleDollars: number
  /** The ENTERED pass's watched dollars in this future and year. They step the steady-market savings, and a year
   *  with none has no rails; Guardrails' `x` reads none of them. */
  readonly enteredDollars: number
  /** The entered pass's year-end credits (deposits, a left-over credit, one-time money). */
  readonly enteredCredits: number
  /** The steady future's growth factor in this year (`steadyGrowthAt`), handed in, never re-derived here. */
  readonly steadyGrowth: number
  /** The year's terms, the ones its `m` was applied to. */
  readonly terms: SpendingRuleYearTerms
  /** The share of savings this same year would have drawn without its one-year costs ({@link withSharesWithoutOneOffs}).
   *  Handed in where Guardrails sets its starting share in a year that holds one; `null` where savings can't pay for the
   *  year without them, so no such share exists. */
  readonly shareWithoutOneOffs?: ShareWithoutOneOffs | null
  /** Next year's terms, the year a cut or a skip fired here lands in; `undefined` in the future's last year, where
   *  nothing lands. Guardrails reads them for four things: whether income covers that year (R5n's gate,
   *  {@link ruleYearCovered}, also where a raise lands); what a move does to that year's recorded spending (the label
   *  law's landing test); the landing year's essentials floor under a taken cut or skip (step 5's bound); and the held
   *  record's causes. */
  readonly nextTerms: SpendingRuleYearTerms | undefined
  /** Guardrails' skip (KTD5): the factor next year's `m` takes, from {@link ruleSkipFactor}; `undefined` when the
   *  year's return does not skip the raise. */
  readonly skipFactor: number | undefined
}

/** A year's three terms are all finite numbers (the settle's own check: `NaN <= 0` would decide a cut in silence). */
const finiteTerms = (terms: SpendingRuleYearTerms): boolean =>
  Number.isFinite(terms.netUnclamped) && Number.isFinite(terms.living) && Number.isFinite(terms.cuttable)

/**
 * The savings a year's own share is read over where that share SETS a starting share: in the start year, the savings
 * before a market drop landing in it (the year's opening savings in a year with none), else the year's opening savings.
 * Guardrails' test in that year already divides by the fallen savings, so a typed share scaled by a share of the fallen
 * savings too would count the drop twice; and a level line read off them would call the drop part of the plan.
 */
const startShareSavings = (state: RuleState, facts: RuleFutureFacts, t: number, opening: number): number => (t === facts.startYear ? state.startOpening : opening)

/**
 * The year's watched share without what one event costs in it: what Guardrails sets a starting share from. A car bought, a home
 * sold or a loan paid off early in the first year nobody works is not the share the household draws from then on. `rate`
 * itself, bit for bit, in a year with none. Where there is one, the state keeps the share and what it leaves out.
 *
 * It is worked out, never estimated: the future is run to that year once more without the cost, so the share carries that
 * year's own conversion, tax, premiums and HSA ({@link withSharesWithoutOneOffs}). No share of the car's price can stand in
 * for that. One more dollar drawn can lose a whole marketplace discount, and in a converting year with income to spare the
 * car costs savings nothing.
 */
function shareBeforeOneOffs(state: RuleState, y: RuleSettleYear, rate: number): number {
  const worked = y.shareWithoutOneOffs
  if (worked === undefined) {
    if (y.terms.oneOffs !== undefined || y.terms.loanPayoffs !== undefined) {
      throw new Error(`[spendingRule] shareBeforeOneOffs: year ${y.t} holds a one-off purchase or a loan's payoff and no share for the year without it — a defect (\`withSharesWithoutOneOffs\` runs before the pass)`)
    }
    return rate
  }
  if (worked === null) return rate
  state.startingShare = { year: y.t, ...worked }
  return worked.share
}

/**
 * CALL 2, after year `t` has run: what the year does to next year. Returns the year's {@link RULE_EVENT} flags (0
 * before the start year, and in a year that opened with no savings, which settles nothing: R5o).
 *
 * Guardrails, in order (KTD4; the fourth rails' council's final form, 2026-12-11):
 *  1. Nothing writes `m` but a taken cut, raise or skip. A year whose spending stood at the essentials is only flagged
 *     (R5l): a budget window, or a year with nothing cuttable, leaves `m` as it was, so earlier cuts are remembered
 *     when the window closes.
 *  2. The start year sets the starting rate and the scale (R5r). The first death, when it comes after the start year,
 *     starts the rule again from that year (R5f): the steady savings from its opening savings, the starting rate from
 *     its rate, the scale from `m` as it stands; it fires no cut and no raise, and `m` carries. In the very year the
 *     plan as entered runs out it also flags no rails with that cause (an observation for the rule lane's row).
 *  3. Any other year with rails reads `x = m × steadySavings ÷ savings ÷ scale` ({@link guardrailsDue}). A cut is DUE
 *     at `x` over 1 plus the cut trigger, under the cut's age. A raise is DUE at `x` under 1 less the raise trigger with
 *     the watched rate under that share of the starting rate, under the raise's age. Both strict, and each is due again
 *     every year it still holds (R5m).
 *  4. A due raise multiplies `m`; into a year income covers it stops at the plan (R5s).
 *  5. R5n's gate decides a due cut and a due skip together (below). One that is taken sets
 *     `m ← max(m × its factor, min(m, F))`, `F` the LANDING year's essentials share: a cut or a skip never takes `m`
 *     under the essentials share of the year it lands in from at or above it, and never moves an `m` already under it.
 *     A landing year with no living spending leaves `m` as it was. A future's last year has no landing year and no
 *     bound (nothing reads `m` again). A skip multiplies `m` this way too (R5j), rails or none.
 *  6. THE LABEL LAW: each due move is flagged by the landing year's recorded spending (see {@link RULE_EVENT}).
 * R5n's gate (the council, 2026-12-11): a cut or a skip is taken only where both the watched year and the landing year
 * draw from savings for living spending ({@link ruleYearCovered}). The watched year is read at the multiplier it ran
 * on; the landing year at the multiplier it would open with WITHOUT the cut or skip being tested, a raise this year
 * included. Held back, each is flagged and `m` does not move. So a claim, a death or any plan event in either year can
 * only hold a cut or a skip back, never fire one. A raise is not gated this way; it has its own stop (R5s, the third
 * rails' council): where the landing year is covered at the full raised multiplier, the raise stops at 1, so from 1
 * or above it does not happen and from below it goes no higher than the plan. With a cut and a skip both due, each is
 * taken only if it still lowers the landing year's draw with the other in place: the smaller of the two alone if that
 * already brings the draw to nothing, else the larger alone if that does, else both (the pilot's reading, b9-78, where
 * the ruling's one test and its stand line 1 part; the plan's R5n). The gate reads `ruleDelta`, which holds a
 * multiplier under a year's essentials share at that share, so it answers the same before the bound and after it.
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
    !Number.isFinite(state.m) ||
    !finiteTerms(y.terms) ||
    (y.nextTerms !== undefined && !finiteTerms(y.nextTerms))
  ) {
    throw new Error('[spendingRule] settleRuleYear: a non-finite figure reached the rule (savings, dollars, credits, growth, the multiplier, or this year’s or next year’s terms)')
  }
  if (!(y.opening > 0)) return 0

  let events = 0
  if (rule.style === 'floor-and-ceiling') {
    // Floor and Ceiling records `ruleDelta` itself, so its flag is the multiplier's own fact.
    if (heldAtEssentials(state.m, y.terms)) events |= RULE_EVENT.heldAtEssentials
    // A year stopped by care has no spending to hold to a limit.
    if (y.terms.stoppedByCare !== true) {
      if (state.bound < 0) events |= RULE_EVENT.atLowerBound
      else if (state.bound > 0) events |= RULE_EVENT.atUpperBound
    }
  } else {
    // An observation only: nothing below reads it, and the year's multiplier is left as it was (R5l).
    if (guardrailsAtEssentials(state.m, y.terms)) events |= RULE_EVENT.heldAtEssentials
    // R5n's gate, the watched year's half, at the multiplier the year ran on: before a raise and before the skip.
    const watchedCovered = ruleYearCovered(y.terms, state.m)
    const rate = watchedRate(y.ruleDollars, y.opening)
    // The landing year's terms; the future's last year has none.
    const nextTerms = y.nextTerms
    // The label law's reading: how far the landing year's RECORDED spending (after the give-back, R5t) rose from the
    // multiplier before a move to the one after it, in cents. The DIFFERENCE is snapped, never each side: two records
    // most of a cent apart can sit on one cent, and a cut the gate let through (its landing year draws a cent, on the
    // same snap) would then lower a real fraction of a cent with no flag. With no landing year nothing can rise or fall.
    const landingRise = (before: number, after: number): number =>
      nextTerms === undefined ? 0 : toCents(ruleRecordedDelta(rule, after, nextTerms) - ruleRecordedDelta(rule, before, nextTerms))
    const landingFell = (before: number, after: number): boolean => landingRise(before, after) < 0
    const landingRose = (before: number, after: number): boolean => landingRise(before, after) > 0

    let due = 0
    if (!state.anchored) {
      state.anchored = true
      const startRate = watchedRate(y.ruleDollars, startShareSavings(state, facts, y.t, y.opening))
      if (rule.startingRate === 'calculated') {
        state.startingRate = shareBeforeOneOffs(state, y, startRate)
        state.centreScale = 1
        // An observation: the share is of the savings before the fall, so it is not the year's watched rate.
        if (lostToday(rule, y.t) !== undefined) state.startingShare ??= { year: y.t, share: startRate, without: [] }
      } else {
        // The typed rate over the future's own start-year rate. Where that own rate is 0 the scale stays 1, and the
        // typed rate is the level line only.
        state.startingRate = rule.startingRate
        const own = shareBeforeOneOffs(state, y, startRate)
        state.centreScale = own > 0 ? rule.startingRate / own : 1
      }
      due = guardrailsDue(state, rule, facts, y, rate)
    } else if (y.t === facts.firstDeathYear) {
      // The restart (R5f). `m` carries; the scale takes it, so the survivor's next test reads their savings against
      // the steady path from here, whatever was cut or raised before.
      state.steadySavings = y.opening
      state.startingRate = shareBeforeOneOffs(state, y, rate)
      state.centreScale = state.m
      events |= RULE_EVENT.reset
      // A restart in the very year the plan as entered runs out (U10 fix round 2, section E): that year has no rails
      // either (`guardrailsDue`'s first cause), so it records that cause too. The restart is the only branch that skips
      // `guardrailsDue`, so without this the run-out year's cause went unrecorded and the rule lane's first row naming
      // the run-out was the year after. Only that year: a restart after it follows rows that already carry the cause. An
      // observation only: `due` stays 0, every later year has no rails by the same cause, and no tally counts the flag,
      // so no multiplier and no dollar moves.
      if (y.t === facts.ranOutAsEnteredYear) {
        state.lastNoRails = 'ran-out-as-entered'
        events |= RULE_EVENT.noRails
      }
    } else {
      due = guardrailsDue(state, rule, facts, y, rate)
    }
    events |= due & RULE_EVENT.noRails

    if ((due & RULE_EVENT.raise) !== 0) {
      const before = state.m
      const raised = before * (1 + rule.raiseSize)
      // R5s (the third rails' council, 2026-12-11): a raise whose landing year income still covers at the full raised
      // multiplier stops at the plan. From under 1 it goes up to 1 at most; from 1 or over it does not happen; `m` is
      // never pulled down. Such a raise would be spending above the plan paid for by income the plan does not save, the
      // mirror of a cut that buys nothing.
      state.m = nextTerms !== undefined && ruleYearCovered(nextTerms, raised) ? Math.max(before, Math.min(raised, 1)) : raised
      events |= landingRose(before, state.m) ? RULE_EVENT.raise : RULE_EVENT.raiseWithheld
    }

    const cutDue = (due & RULE_EVENT.cut) !== 0
    const skipFactor = y.skipFactor
    if (skipFactor !== undefined && !Number.isFinite(skipFactor)) throw new Error('[spendingRule] settleRuleYear: the skip factor is not a finite number')
    if (cutDue || skipFactor !== undefined) {
      const cutFactor = 1 - rule.cutSize
      // The landing year's half: is next year covered at multiplier `m`? The last year has no landing year.
      const landingCovered = (m: number): boolean => nextTerms !== undefined && ruleYearCovered(nextTerms, m)
      const base = state.m
      let takeCut = cutDue
      let takeSkip = skipFactor !== undefined
      if (watchedCovered || landingCovered(base)) {
        takeCut = false
        takeSkip = false
      } else if (cutDue && skipFactor !== undefined) {
        // Both due, and next year draws without them. Take the least that brings that draw to nothing.
        const cutIsSmaller = cutFactor >= skipFactor
        if (landingCovered(base * Math.max(cutFactor, skipFactor))) {
          takeCut = cutIsSmaller
          takeSkip = !cutIsSmaller
        } else if (landingCovered(base * Math.min(cutFactor, skipFactor))) {
          takeCut = !cutIsSmaller
          takeSkip = cutIsSmaller
        }
      }
      // Step 5's bound: a taken cut or skip stops at the landing year's essentials share, and never moves a
      // multiplier already under it. Bounding after each factor gives the same multiplier as bounding their product.
      const lowered = (m: number, factor: number): number => {
        if (nextTerms === undefined) return m * factor
        if (!(nextTerms.living > 0)) return m
        return Math.max(m * factor, Math.min(m, essentialsShare(nextTerms)))
      }
      if (cutDue) {
        const before = state.m
        if (takeCut) state.m = lowered(before, cutFactor)
        events |= landingFell(before, state.m) ? RULE_EVENT.cut : RULE_EVENT.cutWithheld
      }
      // The skip's own starting multiplier, after the cut step (an observation for the held record below).
      const skipBefore = state.m
      if (skipFactor !== undefined) {
        const before = state.m
        if (takeSkip) state.m = lowered(before, skipFactor)
        events |= landingFell(before, state.m) ? RULE_EVENT.skip : RULE_EVENT.skipWithheld
      }
      // The held records (the council of 2026-12-13, wf_d239fe29-a5a): why each move flagged held back moved nothing,
      // read after the decision above from the same locals, never fed back into it (the gate, the bound and the labels
      // are what they were).
      state.heldYear = y.t
      const cutHeld = (events & RULE_EVENT.cutWithheld) !== 0
      const skipHeld = (events & RULE_EVENT.skipWithheld) !== 0 && skipFactor !== undefined
      const held: HeldReads | undefined =
        cutHeld || skipHeld ? { ruleDollars: y.ruleDollars, watchedCovered, landingAtBase: landingCovered(base), nextTerms } : undefined
      state.heldCut = cutHeld && held !== undefined ? heldRecordOf(held, 'cut', base, cutFactor, takeCut) : undefined
      state.heldSkip = skipHeld && held !== undefined && skipFactor !== undefined ? heldRecordOf(held, 'skip', skipBefore, skipFactor, takeSkip) : undefined
    }
  }

  state.steadySavings = (state.steadySavings - y.enteredDollars) * y.steadyGrowth + y.enteredCredits
  return events
}

/**
 * Guardrails' test for one year: reads `x = m × steadySavings ÷ savings ÷ scale` (in that order of operations) and
 * returns the no-rails flag, or which move is DUE as its flag's bit (`cut` or `raise`), or 0 when `x` sits between its
 * two lines, a raise fails the level line, or the year is past the move's age. It moves nothing: the settle takes a
 * due move, bounds it and labels it. The year's reading is kept on the state for the ledger's rule track: `x`, the
 * level line, whether each move's age test passed, and whether the level line alone stopped a raise.
 */
function guardrailsDue(
  state: RuleState,
  rule: Extract<SpendingRule, { style: 'guardrails' }>,
  facts: RuleFutureFacts,
  y: RuleSettleYear,
  rate: number,
): number {
  let cause: NoRailsCause = 'none'
  let x = 0
  if (facts.ranOutAsEnteredYear !== undefined && y.t >= facts.ranOutAsEnteredYear) cause = 'ran-out-as-entered'
  else if (!(y.enteredDollars > 0)) cause = 'no-entered-dollars'
  else if (!(state.steadySavings > 0)) cause = 'no-steady-savings'
  else {
    x = (state.m * state.steadySavings) / y.opening / state.centreScale
    if (!(Number.isFinite(x) && x > 0)) cause = 'no-reading'
  }
  if (cause !== 'none') {
    state.lastNoRails = cause
    return RULE_EVENT.noRails
  }
  // RightCapital's level line, as a rate: a raise must also find the year's watched rate under it.
  const levelLine = (1 - rule.raiseTriggerShare) * state.startingRate
  // The year's reading, kept for the ledger's rule track (an observation; nothing below reads it back).
  state.testYear = y.t
  state.testX = x
  state.testLevelLine = levelLine
  const age = ruleRailAge(facts, y.t)
  const cutOpen = age < rule.cutBeforeAge
  const raiseOpen = age < rule.raiseBeforeAge
  const underRaiseLine = x < 1 - rule.raiseTriggerShare
  const underLevelLine = rate < levelLine
  // The same year's three records for the rule track (observations, as above): each move's age test, and a raise the
  // level line alone stopped. The two decisions below are the tests they were, read from the same locals.
  state.testCutOpen = cutOpen
  state.testRaiseOpen = raiseOpen
  state.testRaiseBlocked = raiseOpen && underRaiseLine && !underLevelLine
  if (cutOpen && x > 1 + rule.cutTriggerShare) return RULE_EVENT.cut
  if (raiseOpen && underRaiseLine && underLevelLine) return RULE_EVENT.raise
  return 0
}

/** What {@link heldRecordOf} reads of the settled year, all of it taken after the year's decision. */
interface HeldReads {
  /** The rule pass's own watched dollars this year (R5d). */
  readonly ruleDollars: number
  /** R5n's gate, the watched year's half, as the settle read it (at the multiplier the year ran on). */
  readonly watchedCovered: boolean
  /** R5n's gate, the landing year's half at the multiplier before the cut or skip, read on its own. */
  readonly landingAtBase: boolean
  /** The landing year's terms; `undefined` in the future's last year. */
  readonly nextTerms: SpendingRuleYearTerms | undefined
}

/**
 * Why a Guardrails cut or skip the settle flagged held back moved no spending (`LedgerRuleYear.heldCut` and `heldSkip`;
 * the council of 2026-12-13, wf_d239fe29-a5a, the spec). PURE: it reads the settled year and changes nothing. `before` is
 * the multiplier the move was tested from (the cut's is the year's multiplier after any raise; the skip's is that after
 * the cut step), `factor` the move's own (`1 − cutSize`, or the skip factor), `taken` whether R5n's gate let it through.
 *
 * The SET of causes, each a read that alone holds the move back, in the record's fixed order ({@link RuleHeldCause}): the
 * size (a factor of 1 or more moves nothing down), the watched year covered, the landing year covered at the multiplier
 * before the move (read beside the gate's `||`, never inside it), the last year, no living spending next year, and the
 * essentials (living spending next year, the move's own starting multiplier at or under the landing year's essentials
 * share, and the give-back not lifting that year's record above its essentials, `toCents(min(0, −net)) ≤
 * toCents(−cuttable)`; never through `guardrailsAtEssentials`, which needs a cut asked and misses a year with nothing to
 * cut). Only where none holds, one residual: the gate took the other move alone (not taken), or the move was taken and
 * lowered the landing year's record by less than a cent (taken). `drew`: the watched year drew from savings, at the cent.
 */
function heldRecordOf(h: HeldReads, move: 'cut' | 'skip', before: number, factor: number, taken: boolean): RuleHeldRecord {
  const causes: RuleHeldCause[] = []
  if (factor >= 1) causes.push(move === 'cut' ? 'cut-size-zero' : 'no-price-rise')
  if (h.watchedCovered) causes.push('watched-covered')
  if (h.landingAtBase) causes.push('landing-covered')
  const next = h.nextTerms
  if (next === undefined) causes.push('last-year')
  else if (!(next.living > 0)) causes.push('no-living-next-year')
  else if (before <= essentialsShare(next) && toCents(Math.min(0, 0 - next.netUnclamped)) <= toCents(0 - next.cuttable)) causes.push('essentials')
  const drew = toCents(h.ruleDollars) > 0
  if (causes.length > 0) return { causes, drew }
  return { causes, residual: taken ? 'under-a-cent' : move === 'cut' ? 'skip-instead' : 'cut-instead', drew }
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

/** The ages fact 1 may be read at, latest first (R13), each person's own. */
const DRIFT_AGES = [90, 85, 80] as const

/** R13's four facts and R14's cause ({@link reduceRuleFacts}'s result). Typed in the leaf layer, since a date candidate's
 *  facts cross the worker wire on the date outcome; re-exported here, beside the one function that makes them. */
export type { SpendingRuleFacts } from '@shared/model'

/**
 * Reduce a rule's reading to R13's facts. `ages` is each person's age in sim year 0, in the plan's order (one for a
 * household of one), and `enteredDepletionYears` the entered pass's own run-out years, future for future, which R14's lost
 * futures are paired against. Probability's row and the date sweep both call this, so a date candidate's facts are its own.
 *
 * "Later in life" (fact 1, and fact 4's share in the same year) is the YOUNGER person's age (the first person's where the
 * two are alike): read at an older first person's 90, a spouse 20 years younger has most of the plan still to live, and the
 * futures that run out later were not yet in the figure (the after-run-out review, a couple of 61 and 40: 93% at the older
 * one's 90 with 225 of the 1,366 run-outs in it, 28% at the younger one's 85 with 860). But never a year EARLIER than the
 * older person's own: a year or two to four apart, the younger's 90 can hold fewer than half the futures while the older
 * one's still holds them, and the younger's 85 then comes before it (two men of 67 and 65: 95% at the younger one's 85 with
 * 157 run-outs in it, 81% at the older one's 90 with 479), so the later of the two years is read. Where the younger has no such year there is
 * no figure, never the older one's in its place. `drift.person` says whose age it is, so no screen works it out.
 *
 * The 1-in-10 pick ranks a future that ran out below every funded level (the run-out population council, 2026-12-13;
 * `SpendingRuleFacts.deepest`), and the typical count of years on a limit is the median over the futures with one
 * (measured ruling 4, `SpendingRuleFacts.yearsOnLimitMedian`), as the typical count of funded years above the plan is over
 * the futures with one (council P's Q1, `SpendingRuleFacts.yearsAbovePlanMedian`). A future flagged on a limit with no count of years on one
 * throws: the fold writes the two together. So does a future flagged on a limit and not under its plan in any year
 * (`SpendingRuleFacts.yearBelowPlanFutures`, B-H5 of fix round 2): the words print that count as the larger one. So does
 * a 1-in-10 level whose count of futures with a year below the plan (`RuleDeepestLevel.futuresAtOrBelowBelowPlan`) is over
 * either count it sits inside.
 */
export function reduceRuleFacts(
  read: SpendingRuleRead,
  ages: readonly number[],
  enteredDepletionYears: readonly DepletionYear[],
): SpendingRuleFacts {
  const futures = read.depletionYears.length
  if (enteredDepletionYears.length !== futures) {
    throw new Error('[spendingRule] reduceRuleFacts: the entered run-out years and the rule’s reading hold different numbers of futures')
  }
  const guardrails = read.style === 'guardrails'

  const [firstAge, secondAge] = ages
  if (firstAge === undefined) throw new Error('[spendingRule] reduceRuleFacts: no person’s age to read the facts at — a defect')
  // A person's latest age of the three whose year holds at least half the futures living and a typical figure.
  const latest = (person: 0 | 1, ageNow: number) => {
    for (const age of DRIFT_AGES) {
      const year = age - ageNow
      if (!Number.isInteger(year) || year < 0 || year >= read.medianRatioByYear.length) continue
      const living = read.livingCountByYear[year] ?? 0
      const ratio = read.medianRatioByYear[year] ?? RULE_NO_VALUE
      if (living * 2 >= futures && living > 0 && ratio !== RULE_NO_VALUE) return { person, age, year, ratio, living }
    }
    return undefined
  }
  const secondYounger = secondAge !== undefined && secondAge < firstAge
  const younger = secondYounger ? latest(1, secondAge) : latest(0, firstAge)
  const older = secondAge === undefined ? undefined : secondYounger ? latest(0, firstAge) : latest(1, secondAge)
  const at = younger !== undefined && older !== undefined && older.year > younger.year ? older : younger
  let drift: SpendingRuleFacts['drift']
  if (at !== undefined) {
    // U11 round 1, item E1: how many of the futures this median is over had run out by its year (each sits in it at
    // what that year paid, `foldRuleFuture`). The fold counts it beside the ratio it pushes, so it can never exceed
    // `living`.
    const ranOutBy = read.ranOutByYear[at.year]
    if (ranOutBy === undefined || !Number.isInteger(ranOutBy) || ranOutBy < 0 || ranOutBy > at.living) {
      throw new Error(`[spendingRule] reduceRuleFacts: year ${at.year}'s count of run-out futures does not fit its ${at.living} living — a defect`)
    }
    drift = { ...at, ranOutBy }
  }

  let cutFutures = 0
  let anyCut = 0
  let afterDeath = 0
  let onLimit = 0
  let belowPlan = 0
  let runOuts = 0
  let lost = 0
  let lostAbove = 0
  let saved = 0
  let savedBelow = 0
  let pastCutAge = 0
  // Measured ruling 4: each counted future's number of funded years on a limit, for its median (the futures `onLimit`
  // counts, exactly: the fold keeps `yearOnLimit` 1 where, and only where, this count is above 0).
  const yearsOnLimit: number[] = []
  // Council P's Q1: each future's number of funded years above its plan, where it has any, for the count and its median.
  const yearsAbove: number[] = []
  for (let i = 0; i < futures; i++) {
    // B-H5 (fix round 2): any funded year under its plan at the cent, over the same funded years.
    if (read.yearBelowPlan[i] === 1) belowPlan++
    const above = read.yearsAbovePlan[i] ?? 0
    if (above > 0) yearsAbove.push(above)
    if (read.yearOnLimit[i] === 1) {
      onLimit++
      const years = read.yearsOnLimit[i] ?? 0
      if (!(years > 0)) throw new Error(`[spendingRule] reduceRuleFacts: future ${i} has a year on a limit and no count of years on one — a defect`)
      if (read.yearBelowPlan[i] !== 1) throw new Error(`[spendingRule] reduceRuleFacts: future ${i} has a year on a limit and no year under its plan — a defect`)
      yearsOnLimit.push(years)
    }
    if (guardrails) {
      if ((read.cuts[i] ?? 0) - (read.cutsAfterDeath[i] ?? 0) > 0) cutFutures++
      if ((read.cuts[i] ?? 0) > 0) anyCut++
      if ((read.cutsAfterDeath[i] ?? 0) > 0) afterDeath++
    } else if ((read.yearsAtLowerBound[i] ?? 0) > 0 || (read.yearsAtEssentials[i] ?? 0) > 0) {
      // Bound events, the measure record's count; no sentence prints it (`SpendingRuleFacts.cutFutures`).
      cutFutures++
    }
    // R14's pair on the same futures: lost (runs out with the rule, lasts as entered) and its mirror, saved (runs out as
    // entered, lasts with the rule; section E part 2, council wf_bb695dec-cde item 1c). Each with its cause on FUNDED years
    // at the cent: a year above the plan before the run-out (`yearsAbovePlan`), a year under it (`yearBelowPlan`; a saved
    // future lasts, so every year it ran is funded).
    const ranOut = read.depletionYears[i] !== NEVER_DEPLETED
    if (ranOut) {
      runOuts++
      if (guardrails && read.ranOutPastCutAge[i] === 1) pastCutAge++
      if (enteredDepletionYears[i] === NEVER_DEPLETED) {
        lost++
        if ((read.yearsAbovePlan[i] ?? 0) > 0) lostAbove++
      }
    } else if (enteredDepletionYears[i] !== NEVER_DEPLETED) {
      saved++
      if (read.yearBelowPlan[i] === 1) savedBelow++
    }
  }

  // The 1-in-10 deepest year, over all futures (the run-out population council, wf_a4311f41-1e3, 2026-12-13): every
  // future that ran out under the rule ranks below every funded level, by a branch on its run-out year (never a made-up
  // ratio), run-outs among themselves earliest first; then the funded futures by their lowest ratio (a future the rule
  // never started in counts as 1, never left out). The future at the tenth percentile, nearest rank, is the pick.
  let deepest: SpendingRuleFacts['deepest']
  if (futures > 0) {
    const order = Array.from({ length: futures }, (_, i) => i)
    const ranOutAt = (i: number): DepletionYear => read.depletionYears[i] ?? NEVER_DEPLETED
    const ratioOf = (i: number): number => {
      const r = read.lowestRatio[i] ?? RULE_NO_VALUE
      return r === RULE_NO_VALUE ? 1 : r
    }
    order.sort((a, b) => {
      const ya = ranOutAt(a)
      const yb = ranOutAt(b)
      const outA = ya !== NEVER_DEPLETED
      const outB = yb !== NEVER_DEPLETED
      if (outA !== outB) return outA ? -1 : 1
      if (outA) return ya - yb || a - b
      return ratioOf(a) - ratioOf(b) || a - b
    })
    const pick = order[Math.max(0, Math.ceil(futures / 10) - 1)]
    const anyMet = read.limitsMet.couple !== undefined || read.limitsMet.alone !== undefined
    // Below the plan at the cent (pass 3c, the 3b verification's ranges R4), the grain every limit is read on: a year a
    // fraction of a cent under its plan was cut by nothing a sentence can print.
    const belowPlan = (i: number): boolean => toCents((read.lowestPlanLiving[i] ?? RULE_NO_VALUE) - (read.lowestRuleLiving[i] ?? RULE_NO_VALUE)) > 0
    if (pick !== undefined && ranOutAt(pick) !== NEVER_DEPLETED) {
      // The pick ran out: there is no level (at least 1 in 10 futures run out). The funded years' limit figures ride
      // along where some funded year met a limit, for the pinned form the council routes this case to.
      deepest = { ranOut: true, limit: anyMet ? read.limitsMet : undefined }
    } else if (pick !== undefined && ratioOf(pick) < 1 && belowPlan(pick) && (read.lowestRatioYear[pick] ?? RULE_NO_VALUE) !== RULE_NO_VALUE) {
      const level = ratioOf(pick)
      // The council's item 3a: every future at or below the picked level, within the tolerance (a tie at a limit splits
      // by a float step), over all futures (the population the count's words name, insight 141): every future that ran
      // out (each ranks below every funded level), and every funded future at or below the level. Of those, the ones
      // with a funded year below the plan (`yearBelowPlan`, the first count's reach): a run-out can join the count after
      // spending at or above the plan in every funded year, so the two counts part wherever such a run-out falls in it.
      let futuresAtOrBelow = 0
      let futuresAtOrBelowBelowPlan = 0
      for (let i = 0; i < futures; i++) {
        if (ranOutAt(i) !== NEVER_DEPLETED || ratioOf(i) <= level + RULE_RATIO_TOLERANCE) {
          futuresAtOrBelow++
          if (read.yearBelowPlan[i] === 1) futuresAtOrBelowBelowPlan++
        }
      }
      const rep = tieRepresentative(read, level, pick)
      const code = read.lowestAtLimit[rep]
      const atLimit = code === RULE_LIMIT.lower ? 'lower' : code === RULE_LIMIT.essentials ? 'essentials' : 'none'
      deepest = {
        ratio: level,
        year: read.lowestRatioYear[rep] ?? RULE_NO_VALUE,
        ruleLiving: read.lowestRuleLiving[rep] ?? RULE_NO_VALUE,
        planLiving: read.lowestPlanLiving[rep] ?? RULE_NO_VALUE,
        futuresAtOrBelow,
        futuresAtOrBelowBelowPlan,
        atLimit,
        alone: atLimit === 'none' ? read.lowestAlone[rep] === 1 : undefined,
        limit: atLimit === 'none' || !anyMet ? undefined : read.limitsMet,
      }
    }
  }
  // The level's futures with a year below the plan sit inside both counts by construction: a count over either would print
  // a part larger than its whole, so it is a defect.
  if (deepest !== undefined && deepest.ranOut !== true && (deepest.futuresAtOrBelowBelowPlan > deepest.futuresAtOrBelow || deepest.futuresAtOrBelowBelowPlan > belowPlan)) {
    throw new Error(`[spendingRule] reduceRuleFacts: the 1-in-10 level's ${deepest.futuresAtOrBelowBelowPlan} futures with a year below the plan do not fit its ${deepest.futuresAtOrBelow} futures or the ${belowPlan} with a year below the plan — a defect`)
  }
  const metKinds = new Set([read.limitsMet.couple?.kind, read.limitsMet.alone?.kind].filter((k) => k !== undefined))
  const limitsMet = metKinds.size === 0 ? undefined : metKinds.size === 1 && !metKinds.has('both') ? [...metKinds][0] : 'both'

  let survivorDrift: SpendingRuleFacts['survivorDrift']
  if (!guardrails && drift !== undefined) {
    const n = read.survivorCountByYear[drift.year] ?? 0
    const ratio = read.survivorMedianRatioByYear[drift.year] ?? RULE_NO_VALUE
    if (n > 0 && ratio !== RULE_NO_VALUE) {
      // U11 round 2, item P1: how many of the `n` futures this median is over had run out by its year (each sits in it at
      // what that year paid), fact 1's own guard. The fold counts it beside the ratio it pushes, so it can never exceed `n`.
      const ranOutBy = read.survivorRanOutByYear[drift.year]
      if (ranOutBy === undefined || !Number.isInteger(ranOutBy) || ranOutBy < 0 || ranOutBy > n) {
        throw new Error(`[spendingRule] reduceRuleFacts: year ${drift.year}'s count of run-out survivor futures does not fit its ${n} — a defect`)
      }
      const lowerLimit = read.survivorLowerLimitByYear[drift.year] ?? RULE_NO_VALUE
      const survivorPlan = read.survivorPlanLivingByYear[drift.year] ?? RULE_NO_VALUE
      const couplePlan = read.couplePlanLivingByYear[drift.year] ?? RULE_NO_VALUE
      const whole = lowerLimit !== RULE_NO_VALUE && survivorPlan !== RULE_NO_VALUE && couplePlan !== RULE_NO_VALUE
      survivorDrift = { ratio, futures: n, ranOutBy, limit: whole ? { lowerLimit, survivorPlan, couplePlan } : undefined }
    }
  }

  // R9's floors (passes 4 and 5): the plan's own essentials with everyone living (a household of one's sit here) and with
  // one person living, each over every year that hands the rule that base's terms (the by-year figure is a plan figure,
  // the same in every future). A base with no value in any year is absent (the one-person base for a household of one).
  const together = essentialsSpan(read.coupleEssentialsByYear)
  const alone = essentialsSpan(read.survivorEssentialsByYear)

  // Fact 3's figure (the year after a run-out, KTD7), copied as the reading holds it, each base checked: a base's counts
  // must fit the run (its futures ran out, so never more than the run-outs) and its medians be finite. A defect throws.
  const afterRunOut = read.afterRunOut === undefined ? undefined : checkedAfterRunOut(read.afterRunOut, runOuts)

  return {
    style: read.style,
    futures,
    drift,
    cutFutures,
    anyCutFutures: guardrails ? anyCut : undefined,
    yearOnLimitFutures: onLimit,
    ...(yearsOnLimit.length > 0 ? { yearsOnLimitMedian: median(yearsOnLimit.sort((a, b) => a - b)) } : {}),
    yearBelowPlanFutures: belowPlan,
    yearAbovePlanFutures: yearsAbove.length,
    ...(yearsAbove.length > 0 ? { yearsAbovePlanMedian: median(yearsAbove.sort((a, b) => a - b)) } : {}),
    limitsMet,
    deepest,
    runOuts,
    runOutsPastCutAge: guardrails ? pastCutAge : undefined,
    afterDeathCutFutures: guardrails ? afterDeath : undefined,
    survivorDrift,
    lostFutures: lost,
    lostFuturesAbovePlan: lostAbove,
    savedFutures: saved,
    savedBelowPlan: savedBelow,
    ...(together !== undefined ? { coupleEssentials: together } : {}),
    ...(alone !== undefined ? { survivorEssentials: alone } : {}),
    ...(afterRunOut !== undefined ? { afterRunOut } : {}),
  }
}

/** Fact 3's block as {@link reduceRuleFacts} copies it from the reading (never the reading's own object), each base's figures
 *  checked against the run's `runOuts`; a block with neither base, or a base that does not fit, throws. `futures` may pass
 *  `years`: a future whose every such year has no living spending in the plan counts in the first and in no pair. */
function checkedAfterRunOut(b: RuleAfterRunOut, runOuts: number): RuleAfterRunOut {
  const base = (x: RuleAfterRunOutBase | undefined, name: string): RuleAfterRunOutBase | undefined => {
    if (x === undefined) return undefined
    const whole = (n: number) => Number.isInteger(n) && n >= 0
    if (
      !whole(x.years) || !whole(x.futures) || !whole(x.yearsWithNothing) || !whole(x.futuresWithNothing) || !whole(x.yearsEnteredOut) ||
      x.years < 1 || x.futures < 1 || x.futures > runOuts || x.yearsWithNothing > x.years || x.yearsEnteredOut > x.years ||
      x.futuresWithNothing > x.futures || x.futuresWithNothing > x.yearsWithNothing || (x.futuresWithNothing === 0) !== (x.yearsWithNothing === 0) ||
      ![x.livingPaid, x.livingEntered, x.essentialsLow, x.essentialsHigh].every(Number.isFinite) ||
      x.livingPaid < 0 || x.livingEntered < 0 || x.essentialsLow > x.essentialsHigh
    ) {
      throw new Error(`[spendingRule] reduceRuleFacts: fact 3's ${name} base of the years after a run-out does not fit the run's ${runOuts} run-outs — a defect`)
    }
    return {
      livingPaid: x.livingPaid,
      livingEntered: x.livingEntered,
      essentialsLow: x.essentialsLow,
      essentialsHigh: x.essentialsHigh,
      years: x.years,
      futures: x.futures,
      yearsWithNothing: x.yearsWithNothing,
      futuresWithNothing: x.futuresWithNothing,
      yearsEnteredOut: x.yearsEnteredOut,
    }
  }
  const couple = base(b.couple, 'everyone-living')
  const alone = base(b.alone, 'one-of-you')
  if (couple === undefined && alone === undefined) throw new Error('[spendingRule] reduceRuleFacts: fact 3’s block holds neither base — a defect (an empty block is absent)')
  return { ...(couple !== undefined ? { couple } : {}), ...(alone !== undefined ? { alone } : {}) }
}

/** A by-year essentials array's lowest and highest over the years that hold a value; `undefined` where none does (never
 *  `Infinity` on the wire). */
function essentialsSpan(byYear: readonly number[]): { readonly low: number; readonly high: number } | undefined {
  let low = Number.POSITIVE_INFINITY
  let high = Number.NEGATIVE_INFINITY
  for (const v of byYear) {
    if (v === RULE_NO_VALUE || !Number.isFinite(v)) continue
    if (v < low) low = v
    if (v > high) high = v
  }
  return low <= high ? { low, high } : undefined
}

/** Pass 3 (the review's blocker 4, attack 3 off a limit): the future whose lowest year stands for the pick's level, taken
 *  by content, never by the sort's index. Among the FUNDED futures whose lowest ratio is within the tolerance of `level`
 *  (the pick among them; a future that ran out is never in the tie, the run-out population council): the base most of
 *  their low years fall in (one person's only where those outnumber the couple's), then the earliest low year in that
 *  base, then the lowest future index. */
function tieRepresentative(read: SpendingRuleRead, level: number, pick: number): number {
  const tied: number[] = []
  for (let i = 0; i < read.lowestRatio.length; i++) {
    if ((read.depletionYears[i] ?? NEVER_DEPLETED) !== NEVER_DEPLETED) continue
    const r = read.lowestRatio[i] ?? RULE_NO_VALUE
    if (r !== RULE_NO_VALUE && (read.lowestRatioYear[i] ?? RULE_NO_VALUE) !== RULE_NO_VALUE && Math.abs(r - level) <= RULE_RATIO_TOLERANCE) tied.push(i)
  }
  const aloneCount = tied.filter((i) => read.lowestAlone[i] === 1).length
  const alone = aloneCount > tied.length - aloneCount
  let rep = -1
  for (const i of tied) {
    if ((read.lowestAlone[i] === 1) !== alone) continue
    if (rep < 0 || read.lowestRatioYear[i]! < read.lowestRatioYear[rep]!) rep = i
  }
  return rep < 0 ? pick : rep
}

// ---------------------------------------------------------------------------
// The rule's pass through a year loop (U2; KTD2, KTD4 to KTD7). Both loops (`runDecumulation` and
// `runTaxAwareDecumulation`) call the same two helpers, the way they share `stockDropAt` / `droppedState`, so the
// order of a rule year can't drift between the spine and the overlay.
// ---------------------------------------------------------------------------

/**
 * What the ENTERED pass records for the rule's pass (KTD4, KTD6): each year's watched dollars (KTD9's function over
 * that pass's own locals; on the spine, the year's net withdrawal) and its year-end credits (deposits, a left-over
 * credit, one-time money: what `stepYear` credits). An observation: the entered pass writes it and never reads it,
 * and it exists only when a rule is present. The caller sizes both arrays to the future's horizon, filled with 0, so
 * a year the entered pass never reached (after it ran out) reads as drawing and crediting nothing. The run-out year
 * itself records no credit (a year that runs out credits nothing), and its dollars are, on the spine, the dollars the
 * year tried to draw (its net), and on the tax loop the capped draws (what the accounts could still pay: the
 * allocation stops at what is there).
 */
export interface RuleEnteredRecord {
  readonly dollars: number[]
  readonly credits: number[]
  /** The inherited balance leaving the run each year as entered: the figure the entered pass's own opening savings
   *  leave out (0 on the spine, and in any year nothing leaves). The steady-market savings lose it at the year's open. */
  readonly exits: number[]
}

/** The skip's two inflation figures (KTD5), each the one the engine already uses for its job: the real return a
 *  nominal zero comes to (`shockYearStockReturn`'s line) triggers it, and the year's rate on the price index sizes it.
 *  Present only when the rule is Guardrails with the skip on. */
export interface RuleSkipFrame {
  readonly zeroNominalReal: number
  /** Index `t`: sim year `t`'s rate on the price index (the step from its calendar year into the next, less 1). */
  readonly priceRates: readonly number[]
}

/** One future's record of its rule pass, written by {@link rulePassNet} and {@link rulePassSettle} and read once the
 *  pass is done ({@link foldRuleFuture}). Every per-year array is indexed by `t` and holds one entry per year the
 *  loop opened, the run-out year included. */
export interface RuleFutureTally {
  /** The opening savings the year's rule read (KTD9's figure, after any market drop). */
  readonly opening: number[]
  /** The year's living spending under the rule, as recorded, over its living spending as entered. */
  readonly ratio: number[]
  /** The year's living spending under the rule, as recorded, and as entered ({@link RULE_NO_VALUE} in a year with no
   *  terms). */
  readonly ruleLiving: number[]
  readonly planLiving: number[]
  /** The dollars the rule moved the year's spending by, as recorded ({@link ruleRecordedDelta}; 0 before the start
   *  year). The year's net with this figure is the net the loop took (R5t), so the ledger's rule track joins the year's
   *  spending to its draw (KTD8); on a Guardrails cut income covers it is smaller than {@link ruleDelta}'s. */
  readonly delta: number[]
  /** The year's {@link RULE_EVENT} flags from its settle (0 in a year that never settled). */
  readonly events: number[]
  /** Guardrails: the multiplier next year would have had without the cut the last settle fired, held until the
   *  year it lands (the cut is counted there). */
  pendingCutWithout: number | undefined
  /** Flagged cuts, by what the landing year recorded against the rule with no cut in it: `cuts` changed it;
   *  `cutsStoppedWhole` took the same dollars either way (the skip alone already reaches the essentials: a cut the
   *  landing year's essentials share stops whole is flagged held back and reaches neither count); `cutsAfterDeath` are
   *  those of `cuts` landing in the first-death year or the three years after it. */
  cuts: number
  cutsStoppedWhole: number
  cutsAfterDeath: number
  /** The settle's flags, counted. */
  raises: number
  skips: number
  yearsAtEssentials: number
  yearsAtLowerBound: number
  yearsAtUpperBound: number
}

export const newRuleFutureTally = (): RuleFutureTally => ({
  opening: [],
  ratio: [],
  ruleLiving: [],
  planLiving: [],
  delta: [],
  events: [],
  pendingCutWithout: undefined,
  cuts: 0,
  cutsStoppedWhole: 0,
  cutsAfterDeath: 0,
  raises: 0,
  skips: 0,
  yearsAtEssentials: 0,
  yearsAtLowerBound: 0,
  yearsAtUpperBound: 0,
})

/** One future's rule pass, as a year loop runs it (KTD2): the rule, the future's opening facts, the year terms the
 *  cash call gave, the entered pass's record, the steady growth factor, the skip's frame, and the state and tally the
 *  two calls change. */
export interface RulePass {
  readonly rule: SpendingRule
  readonly facts: RuleFutureFacts
  /** Index `t`: the year's terms from `cashTermsForYear` (`undefined` in a clamped working year, which falls before
   *  the start year). */
  readonly terms: readonly (SpendingRuleYearTerms | undefined)[]
  readonly entered: { readonly dollars: readonly number[]; readonly credits: readonly number[]; readonly exits: readonly number[] }
  /** `steadyGrowthFactor(params)`, handed in, never re-derived. */
  readonly steadyGrowth: SteadyGrowth
  readonly skip: RuleSkipFrame | undefined
  readonly state: RuleState
  readonly tally: RuleFutureTally
  /** The year after a run-out (`docs/plans/features/after-run-out-build-spec.md`, KTD5, KTD6): the future's run-out tail,
   *  filled by the pass. On a tax-on overlay it is the sink the rule's own `runTaxAwareDecumulation` call writes
   *  (`runOutTailOut`); on the spine and a tax-off overlay `simulate` fills it from the rule terms alone, tax and
   *  premiums 0. Empty for a future that lasts. Optional in the type (the tests' hand-built passes carry none); every
   *  pass `simulate` builds carries it, and on a run-out future `simulate` checks it holds the run-out year and every
   *  year after it, with no working marker from the start year on, inside the rule pass's catch (R6). The fold reads it
   *  in its two per-year pushes and fact 3's pairs ({@link foldRuleFuture}, KTD5, KTD7). */
  readonly runOutTail?: RunOutTailEntry[]
  /** By sim year, the share of savings that year would have drawn without its one-year costs
   *  ({@link withSharesWithoutOneOffs}). Absent on every pass that sets no starting share in a year with one. */
  readonly sharesWithoutOneOffs?: ReadonlyMap<number, ShareWithoutOneOffs | null>
  /** PRESENT only on the short run that finds one of those shares: the loop stops once `year` has settled, and the settle
   *  leaves that year's watched share here. Its caller also takes that year's home sales out of the run's one-time money. */
  readonly shareRun?: { readonly year: number; share: number | undefined }
}

/**
 * `pass` with the starting shares it will need for a year that holds a one-year cost, or `pass` itself where it needs none.
 *
 * Guardrails sets its starting share in its first year and again at a first death. Where that year holds what ONE EVENT costs
 * in one year, the share is what the SAME year would have drawn without it. Three things are out, all in one run:
 *  - a purchase that does not come every year, and a loan's early payoff: the year's terms carry both;
 *  - a home sale: `sellsIn` says the year's bills hold one (its gain taxed, here where the marketplace discount can go too),
 *    and `run` drops it from the one-time money of a pass that carries `shareRun`.
 * Everything else stays in, a loan's own payments, care, premiums and a conversion's tax with it (`docs/architecture.md`, the
 * Guardrails bullet, has both lists).
 *
 * `run` (the future's own year loop) finds it: the same future, with those costs taken out of that one year, run through that
 * year and stopped. Up to that year the two runs are one, so it opens on the same savings at the same multiplier (but for a
 * move that lands in a first death's year, which the year before decides on that year's need). The first year's share is found
 * first, since the run to a later first death starts from it.
 *
 * A run of its own on purpose, and never a second settle inside the loop: every plan runs that loop, and the few lines a
 * second settle needs there slowed plans with no rule by 3% to 12% (2026-12-23). This way only Guardrails with such a cost in
 * such a year pays. A run that ends before the year has settled leaves `null`. Mostly the pass ends there too and never reads
 * it. But income a cost brings (a sale's gain, a dollar drawn for a car) can win a marketplace discount, so a year can run out
 * of money without the cost and not with it. No share exists then, and the rule starts from the year's own.
 */
export function withSharesWithoutOneOffs(pass: RulePass, run: (shareRun: RulePass) => unknown, sellsIn: (t: number) => boolean): RulePass {
  const { facts, terms } = pass
  if (pass.rule.style !== 'guardrails') return pass
  let shares: Map<number, ShareWithoutOneOffs | null> | undefined
  for (const year of [facts.startYear, facts.firstDeathYear]) {
    if (year === undefined || year < facts.startYear || shares?.has(year) === true) continue
    const held = terms[year]
    if (held === undefined) continue
    const { oneOffs, loanPayoffs, ...rest } = held
    const without: OneYearCost[] = []
    if (oneOffs !== undefined) without.push('purchase')
    if (sellsIn(year)) without.push('homeSale')
    if (loanPayoffs !== undefined) without.push('loanPayoff')
    if (without.length === 0) continue
    const { runOutTail: _tail, ...base } = pass
    const shareRun: { readonly year: number; share: number | undefined } = { year, share: undefined }
    run({
      ...base,
      terms: terms.map((x, t) => (t === year ? { ...rest, netUnclamped: held.netUnclamped - (oneOffs ?? 0) - (loanPayoffs ?? 0) } : x)),
      state: newRuleState(),
      tally: newRuleFutureTally(),
      ...(shares !== undefined ? { sharesWithoutOneOffs: shares } : {}),
      shareRun,
    })
    shares ??= new Map()
    shares.set(year, shareRun.share === undefined ? null : { share: shareRun.share, without })
  }
  return shares === undefined ? pass : { ...pass, sharesWithoutOneOffs: shares }
}

/** What a year loop is handed for a rule (both loops alike): the entered pass's record to write, or the rule's pass
 *  to run. Absent, no rule code runs in the loop. */
export type RuleLoop =
  | { readonly record: RuleEnteredRecord; readonly pass?: never }
  | { readonly pass: RulePass; readonly record?: never }

/** What the savings lost today, read in the plan's first year alone ({@link SpendingRule}'s `lostTodayReal`). */
const lostToday = (rule: SpendingRule, t: number): number | undefined => (t === 0 ? rule.lostTodayReal : undefined)

/** The years a cut that lands is counted apart (R13's fact 4): the first-death year `d` itself and the three after it,
 *  `d` to `d + 3`. A cut landing in `d` was fired at `d − 1` and shrinks the restart's scale (the council, 2026-12-11). */
const AFTER_DEATH_YEARS = 3

/**
 * CALL 1 in a loop: year `t`'s net on the rule's pass, formed after the year's market drop and before the first reader
 * of the net (KTD2). `opening` is the year's opening savings (KTD9's figure), `beforeDrop` the same figure before a market
 * drop this year (only the start year reads it); `literalNet` is the loop's literal read
 * of the year's net, returned untouched before the start year. From the start year on the net is
 * `max(0, netUnclamped + ruleDelta(m, terms))` (KTD3). Records the year in the tally at the recorded figure (R5t,
 * {@link ruleRecordedDelta}), and counts the cut the last settle fired, if any, in this year, the one it lands in: a
 * cut is counted when the recorded spending differs, at the cent, from what the rule with no cut would have recorded. The entered
 * pass's inherited exit for the year leaves the steady-market savings at the open (`openRuleYear`). Terms that are
 * not finite numbers throw.
 */
export function rulePassNet(pass: RulePass, t: number, opening: number, literalNet: number, beforeDrop = opening): number {
  const { rule, facts, state, tally } = pass
  const lost = lostToday(rule, t)
  const terms = pass.terms[t]
  const enteredExit = pass.entered.exits[t]
  if (enteredExit === undefined) {
    throw new Error(`[spendingRule] rulePassNet: the entered record has no exit for year ${t} — a defect (the record covers the horizon)`)
  }
  const m = openRuleYear(state, rule, facts, t, opening, enteredExit, lost === undefined ? beforeDrop : beforeDrop + lost)
  tally.opening[t] = opening
  tally.events[t] = 0
  if (t < facts.startYear) {
    // Before the start the rule does nothing (R5a): the year is the plan's own.
    tally.ratio[t] = 1
    tally.ruleLiving[t] = terms === undefined ? RULE_NO_VALUE : terms.living
    tally.planLiving[t] = terms === undefined ? RULE_NO_VALUE : terms.living
    tally.delta[t] = 0
    return literalNet
  }
  if (terms === undefined) {
    throw new Error('[spendingRule] rulePassNet: a rule year with no terms — a defect (from the start year no one is working, so every year carries them, R5a)')
  }
  if (!finiteTerms(terms)) {
    throw new Error(`[spendingRule] rulePassNet: year ${t}'s terms are not finite numbers (its need before the hold at 0, its living spending or its cuttable dollars)`)
  }
  // The money reads `delta`; the record reads `recorded` (R5t: on the Guardrails pass a cut is recorded only down to
  // what income alone pays). The two give the same net, so the return below is the built one.
  const delta = ruleDelta(m, terms)
  const recorded = ruleRecordedDelta(rule, m, terms)
  tally.ratio[t] = livingRatioAt(recorded, terms)
  tally.ruleLiving[t] = terms.living + recorded
  tally.planLiving[t] = terms.living
  tally.delta[t] = recorded
  const without = tally.pendingCutWithout
  if (without !== undefined) {
    tally.pendingCutWithout = undefined
    // Both comparisons on the difference at the cent, as the label law reads its pair.
    if (toCents(recorded - ruleRecordedDelta(rule, without, terms)) !== 0) {
      tally.cuts++
      const d = facts.firstDeathYear
      if (d !== undefined && t >= d && t <= d + AFTER_DEATH_YEARS) tally.cutsAfterDeath++
    } else if (toCents(delta - ruleDelta(without, terms)) === 0 && terms.living > 0) {
      // (`pendingCutWithout` is set only on Guardrails with a cut size above 0, `rulePassSettle`'s `before`.)
      // A flagged cut, on a year with living spending, that took the same dollars as the rule with no cut would have:
      // the essentials stopped it whole against that rule (its skip alone reaches them). (A cut the give-back absorbs,
      // the two multipliers taking different dollars that income pays either way, is neither: it changed no recorded
      // spending and the essentials did not stop it. A cut the landing year's essentials share stops whole never gets
      // here: the settle flags it held back.)
      tally.cutsStoppedWhole++
    }
  }
  return Math.max(0, terms.netUnclamped + delta)
}

/**
 * Year `t`'s income above its spending on the rule's pass, after {@link rulePassNet} formed the year: from the start year
 * on, from the spending the pass RECORDED ({@link ruleRecordedDelta}), so a dollar the record says was spent never pays a
 * bill too; before it, the plan's own (`entered`).
 */
export function ruleIncomeAboveSpending(pass: RulePass, t: number, entered: number): number {
  const terms = pass.terms[t]
  const recorded = pass.tally.delta[t]
  if (t < pass.facts.startYear) return entered
  if (terms === undefined || recorded === undefined) throw new Error(`[spendingRule] ruleIncomeAboveSpending: year ${t} has no terms or no recorded spending — a defect (rulePassNet runs first)`)
  return Math.max(0, 0 - (terms.netUnclamped + recorded))
}

/**
 * The year's blended real return for the skip (KTD5), on the rule's path only: the year's stock and bond returns at
 * the target weight (`stepYear` rebalances to it before the returns land). In a year a market drop lands (R5h) it is
 * the drop compounded with the year's growth: `dropRatio` is the year's total after the drop over its total before;
 * `undefined` there (a total of 0 before the drop) gives no return and no skip.
 */
export function ruleYearReturn(
  stockWeight: number,
  realStock: number,
  realBond: number,
  shockYear: boolean,
  dropRatio: number | undefined,
): number | undefined {
  const growth = stockWeight * (1 + realStock) + (1 - stockWeight) * (1 + realBond)
  if (!shockYear) return growth - 1
  return dropRatio === undefined ? undefined : dropRatio * growth - 1
}

/**
 * CALL 2 in a loop: settle funded year `t` on the rule's pass (KTD2). `ruleDollars` is the year's watched dollars on
 * this pass (KTD9; on the spine, its net withdrawal), `realReturn` the year's return ({@link ruleYearReturn}). Reads
 * the year's opening from the tally, the entered pass's dollars and credits from its record and next year's terms from
 * the pass, sizes the skip, and counts the settle's flags. A flagged cut is held as the multiplier the next year would
 * have had with no cut in the rule (the same settle run on a copy of the state with the cut's size at 0, so the figure
 * is exact; where the cut held a skip back, that settle takes the skip), and counted when it lands.
 */
export function rulePassSettle(pass: RulePass, t: number, ruleDollars: number, realReturn: number | undefined): void {
  const { rule, facts, state, tally } = pass
  if (t < facts.startYear) return
  const terms = pass.terms[t]
  const opening = tally.opening[t]
  const enteredDollars = pass.entered.dollars[t]
  const enteredCredits = pass.entered.credits[t]
  if (terms === undefined || opening === undefined || enteredDollars === undefined || enteredCredits === undefined) {
    throw new Error(`[spendingRule] rulePassSettle: year ${t} has no terms, no opening or no entered record — a defect (the loop opens a year before settling it, and the record covers the horizon)`)
  }
  let skipFactor: number | undefined
  if (rule.style === 'guardrails' && rule.skipInflationAfterLoss) {
    const priceRate = pass.skip?.priceRates[t]
    if (pass.skip === undefined || priceRate === undefined) {
      throw new Error(`[spendingRule] rulePassSettle: the skip needs the year’s two inflation figures (year ${t}) — a defect`)
    }
    // A fall today is compounded into the first year's return, as a market drop is ({@link ruleYearReturn}): the savings left,
    // over the savings before it, times the year's own growth.
    const lost = lostToday(rule, t)
    const yearReturn = lost === undefined || realReturn === undefined ? realReturn : (1 - lost / state.startOpening) * (1 + realReturn) - 1
    skipFactor = ruleSkipFactor(rule, yearReturn, pass.skip.zeroNominalReal, priceRate)
  }
  // The landing year's terms (R5n's gate). The terms cover the future's own horizon, so only its last year has none.
  const nextTerms = pass.terms[t + 1]
  if (nextTerms === undefined && t + 1 < pass.terms.length) {
    throw new Error(`[spendingRule] rulePassSettle: year ${t + 1} has no terms — a defect (from the start year on every year carries them, R5a)`)
  }
  const shareWithoutOneOffs = pass.sharesWithoutOneOffs?.get(t)
  const y: RuleSettleYear = { t, opening, ruleDollars, enteredDollars, enteredCredits, steadyGrowth: steadyGrowthAt(pass.steadyGrowth, t), terms, nextTerms, skipFactor, ...(shareWithoutOneOffs !== undefined ? { shareWithoutOneOffs } : {}) }
  const before: RuleState | undefined = rule.style === 'guardrails' && rule.cutSize > 0 ? { ...state } : undefined
  const events = settleRuleYear(state, rule, facts, y)
  tally.events[t] = events
  if ((events & RULE_EVENT.cut) !== 0) {
    // A flagged cut lowered the landing year's recorded spending (the label law), so the rule is Guardrails with a cut
    // size above 0: a cut of size 0 moves nothing and is flagged held back.
    if (before === undefined || rule.style !== 'guardrails') {
      throw new Error(`[spendingRule] rulePassSettle: year ${t} carries a cut flag on a rule that cannot cut — a defect`)
    }
    settleRuleYear(before, { ...rule, cutSize: 0 }, facts, y)
    tally.pendingCutWithout = before.m
  }
  if ((events & RULE_EVENT.raise) !== 0) tally.raises++
  if ((events & RULE_EVENT.skip) !== 0) tally.skips++
  if ((events & RULE_EVENT.heldAtEssentials) !== 0) tally.yearsAtEssentials++
  if ((events & RULE_EVENT.atLowerBound) !== 0) tally.yearsAtLowerBound++
  if ((events & RULE_EVENT.atUpperBound) !== 0) tally.yearsAtUpperBound++
  if (pass.shareRun?.year === t) pass.shareRun.share = watchedRate(ruleDollars, startShareSavings(state, facts, t, opening))
}

/**
 * The ledger's rule track (KTD8): what the rule did in year `t`, for the row the tax loop records on the rule's pass
 * (`ledgerOut` beside `spendingRule: { pass }`). Called when the row is recorded: at the year's end once it has settled,
 * or at the year the money runs out (which never settles).
 *
 * `ruleDollars` is the loop's own watched dollars for the year (KTD9), and the opening savings are the figure the loop
 * handed {@link rulePassNet}, so `watchedRate` here is the very rate the settle read, and equals the row readers'
 * function over the row's own fields exactly (R29). The living spending pair, the events and Guardrails' test (`x`, its
 * two lines, the level line and the three records beside them, in a year the test was read) come from the pass's own
 * record of the year, and a no-rails year carries its cause; a year whose cut or skip was held back carries why (the
 * settle's own record, the council of 2026-12-13); Floor and Ceiling's two bounds are its shares of the year's living
 * spending as entered, and its rows from the year the plan as entered ran out carry that fact (section E's step 4).
 */
export function ruleLedgerYear(pass: RulePass, t: number, ruleDollars: number): LedgerRuleYear {
  const { rule, facts, state, tally } = pass
  const opening = tally.opening[t]
  if (opening === undefined) throw new Error(`[spendingRule] ruleLedgerYear: year ${t} was never opened on the rule's pass — a defect`)
  const taken = tally.ruleLiving[t]
  const entered = tally.planLiving[t]
  const living = taken !== undefined && entered !== undefined && taken !== RULE_NO_VALUE && entered !== RULE_NO_VALUE
  const terms = pass.terms[t]
  const bounds =
    rule.style === 'floor-and-ceiling' && t >= facts.startYear && terms !== undefined && terms.living > 0
      ? { lower: (1 - rule.lowerShare) * terms.living, upper: (1 + rule.upperShare) * terms.living }
      : undefined
  const events = tally.events[t] ?? 0
  // A no-rails year's cause is the one the year's own test named (the flag and the cause are written together).
  const noRails = (events & RULE_EVENT.noRails) !== 0
  if (noRails && state.lastNoRails === 'none') throw new Error(`[spendingRule] ruleLedgerYear: year ${t} is flagged no-rails with no cause — a defect`)
  // A held cut or skip carries why (the council of 2026-12-13), written by the year's own settle; a held flag with no
  // record, or a residual naming the other move where that move did not fire, is a defect.
  const settledHere = rule.style === 'guardrails' && state.heldYear === t
  const heldCut = (events & RULE_EVENT.cutWithheld) !== 0 ? (settledHere ? state.heldCut : undefined) : undefined
  const heldSkip = (events & RULE_EVENT.skipWithheld) !== 0 ? (settledHere ? state.heldSkip : undefined) : undefined
  if ((events & RULE_EVENT.cutWithheld) !== 0 && heldCut === undefined) throw new Error(`[spendingRule] ruleLedgerYear: year ${t} holds a cut back with no cause — a defect`)
  if ((events & RULE_EVENT.skipWithheld) !== 0 && heldSkip === undefined) throw new Error(`[spendingRule] ruleLedgerYear: year ${t} holds a skip back with no cause — a defect`)
  if (heldCut?.residual === 'skip-instead' && (events & RULE_EVENT.skip) === 0) throw new Error(`[spendingRule] ruleLedgerYear: year ${t} held its cut for a skip that did not fire — a defect`)
  if (heldSkip?.residual === 'cut-instead' && (events & RULE_EVENT.cut) === 0) throw new Error(`[spendingRule] ruleLedgerYear: year ${t} held its skip for a cut that did not fire — a defect`)
  // Floor and Ceiling (section E's step 4): the plan as entered has run out by this year, from the rule's start year on.
  const ranOutAsEntered =
    rule.style === 'floor-and-ceiling' && t >= facts.startYear && facts.ranOutAsEnteredYear !== undefined && t >= facts.ranOutAsEnteredYear
  return {
    watchedRate: watchedRate(ruleDollars, opening),
    ...(rule.style === 'guardrails' && state.startingShare?.year === t ? { startingShare: state.startingShare.share, startingShareWithout: state.startingShare.without } : {}),
    ...(living ? { livingTaken: taken, livingEntered: entered } : {}),
    ...(rule.style === 'guardrails' && state.testYear === t
      ? {
          test: {
            x: state.testX,
            cutLine: 1 + rule.cutTriggerShare,
            raiseLine: 1 - rule.raiseTriggerShare,
            levelLine: state.testLevelLine,
            cutOpen: state.testCutOpen,
            raiseOpen: state.testRaiseOpen,
            raiseBlockedByLevel: state.testRaiseBlocked,
          },
        }
      : {}),
    ...(noRails && state.lastNoRails !== 'none' ? { noRailsCause: state.lastNoRails } : {}),
    ...(heldCut !== undefined ? { heldCut } : {}),
    ...(heldSkip !== undefined ? { heldSkip } : {}),
    ...(ranOutAsEntered ? { ranOutAsEntered: true as const } : {}),
    ...(bounds !== undefined ? { bounds } : {}),
    events,
  }
}

// ---------------------------------------------------------------------------
// The reading, gathered future by future (KTD7). Per future, one set of numbers; per year, the ratios of the futures
// with someone living (and of those in a survivor year), reduced to a median once every future is in.
// ---------------------------------------------------------------------------

/** The rule's reading while the futures come in. */
export interface RuleReadingBins {
  readonly depletionYears: DepletionYear[]
  survivors: number
  readonly lowestRatio: number[]
  readonly lowestRatioYear: number[]
  readonly lowestRuleLiving: number[]
  readonly lowestPlanLiving: number[]
  readonly lowestAtLimit: number[]
  readonly lowestAlone: number[]
  readonly yearOnLimit: number[]
  /** Measured ruling 4: each future's count of funded years on a limit (`SpendingRuleRead.yearsOnLimit`). */
  readonly yearsOnLimit: number[]
  /** B-H5 (U10 fix round 2): 1 where a funded year spent a cent or more under its plan (`SpendingRuleRead.yearBelowPlan`). */
  readonly yearBelowPlan: number[]
  readonly ranOutPastCutAge: number[]
  readonly cuts: number[]
  readonly cutsStoppedWhole: number[]
  readonly raises: number[]
  readonly skips: number[]
  readonly yearsAtEssentials: number[]
  readonly yearsAtLowerBound: number[]
  readonly yearsAtUpperBound: number[]
  readonly yearsAbovePlan: number[]
  readonly cutsAfterDeath: number[]
  /** Year-major: index `t` holds the ratio of every future with someone living in year `t`. */
  readonly ratiosByYear: number[][]
  /** Per year: of those futures, how many had run out by year `t` (`SpendingRuleRead.ranOutByYear`). */
  readonly ranOutByYear: number[]
  /** Year-major: the same over the futures in a survivor year. */
  readonly survivorRatiosByYear: number[][]
  /** Per year: of those survivor-year futures, how many had run out by year `t` (`SpendingRuleRead.survivorRanOutByYear`). */
  readonly survivorRanOutByYear: number[]
  /** Run-level (pass 3c): each base's figures over the years that stood on a limit, every future's
   *  (`SpendingRuleRead.limitsMet`). */
  readonly limitsMet: { readonly couple: LimitsMetBin; readonly alone: LimitsMetBin }
  /** Floor and Ceiling's lower limit as a share of the plan, set once a counted year meets it. */
  lowerRatio: number | undefined
  /** The year after a run-out (KTD7): each base's (future, year) pairs from max(D + 1, start year) on, every future's,
   *  reduced once by {@link finishRuleReading} into `SpendingRuleRead.afterRunOut`. Never crosses a wire. */
  readonly afterRunOut: { readonly couple: AfterRunOutBin; readonly alone: AfterRunOutBin }
}

/** One base's years after a run-out while the futures come in ({@link RuleReadingBins.afterRunOut}). A pair is a (future,
 *  year) in which the plan as entered has living spending: what each paid for living and its living as entered, pair by
 *  pair; the pairs' essentials at their lowest and highest (±Infinity until a pair comes in); how many pairs paid nothing at
 *  the cent, and how many futures gave one; how many pairs sit at or after the same future's run-out as entered. `futures`:
 *  how many futures have a year in the base at all, a year with no living spending in the plan included. */
interface AfterRunOutBin {
  readonly paid: number[]
  readonly entered: number[]
  essentialsLow: number
  essentialsHigh: number
  futures: number
  nothing: number
  futuresNothing: number
  enteredOut: number
}

const newAfterRunOutBin = (): AfterRunOutBin => ({
  paid: [],
  entered: [],
  essentialsLow: Infinity,
  essentialsHigh: -Infinity,
  futures: 0,
  nothing: 0,
  futuresNothing: 0,
  enteredOut: 0,
})

/** One base's met figures while the futures come in: each limit's lowest and highest dollars over the years that stood on
 *  it, and the plan's over every such year. ±Infinity until a year meets it; read once, by {@link finishRuleReading}. */
interface LimitsMetBin {
  lowerLow: number
  lowerHigh: number
  essentialsLow: number
  essentialsHigh: number
  planLow: number
  planHigh: number
}

const newLimitsMetBin = (): LimitsMetBin => ({ lowerLow: Infinity, lowerHigh: -Infinity, essentialsLow: Infinity, essentialsHigh: -Infinity, planLow: Infinity, planHigh: -Infinity })

export function newRuleReadingBins(paths: number, maxHorizonYears: number): RuleReadingBins {
  const perFuture = (): number[] => new Array<number>(paths)
  return {
    depletionYears: new Array<DepletionYear>(paths),
    survivors: 0,
    lowestRatio: perFuture(),
    lowestRatioYear: perFuture(),
    lowestRuleLiving: perFuture(),
    lowestPlanLiving: perFuture(),
    lowestAtLimit: perFuture(),
    lowestAlone: perFuture(),
    yearOnLimit: perFuture(),
    yearsOnLimit: perFuture(),
    yearBelowPlan: perFuture(),
    ranOutPastCutAge: perFuture(),
    cuts: perFuture(),
    cutsStoppedWhole: perFuture(),
    raises: perFuture(),
    skips: perFuture(),
    yearsAtEssentials: perFuture(),
    yearsAtLowerBound: perFuture(),
    yearsAtUpperBound: perFuture(),
    yearsAbovePlan: perFuture(),
    cutsAfterDeath: perFuture(),
    ratiosByYear: Array.from({ length: maxHorizonYears }, (): number[] => []),
    ranOutByYear: new Array<number>(maxHorizonYears).fill(0),
    survivorRatiosByYear: Array.from({ length: maxHorizonYears }, (): number[] => []),
    survivorRanOutByYear: new Array<number>(maxHorizonYears).fill(0),
    limitsMet: { couple: newLimitsMetBin(), alone: newLimitsMetBin() },
    lowerRatio: undefined,
    afterRunOut: { couple: newAfterRunOutBin(), alone: newAfterRunOutBin() },
  }
}

function setCounts(bins: RuleReadingBins, p: number, tally: Pick<RuleFutureTally, 'cuts' | 'cutsStoppedWhole' | 'raises' | 'skips' | 'yearsAtEssentials' | 'yearsAtLowerBound' | 'yearsAtUpperBound' | 'cutsAfterDeath'>, yearsAbovePlan: number): void {
  bins.cuts[p] = tally.cuts
  bins.cutsStoppedWhole[p] = tally.cutsStoppedWhole
  bins.raises[p] = tally.raises
  bins.skips[p] = tally.skips
  bins.yearsAtEssentials[p] = tally.yearsAtEssentials
  bins.yearsAtLowerBound[p] = tally.yearsAtLowerBound
  bins.yearsAtUpperBound[p] = tally.yearsAtUpperBound
  bins.yearsAbovePlan[p] = yearsAbovePlan
  bins.cutsAfterDeath[p] = tally.cutsAfterDeath
}

const NO_EVENTS = {
  cuts: 0,
  cutsStoppedWhole: 0,
  raises: 0,
  skips: 0,
  yearsAtEssentials: 0,
  yearsAtLowerBound: 0,
  yearsAtUpperBound: 0,
  cutsAfterDeath: 0,
} as const

/** A future that never ran a year (its horizon is 0): it lasts, the rule never started in it, and it joins no year. */
export function foldRuleFutureUnrun(bins: RuleReadingBins, p: number): void {
  bins.depletionYears[p] = NEVER_DEPLETED
  bins.survivors++
  bins.lowestRatio[p] = RULE_NO_VALUE
  bins.lowestRatioYear[p] = RULE_NO_VALUE
  bins.lowestRuleLiving[p] = RULE_NO_VALUE
  bins.lowestPlanLiving[p] = RULE_NO_VALUE
  bins.lowestAtLimit[p] = RULE_NO_VALUE
  bins.lowestAlone[p] = RULE_NO_VALUE
  bins.yearOnLimit[p] = 0
  bins.yearsOnLimit[p] = 0
  bins.yearBelowPlan[p] = 0
  bins.ranOutPastCutAge[p] = 0
  setCounts(bins, p, NO_EVENTS, 0)
}

/**
 * Fold one future's finished rule pass into the reading. `horizon` is the future's own (its years with someone
 * living are `[0, horizon)`), `depletionYear` the year the rule pass ran out or {@link NEVER_DEPLETED}. Throws on a
 * tally that does not cover the years the loop ran, or a figure that is not finite: the caller treats either as the
 * pass failing (KTD6).
 *
 *  - The lowest ratio is read from the start year up to the year the future ran out (the first year it is reached,
 *    with its two dollar figures); a future the rule never started in reads {@link RULE_NO_VALUE} in all four.
 *  - The year after a run-out (`docs/plans/features/after-run-out-build-spec.md`, KTD5, R7): from its run-out year D on,
 *    D included, a future stays in each year's median (fact 1's, and from its first-death year fact 4's) at what the year
 *    PAID for living over its living as entered, from the pass's run-out tail through the one helper
 *    ({@link runOutYearPaid}: at most the rule's last ask, `tally.ratio[D]`), so the futures cut deepest are never dropped;
 *    a year before the rule's start year pushes 1, the plan's own year (R3). These two pushes are the tail's only readers
 *    here: the lowest ratio, every flag and count below and the tie's figures read the tally as before, so fact 2 does
 *    not move (A3). From D on each such year counts the future in `ranOutByYear` (U11 round 1, item E1) and, in a year in
 *    or after its first-death year, in `survivorRanOutByYear` (U11 round 2, item P1): each figure's population note.
 *    Each year from max(D + 1, start year) on is also a pair of fact 3's block, in its base (KTD7), where the plan as
 *    entered has living spending that year: a year the plan itself asks nothing for living (every budget line ended)
 *    left nothing out, so it is no pair, though its future still counts among the futures with such a year. A run-out
 *    future whose tail lacks a year the fold reads, holds one out of order, or marks one a working year from the start
 *    year on throws (R6: the rule pass's catch reads the rule unread).
 *  - The U7 caption council's per-future flags: what the lowest year SPENT against the rule's limits, read on its
 *    recorded living spending against the year's terms at the cent (Floor and Ceiling's lower limit first, then the
 *    essentials, else neither), never from a bound event; whether that year had one person living (in or after the
 *    first-death year); and, for Guardrails, whether the future ran out at or past the cut's age by the rail's own age.
 *  - Pass 3: whether ANY funded year from the start year on stood on a limit, by the same cent-read; and (measured
 *    ruling 4, the U10 fix round) how many such years, counted at the same branch. A future that ran out is read up to
 *    the year before its run-out year: the run-out year is recorded at the rule's ask, not at what was paid (the run-out
 *    population council, 2026-12-13), so it feeds neither, nor the limits below.
 *  - B-H5 (the U10 fix round 2): whether ANY funded year spent a cent or more under its plan, in the same loop, by the
 *    same first test, so it is 1 wherever a year stands on a limit; the run-out year feeds it no more than the flag.
 *  - R14's cause (part 2 of that round): how many funded years spent a cent or more ABOVE their plan, in the same loop;
 *    never the run-out year, never a year less than a cent over.
 *  - Pass 3c: each such year's limit dollars (by the limit it met) and plan into its base's run-level figures
 *    (`SpendingRuleRead.limitsMet`), and Floor and Ceiling's lower share once a year meets its lower limit.
 */
export function foldRuleFuture(bins: RuleReadingBins, p: number, pass: Pick<RulePass, 'rule' | 'facts' | 'terms' | 'tally' | 'runOutTail'>, horizon: number, depletionYear: DepletionYear): void {
  const { rule, facts, tally } = pass
  const ran = tally.ratio.length
  const expected = depletionYear === NEVER_DEPLETED ? horizon : depletionYear + 1
  if (ran !== expected || ran === 0) {
    throw new Error(`[spendingRule] foldRuleFuture: the tally holds ${ran} years where the pass ran ${expected} — a defect`)
  }
  bins.depletionYears[p] = depletionYear
  if (depletionYear === NEVER_DEPLETED) bins.survivors++

  for (let t = 0; t < ran; t++) {
    const r = tally.ratio[t]
    if (r === undefined || !Number.isFinite(r)) throw new Error(`[spendingRule] foldRuleFuture: year ${t}'s ratio is not a finite number`)
  }

  // The years above the plan (`SpendingRuleRead.yearsAbovePlan`, R14's cause): FUNDED years only, read at the cent, in the
  // loop below (section E part 2, council wf_bb695dec-cde item 1c). It once counted every year whose ratio was over 1, the
  // run-out year included: that year is the rule's ask, never paid, and a ratio a float step over 1 moved no cent.
  let above = 0
  if (facts.startYear < ran) {
    let low = facts.startYear
    for (let t = facts.startYear + 1; t < ran; t++) if (tally.ratio[t]! < tally.ratio[low]!) low = t
    const ruleLiving = tally.ruleLiving[low]
    const planLiving = tally.planLiving[low]
    if (ruleLiving === undefined || planLiving === undefined || !Number.isFinite(ruleLiving) || !Number.isFinite(planLiving)) {
      throw new Error(`[spendingRule] foldRuleFuture: year ${low}'s living spending is not a finite number`)
    }
    bins.lowestRatio[p] = tally.ratio[low]!
    bins.lowestRatioYear[p] = low
    bins.lowestRuleLiving[p] = ruleLiving
    bins.lowestPlanLiving[p] = planLiving
    bins.lowestAtLimit[p] = limitSpentAt(rule, pass.terms[low], ruleLiving)
    bins.lowestAlone[p] = facts.firstDeathYear !== undefined && low >= facts.firstDeathYear ? 1 : 0
    // Pass 3: any year on a limit, by the same cent-read on what the year spent, not the lowest year alone. Pass 3c: every
    // such year's limit and plan into its base (one of you's from the first death on), so the sentence's figures are read
    // over the years its count includes, never every plan year. FUNDED years only (the run-out population council,
    // 2026-12-13): a run-out year is recorded at what the rule asked for, not at what the money paid (it never settles),
    // so it never feeds the flag, the count or the limits met. Measured ruling 4: the years are counted where the flag
    // is set, so the count is above 0 exactly where the flag is 1. B-H5 (fix round 2): any funded year that spent a cent
    // or more under its plan, by the same first test `limitSpentAt` reads, so it holds wherever a year stands on a limit.
    // Its mirror (part 2): each funded year that spent a cent or more ABOVE its plan, counted.
    const funded = depletionYear === NEVER_DEPLETED ? ran : depletionYear
    let onLimit = 0
    let yearsOnLimit = 0
    let belowPlan = 0
    for (let t = facts.startYear; t < funded; t++) {
      const spent = tally.ruleLiving[t]
      if (spent === undefined || !Number.isFinite(spent)) throw new Error(`[spendingRule] foldRuleFuture: year ${t}'s living spending is not a finite number`)
      const terms = pass.terms[t]
      if (terms !== undefined && toCents(terms.living - spent) > 0) belowPlan = 1
      if (terms !== undefined && toCents(spent - terms.living) > 0) above++
      const code = limitSpentAt(rule, terms, spent)
      if (code === RULE_LIMIT.none || terms === undefined) continue
      onLimit = 1
      yearsOnLimit++
      const base = facts.firstDeathYear !== undefined && t >= facts.firstDeathYear ? bins.limitsMet.alone : bins.limitsMet.couple
      base.planLow = Math.min(base.planLow, terms.living)
      base.planHigh = Math.max(base.planHigh, terms.living)
      if (code === RULE_LIMIT.lower && rule.style === 'floor-and-ceiling') {
        const limit = (1 - rule.lowerShare) * terms.living
        base.lowerLow = Math.min(base.lowerLow, limit)
        base.lowerHigh = Math.max(base.lowerHigh, limit)
        bins.lowerRatio = 1 - rule.lowerShare
      } else {
        const limit = terms.living - terms.cuttable
        base.essentialsLow = Math.min(base.essentialsLow, limit)
        base.essentialsHigh = Math.max(base.essentialsHigh, limit)
      }
    }
    bins.yearOnLimit[p] = onLimit
    bins.yearsOnLimit[p] = yearsOnLimit
    bins.yearBelowPlan[p] = belowPlan
  } else {
    bins.lowestRatio[p] = RULE_NO_VALUE
    bins.lowestRatioYear[p] = RULE_NO_VALUE
    bins.lowestRuleLiving[p] = RULE_NO_VALUE
    bins.lowestPlanLiving[p] = RULE_NO_VALUE
    bins.lowestAtLimit[p] = RULE_NO_VALUE
    bins.lowestAlone[p] = RULE_NO_VALUE
    bins.yearOnLimit[p] = 0
    bins.yearsOnLimit[p] = 0
    bins.yearBelowPlan[p] = 0
  }
  bins.ranOutPastCutAge[p] =
    rule.style === 'guardrails' && depletionYear !== NEVER_DEPLETED && ruleRailAge(facts, depletionYear) >= rule.cutBeforeAge ? 1 : 0
  setCounts(bins, p, tally, above)

  const survivorFrom = facts.firstDeathYear
  const end = Math.min(horizon, bins.ratiosByYear.length)
  // The year after a run-out (KTD5): the years read through the tail run from max(D, start year) to the window's end.
  const ranOut = depletionYear !== NEVER_DEPLETED
  const readFrom = ranOut ? Math.max(depletionYear, facts.startYear) : end
  const tail = pass.runOutTail
  let last = 0
  let runOutDelta = 0
  if (readFrom < end) {
    if (tail === undefined) {
      throw new Error(`[spendingRule] foldRuleFuture: the future ran out in year ${depletionYear} and carries no run-out tail — a defect (every pass simulate builds carries one)`)
    }
    last = tally.ratio[depletionYear]!
    const delta = tally.delta[depletionYear]
    if (delta === undefined || !Number.isFinite(delta)) {
      throw new Error(`[spendingRule] foldRuleFuture: the run-out year ${depletionYear} has no finite recorded spending change — a defect`)
    }
    runOutDelta = delta
  }
  let inCouple = false
  let inAlone = false
  let nothingInCouple = false
  let nothingInAlone = false
  for (let t = 0; t < end; t++) {
    let r: number
    if (!ranOut || t < depletionYear) r = tally.ratio[t]!
    else if (t < readFrom) r = 1
    else {
      const entry = tail![t - depletionYear]
      if (entry === undefined || entry.t !== t || (entry.kind === 'run-out') !== (t === depletionYear)) {
        throw new Error(
          `[spendingRule] foldRuleFuture: the run-out tail's entry for year ${t} (the run-out year ${depletionYear}) is ${entry === undefined ? 'missing' : `year ${entry.t} (${entry.kind})`} — a defect`,
        )
      }
      const terms = pass.terms[t]
      if (terms === undefined) throw new Error(`[spendingRule] foldRuleFuture: year ${t} after the run-out has no terms — a defect (from the start year every year carries them)`)
      const paid = runOutYearPaid({ entry, terms, last, runOutDelta })
      r = paid.ratio
      // KTD7: fact 3's pairs, the run-out year left out. A year with no living spending in the plan is no pair: its cap is
      // 0 whatever income is left, so it would read as a year that left nothing (its future still counts in the base). A year stopped by care
      // is not read here at all: nothing was left unpaid in it.
      if (t > depletionYear && terms.stoppedByCare !== true) {
        const alone = survivorFrom !== undefined && t >= survivorFrom
        if (alone) inAlone = true
        else inCouple = true
        if (terms.living > 0) {
          const b = alone ? bins.afterRunOut.alone : bins.afterRunOut.couple
          b.paid.push(paid.living)
          b.entered.push(terms.living)
          const essentials = terms.living - terms.cuttable
          b.essentialsLow = Math.min(b.essentialsLow, essentials)
          b.essentialsHigh = Math.max(b.essentialsHigh, essentials)
          if (facts.ranOutAsEnteredYear !== undefined && t >= facts.ranOutAsEnteredYear) b.enteredOut++
          if (toCents(paid.living) <= 0) {
            b.nothing++
            if (alone) nothingInAlone = true
            else nothingInCouple = true
          }
        }
      }
    }
    // A year stopped by care has no living spending to compare, so its future is in neither median for the year, nor in
    // the counts beside them. All four pushes go together, or the counts stop fitting.
    if (pass.terms[t]?.stoppedByCare === true) continue
    bins.ratiosByYear[t]!.push(r)
    // U11 round 1, item E1: a future in year `t`'s median at or after its run-out year, counted beside the ratio it pushes.
    if (ranOut && t >= depletionYear) bins.ranOutByYear[t]!++
    if (survivorFrom !== undefined && t >= survivorFrom) {
      bins.survivorRatiosByYear[t]!.push(r)
      // U11 round 2, item P1: the same count over fact 4's survivor-year futures.
      if (ranOut && t >= depletionYear) bins.survivorRanOutByYear[t]!++
    }
  }
  if (inCouple) bins.afterRunOut.couple.futures++
  if (inAlone) bins.afterRunOut.alone.futures++
  if (nothingInCouple) bins.afterRunOut.couple.futuresNothing++
  if (nothingInAlone) bins.afterRunOut.alone.futuresNothing++
}

/** What {@link runOutYearPaid} reads (the year after a run-out's KTD3). */
export interface RunOutYearRead {
  /** The year's entry from the tax overlay's run-out tail. */
  readonly entry: RunOutTailEntry
  /** The year's rule terms (`cashTermsForYear`'s `spendingRuleTerms`). */
  readonly terms: SpendingRuleYearTerms
  /** The rule's last recorded ratio, its ask in the run-out year (`RuleFutureTally.ratio[D]`). */
  readonly last: number
  /** The run-out year's recorded delta (`RuleFutureTally.delta[D]`), read on the run-out year's entry only. */
  readonly runOutDelta: number
}

/** What a year after the money runs out paid for living ({@link runOutYearPaid}). */
export interface RunOutYearPaid {
  /** The year's living spending paid, real dollars: at least 0, never above the year's ask (the run-out year) or the
   *  cap (a later year). */
  readonly living: number
  /** That over the year's living spending as entered, never above `last`; `last` itself in a year with no living
   *  spending as entered. */
  readonly ratio: number
}

/**
 * What a year from a future's run-out year on paid for living (the year after a run-out's KTD3), from the tax overlay's
 * run-out tail entry for the year and the year's rule terms. Every reader calls this one helper. Two branches, by the
 * entry's kind:
 *
 *  1. THE RUN-OUT YEAR (KTD4): the rule's ask that year, `L + runOutDelta` (its recorded living), less what the depletion
 *     test found unpaid. Income above the year's recorded spending has already paid what it could of the year's premiums
 *     and tax, so the shortfall counts it; only income still left (the entry's `incomeLeft`) comes off:
 *
 *         living  = clamp(ask − max(0, shortfall − incomeLeft), 0, ask)
 *
 *     exact (the draw is capped at what the accounts held, so the tax and premiums in the shortfall are on money really
 *     drawn); it can never sit above the ask and never disagrees with the verdict that the year ran out.
 *  2. A YEAR AFTER IT (KTD2, A1, A2): what the year's income leaves once its tax, premiums, held medical and loans are
 *     paid, capped at the rule's last ask:
 *
 *         left   = (living − netUnclamped) − tax − premiums
 *         living = clamp(left, 0, last × L)
 *
 *     `living − netUnclamped` is exactly the year's income less the held medical, the loans and any long-term care cost of
 *     the year (`cashTermsForYear` forms
 *     `living` as spending less the medical before the loans join, and `netUnclamped` as spending with the loans less every
 *     income), so no year-terms field is new. The premiums are the marketplace premium after its credit, the Medicare bill
 *     (its surcharge already inside it) and the extras.
 *
 * A year with no living spending as entered (`L` = 0) reads `last` as its ratio, its old value, never 0 ÷ 0 and never the
 * 1 a funded year with no living reads. THROWS on a figure that is not finite, a negative `last` or a negative shortfall,
 * tax or premium, and on a clamped working year's marker (the rule reads no working year): the rule's pass catches it and
 * the reading reads unread (KTD6 of the parent plan).
 */
export function runOutYearPaid(read: RunOutYearRead): RunOutYearPaid {
  const { entry, terms, last, runOutDelta } = read
  if (!finiteTerms(terms) || !Number.isFinite(last) || last < 0 || !Number.isFinite(runOutDelta)) {
    throw new Error('[spendingRule] runOutYearPaid: the year’s terms, the last ratio or the run-out year’s delta are not finite numbers (or the ratio is under 0)')
  }
  const L = terms.living
  const ratioOf = (living: number): number => (L > 0 ? Math.min(last, living / L) : last)
  if (entry.kind === 'run-out') {
    if (!(Number.isFinite(entry.shortfall) && entry.shortfall >= 0)) {
      throw new Error(`[spendingRule] runOutYearPaid: year ${entry.t}'s shortfall is not a finite figure at least 0`)
    }
    const ask = L + runOutDelta
    const living = Math.min(ask, Math.max(0, ask - Math.max(0, entry.shortfall - (entry.incomeLeft ?? 0))))
    return { living, ratio: ratioOf(living) }
  }
  if (entry.kind === 'working') {
    // The rule reads no working year (the plan's A4, R3): the fold reads 1 before the start year and never asks.
    throw new Error(`[spendingRule] runOutYearPaid: year ${entry.t} is a clamped working year — the rule reads no working year, so nothing asks what it paid`)
  }
  const { federal, state } = entry.tax
  const { acaNet, medicare, medicareExtras } = entry.premiums
  if (![federal, state, acaNet, medicare, medicareExtras].every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error(`[spendingRule] runOutYearPaid: year ${entry.t}'s tax or premiums are not finite figures at least 0`)
  }
  const left = L - terms.netUnclamped - (federal + state) - (acaNet + medicare + medicareExtras)
  const cap = last * L
  if (left >= cap) return { living: cap, ratio: last }
  const living = Math.max(0, left)
  return { living, ratio: ratioOf(living) }
}

/** What a year's recorded living spending stood at ({@link RULE_LIMIT}): Floor and Ceiling's lower limit
 *  (`(1 − lowerShare) × L`), the year's essentials (`L − X`, only where a cent or more is cuttable), or neither, each read
 *  at the cent on the dollars the year SPENT, so a bound event the essentials held above reads as the essentials (attack
 *  4). Where the two limits are the same dollars, the lower limit. Neither in a year with no terms or no living spending,
 *  and (pass 3c, the 3b verification's ranges R1) in a year that spent less than a cent under its plan: at a lower share of
 *  0 the lower limit IS the plan, and a year at the plan was cut by nothing. */
function limitSpentAt(rule: SpendingRule, terms: SpendingRuleYearTerms | undefined, ruleLiving: number): number {
  if (terms === undefined || !(terms.living > 0) || !(toCents(terms.living - ruleLiving) > 0)) return RULE_LIMIT.none
  if (rule.style === 'floor-and-ceiling' && toCents(ruleLiving - (1 - rule.lowerShare) * terms.living) <= 0) return RULE_LIMIT.lower
  if (toCents(terms.cuttable) > 0 && toCents(ruleLiving - (terms.living - terms.cuttable)) <= 0) return RULE_LIMIT.essentials
  return RULE_LIMIT.none
}

/** The reading's five PLAN figures by year ({@link SpendingRuleRead}'s `survivorPlanLivingByYear` to
 *  `survivorEssentialsByYear`: fact 4's three, then R9's two essentials), as the run's caller reads them off its cash
 *  function: one entry per year of the run's window, {@link RULE_NO_VALUE} where a figure does not exist. */
export interface RuleSurvivorPlan {
  readonly survivorPlanLivingByYear: readonly number[]
  readonly survivorLowerLimitByYear: readonly number[]
  readonly couplePlanLivingByYear: readonly number[]
  /** The caption council's two ({@link SpendingRuleRead}'s `coupleEssentialsByYear`, `survivorEssentialsByYear`). */
  readonly coupleEssentialsByYear: readonly number[]
  readonly survivorEssentialsByYear: readonly number[]
}

/**
 * Floor and Ceiling: the lowest a year's living spending can stand under the rule, in dollars. The multiplier never
 * goes under `1 − lowerShare` ({@link openRuleYear}'s clamp), so this is the year's living spending as entered moved
 * by {@link ruleDelta} at that multiplier: the lower bound's dollars, or the essentials where the cuttable dollars run
 * out first. {@link RULE_NO_VALUE} for Guardrails (it has no such limit) and for a year with no living spending.
 */
export function ruleLowerLimitLiving(rule: SpendingRule, terms: SpendingRuleYearTerms): number {
  if (rule.style !== 'floor-and-ceiling' || !(terms.living > 0)) return RULE_NO_VALUE
  return terms.living + ruleDelta(1 - rule.lowerShare, terms)
}

/** The reading, once every future is in: each year's median over its population, by `median` (the caller's
 *  percentile on an ascending array, the fan's own), {@link RULE_NO_VALUE} where the population is empty.
 *  `survivorPlan` is fact 4's plan figures, which no future's tally holds (the couple's spending in a year one of
 *  them has died is the plan's, never a future's). */
export function finishRuleReading(
  bins: RuleReadingBins,
  style: SpendingRule['style'],
  paths: number,
  median: (sortedAscending: readonly number[]) => number,
  survivorPlan: RuleSurvivorPlan,
): SpendingRuleRead {
  for (const xs of [
    survivorPlan.survivorPlanLivingByYear,
    survivorPlan.survivorLowerLimitByYear,
    survivorPlan.couplePlanLivingByYear,
    survivorPlan.coupleEssentialsByYear,
    survivorPlan.survivorEssentialsByYear,
  ]) {
    if (xs.length !== bins.ratiosByYear.length || !xs.every((x) => Number.isFinite(x))) {
      throw new Error('[spendingRule] finishRuleReading: the survivor plan figures do not cover the run’s years with finite numbers — a defect')
    }
  }
  const reduce = (byYear: number[][]): { readonly medians: number[]; readonly counts: number[] } => {
    const medians: number[] = []
    const counts: number[] = []
    for (const xs of byYear) {
      counts.push(xs.length)
      medians.push(xs.length === 0 ? RULE_NO_VALUE : median(xs.sort((a, b) => a - b)))
    }
    return { medians, counts }
  }
  const living = reduce(bins.ratiosByYear)
  const survivor = reduce(bins.survivorRatiosByYear)
  // The year after a run-out (KTD7): each base with a pair, reduced by the same injected median; a base with none is
  // absent, never a median over nothing (insight 176: `bandPercentile` gives NaN there, `median.ts` 0).
  const afterBase = (b: AfterRunOutBin): RuleAfterRunOutBase | undefined => {
    if (b.paid.length === 0) return undefined
    const livingPaid = median(b.paid.sort((x, y) => x - y))
    const livingEntered = median(b.entered.sort((x, y) => x - y))
    if (!Number.isFinite(livingPaid) || !Number.isFinite(livingEntered)) {
      throw new Error('[spendingRule] finishRuleReading: fact 3’s median of a year after a run-out is not a finite number — a defect')
    }
    return {
      livingPaid,
      livingEntered,
      essentialsLow: b.essentialsLow,
      essentialsHigh: b.essentialsHigh,
      years: b.paid.length,
      futures: b.futures,
      yearsWithNothing: b.nothing,
      futuresWithNothing: b.futuresNothing,
      yearsEnteredOut: b.enteredOut,
    }
  }
  const afterCouple = afterBase(bins.afterRunOut.couple)
  const afterAlone = afterBase(bins.afterRunOut.alone)
  const afterRunOut: RuleAfterRunOut | undefined =
    afterCouple === undefined && afterAlone === undefined
      ? undefined
      : { ...(afterCouple !== undefined ? { couple: afterCouple } : {}), ...(afterAlone !== undefined ? { alone: afterAlone } : {}) }
  return {
    style,
    survivalFraction: paths > 0 ? bins.survivors / paths : 0,
    depletionYears: bins.depletionYears,
    lowestRatio: bins.lowestRatio,
    lowestRatioYear: bins.lowestRatioYear,
    lowestRuleLiving: bins.lowestRuleLiving,
    lowestPlanLiving: bins.lowestPlanLiving,
    lowestAtLimit: bins.lowestAtLimit,
    lowestAlone: bins.lowestAlone,
    yearOnLimit: bins.yearOnLimit,
    yearsOnLimit: bins.yearsOnLimit,
    yearBelowPlan: bins.yearBelowPlan,
    ranOutPastCutAge: bins.ranOutPastCutAge,
    cuts: bins.cuts,
    cutsStoppedWhole: bins.cutsStoppedWhole,
    raises: bins.raises,
    skips: bins.skips,
    yearsAtEssentials: bins.yearsAtEssentials,
    yearsAtLowerBound: bins.yearsAtLowerBound,
    yearsAtUpperBound: bins.yearsAtUpperBound,
    yearsAbovePlan: bins.yearsAbovePlan,
    cutsAfterDeath: bins.cutsAfterDeath,
    medianRatioByYear: living.medians,
    livingCountByYear: living.counts,
    ranOutByYear: bins.ranOutByYear,
    survivorMedianRatioByYear: survivor.medians,
    survivorCountByYear: survivor.counts,
    survivorRanOutByYear: bins.survivorRanOutByYear,
    survivorPlanLivingByYear: survivorPlan.survivorPlanLivingByYear,
    survivorLowerLimitByYear: survivorPlan.survivorLowerLimitByYear,
    couplePlanLivingByYear: survivorPlan.couplePlanLivingByYear,
    coupleEssentialsByYear: survivorPlan.coupleEssentialsByYear,
    survivorEssentialsByYear: survivorPlan.survivorEssentialsByYear,
    limitsMet: { couple: metBase(bins.limitsMet.couple), alone: metBase(bins.limitsMet.alone), lowerRatio: bins.lowerRatio },
    ...(afterRunOut !== undefined ? { afterRunOut } : {}),
  }
}

/** One base's met figures as the reading carries them ({@link RuleLimitBase}), or `undefined` where no counted year fell
 *  in it: what was met, each limit's own span, and the binding limit's and the plan's over every such year. */
function metBase(b: LimitsMetBin): RuleLimitBase | undefined {
  const lower = b.lowerLow <= b.lowerHigh ? { low: b.lowerLow, high: b.lowerHigh } : undefined
  const essentials = b.essentialsLow <= b.essentialsHigh ? { low: b.essentialsLow, high: b.essentialsHigh } : undefined
  if (lower === undefined && essentials === undefined) return undefined
  return {
    kind: essentials === undefined ? 'lower' : lower === undefined ? 'essentials' : 'both',
    limitLow: Math.min(lower?.low ?? Infinity, essentials?.low ?? Infinity),
    limitHigh: Math.max(lower?.high ?? -Infinity, essentials?.high ?? -Infinity),
    planLow: b.planLow,
    planHigh: b.planHigh,
    lower,
    essentials,
  }
}
