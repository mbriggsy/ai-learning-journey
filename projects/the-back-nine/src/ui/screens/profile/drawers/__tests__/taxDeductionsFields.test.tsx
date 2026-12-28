// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { incomeView } from '../../profileView'
import { buildTaxDeductions, taxDeductionsFormFrom } from '../taxDeductionsFields'

/** Income's Tax deductions card and drawer (lane tax-b5): the loss carried into the plan's first year, and the costs their tax
 *  return may deduct. Blank, $0 and a figure that doesn't count yet are three different things to say. */
afterEach(cleanup)

const plan = DEV_SEEDS.retired
const Y = plan.startCalendarYear
const withLoss = (amount: number, year = Y): ScenarioDraft => ({ ...plan, lossCarryover: { amount, year } })
const card = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'tax-deductions')!

function open(model: MemoryModel, readOnly = false): HTMLElement {
  cleanup()
  render(<DrawerFor target={{ kind: 'tax-deductions' }} model={model} open readOnly={readOnly} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return screen.getByRole('dialog', { name: copy.taxDeductionsName })
}
const box = (dialog: HTMLElement, name = slots.taxDeductionsLoss(Y)) => within(dialog).getByRole('textbox', { name })
function type(dialog: HTMLElement, text: string, name?: string) {
  act(() => box(dialog, name).focus())
  fireEvent.change(box(dialog, name), { target: { value: text } })
  act(() => box(dialog, name).blur())
}
const press = (dialog: HTMLElement, role: 'radio' | 'checkbox', name: string, group?: string) =>
  act(() => fireEvent.click(within(group === undefined ? dialog : within(dialog).getByRole('group', { name: group })).getByRole(role, { name })))
/** Every question and fact on screen, by its words. */
const shows = (dialog: HTMLElement, ...words: string[]) => words.map((w) => dialog.textContent!.includes(w))
/** What the card's rows say, less the blank ones. */
const answered = (d: ScenarioDraft) => card(d).rows.filter((r) => r.value !== copy.taxDeductionsNone).map((r) => [r.label, r.value])
const blankForm = taxDeductionsFormFrom(plan)
const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))

describe('the card', () => {
  it('is there blank, and names the year the loss is carried into; a $0 is an answer', () => {
    expect([card(plan).rows.map((r) => r.value), card(plan).rows[0]!.label, card(plan).note]).toEqual([[copy.taxDeductionsNone, copy.taxDeductionsNone, copy.taxDeductionsNone], `Loss carried into ${Y}`, undefined])
    expect(card(withLoss(24_000)).rows[0]!.value).toBe('$24,000')
    expect([card(withLoss(0)).rows[0]!.value, card(withLoss(0)).note]).toEqual(['$0', undefined])
  })

  it('a figure from another year keeps its own year on the row, and the note says B9 leaves it out', () => {
    const old = card(withLoss(24_000, Y - 1))
    expect(old.rows[0]).toEqual({ label: `Loss carried into ${Y - 1}`, value: '$24,000' })
    expect(old.note).toBe(`This figure is for ${Y - 1}. Your plan starts in ${Y}, so B9 does not count it.`)
  })

  it('giving from an IRA is a Yes only where someone has one; else the note says none can come from one yet', () => {
    const giving = { taxDeductions: { giving: { amount: 6_000, inExpenses: true, fromIra: true as const } } }
    const workplace: ScenarioDraft = { ...plan, ...giving, enteredAccounts: plan.enteredAccounts.map((a) => (a.kind === 'traditional-ira' ? { ...a, kind: '401k' as const } : a)) }
    expect(answered({ ...plan, ...giving }).map(([label]) => label)).toContain(copy.taxDeductionsRowFromIra)
    expect(card({ ...plan, ...giving }).note).toBeUndefined()
    expect(answered(workplace).map(([label]) => label)).not.toContain(copy.taxDeductionsRowFromIra)
    expect(card(workplace).note).toBe(copy.taxDeductionsFromIraNone)
  })

  it('names every cost that counts, and says what waits for Expenses', () => {
    const loans = DEV_SEEDS.mortgage
    const full = (d: ScenarioDraft): ScenarioDraft => ({
      ...d,
      longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }],
      taxDeductions: {
        propertyTax: { amount: 9_000, inExpenses: true },
        giving: { amount: 6_000, inExpenses: true, fromIra: true },
        homeLoanIds: [d.loans![0]!.id, 'loan-gone'],
        medical: true,
        care: true,
      },
    })
    expect(answered(full(loans))).toEqual([
      ['Property tax', '$9,000 a year'],
      ['Giving to charity', '$6,000 a year'],
      [copy.taxDeductionsRowLoans, loans.loans![0]!.name],
      [copy.taxDeductionsRowMedical, 'Counted, with long-term care'],
      [copy.taxDeductionsRowFromIra, copy.profileYes],
    ])
    expect(card(full(loans)).note).toBeUndefined()
    // The loan deleted: its row goes, and the rest stand.
    expect(answered({ ...full(loans), loans: [] }).map(([label]) => label)).not.toContain(copy.taxDeductionsRowLoans)
    const waiting = (taxDeductions: ScenarioDraft['taxDeductions']) => card({ ...plan, taxDeductions: taxDeductions! }).note
    expect(waiting({ propertyTax: { amount: 9_000 } })).toBe('B9 does not count your property tax yet. Once your expenses or purchases include it, choose Yes on this card.')
    expect(waiting({ propertyTax: { amount: 9_000, inExpenses: true }, giving: { amount: 6_000, inExpenses: false } })).toContain('your giving yet')
    expect(waiting({ propertyTax: { amount: 9_000 }, giving: { amount: 6_000 } })).toContain('your property tax or giving yet. Once your expenses or purchases include them')
    expect(waiting({ propertyTax: { amount: 0 } })).toBeUndefined()
  })
})

describe('the form', () => {
  it('a figure is saved with the plan’s first year; a cleared box removes the key; an untouched one changes nothing', () => {
    const typed = buildTaxDeductions(plan, blankForm, { ...blankForm, loss: 24_000 })
    expect(typed).toEqual({ ok: true, draft: withLoss(24_000) })
    expect(buildTaxDeductions(withLoss(24_000), { ...blankForm, loss: 24_000 }, blankForm)).toStrictEqual({ ok: true, draft: plan })
    const same = withLoss(24_000)
    const kept = buildTaxDeductions(same, taxDeductionsFormFrom(same), taxDeductionsFormFrom(same))
    expect(kept.ok && kept.draft).toBe(same)
  })

  it('a figure from another year opens the box blank: left blank it stays, and a new one takes its place with the new year', () => {
    const old = withLoss(24_000, Y - 1)
    expect(taxDeductionsFormFrom(old)).toEqual(blankForm)
    const kept = buildTaxDeductions(old, blankForm, blankForm)
    expect(kept.ok && kept.draft).toBe(old)
    expect(buildTaxDeductions(old, blankForm, { ...blankForm, loss: 21_000 })).toEqual({ ok: true, draft: withLoss(21_000) })
  })
})

describe('the drawer: costs their tax return may deduct', () => {
  it('asks only what the plan holds something for: loans, care, and giving from an IRA wait for theirs', () => {
    const questions = [copy.taxDeductionsLoans, copy.taxDeductionsCare, copy.taxDeductionsFromIra, copy.taxDeductionsPropertyTaxIn, copy.taxDeductionsGivingIn]
    expect(shows(open(profileStore(plan).model), ...questions)).toEqual([false, false, false, false, false])
    const care: ScenarioDraft = { ...DEV_SEEDS.mortgage, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }
    const dialog = open(profileStore(care).model)
    expect(shows(dialog, ...questions)).toEqual([true, false, false, false, false])
    press(dialog, 'checkbox', copy.taxDeductionsMedical)
    type(dialog, '6,000', copy.taxDeductionsGiving)
    expect(shows(dialog, ...questions)).toEqual([true, true, true, false, true])
    type(dialog, '0', copy.taxDeductionsGiving)
    expect(shows(dialog, ...questions)).toEqual([true, true, false, false, false])
  })

  it('saves each answer, opens on them again, and clears back to a plan without the key', () => {
    const { model } = profileStore(DEV_SEEDS.mortgage)
    const draft = () => model.getSnapshot().draft
    const loan = DEV_SEEDS.mortgage.loans![0]!
    let dialog = open(model)
    type(dialog, '9,000', copy.taxDeductionsPropertyTax)
    save(dialog)
    expect(draft().taxDeductions).toStrictEqual({ propertyTax: { amount: 9_000 } })
    dialog = open(model)
    expect(dialog).toHaveTextContent(copy.taxDeductionsInUnsaid)
    press(dialog, 'radio', copy.profileNo, copy.taxDeductionsPropertyTaxIn)
    expect(dialog).toHaveTextContent(copy.taxDeductionsInNo)
    press(dialog, 'radio', copy.profileYes, copy.taxDeductionsPropertyTaxIn)
    expect([dialog.textContent!.includes(copy.taxDeductionsInNo), dialog.textContent!.includes(copy.taxDeductionsInUnsaid)]).toEqual([false, false])
    type(dialog, '6,000', copy.taxDeductionsGiving)
    press(dialog, 'radio', copy.profileYes, copy.taxDeductionsGivingIn)
    press(dialog, 'checkbox', copy.taxDeductionsFromIra)
    press(dialog, 'checkbox', slots.taxDeductionsLoanItem(loan.name, loan.balance.toLocaleString('en-US')))
    press(dialog, 'checkbox', copy.taxDeductionsMedical)
    save(dialog)
    expect(draft().taxDeductions).toStrictEqual({
      propertyTax: { amount: 9_000, inExpenses: true },
      giving: { amount: 6_000, inExpenses: true, fromIra: true },
      homeLoanIds: [loan.id],
      medical: true,
    })
    dialog = open(model)
    type(dialog, '', copy.taxDeductionsPropertyTax)
    type(dialog, '', copy.taxDeductionsGiving)
    press(dialog, 'checkbox', slots.taxDeductionsLoanItem(loan.name, loan.balance.toLocaleString('en-US')))
    press(dialog, 'checkbox', copy.taxDeductionsMedical)
    save(dialog)
    expect('taxDeductions' in draft()).toBe(false)
  })

  it('a loan deleted since is not drawn, opens as nothing changed, and goes at the next Save', () => {
    const stale: ScenarioDraft = { ...plan, taxDeductions: { homeLoanIds: ['loan-gone'], medical: true } }
    const seed = taxDeductionsFormFrom(stale)
    const same = buildTaxDeductions(stale, seed, seed)
    expect(same.ok && same.draft).toBe(stale)
    expect(buildTaxDeductions(stale, seed, { ...seed, propertyTax: 9_000 })).toEqual({ ok: true, draft: { ...plan, taxDeductions: { propertyTax: { amount: 9_000 }, medical: true } } })
  })

  it('states each fact from the engine’s table, and only the ones the plan holds something for', () => {
    const facts = (d: ScenarioDraft) => [...open(profileStore(d).model).querySelectorAll('[data-tax-costs] li')].map((li) => li.textContent)
    const always = ['State and local tax counts up to $40,400 in 2026, and less at a high income. The limit is $10,000 from 2030.']
    const { retirementState: _state, ...nowhere } = plan
    expect(facts(nowhere)).toEqual(always)
    // A plan that starts later names its own year: $40,400 × 1.01, then × 1.01³ in 2029, the last year it rises.
    expect(facts({ ...nowhere, startCalendarYear: 2027 })[0]).toContain('up to $40,804 in 2027,')
    expect(facts({ ...nowhere, startCalendarYear: 2032 })[0]).toContain('up to $41,624 in 2029,')
    // The long-term care card's boxes end what they end.
    const care = { ...nowhere, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 2 }, { kind: 'none' }] } as const
    expect(facts({ ...care, careHomeChanges: { stopsLiving: true } })).toEqual([...always, copy.taxDeductionsFactCareStops])
    const homeSale = { soldForReal: 500_000, amountReal: 400_000, paidDollars: 200_000, mainHome: true }
    expect(facts({ ...care, careHomeChanges: { homeSale } })).toEqual([...always, copy.taxDeductionsFactCareSale])
    expect(facts({ ...care, careHomeChanges: { homeSale: { ...homeSale, mainHome: false } } })).toEqual(always)
    const full: ScenarioDraft = {
      ...DEV_SEEDS.mortgage,
      retirementState: 'NC',
      oneTimeInflows: [{ id: 'sale', kind: 'homeSale', name: '', year: Y + 5, amountReal: 0, soldForReal: 500_000, paidDollars: 200_000, mainHome: true }],
      taxDeductions: { giving: { amount: 6_000, inExpenses: true, fromIra: true }, homeLoanIds: [DEV_SEEDS.mortgage.loans![0]!.id], medical: true },
    }
    expect(facts(full)).toEqual([
      copy.taxDeductionsFactStateTax,
      ...always,
      'Home-loan interest counts on up to $750,000 of loans.',
      `The sale of your main home is in ${Y + 5}. After that year, B9 counts no property tax and no home-loan interest, even if you buy another home.`,
      'Medical costs count only above 7.5% of your income.',
      copy.taxDeductionsFactMedicalOut,
      copy.taxDeductionsFactFromIra,
      copy.taxDeductionsFactFromIraNone,
      copy.taxDeductionsFactWorkplace,
      copy.taxDeductionsFactStateOwn,
      'For North Carolina tax, property tax and home-loan interest count up to $20,000 together. State income tax does not count.',
      copy.taxDeductionsFactStateFromIra,
      copy.taxDeductionsFactStateLeftOut,
    ])
    // The tax on a car is only a question where they entered a property tax.
    expect(facts({ ...full, taxDeductions: { ...full.taxDeductions, propertyTax: { amount: 4_000, inExpenses: true } } })).toContain(copy.taxDeductionsFactStateRealEstate)
    // Pennsylvania taxes no pre-tax withdrawal at these ages, so only its first line stands; Florida has no income tax.
    expect(facts({ ...full, retirementState: 'PA' }).slice(-1)).toEqual(['B9 does not lower your Pennsylvania tax with these costs.'])
    expect(facts({ ...full, retirementState: 'FL' }).slice(-1)).toEqual([copy.taxDeductionsFactWorkplace])
  })

  it('the Long-term care drawer names the deduction among what B9 leaves out until this card counts care', () => {
    const care: ScenarioDraft = { ...plan, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }
    const says = (d: ScenarioDraft) => {
      cleanup()
      render(<DrawerFor target={{ kind: 'long-term-care' }} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
      return screen.getByRole('dialog', { name: copy.profileCareName }).textContent!.includes(copy.careNotCountedDeduction)
    }
    expect([undefined, { medical: true as const }, { care: true as const }, { medical: true as const, care: true as const }].map((said) => says(said === undefined ? care : { ...care, taxDeductions: said }))).toEqual([true, true, true, false])
  })

  it('a plan with no traditional IRA says so where it asks to send giving from one', () => {
    const workplace: ScenarioDraft = { ...plan, enteredAccounts: plan.enteredAccounts.map((a) => (a.kind === 'traditional-ira' ? { ...a, kind: '401k' as const } : a)), taxDeductions: { giving: { amount: 6_000, inExpenses: true } } }
    expect(open(profileStore(workplace).model)).toHaveTextContent(copy.taxDeductionsFromIraNone)
    expect(open(profileStore({ ...plan, taxDeductions: workplace.taxDeductions! }).model)).toHaveTextContent(copy.taxDeductionsFromIraHelp)
  })
})

describe('the drawer', () => {
  it('saves a figure, shows it on reopening, keeps a $0, and clears back to a plan without the key', () => {
    const { model, recompute } = profileStore(plan)
    const draft = () => model.getSnapshot().draft
    let dialog = open(model)
    expect(box(dialog)).toHaveValue('')
    type(dialog, '24,000')
    save(dialog)
    expect(draft()).toEqual(withLoss(24_000))
    expect(recompute).toHaveBeenCalledTimes(1)
    dialog = open(model)
    expect(box(dialog)).toHaveValue('24,000')
    type(dialog, '0')
    save(dialog)
    expect(draft().lossCarryover).toEqual({ amount: 0, year: Y })
    dialog = open(model)
    expect(box(dialog)).toHaveValue('0')
    type(dialog, '')
    save(dialog)
    expect('lossCarryover' in draft()).toBe(false)
  })

  it('a loss typed with a minus sign is refused in place, and Save writes nothing', () => {
    const { model, recompute } = profileStore(plan)
    const dialog = open(model)
    type(dialog, '-24,000')
    expect(dialog).toHaveTextContent(copy.profileInvalidMoney)
    save(dialog)
    expect(model.getSnapshot().draft).toBe(plan)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('in North Carolina the loss lowers the state’s tax too, so its words name both and no line says the state’s is too high; only Pennsylvania has a line of its own', () => {
    const items = (dialog: HTMLElement) => within(dialog).getAllByRole('listitem').map((li) => li.textContent)
    const nc = open(profileStore({ ...plan, retirementState: 'NC' }).model)
    expect(nc).toHaveTextContent(copy.taxDeductionsLossIntroNC)
    expect(nc).toHaveTextContent(copy.taxDeductionsLossLeadNC)
    expect(items(nc)).not.toContain(copy.taxDeductionsLossStates)
    cleanup()
    for (const [retirementState, said] of [['PA', true], ['FL', false], ['elsewhere', false]] as const) {
      const dialog = open(profileStore({ ...plan, retirementState }).model)
      expect(dialog).toHaveTextContent(copy.taxDeductionsLossIntro)
      expect(dialog).toHaveTextContent(copy.taxDeductionsLossLead)
      expect(items(dialog).includes(copy.taxDeductionsLossStates), retirementState).toBe(said)
      cleanup()
    }
  })

  it('names the worksheet by its two years and says what B9 does with the loss, the yearly limit read from the engine’s table', () => {
    const dialog = open(profileStore(plan).model)
    expect(dialog).toHaveTextContent(`Capital Loss Carryover Worksheet from ${Y - 1} to ${Y}`)
    expect(within(dialog).getAllByRole('listitem').slice(0, 4).map((li) => li.textContent)).toEqual([
      copy.taxDeductionsLossGains,
      'Then B9 takes up to $3,000 a year off the rest of your income, in working years too.',
      copy.taxDeductionsLossPasses,
      copy.taxDeductionsLossOwnSales,
    ])
    expect(dialog.querySelector('[data-loss-old]')).toBeNull()
  })

  it('a figure from another year: the box is blank, and the drawer quotes the old one and asks for the new', () => {
    const dialog = open(profileStore(withLoss(24_000, Y - 1)).model)
    expect(box(dialog)).toHaveValue('')
    expect(dialog.querySelector('[data-loss-old]')).toHaveTextContent(`You entered $24,000 for ${Y - 1}. Your plan starts in ${Y}, so B9 does not count it. Enter the loss carried into ${Y}.`)
  })
})
