/**
 * Long-term care, the intake half (Build 1): the saved answer to the engine's key. Blank writes no key, so the params are
 * the earlier params; a person with a cost carries the entered figure, grown, for every sim year.
 */
import { describe, it, expect } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { consumedConstantEntries } from '@engine/validation/consumedConstants'
import { spendLeaveOutFor } from '@intake/budgetForm'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { leaveOutItems } from '@intake/workingCostFace'
import { copy } from '@ui/copy'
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

describe('every reader that follows the key', () => {
  it('the date search carries the care cost to every stop it tests, unchanged', () => {
    const input = buildDateInput({ ...DEV_SEEDS.date, longTermCareByPerson: [HOME, NONE] })
    if (input === null) throw new Error('[test setup] a date-route draft')
    const atStop = (y: number) => buildCandidateParams(input, y, 1).longTermCare
    expect(atStop(0)?.map((c) => c?.years ?? null)).toEqual([2, null])
    expect(atStop(5)).toEqual(atStop(0))
    const plain = buildDateInput(DEV_SEEDS.date)
    expect('longTermCare' in buildCandidateParams(plain!, 5, 1)).toBe(false)
  })

  it('the growth rate is listed as consumed only by a run that carries a care cost', () => {
    const keys = (d: ScenarioDraft) => consumedConstantEntries(buildSpineParams(d)!).map((c) => c.key)
    expect(keys(DEV_SEEDS.retired)).not.toContain('health.longTermCareTrend')
    expect(keys({ ...DEV_SEEDS.retired, longTermCareByPerson: [HOME, NONE] })).toContain('health.longTermCareTrend')
  })

  it('both expense cards say to leave a care cost out, only on a plan that counts one', () => {
    const withCare: ScenarioDraft = { ...DEV_SEEDS.date, longTermCareByPerson: [NONE, HOME] }
    expect(spendLeaveOutFor(withCare, 'one').items).toContain(copy.spendLeaveOutCare)
    expect(leaveOutItems(withCare, false)).toContain(copy.spendLeaveOutCare)
    for (const d of [DEV_SEEDS.date, { ...DEV_SEEDS.date, longTermCareByPerson: [NONE, NONE] }] as ScenarioDraft[]) {
      expect(spendLeaveOutFor(d, 'one').items).not.toContain(copy.spendLeaveOutCare)
      expect(leaveOutItems(d, false)).not.toContain(copy.spendLeaveOutCare)
    }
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
