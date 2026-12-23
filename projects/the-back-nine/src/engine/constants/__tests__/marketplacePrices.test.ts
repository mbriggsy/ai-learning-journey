/**
 * Note 26b's price list. Every expected dollar is typed from the published files (CMS's plan year 2027 QHP Landscape and
 * KFF's 2027 table, read 2026-12-21), never worked from B9's age curve (DND 012). CMS prints each age to the cent from a
 * price it does not print, so B9's figure can differ by a few cents a person.
 */
import { describe, expect, it } from 'vitest'
import {
  countyMarketplaceQuote,
  marketplaceCounties,
  marketplaceCountyPrices,
  marketplaceStateAverages,
  stateAverageMarketplaceQuote,
} from '@engine/constants'
import { quoteForwardToPlanYear, quoteInPlanYear, marketplaceGrowthFactors } from '@engine/healthOverlay'
import { cpiGrowth } from '@engine/priceIndex'

const near = (actual: number | undefined, printed: number, cents = 5): void => {
  expect(Math.abs((actual ?? Number.NaN) - printed), `${actual} against the printed ${printed}`).toBeLessThanOrEqual(cents / 100 + 1e-9)
}

describe('the county price list', () => {
  it('holds every county of the 29 HealthCare.gov states', () => {
    const { states, coverageYear } = marketplaceCountyPrices.value
    expect(coverageYear).toBe(2027)
    expect(Object.keys(states)).toHaveLength(29)
    expect(Object.values(states).flat()).toHaveLength(2019)
    expect(marketplaceCounties('NC')).toHaveLength(100)
    expect(marketplaceCounties('NC')[0]).toEqual({ fips: '37001', name: 'Alamance' })
    expect(marketplaceCounties('CA')).toEqual([])
    for (const [, name, benchmark, plan] of Object.values(states).flat()) {
      expect(benchmark, name).toBeGreaterThan(0)
      expect(plan, name).toBeGreaterThanOrEqual(benchmark)
    }
  })

  it('prices the second-lowest silver plan at the ages CMS prints', () => {
    // Mecklenburg: plan 77264NC0010060, second to 77264NC0010016 ($612.72 at 40).
    near(countyMarketplaceQuote('37119', [40])?.benchmarkMonthly, 625.94)
    near(countyMarketplaceQuote('37119', [50])?.benchmarkMonthly, 874.75)
    near(countyMarketplaceQuote('37119', [60])?.benchmarkMonthly, 1329.27)
    near(countyMarketplaceQuote('37119', [60, 60])?.benchmarkMonthly, 2658.54, 10)
    // Wake: plan 77264NC0010037.
    near(countyMarketplaceQuote('37183', [60])?.planMonthly, 1201.46)
    // Salt Lake: plan 68781UT0200007, on Utah's own age curve.
    near(countyMarketplaceQuote('49035', [40])?.benchmarkMonthly, 615.87)
    near(countyMarketplaceQuote('49035', [60])?.benchmarkMonthly, 1249.23)
  })

  it('leaves the extras out of the benchmark and keeps them in the price he pays', () => {
    // Miami-Dade: by the part that counts, 30252FL0220001 is second (99.31% of $1,576.43 at 60), behind a dearer plan.
    const quote = countyMarketplaceQuote('12086', [60])
    near(quote?.planMonthly, 1576.43)
    near(quote?.benchmarkMonthly, 1565.55, 10)
  })

  it('says where the ZIP code changes the benchmark, and returns null for a county not on the list', () => {
    expect(countyMarketplaceQuote('48209', [60])?.variesByZip).toBe(true)
    expect(countyMarketplaceQuote('37119', [60])?.variesByZip).toBe(false)
    expect(countyMarketplaceQuote('06037', [60])).toBeNull()
    expect(() => countyMarketplaceQuote('37119', [65])).toThrow(/21 to 64/)
  })
})

describe('the state averages', () => {
  it('agree with the county list where one price covers a whole state (two sources, read apart)', () => {
    for (const [state, printed] of [['AR', 757], ['DE', 876]] as const) {
      expect(marketplaceStateAverages.value.monthlyAtAge40[state]).toBe(printed)
      for (const { fips } of marketplaceCounties(state)) {
        expect(Math.round(countyMarketplaceQuote(fips, [40])!.planMonthly), fips).toBe(printed)
      }
    }
  })

  it('carry KFF’s printed figures for all 50 states and DC', () => {
    const { monthlyAtAge40 } = marketplaceStateAverages.value
    expect(Object.keys(monthlyAtAge40)).toHaveLength(51)
    expect(monthlyAtAge40).toMatchObject({ NC: 660, PA: 648, FL: 738, CA: 633, NY: 1041, VT: 1313, MD: 491, WY: 1190 })
    expect(stateAverageMarketplaceQuote('PA', [40])?.benchmarkMonthly).toBe(648)
    // New York charges every adult the same.
    expect(stateAverageMarketplaceQuote('NY', [30, 62])?.benchmarkMonthly).toBe(2082)
    expect(stateAverageMarketplaceQuote('PR', [40])).toBeNull()
  })
})

describe('a 2027 price in a plan built in 2026', () => {
  it('reaches 2027 as the printed price, not grown a second time', () => {
    const quote = quoteInPlanYear(1329.27, 2027, 2026)
    const [, in2027] = marketplaceGrowthFactors(2026, 2)
    expect(quote * in2027! * cpiGrowth(2026, 2027, 0)).toBeCloseTo(1329.27, 6)
    expect(quote).toBeCloseTo(1179.89, 2) // 1,329.27 × 624 / 703
  })
  it('is used as printed by a plan built in 2027 or later, and refuses a year with no published step', () => {
    expect(quoteInPlanYear(1329.27, 2027, 2027)).toBe(1329.27)
    expect(quoteInPlanYear(1329.27, 2027, 2028)).toBe(1329.27)
    expect(() => quoteInPlanYear(1329.27, 2028, 2026)).toThrow(/2028/)
  })
})

describe('a 2026 price in a plan that now starts later', () => {
  it('takes the published step into 2027, and undoes the step back', () => {
    expect(quoteForwardToPlanYear(624, 2026, 2027)).toBeCloseTo(703, 9)
    expect(quoteForwardToPlanYear(quoteInPlanYear(1329.27, 2027, 2026), 2026, 2027)).toBeCloseTo(1329.27, 9)
  })
  it('past the published years, is what the 2026 plan charges by then in that year’s dollars', () => {
    const growth = marketplaceGrowthFactors(2026, 11)
    for (const year of [2028, 2031, 2036]) expect(quoteForwardToPlanYear(1_000, 2026, year), String(year)).toBeCloseTo(1_000 * growth[year - 2026]! * cpiGrowth(2026, year, 0), 6)
    // 2028 by hand: the path's own rate over prices for 2028 (2.2%), on that year's price rise.
    expect(quoteForwardToPlanYear(703, 2027, 2028)).toBeCloseTo(703 * 1.022 * cpiGrowth(2027, 2028, 0), 6)
  })
  it('for the plan’s own year or a later one comes back as it is, and a price from before 2026 starts at 2026 as the growth does', () => {
    expect(quoteForwardToPlanYear(1_000, 2027, 2027)).toBe(1_000)
    expect(quoteForwardToPlanYear(1_000, 2028, 2027)).toBe(1_000)
    expect(quoteForwardToPlanYear(1_000, 2024, 2026)).toBe(1_000)
    expect(quoteForwardToPlanYear(624, 2024, 2027)).toBeCloseTo(703, 9)
  })
})
