/** Life insurance from the saved answer to the run (`src/intake/lifeInsurance.ts`). Prices: the 2026 Social Security
 *  Trustees Report's adjusted CPI index, 2026 = 100.00 and 2035 = 123.87 (its section VI.G, intermediate). */
import { describe, it, expect } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { validateParams } from '@engine/simulate'
import { buildDateInput, buildSpineParams, yieldTableReadForRun } from '@intake/intakeMap'
import { countsLifeInsurance, lifeInsuranceParams, neverPaysWhy } from '@intake/lifeInsurance'
import type { LifePolicy } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'

const POLICY: LifePolicy = { amount: 500_000, ends: 'never', paysOther: true }
const JOB: LifePolicy = { amount: 100_000, ends: 'work', paysOther: true }
const retired: ScenarioDraft = DEV_SEEDS.retired!
const working: ScenarioDraft = DEV_SEEDS.date!

describe('the policies a run counts', () => {
  it('no policy, or one that pays someone else, leaves the run as it was', () => {
    const plain = buildSpineParams(retired)
    expect(buildSpineParams({ ...retired, lifeInsuranceByPerson: [{ ...POLICY, paysOther: false }, null] })).toEqual(plain)
    expect('lifeInsurance' in plain!).toBe(false)
    expect(countsLifeInsurance({ lifeInsuranceByPerson: [null, POLICY] })).toBe(true)
  })

  it('carries the printed dollars, and the price level they are divided by', () => {
    const { lifeInsurance } = lifeInsuranceParams({ startCalendarYear: 2026, lifeInsuranceByPerson: [POLICY, { ...POLICY, ends: 'age', endsAtAge: 80 }] }, 12, 0) as Required<ReturnType<typeof lifeInsuranceParams>>
    expect(lifeInsurance!.policies).toEqual([{ amountDollars: 500_000, ends: 'never' }, { amountDollars: 500_000, ends: { age: 80 } }])
    expect(lifeInsurance!.deflatorByYear[0]).toBe(1)
    // $500,000 ÷ 1.2387 = $403,649 in 2035.
    expect(500_000 / lifeInsurance!.deflatorByYear[9]! / 403_649).toBeCloseTo(1, 3)
  })

  it('every tested stop carries it, a job’s cover read off that stop’s own people', () => {
    const input = buildDateInput({ ...working, lifeInsuranceByPerson: [JOB, null] })!
    for (const y of [0, 4]) {
      const params = buildCandidateParams(input, y, 1)
      expect(params.lifeInsurance!.policies[0]!.ends).toBe('work')
      expect(params.people[0]!.retirementAge - params.people[0]!.currentAge).toBe(y)
      expect(validateParams(params)).toBeNull()
    }
  })

  it('a plan with no accounts still runs, and money that can land reads the yield table', () => {
    const bare: ScenarioDraft = { ...retired, enteredAccounts: [], lifeInsuranceByPerson: [POLICY, null] }
    expect(validateParams(buildSpineParams(bare)!)).toBeNull()
    expect(yieldTableReadForRun(bare)).toBe('priced')
  })
})

it('says why a policy never pays: it ended, it ends by 65, or its owner has stopped', () => {
  const at = (currentAge: number, workStatus: 'working' | 'retired' = 'retired') => ({ ...retired.people[0], currentAge, workStatus })
  const age = (endsAtAge: number) => ({ ends: 'age' as const, endsAtAge })
  expect([neverPaysWhy(age(65), at(55)), neverPaysWhy(age(66), at(55)), neverPaysWhy(age(70), at(70)), neverPaysWhy(age(71), at(70))]).toEqual(['before-65', null, 'ended', null])
  expect([neverPaysWhy({ ends: 'work' }, at(60)), neverPaysWhy({ ends: 'work' }, at(60, 'working')), neverPaysWhy({ ends: 'never' }, at(90))]).toEqual(['stopped', null, null])
})
