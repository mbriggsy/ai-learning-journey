import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { productionMarket } from '@engine/reference/methodology'
import { buildCandidateParams } from '@engine/dateSearch'
import { validateParams } from '@engine/simulate'
import type { OwnRates } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams, priceFramedSpendingForRun } from '../intakeMap'
import { loanBalancesReal } from '../loanBalances'
import { afterInflation, beforeInflation, enteredRange, holdsOwnRates, marketFor, priceFrameOf } from '../ownRates'
import { applyStress, applyStresses, type StressPlanFacts } from '../stress'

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

describe('one reader of the market', () => {
  it('no file under src/intake, src/ui, src/budget or src/store imports `productionMarket` but the one home', () => {
    const src = fileURLToPath(new URL('../../', import.meta.url))
    const files = ['intake', 'ui', 'budget', 'store'].flatMap((dir) =>
      (readdirSync(join(src, dir), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).map((f) => join(dir, f).replaceAll('\\', '/')),
    )
    expect(files.length).toBeGreaterThan(200)
    const readers = files.filter((f) => /import[^;]*?\bproductionMarket\b[^;]*?from '@engine/.test(readFileSync(join(src, f), 'utf8')))
    expect(readers).toEqual(['intake/ownRates.ts'])
    expect(holdsOwnRates(retired)).toBe(false)
  })
})
