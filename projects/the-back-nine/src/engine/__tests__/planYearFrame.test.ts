/**
 * THE PLAN'S OWN DOLLARS (the 2027 figures' first commit; `priceIndex.ts`' header, "THE FRAME").
 *
 * A plan's figures are typed in the dollars of its first year. Every law figure must be read in the same dollars. Until
 * 2026-12-23 the law side was always in the price path's anchor year's dollars (2026), so a plan built in 2027 compared
 * 2027-dollar income with 2026-dollar lines: the register's *A plan built after the price index's anchor year mixes two
 * years' dollars…*.
 *
 * THE PROOF IS A CHANGE OF UNITS. A plan built in 2027 and a plan built in 2026 describe the same law in two units, and
 * one 2026 dollar is `k` 2027 dollars, where `k − 1` is the path's 2027 price rise. So for every calendar year from 2027:
 *   - a LINE (a bracket top, a frozen threshold, a premium, a limit) in the 2027 plan is `k` times the 2026 plan's;
 *   - a TAX on amounts `k` times as large, in the 2027 plan, is `k` times the 2026 plan's tax.
 * The anchors are the printed figures themselves: in its own first year a 2027 plan reads a frozen line as printed.
 *
 * `k` is typed here from the price path's source (the Trustees' near-term rate the constant cites), never read through
 * the function under test.
 */
import { describe, expect, it } from 'vitest'
import { additionalMedicareTax, irmaa, medicareCostTrend, niit, ssProvisionalThresholds } from '@engine/constants'
import { cumulativePriceIndex, frameDollarsPer, priceFrameYear, priceShiftFor, type PriceShift } from '@engine/priceIndex'
import {
  bracketsFor,
  deductionStack,
  netInvestmentIncomeTaxLine,
  ordinaryPlusCapitalGainsTax,
  taxableSocialSecurity,
} from '@engine/taxCore'
import { payrollTaxForYear } from '@engine/payrollTax'
import { boundPartBPricingSchedule, fplForHousehold, irmaaBillScalesFor, irmaaScheduleAsCompared } from '@engine/healthOverlay'

const ANCHOR = 2026
/** The path's near-term price rise a year, as the Trustees print it (`medicareCostTrend`'s citation). */
const NEAR_TERM = 0.0241
/** One 2026 dollar in 2027 dollars. */
const K = 1 + NEAR_TERM

const BUILT_2026: PriceShift = priceShiftFor(undefined, 2026, undefined)
const BUILT_2027: PriceShift = priceShiftFor(undefined, 2027, undefined)
const YEARS = [2027, 2028, 2030, 2035, 2036, 2050] as const

const close = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * 1e-12)
}

describe("the plan's own dollars: a plan's price frame starts in its own first year", () => {
  it('the premises: the anchor year and the near-term rate are the ones this file types', () => {
    expect(medicareCostTrend.value.anchorYear).toBe(ANCHOR)
    expect(medicareCostTrend.value.cpiNearTermAvg).toBe(NEAR_TERM)
  })

  it('a plan built in or before the anchor year keeps the frame it always had: the value 0', () => {
    expect(BUILT_2026).toBe(0)
    expect(priceShiftFor(undefined, 2020, undefined)).toBe(0)
    expect(priceShiftFor(0, 2024, undefined)).toBe(0)
    expect(priceFrameYear(0)).toBe(ANCHOR)
    expect(cumulativePriceIndex(2026, 0)).toBe(1)
    expect(cumulativePriceIndex(2027, 0)).toBe(K)
    expect(cumulativePriceIndex(2028, 0)).toBe(K * K)
  })

  it('a plan built after the anchor year carries its own year, and every run of it shares one frame value', () => {
    expect(BUILT_2027).toEqual({ points: 0, after: 2027 })
    expect(priceShiftFor(undefined, 2027, undefined)).toBe(BUILT_2027)
    expect(priceShiftFor(0, 2027, undefined)).toBe(BUILT_2027)
    expect(priceFrameYear(BUILT_2027)).toBe(2027)
    expect(priceShiftFor(0.03, 2027, undefined)).toEqual({ points: 0.03, after: 2027 })
  })

  it('its price level is 1 in its own first year and counts the path from there', () => {
    expect(cumulativePriceIndex(2026, BUILT_2027)).toBe(1)
    expect(cumulativePriceIndex(2027, BUILT_2027)).toBe(1)
    expect(cumulativePriceIndex(2028, BUILT_2027)).toBe(K)
    expect(cumulativePriceIndex(2030, BUILT_2027)).toBeCloseTo(K ** 3, 12)
    for (const year of YEARS) close(cumulativePriceIndex(year, BUILT_2027) * K, cumulativePriceIndex(year, 0))
  })

  it('a stress copy of it starts its extra inflation after its own first year, on that same base', () => {
    const stressed = priceShiftFor(0.03, 2027, undefined)
    expect(cumulativePriceIndex(2027, stressed)).toBe(1)
    expect(cumulativePriceIndex(2028, stressed)).toBeCloseTo(1 + NEAR_TERM + 0.03, 12)
    expect(cumulativePriceIndex(2029, stressed)).toBeCloseTo((1 + NEAR_TERM + 0.03) ** 2, 12)
  })

  it('a printed figure comes into the frame by the one step: 1 in its own year, the price rise either side of it', () => {
    expect(frameDollarsPer(2026, 0)).toBe(1)
    expect(frameDollarsPer(2027, BUILT_2027)).toBe(1)
    expect(frameDollarsPer(2026, BUILT_2027)).toBe(K)
    expect(frameDollarsPer(2027, 0)).toBe(1 / K)
    expect(frameDollarsPer(2028, BUILT_2027)).toBe(1 / K)
    // A stress never reaches the years already behind the plan.
    expect(frameDollarsPer(2026, priceShiftFor(0.03, 2027, undefined))).toBe(K)
    expect(() => frameDollarsPer(2026.5, 0)).toThrow(/integer table year/)
  })
})

describe("the plan's own dollars: in its first year a 2027 plan reads each frozen line as the law prints it", () => {
  it('the 3.8% surtax line, the Social Security lines and the Additional Medicare Tax line', () => {
    expect(netInvestmentIncomeTaxLine('mfj', 2027, BUILT_2027)).toBe(niit.value.thresholdMfj)
    expect(netInvestmentIncomeTaxLine('single', 2027, BUILT_2027)).toBe(niit.value.thresholdSingle)
    // $40,000 of benefit beside $30,000 of other income, joint: provisional income $50,000 sits in the 85% tier of the
    // printed $32,000 / $44,000 lines. Pub 915 Worksheet 1 by hand: 0.5 × (44,000 − 32,000) + 0.85 × (50,000 − 44,000).
    const { mfj } = ssProvisionalThresholds.value
    expect(mfj).toEqual({ fiftyPctOver: 32_000, eightyFivePctOver: 44_000 })
    expect(taxableSocialSecurity(30_000, 40_000, 'mfj', 2027, BUILT_2027)).toBeCloseTo(6_000 + 5_100, 9)
    // One worker on $300,000, joint: 0.9% of the $50,000 over the printed $250,000.
    expect(additionalMedicareTax.value.thresholdMfj).toBe(250_000)
    expect(payrollTaxForYear([300_000], 'mfj', 2027, BUILT_2027).additionalMedicare).toBeCloseTo(450, 9)
    // The same household in a plan built in 2026 meets a line one price rise lower in 2027, as it always has.
    expect(netInvestmentIncomeTaxLine('mfj', 2027, 0)).toBe(250_000 / K)
  })

  it('the Medicare premium of 2027 is the table’s own 2027 figure, not that figure in 2026 dollars', () => {
    const printed2027 = medicareCostTrend.value.premiums[0]!
    expect(printed2027.calendarYear).toBe(2027)
    close(boundPartBPricingSchedule(2027, 1, BUILT_2027, undefined)[0]!.baseMonthlyReal, printed2027.nominalMonthly)
    close(boundPartBPricingSchedule(2027, 1, 0, undefined)[0]!.baseMonthlyReal, printed2027.nominalMonthly / K)
  })
})

describe("the plan's own dollars: a plan built after the newest printed row carries that row forward", () => {
  it('the poverty line of a plan built in 2028 is the newest row in 2028 dollars, not that row a year low', () => {
    // The newest row is coverage year 2027's: $15,960 for one person and $5,680 for each more (HHS, January 2026).
    const printedForTwo = 15_960 + 5_680
    const built2028 = priceShiftFor(undefined, 2028, undefined)
    close(fplForHousehold(2, 2028, built2028), printedForTwo * K)
    close(fplForHousehold(2, 2027, BUILT_2027), printedForTwo)
    close(fplForHousehold(2, 2028, BUILT_2027), printedForTwo)
    // The same three figures in a 2026 plan's dollars, as they always were.
    close(fplForHousehold(2, 2028, 0), printedForTwo / K)
  })
})

describe("the plan's own dollars: the same law in two units (every line k times, every tax on k-times amounts k times)", () => {
  it('the bracket tops and the deduction stack, joint and single', () => {
    for (const year of YEARS) {
      for (const filing of ['mfj', 'single'] as const) {
        const in2026 = bracketsFor(filing, year, 0)
        const in2027 = bracketsFor(filing, year, BUILT_2027)
        expect(in2027.map((band) => band.rate)).toEqual(in2026.map((band) => band.rate))
        in2026.forEach((band, i) => {
          if (band.upTo === null) expect(in2027[i]!.upTo).toBeNull()
          else close(in2027[i]!.upTo!, band.upTo * K)
        })
        for (const count65 of [0, 1, 2]) {
          for (const magi of [0, 90_000, 400_000]) {
            close(deductionStack(filing, count65, magi * K, year, BUILT_2027, undefined), deductionStack(filing, count65, magi, year, 0, undefined) * K)
          }
        }
      }
    }
  })

  it('the whole federal tax, the taxed share of Social Security and the payroll tax', () => {
    const cases = [
      { ordinary: 40_000, gain: 0, investment: 0 },
      { ordinary: 95_000, gain: 30_000, investment: 30_000 },
      { ordinary: 180_000, gain: 250_000, investment: 260_000 },
      { ordinary: 12_000, gain: 110_000, investment: 110_000 },
      { ordinary: 700_000, gain: 400_000, investment: 420_000 },
    ]
    for (const year of YEARS) {
      for (const filing of ['mfj', 'single'] as const) {
        for (const c of cases) {
          for (const count65 of [0, 2]) {
            close(
              ordinaryPlusCapitalGainsTax(c.ordinary * K, c.gain * K, c.investment * K, filing, count65, year, BUILT_2027, undefined),
              ordinaryPlusCapitalGainsTax(c.ordinary, c.gain, c.investment, filing, count65, year, 0, undefined) * K,
            )
          }
        }
        for (const [other, benefit] of [
          [10_000, 30_000],
          [30_000, 40_000],
          [90_000, 55_000],
        ] as const) {
          close(taxableSocialSecurity(other * K, benefit * K, filing, year, BUILT_2027), taxableSocialSecurity(other, benefit, filing, year, 0) * K)
        }
        for (const wages of [[60_000], [150_000, 120_000], [260_000, 40_000]]) {
          const in2027 = payrollTaxForYear(wages.map((w) => w * K), filing, year, BUILT_2027)
          const in2026 = payrollTaxForYear(wages, filing, year, 0)
          close(in2027.socialSecurity, in2026.socialSecurity * K)
          close(in2027.medicare, in2026.medicare * K)
          close(in2027.additionalMedicare, in2026.additionalMedicare * K)
        }
      }
    }
  })

  it('the poverty line, the Medicare surcharge lines, the premium and both surcharge scales', () => {
    for (const year of YEARS) {
      for (const size of [1, 2, 4]) close(fplForHousehold(size, year, BUILT_2027), fplForHousehold(size, year, 0) * K)
      const in2026 = irmaaScheduleAsCompared(irmaa.value, year, 0)
      const in2027 = irmaaScheduleAsCompared(irmaa.value, year, BUILT_2027)
      in2026.tiers.forEach((tier, i) => {
        close(in2027.tiers[i]!.singleMagiThreshold, tier.singleMagiThreshold * K)
        close(in2027.tiers[i]!.mfjMagiThreshold, tier.mfjMagiThreshold * K)
        close(in2027.publishedLines[i]!.mfjMagiThreshold, in2026.publishedLines[i]!.mfjMagiThreshold * K)
      })
      close(in2027.oneNominalDollarReal, in2026.oneNominalDollarReal * K)
      const [price2026] = boundPartBPricingSchedule(year, 1, 0, undefined)
      const [price2027] = boundPartBPricingSchedule(year, 1, BUILT_2027, undefined)
      close(price2027!.baseMonthlyReal, price2026!.baseMonthlyReal * K)
      close(price2027!.scales.partB, price2026!.scales.partB * K)
      price2026!.scales.partDByTier.forEach((scale, i) => close(price2027!.scales.partDByTier[i]!, scale * K))
      // A step card prices a later bill in the frame its schedule was compared in.
      expect(irmaaBillScalesFor(in2027)).toEqual(boundPartBPricingSchedule(year + irmaa.value.magiLookbackYears, 1, BUILT_2027, undefined)[0]!.scales)
    }
  })
})
