// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import type { BudgetLineItem, PastSpending } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { unsavedBuffersHeld } from '@intake/unsavedBuffer'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { DrawerFor } from '../drawerHost'
import { profileStore } from './profileStore'

const line = (id: string, label: string, annualAmountReal = 1_200): BudgetLineItem => ({ id, category: 'other', label, annualAmountReal, amountPeriod: 'month', tier: 'essentials', startYear: 0 })
const COUPLE: ScenarioDraft = { ...DEV_SEEDS.budget, budget: [line('a', 'Groceries', 9_600), line('b', 'Water')] }
const OCTOBER: PastSpending = { categories: [{ n: 1, name: 'Groceries', lineId: 'a' }, { n: 2, name: 'Lawn care' }], months: [{ month: '2026-10', finished: true, spent: [[1, 812], [2, 90]] }] }

const openMonth = (seed: ScenarioDraft, month = '2026-11', readOnly = false) => {
  const { model, recompute } = profileStore(seed)
  render(<DrawerFor target={{ kind: 'past-month', month }} model={model} open readOnly={readOnly} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  const dialog = screen.getByRole('dialog')
  const box = (name: string) => within(dialog).getByRole('textbox', { name })
  const enter = (name: string, text: string) => {
    fireEvent.focus(box(name))
    fireEvent.change(box(name), { target: { value: text } })
    fireEvent.blur(box(name))
  }
  return { model, recompute, dialog, box, enter, tick: () => fireEvent.click(within(dialog).getByRole('checkbox')), save: () => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })) }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 24, 12))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the month drawer', () => {
  it('one box a line, blank, with last month’s figure as words only; Save asks for no run', () => {
    const { model, recompute, box, enter, save, dialog } = openMonth({ ...COUPLE, pastSpending: OCTOBER })
    expect(within(dialog).getAllByRole('textbox').map((b) => (b as HTMLInputElement).value)).toEqual(['', '', '', ''])
    expect(box('Groceries')).toHaveAccessibleDescription('$812 in October 2026')
    enter('Groceries', '861.60')
    expect(box('Groceries')).toHaveValue('862')
    expect(unsavedBuffersHeld()).toBeGreaterThan(0)
    save()
    expect(model.getSnapshot().draft.pastSpending!.months).toEqual([OCTOBER.months[0], { month: '2026-11', spent: [[1, 862]] }])
    expect(recompute).not.toHaveBeenCalled()
  })

  it('the check writes $0 in each blank box, in sight; taking it off clears those and leaves his own', () => {
    const { model, box, enter, tick, save } = openMonth({ ...COUPLE, pastSpending: OCTOBER })
    enter('Groceries', '860')
    tick()
    for (const name of ['Water', 'Lawn care', copy.profileMedicalName]) expect(box(name)).toHaveValue('0')
    tick()
    for (const name of ['Water', 'Lawn care', copy.profileMedicalName]) expect(box(name)).toHaveValue('')
    expect(box('Groceries')).toHaveValue('860')
    tick()
    enter('Groceries', '')
    expect(box('Groceries'), 'a finished month keeps no blank').toHaveValue('0')
    enter('Groceries', '860')
    save()
    expect(model.getSnapshot().draft.pastSpending!.months[1]).toEqual({ month: '2026-11', finished: true, spent: [[1, 860], [2, 0], [3, 0], [4, 0]] })
  })

  it('a finished month of $0 is refused, and a figure takes the refusal away', () => {
    const { model, dialog, enter, tick, save } = openMonth(COUPLE)
    tick()
    save()
    expect(within(dialog).getByText(copy.errPastSpendAllZero)).toBeInTheDocument()
    expect(model.getSnapshot().draft).not.toHaveProperty('pastSpending')
    enter('Water', '40')
    expect(within(dialog).queryByText(copy.errPastSpendAllZero)).toBeNull()
  })

  it('the month he is in can’t be finished; an old finished month shows a later line blank, never $0', () => {
    const now = openMonth(COUPLE, '2026-12')
    expect(within(now.dialog).queryByRole('checkbox')).toBeNull()
    expect(within(now.dialog).getByText(slots.pastSpendNotOver('December 2026'))).toBeInTheDocument()
    cleanup()
    const old = openMonth({ ...COUPLE, pastSpending: OCTOBER }, '2026-10')
    expect(within(old.dialog).getByRole('checkbox')).toBeChecked()
    expect(old.box('Water')).toHaveValue('')
    old.enter('Groceries', '815')
    old.save()
    expect(old.model.getSnapshot().draft.pastSpending!.months[0]!.spent).toEqual([[1, 815], [2, 90]])
  })

  it('a line of his own: named, refused twice, hidden with its past, brought back by its name', () => {
    const { model, dialog, enter, save } = openMonth({ ...COUPLE, pastSpending: OCTOBER })
    fireEvent.click(within(dialog).getByRole('button', { name: `${copy.pastSpendHide}: Lawn care` }))
    fireEvent.click(within(dialog).getByRole('button', { name: copy.budgetAddLine }))
    expect(within(dialog).getByRole('textbox', { name: copy.pastSpendNameLabel })).toHaveFocus()
    enter(copy.pastSpendNameLabel, 'groceries')
    enter(copy.pastSpendAmountLabel, '30')
    save()
    expect(within(dialog).getByText(slots.errPastSpendTwice('groceries'))).toBeInTheDocument()
    enter(copy.pastSpendNameLabel, 'Dog')
    save()
    const saved = model.getSnapshot().draft
    expect(saved.pastSpending!.categories.slice(1)).toEqual([{ n: 2, name: 'Lawn care', hidden: true }, { n: 3, name: 'Dog' }])
    cleanup()
    const next = openMonth(saved, '2026-12')
    expect(within(next.dialog).queryByRole('textbox', { name: 'Lawn care' })).toBeNull()
    fireEvent.click(within(next.dialog).getByRole('button', { name: copy.budgetAddLine }))
    next.enter(copy.pastSpendNameLabel, 'lawn care')
    next.enter(copy.pastSpendAmountLabel, '45')
    next.save()
    expect(next.model.getSnapshot().draft.pastSpending!.categories[1]).toEqual({ n: 2, name: 'Lawn care' })
    expect(next.model.getSnapshot().draft.pastSpending!.months.at(-1)).toEqual({ month: '2026-12', spent: [[2, 45]] })
  })

  it('a line with no figure anywhere has Delete; two lines of one name show their amounts', () => {
    const { model, dialog, save } = openMonth({ ...COUPLE, budget: [line('a', 'Other', 2_400), line('b', 'Other')], pastSpending: { categories: [{ n: 1, name: 'Lwan care' }], months: [] } })
    expect(within(dialog).getByRole('textbox', { name: 'Other, $200 a month' })).toBeInTheDocument()
    expect(within(dialog).getByRole('textbox', { name: 'Other, $100 a month' })).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: `${copy.pastSpendDelete}: Lwan care` }))
    save()
    expect(model.getSnapshot().draft).not.toHaveProperty('pastSpending')
  })

  it('a figure the saved plan could not hold is refused under its box', () => {
    const { model, dialog, enter, save } = openMonth(COUPLE)
    enter('Water', '1000000001')
    save()
    expect(within(dialog).getByText(slots.errPastSpendTooLarge('$1,000,000,000'))).toBeInTheDocument()
    expect(model.getSnapshot().draft).not.toHaveProperty('pastSpending')
  })

  it('while anyone works, pay’s taxes and deposits are left out too', () => {
    expect(openMonth(COUPLE).dialog).not.toHaveTextContent(copy.pastSpendLeavePayTaxes)
    cleanup()
    expect(openMonth({ ...COUPLE, people: [{ ...COUPLE.people[0], workStatus: 'working' }, COUPLE.people[1]!] }).dialog).toHaveTextContent(copy.pastSpendLeavePayTaxes)
  })

  it('a View only tab: the figures, locked, with no Save, no Add and no Hide', () => {
    const { dialog, box } = openMonth({ ...COUPLE, pastSpending: OCTOBER }, '2026-10', true)
    expect(box('Groceries')).toHaveValue('812')
    expect(box('Groceries')).toHaveAttribute('readonly')
    expect(within(dialog).getByRole('checkbox')).toHaveAttribute('aria-disabled', 'true')
    for (const name of [copy.profileDrawerSave, copy.budgetAddLine, `${copy.pastSpendHide}: Lawn care`]) expect(within(dialog).queryByRole('button', { name })).toBeNull()
  })
})
