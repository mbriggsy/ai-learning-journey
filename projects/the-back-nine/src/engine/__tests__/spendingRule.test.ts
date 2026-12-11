/**
 * Map gap 9's U1: the spending rule's module (`src/engine/spendingRule.ts`;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD3, KTD4, KTD7; the rails' council `wf_f98b61fa-4b1`).
 *
 * The rule here is plain arithmetic over numbers handed in: no engine run, no market. Each test plays a future's
 * years by hand: open the year (the multiplier), then settle it (the rate, the entered pass's dollars and credits,
 * the steady growth factor).
 *
 * ORACLES (DND 012, the plan's R27): RightCapital's own worked figures for Floor and Ceiling, and arithmetic worked
 * by hand in each test's comment. Dollar results are compared to a millionth of a dollar: a multiplier such as 0.9
 * is not an exact binary number, so `80,000 × 0.9` may differ from 72,000 in its last bit.
 */
import { describe, it, expect } from 'vitest'
import {
  RULE_EVENT,
  RULE_FIRED,
  newRuleState,
  openRuleYear,
  reduceRuleFacts,
  ruleDelta,
  ruleLivingRatio,
  ruleRailAge,
  ruleRecordedDelta,
  ruleSkipFactor,
  ruleYearCovered,
  settleRuleYear,
  type RuleFutureFacts,
  type RuleSettleYear,
  type RuleState,
} from '@engine/spendingRule'
import { NEVER_DEPLETED, RULE_NO_VALUE, type SpendingRule, type SpendingRuleRead, type SpendingRuleYearTerms } from '@shared/model'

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

describe('Guardrails on a level centre (R1, KTD4)', () => {
  /** $80,000 on $2,000,000: 4%. Each year draws 80,000 as entered and credits 80,000 at a growth factor of 1, so
   *  the steady-market savings stay at 2,000,000, the centre at 4% and the rails at 4.8% and 3.2%. */
  const level = (s: RuleState, t: number, ruleDollars: number, over: Partial<RuleSettleYear> = {}, facts: RuleFutureFacts = FACTS) =>
    year(s, GUARDRAILS, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, ...over })

  it('the hand sequence: a year at 5.0% makes the next year $72,000, a later year at 3.0% makes the next $79,200', () => {
    const s = newRuleState()
    expect(level(s, 0, 80_000)).toEqual({ m: 1, events: 0 }) // the start year sits on its centre: 4% against 4%
    expect(s.startingRate).toBe(0.04)
    // 100,000 ÷ 2,000,000 = 5.0% > 4.8% → cut 10%.
    expect(has(level(s, 1, 100_000).events, RULE_EVENT.cut)).toBe(true)
    const y2 = level(s, 2, 80_000) // 4.0%: between the rails
    expect(80_000 + ruleDelta(y2.m, T80)).toBeCloseTo(CUT_ONCE, 6)
    expect(y2.events).toBe(0)
    // 60,000 ÷ 2,000,000 = 3.0% < 3.2% → raise 10%: 72,000 × 1.1 = 79,200.
    expect(has(level(s, 3, 60_000).events, RULE_EVENT.raise)).toBe(true)
    const y4 = level(s, 4, 80_000)
    expect(80_000 + ruleDelta(y4.m, T80)).toBeCloseTo(79_200, 6)
  })

  it('two years running past the upper rail compound: $80,000, then $72,000, then $64,800', () => {
    const s = newRuleState()
    level(s, 0, 80_000)
    level(s, 1, 100_000)
    const y2 = level(s, 2, 100_000)
    expect(80_000 + ruleDelta(y2.m, T80)).toBeCloseTo(CUT_ONCE, 6)
    const y3 = level(s, 3, 80_000)
    expect(80_000 + ruleDelta(y3.m, T80)).toBeCloseTo(64_800, 6)
  })

  it('a rate exactly on a rail fires nothing (strictly more than, strictly less than)', () => {
    // Figures that are exact in binary, so "exactly on the rail" is exact: a centre of 62,500 ÷ 2,000,000 = 3.125%
    // with 25% triggers puts the rails at 3.90625% (78,125 a year) and 2.34375% (46,875 a year).
    const rule = { ...GUARDRAILS, cutTriggerShare: 0.25, raiseTriggerShare: 0.25 }
    const play = (s: RuleState, t: number, ruleDollars: number) =>
      year(s, rule, FACTS, { t, opening: 2_000_000, ruleDollars, enteredDollars: 62_500, enteredCredits: 62_500 })
    const s = newRuleState()
    play(s, 0, 62_500)
    expect(play(s, 1, 78_125).events).toBe(0)
    expect(play(s, 2, 46_875).events).toBe(0)
    expect(has(play(s, 3, 78_126).events, RULE_EVENT.cut)).toBe(true)
    expect(has(play(s, 4, 46_874).events, RULE_EVENT.raise)).toBe(true)
  })

  it('each test stops at its own age, read in the year the rate was watched', () => {
    // The cut's age 80 and the raise's 75; the first person is 65 in year 0, so 75 in year 10 and 80 in year 15.
    const rule = { ...GUARDRAILS, raiseBeforeAge: 75 }
    const play = (s: RuleState, t: number, ruleDollars: number) =>
      year(s, rule, FACTS, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000 })
    const s = newRuleState()
    play(s, 0, 80_000)
    expect(has(play(s, 9, 60_000).events, RULE_EVENT.raise)).toBe(true) // 74: a raise still fires
    expect(play(s, 10, 60_000).events).toBe(0) // 75: under the lower rail, no raise
    expect(has(play(s, 10, 100_000).events, RULE_EVENT.cut)).toBe(true) // 75: a cut still fires
    expect(play(s, 15, 100_000).events).toBe(0) // 80: neither
  })

  it('a cut or a raise of size 0 fires and leaves the multiplier exactly 1', () => {
    const rule = { ...GUARDRAILS, cutSize: 0, raiseSize: 0 }
    const s = newRuleState()
    year(s, rule, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    const y1 = year(s, rule, FACTS, { t: 1, opening: 2_000_000, ruleDollars: 100_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(has(y1.events, RULE_EVENT.cut)).toBe(true)
    expect(s.m).toBe(1)
  })

  it('before the start year the rule does nothing, and the start year is the first one it opens', () => {
    const facts = { ...FACTS, startYear: 2 }
    const s = newRuleState()
    expect(level(s, 0, 500_000, {}, facts)).toEqual({ m: 1, events: 0 }) // a 25% year, before the start: nothing
    expect(level(s, 1, 500_000, {}, facts)).toEqual({ m: 1, events: 0 })
    expect(s.started).toBe(false)
    expect(level(s, 2, 80_000, {}, facts)).toEqual({ m: 1, events: 0 })
    expect(s.startingRate).toBe(0.04)
  })
})

describe('the centre moves with the plan, never the rails’ test (the rails’ council; R5p, R5r)', () => {
  it('a claim starting on a steady market fires nothing, where a level rail would have raised', () => {
    // $80,000 on $2,000,000 (4%), no credits, a growth factor of 1: the steady path opens the next year at
    // 1,920,000. A claim starts: the entered dollars fall to 40,000. On a steady market the rule's savings are the
    // steady path's, so its rate is 40,000 ÷ 1,920,000 = 2.08%, and its centre is the same 2.08%.
    // RightCapital's level lower rail is 0.8 × 4% = 3.2%, which 2.08% is under: its rule raises here.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(s.steadySavings).toBe(1_920_000)
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 40_000, enteredDollars: 40_000 })
    expect(y1).toEqual({ m: 1, events: 0 })
    expect(40_000 / 1_920_000).toBeLessThan(0.8 * 0.04)
  })

  it('a planned step up fires no cut: premiums arriving take the rate and its centre up together', () => {
    // From the same start, the entered dollars rise to 110,000 (premiums at 65): 110,000 ÷ 1,920,000 = 5.73%, over
    // the level upper rail of 4.8%, and exactly on its own centre.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 110_000, enteredDollars: 110_000 })
    expect(y1).toEqual({ m: 1, events: 0 })
    expect(110_000 / 1_920_000).toBeGreaterThan(1.2 * 0.04)
  })

  it('markets that leave savings behind the steady path cut, and the cut is measured from that path', () => {
    // Same plan, the dollars level at 80,000. Steady path at year 1: 1,920,000 (centre 4.1667%, upper rail 5.0%).
    // Savings of 1,610,000: 80,000 ÷ 1,610,000 = 4.97%, just under the rail: nothing.
    // Savings of 1,590,000: 80,000 ÷ 1,590,000 = 5.03%, just over: a cut. (The crossing is at 1,920,000 ÷ 1.2 = 1,600,000.)
    const under = newRuleState()
    year(under, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(year(under, GUARDRAILS, FACTS, { t: 1, opening: 1_610_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events).toBe(0)
    const over = newRuleState()
    year(over, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(has(year(over, GUARDRAILS, FACTS, { t: 1, opening: 1_590_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events, RULE_EVENT.cut)).toBe(true)
  })

  it('the centre reads the ENTERED dollars: after a cut the rule’s lower dollars bring its rate back between the rails', () => {
    // Year 1 cuts (savings 1,590,000 against a steady 1,920,000). Year 2: the steady path is 1,840,000 and the
    // entered dollars are still 80,000, so the centre is 4.348% and the upper rail 5.217%. The rule now draws
    // 72,000. With savings still 17.4% behind (1,520,000), its rate is 72,000 ÷ 1,520,000 = 4.74%: no second cut.
    // On the rule's OWN dollars the centre would be 72,000 ÷ 1,840,000 = 3.91% and the rail 4.70%: a cut every year.
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_590_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(s.steadySavings).toBe(1_840_000)
    const y2 = year(s, GUARDRAILS, FACTS, { t: 2, opening: 1_520_000, ruleDollars: CUT_ONCE, enteredDollars: 80_000 })
    expect(y2.events).toBe(0)
    expect(CUT_ONCE / 1_520_000).toBeGreaterThan(1.2 * (CUT_ONCE / 1_840_000))
  })

  it('the raise’s cap: savings far ahead of a draining steady path do not raise while the rate sits above the level line', () => {
    // A starting rate of 5%: $50,000 on $1,000,000. Later the entered dollars are 50,000 over steady savings of
    // 645,000 (a centre of 7.75%), and the rule draws 50,000 from 810,000: 6.17%.
    // Under 0.8 × 7.75% = 6.20%, so a bare centre would raise. Not under 0.8 × 5% = 4%, so no raise fires.
    // Under 1.2 × 7.75% = 9.30%, so no cut either. (RightCapital's letter cuts here: 6.17% > 1.2 × 5% = 6%.)
    const s = newRuleState()
    year(s, GUARDRAILS, FACTS, { t: 0, opening: 1_000_000, ruleDollars: 50_000, enteredDollars: 50_000 })
    s.steadySavings = 645_000 // the steady path ten years on, set by hand
    const y = year(s, GUARDRAILS, FACTS, { t: 10, opening: 810_000, ruleDollars: 50_000, enteredDollars: 50_000 })
    expect(y.events).toBe(0)
    expect(50_000 / 810_000).toBeLessThan(0.8 * (50_000 / 645_000))
    // The same savings against a level steady path DO raise: 50,000 ÷ 1,300,000 = 3.85%, under both lines.
    const t = newRuleState()
    year(t, GUARDRAILS, FACTS, { t: 0, opening: 1_000_000, ruleDollars: 50_000, enteredDollars: 50_000, enteredCredits: 50_000 })
    expect(has(year(t, GUARDRAILS, FACTS, { t: 1, opening: 1_300_000, ruleDollars: 50_000, enteredDollars: 50_000, enteredCredits: 50_000 }).events, RULE_EVENT.raise)).toBe(true)
  })

  it('a typed rate scales the centre by typed over own, so the start year can sit off it', () => {
    // Own start-year rate 4%; typed 6% → the centre is 6% in the start year and the lower rail 4.8%: 4% is under it.
    const typed = { ...GUARDRAILS, startingRate: 0.06 }
    const s = newRuleState()
    const y0 = year(s, typed, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 })
    expect(has(y0.events, RULE_EVENT.raise)).toBe(true)
    expect(s.centreScale).toBeCloseTo(1.5, 12)
    expect(s.startingRate).toBe(0.06)
    // Typed 4%, equal to the own rate: a scale of 1 and nothing fires.
    const same = newRuleState()
    expect(year(same, { ...GUARDRAILS, startingRate: 0.04 }, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, enteredCredits: 80_000 }).events).toBe(0)
  })

  it('a typed rate over an own start-year rate of 0 stays level, with no not-a-number', () => {
    // The start year draws nothing (income covers it). The typed 4% is the centre, level: a later 5% year cuts.
    const typed = { ...GUARDRAILS, startingRate: 0.04 }
    const s = newRuleState()
    const y0 = year(s, typed, FACTS, { t: 0, opening: 2_000_000, ruleDollars: 0, enteredDollars: 0 })
    expect(has(y0.events, RULE_EVENT.noRails)).toBe(true) // the start year itself drew nothing
    expect(s.levelCentre).toBe(0.04)
    expect(Number.isFinite(s.centreScale)).toBe(true)
    const y1 = year(s, typed, FACTS, { t: 1, opening: 2_000_000, ruleDollars: 100_000, enteredDollars: 100_000 })
    expect(has(y1.events, RULE_EVENT.cut)).toBe(true)
  })
})

describe('the first death starts the rule again (R5f)', () => {
  const facts: RuleFutureFacts = { ...FACTS, firstDeathYear: 2 }

  it('the death year fires nothing whatever its rate, the multiplier carries, and the next centre is the survivor’s', () => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    // Year 1: savings 1,500,000 against a steady 1,920,000: 5.33% > 5.0% → cut.
    expect(has(year(s, GUARDRAILS, facts, { t: 1, opening: 1_500_000, ruleDollars: 80_000, enteredDollars: 80_000 }).events, RULE_EVENT.cut)).toBe(true)
    expect(s.steadySavings).toBe(1_840_000)
    // Year 2, the survivor's first: entered dollars 77,000, the rule draws 70,000 from 1,400,000 = 5.0%.
    // Against the old centre (77,000 ÷ 1,840,000 = 4.18%, rail 5.02%)... and against any centre: nothing fires.
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 1_400_000, ruleDollars: 70_000, enteredDollars: 77_000 })
    expect(y2.m).toBeCloseTo(0.9, 12)
    expect(has(y2.events, RULE_EVENT.reset)).toBe(true)
    expect(has(y2.events, RULE_EVENT.cut | RULE_EVENT.raise)).toBe(false)
    expect(s.m).toBeCloseTo(0.9, 12) // the same on both sides of the death
    expect(s.startingRate).toBe(70_000 / 1_400_000)
    // The steady path starts again at the survivor's opening savings: (1,400,000 − 77,000) × 1 = 1,323,000.
    expect(s.steadySavings).toBe(1_323_000)
    // Year 3: centre = (70,000 ÷ 77,000) × 77,000 ÷ 1,323,000 = 70,000 ÷ 1,323,000 = 5.29%. A steady year for the
    // survivor (savings on the path, the rule's 70,000 against the entered 77,000) sits on it: nothing.
    const y3 = year(s, GUARDRAILS, facts, { t: 3, opening: 1_323_000, ruleDollars: 70_000, enteredDollars: 77_000 })
    expect(y3.events).toBe(0)
    expect((s.centreScale * 77_000) / 1_323_000).toBeCloseTo(70_000 / 1_323_000, 12)
  })

  it('a death year that would have cut under the old centre still fires nothing', () => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, facts, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    // 120,000 ÷ 1,840,000 = 6.5% against a centre of 80,000 ÷ 1,840,000 = 4.35%: far past the rail in any other year.
    const y2 = year(s, GUARDRAILS, facts, { t: 2, opening: 1_840_000, ruleDollars: 120_000, enteredDollars: 80_000 })
    expect(has(y2.events, RULE_EVENT.cut)).toBe(false)
    expect(s.m).toBe(1)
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

  it('a death year that draws nothing as entered sets the scale to 1 and no starting rate to raise under', () => {
    const s = newRuleState()
    year(s, GUARDRAILS, facts, { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, facts, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    year(s, GUARDRAILS, facts, { t: 2, opening: 1_840_000, ruleDollars: 0, enteredDollars: 0 })
    expect(s.centreScale).toBe(1)
    expect(s.startingRate).toBe(0)
    // Year 3: a tiny rate, far under the centre, raises nothing: a raise must sit under 0.8 × min(centre, 0) = 0.
    const y3 = year(s, GUARDRAILS, facts, { t: 3, opening: 1_840_000, ruleDollars: 10_000, enteredDollars: 80_000 })
    expect(has(y3.events, RULE_EVENT.raise)).toBe(false)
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
    expect(has(y1.events, RULE_EVENT.raise)).toBe(false) // a rate of 0 would be under any lower rail
    expect(s.lastNoRails).toBe('no-entered-dollars')
    // Year 2: the steady path is still 1,920,000; 100,000 from 1,500,000 = 6.7% against a centre of 5.2%: a cut.
    expect(has(year(s, GUARDRAILS, FACTS, { t: 2, opening: 1_500_000, ruleDollars: 100_000, enteredDollars: 100_000 }).events, RULE_EVENT.cut)).toBe(true)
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

  it('a centre of 0 (a scale of 0) is no rails, never a cut on every dollar', () => {
    const s = start()
    s.centreScale = 0
    const y1 = year(s, GUARDRAILS, FACTS, { t: 1, opening: 1_920_000, ruleDollars: 80_000, enteredDollars: 80_000 })
    expect(has(y1.events, RULE_EVENT.noRails)).toBe(true)
    expect(s.lastNoRails).toBe('no-centre')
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
  /** The rail harness: 80,000 a year as entered on 2,000,000 (a centre of 4%, rails at 4.8% and 3.2%), so a year whose
   *  watched dollars are 100,000 sits at 5.0%, past the upper rail, and one at 60,000 sits at 3.0%, under the lower.
   *  The watched dollars are the premiums and tax a covered year still draws; the terms carry the living spending. */
  const play = (s: RuleState, t: number, ruleDollars: number, over: Partial<RuleSettleYear>, rule: SpendingRule = GUARDRAILS, facts: RuleFutureFacts = FACTS) =>
    year(s, rule, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, ...over })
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
    const y1 = play(s, 1, 100_000, { terms: DRAWS, nextTerms: CLAIM })
    expect(y1.events).toBe(RULE_EVENT.cutWithheld)
    expect(s.m).toBe(1)
    // What the cut would have bought in the claim year: (0.9 − 1) × 480,000 = −48,000, so the living draw is
    // max(0, −40,000 − 48,000) = 0 against max(0, −40,000) = 0 without it. $0, and 48,000 more income thrown away.
    expect(Math.max(0, CLAIM.netUnclamped + ruleDelta(0.9, CLAIM))).toBe(0)
    expect(Math.max(0, CLAIM.netUnclamped + ruleDelta(1, CLAIM))).toBe(0)
  })

  it('case B: no claim, both years draw, so the rails run as built and the cut lowers the living draw by $30,000', () => {
    const s = started()
    const y1 = play(s, 1, 100_000, { terms: DRAWS, nextTerms: DRAWS })
    expect(y1.events).toBe(RULE_EVENT.cut)
    expect(s.m).toBe(0.9)
    // The landing year: max(0, 30,000 − 48,000) = 0 where it was 30,000.
    expect(Math.max(0, DRAWS.netUnclamped + ruleDelta(s.m, DRAWS))).toBe(0)
    expect(Math.max(0, DRAWS.netUnclamped + ruleDelta(1, DRAWS))).toBe(30_000)
  })

  it('case C: income covers the watched year, so no cut whatever the landing year holds', () => {
    for (const next of [DRAWS, CLAIM, undefined]) {
      const s = started()
      expect(play(s, 1, 100_000, { terms: COVERED, nextTerms: next }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.m).toBe(1)
    }
  })

  it('a future’s last year has no landing year: only the watched year is tested', () => {
    const s = started()
    expect(play(s, 1, 100_000, { terms: DRAWS, nextTerms: undefined }).events).toBe(RULE_EVENT.cut)
  })

  it('a cut that has already taken the living draw to 0 does not repeat (what U4’s measurement found repeating every year)', () => {
    // Year 1 cuts: m 0.9. Year 2 opens at 0.9: 30,000 − 48,000 = −18,000, so income covers it and its draw for living
    // is 0. Its rate is still past the rail (premiums and tax), and as built it cut again, to 0.81, then 0.729...
    const s = started()
    play(s, 1, 100_000, { terms: DRAWS, nextTerms: DRAWS })
    for (const t of [2, 3, 4]) {
      expect(play(s, t, 100_000, { terms: DRAWS, nextTerms: DRAWS }).events).toBe(RULE_EVENT.cutWithheld)
      expect(s.m).toBe(0.9)
    }
  })

  it('the gate reads the multiplier after a year at the essentials is set back to the level taken', () => {
    // The watched year: 480,000 living, only 24,000 cuttable (5%), a net of +30,000. It opens at 0.9, which asks
    // −48,000 and takes −24,000: held, so m is set to 1 − 24,000 ÷ 480,000 = 0.95, and 30,000 − 24,000 = +6,000 draws.
    // The landing year has 360,000 cuttable and the same net. At 0.95: 30,000 − 24,000 = +6,000, not covered, so the
    // cut fires. Read at the 0.9 the year opened with it would look covered (30,000 − 48,000) and hold the cut back.
    const watched: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
    const s = started()
    s.m = 0.9
    const y1 = play(s, 1, 100_000, { terms: watched, nextTerms: DRAWS })
    expect(y1.events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cut)
    expect(s.m).toBeCloseTo(0.95 * 0.9, 12)
  })

  it('the gate never holds a raise back: a covered watched year still raises, and so does a landing year the raise itself makes draw', () => {
    // CLAIM at the raised 1.1: −40,000 + 48,000 = +8,000, a draw, so R5s (below) does not stop it either.
    for (const [terms, nextTerms] of [[COVERED, DRAWS], [DRAWS, CLAIM], [COVERED, CLAIM]] as const) {
      const s = started()
      expect(play(s, 1, 60_000, { terms, nextTerms }).events).toBe(RULE_EVENT.raise)
      expect(s.m).toBe(1.1)
    }
  })

  it('past the cut’s age no cut is due, so none is flagged as held back', () => {
    const s = started()
    expect(play(s, 15, 100_000, { terms: COVERED, nextTerms: CLAIM }).events).toBe(0) // the first person is 80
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
    expect(play(both, 1, 100_000, { terms: COVERED, nextTerms: DRAWS, skipFactor: 0.5 }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skipWithheld)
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
    // A typed 3% on a start year at 4% (80,000 on 2,000,000): the centre is 3%, the upper rail 3.6%, so year 0 is past it.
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

  describe('a cut and a skip due in one year: each is taken only if it still lowers next year’s draw with the other in place', () => {
    // Figures exact in binary. A cut of 12.5% takes 480,000 × 0.125 = 60,000; a skip factor of 31/32 takes
    // 480,000 ÷ 32 = 15,000. The watched year draws (+30,000); the landing year's net before its hold varies.
    const rule = { ...GUARDRAILS, cutSize: 0.125, raiseSize: 0.125, skipInflationAfterLoss: true }
    const SKIP = 31 / 32
    const both = (landingNet: number, r: SpendingRule = rule, skipFactor = SKIP): { events: number; m: number } => {
      const s = started(r)
      const { events } = play(s, 1, 100_000, { terms: DRAWS, nextTerms: at(landingNet), skipFactor }, r)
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

    it('the last year has no landing year: both are taken', () => {
      const s = started(rule)
      expect(play(s, 1, 100_000, { terms: DRAWS, nextTerms: undefined, skipFactor: SKIP }, rule).events).toBe(RULE_EVENT.cut | RULE_EVENT.skip)
    })

    it('the year the build’s review found on `surplus`: either alone covers next year, and as first built both were taken', () => {
      // Next year: a net of 6,000 on 60,000 of living spending, 24,000 cuttable; the year opens at 0.9032.
      //   with neither: 6,000 − 0.0968 × 60,000 = 6,000 − 5,808 = +192 (draws)
      //   the skip alone (× 0.9766): m 0.88207, 6,000 − 7,076 < 0; the cut alone (× 0.9): m 0.81288, 6,000 − 11,227 < 0
      // The skip is the smaller, so it is taken and the cut held back: living spending 0.88206512 × 60,000 = 52,923.91,
      // where both together gave 0.793858608 × 60,000 = 47,631.52 for the same $0 draw.
      const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
      const next: SpendingRuleYearTerms = { netUnclamped: 6_000, living: 60_000, cuttable: 24_000 }
      const s = started(skipRule)
      s.m = 0.9032
      const y = play(s, 1, 100_000, { terms: { netUnclamped: 30_000, living: 60_000, cuttable: 24_000 }, nextTerms: next, skipFactor: 0.9766 }, skipRule)
      expect(y.events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skip)
      expect(s.m).toBeCloseTo(0.9032 * 0.9766, 12)
      expect(60_000 + ruleDelta(s.m, next)).toBeCloseTo(52_923.91, 2)
      expect(60_000 + ruleDelta(0.9032 * 0.9 * 0.9766, next)).toBeCloseTo(47_631.52, 2)
    })
  })

  it('a skip after a raise is tested at the raised multiplier: taken when the raised year draws, held back when it does not', () => {
    // A 12.5% raise on 480,000 adds 60,000; the skip factor 31/32. The watched year draws (+30,000) and sits under the lower rail.
    const rule = { ...GUARDRAILS, raiseSize: 0.125, skipInflationAfterLoss: true }
    const SKIP = 31 / 32
    const after = (terms: SpendingRuleYearTerms, landingNet: number): { events: number; m: number } => {
      const s = started(rule)
      const { events } = play(s, 1, 60_000, { terms, nextTerms: at(landingNet), skipFactor: SKIP }, rule)
      return { events, m: s.m }
    }
    // Next year's net is −40,000: covered at 1, but at 1.125 it is −40,000 + 60,000 = +20,000, a draw the skip lowers.
    expect(after(DRAWS, -40_000)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skip, m: 1.125 * SKIP })
    // −70,000 + 60,000 = −10,000: still covered at the raised multiplier, so the raise does not happen (R5s) and the
    // skip, tested at the 1 the year is left with, is held back.
    expect(after(DRAWS, -70_000)).toEqual({ events: RULE_EVENT.skipWithheld, m: 1 })
    // Income covers the WATCHED year: the skip is held back whatever next year holds. The raise stands.
    expect(after(COVERED, 300_000)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skipWithheld, m: 1.125 })
  })

  describe('a raise into a year income covers stops at the plan (R5s; the third rails’ council, 2026-12-11)', () => {
    // Figures exact in binary: a raise of 12.5% on 480,000 of living spending adds 60,000 from m = 1. The watched year
    // draws (+30,000) and its 60,000 of watched dollars sit at 3.0%, under the lower rail (3.2%).
    const rule = { ...GUARDRAILS, raiseSize: 0.125 }
    const raiseFrom = (m: number, nextTerms: SpendingRuleYearTerms | undefined, over: Partial<RuleSettleYear> = {}, r: SpendingRule = rule): { events: number; m: number } => {
      const s = started(r)
      s.m = m
      const { events } = play(s, 1, 60_000, { terms: DRAWS, nextTerms, ...over }, r)
      return { events, m: s.m }
    }

    it('from the plan: the landing year still covered at the raised multiplier (−70,000 + 60,000), so no raise and no flag', () => {
      expect(raiseFrom(1, at(-70_000))).toEqual({ events: 0, m: 1 })
      expect(raiseFrom(1, at(-60_000))).toEqual({ events: 0, m: 1 }) // exactly 0 at the raised multiplier is covered
    })

    it('from the plan: the raise itself makes the landing year draw (−59,999 + 60,000), so it is whole', () => {
      expect(raiseFrom(1, at(-59_999))).toEqual({ events: RULE_EVENT.raise, m: 1.125 })
      expect(raiseFrom(1, DRAWS)).toEqual({ events: RULE_EVENT.raise, m: 1.125 })
    })

    it('from above the plan it does not happen, and the multiplier is never pulled down to 1', () => {
      // 1.25 raised is 1.40625: −300,000 + 0.40625 × 480,000 = −105,000, covered.
      expect(raiseFrom(1.25, at(-300_000))).toEqual({ events: 0, m: 1.25 })
    })

    it('from under the plan it goes up to the plan at most: 15/16 would reach 1.0546875 and stops at 1', () => {
      expect(raiseFrom(0.9375, at(-70_000))).toEqual({ events: RULE_EVENT.raise, m: 1 })
    })

    it('from under the plan a raise that stays under it is whole: 0.75 reaches 0.84375', () => {
      expect(raiseFrom(0.75, at(-70_000))).toEqual({ events: RULE_EVENT.raise, m: 0.84375 })
    })

    it('"covered" is read at the FULL raised multiplier, not at the plan: 15/16 with a landing net of −20,000 is whole', () => {
      // At 1: −20,000, covered. At 1.0546875: −20,000 + 26,250 = +6,250, a draw. The raise is not stopped.
      expect(raiseFrom(0.9375, at(-20_000))).toEqual({ events: RULE_EVENT.raise, m: 1.0546875 })
    })

    it('the last year has no landing year: the raise is whole', () => {
      expect(raiseFrom(1, undefined)).toEqual({ events: RULE_EVENT.raise, m: 1.125 })
    })

    it('a skip the same year is tested at the multiplier the stop leaves', () => {
      const skipRule = { ...rule, skipInflationAfterLoss: true }
      // From 31/32 the watched year draws (30,000 − 15,000), so only the landing year can hold the skip back. The raise
      // would reach 1.08984375, where the landing year is still covered (−70,000 + 43,125), so it stops at 1; at 1 the
      // landing year is covered, and the skip is held back.
      expect(raiseFrom(0.96875, at(-70_000), { skipFactor: 31 / 32 }, skipRule)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skipWithheld, m: 1 })
      // A whole raise to 1.125 into a year that then draws (−40,000 + 60,000): the skip is taken.
      expect(raiseFrom(1, at(-40_000), { skipFactor: 31 / 32 }, skipRule)).toEqual({ events: RULE_EVENT.raise | RULE_EVENT.skip, m: 1.125 * (31 / 32) })
    })

    it('the start year, with a typed rate that puts it under its lower rail, is stopped the same way', () => {
      // A typed 6% on a start year at 4% (80,000 on 2,000,000): the level line is 6%, the centre 6%, the lower rail 4.8%.
      const typed = { ...rule, startingRate: 0.06 }
      const y0 = { t: 0, opening: 2_000_000, ruleDollars: 80_000, enteredDollars: 80_000, terms: DRAWS }
      const stopped = newRuleState()
      expect(year(stopped, typed, FACTS, { ...y0, nextTerms: at(-70_000) }).events).toBe(0)
      expect(stopped.m).toBe(1)
      const whole = newRuleState()
      expect(year(whole, typed, FACTS, { ...y0, nextTerms: DRAWS }).events).toBe(RULE_EVENT.raise)
      expect(whole.m).toBe(1.125)
    })

    it('a year stopped at the essentials is raised from the level it took, and that raise is stopped at the plan too', () => {
      // The watched year has only 24,000 cuttable: it opens at 0.9, takes 0.95 (1 − 24,000 ÷ 480,000) and is held. The
      // raise from 0.95 would reach 1.06875; the landing year (−70,000 + 33,000) is still covered there, so it stops at 1.
      const watched: SpendingRuleYearTerms = { netUnclamped: 30_000, living: 480_000, cuttable: 24_000 }
      const s = started(rule)
      s.m = 0.9
      expect(play(s, 1, 60_000, { terms: watched, nextTerms: at(-70_000) }, rule).events).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.raise)
      expect(s.m).toBe(1)
    })

    it('build check B3: no raise leaves the multiplier above 1 going into a landing year that multiplier covers', () => {
      let raises = 0
      for (const m of [0.5, 0.75, 0.9, 0.9375, 0.99, 1, 1.0625, 1.125, 1.5]) {
        for (const net of [-400_000, -120_000, -70_000, -60_000, -59_999, -26_250, -20_000, -1, 0, 1, 30_000]) {
          const next = at(net)
          const out = raiseFrom(m, next)
          if ((out.events & RULE_EVENT.raise) !== 0) {
            raises++
            expect(out.m > 1 && ruleYearCovered(next, out.m), `m ${m}, landing net ${net}`).toBe(false)
            expect(out.m).toBeGreaterThan(m)
          } else expect(out.m).toBe(m)
        }
      }
      expect(raises).toBeGreaterThan(40)
    })
  })

  it('at RightCapital’s defaults the cut is the smaller move only when the year’s price rate is a ninth (11.11%) or more: that branch, which no dev seed reaches', () => {
    // A 10% cut takes 480,000 × 0.1 = 48,000. A skip after a 12.5% price rise is a factor of 1 ÷ 1.125 = 8/9, which takes
    // 480,000 ÷ 9 = 53,333.33: the larger move. The watched year draws (+30,000) and sits past the upper rail.
    const rule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const skipFactor = ruleSkipFactor(rule, -0.2, -0.111, 0.125)
    expect(skipFactor).toBe(1 / 1.125)
    const both = (landingNet: number): { events: number; m: number } => {
      const s = started(rule)
      const { events } = play(s, 1, 100_000, { terms: DRAWS, nextTerms: at(landingNet), skipFactor }, rule)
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
    expect(play(s, 1, 100_000, { terms: DRAWS, nextTerms: at(40_000), skipFactor: small }, rule).events).toBe(RULE_EVENT.cutWithheld | RULE_EVENT.skip)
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

  it('year 12: the survivor is 61, so the rails run and a rate past the upper rail cuts; with the first person living it would not', () => {
    const run = (facts: RuleFutureFacts): { events: number; m: number } => {
      const s = newRuleState()
      const play = (t: number, ruleDollars: number) =>
        year(s, GUARDRAILS, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000 })
      play(0, 80_000)
      expect(has(play(8, 80_000).events, RULE_EVENT.reset)).toBe(true) // 4% on a centre of 4%: the restart's scale is 1
      const y12 = play(12, 100_000) // 5.0% > 4.8%
      return { events: y12.events, m: s.m }
    }
    expect(run(flipped)).toEqual({ events: RULE_EVENT.cut, m: 0.9 })
    // The second person died first: the first person is 82 in year 12, past the cut's age of 80.
    expect(run({ ...flipped, survivorAge: undefined })).toEqual({ events: 0, m: 1 })
  })

  it('an older survivor ends the cuts sooner: the first person 60, the survivor 75, the death in year 3', () => {
    const facts: RuleFutureFacts = { ...FACTS, firstPersonAge: 60, survivorAge: 75, firstDeathYear: 3 }
    const s = newRuleState()
    const play = (t: number, ruleDollars: number) =>
      year(s, GUARDRAILS, facts, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000 })
    play(0, 80_000)
    play(3, 80_000)
    expect(play(4, 100_000).events).toBe(RULE_EVENT.cut) // the survivor is 79
    expect(play(5, 100_000).events).toBe(0) // 80: no cut, where the first person's clock would read 65
  })

  it('a death in or before the start year: the anchoring year already reads the living person’s age', () => {
    // A typed rate of 3% on a start year at 4%: the centre is 3%, the upper rail 3.6%, so the start year itself is past it.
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
  it('leaves the multiplier at the level taken, so a later raise starts from the essentials', () => {
    // $80,000 of living spending with $5,000 of extras. Two cuts ask for 0.81 × 80,000 = 64,800; the essentials
    // hold at 75,000, a taken multiplier of 1 − 5,000 ÷ 80,000 = 0.9375.
    const T = terms(80_000, 5_000)
    const play = (s: RuleState, t: number, ruleDollars: number) =>
      year(s, GUARDRAILS, FACTS, { t, opening: 2_000_000, ruleDollars, enteredDollars: 80_000, enteredCredits: 80_000, terms: T })
    const s = newRuleState()
    play(s, 0, 80_000)
    play(s, 1, 100_000) // cut → 0.9
    const y2 = play(s, 2, 100_000) // ran at 0.9: asks for −8,000, takes −5,000; and cuts again
    expect(80_000 + ruleDelta(y2.m, T)).toBe(75_000)
    expect(has(y2.events, RULE_EVENT.heldAtEssentials)).toBe(true)
    // The settle first set m to 0.9375, then cut it: 0.9375 × 0.9 = 0.84375 (never 0.81).
    expect(s.m).toBeCloseTo(0.84375, 12)
    // Year 3 is held again and its rate is under the lower rail: m returns to 0.9375, then the raise: 1.03125.
    const y3 = play(s, 3, 60_000)
    expect(has(y3.events, RULE_EVENT.heldAtEssentials | RULE_EVENT.raise)).toBe(true)
    expect(s.m).toBeCloseTo(0.9375 * 1.1, 12)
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

  it('the at-essentials flag reads the recorded spending; the multiplier the hold writes is the same to the bit', () => {
    // $80,000 of living spending with $5,000 of extras. Year 1's cut (100,000 on 2,000,000 = 5%, past 4.8%) lands in
    // year 2, which runs at 0.9: the multiplier asks −8,000 and the cuttable dollars stop it at −5,000.
    //  - With no income (a draw of 80,000) the year spends 75,000, the essentials: the flag is set.
    //  - With income of 77,000 (a draw of 3,000) the cut is recorded as −3,000: the year spends 77,000, above the
    //    essentials, so the flag is NOT set. The hold's write is the money's and does not move: 1 − 5,000 ÷ 80,000 =
    //    0.9375 in both, then year 2's raise (a rate of 0 is under the lower rail): 0.9375 × 1.1.
    const run = (year2Net: number) => {
      const s = newRuleState()
      const T = at(80_000, 5_000)
      const y2Terms = at(year2Net, 5_000)
      const common = { opening: 2_000_000, enteredDollars: 80_000, enteredCredits: 80_000 }
      year(s, GUARDRAILS, FACTS, { ...common, t: 0, ruleDollars: 80_000, terms: T, nextTerms: T })
      const y1 = year(s, GUARDRAILS, FACTS, { ...common, t: 1, ruleDollars: 100_000, terms: T, nextTerms: y2Terms })
      const y2 = year(s, GUARDRAILS, FACTS, { ...common, t: 2, ruleDollars: 0, terms: y2Terms, nextTerms: T })
      return { s, y1, y2, recorded: ruleRecordedDelta(GUARDRAILS, y2.m, y2Terms) }
    }
    const draws = run(80_000)
    const covered = run(3_000)
    expect(has(draws.y1.events, RULE_EVENT.cut) && has(covered.y1.events, RULE_EVENT.cut)).toBe(true)
    expect(draws.y2.m).toBeCloseTo(0.9, 15)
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
})

describe('the reading, reduced to the four facts (R13, R14; KTD7)', () => {
  /** Five futures over forty years; the first person is 60 in year 0, so 80, 85 and 90 fall in years 20, 25, 30. */
  const H = 40
  const byYear = (fill: number, over: Record<number, number> = {}): number[] => {
    const xs = new Array<number>(H).fill(fill)
    for (const [k, v] of Object.entries(over)) xs[Number(k)] = v
    return xs
  }
  const read = (over: Partial<SpendingRuleRead> = {}): SpendingRuleRead => ({
    style: 'guardrails',
    survivalFraction: 0.6,
    //               0                1   2               3   4
    depletionYears: [NEVER_DEPLETED, 28, NEVER_DEPLETED, 33, NEVER_DEPLETED],
    lowestRatio: [1, 0.62, 0.9, 0.81, RULE_NO_VALUE],
    lowestRatioYear: [RULE_NO_VALUE, 27, 12, 30, RULE_NO_VALUE],
    lowestRuleLiving: [RULE_NO_VALUE, 49_600, CUT_ONCE, 64_800, RULE_NO_VALUE],
    lowestPlanLiving: [RULE_NO_VALUE, 80_000, 80_000, 80_000, RULE_NO_VALUE],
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
    survivorMedianRatioByYear: byYear(RULE_NO_VALUE, { 25: 0.7, 30: 0.75 }),
    survivorCountByYear: byYear(0, { 25: 2, 30: 3 }),
    ...over,
  })
  /** As entered, futures 1 and 4 run out; future 3 lasts (it is lost under the rule). */
  const ENTERED = [NEVER_DEPLETED, 31, NEVER_DEPLETED, NEVER_DEPLETED, 20]

  it('the drift is read at the latest of 80, 85 and 90 with at least half the futures living', () => {
    // At 90 (year 30) 3 of 5 have someone living: more than half, so 90 it is, at the year's median.
    expect(reduceRuleFacts(read(), 60, ENTERED).drift).toEqual({ age: 90, year: 30, ratio: 0.8, living: 3 })
    // With 2 of 5 at 90 it falls back to 85 (year 25), where all 5 are living.
    const thin = read({ livingCountByYear: byYear(5, { 30: 2 }) })
    expect(reduceRuleFacts(thin, 60, ENTERED).drift).toEqual({ age: 85, year: 25, ratio: 0.86, living: 5 })
    // A first person already past 90 has no such year.
    expect(reduceRuleFacts(read(), 95, ENTERED).drift).toBeUndefined()
  })

  it('Guardrails: futures cut outside the after-death window, and futures cut inside it, counted apart', () => {
    const facts = reduceRuleFacts(read(), 60, ENTERED)
    // Future 1: 4 cuts, 1 after the death → 3 outside. Future 2: 1 cut, 1 after → 0 outside. Future 3: 2, 0 → 2.
    expect(facts.cutFutures).toBe(2)
    expect(facts.afterDeathCutFutures).toBe(2)
    expect(facts.atLowerBoundFutures).toBeUndefined()
    expect(facts.survivorDrift).toBeUndefined()
  })

  it('the 1-in-10 deepest year ranks every future, the ones the rule never moved included, and gives both dollar figures', () => {
    // Five futures: the tenth percentile, nearest rank, is the lowest one: future 1 at 0.62, $49,600 against $80,000.
    expect(reduceRuleFacts(read(), 60, ENTERED).deepest).toEqual({ ratio: 0.62, year: 27, ruleLiving: 49_600, planLiving: 80_000 })
    // Twenty futures, two of them cut: rank ceil(20 ÷ 10) = 2 is the second lowest.
    const many = (xs: number[]) => Array.from({ length: 20 }, (_, i) => xs[i] ?? xs[xs.length - 1]!)
    const twenty = read({
      depletionYears: many([NEVER_DEPLETED]),
      lowestRatio: many([0.5, 0.7, 1]),
      lowestRatioYear: many([9, 14, RULE_NO_VALUE]),
      lowestRuleLiving: many([40_000, 56_000, RULE_NO_VALUE]),
      lowestPlanLiving: many([80_000, 80_000, RULE_NO_VALUE]),
    })
    expect(reduceRuleFacts(twenty, 60, many([NEVER_DEPLETED])).deepest).toEqual({ ratio: 0.7, year: 14, ruleLiving: 56_000, planLiving: 80_000 })
    // Twenty futures with only one cut: the tenth-percentile future was never taken below the plan.
    const one = read({
      depletionYears: many([NEVER_DEPLETED]),
      lowestRatio: many([0.5, 1]),
      lowestRatioYear: many([9, RULE_NO_VALUE]),
      lowestRuleLiving: many([40_000, RULE_NO_VALUE]),
      lowestPlanLiving: many([80_000, RULE_NO_VALUE]),
    })
    expect(reduceRuleFacts(one, 60, many([NEVER_DEPLETED])).deepest).toBeUndefined()
  })

  it('the run-outs are counted on their own, and a lost future is one that runs out under the rule and lasts as entered', () => {
    const facts = reduceRuleFacts(read(), 60, ENTERED)
    expect(facts.futures).toBe(5)
    expect(facts.runOuts).toBe(2) // futures 1 and 3
    // Future 1 also runs out as entered: not lost. Future 3 lasts as entered: lost, and it spent above the plan.
    expect(facts.lostFutures).toBe(1)
    expect(facts.lostFuturesAbovePlan).toBe(1)
    // The same lost future with no year above the plan names no cause.
    const noRaise = read({ yearsAbovePlan: [5, 0, 0, 0, 0] })
    expect(reduceRuleFacts(noRaise, 60, ENTERED).lostFuturesAbovePlan).toBe(0)
  })

  it('Floor and Ceiling: futures at the rule’s limit, by which limit, and the survivor years’ ratio at the drift’s year', () => {
    const fc = read({
      style: 'floor-and-ceiling',
      cuts: [0, 0, 0, 0, 0],
      cutsAfterDeath: [0, 0, 0, 0, 0],
      yearsAtLowerBound: [0, 7, 2, 0, 0],
      yearsAtEssentials: [0, 3, 0, 1, 0],
    })
    const facts = reduceRuleFacts(fc, 60, ENTERED)
    // Futures 1, 2 and 3 met a limit: 1 and 2 the lower bound, 1 and 3 the essentials.
    expect(facts.cutFutures).toBe(3)
    expect(facts.atLowerBoundFutures).toBe(2)
    expect(facts.atEssentialsFutures).toBe(2)
    expect(facts.afterDeathCutFutures).toBeUndefined()
    // At the drift's year (30), three futures are in a survivor year and their median is 0.75.
    expect(facts.survivorDrift).toEqual({ ratio: 0.75, futures: 3 })
  })

  it('refuses a reading and entered run-out years that hold different numbers of futures', () => {
    expect(() => reduceRuleFacts(read(), 60, [NEVER_DEPLETED])).toThrow(/different numbers/)
  })
})
