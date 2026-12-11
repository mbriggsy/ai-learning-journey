/**
 * Map gap 9's U2: the spending rule's pass through both year loops, and its result (`Distribution.rule`;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD2 to KTD7, R3, R15, R16, R25 to R28).
 *
 * ORACLES (DND 012, the plan's R27): RightCapital's own worked figures for Floor and Ceiling, arithmetic worked by
 * hand in each test's comment, and the plan's identities (a run with a rule leaves the entered and essentials passes
 * exactly as they are without one; a rule whose every step is 0 reads the entered pass exactly). No expected figure is
 * read from the engine. Byte identity is compared vector by vector (insight 093), never on a total.
 */
import { afterEach, describe, it, expect, vi } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { runDecumulation, type DecumulationResult } from '@engine/decumulation'
import { bandPercentile, buildDraws, ruleFutureFacts, simulate, validateParams, type PersonOffsets, type SimOutput } from '@engine/simulate'
import { runTaxAwareDecumulation, type Household } from '@engine/taxOverlay'
import { fromWire, runEngine, ruleWireBuffers } from '@engine/engineProtocol'
import {
  RULE_EVENT,
  finishRuleReading,
  foldRuleFuture,
  foldRuleFutureUnrun,
  newRuleFutureTally,
  newRuleReadingBins,
  newRuleState,
  rulePassNet,
  rulePassSettle,
  ruleYearReturn,
  type RuleEnteredRecord,
  type RuleFutureFacts,
  type RuleFutureTally,
  type RulePass,
} from '@engine/spendingRule'
import { decisionSurfaceIdentical } from '@engine/validation/rankingStability'
import { compileBudget } from '@budget/budgetToSpending'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import {
  NEVER_DEPLETED,
  RULE_NO_VALUE,
  type Distribution,
  type MarketAssumptions,
  type OverlayParams,
  type PersonInputs,
  type SimulationParams,
  type SpendingRule,
  type SpendingRuleRead,
  type SpendingRuleReading,
  type SpendingRuleYearTerms,
} from '@shared/model'

/** $80,000 after one 10% cut. Written as the difference: the bare figure is the 2026 §415(c) ceiling, which the
 *  constants gate lets no file outside the constants module type (`constants.shape.test.ts`, single-source). */
const CUT_ONCE = 80_000 - 8_000

/** The `horizon <= 0` branch cannot be reached through valid inputs (every drawn death is at least a year out, and a
 *  fixed horizon is at least a year), so one test switches this pass-through on to send every future down it (the
 *  `allInFinitenessSeam.test.ts` precedent: a seam no live input reaches is reached through its producer's output). */
const zeroHorizon = { on: false }
vi.mock('@engine/longevity', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/longevity')>()
  return {
    ...real,
    sampleCouplePath: (...args: Parameters<typeof real.sampleCouplePath>) => {
      const path = real.sampleCouplePath(...args)
      return zeroHorizon.on ? { ...path, deathYearOffsets: path.deathYearOffsets.map(() => 0), firstDeathYear: 0, lastDeathYear: 0 } : path
    },
  }
})
afterEach(() => {
  zeroHorizon.on = false
})

/** RightCapital's Guardrails defaults (R1), the skip on. */
const GUARDRAILS: Extract<SpendingRule, { style: 'guardrails' }> = {
  style: 'guardrails',
  cutBeforeAge: 80,
  raiseBeforeAge: 80,
  cutTriggerShare: 0.2,
  raiseTriggerShare: 0.2,
  cutSize: 0.1,
  raiseSize: 0.1,
  skipInflationAfterLoss: true,
  startingRate: 'calculated',
}
/** RightCapital's Floor and Ceiling defaults (R2). */
const FLOOR_AND_CEILING: Extract<SpendingRule, { style: 'floor-and-ceiling' }> = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }

const dist = (o: SimOutput): Distribution => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}
const read = (r: SpendingRuleReading | undefined): SpendingRuleRead => {
  if (r === undefined) throw new Error('[test] the run carries no rule reading')
  if ('unread' in r) throw new Error(`[test] the rule reading is unread: ${r.reason}`)
  return r
}
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)

/** A stochastic market (the two-track battery's): real moments, no inflation figure (the spine prices none). */
const MC_MARKET: MarketAssumptions = {
  stock: { mean: 0.05, stdDev: 0.17 },
  bond: { mean: 0.018, stdDev: 0.06 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0.1,
  space: 'simple',
  returnsAreReal: true,
}
const retiree = (over: Partial<PersonInputs>): PersonInputs => ({
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 65,
  ...over,
})
/** A stressed retired couple on the overlay-free spine: sampled lives (real survivor years) and a spend high enough
 *  that a good share of futures run out, so every identity below is read on futures that both last and fail. */
const spineCouple = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 700,
  annualSpendingReal: 48,
  stockWeight: 0.5,
  people: [retiree({}), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: MC_MARKET,
  paths: 400,
  maxHorizonYears: 45,
  longevityMode: 'sampled',
  ...over,
})

/** A dev seed through the app's own builder, at fewer futures (each run here is three passes per future). */
function seed(key: keyof typeof DEV_SEEDS, paths: number): SimulationParams {
  const p = buildSpineParams(DEV_SEEDS[key])
  if (p === null || p === undefined) throw new Error(`[test] the ${String(key)} seed builds no params`)
  return { ...p, paths }
}
/** A plan with no budget holds 60% of its spending (R8's hold figure); a budget's essential lines are its own. */
const withRule = (p: SimulationParams, rule: SpendingRule): SimulationParams => ({
  ...p,
  spendingRule: p.budget === undefined ? { ...rule, holdFigureReal: 0.6 * p.annualSpendingReal } : rule,
})

// ===========================================================================
// A RUN WITH NO RULE IS UNCHANGED, AND A RULE NEVER REACHES THE OTHER PASSES (R3, R15, R26; KTD6)
// ===========================================================================
describe('with a rule present, the entered pass and the essentials pass are the run without one, vector by vector', () => {
  const OPTIONS = { bandFan: true, survivorConditioned: true, healthReadout: true } as const

  for (const [label, base, rule] of [
    ['the spine, Guardrails with the skip off', spineCouple(), { ...GUARDRAILS, skipInflationAfterLoss: false }],
    ['the spine, Floor and Ceiling', spineCouple(), FLOOR_AND_CEILING],
    ['`budget` (tax on, a budget so an essentials pass), Guardrails', seed('budget', 150), GUARDRAILS],
    ['`budget`, Floor and Ceiling', seed('budget', 150), FLOOR_AND_CEILING],
    ['`retired` (tax on, no budget: a hold figure), Guardrails', seed('retired', 150), GUARDRAILS],
    ['`inherited` (an HSA and two inherited IRAs), Guardrails', seed('inherited', 120), GUARDRAILS],
    ['`health` (pre-65 marketplace years, the survivor medical lean), Floor and Ceiling', seed('health', 120), FLOOR_AND_CEILING],
    ['`mortgage` (a loan), Guardrails', seed('mortgage', 120), GUARDRAILS],
  ] as const) {
    it(label, () => {
      const without = dist(simulate(base, 31, OPTIONS))
      const ruled = dist(simulate(withRule(base, rule), 31, OPTIONS))
      // Every vector the decision reads (survival, depletion, terminals, the eight tax-aware vectors), then the floor
      // the decision does not read, then every observation the full pass feeds: nothing but `rule` is added.
      expect(decisionSurfaceIdentical(ruled, without)).toBe(true)
      expect(ruled.floor).toEqual(without.floor)
      const { rule: reading, ...rest } = ruled
      expect(rest).toEqual(without)
      expect('rule' in without).toBe(false)
      // Presence (insight 093's moved-witness): the rule's own pass genuinely moved spending on these futures.
      const r = read(reading)
      expect(r.depletionYears).toHaveLength(base.paths)
      expect(sum(r.yearsAbovePlan) + sum(r.cuts) + sum(r.yearsAtLowerBound) + sum(r.skips)).toBeGreaterThan(0)
    })
  }

  it('the year-by-year table’s rows (one future, the full track and the essentials track) are the rows without the rule', () => {
    const base = { ...seed('budget', 1) }
    const future = { stockZ: new Array<number>(base.maxHorizonYears).fill(-0.6), bondZ: new Array<number>(base.maxHorizonYears).fill(0.2), longevityU: [0.3, 0.6] }
    for (const ledgerTrack of ['full', 'floor'] as const) {
      const without = dist(simulate(base, 5, { namedFuture: future, ledgerRows: true, ledgerTrack }))
      const ruled = dist(simulate(withRule(base, GUARDRAILS), 5, { namedFuture: future, ledgerRows: true, ledgerTrack }))
      expect(ruled.ledgerRows).toEqual(without.ledgerRows)
      expect(ruled.ledgerRows!.length).toBeGreaterThan(0)
    }
  })
})

// ===========================================================================
// THE DEGENERATE GOLDEN: a rule whose every step is 0 reads the entered pass exactly
// ===========================================================================
describe('the degenerate golden: a rule that can move nothing reads the entered pass, byte for byte', () => {
  /** Guardrails with a cut of 0, a raise of 0 and the skip off: a cut or a raise is still due, it moves nothing, so the
   *  label law flags it held back (no cut or raise flag), and `m` stays exactly 1. */
  const FLAT_GUARDRAILS: SpendingRule = { ...GUARDRAILS, cutSize: 0, raiseSize: 0, skipInflationAfterLoss: false }
  /** Floor and Ceiling with both shares at 0: `m` is held between 1 and 1. */
  const FLAT_FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0 }

  for (const [label, base] of [
    ['the spine', spineCouple()],
    ['`retired` (tax on, no budget)', seed('retired', 150)],
    ['`budget` (tax on, a budget)', seed('budget', 150)],
  ] as const) {
    for (const [ruleLabel, rule] of [
      ['Guardrails', FLAT_GUARDRAILS],
      ['Floor and Ceiling', FLAT_FLOOR_AND_CEILING],
    ] as const) {
      it(`${label}, ${ruleLabel}`, () => {
        const d = dist(simulate(withRule(base, rule), 77))
        const r = read(d.rule)
        // The rule's pass IS the entered pass: the same run-out year in every future, the same survival, bit for bit.
        expect(r.survivalFraction).toBe(d.survivalFraction)
        expect(r.depletionYears).toEqual(d.depletionYears)
        // Every living year asks exactly the plan: each ratio is (L + 0) ÷ L = 1, so each year's median is exactly 1.
        r.medianRatioByYear.forEach((m, t) => expect(m).toBe((r.livingCountByYear[t] ?? 0) > 0 ? 1 : RULE_NO_VALUE))
        for (let i = 0; i < base.paths; i++) {
          if (r.lowestRatioYear[i] !== RULE_NO_VALUE) expect(r.lowestRatio[i]).toBe(1)
        }
        expect(sum(r.cuts) + sum(r.cutsStoppedWhole) + sum(r.cutsAfterDeath) + sum(r.yearsAbovePlan) + sum(r.yearsAtEssentials)).toBe(0)
        expect(sum(r.raises) + sum(r.skips)).toBe(0)
        // Presence (insight 029): the fixture is stressed (futures both last and run out), and the rule's machinery
        // ran with its steps at 0. Floor and Ceiling met its 1-to-1 bounds. A Guardrails raise of size 0 is flagged held
        // back, which the reading does not count, so the witness is the same run with only the raise's size set to 10%:
        // it raises. Its draws are this run's, and up to its first raise its every state is this run's (m is 1 in
        // both), so that first raise was due here too, in the same year, and moved nothing.
        expect(d.survivalFraction).toBeGreaterThan(0)
        expect(d.survivalFraction).toBeLessThan(1)
        expect(d.depletionYears.some((y) => y !== NEVER_DEPLETED)).toBe(true)
        if (rule.style === 'guardrails') expect(sum(read(dist(simulate(withRule(base, { ...rule, raiseSize: 0.1 }), 77)).rule).raises)).toBeGreaterThan(0)
        else expect(sum(r.yearsAtLowerBound) + sum(r.yearsAtUpperBound)).toBeGreaterThan(0)
      })
    }
  }
})

// ===========================================================================
// THROUGH EACH LOOP, BY HAND (KTD2): the rule's net formed after the drop, the settle after the growth
// ===========================================================================
const START = 2026
/** A retired household, the first person 65 in year 0, no death in the run, lasting as entered. */
const FACTS: RuleFutureFacts = { startYear: 0, firstDeathYear: undefined, firstPersonAge: 65, survivorAge: undefined, ranOutAsEnteredYear: undefined }
const fill = (n: number, x: number): number[] => new Array<number>(n).fill(x)
const yearTerms = (n: number, living: number, cuttable: number): SpendingRuleYearTerms[] =>
  fill(n, 0).map(() => ({ netUnclamped: living, living, cuttable }))
/** A hand-built rule pass. The entered record's inherited exits are 0 every year unless the test names them. */
function passOf(
  rule: SpendingRule,
  terms: readonly (SpendingRuleYearTerms | undefined)[],
  entered: { readonly dollars: readonly number[]; readonly credits: readonly number[]; readonly exits?: readonly number[] },
  over: Partial<Pick<RulePass, 'facts' | 'steadyGrowth' | 'skip'>> = {},
): RulePass {
  const record = { dollars: entered.dollars, credits: entered.credits, exits: entered.exits ?? fill(entered.dollars.length, 0) }
  return { rule, facts: FACTS, terms, entered: record, steadyGrowth: 1, skip: undefined, state: newRuleState(), tally: newRuleFutureTally(), ...over }
}
type LoopRule = Parameters<typeof runDecumulation>[8]
/** The overlay-free spine at 50/50, both legs earning the year's one return. */
const spineLoop = (total: number, returns: readonly number[], w: readonly number[], rule?: LoopRule): DecumulationResult =>
  runDecumulation({ stock: total / 2, bond: total / 2 }, returns, returns, w, 0.5, undefined, undefined, undefined, rule)
/** The tax loop on a household with all its money in Roth and no Medicare priced: it charges no tax, so it runs the
 *  spine's arithmetic (the market-drop battery's precedent). */
const ROTH_ONLY: Household = { startCalendarYear: START, filing: 'single', owner: { birthYear: START - 65 } }
const rothLoop = (total: number, returns: readonly number[], w: readonly number[], rule?: LoopRule) =>
  runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: total }, returns, returns, w, 0.5, 'proportional', { taxEnabled: true, rmdEnabled: false, household: ROTH_ONLY }, rule ? { spendingRule: rule } : {})

describe('Floor and Ceiling: RightCapital’s worked example through both loops (R2, R27)', () => {
  // $70,000 on $2,000,000. The entered plan draws 70,000 and credits 70,000 each year at a steady growth of 1, so the
  // steady-market savings stay at (2,000,000 − 70,000) × 1 + 70,000 = 2,000,000 and the example is RightCapital's own.
  // A hold figure of $50,000 leaves 20,000 cuttable, room for the deepest cut (10,500).
  // The returns land the openings by hand: year 0 draws 70,000 → 1,930,000, × 2,100,000 ÷ 1,930,000 = 2,100,000;
  // year 1 (× 1.05) draws 73,500 → 2,026,500, × 1,650,000 ÷ 2,026,500 = 1,650,000; year 2 (0.825, held at 0.85) draws
  // 59,500 → 1,590,500, × 2,500,000 ÷ 1,590,500 = 2,500,000; year 3 (1.25, held at 1.2) draws 84,000 → 2,416,000.
  const RETURNS = [2_100_000 / 1_930_000 - 1, 1_650_000 / 2_026_500 - 1, 2_500_000 / 1_590_500 - 1, 0]
  const OPENINGS = [2_000_000, 2_100_000, 1_650_000, 2_500_000]
  const SPENDING = [70_000, 73_500, 59_500, 84_000] // RightCapital's figures
  const pass = () => passOf(FLOOR_AND_CEILING, yearTerms(4, 70_000, 20_000), { dollars: fill(4, 70_000), credits: fill(4, 70_000) })
  const check = (p: RulePass, r: DecumulationResult) => {
    OPENINGS.forEach((x, t) => expect(p.tally.opening[t]).toBeCloseTo(x, 4))
    SPENDING.forEach((x, t) => expect(p.tally.ruleLiving[t]).toBeCloseTo(x, 4))
    expect(p.tally.events).toEqual([0, 0, RULE_EVENT.atLowerBound, RULE_EVENT.atUpperBound])
    expect([p.tally.yearsAtLowerBound, p.tally.yearsAtUpperBound]).toEqual([1, 1])
    expect(r.terminalReal).toBeCloseTo(2_416_000, 4)
    expect(r.depletionYear).toBe(NEVER_DEPLETED)
  }

  it('through runDecumulation', () => {
    const p = pass()
    check(p, spineLoop(2_000_000, RETURNS, fill(4, 70_000), { pass: p }))
  })

  it('through runTaxAwareDecumulation (all Roth, no Medicare): the two loops agree to the cent', () => {
    const spine = pass()
    spineLoop(2_000_000, RETURNS, fill(4, 70_000), { pass: spine })
    const roth = pass()
    check(roth, rothLoop(2_000_000, RETURNS, fill(4, 70_000), { pass: roth }))
    for (let t = 0; t < 4; t++) {
      expect(Math.abs(roth.tally.opening[t]! - spine.tally.opening[t]!)).toBeLessThan(0.01)
      expect(Math.abs(roth.tally.ruleLiving[t]! - spine.tally.ruleLiving[t]!)).toBeLessThan(0.01)
    }
  })
})

describe('Guardrails: U1’s rail sequence through both loops, with the quiet fields in each year (insight 014)', () => {
  // $80,000 on $2,000,000 is 4%, so the level line is 0.8 × 4% = 3.2%; the entered plan draws 80,000 and credits 80,000
  // at a steady growth of 1, so the steady path stays at 2,000,000 and x = m × 2,000,000 ÷ S. The returns land the openings:
  //   year 0: 2,000,000, draws 80,000 (x = 1: the start)                       → 1,920,000 × 1,600,000 ÷ 1,920,000
  //   year 1: 1,600,000, draws 80,000 (x = 1.25 > 1.2: a cut, m → 0.9)          → 1,520,000 × 2,000,000 ÷ 1,520,000
  //   year 2: 2,000,000, draws 72,000 (x = 0.9: quiet; the cut landed)          → 1,928,000 × 2,400,000 ÷ 1,928,000
  //   year 3: 2,400,000, draws 72,000 (x = 0.75 < 0.8, 3.0% < 3.2%: a raise, m → 0.99) → 2,328,000, flat
  //   year 4: 2,328,000, draws 80,000 × 0.99 = 79,200 (x = 0.99 × 2,000,000 ÷ 2,328,000 = 0.85: quiet)
  const RETURNS = [1_600_000 / 1_920_000 - 1, 2_000_000 / 1_520_000 - 1, 2_400_000 / 1_928_000 - 1, 0, 0]
  const RULE = { ...GUARDRAILS, skipInflationAfterLoss: false }
  const pass = () => passOf(RULE, yearTerms(5, 80_000, 80_000), { dollars: fill(5, 80_000), credits: fill(5, 80_000) })
  const check = (p: RulePass) => {
    expect(p.tally.events).toEqual([0, RULE_EVENT.cut, 0, RULE_EVENT.raise, 0])
    ;[2_000_000, 1_600_000, 2_000_000, 2_400_000, 2_328_000].forEach((x, t) => expect(p.tally.opening[t]).toBeCloseTo(x, 4))
    ;[80_000, 80_000, CUT_ONCE, CUT_ONCE, 79_200].forEach((x, t) => expect(p.tally.ruleLiving[t]).toBeCloseTo(x, 4))
    // The cut is counted in year 2, where it landed and moved the spending; nothing else fired.
    expect({ cuts: p.tally.cuts, stopped: p.tally.cutsStoppedWhole, raises: p.tally.raises, skips: p.tally.skips, held: p.tally.yearsAtEssentials }).toEqual({
      cuts: 1,
      stopped: 0,
      raises: 1,
      skips: 0,
      held: 0,
    })
  }

  it('through runDecumulation', () => {
    const p = pass()
    spineLoop(2_000_000, RETURNS, fill(5, 80_000), { pass: p })
    check(p)
  })

  it('through runTaxAwareDecumulation (all Roth, no Medicare)', () => {
    const p = pass()
    rothLoop(2_000_000, RETURNS, fill(5, 80_000), { pass: p })
    check(p)
  })

  // The same first two years, with a claim starting in year 2 (R5n; the council, 2026-12-11): income of 90,000 against
  // 80,000 of living spending, so year 2's net before its hold at 0 is −10,000 and the year draws nothing.
  //   year 1: 1,600,000, draws 80,000 (x = 1.25: a cut is due, and it is held back: it lands in a covered year)
  //   year 2: 2,000,000, draws 0; living spending stays 80,000 (as built it read 72,000, with 8,000 more income unused)
  const claimPass = () =>
    passOf(RULE, [...yearTerms(2, 80_000, 80_000), { netUnclamped: -10_000, living: 80_000, cuttable: 80_000 }], {
      dollars: [80_000, 80_000, 0],
      credits: fill(3, 80_000),
    })
  const checkClaim = (p: RulePass, depletionYear: number, terminal: number) => {
    expect(p.tally.events).toEqual([0, RULE_EVENT.cutWithheld, RULE_EVENT.noRails])
    ;[2_000_000, 1_600_000, 2_000_000].forEach((x, t) => expect(p.tally.opening[t]).toBeCloseTo(x, 4))
    expect(p.tally.ruleLiving).toEqual([80_000, 80_000, 80_000])
    expect(p.tally.ratio).toEqual([1, 1, 1])
    expect(p.tally.pendingCutWithout).toBeUndefined()
    expect([p.tally.cuts, p.tally.cutsStoppedWhole, p.tally.raises, p.tally.skips]).toEqual([0, 0, 0, 0])
    expect(p.state.m).toBe(1)
    expect(depletionYear).toBe(NEVER_DEPLETED)
    expect(terminal).toBeCloseTo(2_000_000, 4) // year 2 draws nothing and earns nothing
  }

  it('a cut landing in a claim year is held back, through runDecumulation', () => {
    const p = claimPass()
    const r = spineLoop(2_000_000, RETURNS.slice(0, 2).concat(0), [80_000, 80_000, 0], { pass: p })
    checkClaim(p, r.depletionYear, r.terminalReal)
  })

  it('a cut landing in a claim year is held back, through runTaxAwareDecumulation (all Roth, no Medicare)', () => {
    const p = claimPass()
    const r = rothLoop(2_000_000, RETURNS.slice(0, 2).concat(0), [80_000, 80_000, 0], { pass: p })
    checkClaim(p, r.depletionYear, r.terminalReal)
  })

  // The give-back (R5t; the fourth rails' council, 2026-12-11). The same first two years, with income of 75,000 from
  // year 2: the plan draws 80,000 − 75,000 = 5,000 there, so year 1's cut is NOT held back (the landing year draws).
  //   year 1: 1,600,000, draws 80,000 (x = 1.25: a cut, m → 0.9; the landing year's recorded spending falls by 5,000)
  //   year 2: 2,000,000. The multiplier asks 80,000 × 0.9 = 72,000, under the 75,000 of income: the year draws 0, and
  //           the cut is recorded as −5,000 (its draw), never −8,000. Living spending reads 75,000, a ratio of 0.9375.
  //           x = 0.9: quiet (as built its rate of 0 raised here).
  // The money: the year draws nothing and earns nothing, so the future ends on 2,000,000, the figure −8,000 gives too.
  const givePass = () =>
    passOf(RULE, [...yearTerms(2, 80_000, 80_000), { netUnclamped: 5_000, living: 80_000, cuttable: 80_000 }], {
      dollars: [80_000, 80_000, 5_000],
      credits: fill(3, 80_000),
    })
  const checkGive = (p: RulePass, depletionYear: number, terminal: number) => {
    expect(p.tally.events).toEqual([0, RULE_EVENT.cut, 0])
    expect(p.tally.ruleLiving).toEqual([80_000, 80_000, 75_000])
    expect(p.tally.planLiving).toEqual([80_000, 80_000, 80_000])
    expect(p.tally.delta).toEqual([0, 0, -5_000])
    expect(p.tally.ratio).toEqual([1, 1, 0.9375])
    // The cut is counted where it landed: it changed the recorded spending (75,000 where no cut records 80,000).
    expect([p.tally.cuts, p.tally.cutsStoppedWhole, p.tally.yearsAtEssentials]).toEqual([1, 0, 0])
    // The multiplier is the rule's own, untouched by the record: 0.9.
    expect(p.state.m).toBe(0.9)
    expect(depletionYear).toBe(NEVER_DEPLETED)
    expect(terminal).toBeCloseTo(2_000_000, 4)
  }

  it('the give-back: a cut past the year’s draw is recorded down to what income pays, through runDecumulation', () => {
    const p = givePass()
    const r = spineLoop(2_000_000, RETURNS.slice(0, 2).concat(0), [80_000, 80_000, 5_000], { pass: p })
    checkGive(p, r.depletionYear, r.terminalReal)
  })

  it('the give-back, through runTaxAwareDecumulation (all Roth, no Medicare)', () => {
    const p = givePass()
    const r = rothLoop(2_000_000, RETURNS.slice(0, 2).concat(0), [80_000, 80_000, 5_000], { pass: p })
    checkGive(p, r.depletionYear, r.terminalReal)
  })
})

describe('the final form through both loops (the fourth rails’ council): no hold write, the landing floor, no dollar of the year in the test, the inherited exit', () => {
  const RULE = { ...GUARDRAILS, skipInflationAfterLoss: false }
  const loops = [
    ['runDecumulation', spineLoop],
    ['runTaxAwareDecumulation (all Roth, no Medicare)', rothLoop],
  ] as const

  // No hold write: a budget window with nothing cuttable leaves the multiplier as it was, and the earlier cut is back when
  // it closes. 80,000 of living spending, all of it cuttable, except years 3 and 4: a window of 36,000 with nothing
  // cuttable. The entered plan draws and credits each year's figure, so the steady path stays at 2,000,000. The returns
  // land the openings:
  //   year 0: 2,000,000, draws 80,000 (x = 1)                                       → 1,920,000 × 1,600,000 ÷ 1,920,000
  //   year 1: 1,600,000, draws 80,000 (x = 1.25: a cut; year 2's share is 0, m → 0.9) → 1,520,000 × 2,000,000 ÷ 1,520,000
  //   year 2: 2,000,000, draws 72,000 (x = 0.9: quiet)                               → 1,928,000 × 2,000,000 ÷ 1,928,000
  //   year 3: 2,000,000, draws 36,000 (x = 0.9; at the essentials, m stays 0.9)      → 1,964,000 × 2,000,000 ÷ 1,964,000
  //   year 4: the same
  //   year 5: 2,000,000, draws 72,000: the cut is back (as built year 3's hold wrote m = 1, and year 5 drew 80,000)
  //   year 6: 2,000,000, draws 72,000, the last year                                 → 1,928,000
  const T = { netUnclamped: 80_000, living: 80_000, cuttable: 80_000 }
  const W = { netUnclamped: 36_000, living: 36_000, cuttable: 0 }
  const WINDOW_TERMS = [T, T, T, W, W, T, T]
  const WINDOW_DOLLARS = WINDOW_TERMS.map((x) => x.netUnclamped)
  const WINDOW_RETURNS = [1_600_000 / 1_920_000, 2_000_000 / 1_520_000, 2_000_000 / 1_928_000, 2_000_000 / 1_964_000, 2_000_000 / 1_964_000, 2_000_000 / 1_928_000, 1].map((g) => g - 1)
  for (const [name, loop] of loops) {
    it(`a budget window with nothing cuttable leaves the multiplier as it was, and the earlier cut is back when it closes, through ${name}`, () => {
      const p = passOf(RULE, WINDOW_TERMS, { dollars: WINDOW_DOLLARS, credits: WINDOW_DOLLARS })
      const r = loop(2_000_000, WINDOW_RETURNS, WINDOW_DOLLARS, { pass: p })
      expect(p.tally.events).toEqual([0, RULE_EVENT.cut, 0, RULE_EVENT.heldAtEssentials, RULE_EVENT.heldAtEssentials, 0, 0])
      ;[80_000, 80_000, CUT_ONCE, 36_000, 36_000, CUT_ONCE, CUT_ONCE].forEach((x, t) => expect(p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      expect(p.state.m).toBe(0.9)
      expect([p.tally.cuts, p.tally.cutsStoppedWhole, p.tally.raises, p.tally.yearsAtEssentials]).toEqual([1, 0, 0, 2])
      expect(r.depletionYear).toBe(NEVER_DEPLETED)
      expect(r.terminalReal).toBeCloseTo(1_928_000, 4)
    })
  }

  // A cut bounded at the landing year's essentials share. 80,000 of living spending, 5,000 cuttable (the share 0.9375):
  //   year 0: 2,000,000, draws 80,000 (x = 1)                                          → 1,920,000 × 1,600,000 ÷ 1,920,000
  //   year 1: 1,600,000, draws 80,000 (x = 1.25: max(0.9, min(1, 0.9375)) = 0.9375)     → 1,520,000 × 1,500,000 ÷ 1,520,000
  //   year 2: 1,500,000, draws 75,000 (at the floor; x = 0.9375 × 2,000,000 ÷ 1,500,000 = 1.25: a cut is due and moves
  //           nothing, so it is held back)                                              → 1,425,000 × 2,000,000 ÷ 1,425,000
  //   year 3: 2,000,000, draws 75,000 (x = 0.9375: quiet), the last year                → 1,925,000
  // As built year 2's hold wrote 0.9375 and its cut then took m to 0.84375, flagged a cut that moved no dollar.
  const FLOOR_RETURNS = [1_600_000 / 1_920_000, 1_500_000 / 1_520_000, 2_000_000 / 1_425_000, 1].map((g) => g - 1)
  for (const [name, loop] of loops) {
    it(`a cut bounded at the landing year’s essentials share, and a second held back there, through ${name}`, () => {
      const p = passOf(RULE, yearTerms(4, 80_000, 5_000), { dollars: fill(4, 80_000), credits: fill(4, 80_000) })
      const r = loop(2_000_000, FLOOR_RETURNS, fill(4, 80_000), { pass: p })
      expect(p.tally.events).toEqual([0, RULE_EVENT.cut, RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld, RULE_EVENT.heldAtEssentials])
      expect(p.tally.ruleLiving).toEqual([80_000, 80_000, 75_000, 75_000])
      expect(Object.is(p.state.m, 1 - 5_000 / 80_000)).toBe(true)
      expect([p.tally.cuts, p.tally.cutsStoppedWhole, p.tally.yearsAtEssentials]).toEqual([1, 0, 2])
      expect(r.depletionYear).toBe(NEVER_DEPLETED)
      expect(r.terminalReal).toBeCloseTo(1_925_000, 4)
    })
  }

  // No dollar of the year is in the test: the plan's draw steps down (a claim: income of 40,000 arrives against 80,000 of
  // living spending) and up (premiums at 65: 30,000 more) with savings on the steady path. The market earns 0 and
  // nothing is credited, so savings and the steady path are the same figures every year:
  //   2,000,000; 1,920,000; 1,840,000 (draws 40,000); 1,800,000; 1,760,000 (draws 110,000); 1,650,000 → 1,540,000
  // x = 1 every year. RightCapital's rate would raise in year 2 (40,000 ÷ 1,840,000 = 2.17%, under 0.8 × 4% = 3.2%) and
  // cut in year 4 (110,000 ÷ 1,760,000 = 6.25%, over 1.2 × 4% = 4.8%).
  const STEP_DOLLARS = [80_000, 80_000, 40_000, 40_000, 110_000, 110_000]
  const STEP_TERMS = STEP_DOLLARS.map((d) => ({ netUnclamped: d, living: 80_000, cuttable: 80_000 }))
  for (const [name, loop] of loops) {
    it(`a claim and a premium step, with savings on the steady path, fire nothing, through ${name}`, () => {
      const p = passOf(RULE, STEP_TERMS, { dollars: STEP_DOLLARS, credits: fill(6, 0) })
      const r = loop(2_000_000, fill(6, 0), STEP_DOLLARS, { pass: p })
      expect(p.tally.events).toEqual(fill(6, 0))
      ;[2_000_000, 1_920_000, 1_840_000, 1_800_000, 1_760_000, 1_650_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 6))
      expect(p.tally.ruleLiving).toEqual(fill(6, 80_000))
      expect(p.state.m).toBe(1)
      expect(p.state.testX).toBeCloseTo(1, 12)
      expect(r.terminalReal).toBeCloseTo(1_540_000, 6)
    })
  }

  // The one year the plan moves the test (R5p's named exception): an inherited balance leaving the run as entered. The
  // entered record carries the exit, typed here by hand (the spine has no inherited ledger, and through `simulate` an
  // exit year is always a first-death reset year: the `inherited` fixture below), and the loop's open hands it to the
  // steady path. Year 0 draws 100,000 from 1,000,000, and the return lands year 1 at 700,000, as if 200,000 had left.
  //   with the exit:  the steady path 900,000 − 200,000 = 700,000: x = 1, nothing; year 2, 630,000 on 630,000: x = 1
  //   without it:     x = 900,000 ÷ 700,000 = 1.29: a cut, m 0.9; year 2: x = 0.9 × 830,000 ÷ 630,000 = 1.19, quiet
  const EXIT_TERMS = [{ netUnclamped: 100_000, living: 100_000, cuttable: 100_000 }, ...yearTerms(2, 70_000, 70_000)]
  const EXIT_DOLLARS = [100_000, 70_000, 70_000]
  const EXIT_RETURNS = [700_000 / 900_000 - 1, 0, 0]
  for (const [name, loop] of loops) {
    it(`the year an inherited balance leaves moves the steady path, and nothing fires; with no exit handed in the same year cuts, through ${name}`, () => {
      const p = passOf(RULE, EXIT_TERMS, { dollars: EXIT_DOLLARS, credits: fill(3, 0), exits: [0, 200_000, 0] })
      loop(1_000_000, EXIT_RETURNS, EXIT_DOLLARS, { pass: p })
      expect(p.tally.opening[1]).toBeCloseTo(700_000, 4)
      expect(p.tally.events).toEqual([0, 0, 0])
      const q = passOf(RULE, EXIT_TERMS, { dollars: EXIT_DOLLARS, credits: fill(3, 0) })
      loop(1_000_000, EXIT_RETURNS, EXIT_DOLLARS, { pass: q })
      expect(q.tally.events).toEqual([0, RULE_EVENT.cut, 0])
    })
  }
})

describe('at the loop: the entered record is an observation, and a rule that moves nothing is the entered pass', () => {
  // A taxed household (pre-tax first, a required withdrawal, a taxable basis) through a crash in year 1, so the gross-up,
  // the allocation and the bucket re-derivation all carry real dollars.
  const TAXED: Household = { startCalendarYear: START, filing: 'single', owner: { birthYear: 1954 } }
  const RS = [0.08, -0.45, 0.12, -0.05, 0.2, -0.1, 0.06, 0.03]
  const RB = [0.02, 0.03, 0.01, 0.02, -0.01, 0.04, 0.02, 0]
  const W = fill(8, 90_000)
  const taxed = (rule?: LoopRule) =>
    runTaxAwareDecumulation({ taxable: 400_000, pretax: 900_000, roth: 300_000 }, RS, RB, W, 0.6, 'pre-tax-first', { taxEnabled: true, rmdEnabled: true, household: TAXED }, {
      initialTaxableBasis: 250_000,
      ...(rule ? { spendingRule: rule } : {}),
    })
  const terms = yearTerms(8, 90_000, 50_000)

  it('the tax loop: recording changes nothing; a flat Guardrails or Floor and Ceiling is the entered pass to the bit', () => {
    const plain = taxed()
    const record: RuleEnteredRecord = { dollars: fill(8, 0), credits: fill(8, 0), exits: fill(8, 0) }
    expect(taxed({ record })).toEqual(plain)
    // The record holds the year's draws with their tax grossed up (more than the 90,000 net every year).
    expect(record.dollars.every((d) => d > 90_000)).toBe(true)
    for (const flat of [
      { ...GUARDRAILS, cutSize: 0, raiseSize: 0, skipInflationAfterLoss: false },
      { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0 },
    ] as const) {
      const ruled = taxed({ pass: passOf(flat, terms, record) })
      expect(ruled).toEqual(plain)
      expect(Object.is(ruled.terminalReal, plain.terminalReal)).toBe(true)
    }
    // Presence: RightCapital's defaults on the same record cut after the crash, and the run moves.
    const live = passOf({ ...GUARDRAILS, skipInflationAfterLoss: false }, terms, record)
    const moved = taxed({ pass: live })
    expect(live.tally.events.some((e) => (e & RULE_EVENT.cut) !== 0)).toBe(true)
    expect(moved.terminalReal).not.toBe(plain.terminalReal)
  })

  it('the spine: the same, on the net withdrawals', () => {
    const plain = spineLoop(1_600_000, RS, W)
    const record: RuleEnteredRecord = { dollars: fill(8, 0), credits: fill(8, 0), exits: fill(8, 0) }
    expect(spineLoop(1_600_000, RS, W, { record })).toEqual(plain)
    expect(record.dollars).toEqual(W)
    const flat = spineLoop(1_600_000, RS, W, { pass: passOf({ ...GUARDRAILS, cutSize: 0, raiseSize: 0, skipInflationAfterLoss: false }, terms, record) })
    expect(flat).toEqual(plain)
  })
})

describe('no draw is consumed (R25)', () => {
  it('the rule’s pass reads the run’s draws, frozen, leaves them as they were, and the run on its own draws is the same', () => {
    const base = spineCouple({ paths: 60 })
    const p = withRule(base, { ...GUARDRAILS, skipInflationAfterLoss: false })
    const draws = buildDraws(9, p.paths, p.maxHorizonYears, p.people.length)
    for (const rows of [draws.stockZ, draws.bondZ, draws.longevityU]) {
      for (const row of rows) Object.freeze(row)
      Object.freeze(rows)
    }
    Object.freeze(draws)
    const injected = dist(simulate(p, 9, { _injectedDraws: draws }))
    expect(draws).toEqual(buildDraws(9, p.paths, p.maxHorizonYears, p.people.length))
    expect(injected).toEqual(dist(simulate(p, 9)))
    const { rule: _reading, ...entered } = injected
    expect(entered).toEqual(dist(simulate(base, 9, { _injectedDraws: draws })))
  })
})

describe('the steady path steps on the ENTERED pass’s dollars, and the essentials pass never writes them (KTD4, KTD6)', () => {
  // One person, 65, retired; $1,000,000 at 50/50 on a market that earns exactly 0 (so the steady growth is 1), $40,000
  // a year, a hold figure of $20,000 (20,000 cuttable), six years, and a 40% stock drop at the opening of year 2.
  //   year 0: 1,000,000, draws 40,000 (x = 1: the start); steady → 960,000
  //   year 1:   960,000, draws 40,000 (x = 960,000 ÷ 960,000 = 1); steady → 920,000
  //   year 2: 460,000 × 0.6 + 460,000 = 736,000, draws 40,000 (x = 920,000 ÷ 736,000 = 1.25 > 1.2: a cut; the landing
  //           year's share is 1 − 20,000 ÷ 40,000 = 0.5, so m → 0.9); steady → 880,000
  //   year 3:   696,000, draws 36,000 (x = 0.9 × 880,000 ÷ 696,000 = 1.138: quiet); steady → 840,000
  //   year 4:   660,000, draws 36,000 (x = 0.9 × 840,000 ÷ 660,000 = 1.145: quiet); steady → 800,000
  //   year 5:   624,000, draws 36,000 (x = 0.9 × 800,000 ÷ 624,000 = 1.154: quiet)
  // The steady path steps on the entered pass's 40,000. (On the rule's own 36,000 it would sit higher by 4,000 a year
  // from year 3 and x lower, so no extra cut: these years cannot tell the two apart. The budget arms below can tell the
  // essentials pass apart.)
  const ZERO_MARKET: MarketAssumptions = {
    stock: { mean: 0, stdDev: 0 },
    bond: { mean: 0, stdDev: 0 },
    inflation: { mean: 0, stdDev: 0 },
    stockBondCorrelation: 0,
    space: 'simple',
    returnsAreReal: true,
  }
  const ROTH_OVERLAY = { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 1_000_000 }, filing: 'single' } as OverlayParams
  const plan = (over: Partial<SimulationParams> = {}): SimulationParams => ({
    initialPortfolio: 1_000_000,
    annualSpendingReal: 40_000,
    stockWeight: 0.5,
    people: [retiree({ currentAge: 65, birthYear: START - 65, retirementAge: 65 })],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: ZERO_MARKET,
    paths: 2,
    maxHorizonYears: 6,
    longevityMode: 'fixed-horizon',
    stockShocks: [{ year: 2, drop: 0.4 }],
    spendingRule: { ...GUARDRAILS, skipInflationAfterLoss: false, holdFigureReal: 20_000 },
    ...over,
  })

  // The same plan with a budget in place of the hold figure: $20,000 of essentials and $20,000 of extras (the extras are
  // what a cut may take, the same 20,000). Its essentials pass draws 20,000 a year; were that pass to write the record,
  // the steady path would step on 20,000 (1,000,000; 980,000; 960,000; 940,000) and year 3 would read
  // x = 0.9 × 940,000 ÷ 696,000 = 1.216: a second cut.
  const BUDGETED: Partial<SimulationParams> = {
    budget: compileBudget(
      [
        { category: 'food', label: 'Groceries', annualAmountReal: 20_000, tier: 'essentials', startYear: 0 },
        { category: 'food', label: 'Dining out', annualAmountReal: 20_000, tier: 'discretionary', startYear: 0 },
      ],
      undefined,
      6,
    ),
    spendingRule: { ...GUARDRAILS, skipInflationAfterLoss: false },
  }

  for (const [label, over] of [
    ['the spine', {}],
    ['the tax loop (all Roth, no Medicare)', { overlay: ROTH_OVERLAY }],
    ['the spine with a budget (an essentials pass beside the entered one)', BUDGETED],
    ['the tax loop with a budget', { ...BUDGETED, overlay: ROTH_OVERLAY }],
  ] as const) {
    it(`${label}: one cut, landing in year 3, and none after`, () => {
      const r = read(dist(simulate(plan(over), 4)).rule)
      expect(r.cuts).toEqual([1, 1])
      expect(r.cutsStoppedWhole).toEqual([0, 0])
      expect(r.raises).toEqual([0, 0])
      expect(r.depletionYears).toEqual([NEVER_DEPLETED, NEVER_DEPLETED])
      // The deepest year is the first the cut is in: 36,000 against the plan's 40,000.
      expect(r.lowestRatioYear).toEqual([3, 3])
      for (let i = 0; i < 2; i++) {
        expect(r.lowestRatio[i]).toBeCloseTo(0.9, 12)
        expect(r.lowestRuleLiving[i]).toBeCloseTo(36_000, 6)
        expect(r.lowestPlanLiving[i]).toBe(40_000)
      }
      ;[1, 1, 1, 0.9, 0.9, 0.9].forEach((x, t) => expect(r.medianRatioByYear[t]).toBeCloseTo(x, 12))
      expect(r.livingCountByYear).toEqual([2, 2, 2, 2, 2, 2])
    })
  }
})

// ===========================================================================
// THE RULE'S READING IS THE ONLY THING ITS PASS CAN FAIL (KTD6, R16)
// ===========================================================================
describe('a fault in one future’s rule pass voids the whole reading and leaves the entered answer standing', () => {
  // The spine's couple here spends $32 on $700 (4.6%), so the futures before the fault mostly last: a change to their
  // entered pass would show in their terminals (on the stressed $48 couple they all run out, and read $0 either way).
  for (const [label, base, rule] of [
    ['the spine', spineCouple({ paths: 20, annualSpendingReal: 32 }), { ...GUARDRAILS, skipInflationAfterLoss: false }],
    ['`retired` (tax on)', seed('retired', 20), GUARDRAILS],
    ['`budget` (tax on, a budget), Floor and Ceiling', seed('budget', 20), FLOOR_AND_CEILING],
  ] as const) {
    for (const fault of ['throw', 'non-finite'] as const) {
      it(`${label}: a planted ${fault} in future 3`, () => {
        // Precondition: some future at or before the fault lasts, so the comparison below can see its entered pass.
        expect(dist(simulate(base, 11)).terminalValuesReal.slice(0, 4).some((v) => v > 0)).toBe(true)
        const out = simulate({ ...withRule(base, rule), _spendingRulePlant: { pathIndex: 3, fault } }, 11)
        // The candidate is not infeasible: it resolves.
        expect(out.indeterminate).toBe(false)
        expect(out.infeasible).toBeUndefined()
        const d = dist(out)
        expect(d.rule).toEqual({
          unread: true,
          style: rule.style,
          reason: expect.stringMatching(fault === 'throw' ? /future 3: a fault planted/ : /non-finite value .* in future 3/),
        })
        // The entered answer (and the essentials floor) is the run's own without the rule, vector by vector.
        const { rule: _reading, ...entered } = d
        expect(entered).toEqual(dist(simulate(base, 11)))
      })
    }
  }

  it('a plant past the last future never fires: the reading is read', () => {
    const base = spineCouple({ paths: 20 })
    const d = dist(simulate({ ...withRule(base, FLOOR_AND_CEILING), _spendingRulePlant: { pathIndex: 20, fault: 'throw' } }, 11))
    expect(read(d.rule).depletionYears).toHaveLength(20)
  })
})

// ===========================================================================
// validateParams REFUSES ONLY A RULE THE ENGINE CANNOT COMPUTE (R28)
// ===========================================================================
describe('validateParams: a rule the engine cannot compute is refused by name; a household’s choice never is', () => {
  const ON_OVERLAY = { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 700 }, filing: 'mfj' } as OverlayParams
  const check = (rule: unknown, over: Partial<SimulationParams> = {}): string | null =>
    validateParams({ ...spineCouple(), ...over, spendingRule: rule as SpendingRule })
  const noSkip = { ...GUARDRAILS, skipInflationAfterLoss: false, holdFigureReal: 30 }

  it('a well-formed rule passes, on the spine and on the overlay', () => {
    expect(check(noSkip)).toBeNull()
    expect(check({ ...FLOOR_AND_CEILING, holdFigureReal: 30 })).toBeNull()
    expect(check({ ...GUARDRAILS, holdFigureReal: 30 }, { overlay: ON_OVERLAY })).toBeNull()
  })

  // One test per arm, so a plant that disables the arms shows each of them red on its own (R28: each arm seen red once).
  const market = (mean: number): MarketAssumptions => ({ ...MC_MARKET, inflation: { mean, stdDev: 0 } })
  const skip = { ...GUARDRAILS, holdFigureReal: 30 }
  for (const [arm, rule, over, refusal] of [
    ['a rule that is not an object', null, {}, 'spendingRule must be an object'],
    ['a style the engine does not have', { style: 'smile', holdFigureReal: 30 }, {}, 'spendingRule style unsupported (guardrails or floor-and-ceiling)'],
    ['an age that is not a number (NaN)', { ...noSkip, cutBeforeAge: Number.NaN }, {}, 'spendingRule cutBeforeAge must be a finite number'],
    ['an age that is infinite', { ...noSkip, raiseBeforeAge: Number.POSITIVE_INFINITY }, {}, 'spendingRule raiseBeforeAge must be a finite number'],
    ['a share given as text', { ...noSkip, cutTriggerShare: '0.2' }, {}, 'spendingRule cutTriggerShare must be a finite number'],
    ['a step size that is not a number', { ...noSkip, raiseSize: Number.NaN }, {}, 'spendingRule raiseSize must be a finite number'],
    ['a Floor and Ceiling share that is not a number', { ...FLOOR_AND_CEILING, upperShare: Number.NaN, holdFigureReal: 30 }, {}, 'spendingRule upperShare must be a finite number'],
    ['a typed starting rate that is not a number', { ...noSkip, startingRate: Number.NaN }, {}, 'spendingRule startingRate must be "calculated" or a finite number'],
    ['a skip box that is not true or false', { ...noSkip, skipInflationAfterLoss: 'yes' }, {}, 'spendingRule skipInflationAfterLoss must be true or false'],
    ['a negative trigger share', { ...noSkip, cutTriggerShare: -0.01 }, {}, 'spendingRule cutTriggerShare must not be negative'],
    ['a negative step size', { ...noSkip, cutSize: -0.1 }, {}, 'spendingRule cutSize must not be negative'],
    ['a negative Floor and Ceiling share', { ...FLOOR_AND_CEILING, lowerShare: -0.01, holdFigureReal: 30 }, {}, 'spendingRule lowerShare must not be negative'],
    ['a negative typed starting rate', { ...noSkip, startingRate: -0.01 }, {}, 'spendingRule startingRate must not be negative'],
    ['the skip with inflation at −100%', skip, { overlay: ON_OVERLAY, market: market(-1) }, 'spendingRule skip needs a finite market inflation figure above −100%'],
    ['the skip with an inflation figure that is not a number', skip, { overlay: ON_OVERLAY, market: market(Number.NaN) }, 'spendingRule skip needs a finite market inflation figure above −100%'],
    ['the skip with no overlay (no build year for the price index)', skip, {}, 'spendingRule skip needs the tax overlay (its size is the price index’s rate for the year, which reads the plan’s build year)'],
    ['a plan with no budget and no hold figure', { ...GUARDRAILS, skipInflationAfterLoss: false }, {}, 'spendingRule on a plan with no budget needs its hold figure (holdFigureReal): without it nothing says what a cut may take'],
    ['a hold figure that is not a number', { ...noSkip, holdFigureReal: Number.NaN }, {}, 'spendingRule holdFigureReal must be a finite dollar ≥ 0'],
    ['a negative hold figure', { ...noSkip, holdFigureReal: -1 }, {}, 'spendingRule holdFigureReal must be a finite dollar ≥ 0'],
    ['a held medical figure that is not a number', { ...noSkip, heldMedicalReal: Number.NaN }, {}, 'spendingRule heldMedicalReal must be a finite dollar ≥ 0'],
  ] as const) {
    it(`refused: ${arm}`, () => {
      expect(check(rule, over as Partial<SimulationParams>)).toBe(refusal)
    })
  }

  it('the skip’s two refusals are the skip’s: the same figures with the skip off are computable', () => {
    expect(check({ ...skip, skipInflationAfterLoss: false }, { market: market(-1) })).toBeNull()
  })

  const plant = (x: unknown) => validateParams({ ...spineCouple(), _spendingRulePlant: x as SimulationParams['_spendingRulePlant'] })
  for (const [arm, x] of [
    ['a future index that is not whole', { pathIndex: 1.5, fault: 'throw' }],
    ['a fault the hook does not know', { pathIndex: 0, fault: 'boom' }],
    ['no object at all', null],
  ] as const) {
    it(`refused: the test-only plant with ${arm}`, () => {
      expect(plant(x)).toBe('_spendingRulePlant invalid (test-only: a whole future index and a fault of throw or non-finite)')
    })
  }
  it('the test-only plant in its own shape passes', () => {
    expect(plant({ pathIndex: 0, fault: 'non-finite' })).toBeNull()
  })

  it('NOT refused: a hold figure above the spending (the engine clamps it), a typed rate of 0, any range a household may choose', () => {
    expect(check({ ...noSkip, holdFigureReal: 1_000 })).toBeNull()
    expect(check({ ...noSkip, startingRate: 0 })).toBeNull()
    expect(check({ ...noSkip, cutSize: 0.9, raiseSize: 3, cutTriggerShare: 5, cutBeforeAge: 200 })).toBeNull()
    // And the run with a hold figure above its spending reads: nothing is cuttable, so no cut moves spending.
    const r = read(dist(simulate({ ...spineCouple({ paths: 50 }), spendingRule: { ...noSkip, holdFigureReal: 1_000 } }, 6)).rule)
    expect(sum(r.cuts)).toBe(0)
    expect(r.lowestRatio.every((x) => x === RULE_NO_VALUE || x >= 1)).toBe(true)
  })
})

// ===========================================================================
// A FUTURE WITH NO YEARS, AND THE WIRE
// ===========================================================================
describe('a future whose horizon is 0 fills the rule’s arrays as it fills the floor’s', () => {
  for (const [label, base] of [
    ['the spine', spineCouple({ paths: 5 })],
    ['`budget` (tax on, a budget)', seed('budget', 5)],
  ] as const) {
    it(label, () => {
      zeroHorizon.on = true
      const d = dist(simulate(withRule(base, FLOOR_AND_CEILING), 3))
      // Precondition: no future ran a year (each terminal is the opening portfolio).
      expect(d.terminalValuesReal).toEqual(fill(5, base.initialPortfolio))
      const r = read(d.rule)
      expect(r.survivalFraction).toBe(1)
      expect(r.depletionYears).toEqual(fill(5, NEVER_DEPLETED))
      for (const xs of [r.lowestRatio, r.lowestRatioYear, r.lowestRuleLiving, r.lowestPlanLiving]) expect(xs).toEqual(fill(5, RULE_NO_VALUE))
      for (const xs of [r.cuts, r.cutsStoppedWhole, r.raises, r.skips, r.yearsAtEssentials, r.yearsAtLowerBound, r.yearsAtUpperBound, r.yearsAbovePlan, r.cutsAfterDeath]) {
        expect(xs).toEqual(fill(5, 0))
      }
      expect(r.livingCountByYear).toEqual(fill(base.maxHorizonYears, 0))
      expect(r.medianRatioByYear).toEqual(fill(base.maxHorizonYears, RULE_NO_VALUE))
      expect(r.survivorCountByYear).toEqual(fill(base.maxHorizonYears, 0))
      expect(r.survivorMedianRatioByYear).toEqual(fill(base.maxHorizonYears, RULE_NO_VALUE))
    })
  }
})

describe('the wire carries Distribution.rule field by field, its unread shape included', () => {
  it('a read reading, an unread one, and a run with no rule (no `rule` key)', () => {
    const p = withRule(seed('retired', 60), GUARDRAILS)
    const direct = dist(simulate(p, 21))
    read(direct.rule) // a real read, so every field is compared below
    const wire = runEngine(p, 21)
    if (wire.kind !== 'resolved' || wire.rule === undefined || 'unread' in wire.rule) throw new Error('[test] expected a resolved wire with a read rule')
    // Packed as typed arrays, its 18 buffers distinct (each joins the transfer list).
    expect(wire.rule.depletionYears).toBeInstanceOf(Int32Array)
    expect(wire.rule.lowestRatio).toBeInstanceOf(Float64Array)
    expect(new Set(ruleWireBuffers(wire.rule)).size).toBe(18)
    const back = fromWire(wire)
    if (!back.ok) throw new Error('[test] the wire did not resolve')
    expect(back.result.distribution.rule).toEqual(direct.rule)

    const planted = { ...p, _spendingRulePlant: { pathIndex: 0, fault: 'throw' as const } }
    const unread = fromWire(runEngine(planted, 21))
    if (!unread.ok) throw new Error('[test] the wire did not resolve')
    expect(unread.result.distribution.rule).toEqual(dist(simulate(planted, 21)).rule)
    expect(unread.result.distribution.rule).toMatchObject({ unread: true, style: 'guardrails' })

    const plain = fromWire(runEngine(seed('retired', 60), 21))
    if (!plain.ok) throw new Error('[test] the wire did not resolve')
    expect('rule' in plain.result.distribution).toBe(false)
  })
})

describe('the plant never leaks into product code', () => {
  it('CONSUMER PIN: only the model that declares `_spendingRulePlant` and the simulate that reads it name it', () => {
    const srcRoot = join(__dirname, '..', '..')
    const allowed = new Set(['engine/simulate.ts', 'shared/model.ts'])
    const offenders: string[] = []
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) {
          if (name !== '__tests__' && name !== 'node_modules') walk(p)
          continue
        }
        if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name)) continue
        if (!readFileSync(p, 'utf-8').includes('_spendingRulePlant')) continue
        const rel = p.slice(srcRoot.length + 1).replaceAll('\\', '/')
        if (!allowed.has(rel)) offenders.push(rel)
      }
    }
    walk(srcRoot)
    expect(offenders).toEqual([])
  })
})

// ===========================================================================
// THE MODULE'S LOOP HELPERS AND THE READING'S FOLD, BY HAND (`src/engine/spendingRule.ts`)
// ===========================================================================
describe('the year’s return for the skip (KTD5, R5h)', () => {
  it('the blended return at the target weight; a drop year compounds the drop; no balance before the drop, no return', () => {
    // 0.6 × 1.10 + 0.4 × 1.02 − 1 = 0.66 + 0.408 − 1 = 0.068.
    expect(ruleYearReturn(0.6, 0.1, 0.02, false, undefined)).toBeCloseTo(0.068, 15)
    expect(ruleYearReturn(0.6, 0.1, 0.02, false, 0.5)).toBeCloseTo(0.068, 15) // not a drop year: the ratio is not read
    // A 20% drop on 60% stocks leaves 0.88 of the total: 0.88 × 1.068 − 1 = −0.06016.
    expect(ruleYearReturn(0.6, 0.1, 0.02, true, 0.88)).toBeCloseTo(-0.06016, 15)
    expect(ruleYearReturn(0.6, 0.1, 0.02, true, undefined)).toBeUndefined()
  })
})

describe('a Guardrails cut is counted in the year it lands (KTD7)', () => {
  const RULE = { ...GUARDRAILS, skipInflationAfterLoss: false }
  /** Open year `t` at `opening`, then settle it on `ruleDollars`, with a return of 0. */
  const play = (p: RulePass, t: number, opening: number, ruleDollars: number): number => {
    const net = rulePassNet(p, t, opening, 0)
    rulePassSettle(p, t, ruleDollars, 0)
    return net
  }

  it('a cut that moves the spending goes in `cuts`; one due in the last settled year has no year to land in, is flagged held back, and is never counted', () => {
    // 80,000 living, all cuttable; entered 80,000 drawn and credited at a growth of 1 (the steady path 2,000,000).
    const p = passOf(RULE, yearTerms(3, 80_000, 80_000), { dollars: fill(3, 80_000), credits: fill(3, 80_000) })
    play(p, 0, 2_000_000, 80_000)
    play(p, 1, 1_600_000, 80_000) // x = 1.25: a cut fires; it lands in year 2
    expect(p.tally.cuts).toBe(0)
    expect(p.tally.pendingCutWithout).toBe(1)
    // Year 2 asks 0.9 × 80,000 = 72,000 where it would have asked 80,000: counted. Its net is 72,000.
    expect(rulePassNet(p, 2, 2_000_000, 80_000)).toBeCloseTo(CUT_ONCE, 6)
    expect([p.tally.cuts, p.tally.cutsStoppedWhole]).toEqual([1, 0])
    // A cut due in a future's last settled year has no year to land in: held back, nothing pending.
    const q = passOf(RULE, yearTerms(2, 80_000, 80_000), { dollars: fill(2, 80_000), credits: fill(2, 80_000) })
    play(q, 0, 2_000_000, 80_000)
    play(q, 1, 1_600_000, 80_000)
    expect(q.tally.events[1]).toBe(RULE_EVENT.cutWithheld)
    expect(q.tally.pendingCutWithout).toBeUndefined()
    expect(q.tally.cuts + q.tally.cutsStoppedWhole).toBe(0)
  })

  it('a cut the landing year’s essentials share stops whole is flagged held back and reaches neither count', () => {
    // 80,000 living, 5,000 cuttable (the share 0.9375). Year 1 (x = 1.25) cuts to max(0.9, min(1, 0.9375)) = 0.9375; it
    // lands in year 2 at −5,000 against 0 without it: counted. Year 2 runs at the floor (flagged) and its savings are
    // further behind (x = 0.9375 × 2,000,000 ÷ 1,500,000 = 1.25): a cut is due, and max(0.84375, min(0.9375, 0.9375))
    // moves nothing: held back, nothing pending, and year 3 counts nothing.
    const p = passOf(RULE, yearTerms(4, 80_000, 5_000), { dollars: fill(4, 80_000), credits: fill(4, 80_000) })
    play(p, 0, 2_000_000, 80_000)
    play(p, 1, 1_600_000, 80_000)
    play(p, 2, 1_500_000, 75_000)
    expect(p.tally.events[2]).toBe(RULE_EVENT.heldAtEssentials | RULE_EVENT.cutWithheld)
    expect(p.tally.pendingCutWithout).toBeUndefined()
    expect(p.state.m).toBe(0.9375)
    rulePassNet(p, 3, 1_500_000, 80_000)
    expect([p.tally.cuts, p.tally.cutsStoppedWhole, p.tally.yearsAtEssentials]).toEqual([1, 0, 1])
  })

  it('a flagged cut whose skip alone would reach the essentials goes in `cutsStoppedWhole`, not `cuts`', () => {
    // 80,000 living, 5,000 cuttable (the share 0.9375). Prices rise 12.5%, so the skip's factor is 1 ÷ 1.125 = 0.889.
    // Year 1: x = 1.25 and a loss year, so a cut and a skip are due. Neither alone brings year 2's draw to nothing
    // (80,000 − 5,000), so both are taken, cut first: max(0.9, min(1, 0.9375)) = 0.9375 lowers year 2's recorded spending
    // from 80,000 to 75,000 (flagged a cut); the skip, max(0.833, min(0.9375, 0.9375)), moves nothing (held back).
    // The rule with no cut in it takes the skip alone: max(0.889, min(1, 0.9375)) = 0.9375, the same. So in year 2 the
    // cut took the same dollars as no cut would have: stopped whole by the essentials (its skip already reaches them).
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const p = passOf(skipRule, yearTerms(3, 80_000, 5_000), { dollars: fill(3, 80_000), credits: fill(3, 80_000) }, {
      skip: { zeroNominalReal: -0.2, priceRates: fill(3, 0.125) },
    })
    rulePassNet(p, 0, 2_000_000, 80_000)
    rulePassSettle(p, 0, 80_000, 0) // no loss: no skip
    rulePassNet(p, 1, 1_600_000, 80_000)
    rulePassSettle(p, 1, 80_000, -0.3) // under the line: the skip is due
    expect(p.tally.events[1]).toBe(RULE_EVENT.cut | RULE_EVENT.skipWithheld)
    expect(p.state.m).toBe(0.9375)
    expect(p.tally.pendingCutWithout).toBe(0.9375)
    rulePassNet(p, 2, 2_000_000, 80_000)
    expect([p.tally.cuts, p.tally.cutsStoppedWhole]).toEqual([0, 1])
  })

  it('a cut landing in the first-death year or the three years after it is also counted apart; one landing before is not', () => {
    // First death in year 2 (the survivor's first year). Year 1's cut lands in year 2, the death year: counted apart
    // too (the council, 2026-12-11: fired at d − 1, it shrinks the restart's scale). Year 2 is the reset: the steady
    // path restarts at 2,000,000, the rule's 72,000 on 2,000,000 = 3.6% becomes the starting rate, and the scale is the
    // multiplier, 0.9 (R5f). Year 3: x = 0.9 × 2,000,000 ÷ 1,440,000 ÷ 0.9 = 1.39, a cut; it lands in year 4, inside
    // years 2 to 5.
    const p = passOf(RULE, yearTerms(5, 80_000, 80_000), { dollars: fill(5, 80_000), credits: fill(5, 80_000) }, { facts: { ...FACTS, firstDeathYear: 2 } })
    play(p, 0, 2_000_000, 80_000)
    play(p, 1, 1_600_000, 80_000)
    play(p, 2, 2_000_000, CUT_ONCE)
    expect(p.tally.events[2]).toBe(RULE_EVENT.reset)
    expect([p.tally.cuts, p.tally.cutsAfterDeath]).toEqual([1, 1])
    play(p, 3, 1_440_000, CUT_ONCE)
    expect(p.tally.events[3]).toBe(RULE_EVENT.cut)
    rulePassNet(p, 4, 1_440_000, 80_000) // 0.81 × 80,000 = 64,800 against 72,000 without the cut
    expect([p.tally.cuts, p.tally.cutsAfterDeath]).toEqual([2, 2])
    // The same cut one year earlier in the future's life lands in year 2 with the death in year 3: before the window.
    const q = passOf(RULE, yearTerms(4, 80_000, 80_000), { dollars: fill(4, 80_000), credits: fill(4, 80_000) }, { facts: { ...FACTS, firstDeathYear: 3 } })
    play(q, 0, 2_000_000, 80_000)
    play(q, 1, 1_600_000, 80_000)
    rulePassNet(q, 2, 2_000_000, 80_000)
    expect([q.tally.cuts, q.tally.cutsAfterDeath]).toEqual([1, 0])
    // A window that runs four years: a cut landing in year d + 3 is inside it, one landing in d + 4 is not.
    for (const [d, inside] of [[1, 1], [0, 0]] as const) {
      const w = passOf(RULE, yearTerms(6, 80_000, 80_000), { dollars: fill(6, 80_000), credits: fill(6, 80_000) }, { facts: { ...FACTS, startYear: 2, firstDeathYear: d } })
      for (const t of [0, 1]) {
        rulePassNet(w, t, 2_000_000, 80_000)
        rulePassSettle(w, t, 80_000, 0)
      }
      play(w, 2, 2_000_000, 80_000) // the start year, after the death: one anchoring
      play(w, 3, 1_600_000, 80_000) // 5% > 4.8%: a cut, landing in year 4
      rulePassNet(w, 4, 2_000_000, 80_000)
      expect([w.tally.cuts, w.tally.cutsAfterDeath]).toEqual([1, inside])
    }
  })

  it('the settle is handed next year’s terms: a cut that would land in a covered year is held back, and none is pending', () => {
    // Years 0 and 1 draw 80,000 for living; in year 2 income covers it (a net of −10,000 before the hold).
    const covered: SpendingRuleYearTerms = { netUnclamped: -10_000, living: 80_000, cuttable: 80_000 }
    const p = passOf(RULE, [...yearTerms(2, 80_000, 80_000), covered], { dollars: fill(3, 80_000), credits: fill(3, 80_000) })
    play(p, 0, 2_000_000, 80_000)
    play(p, 1, 1_600_000, 80_000) // 5% > 4.8%
    expect(p.tally.events[1]).toBe(RULE_EVENT.cutWithheld)
    expect(p.tally.pendingCutWithout).toBeUndefined()
    expect(p.state.m).toBe(1)
    expect(rulePassNet(p, 2, 2_000_000, 0)).toBe(0) // max(0, −10,000 + 0)
    expect([p.tally.cuts, p.tally.cutsStoppedWhole]).toEqual([0, 0])
    // The skip reads the same terms: a loss year before the covered one skips nothing.
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const s = passOf(skipRule, [...yearTerms(2, 80_000, 80_000), covered], { dollars: fill(3, 80_000), credits: fill(3, 80_000) }, {
      skip: { zeroNominalReal: 0, priceRates: [0.03, 0.03, 0.03] },
    })
    rulePassNet(s, 0, 2_000_000, 80_000)
    rulePassSettle(s, 0, 80_000, -0.1) // a loss, and year 1 draws: the skip is taken
    expect(s.tally.events[0]).toBe(RULE_EVENT.skip)
    rulePassNet(s, 1, 2_000_000, 80_000)
    rulePassSettle(s, 1, 80_000, -0.1) // a loss, and year 2 is covered: held back
    expect(s.tally.events[1]).toBe(RULE_EVENT.skipWithheld)
    expect(s.tally.skips).toBe(1)
    expect(s.state.m).toBeCloseTo(1 / 1.03, 15)
  })

  it('a cut the give-back absorbs whole is neither a counted cut nor one the essentials stopped (R5t)', () => {
    // Prices rise 25% in year 1, so the skip's factor is 1 ÷ 1.25 = 0.8 against the cut's 0.9: the cut is the smaller
    // move (R5j). Year 2 has income of 75,000 against 80,000 of living spending: a draw of 5,000 at the plan.
    //  - With the cut in the rule: the cut alone (0.9 asks 72,000) already leaves year 2 paid by income, so the cut is
    //    taken alone and the skip held back. Year 2 records max(−8,000, −5,000) = −5,000.
    //  - With no cut in the rule: the skip alone (0.8 asks 64,000) does the same and is taken. Year 2 records
    //    max(−16,000, −5,000) = −5,000.
    // The recorded spending is 75,000 either way, so the cut changed none and is not counted; and the two multipliers
    // ask for different dollars (−8,000 and −16,000), so the essentials did not stop it. Before the give-back it read
    // 72,000 against 64,000 and counted as a cut.
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    const landing: SpendingRuleYearTerms = { netUnclamped: 5_000, living: 80_000, cuttable: 80_000 }
    const p = passOf(skipRule, [...yearTerms(2, 80_000, 80_000), landing], { dollars: [80_000, 80_000, 5_000], credits: fill(3, 80_000) }, {
      skip: { zeroNominalReal: -0.2, priceRates: fill(3, 0.25) },
    })
    rulePassNet(p, 0, 2_000_000, 80_000)
    rulePassSettle(p, 0, 80_000, 0)
    rulePassNet(p, 1, 1_600_000, 80_000)
    rulePassSettle(p, 1, 80_000, -0.3) // 5% > 4.8%: a cut is due; the return is under the line: the skip is due too
    expect(p.tally.events[1]).toBe(RULE_EVENT.cut | RULE_EVENT.skipWithheld)
    expect(p.state.m).toBeCloseTo(0.9, 15)
    expect(p.tally.pendingCutWithout).toBeCloseTo(0.8, 15)
    expect(rulePassNet(p, 2, 2_000_000, 5_000)).toBe(0)
    expect(p.tally.delta[2]).toBe(-5_000)
    expect(p.tally.ruleLiving[2]).toBe(75_000)
    expect([p.tally.cuts, p.tally.cutsStoppedWhole]).toEqual([0, 0])
  })

  it('a rule year whose terms are not finite numbers throws (the pass’s catch voids the reading), each of the three', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      for (const field of ['netUnclamped', 'living', 'cuttable'] as const) {
        const p = passOf(RULE, [{ netUnclamped: 80_000, living: 80_000, cuttable: 80_000, [field]: bad }], { dollars: [80_000], credits: [80_000] })
        expect(() => rulePassNet(p, 0, 2_000_000, 80_000), `${field} = ${bad}`).toThrow(/terms are not finite numbers/)
      }
    }
    // Before the start year the terms are not read, so nothing throws there (the year is the loop's own).
    const early = passOf(RULE, [{ netUnclamped: Number.NaN, living: 80_000, cuttable: 0 }, ...yearTerms(1, 80_000, 80_000)], { dollars: fill(2, 80_000), credits: fill(2, 80_000) }, {
      facts: { ...FACTS, startYear: 1 },
    })
    expect(rulePassNet(early, 0, 2_000_000, 12_345)).toBe(12_345)
  })

  it('a year inside the horizon with no terms after the start is a defect, never read as "nothing lands"', () => {
    const p = passOf(RULE, [...yearTerms(1, 80_000, 80_000), undefined, ...yearTerms(1, 80_000, 80_000)], { dollars: fill(3, 80_000), credits: fill(3, 80_000) })
    rulePassNet(p, 0, 2_000_000, 80_000)
    expect(() => rulePassSettle(p, 0, 80_000, 0)).toThrow(/year 1 has no terms/)
  })

  it('before the start year the net is the loop’s own and nothing settles; the skip reads its own year’s price rate', () => {
    const skipRule = { ...GUARDRAILS, skipInflationAfterLoss: true }
    // The line a nominal zero comes to at 3%: 1 ÷ 1.03 − 1. Years 2 and 3 carry different rates (5% and 3%), so the
    // factor shows which year's rate it read.
    const line = 1 / 1.03 - 1
    const p = passOf(skipRule, [undefined, ...yearTerms(3, 80_000, 80_000)], { dollars: fill(4, 80_000), credits: fill(4, 80_000) }, {
      facts: { ...FACTS, startYear: 1 },
      skip: { zeroNominalReal: line, priceRates: [0.03, 0.02, 0.05, 0.03] },
    })
    expect(rulePassNet(p, 0, 2_000_000, 12_345)).toBe(12_345) // a working year: the loop's own net
    rulePassSettle(p, 0, 12_345, -0.5)
    expect(p.tally.events[0]).toBe(0)
    expect(p.state.started).toBe(false)
    play(p, 1, 2_000_000, 80_000)
    rulePassNet(p, 2, 2_000_000, 80_000)
    rulePassSettle(p, 2, 80_000, line) // exactly on the line: a skip at year 2's rate, 5%
    expect(p.tally.events[2]).toBe(RULE_EVENT.skip)
    expect(p.state.m).toBeCloseTo(1 / 1.05, 15)
    rulePassNet(p, 3, 2_000_000, 80_000)
    rulePassSettle(p, 3, 80_000, line + 1e-9) // a hair above: no skip
    expect(p.tally.skips).toBe(1)
  })
})

describe('the reading, gathered future by future and reduced (KTD7)', () => {
  /** A tally with the given per-year ratios and dollars (and every count 0 but those given). */
  const tallyOf = (ratio: number[], ruleLiving: number[], planLiving: number[], counts: Partial<RuleFutureTally> = {}): RuleFutureTally => ({
    ...newRuleFutureTally(),
    opening: ratio.map(() => 1),
    ratio,
    ruleLiving,
    planLiving,
    events: ratio.map(() => 0),
    ...counts,
  })

  it('the lowest year from the start, the ratio carried after the money runs out, the survivor years, and the medians', () => {
    const bins = newRuleReadingBins(4, 6)
    // Future 0: retired, lasts its 5 years, first death in year 4. Lowest 0.9, first reached in year 1 (72,000 of 80,000).
    foldRuleFuture(
      bins,
      0,
      { facts: { ...FACTS, firstDeathYear: 4 }, tally: tallyOf([1, 0.9, 0.9, 1.1, 1], [80_000, CUT_ONCE, CUT_ONCE, 88_000, 80_000], fill(5, 80_000), { cuts: 1, raises: 1 }) },
      5,
      NEVER_DEPLETED,
    )
    // Future 1: starts in year 2, runs out in year 3 (four years run), lives to year 4, first death in year 3.
    // Lowest from the start: 0.8 in year 3 (64,000 of 80,000). Year 4 keeps the 0.8 it was asking when it ran out.
    foldRuleFuture(bins, 1, { facts: { ...FACTS, startYear: 2, firstDeathYear: 3 }, tally: tallyOf([1, 1, 0.95, 0.8], [0, 0, 76_000, 64_000], [0, 0, 80_000, 80_000], { skips: 2 }) }, 5, 3)
    // Future 2: someone works through its whole run (the start year is its horizon): the rule never started.
    foldRuleFuture(bins, 2, { facts: { ...FACTS, startYear: 5 }, tally: tallyOf(fill(5, 1), fill(5, RULE_NO_VALUE), fill(5, RULE_NO_VALUE)) }, 5, NEVER_DEPLETED)
    // Future 3: a horizon of 0.
    foldRuleFutureUnrun(bins, 3)

    const r = finishRuleReading(bins, 'guardrails', 4, (sorted) => bandPercentile(sorted, 0.5))
    expect(r.survivalFraction).toBe(0.75) // futures 0, 2 and 3 last
    expect(r.depletionYears).toEqual([NEVER_DEPLETED, 3, NEVER_DEPLETED, NEVER_DEPLETED])
    expect(r.lowestRatio).toEqual([0.9, 0.8, RULE_NO_VALUE, RULE_NO_VALUE])
    expect(r.lowestRatioYear).toEqual([1, 3, RULE_NO_VALUE, RULE_NO_VALUE])
    expect(r.lowestRuleLiving).toEqual([CUT_ONCE, 64_000, RULE_NO_VALUE, RULE_NO_VALUE])
    expect(r.lowestPlanLiving).toEqual([80_000, 80_000, RULE_NO_VALUE, RULE_NO_VALUE])
    expect(r.yearsAbovePlan).toEqual([1, 0, 0, 0])
    expect(r.cuts).toEqual([1, 0, 0, 0])
    expect(r.raises).toEqual([1, 0, 0, 0])
    expect(r.skips).toEqual([0, 2, 0, 0])
    // Each year's population is the futures with someone living (future 3 has none):
    //   year 0 [1, 1, 1] → 1; year 1 [0.9, 1, 1] → 1; year 2 [0.9, 0.95, 1] → 0.95; year 3 [1.1, 0.8, 1] → 1;
    //   year 4 [1, 0.8 (carried), 1] → 1; year 5: nobody.
    expect(r.medianRatioByYear).toEqual([1, 1, 0.95, 1, 1, RULE_NO_VALUE])
    expect(r.livingCountByYear).toEqual([3, 3, 3, 3, 3, 0])
    // Survivor years: future 1 from year 3, future 0 from year 4. Year 4's two, 0.8 and 1, have the median halfway: 0.9.
    expect(r.survivorCountByYear).toEqual([0, 0, 0, 1, 2, 0])
    expect(r.survivorMedianRatioByYear[3]).toBe(0.8)
    expect(r.survivorMedianRatioByYear[4]).toBeCloseTo(0.9, 15)
    expect([r.survivorMedianRatioByYear[0], r.survivorMedianRatioByYear[5]]).toEqual([RULE_NO_VALUE, RULE_NO_VALUE])
  })

  it('a tally that does not cover the years the pass ran, or a figure that is not finite, throws (the pass’s catch voids the reading)', () => {
    const bins = newRuleReadingBins(1, 5)
    expect(() => foldRuleFuture(bins, 0, { facts: FACTS, tally: tallyOf([1, 1], [1, 1], [1, 1]) }, 5, NEVER_DEPLETED)).toThrow(/a defect/)
    expect(() => foldRuleFuture(bins, 0, { facts: FACTS, tally: tallyOf([1, Number.NaN], [1, 1], [1, 1]) }, 2, NEVER_DEPLETED)).toThrow(/not a finite number/)
  })
})

// ===========================================================================
// THE REVIEW'S FIXES: an inherited exit is a plan event; the steady path ends where the entered pass runs out; the facts
// ===========================================================================
/** Open year `t` at `opening`, then settle it on `ruleDollars`, with a return of 0. */
const playYear = (p: RulePass, t: number, opening: number, ruleDollars: number): void => {
  rulePassNet(p, t, opening, 0)
  rulePassSettle(p, t, ruleDollars, 0)
}

describe('an inherited balance leaving the run as entered leaves the steady-market savings too (a plan event, never the markets)', () => {
  // Year 0 opens at $1,000,000 and the entered plan draws $100,000 with no credits at a growth of 1: the steady path
  // opens year 1 at 900,000. In year 1 an inherited balance of $200,000 leaves the run as entered (its heir has died),
  // so the rule's opening savings are 700,000. The steady path loses the same 200,000 at the year's open: 700,000.
  const exits = [0, 200_000]

  it('Floor and Ceiling: 700,000 ÷ 700,000 = exactly 1, where 700,000 ÷ 900,000 = 0.778 would be held at 0.85', () => {
    const p = passOf(FLOOR_AND_CEILING, yearTerms(2, 70_000, 70_000), { dollars: [100_000, 70_000], credits: [0, 0], exits })
    playYear(p, 0, 1_000_000, 100_000)
    expect(p.state.steadySavings).toBe(900_000)
    rulePassNet(p, 1, 700_000, 0)
    expect(p.state.steadySavings).toBe(700_000)
    expect(p.state.m).toBe(1)
    expect(p.tally.ratio[1]).toBe(1)
    // The same open with no exit handed in reads the drawdown as the markets': 0.778, held at the lower bound.
    const before = passOf(FLOOR_AND_CEILING, yearTerms(2, 70_000, 70_000), { dollars: [100_000, 70_000], credits: [0, 0] })
    playYear(before, 0, 1_000_000, 100_000)
    rulePassNet(before, 1, 700_000, 0)
    expect(before.state.m).toBeCloseTo(0.85, 15)
  })

  it('Guardrails (the one year the plan moves the test, pinned): x = 700,000 ÷ 700,000 = 1, no cut; with no exit handed in, 900,000 ÷ 700,000 = 1.29, a cut', () => {
    // A third year, so the year-1 cut has a year to land in (a cut due in a future's last year is held back).
    const RULE = { ...GUARDRAILS, skipInflationAfterLoss: false }
    const p = passOf(RULE, yearTerms(3, 70_000, 70_000), { dollars: [100_000, 70_000, 70_000], credits: [0, 0, 0], exits: [0, 200_000, 0] })
    playYear(p, 0, 1_000_000, 100_000) // 10%, the starting rate
    playYear(p, 1, 700_000, 70_000)
    expect(p.tally.events[1]).toBe(0)
    expect(p.state.testX).toBe(1)
    const before = passOf(RULE, yearTerms(3, 70_000, 70_000), { dollars: [100_000, 70_000, 70_000], credits: [0, 0, 0] })
    playYear(before, 0, 1_000_000, 100_000)
    playYear(before, 1, 700_000, 70_000)
    expect(before.tally.events[1]).toBe(RULE_EVENT.cut)
    expect(before.state.testX).toBe(900_000 / 700_000)
  })

  it('through simulate on `inherited`, both IRAs left to someone else, a steady market, the heir dying first: every year reads 1', () => {
    // The reviewer's probe: both legs' spread 0 (each year earns the steady return), one named future in which the first
    // person (both IRAs' heir) dies in year 2, so both IRAs (about $291,000) leave the run that year. Before the fix
    // Floor and Ceiling read 1, 1, 0.85, 0.85, … with ten years at its lower bound.
    // Guardrails' exit year is always its first-death reset year: an IRA leaves in its heir's first year gone, which in
    // a couple with a survivor is the first death (a heir dying last ends the run first). So the run cannot part the
    // two; the module fixture above shows the exit alone under Guardrails.
    const base = seed('inherited', 1)
    const overlay = base.overlay!
    const steady: SimulationParams = {
      ...base,
      market: { ...base.market, stock: { ...base.market.stock, stdDev: 0 }, bond: { ...base.market.bond, stdDev: 0 } },
      overlay: { ...overlay, inheritedIras: overlay.inheritedIras!.map((l) => ({ ...l, leftTo: 'someone-else' as const })) },
    }
    const future = { stockZ: fill(base.maxHorizonYears, 0), bondZ: fill(base.maxHorizonYears, 0), longevityU: [0.98, 0.02] }
    for (const rule of [FLOOR_AND_CEILING, GUARDRAILS] as const) {
      const d = dist(simulate(withRule(steady, rule), 1, { namedFuture: future, ledgerRows: true }))
      // Precondition: an inherited balance does leave the run, in year 2.
      expect(sum((d.ledgerRows ?? []).find((row) => row.t === 2)?.inherited?.map((e) => e.leftTheRun) ?? [])).toBeGreaterThan(250_000)
      const r = read(d.rule)
      r.medianRatioByYear.forEach((x, t) => {
        if ((r.livingCountByYear[t] ?? 0) > 0) expect(x).toBeCloseTo(1, 9)
      })
      expect({ lower: r.yearsAtLowerBound, cuts: r.cuts, raises: r.raises }).toEqual({ lower: [0], cuts: [0], raises: [0] })
    }
  })
})

describe('after the future runs out as entered, Floor and Ceiling holds its last multiplier (the steady path has no entered dollars)', () => {
  it('years 4 and 5 keep year 3’s 0.85, at its lower bound, whatever their savings', () => {
    // The entered plan draws $100,000 a year from $1,000,000 with no credits at a growth of 1 (the steady path 1,000,000,
    // 900,000, 800,000, 700,000) and runs out in year 3; after it the record reads 0. Year 3 opens at 560,000:
    // 560,000 ÷ 700,000 = 0.8, held at 0.85. Year 4 opens at 1,200,000 (against the stale 600,000 it would read 2, held
    // at 1.2) and year 5 at 650,000 (it would read 1): both hold 0.85, the bound as last set.
    const p = passOf(FLOOR_AND_CEILING, yearTerms(6, 100_000, 100_000), { dollars: [100_000, 100_000, 100_000, 100_000, 0, 0], credits: fill(6, 0) }, {
      facts: { ...FACTS, ranOutAsEnteredYear: 3 },
    })
    playYear(p, 0, 1_000_000, 100_000)
    playYear(p, 1, 900_000, 100_000)
    playYear(p, 2, 800_000, 100_000)
    playYear(p, 3, 560_000, 85_000)
    expect(p.state.m).toBeCloseTo(0.85, 15)
    const held = p.state.m
    playYear(p, 4, 1_200_000, 85_000)
    expect(p.state.m).toBe(held)
    playYear(p, 5, 650_000, 85_000)
    expect(p.state.m).toBe(held)
    expect([p.tally.ratio[4], p.tally.ratio[5]]).toEqual([p.tally.ratio[3], p.tally.ratio[3]])
    expect([p.tally.events[3], p.tally.events[4], p.tally.events[5]]).toEqual([RULE_EVENT.atLowerBound, RULE_EVENT.atLowerBound, RULE_EVENT.atLowerBound])
  })
})

describe('a future’s opening facts (ruleFutureFacts, KTD4), by hand', () => {
  const person = (currentAge: number): PersonInputs => retiree({ currentAge, birthYear: START - currentAge })
  const off = (retire: number): PersonOffsets => ({ retire, claim: 0, earnedIncomeReal: 0, socialSecurityReal: 0, spousalExcessAnnual: 0 })
  const couple = [person(61), person(66)]

  it('the start year is the first year no living person works', () => {
    // The first person retires in year 4, the second is already retired: 4.
    expect(ruleFutureFacts(couple, [off(4), off(-1)], [30, 30], 30, NEVER_DEPLETED).startYear).toBe(4)
    // The same worker dies in year 2 (the survivor's first year): no one works from year 2.
    expect(ruleFutureFacts(couple, [off(4), off(-1)], [2, 30], 30, NEVER_DEPLETED).startYear).toBe(2)
    // A household already retired: 0.
    expect(ruleFutureFacts(couple, [off(0), off(-3)], [30, 30], 30, NEVER_DEPLETED).startYear).toBe(0)
    // Someone working to the end of the run: the horizon itself, so the rule never starts.
    expect(ruleFutureFacts(couple, [off(40), off(-1)], [25, 25], 25, NEVER_DEPLETED).startYear).toBe(25)
  })

  it('the first-death year is the survivor’s first year, and none when no death leaves a survivor inside the run', () => {
    expect(ruleFutureFacts(couple, [off(0), off(0)], [12, 20], 20, NEVER_DEPLETED).firstDeathYear).toBe(12)
    // A first death at the horizon (the window ends there) or past it: none.
    expect(ruleFutureFacts(couple, [off(0), off(0)], [20, 26], 20, NEVER_DEPLETED).firstDeathYear).toBeUndefined()
    expect(ruleFutureFacts(couple, [off(0), off(0)], [23, 26], 20, NEVER_DEPLETED).firstDeathYear).toBeUndefined()
    // Both in one year: none.
    expect(ruleFutureFacts(couple, [off(0), off(0)], [15, 15], 15, NEVER_DEPLETED).firstDeathYear).toBeUndefined()
    // One person: none.
    expect(ruleFutureFacts([person(70)], [off(0)], [9], 9, NEVER_DEPLETED).firstDeathYear).toBeUndefined()
  })

  it('the survivor’s age is the second person’s only when the first person is the one who died first (R5g)', () => {
    // The first person (61) dies in year 12, the second (66) lives on: the rails read 66 + t from year 12.
    expect(ruleFutureFacts(couple, [off(0), off(0)], [12, 20], 20, NEVER_DEPLETED).survivorAge).toBe(66)
    // The second person dies first: the first person's clock goes on.
    const secondFirst = ruleFutureFacts(couple, [off(0), off(0)], [20, 12], 20, NEVER_DEPLETED)
    expect([secondFirst.firstDeathYear, secondFirst.survivorAge]).toEqual([12, undefined])
    // No death that leaves a survivor inside the run, both in one year, and one person: none.
    expect(ruleFutureFacts(couple, [off(0), off(0)], [20, 26], 20, NEVER_DEPLETED).survivorAge).toBeUndefined()
    expect(ruleFutureFacts(couple, [off(0), off(0)], [15, 15], 15, NEVER_DEPLETED).survivorAge).toBeUndefined()
    expect(ruleFutureFacts([person(70)], [off(0)], [9], 9, NEVER_DEPLETED).survivorAge).toBeUndefined()
  })

  it('the first person’s age is read whether or not they are living, and the entered run-out year is carried', () => {
    // The first person (61) dies in year 1; the age stays theirs (fact 1's ages read it; only the rails read the survivor's).
    const facts = ruleFutureFacts(couple, [off(0), off(0)], [1, 20], 20, 14)
    expect(facts.firstPersonAge).toBe(61)
    expect(facts.ranOutAsEnteredYear).toBe(14)
    expect(ruleFutureFacts(couple, [off(0), off(0)], [1, 20], 20, NEVER_DEPLETED).ranOutAsEnteredYear).toBeUndefined()
  })
})
