// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { homeSaleExclusion } from '@engine/constants'
import { STATE_TAX_PROFILES, type PricedState } from '@engine/constants/stateTax'
import { homeSaleTaxableGain } from '@engine/homeSale'
import { buildSpineParams, missingRequiredFacts, oneTimeYearRange } from '@intake/intakeMap'
import { homeSaleFormFrom, homeSaleGainInput } from '@intake/oneTimeInflow'
import { formatMoney } from '@intake/moneyFormat'
import { withSaleCosts } from '@intake/saleCosts'
import { nominalDeflator } from '@intake/priceFrame'
import type { OneTimeGift, OneTimeHomeSale, OneTimeInflow } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import type { BalancesYear } from '../../../../resultSave'
import { profileStore } from '../../__tests__/profileStore'
import { blueprintView, type BlueprintInput } from '../../blueprintView'
import { DrawerFor } from '../../drawerHost'
import { goalsView, incomeView, type DrawerTarget } from '../../profileView'
import { buildSale, homeSaleLoanWords, homeSaleReadBackLines, oneTimeContext, saleDeleteNote, storedSaleAt } from '../oneTimeFields'

/**
 * Gap 5's U11 (the plan's U11 test scenarios), on the real store and the real composers: a home sale added, edited and
 * deleted through its own drawer; every R4 problem refused under its field (R4's last question at once, in place); the
 * read-back's figures matching the engine's own rule for the couple and the survivor, checked against the gain worked by
 * hand from the seed's facts (DND 012: sold for today × the plan's own deflator, less what was paid, less the statute's
 * amount); a closed sale (R17) hiding the kept question and saying why; the housing sentence by route; R15's sale words on
 * the card and in the drawer, never "delete"; every card and tile routed to the sale's own drawer; Blueprint's tiles.
 */
afterEach(cleanup)

const HOMESALE = DEV_SEEDS.homesale // nc's retired couple: a main home sold in SEED_BUILD_YEAR + 4, $1.1mm, paid $250k, $450k kept
const RETIRED = DEV_SEEDS.retired
const INHERIT = DEV_SEEDS.dateinherit // a date-route household
const Y = SEED_BUILD_YEAR
const sale = (over: Partial<Omit<OneTimeHomeSale, 'kind'>> = {}): OneTimeHomeSale => ({
  id: 's1',
  kind: 'homeSale',
  name: 'Selling the house',
  year: Y + 4,
  amountReal: 400_000,
  soldForReal: 900_000,
  paidDollars: 300_000,
  mainHome: true,
  ...over,
})
const gift: OneTimeGift = { id: 'g1', kind: 'gift', name: 'Mom’s estate', year: Y + 3, amountReal: 200_000 }
const withItems = (d: ScenarioDraft, items: readonly OneTimeInflow[]): ScenarioDraft => ({ ...d, oneTimeInflows: items })
const dayIn = (year: number): number => Math.floor(Date.UTC(year, 6, 1) / 86_400_000)

function open(model: MemoryModel, target: DrawerTarget, balancesYear?: BalancesYear) {
  render(
    <DrawerFor
      target={target}
      model={model}
      open
      readOnly={false}
      onClose={() => {}}
      onClosed={() => {}}
      finalFocus={() => null}
      {...(balancesYear !== undefined ? { balancesYear } : {})}
    />,
  )
  return screen.getByRole('dialog')
}
function type(box: HTMLElement, text: string) {
  act(() => box.focus())
  fireEvent.change(box, { target: { value: text } })
  act(() => box.blur())
}
const box = (dialog: HTMLElement, label: string) => within(dialog).getByRole('textbox', { name: label })
const radioIn = (dialog: HTMLElement, group: string, label: string) => within(within(dialog).getByRole('group', { name: group })).getByRole('radio', { name: label })
const pickIn = (dialog: HTMLElement, group: string, label: string) => act(() => fireEvent.click(radioIn(dialog, group, label)))
const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
const texts = (dialog: HTMLElement, sel: string) => [...dialog.querySelectorAll(sel)].map((el) => el.textContent)

describe('a sale dated before the plan’s first year (the January walk, 2026-12-28)', () => {
  it('its drawer says only its two ways on; Delete says where the next home goes and which loan it may have paid (finds 26, 27, 29)', () => {
    const mortgage = { ...DEV_SEEDS.mortgage.loans![0]!, balanceYear: Y }
    const { homeKept: _kept, ...noHome } = RETIRED
    const moved = withItems({ ...noHome, startCalendarYear: Y + 1, loans: [mortgage] }, [sale({ year: Y, amountReal: 0, nextHomeReal: 1_100_000 })])
    const dialog = open(profileStore(moved).model, { kind: 'home-sale', index: 0 }, { year: Y, enteredNow: false })
    for (const line of ['next-gap', 'loan', 'housing', 'gain']) expect(dialog.querySelector(`[data-home-sale-${line}]`), line).toBeNull()
    expect(dialog.querySelector('[data-one-time-estimate]')).toBeNull()
    expect(box(dialog, copy.homeSaleKeptLabel)).toHaveAccessibleDescription(slots.homeSaleKeptHelpLoans(['Mortgage'], [], null))
    expect(saleDeleteNote(moved, 0)).toBe(`${copy.homeSaleClosedNext} ${slots.homeSaleClosedLoans(['Mortgage'])}`)
    // A figure for another home would hide that this one is missing; a loan the plan already counts as paid is not named.
    const cabin: ScenarioDraft = { ...moved, homeKept: { worthReal: 250_000, asOf: dayIn(Y) }, loans: [{ ...mortgage, payoffYear: Y }] }
    expect(saleDeleteNote(cabin, 0)).toBe(copy.homeSaleClosedNextAdd)
    expect(saleDeleteNote(withItems(cabin, [sale({ year: Y, nextHomeReal: 0 })]), 0), 'no next home').toBeNull()
    // A year inside the plan brings the lines back, and the loan's early payoff goes along (find 25).
    type(box(dialog, copy.homeSaleYearFieldLabel), String(Y + 1))
    expect(dialog.querySelector('[data-home-sale-next-gap]')).not.toBeNull()
    expect(dialog.querySelector('[data-home-sale-housing]')).not.toBeNull()
  })

  it('its card keeps saying what was left once its loan was paid, never the figure before it', () => {
    const at = (startCalendarYear: number) =>
      incomeView({ ...withItems(RETIRED, [sale({ year: Y, amountReal: 400_000 })]), startCalendarYear, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: Y }] }, false).cards.find((c) => c.id === 'one-time-0')!.rows.find((r) => r.label === copy.profileRowKept)!.value
    // $300,000 at 6%, twelve payments of $1,798.65: 300,000 × 1.005^12 − 1,798.65 × (1.005^12 − 1) ÷ 0.005 = $296,316 is owed.
    expect(at(Y)).toBe(slots.oneTimeComesIn('103,684', Y))
    expect(at(Y + 1)).toBe(slots.oneTimeComesIn('103,684', Y))
  })

  it('an early payoff the plan has passed is no debt a later sale can pay, and the drawer says B9 counts it as paid', () => {
    const passedLoan: ScenarioDraft = { ...RETIRED, startCalendarYear: Y + 1, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: Y }] }
    expect(homeSaleLoanWords(passedLoan, Y + 2)).toEqual({ keptHelp: copy.homeSaleKeptHelp, loans: [slots.loanCountsPaid('Mortgage', Y)] })
    const slipped = withItems(passedLoan, [sale({ year: Y })])
    const built = buildSale(slipped, 0, { ...homeSaleFormFrom(sale({ year: Y })), year: Y + 1, arrivedBySave: false }, oneTimeContext(slipped, undefined), 's1')
    expect(built.ok && built.draft.loans![0]!.payoffYear, 'the sale that slipped takes its loan along').toBe(Y + 1)
  })

  it('what was entered apart from the sale stays when it goes or moves, and the drawer says so (finds 23, 24)', () => {
    const d = withItems({ ...RETIRED, purchases: [{ id: 'p', name: 'Next home', year: Y + 4, amount: 200_000 }] }, [sale()])
    const { budget: _lines, ...plain } = d
    expect(saleDeleteNote(plain, 0)).toBe(copy.homeSaleOthersStay)
    const lines = (year: number) => homeSaleReadBackLines(plain, { ...homeSaleFormFrom(sale()), year }, oneTimeContext(plain, undefined), 's1').loans
    expect([lines(Y + 4), lines(Y + 6)]).toEqual([[], [copy.homeSaleOthersStay]])
    // The plan has moved past the sale, and he gives it a new year: they stay as much as before.
    const past: ScenarioDraft = { ...plain, startCalendarYear: Y + 5 }
    const redated = homeSaleReadBackLines(past, { ...homeSaleFormFrom(sale()), year: Y + 6 }, oneTimeContext(past, undefined), 's1').loans
    expect(redated).toEqual([copy.homeSaleOthersStay])
    const { purchases: _none, ...bare } = plain
    expect(saleDeleteNote(bare, 0)).toBeNull()
  })

  it('the card and the drawer say to delete it or give it a new year: an answer of closed could not be saved', () => {
    const moved = withItems({ ...RETIRED, startCalendarYear: Y + 1 }, [sale({ year: Y })])
    const entered = { year: Y, enteredNow: false }
    expect(incomeView(moved, false, entered).cards.find((c) => c.id === 'one-time-0')!.note).toBe(slots.homeSaleBeforePlan(Y + 1, Y))
    const dialog = open(profileStore(moved).model, { kind: 'home-sale', index: 0 }, entered)
    expect(dialog.querySelector('[data-one-time-flag]')).toHaveTextContent(slots.homeSaleBeforePlan(Y + 1, Y))
    expect(within(dialog).queryByRole('group', { name: slots.homeSaleClosedLegend(Y) })).toBeNull()
    // One he has said closed: no tax claimed for a year the plan does not hold. A later main home loses the two-year rule's reader.
    const card = (items: readonly OneTimeInflow[]) => incomeView({ ...moved, oneTimeInflows: items }, false, entered).cards.find((c) => c.id === 'one-time-0')!
    const closed = sale({ year: Y, closed: true, amountReal: 0 })
    expect([card([closed]).note, card([closed]).rows.length]).toEqual([slots.homeSaleClosedBeforePlan(Y + 1, Y), 1])
    const next = sale({ id: 's2', name: 'The lake house', year: Y + 2 })
    expect(card([closed, next]).note).toBe(`${slots.homeSaleClosedBeforePlan(Y + 1, Y)} ${slots.homeSaleBeforePlanNext('The lake house')}`)
    expect(card([closed, { ...next, year: Y + 3 }]).note, 'three years on, the rule lets it through').toBe(slots.homeSaleClosedBeforePlan(Y + 1, Y))
  })
})

describe('the drawer: add, edit, delete (R1, R4)', () => {
  it('adds a sale from Add income: the list gains it as typed, with a fresh id; its card is a Home sale that opens the sale drawer', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-home-sale' })
    expect(within(dialog).getByRole('heading', { name: copy.homeSaleNewTitle })).toBeInTheDocument()
    type(box(dialog, copy.oneTimeNameLabel), 'Selling the house')
    type(box(dialog, copy.homeSaleYearFieldLabel), String(Y + 4))
    type(box(dialog, copy.homeSaleSoldForLabel), '900000')
    type(box(dialog, copy.homeSalePaidLabel), '300000')
    type(box(dialog, copy.homeSaleKeptLabel), '400000')
    pickIn(dialog, copy.homeSaleMainHomeLegendCouple, copy.profileYes)
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileNo)
    save(dialog)
    const items = model.getSnapshot().draft.oneTimeInflows!
    expect(items).toEqual([{ ...sale(), id: items[0]!.id }])
    expect(items[0]!.id).toMatch(/^[0-9a-f]{24}$/)
    const card = incomeView(model.getSnapshot().draft, false).cards.find((c) => c.id === 'one-time-0')!
    expect(card).toMatchObject({ kind: copy.homeSaleKind, icon: 'home-sale', name: 'Selling the house', target: { kind: 'home-sale', index: 0 } })
    expect(card.rows).toEqual([{ label: copy.profileRowKept, value: slots.oneTimeComesIn('400,000', Y + 4) }])
  })

  it('one Save names every blank, each under its own field, and writes nothing; the price-paid help never speaks of today’s dollars', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-home-sale' })
    save(dialog)
    // His sit-down's note 37: a blank sale named one box a press.
    for (const text of [
      copy.errOneTimeNameRequired,
      copy.errOneTimeSaleYearRequired,
      copy.errOneTimeSoldForRequired,
      copy.errOneTimeKeptRequired,
      copy.errOneTimePaidRequired,
      copy.errOneTimeMainHomeRequired,
      copy.errOneTimeRentedRequired,
    ]) {
      expect(within(dialog).getByText(text)).toBeInTheDocument()
    }
    expect(box(dialog, copy.oneTimeNameLabel)).toHaveAccessibleDescription(expect.stringContaining(copy.errOneTimeNameRequired))
    type(box(dialog, copy.oneTimeNameLabel), 'Selling the house')
    type(box(dialog, copy.homeSaleYearFieldLabel), String(Y + 4))
    type(box(dialog, copy.homeSaleSoldForLabel), '900000')
    type(box(dialog, copy.homeSaleKeptLabel), '950000')
    type(box(dialog, copy.homeSalePaidLabel), '300000')
    pickIn(dialog, copy.homeSaleMainHomeLegendCouple, copy.profileNo)
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileNo)
    save(dialog)
    expect(within(dialog).getAllByRole('alert').map((el) => el.textContent)).toEqual([expect.stringContaining(slots.errOneTimeKeptAboveSoldFor('900,000'))])
    expect(model.getSnapshot().draft.oneTimeInflows, 'nothing written').toBeUndefined()
    // The price paid is the dollars actually paid, never re-priced (U10's review: R4's full basis wording).
    expect(box(dialog, copy.homeSalePaidLabel)).toHaveAccessibleDescription(expect.stringContaining('Don’t adjust it for inflation'))
    for (const item of [copy.homeSalePaidOffCredit, copy.homeSalePaidOffDamage, copy.homeSalePaidOffRolled]) {
      expect(box(dialog, copy.homeSalePaidLabel)).toHaveAccessibleDescription(expect.stringContaining(item))
    }
    expect(copy.homeSalePaidLabel + copy.homeSalePaidHelp).not.toMatch(/today/i)
  })

  it('R4’s last question refuses a yes at once, in place, before any Save; a no clears it and saves', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-home-sale' })
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileYes)
    expect(within(dialog).getByText(copy.errOneTimeRentedYes)).toBeInTheDocument()
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileNo)
    expect(within(dialog).queryByText(copy.errOneTimeRentedYes)).toBeNull()
  })

  // His sit-down's note 42: the drawer said it can't work out this sale's tax, then printed one under it.
  it('a yes to the last question draws no money, gain, state or estimate line: B9 can’t add that sale; a no brings them back', () => {
    const { model } = profileStore(withItems(RETIRED, [sale()]))
    const dialog = open(model, { kind: 'home-sale', index: 0 })
    const LINES = '[data-home-sale-money], [data-home-sale-gain], [data-home-sale-state], [data-home-sale-housing], [data-home-sale-loan], [data-one-time-flag], [data-one-time-estimate]'
    const before = texts(dialog, LINES)
    expect(before.length).toBeGreaterThan(3)
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileYes)
    expect(texts(dialog, LINES)).toEqual([])
    pickIn(dialog, copy.homeSaleRentedLegend, copy.profileNo)
    expect(texts(dialog, LINES)).toEqual(before)
  })

  it('an edit replaces the sale in place with its own id; a Save with nothing changed writes nothing; Delete takes the last item and the key', () => {
    const { model } = profileStore(withItems(RETIRED, [sale()]))
    let dialog = open(model, { kind: 'home-sale', index: 0 })
    expect(within(dialog).getByRole('heading', { name: 'Selling the house' })).toBeInTheDocument()
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft, 'unchanged: nothing written').toBe(before)
    cleanup()
    dialog = open(model, { kind: 'home-sale', index: 0 })
    type(box(dialog, copy.homeSaleKeptLabel), '350000')
    save(dialog)
    expect(model.getSnapshot().draft.oneTimeInflows).toEqual([sale({ amountReal: 350_000 })])
    cleanup()
    dialog = open(model, { kind: 'home-sale', index: 0 })
    const del = () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: /delete/i })))
    del()
    del()
    expect('oneTimeInflows' in model.getSnapshot().draft).toBe(false)
  })
})

describe('every host routes a sale to its own drawer (insight 147)', () => {
  it('the card and the Goals tile of a sale open the sale drawer and a gift’s the gift drawer; storedSaleAt throws on a gift', () => {
    const d = withItems(RETIRED, [gift, sale()])
    const cards = incomeView(d, false).cards.filter((c) => c.id.startsWith('one-time-'))
    expect(cards.map((c) => c.target)).toEqual([
      { kind: 'one-time', index: 0 },
      { kind: 'home-sale', index: 1 },
    ])
    expect(cards.map((c) => c.kind)).toEqual([copy.oneTimeKind, copy.homeSaleKind])
    expect(storedSaleAt(d, 1)).toEqual(sale())
    expect(storedSaleAt(d, 'new')).toBeUndefined()
    expect(() => storedSaleAt(d, 0)).toThrow('storedSaleAt: an inheritance or gift ("Mom’s estate") reached the home-sale drawer')
    const { model } = profileStore(d)
    expect(within(open(model, cards[1]!.target)).getByRole('textbox', { name: copy.homeSaleSoldForLabel })).toBeInTheDocument()
  })
})

describe('the read-back (R11)', () => {
  it('on `homesale` it names the money kept, the gain and the parts left out and taxed for the couple and a survivor, matching the engine’s rule and the gain worked by hand', () => {
    const item = HOMESALE.oneTimeInflows![0]!
    if (item.kind !== 'homeSale') throw new Error('[test setup] the homesale seed holds a sale')
    const t = item.year - HOMESALE.startCalendarYear
    const deflator = nominalDeflator(HOMESALE.startCalendarYear, t, 0)
    expect(deflator, '[non-vacuity] a later year’s prices').toBeGreaterThan(1)
    // The engine's own rule, couple and survivor (KTD6's two cases).
    const input = homeSaleGainInput(HOMESALE, item, 0)
    const couple = homeSaleTaxableGain(input, t, [t + 1, t + 1])
    const survivor = homeSaleTaxableGain(input, t, [t - 1, t + 1])
    // By hand, in the sale year's dollars: sold for × deflator, less what was paid; the statute's amounts left out.
    const handGain = item.soldForReal * deflator - item.paidDollars
    const joint = homeSaleExclusion.value.joint
    const single = homeSaleExclusion.value.single
    expect(couple.wholeGainReal * deflator).toBeCloseTo(handGain, 4)
    expect(couple.excludedReal * deflator).toBeCloseTo(joint, 4)
    expect(survivor.excludedReal * deflator).toBeCloseTo(single, 4)
    const gainShown = Math.round(handGain / 100) * 100
    const { model } = profileStore(HOMESALE)
    const dialog = open(model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-money]')).toEqual([
      slots.homeSaleReadBackKept(formatMoney(item.amountReal), item.year, formatMoney(Math.round(item.amountReal * deflator))),
    ])
    expect(texts(dialog, '[data-home-sale-gain]')).toEqual([
      slots.homeSaleGainLine(item.year, formatMoney(Math.round((item.soldForReal * deflator) / 100) * 100), false, formatMoney(item.paidDollars), formatMoney(gainShown)),
      // The taxed part also in today's dollars, the figure Cash Flows and Maps print (about $438,800 here).
      slots.homeSaleLeftOutLine(formatMoney(joint), formatMoney(gainShown - joint), item.year, formatMoney(Math.round(couple.taxedReal / 100) * 100)),
      slots.homeSaleSurvivorLine(item.year - 1, formatMoney(single), formatMoney(gainShown - single)),
    ])
    // The plan's state by name, the spine route's housing sentence, the estimate line. No surtax note: a part is taxed, and
    // since the surtax build's U3 the sale's surtax is charged (U5 took the "isn't counted" note out).
    expect(texts(dialog, '[data-home-sale-state]')).toEqual([slots.homeSaleStateSamePart(copy.stateOptionNC), copy.homeSaleOtherStateNote])
    expect(dialog.querySelector('[data-home-sale-surtax]')).toBeNull()
    expect(dialog.textContent, 'no sentence says the surtax isn’t counted').not.toMatch(/surtax/i)
    expect(texts(dialog, '[data-home-sale-housing]')).toEqual([slots.homeSaleHousingLine({ first: HOMESALE.startCalendarYear, last: oneTimeYearRange(HOMESALE).last, sold: item.year, closed: false, expenses: 'retired' })])
    expect(dialog.querySelector('[data-one-time-estimate]')).toHaveTextContent(copy.homeSaleEstimateNote)
    // Never a dollar of tax: the read-back names gains, never what the tax comes to.
    expect(texts(dialog, '[data-home-sale-gain]').join(' ')).not.toMatch(/tax (is|of|comes to) about \$/)
  })

  it('a gain the main-home amount covers is all left out: no state line; a home not the main one leaves nothing out', () => {
    // Under even the one-person amount in the sale year's dollars (about $453,700 less $300,000), so no future taxes any.
    const covered = withItems(HOMESALE, [sale({ soldForReal: 400_000, paidDollars: 300_000 })])
    let dialog = open(profileStore(covered).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-gain]')[1]).toBe(slots.homeSaleLeftOutLine(formatMoney(homeSaleExclusion.value.joint), null, Y + 4))
    expect(dialog.querySelector('[data-home-sale-state]')).toBeNull()
    cleanup()
    dialog = open(profileStore(withItems(HOMESALE, [sale({ mainHome: false })])).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-gain]')[1]).toMatch(/^You answered No to the main-home question, so B9 taxes the whole gain\. About \$[\d,]+ is taxed as a long-term capital gain in \d{4}, about \$[\d,]+ in today’s dollars\.$/)
    expect(dialog.querySelector('[data-home-sale-state]'), 'a taxed gain names the state').not.toBeNull()
  })

  it('past losses to use come off a taxed gain, and the read-back says so; not for a gain all left out, nor for a loss that does not count', () => {
    const gain = (d: ScenarioDraft) => {
      cleanup()
      return texts(open(profileStore(d).model, { kind: 'home-sale', index: 0 }), '[data-home-sale-gain]')
    }
    const loss = (amount: number, year = Y): Pick<ScenarioDraft, 'lossCarryover'> => ({ lossCarryover: { amount, year } })
    // The seed's couple is in North Carolina, whose tax takes the loss too.
    expect(gain({ ...HOMESALE, ...loss(24_000) }).at(-1)).toBe(copy.homeSalePastLossesNC)
    expect(gain({ ...HOMESALE, ...loss(24_000), retirementState: 'PA' }).at(-1)).toBe(copy.homeSalePastLosses)
    for (const d of [HOMESALE, { ...HOMESALE, ...loss(0) }, { ...HOMESALE, ...loss(24_000, Y - 1) }, { ...withItems(HOMESALE, [sale({ soldForReal: 400_000, paidDollars: 300_000 })]), ...loss(24_000) }]) {
      expect(gain(d).join(' ')).not.toMatch(/past losses/)
    }
  })

  it('a taxed part the $100 grain would round away is shown to the dollar: never "none of it is taxed" beside a state line', () => {
    // The home-sale half's whole-file review: a couple's main home in the plan's first year (today's dollars are that
    // year's), sold for $800,040 against $300,000 paid: a $500,040 gain, $40 of it taxed by the engine's rule. To the
    // nearest $100 the gain read $500,000, so the drawer said none of it was taxed while North Carolina's line spoke.
    const first = HOMESALE.startCalendarYear
    expect(nominalDeflator(first, 0, 0), '[premise] the first year’s dollars are today’s').toBe(1)
    const dialog = open(profileStore(withItems(HOMESALE, [sale({ year: first, soldForReal: 800_040, paidDollars: 300_000 })])).model, { kind: 'home-sale', index: 0 })
    const gain = texts(dialog, '[data-home-sale-gain]')
    expect(gain[0]).toBe(slots.homeSaleGainLine(first, formatMoney(800_040), true, formatMoney(300_000), formatMoney(500_040)))
    expect(gain[1]).toBe(slots.homeSaleLeftOutLine(formatMoney(homeSaleExclusion.value.joint), formatMoney(40), first))
    expect(texts(dialog, '[data-home-sale-state]')[0]).toBe(slots.homeSaleStateSamePart(copy.stateOptionNC))
  })

  it('Pennsylvania taxes none of a main home’s gain and all of another; an unpriced state says no state tax is counted, and one not chosen says where to choose it', () => {
    const pa = (mainHome: boolean) => withItems({ ...HOMESALE, retirementState: 'PA' }, [sale({ mainHome, soldForReal: 1_100_000, paidDollars: 250_000 })])
    let dialog = open(profileStore(pa(true)).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-state]')[0]).toBe(slots.homeSaleStateNoneOfMainHome(copy.stateOptionPA))
    cleanup()
    dialog = open(profileStore(pa(false)).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-state]')[0]).toBe(slots.homeSaleStateAll(copy.stateOptionPA))
    cleanup()
    dialog = open(profileStore({ ...HOMESALE, retirementState: 'elsewhere' }).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-state]')).toEqual([copy.homeSaleStateUnpriced])
    cleanup()
    // Not chosen yet is not a state B9 can't tax: one answer fixes it, so the line says where.
    const { retirementState: _none, ...noState } = pa(false)
    dialog = open(profileStore(noState).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-state]')).toEqual([copy.homeSaleStateUnanswered])
  })

  it('each priced state’s sentence says what its sourced treatment taxes, so a re-verified treatment cannot leave the words behind', () => {
    // The home-sale half's whole-file review: the drawer picks its state line by state (`STATE_LINE`), never off the
    // profile the engine prices by, so each sentence is pinned here to the profile's two treatments (KTD7).
    const words: Readonly<Record<'taxed-ordinary' | 'exempt' | 'none', RegExp>> = {
      'taxed-ordinary': /taxes (the same part of the gain|all of the gain)\.$/,
      exempt: /taxes none of a main home’s gain\.$/,
      none: /has no income tax\.$/,
    }
    for (const state of Object.keys(STATE_TAX_PROFILES) as PricedState[]) {
      for (const mainHome of [true, false]) {
        const profile = STATE_TAX_PROFILES[state]
        const treatment = mainHome ? profile.homeSaleGainExcludableTreatment : profile.homeSaleGainNotExcludableTreatment
        if (treatment === 'taxed-if-under-qualified-age') throw new Error(`[test] ${state}'s sale treatment has no drawer words yet`)
        const draft = withItems({ ...HOMESALE, retirementState: state }, [sale({ mainHome, soldForReal: 1_100_000, paidDollars: 250_000 })])
        const dialog = open(profileStore(draft).model, { kind: 'home-sale', index: 0 })
        expect(texts(dialog, '[data-home-sale-state]')[0], `${state}, main home ${String(mainHome)}`).toMatch(words[treatment])
        cleanup()
      }
    }
  })

  it('the housing words: with no costs typed, that nothing changes and what the boxes do; with them, the years the run charges and the card to take them out of', () => {
    const housing = (d: ScenarioDraft) => {
      cleanup()
      return texts(open(profileStore(d).model, { kind: 'home-sale', index: 0 }), '[data-home-sale-housing]')[0]
    }
    const costed = (d: ScenarioDraft, one: OneTimeHomeSale): ScenarioDraft =>
      withSaleCosts(withItems(d, [one]), one, { before: 24_000, after: 14_000 }, { before: copy.homeSaleCostBeforeName, after: copy.homeSaleCostAfterName })
    expect(INHERIT.startCalendarYear, '[premise]').toBe(Y)
    const blank = 'B9 doesn’t change your spending when the home sells. If your housing costs will change, enter what each home costs a year. B9 then charges each one in its own years.'
    for (const d of [INHERIT, HOMESALE]) expect(housing(withItems(d, [sale()]))).toBe(blank)
    const years = `B9 charges $24,000 a year for this home in each year from ${Y} to ${Y + 4}. It charges $14,000 a year for your next home from ${Y + 5}.`
    // Still working: the home's costs sit in both cards. Retired: in one.
    expect(housing(costed(INHERIT, sale()))).toBe(`${years} Take these costs out of both cards under Profile → Expenses, so B9 counts them once.`)
    expect(housing(costed(HOMESALE, sale()))).toBe(`${years} Take these costs out of Retirement expenses under Profile → Expenses, so B9 counts them once.`)
    // What the words say is what the run does.
    expect(buildSpineParams(costed(HOMESALE, sale()))!.purchasesReal!.slice(0, 7)).toEqual([24_000, 24_000, 24_000, 24_000, 24_000, 14_000, 14_000])
    // Sold in its last year, there is no year after to name.
    const last = oneTimeYearRange(HOMESALE).last!
    const atEnd = housing(costed(HOMESALE, sale({ year: last })))
    expect(atEnd).toContain(`from ${Y} to ${last}. Take these`)
    expect(atEnd).not.toContain('next home')
    // Closed with no costs: they belong on no card. Closed with them: they stay on screen.
    const closed = sale({ year: Y, closed: true, amountReal: 0 })
    const gone = 'B9 doesn’t change your spending for this sale. Under Profile → Expenses, leave the costs of the home you sold out of'
    expect(housing(withItems(INHERIT, [closed]))).toBe(`${gone} both cards.`)
    expect(housing(withItems(HOMESALE, [closed]))).toBe(`${gone} Retirement expenses.`)
    expect(housing(costed(HOMESALE, closed))).toContain(`$24,000 a year for this home in ${Y}. It charges $14,000 a year for your next home from ${Y + 1}.`)
  })

  it('the two cost boxes: typed and saved, they seed the next open; one alone is refused under the other; a closed sale asks only where the plan holds them', () => {
    const { model } = profileStore(withItems(HOMESALE, [sale()]))
    let dialog = open(model, { kind: 'home-sale', index: 0 })
    type(box(dialog, copy.homeSaleCostBeforeLabel), '24000')
    save(dialog)
    expect(dialog).toHaveTextContent(copy.errHomeSaleCostRequired)
    type(box(dialog, copy.homeSaleCostAfterLabel), '0')
    save(dialog)
    const d = model.getSnapshot().draft
    expect(d.purchases!.map((p) => [p.name, p.amount, p.throughYear])).toEqual([[copy.homeSaleCostBeforeName, 24_000, Y + 4]])
    // Its card on Goals opens this drawer, where the $0 is an answer.
    const card = goalsView(d, false).cards.find((c) => c.name === copy.homeSaleCostBeforeName)!
    expect(card.target).toEqual({ kind: 'home-sale', index: 0 })
    cleanup()
    dialog = open(model, { kind: 'purchase', id: d.purchases![0]!.id })
    expect(box(dialog, copy.homeSaleCostBeforeLabel), 'a door by the purchase’s id opens the sale').toHaveValue('24,000')
    expect(box(dialog, copy.homeSaleCostAfterLabel)).toHaveValue('0')
    cleanup()
    dialog = open(profileStore(withItems(HOMESALE, [sale({ year: Y, closed: true, amountReal: 0 })])).model, { kind: 'home-sale', index: 0 })
    expect(within(dialog).queryByRole('textbox', { name: copy.homeSaleCostBeforeLabel })).toBeNull()
  })

  it('a new year says which loan’s early payoff goes with it; answered closed, it asks him to delete the loan the sale paid', () => {
    const withLoan = (payoffYear: number): ScenarioDraft => ({ ...withItems(HOMESALE, [sale()]), loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear }] })
    const { model } = profileStore(withLoan(Y + 4))
    let dialog = open(model, { kind: 'home-sale', index: 0 })
    const loans = () => texts(dialog, '[data-home-sale-loan]')
    expect(loans()).toEqual([])
    for (const year of [Y + 2, Y + 7]) {
      type(box(dialog, copy.homeSaleYearFieldLabel), String(year))
      expect(loans(), 'and never that its payments run past the sale').toEqual([slots.homeSaleLoansMoved(['Mortgage'], year)])
    }
    save(dialog)
    expect(model.getSnapshot().draft.loans![0]!.payoffYear).toBe(Y + 7)
    cleanup()
    dialog = open(profileStore({ ...withLoan(Y), ...{ oneTimeInflows: [sale({ year: Y, closed: true, amountReal: 0 })] } }).model, { kind: 'home-sale', index: 0 })
    expect(loans()).toEqual(['If this sale paid off “Mortgage”, delete that loan under Profile → Net Worth. Your balances already count it as paid.'])
  })

  it('a loan paid off in the sale’s year: the drawer, the card and Settings show what is left, and a sale too small says who pays the rest', () => {
    // The textbook loan's balance after five years of payments, from a printed table: $279,163.07. The sale closes at its year's end, so five are made.
    const kept = (amountReal: number): ScenarioDraft => ({ ...withItems(HOMESALE, [sale({ amountReal })]), loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: Y + 4 }] })
    const money = (d: ScenarioDraft) => {
      cleanup()
      return texts(open(profileStore(d).model, { kind: 'home-sale', index: 0 }), '[data-home-sale-money]')[0]!
    }
    const said = money(kept(400_000))
    const paid = Number(/what you still owe on “Mortgage” after that year’s payments: \$([\d,]+) in today’s dollars/.exec(said)![1]!.replaceAll(',', ''))
    const deflator = nominalDeflator(Y, 4, 0)
    expect(Math.abs(paid * deflator - 279_163)).toBeLessThan(40)
    const left = formatMoney(400_000 - paid)
    expect(said).toContain(`B9 adds $${left} to your taxable account at the end of ${Y + 4}`)
    expect(incomeView(kept(400_000), false).cards.find((c) => c.id === 'one-time-0')!.rows).toEqual([{ label: copy.profileRowKept, value: slots.oneTimeComesIn(left, Y + 4) }])
    expect(money(kept(100_000))).toBe(`This sale first pays $100,000 of what you still owe on “Mortgage”, in today’s dollars. Your income and savings pay the rest. ${copy.homeSaleLoansTookAll}`)
  })

  it('a next home dearer than the sale: whatever pays the rest, B9 counts none of it until it is entered', () => {
    const over = withItems(HOMESALE, [sale({ soldForReal: 700_000, amountReal: 0, nextHomeReal: 900_000 })])
    const dialog = open(profileStore(over).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-next-gap]')).toEqual([slots.homeSaleNextOver('200,000', false)])
    expect(slots.homeSaleNextOver('200,000', false)).toContain('If your savings pay it, add a purchase under Profile → Goals, in the year the home sells.')
    // With money kept, that pays first: a purchase beside it is drawn from savings before the sale's money lands.
    cleanup()
    const keeps = open(profileStore(withItems(HOMESALE, [sale({ soldForReal: 700_000, amountReal: 200_000, nextHomeReal: 700_000 })])).model, { kind: 'home-sale', index: 0 })
    expect(texts(keeps, '[data-home-sale-next-gap]')[0]).toContain('first lower the money left to invest, as low as $0. Then add the rest of the difference as a purchase')
    // What the words say: the next home's figure alone charges nothing; the purchase does, in the sale's year.
    const { nextHomeReal: _next, ...plain } = sale({ soldForReal: 700_000, amountReal: 0 })
    expect(buildSpineParams(over)).toEqual(buildSpineParams(withItems(HOMESALE, [plain])))
    const paid = buildSpineParams({ ...over, purchases: [{ id: 'next', name: 'The rest of the next home', year: Y + 4, amount: 200_000 }] })
    expect(paid!.purchasesReal!.flatMap((x, t) => (x > 0 ? [[t, x]] : []))).toEqual([[4, 200_000]])
  })

  it('nothing kept says no money comes from the sale and its tax still counts; a spine plan with $0 saved says none of it counts', () => {
    let dialog = open(profileStore(withItems(HOMESALE, [sale({ amountReal: 0 })])).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-money]')).toEqual([copy.homeSaleKeptNone])
    cleanup()
    const broke = { ...HOMESALE, enteredAccounts: HOMESALE.enteredAccounts.map((a) => ({ ...a, valueToday: 0 })), oneTimeInflows: [sale()] }
    dialog = open(profileStore(broke).model, { kind: 'home-sale', index: 0 })
    expect(texts(dialog, '[data-home-sale-money]')).toEqual([copy.oneTimeNoSavings])
  })
})

describe('a closed sale (R17) and the save-year flags (R15)', () => {
  it('a sale dated in the save year is asked whether it had closed; a yes hides the kept question, saves it closed, and the card says it closed and its tax counts', () => {
    const balances: BalancesYear = { year: Y + 4, enteredNow: false }
    const { model } = profileStore(withItems({ ...HOMESALE, savedAt: dayIn(Y + 4) }, [sale()]))
    let dialog = open(model, { kind: 'home-sale', index: 0 }, balances)
    const legend = slots.homeSaleClosedLegend(Y + 4)
    expect(within(dialog).getByRole('group', { name: legend })).toHaveAccessibleDescription(copy.homeSaleClosedHelp)
    expect(dialog.querySelector('[data-one-time-flag]'), 'with money kept, the question carries R15, no separate flag').toBeNull()
    pickIn(dialog, legend, copy.homeSaleClosedYes)
    expect(within(dialog).queryByRole('textbox', { name: copy.homeSaleKeptLabel })).toBeNull()
    expect(texts(dialog, '[data-home-sale-money]')).toEqual([slots.homeSaleReadBackClosed(Y + 4, false)])
    // Closed, the price is known: the gain line speaks in the past tense and the unknowable line goes (U11's pre-walk).
    expect(texts(dialog, '[data-home-sale-gain]')[0]).toMatch(new RegExp(`^It closed in ${Y + 4} for about \\$[\\d,]+ in ${Y + 4}’s dollars\\. `))
    expect(dialog.querySelector('[data-one-time-estimate]')).toBeNull()
    // A no brings the kept question back blank: a closed sale's $0 was never an answer to it.
    pickIn(dialog, legend, copy.homeSaleClosedNo)
    expect(box(dialog, copy.homeSaleKeptLabel)).toHaveValue('')
    pickIn(dialog, legend, copy.homeSaleClosedYes)
    save(dialog)
    const saved = model.getSnapshot().draft.oneTimeInflows![0]!
    expect(saved).toEqual(sale({ amountReal: 0, closed: true }))
    const card = incomeView(model.getSnapshot().draft, false, balances).cards.find((c) => c.id === 'one-time-0')!
    expect(card.rows).toEqual([
      { label: copy.profileRowClosed, value: slots.homeSaleClosedIn(Y + 4) },
      { label: copy.profileRowGainTax, value: slots.homeSaleTaxCounted(Y + 4) },
    ])
    expect(card.note, 'a closed sale in the save year: nothing counts twice').toBeUndefined()
    // Moving the year past the save year drops the question and asks the kept figure afresh.
    cleanup()
    dialog = open(model, { kind: 'home-sale', index: 0 }, balances)
    expect(within(dialog).queryByRole('textbox', { name: copy.homeSaleKeptLabel })).toBeNull()
    type(box(dialog, copy.homeSaleYearFieldLabel), String(Y + 5))
    expect(within(dialog).queryByRole('group', { name: legend })).toBeNull()
    expect(box(dialog, copy.homeSaleKeptLabel)).toHaveValue('')
  })

  it('the card flags a sale with money kept by R17’s words and a $0-kept sale before the save year by the tax words, never by “delete”', () => {
    const d = withItems(RETIRED, [sale({ year: Y + 2 }), sale({ id: 's2', year: Y + 3 }), sale({ id: 's3', year: Y + 4 }), sale({ id: 's4', year: Y + 2, amountReal: 0, closed: true }), sale({ id: 's5', year: Y + 3, amountReal: 0, closed: true })])
    const notes = (balances: BalancesYear) => incomeView(d, false, balances).cards.filter((c) => c.id.startsWith('one-time-')).map((c) => c.note)
    expect(notes({ year: Y + 3, enteredNow: false })).toEqual([
      slots.homeSaleFlagOpenBefore(Y + 3),
      slots.homeSaleFlagOpenInYear(Y + 3),
      undefined,
      slots.homeSaleFlagTax(Y + 3),
      undefined,
    ])
    expect(notes({ year: Y + 3, enteredNow: true })[1]).toBe(copy.homeSaleFlagOpenInYearNow)
    for (const n of [...notes({ year: Y + 3, enteredNow: false }), ...notes({ year: Y + 3, enteredNow: true })]) expect(n ?? '').not.toMatch(/delet/i)
  })

  it('the drawer shows the tax words for a closed sale dated before the save year', () => {
    const { model } = profileStore(withItems(RETIRED, [sale({ year: Y + 2, amountReal: 0, closed: true })]))
    const dialog = open(model, { kind: 'home-sale', index: 0 }, { year: Y + 3, enteredNow: false })
    expect(dialog.querySelector('[data-one-time-flag]')).toHaveTextContent(slots.homeSaleFlagTax(Y + 3))
    expect(radioIn(dialog, slots.homeSaleClosedLegend(Y + 3), copy.homeSaleClosedYes)).toBeChecked()
  })
})

describe('Blueprint (R13) and the Add menus', () => {
  const input = (draft: ScenarioDraft, over: Partial<BlueprintInput>): BlueprintInput => ({
    draft,
    tab: 'goals',
    readOnly: false,
    agedBalancesYear: undefined,
    answer: { kind: 'pending' },
    refiguring: false,
    anchor: { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 },
    ...over,
  })

  it('the Goals tile prints “Home sale” at its year and opens the sale drawer; the legend names the kinds the plan holds', () => {
    const v = blueprintView(input(withItems(RETIRED, [sale(), sale({ id: 's2', year: Y + 6, amountReal: 0, closed: true })]), {}))
    if (v.body.kind !== 'goals') throw new Error('goals body')
    const tiles = v.body.groups.flatMap((g) => g.tiles).filter((t) => t.id.startsWith('one-time-'))
    expect(tiles.map((t) => [t.category, t.value, t.target])).toEqual([
      [copy.homeSaleKind, slots.homeSaleTileKept(slots.workbenchFactDollars('400,000')), { kind: 'home-sale', index: 0 }],
      [copy.homeSaleKind, copy.homeSaleTileClosed, { kind: 'home-sale', index: 1 }],
    ])
    expect(v.legend.find((l) => l.id === 'one-time')!.label).toBe(copy.homeSaleKind)
    expect(blueprintView(input(withItems(RETIRED, [gift, sale()]), {})).legend.find((l) => l.id === 'one-time')!.label).toBe(copy.blueprintCatOneTimeBoth)
    expect(blueprintView(input(withItems(RETIRED, [gift]), {})).legend.find((l) => l.id === 'one-time')!.label).toBe(copy.oneTimeKind)
  })

  it('the Income lane holds a sale in the “Both of you” row; both Add menus offer “Home sale”', () => {
    const v = blueprintView(input(withItems(RETIRED, [sale()]), { tab: 'ise' }))
    if (v.body.kind !== 'ise') throw new Error('ise body')
    expect(v.body.lanes.find((l) => l.id === 'income')!.shared?.tiles.map((t) => [t.id, t.category, t.target])).toEqual([['one-time-0', copy.shellPageIncome, { kind: 'home-sale', index: 0 }]])
    const leaves = (items: NonNullable<typeof v.add>['items']) => items.flatMap((i) => ('items' in i ? i.items.map((l) => l.target) : [i.target]))
    expect(leaves(v.add!.items)).toContainEqual({ kind: 'new-home-sale' })
    expect(leaves(incomeView(RETIRED, false).add!.items)).toContainEqual({ kind: 'new-home-sale' })
    expect(incomeView({ ...RETIRED, incomeStreams: [] }, false).lines).toContain(copy.profileIncomeOtherNone)
  })
})

describe('a loan on the plan (b9-56, the loan half’s review): the payoff is counted once', () => {
  // `mortgage`: $300,000 at 6% read January of the build year, $1,798.65 a month, so its 360th payment (the $1.58 left
  // over folded in) falls in December of Y + 29, its last charge year.
  const MORTGAGE = DEV_SEEDS.mortgage
  const loan = MORTGAGE.loans![0]!
  it('the kept help names the loan and the sale year; the read-back names only a loan still charging after the sale year', () => {
    const words = homeSaleLoanWords(MORTGAGE, Y + 4)
    expect(words.keptHelp).toBe(slots.homeSaleKeptHelpLoans(['Mortgage'], ['Mortgage'], Y + 4))
    expect(words.keptHelp).toBe(
      `Take off the price of your next home, and any other loan on this one. Don’t take off “Mortgage”: you entered it on Net Worth. If it’s on this home, set its early payoff year there to ${Y + 4}. B9 then pays it with this sale’s money. Don’t take off income tax: B9 counts it. If nothing is left, enter 0.`,
    )
    expect(words.loans).toEqual([slots.homeSaleLoanRunsPast('Mortgage', Y + 4)])
    // A balance read after the sale's year: no payoff in that year can be saved, so neither line asks for one.
    const late = homeSaleLoanWords({ ...MORTGAGE, loans: [{ ...loan, balanceYear: Y + 1 }] }, Y)
    expect(late.keptHelp).not.toContain('early payoff year')
    expect(late.loans).toEqual([
      `“Mortgage” still has payments after ${Y}. Its balance is from ${Y + 1}, after this sale, so this sale can’t pay it off. B9 keeps counting its payments. If this sale is to pay it, enter ${Y + 1} or later for the sale.`,
    ])
    expect(homeSaleLoanWords(MORTGAGE, Y + 28).loans, 'its last year, Y + 29, is after a Y + 28 sale').toHaveLength(1)
    expect(homeSaleLoanWords(MORTGAGE, Y + 29).loans, 'nothing charged after a sale in its last year').toEqual([])
    // Round 2: a loan whose last charge is in or before the sale year is told only not to take it off.
    expect(homeSaleLoanWords(MORTGAGE, Y + 29).keptHelp, 'ends in the sale year: no payoff instruction').toBe(
      'Take off the price of your next home, and any other loan on this one. Don’t take off “Mortgage”: you entered it on Net Worth. Don’t take off income tax: B9 counts it. If nothing is left, enter 0.',
    )
    const paidAtSale: ScenarioDraft = { ...MORTGAGE, loans: [{ ...loan, payoffYear: Y + 4 }] }
    expect(homeSaleLoanWords(paidAtSale, Y + 4).loans, 'an early payoff in the sale year ends it there').toEqual([])
    expect(homeSaleLoanWords(paidAtSale, Y + 4).keptHelp, 'the help still says not to take it off, and no more').toBe(slots.homeSaleKeptHelpLoans(['Mortgage'], [], Y + 4))
    expect(homeSaleLoanWords(paidAtSale, Y + 4).keptHelp).not.toContain('early payoff year')
    // Until the drawer has a year, the help says "the year it closes", tells every loan, and no loan line shows.
    expect(homeSaleLoanWords(MORTGAGE, undefined)).toEqual({ keptHelp: slots.homeSaleKeptHelpLoans(['Mortgage'], ['Mortgage'], null), loans: [] })
    expect(slots.homeSaleKeptHelpLoans(['Mortgage'], ['Mortgage'], null)).toContain('to the year it closes')
    // Two loans, the car loan ending before Y + 4: both named not to take off, only the mortgage told the sale year.
    const two: ScenarioDraft = { ...MORTGAGE, loans: [loan, { ...loan, id: 'loan-car', name: 'Car loan', balance: 20_000, monthlyPayment: 500 }] }
    expect(homeSaleLoanWords(two, Y + 4).keptHelp).toContain(`Don’t take off “Mortgage” and “Car loan”: you entered them on Net Worth. If “Mortgage” is on this home, set its early payoff year there to ${Y + 4}`)
    expect(homeSaleLoanWords(two, Y + 4).loans, 'the car loan ends before Y + 4').toEqual([slots.homeSaleLoanRunsPast('Mortgage', Y + 4)])
    expect(homeSaleLoanWords(two, undefined).keptHelp, 'no year yet: both told').toContain('If one of them is on this home, set its early payoff year there to the year it closes')
  })
  it('a date-route plan whose working-year cost is still owed says what the answer it will show does: the payoff comes out of savings', () => {
    // The drawer opens while the cost is owed (council wf_4e81f0de-84e: it is a missing fact, so no answer shows until it is
    // given), and the run that then shows carries it and charges the lump, so the help reads the same with W as without.
    const { workingYearCost: _w, ...noW } = DEV_SEEDS.dateloan
    expect(missingRequiredFacts(noW), '[test setup] the cost is owed').toContainEqual({ labelKey: 'profileWorkingCostName' })
    const words = homeSaleLoanWords(noW, Y + 1)
    expect(words.keptHelp).toBe(slots.homeSaleKeptHelpLoans(['Car loan'], ['Car loan'], Y + 1))
    expect(words.keptHelp).toBe(
      `Take off the price of your next home, and any other loan on this one. Don’t take off “Car loan”: you entered it on Net Worth. If it’s on this home, set its early payoff year there to ${Y + 1}. B9 then pays it with this sale’s money. Don’t take off income tax: B9 counts it. If nothing is left, enter 0.`,
    )
    expect(homeSaleLoanWords(DEV_SEEDS.dateloan, Y + 1).keptHelp, 'W carried: the same words').toBe(words.keptHelp)
  })
  it('a plan with no loan is told to take off any loan it pays off', () => {
    expect(homeSaleLoanWords(HOMESALE, Y + 4)).toEqual({ keptHelp: copy.homeSaleKeptHelp, loans: [] })
    expect(copy.homeSaleKeptHelp).toBe('Take off any loan you pay off and the price of your next home. Don’t take off income tax: B9 counts it. If nothing is left, enter 0.')
  })
  it('the drawer shows the loan help under the kept figure and the loan line under the fields', () => {
    const { model } = profileStore(withItems(MORTGAGE, [sale()]))
    const dialog = open(model, { kind: 'home-sale', index: 0 })
    expect(box(dialog, copy.homeSaleKeptLabel)).toHaveAccessibleDescription(slots.homeSaleKeptHelpLoans(['Mortgage'], ['Mortgage'], Y + 4))
    expect(texts(dialog, '[data-home-sale-loan]')).toEqual([slots.homeSaleLoanRunsPast('Mortgage', Y + 4)])
    expect(texts(dialog, '[data-home-sale-housing]')[0]).not.toContain('mortgage')
  })
})
