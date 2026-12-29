// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EnteredAccount, PayStep } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { incomeView } from '../../profileView'
import { buildPerson, personFormFrom } from '../familyFields'
import { depositsOverPay, payStepNotes } from '../payStepFields'

/** A person's pay from a later year on (schema version 52, lane pay-steps), in the salary drawer and on its cards. */
afterEach(cleanup)

const dip = DEV_SEEDS.dip // 2026: Alex on 75,000 and Sam on 35,000, both working
const paid = (paySteps: readonly PayStep[], over: Partial<ScenarioDraft> = {}): ScenarioDraft => ({ ...dip, ...over, people: [{ ...dip.people[0], paySteps }, dip.people[1]!] })

function open(draft: ScenarioDraft, readOnly = false) {
  const store = profileStore(draft)
  const view = render(<DrawerFor target={{ kind: 'salary', index: 0 }} model={store.model} open readOnly={readOnly} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return { ...store, view, dialog: screen.getByRole('dialog'), alex: () => store.model.getSnapshot().draft.people[0] }
}
function type(field: HTMLElement, text: string) {
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
}
const press = (dialog: HTMLElement, name: string) => fireEvent.click(within(dialog).getByRole('button', { name }))
const save = (dialog: HTMLElement) => press(dialog, copy.profileDrawerSave)
const row = (dialog: HTMLElement, i = 0) => within(dialog.querySelectorAll<HTMLElement>('[data-pay-step]')[i]!)
const fill = (dialog: HTMLElement, i: number, year: string, pay: string) => {
  press(dialog, copy.depositStepAdd)
  type(row(dialog, i).getByLabelText(copy.depositStepYearLabel), year)
  type(row(dialog, i).getByLabelText(copy.payStepLabel), pay)
}

describe('the salary drawer', () => {
  it('saves a change typed alone, several in order of year, opens them again as saved, and deleting the last takes the list away', () => {
    const { dialog, alex, model } = open(dip)
    fill(dialog, 0, '2031', '40,000')
    fill(dialog, 1, '2028', '90,000')
    press(dialog, copy.depositStepAdd) // left blank: no change
    save(dialog)
    const steps = [{ fromYear: 2028, payReal: 90_000 }, { fromYear: 2031, payReal: 40_000 }]
    expect(alex()).toStrictEqual({ ...dip.people[0], paySteps: steps })
    cleanup()
    const again = open(model.getSnapshot().draft)
    expect([0, 1].map((i) => (row(again.dialog, i).getByLabelText(copy.payStepLabel) as HTMLInputElement).value)).toEqual(['90,000', '40,000'])
    press(again.dialog, slots.depositStepDelete(2028, 1))
    press(again.dialog, slots.depositStepDelete(2031, 1))
    save(again.dialog)
    expect(again.alex()).toStrictEqual(dip.people[0])
  })

  it.each([
    ['$0, in plain words', '2028', '0', copy.errPayStepAmount],
    ['cents that show as $0', '2028', '0.40', copy.errPayStepAmount],
    ['a blank pay', '2028', '', copy.errPayStepAmount],
    ['a blank year', '', '50,000', copy.errDepositStepYear],
    ['the plan’s first year', '2026', '50,000', '2027'],
  ])('refuses %s on its own box, and saves nothing', (_name, year, pay, words) => {
    const { dialog, alex } = open(dip)
    fill(dialog, 0, year, pay)
    save(dialog)
    expect(row(dialog).getByRole('alert')).toHaveTextContent(words)
    expect(alex()).toBe(dip.people[0])
  })

  it('refuses two changes in one year', () => {
    const { dialog } = open(dip)
    fill(dialog, 0, '2028', '50,000')
    fill(dialog, 1, '2028', '60,000')
    save(dialog)
    expect(row(dialog, 1).getByRole('alert')).toHaveTextContent(copy.errDepositStepSameYear)
  })

  it('by the month: the changes follow the box, the digits stay and what they mean moves', () => {
    const { dialog, alex } = open(paid([{ fromYear: 2028, payReal: 60_000 }]))
    fireEvent.click(within(dialog).getByRole('radio', { name: copy.periodMonth }))
    type(row(dialog).getByLabelText(copy.payStepLabelMonth), '4,000')
    save(dialog)
    expect(alex()).toMatchObject({ payPeriod: 'month', paySteps: [{ fromYear: 2028, payReal: 48_000 }] })
  })

  it('says nothing about changes until there is one, and View only shows the rows with no button', () => {
    const { dialog } = open(dip)
    expect(dialog.querySelector('[data-pay-step-notes]')).toBeNull()
    cleanup()
    const locked = open(paid([{ fromYear: 2028, payReal: 60_000 }]), true).dialog
    expect(row(locked).getByLabelText(copy.payStepLabel)).toHaveValue('60,000')
    expect(within(locked).queryByRole('button', { name: copy.depositStepAdd })).toBeNull()
  })
})

describe('what the drawer says of a change', () => {
  const account = (over: object): EnteredAccount => ({ id: 'a', ownerIndex: 0, kind: '401k', ticker: 'VTI', valueToday: 1, ...over }) as EnteredAccount

  it('a cut names what stays as entered; a raise names where the extra goes', () => {
    const cut = payStepNotes(paid([{ fromYear: 2028, payReal: 60_000 }], { enteredAccounts: [account({ annualContribution: 5_000 })] }), 0)!
    expect(cut.keeps.slice(0, 3)).toEqual([copy.payStepKeepsDeposits, copy.payStepKeepsCover, copy.payStepKeepsSocialSecurity])
    expect(cut.raise).toBeNull()
    const raise = payStepNotes(paid([{ fromYear: 2028, payReal: 90_000 }], { enteredAccounts: [] }), 0)!
    expect(raise.raise).toBe(copy.payStepRaiseSpent)
    expect(raise.keeps).not.toContain(copy.payStepKeepsCover)
    expect(raise.keeps).not.toContain(copy.payStepKeepsDeposits)
    const saved = DEV_SEEDS.datesaved
    const raised: ScenarioDraft = { ...saved, people: [{ ...saved.people[0], paySteps: [{ fromYear: 2028, payReal: 200_000 }] }, saved.people[1]!] }
    expect(payStepNotes(raised, 0)!.raise).toBe(copy.payStepRaiseSaved)
    expect(payStepNotes({ ...raised, annualSpendingReal: raised.annualSpendingReal! + 12_000 }, 0)!.raise, 'an answer out of date saves nothing').toBe(copy.payStepRaiseSpent)
  })

  it('a state B9 works out has no line on state tax; one inside the working year’s cost does', () => {
    const keeps = (retirementState: ScenarioDraft['retirementState']) => payStepNotes(paid([{ fromYear: 2028, payReal: 60_000 }], { retirementState } as Partial<ScenarioDraft>), 0)!.keeps
    expect(keeps('PA')).toContain(copy.payStepKeepsStateTax)
    for (const state of ['NC', 'FL'] as const) expect(keeps(state)).not.toContain(copy.payStepKeepsStateTax)
  })

  it('a smaller job after the first stop takes the changes’ place; the same job doesn’t', () => {
    const notes = (payReal?: number) => payStepNotes(paid([{ fromYear: 2028, payReal: 60_000 }], { laterStop: { personIndex: 0, years: 2, coversBoth: true, ...(payReal !== undefined ? { payReal } : {}) } }), 0)!
    expect(notes(20_000)).toMatchObject({ smallerJob: true, bothOnly: true })
    expect(notes()).toMatchObject({ smallerJob: false, bothOnly: true })
  })

  it('deposits over the pay: at work with the match, a catch-up deposit apart; elsewhere all together; from the year either changes', () => {
    const over = (accounts: readonly EnteredAccount[], payReal: number) => depositsOverPay(paid([{ fromYear: 2028, payReal }], { enteredAccounts: accounts }), 0)
    const work = account({ annualContribution: 20_000, employerMatchAnnual: 5_000 })
    expect(over([work], 25_000)).toBeNull()
    expect(over([work], 24_999)).toEqual({ year: 2028, over: 'work', match: true })
    // 2026's limit is 24,500 before a catch-up of 8,000 (IRS Notice 2025-67): 24,500 + 5,000 is held to the pay, 32,500 + 5,000 is not.
    expect(over([account({ annualContribution: 32_500, employerMatchAnnual: 5_000 })], 33_000)).toBeNull()
    expect(over([account({ annualContribution: 32_500 })], 32_499)).toEqual({ year: 2028, over: 'work', match: false })
    expect(over([account({ annualContribution: 6_000 }), account({ id: 'b', kind: 'brokerage', basis: 1, annualContribution: 6_000 })], 11_000)).toEqual({ year: 2028, over: 'all', match: false })
    expect(over([account({ annualContribution: 5_000, depositSteps: [{ fromYear: 2030, annualContribution: 15_000 }] })], 12_000)).toEqual({ year: 2030, over: 'work', match: false })
    // Sam's 35,000 counts for an IRA, whoever owns it; alone, Alex's pay is the whole of it.
    const ira = [account({ kind: 'traditional-ira', annualContribution: 7_500 })]
    expect(over(ira, 5_000)).toEqual({ year: 2028, over: 'all', match: false })
    const alone = paid([{ fromYear: 2028, payReal: 5_000 }], { enteredAccounts: ira })
    expect(depositsOverPay({ ...alone, people: [alone.people[0], { ...alone.people[1]!, workStatus: 'retired', retirementAge: 57, earnedIncomeReal: 0 }] }, 0)).toEqual({ year: 2028, over: 'ira', match: false })
    expect(over([account({ ownerIndex: 1, annualContribution: 20_000 })], 5_000), 'the other one’s deposits are the other one’s').toBeNull()
  })

  // Alex's Social Security starts in 2031 and covers the years after.
  it('a cut the working year can’t take: the drawer says the years, the worst of them, and that savings pay', () => {
    const { dialog } = open(dip)
    fill(dialog, 0, '2028', '1,000')
    const said = dialog.querySelector('[data-pay-step-short]')!.textContent!
    expect(said).toMatch(/^If you’re still working from 2028 through 2030, each year comes up short, by up to \$[\d,]+\. B9 draws that money from your savings\.$/)
  })
})

describe('Family', () => {
  it('says that Save deletes the changes when work stops, and only where there are some', async () => {
    const lost = async (draft: ScenarioDraft) => {
      const store = profileStore(draft)
      render(<DrawerFor target={{ kind: 'person', index: 0 }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
      const dialog = within(screen.getByRole('dialog'))
      expect(dialog.queryByText(copy.payStepsLostByStopping)).toBeNull()
      const user = userEvent.setup()
      await user.click(dialog.getByRole('combobox', { name: copy.workStatusLegend }))
      await user.click(await screen.findByRole('option', { name: copy.workStatusRetired }))
      const said = dialog.queryByText(copy.payStepsLostByStopping) !== null
      cleanup()
      return said
    }
    expect([await lost(paid([{ fromYear: 2028, payReal: 60_000 }])), await lost(dip)]).toEqual([true, false])
  })
})

describe('the cards', () => {
  const steps = [{ fromYear: 2028, payReal: 60_000 }, { fromYear: 2030, payReal: 80_000 }]

  it('Income shows a row for each change', () => {
    const card = incomeView(paid(steps), false).cards.find((c) => c.id === 'salary-0')!
    expect(card.rows.map((r) => [r.label, r.value])).toEqual([[copy.profileRowYearlyPay, '$75,000'], ['From 2028', '$60,000'], ['From 2030', '$80,000']])
  })

  it('the change to stopped work drops the changes, and so does the change back', () => {
    const d = paid(steps)
    const flip = (from: ScenarioDraft, workStatus: 'working' | 'retired') => {
      const seed = personFormFrom(from, 0)
      const out = buildPerson(from, 0, seed, { ...seed, workStatus, ...(workStatus === 'retired' ? { retirementAge: 60 } : {}) })
      if (!out.ok) throw new Error('refused')
      return out.draft
    }
    const stopped = flip(d, 'retired')
    expect('paySteps' in stopped.people[0]).toBe(false)
    expect('paySteps' in flip(stopped, 'working').people[0]).toBe(false)
  })
})
