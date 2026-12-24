// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { incomeView, type DrawerTarget } from '../../profileView'
import { buildPerson, personFormFrom } from '../familyFields'

/**
 * Each month or each year on Income's figures (his sit-down's note 37): pay, outside interest, a smaller job's pay, and a
 * pension, rent or annuity. The saved figure is always the year's; the choice is how its box shows it. And a pension's own
 * name, so two of them read apart.
 */
afterEach(cleanup)

const dip = DEV_SEEDS.dip // Alex and Sam both work

function open(draft: ScenarioDraft, target: DrawerTarget) {
  const store = profileStore(draft)
  render(<DrawerFor target={target} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return { ...store, dialog: screen.getByRole('dialog') }
}
function type(field: HTMLElement, text: string) {
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
}
const pick = (dialog: HTMLElement, label: string) => fireEvent.click(within(dialog).getByRole('radio', { name: label }))
const save = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))

describe('pay', () => {
  it('starts by the year; by the month, 9,000 is $108,000 a year, says so, and saves the year’s figure', () => {
    const { model, dialog } = open(dip, { kind: 'salary', index: 0 })
    expect(within(dialog).getByRole('radio', { name: copy.periodYear })).toBeChecked()
    expect(within(dialog).queryByText(copy.accountDepositPaychecks), 'the two-week line only by the month').toBeNull()
    pick(dialog, copy.periodMonth)
    type(within(dialog).getByLabelText(copy.salaryLabelMonth), '9,000')
    expect(within(dialog).getByText(slots.budgetAmountIsYearly('108,000'))).toBeInTheDocument()
    expect(within(dialog).getByText(copy.accountDepositPaychecks)).toBeInTheDocument()
    save(dialog)
    expect(model.getSnapshot().draft.people[0]).toMatchObject({ earnedIncomeReal: 108_000, payPeriod: 'month' })
    cleanup()
    const again = open(model.getSnapshot().draft, { kind: 'salary', index: 0 })
    expect(within(again.dialog).getByLabelText(copy.salaryLabelMonth)).toHaveValue('9,000')
    // Back to the year: the digits stay and what they mean moves, and the key goes with the choice.
    pick(again.dialog, copy.periodYear)
    expect(within(again.dialog).getByLabelText(copy.salaryLabel)).toHaveValue('9,000')
    save(again.dialog)
    expect(again.model.getSnapshot().draft.people[0].earnedIncomeReal).toBe(9_000)
    expect(again.model.getSnapshot().draft.people[0]).not.toHaveProperty('payPeriod')
  })
})

describe('a move in work status', () => {
  it('takes how the pay and the interest were shown with the figures it clears', () => {
    const shown: ScenarioDraft = { ...dip, people: [{ ...dip.people[0], payPeriod: 'month', workInvestPeriod: 'month' }, dip.people[1]!] }
    const seed = personFormFrom(shown, 0)
    const retired = buildPerson(shown, 0, seed, { ...seed, workStatus: 'retired', retirementAge: 60 })
    expect(retired.ok).toBe(true)
    if (!retired.ok) return
    for (const key of ['payPeriod', 'workInvestPeriod']) expect(retired.draft.people[0]).not.toHaveProperty(key)
  })
})

describe('the home state', () => {
  it('Pennsylvania, while someone works, says its tax on pay is the one B9 doesn’t count; North Carolina and a retired couple don’t', () => {
    const note = (draft: ScenarioDraft) => {
      cleanup()
      return open(draft, { kind: 'state' }).dialog.querySelector('[data-state-pay-tax]')
    }
    expect(note({ ...dip, retirementState: 'PA' })).toHaveTextContent(copy.statePayTaxException)
    expect(note({ ...dip, retirementState: 'NC' })).toBeNull()
    expect(note({ ...dip, retirementState: 'elsewhere' })).toBeNull()
    expect(note({ ...DEV_SEEDS.retired, retirementState: 'PA' })).toBeNull()
  })
})

describe('outside interest', () => {
  it('Yes with a blank box by the month asks for the amount, never "how much a year"', () => {
    const { model, dialog } = open({ ...dip, health: { ...dip.health, workingYearInvestmentByPerson: [undefined, 0] } }, { kind: 'work-invest', index: 0 })
    pick(dialog, copy.profileYes)
    pick(dialog, copy.periodMonth)
    save(dialog)
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter the amount, or choose No.')
    expect(model.getSnapshot().draft.health.workingYearInvestmentByPerson?.[0]).toBeUndefined()
  })

  it('by the month saves the year’s figure; a later No drops how it was shown', () => {
    const { model, dialog } = open(dip, { kind: 'work-invest', index: 1 })
    pick(dialog, copy.profileYes)
    pick(dialog, copy.periodMonth)
    type(within(dialog).getByLabelText(copy.workInvestmentAmountLabelMonth), '50')
    save(dialog)
    const draft = model.getSnapshot().draft
    expect(draft.health.workingYearInvestmentByPerson?.[1]).toBe(600)
    expect(draft.people[1]!.workInvestPeriod).toBe('month')
    cleanup()
    const again = open(draft, { kind: 'work-invest', index: 1 })
    pick(again.dialog, copy.profileNo)
    save(again.dialog)
    expect(again.model.getSnapshot().draft.health.workingYearInvestmentByPerson?.[1]).toBe(0)
    expect(again.model.getSnapshot().draft.people[1]!).not.toHaveProperty('workInvestPeriod')
  })
})

describe('a pension', () => {
  it('starts by the month, saves the year’s figure and its name, and its card and drawer go by that name', () => {
    const { model, dialog } = open(dip, { kind: 'new-income', type: 'pension' })
    expect(within(dialog).getByRole('radio', { name: copy.periodMonth })).toBeChecked()
    type(within(dialog).getByLabelText(copy.accountNameLabel), '  State pension ')
    type(within(dialog).getByLabelText(copy.incomeAmountLabelMonth), '2,000')
    expect(within(dialog).getByText(slots.budgetAmountIsYearly('24,000'))).toBeInTheDocument()
    save(dialog)
    // The other answers are still owed: every one is named, and nothing is saved.
    expect(within(dialog).getAllByRole('alert')).toHaveLength(3)
    expect(model.getSnapshot().draft).toBe(dip)
    cleanup()
    const pension = { ownerIndex: 0, type: 'pension', annualRealToday: 24_000, amountPeriod: 'month', name: 'State pension', startAge: 65, colaMode: 'real-flat', survivorPct: 0.5 } as const
    const plan: ScenarioDraft = { ...dip, incomeStreams: [pension, { ...pension, name: 'Union pension' }] }
    const cards = incomeView(plan, false).cards.filter((c) => c.id.startsWith('income-'))
    expect(cards.map((c) => c.name)).toEqual(['State pension', 'Union pension'])
    const again = open(plan, { kind: 'income', index: 1 })
    expect(again.dialog).toHaveAccessibleName('Union pension')
    expect(within(again.dialog).getByLabelText(copy.incomeAmountLabelMonth)).toHaveValue('2,000')
    // Cleared, the name goes and the card falls back to its owner and kind.
    type(within(again.dialog).getByLabelText(copy.accountNameLabel), ' ')
    save(again.dialog)
    const cleared = again.model.getSnapshot().draft
    expect(cleared.incomeStreams[1]).not.toHaveProperty('name')
    expect(incomeView(cleared, false).cards.find((c) => c.id === 'income-1')!.name).toBe('Alex’s pension')
  })
})
