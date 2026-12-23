import { describe, it, expect } from 'vitest'
import { stepYear, runDecumulation, totalValue, type PortfolioState } from '@engine/decumulation'
import { NEVER_DEPLETED } from '@shared/model'

describe('stepYear — the pinned per-year order (withdraw → rebalance → return)', () => {
  it('applies the three operations in the contracted order', () => {
    // total 1000, withdraw 40 → 960, rebalance 50/50 → 480/480, apply +20%/0% →
    // stock 576, bond 480, total 1056.
    const s: PortfolioState = { stock: 500, bond: 500 }
    const r = stepYear(s, 0.2, 0.0, 40, 0.5)
    expect(r.depleted).toBe(false)
    expect(r.state.stock).toBeCloseTo(576, 9)
    expect(r.state.bond).toBeCloseTo(480, 9)
    expect(totalValue(r.state)).toBeCloseTo(1056, 9)
  })

  it('depletes (balances → 0) when the withdrawal exceeds the portfolio', () => {
    const r = stepYear({ stock: 30, bond: 0 }, 0.5, 0.5, 40, 1)
    expect(r.depleted).toBe(true)
    expect(totalValue(r.state)).toBe(0)
  })
})

describe('runDecumulation — mechanical golden (hand-derived, DND/012-clean)', () => {
  it('single-asset path reproduces the hand-computed terminal', () => {
    // P0=1000, 100% stock, W=40 flat, returns [+10%, −5%, 0%, +10%]:
    //   Y0 (1000−40)·1.10 = 1056.0
    //   Y1 (1056−40)·0.95 =  965.2
    //   Y2 ( 965.2−40)·1.00 = 925.2
    //   Y3 ( 925.2−40)·1.10 = 973.72   ← terminal (computed by hand, not the engine)
    const res = runDecumulation(
      { stock: 1000, bond: 0 },
      [0.1, -0.05, 0, 0.1],
      [0, 0, 0, 0],
      [40, 40, 40, 40],
      1,
    )
    expect(res.depletionYear).toBe(NEVER_DEPLETED)
    expect(res.terminalReal).toBeCloseTo(973.72, 6)
  })

  it('two-asset rebalanced path reproduces the hand-computed terminal', () => {
    // P0=1000, 50/50, W=40 flat. realStock [+20%, −10%], realBond [0%, +10%]:
    //   Y0: 1000−40=960 → 480/480 → 576/480 → total 1056
    //   Y1: 1056−40=1016 → 508/508 → 457.2/558.8 → total 1016.0  ← hand terminal
    const res = runDecumulation(
      { stock: 500, bond: 500 },
      [0.2, -0.1],
      [0.0, 0.1],
      [40, 40],
      0.5,
    )
    expect(res.depletionYear).toBe(NEVER_DEPLETED)
    expect(res.terminalReal).toBeCloseTo(1016.0, 6)
  })

  it('is byte-stable: the same inputs reproduce the identical terminal (same engine)', () => {
    const args = [
      { stock: 500, bond: 500 } as PortfolioState,
      [0.2, -0.1, 0.05],
      [0.0, 0.1, 0.02],
      [40, 40, 40],
      0.5,
    ] as const
    const a = runDecumulation(...args)
    const b = runDecumulation(...args)
    expect(a.terminalReal).toBe(b.terminalReal) // exact equality, not close-to
  })

  it('records the absolute depletion year and stops drawing after it', () => {
    // P0=100, 100% stock, 0% returns, W=50: Y0 100−50=50; Y1 50−50=0 → deplete at t=1.
    const res = runDecumulation({ stock: 100, bond: 0 }, [0, 0, 0], [0, 0, 0], [50, 50, 50], 1)
    expect(res.depletionYear).toBe(1)
    expect(res.terminalReal).toBe(0)
  })
})

describe('the C2 contribution credit — stepYear is the ONE crediting owner (§2)', () => {
  it('credits END-OF-YEAR: the contribution earns NO growth in its arrival year, and the growth-only total excludes it', () => {
    // total 1000, withdraw 40 → 960, rebalance 50/50 → 480/480, grow +20%/0% → 576/480
    // (growth-only 1056), THEN credit 100 split at the target weight → 626/530, total 1156.
    // Hand-derived (DND/012): the start-of-year mirror would have grown the 100 — 1156 < the
    // mirror's (960+100 rebalanced and grown) 1166, proving the conservative convention.
    const r = stepYear({ stock: 500, bond: 500 }, 0.2, 0.0, 40, 0.5, 100)
    expect(r.depleted).toBe(false)
    expect(r.growthOnlyTotal).toBeCloseTo(1056, 9)
    expect(r.state.stock).toBeCloseTo(626, 9) // 576 + 100·0.5
    expect(r.state.bond).toBeCloseTo(530, 9) // 480 + 100·0.5
    expect(totalValue(r.state)).toBeCloseTo(1156, 9)
    // The start-of-year-credited mirror (the WRONG, optimistic convention): (960+100)·blended
    // +20%/0% at 50/50 = 1060·1.1 = 1166 — the engine's 1156 sits strictly BELOW it (§2d).
    expect(totalValue(r.state)).toBeLessThan(1166)
  })

  it('contribution = 0 (and the absent argument) are byte-identical to the pre-C2 step', () => {
    const s: PortfolioState = { stock: 500, bond: 500 }
    const absent = stepYear(s, 0.2, 0.0, 40, 0.5)
    const zero = stepYear(s, 0.2, 0.0, 40, 0.5, 0)
    expect(zero.state.stock).toBe(absent.state.stock) // exact, not close-to
    expect(zero.state.bond).toBe(absent.state.bond)
    // The growth-only total IS the state total when nothing is credited (the §2c scale anchor).
    expect(absent.growthOnlyTotal).toBe(totalValue(absent.state))
  })

  it('a DEPLETED year forfeits the arrival-year contribution (the defined conservative outcome)', () => {
    // Withdrawal 40 > total 30 → depleted; the 100 contribution is NOT credited (the path
    // forfeits it — pessimistic-only, never optimistic; C2 §2).
    const r = stepYear({ stock: 30, bond: 0 }, 0.5, 0.5, 40, 1, 100)
    expect(r.depleted).toBe(true)
    expect(totalValue(r.state)).toBe(0)
    expect(r.growthOnlyTotal).toBe(0)
  })

  it('runDecumulation: the externally-derived two-year projection (end-of-year crediting, DND/012)', () => {
    // P0=1000, 100% stock, W=0, returns [+10%, 0%], contributions [100, 100]. Hand-compounded:
    //   Y0: 1000·1.10 = 1100, +100 → 1200   (the contribution earned NO year-0 growth)
    //   Y1: 1200·1.00 = 1200, +100 → 1300   ← terminal (derived by hand + the independent
    //       derivation panel, never via the engine's own formula).
    const res = runDecumulation({ stock: 1000, bond: 0 }, [0.1, 0], [0, 0], [0, 0], 1, [100, 100])
    expect(res.depletionYear).toBe(NEVER_DEPLETED)
    expect(res.terminalReal).toBeCloseTo(1300, 9)
  })

  it('runDecumulation: the contribution stream is AUXILIARY — a short/absent tail is a $0 year, never the end of data', () => {
    // Same fixture, contributions only [100]: Y0 → 1200; Y1 grows 0% + nothing → 1200. The
    // withdrawals array (length 2) alone governs the horizon.
    const short = runDecumulation({ stock: 1000, bond: 0 }, [0.1, 0], [0, 0], [0, 0], 1, [100])
    expect(short.terminalReal).toBeCloseTo(1200, 9)
    // And ABSENT ⇒ byte-identical to the pre-C2 path (exact equality, the reduce-to-spine seam).
    const absent = runDecumulation({ stock: 1000, bond: 0 }, [0.1, 0], [0, 0], [40, 40], 1)
    const zeros = runDecumulation({ stock: 1000, bond: 0 }, [0.1, 0], [0, 0], [40, 40], 1, [0, 0])
    expect(zeros.terminalReal).toBe(absent.terminalReal)
    expect(zeros.depletionYear).toBe(absent.depletionYear)
  })
})

describe('a mix that shifts: a printed glidepath from outside the engine (DND 012)', () => {
  // Early Retirement Now, Safe Withdrawal Rate Series Part 20 (2017-09-20), its two printed ten-year tables. $1,000,000;
  // $35,000 taken at the start of year 0, growing 2% a year; re-split to the year's share right after the withdrawal;
  // then the year's returns. The share climbs two points a year from 70% to 88%, so a list read one year off misses every
  // total. The control holds 80%. "Bear last" is the same returns reversed.
  const SHARES = [0.7, 0.72, 0.74, 0.76, 0.78, 0.8, 0.82, 0.84, 0.86, 0.88]
  const STOCKS = [-0.3, -0.05, 0.2, 0.15, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]
  const BONDS = [0.08, 0.05, -0.01, 0.01, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02]
  const DRAWS = STOCKS.map((_, t) => 35_000 * 1.02 ** t)
  const run = (stocks: readonly number[], bonds: readonly number[], w0: number, byYear?: readonly number[]) => {
    const out: number[] = []
    runDecumulation({ stock: w0 * 1_000_000, bond: (1 - w0) * 1_000_000 }, stocks, bonds, DRAWS, w0, undefined, out, undefined, undefined, byYear)
    return out.map((v) => Math.round(v))
  }
  const last = (xs: readonly number[]) => [...xs].reverse()

  it('the path, bear first and bear last', () => {
    expect(run(STOCKS, BONDS, 0.7, SHARES)).toEqual([785_510, 733_314, 798_229, 849_678, 878_684, 910_605, 945_763, 984_524, 1_027_300, 1_074_558])
    expect(run(last(STOCKS), last(BONDS), 0.7, SHARES)).toEqual([1_038_340, 1_080_445, 1_126_718, 1_177_614, 1_233_642, 1_295_379, 1_412_708, 1_600_888, 1_503_725, 1_089_990])
  })

  it('the fixed 80% beside it, with no list and with a flat one', () => {
    const first = [748_840, 691_746, 758_874, 809_783, 836_738, 865_135, 895_079, 926_685, 960_074, 995_378]
    const lastTotals = [1_046_060, 1_095_230, 1_147_757, 1_203_906, 1_263_967, 1_328_251, 1_446_073, 1_627_997, 1_539_379, 1_162_099]
    for (const flat of [undefined, SHARES.map(() => 0.8)]) {
      expect(run(STOCKS, BONDS, 0.8, flat)).toEqual(first)
      expect(run(last(STOCKS), last(BONDS), 0.8, flat)).toEqual(lastTotals)
    }
  })

  it('a list shorter than the run is refused, never read as a share', () => {
    expect(() => run(STOCKS, BONDS, 0.7, SHARES.slice(0, 9))).toThrow('stockWeightByYear holds 9 years')
  })
})
