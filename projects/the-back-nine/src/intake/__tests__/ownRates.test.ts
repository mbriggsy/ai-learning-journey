import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { productionMarket } from '@engine/reference/methodology'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { OwnRates } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams, priceFramedSpendingForRun } from '../intakeMap'
import { depositLimitIn } from '../sanity'
import { loanBalancesReal } from '../loanBalances'
import { afterInflation, beforeInflation, enteredRange, holdsOwnRates, investingCostOf, marketBeforeCosts, marketFor, priceFrameOf } from '../ownRates'
import { applyStress, applyStresses, stressBases, type StressPlanFacts } from '../stress'

const B9 = productionMarket.value
const retired = DEV_SEEDS.retired
const withRates = (ownRates: OwnRates, d: ScenarioDraft = retired): ScenarioDraft => ({ ...d, ownRates })
const spine = (d: ScenarioDraft) => {
  const p = buildSpineParams(d)
  if (p === null) throw new Error('no run')
  return p
}

describe('the market a plan runs in', () => {
  it('blank: B9’s own object, and not one key more on the run', () => {
    expect(marketFor(retired)).toBe(B9)
    expect(marketFor({ ownRates: {} })).toBe(B9)
    expect(spine(retired).market).toBe(B9)
    expect(spine(retired)).not.toHaveProperty('inflationRate')
    expect(priceFrameOf(retired)).toBe(0)
  })

  it('B9’s own figures entered by hand give the same market to the last bit', () => {
    // 1.05 x 1.03 = 1.0815 and 1.01 x 1.03 = 1.0403.
    expect(marketFor(withRates({ stockPct: 8.15, bondPct: 4.03, inflationPct: 3 }))).toEqual(B9)
    expect(marketFor(withRates({ stockPct: 8.15, bondPct: 4.03 }))).toEqual(B9)
  })

  it('takes his inflation off growth, B9’s 3% where he entered none, and leaves a blank box and every swing B9’s', () => {
    // 1.07 / 1.025 = 1.0439024390, 1.07 / 1.03 = 1.0388349515.
    const both = marketFor(withRates({ stockPct: 7, inflationPct: 2.5 }))
    expect(both.stock.mean).toBeCloseTo(0.043902439, 9)
    expect(both.inflation.mean).toBe(0.025)
    expect(both.bond).toBe(B9.bond)
    expect(both.stock.stdDev).toBe(B9.stock.stdDev)
    expect(marketFor(withRates({ stockPct: 7 })).stock.mean).toBeCloseTo(0.0388349515, 9)
    const pricesOnly = marketFor(withRates({ inflationPct: 2 }))
    expect([pricesOnly.stock, pricesOnly.bond]).toEqual([B9.stock, B9.bond])
    expect(afterInflation(beforeInflation(0.05, 0.025), 0.025)).toBe(0.05)
  })
})

describe('what investing costs comes off both growth averages', () => {
  const costing = (investingCostPct: number, d: ScenarioDraft = retired): ScenarioDraft => ({ ...d, investingCostPct })
  const growth = (d: ScenarioDraft): number => {
    const p = spine(d)
    const o = simulate({ ...p, paths: 1 }, 1, { ledgerRows: true, namedFuture: steadyFuture(p) })
    if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
    return o.distribution.ledgerRows![0]!.growthScale
  }

  it('blank and 0 are the very market there was, on his rates too', () => {
    expect(marketFor(costing(0))).toBe(B9)
    expect(investingCostOf(costing(0))).toBeUndefined()
    expect(spine(costing(0))).toStrictEqual(spine(retired))
    const his = withRates({ stockPct: 7 })
    expect(marketFor(costing(0, his))).toEqual(marketFor(his))
  })

  it('by hand: 0.3% leaves stocks 1.05 x 0.997 and bonds 1.01 x 0.997; swings, prices and cash stay', () => {
    // 1.04685 and 1.00697.
    const m = marketFor(costing(0.3))
    expect([m.stock.mean, m.bond.mean]).toEqual([0.04685, 0.00697])
    expect({ ...m, stock: B9.stock, bond: B9.bond }).toEqual(B9)
    expect([m.stock.stdDev, m.bond.stdDev]).toEqual([B9.stock.stdDev, B9.bond.stdDev])
    // At 1% a bond earns a hair less than prices rise: 1.01 x 0.99 = 0.9999.
    expect(marketFor(costing(1)).bond.mean).toBe(-0.0001)
    expect(marketBeforeCosts(costing(1))).toBe(B9)
  })

  it('it comes off his own growth too: 7% beside 2.5% prices, less 1%', () => {
    // 1.07 / 1.025 x 0.99 = 1.0334634146.
    expect(marketFor(costing(1, withRates({ stockPct: 7, inflationPct: 2.5 }))).stock.mean).toBeCloseTo(0.0334634146, 9)
  })

  it('a year of 50/30/20 at 1%: stocks and bonds grow less, and the cash the same', () => {
    // The middle of a lognormal with B9's swings (18% and 6%), as below: 1.0395 / sqrt(1 + (0.18 / 1.0395)^2) = 1.0242575, and
    // 0.9999 / sqrt(1 + (0.06 / 0.9999)^2) = 0.9981047. 50% x 2.42575% - 30% x 0.18953% + 20% x 0.68% = 1.29202%.
    const mix: ScenarioDraft = { ...retired, enteredAccounts: retired.enteredAccounts.map((a) => ({ ...a, manualBlend: { kind: 'exact', stockPct: 50, bondPct: 30, cashPct: 20 } })) as ScenarioDraft['enteredAccounts'] }
    expect(growth(costing(1, mix))).toBeCloseTo(1.0129202, 6)
  })

  it('reaches the date search, and every candidate passes the engine’s own checks at the most the box takes', () => {
    const date = buildDateInput(costing(3, withRates({ stockPct: 7, bondPct: 1.5, inflationPct: 2 }, DEV_SEEDS.date)))!
    expect(date.params.market.stock.mean).toBeCloseTo((1.07 / 1.02) * 0.97 - 1, 9)
    expect(validateParams(buildCandidateParams(date, 3, 200))).toBeNull()
  })

  it('a stress starts from the average after costs, and a saved strategy goes out of date', () => {
    const s = applyStress(costing(0.3), { id: 'lower-returns', size: 1 }, { stockWeight: 0.6 } as StressPlanFacts)
    if (!s.ok) throw new Error('refused')
    expect(s.editParams!(spine(costing(0.3))).market.stock.mean).toBeCloseTo(0.03685, 12)
    expect(stressBases(costing(0.3), spine(costing(0.3)))).toMatchObject({ stockMean: 0.04685, afterCosts: true })
    expect(stressBases(retired, spine(retired))).not.toHaveProperty('afterCosts')
    const of = (d: ScenarioDraft) => solverRunFingerprint(spine(d), [], { goal: 'pay-less-tax' }, { seedA: 1, tieTolerance: 0.01 })
    expect(of(costing(0.3))).not.toBe(of(retired))
    expect(of(costing(0))).toBe(of(retired))
  })

  it('the averages before costs, which the limits and the drawer read, do not move with it', () => {
    expect(marketBeforeCosts(costing(1, withRates({ bondPct: 4 })))).toEqual(marketFor(withRates({ bondPct: 4 })))
  })
})

describe('what a run is built with', () => {
  it('his rates reach the spine and the date search, and both runs pass the engine’s own checks', () => {
    const rates = { stockPct: 7, bondPct: 3, inflationPct: 2 }
    const p = spine(withRates(rates))
    expect(p.market).toEqual(marketFor({ ownRates: rates }))
    expect(p.inflationRate).toBe(0.02)
    expect(validateParams(p)).toBeNull()
    const date = buildDateInput(withRates(rates, DEV_SEEDS.date))!
    expect([date.params.market.stock.mean, date.params.inflationRate]).toEqual([p.market.stock.mean, 0.02])
    expect(validateParams(buildCandidateParams(date, 3, 200))).toBeNull()
  })

  it('a plan that prices no tax still gets his growth, and no key the engine would refuse', () => {
    const bare: ScenarioDraft = { ...withRates({ stockPct: 7, inflationPct: 2 }), enteredAccounts: [], incomeStreams: [], health: { ...retired.health } }
    delete (bare.health as { enrolledPremiumMonthlyToday?: number }).enrolledPremiumMonthlyToday
    delete (bare.health as { slcspMonthlyToday?: number }).slcspMonthlyToday
    delete (bare.health as { marketplaceArea?: unknown }).marketplaceArea
    const p = buildSpineParams(bare)
    if (p !== null && p.overlay === undefined) {
      expect(p).not.toHaveProperty('inflationRate')
      expect(p.market.inflation.mean).toBe(0.02)
      expect(validateParams(p)).toBeNull()
    } else expect(p?.inflationRate).toBe(0.02)
  })

  it('a pension with no raise, ten years in, at his 5%: $20,000 buys what $12,278 buys today', () => {
    // 20,000 / 1.05^10 = 20,000 / 1.6288946 = 12,278.27.
    const d = withRates({ inflationPct: 5 }, { ...retired, incomeStreams: [{ ownerIndex: 0, type: 'pension', annualRealToday: 20_000, startAge: retired.people[0]!.currentAge!, colaMode: 'nominal-flat', survivorPct: 0 }] })
    expect(spine(d).overlay!.income!.incomeByPerson[0]!.grossFull![10]).toBeCloseTo(12_278.27, 1)
  })

  it('a line that rises at its own 5% beside his 5% costs the same in today’s dollars for life; beside his 2% it climbs', () => {
    const rising = { ...DEV_SEEDS.budget, budget: DEV_SEEDS.budget.budget!.map((l, i) => (i === 0 ? { ...l, growthRate: 0.05 } : l)) }
    const factors = (d: ScenarioDraft) => spine(d).budget!.rated![0]!.factorByT
    factors(withRates({ inflationPct: 5 }, rising)).forEach((f, t) => expect(f, `year ${t}`).toBeCloseTo(1, 10))
    expect(factors(withRates({ inflationPct: 2 }, rising))[10]).toBeCloseTo((1.05 / 1.02) ** 10, 10)
  })

  it('a new edition of the Trustees’ table re-prices none of his loans, so the re-entry note never says it did', () => {
    expect(priceFramedSpendingForRun(DEV_SEEDS.mortgage)).toBe(true)
    expect(priceFramedSpendingForRun(withRates({ stockPct: 7 }, DEV_SEEDS.mortgage))).toBe(true)
    expect(priceFramedSpendingForRun(withRates({ inflationPct: 2.5 }, DEV_SEEDS.mortgage))).toBe(false)
  })

  it('a loan’s balance is in the same dollars as its payments', () => {
    const start = retired.startCalendarYear
    const loan = { id: 'l', name: 'House', owner: 'both' as const, balance: 100_000, balanceYear: start, balanceMonth: 1, interestRate: 0.05, monthlyPayment: 1_000 }
    const at = (d: ScenarioDraft) => loanBalancesReal([loan], start, 6, priceFrameOf(d))[0]!.endByT[5]!
    // Five years at 5% against five on the law's path: 1.05^5 = 1.2762816 against 1.0241^5 = 1.1264577 (the near-term rate).
    expect(at(withRates({ inflationPct: 5 })) / at(retired)).toBeCloseTo(1.0241 ** 5 / 1.05 ** 5, 6)
  })
})

describe('what came to B9 beside his rates', () => {
  it('cash keeps B9’s own return beside his growth: a year of 50/30/20 is worked from both', () => {
    // His 7% and 4% before inflation, less his 2.5%: 1.07 / 1.025 = 1.0439024 and 1.04 / 1.025 = 1.0146341. A steady year is the
    // middle one of a lognormal with the swings of B9 (18% and 6%): 1.0439024 / sqrt(1 + (0.18 / 1.0439024)^2) = 1.0287214, and
    // 1.0146341 / sqrt(1 + (0.06 / 1.0146341)^2) = 1.0128647. Cash: 0.68% after inflation, whatever he enters.
    // 50% x 2.87214% + 30% x 1.28647% + 20% x 0.68% = 1.95801%.
    const mix = (d: ScenarioDraft): ScenarioDraft => ({ ...d, enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, manualBlend: { kind: 'exact', stockPct: 50, bondPct: 30, cashPct: 20 } })) as ScenarioDraft['enteredAccounts'] })
    const growth = (d: ScenarioDraft): number => {
      const p = spine(mix(d))
      const o = simulate({ ...p, paths: 1 }, 1, { ledgerRows: true, namedFuture: steadyFuture(p) })
      if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
      return o.distribution.ledgerRows![0]!.growthScale
    }
    expect(growth(withRates({ stockPct: 7, bondPct: 4, inflationPct: 2.5 }))).toBeCloseTo(1.0195801, 7)
    // B9's own figures: 50% x 3.49034% + 30% x 0.82225% + 20% x 0.68% = 2.12784%.
    expect(growth(retired)).toBeCloseTo(1.0212784, 7)
  })

  it('a later deposit’s legal limit is in his prices: a family HSA and its fixed $1,000 for 2030', () => {
    // Printed for 2027: $9,000 a family. The $1,000 from 55 never rises. At his 5%: 9,000 / 1.05 + 1,000 / 1.05^4 = 9,394.13.
    const limit = (d: ScenarioDraft) => depositLimitIn(d, { kind: 'hsa', ownerIndex: 0 }, 2030)
    expect(limit(withRates({ inflationPct: 5 }, DEV_SEEDS.date))).toBeCloseTo(9_394.13, 2)
    // On B9's path, 2.41% a year: 9,000 / 1.0241 + 1,000 / 1.0241^4 = 9,697.34.
    expect(limit(DEV_SEEDS.date)).toBeCloseTo(9_697.34, 2)
  })
})

describe('the stresses on top of his rates', () => {
  const facts: StressPlanFacts = { stockWeight: 0.6 } as StressPlanFacts
  const his = withRates({ stockPct: 7, bondPct: 3.5, inflationPct: 2 })
  const stressed = (id: 'lower-returns' | 'higher-inflation') => {
    const s = applyStress(his, { id, size: 1 }, facts)
    if (!s.ok) throw new Error('refused')
    return { params: s.editParams!(spine(his)), shift: s.inflationShift }
  }

  it('lower returns takes its point off his growth after inflation', () => {
    const { market } = stressed('lower-returns').params
    const mine = marketFor(his)
    expect(market.stock.mean).toBeCloseTo(mine.stock.mean - 0.01, 12)
    expect(market.bond.mean).toBeCloseTo(mine.bond.mean - 0.01, 12)
  })

  it('higher inflation by a point is his plan with 3% entered: the same growth, and the same prices in every year', () => {
    const { params, shift } = stressed('higher-inflation')
    const typed = withRates({ stockPct: 7, bondPct: 3.5, inflationPct: 3 })
    expect(params.market.stock.mean).toBeCloseTo(marketFor(typed).stock.mean, 9)
    expect(params.market.bond.mean).toBeCloseTo(marketFor(typed).bond.mean, 9)
    expect(validateParams(params)).toBeNull()
    const [a, b] = [priceFrameOf(his, shift), priceFrameOf(typed)]
    if (a === 0 || b === 0) throw new Error('both plans hold a rate')
    expect(a.rate! + a.points).toBeCloseTo(b.rate!, 12)
  })

  it('all of them at once still pass the engine’s own checks at his highest inflation', () => {
    const d = withRates({ inflationPct: 5.4 })
    const s = applyStresses(d, [{ id: 'higher-inflation', size: 3 }, { id: 'lower-returns', size: 3 }, { id: 'higher-taxes', size: 20 }], facts)
    if (!s.ok) throw new Error('refused')
    expect(validateParams(s.editParams!(spine(d)))).toBeNull()
  })
})

describe('the ranges', () => {
  it('growth’s range is after inflation, so it moves with the inflation beside it; inflation’s own does not', () => {
    // Bonds' best 30 years: 2.6%. 1.026 x 1.03 = 1.05678, 1.026 x 1.02 = 1.04652. Rounded down to a tenth.
    expect(enteredRange('bondPct', undefined).highest).toBe(5.6)
    expect(enteredRange('bondPct', { inflationPct: 2 }).highest).toBe(4.6)
    // Stocks' worst 20 years: 2.3%. 1.023 x 1.03 = 1.05369, rounded up.
    expect(enteredRange('stockPct', undefined).lowest).toBe(5.4)
    expect(enteredRange('inflationPct', { inflationPct: 2 })).toMatchObject({ lowest: 1.9, highest: 5.4 })
  })
})

describe('a saved strategy', () => {
  it('is judged against a run that names his rates: any box changes the fingerprint, and blank leaves it', () => {
    const of = (d: ScenarioDraft) => solverRunFingerprint(spine(d), [], { goal: 'pay-less-tax' }, { seedA: 1, tieTolerance: 0.01 })
    const seen = [retired, withRates({ stockPct: 7 }), withRates({ bondPct: 3 }), withRates({ inflationPct: 2 }), withRates({ inflationPct: 3 })].map(of)
    expect(new Set(seen).size).toBe(seen.length)
    expect(of({ ...retired })).toBe(seen[0])
  })
})

const SRC = fileURLToPath(new URL('../../', import.meta.url))
const sourcesOf = (dirs: readonly string[]): string[] =>
  dirs.flatMap((dir) =>
    (readdirSync(join(SRC, dir), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).map((f) => join(dir, f).replaceAll('\\', '/')),
  )
const read = (f: string): string => readFileSync(join(SRC, f), 'utf8')
/** A file with its comments out. */
const code = (f: string): string => read(f).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')
/** The arguments of a call, or the parameters of a signature (`types`: its angle brackets nest), from its open bracket on. */
function listAt(text: string, open: number, types: boolean): string[] {
  const out = ['']
  let depth = 0
  for (let i = open + 1; i < text.length; i++) {
    const c = text[i]!
    const arrow = c === '>' && text[i - 1] === '='
    if (depth === 0 && c === ')') return out.map((a) => a.trim())
    if ('([{'.includes(c) || (types && c === '<')) depth++
    else if (')]}'.includes(c) || (types && c === '>' && !arrow)) depth--
    if (depth === 0 && c === ',') out.push('')
    else out[out.length - 1] += c
  }
  return []
}

describe('one reader of the market', () => {
  const files = sourcesOf(['intake', 'ui', 'budget', 'store'])

  it('no file under src/intake, src/ui, src/budget or src/store imports `productionMarket` but the one home', () => {
    expect(files.length).toBeGreaterThan(200)
    const readers = files.filter((f) => /import[^;]*?\bproductionMarket\b[^;]*?from '@engine/.test(read(f)))
    expect(readers).toEqual(['intake/ownRates.ts'])
    expect(holdsOwnRates(retired)).toBe(false)
  })

  it('no page or builder prices a year of the plan on B9’s inflation: a bare 0 where a price frame goes compiles, so it is named here', () => {
    // Every function that takes a frame, and where in its list. A frame of 0 is B9's own path, whatever he entered.
    const takes = new Map<string, number>()
    for (const f of sourcesOf(['engine', 'intake', 'ui'])) {
      const text = code(f)
      for (const m of text.matchAll(/\b(?:function|const) (\w+)(?: = )?\(/g)) {
        const at = listAt(text, m.index + m[0].length - 1, true).findIndex((p) => /^\w+\??: PriceShift\b/.test(p))
        if (at !== -1) takes.set(m[1]!, at)
      }
    }
    expect([takes.get('cumulativePriceIndex'), takes.get('nominalDeflator'), takes.get('netWorthYears'), takes.get('loanBalancesReal')]).toEqual([1, 2, 6, 3])
    const bare = files.flatMap((f) => {
      const text = code(f)
      const calls = [...text.matchAll(/(?<!function )\b(\w+)\(/g)].flatMap((m) => {
        const args = () => listAt(text, m.index + m[0].length - 1, false)
        const at = takes.get(m[1]!)
        return (at !== undefined && args()[at] === '0') || (m[1] === 'priceShiftFor' && args()[2] === 'undefined') ? [`${f}: ${m[1]}`] : []
      })
      return [...calls, ...[...text.matchAll(/\b(?:priceShift|frame): 0\b/g)].map((m) => `${f}: ${m[0]}`)]
    })
    // Each of these prices a step into the plan's first year, or that year itself, which his inflation starts after.
    expect(bare.sort()).toEqual([
      'intake/intakeMap.ts: cpiGrowth', // the typical Medicare extras, from 2026 to the first year
      'intake/longTermCare.ts: cpiGrowth', // the surveyed cost of care, to the first year
      'intake/sanity.ts: priceShiftFor', // the first year's own deposit limits, twice
      'intake/sanity.ts: priceShiftFor',
      'ui/screens/profile/drawers/BudgetLines.tsx: frame: 0', // the context's blank, before any plan is in it
    ])
  })
})
