import { describe, expect, it } from 'vitest'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy } from '../../../copy'
import { buildTrayAccount, buildTrayLoan } from '../TrayRecordDrawers'

/** The tray's new-account form: every blank named at once, and an account that opens at $0. */
const blank = { name: undefined, ownerIndex: 0, kind: undefined, annualContribution: undefined, employerMatchAnnual: undefined, hsaEmployerAnnual: undefined, depositPeriod: 'year', legs: { stock: '', bond: '', cash: '' } } as const
const legs = { stock: '60', bond: '40', cash: '0' }

describe('buildTrayAccount', () => {
  it('names the kind, the deposit and the mix in one Save', () => {
    expect(buildTrayAccount(DEV_SEEDS.dip, blank, 'acct-new', 2026)).toEqual({ ok: false, fields: { kind: copy.errAccountKindRequired, deposit: copy.trayAccountDepositNeeded, mix: copy.errAccountMixRequired } })
  })

  it('a filled one opens at $0 under the id it was given; a brokerage account carries a $0 cost basis, any other none', () => {
    const made = buildTrayAccount(DEV_SEEDS.dip, { ...blank, kind: 'brokerage', annualContribution: 6_000, legs }, 'acct-new', 2026)
    expect(made).toMatchObject({ ok: true, account: { id: 'acct-new', valueToday: 0, basis: 0, annualContribution: 6_000 } })
    const roth = buildTrayAccount(DEV_SEEDS.dip, { ...blank, kind: 'roth-ira', annualContribution: 1_000, legs }, 'acct-new', 2026)
    expect(roth.ok && 'basis' in roth.account).toBe(false)
  })

  it('a deposit over the limit is refused under its box', () => {
    const over = buildTrayAccount(DEV_SEEDS.dip, { ...blank, kind: 'roth-ira', annualContribution: 90_000, legs }, 'acct-new', 2026)
    expect(over.ok ? {} : over.fields).toHaveProperty('deposit')
  })
})

describe('buildTrayLoan', () => {
  const form = { name: 'Boat', owner: 'both', balance: 25_000, interestRate: 0.06, monthlyPayment: 483.32, payoffYear: undefined } as const
  const empty = { name: undefined, owner: undefined, balance: undefined, interestRate: undefined, monthlyPayment: undefined, payoffYear: undefined } as const
  const may = { year: 2026, month: 5 }

  it('starts in the month it is typed, and an edit later keeps that month until the amount changes', () => {
    const made = buildTrayLoan(DEV_SEEDS.dip, undefined, 'loan-new', empty, form, may)
    if (!made.ok) throw new Error(JSON.stringify(made.fields))
    expect(made.loan).toMatchObject({ id: 'loan-new', balanceYear: 2026, balanceMonth: 5 })
    const later = { year: 2027, month: 2 }
    expect(buildTrayLoan(DEV_SEEDS.dip, made.loan, 'loan-new', form, form, later), 'nothing changed').toEqual(made)
    const renamed = buildTrayLoan(DEV_SEEDS.dip, made.loan, 'loan-new', form, { ...form, name: 'Sailboat' }, later)
    expect(renamed).toEqual({ ok: true, loan: { ...made.loan, name: 'Sailboat' } })
    const bigger = buildTrayLoan(DEV_SEEDS.dip, made.loan, 'loan-new', form, { ...form, balance: 26_000 }, later)
    expect(bigger).toMatchObject({ ok: true, loan: { balanceYear: 2027, balanceMonth: 2 } })
  })
})
