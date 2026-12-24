/**
 * ONE YEAR WORKED BY HAND, on a plan marked in the app: 2026, the plan's first, for someone of 74 whose spouse passed in 2023.
 * Every figure comes from the law or the agency's own notice, never from the engine (DND 012).
 *
 *  Social Security. Their own full benefit is $12,000 from 66, full retirement age for someone born in 1952. The late one was
 *    born in 1950 and started at 66, their full age too, so the survivor benefit is all of the $30,000 (42 U.S.C. §402(e)). The larger one
 *    is paid: $30,000.
 *  Required withdrawal. $255,000 in each name, all theirs now: $510,000 ÷ 25.5 at 74 (Pub. 590-B, Table III) = $20,000.
 *  Spending. $60,000 typed for two, $4,000 of it medical: 4,000 + 75% × 56,000 = $46,000.
 *  Medicare. The 2026 bill reads 2024, a return filed alone: $150,000 is in the second step for one person, so Part B is
 *    $405.80 a month, $202.90 more than the standard one, and Part D adds $37.50 (CMS, 2026 notice). The surcharge is
 *    12 × 240.40 = $2,884.80 and the standard premium 12 × 202.90 = $2,434.80. Two people filing jointly pay no surcharge there.
 *  Federal tax, single. §86: 20,000 + half of 30,000 = 35,000, so 4,500 + 85% × 1,000 = 5,350 of the benefit is taxed. Income
 *    25,350, less 16,100 + 2,050 at 65 and the 6,000 senior deduction (Rev. Proc. 2025-32; §151(d)(5)) = 1,200, at 10%: $120.
 *  The Roth comes first in this plan's order, so it pays all that Social Security doesn't: 46,000 + 5,319.60 + 120 − 30,000 =
 *    $21,439.60, and the required withdrawal moves to the brokerage account untouched.
 */
import { describe, expect, it } from 'vitest'
import { survivalToYear } from '@engine/longevity'
import { simulate } from '@engine/simulate'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildSpineParams } from '../intakeMap'

function household(late: 0 | 1): ScenarioDraft {
  const base = DEV_SEEDS.retired as PairDraft
  const [a, b] = base.people
  const left = { ...a, birthYear: 1952, currentAge: 74, pia: 12_000, socialSecurityClaimAge: 66 }
  const lateOne = { ...b, birthYear: 1950, currentAge: 76, pia: 30_000, socialSecurityClaimAge: 66 }
  const [account] = base.enteredAccounts
  const at = (id: string, ownerIndex: 0 | 1, kind: 'traditional-ira' | 'roth-ira', valueToday: number) => ({ ...account!, id, ownerIndex, kind, valueToday })
  const mine = (1 - late) as 0 | 1
  return {
    ...base,
    people: late === 1 ? [left, lateOne] : [lateOne, left],
    enteredAccounts: [at('own', mine, 'traditional-ira', 255_000), at('late', late, 'traditional-ira', 255_000), at('roth', late, 'roth-ira', 200_000)],
    annualSpendingReal: 60_000,
    survivorSpendingRatio: 0.75,
    health: { irmaaMagiSeed: [150_000, 150_000], oopMedicalAnnual: 4_000 },
    medicareExtrasByPerson: [{ kind: 'none' }, { kind: 'none' }],
    drawdownPolicy: 'custom',
    drawdownOrder: ['roth', 'taxable', 'pretax'],
    passed: { personIndex: late, year: 2023, started: true },
  } as ScenarioDraft
}

/** The first year of one future with no surprise in the markets and nobody gone in it. */
function firstYear(d: ScenarioDraft) {
  const p = { ...buildSpineParams(d)!, paths: 1 }
  const zeros = new Array<number>(p.maxHorizonYears).fill(0)
  const out = simulate(p, 7, { namedFuture: { stockZ: zeros, bondZ: zeros, longevityU: p.people.map((x) => survivalToYear(x, 20)) }, ledgerRows: true })
  if (out.indeterminate || out.infeasible) throw new Error(out.reason)
  return out.distribution.ledgerRows![0]!
}

describe('the first year of a marked plan, by hand', () => {
  it.each([1, 0] as const)('person %s passed', (late) => {
    const y = firstYear(household(late))
    expect(y.alive).toEqual([true])
    expect(y.filing).toBe('single')
    expect(y.socialSecurity).toBeCloseTo(30_000, 6)
    expect(y.rmd).toBeCloseTo(20_000, 6)
    expect(y.spending).toBeCloseTo(46_000, 6)
    expect(y.premiums.irmaaSurcharge).toBeCloseTo(2_884.8, 2)
    expect(y.premiums.medicare).toBeCloseTo(5_319.6, 2)
    expect(y.taxPaid).toBeCloseTo(120, 2)
    expect([y.draw.pretax, y.draw.roth, y.draw.taxable].map((v) => Math.round(v * 100) / 100)).toEqual([0, 21_439.6, 0])
  })

  it('the couple it was marked on pays for two and files jointly', () => {
    const { passed: _mark, ...couple } = household(1)
    const y = firstYear(couple as ScenarioDraft)
    expect(y.filing).toBe('mfj')
    // 30,000 + 12,000, and the spousal part: half of 30,000 less 12,000.
    expect(y.socialSecurity).toBeCloseTo(45_000, 6)
    expect(y.spending).toBeCloseTo(60_000, 6)
    expect(y.premiums.irmaaSurcharge).toBe(0)
  })
})
