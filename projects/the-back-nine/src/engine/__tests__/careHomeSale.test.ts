/**
 * Long-term care's home sale (`SimulationParams.careHome.homeSale`): the home sells in each future's own year, the first
 * in which everyone still living is in a care home.
 *
 * Expected figures are worked by hand in each comment (DND 012), from 26 U.S.C. §121 and Publication 523: $500,000 of a
 * main home's gain left out for the two of them, $250,000 for one, and the smaller one where anyone's care began four or
 * more years before the sale (§121(d)(7)). One test holds a run to the dated home sale the year loop already prices.
 */
import { describe, it, expect } from 'vitest'
import { simulate, validateParams, type SimOutput } from '@engine/simulate'
import { careHomeSaleItem } from '@engine/longTermCare'
import { homeSaleTaxableGain } from '@engine/homeSale'
import { workingYearTaxReachOfRun } from '@engine/dateSearch'
import { consumedConstantEntries } from '@engine/validation/consumedConstants'
import type { CareCostForPerson, CareHomeParams, CareHomeSaleParams, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

const H = 30
const START = 2026
const retiree = (over: Partial<PersonInputs> = {}): PersonInputs => ({
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 65,
  ...over,
})
const flat = (v: number): number[] => new Array<number>(H).fill(v)
const BY_YEAR: readonly number[] = Array.from({ length: H }, (_, t) => 50_000 + 100 * t)
const care = (years: number): CareCostForPerson => ({ years, costByYearReal: BY_YEAR })
/** $900,000 after fees, $300,000 paid: a $600,000 gain. $300,000 kept. */
const SALE: CareHomeSaleParams = { soldForReal: 900_000, cashReal: 300_000, paidDollars: 300_000, excludable: true, deflatorByYear: flat(1) }
const box = (over: Partial<CareHomeSaleParams> = {}): CareHomeParams => ({ inCareHome: [true, true], homeSale: { ...SALE, ...over } })
const overlayWith = (taxable: number, over: Partial<OverlayParams> = {}): OverlayParams => ({
  taxEnabled: true,
  rmdEnabled: false,
  startCalendarYear: START,
  buckets: { taxable, pretax: 0, roth: 0 },
  initialTaxableBasis: taxable,
  filing: 'mfj',
  ...over,
})
/** No growth, no income, both lives to year 30: every future is the same. */
const paramsWith = (over: Partial<SimulationParams> = {}, savings = 2_000_000): SimulationParams => ({
  initialPortfolio: savings,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
  paths: 5,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  longTermCare: [care(2), care(3)],
  careHome: box({ soldForReal: 700_000 }),
  overlay: overlayWith(savings),
  ...over,
})
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}

describe('the sale one future gets', () => {
  const at = (a: number, b: number, deaths: readonly number[], homeBox = box()) => careHomeSaleItem([care(a), care(b)], homeBox, deaths, START)

  it('falls in the year everyone still living is in a care home, at that year’s own prices', () => {
    // Deaths in years 20 and 21, care for two years and three: both are in care from year 18, which is 2044.
    const item = at(2, 3, [20, 21], box({ deflatorByYear: Array.from({ length: H }, (_, t) => 1 + t / 100) }))
    expect(item).toEqual({ year: 2044, cashReal: 300_000, homeSale: { soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: 1.18 } })
  })

  it('never comes where the last to die is at home, or past the run’s last year', () => {
    expect(careHomeSaleItem([care(2), null], { ...box(), inCareHome: [true, false] }, [10, 25], START)).toBeUndefined()
    expect(at(2, 2, [40, 41])).toBeUndefined()
  })

  it('leaves out $500,000 of the gain for the two of them, and $250,000 where anyone’s care began four or more years before', () => {
    const taxed = (a: number, b: number, deaths: readonly number[]): number => {
      const item = at(a, b, deaths)!
      return homeSaleTaxableGain(item.homeSale!, item.year - START, deaths).taxedReal
    }
    // $600,000 of gain. Both living at the sale in year 18: $600,000 − $500,000.
    expect(taxed(2, 3, [20, 21])).toBe(100_000)
    // Person 0 in care from year 15, three years before: still $500,000. From year 14, four years: $600,000 − $250,000.
    expect(taxed(5, 3, [20, 21])).toBe(100_000)
    expect(taxed(6, 3, [20, 21])).toBe(350_000)
    // Person 0 gone from year 18: the sale is in the first year alone, still the joint amount. Gone from 17: the second.
    expect(taxed(2, 3, [18, 21])).toBe(100_000)
    expect(taxed(2, 3, [17, 21])).toBe(350_000)
  })
})

describe('the whole run (a balance added up outside the engine)', () => {
  it('the kept money joins savings at the end of the sale’s year', () => {
    // Spending 30 × $40,000 = $1,200,000. Care: $52,800 + $52,900 and $52,700 + $52,800 + $52,900 = $264,100.
    // $2,000,000 − $1,464,100 = $535,900. Sold for $700,000 with $300,000 paid: a $400,000 gain, all left out, no tax.
    // $535,900 + $300,000 = $835,900.
    const { careHome: _box, ...off } = paramsWith()
    for (const left of dist(simulate(off, 7)).terminalValuesReal) expect(left).toBeCloseTo(535_900, 4)
    for (const left of dist(simulate(paramsWith(), 7)).terminalValuesReal) expect(left).toBeCloseTo(835_900, 4)
  })

  it('a future whose money runs out in that year never gets it', () => {
    // $1,250,000 pays 28 years ($1,120,000) and year 27’s care ($52,700), and leaves $77,300. Year 28 costs $145,600.
    const d = dist(simulate(paramsWith({}, 1_250_000), 7))
    expect(d.survivalFraction).toBe(0)
    expect([...d.depletionYears]).toEqual([28, 28, 28, 28, 28])
  })

  it('is the dated home sale the year loop already prices, in every figure: the gain’s tax included', () => {
    // The sale falls in year 28 of every future, 2054. A gain the exclusion does not cover, so tax is owed.
    const items = [{ year: START + 5, cashReal: 10_000 }]
    const sale = { ...SALE, soldForReal: 1_200_000, deflatorByYear: flat(1.5) }
    const care28 = paramsWith({ careHome: { ...box(), homeSale: sale }, overlay: overlayWith(2_000_000, { oneTimeInflows: items }) })
    const { careHome: _box, ...rest } = care28
    const { deflatorByYear: _d, cashReal, ...figures } = sale
    const dated = { ...rest, overlay: overlayWith(2_000_000, { oneTimeInflows: [...items, { year: START + 28, cashReal, homeSale: { ...figures, deflator: 1.5 } }] }) }
    expect(dist(simulate(care28, 7))).toEqual(dist(simulate(dated, 7)))
    const untaxed = dist(simulate(paramsWith({ careHome: { ...box(), homeSale: { ...sale, soldForReal: 700_000 } }, overlay: overlayWith(2_000_000, { oneTimeInflows: items }) }), 7))
    expect(dist(simulate(care28, 7)).terminalValuesReal[0]!, '[non-vacuity] the tax was charged').toBeLessThan(untaxed.terminalValuesReal[0]! - 1_000)
  })
})

describe('what else reads a sale', () => {
  it('a state’s home-sale treatment is listed as consumed, and a working plan’s tax reads as reached', () => {
    const keys = (p: SimulationParams) => consumedConstantEntries(p).map((c) => c.key).filter((k) => k.includes('HomeSale'))
    const nc = paramsWith({ overlay: overlayWith(2_000_000, { retirementState: 'NC' }) })
    const { careHome: _box, ...off } = nc
    expect(keys(nc).length).toBeGreaterThan(0)
    expect(keys(off)).toEqual([])
    const working = paramsWith({ people: [retiree({ retirementAge: 72, earnedIncomeReal: 50_000 }), retiree()], overlay: overlayWith(2_000_000, { accumulation: { contributionsByPerson: [{}, {}] } }) })
    const { careHome: _off, ...plain } = working
    expect([workingYearTaxReachOfRun(working), workingYearTaxReachOfRun(plain)]).toEqual(['priced', 'unpriced'])
  })

  it('validateParams passes a whole sale and names a malformed one', () => {
    expect(validateParams(paramsWith())).toBeNull()
    const refused: readonly [string, Partial<SimulationParams>, RegExp][] = [
      ['tax off', { overlay: { ...overlayWith(2_000_000), taxEnabled: false } }, /needs taxEnabled/],
      ['a second home sale', { overlay: overlayWith(2_000_000, { oneTimeInflows: [{ year: 2030, cashReal: 0, homeSale: { soldForReal: 1, paidDollars: 0, excludable: false, deflator: 1 } }] }) }, /already sells a home/],
      ['a bad figure', { careHome: box({ cashReal: Number.NaN }) }, /figures invalid/],
      ['a short deflator list', { careHome: box({ deflatorByYear: [1] }) }, /deflatorByYear invalid/],
      ['a deflator of 0', { careHome: box({ deflatorByYear: flat(0) }) }, /deflatorByYear invalid/],
    ]
    for (const [name, over, reason] of refused) expect(validateParams(paramsWith(over)), name).toMatch(reason)
  })
})
