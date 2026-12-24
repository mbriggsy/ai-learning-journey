/**
 * When the spousal part starts, and what delayed credits take off it: 42 U.S.C. 402(q)(1), (q)(3)(B)(ii), (q)(6), (k)(3)(A)
 * and (w)(1). Every figure is worked by hand from the statute's percentages, never from the engine's fractions:
 * the spousal cut is 25/36 of 1% for each of the first 36 months before full retirement age (25% in all) and 5/12 of 1% for
 * each month after them; the own cut is 5/9 of 1% (20% in all), then 5/12 of 1%; the credit is 2/3 of 1% a month. Each
 * monthly amount rounds down to the dime.
 */
import { describe, expect, it } from 'vitest'
import type { PersonInputs } from '@shared/model'
import { earningsTestSchedule } from '@engine/earningsTest'
import { bothAliveYearBenefit, survivorYearBenefit } from '@engine/benefitYear'
import { personOffsetsFor } from '@engine/simulate'
import { householdBenefits, spousalPartTurnsOnStartOrCredits, type BenefitPerson } from '@engine/socialSecurityBenefit'

const cents = (x: number): number => Math.round(x * 100)
const benefitOf = (monthly: number, claimAge: number, birthYear = 1964, birthMonth?: number): BenefitPerson => ({
  piaAnnual: monthly * 12,
  claimAge,
  birthYear,
  ...(birthMonth === undefined ? {} : { birthMonth }),
})
/** The lower earner's [own, spousal part], in dollars a month. */
const lowerOf = (lower: BenefitPerson, higher: BenefitPerson): readonly [number, number] => {
  const [b] = householdBenefits([lower, higher])
  return [cents(b!.ownAnnual / 12) / 100, cents(b!.spousalExcessAnnual / 12) / 100]
}
const START = 2026
const person = (over: Partial<PersonInputs> & { currentAge: number }): PersonInputs => ({
  sex: 'female',
  birthYear: START - over.currentAge,
  retirementAge: over.currentAge,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 67,
  ...over,
})

describe('the nine pairs: full benefits of $3,000 and $800 a month, both born in 1964 (full retirement age 67)', () => {
  // Half of $3,000 is $1,500, so the part before any cut is $700. At 62 her own is 30% off: $560. Beside a claim at 62 the
  // part starts 60 months early: 25% + 24 x 5/12% = 35% off, $455. Beside one at 67 or 70 it starts at 67 or later: whole.
  // At 70 her own is 24% more, $992, and the part is what is left to $1,500: $508. She gets $1,500 at 67 and at 70 alike.
  it.each([
    [62, 62, 560, 455],
    [62, 67, 560, 700],
    [62, 70, 560, 700],
    [67, 62, 800, 700],
    [67, 67, 800, 700],
    [67, 70, 800, 700],
    [70, 62, 992, 508],
    [70, 67, 992, 508],
    [70, 70, 992, 508],
  ])('the lower one at %i, the other at %i: own $%d and spousal $%d a month', (lower, higher, own, spousal) => {
    expect(lowerOf(benefitOf(800, lower), benefitOf(3_000, higher))).toEqual([own, spousal])
  })
})

describe('the credits, off the spousal part', () => {
  it('$36,000 and $14,400 a year, the lower one at 70: $18,000 in all, half of the other’s and no more', () => {
    // Her own: $1,200 a month and 24%, $1,488. Half of his: $1,500. The part: $12.
    expect(lowerOf(benefitOf(1_200, 70), benefitOf(3_000, 67))).toEqual([1_488, 12])
  })
  it('credits past half of the other’s full benefit leave no spousal part, never a negative one', () => {
    // Her own: $1,300 and 24%, $1,612, over $1,500.
    expect(lowerOf(benefitOf(1_300, 70), benefitOf(3_000, 67))).toEqual([1_612, 0])
  })
  it('one year of credits takes one year of credits off', () => {
    // At 68: $800 and 8%, $864; $1,500 less $864.
    expect(lowerOf(benefitOf(800, 68), benefitOf(3_000, 62))).toEqual([864, 636])
  })
})

describe('no record of their own', () => {
  it('waits for the other one, and is cut by the age it starts', () => {
    expect(lowerOf(benefitOf(0, 62), benefitOf(3_000, 70)), 'starts at 70').toEqual([0, 1_500])
    // The other at 64: 36 months early, 25% off.
    expect(lowerOf(benefitOf(0, 62), benefitOf(3_000, 64)), 'starts at 64').toEqual([0, 1_125])
    // No credit is ever earned on it.
    expect(lowerOf(benefitOf(0, 70), benefitOf(3_000, 62)), 'their own filing, at 70').toEqual([0, 1_500])
  })
})

describe('SSA’s own worked example, 20 CFR 404.410(b)', () => {
  it('$412.40, reduced for 28 months at 25/36 of 1%: $332.20', () => {
    // Half of $824.80 is $412.40. Hers, born May 1964: 67 in May 2031. His, born January 1962: 67 in January 2029, 28 before.
    expect(lowerOf(benefitOf(0, 62, 1964, 5), benefitOf(824.8, 67, 1962, 1))).toEqual([0, 332.2])
  })
})

describe('two birth years', () => {
  it('a lower earner two years younger is 65 when the other starts at 67, and 68 when they start at 70', () => {
    // 24 months early: 24 x 25/36% = 16.6667% off $700, $583.33.
    expect(lowerOf(benefitOf(800, 62, 1966), benefitOf(3_000, 67, 1964))).toEqual([560, 583.3])
    expect(lowerOf(benefitOf(800, 62, 1966), benefitOf(3_000, 70, 1964))).toEqual([560, 700])
  })
  it('an older lower earner is past full retirement age when the other starts at 62', () => {
    expect(lowerOf(benefitOf(800, 62, 1958), benefitOf(3_000, 62, 1966))[1]).toBe(700)
  })
  it('a full retirement age of 66 and 10 months: a start at 66 is ten months early', () => {
    // 10 x 25/36% = 6.9444% off $700, $651.39.
    expect(lowerOf(benefitOf(800, 62, 1959), benefitOf(3_000, 66, 1959))[1]).toBe(651.3)
    expect(lowerOf(benefitOf(800, 62, 1959), benefitOf(3_000, 67, 1959))[1]).toBe(700)
  })
})

describe('with birth months in', () => {
  // His $3,000 at 67, born June 1963: owed from June 2030. Hers $1,000 at 62; half of his less hers is $500.
  const him = benefitOf(3_000, 67, 1963, 6)
  it('counts the months from the start itself', () => {
    // Born January 1968: 67 in January 2035, 55 months after June 2030. 25% + 19 x 5/12% = 32.9167% off $500, $335.42.
    expect(lowerOf(benefitOf(1_000, 62, 1968, 1), him)[1]).toBe(335.4)
    // Born December 1963: owed from January 2026, and 67 in December 2030, six months after June: 4.1667% off, $479.17.
    expect(lowerOf(benefitOf(1_000, 62, 1963, 12), him)[1]).toBe(479.1)
    // Born June 1963: full retirement age in the very month he starts, so nothing comes off.
    expect(lowerOf(benefitOf(1_000, 62, 1963, 6), him)[1]).toBe(500)
  })
  it('her month blank: whole years, the age she turns that year', () => {
    // 62 in 2030: 60 months early, 35% off $500.
    expect(lowerOf(benefitOf(1_000, 62, 1968), him)[1]).toBe(325)
    expect(lowerOf(benefitOf(1_000, 62, 1963), him)[1], '67 that year').toBe(500)
  })
  it('his month blank: he starts in January, as his own checks do', () => {
    // Born December 1963, 67 in December 2030: eleven months after January 2030. 11 x 25/36% = 7.6389% off $500, $461.81.
    expect(lowerOf(benefitOf(1_000, 62, 1963, 12), benefitOf(3_000, 67, 1963))[1]).toBe(461.8)
  })
})

describe('in the run', () => {
  const he = person({ sex: 'male', currentAge: 62, pia: 36_000, socialSecurityClaimAge: 70 })
  const she = person({ currentAge: 62, pia: 9_600, socialSecurityClaimAge: 62 })

  it('pays the whole part from the year the other one starts', () => {
    const { offsets, higherClaimOffset } = personOffsetsFor([he, she])
    const at = (t: number) => bothAliveYearBenefit(t, offsets[1]!, higherClaimOffset)
    expect([at(7).own, at(7).spousal]).toEqual([6_720, 0])
    expect([at(8).own, at(8).spousal]).toEqual([6_720, 8_400]) // $700 a month
  })

  it('a survivor’s year reads none of it', () => {
    // Her widow’s benefit at 72 on a claim at 70: his $3,000 and 24%, $3,720 a month.
    const people = [he, she]
    const { offsets } = personOffsetsFor(people)
    expect(survivorYearBenefit(10, people, offsets, [10, 40])!.paid).toBe(44_640)
    const none = offsets.map((o) => ({ ...o, spousalExcessAnnual: 0 }))
    expect(survivorYearBenefit(10, people, none, [10, 40])).toEqual(survivorYearBenefit(10, people, offsets, [10, 40]))
  })

  it('months pay holds back come out of the months from the part’s own start', () => {
    // He starts at 64 (2028), so her part starts 36 months early: 25% off $700, $525. She works to 65 for $100,000 a year:
    // every check of 2026, 2027 and 2028 is held. Her own: 60 months less 36 leaves 24, 13.3333% off $800, $693.33.
    // The part: 36 less the 12 of 2028 leaves 24, 16.6667% off $700, $583.33. Both from the year after 67, 2032.
    const people = [{ ...he, socialSecurityClaimAge: 64 }, { ...she, retirementAge: 65, earnedIncomeReal: 100_000 }]
    const { offsets, higherClaimOffset } = personOffsetsFor(people)
    expect(offsets[1]!.spousalExcessAnnual).toBe(6_300)
    const s = earningsTestSchedule({ people, offsets, deathOffsets: [50, 50], higherClaimOffset, horizonYears: 10, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined })
    if (!s.tested) throw new Error('expected a tested path')
    expect(s.creditMonths[1]).toEqual({ own: 36, spousal: 12, widow: 0 })
    // His at 64: 36 months, 20% off $3,000, $2,400.
    expect(cents(s.paid[5]!), 'before the raise').toBe(12 * (240_000 + 56_000 + 52_500))
    expect(cents(s.paid[6]!), 'after it').toBe(12 * (240_000 + 69_330 + 58_330))
  })
})

describe('whose answer the change reaches', () => {
  it.each([
    ['the other one starts later', 800, 62, 70, true],
    ['delayed credits', 800, 70, 67, true],
    ['both start at 62', 800, 62, 62, false],
    ['both start at 67', 800, 67, 67, false],
    ['the lower one starts last, before 67', 800, 65, 62, false],
    ['exactly half', 1_500, 62, 70, false],
    ['over half', 2_000, 70, 62, false],
  ])('%s', (_label, lower, lowerAge, higherAge, reached) => {
    expect(spousalPartTurnsOnStartOrCredits([benefitOf(lower, lowerAge), benefitOf(3_000, higherAge)])).toBe(reached)
    expect(spousalPartTurnsOnStartOrCredits([benefitOf(3_000, higherAge), benefitOf(lower, lowerAge)]), 'typed the other way round').toBe(reached)
  })
  it('one person: never', () => expect(spousalPartTurnsOnStartOrCredits([benefitOf(800, 70)])).toBe(false))
})
