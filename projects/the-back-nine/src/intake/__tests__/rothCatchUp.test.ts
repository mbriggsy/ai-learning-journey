/**
 * The catch-up a higher-paid worker must put in as Roth (26 U.S.C. §414(v)(7)(A)). The figures are the notices' own: for 2026, last
 * year's pay over $150,000 (IRS Notice 2025-67), deposits up to $24,500 before the catch-up; for 2027, over $155,000 and $25,500
 * (Notice 2026-66).
 */
import '@ui/__tests__/pinSeedClock'
import { describe, expect, it } from 'vitest'
import { employerPlan2026 } from '@engine/constants/contributions'
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { rothCatchUpOf } from '../rothCatchUp'

const SEED = DEV_SEEDS.date!
const K401 = SEED.enteredAccounts[0]!
const plan = (pay: number, deposits: readonly Partial<EnteredAccount>[], { age = 58, year = 2026, premium = 0 } = {}): ScenarioDraft => ({
  ...SEED,
  startCalendarYear: year,
  people: [{ ...SEED.people[0], earnedIncomeReal: pay, currentAge: age, birthYear: year - age }, SEED.people[1]!],
  enteredAccounts: deposits.map((a, i) => ({ ...K401, id: `a${i}`, ...a })) as readonly EnteredAccount[],
  ...(premium === 0 ? {} : { workingYearCost: { kind: 'entered', amountReal: 60_000, amountUnit: 'year', pretaxPremiumsByPerson: [premium, 0] } as unknown as NonNullable<ScenarioDraft['workingYearCost']> }),
})
const part = (d: ScenarioDraft) => rothCatchUpOf(d, 0)?.part ?? null

describe('the part that must be Roth', () => {
  const FULL = [{ annualContribution: 32_500 }]
  it('pay over the line, 50 by the year’s end, and pre-tax deposits past the base limit: the $8,000 past it', () => {
    expect(rothCatchUpOf(plan(150_001, FULL), 0)).toEqual({ part: 8_000, payOver: 150_000, year: 2026, base: employerPlan2026.value.electiveDeferral, over: 8_000, holdsRoth: false, steps: true })
    expect(part(plan(150_000, FULL)), 'the law says over').toBeNull()
    expect(part(plan(200_000, FULL, { age: 50 }))).toBe(8_000)
    expect(part(plan(200_000, FULL, { age: 49 }))).toBeNull()
  })

  it('a 2027 plan reads 2027’s line and limit', () => {
    expect(part(plan(155_000, [{ annualContribution: 34_000 }], { year: 2027 }))).toBeNull()
    expect(rothCatchUpOf(plan(155_001, [{ annualContribution: 34_000 }], { year: 2027 }), 0)).toMatchObject({ part: 8_500, payOver: 155_000 })
  })

  it('premiums taken from pay before tax are not those wages', () => {
    expect(part(plan(152_000, FULL, { premium: 1_999 }))).toBe(8_000)
    expect(part(plan(152_000, FULL, { premium: 2_000 }))).toBeNull()
  })

  it('counts every pre-tax account at work together, and neither the match, a Roth deposit nor an IRA', () => {
    expect(part(plan(200_000, [{ annualContribution: 20_000 }, { kind: '403b', annualContribution: 6_000 }]))).toBe(1_500)
    expect(part(plan(200_000, [{ annualContribution: employerPlan2026.value.electiveDeferral, employerMatchAnnual: 20_000 }, { kind: 'traditional-ira', annualContribution: 8_600 }]))).toBeNull()
    expect(rothCatchUpOf(plan(200_000, [{ annualContribution: 25_500 }, { kind: 'roth-401k', annualContribution: 7_000 }]), 0)).toMatchObject({ part: 1_000, holdsRoth: true })
  })

  it('never more than the catch-up at that age: 60 to 63 has a higher one, and it ends at 64', () => {
    // Notice 2026-66: $25,500, with $8,500 more from 50 and $11,750 at 60 to 63. The deposit is 2026's own limit at 63.
    const moved = (age: number) => rothCatchUpOf(plan(200_000, [{ annualContribution: 35_750 }], { age, year: 2027 }), 0)
    expect(moved(64)).toMatchObject({ part: 8_500, base: 25_500, over: 10_250 })
    expect(moved(63)).toMatchObject({ part: 10_250 })
    expect(part(plan(200_000, [{ annualContribution: 325_000 }])), 'a slip of the keyboard').toBe(8_000)
    // Past the whole limit with some of it Roth already: only what is left of the catch-up can still go in.
    expect(part(plan(200_000, [{ annualContribution: 32_500 }, { kind: 'roth-401k', annualContribution: 5_000 }]))).toBe(3_000)
    expect(part(plan(200_000, [{ annualContribution: 25_500 }, { kind: 'roth-401k', annualContribution: 8_000 }]))).toBeNull()
  })

  it('no line in a year B9 has no figures for', () => {
    const inYear = (year: number) => part(plan(400_000, [{ annualContribution: 40_000 }], { year }))
    expect([2025, 2026, 2027, 2028].map(inYear)).toEqual([null, 8_000, 8_500, null])
  })

  it('no steps beside a dated change to a deposit at work', () => {
    const change = [{ fromYear: 2027, annualContribution: 33_000 }]
    expect(rothCatchUpOf(plan(200_000, [{ annualContribution: 32_500, depositSteps: change }]), 0)).toMatchObject({ part: 8_000, steps: false })
    expect(rothCatchUpOf(plan(200_000, [{ annualContribution: 32_500 }, { kind: 'roth-ira', depositSteps: change }]), 0), 'an IRA has its own limit').toMatchObject({ steps: true })
  })

  it('the limit typed as a month’s twelfth is a few cents over, and is not past it', () => {
    expect(part(plan(200_000, [{ annualContribution: 2_041.67 * 12 }]))).toBeNull()
  })

  it('no line for a person who has stopped, or whose pay is still blank', () => {
    const d = plan(200_000, FULL)
    expect(rothCatchUpOf(d, 1)).toBeNull()
    expect(part({ ...d, people: [{ ...d.people[0], workStatus: 'retired' }, d.people[1]!] }), 'stopped, with the old pay and deposit still held').toBeNull()
    const { earnedIncomeReal: _pay, ...noPay } = d.people[0]
    expect(part({ ...d, people: [noPay, d.people[1]!] } as ScenarioDraft)).toBeNull()
  })
})
