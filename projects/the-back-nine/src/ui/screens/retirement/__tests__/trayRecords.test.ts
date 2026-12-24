import { describe, expect, it } from 'vitest'
import { oneTimeYearRange } from '@intake/intakeMap'
import type { PurchaseRecord } from '@shared/model'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { buildPurchase, purchaseFormFrom, purchaseReadBacks, purchaseTwinWords, type PurchaseForm } from '../../profile/drawers/purchaseFields'
import { buildTrayAccount, buildTrayLoan, buildTrayPurchase, trayLoanFormFrom } from '../TrayRecordDrawers'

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
  const may = { year: 2026, month: 5 }
  const empty = trayLoanFormFrom(undefined, may)
  const form = { ...empty, name: 'Boat', owner: 'both', balance: 25_000, interestRate: 0.06, monthlyPayment: 483.32 } as const
  const build = (over: Partial<typeof empty>, stored?: Parameters<typeof buildTrayLoan>[1], now = may) => buildTrayLoan(DEV_SEEDS.dip, stored, 'loan-new', stored === undefined ? empty : trayLoanFormFrom(stored, now), { ...form, ...over }, now)

  it('opens on a first payment next month, December on January; it keeps the month typed whatever else changes, even once it has passed', () => {
    expect(empty).toMatchObject({ later: true, startMonth: 6, startYear: 2026 })
    expect(trayLoanFormFrom(undefined, { year: 2026, month: 12 })).toMatchObject({ startMonth: 1, startYear: 2027 })
    const made = build({ startMonth: 9, startYear: 2030 })
    if (!made.ok) throw new Error(JSON.stringify(made.fields))
    expect(made.loan).toEqual({ id: 'loan-new', name: 'Boat', owner: 'both', balance: 25_000, balanceYear: 2030, balanceMonth: 9, interestRate: 0.06, monthlyPayment: 483.32, startsThen: true })
    const passed = { year: 2031, month: 2 }
    expect(build({ startMonth: 9, startYear: 2030, balance: 26_000 }, made.loan, passed)).toEqual({ ok: true, loan: { ...made.loan, balance: 26_000 } })
  })

  it('a start is refused when it is blank, past, or after the plan’s last year; an early year is refused before the start', () => {
    const start = (over: Partial<typeof empty>) => {
      const out = build(over)
      return out.ok ? null : out.fields
    }
    expect(start({ startYear: undefined })).toEqual({ startYear: copy.errLoanStartYear })
    expect(start({ startMonth: undefined })).toEqual({ start: copy.errLoanStartMonth })
    expect(start({ startMonth: 4 })).toEqual({ start: slots.errLoanStartPast('May 2026') })
    expect(start({ startYear: 2226 })?.startYear).toMatch(/^Your plan runs from 2026 to /)
    expect(start({ startMonth: 9, startYear: 2030, payoffYear: 2029 })).toEqual({ payoffYear: slots.errLoanPayoffBeforeStart(2030) })
    expect(start({ balance: undefined, monthlyPayment: 125.1 })).toEqual({ balance: copy.trayLoanBorrowNeeded })
    expect(start({ monthlyPayment: 125.1 })).toEqual({ monthlyPayment: copy.trayLoanTooLong })
  })

  it('a loan held from before it could start later comes back as kept until a Save changes it', () => {
    const { later: _l, startMonth: _m, startYear: _y, ...plain } = form
    const kept = { id: 'loan-new', ...plain, owner: 'both' as const, balanceYear: 2026, balanceMonth: 5, payoffYear: undefined }
    const seed = trayLoanFormFrom(kept as never, may)
    expect(buildTrayLoan(DEV_SEEDS.dip, kept as never, 'loan-new', seed, seed, may)).toEqual({ ok: true, loan: kept })
    expect(buildTrayLoan(DEV_SEEDS.dip, kept as never, 'loan-new', seed, { ...seed, name: 'Sailboat' }, may)).toMatchObject({ ok: true, loan: { name: 'Sailboat', startsThen: true } })
  })
})

describe('buildTrayPurchase', () => {
  const empty = purchaseFormFrom(undefined)
  const form: PurchaseForm = { ...empty, name: 'Boat', amount: 25_000, year: 2030 }
  const d = DEV_SEEDS.retired
  const build = (over: Partial<PurchaseForm>, stored?: PurchaseRecord) => buildTrayPurchase(d, stored, 'p-new', stored === undefined ? empty : purchaseFormFrom(stored), { ...form, ...over })
  const fields = (over: Partial<PurchaseForm>, stored?: PurchaseRecord) => {
    const out = build(over, stored)
    return out.ok ? null : out.fields
  }

  it('is the plan’s own record; each blank is named in Goals’ own words', () => {
    expect(build({ everyYears: 5, throughYear: 2045 })).toEqual({ ok: true, purchase: { id: 'p-new', name: 'Boat', year: 2030, amount: 25_000, everyYears: 5, throughYear: 2045 } })
    expect(fields({ name: undefined, amount: undefined, year: undefined })).toEqual({ name: copy.errPurchaseName, amount: copy.errPurchaseAmount, year: copy.errPurchaseYear })
  })

  it('its first year is the plan’s first or later, for a repeat too, where Goals lets a repeat begin before it', () => {
    const { first, last } = oneTimeYearRange(d)
    const range = { year: slots.errPurchaseYearRange(first, last) }
    expect(fields({ year: first })).toBeNull()
    for (const over of [{ year: first - 1 }, { year: first - 1, everyYears: 5 }, { year: last! + 1 }]) expect(fields(over)).toEqual(range)
    expect(buildPurchase(d, undefined, 'p', empty, { ...form, year: first - 1, everyYears: 5 }).ok, '[control] Goals').toBe(true)
    // One the plan has moved past is judged again on Save, untouched or not: it can't run.
    const passed: PurchaseRecord = { id: 'p-new', name: 'Boat', year: first - 1, amount: 25_000 }
    expect(buildTrayPurchase(d, passed, 'p-new', purchaseFormFrom(passed), purchaseFormFrom(passed))).toEqual({ ok: false, fields: range })
    expect(purchaseReadBacks(d, { ...passed, everyYears: 5 }, { fromPlanStart: true })).toEqual([slots.errPurchaseYearRange(first, last)])
  })

  it('names the plan’s own purchase by the name typed, capitals and end spaces aside; never itself once Apply has written it', () => {
    const plan = { ...d, purchases: [{ id: 'own', name: 'Boat', year: 2030, amount: 25_000 }] }
    const words = slots.trayPurchaseTwin('Boat', '$25,000 once, in 2030')
    expect(purchaseTwinWords(plan, { id: 'p-new', name: ' boat ' })).toBe(words)
    const rising = { ...d, purchases: [{ ...plan.purchases[0]!, growthRate: 0.04 }] }
    expect(purchaseTwinWords(rising, { id: 'p-new', name: 'Boat' }), 'no yearly change in it').toBe(words)
    for (const p of [{ id: 'p-new', name: undefined }, { id: 'p-new', name: ' ' }, { id: 'p-new', name: 'Boats' }, { id: 'own', name: 'Boat' }]) expect(purchaseTwinWords(plan, p)).toBeNull()
    expect(buildTrayPurchase(plan, undefined, 'p-new', empty, form).ok, 'never refused on a name').toBe(true)
  })
})
