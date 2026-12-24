/**
 * The budget worksheet's pure rules (`budgetForm.ts`), ported by Act 6 · RC14 from the deleted walk builder's battery
 * (`budgetBuilder.test.tsx`, which pinned them through `BudgetBuilder.tsx`'s sheet): a fresh line's honest defaults, what
 * Apply does with the staged lines (an empty worksheet says so over no budget and is the escape over a governing one; a
 * line in error blocks; a warning never does), each line error's own words, and THE RECONCILIATION READOUT (build-gate 1):
 * the lines target nets the out-of-pocket medical, M > S replaces it with the honest exceeds line (F10), a missing figure
 * withholds its lines rather than fabricating one, and the running total waits for the first real dollar. The Living
 * expenses drawer that renders these is pinned in `src/ui/screens/profile/drawers/__tests__/expensesFields.test.tsx`.
 */
import { describe, expect, it } from 'vitest'
import { validateBudgetItems, type BudgetItemError } from '@budget/budgetModel'
import type { BudgetLineItem } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '@ui/copy'
import { DEV_SEEDS } from '@ui/devSeeds'
import { medicareCostTrend } from '@engine/constants'
import { buildSpineParams, oneTimeYearRange } from '../intakeMap'
import {
  BUDGET_ERROR_COPY,
  budgetApplyFor,
  budgetLineEndsAlone,
  budgetReadout,
  firstYearEndingOf,
  freshLine,
  lineChangeOf,
  lineErrorSlot,
  lineErrorWords,
  linesTotalWords,
  rateReadBack,
  repeatReadBack,
  withLineChange,
  type LineErrorSlot,
} from '../budgetForm'
import { formatMoney } from '../moneyFormat'

const line = (patch?: Partial<BudgetLineItem>): BudgetLineItem => ({
  category: 'food',
  label: '',
  annualAmountReal: 30_000,
  tier: 'essentials',
  startYear: 0,
  ...patch,
})

/** A real seed with the spending figure S and the out-of-pocket figure M as given (either may be absent). */
const withSM = (S: number | undefined, M: number | undefined): ScenarioDraft => ({
  ...DEV_SEEDS.retired,
  annualSpendingReal: S,
  health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: M },
})

const texts = (d: ScenarioDraft, items: readonly BudgetLineItem[]): readonly string[] =>
  budgetReadout(d, items, validateBudgetItems(items)).map((l) => l.text)

describe('a fresh line', () => {
  it('defaults to other + essentials (the err-STICKY unclassified pick) with NO amount (NaN, never a silent 0), from year 0, lifelong, under the id its Add minted', () => {
    const fresh = freshLine('abc')
    expect(fresh).toMatchObject({ id: 'abc', category: 'other', tier: 'essentials', label: '', startYear: 0 })
    expect(Number.isNaN(fresh.annualAmountReal)).toBe(true)
    expect('endYear' in fresh, 'lifelong is the key ABSENT (DND 009)').toBe(false)
    // The missing amount is the line's own blocking rule until a dollar is typed.
    expect(validateBudgetItems([fresh]).errors.map((e) => e.kind)).toEqual(['non-finite-amount'])
  })
})

describe('what Apply does with the staged lines (Card 9; build-gate 2)', () => {
  it('nothing staged with NO budget governing is `empty` (said aloud, never a silent close); over a governing budget it is the `escape` to one figure', () => {
    expect(budgetApplyFor([], false, false)).toBe('empty')
    expect(budgetApplyFor([], true, false)).toBe('escape')
  })

  it('a line in error blocks; a clean list applies', () => {
    const fresh = [freshLine('a')]
    expect(budgetApplyFor(fresh, false, validateBudgetItems(fresh).errors.length > 0)).toBe('blocked')
    expect(budgetApplyFor([line()], true, validateBudgetItems([line()]).errors.length > 0)).toBe('apply')
  })

  it('a warning never blocks: an all-extras budget, and one with no line active at year 0, both apply', () => {
    const allExtras = [line({ tier: 'discretionary', annualAmountReal: 9_000 })]
    const laterOnly = [line({ annualAmountReal: 9_000, startYear: 3 })]
    for (const items of [allExtras, laterOnly]) {
      const v = validateBudgetItems(items)
      expect(v.warnings.length, '[test setup] the list carries a warning').toBeGreaterThan(0)
      expect(budgetApplyFor(items, false, v.errors.length > 0)).toBe('apply')
    }
  })
})

describe('each line error names its own rule', () => {
  it('every error kind has its own words, and each shows under its own box: the amount, the From year, the repeat or the rate', () => {
    const cases: readonly [BudgetItemError['kind'], string, LineErrorSlot][] = [
      ['non-finite-amount', copy.errBudgetAmountBlank, 'amount'],
      ['negative-amount', copy.errBudgetAmountNegative, 'amount'],
      ['non-integer-window', copy.errBudgetWindowNonInteger, 'window'],
      ['negative-start', copy.errBudgetWindowNegativeStart, 'window'],
      ['reversed-window', copy.errBudgetWindowReversed, 'window'],
      ['calendar-year-start', copy.errBudgetWindowCalendarYear, 'window'],
      ['calendar-year-end', copy.errBudgetWindowCalendarYear, 'windowEnd'],
      ['repeat-out-of-range', copy.errBudgetRepeatRange, 'repeat'],
      ['rate-out-of-range', copy.errBudgetRateRange, 'rate'],
    ]
    for (const [kind, words, slot] of cases) {
      expect(copy[BUDGET_ERROR_COPY[kind]], kind).toBe(words)
      expect(lineErrorSlot({ index: 0, kind }), kind).toBe(slot)
    }
  })

  it('a negative amount, a negative start, a non-integer window, a reversed window and a non-integer or negative through-year each name their rule (never swallowed to lifelong)', () => {
    const kinds = (patch: Partial<BudgetLineItem>) => validateBudgetItems([line(patch)]).errors.map((e) => e.kind)
    expect(kinds({ annualAmountReal: -500 })).toEqual(['negative-amount'])
    expect(kinds({ startYear: -2 })).toEqual(['negative-start'])
    expect(kinds({ startYear: 2.5 })).toEqual(['non-integer-window'])
    expect(kinds({ startYear: 5, endYear: 2 })).toEqual(['reversed-window'])
    expect(kinds({ endYear: 2.5 })).toEqual(['non-integer-window'])
    // His sit-down's note 32: 60 is the last count taken; past it, a calendar year.
    expect(kinds({ startYear: 60, endYear: 60 })).toEqual([])
    expect(kinds({ startYear: 61 })).toEqual(['calendar-year-start'])
    expect(kinds({ endYear: 2035 })).toEqual(['calendar-year-end'])
    expect(kinds({ startYear: 2030, endYear: 2035 })).toEqual(['calendar-year-start', 'calendar-year-end'])
    expect(lineErrorWords('calendar-year-end', 2026), 'once retired, year 0 has a year').toBe(slots.errBudgetWindowCalendarYearFrom(2026))
    expect(lineErrorWords('calendar-year-end', null)).toBe(copy.errBudgetWindowCalendarYear)
    expect(kinds({ endYear: -3 }).length, 'a negative through-year is an error, not lifelong').toBeGreaterThan(0)
  })
})

describe('the box under the lines (his sit-down’s note 22): the lines lead, and the plan’s own figure shows only while a Save would move it', () => {
  const S = 80_000
  const M = 8_000

  const untilSaved = slots.budgetUntilSaved(formatMoney(S), false)

  it('just switched from one figure, nothing typed: the medical B9 adds, then what it uses until the lines are saved', () => {
    expect(texts(withSM(S, M), [])).toEqual([slots.budgetMedicalCarried('8,000'), untilSaved])
    expect(texts(withSM(S, 0), [])).toEqual([untilSaved])
    expect(texts(withSM(S, undefined), []), 'its medical owed: no answer runs, so B9 uses no figure yet').toEqual([])
  })

  it('lines that come to another figure: their own total leads, and the old figure is last', () => {
    expect(texts(withSM(S, M), [line({ annualAmountReal: 30_000 })])).toEqual([
      slots.budgetTierSplit('30,000', '0'),
      slots.budgetMedicalCarried('8,000'),
      untilSaved,
    ])
  })

  it('lines that come, with the medical, to the figure the plan holds: the lines’ total alone', () => {
    const items = [line({ annualAmountReal: S - M })]
    expect(texts({ ...withSM(S, M), budget: items }, items)).not.toContain(untilSaved)
    expect(linesTotalWords(items)).toBe(slots.budgetRunningTotal('6,000', '72,000'))
  })

  it('every saved line removed: a Save keeps the figure, so nothing says "until"', () => {
    expect(texts({ ...withSM(S, 0), budget: [line({ annualAmountReal: S })] }, [])).toEqual([])
  })

  it('the medical alone above the one figure says so (F10), and an equal one does not (the M >= S mutant-killer)', () => {
    expect(texts(withSM(5_000, 6_500), [])).toContain(slots.budgetMedicalExceedsTotal('6,500', '5,000'))
    expect(texts(withSM(6_500, 6_500), [])).toEqual([slots.budgetMedicalCarried('6,500'), slots.budgetUntilSaved('6,500', false)])
  })

  it('with NO figure in the plan: nothing is said of one, never a fabricated figure', () => {
    expect(texts(withSM(undefined, 0), [])).toEqual([])
    expect(texts(withSM(undefined, 0), [line({ annualAmountReal: 30_000 })]).some((t) => t.startsWith('Until'))).toBe(false)
  })

  it('the running total sums ONLY the year-0-active finite lines; the tier split reads the same lines', () => {
    const items = [line({ annualAmountReal: 30_000 }), line({ category: 'travel', annualAmountReal: 6_000, startYear: 2 }), freshLine('x')]
    expect(linesTotalWords(items)).toBe(slots.budgetRunningTotal('2,500', '30,000'))
    expect(texts(withSM(30_000, undefined), items)).toContain(slots.budgetTierSplit(formatMoney(30_000), formatMoney(0)))
  })

  it('a fresh untouched line keeps the running total and tier split ABSENT; the first real dollar starts them (Briggsy live read 2026-07-11)', () => {
    const d = withSM(78_000, undefined)
    const untouched = texts(d, [freshLine('x')])
    expect(linesTotalWords([freshLine('x')]), 'never a spoken $0 for a line nobody valued').toBe(copy.linesTotalWaiting)
    expect(untouched.some((t) => t === slots.budgetTierSplit(formatMoney(0), formatMoney(0)))).toBe(false)
    const typed = texts(d, [{ ...freshLine('x'), annualAmountReal: 12_000 }])
    expect(linesTotalWords([{ ...freshLine('x'), annualAmountReal: 12_000 }])).toBe(slots.budgetRunningTotal('1,000', '12,000'))
    expect(typed).toContain(slots.budgetTierSplit(formatMoney(12_000), formatMoney(0)))
  })

  it('a ramped budget shows the anchor-not-steady-state note; a lifelong-at-0 one does not', () => {
    const d = withSM(36_000, undefined)
    expect(texts(d, [line(), line({ category: 'travel', annualAmountReal: 6_000, endYear: 10 })])).toContain(copy.budgetAnchorRampNote)
    expect(texts(d, [line()])).not.toContain(copy.budgetAnchorRampNote)
  })

  it('the warnings ride the readout as quiet lines: an all-extras budget, and one with no line at year 0', () => {
    const d = withSM(30_000, undefined)
    const allExtras = budgetReadout(d, [line({ tier: 'discretionary' })], validateBudgetItems([line({ tier: 'discretionary' })]))
    expect(allExtras.find((l) => l.text === copy.budgetWarnZeroEssentials)?.muted).toBe(true)
    const later = [line({ startYear: 3 })]
    expect(budgetReadout(d, later, validateBudgetItems(later)).find((l) => l.text === copy.budgetWarnNoYearZero)?.muted).toBe(true)
  })
})

// ── Gap 4's U8: how a line's cost changes, and the read-backs that show what an answer means in the household's numbers ──

/** Prices' growth from 2026 to 2036 by the closed form, each rate read from the constants (DND 012: never the producer's
 *  own loop): 2026 to 2035 at the near-term rate, 2035 to 2036 at the ultimate one (priceFrame.test.ts pins the split). */
const PRICES_2026_TO_2036 = Math.pow(1 + medicareCostTrend.value.cpiNearTermAvg, 9) * Math.pow(1 + medicareCostTrend.value.cpiUltimate, 1)

describe('how a line’s cost changes (gap 4’s U8, KTD4)', () => {
  it('reads the three answers off the stored field: absent with prices, 0 the same dollar amount, anything else up by a percent (NaN while blank)', () => {
    expect(lineChangeOf(line())).toBe('prices')
    expect(lineChangeOf(line({ growthRate: 0 }))).toBe('same')
    expect(lineChangeOf(line({ growthRate: 0.05 }))).toBe('rate')
    expect(lineChangeOf(line({ growthRate: Number.NaN }))).toBe('rate')
  })

  it('writes each answer: with prices REMOVES the key (never an undefined-valued one), the same writes 0, up by keeps its figure, takes the last one or stages NaN', () => {
    const rated = line({ growthRate: 0.05 })
    const prices = withLineChange(rated, 'prices', undefined)
    expect('growthRate' in prices).toBe(false)
    expect(withLineChange(rated, 'same', undefined).growthRate).toBe(0)
    expect(withLineChange(rated, 'rate', 0.02).growthRate, 'already up by: kept').toBe(0.05)
    expect(withLineChange(line({ growthRate: 0 }), 'rate', 0.05).growthRate, 'back to the percent it held').toBe(0.05)
    expect(withLineChange(line(), 'rate', undefined).growthRate, 'no figure yet: NaN, which the validator refuses').toBeNaN()
    expect(validateBudgetItems([withLineChange(line(), 'rate', undefined)]).errors).toEqual([{ index: 0, kind: 'rate-out-of-range' }])
  })
})

describe('the rate’s read-back (gap 4’s U8, R11): a later year’s cost in today’s dollars, through the run’s own factor', () => {
  it('AE2: a $10,000 line that stays the same dollar amount on a 2026 plan costs about $7,882 in 2036, slower than prices', () => {
    expect(formatMoney(10_000 / PRICES_2026_TO_2036), '[test setup] the hand-worked figure').toBe('7,882')
    expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: 0 }), 2026, 0)).toBe(slots.budgetRateReadBack('slower', 2036, '7,882', false))
  })

  it('a line going up 5 % a year reads faster than prices; one going up about as fast as prices reads about the same (within 1 %: 2.5 % a year is, 2.3 % and 2.6 % are not)', () => {
    const faster = formatMoney((10_000 * Math.pow(1.05, 10)) / PRICES_2026_TO_2036)
    expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: 0.05 }), 2026, 0)).toBe(slots.budgetRateReadBack('faster', 2036, faster, false))
    // Prices grow 1.0241^9 × 1.024 = 1.26877 over the ten years: 1.023^10 is 0.98941 of that, 1.025^10 1.00892, 1.026^10 1.01881.
    expect(Math.abs(Math.pow(1.025, 10) / PRICES_2026_TO_2036 - 1), '[test setup] 2.5 % is within 1 % of prices over ten years').toBeLessThan(0.01)
    for (const [g, pace, cost] of [[0.023, 'slower', '9,894'], [0.025, 'same', '10,089'], [0.026, 'faster', '10,188']] as const) expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: g }), 2026, 0)).toBe(slots.budgetRateReadBack(pace, 2036, cost, false))
  })

  it('a repeating line says what one would cost; nothing is read back with prices, a blank rate or no amount', () => {
    expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: 0, everyYears: 5 }), 2026, 0)).toBe(slots.budgetRateReadBack('slower', 2036, '7,882', true))
    expect(rateReadBack(line({ annualAmountReal: 10_000 }), 2026, 0)).toBeNull()
    expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: Number.NaN }), 2026, 0)).toBeNull()
    expect(rateReadBack(line({ annualAmountReal: 10_000, growthRate: 0.16 }), 2026, 0)).toBeNull()
    expect(rateReadBack(line({ annualAmountReal: Number.NaN, growthRate: 0 }), 2026, 0)).toBeNull()
  })
})

describe('the repeat’s read-back (gap 4’s U8): the years it is charged, in the household’s own years', () => {
  const at2026 = (k: number) => 2026 + k
  it('calendar years on the all-retired route: three, then "and so on" while more follow inside the window', () => {
    expect(repeatReadBack(line({ startYear: 3, everyYears: 5 }), at2026)).toBe(slots.budgetRepeatYears([2029, 2034, 2039], true, true))
    expect(slots.budgetRepeatYears([2029, 2034, 2039], true, true)).toBe('Charged in 2029, 2034, 2039 and so on.')
    expect(repeatReadBack(line({ startYear: 3, endYear: 14, everyYears: 5 }), at2026)).toBe('Charged in 2029, 2034 and 2039.')
    expect(repeatReadBack(line({ startYear: 3, endYear: 18, everyYears: 5 }), at2026), 'a fourth inside the window').toBe('Charged in 2029, 2034, 2039 and so on.')
    expect(repeatReadBack(line({ startYear: 3, endYear: 10, everyYears: 5 }), at2026)).toBe('Charged in 2029 and 2034.')
    expect(repeatReadBack(line({ startYear: 3, endYear: 5, everyYears: 5 }), at2026)).toBe('Charged only in 2029.')
  })

  it('counts from the stop on the date route; nothing without a repeat the validator takes', () => {
    expect(repeatReadBack(line({ startYear: 3, everyYears: 5 }), null)).toBe('Charged in years 3, 8, 13 and so on.')
    expect(repeatReadBack(line({ startYear: 3, endYear: 5, everyYears: 5 }), null)).toBe('Charged only in year 3.')
    expect(repeatReadBack(line(), null)).toBeNull()
    expect(repeatReadBack(line({ everyYears: 1 }), null)).toBeNull()
    expect(repeatReadBack(line({ everyYears: 2.5 }), null)).toBeNull()
  })
})

describe('the readout with a repeat charged in the first year (gap 4’s U8)', () => {
  it('the running total and the split are the first year’s, and the repeat inside them is named; with none, "a year" as before', () => {
    const d = DEV_SEEDS.daterepeat
    const items = d.budget!
    const said = texts(d, items)
    expect(linesTotalWords(items)).toBe(slots.budgetRunningTotalFirstYear('118,000'))
    expect(said).toContain(slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0))
    const later = items.map((l) => (l.everyYears !== undefined ? { ...l, startYear: 2 } : l))
    expect(texts(d, later).some((t) => t.startsWith('That includes')), 'a repeat that starts later is not in the first year').toBe(false)
    expect(linesTotalWords(later)).toBe(slots.budgetRunningTotal('6,500', '78,000'))
  })

  // The line half's review: the plan's own figure is S, which the SAVED budget reconciled (round 2: keyed on the staged
  // lines, a saved car removed mid-edit left "$118,000 a year" over an S charged so in its first year only).
  it('what B9 uses until a Save follows the saved budget: "in your first year" with the saved car removed mid-edit; a car staged over a saved budget without one keeps "a year"', () => {
    const d: ScenarioDraft = DEV_SEEDS.daterepeat
    expect(texts(d, d.budget!).some((t) => t.startsWith('Until')), 'at rest nothing differs').toBe(false)
    const mid = texts(d, d.budget!.filter((l) => l.everyYears === undefined))
    expect(mid).toContain(slots.budgetUntilSaved('118,000', true))
    expect(linesTotalWords(d.budget!.filter((l) => l.everyYears === undefined)), 'the staged lines hold no repeat: their own total is "a year"').toBe(slots.budgetRunningTotal('6,500', '78,000'))
    const car: BudgetLineItem = { id: 'line-car', category: 'transportation', label: 'A new car', annualAmountReal: 40_000, tier: 'essentials', startYear: 0, everyYears: 5 }
    expect(texts(DEV_SEEDS.dip, [...DEV_SEEDS.dip.budget!, car])).toContain(slots.budgetUntilSaved('78,000', false))
  })
})

// U10's small read (b9-103): P-H2's line in the verdict's first-year spend that ends, and P-W2's lines that end as all
// that moves the spending. State 06's draft: `budgetguardrails` with its "Mortgage & taxes" ($18,000) ended after its 8th
// year, as the Caddie walk's B4 does it in the Living drawer.
describe('the budget lines that end (U10’s small read, P-H2 and P-W2)', () => {
  const bg = DEV_SEEDS.budgetguardrails
  const endFirst = (d: ScenarioDraft, endYear: number): ScenarioDraft => ({ ...d, budget: d.budget!.map((l, i) => (i === 0 ? { ...l, endYear } : l)) })
  const ended = endFirst(bg, 8)
  const sum = (b: NonNullable<ReturnType<typeof buildSpineParams>>['budget'], k: number) => (b!.sticky[k] ?? 0) + (b!.scalableEssentials[k] ?? 0) + (b!.discretionary[k] ?? 0)

  it('the line, its first-year cost and its last year; the run the engine is handed charges it through 2034 and not in 2035', () => {
    expect(firstYearEndingOf(ended)).toEqual({ name: 'Mortgage & taxes', amount: '18,000', lastYear: 2034, more: 0 })
    // The engine check: the spine params' compiled budget (what `simulate.ts` reads at k = t on an all-retired plan) holds
    // the line in the plan's 9th year (k = 8, 2034) and drops it by exactly its $18,000 the year after.
    const params = buildSpineParams(ended)!
    expect(bg.startCalendarYear + 8).toBe(2034)
    expect(sum(params.budget, 8) - sum(params.budget, 9)).toBe(18_000)
    expect(sum(params.budget, 0)).toBe(sum(params.budget, 8))
    // A second line that ends is counted, the first in the budget's order named.
    const two = { ...ended, budget: ended.budget!.map((l) => (l.label === 'See the kids' ? { ...l, endYear: 3 } : l)) }
    expect(firstYearEndingOf(two)).toEqual({ name: 'Mortgage & taxes', amount: '18,000', lastYear: 2034, more: 1 })
  })

  it('none where no line in the first year ends inside the plan: every line lifelong, a repeat, a later start, $0, an end at the plan’s last year, a still-working plan', () => {
    expect(firstYearEndingOf(bg)).toBeNull()
    expect(firstYearEndingOf(DEV_SEEDS.floorceiling), 'no budget').toBeNull()
    const set = (patch: Partial<BudgetLineItem>) => ({ ...bg, budget: bg.budget!.map((l, i) => (i === 0 ? { ...l, ...patch } : l)) }) as ScenarioDraft
    expect(firstYearEndingOf(set({ endYear: 8, everyYears: 2 })), 'a repeat has its own words').toBeNull()
    expect(firstYearEndingOf(set({ startYear: 2, endYear: 8 })), 'not in the first year').toBeNull()
    expect(firstYearEndingOf(set({ endYear: 8, annualAmountReal: 0 })), '$0').toBeNull()
    const last = oneTimeYearRange(bg).last!
    expect(firstYearEndingOf(set({ endYear: last - bg.startCalendarYear })), 'charged through the plan’s last year').toBeNull()
    expect(firstYearEndingOf(set({ endYear: last - bg.startCalendarYear - 1 }))?.lastYear, 'its year before the last').toBe(last - 1)
    expect(firstYearEndingOf(endFirst(DEV_SEEDS.dateguardrails, 8)), 'the date route').toBeNull()
  })

  it('P-W2: the lines that end, where they alone move the spending; null where a repeat, a later start or a rate of its own moves it too', () => {
    expect(budgetLineEndsAlone(ended, 2026)).toEqual([{ name: 'Mortgage & taxes', lastYear: 2034 }])
    // The date route counts a line's years from the work stop.
    expect(budgetLineEndsAlone(endFirst(DEV_SEEDS.dateguardrails, 8), 2033)).toEqual([{ name: 'Mortgage & taxes', lastYear: 2041 }])
    expect(budgetLineEndsAlone(bg, 2026), 'nothing ends').toBeNull()
    const plus = (patch: Partial<BudgetLineItem>) => ({ ...ended, budget: ended.budget!.map((l) => (l.label === 'See the kids' ? { ...l, ...patch } : l)) }) as ScenarioDraft
    expect(budgetLineEndsAlone(plus({ everyYears: 3 }), 2026), 'a repeat').toBeNull()
    expect(budgetLineEndsAlone(plus({ startYear: 4 }), 2026), 'a later start').toBeNull()
    expect(budgetLineEndsAlone(plus({ growthRate: 0 }), 2026), 'a rate of its own').toBeNull()
    expect(budgetLineEndsAlone(plus({ endYear: 3 }), 2026), 'two lines that end').toEqual([
      { name: 'Mortgage & taxes', lastYear: 2034 },
      { name: 'See the kids', lastYear: 2029 },
    ])

    // The boundary (U11 round 1, D9; view-tests [6]): a line charged through the plan's last year is no line that ends,
    // one ending the year before is.
    const last = oneTimeYearRange(bg).last!
    expect(budgetLineEndsAlone(endFirst(bg, last - bg.startCalendarYear), 2026), 'charged through the plan’s last year').toBeNull()
    expect(budgetLineEndsAlone(endFirst(bg, last - bg.startCalendarYear - 1), 2026), 'its year before the last').toEqual([{ name: 'Mortgage & taxes', lastYear: last - 1 }])
  })
})
