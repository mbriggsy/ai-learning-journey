import { describe, expect, it } from 'vitest'
import { movedToYear } from '../../../planMove'
import type { BudgetLineItem, PastCategory, PastMonth } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { monthIndex, monthOfIndex } from '@intake/pastSpending'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { pastSpendingView, type PastSpendingView } from '../pastSpendingView'

/**
 * A made-up retired couple, worked by hand from the brief (never from the code):
 *   Retirement expenses: groceries $800 a month ($9,600), electricity $150 a month ($1,800), property tax $4,800 a year,
 *   medical $3,000 a year, and a $30,000 car every 8 years, which is in neither total. 9,600 + 1,800 + 4,800 + 3,000 = 19,200.
 *   Typed, December 2025 to November 2026: groceries $860 a month (10,320); electricity $130 in 8 months and $210 in 4
 *   (1,040 + 840 = 1,880); property tax $5,100 in November alone; medical $200 a month (2,400); lawn care, his own line, $90 in
 *   6 months (540). 10,320 + 1,880 + 5,100 + 2,400 + 540 = 20,240, which is 1,040 more.
 */
const line = (over: Partial<BudgetLineItem> & Pick<BudgetLineItem, 'id' | 'label' | 'annualAmountReal'>): BudgetLineItem => ({ category: 'other', tier: 'essentials', startYear: 0, ...over })
const GROCERIES = line({ id: 'groceries', label: 'Groceries', annualAmountReal: 9_600, amountPeriod: 'month' })
const ELECTRICITY = line({ id: 'electricity', label: 'Electricity', annualAmountReal: 1_800, amountPeriod: 'month' })
const TAX = line({ id: 'tax', label: 'Property tax', annualAmountReal: 4_800 })
const CAR = line({ id: 'car', label: 'Car', annualAmountReal: 30_000, everyYears: 8 })
const CATEGORIES: readonly PastCategory[] = [
  { n: 1, name: 'Groceries', lineId: 'groceries' },
  { n: 2, name: 'Electricity', lineId: 'electricity' },
  { n: 3, name: 'Property tax', lineId: 'tax' },
  { n: 4, name: 'Medical costs you pay yourself', medical: true },
  { n: 5, name: 'Lawn care' },
]
const DEC_2025 = monthIndex('2025-12')
/** The month `k` after December 2025, as he typed it: $210 of electricity in the first 4, lawn care in the last 6. */
const typed = (k: number): PastMonth => ({
  month: monthOfIndex(DEC_2025 + k),
  finished: true,
  spent: [[1, 860], [2, k < 4 ? 210 : 130], [3, k === 11 ? 5_100 : 0], [4, 200], [5, k >= 6 ? 90 : 0]],
})
const MONTHS = Array.from({ length: 12 }, (_, k) => typed(k))
const COUPLE: ScenarioDraft = {
  ...DEV_SEEDS.budget,
  startCalendarYear: 2026,
  budget: [GROCERIES, ELECTRICITY, TAX, CAR],
  spendEntryPeriod: 'year',
  health: { ...DEV_SEEDS.budget.health, oopMedicalAnnual: 3_000 },
  pastSpending: { categories: CATEGORIES, months: MONTHS },
}
const DEC_24_2026 = Date.UTC(2026, 11, 24) / 86_400_000
const withPast = (d: ScenarioDraft, categories: readonly PastCategory[], months: readonly PastMonth[]): ScenarioDraft => ({ ...d, pastSpending: { categories, months } })
const viewOf = (d: ScenarioDraft, today = DEC_24_2026, back = 0) => pastSpendingView(d, today, back)
/** The card’s own words for a repeat hold spaces that never break. */
const plain = (lines: readonly string[]) => lines.map((l) => l.replace(/\u00a0/g, ' '))

/** Every row as [name, spent, budget, difference], each with its second line. */
const rows = (v: PastSpendingView) =>
  (v.table?.sections ?? []).flatMap((s) => s.rows.map((r) => [r.name, r.spent, r.budget, r.difference].map((c) => (c === null ? '' : typeof c === 'string' ? c : [c.figure, c.under].filter(Boolean).join(' / ')))))
const section = (v: PastSpendingView, id: string) => v.table?.sections.find((s) => s.id === id)
const everyWord = (v: PastSpendingView) => JSON.stringify({ ...v, months: [] })

describe('Past Spending — a full year beside Retirement expenses, by hand', () => {
  it('the couple spent $20,240 of $19,200, line by line, with the lawn care in no line and the car in neither total', () => {
    const v = viewOf(COUPLE)
    expect(v.lead).toBe('You spent $20,240 from December 2025 to November 2026.')
    expect(v.answer).toEqual(['That is $1,040 more than $19,200 a year, the part of Retirement expenses B9 compares.', '$540 of what you spent is not in that $19,200.'])
    expect(rows(v)).toEqual([
      ['Groceries', '$860 a month / $10,320 a year', '$800 a month / $9,600 a year', '$60 more a month / $720 more a year'],
      ['Electricity', '$157 a month / $1,880 a year', '$150 a month / $1,800 a year', '$7 more a month / $80 more a year'],
      ['Property tax', '$5,100 a year', '$4,800 a year', '$300 more'],
      ['Medical costs you pay yourself', '$2,400 a year', '$3,000 a year', '$600 less'],
      ['Lawn care', '$540 a year', '', ''],
    ])
    expect(section(v, 'own')).toMatchObject({ title: 'Not in Retirement expenses', sum: { figure: '$540 a year' } })
    expect(v.table!.total).toMatchObject({ spent: { figure: '$20,240 a year' }, budget: { figure: '$19,200 a year' }, difference: { figure: '$1,040 more', way: 'more' } })
    expect(plain(v.table!.under)).toEqual(['B9 leaves out “Car”, because it does not come every year. Retirement expenses hold $30,000 every 8 years for it. You entered nothing for it in these months.'])
    expect(v.notes.join(' ')).toContain('Prices have gone up since')
  })

  it('a car he bought is in neither total, with both figures named', () => {
    const v = viewOf(withPast(COUPLE, [...CATEGORIES, { n: 6, name: 'Car', lineId: 'car' }], MONTHS.map((m, k) => ({ ...m, spent: [...m.spent, [6, k === 3 ? 28_500 : 0] as const] }))))
    expect(v.table!.total!.spent.figure).toBe('$20,240 a year')
    expect(v.answer).toContain('You also spent $28,500 on “Car”. That is not in these totals.')
    expect(plain(v.table!.under)).toEqual(['B9 leaves out “Car”, because it does not come every year. Retirement expenses hold $30,000 every 8 years for it. You spent $28,500 on it.'])
  })

  it('March not finished: no difference and no total anywhere, nothing scaled up, and March is named', () => {
    const v = viewOf(withPast(COUPLE, CATEGORIES, MONTHS.map((m) => (m.month === '2026-03' ? { month: m.month, spent: m.spent } : m))))
    expect(v.lead).toBe('11 of the 12 months to November 2026 are finished.')
    expect(v.answer[0]).toBe('March 2026 is not finished.')
    expect(v.table).toMatchObject({ differences: false, total: null })
    // Eleven months: groceries 860 on average; electricity (3 at 210 + 8 at 130) / 11 = 1,670 / 11 = 151.8.
    expect(rows(v)).toEqual([
      ['Groceries', '$860 a month / the average of 11 months', '$800 a month', ''],
      ['Electricity', '$152 a month / the average of 11 months', '$150 a month', ''],
      ['Property tax', '$5,100 / in 11 months', '$4,800 a year', ''],
      ['Medical costs you pay yourself', '$2,200 / in 11 months', '$3,000 a year', ''],
      ['Lawn care', '$540 / in 11 months', '', ''],
    ])
    expect(everyWord(v)).not.toMatch(/ more| less/)
    // The year's sum at that pace is $19,500 or so: it is on no line.
    expect(everyWord(v)).not.toContain('19,')
  })

  it('with every month from January 2025 typed as well, a March 2026 left open moves the year to March 2025 to February 2026', () => {
    const all = Array.from({ length: 23 }, (_, i) => ({ ...typed(0), month: monthOfIndex(monthIndex('2025-01') + i) })).map((m) => (m.month === '2026-03' ? { month: m.month, spent: m.spent } : m))
    const v = viewOf(withPast(COUPLE, CATEGORIES, all))
    expect(v.lead).toContain('from March 2025 to February 2026')
    // March to November 2026 are nine: too many to name.
    expect(v.notes[0]).toBe('9 later months are not in these figures.')
    expect(v.answer.join(' ')).not.toContain('more than a year ago')
    // The last of the twelve ended February 28, 2026: a year and a day later it says so.
    expect(viewOf(withPast(COUPLE, CATEGORIES, all), Date.UTC(2027, 1, 28) / 86_400_000).answer.join(' ')).not.toContain('more than a year ago')
    expect(viewOf(withPast(COUPLE, CATEGORIES, all), Date.UTC(2027, 2, 1) / 86_400_000).answer).toContain('The last of these months ended more than a year ago.')
  })

  it('three summer months: the averages and sums so far, and nine not finished', () => {
    const v = viewOf(withPast(COUPLE, CATEGORIES, MONTHS.slice(6, 9)))
    expect(v.lead).toBe('3 of the 12 months to August 2026 are finished.')
    expect(v.answer[0]).toBe('9 months are not finished.')
    expect(rows(v)[2]).toEqual(['Property tax', '$0 / in 3 months', '$4,800 a year', ''])
    expect(v.notes).toContain('A line you keep by the year shows what you spent so far, not a full year.')
  })

  it('a month he did not finish is in no figure', () => {
    const open: PastMonth = { month: '2026-12', spent: [[1, 99_999]] }
    const v = viewOf(withPast(COUPLE, CATEGORIES, [...MONTHS, open]))
    expect(v.table).toEqual(viewOf(COUPLE).table)
    expect(v.notes[0]).toBe('December 2026 is not in these figures.')
    expect(v.months[0]).toMatchObject({ month: '2026-12', total: '$99,999', state: 'This month', finished: false })
    expect(viewOf(withPast(COUPLE, CATEGORIES, [open]))).toMatchObject({ lead: 'No month is finished yet, so B9 has nothing to compare.', table: null })
  })
})

describe('Past Spending — where a low budget could look right', () => {
  it('a line added in June: its row shows no difference, and its budget is not in the total', () => {
    const internet = line({ id: 'internet', label: 'Internet', annualAmountReal: 1_200, amountPeriod: 'month' })
    const v = viewOf(withPast({ ...COUPLE, budget: [GROCERIES, ELECTRICITY, TAX, internet] }, [...CATEGORIES, { n: 6, name: 'Internet', lineId: 'internet' }], MONTHS.map((m, k) => (k < 6 ? m : { ...m, spent: [...m.spent, [6, 100] as const] }))))
    expect(rows(v)[3]).toEqual(['Internet', '$600 / in 6 of the 12 months', '$100 a month / $1,200 a year', 'Not compared'])
    // 20,240 + 600 spent, beside the 19,200 whose lines have all twelve months: never the $440 the whole 20,400 would leave.
    expect(v.answer.slice(0, 2)).toEqual(['That is $1,640 more than $19,200 a year, the part of Retirement expenses B9 compares.', '$1,140 of what you spent is not in that $19,200.'])
    expect(plain(v.table!.under)).toEqual(['“Internet” has a figure in 6 of the 12 months, so B9 does not compare that line. What you spent on it is in the total, but its $1,200 a year in Retirement expenses is not.'])
  })

  it('the plan moved to 2027: a line that starts then has no month in the year, so it does not hide the $1,040', () => {
    const travel = line({ id: 'travel', label: 'Travel', annualAmountReal: 6_000, startYear: 1 })
    const before: ScenarioDraft = { ...COUPLE, budget: [GROCERIES, ELECTRICITY, TAX, travel] }
    expect(plain(viewOf(before).table!.under)).toEqual(['B9 leaves out “Travel”, because it starts later. Retirement expenses hold $6,000 a year for it. You entered nothing for it in these months.'])
    const after = movedToYear(before, 2027, 'pick-up')
    expect(after.pastSpending).toEqual(COUPLE.pastSpending)
    expect(after.budget!.find((l) => l.id === 'travel')!.startYear, 'the move makes it a line of every year').toBe(0)
    const v = viewOf(after, Date.UTC(2027, 0, 5) / 86_400_000)
    expect(v.answer[0]).toBe('That is $1,040 more than $19,200 a year, the part of Retirement expenses B9 compares.')
    expect(section(v, 'lines')!.rows[3]).toMatchObject({ name: 'Travel', note: 'This line has no figure in these months, so B9 leaves it out of both totals.', difference: { figure: 'Not compared' } })
    // December and January finished with $0 of travel: the year moves on two months, and the $6,000 still hides nothing.
    const zero = (month: string, k: number): PastMonth => ({ ...typed(k), month, spent: [...typed(k).spent, [6, 0]] })
    const later = withPast(after, [...CATEGORIES, { n: 6, name: 'Travel', lineId: 'travel' }], [...MONTHS, zero('2026-12', 0), zero('2027-01', 1)])
    expect(viewOf(later, Date.UTC(2027, 1, 3) / 86_400_000).answer[0]).toBe('That is $1,040 more than $19,200 a year, the part of Retirement expenses B9 compares.')
  })

  it('his own line with the name of one that starts later: it stays in the total, and the page never says he entered nothing', () => {
    const v = viewOf({ ...COUPLE, budget: [GROCERIES, ELECTRICITY, TAX, line({ id: 'lawn', label: 'Lawn care', annualAmountReal: 900, startYear: 3 })] })
    expect(v.table!.total!.spent.figure).toBe('$20,240 a year')
    expect(plain(v.table!.under)).toEqual(['“Lawn care” starts later in Retirement expenses, so the $900 a year there is not in the total.'])
  })

  it('a gap too small for a month shows in the year’s words', () => {
    const v = viewOf(withPast(COUPLE, CATEGORIES, MONTHS.map((m, k) => ({ ...m, spent: m.spent.map(([n, x]) => [n, n === 1 ? (k === 0 ? 805 : 800) : x] as const) }))))
    expect(v.table!.sections[0]!.rows[0]!.difference).toEqual({ figure: '$5 more a year', way: 'more' })
  })

  it('medical not answered: no total is compared, and the page names what is missing', () => {
    const { oopMedicalAnnual: _blank, ...health } = COUPLE.health
    const v = viewOf({ ...COUPLE, health })
    expect(v.answer[0]).toBe('B9 can’t compare the totals, because “Medical costs you pay yourself” is not answered. Answer it in Retirement expenses.')
    expect(v.table!.total).toMatchObject({ budget: null, difference: { figure: 'Not compared' } })
  })

  it('a line with a last year is named: after it the plan holds less', () => {
    expect(viewOf({ ...COUPLE, budget: [GROCERIES, { ...ELECTRICITY, endYear: 4 }, TAX] }).notes).toContain('“Electricity” has a last year in Retirement expenses. After it, your plan counts less.')
  })
})

describe('Past Spending — the ways he can enter Retirement expenses', () => {
  it('One figure: one plain list, the total alone compared, and nothing called "not in Retirement expenses"', () => {
    const v = viewOf({ ...COUPLE, budget: undefined, annualSpendingReal: 21_000 })
    expect(v.answer).toEqual(['That is $760 less than the $21,000 a year in Retirement expenses.'])
    expect(v.table).toMatchObject({ budgets: false, differences: false, sections: [{ id: 'lines', title: null }] })
    expect(rows(v).map(([name, spent]) => [name, spent])).toEqual([
      ['Medical costs you pay yourself', '$2,400 a year'],
      ['Groceries', '$10,320 a year'],
      ['Electricity', '$1,880 a year'],
      ['Property tax', '$5,100 a year'],
      ['Lawn care', '$540 a year'],
    ])
  })

  it('no Retirement expenses yet: what he spent, and no comparison', () => {
    const v = viewOf({ ...COUPLE, budget: undefined, annualSpendingReal: undefined })
    expect(v.lead).toBe('You spent $20,240 from December 2025 to November 2026.')
    expect(v.answer).toEqual(['Enter Retirement expenses, and B9 compares the two.'])
  })

  it('a couple still working: a line they have only under Expenses while you work stays in the total, under its own heading', () => {
    const working: ScenarioDraft = {
      ...COUPLE,
      people: [{ ...COUPLE.people[0], workStatus: 'working' }, COUPLE.people[1]!],
      workingYearCost: {
        kind: 'entered',
        stateTaxReading: 'none',
        amountReal: 11_520,
        entryPeriod: 'year',
        premiumsReal: 0,
        itemized: { lines: [{ category: 'other', label: 'Groceries', annualAmountReal: 10_320 }, { category: 'other', label: 'Commuting', annualAmountReal: 1_200 }], medicalReal: 0 },
      },
    }
    const v = viewOf(withPast(working, [...CATEGORIES, { n: 6, name: 'Commuting' }], MONTHS.map((m) => ({ ...m, spent: [...m.spent, [6, 100] as const] }))))
    expect(section(v, 'working')).toMatchObject({ sum: { figure: '$1,200 a year' }, rows: [{ name: 'Commuting' }] })
    expect(section(v, 'own')!.sum!.figure).toBe('$540 a year')
    expect(v.answer[0]).toBe('That is $2,240 more than $19,200 a year, the part of Retirement expenses B9 compares.')
    // 540 + 1,200.
    expect(v.answer[1]).toBe('$1,740 of what you spent is not in that $19,200.')
    expect(v.table!.under[0]).toBe('You pay for “Commuting” now, under Expenses while you work. That $1,200 stays in the total you spent.')
  })
})

describe('Past Spending — the words lead’s two', () => {
  const TRAVEL = line({ id: 'travel', label: 'Travel', annualAmountReal: 12_000 })
  const works = (d: ScenarioDraft): ScenarioDraft => ({ ...d, people: [{ ...COUPLE.people[0], workStatus: 'working' }, COUPLE.people[1]!] })
  /** The couple with $12,000 a year of travel, and what they typed for it in each of the twelve months. */
  const travelling = (typedFor: (k: number) => number, months: readonly PastMonth[] = MONTHS): ScenarioDraft =>
    withPast({ ...COUPLE, budget: [GROCERIES, ELECTRICITY, TAX, TRAVEL] }, [...CATEGORIES, { n: 6, name: 'Travel', lineId: 'travel' }], months.map((m, k) => ({ ...m, spent: [...m.spent, [6, typedFor(k)] as const] })))
  const LEFT = 'B9 does not compare “Travel” until you spend on it. Retirement expenses hold $12,000 a year for it.'

  it('a couple still working: $0 all year on a line they pay for only later is in neither total, and it is named', () => {
    const v = viewOf(works(travelling(() => 0)))
    // 20,240 spent, beside 19,200 and not 31,200: the $1,040 they overspent, never $10,960 less.
    expect(v.answer).toEqual(['That is $1,040 more than $19,200 a year, the part of Retirement expenses B9 compares.', '$540 of what you spent is not in that $19,200.', LEFT, copy.pastSpendStillWorking])
    expect(rows(v)[3]).toEqual(['Travel', '$0 a year', '$12,000 a year', 'Not compared'])
    expect(v.table!.total).toMatchObject({ budget: { figure: '$19,200 a year' }, difference: { figure: '$1,040 more' } })
  })

  it('$720 of groceries over and every other line spent to the dollar reads $720 more', () => {
    // 860 x 12, 150 x 12, 4,800 and 250 x 12: 10,320 + 1,800 + 4,800 + 3,000 = 19,920.
    const exact = MONTHS.map((m, k): PastMonth => ({ ...m, spent: [[1, 860], [2, 150], [3, k === 11 ? 4_800 : 0], [4, 250]] }))
    const v = viewOf(works(travelling(() => 0, exact)))
    // No line cost less than its budget, so nothing can hide the $720.
    expect(v.answer).toEqual(['That is $720 more than $19,200 a year, the part of Retirement expenses B9 compares.', LEFT])
  })

  it('a couple who both stopped: their $0 is a saving, and the total shows it', () => {
    const v = viewOf(travelling(() => 0))
    expect(v.answer).toEqual(['That is $10,960 less than the $31,200 a year in Retirement expenses.', '$540 of what you spent is not in that $31,200.'])
    expect(rows(v)[3]![3]).toBe('$12,000 less')
  })

  it('still working, a line they spent on after two months: compared, all of it', () => {
    // 10 months of $900: 20,240 + 9,000 = 29,240, beside 31,200.
    const v = viewOf(works(travelling((k) => (k < 2 ? 0 : 900))))
    expect(v.answer).toEqual(['That is $1,960 less than the $31,200 a year in Retirement expenses.', '$540 of what you spent is not in that $31,200.', copy.pastSpendStillWorking])
    // A trip the month before the twelve is still a line they pay for.
    const before: PastMonth = { ...typed(0), month: '2025-11', spent: [...typed(0).spent, [6, 2_000]] }
    const d = works(travelling(() => 0))
    expect(viewOf(withPast(d, d.pastSpending!.categories, [before, ...d.pastSpending!.months])).answer[0]).toBe('That is $10,960 less than the $31,200 a year in Retirement expenses.')
  })

  it('still working, a year that is not full: nothing is compared, so nothing is left out', () => {
    const v = viewOf(works(travelling(() => 0, MONTHS.slice(0, 11))))
    expect(v.table!.total).toBeNull()
    expect(everyWord(v)).not.toMatch(/does not compare “Travel|Not compared/)
    expect(v.answer).not.toContain(copy.pastSpendStillWorking)
  })

  it('still working, a later finished month with a trip in it is in no figure, so it changes none', () => {
    const d = works(travelling(() => 0))
    const january: PastMonth = { ...typed(0), month: '2027-01', spent: [...typed(0).spent, [6, 500]] }
    const v = viewOf(withPast(d, d.pastSpending!.categories, [...d.pastSpending!.months, january]), Date.UTC(2027, 1, 3) / 86_400_000)
    expect(v.answer).toEqual(viewOf(d).answer)
    expect(v.notes[0]).toBe('January 2027 is not in these figures.')
  })

  it('still working, a line with $0 in part of the year keeps the sentence on its months', () => {
    const d = travelling(() => 0)
    const past = d.pastSpending!
    const v = viewOf(works(withPast(d, past.categories, past.months.map((m, k) => (k < 7 ? MONTHS[k]! : m)))))
    expect(v.answer[0]).toBe('That is $1,040 more than $19,200 a year, the part of Retirement expenses B9 compares.')
    expect(v.answer).not.toContain(LEFT)
    expect(v.table!.under[0]).toContain('“Travel” has a figure in 5 of the 12 months')
  })

  it('still working, medical not answered: the line left out is still named', () => {
    const { oopMedicalAnnual: _blank, ...health } = COUPLE.health
    const v = viewOf(works({ ...travelling(() => 0), health }))
    expect(v.answer).toEqual([slots.pastSpendMedicalOwed(copy.profileMedicalName), LEFT])
  })

  it('still working, every budgeted line at $0: nothing is compared with $0', () => {
    const own = MONTHS.map((m): PastMonth => ({ ...m, spent: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 4_000]] }))
    const v = viewOf(works(withPast(COUPLE, CATEGORIES, own)))
    // 9,600 + 1,800 + 4,800 + 3,000.
    expect(v.answer).toEqual(['B9 has no line to compare yet.', 'B9 does not compare 4 lines until you spend on them. Retirement expenses hold $19,200 a year for them.'])
    expect(v.table!.total).toMatchObject({ spent: { figure: '$48,000 a year' }, budget: null, difference: { figure: 'Not compared', way: 'none' } })
  })

  it('still working, One figure: it has no lines, so B9 always says that what they spent can look low', () => {
    expect(viewOf(works({ ...COUPLE, budget: undefined, annualSpendingReal: 21_000 })).answer).toEqual(['That is $760 less than the $21,000 a year in Retirement expenses.', copy.pastSpendStillWorkingOne])
  })

  it('the loans on the plan are named with what both sides must leave out', () => {
    expect(viewOf(COUPLE).notes).toContain(slots.pastSpendLeaveOut(false))
    const loans = [{ id: 'l1', name: 'Mortgage' }] as unknown as NonNullable<ScenarioDraft['loans']>
    expect(viewOf({ ...COUPLE, loans }).notes).toContain(slots.pastSpendLeaveOut(true))
  })
})

describe('Past Spending — the months', () => {
  it('this month, then the last 12 full ones; a press shows 12 more', () => {
    const v = viewOf(COUPLE)
    expect(v.months.map((m) => m.month)).toEqual(['2026-12', ...[...MONTHS].reverse().map((m) => m.month)])
    expect(v.months[0]).toMatchObject({ total: 'Not entered yet', state: 'This month', entered: false })
    // 860 + 130 + 5,100 + 200 + 90.
    expect(v.months[1]).toEqual({ month: '2026-11', name: 'November 2026', total: '$6,380', state: 'Finished', finished: true, entered: true })
    expect(viewOf(COUPLE, DEC_24_2026, 1).months).toHaveLength(25)
    expect(viewOf(COUPLE, DEC_24_2026, 1).months.at(-1)).toMatchObject({ month: '2024-12', total: 'Not entered yet', state: null })
  })

  it('nothing typed: what the page does, and no comparison', () => {
    const { pastSpending: _none, ...bare } = COUPLE
    expect(viewOf(bare)).toMatchObject({ lead: 'Enter what a month cost, one line at a time.', table: null, more: true })
  })
})

describe('Past Spending — once one of the two has passed', () => {
  const marked = (personIndex: 0 | 1, savedSince?: object): ScenarioDraft => ({ ...COUPLE, passed: { personIndex, year: 2026, started: false, ...(savedSince !== undefined ? { savedSince } : {}) } })
  it('compares with the figures on the card, the couple’s until it is saved again, and says whose they are', () => {
    for (const late of [0, 1] as const) {
      const v = viewOf(marked(late))
      // $20,240 spent against the card's $19,200, never against one person's share of it.
      expect(rows(v)).toEqual(rows(viewOf(COUPLE)))
      expect(v.answer).toContain(slots.pastSpendAgainst('more', '$1,040', '$19,200', true))
      expect(v.answer).toContain(copy.pastSpendCardForTwo)
      expect(v.answer).toContain(slots.pastSpendMonthsForTwo(2026, late === 0 ? COUPLE.people[0]!.name! : COUPLE.people[1]!.name!))
      expect(viewOf(marked(late, { retirement: {} })).answer).not.toContain(copy.pastSpendCardForTwo)
    }
    expect(viewOf(COUPLE).answer).not.toContain(copy.pastSpendCardForTwo)
  })

  it('a line not paid for yet waits only while the one left works', () => {
    // Groceries, electricity and property tax: $9,600, $1,800 and $4,800, with $3,000 of medical costs. Travel is $12,000, and $0 in every month.
    const TRAVEL = line({ id: 'travel', label: 'Travel', annualAmountReal: 12_000 })
    const couple = withPast({ ...COUPLE, budget: [GROCERIES, ELECTRICITY, TAX, TRAVEL], people: [{ ...COUPLE.people[0], workStatus: 'working' }, COUPLE.people[1]!] }, [...CATEGORIES, { n: 6, name: 'Travel', lineId: 'travel' }], MONTHS.map((m) => ({ ...m, spent: [...m.spent, [6, 0] as const] })))
    const budget = (personIndex: 0 | 1) => viewOf({ ...couple, passed: { personIndex, year: 2026, started: false } }).table!.total!.budget
    expect(budget(1), 'the one who works is left').toMatchObject({ figure: '$19,200 a year' })
    expect(budget(0), 'the one who worked has passed: nobody works, so the $0 is a saving').toMatchObject({ figure: '$31,200 a year' })
  })
})
