/**
 * The 3.8% surtax build's U2 (`docs/plans/features/niit-surtax-build-spec.md`, KTD3/KTD4/KTD5): the investment
 * part of the ongoing other income reaches the tax overlay through `simulate`'s OWN hand-off, carried and not yet
 * priced. `TaxYearInputs.ongoingInvestmentGrossUp` is optional like its siblings, so a dropped hand-off compiles
 * clean; these arms read what `simulate` actually hands `runTaxAwareDecumulation` (a pass-through mock that
 * records each call's `taxInputs`), never an overlay-level object built in the test.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import { validationMarket } from '@engine/reference/methodology'
import type { TaxYearInputs } from '@engine/taxOverlay'
import type { IncomeParams, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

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
const flat = (val: number): number[] => Array.from({ length: HORIZON }, () => val)

/** One 62-year-old, tax on, a fixed horizon of 8 years: `retirementAge` 62 retires at once (every year unclamped);
 *  64 with the accumulation construct makes years 0 and 1 clamped working years. */
const household = (income: IncomeParams, working: boolean): SimulationParams => {
  const person: PersonInputs = {
    sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: working ? 64 : 62,
    earnedIncomeReal: working ? 90_000 : 0, pia: 24_000, socialSecurityClaimAge: 70,
  }
  const overlay: OverlayParams = {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 600_000, pretax: 400_000, roth: 0 },
    initialTaxableBasis: 450_000,
    filing: 'single',
    income,
    ...(working ? { accumulation: { contributionsByPerson: [{}] } } : {}),
  }
  return {
    initialPortfolio: 1_000_000,
    annualSpendingReal: 70_000,
    stockWeight: 0.6,
    people: [person],
    survivorSpendingRatio: 1,
    drawdownPolicy: 'proportional',
    market: validationMarket.value,
    paths: 3,
    maxHorizonYears: HORIZON,
    longevityMode: 'fixed-horizon',
    overlay,
  }
}

/** A rental of $26,400 a year, all of it taxable and all of it investment income, beside a pension of $30,000
 *  (taxable, never investment income). */
const RENTAL_AND_PENSION: IncomeParams = {
  incomeByPerson: [
    {
      grossFull: flat(56_400),
      taxableFull: flat(56_400),
      investmentFull: flat(26_400),
    },
  ],
}
const PENSION_ONLY: IncomeParams = { incomeByPerson: [{ grossFull: flat(30_000), taxableFull: flat(30_000) }] }

const run = (params: SimulationParams): void => {
  const out = simulate(params, 7)
  if (out.indeterminate || out.infeasible) throw new Error(`the household must resolve: ${out.reason}`)
}

describe('the surtax build’s U2 — the investment part reaches the overlay through simulate’s own hand-off', () => {
  it('an UNCLAMPED retired year with a rental: the overlay’s investment feed carries the rental’s investment part in every year, beside the whole taxable on the gross-up feed', () => {
    run(household(RENTAL_AND_PENSION, false))
    expect(seen.length, 'one overlay run per path').toBe(3)
    for (const inputs of seen) {
      expect(inputs.ongoingInvestmentGrossUp).toEqual(flat(26_400))
      expect(inputs.ongoingTaxableGrossUp).toEqual(flat(56_400))
      expect(inputs.workingYearOutsideIncome, 'no construct: no floor stream').toBeUndefined()
    }
  })

  it('a CLAMPED working year: the rental’s investment part rides the floor entry’s B investment part and the gross-up’s investment feed reads 0; the retired years carry it on the feed', () => {
    run(household(RENTAL_AND_PENSION, true))
    expect(seen.length).toBe(3)
    for (const inputs of seen) {
      const outside = inputs.workingYearOutsideIncome!
      for (const t of [0, 1]) {
        expect(outside[t], `t=${t}: a clamped working year`).toEqual({
          ordinaryBase: 90_000 + 56_400,
          investmentIncome: 0,
          ordinaryBaseInvestment: 26_400,
        })
      }
      expect(outside.slice(2).every((e) => e === undefined), 'retired years: no floor entry').toBe(true)
      expect(inputs.ongoingInvestmentGrossUp).toEqual([0, 0, ...flat(26_400).slice(2)])
    }
  })

  it('a stream with no investment income (a pension alone) hands the overlay no investment feed at all (presence-keyed, like the vectors)', () => {
    run(household(PENSION_ONLY, false))
    expect(seen.length).toBe(3)
    for (const inputs of seen) {
      expect('ongoingInvestmentGrossUp' in inputs).toBe(false)
      expect(inputs.ongoingTaxableGrossUp, 'the control: the income construct still rides').toEqual(flat(30_000))
    }
  })
})
