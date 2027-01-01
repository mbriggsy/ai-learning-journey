/**
 * AN ACCOUNT'S LATER DEPOSITS IN THE RUN ITSELF (schema version 45, lane savesteps): the yearly rows every page reads, in the
 * steady market. Nothing here changes the engine; it proves the lists already reach each reader by year. The household: Alex
 * works, Sam has stopped, work ends in 2032 where not said.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate } from '@engine/simulate'
import { buildDateInput, workingYearLedgerForRun } from '@intake/intakeMap'
import type { DateSearchOutcome, DepositStep, EnteredAccount, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { tableRunFor } from '../../../workbench/tableRun'
import { accountFormFromDraft, depositStepShortYears } from '../../profile/drawers/accountFields'

const SEED = DEV_SEEDS.date!
const PLAN: ScenarioDraft = { ...SEED, health: { ...SEED.health, workingYearInvestmentByPerson: [0, 0] } }

function rowsOf(draft: ScenarioDraft, offsetYears = 6): readonly LedgerYearRow[] {
  const answer = { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
  const { params, seed, options } = run.views.steady.request
  const res = simulate(params, seed, options)
  if (res.indeterminate || res.infeasible) throw new Error('the run gave no rows')
  return res.distribution.ledgerRows ?? []
}
const stepped = (steps: readonly DepositStep[], d: ScenarioDraft = PLAN, at = 0): ScenarioDraft => ({
  ...d,
  enteredAccounts: d.enteredAccounts.map((a, i) => (i === at ? { ...a, depositSteps: steps } : a)),
})
const total = (b: LedgerYearRow['end']): number => b.taxable + b.pretax + b.roth + b.hsa

describe('a dated deposit change in the yearly rows', () => {
  it('Sam buys a marketplace plan: less into the 401(k) raises the income the discount reads, from the change’s year and no year before', () => {
    const own: ScenarioDraft = {
      ...PLAN,
      people: [{ ...PLAN.people[0], earnedIncomeReal: 70_000 }, PLAN.people[1]!],
      // Pay covers it, so nothing drawn from savings adds to that income.
      annualSpendingReal: 40_000,
      workingYearCost: { ...(PLAN.workingYearCost as object), kind: 'entered', amountReal: 40_000 } as NonNullable<ScenarioDraft['workingYearCost']>,
      health: { ...PLAN.health, employerPlanCoversRetiredMember: false, couldJoinPlanAtWork: false, stoppedInvestmentIncome: 0 },
    }
    const flat = rowsOf(own)
    const less = rowsOf(stepped([{ fromYear: 2028, annualContribution: 5_000 }], own))
    expect(flat[1]!.premiums.acaNet, 'the premise: Sam pays for cover').toBeGreaterThan(0)
    for (const t of [0, 1]) expect(less[t]!.premiums.acaNet).toBe(flat[t]!.premiums.acaNet)
    for (const t of [2, 3]) expect(less[t]!.premiums.acaNet - flat[t]!.premiums.acaNet).toBeGreaterThan(500)
  })

  it('with “All of it” left over: a rise lowers that year’s credit by what it takes, and a stop never lifts one above the first year’s', () => {
    const saved = DEV_SEEDS.datesaved!
    const flat = rowsOf(saved)
    const first = flat[0]!.leftOverCredit
    expect(first, 'the premise: the seed’s 16,985').toBe(16_985)
    const roth: EnteredAccount = { id: 'r', ownerIndex: 0, kind: 'roth-401k', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 6_000 }] }
    const more = rowsOf({ ...saved, enteredAccounts: [...saved.enteredAccounts, roth] })
    expect([0, 1].map((t) => more[t]!.leftOverCredit)).toEqual([0, 1].map((t) => flat[t]!.leftOverCredit))
    expect(more[2]!.workingYear!.leftOver).toBeCloseTo(flat[2]!.workingYear!.leftOver - 6_000, 6)
    expect(more[2]!.leftOverCredit).toBeLessThanOrEqual(more[2]!.workingYear!.leftOver)
    expect(more[2]!.leftOverCredit).toBeLessThan(first - 4_000)
    for (const r of rowsOf(stepped([{ fromYear: 2028, annualContribution: 0 }], saved)).slice(0, 6)) expect(r.leftOverCredit).toBeLessThanOrEqual(first)
  })

  it('a rise the pay can’t cover is never free money: into a Roth, and paid wholly from brokerage at cost, it adds nothing to the year’s savings', () => {
    const { annualContribution: _a, employerMatchAnnual: _m, ...bare } = PLAN.enteredAccounts[0]!
    const tight: ScenarioDraft = {
      ...PLAN,
      drawdownPolicy: 'taxable-first',
      people: [{ ...PLAN.people[0], earnedIncomeReal: 31_000 }, PLAN.people[1]!],
      // 31,000 less 2,371.50 of payroll tax and no income tax: 28,628.50 pays the expenses exactly.
      annualSpendingReal: 28_628.5,
      workingYearCost: { ...(PLAN.workingYearCost as object), kind: 'entered', amountReal: 28_628.5 } as NonNullable<ScenarioDraft['workingYearCost']>,
      enteredAccounts: [
        { ...bare, kind: 'roth-401k' },
        { id: 'b', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 100_000, basis: 100_000 },
      ],
    }
    const flat = rowsOf(tight)
    const rise = rowsOf(stepped([{ fromYear: 2027, annualContribution: 6_000 }], tight))
    const [was, now] = [flat[1]!, rise[1]!]
    expect(now.contribution.roth).toBe(6_000)
    expect(now.workingYear!.shortfall).toBeCloseTo(6_000, 6)
    expect(now.draw.taxable - was.draw.taxable).toBeGreaterThanOrEqual(6_000)
    expect(total(now.end)).toBeLessThanOrEqual(total(was.end) + 0.01)
  })

  it('beside a premium taken from pay before tax: the drawer, the money picture and the run say one figure for the year a rise leaves short', () => {
    // 36,000 of pay less 2,400 of premiums is taxed: 33,600 × 7.65% = 2,570.40 of payroll tax. 6,000 goes into the 401(k), so 27,600 is
    // left, under a couple's $32,200 standard deduction: no income tax. Expenses are 25,000, the premium in them. Left over:
    // 36,000 − 2,570.40 − 6,000 − 25,000 = 2,429.60. Then 5,000 more a year into brokerage: 2,570.40 short, told as 2,571. With the
    // premium's pay taxed it would be 2,754.
    const brokerage: EnteredAccount = { id: 'b', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 50_000, basis: 50_000 }
    const small: ScenarioDraft = {
      ...PLAN,
      people: [{ ...PLAN.people[0], earnedIncomeReal: 36_000, socialSecurityClaimAge: 70 }, { ...PLAN.people[1]!, socialSecurityClaimAge: 70 }],
      enteredAccounts: [{ ...PLAN.enteredAccounts[0]!, annualContribution: 6_000, employerMatchAnnual: 0 }, brokerage],
      annualSpendingReal: 25_000,
      workingYearCost: { kind: 'entered', amountReal: 25_000, entryPeriod: 'year', stateTaxReading: 'unpriced', premiumsReal: 3_000, pretaxPremiumsByPerson: [2_400, 0] },
    }
    const steps = [{ fromYear: 2028, annualContribution: 5_000 }] as const
    const rise = stepped(steps, small, 1)
    const ledger = workingYearLedgerForRun(rise)
    if (ledger === 'unknown') throw new Error('no picture')
    expect(ledger.workingYears.slice(0, 4).map((y) => y.bottomLine)).toEqual([2_429, 2_429, -2_571, -2_571])
    const seed = accountFormFromDraft(small, { index: 1 })
    const asked = depositStepShortYears(small, 1, seed, { ...seed, steps: accountFormFromDraft(rise, { index: 1 }).steps })
    expect(asked).toMatchObject({ first: 2028, worst: 2_571 })
    const rows = rowsOf(rise)
    expect(rows[2]!.pretaxPremium).toBe(2_400)
    expect([1, 2].map((t) => rows[t]!.workingYear!.shortfall)).toEqual([0, expect.closeTo(2_570.4, 6)])
  })

  it('a change that starts after work stops does nothing', () => {
    expect(rowsOf(stepped([{ fromYear: 2030, annualContribution: 0 }]), 3)).toEqual(rowsOf(PLAN, 3))
    expect(rowsOf(stepped([{ fromYear: 2028, annualContribution: 0 }]), 3)).not.toEqual(rowsOf(PLAN, 3))
  })

  it('a planned stop never brings the date sooner: at no stop year does the money last in more futures', () => {
    const lasting = (d: ScenarioDraft, offset: number): number => {
      const res = simulate(buildCandidateParams(buildDateInput(d)!, offset, 1_000), 7)
      if (res.indeterminate || res.infeasible) throw new Error('no reading')
      return res.distribution.survivalFraction
    }
    // 200,000 less at the start, so the odds have room to move and the deposits years to work in.
    const later: ScenarioDraft = { ...PLAN, enteredAccounts: PLAN.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 700_000 } : a)) }
    const stop = stepped([{ fromYear: 2027, annualContribution: 0 }], later)
    const pairs = [1, 4, 7, 10].map((offset) => [lasting(stop, offset), lasting(later, offset)] as const)
    for (const [stopped, flat] of pairs) expect(stopped).toBeLessThanOrEqual(flat)
    expect(pairs.at(-1)![0], 'the control: the stop really costs').toBeLessThan(pairs.at(-1)![1])
  })
})
