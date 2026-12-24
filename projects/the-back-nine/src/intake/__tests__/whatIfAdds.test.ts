import { describe, expect, it } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildPurchase, purchaseFormFrom } from '@ui/screens/profile/drawers/purchaseFields'
import { buildOtherIncome, otherIncomeFormFrom } from '@ui/screens/profile/drawers/otherIncomeFields'
import type { EnteredAccount, LoanRecord, PurchaseRecord, WhatIfAccountV24, WhatIfIncomeStreamV24, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildDateInput, buildSpineParams, oneTimeYearRange } from '../intakeMap'
import { applyBundle, loansUnder } from '../whatIf'

/** The what-if tray's version-24 levers: who works past the first stop, a new income and a new account, each written on a copy. */
const YEAR = 2026
const dip = DEV_SEEDS.dip
const LATER = { personIndex: 1, years: 3, payReal: 20_000, coversBoth: false } as const
const later: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: LATER } }
const stream: WhatIfIncomeStreamV24 = { id: 'income-new', ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0.5 }
const addIncome: WhatIfLeverV6 = { kind: 'new-income', stream }
const account: WhatIfAccountV24 = { id: 'acct-new', ownerIndex: 0, kind: 'brokerage', valueToday: 0, basis: 0, annualContribution: 1_000, manualBlend: { kind: 'exact', stockPct: 50, bondPct: 50, cashPct: 0 } }
const addAccount = (over: Partial<WhatIfAccountV24> = {}): WhatIfLeverV6 => {
  const { basis: _basis, ...rest } = account
  return { kind: 'new-account', account: (over.kind === undefined ? { ...account, ...over } : { ...rest, ...over }) as WhatIfAccountV24 }
}
const applied = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): ScenarioDraft => {
  const out = applyBundle(d, bundle, YEAR)
  if (!out.ok) throw new Error(out.refusal.kind)
  return out.draft
}
const refusal = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): string => {
  const out = applyBundle(d, bundle, YEAR)
  return out.ok ? 'applied' : out.refusal.kind
}
const retire = (d: ScenarioDraft, i: number): ScenarioDraft => ({ ...d, people: d.people.map((p, j) => (j === i ? { ...p, workStatus: 'retired' as const } : p)) as unknown as ScenarioDraft['people'] })

describe('later-stop', () => {
  it('writes the plan’s own field on the copy, and the run’s input reads it; "together" takes a plan’s later stop off', () => {
    const copied = applied(dip, [later])
    expect(copied.laterStop).toEqual(LATER)
    expect(copied).not.toHaveProperty('stopTogether')
    expect(buildDateInput(copied)?.laterStop).toEqual(LATER)
    const together = applied(copied, [{ kind: 'later-stop', choice: { kind: 'together' } }])
    expect(together).not.toHaveProperty('laterStop')
    expect(together.stopTogether).toBe(true)
    expect(buildDateInput(together)).toEqual(buildDateInput(dip))
  })

  it('is refused by name where one of them has stopped working', () => {
    expect(refusal(retire(dip, 1), [later])).toBe('later-stop-one-works')
  })
})

describe('new-income', () => {
  it('joins the end of the list with its id, and no id reaches the run', () => {
    const copied = applied(dip, [addIncome])
    expect(copied.incomeStreams.at(-1)).toEqual(stream)
    const { id: _id, ...bare } = stream
    expect(buildDateInput(copied)).toEqual(buildDateInput({ ...dip, incomeStreams: [...dip.incomeStreams, bare] }))
  })

  it('applied, then edited on the Income page, then run again: refused, never paid twice', () => {
    const plan = applied(dip, [addIncome])
    expect(refusal(plan, [addIncome])).toBe('income-already-there')
    const at = plan.incomeStreams.length - 1
    const seed = otherIncomeFormFrom(plan, { index: at })
    const edited = buildOtherIncome(plan, at, seed, { ...seed, annualRealToday: 15_000 })
    if (!edited.ok) throw new Error(JSON.stringify(edited.fields))
    expect(edited.draft.incomeStreams[at]).toMatchObject({ id: 'income-new', annualRealToday: 15_000 })
    expect(refusal(edited.draft, [addIncome])).toBe('income-already-there')
  })
})

describe('new-account', () => {
  it('joins the end of the list, and its deposit reaches the run', () => {
    const copied = applied(dip, [addAccount()])
    expect(copied.enteredAccounts.at(-1)).toEqual(account)
    const deposits = (d: ScenarioDraft) => JSON.stringify(buildDateInput(d)?.params.overlay?.accumulation)
    expect(deposits(copied)).not.toBe(deposits(dip))
  })

  it('is applied before a mix lever, whichever comes first in the bundle', () => {
    const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 20, bondPct: 80, cashPct: 0 }
    expect(applied(dip, [mix, addAccount()])).toEqual(applied(dip, [addAccount(), mix]))
  })

  it('is refused by name: an id the plan holds, an owner who stopped working, a second person’s HSA, deposits over the limit', () => {
    expect(refusal(applied(dip, [addAccount()]), [addAccount()])).toBe('account-already-there')
    expect(refusal(retire(dip, 0), [addAccount()])).toBe('new-account-owner-not-working')
    const hsa: EnteredAccount = { id: 'hsa-1', ownerIndex: 1, kind: 'hsa', valueToday: 500, manualBlend: account.manualBlend }
    const others = dip.enteredAccounts.filter((a) => a.kind !== 'hsa')
    expect(refusal({ ...dip, enteredAccounts: [...others, hsa] }, [addAccount({ kind: 'hsa' })])).toBe('new-account-second-hsa')
    expect(refusal(dip, [addAccount({ kind: 'roth-ira', annualContribution: 90_000 })])).toBe('deposits-over-limit')
  })
})

/**
 * The loan levers (schema version 27), on the textbook mortgage: $300,000 at 6%, $1,798.65 a month, read in January 2026.
 * At $2,300 a month the closed form n = -ln(1 - 0.005 x 300,000 / 2,300) / ln(1.005) = 211.7 payments, worked by hand: the
 * 212th falls in August 2043, so 2042 is the last whole year and 2043 pays 7 whole payments and a part.
 */
const mortgage = DEV_SEEDS.mortgage
const LOAN = mortgage.loans![0]!
const car: LoanRecord = { id: 'loan-car', name: 'Car', owner: 'first', balance: 25_000, balanceYear: YEAR, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 483.32 }
const paid = (d: ScenarioDraft): readonly number[] => buildSpineParams(d)!.loanPaymentsReal!
const change = (over: { monthlyPayment?: number; payoffYear?: number }): WhatIfLeverV6 => ({ kind: 'loan', loanId: LOAN.id, ...over })
const problem = (d: ScenarioDraft, lever: WhatIfLeverV6) => {
  const out = applyBundle(d, [lever], YEAR)
  return !out.ok && out.refusal.kind === 'loan-change' ? out.refusal.problem : out
}

describe('loan', () => {
  it('a higher payment is charged from the first year and ends the loan in 2043; the other loan and every account stay put', () => {
    const two: ScenarioDraft = { ...mortgage, loans: [LOAN, car] }
    const copied = applied(two, [change({ monthlyPayment: 2_300 })])
    expect(copied.loans).toEqual([{ ...LOAN, monthlyPayment: 2_300 }, car])
    expect(copied.enteredAccounts).toBe(two.enteredAccounts)
    const alone = paid(applied(mortgage, [change({ monthlyPayment: 2_300 })]))
    expect(alone[0]! - paid(mortgage)[0]!).toBeCloseTo(12 * (2_300 - 1_798.65), 6)
    expect(alone[2042 - YEAR]).toBeGreaterThan(0)
    expect(alone[2043 - YEAR]! / alone[2042 - YEAR]!, '7 whole payments and a part, in that year’s prices').toBeLessThan(8 / 12)
    expect(alone[2043 - YEAR]! / alone[2042 - YEAR]!).toBeGreaterThan(6.5 / 12)
    expect(alone[2044 - YEAR]).toBe(0)
  })

  it('an earlier payoff year lands on the loan it names, and both together stand', () => {
    expect(applied(mortgage, [change({ payoffYear: 2036 })]).loans).toEqual([{ ...LOAN, payoffYear: 2036 }])
    expect(applied(mortgage, [change({ monthlyPayment: 2_300, payoffYear: 2036 })]).loans).toEqual([{ ...LOAN, monthlyPayment: 2_300, payoffYear: 2036 }])
  })

  it('a payment that ends the loan before the plan’s own early year takes that year off; one that doesn’t keeps it', () => {
    const early = (payoffYear: number): ScenarioDraft => ({ ...mortgage, loans: [{ ...LOAN, payoffYear }] })
    expect(applied(early(2050), [change({ monthlyPayment: 2_300 })]).loans![0]).not.toHaveProperty('payoffYear')
    expect(applied(early(2040), [change({ monthlyPayment: 2_300 })]).loans![0]).toHaveProperty('payoffYear', 2040)
  })

  it('is refused by name: a lower payment, a year after the loan ends, a year after the higher payment ends it, a loan gone', () => {
    expect(problem(mortgage, change({ monthlyPayment: 1_798 }))).toEqual({ kind: 'payment-lower', planPayment: 1_798.65 })
    expect(problem(mortgage, change({ payoffYear: 2056 }))).toEqual({ kind: 'year-later', endYear: 2055 })
    expect(problem(mortgage, change({ monthlyPayment: 2_300, payoffYear: 2050 }))).toEqual({ kind: 'year-after-payment', payment: 2_300, endYear: 2043 })
    expect(refusal(dip, [change({ payoffYear: 2036 })])).toBe('loan-gone')
  })

  it('is refused, never run at $0, once its end comes before the balance’s own year or the plan’s first year', () => {
    const retyped: ScenarioDraft = { ...mortgage, loans: [{ ...LOAN, balance: 299_700, balanceYear: YEAR + 1 }] }
    const late: ScenarioDraft = { ...mortgage, startCalendarYear: YEAR + 1 }
    const passed = { kind: 'year-passed', payoffYear: YEAR, firstYear: YEAR + 1 }
    expect(problem(retyped, change({ payoffYear: YEAR })), 'the balance typed again a year later').toEqual(passed)
    expect(problem(late, change({ payoffYear: YEAR })), 'the plan starts a year later').toEqual(passed)
    expect(applied(retyped, [change({ payoffYear: YEAR + 1 })]).loans![0]).toHaveProperty('payoffYear', YEAR + 1)
    // A raise on last year's balance would be credited for months the plan never charges.
    expect(problem(late, change({ monthlyPayment: 2_300 }))).toEqual({ kind: 'balance-before-plan', firstYear: YEAR + 1 })
    expect(applied(late, [change({ monthlyPayment: LOAN.monthlyPayment, payoffYear: 2036 })]).loans![0], 'the plan’s own payment, held after Apply').toHaveProperty('payoffYear', 2036)
    const taken: ScenarioDraft = { ...late, loans: [{ ...LOAN, startsThen: true }] }
    expect(problem(taken, change({ monthlyPayment: 2_300 }))).toEqual({ kind: 'start-before-plan', firstYear: YEAR + 1 })
    const over: ScenarioDraft = { ...late, loans: [{ ...LOAN, balance: 6_000, monthlyPayment: 700 }] }
    expect(problem(over, change({ payoffYear: YEAR }))).toEqual({ kind: 'plan-ended', endYear: YEAR })
    expect(applied(mortgage, [change({ monthlyPayment: 40_000 })]).loans![0]).toHaveProperty('monthlyPayment', 40_000)
  })

  it('applied, then run again on the plan it wrote: the same plan, never refused', () => {
    const lever = change({ monthlyPayment: 2_300, payoffYear: 2036 })
    const plan = applied(mortgage, [lever])
    expect(applied(plan, [lever])).toEqual(plan)
  })
})

describe('new-loan', () => {
  const add: WhatIfLeverV6 = { kind: 'new-loan', loan: car }
  it('joins the end of the list; its payments are charged and no account gains a dollar', () => {
    const copied = applied(mortgage, [add])
    expect(copied.loans).toEqual([LOAN, car])
    expect(copied.enteredAccounts).toBe(mortgage.enteredAccounts)
    expect(paid(copied)[0]! - paid(mortgage)[0]!).toBeCloseTo(12 * 483.32, 6)
    // $25,000 at 6% over 60 months is $483.32 a month: paid off in December 2030.
    expect(paid(copied)[2031 - YEAR]).toBe(paid(mortgage)[2031 - YEAR])
    expect(applied(dip, [add]).loans, 'a plan with no loan yet').toEqual([car])
  })

  it('one that starts later is charged nothing before its first year, and a raise on it counts from its first payment', () => {
    const later: LoanRecord = { ...car, balanceYear: 2030, balanceMonth: 9, startsThen: true }
    const copied = paid(applied(DEV_SEEDS.retired, [{ kind: 'new-loan', loan: later }]))
    expect(copied.slice(0, 2030 - YEAR)).toEqual([0, 0, 0, 0])
    // 4 payments in 2030, 12 in 2031, each year's own prices (2.41% a year).
    expect(copied[2031 - YEAR]! / copied[2030 - YEAR]!).toBeCloseTo(3 / 1.0241, 6)
    const raised = paid(applied({ ...DEV_SEEDS.retired, loans: [later] }, [{ kind: 'loan', loanId: later.id, monthlyPayment: 966.64 }]))
    expect(raised[2029 - YEAR]).toBe(0)
    expect(raised[2030 - YEAR]! / copied[2030 - YEAR]!).toBeCloseTo(2, 6)
  })

  it('loansUnder: the loans that what-if’s run pays, whatever else the bundle holds; the plan’s own where a loan lever is refused', () => {
    const raise = change({ monthlyPayment: 2_300 })
    const spend: WhatIfLeverV6 = { kind: 'spending', op: 'total', annualSpendingReal: 50_000 }
    expect(loansUnder(mortgage, [spend, raise, add], YEAR)).toEqual(applied(mortgage, [spend, raise, add]).loans)
    expect(loansUnder(dip, [add], YEAR)).toEqual([car])
    expect(loansUnder(dip, [spend], YEAR)).toBeUndefined()
    expect(loansUnder(mortgage, [change({ monthlyPayment: 100 })], YEAR)).toBe(mortgage.loans)
  })

  it('is refused by name: an id the plan holds, and a payment that never pays it off', () => {
    expect(refusal(applied(dip, [add]), [add])).toBe('loan-already-there')
    expect(refusal(dip, [{ kind: 'new-loan', loan: { ...car, monthlyPayment: 100 } }])).toBe('new-loan-unpayable')
    expect(refusal({ ...dip, startCalendarYear: YEAR + 1 }, [{ kind: 'new-loan', loan: car }]), 'started before the plan').toBe('new-loan-before-plan')
  })
})

/**
 * A purchase as a what-if (schema version 35). What settles it: the what-if's built input equals, byte for byte, the plan's
 * with the same purchase typed on Goals through the drawer's own Save (`buildPurchase`).
 */
describe('new-purchase', () => {
  const BOAT: PurchaseRecord = { id: 'purchase-boat', name: 'Boat', year: 2030, amount: 25_000 }
  const add = (purchase: PurchaseRecord): WhatIfLeverV6 => ({ kind: 'new-purchase', purchase })
  const typed = (d: ScenarioDraft, p: PurchaseRecord): ScenarioDraft => {
    const out = buildPurchase(d, undefined, p.id, purchaseFormFrom(undefined), purchaseFormFrom(p))
    if (!out.ok) throw new Error(JSON.stringify(out.fields))
    return out.draft
  }
  const built = (d: ScenarioDraft) => JSON.stringify([buildSpineParams(d), buildDateInput(d)])
  const kinds: readonly (readonly [string, readonly PurchaseRecord[]])[] = [
    ['once', [BOAT]],
    ['every 5 years', [{ ...BOAT, everyYears: 5 }]],
    ['every 5 years with a last year', [{ ...BOAT, everyYears: 5, throughYear: 2041 }]],
    ['its own yearly change', [{ ...BOAT, everyYears: 5, growthRate: 0.04 }]],
    ['the same dollars each time', [{ ...BOAT, everyYears: 1, throughYear: 2034, growthRate: 0 }]],
    ['two in the same year', [BOAT, { id: 'purchase-trip', name: 'Trip', year: 2030, amount: 9_000 }]],
    ['in the plan’s first year', [{ ...BOAT, year: YEAR }]],
  ]
  const plans: readonly (readonly [string, ScenarioDraft])[] = [
    ['retired', DEV_SEEDS.retired],
    ['working', dip],
    ['retired, a purchase of its own', { ...DEV_SEEDS.retired, purchases: [{ id: 'own', name: 'Boat', year: 2030, amount: 40_000 }] }],
    ['retired, Guardrails', DEV_SEEDS.budgetguardrails],
    ['retired, income left over saved', { ...DEV_SEEDS.retired, retiredIncomeLeft: 'saved' }],
    ['retired, care stops the expenses', { ...DEV_SEEDS.retired, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'nursing-home', yearlyCost: 60_000, years: 2 }], careHomeChanges: { stopsLiving: true } }],
  ]
  for (const [plan, d] of plans) {
    it.each(kinds)(`${plan}: %s builds the run of the plan with it typed on Goals`, (_what, list) => {
      const copied = applied(d, list.map(add))
      const onGoals = list.reduce(typed, d)
      expect(copied.purchases).toEqual(onGoals.purchases)
      expect(built(copied)).toBe(built(onGoals))
      expect(built(copied), '[non-vacuity] the purchase reaches the run').not.toBe(built(d))
    })
  }

  it('both are charged where the plan has one by that name, and two in one year add up', () => {
    const own = plans[2]![1]
    const paid = (d: ScenarioDraft) => buildSpineParams(d)!.purchasesReal![2030 - YEAR]
    expect([paid(own), paid(applied(own, [add(BOAT)])), paid(applied(own, [add(BOAT), add({ ...BOAT, id: 'b2', amount: 5_000 })]))]).toEqual([40_000, 65_000, 70_000])
  })

  it('Apply wrote it, then the kept what-if runs again: refused by its id, even renamed on Goals since', () => {
    const plan = applied(dip, [add(BOAT)])
    expect(refusal(plan, [add(BOAT)])).toBe('purchase-already-there')
    expect(refusal({ ...plan, purchases: [{ ...BOAT, name: 'Sailboat', year: 2032 }] }, [add(BOAT)])).toBe('purchase-already-there')
  })

  it('a first year outside the plan’s is refused by name, for a repeat too; its first and last years run', () => {
    const d = DEV_SEEDS.retired
    const { first, last } = oneTimeYearRange(d)
    const out = (p: PurchaseRecord) => {
      const o = applyBundle(d, [add(p)], YEAR)
      return o.ok ? 'applied' : o.refusal
    }
    expect([out({ ...BOAT, year: first }), out({ ...BOAT, year: last! })]).toEqual(['applied', 'applied'])
    expect(out({ ...BOAT, year: first - 1 })).toEqual({ kind: 'new-purchase-before-plan', purchaseId: BOAT.id, name: 'Boat', year: first - 1, repeats: false })
    expect(out({ ...BOAT, year: first - 1, everyYears: 5 })).toEqual({ kind: 'new-purchase-before-plan', purchaseId: BOAT.id, name: 'Boat', year: first - 1, repeats: true })
    expect(out({ ...BOAT, year: last! + 1 })).toEqual({ kind: 'new-purchase-after-plan', purchaseId: BOAT.id, name: 'Boat', year: last! + 1, repeats: false })
  })
})
