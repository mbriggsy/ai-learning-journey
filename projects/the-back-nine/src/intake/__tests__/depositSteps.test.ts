/**
 * AN ACCOUNT'S DEPOSITS FROM A LATER YEAR ON (schema version 45, lane savesteps): the one reader, the yearly lists it builds, the
 * limits of each change's own year, the money picture's reasons and the what-if tray's deposit beside a planned change.
 *
 * The figures are worked here by hand, never read back from the code under test:
 *  - the limits from IRS Notice 2026-66 (2027: $25,500, $8,500 more from 50, an IRA's $7,500 + $1,100, $75,000 with the match),
 *    in a 2026 plan's dollars: the print ÷ 1.0241 (`planYearLimits.test.ts` pins that rule);
 *  - payroll tax at 7.65% (Social Security 6.2%, Medicare 1.45%), pay under every cap;
 *  - the 12% bracket and the standard deduction of Rev. Proc. 2025-32 (a couple's 2026: $32,200, then 10% to $24,800 and 12% to
 *    $100,800). $97,800 is taxed at 12% at the margin, and a deposit that lowers it stays there.
 */
import { describe, expect, it } from 'vitest'
import { depositsAsOfYear, depositsInYear, everDeposits, everOwnDeposit } from '@shared/depositSteps'
import type { DepositStep, EnteredAccount, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { fieldErrorText } from '../fieldErrors'
import { buildDateInput, workingYearDraftEvents, workingYearLedgerForRun, workingYearsContribute } from '../intakeMap'
import { allRuleFields, validateDraft } from '../sanity'
import { applyBundle } from '../whatIf'

const K = 1.0241
/** Alex works, 58 in 2026, pays 20,000 into a 401(k) with an 8,000 match; Sam has stopped. No investment income, no state. */
const SEED = DEV_SEEDS.date!
const PLAN: ScenarioDraft = { ...SEED, health: { ...SEED.health, workingYearInvestmentByPerson: [0, 0] } }
const START = PLAN.startCalendarYear
const PLAN_401K = PLAN.enteredAccounts[0]!

const withAccounts = (accounts: readonly EnteredAccount[], d: ScenarioDraft = PLAN): ScenarioDraft => ({ ...d, enteredAccounts: accounts })
const stepped = (depositSteps: readonly DepositStep[], d: ScenarioDraft = PLAN): ScenarioDraft =>
  withAccounts(d.enteredAccounts.map((a, i) => (i === 0 ? { ...a, depositSteps } : a)), d)
const alexStreams = (d: ScenarioDraft) => buildDateInput(d)!.params.overlay!.accumulation!.contributionsByPerson[0]!
const cashIn = (d: ScenarioDraft, year: number): number => {
  const ledger = workingYearLedgerForRun(d)
  if (ledger === 'unknown') throw new Error('no picture')
  return ledger.workingYears.find((y) => y.calendarYear === year)!.cash
}
const limitsOver = (d: ScenarioDraft) =>
  validateDraft(d, new Set(allRuleFields(d)), { periodConfirmed: true })
    .filter((v) => v.rule === 'contribution-over-ceiling' || v.rule === 'additions-over-415c')
    .map((v) => [v.field, fieldErrorText(v)])

describe('what goes in, by year', () => {
  it('the premise: 2026, and the seed’s own deposit', () => {
    expect([START, PLAN_401K.annualContribution, PLAN_401K.employerMatchAnnual, PLAN.people[0].currentAge]).toEqual([2026, 20_000, 8_000, 58])
  })

  it('the reader: today’s figures until the first change, then each change’s own, a match it does not name being none', () => {
    const a = { ...PLAN_401K, depositSteps: [{ fromYear: 2029, annualContribution: 5_000 }, { fromYear: 2031, annualContribution: 0, employerMatchAnnual: 1_000 }] }
    const read = (y: number) => Object.values(depositsInYear(a, y))
    expect([2026, 2028, 2029, 2030, 2031, 2050].map(read)).toEqual([
      [20_000, 8_000, undefined],
      [20_000, 8_000, undefined],
      [5_000, undefined, undefined],
      [5_000, undefined, undefined],
      [0, 1_000, undefined],
      [0, 1_000, undefined],
    ])
    expect(depositsAsOfYear(a, 2028)).toBe(a)
    expect([everDeposits({ depositSteps: [{ fromYear: 2029, annualContribution: 0 }] }), everDeposits({ depositSteps: [{ fromYear: 2029, annualContribution: 0, employerMatchAnnual: 1 }] })]).toEqual([false, true])
    expect([everOwnDeposit({ depositSteps: [{ fromYear: 2029, annualContribution: 0, hsaEmployerAnnual: 1 }] }), everOwnDeposit({ depositSteps: [{ fromYear: 2029, annualContribution: 1 }] })]).toEqual([false, true])
  })

  it('the run’s yearly lists: up, down, a stop, and a start from $0', () => {
    const years = (s: readonly number[] | undefined) => s?.slice(0, 5)
    const up = alexStreams(stepped([{ fromYear: 2029, annualContribution: 26_000, employerMatchAnnual: 8_000 }]))
    expect([years(up.pretax), years(up.employerMatch)]).toEqual([[20_000, 20_000, 20_000, 26_000, 26_000], [8_000, 8_000, 8_000, 8_000, 8_000]])
    const down = alexStreams(stepped([{ fromYear: 2029, annualContribution: 5_000, employerMatchAnnual: 2_000 }]))
    expect([years(down.pretax), years(down.employerMatch)]).toEqual([[20_000, 20_000, 20_000, 5_000, 5_000], [8_000, 8_000, 8_000, 2_000, 2_000]])
    const stop = alexStreams(stepped([{ fromYear: 2029, annualContribution: 0 }]))
    expect([years(stop.pretax), years(stop.employerMatch)]).toEqual([[20_000, 20_000, 20_000, 0, 0], [8_000, 8_000, 8_000, 0, 0]])
    const { annualContribution: _a, employerMatchAnnual: _m, ...bare } = PLAN_401K
    const later = withAccounts([{ ...bare, depositSteps: [{ fromYear: 2028, annualContribution: 6_000 }] }])
    expect(workingYearsContribute(later)).toBe(true)
    expect(years(alexStreams(later).pretax)).toEqual([0, 0, 6_000, 6_000, 6_000])
    expect(workingYearsContribute(withAccounts([bare]))).toBe(false)
  })

  it('a change equal to today’s figures builds the same run to the bit, and names no year', () => {
    const same = stepped([{ fromYear: 2029, annualContribution: 20_000, employerMatchAnnual: 8_000 }])
    expect(JSON.stringify(buildDateInput(same))).toBe(JSON.stringify(buildDateInput(PLAN)))
    expect(workingYearDraftEvents(same, 40)).toEqual(workingYearDraftEvents(PLAN, 40))
    const dollar = stepped([{ fromYear: 2029, annualContribution: 20_001, employerMatchAnnual: 8_000 }])
    expect(JSON.stringify(buildDateInput(dollar)), 'the control: one dollar moves it').not.toBe(JSON.stringify(buildDateInput(PLAN)))
  })

  it('the match over the yearly cap is cut to what the change’s own deposit leaves: 75,000 ÷ 1.0241 less 20,000', () => {
    const young: ScenarioDraft = { ...PLAN, people: [{ ...PLAN.people[0], birthYear: 1980, currentAge: 46 }, PLAN.people[1]!] }
    const match = alexStreams(stepped([{ fromYear: 2028, annualContribution: 20_000, employerMatchAnnual: 60_000 }], young)).employerMatch!
    expect(match[1]).toBe(8_000)
    expect(match[2]).toBeCloseTo(75_000 / K - 20_000, 6)
  })
})

describe('the legal limit, in the change’s own year', () => {
  const born = (birthYear: number, steps: readonly DepositStep[], kind: EnteredAccount['kind'] = '401k', today = 0): ScenarioDraft => ({
    ...PLAN,
    people: [{ ...PLAN.people[0], birthYear, currentAge: 2026 - birthYear }, PLAN.people[1]!],
    enteredAccounts: [{ id: 'a', ownerIndex: 0, kind, ticker: 'VTI', valueToday: 1, annualContribution: today, depositSteps: steps }],
  })
  const field = 'enteredAccounts.0.depositSteps.0.annualContribution'

  it('someone who turns 50 in the change’s year may make the catch-up deposit that year, and not the year before', () => {
    // (25,500 + 8,500) ÷ 1.0241 = 33,199.88; without the catch-up 25,500 ÷ 1.0241 = 24,899.91.
    expect(limitsOver(born(1978, [{ fromYear: 2028, annualContribution: 33_200 }]))).toEqual([])
    expect(limitsOver(born(1978, [{ fromYear: 2027, annualContribution: 33_200 }]))).toEqual([
      [field, 'In 2027, the deposits are over $24,900, in 2026 dollars. That is the legal limit at that age. It covers all of this person’s accounts of this kind together.'],
    ])
    expect(limitsOver(born(1979, [{ fromYear: 2028, annualContribution: 33_200 }])), 'a changed birth year is caught').toHaveLength(1)
  })

  it('an IRA’s later limit is under today’s print, in the plan’s own 2026 dollars: 8,600 ÷ 1.0241 = 8,397.62', () => {
    expect(limitsOver(born(1970, [{ fromYear: 2030, annualContribution: 8_600 }], 'roth-ira')).map(([, words]) => words)).toEqual([
      'In 2030, the deposits are over $8,398, in 2026 dollars. That is the legal limit at that age. It covers all of this person’s accounts of this kind together.',
    ])
    expect(limitsOver(born(1970, [{ fromYear: 2030, annualContribution: 8_398 }], 'roth-ira'))).toEqual([])
  })

  it('two accounts share one limit, whichever of them the change is on; a match counts only against the larger cap', () => {
    const base = born(1980, [{ fromYear: 2028, annualContribution: 15_000 }], 'roth-401k')
    const two = (own: number): ScenarioDraft => withAccounts([...base.enteredAccounts, { id: 'b', ownerIndex: 0, kind: '401k', ticker: 'VTI', valueToday: 1, annualContribution: own }], base)
    expect(limitsOver(two(9_899))).toEqual([])
    expect(limitsOver(two(9_901)).map(([f]) => f)).toEqual([field])
    // 75,000 ÷ 1.0241 = 73,235.04.
    const matched = (employerMatchAnnual: number) => limitsOver(born(1980, [{ fromYear: 2028, annualContribution: 20_000, employerMatchAnnual }]))
    expect(matched(53_235)).toEqual([])
    expect(matched(53_236)).toEqual([
      ['enteredAccounts.0.depositSteps.0.employerMatchAnnual', 'In 2028, the deposit and the employer match together are over $73,235, in 2026 dollars. That is the legal limit at that age. Enter less in one of them.'],
    ])
  })

  it('no limit to read is no refusal and no throw: a brokerage account, someone who has stopped, an age past 120', () => {
    const big = [{ fromYear: 2100, annualContribution: 900_000 }]
    expect(limitsOver(born(1970, big, 'brokerage'))).toEqual([])
    expect(limitsOver(born(1970, big))).toEqual([])
    const stopped = born(1970, [{ fromYear: 2028, annualContribution: 900_000 }])
    expect(limitsOver({ ...stopped, people: [{ ...stopped.people[0], workStatus: 'retired', retirementAge: 56 }, stopped.people[1]!] })).toEqual([])
  })
})

describe('the money picture', () => {
  it('a pre-tax rise of 6,000 takes 5,280 from the year’s cash (6,000 less 12% tax); the same into a Roth takes all 6,000; no year before it moves', () => {
    const roth: EnteredAccount = { id: 'r', ownerIndex: 0, kind: 'roth-401k', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 6_000 }] }
    const pretaxRise = stepped([{ fromYear: 2028, annualContribution: 26_000, employerMatchAnnual: 8_000 }])
    const rothRise = withAccounts([...PLAN.enteredAccounts, roth])
    for (const d of [pretaxRise, rothRise]) expect([2026, 2027].map((y) => cashIn(d, y))).toEqual([2026, 2027].map((y) => cashIn(PLAN, y)))
    for (const y of [2028, 2030]) {
      expect(cashIn(PLAN, y) - cashIn(pretaxRise, y)).toBeCloseTo(5_280, 6)
      expect(cashIn(PLAN, y) - cashIn(rothRise, y)).toBeCloseTo(6_000, 6)
    }
  })

  /** 36,000 of pay, 6,000 into a 401(k), 25,000 of expenses. The 30,000 left taxable is under a couple's standard deduction, so
   *  no income tax: 36,000 − 2,754 payroll − 6,000 − 25,000 = 2,246 left over, every year. */
  const small: ScenarioDraft = {
    ...PLAN,
    people: [{ ...PLAN.people[0], earnedIncomeReal: 36_000, socialSecurityClaimAge: 70 }, { ...PLAN.people[1]!, socialSecurityClaimAge: 70 }],
    enteredAccounts: [{ ...PLAN_401K, annualContribution: 6_000, employerMatchAnnual: 0 }, { id: 'b', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 50_000, basis: 50_000 }],
    annualSpendingReal: 25_000,
    workingYearCost: { kind: 'entered', amountReal: 25_000, amountUnit: 'year' } as unknown as NonNullable<ScenarioDraft['workingYearCost']>,
  }
  const picture = (d: ScenarioDraft) => {
    const l = workingYearLedgerForRun(d)
    if (l === 'unknown') throw new Error('no picture')
    return l
  }
  const smallWith = (steps: readonly DepositStep[], at: 0 | 1) => withAccounts(small.enteredAccounts.map((a, i) => (i === at ? { ...a, depositSteps: steps } : a)), small)

  it('a rise that makes a year short, to the dollar: 2,246 left over, then 5,000 more into brokerage is 2,754 short; the picture names the year and why', () => {
    expect(picture(small).workingYears.slice(0, 4).map((y) => y.bottomLine)).toEqual([2_246, 2_246, 2_246, 2_246])
    const l = picture(smallWith([{ fromYear: 2028, annualContribution: 5_000 }], 1))
    expect(l.workingYears.slice(0, 4).map((y) => y.bottomLine)).toEqual([2_246, 2_246, -2_754, -2_754])
    expect(l.laterYears.find((y) => y.calendarYear === 2028)!.events).toEqual([{ code: 'depositsUp', person: 0 }])
  })

  it('a stop leaves the year that much more, and is named: 2,000 a year into brokerage, then none', () => {
    const l = picture(withAccounts(small.enteredAccounts.map((a, i) => (i === 1 ? { ...a, annualContribution: 2_000, depositSteps: [{ fromYear: 2028, annualContribution: 0 }] } : a)), small))
    expect(l.workingYears.slice(1, 3).map((y) => y.bottomLine)).toEqual([246, 2_246])
    expect(l.laterYears.find((y) => y.calendarYear === 2028)!.events).toEqual([{ code: 'depositsDown', person: 0 }])
  })

  it('from pre-tax to Roth at one total: the tax rises 12% of what moved, and that is the reason', () => {
    const roth: EnteredAccount = { id: 'r', ownerIndex: 0, kind: 'roth-401k', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 1_000 }] }
    const base = stepped([{ fromYear: 2028, annualContribution: 19_000, employerMatchAnnual: 8_000 }])
    const moved = withAccounts([...base.enteredAccounts, roth], base)
    expect(cashIn(PLAN, 2028) - cashIn(moved, 2028)).toBeCloseTo(120, 6)
    const events = (d: ScenarioDraft) => picture(d).laterYears.find((y) => y.calendarYear === 2028)?.events ?? []
    expect(events(moved)).toContainEqual({ code: 'depositsLessPretax', person: 0 })
    // 10,000 less pre-tax and 1,000 more Roth: 9,000 fewer deposits against 1,200 of tax, so the tax is no reason.
    const lower = stepped([{ fromYear: 2028, annualContribution: 10_000, employerMatchAnnual: 8_000 }])
    expect(events(withAccounts([...lower.enteredAccounts, roth], lower)).map((e) => e.code)).toEqual(['depositsDown'])
  })

  it('a change is never told as a catch-up limit that ends, a rise typed at the limit in the year someone turns 64 included', () => {
    const at64: ScenarioDraft = { ...PLAN, people: [{ ...PLAN.people[0], birthYear: 1965, currentAge: 61 }, PLAN.people[1]!] }
    const rise = stepped([{ fromYear: 2029, annualContribution: 33_200, employerMatchAnnual: 8_000 }], at64)
    expect(limitsOver(rise)).toEqual([])
    expect(workingYearDraftEvents(rise, 5)).toEqual([{ yearsIn: 3, code: 'depositsUp', person: 0 }])
    const over = stepped([{ fromYear: 2029, annualContribution: 60_000, employerMatchAnnual: 8_000 }])
    expect(workingYearDraftEvents(over, 5)).toEqual([{ yearsIn: 3, code: 'depositsUp', person: 0 }])
  })
})

describe('the tray’s deposit beside a planned change', () => {
  const plan = stepped([{ fromYear: 2029, annualContribution: 0 }])
  const lever = (annualContribution: number): WhatIfLeverV6 => ({ kind: 'deposits', accountId: PLAN_401K.id!, annualContribution })

  it('changes the years before it, and the planned stop stays', () => {
    const out = applyBundle(plan, [lever(24_000)], START)
    if (!out.ok) throw new Error(out.refusal.kind)
    expect(out.draft.enteredAccounts[0]).toEqual({ ...plan.enteredAccounts[0], annualContribution: 24_000 })
    expect(alexStreams(out.draft).pretax!.slice(0, 5)).toEqual([24_000, 24_000, 24_000, 0, 0])
  })

  it('a deposit that fits this year and not the year another account’s change starts is refused, naming that year and his own account', () => {
    // 2028 at 60: (25,500 + 11,750) ÷ 1.0241 = 36,373.40. 24,000 + 12,000 fits; 25,000 + 12,000 does not.
    const roth: EnteredAccount = { id: 'r', ownerIndex: 0, kind: 'roth-401k', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 12_000 }] }
    const shared = withAccounts([...plan.enteredAccounts, roth], plan)
    expect(applyBundle(shared, [lever(24_000)], START).ok).toBe(true)
    expect(applyBundle(shared, [lever(25_000)], START)).toEqual({
      ok: false,
      refusal: { kind: 'deposits-over-limit', accountId: PLAN_401K.id, rule: 'contribution-over-ceiling', year: '2028' },
    })
  })
})
