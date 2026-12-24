// @vitest-environment jsdom
/**
 * The still-needed line's doors (the register's *The still-needed line names a fact and opens no door to it…*). Where a
 * plan owes a fact, each name in "Still needed: …" opens the drawer that fact is typed in. Held here:
 * - the door line's words are the plain line's, name for name (insight 111: one producer, so the two never drift);
 * - every fact the household can still enter has a door, the same list the stepper's fact table holds;
 * - each door opens a drawer whose form holds that fact (insight 206: a door is read by where it lands);
 * - a read-only tab and a fact the tool cannot carry get no door (insight 100, insight 109).
 * And, from the build's review: "Add an account" opens a NEW account, never an entered one; the one fact no drawer
 * answers (an inherited IRA's last year) stays plain; a name more than one record owes says whose in its spoken name;
 * the dot after a name rides inside its button, hidden from that name.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { buildDateInput, buildSpineParams, missingRequiredFacts, type MissingFact } from '@intake/intakeMap'
import { writeOopMedical } from '@intake/steps'
import { budgetReadout } from '@intake/budgetForm'
import { validateBudgetItems } from '@budget/budgetModel'
import { missingFactLines } from '@intake/missingFacts'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { copy, slots, type CopyKey } from '../copy'
import { everyMissingFact, FACT_DOOR_KEYS, missingFactsView, stillNeededText, type MissingFactsView } from '../missingFactDoors'
import { MissingFactLines } from '../screens/MissingFactLines'
import { DrawerFor } from '../screens/profile/drawerHost'
import { expensesView, extrasValue, type DrawerTarget } from '../screens/profile/profileView'
import { FACT_STEP_KEYS, SETUP_STEPS, stepOwesFacts } from '../screens/setup/stepperView'
import { profileStore } from '../screens/profile/__tests__/profileStore'
import { enteredAccountName } from '../workbench/tableRun'

afterEach(cleanup)

const view = (d: ScenarioDraft, readOnly = false): MissingFactsView => missingFactsView(missingRequiredFacts(d), d, readOnly)
const doorOf = (d: ScenarioDraft, key: CopyKey): DrawerTarget | null | undefined => view(d).doors?.names.find((n) => n.key === key)?.door

/** A person's fields cleared (the type's required ones included: a draft mid-entry holds them blank). */
const person = (d: ScenarioDraft, i: 0 | 1, over: Record<string, unknown>): ScenarioDraft => ({
  ...d,
  people: d.people.map((p, k) => (k === i ? { ...p, ...over } : p)) as unknown as ScenarioDraft['people'],
})

const RETIRED = DEV_SEEDS.retired
const DATE = DEV_SEEDS.date // Alex (index 0) still works; Sam (index 1) has stopped, at 60
const BUCKETS = DEV_SEEDS.buckets // a brokerage account among its accounts
const HEALTH = DEV_SEEDS.health // both under 65: the marketplace quote is asked
const noSpend: ScenarioDraft = { ...RETIRED, annualSpendingReal: undefined }
const noW: ScenarioDraft = { ...DATE, workingYearCost: undefined }
const BUDGET = DEV_SEEDS.budget // a retired couple on a budget, $6,000 a year out of pocket on top of its lines
/** The out-of-pocket card set to `figure` through its own write (under a budget the total re-reconciles with it). */
const oopAt = (d: ScenarioDraft, figure: number | undefined): ScenarioDraft => writeOopMedical(d, figure)
const noOop: ScenarioDraft = oopAt(BUDGET, undefined)
/** Many facts at once: the line caps at three names and counts the rest. */
const many: ScenarioDraft = person(person(noSpend, 0, { birthYear: undefined, currentAge: undefined, sex: undefined, pia: undefined }), 1, { birthYear: undefined, currentAge: undefined })
/** A retired member buying their own coverage while the other works: the one fact no entry can fix. */
const SOLO = DEV_SEEDS.datesolo

describe('the door line reads as the plain line does', () => {
  it('[non-vacuity] the witnesses owe what they are named for', () => {
    expect(missingRequiredFacts(noSpend).map((m) => m.labelKey)).toEqual(['profileKindLiving'])
    expect(missingRequiredFacts(noW).map((m) => m.labelKey)).toEqual(['profileWorkingCostName'])
    expect(missingRequiredFacts(noOop).map((m) => m.labelKey)).toEqual(['profileMedicalName'])
    expect(new Set(missingRequiredFacts(many).map((m) => copy[m.labelKey])).size).toBeGreaterThan(3)
    expect(missingRequiredFacts(SOLO).map((m) => m.kind)).toEqual(['unrepresentable'])
  })

  it.each([
    ['one fact', noSpend],
    ['the working-year cost', noW],
    ['a budget’s out-of-pocket figure', noOop],
    ['more than three names: three, then the count', many],
    ['a fact to enter beside one the tool cannot carry', { ...SOLO, annualSpendingReal: undefined } as ScenarioDraft],
  ])('%s: the same words, name for name', (_name, d) => {
    const v = view(d)
    const plain = missingFactLines(missingRequiredFacts(d))
    expect(v.stillNeeded).toBe(plain.stillNeeded)
    expect(v.cannotPrice).toBe(plain.cannotPrice)
    expect(v.doors).toBeDefined()
    expect(stillNeededText(v.doors!)).toBe(plain.stillNeeded)
    // And as drawn: the paragraph's text is the plain sentence, spaces and separators included.
    render(<MissingFactLines view={v} onOpen={() => {}} />)
    expect(document.querySelector('[data-still-needed="doors"]')!.textContent).toBe(plain.stillNeeded)
  })

  it('the capped line keeps its count as plain words', () => {
    const v = view(many)
    expect(v.doors!.names).toHaveLength(3)
    expect(v.doors!.more).toBe(slots.factsMore(new Set(missingRequiredFacts(many).map((m) => copy[m.labelKey])).size - 3))
    render(<MissingFactLines view={v} onOpen={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(3)
  })
})

describe('the out-of-pocket figure is asked, never run as nothing', () => {
  it('beside any spending a blank is owed, under a budget or one figure, and its door is the card; a typed $0 is an answer', () => {
    expect(BUDGET.health.oopMedicalAnnual, '[non-vacuity] the seed carries a figure').toBe(6_000)
    expect(missingRequiredFacts(BUDGET)).toEqual([])
    expect(missingRequiredFacts(noOop)).toEqual([{ labelKey: 'profileMedicalName' }])
    expect(view(noOop).stillNeeded).toBe(`${copy.answerStillNeeded} ${copy.profileMedicalName}`)
    expect(doorOf(noOop, 'profileMedicalName')).toEqual({ kind: 'living', section: 'medical' })
    // No run is built while it is owed: the answer waits, on both routes.
    expect(buildSpineParams(noOop)).toBeNull()
    const dipBlank = oopAt(DEV_SEEDS.dip, undefined)
    expect(missingRequiredFacts(dipBlank).map((m) => m.labelKey)).toEqual(['profileMedicalName'])
    expect(buildDateInput(dipBlank)).toBeNull()
    // $0 is the household's answer: nothing owed, and the run is built.
    const zero = oopAt(BUDGET, 0)
    expect(missingRequiredFacts(zero)).toEqual([])
    expect(buildSpineParams(zero)).not.toBeNull()
    // With no budget the cost is inside the one figure, and a blank would run without how fast it rises (note 34).
    expect(RETIRED.budget).toBeUndefined()
    expect(missingRequiredFacts(RETIRED), 'a typed $0').toEqual([])
    const oneBlank = oopAt(RETIRED, undefined)
    expect(missingRequiredFacts(oneBlank)).toEqual([{ labelKey: 'profileMedicalName' }])
    expect(buildSpineParams(oneBlank)).toBeNull()
    expect(buildDateInput(oopAt(DEV_SEEDS.date, undefined)), 'on the date route too').toBeNull()
    // Before any spending is in, the spending is what the card owes.
    expect(missingRequiredFacts({ ...oneBlank, annualSpendingReal: undefined })).toEqual([{ labelKey: 'profileKindLiving' }])
  })

  it('while it is owed, a chosen "use the tool’s figure" for Medicare extras still reads as that figure, never "Not answered yet" (the review’s finding 1)', () => {
    // `pabudgetone`: person 0 chose the tool's figure, person 1 affirmed $0. The out-of-pocket card decides nothing about
    // Medicare, so each reads exactly as it does once the card is answered.
    const seeded = DEV_SEEDS.pabudgetone
    const blank = oopAt(seeded, undefined)
    expect(missingRequiredFacts(blank).map((m) => m.labelKey)).toEqual(['profileMedicalName'])
    expect(extrasValue(seeded, 0), '[non-vacuity] B9’s figure, said as B9’s').toContain('B9’s own figure')
    expect(extrasValue(seeded, 0)).not.toBe(copy.profileNotAnswered)
    for (const i of [0, 1] as const) expect(extrasValue(blank, i)).toBe(extrasValue(seeded, i))
  })

  it('while it is owed, its own card says the answer waits for it, and the budget worksheet never says B9 uses a figure (the review’s findings 5 and 6)', () => {
    const row = (d: ScenarioDraft) => expensesView(d).cards.find((c) => c.id === 'living')!.rows[1]!.value
    expect(row(noOop)).toBe('Not answered yet. Your answer waits for it.')
    expect(row(oopAt(BUDGET, 0))).toBe('$0 a year')
    expect(row(oopAt(RETIRED, undefined)), 'no budget: the same words').toBe(copy.profileMedicalOwed)
    const said = (d: ScenarioDraft, lines = d.budget!) => budgetReadout(d, lines, validateBudgetItems(lines)).map((l) => l.text)
    expect(said(noOop)).toContain('Enter your medical costs above. Your answer waits for them.')
    expect(said(noOop, noOop.budget!.slice(1)).some((t) => t.startsWith('Until you save')), 'owed, lines edited: B9 uses no figure yet').toBe(false)
    expect(said(BUDGET)).not.toContain(copy.budgetMedicalOwed)
    expect(said(BUDGET, BUDGET.budget!.slice(1))).toContain(slots.budgetUntilSaved('65,600', false))
  })

  it('the Expenses step owes it in setup, and no other step does', () => {
    expect(SETUP_STEPS.filter((step) => stepOwesFacts(noOop, step))).toEqual(['expenses'])
    expect(SETUP_STEPS.filter((step) => stepOwesFacts(BUDGET, step))).toEqual([])
  })
})

describe('which names get a door', () => {
  it('every fact the household can still enter has one: the stepper’s own list of them', () => {
    // `stepperView.test.ts` proves FACT_STEPS against the source; this holds the doors to the same keys.
    expect([...FACT_DOOR_KEYS].sort()).toEqual([...FACT_STEP_KEYS].sort())
  })

  it('no two of those facts read alike: a name stands for one drawer (the line pairs a name with the first fact that reads so)', () => {
    const names = FACT_DOOR_KEYS.map((k) => copy[k as CopyKey])
    expect(new Set(names).size).toBe(names.length)
  })

  it('an inherited IRA’s last year has no drawer that answers it (the tray sets it), so its name stays plain', () => {
    const d = DEV_SEEDS.inherited
    const at = d.enteredAccounts.findIndex((a) => a.kind === 'inherited-ira')
    const facts: readonly MissingFact[] = [{ labelKey: 'inheritedPaceYearLabel', personIndex: 0, kind: 'absent', accountIndex: at }, { labelKey: 'profileKindLiving' }]
    expect(missingFactsView(facts, d, false).doors!.names.map((n) => n.door)).toEqual([null, { kind: 'living' }])
    // Alone, the line has no door at all, so the page prints the plain paragraph.
    expect(missingFactsView(facts.slice(0, 1), d, false).doors).toBeUndefined()
  })

  it('a read-only tab keeps the plain line and draws no button', () => {
    const v = view(noW, true)
    expect(v.stillNeeded).toBe(`${copy.answerStillNeeded} ${copy.profileWorkingCostName}`)
    expect(v.doors).toBeUndefined()
    render(<MissingFactLines view={v} onOpen={() => {}} />)
    expect(document.querySelector('[data-still-needed="plain"]')!.textContent).toBe(v.stillNeeded)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('a fact the tool cannot carry is never a door: its line stays plain, alone or beside a still-needed one', () => {
    const alone = view(SOLO)
    expect(alone.stillNeeded).toBeNull()
    expect(alone.doors).toBeUndefined()
    expect(alone.cannotPrice).toContain(copy.answerCannotPrice)
    const mixed = view({ ...SOLO, annualSpendingReal: undefined } as ScenarioDraft)
    render(<MissingFactLines view={mixed} onOpen={() => {}} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([copy.profileKindLiving])
    expect(screen.getByText(mixed.cannotPrice!).querySelector('button')).toBeNull()
  })

  it('a fact the door table has not met stays plain beside the ones it has', () => {
    const facts: readonly MissingFact[] = [{ labelKey: 'profileKindLiving' }, { labelKey: 'answerNoSynthesis' }]
    const v = missingFactsView(facts, noSpend, false)
    expect(v.doors!.names.map((n) => n.door)).toEqual([{ kind: 'living' }, null])
    render(<MissingFactLines view={v} onOpen={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(document.querySelector('[data-still-needed="doors"]')!.textContent).toBe(missingFactLines(facts).stillNeeded)
  })
})

describe('the button', () => {
  it('opens its own fact’s door, and says a dialog opens', () => {
    const onOpen = vi.fn()
    render(<MissingFactLines view={view(person(noSpend, 0, { sex: undefined }))} onOpen={onOpen} />)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    // The dot after a name sits inside its button (so it follows a wrapped name's last word) and is no part of its name.
    const first = screen.getByRole('button', { name: copy.sexLegend })
    expect(first.textContent).toBe(`${copy.sexLegend} ·`)
    expect(first.querySelector('[aria-hidden="true"]')!.textContent).toBe(' ·')
    const button = screen.getByRole('button', { name: copy.profileKindLiving })
    expect(button.textContent, 'the last name carries no dot').toBe(copy.profileKindLiving)
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    expect(button).toHaveAttribute('data-fact-door', 'profileKindLiving')
    fireEvent.click(button)
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledWith({ kind: 'living' })
  })

  it('a name two people owe is printed once and opens the first of them; answered, it stays for the second', () => {
    const both = person(person(RETIRED, 0, { birthYear: undefined, currentAge: undefined }), 1, { birthYear: undefined, currentAge: undefined })
    // While both owe it the button's spoken name says whose, so a listener hears the target change after the first save.
    const whose = slots.missingFactOf(copy.birthYearLabel, RETIRED.people[0].name!)
    expect(view(both).doors!.names.filter((n) => n.key === 'birthYearLabel')).toEqual([{ key: 'birthYearLabel', name: copy.birthYearLabel, door: { kind: 'person', index: 0 }, label: whose }])
    render(<MissingFactLines view={view(both)} onOpen={() => {}} />)
    expect(screen.getByRole('button', { name: whose }).textContent).toContain(copy.birthYearLabel)
    const second = person(RETIRED, 1, { birthYear: undefined, currentAge: undefined })
    expect(view(second).doors!.names.find((n) => n.key === 'birthYearLabel')).toEqual({ key: 'birthYearLabel', name: copy.birthYearLabel, door: { kind: 'person', index: 1 } })
  })

  it('a name two accounts owe says which account in its spoken name', () => {
    const d = DEV_SEEDS.buckets
    const two: ScenarioDraft = { ...d, enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, ticker: undefined, manualBlend: undefined }) as typeof a) }
    const mix = view(two).doors!.names.find((n) => n.key === 'classifierLegend')!
    expect(mix.door).toMatchObject({ kind: 'account', index: 0 })
    expect(mix.label).toBe(slots.missingFactOf(copy.classifierLegend, enteredAccountName(two, two.enteredAccounts[0]!)))
  })
})

describe('where each door lands: the drawer whose form holds that fact', () => {
  const opened = (d: ScenarioDraft, door: DrawerTarget): HTMLElement => {
    render(<DrawerFor target={door} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    return screen.getByRole('dialog')
  }
  const brokerageAt = BUCKETS.enteredAccounts.findIndex((a) => a.kind === 'brokerage')
  const accounts = (d: ScenarioDraft, at: number, over: Record<string, unknown>): ScenarioDraft => ({
    ...d,
    enteredAccounts: d.enteredAccounts.map((a, k) => (k === at ? ({ ...a, ...over } as typeof a) : a)),
  })

  /** Each fact, a plan that owes it, the door it should get, and words its drawer's form must show. */
  const CASES: readonly (readonly [CopyKey, () => ScenarioDraft, DrawerTarget, string])[] = [
    ['workStatusLegend', () => person(RETIRED, 1, { workStatus: undefined }), { kind: 'person', index: 1 }, copy.workStatusLegend],
    ['birthYearLabel', () => person(RETIRED, 0, { birthYear: undefined, currentAge: undefined }), { kind: 'person', index: 0 }, copy.birthYearLabel],
    ['sexLegend', () => person(RETIRED, 1, { sex: undefined }), { kind: 'person', index: 1 }, copy.sexLegend],
    ['stopAgeLabel', () => person(RETIRED, 0, { retirementAge: undefined }), { kind: 'person', index: 0 }, copy.stopAgeLabel],
    ['salaryLabel', () => person(DATE, 0, { earnedIncomeReal: undefined }), { kind: 'salary', index: 0 }, copy.salaryLabel],
    ['ssAmountLabel', () => person(RETIRED, 1, { pia: undefined }), { kind: 'social-security', index: 1 }, copy.ssAmountLabel],
    ['ssClaimLabel', () => person(RETIRED, 0, { socialSecurityClaimAge: undefined }), { kind: 'social-security', index: 0 }, copy.ssClaimLabel],
    [
      'workInvestmentLabel',
      () => ({ ...DATE, health: { ...DATE.health, workingYearInvestmentByPerson: [undefined, 0] } }) as ScenarioDraft,
      { kind: 'work-invest', index: 0 },
      copy.workInvestmentQuestion,
    ],
    ['profileKindLiving', () => noSpend, { kind: 'living' }, copy.profileKindLiving],
    ['profileWorkingCostName', () => noW, { kind: 'working-cost' }, copy.profileWorkingCostName],
    // An account added on Savings owes its balance (his sit-down's note 27): its door is that account's Net Worth drawer.
    [
      'accountValueLabel',
      () => accounts(DATE, 0, { valueToday: undefined }),
      { kind: 'account', index: 0, facet: 'holdings', accountId: DATE.enteredAccounts[0]!.id! },
      copy.accountValueLabel,
    ],
    [
      'accountBasisLabel',
      () => accounts(BUCKETS, brokerageAt, { basis: undefined }),
      { kind: 'account', index: brokerageAt, facet: 'holdings', accountId: BUCKETS.enteredAccounts[brokerageAt]!.id! },
      copy.accountBasisLabel,
    ],
    [
      'classifierLegend',
      () => accounts(DATE, 0, { ticker: undefined, manualBlend: undefined }),
      { kind: 'account', index: 0, facet: 'holdings', accountId: DATE.enteredAccounts[0]!.id! },
      copy.classifierLegend,
    ],
    ['enrolledPremiumLabel', () => ({ ...HEALTH, health: { ...HEALTH.health, enrolledPremiumMonthlyToday: undefined } }) as ScenarioDraft, { kind: 'health' }, copy.enrolledPremiumLabel],
    ['slcspLabel', () => ({ ...HEALTH, health: { ...HEALTH.health, slcspMonthlyToday: undefined } }) as ScenarioDraft, { kind: 'health' }, copy.slcspLabel],
    ['employerCoverageLegend', () => ({ ...DATE, health: { ...DATE.health, employerPlanCoversRetiredMember: undefined } }) as ScenarioDraft, { kind: 'health' }, copy.employerCoverageLegend],
    // The line names it "Income from your last two tax returns" (the walk's question); the drawer's section for the two figures has its own heading.
    ['qIrmaaSeedHeading', () => ({ ...RETIRED, health: { ...RETIRED.health, irmaaMagiSeed: undefined } }) as ScenarioDraft, { kind: 'medicare', section: 'income' }, copy.profileMedicareIncomeHeading],
  ]

  it('[non-vacuity] the brokerage witness exists', () => {
    expect(brokerageAt).toBeGreaterThanOrEqual(0)
  })

  it.each(CASES)('%s', (key, make, door, words) => {
    const d = make()
    expect(missingRequiredFacts(d).map((m) => m.labelKey), 'the plan owes this fact').toContain(key)
    expect(doorOf(d, key)).toEqual(door)
    expect(opened(d, door).textContent).toContain(words)
  })

  it('with one look-back year in, the line names the other by its box’s own label, and the door opens at the income boxes', async () => {
    const d = { ...RETIRED, health: { ...RETIRED.health, irmaaMagiSeed: [85_000] } } as ScenarioDraft
    const year = d.startCalendarYear - 1
    expect(view(d).stillNeeded).toBe(`${copy.answerStillNeeded} ${slots.irmaaSeedLabel(year)}`)
    expect(stillNeededText(view(d).doors!)).toBe(view(d).stillNeeded)
    expect(everyMissingFact(missingRequiredFacts(d), d).map((m) => m.name)).toEqual([slots.irmaaSeedLabel(year)])
    const drawer = opened(d, doorOf(d, 'qIrmaaSeedHeading')!)
    expect(within(drawer).getByLabelText(slots.irmaaSeedLabel(year))).toHaveValue('')
    expect(within(drawer).getByLabelText(slots.irmaaSeedLabel(year - 1))).toHaveValue('85,000')
    expect(within(drawer).getByText(slots.irmaaSeedEstimateHelp(year))).toBeInTheDocument()
    await waitFor(() => expect(within(drawer).getByRole('heading', { name: copy.profileMedicareIncomeHeading })).toHaveFocus())
  })

  it('with both health prices owed, either opens the drawer at the county picker, whose answer gives both', () => {
    const d = { ...HEALTH, retirementState: 'NC', health: { ...HEALTH.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: undefined } } as ScenarioDraft
    expect(missingRequiredFacts(d).map((m) => m.labelKey)).toEqual(expect.arrayContaining(['enrolledPremiumLabel', 'slcspLabel']))
    expect(doorOf(d, 'slcspLabel')).toEqual({ kind: 'health' })
    expect(opened(d, { kind: 'health' }).textContent).toContain(copy.healthPricesChoose)
  })

  it('"Add an account" opens a NEW account for the first person still working, with no account entered or with accounts that hold $0 (never an entered one under "add")', () => {
    const none: ScenarioDraft = { ...DATE, enteredAccounts: [] }
    expect(missingRequiredFacts(none).map((m) => m.labelKey)).toContain('addAccount')
    expect(doorOf(none, 'addAccount')).toEqual({ kind: 'new-account', accountKind: '401k', ownerIndex: 0 })
    expect(opened(none, doorOf(none, 'addAccount')!).textContent).toContain(copy.accountValueLabel)
    cleanup()
    const empty: ScenarioDraft = { ...DATE, enteredAccounts: DATE.enteredAccounts.map((a) => ({ ...a, valueToday: 0 })) }
    expect(missingRequiredFacts(empty).map((m) => m.labelKey)).toContain('addAccount')
    expect(doorOf(empty, 'addAccount')).toEqual({ kind: 'new-account', accountKind: '401k', ownerIndex: 0 })
    // The second person the one still working: the new account is theirs, never the retired first person's.
    const swapped: ScenarioDraft = { ...none, people: [DATE.people[1], DATE.people[0]] as unknown as ScenarioDraft['people'] }
    expect(swapped.people.map((q) => q.workStatus)).toEqual(['retired', 'working'])
    expect(doorOf(swapped, 'addAccount')).toEqual({ kind: 'new-account', accountKind: '401k', ownerIndex: 1 })
  })

  it('an account added on Savings with no balance yet is named by its balance alone, never "Add an account" too (note 27)', () => {
    const { valueToday: _v, ...first } = DATE.enteredAccounts[0]!
    const lone: ScenarioDraft = { ...DATE, enteredAccounts: [first] }
    const keys = missingRequiredFacts(lone).map((m) => m.labelKey)
    expect(keys).toContain('accountValueLabel')
    expect(keys).not.toContain('addAccount')
  })

  it('an inheritance whose year fell outside the plan’s years opens that item’s own drawer, and a home sale its own', () => {
    const gift = DEV_SEEDS.dateinherit
    const lateGift: ScenarioDraft = { ...gift, oneTimeInflows: gift.oneTimeInflows!.map((item) => ({ ...item, year: 1990 })) }
    expect(missingRequiredFacts(lateGift)).toContainEqual({ labelKey: 'oneTimeYearLabel', kind: 'absent', oneTimeIndex: 0 })
    expect(doorOf(lateGift, 'oneTimeYearLabel')).toEqual({ kind: 'one-time', index: 0 })
    expect(opened(lateGift, { kind: 'one-time', index: 0 }).textContent).toContain(gift.oneTimeInflows![0]!.name)
    cleanup()
    // Two items, only the SECOND out of range: the door opens the second, never the first (insight 201).
    const first = gift.oneTimeInflows![0]!
    const twoGifts: ScenarioDraft = { ...gift, oneTimeInflows: [first, { ...first, id: 'gift-second', name: 'A second gift', year: 1990 }] }
    expect(missingRequiredFacts(twoGifts)).toContainEqual({ labelKey: 'oneTimeYearLabel', kind: 'absent', oneTimeIndex: 1 })
    expect(doorOf(twoGifts, 'oneTimeYearLabel')).toEqual({ kind: 'one-time', index: 1 })
    expect(opened(twoGifts, { kind: 'one-time', index: 1 }).textContent).toContain('A second gift')
    cleanup()
    const sale = DEV_SEEDS.homesale
    const lateSale: ScenarioDraft = { ...sale, oneTimeInflows: sale.oneTimeInflows!.map((item) => ({ ...item, year: 1990 })) }
    const at = lateSale.oneTimeInflows!.findIndex((item) => item.kind === 'homeSale')
    expect(doorOf(lateSale, 'oneTimeSaleYearLabel')).toEqual({ kind: 'home-sale', index: at })
  })

  it('an inherited IRA’s fact opens that account, by its place and its id', () => {
    const d = DEV_SEEDS.inherited
    const at = d.enteredAccounts.findIndex((a) => a.kind === 'inherited-ira')
    // Its inherited facts removed: the account is an inherited IRA with nothing answered, which owes the figure.
    const owing: ScenarioDraft = { ...d, enteredAccounts: d.enteredAccounts.map((a, k) => (k === at ? ({ ...a, inherited: undefined } as typeof a) : a)) }
    expect(missingRequiredFacts(owing)).toContainEqual({ labelKey: 'inheritedFigureLabel', personIndex: d.enteredAccounts[at]!.ownerIndex, accountIndex: at })
    const door = doorOf(owing, 'inheritedFigureLabel')
    expect(door).toMatchObject({ kind: 'account', index: at, facet: 'holdings' })
    expect(opened(owing, door!).textContent).toContain(copy.inheritedSectionHeading)
  })
})
