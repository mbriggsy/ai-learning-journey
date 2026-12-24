/**
 * Health cover before 65 where it meets a birth month, a loss from past years and a health premiums stress (2026-12-24, the
 * night's landings). Each figure is worked by hand first (DND 012), from the law `coverBeforeMedicare.test.ts` names.
 *
 * The household: Alex, 58, works and brings home $52,000 after $20,000 into the 401(k). Sam, 64, has stopped, buys marketplace cover alone
 * ($1,200 a month, benchmark $1,100), earns $2,000 of interest outside the accounts, and files for Social Security this year,
 * 36 months early: $3,000 a month less 36 x 5/9% is $2,400. A June birthday is paid from July: 6 checks, $14,400. A blank month
 * pays 12: $28,800. The discount counts every check, taxed or not. 2026's share is 9.96% of income between $63,450 and $84,600
 * (300% and 400% of a couple's $21,150). Savings are Roth money, so paying a premium adds no income. Alex's cover after work is
 * a plan of their own at $700 a month, so the two marketplace prices are Sam's alone.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { SimulationParams } from '@shared/model'
import { buildDateInput, buildSpineParams, chargesMedicareOnceAnswered, missingRequiredFacts, stateTaxForRun } from '@intake/intakeMap'
import { applyStress, planFacts } from '@intake/stress'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'

const rowsOf = (p: SimulationParams) => {
  expect(validateParams(p)).toBeNull()
  const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution.ledgerRows!
}

describe('the discount in a working year reads the checks that arrive and the loss taken off', () => {
  const solo = DEV_SEEDS.datesolo
  const claimYear = (birthMonth?: number, loss?: number) => {
    const [alex, sam] = solo.people
    const { birthMonth: _none, ...samNoMonth } = sam
    const draft: ScenarioDraft = {
      ...solo,
      retirementState: 'FL',
      people: [
        { ...alex, birthYear: 1968, currentAge: 58, earnedIncomeReal: 52_000 + 20_000 },
        { ...samNoMonth, birthYear: 1962, currentAge: 64, retirementAge: 63, pia: 36_000, socialSecurityClaimAge: 64, ...(birthMonth !== undefined ? { birthMonth } : {}) },
      ],
      enteredAccounts: solo.enteredAccounts.map((a) => ({ ...a, valueToday: a.kind === '401k' ? 0 : 1_100_000 })),
      health: {
        ...solo.health,
        enrolledPremiumMonthlyToday: 1_200,
        slcspMonthlyToday: 1_100,
        preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, { kind: 'marketplace' }],
        stoppedInvestmentIncome: 2_000,
        workingYearInvestmentByPerson: [0, 0],
        irmaaMagiSeed: [80_000, 80_000],
      },
      ...(loss !== undefined ? { lossCarryover: { amount: loss, year: solo.startCalendarYear } } : {}),
    }
    return rowsOf(buildCandidateParams(buildDateInput(draft)!, 4, 1))[0]!
  }

  it('by hand: income, and what Sam pays of $14,400 a year', () => {
    // $13,200 of benchmark less 9.96% of the income is the discount.
    const cases: ReadonlyArray<readonly [name: string, month: number | undefined, loss: number | undefined, checks: number, income: number, pays: number]> = [
      ['June', 6, undefined, 14_400, 68_400, 8_012.64],
      ['June, a loss from past years', 6, 24_000, 14_400, 65_400, 7_713.84],
      ['no month', undefined, undefined, 28_800, 82_800, 9_446.88],
      ['no month, a loss from past years', undefined, 24_000, 28_800, 79_800, 9_148.08],
    ]
    for (const [name, month, loss, checks, income, pays] of cases) {
      const row = claimYear(month, loss)
      expect(row.socialSecurity, name).toBeCloseTo(checks, 6)
      expect(row.acaIncome, name).toBeCloseTo(income, 6)
      expect(row.premiums.acaNet, name).toBeCloseTo(pays, 2)
      expect(row.premiumsByPerson.map((x) => [x.cover, Math.round(x.acaNet)]), `${name}: Alex's plan at work costs nothing here`).toEqual([['none', 0], ['marketplace', Math.round(pays)]])
    }
  })
})

describe('Health premiums on Stress Test, with cover outside the marketplace', () => {
  it('20% more: the former employer’s plan costs exactly 20% more each year, in the run as on the page', () => {
    const d = DEV_SEEDS.healthcobra
    const plan = buildSpineParams(d)!
    const stressed = applyStress(d, { id: 'health-premiums', size: 20 }, planFacts(plan, undefined))
    if (!stressed.ok) throw new Error('[test] refused')
    const before = rowsOf(plan)
    const after = rowsOf(stressed.editParams!(buildSpineParams(stressed.draft)!))
    const years = before.filter((r) => r.premiumsByPerson[1]!.cover === 'other')
    expect(years.length, '[non-vacuity] Sam holds a former employer’s plan').toBeGreaterThan(0)
    for (const r of years) expect(after[r.t]!.premiumsByPerson[1]!.acaNet, `year ${r.t}`).toBeCloseTo(r.premiumsByPerson[1]!.acaNet * 1.2, 6)
  })
})

describe('no savings, no other income and no marketplace price: a former employer’s plan is the only thing that opens the run', () => {
  // Alex, 67, is on Medicare; Sam, 62, has the old job's plan at $420 a month. Nobody needs a marketplace price.
  const { rothConversion: _roth, ...base } = DEV_SEEDS.health
  const { enrolledPremiumMonthlyToday: _plan, slcspMonthlyToday: _benchmark, ...health } = base.health
  const [alex, sam] = base.people
  const draft = (premiumMonthlyToday?: number): ScenarioDraft => ({
    ...base,
    retirementState: 'NC',
    people: [{ ...alex, birthYear: 1959, currentAge: 67 }, { ...sam, birthYear: 1964, currentAge: 62 }],
    enteredAccounts: [],
    incomeStreams: [],
    health: { ...health, irmaaMagiSeed: [80_000, 80_000], preMedicareCoverByPerson: [{ kind: 'marketplace' }, { kind: 'former-employer', ...(premiumMonthlyToday !== undefined ? { premiumMonthlyToday } : {}) }] },
  })

  it('the run charges the plan and Medicare and prices the state, and the Medicare card says so before the price is in', () => {
    expect(missingRequiredFacts(draft()), 'the plan’s price alone is owed').toEqual([{ labelKey: 'healthOtherPriceLabel', personIndex: 1 }])
    expect(chargesMedicareOnceAnswered(draft())).toBe(true)
    expect(missingRequiredFacts(draft(420))).toEqual([])
    const overlay = buildSpineParams(draft(420))!.overlay!
    expect(overlay.healthcareEnabled).toBe(true)
    expect([overlay.enrolledPremium![0], overlay.slcsp![0]]).toEqual([5_040, 0])
    expect(stateTaxForRun(draft(420))).toBe('NC')
  })
})
