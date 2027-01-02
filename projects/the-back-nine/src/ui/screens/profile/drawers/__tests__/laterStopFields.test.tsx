// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { LaterStop } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { firstStopSpendingWords, laterPremiumsMissing } from '@intake/laterStop'
import { expensesView, goalsView, incomeView } from '../../profileView'
import { buildPerson, personFormFrom } from '../familyFields'
import { buildHold, buildLaterStop, buildRetiredIncome, holdFormFrom, laterStopFormFrom, type LaterStopForm } from '../laterStopFields'

/** The drawers of the separate-stops build's U4 and of income a retired year does not spend: what each saves, what it refuses, and when its card shows. */
afterEach(cleanup)

const dip = DEV_SEEDS.dip // Alex and Sam both work
const SMALLER: LaterStop = { personIndex: 1, years: 4, payReal: 20_000, coversBoth: true }
const saved: ScenarioDraft = { ...dip, laterStop: SMALLER }
const build = (d: ScenarioDraft, p: Partial<LaterStopForm>) => buildLaterStop(d, laterStopFormFrom(d), { ...laterStopFormFrom(d), ...p })

describe('the later stop', () => {
  it('a whole answer is saved as the engine reads it; the same job writes no pay, even after one was typed', () => {
    const smaller = { who: 1, years: 4, job: 'smaller', pay: 20_000, covers: true } as const
    expect(build(dip, smaller)).toEqual({ ok: true, draft: saved })
    expect(build(dip, { ...smaller, job: 'same' })).toEqual({ ok: true, draft: { ...dip, laterStop: { personIndex: 1, years: 4, coversBoth: true } } })
  })

  it('what is saved reads back into the same form, and an untouched Save returns the same plan', () => {
    expect(laterStopFormFrom(saved)).toEqual({ who: 1, years: 4, job: 'smaller', pay: 20_000, payPeriod: 'year', covers: true, spending: undefined })
    expect(build(saved, {})).toEqual({ ok: true, draft: saved })
  })

  // His sit-down's note 37: nobody asked and "neither of us" were the same thing, so the card showed an answer he never gave.
  it('"neither of us" is an answer, saved and read back; a person clears it; unanswered stays unanswered', () => {
    const together: ScenarioDraft = { ...dip, stopTogether: true }
    expect(laterStopFormFrom(dip).who).toBeUndefined()
    expect(build(dip, {})).toEqual({ ok: true, draft: dip })
    expect(build(dip, { who: 'nobody' })).toEqual({ ok: true, draft: together })
    expect(build(saved, { who: 'nobody' })).toEqual({ ok: true, draft: together })
    expect(laterStopFormFrom(together).who).toBe('nobody')
    expect(build(together, { who: 1, years: 4, job: 'smaller', pay: 20_000, covers: true })).toEqual({ ok: true, draft: saved })
  })

  it('pay by the month is saved as the year’s, with how it is shown; the same job drops both', () => {
    const monthly = build(saved, { payPeriod: 'month' })
    expect(monthly).toEqual({ ok: true, draft: { ...dip, laterStop: { ...SMALLER, payPeriod: 'month' } } })
    if (!monthly.ok) return
    expect(laterStopFormFrom(monthly.draft).payPeriod).toBe('month')
    expect(build(monthly.draft, { job: 'same' })).toEqual({ ok: true, draft: { ...dip, laterStop: { personIndex: 1, years: 4, coversBoth: true } } })
  })

  // The spending-by-year build, feature 2.
  it('when Retirement expenses start: never owed, saved and read back, kept by another edit, and shown on the card and on Expenses', () => {
    const first: ScenarioDraft = { ...dip, laterStop: { ...SMALLER, spendingStarts: 'first-stop' } }
    const second: ScenarioDraft = { ...dip, laterStop: { ...SMALLER, spendingStarts: 'second-stop' } }
    expect(build(saved, { spending: 'first-stop' })).toEqual({ ok: true, draft: first })
    expect(build(saved, { spending: 'second-stop' }), 'their own answer, though it runs as no answer does').toEqual({ ok: true, draft: second })
    expect(laterStopFormFrom(first).spending).toBe('first-stop')
    expect(build(first, { years: 5 })).toEqual({ ok: true, draft: { ...first, laterStop: { ...first.laterStop!, years: 5 } } })
    const row = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'later-stop')!.rows.at(-1)
    expect(row(first)).toEqual({ label: copy.laterStopRowSpend, value: copy.laterStopSpendFirst })
    expect(row(second)!.value).toBe(copy.laterStopSpendSecond)
    const notes = (d: ScenarioDraft) => expensesView(d).cards.map((c) => c.note ?? '').join(' ')
    expect(notes(first)).toContain(copy.profileWorkingWhenFirst)
    expect(notes(first)).toContain(copy.profileLivingWhenFirst)
    expect(expensesView(first).intro).toBe(copy.profileExpensesIntroFirst)
    for (const d of [dip, saved, second]) {
      expect(notes(d)).toContain(copy.profileWorkingWhen)
      expect(expensesView(d).intro).toBe(copy.profileExpensesIntroWorking)
    }
  })

  it('in the drawer: unanswered says what B9 does; the first stop says what those years charge and what only you can add', () => {
    render(<DrawerFor target={{ kind: 'later-stop' }} model={profileStore(saved).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(copy.laterStopSpendBlank)
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopSpendSecond }))
    expect(dialog).not.toHaveTextContent(copy.laterStopSpendBlank)
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopSpendFirst }))
    expect(dialog).toHaveTextContent(copy.laterStopSpendFirstHelp)
    expect(dialog).toHaveTextContent(copy.laterStopSpendAddOnGoals)
  })

  it('the premiums sentence follows the working-year answer: added, asked for, or nothing to add', () => {
    const w = (premiumsReal?: number): ScenarioDraft => ({ ...saved, workingYearCost: { kind: 'entered', amountReal: 60_000, entryPeriod: 'year', stateTaxReading: 'unpriced', ...(premiumsReal !== undefined ? { premiumsReal } : {}) } })
    expect(firstStopSpendingWords(w(6_000), true)).toContain(copy.laterStopSpendPremiumsIn)
    expect(firstStopSpendingWords(w(), true)).toContain(copy.laterStopSpendPremiumsOut)
    for (const words of [firstStopSpendingWords(w(0), true), firstStopSpendingWords(w(6_000), false)]) {
      expect(words).not.toContain(copy.laterStopSpendPremiumsIn)
      expect(words).not.toContain(copy.laterStopSpendPremiumsOut)
    }
    expect(firstStopSpendingWords({ ...w(0), retirementState: 'PA' }, true)).toContain(copy.laterStopSpendOtherTax)
    expect(firstStopSpendingWords({ ...w(0), retirementState: 'elsewhere' }, true)).toContain(`${copy.laterStopSpendStateTax} ${copy.laterStopSpendOtherTax}`)
    expect([w(), w(0), w(6_000)].map((d) => laterPremiumsMissing({ ...d, laterStop: { ...d.laterStop!, spendingStarts: 'first-stop' } }))).toEqual([true, false, false])
    expect(laterPremiumsMissing(w()), 'not answered: those years hold the whole figure').toBe(false)
  })

  it('a half answer is refused, each gap under its own field', () => {
    const range = slots.laterStopYearsRange(1, 20)
    expect(build(dip, { who: 0 })).toEqual({ ok: false, fields: { years: range, job: copy.laterStopJobNeeded, covers: copy.laterStopCoversNeeded } })
    for (const years of [0, 21]) expect(build(saved, { years }), String(years)).toEqual({ ok: false, fields: { years: range } })
    for (const pay of [undefined, 0]) expect(build(saved, { pay }), String(pay)).toEqual({ ok: false, fields: { pay: copy.laterStopPayNeeded } })
  })

  it.each([0, 1] as const)('person %i moved to retired clears it, whoever was to keep working', (i) => {
    const seed = personFormFrom(saved, i)
    const moved = buildPerson(saved, i, seed, { ...seed, workStatus: 'retired', retirementAge: 60 })
    expect(moved.ok && 'laterStop' in moved.draft).toBe(false)
    const together = buildPerson({ ...dip, stopTogether: true }, i, seed, { ...seed, workStatus: 'retired', retirementAge: 60 })
    expect(together.ok && 'stopTogether' in together.draft).toBe(false)
    const renamed = buildPerson(saved, i, seed, { ...seed, name: 'Lee' })
    expect(renamed.ok && renamed.draft.laterStop, 'another edit keeps it').toEqual(SMALLER)
  })

  it('its card shows while both work, and says each answer', () => {
    const card = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'later-stop')
    // The first row says no stop is entered (`retirementAge.test.tsx` has the card with stops in).
    const none = { label: copy.stopRowWhen, value: copy.stopRowNone }
    expect(card(dip)!.rows).toEqual([none, { label: copy.laterStopRowWho, value: copy.laterStopNotAnswered }])
    expect(card({ ...dip, stopTogether: true })!.rows).toEqual([none, { label: copy.laterStopRowWho, value: copy.laterStopNobody }])
    expect(card(saved)!.rows.map((r) => r.value)).toEqual([none.value, 'Sam', '4 more years', '$20,000', copy.profileYes, copy.laterStopSpendNotAnswered])
    expect(card({ ...saved, people: [{ ...dip.people[0], workStatus: 'retired' }, dip.people[1]] })!.rows, 'one worker: no first stop to work past').toHaveLength(1)
  })

  // The words name who stops first; with no name typed they say "the first of you", never "You stops".
  it('in the drawer: the years and the "No" note count from the other one’s stop, by name, or "the first of you"', () => {
    const open = (d: ScenarioDraft, who: string) => {
      render(<DrawerFor target={{ kind: 'later-stop' }} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
      fireEvent.click(screen.getByRole('radio', { name: who }))
      fireEvent.click(screen.getByRole('radio', { name: copy.laterStopCoversNo }))
      return screen.getByRole('dialog')
    }
    const named = open(dip, 'Sam')
    expect(named).toHaveTextContent('Count from the year Alex stops.')
    expect(named).toHaveTextContent(slots.laterStopCoversNoNote('Alex'))
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopSpendFirst }))
    expect(named, 'no year counts a premium twice then').toHaveTextContent(slots.laterStopCoversNoNote('Alex', true))
    expect(named).not.toHaveTextContent('So your answer can look worse than it is.')
    cleanup()
    const [{ name: _a, ...alex }, { name: _s, ...sam }] = dip.people
    expect(open({ ...dip, people: [alex, sam] }, copy.personSpouse)).toHaveTextContent('Count from the year the first of you stops.')
    cleanup()
    expect(open({ ...dip, people: [alex, sam] }, copy.personYou)).toHaveTextContent('Count from the year your spouse stops.')
    cleanup()
    // Somebody's plan after work isn't marketplace cover: the note names the cover chosen on Goals.
    const former = open({ ...dip, health: { ...dip.health, preMedicareCoverByPerson: [{ kind: 'marketplace' }, { kind: 'former-employer', premiumMonthlyToday: 400 }] } }, 'Sam')
    expect(former).toHaveTextContent(slots.laterStopCoversNoNote('Alex', false, true))
    expect(former).not.toHaveTextContent('B9 adds marketplace cover')
  })

  it('in the drawer: choosing a person asks the rest, and Save with nothing else answered saves nothing', () => {
    const { model, recompute } = profileStore(dip)
    render(<DrawerFor target={{ kind: 'later-stop' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    for (const name of [copy.laterStopNobody, 'Alex', 'Sam']) expect(screen.getByRole('radio', { name }), 'nobody has answered').not.toBeChecked()
    expect(screen.queryByText(copy.laterStopJobLegend)).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: 'Sam' }))
    expect(screen.getByText(copy.laterStopJobLegend)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopJobSmaller }))
    expect(screen.getByLabelText(copy.laterStopPayLabel)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: copy.profileDrawerSave })[0]!)
    expect(screen.getByText(copy.laterStopPayNeeded)).toBeInTheDocument()
    expect(recompute).not.toHaveBeenCalled()
    expect(model.getSnapshot().draft).toEqual(dip)
  })
})

describe('the 59½ rule', () => {
  it('yes writes true, no removes the key', () => {
    const on = buildHold(dip, holdFormFrom(dip), { held: true })
    expect(on).toEqual({ ok: true, draft: { ...dip, retirementAccountsHeld: true } })
    if (!on.ok) return
    expect(buildHold(on.draft, holdFormFrom(on.draft), { held: false })).toEqual({ ok: true, draft: dip })
  })

  // His sit-down's note 21: "Yes" is the starting answer and no penalty is charged, so the words under it say so.
  it('under "Yes" it says no penalty is charged; under "No", the year each person’s accounts open, and Roth only where there is some', () => {
    const { rothConversion: _plan, ...noPlan } = dip // a planned conversion makes Roth money, so it brings the Roth line too
    const base: ScenarioDraft = {
      ...noPlan,
      startCalendarYear: 2026,
      people: [{ ...dip.people[0], currentAge: 57, birthYear: 1969 }, { ...dip.people[1], currentAge: 54, birthYear: 1972 }],
      enteredAccounts: dip.enteredAccounts.filter((a) => !a.kind.startsWith('roth')),
    }
    const open = (d: ScenarioDraft) => {
      cleanup()
      render(<DrawerFor target={{ kind: 'retirement-hold' }} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
      return document.querySelector<HTMLElement>('[data-retirement-hold-help]')!
    }
    expect(open(base)).toHaveTextContent(copy.retirementHoldOpenHelp)
    fireEvent.click(screen.getByRole('radio', { name: copy.retirementHoldYes }))
    const shut = document.querySelector<HTMLElement>('[data-retirement-hold-help]')!
    expect(shut).toHaveTextContent('until the year its owner turns 60. That’s 2029 for Alex and 2032 for Sam.')
    expect(shut).not.toHaveTextContent(copy.retirementHoldOpenHelp)
    expect(shut).not.toHaveTextContent(copy.retirementHoldShutRoth)
    const withRoth = { ...base, retirementAccountsHeld: true as const, enteredAccounts: [...base.enteredAccounts, { ...dip.enteredAccounts[0]!, id: 'acct-roth', kind: 'roth-ira' as const }] }
    expect(open(withRoth)).toHaveTextContent(copy.retirementHoldShutRoth)
    expect(open({ ...base, retirementAccountsHeld: true, rothConversion: dip.rothConversion! })).toHaveTextContent(copy.retirementHoldShutRoth)
  })

  it('its card shows while either is under 60, and stays once the rule is on', () => {
    const at = (d: ScenarioDraft, a: number, b: number): ScenarioDraft => ({ ...d, people: [{ ...d.people[0], currentAge: a }, { ...d.people[1], currentAge: b }] })
    const card = (d: ScenarioDraft) => goalsView(d, false).cards.find((c) => c.id === 'retirement-hold')?.rows[0]!.value
    expect(card(at(dip, 61, 59))).toBe(copy.retirementHoldRowNo)
    expect(card(at(dip, 61, 62))).toBeUndefined()
    expect(card(at({ ...dip, retirementAccountsHeld: true }, 61, 62))).toBe(copy.retirementHoldRowYes)
  })
})

describe('income you don’t spend, in years with no one working', () => {
  const row = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'retired-income')?.rows[0]!.value
  const answered = (left: 'saved' | 'spent'): ScenarioDraft => ({ ...dip, retiredIncomeLeft: left })

  it('each answer is saved and read back on its card, and blank says it is not answered yet', () => {
    expect(row(dip)).toBe(copy.retiredIncomeNotAnswered)
    expect(row(answered('saved'))).toBe(copy.retiredIncomeSaved)
    expect(row(answered('spent'))).toBe(copy.retiredIncomeSpent)
    for (const left of ['saved', 'spent'] as const) expect(buildRetiredIncome(dip, { left: undefined }, { left })).toEqual({ ok: true, draft: answered(left) })
    expect(buildRetiredIncome(dip, { left: undefined }, { left: undefined })).toEqual({ ok: true, draft: dip })
  })

  it('the drawer: nothing is picked for him; an answer is saved, shows on reopening, and clears back to a plan without the field', () => {
    const { model } = profileStore(dip)
    const open = () => {
      cleanup()
      render(<DrawerFor target={{ kind: 'retired-income' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    }
    const saved = () => screen.getByRole('radio', { name: copy.retiredIncomeSaved })
    const spent = () => screen.getByRole('radio', { name: copy.retiredIncomeSpent })
    const clear = () => screen.queryByRole('button', { name: copy.retiredIncomeClear })
    const save = () => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave }))
    open()
    expect([saved(), spent()].map((r) => (r as HTMLInputElement).getAttribute('aria-checked') ?? String((r as HTMLInputElement).checked))).toEqual(['false', 'false'])
    expect(clear(), 'nothing to clear yet').toBeNull()
    fireEvent.click(saved())
    save()
    expect(model.getSnapshot().draft).toEqual(answered('saved'))
    open()
    expect(saved()).toBeChecked()
    fireEvent.click(clear()!)
    expect(saved()).not.toBeChecked()
    save()
    expect(model.getSnapshot().draft).toEqual(dip)
    expect('retiredIncomeLeft' in model.getSnapshot().draft).toBe(false)
  })
})
