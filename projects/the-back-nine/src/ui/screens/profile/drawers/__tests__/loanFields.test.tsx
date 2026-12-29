// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { formatMoney } from '@intake/moneyFormat'
import { spendLeaveOutFor } from '@intake/budgetForm'
import { leaveOutItems } from '@intake/workingCostFace'
import { workingYearCostFigure } from '@intake/workingYearQuote'
import type { LoanRecord } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { checkStep, setupPage } from '../../../setup/stepperView'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { NetWorth } from '../../NetWorth'
import { netWorthView, type DrawerTarget } from '../../profileView'
import { monthLeaveOut } from '../pastMonthFields'
import { buildLoan, loanFormFrom, loanPayoffFloor, loanReadBacks, loanReadMonth, loanSaveHolds, loanStatementCheck } from '../loanFields'

/**
 * Gap 4's U7 (the plan's U7 test scenarios), on the real store and the real drawer: a loan added, renamed, re-read,
 * refused and deleted; the payoff read-back and an early payoff's lump; where the payment must be left out; Net Worth's
 * Loans rows and which kind shows; the stepper's Net Worth step. Every expected month and dollar comes from the closed
 * form of an amortized loan (B(1 + i)^n − P((1 + i)^n − 1)/i), never from the walk under test (DND 012). The wall date
 * is pinned (insight 166): the drawer stamps the read month from it.
 */
const Y = SEED_BUILD_YEAR
const RETIRED = DEV_SEEDS.retired
const MORTGAGE = DEV_SEEDS.mortgage
const WORKING = DEV_SEEDS.date

/** AE3: $300,000 at 6% a year, $1,798.65 a month, read in January of the build year. */
const AE3 = { balance: 300_000, rate: 0.06, payment: 1_798.65 }
/** What is owed after `n` monthly payments, by the closed form. */
const owedAfter = (balance: number, yearly: number, payment: number, n: number): number => {
  const i = yearly / 12
  return balance * (1 + i) ** n - payment * (((1 + i) ** n - 1) / i)
}
/** The month the closed form's balance first falls under 1% of the payment (that payment carries the rest, KTD7). */
function closedPayoff(balance: number, yearly: number, payment: number, year: number, month: number): string {
  let n = 1
  while (owedAfter(balance, yearly, payment, n) >= 0.01 * payment) n += 1
  const at = new Date(year, month - 1 + n - 1, 1)
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(at)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(Y, 0, 15, 12))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('an early payoff the plan has moved past: the drawer says B9 counts the loan as paid, never that it takes the lump', () => {
  const loan: LoanRecord = { ...MORTGAGE.loans![0]!, payoffYear: Y }
  const said = (first: number) => loanReadBacks({ ...MORTGAGE, startCalendarYear: first, loans: [loan] }, loan, loan, { year: first, month: 1 })
  expect(said(Y).at(-1)).toBe(`In ${Y}, you pay the last $300,000 at once. B9 takes it from that year’s income first, then your savings.`)
  expect(said(Y + 1).at(-1)).toBe(`B9 counts this loan as paid off in ${Y}. If you still owe it, enter a new early payoff year or leave that box blank.`)
})

function open(model: MemoryModel, target: DrawerTarget) {
  render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return screen.getByRole('dialog')
}
function type(box: HTMLElement, text: string) {
  act(() => box.focus())
  fireEvent.change(box, { target: { value: text } })
  act(() => box.blur())
}
const box = (dialog: HTMLElement, label: string) => within(dialog).getByRole('textbox', { name: label })
const pick = (dialog: HTMLElement, label: string) => act(() => fireEvent.click(within(dialog).getByRole('radio', { name: label })))
/** A real press: the pointer goes down (the drawer records the statement check then on screen), then the click. */
function save(dialog: HTMLElement) {
  const button = within(dialog).getByRole('button', { name: copy.profileDrawerSave })
  act(() => {
    fireEvent.pointerDown(button)
    fireEvent.click(button)
  })
}
/** A figure typed and left in its box (never blurred): Save's own commit is what reads it. */
function typeNoBlur(box: HTMLElement, text: string) {
  act(() => box.focus())
  fireEvent.change(box, { target: { value: text } })
}
const loansOf = (model: MemoryModel): readonly LoanRecord[] | undefined => model.getSnapshot().draft.loans

function typeAe3(dialog: HTMLElement) {
  type(box(dialog, copy.loanNameLabel), 'Mortgage')
  pick(dialog, copy.blueprintBothOfYou)
  type(box(dialog, copy.loanBalanceLabel), '300,000')
  type(box(dialog, copy.loanRateLabel), '6')
  type(box(dialog, copy.loanPaymentLabel), '1,798.65')
}

describe('the loan drawer: add, edit, delete (R5, KTD7)', () => {
  it('adds a complete loan from Add account: one record read this month, the plan reruns, and a typed "6" is 6% a year', () => {
    const { model, recompute } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    expect(within(dialog).getByRole('heading', { name: copy.loanNewTitle })).toBeInTheDocument()
    typeAe3(dialog)
    // The read-back's month is the closed form's at 0.5% a month: the typed "6" reached the walk as 0.06 ÷ 12.
    const payoff = closedPayoff(AE3.balance, AE3.rate, AE3.payment, Y, 1)
    expect(payoff).toBe(`December ${Y + 29}`)
    expect(within(dialog).getByText(slots.loanPayoffReadBack('1,798.65', payoff))).toBeInTheDocument()
    save(dialog)
    const loans = loansOf(model)!
    expect(loans).toHaveLength(1)
    expect(loans[0]).toMatchObject({ name: 'Mortgage', owner: 'both', balance: 300_000, balanceYear: Y, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_798.65 })
    expect('payoffYear' in loans[0]!, 'paid on schedule: no early payoff key').toBe(false)
    expect(loans[0]!.id).toMatch(/^[0-9a-f]{24}$/)
    expect(recompute).toHaveBeenCalledTimes(1)
  })

  it('“Not yet” asks the amount borrowed and the first payment, checks no statement, and saves in one press; the saved loan keeps its answer', async () => {
    const { model } = profileStore(RETIRED)
    let dialog = open(model, { kind: 'new-loan' })
    expect(within(dialog).getByRole('radio', { name: copy.loanHaveNow })).toBeChecked()
    pick(dialog, copy.loanHaveLater)
    expect(within(dialog).queryByRole('textbox', { name: copy.loanBalanceLabel })).toBeNull()
    type(box(dialog, copy.loanNameLabel), 'Next car')
    pick(dialog, copy.blueprintBothOfYou)
    type(box(dialog, copy.trayLoanBorrow), '25,000')
    type(box(dialog, copy.loanRateLabel), '6')
    typeNoBlur(box(dialog, copy.loanPaymentLabel), '483.32')
    save(dialog)
    expect(within(dialog).getByText(copy.errLoanStartMonth)).toBeInTheDocument()
    expect(box(dialog, copy.loanStartYear)).toHaveAccessibleDescription(copy.errLoanStartYear)
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.loanStartMonth }))
    await user.click(await screen.findByRole('option', { name: 'September' }))
    type(box(dialog, copy.loanStartYear), String(Y + 4))
    // 60 payments from September: the last falls in August, five years on.
    expect(within(dialog).getByText(slots.trayLoanEnds('483.32', `September ${Y + 4}`, `August ${Y + 9}`))).toBeInTheDocument()
    expect(within(dialog).queryByText(/statement/)).toBeNull()
    save(dialog)
    expect(loansOf(model)).toMatchObject([{ balance: 25_000, balanceYear: Y + 4, balanceMonth: 9, startsThen: true }])
    cleanup()
    dialog = open(model, { kind: 'loan', id: loansOf(model)![0]!.id })
    expect(within(dialog).queryByRole('radio', { name: copy.loanHaveNow })).toBeNull()
    expect(box(dialog, copy.loanStartYear)).toHaveValue(String(Y + 4))
  })

  it('a loan that started before the plan’s first year takes a new name, never a new payment or rate: part of it would go at no cost', () => {
    const stored: LoanRecord = { ...MORTGAGE.loans![0]!, id: 'loan-boat', name: 'Boat', balance: 25_000, balanceYear: Y, balanceMonth: 9, monthlyPayment: 483.32, startsThen: true }
    const d = { ...RETIRED, startCalendarYear: Y + 1, loans: [stored] }
    const seed = loanFormFrom(stored)
    const built = (over: Partial<typeof seed>) => buildLoan(d, stored, stored.id, seed, { ...seed, ...over }, { year: Y + 1, month: 1 })
    expect(built({ name: 'Sailboat' }).ok).toBe(true)
    for (const over of [{ monthlyPayment: 2_000 }, { interestRate: 0.05 }]) expect(built(over)).toEqual({ ok: false, fields: { monthlyPayment: slots.trayLoanOldStart(Y + 1) } })
  })

  it('a balance read before the plan’s first year takes a new name, never a new payment or rate, until what is owed today is typed', () => {
    const stored: LoanRecord = { ...MORTGAGE.loans![0]!, balanceYear: Y, balanceMonth: 3 }
    const d = { ...RETIRED, startCalendarYear: Y + 1, loans: [stored] }
    const seed = loanFormFrom(stored)
    const built = (over: Partial<typeof seed>) => buildLoan(d, stored, stored.id, seed, { ...seed, ...over }, { year: Y + 1, month: 1 })
    expect(built({ name: 'Home loan' }).ok).toBe(true)
    for (const over of [{ monthlyPayment: 5_000 }, { interestRate: 0.05 }]) {
      expect(built(over)).toEqual({ ok: false, fields: { balance: slots.errLoanOldBalance(Y + 1) } })
      const today = built({ ...over, balance: 296_945 })
      expect(today.ok && today.draft.loans![0]).toMatchObject({ ...over, balance: 296_945, balanceYear: Y + 1, balanceMonth: 1 })
    }
  })

  it('the same balance typed again on an old one is what is owed today: the new payment then saves', () => {
    vi.setSystemTime(new Date(Y + 1, 0, 10, 12))
    const { model } = profileStore({ ...MORTGAGE, startCalendarYear: Y + 1 })
    const dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    type(box(dialog, copy.loanPaymentLabel), '1,900')
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanOldBalance(Y + 1))).toBeInTheDocument()
    const b = box(dialog, copy.loanBalanceLabel)
    act(() => b.focus())
    fireEvent.change(b, { target: { value: '' } })
    fireEvent.change(b, { target: { value: '300,000' } })
    act(() => b.blur())
    save(dialog)
    // The payoff check asks for a second press.
    if (loansOf(model)![0]!.balanceYear === Y) save(dialog)
    expect(loansOf(model)![0]).toMatchObject({ balance: 300_000, balanceYear: Y + 1, balanceMonth: 1, monthlyPayment: 1_900 })
  })

  it('a loan that ended before the plan’s first year is in neither card’s list of what B9 adds; a past month’s list keeps it', () => {
    const named = (startCalendarYear: number) => {
      const d = { ...MORTGAGE, startCalendarYear, loans: [{ ...MORTGAGE.loans![0]!, name: 'Old car', payoffYear: Y }] }
      return [spendLeaveOutFor(d, 'one').items, leaveOutItems(d, false), monthLeaveOut(d).items].map((items) => items.join(' ').includes('Old car'))
    }
    expect(named(Y)).toEqual([true, true, true])
    expect(named(Y + 1)).toEqual([false, false, true])
  })

  it('Net Worth owes nothing on a loan that ended before the plan’s first year', () => {
    const at = (startCalendarYear: number) => netWorthView({ ...MORTGAGE, startCalendarYear, loans: [{ ...MORTGAGE.loans![0]!, payoffYear: Y }] }, undefined, false, { year: Y + 1, month: 1 }).loans
    expect([at(Y).total, at(Y).rows[0]!.balance]).toEqual(['($300,000)', '($300,000)'])
    expect([at(Y + 1).total, at(Y + 1).rows[0]!.balance, at(Y + 1).rows[0]!.detail]).toEqual(['($0)', 'Paid off', slots.loanRowPaidOffEarly(Y)])
  })

  it('Net Worth leaves a loan out until it is borrowed, a month before its first payment', () => {
    const later: LoanRecord = { ...MORTGAGE.loans![0]!, id: 'loan-later', name: 'Next car', balance: 25_000, balanceYear: Y + 4, balanceMonth: 1, monthlyPayment: 483.32, startsThen: true }
    const d = { ...MORTGAGE, loans: [...MORTGAGE.loans!, later] }
    const at = (year: number, month: number) => netWorthView(d, undefined, false, { year, month }).loans
    expect([at(Y + 3, 11).total, at(Y + 3, 11).rows[1]!.balance]).toEqual(['($300,000)', copy.loanNotBorrowed])
    expect(at(Y + 3, 11).rows[1]!.detail).toBe(slots.loanRowToBorrow('$25,000', slots.loanRowLastPayment(Y + 8)))
    expect([at(Y + 3, 12).total, at(Y + 3, 12).rows[1]!.balance]).toEqual(['($325,000)', '($25,000)'])
  })

  it('a rename in a later year keeps the read month; a new balance typed then re-stamps it and moves the read-back', () => {
    vi.setSystemTime(new Date(Y + 2, 4, 10, 12))
    const { model } = profileStore(MORTGAGE)
    let dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    expect(box(dialog, copy.loanBalanceLabel)).toHaveAccessibleDescription(slots.loanBalanceReadIn(`January ${Y}`))
    type(box(dialog, copy.loanNameLabel), 'Home loan')
    save(dialog)
    expect(loansOf(model)![0]).toMatchObject({ name: 'Home loan', balance: 300_000, balanceYear: Y, balanceMonth: 1 })
    cleanup()

    dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    type(box(dialog, copy.loanBalanceLabel), '280,000')
    expect(box(dialog, copy.loanBalanceLabel)).toHaveAccessibleDescription(copy.loanBalanceHelp)
    const moved = closedPayoff(280_000, AE3.rate, AE3.payment, Y + 2, 5)
    expect(within(dialog).getByText(slots.loanPayoffReadBack('1,798.65', moved))).toBeInTheDocument()
    save(dialog)
    expect(loansOf(model)![0]).toMatchObject({ balance: 280_000, balanceYear: Y + 2, balanceMonth: 5 })
  })

  it('in a later year a typed early payoff year is floored at this year, never the read year; a kept stored year still saves on a rename (b9-56)', () => {
    vi.setSystemTime(new Date(Y + 2, 4, 10, 12))
    // (i) `mortgage` is read in January of Y; the clock is in Y + 2. A typed Y + 1 is past: refused, naming Y + 2, with no lump.
    const { model } = profileStore(MORTGAGE)
    let dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    type(box(dialog, copy.loanPayoffLabel), String(Y + 1))
    expect(within(dialog).queryByText(/still owed is paid at once/), 'no lump for a year Save refuses').toBeNull()
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanPayoffPast(Y + 2))).toBeInTheDocument()
    expect(loansOf(model)![0]!.payoffYear).toBeUndefined()
    cleanup()
    // (ii) A loan saved last year with an early payoff in Y + 1: a rename now keeps it (never re-floored at today).
    const kept: ScenarioDraft = { ...MORTGAGE, loans: [{ ...MORTGAGE.loans![0]!, payoffYear: Y + 1 }] }
    const second = profileStore(kept)
    dialog = open(second.model, { kind: 'loan', id: 'loan-mortgage' })
    type(box(dialog, copy.loanNameLabel), 'Home loan')
    save(dialog)
    expect(loansOf(second.model)![0]).toMatchObject({ name: 'Home loan', payoffYear: Y + 1, balanceYear: Y })
    // The one floor both readers use.
    expect(loanPayoffFloor(Y + 1, kept.loans![0], Y, { year: Y + 2, month: 5 }, kept)).toBe(Y)
    expect(loanPayoffFloor(Y + 3, kept.loans![0], Y, { year: Y + 2, month: 5 }, kept)).toBe(Y + 2)
    expect(loanPayoffFloor(Y + 1, undefined, Y, { year: Y + 2, month: 5 }, kept)).toBe(Y + 2)
  })

  it('on a plan opened a year late, the year of a home sale still open in it is taken: the sale’s drawer asks for that year', () => {
    vi.setSystemTime(new Date(Y + 1, 0, 2, 12))
    const sale = { id: 'oti-sale', kind: 'homeSale', name: 'Selling the house', amountReal: 400_000, year: Y, soldForReal: 600_000, paidDollars: 300_000, mainHome: true } as const
    const tryYear = (over: Partial<ScenarioDraft>, closed = false) => {
      cleanup()
      const { model } = profileStore({ ...MORTGAGE, oneTimeInflows: [closed ? { ...sale, closed: true } : sale], ...over })
      const dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
      type(box(dialog, copy.loanPayoffLabel), String(Y))
      const words = dialog.textContent
      save(dialog)
      return { payoff: loansOf(model)![0]!.payoffYear, words }
    }
    const taken = tryYear({})
    expect(taken.payoff).toBe(Y)
    expect(taken.words).toContain('The money from “Selling the house” pays it.')
    expect(tryYear({}, true).payoff, 'a closed sale pays nothing off').toBeUndefined()
    expect(tryYear({ startCalendarYear: Y + 1 }).payoff, 'a sale the plan has moved past').toBeUndefined()
    expect(tryYear({ oneTimeInflows: [{ ...sale, year: Y + 3 }] }).payoff, 'another year’s sale').toBeUndefined()
  })

  it('a payment above the first month’s interest that is not paid off within 100 years is refused in its own words (b9-56)', () => {
    const { model, recompute } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    typeAe3(dialog)
    // $1,502 a month on $300,000 at 6%: the first month's interest is $1,500, so the interest words would be false.
    type(box(dialog, copy.loanPaymentLabel), '1,502')
    expect(within(dialog).queryByText(/paid off in/), 'no payoff to read back').toBeNull()
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanOutlivesWalk(100))).toBeInTheDocument()
    expect(slots.errLoanOutlivesWalk(100)).toBe('This payment doesn’t pay off the loan within 100 years. Check it against your statement.')
    expect(within(dialog).queryByText(/first month’s interest/)).toBeNull()
    expect(loansOf(model)).toBeUndefined()
    expect(recompute).not.toHaveBeenCalled()
  })

  it('an early payoff year inside the century saves a payment the walk alone never pays off, and reads back its lump (round 2)', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    typeAe3(dialog)
    type(box(dialog, copy.loanPaymentLabel), '1,502')
    type(box(dialog, copy.loanPayoffLabel), String(Y + 10))
    // 120 payments of $1,502 leave $299,672 at the start of Y + 10, by the closed form.
    const lump = formatMoney(Math.round(owedAfter(AE3.balance, AE3.rate, 1_502, 120)))
    expect(lump).toBe('299,672')
    expect(within(dialog).getByText(slots.loanLumpReadBack(Y + 10, lump))).toBeInTheDocument()
    expect(within(dialog).queryByText(/paid off in/), 'no payoff month to read back').toBeNull()
    save(dialog)
    expect(loansOf(model)![0]).toMatchObject({ monthlyPayment: 1_502, payoffYear: Y + 10 })
  })

  it('Save pressed straight from the payment box holds once with the payoff check in view; the second Save saves (round 2)', () => {
    const { model, recompute } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    type(box(dialog, copy.loanNameLabel), 'Mortgage')
    pick(dialog, copy.blueprintBothOfYou)
    type(box(dialog, copy.loanBalanceLabel), '300,000')
    type(box(dialog, copy.loanRateLabel), '6')
    // A payment with tax and insurance in it: by the closed form it pays off in August of Y + 17, not December of Y + 29.
    typeNoBlur(box(dialog, copy.loanPaymentLabel), '2,298.65')
    const payoff = closedPayoff(AE3.balance, AE3.rate, 2_298.65, Y, 1)
    expect(payoff).toBe(`August ${Y + 17}`)
    const readBack = slots.loanPayoffReadBack('2,298.65', payoff)
    save(dialog)
    expect(loansOf(model), 'held: nothing saved').toBeUndefined()
    expect(recompute).not.toHaveBeenCalled()
    const note = dialog.querySelector('[data-profile-drawer-note]') as HTMLElement
    expect(note, 'the prompt and the check in the notice slot').not.toBeNull()
    expect([...note.querySelectorAll('p')].map((p) => p.textContent)).toEqual([copy.loanSaveCheckPrompt, readBack])
    expect(copy.loanSaveCheckPrompt).toBe('Check the payoff month below against your statement. Then press Save again.')
    save(dialog)
    expect(loansOf(model)![0]).toMatchObject({ monthlyPayment: 2_298.65 })
  })

  it('which Saves hold: a new loan straight from its box; never after the hold, with its check already shown, or on a rename', () => {
    const loan: LoanRecord = { ...MORTGAGE.loans![0]!, monthlyPayment: 2_298.65 }
    const check = loanStatementCheck(loan)!
    expect(loanSaveHolds(undefined, loan, null), 'new, pressed straight from the payment box').toBe(true)
    expect(loanSaveHolds(undefined, loan, slots.loanPayoffReadBack('2,298.65', 'December 2055')), 'another check on screen').toBe(true)
    expect(loanSaveHolds(undefined, loan, check), 'the same figures after the hold, or its check already shown').toBe(false)
    const stored = MORTGAGE.loans![0]!
    expect(loanSaveHolds(stored, { ...stored, name: 'Home loan' }, null), 'a rename only').toBe(false)
    expect(loanSaveHolds(stored, { ...stored, payoffYear: Y + 10 }, null), 'an early payoff year only').toBe(false)
    expect(loanSaveHolds(stored, loan, loanStatementCheck(stored)), 'a payment moved, the old check on screen').toBe(true)
    expect(loanSaveHolds(undefined, { ...loan, monthlyPayment: 1_502, payoffYear: Y + 10 }, null), 'no month to check').toBe(false)
  })

  it('a rate of 6.875% shows as typed after the commit and reaches the record exactly (b9-56)', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    typeAe3(dialog)
    type(box(dialog, copy.loanRateLabel), '6.875')
    expect(box(dialog, copy.loanRateLabel)).toHaveValue('6.875')
    save(dialog)
    expect(loansOf(model)![0]!.interestRate).toBe(6.875 / 100)
    cleanup()
    // A stored 0.06875 opens as "6.875".
    const stored = profileStore({ ...MORTGAGE, loans: [{ ...MORTGAGE.loans![0]!, interestRate: 0.06875 }] })
    expect(box(open(stored.model, { kind: 'loan', id: 'loan-mortgage' }), copy.loanRateLabel)).toHaveValue('6.875')
  })

  it('a balance read before the build year is read as the build year’s January (T1)', () => {
    expect(loanReadMonth(undefined, 300_000, { year: Y - 1, month: 6 }, Y)).toEqual({ year: Y, month: 1 })
    expect(loanReadMonth(undefined, 300_000, { year: Y, month: 6 }, Y)).toEqual({ year: Y, month: 6 })
  })

  it('a payment at or below the first month’s interest is refused in words, and Save holds', () => {
    const { model, recompute } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    typeAe3(dialog)
    type(box(dialog, copy.loanPaymentLabel), '1,500')
    expect(within(dialog).queryByText(/paid off in/), 'no payoff to read back').toBeNull()
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanNeverPaidOff('1,500'))).toBeInTheDocument()
    expect(loansOf(model)).toBeUndefined()
    expect(recompute).not.toHaveBeenCalled()
  })

  it('an early payoff year before this year, or past the natural payoff, is refused; one inside reads back its lump', () => {
    const { model } = profileStore(MORTGAGE)
    const dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    const payoffBox = box(dialog, copy.loanPayoffLabel)
    type(payoffBox, String(Y - 1))
    // Below the floor no lump reads back (the walk holds nothing before the read year: it would say "the $0 still owed").
    expect(within(dialog).queryByText(/still owed is paid at once/), 'no lump before the floor').toBeNull()
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanPayoffPast(Y))).toBeInTheDocument()
    type(payoffBox, String(Y + 30))
    save(dialog)
    expect(within(dialog).getByText(slots.errLoanPayoffAfterNatural(`December ${Y + 29}`))).toBeInTheDocument()
    expect(loansOf(model)![0]!.payoffYear).toBeUndefined()

    type(payoffBox, String(Y + 10))
    // What is owed at the start of that year: 120 payments in, by the closed form ($251,057 for AE3).
    const lump = formatMoney(Math.round(owedAfter(AE3.balance, AE3.rate, AE3.payment, 120)))
    expect(lump).toBe('251,057')
    expect(within(dialog).getByText(slots.loanLumpReadBack(Y + 10, lump))).toBeInTheDocument()
    expect(within(dialog).getByText(slots.loanPayoffReadBack('1,798.65', `December ${Y + 29}`))).toBeInTheDocument()
    save(dialog)
    expect(loansOf(model)![0]!.payoffYear).toBe(Y + 10)
  })

  it('a blank name or a missing figure is refused under its field (the codec takes a blank name; the money picture would print “”)', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    save(dialog)
    for (const words of [copy.errLoanName, copy.errLoanOwner, copy.errLoanBalance, copy.errLoanPayment, slots.errLoanRate('0', '30')]) {
      expect(within(dialog).getByText(words)).toBeInTheDocument()
    }
    type(box(dialog, copy.loanNameLabel), '   ')
    save(dialog)
    expect(within(dialog).getByText(copy.errLoanName)).toBeInTheDocument()
    expect(loansOf(model)).toBeUndefined()
  })

  it('deleting the only loan takes the loans key with it (never an empty list)', () => {
    const { model, recompute } = profileStore(MORTGAGE)
    const dialog = open(model, { kind: 'loan', id: 'loan-mortgage' })
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerDelete })))
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerDeleteConfirm })))
    expect('loans' in model.getSnapshot().draft).toBe(false)
    expect(recompute).toHaveBeenCalledTimes(1)
  })

  it('a door to a loan that is gone opens no drawer (insight 201)', () => {
    const { model } = profileStore(RETIRED)
    render(<DrawerFor target={{ kind: 'loan', id: 'loan-mortgage' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('where the payment is left out, and what nobody can know (R12, KTD10, D7)', () => {
  it('an all-retired household: the spending figure or its lines, never a working year it has no figure for', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-loan' })
    expect(within(dialog).getByText(copy.loanLeaveOutRetired)).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.loanLeaveOutWorking)).toBeNull()
    expect(within(dialog).getByText(copy.loanVariableRate)).toBeInTheDocument()
    expect(within(dialog).getByText(copy.loanFixedDollars)).toBeInTheDocument()
  })

  it('a working household names all three places, and its working-year cost beside the payment once typed; none without one', () => {
    const w = workingYearCostFigure(WORKING.workingYearCost!)
    expect(w).toBeGreaterThan(0)
    const { model } = profileStore(WORKING)
    const dialog = open(model, { kind: 'new-loan' })
    expect(within(dialog).getByText(copy.loanLeaveOutWorking)).toBeInTheDocument()
    const wLine = slots.loanLeaveOutW(formatMoney(Math.round(w)), '21,584')
    expect(within(dialog).queryByText(wLine), 'no payment typed yet').toBeNull()
    type(box(dialog, copy.loanPaymentLabel), '1,798.65')
    expect(within(dialog).getByText(wLine)).toBeInTheDocument()
    cleanup()

    const { workingYearCost: _w, ...noW } = WORKING
    const other = profileStore(noW as ScenarioDraft)
    const d2 = open(other.model, { kind: 'new-loan' })
    type(box(d2, copy.loanPaymentLabel), '1,798.65')
    expect(within(d2).getByText(copy.loanLeaveOutWorking)).toBeInTheDocument()
    expect(within(d2).queryByText(/^Expenses while you work is/)).toBeNull()
  })
})

// Gap 4's U13 (R12, KTD10): the reverse of the loan drawer's words. Where the household gives its spending or a working
// year's cost, the loans entered on Net Worth are named and left out; with none, nothing is added.
describe('where the spending is given, the loans are named and left out (U13)', () => {
  const items = (dialog: HTMLElement) => [...dialog.querySelectorAll('[data-spend-leave-out] li')].map((li) => li.textContent)
  it('the Living drawer\'s one figure: its list ends with the loans; with no loan, none is named', () => {
    expect(items(open(profileStore(MORTGAGE).model, { kind: 'living' })).at(-1)).toBe('Payments on “Mortgage”, entered on Net Worth')
    cleanup()
    expect(items(open(profileStore(RETIRED).model, { kind: 'living' })).join(' ')).not.toMatch(/entered on Net Worth/)
  })

  it('the worksheet: the same words on its list, naming every loan', () => {
    const car = { ...MORTGAGE.loans![0]!, id: 'loan-car', name: 'Car loan', balance: 30_000, monthlyPayment: 579.98 }
    const start = { ...DEV_SEEDS.budget, loans: [...MORTGAGE.loans!, car] } as ScenarioDraft
    const dialog = open(profileStore(start).model, { kind: 'living' })
    expect(items(dialog).at(-1)).toBe('Payments on “Mortgage” and “Car loan”, entered on Net Worth')
    cleanup()
    const plain = open(profileStore(DEV_SEEDS.budget).model, { kind: 'living' })
    expect(items(plain).join(' ')).not.toMatch(/entered on Net Worth/)
  })

  it('the working-years card names the loans to leave out; without one, nothing about them', () => {
    const dialog = open(profileStore(DEV_SEEDS.dateloan).model, { kind: 'working-cost' })
    expect(within(dialog).getByText('Payments on “Car loan”. B9 has them from Net Worth.')).toBeInTheDocument()
    cleanup()
    const plain = open(profileStore(DEV_SEEDS.dip).model, { kind: 'working-cost' })
    expect(within(plain).queryByText(/^Payments on/)).toBeNull()
  })
})

describe('Net Worth’s Loans (R9; U7 step 5)', () => {
  it('a loan row: whose it is and its read month, its last payment’s year, its balance in parentheses; never netted out of the band', () => {
    const v = netWorthView(MORTGAGE, undefined, false)
    expect(v.loans.rows).toEqual([
      {
        id: 'loan-loan-mortgage',
        name: 'Mortgage',
        meta: slots.loanRowMeta(copy.blueprintBothOfYou, `January ${Y}`),
        detail: slots.loanRowLastPayment(Y + 29),
        balance: '($300,000)',
        target: { kind: 'loan', id: 'loan-mortgage' },
      },
    ])
    expect(v.loans.header).toBe('Loans: ($300,000)')
    expect(v.total, 'the band is the invested accounts alone').toBe(netWorthView(RETIRED, undefined, false).total)
    const early = { ...MORTGAGE, loans: [{ ...MORTGAGE.loans![0]!, payoffYear: Y + 10 }] }
    expect(netWorthView(early, undefined, false).loans.rows[0]!.detail).toBe(slots.loanRowPaidOffEarly(Y + 10))
    expect(netWorthView(RETIRED, undefined, false).loans.empty).toBe(copy.profileNetWorthNoLoans)
  })

  it('opens on Investment, or on Loans for a household with a loan and no invested account', () => {
    expect(netWorthView(MORTGAGE, undefined, false).opensOn).toBe('investment')
    expect(netWorthView({ ...MORTGAGE, enteredAccounts: [] }, undefined, false).opensOn).toBe('loans')
    expect(netWorthView({ ...RETIRED, enteredAccounts: [] }, undefined, false).opensOn).toBe('investment')
  })

  function Page({ d }: { readonly d: ScenarioDraft }) {
    return <NetWorth headingRef={createRef()} view={netWorthView(d, undefined, false)} selected={null} onOpen={() => {}} />
  }
  const shownKind = () => document.querySelector('[data-networth-header]')!.getAttribute('data-networth-header')
  const kind = (id: string) => document.querySelector<HTMLElement>(`[data-networth-category="${id}"]`)!

  it('each kind is a button marked by aria-current; a loan just saved selects Loans in the same render; the last one gone falls back', () => {
    const { rerender } = render(<Page d={RETIRED} />)
    expect(shownKind()).toBe('investment')
    expect(kind('investment')).toHaveAttribute('aria-current', 'true')
    act(() => fireEvent.click(kind('loans')))
    expect(shownKind()).toBe('loans')
    expect(kind('loans')).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText(copy.profileNetWorthNoLoans)).toBeInTheDocument()
    act(() => fireEvent.click(kind('investment')))

    rerender(<Page d={MORTGAGE} />)
    expect(shownKind(), 'a new loan shows its row').toBe('loans')
    expect(document.querySelector('[data-profile-card="loan-loan-mortgage"]')).not.toBeNull()
    const moreAccounts = { ...MORTGAGE, enteredAccounts: [...MORTGAGE.enteredAccounts, { ...MORTGAGE.enteredAccounts[0]!, id: 'acct-new' }] }
    rerender(<Page d={moreAccounts} />)
    expect(shownKind(), 'a new account shows its row').toBe('investment')
    act(() => fireEvent.click(kind('loans')))
    rerender(<Page d={{ ...moreAccounts, loans: undefined }} />)
    expect(shownKind(), 'no loan left to show').toBe('investment')
  })

  it('the kinds list is on the phone only while a loan exists', () => {
    const { rerender } = render(<Page d={RETIRED} />)
    const list = () => screen.getByRole('list', { name: copy.profileNetWorthCategoriesLabel })
    expect(list()).toHaveClass('hidden')
    rerender(<Page d={MORTGAGE} />)
    expect(list()).not.toHaveClass('hidden')
  })

  it('a Loans pick with no loan keeps the kinds list on the phone, so Investment stays one press away (b9-56)', () => {
    render(<Page d={RETIRED} />)
    const list = () => screen.getByRole('list', { name: copy.profileNetWorthCategoriesLabel })
    act(() => fireEvent.click(kind('loans')))
    expect(shownKind()).toBe('loans')
    expect(list()).not.toHaveClass('hidden')
    act(() => fireEvent.click(kind('investment')))
    expect(list()).toHaveClass('hidden')
  })
})

describe('the stepper’s Net Worth step (U7)', () => {
  it('offers Loan in its Add menu, and Next is never blocked by a loan', () => {
    const page = setupPage(MORTGAGE, 'net-worth')
    if (page.kind !== 'net-worth') throw new Error('expected the Net Worth step')
    expect(page.view.add!.items.map((i) => i.label)).toContain(copy.loanKind)
    expect(page.view.loans.rows).toHaveLength(1)
    const { model } = profileStore(MORTGAGE)
    const { model: none } = profileStore(RETIRED)
    const period = { periodConfirmed: true, spendPeriodAnswered: true }
    expect(checkStep(model, 'net-worth', period)).toEqual(checkStep(none, 'net-worth', period))
  })
})
