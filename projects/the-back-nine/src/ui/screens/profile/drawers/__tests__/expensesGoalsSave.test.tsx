// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { applyBundle } from '@intake/whatIf'
import { isDateRoute, missingRequiredFacts } from '@intake/intakeMap'
import { carriedPrices } from '@intake/marketplaceFigures'
import { formatMoney } from '@intake/moneyFormat'
import { workingYearCostStaleness } from '@intake/workingYearQuote'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { refusalWords } from '../../../../workbench/railChrome'
import { FULL, GOVERNED } from '../../../../workbench/__tests__/factDrafts'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { saveEdit } from '../drawerSave'
import { buildPerson, ownPersonField, personFormFrom } from '../familyFields'
import { buildLiving, livingFormFrom, ownLivingField } from '../expensesFields'
import { buildWorkingCost, ownWorkingCostField, withBoxes, workingCostFormFrom, workingCostTouches, type WorkingCostForm } from '../workingCostFields'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * Expenses' and Goals' Saves (Act 6 · RC13b), on the real store: the worksheet's refusals and its delete, the survivor's
 * share, and the working-years drawer as the W step's one home after the walk (its gate, its period, its
 * stale face and Keep, the pay check spec's laws on `?seed=datecoststale` and `?seed=datesaved`). Nothing refused reaches
 * the store and no recompute is sent.
 */
afterEach(cleanup)

/** His sit-down's note 28: a line at its defaults folds its year, repeat and cost-change boxes behind "More options". */
const unfold = (el: HTMLElement): HTMLElement => {
  const more = el.querySelector<HTMLElement>('[data-budget-more-options]')
  if (more !== null) act(() => fireEvent.click(more))
  return el
}

describe('the budget worksheet', () => {
  it('deleting a budget line a kept what-if names: Save passes, and the what-if then refuses by name, never aimed at another line', () => {
    const lever = FULL.keptWhatIfs![0]!.levers.find((l) => l.kind === 'spending')!
    expect(applyBundle(GOVERNED, [lever], BALANCES_YEAR).ok, '[test setup] the what-if runs while the line stands').toBe(true)
    const { model, recompute } = profileStore(GOVERNED)
    const seed = livingFormFrom(GOVERNED)
    const res = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, lines: seed.lines.filter((l) => l.id !== 'line-travel') }), ownLivingField)
    expect(res.saved).toBe(true)
    expect(recompute).toHaveBeenCalledTimes(1)
    const after = model.getSnapshot().draft
    expect(after.budget?.map((l) => l.id)).toEqual(['line-housing', 'line-food'])
    const applied = applyBundle(after, [lever], BALANCES_YEAR)
    expect(applied.ok).toBe(false)
    if (applied.ok) return
    expect(applied.refusal).toEqual({ kind: 'line-gone', lineId: 'line-travel' })
    expect(refusalWords(applied.refusal, after.startCalendarYear)).toBe(copy.workbenchRailRefusedLineGone)
  })

  it('a worksheet with nothing in it over no budget says so, and a line in error blocks: under the lines, the store untouched', () => {
    const retired = DEV_SEEDS.retired
    const { model, recompute } = profileStore(retired)
    const before = model.getSnapshot().draft
    const seed = livingFormFrom(retired)
    const empty = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, approach: 'budget' }), ownLivingField)
    expect(empty.saved || empty.check.fields.lines).toBe(copy.budgetApplyEmpty)
    const blank = { id: 'x', category: 'food', label: '', annualAmountReal: Number.NaN, tier: 'essentials', startYear: 0 } as const
    const blocked = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, approach: 'budget', lines: [blank] }), ownLivingField)
    expect(blocked.saved || blocked.check.fields.lines).toBe(copy.budgetApplyBlocked)
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  // The register pass of milestone 3's review: "From year 3" was left for the household to add up.
  it('on the all-retired route each From and Through box names its calendar year (never under a blank box); the date route names none', () => {
    const retired = DEV_SEEDS.budget
    expect(isDateRoute(retired), '[test setup] all retired').toBe(false)
    const start = retired.startCalendarYear
    render(<DrawerFor target={{ kind: 'living' }} model={profileStore(retired).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const row = screen.getByRole('dialog').querySelector<HTMLElement>('[data-budget-line]')!
    act(() => fireEvent.click(row.querySelector<HTMLElement>('[data-line-edit]')!))
    const from = within(unfold(row)).getByLabelText(copy.budgetWindowFromLabel)
    const through = within(unfold(row)).getByLabelText(copy.budgetWindowThroughLabel)
    expect(from).toHaveAccessibleDescription(slots.budgetWindowYearIs(start))
    expect(within(row).getAllByText(/^That’s \d{4}\.$/), 'a lifelong line: none under the blank Through').toHaveLength(1)
    act(() => through.focus())
    fireEvent.change(through, { target: { value: '3' } })
    act(() => through.blur())
    expect(through).toHaveAccessibleDescription(slots.budgetWindowYearIs(start + 3))
    cleanup()
    expect(isDateRoute(GOVERNED), '[test setup] a working household').toBe(true)
    render(<DrawerFor target={{ kind: 'living' }} model={profileStore(GOVERNED).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(within(screen.getByRole('dialog')).queryAllByText(/^That’s \d{4}\.$/)).toHaveLength(0)
  })

  it('every line removed over a governing budget is the way back to one figure: the total kept, the budget gone (never `budget: []`)', () => {
    const { model } = profileStore(GOVERNED)
    const seed = livingFormFrom(GOVERNED)
    const res = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, lines: [] }), ownLivingField)
    expect(res.saved).toBe(true)
    expect(model.getSnapshot().draft.budget).toBeUndefined()
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(GOVERNED.annualSpendingReal)
  })

  // U11's A1 (saved-shape [1]): the escape over a plan that holds a style would save the style with no budget and no hold
  // figure, a shape the drawer refuses everywhere else. It is refused under the lines (the worksheet face draws no hold
  // box), on the drawer itself, and nothing reaches the store; the two roads out (the one-figure face with its hold, keeps
  // pace) still save.
  it('every line removed over a budget plan that holds a style is refused under the lines; the store untouched', () => {
    for (const start of [DEV_SEEDS.budgetguardrails, DEV_SEEDS.dateguardrails, { ...DEV_SEEDS.budgetguardrails, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft]) {
      expect(start.spendingStyle, '[test setup] a style').toBeDefined()
      expect(start.holdFigureReal, '[test setup] no hold under a budget').toBeUndefined()
      const { model, recompute } = profileStore(start)
      render(<DrawerFor target={{ kind: 'living' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
      const dialog = screen.getByRole('dialog', { name: copy.profileKindLiving })
      const remove = () => within(dialog).queryAllByRole('button', { name: /^Delete / })
      expect(remove().length, '[test setup] the worksheet draws its lines').toBeGreaterThan(0)
      while (remove().length > 0) act(() => fireEvent.click(remove()[0]!))
      act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
      const words = slots.errSpendStyleEscapeNoHold(start.spendingStyle!.style === 'guardrails' ? 'Guardrails' : 'Floor and Ceiling')
      expect(dialog.querySelector('[data-budget-refused]')).toHaveTextContent(words)
      expect(model.getSnapshot().draft, 'nothing refused reaches the store').toBe(start)
      expect(recompute).not.toHaveBeenCalled()
      cleanup()
    }
    // The same edit with keeps pace picked saves: the style leaves with the lines.
    const start = DEV_SEEDS.budgetguardrails
    const { model } = profileStore(start)
    const seed = livingFormFrom(start)
    expect(saveEdit(model, (d) => buildLiving(d, seed, { ...seed, lines: [], style: 'none' }), ownLivingField).saved).toBe(true)
    expect(model.getSnapshot().draft.spendingStyle).toBeUndefined()
    expect(model.getSnapshot().draft.budget).toBeUndefined()
  })
})

// Milestone 3's review, X2 and round 2: after setup the spend period's receipt is the plan at open (a one-figure amount no
// budget governs, whose draft trips the period gate: `periodGateTrips`), never setup's Complete, which passes with no
// figure under a governing budget.
describe('the Living drawer’s 12× check after setup keys on the plan at open', () => {
  function openLiving(plan: ScenarioDraft) {
    // The medical question answered where the seed leaves it blank: these arms are about the spending figure's unit alone.
    const start = plan.health.oopMedicalAnnual === undefined ? { ...plan, health: { ...plan.health, oopMedicalAnnual: 0 } } : plan
    const store = profileStore(start)
    render(<DrawerFor target={{ kind: 'living' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    return { ...store, dialog: screen.getByRole('dialog', { name: copy.profileKindLiving }) }
  }
  function typeAmount(dialog: HTMLElement, text: string) {
    const box = within(dialog).getByLabelText(copy.spendLabel)
    act(() => box.focus())
    fireEvent.change(box, { target: { value: text } })
    act(() => box.blur())
  }
  const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))

  it('(a) no figure at open: 96,000 under the pre-checked month is refused under the amount until the unit is tapped', () => {
    const { annualSpendingReal: _gone, ...rest } = DEV_SEEDS.retired
    const noFigure: ScenarioDraft = { ...rest, spendEntryPeriod: 'month' }
    expect(noFigure.budget, '[test setup] no budget governs').toBeUndefined()
    const { model, recompute, dialog } = openLiving(noFigure)
    typeAmount(dialog, '96,000')
    save(dialog)
    expect(within(dialog).getByText(copy.periodConfirmPrompt)).toBeInTheDocument()
    expect(model.getSnapshot().draft.annualSpendingReal).toBeUndefined()
    expect(recompute).not.toHaveBeenCalled()
    act(() => fireEvent.click(within(dialog).getByRole('radio', { name: copy.periodMonth })))
    save(dialog)
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(1_152_000)
  })

  it('(b) a budget plan switched to One figure: 150,000 is refused until the unit is tapped', () => {
    const { model, dialog } = openLiving(GOVERNED)
    act(() => fireEvent.click(within(dialog).getByRole('radio', { name: copy.profileLivingApproachOne })))
    typeAmount(dialog, '150,000')
    save(dialog)
    expect(within(dialog).getByText(copy.periodConfirmPrompt)).toBeInTheDocument()
    expect(model.getSnapshot().draft.budget).toBe(GOVERNED.budget)
    act(() => fireEvent.click(within(dialog).getByRole('radio', { name: copy.periodYear })))
    save(dialog)
    expect(model.getSnapshot().draft.budget).toBeUndefined()
    expect(model.getSnapshot().draft.annualSpendingReal).toBe(150_000)
  })

  // Milestone 3's review, X10: on the budget face the amount box is not drawn, so its refusal shows beside the worksheet.
  it('budget face: a $0 year-0 total refuses Save with its words beside the worksheet, never with nothing on screen', () => {
    const later = GOVERNED.budget!.map((l) => ({ ...l, startYear: Math.max(l.startYear, 1) }))
    const zero: ScenarioDraft = { ...GOVERNED, budget: later, health: { ...GOVERNED.health, oopMedicalAnnual: 0 }, annualSpendingReal: 0 }
    const { model, dialog } = openLiving(zero)
    save(dialog)
    const refusedLine = dialog.querySelector('[data-budget-refused]')
    expect(refusedLine).toHaveTextContent(copy.errSpendZero)
    expect(within(dialog).getAllByText(copy.errSpendZero)).toHaveLength(1)
    expect(model.getSnapshot().draft).toBe(zero)
  })

  it('(c) a plan opened with a one-figure amount the period gate would ask about saves an edit with no ask (its unit was answered on the road in)', () => {
    // $78,000 shown as a year's figure: at or past the $25,000 floor in its unit, so every road in asked its unit.
    const start: ScenarioDraft = { ...DEV_SEEDS.retired, spendEntryPeriod: 'year' }
    expect(start.annualSpendingReal, '[test setup] a one-figure amount').toBe(78_000)
    expect(start.budget, '[test setup] no budget governs').toBeUndefined()
    const { model, dialog } = openLiving(start)
    typeAmount(dialog, '96,000')
    save(dialog)
    expect(within(dialog).queryByText(copy.periodConfirmPrompt)).toBeNull()
    expect(model.getSnapshot().draft).toMatchObject({ annualSpendingReal: 96_000, spendEntryPeriod: 'year' })
  })

  // Milestone 3's review, round 2: a figure under the floor in its shown unit was never asked, so it is no receipt.
  it('(d) 6,500 under the untapped month (never asked): 96,000 is refused under the amount until the unit is tapped', () => {
    const start = DEV_SEEDS.retired // $78,000 a year shown as 6,500 a month, under the floor
    expect(start.spendEntryPeriod === 'month' && start.annualSpendingReal! / 12, '[test setup] 6,500 a month').toBe(6_500)
    const { model, recompute, dialog } = openLiving(start)
    typeAmount(dialog, '96,000')
    save(dialog)
    expect(within(dialog).getByText(copy.periodConfirmPrompt)).toBeInTheDocument()
    expect(model.getSnapshot().draft.annualSpendingReal, 'nothing refused reached the plan').toBe(start.annualSpendingReal)
    expect(recompute).not.toHaveBeenCalled()
    act(() => fireEvent.click(within(dialog).getByRole('radio', { name: copy.periodYear })))
    save(dialog)
    expect(model.getSnapshot().draft).toMatchObject({ annualSpendingReal: 96_000, spendEntryPeriod: 'year' })
  })

  // Milestone 3's review, round 3: the two roads that write a yearly figure without asking, the worksheet's escape and the
  // tray's spending total, wrote it under the untapped default month, so the next open read 8,000 a month or more as the
  // receipt and saved 96,000 typed there as $1,152,000 a year. Each now writes "Each year", the unit its figure came in.
  it('(e) after the worksheet’s escape or the tray’s total, the reopened drawer shows the figure under Each year and saves 96,000 as 96,000', () => {
    const governed: ScenarioDraft = { ...GOVERNED, spendEntryPeriod: 'month' }
    const escape = profileStore(governed)
    const seed = livingFormFrom(governed)
    expect(saveEdit(escape.model, (d) => buildLiving(d, seed, { ...seed, lines: [] }), ownLivingField).saved).toBe(true)
    const escaped = escape.model.getSnapshot().draft
    const totalled = applyBundle(DEV_SEEDS.retired, [{ kind: 'spending', op: 'total', annualSpendingReal: 120_000 }], BALANCES_YEAR)
    expect(totalled.ok, '[test setup] the tray’s total applies').toBe(true)
    if (!totalled.ok) return
    for (const start of [escaped, totalled.draft]) {
      expect(start.budget, '[test setup] one figure, no budget').toBeUndefined()
      expect(start.spendEntryPeriod).toBe('year')
      const { model, dialog } = openLiving(start)
      expect(within(dialog).getByRole('radio', { name: copy.periodYear })).toBeChecked()
      typeAmount(dialog, '96,000')
      save(dialog)
      expect(model.getSnapshot().draft).toMatchObject({ annualSpendingReal: 96_000, spendEntryPeriod: 'year' })
      cleanup()
    }
  })

  // Milestone 3's review, round 2: the amount's refusal belongs to the One figure face.
  it('the period prompt does not follow a switch to Budget: the worksheet never shows "tap Each month…"', () => {
    const { dialog } = openLiving(DEV_SEEDS.retired)
    typeAmount(dialog, '96,000')
    save(dialog)
    expect(within(dialog).getByText(copy.periodConfirmPrompt)).toBeInTheDocument()
    act(() => fireEvent.click(within(dialog).getByRole('radio', { name: copy.profileLivingApproachBudget })))
    expect(dialog.querySelector('[data-budget-worksheet]')).not.toBeNull()
    expect(within(dialog).queryByText(copy.periodConfirmPrompt)).toBeNull()
  })
})

describe('the survivor’s share', () => {
  it('a blank share and one over 100% refuse under its field, in the panel’s own words', () => {
    const { model } = profileStore(DEV_SEEDS.retired)
    const seed = livingFormFrom(DEV_SEEDS.retired)
    const blank = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, survivor: undefined }), ownLivingField)
    expect(blank.saved || blank.check.fields.survivor).toBe(copy.errSurvivorRatioBlank)
    const over = saveEdit(model, (d) => buildLiving(d, seed, { ...seed, survivor: 1.2 }), ownLivingField)
    expect(over.saved || over.check.fields.survivor).toBe(copy.errSurvivorRatio)
  })
})

describe('The working-years drawer: Save is the W step’s Continue', () => {
  const save = (start: ScenarioDraft, typed: Partial<Pick<WorkingCostForm, 'spending' | 'premiums' | 'period'>> | null, periodAnswered: boolean) => {
    const { model, recompute } = profileStore(start)
    const seed = workingCostFormFrom(start)
    const form = typed === null ? seed : withBoxes(start, seed, seed, typed)
    return { res: saveEdit(model, (d) => buildWorkingCost(d, seed, form), ownWorkingCostField, workingCostTouches(periodAnswered)), model, recompute }
  }

  it('a stale W saved untouched is refused, as the walk’s Continue refuses it; the store untouched', () => {
    const { res, model, recompute } = save(DEV_SEEDS.datecoststale, null, false)
    expect(res.saved).toBe(false)
    if (res.saved) return
    expect(res.check.fields.answer, 'the gate’s own words').toBeDefined()
    expect(model.getSnapshot().draft).toBe(DEV_SEEDS.datecoststale)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('THE W GAP: a working household with no W cannot Save without one (the drawer asks, as the W step does)', () => {
    const { workingYearCost: _w, workingYearLeftOver: _l, ...noW } = DEV_SEEDS.date
    const { res } = save(noW, null, false)
    expect(res.saved || res.check.fields.answer).toBeDefined()
    expect(res.saved).toBe(false)
  })

  it('a figure typed in the month view and its unit never answered asks the unit (ruling 38); answered, it saves', () => {
    // 60,000 in the month view: a year's figure typed in the wrong box (the floor's own case).
    const monthly = { spending: 60_000, premiums: 0, period: 'month' } as const
    const unasked = save(DEV_SEEDS.date, monthly, false)
    expect(unasked.res.saved || unasked.res.check.fields.spending).toBe(copy.periodConfirmPrompt)
    expect(unasked.model.getSnapshot().draft).toBe(DEV_SEEDS.date)
    const asked = save(DEV_SEEDS.date, monthly, true)
    expect(asked.res.saved).toBe(true)
    expect(asked.model.getSnapshot().draft.workingYearCost).toEqual({ kind: 'entered', amountReal: 720_000, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 0 })
  })
})

describe('the W face in its drawer (the pay check spec’s laws)', () => {
  function open(start: ScenarioDraft) {
    const store = profileStore(start)
    render(<DrawerFor target={{ kind: 'working-cost' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    return { ...store, dialog: screen.getByRole('dialog', { name: copy.profileWorkingCostName }) }
  }

  it('?seed=datecoststale: the calm stale note before any tap and no alert; the premium typed answers it, and it saves fresh', () => {
    const { model, dialog } = open(DEV_SEEDS.datecoststale)
    const note = dialog.querySelector<HTMLElement>('[data-working-cost-note]')!
    expect(note).toHaveAttribute('role', 'note')
    expect(note).toHaveTextContent(slots.workingCostStaleQuote('84,000', '78,000'))
    expect(within(dialog).queryByRole('alert')).toBeNull()
    const premiums = within(dialog).getByLabelText(copy.workingCostPremiumsLabel)
    fireEvent.change(premiums, { target: { value: '6000' } })
    act(() => fireEvent.blur(premiums))
    expect(dialog.querySelector('[data-working-cost-note]')).toBeNull()
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
    expect(model.getSnapshot().draft.workingYearCost).toMatchObject({ kind: 'entered', amountReal: 90_000, premiumsReal: 6_000 })
    expect(workingYearCostStaleness(model.getSnapshot().draft), 'the answer is fresh').toBeNull()
  })

  it('?seed=datesaved: no stale note; the money picture and the left-over question below it, "All of it" checked at its figure', () => {
    const { dialog } = open(DEV_SEEDS.datesaved)
    expect(within(dialog).queryByRole('note')).toBeNull()
    expect(within(dialog).getByLabelText(copy.workingCostSpendLabelMonth)).toHaveValue('7,000')
    const picture = dialog.querySelector('[data-money-picture]')!
    const seat = dialog.querySelector('[data-left-over-seat]')!
    expect(picture).not.toBeNull()
    expect(picture.compareDocumentPosition(seat) & Node.DOCUMENT_POSITION_FOLLOWING, 'the question sits below the whole picture').toBeTruthy()
    expect(within(seat as HTMLElement).getByRole('radio', { name: copy.workingLedgerLeftOverSaved })).toBeChecked()
    expect(seat.querySelector('[data-left-over-figure]')).toHaveTextContent(slots.workingLedgerLeftOverFigure('16,985'))
    expect(seat.querySelector('[data-left-over-line]')).toHaveTextContent(slots.workingLedgerLeftOverSavedLine('16,985'))
  })

  it('a stale W draws the left-over question’s calm waiting line, no replies, so no "saved" is stored against it', () => {
    const { dialog } = open(DEV_SEEDS.datesavedstale)
    const seat = dialog.querySelector('[data-left-over-seat]') as HTMLElement
    expect(within(seat).queryAllByRole('radio')).toHaveLength(0)
    expect(within(seat).getByRole('note')).toBeInTheDocument()
  })
})

/**
 * The left-over seat under ONE hold with the W face (build 2's KTD8), in the drawer: ported by Act 6 · RC18 from the
 * assumption panel's arms in `src/intake/__tests__/gestureHold.test.tsx` when the panel was deleted. A press while W's
 * figure has focus blurs it (the box commits into the buffer); the seat still draws the figure the press saw until one
 * task after the click, "All of it" stores that figure, and a press whose blur closes R5's gate stores nothing.
 */
describe('the W drawer’s left-over seat under one hold with the W face (ported from the panel, RC18)', () => {
  const letGo = async (): Promise<void> => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
  /** `date` with its $84,000 W ENTERED a year, so the figure box shows at once: fresh, so the seat asks (R5). Year 0's
   *  Left over, hand-derived (the build-2 record's `year0check.mts`, quoted in `workingYearCredit.test.ts`): pay 150,000 −
   *  payroll tax 11,475 − the tax on the outside income 17,540 − deposits 20,000 − W 84,000 = $16,985; W comes off year
   *  0 dollar for dollar, so W $85,000 prints $15,985 and W $101,000 prints −$15, below R5's $1. */
  const dateW = DEV_SEEDS.date.workingYearCost
  if (dateW === undefined) throw new Error('date carries a W')
  const enteredYearly: ScenarioDraft = {
    ...DEV_SEEDS.date,
    workingYearCost: { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading: dateW.stateTaxReading, premiumsReal: 0 },
  }
  function open() {
    const store = profileStore(enteredYearly)
    render(<DrawerFor target={{ kind: 'working-cost' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog', { name: copy.profileWorkingCostName })
    const seat = () => dialog.querySelector<HTMLElement>('[data-left-over-seat]')
    const figureLine = (amount: string) => within(seat()!).queryByText(slots.workingLedgerLeftOverFigure(amount))
    const allOfIt = () => within(seat()!).getByRole('radio', { name: copy.workingLedgerLeftOverSaved }).closest('label')!
    /** Type into W's figure, then the press half of a tap on `target` (its focus move blurs the figure: the commit). */
    const typeThenPress = (digits: string, target: HTMLElement) => {
      const input = within(dialog).getByLabelText(copy.workingCostSpendLabel)
      act(() => input.focus())
      fireEvent.change(input, { target: { value: digits } })
      fireEvent.pointerDown(target)
      fireEvent.mouseDown(target)
      act(() => input.blur())
    }
    const release = (target: HTMLElement) => {
      fireEvent.pointerUp(target)
      fireEvent.mouseUp(target)
      fireEvent.click(target) // the label forwards its click to the radio, in this same task
    }
    const save = () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
    return { ...store, dialog, seat, figureLine, allOfIt, typeThenPress, release, save }
  }

  it('W retyped from $84,000 to $85,000, then "All of it" pressed: the seat holds the $16,985 it showed until one task after the click, and Save stores that figure, never the $15,985 under the new W', async () => {
    const d = open()
    expect(d.figureLine('16,985'), 'the seat shows $16,985 under W $84,000').toBeInTheDocument()
    const target = d.allOfIt()
    d.typeThenPress('85000', target)
    expect(d.figureLine('16,985'), 'held at the press’s figure').toBeInTheDocument()
    expect(d.figureLine('15,985'), 'the new W’s figure has not landed in the seat').toBeNull()
    d.release(target)
    expect(d.figureLine('16,985'), 'still held in the click’s own task').toBeInTheDocument()
    await letGo()
    expect(d.figureLine('15,985'), 'the live figure under W $85,000, one task later').toBeInTheDocument()
    expect(within(d.seat()!).getByText(slots.workingLedgerLeftOverFellLine('16,985', '15,985'))).toBeInTheDocument()
    d.save()
    const saved = d.model.getSnapshot().draft
    expect(saved.workingYearCost).toMatchObject({ kind: 'entered', amountReal: 85_000 })
    expect(saved.workingYearLeftOver, 'the figure the seat showed at the press').toEqual({ kind: 'saved', quotedReal: 16_985 })
  })

  it('W retyped to $101,000, then "All of it" pressed: the held seat still offers its replies, but the blur closed R5’s gate (year 0 below $1), so the click stores nothing and the seat goes', async () => {
    const d = open()
    const target = d.allOfIt()
    d.typeThenPress('101000', target)
    expect(within(d.seat()!).getAllByRole('radio'), 'the held seat still draws its three replies').toHaveLength(3)
    d.release(target)
    await letGo()
    expect(d.seat(), 'not asked: the seat is gone').toBeNull()
    d.save()
    const saved = d.model.getSnapshot().draft
    expect(saved.workingYearCost).toMatchObject({ kind: 'entered', amountReal: 101_000 })
    expect(saved.workingYearLeftOver, 'the gate closed under the press: nothing stored').toBeUndefined()
  })
})

// His sit-down's note 26, the words-and-a-button part (26a): no plan picked yet, the benchmark stands in for it, and the
// drawer says where the discount stops, from the engine's own table.
describe('Health care before Medicare: Use the benchmark price, and the marketplace limit (note 26a)', () => {
  // Both under 65: the two prices are asked only while someone will be on the marketplace.
  const { rothConversion: _roth, ...couple } = DEV_SEEDS.health
  const two: ScenarioDraft = { ...couple, startCalendarYear: 2026, health: { ...couple.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: 1_900 } }

  it('the button copies the benchmark into the plan you’d buy; with the benchmark blank it says to enter that first', () => {
    const store = profileStore(two)
    render(<DrawerFor target={{ kind: 'health' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog', { name: copy.profileHealthName })
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.healthSameAsBenchmark })))
    expect(within(dialog).getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('1,900')
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
    expect(store.model.getSnapshot().draft.health.enrolledPremiumMonthlyToday).toBe(1_900)
    cleanup()
    render(<DrawerFor target={{ kind: 'health' }} model={profileStore({ ...two, health: { ...two.health, slcspMonthlyToday: undefined } }).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const blank = within(screen.getByRole('dialog'))
    act(() => fireEvent.click(blank.getByRole('button', { name: copy.healthSameAsBenchmark })))
    expect(blank.getByLabelText(copy.slcspLabel)).toHaveAccessibleDescription(expect.stringContaining(copy.errHealthBenchmarkFirst))
    expect(blank.getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('')
  })

  /** The drawer gives its title the focus a frame after it opens. On a slow machine that frame can land after a test's first
   *  click in a box, and the keys that follow go nowhere (a CI red, 2026-12-22), so typing waits for it. */
  const settled = () => waitFor(() => expect(screen.getByRole('heading', { name: copy.profileHealthName })).toHaveFocus())

  // His sit-down's note 39: a switched-off button never moved the cursor, so the figure never landed and the press did nothing.
  it('a real press works while the cursor is still in the benchmark box', async () => {
    render(<DrawerFor target={{ kind: 'health' }} model={profileStore({ ...two, health: { ...two.health, slcspMonthlyToday: undefined } }).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = within(screen.getByRole('dialog'))
    const user = userEvent.setup()
    await settled()
    await user.type(dialog.getByLabelText(copy.slcspLabel), '2100')
    await user.click(dialog.getByRole('button', { name: copy.healthSameAsBenchmark }))
    expect(dialog.getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('2,100')
  })

  // The review's finding 3: the press copied the last good benchmark past the refused one on screen, and could look dead.
  it('text a box couldn’t read: in the benchmark, the press copies nothing; in the plan you’d buy, the press replaces it', async () => {
    render(<DrawerFor target={{ kind: 'health' }} model={profileStore(two).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = within(screen.getByRole('dialog'))
    const user = userEvent.setup()
    const press = () => user.click(dialog.getByRole('button', { name: copy.healthSameAsBenchmark }))
    await settled()
    await user.clear(dialog.getByLabelText(copy.slcspLabel))
    await user.type(dialog.getByLabelText(copy.slcspLabel), '2,1,00')
    await press()
    expect(dialog.getByLabelText(copy.slcspLabel)).toHaveAccessibleDescription(expect.stringContaining(copy.profileInvalidMoney))
    expect(dialog.getByLabelText(copy.enrolledPremiumLabel), 'never the 1,900 that was there before').toHaveValue('')
    await user.clear(dialog.getByLabelText(copy.slcspLabel))
    await user.type(dialog.getByLabelText(copy.slcspLabel), '2100')
    await user.type(dialog.getByLabelText(copy.enrolledPremiumLabel), '2,1,00')
    await press()
    expect(dialog.getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('2,100')
    expect(dialog.getByLabelText(copy.enrolledPremiumLabel)).not.toHaveAttribute('data-typed-refused')
  })

  // Note 39: healthcare.gov can show $0 after its discount, and the run read it as free cover before 65.
  it('a $0 price is refused under its box and saves nothing; a $0 benchmark saves; a price under half the benchmark gets a note and still saves', () => {
    const store = profileStore({ ...two, health: { ...two.health, enrolledPremiumMonthlyToday: 1_800 } })
    render(<DrawerFor target={{ kind: 'health' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = within(screen.getByRole('dialog'))
    const plan = dialog.getByLabelText(copy.enrolledPremiumLabel)
    const type = (box: HTMLElement, text: string) => {
      act(() => box.focus())
      fireEvent.change(box, { target: { value: text } })
      act(() => box.blur())
    }
    const save = () => act(() => fireEvent.click(dialog.getByRole('button', { name: copy.profileDrawerSave })))
    const low = () => document.querySelector('[data-health-price-low]')
    for (const zero of ['0', '0.40']) {
      type(plan, zero)
      expect(low(), 'the refusal speaks, not the note').toBeNull()
      save()
      expect(plan, zero).toHaveAccessibleDescription(expect.stringContaining(copy.errHealthPriceZero))
      expect(store.model.getSnapshot().draft.health.enrolledPremiumMonthlyToday, zero).toBe(1_800)
    }
    type(plan, '950')
    expect(low(), 'half of 1,900 is not under half').toBeNull()
    type(plan, '900')
    expect(low()).toHaveTextContent(copy.healthPriceLow)
    expect(plan).toHaveAccessibleDescription(expect.stringContaining(copy.healthPriceLow))
    type(dialog.getByLabelText(copy.slcspLabel), '0')
    expect(low()).toBeNull()
    save()
    expect(store.model.getSnapshot().draft.health).toMatchObject({ enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 0 })
  })

  it('a couple in 2026 reads about $85,000 (4 × the 2025 poverty line for two, $21,150); the enhanced what-if has no limit', () => {
    render(<DrawerFor target={{ kind: 'health' }} model={profileStore(two).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(document.querySelector('[data-health-limit]')).toHaveTextContent(`${copy.healthDiscountFromIncome} ${slots.healthQuoteLimit('85,000', true)}`)
    cleanup()
    render(<DrawerFor target={{ kind: 'health' }} model={profileStore({ ...two, enhancedSubsidies: true }).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(document.querySelector('[data-health-limit]')).toHaveTextContent(new RegExp(`^${copy.healthDiscountFromIncome}$`))
  })
})

// Note 26b: "there should be an option for dummies like me to hit a button to use defaults". He picks his county.
describe('Health care before Medicare: B9 fills in both prices for the county he picks (note 26b)', () => {
  const nc = (health: Partial<ScenarioDraft['health']> = {}): ScenarioDraft => ({
    ...DEV_SEEDS.date,
    startCalendarYear: 2026,
    retirementState: 'NC',
    people: [{ ...DEV_SEEDS.date.people[0], currentAge: 58 }, { ...DEV_SEEDS.date.people[1]!, currentAge: 60 }],
    health: { ...DEV_SEEDS.date.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, ...health },
  })
  const open = (d: ScenarioDraft) => {
    const { model } = profileStore(d)
    render(<DrawerFor target={{ kind: 'health' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog', { name: copy.profileHealthName })
    const user = userEvent.setup()
    return {
      dialog,
      saved: () => model.getSnapshot().draft.health,
      plan: () => within(dialog).getByLabelText(copy.enrolledPremiumLabel),
      benchmark: () => within(dialog).getByLabelText(copy.slcspLabel),
      pick: async (label: string, name: string) => {
        await user.click(within(dialog).getByRole('combobox', { name: label }))
        await user.click(await screen.findByRole('option', { name }))
      },
      type: (box: HTMLElement, text: string) => {
        act(() => box.focus())
        fireEvent.change(box, { target: { value: text } })
        act(() => box.blur())
      },
      save: () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))),
    }
  }

  // His sit-down's note 38: it opened on "I'll type the prices", above eight lines about getting a quote.
  it('opens on "Choose your county" with no boxes and no quote help; either choice opens them, and a price typed before is one', async () => {
    const d = open(nc())
    const picker = within(d.dialog).getByRole('combobox', { name: copy.healthPricesCountyLabel })
    expect(picker).toHaveTextContent(copy.healthPricesChoose)
    expect(within(d.dialog).queryByLabelText(copy.enrolledPremiumLabel)).toBeNull()
    expect(within(d.dialog).queryByLabelText(copy.slcspLabel)).toBeNull()
    expect(d.dialog.querySelector('[data-health-quote-help]')).toBeNull()
    expect(d.dialog.querySelector('[data-health-limit]'), 'the discount’s limit stays').not.toBeNull()
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.plan()).toHaveValue('')
    expect(d.dialog).toHaveTextContent(slots.healthQuoteKff(2026))
    cleanup()
    const typed = open(nc({ enrolledPremiumMonthlyToday: 1_500 }))
    expect(within(typed.dialog).getByRole('combobox', { name: copy.healthPricesCountyLabel })).toHaveTextContent(copy.healthPricesOwn)
    expect(typed.plan()).toHaveValue('1,500')
  })

  it('a county fills both boxes, says what the list prints and why the box holds less, and saves the county alone', async () => {
    const d = open(nc())
    await d.pick(copy.healthPricesCountyLabel, 'Mecklenburg County')
    // $2,468.54 a month in 2027 at 57 and 59, their ages on January 1, 2026 (`marketplaceFigures.test.ts` works it by hand), taken back to 2026 by 624/703.
    expect(d.plan()).toHaveValue('2,191')
    expect(d.benchmark()).toHaveValue('2,191')
    expect(d.dialog.querySelector('[data-health-b9-list]')).toHaveTextContent(
      'At your ages on January 1, 2026, the benchmark plan in Mecklenburg County costs $2,469 a month in 2027. That is for both of you. In the boxes, B9 takes that back to 2026, because it adds each yearly rise itself.',
    )
    expect(within(d.dialog).queryByRole('button', { name: copy.healthSameAsBenchmark }), 'the plan’s box already holds it').toBeNull()
    expect(d.dialog).not.toHaveTextContent(slots.healthQuoteKff(2026))
    expect(d.dialog).toHaveTextContent(slots.healthPriceChange(2026))
    expect(d.dialog, 'the picker’s own help went with the choice').not.toHaveTextContent(copy.healthPricesHelp)
    d.save()
    expect(d.saved().marketplaceArea).toBe('37119')
    expect(d.saved().enrolledPremiumMonthlyToday, 'B9’s price is never saved as his').toBeUndefined()
    expect(d.saved().slcspMonthlyToday).toBeUndefined()
  })

  it('in the year one of them turns 65, the price says whom it is for: both are under 65 on January 1', async () => {
    const base = nc({ marketplaceArea: '37119' })
    const d = open({ ...base, people: [{ ...base.people[0], currentAge: 65 }, base.people[1]!] })
    expect(d.dialog.querySelector('[data-health-b9-list]')).toHaveTextContent('That is for Sam.')
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.dialog).toHaveTextContent('Get one quote for everyone still under 65 at the end of 2026. Use your ages on January 1, 2026.')
  })

  it('both under 65 and one of them on a former employer’s plan: the price and the quote name the other one', async () => {
    const d = open(nc({ marketplaceArea: '37119', preMedicareCoverByPerson: [{ kind: 'former-employer', premiumMonthlyToday: 420 }, { kind: 'marketplace' }] }))
    // Sam reaches 60 this year, so 59 on January 1: $1,274.92 (`marketplaceFigures.test.ts`).
    expect(d.dialog.querySelector('[data-health-b9-list]')).toHaveTextContent(
      'At Sam’s age on January 1, 2026, the benchmark plan in Mecklenburg County costs $1,275 a month in 2027. That is for Sam.',
    )
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.dialog).toHaveTextContent('Get a quote for Sam only. Use Sam’s age on January 1, 2026.')
  })

  it('typed over, a price is his and saves; cleared, B9’s comes back', () => {
    const d = open(nc({ marketplaceArea: '37119' }))
    d.type(d.plan(), '1,900')
    expect(d.dialog).toHaveTextContent(copy.healthPriceYours)
    d.type(d.plan(), '')
    expect(d.plan()).toHaveValue('2,191')
    d.type(d.plan(), '1,900')
    d.save()
    expect(d.saved()).toMatchObject({ marketplaceArea: '37119', enrolledPremiumMonthlyToday: 1_900 })
    expect(d.saved().slcspMonthlyToday).toBeUndefined()
  })

  it('back to typing them gives back what was typed before the pick', async () => {
    const d = open(nc({ enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 }))
    await d.pick(copy.healthPricesCountyLabel, 'Wake County')
    expect(d.plan()).not.toHaveValue('1,500')
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.plan()).toHaveValue('1,500')
    expect(d.benchmark()).toHaveValue('1,400')
    d.save()
    expect(d.saved()).toMatchObject({ enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 })
    expect(d.saved().marketplaceArea).toBeUndefined()
  })

  // The yearly update: his plan moved to 2027 with prices typed for 2026 in it.
  describe('prices he entered for an earlier year', () => {
    const moved = asOfYear(nc({ enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 }), 2027)
    const now = carriedPrices(moved)!
    const line = (dialog: HTMLElement) => dialog.querySelector('[data-health-prices-carried]')

    it('the boxes hold 2027’s, worked out from them, the line says what he entered, and a Save that changes no price keeps both', () => {
      const d = open(moved)
      expect(now.enrolled!, '[non-vacuity]').toBeGreaterThan(1_650)
      expect(d.plan()).toHaveValue(formatMoney(now.enrolled!))
      expect(d.benchmark()).toHaveValue(formatMoney(now.slcsp!))
      expect(line(d.dialog)).toHaveTextContent(
        'For 2026, you entered $1,500 a month for the plan you’d buy and $1,400 for the benchmark plan. B9 works out 2027’s prices from those. The boxes show them. Enter new prices to replace them.',
      )
      expect(d.plan()).toHaveAccessibleDescription(expect.stringContaining('For 2026, you entered'))
      d.save()
      expect(d.saved()).toStrictEqual(moved.health)
    })

    it('one new price drops the year, and the other stays at the 2027 price its box showed', () => {
      const d = open(moved)
      d.type(d.benchmark(), '1,800')
      expect(line(d.dialog)).toHaveTextContent(/^For 2026, you entered \$1,500 a month for the plan you’d buy\. B9 works out 2027’s price from that\. Its box shows it\. Enter a new price to replace it\.$/)
      d.save()
      expect(d.saved()).toMatchObject({ enrolledPremiumMonthlyToday: now.enrolled, slcspMonthlyToday: 1_800 })
      expect('marketplaceQuoteYear' in d.saved()).toBe(false)
    })

    it('“Use the benchmark price” copies 2027’s benchmark, never the 2026 one', () => {
      const d = open(moved)
      act(() => fireEvent.click(within(d.dialog).getByRole('button', { name: copy.healthSameAsBenchmark })))
      d.save()
      expect(d.saved()).toMatchObject({ enrolledPremiumMonthlyToday: now.slcsp, slcspMonthlyToday: now.slcsp })
      expect('marketplaceQuoteYear' in d.saved()).toBe(false)
    })

    it('a county picked over them leaves no price of his and no year', async () => {
      const d = open(moved)
      await d.pick(copy.healthPricesCountyLabel, 'Mecklenburg County')
      expect(line(d.dialog)).toBeNull()
      d.save()
      expect(d.saved()).toMatchObject({ marketplaceArea: '37119', enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined })
      expect('marketplaceQuoteYear' in d.saved()).toBe(false)
    })

    it('a plan that never moved shows no line', () => {
      expect(line(open(nc({ enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 })).dialog)).toBeNull()
    })
  })

  // The review's first find: "I'll type the prices" wiped a price marked "Your price", and Save kept the blank.
  it('a price typed over B9’s stays his: through another county, and back to typing them', async () => {
    const d = open(nc({ marketplaceArea: '37119', enrolledPremiumMonthlyToday: 1_900 }))
    await d.pick(copy.healthPricesCountyLabel, 'Wake County')
    expect(d.plan()).toHaveValue('1,900')
    expect(d.benchmark(), 'B9’s own moves with the county').not.toHaveValue('2,191')
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.plan()).toHaveValue('1,900')
    expect(d.benchmark()).toHaveValue('')
    d.save()
    expect(d.saved().enrolledPremiumMonthlyToday).toBe(1_900)
  })

  it('a pick fills a box holding text it couldn’t read; until the plan reaches the list’s year the help says which year’s price to type', async () => {
    const d = open(nc())
    await d.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(d.dialog).toHaveTextContent(slots.healthQuoteYear(2026, 2027))
    d.type(d.plan(), '1,2,3')
    await d.pick(copy.healthPricesCountyLabel, 'Mecklenburg County')
    expect(d.plan()).toHaveValue('2,191')
    expect(d.plan()).not.toHaveAttribute('data-typed-refused')
    cleanup()
    const caughtUp = open({ ...nc(), startCalendarYear: 2027 })
    await caughtUp.pick(copy.healthPricesCountyLabel, copy.healthPricesOwn)
    expect(caughtUp.dialog).toHaveTextContent(slots.healthQuoteKff(2027))
    expect(caughtUp.dialog).not.toHaveTextContent('makes your costs look too high')
  })

  it('with no state or an age missing it says what Family owes; in a state B9 has no prices for it says so', () => {
    const base = nc()
    open({ ...base, retirementState: undefined })
    expect(document.querySelector('[data-health-places]')).toHaveTextContent(copy.healthPricesNeedFamily)
    cleanup()
    open({ ...base, people: [{ ...base.people[0], currentAge: undefined }, base.people[1]!] })
    expect(document.querySelector('[data-health-places]')).toHaveTextContent(copy.healthPricesNeedFamily)
    cleanup()
    for (const currentAge of [20, 21]) {
      open({ ...base, people: [base.people[0], { ...base.people[1]!, currentAge }] })
      expect(document.querySelector('[data-health-places]'), `reaching ${currentAge}`).toHaveTextContent(slots.healthPricesTooYoung(2026))
      cleanup()
    }
    open({ ...base, retirementState: 'elsewhere' })
    expect(document.querySelector('[data-health-places]')).toHaveTextContent(copy.healthPricesElsewhere)
  })
})

describe('Medicare’s two years of income: the later one alone is refused', () => {
  const { irmaaMagiSeed: _seed, ...health } = DEV_SEEDS.retired.health
  const openAt = (seed?: readonly number[]) => {
    const store = profileStore({ ...DEV_SEEDS.retired, health: { ...health, ...(seed !== undefined ? { irmaaMagiSeed: seed } : {}) } })
    let closed = 0
    render(<DrawerFor target={{ kind: 'medicare' }} model={store.model} open readOnly={false} onClose={() => { closed += 1 }} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = within(screen.getByRole('dialog'))
    const first = DEV_SEEDS.retired.startCalendarYear
    return {
      ...store,
      closed: () => closed,
      older: dialog.getByLabelText(slots.irmaaSeedLabel(first - 2)),
      newer: dialog.getByLabelText(slots.irmaaSeedLabel(first - 1)),
      words: slots.errIrmaaSeedOlderBlank(first - 2, first - 1),
      type: (box: HTMLElement, text: string) => {
        act(() => box.focus())
        fireEvent.change(box, { target: { value: text } })
        act(() => box.blur())
      },
      save: () => act(() => fireEvent.click(dialog.getByRole('button', { name: copy.profileDrawerSave }))),
    }
  }

  it('says so under the older box, keeps what he typed, and saves once either box answers it', () => {
    const d = openAt()
    const before = d.model.getSnapshot().draft
    d.type(d.newer, '75,000')
    d.save()
    expect(d.older).toHaveAccessibleDescription(expect.stringContaining(d.words))
    expect(d.newer).toHaveValue('75,000')
    expect(d.model.getSnapshot().draft, 'the plan is untouched').toBe(before)
    expect(d.recompute).not.toHaveBeenCalled()
    d.type(d.newer, '')
    expect(d.older, 'clearing the later one answers it').not.toHaveAccessibleDescription(expect.stringContaining(d.words))
    d.type(d.newer, '75,000')
    d.type(d.older, '80,000')
    d.save()
    expect(d.model.getSnapshot().draft.health.irmaaMagiSeed).toEqual([80_000, 75_000])
    expect(d.closed()).toBe(1)
  })

  it('the older box cleared later is refused too; the older alone saves', () => {
    const d = openAt([80_000, 75_000])
    const before = d.model.getSnapshot().draft
    d.type(d.older, '')
    d.save()
    expect(d.older).toHaveAccessibleDescription(expect.stringContaining(d.words))
    expect(d.model.getSnapshot().draft).toBe(before)
    cleanup()
    const alone = openAt()
    alone.type(alone.older, '80,000')
    alone.save()
    expect(alone.model.getSnapshot().draft.health.irmaaMagiSeed).toEqual([80_000])
  })
})

// Schema version 39: which cover each of them has until Medicare, and the two questions about the one who stopped.
describe('Health care before Medicare: whose cover is what (health cover before 65)', () => {
  const { rothConversion: _roth, ...COUPLE } = DEV_SEEDS.health // Alex 61 and Sam 59, both stopped
  const open = (d: ScenarioDraft) => {
    cleanup()
    const { model, recompute } = profileStore(d)
    render(<DrawerFor target={{ kind: 'health' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog', { name: copy.profileHealthName })
    const cover = (i: 0 | 1) => dialog.querySelector<HTMLElement>(`[data-health-cover="${i}"]`)
    const radio = (group: string, name: string, within_: HTMLElement = dialog) =>
      within(within(within_).getByRole('group', { name: group })).getByRole('radio', { name })
    return {
      dialog,
      cover,
      recompute,
      draft: () => model.getSnapshot().draft,
      kind: (i: 0 | 1, name: string) => radio(copy.healthCoverLegend, name, cover(i)!),
      pick: (i: 0 | 1, name: string) => act(() => fireEvent.click(radio(copy.healthCoverLegend, name, cover(i)!))),
      answer: (group: string, name: string) => act(() => fireEvent.click(radio(group, name))),
      price: (i: 0 | 1) => within(cover(i)!).queryByLabelText(copy.healthOtherPriceLabel),
      quote: () => [copy.enrolledPremiumLabel, copy.slcspLabel].map((l) => within(dialog).queryByLabelText<HTMLInputElement>(l)?.value ?? null),
      joins: () => within(dialog).queryByRole('group', { name: copy.healthCouldJoinLegend }) !== null,
      income: () => within(dialog).queryByLabelText<HTMLInputElement>(copy.healthStoppedIncomeLabel),
      type: (box: HTMLElement, text: string) => {
        act(() => box.focus())
        fireEvent.change(box, { target: { value: text } })
        act(() => box.blur())
      },
      save: () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))),
    }
  }

  it('a former employer’s plan and its price save, and the drawer opens on them again; the price left blank saves as a pick whose price is owed', () => {
    const d = open(COUPLE)
    expect(d.kind(1, copy.healthCoverMarketplace), 'a blank is the marketplace').toBeChecked()
    expect(d.price(1)).toBeNull()
    d.pick(1, copy.healthCoverFormer)
    d.type(d.price(1)!, '420')
    d.save()
    const saved = d.draft()
    expect(saved.health.preMedicareCoverByPerson).toEqual([{ kind: 'marketplace' }, { kind: 'former-employer', premiumMonthlyToday: 420 }])
    const again = open(saved)
    expect(again.kind(0, copy.healthCoverMarketplace)).toBeChecked()
    expect(again.kind(1, copy.healthCoverFormer)).toBeChecked()
    expect(again.price(0)).toBeNull()
    expect(again.price(1)).toHaveValue('420')
    again.save()
    expect(again.draft(), 'saved untouched, nothing moves').toBe(saved)
    const blank = open(COUPLE)
    blank.pick(1, copy.healthCoverFull)
    blank.save()
    expect(blank.draft().health.preMedicareCoverByPerson).toEqual([{ kind: 'marketplace' }, { kind: 'full-price' }])
    expect(missingRequiredFacts(blank.draft())).toContainEqual({ labelKey: 'healthOtherPriceLabel', personIndex: 1 })
  })

  it('COBRA ends on the marketplace, so the two typed prices stay; a former employer’s plan takes that person out of the quote, so they empty, and back gives them back', () => {
    const d = open({ ...COUPLE, health: { ...COUPLE.health, enrolledPremiumMonthlyToday: 1_800, slcspMonthlyToday: 1_900 } })
    expect(d.quote(), '[test setup]').toEqual(['1,800', '1,900'])
    d.pick(0, copy.healthCoverCobra)
    expect(d.quote(), 'the same two people').toEqual(['1,800', '1,900'])
    d.pick(0, copy.healthCoverFormer)
    expect(d.quote(), 'Sam alone now').toEqual(['', ''])
    expect(d.dialog).toHaveTextContent(slots.healthQuoteWhoOnly({ mid: 'Sam', possessive: 'Sam’s' }, COUPLE.startCalendarYear))
    expect(d.dialog).not.toHaveTextContent(slots.healthQuoteWho(COUPLE.startCalendarYear))
    d.type(within(d.dialog).getByLabelText(copy.slcspLabel), '700')
    d.pick(0, copy.healthCoverMarketplace)
    expect(d.quote()).toEqual(['1,800', '1,900'])
    d.pick(0, copy.healthCoverFormer)
    expect(d.quote(), 'Sam’s own quote came back too').toEqual(['', '700'])
    // Nobody left who needs a quote: the prices leave the screen and the saved plan.
    d.pick(1, copy.healthCoverFull)
    expect(d.quote()).toEqual([null, null])
    d.save()
    expect(d.draft().health.enrolledPremiumMonthlyToday).toBeUndefined()
    expect(d.draft().health.slcspMonthlyToday).toBeUndefined()
  })

  it('someone who turns 65 in the plan’s first year is in the quote, a price typed stays in its box, and the pair is saved as asked for both', () => {
    const [alex, sam] = COUPLE.people
    const { enrolledPremiumMonthlyToday: _e, slcspMonthlyToday: _s, marketplaceArea: _a, ...health } = COUPLE.health
    const year = COUPLE.startCalendarYear
    const d = open({ ...COUPLE, people: [{ ...alex, birthYear: year - 65, currentAge: 65, birthMonth: 10 }, { ...sam, birthYear: year - 60, currentAge: 60 }], health })
    expect(d.dialog).toHaveTextContent(slots.healthQuoteWhoBoth(year))
    d.type(within(d.dialog).getByLabelText(copy.enrolledPremiumLabel), '2,000')
    expect(d.quote(), 'never the part of it the run reads while the other is blank').toEqual(['2,000', ''])
    d.type(within(d.dialog).getByLabelText(copy.slcspLabel), '1,900')
    expect(d.quote()).toEqual(['2,000', '1,900'])
    d.save()
    expect(d.draft().health).toMatchObject({ enrolledPremiumMonthlyToday: 2_000, slcspMonthlyToday: 1_900, marketplaceQuoteYear: year })
  })

  // The yearly update: the couple's plan moved to 2027 with its three kinds of price typed for 2026.
  describe('moved to a later year', () => {
    const start = DEV_SEEDS.healthcobra
    const moved = asOfYear(start, 2027)
    const lines = (dialog: HTMLElement) => [...dialog.querySelectorAll('[data-health-cover-price-carried]')].map((p) => p.textContent)

    it('each plan’s box holds 2027’s price and says what he entered; a Save that changes nothing keeps every price and its year', () => {
      const d = open(moved)
      expect(d.price(0)).toHaveValue('1,070')
      expect(d.price(1)).toHaveValue('473')
      const words = (price: string) => `For 2026, you entered $${price} a month. B9 works out 2027’s price from that. The box shows it. Enter a new price to replace it.`
      expect(lines(d.dialog)).toEqual([words('950'), words('420')])
      expect(d.price(1)).toHaveAccessibleDescription(expect.stringContaining(words('420')))
      expect(d.quote(), 'Alex’s alone, his own year on the curve').toEqual([formatMoney(carriedPrices(moved)!.enrolled!), formatMoney(carriedPrices(moved)!.slcsp!)])
      d.save()
      expect(d.draft(), 'saved untouched, nothing moves').toBe(moved)
      expect(lines(open(start).dialog), 'a plan that never moved shows no line').toEqual([])
    })

    it('one new price is 2027’s, and the others stay at the 2027 prices their boxes showed', () => {
      const d = open(moved)
      d.type(d.price(1)!, '500')
      expect(lines(d.dialog), 'Sam’s line goes').toHaveLength(1)
      d.save()
      const { health } = d.draft()
      expect('marketplaceQuoteYear' in health).toBe(false)
      expect(health.preMedicareCoverByPerson).toEqual([{ kind: 'cobra', premiumMonthlyToday: 1_070.27 }, { kind: 'former-employer', premiumMonthlyToday: 500 }])
      expect(health).toMatchObject({ enrolledPremiumMonthlyToday: carriedPrices(moved)!.enrolled, slcspMonthlyToday: carriedPrices(moved)!.slcsp })
    })

    it('other people in the quote empty it: no price and no year is left of 2026’s, and going back before the Save keeps both', () => {
      const d = open(moved)
      const was = d.quote()
      d.pick(1, copy.healthCoverMarketplace)
      expect(d.quote()).toEqual(['', ''])
      expect(d.dialog.querySelector('[data-health-prices-carried]')).toBeNull()
      d.pick(1, copy.healthCoverFormer)
      expect(d.quote()).toEqual(was)
      d.save()
      expect(d.draft()).toBe(moved)
      d.pick(1, copy.healthCoverMarketplace)
      d.save()
      const { health } = d.draft()
      expect([health.enrolledPremiumMonthlyToday, health.slcspMonthlyToday, 'marketplaceQuoteYear' in health]).toEqual([undefined, undefined, false])
      expect(health.preMedicareCoverByPerson).toEqual([{ kind: 'cobra', premiumMonthlyToday: 1_070.27 }, { kind: 'marketplace' }])
    })
  })

  it('back to the marketplace drops the price, and with both there the field leaves the plan', () => {
    const start = DEV_SEEDS.healthcobra
    const d = open(start)
    d.pick(0, copy.healthCoverMarketplace)
    d.save()
    expect(d.draft().health.preMedicareCoverByPerson).toEqual([{ kind: 'marketplace' }, { kind: 'former-employer', premiumMonthlyToday: 420 }])
    d.pick(1, copy.healthCoverMarketplace)
    d.save()
    expect('preMedicareCoverByPerson' in d.draft().health).toBe(false)
  })

  it('"Could they join" and their interest are asked only of the one who stopped, with marketplace cover of their own while the other works', () => {
    expect(open(COUPLE).joins(), 'nobody works').toBe(false)
    const d = open(DEV_SEEDS.date)
    expect([d.joins(), d.income()], 'the plan at work covers both').toEqual([false, null])
    d.answer(copy.employerCoverageLegend, copy.employerCoverageOwn)
    expect([d.joins(), d.income()], 'asked, not answered').toEqual([true, null])
    expect(within(d.cover(1)!).queryByRole('group', { name: copy.healthCouldJoinLegend }), 'under Sam, who stopped').not.toBeNull()
    d.answer(copy.healthCouldJoinLegend, copy.healthCouldJoinYes)
    expect(d.income(), 'no discount to figure').toBeNull()
    d.answer(copy.healthCouldJoinLegend, copy.healthCouldJoinNo)
    d.type(d.income()!, '4,000')
    d.pick(1, copy.healthCoverFormer)
    expect([d.joins(), d.income()], 'no discount on a former employer’s plan').toEqual([false, null])
    d.pick(1, copy.healthCoverCobra)
    expect([d.joins(), d.income()?.value], 'COBRA ends on the marketplace').toEqual([true, '4,000'])
    d.pick(1, copy.healthCoverMarketplace)
    d.save()
    expect(d.draft().health).toEqual({ ...DEV_SEEDS.date.health, employerPlanCoversRetiredMember: false, couldJoinPlanAtWork: false, stoppedInvestmentIncome: 4_000 })
    const solo = open(DEV_SEEDS.datesolo)
    expect([solo.joins(), solo.income()?.value]).toEqual([true, '4,000'])
    // At 65 there is no cover of their own left to ask about.
    const [alex, sam] = DEV_SEEDS.datesolo.people
    const at65 = open({ ...DEV_SEEDS.datesolo, people: [alex, { ...sam, birthYear: 1961, currentAge: 65 }] })
    expect([at65.joins(), at65.income(), at65.cover(1)]).toEqual([false, null, null])
  })

  it('a work status changed in Family drops both answers, whoever it is; another edit there keeps them', () => {
    for (const [i, change] of [[0, { workStatus: 'retired', retirementAge: 58 }], [1, { workStatus: 'working' }]] as const) {
      const { model } = profileStore(DEV_SEEDS.datesolo)
      const seed = personFormFrom(DEV_SEEDS.datesolo, i)
      expect(saveEdit(model, (d) => buildPerson(d, i, seed, { ...seed, name: 'Lee' }), ownPersonField(i)).saved).toBe(true)
      expect(model.getSnapshot().draft.health, 'a name').toMatchObject({ couldJoinPlanAtWork: false, stoppedInvestmentIncome: 4_000 })
      const named = personFormFrom(model.getSnapshot().draft, i)
      expect(saveEdit(model, (d) => buildPerson(d, i, named, { ...named, ...change }), ownPersonField(i)).saved).toBe(true)
      const { health } = model.getSnapshot().draft
      expect(['couldJoinPlanAtWork', 'stoppedInvestmentIncome'].filter((k) => k in health), `person ${i}`).toEqual([])
      expect(health.employerPlanCoversRetiredMember, 'the first question stays as it was').toBe(false)
    }
  })
})
