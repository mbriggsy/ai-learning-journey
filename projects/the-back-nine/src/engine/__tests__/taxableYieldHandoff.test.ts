/**
 * The yearly yield build's U3 (`docs/plans/features/yearly-yield-build-spec.md`, KTD4): the taxable yield profile reaches
 * the tax overlay through `simulate`'s OWN hand-off, carried and not yet priced. `TaxYearInputs.taxableYield` is optional
 * like its siblings, so a dropped hand-off compiles clean; these arms read what `simulate` actually hands
 * `runTaxAwareDecumulation` (a pass-through mock that records each call's `taxInputs`, the surtax build's
 * `investmentIncomeHandoff.test.ts` pattern), never an overlay-level object built in the test.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import { validationMarket } from '@engine/reference/methodology'
import type { TaxYearInputs } from '@engine/taxOverlay'
import type { BudgetLineItem, OverlayParams, PersonInputs, SimulationParams, TaxableYieldProfile } from '@shared/model'
import { compileBudget } from '@budget/budgetToSpending'

const seen: TaxYearInputs[] = []

vi.mock('@engine/taxOverlay', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/taxOverlay')>()
  return {
    ...real,
    runTaxAwareDecumulation: (...args: Parameters<typeof real.runTaxAwareDecumulation>) => {
      seen.push(args[7] ?? {})
      return real.runTaxAwareDecumulation(...args)
    },
  }
})

afterEach(() => {
  seen.length = 0
})

const HORIZON = 8

/** A typed account's rates (AE4's) as the pool, beside a different estimate as the built profile, so a hand-off that
 *  swapped or merged the two would read wrong. */
const PROFILE: TaxableYieldProfile = {
  pool: { ordinary: 0.0075, qualified: 0.0125, capitalGainDistributions: 0.0025, taxFree: 0.00375 },
  built: { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 },
}

/** One retired 66-year-old, tax on, a fixed horizon of 8 years. */
const household = (overlayExtra: Partial<OverlayParams>, extra: Partial<SimulationParams> = {}): SimulationParams => {
  const person: PersonInputs = {
    sex: 'female', currentAge: 66, birthYear: 1960, retirementAge: 66, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67,
  }
  return {
    initialPortfolio: 1_000_000,
    annualSpendingReal: 60_000,
    stockWeight: 0.6,
    people: [person],
    survivorSpendingRatio: 1,
    drawdownPolicy: 'proportional',
    market: validationMarket.value,
    paths: 3,
    maxHorizonYears: HORIZON,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable: 400_000, pretax: 600_000, roth: 0 },
      initialTaxableBasis: 300_000,
      filing: 'single',
      ...overlayExtra,
    },
    ...extra,
  }
}

const run = (params: SimulationParams): void => {
  const out = simulate(params, 7)
  if (out.indeterminate || out.infeasible) throw new Error(`the household must resolve: ${out.reason}`)
}

describe('the yearly yield build’s U3 — the yield profile reaches the overlay through simulate’s own hand-off', () => {
  it('a carried profile rides every path’s taxInputs, the same object, pool and built kept apart', () => {
    run(household({ taxableYield: PROFILE }))
    expect(seen.length, 'one overlay run per path').toBe(3)
    for (const inputs of seen) expect(inputs.taxableYield).toBe(PROFILE)
  })

  it('the essentials-floor pass reads the SAME profile (it shares the taxInputs)', () => {
    const lines: BudgetLineItem[] = [
      { category: 'housing', label: 'Home', annualAmountReal: 40_000, tier: 'essentials', startYear: 0 },
      { category: 'travel', label: 'Trips', annualAmountReal: 20_000, tier: 'discretionary', startYear: 0 },
    ]
    run(household({ taxableYield: PROFILE }, { budget: compileBudget(lines, undefined, HORIZON) }))
    expect(seen.length, 'two overlay runs per path: the full pass and the floor pass').toBe(6)
    for (const inputs of seen) expect(inputs.taxableYield).toBe(PROFILE)
  })

  it('no profile on the params: the key never reaches taxInputs (presence-keyed, like its siblings)', () => {
    run(household({}))
    expect(seen.length).toBe(3)
    for (const inputs of seen) expect('taxableYield' in inputs).toBe(false)
  })
})
