import { describe, expect, it } from 'vitest'
import type { BudgetLineItem, PastCategory, PastMonth } from '@shared/model'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import { draftIdentityKey, type ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { scenarioFromDraft } from '@ui/scenarioFromDraft'
import { monthIndex, monthOfDay, monthOfIndex, pastBoxes, withPastMonth, type MonthEdit } from '../pastSpending'
import { workLinesForRetirement } from '../copyLines'

const MEDICAL = 'Medical costs'
const line = (id: string, label: string, over: Partial<BudgetLineItem> = {}): BudgetLineItem => ({ id, category: 'other', label, annualAmountReal: 1_200, tier: 'essentials', startYear: 0, ...over })
const plan = (budget: readonly BudgetLineItem[], categories: readonly PastCategory[] = [], months: readonly PastMonth[] = []): ScenarioDraft => ({
  ...DEV_SEEDS.budget,
  budget,
  ...(categories.length + months.length > 0 ? { pastSpending: { categories, months } } : {}),
})
/** A couple with one of them still working, and these lines under Expenses while you work. */
const working = (d: ScenarioDraft, labels: readonly string[]): ScenarioDraft => ({
  ...d,
  people: [{ ...d.people[0], workStatus: 'working' }, d.people[1]!],
  workingYearCost: {
    kind: 'entered',
    stateTaxReading: 'none',
    amountReal: 100 * labels.length,
    entryPeriod: 'year',
    premiumsReal: 0,
    itemized: { lines: labels.map((label) => ({ category: 'other' as const, label, annualAmountReal: 100 })), medicalReal: 0 },
  },
})
const list = (d: ScenarioDraft) => pastBoxes(d, MEDICAL).map((b) => `${b.kind}:${b.name}${b.hidden ? ' (hidden)' : ''}`)
const save = (d: ScenarioDraft, over: Partial<MonthEdit>): ScenarioDraft =>
  withPastMonth(d, { month: '2026-11', finished: false, figures: new Map(), added: [], hidden: new Map(), deleted: new Set(), ...over }, MEDICAL)
const at = (d: ScenarioDraft, name: string): string => pastBoxes(d, MEDICAL).find((b) => b.name === name)!.key

describe('months are counted as whole numbers', () => {
  it('December to January, and the local day’s own month', () => {
    expect(monthOfIndex(monthIndex('2025-12') + 1)).toBe('2026-01')
    expect(monthOfIndex(monthIndex('2026-01') - 1)).toBe('2025-12')
    expect(monthOfDay(Date.UTC(2026, 10, 30) / 86_400_000)).toBe('2026-11')
    expect(monthOfDay(Date.UTC(2026, 11, 1) / 86_400_000)).toBe('2026-12')
  })
})

describe('the list comes from his own lines', () => {
  it('lines of every year, then lines only under Expenses while you work, medical, a repeat due now, then his own', () => {
    const d = plan(
      [line('a', 'Food'), line('b', 'Trip', { startYear: 3 }), line('c', 'Car', { everyYears: 8 }), line('d', 'Water')],
      [{ n: 1, name: 'Lawn care' }],
    )
    expect(list(d)).toEqual(['line:Food', 'line:Water', `medical:${MEDICAL}`, 'aside:Car', 'own:Lawn care'])
    // A working line with a retirement line's name is that line; one on the card only later is paid now.
    expect(list(working(d, ['food', 'Commuting', 'Trip', 'Commuting']))).toEqual(['line:Food', 'line:Water', 'working:Commuting', 'working:Trip', `medical:${MEDICAL}`, 'aside:Car', 'own:Lawn care'])
  })

  it('a couple who both stopped: the old working lines are gone from the list', () => {
    const d = working(plan([line('a', 'Food')]), ['Commuting'])
    expect(list({ ...d, people: [{ ...d.people[0], workStatus: 'retired' }, { ...d.people[1]!, workStatus: 'retired' }] })).toEqual(['line:Food', `medical:${MEDICAL}`])
  })

  it('a renamed line keeps its past; a deleted one keeps its name and its past; a copied one is found again by name', () => {
    const past: readonly PastCategory[] = [{ n: 1, name: 'Food', lineId: 'a' }]
    expect(pastBoxes(plan([line('a', 'Groceries')], past), MEDICAL)[0]).toMatchObject({ n: 1, kind: 'line', name: 'Groceries' })
    expect(pastBoxes(plan([line('z', 'Water')], past), MEDICAL).at(-1)).toMatchObject({ n: 1, kind: 'own', name: 'Food' })
    const copied = workLinesForRetirement({ lines: [{ category: 'food', label: 'Food', annualAmountReal: 900 }] }, () => 'fresh')
    expect(pastBoxes(plan(copied, past), MEDICAL)[0]).toMatchObject({ n: 1, kind: 'line', line: { id: 'fresh' } })
  })

  it('two lines of one name: each keeps its own past by id, and a lost id takes neither', () => {
    const two = [line('a', 'Other'), line('b', 'Other')]
    const boxes = pastBoxes(plan(two, [{ n: 1, name: 'Other', lineId: 'b' }, { n: 2, name: 'Other', lineId: 'a' }]), MEDICAL)
    expect(boxes.slice(0, 2).map((b) => [b.n, b.line!.id])).toEqual([[2, 'a'], [1, 'b']])
    expect(list(plan(two, [{ n: 1, name: 'Other', lineId: 'gone' }]))).toEqual(['line:Other', 'line:Other', `medical:${MEDICAL}`, 'own:Other'])
  })

  it('his own line joins a card line of its name charged every year, never one that starts later or repeats', () => {
    const own: readonly PastCategory[] = [{ n: 1, name: 'Travel' }]
    expect(pastBoxes(plan([line('t', 'travel ')], own), MEDICAL)[0]).toMatchObject({ n: 1, kind: 'line' })
    expect(list(plan([line('t', 'Travel', { startYear: 4 })], own))).toEqual([`medical:${MEDICAL}`, 'own:Travel'])
    expect(list(plan([line('t', 'Travel', { everyYears: 3 })], own))).toEqual([`medical:${MEDICAL}`, 'aside:Travel', 'own:Travel'])
  })

  it('a line he moves to a later start keeps its box and its past', () => {
    expect(list(plan([line('a', 'Food', { startYear: 2 })], [{ n: 1, name: 'Food', lineId: 'a' }]))).toEqual([`medical:${MEDICAL}`, 'aside:Food'])
  })
})

describe('one month’s Save', () => {
  it('keeps only the boxes that hold a figure, numbers them from 1, and names their lines', () => {
    const d = plan([line('a', 'Food'), line('b', 'Water')])
    const after = save(d, { figures: new Map([[at(d, 'Water'), 40], [at(d, MEDICAL), 0], ['new:1', 90]]), added: [{ key: 'new:1', name: 'Lawn care' }], finished: true })
    expect(after.pastSpending).toEqual({
      categories: [{ n: 1, name: 'Water', lineId: 'b' }, { n: 2, name: MEDICAL, medical: true }, { n: 3, name: 'Lawn care' }],
      months: [{ month: '2026-11', finished: true, spent: [[1, 40], [2, 0], [3, 90]] }],
    })
    // The next month in, its months in order.
    const both = save(after, { month: '2026-10', figures: new Map([[at(after, 'Food'), 7], ['c1', 8]]) })
    expect(both.pastSpending!.categories.map((c) => c.n)).toEqual([1, 2, 3, 4])
    expect(both.pastSpending!.months.map((m) => [m.month, m.spent])).toEqual([['2026-10', [[1, 8], [4, 7]]], ['2026-11', [[1, 40], [2, 0], [3, 90]]]])
  })

  it('nothing moved is the same plan; an emptied one has no record at all', () => {
    const d = plan([line('a', 'Food')])
    expect(save(d, {})).toBe(d)
    const one = save(d, { figures: new Map([[at(d, 'Food'), 5]]) })
    expect(save(one, { figures: new Map([['c1', 5]]) })).toBe(one)
    const none = save(one, {})
    expect(none).not.toHaveProperty('pastSpending')
    expect(draftIdentityKey(none)).toBe(draftIdentityKey(d))
  })

  it('a later Save takes the line’s new name and new id', () => {
    const d = plan([line('fresh', 'Food')], [{ n: 1, name: 'food', lineId: 'gone' }], [{ month: '2026-10', spent: [[1, 5]] }])
    expect(save(d, { figures: new Map([['c1', 6]]) }).pastSpending!.categories).toEqual([{ n: 1, name: 'Food', lineId: 'fresh' }])
  })

  it('a hidden line keeps its past, a working line can be hidden before its first figure, and one with a past is never deleted', () => {
    const d = plan([line('a', 'Food')], [{ n: 1, name: 'Lawn care' }], [{ month: '2026-10', finished: true, spent: [[1, 90]] }])
    expect(save(d, { hidden: new Map([['c1', true]]) }).pastSpending).toEqual({ categories: [{ n: 1, name: 'Lawn care', hidden: true }], months: d.pastSpending!.months })
    expect(save(d, { deleted: new Set(['c1']) })).toBe(d)
    const w = working(plan([line('a', 'Food')]), ['Commuting'])
    const hid = save(w, { hidden: new Map([[at(w, 'Commuting'), true]]) })
    expect(list(hid)).toEqual(['line:Food', 'working:Commuting (hidden)', `medical:${MEDICAL}`])
  })

  it('a deleted line of his own with no figure anywhere goes', () => {
    const d = plan([line('a', 'Food')], [{ n: 1, name: 'Lwan care' }, { n: 2, name: 'Lawn care' }])
    expect(save(d, { deleted: new Set(['c1']) }).pastSpending!.categories).toEqual([{ n: 2, name: 'Lawn care' }])
  })

  it('whatever it writes, the plan’s own codec opens again, a line name of 500 characters included', () => {
    const d = plan([line('a', 'x'.repeat(500)), line('b', ` ${'y'.repeat(199)} z`)])
    const [first, second] = pastBoxes(d, MEDICAL)
    const after = save(d, { figures: new Map([[first!.key, 5], [second!.key, 6]]), finished: true })
    const minted = scenarioFromDraft(after)
    if (!minted.ready) throw new Error(minted.detail)
    const back = decodeScenario(encodeScenario(minted.scenario))
    expect(back.ok).toBe(true)
  })
})

describe('thirty years of 25 lines', () => {
  it('stay small in the saved plan: pairs of numbers, never an id on each amount', () => {
    const categories: readonly PastCategory[] = Array.from({ length: 25 }, (_, i) => ({ n: i + 1, name: `Line ${i}`, lineId: 'a'.repeat(24) }))
    const months = Array.from({ length: 360 }, (_, k): PastMonth => ({ month: monthOfIndex(monthIndex('1996-12') + k), finished: true, spent: categories.map((c) => [c.n, 1_000] as const) }))
    expect(JSON.stringify({ categories, months }).length).toBeLessThan(125_000)
  })
})
