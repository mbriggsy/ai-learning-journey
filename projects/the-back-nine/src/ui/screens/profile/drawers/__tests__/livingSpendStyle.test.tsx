// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { BudgetLineItem } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { expensesView } from '../../profileView'
import { DrawerFor } from '../../drawerHost'
import { saveEdit } from '../drawerSave'
import { buildLiving, livingFormFrom, livingSpendingStaged, ownLivingField } from '../expensesFields'

/**
 * The Retirement expenses drawer's spending style (map gap 9, the reacting-spending plan's U6 test scenarios, the drawer
 * half), on the real store: the choice and each rule's settings, every box by its clause; each refusal by its field,
 * with nothing refused reaching the store (KTD13, KTD14, insight 203: the drawer refuses, never `validateDraft`); the
 * units end to end, from the typed text to the saved draft (insight 188: a typed 15 is 0.15; a hold figure typed by the
 * month is saved as twelve times it); keeps pace with inflation and a budget taken in the drawer (KTD11); and the
 * Living card naming the style (R17).
 */
afterEach(cleanup)

const BUDGET = DEV_SEEDS.budget // retired, a governing budget, $6,000 of out-of-pocket medical, no style
/** The plan with the medical question answered at $0: a Save beside a spending figure is refused without an answer, and an arm
 *  that expects "nothing changed" must not pass on that refusal. */
const answered = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, oopMedicalAnnual: 0 } })
const RETIRED = answered(DEV_SEEDS.retired) // retired, one figure typed by the month ($6,500), no budget, no style
const FLOOR = answered(DEV_SEEDS.floorceiling)

function openLiving(model: MemoryModel, extra: { readonly startRateNow?: number } = {}) {
  render(<DrawerFor target={{ kind: 'living' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} {...extra} />)
  return screen.getByRole('dialog', { name: copy.profileKindLiving })
}
function type(box: HTMLElement, text: string) {
  act(() => box.focus())
  fireEvent.change(box, { target: { value: text } })
  act(() => box.blur())
}
const pick = (scope: HTMLElement, label: string) => act(() => fireEvent.click(within(scope).getByRole('radio', { name: label })))
const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
const box = (scope: HTMLElement, name: string) => within(scope).getByRole('textbox', { name })
/** The refusal words a box is described by (its `aria-describedby` alert), so "by the field" is read off the box. */
function refusalOf(field: HTMLElement): string | null {
  expect(field).toHaveAttribute('aria-invalid', 'true')
  const ids = (field.getAttribute('aria-describedby') ?? '').split(' ')
  const alert = ids.map((id) => document.getElementById(id)).find((el) => el?.getAttribute('role') === 'alert')
  return alert?.textContent ?? null
}
const withMedical = (d: ScenarioDraft, oop: number): ScenarioDraft => ({ ...d, health: { ...d.health, oopMedicalAnnual: oop } })

describe('choosing Guardrails', () => {
  it('shows its fieldset, its legend announced, every box named by its whole clause and at RightCapital’s defaults; a changed size saves as the fraction typed', () => {
    const { model, recompute } = profileStore(BUDGET)
    const dialog = openLiving(model)
    expect(within(dialog).getByRole('radio', { name: copy.spendStyleNone }), 'a plan with no style keeps pace with inflation').toBeChecked()
    expect(within(dialog).queryByRole('group', { name: copy.spendStyleGuardrailsLegend }), 'no settings before a style is picked').toBeNull()
    pick(dialog, copy.spendStyleGuardrails)
    const rule = within(dialog).getByRole('group', { name: copy.spendStyleGuardrailsLegend })
    const d = guardrailsAtDefaults()
    expect(box(rule, slots.spendStyleCutAgeLabel('Alex', false))).toHaveValue(String(d.cutBeforeAge))
    expect(box(rule, slots.spendStyleRaiseAgeLabel('Alex', false))).toHaveValue(String(d.raiseBeforeAge))
    expect(box(rule, copy.spendStyleCutTriggerLabel)).toHaveValue('20')
    expect(box(rule, copy.spendStyleRaiseTriggerLabel)).toHaveValue('20')
    expect(box(rule, copy.spendStyleCutSizeLabel)).toHaveValue('10')
    expect(box(rule, copy.spendStyleRaiseSizeLabel)).toHaveValue('10')
    expect(within(rule).getByRole('checkbox', { name: copy.spendStyleSkipLabel })).toBeChecked()
    expect(within(rule).getByRole('group', { name: copy.spendStyleStartLegend })).toBeInTheDocument()
    expect(within(rule).getByRole('radio', { name: slots.spendStyleStartThisYear(null) }), 'calculated by default').toBeChecked()
    expect(within(rule).getByRole('group', { name: copy.spendStyleCutLegend })).toBeInTheDocument()
    expect(within(rule).getByRole('group', { name: copy.spendStyleRaiseLegend })).toBeInTheDocument()
    expect(within(dialog).queryByRole('textbox', { name: slots.spendStyleHoldLabel('year') }), 'with a budget the hold question does not appear').toBeNull()
    expect(within(dialog).queryByRole('textbox', { name: slots.spendStyleHoldLabel('month') })).toBeNull()
    type(box(rule, copy.spendStyleCutSizeLabel), '15')
    act(() => fireEvent.click(within(rule).getByRole('checkbox', { name: copy.spendStyleSkipLabel })))
    save(dialog)
    expect(model.getSnapshot().draft.spendingStyle).toEqual({ ...d, cutSize: 0.15, skipInflationAfterLoss: false })
    expect(recompute).toHaveBeenCalledTimes(1)
  })

  it('the household’s own starting rate: the box is blank until chosen and takes focus; blank and 0 are refused by the box; a typed 4.5 saves as 0.045', () => {
    const { model, recompute } = profileStore(BUDGET)
    const before = model.getSnapshot().draft
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    pick(dialog, copy.spendStyleStartOwn)
    const own = box(dialog, copy.spendStyleStartOwnLabel)
    expect(own, 'the choice moves focus into its box').toHaveFocus()
    expect(own).toHaveValue('')
    expect(within(dialog).getByText(copy.spendStyleStartOwnHelp), 'the help line says the rate is set again on one’s own (R5f)').toBeInTheDocument()
    expect(own).not.toHaveAttribute('aria-invalid')
    const words = slots.errSpendStyleStartRate('0', '20')
    save(dialog)
    expect(refusalOf(own)).toContain(words)
    type(own, '0')
    save(dialog)
    expect(refusalOf(own), 'a typed 0 means no rails (R5n), refused where it is chosen').toContain(words)
    type(own, '20.5')
    save(dialog)
    expect(refusalOf(own)).toContain(words)
    expect(model.getSnapshot().draft, 'nothing refused reaches the store').toBe(before)
    expect(recompute).not.toHaveBeenCalled()
    type(own, '4.5')
    save(dialog)
    expect(model.getSnapshot().draft.spendingStyle).toEqual({ ...guardrailsAtDefaults(), startingRate: 0.045 })
  })

  it('each setting outside its range is refused by its own box, in the bounds’ own figures', () => {
    const { model, recompute } = profileStore(BUDGET)
    const before = model.getSnapshot().draft
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    const cases: readonly [string, string, string][] = [
      [slots.spendStyleCutAgeLabel('Alex', false), '49', slots.errSpendStyleAge(50, 120)],
      [slots.spendStyleRaiseAgeLabel('Alex', false), '121', slots.errSpendStyleAge(50, 120)],
      [copy.spendStyleCutTriggerLabel, '0', slots.errSpendStyleShare('1', '100')],
      [copy.spendStyleRaiseTriggerLabel, '101', slots.errSpendStyleShare('1', '100')],
      [copy.spendStyleCutSizeLabel, '51', slots.errSpendStyleShare('0', '50')],
      [copy.spendStyleRaiseSizeLabel, '0.001', slots.errSpendStyleShare('0', '50')],
    ]
    for (const [label, text] of cases) type(box(dialog, label), text)
    save(dialog)
    for (const [label, text, words] of cases) expect(refusalOf(box(dialog, label)), `${label} at ${text}`).toBe(words)
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
    // Floor and Ceiling's two shares, the same way.
    pick(dialog, copy.spendStyleFloorCeiling)
    const fc = within(dialog).getByRole('group', { name: copy.spendStyleFloorCeilingLegend })
    type(box(fc, copy.spendStyleLowerLabel), '101')
    type(box(fc, copy.spendStyleUpperLabel), '201')
    save(dialog)
    expect(refusalOf(box(fc, copy.spendStyleLowerLabel))).toBe(slots.errSpendStyleShare('0', '100'))
    expect(refusalOf(box(fc, copy.spendStyleUpperLabel))).toBe(slots.errSpendStyleShare('0', '200'))
    expect(model.getSnapshot().draft).toBe(before)
  })

  it('switching styles in an open drawer keeps the other style’s edits; Floor and Ceiling saves its two shares as fractions', () => {
    const { model } = profileStore(BUDGET)
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    type(box(dialog, copy.spendStyleCutSizeLabel), '12')
    pick(dialog, copy.spendStyleFloorCeiling)
    expect(within(dialog).queryByRole('group', { name: copy.spendStyleGuardrailsLegend })).toBeNull()
    type(box(dialog, copy.spendStyleLowerLabel), '25')
    pick(dialog, copy.spendStyleGuardrails)
    expect(box(dialog, copy.spendStyleCutSizeLabel), 'Guardrails’ edit kept').toHaveValue('12')
    pick(dialog, copy.spendStyleFloorCeiling)
    expect(box(dialog, copy.spendStyleLowerLabel), 'Floor and Ceiling’s edit kept').toHaveValue('25')
    save(dialog)
    expect(model.getSnapshot().draft.spendingStyle).toEqual({ ...floorCeilingAtDefaults(), lowerShare: 0.25 })
  })

  it('an age clause reads back when the first person is already past it, naming both people (R5g)', () => {
    const { model } = profileStore(BUDGET)
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    const cut = box(dialog, slots.spendStyleCutAgeLabel('Alex', false))
    expect(cut, '[test setup] Alex is 68, under 80: no read-back').not.toHaveAccessibleDescription()
    // U11 round 2, S1: Sam (70) is past 60 too, so the cut never comes, whoever is living.
    type(cut, '60')
    expect(cut).toHaveAccessibleDescription('Alex is already 68 and Sam is already 70, so this cut never comes, even if Sam is later on their own.')
    expect(box(dialog, slots.spendStyleRaiseAgeLabel('Alex', false))).not.toHaveAccessibleDescription()
  })

  // U11 round 2, S1 (tests [3]): under each age box, the line is worked from each person's own current age against that
  // box's age, in Settings' words. budgetguardrails: Alex 68, Sam 70; the second draft moves Sam to 66 (birth year
  // 2026 − 66), so Sam is under 68 and past 65.
  it('each age box’s read-back names its move, and whether the second person is past that age too', () => {
    const G = DEV_SEEDS.budgetguardrails
    const sam66 = { ...G, people: [G.people[0]!, { ...G.people[1]!, currentAge: 66, birthYear: G.startCalendarYear - 66 }] } as unknown as ScenarioDraft
    const [A, S] = [sam66.people[0]!.currentAge, sam66.people[1]!.currentAge]
    expect([A, S, G.people[1]!.currentAge], '[test setup]').toEqual([68, 66, 70])
    const ageBoxes = (draft: ScenarioDraft, cut: string, raise: string) => {
      cleanup()
      const { model } = profileStore(draft)
      const dialog = openLiving(model)
      const c = box(dialog, slots.spendStyleCutAgeLabel('Alex', false))
      const r = box(dialog, slots.spendStyleRaiseAgeLabel('Alex', false))
      type(c, cut)
      type(r, raise)
      return [c, r] as const
    }
    const one = (move: string) => `Alex is already ${A}, so this ${move} never comes while Alex is alive. If Sam is later on their own, Sam’s age is the one read.`
    let [c, r] = ageBoxes(sam66, '68', '68')
    expect(c).toHaveAccessibleDescription(one('cut'))
    expect(r).toHaveAccessibleDescription(one('raise'))
    ;[c, r] = ageBoxes(sam66, '65', '68')
    expect(c).toHaveAccessibleDescription(`Alex is already ${A} and Sam is already ${S}, so this cut never comes, even if Sam is later on their own.`)
    expect(r).toHaveAccessibleDescription(one('raise'))
    // Sam at the cut's age exactly (66) has reached it.
    ;[c, r] = ageBoxes(sam66, '66', '80')
    expect(c).toHaveAccessibleDescription(`Alex is already ${A} and Sam is already ${S}, so this cut never comes, even if Sam is later on their own.`)
    expect(r).not.toHaveAccessibleDescription()
    ;[c, r] = ageBoxes(G, '65', '68')
    expect(c).toHaveAccessibleDescription(`Alex is already ${A} and Sam is already 70, so this cut never comes, even if Sam is later on their own.`)
    expect(r).toHaveAccessibleDescription(`Alex is already ${A} and Sam is already 70, so this raise never comes, even if Sam is later on their own.`)
  })

  it('a household already retired: the first choice quotes this year’s own share, the figure the Snapshot ring prints; a working household’s does not', () => {
    const { model } = profileStore(BUDGET)
    const dialog = openLiving(model, { startRateNow: 0.0412 })
    pick(dialog, copy.spendStyleGuardrails)
    expect(within(dialog).getByRole('radio', { name: slots.spendStyleStartThisYear('4.1') })).toBeChecked()
    cleanup()
    const working = profileStore(DEV_SEEDS.date)
    const d2 = openLiving(working.model)
    pick(d2, copy.spendStyleGuardrails)
    expect(within(d2).getByRole('radio', { name: copy.spendStyleStartWorkedOut })).toBeChecked()
  })

  // U11's H1: this year's share is the engine's first-year draw on the SAVED spending. With the spending edited in the
  // drawer it would sit beside a figure it was never worked out from, so the section prints its no-figure forms until the
  // Save's answer lands, and the figure comes back once the edit is undone.
  it('one figure: with the spending edited in the drawer, no share-based figure prints; undone, the figure is back', () => {
    const { model } = profileStore(RETIRED)
    const dialog = openLiving(model, { startRateNow: 0.08 })
    pick(dialog, copy.spendStyleGuardrails)
    const level = () => dialog.querySelector('[data-spend-style-level-line]')!.textContent
    // 8.0%, and 80% of it: 6.4% (hand arithmetic).
    expect(within(dialog).getByRole('radio', { name: 'Worked out from this year’s own figures: about 8.0% of your savings' }), 'a style picked is no spending edit').toBeChecked()
    expect(level()).toBe('A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started: under about 6.4%, when it starts at about 8.0%.')
    type(box(dialog, copy.spendLabel), '7,800') // the seed's $6,500 a month, 20% higher
    expect(within(dialog).getByRole('radio', { name: 'Worked out from this year’s own figures' })).toBeChecked()
    expect(level()).toBe('A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started.')
    expect(dialog.textContent).not.toContain('8.0%')
    type(box(dialog, copy.spendLabel), '6,500')
    expect(within(dialog).getByRole('radio', { name: 'Worked out from this year’s own figures: about 8.0% of your savings' })).toBeChecked()
  })

  it('a budget: with a line’s amount edited, a typed start’s triggers move in words and the level line names no share this year', () => {
    const { model } = profileStore(DEV_SEEDS.budgetguardrails)
    const dialog = openLiving(model, { startRateNow: 0.0419674 })
    const rule = within(dialog).getByRole('group', { name: copy.spendStyleGuardrailsLegend })
    pick(dialog, copy.spendStyleStartOwn)
    type(box(dialog, copy.spendStyleStartOwnLabel), '5')
    const level = () => dialog.querySelector('[data-spend-style-level-line]')!.textContent
    // [test setup] the saved lines: 5 ÷ 4.19674 scales the cut's 1.2 to about 1.43 (the U10 walk's arm above).
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel))).toContain('your plan draws about 4.2% this year, a cut needs the spending share to be more than about 1.43 times')
    expect(level()).toContain('This year your plan draws about 4.2%, above that line.')
    act(() => fireEvent.click(dialog.querySelector<HTMLElement>('[data-line-edit]')!))
    const amount = within(dialog).getAllByRole('textbox', { name: copy.budgetAmountLabel })[0]!
    const saved = (amount as HTMLInputElement).value
    type(amount, '30,000')
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel))).toBe(
      'The 5% you chose moves this line: where it is above what your plan draws this year, a cut comes later; where it is below, sooner.',
    )
    expect(describedBy(box(rule, copy.spendStyleRaiseTriggerLabel))).toContain(
      'The 5% you chose moves this line: where it is above what your plan draws this year, a raise comes sooner; where it is below, later.',
    )
    expect(level()).toBe('A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started: under 4%, when it starts at 5%.')
    expect(dialog.textContent).not.toContain('4.2%')
    type(amount, saved)
    expect(level()).toContain('This year your plan draws about 4.2%, above that line.')
  })

  it('what counts as a spending edit is buildLiving’s own: the approach, the lines, the figure, its unit; a style or the survivor’s share is not', () => {
    const one = livingFormFrom(RETIRED)
    expect(livingSpendingStaged(one, one)).toBe(false)
    expect(livingSpendingStaged(one, { ...one, style: 'guardrails' })).toBe(false)
    expect(livingSpendingStaged(one, { ...one, survivor: 0.5 })).toBe(false)
    expect(livingSpendingStaged(one, { ...one, entered: 7_800 })).toBe(true)
    expect(livingSpendingStaged(one, { ...one, period: 'year' })).toBe(true)
    expect(livingSpendingStaged(one, { ...one, approach: 'budget' })).toBe(true)
    const lines = livingFormFrom(BUDGET)
    expect(livingSpendingStaged(lines, lines)).toBe(false)
    expect(livingSpendingStaged(lines, { ...lines, lines: lines.lines.slice(1) })).toBe(true)
    expect(livingSpendingStaged(lines, { ...lines, approach: 'one' })).toBe(true)
  })
})

describe('the hold question (R8, KTD13, KTD14)', () => {
  it('shows only on a plan with no budget once a style is picked, its label naming the month the spending is typed in', () => {
    const { model } = profileStore(RETIRED)
    const dialog = openLiving(model)
    expect(within(dialog).queryByRole('textbox', { name: slots.spendStyleHoldLabel('month') }), 'not before a style is picked').toBeNull()
    pick(dialog, copy.spendStyleFloorCeiling)
    const hold = box(dialog, slots.spendStyleHoldLabel('month'))
    expect(hold).toHaveValue('')
    expect(hold).toHaveAccessibleDescription(slots.spendStyleHoldHelp(null, null))
  })

  it('Save refuses a blank figure, one above the spending and one below the entered medical, each by the field; nothing reaches the store', () => {
    const { model, recompute } = profileStore(withMedical(RETIRED, 6_000))
    const before = model.getSnapshot().draft
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    const hold = box(dialog, slots.spendStyleHoldLabel('month'))
    save(dialog)
    expect(refusalOf(hold), 'a blank is not answered, never $0').toBe(copy.errSpendStyleHoldBlank)
    type(hold, '6,600') // the spending is $6,500 a month
    save(dialog)
    // Read as the household reads it: both figures in their own period, with the dollar sign.
    expect(refusalOf(hold)).toBe('That’s more than your spending, $6,500 a month. What has to hold can be all of it, but no more.')
    type(hold, '400') // $4,800 a year, under the $6,000 of medical
    save(dialog)
    expect(refusalOf(hold)).toBe('That’s less than your out-of-pocket medical, $6,000 a year ($500 a month), which is part of what has to hold.')
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
    // The edge holds: a figure equal to the whole spending (strict, as `holdFigureNotes` reads).
    type(hold, '6,500')
    save(dialog)
    expect(model.getSnapshot().draft.holdFigureReal).toBe(78_000)
  })

  it('a figure a later edit elsewhere left across a line is said at open, by the field, before any Save (KTD13)', () => {
    // The Medical drawer raised the medical above a saved hold figure: that edit is never refused, so this drawer says it.
    const crossed: ScenarioDraft = { ...withMedical(RETIRED, 30_000), spendingStyle: guardrailsAtDefaults(), holdFigureReal: 24_000 }
    const { model } = profileStore(crossed)
    const dialog = openLiving(model)
    const hold = box(dialog, slots.spendStyleHoldLabel('month'))
    expect(hold).toHaveValue('2,000')
    expect(refusalOf(hold)).toBe('That’s less than your out-of-pocket medical, $30,000 a year ($2,500 a month), which is part of what has to hold.')
    cleanup()
    // A plan whose figures cross neither line opens with nothing said.
    const fine = profileStore({ ...withMedical(RETIRED, 6_000), spendingStyle: guardrailsAtDefaults(), holdFigureReal: 24_000 })
    expect(box(openLiving(fine.model), slots.spendStyleHoldLabel('month'))).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('an edit staged on the style not chosen writes nothing', () => {
    const { model, recompute } = profileStore(FLOOR)
    const before = model.getSnapshot().draft
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleGuardrails)
    type(box(dialog, copy.spendStyleCutSizeLabel), '15')
    pick(dialog, copy.spendStyleFloorCeiling)
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('typed beside a monthly spending figure it is saved as twelve times it; beside a yearly one, as typed', () => {
    const monthly = profileStore(RETIRED)
    let dialog = openLiving(monthly.model)
    pick(dialog, copy.spendStyleGuardrails)
    type(box(dialog, slots.spendStyleHoldLabel('month')), '3,000')
    save(dialog)
    expect(monthly.model.getSnapshot().draft.holdFigureReal).toBe(36_000)
    cleanup()
    const yearly = profileStore({ ...RETIRED, spendEntryPeriod: 'year' })
    dialog = openLiving(yearly.model)
    pick(dialog, copy.spendStyleGuardrails)
    type(box(dialog, slots.spendStyleHoldLabel('year')), '36,000')
    save(dialog)
    expect(yearly.model.getSnapshot().draft.holdFigureReal).toBe(36_000)
    // Reopened, the saved yearly figure shows in the month again.
    cleanup()
    dialog = openLiving(monthly.model)
    expect(box(dialog, slots.spendStyleHoldLabel('month'))).toHaveValue('3,000')
  })
})

describe('keeps pace with inflation, and a budget taken in the drawer (KTD11)', () => {
  it('choosing keeps pace with inflation removes the style and keeps the hold figure', () => {
    const seed = FLOOR
    expect(seed.spendingStyle?.style, '[test setup] Floor and Ceiling with a hold figure').toBe('floor-and-ceiling')
    const { model } = profileStore(seed)
    const dialog = openLiving(model)
    pick(dialog, copy.spendStyleNone)
    expect(within(dialog).queryByRole('textbox', { name: slots.spendStyleHoldLabel('month') }), 'the question leaves with the style').toBeNull()
    save(dialog)
    const after = model.getSnapshot().draft
    expect('spendingStyle' in after).toBe(false)
    expect(after.holdFigureReal).toBe(seed.holdFigureReal)
  })

  it('a plan that takes a budget here keeps its style and loses its hold figure', () => {
    const seed = FLOOR
    const { model } = profileStore(seed)
    const form = livingFormFrom(seed)
    const line: BudgetLineItem = { id: 'line-new', category: 'food', label: 'Groceries', annualAmountReal: 40_000, tier: 'essentials', startYear: 0 }
    const res = saveEdit(model, (d) => buildLiving(d, form, { ...form, approach: 'budget', lines: [line] }), ownLivingField)
    expect(res.saved).toBe(true)
    const after = model.getSnapshot().draft
    expect(after.spendingStyle).toEqual(seed.spendingStyle)
    expect('holdFigureReal' in after).toBe(false)
  })

  it('a Save with nothing changed writes nothing over a plan that holds a style', () => {
    const { model, recompute } = profileStore(FLOOR)
    const before = model.getSnapshot().draft
    const dialog = openLiving(model)
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })
})

describe('the Living card names the style (R17)', () => {
  it('keeps pace with inflation where the plan holds none, and each rule by name', () => {
    const value = (d: ScenarioDraft) => expensesView(d).cards.find((c) => c.id === 'living')!.rows.find((r) => r.label === copy.profileRowSpendStyle)?.value
    expect(value(RETIRED)).toBe(copy.spendStyleNone)
    expect(value(FLOOR)).toBe(copy.spendStyleFloorCeiling)
    expect(value(DEV_SEEDS.budgetguardrails)).toBe(copy.spendStyleGuardrails)
  })
})

/** The words a box is read with: its help and its outside line, by `aria-describedby`, in order. */
const describedBy = (field: HTMLElement): string =>
  (field.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')

// U10's walk (b9-100): the drawer's words, typed by hand (each figure hand arithmetic from the seed).
describe('U10’s walk: what the drawer says beside each rule', () => {
  it('a budget on Guardrails: a steady market defined after the help; the essentials line ends on “A future can still run out of money.”, then what the rule never moves; each trigger’s multiple; the raise’s level line with both its ends', () => {
    const { model } = profileStore(DEV_SEEDS.budgetguardrails)
    const dialog = openLiving(model, { startRateNow: 0.0419674 })
    const help = dialog.querySelector('[data-spend-style-help]')!.textContent!
    expect(help).toContain(`${copy.spendStyleGuardrailsHelp} A steady market here means stocks and bonds each earn their own middle return every year.`)
    // U10's second read: the level budget's essential lines in dollars (A-W1 fork (a): the seed's Mortgage & taxes $18,000 +
    // utilities $4,800 + Groceries $9,600 + getting around $4,800 + Everything else $4,400 = $41,600), which ones step down
    // (A-W6), and a bill the household gave a budget line is living spending to the rule (A-H2), each its own paragraph and
    // the tax outside the rule named as the income tax the tool works out (U10's small read, L-W3).
    const paras = [...dialog.querySelectorAll('[data-spend-style-help] p')].map((p) => p.textContent)
    expect(paras).toContain(
      'A cut never asks you to spend less than the lines you marked essential: $41,600 a year. Once one of you is on your own, every essential line but Housing, Utilities and Other steps down, and so does that limit. A future can still run out of money.',
    )
    expect(paras).toContain(
      'The rule cuts and raises your living spending only. Loan payments, out-of-pocket medical and health premiums with a box of their own, and the income tax the tool works out, are never what it cuts or raises. A loan payment, premium or tax you gave a budget line is living spending to the rule: a raise lifts it too, and a cut can take it if you marked it extra. That income tax, and any health premium that depends on your income, still follow what you draw.',
    )
    // Where the style shows once saved, under the three choices (U10's small read, L-H2 fork (a)), in Settings' own words.
    expect(dialog.querySelector('[data-spend-style-shown]')!.textContent).toBe(slots.settingsSpendRuleShown('Guardrails', false))
    expect(dialog.querySelector('[data-spend-style-shown]')!.textContent).toContain('With Guardrails, the rings and the answer at the top of the page read your plan with Guardrails, with the count without it beside them.')
    expect(help, 'the drawer names the tool, never B9').not.toContain('B9')
    const rule = within(dialog).getByRole('group', { name: copy.spendStyleGuardrailsLegend })
    // With the start worked out, each trigger in the household's terms while the spending share is at 100% (A-W1 fork (a)):
    // 1 − 1 ÷ 1.2 = 16.7%, about 17% behind; 1 ÷ 0.8 − 1 = 25% ahead, exact.
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel))).toBe(
      'That’s more than 1.2 times it. While the spending share is at 100%, as it starts, that is savings more than about 17% behind where a steady market would have left them.',
    )
    // This year's 4.2% (4.19674%), and 80% of it: 3.357… prints 3.4.
    expect(describedBy(box(rule, copy.spendStyleRaiseTriggerLabel))).toBe(
      'A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started: under about 3.4%, when it starts at about 4.2%. That’s less than 0.8 times it. While the spending share is at 100%, as it starts, that is savings more than 25% ahead of where a steady market would have left them.',
    )
    // The cut in dollars from the level budget's full lines: 10% of $59,600 is $5,960, under the $18,000 of extras.
    expect(describedBy(box(rule, copy.spendStyleCutSizeLabel))).toBe('From your full $59,600 a year of lines while you are both living, that is $5,960 a year.')
    // The raise on the same basis (U10's small read, L-W2): 10% of $59,600.
    expect(describedBy(box(rule, copy.spendStyleRaiseSizeLabel))).toBe('From your full $59,600 a year of lines while you are both living, that is $5,960 a year.')
    // A typed start is exact: 80% of 5% is 4%; this year's 4.2% sits above that line (A-W4). The triggers then read the
    // typed share's scale, 5 ÷ 4.19674 (U10's small read, L-H4): 1.2 × 1.1914 = 1.43 times, savings at 1 ÷ 1.43 = 69.9% of
    // the steady path's, about 30% behind; 0.8 × 1.1914 = 0.95 times, savings at 104.9%, about 5% ahead (hand arithmetic).
    pick(dialog, copy.spendStyleStartOwn)
    type(box(dialog, copy.spendStyleStartOwnLabel), '5')
    expect(dialog.querySelector('[data-spend-style-level-line]')!.textContent).toBe(
      'A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started: under 4%, when it starts at 5%. This year your plan draws about 4.2%, above that line.',
    )
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel))).toBe(
      'Because the rule starts from 5% and your plan draws about 4.2% this year, a cut needs the spending share to be more than about 1.43 times the savings share, not 1.2 times. While the spending share is at 100%, as it starts, that is savings more than about 30% behind where a steady market would have left them.',
    )
    expect(describedBy(box(rule, copy.spendStyleRaiseTriggerLabel))).toContain(
      'Because the rule starts from 5% and your plan draws about 4.2% this year, a raise needs the spending share to be less than about 0.95 times the savings share, not 0.8 times. While the spending share is at 100%, as it starts, that is savings more than about 5% ahead of where a steady market would have left them.',
    )
    type(box(dialog, copy.spendStyleStartOwnLabel), '6')
    expect(dialog.querySelector('[data-spend-style-level-line]')!.textContent).toContain('under 4.8%, when it starts at 6%. This year your plan draws about 4.2%, under that line.')
    // U11 round 2, S3: a typed start is exact, its line "about" only where the box's grain moved it: 80% of 10.06% is
    // 8.048%, shown 8.05 (hand arithmetic).
    type(box(dialog, copy.spendStyleStartOwnLabel), '10.06')
    expect(dialog.querySelector('[data-spend-style-level-line]')!.textContent).toContain('under about 8.05%, when it starts at 10.06%. This year your plan draws about 4.2%, under that line.')
    expect(within(dialog).getByText(copy.spendStyleStartOwnHelp).textContent).toBe(
      'A share above what your plan really draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market. If one of you is later on your own, the rule starts again from that year’s own share.',
    )
    // A blank trigger box: the line keeps its own words, and the box no multiple.
    type(box(rule, copy.spendStyleRaiseTriggerLabel), '')
    expect(dialog.querySelector('[data-spend-style-level-line]')!.textContent).toBe(
      'A raise also waits on the share of your savings you draw in a year. It has to be that same percent below where it started.',
    )
  })

  it('a plan still working: the level line ends at “started.” (no one first year to quote); a typed start moves the share lines in words, no figure', () => {
    const { model } = profileStore(DEV_SEEDS.datencguardrails)
    const dialog = openLiving(model, { startRateNow: 0.0419674 })
    expect(dialog.querySelector('[data-spend-style-level-line]')!.textContent).toBe(
      'A raise also waits on the share of your savings you draw in a year. It has to be 20% below where it started.',
    )
    // U10's small read, L-H4: each future's own first-year share sets its own scale there, so no multiple prints.
    const rule = within(dialog).getByRole('group', { name: copy.spendStyleGuardrailsLegend })
    pick(dialog, copy.spendStyleStartOwn)
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel)), 'a blank typed box').toBe(
      'A share you choose moves this line in each future: where it is above what that future draws in its first year with no one working, a cut comes later there; where it is below, sooner.',
    )
    type(box(dialog, copy.spendStyleStartOwnLabel), '5')
    expect(describedBy(box(rule, copy.spendStyleCutTriggerLabel))).toBe(
      'The 5% you chose moves this line in each future: where it is above what that future draws in its first year with no one working, a cut comes later there; where it is below, sooner.',
    )
    expect(describedBy(box(rule, copy.spendStyleRaiseTriggerLabel))).toContain(
      'The 5% you chose moves this line in each future: where it is above what that future draws in its first year with no one working, a raise comes sooner there; where it is below, later.',
    )
    expect(describedBy(box(rule, copy.spendStyleRaiseTriggerLabel))).not.toMatch(/times it/)
  })

  it('one figure on Floor and Ceiling: the hold’s help names what a household cannot go without; the lower limit in dollars while both are living, and the hold named where it sits above it; no budget sentence', () => {
    const { model } = profileStore(DEV_SEEDS.floorceiling)
    const dialog = openLiving(model)
    const help = dialog.querySelector('[data-spend-style-help]')!.textContent!
    expect(help).toContain(`${copy.spendStyleFloorCeilingHelp} ${copy.spendStyleSteady}`)
    // The seed's medical card is blank (U10's small read, L-H1): any medical inside the figure steps down too.
    expect(help).toContain(
      'Once one of you is on your own, that amount steps down as the rest of your spending does. You haven’t said how much of your spending is medical, so that part steps down too. Retirement expenses asks it, and then B9 keeps it whole. A future can still run out of money.',
    )
    expect(help).not.toContain('The rule cuts and raises your living spending only.')
    const hold = box(dialog, slots.spendStyleHoldLabel('month'))
    expect(describedBy(hold)).toContain('This is the part of your spending that isn’t yours to cut. It’s what you could not go without: housing, food and other bills you can’t skip. It includes any out-of-pocket medical, and any health premium or tax')
    // $6,500 a month, no medical: 85% is $5,525 a month, exact (A-W7 fork (a)), above the seed's $3,900 hold (A-H3 (1)).
    const lower = box(dialog, copy.spendStyleLowerLabel)
    expect(describedBy(lower)).toBe('That’s $5,525 a month while you are both living, above the $3,900 that has to hold, so this limit is what stops a cut.')
    // The upper limit in dollars too (U10's small read, L-W2): 120% of $6,500 a month is $7,800.
    expect(describedBy(box(dialog, copy.spendStyleUpperLabel))).toBe('That’s $7,800 a month while you are both living.')
    type(hold, '6,000')
    expect(describedBy(lower)).toBe('That’s $5,525 a month while you are both living. The amount that has to hold is more: $6,000 a month. So the rule never asks you to spend less than that.')
    type(lower, '10')
    // 90% of $6,500 is $5,850, still under the $6,000 hold.
    expect(describedBy(lower)).toContain('That’s $5,850 a month')
    // 87.5% of $6,500 is $5,687.50: rounding moved it, so "about".
    type(lower, '12.5')
    expect(describedBy(lower)).toContain('That’s about $5,688 a month')
    // A lower limit of 0 (chair row 2): the limit is the plan's own spending, no hold named, and what the style does then.
    type(hold, '3,900')
    type(lower, '0')
    expect(describedBy(lower)).toBe(`That’s $6,500 a month while you are both living. ${copy.spendStyleLowerZero}`)
  })

  it('U10’s second read: keeps pace says a future can still run out; the skip off says what it costs; a level budget’s Floor and Ceiling gives its lower limit on the lines; a lower limit of 0 on a budget', () => {
    const { model } = profileStore(DEV_SEEDS.budgetguardrails)
    const dialog = openLiving(model)
    expect(dialog.querySelector('[data-spend-style-none-runout]'), 'no keeps-pace line under a rule').toBeNull()
    // The skip on: the cost of having it on; off: the cost of having it off (A-H5).
    expect(within(dialog).getByText(copy.spendStyleSkipHelp)).toBeInTheDocument()
    act(() => fireEvent.click(within(dialog).getByRole('checkbox', { name: copy.spendStyleSkipLabel })))
    expect(within(dialog).getByText(copy.spendStyleSkipOffHelp)).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.spendStyleSkipHelp)).toBeNull()
    // Floor and Ceiling on the level budget (A-W1 fork (a), A§8.1): 85% of $59,600 is $50,660, above the $41,600 of
    // essential lines, the $6,000 of medical on top.
    pick(dialog, copy.spendStyleFloorCeiling)
    const lower = box(dialog, copy.spendStyleLowerLabel)
    expect(describedBy(lower)).toBe(
      'That’s $50,660 a year on your $59,600 of lines while you are both living, above the $41,600 of lines you marked essential, so this limit is what stops a cut. Your $6,000 of out-of-pocket medical comes on top.',
    )
    // The upper limit on the lines (L-W2): 120% of $59,600 is $71,520; and the shown line names the rule now chosen.
    expect(describedBy(box(dialog, copy.spendStyleUpperLabel))).toBe('That’s $71,520 a year on your $59,600 of lines while you are both living. Your $6,000 of out-of-pocket medical comes on top.')
    expect(dialog.querySelector('[data-spend-style-shown]')!.textContent).toBe(slots.settingsSpendRuleShown('Floor and Ceiling', false))
    // 40% below: $35,760, under the essentials, which stop a cut first.
    type(lower, '40')
    expect(describedBy(lower)).toBe(
      'That’s $35,760 a year on your $59,600 of lines while you are both living. The lines you marked essential, $41,600 a year, are more, so the rule never asks you to spend less than that. Your $6,000 of out-of-pocket medical comes on top.',
    )
    type(lower, '0')
    expect(describedBy(lower)).toBe(`That’s $59,600 a year on your $59,600 of lines while you are both living. Your $6,000 of out-of-pocket medical comes on top. ${copy.spendStyleLowerZero}`)
    // Keeps pace (A-H4 fork (b)): the run-out line under the three choices, and only then.
    pick(dialog, copy.spendStyleNone)
    expect(dialog.querySelector('[data-spend-style-none-runout]')!.textContent).toBe('A future can still run out of money.')
    expect(dialog.querySelector('[data-spend-style-shown]'), 'no shown line with no rule').toBeNull()
  })
})

// U11's fix round 1, part A: the drawer's items.
describe('U11’s part A in the drawer', () => {
  // A9 (view-tests [1]), the drawer's twin of Settings' pin: the seed's $6,500 a month ($78,000 a year) with $6,000 of
  // medical held whole leaves $72,000 of living spending; 85% of it plus $6,000 is $67,200, $5,600 a month, above the
  // $3,900 hold; 120% of it plus $6,000 is $92,400, $7,700 a month (hand arithmetic).
  it('A9: Floor and Ceiling’s limit dollars with a medical card hold the medical whole', () => {
    const { model } = profileStore(withMedical(FLOOR, 6_000))
    const dialog = openLiving(model)
    expect(describedBy(box(dialog, copy.spendStyleLowerLabel))).toBe('That’s $5,600 a month while you are both living, above the $3,900 that has to hold, so this limit is what stops a cut.')
    expect(describedBy(box(dialog, copy.spendStyleUpperLabel))).toBe('That’s $7,700 a month while you are both living.')
  })

  // A7 (design-law [6](a)): the skip box is described by its help, the help that matches the box's state.
  it('A7: the skip box carries its help as its description, on and off', () => {
    const { model } = profileStore(DEV_SEEDS.budgetguardrails)
    const dialog = openLiving(model)
    const skip = within(dialog).getByRole('checkbox', { name: copy.spendStyleSkipLabel })
    expect(skip).toHaveAccessibleDescription(copy.spendStyleSkipHelp)
    act(() => fireEvent.click(skip))
    expect(skip).toHaveAccessibleDescription(copy.spendStyleSkipOffHelp)
  })

  // A6 (design-law [1]): a refused Save brings its first refusal into view, with no move of focus (the phone keyboard
  // would cover the box). On `retired` with Guardrails picked, the blank hold is the only refusal.
  it('A6: a refused Save scrolls the first refusal into view after two frames, focus left where it was', async () => {
    const calls: { el: Element; arg: unknown }[] = []
    const proto = Element.prototype as unknown as { scrollIntoView?: (arg?: unknown) => void }
    const was = proto.scrollIntoView
    proto.scrollIntoView = function (this: Element, arg?: unknown) {
      calls.push({ el: this, arg })
    }
    const frames = () =>
      act(async () => {
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
      })
    try {
      const { model } = profileStore(RETIRED)
      const dialog = openLiving(model)
      pick(dialog, copy.spendStyleGuardrails)
      await frames() // the drawer's own focus on open (its title) lands first
      expect(calls, 'nothing scrolled before a Save').toEqual([])
      // A real press focuses Save before its click (the kit never blurs Save itself); fireEvent does not, so focus it here.
      const focused = within(dialog).getByRole('button', { name: copy.profileDrawerSave })
      act(() => focused.focus())
      save(dialog)
      const hold = box(dialog, slots.spendStyleHoldLabel('month'))
      expect(hold).toHaveAttribute('aria-invalid', 'true')
      await frames()
      expect(calls).toEqual([{ el: hold, arg: { block: 'center' } }])
      expect(document.activeElement, 'no focus move').toBe(focused)
    } finally {
      if (was === undefined) delete proto.scrollIntoView
      else proto.scrollIntoView = was
    }
  })
})
