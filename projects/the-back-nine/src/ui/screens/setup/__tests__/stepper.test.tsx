// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import { pinDay, pinSeedDay } from '@ui/__tests__/pinSeedClock'
import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryModel, type MemoryModel, type ScenarioDraft } from '@store/memoryModel'
import type { EngineClient } from '@store/engineClient'
import type { KeepStatus } from '@store/setupDraft'
import { clearVault, openVaultDb, writeVault } from '@store/db'
import { VAULT_DB_NAME } from '@shared/model'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import type { BalancesYear } from '../../../resultSave'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { Stepper } from '../Stepper'
import { SETUP_STEPS, setupNavLabel, setupTitle } from '../stepperView'
import { enteredAccountName } from '../../../workbench/tableRun'
import { WALK_HOUSEHOLDS } from './walkDrafts.fixture'

/**
 * The first-run stepper (Act 6 · RC14; `Stepper.tsx` over `stepperView.ts`), in jsdom over the store's own
 * `createMemoryModel` (start year 2026, its engine never reached). The plan's test scenarios:
 *  - A FRESH PLAN WALKS THE SIX STEPS TO COMPLETE WITH THE DRAFT THE WALK PRODUCED for the same answers, field by field, on
 *    two made-up households (one working, one retired). The expected drafts are the DELETED walk's own, recorded at RC14's
 *    base commit by driving the walk (`walkDrafts.fixture.ts`; DND 012), never built through the stepper's code;
 *  - Next and the step list always move (Briggsy, 2026-12-19); Complete opens the drawer of a wrong figure, and the last
 *    step lists every blank with its drawer;
 *  - the pre-made cards exist before any typing; a working household gets W and the money picture, a retired one does not;
 *  - THE SPENDING PERIOD'S PROVENANCE IN SETUP (`drawerSave.ts`'s header): on a fresh plan an ambiguous figure under the
 *    untapped month is asked its unit, as the walk's spend step asked; a tap (the already-checked month included) answers
 *    it for the session; the stepper's provenance (a vault, a dev seed) disarms it; a governing budget asks no unit;
 *  - the walk's flow laws, ported: a step change moves focus to the new step's title; Previous keeps every answer; Next
 *    reads the store's current draft; Complete runs every step's check (a step skipped by its chevron is checked too);
 *    the step nav yields (inert) while a drawer is open;
 *  - the stepper's own no-write seam (the walk's `noWriteSeam.test.tsx`, ported with its planted control; since 2026-12-19
 *    `IntakeApp` keeps the setup, in one place): every
 *    branch of setup, a refused Save, Previous, an account, an income stream and an abandon leave IndexedDB untouched,
 *    against the real store layer.
 */
afterEach(cleanup)

const nullClient = { runningInWorker: true, reset: () => {}, engine: {} } as unknown as EngineClient

function freshModel(start?: ScenarioDraft): MemoryModel {
  const model = createMemoryModel({
    client: nullClient,
    builders: { buildSpineParams: () => null, buildDateInput: () => null },
    mintSeed: () => 7,
    startCalendarYear: 2026,
  })
  if (start !== undefined) model.update(() => start)
  ;(model as { recompute: unknown }).recompute = vi.fn(async () => true)
  return model
}

function mount(model: MemoryModel, opts: { readonly periodConfirmed?: boolean; readonly askNames?: boolean; readonly keeping?: KeepStatus; readonly startAt?: string; readonly balancesYear?: BalancesYear } = {}) {
  const onComplete = vi.fn()
  const onCancelNewPlan = vi.fn()
  render(
    <Stepper
      model={model}
      periodConfirmed={opts.periodConfirmed ?? false}
      askNames={opts.askNames ?? false}
      onComplete={onComplete}
      onCancelNewPlan={onCancelNewPlan}
      {...(opts.keeping !== undefined ? { keeping: opts.keeping } : {})}
      {...(opts.startAt !== undefined ? { startAt: opts.startAt } : {})}
      {...(opts.balancesYear !== undefined ? { balancesYear: opts.balancesYear } : {})}
    />,
  )
  return { onComplete, onCancelNewPlan }
}

const card = (id: string) => document.querySelector<HTMLElement>(`[data-profile-card="${id}"]`)
const dialog = () => screen.getByRole('dialog')
// The page's title, read off the DOM: an open drawer is modal, so the page beneath leaves the accessibility tree.
const title = () => document.querySelector('main h1')?.textContent

/** Type as a person does: focus, the text, the blur that commits it. */
function type(label: string, text: string) {
  const field = within(dialog()).getByLabelText(label)
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
}

async function pick(label: string, option: string) {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  await user.click(within(dialog()).getByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: option }))
}

async function menu(button: string, ...items: readonly string[]) {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  await user.click(screen.getByRole('button', { name: button }))
  // fireEvent, as the tray's own test opens its nested menu: a submenu item under userEvent's pointer never selects in jsdom.
  for (const item of items) fireEvent.click(await screen.findByRole('menuitem', { name: item }))
  await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
}

const radio = (name: string) => act(() => fireEvent.click(within(dialog()).getByRole('radio', { name })))

async function open(id: string) {
  const c = card(id)
  expect(c, `[test setup] no card ${id} on "${title()}"`).not.toBeNull()
  act(() => fireEvent.click(c!))
  await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
}

async function save() {
  act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.profileDrawerSave })))
  await waitFor(() => expect(screen.queryByRole('dialog'), `the drawer refused: ${screen.queryByRole('dialog')?.textContent?.slice(0, 300)}`).toBeNull())
}

const next = () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupNext })))

async function names(you: string, spouse: string) {
  type(copy.setupNameYou, you)
  type(copy.setupNameSpouse, spouse)
  act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.setupNewPlanStart })))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

async function person(i: 0 | 1, born: string, sex: string, work: string, stop?: string) {
  await open(`person-${i}`)
  type(copy.birthYearLabel, born)
  await pick(copy.sexLegend, sex)
  await pick(copy.workStatusLegend, work)
  if (stop !== undefined) type(copy.stopAgeLabel, stop)
  await save()
}

async function socialSecurity(i: 0 | 1, monthly: string, age: string) {
  await open(`ss-${i}`)
  type(copy.ssAmountLabel, monthly)
  type(copy.ssClaimLabel, age)
  await save()
}

async function legs(stock: string, bond: string, cash: string) {
  type(copy.classifierStockPct, stock)
  type(copy.classifierBondPct, bond)
  type(copy.classifierCashPct, cash)
}

/** The draft with every fresh id set aside (random on both sides; the fixture's header). */
const noIds = (d: ScenarioDraft) => ({
  ...d,
  enteredAccounts: d.enteredAccounts.map(({ id: _id, ...rest }) => rest),
  budget: d.budget?.map(({ id: _id, ...rest }) => rest),
})

/** The plan with every balance dated today, as its drawer's Save dates one. */
const enteredToday = (d: ScenarioDraft): ScenarioDraft => ({ ...d, enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, balanceAsOf: currentEpochDay() })) })

describe('a fresh plan walks the six steps to Complete with the draft the walk produced', () => {
  it('the retired household (Pat and Lee, Pennsylvania): every answer through its card, Complete, field by field', async () => {
    const model = freshModel()
    const { onComplete } = mount(model, { askNames: true })
    expect(within(dialog()).getByRole('heading', { name: copy.setupNewPlanTitle })).toBeInTheDocument()
    await names('Pat', 'Lee')
    expect(title()).toBe(setupTitle('family'))
    await person(0, '1960', copy.sexFemale, copy.workStatusRetired, '62')
    await person(1, '1963', copy.sexMale, copy.workStatusRetired, '60')
    await open('state')
    await pick(copy.profileStateLabel, copy.stateOptionPA)
    await save()
    next()
    expect(title()).toBe(setupTitle('income'))
    await socialSecurity(0, '2,400', '70')
    await socialSecurity(1, '1,800', '67')
    await menu(copy.profileAddIncome, copy.incomeTypePension)
    await pick(copy.incomeOwnerLegend, 'Lee')
    radio(copy.periodYear) // a new pension starts by the month; the walk this must match took the year's figure
    type(copy.incomeAmountLabel, '18,000')
    await pick(copy.incomeTimingLegend, copy.incomeTimingLater)
    type(copy.incomeStartAgeLabel, '70')
    await pick(copy.incomeColaLegend, copy.incomeColaNominal)
    type(copy.incomeSurvivorLabel, '50')
    await save()
    next()
    expect(title()).toBe(setupTitle('savings'))
    expect(screen.getByText(copy.profileSavingsNoneWorking), 'a retired household’s Savings holds one line').toBeInTheDocument()
    expect(document.querySelectorAll('[data-profile-card]')).toHaveLength(0)
    next()
    expect(title()).toBe(setupTitle('net-worth'))
    await menu(copy.profileAddAccount, copy.investBucketPretax, copy.kindTraditionalIra)
    type(copy.accountValueLabel, '800,000')
    await legs('60', '35', '5')
    await save()
    await menu(copy.profileAddAccount, copy.kindBrokerage)
    await pick(copy.profileOwnerLabel, 'Lee')
    type(copy.accountValueLabel, '250,000')
    type(copy.accountBasisLabel, '180,000')
    await legs('70', '25', '5')
    await save()
    next()
    expect(title()).toBe(setupTitle('expenses'))
    expect(card('working-cost'), 'no W for a retired household').toBeNull()
    await open('living')
    type(copy.spendLabel, '7,500')
    radio(copy.periodMonth) // the explicit answer on the already-checked month (the walk's tap)
    type(copy.oopLabelMonth, '300') // asked in the spending's unit: $3,600 a year
    await save()
    next()
    expect(title()).toBe(setupTitle('goals'))
    expect(card('money-picture'), 'no money picture for a retired household').toBeNull()
    await open('health')
    await pick(copy.healthPricesAverageLabel, copy.healthPricesOwn)
    type(copy.enrolledPremiumLabel, '1,100')
    type(copy.slcspLabel, '950')
    await save()
    await open('medicare')
    act(() => fireEvent.click(document.querySelector<HTMLElement>('[data-extras-person="0"] input[value="typical"]')!))
    act(() => fireEvent.click(document.querySelector<HTMLElement>('[data-extras-person="1"] input[value="none"]')!))
    type(slots.irmaaSeedLabel(2024), '120,000')
    type(slots.irmaaSeedLabel(2025), '115,000')
    await save()
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupComplete })))
    expect(onComplete).toHaveBeenCalledTimes(1)
    // Each balance is dated the day it was entered (schema version 29), which the walk's fixture predates.
    expect(noIds(model.getSnapshot().draft)).toEqual(noIds(enteredToday({ ...WALK_HOUSEHOLDS.retired, health: { ...WALK_HOUSEHOLDS.retired.health, oopMedicalAnnual: 3_600 } })))
  }, 60_000)

  it('the working household (Alex working, Sam retired, North Carolina): W on Expenses, the money picture on Goals, Complete, field by field', async () => {
    const model = freshModel()
    const { onComplete } = mount(model, { askNames: true })
    await names('Alex', 'Sam')
    await person(0, '1968', copy.sexMale, copy.workStatusWorking)
    await person(1, '1965', copy.sexFemale, copy.workStatusRetired, '58')
    await open('state')
    await pick(copy.profileStateLabel, copy.stateOptionNC)
    await save()
    next()
    // The pre-made cards: a salary for the one who works, Social Security for both, investment income while working.
    for (const id of ['salary-0', 'ss-0', 'ss-1', 'invest-0']) expect(card(id), id).not.toBeNull()
    expect(card('salary-1'), 'no salary card for the retired one').toBeNull()
    await open('salary-0')
    type(copy.salaryLabel, '150,000')
    await save()
    await socialSecurity(0, '3,000', '67')
    await socialSecurity(1, '1,500', '67')
    await open('invest-0')
    fireEvent.click(screen.getByRole('radio', { name: copy.profileYes }))
    type(copy.workInvestmentAmountLabel, '5,000')
    await save()
    next()
    // Savings: one 401(k) card pre-made for the one who works, opening a new account for him.
    expect(card('new-account-0')).toHaveTextContent(slots.workbenchAccountOf('Alex’s', copy.kind401k).replace(/^a/, 'A'))
    expect(card('new-account-1')).toBeNull()
    // The Savings drawer asks what goes in and into which account; the balance and mix come on Net Worth (note 27).
    await open('new-account-0')
    expect(within(dialog()).queryByLabelText(copy.accountValueLabel), 'no balance box on Savings').toBeNull()
    expect(within(dialog()).getByText(copy.accountBalanceOnNetWorth)).toBeInTheDocument()
    type(copy.accountContributionLabel, '23,000')
    type(copy.accountMatchLabel, '6,000')
    await save()
    expect(card('new-account-0'), 'the pre-made card gives way to the account').toBeNull()
    expect(card('account-0')).not.toBeNull()
    next()
    expect(title()).toBe(setupTitle('net-worth'))
    expect(card('account-0')).toHaveTextContent(copy.profileNotAnswered)
    await open('account-0')
    type(copy.accountValueLabel, '600,000')
    await legs('80', '20', '0')
    await save()
    next()
    expect(title()).toBe(setupTitle('expenses'))
    await open('living')
    type(copy.spendLabel, '96,000')
    radio(copy.periodYear)
    type(copy.oopLabelYear, '3,000')
    await save()
    await open('working-cost')
    expect(within(dialog()).queryByRole('radio', { name: copy.workingLedgerLeftOverSaved }), 'the W question alone on Expenses').toBeNull()
    radio(copy.periodYear)
    type(copy.workingCostSpendLabel, '84,000')
    type(copy.workingCostPremiumsLabel, '6,000')
    await save()
    next()
    expect(title()).toBe(setupTitle('goals'))
    await open('health')
    await pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    type(copy.enrolledPremiumLabel, '900')
    type(copy.slcspLabel, '800')
    radio(copy.employerCoverageCovered)
    await save()
    expect(card('medicare'), 'nobody near Medicare: the walk asked no Medicare step').toBeNull()
    await open('money-picture')
    radio(copy.workingLedgerLeftOverSaved)
    await save()
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupComplete })))
    expect(onComplete).toHaveBeenCalledTimes(1)
    // The walk asked one figure; the card asks two and stores their sum, so the draft differs by the premiums alone.
    const w = WALK_HOUSEHOLDS.working.workingYearCost
    if (w?.kind !== 'entered') throw new Error('[fixture] the walk stored a typed figure')
    // Each balance is dated the day it was entered (schema version 29), which the walk's fixture predates.
    expect(noIds(model.getSnapshot().draft)).toEqual(noIds(enteredToday({ ...WALK_HOUSEHOLDS.working, workingYearCost: { ...w, premiumsReal: 6_000 } })))
  }, 60_000)
})

describe('Next always moves; Complete checks for wrong figures', () => {
  const { workingYearCost: _w, workingYearLeftOver: _l, ...noW } = DEV_SEEDS.date
  // Every question setup asks answered, but where the money left over goes.
  const ANSWERED: ScenarioDraft = { ...DEV_SEEDS.datenc, health: { ...DEV_SEEDS.datenc.health, oopMedicalAnnual: 4_000 } }
  // A step's own button: "Expenses while you work", a still-needed name, holds the word too (his sit-down's note 23).
  const step = (page: string) => {
    const hits = screen.getAllByRole('button', { name: new RegExp(page) }).filter((b) => b.hasAttribute('data-setup-step-state'))
    expect(hits, `one step button named ${page}`).toHaveLength(1)
    return hits[0]!
  }
  const box = () => document.querySelector<HTMLElement>('[data-setup-missing]')

  it('an untouched plan walks to the last step with Next, and the last step lists every blank by its step', () => {
    mount(freshModel())
    for (let i = 0; i < 5; i += 1) next()
    expect(title()).toBe(setupTitle('goals'))
    const family = document.querySelector('[data-setup-missing-step="family"]')!
    for (const whose of [copy.personYouMid, copy.personSpouseMid]) expect(family).toHaveTextContent(slots.missingFactOf(copy.birthYearLabel, whose))
    expect(document.querySelector('[data-setup-missing-step="expenses"]')).toHaveTextContent(copy.profileKindLiving)
    expect(box()).toHaveTextContent(copy.setupMissingMore)
  })

  it('a blank working-year cost stops neither Next, the step list nor Complete: it is on the list, and its name opens its drawer over the last step', async () => {
    const { onComplete } = mount(freshModel(noW))
    act(() => fireEvent.click(step('Goals')))
    expect(title()).toBe(setupTitle('goals'))
    expect(step(copy.shellPageExpenses), 'the step that owes it takes no ✓').toHaveAttribute('data-setup-step-state', 'passed')
    expect(box()).toHaveTextContent(copy.setupMissingUntil)
    act(() => fireEvent.click(within(box()!).getByRole('button', { name: copy.profileWorkingCostName })))
    await waitFor(() => expect(screen.getByRole('dialog', { name: copy.profileWorkingCostName })).toBeInTheDocument())
    expect(title(), 'the drawer opens over the list, so closing it comes back to it').toBe(setupTitle('goals'))
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupComplete })))
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  // His sit-down's note 27, end to end: a 401(k) made on Savings with a deposit and no balance.
  it('a 401(k) made on Savings with no balance: Complete still opens the plan, the list names its balance under Net Worth, and that door asks it', async () => {
    const { enteredAccounts: _a, ...noAccounts } = DEV_SEEDS.date
    const model = freshModel({ ...noAccounts, enteredAccounts: [] })
    const { onComplete } = mount(model, { startAt: 'savings' })
    expect(title()).toBe(slots.setupStepTitle(3, copy.shellPageSavings))
    await open('new-account-0')
    type(copy.accountContributionLabel, '20,000')
    await save()
    const saved = model.getSnapshot().draft.enteredAccounts
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ kind: '401k', ownerIndex: 0, annualContribution: 20_000 })
    expect(saved[0]!.valueToday, 'the balance is owed, never $0').toBeUndefined()
    act(() => fireEvent.click(step('Goals')))
    expect(step(copy.shellPageSavings), 'Savings owes nothing of the account’s own: its ✓').toHaveAttribute('data-setup-step-state', 'done')
    expect(step(copy.shellPageNetWorth), 'Net Worth owes the balance: no ✓').toHaveAttribute('data-setup-step-state', 'passed')
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupComplete })))
    expect(onComplete, 'an owed balance never stops Complete').toHaveBeenCalledTimes(1)
    const netWorth = document.querySelector<HTMLElement>('[data-setup-missing-step="net-worth"]')!
    expect(netWorth).toHaveTextContent(slots.setupStepTitle(4, copy.shellPageNetWorth))
    const named = slots.missingFactOf(copy.accountValueLabel, enteredAccountName(model.getSnapshot().draft, saved[0]!))
    const balance = within(netWorth).getByRole('button', { name: named })
    expect(document.querySelector('[data-setup-missing-step="savings"]'), 'nothing listed under Savings').toBeNull()
    act(() => fireEvent.click(balance))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
    expect(within(dialog()).getByLabelText(copy.accountValueLabel), 'the Net Worth drawer asks the balance').toBeInTheDocument()
    // Saved still blank, it closes and stays owed (his sit-down's note 36): the list goes on naming it.
    await save()
    expect(model.getSnapshot().draft.enteredAccounts[0]!.valueToday, 'nothing written').toBeUndefined()
    act(() => fireEvent.click(within(document.querySelector<HTMLElement>('[data-setup-missing-step="net-worth"]')!).getByRole('button', { name: named })))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
    type(copy.accountValueLabel, '250,000')
    await save()
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ valueToday: 250_000, annualContribution: 20_000 })
    expect(document.querySelector('[data-setup-missing-step="net-worth"]'), 'the balance is in').not.toHaveTextContent(copy.accountValueLabel)
  })

  it('a step he comes back to names what it still owes; a step he has not touched doesn’t nag', () => {
    mount(freshModel(noW))
    for (let i = 0; i < 4; i += 1) next()
    expect(title()).toBe(setupTitle('expenses'))
    expect(box()).toBeNull()
    next()
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupPrevious })))
    expect(box()).toHaveTextContent(copy.setupStepMissing)
    expect(box()).toHaveTextContent(copy.profileWorkingCostName)
  })

  // His sit-down's note 35: he couldn't tell whether he was done.
  it('the step he is on takes its ✓ the moment it owes nothing, Goals included, and the last step says B9 has what it needs', () => {
    mount(freshModel(ANSWERED))
    expect(step(copy.shellPageFamily)).toHaveAttribute('data-setup-step-state', 'done')
    expect(step(copy.shellPageFamily)).toHaveAttribute('aria-current', 'step')
    expect(step(copy.shellPageIncome), 'a step ahead takes none').toHaveAttribute('data-setup-step-state', 'next')
    for (let i = 0; i < 5; i += 1) next()
    expect(step(copy.shellPageGoals)).toHaveAttribute('data-setup-step-state', 'done')
    expect(box()).toHaveTextContent(copy.setupNothingMissing)
    expect(within(box()!).getByRole('button', { name: copy.profileRowGoesToSavings }), 'his choice, still open').toBeInTheDocument()
  })

  it('the left-over question’s button opens the money card’s drawer over the last step', async () => {
    mount(freshModel(ANSWERED), { startAt: 'goals' })
    act(() => fireEvent.click(within(box()!).getByRole('button', { name: copy.profileRowGoesToSavings })))
    await waitFor(() => expect(screen.getByRole('dialog', { name: copy.profileMoneyPictureName })).toBeInTheDocument())
    expect(title()).toBe(setupTitle('goals'))
  })

  it('no home state: Family takes no ✓ and names it; choosing it from the last step’s list ends the wait', async () => {
    mount(freshModel({ ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 4_000 } }))
    expect(step(copy.shellPageFamily)).toHaveAttribute('data-setup-step-state', 'current')
    expect(within(box()!).getByRole('button', { name: copy.profileKindHomeState })).toBeInTheDocument()
    for (let i = 0; i < 5; i += 1) next()
    expect(box()).toHaveTextContent(copy.setupStateOpenNote)
    expect(box()).not.toHaveTextContent(copy.setupNothingMissing)
    act(() => fireEvent.click(within(box()!).getByRole('button', { name: copy.profileKindHomeState })))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
    await pick(copy.profileStateLabel, copy.stateOptionNC)
    await save()
    expect(box()).toHaveTextContent(copy.setupNothingMissing)
    expect(step(copy.shellPageFamily)).toHaveAttribute('data-setup-step-state', 'done')
  })

  it('a state chosen late puts the working-year cost out of date: Expenses drops its ✓, and the box names it, never "B9 has what it needs"', async () => {
    mount(freshModel({ ...DEV_SEEDS.date, retirementState: 'NC' }))
    for (let i = 0; i < 5; i += 1) next()
    expect(step(copy.shellPageExpenses)).toHaveAttribute('data-setup-step-state', 'passed')
    expect(box()).toHaveTextContent(copy.answerNoSynthesis)
    expect(box()).not.toHaveTextContent(copy.setupNothingMissing)
    // The card is named, and its door opens it at the refusal, over the last step.
    act(() => fireEvent.click(within(box()!).getByRole('button', { name: copy.profileWorkingCostName })))
    await waitFor(() => expect(screen.getByRole('dialog', { name: copy.profileWorkingCostName })).toBeInTheDocument())
    expect(within(dialog()).getAllByRole('alert').length, 'its refusal shows at once').toBeGreaterThan(0)
    expect(title()).toBe(setupTitle('goals'))
  })

  it('with Family skipped, no step past it takes a ✓', () => {
    mount(freshModel())
    for (let i = 0; i < 5; i += 1) next()
    for (const s of SETUP_STEPS.slice(0, 5)) expect(step(setupNavLabel(s)), s).toHaveAttribute('data-setup-step-state', 'passed')
    expect(step(copy.shellPageGoals)).toHaveAttribute('data-setup-step-state', 'current')
  })

  it('one saved card and the step names what it still needs, before he presses Next; an untouched step names nothing', async () => {
    mount(freshModel())
    expect(box()).toBeNull()
    await open('person-0')
    type(copy.birthYearLabel, '1968')
    await save()
    expect(title(), 'still on Family').toBe(setupTitle('family'))
    expect(box()).toHaveTextContent(copy.setupStepMissing)
    expect(box()).toHaveTextContent(slots.missingFactOf(copy.workStatusLegend, copy.personYouMid))
    next()
    expect(title(), 'Next still moves').toBe(setupTitle('income'))
    expect(box(), 'nothing saved here yet').toBeNull()
  })

  it('a drawer closed without a Save starts no list', async () => {
    mount(freshModel())
    await open('person-0')
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(box()).toBeNull()
  })

  it('a wrong figure still stops Complete: it lands on the step, with the drawer open at the refusal', async () => {
    const model = freshModel({ ...DEV_SEEDS.retired, annualSpendingReal: 480_000, spendEntryPeriod: 'month', budget: undefined })
    const { onComplete } = mount(model)
    for (let i = 0; i < 5; i += 1) next()
    expect(title(), 'Next moved past it').toBe(setupTitle('goals'))
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupComplete })))
    expect(title()).toBe(setupTitle('expenses'))
    await waitFor(() => expect(screen.getByRole('dialog', { name: copy.profileKindLiving })).toBeInTheDocument())
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(copy.periodConfirmPrompt)
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('opens on the step it is given (a setup picked up), and on the first for one it doesn’t know', () => {
    mount(freshModel(DEV_SEEDS.retired), { startAt: 'net-worth' })
    expect(title()).toBe(setupTitle('net-worth'))
    cleanup()
    mount(freshModel(DEV_SEEDS.retired), { startAt: 'gone' })
    expect(title()).toBe(setupTitle('family'))
  })

  it('Net Worth offers the balances drawer on a saved plan’s re-walk, where an account’s own drawer may send him to it, and not in a setup never saved', () => {
    mount(freshModel(DEV_SEEDS.retired), { startAt: 'net-worth' })
    expect(screen.queryByRole('button', { name: copy.profileNetWorthBalancesCta })).toBeNull()
    // Nor does setup ask what investing costs: the own-rates drawer is never in it.
    expect(screen.queryByRole('button', { name: copy.ownCostsAskLink })).toBeNull()
    cleanup()
    mount(freshModel(DEV_SEEDS.retired), { startAt: 'net-worth', balancesYear: { year: 2026, enteredNow: false } })
    expect(screen.getByRole('button', { name: copy.profileNetWorthBalancesCta })).toBeInTheDocument()
    // With no accounts there is a balance to enter nowhere, but a plan behind the calendar still moves there.
    for (const [first, shown] of [[2026, false], [2025, true]] as const) {
      cleanup()
      mount(freshModel({ ...DEV_SEEDS.retired, startCalendarYear: first, enteredAccounts: [] }), { startAt: 'net-worth', balancesYear: { year: first, enteredNow: false } })
      expect(screen.queryByRole('button', { name: copy.profileNetWorthBalancesCta }) !== null, String(first)).toBe(shown)
    }
  })

  it('a stop age reached since the plan’s first year moves a setup never saved, and never a saved plan walked again', async () => {
    pinDay(Date.UTC(2027, 0, 4) / 86_400_000)
    try {
      const d = DEV_SEEDS.retired
      const reached = 2027 - d.people[0].birthYear!
      const stopAt = async (balancesYear?: BalancesYear) => {
        const model = freshModel(d)
        mount(model, { startAt: 'family', ...(balancesYear !== undefined ? { balancesYear } : {}) })
        await open('person-0')
        type(copy.stopAgeLabel, String(reached))
        act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.profileDrawerSave })))
        return model.getSnapshot().draft
      }
      const saved = await stopAt({ year: 2026, enteredNow: false })
      expect([saved.startCalendarYear, saved.people[0].retirementAge]).toEqual([2026, d.people[0].retirementAge])
      expect(within(dialog()).getByText(slots.passedYearMoveFirst(2026, 2027, true))).toBeInTheDocument()
      cleanup()
      const never = await stopAt()
      expect([never.startCalendarYear, never.people[0].retirementAge]).toEqual([2027, reached])
    } finally {
      pinSeedDay()
    }
  })

  it('the line beside Next says what the browser holds, and nothing once a plan is saved', () => {
    const line = () => document.querySelector('[data-setup-keeping]')
    for (const [keeping, words] of [
      ['kept', copy.setupKept],
      ['failed', copy.setupKeepFailed],
      ['elsewhere', copy.setupKeepElsewhere],
    ] as const) {
      mount(freshModel(DEV_SEEDS.retired), { keeping })
      expect(line()).toHaveTextContent(words)
      cleanup()
    }
    mount(freshModel(DEV_SEEDS.retired))
    expect(line()).toBeNull()
  })

  it('a step change moves focus to the new step’s title; Previous keeps every answer', async () => {
    const model = freshModel(DEV_SEEDS.retired)
    mount(model)
    const before = model.getSnapshot().draft
    next()
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
    expect(title()).toBe(setupTitle('income'))
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupPrevious })))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: setupTitle('family') })).toHaveFocus())
    expect(model.getSnapshot().draft).toBe(before)
  })

  it('while a drawer is open the step nav yields: inert, out of reach', async () => {
    mount(freshModel(DEV_SEEDS.retired))
    const nav = document.querySelector<HTMLElement>('[data-setup-nav]')!
    expect(nav).not.toHaveAttribute('inert')
    await open('person-0')
    expect(nav).toHaveAttribute('inert')
  })
})

describe('the spending period in setup (the walk’s force-confirm, kept)', () => {
  // The medical question answered: these arms are about the spending figure's unit alone.
  const RETIRED: ScenarioDraft = { ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 0 } }
  it('a fresh plan: a figure in the ambiguous band under the untapped month is asked its unit; the tap answers it', async () => {
    const model = freshModel(RETIRED)
    model.update((d) => ({ ...d, annualSpendingReal: undefined, spendEntryPeriod: 'month', budget: undefined }))
    mount(model)
    for (let i = 0; i < 4; i += 1) next()
    await open('living')
    type(copy.spendLabel, '30,000')
    act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.profileDrawerSave })))
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(copy.periodConfirmPrompt)
    expect(model.getSnapshot().draft.annualSpendingReal, 'nothing refused reached the plan').toBeUndefined()
    radio(copy.periodMonth)
    await save()
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(360_000)
    // Answered for the session: a later figure in the same unit is not asked again, and Next passes.
    await open('living')
    type(copy.spendLabel, '9,500')
    await save()
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(114_000)
    next()
    expect(title()).toBe(setupTitle('goals'))
  })

  it('an unambiguous figure saves on the untapped month unasked (the walk’s floor)', async () => {
    const model = freshModel(RETIRED)
    model.update((d) => ({ ...d, annualSpendingReal: undefined, spendEntryPeriod: 'month', budget: undefined }))
    mount(model)
    for (let i = 0; i < 4; i += 1) next()
    await open('living')
    type(copy.spendLabel, '5,000')
    await save()
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(60_000)
  })

  it('the stepper’s provenance (a vault or a dev seed answered it before) asks nothing over a figure the gate would have asked', async () => {
    // $78,000 shown as a year's figure: past the floor in its unit, so the road that saved it asked its unit.
    const model = freshModel({ ...RETIRED, spendEntryPeriod: 'year' })
    mount(model, { periodConfirmed: true })
    for (let i = 0; i < 4; i += 1) next()
    await open('living')
    type(copy.spendLabel, '9,000')
    await save()
    expect(model.getSnapshot().draft).toMatchObject({ annualSpendingReal: 9_000, spendEntryPeriod: 'year' })
  })

  // Milestone 3's review, round 2: a figure under the floor in its shown unit was never asked, so provenance over it
  // vouches for no unit (`periodGateTrips`).
  it('provenance over a figure never asked (6,500 under the month): a figure past the floor is asked its unit', async () => {
    const model = freshModel(RETIRED)
    mount(model, { periodConfirmed: true })
    for (let i = 0; i < 4; i += 1) next()
    await open('living')
    type(copy.spendLabel, '30,000')
    act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.profileDrawerSave })))
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(copy.periodConfirmPrompt)
    expect(model.getSnapshot().draft.annualSpendingReal, 'nothing refused reached the plan').toBe(78_000)
  })

  it('a governing budget asks no unit (its lines are yearly figures)', async () => {
    const model = freshModel(DEV_SEEDS.budget)
    mount(model)
    for (let i = 0; i < 4; i += 1) next()
    next()
    expect(title()).toBe(setupTitle('goals'))
  })
})

describe('Start a new plan', () => {
  it('the names drawer opens first; Start writes the two names as the Family drawer does; Cancel goes back', async () => {
    const model = freshModel()
    const { onCancelNewPlan } = mount(model, { askNames: true })
    await names('  Jordan ', 'Riley')
    const people = model.getSnapshot().draft.people
    expect([people[0].name, people[1]!.name]).toEqual(['Jordan', 'Riley'])
    expect(onCancelNewPlan).not.toHaveBeenCalled()
    cleanup()
    const again = mount(freshModel(), { askNames: true })
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    await waitFor(() => expect(again.onCancelNewPlan).toHaveBeenCalledTimes(1))
  })
})

describe('the stepper itself writes nothing: keeping the setup is IntakeApp’s one subscription (against the REAL store layer)', () => {
  const databaseNames = async () => (await indexedDB.databases()).map((d) => d.name ?? '<unnamed>')

  // The walk's `noWriteSeam.test.tsx` control, ported: a probe that could never see a write would be vacuously green.
  it('PLANTED CONTROL: a real write through db.ts IS detected by the probe (non-vacuous)', async () => {
    expect(await databaseNames()).toEqual([])
    const db = await openVaultDb()
    const bytes = (n: number) => new Uint8Array([n, n, n])
    await writeVault(db, {
      model: { iv: bytes(1), ciphertext: bytes(2) },
      passphraseWrap: { salt: bytes(3), iv: bytes(4), wrappedDataKey: bytes(5) },
      recoveryWrap: { salt: bytes(6), iv: bytes(7), wrappedDataKey: bytes(8) },
    })
    expect(await databaseNames()).not.toEqual([]) // the probe CAN fail
    await clearVault(db)
    db.close()
    // Back to the no-write baseline for the real arm below (fake-indexeddb is one global per process).
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(VAULT_DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error as Error)
    })
    expect(await databaseNames()).toEqual([])
  })

  it('names, a refused Save, Previous, an account, an income stream and an abandon leave IndexedDB untouched', async () => {
    expect(await databaseNames()).toEqual([])
    const model = freshModel()
    mount(model, { askNames: true })
    await names('Pat', 'Lee')
    await open('person-0')
    type(copy.birthYearLabel, '1960')
    await pick(copy.workStatusLegend, copy.workStatusRetired)
    type(copy.stopAgeLabel, '70') // in the future: refused
    act(() => fireEvent.click(within(dialog()).getByRole('button', { name: copy.profileDrawerSave })))
    expect(within(dialog()).getByRole('alert')).toBeInTheDocument()
    expect(await databaseNames()).toEqual([])
    type(copy.stopAgeLabel, '62')
    await save()
    next()
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.setupPrevious })))
    next()
    await menu(copy.profileAddIncome, copy.incomeTypePension)
    type(copy.incomeAmountLabelMonth, '2,500')
    await pick(copy.incomeTimingLegend, slots.incomeTimingNow(model.getSnapshot().draft.startCalendarYear))
    await pick(copy.incomeColaLegend, copy.incomeColaReal)
    type(copy.incomeSurvivorLabel, '50')
    await save()
    expect(model.getSnapshot().draft.incomeStreams).toHaveLength(1)
    next()
    next()
    await menu(copy.profileAddAccount, copy.investBucketRoth, copy.kindRothIra)
    type(copy.accountValueLabel, '250,000')
    await save()
    expect(model.getSnapshot().draft.enteredAccounts).toHaveLength(1)
    expect(await databaseNames()).toEqual([])
    cleanup() // the abandon
    expect(await databaseNames()).toEqual([])
  }, 60_000)
})

describe('a re-walk of a saved plan reads the balances’ year handed down (gap 5, R15 and R17; the gift half’s review, round 2)', () => {
  it('the Income step’s gift card and its drawer follow the frame, never the draft’s own load-time stamp', async () => {
    const d0 = DEV_SEEDS.dateinherit
    const item = d0.oneTimeInflows![0]!
    expect(item.year, '[test setup] the gift falls after the plan’s first year').toBeGreaterThan(d0.startCalendarYear)
    // Loaded from a save in the plan's first year (the draft's stamp); re-saved in the gift's own year this session.
    const model = freshModel({ ...d0, savedAt: Math.floor(Date.UTC(d0.startCalendarYear, 6, 1) / 86_400_000) })
    render(<Stepper model={model} periodConfirmed askNames={false} onComplete={vi.fn()} balancesYear={{ year: item.year, enteredNow: false }} />)
    next()
    expect(title()).toBe(setupTitle('income'))
    // MUTANT: setupPage(draft, step) without the frame (Stepper's page): the note goes missing: this reds.
    expect(card('one-time-0')).toHaveTextContent(slots.oneTimeFlagSaved(item.year))
    // MUTANT: host.render without the frame (Stepper's drawer host): R17 is never asked of the gift's year: this reds.
    await open('one-time-0')
    expect(within(dialog()).getByRole('group', { name: slots.oneTimeArrivedLegend(item.year) })).toBeInTheDocument()
  })
})

describe('the Expenses step opens the same Living drawer, its spending style section included (the reacting-spending plan’s U6, R17)', () => {
  it('a fresh plan’s Living drawer shows the style choice with keeps pace with inflation chosen, and its Save writes no style', async () => {
    const model = freshModel()
    mount(model)
    for (let i = 0; i < 4; i += 1) next()
    expect(title()).toBe(setupTitle('expenses'))
    expect(card('living'), 'the Living card names the style').toHaveTextContent(copy.spendStyleNone)
    await open('living')
    // One line until he asks, in setup as in Profile (his sit-down's note 41).
    expect(within(dialog()).queryByRole('group', { name: copy.spendStyleLegend })).toBeNull()
    fireEvent.click(within(dialog()).getByRole('button', { name: copy.spendStyleChangeName }))
    const style = within(dialog()).getByRole('group', { name: copy.spendStyleLegend })
    expect(within(style).getByRole('radio', { name: copy.spendStyleNone })).toBeChecked()
    expect(within(style).getByRole('radio', { name: copy.spendStyleGuardrails })).not.toBeChecked()
    expect(within(style).getByRole('radio', { name: copy.spendStyleFloorCeiling })).not.toBeChecked()
    type(copy.spendLabel, '80,000')
    radio(copy.periodYear)
    type(copy.oopLabelYear, '0')
    await save()
    expect('spendingStyle' in model.getSnapshot().draft).toBe(false)
    expect('holdFigureReal' in model.getSnapshot().draft).toBe(false)
  })
})
