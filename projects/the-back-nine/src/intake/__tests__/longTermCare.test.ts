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
import { validateParams } from '@engine/simulate'
import { priceShiftFor } from '@engine/priceIndex'
import { careBesideSpending, careHomeParams, countsHomeSale, hasCareCost, longTermCareParams, planCountsCare, withoutCare } from '@intake/longTermCare'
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

describe('the card’s box, to the engine’s key', () => {
  const NURSING: LongTermCareEntryV25 = { kind: 'nursing-home', yearlyCost: 134_200, years: 3 }
  const ASSISTED: LongTermCareEntryV25 = { kind: 'assisted-living', yearlyCost: 77_100, years: 3 }
  const OWN: LongTermCareEntryV25 = { kind: 'own', yearlyCost: 90_000, years: 3 }
  const base = DEV_SEEDS.retired
  const paramsOf = (care: readonly LongTermCareEntryV25[], on = true) =>
    buildSpineParams({ ...base, longTermCareByPerson: care, ...(on ? { careHomeChanges: { stopsLiving: true as const } } : {}) })!

  it('assisted living and a nursing home are flagged; home care, an own amount and no care are not; the medical is the entered figure', () => {
    const medical = base.health.oopMedicalAnnual
    expect(medical, '[test setup] the seed answers its medical').toBeDefined()
    expect(paramsOf([NURSING, ASSISTED]).careHome).toEqual({ inCareHome: [true, true], stopLiving: { heldMedicalReal: medical } })
    expect(paramsOf([NURSING, HOME]).careHome?.inCareHome).toEqual([true, false])
    expect(paramsOf([OWN, ASSISTED]).careHome?.inCareHome).toEqual([false, true])
    for (const p of [paramsOf([NURSING, ASSISTED]), paramsOf([OWN, ASSISTED])]) expect(validateParams(p)).toBeNull()
  })

  it('no key with the box off, or where nobody’s care is in a care home; the params are then the care cost’s alone', () => {
    for (const p of [paramsOf([NURSING, HOME], false), paramsOf([HOME, OWN]), paramsOf([NONE, NONE])]) expect('careHome' in p).toBe(false)
    const { careHome: _box, ...rest } = paramsOf([NURSING, HOME])
    expect(rest).toEqual(paramsOf([NURSING, HOME], false))
  })

  it('the date search carries it to every stop it tests, and the copy beside the plan drops it with the cost', () => {
    const draft: ScenarioDraft = { ...DEV_SEEDS.date, longTermCareByPerson: [NURSING, NURSING], careHomeChanges: { stopsLiving: true } }
    const input = buildDateInput(draft)!
    expect(buildCandidateParams(input, 0, 1).careHome?.inCareHome).toEqual([true, true])
    expect(buildCandidateParams(input, 5, 1).careHome).toEqual(buildCandidateParams(input, 0, 1).careHome)
    const without = withoutCare(draft)
    expect('longTermCareByPerson' in without || 'careHomeChanges' in without).toBe(false)
  })

  it('the home sale: the entered figures, one deflator per sim year at the build’s own price shift, and the overlay it needs on a plan with no accounts', () => {
    const sale = { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true }
    const d: ScenarioDraft = { ...base, longTermCareByPerson: [NURSING, HOME], careHomeChanges: { homeSale: sale } }
    const p = buildSpineParams(d)!
    expect(validateParams(p)).toBeNull()
    expect(p.careHome).toMatchObject({ inCareHome: [true, false], homeSale: { soldForReal: 600_000, cashReal: 450_000, paidDollars: 150_000, excludable: true } })
    expect('stopLiving' in p.careHome!).toBe(false)
    const d0 = p.careHome!.homeSale!.deflatorByYear
    expect([d0.length, d0[0]]).toEqual([p.maxHorizonYears, 1])
    expect(d0[1]!).toBeGreaterThan(1)
    const shifted = careHomeParams({ ...d }, 0, 5, priceShiftFor(0.02, d.startCalendarYear, undefined)) as unknown as { careHome: { homeSale: { deflatorByYear: number[] } } }
    expect(shifted.careHome.homeSale.deflatorByYear[4]!, 'higher inflation shrinks a fixed figure faster').toBeGreaterThan(d0[4]!)
    expect(validateParams(buildSpineParams({ ...d, enteredAccounts: [] })!)).toBeNull()
    expect([countsHomeSale(d), countsHomeSale(base)]).toEqual([true, false])
  })

  it('what a sentence about the spending says: nothing, the cost on top, or that the spending stops', () => {
    expect(careBesideSpending(base)).toBe(false)
    expect(careBesideSpending({ ...base, longTermCareByPerson: [NURSING, NONE] })).toBe(true)
    expect(careBesideSpending({ ...base, longTermCareByPerson: [NURSING, NONE], careHomeChanges: { stopsLiving: true } })).toBe('stops')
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
