import { describe, expect, it } from 'vitest'
import { encodeIfFaithful, fromJsonSafe, same, toJsonSafe } from '../fitEngineCache'

// The fit harness's answer cache may show a page an answer it did not compute itself, so the one thing it must never
// do is keep an answer that comes back different. These pin that guard (src/store/fitEngineCache.ts).
describe('the fit engine cache keeps only an answer that comes back identical', () => {
  const answer = {
    kind: 'date-search',
    outcome: {
      kind: 'dates',
      floor: { year: 2031, odds: 0.8125, gap: NaN, top: Infinity, low: -Infinity, drift: -0, note: undefined },
      lifestyle: { years: [2031, 2032, 2033], nested: [[1, 2], { a: null, b: false, c: 'x' }] },
      tier: 'final',
    },
  }

  it('round-trips NaN, ±Infinity, -0, an undefined-valued key and key order exactly', () => {
    const saved = encodeIfFaithful(answer)
    expect(saved).not.toBeNull()
    const back = fromJsonSafe(JSON.parse(saved as string)) as typeof answer
    expect(same(back, answer)).toBe(true)
    expect(Object.is(back.outcome.floor.drift, -0)).toBe(true)
    expect(Number.isNaN(back.outcome.floor.gap)).toBe(true)
    expect('note' in back.outcome.floor).toBe(true)
  })

  it('tells apart what JSON would blur: -0 from 0, an undefined key from an absent one, key order, sparse arrays', () => {
    expect(same(NaN, NaN)).toBe(true)
    expect(same(0, -0)).toBe(false)
    expect(same({ a: undefined }, {})).toBe(false)
    expect(same({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(same([1, , 3], [1, undefined, 3])).toBe(false)
    expect(same([1, 2], [1, 2, 3])).toBe(false)
    expect(same({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] })).toBe(false)
  })

  it('refuses an answer whose saved form would come back changed (a planted faulty loader)', () => {
    const bending = (s: string) => {
      const x = fromJsonSafe(JSON.parse(s)) as typeof answer
      x.outcome.floor.odds = 0.8126
      return x
    }
    expect(encodeIfFaithful(answer, bending)).toBeNull()
  })

  it('refuses what it cannot save faithfully: a Map, a Date, a class instance, a string that looks like its tag', () => {
    expect(encodeIfFaithful({ m: new Map([[1, 2]]) })).toBeNull()
    expect(encodeIfFaithful({ d: new Date(0) })).toBeNull()
    expect(encodeIfFaithful({ c: new (class Point {})() })).toBeNull()
    expect(encodeIfFaithful({ s: '\u0000fit\u0000NaN' })).toBeNull()
    expect(() => toJsonSafe(new Uint8Array(2))).toThrow()
  })
})
