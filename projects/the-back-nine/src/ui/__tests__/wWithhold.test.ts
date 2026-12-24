/**
 * The W withhold (council wf_4e81f0de-84e, 2026-12-09): on the date route a plan whose working-year cost (W) does not ride
 * a run shows no answer. W is one more "still needed" fact, named by its card's own title, until the household gives it.
 * The route the council measured: Profile → Family switches an already-retired person to working (`?seed=mortgage`), so a
 * plan that set up all-retired lands on the date route with no W. Every step below goes through the drawer's own Save
 * (`saveEdit` with each drawer's builder), on the real store, and every read is the production one.
 */
import { describe, expect, it } from 'vitest'
import { buildDateInput, carriesWorkingYearCost, isDateRoute, medicareExtrasView, missingRequiredFacts, type MissingFact } from '@intake/intakeMap'
import { missingFactLines } from '@intake/missingFacts'
import type { MemoryModel } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { movedToYear } from '../planMove'
import { copy, slots } from '../copy'
import { profileStore } from '../screens/profile/__tests__/profileStore'
import { extrasValue } from '../screens/profile/profileView'
import { setupPage } from '../screens/setup/stepperView'
import { saveEdit } from '../screens/profile/drawers/drawerSave'
import { buildPerson, ownNothing, ownPersonField, personFormFrom } from '../screens/profile/drawers/familyFields'
import { buildSalary, buildWorkInvest, salaryFormFrom, workInvestFormFrom } from '../screens/profile/drawers/incomeFields'
import { buildWorkingCost, ownWorkingCostField, withBoxes, workingCostFormFrom, workingCostTouches } from '../screens/profile/drawers/workingCostFields'

const W_FACT: MissingFact = { labelKey: 'profileWorkingCostName' }

/** Family's Save: person `i` switched to working (`FamilyDrawers.tsx`'s call). */
function switchToWorking(model: MemoryModel, i: 0 | 1): void {
  const seed = personFormFrom(model.getSnapshot().draft, i)
  const res = saveEdit(model, (d) => buildPerson(d, i, seed, { ...seed, workStatus: 'working' }), ownPersonField(i))
  expect(res.saved, '[test setup] Family saves the switch').toBe(true)
}

/** Income's two Saves for a working person: the pay, then the investment income while working (`IncomeDrawers.tsx`). */
function givePayAndInvestment(model: MemoryModel, i: 0 | 1, pay: number, investment: number): void {
  const pSeed = salaryFormFrom(model.getSnapshot().draft, i)
  expect(saveEdit(model, (d) => buildSalary(d, i, pSeed, { ...pSeed, pay }), ownNothing).saved, '[test setup] the pay saves').toBe(true)
  const iSeed = workInvestFormFrom(model.getSnapshot().draft, i)
  expect(saveEdit(model, (d) => buildWorkInvest(d, i, iSeed, { amount: investment, period: 'year' }), ownNothing).saved, '[test setup] the investment income saves').toBe(true)
}

/** The working-years drawer's Save with no tap on its face (`WorkingCostDrawer.tsx`). */
function saveWUntouched(model: MemoryModel) {
  const seed = workingCostFormFrom(model.getSnapshot().draft)
  return saveEdit(model, (d) => buildWorkingCost(d, seed, seed), ownWorkingCostField, workingCostTouches(false))
}

/** The same drawer with both boxes answered, then saved. */
function answerW(model: MemoryModel) {
  const seed = workingCostFormFrom(model.getSnapshot().draft)
  const form = withBoxes(model.getSnapshot().draft, seed, seed, { spending: 5_000, premiums: 400 })
  return saveEdit(model, (d) => buildWorkingCost(d, seed, form), ownWorkingCostField, workingCostTouches(false))
}

describe('the W withhold: Profile → Family to an answer (council wf_4e81f0de-84e)', () => {
  it('a retired plan with one person switched to working names W beside the pay and the investment income; given those, only W; answered, it builds', () => {
    const start = DEV_SEEDS.mortgage
    expect(isDateRoute(start), '[test setup] `mortgage` sets up all retired').toBe(false)
    expect(missingRequiredFacts(start), '[test setup] fact-complete').toEqual([])
    const { model } = profileStore(start)

    switchToWorking(model, 0)
    const switched = model.getSnapshot().draft
    expect(isDateRoute(switched)).toBe(true)
    expect(switched.workingYearCost, '[test setup] Family never asks W').toBeUndefined()
    expect(missingRequiredFacts(switched)).toEqual([
      { labelKey: 'salaryLabel', personIndex: 0 },
      { labelKey: 'workInvestmentLabel', personIndex: 0 },
      W_FACT,
    ])
    expect(buildDateInput(switched)).toBeNull()

    givePayAndInvestment(model, 0, 30_000, 0)
    const paid = model.getSnapshot().draft
    // Before the council (C), this draft built a W-less run: "8 years, 87.1%" where the run with W finds no date.
    expect(missingRequiredFacts(paid), 'everything given but W: the answer waits, naming W alone').toEqual([W_FACT])
    expect(buildDateInput(paid), 'withheld').toBeNull()
    expect(missingFactLines(missingRequiredFacts(paid)).stillNeeded).toBe(`${copy.answerStillNeeded} ${copy.profileWorkingCostName}`)

    // The W drawer works while W is owed: its Save with nothing answered is refused at its own gate, the store untouched.
    const refused = saveWUntouched(model)
    expect(refused.saved).toBe(false)
    if (!refused.saved) expect(refused.check.fields.answer, 'the gate asks').toBeDefined()
    expect(model.getSnapshot().draft).toBe(paid)

    expect(answerW(model).saved).toBe(true)
    const answered = model.getSnapshot().draft
    expect(carriesWorkingYearCost(answered)).toBe(true)
    expect(missingRequiredFacts(answered)).toEqual([])
    const input = buildDateInput(answered)
    expect(input, 'the answer builds').not.toBeNull()
    expect(input!.workingYearCostReal, 'and its run carries W').toBeGreaterThan(0)
  })

  // The review's finding (2026-12-09): with no run to read, the Medicare card fell back to the stored answer and printed a
  // chosen "use the tool's figure" as "Not answered yet", on Goals and in Settings, for as long as W was owed.
  it('a chosen "use the tool’s figure" for Medicare extras still reads as the tool’s figure while W is owed', () => {
    const start = DEV_SEEDS.offtracktypical
    expect(start.medicareExtrasByPerson?.map((e) => e.kind), '[test setup] both chose the tool’s figure').toEqual(['typical', 'typical'])
    const before = [extrasValue(start, 0), extrasValue(start, 1)]
    expect(before[0], '[test setup] the run’s own read names the tool’s figure').toBe(slots.workbenchFactExtrasToolFigure('244'))
    const { model } = profileStore(start)
    switchToWorking(model, 0)
    givePayAndInvestment(model, 0, 30_000, 0)
    const owed = model.getSnapshot().draft
    expect(missingRequiredFacts(owed)).toEqual([W_FACT])
    expect(medicareExtrasView(owed), '[test setup] no run, so no view').toBeNull()
    expect([extrasValue(owed, 0), extrasValue(owed, 1)]).toEqual(before)

    // Round 2: an all-retired household with no accounts and no other income builds a run that prices no Medicare at
    // all. With its spending owed the card must not name a figure that run will never charge.
    const bare = { ...start, enteredAccounts: [], incomeStreams: [] }
    expect(medicareExtrasView(bare), '[test setup] nothing owed, and the run prices no Medicare').toBeNull()
    expect(missingRequiredFacts(bare), '[test setup] nothing owed').toEqual([])
    const { annualSpendingReal: _s, ...bareOwed } = bare
    expect(missingRequiredFacts(bareOwed).length, '[test setup] the spending is owed').toBeGreaterThan(0)
    expect(extrasValue(bareOwed, 0)).toBe(copy.profileNotAnswered)
    expect(extrasValue(bare, 0)).toBe(copy.profileNotAnswered)
  })

  // Setup asks the extras of nobody under 64, and the run charges B9's figure for any blank. A plan moved to a new year with
  // an inherited IRA owes that year's withdrawal, so no run is built, and the card said "Not answered yet" (2026-12-24).
  const IRA = DEV_SEEDS.inherited.enteredAccounts.find((a) => a.kind === 'inherited-ira')!
  it.each(['date', 'health'] as const)('%s: a blank keeps B9’s figure in a year whose new figures are still owed', (key) => {
    const seed = DEV_SEEDS[key]
    expect(seed.medicareExtrasByPerson, '[test setup] never asked').toBeUndefined()
    const moved = movedToYear({ ...seed, enteredAccounts: [...seed.enteredAccounts, { ...IRA, ownerIndex: 0 }] }, seed.startCalendarYear + 1, 'pick-up')
    expect(missingRequiredFacts(moved).length, '[test setup] the move owes a figure').toBeGreaterThan(0)
    const answered = { ...moved, enteredAccounts: moved.enteredAccounts.filter((a) => a.kind !== 'inherited-ira') }
    expect(medicareExtrasView(answered), '[test setup] answered, its run charges Medicare').not.toBeNull()
    for (const i of [0, 1] as const) {
      expect(extrasValue(moved, i)).toBe(extrasValue(answered, i))
      expect(extrasValue(moved, i)).toContain('B9’s own figure')
    }
  })

  it('setup at 64 or older: a blank still says "Not answered yet" while it is being asked', () => {
    const { medicareExtrasByPerson: _e, annualSpendingReal: _s, ...asked } = DEV_SEEDS.offtracktypical
    const page = setupPage(asked, 'goals')
    if (page.kind !== 'cards') throw new Error('[test setup] Goals is a page of cards')
    const card = page.view.cards.find((c) => c.id === 'medicare')!
    expect(card.rows.slice(0, 2).map((r) => r.value)).toEqual([copy.profileNotAnswered, copy.profileNotAnswered])
    expect(extrasValue(asked, 0), 'after setup, what the run will charge').toContain('B9’s own figure')
  })
})
