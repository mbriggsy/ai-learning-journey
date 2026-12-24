/**
 * Higher premiums (Stress Test, 2026-12-24): `SimulationParams.medicarePremiumFactor` multiplies the Medicare premium and
 * the income surcharge the engine prices itself.
 *
 * The expected figures are BY HAND from CMS's 2026 fact sheet ("2026 Medicare Parts A & B Premiums and Deductibles",
 * released 2025-11-14): Part B $202.90 a month; the first surcharge step $81.20 for Part B and $14.50 for Part D. Never
 * through the engine's own schedule (DND 012).
 */
import { describe, expect, it } from 'vitest'
import { medicareChargeForYear, overlayYearContext, type MedicareChargeInputs } from '@engine/taxOverlay'
import { irmaa } from '@engine/constants'
import { boundPartBPricingSchedule } from '@engine/healthOverlay'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { SimulationParams } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const F = 1.2
const household = { owner: { birthYear: 1959 }, spouse: { birthYear: 1959 }, filing: 'mfj', startCalendarYear: 2026 } as MedicareChargeInputs['household']

/** Both 67 in 2026, billed on `magi`, with the year's price bound by the caller or by the function itself. */
const bill = (magi: number, premiumFactor: number | undefined, bound: boolean) =>
  medicareChargeForYear({
    household,
    householdYears: [],
    t: 0,
    priceShift: 0,
    year: overlayYearContext(household, [], 0, 0, undefined),
    irmaaMagiHistory: [],
    irmaaMagiSeed: [magi, magi],
    irmaaMagiOverride: [],
    bridgeYearMask: [],
    premiumFactor,
    ...(bound ? { partBPricing: boundPartBPricingSchedule(2026, 3, 0, premiumFactor) } : {}),
  })

describe('one Medicare year by hand, 2026, a couple both enrolled', () => {
  for (const bound of [true, false]) {
    it(`${bound ? 'the run’s own schedule' : 'the one-year binding (the money picture’s path)'}: the premium and the surcharge at 20% more`, () => {
      const base = (20_290 / 100) * 12 * 2 // $4,869.60, the premium in cents
      const surcharge = (81.2 + 14.5) * 12 * 2 // $2,296.80
      expect(bill(60_000, undefined, bound).cost).toBeCloseTo(base, 6)
      expect(bill(60_000, F, bound).cost).toBeCloseTo(5_843.52, 6)
      expect(bill(240_000, undefined, bound).cost).toBeCloseTo(base + surcharge, 6)
      const dear = bill(240_000, F, bound)
      expect(dear.cost).toBeCloseTo(8_599.68, 6)
      expect(dear.surcharge).toBeCloseTo(2_756.16, 6)
      // The income lines never move: income at the first line ($218,000 for a couple) still pays no surcharge.
      expect(bill(irmaa.value.tiers[0]!.mfjMagiThreshold, F, bound).surcharge).toBe(0)
    })
  }
})

describe('simulate and validateParams', () => {
  const plan = buildSpineParams(DEV_SEEDS.retired)!

  it('every billed year of a run, and every year after its money ran out, carries the factor', () => {
    const rows = (p: SimulationParams) => {
      const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
      if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
      return o.distribution
    }
    const plain = rows(plan).ledgerRows!
    const dear = rows({ ...plan, medicarePremiumFactor: F }).ledgerRows!
    const billed = plain.filter((r) => r.premiums.medicare > 0 && r.premiums.irmaaSurcharge === 0)
    expect(billed.length, '[non-vacuity] Medicare years').toBeGreaterThan(5)
    for (const r of billed) {
      const d = dear.find((x) => x.t === r.t)!
      if (d.ranOut || d.premiums.irmaaSurcharge > 0) continue
      expect(d.premiums.medicare, `t ${r.t}`).toBeCloseTo(r.premiums.medicare * F, 6)
    }
    // A plan spending four times as much runs out: the years after it, priced on their own path, bill the same way.
    const poor = { ...plan, annualSpendingReal: plan.annualSpendingReal * 4, budget: undefined } as SimulationParams
    const after = (p: SimulationParams) => {
      const read = rows(p).ledgerAfterRunOut
      if (read === undefined || 'unread' in read) throw new Error('[test setup] no years after the run-out')
      return new Map(read.years.flatMap((y) => (y.kind === 'retired' ? [[y.t, y.premiums] as const] : [])))
    }
    const [was, now] = [after(poor), after({ ...poor, medicarePremiumFactor: F })]
    const both = [...was].filter(([t, y]) => y.medicare > 0 && y.irmaaSurcharge === 0 && now.has(t))
    expect(both.length, '[non-vacuity] years after the run-out').toBeGreaterThan(5)
    for (const [t, y] of both) expect(now.get(t)!.medicare, `after, t ${t}`).toBeCloseTo(y.medicare * F, 6)
  })

  it('refuses each malformed factor by name', () => {
    const refused = (f: number, over: Partial<SimulationParams> = {}) => validateParams({ ...plan, medicarePremiumFactor: f, ...over })
    expect(refused(Number.NaN)).toBe('medicarePremiumFactor must be finite')
    expect(refused(1)).toBe('medicarePremiumFactor must be above 1 (absent when no premium stress is chosen: one OFF shape)')
    expect(refused(0.8)).toBe('medicarePremiumFactor must be above 1 (absent when no premium stress is chosen: one OFF shape)')
    expect(refused(F, { overlay: { ...plan.overlay!, healthcareEnabled: false } })).toBe('medicarePremiumFactor needs the health overlay on (a run without it charges no Medicare premium to raise)')
    expect(refused(2)).toBeNull()
  })
})
