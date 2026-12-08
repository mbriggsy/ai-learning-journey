/**
 * The engine-stresses plan's U3 (KTD3): a stock market drop at the OPENING of its year, and that drop as the year's whole
 * stock return. Every expected figure is derived by hand (DND 012): the spine's arithmetic step by step, the overlay's by
 * the one fact the drop changes (with zero returns and no draw, every flow is the same dollar figure with or without the
 * drop, so each balance's year-end difference is exactly its opening times the share the drop took off the total), and
 * each destination checked on its own (insight 093: a check on the total forgives a balance the drop missed).
 */
import { describe, it, expect } from 'vitest'
import { runDecumulation } from '@engine/decumulation'
import { simulate, validateParams, steadyFuture, type SimOutput } from '@engine/simulate'
import { runTaxAwareDecumulation, type Household, type OverlayPerson, type TaxYearInputs } from '@engine/taxOverlay'
import type { AccountBuckets } from '@engine/sequencing'
import type { InheritedLedgerParams, PersonInputs, SimulationParams, StockShock } from '@shared/model'

const START = 2026

describe('the spine: the drop at the year’s opening, then the year with a 0 stock return', () => {
  // $1,000 at 60/40, $50 a year out. The returns are the caller's (simulate zeroes a shock year's stock return).
  const initial = { stock: 600, bond: 400 }
  const rs = [0, 0.1]
  const rb = [0.02, 0.03]
  const w = [50, 50]

  it('a 20% drop in year 0: the stocks held fall to $480 before the withdrawal, and every later year runs as drawn', () => {
    // Opening 480 + 400 = 880; less 50 = 830; at 60/40 498 and 332; stock +0%, bond +2% → 498 + 338.64 = 836.64.
    // Year 1: 836.64 − 50 = 786.64; 471.984 × 1.1 + 314.656 × 1.03 = 519.1824 + 324.09568 = 843.27808.
    const r = runDecumulation(initial, rs, rb, w, 0.6, undefined, undefined, [{ year: 0, drop: 0.2 }])
    expect(r.terminalReal).toBeCloseTo(843.27808, 9)
    // Without it: 950 → 570 + 387.6 = 957.6; 907.6 → 599.016 + 373.9312 = 972.9472.
    expect(runDecumulation(initial, rs, rb, w, 0.6).terminalReal).toBeCloseTo(972.9472, 9)
  })

  it('a drop in a later year falls on the stocks held then (drifted off the target), not on the target share', () => {
    // Year 0 unshocked: 950 → 570 + 387.6 (the stocks held at 1 year's opening are 570, not 0.6 × 957.6 = 574.56).
    // Year 1 opens 570 × 0.8 = 456 + 387.6 = 843.6; less 50 = 793.6; 476.16 × 1.1 + 317.44 × 1.03 = 523.776 + 326.9632.
    const balances: number[] = []
    const r = runDecumulation(initial, rs, rb, w, 0.6, undefined, balances, [{ year: 1, drop: 0.2 }])
    expect(r.terminalReal).toBeCloseTo(850.7392, 9)
    expect(balances[0]).toBeCloseTo(957.6, 9) // the year before the shock is untouched
  })

  it('a drop that leaves less than the year’s withdrawal runs the path out that year', () => {
    const r = runDecumulation({ stock: 100, bond: 0 }, [0], [0], [60], 1, undefined, undefined, [{ year: 0, drop: 0.5 }])
    expect(r.depletionYear).toBe(0)
  })
})

/** A plain spine plan with a market that never varies (every spread 0), so each year's return is its mean. */
const MALE_65: PersonInputs = { sex: 'male', currentAge: 65, birthYear: 1961, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65 }
function flatPlan(over: Partial<SimulationParams> = {}): SimulationParams {
  return {
    initialPortfolio: 1000,
    annualSpendingReal: 40,
    stockWeight: 0.5,
    people: [MALE_65],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0.05, stdDev: 0 }, bond: { mean: 0.01, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 3,
    maxHorizonYears: 3,
    longevityMode: 'fixed-horizon',
    ...over,
  }
}
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}

describe('simulate: the shock year’s stock return is 0 (the drop is the whole of it), and every other year is as drawn', () => {
  it('a 20% drop in year 0 on a flat market, three years, by hand', () => {
    // Year 0: 500 × 0.8 = 400 + 500 = 900; less 40 = 860; 430 at +0% (the shock year) + 430 × 1.01 = 434.3 → 864.3.
    // Year 1: 824.3 → 412.15 × 1.05 + 412.15 × 1.01 = 432.7575 + 416.2715 = 849.029.
    // Year 2: 809.029 → 404.5145 × 1.05 + 404.5145 × 1.01 = 424.740225 + 408.559645 = 833.29987.
    const d = dist(simulate(flatPlan({ stockShocks: [{ year: 0, drop: 0.2 }] }), 7))
    for (const v of d.terminalValuesReal) expect(v).toBeCloseTo(833.29987, 6)
    // A drop of 0 still makes the year's stock return 0: 960 → 480 + 484.8 = 964.8; 924.8 → 485.52 + 467.024 = 952.544;
    // 912.544 → 479.0856 + 460.83472 = 939.92032.
    for (const v of dist(simulate(flatPlan({ stockShocks: [{ year: 0, drop: 0 }] }), 7)).terminalValuesReal) expect(v).toBeCloseTo(939.92032, 6)
  })

  it('the futures stay paired: on a drawn market, the years before a shock read the same balances, path by path', () => {
    const drawn = flatPlan({ market: { ...flatPlan().market, stock: { mean: 0.05, stdDev: 0.18 }, bond: { mean: 0.01, stdDev: 0.06 } }, paths: 1, maxHorizonYears: 6 })
    const plain = simulate(drawn, 11, { namedFuture: steadyFuture(drawn), bandFan: true })
    const shocked = simulate({ ...drawn, stockShocks: [{ year: 3, drop: 0.3 }] }, 11, { namedFuture: steadyFuture(drawn), bandFan: true })
    const fan = (o: SimOutput) => dist(o).bandFan!.byYear.map((y) => y.p50) // index k = the end of sim year k − 1
    expect(fan(shocked).slice(0, 4)).toEqual(fan(plain).slice(0, 4))
    expect(fan(shocked)[4]).toBeLessThan(fan(plain)[4]!)
  })

  it('validateParams refuses what is malformed in every world, each by name', () => {
    const refused = (stockShocks: unknown) => validateParams(flatPlan({ stockShocks: stockShocks as readonly StockShock[] }))
    expect(refused([])).toMatch(/absent when no drop/)
    expect(refused({ year: 0, drop: 0.2 })).toMatch(/must be a list/)
    expect(refused([null])).toMatch(/must be an object/)
    expect(refused([{ year: 0, drop: Number.NaN }])).toMatch(/finite fraction/)
    expect(refused([{ year: 0, drop: -0.01 }])).toMatch(/finite fraction/)
    expect(refused([{ year: 0, drop: 1.01 }])).toMatch(/finite fraction/)
    expect(refused([{ year: 3, drop: 0.2 }])).toMatch(/inside the horizon/)
    expect(refused([{ year: 0.5, drop: 0.2 }])).toMatch(/inside the horizon/)
    expect(refused([{ year: 1, drop: 0.2 }, { year: 1, drop: 0.1 }])).toMatch(/a year twice/)
    expect(refused([{ year: 0, drop: 1 }, { year: 2, drop: 0 }])).toBeNull()
  })

  it('the year-by-year table refuses a run carrying a drop, by name (its opening row is taken before the drop lands)', () => {
    const p = flatPlan({ paths: 1, stockShocks: [{ year: 0, drop: 0.2 }] })
    const o = simulate(p, 7, { namedFuture: steadyFuture(p), ledgerRows: true })
    expect(o.indeterminate && o.reason).toBe('ledgerRows does not yet carry a market drop')
  })
})

describe('the tax-aware loop: every balance inside the total falls by the state’s own ratio, the basis unmoved', () => {
  const heir: OverlayPerson = { birthYear: 1968 }
  const spouse: OverlayPerson = { birthYear: 1966 }
  const household: Household = { startCalendarYear: START, filing: 'mfj', owner: heir, spouse }
  const ledger: InheritedLedgerParams = {
    ownerBirthYear: 1945,
    ownerDeathYear: 2023,
    heirIndex: 0,
    balance: 100_000,
    openYear: START,
    openYearFigure: 3_496.5,
    takenInOpenYear: 0,
    earlierWithdrawals: [],
    pace: { kind: 'law-minimum' },
    leftTo: 'other-member',
  }
  const buckets: AccountBuckets = { taxable: 150_000, pretax: 300_000, roth: 80_000, hsa: 20_000 }
  // The state opens at 60/40 of $650,000 (buckets plus the ledger): a 20% drop takes 0.6 × 0.2 = 12% of the total.
  const RATIO = 1 - 0.6 * 0.2
  const run = (inputs: TaxYearInputs, shocks?: readonly StockShock[]) =>
    runTaxAwareDecumulation(buckets, [0], [0], [0], 0.6, 'proportional', { taxEnabled: true, rmdEnabled: true, household }, {
      initialTaxableBasis: 120_000,
      hsaOwnerIndex: 1,
      inheritedLedgers: [ledger],
      ...inputs,
      ...(shocks !== undefined ? { stockShocks: shocks } : {}),
    })

  for (const [branch, inputs] of [
    ['a pre-tax ledger per person', { initialPretaxByPerson: [200_000, 100_000] }],
    ['one pooled pre-tax account', {}],
  ] as const) {
    it(`${branch}: each balance's year-end is its own opening less the drop's share, flows unchanged`, () => {
      const plain = run(inputs)
      const shocked = run(inputs, [{ year: 0, drop: 0.2 }])
      const off = (opening: number) => -opening * (1 - RATIO)
      expect(shocked.finalBuckets.taxable - plain.finalBuckets.taxable).toBeCloseTo(off(buckets.taxable), 4)
      expect(shocked.finalBuckets.pretax - plain.finalBuckets.pretax).toBeCloseTo(off(buckets.pretax), 4)
      expect(shocked.finalBuckets.roth - plain.finalBuckets.roth).toBeCloseTo(off(buckets.roth), 4)
      expect(shocked.finalBuckets.hsa! - plain.finalBuckets.hsa!).toBeCloseTo(off(buckets.hsa!), 4)
      expect(shocked.finalInherited! - plain.finalInherited!).toBeCloseTo(off(ledger.balance), 4)
      // A fall in price is not a sale: the basis is where it was.
      expect(shocked.finalTaxableBasis).toBe(plain.finalTaxableBasis)
      expect(shocked.terminalReal - plain.terminalReal).toBeCloseTo(off(650_000), 4)
    })
  }

  it('a path with nothing left has nothing to drop (no NaN)', () => {
    const empty = runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 0 }, [0], [0], [0], 0.6, 'proportional', { taxEnabled: true, rmdEnabled: true, household }, { stockShocks: [{ year: 0, drop: 0.2 }] })
    expect(empty.terminalReal).toBe(0)
    expect(Object.values(empty.finalBuckets).every((v) => v === 0)).toBe(true)
  })
})
