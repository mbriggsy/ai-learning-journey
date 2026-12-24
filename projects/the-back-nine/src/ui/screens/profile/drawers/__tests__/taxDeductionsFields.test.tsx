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

/** Income's Tax deductions card and drawer (lane tax-b5): the loss carried into the plan's first year. Blank, $0 and a figure
 *  from another year are three different things to say, and none of them counts. */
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
const box = (dialog: HTMLElement) => within(dialog).getByRole('textbox', { name: slots.taxDeductionsLoss(Y) })
function type(dialog: HTMLElement, text: string) {
  act(() => box(dialog).focus())
  fireEvent.change(box(dialog), { target: { value: text } })
  act(() => box(dialog).blur())
}
const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))

describe('the card', () => {
  it('is there blank, and names the year the loss is carried into; a $0 is an answer', () => {
    expect([card(plan).rows, card(plan).note]).toEqual([[{ label: `Loss carried into ${Y}`, value: copy.taxDeductionsNone }], undefined])
    expect(card(withLoss(24_000)).rows[0]!.value).toBe('$24,000')
    expect([card(withLoss(0)).rows[0]!.value, card(withLoss(0)).note]).toEqual(['$0', undefined])
  })

  it('a figure from another year keeps its own year on the row, and the note says B9 leaves it out', () => {
    const old = card(withLoss(24_000, Y - 1))
    expect(old.rows).toEqual([{ label: `Loss carried into ${Y - 1}`, value: '$24,000' }])
    expect(old.note).toBe(`This figure is for ${Y - 1}. Your plan starts in ${Y}, so B9 does not count it.`)
  })
})

describe('the form', () => {
  it('a figure is saved with the plan’s first year; a cleared box removes the key; an untouched one changes nothing', () => {
    const typed = buildTaxDeductions(plan, { loss: undefined }, { loss: 24_000 })
    expect(typed).toEqual({ ok: true, draft: withLoss(24_000) })
    expect(buildTaxDeductions(withLoss(24_000), { loss: 24_000 }, { loss: undefined })).toStrictEqual({ ok: true, draft: plan })
    const same = withLoss(24_000)
    const kept = buildTaxDeductions(same, taxDeductionsFormFrom(same), taxDeductionsFormFrom(same))
    expect(kept.ok && kept.draft).toBe(same)
  })

  it('a figure from another year opens the box blank: left blank it stays, and a new one takes its place with the new year', () => {
    const old = withLoss(24_000, Y - 1)
    expect(taxDeductionsFormFrom(old)).toEqual({ loss: undefined })
    const kept = buildTaxDeductions(old, { loss: undefined }, { loss: undefined })
    expect(kept.ok && kept.draft).toBe(old)
    expect(buildTaxDeductions(old, { loss: undefined }, { loss: 21_000 })).toEqual({ ok: true, draft: withLoss(21_000) })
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

  it('names the worksheet by its two years and says what B9 does with the loss, the yearly limit read from the engine’s table', () => {
    const dialog = open(profileStore(plan).model)
    expect(dialog).toHaveTextContent(`Capital Loss Carryover Worksheet from ${Y - 1} to ${Y}`)
    expect(within(dialog).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      copy.taxDeductionsLossGains,
      'Then B9 takes up to $3,000 a year off the rest of your income, in working years too.',
      copy.taxDeductionsLossPasses,
      copy.taxDeductionsLossStates,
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
