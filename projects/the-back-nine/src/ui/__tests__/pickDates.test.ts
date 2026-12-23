import { describe, expect, it } from 'vitest'
import type { DatePair } from '@intake/stopYears'
import { DEV_SEEDS } from '../devSeeds'
import { pickDateWords } from '../pickDates'

/** What the recommended strategy does to the year work stops. Every sentence is typed out, with the years counted by hand
 *  from the plan's first year. */
describe('pickDateWords', () => {
  const together = { ...DEV_SEEDS.date, startCalendarYear: 2026 }
  const still = (offset: number | null): DatePair => ({ plan: offset, pick: offset })
  const words = (headline: DatePair, full = headline, essentials = still(2), draft = together, converts = false) => pickDateWords({ kind: 'checked', pairs: { headline, full, essentials } }, draft, converts)

  it('names the year when it stands, and both years when it moves either way', () => {
    expect(words(still(6))).toBe('With this strategy, you still stop working in 2032.')
    expect(words({ plan: 6, pick: 7 })).toBe('With this strategy, you stop working in 2033. In your plan, you stop working in 2032.')
    expect(words({ plan: 6, pick: 5 })).toBe('With this strategy, you stop working in 2031. In your plan, you stop working in 2032.')
  })

  it('a strategy that converts says its Roth years stay put, only where the year moves', () => {
    expect(words({ plan: 6, pick: 7 }, undefined, undefined, together, true)).toBe('With this strategy, you stop working in 2033. In your plan, you stop working in 2032. The Roth conversions keep their years.')
    expect(words(still(6), undefined, undefined, together, true)).toBe('With this strategy, you still stop working in 2032.')
  })

  it('says when a date is found, lost, or still missing', () => {
    expect(words({ plan: null, pick: 9 })).toBe('With this strategy, you stop working in 2035. B9 found no date for your plan.')
    expect(words({ plan: 6, pick: null })).toBe('With this strategy, B9 found no date for you. In your plan, you stop working in 2032.')
    expect(words(still(null), still(null), still(null))).toBe('With this strategy, B9 still found no date for you.')
  })

  it('the year stands still and a date under it moves: that one is named too', () => {
    expect(words(still(6), still(6), { plan: 2, pick: 3 })).toBe('With this strategy, you still stop working in 2032. The date for the essentials alone moves from 2028 to 2029.')
    expect(words(still(6), still(6), { plan: 2, pick: null })).toBe('With this strategy, you still stop working in 2032. The date for the essentials alone is lost: your plan has 2028.')
    expect(words(still(4), { plan: null, pick: 8 }, still(4))).toBe('With this strategy, you still stop working in 2030. The date for your full spending is now found, in 2034.')
  })

  it('two stops: the year is the first of them', () => {
    expect(words(still(3), still(3), still(3), { ...DEV_SEEDS.datetwostops, startCalendarYear: 2026 })).toBe('With this strategy, the first of you still stops working in 2029.')
  })

  it('read with a spending style, the style is named: its year is not the one the figures stop work in', () => {
    expect(pickDateWords({ kind: 'checked', pairs: { headline: still(7), full: still(9), essentials: still(2) }, rule: 'Guardrails' }, together, true)).toBe('With this strategy and your Guardrails, you still stop working in 2033.')
  })

  it('a check in flight, and none at all', () => {
    expect(pickDateWords({ kind: 'checking' }, together, true)).toBe('B9 is checking whether this strategy moves the year you stop working.')
    expect(pickDateWords({ kind: 'unchecked' }, together, true)).toBe('B9 hasn’t checked whether this strategy moves the year you stop working. When you apply it, B9 works that year out again.')
  })
})
