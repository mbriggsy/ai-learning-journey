/** A purchase's drawer, the pure half (the spending-by-year build): what Save writes or refuses, and what the drawer reads back. */
import { describe, expect, it } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { PurchaseRecord } from '@shared/model'
import { copy, slots } from '../../../../copy'
import { buildPurchase, deletePurchase, purchaseCandidate, purchaseFormFrom, purchaseReadBacks, purchaseWords, type PurchaseForm } from '../purchaseFields'

const PLAN = DEV_SEEDS.retired
const START = PLAN.startCalendarYear
const CAR: PurchaseRecord = { id: 'car', name: 'New car', year: 2031, amount: 40_000 }
const BLANK = purchaseFormFrom(undefined)
const FULL: PurchaseForm = { ...BLANK, name: ' New car ', year: 2031, amount: 40_000 }
const save = (form: PurchaseForm, stored?: PurchaseRecord, d = stored === undefined ? PLAN : { ...PLAN, purchases: [stored] }) =>
  buildPurchase(d, stored, 'car', purchaseFormFrom(stored), form)
const refused = (form: PurchaseForm, stored?: PurchaseRecord) => {
  const r = save(form, stored)
  return r.ok ? {} : r.fields
}

describe('Save', () => {
  it('writes the least record, trims the name, and an edit keeps its place and its id', () => {
    expect(save(FULL)).toEqual({ ok: true, draft: { ...PLAN, purchases: [CAR] } })
    const two = { ...PLAN, purchases: [CAR, { ...CAR, id: 'b' }] }
    const edited = buildPurchase(two, CAR, 'car', purchaseFormFrom(CAR), { ...purchaseFormFrom(CAR), amount: 45_000 })
    expect(edited.ok && edited.draft.purchases!.map((p) => [p.id, p.amount])).toEqual([['car', 45_000], ['b', 40_000]])
  })
  it('a repeat with a last year and a percent of its own; a last year typed before the repeat was cleared is dropped', () => {
    const r = save({ ...FULL, everyYears: 1, throughYear: 2034, change: 'rate', rate: 0.03 })
    expect(r.ok && r.draft.purchases).toEqual([{ ...CAR, everyYears: 1, throughYear: 2034, growthRate: 0.03 }])
    const cleared = save({ ...FULL, throughYear: 2034 })
    expect(cleared.ok && cleared.draft.purchases).toEqual([CAR])
  })
  it('refuses each blank or impossible figure under its own box', () => {
    expect(refused(BLANK)).toEqual({ name: copy.errPurchaseName, amount: copy.errPurchaseAmount, year: copy.errPurchaseYear })
    expect(refused({ ...FULL, amount: 0 }).amount).toBe(copy.errPurchaseAmount)
    expect(refused({ ...FULL, everyYears: 51 }).everyYears).toBe(copy.errPurchaseRepeat)
    expect(refused({ ...FULL, everyYears: 2, throughYear: 2030 }).throughYear).toBe(copy.errPurchaseThrough)
    expect(refused({ ...FULL, change: 'rate' }).growthRate).toBe(copy.errBudgetRateRange)
    expect(refused({ ...FULL, year: START - 1 }).year).toContain(String(START))
    expect(refused({ ...FULL, year: 2300 }).year).toContain(String(START))
  })
  it('a saved purchase the plan has moved past still saves on a rename; a repeat may have begun before the plan', () => {
    const past = { ...CAR, year: START - 3 }
    expect(refused({ ...purchaseFormFrom(past), name: 'Old car' }, past)).toEqual({})
    expect(refused({ ...FULL, year: START - 3, everyYears: 8 })).toEqual({})
  })
  it('deleting the last one takes the key with it', () => {
    expect('purchases' in deletePurchase({ ...PLAN, purchases: [CAR] }, 'car')).toBe(false)
  })
})

describe('the words', () => {
  it('what it costs and when', () => {
    const w = (over: Partial<PurchaseRecord>) => purchaseWords({ ...CAR, ...over }, 2026)
    expect(w({})).toBe('$40,000 once, in 2031')
    expect(w({ everyYears: 1 })).toBe('$40,000 a year, from 2031 on')
    expect(w({ everyYears: 1, throughYear: 2034 })).toBe(slots.bpLineSpan('40,000', 4, 2034))
    // Every 8 years from 2031 through 2050: 2031, 2039, 2047.
    expect(w({ everyYears: 8, throughYear: 2050 })).toBe(slots.bpLineEveryTimes('40,000', 8, 3, 2047))
    expect(w({ everyYears: 8, throughYear: 2035 })).toBe('$40,000 once, in 2031')
    // A plan that has moved past it: no price in the new first year.
    expect(w({ growthRate: 0.03 })).toContain('2026 price')
    expect(purchaseWords({ ...CAR, growthRate: 0.03 }, 2032)).toBe('$40,000 once, in 2031')
  })
  it('a repeat a moved plan has part of behind it counts only the payments still to come', () => {
    const w = (over: Partial<PurchaseRecord>, first: number) => purchaseWords({ ...CAR, year: 2026, ...over }, first)
    // Every 6 years through 2044: 2026, 2032, 2038, 2044. In a 2027 plan the first is past.
    expect(w({ everyYears: 6, throughYear: 2044 }, 2026)).toBe(slots.bpLineEveryTimes('40,000', 6, 4, 2044))
    expect(w({ everyYears: 6, throughYear: 2044 }, 2027)).toBe(slots.bpLineEveryTimes('40,000', 6, 3, 2044))
    expect(w({ everyYears: 6 }, 2027)).toBe(slots.bpLineEveryFrom('40,000', 6, 2032))
    expect(w({ everyYears: 1, throughYear: 2028 }, 2027)).toBe(slots.bpLineSpan('40,000', 2, 2028))
    expect(w({ everyYears: 6, throughYear: 2032 }, 2027), 'one left').toBe('$40,000 once, in 2032')
    expect(w({ everyYears: 6, throughYear: 2032 }, 2040), 'none left: the years he entered').toBe(slots.bpLineEveryTimes('40,000', 6, 2, 2032))
  })
  it('the drawer reads back a repeat’s years from the plan’s first, and says when a purchase is never charged', () => {
    const lines = (over: Partial<PurchaseForm>) => purchaseReadBacks(PLAN, purchaseCandidate({ ...FULL, ...over }, 'car'))
    expect(lines({})).toEqual([])
    expect(lines({ year: 2020, everyYears: 8, throughYear: 2036 })).toEqual(['Charged in 2028 and 2036.'])
    expect(lines({ year: START - 1 })).toEqual([slots.purchaseBeforePlan(START)])
    expect(lines({ change: 'same' })[0]).toMatch(/^That’s slower than prices rise in your plan\. In 2031, it costs about \$/)
  })
})
