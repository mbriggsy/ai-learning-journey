/**
 * The strong, flat and first-year-crash markets (2026-12-24). The expected figures come from outside the code under test
 * (DND 012): the strong pick from the closed form over the series' own raw fields (`roughSequence.test.ts`' header derives
 * it), the crash's year from the raw stock and CPI columns, and the flat market from a balance worked by subtraction.
 */
import { describe, expect, it } from 'vitest'
import { SHILLER_1925_1995 } from '@engine/reference/shillerSeries'
import { crashFuture, crashYearStockReturn, flatFuture, ROUGH_WINDOW_YEARS, roughFuture, roughWindow, strongFuture, strongWindow, worstStockYear, type NamedMarket } from '@engine/reference/roughSequence'
import { productionMarket } from '@engine/reference/methodology'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { LedgerYearRow, NamedFuture, SimulationParams } from '@shared/model'

const future = (m: NamedMarket): NamedFuture => {
  if (!m.ok) throw new Error(m.reason)
  return m.future
}
const rowsOf = (params: SimulationParams, namedFuture: NamedFuture): readonly LedgerYearRow[] => {
  const o = simulate({ ...params, paths: 1 }, 1, { namedFuture, ledgerRows: true })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution.ledgerRows!
}
const plan = buildSpineParams(DEV_SEEDS.retired)!

describe('the strong market', () => {
  it('starts at the window with the highest sustainable rate, by the closed form over the raw series', () => {
    // 1 / Σ_k 1/Π_{j<k} g_j at 50% stocks, each g from the year's nominal returns over its CPI step.
    const g = SHILLER_1925_1995.slice(1).map((y, i) => (0.5 * (1 + y.stockNominal) + 0.5 * (1 + y.bondNominal)) / (y.cpi / SHILLER_1925_1995[i]!.cpi))
    const rate = (from: number): number => {
      let sum = 0
      let grown = 1
      for (const x of g.slice(from, from + ROUGH_WINDOW_YEARS)) {
        sum += 1 / grown
        grown *= x
      }
      return 1 / sum
    }
    const rates = g.slice(0, g.length - ROUGH_WINDOW_YEARS + 1).map((_, i) => rate(i))
    const best = rates.indexOf(Math.max(...rates))
    const pick = strongWindow()
    expect(pick.startYear).toBe(SHILLER_1925_1995[best + 1]!.year)
    expect(pick.startYear).toBe(1949)
    expect(Math.abs(pick.sustainableRate - rates[best]!)).toBeLessThan(1e-9)
  })

  it('reads steady after its 30 years, keeps the steady lifespans, and never moves the rough market', () => {
    const p = { ...plan, maxHorizonYears: 40 }
    const strong = future(strongFuture(p))
    expect(strong.stockZ.slice(0, ROUGH_WINDOW_YEARS).every((z) => z !== 0)).toBe(true)
    expect([...strong.stockZ, ...strong.bondZ].filter((_, i) => i % 40 >= ROUGH_WINDOW_YEARS).every((z) => z === 0)).toBe(true)
    expect(strong.longevityU).toEqual(steadyFuture(p).longevityU)
    expect(roughWindow().startYear).toBe(1966)
  })
})

describe('the flat market', () => {
  it('a balance only falls by what is drawn: worked by subtraction, a year with nothing earned', () => {
    // $1,000,000, $40,000 a year drawn at the start, no tax, no cash: $960,000 after one year, $600,000 after ten, whatever the mix.
    for (const stockWeight of [0, 0.35, 1]) {
      const p: SimulationParams = { ...plan, cash: undefined, overlay: undefined, initialPortfolio: 1_000_000, annualSpendingReal: 40_000, stockWeight, budget: undefined, longTermCare: undefined, maxHorizonYears: 10, longevityMode: 'fixed-horizon', people: plan.people.map((x) => ({ ...x, pia: 0 })) } as unknown as SimulationParams
      const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: future(flatFuture(p)) })
      if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
      expect(o.distribution.terminalValuesReal[0]!, `${stockWeight} in stocks`).toBeCloseTo(600_000, 4)
    }
  })

  it('grows by its cash alone in any year of a whole plan, every cost and tax in, and by nothing where it holds none', () => {
    const { cash, ...none } = plan
    if (cash === undefined || cash.weightByYear !== undefined) throw new Error('[test setup] the plan holds one share of cash')
    for (const [p, factor] of [[plan, 1 + cash.weight * cash.realReturn], [none, 1]] as const) {
      const rows = rowsOf(p, future(flatFuture(p)))
      expect(rows.length).toBeGreaterThan(10)
      let last: LedgerYearRow | undefined
      for (const r of rows) {
        if (r.ranOut) break
        if (last !== undefined) expect(Math.abs(r.growthScale - factor), `t ${r.t}`).toBeLessThan(1e-9)
        last = r
      }
    }
  })

  it('refuses an asset with no swing, by name', () => {
    const m = productionMarket.value
    expect(flatFuture({ ...plan, market: { ...m, bond: { ...m.bond, stdDev: 0 } } })).toMatchObject({ ok: false })
  })
})

describe('the first-year crash', () => {
  it('is the raw series’ worst year for stocks after inflation, on the first row alone; bonds at their middle return throughout', () => {
    const real = SHILLER_1925_1995.slice(1).map((y, i) => ({ year: y.year, r: (1 + y.stockNominal) / (y.cpi / SHILLER_1925_1995[i]!.cpi) - 1 }))
    const worst = real.reduce((a, b) => (b.r < a.r ? b : a))
    expect(worst.year).toBe(1931)
    expect(worst.r).toBeCloseTo(-0.376, 2)
    expect(worstStockYear().year).toBe(1931)
    // In the plan's market (5% mean, 18% swing): σ² = ln(1 + (0.18/1.05)²), μ = ln 1.05 − σ²/2, and 1931 sits 2.92 swings under.
    expect(crashYearStockReturn(productionMarket.value)).toBeCloseTo(-0.37, 2)
    const f = future(crashFuture(plan))
    expect(f.stockZ[0]).toBeLessThan(-2)
    expect(f.stockZ.slice(1).every((z) => z === 0) && f.bondZ.every((z) => z === 0)).toBe(true)
  })

  it('never leaves a plan with more than the steady market does, whatever its mix', () => {
    for (const stockWeight of [0, 0.1, 0.2, 0.5, 1]) {
      const p = { ...plan, stockWeight, cash: { ...plan.cash!, weight: Math.min(plan.cash!.weight, 1 - stockWeight) } }
      const end = (n: NamedFuture) => {
        const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: n })
        if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
        return o.distribution.terminalValuesReal[0]!
      }
      expect(end(future(crashFuture(p))), `${stockWeight} in stocks`).toBeLessThanOrEqual(end(steadyFuture(p)) + 1e-6)
    }
  })
})

it('every market here refuses a stock-bond correlation, each by its own name', () => {
  const p = { ...plan, market: { ...productionMarket.value, stockBondCorrelation: 0.3 } }
  const reasons = [roughFuture, strongFuture, flatFuture, crashFuture].map((f) => {
    const m = f(p)
    return m.ok ? 'ran' : /^the (.+) market refuses/.exec(m.reason)?.[1]
  })
  expect(reasons).toEqual(['rough', 'strong', 'flat', 'first-year crash'])
})
