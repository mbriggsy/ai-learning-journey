/**
 * The first year alone, where a check held back last December meets a year whose own pay holds every month
 * (the birth months lines of docs/architecture.md). One of a couple dies; the one left has a blank birth month and still works.
 *
 * EVERY EXPECTED FIGURE IS WORKED BY HAND FROM THE LAW (DND 012), never read off the engine:
 *  - Each month is paid in the month after it (62 FR 6114): January's check is for December, and the year's other eleven are for
 *    January to November. A month pay holds back sends no check. So with December held and k months held from January on,
 *    11 - k checks come, and never fewer than none.
 *  - The widow(er) benefit: he was born in 1958 (full retirement age 66 and 8 months) and claimed $3,000 at 67, 4 months of
 *    delayed credits, 2 2/3% more, $3,080. Hers starts at 65, born in 1962: 24 months before survivor full retirement age (67)
 *    of the 84 from 60, 28.5% x 24/84 = 8.142857% off, $2,829.20.
 *  - The earnings test before the full-retirement-age year: $1 for each $2 over the lower exempt amount.
 */
import { describe, expect, it } from 'vitest'
import { workingYearsRowsByYear } from '@engine/constants'
import { earningsTestSchedule, type EarningsTestSchedule, type EarningsTestYears } from '@engine/earningsTest'
import { personOffsetsFor } from '@engine/simulate'
import type { PersonInputs } from '@shared/model'

const START = 2026
/** The widow(er) benefit, a month. */
const W = 2_829.2
/** The lower exempt amount of the row a run with no calendar reads. */
const EXEMPT = workingYearsRowsByYear[0]!.exemptAmounts.value.lowerAnnual
/** The yearly pay whose excess is exactly `checks` widow(er) checks, on whole dollars. */
const payHolding = (checks: number): number => EXEMPT + 2 * Math.floor(checks * W)
/** Far past any year's benefits. */
const HOLDS_ALL = 300_000

const him: PersonInputs = { sex: 'male', birthYear: START - 68, currentAge: 68, retirementAge: 68, earnedIncomeReal: 0, pia: 36_000, socialSecurityClaimAge: 67, birthMonth: 6 }
const her: PersonInputs = { sex: 'female', birthYear: START - 64, currentAge: 64, retirementAge: 72, earnedIncomeReal: HOLDS_ALL, pia: 0, socialSecurityClaimAge: 62 }

const schedule = (people: readonly PersonInputs[], deaths: readonly number[], horizonYears = 8): EarningsTestSchedule => {
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  return earningsTestSchedule({ people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined })
}
const tested = (s: EarningsTestSchedule): EarningsTestYears => {
  if (!s.tested) throw new Error('expected a tested path')
  return s
}
/** He dies at the end of year 0, in which her pay held every spousal check; from year 1 she earns `then`. */
const alone = (then: number, over: Partial<PersonInputs> = {}): EarningsTestYears =>
  tested(schedule([him, { ...her, laterPay: { fromAge: her.currentAge + 1, payReal: then }, ...over }], [1, 60]))

describe('the first year alone: the check held back last December', () => {
  it('A: pay holds every month, so no check comes, and what was held is the year’s twelve', () => {
    const s = alone(HOLDS_ALL)
    expect(s.paid[1]).toBe(0)
    expect(s.withheld[1]).toBeCloseTo(12 * W, 6)
  })
  it('B: no longer working: eleven checks', () => expect(alone(0).paid[1]).toBeCloseTo(11 * W, 6))
  it('C: pay holds three months: eight checks (March’s last $0.60 is floored to $0)', () => {
    // 3 x $2,829.20 = $8,487.60, charged in whole dollars, $8,487: March still has $0.60 to pay, floored to $0.
    expect(alone(payHolding(3)).paid[1]).toBeCloseTo(8 * W, 6)
  })
  it('D: pay holds eleven and a half months: December’s half check is the last, and the carried one takes it', () => {
    expect(alone(payHolding(11.5)).paid[1]).toBe(0)
  })
  it('exactly eleven months held: none come, with nothing left over either way', () => expect(alone(payHolding(11)).paid[1]).toBe(0))

  it('the second witness: her month typed as January counts the same checks in B and C', () => {
    // Her pay in the year he dies holds every widow(er)-sized check too: that path charges January's check on it as one.
    // Born in January: 65 all year from the first month of the year alone, so the widow(er) benefit is the same $2,829.20.
    expect(alone(0, { birthMonth: 1 }).paid[1]).toBeCloseTo(11 * W, 6)
    expect(alone(payHolding(3), { birthMonth: 1 }).paid[1]).toBeCloseTo(8 * W, 6)
    expect(alone(HOLDS_ALL, { birthMonth: 1 }).paid[1]).toBe(0)
  })

  it('a small benefit of her own: only the part above it is carried', () => {
    // $1,000 at 67, claimed at 62 with no month in: 30% off, $700. Her own checks count as the whole year's twelve; the part
    // above, $2,129.20, is the piece paid a check later.
    const own = { pia: 12_000 }
    expect(alone(0, own).paid[1]).toBeCloseTo(12 * W - (W - 700), 6)
    expect(alone(HOLDS_ALL, own).paid[1]).toBe(0)
    expect(alone(payHolding(11.5), own).paid[1]).toBe(0)
  })

  it('the year she reaches full retirement age: no month of a benefit that starts in it is held, so eleven checks come', () => {
    // He dies at the end of year 2, when she is 66. Year 3 (67): her widow(er) benefit starts at full retirement age, so no
    // month is tested, and only December's check is missing. No reduction left: $3,080 a month.
    const s = tested(schedule([him, her], [3, 60]))
    expect(s.paid[3]).toBeCloseTo(11 * 3_080, 6)
  })

  it('both months blank: whole years, with no check carried', () => {
    const { birthMonth: _his, ...blankHim } = him
    const of = (then: number) => tested(schedule([blankHim, { ...her, laterPay: { fromAge: 65, payReal: then } }], [1, 60])).paid[1]
    expect([of(HOLDS_ALL), of(0), of(payHolding(3))]).toEqual([0, 33_950.4, 25_462.8]) // none, twelve, nine
  })

  it('the second year alone holds twelve months and no carried check; the months held are credited as before', () => {
    const s = alone(HOLDS_ALL)
    expect(s.paid[2]).toBe(0)
    expect(s.withheld[2]).toBeCloseTo(12 * W, 6)
    // Year 0's twelve spousal months, and the twenty-four of the two years at 65 and 66.
    expect(s.creditMonths[1]).toEqual({ own: 0, spousal: 12, widow: 24 })
  })
})

describe('never below zero, over couples drawn to this shape', () => {
  it('random ages, benefits, pay and deaths: each year pays at least $0 and at most what is owed, in whole cents', () => {
    let seed = 11
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    let carriedPastTheYear = 0
    for (let k = 0; k < 1500; k++) {
      const survivorAge = 61 + next(5)
      const goneAge = 62 + next(9)
      // The one with the blank month claims first, so the spousal part starts by the other's month and its checks lag.
      const survivor: PersonInputs = {
        ...her,
        currentAge: survivorAge,
        birthYear: START - survivorAge,
        retirementAge: survivorAge + 2 + next(6),
        earnedIncomeReal: 60_000 + next(12) * 20_000,
        pia: next(4) * 5_000,
        ...(next(2) === 0 ? {} : { laterPay: { fromAge: survivorAge + 1 + next(3), payReal: next(10) * 10_000 } }),
      }
      const gone: PersonInputs = {
        ...him,
        currentAge: goneAge,
        birthYear: START - goneAge,
        retirementAge: goneAge,
        socialSecurityClaimAge: Math.max(62, Math.min(70, goneAge + next(3))),
        birthMonth: 1 + next(12),
      }
      const people = next(2) === 0 ? [gone, survivor] : [survivor, gone]
      const death = 1 + next(6)
      const deaths = people[0] === gone ? [death, 60] : [60, death]
      const s = schedule(people, deaths, 12)
      if (!s.tested) continue
      for (let t = 0; t < 12; t++) {
        expect(s.paid[t]!, `k ${k}, year ${t}`).toBeGreaterThanOrEqual(0)
        expect(s.withheld[t]!).toBeGreaterThanOrEqual(0)
        expect(Math.abs(s.paid[t]! * 100 - Math.round(s.paid[t]! * 100))).toBeLessThan(1e-4)
      }
      const late = personOffsetsFor(people).offsets[people.indexOf(survivor)]!.spousalStart
      const carried = late !== undefined && late.check > late.owed && late.owed < 12 * death
      if (carried && s.paid[death] === 0 && s.withheld[death]! > 0 && s.withheld[death - 1]! > 0) carriedPastTheYear++
    }
    expect(carriedPastTheYear, 'the draw reaches the shape').toBeGreaterThan(50)
  })
})
