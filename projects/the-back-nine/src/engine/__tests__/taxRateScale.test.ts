/**
 * The engine-stresses plan's U5 (KTD5, R5): higher taxes. `SimulationParams.taxRateFactor` multiplies every rate the
 * engine charges (the ordinary bands, the long-term gain rates, the 3.8% surtax, the state rate, the payroll taxes) at
 * each rate's producer, with every bracket edge, deduction and line where it was.
 *
 * Independent paths to the expected figures (DND 012), never through the factor's own code:
 *  - BY HAND from the published 2026 tables (IRS Rev. Proc. 2025-32: the single brackets and standard deduction; IRC
 *    §3101's payroll rates; Form 8960's surtax), each figure typed from the form, then times 1.2.
 *  - BY RELATION where the law's own figure already has its oracle elsewhere (the state taxes in `stateTax.test.ts`, the
 *    working-year floor in `pricingWitness.test.ts`): the stressed figure is 1.2 times the same producer's figure at the
 *    law's rates, so a site the factor never reached reads 1.0 times and fails.
 */
import { describe, expect, it } from 'vitest'
import { ordinaryPlusCapitalGainsTax } from '@engine/taxCore'
import { stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import { payrollTaxForYear } from '@engine/payrollTax'
import {
  runTaxAwareDecumulation,
  prepareWorkingYearFloor,
  workingYearFederalCharge,
  workingYearStateCharge,
  workingYearCashLines,
  type TaxOverlayConfig,
  type WorkingYearCheckTerms,
  type WorkingYearFloorContext,
} from '@engine/taxOverlay'
import { simulate, validateParams, ENGINE_MAX_TAX_RATE_FACTOR, type SimOutput } from '@engine/simulate'
import { bracketTopLineValue } from '@engine/magiLandscape'
import type { LedgerLoopRow, SimulationParams } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const F = 1.2

describe('the federal producer: every rate times the factor, every edge where it was', () => {
  it('$100,000 of ordinary income, single, 2026, under 65: 1.2 times the tax figured from the published brackets', () => {
    // Rev. Proc. 2025-32: standard deduction $16,100; 10% to $12,400, 12% to $50,400, 22% to $105,700.
    const taxable = 100_000 - 16_100
    const law = 0.1 * 12_400 + 0.12 * (50_400 - 12_400) + 0.22 * (taxable - 50_400)
    expect(law).toBe(13_170)
    expect(ordinaryPlusCapitalGainsTax(100_000, 0, 0, 'single', 0, 2026, 0, undefined)).toBeCloseTo(law, 6)
    expect(ordinaryPlusCapitalGainsTax(100_000, 0, 0, 'single', 0, 2026, 0, undefined, F)).toBeCloseTo(F * law, 6)
  })

  it('a long-term gain stacked in the 15% band and the surtax over its line: each rate times 1.2', () => {
    // Single, 2026: ordinary $150,000 (taxable $133,900: to $105,700 at the first three rates, then 24%), a $100,000 gain
    // stacked from $133,900 to $233,900, inside the 15% band (its 0% band ends at $49,450, Rev. Proc. 2025-32 §4.03), and
    // net investment income $100,000 beside MAGI $250,000 over the single line $200,000: 3.8% of $50,000 (Form 8960).
    const ordinary = 0.1 * 12_400 + 0.12 * (50_400 - 12_400) + 0.22 * (105_700 - 50_400) + 0.24 * (133_900 - 105_700)
    const gain = 0.15 * 100_000
    const surtax = 0.038 * 50_000
    const law = ordinary + gain + surtax
    expect(law).toBeCloseTo(41_634, 6)
    expect(ordinaryPlusCapitalGainsTax(150_000, 100_000, 100_000, 'single', 0, 2026, 0, undefined)).toBeCloseTo(law, 6)
    expect(ordinaryPlusCapitalGainsTax(150_000, 100_000, 100_000, 'single', 0, 2026, 0, undefined, F)).toBeCloseTo(F * law, 6)
  })

  it('no factor is the law’s figure to the bit, and a factor scales a $0 tax to +0', () => {
    expect(Object.is(ordinaryPlusCapitalGainsTax(10_000, 0, 0, 'mfj', 2, 2026, 0, undefined, F), 0)).toBe(true)
    const args = [180_000, 40_000, 40_000, 'mfj', 2, 2031, 0] as const
    expect(ordinaryPlusCapitalGainsTax(...args, undefined)).toBe(ordinaryPlusCapitalGainsTax(...args, undefined))
  })
})

describe('the state and payroll producers', () => {
  const nc: StateTaxYearContext = {
    state: 'NC',
    filing: 'mfj',
    calendarYear: 2031,
    priceShift: 0,
    pretaxDistribution: 90_000,
    conversion: 20_000,
    ongoingTaxable: 5_000,
    realizedGain: 10_000,
    ssBenefitTaxable: 30_000,
    minLivingAge: 66,
  }

  it('NC and PA: the stressed tax is 1.2 times the law’s on the same base; FL stays a structural 0', () => {
    const law = stateIncomeTax(nc)
    expect(law, 'non-vacuity: a base above the deduction').toBeGreaterThan(1_000)
    expect(stateIncomeTax({ ...nc, rateFactor: F })).toBeCloseTo(F * law, 9)
    const pa: StateTaxYearContext = { ...nc, state: 'PA', minLivingAge: 55 } // under 59½: PA taxes the distribution
    expect(stateIncomeTax(pa)).toBeGreaterThan(1_000)
    expect(stateIncomeTax({ ...pa, rateFactor: F })).toBeCloseTo(F * stateIncomeTax(pa), 9)
    expect(Object.is(stateIncomeTax({ ...nc, state: 'FL', rateFactor: F }), 0)).toBe(true)
  })

  it('payroll: $100,000 and $60,000 of wages, joint, 2026: 1.2 times 6.2% and 1.45% of them (IRC §3101), the line unmet', () => {
    const law = payrollTaxForYear([100_000, 60_000], 'mfj', 2026, 0)
    expect(law.socialSecurity).toBeCloseTo(0.062 * 160_000, 9)
    expect(law.medicare).toBeCloseTo(0.0145 * 160_000, 9)
    expect(law.additionalMedicare).toBe(0)
    const stressed = payrollTaxForYear([100_000, 60_000], 'mfj', 2026, 0, F)
    expect(stressed.socialSecurity).toBeCloseTo(F * 0.062 * 160_000, 9)
    expect(stressed.medicare).toBeCloseTo(F * 0.0145 * 160_000, 9)
    expect(stressed.total).toBeCloseTo(F * law.total, 9)
  })

  it('payroll over the Additional Medicare line: 0.9% of the wages over it, times 1.2 (the line where it was)', () => {
    // Single, 2026 (the anchor year, so the line is the statute's $200,000): $230,000 of wages, $30,000 over it.
    const law = payrollTaxForYear([230_000], 'single', 2026, 0)
    expect(law.additionalMedicare).toBeCloseTo(0.009 * 30_000, 9)
    const stressed = payrollTaxForYear([230_000], 'single', 2026, 0, F)
    expect(stressed.additionalMedicare).toBeCloseTo(F * 0.009 * 30_000, 9)
    expect(stressed.socialSecurity).toBeCloseTo(F * law.socialSecurity, 9) // the wage base unmoved
  })
})

describe('a clamped working year: the floor, the charges and the pay check all charge the stressed rates', () => {
  const outside = { ordinaryBase: 140_000, investmentIncome: 12_000, ordinaryBaseInvestment: 0 }
  const ctx = (state: 'NC' | 'PA', over: Partial<WorkingYearFloorContext> = {}): WorkingYearFloorContext => ({
    ssBenefit: 18_000,
    filing: 'mfj',
    count65: 0,
    calendarYear: 2030,
    priceShift: 0,
    pricedState: state,
    minLivingAge: 58,
    ...over,
  })
  const terms: WorkingYearCheckTerms = {
    wagesByPerson: [110_000, 40_000],
    ongoingGross: 6_000,
    ownDeposits: 20_000,
    workingYearCost: 90_000,
    ongoingTaxable: 6_000,
    investmentIncome: 12_000,
    allAlive: true,
  }

  for (const state of ['NC', 'PA'] as const) {
    it(`${state}: every reading, the zero line, the state pair, both charges and the check scale by 1.2`, () => {
      const law = prepareWorkingYearFloor(outside, ctx(state))
      const stressed = prepareWorkingYearFloor(outside, ctx(state, { taxRateFactor: F }))
      expect(stressed.readings).toHaveLength(3)
      stressed.readings.forEach((r, i) => expect(r.baseTax).toBeCloseTo(F * law.readings[i]!.baseTax, 6))
      expect(stressed.zeroTax).toBeCloseTo(F * law.zeroTax, 6)
      expect(stressed.stateFloor!.baseTax).toBeCloseTo(F * law.stateFloor!.baseTax, 6)
      expect(stressed.stateFloor!.zeroTax).toBeCloseTo(F * law.stateFloor!.zeroTax, 6)

      const p = [60_000, 8_000, 8_000, 0] as const
      const fedLaw = workingYearFederalCharge(law, ...p, undefined)
      const fed = workingYearFederalCharge(stressed, ...p, undefined)
      expect(fedLaw.tax, 'non-vacuity').toBeGreaterThan(1_000)
      expect(fed.tax).toBeCloseTo(F * fedLaw.tax, 6)
      expect(fed.ssTaxable).toBe(fedLaw.ssTaxable) // no rate moves the taxable benefit

      const channels = { pretaxDistribution: 60_000, conversion: 0, ongoingTaxable: 0, realizedGain: 8_000, ssBenefitTaxable: fed.ssTaxable }
      const stateLaw = workingYearStateCharge(law, channels)
      expect(stateLaw, 'non-vacuity').toBeGreaterThan(100)
      expect(workingYearStateCharge(stressed, channels)).toBeCloseTo(F * stateLaw, 6)

      const linesLaw = workingYearCashLines(terms, law)
      const lines = workingYearCashLines(terms, stressed)
      expect(lines.payroll.total).toBeCloseTo(F * linesLaw.payroll.total, 6)
      expect(linesLaw.taxOnOutsideIncomeParts.state, 'non-vacuity: the state charges the outside income').toBeGreaterThan(100)
      expect(lines.taxOnOutsideIncomeParts.federal).toBeCloseTo(F * linesLaw.taxOnOutsideIncomeParts.federal, 6)
      expect(lines.taxOnOutsideIncomeParts.state).toBeCloseTo(F * linesLaw.taxOnOutsideIncomeParts.state, 6)
    })
  }
})

describe('the gross-up: the year’s federal and state tax both at the stressed rates, inside the fixed point', () => {
  const realStock = [0.05]
  const realBond = [0.02]
  const config: TaxOverlayConfig = {
    taxEnabled: true,
    rmdEnabled: false,
    household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1959 }, spouse: { birthYear: 1959 }, retirementState: 'NC' },
  }
  const year = (net: number, taxRateFactor?: number) => {
    const rows: LedgerLoopRow[] = []
    const res = runTaxAwareDecumulation({ taxable: 0, pretax: 2_000_000, roth: 0 }, realStock, realBond, [net], 0.6, 'proportional', config, {
      ledgerOut: rows,
      ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
    })
    return { gross: rows[0]!.draw.pretax, tax: res.totalTaxPaidReal }
  }
  // The law's tax on a pre-tax draw, both people 67 in 2026: the federal producer and NC's, at the law's rates.
  const lawTax = (gross: number) =>
    ordinaryPlusCapitalGainsTax(gross, 0, 0, 'mfj', 2, 2026, 0, undefined) +
    stateIncomeTax({ state: 'NC', filing: 'mfj', calendarYear: 2026, priceShift: 0, pretaxDistribution: gross, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 0, minLivingAge: 67 })

  it('a $90,000 spending year from a pre-tax pool: the tax paid is 1.2 times the law’s on the stressed gross, and the gross funds it', () => {
    const law = year(90_000)
    expect(law.tax).toBeCloseTo(lawTax(law.gross), 6) // the control: no factor, the law's tax
    const stressed = year(90_000, F)
    expect(stressed.tax).toBeCloseTo(F * lawTax(stressed.gross), 6)
    expect(stressed.gross - 90_000).toBeCloseTo(stressed.tax, 5)
    expect(stressed.gross).toBeGreaterThan(law.gross)
  })

  it('a conversion filled to the 12% top lands on the same edge under the factor, and pays the stressed rates there', () => {
    const custom = ['roth', 'taxable', 'pretax'] as const
    const run = (taxRateFactor?: number) => {
      const rows: LedgerLoopRow[] = []
      const res = runTaxAwareDecumulation(
        { taxable: 0, pretax: 1_500_000, roth: 600_000 },
        realStock,
        realBond,
        [60_000],
        0.6,
        'custom',
        { ...config, household: { ...config.household!, retirementState: undefined } },
        { conversions: [{ line: 'bracket-12' }], ledgerOut: rows, ...(taxRateFactor !== undefined ? { taxRateFactor } : {}) },
        custom,
      )
      return { row: rows[0]!, tax: res.totalTaxPaidReal }
    }
    const top = bracketTopLineValue('bracket-12', 'mfj', 2026, 0)
    const law = run()
    const stressed = run(F)
    // Roth pays the spending and the tax, so the conversion is the year's only income: the same edge, the same dollars.
    expect(law.row.bracketIncome).toBeLessThanOrEqual(top)
    expect(top - law.row.bracketIncome).toBeLessThan(1)
    expect(stressed.row.bracketIncome).toBe(law.row.bracketIncome)
    expect(stressed.row.conversion).toBe(law.row.conversion)
    expect(stressed.tax).toBeCloseTo(F * law.tax, 6)
  })
})

describe('simulate: a stressed plan reads lower, and validateParams refuses each malformed factor by name', () => {
  const plan = buildSpineParams(DEV_SEEDS.retired)!
  const dist = (o: SimOutput) => {
    if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
    return o.distribution
  }

  it('`retired` at the top factor: every path ends with no more than it did, and some with less', () => {
    expect(plan.overlay?.taxEnabled, 'the plan prices tax').toBe(true)
    const small = { ...plan, paths: 200 }
    const before = dist(simulate(small, 11)).terminalValuesReal
    const after = dist(simulate({ ...small, taxRateFactor: ENGINE_MAX_TAX_RATE_FACTOR }, 11)).terminalValuesReal
    expect(after).toHaveLength(before.length)
    expect(after.every((v, i) => v <= before[i]! + 1e-6)).toBe(true)
    expect(after.some((v, i) => v < before[i]! - 1)).toBe(true)
  })

  it('each refusal arm, by its own words', () => {
    const refused = (f: number, over: Partial<SimulationParams> = {}) => validateParams({ ...plan, taxRateFactor: f, ...over })
    expect(refused(Number.NaN)).toBe('taxRateFactor must be finite')
    expect(refused(Number.POSITIVE_INFINITY)).toBe('taxRateFactor must be finite')
    expect(refused(1)).toBe('taxRateFactor must be above 1 (absent when no tax stress is chosen: one OFF shape)')
    expect(refused(0.9)).toBe('taxRateFactor must be above 1 (absent when no tax stress is chosen: one OFF shape)')
    expect(refused(ENGINE_MAX_TAX_RATE_FACTOR + 1e-9)).toBe('taxRateFactor is above the factor the gross-up is proven to converge at')
    expect(refused(1.1, { overlay: { ...plan.overlay!, taxEnabled: false } })).toBe(
      'taxRateFactor needs the tax overlay on (a tax-blind run charges no tax to raise)',
    )
    expect(refused(ENGINE_MAX_TAX_RATE_FACTOR)).toBeNull()
    expect(refused(1.05)).toBeNull()
  })
})
