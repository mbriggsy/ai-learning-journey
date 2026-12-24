import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { productionMarket } from '../methodology'
import { RATE_LIMITS } from '../rateLimits'

/** Each limit worked out again from the committed snapshot of the source file (`damodaran-snapshot`), never from the module
 *  the app reads. */
interface Row { readonly year: number; readonly stock: number; readonly tbond10: number; readonly inflation: number }
const ROWS = JSON.parse(readFileSync(new URL('../damodaran-snapshot/damodaran-extract.json', import.meta.url), 'utf8')) as Row[]
const real = (r: Row, nominal: number) => (1 + nominal) / (1 + r.inflation) - 1

function runsOf(years: number, figure: (r: Row) => number) {
  const runs = []
  for (let i = 0; i + years <= ROWS.length; i++) {
    const span = ROWS.slice(i, i + years)
    runs.push({ from: span[0]!.year, to: span.at(-1)!.year, averaged: span.reduce((s, r) => s + figure(r), 0) / years })
  }
  runs.sort((a, b) => a.averaged - b.averaged)
  return { lowest: runs[0]!, highest: runs.at(-1)! }
}

const FIGURES = {
  stock: (r: Row) => real(r, r.stock),
  bond: (r: Row) => real(r, r.tbond10),
  inflation: (r: Row) => r.inflation,
} as const

describe('the limits on his own rates come from the committed history', () => {
  it('the file is every year from 1928 to 1995', () => {
    expect(ROWS.map((r) => r.year)).toEqual(Array.from({ length: 68 }, (_, i) => 1928 + i))
  })

  it.each([
    ['stock', 'lowest', 20],
    ['stock', 'highest', 30],
    ['bond', 'lowest', 30],
    ['bond', 'highest', 30],
    ['inflation', 'lowest', 30],
    ['inflation', 'highest', 30],
  ] as const)('%s, %s: the %i years it names, their average, and a limit rounded into the range', (kind, end, years) => {
    const found = runsOf(years, FIGURES[kind])[end]
    const limit = RATE_LIMITS[kind][end]
    expect([limit.from, limit.to]).toEqual([found.from, found.to])
    expect(limit.averaged).toBeCloseTo(found.averaged, 4)
    expect(limit.rate).toBe((end === 'lowest' ? Math.ceil : Math.floor)(found.averaged * 1000) / 1000)
  })

  it('the worst 30 years for stocks would refuse B9’s own figure, so the lowest is the worst 20', () => {
    const b9 = productionMarket.value
    expect(runsOf(30, FIGURES.stock).lowest.averaged).toBeGreaterThan(b9.stock.mean)
    for (const [kind, mean] of [['stock', b9.stock.mean], ['bond', b9.bond.mean], ['inflation', b9.inflation.mean]] as const) {
      expect(mean, kind).toBeGreaterThan(RATE_LIMITS[kind].lowest.rate)
      expect(mean, kind).toBeLessThan(RATE_LIMITS[kind].highest.rate)
    }
  })
})
