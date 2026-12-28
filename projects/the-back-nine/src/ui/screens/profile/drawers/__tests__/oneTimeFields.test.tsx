// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { buildDateInput } from '@intake/intakeMap'
import { nominalDeflator } from '@intake/priceFrame'
import { formatMoney } from '@intake/moneyFormat'
import { withOneTimeInflows } from '@intake/whatIf'
import type { OneTimeGift, OneTimeInflow } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { deriveStaleness } from '@store/staleness'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { composeReentry } from '../../../../reentryChrome'
import type { BalancesYear } from '../../../../resultSave'
import { scenarioFromDraft } from '../../../../scenarioFromDraft'
import { exposureForDraft } from '../../../../stalenessExposure'
import { profileStore } from '../../__tests__/profileStore'
import { blueprintView, type BlueprintInput } from '../../blueprintView'
import { DrawerFor } from '../../drawerHost'
import { deleteOneTime, storedGiftAt } from '../oneTimeFields'
import { incomeView } from '../../profileView'
import type { DrawerTarget } from '../../profileView'

/**
 * Gap 5's U4 (the plan's U4 test scenarios), on the real store and the real composers: an inheritance or gift added,
 * edited and deleted through its drawer; every R3 problem refused under its field; a couple asked whose it is and, for
 * one person's, whether it still comes to the other; the read-back equal to the params the draft builds; R15's flag on
 * the card, in the drawer and at the re-entry gate, keyed on the persisted save year; R17 asked for an item in that year;
 * Blueprint's Goals tile at its calendar year with both ages and its Income tile in its owner's cell or the household's
 * row. Every expected figure is read from the fixture's own facts and the plan's own price frame, never typed.
 */
afterEach(cleanup)

const INHERIT = DEV_SEEDS.dateinherit // dip's working household, $250,000 in SEED_BUILD_YEAR + 4, both people's
const RETIRED = DEV_SEEDS.retired
const Y = SEED_BUILD_YEAR
const gift = (over: Partial<Omit<OneTimeGift, 'kind'>> = {}): OneTimeGift => ({ id: 'g1', kind: 'gift', name: 'Mom’s estate', year: Y + 3, amountReal: 200_000, ...over })
const withGifts = (d: ScenarioDraft, items: readonly OneTimeInflow[]): ScenarioDraft => ({ ...d, oneTimeInflows: items })
/** An epoch-day in the middle of `year` (`epochDayToCalendarYear` reads it as that year). */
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
const pick = (dialog: HTMLElement, label: string) => act(() => fireEvent.click(within(dialog).getByRole('radio', { name: label })))
const save = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))

describe('money dated before the plan’s first year (the January walk, 2026-12-28)', () => {
  it('the card and the drawer say to delete it or give it a new year, and the drawer no longer asks whether it came in', () => {
    const moved = withGifts({ ...RETIRED, startCalendarYear: Y + 1 }, [gift({ year: Y })])
    const entered = { year: Y, enteredNow: false }
    expect(incomeView(moved, false, entered).cards.find((c) => c.id === 'one-time-0')!.note).toBe(slots.oneTimeBeforePlan(Y + 1, Y))
    const dialog = open(profileStore(moved).model, { kind: 'one-time', index: 0 }, entered)
    expect(dialog.querySelector('[data-one-time-flag]')).toHaveTextContent(slots.oneTimeBeforePlan(Y + 1, Y))
    expect(within(dialog).queryByRole('group', { name: slots.oneTimeArrivedLegend(Y) })).toBeNull()
  })
})

describe('the drawer: add, edit, delete (R1 to R3)', () => {
  it('adds a gift from Add income: the list gains the item as typed, both people’s, with a fresh id, and the card reads it back', () => {
    const { model, recompute } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-one-time' })
    expect(within(dialog).getByRole('heading', { name: copy.oneTimeNewTitle })).toBeInTheDocument()
    type(box(dialog, copy.oneTimeNameLabel), 'Mom’s estate')
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y + 3))
    type(box(dialog, copy.oneTimeAmountLabel), '200000')
    pick(dialog, copy.blueprintBothOfYou)
    save(dialog)
    const items = model.getSnapshot().draft.oneTimeInflows!
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ kind: 'gift', name: 'Mom’s estate', year: Y + 3, amountReal: 200_000 })
    expect('heirIndex' in items[0]! || 'leftTo' in items[0]!, 'both people’s carries no heir').toBe(false)
    expect(items[0]!.id).toMatch(/^[0-9a-f]{24}$/)
    expect(recompute).toHaveBeenCalledTimes(1)
    const card = incomeView(model.getSnapshot().draft, false).cards.find((c) => c.id === 'one-time-0')!
    expect(card.kind).toBe(copy.oneTimeKind)
    expect(card.rows).toEqual([
      { label: copy.profileRowComesIn, value: slots.oneTimeComesIn('200,000', Y + 3) },
      { label: copy.profileRowFor, value: copy.blueprintBothOfYou },
    ])
    expect(card.target).toEqual({ kind: 'one-time', index: 0 })
  })

  it('one Save names every blank, each under its own field, and writes nothing', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-one-time' })
    const shows = (words: string) => expect(within(dialog).getByText(words)).toBeInTheDocument()
    save(dialog)
    // His sit-down's note 37: a blank item named one box a press.
    for (const words of [copy.errOneTimeNameRequired, copy.errOneTimeYearRequired, copy.errOneTimeAmountRequired, copy.errOneTimeWhoseRequired]) shows(words)
    type(box(dialog, copy.oneTimeNameLabel), 'Gift from Dad')
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y - 1))
    save(dialog)
    expect(within(dialog).getAllByText(/Enter a year in that range\.$/).length).toBeGreaterThan(0)
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y + 2))
    type(box(dialog, copy.oneTimeAmountLabel), '0')
    save(dialog)
    shows(copy.errOneTimeAmountZero)
    type(box(dialog, copy.oneTimeAmountLabel), '50000')
    save(dialog)
    shows(copy.errOneTimeWhoseRequired)
    expect(model.getSnapshot().draft.oneTimeInflows).toBeUndefined()
  })

  it('a couple’s one-person item asks whether it still comes to the other, naming both, and saves the heir with the answer', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-one-time' })
    type(box(dialog, copy.oneTimeNameLabel), 'Aunt’s estate')
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y + 5))
    type(box(dialog, copy.oneTimeAmountLabel), '100000')
    expect(within(dialog).queryByRole('group', { name: /before it comes/ }), 'not asked before whose is answered').toBeNull()
    pick(dialog, 'Sam')
    expect(within(dialog).getByRole('group', { name: slots.oneTimeLeftToLegend('Sam', false, 'Alex') })).toBeInTheDocument()
    save(dialog)
    expect(within(dialog).getByText(copy.errOneTimeLeftToRequired)).toBeInTheDocument()
    pick(dialog, copy.oneTimeLeftToNo)
    save(dialog)
    expect(model.getSnapshot().draft.oneTimeInflows![0]).toMatchObject({ heirIndex: 1, leftTo: 'someone-else' })
  })

  // The review's round 3: the still-comes question is about one heir, so its answer never carries to the other person.
  it('switching whose it is to the other person clears the still-comes answer, so it is asked again about the new heir', () => {
    const { model } = profileStore(RETIRED)
    const dialog = open(model, { kind: 'new-one-time' })
    type(box(dialog, copy.oneTimeNameLabel), 'Aunt’s estate')
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y + 5))
    type(box(dialog, copy.oneTimeAmountLabel), '100000')
    pick(dialog, 'Alex')
    pick(dialog, slots.oneTimeLeftToYes('Sam'))
    pick(dialog, 'Sam')
    // MUTANT: keep the old leftTo across the switch: "Yes, to Alex" reads selected and Save keeps it: this reds.
    expect(within(dialog).getByRole('radio', { name: slots.oneTimeLeftToYes('Alex') })).not.toBeChecked()
    save(dialog)
    expect(within(dialog).getByText(copy.errOneTimeLeftToRequired)).toBeInTheDocument()
  })

  it('an edit replaces the item in place with its own id; Delete (twice) takes the last item and the key with it', () => {
    const { model } = profileStore(withGifts(RETIRED, [gift({ id: 'keep-me' })]))
    let dialog = open(model, { kind: 'one-time', index: 0 })
    pick(dialog, copy.blueprintBothOfYou)
    type(box(dialog, copy.oneTimeAmountLabel), '275000')
    save(dialog)
    expect(model.getSnapshot().draft.oneTimeInflows).toEqual([gift({ id: 'keep-me', amountReal: 275_000 })])
    cleanup()
    dialog = open(model, { kind: 'one-time', index: 0 })
    const del = () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: /delete/i })))
    del()
    del()
    expect('oneTimeInflows' in model.getSnapshot().draft, 'the last item deleted removes the key (KTD2)').toBe(false)
  })

  // The one-time what-if plan's U7: Delete writes through the list's one writer (`withOneTimeInflows`), so a what-if's
  // leave-out writes exactly this draft.
  it('deleteOneTime of the only item writes no list key; of one of two it leaves the other in place; both equal the list writer’s draft', () => {
    const only = withGifts(RETIRED, [gift()])
    const gone = deleteOneTime(only, 0)
    expect('oneTimeInflows' in gone, 'never an empty list').toBe(false)
    expect(gone).toEqual(withOneTimeInflows(only, []))
    const second = gift({ id: 'g2', name: 'Gift from Dad', year: Y + 6 })
    const two = withGifts(RETIRED, [gift(), second])
    expect(deleteOneTime(two, 0).oneTimeInflows).toEqual([second])
    expect(deleteOneTime(two, 1).oneTimeInflows).toEqual([gift()])
    expect(deleteOneTime(two, 0)).toEqual(withOneTimeInflows(two, [second]))
    expect(two.oneTimeInflows, 'the handed draft is never written').toEqual([gift(), second])
  })
})

describe('the gift drawer never opens a home sale (gap 5’s U7, insight 147)', () => {
  it('storedGiftAt hands the drawer a gift and nothing for a new item, and throws on a home sale, so its Save can never rebuild a sale as a tax-free gift', () => {
    const sale: OneTimeInflow = { id: 's1', kind: 'homeSale', name: 'Selling the house', year: Y + 8, amountReal: 300_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true }
    const d = withGifts(RETIRED, [gift(), sale])
    expect(storedGiftAt(d, 0)).toEqual(gift())
    expect(storedGiftAt(d, 'new')).toBeUndefined()
    expect(() => storedGiftAt(d, 1)).toThrow('storedGiftAt: a home sale ("Selling the house") reached the inheritance-or-gift drawer')
  })
})

describe('the read-back (R11) and the save-year flag (R15, R17)', () => {
  it('on `dateinherit` the read-back names the params the draft builds: the cash, its year, and that year’s dollars from the plan’s own price frame', () => {
    const item = INHERIT.oneTimeInflows![0]!
    const built = buildDateInput(INHERIT)!.params.overlay!.oneTimeInflows![0]!
    expect(built).toEqual({ year: item.year, cashReal: item.amountReal })
    const { model } = profileStore(INHERIT)
    const dialog = open(model, { kind: 'one-time', index: 0 })
    const nominal = formatMoney(Math.round(built.cashReal * nominalDeflator(INHERIT.startCalendarYear, built.year - INHERIT.startCalendarYear, 0)))
    expect(nominal, '[non-vacuity] a later year’s dollars differ from today’s').not.toBe(formatMoney(built.cashReal))
    expect(dialog.querySelector('[data-one-time-readback]')).toHaveTextContent(slots.oneTimeReadBack(formatMoney(built.cashReal), built.year, nominal))
    // R6 in words, typed out (the slot above is the renderer under test): a future whose savings ran out is never credited.
    expect(dialog.querySelector('[data-one-time-readback]')?.textContent).toMatch(/If your savings run out before then, B9 doesn’t count it\./)
    expect(dialog.querySelector('[data-one-time-estimate]')).toHaveTextContent(copy.oneTimeEstimateNote)
  })

  it('an item left to someone else says the heir’s condition where it is answered; a spine plan with $0 saved says none of it counts', () => {
    const { model } = profileStore(withGifts(RETIRED, [gift({ heirIndex: 1, leftTo: 'someone-else' })]))
    const dialog = open(model, { kind: 'one-time', index: 0 })
    expect(within(dialog).getByText(slots.oneTimeLeftToHelp('Sam', false))).toBeInTheDocument()
    cleanup()
    const broke = { ...RETIRED, enteredAccounts: RETIRED.enteredAccounts.map((a) => ({ ...a, valueToday: 0 })) }
    const { model: m2 } = profileStore(withGifts(broke, [gift()]))
    expect(open(m2, { kind: 'one-time', index: 0 }).querySelector('[data-one-time-readback]')).toHaveTextContent(copy.oneTimeNoSavings)
    cleanup()
    // A balance still owed (note 27) is not $0 in savings.
    const owing = { ...RETIRED, enteredAccounts: RETIRED.enteredAccounts.map((a) => ({ ...a, valueToday: undefined })) }
    const { model: m3 } = profileStore(withGifts(owing, [gift()]))
    expect(open(m3, { kind: 'one-time', index: 0 }).querySelector('[data-one-time-readback]')).not.toHaveTextContent(copy.oneTimeNoSavings)
  })

  it('the card flags an item dated before the persisted save year and one in it, never one after; the persisted year wins over the draft’s stale stamp', () => {
    // The draft was loaded from a 2026 save (its own stamp); the household re-saved in Y + 3 this session.
    const d = withGifts({ ...RETIRED, savedAt: dayIn(Y) }, [gift({ year: Y + 2 }), gift({ id: 'g2', year: Y + 3 }), gift({ id: 'g3', year: Y + 4 })])
    const notes = (balances?: BalancesYear) => incomeView(d, false, balances).cards.filter((c) => c.id.startsWith('one-time-')).map((c) => c.note)
    expect(notes({ year: Y + 3, enteredNow: false })).toEqual([slots.oneTimeFlagSaved(Y + 3), slots.oneTimeFlagSaved(Y + 3), undefined])
    // Balances changed this session are this year's: the in-year words name no year (review round 1, the yearly update).
    expect(notes({ year: Y + 3, enteredNow: true })).toEqual([slots.oneTimeFlagSaved(Y + 3), copy.oneTimeFlagInYearNow, undefined])
    // With no persisted year handed down the draft's own stamp is the reading (here the older save: nothing flagged).
    expect(notes()).toEqual([undefined, undefined, undefined])
  })

  it('the drawer flags a year before the save year, and asks R17 for the save year itself, refusing a yes', () => {
    const { model } = profileStore(withGifts(RETIRED, [gift({ year: Y + 2 })]))
    let dialog = open(model, { kind: 'one-time', index: 0 }, { year: Y + 3, enteredNow: false })
    expect(dialog.querySelector('[data-one-time-flag]')).toHaveTextContent(slots.oneTimeFlagSaved(Y + 3))
    expect(within(dialog).queryByRole('group', { name: slots.oneTimeArrivedLegend(Y + 3) })).toBeNull()
    type(box(dialog, copy.oneTimeYearFieldLabel), String(Y + 3))
    expect(dialog.querySelector('[data-one-time-flag]'), 'the save year itself draws the question instead').toBeNull()
    expect(within(dialog).getByRole('group', { name: slots.oneTimeArrivedLegend(Y + 3) })).toBeInTheDocument()
    pick(dialog, copy.blueprintBothOfYou)
    pick(dialog, copy.oneTimeArrivedYes)
    save(dialog)
    expect(within(dialog).getByText(copy.errOneTimeArrivedGift)).toBeInTheDocument()
    pick(dialog, copy.oneTimeArrivedNo)
    save(dialog)
    expect(model.getSnapshot().draft.oneTimeInflows![0]!.year).toBe(Y + 3)
    cleanup()
    // A plan never saved: its first year is the save year, so an item dated then is asked R17 too, in the present tense
    // (its balances are this session's, or on the stepper's Income step not entered yet: review round 1).
    dialog = open(profileStore(RETIRED).model, { kind: 'new-one-time' })
    type(box(dialog, copy.oneTimeYearFieldLabel), String(RETIRED.startCalendarYear))
    expect(within(dialog).getByRole('group', { name: copy.oneTimeArrivedLegendNow })).toBeInTheDocument()
    expect(within(dialog).getByRole('radio', { name: copy.oneTimeArrivedYesNow })).toBeInTheDocument()
    cleanup()
    // Balances changed since the save (the yearly update): today's year, asked in the present tense too.
    dialog = open(profileStore(withGifts(RETIRED, [gift({ year: Y + 5 })])).model, { kind: 'one-time', index: 0 }, { year: Y + 5, enteredNow: true })
    expect(within(dialog).getByRole('group', { name: copy.oneTimeArrivedLegendNow })).toBeInTheDocument()
  })

  it('the re-entry gate names each flagged item with its amount and year, in its before or in-year words; an item after the save says nothing', () => {
    const draft = withGifts(RETIRED, [gift({ year: Y + 1 }), gift({ id: 'g2', name: 'Gift from Dad', year: Y + 2, amountReal: 30_000 }), gift({ id: 'g3', year: Y + 3 })])
    const r = scenarioFromDraft(draft)
    if (!r.ready) throw new Error('[test setup] the draft must be save-ready')
    const scenario = { ...r.scenario, savedAt: dayIn(Y + 2) }
    const report = deriveStaleness(scenario, dayIn(Y + 2), exposureForDraft(draft), { costStale: false, leftOverStale: false })
    const lines = composeReentry(scenario, report, { costStale: null, leftOverStale: null, typedBelow: null }, []).noteLines
    expect(report.anyStale).toBe(true)
    expect(lines).toContain(slots.stalenessOneTimeLine('Mom’s estate', '200,000', Y + 1, Y + 2, false))
    expect(lines).toContain(slots.stalenessOneTimeLine('Gift from Dad', '30,000', Y + 2, Y + 2, true))
    expect(lines.filter((l) => typeof l === 'string' && l.includes('“Mom’s estate”'))).toHaveLength(1)
  })

  // Gap 5's U10 and its review (wf_efe2d165-3c0): a home sale's gate line never says to delete it (that would drop a tax
  // still owed and take it off the two-year rule's list), and never quotes "$0" as counting twice.
  describe('a home sale at the re-entry gate', () => {
    type SaleState = 'open' | 'open-zero' | 'closed'
    const gate = (year: number, state: SaleState) => {
      const sale: OneTimeInflow = {
        id: 's1',
        kind: 'homeSale',
        name: 'Selling the house',
        year,
        amountReal: state === 'open' ? 450_000 : 0,
        soldForReal: 900_000,
        paidDollars: 300_000,
        mainHome: true,
        ...(state === 'closed' ? { closed: true as const } : {}),
      }
      const draft = withGifts(RETIRED, [sale])
      const r = scenarioFromDraft(draft)
      if (!r.ready) throw new Error('[test setup] the draft must be save-ready')
      const scenario = { ...r.scenario, savedAt: dayIn(Y + 2) }
      const report = deriveStaleness(scenario, dayIn(Y + 2), exposureForDraft(draft), { costStale: false, leftOverStale: false })
      const all = composeReentry(scenario, report, { costStale: null, leftOverStale: null, typedBelow: null }, []).noteLines
      const lines = all.filter((l): l is string => typeof l === 'string' && l.includes('“Selling the house”'))
      for (const l of lines) {
        expect(l).not.toMatch(/delete/i)
        expect(l).not.toContain('$0')
      }
      return { lines, anyStale: report.anyStale }
    }

    it('open with money kept, dated in the save year: "say it had closed" words, counted', () => {
      expect(gate(Y + 2, 'open')).toEqual({ lines: [slots.stalenessSaleOpenInYearLine('Selling the house', '450,000', Y + 2)], anyStale: true })
    })

    it('open with money kept, dated before the save year: the same advice, naming the save year', () => {
      expect(gate(Y + 1, 'open')).toEqual({ lines: [slots.stalenessSaleOpenBeforeLine('Selling the house', '450,000', Y + 1, Y + 2)], anyStale: true })
    })

    it('counting $0 kept (open or closed) in the save year: no line, and nothing counted', () => {
      expect(gate(Y + 2, 'open-zero')).toEqual({ lines: [], anyStale: false })
      expect(gate(Y + 2, 'closed')).toEqual({ lines: [], anyStale: false })
    })

    it('counting $0 kept (open or closed) before the save year: the tax words, counted, and "closed" only for a sale saved closed', () => {
      // The home-sale half's whole-file review: an open sale keeping $0 was told it "closed in" its year, which nobody said.
      expect(gate(Y + 1, 'open-zero')).toEqual({ lines: [slots.stalenessSaleKeptNoneLine('Selling the house', Y + 1, Y + 2)], anyStale: true })
      expect(gate(Y + 1, 'closed')).toEqual({ lines: [slots.stalenessOneTimeClosedLine('Selling the house', Y + 1, Y + 2)], anyStale: true })
      expect(slots.stalenessSaleKeptNoneLine('Selling the house', Y + 1, Y + 2)).not.toMatch(/closed/)
    })

    it('dated before the year Update moves the plan to: sent where that button leaves it, closed or not, in place of "say it had closed"', () => {
      const lines = (closed: boolean, planYear: number, firstYear?: number) => {
        const s: OneTimeInflow = { id: 's1', kind: 'homeSale', name: 'Selling the house', year: Y, amountReal: closed ? 0 : 450_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true, ...(closed ? { closed: true as const } : {}) }
        const r = scenarioFromDraft(withGifts(RETIRED, [s]))
        if (!r.ready) throw new Error('[test setup] the draft must be save-ready')
        const scenario = { ...r.scenario, startCalendarYear: planYear, savedAt: dayIn(Y) }
        const report = deriveStaleness(scenario, dayIn(Y + 1), exposureForDraft(RETIRED), { costStale: false, leftOverStale: false })
        return composeReentry(scenario, report, { costStale: null, leftOverStale: null, typedBelow: null }, [], firstYear).noteLines.filter((l) => typeof l === 'string' && l.includes('“Selling the house”'))
      }
      expect(lines(false, Y, Y + 1)).toEqual([
        `“Selling the house” is a home sale in ${Y}. A plan that starts in ${Y + 1} can’t count it. After you update, open it under Profile → Income. If it has closed, delete it. B9 then leaves out any tax you still owe on it. If it hasn’t closed, enter a new year.`,
      ])
      expect(lines(true, Y, Y + 1)).toEqual([`“Selling the house” is a home sale that closed in ${Y}. A plan that starts in ${Y + 1} can’t count the tax on it. After you update, open it under Profile → Income. Then delete it.`])
      // The plan's own year: Update moves nothing, so the sale's own question still stands.
      expect(lines(false, Y)).toEqual([slots.stalenessSaleOpenInYearLine('Selling the house', '450,000', Y)])
      expect(lines(true, Y)).toEqual([])
      // Moved already, and the sale left in it.
      expect(lines(false, Y + 1)).toEqual([slots.stalenessSaleBeforePlanLine('Selling the house', Y, Y + 1, false, false)])
    })

    it('a gift’s lines are unchanged beside a sale', () => {
      const draft = withGifts(RETIRED, [gift({ year: Y + 1 }), { id: 's1', kind: 'homeSale', name: 'Selling the house', year: Y + 1, amountReal: 450_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true }])
      const r = scenarioFromDraft(draft)
      if (!r.ready) throw new Error('[test setup] the draft must be save-ready')
      const scenario = { ...r.scenario, savedAt: dayIn(Y + 2) }
      const report = deriveStaleness(scenario, dayIn(Y + 2), exposureForDraft(draft), { costStale: false, leftOverStale: false })
      const lines = composeReentry(scenario, report, { costStale: null, leftOverStale: null, typedBelow: null }, []).noteLines
      expect(lines).toContain(slots.stalenessOneTimeLine('Mom’s estate', '200,000', Y + 1, Y + 2, false))
      expect(lines).toContain(slots.stalenessSaleOpenBeforeLine('Selling the house', '450,000', Y + 1, Y + 2))
    })
  })
})

describe('Blueprint (R13) and the Add menus', () => {
  const ANCHOR = (d: ScenarioDraft) => ({ startCalendarYear: d.startCalendarYear, yearsSincePlanBuilt: 0 })
  const input = (draft: ScenarioDraft, over: Partial<BlueprintInput>): BlueprintInput => ({
    draft,
    tab: 'goals',
    readOnly: false,
    agedBalancesYear: undefined,
    answer: { kind: 'pending' },
    refiguring: false,
    anchor: ANCHOR(draft),
    ...over,
  })

  it('the Goals tile sits at its calendar year with both ages, under its own legend entry, on both routes; the entry is drawn only on a plan with one', () => {
    for (const d of [withGifts(RETIRED, [gift()]), INHERIT]) {
      const item = d.oneTimeInflows![0]!
      const v = blueprintView(input(d, { tab: 'goals' }))
      if (v.body.kind !== 'goals') throw new Error('goals body')
      const group = v.body.groups.find((g) => g.key === `year-${item.year}`)!
      const tile = group.tiles.find((t) => t.id === 'one-time-0')!
      expect(tile).toMatchObject({ category: copy.oneTimeKind, name: item.name, legend: 'one-time', tone: 'orange', target: { kind: 'one-time', index: 0 } })
      expect(group.ages).toBe(
        slots.bpAges([0, 1].map((i) => slots.bpAgeOf(d.people[i]!.name!, d.people[i]!.currentAge! + (item.year - d.startCalendarYear)))),
      )
      expect(v.legend.map((l) => l.id)).toContain('one-time')
    }
    expect(blueprintView(input(RETIRED, { tab: 'goals' })).legend.map((l) => l.id)).not.toContain('one-time')
  })

  it('the Income lane holds a one-person item in its owner’s cell and a both-people item in a “Both of you” row; both Add menus offer the entry', () => {
    const d = withGifts(RETIRED, [gift({ heirIndex: 1, leftTo: 'other-member' }), gift({ id: 'g2', name: 'Lottery', year: Y + 6 })])
    const v = blueprintView(input(d, { tab: 'ise' }))
    if (v.body.kind !== 'ise') throw new Error('ise body')
    const lane = v.body.lanes.find((l) => l.id === 'income')!
    expect(lane.cells![1]!.tiles.map((t) => t.id)).toContain('one-time-0')
    expect(lane.shared).toEqual({ label: copy.blueprintBothOfYou, tiles: [expect.objectContaining({ id: 'one-time-1', value: slots.bpRowValue(copy.profileRowComesIn, slots.oneTimeComesIn('200,000', Y + 6)) })] })
    const noShared = blueprintView(input(RETIRED, { tab: 'ise' }))
    if (noShared.body.kind !== 'ise') throw new Error('ise body')
    expect(noShared.body.lanes.find((l) => l.id === 'income')!.shared, 'no row while there is none').toBeUndefined()
    const answered = blueprintView(input({ ...RETIRED, retiredIncomeLeft: 'saved' }, { tab: 'ise' }))
    if (answered.body.kind !== 'ise') throw new Error('ise body')
    expect(answered.body.lanes.find((l) => l.id === 'income')!.shared?.tiles.map((t) => t.id), 'income you don’t spend, once answered').toEqual(['retired-income'])
    const leaves = (items: NonNullable<typeof v.add>['items']) => items.flatMap((i) => ('items' in i ? i.items.map((l) => l.target) : [i.target]))
    expect(leaves(v.add!.items)).toContainEqual({ kind: 'new-one-time' })
    expect(leaves(incomeView(RETIRED, false).add!.items)).toContainEqual({ kind: 'new-one-time' })
  })

  it('the Income page’s empty line says no other income yet, and with a gift but no ongoing income names only the ongoing kinds', () => {
    const none = { ...RETIRED, incomeStreams: [] }
    expect(incomeView(none, false).lines).toContain(copy.profileIncomeOtherNone)
    expect(incomeView(withGifts(none, [gift()]), false).lines).toContain(copy.profileIncomeOngoingNone)
    expect(incomeView(withGifts(none, [gift()]), true).lines).toContain(copy.profileIncomeOngoingNoneReadOnly)
  })
})
