/**
 * Map gap 9's U1 (`docs/plans/features/reacting-spending-build-spec.md`, KTD3, KTD9): what one year hands a spending
 * rule, and the watched rate's one home.
 *
 * `cashTermsForYear` gains `spendingRuleTerms` only when the run carries a rule: the year's need before it is held at
 * 0, the living spending L (loans and the entered out-of-pocket medical in neither side) and the dollars a cut may
 * take, X. A run with no rule returns every field it returned before, to the bit.
 *
 * ORACLES: every input is typed by hand and every expected dollar is the arithmetic in its comment (DND 012). The
 * cells follow insight 197: a budget and no budget, both alive and a survivor year, the medical absent, zero and
 * entered, a loan year, a line at its own rate.
 */
import { describe, it, expect } from 'vitest'
import { cashTermsForYear } from '@engine/simulate'
import {
  ledgerRowOpeningSavings,
  ledgerRowWatchedDollars,
  openingSavings,
  watchedDollars,
  watchedRate,
} from '@engine/sequencing'
import type { PersonOffsets } from '@engine/benefitYear'
import { startTotal, withdrawn } from '@ui/screens/retirement/analysisRuns'
import type {
  CompiledBudget,
  LedgerInheritedEntry,
  LedgerYearRow,
  MarketAssumptions,
  PersonInputs,
  SimulationParams,
  SpendingRule,
} from '@shared/model'

const H = 30

const retiree = (over: Partial<PersonInputs> = {}): PersonInputs => ({
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 65,
  ...over,
})

const market: MarketAssumptions = {
  stock: { mean: 0, stdDev: 0 },
  bond: { mean: 0, stdDev: 0 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0,
  space: 'simple',
  returnsAreReal: true,
}

const FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }

const paramsWith = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 2_000_000,
  annualSpendingReal: 100_000,
  stockWeight: 0.5,
  people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.6,
  drawdownPolicy: 'proportional',
  market,
  paths: 10,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  ...over,
})

/** Two retired people; `ss` is each one's yearly Social Security, already claimed. */
const offsetsOf = (people: readonly PersonInputs[], ss = 0): PersonOffsets[] =>
  people.map((p) => ({
    retire: p.retirementAge - p.currentAge,
    claim: p.socialSecurityClaimAge - p.currentAge,
    earnedIncomeReal: p.earnedIncomeReal,
    socialSecurityReal: ss,
    spousalExcessAnnual: 0,
  }))

const ALIVE = [50, 50]
const FIRST_GONE_AT_3 = [3, 50]
const flat = (v: number): number[] => new Array<number>(H).fill(v)

const termsAt = (t: number, params: SimulationParams, deaths: readonly number[] = ALIVE, ss = 0) =>
  cashTermsForYear(t, params, offsetsOf(params.people, ss), deaths, 0)

/** A budget of $40,000 fixed (the $4,000 of medical inside it), $30,000 of essentials that scale and $14,000 of
 *  extras: $84,000 a year while both are alive. */
const BUDGET: CompiledBudget = { sticky: flat(40_000), scalableEssentials: flat(30_000), discretionary: flat(14_000) }

describe('a run with no rule is the run before (R3, R26)', () => {
  it('carries no rule terms, on a budget and with none', () => {
    expect(termsAt(4, paramsWith()).spendingRuleTerms).toBeUndefined()
    expect(termsAt(4, paramsWith({ annualSpendingReal: 84_000, budget: BUDGET })).spendingRuleTerms).toBeUndefined()
  })

  it('a rule moves no field the call returned before: both alive, a survivor year, a budget, a loan, income', () => {
    const cells: readonly [SimulationParams, readonly number[]][] = [
      [paramsWith({ survivorOopMedicalReal: 10_000 }), ALIVE],
      [paramsWith({ survivorOopMedicalReal: 10_000 }), FIRST_GONE_AT_3],
      [paramsWith({ annualSpendingReal: 84_000, budget: BUDGET, loanPaymentsReal: flat(12_000) }), ALIVE],
      [paramsWith({ annualSpendingReal: 84_000, budget: BUDGET, loanPaymentsReal: flat(12_000) }), FIRST_GONE_AT_3],
    ]
    for (const [params, deaths] of cells) {
      const rule: SpendingRule =
        params.budget === undefined
          ? { ...FLOOR_AND_CEILING, holdFigureReal: 80_000 }
          : { ...FLOOR_AND_CEILING, heldMedicalReal: 4_000 }
      const before = termsAt(5, params, deaths, 20_000)
      const { spendingRuleTerms, ...after } = termsAt(5, { ...params, spendingRule: rule }, deaths, 20_000)
      const { spendingRuleTerms: none, ...beforeRest } = before
      expect(none).toBeUndefined()
      expect(spendingRuleTerms).toBeDefined()
      expect(after).toEqual(beforeRest)
      for (const key of Object.keys(beforeRest) as (keyof typeof beforeRest)[]) {
        if (typeof beforeRest[key] === 'number') expect(Object.is(after[key], beforeRest[key]), key).toBe(true)
      }
    }
  })
})

describe('no budget: the hold figure sets what a cut may take (KTD3, R7, R8)', () => {
  const rule = (hold: number): SpendingRule => ({ ...FLOOR_AND_CEILING, holdFigureReal: hold })

  it('both alive, no medical entered: living spending is the whole figure, and a cut may take what is above the hold', () => {
    const terms = termsAt(4, paramsWith({ spendingRule: rule(80_000) })).spendingRuleTerms
    // L = 100,000 (no medical to leave out). X = 100,000 − 80,000 = 20,000. No income: the need is 100,000.
    expect(terms).toEqual({ netUnclamped: 100_000, living: 100_000, cuttable: 20_000 })
  })

  it('both alive, medical entered: the medical is outside living spending', () => {
    const terms = termsAt(4, paramsWith({ survivorOopMedicalReal: 10_000, spendingRule: rule(80_000) })).spendingRuleTerms
    // L = 100,000 − 10,000 = 90,000. X = 100,000 − max(80,000, 10,000) = 20,000.
    expect(terms).toEqual({ netUnclamped: 100_000, living: 90_000, cuttable: 20_000 })
  })

  it('a medical figure of 0 reads as none entered', () => {
    const zero = termsAt(4, paramsWith({ survivorOopMedicalReal: 0, spendingRule: rule(80_000) })).spendingRuleTerms
    expect(zero).toEqual({ netUnclamped: 100_000, living: 100_000, cuttable: 20_000 })
  })

  it('a survivor year steps the hold figure the way the spending steps, medical held whole, before it is held to the spending', () => {
    const terms = termsAt(5, paramsWith({ survivorOopMedicalReal: 10_000, spendingRule: rule(80_000) }), FIRST_GONE_AT_3).spendingRuleTerms
    // Spending: 10,000 + 0.6 × (100,000 − 10,000) = 64,000. Hold: 10,000 + 0.6 × (80,000 − 10,000) = 52,000.
    // L = 64,000 − 10,000 = 54,000. X = 64,000 − 52,000 = 12,000.
    // Holding the figure to the spending FIRST (64,000) and stepping after gives 10,000 + 0.6 × 54,000 = 42,400 and
    // X = 21,600: the hold stepped twice.
    expect(terms).toEqual({ netUnclamped: 64_000, living: 54_000, cuttable: 12_000 })
  })

  it('a survivor year with no medical entered steps both by the plain share', () => {
    const terms = termsAt(5, paramsWith({ spendingRule: rule(80_000) }), FIRST_GONE_AT_3).spendingRuleTerms
    // Spending: 0.6 × 100,000 = 60,000. Hold: 0.6 × 80,000 = 48,000. L = 60,000. X = 12,000.
    expect(terms).toEqual({ netUnclamped: 60_000, living: 60_000, cuttable: 12_000 })
  })

  it('a hold figure above the year’s spending leaves nothing to cut, and is not refused (R28)', () => {
    const terms = termsAt(4, paramsWith({ spendingRule: rule(130_000) })).spendingRuleTerms
    // The hold is held to the spending: X = 100,000 − 100,000 = 0. L is still the whole figure, so a raise still adds.
    expect(terms).toEqual({ netUnclamped: 100_000, living: 100_000, cuttable: 0 })
  })

  it('a medical figure above the hold figure is what holds', () => {
    const terms = termsAt(4, paramsWith({ survivorOopMedicalReal: 30_000, spendingRule: rule(20_000) })).spendingRuleTerms
    // L = 100,000 − 30,000 = 70,000. X = 100,000 − max(20,000, 30,000) = 70,000: never above L.
    expect(terms).toEqual({ netUnclamped: 100_000, living: 70_000, cuttable: 70_000 })
  })

  it('a medical figure above the spending leaves no living spending at all', () => {
    const terms = termsAt(4, paramsWith({ annualSpendingReal: 8_000, survivorOopMedicalReal: 10_000, spendingRule: rule(5_000) })).spendingRuleTerms
    // The medical is held to the spending: m = 8,000, L = 0, X = 8,000 − max(5,000, 8,000) = 0.
    expect(terms).toEqual({ netUnclamped: 8_000, living: 0, cuttable: 0 })
  })

  it('a long-term care cost is outside living spending and inside the need, as a loan is: the rule can never cut it (Build 1)', () => {
    // Person 0 dies in year 6 with two years of care: year 4 is a care year, both still living. $12,000 of care.
    const base = paramsWith({ survivorOopMedicalReal: 4_000, annualSpendingReal: 84_000, spendingRule: rule(60_000) })
    const deaths = [6, 50]
    const plain = termsAt(4, base, deaths, 20_000)
    const withCare = termsAt(4, { ...base, longTermCare: [{ years: 2, costByYearReal: flat(12_000) }, null] }, deaths, 20_000)
    expect([plain.spendingReal, withCare.spendingReal]).toEqual([84_000, 96_000])
    // The rule's living figure and what it may cut are the plan's own; only the need grows, by the care.
    const terms = plain.spendingRuleTerms!
    expect(withCare.spendingRuleTerms).toEqual({ living: terms.living, cuttable: terms.cuttable, netUnclamped: terms.netUnclamped + 12_000 })
  })

  it('a loan is outside living spending and inside the need; income comes off the need only', () => {
    const params = paramsWith({ survivorOopMedicalReal: 4_000, annualSpendingReal: 84_000, loanPaymentsReal: flat(12_000), spendingRule: rule(60_000) })
    const cash = termsAt(4, params, ALIVE, 20_000)
    // Spending 84,000 + the loan's 12,000 = 96,000. Social Security 2 × 20,000 = 40,000. Need: 56,000.
    // L = 84,000 − 4,000 = 80,000 (no loan, no medical). X = 84,000 − 60,000 = 24,000.
    expect(cash.spendingReal).toBe(96_000)
    expect(cash.spendingRuleTerms).toEqual({ netUnclamped: 56_000, living: 80_000, cuttable: 24_000 })
  })

  it('income above the spending leaves the need below 0 here, where `net` is held at 0', () => {
    const cash = termsAt(4, paramsWith({ spendingRule: rule(80_000) }), ALIVE, 60_000)
    // 100,000 − 2 × 60,000 = −20,000. A raise must climb out of that before the portfolio pays a dollar.
    expect(cash.net).toBe(0)
    expect(cash.spendingRuleTerms?.netUnclamped).toBe(-20_000)
  })

  it('with no budget and no hold figure the terms cannot be built, and the call says so', () => {
    expect(() => termsAt(4, paramsWith({ spendingRule: FLOOR_AND_CEILING }))).toThrow(/hold figure/)
  })
})

describe('a budget: the extras are what a cut may take (KTD3, R7)', () => {
  const budgetParams = (over: Partial<SimulationParams> = {}): SimulationParams =>
    paramsWith({ annualSpendingReal: 84_000, budget: BUDGET, ...over })
  const rule = (medical?: number): SpendingRule =>
    medical === undefined ? FLOOR_AND_CEILING : { ...FLOOR_AND_CEILING, heldMedicalReal: medical }

  it('both alive: the entered medical comes out of living spending, the extras are the cuttable dollars', () => {
    const terms = termsAt(4, budgetParams({ spendingRule: rule(4_000) })).spendingRuleTerms
    // Spending 40,000 + 30,000 + 14,000 = 84,000. L = 84,000 − 4,000 = 80,000. X = 14,000.
    expect(terms).toEqual({ netUnclamped: 84_000, living: 80_000, cuttable: 14_000 })
  })

  it('no medical on the rule: living spending is the whole budget', () => {
    const terms = termsAt(4, budgetParams({ spendingRule: rule() })).spendingRuleTerms
    expect(terms).toEqual({ netUnclamped: 84_000, living: 84_000, cuttable: 14_000 })
  })

  it('a survivor year: the fixed part and its medical stay whole, the extras take the survivor share', () => {
    const terms = termsAt(5, budgetParams({ spendingRule: rule(4_000) }), FIRST_GONE_AT_3).spendingRuleTerms
    // Spending 40,000 + 0.6 × 30,000 + 0.6 × 14,000 = 40,000 + 18,000 + 8,400 = 66,400.
    // L = 66,400 − 4,000 = 62,400. X = 0.6 × 14,000 = 8,400.
    expect(terms).toEqual({ netUnclamped: 66_400, living: 62_400, cuttable: 8_400 })
  })

  it('a loan year: $12,000 of loans and $4,000 of medical sit beside $80,000 of living spending', () => {
    const cash = termsAt(4, budgetParams({ loanPaymentsReal: flat(12_000), spendingRule: rule(4_000) }))
    // Spending 84,000 + 12,000 = 96,000, all of it the portfolio's. L = 80,000, so a 10% raise adds 8,000 and
    // touches neither the loan nor the medical. X = 14,000.
    expect(cash.spendingReal).toBe(96_000)
    expect(cash.spendingRuleTerms).toEqual({ netUnclamped: 96_000, living: 80_000, cuttable: 14_000 })
  })

  it('an extras line at its own rate is cuttable at its year’s price', () => {
    const rated: CompiledBudget = {
      ...BUDGET,
      rated: [{ route: 'discretionary', amountByK: flat(5_000), factorByT: Array.from({ length: H }, (_, t) => (t === 4 ? 1.2 : 1)) }],
    }
    const terms = termsAt(4, budgetParams({ budget: rated, spendingRule: rule(4_000) })).spendingRuleTerms
    // The line charges 1.2 × 5,000 = 6,000 in year 4. Spending 84,000 + 6,000 = 90,000. L = 86,000. X = 14,000 + 6,000.
    expect(terms).toEqual({ netUnclamped: 90_000, living: 86_000, cuttable: 20_000 })
  })

  it('a budget with no extras has nothing to cut', () => {
    const noExtras: CompiledBudget = { ...BUDGET, discretionary: flat(0) }
    const terms = termsAt(4, budgetParams({ annualSpendingReal: 70_000, budget: noExtras, spendingRule: rule(4_000) })).spendingRuleTerms
    expect(terms).toEqual({ netUnclamped: 70_000, living: 66_000, cuttable: 0 })
  })

  it('a hold figure beside a budget is not read: the essential lines are the figure', () => {
    const terms = termsAt(4, budgetParams({ spendingRule: { ...FLOOR_AND_CEILING, heldMedicalReal: 4_000, holdFigureReal: 1 } })).spendingRuleTerms
    expect(terms).toEqual({ netUnclamped: 84_000, living: 80_000, cuttable: 14_000 })
  })
})

describe('the rule’s year, from the terms (KTD3)', () => {
  /** The year's spending under a multiplier `m`: the entered spending plus max(−X, (m − 1) × L). */
  const delta = (m: number, living: number, cuttable: number): number => Math.max(-cuttable, (m - 1) * living)

  it('essentials hold: $80,000 of living spending with $5,000 of extras under a 10% cut asks for $75,000', () => {
    // (0.9 − 1) × 80,000 = −8,000, held at the −5,000 of extras: 80,000 − 5,000 = 75,000.
    expect(80_000 + delta(0.9, 80_000, 5_000)).toBe(75_000)
  })

  it('a multiplier of exactly 1 adds an exact 0, with something to cut and with nothing', () => {
    expect(Object.is(delta(1, 80_000, 5_000), 0)).toBe(true)
    expect(Object.is(delta(1, 80_000, 0), 0)).toBe(true)
  })
})

describe('the watched rate and the opening savings, over plain numbers (KTD9, R29)', () => {
  const entry = (over: Partial<LedgerInheritedEntry>): LedgerInheritedEntry => ({
    start: 0,
    booked: 0,
    required: 0,
    taken: 0,
    aboveRequired: 0,
    movedToTaxable: 0,
    leftTheRun: 0,
    end: 0,
    last: false,
    ...over,
  })
  /** A hand row: only the fields the two readers take. */
  const row = (inherited?: readonly LedgerInheritedEntry[]): LedgerYearRow =>
    ({
      start: { taxable: 400_000, pretax: 900_000, roth: 150_000, hsa: 50_000 },
      draw: { taxable: 20_000, pretax: 35_000, roth: 5_000 },
      hsaSpend: 3_000,
      ...(inherited !== undefined ? { inherited } : {}),
    }) as unknown as LedgerYearRow

  it('opening savings: the year’s total, the HSA included', () => {
    // 400,000 + 900,000 + 150,000 + 50,000 = 1,500,000.
    expect(ledgerRowOpeningSavings(row())).toBe(1_500_000)
    expect(openingSavings(1_500_000, undefined)).toBe(1_500_000)
  })

  it('opening savings leaves out an inherited balance that leaves the run that year', () => {
    // Two inherited accounts open at 100,000 and 60,000; the second leaves the run whole (its heir died).
    // 1,500,000 + 160,000 = 1,660,000 in the row's total; 1,660,000 − 60,000 = 1,600,000 is the household's.
    const r = row([entry({ start: 100_000, taken: 12_000, movedToTaxable: 2_000 }), entry({ start: 60_000, leftTheRun: 60_000 })])
    expect(ledgerRowOpeningSavings(r)).toBe(1_600_000)
    expect(openingSavings(1_660_000, 60_000)).toBe(1_600_000)
  })

  it('watched dollars: the three draws, the HSA’s spending and an inherited account’s spent part', () => {
    // 20,000 + 35,000 + 5,000 + 3,000 = 63,000.
    expect(ledgerRowWatchedDollars(row())).toBe(63_000)
    expect(watchedDollars(20_000, 35_000, 5_000, 3_000, undefined, undefined)).toBe(63_000)
    // The inherited account paid 12,000 and moved 2,000 of it to the brokerage account: 10,000 was spent.
    const r = row([entry({ start: 100_000, taken: 12_000, movedToTaxable: 2_000 })])
    expect(ledgerRowWatchedDollars(r)).toBe(73_000)
    expect(watchedDollars(20_000, 35_000, 5_000, 3_000, 10_000, undefined)).toBe(73_000)
  })

  it('the rate: $80,000 from $2,000,000 is 4%, and no savings gives 0, never a not-a-number', () => {
    expect(watchedRate(80_000, 2_000_000)).toBe(0.04)
    expect(watchedRate(80_000, 0)).toBe(0)
    expect(watchedRate(0, 0)).toBe(0)
  })

  it('equals the figures the screens read today, on a row with and without an inherited account', () => {
    const rows = [
      row(),
      row([entry({ start: 100_000, taken: 12_000, movedToTaxable: 2_000 }), entry({ start: 60_000, leftTheRun: 60_000 })]),
    ]
    for (const r of rows) {
      expect(Object.is(ledgerRowOpeningSavings(r), startTotal(r))).toBe(true)
      expect(Object.is(ledgerRowWatchedDollars(r), withdrawn(r))).toBe(true)
    }
  })
})
