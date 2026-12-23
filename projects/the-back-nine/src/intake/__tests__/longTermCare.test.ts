/**
 * Long-term care, the intake half (Build 1): the saved answer to the engine's key. Blank writes no key, so the params are
 * the earlier params; a person with a cost carries the entered figure, grown, for every sim year.
 */
import { describe, it, expect } from 'vitest'
import { buildSpineParams } from '@intake/intakeMap'
import { hasCareCost, longTermCareParams, planCountsCare } from '@intake/longTermCare'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { LongTermCareEntryV25 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

const HOME: LongTermCareEntryV25 = { kind: 'home', yearlyCost: 60_000, years: 2 }
const NONE: LongTermCareEntryV25 = { kind: 'none' }

describe('the one reader of "does this plan count a care cost?"', () => {
  it('a blank person, an absent list and a list of none all count nothing', () => {
    expect([hasCareCost(undefined), hasCareCost(NONE), hasCareCost(HOME)]).toEqual([false, false, true])
    expect([planCountsCare(undefined), planCountsCare([NONE, NONE]), planCountsCare([NONE, HOME])]).toEqual([false, false, true])
  })
})

describe('the engine’s key is written only where someone has a care cost', () => {
  it('blank, or nobody with a cost: no key at all', () => {
    expect(longTermCareParams(undefined, 40)).toEqual({})
    expect(longTermCareParams([NONE, NONE], 40)).toEqual({})
  })

  it('one person with a cost: that person’s years and grown figures, and null for the other', () => {
    const { longTermCare } = longTermCareParams([NONE, HOME], 40) as { longTermCare: readonly ({ years: number; costByYearReal: readonly number[] } | null)[] }
    expect(longTermCare[0]).toBeNull()
    expect(longTermCare[1]!.years).toBe(2)
    expect(longTermCare[1]!.costByYearReal).toHaveLength(40)
    // $60,000 today; a year later 60,000 × 1.0114 = 60,684 (hand arithmetic).
    expect(longTermCare[1]!.costByYearReal[0]).toBe(60_000)
    expect(longTermCare[1]!.costByYearReal[1]!).toBeCloseTo(60_684, 6)
  })

  it('a seed with no care card builds the same params with the field absent or a list of none never reaching it', () => {
    const seed: ScenarioDraft = DEV_SEEDS.retired
    const plain = buildSpineParams(seed)
    expect(plain).not.toBeNull()
    expect('longTermCare' in plain!).toBe(false)
    const withCare = buildSpineParams({ ...seed, longTermCareByPerson: [HOME, NONE] })
    expect(withCare!.longTermCare?.map((c) => c?.years ?? null)).toEqual([2, null])
    expect(withCare!.longTermCare![0]!.costByYearReal).toHaveLength(withCare!.maxHorizonYears)
    // Every other key is the plain run's.
    const { longTermCare: _care, ...rest } = withCare!
    expect(rest).toEqual(plain)
  })
})
