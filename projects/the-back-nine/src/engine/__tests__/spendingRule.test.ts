/**
 * Map gap 9's U1: the spending rule's module (`src/engine/spendingRule.ts`;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD3, KTD4, KTD7; Guardrails' settle is the fourth rails'
 * council's final form, `docs/decisions/spending-rule-council-fourth.md`).
 *
 * The rule here is plain arithmetic over numbers handed in: no engine run, no market. Each test plays a future's
 * years by hand: open the year (the multiplier), then settle it (the rate, the entered pass's dollars and credits,
 * the steady growth factor). Guardrails' test is `x = m × steady ÷ S ÷ scale`: most fixtures draw and credit the same
 * dollars as entered at a growth factor of 1, so the steady path stays where the start year put it, and each year's
 * `x` is set by the year's opening savings S against it.
 *
 * ORACLES (DND 012, the plan's R27): RightCapital's own worked figures for Floor and Ceiling, and arithmetic worked
 * by hand in each test's comment. Dollar results are compared to a millionth of a dollar: a multiplier such as 0.9
 * is not an exact binary number, so `80,000 × 0.9` may differ from 72,000 in its last bit.
 */
import { describe, it, expect } from 'vitest'
import {
  RULE_EVENT,
  RULE_FIRED,
  newRuleFutureTally,
  newRuleState,
  openRuleYear,
  reduceRuleFacts,
  ruleLedgerYear,
  ruleDelta,
  ruleLivingRatio,
  ruleRailAge,
  ruleRecordedDelta,
  ruleSkipFactor,
  ruleYearCovered,
  settleRuleYear,
  withSharesWithoutOneOffs,
  type RuleFutureFacts,
  type RulePass,
  type RuleSettleYear,
  type RuleState,
} from '@engine/spendingRule'
import { NEVER_DEPLETED, RULE_LIMIT, RULE_NO_VALUE, type RuleDeepestLevel, type RuleLimitBase, type SpendingRule, type SpendingRuleFacts, type SpendingRuleRead, type SpendingRuleYearTerms } from '@shared/model'

/** $80,000 after one 10% cut. Written as the difference: the bare figure is the 2026 §415(c) ceiling, which the
 *  constants gate lets no file outside the constants module type (`constants.shape.test.ts`, single-source). */
const CUT_ONCE = 80_000 - 8_000

const GUARDRAILS: Extract<SpendingRule, { style: 'guardrails' }> = {
  style: 'guardrails',
  cutBeforeAge: 80,
  raiseBeforeAge: 80,
  cutTriggerShare: 0.2,
  raiseTriggerShare: 0.2,
  cutSize: 0.1,
  raiseSize: 0.1,
  skipInflationAfterLoss: false,
  startingRate: 'calculated',
}
const FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }

/** A retired couple, the first person 65 in year 0, no death in the run, the plan lasting as entered. */
const FACTS: RuleFutureFacts = { startYear: 0, firstDeathYear: undefined, firstPersonAge: 65, survivorAge: undefined, ranOutAsEnteredYear: undefined }

const terms = (living: number, cuttable: number): SpendingRuleYearTerms => ({ netUnclamped: living, living, cuttable })
/** $80,000 of living spending, all of it cuttable. */
const T80 = terms(80_000, 80_000)

/** One hand year: open it at `opening`, then settle it. Returns the multiplier the year ran at and its events. Next
 *  year's terms are this year's unless the test names them (`undefined` for a future's last year). */
type Defaulted = 'skipFactor' | 'terms' | 'nextTerms' | 'steadyGrowth' | 'enteredCredits'
function year(
  state: RuleState,
  rule: SpendingRule,
  facts: RuleFutureFacts,
  y: Omit<RuleSettleYear, Defaulted> & Partial<Pick<RuleSettleYear, Defaulted>>,
): { m: number; events: number } {
  const m = openRuleYear(state, rule, facts, y.t, y.opening)
  const events = settleRuleYear(state, rule, facts, { skipFactor: undefined, terms: T80, nextTerms: y.terms ?? T80, steadyGrowth: 1, enteredCredits: 0, ...y })
  return { m, events }
}

const has = (events: number, flag: number): boolean => (events & flag) !== 0

describe('what counts as the rule firing (RULE_FIRED)', () => {
  it('is exactly the cut, raise and skip bits: 1 + 2 + 4 = 7, and none of the year’s observations', () => {
    expect(RULE_FIRED).toBe(1 | 2 | 4)
    expect(RULE_FIRED).toBe(RULE_EVENT.cut | RULE_EVENT.raise | RULE_EVENT.skip)
    const observations = [
      RULE_EVENT.heldAtEssentials,
      RULE_EVENT.noRails,
      RULE_EVENT.reset,
      RULE_EVENT.atLowerBound,
      RULE_EVENT.atUpperBound,
      RULE_EVENT.cutWithheld,
      RULE_EVENT.skipWithheld,
      RULE_EVENT.raiseWithheld,
    ]
    for (const observation of observations) expect(RULE_FIRED & observation).toBe(0)
    // Every flag is the three firing bits or one of the observations above, and each is its own bit.
    const all = Object.values(RULE_EVENT)
    expect(all.length).toBe(3 + observations.length)
    expect(all.reduce((a, b) => a | b, 0)).toBe(2 ** all.length - 1)
  })
})

describe('the dollars a multiplier moves (KTD3)', () => {
  it('a cut stops at the cuttable dollars, a raise has no cap, and exactly 1 moves an exact 0', () => {
    // (0.9 − 1) × 80,000 = −8,000, held at −5,000 of extras.
    expect(ruleDelta(0.9, terms(80_000, 5_000))).toBe(-5_000)
    // (1.1 − 1) × 80,000 = 8,000.
    expect(ruleDelta(1.1, terms(80_000, 5_000))).toBeCloseTo(8_000, 6)
    expect(Object.is(ruleDelta(1, terms(80_000, 5_000)), 0)).toBe(true)
    expect(Object.is(ruleDelta(1, terms(80_000, 0)), 0)).toBe(true)
  })

  it('a year with no living spending has nothing to move, and its ratio counts as 1', () => {
    expect(Object.is(ruleDelta(0.5, terms(0, 0)), 0)).toBe(true)
    expect(ruleLivingRatio(0.5, terms(0, 0))).toBe(1)
  })

  it('every ratio is on living spending: a 20% cut of $80,000 reads 0.80 whatever loans and medical sit beside it', () => {
    // The loan's 24,000 and the medical's 10,000 are in neither side: (80,000 − 16,000) ÷ 80,000 = 0.80, never
    // (114,000 − 16,000) ÷ 114,000 = 0.86.
    expect(ruleLivingRatio(0.8, terms(80_000, 80_000))).toBeCloseTo(0.8, 12)
    // Held at the essentials: only 5,000 can go, so the ratio is 75,000 ÷ 80,000.
    expect(ruleLivingRatio(0.8, terms(80_000, 5_000))).toBe(0.9375)
  })
})

describe('Floor and Ceiling (R2, KTD4)', () => {
  it('RightCapital’s worked example, on a plan whose steady-market savings stay at $2,000,000', () => {
    // $70,000 on $2,000,000. Each year draws 70,000 as entered and credits 70,000 at a growth factor of 1, so the
    // steady-market savings stay at (2,000,000 − 70,000) × 1 + 70,000 = 2,000,000.
    // The essentials have room for the deepest cut: a hold figure of 50,000 leaves 20,000 cuttable.
    const T70 = terms(70_000, 20_000)
    const s = newRuleState()
    const play = (t: number, opening: number) =>
      year(s, FLOOR_AND_CEILING, FACTS, { t, opening, ruleDollars: 70_000, enteredDollars: 70_000, enteredCredits: 70_000, terms: T70 })

    const y0 = play(0, 2_000_000)
    expect(y0.m).toBe(1) // the start year is exactly 1
    // 2,100,000 ÷ 2,000,000 = 1.05 → 70,000 × 1.05 = 73,500.
    const y1 = play(1, 2_100_000)
    expect(70_000 + ruleDelta(y1.m, T70)).toBeCloseTo(73_500, 6)
    // 1,650,000 ÷ 2,000,000 = 0.825, held at the lower bound 0.85 → 59,500.
    const y2 = play(2, 1_650_000)
    expect(70_000 + ruleDelta(y2.m, T70)).toBeCloseTo(59_500, 6)
    expect(has(y2.events, RULE_EVENT.atLowerBound)).toBe(true)
    // 2,500,000 ÷ 2,000,000 = 1.25, held at the upper bound 1.2 → 84,000.
    const y3 = play(3, 2_500_000)
    expect(70_000 + ruleDelta(y3.m, T70)).toBeCloseTo(84_000, 6)
    expect(has(y3.events, RULE_EVENT.atUpperBound)).toBe(true)
    expect(has(y1.events, RULE_EVENT.atLowerBound | RULE_EVENT.atUpperBound)).toBe(false)
  })

  it('without room in the essentials the lower bound’s cut stops above $59,500, and the year says it was held', () => {
    // Only 5,000 cuttable: 0.85 asks for −10,500 and gets −5,000.
    const T = terms(70_000, 5_000)
    const s = newRuleState()
    year(s, FLOOR_AND_CEILING, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 70_000, enteredDollars: 70_000, enteredCredits: 70_000, terms: T })
    const y1 = year(s, FLOOR_AND_CEILING, FACTS, { t: 1, opening: 1_650_000, ruleDollars: 65_000, enteredDollars: 70_000, enteredCredits: 70_000, terms: T })
    expect(70_000 + ruleDelta(y1.m, T)).toBe(65_000)
    expect(has(y1.events, RULE_EVENT.heldAtEssentials)).toBe(true)
  })

  it('the at-essentials flag reads dollars at the cent: with nothing cuttable, savings a float step under the steady path are not "held"', () => {
    // A year with nothing cuttable (an essentials-only budget year): $36,000, all of it held. The plan draws 36,000
    // and credits 36,000 at a growth factor of 1, so the steady-market savings stay at 1,000,000.
    const T = terms(36_000, 0)
    const flagAt = (opening: number): { m: number; events: number } => {
      const s = newRuleState()
      const play = (t: number, o: number) =>
        year(s, FLOOR_AND_CEILING, FACTS, { t, opening: o, ruleDollars: 36_000, enteredDollars: 36_000, enteredCredits: 36_000, terms: T })
      play(0, 1_000_000)
      return play(1, opening)
    }
    // One float step under the steady path: m is under 1 by about 2e-16, which asks for 36,000 × −2e-16, under a
    // hundred-billionth of a cent. Spending is the plan's to the cent: not held. (A steady named future sits here in
    // every year the division lands a step low: the b9-87 limit probe read 28 such years on `datefixed`.)
    const step = flagAt(1_000_000 * (1 - Number.EPSILON))
    expect(step.m).toBeLessThan(1)
    expect(step.events).toBe(0)
    // 999,999.90 against 1,000,000 is 0.9999999: it asks for 36,000 × −0.0000001 = −$0.0036, no cent: not held.
    expect(flagAt(999_999.9).events).toBe(0)
    // 999,999.70 is 0.9999997: it asks for −$0.0108, one cent, with nothing to take it from: held.
    expect(flagAt(999_999.7).events).toBe(RULE_EVENT.heldAtEssentials)
    // 999,000 is 0.999: it asks for −$36: held.
    expect(flagAt(999_000).events).toBe(RULE_EVENT.heldAtEssentials)
  })

  it('reads savings against the steady path: a planned drawdown does not cut, and no raise RightCapital would not make', () => {
    // The plan draws 100,000 a year with no credits at a growth factor of 1: the steady path runs
    // 1,000,000 → 900,000 → 800,000 → 700,000.
    const s = newRuleState()
    const play = (t: number, opening: number) =>
      year(s, FLOOR_AND_CEILING, FACTS, { t, opening, ruleDollars: 100_000, enteredDollars: 100_000 })
    expect(play(0, 1_000_000).m).toBe(1)
    // On the steady path, 10% under the start: 900,000 ÷ 900,000 = 1. RightCapital's letter gives 0.9.
    expect(play(1, 900_000).m).toBe(1)
    // 10% under the steady path: 720,000 ÷ 800,000 = 0.9.
    expect(play(2, 720_000).m).toBe(0.9)
    // 10% over the steady path (770,000 ÷ 700,000 = 1.1) but under the start year's savings: max(1, 0.77) = 1.
    expect(play(3, 770_000).m).toBe(1)
  })

  it('savings over both the steady path and the start raise by the smaller of the two ratios', () => {
    const s = newRuleState()
    const play = (t: number, opening: number) =>
      year(s, FLOOR_AND_CEILING, FACTS, { t, opening, ruleDollars: 100_000, enteredDollars: 100_000 })
    play(0, 1_000_000)
    // Steady path 900,000. Savings 1,080,000: 1.2 over the path, 1.08 over the start → 1.08.
    expect(play(1, 1_080_000).m).toBe(1.08)
  })

  it('steady-market savings of 0 or less hold the last multiplier', () => {
    const s = newRuleState()
    const play = (t: number, opening: number, entered: number) =>
      year(s, FLOOR_AND_CEILING, FACTS, { t, opening, ruleDollars: 100_000, enteredDollars: entered })
    play(0, 1_000_000, 100_000)
    expect(play(1, 810_000, 900_000).m).toBe(0.9) // 810,000 ÷ 900,000; then the path steps to (900,000 − 900,000) = 0
    expect(s.steadySavings).toBe(0)
    expect(play(2, 500_000, 100_000).m).toBe(0.9) // nothing to divide by: held
    expect(play(3, 400_000, 100_000).m).toBe(0.9) // the path is now −100,000: still held
  })

  it('a future whose start-year savings are 0 has no rule: the multiplier stays 1 and every figure is finite', () => {
    const s = newRuleState()
    expect(year(s, FLOOR_AND_CEILING, FACTS, { t: 0, opening: 0, ruleDollars: 0, enteredDollars: 0 })).toEqual({ m: 1, events: 0 })
    expect(year(s, FLOOR_AND_CEILING, FACTS, { t: 1, opening: 0, ruleDollars: 0, enteredDollars: 0 })).toEqual({ m: 1, events: 0 })
    expect(Number.isFinite(s.steadySavings)).toBe(true)
  })
})

describe('Guardrails on a level steady path (R1, KTD4; the final form’s test, x = m × steady ÷ S ÷ scale)', () => {
  /** $80,000 on $2,000,000: a starting rate of 4%, so RightCapital's level line is 0.8 × 4% = 3.2%. Each year draws
   *  80,000 as entered and credits 80,000 at a growth factor of 1, so the steady-market savings stay at 2,000,000 and
   *  x = m × 2,000,000 ÷ S (the scale 1): a cut is due over 1.2, a raise under 0.8 with the rate under 3.2%. The year
   *  opens at 2,000,000 unless `over` names its opening. */
  const level = (s: RuleState, t: number, ruleDollars: number, over: Partial<RuleSettleYear> = {}, facts: RuleFutureFacts = FACTS) =>
    year(s, GUARDRAILS, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, ...over })

  it('the hand sequence: a year a fifth behind the steady path makes the next year $72,000, a later year well ahead of it makes the next $79,200', () => {
    const s = newRuleState()
    expect(level(s, 0, 80_000)).toEqual({ m: 1, events: 0 }) // the start year: x = 2,000,000 ÷ 2,000,000 = 1
    expect(s.startingRate).toBe(0.04)
    // Savings of 1,600,000: x = 2,000,000 ÷ 1,600,000 = 1.25 > 1.2 → cut 10% (the landing year's 80,000 is all cuttable,
    // its essentials share 0, so max(0.9, min(1, 0)) = 0.9).
    expect(level(s, 1, 80_000, { opening: 1_600_000 }).events).toBe(RULE_EVENT.cut)
    const y2 = level(s, 2, CUT_ONCE) // x = 0.9: between 0.8 and 1.2
    expect(80_000 + ruleDelta(y2.m, T80)).toBeCloseTo(CUT_ONCE, 6)
    expect(y2.events).toBe(0)
    // Savings of 2,400,000: x = 0.9 × 2,000,000 ÷ 2,400,000 = 0.75 < 0.8, and the rate 72,000 ÷ 2,400,000 = 3.0% < 3.2%
    // → raise 10%: 72,000 × 1.1 = 79,200.
    expect(level(s, 3, CUT_ONCE, { opening: 2_400_000 }).events).toBe(RULE_EVENT.raise)
    const y4 = level(s, 4, 79_200)
    expect(80_000 + ruleDelta(y4.m, T80)).toBeCloseTo(79_200, 6)
  })

  it('two years running with savings past the trigger compound: $80,000, then $72,000, then $64,800', () => {
    const s = newRuleState()
    level(s, 0, 80_000)
    level(s, 1, 80_000, { opening: 1_600_000 }) // x = 1.25: a cut, m 0.9
    // A cut lowers x by its own size, so a second needs savings further behind: x = 0.9 × 2,000,000 ÷ 1,400,000 = 1.286.
    const y2 = level(s, 2, CUT_ONCE, { opening: 1_400_000 })
    expect(80_000 + ruleDelta(y2.m, T80)).toBeCloseTo(CUT_ONCE, 6)
    expect(y2.events).toBe(RULE_EVENT.cut)
    const y3 = level(s, 3, 64_800)
    expect(80_000 + ruleDelta(y3.m, T80)).toBeCloseTo(64_800, 6)
  })

  it('x exactly on a line fires nothing (strictly more than, strictly less than), and so does a rate exactly on the level line', () => {
    // Figures exact in binary. 25% triggers put the lines at 1.25 and 0.75. The plan draws and credits 187,500 a year on a
    // steady path of 3,000,000, so x = m × 3,000,000 ÷ S; the start year's rate 187,500 ÷ 3,000,000 = 6.25% puts the
    // level line at 0.75 × 6.25% = 4.6875%.
    const rule = { ...GUARDRAILS, cutTriggerShare: 0.25, raiseTriggerShare: 0.25 }
    const play = (s: RuleState, t: number, opening: number, ruleDollars: number) =>
      year(s, rule, FACTS, { t, opening, ruleDollars, enteredDollars: 187_500, enteredCredits: 187_500 })
    const started = (): RuleState => {
      const s = newRuleState()
      play(s, 0, 3_000_000, 187_500)
      return s
    }
    const s = started()
    expect(play(s, 1, 2_400_000, 187_500).events).toBe(0) // x = 3,000,000 ÷ 2,400,000 = 1.25 exactly
    expect(play(s, 2, 4_000_000, 100_000).events).toBe(0) // x = 0.75 exactly (its rate 2.5% is under the level line)
    expect(play(started(), 1, 2_399_999, 187_500).events).toBe(RULE_EVENT.cut) // x a hair over 1.25
    expect(play(started(), 1, 4_000_001, 100_000).events).toBe(RULE_EVENT.raise) // x a hair under 0.75
    // x = 3,000,000 ÷ 4,000,064 is under 0.75, and 187,503 ÷ 4,000,064 is 4.6875% exactly (4,000,064 × 3 ÷ 64 = 187,503).
    expect(play(started(), 1, 4_000_064, 187_503).events).toBe(0)
    expect(play(started(), 1, 4_000_064, 187_502).events).toBe(RULE_EVENT.raise)
  })

  it('each test stops at its own age, read in the year the test was read', () => {
    // The cut's age 80 and the raise's 75; the first person is 65 in year 0, so 74 in year 9, 75 in year 10, 80 in year 15.
    const rule = { ...GUARDRAILS, raiseBeforeAge: 75 }
    const play = (s: RuleState, t: number, opening: number, ruleDollars: number) =>
      year(s, rule, FACTS, { t, opening, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000 })
    const s = newRuleState()
    play(s, 0, 2_000_000, 80_000)
    // 74: x = 2,000,000 ÷ 2,600,000 = 0.77, the rate 60,000 ÷ 2,600,000 = 2.3%: a raise still fires, m 1.1.
    expect(play(s, 9, 2_600_000, 60_000).events).toBe(RULE_EVENT.raise)
    // 75: x = 1.1 × 2,000,000 ÷ 3,000,000 = 0.73, the rate 2.0%: under both lines, and no raise.
    expect(play(s, 10, 3_000_000, 60_000).events).toBe(0)
    // 75: x = 1.1 × 2,000,000 ÷ 1,600,000 = 1.375: a cut still fires, m 0.99.
    expect(play(s, 10, 1_600_000, 80_000).events).toBe(RULE_EVENT.cut)
    // 80: x = 0.99 × 2,000,000 ÷ 1,600,000 = 1.2375, past the line, and neither.
    expect(play(s, 15, 1_600_000, 80_000).events).toBe(0)
    expect(s.m).toBeCloseTo(0.99, 12)
  })

  it('a cut, a raise or a skip of size 0 is due, moves nothing, and is flagged held back (the label law)', () => {
    const rule = { ...GUARDRAILS, cutSize: 0, raiseSize: 0 }
    const s = newRuleState()
    year(s, rule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    // x = 1.25: a cut is due; its factor is 1, so max(1, min(1, 0)) = 1 and the landing year's spending does not fall.
    const y1 = year(s, rule, FACTS, { t: 1, opening: 1_600_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(y1.events).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(1)
    // x = 0.77 and the rate 2.3%: a raise is due; 1 × 1 = 1, so nothing rises.
    const y2 = year(s, rule, FACTS, { t: 2, opening: 2_600_000, ruleDollars: 60_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(y2.events).toBe(RULE_EVENT.raiseWithheld)
    expect(s.m).toBe(1)
    // A skip's factor is 1 in a year with no inflation: due, nothing falls, held back.
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const k = newRuleState()
    year(k, skipRule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(year(k, skipRule, FACTS, { t: 1, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, skipFactor: 1 }).events).toBe(RULE_EVENT.skipWithheld)
    expect(k.m).toBe(1)
  })

  it('before the start year the rule does nothing, and the start year is the first one it opens', () => {
    const facts = { ...FACTS, startYear: 2 }
    const s = newRuleState()
    // Before the start nothing settles, whatever the year draws. (These two 0s say only that the rule has not started:
    // x reads no dollar of a year, so 500,000 drawn would fire nothing after the start either. `started` below is the pin.)
    expect(level(s, 0, 500_000, {}, facts)).toEqual({ m: 1, events: 0 })
    expect(level(s, 1, 500_000, {}, facts)).toEqual({ m: 1, events: 0 })
    expect(s.started).toBe(false)
    expect(level(s, 2, 80_000, {}, facts)).toEqual({ m: 1, events: 0 })
    expect(s.startingRate).toBe(0.04)
  })

  it('a skipped raise is never made up (R5c): a quiet good year leaves the multiplier at the skipped level, and a later raise counts up from there', () => {
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const play = (s: RuleState, t: number, opening: number, ruleDollars: number, skipFactor?: number) =>
      year(s, rule, FACTS, { t, opening, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, skipFactor })
    const s = newRuleState()
    play(s, 0, 2_000_000, 80_000)
    // Year 1, on the steady path (x = 1), after a 3% price year with a nominal return of zero: the skip, m = 1 ÷ 1.03.
    expect(play(s, 1, 2_000_000, 80_000, 1 / 1.03).events).toBe(RULE_EVENT.skip)
    expect(s.m).toBe(1 / 1.03)
    // Year 2, a good year with no skip: savings 2,300,000, x = (1 ÷ 1.03) × 2,000,000 ÷ 2,300,000 = 0.844, over 0.8.
    // Nothing is due, and nothing gives the skipped 3% back: the year after still spends 80,000 ÷ 1.03 = 77,669.90.
    const y2 = play(s, 2, 2_300_000, 77_669.9)
    expect(y2.events).toBe(0)
    expect(s.m).toBe(1 / 1.03)
    expect(80_000 + ruleDelta(s.m, T80)).toBeCloseTo(77_669.9, 2)
    // Year 3, far ahead: savings 2,600,000, x = 0.9709 × 2,000,000 ÷ 2,600,000 = 0.747, and the rate
    // 77,669.90 ÷ 2,600,000 = 2.99% is under the 3.2% level line. A raise: 1.1 ÷ 1.03 = 1.06796, counted up from the
    // skipped level, never from 1 (which would give 1.1): 80,000 × 1.1 ÷ 1.03 = 85,436.89.
    expect(play(s, 3, 2_600_000, 77_669.9).events).toBe(RULE_EVENT.raise)
    expect(s.m).toBeCloseTo(1.1 / 1.03, 12)
    expect(80_000 + ruleDelta(s.m, T80)).toBeCloseTo(85_436.89, 2)
  })

  it('the skip has no age: at the cut’s age, with savings past the trigger, no cut fires and the skip still does', () => {
    // The first person is 65 in year 0, so 80 in year 15. Savings of 1,600,000 read x = 2,000,000 ÷ 1,600,000 = 1.25,
    // past 1.2: at 79 that cuts; at 80 neither test runs, and the skip (4% prices: 1 ÷ 1.04) is still taken.
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const play = (s: RuleState, t: number, skipFactor?: number) =>
      year(s, rule, FACTS, { t, opening: 1_600_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, skipFactor })
    const started = (): RuleState => {
      const s = newRuleState()
      year(s, rule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      return s
    }
    expect(play(started(), 14).events).toBe(RULE_EVENT.cut) // 79: the cut
    const s = started()
    expect(play(s, 15, 1 / 1.04).events).toBe(RULE_EVENT.skip) // 80: no cut bit, due or held back; the skip alone
    expect(s.m).toBe(1 / 1.04)
    expect(80_000 + ruleDelta(s.m, T80)).toBeCloseTo(76_923.08, 2) // 80,000 ÷ 1.04
  })
})

describe('no dollar of the year is in the test (R5p, R5r; the fourth rails’ council’s final form, step 2)', () => {
  it('a claim starting on a steady market fires nothing, where a level rail would have raised', () => {
    // $80,000 on $2,000,000 (4%), no credits, a growth factor of 1: the steady path opens the next year at 1,920,000. A
    // claim starts: the entered dollars fall to 40,000. On a steady market the rule's savings are the steady path's, so
    // x = 1 × 1,920,000 ÷ 1,920,000 = 1 whatever the year draws. RightCapital's rate, 40,000 ÷ 1,920,000 = 2.08%, is
    // under its level lower rail of 0.8 × 4% = 3.2%: its rule raises here.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(s.steadySavings).toBe(1_920_000)
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 40_000, enteredDollars: 40_000 })
    expect(y1).toEqual({ m: 1, events: 0 })
    expect(s.testX).toBe(1)
    expect(40_000 / 1_920_000).toBeLessThan(0.8 * 0.04)
  })

  it('a planned step up fires no cut: premiums arriving are not in the test', () => {
    // From the same start, the entered dollars rise to 110,000 (premiums at 65): 110,000 ÷ 1,920,000 = 5.73%, over
    // RightCapital's level upper rail of 4.8%. x is still 1,920,000 ÷ 1,920,000 = 1.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 110_000, enteredDollars: 110_000 })
    expect(y1).toEqual({ m: 1, events: 0 })
    expect(s.testX).toBe(1)
    expect(110_000 / 1_920_000).toBeGreaterThan(1.2 * 0.04)
  })

  it('markets that leave savings behind the steady path cut, and the cut is measured from that path', () => {
    // Same plan, the dollars level at 80,000. The steady path at year 1: 1,920,000.
    // Savings of 1,610,000: x = 1,920,000 ÷ 1,610,000 = 1.193, just under 1.2: nothing.
    // Savings of 1,590,000: x = 1,920,000 ÷ 1,590,000 = 1.208, just over: a cut. (The crossing is at 1,920,000 ÷ 1.2 = 1,600,000.)
    const under = newRuleState()
    year(under, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(year(under, GUARDRAILS, FACTS, { t: 1, opening: 1_610_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(0)
    const over = newRuleState()
    year(over, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(year(over, GUARDRAILS, FACTS, { t: 1, opening: 1_590_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.cut)
  })

  it('a cut lowers x by exactly its own size: savings still behind after one cut, but not past the trigger, fire no second cut (KTD4)', () => {
    // Year 1 cuts (x = 1,920,000 ÷ 1,590,000 = 1.208). Year 2: the steady path is 1,840,000 and savings 1,520,000, still
    // 17.4% behind. With the cut x = 0.9 × 1,840,000 ÷ 1,520,000 = 1.089: no second cut. Without it, 1.211 would cut again.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_590_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(s.steadySavings).toBe(1_840_000)
    const y2 = year(s, GUARDRAILS, FACTS, { t: 2, opening: 1_520_000, ruleDollars: CUT_ONCE, enteredDollars: 80_000 })
    expect(y2.events).toBe(0)
    expect(s.testX).toBeCloseTo((0.9 * 1_840_000) / 1_520_000, 12)
    expect(1_840_000 / 1_520_000).toBeGreaterThan(1.2)
  })

  it('the raise’s cap: savings ahead of a draining steady path do not raise while the rate sits above the level line', () => {
    // A starting rate of 5%: $50,000 on $1,000,000, so the level line is 0.8 × 5% = 4%. Later the steady path is 645,000
    // and savings 810,000: x = 645,000 ÷ 810,000 = 0.796, under 0.8. The rate 50,000 ÷ 810,000 = 6.17% is not under 4%,
    // so no raise fires; x is under 1.2, so no cut either. (RightCapital's letter cuts here: 6.17% > 1.2 × 5% = 6%.)
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 1_000_000, ruleDollars: 50_000, enteredDollars: 50_000 })
    s.steadySavings = 645_000 // the steady path ten years on, set by hand
    const y = year(s, GUARDRAILS, FACTS, { t: 10, opening: 810_000, ruleDollars: 50_000, enteredDollars: 50_000 })
    expect(y.events).toBe(0)
    expect(645_000 / 810_000).toBeLessThan(0.8)
    expect(50_000 / 810_000).toBeGreaterThan(0.8 * 0.05)
    // Savings ahead of a level steady path, the rate under the line, DO raise: x = 1,000,000 ÷ 1,300,000 = 0.77 and
    // 50,000 ÷ 1,300,000 = 3.85% < 4%.
    const t = newRuleState()
    year(t, GUARDRAILS, FACTS, { t: 0, opening: 1_000_000, ruleDollars: 50_000, enteredDollars: 50_000, enteredCredits: 50_000 })
    expect(year(t, GUARDRAILS, FACTS, { t: 1, opening: 1_300_000, ruleDollars: 50_000, enteredDollars: 50_000, enteredCredits: 50_000 }).events).toBe(RULE_EVENT.raise)
  })

  // The spending-by-year build: a $60,000 car in the first year nobody works. A short run of the same future without it finds
  // the share and hands it in. The years that work the share out by hand are in
  // `src/intake/__tests__/guardrailsStartingShare.test.ts`.
  it('a purchase in the start year is not in the starting share: it reads the share the year without it would have drawn', () => {
    // The year draws 175,000 of 2,000,000, the car and its tax in it. Without the car it would draw 80,000, which is 4%.
    const car = { t: 0, opening: 2_000_000, ruleDollars: 175_000, enteredDollars: 175_000, enteredCredits: 175_000, terms: { ...T80, netUnclamped: 140_000, oneOffs: 60_000 }, shareWithoutOneOffs: { share: 0.04, without: ['purchase'] as const } }
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, car)
    expect(s.startingRate).toBe(0.04)
    expect(s.startingShare).toEqual({ year: 0, share: 0.04, without: ['purchase'] })
    // A typed 4% is set against the same 4%: a scale of 1 and no cut. Against 175,000 (8.75%) it would cut at once.
    const typed = newRuleState()
    expect(year(typed, { ...GUARDRAILS, startingRate: 0.04 }, FACTS, car).events).toBe(0)
    expect(typed.centreScale).toBe(1)
    expect(typed.startingShare).toEqual({ year: 0, share: 0.04, without: ['purchase'] })
    // Savings can't pay for the year without the car (its income won a marketplace discount): the year's own share, 8.75%.
    const own = newRuleState()
    year(own, GUARDRAILS, FACTS, { ...car, shareWithoutOneOffs: null })
    expect(own.startingRate).toBe(0.0875)
    expect(own.startingShare).toBeUndefined()
    // A year with a purchase and no such share is a defect, never a share worked out from the car's price.
    const { shareWithoutOneOffs: _none, ...bare } = car
    expect(() => year(newRuleState(), GUARDRAILS, FACTS, bare)).toThrow(/no share for the year without it/)
  })

  it('a short run is asked for only where a starting share is set in a year with a one-year cost, and only that year loses it', () => {
    const withCar = { ...T80, netUnclamped: 140_000, oneOffs: 60_000 }
    const passAt = (over: Partial<RulePass> = {}): RulePass => ({
      rule: GUARDRAILS, facts: { ...FACTS, firstDeathYear: 3 }, terms: [withCar, withCar, T80, withCar, withCar], entered: { dollars: [], credits: [], exits: [] },
      steadyGrowth: 1, skip: undefined, state: newRuleState(), tally: newRuleFutureTally(), ...over,
    })
    /** Each short run asked for: its year, that year's terms, and the shares it was handed. It answers 1% times its year, plus 4%. */
    const asked = (pass: RulePass, sellsIn: (t: number) => boolean = () => false) => {
      const runs: { readonly year: number; readonly terms: unknown; readonly others: number; readonly handed: unknown }[] = []
      const out = withSharesWithoutOneOffs(pass, (r) => {
        const { year: at } = r.shareRun!
        runs.push({ year: at, terms: r.terms[at], others: r.terms.filter((x, t) => t !== at && x === pass.terms[t]).length, handed: r.sharesWithoutOneOffs && [...r.sharesWithoutOneOffs] })
        r.shareRun!.share = 0.04 + at / 100
      }, sellsIn)
      return { out, runs }
    }
    // The first year (0) and the first death's (3), in that order; the second starts from the first's share. 140,000 − 60,000 = 80,000.
    const both = asked(passAt())
    expect(both.runs).toEqual([
      { year: 0, terms: T80, others: 4, handed: undefined },
      { year: 3, terms: T80, others: 4, handed: [[0, { share: 0.04, without: ['purchase'] }]] },
    ])
    expect([...both.out.sharesWithoutOneOffs!]).toEqual([[0, { share: 0.04, without: ['purchase'] }], [3, { share: 0.07, without: ['purchase'] }]])
    // All three in one year take one run, which loses the purchase and the payoff together (the sale leaves the run's one-time
    // money, `simulate`): 170,000 − 60,000 − 30,000 = 80,000. A sale alone asks for a run on the terms as they are.
    const all = asked(passAt({ terms: [{ ...T80, netUnclamped: 170_000, oneOffs: 60_000, loanPayoffs: 30_000 }, T80, T80, T80, T80] }), (t) => t !== 1)
    expect(all.runs.map((r) => [r.year, r.terms])).toEqual([[0, T80], [3, T80]])
    expect([...all.out.sharesWithoutOneOffs!.values()].map((s) => s!.without)).toEqual([['purchase', 'homeSale', 'loanPayoff'], ['homeSale']])
    // None asked for, and the pass comes back as it was: no purchase in either year; Floor and Ceiling; a death before the rule starts.
    for (const pass of [passAt({ terms: [T80, withCar, withCar, T80, withCar] }), passAt({ rule: FLOOR_AND_CEILING }), passAt({ facts: { ...FACTS, startYear: 2, firstDeathYear: 1 } })]) {
      const none = asked(pass)
      expect(none.runs).toEqual([])
      expect(none.out).toBe(pass)
    }
    // A run that never settles the year leaves no share.
    expect([...withSharesWithoutOneOffs(passAt(), () => undefined, () => false).sharesWithoutOneOffs!]).toEqual([[0, null], [3, null]])
  })

  it('a typed rate sets the scale to typed over own, so the start year can sit off its line', () => {
    // Own start-year rate 4%; typed 6% → the scale is 1.5 and the start year reads x = 1 ÷ 1.5 = 0.667, under 0.8; the
    // level line is 0.8 × 6% = 4.8%, and 4% is under it: a raise.
    const typed = { ...GUARDRAILS, startingRate: 0.06 }
    const s = newRuleState()
    const y0 = year(s, typed, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(y0.events).toBe(RULE_EVENT.raise)
    expect(s.centreScale).toBeCloseTo(1.5, 12)
    expect(s.startingRate).toBe(0.06)
    // Typed 4%, equal to the own rate: a scale of 1, x = 1, and nothing fires.
    const same = newRuleState()
    expect(year(same, { ...GUARDRAILS, startingRate: 0.04 }, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 }).events).toBe(0)
  })

  it('a typed 5% on a plan whose own start-year share is 4.2% moves both share lines by 5 ÷ 4.2 (U10’s small read, L-H4): a cut waits for savings 30% behind, a raise comes 5% ahead', () => {
    // The start year draws 84,000 of 2,000,000 = 4.2%; typed 5%, so the scale is 0.05 ÷ 0.042 = 1.190 and the start year
    // reads x = 1 ÷ 1.190 = 0.84: between the lines, and its 4.2% is not under the level line 0.8 × 5% = 4%, so nothing.
    // Each year draws and credits 84,000 at a growth factor of 1, so the steady path stays at 2,000,000 and the spending
    // share at 100% (no move): x = 2,000,000 ÷ S ÷ 1.190.
    //  - The cut: x > 1.2 at S under 2,000,000 ÷ (1.2 × 1.190) = 2,000,000 × 4.2 ÷ 6 = 1,400,000, savings 30% behind (a
    //    spending share 1.2 × 1.190 = 1.43 times the savings share), never 1,666,667 (1.2 times it, about 17% behind).
    //  - The raise's share test: x < 0.8 at S over 2,000,000 ÷ (0.8 × 1.190) = 2,000,000 × 4.2 ÷ 4 = 2,100,000, savings 5%
    //    ahead (0.8 × 1.190 = 0.95 times it), never 2,500,000 (0.8 times it, 25% ahead). Its year draws 80,000, so its rate
    //    sits under the level line (80,000 ÷ 2,100,000 = 3.81%, under 4%) and the share test alone decides.
    const typed = { ...GUARDRAILS, startingRate: 0.05 }
    const at = (opening: number, ruleDollars = 84_000) => {
      const s = newRuleState()
      const y0 = year(s, typed, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 84_000, enteredDollars: 84_000, enteredCredits: 84_000 })
      expect(y0.events, 'the start year moves nothing').toBe(0)
      expect(s.centreScale).toBeCloseTo(0.05 / 0.042, 12)
      const y1 = year(s, typed, FACTS, { t: 1, opening, ruleDollars, enteredDollars: 84_000, enteredCredits: 84_000 })
      expect(y1.m, 'the spending share stands at 100% in the year read').toBe(1)
      expect(s.steadySavings).toBe(2_000_000)
      return y1.events
    }
    // Just past the scaled cut line, and just short of it: 30.01% and 29.99% behind.
    expect(at(1_399_800)).toBe(RULE_EVENT.cut)
    expect(at(1_400_200)).toBe(0)
    // 25% behind: a cut at the box's 1.2 times (2,000,000 ÷ 1,500,000 = 1.33 > 1.2), none at the typed start's line.
    expect(2_000_000 / 1_500_000).toBeGreaterThan(1.2)
    expect(at(1_500_000)).toBe(0)
    // Just past the scaled raise line, and just short of it: 5.01% and 4.99% ahead.
    expect(at(2_100_200, 80_000)).toBe(RULE_EVENT.raise)
    expect(at(2_099_800, 80_000)).toBe(0)
    // 10% ahead: no raise at the box's 0.8 times (2,000,000 ÷ 2,200,000 = 0.91 > 0.8), a raise at the typed start's line.
    expect(2_000_000 / 2_200_000).toBeGreaterThan(0.8)
    expect(at(2_200_000, 80_000)).toBe(RULE_EVENT.raise)
  })

  it('the typed-rate pin (witness 9): where the own start-year rate is 0 the scale stays 1 and the typed rate is the level line only', () => {
    // The start year draws nothing as entered (income covers it): no rails and an own rate of 0, so the scale stays 1 and
    // the typed 4% sets only the level line, 0.8 × 4% = 3.2%. From year 1 the plan draws 100,000 and credits it back, so
    // the steady path stays at 2,000,000 and x = m × 2,000,000 ÷ S.
    const typed = { ...GUARDRAILS, startingRate: 0.04 }
    const s = newRuleState()
    const play = (t: number, opening: number, ruleDollars: number, entered = 100_000) =>
      year(s, typed, FACTS, { t, opening, ruleDollars, enteredDollars: entered, enteredCredits: entered })
    expect(play(0, 2_000_000, 0, 0).events).toBe(RULE_EVENT.noRails)
    expect(s.centreScale).toBe(1)
    expect(s.startingRate).toBe(0.04)
    // A 5% year on the steady path: x = 1, nothing. (As built the typed 4% was a level centre, and 5% past 4.8% cut.)
    expect(play(1, 2_000_000, 100_000).events).toBe(0)
    expect(s.testX).toBe(1)
    expect(s.testLevelLine).toBeCloseTo(0.032, 15)
    // A fifth behind: x = 1.25, a cut, m 0.9.
    expect(play(2, 1_600_000, 100_000).events).toBe(RULE_EVENT.cut)
    // Far ahead, x = 0.9 × 2,000,000 ÷ 4,000,000 = 0.45: a rate of 140,000 ÷ 4,000,000 = 3.5% is over the typed level
    // line, so no raise; 120,000 ÷ 4,000,000 = 3.0% is under it: a raise, m 0.99.
    expect(play(3, 4_000_000, 140_000).events).toBe(0)
    expect(play(4, 4_000_000, 120_000).events).toBe(RULE_EVENT.raise)
    expect(s.m).toBeCloseTo(0.99, 12)
    expect([s.m, s.steadySavings, s.centreScale, s.startingRate, s.testX].every(Number.isFinite)).toBe(true)
  })

  it('the year’s dollars reach a cut not at all, and a raise only through the level line (B-H1, by hand)', () => {
    // One state, one year, the year's dollars switched: the rule's own watched dollars and the entered pass's, together
    // and apart. Savings 1,600,000 on a steady 2,000,000 (x = 1.25): a cut is due every way. On the steady path (x = 1)
    // nothing is due every way, where the built test (the rule's rate over a centre of the entered dollars) cut at
    // 120,000 against 80,000 (6% over 1.2 × 4%) and at 80,000 against 40,000 (4% over 1.2 × 2%), and raised at 40,000
    // against 80,000 (2% under 0.8 × 4%).
    const cutYear = (opening: number, ruleDollars: number, enteredDollars: number): number => {
      const s = newRuleState()
      year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      return year(s, GUARDRAILS, FACTS, { t: 1, opening, ruleDollars, enteredDollars, enteredCredits: 80_000 }).events
    }
    for (const [rule, entered] of [[80_000, 80_000], [40_000, 40_000], [40_000, 80_000], [120_000, 80_000], [80_000, 40_000]] as const) {
      expect(cutYear(1_600_000, rule, entered), `behind, ${rule} against ${entered}`).toBe(RULE_EVENT.cut)
      expect(cutYear(2_000_000, rule, entered), `on the path, ${rule} against ${entered}`).toBe(0)
    }
    // Savings 2,600,000 (x = 0.77): watching 80,000 (3.08%, under 3.2%) raises; watching 100,000 (3.85%) does not. That
    // is a level-line release, the one way the year's dollars reach a raise.
    const raiseYear = (dollars: number): number => {
      const s = newRuleState()
      year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      return year(s, GUARDRAILS, FACTS, { t: 1, opening: 2_600_000, ruleDollars: dollars, enteredDollars: dollars, enteredCredits: 80_000 }).events
    }
    expect(raiseYear(80_000)).toBe(RULE_EVENT.raise)
    expect(raiseYear(100_000)).toBe(0)
  })
})

describe('the first death starts the rule again (R5f)', () => {
  const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 2 }

  it('the death year fires nothing, the multiplier carries, the scale takes it, and the survivor’s next year reads 1 on their own steady path (R5f: A := m)', () => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    // Year 1: savings 1,500,000 against a steady 1,920,000: x = 1.28 > 1.2 → cut, m 0.9.
    expect(year(s, GUARDRAILS, facts, { t: 1, opening: 1_500_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.cut)
    expect(s.steadySavings).toBe(1_840_000)
    // Year 2, the survivor's first: entered dollars 77,000, the rule draws 70,000 from 1,400,000 = 5.0%.
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 1_400_000, ruleDollars: 70_000, enteredDollars: 77_000 })
    expect(y2.m).toBeCloseTo(0.9, 12)
    expect(y2.events).toBe(RULE_EVENT.reset)
    expect(Object.is(s.m, y2.m)).toBe(true) // the same on both sides of the death, to the bit
    expect(Object.is(s.centreScale, s.m)).toBe(true) // the scale is the multiplier as it stood
    expect(s.startingRate).toBe(70_000 / 1_400_000)
    // The steady path starts again at the survivor's opening savings: (1,400,000 − 77,000) × 1 = 1,323,000.
    expect(s.steadySavings).toBe(1_323_000)
    // Year 3, savings on the survivor's steady path: x = 0.9 × 1,323,000 ÷ 1,323,000 ÷ 0.9 = 1. Nothing.
    const y3 = year(s, GUARDRAILS, facts, { t: 3, opening: 1_323_000, ruleDollars: 70_000, enteredDollars: 77_000 })
    expect(y3.events).toBe(0)
    expect(s.testYear).toBe(3)
    expect(s.testX).toBeCloseTo(1, 12)
  })

  it('a death with the multiplier ABOVE 1: the scale takes it whole (never capped at 1), so the survivor’s spending level is the new centre', () => {
    // The council on the done-gate's last branch (2026-12-11): every other restart fixture has the multiplier under 1 at
    // the death, and a quiet min(m, 1) on the scale would pass them all.
    const toYear3 = (opening: number): { s: RuleState; events: number } => {
      const s = newRuleState()
      year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
      // Year 1, well ahead: the steady path is 1,920,000, so x = 1,920,000 ÷ 2,600,000 = 0.738 < 0.8, and the rate
      // 60,000 ÷ 2,600,000 = 2.3% is under the 3.2% level line. A raise: m 1.1.
      expect(year(s, GUARDRAILS, facts, { t: 1, opening: 2_600_000, ruleDollars: 60_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.raise)
      // Year 2, the death: the survivor spends 88,000 (80,000 × 1.1) from 2,500,000. No cut, no raise; the reset.
      const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 2_500_000, ruleDollars: 88_000, enteredDollars: 80_000 })
      expect(y2.events).toBe(RULE_EVENT.reset)
      expect(Object.is(s.m, y2.m)).toBe(true) // the multiplier carries, to the bit
      expect(y2.m).toBeCloseTo(1.1, 12)
      expect(Object.is(s.centreScale, s.m)).toBe(true) // the scale is the multiplier, above 1 as it stands
      expect(s.startingRate).toBe(88_000 / 2_500_000)
      expect(s.steadySavings).toBe(2_420_000) // (2,500,000 − 80,000) × 1
      const events = year(s, GUARDRAILS, facts, { t: 3, opening, ruleDollars: 88_000, enteredDollars: 80_000 }).events
      return { s, events }
    }
    // Year 3 on the survivor's steady path: x = 1.1 × 2,420,000 ÷ 2,420,000 ÷ 1.1 = 1. The raised spending is the centre.
    const on = toYear3(2_420_000)
    expect(on.events).toBe(0)
    expect(on.s.testX).toBeCloseTo(1, 12)
    // Year 3 with savings a tenth behind that path: x = 1.1 × 2,420,000 ÷ 2,200,000 ÷ 1.1 = 1.1, under 1.2: nothing.
    // With a scale of 1 (the scale before the death, or one capped at 1) the same year would read 1.21 and cut.
    const behind = toYear3(2_200_000)
    expect(behind.events).toBe(0)
    expect(behind.s.testX).toBeCloseTo(1.1, 12)
    expect(behind.s.m).toBeCloseTo(1.1, 12)
  })

  it('a typed starting rate is replaced at the death too: the survivor’s own rate becomes the starting rate, and the typed scale gives way to the multiplier', () => {
    // Typed 4.4% on an own start-year rate of 4%: the scale is 0.044 ÷ 0.04 = 1.1, so the start year reads
    // x = 1 ÷ 1.1 = 0.909 (between the lines: nothing) against a level line of 0.8 × 4.4% = 3.52%.
    const typed = { ...GUARDRAILS, startingRate: 0.044 }
    const s = newRuleState()
    expect(year(s, typed, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(0)
    expect(s.startingRate).toBe(0.044)
    expect(s.centreScale).toBeCloseTo(1.1, 12)
    // Year 1 on the steady path (1,920,000): x = 0.909 again. Nothing.
    expect(year(s, typed, facts, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(0)
    // Year 2, the death, the multiplier still 1: the survivor draws 92,000 from 1,840,000 = 5%. That rate replaces the
    // typed 4.4%, the scale becomes the multiplier (1, where the typed scale was 1.1), and the steady path starts
    // again: (1,840,000 − 80,000) × 1 = 1,760,000.
    const y2 = year(s, typed, facts, { t: 2, opening: 1_840_000, ruleDollars: 92_000, enteredDollars: 80_000 })
    expect(y2).toEqual({ m: 1, events: RULE_EVENT.reset })
    expect(s.startingRate).toBe(92_000 / 1_840_000)
    expect(s.centreScale).toBe(1)
    expect(s.steadySavings).toBe(1_760_000)
    // Year 3, savings of 1,450,000: x = 1,760,000 ÷ 1,450,000 = 1.214, past 1.2: a cut. Had the typed scale stayed,
    // the same year would read 1.214 ÷ 1.1 = 1.103 and fire nothing.
    expect(year(s, typed, facts, { t: 3, opening: 1_450_000, ruleDollars: 92_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.cut)
    expect(s.testX).toBeCloseTo(1_760_000 / 1_450_000, 12)
  })

  it('a death year that would cut in any other year fires nothing', () => {
    const run = (f: RuleFutureFacts): { events: number; m: number } => {
      const s = newRuleState()
      year(s, GUARDRAILS, f, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
      year(s, GUARDRAILS, f, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 }) // on the path: x = 1
      // Savings 1,400,000 against a steady 1,840,000: x = 1.314, past 1.2.
      const y2 = year(s, GUARDRAILS, f, { t: 2, opening: 1_400_000, ruleDollars: 120_000, enteredDollars: 80_000 })
      return { events: y2.events, m: s.m }
    }
    expect(run(facts)).toEqual({ events: RULE_EVENT.reset, m: 1 })
    expect(run(FACTS)).toEqual({ events: RULE_EVENT.cut, m: 0.9 }) // the same year with no death
  })

  it('a death in or before the start year is the start itself: one anchoring, no second reset', () => {
    const early: RuleFutureFacts = { ...FACTS, startYear: 3, firstDeathYear: 1 }
    const s = newRuleState()
    const y3 = year(s, GUARDRAILS, early, { t: 3, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(y3).toEqual({ m: 1, events: 0 })
    const same: RuleFutureFacts = { ...FACTS, startYear: 3, firstDeathYear: 3 }
    const t = newRuleState()
    expect(year(t, GUARDRAILS, same, { t: 3, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })).toEqual({ m: 1, events: 0 })
  })

  it('a death year that draws nothing as entered: the scale is still the multiplier, and a starting rate of 0 leaves no level line to raise under', () => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, facts, { t: 1, opening: 1_500_000, ruleDollars: 80_000, enteredDollars: 80_000 }) // x = 1.28: a cut, m 0.9
    year(s, GUARDRAILS, facts, { t: 2, opening: 1_840_000, ruleDollars: 0, enteredDollars: 0 })
    expect(s.centreScale).toBe(0.9) // as built a death year with no dollars set it to 1
    expect(s.startingRate).toBe(0)
    // Year 3: the steady path is still 1,840,000 (the death year drew nothing). Savings of 2,500,000 read
    // x = 0.9 × 1,840,000 ÷ 2,500,000 ÷ 0.9 = 0.736, under 0.8, but the level line is 0.8 × 0 = 0 and no rate is under it.
    const y3 = year(s, GUARDRAILS, facts, { t: 3, opening: 2_500_000, ruleDollars: 10_000, enteredDollars: 80_000 })
    expect(s.testX).toBeCloseTo(0.736, 12)
    expect(y3.events).toBe(0)
  })

  it('a future whose own start-year rate is 0 never raises, until a death sets a rate above 0 (R5n)', () => {
    // The start year draws nothing (income covers it): the calculated starting rate is 0, so the level line is
    // 0.8 × 0 = 0 and no rate is under it. The steady path starts at 2,000,000 and stays there (80,000 drawn and
    // credited as entered from year 1).
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 0, enteredDollars: 0 })
    expect(s.startingRate).toBe(0)
    // Year 1, far ahead: x = 2,000,000 ÷ 2,600,000 = 0.769, under 0.8, and the rate 60,000 ÷ 2,600,000 = 2.3% is not
    // under a level line of 0. No raise, due or held back.
    const y1 = year(s, GUARDRAILS, facts, { t: 1, opening: 2_600_000, ruleDollars: 60_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(y1.events).toBe(0)
    expect(s.testX).toBeCloseTo(2_000_000 / 2_600_000, 12)
    // Year 2, the first death, the multiplier still 1: the survivor draws 80,000 from 2,600,000, so the starting rate
    // becomes 3.0769% and the level line 2.4615%. The steady path starts again at 2,600,000 and stays there.
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 2_600_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(y2).toEqual({ m: 1, events: RULE_EVENT.reset })
    expect(s.startingRate).toBe(80_000 / 2_600_000)
    expect(s.steadySavings).toBe(2_600_000)
    // Year 3: savings 3,300,000 read x = 2,600,000 ÷ 3,300,000 = 0.788, under 0.8, and the rate 80,000 ÷ 3,300,000 =
    // 2.4242% is under 2.4615%. Now the raise fires.
    expect(year(s, GUARDRAILS, facts, { t: 3, opening: 3_300_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 }).events).toBe(RULE_EVENT.raise)
    expect(s.m).toBeCloseTo(1.1, 12)
  })

  it('Floor and Ceiling has no reset at a death', () => {
    const s = newRuleState()
    year(s, FLOOR_AND_CEILING, facts, { t: 0, opening: 1_000_000, ruleDollars: 100_000, enteredDollars: 100_000 })
    year(s, FLOOR_AND_CEILING, facts, { t: 1, opening: 900_000, ruleDollars: 100_000, enteredDollars: 100_000 })
    const y2 = year(s, FLOOR_AND_CEILING, facts, { t: 2, opening: 720_000, ruleDollars: 100_000, enteredDollars: 100_000 })
    expect(y2.m).toBe(0.9) // 720,000 ÷ 800,000, as in any other year
    expect(has(y2.events, RULE_EVENT.reset)).toBe(false)
    expect(s.steadySavings).toBe(700_000)
    expect(s.startOpening).toBe(1_000_000)
  })
})

describe('years with no rails, and the zero cases (KTD4, R5n, R5o)', () => {
  const start = (facts: RuleFutureFacts = FACTS): RuleState => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    return s
  }

  it('a year that draws nothing as entered has no rails, and a later year that draws has them again', () => {
    const s = start()
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 0, enteredDollars: 0 })
    expect(has(y1.events, RULE_EVENT.noRails)).toBe(true)
    expect(has(y1.events, RULE_EVENT.raise)).toBe(false) // no rails, so nothing is tested (a rate of 0 is under any level line)
    expect(s.lastNoRails).toBe('no-entered-dollars')
    // Year 2: the steady path is still 1,920,000 (year 1 drew nothing as entered); savings of 1,500,000 read
    // x = 1,920,000 ÷ 1,500,000 = 1.28: a cut.
    expect(year(s, GUARDRAILS, FACTS, { t: 2, opening: 1_500_000, ruleDollars: 100_000, enteredDollars: 100_000 }).events).toBe(RULE_EVENT.cut)
  })

  it('steady-market savings of 0 or less: no rails, named', () => {
    const s = start()
    // The entered plan draws 1,920,000 in year 1: the steady path is emptied.
    year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 1_920_000 })
    expect(s.steadySavings).toBe(0)
    const y2 = year(s, GUARDRAILS, FACTS, { t: 2, opening: 500_000, ruleDollars: 200_000, enteredDollars: 80_000 })
    expect(has(y2.events, RULE_EVENT.noRails)).toBe(true)
    expect(has(y2.events, RULE_EVENT.cut)).toBe(false)
    expect(s.lastNoRails).toBe('no-steady-savings')
    expect(Number.isFinite(s.m)).toBe(true)
  })

  it('from the year the future runs out as entered there are no rails', () => {
    const facts: RuleFutureFacts = { ...FACTS, ranOutAsEnteredYear: 2 }
    const s = start(facts)
    expect(has(year(s, GUARDRAILS, facts, { t: 1, opening: 1_500_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events, RULE_EVENT.cut)).toBe(true)
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 1_000_000, ruleDollars: CUT_ONCE, enteredDollars: 30_000 })
    expect(has(y2.events, RULE_EVENT.noRails)).toBe(true)
    expect(has(y2.events, RULE_EVENT.cut | RULE_EVENT.raise)).toBe(false)
    expect(s.lastNoRails).toBe('ran-out-as-entered')
  })

  it('a first death in the very year the plan as entered runs out (fix round 2, section E): the restart is taken as before AND the year records that cause, so the rule lane names that year, never the year after; a death before or after the run-out year records none', () => {
    // The first death and the run-out as entered both in year 2 (m1-rough-start's dateguardrails stopped in 2033: 2053).
    const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 2, ranOutAsEnteredYear: 2 }
    const s = start(facts)
    year(s, GUARDRAILS, facts, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    const before = { ...s }
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 900_000, ruleDollars: 80_000, enteredDollars: 30_000 })
    expect(y2.events).toBe(RULE_EVENT.reset | RULE_EVENT.noRails)
    expect(s.lastNoRails).toBe('ran-out-as-entered')
    // The restart itself is the one it was: the steady path from the year's opening savings, the scale from `m` as it
    // stood, and `m` carried; then the steady path steps on the entered dollars, as every year's does.
    expect([s.m, s.centreScale, s.steadySavings]).toEqual([before.m, before.m, 900_000 - 30_000])
    // The same restart with the death a year BEFORE the run-out: the reset alone, as before this change.
    const early: RuleFutureFacts = { ...FACTS, firstDeathYear: 2, ranOutAsEnteredYear: 3 }
    const e = start(early)
    year(e, GUARDRAILS, early, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(year(e, GUARDRAILS, early, { t: 2, opening: 900_000, ruleDollars: 80_000, enteredDollars: 30_000 }).events).toBe(RULE_EVENT.reset)
    expect(e.lastNoRails).toBe('none')
    // And a year AFTER it: the run-out year (1) already carries the cause, so the restart keeps its reset flag alone.
    const late: RuleFutureFacts = { ...FACTS, firstDeathYear: 2, ranOutAsEnteredYear: 1 }
    const l = start(late)
    expect(year(l, GUARDRAILS, late, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.noRails)
    expect(year(l, GUARDRAILS, late, { t: 2, opening: 900_000, ruleDollars: 80_000, enteredDollars: 30_000 }).events).toBe(RULE_EVENT.reset)
    // On the rule lane's row: the year carries both flags and the cause, and no test (the restart reads none).
    const tally = newRuleFutureTally()
    tally.opening[2] = 900_000
    tally.ruleLiving[2] = 80_000
    tally.planLiving[2] = 80_000
    tally.events[2] = y2.events
    const row = ruleLedgerYear({ rule: GUARDRAILS, facts, terms: [T80, T80, T80], entered: { dollars: [80_000, 80_000, 30_000], credits: [0, 0, 0], exits: [0, 0, 0] }, steadyGrowth: 1, skip: undefined, state: s, tally }, 2, 80_000)
    expect(row.noRailsCause).toBe('ran-out-as-entered')
    expect(row.events).toBe(RULE_EVENT.reset | RULE_EVENT.noRails)
    expect('test' in row).toBe(false)
  })

  it('an x that is not a finite number above 0 is no rails, named `no-reading`, never a cut on every dollar', () => {
    // A scale of 0 reads x = 1,920,000 ÷ 1,920,000 ÷ 0 = infinity; a scale that is not a number reads not a number; a
    // multiplier of 0 reads x = 0. (A year whose 80,000 is all cuttable has an essentials share of 0, so a multiplier of 0
    // sits at it: that year is flagged at the essentials too.)
    for (const [field, value, events] of [
      ['centreScale', 0, RULE_EVENT.noRails],
      ['centreScale', Number.NaN, RULE_EVENT.noRails],
      ['m', 0, RULE_EVENT.noRails | RULE_EVENT.heldAtEssentials],
    ] as const) {
      const s = start()
      s[field] = value
      const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
      expect(y1.events, `${field} ${value}`).toBe(events)
      expect(s.lastNoRails, `${field} ${value}`).toBe('no-reading')
    }
  })

  it('a no-rails year still takes a skip', () => {
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const s = newRuleState()
    year(s, rule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    const y1 = year(s, rule, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 0, enteredDollars: 0, skipFactor: 0.5 })
    expect(has(y1.events, RULE_EVENT.noRails)).toBe(true)
    expect(has(y1.events, RULE_EVENT.skip)).toBe(true)
    expect(s.m).toBe(0.5)
  })

  it('a year that opens with no savings settles nothing (R5o)', () => {
    const s = start()
    const before = { ...s }
    expect(year(s, GUARDRAILS, FACTS, { t: 1, opening: 0, ruleDollars: 0, enteredDollars: 80_000, skipFactor: 0.5 })).toEqual({ m: 1, events: 0 })
    expect(s).toEqual(before)
  })

  it('a future whose start-year savings are 0 has no rails, and every figure is finite', () => {
    const s = newRuleState()
    expect(year(s, GUARDRAILS, FACTS, { t: 0, opening: 0, ruleDollars: 0, enteredDollars: 0 })).toEqual({ m: 1, events: 0 })
    expect([s.m, s.steadySavings, s.centreScale, s.startingRate].every(Number.isFinite)).toBe(true)
  })

  it('a not-a-number never passes a rail in silence: the settle throws', () => {
    const s = start()
    expect(() => year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: Number.NaN, enteredDollars: 80_000 })).toThrow(/non-finite/)
    expect(() => year(start(), GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: Number.NaN })).toThrow(/non-finite/)
    expect(() => openRuleYear(start(), GUARDRAILS, FACTS, 1, Number.NaN)).toThrow(/finite/)
  })

  it('a not-a-number in this year’s or next year’s terms throws too: `NaN <= 0` would decide a cut in silence', () => {
    const y = { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 }
    const bad: SpendingRuleYearTerms[] = [
      { netUnclamped: Number.NaN, living: 80_000, cuttable: 80_000 },
      { netUnclamped: 80_000, living: Number.NaN, cuttable: 80_000 },
      { netUnclamped: 80_000, living: 80_000, cuttable: Number.POSITIVE_INFINITY },
    ]
    for (const t of bad) {
      expect(() => year(start(), GUARDRAILS, FACTS, { ...y, terms: t, nextTerms: T80 })).toThrow(/non-finite/)
      expect(() => year(start(), GUARDRAILS, FACTS, { ...y, terms: T80, nextTerms: t })).toThrow(/non-finite/)
    }
    // The same figures, finite: nothing throws (and a last year has no next terms to check).
    expect(() => year(start(), GUARDRAILS, FACTS, { ...y, terms: T80, nextTerms: undefined })).not.toThrow()
  })
})

describe('a cut or a skip fires only where it can lower a draw (R5n; the council, 2026-12-11, Q1)', () => {
  // The council's worked household: living spending 480,000, of it 360,000 cuttable, no loans.
  //   income 450,000 → the year's net before its hold at 0 is 480,000 − 450,000 = +30,000 (savings pay for living)
  //   income 520,000 → 480,000 − 520,000 = −40,000 (income covers it: the net is held at 0)
  //   income 500,000 → 480,000 − 500,000 = −20,000 (covered)
  const at = (netUnclamped: number): SpendingRuleYearTerms => ({ netUnclamped, living: 480_000, cuttable: 360_000 })
  const DRAWS = at(30_000)
  const CLAIM = at(-40_000)
  const COVERED = at(-20_000)
  /** The test's harness: 80,000 a year drawn and credited as entered on a start of 2,000,000, so the steady path stays at
   *  2,000,000, x = m × 2,000,000 ÷ S, and the level line is 0.8 × 4% = 3.2%. A year opens at 2,000,000 (x = m) unless
   *  `over` names an opening: {@link BEHIND} (x = 2m, so a cut is due for any m over 0.6) or {@link AHEAD} (x = m ÷ 2,
   *  under 0.8 for any m under 1.6, where 60,000 of watched dollars sit at 1.5%, under the level line). The watched
   *  dollars are the premiums and tax a covered year still draws; the terms carry the living spending. */
  const play = (s: RuleState, t: number, ruleDollars: number, over: Partial<RuleSettleYear>, rule: SpendingRule = GUARDRAILS, facts: RuleFutureFacts = FACTS) =>
    year(s, rule, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, ...over })
  const BEHIND = { opening: 1_000_000 }
  const AHEAD = { opening: 4_000_000 }
  const started = (rule: SpendingRule = GUARDRAILS, facts: RuleFutureFacts = FACTS): RuleState => {
    const s = newRuleState()
    play(s, 0, 80_000, { terms: DRAWS, nextTerms: DRAWS }, rule, facts)
    return s
  }

  it('the test itself: income covers a year when its net before the hold, with the multiplier’s dollars, is 0 or less', () => {
    expect(ruleYearCovered(at(30_000), 1)).toBe(false) // +30,000 + 0
    expect(ruleYearCovered(at(-40_000), 1)).toBe(true) // −40,000 + 0
    expect(ruleYearCovered(at(0), 1)).toBe(true) // exactly 0: the draw for living is already nothing
    expect(ruleYearCovered(at(1), 1)).toBe(false)
    // A multiplier under 1 takes its dollars off first: (0.875 − 1) × 480,000 = −60,000 exactly.
    expect(ruleYearCovered(at(60_000), 0.875)).toBe(true) // 60,000 − 60,000 = 0
    expect(ruleYearCovered(at(60_001), 0.875)).toBe(false)
    // ...but never more than the cuttable dollars: with 20,000 cuttable, 60,000 − 20,000 = +40,000.
    expect(ruleYearCovered({ netUnclamped: 60_000, living: 480_000, cuttable: 20_000 }, 0.875)).toBe(false)
    // A raise adds its dollars: −40,000 + 0.125 × 480,000 = +20,000.
    expect(ruleYearCovered(at(-40_000), 1.125)).toBe(false)
    // No living spending: nothing for a multiplier to move, so the sign of the net decides.
    expect(ruleYearCovered({ netUnclamped: -5, living: 0, cuttable: 0 }, 0.5)).toBe(true)
    expect(ruleYearCovered({ netUnclamped: 5, living: 0, cuttable: 0 }, 0.5)).toBe(false)
  })

  it('case A: a claim starts in the landing year, so the cut is held back; taken, it would have moved $0', () => {
    const s = started()
    const y1 = play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: CLAIM })
    expect(y1.events).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(1)
    // What the cut would have bought in the claim year: (0.9 − 1) × 480,000 = −48,000, so the living draw is
    // max(0, −40,000 − 48,000) = 0 against max(0, −40,000) = 0 without it. $0, and 48,000 more income thrown away.
    expect(Math.max(0, CLAIM.netUnclamped + ruleDelta(0.9, CLAIM))).toBe(0)
    expect(Math.max(0, CLAIM.netUnclamped + ruleDelta(1, CLAIM))).toBe(0)
  })

  it('case B: no claim, both years draw, so the rails run as built and the cut lowers the living draw by $30,000', () => {
    const s = started()
    const y1 = play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: DRAWS })
    // The landing year's share is 1 − 360,000 ÷ 480,000 = 0.25, so max(0.9, min(1, 0.25)) = 0.9. Its recorded spending
    // falls by max(−48,000, −30,000) = 30,000 (the give-back: the cut is recorded as deep as the year's draw), so the cut
    // is flagged.
    expect(y1.events).toBe(RULE_EVENT.cut)
    expect(s.m).toBe(0.9)
    // The landing year: max(0, 30,000 − 48,000) = 0 where it was 30,000.
    expect(Math.max(0, DRAWS.netUnclamped + ruleDelta(s.m, DRAWS))).toBe(0)
    expect(Math.max(0, DRAWS.netUnclamped + ruleDelta(1, DRAWS))).toBe(30_000)
  })

  it('case C: income covers the watched year, so no cut whatever the landing year holds', () => {
    for (const next of [DRAWS, CLAIM, undefined]) {
      const s = started()
      expect(play(s, 1, 100_000, { ...BEHIND, terms: COVERED, nextTerms: next }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.m).toBe(1)
    }
  })

  it('a future’s last year has no landing year: the due cut moves the multiplier with no bound, and nothing lands, so it is flagged held back', () => {
    const s = started()
    expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: undefined }).events).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(0.9) // 1 × 0.9: step 4 with no landing floor to bound it, read by nothing after
  })

  it('a cut that has already taken the living draw to 0 does not repeat (what U4’s measurement found repeating every year)', () => {
    // Year 1 cuts: m 0.9. Year 2 opens at 0.9: 30,000 − 48,000 = −18,000, so income covers it and its draw for living
    // is 0. Its savings are still far behind (x = 1.8), and as built it cut again, to 0.81, then 0.729...
    const s = started()
    play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: DRAWS })
    for (const t of [2, 3, 4]) {
      expect(play(s, t, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: DRAWS }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.m).toBe(0.9)
    }
  })

  it('no hold write: a year at the essentials leaves the multiplier as it ran, and the gate reads the landing year there (R5l)', () => {
    // The watched year: 480,000 living, only 24,000 cuttable (its share 0.95), a net of +30,000. It runs at 0.9, which
    // asks −48,000 and takes −24,000: at the essentials, so the year is flagged, and 30,000 − 24,000 = +6,000 still draws.
    // Nothing writes m back to 0.95 (as built the hold did). The landing year has 360,000 cuttable and the same net: at
    // 0.9 it is 30,000 − 48,000 = −18,000, covered, so the cut is held back and m stays 0.9.
    const watched: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
    const s = started()
    s.m = 0.9
    const y1 = play(s, 1, 100_000, { ...BEHIND, terms: watched, nextTerms: DRAWS })
    expect(y1.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld)
    expect(s.m).toBe(0.9)
    // A landing year that still draws at 0.9 (a net of 60,000: 60,000 − 48,000 = +12,000) takes the cut from 0.9, never
    // from 0.95: max(0.81, min(0.9, 0.25)) = 0.81, and its recorded spending falls from −48,000 to max(−91,200, −60,000).
    const t = started()
    t.m = 0.9
    const y2 = play(t, 1, 100_000, { ...BEHIND, terms: watched, nextTerms: at(60_000) })
    expect(y2.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cut)
    expect(t.m).toBe(0.9 * 0.9)
  })

  it('the gate never holds a raise back: a covered watched year still raises, and so does a landing year the raise itself makes draw', () => {
    // CLAIM at the raised 1.1: −40,000 + 48,000 = +8,000, a draw, so R5s (below) does not stop it either, and the landing
    // year's recorded spending rises by 48,000.
    for (const [terms, nextTerms] of [[COVERED, DRAWS], [DRAWS, CLAIM], [COVERED, CLAIM]] as const) {
      const s = started()
      expect(play(s, 1, 60_000, { ...AHEAD, terms, nextTerms }).events).toBe(RULE_EVENT.raise)
      expect(s.m).toBe(1.1)
    }
  })

  it('past the cut’s age no cut is due, so none is flagged as held back', () => {
    const s = started()
    expect(play(s, 15, 100_000, { ...BEHIND, terms: COVERED, nextTerms: CLAIM }).events).toBe(0) // the first person is 80
  })

  it('the skip is held back the same way, and taken when both years draw', () => {
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    for (const [terms, nextTerms] of [[COVERED, DRAWS], [DRAWS, CLAIM]] as const) {
      const s = started(rule)
      expect(play(s, 1, 80_000, { terms, nextTerms, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.skipWithheld)
      expect(s.m).toBe(1)
    }
    const s = started(rule)
    expect(play(s, 1, 80_000, { terms: DRAWS, nextTerms: DRAWS, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.skip)
    expect(s.m).toBe(0.5)
    // A cut and a skip both due in a covered year: both flagged, neither taken.
    const both = started(rule)
    expect(play(both, 1, 100_000, { ...BEHIND, terms: COVERED, nextTerms: DRAWS, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld)
    expect(both.m).toBe(1)
  })

  it('the first-death year, where only the skip can act: held back when covered, taken when not', () => {
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 1 }
    const held = started(rule, facts)
    expect(play(held, 1, 80_000, { terms: DRAWS, nextTerms: CLAIM, skipFactor: 0.5 }, rule, facts).events).toBe(RULE_EVENT.reset | RULE_EVENT.skipWithheld)
    expect(held.m).toBe(1)
    const taken = started(rule, facts)
    expect(play(taken, 1, 80_000, { terms: DRAWS, nextTerms: DRAWS, skipFactor: 0.5 }, rule, facts).events).toBe(RULE_EVENT.reset | RULE_EVENT.skip)
    expect(taken.m).toBe(0.5)
  })

  it('a no-rails year in a covered year holds its skip back too', () => {
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const s = started(rule)
    const y1 = play(s, 1, 0, { enteredDollars: 0, enteredCredits: 0, terms: COVERED, nextTerms: COVERED, skipFactor: 0.5 }, rule)
    expect(y1.events).toBe(RULE_EVENT.noRails | RULE_EVENT.skipWithheld)
    expect(s.m).toBe(1)
  })

  it('the start year is gated too: a typed rate puts it past its rail, and a covered start year holds the cut and the skip back', () => {
    // A typed 3% on a start year at 4% (80,000 on 2,000,000): the scale is 0.75, so year 0 reads x = 1 ÷ 0.75 = 1.333,
    // past 1.2. Taken, the cut gives max(0.9, min(1, 0.25)) = 0.9 and the skip then max(0.45, min(0.9, 0.25)) = 0.45.
    const typed = { ...GUARDRAILS, startingRate: 0.03, skipInflationAfterLoss: true }
    const y0 = { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, skipFactor: 0.5 }
    const held = newRuleState()
    expect(year(held, typed, FACTS, { ...y0, terms: COVERED, nextTerms: DRAWS }).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld)
    expect(held.m).toBe(1)
    // The same start year drawing for living, next year far from covered (a net of 300,000): both are taken.
    const taken = newRuleState()
    expect(year(taken, typed, FACTS, { ...y0, terms: at(300_000), nextTerms: at(300_000) }).events).toBe(RULE_EVENT.cut | RULE_EVENT.skip)
    expect(taken.m).toBe(0.9 * 0.5)
  })

  describe('why a held cut or skip moved nothing: the settle’s own record, each cause enough alone (council wf_d239fe29-a5a, 2026-12-13)', () => {
    // Each fixture holds one move back for one reason and reads the record the settle left for the rule lane's row. The
    // watched dollars (the second argument to `play`) are the year's draws; 0 is a year that drew nothing at the cent.
    const cutRecord = (s: RuleState) => ({ cut: s.heldCut, skip: s.heldSkip })

    it('watched-covered: income paid the watched year (case C); drew, or not, by the year’s own watched dollars at the cent', () => {
      const s = started()
      expect(play(s, 1, 100_000, { ...BEHIND, terms: COVERED, nextTerms: DRAWS }).events).toBe(RULE_EVENT.cutWithheld)
      expect(cutRecord(s)).toEqual({ cut: { causes: ['watched-covered'], drew: true }, skip: undefined })
      const none = started()
      play(none, 1, 0.004, { ...BEHIND, terms: COVERED, nextTerms: DRAWS })
      expect(none.heldCut).toEqual({ causes: ['watched-covered'], drew: false })
    })

    it('landing-covered: income pays the landing year without the cut (case A); read beside the gate’s `||`, so both halves show where both hold', () => {
      const s = started()
      play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: CLAIM })
      expect(s.heldCut).toEqual({ causes: ['landing-covered'], drew: true })
      const both = started()
      play(both, 1, 100_000, { ...BEHIND, terms: COVERED, nextTerms: CLAIM })
      expect(both.heldCut).toEqual({ causes: ['watched-covered', 'landing-covered'], drew: true })
    })

    it('last-year: the future’s last year has no landing year (the cut moves the multiplier, nothing reads it)', () => {
      const s = started()
      play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: undefined })
      expect(s.heldCut).toEqual({ causes: ['last-year'], drew: true })
    })

    it('no-living-next-year: the landing year has no living spending to lower', () => {
      const s = started()
      expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: { netUnclamped: 30_000, living: 0, cuttable: 0 } }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.heldCut).toEqual({ causes: ['no-living-next-year'], drew: true })
    })

    it('cut-size-zero: settings that make each cut 0% hold every due cut back, first in the set', () => {
      const rule = { ...GUARDRAILS, cutSize: 0 }
      const s = started(rule)
      expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: DRAWS }, rule).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.heldCut).toEqual({ causes: ['cut-size-zero'], drew: true })
      const covered = started(rule)
      play(covered, 1, 100_000, { ...BEHIND, terms: COVERED, nextTerms: DRAWS }, rule)
      expect(covered.heldCut?.causes, 'the size first, then the engine’s order').toEqual(['cut-size-zero', 'watched-covered'])
    })

    it('essentials: the landing year has nothing above its essentials for the cut to take, on the dollars (a year with nothing cuttable included, which the at-essentials flag misses); a give-back that lifts the record drops it for the covered cause', () => {
      // The multiplier at 0.9 and a landing year of 480,000 with 24,000 cuttable (its share 0.95): the bound leaves 0.9
      // as it is. The landing year still draws at 0.9 (30,000 − 24,000), the watched year too (100,000 − 48,000).
      const thin: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
      const s = started()
      s.m = 0.9
      expect(play(s, 1, 100_000, { ...BEHIND, terms: at(100_000), nextTerms: thin }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.m).toBe(0.9)
      expect(s.heldCut).toEqual({ causes: ['essentials'], drew: true })
      // `dip`'s years: nothing cuttable (share 1) at a multiplier of 1. No cut is asked, so the at-essentials flag reads
      // false; the bound and the give-back clause name the essentials.
      const dip = started()
      expect(play(dip, 1, 100_000, { ...BEHIND, terms: at(100_000), nextTerms: { netUnclamped: 30_000, living: 480_000, cuttable: 0 } }).events).toBe(RULE_EVENT.cutWithheld)
      expect(dip.heldCut).toEqual({ causes: ['essentials'], drew: true })
      // A landing year whose income pays more than its essentials leave (a net of 10,000 under 24,000 cuttable): the
      // give-back lifts its record above them, so the essentials are not named; the covered landing year is.
      const lifted = started()
      lifted.m = 0.9
      play(lifted, 1, 100_000, { ...BEHIND, terms: at(100_000), nextTerms: { ...thin, netUnclamped: 10_000 } })
      expect(lifted.heldCut).toEqual({ causes: ['landing-covered'], drew: true })
    })

    it('under-a-cent: taken, and it lowered the landing year’s record by less than a cent (no cause holds)', () => {
      // A multiplier a billionth over the landing year's share (0.95): the bound takes it to 0.95, which moves the
      // landing year's dollars by 0.00048, under the cent.
      const thin: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
      const s = started()
      s.m = 0.95 + 1e-9
      expect(play(s, 1, 100_000, { ...BEHIND, terms: at(100_000), nextTerms: thin }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.heldCut).toEqual({ causes: [], residual: 'under-a-cent', drew: true })
    })

    it('the skip’s twin: watched-covered, landing-covered, last-year and essentials as the cut’s; no-price-rise where its factor is 1', () => {
      const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
      const covered = started(rule)
      expect(play(covered, 1, 80_000, { terms: COVERED, nextTerms: DRAWS, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.skipWithheld)
      expect(cutRecord(covered)).toEqual({ cut: undefined, skip: { causes: ['watched-covered'], drew: true } })
      const landing = started(rule)
      play(landing, 1, 80_000, { terms: DRAWS, nextTerms: CLAIM, skipFactor: 0.5 }, rule)
      expect(landing.heldSkip).toEqual({ causes: ['landing-covered'], drew: true })
      const last = started(rule)
      play(last, 1, 80_000, { terms: DRAWS, nextTerms: undefined, skipFactor: 0.5 }, rule)
      expect(last.heldSkip).toEqual({ causes: ['last-year'], drew: true })
      const flat = started(rule)
      expect(play(flat, 1, 80_000, { terms: DRAWS, nextTerms: DRAWS, skipFactor: 1 }, rule).events).toBe(RULE_EVENT.skipWithheld)
      expect(flat.heldSkip).toEqual({ causes: ['no-price-rise'], drew: true })
      // The skip's own starting multiplier reads the essentials: a cut taken first to the landing year's share leaves the
      // skip nothing above them (the cut's record, read from the multiplier before the cut, names no cause of its own).
      const thin: SpendingRuleYearTerms = { netUnclamped: 300_000, living: 480_000, cuttable: 24_000 }
      const after = started(rule)
      expect(play(after, 1, 100_000, { ...BEHIND, terms: at(300_000), nextTerms: thin, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.cut | RULE_EVENT.skipWithheld)
      expect(after.m).toBe(0.95)
      expect(after.heldSkip).toEqual({ causes: ['essentials'], drew: true })
      expect(after.heldCut).toBeUndefined()
    })

    it('the other move instead: both due, the gate took the one that alone lets income pay the landing year; that move fired', () => {
      // The nested describe's figures: a 12.5% cut takes 60,000, a skip of 31/32 takes 15,000, of 480,000.
      const rule = { ...GUARDRAILS, cutSize: 0.125, raiseSize: 0.125, skipInflationAfterLoss: true }
      const s = started(rule)
      // The skip alone pays a landing year that draws 15,000: the cut is held, the skip fires.
      expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: at(15_000), skipFactor: 31 / 32 }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skip)
      expect(cutRecord(s)).toEqual({ cut: { causes: [], residual: 'skip-instead', drew: true }, skip: undefined })
      // A skip of 0.5 (240,000) against the cut's 60,000: the cut alone pays a landing year that draws 60,000.
      const t = started(rule)
      expect(play(t, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: at(60_000), skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.cut | RULE_EVENT.skipWithheld)
      expect(cutRecord(t)).toEqual({ cut: undefined, skip: { causes: [], residual: 'cut-instead', drew: true } })
    })

    it('the rule lane’s row carries a record exactly on a held flag, and a held flag with no record (or a residual whose move did not fire) throws', () => {
      const pass = (events: number, state: Partial<RuleState>) => {
        const tally = newRuleFutureTally()
        tally.opening[0] = 2_000_000
        tally.ruleLiving[0] = 480_000
        tally.planLiving[0] = 480_000
        tally.events[0] = events
        return { rule: GUARDRAILS, facts: FACTS, terms: [DRAWS], entered: { dollars: [80_000], credits: [80_000], exits: [0] }, steadyGrowth: 1, skip: undefined, state: { ...newRuleState(), ...state }, tally }
      }
      const rec = { causes: ['watched-covered' as const], drew: true }
      const row = ruleLedgerYear(pass(RULE_EVENT.cutWithheld, { heldYear: 0, heldCut: rec }), 0, 80_000)
      expect(row.heldCut).toEqual(rec)
      expect('heldSkip' in row).toBe(false)
      // A record left from the year's settle rides only on its flag.
      expect('heldCut' in ruleLedgerYear(pass(RULE_EVENT.cut, { heldYear: 0, heldCut: rec }), 0, 80_000)).toBe(false)
      expect(() => ruleLedgerYear(pass(RULE_EVENT.cutWithheld, { heldYear: -1, heldCut: rec }), 0, 80_000)).toThrow(/holds a cut back with no cause/)
      expect(() => ruleLedgerYear(pass(RULE_EVENT.skipWithheld, { heldYear: 0 }), 0, 80_000)).toThrow(/holds a skip back with no cause/)
      expect(() => ruleLedgerYear(pass(RULE_EVENT.cutWithheld, { heldYear: 0, heldCut: { causes: [], residual: 'skip-instead', drew: true } }), 0, 80_000)).toThrow(/did not fire/)
      expect(ruleLedgerYear(pass(RULE_EVENT.cutWithheld | RULE_EVENT.skip, { heldYear: 0, heldCut: { causes: [], residual: 'skip-instead', drew: true } }), 0, 80_000).heldCut?.residual).toBe('skip-instead')
      // U11 round 1, item E5 [3]. A rails year after a no-rails year: the state still holds the old cause (nothing resets
      // it), and the row's `noRails &&` gate alone keeps it off.
      expect('noRailsCause' in ruleLedgerYear(pass(0, { lastNoRails: 'no-entered-dollars' }), 0, 80_000)).toBe(false)
      // A no-rails flag with no cause is a defect.
      expect(() => ruleLedgerYear(pass(RULE_EVENT.noRails, {}), 0, 80_000)).toThrow(/no-rails with no cause/)
      // The mirror of the skip-instead throw: a skip held for a cut that did not fire.
      expect(() => ruleLedgerYear(pass(RULE_EVENT.skipWithheld, { heldYear: 0, heldSkip: { causes: [], residual: 'cut-instead', drew: true } }), 0, 80_000)).toThrow(/held its skip for a cut/)
    })
  })

  describe('a cut and a skip due in one year: each is taken only if it still lowers next year’s draw with the other in place', () => {
    // Figures exact in binary. A cut of 12.5% takes 480,000 × 0.125 = 60,000; a skip factor of 31/32 takes
    // 480,000 ÷ 32 = 15,000. The watched year draws (+30,000) and its savings are far behind (x = 2); the landing year's
    // net before its hold varies, and its essentials share, 0.25, bounds nothing here. Each move taken lowers the landing
    // year's recorded spending (as deep as its draw, R5t), so each is flagged; each held back moves nothing.
    const rule = { ...GUARDRAILS, cutSize: 0.125, raiseSize: 0.125, skipInflationAfterLoss: true }
    const SKIP = 31 / 32
    const both = (landingNet: number, r: SpendingRule = rule, skipFactor = SKIP): { events: number; m: number } => {
      const s = started(r)
      const { events } = play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: at(landingNet), skipFactor }, r)
      return { events, m: s.m }
    }

    it('next year already covered without either: both held back', () => {
      expect(both(0)).toEqual({ events: RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld, m: 1 })
    })

    it('the skip alone brings next year’s draw to nothing (10,000 − 15,000): the skip is taken and the cut held back', () => {
      // Taking the cut too would move 60,000 more of spending and $0 of draw.
      expect(both(10_000)).toEqual({ events: RULE_EVENT.cutWithheld | RULE_EVENT.skip, m: SKIP })
      expect(both(15_000)).toEqual({ events: RULE_EVENT.cutWithheld | RULE_EVENT.skip, m: SKIP }) // exactly 0 is covered
    })

    it('only the cut alone does (40,000 − 15,000 still draws; 40,000 − 60,000 does not): the cut is taken and the skip held back', () => {
      expect(both(40_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: 0.875 })
      expect(both(15_001)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: 0.875 })
      expect(both(60_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: 0.875 })
    })

    it('neither alone does (70,000 − 60,000 still draws): both are taken, as RightCapital’s rule reads', () => {
      expect(both(70_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skip, m: 0.875 * SKIP })
      expect(both(60_001)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skip, m: 0.875 * SKIP })
      expect(both(300_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skip, m: 0.875 * SKIP })
    })

    it('"the smaller" is by size, not by name: a 3.125% cut beside a skip of 12.5%', () => {
      const small = { ...rule, cutSize: 1 / 32 }
      // The cut alone covers 10,000: the cut is taken, the skip held back.
      expect(both(10_000, small, 0.875)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: SKIP })
      // Only the skip alone covers 40,000: the skip is taken, the cut held back.
      expect(both(40_000, small, 0.875)).toEqual({ events: RULE_EVENT.cutWithheld | RULE_EVENT.skip, m: 0.875 })
      expect(both(70_000, small, 0.875)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skip, m: SKIP * 0.875 })
    })

    it('the last year has no landing year: both move the multiplier, with no bound, and both are flagged held back', () => {
      const s = started(rule)
      expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: undefined, skipFactor: SKIP }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld)
      expect(s.m).toBe(0.875 * SKIP)
    })

    it('the year the build’s review found on `surplus`: either alone covers next year, and as first built both were taken', () => {
      // Next year: a net of 6,000 on 60,000 of living spending, 24,000 cuttable; the year opens at 0.9032.
      //   with neither: 6,000 − 0.0968 × 60,000 = 6,000 − 5,808 = +192 (draws)
      //   the skip alone (× 0.9766): m 0.88207, 6,000 − 7,076 < 0; the cut alone (× 0.9): m 0.81288, 6,000 − 11,227 < 0
      // The skip is the smaller, so it is taken and the cut held back: living spending 0.88206512 × 60,000 = 52,923.91,
      // where both together gave 0.793858608 × 60,000 = 47,631.52 for the same $0 draw.
      const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
      const next: SpendingRuleYearTerms = { netUnclamped: 6_000, living: 60_000, cuttable: 24_000 }
      // (The landing year's share, 1 − 24,000 ÷ 60,000 = 0.6, bounds nothing: max(0.88207, min(0.9032, 0.6)). Its recorded
      // spending falls from max(−5,808, −6,000) = −5,808 to max(−7,076, −6,000) = −6,000, so the skip is flagged.)
      const s = started(skipRule)
      s.m = 0.9032
      const y = play(s, 1, 100_000, { ...BEHIND, terms: { netUnclamped: 30_000, living: 60_000, cuttable: 24_000 }, nextTerms: next, skipFactor: 0.9766 }, skipRule)
      expect(y.events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skip)
      expect(s.m).toBeCloseTo(0.9032 * 0.9766, 12)
      expect(60_000 + ruleDelta(s.m, next)).toBeCloseTo(52_923.91, 2)
      expect(60_000 + ruleDelta(0.9032 * 0.9 * 0.9766, next)).toBeCloseTo(47_631.52, 2)
    })
  })

  it('a skip after a raise is tested at the raised multiplier: taken when the raised year draws, held back when it does not', () => {
    // A 12.5% raise on 480,000 adds 60,000; the skip factor 31/32. The watched year draws (+30,000) and its savings are
    // far ahead (x = 0.5, the rate 1.5%).
    const rule = { ...GUARDRAILS, raiseSize: 0.125, skipInflationAfterLoss: true }
    const SKIP = 31 / 32
    const after = (terms: SpendingRuleYearTerms, landingNet: number): { events: number; m: number } => {
      const s = started(rule)
      const { events } = play(s, 1, 60_000, { ...AHEAD, terms, nextTerms: at(landingNet), skipFactor: SKIP }, rule)
      return { events, m: s.m }
    }
    // Next year's net is −40,000: covered at 1, but at 1.125 it is −40,000 + 60,000 = +20,000, a draw the skip lowers.
    // The raise lifts the landing year's recorded spending by 60,000; the skip lowers it to +43,125.
    expect(after(DRAWS, -40_000)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skip, m: 1.125 * SKIP })
    // −70,000 + 60,000 = −10,000: still covered at the raised multiplier, so R5s stops the raise whole (it is due, and
    // flagged held back: no recorded dollar rose), and the skip, tested at the 1 the year is left with, is held back.
    expect(after(DRAWS, -70_000)).toEqual({ events: RULE_EVENT.raiseWithheld | RULE_EVENT.skipWithheld, m: 1 })
    // Income covers the WATCHED year: the skip is held back whatever next year holds. The raise stands.
    expect(after(COVERED, 300_000)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skipWithheld, m: 1.125 })
  })

  describe('a raise into a year income covers stops at the plan (R5s; the third rails’ council, 2026-12-11)', () => {
    // Figures exact in binary: a raise of 12.5% on 480,000 of living spending adds 60,000 from m = 1. The watched year
    // draws (+30,000) and its savings are far ahead (x = m ÷ 2); its 60,000 of watched dollars sit at 1.5%, under the
    // level line (3.2%). Every raise here is due; its flag says whether the landing year's recorded spending rose.
    const rule = { ...GUARDRAILS, raiseSize: 0.125 }
    const raiseFrom = (m: number, nextTerms: SpendingRuleYearTerms | undefined, over: Partial<RuleSettleYear> = {}, r: SpendingRule = rule): { events: number; m: number } => {
      const s = started(r)
      s.m = m
      const { events } = play(s, 1, 60_000, { ...AHEAD, terms: DRAWS, nextTerms, ...over }, r)
      return { events, m: s.m }
    }

    it('from the plan: the landing year still covered at the raised multiplier (−70,000 + 60,000), so the raise stops whole and is flagged held back', () => {
      expect(raiseFrom(1, at(-70_000))).toEqual({ events: RULE_EVENT.raiseWithheld, m: 1 })
      expect(raiseFrom(1, at(-60_000))).toEqual({ events: RULE_EVENT.raiseWithheld, m: 1 }) // exactly 0 at the raised multiplier is covered
    })

    it('from the plan: the raise itself makes the landing year draw (−59,999 + 60,000), so it is whole', () => {
      expect(raiseFrom(1, at(-59_999))).toEqual({ events: RULE_EVENT.raise, m: 1.125 })
      expect(raiseFrom(1, DRAWS)).toEqual({ events: RULE_EVENT.raise, m: 1.125 })
    })

    it('from above the plan it does not happen, the multiplier is never pulled down to 1, and it is flagged held back', () => {
      // 1.25 raised is 1.40625: −300,000 + 0.40625 × 480,000 = −105,000, covered.
      expect(raiseFrom(1.25, at(-300_000))).toEqual({ events: RULE_EVENT.raiseWithheld, m: 1.25 })
    })

    it('from under the plan it goes up to the plan at most: 15/16 would reach 1.0546875 and stops at 1, and no recorded dollar rises', () => {
      // The landing year (a net of −70,000) is paid by income at 15/16 too: its recorded cut is max(−30,000, min(0, 70,000))
      // = 0 at 15/16 and 0 at 1. The multiplier moves; the recorded spending does not: held back.
      expect(raiseFrom(0.9375, at(-70_000))).toEqual({ events: RULE_EVENT.raiseWithheld, m: 1 })
    })

    it('from under the plan a raise that stays under it is whole: 0.75 reaches 0.84375, and no recorded dollar rises', () => {
      // At 0.75 and at 0.84375 the landing year's recorded cut is 0 (income pays it): the raise is flagged held back.
      expect(raiseFrom(0.75, at(-70_000))).toEqual({ events: RULE_EVENT.raiseWithheld, m: 0.84375 })
    })

    it('"covered" is read at the FULL raised multiplier, not at the plan: 15/16 with a landing net of −20,000 is whole', () => {
      // At 1: −20,000, covered. At 1.0546875: −20,000 + 26,250 = +6,250, a draw. The raise is not stopped, and the landing
      // year's recorded spending rises from 0 (at 15/16 income pays it) to +26,250.
      expect(raiseFrom(0.9375, at(-20_000))).toEqual({ events: RULE_EVENT.raise, m: 1.0546875 })
    })

    it('the last year has no landing year: the raise is whole, and nothing lands, so it is flagged held back', () => {
      expect(raiseFrom(1, undefined)).toEqual({ events: RULE_EVENT.raiseWithheld, m: 1.125 })
    })

    it('a skip in the year of a stopped raise is held back, and after a whole raise it is tested at the raised multiplier', () => {
      // This cannot tell "tested at the multiplier the stop leaves" from "tested at the one before the raise": wherever
      // the stop acts, the landing year is covered at every multiplier up to the raised one, so the skip is held back
      // either way (the plan's Minor faults, (i)). The first arm pins the outcome; the second is R5j's raised-multiplier test.
      const skipRule = { ...rule, skipInflationAfterLoss: true }
      // From 31/32 the watched year draws (30,000 − 15,000), so only the landing year can hold the skip back. The raise
      // would reach 1.08984375, where the landing year is still covered (−70,000 + 43,125), so it stops at 1, and the
      // landing year records 0 at 31/32 and at 1: held back. At 1 the landing year is covered, and the skip is held back.
      expect(raiseFrom(0.96875, at(-70_000), { skipFactor: 31 / 32 }, skipRule)).toEqual({ events: RULE_EVENT.raiseWithheld | RULE_EVENT.skipWithheld, m: 1 })
      // A whole raise to 1.125 into a year that then draws (−40,000 + 60,000): the skip is taken.
      expect(raiseFrom(1, at(-40_000), { skipFactor: 31 / 32 }, skipRule)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skip, m: 1.125 * (31 / 32) })
    })

    it('the start year, with a typed rate that puts it under its lower rail, is stopped the same way', () => {
      // A typed 6% on a start year at 4% (80,000 on 2,000,000): the scale 1.5, so x = 0.667, and the level line
      // 0.8 × 6% = 4.8%, which 4% is under.
      const typed = { ...rule, startingRate: 0.06 }
      const y0 = { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, terms: DRAWS }
      const stopped = newRuleState()
      expect(year(stopped, typed, FACTS, { ...y0, nextTerms: at(-70_000) }).events).toBe(RULE_EVENT.raiseWithheld)
      expect(stopped.m).toBe(1)
      const whole = newRuleState()
      expect(year(whole, typed, FACTS, { ...y0, nextTerms: DRAWS }).events).toBe(RULE_EVENT.raise)
      expect(whole.m).toBe(1.125)
    })

    it('a year at the essentials is raised from the multiplier it ran at (no hold write), and the raise is stopped at the plan', () => {
      // The watched year has only 24,000 cuttable (its share 0.95): it runs at 0.9 and is flagged at the essentials; m stays
      // 0.9 (as built the hold wrote 0.95). The raise from 0.9 reaches 1.0125, where the landing year (−70,000 + 6,000) is
      // still covered, so it stops at 1. The landing year records 0 at 0.9 and at 1 (income pays it): held back.
      const watched: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
      const s = started(rule)
      s.m = 0.9
      expect(play(s, 1, 60_000, { ...AHEAD, terms: watched, nextTerms: at(-70_000) }, rule).events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raiseWithheld)
      expect(s.m).toBe(1)
    })

    it('build check B3, and the label law on raises: no raise leaves the multiplier above 1 going into a landing year that multiplier covers, and each is flagged a raise exactly where the landing year’s recorded spending rose', () => {
      const counts = { raised: 0, heldMoved: 0, heldStill: 0 }
      for (const m of [0.5, 0.75, 0.9, 0.9375, 0.99, 1, 1.0625, 1.125, 1.5]) {
        for (const net of [-400_000, -120_000, -70_000, -60_000, -59_999, -26_250, -20_000, -1, 0, 1, 30_000]) {
          const next = at(net)
          const out = raiseFrom(m, next)
          const label = `m ${m}, landing net ${net}`
          // Every raise here is due: exactly one of its two flags.
          expect(out.events & (RULE_EVENT.raise | RULE_EVENT.raiseWithheld), label).not.toBe(0)
          expect(out.events & RULE_EVENT.raise && out.events & RULE_EVENT.raiseWithheld, label).toBe(0)
          // B3 on every raise that moved m (one stopped whole leaves m where it already stood), and a raise never lowers m.
          if (out.m !== m) expect(out.m > 1 && ruleYearCovered(next, out.m), label).toBe(false)
          expect(out.m, label).toBeGreaterThanOrEqual(m)
          // LB: a raise flag exactly where the landing year's recorded spending rose (R5t's figure, pinned by hand below).
          const rose = ruleRecordedDelta(rule, out.m, next) > ruleRecordedDelta(rule, m, next)
          expect(has(out.events, RULE_EVENT.raise), label).toBe(rose)
          if (rose) counts.raised++
          else if (out.m > m) counts.heldMoved++
          else counts.heldStill++
        }
      }
      // Each kind is on the grid: m 1 into a net of 30,000 rises; 15/16 into −70,000 moves m and no dollar; 1 into −70,000
      // moves nothing.
      expect(counts.raised).toBeGreaterThan(0)
      expect(counts.heldMoved).toBeGreaterThan(0)
      expect(counts.heldStill).toBeGreaterThan(0)
    })
  })

  it('at RightCapital’s defaults the cut is the smaller move only when the year’s price rate is a ninth (11.11%) or more: that branch, which no dev seed reaches', () => {
    // A 10% cut takes 480,000 × 0.1 = 48,000. A skip after a 12.5% price rise is a factor of 1 ÷ 1.125 = 8/9, which takes
    // 480,000 ÷ 9 = 53,333.33: the larger move. The watched year draws (+30,000) and its savings are far behind (x = 2).
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const skipFactor = ruleSkipFactor(rule, -0.2, -0.111, 0.125)
    expect(skipFactor).toBe(1 / 1.125)
    const both = (landingNet: number): { events: number; m: number } => {
      const s = started(rule)
      const { events } = play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: at(landingNet), skipFactor }, rule)
      return { events, m: s.m }
    }
    // 40,000 − 48,000 < 0: the cut alone brings the draw to nothing, so it is taken and the larger skip held back.
    expect(both(40_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: 0.9 })
    // 50,000 − 48,000 still draws; 50,000 − 53,333 does not: the skip alone is taken, the cut held back.
    expect(both(50_000)).toEqual({ events: RULE_EVENT.cutWithheld | RULE_EVENT.skip, m: 1 / 1.125 })
    // 60,000: neither alone is enough, so both are taken.
    expect(both(60_000)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skip, m: 0.9 * (1 / 1.125) })
    // The line is 0.9 ≥ 1 ÷ (1 + rate), so a rate of 1/9. At an 11% price rise the skip (1 ÷ 1.11, taking 47,568) is
    // the smaller again: it is taken alone where it is enough.
    const small = ruleSkipFactor(rule, -0.2, -0.0991, 0.11)!
    const s = started(rule)
    expect(play(s, 1, 100_000, { ...BEHIND, terms: DRAWS, nextTerms: at(40_000), skipFactor: small }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skip)
  })

  it('Floor and Ceiling is untouched: a covered year gives the same multipliers and the same flags as one that draws', () => {
    // 480,000 living with 360,000 cuttable: year 2's 0.9 (720,000 ÷ 800,000) and year 3's lower bound, 0.85, are both reachable.
    const run = (terms: SpendingRuleYearTerms): { m: number; events: number }[] => {
      const s = newRuleState()
      return ([[0, 1_000_000], [1, 900_000], [2, 720_000], [3, 500_000]] as const).map(([t, opening]) =>
        year(s, FLOOR_AND_CEILING, FACTS, { t, opening, ruleDollars: 100_000, enteredDollars: 100_000, terms, nextTerms: terms }),
      )
    }
    expect(run(COVERED)).toEqual(run(DRAWS))
    expect(run(COVERED).map((y) => y.m)).toEqual([1, 1, 0.9, 0.85])
    expect(run(COVERED)[3]!.events).toBe(RULE_EVENT.atLowerBound)
  })
})

describe('whose age the rails read after the first death (R5g; the council, 2026-12-11, Q5)', () => {
  // The council's couple: the first person 70, the second 49, the first dying in year 8 (the survivor's first year).
  const flipped: RuleFutureFacts = { ...FACTS, firstPersonAge: 70, survivorAge: 49, firstDeathYear: 8 }

  it('the first person’s age while they live; the living person’s from the death year on', () => {
    expect(ruleRailAge(flipped, 7)).toBe(77)
    expect(ruleRailAge(flipped, 8)).toBe(57) // 49 + 8
    expect(ruleRailAge(flipped, 12)).toBe(61) // 82 as built
    // The second person died first, one person, or no death in the run: the first person's age throughout.
    const unchanged: RuleFutureFacts = { ...FACTS, firstPersonAge: 70, survivorAge: undefined, firstDeathYear: 8 }
    expect(ruleRailAge(unchanged, 12)).toBe(82)
    expect(ruleRailAge({ ...FACTS, firstPersonAge: 70 }, 12)).toBe(82)
  })

  it('year 12: the survivor is 61, so the test runs and savings a fifth behind cut; with the first person living it would not', () => {
    const run = (facts: RuleFutureFacts): { events: number; m: number } => {
      const s = newRuleState()
      const play = (t: number, opening: number) =>
        year(s, GUARDRAILS, facts, { t, opening, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      play(0, 2_000_000)
      expect(play(8, 2_000_000).events).toBe(RULE_EVENT.reset) // the restart: the steady path 2,000,000, the scale m = 1
      const y12 = play(12, 1_600_000) // x = 2,000,000 ÷ 1,600,000 = 1.25 > 1.2
      return { events: y12.events, m: s.m }
    }
    expect(run(flipped)).toEqual({ events: RULE_EVENT.cut, m: 0.9 })
    // The second person died first: the first person is 82 in year 12, past the cut's age of 80.
    expect(run({ ...flipped, survivorAge: undefined })).toEqual({ events: 0, m: 1 })
  })

  it('an older survivor ends the cuts sooner: the first person 60, the survivor 75, the death in year 3', () => {
    const run = (survivorAge: number | undefined): number[] => {
      const facts: RuleFutureFacts = { ...FACTS, firstPersonAge: 60, survivorAge, firstDeathYear: 3 }
      const s = newRuleState()
      const play = (t: number, opening: number) =>
        year(s, GUARDRAILS, facts, { t, opening, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      play(0, 2_000_000)
      play(3, 2_000_000) // the restart: the steady path 2,000,000, the scale 1
      // Year 4: x = 2,000,000 ÷ 1,600,000 = 1.25, a cut, m 0.9. Year 5: x = 0.9 × 2,000,000 ÷ 1,000,000 = 1.8.
      return [play(4, 1_600_000).events, play(5, 1_000_000).events]
    }
    expect(run(75)).toEqual([RULE_EVENT.cut, 0]) // the survivor is 79, then 80: no cut
    expect(run(undefined)).toEqual([RULE_EVENT.cut, RULE_EVENT.cut]) // the first person's clock reads 64, then 65
  })

  it('a death in or before the start year: the anchoring year already reads the living person’s age', () => {
    // A typed rate of 3% on a start year at 4%: the scale is 0.75, so the start year itself reads x = 1.333, past 1.2.
    const typed = { ...GUARDRAILS, startingRate: 0.03 }
    // The death in year 1 or in the start year itself (year 3): the first person would be 88, the survivor is 63.
    for (const firstDeathYear of [1, 3]) {
      const young: RuleFutureFacts = { ...FACTS, startYear: 3, firstDeathYear, firstPersonAge: 85, survivorAge: 60 }
      const s = newRuleState()
      expect(year(s, typed, young, { t: 3, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(RULE_EVENT.cut)
      // The other way round: the first person would be 63, the survivor is 88, past the cut's age.
      const old: RuleFutureFacts = { ...young, firstPersonAge: 60, survivorAge: 85 }
      const u = newRuleState()
      expect(year(u, typed, old, { t: 3, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(0)
    }
  })
})

describe('a year stopped at the essentials (R5l, R7)', () => {
  it('recovery from the floor (witness 3): a cut stops at the landing year’s essentials share, a second is held back there, and the first raise lifts spending at once', () => {
    // $80,000 of living spending with $5,000 of extras every year: the essentials share is 1 − 5,000 ÷ 80,000 = 0.9375.
    // The steady path stays at 2,000,000 (80,000 drawn and credited), so x = m × 2,000,000 ÷ S.
    const T = terms(80_000, 5_000)
    const play = (s: RuleState, t: number, opening: number, ruleDollars: number) =>
      year(s, GUARDRAILS, FACTS, { t, opening, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, terms: T })
    const s = newRuleState()
    play(s, 0, 2_000_000, 80_000)
    // From 1, x = 1.25: a cut, max(0.9, min(1, 0.9375)) = 0.9375. The landing year spends 75,000 where it spent 80,000.
    expect(play(s, 1, 1_600_000, 80_000).events).toBe(RULE_EVENT.cut)
    expect(Object.is(s.m, 1 - 5_000 / 80_000)).toBe(true) // the floor itself, to the bit
    // Year 2 runs at the floor (75,000) and is flagged at the essentials. x = 0.9375 × 2,000,000 ÷ 1,400,000 = 1.34: a
    // second cut is due and taken by the gate, and max(0.84375, min(0.9375, 0.9375)) = 0.9375 moves nothing: held back.
    const y2 = play(s, 2, 1_400_000, 75_000)
    expect(80_000 + ruleDelta(y2.m, T)).toBe(75_000)
    expect(y2.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld)
    expect(s.m).toBe(0.9375) // never 0.84375: under a floor that does not move, cuts never take m below it
    // Year 3, far ahead: x = 0.9375 × 2,000,000 ÷ 2,600,000 = 0.72 and the rate 60,000 ÷ 2,600,000 = 2.3%. A raise:
    // 0.9375 × 1.1 = 1.03125, and the landing year spends 82,500 (its recorded spending rises from 75,000).
    const y3 = play(s, 3, 2_600_000, 60_000)
    expect(y3.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raise)
    expect(s.m).toBeCloseTo(1.03125, 12)
    expect(80_000 + ruleDelta(s.m, T)).toBeCloseTo(82_500, 6)
  })

  it('the flag at the floor reads the same bits as the bound (witness 3’s reading), on a share that is not exact in binary', () => {
    // $60,000 with $7,000 cuttable: the share 1 − 7,000 ÷ 60,000 = 0.8833…, no exact binary number. A 20% cut from 1
    // (x = 1.25) is bounded: max(0.8, min(1, the share)) is the share itself.
    const T = terms(60_000, 7_000)
    const rule = { ...GUARDRAILS, cutSize: 0.2 }
    const s = newRuleState()
    const play = (t: number, opening: number) =>
      year(s, rule, FACTS, { t, opening, ruleDollars: 60_000, enteredDollars: 60_000, enteredCredits: 60_000, terms: T })
    play(0, 2_000_000)
    expect(play(1, 1_600_000).events).toBe(RULE_EVENT.cut)
    expect(Object.is(s.m, 1 - 7_000 / 60_000)).toBe(true)
    // The next year runs there (x = 0.883: quiet), and the flag, reading the share by the same expression, sees it.
    expect(play(2, 2_000_000).events).toBe(RULE_EVENT.heldAtEssentials)
  })

  it('stopped at the essentials by skips alone: the skip stops at the landing year’s share, a second is held back there, and a raise and a later skip both start from where it stands', () => {
    // $80,000 with $5,000 of extras: the essentials share is 1 − 5,000 ÷ 80,000 = 0.9375. No cut is ever due here: every
    // year but the raise's opens on the steady path (x = m). The skips are 10% price years (a factor of 0.9).
    const T = terms(80_000, 5_000)
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const play = (s: RuleState, t: number, opening: number, ruleDollars: number, skipFactor?: number) =>
      year(s, rule, FACTS, { t, opening, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, terms: T, skipFactor })
    const s = newRuleState()
    play(s, 0, 2_000_000, 80_000)
    // Year 1: the skip asks 0.9 and stops at the share: max(0.9, min(1, 0.9375)) = 0.9375. Next year spends 75,000.
    expect(play(s, 1, 2_000_000, 80_000, 0.9).events).toBe(RULE_EVENT.skip)
    expect(Object.is(s.m, 1 - 5_000 / 80_000)).toBe(true)
    // Year 2 runs at the essentials (75,000) and is flagged there. A second skip: max(0.84375, min(0.9375, 0.9375)) =
    // 0.9375 moves nothing, so it is flagged held back and the multiplier is left where it stood.
    const y2 = play(s, 2, 2_000_000, 75_000, 0.9)
    expect(80_000 + ruleDelta(y2.m, T)).toBe(75_000)
    expect(y2.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.skipWithheld)
    expect(s.m).toBe(0.9375)
    // Year 3, far ahead: x = 0.9375 × 2,000,000 ÷ 2,600,000 = 0.72 and the rate 60,000 ÷ 2,600,000 = 2.3% is under
    // 3.2%. The raise starts at 0.9375: × 1.1 = 1.03125, and the landing year spends 82,500.
    expect(play(s, 3, 2_600_000, 60_000).events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raise)
    expect(s.m).toBeCloseTo(1.03125, 12)
    // Year 4, on the path again (x = 1.03: quiet), a 4.17% price year (a factor of 0.96): the skip starts at 1.03125 and
    // lands above the share: max(0.99, min(1.03125, 0.9375)) = 0.99, so the year after spends 79,200.
    expect(play(s, 4, 2_000_000, 82_500, 0.96).events).toBe(RULE_EVENT.skip)
    expect(s.m).toBeCloseTo(0.99, 12)
    expect(80_000 + ruleDelta(s.m, T)).toBeCloseTo(79_200, 6)
  })

  it('a hold figure above the year’s spending: a cut changes nothing, a raise still adds, nothing is refused', () => {
    const T = terms(80_000, 0)
    expect(ruleDelta(0.9, T)).toBe(0)
    expect(ruleDelta(1.1, T)).toBeCloseTo(8_000, 6)
  })
})

describe('the give-back: a Guardrails cut is recorded only down to what income alone pays (R5t; the fourth rails’ council, 2026-12-11, Q4)', () => {
  /** $80,000 of living spending, `cuttable` of it cuttable, and a need of `net` before its hold at 0 (the spending less
   *  the year's income). A multiplier of 0.75 asks for (0.75 − 1) × 80,000 = −$20,000, an exact figure. */
  const at = (net: number, cuttable = 80_000): SpendingRuleYearTerms => ({ netUnclamped: net, living: 80_000, cuttable })

  it('by hand: the cut is recorded as deep as the year’s draw and no deeper; a year income covers at the plan records none', () => {
    // No income: the year draws 80,000 and the whole −20,000 lowers the draw.
    expect(ruleRecordedDelta(GUARDRAILS, 0.75, at(80_000))).toBe(-20_000)
    // Income of 60,000: the year draws 20,000, exactly the cut.
    expect(ruleRecordedDelta(GUARDRAILS, 0.75, at(20_000))).toBe(-20_000)
    // Income of 68,000: the year draws 12,000. The cut lowers the draw by 12,000 and no more, so 68,000 is spent.
    expect(ruleRecordedDelta(GUARDRAILS, 0.75, at(12_000))).toBe(-12_000)
    // Income of 80,000 (the plan exactly), and income of 90,000: the year draws nothing, so no cut is recorded.
    expect(Object.is(ruleRecordedDelta(GUARDRAILS, 0.75, at(0)), 0)).toBe(true)
    expect(Object.is(ruleRecordedDelta(GUARDRAILS, 0.75, at(-10_000)), 0)).toBe(true)
    // The cuttable dollars still bound the cut first: 5,000 cuttable, a draw of 3,000 → −3,000; a draw of 80,000 → −5,000.
    expect(ruleRecordedDelta(GUARDRAILS, 0.75, at(3_000, 5_000))).toBe(-3_000)
    expect(ruleRecordedDelta(GUARDRAILS, 0.75, at(80_000, 5_000))).toBe(-5_000)
  })

  it('a raise, a year at the plan, a year with no living spending and every Floor and Ceiling year read ruleDelta as it is', () => {
    for (const net of [80_000, 12_000, 0, -10_000]) {
      expect(ruleRecordedDelta(GUARDRAILS, 1.25, at(net))).toBe(20_000)
      expect(Object.is(ruleRecordedDelta(GUARDRAILS, 1, at(net)), 0)).toBe(true)
      expect(Object.is(ruleRecordedDelta(GUARDRAILS, 0.75, { netUnclamped: net, living: 0, cuttable: 0 }), 0)).toBe(true)
      // Floor and Ceiling takes no give-back (not ruled): −20,000 whatever the income.
      expect(ruleRecordedDelta(FLOOR_AND_CEILING, 0.75, at(net))).toBe(-20_000)
    }
  })

  it('G2 and the money, over a grid: no recorded cut is deeper than the year’s draw, and the year’s net is the same number either way', () => {
    let gaveBack = 0
    for (const m of [0, 0.5, 0.75, 0.9, 0.99, 1, 1.1, 1.5]) {
      for (const living of [0, 1, 60_000, 80_000.37]) {
        for (const share of [0, 0.0625, 0.5, 1]) {
          for (const net of [-50_000, -0.01, 0, 0.01, 3_000, 7_999.99, 8_000, 20_000, 80_000, 500_000]) {
            const t: SpendingRuleYearTerms = { netUnclamped: net, living, cuttable: living * share }
            const delta = ruleDelta(m, t)
            const recorded = ruleRecordedDelta(GUARDRAILS, m, t)
            const label = `m ${m}, L ${living}, X ${t.cuttable}, net ${net}`
            // The net the loop takes, with the recorded figure in the built one's place: the same number, to the bit.
            expect(Object.is(Math.max(0, net + recorded), Math.max(0, net + delta)), label).toBe(true)
            expect(recorded, label).toBeGreaterThanOrEqual(delta)
            if (delta < 0) {
              expect(recorded, label).toBeLessThanOrEqual(0)
              expect(recorded, label).toBeGreaterThanOrEqual(-Math.max(0, net)) // G2
              expect(Object.is(recorded, -0), label).toBe(false)
              if (recorded !== delta) gaveBack++
            } else expect(Object.is(recorded, delta), label).toBe(true)
          }
        }
      }
    }
    // The grid reaches the give-back (a cut deeper than the draw), so the lines above are not read on equal figures alone.
    expect(gaveBack).toBeGreaterThan(50)
  })

  it('the at-essentials flag reads the recorded spending; the multiplier is the same to the bit with the give-back or without it (no hold write)', () => {
    // $80,000 of living spending with $5,000 of extras (the share 0.9375). Year 1's cut (x = 2,000,000 ÷ 1,600,000 = 1.25)
    // lands in year 2 at max(0.9, min(1, 0.9375)) = 0.9375: the multiplier asks exactly the 5,000 cuttable.
    //  - With no income (a draw of 80,000) the year spends 75,000, the essentials: the flag is set.
    //  - With income of 77,000 (a draw of 3,000) the cut is recorded as −3,000: the year spends 77,000, above the
    //    essentials, so the flag is NOT set. The landing year's recorded spending fell in both (0 to −5,000, 0 to
    //    −3,000), so year 1 is a cut in both. Year 2 is far ahead (x = 0.9375 × 2,000,000 ÷ 2,600,000 = 0.72, its rate 0,
    //    under the level line): a raise, 0.9375 × 1.1, in both.
    const run = (year2Net: number) => {
      const s = newRuleState()
      const T = at(80_000, 5_000)
      const y2Terms = at(year2Net, 5_000)
      const common = { enteredDollars: 80_000, enteredCredits: 80_000 }
      year(s, GUARDRAILS, FACTS, { ...common, t: 0, opening: 2_000_000, ruleDollars: 80_000, terms: T, nextTerms: T })
      const y1 = year(s, GUARDRAILS, FACTS, { ...common, t: 1, opening: 1_600_000, ruleDollars: 80_000, terms: T, nextTerms: y2Terms })
      const y2 = year(s, GUARDRAILS, FACTS, { ...common, t: 2, opening: 2_600_000, ruleDollars: 0, terms: y2Terms, nextTerms: T })
      return { s, y1, y2, recorded: ruleRecordedDelta(GUARDRAILS, y2.m, y2Terms) }
    }
    const draws = run(80_000)
    const covered = run(3_000)
    expect(draws.y1.events).toBe(RULE_EVENT.cut)
    expect(covered.y1.events).toBe(RULE_EVENT.cut)
    expect(draws.y2.m).toBe(0.9375)
    expect(Object.is(covered.y2.m, draws.y2.m)).toBe(true)
    expect(draws.recorded).toBe(-5_000)
    expect(covered.recorded).toBe(-3_000)
    expect(draws.y2.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raise)
    expect(covered.y2.events).toBe(RULE_EVENT.raise)
    expect(draws.s.m).toBeCloseTo(0.9375 * 1.1, 15)
    expect(Object.is(covered.s.m, draws.s.m)).toBe(true)
    // Floor and Ceiling's flag is the multiplier's own, income or none (it takes no give-back).
    const fc = (net: number): number => {
      const s = newRuleState()
      const T = at(net, 5_000)
      year(s, FLOOR_AND_CEILING, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, terms: T })
      // Year 1 opens at 1,600,000 against a steady 2,000,000: 0.8, held at 0.85, which asks −12,000 against 5,000 cuttable.
      return year(s, FLOOR_AND_CEILING, FACTS, { t: 1, opening: 1_600_000, ruleDollars: 75_000, enteredDollars: 80_000, enteredCredits: 80_000, terms: T }).events
    }
    expect(fc(80_000)).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.atLowerBound)
    expect(fc(3_000)).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.atLowerBound)
  })
})

/** A future started at 2,000,000 that draws and credits 80,000 a year as entered, so its steady path stays at 2,000,000
 *  and x = m × 2,000,000 ÷ S; its starting rate is 4%, the level line 3.2%. The multiplier is then set by hand. */
function startedAt(m: number, rule: SpendingRule = GUARDRAILS, facts: RuleFutureFacts = FACTS): RuleState {
  const s = newRuleState()
  year(s, rule, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
  s.m = m
  return s
}
/** Settle year `t` of such a future at savings `opening`, on this year's and the landing year's terms; its events. */
function settleAt(
  s: RuleState,
  t: number,
  opening: number,
  thisYear: SpendingRuleYearTerms,
  landing: SpendingRuleYearTerms | undefined,
  over: Partial<RuleSettleYear> = {},
  rule: SpendingRule = GUARDRAILS,
  facts: RuleFutureFacts = FACTS,
): number {
  return year(s, rule, facts, { t, opening, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, terms: thisYear, nextTerms: landing, ...over }).events
}

describe('the final form’s witnesses, by hand (the fourth rails’ council, Q6; the builder’s nine, b9-82)', () => {
  // Witness 1 (`dip`, future 24) is a measurement, not a hand fixture. Witness 3 is the R5l describe's first test, and
  // witness 9 (the typed-rate pin) sits with the typed-rate tests above.

  it('2, a long held stretch: 30% behind fires nothing, 40% behind is due every year and held back, and the year before the window closes cuts to 0.729', () => {
    // The window: 36,000 of living spending with nothing cuttable (its share 1). The multiplier goes in at 0.81, the scale 1.
    const W = terms(36_000, 0)
    // 30% behind (S 1,400,000): x = 0.81 × 2,000,000 ÷ 1,400,000 = 1.157, under 1.2: no cut is due in any year. Each year
    // runs at the essentials (the plan's 36,000; nothing can be cut), and m stays 0.81.
    const quiet = startedAt(0.81)
    for (const t of [1, 2, 3]) expect(settleAt(quiet, t, 1_400_000, W, W)).toBe(RULE_EVENT.heldAtEssentials)
    expect(quiet.m).toBe(0.81)
    // 40% behind (S 1,200,000): x = 0.81 ÷ 0.6 = 1.35 every year. Both years draw (36,000 with nothing to cut), so the
    // gate takes the cut, and max(0.729, min(0.81, 1)) = 0.81 moves nothing: each year held back, no cut flag with no
    // dollar behind it, and the multiplier never runs down inside the window.
    const held = startedAt(0.81)
    for (const t of [1, 2, 3]) {
      expect(settleAt(held, t, 1_200_000, W, W)).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld)
      expect(held.m).toBe(0.81)
    }
    // The year before the window closes: the landing year is 80,000, all of it cuttable (its share 0). The same due cut
    // gives max(0.729, min(0.81, 0)) = 0.729, flagged a cut: the landing year falls from 0.81 to 0.729 of the plan.
    expect(settleAt(held, 4, 1_200_000, W, T80)).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cut)
    expect(held.m).toBe(0.81 * 0.9)
    expect(80_000 + ruleDelta(held.m, T80)).toBeCloseTo(58_320, 6)
  })

  it('4, a window that lowers the floor: a due cut at this year’s floor goes below it, into the landing year’s, flagged a cut', () => {
    // This year: 80,000 with 5,000 cuttable (share 0.9375), m at it. The landing year: 80,000 with 40,000 cuttable (share
    // 0.5). x = 0.9375 × 2,000,000 ÷ 1,500,000 = 1.25: a cut, max(0.84375, min(0.9375, 0.5)) = 0.84375.
    const s = startedAt(0.9375)
    const landing = terms(80_000, 40_000)
    expect(settleAt(s, 1, 1_500_000, terms(80_000, 5_000), landing)).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cut)
    expect(s.m).toBe(0.9375 * 0.9)
    // The landing year spends 0.84375 of its plan (67,500) where 0.9375 would have (75,000).
    expect(80_000 + ruleDelta(s.m, landing)).toBe(67_500)
    expect(80_000 + ruleDelta(0.9375, landing)).toBe(75_000)
  })

  it('5, a window that raises the floor: a due cut moves nothing, spending stands at the plan, and a raise inside it moves the multiplier and no dollar', () => {
    const outside = terms(80_000, 40_000) // share 0.5
    const window = terms(80_000, 0) // share 1
    // m 0.7. x = 0.7 × 2,000,000 ÷ 1,000,000 = 1.4: a cut is due into the window, and max(0.63, min(0.7, 1)) = 0.7.
    const s = startedAt(0.7)
    expect(settleAt(s, 1, 1_000_000, outside, window)).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(0.7)
    // Inside the window spending stands at the plan (nothing to cut) while m stays 0.7: flagged at the essentials. A
    // raise there (x = 0.7, the rate 60,000 ÷ 2,000,000 = 3%, under 3.2%): 0.7 × 1.1 = 0.77, and the landing year, still
    // the window, records 80,000 at 0.7 and at 0.77. The raise is flagged held back.
    expect(80_000 + ruleDelta(0.7, window)).toBe(80_000)
    expect(settleAt(s, 2, 2_000_000, window, window, { ruleDollars: 60_000 })).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raiseWithheld)
    expect(s.m).toBe(0.7 * 1.1)
    // When the floor returns to 0.5 the year spends 0.77 of its plan: 61,600.
    expect(80_000 + ruleDelta(s.m, outside)).toBeCloseTo(61_600, 6)
  })

  it('6, a landing year with no living spending: a due cut or skip leaves the multiplier as it was, a due raise multiplies it, and each is flagged held back', () => {
    // The landing year draws 20,000 (a loan, say) with no living spending, so the gate lets a cut or a skip through.
    const NONE: SpendingRuleYearTerms = { netUnclamped: 20_000, living: 0, cuttable: 0 }
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    // x = 1.25 and a skip of 0.5, both due: m is left as it was (KTD4's L = 0 precedent).
    const cut = startedAt(1, skipRule)
    expect(settleAt(cut, 1, 1_600_000, T80, NONE, { skipFactor: 0.5 }, skipRule)).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld)
    expect(cut.m).toBe(1)
    // x = 2,000,000 ÷ 2,600,000 = 0.77, the rate 2.3%: a raise. R5s does not stop it (the landing year still draws 20,000
    // at 1.1), so m is 1.1, and no recorded spending rises.
    const raise = startedAt(1)
    expect(settleAt(raise, 1, 2_600_000, T80, NONE, { ruleDollars: 60_000 })).toBe(RULE_EVENT.raiseWithheld)
    expect(raise.m).toBe(1.1)
    // In the year with no living spending itself, x reads no L: the test runs as in any year with entered dollars. x =
    // 1.25, landing in a year of 80,000: a cut.
    const watched = startedAt(1)
    expect(settleAt(watched, 1, 1_600_000, NONE, T80)).toBe(RULE_EVENT.cut)
    expect(watched.m).toBe(0.9)
  })

  it('7, a cut and a skip both due at and just above the floor: held back at it and under it, and the bound’s order does not matter', () => {
    // 80,000 with 5,000 cuttable both years (share 0.9375); the cut's factor 0.9, the skip's 0.97; S 1,400,000, so
    // x = m × 1.43, past 1.2 for every m here. Both years draw, and neither move alone brings the landing year's draw to
    // nothing, so R5n's gate takes both (as built), cut first.
    const T = terms(80_000, 5_000)
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const both = (m: number): { events: number; m: number } => {
      const s = startedAt(m, skipRule)
      const events = settleAt(s, 1, 1_400_000, T, T, { skipFactor: 0.97 }, skipRule)
      return { events, m: s.m }
    }
    // At the floor and under it: max(m × 0.9, min(m, 0.9375)) = m, then max(m × 0.97, min(m, 0.9375)) = m. Both held back.
    const atOrUnder = RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld
    expect(both(0.9375)).toEqual({ events: atOrUnder, m: 0.9375 })
    expect(both(0.9)).toEqual({ events: atOrUnder, m: 0.9 })
    // Just above it (0.95): the cut gives max(0.855, 0.9375) = 0.9375 and lowers the landing year from 76,000 to 75,000:
    // flagged. The skip then gives max(0.909375, 0.9375) = 0.9375 and moves nothing: held back.
    expect(both(0.95)).toEqual({ events: RULE_EVENT.cut | RULE_EVENT.skipWithheld, m: 0.9375 })
    // Every order of bounding lands on the same floor: the product bounded once, max(0.95 × 0.9 × 0.97 = 0.829, 0.9375);
    // the skip first, max(0.9215, 0.9375), then the cut, max(0.84375, 0.9375).
    expect(Math.max(0.95 * 0.9 * 0.97, Math.min(0.95, 0.9375))).toBe(0.9375)
    expect(Math.max(Math.max(0.95 * 0.97, Math.min(0.95, 0.9375)) * 0.9, 0.9375)).toBe(0.9375)
  })

  it('8, a first death in a held year: the reset, no cut and no raise, m 0.7 carries into the scale, and the next year reads x = 1 on the survivor’s path', () => {
    const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 2 }
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const T = terms(80_000, 5_000) // share 0.9375; m 0.7 sits under it
    const s = startedAt(0.7, skipRule, facts)
    settleAt(s, 1, 2_000_000, T, T, {}, skipRule, facts) // x = 0.7, the rate 4%: over the level line, so no raise
    // Year 2, the death, far behind the path: in any other year x = 0.7 × 2,000,000 ÷ 1,000,000 = 1.4 would make a cut
    // due. A skip due that year is decided as built: the gate takes it, and max(0.679, min(0.7, 0.9375)) = 0.7 moves
    // nothing, so it is held back.
    expect(settleAt(s, 2, 1_000_000, T, T, { skipFactor: 0.97, ruleDollars: 50_000 }, skipRule, facts)).toBe(
      RULE_EVENT.reset | RULE_EVENT.heldAtEssentials | RULE_EVENT.skipWithheld,
    )
    expect(s.m).toBe(0.7)
    expect(s.centreScale).toBe(0.7)
    expect(s.startingRate).toBe(0.05) // 50,000 ÷ 1,000,000
    // The steady path restarts at 1,000,000 and steps (1,000,000 − 80,000) × 1 + 80,000 = 1,000,000.
    expect(s.steadySavings).toBe(1_000_000)
    // Year 3 on it: x = 0.7 × 1,000,000 ÷ 1,000,000 ÷ 0.7 = 1, whatever the floor. Nothing is due; the year still runs at
    // the essentials.
    expect(settleAt(s, 3, 1_000_000, T, T, {}, skipRule, facts)).toBe(RULE_EVENT.heldAtEssentials)
    expect(s.testX).toBeCloseTo(1, 12)
    expect(s.m).toBe(0.7)
  })
})

describe('the at-essentials flag (Guardrails: a cut asked, at or under the year’s share, and the give-back not above the cuttable dollars)', () => {
  /** A quiet year: savings on the steady path (x = m, between 0.8 and 1.2 for every m here) and a rate of 4%, over the
   *  level line, so no move is due and the year's events are the flag alone; the multiplier is left as it was. */
  const flag = (m: number, thisYear: SpendingRuleYearTerms): boolean => {
    const s = startedAt(m)
    const events = settleAt(s, 1, 2_000_000, thisYear, T80)
    expect(events & ~RULE_EVENT.heldAtEssentials, `m ${m}`).toBe(0)
    expect(s.m, `m ${m}`).toBe(m)
    return has(events, RULE_EVENT.heldAtEssentials)
  }

  it('nothing cuttable: not at the plan itself (m 1), and at the essentials under it (m 0.9)', () => {
    expect(flag(1, terms(80_000, 0))).toBe(false)
    expect(flag(0.9, terms(80_000, 0))).toBe(true)
  })

  it('a year with no living spending is never at the essentials', () => {
    expect(flag(0.9, { netUnclamped: 20_000, living: 0, cuttable: 0 })).toBe(false)
  })

  it('the share (80,000 with 5,000 cuttable: 0.9375): just above it not flagged, at it and under it flagged', () => {
    expect(flag(0.95, terms(80_000, 5_000))).toBe(false)
    expect(flag(0.9375, terms(80_000, 5_000))).toBe(true)
    expect(flag(0.9, terms(80_000, 5_000))).toBe(true)
  })

  it('the give-back: a draw under the cuttable dollars records the cut above them (not flagged); a draw of exactly them does not', () => {
    // m 0.9 asks −8,000 against 5,000 cuttable. A draw of 4,999 records max(−5,000, −4,999) = −4,999: spending 75,001,
    // above the essentials. A draw of 5,000 records −5,000: the essentials.
    expect(flag(0.9, { netUnclamped: 4_999, living: 80_000, cuttable: 5_000 })).toBe(false)
    expect(flag(0.9, { netUnclamped: 5_000, living: 80_000, cuttable: 5_000 })).toBe(true)
    // A year income covers with nothing cuttable records no cut either way: the plan is the essentials, flagged under 1.
    expect(flag(0.9, { netUnclamped: -10_000, living: 80_000, cuttable: 0 })).toBe(true)
  })

  it('Floor and Ceiling keeps its strict test: a multiplier exactly at the share is not flagged', () => {
    // 1,875,000 ÷ 2,000,000 = 0.9375, between its bounds: (0.9375 − 1) × 80,000 = −5,000 is not under −5,000.
    const T = terms(80_000, 5_000)
    const s = newRuleState()
    year(s, FLOOR_AND_CEILING, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, terms: T })
    const y1 = year(s, FLOOR_AND_CEILING, FACTS, { t: 1, opening: 1_875_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, terms: T })
    expect(y1).toEqual({ m: 0.9375, events: 0 })
  })
})

describe('Guardrails compares money at the cent (the final form’s review, b9-83)', () => {
  // $60,000 of living spending, $24,000 of it cuttable, and income that covers all but $6,000 of it. After one 10% cut
  // the year draws 6,000 − 6,000 = $0 on paper. In floats the cut's dollars are a product, and they come up short.
  const SIX: SpendingRuleYearTerms = { netUnclamped: 6_000, living: 60_000, cuttable: 24_000 }

  it('the float step itself: a 10% cut of $60,000 is not −$6,000 to the bit, and the covered test does not read that', () => {
    expect((0.9 - 1) * 60_000).not.toBe(-6_000)
    expect(SIX.netUnclamped + ruleDelta(0.9, SIX)).toBeGreaterThan(0) // a ten-trillionth of a cent of "draw"
    expect(ruleYearCovered(SIX, 0.9)).toBe(true)
    // A year that draws one cent is not covered; one that draws under half a cent is.
    expect(ruleYearCovered({ ...SIX, netUnclamped: 6_000.01 }, 0.9)).toBe(false)
    expect(ruleYearCovered({ ...SIX, netUnclamped: 6_000.004 }, 0.9)).toBe(true)
  })

  it('a second cut that would lower no draw is held back: the multiplier stays 0.9 (as first built it went to 0.81, flagged a cut)', () => {
    // Savings at half the steady path: x = 0.9 × 2,000,000 ÷ 1,000,000 = 1.8, so a cut is due. The watched year draws
    // nothing at 0.9, so R5n's gate holds the cut back.
    const s = startedAt(0.9)
    expect(settleAt(s, 1, 1_000_000, SIX, SIX)).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(0.9)
  })

  it('one cent of draw is a draw: the cut is taken, bounded by nothing here, and flagged a cut for the cent it lowers', () => {
    // Both years draw a cent at 0.9 (6,000.01 − 6,000). The cut takes m to 0.81 (the landing share is 0.6). The landing
    // year's recorded cut goes from −6,000.00 to −6,000.01, the whole of its draw (the give-back): one cent lower.
    const CENT: SpendingRuleYearTerms = { ...SIX, netUnclamped: 6_000.01 }
    const s = startedAt(0.9)
    expect(settleAt(s, 1, 1_000_000, CENT, CENT)).toBe(RULE_EVENT.cut)
    expect(s.m).toBe(0.9 * 0.9)
  })

  it('the gate and the label read one line: a cut let through on six tenths of a cent of draw is flagged a cut, never taken with no flag', () => {
    // The landing year needs 100.0149 before the hold at 0, and the multiplier asks −100.0091 of its 60,000: it draws
    // $0.0058, which is a cent on the snap, so the gate lets the cut through (the watched year draws 30,000). The cut
    // takes m to nine tenths of itself, and the landing year's record goes from −100.0091 to −100.0149, the whole of its
    // draw. Each record snaps to −10,001 cents, so comparing the two snapped sides would call the cut held back while
    // the multiplier fell 10%; the difference, −$0.0058, snaps to a cent: a cut.
    const landing: SpendingRuleYearTerms = { netUnclamped: 100.0149, living: 60_000, cuttable: 24_000 }
    const watched: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 60_000, cuttable: 24_000 }
    const m = 1 - 100.0091 / 60_000
    expect(ruleYearCovered(landing, m)).toBe(false)
    const s = startedAt(m)
    // x = m × 2,000,000 ÷ 1,300,000 = 1.54, past 1.2.
    expect(settleAt(s, 1, 1_300_000, watched, landing)).toBe(RULE_EVENT.cut)
    expect(s.m).toBe(m * 0.9)
  })

  it('the at-essentials flag reads dollars, so a multiplier a float step or two above a year’s share is still at the essentials', () => {
    // 80,000 with 20,000 cuttable: the share is 0.75. Two float steps above it asks −19,999.99999999998.
    const T = terms(80_000, 20_000)
    const above = 0.7500000000000002
    expect(above).toBeGreaterThan(0.75)
    const s = startedAt(above)
    expect(settleAt(s, 1, 2_000_000, T, T80)).toBe(RULE_EVENT.heldAtEssentials)
    // And a multiplier a float step under 1 has asked for no cent: never "at the essentials" with nothing cuttable.
    const q = startedAt(0.9999999999999999)
    expect(settleAt(q, 1, 2_000_000, terms(80_000, 0), T80)).toBe(0)
  })
})

describe('build checks B6, B7 and LB over a grid (the fourth rails’ council, Q6)', () => {
  const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
  const MS = [0.5, 0.7, 0.9, 0.9375, 0.95, 1, 1.1]
  /** Landing years of 80,000 with all, half, 5,000 and none of it cuttable: shares 0, 0.5, 0.9375 and 1. */
  const LANDINGS = [terms(80_000, 80_000), terms(80_000, 40_000), terms(80_000, 5_000), terms(80_000, 0)]
  const step = (m: number, f: number, share: number): number => Math.max(m * f, Math.min(m, share))

  it('B7 and LB on a due cut and a due skip: from at or above the landing share m never ends under it; from under it m does not move; each move is flagged by whether the landing year’s recorded spending fell', () => {
    const counts = { fell: 0, held: 0 }
    for (const m of MS) {
      for (const landing of LANDINGS) {
        for (const skipFactor of [undefined, 0.5, 0.97]) {
          const label = `m ${m}, X ${landing.cuttable}, skip ${skipFactor}`
          // Savings at a quarter of the steady path (x = 4m, past 1.2): a cut is due. The watched year (80,000, all
          // cuttable) and the landing year both draw at every m here, and no single move brings the landing year's draw
          // to nothing, so the gate takes each due move, cut first.
          const s = startedAt(m, skipRule)
          const events = settleAt(s, 1, 500_000, T80, landing, { skipFactor }, skipRule)
          const share = 1 - landing.cuttable / landing.living
          // Step 4 by hand, the cut then the skip.
          const afterCut = step(m, 0.9, share)
          const want = skipFactor === undefined ? afterCut : step(afterCut, skipFactor, share)
          expect(s.m, label).toBe(want)
          // B7.
          if (m >= share) expect(s.m, label).toBeGreaterThanOrEqual(share)
          else expect(s.m, label).toBe(m)
          // Each due move carries exactly one of its two flags; no raise bit.
          expect(has(events, RULE_EVENT.cut) !== has(events, RULE_EVENT.cutWithheld), label).toBe(true)
          expect(has(events, RULE_EVENT.skip) || has(events, RULE_EVENT.skipWithheld), label).toBe(skipFactor !== undefined)
          expect(has(events, RULE_EVENT.skip) && has(events, RULE_EVENT.skipWithheld), label).toBe(false)
          expect(has(events, RULE_EVENT.raise | RULE_EVENT.raiseWithheld), label).toBe(false)
          // LB: the cut flag says the cut's own step lowered the landing year's recorded spending; the skip's, its step.
          const rec = (x: number): number => ruleRecordedDelta(skipRule, x, landing)
          expect(has(events, RULE_EVENT.cut), label).toBe(rec(afterCut) < rec(m))
          if (skipFactor !== undefined) expect(has(events, RULE_EVENT.skip), label).toBe(rec(want) < rec(afterCut))
          if (has(events, RULE_EVENT.cut | RULE_EVENT.skip)) counts.fell++
          else counts.held++
        }
      }
    }
    // Both sides are on the grid: 1 into a share of 0 falls; 0.9 into a share of 0.9375 cannot.
    expect(counts.fell).toBeGreaterThan(0)
    expect(counts.held).toBeGreaterThan(0)
  })

  it('B6: a settle with no move due leaves the multiplier to the bit, and so does a first death', () => {
    const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 1 }
    for (const m of MS) {
      for (const thisYear of [T80, ...LANDINGS, { netUnclamped: -10_000, living: 80_000, cuttable: 5_000 }]) {
        for (const landing of [T80, ...LANDINGS]) {
          const label = `m ${m}, X ${thisYear.cuttable}, landing X ${landing.cuttable}`
          // A quiet year: savings at m × 2,000,000, so x = m × 2,000,000 ÷ (m × 2,000,000) = 1, between both lines.
          const q = startedAt(m)
          const quiet = settleAt(q, 1, m * 2_000_000, thisYear, landing)
          expect(Object.is(q.m, m), label).toBe(true)
          expect(quiet & ~RULE_EVENT.heldAtEssentials, label).toBe(0)
          // A first death far behind the path (x would be 4m): the reset alone, whatever is held, and m carries.
          const d = startedAt(m, GUARDRAILS, facts)
          const death = settleAt(d, 1, 500_000, thisYear, landing, {}, GUARDRAILS, facts)
          expect(Object.is(d.m, m), label).toBe(true)
          expect(death & ~(RULE_EVENT.reset | RULE_EVENT.heldAtEssentials), label).toBe(0)
          expect(has(death, RULE_EVENT.reset), label).toBe(true)
        }
      }
    }
  })
})

describe('the skip’s factor (R1; the frame is the caller’s, KTD5)', () => {
  const skipOn = { ...GUARDRAILS, skipInflationAfterLoss: true }
  it('fires at or below the line a nominal zero comes to, never above it, and only with the box checked', () => {
    // A 3% price rate: the factor is 1 ÷ 1.03.
    expect(ruleSkipFactor(skipOn, -0.03, -0.03, 0.03)).toBe(1 / 1.03)
    expect(ruleSkipFactor(skipOn, -0.2, -0.03, 0.03)).toBe(1 / 1.03)
    expect(ruleSkipFactor(skipOn, -0.0299, -0.03, 0.03)).toBeUndefined()
    expect(ruleSkipFactor(GUARDRAILS, -0.2, -0.03, 0.03)).toBeUndefined()
    expect(ruleSkipFactor(FLOOR_AND_CEILING, -0.2, -0.03, 0.03)).toBeUndefined()
    expect(ruleSkipFactor(skipOn, undefined, -0.03, 0.03)).toBeUndefined() // no balance, no return, no skip
  })

  it('the size and the frame in dollars: a nominal zero at 3% makes the next $80,000 into $77,669.90; the trigger reads the market’s figure and the size the price index’s ($78,125.00 at 2.4%)', () => {
    // A year whose return before inflation is exactly zero, with the market's inflation at 3%, is a real return of
    // 1 ÷ 1.03 − 1 = −2.9126%: that is the line (R5i).
    const zero = 1 / 1.03 - 1
    const settleWith = (factor: number | undefined): RuleState => {
      const s = newRuleState()
      year(s, skipOn, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
      year(s, skipOn, FACTS, { t: 1, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000, skipFactor: factor })
      return s
    }
    // Both figures 3%: the skip takes out one year's 3%. 80,000 ÷ 1.03 = 77,669.9029…
    const same = settleWith(ruleSkipFactor(skipOn, zero, zero, 0.03))
    expect(80_000 + ruleDelta(same.m, T80)).toBeCloseTo(77_669.9, 2)
    // A hair above zero: no skip, and next year spends the plan.
    const above = ruleSkipFactor(skipOn, zero + 1e-9, zero, 0.03)
    expect(above).toBeUndefined()
    expect(80_000 + ruleDelta(settleWith(above).m, T80)).toBe(80_000)
    // The market's figure 3%, the price index's 2.4%: the same year still trips the line the 3% sets, and the size
    // is the index's. 80,000 ÷ 1.024 = 78,125 exactly.
    const split = settleWith(ruleSkipFactor(skipOn, zero, zero, 0.024))
    expect(80_000 + ruleDelta(split.m, T80)).toBeCloseTo(78_125, 6)
    // And the trigger never reads the index: a return between the two figures' lines (−2.5%: under a 2.4% line of
    // −2.34%, over the 3% line of −2.91%) does not skip.
    expect(ruleSkipFactor(skipOn, -0.025, zero, 0.024)).toBeUndefined()
  })
})

describe('the reading, reduced to the four facts (R13, R14; KTD7)', () => {
  /** Five futures over forty years; the first person is 60 in year 0, so 80, 85 and 90 fall in years 20, 25, 30. */
  const H = 40
  const byYear = (fill: number, over: Record<number, number> = {}): number[] => {
    const xs = new Array<number>(H).fill(fill)
    for (const [k, v] of Object.entries(over)) xs[Number(k)] = v
    return xs
  }
  /** A base whose counted years all met one limit at one figure, against one plan figure (pass 3c's run-level figures). */
  const metAt = (kind: 'lower' | 'essentials', limit: number, plan: number): RuleLimitBase => ({
    kind,
    limitLow: limit,
    limitHigh: limit,
    planLow: plan,
    planHigh: plan,
    lower: kind === 'lower' ? { low: limit, high: limit } : undefined,
    essentials: kind === 'essentials' ? { low: limit, high: limit } : undefined,
  })
  const G_MET = { couple: metAt('essentials', 49_600, 80_000), alone: metAt('essentials', 37_200, 60_000), lowerRatio: undefined }
  const read = (over: Partial<SpendingRuleRead> = {}): SpendingRuleRead => ({
    style: 'guardrails',
    survivalFraction: 0.6,
    //               0                1   2               3   4
    depletionYears: [NEVER_DEPLETED, 28, NEVER_DEPLETED, 33, NEVER_DEPLETED],
    lowestRatio: [1, 0.62, 0.9, 0.81, RULE_NO_VALUE],
    lowestRatioYear: [RULE_NO_VALUE, 27, 12, 30, RULE_NO_VALUE],
    lowestRuleLiving: [RULE_NO_VALUE, 49_600, CUT_ONCE, 64_800, RULE_NO_VALUE],
    lowestPlanLiving: [RULE_NO_VALUE, 80_000, 80_000, 80_000, RULE_NO_VALUE],
    // Future 1's lowest year stood at its essentials ($49,600 of $80,000) with one of them on their own.
    lowestAtLimit: [RULE_LIMIT.none, RULE_LIMIT.essentials, RULE_LIMIT.none, RULE_LIMIT.none, RULE_NO_VALUE],
    lowestAlone: [0, 1, 0, 0, RULE_NO_VALUE],
    // Pass 3: future 1's lowest year stood at its essentials, and so did one of future 3's years though its lowest (0.81)
    // stood on no limit (a couple's year cut deeper, then a one-person year at the one-person essentials).
    yearOnLimit: [0, 1, 0, 1, 0],
    // Measured ruling 4: how many funded years each stood on a limit (above 0 exactly where the flag is 1).
    yearsOnLimit: [0, 3, 0, 2, 0],
    // B-H5 (fix round 2): a funded year under the plan at the cent: futures 1, 2 and 3 (future 0 never went under its
    // plan; the rule never started in future 4).
    yearBelowPlan: [0, 1, 1, 1, 0],
    // Futures 1 and 3 run out in years 28 and 33, at 88 and 93: past the cut's age, 80.
    ranOutPastCutAge: [0, 1, 0, 1, 0],
    cuts: [0, 4, 1, 2, 0],
    cutsStoppedWhole: [0, 1, 0, 0, 0],
    raises: [2, 0, 0, 1, 0],
    skips: [3, 6, 4, 5, 0],
    yearsAtEssentials: [0, 3, 0, 0, 0],
    yearsAtLowerBound: [0, 0, 0, 0, 0],
    yearsAtUpperBound: [0, 0, 0, 0, 0],
    yearsAbovePlan: [5, 0, 0, 2, 0],
    cutsAfterDeath: [0, 1, 1, 0, 0],
    // All five have someone living through year 25; three by year 30 (age 90).
    medianRatioByYear: byYear(0.95, { 20: 0.9, 25: 0.86, 30: 0.8 }),
    livingCountByYear: byYear(5, { 30: 3, 35: 2 }),
    // Future 1 ran out in year 28 and is among the three living at 90 (year 30); future 3 runs out after it, in 33.
    ranOutByYear: byYear(0, { 28: 1, 29: 1, 30: 1 }),
    survivorMedianRatioByYear: byYear(RULE_NO_VALUE, { 25: 0.7, 30: 0.75 }),
    survivorCountByYear: byYear(0, { 25: 2, 30: 3 }),
    // U11 round 2, item P1: future 1 (one of them on their own in its lowest year, run out in 28) is among the three in a
    // survivor year at 90 (year 30); nobody had run out at 85 (year 25).
    survivorRanOutByYear: byYear(0, { 30: 1 }),
    // The plan: $80,000 of living spending together, $60,000 for one; Guardrails has no lower limit.
    survivorPlanLivingByYear: byYear(60_000),
    survivorLowerLimitByYear: byYear(RULE_NO_VALUE),
    couplePlanLivingByYear: byYear(80_000),
    coupleEssentialsByYear: byYear(49_600),
    survivorEssentialsByYear: byYear(37_200),
    // What the counted years met (futures 1 and 3): the essentials in each base, at the plan's one figure.
    limitsMet: G_MET,
    ...over,
  })
  /** As entered, futures 1 and 4 run out; future 3 lasts (it is lost under the rule). */
  const ENTERED = [NEVER_DEPLETED, 31, NEVER_DEPLETED, NEVER_DEPLETED, 20]
  /** The pick as a funded level (the run-out population council's other branches throw here: a test that reads a level
   *  names a reading whose pick has one). */
  const lvl = (f: SpendingRuleFacts): RuleDeepestLevel => {
    const d = f.deepest
    if (d === undefined || d.ranOut === true) throw new Error('[test] the 1-in-10 pick is not a funded level')
    return d
  }

  it('the drift is read at the latest of 80, 85 and 90 with at least half the futures living', () => {
    // At 90 (year 30) 3 of 5 have someone living: more than half, so 90 it is, at the year's median.
    expect(reduceRuleFacts(read(), [60], ENTERED).drift).toEqual({ person: 0, age: 90, year: 30, ratio: 0.8, living: 3, ranOutBy: 1 })
    // With 2 of 5 at 90 it falls back to 85 (year 25), where all 5 are living.
    const thin = read({ livingCountByYear: byYear(5, { 30: 2 }) })
    expect(reduceRuleFacts(thin, [60], ENTERED).drift).toEqual({ person: 0, age: 85, year: 25, ratio: 0.86, living: 5, ranOutBy: 0 })
    // A first person already past 90 has no such year.
    expect(reduceRuleFacts(read(), [95], ENTERED).drift).toBeUndefined()
  })

  it('the after-run-out review: facts 1 and 4 read the YOUNGER person’s 90, 85 or 80, whichever place they hold in the plan, and say whose it is; alike in age, the first person’s; a household of one its own', () => {
    // At 40 the younger is 80, 85 and 90 in years 40, 45 and 50, past these forty years; at 57 in years 23, 28 and 33.
    // Year 33 holds 3 of the 5 futures living at 60%, 2 of them run out by then; in a survivor year, all 3 at 55%, 2 out.
    const r = read({
      style: 'floor-and-ceiling',
      cuts: [0, 0, 0, 0, 0],
      cutsAfterDeath: [0, 0, 0, 0, 0],
      livingCountByYear: byYear(5, { 30: 4, 33: 3 }),
      medianRatioByYear: byYear(0.95, { 30: 0.8, 33: 0.6 }),
      ranOutByYear: byYear(0, { 28: 1, 29: 1, 30: 1, 31: 1, 32: 1, 33: 2 }),
      survivorCountByYear: byYear(0, { 30: 3, 33: 3 }),
      survivorMedianRatioByYear: byYear(RULE_NO_VALUE, { 30: 0.75, 33: 0.55 }),
      survivorRanOutByYear: byYear(0, { 30: 1, 33: 2 }),
    })
    const at33 = { age: 90, year: 33, ratio: 0.6, living: 3, ranOutBy: 2 }
    const at30 = { age: 90, year: 30, ratio: 0.8, living: 4, ranOutBy: 1 }
    const facts = (ages: readonly number[]) => reduceRuleFacts(r, ages, ENTERED)
    expect(facts([60, 57]).drift, 'the second person is the younger').toEqual({ person: 1, ...at33 })
    expect(facts([57, 60]).drift, 'the first person is the younger').toEqual({ person: 0, ...at33 })
    expect(facts([60, 60]).drift, 'alike').toEqual({ person: 0, ...at30 })
    expect(facts([60]).drift, 'a household of one').toEqual({ person: 0, ...at30 })
    expect(facts([60, 66]).drift, 'an older second person moves nothing').toEqual({ person: 0, ...at30 })
    // Fact 4 reads fact 1's own year.
    expect(facts([60, 57]).survivorDrift).toEqual({ ratio: 0.55, futures: 3, ranOutBy: 2, limit: undefined })
    expect(facts([60, 60]).survivorDrift).toEqual({ ratio: 0.75, futures: 3, ranOutBy: 1, limit: undefined })
    // The younger's ages past the window: no figure, never the older one's in its place.
    expect(facts([60, 40]).drift).toBeUndefined()
    // Nothing else in the facts reads an age.
    const rest = (ages: readonly number[]) => (({ drift: _d, survivorDrift: _s, ...others }) => others)(facts(ages))
    expect(rest([60, 57])).toEqual(rest([60, 60]))
    expect(() => facts([])).toThrow(/no person’s age/)
  })

  it('facts 1 and 4 never read a year earlier than the older person’s own: where the younger’s 90 holds under half the futures and the older one’s holds them, the older one’s 90 is read; in one year, the younger’s', () => {
    // Beside a person of 60 (90 in year 30), one of 57 is 90 in year 33 and 85 in year 28; one of 55 is 90 in year 35 and
    // 85 in year 30. Two of the five futures are living in years 33 and 35, four in year 30, all five in year 28.
    const r = read({
      style: 'floor-and-ceiling',
      cuts: [0, 0, 0, 0, 0],
      cutsAfterDeath: [0, 0, 0, 0, 0],
      livingCountByYear: byYear(5, { 30: 4, 33: 2, 35: 2 }),
      medianRatioByYear: byYear(0.95, { 30: 0.8, 33: 0.6, 35: 0.5 }),
      ranOutByYear: byYear(0, { 30: 1, 31: 1, 32: 1, 33: 1, 34: 1, 35: 1 }),
      survivorCountByYear: byYear(0, { 28: 2, 30: 3, 33: 2 }),
      survivorMedianRatioByYear: byYear(RULE_NO_VALUE, { 28: 0.9, 30: 0.75, 33: 0.55 }),
      survivorRanOutByYear: byYear(0, { 30: 1, 33: 1 }),
    })
    const facts = (ages: readonly number[]) => reduceRuleFacts(r, ages, ENTERED)
    const at30 = { year: 30, ratio: 0.8, living: 4, ranOutBy: 1 }
    expect(facts([60, 57]).drift, 'the older person listed first').toEqual({ person: 0, age: 90, ...at30 })
    expect(facts([57, 60]).drift, 'the older person listed second').toEqual({ person: 1, age: 90, ...at30 })
    expect(facts([60, 57]).survivorDrift, 'fact 4 in the same year').toEqual({ ratio: 0.75, futures: 3, ranOutBy: 1, limit: undefined })
    // The younger's 85 and the older one's 90 fall in one year: the younger's.
    expect(facts([60, 55]).drift, 'a tie').toEqual({ person: 1, age: 85, ...at30 })
  })

  it('U11 round 1, item E1: the drift carries how many of the futures its median is over had run out by its year, read at the drift’s own year', () => {
    // Read off the fixture's rows: at 90 (year 30) three futures are living; future 1 ran out in year 28 (at or before
    // 30), future 3 in year 33 (after it). So one of the three sits in the median at what its year paid.
    expect(reduceRuleFacts(read(), [60], ENTERED).drift?.ranOutBy).toBe(1)
    // Both counted by 90: the count is the drift year's, never the run's total run-outs (2) nor a later year's.
    const both = reduceRuleFacts(read({ ranOutByYear: byYear(0, { 28: 1, 29: 1, 30: 2, 33: 2 }) }), [60], ENTERED)
    expect([both.drift?.ranOutBy, both.runOuts]).toEqual([2, 2])
    // Fallen back to 85 (year 25): nobody had run out yet, whatever 90 holds.
    expect(reduceRuleFacts(read({ livingCountByYear: byYear(5, { 30: 2 }) }), [60], ENTERED).drift?.ranOutBy).toBe(0)
    // More run-out futures than living ones in the drift's year is a defect, never a silent count.
    expect(() => reduceRuleFacts(read({ ranOutByYear: byYear(0, { 30: 4 }) }), [60], ENTERED)).toThrow(/does not fit its 3 living/)
  })

  it('Guardrails: futures cut outside the after-death window, and futures cut inside it, counted apart', () => {
    const facts = reduceRuleFacts(read(), [60], ENTERED)
    // Future 1: 4 cuts, 1 after the death → 3 outside. Future 2: 1 cut, 1 after → 0 outside. Future 3: 2, 0 → 2.
    expect(facts.cutFutures).toBe(2)
    expect(facts.afterDeathCutFutures).toBe(2)
    expect(facts.survivorDrift).toBeUndefined()
  })

  it('pass 4, R9’s one-person floor: the essentials for one person, lowest and highest over every year that hands one person’s terms; absent where no year does (a household of one), never Infinity', () => {
    expect(reduceRuleFacts(read(), [60], ENTERED).survivorEssentials).toEqual({ low: 37_200, high: 37_200 })
    // Years with no one-person terms are skipped; a floor that moves reads its two ends.
    const moving = read({ survivorEssentialsByYear: byYear(37_200, { 0: RULE_NO_VALUE, 1: RULE_NO_VALUE, 20: 31_000 }) })
    expect(reduceRuleFacts(moving, [60], ENTERED).survivorEssentials).toEqual({ low: 31_000, high: 37_200 })
    // A household of one (every year no value): the key is absent, so nothing on the wire holds Infinity or NaN.
    const single = reduceRuleFacts(read({ survivorEssentialsByYear: byYear(RULE_NO_VALUE) }), [60], ENTERED)
    expect('survivorEssentials' in single).toBe(false)
    expect(JSON.stringify(single)).not.toMatch(/Infinity|NaN|null/)
  })

  it('pass 5, R9’s couple floor: the essentials with everyone living (a household of one’s sit here), read the same way; absent where no year holds a value', () => {
    expect(reduceRuleFacts(read(), [60], ENTERED).coupleEssentials).toEqual({ low: 49_600, high: 49_600 })
    // A household of one: its floor is in the couple's array, and only the one-person base is absent.
    const single = reduceRuleFacts(read({ survivorEssentialsByYear: byYear(RULE_NO_VALUE) }), [60], ENTERED)
    expect(single.coupleEssentials).toEqual({ low: 49_600, high: 49_600 })
    // A floor that moves reads its two ends; years with no terms are skipped.
    const moving = read({ coupleEssentialsByYear: byYear(49_600, { 0: RULE_NO_VALUE, 12: 40_000 }) })
    expect(reduceRuleFacts(moving, [60], ENTERED).coupleEssentials).toEqual({ low: 40_000, high: 49_600 })
    const none = reduceRuleFacts(read({ coupleEssentialsByYear: byYear(RULE_NO_VALUE) }), [60], ENTERED)
    expect('coupleEssentials' in none).toBe(false)
    expect(JSON.stringify(none)).not.toMatch(/Infinity|NaN|null/)
  })

  it('pass 3, the pair caption’s Guardrails count (the review’s blocker 3): every future with a cut, once, the after-death window included', () => {
    // cuts [0, 4, 1, 2, 0]: futures 1, 2 and 3 have a cut. Future 2's only cut lands after the death, so `cutFutures`
    // (fact 2's words, outside that window) leaves it out and this count keeps it: 3 against 2.
    const facts = reduceRuleFacts(read(), [60], ENTERED)
    expect(facts.anyCutFutures).toBe(3)
    expect(facts.cutFutures).toBe(2)
    expect(reduceRuleFacts(read({ style: 'floor-and-ceiling' }), [60], ENTERED).anyCutFutures, 'Guardrails only').toBeUndefined()
  })

  it('pass 3, the pinned count (the review’s blocker 1): futures with ANY year on a limit, never only those whose lowest year is', () => {
    // `yearOnLimit` [0, 1, 0, 1, 0]: futures 1 and 3. Only future 1's LOWEST year is on a limit (`lowestAtLimit`), so a
    // count by lowest year would read 1; the sentence names every future with a year cut to a limit: 2.
    const r = read()
    expect(r.lowestAtLimit.filter((c) => c === RULE_LIMIT.lower || c === RULE_LIMIT.essentials)).toHaveLength(1)
    expect(reduceRuleFacts(r, [60], ENTERED).yearOnLimitFutures).toBe(2)
    // Both rules, and it never reads the bound events (`yearsAtEssentials`, `yearsAtLowerBound`): future 3 alone has a year
    // on a limit (its lowest, 0.81, on none; a future with no year below the plan can have none, the review's T10).
    const fc = read({ style: 'floor-and-ceiling', yearOnLimit: [0, 0, 0, 1, 0], yearsOnLimit: [0, 0, 0, 2, 0], yearsAtLowerBound: [0, 3, 3, 0, 0], yearsAtEssentials: [0, 0, 2, 0, 0] })
    expect(reduceRuleFacts(fc, [60], ENTERED).yearOnLimitFutures).toBe(1)
  })

  it('the 1-in-10 deepest year ranks every future, the ones the rule never moved included, and gives both dollar figures', () => {
    // The run-out population council (2026-12-13): futures 1 and 3 run out (years 28 and 33), so they rank below every
    // funded level, and the nearest rank of five is the first of them: the pick ran out, so there is no level, only the
    // funded years' limit figures for the pinned form (a funded year met a limit here).
    expect(reduceRuleFacts(read(), [60], ENTERED).deepest).toEqual({ ranOut: true, limit: G_MET })
    // The same five with every future funded: the tenth percentile, nearest rank, is the lowest one: future 1 at 0.62,
    // $49,600 against $80,000. That year stood at its essentials (the reading's flag), so the caption council's facts ride
    // with it: one future at or below 0.62 (itself, with a funded year under the plan: `yearBelowPlan` 1), no one-person
    // flag on a limit, and what the counted years met in each base (pass 3c, the reading's run-level figures): Guardrails'
    // essentials, $49,600 of $80,000 together and $37,200 of $60,000 for one; no lower limit.
    const funded = read({ depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED] })
    expect(reduceRuleFacts(funded, [60], ENTERED).deepest).toEqual({
      ratio: 0.62,
      year: 27,
      ruleLiving: 49_600,
      planLiving: 80_000,
      futuresAtOrBelow: 1,
      futuresAtOrBelowBelowPlan: 1,
      atLimit: 'essentials',
      alone: undefined,
      limit: {
        couple: { kind: 'essentials', limitLow: 49_600, limitHigh: 49_600, planLow: 80_000, planHigh: 80_000, lower: undefined, essentials: { low: 49_600, high: 49_600 } },
        alone: { kind: 'essentials', limitLow: 37_200, limitHigh: 37_200, planLow: 60_000, planHigh: 60_000, lower: undefined, essentials: { low: 37_200, high: 37_200 } },
        lowerRatio: undefined,
      },
    })
    // Twenty futures, two of them cut: rank ceil(20 ÷ 10) = 2 is the second lowest.
    const many = (xs: number[]) => Array.from({ length: 20 }, (_, i) => xs[i] ?? xs[xs.length - 1]!)
    const twenty = read({
      depletionYears: many([NEVER_DEPLETED]),
      lowestRatio: many([0.5, 0.7, 1]),
      lowestRatioYear: many([9, 14, RULE_NO_VALUE]),
      lowestRuleLiving: many([40_000, 56_000, RULE_NO_VALUE]),
      lowestPlanLiving: many([80_000, 80_000, RULE_NO_VALUE]),
      lowestAtLimit: many([RULE_LIMIT.none]),
      lowestAlone: many([0, 1, 0]),
      yearOnLimit: many([0]),
      yearsOnLimit: many([0]),
      yearBelowPlan: many([1, 1, 0]),
      ranOutPastCutAge: many([0]),
    })
    // Off a limit: futures at or below 0.7 are the two cut ones, each with a year under the plan; the picked year had one
    // person living.
    expect(reduceRuleFacts(twenty, [60], many([NEVER_DEPLETED])).deepest).toEqual({
      ratio: 0.7,
      year: 14,
      ruleLiving: 56_000,
      planLiving: 80_000,
      futuresAtOrBelow: 2,
      futuresAtOrBelowBelowPlan: 2,
      atLimit: 'none',
      alone: true,
      limit: undefined,
    })
    // Twenty futures with only one cut: the tenth-percentile future was never taken below the plan.
    const one = read({
      depletionYears: many([NEVER_DEPLETED]),
      lowestRatio: many([0.5, 1]),
      lowestRatioYear: many([9, RULE_NO_VALUE]),
      lowestRuleLiving: many([40_000, RULE_NO_VALUE]),
      lowestPlanLiving: many([80_000, RULE_NO_VALUE]),
      lowestAtLimit: many([RULE_LIMIT.none, RULE_NO_VALUE]),
      lowestAlone: many([0, RULE_NO_VALUE]),
      yearOnLimit: many([0]),
      yearsOnLimit: many([0]),
      yearBelowPlan: many([1, 0]),
      ranOutPastCutAge: many([0]),
    })
    expect(reduceRuleFacts(one, [60], many([NEVER_DEPLETED])).deepest).toBeUndefined()
  })

  describe('the run-out population council (wf_a4311f41-1e3, 2026-12-13): a future that runs out ranks below every funded level', () => {
    /** Twenty Guardrails futures: `out` of them run out (in the years given), the rest funded at the lowest ratios given
     *  (each funded future cut once, in year 5). */
    const twenty = (ratios: number[], depletion: number[], over: Partial<SpendingRuleRead> = {}): SpendingRuleRead =>
      read({
        depletionYears: depletion,
        lowestRatio: ratios,
        lowestRatioYear: ratios.map(() => 5),
        lowestRuleLiving: ratios.map((x) => x * 80_000),
        lowestPlanLiving: ratios.map(() => 80_000),
        lowestAtLimit: ratios.map(() => RULE_LIMIT.none),
        lowestAlone: ratios.map(() => 0),
        yearOnLimit: ratios.map(() => 0),
        yearsOnLimit: ratios.map(() => 0),
        yearBelowPlan: ratios.map((x) => (x < 1 ? 1 : 0)),
        ranOutPastCutAge: ratios.map(() => 0),
        cuts: ratios.map(() => 1),
        cutsStoppedWhole: ratios.map(() => 0),
        raises: ratios.map(() => 0),
        skips: ratios.map(() => 0),
        cutsAfterDeath: ratios.map(() => 0),
        yearsAbovePlan: ratios.map(() => 0),
        yearsAtEssentials: ratios.map(() => 0),
        yearsAtLowerBound: ratios.map(() => 0),
        yearsAtUpperBound: ratios.map(() => 0),
        limitsMet: { couple: undefined, alone: undefined, lowerRatio: undefined },
        ...over,
      })
    const N20 = Array.from({ length: 20 }, () => NEVER_DEPLETED)
    const RATIOS = [0.95, 0.7, 0.75, 0.8, 0.85, 0.9, 0.9, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]

    it('one run-out of twenty: the pick is the lowest FUNDED future (rank 2), whatever the run-out’s own lowest ratio; it counts in the futures at or below', () => {
      // Future 0 ran out in year 20 with a lowest ratio of 0.95 (a mild cut before its money ran out): it ranks first, so
      // the second rank is future 1 at 0.7. At or below: the run-out and future 1.
      const d = lvl(reduceRuleFacts(twenty(RATIOS, [20, ...N20.slice(1)]), [60], N20))
      expect([d.ratio, d.futuresAtOrBelow, d.ruleLiving]).toEqual([0.7, 2, 56_000])
      // Without the run-out the rank-2 future is 0.75: the run-out moved the pick down a rank, never up.
      expect(lvl(reduceRuleFacts(twenty(RATIOS, N20), [60], N20)).ratio).toBe(0.75)
    })

    it('of the futures at or below the level, the ones with a funded year under the plan: a run-out that never went under it joins the first count and never the second', () => {
      // Thirty futures, so the pick is the third in rank (⌈30 ÷ 10⌉ = 3). Future 0 runs out in year 20 after a funded year
      // at 95% of the plan (`yearBelowPlan` 1); future 1 runs out in year 25 having never spent a funded year under it
      // (its lowest ratio 1, `yearBelowPlan` 0). Both rank first, run-outs earliest first, so rank 3 is the lowest funded
      // future: futures 2 and 3 at 70%, future 2 by index. Futures 4 and 5 (80% and 90%) sit above the level.
      const n30 = Array.from({ length: 30 }, () => NEVER_DEPLETED)
      const ratios = [0.95, 1, 0.7, 0.7, 0.8, 0.9, ...n30.slice(6).map(() => 1)]
      const r = twenty(ratios, [20, 25, ...n30.slice(2)])
      expect(r.yearBelowPlan.slice(0, 7), '[test setup] under the plan: futures 0, 2, 3, 4 and 5').toEqual([1, 0, 1, 1, 1, 1, 0])
      const f = reduceRuleFacts(r, [60], n30)
      const d = lvl(f)
      // At or below 70%: both run-outs (each ranks below every funded level) and futures 2 and 3, 4. Of those, a funded
      // year under the plan: future 0, and futures 2 and 3, 3. Never future 1, the run-out that stayed at its plan.
      expect([d.ratio, d.futuresAtOrBelow, d.futuresAtOrBelowBelowPlan]).toEqual([0.7, 4, 3])
      // Inside both counts it sits in: the 4 at or below, and the 5 futures with a year under the plan.
      expect(f.yearBelowPlanFutures).toBe(5)
    })

    it('two run-outs of twenty: the pick ran out, so there is no level; the funded years’ limits ride along only where some funded year met one', () => {
      const out2 = [31, 20, ...N20.slice(2)]
      expect(reduceRuleFacts(twenty(RATIOS, out2), [60], N20).deepest).toEqual({ ranOut: true, limit: undefined })
      const met = { couple: metAt('essentials', 49_600, 80_000), alone: undefined, lowerRatio: undefined }
      const withMet = twenty(RATIOS, out2, { yearOnLimit: [0, 0, 1, ...N20.slice(3).map(() => 0)], yearsOnLimit: [0, 0, 4, ...N20.slice(3).map(() => 0)], limitsMet: met })
      expect(reduceRuleFacts(withMet, [60], N20).deepest).toEqual({ ranOut: true, limit: met })
    })

    it('a run-out is never the tie’s representative: a run-out tied with the pick’s level, at an earlier year and a lower index, is passed over', () => {
      // Future 0 ran out, its lowest ratio 0.7 in year 2; futures 1 and 2 are funded at 0.7 in year 5.
      const r = twenty([0.7, 0.7, 0.7, 0.8, 0.9, ...RATIOS.slice(5)], [25, ...N20.slice(1)], {
        lowestRatioYear: [2, 5, 5, ...RATIOS.slice(3).map(() => 5)],
        lowestAlone: [0, 0, 0, ...RATIOS.slice(3).map(() => 0)],
        lowestPlanLiving: [60_000, 80_000, 80_100, ...RATIOS.slice(3).map(() => 80_000)],
        lowestRuleLiving: [42_000, 56_000, 56_070, ...RATIOS.slice(3).map((x) => x * 80_000)],
      })
      const d = lvl(reduceRuleFacts(r, [60], N20))
      expect([d.ratio, d.year, d.planLiving, d.alone]).toEqual([0.7, 5, 80_000, false])
      // At or below: the run-out and the two funded futures at 0.7.
      expect(d.futuresAtOrBelow).toBe(3)
    })

    it('measured ruling 4: the typical years on a limit is the median over the futures with one (an even count averages the two middles), absent where none has one', () => {
      const on = (years: number[]) => twenty(RATIOS, N20, { yearOnLimit: years.map((n) => (n > 0 ? 1 : 0)), yearsOnLimit: years })
      const z = (n: number) => Array.from({ length: n }, () => 0)
      expect(reduceRuleFacts(on([12, 3, 7, ...z(17)]), [60], N20).yearsOnLimitMedian).toBe(7)
      expect(reduceRuleFacts(on([12, 3, 7, 1, ...z(16)]), [60], N20).yearsOnLimitMedian).toBe(5)
      expect(reduceRuleFacts(on([2, 3, ...z(18)]), [60], N20).yearsOnLimitMedian).toBe(2.5)
      const none = reduceRuleFacts(on(z(20)), [60], N20)
      expect('yearsOnLimitMedian' in none).toBe(false)
      // A future flagged on a limit with no count of years on one is a defect, never a silent median.
      expect(() => reduceRuleFacts(twenty(RATIOS, N20, { yearOnLimit: [1, ...z(19)], yearsOnLimit: z(20) }), [60], N20)).toThrow(/no count of years/)
    })

    it('U11 round 1, item E5 [4]: the drift is read at exactly half the futures living (R13’s “at least half”)', () => {
      // 10 of 20 living at 90 (year 30): exactly half, so 90 it is, never a fall back to 85. None of the twenty ran out.
      const half = twenty(RATIOS, N20, { livingCountByYear: byYear(20, { 30: 10 }), ranOutByYear: byYear(0) })
      expect(reduceRuleFacts(half, [60], N20).drift).toEqual({ person: 0, age: 90, year: 30, ratio: 0.8, living: 10, ranOutBy: 0 })
    })

    it('B-H5 (fix round 2): the futures with a funded year under the plan are counted from the fold’s own flag, never from the lowest ratio, never fewer than the futures on a limit, both rules', () => {
      const z = (n: number) => Array.from({ length: n }, () => 0)
      // RATIOS reads eight futures under 1 (0 to 7). Future 0 ran out in year 20 and its only year under the plan was its
      // run-out year (its lowest ratio, 0.95, is the rule's ask in a year that never settled), so the fold left its flag 0:
      // it is not counted, though its lowest ratio is under 1. Future 1 has a year on a limit.
      const r = twenty(RATIOS, [20, ...N20.slice(1)], { yearBelowPlan: [0, 1, 1, 1, 1, 1, 1, 1, ...z(12)], yearOnLimit: [0, 1, ...z(18)], yearsOnLimit: [0, 2, ...z(18)] })
      const f = reduceRuleFacts(r, [60], N20)
      expect([f.yearBelowPlanFutures, f.yearOnLimitFutures, f.runOuts]).toEqual([7, 1, 1])
      expect(reduceRuleFacts({ ...r, style: 'floor-and-ceiling' }, [60], N20).yearBelowPlanFutures).toBe(7)
      // None under the plan: 0, never absent.
      expect(reduceRuleFacts(twenty(RATIOS.map(() => 1), N20, { yearBelowPlan: z(20) }), [60], N20).yearBelowPlanFutures).toBe(0)
      // A future on a limit with no year under its plan is a defect: every year on a limit is a year under its plan, and the
      // words print this count as the larger of the two.
      expect(() => reduceRuleFacts(twenty(RATIOS, N20, { yearOnLimit: [1, ...z(19)], yearsOnLimit: [3, ...z(19)], yearBelowPlan: z(20) }), [60], N20)).toThrow(/no year under its plan/)
    })

    it('council P’s Q1: the futures with a funded year above the plan are counted from the fold’s own count of such years, with their median years (an even count averages the two middles), both rules; none above reads 0 and no median key', () => {
      const z = (n: number) => Array.from({ length: n }, () => 0)
      // Futures 0, 2 and 5 spent above the plan in 12, 3 and 7 funded years. Future 0 also ran out (year 20) and had years
      // under the plan: a future can count above and below both, and a run-out future counts above by its funded years.
      const r = twenty(RATIOS, [20, ...N20.slice(1)], { yearsAbovePlan: [12, 0, 3, 0, 0, 7, ...z(14)], yearBelowPlan: [1, 1, 0, 1, 1, 1, 0, 0, ...z(12)] })
      const f = reduceRuleFacts(r, [60], N20)
      expect([f.yearAbovePlanFutures, f.yearsAbovePlanMedian, f.yearBelowPlanFutures]).toEqual([3, 7, 5])
      expect(reduceRuleFacts({ ...r, style: 'floor-and-ceiling' }, [60], N20).yearAbovePlanFutures).toBe(3)
      expect(reduceRuleFacts(twenty(RATIOS, N20, { yearsAbovePlan: [2, 3, ...z(18)] }), [60], N20).yearsAbovePlanMedian).toBe(2.5)
      // None above: 0, never absent, and the median's key is left out, never a key holding `undefined`.
      const none = reduceRuleFacts(twenty(RATIOS, N20, { yearsAbovePlan: z(20) }), [60], N20)
      expect(none.yearAbovePlanFutures).toBe(0)
      expect('yearsAbovePlanMedian' in none).toBe(false)
    })
  })

  describe('the caption council’s facts (2026-12-12, item 3): the count at or below the pick, the limit it sits on, its dollars on one basis, the one-person flag', () => {
    /** Ten Floor and Ceiling futures with the given lowest ratios and limit flags (every future cut once, in year 5). */
    const ten = (ratios: number[], limits: number[], over: Partial<SpendingRuleRead> = {}): SpendingRuleRead =>
      read({
        style: 'floor-and-ceiling',
        depletionYears: ratios.map(() => NEVER_DEPLETED),
        lowestRatio: ratios,
        lowestRatioYear: ratios.map(() => 5),
        lowestRuleLiving: ratios.map((r) => r * 80_000),
        lowestPlanLiving: ratios.map(() => 80_000),
        lowestAtLimit: limits,
        lowestAlone: ratios.map(() => 0),
        yearOnLimit: limits.map((c) => (c === RULE_LIMIT.none ? 0 : 1)),
        yearsOnLimit: limits.map((c) => (c === RULE_LIMIT.none ? 0 : 1)),
        yearBelowPlan: ratios.map((r) => (r < 1 ? 1 : 0)),
        ranOutPastCutAge: ratios.map(() => 0),
        cuts: ratios.map(() => 0),
        cutsAfterDeath: ratios.map(() => 0),
        yearsAbovePlan: ratios.map(() => 0),
        yearsAtEssentials: ratios.map(() => 0),
        yearsAtLowerBound: ratios.map(() => 1),
        yearsAtUpperBound: ratios.map(() => 0),
        // The plan, every year alike: $80,000 together with $48,000 of essentials (its 85% limit, $68,000, binds first),
        // $60,000 for one with $37,200 (its 85%, $51,000, binds first).
        couplePlanLivingByYear: byYear(80_000),
        coupleEssentialsByYear: byYear(48_000),
        survivorPlanLivingByYear: byYear(60_000),
        survivorLowerLimitByYear: byYear(51_000),
        limitsMet: LOWER_BOTH,
        ...over,
      })
    const L = RULE_LIMIT.lower
    const E = RULE_LIMIT.essentials
    const N = RULE_LIMIT.none
    const NEVER10 = Array.from({ length: 10 }, () => NEVER_DEPLETED)
    // What the counted years met: the lower limit, $68,000 of $80,000 together and $51,000 of $60,000 for one.
    const LOWER_COUPLE = metAt('lower', 68_000, 80_000)
    const LOWER_ALONE = metAt('lower', 51_000, 60_000)
    const LOWER_BOTH = { couple: LOWER_COUPLE, alone: LOWER_ALONE, lowerRatio: 0.85 }

    it('a tie at the limit, lower share 0.15: every future at the limit counts, whichever float step it landed on', () => {
      // Six futures at the lower limit, typed as the rule's own pass can land them: 0.85 and the next double up. The
      // nearest rank of ten is the first; a raw `<=` against it would count only the 0.85s.
      const up = 0.8500000000000001
      expect(up).toBeGreaterThan(0.85)
      const f = lvl(reduceRuleFacts(ten([0.85, up, 0.85, up, up, 0.85, 0.9, 0.95, 1, 1], [L, L, L, L, L, L, N, N, N, N]), [60], NEVER10))
      expect(f.ratio).toBe(0.85)
      expect(f.futuresAtOrBelow).toBe(6)
      expect(f.atLimit).toBe('lower')
      expect(f.alone, 'no one-person flag on a limit: the caption prints each base’s own figures').toBeUndefined()
      // What the counted years met in each base: the reading's run-level figures, passed through.
      expect(f.limit).toEqual(LOWER_BOTH)
    })

    it('a tie at the limit, lower share 0.18: 0.82 and 0.8200000000000001 are one level', () => {
      const up = 0.8200000000000001
      // The pick lands on 0.82 (it sorts first); the three at the next double up are the same limit.
      const f = lvl(reduceRuleFacts(ten([up, 0.82, up, up, 0.9, 0.9, 0.9, 1, 1, 1], [L, L, L, L, N, N, N, N, N, N]), [60], NEVER10))
      expect(f.ratio).toBe(0.82)
      expect(f.futuresAtOrBelow).toBe(4)
      // A different level a cent of a dollar up is never folded in: 0.82001 is its own year.
      expect(lvl(reduceRuleFacts(ten([0.82, 0.82001, 0.9, 0.9, 0.9, 1, 1, 1, 1, 1], [L, N, N, N, N, N, N, N, N, N]), [60], NEVER10)).futuresAtOrBelow).toBe(1)
    })

    it('the counts read what the futures spent, never the bound events (Floor and Ceiling’s `cutFutures`)', () => {
      // Every future met a bound event (`yearsAtLowerBound` 1 each), but only two spent at or below the pick's level, and
      // only those two have a year on a limit.
      const f = reduceRuleFacts(ten([0.85, 0.85, 0.9, 0.9, 0.9, 0.95, 0.95, 1, 1, 1], [L, L, N, N, N, N, N, N, N, N]), [60], NEVER10)
      expect(f.cutFutures, 'the events, which no sentence prints').toBe(10)
      expect(lvl(f).futuresAtOrBelow).toBe(2)
      expect(f.yearOnLimitFutures).toBe(2)
    })

    it('a pick just off the limit: neither limit, the count at or below its own level, its one-person flag', () => {
      // Both tied futures' low years are one person's (an even split would take the couple's: the representative's rule).
      const r = ten([0.86, 0.86, 0.9, 0.9, 0.9, 1, 1, 1, 1, 1], [N, N, N, N, N, N, N, N, N, N], { lowestAlone: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0] })
      const f = lvl(reduceRuleFacts(r, [60], NEVER10))
      expect(f.atLimit).toBe('none')
      expect(f.futuresAtOrBelow).toBe(2)
      expect(f.alone).toBe(true)
      expect(f.limit, 'no limit dollars off a limit').toBeUndefined()
    })

    describe('pass 3c, the limit is what the counted years met (the reading’s run-level figures, gathered at fold time), never every plan year (the 3b verification’s ranges R2, sentences N2 to N4)', () => {
      const pinned = [L, N, N, N, N, N, N, N, N, N]
      const RATIOS = [0.85, 0.9, 0.9, 0.9, 0.9, 1, 1, 1, 1, 1]
      const factsOf = (over: Partial<SpendingRuleRead>) => reduceRuleFacts(ten(RATIOS, pinned, over), [60], NEVER10)

      it('the by-year plan figures never reach it: a first rule year, a year no future reaches, a limit no counted year met (car0_fc, rated_fc)', () => {
        // The plan's year 0 lifted by a one-time car (its 85% $71,910 of $84,600), and the essentials binding late (from year
        // 35, where no future is): 3b printed those ends. The counted years met $68,000 and $51,000, so those are the dollars.
        const f = factsOf({ couplePlanLivingByYear: byYear(80_000, { 0: 84_600 }), coupleEssentialsByYear: byYear(48_000, { 35: 79_000 }) })
        expect(lvl(f).limit).toEqual(LOWER_BOTH)
        expect(f.limitsMet).toBe('lower')
      })

      it('a household of one: its one base; no base met: no limit dollars, and nothing met', () => {
        expect(lvl(factsOf({ limitsMet: { couple: LOWER_COUPLE, alone: undefined, lowerRatio: 0.85 } })).limit).toEqual({ couple: LOWER_COUPLE, alone: undefined, lowerRatio: 0.85 })
        const none = factsOf({ limitsMet: { couple: undefined, alone: undefined, lowerRatio: undefined } })
        expect(lvl(none).limit).toBeUndefined()
        expect(none.limitsMet).toBeUndefined()
      })

      it('which limits were met, over both bases, on a limit and off one (fact 2 off a limit names them)', () => {
        const ess = metAt('essentials', 54_000, 60_000)
        expect(factsOf({ limitsMet: { couple: LOWER_COUPLE, alone: ess, lowerRatio: 0.85 } }).limitsMet, 'each base its own: both').toBe('both')
        const both: RuleLimitBase = { ...LOWER_COUPLE, kind: 'both', limitLow: 41_600, essentials: { low: 41_600, high: 41_600 } }
        expect(factsOf({ limitsMet: { couple: both, alone: undefined, lowerRatio: 0.85 } }).limitsMet).toBe('both')
        expect(factsOf({ limitsMet: { couple: ess, alone: ess, lowerRatio: undefined } }).limitsMet).toBe('essentials')
        // Off a limit (the pick at 0.9, on none), the same: the count's limits are read for every reading.
        const off = reduceRuleFacts(ten([0.9, 0.9, 0.95, 1, 1, 1, 1, 1, 1, 1], [N, N, N, N, N, N, N, N, N, N], { yearOnLimit: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0], yearsOnLimit: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0], yearBelowPlan: [1, 1, 1, 1, 0, 0, 0, 0, 0, 0], limitsMet: { couple: undefined, alone: ess, lowerRatio: undefined } }), [60], NEVER10)
        expect(lvl(off).atLimit).toBe('none')
        expect(lvl(off).limit).toBeUndefined()
        expect(off.limitsMet).toBe('essentials')
      })

      it('the pick a fraction of a cent under its plan is no cut (the 3b verification’s ranges R4): no deepest year', () => {
        // Every future's lowest year $0.004 under $80,000: below 1 as a float, never at the cent.
        const sub = reduceRuleFacts(ten(RATIOS.map(() => 1 - 0.004 / 80_000), pinned, { lowestRuleLiving: RATIOS.map(() => 80_000 - 0.004) }), [60], NEVER10)
        expect(sub.deepest).toBeUndefined()
      })
    })

    describe('pass 3, the pick’s own year taken by content (the review’s blocker 4; attack 3 off a limit)', () => {
      // Ten futures, four tied at 0.729 (Guardrails' lattice with the skip off ties exactly), each its own low year and base.
      // The nearest rank of ten is the FIRST of the tie by index: future 0, a one-person year 5. Each future's plan is its
      // own ($78,000 plus $100 a future), so its dollars name it, and the rule's dollars are the ratio's share of that plan
      // (the review's T7: the old marker named the year, so a tie-break by index could not fail, and broke the ratio).
      const RATIOS10 = [0.729, 0.729, 0.729, 0.729, 0.8, 0.9, 0.9, 1, 1, 1]
      const planOf = (i: number) => 78_000 + 100 * i
      const tie = (alone: number[], years: number[], limits: number[] = [N, N, N, N, N, N, N, N, N, N], ratios = RATIOS10) =>
        read({
          style: 'guardrails',
          depletionYears: NEVER10,
          lowestRatio: ratios,
          lowestRatioYear: years,
          lowestRuleLiving: ratios.map((r, i) => r * planOf(i)),
          lowestPlanLiving: ratios.map((_, i) => planOf(i)),
          lowestAtLimit: limits,
          lowestAlone: alone,
          yearOnLimit: limits.map((c) => (c === N ? 0 : 1)),
          yearsOnLimit: limits.map((c) => (c === N ? 0 : 1)),
          yearBelowPlan: ratios.map((r) => (r < 1 ? 1 : 0)),
          ranOutPastCutAge: NEVER10.map(() => 0),
          cuts: NEVER10.map(() => 1),
          cutsAfterDeath: NEVER10.map(() => 0),
          cutsStoppedWhole: NEVER10.map(() => 0),
          raises: NEVER10.map(() => 0),
          skips: NEVER10.map(() => 0),
          yearsAbovePlan: NEVER10.map(() => 0),
          yearsAtEssentials: NEVER10.map(() => 0),
          yearsAtLowerBound: NEVER10.map(() => 0),
          yearsAtUpperBound: NEVER10.map(() => 0),
        })
      const YEARS = [5, 12, 9, 3, 7, 7, 7, 7, 7, 7]

      it('an even split takes the couple’s base, then its earliest low year: future 2 (year 9), never the index’s future 0', () => {
        const d = lvl(reduceRuleFacts(tie([1, 0, 0, 1, 0, 0, 0, 0, 0, 0], YEARS), [60], NEVER10))
        expect(d.ratio).toBe(0.729)
        expect(d.futuresAtOrBelow).toBe(4)
        expect([d.year, d.planLiving, d.alone]).toEqual([9, planOf(2), false])
        expect(d.ruleLiving / d.planLiving).toBeCloseTo(0.729, 12)
      })

      it('most of the tie in one person’s years takes that base: its earliest, future 3 (year 3); a year’s tie goes to the lower index', () => {
        const d = lvl(reduceRuleFacts(tie([1, 1, 0, 1, 0, 0, 0, 0, 0, 0], YEARS), [60], NEVER10))
        expect([d.year, d.planLiving, d.alone]).toEqual([3, planOf(3), true])
        const same = lvl(reduceRuleFacts(tie([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [6, 4, 4, 9, 7, 7, 7, 7, 7, 7]), [60], NEVER10))
        expect(same.planLiving, 'year 4 twice, futures 1 and 2: the lower index, future 1').toBe(planOf(1))
      })

      it('a tie split by a float step is one tie (the review’s T8): its one-person majority picks the base', () => {
        // 0.729 once and 0.7290000000000001 twice (the lattice's two float landings), the two at the step up one person's:
        // gathered within the tolerance, two of three tied years are one person's, so the representative is future 1.
        const up = 0.7290000000000001
        const d = lvl(reduceRuleFacts(tie([0, 1, 1, 0, 0, 0, 0, 0, 0, 0], [5, 6, 8, 7, 7, 7, 7, 7, 7, 7], undefined, [0.729, up, up, 0.79, 0.8, 0.9, 0.9, 1, 1, 1]), [60], NEVER10))
        expect([d.alone, d.planLiving]).toEqual([true, planOf(1)])
      })

      it('the limit flag rides with the representative, not the index’s future', () => {
        const d = lvl(reduceRuleFacts(tie([1, 0, 0, 1, 0, 0, 0, 0, 0, 0], YEARS, [E, N, N, E, N, N, N, N, N, N]), [60], NEVER10))
        expect(d.atLimit, 'future 2 spent at no limit (future 0, the index’s pick, at the essentials)').toBe('none')
        expect(d.limit).toBeUndefined()
      })
    })

    it('Guardrails’ fact 3 splits its run-outs at the cut’s age: futures 1 and 3 ran out past it, so both; Floor and Ceiling has no split', () => {
      const g = reduceRuleFacts(read(), [60], ENTERED)
      expect(g.runOuts).toBe(2)
      expect(g.runOutsPastCutAge).toBe(2)
      expect(reduceRuleFacts(read({ ranOutPastCutAge: [0, 1, 0, 0, 0] }), [60], ENTERED).runOutsPastCutAge).toBe(1)
      expect(reduceRuleFacts(read({ style: 'floor-and-ceiling' }), [60], ENTERED).runOutsPastCutAge).toBeUndefined()
    })
  })

  it('the run-outs are counted on their own, and a lost future is one that runs out under the rule and lasts as entered', () => {
    const facts = reduceRuleFacts(read(), [60], ENTERED)
    expect(facts.futures).toBe(5)
    expect(facts.runOuts).toBe(2) // futures 1 and 3
    // Future 1 also runs out as entered: not lost. Future 3 lasts as entered: lost, and it spent above the plan.
    expect(facts.lostFutures).toBe(1)
    expect(facts.lostFuturesAbovePlan).toBe(1)
    // The same lost future with no year above the plan names no cause.
    const noRaise = read({ yearsAbovePlan: [5, 0, 0, 0, 0] })
    expect(reduceRuleFacts(noRaise, [60], ENTERED).lostFuturesAbovePlan).toBe(0)
  })

  it('section E part 2 (council wf_bb695dec-cde, 1c): a saved future runs out as entered and lasts with the rule, counted with its funded year under the plan; one never under it is saved and not counted below', () => {
    // Future 4 runs out as entered (year 20) and lasts with the rule: saved. The rule never started in it, so it has no year
    // under the plan (its flag is 0): saved, never under the plan, so savedBelowPlan is under savedFutures.
    const f = reduceRuleFacts(read(), [60], ENTERED)
    expect([f.savedFutures, f.savedBelowPlan]).toEqual([1, 0])
    // With a funded year under the plan it is counted under both.
    expect((({ savedFutures, savedBelowPlan }) => [savedFutures, savedBelowPlan])(reduceRuleFacts(read({ yearBelowPlan: [0, 1, 1, 1, 1] }), [60], ENTERED))).toEqual([1, 1])
    // Future 1 runs out both ways: neither lost nor saved. A future that lasts both ways (0, 2): neither. Nothing saved
    // where every future that runs out as entered also runs out with the rule.
    const none = reduceRuleFacts(read({ depletionYears: [NEVER_DEPLETED, 28, NEVER_DEPLETED, 33, 19] }), [60], ENTERED)
    expect([none.savedFutures, none.savedBelowPlan, none.lostFutures]).toEqual([0, 0, 1])
  })

  it('Floor and Ceiling: futures with a bound event (the measure record’s count, which no sentence prints), and the survivor years’ ratio at the drift’s year', () => {
    const fc = read({
      style: 'floor-and-ceiling',
      cuts: [0, 0, 0, 0, 0],
      cutsAfterDeath: [0, 0, 0, 0, 0],
      yearsAtLowerBound: [0, 7, 2, 0, 0],
      yearsAtEssentials: [0, 3, 0, 1, 0],
    })
    const facts = reduceRuleFacts(fc, [60], ENTERED)
    // Futures 1, 2 and 3 met a bound event: 1 and 2 the lower bound, 1 and 3 the essentials.
    expect(facts.cutFutures).toBe(3)
    expect(facts.afterDeathCutFutures).toBeUndefined()
    // At the drift's year (30), three futures are in a survivor year and their median is 0.75. This reading holds no
    // lower limit (the Guardrails fixture's), so the ratio stands with no dollars beside it.
    expect(facts.survivorDrift).toEqual({ ratio: 0.75, futures: 3, ranOutBy: 1, limit: undefined })
  })

  it('U11 round 2, item P1: Floor and Ceiling’s fact 4 carries how many of the futures its median is over had run out by its year, read at the drift’s own year', () => {
    const fc = (over: Partial<SpendingRuleRead> = {}) => read({ style: 'floor-and-ceiling', cuts: [0, 0, 0, 0, 0], cutsAfterDeath: [0, 0, 0, 0, 0], ...over })
    // Off the fixture's rows: at 90 (year 30) three futures are in a survivor year, one of them run out by then.
    expect(reduceRuleFacts(fc(), [60], ENTERED).survivorDrift?.ranOutBy).toBe(1)
    // The drift year's count, never another year's: a later year holding more moves nothing, and two by 90 read 2.
    expect(reduceRuleFacts(fc({ survivorRanOutByYear: byYear(0, { 30: 2, 33: 3 }) }), [60], ENTERED).survivorDrift?.ranOutBy).toBe(2)
    // Fallen back to 85 (year 25), where two are in a survivor year and none had run out, whatever 90 holds.
    expect(reduceRuleFacts(fc({ livingCountByYear: byYear(5, { 30: 2 }) }), [60], ENTERED).survivorDrift).toEqual({ ratio: 0.7, futures: 2, ranOutBy: 0, limit: undefined })
    // Every one of the three run out is a count, not a defect (the page's half-or-more form reads it).
    expect(reduceRuleFacts(fc({ survivorRanOutByYear: byYear(0, { 30: 3 }) }), [60], ENTERED).survivorDrift?.ranOutBy).toBe(3)
    // More run-out futures than survivor-year futures, a fraction or a missing year is a defect, never a silent count.
    expect(() => reduceRuleFacts(fc({ survivorRanOutByYear: byYear(0, { 30: 4 }) }), [60], ENTERED)).toThrow(/does not fit its 3 — a defect/)
    expect(() => reduceRuleFacts(fc({ survivorRanOutByYear: byYear(0, { 30: 1.5 }) }), [60], ENTERED)).toThrow(/run-out survivor futures/)
    expect(() => reduceRuleFacts(fc({ survivorRanOutByYear: [] }), [60], ENTERED)).toThrow(/run-out survivor futures/)
    // Guardrails reads no fact 4 drift, so its count is never read (the fixture's own Guardrails reading).
    expect(reduceRuleFacts(read({ survivorRanOutByYear: [] }), [60], ENTERED).survivorDrift).toBeUndefined()
  })

  it('Floor and Ceiling’s fact 4 in dollars: the drift year’s lower limit against the survivor’s plan and the couple’s, or none where any is missing', () => {
    const fc = (over: Partial<SpendingRuleRead> = {}) =>
      read({ style: 'floor-and-ceiling', cuts: [0, 0, 0, 0, 0], cutsAfterDeath: [0, 0, 0, 0, 0], survivorLowerLimitByYear: byYear(51_000, { 30: 49_000 }), ...over })
    // Year 30's own three figures, never another year's: the limit there is $49,000 where every other year reads $51,000.
    const planByYear = { survivorPlanLivingByYear: byYear(60_000, { 30: 58_000 }), couplePlanLivingByYear: byYear(80_000, { 30: 77_000 }) }
    expect(reduceRuleFacts(fc(planByYear), [60], ENTERED).survivorDrift).toEqual({
      ratio: 0.75,
      futures: 3,
      ranOutBy: 1,
      limit: { lowerLimit: 49_000, survivorPlan: 58_000, couplePlan: 77_000 },
    })
    // The drift falls back to 85 (year 25): the dollars follow it there.
    const thin = fc({ ...planByYear, livingCountByYear: byYear(5, { 30: 2 }) })
    expect(reduceRuleFacts(thin, [60], ENTERED).survivorDrift).toEqual({ ratio: 0.7, futures: 2, ranOutBy: 0, limit: { lowerLimit: 51_000, survivorPlan: 60_000, couplePlan: 80_000 } })
    // Any one of the three missing at that year leaves the ratio with no dollars: never two figures of three.
    for (const key of ['survivorLowerLimitByYear', 'survivorPlanLivingByYear', 'couplePlanLivingByYear'] as const) {
      const holed = fc({ [key]: byYear(50_000, { 30: RULE_NO_VALUE }) })
      expect(reduceRuleFacts(holed, [60], ENTERED).survivorDrift, key).toEqual({ ratio: 0.75, futures: 3, ranOutBy: 1, limit: undefined })
    }
    // No future in a survivor year then: no fact at all, whatever the plan figures hold.
    expect(reduceRuleFacts(fc({ survivorCountByYear: byYear(0) }), [60], ENTERED).survivorDrift).toBeUndefined()
  })

  it('refuses a reading and entered run-out years that hold different numbers of futures', () => {
    expect(() => reduceRuleFacts(read(), [60], [NEVER_DEPLETED])).toThrow(/different numbers/)
  })
})

describe('the year’s three records beside the test: each move’s age test, and a raise the level line alone stopped (the U8 chart council)', () => {
  // The start year anchors at 80,000 ÷ 2,000,000 = 4%, so the level line is 0.8 × 4% = 3.2%. The plan draws 80,000 a
  // year as entered and credits it back, so the steady path stays at 2,000,000 and x = m × 2,000,000 ÷ the opening.
  const play = (s: RuleState, facts: RuleFutureFacts, t: number, opening: number, ruleDollars: number) =>
    year(s, GUARDRAILS, facts, { t, opening, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000 })
  const started = (facts: RuleFutureFacts): RuleState => {
    const s = newRuleState()
    play(s, facts, 0, 2_000_000, 80_000)
    return s
  }

  it('under both ages each record reads open, and nothing is blocked between the lines', () => {
    const s = started(FACTS)
    expect([s.testCutOpen, s.testRaiseOpen, s.testRaiseBlocked]).toEqual([true, true, false])
  })

  it('past the cut’s age x over the cut line moves nothing and the record says the cut is closed; one year earlier the same reading is a cut', () => {
    // The first person is 65 in year 0 and the ages are 80, so year 14 (age 79) is the last open year and year 15 (age
    // 80) the first closed one. Savings of 1,500,000 read x = 2,000,000 ÷ 1,500,000 = 1.333, over 1.2.
    const open = started(FACTS)
    expect(play(open, FACTS, 14, 1_500_000, 80_000).events).toBe(RULE_EVENT.cut)
    expect([open.testCutOpen, open.testRaiseOpen]).toEqual([true, true])
    const closed = started(FACTS)
    expect(play(closed, FACTS, 15, 1_500_000, 80_000).events).toBe(0)
    expect(closed.testX).toBeCloseTo(1.3333, 4)
    expect([closed.testCutOpen, closed.testRaiseOpen, closed.testRaiseBlocked]).toEqual([false, false, false])
  })

  it('each record follows its own age', () => {
    // The cut stops at 70 and the raise at 90: year 10 (age 75) is past the cut's age and under the raise's.
    const rule = { ...GUARDRAILS, cutBeforeAge: 70, raiseBeforeAge: 90 }
    const s = newRuleState()
    year(s, rule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(year(s, rule, FACTS, { t: 10, opening: 1_500_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 }).events).toBe(0)
    expect([s.testCutOpen, s.testRaiseOpen, s.testRaiseBlocked]).toEqual([false, true, false])
  })

  it('a raise the level line alone stopped is recorded, and only that: a due raise, a reading between the lines and a year past the raise’s age each read false', () => {
    // Savings of 4,000,000 read x = 2,000,000 ÷ 4,000,000 = 0.5, under 0.8. A draw of 140,000 is 3.5% of them, not
    // under the 3.2% level line: no raise, and the level line is the one thing that stopped it.
    const blocked = started(FACTS)
    expect(play(blocked, FACTS, 1, 4_000_000, 140_000).events).toBe(0)
    expect([blocked.testRaiseOpen, blocked.testRaiseBlocked]).toEqual([true, true])
    // A rate exactly on the level line is not under it (the test is strict): 128,000 ÷ 4,000,000 = 3.2%.
    const onLine = started(FACTS)
    expect(play(onLine, FACTS, 1, 4_000_000, 128_000).events).toBe(0)
    expect(onLine.testRaiseBlocked).toBe(true)
    // 120,000 is 3.0%, under it: the raise is due and nothing was blocked.
    const due = started(FACTS)
    expect(play(due, FACTS, 1, 4_000_000, 120_000).events).toBe(RULE_EVENT.raise)
    expect(due.testRaiseBlocked).toBe(false)
    // x between the lines with a rate over the level line: nothing was due, so nothing was blocked.
    const between = started(FACTS)
    expect(play(between, FACTS, 1, 2_000_000, 140_000).events).toBe(0)
    expect(between.testRaiseBlocked).toBe(false)
    // Past the raise's age (year 15, age 80) the same far-ahead reading is not blocked by the level line: the age stopped it.
    const past = started(FACTS)
    expect(play(past, FACTS, 15, 4_000_000, 140_000).events).toBe(0)
    expect([past.testRaiseOpen, past.testRaiseBlocked]).toEqual([false, false])
  })

  it('from a first death in which the first person died, the records read the survivor’s age (R5g)', () => {
    // The first person is 78 in year 0 and dies in year 3; the survivor is 70 in year 0. Year 2 (the first person 80) is
    // past both ages. Year 3 is the restart and reads no test. Year 4 reads the survivor's age, 74: both open again.
    const facts: RuleFutureFacts = { startYear: 0, firstDeathYear: 3, firstPersonAge: 78, survivorAge: 70, ranOutAsEnteredYear: undefined }
    const s = started(facts)
    play(s, facts, 2, 2_000_000, 80_000)
    expect([s.testYear, s.testCutOpen, s.testRaiseOpen]).toEqual([2, false, false])
    expect(has(play(s, facts, 3, 2_000_000, 80_000).events, RULE_EVENT.reset)).toBe(true)
    expect(s.testYear, 'the restart reads no test').toBe(2)
    play(s, facts, 4, 2_000_000, 80_000)
    expect([s.testYear, s.testCutOpen, s.testRaiseOpen]).toEqual([4, true, true])
  })
})

describe('the stop year’s savings and Guardrails’ check (section B of U10’s fix round 2; the council of 2026-12-14, item 2)', () => {
  // One plan, one first retired year that draws $80,000. In a steady market it retires with $2,000,000 (a 4% draw); in a
  // rough one the working years left $1,000,000 (an 8% draw). The rule starts that year: the steady path from that
  // year's own opening (`openRuleYear`), the starting share from that year's own draw (`settleRuleYear`'s anchor).
  const startYear = (rule: SpendingRule, opening: number) => {
    const s = newRuleState()
    const y = year(s, rule, FACTS, { t: 0, opening, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    return { events: y.events, x: s.testX }
  }

  it('a starting share worked out for you: the start year reads 100% on either pot, so neither cuts there (the chart’s “Guardrails starts from those savings”)', () => {
    for (const opening of [2_000_000, 1_000_000]) {
      const r = startYear(GUARDRAILS, opening)
      expect(r.x, `${opening}`).toBe(1)
      expect(r.events, `${opening}`).toBe(0)
    }
  })

  it('a typed share of 4%: the steady pot reads 100%, and the smaller pot, drawing 8%, reads 200% and CUTS in its start year', () => {
    const typed = { ...GUARDRAILS, startingRate: 0.04 }
    const steady = startYear(typed, 2_000_000)
    expect(steady.x).toBe(1)
    expect(steady.events).toBe(0)
    // x = 1 × 1,000,000 ÷ 1,000,000 ÷ (4% ÷ 8%) = 2, past the cut line at 1.2; the year draws (nothing covers it) and
    // the landing year's recorded spending falls: a cut, in the year the rule starts.
    const rough = startYear(typed, 1_000_000)
    expect(rough.x).toBeCloseTo(2, 12)
    expect(rough.events).toBe(RULE_EVENT.cut)
  })
})
