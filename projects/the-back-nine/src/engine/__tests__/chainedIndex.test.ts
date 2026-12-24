/**
 * The federal figures the law raises by the CHAINED price index lose a little of their real value every year after their
 * newest printing: the brackets, the standard deduction, its age-65 addition and the capital-gains lines.
 *
 * A calendar year reads the newest printed row at or before it. In a plan built in 2026, 2026 reads the 2026 row as
 * printed, and 2027 on reads the 2027 row divided by the one year of prices between them (2.41%, the Trustees' near-term
 * average), then 0.28% less each year after 2027. In a plan built in 2027 that row is already in the plan's dollars.
 *
 * Every expected figure is worked here from the printed tables (2026: Rev. Proc. 2025-32 §4.01, §4.03, §4.14; 2027:
 * Rev. Proc. 2026-35; both pinned in `constants.shape.test.ts`), the 2.41% and the 0.28%, retyped, never read off the
 * functions under test (DND 012).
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
import {
  capitalGainsBreakpoints2027,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle,
  ordinaryBracketsSingle2027,
  type OrdinaryBracket,
} from '@engine/constants'

/** What a figure printed for 2027 keeps by `year`, by hand. */
const kept = (year: number): number => 0.9972 ** (year - 2027)
/** One printed 2027 dollar in 2026 dollars. */
const BACK_ONE_YEAR = 1 / 1.0241
/** One printed 2027 dollar of a chained figure in `year` (2027 on), in the dollars of a plan built in 2026. */
const law = (year: number): number => kept(year) * BACK_ONE_YEAR

/** A printed table as [rate, top] pairs, the open band's top Infinity. */
const printed = (table: readonly OrdinaryBracket[]): readonly (readonly [number, number])[] => table.map((b) => [b.rate, b.upTo ?? Infinity])
const JOINT_2026 = printed(ordinaryBracketsMFJ.value)
const SINGLE_2026 = printed(ordinaryBracketsSingle.value)
const JOINT = printed(ordinaryBracketsMFJ2027.value)
const SINGLE = printed(ordinaryBracketsSingle2027.value)

/** The layered tax by hand: each band's slice at its rate, every printed top worth `per` dollars. */
const taxByHand = (taxable: number, table: typeof JOINT, per: number): number =>
  table.reduce((sum, [rate, top], i) => {
    const low = i === 0 ? 0 : table[i - 1]![1] * per
    return sum + rate * Math.max(0, Math.min(taxable, top * per) - low)
  }, 0)

const expectTops = (got: readonly OrdinaryBracket[], table: typeof JOINT, per: number): void => {
  expect(got.map((b) => b.rate)).toEqual(table.map(([rate]) => rate))
  got.forEach((b, i) => {
    if (b.upTo === null) expect(table[i]![1]).toBe(Infinity)
    else expect(b.upTo).toBeCloseTo(table[i]![1] * per, 6)
  })
}

describe('chained-indexed federal figures, after inflation', () => {
  it('keep their whole value in each printed year and 0.28% less each year after the newest one', () => {
    expect([2020, 2025, 2026, 2027].map(chainedIndexShare)).toEqual([1, 1, 1, 1])
    expect(chainedIndexShare(2028)).toBeCloseTo(0.9972, 12)
    expect(chainedIndexShare(2035)).toBeCloseTo(0.977818295, 9)
    expect(chainedIndexShare(2046)).toBeCloseTo(0.9481196048, 10)
    expect(() => chainedIndexShare(Number.NaN)).toThrow(/integer calendar year/)
  })

  it('a plan built in 2026: 2026 reads its own printed tops, and every later top is 2027’s, one year of prices back and shrinking; no rate moves', () => {
    for (const [filing, first, table] of [['mfj', JOINT_2026, JOINT], ['single', SINGLE_2026, SINGLE]] as const) {
      expectTops(bracketsFor(filing, 2026, 0), first, 1)
      for (const year of [2027, 2028, 2035, 2046]) expectTops(bracketsFor(filing, year, 0), table, law(year))
    }
    // The joint 12% top: $100,800 in 2026, then $104,050 ÷ 1.0241 = $101,601 in 2027, $99,348 in 2035 and $96,330 in 2046.
    const top = (year: number): number => Math.round(bracketsFor('mfj', year, 0)[1]!.upTo!)
    expect([2026, 2027, 2035, 2046].map(top)).toEqual([100_800, 101_601, 99_348, 96_330])
  })

  it('a plan built in 2027 reads the 2027 row as printed, then 0.28% less each year', () => {
    const built2027 = priceShiftFor(undefined, 2027, undefined)
    for (const year of [2027, 2028, 2046]) {
      expectTops(bracketsFor('mfj', year, built2027), JOINT, kept(year))
      expectTops(bracketsFor('single', year, built2027), SINGLE, kept(year))
    }
    // The joint 12% top: $104,050, then $103,759 in 2028.
    expect(bracketsFor('mfj', 2027, built2027)[1]!.upTo).toBe(104_050)
    expect(Math.round(bracketsFor('mfj', 2028, built2027)[1]!.upTo!)).toBe(103_759)
    // $150,000 joint, both 65, in 2040: the same closed form in the plan's own dollars.
    const taxable = 150_000 - 36_600 * kept(2040)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, built2027)).toBeCloseTo(taxByHand(taxable, JOINT, kept(2040)), 6)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, built2027)).toBeCloseTo(14_709.9899, 3)
  })

  it('the standard deduction and its age-65 addition move together', () => {
    // 2026 as printed. Joint, both 65: 32,200 + 2 × 1,650, plus the senior bonus, $12,000 at this income.
    expect(deductionStack('mfj', 2, 140_000, 2026, 0, undefined)).toBeCloseTo(35_500 + 12_000, 6)
    // 2027's row. Joint, both 65: 33,200 + 2 × 1,700. Single, 65: 16,600 + 2,100. After 2028, so no senior bonus.
    expect(deductionStack('mfj', 2, 150_000, 2035, 0, undefined)).toBeCloseTo(36_600 * law(2035), 6)
    expect(deductionStack('single', 1, 80_000, 2046, 0, undefined)).toBeCloseTo(18_700 * law(2046), 6)
  })

  it('the same real income pays more in a later year: $150,000 joint and $80,000 single, both worked by hand', () => {
    for (const year of [2035, 2046]) {
      const joint = taxByHand(150_000 - 36_600 * law(year), JOINT, law(year))
      const single = taxByHand(80_000 - 18_700 * law(year), SINGLE, law(year))
      expect(ordinaryIncomeTax(150_000, 'mfj', 2, year, 0)).toBeCloseTo(joint, 6)
      expect(ordinaryIncomeTax(80_000, 'single', 1, year, 0)).toBeCloseTo(single, 6)
      expect(ordinaryPlusCapitalGainsTax(150_000, 0, 0, 'mfj', 2, year, 0, undefined)).toBeCloseTo(joint, 6)
    }
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2035, 0)).toBeCloseTo(14_888.2578, 3)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2046, 0)).toBeCloseTo(15_438.3549, 3)
    expect(ordinaryIncomeTax(80_000, 'single', 1, 2035, 0)).toBeCloseTo(8_460.1058, 3)
    expect(ordinaryIncomeTax(80_000, 'single', 1, 2046, 0)).toBeCloseTo(8_737.7064, 3)
  })

  it('a gain the 0% band held in 2026 and 2027 is partly taxed in 2046, when the line reads $94,525', () => {
    // The joint 0% line: $98,900 in 2026, then $102,100 ÷ 1.0241 = $99,697 in 2027 and 0.28% less each year after.
    expect(capitalGainsTax(18_900, 80_000, 'mfj', 2026, 0)).toBe(0)
    expect(capitalGainsTax(18_901, 80_000, 'mfj', 2026, 0)).toBeCloseTo(0.15, 9)
    expect(capitalGainsTax(18_901, 80_000, 'mfj', 2027, 0)).toBe(0)
    expect(capitalGainsTax(18_900, 80_000, 'mfj', 2046, 0)).toBeCloseTo(0.15 * (98_900 - 102_100 * law(2046)), 6)
    expect(capitalGainsTax(18_900, 80_000, 'mfj', 2046, 0)).toBeCloseTo(656.256, 3)
    // The 15% line falls too: $586,592 in 2046, inside a $50,000 gain stacked on $570,000.
    const line = capitalGainsBreakpoints2027.value.mfj.fifteenRateUpTo * law(2046)
    expect(Math.round(line)).toBe(586_592)
    expect(capitalGainsTax(50_000, 570_000, 'mfj', 2046, 0)).toBeCloseTo(0.15 * (line - 570_000) + 0.2 * (620_000 - line), 6)
  })
})

describe('a higher-inflation stress', () => {
  // The yearly 0.28% is a gap between two price indexes, so a stress never widens it. But the 2027 row is printed in 2027
  // dollars, and in a plan built in 2026 the year of prices between them runs 3 points faster.
  const stressedPer = (year: number): number => kept(year) / (1.0241 + 0.03)

  it('lowers a row printed after the plan’s first year: every 2027 line in a plan built in 2026, by the one year’s extra prices', () => {
    const stressed = priceShiftFor(0.03, 2026, undefined)
    // 2026 is the plan's own year: its row does not move.
    expectTops(bracketsFor('mfj', 2026, stressed), JOINT_2026, 1)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2026, stressed)).toBe(ordinaryIncomeTax(150_000, 'mfj', 2, 2026, 0))
    for (const year of [2027, 2040]) {
      expectTops(bracketsFor('mfj', year, stressed), JOINT, stressedPer(year))
      expectTops(bracketsFor('single', year, stressed), SINGLE, stressedPer(year))
    }
    expect(Math.round(bracketsFor('mfj', 2027, stressed)[1]!.upTo!)).toBe(98_710)
    // 2040, past the senior bonus: the deduction is lower and the same income pays more, by the hand figures.
    expect(deductionStack('mfj', 2, 150_000, 2040, stressed, undefined)).toBeCloseTo(36_600 * stressedPer(2040), 6)
    const byHand = taxByHand(150_000 - 36_600 * stressedPer(2040), JOINT, stressedPer(2040))
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, stressed)).toBeCloseTo(byHand, 6)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, stressed)).toBeCloseTo(15_648.6955, 3)
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, 0)).toBeCloseTo(15_140.4062, 3)
    // No further loss after 2027: the stressed line keeps the same share of the plain one in every later year.
    const share = (year: number): number => bracketsFor('mfj', year, stressed)[1]!.upTo! / bracketsFor('mfj', year, 0)[1]!.upTo!
    expect(share(2027)).toBeCloseTo(1.0241 / 1.0541, 12)
    expect(share(2046)).toBeCloseTo(1.0241 / 1.0541, 12)
  })

  it('leaves a plan built in 2027 untouched: its row is already in the plan’s dollars', () => {
    const plain = priceShiftFor(undefined, 2027, undefined)
    const stressed = priceShiftFor(0.03, 2027, undefined)
    expect(stressed).not.toBe(plain)
    for (const year of [2027, 2028, 2040]) {
      expect(bracketsFor('mfj', year, stressed)).toEqual(bracketsFor('mfj', year, plain))
      expect(bracketsFor('single', year, stressed)).toEqual(bracketsFor('single', year, plain))
    }
    expectTops(bracketsFor('mfj', 2040, stressed), JOINT, kept(2040))
    expect(deductionStack('mfj', 2, 150_000, 2040, stressed, undefined)).toBe(deductionStack('mfj', 2, 150_000, 2040, plain, undefined))
    expect(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, stressed)).toBe(ordinaryIncomeTax(150_000, 'mfj', 2, 2040, plain))
  })
})
