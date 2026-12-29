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
import { summarize } from '@engine/confidence'
import {
  RULE_EVENT,
  finishRuleReading,
  foldRuleFuture,
  foldRuleFutureUnrun,
  newRuleFutureTally,
  newRuleReadingBins,
  newRuleState,
  reduceRuleFacts,
  ruleLedgerYear,
  rulePassNet,
  rulePassSettle,
  ruleYearReturn,
  withSharesWithoutOneOffs,
  type RuleEnteredRecord,
  type RuleFutureFacts,
  type RuleFutureTally,
  type RulePass,
} from '@engine/spendingRule'
import { medicareCostTrend } from '@engine/constants'
import { decisionSurfaceIdentical } from '@engine/validation/rankingStability'
import { compileBudget } from '@budget/budgetToSpending'
import { isSurvivorSticky } from '@budget/budgetModel'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { buildCandidateParams, DATE_SEARCH_PATHS } from '@engine/dateSearch'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildLiving, livingFormFrom, stagedShare } from '@ui/screens/profile/drawers/expensesFields'
import {
  NEVER_DEPLETED,
  RULE_LIMIT,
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
/** The year after a run-out (U3): a pass-through around the fold that copies what each future's rule pass handed it (its
 *  run-out tail, its openings and recorded deltas), so a test can read the tail `simulate` built on a loop that writes
 *  none of its own (the spine, a tax-off overlay). Off, it records nothing; it never changes the fold's inputs. */
const foldSeen: { on: boolean; drop: boolean; passes: { tail: unknown; opening: number[]; delta: number[]; depletionYear: number }[] } = { on: false, drop: false, passes: [] }
vi.mock('@engine/spendingRule', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/spendingRule')>()
  return {
    ...real,
    foldRuleFuture: (...args: Parameters<typeof real.foldRuleFuture>) => {
      const [bins, p, pass, horizon, depletionYear] = args
      if (foldSeen.on) {
        foldSeen.passes.push({ tail: structuredClone((pass as RulePass).runOutTail), opening: [...pass.tally.opening], delta: [...pass.tally.delta], depletionYear })
      }
      // The year after a run-out (U4): `drop` hands the fold the pass's tail less its last year, AFTER simulate's own check
      // of the whole tail, so a test reaches the fold's own refusal through simulate.
      const tail = (pass as RulePass).runOutTail
      if (foldSeen.drop && tail !== undefined && tail.length > 0) return real.foldRuleFuture(bins, p, { ...pass, runOutTail: tail.slice(0, -1) }, horizon, depletionYear)
      return real.foldRuleFuture(...args)
    },
  }
})
afterEach(() => {
  zeroHorizon.on = false
  foldSeen.on = false
  foldSeen.drop = false
  foldSeen.passes = []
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
    // The year after a run-out (U3): the shipped `inherited` rule never runs out at 120 futures, so its HSA and inherited
    // run-out captures ride no tail above; a typed 20% start raises until the rule runs out on some of them.
    ['`inherited`, Guardrails at a typed 20% start (its rule runs out: the HSA and inherited tails)', seed('inherited', 120), { ...GUARDRAILS, startingRate: 0.2 }],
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
      // The year after a run-out (U3): the rule's pass ran out on some of these futures, so its tail was priced there
      // (the overlay's sink on a tax-on arm, the spine's convention on the spine), and still nothing above moved.
      // (Not the shipped `inherited` arm, whose rule lasts everywhere: the arm after it carries its tails.)
      if (label !== '`inherited` (an HSA and two inherited IRAs), Guardrails') {
        expect(r.depletionYears.some((y) => y !== NEVER_DEPLETED), 'the rule runs out on some future, so its tail was priced').toBe(true)
      }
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
// THE YEAR AFTER A RUN-OUT, U3 (KTD6): the spine and a tax-off overlay fill the rule pass's tail from the rule terms alone
// ===========================================================================
describe('the year after a run-out (U3, KTD6): the spine and a tax-off overlay carry the tail by their own convention, tax and premiums 0', () => {
  /**
   * One person, 70, no Social Security, spending $50,000 a year with no budget, $200,000 of savings, a market of exactly 0
   * (each mean and spread 0: every return 0, the steady growth 1), a five-year window with no death; Guardrails at a typed
   * 50% start, its ages past every year, the skip off.
   *
   * THE RULE'S PASS, by hand. The start year's own rate is 50,000 ÷ 200,000 = 25%, so the scale is 50% ÷ 25% = 2 and the
   * level line 80% of 50%, 40%.
   *   year 0: x = 1 ÷ 2 = 0.5, under 0.8, and 25% is under 40%: a raise, m = 1.1.
   *   year 1: opens with $150,000 (the steady path the same $150,000), nets $55,000; x = 1.1 ÷ 2 = 0.55, and 55,000 ÷
   *     150,000 ≈ 36.7% is under 40%: a raise, m = 1.21.
   *   year 2: opens with $95,000, nets $60,500 (the plan's $50,000 plus the recorded $10,500); the steady path is $100,000,
   *     x = 1.21 × 100,000 ÷ 95,000 ÷ 2 ≈ 0.637, and 60,500 ÷ 95,000 ≈ 63.7% is over 40%: no raise.
   *   year 3: opens with $34,500 (its opening savings, `tally.opening[3]`) against a net of $60,500: the money runs out,
   *     D = 3. Its shortfall is that net less the opening, $60,500 − $34,500 = $26,000 (the plan as entered's net would
   *     give $15,500, and its opening $50,000, so neither can stand in for the rule's).
   * The tail: the run-out year with its $26,000, then year 4, a retired year with tax and premiums 0.
   */
  const H = 5
  const ZERO_MARKET: MarketAssumptions = { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true }
  const spine: SimulationParams = {
    initialPortfolio: 200_000,
    annualSpendingReal: 50_000,
    stockWeight: 1,
    people: [retiree({ pia: 0 })],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: ZERO_MARKET,
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    spendingRule: { ...GUARDRAILS, cutBeforeAge: 90, raiseBeforeAge: 90, skipInflationAfterLoss: false, startingRate: 0.5, holdFigureReal: 30_000 },
  }
  /** The same household on the tax overlay with tax off: the overlay's tax-off arithmetic is the spine's. */
  const taxOff: SimulationParams = { ...spine, overlay: { taxEnabled: false, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: 200_000 }, filing: 'single' } }
  const ZERO_YEAR = { tax: { federal: 0, state: 0 }, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } }

  const seen = (p: SimulationParams) => {
    foldSeen.on = true
    foldSeen.passes = []
    const d = dist(simulate(p, 1))
    foldSeen.on = false
    expect(foldSeen.passes, '[test setup] one future, one fold').toHaveLength(1)
    return { d, pass: foldSeen.passes[0]! }
  }

  for (const [label, p] of [
    ['the spine', spine],
    ['a tax-off overlay', taxOff],
  ] as const) {
    it(`${label}: the run-out year carries its net less its opening, $26,000, and year 4 tax and premiums 0`, () => {
      const { d, pass } = seen(p)
      // D first: the rule runs out in year 3.
      expect(pass.depletionYear).toBe(3)
      expect(read(d.rule).depletionYears).toEqual([3])
      // The two figures the shortfall reads, by hand: the opening $34,500 and the recorded change $10,500 (1.21 × $50,000
      // less $50,000), so the net $60,500.
      expect(pass.opening[3]).toBeCloseTo(34_500, 9)
      expect(pass.delta[3]).toBeCloseTo(10_500, 9)
      expect(pass.tail).toEqual([{ t: 3, kind: 'run-out', shortfall: expect.closeTo(26_000, 9) as number }, { t: 4, kind: 'retired', ...ZERO_YEAR }])
    })
  }

  it('the reading reduces to the spine: the tax-off overlay’s reading and tail are the spine’s', () => {
    const a = seen(spine)
    const b = seen(taxOff)
    expect(b.d.rule).toEqual(a.d.rule)
    expect(b.d.depletionYears).toEqual(a.d.depletionYears)
    expect(b.pass.tail).toEqual(a.pass.tail)
    // Presence (insight 029): the tails compared are not empty, the future's rule runs out in year 3 on both loops.
    expect(read(a.d.rule).depletionYears).toEqual([3])
    expect(a.pass.tail).toHaveLength(2)
  })

  for (const [label, p] of [
    ['the spine', spine],
    ['a tax-off overlay', taxOff],
  ] as const) {
    it(`U4 (KTD5, KTD7), ${label}: the reading counts the run-out year at what it paid and year 4 at the $0 its income leaves, and fact 3's block holds year 4 in the everyone-living base, a household of one's`, () => {
      const d = dist(simulate(p, 1))
      const r = read(d.rule)
      // D first: the rule runs out in year 3.
      expect(r.depletionYears).toEqual([3])
      // Years 0 to 2 keep their recorded ratios: the plan, then 1.1 and 1.21 after the two raises (above).
      expect(r.medianRatioByYear[0]).toBe(1)
      expect(r.medianRatioByYear[1]).toBeCloseTo(1.1, 12)
      expect(r.medianRatioByYear[2]).toBeCloseTo(1.21, 12)
      // Year 3, the run-out year (KTD4): the ask is $50,000 + $10,500 = $60,500. Its need before the hold ($50,000, no
      // income) plus the $10,500 is above 0, so there is no surplus; $60,500 less the $26,000 unpaid is $34,500, a ratio of
      // 34,500 ÷ 50,000 = 0.69, under the 1.21 the rule asked (carried at the ask, it read 1.21).
      expect(r.medianRatioByYear[3]).toBeCloseTo(0.69, 9)
      // Year 4 (KTD3): no income, no medical, no loan, so living less the need is $50,000 − $50,000 = $0 left, tax and
      // premiums 0 (the spine's convention): $0 paid, a ratio of 0 (carried at the ask, it read 1.21).
      expect(r.medianRatioByYear[4]).toBe(0)
      // Fact 3's block: one pair, year 4 (the year after D; the run-out year is left out). One person, so no first death
      // and the everyone-living base (the parent plan's R9 convention); the one-of-you base is absent, never $0. Its
      // essentials are the $30,000 that has to hold; its one future has a year that left nothing; and the plan as entered
      // ($200,000 at $50,000 a year, no growth) is out of money by year 4 too.
      const block = {
        couple: { livingPaid: 0, livingEntered: 50_000, essentialsLow: 30_000, essentialsHigh: 30_000, years: 1, futures: 1, yearsWithNothing: 1, futuresWithNothing: 1, yearsEnteredOut: 1 },
      }
      expect(r.afterRunOut).toEqual(block)
      expect('alone' in r.afterRunOut!).toBe(false)
      // The facts carry the reading's block as it is.
      expect(reduceRuleFacts(r, [70], d.depletionYears).afterRunOut).toEqual(block)
    })
  }

  it('U4 (KTD5, R6): a tail missing a year the fold reads throws inside the rule pass’s catch: the rule reads unread with the fold’s reason, and every entered field is the run’s own', () => {
    const whole = dist(simulate(spine, 1))
    foldSeen.drop = true
    const short = dist(simulate(spine, 1))
    foldSeen.drop = false
    // D first: the whole run's rule runs out in year 3, so the dropped entry is year 4's.
    expect(read(whole.rule).depletionYears).toEqual([3])
    const { rule: a, ...restWhole } = whole
    const { rule: b, ...restShort } = short
    expect(a).toBeDefined()
    expect(b).toMatchObject({ unread: true, style: 'guardrails' })
    expect(b !== undefined && 'unread' in b ? b.reason : '').toMatch(/^the rule’s pass failed in future 0: \[spendingRule\] foldRuleFuture: .*year 4/)
    expect(restShort).toEqual(restWhole)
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
        // Every FUNDED year asks exactly the plan: each ratio is (L + 0) ÷ L = 1. From a future's run-out year on it reads
        // what the year paid (the year after a run-out, U4, KTD5), never above its last ask, 1: under 1 only in a future
        // that had run out by then. So a year's median is never above 1, and exactly 1 where at most ⌊(n − 1) ÷ 2⌋ of its n
        // futures had run out (the middle value, or both middle values, is then a 1).
        let exact = 0
        r.medianRatioByYear.forEach((m, t) => {
          const n = r.livingCountByYear[t] ?? 0
          if (n === 0) return expect(m).toBe(RULE_NO_VALUE)
          expect(m, `year ${t}`).toBeLessThanOrEqual(1)
          if ((r.ranOutByYear[t] ?? 0) <= Math.floor((n - 1) / 2)) {
            expect(m, `year ${t}`).toBe(1)
            exact++
          }
        })
        expect(exact, '[test setup] some year reads exactly the plan').toBeGreaterThan(0)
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
/** Both loops, for a fixture that must read the same through each. */
const loops = [
  ['runDecumulation', spineLoop],
  ['runTaxAwareDecumulation (all Roth, no Medicare)', rothLoop],
] as const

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

// ===========================================================================
// THROUGH BOTH LOOPS: THE AGE YEAR AND A DEATH YEAR, WITH THE QUIET FIELDS IN EACH (U4 step 3; insight 014)
// ===========================================================================
/** Every count a future's tally keeps, so a fixture asserts the quiet ones at 0 as well. */
const countsOf = (p: RulePass) => ({
  cuts: p.tally.cuts,
  stopped: p.tally.cutsStoppedWhole,
  afterDeath: p.tally.cutsAfterDeath,
  raises: p.tally.raises,
  skips: p.tally.skips,
  held: p.tally.yearsAtEssentials,
})
const NO_COUNTS = { cuts: 0, stopped: 0, afterDeath: 0, raises: 0, skips: 0, held: 0 }
/** The skip's line at a market inflation of 3%: the real return a nominal 0 comes to, 1 ÷ 1.03 − 1 = −2.913%. */
const LINE_AT_3 = 1 / 1.03 - 1

describe('the rails’ two ages and a first death, through both loops, with the quiet fields in each year (R1, R5f, R5g)', () => {
  // The plan's bullet, in the final form: "a rate past the upper rail" is savings behind the steady path past the
  // trigger, and "under the lower rail" is savings ahead of it with the year's rate under the level line. The cut's age
  // is 80 and the raise's 75; each test reads the age in the year it is read. 80,000 of living spending, all cuttable.
  const AGE_RULE = { ...GUARDRAILS, cutBeforeAge: 80, raiseBeforeAge: 75 }

  // THE CUT'S AGE. The skip on (the market's line −2.913%, prices 3% a year). The steady market grows 25% a year and the
  // markets earn 0, so savings fall behind the steady path on the same draws; the entered plan draws 80,000 a year and
  // credits nothing.
  //   year 0: 2,000,000, draws 80,000 (x = 1: the start; a return of 0 is above the line)        → 1,920,000
  //           steady (2,000,000 − 80,000) × 1.25 = 2,400,000
  //   year 1: 1,920,000, draws 80,000. x = 2,400,000 ÷ 1,920,000 = 1.25 > 1.2; the return −10% is under the line
  //                                                                                              → 1,840,000 × 0.9 = 1,656,000
  //           steady (2,400,000 − 80,000) × 1.25 = 2,900,000
  //     the first person 79 (under 80): a cut and the skip, both taken (neither alone leaves year 2 paid by income):
  //       m = 0.9 × (1 ÷ 1.03) = 0.873786; year 2 spends 72,000 ÷ 1.03 = 69,902.91             → 1,586,097.09
  //     the first person 80 (at the cut's age): no cut; the skip alone, m = 1 ÷ 1.03; year 2 spends 77,669.90
  //                                                                                              → 1,578,330.10
  //   year 2, the last: a return of 0, no skip. x = 0.873786 × 2,900,000 ÷ 1,656,000 = 1.530 at 80 (0.970874 × 1.7512 =
  //     1.700 at 81): no cut is due, so not even the held-back flag a cut due in a future's last year carries.
  for (const [name, loop] of loops) {
    it(`the cut’s age: at 79 savings past the trigger cut, at 80 they do not and the skip still does, through ${name}`, () => {
      const run = (firstPersonAge: number) => {
        const p = passOf(AGE_RULE, yearTerms(3, 80_000, 80_000), { dollars: fill(3, 80_000), credits: fill(3, 0) }, {
          facts: { ...FACTS, firstPersonAge },
          steadyGrowth: 1.25,
          skip: { zeroNominalReal: LINE_AT_3, priceRates: fill(3, 0.03) },
        })
        const r = loop(2_000_000, [0, -0.1, 0], fill(3, 80_000), { pass: p })
        ;[2_000_000, 1_920_000, 1_656_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(r.depletionYear).toBe(NEVER_DEPLETED)
        return { p, r }
      }
      const under = run(78)
      expect(under.p.tally.events).toEqual([0, RULE_EVENT.cut | RULE_EVENT.skip, 0])
      ;[80_000, 80_000, CUT_ONCE / 1.03].forEach((x, t) => expect(under.p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      expect(under.p.state.m).toBeCloseTo(0.9 / 1.03, 15)
      expect(countsOf(under.p)).toEqual({ ...NO_COUNTS, cuts: 1, skips: 1 })
      expect(under.r.terminalReal).toBeCloseTo(1_656_000 - CUT_ONCE / 1.03, 4)

      const at = run(79)
      expect(at.p.tally.events).toEqual([0, RULE_EVENT.skip, 0])
      ;[80_000, 80_000, 80_000 / 1.03].forEach((x, t) => expect(at.p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      expect(at.p.state.m).toBeCloseTo(1 / 1.03, 15)
      expect(countsOf(at.p)).toEqual({ ...NO_COUNTS, skips: 1 })
      expect(at.r.terminalReal).toBeCloseTo(1_656_000 - 80_000 / 1.03, 4)
    })
  }

  // THE RAISE'S AGE. The skip off; a steady growth of 1; nothing credited.
  //   year 0: 2,000,000, draws 80,000 (x = 1; the starting rate 4%, so the level line 0.8 × 4% = 3.2%)
  //                                                                       → 1,920,000 × 2,560,000 ÷ 1,920,000; steady 1,920,000
  //   year 1: 2,560,000. x = 1,920,000 ÷ 2,560,000 = 0.75 < 0.8, and 80,000 ÷ 2,560,000 = 3.125% < 3.2% → 2,480,000; steady 1,840,000
  //     the first person 74 (under 75): a raise, m → 1.1; year 2 spends 88,000                    → 2,392,000
  //     the first person 75 (at the raise's age): nothing; year 2 spends 80,000                   → 2,400,000
  //   year 2, the last: x = 1.1 × 1,840,000 ÷ 2,480,000 = 0.816, quiet. At m = 1, x = 0.742 is under 0.8 but the rate
  //     80,000 ÷ 2,480,000 = 3.226% is not under 3.2% (and the age is 76): nothing.
  for (const [name, loop] of loops) {
    it(`the raise’s age: at 74 savings past the trigger raise, at 75 they do not, through ${name}`, () => {
      const run = (firstPersonAge: number) => {
        const p = passOf({ ...AGE_RULE, skipInflationAfterLoss: false }, yearTerms(3, 80_000, 80_000), { dollars: fill(3, 80_000), credits: fill(3, 0) }, {
          facts: { ...FACTS, firstPersonAge },
        })
        const r = loop(2_000_000, [2_560_000 / 1_920_000 - 1, 0, 0], fill(3, 80_000), { pass: p })
        ;[2_000_000, 2_560_000, 2_480_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(r.depletionYear).toBe(NEVER_DEPLETED)
        return { p, r }
      }
      const under = run(73)
      expect(under.p.tally.events).toEqual([0, RULE_EVENT.raise, 0])
      ;[80_000, 80_000, 88_000].forEach((x, t) => expect(under.p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      expect(under.p.state.m).toBeCloseTo(1.1, 15)
      expect(countsOf(under.p)).toEqual({ ...NO_COUNTS, raises: 1 })
      expect(under.r.terminalReal).toBeCloseTo(2_392_000, 4)

      const at = run(74)
      expect(at.p.tally.events).toEqual([0, 0, 0])
      expect(at.p.tally.ruleLiving).toEqual(fill(3, 80_000))
      expect(at.p.state.m).toBe(1)
      expect(countsOf(at.p)).toEqual(NO_COUNTS)
      expect(at.r.terminalReal).toBeCloseTo(2_400_000, 4)
    })
  }

  // A FIRST DEATH INSIDE THE RUN (R5f): year 1 is the survivor's first year, with savings past a trigger in it. The skip
  // off. The multiplier is 1 at the death, so the restart's scale is 1 under every reading of it.
  //   behind (the steady market 25% a year, the markets 0 in year 0 and 25% after):
  //     year 0: 2,000,000 → 1,920,000; steady 2,400,000.
  //     year 1, the death: x would read 2,400,000 ÷ 1,920,000 = 1.25, a cut. The restart sets the steady path to
  //       1,920,000 and the starting rate to 80,000 ÷ 1,920,000 = 4.1667%, and fires nothing → 1,840,000 × 1.25 = 2,300,000;
  //       steady (1,920,000 − 80,000) × 1.25 = 2,300,000.
  //     year 2: x = 2,300,000 ÷ 2,300,000 = 1, quiet (with no restart the steady path would be (2,400,000 − 80,000) × 1.25
  //       = 2,900,000, and x = 1.26 a cut)                                    → 2,220,000 × 1.25 = 2,775,000; steady 2,775,000
  //     year 3, the last: x = 1                                                                            → 2,695,000
  //   ahead (the markets 33.3% in year 0 and 0 after, a steady growth of 1):
  //     year 0: 2,000,000 → 1,920,000 × 2,560,000 ÷ 1,920,000; steady 1,920,000.
  //     year 1, the death: x would read 0.75 with the rate 3.125% under 3.2%, a raise. The restart sets the steady path
  //       to 2,560,000 and the starting rate to 80,000 ÷ 2,560,000 = 3.125%, and fires nothing     → 2,480,000; steady 2,480,000
  //     year 2: x = 1 → 2,400,000. Year 3, the last: x = 1                                         → 2,320,000
  // Each year spends 80,000: the multiplier is 1 on both sides of the death.
  for (const [market, returns, steadyGrowth, openings, terminal, startingRate, without] of [
    ['behind', [0, 0.25, 0.25, 0], 1.25, [2_000_000, 1_920_000, 2_300_000, 2_775_000], 2_695_000, 80_000 / 1_920_000, RULE_EVENT.cut],
    ['ahead', [2_560_000 / 1_920_000 - 1, 0, 0, 0], 1, [2_000_000, 2_560_000, 2_480_000, 2_400_000], 2_320_000, 80_000 / 2_560_000, RULE_EVENT.raise],
  ] as const) {
    for (const [name, loop] of loops) {
      it(`a death year with savings ${market} the steady path fires nothing and sets the rule again from its own year, through ${name}`, () => {
        const pass = (firstDeathYear: number | undefined) =>
          passOf({ ...GUARDRAILS, skipInflationAfterLoss: false }, yearTerms(4, 80_000, 80_000), { dollars: fill(4, 80_000), credits: fill(4, 0) }, {
            facts: { ...FACTS, firstDeathYear },
            steadyGrowth,
          })
        const p = pass(1)
        const r = loop(2_000_000, returns, fill(4, 80_000), { pass: p })
        expect(p.tally.events).toEqual([0, RULE_EVENT.reset, 0, 0])
        openings.forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(p.tally.ruleLiving).toEqual(fill(4, 80_000))
        expect(countsOf(p)).toEqual(NO_COUNTS)
        expect(p.state.m).toBe(1)
        expect(p.state.centreScale).toBe(1)
        expect(p.state.startingRate).toBeCloseTo(startingRate, 12)
        expect(r.terminalReal).toBeCloseTo(terminal, 4)
        expect(r.depletionYear).toBe(NEVER_DEPLETED)
        // The witness: with no death the same year's savings fire the move the restart held back.
        const q = pass(undefined)
        loop(2_000_000, returns, fill(4, 80_000), { pass: q })
        expect(q.tally.events[1]).toBe(without)
      })
    }
  }
})

describe('R5e: a budget window with dollars to cut follows that year’s living spending, through both loops', () => {
  // GUARDRAILS. 80,000 of living spending, all cuttable, but in years 3 and 4: a window of 40,000, all of it cuttable.
  // The entered plan draws and credits each year's figure, so the steady path stays at 2,000,000. Year 1's cut takes m
  // to 0.9, a multiplier on each year's own living spending (R5e): the window years spend 0.9 × 40,000 = 36,000, a cut
  // of 4,000, never 40,000 − 0.1 × 80,000 = 32,000 (the start year's dollars cut).
  //   year 0: 2,000,000, draws 80,000 (x = 1)                                  → 1,920,000 × 1,600,000 ÷ 1,920,000
  //   year 1: 1,600,000, draws 80,000 (x = 1.25: a cut, m → 0.9)                → 1,520,000 × 2,000,000 ÷ 1,520,000
  //   year 2: 2,000,000, draws 72,000 (x = 0.9: quiet)                          → 1,928,000 × 2,000,000 ÷ 1,928,000
  //   year 3: 2,000,000, draws 36,000 (x = 0.9: quiet; 4,000 cut of 40,000 cuttable: not at the essentials)
  //                                                                              → 1,964,000 × 2,000,000 ÷ 1,964,000
  //   year 4: the same
  //   year 5: 2,000,000, draws 72,000 (the window closes)                       → 1,928,000 × 2,000,000 ÷ 1,928,000
  //   year 6: 2,000,000, draws 72,000, the last year                            → 1,928,000
  const T = { netUnclamped: 80_000, living: 80_000, cuttable: 80_000 }
  const W = { netUnclamped: 40_000, living: 40_000, cuttable: 40_000 }
  const TERMS = [T, T, T, W, W, T, T]
  const DOLLARS = TERMS.map((x) => x.netUnclamped)
  const RETURNS = [1_600_000 / 1_920_000, 2_000_000 / 1_520_000, 2_000_000 / 1_928_000, 2_000_000 / 1_964_000, 2_000_000 / 1_964_000, 2_000_000 / 1_928_000, 1].map((g) => g - 1)
  for (const [name, loop] of loops) {
    it(`Guardrails: a multiplier of 0.9 carried into a window year of 40,000 spends 36,000 (never 32,000), through ${name}`, () => {
      const p = passOf({ ...GUARDRAILS, skipInflationAfterLoss: false }, TERMS, { dollars: DOLLARS, credits: DOLLARS })
      const r = loop(2_000_000, RETURNS, DOLLARS, { pass: p })
      expect(p.tally.events).toEqual([0, RULE_EVENT.cut, 0, 0, 0, 0, 0])
      ;[80_000, 80_000, CUT_ONCE, 36_000, 36_000, CUT_ONCE, CUT_ONCE].forEach((x, t) => expect(p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      ;[0, 0, -8_000, -4_000, -4_000, -8_000, -8_000].forEach((x, t) => expect(p.tally.delta[t], `t=${t}`).toBeCloseTo(x, 4))
      ;[1, 1, 0.9, 0.9, 0.9, 0.9, 0.9].forEach((x, t) => expect(p.tally.ratio[t], `t=${t}`).toBeCloseTo(x, 12))
      expect(p.state.m).toBe(0.9)
      expect(countsOf(p)).toEqual({ ...NO_COUNTS, cuts: 1 })
      expect(r.depletionYear).toBe(NEVER_DEPLETED)
      expect(r.terminalReal).toBeCloseTo(1_928_000, 4)
    })
  }

  // FLOOR AND CEILING: its bounds are 85% and 120% of each year's own living spending. 80,000 in years 0 and 3, a window
  // of 40,000 in years 1 and 2, all cuttable; the entered plan draws and credits each year's figure, so the steady path
  // and the start year's savings are both 2,000,000.
  //   year 0: 2,000,000: m = min(1, max(1, 1)) = 1, spends 80,000                           → 1,920,000 × 1,600,000 ÷ 1,920,000
  //   year 1: 1,600,000: m = min(0.8, max(1, 0.8)) = 0.8, held at 0.85: 0.85 × 40,000 = 34,000     → 1,566,000 × 2,500,000 ÷ 1,566,000
  //   year 2: 2,500,000: m = min(1.25, max(1, 1.25)) = 1.25, held at 1.2: 1.2 × 40,000 = 48,000    → 2,452,000 × 2,000,000 ÷ 2,452,000
  //   year 3: 2,000,000: m = 1, spends 80,000, the last year                                 → 1,920,000
  // Limits held level from the start year, 68,000 and 96,000, would lift both window years to 68,000, above the plan's
  // 40,000 (the council, 2026-12-12: `docs/decisions/spending-rule-council-r5e-bounds.md`).
  // The ledger's bounds (KTD8) say the same: 68,000 and 96,000 in years 0 and 3, 34,000 and 48,000 in the window.
  const FC_TERMS = [T, W, W, T]
  const FC_DOLLARS = FC_TERMS.map((x) => x.netUnclamped)
  const FC_RETURNS = [1_600_000 / 1_920_000, 2_500_000 / 1_566_000, 2_000_000 / 2_452_000, 1].map((g) => g - 1)
  for (const [name, loop] of loops) {
    it(`Floor and Ceiling: a window year's two bounds are 85% and 120% of its own 40,000, through ${name}`, () => {
      const p = passOf(FLOOR_AND_CEILING, FC_TERMS, { dollars: FC_DOLLARS, credits: FC_DOLLARS })
      const r = loop(2_000_000, FC_RETURNS, FC_DOLLARS, { pass: p })
      expect(p.tally.events).toEqual([0, RULE_EVENT.atLowerBound, RULE_EVENT.atUpperBound, 0])
      ;[2_000_000, 1_600_000, 2_500_000, 2_000_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
      ;[80_000, 34_000, 48_000, 80_000].forEach((x, t) => expect(p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 4))
      ;[
        [68_000, 96_000],
        [34_000, 48_000],
        [34_000, 48_000],
        [68_000, 96_000],
      ].forEach(([lower, upper], t) => {
        const bounds = ruleLedgerYear(p, t, p.tally.ruleLiving[t]!).bounds
        expect(bounds?.lower, `t=${t}`).toBeCloseTo(lower!, 6)
        expect(bounds?.upper, `t=${t}`).toBeCloseTo(upper!, 6)
      })
      expect([p.tally.yearsAtLowerBound, p.tally.yearsAtUpperBound, p.tally.yearsAtEssentials]).toEqual([1, 1, 0])
      expect(r.depletionYear).toBe(NEVER_DEPLETED)
      expect(r.terminalReal).toBeCloseTo(1_920_000, 4)
    })
  }
})

describe('the cases no measurement run reaches, through both loops', () => {
  const RULE = { ...GUARDRAILS, skipInflationAfterLoss: false }
  const T80: SpendingRuleYearTerms = { netUnclamped: 80_000, living: 80_000, cuttable: 80_000 }

  // (a) A first death in or before the start year (R5a, R5f): one person works to year 2 and the other dies then (or a
  // year earlier), so year 2 is both the start year and the survivor's first year (or follows the death). Before it the
  // loop draws its own 10,000 a year and the rule does nothing; the markets earn 0; the starting rate is calculated.
  //   openings 2,000,000; 1,990,000; 1,980,000 (the start: the steady path 1,980,000, the starting rate
  //   80,000 ÷ 1,980,000 = 4.04%); 1,900,000; 1,820,000. x = 1 in every rule year (1,980,000 ÷ 1,980,000, 1,900,000 ÷
  //   1,900,000, 1,820,000 ÷ 1,820,000). The start year anchors once: no reset flag, and nothing fires.
  // The witness: with the death in year 3, a year after the start, year 3 restarts (the reset flag) and sets the
  // starting rate again, to 80,000 ÷ 1,900,000.
  const W_EARLY = [10_000, 10_000, 80_000, 80_000, 80_000]
  for (const [name, loop] of loops) {
    it(`(a) a death in or before the start year: the start year anchors once and fires nothing, through ${name}`, () => {
      const run = (firstDeathYear: number) => {
        const p = passOf(RULE, [undefined, undefined, T80, T80, T80], { dollars: W_EARLY, credits: fill(5, 0) }, { facts: { ...FACTS, startYear: 2, firstDeathYear } })
        const r = loop(2_000_000, fill(5, 0), W_EARLY, { pass: p })
        ;[2_000_000, 1_990_000, 1_980_000, 1_900_000, 1_820_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(r.terminalReal).toBeCloseTo(1_740_000, 4)
        return p
      }
      for (const d of [2, 1]) {
        const p = run(d)
        expect(p.tally.events, `death in year ${d}`).toEqual(fill(5, 0))
        expect(p.tally.ruleLiving, `death in year ${d}`).toEqual([RULE_NO_VALUE, RULE_NO_VALUE, 80_000, 80_000, 80_000])
        expect(p.state.startingRate, `death in year ${d}`).toBeCloseTo(80_000 / 1_980_000, 12)
        expect([p.state.m, p.state.centreScale], `death in year ${d}`).toEqual([1, 1])
        expect(countsOf(p), `death in year ${d}`).toEqual(NO_COUNTS)
      }
      const later = run(3)
      expect(later.tally.events).toEqual([0, 0, 0, RULE_EVENT.reset, 0])
      expect(later.state.startingRate).toBeCloseTo(80_000 / 1_900_000, 12)
    })
  }

  // (b) and (c): a due cut or skip whose landing year has no living spending (the medical at or above the spending:
  // L = 0) or nothing to cut (X = 0). It leaves m where it was, is flagged held back, and the landing year spends the
  // plan (KTD4 step 4: "a landing year with no living spending leaves m as it was"; the essentials share 1 − 0 ÷ L = 1
  // stops it whole). 80,000 of living spending, all cuttable, but in year 2.
  //   the cut: year 0 2,000,000 → 1,920,000 × 1,600,000 ÷ 1,920,000; year 1 1,600,000 against the steady 2,000,000
  //     (dollars credited back): x = 1.25, a cut is due → 2,000,000. Year 2: x = 1 → 1,920,000. Year 3: the steady path
  //     2,000,000, x = 1.04: quiet.
  //   the skip (the market's line −2.913%, prices 3%; a steady growth of 1, nothing credited): year 0 earns 0
  //     → 1,920,000; year 1 loses 10%, under the line: the skip is due, and x = 1,920,000 ÷ 1,920,000 = 1, no cut
  //     → 1,656,000. Year 2: steady 1,840,000, x = 1.11 → 1,576,000. Year 3: steady 1,760,000, x = 1.12: quiet.
  const NO_LIVING: SpendingRuleYearTerms = { netUnclamped: 80_000, living: 0, cuttable: 0 }
  const NOTHING_CUTTABLE: SpendingRuleYearTerms = { netUnclamped: 80_000, living: 80_000, cuttable: 0 }
  for (const [kind, landing] of [
    ['(b) no living spending', NO_LIVING],
    ['(c) nothing to cut', NOTHING_CUTTABLE],
  ] as const) {
    for (const [name, loop] of loops) {
      it(`${kind} in the landing year: a due cut is held back, spending at the plan, through ${name}`, () => {
        const p = passOf(RULE, [T80, T80, landing, T80], { dollars: fill(4, 80_000), credits: fill(4, 80_000) })
        const r = loop(2_000_000, [1_600_000 / 1_920_000 - 1, 2_000_000 / 1_520_000 - 1, 0, 0], fill(4, 80_000), { pass: p })
        expect(p.tally.events).toEqual([0, RULE_EVENT.cutWithheld, 0, 0])
        ;[2_000_000, 1_600_000, 2_000_000, 1_920_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(p.tally.ruleLiving).toEqual([80_000, 80_000, landing.living, 80_000])
        expect(p.tally.pendingCutWithout).toBeUndefined()
        expect(p.state.m).toBe(1)
        expect(countsOf(p)).toEqual(NO_COUNTS)
        expect(r.terminalReal).toBeCloseTo(1_840_000, 4)
      })

      it(`${kind} in the landing year: a due skip is held back, spending at the plan, through ${name}`, () => {
        const p = passOf(GUARDRAILS, [T80, T80, landing, T80], { dollars: fill(4, 80_000), credits: fill(4, 0) }, {
          skip: { zeroNominalReal: LINE_AT_3, priceRates: fill(4, 0.03) },
        })
        const r = loop(2_000_000, [0, -0.1, 0, 0], fill(4, 80_000), { pass: p })
        expect(p.tally.events).toEqual([0, RULE_EVENT.skipWithheld, 0, 0])
        ;[2_000_000, 1_920_000, 1_656_000, 1_576_000].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
        expect(p.tally.ruleLiving).toEqual([80_000, 80_000, landing.living, 80_000])
        expect(p.state.m).toBe(1)
        expect(countsOf(p)).toEqual(NO_COUNTS)
        expect(r.terminalReal).toBeCloseTo(1_496_000, 4)
      })
    }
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

describe('R5d: what the watched dollars count, through the tax loop', () => {
  // The entered pass's record IS the dollars D that step the steady path (KTD4), and the rule's own watched dollars set
  // the starting rate (R5r). Both are the year's draws (`taxOverlay.ts` reads `alloc`): money moved inside the savings
  // never counts. A conversion moves pre-tax to Roth and a required withdrawal's excess moves pre-tax to the brokerage
  // account; neither leaves the savings. The tax a conversion causes does leave them, so it counts.
  const fresh = (n: number): RuleEnteredRecord => ({ dollars: fill(n, 0), credits: fill(n, 0), exits: fill(n, 0) })

  it('a conversion: its amount stays out of D and its tax is in it, in the record and in the starting rate', () => {
    // One person, 60 (no age-65 addition, no senior bonus, no required withdrawal), single; $26,100 in pre-tax and
    // $1,000,000 in Roth; $40,000 a year; the markets earn 0; two years.
    //  - No conversion: the 40,000 is drawn across the two accounts by balance, 40,000 × 26,100 ÷ 1,026,100 = 1,017.44 of
    //    it from pre-tax, under the 2026 single deduction of $16,100 (Rev. Proc. 2025-32 §4.14(1)): no tax. D = 40,000 in
    //    each year.
    //  - Year 0 converts all 26,100: 26,100 − 16,100 = 10,000 taxed at 10% (the first single bracket runs to $12,400) is
    //    $1,000, paid from Roth (pre-tax is empty), so there is no tax on the tax: D = 41,000, never 40,000 + 26,100 =
    //    67,100. Year 1 has no conversion and no pre-tax: D = 40,000. Roth ends at 1,026,100 − 41,000 − 40,000 = 945,100.
    // The rule's pass on the converted plan (nothing fires: year 1's x is 985,100 ÷ 985,100 = 1) anchors on its own year
    // 0: the starting rate is 41,000 ÷ 1,026,100 = 3.996%, the opening savings the whole 1,026,100 (the conversion moves
    // money inside them).
    const HH: Household = { startCalendarYear: START, filing: 'single', owner: { birthYear: START - 60 } }
    const run = (conversions: readonly number[], rule: NonNullable<LoopRule>) =>
      runTaxAwareDecumulation({ taxable: 0, pretax: 26_100, roth: 1_000_000 }, fill(2, 0), fill(2, 0), fill(2, 40_000), 0.5, 'proportional', { taxEnabled: true, rmdEnabled: false, household: HH }, {
        conversions,
        spendingRule: rule,
      })
    const plain = fresh(2)
    run([], { record: plain })
    ;[40_000, 40_000].forEach((x, t) => expect(plain.dollars[t], `t=${t}`).toBeCloseTo(x, 6))
    const converted = fresh(2)
    const res = run([26_100], { record: converted })
    ;[41_000, 40_000].forEach((x, t) => expect(converted.dollars[t], `t=${t}`).toBeCloseTo(x, 6))
    expect(converted.credits).toEqual([0, 0])
    // The witness that the conversion ran: pre-tax is empty and Roth holds what is left of both.
    expect(res.finalBuckets.pretax).toBe(0)
    expect(res.finalBuckets.roth).toBeCloseTo(945_100, 6)
    // The starting rate the rule's own pass sets reads the same dollars.
    const p = passOf({ ...GUARDRAILS, skipInflationAfterLoss: false }, yearTerms(2, 40_000, 20_000), converted)
    run([26_100], { pass: p })
    expect(p.tally.opening[0]).toBe(1_026_100)
    expect(p.state.startingRate).toBeCloseTo(41_000 / 1_026_100, 12)
    expect(p.tally.events).toEqual([0, 0])
  })

  it('a required withdrawal larger than the year’s need, moved to the brokerage account, leaves D at the need', () => {
    // One person, 80 (born 1946, so required withdrawals began at 70½), single; $101,000 in pre-tax and $500,000 in Roth;
    // $2,000 a year, pre-tax first; the markets earn 0; two years.
    //   year 0: the required withdrawal is 101,000 ÷ 20.2 (the Uniform Lifetime Table at 80) = $5,000. The year's need,
    //     2,000, comes from pre-tax; the other 3,000 moves to the brokerage account. The 5,000 is under the deduction
    //     (16,100, the age-65 addition 2,050, the senior bonus 6,000): no tax. D = 2,000, never 5,000.
    //   year 1: pre-tax holds 101,000 − 5,000 = 96,000, so the withdrawal is 96,000 ÷ 19.4 (at 81) = 4,948.45: D = 2,000
    //     again, and 4,948.45 − 2,000 = 2,948.45 more moves. The brokerage account ends at 3,000 + 2,948.45 = 5,948.45.
    // Neither move is a year-end credit either: the record's credits are 0.
    const HH: Household = { startCalendarYear: START, filing: 'single', owner: { birthYear: START - 80 } }
    const record = fresh(2)
    const res = runTaxAwareDecumulation({ taxable: 0, pretax: 101_000, roth: 500_000 }, fill(2, 0), fill(2, 0), fill(2, 2_000), 0.5, 'pre-tax-first', { taxEnabled: true, rmdEnabled: true, household: HH }, {
      spendingRule: { record },
    })
    ;[2_000, 2_000].forEach((x, t) => expect(record.dollars[t], `t=${t}`).toBeCloseTo(x, 6))
    expect(record.credits).toEqual([0, 0])
    expect(res.finalBuckets.taxable).toBeCloseTo(3_000 + 96_000 / 19.4 - 2_000, 6)
    expect(res.totalTaxPaidReal).toBe(0)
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

/** A market that earns exactly 0 real in every year, both legs (so the steady growth is 1), with no inflation figure. */
const ZERO_MARKET: MarketAssumptions = {
  stock: { mean: 0, stdDev: 0 },
  bond: { mean: 0, stdDev: 0 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0,
  space: 'simple',
  returnsAreReal: true,
}
/** The tax loop on `plan`'s $1,000,000, all of it in Roth with no Medicare priced: no tax, so the spine's arithmetic. */
const ROTH_OVERLAY = { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 1_000_000 }, filing: 'single' } as OverlayParams
/** One person, 65, retired; $1,000,000 at 50/50 on `ZERO_MARKET`, $40,000 a year, a hold figure of $20,000, six years, a
 *  40% stock drop at the opening of year 2, and Guardrails with the skip off. Two futures, both alike (no spread). */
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

describe('the steady path steps on the ENTERED pass’s dollars, and the essentials pass never writes them (KTD4, KTD6)', () => {
  // One person, 65, retired; $1,000,000 at 50/50 on a market that earns exactly 0 (so the steady growth is 1), $40,000
  // a year, a hold figure of $20,000 (20,000 cuttable), six years, and a 40% stock drop at the opening of year 2 (`plan`).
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

describe('the skip through simulate: a market drop fires it into the following year, and its frame as simulate builds it (R5h, R5i, KTD5)', () => {
  /** The price index's two rates (`medicareCostTrend`, the 2026 Trustees Reports: the Social Security report's CPI index,
   *  2.41% a year through the printed table's last year, 2035; the Medicare report's ultimate, 2.4% after it). Sim year t's
   *  skip is the step from calendar 2026 + t into the next: 2.41% for t = 0 to 8, 2.4% from t = 9. */
  const { cpiNearTermAvg: NEAR, cpiUltimate: ULTIMATE } = medicareCostTrend.value
  const SKIP_RULE = { ...GUARDRAILS, holdFigureReal: 20_000 }
  /** `ZERO_MARKET` with the market's inflation at 3%: the skip's line is 1 ÷ 1.03 − 1 = −2.913%, under an ordinary 0. */
  const AT_3: MarketAssumptions = { ...ZERO_MARKET, inflation: { mean: 0.03, stdDev: 0 } }

  // A STOCK DROP. `plan` on the tax loop (all Roth, no tax) with the skip on and the market's inflation at 3%. A drop opens
  // year 2, and that year's stocks earn a nominal 0, a real 1 ÷ 1.03 − 1 (the stress's own return, `shockYearStockReturn`).
  //   year 0: 1,000,000 → 960,000; year 1 → 920,000 (460,000 in each half). Every ordinary return is 0, above the line.
  //   year 2: a 4% drop leaves 441,600 + 460,000 = 901,600, 0.98 of the total. x = 920,000 ÷ 901,600 = 1.02, quiet. The
  //     year's return is the drop compounded with the year's growth: 0.98 × (0.5 ÷ 1.03 + 0.5) − 1 = 0.98 × 0.985437 − 1
  //     = −3.427%, under the line: the skip. (The drop alone, −2%, and the growth alone, −1.456%, are each above it.)
  //     Its size is year 2's step on the price index, calendar 2028 into 2029, 2.41%: from year 3 on the year spends
  //     40,000 ÷ 1.0241 = $39,058.69.                           → 861,600: 430,800 ÷ 1.03 + 430,800 = 849,052.43
  //   year 3: x = 0.976467 × 880,000 ÷ 849,052.43 = 1.012      → 849,052.43 − 39,058.69 = 809,993.74
  //   year 4: x = 0.976467 × 840,000 ÷ 809,993.74 = 1.013      → 770,935.06
  //   year 5: x = 0.976467 × 800,000 ÷ 770,935.06 = 1.013, the last                                 → 731,876.37
  //   One skip, nothing else.
  // A 2% drop leaves 0.99: 0.99 × 0.985437 − 1 = −2.442%, above the line: nothing (a trigger at the index's 2.41%, −2.353%, would skip).
  const SKIPPED = 40_000 / (1 + NEAR)
  it('the tax loop through simulate: a 4% drop in year 2 skips the raise into year 3 (the drop compounded with the growth); a 2% drop does not', () => {
    const run = (drop: number) => read(dist(simulate(plan({ market: AT_3, overlay: ROTH_OVERLAY, spendingRule: SKIP_RULE, stockShocks: [{ year: 2, drop }] }), 4)).rule)
    const fired = run(0.04)
    expect(fired.skips).toEqual([1, 1])
    expect({ cuts: fired.cuts, raises: fired.raises, held: fired.yearsAtEssentials }).toEqual({ cuts: [0, 0], raises: [0, 0], held: [0, 0] })
    ;[1, 1, 1, 1 / (1 + NEAR), 1 / (1 + NEAR), 1 / (1 + NEAR)].forEach((x, t) => expect(fired.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
    expect(fired.lowestRatioYear).toEqual([3, 3])
    fired.lowestRuleLiving.forEach((x) => expect(x).toBeCloseTo(SKIPPED, 6))
    expect(fired.depletionYears).toEqual([NEVER_DEPLETED, NEVER_DEPLETED])
    const quiet = run(0.02)
    expect(quiet.skips).toEqual([0, 0])
    expect(quiet.medianRatioByYear).toEqual(fill(6, 1))
  })

  it('the spine, its pass built by hand (simulate refuses the skip without the tax overlay): the same drop, the same skip', () => {
    // The same years by hand through `runDecumulation`: the drop handed to the loop, year 2's stock return set to a
    // nominal 0 at 3% as simulate sets it, and the frame typed: the market's line 1 ÷ 1.03 − 1 and the index's 2.41%.
    const RS = [0, 0, 1 / 1.03 - 1, 0, 0, 0]
    const run = (drop: number) => {
      const p = passOf(GUARDRAILS, yearTerms(6, 40_000, 20_000), { dollars: fill(6, 40_000), credits: fill(6, 0) }, {
        skip: { zeroNominalReal: LINE_AT_3, priceRates: fill(6, NEAR) },
      })
      const r = runDecumulation({ stock: 500_000, bond: 500_000 }, RS, fill(6, 0), fill(6, 40_000), 0.5, undefined, undefined, [{ year: 2, drop }], { pass: p })
      return { p, r }
    }
    const { p, r } = run(0.04)
    expect(p.tally.events).toEqual([0, 0, RULE_EVENT.skip, 0, 0, 0])
    const y3 = 430_800 / 1.03 + 430_800
    ;[1_000_000, 960_000, 901_600, y3, y3 - SKIPPED, y3 - 2 * SKIPPED].forEach((x, t) => expect(p.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
    ;[40_000, 40_000, 40_000, SKIPPED, SKIPPED, SKIPPED].forEach((x, t) => expect(p.tally.ruleLiving[t], `t=${t}`).toBeCloseTo(x, 6))
    expect(countsOf(p)).toEqual({ ...NO_COUNTS, skips: 1 })
    expect(r.terminalReal).toBeCloseTo(y3 - 3 * SKIPPED, 4)
    expect(run(0.02).p.tally.events).toEqual(fill(6, 0))
  })

  // THE FRAME. (1) The market's inflation 0 and the markets earning exactly 0 real: every year's return is exactly a
  // nominal 0, on the line 1 ÷ (1 + 0) − 1 = 0, so every year skips. Each skip's size is its own year's step on the price
  // index, never the market's 0%: 2.41% for sim years 0 to 8, 2.4% for year 9. Over 11 years the multiplier is 1 ÷ 1.0241^t
  // through year 9, and 1 ÷ (1.0241^9 × 1.024) in year 10:
  //   year 1: 1 ÷ 1.0241 = 0.976467; year 9: 1 ÷ 1.239028 = 0.807084; year 10: 1 ÷ (1.239028 × 1.024) = 0.788168.
  //   Ten skips land (year 10's has no year to land in). Nothing else fires: x falls under 0.8 from year 8 (year 9:
  //   0.807084 × 640,000 ÷ 672,091 = 0.769), but the year's rate stays above the level line 0.8 × 4% = 3.2% (year 9:
  //   32,283 ÷ 672,091 = 4.80%), and the essentials share 0.5 is never reached.
  // A market a hair above 0 (1e-9 a year, both legs) skips nothing.
  it('through simulate, a year whose nominal return is exactly 0 skips at the index’s rate for that year, and a year a hair above 0 does not', () => {
    const run = (mean: number) =>
      read(
        dist(
          simulate(
            plan({
              market: { ...ZERO_MARKET, stock: { mean, stdDev: 0 }, bond: { mean, stdDev: 0 } },
              stockShocks: undefined,
              maxHorizonYears: 11,
              overlay: ROTH_OVERLAY,
              spendingRule: SKIP_RULE,
            }),
            4,
          ),
        ).rule,
      )
    const exact = run(0)
    let m = 1
    for (let t = 0; t < 11; t++) {
      expect(exact.medianRatioByYear[t], `t=${t}`).toBeCloseTo(m, 12)
      m /= 1 + (t <= 8 ? NEAR : ULTIMATE)
    }
    expect(exact.medianRatioByYear[9]).toBeCloseTo(1 / (1 + NEAR) ** 9, 12)
    expect(exact.medianRatioByYear[10]).toBeCloseTo(1 / ((1 + NEAR) ** 9 * (1 + ULTIMATE)), 12)
    expect(exact.skips).toEqual([10, 10])
    expect({ cuts: exact.cuts, raises: exact.raises, held: exact.yearsAtEssentials }).toEqual({ cuts: [0, 0], raises: [0, 0], held: [0, 0] })
    const hair = run(1e-9)
    expect(hair.skips).toEqual([0, 0])
    expect(hair.medianRatioByYear).toEqual(fill(11, 1))
  })

  // (2) The trigger reads the market's figure and the size the index's. The market's inflation 2%, under the index's, all stocks:
  // a drop of 0 in year 2 leaves the total as it was and sets that year's return to exactly a nominal 0 at 2%,
  // 1 ÷ 1.02 − 1 = −1.961%, on the line. It skips, where a trigger read at the index's 2.41% (1 ÷ 1.0241 − 1 = −2.353%)
  // would not. The size is the index's 2.41%, never the market's 2%: from year 3 the year spends 40,000 ÷ 1.0241 =
  // $39,058.69, never 40,000 ÷ 1.02 = $39,215.69.
  //   year 0: 1,000,000 → 960,000; year 1 → 920,000; year 2: x = 1 → 880,000 ÷ 1.02 = 862,745.10; year 3: x = 0.976467 ×
  //   880,000 ÷ 862,745.10 = 0.996, and every other return is 0: one skip, nothing else.
  it('through simulate, the trigger reads the market’s inflation and the size the index’s rate', () => {
    const r = read(dist(simulate(plan({ market: { ...AT_3, inflation: { mean: 0.02, stdDev: 0 } }, stockWeight: 1, overlay: ROTH_OVERLAY, spendingRule: SKIP_RULE, stockShocks: [{ year: 2, drop: 0 }] }), 4)).rule)
    expect(r.skips).toEqual([1, 1])
    ;[1, 1, 1, 1 / (1 + NEAR), 1 / (1 + NEAR), 1 / (1 + NEAR)].forEach((x, t) => expect(r.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
    r.lowestRuleLiving.forEach((x) => expect(x).toBeCloseTo(SKIPPED, 6))
    expect({ cuts: r.cuts, raises: r.raises }).toEqual({ cuts: [0, 0], raises: [0, 0] })
  })

  // The plan's two round figures, where the index's rate is the one typed (a pass built by hand, through both loops):
  // $80,000 on a year whose return is exactly the market's line at 3% becomes 80,000 ÷ 1.03 = $77,669.90 at an index
  // rate of 3%, and 80,000 ÷ 1.024 = $78,125.00 at 2.4%. A return a hair above the 3% line skips nothing at either rate,
  // though at 2.4% it sits under the line a 2.4% trigger would read (1 ÷ 1.024 − 1 = −2.344%): the trigger reads the
  // market's figure. (Year 1's x is 1,920,000 ÷ 1,864,077.67 = 1.03, quiet, and its return of 0 skips nothing.)
  for (const [name, loop] of loops) {
    for (const [rate, spent] of [
      [0.03, 80_000 / 1.03],
      [0.024, 78_125],
    ] as const) {
      it(`a return exactly on the 3% line skips at the typed ${rate * 100}% (${spent.toFixed(2)}), and a hair above does not, through ${name}`, () => {
        const run = (r0: number) => {
          const p = passOf(GUARDRAILS, yearTerms(2, 80_000, 80_000), { dollars: fill(2, 80_000), credits: fill(2, 0) }, {
            skip: { zeroNominalReal: LINE_AT_3, priceRates: fill(2, rate) },
          })
          loop(2_000_000, [r0, 0], fill(2, 80_000), { pass: p })
          return p
        }
        const on = run(LINE_AT_3)
        expect(on.tally.events).toEqual([RULE_EVENT.skip, 0])
        expect(on.tally.ruleLiving[1]).toBeCloseTo(spent, 6)
        const above = run(LINE_AT_3 + 1e-9)
        expect(above.tally.events).toEqual([0, 0])
        expect(above.tally.ruleLiving).toEqual([80_000, 80_000])
      })
    }
  }
})

describe('F2: a market drop sized by hand either side of the cut trigger, through simulate on both loops', () => {
  // `plan` (the skip off): year 2 opens against the steady 920,000 with 460,000 in each half, so a cut is due where
  // x = 920,000 ÷ S is over 1.2, that is S under 766,666.67: a stock drop of more than a third.
  //   a 33.4% drop: 460,000 × 0.666 + 460,000 = 766,360; x = 1.20048, a cut in year 2 landing in year 3 (m 0.9; the
  //     essentials share 0.5 bounds nothing). After it: year 3 726,360 against 880,000 (x = 0.9 × 1.2115 = 1.090), year 4
  //     690,360 against 840,000 (1.095), year 5 654,360 against 800,000 (1.100): quiet.
  //   a 33.3% drop: 766,820; x = 1.19976, quiet. The gap then widens on the same draws (R5p's first way): year 3 opens
  //     726,820 against 880,000, x = 1.21075, a cut landing in year 4; year 4 686,820 (x = 0.9 × 840,000 ÷ 686,820 =
  //     1.101), year 5 650,820 (1.106): quiet.
  for (const [label, over] of [
    ['the spine', {}],
    ['the tax loop (all Roth, no Medicare)', { overlay: ROTH_OVERLAY }],
  ] as const) {
    it(`${label}: a 33.4% drop cuts in the crossing year, a 33.3% drop does not (its cut comes a year later)`, () => {
      const run = (drop: number) => read(dist(simulate(plan({ ...over, stockShocks: [{ year: 2, drop }] }), 4)).rule)
      const past = run(0.334)
      ;[1, 1, 1, 0.9, 0.9, 0.9].forEach((x, t) => expect(past.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
      expect({ cuts: past.cuts, year: past.lowestRatioYear }).toEqual({ cuts: [1, 1], year: [3, 3] })
      const short = run(0.333)
      ;[1, 1, 1, 1, 0.9, 0.9].forEach((x, t) => expect(short.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
      expect({ cuts: short.cuts, year: short.lowestRatioYear }).toEqual({ cuts: [1, 1], year: [4, 4] })
    })
  }
})

describe('savings lost today, before the first year opens (`lostTodayReal`, a what-if’s stock fall): the same line as a market drop’s', () => {
  // `plan` at 0% returns, opening on what the fall left, no drop in the run. The line starts from the savings before it.
  //   GUARDRAILS, 1,000,000 less 200,000: year 0 opens 800,000 and draws 40,000; x = 1,000,000 ÷ 800,000 = 1.25 > 1.2, a cut
  //   into year 1; the line → 960,000. Year 1: 760,000, draws 36,000 (0.9 × 960,000 ÷ 760,000 = 1.137, quiet), and quiet on
  //   to year 5. Told nothing, x = 800,000 ÷ 800,000 = 1 in year 0 and in every year: no cut.
  //   A TYPED 5%: the plan's own share is 40,000 of the 1,000,000, 4%, so the scale is 1.25 and year 0's x is 1: no cut.
  //   FLOOR AND CEILING, 1,000,000 less 100,000: year 1 is 860,000 ÷ 960,000 = 0.89583 of the plan, and so each year after.
  //   Less 200,000: 760,000 ÷ 960,000 = 0.79, held at the lower limit, 0.85.
  const guard = (startingRate: number | 'calculated'): SpendingRule => ({ ...GUARDRAILS, skipInflationAfterLoss: false, holdFigureReal: 20_000, startingRate })
  const FC: SpendingRule = { ...FLOOR_AND_CEILING, holdFigureReal: 20_000 }
  for (const [label, overlay] of [
    ['the spine', (_left: number) => ({})],
    ['the tax loop (all Roth, no Medicare)', (left: number) => ({ overlay: { ...ROTH_OVERLAY, buckets: { taxable: 0, pretax: 0, roth: left } } as OverlayParams })],
  ] as const) {
    const run = (lost: number, rule: SpendingRule, told = true) =>
      read(dist(simulate(plan({ ...overlay(1_000_000 - lost), initialPortfolio: 1_000_000 - lost, stockShocks: undefined, spendingRule: told ? { ...rule, lostTodayReal: lost } : rule }), 4)).rule)
    it(`${label}: Guardrails cuts once, the year after the fall; told nothing of the fall it never does`, () => {
      const r = run(200_000, guard('calculated'))
      expect(r.cuts).toEqual([1, 1])
      ;[1, 0.9, 0.9, 0.9, 0.9, 0.9].forEach((x, t) => expect(r.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
      expect(run(200_000, guard('calculated'), false).medianRatioByYear).toEqual(fill(6, 1))
      expect(run(200_000, guard(0.05)).medianRatioByYear, 'a typed 5%').toEqual(fill(6, 1))
    })
    it(`${label}: Floor and Ceiling spends less from the year after the fall`, () => {
      ;[1, ...fill(5, 860 / 960)].forEach((x, t) => expect(run(100_000, FC).medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 10))
      ;[1, 0.85, 0.85].forEach((x, t) => expect(run(200_000, FC).medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
    })
  }

  // THE SKIP, at 3% inflation: a nominal 0 is a real 1 ÷ 1.03 − 1 = −2.913%. A year that grows by 0 after a 4% fall is −4%,
  // under it: the raise for inflation is skipped into year 1. After a 2% fall it is −2%: none.
  // THE START YEAR: a style that starts in year 2 never reads a fall today.
  const T: SpendingRuleYearTerms = { netUnclamped: 40_000, living: 40_000, cuttable: 20_000 }
  for (const [name, loop] of loops) {
    it(`the fall is in the first year's return for the skip, and a later start never reads it, through ${name}`, () => {
      const skips = (lost: number) => {
        const p = passOf({ ...GUARDRAILS, lostTodayReal: lost }, fill(3, 0).map(() => T), { dollars: fill(3, 40_000), credits: fill(3, 0) }, { skip: { zeroNominalReal: LINE_AT_3, priceRates: fill(3, 0.0241) } })
        loop(1_000_000 - lost, fill(3, 0), fill(3, 40_000), { pass: p })
        expect(p.state.startOpening).toBeCloseTo(1_000_000, 6)
        return [p.tally.events[0], p.tally.ruleLiving[1]!] as const
      }
      expect(skips(40_000)[0]).toBe(RULE_EVENT.skip)
      expect(skips(40_000)[1]).toBeCloseTo(40_000 / 1.0241, 6)
      expect(skips(20_000)).toEqual([0, 40_000])
      const W = [10_000, 10_000, 40_000, 40_000]
      const late = passOf({ ...FLOOR_AND_CEILING, lostTodayReal: 200_000 }, [undefined, undefined, T, T], { dollars: W, credits: fill(4, 0) }, { facts: { ...FACTS, startYear: 2 } })
      loop(820_000, fill(4, 0), W, { pass: late })
      expect([late.state.startOpening, late.tally.ruleLiving[3]]).toEqual([800_000, 40_000])
    })
  }

  // A TYPED SHARE AND A CAR: year 0 needs 100,000, 60,000 of it the car. Without the car it draws 40,000, 4% of the 1,000,000
  // before the fall, so the scale is typed ÷ 4% and the bar 1,000,000 ÷ 800,000 ÷ (typed ÷ 4%) = 5% ÷ typed.
  for (const [name, loop] of loops) {
    it(`a typed share and a car in the year of the fall: the bar is 5% over the share typed, through ${name}`, () => {
      const W = [100_000, 40_000, 40_000]
      for (const [typed, x] of [[0.03, 5 / 3], [0.04, 1.25], [0.05, 1]] as const) {
        const p = passOf({ ...GUARDRAILS, skipInflationAfterLoss: false, startingRate: typed, lostTodayReal: 200_000 }, [{ ...T, netUnclamped: 100_000, oneOffs: 60_000 }, T, T], { dollars: W, credits: fill(3, 0) })
        const full = withSharesWithoutOneOffs(p, (short) => loop(800_000, fill(3, 0), W, { pass: short }), () => false)
        loop(800_000, fill(3, 0), W, { pass: { ...full, shareRun: { year: 0, share: undefined } } })
        const row = ruleLedgerYear(full, 0, 100_000)
        expect(row.test!.x, String(typed)).toBeCloseTo(x, 10)
        expect([row.watchedRate, row.startingShareWithout]).toEqual([0.125, ['purchase']])
        expect(row.startingShare).toBeCloseTo(0.04, 12)
      }
    })
  }

  it('the year table names the share of the savings before the fall as the one the rule starts from', () => {
    const p = passOf({ ...GUARDRAILS, skipInflationAfterLoss: false, lostTodayReal: 200_000 }, fill(2, 0).map(() => T), { dollars: fill(2, 40_000), credits: fill(2, 0) })
    spineLoop(800_000, [0, 0], [40_000, 40_000], { pass: p })
    // 40,000 is 5% of the 800,000 left and 4% of the 1,000,000 before.
    expect(ruleLedgerYear(p, 0, 40_000)).toMatchObject({ watchedRate: 0.05, startingShare: 0.04, startingShareWithout: [] })
    expect(ruleLedgerYear(p, 1, 36_000)).not.toHaveProperty('startingShare')
  })

  it('a fall that is not a dollar figure above 0 is refused by name', () => {
    for (const lostTodayReal of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(simulate(plan({ stockShocks: undefined, spendingRule: { ...guard('calculated'), lostTodayReal } }), 4), String(lostTodayReal)).toMatchObject({ indeterminate: true, reason: expect.stringContaining('lostTodayReal') })
    }
  })
})

describe('a market drop in the style’s first year counts as falling behind: the on-track line starts before the drop', () => {
  // `plan` again (0% returns, so the steady growth is 1), the 40% stock drop now at the opening of year 0:
  // 500,000 × 0.6 + 500,000 = 800,000, against an on-track line that starts at the 1,000,000 held before it.
  //   GUARDRAILS, a calculated start (40,000 ÷ 1,000,000 = 4%):
  //   year 0: 800,000, draws 40,000 (x = 1,000,000 ÷ 800,000 = 1.25 > 1.2: a cut, landing in year 1); steady → 960,000
  //   year 1: 760,000, draws 36,000 (x = 0.9 × 960,000 ÷ 760,000 = 1.137: quiet); then 724,000 (1.144), 688,000 (1.151),
  //   652,000 (1.160), 616,000 (1.169): one cut. (A line started after the drop reads x = 1 every year and never cuts.)
  //   A TYPED 5%: the scale is 5% over the plan's own 4%, 1.25, so year 0's x is 1.25 ÷ 1.25 = 1, and year 5's 1 × 800,000 ÷
  //   600,000 ÷ 1.25 = 1.067: no cut. (The own share read off the fallen 800,000 is 5% too: a scale of 1, and a cut.)
  //   A TYPED 4% is the calculated start's own figure: the same one cut. (Off the fallen savings, year 1 cuts again.)
  //   FLOOR AND CEILING on a 20% drop: 900,000. Year 0 spends the plan. Year 1: 860,000 ÷ 960,000 = 0.89583, held between
  //   0.85 and 1.2: 40,000 × 0.89583 = 35,833.33. At 0% both sides then shrink alike, so every year reads 0.89583.
  //   On the 40% drop year 1 reads 760,000 ÷ 960,000 = 0.79, held at the lower limit: 34,000.
  const NOW = (drop: number) => ({ stockShocks: [{ year: 0, drop }] })
  const guard = (startingRate: number | 'calculated'): SpendingRule => ({ ...GUARDRAILS, skipInflationAfterLoss: false, holdFigureReal: 20_000, startingRate })
  for (const [label, over] of [
    ['the spine', {}],
    ['the tax loop (all Roth, no Medicare)', { overlay: ROTH_OVERLAY }],
  ] as const) {
    const ratios = (drop: number, spendingRule: SpendingRule) => read(dist(simulate(plan({ ...over, ...NOW(drop), spendingRule }), 4)).rule)
    it(`${label}: Guardrails cuts once, the year after the drop; a typed start is scaled by the share drawn before it`, () => {
      for (const start of ['calculated', 0.04] as const) {
        const r = ratios(0.4, guard(start))
        expect(r.cuts, String(start)).toEqual([1, 1])
        ;[1, 0.9, 0.9, 0.9, 0.9, 0.9].forEach((x, t) => expect(r.medianRatioByYear[t], `${start} t=${t}`).toBeCloseTo(x, 12))
      }
      const typed = ratios(0.4, guard(0.05))
      expect(typed.cuts).toEqual([0, 0])
      expect(typed.medianRatioByYear).toEqual(fill(6, 1))
    })
    it(`${label}: Floor and Ceiling spends the plan in the drop's year and less from the next`, () => {
      const mild = ratios(0.2, { ...FLOOR_AND_CEILING, holdFigureReal: 20_000 })
      ;[1, ...fill(5, 860 / 960)].forEach((x, t) => expect(mild.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 10))
      expect(mild.lowestRuleLiving[0]).toBeCloseTo(35_833.33, 2)
      const deep = ratios(0.4, { ...FLOOR_AND_CEILING, holdFigureReal: 20_000 })
      ;[1, 0.85, 0.85].forEach((x, t) => expect(deep.medianRatioByYear[t], `t=${t}`).toBeCloseTo(x, 12))
    })
  }

  // THE LATER START YEAR: work stops in year 2 and the drop lands then. Two years at 10,000 with nothing earned, from
  // 1,020,000: year 2 opens 1,000,000, falls to 800,000, and the five rule years are the ones above.
  // THE LEVEL LINE: a raise needs a share drawn under 0.8 × the starting share. Year 0 draws 40,000 of 800,000 and cuts;
  // the savings then recover to 1,100,000: x = 0.9 × 960,000 ÷ 1,100,000 = 0.785, under 0.8, and 36,000 ÷ 1,100,000 =
  // 3.27% is over 0.8 × 4% = 3.2%: no raise. (0.8 of the 5% read off the fallen savings is 4%: a raise.) At 1,200,000 the
  // share is 3%: a raise, so the arm can fire.
  const T: SpendingRuleYearTerms = { netUnclamped: 40_000, living: 40_000, cuttable: 20_000 }
  const RULE: SpendingRule = { ...GUARDRAILS, skipInflationAfterLoss: false }
  const dropLoops = [
    ['runDecumulation', (total: number, rs: readonly number[], w: readonly number[], year: number, pass: RulePass) => runDecumulation({ stock: total / 2, bond: total / 2 }, rs, rs, w, 0.5, undefined, undefined, [{ year, drop: 0.4 }], { pass })],
    [
      'runTaxAwareDecumulation (all Roth, no Medicare)',
      (total: number, rs: readonly number[], w: readonly number[], year: number, pass: RulePass) =>
        runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: total }, rs, rs, w, 0.5, 'proportional', { taxEnabled: true, rmdEnabled: false, household: ROTH_ONLY }, { spendingRule: { pass }, stockShocks: [{ year, drop: 0.4 }] }),
    ],
  ] as const
  const all = { stockShocks: [{ year: 0, drop: 1 }] }
  const wipe = {
    runDecumulation: (pass: RulePass) => runDecumulation({ stock: 1_000_000, bond: 0 }, fill(2, 0), fill(2, 0), fill(2, 40_000), 1, undefined, undefined, all.stockShocks, { pass }),
    'runTaxAwareDecumulation (all Roth, no Medicare)': (pass: RulePass) =>
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 1_000_000 }, fill(2, 0), fill(2, 0), fill(2, 40_000), 1, 'proportional', { taxEnabled: true, rmdEnabled: false, household: ROTH_ONLY }, { spendingRule: { pass }, ...all }),
  }
  for (const [name, loop] of dropLoops) {
    it(`a drop in the year work stops, after two working years, through ${name}`, () => {
      const W = [10_000, 10_000, ...fill(4, 40_000)]
      const run = (rule: SpendingRule) => {
        const p = passOf(rule, [undefined, undefined, T, T, T, T], { dollars: W, credits: fill(6, 0) }, { facts: { ...FACTS, startYear: 2 } })
        loop(1_020_000, fill(6, 0), W, 2, p)
        return p
      }
      const g = run(RULE)
      ;[1_020_000, 1_010_000, 800_000, 760_000, 724_000, 688_000].forEach((x, t) => expect(g.tally.opening[t], `t=${t}`).toBeCloseTo(x, 4))
      expect(g.tally.events).toEqual([0, 0, RULE_EVENT.cut, 0, 0, 0])
      expect(g.state.startingRate).toBeCloseTo(0.04, 12)
      ;[40_000, 36_000, 36_000, 36_000].forEach((x, i) => expect(g.tally.ruleLiving[2 + i]).toBeCloseTo(x, 6))
      const f = run(FLOOR_AND_CEILING)
      ;[40_000, 34_000].forEach((x, i) => expect(f.tally.ruleLiving[2 + i]).toBeCloseTo(x, 6))
      expect(f.tally.events[2]).toBe(0)
      expect(f.tally.events[3]).toBe(RULE_EVENT.atLowerBound)
    })
    it(`a car bought in the drop's year: the share worked out without it is read over the savings before the drop too, through ${name}`, () => {
      // Year 0 needs 100,000, 60,000 of it the car. Without the car it draws 40,000: 4% of the 1,000,000, never 5% of 800,000.
      const car = { ...T, netUnclamped: 100_000, oneOffs: 60_000 }
      const W = [100_000, 40_000, 40_000]
      const p = passOf(RULE, [car, T, T], { dollars: W, credits: fill(3, 0) })
      const out = withSharesWithoutOneOffs(p, (short) => loop(1_000_000, fill(3, 0), W, 0, short), () => false)
      expect(out.sharesWithoutOneOffs?.get(0)?.share).toBeCloseTo(0.04, 12)
    })
    it(`a drop that takes everything leaves the line at what was there before it, through ${name}`, () => {
      const p = passOf(FLOOR_AND_CEILING, fill(2, 0).map(() => T), { dollars: fill(2, 40_000), credits: fill(2, 0) })
      wipe[name](p)
      expect([p.tally.opening[0], p.state.startOpening, p.state.steadySavings]).toEqual([0, 1_000_000, 1_000_000])
    })
    it(`a raise is held to the share drawn before the drop, through ${name}`, () => {
      const run = (recovered: number) => {
        const p = passOf(RULE, fill(3, 0).map(() => T), { dollars: fill(3, 40_000), credits: fill(3, 0) })
        loop(1_000_000, [recovered / 760_000 - 1, 0, 0], fill(3, 40_000), 0, p)
        expect(p.tally.opening[1]).toBeCloseTo(recovered, 4)
        return p.tally.events.slice(0, 2)
      }
      expect(run(1_100_000)).toEqual([RULE_EVENT.cut, 0])
      expect(run(1_200_000)).toEqual([RULE_EVENT.cut, RULE_EVENT.raise])
    })
  }
})

describe('one person on drawn lifespans: the death ends the run, and the reading is read and finite (KTD6, KTD7)', () => {
  // One person, 70, on sampled lifespans: each future ends in its own death year (at least a year out), so a year's
  // population is the futures still living and no future has a survivor year. The reading is read, every figure is a
  // finite number (the no-value sentinel is one), the living count starts at every future and never rises, and no
  // survivor year and no after-death cut is counted.
  const one = spineCouple({ people: [retiree({})], paths: 200 })
  const ROTH_700 = { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 700 }, filing: 'single' } as OverlayParams
  for (const [label, params] of [
    ['the spine, Guardrails with the skip off', withRule(one, { ...GUARDRAILS, skipInflationAfterLoss: false })],
    ['the tax loop (all Roth), Guardrails with the skip on', withRule({ ...one, overlay: ROTH_700 }, GUARDRAILS)],
    ['the spine, Floor and Ceiling', withRule(one, FLOOR_AND_CEILING)],
  ] as const) {
    it(label, () => {
      const d = dist(simulate(params, 13))
      const r = read(d.rule)
      const perFuture = [r.depletionYears, r.lowestRatio, r.lowestRatioYear, r.lowestRuleLiving, r.lowestPlanLiving, r.cuts, r.cutsStoppedWhole, r.raises, r.skips, r.yearsAtEssentials, r.yearsAtLowerBound, r.yearsAtUpperBound, r.yearsAbovePlan, r.cutsAfterDeath]
      for (const xs of perFuture) {
        expect(xs).toHaveLength(one.paths)
        expect(xs.every((x) => Number.isFinite(x))).toBe(true)
      }
      for (const xs of [r.medianRatioByYear, r.livingCountByYear, r.survivorMedianRatioByYear, r.survivorCountByYear, r.survivorRanOutByYear, r.survivorPlanLivingByYear, r.survivorLowerLimitByYear, r.couplePlanLivingByYear]) {
        expect(xs).toHaveLength(one.maxHorizonYears)
        expect(xs.every((x) => Number.isFinite(x))).toBe(true)
      }
      // A household of one has no survivor year to plan for; its own living spending is there every year.
      expect(r.survivorPlanLivingByYear).toEqual(fill(one.maxHorizonYears, RULE_NO_VALUE))
      expect(r.survivorLowerLimitByYear).toEqual(fill(one.maxHorizonYears, RULE_NO_VALUE))
      expect(r.couplePlanLivingByYear.every((x) => x > 0)).toBe(true)
      expect(Number.isFinite(r.survivalFraction)).toBe(true)
      // Every future lives its first year; the count never rises; and deaths end futures inside the window.
      expect(r.livingCountByYear[0]).toBe(one.paths)
      r.livingCountByYear.forEach((n, t) => {
        if (t > 0) expect(n, `t=${t}`).toBeLessThanOrEqual(r.livingCountByYear[t - 1]!)
        expect(r.medianRatioByYear[t] === RULE_NO_VALUE, `t=${t}`).toBe(n === 0)
      })
      expect(r.livingCountByYear.at(-1)!).toBeLessThan(one.paths)
      expect(r.survivorCountByYear).toEqual(fill(one.maxHorizonYears, 0))
      expect(r.survivorRanOutByYear).toEqual(fill(one.maxHorizonYears, 0))
      expect(r.survivorMedianRatioByYear).toEqual(fill(one.maxHorizonYears, RULE_NO_VALUE))
      expect(r.cutsAfterDeath).toEqual(fill(one.paths, 0))
      // Presence: the rule moved spending on these futures.
      expect(sum(r.cuts) + sum(r.raises) + sum(r.skips) + sum(r.yearsAtLowerBound) + sum(r.yearsAtUpperBound)).toBeGreaterThan(0)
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
    // The three quiet breaks (the plan's *Minor faults*: the b9-83 review, U2's review (g)); each computes, and each runs
    // something other than the rule.
    ['a cut trigger of 0 (fires on float noise)', { ...noSkip, cutTriggerShare: 0 }, {}, 'spendingRule cutTriggerShare must be above 0 (a trigger of 0 fires on float noise in a steady year)'],
    ['a raise trigger of 0 (fires on float noise)', { ...noSkip, raiseTriggerShare: 0 }, {}, 'spendingRule raiseTriggerShare must be above 0 (a trigger of 0 fires on float noise in a steady year)'],
    ['a cut size above 1 (a negative multiplier)', { ...noSkip, cutSize: 1.01 }, {}, 'spendingRule cutSize must be at most 1 (a cut above the whole of living spending makes the multiplier negative)'],
    ['a typed starting rate of 0 (no year has rails)', { ...noSkip, startingRate: 0 }, {}, 'spendingRule startingRate must be above 0 when typed (a typed 0 makes the test’s scale 0, so no year has rails and the rule never fires)'],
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

  it('NOT refused: a hold figure above the spending (the engine clamps it), any range a household may choose, and the edges of the three quiet breaks', () => {
    expect(check({ ...noSkip, holdFigureReal: 1_000 })).toBeNull()
    expect(check({ ...noSkip, cutSize: 0.9, raiseSize: 3, cutTriggerShare: 5, cutBeforeAge: 200 })).toBeNull()
    // A cut of exactly the whole of living spending (multiplier 0, never negative), a step size of 0 (that half off, on
    // purpose), the smallest positive trigger and typed rate: each computes the rule as written.
    expect(check({ ...noSkip, cutSize: 1, raiseSize: 0 })).toBeNull()
    expect(check({ ...noSkip, cutTriggerShare: 1e-9, raiseTriggerShare: 1e-9, startingRate: 1e-9 })).toBeNull()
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
    // Packed as typed arrays, each buffer distinct (each joins the transfer list).
    expect(wire.rule.depletionYears).toBeInstanceOf(Int32Array)
    expect(wire.rule.lowestRatio).toBeInstanceOf(Float64Array)
    // 31 since U11 round 2, item P1 (`survivorRanOutByYear`).
    expect(new Set(ruleWireBuffers(wire.rule)).size).toBe(31)
    const back = fromWire(wire)
    if (!back.ok) throw new Error('[test] the wire did not resolve')
    expect(back.result.distribution.rule).toEqual(direct.rule)
    // Pass 3c's run-level figures ride beside the buffers by clone, never a buffer: whole through a real structured clone
    // (the worker's postMessage), on a Floor and Ceiling run whose futures meet its lower limit (so figures are compared).
    const pf = withRule(seed('retired', 60), FLOOR_AND_CEILING)
    const fcDirect = read(dist(simulate(pf, 21)).rule)
    expect(fcDirect.limitsMet.couple ?? fcDirect.limitsMet.alone, 'a base met, so the round trip compares figures').toBeDefined()
    const fcWire = runEngine(pf, 21)
    if (fcWire.kind !== 'resolved' || fcWire.rule === undefined || 'unread' in fcWire.rule) throw new Error('[test] expected a read Floor and Ceiling rule')
    expect(new Set(ruleWireBuffers(fcWire.rule)).size).toBe(31)
    const cloned = fromWire(structuredClone(fcWire))
    if (!cloned.ok) throw new Error('[test] the cloned wire did not resolve')
    expect(cloned.result.distribution.rule).toEqual(fcDirect)
    // The year after a run-out (U4, KTD7): fact 3's block rides beside the buffers by clone, never a buffer (still 31), on
    // the stressed spine couple, where futures run out with years after them in both bases (so both are compared).
    const ps = withRule(spineCouple({ paths: 200 }), { ...GUARDRAILS, skipInflationAfterLoss: false })
    const psDirect = read(dist(simulate(ps, 21)).rule)
    expect(psDirect.afterRunOut?.couple, 'a year after a run-out with everyone living').toBeDefined()
    expect(psDirect.afterRunOut?.alone, 'and one on their own').toBeDefined()
    const psWire = runEngine(ps, 21)
    if (psWire.kind !== 'resolved' || psWire.rule === undefined || 'unread' in psWire.rule) throw new Error('[test] expected a read rule on the spine couple')
    expect(new Set(ruleWireBuffers(psWire.rule)).size).toBe(31)
    const psBack = fromWire(structuredClone(psWire))
    if (!psBack.ok) throw new Error('[test] the cloned wire did not resolve')
    expect(psBack.result.distribution.rule).toEqual(psDirect)
    expect((psBack.result.distribution.rule as SpendingRuleRead).afterRunOut).toEqual(psDirect.afterRunOut)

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

describe('summarize tags the rule’s reading for the screens (`ruleSummary`: its count and R13’s facts), presence-keyed', () => {
  const p = withRule(seed('retired', 60), GUARDRAILS)
  const out = simulate(p, 21)
  if (out.indeterminate || out.infeasible) throw new Error('[test] expected a resolved run')
  const direct = out.distribution
  const reading = read(direct.rule)
  /** The same run with the rule pass's lasting share replaced by a hand figure: the entered pass's own share stays. */
  const withShare = (share: number) => ({ ...out, distribution: { ...direct, rule: { ...reading, survivalFraction: share } } })

  it('the count is the headline’s pipeline on the RULE pass’s share, never the entered pass’s (band edges by hand: 65%, 85%, 98%)', () => {
    // 62% lasts under the rule: 6 of 10, under the 65% edge, so off-track; the money runs out late, never "already failing".
    const low = summarize(withShare(0.62), p, 21)
    if (low.ruleSummary?.kind !== 'read') throw new Error('[test] expected a read summary')
    expect(low.ruleSummary.style).toBe('guardrails')
    expect(low.ruleSummary.headline.xOfTen.value).toBe(6)
    expect(low.ruleSummary.headline.outcomeState).toBe('off-track')
    // 98.6% rounds to 99% on the 1% grid: at or past the 98% edge, so the ceiling's state, its count held at 9.
    const high = summarize(withShare(0.986), p, 21)
    if (high.ruleSummary?.kind !== 'read') throw new Error('[test] expected a read summary')
    expect(high.ruleSummary.headline.xOfTen.value).toBe(9)
    expect(high.ruleSummary.headline.outcomeState).toBe('over-funded')
    // 84.4% rounds to 84%: one grid step under the 85% edge, so borderline at 8 of 10.
    const mid = summarize(withShare(0.844), p, 21)
    if (mid.ruleSummary?.kind !== 'read') throw new Error('[test] expected a read summary')
    expect(mid.ruleSummary.headline.xOfTen.value).toBe(8)
    expect(mid.ruleSummary.headline.outcomeState).toBe('borderline')
    // The entered headline never moved with the rule's share.
    expect(low.headline).toEqual(high.headline)
    expect(low.headline).toEqual(summarize(out, p, 21).headline)
  })

  it('the facts are the one reducing function’s, on this run’s own rule pass, entered run-out years and people’s ages', () => {
    const s = summarize(out, p, 21)
    if (s.ruleSummary?.kind !== 'read') throw new Error('[test] expected a read summary')
    expect(s.ruleSummary.facts).toEqual(reduceRuleFacts(reading, p.people.map((x) => x.currentAge), direct.depletionYears))
    // The age matters to the facts (the drift's age is the younger's): `retired`'s second person, 65 beside 66.
    expect(p.people.map((x) => x.currentAge), '[test setup] the second person is the younger').toEqual([66, 65])
    expect(s.ruleSummary.facts.futures).toBe(60)
    expect(s.ruleSummary.facts.drift?.person).toBe(1)
    expect(s.ruleSummary.facts.drift?.year).toBe((s.ruleSummary.facts.drift?.age ?? 0) - 65)
  })

  it('an unread reading passes through with its style and reason; a run with no rule carries no `ruleSummary` key; both cross the wire as built', () => {
    const planted = { ...p, _spendingRulePlant: { pathIndex: 0, fault: 'throw' as const } }
    const unreadOut = simulate(planted, 21)
    if (unreadOut.indeterminate || unreadOut.infeasible) throw new Error('[test] expected a resolved run')
    const unreadRule = unreadOut.distribution.rule
    if (unreadRule === undefined || !('unread' in unreadRule)) throw new Error('[test] expected an unread rule')
    expect(summarize(unreadOut, planted, 21).ruleSummary).toEqual({ kind: 'unread', style: 'guardrails', reason: unreadRule.reason })
    const unreadWired = fromWire(runEngine(planted, 21))
    if (!unreadWired.ok) throw new Error('[test] the wire did not resolve')
    expect(unreadWired.result.ruleSummary).toEqual({ kind: 'unread', style: 'guardrails', reason: unreadRule.reason })

    const wired = fromWire(runEngine(p, 21))
    if (!wired.ok) throw new Error('[test] the wire did not resolve')
    expect(wired.result.ruleSummary).toEqual(summarize(out, p, 21).ruleSummary)
    // Council P's Q1: the count above the plan and its typical years ride inside the facts, through a real structured clone
    // (the worker's postMessage), on a run where some future spent above the plan (so the two are compared, not absent).
    const cloned = fromWire(structuredClone(runEngine(p, 21)))
    if (!cloned.ok || cloned.result.ruleSummary?.kind !== 'read') throw new Error('[test] the cloned wire did not resolve to a read summary')
    const facts = cloned.result.ruleSummary.facts
    expect(facts.yearAbovePlanFutures).toBeGreaterThan(0)
    expect([facts.yearAbovePlanFutures, facts.yearsAbovePlanMedian]).toEqual([reading.yearsAbovePlan.filter((n) => n > 0).length, reduceRuleFacts(reading, p.people.map((x) => x.currentAge), direct.depletionYears).yearsAbovePlanMedian])

    const bare = seed('retired', 60)
    const bareOut = simulate(bare, 21)
    if (bareOut.indeterminate || bareOut.infeasible) throw new Error('[test] expected a resolved run')
    expect('ruleSummary' in summarize(bareOut, bare, 21)).toBe(false)
    const bareWired = fromWire(runEngine(bare, 21))
    if (!bareWired.ok) throw new Error('[test] the wire did not resolve')
    expect('ruleSummary' in bareWired.result).toBe(false)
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
      play(w, 3, 1_600_000, 80_000) // x = 2,000,000 ÷ 1,600,000 = 1.25 > 1.2: a cut, landing in year 4
      rulePassNet(w, 4, 2_000_000, 80_000)
      expect([w.tally.cuts, w.tally.cutsAfterDeath]).toEqual([1, inside])
    }
  })

  it('the settle is handed next year’s terms: a cut that would land in a covered year is held back, and none is pending', () => {
    // Years 0 and 1 draw 80,000 for living; in year 2 income covers it (a net of −10,000 before the hold).
    const covered: SpendingRuleYearTerms = { netUnclamped: -10_000, living: 80_000, cuttable: 80_000 }
    const p = passOf(RULE, [...yearTerms(2, 80_000, 80_000), covered], { dollars: fill(3, 80_000), credits: fill(3, 80_000) })
    play(p, 0, 2_000_000, 80_000)
    play(p, 1, 1_600_000, 80_000) // x = 2,000,000 ÷ 1,600,000 = 1.25 > 1.2: a cut is due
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
    rulePassSettle(p, 1, 80_000, -0.3) // x = 2,000,000 ÷ 1,600,000 = 1.25 > 1.2: a cut is due; the return is under the line: the skip is due too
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
  /** A tally with the given per-year ratios and dollars (and every count 0 but those given). Each year's recorded delta is
   *  its rule living less its plan living (R5t: the recorded spending is the plan plus the recorded delta), which the year
   *  after a run-out's run-out year reads (`runOutYearPaid`'s ask, KTD4). */
  const tallyOf = (ratio: number[], ruleLiving: number[], planLiving: number[], counts: Partial<RuleFutureTally> = {}): RuleFutureTally => ({
    ...newRuleFutureTally(),
    opening: ratio.map(() => 1),
    ratio,
    ruleLiving,
    planLiving,
    delta: ruleLiving.map((x, i) => x - planLiving[i]!),
    events: ratio.map(() => 0),
    ...counts,
  })

  /** Each year's terms: $80,000 of living spending, $32,000 of it cuttable (essentials $48,000), drawing $50,000. */
  const TERMS = (n: number): SpendingRuleYearTerms[] => Array.from({ length: n }, () => ({ netUnclamped: 50_000, living: 80_000, cuttable: 32_000 }))

  /** TERMS' essentials, $80,000 − $32,000, as fact 3's block carries them where every pair is one of these years. */
  const ESSENTIALS_48 = { essentialsLow: 48_000, essentialsHigh: 48_000 }

  // The year after a run-out (U4, KTD5): a run-out future carries its tail, the years from its run-out year to its last.
  type TailEntry = NonNullable<RulePass['runOutTail']>[number]
  /** The run-out year's entry: what the depletion test found unpaid (KTD4). */
  const outYear = (t: number, shortfall: number): TailEntry => ({ t, kind: 'run-out', shortfall })
  /** A retired year after the run-out: its federal income tax and its Medicare bill (every other tax and premium 0). */
  const paidYear = (t: number, federal: number, medicare: number): TailEntry => ({
    t,
    kind: 'retired',
    tax: { federal, state: 0 },
    premiums: { acaNet: 0, medicare, irmaaSurcharge: 0, medicareExtras: 0 },
  })
  /** A tail with `shortfall` unpaid in the run-out year D and every later year to the horizon untaxed and unbilled. On
   *  TERMS-shaped years (a need of $50,000 against $80,000 of living) each later year pays $80,000 − $50,000 = $30,000,
   *  a ratio of 0.375 wherever the last ask's cap is above it. */
  const tailAfter = (d: number, horizon: number, shortfall: number): TailEntry[] => [
    outYear(d, shortfall),
    ...Array.from({ length: horizon - d - 1 }, (_, i) => paidYear(d + 1 + i, 0, 0)),
  ]

  it('the lowest year from the start, what a year paid after the money runs out, the survivor years, and the medians', () => {
    const bins = newRuleReadingBins(4, 6)
    // Future 0: retired, lasts its 5 years, first death in year 4. Lowest 0.9, first reached in year 1 (72,000 of 80,000).
    foldRuleFuture(
      bins,
      0,
      { rule: GUARDRAILS, terms: TERMS(5), facts: { ...FACTS, firstDeathYear: 4 }, tally: tallyOf([1, 0.9, 0.9, 1.1, 1], [80_000, CUT_ONCE, CUT_ONCE, 88_000, 80_000], fill(5, 80_000), { cuts: 1, raises: 1 }) },
      5,
      NEVER_DEPLETED,
    )
    // Future 1: starts in year 2, runs out in year 3 (four years run), lives to year 4, first death in year 3.
    // Lowest from the start: 0.8 in year 3 (64,000 of 80,000), the rule's ask. What the years from the run-out paid (U4,
    // KTD5): year 3 asks $64,000 (a delta of −$16,000; the need $50,000 − $16,000 is above 0, so no surplus) with $8,000
    // unpaid, $56,000, a ratio of 0.7; year 4 pays $80,000 − $50,000 = $30,000 less $6,000 of Medicare, $24,000, under the
    // cap 0.8 × $80,000: 0.3.
    foldRuleFuture(
      bins,
      1,
      {
        rule: GUARDRAILS,
        terms: TERMS(5),
        facts: { ...FACTS, startYear: 2, firstDeathYear: 3 },
        tally: tallyOf([1, 1, 0.95, 0.8], [0, 0, 76_000, 64_000], [0, 0, 80_000, 80_000], { skips: 2 }),
        runOutTail: [outYear(3, 8_000), paidYear(4, 0, 6_000)],
      },
      5,
      3,
    )
    // Future 2: someone works through its whole run (the start year is its horizon): the rule never started.
    foldRuleFuture(bins, 2, { rule: GUARDRAILS, terms: TERMS(5), facts: { ...FACTS, startYear: 5 }, tally: tallyOf(fill(5, 1), fill(5, RULE_NO_VALUE), fill(5, RULE_NO_VALUE)) }, 5, NEVER_DEPLETED)
    // Future 3: a horizon of 0.
    foldRuleFutureUnrun(bins, 3)

    // Six plan figures, each its own value, so a swap between any two inside `finishRuleReading` reds (the review's M2).
    const plan = {
      survivorPlanLivingByYear: fill(6, 60_000),
      survivorLowerLimitByYear: fill(6, 51_000),
      couplePlanLivingByYear: fill(6, 80_000),
      coupleEssentialsByYear: fill(6, 48_000),
      survivorEssentialsByYear: fill(6, 36_000),
    }
    const r = finishRuleReading(bins, 'guardrails', 4, (sorted) => bandPercentile(sorted, 0.5), plan)
    // Every plan figure rides through as handed, each to its own field; a set that does not cover the run's six years, or
    // holds a not-a-number, is refused.
    for (const k of Object.keys(plan) as (keyof typeof plan)[]) expect(r[k], k).toEqual(plan[k])
    // No future's years stood on a limit (each spends $72,000 or more of $80,000 with $48,000 of essentials, or never ran),
    // so no base met one (pass 3c's run-level figures).
    expect(r.yearOnLimit).toEqual([0, 0, 0, 0])
    expect(r.limitsMet).toEqual({ couple: undefined, alone: undefined, lowerRatio: undefined })
    expect(() => finishRuleReading(newRuleReadingBins(4, 6), 'guardrails', 4, (s) => bandPercentile(s, 0.5), { ...plan, couplePlanLivingByYear: fill(5, 80_000) })).toThrow(/do not cover/)
    expect(() => finishRuleReading(newRuleReadingBins(4, 6), 'guardrails', 4, (s) => bandPercentile(s, 0.5), { ...plan, survivorLowerLimitByYear: [...fill(5, 1), Number.NaN] })).toThrow(/do not cover/)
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
    //   year 0 [1, 1, 1] → 1; year 1 [0.9, 1, 1] → 1; year 2 [0.9, 0.95, 1] → 0.95; year 3 [1.1, 0.7 (paid), 1] → 1;
    //   year 4 [1, 0.3 (paid), 1] → 1; year 5: nobody.
    expect(r.medianRatioByYear).toEqual([1, 1, 0.95, 1, 1, RULE_NO_VALUE])
    expect(r.livingCountByYear).toEqual([3, 3, 3, 3, 3, 0])
    // Survivor years: future 1 from year 3, future 0 from year 4. Year 3 holds future 1's paid 0.7 alone; year 4's two,
    // 0.3 and 1, have the median halfway: 0.65 (carried at the ask they read 0.8 and 0.9).
    expect(r.survivorCountByYear).toEqual([0, 0, 0, 1, 2, 0])
    expect(r.survivorMedianRatioByYear[3]).toBeCloseTo(0.7, 15)
    expect(r.survivorMedianRatioByYear[4]).toBeCloseTo(0.65, 12)
    // Fact 3's block: future 1's one year after its run-out, year 4, on their own: $24,000 paid of $80,000, $48,000 of it
    // essentials.
    expect(r.afterRunOut).toEqual({
      alone: { livingPaid: 24_000, livingEntered: 80_000, ...ESSENTIALS_48, years: 1, futures: 1, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 0 },
    })
    expect([r.survivorMedianRatioByYear[0], r.survivorMedianRatioByYear[5]]).toEqual([RULE_NO_VALUE, RULE_NO_VALUE])
  })

  it('U11 round 2, item P1: each survivor year counts the futures in it that had run out by then, its run-out year included, never a year before a future’s first death', () => {
    const bins = newRuleReadingBins(3, 6)
    // Future 0: lasts its 5 years, one of them on their own from year 2. In the survivor years 2 to 4, never run out.
    foldRuleFuture(bins, 0, { rule: FLOOR_AND_CEILING, terms: TERMS(5), facts: { ...FACTS, firstDeathYear: 2 }, tally: tallyOf(fill(5, 1), fill(5, 80_000), fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // Future 1: runs out in year 1 (two years run), lives to year 4, one of them on their own from year 3. Run out in years
    // 1 to 4, but in a survivor year only from 3: years 1 and 2 count in fact 1's count, not fact 4's. Its tail (U4): year
    // 1 asks $72,000 (a delta of −$8,000) with $8,000 unpaid, $64,000, 0.8; years 2 to 4 pay $30,000 each, 0.375.
    foldRuleFuture(bins, 1, { rule: FLOOR_AND_CEILING, terms: TERMS(5), facts: { ...FACTS, firstDeathYear: 3 }, tally: tallyOf([1, 0.9], [80_000, 80_000 - 8_000], [80_000, 80_000]), runOutTail: tailAfter(1, 5, 8_000) }, 5, 1)
    // Future 2: runs out in year 3, the year one of them is first on their own, lives to year 4: counted from year 3 on,
    // its run-out year itself included (the fold reads what that year paid). Its tail: year 3 asks $72,000 with $8,000
    // unpaid, 0.8; year 4 pays $30,000, 0.375.
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: TERMS(5), facts: { ...FACTS, firstDeathYear: 3 }, tally: tallyOf([1, 1, 0.95, 0.9], [80_000, 80_000, 76_000, 80_000 - 8_000], fill(4, 80_000)), runOutTail: tailAfter(3, 5, 8_000) }, 5, 3)
    const plan = {
      survivorPlanLivingByYear: fill(6, 60_000),
      survivorLowerLimitByYear: fill(6, 51_000),
      couplePlanLivingByYear: fill(6, 80_000),
      coupleEssentialsByYear: fill(6, 48_000),
      survivorEssentialsByYear: fill(6, 36_000),
    }
    const r = finishRuleReading(bins, 'floor-and-ceiling', 3, (sorted) => bandPercentile(sorted, 0.5), plan)
    // By hand, year by year: survivor-year futures {}, {}, {0}, {0, 1, 2}, {0, 1, 2}, {} (no one lives in year 5).
    expect(r.survivorCountByYear).toEqual([0, 0, 1, 3, 3, 0])
    // Of those, run out by then: year 2 none (future 0 lasts); years 3 and 4 futures 1 (out in 1) and 2 (out in 3).
    expect(r.survivorRanOutByYear).toEqual([0, 0, 0, 2, 2, 0])
    // Fact 1's count over everyone living: future 1 from year 1, future 2 from year 3.
    expect(r.ranOutByYear).toEqual([0, 1, 1, 2, 2, 0])
    // Fact 4's medians at what was paid: year 2 [1] → 1; year 3 [1, 0.375, 0.8] → 0.8; year 4 [1, 0.375, 0.375] → 0.375.
    expect(r.survivorMedianRatioByYear.slice(2, 5)).toEqual([1, 0.8, 0.375])
  })

  it('the caption council’s per-future flags: what the lowest year SPENT against the limits (the essentials held above a bound read as the essentials), one person living, and Guardrails’ run-out past the cut’s age', () => {
    const bins = newRuleReadingBins(6, 6)
    const terms = (living: number, cuttable: number, n = 5): SpendingRuleYearTerms[] => Array.from({ length: n }, () => ({ netUnclamped: 50_000, living, cuttable }))
    // 90% of the $80,000 these fixtures plan, written as a sum: the constants shape gate reads that figure typed out as the
    // 415(c) limit re-typed outside the constants module (it reds on the digits, whatever they mean here).
    const NINETY_PERCENT = 80_000 - 8_000
    // Floor and Ceiling at 0.15: year 2 spends $68,000 of $80,000 with $32,000 cuttable, the lower limit itself.
    foldRuleFuture(bins, 0, { rule: FLOOR_AND_CEILING, terms: terms(80_000, 32_000), facts: FACTS, tally: tallyOf([1, 0.9, 0.85, 1, 1], [80_000, NINETY_PERCENT, 68_000, 80_000, 80_000], fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // The bound fires (the multiplier asks for 85%) but only $8,000 is cuttable, so the year SPENDS $72,000, 90%: the
    // essentials, never "at its lower limit" (the council's attack 4).
    foldRuleFuture(bins, 1, { rule: FLOOR_AND_CEILING, terms: terms(80_000, 8_000), facts: FACTS, tally: tallyOf([1, 0.9, 1, 1, 1], [80_000, NINETY_PERCENT, 80_000, 80_000, 80_000], fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // A cut to $76,000 (95%): neither limit; the low year (3) falls after the first death (year 2): one person living.
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: terms(80_000, 32_000), facts: { ...FACTS, firstDeathYear: 2 }, tally: tallyOf([1, 1, 1, 0.95, 1], [80_000, 80_000, 80_000, 76_000, 80_000], fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // Guardrails at its essentials ($48,000 of $80,000), first person 78: it runs out in year 3, at 81, past the cut's age.
    // (U4: each run-out future carries its tail, $8,000 unpaid in its run-out year; the flags below read none of it, A3.)
    foldRuleFuture(bins, 3, { rule: GUARDRAILS, terms: terms(80_000, 32_000), facts: { ...FACTS, firstPersonAge: 78 }, tally: tallyOf([1, 0.6, 0.6, 0.6], [80_000, 48_000, 48_000, 48_000], fill(4, 80_000)), runOutTail: tailAfter(3, 5, 8_000) }, 5, 3)
    // The same, running out in year 1, at 79: before it.
    foldRuleFuture(bins, 4, { rule: GUARDRAILS, terms: terms(80_000, 32_000), facts: { ...FACTS, firstPersonAge: 78 }, tally: tallyOf([1, 0.6], [80_000, 48_000], fill(2, 80_000)), runOutTail: tailAfter(1, 5, 8_000) }, 5, 1)
    // The first person (78) is gone in year 1; the survivor is 70, so in year 3 the rail reads 73: before the cut's age.
    foldRuleFuture(bins, 5, { rule: GUARDRAILS, terms: terms(80_000, 32_000), facts: { ...FACTS, firstPersonAge: 78, firstDeathYear: 1, survivorAge: 70 }, tally: tallyOf([1, 0.9, 0.9, 0.9], [80_000, NINETY_PERCENT, NINETY_PERCENT, NINETY_PERCENT], fill(4, 80_000)), runOutTail: tailAfter(3, 5, 8_000) }, 5, 3)
    expect(bins.lowestAtLimit).toEqual([RULE_LIMIT.lower, RULE_LIMIT.essentials, RULE_LIMIT.none, RULE_LIMIT.essentials, RULE_LIMIT.essentials, RULE_LIMIT.none])
    expect(bins.lowestAlone).toEqual([0, 0, 1, 0, 0, 1])
    expect(bins.ranOutPastCutAge).toEqual([0, 0, 0, 1, 0, 0])
    // Future 4's only year at its essentials is the year it ran out, recorded at the rule's ask: it never counts (the run-out
    // population council, 2026-12-13), whatever its lowest year read. Future 3's two funded years at them count; its
    // run-out year does not (measured ruling 4's count of years, beside the flag).
    expect(bins.yearOnLimit).toEqual([1, 1, 0, 1, 0, 0])
    expect(bins.yearsOnLimit).toEqual([1, 1, 0, 2, 0, 0])
  })

  it('the run-out population council (2026-12-13): a run-out year never feeds the flag, the count of years or the limits met; the funded years before it do', () => {
    const bins = newRuleReadingBins(3, 6)
    const couple = { netUnclamped: 50_000, living: 80_000, cuttable: 32_000 }
    // A year whose essentials are lower ($40,000), only ever met in a run-out year: its figure must reach no base.
    const lower = { netUnclamped: 50_000, living: 80_000, cuttable: 40_000 }
    // Future 0: at its essentials ($48,000) in years 1 and 2, then runs out in year 3 at the $40,000 essentials. (U4: each
    // run-out future carries its tail to year 5, $8,000 unpaid in its run-out year; nothing below reads it, A3.)
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: [couple, couple, couple, lower, lower, lower], facts: FACTS, tally: tallyOf([1, 0.6, 0.6, 0.5], [80_000, 48_000, 48_000, 40_000], fill(4, 80_000)), runOutTail: tailAfter(3, 6, 8_000) }, 6, 3)
    // Future 1: runs out in year 2, its only year at the essentials.
    foldRuleFuture(bins, 1, { rule: GUARDRAILS, terms: [couple, couple, lower, lower, lower, lower], facts: FACTS, tally: tallyOf([1, 1, 0.5], [80_000, 80_000, 40_000], fill(3, 80_000)), runOutTail: tailAfter(2, 6, 8_000) }, 6, 2)
    // Future 2: lasts, at its essentials in three of its years.
    foldRuleFuture(bins, 2, { rule: GUARDRAILS, terms: Array.from({ length: 6 }, () => couple), facts: FACTS, tally: tallyOf([1, 0.6, 0.6, 0.6, 1, 1], [80_000, 48_000, 48_000, 48_000, 80_000, 80_000], fill(6, 80_000)) }, 6, NEVER_DEPLETED)
    expect(bins.yearOnLimit).toEqual([1, 0, 1])
    expect(bins.yearsOnLimit).toEqual([2, 0, 3])
    // The lowest ratio is still read up to the run-out year (fact 1's population and the per-future lows are unchanged).
    expect(bins.lowestRatio).toEqual([0.5, 0.5, 0.6])
    const plan = {
      survivorPlanLivingByYear: fill(6, 60_000),
      survivorLowerLimitByYear: fill(6, RULE_NO_VALUE),
      couplePlanLivingByYear: fill(6, 80_000),
      coupleEssentialsByYear: fill(6, 48_000),
      survivorEssentialsByYear: fill(6, 36_000),
    }
    const r = finishRuleReading(bins, 'guardrails', 3, (sorted) => bandPercentile(sorted, 0.5), plan)
    // Only the funded years' $48,000 reached the base; the run-out years' $40,000 never did.
    expect(r.limitsMet.couple).toEqual({ kind: 'essentials', limitLow: 48_000, limitHigh: 48_000, planLow: 80_000, planHigh: 80_000, lower: undefined, essentials: { low: 48_000, high: 48_000 } })
    expect(r.yearsOnLimit).toEqual([2, 0, 3])
    // B-H5 (fix round 2): future 1's only year under its plan is its run-out year, so it has no FUNDED year under it.
    expect(r.yearBelowPlan).toEqual([1, 0, 1])
  })

  it('B-H5 (fix round 2): a future is flagged where ANY funded year from the start spent a cent or more under its plan, by any share, a year after a skip alone included; never its run-out year, a year before the start, or a year a fraction of a cent under', () => {
    const bins = newRuleReadingBins(7, 6)
    const plan = (n: number) => fill(n, 80_000)
    // Future 0, Guardrails: one year after a skipped raise for inflation and nothing else, $80,000 ÷ 1.03 (a hair under
    // 97.1%): on no limit, under the plan in today's dollars. Flagged, with no year on a limit.
    const skipped = 80_000 / 1.03
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(4), facts: FACTS, tally: tallyOf([1, skipped / 80_000, 1, 1], [80_000, skipped, 80_000, 80_000], plan(4), { skips: 1 }) }, 4, NEVER_DEPLETED)
    // Future 1, Floor and Ceiling: a 2% cut, by a share far above its lower limit. Flagged, on no limit.
    foldRuleFuture(bins, 1, { rule: FLOOR_AND_CEILING, terms: TERMS(3), facts: FACTS, tally: tallyOf([1, 0.98, 1], [80_000, 78_400, 80_000], plan(3)) }, 3, NEVER_DEPLETED)
    // Future 2: under its plan only in its run-out year (the rule's ask, never settled). Not flagged. (U4: its tail, and
    // future 5's, carry $8,000 unpaid in the run-out year; no flag reads them, A3.)
    foldRuleFuture(bins, 2, { rule: GUARDRAILS, terms: TERMS(6), facts: FACTS, tally: tallyOf([1, 1, 0.6], [80_000, 80_000, 48_000], plan(3)), runOutTail: tailAfter(2, 6, 8_000) }, 6, 2)
    // Future 3: under its plan only in a year before the rule's start (a working year the run holds, at the plan by
    // construction; written under it here to prove the loop starts at the start year). Not flagged.
    foldRuleFuture(bins, 3, { rule: GUARDRAILS, terms: TERMS(3), facts: { ...FACTS, startYear: 1 }, tally: tallyOf([0.9, 1, 1], [CUT_ONCE, 80_000, 80_000], plan(3)) }, 3, NEVER_DEPLETED)
    // Future 4: $0.004 under its plan, a fraction of a cent: never a cut a sentence can print. Not flagged.
    foldRuleFuture(bins, 4, { rule: FLOOR_AND_CEILING, terms: TERMS(2), facts: FACTS, tally: tallyOf([1, 1 - 0.004 / 80_000], [80_000, 80_000 - 0.004], plan(2)) }, 2, NEVER_DEPLETED)
    // Future 5: runs out in year 3 after a funded year at its essentials (year 1). Flagged, and on a limit.
    foldRuleFuture(bins, 5, { rule: GUARDRAILS, terms: TERMS(6), facts: FACTS, tally: tallyOf([1, 0.6, 1, 0.6], [80_000, 48_000, 80_000, 48_000], plan(4)), runOutTail: tailAfter(3, 6, 8_000) }, 6, 3)
    // Future 6: never ran a year.
    foldRuleFutureUnrun(bins, 6)
    expect(bins.yearBelowPlan).toEqual([1, 1, 0, 0, 0, 1, 0])
    expect(bins.yearOnLimit).toEqual([0, 0, 0, 0, 0, 1, 0])
    // Where the lowest ratio says otherwise (futures 2 and 4 read under 1): the count is never read from it.
    expect(bins.lowestRatio[2]).toBe(0.6)
    expect(bins.lowestRatio[4]).toBeLessThan(1)
  })

  it('section E part 2 (council wf_bb695dec-cde, 1c): the years above the plan are FUNDED years a cent or more above it; a lost future whose only year above is its run-out year names no cause, and a year a fraction of a cent above is no year above', () => {
    const bins = newRuleReadingBins(5, 6)
    const plan = (n: number) => fill(n, 80_000)
    const RAISED = 80_000 + 8_000
    // Future 0: runs out in year 3; its only year above the plan is the run-out year (a raise landing there, the rule's
    // ask, never paid). Counted once, as the ratio over 1 read it; now no year. (U4: its tail and future 1's carry $8,000
    // unpaid in the run-out year; the count reads neither, A3.)
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(6), facts: FACTS, tally: tallyOf([1, 1, 1, 1.1], [80_000, 80_000, 80_000, RAISED], plan(4), { raises: 1 }), runOutTail: tailAfter(3, 6, 8_000) }, 6, 3)
    // Future 1: runs out in year 3 after two funded years above the plan (1 and 2) and an ask above it in the run-out year:
    // two years, never three.
    foldRuleFuture(bins, 1, { rule: GUARDRAILS, terms: TERMS(6), facts: FACTS, tally: tallyOf([1, 1.1, 1.1, 1.1], [80_000, RAISED, RAISED, RAISED], plan(4), { raises: 1 }), runOutTail: tailAfter(3, 6, 8_000) }, 6, 3)
    // Future 2: lasts, every year $0.004 above its plan (a ratio a hair over 1): a fraction of a cent, never a year above.
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: TERMS(3), facts: FACTS, tally: tallyOf([1, 1 + 0.004 / 80_000, 1 + 0.004 / 80_000], [80_000, 80_000.004, 80_000.004], plan(3)) }, 3, NEVER_DEPLETED)
    // Future 3: lasts, Floor and Ceiling a cent above in year 1 and 20% above in year 2: two years.
    foldRuleFuture(bins, 3, { rule: FLOOR_AND_CEILING, terms: TERMS(3), facts: FACTS, tally: tallyOf([1, 1 + 0.01 / 80_000, 1.2], [80_000, 80_000.01, 96_000], plan(3)) }, 3, NEVER_DEPLETED)
    // Future 4: a year before the rule's start, above the plan in the tally (written so to prove the count starts at the
    // start year): no year.
    foldRuleFuture(bins, 4, { rule: GUARDRAILS, terms: TERMS(3), facts: { ...FACTS, startYear: 1 }, tally: tallyOf([1.1, 1, 1], [RAISED, 80_000, 80_000], plan(3)) }, 3, NEVER_DEPLETED)
    expect(bins.yearsAbovePlan).toEqual([0, 2, 0, 2, 0])
    const r = finishRuleReading(bins, 'guardrails', 5, (sorted) => bandPercentile(sorted, 0.5), {
      survivorPlanLivingByYear: fill(6, RULE_NO_VALUE),
      survivorLowerLimitByYear: fill(6, RULE_NO_VALUE),
      couplePlanLivingByYear: fill(6, 80_000),
      coupleEssentialsByYear: fill(6, 48_000),
      survivorEssentialsByYear: fill(6, RULE_NO_VALUE),
    })
    // Futures 0 and 1 run out with the rule and last as entered: two lost, and only future 1 spent above the plan before it
    // ran out.
    const f = reduceRuleFacts(r, [65], fill(5, NEVER_DEPLETED))
    expect([f.lostFutures, f.lostFuturesAbovePlan]).toEqual([2, 1])
  })

  it('pass 3: a year on a limit is ANY year from the start, not the lowest one (the review’s blocker 1); the boundaries the review named', () => {
    const bins = newRuleReadingBins(5, 6)
    // Guardrails, a couple then one of them on their own. Years 0 to 2: $80,000 with $24,000 cuttable (essentials $56,000,
    // 70%); the couple's years are cut to $57,600 (72%), above their essentials. Years 3 and 4: one person's $60,000 with
    // $15,000 cuttable (essentials $45,000, 75%), and the multiplier carried leaves it AT those essentials. Its lowest year
    // is year 1 (72%, on no limit), so a count by lowest year leaves it out; it has a year on the one-person essentials.
    const couple = { netUnclamped: 50_000, living: 80_000, cuttable: 24_000 }
    const alone = { netUnclamped: 40_000, living: 60_000, cuttable: 15_000 }
    foldRuleFuture(
      bins,
      0,
      { rule: GUARDRAILS, terms: [couple, couple, couple, alone, alone], facts: { ...FACTS, firstDeathYear: 3 }, tally: tallyOf([1, 0.72, 0.72, 0.75, 0.75], [80_000, 57_600, 57_600, 45_000, 45_000], [80_000, 80_000, 80_000, 60_000, 60_000]) },
      5,
      NEVER_DEPLETED,
    )
    // The same future with the one-person years above their essentials ($46,000): no year on a limit.
    foldRuleFuture(
      bins,
      1,
      { rule: GUARDRAILS, terms: [couple, couple, couple, alone, alone], facts: { ...FACTS, firstDeathYear: 3 }, tally: tallyOf([1, 0.72, 0.72, 0.766, 0.766], [80_000, 57_600, 57_600, 46_000, 46_000], [80_000, 80_000, 80_000, 60_000, 60_000]) },
      5,
      NEVER_DEPLETED,
    )
    // `limitSpentAt`'s equal-dollars branch: $12,000 cuttable is exactly 15% of $80,000, so Floor and Ceiling's lower limit
    // and the essentials are both $68,000; a year spending that reads as the LOWER limit (checked first).
    const even = { netUnclamped: 50_000, living: 80_000, cuttable: 12_000 }
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: [even, even, even], facts: FACTS, tally: tallyOf([1, 0.85, 1], [80_000, 68_000, 80_000], fill(3, 80_000)) }, 3, NEVER_DEPLETED)
    // `ranOutPastCutAge`'s `>=`: the first person 78 in year 0 runs out in year 2, at exactly 80, the cut's age: past it.
    // (U4: it carries its tail to year 4, $8,000 unpaid in its run-out year; the flags read none of it, A3.)
    foldRuleFuture(bins, 3, { rule: GUARDRAILS, terms: [couple, couple, couple, couple, couple], facts: { ...FACTS, firstPersonAge: 78 }, tally: tallyOf([1, 0.9, 0.9], [80_000, 80_000 - 8_000, 80_000 - 8_000], fill(3, 80_000)), runOutTail: tailAfter(2, 5, 8_000) }, 5, 2)
    // Pass 3b (the six-lens review's S4): less than a cent cuttable is nothing cuttable, the grain the limit's dollars are
    // read on. $0.004 cuttable and a year at its "essentials" ($79,999.996) reads as on no limit (since pass 3c also as a
    // year less than a cent under its plan).
    const sliver = { netUnclamped: 50_000, living: 80_000, cuttable: 0.004 }
    foldRuleFuture(bins, 4, { rule: GUARDRAILS, terms: [sliver, sliver], facts: FACTS, tally: tallyOf([1, 0.99999995], [80_000, 80_000 - 0.004], fill(2, 80_000)) }, 2, NEVER_DEPLETED)
    expect(bins.lowestAtLimit.slice(0, 3)).toEqual([RULE_LIMIT.none, RULE_LIMIT.none, RULE_LIMIT.lower])
    expect(bins.lowestAtLimit[4]).toBe(RULE_LIMIT.none)
    expect(bins.yearOnLimit).toEqual([1, 0, 1, 0, 0])
    expect(bins.ranOutPastCutAge).toEqual([0, 0, 0, 1, 0])
  })

  it('pass 3c: a year stands on a limit only where it spent a cent or more under its plan (the 3b verification’s ranges R1); each base’s figures are gathered over the years that did (ranges R2)', () => {
    const bins = newRuleReadingBins(4, 6)
    const yr = (living: number, cuttable: number) => ({ netUnclamped: 40_000, living, cuttable })
    const couple = yr(80_000, 32_000)
    // Future 0: Floor and Ceiling at a lower share of 0, the drawer's "never below the plan": its lower limit IS the plan,
    // and every year spends it (or more). No year was cut, so none stands on a limit.
    const zero = { ...FLOOR_AND_CEILING, lowerShare: 0 }
    foldRuleFuture(bins, 0, { rule: zero, terms: [couple, couple, couple], facts: FACTS, tally: tallyOf([1, 1, 1.1], [80_000, 80_000, 88_000], fill(3, 80_000)) }, 3, NEVER_DEPLETED)
    // Future 1, at 0.15: the start year at the plan (on nothing); year 1 at the couple's lower limit, $68,000 of $80,000.
    // From the first death (year 2) one person's $60,000 with $6,000 cuttable: its essentials ($54,000) stop the cut above
    // 85% ($51,000), so year 2 spends $54,000, the essentials. Year 3 plans $70,000 (a car) with $16,000 cuttable: 85%,
    // $59,500, is above its essentials ($54,000), so it spends $59,500, the lower limit.
    foldRuleFuture(
      bins,
      1,
      { rule: FLOOR_AND_CEILING, terms: [couple, couple, yr(60_000, 6_000), yr(70_000, 16_000)], facts: { ...FACTS, firstDeathYear: 2 }, tally: tallyOf([1, 0.85, 0.9, 0.85], [80_000, 68_000, 54_000, 59_500], [80_000, 80_000, 60_000, 70_000]) },
      4,
      NEVER_DEPLETED,
    )
    // Future 2: a one-time car in its start year ($105,000 planned, spent whole: the rule opens at the plan), then year 1 at
    // $68,000 of $80,000. The car's year is on no limit, so its dollars ($89,250 at 85%) reach no figure.
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: [yr(105_000, 57_000), couple], facts: FACTS, tally: tallyOf([1, 0.85], [105_000, 68_000], [105_000, 80_000]) }, 2, NEVER_DEPLETED)
    foldRuleFutureUnrun(bins, 3)
    expect(bins.yearOnLimit).toEqual([0, 1, 1, 0])
    expect(bins.lowestAtLimit[0], 'the lowest year of a future never under its plan').toBe(RULE_LIMIT.none)
    const plan = {
      survivorPlanLivingByYear: fill(6, 60_000),
      survivorLowerLimitByYear: fill(6, 51_000),
      couplePlanLivingByYear: fill(6, 80_000),
      coupleEssentialsByYear: fill(6, 48_000),
      survivorEssentialsByYear: fill(6, 54_000),
    }
    const r = finishRuleReading(bins, 'floor-and-ceiling', 4, (sorted) => bandPercentile(sorted, 0.5), plan)
    // Hand arithmetic: the two of you met only the lower limit, $68,000 of $80,000 (futures 1 and 2's year 1); one of you
    // met the essentials ($54,000 of $60,000) and the lower limit ($59,500 of $70,000), each its own figure.
    expect(r.limitsMet).toEqual({
      couple: { kind: 'lower', limitLow: 68_000, limitHigh: 68_000, planLow: 80_000, planHigh: 80_000, lower: { low: 68_000, high: 68_000 }, essentials: undefined },
      alone: { kind: 'both', limitLow: 54_000, limitHigh: 59_500, planLow: 60_000, planHigh: 70_000, lower: { low: 59_500, high: 59_500 }, essentials: { low: 54_000, high: 54_000 } },
      lowerRatio: 0.85,
    })
    // Guardrails passes no lower share, whatever its years met.
    const g = newRuleReadingBins(1, 6)
    foldRuleFuture(g, 0, { rule: GUARDRAILS, terms: [couple, couple], facts: FACTS, tally: tallyOf([1, 0.6], [80_000, 48_000], fill(2, 80_000)) }, 2, NEVER_DEPLETED)
    const gr = finishRuleReading(g, 'guardrails', 1, (sorted) => bandPercentile(sorted, 0.5), plan)
    expect(gr.limitsMet).toEqual({ couple: { kind: 'essentials', limitLow: 48_000, limitHigh: 48_000, planLow: 80_000, planHigh: 80_000, lower: undefined, essentials: { low: 48_000, high: 48_000 } }, alone: undefined, lowerRatio: undefined })
  })

  it('measured ruling 4 on a real run: dateguardrails at its rule date (offset 7, the date route’s own call at 16,000 futures) counts 4,232 futures with a funded year on a limit, typically 11 years each; and (section E part 2) R14’s pair there: 317 lost, all 317 above the plan in a funded year, 1,463 saved, all 1,463 under it', () => {
    // Re-measured 2026-12-29 with deaths before 65: more futures end sooner, so fewer have a raise. Before it, 2026-12-24 with cash earning its own return, on the printed 2027 figures: a twentieth of the
    // savings no longer swings, so fewer futures reach a limit or a raise. A run-out year never counts
    // (the run-out population council): a future whose only year on the essentials was its run-out year is not among the
    // 4,232. Every figure is recounted here
    // from the reading's own per-future arrays (the fold writes the flag and the count together).
    const d = DEV_SEEDS.dateguardrails
    const input = buildDateInput(d)
    if (input === null) throw new Error('[test] dateguardrails builds no date input')
    const params = buildCandidateParams(input, 7, DATE_SEARCH_PATHS.final)
    const out = dist(simulate(params, d.seed!))
    const r = read(out.rule)
    const f = reduceRuleFacts(r, params.people.map((x) => x.currentAge), out.depletionYears)
    const counted = r.yearsOnLimit.filter((n) => n > 0).sort((x, y) => x - y)
    expect(counted.length).toBe(r.yearOnLimit.filter((x) => x === 1).length)
    expect([f.futures, f.yearOnLimitFutures, f.yearsOnLimitMedian]).toEqual([16_000, 4_232, 11])
    expect(counted[(counted.length - 1) >> 1]! + counted[counted.length >> 1]!).toBe(22)
    // Section E part 2 (council wf_bb695dec-cde, 1c), on this same run (m3's per-future ledger replay matched the old path's 478 and 1,723; it
    // read none of these fields, b9-102 m3-ranout saved-report.txt), re-measured from the engine's run: 317 lost, every one a cent or more above the plan in a
    // year BEFORE its run-out year; 1,463 saved, every one a cent or more under it in some year. These are regression pins;
    // the in-repo per-future replay of the same counts is `spendingRuleRanges.test.ts` (it recounts every future's years
    // under and above the plan from the fold's own tally and terms, then R14's pair from the two run-out arrays).
    expect([f.lostFutures, f.lostFuturesAbovePlan, f.savedFutures, f.savedBelowPlan]).toEqual([317, 317, 1_463, 1_463])
    // Council P's Q1, on this same run, re-measured from the engine's run (its probe, b9-126-u11 builder-F3 probe-working-1.txt, matched the old path's 8,561
    // with no engine change): 8,188 futures now with a funded year above the plan, typically 16 years each; 5,574 of them
    // also had a year under it. Recounted here from the reading's own per-future years above the plan.
    const above = r.yearsAbovePlan.filter((n) => n > 0).sort((x, y) => x - y)
    expect([f.yearAbovePlanFutures, f.yearsAbovePlanMedian]).toEqual([above.length, (above[(above.length - 1) >> 1]! + above[above.length >> 1]!) / 2])
    expect([f.yearAbovePlanFutures, f.yearsAbovePlanMedian]).toEqual([8_188, 16])
    expect(r.yearsAbovePlan.filter((n, i) => n > 0 && r.yearBelowPlan[i] === 1).length).toBe(5_574)
    // Slow for a real reason, so it says so (`vite.config.ts`, `testTimeout`): one 16,000-future run with the rule's pass. It
    // took 21 s on CI's shared runner beside the suite and timed out at the 20 s hang guard (run 49252930386).
  }, 120_000)

  it('section E part 2 on real runs: R14’s pair and its mirror on `budgetguardrails` as shipped (0 lost, 374 saved, all under the plan) and saved through the drawer with a typed 5% start and the skip off (229 lost, all above the plan before running out; 65 saved, all under it)', () => {
    // The goldens of m3's per-future ledger replay, which read none of these fields (b9-102 m3-ranout saved-report.txt and
    // report.txt). The typed household is the walk's: the Living drawer's Save with the typed box at 5% and the skip off.
    // Regression pins, re-measured 2026-12-24 with cash earning its own return, on the printed 2027 figures and `budget`’s $830,000: the in-repo replay is `spendingRuleRanges.test.ts`, which holds the typed household
    // (`bgtyped5_noskip`, at its own 400 futures) and recounts R14's pair and its causes future by future.
    const d = DEV_SEEDS.budgetguardrails
    const form0 = livingFormFrom(d)
    if (form0.style !== 'guardrails') throw new Error('[test] budgetguardrails is not on Guardrails')
    const typed = buildLiving(d, form0, { ...form0, guardrails: { ...form0.guardrails, skipInflationAfterLoss: false, start: 'typed', typedRate: stagedShare(0.05) } })
    if (!typed.ok) throw new Error('[test] the drawer refused the save')
    const pair = (draft: typeof d) => {
      const p = buildSpineParams(draft)
      if (p === null || p === undefined) throw new Error('[test] no params')
      const out = dist(simulate(p, draft.seed!))
      const r = read(out.rule)
      const f = reduceRuleFacts(r, p.people.map((x) => x.currentAge), out.depletionYears)
      // Recounted by hand from the run's two run-out arrays: saved is the entered pass out and the rule's pass lasting.
      const saved = out.depletionYears.filter((y, i) => y !== NEVER_DEPLETED && r.depletionYears[i] === NEVER_DEPLETED).length
      expect(f.savedFutures).toBe(saved)
      return [f.futures, f.lostFutures, f.lostFuturesAbovePlan, f.savedFutures, f.savedBelowPlan]
    }
    expect(pair(d)).toEqual([2000, 0, 0, 374, 374])
    expect(pair(typed.draft as Parameters<typeof pair>[0])).toEqual([2000, 229, 229, 65, 65])
    // Two 2,000-future runs with the rule's pass, given their own budget (the CI red on 6a59bf48f).
  }, 120_000)

  it('B-H5 (fix round 2) on real runs: `floorceiling` at its own 2,000 futures counts 1,704 with a funded year under its plan, against 1,125 on its lower limit; the walk’s Floor and Ceiling household 1,681, against 1,073 (re-measured 2026-12-24, cash’s own return on the 2027 figures)', () => {
    // `floorceiling` as the app runs it (its own futures and seed); then `budgetguardrails` saved on Floor and Ceiling through
    // the Living drawer with its first line ending after year 8 (the walk's F household, whose page counted 54 in 100 on the
    // limit). Each count is recounted from the reading's own per-future flags, and every future on a limit is among them.
    const fc = buildSpineParams(DEV_SEEDS.floorceiling)
    if (fc === null || fc === undefined) throw new Error('[test] floorceiling builds no params')
    const d = DEV_SEEDS.budgetguardrails
    const form0 = livingFormFrom(d)
    const saved = buildLiving(d, form0, { ...form0, style: 'floor-and-ceiling', lines: form0.lines.map((l, i) => (i === 0 ? { ...l, endYear: 8 } : l)) })
    if (!saved.ok) throw new Error('[test] the drawer refused the save')
    const walk = buildSpineParams(saved.draft)
    if (walk === null || walk === undefined) throw new Error('[test] the walk household builds no params')
    const counts = ([[fc, DEV_SEEDS.floorceiling.seed!], [walk, saved.draft.seed!]] as const).map(([p, s]) => {
      const out = dist(simulate(p, s))
      const r = read(out.rule)
      const f = reduceRuleFacts(r, p.people.map((x) => x.currentAge), out.depletionYears)
      expect(f.yearBelowPlanFutures).toBe(r.yearBelowPlan.filter((x) => x === 1).length)
      r.yearOnLimit.forEach((x, i) => {
        if (x === 1) expect(r.yearBelowPlan[i], `future ${i}: on a limit, so under its plan`).toBe(1)
      })
      return [f.futures, f.yearBelowPlanFutures, f.yearOnLimitFutures, f.runOuts]
    })
    expect(counts).toEqual([
      [2000, 1704, 1125, 47],
      [2000, 1681, 1073, 31],
    ])
    // Two 2,000-future runs with the rule's pass: well under a second each here, given its own budget all the same (the CI
    // red on 6a59bf48f was a real run under the 20 s hang guard).
  }, 120_000)

  it('pass 3 on real runs: each new fact recounts from the reading’s own per-future arrays; a future whose lowest year is on a limit always has a year on one, and on `budgetguardrails` some futures have one with their lowest year off it; the pick’s representative sits in the tie', () => {
    const b = seed('budgetguardrails', 2000)
    const runs = [
      ['budgetguardrails', b, DEV_SEEDS.budgetguardrails.seed!],
      ['budgetguardrails on Floor and Ceiling', { ...b, spendingRule: { ...FLOOR_AND_CEILING, heldMedicalReal: b.spendingRule?.heldMedicalReal } }, DEV_SEEDS.budgetguardrails.seed!],
      ['`retired` on Guardrails, the skip off', withRule(seed('retired', 2000), { ...GUARDRAILS, skipInflationAfterLoss: false }), DEV_SEEDS.retired.seed!],
    ] as const
    for (const [label, p, s] of runs) {
      const d = dist(simulate(p, s))
      const r = read(d.rule)
      const f = reduceRuleFacts(r, p.people.map((x) => x.currentAge), d.depletionYears)
      expect(f.yearOnLimitFutures, label).toBe(r.yearOnLimit.filter((x) => x === 1).length)
      expect(f.yearBelowPlanFutures, label).toBe(r.yearBelowPlan.filter((x) => x === 1).length)
      expect(f.yearBelowPlanFutures, label).toBeGreaterThanOrEqual(f.yearOnLimitFutures)
      // A FUNDED lowest year on a limit is a year on a limit (the run-out population council, 2026-12-13: a run-out year is
      // recorded at the rule's ask and never counts, so a future whose lowest year is its run-out year may count none).
      r.lowestAtLimit.forEach((c, i) => {
        const funded = r.depletionYears[i] === NEVER_DEPLETED || r.lowestRatioYear[i]! < r.depletionYears[i]!
        if ((c === RULE_LIMIT.lower || c === RULE_LIMIT.essentials) && funded) expect(r.yearOnLimit[i], `${label}: future ${i}`).toBe(1)
      })
      r.yearOnLimit.forEach((x, i) => expect(x === 1, `${label}: future ${i}, the flag and the count of years agree`).toBe(r.yearsOnLimit[i]! > 0))
      if (r.style === 'guardrails') {
        expect(f.anyCutFutures, label).toBe(r.cuts.filter((c) => c > 0).length)
        expect(f.anyCutFutures!, label).toBeGreaterThanOrEqual(f.cutFutures)
      }
      const deep = f.deepest
      if (deep !== undefined && deep.ranOut !== true) expect(Math.abs(deep.ruleLiving / deep.planLiving - deep.ratio), `${label}: the representative is tied with the pick`).toBeLessThan(1e-9)
    }
    // The blocker's own case on a real run: futures with a year on a limit whose lowest year is on none.
    const g = read(dist(simulate(b, DEV_SEEDS.budgetguardrails.seed!)).rule)
    expect(g.yearOnLimit.filter((x, i) => x === 1 && g.lowestAtLimit[i] === RULE_LIMIT.none).length).toBeGreaterThan(0)
  })

  it('the review’s M2: a real run’s essentials by year, each base, against the budget’s own lines (and Floor and Ceiling’s lowest)', () => {
    // `budgetguardrails`: `budget`'s couple at B9's 75%, on a style (so its out-of-pocket medical is held apart from living
    // spending, KTD3). Hand arithmetic over its own lines, never the engine's cash function: the lines held whole once one
    // is on their own (`isSurvivorSticky`) stay; the rest step down by the survivor share.
    const draft = DEV_SEEDS.budgetguardrails
    const lines = draft.budget ?? []
    expect(lines.every((l) => (l.startYear ?? 0) === 0 && l.endYear === undefined && l.growthRate === undefined), '[test setup] a level budget').toBe(true)
    const r = draft.survivorSpendingRatio
    const sum = (f: (l: (typeof lines)[number]) => boolean) => lines.filter(f).reduce((s, l) => s + l.annualAmountReal, 0)
    const ess = (l: (typeof lines)[number]) => l.tier === 'essentials'
    const together = { living: sum(() => true), essentials: sum(ess) }
    const alone = {
      living: sum(isSurvivorSticky) + r * sum((l) => !isSurvivorSticky(l)),
      essentials: sum((l) => ess(l) && isSurvivorSticky(l)) + r * sum((l) => ess(l) && !isSurvivorSticky(l)),
    }
    // The app's own params (its rule carries the held medical); Floor and Ceiling swaps only the style's settings in.
    const p = seed('budgetguardrails', 20)
    const g = read(dist(simulate(p, 7)).rule)
    const fc = read(dist(simulate({ ...p, spendingRule: { ...FLOOR_AND_CEILING, heldMedicalReal: p.spendingRule?.heldMedicalReal } }, 7)).rule)
    expect(p.spendingRule?.heldMedicalReal, '[test setup] the medical held apart').toBe(draft.health.oopMedicalAnnual)
    const years = g.couplePlanLivingByYear.flatMap((x, t) => (x === RULE_NO_VALUE ? [] : [t]))
    expect(years.length, '[test setup] the run has years with terms').toBeGreaterThan(10)
    for (const t of years) {
      expect(g.couplePlanLivingByYear[t], `year ${t}`).toBeCloseTo(together.living, 6)
      expect(g.coupleEssentialsByYear[t], `year ${t}`).toBeCloseTo(together.essentials, 6)
      expect(g.survivorPlanLivingByYear[t], `year ${t}`).toBeCloseTo(alone.living, 6)
      expect(g.survivorEssentialsByYear[t], `year ${t}: one person's essentials, never their whole living spending`).toBeCloseTo(alone.essentials, 6)
      // Floor and Ceiling's lowest: 85% of the living spending where that stands above the essentials.
      expect(fc.survivorLowerLimitByYear[t], `year ${t}`).toBeCloseTo(Math.max(alone.essentials, 0.85 * alone.living), 6)
    }
  })

  it('a tally that does not cover the years the pass ran, or a figure that is not finite, throws (the pass’s catch voids the reading)', () => {
    const bins = newRuleReadingBins(1, 5)
    expect(() => foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(5), facts: FACTS, tally: tallyOf([1, 1], [1, 1], [1, 1]) }, 5, NEVER_DEPLETED)).toThrow(/a defect/)
    expect(() => foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(2), facts: FACTS, tally: tallyOf([1, Number.NaN], [1, 1], [1, 1]) }, 2, NEVER_DEPLETED)).toThrow(/not a finite number/)
  })

  // -------------------------------------------------------------------------------------------------------------------
  // The year after a run-out, U4 (KTD5, KTD7): the fold reads what each year from a run-out on PAID for living, through the
  // one helper (`runOutYearPaid`), and gathers fact 3's pairs. Every paid figure below is worked by hand from the tail
  // entry and the year's terms: what a year after the run-out pays is its income less the held medical and the loans
  // (living − the need before the hold, `cashTermsForYear`'s identity, KTD3), less its tax and premiums, floored at $0 and
  // capped at the rule's last ask × its living as entered (A2); the run-out year pays its ask less what the depletion test
  // found unpaid (KTD4).
  // -------------------------------------------------------------------------------------------------------------------
  const planOf = (n: number) => ({
    survivorPlanLivingByYear: fill(n, 60_000),
    survivorLowerLimitByYear: fill(n, 51_000),
    couplePlanLivingByYear: fill(n, 80_000),
    coupleEssentialsByYear: fill(n, 48_000),
    survivorEssentialsByYear: fill(n, 36_000),
  })
  const finish = (bins: ReturnType<typeof newRuleReadingBins>, style: SpendingRule['style'], paths: number) =>
    finishRuleReading(bins, style, paths, (sorted) => bandPercentile(sorted, 0.5), planOf(bins.ratiosByYear.length))
  /** The first person 77 in year 0, so age 80 is year 3 (85 and 90 fall past a five-year window). */
  const F77: RuleFutureFacts = { ...FACTS, firstPersonAge: 77 }

  it('U4 (KTD5): a run-out future’s years from its run-out year on enter fact 1’s median at what each PAID over its plan (the run-out year at its paid figure, a year above the cap at the last ask); the drift reads them', () => {
    const bins = newRuleReadingBins(2, 5)
    // Future 0 lasts its five years at the plan.
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(5), facts: F77, tally: tallyOf(fill(5, 1), fill(5, 80_000), fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // Future 1 is cut to 90% in year 1 and runs out in year 2 asking 90% (recorded $72,000, a delta of −$8,000). Year 4
    // carries $10,000 more income than its spending (a need of −$10,000 before the hold).
    const rich: SpendingRuleYearTerms = { netUnclamped: -10_000, living: 80_000, cuttable: 32_000 }
    foldRuleFuture(
      bins,
      1,
      {
        rule: GUARDRAILS,
        terms: [...TERMS(4), rich],
        facts: F77,
        tally: tallyOf([1, 0.9, 0.9], [80_000, CUT_ONCE, CUT_ONCE], fill(3, 80_000)),
        runOutTail: [outYear(2, 24_000), paidYear(3, 0, 6_000), paidYear(4, 2_000, 6_000)],
      },
      5,
      2,
    )
    const r = finish(bins, 'guardrails', 2)
    // D first.
    expect(r.depletionYears).toEqual([NEVER_DEPLETED, 2])
    // Future 1's ratios by hand:
    //   year 2 (D, KTD4): the ask $80,000 − $8,000 = $72,000; the need $50,000 − $8,000 = $42,000 is above 0, so no
    //     surplus; $72,000 − $24,000 unpaid = $48,000, a ratio of 48,000 ÷ 80,000 = 0.6.
    //   year 3: $80,000 − $50,000 = $30,000 of income after the medical and loans, less $6,000 of Medicare: $24,000, under
    //     the cap 0.9 × $80,000 = $72,000: a ratio of 0.3.
    //   year 4: $80,000 + $10,000 = $90,000, less $2,000 of tax and $6,000 of Medicare: $82,000, above the cap: $72,000,
    //     a ratio of exactly 0.9, the last ask, never above it.
    // Each year's median over the two futures is their mean: year 2 (1 + 0.6) ÷ 2 = 0.8, year 3 (1 + 0.3) ÷ 2 = 0.65,
    // year 4 (1 + 0.9) ÷ 2 = 0.95. Carried at the ask, years 2 to 4 each read (1 + 0.9) ÷ 2 = 0.95.
    expect(r.medianRatioByYear[0]).toBe(1)
    expect(r.medianRatioByYear[1]).toBeCloseTo(0.95, 12)
    expect(r.medianRatioByYear[2]).toBeCloseTo(0.8, 12)
    expect(r.medianRatioByYear[3]).toBeCloseTo(0.65, 12)
    expect(r.medianRatioByYear[4]).toBeCloseTo(0.95, 12)
    // The counts do not move: both futures in every year, future 1 run out from year 2.
    expect(r.livingCountByYear).toEqual([2, 2, 2, 2, 2])
    expect(r.ranOutByYear).toEqual([0, 0, 1, 1, 1])
    // Fact 1 at age 80 (year 3): the paid median, over two futures, one of them run out.
    const f = reduceRuleFacts(r, [77], [NEVER_DEPLETED, NEVER_DEPLETED])
    expect(f.drift).toEqual({ person: 0, age: 80, year: 3, ratio: expect.closeTo(0.65, 12) as number, living: 2, ranOutBy: 1 })
    // Fact 3's block: future 1's years after D, 3 and 4, both with everyone living (no death): paid $24,000 and $72,000
    // (median their mean, $48,000), as entered $80,000 twice; neither paid nothing. The one-of-you base is absent.
    expect(r.afterRunOut).toEqual({
      couple: { livingPaid: expect.closeTo(48_000, 6) as number, livingEntered: 80_000, ...ESSENTIALS_48, years: 2, futures: 1, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 0 },
    })
    expect(f.afterRunOut).toEqual(r.afterRunOut)
  })

  it('U4 (KTD5, KTD7): in survivor years fact 4’s median reads what was paid, a year where the plan and what is paid both step down at the first death, and a year that pays $0', () => {
    const bins = newRuleReadingBins(3, 5)
    // One of them on their own from year 2: a $60,000 plan with a need of $36,000 (so $24,000 of income after the medical).
    const couple: SpendingRuleYearTerms = { netUnclamped: 50_000, living: 80_000, cuttable: 32_000 }
    const alone: SpendingRuleYearTerms = { netUnclamped: 36_000, living: 60_000, cuttable: 24_000 }
    const terms = [couple, couple, alone, alone, alone]
    const death2 = { ...F77, firstDeathYear: 2 }
    // Future 0: one on their own from year 2, lasts at the plan.
    foldRuleFuture(bins, 0, { rule: FLOOR_AND_CEILING, terms, facts: death2, tally: tallyOf(fill(5, 1), [80_000, 80_000, 60_000, 60_000, 60_000], [80_000, 80_000, 60_000, 60_000, 60_000]) }, 5, NEVER_DEPLETED)
    // Future 1: the same death; runs out in year 1 asking 95% (recorded $76,000, a delta of −$4,000).
    foldRuleFuture(
      bins,
      1,
      {
        rule: FLOOR_AND_CEILING,
        terms,
        facts: death2,
        tally: tallyOf([1, 0.95], [80_000, 76_000], [80_000, 80_000]),
        runOutTail: [outYear(1, 6_000), paidYear(2, 0, 4_000), paidYear(3, 1_000, 4_000), paidYear(4, 0, 30_000)],
      },
      5,
      1,
    )
    // Future 2: no death in the window, lasts at the plan: in fact 1's median, never in fact 4's.
    foldRuleFuture(bins, 2, { rule: FLOOR_AND_CEILING, terms: TERMS(5), facts: F77, tally: tallyOf(fill(5, 1), fill(5, 80_000), fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    const r = finish(bins, 'floor-and-ceiling', 3)
    expect(r.depletionYears).toEqual([NEVER_DEPLETED, 1, NEVER_DEPLETED])
    // Future 1 by hand:
    //   year 1 (D): the ask $76,000; the need $50,000 − $4,000 = $46,000 is above 0, no surplus; $76,000 − $6,000 =
    //     $70,000, a ratio of 0.875.
    //   year 2, the first year on their own: the plan steps from $80,000 to $60,000 and what is paid steps with it (insight
    //     217): $60,000 − $36,000 = $24,000, less $4,000 of Medicare, $20,000, under the cap 0.95 × $60,000 = $57,000: a
    //     ratio of 20,000 ÷ 60,000 = 1/3.
    //   year 3: $24,000 − $1,000 − $4,000 = $19,000: 19,000 ÷ 60,000 = 19/60.
    //   year 4: $24,000 − $30,000 of Medicare is under $0: $0 paid, a ratio of 0 (the zero branch, insight 197).
    // Fact 4's median over futures 0 and 1 from year 2: year 2 (1/3 + 1) ÷ 2 = 2/3, year 3 (19/60 + 1) ÷ 2 = 79/120, year 4
    // (0 + 1) ÷ 2 = 0.5. Carried at the ask, each read (0.95 + 1) ÷ 2 = 0.975.
    expect(r.survivorCountByYear).toEqual([0, 0, 2, 2, 2])
    expect(r.survivorRanOutByYear).toEqual([0, 0, 1, 1, 1])
    expect(r.survivorMedianRatioByYear[2]).toBeCloseTo(2 / 3, 12)
    expect(r.survivorMedianRatioByYear[3]).toBeCloseTo(79 / 120, 12)
    expect(r.survivorMedianRatioByYear[4]).toBeCloseTo(0.5, 12)
    // Fact 1's median over all three: year 1 [0.875, 1, 1] → 1; years 2 to 4 hold two futures at 1, so 1.
    expect(r.medianRatioByYear).toEqual([1, 1, 1, 1, 1])
    // Fact 4 at fact 1's year (age 80, year 3): the paid median, with its plan figures and its run-out count.
    const f = reduceRuleFacts(r, [77], fill(3, NEVER_DEPLETED))
    expect(f.drift).toEqual({ person: 0, age: 80, year: 3, ratio: 1, living: 3, ranOutBy: 1 })
    expect(f.survivorDrift).toEqual({ ratio: expect.closeTo(79 / 120, 12) as number, futures: 2, ranOutBy: 1, limit: { lowerLimit: 51_000, survivorPlan: 60_000, couplePlan: 80_000 } })
    // Fact 3's block: future 1's years after D (2, 3, 4) are all on their own: paid $20,000, $19,000 and $0 (median
    // $19,000), as entered $60,000 each, $36,000 of it essentials; one year, the one future's, paid nothing. No year after
    // a run-out has everyone living: that base is absent (never $0), beside the present one.
    expect(r.afterRunOut).toEqual({
      alone: { livingPaid: 19_000, livingEntered: 60_000, essentialsLow: 36_000, essentialsHigh: 36_000, years: 3, futures: 1, yearsWithNothing: 1, futuresWithNothing: 1, yearsEnteredOut: 0 },
    })
    expect('couple' in r.afterRunOut!).toBe(false)
  })

  it('U4 (A3): fact 2 does not move: with run-outs on both sides of the pick, two tails that pay different figures give the same per-future figures and the same fact 2', () => {
    // Twenty futures, so the 1-in-10 pick is the second in rank (⌈20 ÷ 10⌉ = 2). Run-outs rank first (the council's
    // branch): with one run-out the pick is the lowest FUNDED future; with three it is a run-out.
    const run = (runOuts: number, paid: 'all' | 'none') => {
      const bins = newRuleReadingBins(20, 4)
      for (let i = 0; i < 20; i++) {
        if (i < runOuts) {
          // Runs out in year 1 asking 80% ($64,000). 'all': nothing unpaid in year 1 ($64,000, the ask) and years 2 and 3
          // pay $30,000 each (no tax, no premium). 'none': all $64,000 unpaid, and a $40,000 Medicare bill above the
          // $30,000 of income in years 2 and 3: $0 each.
          const tail = paid === 'all' ? [outYear(1, 0), paidYear(2, 0, 0), paidYear(3, 0, 0)] : [outYear(1, 64_000), paidYear(2, 0, 40_000), paidYear(3, 0, 40_000)]
          foldRuleFuture(bins, i, { rule: GUARDRAILS, terms: TERMS(4), facts: FACTS, tally: tallyOf([1, 0.8], [80_000, 64_000], fill(2, 80_000)), runOutTail: tail }, 4, 1)
        } else if (i === runOuts) {
          // The lowest funded future: cut to 70% ($56,000) in year 1.
          foldRuleFuture(bins, i, { rule: GUARDRAILS, terms: TERMS(4), facts: FACTS, tally: tallyOf([1, 0.7, 1, 1], [80_000, 56_000, 80_000, 80_000], fill(4, 80_000)) }, 4, NEVER_DEPLETED)
        } else {
          foldRuleFuture(bins, i, { rule: GUARDRAILS, terms: TERMS(4), facts: FACTS, tally: tallyOf([1, 0.95, 1, 1], [80_000, 76_000, 80_000, 80_000], fill(4, 80_000)) }, 4, NEVER_DEPLETED)
        }
      }
      const r = finish(bins, 'guardrails', 20)
      return { r, f: reduceRuleFacts(r, [65], fill(20, NEVER_DEPLETED)) }
    }
    for (const runOuts of [1, 3]) {
      const a = run(runOuts, 'all')
      const b = run(runOuts, 'none')
      expect(a.r.depletionYears.filter((y) => y === 1)).toHaveLength(runOuts)
      // The witness (insight 029): the two tails were read, and read differently. Fact 3's block over years 2 and 3 of each
      // run-out: $30,000 paid in each, against $0 in each.
      const pairs = { livingEntered: 80_000, ...ESSENTIALS_48, years: 2 * runOuts, futures: runOuts, yearsEnteredOut: 0 }
      expect(a.r.afterRunOut).toEqual({ couple: { ...pairs, livingPaid: 30_000, yearsWithNothing: 0, futuresWithNothing: 0 } })
      expect(b.r.afterRunOut).toEqual({ couple: { ...pairs, livingPaid: 0, yearsWithNothing: 2 * runOuts, futuresWithNothing: runOuts } })
      // Every per-future figure and every count is the same; only the paid medians and the block may differ.
      const fixed = (r: SpendingRuleRead) => {
        const { medianRatioByYear: _m, survivorMedianRatioByYear: _s, afterRunOut: _b, ...rest } = r
        return rest
      }
      expect(fixed(b.r), `${runOuts} run-outs: the reading's per-future figures`).toEqual(fixed(a.r))
      const fact2 = (f: ReturnType<typeof reduceRuleFacts>) => {
        const { drift: _d, survivorDrift: _s, afterRunOut: _b, ...rest } = f
        return rest
      }
      expect(fact2(b.f), `${runOuts} run-outs: every fact but fact 1, fact 4's share and fact 3's block`).toEqual(fact2(a.f))
    }
    // Fact 2 by hand. One run-out: the pick is the lowest funded future, at 70% in year 1 ($56,000 of $80,000), on no limit
    // ($56,000 is above the $48,000 essentials), with everyone living; at or below it, the run-out and itself, 2. Of those,
    // with a funded year under the plan, itself alone, 1: the run-out's one funded year (year 0) spent the plan's $80,000,
    // and its 80% came in its run-out year, which is never funded.
    expect(run(1, 'none').f.deepest).toEqual({ ratio: 0.7, year: 1, ruleLiving: 56_000, planLiving: 80_000, futuresAtOrBelow: 2, futuresAtOrBelowBelowPlan: 1, atLimit: 'none', alone: false, limit: undefined })
    // Three run-outs: the pick is a run-out, so there is no level, and no year met a limit.
    expect(run(3, 'none').f.deepest).toEqual({ ranOut: true, limit: undefined })
  })

  it('U4 (R3, A4): after a run-out before the rule’s start year, the years before the start push 1 (a working marker there is read by no one); the retired years after are paid', () => {
    const bins = newRuleReadingBins(2, 5)
    const couple: SpendingRuleYearTerms = { netUnclamped: 50_000, living: 80_000, cuttable: 32_000 }
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(5), facts: FACTS, tally: tallyOf(fill(5, 1), fill(5, 80_000), fill(5, 80_000)) }, 5, NEVER_DEPLETED)
    // Future 1: someone works through year 2 (the rule starts in year 3; a clamped working year carries no terms), and the
    // money runs out in year 1. Before the start the pass records the plan (a ratio of 1) and no living spending.
    const early = (tail: TailEntry[]) => ({
      rule: GUARDRAILS,
      terms: [undefined, undefined, undefined, couple, couple],
      facts: { ...FACTS, startYear: 3 },
      tally: tallyOf([1, 1], [RULE_NO_VALUE, RULE_NO_VALUE], [RULE_NO_VALUE, RULE_NO_VALUE]),
      runOutTail: tail,
    })
    const tail: TailEntry[] = [outYear(1, 5_000), { t: 2, kind: 'working' }, paidYear(3, 0, 0), paidYear(4, 0, 10_000)]
    foldRuleFuture(bins, 1, early(tail), 5, 1)
    const r = finish(bins, 'guardrails', 2)
    expect(r.depletionYears).toEqual([NEVER_DEPLETED, 1])
    // Years 1 and 2 push 1 (the run-out year and the working year before the start). The last ratio is the run-out year's,
    // 1, so the cap is the year's whole $80,000. Year 3: $80,000 − $50,000 = $30,000, nothing taxed or billed: 0.375.
    // Year 4: $30,000 − $10,000 of Medicare = $20,000: 0.25. The medians, the mean of the two futures: 1, 1, 1,
    // (0.375 + 1) ÷ 2 = 0.6875 and (0.25 + 1) ÷ 2 = 0.625. Carried at the ask, every year read 1.
    expect(r.medianRatioByYear).toEqual([1, 1, 1, 0.6875, 0.625])
    expect(r.ranOutByYear).toEqual([0, 1, 1, 1, 1])
    // Fact 3's pairs start at max(D + 1, the start year) = year 3: $30,000 and $20,000 paid (median $25,000), $80,000 as
    // entered each.
    expect(r.afterRunOut).toEqual({ couple: { livingPaid: 25_000, livingEntered: 80_000, ...ESSENTIALS_48, years: 2, futures: 1, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 0 } })
    // A working marker at or after the start year is a defect (R6): the fold refuses it.
    const marked: TailEntry[] = [outYear(1, 5_000), { t: 2, kind: 'working' }, { t: 3, kind: 'working' }, paidYear(4, 0, 10_000)]
    expect(() => foldRuleFuture(newRuleReadingBins(1, 5), 0, early(marked), 5, 1)).toThrow(/clamped working year/)
  })

  it('U4 (KTD7, insight 176): fact 3’s block is ABSENT where no future has a year after its run-out (a run that lasts; run-outs in their own last year), each beside a sibling where it is present; never a $0 or a NaN', () => {
    // A run that lasts.
    const lasting = newRuleReadingBins(1, 3)
    foldRuleFuture(lasting, 0, { rule: GUARDRAILS, terms: TERMS(3), facts: FACTS, tally: tallyOf(fill(3, 1), fill(3, 80_000), fill(3, 80_000)) }, 3, NEVER_DEPLETED)
    const r0 = finish(lasting, 'guardrails', 1)
    expect(r0.depletionYears).toEqual([NEVER_DEPLETED])
    expect('afterRunOut' in r0).toBe(false)
    expect('afterRunOut' in reduceRuleFacts(r0, [65], [NEVER_DEPLETED])).toBe(false)
    // A future that runs out in its own last year (D = 2 of a three-year life), asking 90% ($72,000): the run-out year is
    // read (its paid figure $72,000 − $10,000 = $62,000, 0.775, enters fact 1's median), but there is no year after it.
    const lastYear = (horizon: number, tail: TailEntry[]) => {
      const bins = newRuleReadingBins(1, 4)
      foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(horizon), facts: FACTS, tally: tallyOf([1, 0.9, 0.9], [80_000, CUT_ONCE, CUT_ONCE], fill(3, 80_000)), runOutTail: tail }, horizon, 2)
      return finish(bins, 'guardrails', 1)
    }
    const r1 = lastYear(3, [outYear(2, 10_000)])
    expect(r1.depletionYears).toEqual([2])
    expect(r1.medianRatioByYear[2]).toBeCloseTo(0.775, 12)
    expect('afterRunOut' in r1).toBe(false)
    expect('afterRunOut' in reduceRuleFacts(r1, [65], [NEVER_DEPLETED])).toBe(false)
    // Its sibling lives one more year: year 3 pays $30,000 (nothing taxed or billed), so the block is present, in the
    // everyone-living base alone (no death: a household of one's years land there too).
    const r2 = lastYear(4, [outYear(2, 10_000), paidYear(3, 0, 0)])
    expect(r2.depletionYears).toEqual([2])
    expect(r2.afterRunOut).toEqual({ couple: { livingPaid: 30_000, livingEntered: 80_000, ...ESSENTIALS_48, years: 1, futures: 1, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 0 } })
    expect('alone' in r2.afterRunOut!).toBe(false)
    expect(reduceRuleFacts(r2, [65], [NEVER_DEPLETED]).afterRunOut).toEqual(r2.afterRunOut)
  })

  it('fact 3’s block counts, per base: the pairs the plan as entered was out of money in too, the pairs’ own essentials, the futures with a year that left nothing, and no pair (but still the future) for a year the plan asks nothing for living', () => {
    const bins = newRuleReadingBins(3, 6)
    // The two of them: $80,000 of living ($48,000 essentials) in years 0 to 2 and 4; in year 3 a line has ended, $70,000
    // ($30,000 essentials). One of them: $60,000 ($36,000 essentials) in year 4. In year 5 every budget line has ended: the
    // plan asks $0 for living, with $24,000 of income that year (a need of −$24,000).
    const both = TERMS(1)[0]!
    const bothYear3: SpendingRuleYearTerms = { netUnclamped: 40_000, living: 70_000, cuttable: 40_000 }
    const oneYear4: SpendingRuleYearTerms = { netUnclamped: 36_000, living: 60_000, cuttable: 24_000 }
    const ended: SpendingRuleYearTerms = { netUnclamped: -24_000, living: 0, cuttable: 0 }
    // Future 0: runs out in year 1; one of them on their own from year 4; as entered it runs out in year 3. Year 2:
    // $80,000 − $50,000 − $30,000 of Medicare = $0. Year 3: $70,000 − $40,000 − $10,000 = $20,000. Year 4, alone: $60,000 −
    // $36,000 − $4,000 = $20,000. Year 5: the plan asks nothing.
    const at90 = tallyOf([1, 0.9], [80_000, CUT_ONCE], fill(2, 80_000))
    foldRuleFuture(
      bins,
      0,
      {
        rule: GUARDRAILS,
        terms: [both, both, both, bothYear3, oneYear4, ended],
        facts: { ...FACTS, firstDeathYear: 4, ranOutAsEnteredYear: 3 },
        tally: at90,
        runOutTail: [outYear(1, 5_000), paidYear(2, 0, 30_000), paidYear(3, 0, 10_000), paidYear(4, 0, 4_000), paidYear(5, 0, 0)],
      },
      6,
      1,
    )
    // Future 1: runs out in year 3; on their own only in year 5, whose plan asks nothing; as entered it lasts. Year 4:
    // $80,000 − $50,000 = $30,000.
    foldRuleFuture(
      bins,
      1,
      {
        rule: GUARDRAILS,
        terms: [both, both, both, bothYear3, both, ended],
        facts: { ...FACTS, firstDeathYear: 5 },
        tally: tallyOf(fill(4, 1), [80_000, 80_000, 80_000, 70_000], [80_000, 80_000, 80_000, 70_000]),
        runOutTail: [outYear(3, 1_000), paidYear(4, 0, 0), paidYear(5, 0, 0)],
      },
      6,
      3,
    )
    // Future 2: no death; runs out in year 1, as entered in the same year. Years 2 and 3 pay $0 ($40,000 of Medicare over
    // the $30,000 left in each), year 4 $30,000 − $5,000 = $25,000, year 5 asks nothing.
    foldRuleFuture(
      bins,
      2,
      {
        rule: GUARDRAILS,
        terms: [both, both, both, bothYear3, both, ended],
        facts: { ...FACTS, ranOutAsEnteredYear: 1 },
        tally: at90,
        runOutTail: [outYear(1, 5_000), paidYear(2, 0, 40_000), paidYear(3, 0, 40_000), paidYear(4, 0, 5_000), paidYear(5, 0, 0)],
      },
      6,
      1,
    )
    const r = finish(bins, 'guardrails', 3)
    expect(r.depletionYears).toEqual([1, 3, 1])
    expect(r.afterRunOut).toEqual({
      // Six pairs: paid [0, 20, 30, 0, 0, 25] thousand, so the middle two are $0 and $20,000, $10,000; as entered four at
      // $80,000 and two at $70,000, $80,000. Essentials $30,000 to $48,000. Three pairs paid nothing, from futures 0 and 2.
      // Out as entered by then: future 0's year 3 and future 2's years 2, 3 and 4.
      couple: { livingPaid: 10_000, livingEntered: 80_000, essentialsLow: 30_000, essentialsHigh: 48_000, years: 6, futures: 3, yearsWithNothing: 3, futuresWithNothing: 2, yearsEnteredOut: 4 },
      // One pair, future 0's year 4, after its run-out as entered; futures 0 and 1 each have such a year (future 1's only
      // one asks nothing for living, so it is in the count of futures and in no figure).
      alone: { livingPaid: 20_000, livingEntered: 60_000, essentialsLow: 36_000, essentialsHigh: 36_000, years: 1, futures: 2, yearsWithNothing: 0, futuresWithNothing: 0, yearsEnteredOut: 1 },
    })
    // The facts take the block as it is: more futures than pairs is no defect.
    expect(reduceRuleFacts(r, [65], [3, NEVER_DEPLETED, 1]).afterRunOut).toEqual(r.afterRunOut)
  })

  it('U4 (KTD5, R6): a run-out future whose tail is missing, short, or out of order throws; so does a block median that is not a finite number', () => {
    const fold = (tail: TailEntry[] | undefined) =>
      foldRuleFuture(newRuleReadingBins(1, 5), 0, { rule: GUARDRAILS, terms: TERMS(5), facts: FACTS, tally: tallyOf([1, 0.9, 0.9], [80_000, CUT_ONCE, CUT_ONCE], fill(3, 80_000)), ...(tail ? { runOutTail: tail } : {}) }, 5, 2)
    // The whole tail folds (D = 2: the run-out year, then 3 and 4).
    expect(() => fold([outYear(2, 0), paidYear(3, 0, 0), paidYear(4, 0, 0)])).not.toThrow()
    expect(() => fold(undefined)).toThrow(/run-out tail/)
    expect(() => fold([outYear(2, 0), paidYear(3, 0, 0)])).toThrow(/year 4/)
    expect(() => fold([outYear(2, 0), paidYear(4, 0, 0), paidYear(3, 0, 0)])).toThrow(/year 3/)
    expect(() => fold([paidYear(2, 0, 0), paidYear(3, 0, 0), paidYear(4, 0, 0)])).toThrow(/year 2/)
    expect(() => fold([outYear(2, 0), outYear(3, 0), paidYear(4, 0, 0)])).toThrow(/year 3/)
    // A median the caller injects that gives no finite figure on a base with pairs is a defect, never a NaN on the wire.
    const bins = newRuleReadingBins(1, 5)
    foldRuleFuture(bins, 0, { rule: GUARDRAILS, terms: TERMS(5), facts: FACTS, tally: tallyOf([1, 0.9, 0.9], [80_000, CUT_ONCE, CUT_ONCE], fill(3, 80_000)), runOutTail: [outYear(2, 0), paidYear(3, 0, 0), paidYear(4, 0, 0)] }, 5, 2)
    expect(() => finishRuleReading(bins, 'guardrails', 1, (sorted) => (sorted.length === 2 ? Number.NaN : bandPercentile(sorted, 0.5)), planOf(5))).toThrow(/fact 3/)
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
