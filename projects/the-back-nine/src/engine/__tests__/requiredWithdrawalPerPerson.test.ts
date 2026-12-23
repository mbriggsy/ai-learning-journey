/**
 * What leaves a couple's pre-tax accounts is what the year taxes, and never less than each person's own required
 * withdrawal.
 *
 * Each person must take their own required withdrawal from their own accounts (IRS Publication 590-B: each owner figures it
 * on their own balance and age), and every dollar out of a pre-tax account is ordinary income. So in each year the dollars
 * that left are the larger of the two: what the year needed from pre-tax, and the couple's required withdrawals together.
 *
 * WHERE THE EXPECTED FIGURES COME FROM: worked by hand from Publication 590-B's Uniform Lifetime Table (Appendix B, Table
 * III, read at irs.gov 2026-12-23), typed below and never read from the engine's constant. Each couple is 10 years apart, so
 * that table is the right one. Every return is zero, so a balance moves only by what leaves it. Made-up couples.
 */
import { describe, expect, it } from 'vitest'
import { runTaxAwareDecumulation, type TaxOverlayConfig } from '@engine/taxOverlay'
import type { LedgerLoopRow } from '@shared/model'

/** Publication 590-B, Table III. */
const TABLE_III: Readonly<Record<number, number>> = { 75: 24.6, 76: 23.7, 77: 22.9, 85: 16.0, 86: 15.2, 87: 14.4 }
/** A tenth of a cent. */
const GRAIN = 3
const YEARS = 3

/** Pre-tax first, so the whole need is a pre-tax draw. The income Medicare reads is the year's adjusted gross income, and
 *  this couple has none but the pre-tax money: no Social Security, and a brokerage account at cost with no yield. */
const rowsOf = (born: readonly [number, number], pretax: readonly [number, number], spend: number): readonly LedgerLoopRow[] => {
  const config: TaxOverlayConfig = {
    taxEnabled: true,
    rmdEnabled: true,
    household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: born[0] }, spouse: { birthYear: born[1] } },
  }
  const zeros = Array.from({ length: YEARS }, () => 0)
  const rows: LedgerLoopRow[] = []
  runTaxAwareDecumulation({ taxable: 100_000, pretax: pretax[0] + pretax[1], roth: 0 }, zeros, zeros, zeros.map(() => spend), 0.5, 'pre-tax-first', config, {
    initialPretaxByPerson: pretax,
    initialTaxableBasis: 100_000,
    healthcareEnabled: true,
    irmaaMagiSeed: [80_000, 80_000],
    ledgerOut: rows,
  })
  expect(rows).toHaveLength(YEARS)
  return rows
}
/** Dollars that left each person's pre-tax account: with zero returns and no deposits, the fall in the balance. */
const leftByPerson = (r: LedgerLoopRow): readonly number[] => r.pretaxStartByPerson!.map((start, i) => start - r.pretaxEndByPerson![i]!)
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)

/** Every year: what left is what was taxed, the row's own two parts say the same, and the shares add up to the draw. */
const expectTaxedInFull = (rows: readonly LedgerLoopRow[]) => {
  for (const r of rows) {
    const left = sum(leftByPerson(r))
    expect(left, `year ${r.t}: left against taxed`).toBeCloseTo(r.irmaaIncome!, GRAIN)
    expect(r.draw.pretax + r.rmdToTaxable, `year ${r.t}: the row's parts`).toBeCloseTo(left, GRAIN)
    expect(sum(r.pretaxDrawByPerson!), `year ${r.t}: each person's share of the draw`).toBeCloseTo(r.draw.pretax, GRAIN)
  }
}

describe('a couple with unequal pre-tax balances: what leaves pre-tax is what is taxed', () => {
  it('one past the required age, the need below the required withdrawal: only that person’s account moves', () => {
    // Alex is 75 with $600,000; Sam is 65 with $1,200,000 and no required withdrawal.
    //   2026: 600,000 / 24.6 = 24,390.24 · 2027: 575,609.76 / 23.7 = 24,287.33 · 2028: 551,322.42 / 22.9 = 24,075.21
    const rows = rowsOf([1951, 1961], [600_000, 1_200_000], 12_000)
    let alex = 600_000
    for (const r of rows) {
      const required = alex / TABLE_III[75 + r.t]!
      expect(r.draw.pretax, 'premise: the required withdrawal binds').toBeLessThan(required)
      expect(leftByPerson(r)[0], `year ${r.t}: Alex`).toBeCloseTo(required, GRAIN)
      expect(leftByPerson(r)[1], `year ${r.t}: Sam`).toBeCloseTo(0, GRAIN)
      expect(r.irmaaIncome, `year ${r.t}: taxed`).toBeCloseTo(required, GRAIN)
      alex -= required
    }
    expectTaxedInFull(rows)
  })

  it('both past the required age, the need just below the two together: each takes exactly their own', () => {
    // Alex is 85 with $600,000, Sam 75 with $1,200,000.
    //   2026: 600,000 / 16.0 = 37,500.00 and 1,200,000 / 24.6 = 48,780.49, together 86,280.49
    const rows = rowsOf([1941, 1951], [600_000, 1_200_000], 72_000)
    let alex = 600_000
    let sam = 1_200_000
    for (const r of rows) {
      const his = alex / TABLE_III[85 + r.t]!
      const hers = sam / TABLE_III[75 + r.t]!
      expect(r.draw.pretax, 'premise: the required withdrawals bind').toBeLessThan(his + hers)
      expect(leftByPerson(r)[0], `year ${r.t}: Alex`).toBeCloseTo(his, GRAIN)
      expect(leftByPerson(r)[1], `year ${r.t}: Sam`).toBeCloseTo(hers, GRAIN)
      expect(r.irmaaIncome, `year ${r.t}: taxed`).toBeCloseTo(his + hers, GRAIN)
      alex -= his
      sam -= hers
    }
    expectTaxedInFull(rows)
  })

  it('a need above the required withdrawal: the draw covers it, and nothing more leaves', () => {
    // Alex's share of the need by balance alone is a third of it, below Alex's required 24,390.24.
    const rows = rowsOf([1951, 1961], [600_000, 1_200_000], 50_000)
    expect(rows[0]!.draw.pretax).toBeGreaterThan(600_000 / TABLE_III[75]!)
    expect(rows[0]!.draw.pretax / 3, 'premise: a split by balance falls short').toBeLessThan(600_000 / TABLE_III[75]!)
    // 2026: Alex's 24,390.24 first, then the rest by what each has left: 575,609.76 for Alex, 1,200,000 for Sam.
    const first = 600_000 / TABLE_III[75]!
    const rest = rows[0]!.draw.pretax - first
    expect(leftByPerson(rows[0]!)[0], '2026: Alex').toBeCloseTo(first + (rest * 575_609.7561) / 1_775_609.7561, GRAIN)
    expect(leftByPerson(rows[0]!)[1], '2026: Sam').toBeCloseTo((rest * 1_200_000) / 1_775_609.7561, GRAIN)
    for (const r of rows) {
      expect(leftByPerson(r)[0]!, `year ${r.t}: Alex takes at least their own`).toBeGreaterThan(r.pretaxStartByPerson![0]! / TABLE_III[75 + r.t]! - 0.001)
      expect(r.rmdToTaxable, `year ${r.t}: nothing left over`).toBeCloseTo(0, GRAIN)
    }
    expectTaxedInFull(rows)
  })
})
