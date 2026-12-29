/**
 * The plan as entered's one owner (map gap 9; `docs/plans/features/reacting-spending-build-spec.md`, KTD10): params with
 * a spending rule come back with no `spendingRule` key and every other key untouched; params without one come back as
 * they came. Each caller that must run the plan as entered is proven to strip at the caller itself (the solve's base,
 * the spend solve, the date sweep's band re-run, a copy's runs, the conversion counter): `src/engine/__tests__/
 * spendingRuleTrack.test.ts` and `src/ui/__tests__/planAsEnteredStrips.test.ts`. This file proves the function alone.
 */
import { describe, expect, it } from 'vitest'
import { planAsEntered, type SimulationParams, type SpendingRule } from '@shared/model'

const RULE: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 40_000 }

/** Hand-built params: every required key, plus two optional ones (a loan series and the survivor medical lean), so
 *  "every other key untouched" is read over more than the required set. */
const BASE: SimulationParams = {
  initialPortfolio: 1_000_000,
  annualSpendingReal: 60_000,
  stockWeight: 0.6,
  people: [{ sex: 'female', currentAge: 66, birthYear: 1960, retirementAge: 65, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 }],
  survivorSpendingRatio: 0.75,
  survivorOopMedicalReal: 4_000,
  loanPaymentsReal: [12_000, 12_000, 0],
  drawdownPolicy: 'proportional',
  market: {
    stock: { mean: 0.05, stdDev: 0.16 },
    bond: { mean: 0.02, stdDev: 0.06 },
    inflation: { mean: 0.03, stdDev: 0 },
    stockBondCorrelation: 0.1,
    space: 'simple',
    returnsAreReal: true,
  },
  paths: 500,
  maxHorizonYears: 3,
  longevityMode: 'fixed-horizon',
}

describe('planAsEntered', () => {
  it('takes the rule key off and leaves every other key as it was, in value and in identity', () => {
    const ruled: SimulationParams = { ...BASE, spendingRule: RULE }
    const out = planAsEntered(ruled)
    expect('spendingRule' in out).toBe(false)
    expect(Object.keys(out).sort()).toEqual(Object.keys(BASE).sort())
    for (const key of Object.keys(BASE) as (keyof SimulationParams)[]) expect(out[key], key).toBe(BASE[key])
    // The params handed in are never written.
    expect(ruled.spendingRule).toBe(RULE)
  })

  it('takes the loan payoffs off with the rule, beside which alone intake writes them', () => {
    const out = planAsEntered({ ...BASE, spendingRule: RULE, loanPaymentsReal: [9, 9, 9], loanPayoffsReal: [0, 9, 0], loansPaidEarly: [{ loanId: 'a', at: 1, chargedReal: 9, usualReal: [0, 3, 3], owedReal: [0, 6, 3], creditReal: [0, 1, 1] }] })
    expect(out).toEqual({ ...BASE, loanPaymentsReal: [9, 9, 9] })
    expect('loanPayoffsReal' in out || 'loansPaidEarly' in out).toBe(false)
  })

  it('returns params that carry no rule as they came: the same object, byte for byte', () => {
    expect(planAsEntered(BASE)).toBe(BASE)
  })

  it('removes a rule key set to undefined too (the identity tool digests keys, KTD1)', () => {
    const neutral = { ...BASE, spendingRule: undefined } as SimulationParams
    const out = planAsEntered(neutral)
    expect('spendingRule' in out).toBe(false)
    expect(Object.keys(out).sort()).toEqual(Object.keys(BASE).sort())
  })
})
