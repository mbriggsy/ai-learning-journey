// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { medicareExtrasTypicalMonthly } from '@engine/constants/health'
import { formatMoney } from '@intake/moneyFormat'
import { OOP_MEDICAL_TYPICAL_HOUSEHOLD } from '@intake/referenceData'
import { missingRequiredFacts } from '@intake/intakeMap'
import { intakeStepIds, writeMedicareExtras, writeOopMedical } from '@intake/steps'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { setupPage } from '../../../setup/stepperView'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import type { DrawerTarget } from '../../profileView'
import { buildLiving, livingFormFrom } from '../expensesFields'
import { SetupPeriodContext, type SetupPeriod } from '../setupPeriod'

/**
 * THE DELETED WALK'S STEP-BODY LAWS, ON THEIR KEPT HOMES (Act 6 · RC14 deleted `questions.tsx`; its battery,
 * `questions.test.tsx`, ported here): the Profile drawers the first-run stepper and the Profile pages both open. Each arm
 * is a law that keeps a wrong number or a silent default out of the plan: the work-status branch (the stop age only for
 * a retired person, at or under the current age legal; retired to working clears it and re-opens pay), the one
 * birth-year-to-age derivation, Social Security's monthly figure and claim year shown back as entered with the full
 * retirement age and the claim window, working-year income per person with the retired slot zeroed, the out-of-pocket
 * hint and the calm M > S note, the state picker's honest roster and its leave-it-out spend help, and the Medicare
 * extras' standing line (after setup only). The sequence gates (which steps are asked) live in
 * `src/intake/__tests__/steps.test.ts`; the spend step's period discipline is the stepper's own.
 */
afterEach(cleanup)

const AFTER_SETUP = null

/** Render one drawer over the real store (`profileStore`), inside the stepper's period context when `setup` is given. */
function open(target: DrawerTarget, start: ScenarioDraft | MemoryModel, setup: SetupPeriod | null = AFTER_SETUP) {
  const store = 'getSnapshot' in start ? { model: start } : profileStore(start)
  const drawer = <DrawerFor target={target} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />
  const wrap = (node: ReactNode) => (setup === null ? node : <SetupPeriodContext.Provider value={setup}>{node}</SetupPeriodContext.Provider>)
  render(<>{wrap(drawer)}</>)
  const draft = () => store.model.getSnapshot().draft
  const save = () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave })))
  return { model: store.model, draft, save, dialog: screen.getByRole('dialog') }
}

/** Type as a person does: focus, the text, the blur that commits it. */
function type(field: HTMLElement, text: string) {
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
}

async function pick(label: string, option: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: option }))
}

const retired = DEV_SEEDS.retired // Alex 1960 (66) and Sam 1961 (65), both retired; no state, $0 out of pocket
const working = DEV_SEEDS.date // Alex 58 working, Sam 60 retired
const withPerson = (d: ScenarioDraft, i: 0 | 1, patch: Partial<ScenarioDraft['people'][0]>): ScenarioDraft => {
  const people: [ScenarioDraft['people'][0], ScenarioDraft['people'][1]] = [d.people[0], d.people[1]!]
  people[i] = { ...people[i]!, ...patch }
  return { ...d, people: people as unknown as typeof d.people }
}

describe('the work-status branch (asked, never inferred): the person drawer', () => {
  it('choosing retired opens the stop age; a stop age at the current age is legal and saves, the pay zeroed', async () => {
    // Sam, 65, working and owning no account (so no deposit rule rides the move).
    const start = withPerson(retired, 1, { workStatus: 'working', retirementAge: undefined, earnedIncomeReal: 90_000 })
    const d = open({ kind: 'person', index: 1 }, start)
    expect(screen.queryByLabelText(copy.stopAgeLabel), 'a working person is asked no stop age').toBeNull()
    await pick(copy.workStatusLegend, copy.workStatusRetired)
    type(screen.getByLabelText(copy.stopAgeLabel), '65')
    d.save()
    expect(within(d.dialog).queryByRole('alert'), 'a stop age at the current age is legal').toBeNull()
    expect(d.draft().people[1]!).toMatchObject({ workStatus: 'retired', retirementAge: 65, earnedIncomeReal: 0 })
  })

  it('a still-working person is never asked a retirement date, and the draft holds none (the placeholder is intakeMap’s)', () => {
    const d = open({ kind: 'person', index: 0 }, working)
    expect(d.draft().people[0].workStatus, '[test setup]').toBe('working')
    expect(screen.queryByLabelText(copy.stopAgeLabel)).toBeNull()
    expect(d.draft().people[0].retirementAge).toBeUndefined()
  })

  it('retired to working clears the stale stop age and re-opens the pay question', async () => {
    const d = open({ kind: 'person', index: 1 }, retired)
    expect(screen.getByLabelText(copy.stopAgeLabel)).toHaveValue('63')
    expect(intakeStepIds(d.draft()), '[test setup] an all-retired household is asked no pay').not.toContain('income')
    await pick(copy.workStatusLegend, copy.workStatusWorking)
    expect(screen.queryByLabelText(copy.stopAgeLabel)).toBeNull()
    d.save()
    expect(within(d.dialog).queryByRole('alert')).toBeNull()
    expect(d.draft().people[1]!.workStatus).toBe('working')
    expect(d.draft().people[1]!.retirementAge).toBeUndefined()
    expect(d.draft().people[1]!.earnedIncomeReal).toBeUndefined()
    expect(intakeStepIds(d.draft())).toContain('income')
  })

  it('a birth year writes birthYear AND currentAge = startCalendarYear − birthYear (one derivation site)', () => {
    const d = open({ kind: 'person', index: 0 }, retired)
    type(screen.getByLabelText(copy.birthYearLabel), '1961')
    d.save()
    expect(d.draft().people[0].birthYear).toBe(1961)
    expect(d.draft().startCalendarYear, '[test setup]').toBe(2026)
    expect(d.draft().people[0].currentAge).toBe(65)
  })
})

describe('Social Security: the monthly figure and the claim AGE, shown back as entered', () => {
  it('the stored yearly figure shows as the monthly one (÷12), the stored claim age as itself, with its year echoed', () => {
    open({ kind: 'social-security', index: 0 }, withPerson(retired, 0, { pia: 36_000, socialSecurityClaimAge: 70 }))
    expect(screen.getByLabelText(copy.ssAmountLabel)).toHaveValue('3,000')
    expect(screen.getByLabelText(copy.ssClaimLabel)).toHaveValue('70')
    // 1960 + 70
    expect(screen.getByText(slots.ssClaimYear(2030))).toBeInTheDocument()
  })

  it('states the person’s full retirement age from the birth year, in years AND months off the cohort', () => {
    const on = open({ kind: 'social-security', index: 0 }, retired) // 1960: 67 (804 months)
    expect(on.dialog).toHaveTextContent(slots.fraEcho(804))
    cleanup()
    const off = open({ kind: 'social-security', index: 0 }, withPerson(retired, 0, { birthYear: 1959, currentAge: 67 }))
    expect(slots.fraEcho(802)).toBe('Your full retirement age is 66 years, 10 months.')
    expect(off.dialog).toHaveTextContent(slots.fraEcho(802))
  })

  it('hints the 62–70 claim window before an age is entered, then echoes its year once one lands', () => {
    open({ kind: 'social-security', index: 0 }, withPerson(retired, 0, { socialSecurityClaimAge: undefined }))
    expect(screen.getByText(slots.ssClaimWindow(62, 70))).toBeInTheDocument()
    type(screen.getByLabelText(copy.ssClaimLabel), '67')
    expect(screen.getByText(slots.ssClaimYear(2027))).toBeInTheDocument()
    expect(screen.queryByText(slots.ssClaimWindow(62, 70))).toBeNull()
  })

  it('a year typed where the age goes is never read back as a year: the 62–70 hint stays, and Save refuses it', () => {
    const d = open({ kind: 'social-security', index: 0 }, withPerson(retired, 0, { socialSecurityClaimAge: undefined }))
    type(screen.getByLabelText(copy.ssClaimLabel), '2030')
    expect(screen.getByText(slots.ssClaimWindow(62, 70))).toBeInTheDocument()
    expect(screen.queryByText(slots.ssClaimYear(1960 + 2030))).toBeNull()
    d.save()
    expect(screen.getByText(copy.errSsClaimWindow)).toBeInTheDocument()
    expect(d.draft().people[0].socialSecurityClaimAge).toBeUndefined()
  })
})

describe('working-year income (the §3b override source, never a salary echo)', () => {
  it('writes per person and ZEROES the retired member’s slot, so the stored pair has no hole', () => {
    const start: ScenarioDraft = { ...working, health: { ...working.health, workingYearInvestmentByPerson: undefined } }
    const d = open({ kind: 'work-invest', index: 0 }, start)
    fireEvent.click(screen.getByRole('radio', { name: copy.profileYes }))
    type(screen.getByLabelText(copy.workInvestmentAmountLabel), '30,000')
    d.save()
    expect(d.draft().health.workingYearInvestmentByPerson).toEqual([30_000, 0])
  })

  // His sit-down's note 24: a Yes or No first; the amount only under Yes.
  it('No stores 0, the answered none; a blank opens on neither choice, with no amount box', () => {
    const start: ScenarioDraft = { ...working, health: { ...working.health, workingYearInvestmentByPerson: undefined } }
    const d = open({ kind: 'work-invest', index: 0 }, start)
    expect(screen.getByRole('radio', { name: copy.profileYes })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: copy.profileNo })).not.toBeChecked()
    expect(screen.queryByLabelText(copy.workInvestmentAmountLabel)).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: copy.profileNo }))
    d.save()
    expect(d.draft().health.workingYearInvestmentByPerson).toEqual([0, 0])
  })

  it('a saved 0 reopens on No; Yes with the box left blank is refused, and the saved No stands', () => {
    const start: ScenarioDraft = { ...working, health: { ...working.health, workingYearInvestmentByPerson: [0, 0] } }
    const d = open({ kind: 'work-invest', index: 0 }, start)
    expect(screen.getByRole('radio', { name: copy.profileNo })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: copy.profileYes }))
    expect(screen.getByLabelText(copy.workInvestmentAmountLabel)).toHaveValue('')
    d.save()
    expect(screen.getByText(copy.errWorkInvestYesBlank)).toBeInTheDocument()
    expect(d.draft().health.workingYearInvestmentByPerson).toEqual([0, 0])
  })

  it('a saved figure reopens on Yes with its amount, and the line under it names who it counts for', () => {
    const start: ScenarioDraft = { ...working, health: { ...working.health, workingYearInvestmentByPerson: [1_200, 0] } }
    open({ kind: 'work-invest', index: 0 }, start)
    expect(screen.getByRole('radio', { name: copy.profileYes })).toBeChecked()
    expect(screen.getByLabelText(copy.workInvestmentAmountLabel)).toHaveValue('1,200')
  })
})

describe('the spending figure', () => {
  it('a figure in the month view is stored as the canonical YEARLY figure (×12)', () => {
    const start: ScenarioDraft = { ...retired, spendEntryPeriod: 'month' }
    const seed = livingFormFrom(start)
    const built = buildLiving(start, seed, { ...seed, entered: 7_000 })
    expect(built.ok && built.draft.annualSpendingReal).toBe(84_000)
  })
})

describe('the medical question inside Retirement expenses (his sit-down’s note 18)', () => {
  const hint = slots.oopHint(formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual), formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.federalAverageApproxAnnual))
  const box = () => screen.getByLabelText<HTMLInputElement>(/^Medical costs a (month|year)/)
  const monthly: ScenarioDraft = { ...retired, spendEntryPeriod: 'month', annualSpendingReal: 78_000, health: { ...retired.health, oopMedicalAnnual: undefined } }

  it('a spending figure with no medical answer saves, and the answer waits for it; 0 is an answer (note 34)', () => {
    const d = open({ kind: 'living' }, monthly)
    expect(screen.getByText(copy.oopAskInside)).toBeInTheDocument()
    type(screen.getByLabelText(copy.spendLabel), '7,000')
    d.save()
    expect(screen.queryByRole('alert')).toBeNull()
    expect([d.draft().annualSpendingReal, d.draft().health.oopMedicalAnnual]).toEqual([84_000, undefined])
    expect(missingRequiredFacts(d.draft()).map((m) => m.labelKey)).toEqual(['profileMedicalName'])
    cleanup()
    const again = open({ kind: 'living' }, d.draft())
    type(box(), '0')
    again.save()
    expect(again.draft().health.oopMedicalAnnual).toBe(0)
    expect(missingRequiredFacts(again.draft())).toEqual([])
  })

  it('the typical figure fills the box in the unit on screen: $250 a month is $3,000 a year, and its hint goes', () => {
    const d = open({ kind: 'living' }, monthly)
    expect(screen.getByText(hint)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: slots.oopUseTypical('250', true) }))
    expect(box()).toHaveValue('250')
    expect(box()).toHaveAccessibleDescription(expect.stringContaining(slots.budgetAmountIsYearly('3,000')))
    expect(screen.queryByText(hint)).toBeNull()
    d.save()
    expect(d.draft().health.oopMedicalAnnual).toBe(3_000)
    expect(d.draft().annualSpendingReal, 'inside the one figure, which stays').toBe(78_000)
  })

  // The review of note 18 (2026-12-20): a saved medical figure sits further down the drawer than the unit, so a tap on the
  // unit keeps its money; a figure typed here moves with the unit, as the spending's own digits do.
  it('a switch of the unit keeps the spending’s digits and a saved medical figure’s money; a medical figure typed here moves with it', () => {
    const start = { ...monthly, health: { ...monthly.health, oopMedicalAnnual: 3_000 } }
    const d = open({ kind: 'living' }, start)
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    expect(box()).toHaveValue('3,000')
    d.save()
    expect([d.draft().annualSpendingReal, d.draft().health.oopMedicalAnnual]).toEqual([6_500, 3_000])
    cleanup()
    open({ kind: 'living' }, start)
    type(box(), '300')
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    expect(box()).toHaveValue('300')
  })

  it('under a budget it goes on top of the lines, and a typed 0 answers what the plan was waiting for', () => {
    const blank = writeOopMedical(DEV_SEEDS.budget, undefined)
    expect(missingRequiredFacts(blank).map((m) => m.labelKey), '[non-vacuity] it is owed').toEqual(['profileMedicalName'])
    const d = open({ kind: 'living', section: 'medical' }, blank)
    expect(screen.getByText(copy.oopAskOnTop)).toBeInTheDocument()
    expect(screen.getByText(copy.oopHelpOnTop)).toBeInTheDocument()
    type(box(), '0')
    d.save()
    expect(d.draft().health.oopMedicalAnnual).toBe(0)
    expect(missingRequiredFacts(d.draft())).toEqual([])
  })

  it('the M > S note quotes both yearly figures, clears at M = S, and never blocks Save (the engine clamps)', () => {
    const d = open({ kind: 'living' }, { ...monthly, annualSpendingReal: 6_000 })
    const NOTE = /are more than all your spending/
    expect(screen.queryByText(NOTE)).toBeNull()
    type(box(), '550')
    expect(screen.getByText(slots.oopExceedsSpend('6,600', '6,000'))).toBeInTheDocument()
    type(box(), '500')
    expect(screen.queryByText(NOTE)).toBeNull()
    type(box(), '550')
    d.save()
    expect(d.draft().health.oopMedicalAnnual, 'kept as typed').toBe(6_600)
  })
})

describe('the home state (a changeable best guess)', () => {
  const STATE_ARMS = [copy.stateOptionNC, copy.stateOptionPA, copy.stateOptionFL, copy.stateOptionElsewhere]

  it('offers exactly NC, PA, FL and somewhere else, with nothing pre-selected', async () => {
    open({ kind: 'state' }, retired)
    const box = screen.getByRole('combobox', { name: copy.profileStateLabel })
    expect(box).toHaveTextContent(copy.profileNotAnswered)
    await userEvent.setup().click(box)
    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent?.trim())).toEqual(STATE_ARMS)
    for (const o of options) expect(o).not.toHaveAttribute('aria-selected', 'true')
  })

  it('a priced state is written; "somewhere else" persists an explicit elsewhere, never absence', async () => {
    for (const [label, state] of [
      [copy.stateOptionNC, 'NC'],
      [copy.stateOptionPA, 'PA'],
      [copy.stateOptionFL, 'FL'],
      [copy.stateOptionElsewhere, 'elsewhere'],
    ] as const) {
      const d = open({ kind: 'state' }, retired)
      expect(d.draft().retirementState, '[test setup] never asked').toBeUndefined()
      await pick(copy.profileStateLabel, label)
      d.save()
      expect(d.draft().retirementState).toBe(state)
      cleanup()
    }
  })

  it('an unanswered state blocks nothing and writes no silent default', () => {
    const d = open({ kind: 'state' }, retired)
    d.save()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(d.draft().retirementState).toBeUndefined()
  })

  it('a priced state flips the spend help to leave the state bill OUT; elsewhere or unanswered, that bill is counted in the figure', async () => {
    const priced = open({ kind: 'state' }, retired)
    await pick(copy.profileStateLabel, copy.stateOptionNC)
    priced.save()
    cleanup()
    open({ kind: 'living' }, priced.model)
    expect(screen.getByText(copy.spendLeaveOutFederalState)).toBeInTheDocument()
    expect(screen.queryByText(copy.spendCountState)).toBeNull()
    cleanup()
    for (const start of [{ ...retired, retirementState: 'elsewhere' } as const, retired]) {
      open({ kind: 'living' }, start)
      expect(screen.getByText(copy.spendLeaveOutFederal)).toBeInTheDocument()
      expect(screen.getByText(copy.spendCountState)).toBeInTheDocument()
      expect(screen.queryByText(copy.spendLeaveOutFederalState)).toBeNull()
      cleanup()
    }
  })
})

// The Tier 0 *The budget view never says what to leave out…*: the worksheet names the costs the run adds on top of its
// lines, the same facts as the one figure's help. Every sentence below is typed by hand.
describe('the budget’s leave-out list: what the tool adds on top never gets a line', () => {
  const budget = DEV_SEEDS.budget // a retired couple of 68 and 70 on a budget, $6,000 of out-of-pocket medical, no state picked
  const split = DEV_SEEDS.datesplit // two workers of 58 and 59 on a budget, $8,000 of out-of-pocket medical, no state picked
  const LEAD = 'Leave these out. B9 adds them:'
  const MEDICARE = 'Medicare premiums: Part B, Part D, Medigap, Medicare Advantage, and any income surcharge'
  const PRE_65 = 'Health premiums before 65. B9 asks for them on Goals.'
  const MEDICAL = copy.spendLeaveOutMedical
  const FEDERAL = 'Federal income tax'
  const PART_A = 'B9 doesn’t add dental, vision or Medicare Part A premiums. If you pay any, count them here.'
  const COUNT_STATE = 'B9 doesn’t work out your state’s income tax yet. If your state taxes retirement income, count that tax here.'
  const items = (dialog: HTMLElement) => [...dialog.querySelectorAll('[data-spend-leave-out] li')].map((li) => li.textContent)

  it('an unpriced or unanswered state: the costs to leave out, and the state’s tax is the one to keep as a line', () => {
    for (const start of [budget, { ...budget, retirementState: 'elsewhere' } as const]) {
      expect(start.budget?.length, '[test setup] a budget governs').toBeGreaterThan(0)
      const { dialog } = open({ kind: 'living' }, start)
      const block = dialog.querySelector('[data-budget-worksheet] [data-spend-leave-out="budget"]')
      expect(block?.querySelector('p')?.textContent).toBe(LEAD)
      // Both 65 or older: no under-65 premium is named, because that household is asked no such question.
      expect(items(dialog)).toEqual([MEDICARE, MEDICAL, FEDERAL])
      expect(within(dialog).getByText(PART_A)).toBeInTheDocument()
      expect(within(dialog).getByText(COUNT_STATE)).toBeInTheDocument()
      // Above the lines: the instruction comes before the boxes it governs.
      const firstLine = dialog.querySelector('[data-budget-line]')
      expect(firstLine, '[test setup] the seed has a line').not.toBeNull()
      expect(block!.compareDocumentPosition(firstLine!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      cleanup()
    }
  })

  it('someone under 65, or of an age not given yet: the health-plan premium joins the list; on the date route too', () => {
    const { dialog } = open({ kind: 'living' }, split)
    expect(items(dialog)).toEqual([MEDICARE, PRE_65, MEDICAL, FEDERAL])
    cleanup()
    // One of the retired couple at 64: the question is asked of that household, so the list names it.
    const one64 = withPerson(budget, 1, { birthYear: 1962, currentAge: 64 })
    expect(items(open({ kind: 'living' }, one64).dialog)).toEqual([MEDICARE, PRE_65, MEDICAL, FEDERAL])
  })

  it('a priced state: its tax joins the list, and no line asks to count it', () => {
    const { dialog } = open({ kind: 'living' }, { ...budget, retirementState: 'NC' })
    expect(items(dialog)).toEqual([MEDICARE, MEDICAL, 'Federal and state income tax'])
    expect(within(dialog).queryByText(/doesn’t work out your state’s income tax/)).toBeNull()
  })

  // The order setup asks in: the lines come before the Out-of-pocket medical card, so the readout's "carried
  // automatically" line is not there yet. The list still sends those costs to the card.
  it('with no out-of-pocket figure entered yet, the list still sends medical costs to their own question', () => {
    const { oopMedicalAnnual: _none, ...health } = budget.health
    const { dialog } = open({ kind: 'living' }, { ...budget, health })
    expect(dialog.querySelector('[data-budget-readout]')?.textContent, 'no carried line yet').not.toMatch(/a year of medical costs/)
    expect(items(dialog)).toContain(MEDICAL)
    cleanup()
    const entered = open({ kind: 'living' }, budget).dialog
    expect(entered.querySelector('[data-budget-readout]')?.textContent).toContain('B9 adds your $6,000 a year of medical costs. Don’t give them a line.')
  })

  it('the one figure’s face shows the same list under both boxes, read out with the amount box; its medical costs are counted, not sent to the card', () => {
    const { dialog } = open({ kind: 'living' }, withPerson(retired, 1, { birthYear: 1962, currentAge: 64 }))
    expect(items(dialog)).toEqual([MEDICARE, PRE_65, FEDERAL])
    expect(within(dialog).getByText(copy.spendCount).textContent).toContain('the medical costs you pay yourself')
    const help = dialog.querySelector('[data-spend-leave-out="one"]')!.parentElement!
    const box = within(dialog).getByLabelText(copy.spendLabel)
    expect(box.getAttribute('aria-describedby')?.split(' ')).toContain(help.id)
  })
})

describe('the Medicare extras: the standing line for an unanswered fork (after setup only)', () => {
  const fig = formatMoney(Math.round(medicareExtrasTypicalMonthly()))
  const { medicareExtrasByPerson: _answered, ...unanswered } = retired
  const section = (i: 0 | 1) => document.querySelector<HTMLElement>(`[data-extras-person="${i}"]`)!

  it('after setup, an unanswered fork names the funded typical in-sentence, and checks no arm on the reader’s behalf', () => {
    open({ kind: 'medicare' }, unanswered)
    for (const i of [0, 1] as const) {
      expect(within(section(i)).getByText(slots.medicareExtrasPanelStanding(fig))).toBeInTheDocument()
      for (const r of within(section(i)).getAllByRole('radio')) expect(r).not.toBeChecked()
    }
  })

  it('an answered fork carries no standing line (the picked state has its own voice)', () => {
    open({ kind: 'medicare' }, writeMedicareExtras(unanswered, 0, { kind: 'none' }))
    expect(within(section(0)).queryByText(slots.medicareExtrasPanelStanding(fig))).toBeNull()
    expect(within(section(1)).getByText(slots.medicareExtrasPanelStanding(fig)), '[test setup] the other person’s is still open').toBeInTheDocument()
  })

  it('in setup, the blank fork stays silent: mid-answer, never steered', () => {
    open({ kind: 'medicare' }, unanswered, { periodConfirmed: false, spendPeriodAnswered: false, markSpendPeriodAnswered: () => {} })
    expect(screen.queryByText(slots.medicareExtrasPanelStanding(fig))).toBeNull()
    for (const r of screen.getAllByRole('radio')) expect(r).not.toBeChecked()
  })
})

describe('the stepper’s Goals step asks the walk’s health and Medicare questions by the walk’s gates', () => {
  const goalsCards = (d: ScenarioDraft) => {
    const page = setupPage(d, 'goals')
    return page.kind === 'cards' ? page.view.cards.map((c) => c.id) : []
  }

  it('the Medicare card only with a member 64+, the health card until everyone is proven 65+', () => {
    const young = withPerson(withPerson(retired, 0, { currentAge: 63, birthYear: 1963 }), 1, { currentAge: 60, birthYear: 1966 })
    expect(goalsCards(young)).not.toContain('medicare')
    expect(goalsCards(young)).toContain('health')
    const near = withPerson(young, 0, { currentAge: 64, birthYear: 1962 })
    expect(goalsCards(near)).toContain('medicare')
    expect(goalsCards(retired), 'both 65+').not.toContain('health')
    expect(goalsCards(retired)).toContain('medicare')
  })
})
