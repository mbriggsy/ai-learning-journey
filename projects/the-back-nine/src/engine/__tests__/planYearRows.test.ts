/**
 * THE PRINTED ROWS, YEAR BY YEAR, ON TWO PLANS (the 2027 figures, ledger v30).
 *
 * A calendar year reads the newest row printed at or before it, in the dollars of the plan's own first year:
 *  - a plan built in 2026 reads 2026's row in 2026, and from 2027 on 2027's row ÷ 1.0241 (one year of the price path);
 *  - a plan built in 2027 reads 2027's row as printed;
 *  - the brackets, the standard deduction, the age-65 addition and the gains lines then lose 0.28% a year from the row's
 *    own year; the wage base and the deposit limits hold level.
 *
 * `planYearFrame.test.ts` proves the two plans agree with each other. This file pins the figures themselves, each worked
 * by hand from the printed ones: Rev. Proc. 2025-32 and 2026-35, 91 FR 67380, Notices 2025-67 and 2026-66, Rev. Procs.
 * 2025-19 and 2026-24, 91 FR 74570. A distinctive figure has one home in the constants, so it is read from its entry.
 */
import { describe, expect, it } from 'vitest'
import {
  annualAdditions415c2026,
  capitalGainsBreakpoints2027,
  chainedIndexGap,
  employerPlan2026,
  employerPlan2027,
  medicareCostTrend,
  oasdiWageBase,
  oasdiWageBase2027,
  partB2026,
} from '@engine/constants'
import { boundPartBPricingSchedule } from '@engine/healthOverlay'
import { payrollTaxForYear } from '@engine/payrollTax'
import { priceShiftFor, type PriceShift } from '@engine/priceIndex'
import { bracketsFor, capitalGainsBandsFor, deductionStack } from '@engine/taxCore'
import { annualAdditionsCeilingInYear, contributionCeilingInYear } from '@intake/sanity'

const BUILT_2026: PriceShift = priceShiftFor(undefined, 2026, undefined)
const BUILT_2027: PriceShift = priceShiftFor(undefined, 2027, undefined)
/** One 2026 dollar in 2027 dollars. */
const K = 1.0241
/** What an indexed tax figure keeps of its real value each year after its own table. */
const KEPT = 0.9972

const near = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected), `${actual} against ${expected}`).toBeLessThanOrEqual(Math.abs(expected) * 1e-12)
}
const topAt = (rate: number, year: number, frame: PriceShift): number => bracketsFor('mfj', year, frame).find((b) => b.rate === rate)!.upTo!
const gainsTops = (year: number, frame: PriceShift): number[] => capitalGainsBandsFor('mfj', year, frame).flatMap((b) => (b.upTo === null ? [] : [b.upTo]))
/** The joint standard deduction alone: nobody 65, income far past any senior bonus. */
const deduction = (year: number, frame: PriceShift): number => deductionStack('mfj', 0, 500_000, year, frame, undefined)

describe('the printed rows by calendar year, on a plan built in 2026 and one built in 2027', () => {
  it('the premises: the price step and the yearly shrink are the ones this file types', () => {
    expect(1 + medicareCostTrend.value.cpiNearTermAvg).toBe(K)
    expect(1 - chainedIndexGap.value.realShrinkPerYear).toBe(KEPT)
  })

  it('the joint 12% top: $100,800 in 2026, then 104,050 ÷ 1.0241 = $101,601 in 2027; $104,050 on the 2027 plan', () => {
    expect(topAt(0.12, 2026, BUILT_2026)).toBe(100_800)
    near(topAt(0.12, 2027, BUILT_2026), 104_050 / K)
    expect(Math.round(topAt(0.12, 2027, BUILT_2026))).toBe(101_601)
    expect(topAt(0.12, 2027, BUILT_2027)).toBe(104_050)
    // Two years on: 101,601.41 × 0.9972² = $101,033.23, and 104,050 × 0.9972² = $103,468.14.
    near(topAt(0.12, 2029, BUILT_2026), (104_050 / K) * KEPT ** 2)
    expect(topAt(0.12, 2029, BUILT_2026)).toBeCloseTo(101_033.23, 2)
    expect(topAt(0.12, 2029, BUILT_2027)).toBeCloseTo(103_468.14, 2)
    // Two shrinks into the new row, a 2026 plan’s top still sits above 2026's own.
    expect(topAt(0.12, 2029, BUILT_2026)).toBeGreaterThan(100_800)
  })

  it('the joint standard deduction: $32,200 in 2026, then 33,200 ÷ 1.0241 = $32,419 in 2027; $33,200 on the 2027 plan', () => {
    expect(deduction(2026, BUILT_2026)).toBe(32_200)
    near(deduction(2027, BUILT_2026), 33_200 / K)
    expect(Math.round(deduction(2027, BUILT_2026))).toBe(32_419)
    expect(deduction(2027, BUILT_2027)).toBe(33_200)
    // With both spouses 65 and past the bonus's phase-out: 33,200 + 2 × 1,700.
    expect(deductionStack('mfj', 2, 500_000, 2027, BUILT_2027, undefined)).toBe(36_600)
    near(deductionStack('mfj', 2, 500_000, 2027, BUILT_2026, undefined), 36_600 / K)
  })

  it('the joint 0% gains line: $98,900 in 2026, then 102,100 ÷ 1.0241 = $99,697 in 2027; $102,100 on the 2027 plan', () => {
    expect(gainsTops(2026, BUILT_2026)[0]).toBe(98_900)
    near(gainsTops(2027, BUILT_2026)[0]!, 102_100 / K)
    expect(Math.round(gainsTops(2027, BUILT_2026)[0]!)).toBe(99_697)
    expect(gainsTops(2027, BUILT_2027)).toEqual([102_100, capitalGainsBreakpoints2027.value.mfj.fifteenRateUpTo])
  })

  it('the wage base, read off the tax: pay far over it owes 6.2% of the base and no more', () => {
    const taxed = (year: number, frame: PriceShift): number => payrollTaxForYear([400_000], 'mfj', year, frame).socialSecurity / 0.062
    near(taxed(2026, BUILT_2026), oasdiWageBase.value)
    near(taxed(2027, BUILT_2026), oasdiWageBase2027.value / K)
    expect(Math.round(taxed(2027, BUILT_2026))).toBe(187_775)
    near(taxed(2027, BUILT_2027), oasdiWageBase2027.value)
    // SSA's own product for 2027: a worker at the base "would contribute $11,922.60".
    expect(payrollTaxForYear([400_000], 'mfj', 2027, BUILT_2027).socialSecurity).toBeCloseTo(11_922.6, 6)
    // Wage-indexed: held level, never shrunk with the chained figures.
    near(taxed(2040, BUILT_2026), oasdiWageBase2027.value / K)
    near(taxed(2040, BUILT_2027), oasdiWageBase2027.value)
  })

  it('each deposit limit: the 2026 print in 2026, the 2027 print ÷ 1.0241 after; the 2027 print on the 2027 plan', () => {
    const superBand = (plan: typeof employerPlan2027): number => plan.value.catchUpBands.find((b) => b.fromAge === 60)!.amount
    const at = (kind: '401k' | 'traditional-ira' | 'hsa', age: number, year: number, frame: PriceShift): number => contributionCeilingInYear(kind, age, year, frame)!
    const deferral2026 = employerPlan2026.value.electiveDeferral
    for (const [name, read, print2026, print2027, in2026Dollars] of [
      ['401(k)', (y: number, f: PriceShift) => at('401k', 45, y, f), deferral2026, 25_500, 24_900],
      ['401(k) at 50', (y: number, f: PriceShift) => at('401k', 50, y, f), deferral2026 + 8_000, 34_000, 33_200],
      ['401(k) at 60', (y: number, f: PriceShift) => at('401k', 60, y, f), deferral2026 + superBand(employerPlan2026), 25_500 + superBand(employerPlan2027), 36_373],
      ['IRA', (y: number, f: PriceShift) => at('traditional-ira', 45, y, f), 7_500, 7_500, 7_324],
      ['IRA at 50', (y: number, f: PriceShift) => at('traditional-ira', 50, y, f), 8_600, 8_600, 8_398],
      ['HSA family', (y: number, f: PriceShift) => at('hsa', 45, y, f), 8_750, 9_000, 8_788],
      ['HSA family at 55', (y: number, f: PriceShift) => at('hsa', 55, y, f), 9_750, 10_000, 9_765],
      ['§415(c)', (y: number, f: PriceShift) => annualAdditionsCeilingInYear(45, y, f), annualAdditions415c2026.value, 75_000, 73_235],
    ] as const) {
      expect(read(2026, BUILT_2026), `${name}, 2026`).toBe(print2026)
      near(read(2027, BUILT_2026), print2027 / K)
      expect(Math.round(read(2027, BUILT_2026)), `${name}, 2027 in 2026 dollars`).toBe(in2026Dollars)
      expect(read(2027, BUILT_2027), `${name}, 2027 as printed`).toBe(print2027)
    }
  })

  it('Medicare’s 2027 premium: CMS’s $209.40, so 209.40 ÷ 1.0241 = $204.47 a month on the 2026 plan', () => {
    const premium = (year: number, frame: PriceShift): number => boundPartBPricingSchedule(year, 1, frame, undefined)[0]!.baseMonthlyReal
    expect(premium(2026, BUILT_2026)).toBe(partB2026.value.standardPremiumMonthly)
    near(premium(2027, BUILT_2026), 209.4 / K)
    expect(premium(2027, BUILT_2026)).toBeCloseTo(204.47, 2)
    near(premium(2027, BUILT_2027), 209.4)
  })
})
