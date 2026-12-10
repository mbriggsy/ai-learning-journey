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
import { writeConfirmedWorkingYearCost } from '@intake/workingYearQuote'
import type { MemoryModel } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { copy, slots } from '../copy'
import { profileStore } from '../screens/profile/__tests__/profileStore'
import { extrasValue } from '../screens/profile/profileView'
import { saveEdit } from '../screens/profile/drawers/drawerSave'
import { buildPerson, ownNothing, ownPersonField, personFormFrom } from '../screens/profile/drawers/familyFields'
import { buildSalary, buildWorkInvest, salaryFormFrom, workInvestFormFrom } from '../screens/profile/drawers/incomeFields'
import { applyWrite, buildWorkingCost, ownWorkingCostField, workingCostFormFrom, workingCostTouches } from '../screens/profile/drawers/workingCostFields'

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
  expect(saveEdit(model, (d) => buildSalary(d, i, pSeed, { pay }), ownNothing).saved, '[test setup] the pay saves').toBe(true)
  const iSeed = workInvestFormFrom(model.getSnapshot().draft, i)
  expect(saveEdit(model, (d) => buildWorkInvest(d, i, iSeed, { amount: investment }), ownNothing).saved, '[test setup] the investment income saves').toBe(true)
}

/** The Pre-retirement living expenses drawer's Save with no tap on its face (`WorkingCostDrawer.tsx`). */
function saveWUntouched(model: MemoryModel) {
  const seed = workingCostFormFrom(model.getSnapshot().draft)
  return saveEdit(model, (d) => buildWorkingCost(d, seed, seed), ownWorkingCostField, workingCostTouches(false))
}

/** The same drawer answered "Yes, that's about right" on its quote, then saved: the face's write over the buffer. */
function answerWYes(model: MemoryModel) {
  const seed = workingCostFormFrom(model.getSnapshot().draft)
  const form = applyWrite(model.getSnapshot().draft, seed, writeConfirmedWorkingYearCost)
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
    if (!refused.saved) expect(refused.check.fields.answer, 'the gate asks at the fork').toBeDefined()
    expect(model.getSnapshot().draft).toBe(paid)

    expect(answerWYes(model).saved).toBe(true)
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
})
