/**
 * The claim year by its checks, and the held-back months by the real birth month (docs/plans/features/birth-month-build-spec.md).
 *
 * EVERY EXPECTED FIGURE IS WORKED BY HAND FROM THE LAW (DND 012), never read off the engine:
 *  - 20 CFR 404.311: owed from the month the claim age is reached; at 62, only from the month after it ("throughout").
 *  - 62 FR 6114: each month is paid in the month after it.
 *  - 20 CFR 404.410: 5/9 of 1% a month for the first 36 months early, then 5/12 of 1%, from the first month OWED; a spouse
 *    25/36 of 1% then 5/12; a widow(er) 28.5% spread over the months from 60 to full retirement age. Amounts drop to the dime.
 *  - 42 U.S.C. 403(f)(3), 403(j), 402(q)(7), 20 CFR 404.412, 404.434: the earnings test and its credits.
 * FRA is 67 for everyone here (born 1960 or later).
 */
import { describe, expect, it } from 'vitest'
import { checksInYear, claimStart, firstCheckYear, firstFullYear, firstMonthOwed } from '@engine/birthMonth'
import { bothAliveYearBenefit, survivorYearBenefit } from '@engine/benefitYear'
import { earningsTestSchedule, type EarningsTestYears } from '@engine/earningsTest'
import { personOffsetsFor } from '@engine/simulate'
import type { PersonInputs } from '@shared/model'

const START = 2026
const person = (over: Partial<PersonInputs> & { currentAge: number }): PersonInputs => ({
  sex: 'male',
  birthYear: START - over.currentAge,
  retirementAge: over.currentAge,
  earnedIncomeReal: 0,
  pia: 36_000,
  socialSecurityClaimAge: 67,
  ...over,
})
const never = (n: number) => Array.from({ length: n }, () => 60)
/** Each year's Social Security with everyone living, person by person: [own, spousal]. */
const years = (people: readonly PersonInputs[], i: number, ts: readonly number[]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  return ts.map((t) => {
    const p = bothAliveYearBenefit(t, offsets[i]!, higherClaimOffset)
    return [p.own, p.spousal]
  })
}
const tested = (people: readonly PersonInputs[], deaths = never(people.length)): EarningsTestYears => {
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  const s = earningsTestSchedule({ people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: 30, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined })
  if (!s.tested) throw new Error('expected a tested path')
  return s
}

describe('the claim year, by its checks', () => {
  // $36,000 a year is $3,000 a month at 67. At 62 owed from 62 and one month: 59 months early, 36 x 5/9% + 23 x 5/12% =
  // 20% + 9.5833% off, $2,112.50. At 70: 24% more, $3,720.
  it.each([
    [62, 1, [21_125, 25_350, 25_350]], // owed from February, checks March to December: 10
    [62, 6, [10_562.5, 25_350, 25_350]], // owed from July, checks August to December: 5
    [62, 12, [0, 23_237.5, 25_350]], // owed from January, first check February: 0, then 11
    [67, 1, [33_000, 36_000, 36_000]], // owed from January, checks February to December: 11
    [67, 6, [18_000, 36_000, 36_000]], // 6
    [67, 12, [0, 36_000, 36_000]], // owed from December, first check in January
    [70, 1, [40_920, 44_640, 44_640]],
    [70, 6, [22_320, 44_640, 44_640]],
    [70, 12, [0, 44_640, 44_640]],
  ])('a claim at %i with a birthday in month %i', (claimAge, birthMonth, expected) => {
    const p = person({ currentAge: 61, socialSecurityClaimAge: claimAge, birthMonth })
    const c = claimAge - 61
    expect(years([p], 0, [c - 1, c, c + 1, c + 2]).map(([own]) => own)).toEqual([0, ...expected])
  })

  it('blank pays twelve months from January, at 60 months early at 62', () => {
    // 30% off: $2,100 a month.
    expect(years([person({ currentAge: 61, socialSecurityClaimAge: 62 })], 0, [0, 1, 2]).map(([own]) => own)).toEqual([0, 25_200, 25_200])
  })

  it('the first check and the first full year', () => {
    const december62 = claimStart(1, 62, 12)
    expect([firstCheckYear(december62), firstFullYear(december62)]).toEqual([2, 3])
    expect([0, 1, 2, 3].map((t) => checksInYear(december62, t))).toEqual([0, 0, 11, 12])
    expect(firstFullYear(claimStart(1, 67, 6))).toBe(2)
    expect(firstFullYear(claimStart(1, 67, undefined))).toBe(1)
    for (const bad of [0, 13, 6.5, Number.NaN]) expect(() => firstMonthOwed(67, bad)).toThrow(/birth month/)
  })
})

describe('two people', () => {
  // He files at 67 ($3,000 a month), she at 62 with $1,000 of her own, both born in June, both in 2030. Hers: 59 months
  // early, $704.10; the spousal part is half of his less her own, $500, 59 months early (25% + 9.5833% off): $327.00.
  const him = person({ currentAge: 63, birthMonth: 6 })
  const her = person({ currentAge: 58, sex: 'female', pia: 12_000, socialSecurityClaimAge: 62, birthMonth: 5 })

  it('two who claim in one year, with a spousal part: each piece from its own first month', () => {
    // His: owed June, 6 checks. Hers (May birthday, at 62): owed June, 6 checks of both parts.
    expect(years([him, her], 0, [4])).toEqual([[18_000, 0]])
    expect(years([him, her], 1, [4, 5])).toEqual([[4_224.6, 1_962], [8_449.2, 3_924]])
  })

  it('a spousal part waits for the later of the two', () => {
    // Her January birthday: owed February, 10 checks of her own; the spousal part still waits for his June.
    // It starts 55 months before her 67th birthday: 25% + 19 x 5/12% = 32.9167% off $500, $335.40, 6 checks.
    expect(years([him, { ...her, birthMonth: 1 }], 1, [4])).toEqual([[7_041, 2_012.4]])
  })

  it('one month in, one blank: the blank one keeps whole years, but no spousal check comes before he files', () => {
    const { birthMonth: _hers, ...blankHer } = her
    // Hers with no month: 60 months early, $700 and $325.
    expect(years([him, blankHer], 1, [4, 5])).toEqual([[8_400, 1_950], [8_400, 3_900]])
    const { birthMonth: _his, ...blankHim } = him
    expect(years([blankHim, her], 0, [4])).toEqual([[36_000, 0]])
    expect(years([blankHim, her], 1, [4])).toEqual([[4_224.6, 1_962]])
  })
})

describe('a survivor', () => {
  // The one who died never filed and was under 67, so the record is the whole $2,000 a month.
  const gone = person({ currentAge: 64, pia: 24_000 })
  const of = (survivor: PersonInputs, deathOffset: number, t: number) => {
    const people = [gone, survivor]
    const { offsets } = personOffsetsFor(people)
    return survivorYearBenefit(t, people, offsets, [deathOffset, 60])!
  }

  it('their own claim year: the widow(er) benefit alone, then the larger of the two', () => {
    // Paid from January of the year they turn 64, five months before a June birthday: 41 months early of 84, 28.5% x 41/84 off,
    // $1,721.70. Own benefit $3,000 from 67, owed June: 6 checks of each.
    const s = person({ currentAge: 64, birthMonth: 6 })
    expect(of(s, 0, 2).paid).toBe(20_660.4)
    expect(of(s, 0, 3).paid).toBe(28_330.2)
    expect(of(s, 0, 4).paid).toBe(36_000)
  })

  it('the year they turn 60: owed from the birthday month', () => {
    // Widowed at 58. At 60 the full 28.5% comes off: $1,430. An October birthday: owed October, checks in November and December.
    const s = person({ currentAge: 58, birthMonth: 10 })
    expect([1, 2, 3].map((t) => of(s, 1, t).paid)).toEqual([0, 2_860, 17_160])
  })
})

describe('the checks held back while working', () => {
  // Pay $115,000, claimed at 64: 36 months early, 20% off, $2,400 a month. Before the FRA year: ($115,000 - $24,480) / 2 =
  // $45,260 of excess, more than any year's $28,800.
  const worker = (over: Partial<PersonInputs> & { currentAge: number }) => person({ retirementAge: 70, earnedIncomeReal: 115_000, socialSecurityClaimAge: 64, ...over })

  it('a December birthday: held at 64 to 66, part of the FRA year, then credited', () => {
    const s = tested([worker({ currentAge: 64, birthMonth: 12 })])
    // 2026: only December is owed, and its check would come in January: held. 2027 and 2028: every month held.
    expect([s.paid[0], s.paid[1], s.paid[2]]).toEqual([0, 0, 0])
    // 2029, the FRA year: pay before December counts, 11/12 of $115,000 = $105,416.67, less $65,160, over 3 = $13,418. It takes
    // January to May whole and $1,418 of June. January's check is last December's, held. $26,400 - $13,418.
    expect(s.paid[3]).toBe(12_982)
    // Credited: 1 + 12 + 12 + 6 = 31 of 36 months, so 5 months early: 2.7778% off, $2,916.60 a month.
    expect(s.creditMonths[0]!.own).toBe(31)
    expect(s.paid[4]).toBe(34_999.2)
    expect(Array.from(s.fraYearAtMost).some((x) => x === 1)).toBe(false)
  })

  it('a June birthday, stopping at 67: the last December held, then the raise from the FRA month', () => {
    const s = tested([worker({ currentAge: 66, retirementAge: 67, birthMonth: 6 })])
    // The plan's first year: every month held, last December's check (January's) with them.
    expect(s.paid[0]).toBe(0)
    // 2027: January's check (December) held; January to May owed at $2,400, 5 checks; 12 months credited, 24 early, 13.3333%
    // off, $2,600, owed from June: 6 checks.
    expect(s.paid[1]).toBe(27_600)
    expect(s.paid[2]).toBe(31_200)
  })

  it('a January birthday has no test in the FRA year; a June one is under the higher amount', () => {
    // January: nothing earned before full retirement age in 2027. June: 5/12 of $115,000 is under $65,160.
    for (const birthMonth of [1, 6]) {
      const s = tested([worker({ currentAge: 66, birthMonth })])
      expect(s.chargedExcess[0]![1]).toBe(0)
      // Only January's check is held (December's months). January birthday: the raise is owed from January, 11 checks at $2,600.
      expect(s.paid[1]).toBe(birthMonth === 1 ? 28_600 : 27_600)
    }
  })

  it('a claim at 67 in the FRA year is never tested', () => {
    const people = [worker({ currentAge: 66, socialSecurityClaimAge: 67, birthMonth: 6 })]
    const { offsets, higherClaimOffset } = personOffsetsFor(people)
    expect(earningsTestSchedule({ people, offsets, deathOffsets: [60], higherClaimOffset, horizonYears: 10, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined }).tested).toBe(false)
  })

  it('a December claim is tested on its one month, though no check comes that year', () => {
    // Works only through the claim year: the month is held, so the next January's check never comes.
    const s = tested([worker({ currentAge: 64, retirementAge: 65, birthMonth: 12 })])
    expect(s.creditMonths[0]!.own).toBe(1)
    expect([s.paid[0], s.paid[1], s.paid[2]]).toEqual([0, 26_400, 28_800])
  })

  it('a survivor whose pay holds back every month is paid nothing: the January after the death, and the January their own starts', () => {
    // $300,000 of pay: ($300,000 - $24,480) / 2 is far above any year's benefit, so no check is ever paid before the FRA year.
    const spouse = person({ currentAge: 64, pia: 24_000 })
    const of = (survivor: PersonInputs) => {
      const s = tested([spouse, survivor], [1, 60])
      return Array.from(s.paid.slice(1, 5))
    }
    expect(of(worker({ currentAge: 61, birthMonth: 6, earnedIncomeReal: 300_000, socialSecurityClaimAge: 70 }))).toEqual([0, 0, 0, 0])
    expect(of(worker({ currentAge: 62, birthMonth: 1, earnedIncomeReal: 300_000, pia: 24_000, socialSecurityClaimAge: 65 }))).toEqual([0, 0, 0, 0])
  })

  it('random months over working couples and survivors: never more than owed, never a throw, each year whole cents', () => {
    let seed = 7
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    let reached = 0
    for (let k = 0; k < 3000; k++) {
      const one = (): PersonInputs => {
        const currentAge = 58 + next(12)
        const month = next(13)
        return person({
          currentAge,
          retirementAge: currentAge + next(12),
          earnedIncomeReal: next(5) * 40_000,
          pia: next(4) * 12_000,
          socialSecurityClaimAge: 62 + next(9),
          ...(month === 0 ? {} : { birthMonth: month }),
        })
      }
      const people = [one(), one()]
      const deaths = [1 + next(25), 1 + next(25)]
      const { offsets, higherClaimOffset } = personOffsetsFor(people)
      const s = earningsTestSchedule({ people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: 30, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined })
      if (!s.tested) continue
      reached++
      for (let t = 0; t < 30; t++) {
        expect(s.paid[t]!).toBeGreaterThanOrEqual(0)
        expect(s.withheld[t]!).toBeGreaterThanOrEqual(0)
        expect(Math.abs(s.paid[t]! * 100 - Math.round(s.paid[t]! * 100))).toBeLessThan(1e-4)
      }
    }
    expect(reached).toBeGreaterThan(500)
  })
})
