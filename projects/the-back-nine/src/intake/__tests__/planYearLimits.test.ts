/**
 * THE DEPOSIT LIMITS OF A PLAN BUILT AFTER THE LIMITS' OWN YEAR (the 2027 figures' first commit).
 *
 * The engine's law lines come into a later plan's dollars on the price path (`src/engine/__tests__/planYearFrame.test.ts`).
 * The deposit limits do not: the screens call each one "the legal limit", so a limit is the printed figure and never a
 * forecast of the next one. Until a new year's limits are printed and typed in, a plan built in that year reads the
 * newest printed limits as they are, which is one raise low (cautious: a deposit is trimmed, never let past the law).
 * The one frozen figure, the HSA's $1,000 catch-up, loses value with prices from the plan's own first year.
 */
import { describe, expect, it } from 'vitest'
import { annualAdditions415c2026, employerPlan2026, medicareCostTrend } from '@engine/constants'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { cumulativePriceIndex, priceShiftFor } from '@engine/priceIndex'
import { buildDateInput, buildTableBase } from '@intake/intakeMap'
import { annualAdditionsCeilingFor, contributionCeilingFor, contributionCeilingInYear } from '@intake/sanity'
import type { DateSearchOutcome } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'

/** One 2026 dollar in 2027 dollars: the price path's near-term rise, as the Trustees print it. */
const K = 1.0241
const BUILT_2027 = priceShiftFor(undefined, 2027)
const YEARS = [2027, 2028, 2030, 2035, 2036, 2050] as const

const close = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * 1e-12)
}

describe("the deposit limits of a plan built after the limits' own year", () => {
  it('the premise: the near-term rate is the one this file types', () => {
    expect(1 + medicareCostTrend.value.cpiNearTermAvg).toBe(K)
  })

  it('a plan built in 2027 reads the printed limits as printed: the entry check, and each later year’s ceiling', () => {
    for (const kind of ['401k', 'traditional-ira', 'hsa'] as const) {
      for (const age of [40, 52, 57, 61, 66]) {
        expect(contributionCeilingFor(kind, age, 2027)).toBe(contributionCeilingFor(kind, age, 2026))
        const frozen = kind === 'hsa' && age >= 55 ? 1_000 : 0
        const printed = contributionCeilingFor(kind, age, 2026)! - frozen
        for (const year of YEARS) {
          // The plan's own price level: 1 in 2027, then the path's rise from there (K fewer than a 2026 plan's).
          const level = cumulativePriceIndex(year, 0) / K
          close(contributionCeilingInYear(kind, age, year, BUILT_2027)!, printed + frozen / level)
        }
      }
    }
    // The printed figures themselves (Notice 2025-67; Rev. Proc. 2025-19): the two with one home in the constants read from it.
    expect(contributionCeilingFor('401k', 40, 2027)).toBe(employerPlan2026.value.electiveDeferral)
    expect(contributionCeilingFor('traditional-ira', 52, 2027)).toBe(7_500 + 1_100)
    expect(contributionCeilingFor('hsa', 57, 2027)).toBe(8_750 + 1_000)
    expect(annualAdditionsCeilingFor(45, 2027)).toBe(annualAdditionsCeilingFor(45, 2026))
    expect(annualAdditionsCeilingFor(45, 2027)).toBe(annualAdditions415c2026.value)
    expect(contributionCeilingFor('brokerage', 45, 2027)).toBeNull()
    expect(contributionCeilingFor('inherited-ira', 45, 2027)).toBe(0)
  })

  it('a plan built in 2027 deposits up to the printed limit, with the frozen catch-up at its own first year’s value, in its own run and in a what-if copy alike', () => {
    const seed = DEV_SEEDS.tablewidest
    // The 56-year-old's own HSA, paid in past its ceiling with no employer dollar, so year 0's deposit IS the ceiling: the
    // printed family limit (Rev. Proc. 2025-19: $8,750) plus the frozen $1,000 catch-up, which is $1,000 as printed in the
    // plan's own first year. A build left in a 2026 plan's frame would read the catch-up one price rise low, $976.47.
    const draft: ScenarioDraft = {
      ...seed,
      startCalendarYear: 2027,
      people: seed.people.map((p) => ({ ...p, birthYear: p.birthYear! + 1 })) as unknown as ScenarioDraft['people'],
      enteredAccounts: seed.enteredAccounts.map((a) => (a.kind === 'hsa' ? { ...a, ownerIndex: 0, annualContribution: 20_000, hsaEmployerAnnual: 0 } : a)),
    }
    const own = buildCandidateParams(buildDateInput(draft)!, 5, 200).overlay!.accumulation!.contributionsByPerson
    expect(own[0]!.hsa![0]).toBeCloseTo(8_750 + 1_000, 9)
    const noDate = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
    const outcome = { kind: 'dates', floor: noDate, lifestyle: noDate, tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1 } as DateSearchOutcome
    const copy = buildTableBase(draft, outcome, 'entered', { leftOver: { fromPlan: undefined }, offsetYears: 5 })
    if (copy.kind !== 'run') throw new Error(`[test setup] no run (${copy.reason})`)
    expect(copy.params.overlay!.accumulation!.contributionsByPerson).toEqual(own)
  })
})
