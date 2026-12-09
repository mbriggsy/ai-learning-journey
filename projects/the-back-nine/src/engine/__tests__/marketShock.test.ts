/**
 * The engine-stresses plan's U3 (KTD3): a stock market drop at the OPENING of its year, and that drop as the year's whole
 * stock return. Every expected figure is derived by hand (DND 012): the spine's arithmetic step by step, the overlay's by
 * the one fact the drop changes (with zero returns and no draw, every flow is the same dollar figure with or without the
 * drop, so each balance's year-end difference is exactly its opening times the share the drop took off the total), and
 * each destination checked on its own (insight 093: a check on the total forgives a balance the drop missed).
 */
import { describe, it, expect } from 'vitest'
import { runDecumulation } from '@engine/decumulation'
import { simulate, validateParams, steadyFuture, shockYearStockReturn, type SimOutput } from '@engine/simulate'
import { runTaxAwareDecumulation, type Household, type OverlayPerson, type TaxYearInputs } from '@engine/taxOverlay'
import type { AccountBuckets } from '@engine/sequencing'
import type { InheritedLedgerParams, LedgerLoopRow, PersonInputs, SimulationParams, StockShock } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const START = 2026

describe('the spine: the drop at the year’s opening, then the year with a 0 stock return', () => {
  // $1,000 at 60/40, $50 a year out. The returns are the caller's (simulate sets a shock year's stock return to a nominal 0).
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

describe('simulate: the shock year’s stock return is a nominal 0 (the drop is the whole of it), and every other year is as drawn', () => {
  it('a 20% drop in year 0 on a flat market, three years, by hand', () => {
    // The shock year's stocks earn nothing in dollars, so in today's dollars they lose the market's 3% inflation: × 1/1.03
    // (the whole-file review: a real 0 kept that inflation, a milder drop than the dollar one RightCapital runs).
    // Year 0: 500 × 0.8 = 400 + 500 = 900; less 40 = 860; 430 / 1.03 = 417.475728155 + 430 × 1.01 = 434.3 → 851.775728155.
    // Year 1: 811.775728155 → half × 1.05 + half × 1.01 = 811.775728155 × 1.03 = 836.129.
    // Year 2: 796.129 → 398.0645 × 2.06 = 820.01287.
    const d = dist(simulate(flatPlan({ stockShocks: [{ year: 0, drop: 0.2 }] }), 7))
    for (const v of d.terminalValuesReal) expect(v).toBeCloseTo(820.01287, 6)
    // A drop of 0 still makes the year's stock return a nominal 0: 960 → 480 / 1.03 = 466.019417476 + 484.8 = 950.819417476;
    // 910.819417476 × 1.03 = 938.144; 898.144 × 1.03 = 925.08832.
    for (const v of dist(simulate(flatPlan({ stockShocks: [{ year: 0, drop: 0 }] }), 7)).terminalValuesReal) expect(v).toBeCloseTo(925.08832, 6)
  })

  it('the shock year’s return is a nominal 0 at the run’s price frame: the market’s inflation plus higher inflation’s shift', () => {
    // Under Combined the inflation stress holds every nominal return and divides by 1 + i + s, so a nominal 0 does too.
    expect(shockYearStockReturn(0.03, undefined)).toBeCloseTo(1 / 1.03 - 1, 15)
    expect(shockYearStockReturn(0.03, 0.02)).toBeCloseTo(1 / 1.05 - 1, 15)
  })

  it('through simulate on a tax-on plan, the shock year divides by the market’s inflation plus the run’s shift (Combined’s frame)', () => {
    // All in Roth with no Medicare, so the tax loop charges nothing and runs the spine's arithmetic: year 0 at s = 0.02 is
    // 430 / 1.05 = 409.523809524 + 434.3 = 843.823809524; 803.823809524 × 1.03 = 827.938523810; 787.938523810 × 1.03 =
    // 811.576679524. Without the shift the same plan reads the spine's 820.01287 (430 / 1.03 in year 0).
    const taxOn = (over: Partial<SimulationParams>) =>
      flatPlan({ overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 1000 }, filing: 'single' }, stockShocks: [{ year: 0, drop: 0.2 }], ...over })
    for (const v of dist(simulate(taxOn({}), 7)).terminalValuesReal) expect(v).toBeCloseTo(820.01287, 6)
    for (const v of dist(simulate(taxOn({ inflationShift: 0.02 }), 7)).terminalValuesReal) expect(v).toBeCloseTo(811.576679524, 6)
  })

  it('validateParams: a drop reads the market’s inflation figure, so it must be finite and above −100% (0 is a real-moment market)', () => {
    const withInflation = (mean: number) => validateParams(flatPlan({ stockShocks: [{ year: 0, drop: 0.2 }], market: { ...flatPlan().market, inflation: { mean, stdDev: 0 } } }))
    expect(withInflation(Number.NaN)).toBe('stockShocks needs a finite market inflation figure above −100%')
    expect(withInflation(-1)).toBe('stockShocks needs a finite market inflation figure above −100%')
    expect(withInflation(0)).toBeNull()
    expect(withInflation(0.03)).toBeNull()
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

describe('the drop through simulate and the year’s required withdrawals (the whole-file review)', () => {
  it('`retired` (tax on, as every intake plan): a 20% drop ends lower than a drop of 0, which zeroes the same year’s return', () => {
    // A drop of 0 keeps the shock year's nominal-0 stock return, so the two runs differ ONLY by the drop itself: a run that set
    // the return but never handed the list to the tax loop would read the same on every path (the rosy side).
    const plan = buildSpineParams(DEV_SEEDS.retired)!
    expect(plan.overlay?.taxEnabled, 'the plan prices tax').toBe(true)
    const small = { ...plan, paths: 200 }
    const zero = dist(simulate({ ...small, stockShocks: [{ year: 0, drop: 0 }] }, 11)).terminalValuesReal
    const dropped = dist(simulate({ ...small, stockShocks: [{ year: 0, drop: 0.2 }] }, 11)).terminalValuesReal
    expect(dropped).toHaveLength(zero.length)
    expect(dropped.every((v, i) => v <= zero[i]! + 1e-6)).toBe(true)
    expect(dropped.some((v, i) => v < zero[i]! - 1)).toBe(true)
  })

  it('a drop in year 1 leaves that year’s required withdrawals on the December 31 balance, from before the fall', () => {
    // Owners born 1950 and 1952 owe their own minimums in 2027, and the inherited IRA (its owner died past the required
    // beginning date) owes one from its second year. Every minimum is the prior year-end over a factor, and year 0 runs
    // the same with or without a year-1 drop, so each of year 1's minimums is the unshocked run's to the cent.
    const owner: OverlayPerson = { birthYear: 1950 }
    const spouse: OverlayPerson = { birthYear: 1952 }
    const household: Household = { startCalendarYear: START, filing: 'mfj', owner, spouse }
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
    const year1 = (perPerson: boolean, shocks?: readonly StockShock[]) => {
      const rows: LedgerLoopRow[] = []
      runTaxAwareDecumulation({ taxable: 150_000, pretax: 300_000, roth: 80_000 }, [0, 0], [0, 0], [0, 0], 0.6, 'proportional', { taxEnabled: true, rmdEnabled: true, household }, {
        initialTaxableBasis: 120_000,
        inheritedLedgers: [ledger],
        ledgerOut: rows,
        ...(perPerson ? { initialPretaxByPerson: [200_000, 100_000] } : {}),
        ...(shocks !== undefined ? { stockShocks: shocks } : {}),
      })
      return rows[1]!
    }
    for (const perPerson of [true, false]) {
      const plain = year1(perPerson)
      const shocked = year1(perPerson, [{ year: 1, drop: 0.5 }])
      expect(plain.rmd, 'the owners owe a minimum in 2027').toBeGreaterThan(0)
      expect(shocked.rmd).toBeCloseTo(plain.rmd, 6)
      expect(plain.inherited![0]!.required, 'the inherited IRA owes a minimum in its second year').toBeGreaterThan(0)
      expect(shocked.inherited![0]!.required).toBeCloseTo(plain.inherited![0]!.required, 6)
    }
  })
})
