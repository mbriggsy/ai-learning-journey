/**
 * THE DEPOSIT LIMITS BY YEAR AND BY PLAN (the 2027 figures; the frame rule is their first commit's).
 *
 * Each year reads the newest limits printed at or before it. The screens call the first year's "the legal limit", so a
 * plan's own first year reads the printed figure and never a forecast:
 *  - a plan built in 2027 reads 2027's limits as printed, in every year;
 *  - a plan built in 2028, before 2028's are typed in, reads 2027's as printed, never grown: one raise low (cautious: a
 *    deposit is trimmed, never let past the law);
 *  - a plan built in 2026 reads 2026's in 2026, and from 2027 on 2027's in 2026 dollars: the print ÷ 1.0241.
 * The one frozen figure, the HSA's $1,000 catch-up, loses value with prices from the plan's own first year.
 *
 * The printed figures: IRS Notice 2026-66 (2027: $25,500; $8,500, or $11,750 at 60 to 63; $7,500 + $1,100; $75,000),
 * Rev. Proc. 2026-24 (2027: $9,000 family), Notice 2025-67 and Rev. Proc. 2025-19 for 2026. The distinctive ones have
 * one home in the constants, so this file reads those from it.
 */
import { describe, expect, it } from 'vitest'
import { annualAdditions415c2026, employerPlan2026, employerPlan2027, medicareCostTrend } from '@engine/constants'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { priceShiftFor } from '@engine/priceIndex'
import { buildDateInput, buildTableBase } from '@intake/intakeMap'
import { annualAdditionsCeilingFor, annualAdditionsCeilingInYear, contributionCeilingFor, contributionCeilingInYear } from '@intake/sanity'
import type { DateSearchOutcome } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'

/** One 2026 dollar in 2027 dollars: the price path's near-term rise, as the Trustees print it. */
const K = 1.0241
/** The path past the Trustees' printed table (its last year is 2035). */
const K_LATE = 1.024
const YEARS = [2027, 2028, 2030, 2035, 2036, 2050] as const

/** The price level of `year` for a plan built in `built`, by hand: the near-term rise a year through 2035, 2.4% after. */
const level = (built: number, year: number): number => K ** (Math.min(year, 2035) - built) * K_LATE ** Math.max(0, year - 2035)

/** The 60-to-63 catch-up of 2027, read from its one home. */
const SUPER_2027 = employerPlan2027.value.catchUpBands.find((b) => b.fromAge === 60)!.amount

/** The 2027 prints by kind and age: [kind, age, the indexed part, the frozen part]. */
const PRINTS_2027 = [
  ['401k', 40, 25_500, 0],
  ['401k', 52, 25_500 + 8_500, 0],
  ['401k', 61, 25_500 + SUPER_2027, 0],
  ['401k', 66, 25_500 + 8_500, 0],
  ['traditional-ira', 40, 7_500, 0],
  ['traditional-ira', 52, 7_500 + 1_100, 0],
  ['hsa', 40, 9_000, 0],
  ['hsa', 57, 9_000, 1_000],
] as const

const close = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * 1e-12)
}

describe('the deposit limits by year and by plan', () => {
  it('the premise: the price path is the one this file types', () => {
    expect(1 + medicareCostTrend.value.cpiNearTermAvg).toBe(K)
    expect(1 + medicareCostTrend.value.cpiUltimate).toBe(K_LATE)
    expect(medicareCostTrend.value.anchorYear + medicareCostTrend.value.premiums.length).toBe(2035)
  })

  it.each([2027, 2028])('a plan built in %i reads the 2027 limits as printed, never grown: the entry check, and each later year’s ceiling', (built) => {
    const frame = priceShiftFor(undefined, built, undefined)
    for (const [kind, age, indexed, frozen] of PRINTS_2027) {
      expect(contributionCeilingFor(kind, age, built), `${kind} at ${age}`).toBe(indexed + frozen)
      for (const year of YEARS.filter((y) => y >= built)) close(contributionCeilingInYear(kind, age, year, frame)!, indexed + frozen / level(built, year))
    }
    for (const [age, catchUp] of [[45, 0], [52, 8_500], [61, SUPER_2027], [66, 8_500]] as const) {
      expect(annualAdditionsCeilingFor(age, built)).toBe(75_000 + catchUp)
      for (const year of YEARS.filter((y) => y >= built)) expect(annualAdditionsCeilingInYear(age, year, frame)).toBe(75_000 + catchUp)
    }
    expect(contributionCeilingFor('brokerage', 45, built)).toBeNull()
    expect(contributionCeilingFor('inherited-ira', 45, built)).toBe(0)
  })

  it('a plan built in 2026 reads 2026’s limits in 2026, and from 2027 on the 2027 prints ÷ 1.0241', () => {
    // 2026's own year: Notice 2025-67; Rev. Proc. 2025-19.
    expect(contributionCeilingInYear('401k', 40, 2026, 0)).toBe(employerPlan2026.value.electiveDeferral)
    expect(contributionCeilingInYear('401k', 52, 2026, 0)).toBe(employerPlan2026.value.electiveDeferral + 8_000)
    expect(contributionCeilingInYear('traditional-ira', 52, 2026, 0)).toBe(7_500 + 1_100)
    expect(contributionCeilingInYear('hsa', 57, 2026, 0)).toBe(8_750 + 1_000)
    expect(annualAdditionsCeilingInYear(45, 2026, 0)).toBe(annualAdditions415c2026.value)
    for (const year of YEARS) {
      for (const [kind, age, indexed, frozen] of PRINTS_2027) close(contributionCeilingInYear(kind, age, year, 0)!, indexed / K + frozen / level(2026, year))
      close(annualAdditionsCeilingInYear(45, year, 0), 75_000 / K)
      close(annualAdditionsCeilingInYear(61, year, 0), (75_000 + SUPER_2027) / K)
    }
    // In whole dollars, worked by hand: 25,500 / 1.0241, 34,000 / 1.0241, 8,600 / 1.0241 and 75,000 / 1.0241.
    const dollars = (v: number | null): number => Math.round(v!)
    expect(dollars(contributionCeilingInYear('401k', 40, 2027, 0))).toBe(24_900)
    expect(dollars(contributionCeilingInYear('401k', 64, 2027, 0))).toBe(33_200)
    expect(dollars(contributionCeilingInYear('roth-ira', 52, 2027, 0)), 'the print stood still, so in 2026 dollars it falls').toBe(8_398)
    expect(dollars(annualAdditionsCeilingInYear(45, 2027, 0))).toBe(73_235)
    // The entry check is the plan's first year, whatever year it is opened in: a 2026 plan's answer never moves.
    expect(contributionCeilingFor('401k', 52, 2026)).toBe(employerPlan2026.value.electiveDeferral + 8_000)
  })

  it('a plan built in 2027 deposits up to the 2027 print, with the frozen catch-up at its own first year’s value, in its own run and in a what-if copy alike', () => {
    const seed = DEV_SEEDS.tablewidest
    // The 56-year-old's own HSA, paid in past its ceiling with no employer dollar, so each year's deposit IS the ceiling: in
    // year 0 the printed family limit (Rev. Proc. 2026-24: $9,000) plus the frozen $1,000 catch-up, which is $1,000 as
    // printed in the plan's own first year. A build left in a 2026 plan's frame would read 10,000 / 1.0241 = $9,764.67.
    const draft: ScenarioDraft = {
      ...seed,
      startCalendarYear: 2027,
      people: seed.people.map((p) => ({ ...p, birthYear: p.birthYear! + 1 })) as unknown as ScenarioDraft['people'],
      enteredAccounts: seed.enteredAccounts.map((a) => (a.kind === 'hsa' ? { ...a, ownerIndex: 0, annualContribution: 20_000, hsaEmployerAnnual: 0 } : a)),
    }
    const own = buildCandidateParams(buildDateInput(draft)!, 5, 200).overlay!.accumulation!.contributionsByPerson
    expect(own[0]!.hsa![0]).toBeCloseTo(9_000 + 1_000, 9)
    expect(own[0]!.hsa![1]).toBeCloseTo(9_000 + 1_000 / K, 9)
    const noDate = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
    const outcome = { kind: 'dates', floor: noDate, lifestyle: noDate, tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1 } as DateSearchOutcome
    const copy = buildTableBase(draft, outcome, 'entered', { leftOver: { fromPlan: undefined }, offsetYears: 5 })
    if (copy.kind !== 'run') throw new Error(`[test setup] no run (${copy.reason})`)
    expect(copy.params.overlay!.accumulation!.contributionsByPerson).toEqual(own)
  })
})
