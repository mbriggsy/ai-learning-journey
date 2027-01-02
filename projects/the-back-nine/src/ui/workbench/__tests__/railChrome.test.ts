import { describe, expect, it } from 'vitest'
import {
  applyState,
  composePaired,
  fallOffers,
  floorUnread,
  kindsOf,
  leftOverNoteFor,
  leverTarget,
  orderPairedColumns,
  pairedColumnsFor,
  PAIRED_COLUMNS,
  railOffers,
  recommendationBundle,
  refusalWords,
  stopWords,
  withLever,
  workingWhatIfName,
  type HouseholdPairedColumnId,
} from '../railChrome'
import { readingCount } from '../../readingCount'
import type { TableMeta, TablePerson } from '../tableRun'
import type { WhatIfReading } from '../whatIfRun'
import { applyBundle, type WhatIfRefusal } from '@intake/whatIf'
import { spendingRuleBuildForRun, workingYearLeftOverShownState } from '@intake/intakeMap'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { workingYearLeftOverWaitingWords } from '@intake/workingYearLeftOver'
import { totalAcrossBuckets } from '@engine/sequencing'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { DEV_SEEDS } from '../../devSeeds'
import { copy, slots } from '../../copy'
import type { LedgerYearRow, SavedRecommendationV3, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/** One of each one-time refusal (the one-time what-if plan's KTD6), every named one "Selling the house"; the main-home
 *  one names "Selling the cabin" as the other sale. */
const ONE_TIME_REFUSALS = [
  { kind: 'one-time-gone', itemId: 'gone' },
  { kind: 'one-time-sale-closed', itemId: 's', name: 'Selling the house' },
  { kind: 'one-time-unsettled', itemId: 's', name: 'Selling the house', itemKind: 'gift', year: 2026, balancesYear: 2026 },
  { kind: 'one-time-unsettled', itemId: 's', name: 'Selling the house', itemKind: 'homeSale', year: 2026, balancesYear: 2026 },
  { kind: 'one-time-main-homes', itemId: 's', name: 'Selling the house', otherName: 'Selling the cabin' },
  { kind: 'one-time-sale-earlier', itemId: 's', name: 'Selling the house', year: 2028, saleYear: 2030 },
  { kind: 'one-time-year-outside', itemId: 's', name: 'Selling the house', itemKind: 'gift', itemYear: 2030, year: 2025, firstYear: 2027, lastYear: 2088 },
  { kind: 'one-time-year-outside', itemId: 's', name: 'Selling the house', itemKind: 'homeSale', itemYear: 2030, year: 2081, firstYear: 2031, lastYear: 2080 },
  { kind: 'one-time-year-in-balances', itemId: 's', name: 'Selling the house', year: 2026, balancesYear: 2026 },
] as const satisfies readonly WhatIfRefusal[]

/**
 * The lever rail's composer (workbench plan U15; R17 to R20, R22, KTD12, KTD15): what the rail offers, the two readings'
 * words (the counts and nothing else, R20), Apply's withheld and left-over states, and the paired rows (each figure one
 * field of its own run's row).
 */

const person = (label: string): TablePerson => ({ label, mid: label, possessive: `${label}’s`, pronoun: `${label}’s`, you: false, currentAge: 60, lastAge: 88 })

const META: TableMeta = {
  sources: { taxable: [], roth: [], hsa: [], pretax: [], pretaxByPerson: [[], []], inherited: [] },
  track: 'full',
  route: 'dated',
  startCalendarYear: 2026,
  people: [person('Sam'), person('Alex')],
  stateTaxReading: 'agi-derived',
  statePriced: true,
  leftOverState: 'spent',
  leftOverAnswer: 'spent',
  inherited: [],
}

/** A row whose every money field holds its own distinct non-zero value, offset by `base` (two runs never share one). */
function row(t: number, base: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow {
  let n = base + t * 100
  const v = () => (n += 7)
  return {
    t,
    start: { taxable: 0, pretax: v(), roth: v(), hsa: v() },
    conversion: v(),
    rmd: v(),
    draw: { taxable: v(), pretax: v(), roth: v() },
    hsaSpend: v(),
    rmdToTaxable: 0,
    contribution: { taxable: v(), pretax: v(), roth: v(), hsa: v() },
    leftOverCredit: 0,
    growthScale: 1.02,
    end: { taxable: 0, pretax: v(), roth: v(), hsa: v() },
    taxPaid: v(),
    premiums: { acaNet: v(), medicare: v(), irmaaSurcharge: v(), medicareExtras: v() },
    premiumsByPerson: [],
    bracketIncome: 0, // a literal, so no later v() moves
    filing: 'mfj',
    alive: [true, true],
    rolledOver: false,
    earlyPretaxDraw: false,
    ranOut: false,
    payByPerson: [v(), v()],
    payTaxableByPerson: [v(), v()],
    otherIncomeByPerson: [
      { gross: v(), taxable: v() },
      { gross: v(), taxable: v() },
    ],
    socialSecurity: v(),
    spending: v(),
    oneTimeIn: v(),
    incomeNotKept: 0,
    ...over,
  }
}

/** The field each paired column must read, typed here by hand from the plan's column list (never from the composer). */
const FIELD: Readonly<Record<HouseholdPairedColumnId, (r: LedgerYearRow) => number | undefined>> = {
  'pay-0': (r) => r.payByPerson[0],
  'pay-1': (r) => r.payByPerson[1],
  'social-security': (r) => r.socialSecurity,
  'other-income': (r) => (r.otherIncomeByPerson[0]?.gross ?? 0) + (r.otherIncomeByPerson[1]?.gross ?? 0),
  'other-inflows': (r) => r.oneTimeIn,
  spending: (r) => r.spending,
  marketplace: (r) => r.premiums.acaNet,
  'put-in-pretax': (r) => r.contribution.pretax,
  'put-in-roth': (r) => r.contribution.roth,
  'put-in-taxable': (r) => r.contribution.taxable,
  'put-in-hsa': (r) => r.contribution.hsa,
  'to-roth': (r) => r.conversion,
  required: (r) => r.rmd,
  'taken-taxable': (r) => r.draw.taxable,
  'taken-pretax': (r) => r.draw.pretax,
  'taken-roth': (r) => r.draw.roth,
  'moved-to-taxable': (r) => r.rmdToTaxable,
  'income-tax': (r) => r.taxPaid,
  'tax-on-pay': (r) => r.workingYear?.taxOnOutsideIncome,
  payroll: (r) => r.workingYear?.payrollTax,
  'end-total': (r) => r.end.taxable + r.end.pretax + r.end.roth + r.end.hsa,
}

const headline = (x: number, state: 'on-track' | 'borderline' | 'off-track' | 'over-funded' | 'indeterminate' = 'on-track'): WhatIfReading => ({
  kind: 'headline',
  headline: { xOfTen: { value: x, marginToEdge: 0.1 }, outcomeState: state, stateMarginToEdge: 0.1 },
})
const offset = (offsetYears: number, quantizedLowerBound: number): WhatIfReading => ({
  kind: 'offset',
  reading: { offsetYears, survivalFraction: quantizedLowerBound + 0.02, quantizedLowerBound, clears: quantizedLowerBound >= 0.8 },
  track: 'full',
})

describe('readingCount: a count and the ceiling are two counts', () => {
  it('the ceiling is never even with a 9: "better than 9 of 10" and "about 9 of 10" are two counts', () => {
    expect(readingCount(headline(9, 'over-funded'))).toEqual({ n: 10, ceiling: true })
    expect(readingCount(offset(3, 0.96))).toEqual({ n: 10, ceiling: true })
    expect(readingCount(headline(0, 'indeterminate'))).toBeNull()
  })
})

describe('floorUnread — which spending what-ifs the floor pass never reads', () => {
  const draft = DEV_SEEDS.budget
  const travel = draft.budget!.find((l) => l.tier === 'discretionary')!
  const food = draft.budget!.find((l) => l.tier === 'essentials')!
  const replace = (line: typeof travel, over: Partial<typeof travel>): WhatIfLeverV6 => ({ kind: 'spending', op: 'replace', line: { ...line, id: line.id!, ...over } })

  it('extra lines only (changed, taken out, added) on the floor track: unread', () => {
    expect(floorUnread('floor', draft, [replace(travel, { annualAmountReal: 1_000 })])).toBe(true)
    expect(floorUnread('floor', draft, [{ kind: 'spending', op: 'remove', lineId: travel.id! }])).toBe(true)
    expect(floorUnread('floor', draft, [{ kind: 'spending', op: 'add', line: { id: 'new', category: 'travel', label: 'Boat', annualAmountReal: 9_000, tier: 'discretionary', startYear: 0 } }])).toBe(true)
  })

  it('an essential line, an extra line turned essential, another lever, or the full track: read', () => {
    expect(floorUnread('floor', draft, [replace(food, { annualAmountReal: 1_000 })])).toBe(false)
    expect(floorUnread('floor', draft, [replace(travel, { tier: 'essentials' })])).toBe(false)
    expect(floorUnread('floor', draft, [replace(travel, { annualAmountReal: 1 }), { kind: 'aca-subsidy', enhanced: true }])).toBe(false)
    expect(floorUnread('full', draft, [replace(travel, { annualAmountReal: 1 })])).toBe(false)
    expect(floorUnread('floor', draft, [])).toBe(false)
  })
})

/** The dip household with $80,000 of a made-up single stock in a brokerage account, and $20,000 of it in an IRA. */
const holdsStock: ScenarioDraft = {
  ...DEV_SEEDS.dip,
  enteredAccounts: [
    ...DEV_SEEDS.dip.enteredAccounts,
    { id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 180_000, basis: 110_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 100_000, basis: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 80_000, basis: 50_000 }] },
    { id: 'acct-i', ownerIndex: 1, kind: 'traditional-ira', valueToday: 20_000, ticker: 'ZZZQX' },
  ],
  tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
}

describe('a single stock’s fall: what the tray offers (U21)', () => {
  it('one offer per stock, its dollars in every account together; none for a household that holds no single stock', () => {
    expect(fallOffers(holdsStock)).toEqual([{ ticker: 'ZZZQX', dollars: 100_000, open: ['half', 'zero'] }])
    expect(railOffers(holdsStock, undefined).falls).toHaveLength(1)
    expect(fallOffers(DEV_SEEDS.dip)).toEqual([])
    // A fund the household said is all stocks is not one company.
    expect(fallOffers({ ...holdsStock, tickerClassifications: { ZZZQX: { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } } })).toEqual([])
  })

  it('what the arm refuses is never offered, and the offer says why', () => {
    const blank = { ...holdsStock, enteredAccounts: holdsStock.enteredAccounts.map((a) => (a.id === 'acct-b' ? { ...a, holdings: [a.holdings![0]!, { kind: 'fund', ticker: 'ZZZQX', valueToday: 80_000 } as const] } : a)) }
    expect(fallOffers(blank)).toEqual([{ ticker: 'ZZZQX', dollars: 100_000, open: [], shut: { kind: 'stock-basis-blank', ticker: 'ZZZQX' } }])
    const only = { ...holdsStock, enteredAccounts: [holdsStock.enteredAccounts.at(-1)!] }
    expect(fallOffers(only)).toEqual([{ ticker: 'ZZZQX', dollars: 20_000, open: ['half'], shut: { kind: 'stock-fall-empties', ticker: 'ZZZQX' } }])
  })
})

describe('applyState — who works longer, a new income and a new account (schema version 24)', () => {
  const draft = DEV_SEEDS.dip
  const later: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 1, years: 2, coversBoth: true } } }
  const income: WhatIfLeverV6 = { kind: 'new-income', stream: { id: 'income-new', ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0 } }

  it('a later stop alone applies, and says the date is found again; an income applies with no such words', () => {
    expect(applyState(draft, [later], BALANCES_YEAR, true)).toMatchObject({ kind: 'open', laterStopNote: copy.trayStopsApplyNote })
    const held = { personIndex: 1, years: 2, coversBoth: true } as const
    const start: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: { ...held, spendingStarts: 'first-stop' } } }
    const answered = applyState({ ...draft, laterStop: held }, [start], BALANCES_YEAR, true)
    const both = applyState({ ...draft, laterStop: { ...held, years: 3 } }, [start], BALANCES_YEAR, true)
    expect(both).toMatchObject({ kind: 'open', laterStopNote: `${copy.trayStopsApplyNote} ${copy.trayStopsApplySpendingToo}` })
    // A what-if kept before the answer says nothing of it: the plan's own stands.
    const kept = applyBundle({ ...draft, laterStop: { ...held, spendingStarts: 'first-stop' } }, [{ kind: 'later-stop', choice: { kind: 'later', laterStop: { ...held, years: 4 } } }], BALANCES_YEAR)
    expect(kept.ok && kept.draft.laterStop).toEqual({ ...held, years: 4, spendingStarts: 'first-stop' })
    expect(answered, 'only when Retirement expenses start moved').toMatchObject({ kind: 'open', laterStopNote: copy.trayStopsApplySpending })
    expect(applyState(draft, [{ kind: 'later-stop', choice: { kind: 'together' } }], BALANCES_YEAR, true)).toMatchObject({ laterStopNote: copy.trayStopsApplyTogether })
    const plain = applyState(draft, [income], BALANCES_YEAR, true)
    expect(plain.kind).toBe('open')
    expect(plain).not.toHaveProperty('laterStopNote')
  })

  it('beside a moved first stop Apply waits, and never says the rest applies exactly as compared', () => {
    const stop: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: draft.startCalendarYear + 3 }
    expect(applyState(draft, [stop, later], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.trayStopsApplyWithheld })
    expect(copy.trayStopsApplyWithheld).not.toContain('exactly as compared')
  })

  describe('where the stops are entered (the typed ages’ T17): Apply writes them', () => {
    const typed = DEV_SEEDS.stopscouple
    const stop: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: typed.startCalendarYear + 7 }
    const withLater = (more: object): WhatIfLeverV6 => ({ kind: 'later-stop', choice: { kind: 'later', laterStop: { ...typed.laterStop!, ...more } } })
    const note = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]) => {
      const state = applyState(d, bundle, BALANCES_YEAR, true)
      return state.kind === 'open' ? state.laterStopNote : state.kind
    }

    it('a stop year alone, beside a later stop, and “the same year” are all open, and the note speaks of no date', () => {
      expect(note(typed, [stop])).toBe(copy.trayStopsApplyEntered)
      expect(note(DEV_SEEDS.stopsone, [{ kind: 'stop-year', calendarYear: DEV_SEEDS.stopsone.startCalendarYear + 3 }])).toBe(copy.trayStopApplyEntered)
      expect(note(typed, [stop, withLater({ years: 2 })])).toBe(copy.trayStopsApplyEntered)
      expect(note(typed, [{ kind: 'later-stop', choice: { kind: 'together' } }])).toBe(copy.trayStopsApplyEntered)
      expect(note(typed, [withLater({ years: 4, payReal: 30_000, spendingStarts: 'second-stop' })])).toBe(`${copy.trayStopsApplyEntered} ${copy.trayStopsApplyJobToo} ${copy.trayStopsApplySpendingToo}`)
      expect(note(typed, [withLater({ payReal: 30_000 })]), 'no stop moved').toBe(copy.trayStopsApplyJob)
      expect(note(typed, [withLater({ spendingStarts: 'second-stop' })])).toBe(copy.trayStopsApplySpendingEntered)
      expect(note(typed, [withLater({})]), 'what the plan already does').toBeUndefined()
    })

    it('a mix or a stock’s fall still holds Apply, and its words name no stop year', () => {
      expect(applyState(typed, [stop, { kind: 'mix', stockPct: 60, bondPct: 40, cashPct: 0 }], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldMix })
      expect(applyState(typed, [stop, { kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: slots.workbenchRailApplyWithheldFall(false, false, 1) })
    })
  })
})

describe('applyState — Apply is withheld for a stop year and the mix, with words (KTD15, the plan’s U15)', () => {
  const draft = DEV_SEEDS.dip
  const stop: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: draft.startCalendarYear + 3 }
  const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 60, bondPct: 40, cashPct: 0 }
  const aca: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }

  it('a stop-only bundle, a mixed bundle holding a stop year, and any bundle holding a mix: each withheld with its reason', () => {
    expect(applyState(draft, [stop], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldStop })
    expect(applyState(draft, [aca, stop], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldStop })
    expect(applyState(draft, [mix], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldMix })
    expect(applyState(draft, [aca, mix], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldMix })
    expect(applyState(draft, [stop, mix], BALANCES_YEAR, true)).toEqual({ kind: 'withheld', words: copy.workbenchRailApplyWithheldBoth })
    // Each reason says that putting those back lets the rest apply.
    for (const k of ['workbenchRailApplyWithheldStop', 'workbenchRailApplyWithheldMix', 'workbenchRailApplyWithheldBoth'] as const) {
      expect(copy[k]).toContain('To apply any other changes, put ')
    }
  })

  it('a single stock’s fall is never applied, alone or beside a stop year or a mix: applied, it would write the fallen balance over what the household holds (U21)', () => {
    const fall: WhatIfLeverV6 = { kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }
    for (const [bundle, stopToo, mixToo] of [[[fall], false, false], [[fall, aca], false, false], [[stop, fall], true, false], [[fall, mix], false, true], [[stop, mix, fall], true, true]] as const) {
      const out = applyState(holdsStock, bundle, BALANCES_YEAR, true)
      expect(out).toEqual({ kind: 'withheld', words: slots.workbenchRailApplyWithheldFall(stopToo, mixToo, 1) })
    }
    expect(slots.workbenchRailApplyWithheldFall(true, true, 1)).toContain('its own year to stop working, its own mix and a stock’s fall')
    // Two stocks falling: putting one back would leave Apply still held, so the words say both.
    const two = applyState(holdsStock, [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }, { kind: 'stock-fall', ticker: 'ZZZQY', to: 'zero' }], BALANCES_YEAR, true)
    expect(two.kind === 'withheld' && two.words).toContain('2 stocks falling')
    expect(two.kind === 'withheld' && two.words).toContain('put them back and press Refresh')
    expect(slots.workbenchRailApplyWithheldFall(false, false, 1)).toContain('To apply any other changes, put the stock back and press Refresh.')
  })

  it('the rest of the bundle, once those are out: open on a current reading, waiting otherwise; empty says so', () => {
    expect(applyState(draft, [aca], BALANCES_YEAR, true).kind).toBe('open')
    expect(applyState(draft, [aca], BALANCES_YEAR, false).kind).toBe('waiting')
    expect(applyState(draft, [], BALANCES_YEAR, true).kind).toBe('empty')
  })
})

describe('applyState — Apply is withheld for a spending style it would write that builds no rule (gap 9’s KTD14)', () => {
  const plan = DEV_SEEDS.retired
  const guardrails: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: guardrailsAtDefaults() } }
  const floorCeiling: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: floorCeilingAtDefaults() } }
  const none: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }
  const aca: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
  const withheld = { kind: 'withheld', words: copy.workbenchRailApplyWithheldStyle }

  it('[test setup] the plan has no budget, no hold figure and no style, and the copy the bundle makes builds no rule for want of the figure', () => {
    expect(plan.budget).toBeUndefined()
    expect(plan.holdFigureReal).toBeUndefined()
    expect(plan.spendingStyle).toBeUndefined()
    const applied = applyBundle(plan, [guardrails], BALANCES_YEAR)
    expect(applied.ok).toBe(true)
    if (applied.ok) expect(spendingRuleBuildForRun(applied.draft)).toEqual({ kind: 'unbuilt', style: 'guardrails', reason: 'hold-figure-unanswered' })
  })

  it('a kept what-if’s rule on that plan: withheld with its own words, either rule, worked out or not, alone or beside another lever', () => {
    for (const rule of [guardrails, floorCeiling]) {
      expect(applyState(plan, [rule], BALANCES_YEAR, true)).toEqual(withheld)
      expect(applyState(plan, [rule], BALANCES_YEAR, false)).toEqual(withheld)
      expect(applyState(plan, [aca, rule], BALANCES_YEAR, true)).toEqual(withheld)
    }
    // The words name the missing answer as the tray's notes line does, where it is asked, and the way back.
    expect(copy.workbenchRailApplyWithheldStyle).toContain('how much of your spending can’t be cut')
    expect(copy.workbenchRailApplyWithheldStyle).toContain('Retirement expenses, under Profile → Expenses')
    expect(copy.workbenchRailApplyWithheldStyle).toContain('to apply any other changes, put your plan’s spending style back')
    // The what-if runs with no rule, so the stop year's and the mix's "You can try" it here would be false.
    expect(copy.workbenchRailApplyWithheldStyle).not.toMatch(/can try/i)
  })

  it('open where the rule builds: the hold figure answered (a typed $0 is an answer), or a budget', () => {
    expect(applyState({ ...plan, holdFigureReal: 30_000 }, [guardrails], BALANCES_YEAR, true).kind).toBe('open')
    expect(applyState({ ...plan, holdFigureReal: 0 }, [floorCeiling], BALANCES_YEAR, true).kind).toBe('open')
    expect(DEV_SEEDS.budget.budget).toBeDefined()
    expect(applyState(DEV_SEEDS.budget, [guardrails], BALANCES_YEAR, true).kind).toBe('open')
  })

  it('a plan that already holds such a style is made no worse: another lever applies, and so does the lever that takes the style out', () => {
    const stuck: ScenarioDraft = { ...plan, spendingStyle: guardrailsAtDefaults() }
    expect(spendingRuleBuildForRun(stuck)).toEqual({ kind: 'unbuilt', style: 'guardrails', reason: 'hold-figure-unanswered' })
    expect(applyState(stuck, [aca], BALANCES_YEAR, true).kind).toBe('open')
    expect(applyState(stuck, [none], BALANCES_YEAR, true).kind).toBe('open')
    expect(applyState(plan, [none], BALANCES_YEAR, true).kind).toBe('open')
  })

  it('a what-if cannot take the budget from a plan that holds a style: a total over the budget and a bundle that removes every line are each refused by name', () => {
    const styled = DEV_SEEDS.budgetguardrails
    expect(styled.spendingStyle?.style).toBe('guardrails')
    expect(styled.holdFigureReal).toBeUndefined()
    expect(applyBundle(styled, [{ kind: 'spending', op: 'total', annualSpendingReal: 60_000 }], BALANCES_YEAR)).toEqual({ ok: false, refusal: { kind: 'spending-total-on-budget' } })
    const removeAll = styled.budget!.map((l): WhatIfLeverV6 => ({ kind: 'spending', op: 'remove', lineId: l.id! }))
    expect(applyBundle(styled, removeAll, BALANCES_YEAR)).toEqual({ ok: false, refusal: { kind: 'budget-dropped' } })
  })
})

describe('the left-over note — a spending what-if on a plan with a confirmed working-year cost (the adversary’s L3)', () => {
  const draft = DEV_SEEDS.datesaved
  const line = draft.budget?.[0]
  const spend: WhatIfLeverV6 =
    line !== undefined && line.id !== undefined
      ? { kind: 'spending', op: 'replace', line: { ...line, id: line.id, annualAmountReal: line.annualAmountReal - 6_000 } }
      : { kind: 'spending', op: 'total', annualSpendingReal: (draft.annualSpendingReal ?? 0) - 6_000 }

  it('[test setup] the seed carries the left over, and the spending lever applies', () => {
    expect(['saved', 'saved-moved']).toContain(workingYearLeftOverShownState(draft))
    expect(applyBundle(draft, [spend], BALANCES_YEAR).ok).toBe(true)
  })

  it('Apply’s words say the working-year cost must be confirmed again; after the write the plan waits on W, never a silent re-confirm', () => {
    expect(leftOverNoteFor(draft, [spend], BALANCES_YEAR)).toBe('stops')
    expect(applyState(draft, [spend], BALANCES_YEAR, true)).toEqual({ kind: 'open', leftOverNote: copy.workbenchRailApplyLeftOver })
    const applied = applyBundle(draft, [spend], BALANCES_YEAR)
    if (!applied.ok) throw new Error('[test setup] the spending lever applies')
    expect(workingYearLeftOverShownState(applied.draft)).toBe('waiting-on-w')
    expect(applied.draft.workingYearCost).toEqual(draft.workingYearCost)
  })

  // Build 2's whole-file review, round 3 (the harm round's words seat, reproduced on `datesaved` at $105,000). The note
  // said "Until you confirm it, your answer counts none of the left over" under every spending what-if. Where the new
  // spending leaves the first working year short, updating the figure brings none of it back (the drawer and Settings
  // have said so since U11 walk 6's R3), and where spending ROSE the figure's own row offers no confirm at all: the act
  // there is "update" (his 2026-11-09 ruling). The note now reads the applied plan's own waiting words. Typed by hand.
  it('Apply’s note follows what the applied plan’s figure can still do: confirm, update, or an update that brings nothing back', () => {
    const total = (annualSpendingReal: number): WhatIfLeverV6 => ({ kind: 'spending', op: 'total', annualSpendingReal })
    const noteAt = (annualSpendingReal: number) => {
      const s = applyState(draft, [total(annualSpendingReal)], BALANCES_YEAR, true)
      if (s.kind !== 'open') throw new Error('[test setup] Apply is open')
      return s.leftOverNote
    }
    const wordsAt = (annualSpendingReal: number) => {
      const applied = applyBundle(draft, [total(annualSpendingReal)], BALANCES_YEAR)
      if (!applied.ok) throw new Error('[test setup] the lever applies')
      expect(workingYearLeftOverShownState(applied.draft), '[test setup] the applied plan waits on W').toBe('waiting-on-w')
      return workingYearLeftOverWaitingWords(applied.draft)
    }
    const LEAD = 'Applying this changes your spending. “Expenses while you work” stays as it is, so '
    // Spending falls: the figure's row offers Keep, so "confirm" is its act.
    expect(wordsAt(78_000)).toBe('confirmOrChange')
    expect(noteAt(78_000)).toBe(
      `${LEAD}it needs confirming again. Until you confirm it, B9 counts none of the money left over from pay as saved. So your answer can differ from this comparison.`,
    )
    // Spending rises and the first working year still has money left over: the act is "update".
    expect(['update', 'updateLaterShort']).toContain(wordsAt(90_000))
    expect(noteAt(90_000)).toBe(
      `${LEAD}it needs an update. Until you update it, B9 counts none of the money left over from pay as saved. So your answer can differ from this comparison.`,
    )
    // $16,985 was left over at $84,000; at $105,000 the first working year is $4,015 short, so no update brings it back.
    expect(wordsAt(105_000)).toBe('updateShort')
    expect(noteAt(105_000)).toBe(
      `${LEAD}it needs an update. B9 then counts none of the money left over from pay as saved. Updating your figure to what your spending figures come to, or more, won’t change that. At that cost your first working year comes up short. So your answer can differ from this comparison.`,
    )
    // Exactly $16,985 more: the first working year has $0 left over.
    expect(wordsAt(100_985)).toBe('updateNone')
    expect(noteAt(100_985)).toBe(
      `${LEAD}it needs an update. B9 then counts none of the money left over from pay as saved. Updating your figure to what your spending figures come to, or more, won’t change that. At that cost your first working year has nothing left over. So your answer can differ from this comparison.`,
    )
    for (const at of [105_000, 100_985]) expect(noteAt(at), String(at)).not.toMatch(/\bUntil\b/)
  })

  it('deposits and the regime move no working-year quote: no note', () => {
    expect(leftOverNoteFor(draft, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR)).toBeNull()
    expect(leftOverNoteFor(DEV_SEEDS.dip, [spend], BALANCES_YEAR)).toBe(workingYearLeftOverShownState(DEV_SEEDS.dip) === 'saved' ? 'stops' : null)
  })
})

describe('railOffers — only the choices KTD15 calls open', () => {
  it('a working household: the stop year offers every year of the date window, the plan’s among them, and both stop', () => {
    const d = DEV_SEEDS.dip
    const offers = railOffers(d, { year: d.startCalendarYear + 5 })
    expect(offers.stop?.years).toEqual(Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, k) => d.startCalendarYear + k))
    expect(offers.stop?.planYear).toBe(d.startCalendarYear + 5)
    expect(offers.stop?.working).toEqual(d.people.flatMap((p, i) => (p.workStatus === 'working' ? [i] : [])))
  })

  it('an all-retired household gets no stop-year lever, and no deposits lever', () => {
    const offers = railOffers(DEV_SEEDS.retired, undefined)
    expect(offers.stop).toBeUndefined()
    expect(offers.deposits).toEqual([])
  })

  it('deposits only on a working owner’s accounts; claim ages only where the claim is not yet in effect', () => {
    const d: ScenarioDraft = {
      ...DEV_SEEDS.dip,
      people: [
        { ...DEV_SEEDS.dip.people[0], workStatus: 'working', currentAge: 60, socialSecurityClaimAge: 67, pia: 30_000 },
        { ...DEV_SEEDS.dip.people[1], workStatus: 'retired', currentAge: 68, socialSecurityClaimAge: 66, pia: 20_000 },
      ],
    }
    const offers = railOffers(d, undefined)
    expect(offers.deposits.every((o) => d.people[o.ownerIndex]!.workStatus === 'working')).toBe(true)
    expect(offers.claims.map((c) => c.personIndex)).toEqual([0])
  })

  it('a spouse with no benefit of their own is offered a claim age, for the spousal benefit; a couple with none is not', () => {
    const [a, b] = DEV_SEEDS.retired.people
    const claimsWith = (one: number, two: number) => railOffers({ ...DEV_SEEDS.retired, people: [{ ...a, pia: one }, { ...b!, pia: two }] }, undefined).claims.map((c) => c.personIndex)
    expect(claimsWith(30_000, 0)).toEqual([0, 1])
    expect(claimsWith(0, 0)).toEqual([])
  })

  it('the Roth plan needs pre-tax money; the subsidy regime needs a priced marketplace', () => {
    const noPretax: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: DEV_SEEDS.retired.enteredAccounts.filter((a) => a.kind === 'roth-ira' || a.kind === 'brokerage') }
    expect(railOffers(noPretax, undefined).roth).toBeUndefined()
    expect(railOffers(DEV_SEEDS.retired, undefined).roth).toBeDefined()
    expect(railOffers(DEV_SEEDS.health, undefined).aca).toBeDefined()
    expect(railOffers(DEV_SEEDS.retired, undefined).aca).toBeUndefined()
  })

  it('a budget offers its lines by id; no budget offers the one figure', () => {
    expect(railOffers(DEV_SEEDS.budget, undefined).spending).toMatchObject({ kind: 'lines' })
    expect(railOffers(DEV_SEEDS.retired, undefined).spending).toEqual({ kind: 'total', plan: DEV_SEEDS.retired.annualSpendingReal })
  })
})

describe('the bundle the rail holds', () => {
  it('one lever per target: a second commit replaces, null drops, and the order never matters to a run', () => {
    const a: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    const b: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 68 }
    const b2: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 70 }
    let bundle = withLever([], 'aca-subsidy', a)
    bundle = withLever(bundle, 'claim-age:0', b)
    bundle = withLever(bundle, 'claim-age:0', b2)
    expect(bundle).toEqual([a, b2])
    expect(withLever(bundle, 'aca-subsidy', null)).toEqual([b2])
    expect(kindsOf([b2, a])).toEqual(['claim-age', 'aca-subsidy'])
  })

  it('the recommendation’s bundle is the record’s own order and Roth plan; a record saved before version 6 has none', () => {
    const rec = (action: SavedRecommendationV3['action']) => ({ action }) as unknown as SavedRecommendationV3
    const plan = { annualAmountReal: 30_000, startYearOffset: 1, years: 4 }
    expect(recommendationBundle(rec({ candidateId: 'x', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'], rothConversion: { kind: 'plan', plan } }))).toEqual([
      { kind: 'withdrawal-order', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'] },
      { kind: 'roth', conversion: { kind: 'plan', plan } },
    ])
    expect(recommendationBundle(rec({ candidateId: 'x', policy: 'bracket-fill', rothConversion: { kind: 'none' } }))).toEqual([
      { kind: 'withdrawal-order', policy: 'bracket-fill' },
      { kind: 'roth', conversion: { kind: 'none' } },
    ])
    expect(recommendationBundle(rec({ candidateId: 'x', policy: 'bracket-fill' }))).toBeNull()
  })

  it('AE5 (gap 6): applying a recommendation whose winner is a grid amount replaces the household’s line plan with that amount plan', () => {
    const household = DEV_SEEDS.healthline
    expect(household.rothConversion, 'the household fills to a line').toEqual({ line: 'marketplace-limit', startYearOffset: 0, years: 8 })
    const amount = { annualAmountReal: 20_000, startYearOffset: 0, years: 5 }
    const record = { action: { candidateId: 'x', policy: household.drawdownPolicy, rothConversion: { kind: 'plan', plan: amount } } } as unknown as SavedRecommendationV3
    const bundle = recommendationBundle(record)
    expect(bundle).not.toBeNull()
    const applied = applyBundle(household, bundle!, BALANCES_YEAR)
    if (!applied.ok) throw new Error(`refused: ${applied.refusal.kind}`)
    expect(applied.draft.rothConversion, 'the amount plan, whole: no line beside it').toEqual(amount)
    expect({ ...applied.draft, rothConversion: household.rothConversion }, 'nothing else moved').toEqual(household)
  })

  it('the stop-year words: both earners stop together; one earner by name', () => {
    expect(stopWords(DEV_SEEDS.dip, [0, 1], 2033)).toBe(slots.workbenchRailStopBoth(2033))
    expect(stopWords({ ...DEV_SEEDS.dip, laterStop: { personIndex: 1, years: 4, coversBoth: true } }, [0, 1], 2033)).toBe(slots.workbenchRailStopFirst(2033))
    expect(stopWords({ ...DEV_SEEDS.dip, people: [{ ...DEV_SEEDS.dip.people[0], name: 'Sam' }, DEV_SEEDS.dip.people[1]] }, [0], 2033)).toBe(slots.workbenchRailStopOne('Sam', false, 2033))
  })

  it('every refusal has its own words', () => {
    const kinds = [
      { kind: 'duplicate-target', lever: 'roth', target: 'household' },
      { kind: 'stop-year-all-retired' },
      { kind: 'stop-year-outside-window', calendarYear: 2050, offsetYears: 24 },
      { kind: 'line-gone', lineId: 'x' },
      { kind: 'line-repeat-changed', lineId: 'x' },
      { kind: 'line-start-changed', lineId: 'x' },
      { kind: 'line-already-there', lineId: 'x' },
      { kind: 'spending-no-budget' },
      { kind: 'spending-total-on-budget' },
      { kind: 'budget-dropped' },
      { kind: 'account-gone', accountId: 'x' },
      { kind: 'deposits-owner-not-working', accountId: 'x' },
      { kind: 'deposits-field-not-on-kind', accountId: 'x', field: 'hsaEmployerAnnual' },
      { kind: 'deposits-over-limit', accountId: 'x', rule: 'contribution-over-ceiling' },
      { kind: 'person-gone', personIndex: 1 },
      { kind: 'claim-age-already-claimed', personIndex: 0 },
      { kind: 'claim-age-in-the-past', personIndex: 0, claimAge: 60 },
      { kind: 'no-seed' },
      { kind: 'futures-differ', field: 'paths' },
      { kind: 'stock-gone', ticker: 'ZZZQX' },
      { kind: 'stock-basis-blank', ticker: 'ZZZQX' },
      { kind: 'stock-fall-empties', ticker: 'ZZZQX' },
      { kind: 'later-stop-one-works' },
      { kind: 'income-already-there', incomeId: 'x' },
      { kind: 'account-already-there', accountId: 'x' },
      { kind: 'new-account-owner-not-working', accountId: 'x' },
      { kind: 'new-account-second-hsa', accountId: 'x' },
      { kind: 'loan-gone', loanId: 'x' },
      { kind: 'loan-already-there', loanId: 'x' },
      { kind: 'new-loan-unpayable', loanId: 'x' },
      { kind: 'new-loan-before-plan', loanId: 'x' },
      { kind: 'purchase-already-there', purchaseId: 'x' },
      { kind: 'new-purchase-before-plan', purchaseId: 'x', name: 'Boat', year: 2026, repeats: false },
      { kind: 'new-purchase-after-plan', purchaseId: 'x', name: 'Boat', year: 2075, repeats: true },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'payment-lower', planPayment: 2_000 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'year-later', endYear: 2036 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'year-after-payment', payment: 2_300, endYear: 2036 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'unpayable' } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'year-passed', payoffYear: 2026, firstYear: 2027 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'plan-ended', endYear: 2026 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'balance-before-plan', firstYear: 2027 } },
      { kind: 'loan-change', loanId: 'x', name: 'Mortgage', problem: { kind: 'start-before-plan', firstYear: 2027 } },
      ...ONE_TIME_REFUSALS,
    ] as const
    const words = kinds.map((r) => refusalWords(r, 2026))
    expect(new Set(words).size).toBe(kinds.length)
    for (const w of words) expect(w.length).toBeGreaterThan(10)
  })

  it('the one-time refusals (KTD6): each worded one names its item in quotes after its noun and says B9 can’t run the what-if; gone names none; none says when the balances were entered or saved', () => {
    const wordsOf = (r: WhatIfRefusal) => refusalWords(r, 2026)
    // A refused deposit with no year of its own is the plan's first year's, whatever year it is opened in.
    expect(refusalWords({ kind: 'deposits-over-limit', accountId: 'x', rule: 'contribution-over-ceiling' }, 2031)).toMatch(/^In 2031, these deposits/)
    const noun = (r: WhatIfRefusal): string =>
      r.kind === 'one-time-unsettled' || r.kind === 'one-time-year-outside'
        ? r.itemKind === 'gift'
          ? 'The inheritance or gift'
          : 'The home sale'
        : r.kind === 'one-time-year-in-balances'
          ? 'The inheritance or gift'
          : 'The home sale'
    for (const r of ONE_TIME_REFUSALS) {
      const w = wordsOf(r)
      expect(w, r.kind).toMatch(/B9 can’t run/)
      expect(w, r.kind).not.toMatch(/\b(entered|saved)\b/)
      if (r.kind === 'one-time-gone') {
        expect(w).not.toMatch(/“/)
        continue
      }
      expect(w, r.kind).toContain(`${noun(r)} “Selling the house”`)
    }
    const homes = ONE_TIME_REFUSALS.find((r) => r.kind === 'one-time-main-homes')!
    expect(wordsOf(homes)).toContain('“Selling the cabin”')
    // A gift is asked whether its money came; a sale whether it closed.
    const unsettled = ONE_TIME_REFUSALS.filter((r) => r.kind === 'one-time-unsettled')
    expect(wordsOf(unsettled.find((r) => r.itemKind === 'gift')!)).toMatch(/If it has come in, delete it under Profile → Income/)
    expect(wordsOf(unsettled.find((r) => r.itemKind === 'homeSale')!)).toMatch(/Under Profile → Income, say whether it has closed/)
    // The Income page asks whether a gift came only for the balances' own year.
    expect(wordsOf({ kind: 'one-time-year-in-balances', itemId: 'g', name: 'G', year: 2026, balancesYear: 2026 })).toContain('B9 then asks whether it has come in')
    expect(wordsOf({ kind: 'one-time-year-in-balances', itemId: 'g', name: 'G', year: 2025, balancesYear: 2026 })).not.toContain('B9 then asks whether it has come in')
    // The range words: from a first year on while an age is unknown, and none open past the last year.
    const outside = { kind: 'one-time-year-outside', itemId: 'g', name: 'G', itemKind: 'gift', itemYear: 2030, year: 2025, firstYear: 2027 } as const
    expect(wordsOf({ ...outside, lastYear: 2088 })).toContain('Enter a year from 2027 to 2088.')
    expect(wordsOf({ ...outside, lastYear: undefined })).toContain('Enter a year from 2027 on.')
    expect(wordsOf({ ...outside, firstYear: 2081, lastYear: 2080 })).toContain('Your plan has no year it can move to.')
  })
})

describe('the paired form — each figure one field of its own run’s row (R5), rows paired by year', () => {
  const draft = DEV_SEEDS.dip
  const planRows = [row(0, 1000), row(1, 1000)]
  const whatIfRows = [row(0, 50_000), row(1, 50_000)]

  it('each lever kind pairs its own columns, plus income tax and the year’s end total; a bundle pairs the union', () => {
    const acct = draft.enteredAccounts.find((a) => a.id !== undefined && a.kind === '401k')!
    expect(pairedColumnsFor([{ kind: 'stop-year', calendarYear: 2030 }], draft)).toEqual(['pay-0', 'pay-1', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'spending', op: 'total', annualSpendingReal: 1 }], draft)).toEqual(['spending', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'new-purchase', purchase: { id: 'p', name: 'Boat', year: 2030, amount: 1 } }], draft)).toEqual(['spending', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'deposits', accountId: acct.id!, annualContribution: 1 }], draft)).toEqual(['put-in-pretax', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 }], draft)).toEqual(['income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'roth', conversion: { kind: 'none' } }], draft)).toEqual(['to-roth', 'required', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'withdrawal-order', policy: 'bracket-fill' }], draft)).toEqual(['taken-taxable', 'taken-pretax', 'taken-roth', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'claim-age', personIndex: 0, claimAge: 68 }], draft)).toEqual(['social-security', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'aca-subsidy', enhanced: true }], draft)).toEqual(['marketplace', 'income-tax', 'end-total'])
    expect(
      pairedColumnsFor([{ kind: 'aca-subsidy', enhanced: true }, { kind: 'claim-age', personIndex: 0, claimAge: 68 }], draft),
    ).toEqual(['social-security', 'marketplace', 'income-tax', 'end-total'])
  })

  it('each cell is its own run’s field: the plan’s from the plan’s row, the what-if’s from the what-if’s (a swap reds it)', () => {
    const columns = [...PAIRED_COLUMNS]
    const table = composePaired({ columns, plan: { rows: planRows, meta: META }, whatIf: { rows: whatIfRows, meta: META } })
    table.rows.forEach((r, k) => {
      r.cells.forEach((cell, i) => {
        const id = table.columns[i]!.id
        expect(cell.plan?.value, `${id} plan, t=${k}`).toBe(FIELD[id as HouseholdPairedColumnId](planRows[k]!))
        expect(cell.whatIf?.value, `${id} what-if, t=${k}`).toBe(FIELD[id as HouseholdPairedColumnId](whatIfRows[k]!))
      })
    })
  })

  it('the year-end total counts each inherited IRA (the Act 5 plan’s U12: the engine’s row total, never the four buckets alone)', () => {
    const inherited = (end: number) => [{ start: 0, booked: 0, required: 0, taken: 0, aboveRequired: 0, movedToTaxable: 0, leftTheRun: 0, end, last: false }]
    const plan = [row(0, 0, { inherited: inherited(5_000) })]
    const whatIf = [row(0, 900, { inherited: inherited(9_000) })]
    const cell = composePaired({ columns: ['end-total'], plan: { rows: plan, meta: META }, whatIf: { rows: whatIf, meta: META } }).rows[0]!.cells[0]!
    expect(cell.plan?.value).toBe(FIELD['end-total'](plan[0]!)! + 5_000)
    expect(cell.whatIf?.value).toBe(FIELD['end-total'](whatIf[0]!)! + 9_000)
  })

  it('the year’s end total is the engine’s own sum of the row’s year-end balances', () => {
    const table = composePaired({ columns: ['end-total'], plan: { rows: planRows, meta: META }, whatIf: { rows: whatIfRows, meta: META } })
    expect(table.rows[0]!.cells[0]!.plan?.value).toBe(totalAcrossBuckets(planRows[0]!.end))
  })

  it('a column neither run fills is left out; income tax and the end total always stay', () => {
    const zero = (rows: LedgerYearRow[]) => rows.map((r) => ({ ...r, draw: { ...r.draw, taxable: 0 }, taxPaid: 0 }))
    const table = composePaired({
      columns: ['taken-taxable', 'taken-pretax', 'income-tax', 'end-total'],
      plan: { rows: zero(planRows), meta: META },
      whatIf: { rows: zero(whatIfRows), meta: META },
    })
    expect(table.columns.map((c) => c.id)).toEqual(['taken-pretax', 'income-tax', 'end-total'])
  })

  it('a run that runs out early: its later years print no figure, and the year it runs out is said by run', () => {
    const short = [row(0, 50_000, { ranOut: true })]
    const table = composePaired({ columns: ['spending'], plan: { rows: planRows, meta: META }, whatIf: { rows: short, meta: META } })
    expect(table.rows[0]!.notes).toEqual([slots.workbenchPairRanOut(copy.workbenchRailWhatIfLabel, 2026)])
    expect(table.rows[1]!.cells[0]!.whatIf).toBeNull()
    expect(table.rows[1]!.cells[0]!.plan).not.toBeNull()
  })

  it('the paired table carries no yield stopgap: the yearly yield build’s U4 charges the yield in every year (R17)', () => {
    const withTaxable = whatIfRows.map((r) => ({ ...r, end: { ...r.end, taxable: 40_000 } }))
    const table = composePaired({ columns: ['spending'], plan: { rows: planRows, meta: META }, whatIf: { rows: withTaxable, meta: META } })
    expect(Object.keys(table).sort()).toEqual(['columns', 'rows'])
  })
})

describe('the paired form — an inherited IRA’s own columns (U17)', () => {
  const inheritedOf = (required: number, taken: number) => ({ start: 0, booked: 0, required, taken, aboveRequired: taken - required, movedToTaxable: 0, leftTheRun: 0, end: 0, last: false })
  const named = (accountId: string, name: string) => ({ name, label: name, accountId })
  const A = named('acct-a', 'Alex’s IRA inherited in 2023')
  const B = named('acct-b', 'Alex’s IRA inherited in 2021')

  it('a pace lever brings that account’s required and taken columns, after the household’s own withdrawals, and no other account’s', () => {
    const pace: WhatIfLeverV6 = { kind: 'inherited-pace', accountId: 'acct-a', pace: { kind: 'even' } }
    expect(pairedColumnsFor([pace, { kind: 'withdrawal-order', policy: 'taxable-first' }], DEV_SEEDS.inherited)).toEqual([
      'taken-taxable',
      'taken-pretax',
      'taken-roth',
      'inherited-required:acct-a',
      'inherited-taken:acct-a',
      'income-tax',
      'end-total',
    ])
    // Each id once, in the given order among the inherited pairs, wherever the household's columns came in.
    expect(orderPairedColumns(['end-total', 'inherited-taken:acct-b', 'income-tax', 'spending', 'inherited-taken:acct-b'])).toEqual(['spending', 'inherited-taken:acct-b', 'income-tax', 'end-total'])
  })

  it('each cell is its own run’s entry for that account, found by the account’s id, never by position (the two runs list it apart)', () => {
    const planMeta: TableMeta = { ...META, inherited: [A, B] }
    const whatIfMeta: TableMeta = { ...META, inherited: [B, A] }
    const planRows = [row(0, 1_000, { inherited: [inheritedOf(3_000, 3_000), inheritedOf(0, 15_000)] })]
    const whatIfRows = [row(0, 2_000, { inherited: [inheritedOf(0, 15_000), inheritedOf(3_000, 21_000)] })]
    const table = composePaired({
      columns: ['inherited-required:acct-a', 'inherited-taken:acct-a', 'income-tax', 'end-total'],
      plan: { rows: planRows, meta: planMeta },
      whatIf: { rows: whatIfRows, meta: whatIfMeta },
    })
    expect(table.columns.map((c) => c.header).slice(0, 2)).toEqual([slots.workbenchPairRequiredOf(A.label), slots.workbenchPairTakenFrom(A.label)])
    const [required, taken] = table.rows[0]!.cells
    expect([required!.plan?.value, required!.whatIf?.value]).toEqual([3_000, 3_000])
    expect([taken!.plan?.value, taken!.whatIf?.value]).toEqual([3_000, 21_000])
  })

  it('a column whose account the plan’s run does not name is left out (no header to give it)', () => {
    const table = composePaired({ columns: ['inherited-taken:gone', 'income-tax', 'end-total'], plan: { rows: [row(0, 1)], meta: META }, whatIf: { rows: [row(0, 2)], meta: META } })
    expect(table.columns.map((c) => c.id)).toEqual(['income-tax', 'end-total'])
  })

  it('every lever kind has a target, and two accounts’ or two people’s levers never share one', () => {
    expect(leverTarget({ kind: 'inherited-pace', accountId: 'acct-a', pace: { kind: 'even' } })).toBe('inherited-pace:acct-a')
    expect(leverTarget({ kind: 'inherited-pace', accountId: 'acct-b', pace: { kind: 'even' } })).toBe('inherited-pace:acct-b')
    expect(leverTarget({ kind: 'stop-year', calendarYear: 2030 })).toBe('stop-year')
    expect(leverTarget({ kind: 'mix', stockPct: 60, bondPct: 40, cashPct: 0 })).toBe('mix')
    expect(leverTarget({ kind: 'roth', conversion: { kind: 'none' } })).toBe('roth')
    expect(leverTarget({ kind: 'withdrawal-order', policy: 'proportional' })).toBe('withdrawal-order')
    expect(leverTarget({ kind: 'aca-subsidy', enhanced: true })).toBe('aca-subsidy')
    // One target per one-time item, whatever the op, so a leave-out replaces a move on the same item.
    expect(leverTarget({ kind: 'one-time-inflow', itemId: 'gift-a', op: 'leave-out' })).toBe('one-time-inflow:gift-a')
    expect(leverTarget({ kind: 'one-time-inflow', itemId: 'gift-a', op: 'move', year: 2030 })).toBe('one-time-inflow:gift-a')
    expect(leverTarget({ kind: 'one-time-inflow', itemId: 'gift-b', op: 'leave-out' })).toBe('one-time-inflow:gift-b')
    // One per stock, whatever the fall, so a fall to zero replaces one by half (U21).
    expect(leverTarget({ kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' })).toBe('stock-fall:ZZZQX')
    expect(leverTarget({ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' })).toBe('stock-fall:ZZZQX')
    expect(leverTarget({ kind: 'stock-fall', ticker: 'ZZZQY', to: 'half' })).toBe('stock-fall:ZZZQY')
    // One per plan, whatever it chooses, so the none replaces a rule (the reacting-spending plan's U5).
    expect(leverTarget({ kind: 'spending-style', choice: { kind: 'none' } })).toBe('spending-style')
    expect(leverTarget({ kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } })).toBe('spending-style')
  })

  it('a style lever pairs no column of its own (the year table stays on the plan as entered, KTD10): income tax and the year’s end total', () => {
    expect(pairedColumnsFor([{ kind: 'spending-style', choice: { kind: 'none' } }], DEV_SEEDS.dip)).toEqual(['income-tax', 'end-total'])
  })

  it('a one-time lever pairs the Other inflows column (U4), after Social Security, with income tax and the year’s end total', () => {
    expect(pairedColumnsFor([{ kind: 'one-time-inflow', itemId: 'gift-a', op: 'leave-out' }], DEV_SEEDS.dip)).toEqual(['other-inflows', 'income-tax', 'end-total'])
    expect(pairedColumnsFor([{ kind: 'one-time-inflow', itemId: 'gift-a', op: 'move', year: 2030 }, { kind: 'claim-age', personIndex: 0, claimAge: 68 }], DEV_SEEDS.dip)).toEqual([
      'social-security',
      'other-inflows',
      'income-tax',
      'end-total',
    ])
  })
})

describe('the rail’s words never lean (R20)', () => {
  const LEAN = [/\bhelps? you\b/i, /\bcosts? you\b/i, /\bbetter\b/i, /\bworse\b/i, /\bsafer\b/i]
  const leans = (text: string) => LEAN.some((re) => re.test(text))

  it('the ban bites on samples it must catch, and lets the levers’ own words pass', () => {
    for (const s of ['This helps you retire sooner.', 'Stopping later costs you nothing.', 'A better plan.', 'This reads worse.', 'A safer order.']) {
      expect(leans(s), s).toBe(true)
    }
    for (const s of ['Stop a year later.', slots.workbenchRailStopBoth(2033), copy.trayBack]) expect(leans(s), s).toBe(false)
  })

  it('no rail, tray or paired-form string with no measured reading in it leans', () => {
    const statics = (Object.entries(copy) as [string, string][]).filter(([k]) => k.startsWith('workbenchRail') || k.startsWith('workbenchPair') || k.startsWith('tray'))
    expect(statics.length).toBeGreaterThan(60)
    const rendered = [
      slots.workbenchRailStopBoth(2033),
      slots.workbenchRailStopFirst(2033),
      slots.workbenchRailStopOne('Sam', false, 2033),
      slots.workbenchRailPlanValue('$1 a year'),
      slots.workbenchRailBackName('Spending'),
      slots.workbenchRailMixSum('90'),
      slots.workbenchRailRefusedStopWindow(2026, 2036),
      slots.workbenchPairRanOut('This what-if', 2049),
      slots.workbenchRailRecAction('Pre-tax first', 'none'),
      slots.trayDollars('12,000'),
      slots.trayAge(67),
      slots.trayMixPlan('60'),
    ]
    for (const [k, v] of statics) expect(leans(v), `${k}: "${v}"`).toBe(false)
    for (const v of rendered) expect(leans(v), v).toBe(false)
  })
})

// The rules line group's (b) (b9-32): the working what-if says which law it runs where it changes the subsidy rules
// alone, away from the plan's; anything else keeps "New what-if".
describe('workingWhatIfName', () => {
  const rules = (enhanced: boolean): readonly WhatIfLeverV6[] => [{ kind: 'aca-subsidy', enhanced }]
  const spend = [{ kind: 'spending', op: 'total', annualSpendingReal: 80_000 }] as unknown as readonly WhatIfLeverV6[]
  it('the rules alone, away from the plan’s, name the law the side runs, in both orientations', () => {
    expect(workingWhatIfName(rules(false), true)).toBe(copy.probabilityPickCurrentLaw)
    expect(workingWhatIfName(rules(true), false)).toBe(copy.probabilityPickBiggerDiscount)
    expect(copy.probabilityPickCurrentLaw).toBe(copy.leverHealthRegimeReverted) // the tray's own word for it
  })
  it('an empty bundle, the plan’s own rules, or the rules paired with another lever stay "New what-if"', () => {
    for (const planBigger of [true, false]) {
      expect(workingWhatIfName([], planBigger)).toBe(copy.probabilityPickNew)
      expect(workingWhatIfName(rules(planBigger), planBigger)).toBe(copy.probabilityPickNew)
      expect(workingWhatIfName([...spend, ...rules(!planBigger)], planBigger)).toBe(copy.probabilityPickNew)
      expect(workingWhatIfName(spend, planBigger)).toBe(copy.probabilityPickNew)
    }
  })
})

// The rules line group's (d) (b9-32): beside an open Apply, the rules it puts the plan on, named.
describe('applyState — the rules note beside an open Apply', () => {
  const rules = (enhanced: boolean): WhatIfLeverV6 => ({ kind: 'aca-subsidy', enhanced })
  const spend: WhatIfLeverV6 = { kind: 'spending', op: 'total', annualSpendingReal: 60_000 }
  const plain = DEV_SEEDS.health
  const bigger: ScenarioDraft = { ...plain, enhancedSubsidies: true }
  it('names the rules Apply writes, in both orientations, alone or beside another lever', () => {
    expect(applyState(bigger, [rules(false)], BALANCES_YEAR, true)).toMatchObject({ kind: 'open', rulesNote: copy.trayApplyRulesCurrent })
    expect(applyState(plain, [rules(true)], BALANCES_YEAR, true)).toMatchObject({ kind: 'open', rulesNote: copy.trayApplyRulesBigger })
    expect(applyState(bigger, [spend, rules(false)], BALANCES_YEAR, true)).toMatchObject({ kind: 'open', rulesNote: copy.trayApplyRulesCurrent })
  })
  it('a lever that keeps the plan’s own rules, or no rules lever, writes no rules and says none', () => {
    expect(applyState(bigger, [rules(true)], BALANCES_YEAR, true)).not.toHaveProperty('rulesNote')
    expect(applyState(plain, [rules(false)], BALANCES_YEAR, true)).not.toHaveProperty('rulesNote')
    expect(applyState(plain, [spend], BALANCES_YEAR, true)).not.toHaveProperty('rulesNote')
  })
})
