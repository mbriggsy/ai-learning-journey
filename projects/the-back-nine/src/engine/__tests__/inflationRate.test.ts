/**
 * His own inflation on the price path (`SimulationParams.inflationRate`): it replaces the Trustees' rate in every calendar
 * year after the plan's first, and a stress's points go on top. Every expected figure is the closed form by `Math.pow` over
 * the statute's dollars (DND 012), never the engine's running product.
 */
import { describe, expect, it } from 'vitest'
import { ENGINE_MAX_INFLATION_RATE, ENGINE_MIN_INFLATION_RATE } from '@engine/engineDomain'
import { cpiGrowth, cumulativePriceIndex, priceShiftFor, withoutPoints } from '@engine/priceIndex'
import { priceShiftOfRun, validateParams } from '@engine/simulate'
import { taxableSocialSecurity } from '@engine/taxCore'
import type { SimulationParams } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const BUILT = 2026
const his = (rate: number, points?: number) => priceShiftFor(points, BUILT, rate)

describe('the price path at his rate', () => {
  it('below and above the law’s path: every year after the plan’s first compounds at his rate alone', () => {
    for (const rate of [0.018, 0.024, 0.054]) {
      expect(cumulativePriceIndex(BUILT, his(rate))).toBe(1)
      for (const n of [1, 9, 10, 40]) expect(cumulativePriceIndex(BUILT + n, his(rate)), `${rate}, ${n} years`).toBeCloseTo(Math.pow(1 + rate, n), 10)
    }
  })

  it('a stress’s points go on top, and a line at its own rate sheds them and keeps his', () => {
    expect(cumulativePriceIndex(BUILT + 10, his(0.018, 0.01))).toBeCloseTo(Math.pow(1.028, 10), 10)
    expect(withoutPoints(his(0.018, 0.01))).toBe(his(0.018))
    expect(withoutPoints(priceShiftFor(0.01, BUILT, undefined)), 'no rate of his own: the law’s path, as before').toBe(0)
  })

  it('a plan built later starts at its own year, and the step into that year stays as sourced', () => {
    const later = priceShiftFor(undefined, 2029, 0.05)
    expect(cumulativePriceIndex(2029, later)).toBe(1)
    expect(cumulativePriceIndex(2031, later)).toBeCloseTo(1.05 * 1.05, 12)
    expect(cpiGrowth(2028, 2029, later)).toBe(cpiGrowth(2028, 2029, 0))
  })

  it('one shared value per rate, so the memos keyed on it never cross', () => {
    expect(his(0.02)).toBe(his(0.02))
    expect(his(0.02)).not.toBe(his(0.03))
    expect(priceShiftFor(undefined, BUILT, undefined)).toBe(0)
  })

  it('a frozen tax line, 26 U.S.C. §86’s $32,000 and $44,000, ten years on at 5%', () => {
    // Prices are 1.05^10 = 1.628895 times 2026's, so the lines are $19,645.22 and $27,012.18 in 2026's dollars. A $30,000
    // benefit with $40,000 of other income: provisional income 55,000. The most of 50% x (27,012.18 - 19,645.22) = 3,683.48
    // plus 85% x (55,000 - 27,012.18) = 23,789.65 is 27,473.13, capped at 85% x 30,000 = 25,500.
    expect(taxableSocialSecurity(40_000, 30_000, 'mfj', BUILT + 10, his(0.05))).toBeCloseTo(25_500, 6)
    // With $20,000 of other income: provisional 35,000, so 3,683.48 + 85% x 7,987.82 = 6,789.65 is 10,473.12.
    expect(taxableSocialSecurity(20_000, 30_000, 'mfj', BUILT + 10, his(0.05))).toBeCloseTo(10_473.12, 1)
    // At 1.8% the lines are $26,771.47 and $36,810.77: 35,000 sits between them, so 50% x 8,228.53 = 4,114.27.
    expect(taxableSocialSecurity(20_000, 30_000, 'mfj', BUILT + 10, his(0.018))).toBeCloseTo(4_114.27, 1)
  })
})

describe('what a run refuses', () => {
  const base = buildSpineParams(DEV_SEEDS.retired)!
  const at = (rate: number, over: Partial<SimulationParams> = {}): SimulationParams => ({ ...base, market: { ...base.market, inflation: { ...base.market.inflation, mean: rate } }, inflationRate: rate, ...over })

  it('takes both ends, and refuses past them, a figure that isn’t the market’s own, and a run that prices no tax', () => {
    for (const rate of [ENGINE_MIN_INFLATION_RATE, 0.025, ENGINE_MAX_INFLATION_RATE]) expect(validateParams(at(rate)), String(rate)).toBeNull()
    expect(validateParams(at(0.009))).toContain('inflationRate is outside')
    expect(validateParams(at(0.061))).toContain('inflationRate is outside')
    expect(validateParams(at(Number.NaN))).toContain('inflationRate must be finite')
    expect(validateParams(at(0.025, { market: base.market }))).toContain('one figure sets both')
    const { overlay: _overlay, ...blind } = at(0.025)
    expect(validateParams(blind)).toContain('inflationRate needs the tax overlay')
    expect(() => priceShiftOfRun(blind)).toThrow('need the tax overlay')
    expect(priceShiftOfRun(at(0.025))).toBe(priceShiftFor(undefined, base.overlay!.startCalendarYear, 0.025))
  })
})
