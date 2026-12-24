/**
 * Cash earns a cash return (`SimulationParams.cash`, `simulate.withCash`): one share of all the savings, one return after
 * inflation, no draw of its own.
 *
 * ORACLES (DND 012): years worked by hand in three parts (stocks, bonds and cash each grown on its own, then added), in
 * each comment, never the engine's blended return; and the identities (a share of 0 is the same bytes as none).
 */
import { describe, expect, it } from 'vitest'
import { simulate, steadyGrowthFactor, validateParams, withCash, type SimOutput } from '@engine/simulate'
import { steadyGrowthAt } from '@engine/spendingRule'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { CashShare, Distribution, OverlayParams, SimulationParams } from '@shared/model'

const dist = (o: SimOutput): Distribution => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}
const seed = (key: keyof typeof DEV_SEEDS, paths: number): SimulationParams => ({ ...buildSpineParams(DEV_SEEDS[key])!, paths })
const noCash = (p: SimulationParams): SimulationParams => {
  const { cash: _c, ...rest } = p
  return rest
}
/** Stocks up 10%, bonds down 4%, prices up 3%; the bonds' swing is the test's. */
const market = (bondSwing = 0) =>
  ({ stock: { mean: 0.1, stdDev: 0 }, bond: { mean: -0.04, stdDev: bondSwing }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true }) as const
/** $1,000 and nothing spent, on that market, one person, every future the full length. */
const thousand = (years: number, stockWeight: number, cash: CashShare | undefined, over: Partial<SimulationParams> = {}): SimulationParams => {
  const { overlay: _o, budget: _b, cash: _c, ...bare } = seed('retired', 40)
  return {
    ...bare, initialPortfolio: 1_000, annualSpendingReal: 0, stockWeight, maxHorizonYears: years, longevityMode: 'fixed-horizon', market: market(),
    people: [{ sex: 'female', currentAge: 70, birthYear: 1956, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }],
    ...(cash !== undefined ? { cash } : {}), ...over,
  }
}
const everyFuture = (p: SimulationParams, total: number): void => {
  for (const v of dist(simulate(p, 3)).terminalValuesReal) expect(v).toBeCloseTo(total, 6)
}
const at1 = (weight: number, weightByYear?: readonly number[]): CashShare => ({ realReturn: 0.01, weight, ...(weightByYear !== undefined ? { weightByYear } : {}) })

describe('a year worked by hand, in three parts', () => {
  it('half in stocks, 30% in bonds, 20% in cash', () => {
    // 500 × 1.10 = 550; 300 × 0.96 = 288; 200 × 1.01 = 202: 1,040.
    everyFuture(thousand(1, 0.5, at1(0.2)), 1_040)
  })

  it('all cash: every future ends the same however the bonds swing, and the same plan in bonds does not', () => {
    // 1,000 × 1.01 × 1.01 × 1.01 = 1,030.301.
    everyFuture(thousand(3, 0, at1(1), { market: market(0.06) }), 1_030.301)
    const bonds = dist(simulate(thousand(3, 0, undefined, { market: market(0.06) }), 3)).terminalValuesReal
    expect(new Set(bonds).size).toBeGreaterThan(30)
  })

  it('no stocks, and all stocks', () => {
    // 250 × 0.96 = 240; 750 × 1.01 = 757.5: 997.5.
    everyFuture(thousand(1, 0, at1(0.75)), 997.5)
    // Nothing but stocks: 1,000 × 1.10. A cash share of 0 rides beside it and has nothing to change.
    everyFuture(thousand(1, 1, at1(0)), 1_100)
  })

  it('a mix that shifts into cash, each year on its own three shares, all stocks first', () => {
    // Year 1, all stocks: 1,000 × 1.10 = 1,100.
    // Year 2, 30/40/30:   330 × 1.10 = 363; 440 × 0.96 = 422.4; 330 × 1.01 = 333.3: 1,118.7.
    // Year 3, all cash:   1,118.7 × 1.01 = 1,129.887.
    everyFuture(thousand(3, 1, at1(0, [0, 0.3, 1]), { stockWeightByYear: [1, 0.3, 0] }), 1_129.887)
  })

  it('a market drop takes stocks alone: the cash keeps its dollars and earns its return', () => {
    // 20% off 500 of stocks leaves 400, beside 300 and 200: 900, held 50/30/20 for the year. Stocks earn 0 in dollars, so
    // 450 / 1.03 = 436.893204; 270 × 0.96 = 259.2; 180 × 1.01 = 181.8: 877.893204.
    everyFuture(thousand(1, 0.5, at1(0.2), { stockShocks: [{ year: 0, drop: 0.2 }] }), 877.893204)
  })

  it('the steady market grows by the same three parts, one factor for life or one a year', () => {
    const m = market()
    // 0.5 × 1.10 + 0.3 × 0.96 + 0.2 × 1.01 = 1.04.
    expect(steadyGrowthFactor({ market: m, stockWeight: 0.5, cash: at1(0.2) })).toBeCloseTo(1.04, 12)
    // Then 0.3 × 1.10 + 0.4 × 0.96 + 0.3 × 1.01 = 1.017, then all cash.
    const growth = steadyGrowthFactor({ market: m, stockWeight: 0.5, stockWeightByYear: [0.5, 0.3, 0], cash: at1(0.2, [0.2, 0.3, 1]) })
    ;[1.04, 1.017, 1.01].forEach((g, t) => expect(steadyGrowthAt(growth, t)).toBeCloseTo(g, 12))
  })
})

describe('no cash is the same bytes', () => {
  for (const key of ['retired', 'budgetguardrails', 'inherited', 'health'] as const) {
    it(`\`${key}\`: a share of 0 is the run with none, every field, and its own share moves it (the witness)`, () => {
      const p = seed(key, 60)
      const bare = noCash(p)
      const zero = { ...bare, cash: { realReturn: 0.0068, weight: 0 } }
      expect(dist(simulate(zero, 11, { bandFan: true }))).toEqual(dist(simulate(bare, 11, { bandFan: true })))
      expect(dist(simulate(p, 11)).terminalValuesReal).not.toEqual(dist(simulate(bare, 11)).terminalValuesReal)
    })
  }

  it('a flat path of both shares is the plan with no path, every field, with the taxes, the style and the inherited account on', () => {
    for (const key of ['budgetguardrails', 'inherited'] as const) {
      const p = seed(key, 60)
      const flat = (w: number) => new Array<number>(p.maxHorizonYears).fill(w)
      const held = { ...p, stockWeightByYear: flat(p.stockWeight), cash: { ...p.cash!, weightByYear: flat(p.cash!.weight) } }
      expect(dist(simulate(held, 11, { bandFan: true })), key).toEqual(dist(simulate(p, 11, { bandFan: true })))
    }
  })

  it('a year with none, inside a mix that shifts, hands back the bonds’ own return', () => {
    const p = { stockWeight: 0.6, stockWeightByYear: [0.6, 0.5], cash: at1(0, [0, 0.2]) }
    expect(withCash(p, 0, 0.0123)).toBe(0.0123)
    expect(withCash(p, 1, 0.0123)).not.toBe(0.0123)
  })

  it('with the overlay off, the tax loop on a plan with cash is the spine on the same plan', () => {
    const { overlay: _o, budget: _b, ...spine } = seed('retired', 80)
    const off: OverlayParams = { taxEnabled: false, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: spine.initialPortfolio, roth: 0 }, filing: 'mfj' }
    const a = dist(simulate(spine, 5))
    const b = dist(simulate({ ...spine, overlay: off }, 5))
    expect(b.terminalValuesReal).toEqual(a.terminalValuesReal)
    expect(b.depletionYears).toEqual(a.depletionYears)
  })
})

describe('validateParams refuses malformed cash', () => {
  const p = noCash(seed('retired', 1))
  const n = p.maxHorizonYears
  const refused = (cash: unknown, over: Partial<SimulationParams> = {}) => validateParams({ ...p, ...over, cash: cash as CashShare })

  it('a share below 0 or above what stocks leave, and a return that is no return', () => {
    expect(refused(at1(1 - p.stockWeight))).toBeNull()
    expect(refused(at1(-0.01))).toBe('cash.weight out of [0,1]')
    expect(refused(at1(Number.NaN))).toBe('cash.weight out of [0,1]')
    expect(refused(at1(1 - p.stockWeight + 0.01))).toBe('cash.weight and the stock share pass 100%')
    for (const realReturn of [Number.NaN, -1, 1.5]) expect(refused({ realReturn, weight: 0.1 })).toBe('cash.realReturn out of (-1,1]')
  })

  it('a list of the wrong length, one that opens elsewhere, one that passes 100% in a year, and one without the other', () => {
    const stockWeightByYear = new Array<number>(n).fill(p.stockWeight)
    const list = new Array<number>(n).fill(0.1)
    expect(refused(at1(0.1, list), { stockWeightByYear })).toBeNull()
    expect(refused(at1(0.1, list.slice(1)), { stockWeightByYear })).toContain('years (the run has')
    expect(refused(at1(0.2, list), { stockWeightByYear })).toBe('cash.weightByYear must open at cash.weight')
    expect(refused(at1(0.1, list.map((w, t) => (t === 4 ? 0.9 : w))), { stockWeightByYear })).toBe('cash.weightByYear year 4 and the stock share pass 100%')
    const holed = [...list]
    delete holed[3]
    expect(refused(at1(0.1, holed), { stockWeightByYear })).toBe('cash.weightByYear year 3 out of [0,1]')
    expect(refused(at1(0.1, list))).toContain('rides exactly when stockWeightByYear does')
    expect(refused(at1(0.1), { stockWeightByYear })).toContain('rides exactly when stockWeightByYear does')
  })
})
