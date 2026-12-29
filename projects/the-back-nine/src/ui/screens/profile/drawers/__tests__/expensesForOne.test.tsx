// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@ui/__tests__/pinSeedClock'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { undoPassed } from '@shared/passed'
import type { PassedRecordV49, WorkingYearCostV3 } from '@shared/model'
import { workingYearLeftOverLive } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { scenarioFromDraft } from '../../../../scenarioFromDraft'
import { FOR_TWO } from '../../__tests__/forTwoWords'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import type { DrawerTarget } from '../../profileView'
import { passedNotes } from '../../passedNotes'
import { monthLeaveOut } from '../pastMonthFields'

/**
 * The expense drawers once one of the two has passed, in both orders: Alex, first, or Sam, second. Every figure is one
 * person's, worked by hand here, no figure mixes the couple's with it, and Undo gives the couple's plan back after a Save.
 */
afterEach(cleanup)

const mark = (d: ScenarioDraft, personIndex: 0 | 1, more: Partial<PassedRecordV49> = {}): ScenarioDraft => ({ ...d, passed: { personIndex, year: 2026, started: false, ...more } })
/** A working plan whose marketplace prices are already the one left's, so the run and its picture build. */
const priced = (d: ScenarioDraft, late: 0 | 1): ScenarioDraft => mark({ ...d, health: { ...d.health, enrolledPremiumMonthlyToday: 700, slcspMonthlyToday: 750 } }, late, { savedSince: { health: {} } })
const typedCost = (more: object): WorkingYearCostV3 => ({ kind: 'entered', amountReal: 40_800, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 4_800, ...more }) as WorkingYearCostV3

function open(draft: ScenarioDraft, target: DrawerTarget, startRateNow?: number) {
  cleanup()
  const { model } = profileStore(draft)
  render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} {...(startRateNow !== undefined ? { startRateNow } : {})} />)
  const dialog = screen.getByRole('dialog')
  const q = within(dialog)
  const press = (name: string) => act(() => fireEvent.click(q.getByRole('button', { name })))
  return {
    q,
    dialog,
    draft: () => model.getSnapshot().draft,
    text: (sel: string) => dialog.querySelector(sel)?.textContent ?? null,
    type: (label: string, text: string) => {
      const box = q.getByLabelText(label)
      act(() => box.focus())
      fireEvent.change(box, { target: { value: text } })
      act(() => box.blur())
    },
    pick: (name: string) => act(() => fireEvent.click(q.getByRole('radio', { name }))),
    press,
    save: () => press(copy.profileDrawerSave),
  }
}
const row = (dialog: HTMLElement, label: string) => [...dialog.querySelectorAll('[data-ledger-row]')].find((r) => r.querySelector('dt')?.textContent === label)?.querySelector('[data-ledger-value]')?.textContent
/** “One of your lines” is a line, not a person. */
const forTwoIn = (text: string | null) => (text ?? '').replace(/one of your lines/g, '').match(FOR_TWO)

describe.each([
  { late: 0 as const, left: 1 as const, name: 'Alex' },
  { late: 1 as const, left: 0 as const, name: 'Sam' },
])('$name has passed', ({ late, left }) => {
  const { budget, retired, dip } = DEV_SEEDS

  it('Retirement expenses: the figure in use is one person’s, and nothing from the run stands beside the couple’s lines', () => {
    // Whole: housing 18,000 + utilities 4,800 + other 4,400 + medical 6,000 = 33,200. The rest, 9,600 + 4,800 + 12,000 + 6,000
    // = 32,400, at 75% is 24,300. Together 57,500, where the couple's was 65,600.
    const d = mark(budget, late)
    const v = open(d, { kind: 'living' }, 0.05)
    expect(v.text('[data-profile-drawer-note]')).toBe(`You entered this card for two people. For one, B9 uses about $57,500 a year.${copy.passedSaveLines}`)
    expect(v.text('[data-budget-readout]')).toContain('Until you save, B9 uses about $57,500 a year.')
    expect(v.dialog.textContent).not.toContain('65,600')
    expect(v.q.queryByText(copy.profileLivingSurvivorHeading)).toBeNull()
    v.press(copy.spendStyleChangeName)
    v.pick(copy.spendStyleGuardrails)
    // This year's share is the run's, on 57,500: not beside lines for 65,600.
    expect(v.dialog.textContent).not.toContain('about 5.0%')
    // The rule reads the one left's own age: Sam is 70, Alex 68.
    v.type(slots.spendStyleCutAgeLabel('You', true), '60')
    expect(v.dialog.textContent).toContain(`You turn ${left === 1 ? 70 : 68} in ${budget.startCalendarYear}, so this cut never comes.`)
    v.pick(copy.spendStyleStartOwn)
    expect(forTwoIn(v.dialog.textContent)).toBeNull()

    v.pick(copy.spendStyleNone)
    v.save()
    // Every line in full now, and the share comes back.
    expect(planForOne(v.draft()).annualSpendingReal).toBe(65_600)
    expect(v.draft().survivorSpendingRatio).toBe(budget.survivorSpendingRatio)
    expect(undoPassed(v.draft())).toEqual(budget)
    const after = open(v.draft(), { kind: 'living' }, 0.05)
    after.press(copy.spendStyleChangeName)
    after.pick(copy.spendStyleGuardrails)
    expect(after.dialog.textContent).toContain('about 5.0%')
    expect(after.text('[data-profile-drawer-note]')).toBeNull()
  })

  it('one figure: what he types is one person’s, and the couple’s medical hint is not offered', () => {
    const v = open(mark({ ...retired, health: {} }, late), { kind: 'living' })
    // 78,000 × 75% = 58,500.
    expect(v.text('[data-profile-drawer-note]')).toContain('For one, B9 uses about $58,500 a year.')
    expect(v.q.queryByText(/for a couple/)).toBeNull()
    expect(v.q.getByText(slots.oopHintOne('3,400'))).toBeInTheDocument()
    expect(forTwoIn(v.dialog.textContent)).toBeNull()
    v.type(copy.spendLabel, '5,000')
    v.type(copy.oopLabelMonth, '100')
    v.save()
    expect(planForOne(v.draft()).annualSpendingReal).toBe(60_000)
    expect(undoPassed(v.draft())).toEqual({ ...retired, health: {} })
  })

  // 2026, the one left alone, single. Investment income of 10,000 is in the tax and not in the pay; the deduction is 16,100.
  // Alex: 75,000 of pay less 5,738 of payroll tax (7.65%), 8,000 of pre-tax deposits, and 8,110 of income tax (77,000 - 16,100 =
  //   60,900: 1,240 + 4,560 + 2,310) leaves 53,152 before the year's cost.
  // Sam: 35,000 less 2,678 and 3,220 (45,000 - 16,100 = 28,900: 1,240 + 1,980) leaves 29,102.
  // The couple said yes to 36,000: the 20,000 mortgage whole and 75% of the other 16,000 is 32,000 for one.
  const before = left === 0 ? 53_152 : 29_102
  const bottom = (cost: number) => (before >= cost ? `$${(before - cost).toLocaleString('en-US')}` : `−$${(cost - before).toLocaleString('en-US')}`)
  const bottomLabel = (cost: number) => (before >= cost ? copy.workingLedgerLeftOver : copy.workingLedgerShort)

  it('Expenses while you work: the picture counts the box, a Save keeps the box, and Undo the couple’s yes', () => {
    const d = priced(dip, late)
    const v = open(d, { kind: 'working-cost' })
    expect(v.text('[data-profile-drawer-note]')).toContain('For one, B9 uses about $32,000 a year.')
    expect(row(v.dialog, copy.workingLedgerCost)).toBe('−$36,000')
    expect(row(v.dialog, bottomLabel(36_000))).toBe(bottom(36_000))
    expect(v.q.getByText(copy.workingPictureOnSaveOne)).toBeInTheDocument()
    expect(forTwoIn(v.dialog.textContent)).toBeNull()
    // The other card's lines are for two, so they are not offered to a card being made one person's.
    expect(v.q.queryByRole('button', { name: copy.workingCostCopyFromRetirement })).toBeNull()
    v.save()
    expect(planForOne(v.draft()).workingYearCost).toMatchObject({ kind: 'entered', amountReal: 36_000 })
    expect(undoPassed(v.draft())).toEqual(undoPassed(d))

    // Retirement expenses saved for one first, at 20,000: that is no spending change since his yes, so the card is not old.
    const lines = [dip.budget![0]!]
    const saved = { ...d, budget: lines, annualSpendingReal: 20_000, passed: { ...d.passed!, savedSince: { ...d.passed!.savedSince, retirement: { budget: dip.budget!, annualSpendingReal: 78_000, survivorSpendingRatio: 0.75 } } } } as ScenarioDraft
    const w = open(saved, { kind: 'working-cost' })
    expect(w.dialog.querySelector('[data-working-cost-note]')).toBeNull()
    expect(row(w.dialog, copy.workingLedgerCost)).toBe('−$36,000')
    expect(w.q.getByRole('button', { name: copy.workingCostCopyFromRetirement })).toBeInTheDocument()
    w.save()
    expect(planForOne(w.draft()).workingYearCost).toMatchObject({ amountReal: 36_000 })
  })

  it('the money picture alone counts the run’s share, and an answer there keeps that share', () => {
    const d = priced(dip, late)
    const v = open(d, { kind: 'working-cost', pictureOnly: true })
    expect(row(v.dialog, copy.workingLedgerCost)).toBe('−$32,000')
    expect(row(v.dialog, bottomLabel(32_000))).toBe(bottom(32_000))
    expect(v.text('[data-profile-drawer-note]')).toBe(slots.passedPictureNow('$32,000', left === 0))
    expect(forTwoIn(v.dialog.textContent)).toBeNull()
    // Sam's year comes up short, so nothing is asked, and a Save there changes nothing.
    if (left === 0) v.pick(copy.workingLedgerLeftOverSaved)
    v.save()
    if (left === 1) return expect(v.draft()).toBe(d)
    expect(v.draft().workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 21_152 })
    expect(planForOne(v.draft()).workingYearCost).toMatchObject({ amountReal: 32_000 })
    expect(workingYearLeftOverLive(v.draft())).toBe(21_152)
    expect(undoPassed(v.draft())).toEqual(undoPassed(d))
  })

  it('only the one left is asked for premiums before tax, and the late one’s part is written back as stored', () => {
    const parts = [1_200, 2_400] as const
    const couple: ScenarioDraft = { ...dip, workingYearCost: typedCost({ pretaxPremiumsByPerson: parts }) }
    const yours = slots.workingCostPretaxLabel(copy.personYou, true)
    const v = open(mark(couple, late), { kind: 'working-cost', costOnly: true })
    expect(v.dialog.querySelectorAll('[data-working-cost-pretax] input')).toHaveLength(1)
    expect(v.q.getByLabelText(yours)).toHaveValue(String(parts[left] / 12))
    v.type(copy.workingCostSpendLabelMonth, '2,500')
    v.save()
    expect(v.draft().workingYearCost).toEqual(typedCost({ amountReal: 34_800, pretaxPremiumsByPerson: parts }))
    expect(undoPassed(v.draft())).toEqual(couple)

    // Premiums of 1,200 a year can't hold his 600 and the late one's: the hidden part never stops the Save.
    const w = open(mark(couple, late), { kind: 'working-cost', costOnly: true })
    w.type(copy.workingCostPremiumsLabelMonth, '100')
    w.type(yours, '50')
    w.save()
    expect(w.draft().workingYearCost).toEqual(typedCost({ amountReal: 37_200, premiumsReal: 1_200, pretaxPremiumsByPerson: left === 0 ? [600, 0] : [0, 600] }))
    expect(scenarioFromDraft(w.draft()).ready).toBe(true)
    expect(undoPassed(w.draft())).toEqual(couple)
  })

  it('a card started for two says so, and Undo gives it back once it is finished', () => {
    const { workingYearCost: _yes, ...rest } = dip
    const couple: ScenarioDraft = { ...rest, workingYearCostStarted: { entryPeriod: 'month', spendingReal: 36_000 } }
    const v = open(mark(couple, late), { kind: 'working-cost', costOnly: true })
    expect(v.text('[data-profile-drawer-note]')).toBe(copy.passedStartedForTwo)
    v.type(copy.workingCostSpendLabelMonth, '2,000')
    v.type(copy.workingCostPremiumsLabelMonth, '100')
    v.save()
    // 24,000 + 1,200.
    expect(planForOne(v.draft()).workingYearCost).toMatchObject({ amountReal: 25_200 })
    expect(undoPassed(v.draft())).toEqual(couple)
  })

  it('a card started for two, changed and saved still unfinished, is one person’s from then on, and Undo gives the couple’s half back', () => {
    const { workingYearCost: _yes, ...rest } = dip
    const couple: ScenarioDraft = { ...rest, workingYearCostStarted: { entryPeriod: 'month', spendingReal: 36_000 } }
    const v = open(mark(couple, late), { kind: 'working-cost', costOnly: true })
    v.type(copy.workingCostSpendLabelMonth, '2,000')
    v.save()
    expect(v.draft().workingYearCostStarted).toEqual({ entryPeriod: 'month', spendingReal: 24_000 })
    expect(v.draft().passed!.savedSince).toEqual({ working: { workingYearCostStarted: { entryPeriod: 'month', spendingReal: 36_000 } } })
    expect(undoPassed(v.draft())).toEqual(couple)
    // Opened again and finished, the first Save's record is still the couple's.
    const again = open(v.draft(), { kind: 'working-cost', costOnly: true })
    expect(again.text('[data-profile-drawer-note]')).not.toBe(copy.passedStartedForTwo)
    again.type(copy.workingCostPremiumsLabelMonth, '100')
    again.save()
    expect(planForOne(again.draft()).workingYearCost).toMatchObject({ amountReal: 25_200 })
    expect(undoPassed(again.draft())).toEqual(couple)
  })

  it('what they spend now, and their lines, are not offered to a card being made one person’s', () => {
    const itemized = { lines: [{ category: 'food' as const, label: 'Food', annualAmountReal: 36_000 }], medicalReal: 0 }
    const { budget: _lines, ...rest } = dip
    const d = mark({ ...rest, workingYearCost: typedCost({ itemized }) }, late)
    const now = (x: ScenarioDraft) => {
      const v = open(x, { kind: 'living' })
      expect(forTwoIn(v.dialog.textContent)).toBeNull()
      return [v.text('[data-living-now]'), v.q.queryByRole('button', { name: copy.livingCopyFromWorking })].map((el) => el !== null)
    }
    expect(now(d)).toEqual([false, false])
    expect(now({ ...d, passed: { ...d.passed!, savedSince: { working: {} } } })).toEqual([true, true])
  })

  it('the late one’s care is not named among the costs B9 adds, on Retirement expenses or in a month', () => {
    const care = { kind: 'nursing-home', yearlyCost: 150_000, years: 4 } as const
    const none = { kind: 'none' } as const
    const at = (who: 0 | 1) => mark({ ...retired, longTermCareByPerson: who === 0 ? [care, none] : [none, care] }, late)
    expect(monthLeaveOut(at(late)).items).not.toContain(copy.spendLeaveOutCare)
    expect(monthLeaveOut(at(left)).items).toContain(copy.spendLeaveOutCare)
    expect(open(at(late), { kind: 'living' }).q.queryByText(copy.spendLeaveOutCare)).toBeNull()
    expect(forTwoIn(open(at(left), { kind: 'past-month', month: '2026-11' }).dialog.textContent)).toBeNull()
  })
})

it('a note names no figure B9 does not count', () => {
  const d = mark({ ...DEV_SEEDS.retired, lossCarryover: { amount: 8_000, year: 2025 } }, 0)
  // Typed for another year than the plan's first, so no part of it counts.
  expect(passedNotes(d, 'deductions')).toEqual([])
  expect(passedNotes({ ...d, lossCarryover: { amount: 8_000, year: d.startCalendarYear } }, 'deductions')).toEqual(['B9 counts half of the past loss, about $4,000. Enter the part that was yours.'])
  // The one left has a plan of their own: the prices were the late one's alone.
  const health = { ...DEV_SEEDS.health, health: { ...DEV_SEEDS.health.health, preMedicareCoverByPerson: [{ kind: 'marketplace' }, { kind: 'full-price', premiumMonthlyToday: 600 }] } } as ScenarioDraft
  expect(passedNotes(mark(health, 0), 'health')).toEqual([])
  expect(passedNotes(mark(DEV_SEEDS.health, 0), 'health')).toEqual([copy.passedPricesForTwo])
})
