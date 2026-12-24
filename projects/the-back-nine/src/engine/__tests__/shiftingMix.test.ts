/**
 * The mix that shifts (`docs/plans/features/shifting-mix.md`): a run whose stock share moves by year
 * (`SimulationParams.stockWeightByYear`), and the yield that follows it (`TaxableYieldProfile.shift`).
 *
 * ORACLES (DND 012): Early Retirement Now's printed glidepath tables (through the spine in `decumulation.test.ts`, through
 * the tax loop and `simulate` here), arithmetic worked by hand in each comment, and the identities (absent and flat are
 * the same bytes, field by field and never on a sum: insight 093).
 */
import { describe, expect, it } from 'vitest'
import { inheritedCommittedIncomeSteady, simulate, steadyGrowthFactor, validateParams, type SimOutput } from '@engine/simulate'
import { runTaxAwareDecumulation, shiftedYieldRates, taxableYieldShiftValid } from '@engine/taxOverlay'
import { steadyGrowthAt } from '@engine/spendingRule'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { Distribution, LedgerLoopRow, OverlayParams, SimulationParams, TaxableYieldRates } from '@shared/model'

const dist = (o: SimOutput): Distribution => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}
/** With its cash taken off: these arms move the stock share alone (`cashShare.test.ts` has a path with cash on it). */
const seed = (key: keyof typeof DEV_SEEDS, paths: number): SimulationParams => {
  const { cash: _cash, ...params } = buildSpineParams(DEV_SEEDS[key])!
  return { ...params, paths }
}
/** The share moving from the plan's own to `to` over `years`, then held. */
const pathTo = (p: SimulationParams, to: number, years: number): number[] =>
  Array.from({ length: p.maxHorizonYears }, (_, t) => (t >= years ? to : p.stockWeight + ((to - p.stockWeight) * t) / years))
const withPath = (p: SimulationParams, to: number, years = 10): SimulationParams => ({ ...p, stockWeightByYear: pathTo(p, to, years) })

describe('the printed glidepath through the tax loop', () => {
  it('all in Roth with tax off, each year-end total is the page’s own', () => {
    const shares = [0.7, 0.72, 0.74, 0.76, 0.78, 0.8, 0.82, 0.84, 0.86, 0.88]
    const stocks = [-0.3, -0.05, 0.2, 0.15, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]
    const bonds = [0.08, 0.05, -0.01, 0.01, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02]
    const printed = [785_510, 733_314, 798_229, 849_678, 878_684, 910_605, 945_763, 984_524, 1_027_300, 1_074_558]
    const draws = stocks.map((_, t) => 35_000 * 1.02 ** t)
    for (let years = 1; years <= 10; years++) {
      const r = runTaxAwareDecumulation({ taxable: 300_000, pretax: 300_000, roth: 400_000 }, stocks.slice(0, years), bonds.slice(0, years), draws.slice(0, years), 0.7, 'proportional', { taxEnabled: false, rmdEnabled: false }, { stockWeightByYear: shares })
      expect(Math.round(r.terminalReal), `after year ${years - 1}`).toBe(printed[years - 1])
      // The buckets ride the same total: nothing reallocates between them but the draw.
      expect(r.finalBuckets.taxable + r.finalBuckets.pretax + r.finalBuckets.roth).toBeCloseTo(r.terminalReal, 4)
    }
  })
})

describe('absent, flat and moving', () => {
  for (const key of ['retired', 'budgetguardrails', 'inherited', 'health'] as const) {
    it(`\`${key}\`: a flat path at today's share is today's answer to the byte, every field`, () => {
      const p = seed(key, 60)
      const flat = { ...p, stockWeightByYear: pathTo(p, p.stockWeight, 1) }
      expect(dist(simulate(flat, 11, { bandFan: true }))).toEqual(dist(simulate(p, 11, { bandFan: true })))
    })
    it(`\`${key}\`: a moving path moves the answer (the witness)`, () => {
      const p = seed(key, 60)
      expect(dist(simulate(withPath(p, 0.1), 11)).terminalValuesReal).not.toEqual(dist(simulate(p, 11)).terminalValuesReal)
    })
  }

  it('with the overlay off, the tax loop on a path is the spine on the same path, bucket by bucket', () => {
    const { overlay: _o, budget: _b, ...bare } = seed('retired', 80)
    const spine = withPath(bare, 0.2)
    const off: OverlayParams = { taxEnabled: false, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: spine.initialPortfolio, roth: 0 }, filing: 'mfj' }
    const a = dist(simulate(spine, 5))
    const b = dist(simulate({ ...spine, overlay: off }, 5))
    expect(b.terminalValuesReal).toEqual(a.terminalValuesReal)
    expect(b.depletionYears).toEqual(a.depletionYears)
  })

  it('the edges: to all bonds, to all stocks, and from no stocks at all, each equal to the hand walk on a flat market', () => {
    // $1,000, nothing spent, stocks 5% and bonds 1% every year with no swing. Shares by year in turn:
    //   60, 30, 0%:   1.034 × 1.022 × 1.010 = 1.06731548
    //   60, 80, 100%: 1.034 × 1.042 × 1.050 = 1.1312994
    //   0, 50, 100%:  1.010 × 1.030 × 1.050 = 1.092315
    const flat = (byYear: readonly number[]): SimulationParams => {
      const { overlay: _o, budget: _b, ...bare } = seed('retired', 2)
      return {
        ...bare, initialPortfolio: 1_000, annualSpendingReal: 0, stockWeight: byYear[0]!, stockWeightByYear: byYear, maxHorizonYears: 3, longevityMode: 'fixed-horizon',
        people: [{ sex: 'female', currentAge: 70, birthYear: 1956, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }],
        market: { stock: { mean: 0.05, stdDev: 0 }, bond: { mean: 0.01, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
      }
    }
    for (const [shares, total] of [[[0.6, 0.3, 0], 1_067.31548], [[0.6, 0.8, 1], 1_131.2994], [[0, 0.5, 1], 1_092.315]] as const) {
      for (const v of dist(simulate(flat(shares), 3)).terminalValuesReal) expect(v).toBeCloseTo(total, 6)
    }
  })
})

describe('the steady growth factor follows the path', () => {
  it('one factor a year, each at that year’s share, by hand', () => {
    const market = { stock: { mean: 0.05, stdDev: 0 }, bond: { mean: 0.01, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true } as const
    const growth = steadyGrowthFactor({ market, stockWeight: 0.5, stockWeightByYear: [0.5, 0.25, 0] })
    // 0.5 × 1.05 + 0.5 × 1.01 = 1.03; 0.25 × 1.05 + 0.75 × 1.01 = 1.02; 1.01.
    ;[1.03, 1.02, 1.01].forEach((g, t) => expect(steadyGrowthAt(growth, t)).toBeCloseTo(g, 12))
    expect(() => steadyGrowthAt(growth, 3)).toThrow('no steady growth factor for year 3')
    expect(steadyGrowthFactor({ market, stockWeight: 0.5 })).toBeCloseTo(1.03, 12)
  })

  it('the inherited steady walk is unmoved in years 0 and 1 where they share today’s factor, and moves after', () => {
    const p = seed('inherited', 1)
    const rows = 8
    const plain = inheritedCommittedIncomeSteady(p, rows)!
    // Year 1's row was carried by year 0's factor, which is today's mix on every path.
    const moved = inheritedCommittedIncomeSteady(withPath(p, 0, 1), rows)!
    expect(moved.slice(0, 2)).toEqual(plain.slice(0, 2))
    expect(moved[5]!).toBeLessThan(plain[5]!)
  })
})

describe('the yield follows the path', () => {
  const RUNNING: TaxableYieldRates = { ordinary: 0.01, qualified: 0.02, capitalGainDistributions: 0.004, taxFree: 0.002 }
  const CHANGE: TaxableYieldRates = { ordinary: 0.02, qualified: -0.01, capitalGainDistributions: -0.006, taxFree: 0 }

  it('today’s rates at 0, a quarter of the change by hand, and never under 0', () => {
    expect(shiftedYieldRates(RUNNING, CHANGE, 0)).toBe(RUNNING)
    const q = shiftedYieldRates(RUNNING, CHANGE, 0.25)
    expect(q.ordinary).toBeCloseTo(0.015, 12) // 0.01 + 0.005
    expect(q.qualified).toBeCloseTo(0.0175, 12) // 0.02 − 0.0025
    expect(q.capitalGainDistributions).toBeCloseTo(0.0025, 12) // 0.004 − 0.0015
    // The tax-free interest a household typed stays whole: the estimate never holds any, so its change is 0.
    expect(q.taxFree).toBe(0.002)
    expect(shiftedYieldRates(RUNNING, CHANGE, 1).capitalGainDistributions).toBe(0) // 0.004 − 0.006
  })

  it('through the tax loop, each year’s yield is its opening taxable balance at that year’s rates', () => {
    // $100,000 taxable on a market that earns nothing, nothing spent, so every year opens at $100,000. Shares 0, 0.5, 1:
    // ordinary 1,000 then 2,000 then 3,000; qualified 2,000, 1,500, 1,000; distributions 400, 100, 0; tax-free 200.
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation(
      { taxable: 100_000, pretax: 0, roth: 0 }, [0, 0, 0], [0, 0, 0], [0, 0, 0], 0.5, 'proportional',
      { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'single', owner: { birthYear: 1956 } } },
      { initialTaxableBasis: 50_000, ledgerOut: rows, taxableYield: { pool: RUNNING, built: RUNNING, shift: { change: CHANGE, share: [0, 0.5, 1] } } },
    )
    const read = (k: keyof TaxableYieldRates) => rows.map((r) => Math.round(r.taxableYield![k] * 1e6) / 1e6)
    expect(read('ordinary')).toEqual([1_000, 2_000, 3_000])
    expect(read('qualified')).toEqual([2_000, 1_500, 1_000])
    expect(read('capitalGainDistributions')).toEqual([400, 100, 0])
    expect(read('taxFree')).toEqual([200, 200, 200])
  })

  it('refuses a malformed shift, and one with no path beside it', () => {
    expect(taxableYieldShiftValid({ change: CHANGE, share: [0, 0.5, 1] }, 3)).toBe(true)
    const holed = [0, 0.5, 1]
    delete holed[1]
    for (const share of [[0, 1], [0.1, 0.5, 1], [0, Number.NaN, 1], [0, 1.2, 1], holed, 'x' as unknown as number[]]) {
      expect(taxableYieldShiftValid({ change: CHANGE, share }, 3)).toBe(false)
    }
    expect(taxableYieldShiftValid({ change: { ...CHANGE, ordinary: Number.NaN }, share: [0, 0, 0] }, 3)).toBe(false)
    const p = seed('retired', 1)
    const profile = { ...p.overlay!.taxableYield!, shift: { change: CHANGE, share: new Array<number>(p.maxHorizonYears).fill(0) } }
    expect(validateParams({ ...p, overlay: { ...p.overlay!, taxableYield: profile } })).toContain('rides only beside stockWeightByYear')
    expect(validateParams({ ...withPath(p, 0.1), overlay: { ...p.overlay!, taxableYield: profile } })).toBeNull()
  })
})

describe('validateParams refuses a malformed list (R19)', () => {
  it('a short or long list, a hole, a bad share, a list that does not open at today’s share', () => {
    const p = seed('retired', 1)
    const good = pathTo(p, 0.2, 5)
    const refused = (stockWeightByYear: unknown) => validateParams({ ...p, stockWeightByYear: stockWeightByYear as number[] })
    expect(refused(good)).toBeNull()
    expect(refused('60%')).toBe('stockWeightByYear must be a list')
    expect(refused(good.slice(1))).toContain('years (the run has')
    expect(refused([...good, 0.2])).toContain('years (the run has')
    const holed = [...good]
    delete holed[3]
    expect(refused(holed)).toBe('stockWeightByYear year 3 out of [0,1]')
    for (const bad of [Number.NaN, -0.1, 1.1, '0.5']) expect(refused(good.map((w, t) => (t === 4 ? bad : w)))).toBe('stockWeightByYear year 4 out of [0,1]')
    expect(refused(good.map((w, t) => (t === 0 ? w / 2 : w)))).toBe('stockWeightByYear must open at stockWeight')
  })
})
