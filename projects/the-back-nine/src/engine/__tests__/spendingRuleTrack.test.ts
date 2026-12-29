/**
 * Map gap 9's U3 (`docs/plans/features/reacting-spending-build-spec.md`, KTD6 to KTD10, R10, R12, R23, R26, R29): the rule's
 * ledger track, the date route's third curve, and the engine's own runs that stay on the plan as entered (the spend
 * solve, the date sweep's band re-run).
 *
 * ORACLES (DND 012, R27): arithmetic worked by hand in each test's comment, the row readers' own functions (R29: the
 * rate on a rule-track row is the loop's, and must equal the readers' function over the row's own fields exactly), and
 * the plan's identities (a rule present leaves every entered figure as it was, compared field by field, never on a
 * total; insight 093). Each identity is paired with a witness that the rule's own reading moved on that fixture.
 *
 * `simulate` is wrapped in a pass-through spy so a test can read every request a sweep or a solve made (the band
 * re-run's and every probe's params); the spy changes no result.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@engine/simulate', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/simulate')>()
  return { ...real, simulate: vi.fn(real.simulate) }
})

import { simulate, type SimOutput } from '@engine/simulate'
import { buildCandidateParams, DATE_SEARCH_PATHS, decideTrack, runDateSearch, type DateSearchInput } from '@engine/dateSearch'
import { candidatePasses, profileDateSearch } from '@engine/dateSearchProfile'
import { reduceRuleFacts } from '@engine/spendingRule'
import { solveSpend, SPEND_SOLVE_PRESCAN } from '@engine/spendSolve'
import { SPEND_SOLVE_STEP } from '@engine/confidence'
import { validationMarket } from '@engine/reference/methodology'
import { roughFuture as appRoughFuture } from '@engine/reference/roughSequence'
import { RULE_EVENT } from '@engine/spendingRule'
import { steadyFuture } from '@engine/simulate'
import { buildLiving, livingFormFrom } from '@ui/screens/profile/drawers/expensesFields'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import { NEVER_DEPLETED, type DateSearchOutcome, type Distribution, type NamedFuture, type OverlayParams, type PersonInputs, type SimulationParams, type SpendingRule, type SpendingRuleRead } from '@shared/model'
import { age65AdditionSingle, irmaa, ordinaryBracketsSingle, partB2026, seniorBonus, ssProvisionalThresholds, standardDeductionSingle } from '@engine/constants'

const spy = vi.mocked(simulate)
beforeEach(() => {
  spy.mockClear()
})

/** $80,000 after one 10% cut. Written as the difference: the bare figure is the 2026 §415(c) ceiling, which the
 *  constants gate lets no file outside the constants module type (`constants.shape.test.ts`, single-source). */
const CUT_ONCE = 80_000 - 8_000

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

const dist = (o: SimOutput): Distribution => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}
/** A dev seed through the app's own builder, at fewer futures. */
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
// THE RULE'S LEDGER TRACK (KTD8, KTD9, R29)
// ===========================================================================

/** A market that moves: each year's stock score in turn (a fall, a rise, a fall…), bonds steady. */
const ROUGH_Z = [-1.5, -1, 0.5, 2, -0.5, 1, -2, 1.5, 0, -1, 2, 0.5]
const roughFuture = (p: SimulationParams, longevityU?: readonly number[]) => ({
  stockZ: Array.from({ length: p.maxHorizonYears }, (_, t) => ROUGH_Z[t % ROUGH_Z.length]!),
  bondZ: new Array<number>(p.maxHorizonYears).fill(0),
  longevityU: longevityU ?? p.people.map(() => 0.5),
})
const FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }
const ruleRows = (p: SimulationParams, future = roughFuture(p)) => {
  const rows = dist(simulate(p, 7, { namedFuture: future, ledgerRows: true, ledgerTrack: 'rule' })).ledgerRows
  if (rows === undefined) throw new Error('[test] the rule track returned no rows')
  return rows
}

describe('every rule-track row’s watched rate is the readers’ one function over that row’s own fields, exactly (R29)', () => {
  // `inherited` with both inherited IRAs left to someone else, the first person (their heir) dying in year 2: both leave
  // the run that year (spendingRulePass.test.ts' exit fixture), so the opening savings leave them out in that row.
  const exitSeed = (): SimulationParams => {
    const base = seed('inherited', 1)
    return { ...base, overlay: { ...base.overlay!, inheritedIras: base.overlay!.inheritedIras!.map((l) => ({ ...l, leftTo: 'someone-else' as const })) } }
  }
  for (const [label, params, longevityU, witness] of [
    ['`budget` (a budget)', () => seed('budget', 1), undefined, () => true],
    ['`retired` (no budget: a hold figure)', () => seed('retired', 1), undefined, () => true],
    ['`inherited` (an HSA and two inherited IRAs)', () => seed('inherited', 1), undefined, (rows: readonly { hsaSpend: number }[]) => rows.some((r) => r.hsaSpend > 0)],
    [
      '`inherited` with both IRAs leaving the run in year 2',
      exitSeed,
      [0.98, 0.02],
      (rows: readonly { inherited?: readonly { leftTheRun: number }[] }[]) => rows.some((r) => (r.inherited ?? []).some((e) => e.leftTheRun > 0)),
    ],
  ] as const) {
    for (const rule of [GUARDRAILS, FLOOR_AND_CEILING]) {
      it(`${label}, ${rule.style}`, async () => {
        const { ledgerRowOpeningSavings, ledgerRowWatchedDollars, watchedRate } = await import('@engine/sequencing')
        const p = withRule(params(), rule)
        const rows = ruleRows(p, roughFuture(p, longevityU))
        expect(rows.length).toBeGreaterThan(10)
        expect(witness(rows as never), '[test setup] the fixture holds what its label names').toBe(true)
        for (const r of rows) {
          expect(r.ruleYear, `t=${r.t}`).toBeDefined()
          expect(Object.is(r.ruleYear!.watchedRate, watchedRate(ledgerRowWatchedDollars(r), ledgerRowOpeningSavings(r))), `t=${r.t}`).toBe(true)
        }
        // The witness that the rule did something here (a rate equal to a function over its own row would be vacuous
        // on a rule that never moved): some year's living spending under the rule is not the plan's.
        expect(rows.some((r) => r.ruleYear!.livingTaken !== r.ruleYear!.livingEntered)).toBe(true)
      })
    }
  }
})

describe('fact 4’s plan figures are a real future’s own rows: the reading’s three per-year arrays against the rule track', () => {
  // A couple under Floor and Ceiling on a market that moves, the first person dying early and the second living on.
  // Every row's living spending as entered is the reading's figure for that year: the couple's while both live, the
  // survivor's from the first death on. And no survivor row's living spending under the rule stands under the limit.
  for (const key of ['budget', 'retired'] as const) {
    it(`\`${key}\`${key === 'budget' ? ' (a budget: the essentials can stop a cut)' : ' (no budget: a hold figure)'}`, () => {
      const p = withRule(seed(key, 1), FLOOR_AND_CEILING)
      if (p.spendingRule?.style !== 'floor-and-ceiling') throw new Error('[test] expected Floor and Ceiling')
      const d = dist(simulate(p, 7, { namedFuture: roughFuture(p, [0.98, 0.02]), ledgerRows: true, ledgerTrack: 'rule' }))
      const rows = d.ledgerRows
      if (rows === undefined) throw new Error('[test] the rule track returned no rows')
      const r = read(d)
      const together = rows.filter((row) => row.alive.every(Boolean) && row.ruleYear?.livingEntered !== undefined)
      const alone = rows.filter((row) => !row.alive.every(Boolean) && row.ruleYear?.livingEntered !== undefined)
      expect(together.length, '[test setup] some years with both living').toBeGreaterThan(0)
      expect(alone.length, '[test setup] some survivor years').toBeGreaterThan(5)
      for (const row of together) expect(r.couplePlanLivingByYear[row.t], `t=${row.t}`).toBe(row.ruleYear!.livingEntered)
      for (const row of alone) {
        expect(r.survivorPlanLivingByYear[row.t], `t=${row.t}`).toBe(row.ruleYear!.livingEntered)
        const limit = r.survivorLowerLimitByYear[row.t]!
        // The limit is the lower bound's dollars, or more where the essentials stop the cut sooner; never under it.
        expect(limit, `t=${row.t}`).toBeGreaterThanOrEqual(row.ruleYear!.bounds!.lower - 1e-6)
        expect(limit, `t=${row.t}`).toBeLessThanOrEqual(row.ruleYear!.livingEntered!)
        expect(row.ruleYear!.livingTaken!, `t=${row.t}`).toBeGreaterThanOrEqual(limit - 1e-6)
      }
      // The witnesses: the survivor's plan is under the couple's in a year the reading holds both, and the rule took
      // some survivor year all the way to its limit (so "never under it" is not a bound nothing reaches).
      const t = alone[0]!.t
      expect(r.survivorPlanLivingByYear[t]!).toBeLessThan(r.couplePlanLivingByYear[t]!)
      expect(r.couplePlanLivingByYear[t]!).toBeGreaterThan(0)
      expect(alone.some((row) => Math.abs(row.ruleYear!.livingTaken! - r.survivorLowerLimitByYear[row.t]!) < 0.005), 'a survivor year at the limit').toBe(true)
    })
  }
})

describe('a rule-track row’s spending and income not kept are the rule pass’s own (KTD8), in a cut year, a raise year and a held year', () => {
  /**
   * One retired person, 70, all in Roth (no tax, no required withdrawal, no premium), spending $80,000 with no budget, 100%
   * stocks, a 12-year window with no death. The market (stock mean 5%, spread 16%): the log-normal's σ² = ln(1 + (0.16 ÷
   * 1.05)²) = 0.022955 and μ = ln 1.05 − σ²/2 = 0.037312, so a score of 0 grows e^μ = 1.038018 (the steady factor), −3 grows
   * e^(μ − 3σ) = 0.65888 and +3 grows 1.63531. The scores: 0, −3, 0, +3, +3, then 0.
   */
  const H = 12
  const person: PersonInputs = { sex: 'male', currentAge: 70, birthYear: 1956, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }
  const handPlan = (hold: number, income?: number): SimulationParams => ({
    initialPortfolio: 1_000_000,
    annualSpendingReal: 80_000,
    stockWeight: 1,
    people: [person],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0.05, stdDev: 0.16 }, bond: { mean: 0.02, stdDev: 0.06 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: false,
      startCalendarYear: 2026,
      buckets: { taxable: 0, pretax: 0, roth: 1_000_000 },
      filing: 'single',
      // Income with no taxable part: it pays toward the year and moves no tax.
      ...(income !== undefined ? { income: { incomeByPerson: [{ grossFull: new Array<number>(H).fill(income), taxableFull: new Array<number>(H).fill(0) }] } } : {}),
    },
    // The ages past every year here; the skip off, so only the rails move spending.
    spendingRule: { ...GUARDRAILS, cutBeforeAge: 90, raiseBeforeAge: 90, skipInflationAfterLoss: false, holdFigureReal: hold },
  })
  const scores = [0, -3, 0, 3, 3, 0, 0, 0, 0, 0, 0, 0]
  const tracks = (p: SimulationParams) => {
    const future = { stockZ: scores, bondZ: new Array<number>(H).fill(0), longevityU: [0.5] }
    const of = (ledgerTrack: 'full' | 'rule') => dist(simulate(p, 1, { namedFuture: future, ledgerRows: true, ledgerTrack })).ledgerRows!
    return { full: of('full'), rule: of('rule') }
  }

  it('a cut year and a raise year (hold figure $40,000): $72,000, $64,800, then $71,280, each what the loop drew', () => {
    // The steady path drains $80,000 a year at 1.038018: 1,000,000; 954,976; 908,241; 859,729; 809,373; 757,102.
    // The savings: year 1 opens at 920,000 × 1.038018 = 954,976 (on the path), and the crash leaves year 2 at
    // 874,976 × 0.65888 = 576,507. Year 2's x = 908,241 ÷ 576,507 = 1.575 is past 1.2: a cut (the hold leaves a share of
    // 1 − 40,000 ÷ 80,000 = 0.5, which bounds nothing), landing in year 3 at 80,000 × 0.9 = $72,000. Year 3 opens at
    // 496,507 × 1.038018 = 515,383: x = 0.9 × 859,729 ÷ 515,383 = 1.501, past 1.2 again (R5m): year 4 takes
    // 72,000 × 0.9 = $64,800. Two rises: year 4 opens at (515,383 − 72,000) × 1.63531 = 725,071 (x = 0.81 × 809,373 ÷
    // 725,071 = 0.904, quiet), year 5 at (725,071 − 64,800) × 1.63531 = 1,079,750: x = 0.81 × 757,102 ÷ 1,079,750 = 0.568,
    // under 0.8, and its rate 64,800 ÷ 1,079,750 = 6.00% is under the level line 0.8 × the starting 8% = 6.40%: a raise,
    // landing in year 6 at 64,800 × 1.1 = $71,280.
    const { full, rule } = tracks(handPlan(40_000))
    const ev = rule.map((r) => r.ruleYear!.events)
    expect([ev[2], ev[3], ev[4], ev[5]]).toEqual([1, 1, 0, 2]) // cut, cut, nothing, raise (RULE_EVENT's bits)
    const want = [80_000, 80_000, 80_000, CUT_ONCE, 64_800, 64_800, 71_280, 71_280]
    want.forEach((dollars, t) => {
      const r = rule[t]!
      expect(r.spending!, `t=${t}`).toBeCloseTo(dollars, 6)
      expect(r.ruleYear!.livingTaken!, `t=${t}`).toBeCloseTo(dollars, 6)
      expect(r.ruleYear!.livingEntered, `t=${t}`).toBe(80_000)
      // The loop's own figure: with no income and no tax, the year drew exactly the spending it took.
      expect(r.draw.roth, `t=${t}`).toBe(r.spending)
      expect(r.incomeNotKept, `t=${t}`).toBe(0)
      // The plan as entered beside it, unmoved.
      expect(full[t]!.spending).toBe(80_000)
      expect('ruleYear' in full[t]!).toBe(false)
    })
  })

  it('a held year (hold figure $76,000): the cut stops at the landing year’s essentials, $76,000, and the next one is held back there', () => {
    // The same years to year 2's cut. The hold leaves 80,000 − 76,000 = $4,000 to cut, a share of 1 − 4,000 ÷ 80,000 =
    // 0.95, so year 2's cut gives max(0.9, min(1, 0.95)) = 0.95 and year 3 spends $76,000, at the essentials (8). Year 3
    // opens at the same 515,383 (year 2 drew 80,000 either way): x = 0.95 × 859,729 ÷ 515,383 = 1.585, past 1.2, so a
    // second cut is due, and max(0.855, min(0.95, 0.95)) moves nothing: held back (256). As built the year read a cut
    // (1) beside the hold.
    const { rule } = tracks(handPlan(76_000))
    expect(rule[2]!.ruleYear!.events).toBe(1)
    expect(rule[3]!.spending).toBe(76_000)
    expect(rule[3]!.ruleYear!.livingTaken).toBe(76_000)
    expect(rule[3]!.draw.roth).toBe(76_000)
    expect(rule[3]!.ruleYear!.events).toBe(8 | 256)
    // Year 4 runs at 0.95 too: the held-back cut moved no dollar.
    expect(rule[4]!.spending).toBe(76_000)
  })

  it('the give-back (R5t): a Guardrails cut past the year’s draw is recorded only down to what income pays (income $76,000, with nothing taxable)', () => {
    // The plan draws 80,000 − 76,000 = $4,000 a year. Year 1 opens at 996,000 × 1.038018 = 1,033,866 (on the steady
    // path); the crash takes year 2's savings to (1,033,866 − 4,000) × 0.65888 = 678,560 against a steady
    // 1,029,866 × 1.038018 = 1,069,020: x = 1,069,020 ÷ 678,560 = 1.575, past 1.2, a cut. Year 3 draws $4,000 without it,
    // so R5n lets it land (the share 0.5 bounds nothing: m 0.9), and its recorded spending falls by that $4,000. The multiplier asks 80,000 × 0.9 = $72,000 against $76,000 of
    // income: the loop draws nothing, and the cut is recorded as −$4,000 (its draw), never −$8,000. So the row spends
    // $76,000 and all its income is kept, where before the give-back it read $72,000 with $4,000 of income dropped. As
    // entered the same year spends $80,000.
    const { full, rule } = tracks(handPlan(40_000, 76_000))
    expect(rule[2]!.ruleYear!.events).toBe(1)
    expect(rule[3]!.spending).toBe(76_000)
    expect(rule[3]!.ruleYear!.livingTaken).toBe(76_000)
    expect(rule[3]!.ruleYear!.livingEntered).toBe(80_000)
    expect(rule[3]!.incomeNotKept).toBe(0)
    expect(rule[3]!.draw.roth).toBe(0)
    expect(full[3]!.spending).toBe(80_000)
    expect(full[3]!.incomeNotKept).toBe(0)
    // Every year: the loop drew the recorded spending less the income, exactly, and no income is dropped under the rule.
    for (const r of rule) {
      expect(r.draw.roth, `t=${r.t}`).toBeCloseTo(Math.max(0, r.spending! - 76_000), 6)
      expect(r.incomeNotKept, `t=${r.t}`).toBe(0)
    }
  })

  it('income not kept reads the rule’s spending: Floor and Ceiling takes no give-back, so its cut under the income is dropped income', () => {
    // The same plan and income under Floor and Ceiling. Year 2 opens at 678,560 against a steady 1,069,020: the
    // multiplier 0.635 is held at 1 − 15% = 0.85, so the year spends 80,000 × 0.85 = $68,000 against $76,000 of income.
    // The loop draws nothing, and 76,000 − 68,000 = $8,000 of income is not kept (as entered: $80,000 spent, none dropped).
    const { full, rule } = tracks({ ...handPlan(40_000, 76_000), spendingRule: { ...FLOOR_AND_CEILING, holdFigureReal: 40_000 } })
    expect(rule[2]!.spending).toBeCloseTo(68_000, 6)
    expect(rule[2]!.ruleYear!.livingTaken).toBeCloseTo(68_000, 6)
    expect(rule[2]!.incomeNotKept).toBeCloseTo(8_000, 6)
    expect(rule[2]!.draw.roth).toBe(0)
    expect(full[2]!.spending).toBe(80_000)
    expect(full[2]!.incomeNotKept).toBe(0)
  })

  it('the test a Guardrails row carries (x, its two lines and the level line), the bounds a Floor and Ceiling row carries, and none on the year the money runs out', () => {
    // Guardrails (hold $40,000), the same years as the cut test. The lines are 1 + 0.2 = 1.2 and 1 − 0.2 = 0.8; the level
    // line is 0.8 × the starting rate, 80,000 ÷ 1,000,000 = 8%: 6.4%. Year 0 reads x = 1,000,000 ÷ 1,000,000 = 1. Year 2
    // reads x = 908,241 ÷ 576,507 = 1.5754 (the cut), year 3 x = 0.9 × 859,729 ÷ 515,383 = 1.5013, year 5
    // x = 0.81 × 757,102 ÷ 1,079,750 = 0.5680 (the raise).
    const g = tracks(handPlan(40_000)).rule
    for (const r of g) {
      expect(r.ruleYear!.test, `t=${r.t}: every year here is read (it draws as entered, and no one dies)`).toBeDefined()
      expect(r.ruleYear!.test!.cutLine, `t=${r.t}`).toBe(1.2)
      expect(r.ruleYear!.test!.raiseLine, `t=${r.t}`).toBe(0.8)
      expect(r.ruleYear!.test!.levelLine, `t=${r.t}`).toBeCloseTo(0.064, 12)
    }
    expect(g[0]!.ruleYear!.test!.x).toBe(1)
    expect(g[2]!.ruleYear!.test!.x).toBeCloseTo(1.5754, 4)
    expect(g[3]!.ruleYear!.test!.x).toBeCloseTo(1.5013, 4)
    expect(g[5]!.ruleYear!.test!.x).toBeCloseTo(0.568, 3)
    // x is no function of the year's watched rate: years 2 and 3 read rates of 13.9% and 14.0% and x of 1.575 and 1.501.
    expect(g[3]!.ruleYear!.watchedRate).toBeGreaterThan(g[2]!.ruleYear!.watchedRate)
    expect(g[3]!.ruleYear!.test!.x).toBeLessThan(g[2]!.ruleYear!.test!.x)
    expect(g.every((r) => !('bounds' in r.ruleYear!))).toBe(true)
    // Floor and Ceiling's bounds are its shares of the year's living spending as entered: 0.85 × 80,000 = $68,000 and
    // 1.2 × 80,000 = $96,000, every year; a Floor and Ceiling row carries no test.
    const fc = tracks({ ...handPlan(40_000), spendingRule: { ...FLOOR_AND_CEILING, holdFigureReal: 40_000 } }).rule
    for (const r of fc) {
      expect(r.ruleYear!.bounds!.lower, `t=${r.t}`).toBeCloseTo(68_000, 6)
      expect(r.ruleYear!.bounds!.upper, `t=${r.t}`).toBeCloseTo(96_000, 6)
      expect('test' in r.ruleYear!).toBe(false)
    }
    // $250,000 at $80,000 a year runs out in the fourth year (the crash takes it there faster): that row never settled,
    // so it carries no test and its events read 0. Its rate is what the accounts could still pay over the year's opening
    // savings (the draws are capped at what is there, so at most about 1), not the rate the year needed.
    const out = tracks({ ...handPlan(40_000), initialPortfolio: 250_000, overlay: { ...handPlan(40_000).overlay!, buckets: { taxable: 0, pretax: 0, roth: 250_000 } } }).rule
    const last = out.at(-1)!
    expect(last.ranOut, '[test setup] the money runs out').toBe(true)
    expect('test' in last.ruleYear!).toBe(false)
    expect(out.slice(0, -1).every((r) => r.ruleYear!.test !== undefined)).toBe(true)
    expect(last.ruleYear!.events).toBe(0)
    expect(Number.isFinite(last.ruleYear!.watchedRate)).toBe(true)
  })

  it('a Guardrails row carries its test exactly in a year the test was read: never in a no-rails year, a first-death year after the start, or the year the money runs out', () => {
    // `inherited` is a retired couple (the rule starts in year 0); with both inherited IRAs left to someone else and the
    // first person dying in year 2 (longevity draws 0.98 and 0.02), year 2 is the survivor's first year: the restart,
    // which fires no cut and no raise and reads no test. Every other year is read unless it has no rails (16) or is the
    // year the money runs out (never settled).
    const base = seed('inherited', 1)
    const p = withRule({ ...base, overlay: { ...base.overlay!, inheritedIras: base.overlay!.inheritedIras!.map((l) => ({ ...l, leftTo: 'someone-else' as const })) } }, GUARDRAILS)
    const rows = ruleRows(p, roughFuture(p, [0.98, 0.02]))
    const death = rows.find((r) => r.t === 2)!
    expect(death.ruleYear!.events & 32, '[test setup] year 2 is the restart (32)').toBe(32)
    expect('test' in death.ruleYear!).toBe(false)
    for (const r of rows) {
      const events = r.ruleYear!.events
      const unread = (events & 16) !== 0 || (r.t > 0 && (events & 32) !== 0) || r.ranOut === true
      expect('test' in r.ruleYear!, `t=${r.t}`).toBe(!unread)
    }
    expect(rows.filter((r) => 'test' in r.ruleYear!).length).toBeGreaterThan(5)
  })

  it('a Guardrails row’s test carries the three records, and a row carries its no-rails cause exactly in a no-rails year (the U8 chart council)', () => {
    // The hand plan's first person is under both ages in every year, so every row reads open. The blocked record is the
    // row's own fields read back: the raise open, x under its line, and the row's watched rate (the rate the settle
    // read, R29) not under the level line. Year 5 is the raise (not blocked); a later year sits under the raise line
    // with its rate over the level line, and carries the record and no raise flag.
    const g = tracks(handPlan(40_000)).rule
    for (const r of g) {
      const ry = r.ruleYear!
      const test = ry.test!
      expect([test.cutOpen, test.raiseOpen], `t=${r.t}`).toEqual([true, true])
      expect(test.raiseBlockedByLevel, `t=${r.t}`).toBe(test.x < test.raiseLine && !(ry.watchedRate < test.levelLine))
      if (test.raiseBlockedByLevel) expect(ry.events & (2 | 1024), `t=${r.t}: a blocked raise is neither made nor held back`).toBe(0)
      expect('noRailsCause' in ry, `t=${r.t}`).toBe(false)
    }
    expect(g[5]!.ruleYear!.events & 2, '[test setup] year 5 is the raise').toBe(2)
    expect(g[5]!.ruleYear!.test!.raiseBlockedByLevel).toBe(false)
    // After the raise the two strong years leave savings far ahead of the steady path in every later year, with the
    // year's rate over the level line: each of those years is blocked, and no earlier one.
    const blocked = g.filter((r) => r.ruleYear!.test!.raiseBlockedByLevel).map((r) => r.t)
    expect(blocked, 'the years the level line alone stopped a raise').toEqual(g.filter((r) => r.t > 5).map((r) => r.t))
    expect(blocked.length).toBeGreaterThan(0)
    // With the cut stopped at an age the first person has passed, the same cut year reads x over its line, the record
    // closed, and no cut flag.
    const age0 = handPlan(40_000).people[0]!.currentAge
    const closed = tracks({ ...handPlan(40_000), spendingRule: { ...handPlan(40_000).spendingRule!, cutBeforeAge: age0 } as never }).rule
    expect(closed[2]!.ruleYear!.test!.x).toBeGreaterThan(1.2)
    expect(closed[2]!.ruleYear!.test!.cutOpen).toBe(false)
    expect(closed[2]!.ruleYear!.events & 1, 'no cut past its age').toBe(0)
    // The cause rides the no-rails flag and nothing else. With $90,000 of income against $80,000 of spending the plan as
    // entered takes nothing from savings, so every year has no rails, each for that cause, and reads no test.
    const covered = tracks(handPlan(40_000, 90_000)).rule
    expect(covered.length).toBeGreaterThan(5)
    for (const r of covered) {
      expect(r.ruleYear!.events & 16, `t=${r.t}: no rails`).toBe(16)
      expect(r.ruleYear!.noRailsCause, `t=${r.t}`).toBe('no-entered-dollars')
      expect('test' in r.ruleYear!, `t=${r.t}`).toBe(false)
    }
    // A Floor and Ceiling row never carries a cause.
    const fc = tracks({ ...handPlan(40_000), spendingRule: { ...FLOOR_AND_CEILING, holdFigureReal: 40_000 } }).rule
    expect(fc.every((r) => !('noRailsCause' in r.ruleYear!))).toBe(true)
  })
})

describe('the rule lane’s two new records on the shipped rule seeds’ own two futures (section E of the U10 fix round, 2026-12-13)', () => {
  /** A seed's rule lane in the app's two named futures, the table's seed (1), as `tableRun.ts` asks them. */
  const lane = (p: SimulationParams) => {
    const one = { ...p, paths: 1 }
    const rough = appRoughFuture(one)
    if (!rough.ok) throw new Error('[test] the rough future is refused')
    const rows = (future: NamedFuture) => {
      const r = dist(simulate(one, 1, { namedFuture: future, ledgerRows: true, ledgerTrack: 'rule' })).ledgerRows
      if (r === undefined) throw new Error('[test] no rule-track rows')
      return r
    }
    return { steady: rows(steadyFuture(one)), rough: rows(rough.future) }
  }
  const yearOf = (p: SimulationParams, t: number) => p.overlay!.startCalendarYear + t

  it('a held cut or skip carries its record exactly where its flag is, on every Guardrails seed; Floor and Ceiling rows never carry one', () => {
    for (const key of ['budgetguardrails', 'floorceiling'] as const) {
      const p = seed(key, 2000)
      for (const rows of Object.values(lane(p))) {
        for (const r of rows) {
          const y = r.ruleYear!
          expect(y.heldCut !== undefined, `${key} t=${r.t}`).toBe((y.events & RULE_EVENT.cutWithheld) !== 0)
          expect(y.heldSkip !== undefined, `${key} t=${r.t}`).toBe((y.events & RULE_EVENT.skipWithheld) !== 0)
          for (const rec of [y.heldCut, y.heldSkip]) if (rec !== undefined) expect(rec.causes.length > 0 !== (rec.residual !== undefined), `${key} t=${r.t}: a set, or one residual`).toBe(true)
        }
      }
    }
    const g = lane(seed('budgetguardrails', 2000))
    expect([...g.steady, ...g.rough].some((r) => r.ruleYear!.heldSkip !== undefined || r.ruleYear!.heldCut !== undefined), '[test setup] budgetguardrails holds a move back').toBe(true)
  })

  it('step 4: a Floor and Ceiling row says the plan as entered has run out from that year on: 2051 in floorceiling’s rough future, never on budgetguardrails saved on Floor and Ceiling with its first line ending, never on a Guardrails row', () => {
    const fc = seed('floorceiling', 2000)
    const f = lane(fc)
    const first = (rows: typeof f.rough) => rows.find((r) => r.ruleYear!.ranOutAsEntered === true)
    expect(first(f.rough) === undefined ? undefined : yearOf(fc, first(f.rough)!.t)).toBe(2051) // re-measured 2026-12-19 with medical growth, on its own $1,170,000
    // From that year on, every row carries it; before it, none.
    const from = first(f.rough)!.t
    for (const r of f.rough) expect(r.ruleYear!.ranOutAsEntered === true, `t=${r.t}`).toBe(r.t >= from)
    expect(first(f.steady), 'the steady future lasts as entered').toBeUndefined()
    // The year is the plan as entered's own run-out: its full track in the same future runs out that year.
    const one = { ...fc, paths: 1 }
    const rough = appRoughFuture(one)
    if (!rough.ok) throw new Error('[test] the rough future is refused')
    const entered = dist(simulate(one, 1, { namedFuture: rough.future, ledgerRows: true })).ledgerRows!
    expect(entered.at(-1)!.ranOut).toBe(true)
    expect(entered.at(-1)!.t).toBe(from)
    // `budgetguardrails` saved on Floor and Ceiling through the Living drawer, its first line ending after year 8.
    const d = DEV_SEEDS.budgetguardrails
    const form0 = livingFormFrom(d)
    const saved = buildLiving(d, form0, { ...form0, style: 'floor-and-ceiling', lines: form0.lines.map((l, i) => (i === 0 ? { ...l, endYear: 8 } : l)) })
    if (!saved.ok) throw new Error('[test] the drawer refused the save')
    const bgfc = buildSpineParams(saved.draft)!
    const b = lane(bgfc)
    expect([...b.steady, ...b.rough].some((r) => r.ruleYear!.ranOutAsEntered === true)).toBe(false)
    // Guardrails says the same through its no-rails cause, never this key.
    const g = lane(seed('budgetguardrails', 2000))
    expect([...g.steady, ...g.rough].some((r) => 'ranOutAsEntered' in r.ruleYear!)).toBe(false)
    expect(g.rough.some((r) => r.ruleYear!.noRailsCause === 'ran-out-as-entered'), '[test setup] budgetguardrails’ rough future runs out as entered').toBe(true)
  })

  it('fix round 2, section E: where the first death falls in the very year the plan as entered runs out (dateguardrails with $1,060,000 in its first account, stopped in 2033, its rough future: 2052), the first Guardrails row naming the run-out is that year, never 2054', () => {
    // The seed's own $1,130,000 runs out two years after the first death. From $1,040,000 to $1,080,000 the two fall in one year.
    const d = DEV_SEEDS.dateguardrails
    const input = buildDateInput({ ...d, enteredAccounts: d.enteredAccounts!.map((a, i) => (i === 0 ? { ...a, valueToday: 1_060_000 } : a)) })
    if (input === null) throw new Error('[test] dateguardrails builds no date input')
    const p = buildCandidateParams(input, 7, 300)
    const rows = lane(p).rough
    const first = rows.find((r) => r.ruleYear!.noRailsCause === 'ran-out-as-entered')
    expect(first === undefined ? undefined : yearOf(p, first.t)).toBe(2052)
    // That row is the first death's restart too, and carries both flags; a restart reads no test.
    expect(first!.ruleYear!.events & (RULE_EVENT.reset | RULE_EVENT.noRails)).toBe(RULE_EVENT.reset | RULE_EVENT.noRails)
    expect('test' in first!.ruleYear!).toBe(false)
    // 2052 is the plan as entered's own run-out year: its full track in the same future runs out that year.
    const one = { ...p, paths: 1 }
    const rough = appRoughFuture(one)
    if (!rough.ok) throw new Error('[test] the rough future is refused')
    const entered = dist(simulate(one, 1, { namedFuture: rough.future, ledgerRows: true })).ledgerRows!
    expect(entered.at(-1)!.ranOut).toBe(true)
    expect(yearOf(p, entered.at(-1)!.t)).toBe(2052)
    // From it on every settled row carries the cause; before it, none does.
    for (const r of rows.filter((x) => x.ruleYear!.events !== 0)) expect(r.ruleYear!.noRailsCause === 'ran-out-as-entered', `t=${r.t}`).toBe(r.t >= first!.t)
  })
})

/** Every year earns the steady return: both legs' scores 0, so each leg grows by its own middle return, the figure the
 *  steady growth factor blends. The lifespan scores are the test's own (0.5 each unless named), never the engine's. */
const steadyMarket = (p: SimulationParams, longevityU?: readonly number[]) => ({
  stockZ: new Array<number>(p.maxHorizonYears).fill(0),
  bondZ: new Array<number>(p.maxHorizonYears).fill(0),
  longevityU: longevityU ?? p.people.map(() => 0.5),
})
/** RULE_EVENT's cut, raise and skip bits (RULE_FIRED), and its reset bit. */
const FIRED = 1 | 2 | 4
const RESET = 32

describe('F8: on a steady market the steady-market savings are the loop’s own opening savings in every year before the first death', () => {
  // Every year earns the steady return, the starting rate is calculated and nothing fires, so the multiplier and the
  // scale stay 1 and a row's x = 1 × steady-market savings ÷ opening savings ÷ 1 is the ratio of the two (KTD4): F8 holds
  // where x reads 1 to 1e-9 in every year read before the first death (the row carrying the reset flag). A year with no
  // rails reads no test and is passed over. Each row's living spending is the plan's to the bit (m = 1 adds an exact 0).
  // The mix that shifts: the same law on a plan moving to 10% stocks over eight years. A steady factor left at today's
  // share would part from the loop's savings from year 1 on.
  for (const [key, shifts] of [['retired', false], ['budget', false], ['mortgage', false], ['health', false], ['inherited', false], ['retired', true], ['inherited', true]] as const) {
    it(`\`${key}\`${shifts ? ' with a mix that shifts' : ''}`, () => {
      const plan = withRule(seed(key, 1), GUARDRAILS)
      const p = shifts
        ? { ...plan, stockWeightByYear: Array.from({ length: plan.maxHorizonYears }, (_, t) => (t >= 8 ? 0.1 : plan.stockWeight + ((0.1 - plan.stockWeight) * t) / 8)), cash: { ...plan.cash!, weightByYear: Array.from({ length: plan.maxHorizonYears }, (_, t) => plan.cash!.weight + Math.min(t, 8) * 0.04) } }
        : plan
      const rows = ruleRows(p, steadyMarket(p))
      const death = rows.findIndex((r) => r.t > 0 && (r.ruleYear!.events & RESET) !== 0)
      const before = death === -1 ? rows : rows.slice(0, death)
      let tested = 0
      for (const r of before) {
        expect(r.ruleYear!.events & FIRED, `t=${r.t}`).toBe(0)
        expect(r.ruleYear!.livingTaken, `t=${r.t}`).toBe(r.ruleYear!.livingEntered)
        const test = r.ruleYear!.test
        if (test === undefined) continue
        tested++
        expect(Math.abs(test.x - 1), `t=${r.t}: x = ${test.x}`).toBeLessThanOrEqual(1e-9)
      }
      expect(tested, '[test setup] years read before the first death').toBeGreaterThan(5)
    })
  }
})

describe('a widow whose spouse dies before her own claim and before 65: nothing fires for ten steady years and more', () => {
  // A retired couple on a steady market (every year earns the steady return): he is 66, she is 61. $1,000,000 in pre-tax
  // (so her draws are taxed), $60,000 a year, 75% of it after a death, $36,000 held. He dies in year 1 (a lifespan score
  // of 0.999999: his next birthday's survival is under it), and she lives past the 12-year window (0.001). Her own
  // benefit (a PIA of $24,000) starts at her claim at 63, in year 2; she turns 65 in year 4, which adds the §63(f)
  // amount to her deduction. Each of the three moves the year's draw; none moves the test. On the steady market the
  // steady-market savings are the savings (F8), so x = 1 in every year read, and the restart in year 1 sets the steady
  // path to that year's opening savings, where it already is. With x = 1 no cut (over 1.2) and no raise (under 0.8) is
  // due in any year; the multiplier stays 1 throughout, so the restart's scale is 1 under any reading.
  const he: PersonInputs = { sex: 'male', currentAge: 66, birthYear: 1960, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 67 }
  const she: PersonInputs = { sex: 'female', currentAge: 61, birthYear: 1965, retirementAge: 60, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 63 }
  const H = 12
  const widow: SimulationParams = {
    initialPortfolio: 1_000_000,
    annualSpendingReal: 60_000,
    stockWeight: 0.6,
    people: [he, she],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0.05, stdDev: 0.16 }, bond: { mean: 0.02, stdDev: 0.06 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'sampled',
    overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 1_000_000, roth: 0 }, filing: 'mfj' },
    spendingRule: { ...GUARDRAILS, holdFigureReal: 36_000 },
  }

  it('the death (year 1), her claim (year 2) and her 65th year (year 4) each move the draw, and no year fires', async () => {
    const { ledgerRowWatchedDollars } = await import('@engine/sequencing')
    const rows = ruleRows(widow, steadyMarket(widow, [0.999999, 0.001]))
    expect(rows.map((r) => r.t), '[test setup] she lives through the window').toEqual(Array.from({ length: H }, (_, t) => t))
    // The quiet fields, year by year: the restart's flag in year 1 alone, the plan's living spending taken, x = 1.
    expect(rows.map((r) => r.ruleYear!.events)).toEqual([0, RESET, ...new Array<number>(H - 2).fill(0)])
    for (const r of rows) {
      expect(r.ruleYear!.livingTaken, `t=${r.t}`).toBe(r.ruleYear!.livingEntered)
      if (r.t === 1) {
        expect('test' in r.ruleYear!, 't=1: the restart reads no test').toBe(false)
        continue
      }
      expect(Math.abs(r.ruleYear!.test!.x - 1), `t=${r.t}: x = ${r.ruleYear!.test!.x}`).toBeLessThanOrEqual(1e-9)
    }
    // The witnesses that each plan event happened where the comment says: the survivor's spending from year 1
    // (60,000 × 0.75 = 45,000), her benefit from year 2, and a smaller tax in her 65th year than the year before.
    expect(rows.map((r) => r.ruleYear!.livingEntered)).toEqual([60_000, ...new Array<number>(H - 1).fill(45_000)])
    expect(rows.map((r) => r.socialSecurity > 0)).toEqual([false, false, ...new Array<boolean>(H - 2).fill(true)])
    expect(rows[4]!.taxPaid).toBeLessThan(rows[3]!.taxPaid)
    const dollars = rows.map((r) => ledgerRowWatchedDollars(r))
    expect(dollars[1]!).toBeLessThan(dollars[0]!)
    expect(dollars[2]!).toBeLessThan(dollars[1]!)
    expect(dollars[4]!).toBeLessThan(dollars[3]!)
  })
})

describe('a full-track or floor-track row has no rule key, with a rule on the run or without one; the rule track needs a rule', () => {
  it('`budget`, the full and the essentials tracks, Guardrails on and off', () => {
    const base = seed('budget', 1)
    for (const p of [base, withRule(base, GUARDRAILS)]) {
      for (const ledgerTrack of ['full', 'floor'] as const) {
        const rows = dist(simulate(p, 7, { namedFuture: roughFuture(p), ledgerRows: true, ledgerTrack })).ledgerRows!
        expect(rows.length).toBeGreaterThan(10)
        for (const r of rows) expect('ruleYear' in r, `${ledgerTrack} t=${r.t}`).toBe(false)
      }
    }
  })

  it('the rule track is refused by name on a run with no rule', () => {
    const p = seed('retired', 1)
    const out = simulate(p, 7, { namedFuture: roughFuture(p), ledgerRows: true, ledgerTrack: 'rule' })
    expect(out.indeterminate && out.reason).toMatch(/'rule' needs a spending rule/)
  })
})

describe('a rule-track run whose rule pass cannot be read returns no rows, the rule unread, the entered answer standing (KTD6)', () => {
  for (const fault of ['throw', 'non-finite'] as const) {
    it(`a planted ${fault}`, () => {
      const p = withRule(seed('retired', 1), GUARDRAILS)
      const future = roughFuture(p)
      const clean = dist(simulate(p, 7, { namedFuture: future, ledgerRows: true, ledgerTrack: 'rule' }))
      const failed = dist(simulate({ ...p, _spendingRulePlant: { pathIndex: 0, fault } }, 7, { namedFuture: future, ledgerRows: true, ledgerTrack: 'rule' }))
      expect(clean.ledgerRows?.length, '[test setup] the clean run has rows').toBeGreaterThan(10)
      expect('ledgerRows' in failed).toBe(false)
      expect(failed.rule !== undefined && 'unread' in failed.rule).toBe(true)
      expect(failed.survivalFraction).toBe(clean.survivalFraction)
      expect(failed.depletionYears).toEqual(clean.depletionYears)
      expect(failed.terminalValuesReal).toEqual(clean.terminalValuesReal)
    })
  }
})

describe('the rule track’s rows cross the wire unchanged', () => {
  it('by structured clone, as the other tracks’ rows do', async () => {
    const { runEngine, fromWire } = await import('@engine/engineProtocol')
    const p = withRule(seed('retired', 1), FLOOR_AND_CEILING)
    const options = { namedFuture: roughFuture(p), ledgerRows: true, ledgerTrack: 'rule' } as const
    const back = fromWire(structuredClone(runEngine(p, 7, options)))
    if (!back.ok) throw new Error(back.reason)
    expect(back.result.distribution.ledgerRows).toStrictEqual(dist(simulate(p, 7, options)).ledgerRows)
    expect(back.result.distribution.ledgerRows!.every((r) => r.ruleYear !== undefined)).toBe(true)
  })
})

describe('the later years as entered ride beside the rule track’s rows where the rule runs out (b9-106; whether or not the plan as entered lasts since the key figure’s council, 2026-12-16)', () => {
  /**
   * One retired person, 70, all in Roth (no tax, no required withdrawal, no premium), spending $80,000 with no budget and no
   * loan, 100% stocks, a steady market (each year grows e^μ = 1.038018, the cut test's figure), a 12-year window with no
   * death, the rule's ages past every year and the skip off. As entered: $80,000 a year from $800,000 opens year 11 at
   * about $97,500 and draws its $80,000, so the plan lasts all 12 years. Guardrails at a typed 20% start (own 10%) reads
   * every bar at 50%, under the raise line, so it raises.
   */
  const H = 12
  const person: PersonInputs = { sex: 'male', currentAge: 70, birthYear: 1956, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }
  const plan = (portfolio: number, startingRate: 'calculated' | number): SimulationParams => ({
    initialPortfolio: portfolio,
    annualSpendingReal: 80_000,
    stockWeight: 1,
    people: [person],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0.05, stdDev: 0.16 }, bond: { mean: 0.02, stdDev: 0.06 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: portfolio }, filing: 'single' },
    spendingRule: { ...GUARDRAILS, cutBeforeAge: 90, raiseBeforeAge: 90, skipInflationAfterLoss: false, startingRate, holdFigureReal: 40_000 },
  })
  const steady = { stockZ: new Array<number>(H).fill(0), bondZ: new Array<number>(H).fill(0), longevityU: [0.5] }
  const run = (p: SimulationParams, ledgerTrack: 'full' | 'rule' = 'rule') => dist(simulate(p, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack }))

  it('a lost future: the plan as entered’s living spending, $80,000 a year, from the rule’s run-out year (9) through year 11', () => {
    // The rule raises to $88,000, $96,800 and $106,480 (the rows' own figures), so its savings open year 9 at about
    // $33,550 ((((((((800,000 − 80,000) × 1.038018 − 88,000) × 1.038018 − 96,800) × 1.038018 − 106,480 …): under the year's
    // ask, the run-out row. As entered the run lasts. Each later year's living spending as entered is the fixture's own
    // $80,000 (one person, no budget, no loan, no out-of-pocket medical held apart), for years 9, 10 and 11: three.
    const d = run(plan(800_000, 0.2))
    const rows = d.ledgerRows!
    expect([rows.at(-1)!.t, rows.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the rule runs out in year 9; as entered the plan lasts').toEqual([9, true, NEVER_DEPLETED])
    expect(d.enteredLivingFromRuleRunOut).toEqual({ fromT: 9, living: [80_000, 80_000, 80_000] })
    // The run-out year's figure is the one that row already carries as entered (the same terms, one source).
    expect(d.enteredLivingFromRuleRunOut!.living[0]).toBe(rows.at(-1)!.ruleYear!.livingEntered)
  })

  it('where the plan as entered runs out too they are still what it ASKS for, never what it paid; every other future carries no key: a rule that lasts, the full track, a many-futures run, an unread rule', () => {
    // The worked-out start: on a steady market the rule never acts, so it lasts as the plan does.
    expect('enteredLivingFromRuleRunOut' in run(plan(800_000, 'calculated'))).toBe(false)
    // $700,000: as entered the plan runs out too (year 10); the list is the fixture's own $80,000 a year, from the rule's
    // run-out year to the last (11). With no other income, what it paid ends on a part of year 10 and then nothing.
    const both = run(plan(700_000, 0.2))
    const ruleOut = both.ledgerRows!.at(-1)!.t
    expect([both.ledgerRows!.at(-1)!.ranOut, both.depletionYears[0], ruleOut < 10], '[test setup] both run out, the rule first').toEqual([true, 10, true])
    expect(both.enteredLivingFromRuleRunOut).toEqual({ fromT: ruleOut, living: new Array<number>(H - ruleOut).fill(80_000) })
    expect(both.enteredLivingPaid!.living.slice(0, 10)).toEqual(new Array<number>(10).fill(80_000))
    expect(both.enteredLivingPaid!.living[10]).toBeGreaterThan(0)
    expect(both.enteredLivingPaid!.living[10]).toBeLessThan(80_000)
    expect(both.enteredLivingPaid!.living[11]).toBe(0)
    // The lost plan on the plan-as-entered track, and over many futures with no ledger.
    expect('enteredLivingFromRuleRunOut' in run(plan(800_000, 0.2), 'full')).toBe(false)
    expect('enteredLivingFromRuleRunOut' in dist(simulate({ ...plan(800_000, 0.2), paths: 20 }, 1))).toBe(false)
    // A rule pass that cannot be read takes its rows and this with it (KTD6).
    const unread = dist(simulate({ ...plan(800_000, 0.2), _spendingRulePlant: { pathIndex: 0, fault: 'throw' } }, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' }))
    expect(['ledgerRows' in unread, 'enteredLivingFromRuleRunOut' in unread]).toEqual([false, false])
  })

  it('crosses the wire unchanged, beside the rows', async () => {
    const { runEngine, fromWire } = await import('@engine/engineProtocol')
    const p = plan(800_000, 0.2)
    const back = fromWire(structuredClone(runEngine(p, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' })))
    if (!back.ok) throw new Error(back.reason)
    expect(back.result.distribution.enteredLivingFromRuleRunOut).toEqual({ fromT: 9, living: [80_000, 80_000, 80_000] })
  })
})

// ===========================================================================
// THE YEAR AFTER A RUN-OUT, U3 (`docs/plans/features/after-run-out-build-spec.md`, KTD8, R11): what the rule's own later
// years paid on a lost future, beside the plan as entered's
// ===========================================================================

/** IRS Pub 915 Worksheet 1 (taxable benefits), line by line, at price level 1 (every year here is 2022 to 2026, at or
 *  before the trend table's anchor, so §86's base amounts are the statute's nominal figures). No tax-exempt interest
 *  (line 4), no adjustments (line 6). The oracle U2 and U10 used (`runOutTail.test.ts`). */
const worksheet1 = (benefits: number, otherIncome: number): number => {
  const th = ssProvisionalThresholds.value.single
  const line2 = benefits * 0.5
  const line7 = line2 + otherIncome
  const line8 = th.fiftyPctOver
  if (!(line8 < line7)) return 0
  const line9 = line7 - line8
  const line10 = th.eightyFivePctOver - th.fiftyPctOver
  const line11 = Math.max(0, line9 - line10)
  const line13 = Math.min(line9, line10) / 2
  const line14 = Math.min(line2, line13)
  const line16 = line14 + line11 * 0.85
  return Math.min(line16, benefits * 0.85) // line 18
}
/** The federal income tax of a single filer 65 or over on an AGI with no capital gain, at price level 1: the standard
 *  deduction and the §63(f) addition, and inside its window Schedule 1-A Part V's bonus ($6,000 less 6% of MAGI over its
 *  start), then the bracket table band by band, each read from `@engine/constants`. */
const singleFederalByHand = (agi: number, calendarYear: number): number => {
  const sb = seniorBonus.value
  const inWindow = calendarYear >= seniorBonus.effectiveFrom! && calendarYear <= seniorBonus.sunsetAfter!
  const bonus = Math.max(0, sb.perPerson65Plus - sb.phaseOutRatePerDollar * Math.max(0, agi - sb.phaseOutStart.single))
  const taxable = Math.max(0, agi - (standardDeductionSingle.value + age65AdditionSingle.value + (inWindow ? bonus : 0)))
  let tax = 0
  let bandFloor = 0
  for (const band of ordinaryBracketsSingle.value) {
    const bandTop = band.upTo === null ? taxable : Math.min(taxable, band.upTo)
    if (bandTop > bandFloor) tax += (bandTop - bandFloor) * band.rate
    if (band.upTo === null || taxable <= band.upTo) break
    bandFloor = band.upTo
  }
  return tax
}
/** One enrolled single person's Medicare bill for a bill year at or before 2026 on an income year before the anchor: 12 ×
 *  (the 2026 standard premium plus the Part B and Part D add-ons of the highest tier whose single line the income is
 *  over). */
const singleMedicareByHand = (lagged: number): number => {
  let addOns = 0
  for (const tier of irmaa.value.tiers) {
    if (tier.lowerBoundInclusive ? lagged >= tier.singleMagiThreshold : lagged > tier.singleMagiThreshold) addOns = tier.partBSurchargeMonthly + tier.partDSurchargeMonthly
  }
  return 12 * (partB2026.value.standardPremiumMonthly + addOns)
}

describe('the year after a run-out (U3, KTD8): a lost future carries what the rule’s own later years paid, beside the plan as entered’s', () => {
  /**
   * THE HOUSEHOLD. One retired person, 68 in 2022 (born 1954, so Medicare from year 0 and Social Security's full age 66),
   * filing single in no priced state, spending $70,000 a year with no budget, no loan and no held medical. Social Security
   * $18,000 a year: claimed at 66, the full age for 1954, so the benefit is the PIA, $1,500.00 a month (a whole dime: the
   * Act rounds a monthly PIA down to the dime, §215(g), so a PIA of $20,000 a year, $1,666.67 a month, would pay $1,666.60).
   * A fully taxable $32,000 pension, and Medicare's income seed $50,000 for both years before the run. All the savings in
   * Roth (its draws add no income and no tax), a market of exactly 0 (each mean and spread 0, so every return and the
   * steady growth are exactly 0 and 1), a five-year window, 2022 to 2026, with no death. Guardrails at a typed 40% start,
   * its ages past every year, the skip off.
   *
   * EACH YEAR'S TAX AND MEDICARE, by hand. Worksheet 1 on $18,000 of benefits and $32,000 of pension: line 7 $41,000, over
   * the single base amount by $16,000 (line 9); line 11 $7,000, line 14 $4,500, line 16 $4,500 + 85% of $7,000 = $10,450,
   * under line 17's $15,300, so $10,450 is taxable and the AGI is $42,450 (also the year's Medicare income: a Roth draw adds
   * none). 2022 to 2024: the single deduction and the 65+ addition leave $24,300 taxable, 10% of the first bracket plus 12%
   * of $11,900: $2,668. 2025 and 2026: the senior bonus adds the whole $6,000 (the AGI is far under its start), $18,300
   * taxable: $1,948. Medicare: every year bills under the first single line (years 0 and 1 on the $50,000 seed, later years
   * on the loop's own $42,450), so 12 × the standard premium, written M (about $2,434.80). Each year's Roth draw is its net
   * plus that tax plus M (the draw itself is untaxed).
   *
   * THE PLAN AS ENTERED: each year nets $70,000 − $32,000 − $18,000 = $20,000 and draws $22,668 + M (about $25,102.80) in
   * 2022 to 2024, $21,948 + M (about $24,382.80) in 2025 and 2026: about $124,074 in all. From $130,000 it lasts all five
   * years (about $5,926 left); from $110,000 it runs out in year 4 (year 4 opens with about $10,308.80).
   *
   * THE RULE'S PASS from $130,000 (the scale is 40% over the start year's own rate, 25,102.80 ÷ 130,000 ≈ 0.1931, so about
   * 2.0715; the level line is 80% of 40%, 32%):
   *   year 0: x = 1 ÷ the scale ≈ 0.483, under 0.8, and the rate ≈ 0.193 is under the level line: a raise, m = 1.1.
   *   year 1: nets $27,000 (the 10% raise on $70,000), draws $29,668 + M ≈ $32,102.80 from $104,897.20. The steady path
   *     stepped on the plan's own draw is the same $104,897.20, so x = 1.1 ÷ 2.0715 ≈ 0.531, and the rate ≈ 0.306 is under
   *     32%: a raise, m = 1.21.
   *   year 2: nets $34,700, draws $37,368 + M ≈ $39,802.80 from $72,794.40; the steady path is $79,794.40, x ≈ 1.21 ×
   *     1.0962 ÷ 2.0715 ≈ 0.640 (no cut, under 1.2), but the rate ≈ 0.547 is over 32%: no raise.
   *   year 3: opens with $32,991.60 against a draw of $34,700 + $1,948 + M ≈ $39,082.80: the money runs out, D = 3, with
   *     $6,091.20 unpaid (the depletion test's own figures, KTD4). The plan as entered lasts: a lost future.
   * From $110,000 the rule runs out in year 3 too (a raise in year 0; in years 1 and 2 the rate ≈ 0.378 and ≈ 0.608 is over
   * the level line; year 3 opens with about $20,691.60 against about $31,382.80) and the plan as entered in year 4: both
   * run out.
   */
  const H = 5
  const person: PersonInputs = { sex: 'female', currentAge: 68, birthYear: 1954, retirementAge: 65, earnedIncomeReal: 0, pia: 18_000, socialSecurityClaimAge: 66 }
  const ZERO_MARKET = { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true } as const
  const plan = (portfolio: number, startingRate: 'calculated' | number, moves: { readonly cutSize?: number; readonly raiseSize?: number } = {}): SimulationParams => ({
    initialPortfolio: portfolio,
    annualSpendingReal: 70_000,
    stockWeight: 1,
    people: [person],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: ZERO_MARKET,
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: false,
      startCalendarYear: 2022,
      buckets: { taxable: 0, pretax: 0, roth: portfolio },
      filing: 'single',
      healthcareEnabled: true,
      irmaaMagiSeed: [50_000, 50_000],
      income: { incomeByPerson: [{ grossFull: new Array<number>(H).fill(32_000), taxableFull: new Array<number>(H).fill(32_000) }] },
    },
    spendingRule: { ...GUARDRAILS, cutBeforeAge: 90, raiseBeforeAge: 90, skipInflationAfterLoss: false, startingRate, holdFigureReal: 42_000, ...moves },
  })
  const steady = { stockZ: new Array<number>(H).fill(0), bondZ: new Array<number>(H).fill(0), longevityU: [0.5] }
  const run = (p: SimulationParams, ledgerTrack: 'full' | 'rule' = 'rule') => dist(simulate(p, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack }))

  // The hand figures (worked in the comment above), each from the outside rule, never an engine output.
  const AGI = 32_000 + worksheet1(18_000, 32_000)
  const M = singleMedicareByHand(50_000)
  const TAX_EARLY = singleFederalByHand(AGI, 2024)
  const TAX_LATE = singleFederalByHand(AGI, 2025)
  /** The rule's run-out year: its ask is the plan's $70,000 raised twice, $84,700; it was short its draw less its
   *  opening, nothing of it covered by income (the year's net is above 0, so no surplus: KTD4). */
  const OPENING_3 = 130_000 - (20_000 + TAX_EARLY + M) - (27_000 + TAX_EARLY + M) - (34_700 + TAX_EARLY + M)
  const SHORT_3 = 34_700 + TAX_LATE + M - OPENING_3
  const PAID_3 = 70_000 + 14_700 - SHORT_3
  /** Year 4 (D + 1, a retired year): the income less the held medical and the loans is $50,000 (living − netUnclamped =
   *  $70,000 − $20,000), less the tail's tax on that income alone ($1,948, 2026) and its Medicare (billed on year 2's
   *  $42,450: M); the cap, 1.21 × $70,000 = $84,700, is far above. */
  const MEDICARE_4 = singleMedicareByHand(AGI)
  const PAID_4 = 70_000 - 20_000 - singleFederalByHand(AGI, 2026) - MEDICARE_4

  it('the hand figures: AGI $42,450, tax $2,668 then $1,948, Medicare 12 × the standard premium; the run-out year $78,608.80, the next $45,617.20', () => {
    expect(AGI).toBeCloseTo(42_450, 9)
    expect([TAX_EARLY, TAX_LATE, singleFederalByHand(AGI, 2026)].map((x) => Math.round(x * 100) / 100)).toEqual([2_668, 1_948, 1_948])
    expect(M).toBeCloseTo(12 * partB2026.value.standardPremiumMonthly, 9)
    expect(MEDICARE_4).toBe(M)
    expect(OPENING_3).toBeCloseTo(32_991.6, 6)
    expect(SHORT_3).toBeCloseTo(6_091.2, 6)
    expect(PAID_3).toBeCloseTo(78_608.8, 6)
    expect(PAID_4).toBeCloseTo(45_617.2, 6)
  })

  it('the lost future: the rule runs out in year 3 while the plan lasts; its years 3 and 4 paid $78,608.80 and $45,617.20 (tax and Medicare both charged)', () => {
    const d = run(plan(130_000, 0.4))
    const rows = d.ledgerRows!
    // D first, on both passes: the rule's track ends on its run-out row in year 3; as entered the run lasts.
    expect([rows.at(-1)!.t, rows.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the rule runs out in year 3; as entered the plan lasts').toEqual([3, true, NEVER_DEPLETED])
    // The two raises and the held third, as worked: the run-out row records the rule's ask, 1.21 × $70,000.
    expect(rows.map((r) => r.ruleYear!.livingEntered)).toEqual([70_000, 70_000, 70_000, 70_000])
    expect(rows.at(-1)!.ruleYear!.livingTaken).toBeCloseTo(84_700, 6)
    expect(d.enteredLivingFromRuleRunOut).toEqual({ fromT: 3, living: [70_000, 70_000] })
    const paid = d.ruleLivingFromRunOut
    expect(paid?.fromT).toBe(3)
    expect(paid!.living).toHaveLength(2)
    // The run-out year's living paid (KTD4): the ask less what the year could not pay. The solve's ~1e-6 residual rides
    // each year's draw, so the figures are read to the tenth of a cent.
    expect(paid!.living[0]).toBeCloseTo(PAID_3, 3)
    expect(paid!.living[0]).toBeLessThan(84_700)
    // The year after: the income left once its tax and Medicare are paid. Each is charged: the figure sits under the
    // $50,000 the income leaves with neither, and under it less either one alone.
    expect(paid!.living[1]).toBeCloseTo(PAID_4, 3)
    expect(singleFederalByHand(AGI, 2026)).toBeGreaterThan(0)
    expect(MEDICARE_4).toBeGreaterThan(0)
    expect(paid!.living[1]).toBeLessThan(50_000 - MEDICARE_4 - 1)
    expect(paid!.living[1]).toBeLessThan(50_000 - singleFederalByHand(AGI, 2026) - 1)
  })

  it('the cap (A2): where a later year’s income would pay more than the rule’s last ask, the year reads that ask, 1.21 × $70,000', () => {
    // The same household with its pension raised to $120,000 from year 4, after the run-out: years 0 to 3 are unchanged
    // (the run-out year settles nothing, so no year reads year 4's terms before it), so D is still 3. Year 4 by hand:
    // Worksheet 1 on $18,000 of benefits and $120,000 of pension reaches line 17, 85% of the benefit, $15,300; AGI $135,300;
    // its tax from the single oracle, and Medicare billed on year 2's $42,450 (M). What is left is over the cap, so the
    // year reads the cap, the rule's last ask: 1.21 × $70,000 = $84,700 (never the plan's $70,000).
    const base = plan(130_000, 0.4)
    const pension = [32_000, 32_000, 32_000, 32_000, 120_000]
    const p: SimulationParams = { ...base, overlay: { ...base.overlay!, income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] } } }
    const agi4 = 120_000 + worksheet1(18_000, 120_000)
    expect(agi4).toBeCloseTo(135_300, 9)
    const left4 = 18_000 + 120_000 - singleFederalByHand(agi4, 2026) - M
    expect(left4).toBeGreaterThan(84_700 + 1_000)
    const d = run(p)
    expect([d.ledgerRows!.at(-1)!.t, d.depletionYears[0]], '[test setup] the rule still runs out in year 3; as entered the plan lasts').toEqual([3, NEVER_DEPLETED])
    expect(d.ruleLivingFromRunOut!.living[0]).toBeCloseTo(PAID_3, 3)
    expect(d.ruleLivingFromRunOut!.living[1]).toBeCloseTo(84_700, 6)
  })

  it('absent on every other future, each beside a sibling where it is present: a rule that lasts, the full track, many futures, an unread rule', () => {
    const lost = plan(130_000, 0.4)
    // The sibling every arm below is read against: the lost future carries both keys.
    const present = run(lost)
    expect(['enteredLivingFromRuleRunOut' in present, 'ruleLivingFromRunOut' in present]).toEqual([true, true])
    // A rule that lasts: the worked-out start on a market of 0 reads x = 1 every year, so it never moves and lasts as the
    // plan does (its sibling: the same household at the typed 40% start, above).
    const lasts = run(plan(130_000, 'calculated'))
    expect([lasts.ledgerRows!.at(-1)!.ranOut, lasts.depletionYears[0]], '[test setup] both last').toEqual([false, NEVER_DEPLETED])
    expect('ruleLivingFromRunOut' in lasts).toBe(false)
    // The plan as entered lasts in each of these, so what it paid is what it asked for, and no list of it rides.
    expect(['enteredLivingPaid' in present, 'enteredLivingPaid' in lasts]).toEqual([false, false])
    // The lost plan on the plan-as-entered track, and over many futures with no ledger (on a market of 0 every future is
    // the named one's, so each of the 20 is lost).
    expect('ruleLivingFromRunOut' in run(lost, 'full')).toBe(false)
    const many = dist(simulate({ ...lost, paths: 20 }, 1))
    expect((many.rule as SpendingRuleRead).depletionYears.every((y) => y === 3), '[test setup] every one of the 20 futures loses its rule in year 3').toBe(true)
    expect('ruleLivingFromRunOut' in many).toBe(false)
    // A rule pass that cannot be read takes its rows and this with it (KTD6).
    const unread = dist(simulate({ ...lost, _spendingRulePlant: { pathIndex: 0, fault: 'throw' } }, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' }))
    expect(unread.rule !== undefined && 'unread' in unread.rule).toBe(true)
    expect(['ledgerRows' in unread, 'enteredLivingFromRuleRunOut' in unread, 'ruleLivingFromRunOut' in unread]).toEqual([false, false, false])
  })

  /**
   * BOTH RUN OUT (the key figure's council, 2026-12-16): what the plan as entered PAID, from the rule's start year (0) to
   * the last. Each shape by hand from the figures above: as entered a year draws $25,102.80 in 2022 to 2024 and $24,382.80
   * in 2025 and 2026 (net $20,000 plus the year's tax and Medicare), so from $95,000 or $80,000 it runs out in year 3, with
   * its opening less than that year's draw; the year paid $70,000 less what it was short. Year 4 is the retired year after
   * it, $45,617.20 (PAID_4, the rule's own hand figure: the same income, tax and Medicare, whoever spent the savings).
   */
  const DRAW_EARLY = 20_000 + TAX_EARLY + M
  const DRAW_LATE = 20_000 + TAX_LATE + M
  const paidIn3 = (portfolio: number): number => 70_000 - (DRAW_LATE - (portfolio - 3 * DRAW_EARLY))
  const expectYears = (got: { readonly fromT: number; readonly living: readonly number[] } | undefined, fromT: number, living: readonly number[], what: string) => {
    expect([got?.fromT, got?.living.length], what).toEqual([fromT, living.length])
    living.forEach((v, i) => expect(got!.living[i], `${what}, year ${fromT + i}`).toBeCloseTo(v, 3))
  }

  it('the plan as entered runs out LATER than the rule: $80,000, a typed 50% start; the rule in year 2, the plan in year 3', () => {
    // As entered: opens year 3 on 80,000 − 3 × 25,102.80 = 4,691.60, short 24,382.80 − 4,691.60 = 19,691.20: pays 50,308.80.
    expect(paidIn3(80_000)).toBeCloseTo(50_308.8, 6)
    // The rule: the scale is 50% over the start year's 31.4%, so year 0 reads 0.63, under 0.8, at a share under the 40% level:
    // a raise to 1.1. Year 1 nets $27,000, draws 32,102.80 from 54,897.20 (58%: no raise); year 2 opens on 22,794.40, short
    // 9,308.40 of the same draw: its ask, $77,000, pays 67,691.60. Years 3 and 4: $45,617.20 each, under the $77,000 cap.
    const d = run(plan(80_000, 0.5))
    expect([d.ledgerRows!.at(-1)!.t, d.ledgerRows!.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the years').toEqual([2, true, 3])
    expectYears(d.enteredLivingPaid, 0, [70_000, 70_000, 70_000, 50_308.8, PAID_4], 'as entered, paid')
    expectYears(d.ruleLivingFromRunOut, 2, [67_691.6, PAID_4, PAID_4], 'the rule')
    expectYears(d.enteredLivingFromRuleRunOut, 2, [70_000, 70_000, 70_000], 'as entered, asked for')
  })

  it('the cap, each side at its own ask: other income in year 4 that would pay more leaves the plan as entered at $70,000 and the rule at its last ask, $77,000', () => {
    // The household just above with its pension raised to $120,000 in year 4, after both run-outs, so years 0 to 3 stand.
    // Year 4 by hand, as in the cap's own test above: AGI $135,300, and what is left after tax and Medicare is over both asks.
    const base = plan(80_000, 0.5)
    const pension = [32_000, 32_000, 32_000, 32_000, 120_000]
    const left4 = 18_000 + 120_000 - singleFederalByHand(120_000 + worksheet1(18_000, 120_000), 2026) - M
    expect(left4, '[test setup] over the rule’s ask too').toBeGreaterThan(77_000 + 1_000)
    const d = run({ ...base, overlay: { ...base.overlay!, income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] } } })
    expect([d.ledgerRows!.at(-1)!.t, d.ledgerRows!.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the years').toEqual([2, true, 3])
    expectYears(d.enteredLivingPaid, 0, [70_000, 70_000, 70_000, 50_308.8, 70_000], 'as entered, paid')
    expectYears(d.ruleLivingFromRunOut, 2, [67_691.6, PAID_4, 77_000], 'the rule')
  })

  it('in the SAME year: $80,000, cuts of 2% from a typed 5% start; both in year 3', () => {
    // x reads far over 1.2 in years 0 to 2, so three cuts of 2%: $68,600, $67,228 and $65,883.44. The rule draws 25,102.80,
    // 23,702.80 and 22,330.80, opens year 3 on 8,863.60 and needs 15,883.44 + 4,382.80 = 20,266.24: short 11,402.64, pays
    // 54,480.80. Year 4: $45,617.20.
    const d = run(plan(80_000, 0.05, { cutSize: 0.02 }))
    expect([d.ledgerRows!.at(-1)!.t, d.ledgerRows!.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the years').toEqual([3, true, 3])
    expectYears(d.enteredLivingPaid, 0, [70_000, 70_000, 70_000, 50_308.8, PAID_4], 'as entered, paid')
    expectYears(d.ruleLivingFromRunOut, 3, [54_480.8, PAID_4], 'the rule')
  })

  it('EARLIER than the rule: $95,000, the same cuts; the plan in year 3, the rule in year 4, its last', () => {
    // As entered: opens year 3 on 19,691.60, short 4,691.20: pays 65,308.80. The rule: after year 3 (20,266.24 of its 23,863.60)
    // it opens year 4 on 3,597.36, short 16,668.88 of the same draw: its $65,883.44 pays 49,214.56.
    expect(paidIn3(95_000)).toBeCloseTo(65_308.8, 6)
    const d = run(plan(95_000, 0.05, { cutSize: 0.02 }))
    expect([d.ledgerRows!.at(-1)!.t, d.ledgerRows!.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the years').toEqual([4, true, 3])
    expectYears(d.enteredLivingPaid, 0, [70_000, 70_000, 70_000, 65_308.8, PAID_4], 'as entered, paid')
    expectYears(d.ruleLivingFromRunOut, 4, [49_214.56], 'the rule')
    expectYears(d.enteredLivingFromRuleRunOut, 4, [70_000], 'as entered, asked for')
  })

  it('the rule LASTS and the plan as entered runs out: what it paid rides alone', () => {
    // $95,000 with 10% cuts: the rule draws 25,102.80, 18,102.80, 11,802.80 and 5,412.80 twice, so it lasts.
    const d = run(plan(95_000, 0.05))
    expect([d.ledgerRows!.at(-1)!.ranOut, d.depletionYears[0]], '[test setup] the years').toEqual([false, 3])
    expectYears(d.enteredLivingPaid, 0, [70_000, 70_000, 70_000, 65_308.8, PAID_4], 'as entered, paid')
    expect(['enteredLivingFromRuleRunOut' in d, 'ruleLivingFromRunOut' in d]).toEqual([false, false])
  })

  it('a rule whose moves are 0% is the plan as entered: its own later years equal what the plan as entered paid, by the other path', () => {
    const d = run(plan(80_000, 0.5, { cutSize: 0, raiseSize: 0 }))
    expect([d.ledgerRows!.at(-1)!.t, d.depletionYears[0]], '[test setup] both in year 3').toEqual([3, 3])
    expect(d.ruleLivingFromRunOut!.living.every((v) => v > 0), '[test setup] other income pays something').toBe(true)
    expectYears(d.ruleLivingFromRunOut, 3, d.enteredLivingPaid!.living.slice(3), 'the rule beside the plan as entered')
  })

  it('the list starts in the rule’s start year, after the working years; a run-out before that year writes none of the three', () => {
    // The person stops work two years in (age 70): years 0 and 1 are working years with no rule terms, the start year is 2.
    const working = (portfolio: number): SimulationParams => {
      const base = plan(portfolio, 0.05, { cutSize: 0.02 })
      return { ...base, people: [{ ...person, retirementAge: 70 }] }
    }
    const d = run(working(60_000))
    const ranOut = d.depletionYears[0]!
    expect([ranOut >= 2, 'unread' in d.rule!], `[test setup] as entered out in year ${ranOut}, a year the rule reads`).toEqual([true, false])
    expect([d.enteredLivingPaid?.fromT, d.enteredLivingPaid?.living.length]).toEqual([2, 3])
    const early = run(working(10_000))
    expect([early.depletionYears[0]! < 2 && early.depletionYears[0] !== NEVER_DEPLETED, 'unread' in early.rule!], '[test setup] out of money while working').toEqual([true, false])
    expect(['enteredLivingPaid' in early, 'enteredLivingFromRuleRunOut' in early, 'ruleLivingFromRunOut' in early]).toEqual([false, false, false])
  })

  it('observe-only: every other field of the lane is the same run’s on the plan-as-entered track, and neither that track nor many futures carry the list', () => {
    const p = plan(80_000, 0.5)
    const d = run(p)
    const full = run(p, 'full')
    expect('enteredLivingPaid' in d, '[test setup] the lane carries it').toBe(true)
    // The plan-as-entered track runs out, so it carries its own table's later years; the rule's track never does.
    expect(['ledgerAfterRunOut' in full, 'ledgerAfterRunOut' in d]).toEqual([true, false])
    const entered = ({ ledgerRows: _l, ledgerAfterRunOut: _a, enteredLivingFromRuleRunOut: _e, ruleLivingFromRunOut: _r, enteredLivingPaid: _p, ...rest }: Distribution) => rest
    expect(entered(d)).toStrictEqual(entered(full))
    expect('enteredLivingPaid' in full).toBe(false)
    expect('enteredLivingPaid' in dist(simulate({ ...p, paths: 20 }, 1))).toBe(false)
  })

  it('what the plan as entered paid crosses the wire unchanged', async () => {
    const { runEngine, fromWire } = await import('@engine/engineProtocol')
    const p = plan(80_000, 0.5)
    const options = { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' } as const
    const back = fromWire(structuredClone(runEngine(p, 1, options)))
    if (!back.ok) throw new Error(back.reason)
    expect(back.result.distribution.enteredLivingPaid).toStrictEqual(dist(simulate(p, 1, options)).enteredLivingPaid)
  })

  it('crosses the wire unchanged, beside its twin (two figures, each above 0 and apart)', async () => {
    const { runEngine, fromWire } = await import('@engine/engineProtocol')
    const p = plan(130_000, 0.4)
    const options = { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' } as const
    const back = fromWire(structuredClone(runEngine(p, 1, options)))
    if (!back.ok) throw new Error(back.reason)
    const direct = dist(simulate(p, 1, options)).ruleLivingFromRunOut!
    expect(direct.living[0]).toBeGreaterThan(0)
    expect(direct.living[1]).toBeGreaterThan(0)
    expect(direct.living[0]).not.toBe(direct.living[1])
    expect(back.result.distribution.ruleLivingFromRunOut).toStrictEqual(direct)
    expect(back.result.distribution.enteredLivingFromRuleRunOut).toEqual({ fromT: 3, living: [70_000, 70_000] })
  })
})

// ===========================================================================
// THE PASS COUNT (KTD10): one pass for the plan, one for the essentials, one for the rule
// ===========================================================================
describe('a date candidate’s passes: 1 with no budget and no rule, 2 with one of them, 3 with both', () => {
  it('all four combinations', () => {
    const plain = seed('retired', 10)
    const budgeted = seed('budget', 10)
    expect(plain.budget, '[test setup] retired carries no budget').toBeUndefined()
    expect(budgeted.budget, '[test setup] budget carries one').toBeDefined()
    expect(candidatePasses(plain)).toBe(1)
    expect(candidatePasses(budgeted)).toBe(2)
    expect(candidatePasses(withRule(plain, GUARDRAILS))).toBe(2)
    expect(candidatePasses(withRule(budgeted, GUARDRAILS))).toBe(3)
  })

  it('the compute profile reads it: a rule alone is 2 (the old budget-only reading said 1), a rule beside a budget 3', async () => {
    // An all-retired household: the profile runs its one baseline candidate, the sweep refuses at once (the offset axis
    // is undefined), and the profile still reports the passes its params run (a sweep's worth of time saved).
    for (const [key, want] of [['retired', 2], ['budget', 3]] as const) {
      const profile = await profileDateSearch({ params: withRule(seed(key, 200), GUARDRAILS) }, DATE_SEED, 'provisional', () => performance.now())
      expect(profile.outcomeKind, `${key}: the sweep refuses an all-retired household`).toBe('input-failure')
      expect(profile.passesPerCandidate, key).toBe(want)
    }
  }, 120_000)
})

// ===========================================================================
// THE SPEND SOLVE STRIPS INSIDE ITSELF (KTD10): the identity recorder calls it directly, so no caller can do it for it
// ===========================================================================
describe('the spend solve runs the plan as entered, whatever its caller hands it', () => {
  it('a rule with a hold figure above the solve’s lowest probe: no probe carries the rule, and the answer is the one without it', async () => {
    // `retired` at $10,000 a month reads trim (spendSolveSeedGate.test.ts' TRIM arm), so the solve probes down the trim
    // ladder; its lowest point is 0.25 × $10,000 = $2,500 a month, floored to the $50 grid (still $2,500), $30,000 a year.
    // A hold figure of 90% of $120,000, $108,000, sits above that probe's whole spending (R28: never refused).
    const draft = { ...DEV_SEEDS.retired, annualSpendingReal: 10_000 * 12, spendEntryPeriod: 'month' as const }
    const params = { ...buildSpineParams(draft)!, paths: 300 }
    const lowest = Math.floor((10_000 * Math.min(...SPEND_SOLVE_PRESCAN.trim)) / SPEND_SOLVE_STEP) * SPEND_SOLVE_STEP * 12
    const rule: SpendingRule = { ...GUARDRAILS, holdFigureReal: 0.9 * params.annualSpendingReal }
    expect(rule.holdFigureReal!).toBeGreaterThan(lowest)
    const plain = await solveSpend(params, draft.seed!)
    spy.mockClear()
    const ruled = await solveSpend({ ...params, spendingRule: rule }, draft.seed!)
    expect(plain.kind, '[test setup] the solve sizes a trim').toBe('sized')
    expect(ruled).toEqual(plain)
    // Every probe the ruled solve made (its lowest one among them) ran the plan as entered.
    expect(spy.mock.calls.length).toBeGreaterThan(SPEND_SOLVE_PRESCAN.trim.length)
    const probed = spy.mock.calls.map(([p]) => p.annualSpendingReal)
    expect(probed).toContain(lowest)
    for (const [p] of spy.mock.calls) expect('spendingRule' in p).toBe(false)
  })
})

// ===========================================================================
// THE DATE ROUTE (R10, R12; KTD6, KTD7, KTD10)
// ===========================================================================

/** The date suite's different-age working couple (55 and 58, retiring at 60 and 63), on a 20-year window so a sweep is
 *  cheap: a million in pre-tax, contributions while working, the healthcare streams every candidate gates. */
const A55: PersonInputs = { sex: 'male', currentAge: 55, birthYear: 1971, retirementAge: 60, earnedIncomeReal: 90_000, pia: 0, socialSecurityClaimAge: 70 }
const B58: PersonInputs = { sex: 'female', currentAge: 58, birthYear: 1968, retirementAge: 63, earnedIncomeReal: 70_000, pia: 0, socialSecurityClaimAge: 70 }
const DATE_OVERLAY: OverlayParams = {
  taxEnabled: true,
  rmdEnabled: false,
  startCalendarYear: 2026,
  buckets: { taxable: 0, pretax: 1_000_000, roth: 0 },
  filing: 'mfj',
  healthcareEnabled: true,
  enrolledPremium: Array.from({ length: 12 }, (_, t) => 10_000 + 100 * t),
  slcsp: Array.from({ length: 12 }, (_, t) => 9_000 + 100 * t),
  oopMedical: Array.from({ length: 12 }, (_, t) => 500 + 10 * t),
  accumulation: {
    contributionsByPerson: [{ pretax: Array.from({ length: 12 }, () => 20_000) }, { pretax: Array.from({ length: 12 }, () => 15_000) }],
  },
}
const dateInput = (spending: number, rule?: SpendingRule, people: readonly PersonInputs[] = [A55, B58]): DateSearchInput => ({
  params: {
    initialPortfolio: 1_000_000,
    annualSpendingReal: spending,
    stockWeight: 0.6,
    people,
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'pre-tax-first',
    market: validationMarket.value,
    paths: 2_000,
    maxHorizonYears: 20,
    longevityMode: 'fixed-horizon',
    overlay: DATE_OVERLAY,
    ...(rule !== undefined ? { spendingRule: rule } : {}),
  },
  workingYearIrmaaMagiByPerson: [90_000, 70_000],
})
const DATE_SEED = 20261211
/** The spending at which the rule's cuts rescue exactly one more stop (found by sweeping $50,000, $60,000 and $70,000:
 *  at $60,000 the rule's date is three years earlier, at $70,000 two). */
const DATE_SPENDING = 50_000
const DATE_RULE: SpendingRule = { ...GUARDRAILS, holdFigureReal: 0.6 * DATE_SPENDING }
const read = (d: Distribution) => {
  if (d.rule === undefined || 'unread' in d.rule) throw new Error('[test] the run carries no read rule reading')
  return d.rule
}

describe('the date route with a rule: the entered date is untouched, and the band re-run runs the plan as entered', () => {
  let plain: Extract<DateSearchOutcome, { kind: 'dates' }>
  let ruled: Extract<DateSearchOutcome, { kind: 'dates' }>
  let calls: Parameters<typeof simulate>[]
  beforeAll(async () => {
    const a = await runDateSearch(dateInput(DATE_SPENDING), DATE_SEED, { tier: 'provisional' })
    spy.mockClear()
    const b = await runDateSearch(dateInput(DATE_SPENDING, DATE_RULE), DATE_SEED, { tier: 'provisional' })
    calls = spy.mock.calls.map((c) => [...c] as Parameters<typeof simulate>)
    if (a.kind !== 'dates' || b.kind !== 'dates') throw new Error(`[test setup] the sweep did not resolve: ${a.kind}, ${b.kind}`)
    plain = a
    ruled = b
  }, 300_000)

  it('every entered field (both tracks, every candidate’s reading, the band) is the run without the rule, and only `rule` is added', () => {
    const { rule, ...rest } = ruled
    expect(rest).toStrictEqual(plain)
    expect('rule' in plain).toBe(false)
    // The witness: the rule's own curve moved somewhere on this fixture.
    expect(rule?.kind).toBe('read')
    if (rule?.kind !== 'read') return
    expect(rule.track.curve.some((c, y) => c.survivalFraction !== plain.lifestyle.curve[y]!.survivalFraction)).toBe(true)
  })

  it('the band re-run carries no rule while every sweep candidate does', () => {
    expect(ruled.band, '[test setup] a date is crowned, so the band re-run happened').toBeDefined()
    const band = calls.filter(([, , o]) => o?.bandFan === true)
    const sweep = calls.filter(([, , o]) => o?.bandFan !== true)
    expect(band).toHaveLength(1)
    expect(sweep).toHaveLength(11)
    expect('spendingRule' in band[0]![0]).toBe(false)
    for (const [p] of sweep) expect(p.spendingRule).toEqual(DATE_RULE)
  })

  it('the rule’s date is the stop whose rule curve clears the bar (here one year before the entered date), with that candidate’s own facts', () => {
    const paths = DATE_SEARCH_PATHS.provisional
    // The bar (§3c): a stop clears when p − 1.645 × √(p(1 − p) ÷ 2,000), quantized, reaches 0.85. As entered, year 0
    // reads p = 0.850 (its haircut 1.645 × √(0.85 × 0.15 ÷ 2,000) = 0.013 leaves 0.837, under the bar) and every later
    // stop clears: the entered date is year 1. Under the rule year 0 reads 0.990 (a haircut of 0.004 leaves 0.986): the
    // rule's cuts rescue that stop, so the rule's date is year 0.
    const haircut = (p: number) => p - 1.645 * Math.sqrt((p * (1 - p)) / paths)
    expect(plain.lifestyle.kind === 'confirmed-date' && plain.lifestyle.offsetYears).toBe(1)
    const rule = ruled.rule
    if (rule?.kind !== 'read') throw new Error('[test] the rule date is not read')
    expect(rule.style).toBe('guardrails')
    expect(rule.track.kind === 'confirmed-date' && rule.track.offsetYears).toBe(0)
    expect(haircut(plain.lifestyle.curve[0]!.survivalFraction)).toBeLessThan(0.85)
    expect(haircut(rule.track.curve[0]!.survivalFraction)).toBeGreaterThan(0.86)
    // The date is the rule's own curve through the same rule: decided again from that curve, it is the same outcome.
    expect(rule.track).toEqual(decideTrack(rule.track.curve, paths))
    expect(rule.facts).toHaveLength(rule.track.curve.length)
    // Three candidates run again on their own (the rule's date, the entered date and a middle stop): each one's rule
    // survival is its curve entry, and its facts are reduced from its own reading and its own entered run-outs, never
    // the base run's or a neighbour's.
    for (const y of [0, 1, 7]) {
      const d = dist(simulate(buildCandidateParams(dateInput(DATE_SPENDING, DATE_RULE), y, paths), DATE_SEED))
      const r = read(d)
      expect(rule.track.curve[y]!.survivalFraction, `Y=${y}`).toBe(r.survivalFraction)
      expect(rule.facts[y], `Y=${y}`).toEqual(reduceRuleFacts(r, [A55.currentAge, B58.currentAge], d.depletionYears))
    }
    // The facts differ from candidate to candidate, so "its own" is not vacuous.
    expect(new Set(rule.facts.map((f) => JSON.stringify(f))).size).toBeGreaterThan(1)
  }, 300_000)

  it('an unread candidate voids only the rule’s date (KTD6): faults planted in candidates Y=3 and Y=6 leave every entered field standing, and the reason names the first', async () => {
    const real = spy.getMockImplementation()!
    let call = 0
    // The sweep runs candidates Y = 0 to 10 in order, so its fourth call is Y = 3's and its seventh Y = 6's. Two faults,
    // so a reason overwritten by the later candidate (`=` where the sweep keeps the first, `??=`) is told apart.
    spy.mockImplementation((p, s, o) => {
      const at = call++
      return real(at === 3 || at === 6 ? { ...p, _spendingRulePlant: { pathIndex: 0, fault: 'throw' } } : p, s, o)
    })
    let voided: DateSearchOutcome
    try {
      voided = await runDateSearch(dateInput(DATE_SPENDING, DATE_RULE), DATE_SEED, { tier: 'provisional' })
    } finally {
      spy.mockImplementation(real)
    }
    if (voided.kind !== 'dates') throw new Error('[test setup] the sweep did not resolve')
    const { rule, ...rest } = voided
    expect(rest).toStrictEqual(plain)
    expect(rule?.kind).toBe('unread')
    if (rule?.kind !== 'unread') return
    expect(rule.style).toBe('guardrails')
    expect(rule.reason).toMatch(/^candidate Y=3: /)
  }, 300_000)
})

describe('a date candidate’s facts are reduced with the younger person’s age and the candidate’s own ENTERED run-outs (KTD7, R13, R14)', () => {
  // The shared fixture above cannot tell those two arguments apart: no drift age falls inside its 20-year window for
  // either person, and no future runs out under the rule that lasts as entered. This one can. The first person is 62
  // (retiring at 65), the second 55 (retiring at 60), on the same 20-year window with no deaths (a fixed horizon), and a
  // rule that only raises, by half, whenever the rate runs 1% under its rails (no cut, no skip), so some futures the plan
  // as entered carries through run out under the rule.
  //  - Fact 1's age is the younger person's (the after-run-out review), the second's 55: age 80 falls in year 25, past the
  //    window, so there is no drift. Read with the first person's 62, 80 falls in year 18, inside it, and with no deaths
  //    every one of the 2,000 futures has someone living then: a drift at age 80, year 18.
  //  - R14's lost futures: a future lost to the rule runs out under it and lasts as entered, so they are counted by
  //    pairing the rule's run-out years with the ENTERED pass's; paired with the rule's own run-out years there are none.
  const A62: PersonInputs = { ...A55, currentAge: 62, birthYear: 1964, retirementAge: 65 }
  const B55: PersonInputs = { ...B58, currentAge: 55, birthYear: 1971, retirementAge: 60 }
  const RAISE: SpendingRule = { ...GUARDRAILS, raiseSize: 0.5, raiseTriggerShare: 0.01, cutSize: 0, skipInflationAfterLoss: false, holdFigureReal: 30_000 }
  const input = dateInput(DATE_SPENDING, RAISE, [A62, B55])

  it('candidates Y=0, 1 and 4, each run again on its own: the facts the sweep kept are its own, and neither swap reproduces them', async () => {
    const paths = DATE_SEARCH_PATHS.provisional
    const out = await runDateSearch(input, DATE_SEED, { tier: 'provisional' })
    if (out.kind !== 'dates' || out.rule?.kind !== 'read') throw new Error('[test setup] the sweep resolves with a read rule date')
    // The fixture's shape (no figure here is the test's point): the raises cost a stop, the rule's date after the entered.
    expect(out.lifestyle.kind === 'confirmed-date' && out.lifestyle.offsetYears).toBe(1)
    expect(out.rule.track.kind === 'confirmed-date' && out.rule.track.offsetYears).toBe(2)
    const blocks: string[] = []
    for (const y of [0, 1, 4]) {
      const d = dist(simulate(buildCandidateParams(input, y, paths), DATE_SEED))
      const r = read(d)
      const own = reduceRuleFacts(r, [A62.currentAge, B55.currentAge], d.depletionYears)
      expect(out.rule.facts[y], `Y=${y}`).toEqual(own)
      // The year after a run-out (U4, KTD7): fact 3's block is in the facts compared whole above, the candidate's own
      // reading's; present (insight 029), since this candidate's run-outs have years after them.
      expect(own.afterRunOut, `Y=${y}: a year after a run-out`).toBeDefined()
      expect(out.rule.facts[y]!.afterRunOut, `Y=${y}`).toEqual(own.afterRunOut)
      blocks.push(JSON.stringify(own.afterRunOut))
      expect(own.drift, `Y=${y}`).toBeUndefined()
      // The lost futures, paired by hand: run out under the rule, never as entered.
      let lost = 0
      for (let i = 0; i < r.depletionYears.length; i++) if (r.depletionYears[i] !== NEVER_DEPLETED && d.depletionYears[i] === NEVER_DEPLETED) lost++
      expect(lost, `Y=${y}`).toBeGreaterThan(0)
      expect(own.lostFutures, `Y=${y}`).toBe(lost)
      // Each wrong argument reads other facts: the first person's age alone (a drift), and the rule's own run-outs (no lost
      // futures).
      const firstAge = reduceRuleFacts(r, [A62.currentAge], d.depletionYears)
      const ownRunOuts = reduceRuleFacts(r, [A62.currentAge, B55.currentAge], r.depletionYears)
      expect([firstAge.drift?.age, firstAge.drift?.year, firstAge.drift?.living], `Y=${y}`).toEqual([80, 18, paths])
      expect(ownRunOuts.lostFutures, `Y=${y}`).toBe(0)
      expect(out.rule.facts[y], `Y=${y}`).not.toEqual(firstAge)
      expect(out.rule.facts[y], `Y=${y}`).not.toEqual(ownRunOuts)
    }
    // Each candidate's block is its own: they differ from candidate to candidate.
    expect(new Set(blocks).size).toBeGreaterThan(1)
  }, 300_000)
})
