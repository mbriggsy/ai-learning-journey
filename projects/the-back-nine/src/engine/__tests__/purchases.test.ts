/**
 * The purchases in the year loop (the spending-by-year build; `docs/plans/features/spending-by-year-build-spec.md`): one
 * series by sim year, `purchasesReal`, charged the loans' way. The working-year half is pinned in `workingYearCheck.test.ts`.
 * ORACLES: every expected dollar is the arithmetic in its comment (DND 012).
 */
import { describe, expect, it } from 'vitest'
import { cashTermsForYear, personOffsetsFor, survivorSpendingBasis, validateParams } from '@engine/simulate'
import type { MarketAssumptions, PersonInputs, SimulationParams } from '@shared/model'

const H = 30
const person = (over: Partial<PersonInputs> = {}): PersonInputs => ({
  sex: 'male', currentAge: 70, birthYear: 1956, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65, ...over,
})
const flatMoment = { mean: 0, stdDev: 0 }
const market: MarketAssumptions = { stock: flatMoment, bond: flatMoment, inflation: flatMoment, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true }
/** A $40,000 car in year 0 and a $10,000 trip in year 4. */
const SERIES: readonly number[] = Array.from({ length: H }, (_, t) => (t === 0 ? 40_000 : t === 4 ? 10_000 : 0))
const paramsWith = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 1_000_000,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [person(), person({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market,
  paths: 10,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  purchasesReal: SERIES,
  ...over,
})
const at = (t: number, params: SimulationParams, deaths: readonly number[] = [50, 50]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  return cashTermsForYear(t, params, offsets, deaths, higherClaimOffset)
}

describe('a year the run draws for charges the purchase on both tracks', () => {
  it('year 4: 40,000 + 10,000; the essentials carry it too; a year with none charges nothing', () => {
    const cash = at(4, paramsWith())
    expect([cash.spendingReal, cash.essentialsSpendingReal, cash.purchaseReal, cash.net, cash.netFloor]).toEqual([50_000, 50_000, 10_000, 50_000, 50_000])
    expect([at(5, paramsWith()).spendingReal, at(5, paramsWith()).purchaseReal]).toEqual([40_000, 0])
  })

  it('a death never shrinks it: 0.75 × 40,000 + 10,000 = 40,000', () => {
    expect(at(4, paramsWith(), [2, 50]).spendingReal).toBe(40_000)
  })

  it('beside a loan and a care cost in one year: 40,000 + 12,000 + 20,000 + 10,000 = 82,000', () => {
    const flat = (v: number) => new Array<number>(H).fill(v)
    const params = paramsWith({ loanPaymentsReal: flat(12_000), longTermCare: [{ years: 2, costByYearReal: flat(20_000) }, null] })
    const cash = at(4, params, [5, 50])
    expect([cash.loanReal, cash.careReal, cash.purchaseReal, cash.spendingReal]).toEqual([12_000, 20_000, 10_000, 82_000])
  })

  it('a spending style never sees it: the living spending and what a cut may take are the plan’s without it', () => {
    const rule = { style: 'guardrails', startingRate: 'calculated', holdFigureReal: 25_000 } as unknown as NonNullable<SimulationParams['spendingRule']>
    const withIt = at(4, paramsWith({ spendingRule: rule, oneOffPurchasesReal: SERIES })).spendingRuleTerms!
    // Living 40,000; 40,000 − 25,000 = 15,000 to cut; the need holds the purchase.
    expect(withIt).toEqual({ netUnclamped: 50_000, living: 40_000, cuttable: 15_000, oneOffs: 10_000 })
    expect('oneOffs' in at(4, paramsWith({ spendingRule: rule })).spendingRuleTerms!, 'one that comes every year is no one-off').toBe(false)
    expect('oneOffs' in at(5, paramsWith({ spendingRule: rule, oneOffPurchasesReal: SERIES })).spendingRuleTerms!).toBe(false)
  })
})

describe('what must not read it', () => {
  it('the survivor card’s basis: a car today is not a month of living', () => {
    const params = paramsWith()
    const { purchasesReal: _drop, ...without } = params
    const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
    expect(survivorSpendingBasis(params, offsets, higherClaimOffset, H)).toEqual(survivorSpendingBasis(without, offsets, higherClaimOffset, H))
  })
})

describe('a bad series is refused by its year', () => {
  it('a short list, a NaN and a negative', () => {
    const bad = (t: number, v: number) => SERIES.map((x, k) => (k === t ? v : x))
    expect(validateParams(paramsWith())).toBeNull()
    expect(validateParams(paramsWith({ purchasesReal: SERIES.slice(0, 7) }))).toMatch(/purchasesReal\[7\]/)
    expect(validateParams(paramsWith({ purchasesReal: bad(3, Number.NaN) }))).toMatch(/purchasesReal\[3\]/)
    expect(validateParams(paramsWith({ purchasesReal: bad(5, -1) }))).toMatch(/purchasesReal\[5\]/)
    expect(validateParams(paramsWith({ oneOffPurchasesReal: SERIES }))).toBeNull()
    expect(validateParams(paramsWith({ oneOffPurchasesReal: bad(5, 1) })), 'a one-off is never above its year').toMatch(/oneOffPurchasesReal\[5\]/)
  })
})
