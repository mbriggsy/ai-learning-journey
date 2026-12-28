/**
 * One-time money in, its intake half (gap 5's plan, `docs/plans/features/one-time-money-in-build-spec.md`, U3;
 * `src/intake/oneTimeInflow.ts` and its arms in `src/intake/intakeMap.ts`): the form's one decision tree and its words,
 * R17's question for an item dated in the save year, the "still needed" re-judge of a stored year, the params the engine
 * runs on both routes, and the overlay a gift opens.
 *
 * The year range is pinned against the ENGINE's own refusal, never re-derived here (insight 081): the last year intake
 * accepts is the last the engine accepts, and one past it is the first the engine refuses.
 */
import { describe, expect, it } from 'vitest'

import { buildCandidateParams } from '@engine/dateSearch'
import { homeSaleExclusion } from '@engine/constants/tax'
import { homeSaleTaxableGain } from '@engine/homeSale'
import { cumulativePriceIndex } from '@engine/priceIndex'
import { validateParams } from '@engine/simulate'
import type { OneTimeHomeSale, OneTimeInflow, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '@ui/copy'
import { DEV_SEEDS } from '@ui/devSeeds'
import { fieldErrorText } from '../fieldErrors'
import { buildDateInput, buildSpineParams, missingRequiredFacts, oneTimeYearRange } from '../intakeMap'
import {
  buildHomeSale,
  buildOneTimeInflow,
  homeSaleFormFrom,
  homeSaleReadBack,
  oneTimeInflowFormFrom,
  type HomeSaleForm,
  type OneTimeInflowContext,
  type OneTimeInflowForm,
} from '../oneTimeInflow'
import { nominalDeflator } from '../priceFrame'

const retired: ScenarioDraft = DEV_SEEDS.retired
const RANGE = oneTimeYearRange(retired)
const LAST = RANGE.last!
/** A never-saved plan's save year is its first year (R17). */
const CTX: OneTimeInflowContext = { range: RANGE, couple: true, saveYear: retired.startCalendarYear }

const BOTH: OneTimeInflow = { id: 'gift-a', kind: 'gift', name: 'Aunt Jo’s estate', year: retired.startCalendarYear + 5, amountReal: 200_000 }
const SAMS: OneTimeInflow = { ...BOTH, id: 'gift-b', heirIndex: 1, leftTo: 'someone-else' }

const filled: OneTimeInflowForm = {
  name: 'Aunt Jo’s estate',
  year: retired.startCalendarYear + 5,
  amountReal: 200_000,
  whose: 'both',
  leftTo: undefined,
  arrivedBySave: undefined,
}
const refusal = (form: OneTimeInflowForm, ctx: OneTimeInflowContext = CTX) => {
  const r = buildOneTimeInflow(form, ctx, 'gift-new')
  if (r.ok || r.refusals.length !== 1) throw new Error(`expected one refusal, got ${r.ok ? 'a built item' : r.refusals.map((p) => p.field).join(', ')}`)
  return { field: r.refusals[0]!.field, words: fieldErrorText(r.refusals[0]!.message) }
}
const withItems = (d: ScenarioDraft, items: readonly OneTimeInflow[]): ScenarioDraft => ({ ...d, oneTimeInflows: items })

describe('the year range is the engine’s own (KTD1, KTD11)', () => {
  it('runs from the plan’s first year to its last horizon year, the same horizon `buildParams` passes the engine', () => {
    const params = buildSpineParams(retired)!
    expect(RANGE).toEqual({ first: retired.startCalendarYear, last: retired.startCalendarYear + params.maxHorizonYears - 1 })
    // The retired seed's youngest is 65 (born 1961): 119 − 65 + 1 = 55 years, so 2026 through 2080.
    expect(LAST).toBe(retired.startCalendarYear + 54)
  })

  it('the engine accepts an item in the last year and refuses one a year later, by name', () => {
    const params = buildSpineParams(withItems(retired, [{ ...BOTH, year: LAST }]))!
    expect(validateParams(params)).toBeNull()
    const past: SimulationParams = {
      ...params,
      overlay: { ...params.overlay!, oneTimeInflows: [{ ...params.overlay!.oneTimeInflows![0]!, year: LAST + 1 }] },
    }
    expect(validateParams(past)).toMatch(/oneTimeInflows\[0\] year must be a calendar year from 2026 to 2080/)
  })

  it('names no last year while an age is unknown (the horizon would read a placeholder age)', () => {
    const unknownAge = { ...retired, people: [retired.people[0], { ...retired.people[1], birthYear: undefined, currentAge: undefined }] } as ScenarioDraft
    expect(oneTimeYearRange(unknownAge)).toEqual({ first: retired.startCalendarYear, last: undefined })
  })
})

describe('the form’s one decision tree (R2, R3, KTD12)', () => {
  it('a both-people’s gift round-trips through the form unchanged, and an edit keeps its id', () => {
    const r = buildOneTimeInflow(oneTimeInflowFormFrom(BOTH, true), CTX, BOTH.id)
    expect(r).toEqual({ ok: true, item: BOTH })
    const renamed = buildOneTimeInflow({ ...oneTimeInflowFormFrom(BOTH, true), name: '  The house fund ' }, CTX, BOTH.id)
    expect(renamed).toEqual({ ok: true, item: { ...BOTH, name: 'The house fund' } })
  })

  it('a one-person’s gift round-trips with its heir and who it goes to', () => {
    expect(oneTimeInflowFormFrom(SAMS, true)).toMatchObject({ whose: 1, leftTo: 'someone-else' })
    expect(buildOneTimeInflow(oneTimeInflowFormFrom(SAMS, true), CTX, SAMS.id)).toEqual({ ok: true, item: SAMS })
  })

  it('a both-people’s answer writes no heir fields, even with a who-gets-it answer left over from an earlier choice', () => {
    const r = buildOneTimeInflow({ ...filled, leftTo: 'other-member' }, CTX, 'gift-new')
    expect(r.ok && r.item).toEqual({ id: 'gift-new', kind: 'gift', name: 'Aunt Jo’s estate', year: filled.year, amountReal: 200_000 })
  })

  it('on a one-person plan it asks neither whose it is nor who gets it, and writes no heir fields', () => {
    const r = buildOneTimeInflow({ ...filled, whose: undefined }, { ...CTX, couple: false }, 'gift-new')
    expect(r.ok && 'heirIndex' in r.item).toBe(false)
    expect(r.ok).toBe(true)
  })

  it.each<[string, Partial<OneTimeInflowForm>, string, string]>([
    ['a blank name', { name: '   ' }, 'name', 'Enter a name for it.'],
    ['no year', { year: undefined }, 'year', 'Enter the year it comes in.'],
    ['a year one before the plan’s first', { year: 2025 }, 'year', 'Your plan runs from 2026 to 2080. Enter a year in that range.'],
    ['a year one past the plan’s last', { year: 2081 }, 'year', 'Your plan runs from 2026 to 2080. Enter a year in that range.'],
    ['no amount', { amountReal: undefined }, 'amountReal', 'Enter the amount.'],
    ['a $0 amount', { amountReal: 0 }, 'amountReal', 'The amount can’t be $0. Enter more, or delete this card.'],
    ['a couple’s whose-is-it unanswered', { whose: undefined }, 'whose', 'Choose who it is coming to.'],
    [
      'a one-person item’s still-comes unanswered',
      { whose: 0, leftTo: undefined },
      'leftTo',
      'Choose what happens to it if the one it’s for dies first.',
    ],
  ])('%s is refused in words, under its own field', (_, change, field, words) => {
    expect(refusal({ ...filled, ...change })).toEqual({ field, words })
  })

  it('the last year and the first year are accepted; with an unknown age only the first year is named', () => {
    expect(buildOneTimeInflow({ ...filled, year: LAST }, CTX, 'g').ok).toBe(true)
    expect(buildOneTimeInflow({ ...filled, year: 2026, arrivedBySave: false }, CTX, 'g').ok).toBe(true)
    const noLast = { ...CTX, range: { first: 2026, last: undefined } }
    expect(buildOneTimeInflow({ ...filled, year: 2090 }, noLast, 'g').ok).toBe(true)
    expect(refusal({ ...filled, year: 2025 }, noLast)).toEqual({ field: 'year', words: 'Your plan starts in 2026. Enter that year or later.' })
  })
})

describe('R17: an item dated in the year the balances were last saved asks whether the money had come in', () => {
  const saved2028: OneTimeInflowContext = { ...CTX, saveYear: 2028 }

  it('unanswered, it is still needed; answered "had already come in", the gift is refused in words', () => {
    expect(refusal({ ...filled, year: 2028 }, saved2028)).toEqual({
      field: 'arrivedBySave',
      words: 'Choose whether you already had this money when you entered your balances.',
    })
    expect(refusal({ ...filled, year: 2028, arrivedBySave: true }, saved2028)).toEqual({
      field: 'arrivedBySave',
      words: 'You already have this money, so it belongs in your account balances. If you enter it here too, B9 counts it twice.',
    })
    expect(buildOneTimeInflow({ ...filled, year: 2028, arrivedBySave: false }, saved2028, 'g').ok).toBe(true)
    // Balances entered now (review round 1): the drawer asks in the present tense, and the unanswered refusal follows it.
    expect(refusal({ ...filled, year: 2028 }, { ...saved2028, balancesNow: true })).toEqual({ field: 'arrivedBySave', words: 'Choose whether this money has already come in.' })
  })

  it('an item dated after the save year is never asked; the answer is never saved and never seeded', () => {
    expect(buildOneTimeInflow({ ...filled, year: 2029 }, saved2028, 'g').ok).toBe(true)
    const r = buildOneTimeInflow({ ...filled, year: 2028, arrivedBySave: false }, saved2028, 'g')
    expect(r.ok && 'arrivedBySave' in r.item).toBe(false)
    expect(oneTimeInflowFormFrom({ ...BOTH, year: 2028 }, true).arrivedBySave).toBeUndefined()
  })

  it('on a plan never saved, the save year is its first year', () => {
    expect(refusal({ ...filled, year: retired.startCalendarYear }).field).toBe('arrivedBySave')
  })
})

describe('a stored item re-judged against the live draft (KTD11)', () => {
  it('the seed carries no problem, and a year inside the range none', () => {
    expect(missingRequiredFacts(DEV_SEEDS.dateinherit)).toEqual([])
    expect(missingRequiredFacts(withItems(retired, [{ ...BOTH, year: LAST }]))).toEqual([])
  })

  it('a year that fell past the plan’s last (an older birth year moves it) is an absent fact, re-asked on Income', () => {
    // The youngest born a year earlier: the horizon shrinks by one, so an item in the old last year falls outside.
    const older = { ...retired, people: [retired.people[0], { ...retired.people[1], birthYear: 1960, currentAge: 66 }] } as ScenarioDraft
    expect(oneTimeYearRange(older).last).toBe(LAST - 1)
    const facts = missingRequiredFacts(withItems(older, [{ ...BOTH, year: LAST }]))
    // The fact names its item by its place in the list, for the door a page gives its name (`missingFactDoors.ts`).
    expect(facts).toEqual([{ labelKey: 'oneTimeYearLabel', kind: 'absent', oneTimeIndex: 0 }])
    expect(buildSpineParams(withItems(older, [{ ...BOTH, year: LAST }]))).toBeNull()
  })

  it('a year before the plan’s first is an absent fact too', () => {
    expect(missingRequiredFacts(withItems(retired, [{ ...BOTH, year: 2025 }]))).toEqual([{ labelKey: 'oneTimeYearLabel', kind: 'absent', oneTimeIndex: 0 }])
  })

  it('while an age is unknown, only that age is named (no year is judged against a guessed horizon)', () => {
    const unknownAge = { ...retired, people: [retired.people[0], { ...retired.people[1], birthYear: undefined, currentAge: undefined }] } as ScenarioDraft
    const keys = missingRequiredFacts(withItems(unknownAge, [{ ...BOTH, year: 2099 }])).map((m) => m.labelKey)
    expect(keys).toContain('birthYearLabel')
    expect(keys).not.toContain('oneTimeYearLabel')
  })
})

describe('the params the engine runs (KTD2, KTD12)', () => {
  it('the date seed carries its gift on every tested stop, in the same calendar year (AE5’s intake side)', () => {
    const input = buildDateInput(DEV_SEEDS.dateinherit)!
    const expected = [{ year: DEV_SEEDS.dateinherit.startCalendarYear + 4, cashReal: 250_000 }]
    expect(input.params.overlay!.oneTimeInflows).toEqual(expected)
    for (const stop of [0, 3, 5, 10]) {
      const p = buildCandidateParams(input, stop, 100)
      expect(p.overlay!.oneTimeInflows, `stop ${stop}`).toEqual(expected)
      expect(validateParams(p), `stop ${stop}`).toBeNull()
    }
  })

  it('a couple’s one-person item passes its heir and who it goes to; a both-people’s item passes neither', () => {
    const params = buildSpineParams(withItems(retired, [BOTH, SAMS]))!
    expect(params.overlay!.oneTimeInflows).toEqual([
      { year: BOTH.year, cashReal: 200_000 },
      { year: SAMS.year, cashReal: 200_000, heirIndex: 1, leftTo: 'someone-else' },
    ])
    expect(validateParams(params)).toBeNull()
  })

  it('a home sale never runs as a tax-free gift: its params carry the figures its gain is taxed from, and no heir (U10, insight 147)', () => {
    const sale: OneTimeHomeSale = {
      id: 'sale-a',
      kind: 'homeSale',
      name: 'Selling the house',
      year: retired.startCalendarYear + 5,
      amountReal: 300_000,
      soldForReal: 900_000,
      paidDollars: 300_000,
      mainHome: true,
    }
    expect(missingRequiredFacts(withItems(retired, [BOTH, sale])), '[setup] nothing else blocks the run').toEqual([])
    const params = buildSpineParams(withItems(retired, [BOTH, sale]))!
    expect(params.overlay!.oneTimeInflows).toEqual([
      { year: BOTH.year, cashReal: 200_000 },
      {
        year: sale.year,
        cashReal: 300_000,
        homeSale: { soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: cumulativePriceIndex(sale.year, 0) },
      },
    ])
    expect(validateParams(params)).toBeNull()
  })

  it('a plan with no item builds params with no new key, on both routes', () => {
    expect('oneTimeInflows' in buildSpineParams(retired)!.overlay!).toBe(false)
    expect('oneTimeInflows' in buildDateInput(DEV_SEEDS.dip)!.params.overlay!).toBe(false)
  })

  it('a household with no accounts, no premium and no income but one gift gets an overlay carrying it (the early return, KTD2)', () => {
    const bare: ScenarioDraft = {
      ...retired,
      enteredAccounts: [],
      incomeStreams: [],
      health: { ...retired.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined },
    }
    expect(missingRequiredFacts(bare)).toEqual([])
    expect(buildSpineParams(bare)!.overlay).toBeUndefined() // the early return, as before
    const params = buildSpineParams(withItems(bare, [BOTH]))!
    expect(params.overlay!.taxEnabled).toBe(true)
    expect(params.overlay!.oneTimeInflows).toEqual([{ year: BOTH.year, cashReal: 200_000 }])
    expect(validateParams(params)).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// A home sale (gap 5's U10; R4, R8, R17; KTD4, KTD6)
// ---------------------------------------------------------------------------

const SALE: OneTimeHomeSale = {
  id: 'sale-a',
  kind: 'homeSale',
  name: 'Selling the house',
  year: retired.startCalendarYear + 5,
  amountReal: 300_000,
  soldForReal: 900_000,
  paidDollars: 300_000,
  mainHome: true,
}
const saleForm: HomeSaleForm = {
  name: 'Selling the house',
  year: retired.startCalendarYear + 5,
  arrivedBySave: undefined,
  soldForReal: 900_000,
  nextHomeReal: undefined,
  costBeforeReal: undefined,
  costAfterReal: undefined,
  paidDollars: 300_000,
  amountReal: 300_000,
  mainHome: true,
  rentedOrDepreciated: false,
}
const saleRefusal = (form: HomeSaleForm, ctx: OneTimeInflowContext = CTX) => {
  const r = buildHomeSale(form, ctx, 'sale-new')
  if (r.ok || r.refusals.length !== 1) throw new Error(`expected one refusal, got ${r.ok ? 'a built sale' : r.refusals.map((p) => p.field).join(', ')}`)
  return { field: r.refusals[0]!.field, words: fieldErrorText(r.refusals[0]!.message) }
}

describe('a home sale’s form and its one decision tree (R4)', () => {
  it('a sale round-trips through the form unchanged, and an edit keeps its id', () => {
    expect(buildHomeSale(homeSaleFormFrom(SALE), CTX, SALE.id)).toEqual({ ok: true, item: SALE })
    const edited = buildHomeSale({ ...homeSaleFormFrom(SALE), soldForReal: 950_000 }, CTX, SALE.id)
    expect(edited).toEqual({ ok: true, item: { ...SALE, soldForReal: 950_000 } })
    // $0 kept and $0 paid are answers, not blanks.
    expect(buildHomeSale({ ...saleForm, amountReal: 0, paidDollars: 0 }, CTX, 's').ok).toBe(true)
    // A home that was not the main home is saved as answered.
    const notMain = buildHomeSale({ ...saleForm, mainHome: false }, CTX, 's')
    expect(notMain.ok && notMain.item.mainHome).toBe(false)
  })

  it.each<[string, Partial<HomeSaleForm>, string, string]>([
    ['a blank name', { name: ' ' }, 'name', 'Enter a name for it.'],
    ['no year', { year: undefined }, 'year', 'Enter the year it closes.'],
    ['a year one past the plan’s last', { year: 2081 }, 'year', 'Your plan runs from 2026 to 2080. Enter a year in that range.'],
    ['no sold-for figure', { soldForReal: undefined }, 'soldForReal', 'Enter what the home would sell for.'],
    ['a $0 sold-for figure', { soldForReal: 0 }, 'soldForReal', 'The home can’t sell for $0. Enter more, or delete this sale.'],
    [
      'no paid figure',
      { paidDollars: undefined },
      'paidDollars',
      'Enter what you paid for the home.',
    ],
    ['no kept figure', { amountReal: undefined }, 'amountReal', 'Enter how much of the money you’d keep to invest. If none, enter 0.'],
    ['kept above sold-for', { amountReal: 900_001 }, 'amountReal', 'You can’t keep more than the $900,000 the home would sell for. Enter that much or less.'],
    [
      'the main-home question unanswered (never a yes)',
      { mainHome: undefined },
      'mainHome',
      'Choose Yes or No. The question is about your main home in the 5 years before the sale.',
    ],
    ['the rented-or-depreciated question unanswered', { rentedOrDepreciated: undefined }, 'rentedOrDepreciated', 'Choose whether you ever rented out any part of the home or used it for work.'],
    [
      'a yes to rented out or depreciated',
      { rentedOrDepreciated: true },
      'rentedOrDepreciated',
      'B9 can’t add this sale yet. It can’t work out the tax if you ever rented the home out, or used it for work. A home office counts as work. The same goes for a home that was a rental or second home after 2008, then your main home.',
    ],
  ])('%s is refused in words, under its own field', (_, change, field, words) => {
    expect(saleRefusal({ ...saleForm, ...change })).toEqual({ field, words })
  })

  it('with an age unknown, a year before the first is named from the first year alone, in the sale’s words', () => {
    const noLast = { ...CTX, range: { first: 2026, last: undefined } }
    expect(saleRefusal({ ...saleForm, year: 2025, arrivedBySave: false }, noLast)).toEqual({ field: 'year', words: 'Your plan starts in 2026. Enter that year or later.' })
  })

  // His sit-down's note 37: a blank form named one box a press.
  it('an empty form names every question it draws, at once, in the drawer’s order', () => {
    const empty = homeSaleFormFrom(undefined)
    const r = buildHomeSale(empty, CTX, 's')
    expect(!r.ok && r.refusals.map((p) => p.field)).toEqual(['name', 'year', 'soldForReal', 'amountReal', 'paidDollars', 'mainHome', 'rentedOrDepreciated'])
    // Dated in the save year, the closed question is drawn, so it is named too; closed, the kept question is not drawn.
    const inYear = buildHomeSale({ ...empty, year: 2026 }, CTX, 's')
    expect(!inYear.ok && inYear.refusals.map((p) => p.field)).toEqual(['name', 'arrivedBySave', 'soldForReal', 'amountReal', 'paidDollars', 'mainHome', 'rentedOrDepreciated'])
    const closed = buildHomeSale({ ...empty, year: 2026, arrivedBySave: true }, CTX, 's')
    expect(!closed.ok && closed.refusals.map((p) => p.field)).toEqual(['name', 'soldForReal', 'paidDollars', 'mainHome', 'rentedOrDepreciated'])
    const gift = buildOneTimeInflow(oneTimeInflowFormFrom(undefined, true), CTX, 'g')
    expect(!gift.ok && gift.refusals.map((p) => p.field)).toEqual(['name', 'year', 'amountReal', 'whose'])
  })

  it('kept equal to what it sells for is allowed', () => {
    expect(buildHomeSale({ ...saleForm, amountReal: 900_000 }, CTX, 's').ok).toBe(true)
  })
})

describe('R17 for a home sale: dated in or before the save year, an arrived sale is saved closed', () => {
  const saved2028: OneTimeInflowContext = { ...CTX, saveYear: 2028 }
  const inYear: HomeSaleForm = { ...saleForm, year: 2028 }

  it('unanswered, it is still needed, in the tense of the balances on screen', () => {
    expect(saleRefusal(inYear, saved2028)).toEqual({ field: 'arrivedBySave', words: 'Choose whether the sale had closed when you entered your balances.' })
    expect(saleRefusal(inYear, { ...saved2028, balancesNow: true })).toEqual({ field: 'arrivedBySave', words: 'Choose whether this sale has already closed.' })
  })

  it('"had already closed": saved closed, its kept money $0, its gain’s figures kept (its tax still counts), with no kept answer asked', () => {
    const r = buildHomeSale({ ...inYear, arrivedBySave: true, amountReal: undefined }, saved2028, 'sale-a')
    expect(r).toEqual({ ok: true, item: { ...SALE, year: 2028, amountReal: 0, closed: true } })
    // A kept figure left over from before the answer is not saved: the money is in the balances already.
    const leftover = buildHomeSale({ ...inYear, arrivedBySave: true, amountReal: 300_000 }, saved2028, 'sale-a')
    expect(leftover.ok && leftover.item.amountReal).toBe(0)
  })

  it('a closed sale’s $0 sold-for is refused without sending it to Delete: its gain’s tax still counts (R15’s rule)', () => {
    // The home-sale half's whole-file review: an open sale's refusal says to delete it to leave it out; a closed sale's
    // must not, because deleting drops the tax it still owes and frees a later main-home sale's exclusion.
    const closedZero = saleRefusal({ ...inYear, arrivedBySave: true, amountReal: undefined, soldForReal: 0 }, saved2028)
    expect(closedZero).toEqual({ field: 'soldForReal', words: copy.errOneTimeSoldForZeroClosed })
    expect(closedZero.words).not.toMatch(/delete/i)
    expect(saleRefusal({ ...inYear, arrivedBySave: false, soldForReal: 0 }, saved2028).words).toBe(copy.errOneTimeSoldForZero)
  })

  it('reopening a closed sale shows it closed, its kept question blank, and it round-trips unchanged', () => {
    const closed: OneTimeHomeSale = { ...SALE, year: 2028, amountReal: 0, closed: true }
    const form = homeSaleFormFrom(closed)
    expect(form).toMatchObject({ arrivedBySave: true, amountReal: undefined, soldForReal: 900_000, paidDollars: 300_000, mainHome: true })
    expect(buildHomeSale(form, saved2028, closed.id)).toEqual({ ok: true, item: closed })
    // Saved two years on, it stays closed on an edit that keeps its year (R15 flags it; nothing is asked again).
    expect(buildHomeSale(form, { ...CTX, saveYear: 2030 }, closed.id)).toEqual({ ok: true, item: closed })
  })

  it('"not yet closed": saved open with its kept figure; the answer is never saved and an open sale never seeds it', () => {
    const r = buildHomeSale({ ...inYear, arrivedBySave: false }, saved2028, 'sale-a')
    expect(r).toEqual({ ok: true, item: { ...SALE, year: 2028 } })
    expect(r.ok && 'closed' in r.item).toBe(false)
    expect(homeSaleFormFrom({ ...SALE, year: 2028 }).arrivedBySave).toBeUndefined()
  })

  it('a sale dated after the save year is never asked and never closed', () => {
    expect(buildHomeSale({ ...saleForm, year: 2029 }, saved2028, 's').ok, 'not asked').toBe(true)
    const r = buildHomeSale({ ...saleForm, year: 2029, arrivedBySave: true }, saved2028, 's')
    expect(r.ok && 'closed' in r.item).toBe(false)
    expect(r.ok && r.item.amountReal).toBe(300_000)
  })

  // The U10 review (wf_efe2d165-3c0): a sale dated BEFORE the save year is asked too (a gift is not), so the gate's "open
  // it on the Income page and say it had closed" is a door that exists.
  it('a sale dated before the save year is asked; answered closed, it saves `closed` with $0 kept and keeps its gain’s figures', () => {
    const before: HomeSaleForm = { ...saleForm, year: 2027 }
    expect(saleRefusal(before, saved2028)).toEqual({ field: 'arrivedBySave', words: 'Choose whether the sale had closed when you entered your balances.' })
    expect(buildHomeSale({ ...before, arrivedBySave: true }, saved2028, 'sale-a')).toEqual({ ok: true, item: { ...SALE, year: 2027, amountReal: 0, closed: true } })
    expect(buildHomeSale({ ...before, arrivedBySave: false }, saved2028, 'sale-a')).toEqual({ ok: true, item: { ...SALE, year: 2027 } })
    // A gift dated before the save year keeps today's rule: not asked.
    expect(buildOneTimeInflow({ ...filled, year: 2027 }, saved2028, 'g').ok).toBe(true)
  })
})

describe('a home sale re-judged against the live draft (KTD11)', () => {
  it('a sale whose year fell outside the plan’s years is re-asked under its own label; the seed carries no problem', () => {
    expect(missingRequiredFacts(DEV_SEEDS.homesale)).toEqual([])
    expect(missingRequiredFacts(withItems(retired, [{ ...SALE, year: 2025 }]))).toEqual([{ labelKey: 'oneTimeSaleYearLabel', kind: 'absent', oneTimeIndex: 0 }])
  })
})

describe('a home sale’s params: the deflator and the excludable flag (KTD4, KTD6)', () => {
  const saleAt = (id: string, year: number, mainHome = true): OneTimeHomeSale => ({ ...SALE, id, year, mainHome })
  const flags = (items: readonly OneTimeInflow[]) =>
    buildSpineParams(withItems(retired, items))!.overlay!.oneTimeInflows!.map((p) => p.homeSale?.excludable)

  it('the deflator is `nominalDeflator(startCalendarYear, t)` per sale, exactly `cumulativePriceIndex` on this anchor-year build', () => {
    const items = [saleAt('a', 2026), saleAt('b', 2031), saleAt('c', 2040)]
    const got = buildSpineParams(withItems(retired, items))!.overlay!.oneTimeInflows!.map((p) => p.homeSale!.deflator)
    expect(got).toEqual(items.map((s) => nominalDeflator(retired.startCalendarYear, s.year - retired.startCalendarYear, 0)))
    expect(got).toEqual(items.map((s) => cumulativePriceIndex(s.year, 0)))
    expect(got[0]).toBe(1)
    expect(got[2]).toBeGreaterThan(got[1]!)
  })

  it('two main-home sales two calendar years apart: the later is not excludable; three apart: both are; the same year: neither', () => {
    expect(flags([saleAt('a', 2030), saleAt('b', 2032)])).toEqual([true, false])
    expect(flags([saleAt('b', 2032), saleAt('a', 2030)]), 'list order does not matter').toEqual([false, true])
    expect(flags([saleAt('a', 2030), saleAt('b', 2033)])).toEqual([true, true])
    expect(flags([saleAt('a', 2030), saleAt('b', 2030)])).toEqual([false, false])
  })

  it('an earlier main-home sale counts against a later one when it closed or keeps $0: the two-year rule reads the gain, never the money kept', () => {
    // The home-sale half's whole-file review: a sale saved closed (R17) or keeping nothing still had its gain left out,
    // so a main-home sale 2 years after it leaves nothing out (§121(b)(3)). Dropping it from the list would leave $500,000
    // of the later gain out (rosy).
    expect(flags([{ ...saleAt('a', 2030), amountReal: 0, closed: true }, saleAt('b', 2032)])).toEqual([true, false])
    expect(flags([{ ...saleAt('a', 2030), amountReal: 0 }, saleAt('b', 2032)])).toEqual([true, false])
  })

  it('a home that was not the main home is not excludable, and does not take the exclusion from a main home sold beside it', () => {
    expect(flags([saleAt('a', 2030, false)])).toEqual([false])
    expect(flags([saleAt('a', 2030, false), saleAt('b', 2031)])).toEqual([false, true])
  })

  it('a gift carries no `homeSale` key; a closed sale carries its gain’s figures and $0 cash', () => {
    const closed: OneTimeHomeSale = { ...SALE, amountReal: 0, closed: true }
    const [gift, sale] = buildSpineParams(withItems(retired, [BOTH, closed]))!.overlay!.oneTimeInflows!
    expect('homeSale' in gift!).toBe(false)
    expect(sale).toEqual({ year: SALE.year, cashReal: 0, homeSale: { soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: cumulativePriceIndex(SALE.year, 0) } })
  })

  it('the `homesale` seed builds params the engine accepts, its sale excludable, in North Carolina', () => {
    const params = buildSpineParams(DEV_SEEDS.homesale)!
    expect(validateParams(params)).toBeNull()
    expect(params.overlay!.retirementState).toBe('NC')
    const item = DEV_SEEDS.homesale.oneTimeInflows![0]!
    expect(params.overlay!.oneTimeInflows).toEqual([
      { year: item.year, cashReal: 450_000, homeSale: { soldForReal: 1_100_000, paidDollars: 250_000, excludable: true, deflator: cumulativePriceIndex(item.year, 0) } },
    ])
  })
})

describe('a home sale read back through the engine’s own rule (R11, insight 081)', () => {
  const sale = DEV_SEEDS.homesale.oneTimeInflows![0]! as OneTimeHomeSale
  const d = DEV_SEEDS.homesale
  const t = sale.year - d.startCalendarYear
  const deflator = cumulativePriceIndex(sale.year, 0)
  const { single, joint } = homeSaleExclusion.value

  it('the `homesale` seed: the couple’s case and the survivor’s, each by hand from the figures (Pub 523’s worksheet) and each the engine’s', () => {
    const r = homeSaleReadBack(d, sale)
    const whole = 1_100_000 - 250_000 / deflator
    expect(r.year).toBe(sale.year)
    expect(r.deflator).toBe(deflator)
    expect(r.excludable).toBe(true)
    expect(r.gain.wholeGainReal).toBeCloseTo(whole, 6)
    expect(r.gain.excludedReal).toBeCloseTo(joint / deflator, 6)
    expect(r.gain.taxedReal).toBeCloseTo(whole - joint / deflator, 6)
    expect(r.survivorGain!.taxedReal).toBeCloseTo(whole - single / deflator, 6)
    // The seed's gain is above the couple's amount, so both the federal slice and North Carolina's channel price.
    expect(r.gain.taxedReal).toBeGreaterThan(0)
    // Each case IS the engine's helper on the engine's own paths: both living, the first year after a death, and a
    // survivor whose partner's last year living was two years before the sale.
    const input = buildSpineParams(d)!.overlay!.oneTimeInflows![0]!.homeSale!
    expect(r.gain).toEqual(homeSaleTaxableGain(input, t, [t + 5, t + 9]))
    expect(r.gain).toEqual(homeSaleTaxableGain(input, t, [t, t + 9]))
    expect(r.survivorGain).toEqual(homeSaleTaxableGain(input, t, [t - 1, t + 9]))
  })

  it('the survivor’s case only where a path can reach it: no path has anyone not living in year 0, so sale years 0 and 1 show none on a couple’s plan, and year 2 can', () => {
    const at = (offset: number) => homeSaleReadBack(d, { ...sale, year: d.startCalendarYear + offset })
    expect(at(0).survivorGain).toBeUndefined()
    expect(at(1).survivorGain).toBeUndefined()
    expect(at(2).survivorGain).toBeDefined()
    expect(at(2).survivorGain!.taxedReal).toBeGreaterThan(at(2).gain.taxedReal)
  })

  it('the survivor’s case is left out when it reads the same: a sale that leaves nothing out, a gain the smaller amount covers, a one-person plan', () => {
    expect(homeSaleReadBack(d, { ...sale, mainHome: false }).survivorGain).toBeUndefined()
    expect(homeSaleReadBack(d, { ...sale, soldForReal: 400_000 }).survivorGain).toBeUndefined()
    const one = { ...d, people: [d.people[0]!] } as unknown as ScenarioDraft // the read-back reads a one-person plan by its people
    const r = homeSaleReadBack(one, sale)
    expect(r.survivorGain).toBeUndefined()
    expect(r.gain.excludedReal).toBeCloseTo(single / deflator, 6)
  })
})
