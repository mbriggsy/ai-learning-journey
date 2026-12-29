/**
 * PAY THAT CHANGES BEFORE THE MAIN JOB ENDS (schema version 52, lane pay-steps): the saved form's one reader, the run intake
 * builds from it, and what a change does to a working year's tax, cash, premiums and saved money.
 *
 * The figures are worked here by hand, never read back from the code under test:
 *  - payroll tax (26 U.S.C. §3101): 6.2% up to the wage base and 1.45% on all of it, 0.9% more on a couple's pay together over
 *    $250,000, a line the law never raises. The wage base printed for 2027 is $192,300 (91 FR 67380);
 *  - a 2026 plan's dollars: a 2027 print ÷ 1.0241, and a line fixed in law ÷ 1.0241² in 2028 (`planYearLimits.test.ts` pins the rule);
 *  - a couple's 2026 standard deduction, $32,200, its 12% bracket to $100,800 and its 22% bracket to $211,400 of taxable income
 *    (Rev. Proc. 2025-32). Each case sits well inside its bracket in the later years too;
 *  - the 3.8% surtax (26 U.S.C. §1411) on the smaller of investment income and income over $250,000, a fixed line as well.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture } from '@engine/simulate'
import { payAsOfYear, payInCalendarYear } from '@shared/paySteps'
import type { EnteredAccount, LedgerYearRow, PayStep } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { buildDateInput, workingYearLedgerForRun } from '../intakeMap'
import { rothCatchUpOf } from '../rothCatchUp'
import { applyBundle } from '../whatIf'
import { yearsOf } from './earlyDeathRuns'

/** Alex works, 58 in 2026, on 150,000, with 20,000 into a 401(k); Sam has stopped. No investment income, no state. */
const SEED = DEV_SEEDS.date!
const PLAN: ScenarioDraft = { ...SEED, health: { ...SEED.health, workingYearInvestmentByPerson: [0, 0] } }
const paid = (d: ScenarioDraft, earnedIncomeReal: number, paySteps?: readonly PayStep[]): ScenarioDraft => ({
  ...d,
  people: [{ ...d.people[0], earnedIncomeReal, ...(paySteps !== undefined ? { paySteps } : {}) }, d.people[1]!],
})
const picture = (d: ScenarioDraft) => {
  const l = workingYearLedgerForRun(d)
  if (l === 'unknown') throw new Error('no picture')
  return l
}
const cashIn = (d: ScenarioDraft, year: number): number => picture(d).workingYears.find((y) => y.calendarYear === year)!.cash
const eventsIn = (d: ScenarioDraft, year: number) => picture(d).laterYears.find((y) => y.calendarYear === year)?.events ?? []
const rowsAt = (d: ScenarioDraft, stop: number): readonly LedgerYearRow[] => yearsOf(d, stop, [30, 30])

describe('the saved form and the run intake builds', () => {
  const p = { ...PLAN.people[0], paySteps: [{ fromYear: 2028, payReal: 180_000 }, { fromYear: 2030, payReal: 60_000 }] }

  it('today’s pay until the first change, then each change’s own', () => {
    expect([2026, 2027, 2028, 2029, 2030, 2050].map((y) => payInCalendarYear(p, y))).toEqual([150_000, 150_000, 180_000, 180_000, 60_000, 60_000])
    expect(payInCalendarYear({ paySteps: p.paySteps }, 2027), 'no pay entered yet').toBeUndefined()
    expect(payAsOfYear(p, 2027)).toBe(p)
    expect(payAsOfYear(p, 2029)).toStrictEqual({ ...p, earnedIncomeReal: 180_000, paySteps: [p.paySteps[1]] })
    const { paySteps: _gone, ...bare } = p
    expect(payAsOfYear(p, 2030)).toStrictEqual({ ...bare, earnedIncomeReal: 60_000 })
  })

  it('the run holds each change at the age reached that year, and no key where there is none', () => {
    const people = (d: ScenarioDraft) => buildDateInput(d)!.params.people
    expect(people(paid(PLAN, 150_000, p.paySteps))[0]).toMatchObject({ earnedIncomeReal: 150_000, paySteps: [{ fromAge: 60, payReal: 180_000 }, { fromAge: 62, payReal: 60_000 }] })
    for (const person of people(PLAN)) expect('paySteps' in person).toBe(false)
    // A change dated in or before the first year (a clock set back) is that year's pay, in the run and in Medicare's income.
    const reached = paid(PLAN, 150_000, [{ fromYear: 2026, payReal: 90_000 }])
    expect(people(reached)[0]).toStrictEqual(people(paid(PLAN, 90_000))[0])
    expect(buildDateInput(reached)!.workingYearIrmaaMagiByPerson).toEqual([90_000, 0])
  })

  it('a change to today’s pay gives the same years to the bit; one dollar more does not', () => {
    const same = paid(PLAN, 150_000, [{ fromYear: 2028, payReal: 150_000 }])
    expect(rowsAt(same, 5)).toEqual(rowsAt(PLAN, 5))
    expect(picture(same)).toEqual(picture(PLAN))
    expect(rowsAt(paid(PLAN, 150_000, [{ fromYear: 2028, payReal: 150_001 }]), 5)).not.toEqual(rowsAt(PLAN, 5))
  })
})

describe('a working year’s tax and cash, by hand', () => {
  it('a raise of 1,000 in the 12% bracket leaves 803.50 of it from its own year on, and the year before is untouched', () => {
    // 1,000 − 120 of income tax − 76.50 of payroll tax.
    const raise = paid(PLAN, 150_000, [{ fromYear: 2028, payReal: 151_000 }])
    for (const y of [2026, 2027]) expect(cashIn(raise, y)).toBe(cashIn(PLAN, y))
    for (const y of [2028, 2030]) expect(cashIn(raise, y) - cashIn(PLAN, y)).toBeCloseTo(803.5, 6)
    expect(eventsIn(raise, 2028)).toEqual([{ code: 'payUp', person: 0 }])
  })

  it('across the wage base and the extra Medicare tax’s line: payroll tax on 250,000 in 2028 is 15,371.68', () => {
    // 6.2% × 192,300 ÷ 1.0241 = 11,642.03; 1.45% × 250,000 = 3,625; 0.9% × (250,000 − 250,000 ÷ 1.0241²) = 104.65.
    const rows = rowsAt(paid(PLAN, 150_000, [{ fromYear: 2028, payReal: 250_000 }]), 5)
    expect(rows[1]!.workingYear!.payrollTax).toBeCloseTo(0.0765 * 150_000, 6)
    expect(rows[2]!.workingYear!.payrollTax).toBeCloseTo(15_371.68, 2)
  })

  it('over the surtax’s line, 1,000 more pay costs 301.50: 24% income tax, 3.8% surtax, 1.45% and 0.9% of Medicare tax, no Social Security', () => {
    // 245,000 of pay less 20,000 deposited and 30,000 of investment income is 255,000: 16,628 over the 2028 line, under the 30,000.
    const invested: ScenarioDraft = { ...PLAN, health: { ...PLAN.health, workingYearInvestmentByPerson: [30_000, 0] } }
    const at = (payReal: number) => cashIn(paid(invested, 150_000, [{ fromYear: 2028, payReal }]), 2028)
    expect(at(246_000) - at(245_000)).toBeCloseTo(698.5, 6)
  })

  /** 36,000 of pay, 6,000 into a 401(k), 25,000 of expenses, no income tax: 36,000 − 2,754 − 6,000 − 25,000 = 2,246 left over. */
  const small: ScenarioDraft = {
    ...PLAN,
    people: [{ ...PLAN.people[0], earnedIncomeReal: 36_000, socialSecurityClaimAge: 70 }, { ...PLAN.people[1]!, socialSecurityClaimAge: 70 }],
    enteredAccounts: [{ ...PLAN.enteredAccounts[0]!, annualContribution: 6_000, employerMatchAnnual: 0 }],
    annualSpendingReal: 25_000,
    workingYearCost: { kind: 'entered', amountReal: 25_000, entryPeriod: 'year', stateTaxReading: 'unpriced' },
  }

  it('a cut to 30,000 leaves 2028 short by 3,295, the picture says why, and still shows all ten years', () => {
    // 30,000 − 2,295 of payroll tax − 6,000 − 25,000 = −3,295.
    const cut = picture(paid(small, 36_000, [{ fromYear: 2028, payReal: 30_000 }]))
    expect(cut.workingYears.map((y) => y.bottomLine)).toEqual([2_246, 2_246, ...Array.from({ length: 8 }, () => -3_295)])
    expect(cut.laterYears.find((y) => y.calendarYear === 2028)!.events).toEqual([{ code: 'payDown', person: 0 }])
    expect(cut.laterYears.filter((y) => y.calendarYear > 2028).flatMap((y) => y.events.map((e) => e.code)), 'never “prices”').not.toContain('erosion')
  })

  it('a year short both before and after a raise says it is still short; the raise is no reason', () => {
    const tight = paid({ ...small, workingYearCost: { ...small.workingYearCost!, amountReal: 40_000 } as NonNullable<ScenarioDraft['workingYearCost']> }, 36_000, [{ fromYear: 2028, payReal: 37_000 }])
    expect(eventsIn(tight, 2028).map((e) => e.code)).toEqual(['payUp', 'stillShort'])
  })

  it('a raise that costs more than it brings is the reason itself, never “prices”: it takes one more month’s check from two benefits', () => {
    // The earnings test holds back $1 for each $2, a month's checks at a time and split between them (20 CFR 404.439), so a small raise can lose more.
    const s = DEV_SEEDS.dateshort!
    const early = (paySteps?: readonly PayStep[]): ScenarioDraft => ({
      ...paid({ ...s, people: [{ ...s.people[0], birthYear: 1964, currentAge: 62, socialSecurityClaimAge: 62, pia: 38_400 }, { ...s.people[1]!, pia: 18_000 }] }, 48_000, paySteps),
    })
    const raised = early([{ fromYear: 2028, payReal: 48_960 }])
    expect([2027, 2028].map((y) => cashIn(raised, y) > 0), 'the premise: 2028 is short, and only with the raise').toEqual([true, false])
    expect(cashIn(early(), 2028)).toBeGreaterThan(0)
    expect(eventsIn(raised, 2028).map((e) => e.code)).toEqual(['earningsTestStep', 'payUp'])
  })

  it('deposits don’t follow the pay: a cut under them leaves the year paying both', () => {
    // 5,000 of pay, 382.50 of payroll tax, 6,000 deposited, 25,000 of expenses.
    expect(cashIn(paid(small, 36_000, [{ fromYear: 2028, payReal: 5_000 }]), 2028)).toBeCloseTo(-26_382.5, 6)
  })

  it('money moved out of pre-tax in the year of a raise is a reason only for its own part of the tax', () => {
    // 12% of 1,000 moved is 120 at one total, so it is named beside the raise. With 9,000 fewer deposits it is not, however much tax the raise adds.
    const roth: EnteredAccount = { id: 'r', ownerIndex: 0, kind: 'roth-401k', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 1_000 }] }
    const moved = (pretax: number, payReal?: number): ScenarioDraft => ({
      ...paid(PLAN, 150_000, payReal === undefined ? undefined : [{ fromYear: 2028, payReal }]),
      enteredAccounts: [{ ...PLAN.enteredAccounts[0]!, depositSteps: [{ fromYear: 2028, annualContribution: pretax, employerMatchAnnual: 8_000 }] }, roth],
    })
    const codes = (d: ScenarioDraft) => eventsIn(d, 2028).map((e) => e.code)
    expect(codes(moved(19_000))).toEqual(['depositsLessPretax'])
    expect(codes(moved(19_000, 90_000)), 'a cut lowers the tax and hides nothing').toEqual(['payDown', 'depositsLessPretax'])
    expect(codes(moved(10_000, 250_000))).toEqual(['payUp', 'depositsDown'])
  })
})

describe('what else reads the year’s pay', () => {
  it('Medicare’s surcharge comes two years after a raise, and goes two years after a cut', () => {
    // Both on Medicare from the first year they can be. 150,000 is under a couple's first line ($218,000 in 2026), 400,000 well over it.
    const older: ScenarioDraft = { ...PLAN, people: [{ ...PLAN.people[0], birthYear: 1962, currentAge: 64 }, { ...PLAN.people[1]!, birthYear: 1959, currentAge: 67 }], health: { ...PLAN.health, irmaaMagiSeed: [150_000, 150_000] } }
    const surcharge = (d: ScenarioDraft) => rowsAt(d, 7).slice(0, 7).map((r) => r.premiums.irmaaSurcharge > 0)
    expect(surcharge(older)).toEqual([false, false, false, false, false, false, false])
    expect(surcharge(paid(older, 150_000, [{ fromYear: 2028, payReal: 400_000 }, { fromYear: 2030, payReal: 150_000 }]))).toEqual([false, false, false, false, true, true, false])
  })

  it('a marketplace discount beside pay reads the lower pay from its own year', () => {
    const own: ScenarioDraft = {
      ...paid(PLAN, 70_000),
      annualSpendingReal: 30_000,
      workingYearCost: { kind: 'entered', amountReal: 30_000, entryPeriod: 'year', stateTaxReading: 'unpriced' },
      health: { ...PLAN.health, employerPlanCoversRetiredMember: false, couldJoinPlanAtWork: false, stoppedInvestmentIncome: 0 },
    }
    const flat = rowsAt(own, 5)
    const less = rowsAt(paid(own, 70_000, [{ fromYear: 2028, payReal: 60_000 }]), 5)
    expect(flat[2]!.premiums.acaNet, 'the premise: Sam pays for cover').toBeGreaterThan(0)
    for (const t of [0, 1]) expect(less[t]!.premiums.acaNet).toBe(flat[t]!.premiums.acaNet)
    for (const t of [2, 3]) expect(flat[t]!.premiums.acaNet - less[t]!.premiums.acaNet).toBeGreaterThan(500)
  })

  it('with “All of it” saved, a raise adds nothing past the first year’s left over, and a cut saves less', () => {
    const saved = DEV_SEEDS.datesaved!
    const credit = (d: ScenarioDraft) => rowsAt(d, 5).slice(0, 5).map((r) => r.leftOverCredit)
    const first = credit(saved)[0]!
    expect(first, 'the premise: the seed’s 16,985').toBe(16_985)
    expect(credit(paid(saved, 150_000, [{ fromYear: 2028, payReal: 200_000 }]))[2]).toBe(first)
    // 10,000 less pay in the 12% bracket or above costs more than 6,000 of cash.
    expect(credit(paid(saved, 150_000, [{ fromYear: 2028, payReal: 140_000 }]))[2]).toBeLessThan(first - 6_000)
  })

  it('a death before the stop: the late one’s pay stops, and the other’s own change goes on', () => {
    const both: ScenarioDraft = {
      ...DEV_SEEDS.dip!,
      people: [
        { ...DEV_SEEDS.dip!.people[0], paySteps: [{ fromYear: 2029, payReal: 50_000 }] },
        { ...DEV_SEEDS.dip!.people[1]!, paySteps: [{ fromYear: 2028, payReal: 45_000 }, { fromYear: 2030, payReal: 55_000 }] },
      ],
    }
    // Sam is gone from 2029, the year Alex's pay changes.
    expect(yearsOf(both, 6, [30, 3]).slice(0, 5).map((r) => r.payByPerson)).toEqual([[75_000, 35_000], [75_000, 35_000], [75_000, 45_000], [50_000, 0], [50_000, 0]])
  })

  it('the Roth catch-up line reads last year’s pay, so a later raise never sets it', () => {
    const over: ScenarioDraft = { ...PLAN, enteredAccounts: [{ ...PLAN.enteredAccounts[0]!, annualContribution: 30_000 }] }
    expect(rothCatchUpOf(paid(over, 100_000, [{ fromYear: 2027, payReal: 400_000 }]), 0)).toBeNull()
    expect(rothCatchUpOf(paid(over, 400_000, [{ fromYear: 2027, payReal: 100_000 }]), 0), 'the control').not.toBeNull()
  })

  it('a Roth conversion is taxed on top of the year’s own pay: 10,000 costs 1,200 beside 80,000 of pay and 2,200 beside 200,000', () => {
    // Less 20,000 deposited and the $32,200 deduction, 27,800 and 147,800 are taxed: 12% then 22% on all of the 10,000. Roth
    // money pays the tax, so no draw adds income of its own.
    const taxOf = (payReal: number, converted: number): number => {
      const d = paid({ ...PLAN, workingYearCost: { kind: 'entered', amountReal: 20_000, entryPeriod: 'year', stateTaxReading: 'unpriced' } }, 150_000, [{ fromYear: 2028, payReal }])
      const params = buildCandidateParams(buildDateInput(d)!, 5, 1)
      const run: typeof params = { ...params, drawdownPolicy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'], overlay: { ...params.overlay!, ...(converted > 0 ? { conversions: [0, 0, converted] } : {}) } }
      const rows = simulate(run, 7, { namedFuture: { ...steadyFuture(run), longevityU: [0, 0] }, ledgerRows: true })
      if (rows.indeterminate || rows.infeasible) throw new Error(rows.reason)
      return rows.distribution.ledgerRows![2]!.taxPaid
    }
    expect(taxOf(80_000, 10_000) - taxOf(80_000, 0)).toBeCloseTo(1_200, 6)
    expect(taxOf(200_000, 10_000) - taxOf(200_000, 0)).toBeCloseTo(2_200, 6)
  })

  it('a what-if that moves the stop keeps the changes', () => {
    const plan = paid(PLAN, 150_000, [{ fromYear: 2028, payReal: 60_000 }])
    const out = applyBundle(plan, [{ kind: 'stop-year', calendarYear: 2031 }], 2026)
    if (!out.ok) throw new Error(out.refusal.kind)
    expect(out.draft.people).toEqual(plan.people)
  })

  it('the date search: a cut never helps, and at a stop before it nothing moves', () => {
    const later: ScenarioDraft = { ...PLAN, enteredAccounts: PLAN.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 700_000 } : a)) }
    const cut = paid(later, 150_000, [{ fromYear: 2029, payReal: 60_000 }])
    const lasting = (d: ScenarioDraft, stop: number): number => {
      const res = simulate(buildCandidateParams(buildDateInput(d)!, stop, 1_000), 7)
      if (res.indeterminate || res.infeasible) throw new Error('no reading')
      return res.distribution.survivalFraction
    }
    expect(lasting(cut, 3)).toBe(lasting(later, 3))
    expect(lasting(cut, 9)).toBeLessThan(lasting(later, 9))
  })
})
