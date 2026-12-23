/**
 * The federal figures the law raises by the CHAINED price index lose a little of their real value every year (the finish
 * plan's step 8, item 3): the brackets, the standard deduction, its age-65 addition and the capital-gains lines.
 *
 * Every expected figure is worked here from the printed 2026 tables (Rev. Proc. 2025-32 §4.01, §4.03, §4.14, pinned in
 * `constants.shape.test.ts`) and the 0.28% a year, retyped, never read off the functions under test (DND 012).
 */
import { describe, it, expect } from 'vitest'
import {
  bracketsFor,
  capitalGainsTax,
  chainedIndexShare,
  deductionStack,
  ordinaryIncomeTax,
  ordinaryPlusCapitalGainsTax,
} from '@engine/taxCore'
import { priceShiftFor } from '@engine/priceIndex'
import { capitalGainsBreakpoints, ordinaryBracketsMFJ, ordinaryBracketsSingle, type OrdinaryBracket } from '@engine/constants'

/** What a chained-indexed figure keeps by `year`, by hand. */
const kept = (year: number): number => 0.9972 ** (year - 2026)

/** The printed 2026 table as [rate, top] pairs, the open band's top Infinity. */
const printed = (table: readonly OrdinaryBracket[]): readonly (readonly [number, number])[] => table.map((b) => [b.rate, b.upTo ?? Infinity])
const JOINT = printed(ordinaryBracketsMFJ.value)
const SINGLE = printed(ordinaryBracketsSingle.value)

/** The layered tax by hand: each band's slice at its rate, the tops shrunk to `year`. */
const taxByHand = (taxable: number, table: typeof JOINT, year: number): number =>
  table.reduce((sum, [rate, top], i) => {
    const low = i === 0 ? 0 : table[i - 1]![1] * kept(year)
    return sum + rate * Math.max(0, Math.min(taxable, top * kept(year)) - low)
  }, 0)

describe('chained-indexed federal figures, after inflation', () => {
  it('keep their whole value through 2026 and 0.28% less each year after', () => {
    expect([2020, 2025, 2026].map(chainedIndexShare)).toEqual([1, 1, 1])
    expect(chainedIndexShare(2027)).toBeCloseTo(0.9972, 12)
    expect(chainedIndexShare(2035)).toBeCloseTo(0.9750804038, 10)
    expect(chainedIndexShare(2046)).toBeCloseTo(0.9454648699, 10)
    expect(() => chainedIndexShare(Number.NaN)).toThrow(/integer calendar year/)
  })

  it('every bracket top shrinks, on both filings, and no rate moves', () => {
    for (const [filing, table] of [['mfj', JOINT], ['single', SINGLE]] as const) {
      for (const year of [2026, 2035, 2046]) {
        const got = bracketsFor(filing, year, 0)
        expect(got.map((b) => b.rate)).toEqual(table.map(([rate]) => rate))
        got.forEach((b, i) => {
          if (b.upTo === null) expect(table[i]![1]).toBe(Infinity)
          else expect(b.upTo).toBeCloseTo(table[i]![1] * kept(year), 6)
        })
      }
    }
    // The joint 12% top, $100,800, reads $98,288 in 2035 and $95,303 in 2046.
    expect(Math.round(bracketsFor('mfj', 2035, 0)[1]!.upTo!)).toBe(98_288)
    expect(Math.round(bracketsFor('mfj', 2046, 0)[1]!.upTo!)).toBe(95_303)
  })

  it('the standard deduction and its age-65 addition shrink together', () => {
    // Joint, both 65: 32,200 + 2 × 1,650. Single, 65: 16,100 + 2,050. After 2028, so no senior bonus.
    expect(deductionStack('mfj', 2, 150_000, 2035, 0)).toBeCloseTo(35_500 * kept(2035), 6)
    expect(deductionStack('single', 1, 80_000, 2046, 0)).toBeCloseTo(18_150 * kept(2046), 6)
  })

  it('the same real income pays more in a later year: $150,000 joint and $80,000 single, both worked by hand', () => {
    for (const year of [2035, 2046]) {
      const joint = taxByHand(150_000 - 35_500 * kept(year), JOINT, year)
      const single = taxByHand(80_000 - 18_150 * kept(year), SINGLE, year)
      expect(ordinaryIncomeTax(150_000, 'mfj', 2, year, 0)).toBeCloseTo(joint, 6)
      expect(ordinaryIncomeTax(80_000, 'single', 1, year, 0)).toBeCloseTo(single, 6)
      expect(ordinaryPlusCapitalGainsTax(150_000, 0, 0, 'mfj', 2, year, 0)).toBeCloseTo(joint, 6)
    }
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2046, 0)).toBeCloseTo(15_616.6829, 3)
    expect(ordinaryIncomeTax(80_000, 'single', 1, 2046, 0)).toBeCloseTo(8_825.1405, 3)
  })

  it('a gain the 0% band held in 2026 is partly taxed in 2046, when the $98,900 line reads $93,506', () => {
    expect(capitalGainsTax(18_900, 80_000, 'mfj', 2026, 0)).toBe(0)
    expect(capitalGainsTax(18_900, 80_000, 'mfj', 2046, 0)).toBeCloseTo(0.15 * (98_900 - 98_900 * kept(2046)), 6)
    // The 15% line falls too.
    const line = capitalGainsBreakpoints.value.mfj.fifteenRateUpTo * kept(2046)
    expect(capitalGainsTax(50_000, 600_000, 'mfj', 2046, 0)).toBeCloseTo(0.2 * (650_000 - Math.max(600_000, line)) + 0.15 * Math.max(0, line - 600_000), 6)
  })

  it('a higher-inflation stress leaves these lines where they are: the gap is between two price indexes', () => {
    const stressed = priceShiftFor(0.03, 2026)
    expect(deductionStack('mfj', 2, 150_000, 2040, stressed)).toBe(deductionStack('mfj', 2, 150_000, 2040, 0))
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, stressed)).toBe(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, 0))
  })
})
