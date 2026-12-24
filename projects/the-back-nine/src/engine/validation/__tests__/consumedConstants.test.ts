/**
 * U14 S0.2 — the per-run consumed-constant derivation (the council's Attack-5 fold).
 *
 * Two batteries:
 *  1. DERIVATION — the run's own built params/overlay select the families/entries (never a
 *     whole-registry read, never a sibling state's entries).
 *  2. SOURCE-BIND — every mapping row is asserted against the LIVE src tree: each includable
 *     entry carries a named consumption witness (file + symbol) that must still import it, and
 *     each excluded (doc/meta/parked) entry must have NO run-layer consumer. A mapping row that
 *     drifts from the engine's actual reads goes red HERE, so the derivation can never rot
 *     into a hand list (insights 080/081 — the mirror must track the producer).
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { OverlayParams, PersonInputs, SimulationParams } from '@shared/model'
import { ALL_CONSTANTS } from '@engine/constants'
import { cashRealReturn, productionMarket, survivorSpendingRatio } from '../../reference/methodology'
import { consumedConstantEntries } from '../consumedConstants'

const P65: PersonInputs = {
  sex: 'male', currentAge: 65, birthYear: 1961, retirementAge: 65,
  earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65,
}

function makeParams(over: Partial<SimulationParams> = {}): SimulationParams {
  return {
    initialPortfolio: 1000,
    annualSpendingReal: 40,
    stockWeight: 0.5,
    people: [P65],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: productionMarket.value,
    paths: 100,
    maxHorizonYears: 30,
    longevityMode: 'fixed-horizon',
    ...over,
  }
}

const baseOverlay: OverlayParams = {
  taxEnabled: true,
  rmdEnabled: true,
  startCalendarYear: 2026,
  buckets: { taxable: 0, pretax: 1000, roth: 0 },
  filing: 'mfj',
}

const keysOf = (params: SimulationParams): string[] =>
  consumedConstantEntries(params).map((c) => c.key)

describe('consumedConstantEntries — the derivation is the run, not the registry', () => {
  it('a spine-only run (no overlay) consumes NO registry family — only the methodology defaults it still carries', () => {
    const keys = keysOf(makeParams())
    expect(keys.filter((k) => !k.startsWith('methodology.'))).toEqual([])
    // The default market + ratio are the constants' own bytes → consumed.
    expect(keys).toContain('methodology.productionMarket')
    expect(keys).toContain('methodology.survivorSpendingRatio')
  })

  it('a user override severs a methodology default from the run (the deep-equal producer read)', () => {
    const overridden = makeParams({
      market: { ...productionMarket.value, stock: { mean: 0.06, stdDev: 0.17 }, bond: { mean: 0.02, stdDev: 0.05 } },
      survivorSpendingRatio: 0.8,
    })
    const keys = keysOf(overridden)
    expect(keys).not.toContain('methodology.productionMarket')
    expect(keys).not.toContain('methodology.survivorSpendingRatio')
    expect(survivorSpendingRatio.value, 'the default the override severed').toBe(0.75)
  })

  it('his own averages leave the swings B9’s, so the market stays listed as B9’s estimate', () => {
    const { stock, bond, ...rest } = productionMarket.value
    const his = { ...rest, stock: { ...stock, mean: 0.07 }, bond: { ...bond, mean: 0.02 }, inflation: { ...rest.inflation, mean: 0.02 } }
    expect(keysOf(makeParams({ market: his }))).toContain('methodology.productionMarket')
  })

  it('the cash return is read only by a run that carries cash at it', () => {
    const at = (realReturn: number) => keysOf(makeParams({ cash: { realReturn, weight: 0.1 } }))
    expect(at(cashRealReturn.value)).toContain('methodology.cashRealReturn')
    expect(at(0.001)).not.toContain('methodology.cashRealReturn')
    expect(keysOf(makeParams())).not.toContain('methodology.cashRealReturn')
  })

  it('tax ON pulls the federal family — priced entries only, never the doc/meta rows', () => {
    const keys = keysOf(makeParams({ overlay: baseOverlay }))
    expect(keys).toContain('tax.ordinaryBracketsMFJ')
    // Each printed year's row is its own entry, and a run spans them: 2027's figures price every year from 2027 on.
    for (const row of ['ordinaryBracketsMFJ2027', 'ordinaryBracketsSingle2027', 'standardDeductionMFJ2027', 'standardDeductionSingle2027', 'age65AdditionMFJ2027', 'age65AdditionSingle2027', 'capitalGainsBreakpoints2027']) {
      expect(keys, row).toContain(`tax.${row}`)
    }
    expect(keys).toContain('tax.uniformLifetimeTableDivisors')
    expect(keys).toContain('tax.seniorBonus')
    // The 3.8% surtax is priced in every tax-on run since the surtax build's U3 (a deliberately-OUT record until then).
    expect(keys).toContain('tax.niit')
    // Doc/meta/parked rows price nothing in a run — a directional flip on one must never
    // block a household (the NOT_RUN_CONSUMED contract, import-audited + source-bound below).
    expect(keys).not.toContain('tax.inOutRule')
    expect(keys).not.toContain('tax.mfjToSingleTransition')
    expect(keys).not.toContain('tax.legalBasis')
    // No state named ⇒ no state rows; no healthcare ⇒ no health rows.
    expect(keys.some((k) => k.startsWith('state.'))).toBe(false)
    expect(keys.some((k) => k.startsWith('health.'))).toBe(false)
  })

  it('an NC household consumes NC entries ONLY — a sibling state never rides along', () => {
    const keys = keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: 'NC' } }))
    expect(keys).toContain('state.ncRateSchedule')
    expect(keys).toContain('state.ncStandardDeduction')
    expect(keys.filter((k) => k.startsWith('state.nc'))).toHaveLength(7)
    expect(keys.some((k) => k.startsWith('state.pa'))).toBe(false)
    expect(keys.some((k) => k.startsWith('state.fl'))).toBe(false)
  })

  it('a state’s inherited-IRA treatment is consumed only by a run carrying an inherited IRA (U12)', () => {
    const ledger = {
      ownerBirthYear: 1945, ownerDeathYear: 2023, heirIndex: 0, balance: 0, openYear: 2026, openYearFigure: 0,
      takenInOpenYear: 0, earlierWithdrawals: [], pace: { kind: 'law-minimum' as const },
    }
    for (const state of ['NC', 'PA'] as const) {
      const key = `state.${state.toLowerCase()}InheritedDistribution`
      expect(keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: state } }))).not.toContain(key)
      expect(keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: state, inheritedIras: [ledger] } }))).toContain(key)
    }
  })

  it('a state’s two home-sale treatments are consumed only by a run whose one-time list carries a home sale (gap 5’s U8, narrowed at U9): never with no list, never by a gift-only run', () => {
    const gift = { year: 2030, cashReal: 100_000 }
    const sale = { year: 2031, cashReal: 200_000, homeSale: { soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: 1 } }
    for (const state of ['NC', 'PA'] as const) {
      const keys = [`state.${state.toLowerCase()}HomeSaleGainExcludable`, `state.${state.toLowerCase()}HomeSaleGainNotExcludable`]
      const without = keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: state } }))
      const giftOnly = keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: state, oneTimeInflows: [gift] } }))
      const withSale = keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: state, oneTimeInflows: [gift, sale] } }))
      for (const key of keys) {
        expect(without, key).not.toContain(key)
        expect(giftOnly, key).not.toContain(key)
        expect(withSale, key).toContain(key)
      }
    }
  })

  it("an 'elsewhere' / unpriced household consumes NO state entries (the disclosed-out posture)", () => {
    const keys = keysOf(makeParams({ overlay: { ...baseOverlay, retirementState: 'elsewhere' } }))
    expect(keys.some((k) => k.startsWith('state.'))).toBe(false)
  })

  it('the ACA regime flag selects EXACTLY one applicable-% table (one regime per run)', () => {
    const health: OverlayParams = { ...baseOverlay, healthcareEnabled: true }
    const statutory = keysOf(makeParams({ overlay: health }))
    expect(statutory).toContain('health.acaApplicablePercentage')
    expect(statutory).toContain('health.acaApplicablePercentage2027') // the coverage-year rows ride together (gap 6's U12)
    expect(statutory).not.toContain('health.acaApplicablePercentageEnhanced')
    const enhanced = keysOf(makeParams({ overlay: { ...health, enhancedSubsidies: true } }))
    expect(enhanced).toContain('health.acaApplicablePercentageEnhanced')
    expect(enhanced).not.toContain('health.acaApplicablePercentage')
    expect(enhanced).not.toContain('health.acaApplicablePercentage2027')
    // The poverty guidelines' rows are the denominator under BOTH regimes.
    for (const keys of [statutory, enhanced]) {
      expect(keys).toContain('health.federalPovertyGuidelines')
      expect(keys).toContain('health.federalPovertyGuidelines2026')
    }
  })

  it('the extras typical is consumed iff the priced extras stream is present (intake-baked)', () => {
    const health: OverlayParams = { ...baseOverlay, healthcareEnabled: true }
    expect(keysOf(makeParams({ overlay: health }))).not.toContain('health.medicareExtrasTypical')
    expect(
      keysOf(makeParams({ overlay: { ...health, medicareExtrasMonthly: [244] } })),
    ).toContain('health.medicareExtrasTypical')
  })

  it('the marketplace price lists are consumed where a marketplace premium is priced, by the state’s own list (note 26b)', () => {
    const priced = (retirementState?: OverlayParams['retirementState']): string[] =>
      keysOf(makeParams({ overlay: { ...baseOverlay, healthcareEnabled: true, enrolledPremium: [12_000], slcsp: [12_000], ...(retirementState !== undefined ? { retirementState } : {}) } })).filter((k) => k.startsWith('marketplace.'))
    expect(priced('NC')).toEqual(['marketplace.marketplaceCountyPrices'])
    expect(priced('PA')).toEqual(['marketplace.marketplaceStateAverages'])
    expect(priced('elsewhere')).toEqual([])
    expect(priced()).toEqual([])
    const medicareOnly = keysOf(makeParams({ overlay: { ...baseOverlay, healthcareEnabled: true, retirementState: 'NC' } }))
    expect(medicareOnly.filter((k) => k.startsWith('marketplace.')), 'a run on Medicare alone buys nothing there').toEqual([])
  })

  it('healthcare ON never pulls the doc/parked health rows (and DOES pull the now-sourced trend)', () => {
    const keys = keysOf(
      makeParams({ overlay: { ...baseOverlay, healthcareEnabled: true, medicareExtrasMonthly: [244] } }),
    )
    for (const doc of [
      'health.acaPtc',
      'health.partA2026',
      'health.magiDefinitions',
      'health.hsaFourthBucketRules',
      'health.obbbaHsa2026',
      'health.acaEnhancedSubsidyStatus', // its OWN clause (aca-freshness) owns it
    ]) {
      expect(keys, `${doc} must not join the pinning walk`).not.toContain(doc)
    }
    // The trend sourcing unit: `medicareCostTrend` is SOURCED and the per-year Part-B pricing
    // consumes it (`boundPartBPricingSchedule` in runTaxAwareDecumulation), so a healthcare-ON run
    // genuinely consumes the entry — it JOINS the pinning walk (pinned, so it neither blocks nor
    // discloses; presence here is the consumption record, insight 074).
    expect(keys).toContain('health.medicareCostTrend')
  })

  it('a positive PIA pulls the Social Security family (FRA tables ride via their accessor)', () => {
    const none = keysOf(makeParams())
    expect(none.some((k) => k.startsWith('socialSecurity.'))).toBe(false)
    const withPia = keysOf(makeParams({ people: [{ ...P65, pia: 24_000 }] }))
    expect(withPia).toContain('socialSecurity.fullRetirementAge')
    expect(withPia).toContain('socialSecurity.workerReduction')
    expect(withPia).not.toContain('socialSecurity.deemedFilingDobCutoff') // code-embodied doc row
  })

  it('the accumulation construct pulls the contribution-ceiling family (intake-baked streams)', () => {
    const acc: OverlayParams = {
      ...baseOverlay,
      accumulation: { contributionsByPerson: [[]] },
    } as unknown as OverlayParams
    for (const year of ['2026', '2027']) {
      for (const limit of ['employerPlan', 'ira', 'annualAdditions415c', 'hsa']) {
        expect(keysOf(makeParams({ overlay: acc }))).toContain(`contributions.${limit}${year}`)
        expect(keysOf(makeParams({ overlay: baseOverlay }))).not.toContain(`contributions.${limit}${year}`)
      }
    }
  })

  it('the working-years family is consumed iff the construct carries W (the pay check’s key — U5’s family rule)', () => {
    const family = Object.keys(ALL_CONSTANTS).filter((k) => k.startsWith('workingYears.'))
    expect(family.length, 'the payroll and earnings-test keys, 2026’s and 2027’s').toBe(8)
    const health: OverlayParams = { ...baseOverlay, healthcareEnabled: true }
    // A spine run (no construct) and a W-absent date candidate (the construct, no W) read none of it.
    expect(keysOf(makeParams({ overlay: health })).filter((k) => k.startsWith('workingYears.'))).toEqual([])
    const noW: OverlayParams = { ...health, accumulation: { contributionsByPerson: [{}] } }
    expect(keysOf(makeParams({ overlay: noW })).filter((k) => k.startsWith('workingYears.'))).toEqual([])
    // A W-present candidate reads every one of them (W = 0 is still W: the key is presence).
    for (const W of [52_000, 0]) {
      const withW: OverlayParams = { ...health, accumulation: { contributionsByPerson: [{}], workingYearCostReal: W } }
      expect(keysOf(makeParams({ overlay: withW })).filter((k) => k.startsWith('workingYears.')).sort(), `W = ${W}`).toEqual([...family].sort())
    }
  })

  it('the yield table is consumed iff a TAX-ON run carries the taxable yield profile (the yearly yield build’s U3: intake-baked)', () => {
    const family = Object.keys(ALL_CONSTANTS).filter((k) => k.startsWith('yieldTable.'))
    expect(family, '[non-vacuity] the table has rows').toEqual(['yieldTable.stocks', 'yieldTable.bonds', 'yieldTable.cash'])
    const rates = { ordinary: 0.01, qualified: 0.005, capitalGainDistributions: 0, taxFree: 0 }
    const taxableYield = { pool: rates, built: rates }
    const yieldKeys = (overlay: OverlayParams | undefined): string[] =>
      keysOf(makeParams(overlay === undefined ? {} : { overlay })).filter((k) => k.startsWith('yieldTable.'))
    expect(yieldKeys({ ...baseOverlay, taxableYield }).sort()).toEqual([...family].sort())
    // No profile: nothing read the table (a hand-built overlay, or a run with no overlay at all).
    expect(yieldKeys(baseOverlay)).toEqual([])
    expect(yieldKeys(undefined)).toEqual([])
    // A tax-off run prices no yield, so it reads no table even if a profile rode along.
    expect(yieldKeys({ taxEnabled: false, rmdEnabled: true, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 1000, roth: 0 }, filing: 'mfj', taxableYield })).toEqual([])
  })

  it('solver.* calibration entries NEVER join the walk (their enforcement is the ε clause)', () => {
    const everything = makeParams({
      people: [{ ...P65, pia: 24_000 }],
      overlay: { ...baseOverlay, retirementState: 'NC', healthcareEnabled: true, medicareExtrasMonthly: [244] },
    })
    expect(keysOf(everything).some((k) => k.startsWith('solver.'))).toBe(false)
  })
})

// ---- SOURCE-BIND: the mapping rows against the live tree ------------------------------------

/** The consumption WITNESS for every includable family/entry whose read is not the plain
 *  entry-name import: {file, symbol}. A row here going red means the engine dropped or moved
 *  the read — the mapping (and this table) must move in the same change. */
const WITNESSES: ReadonlyArray<readonly [key: string, file: string, symbol: string]> = [
  // Since the 2027 figures: the brackets, deductions, age-65 additions and gains lines are read through their tax-year keyed
  // list, by the one builder of a year's tables (`constants.shape` pins that each row holds its own registry entries).
  ['tax.ordinaryBracketsMFJ', 'src/engine/taxCore.ts', 'federalTaxTablesByYear'],
  ['tax.ordinaryBracketsMFJ2027', 'src/engine/taxCore.ts', 'federalTaxTablesByYear'],
  // U16 §S1 — the RMD divisor + start-age reads re-homed to @engine/rmd (the ONE producer shared with
  // the live solve anchor deriver); the mapping's witness moves with the consumption (source-bind law).
  ['tax.uniformLifetimeTableDivisors', 'src/engine/rmd.ts', 'uniformLifetimeTableDivisors'],
  ['tax.jointLifeLastSurvivorTable', 'src/engine/rmd.ts', 'jointLifeLastSurvivorTable'],
  // U11 (gap 3): the inherited IRA's divisor, read by the producer's lookup (`singleLifeExpectancy`).
  ['tax.singleLifeTable', 'src/engine/rmd.ts', 'singleLifeTable'],
  ['tax.seniorBonus', 'src/engine/taxCore.ts', 'seniorBonus'],
  ['tax.capitalGainsBreakpoints', 'src/engine/taxCore.ts', 'federalTaxTablesByYear'],
  ['tax.capitalGainsBreakpoints2027', 'src/engine/taxCore.ts', 'federalTaxTablesByYear'],
  ['tax.ssProvisionalThresholds', 'src/engine/taxCore.ts', 'ssProvisionalThresholds'],
  ['tax.rmdStartAge', 'src/engine/rmd.ts', 'rmdStartAge'],
  // Gap 5's U8: the home-sale exclusion, read by its one producer (the year loop calls it from U9).
  ['tax.homeSaleExclusion', 'src/engine/homeSale.ts', 'homeSaleExclusion'],
  // Lane tax-b5: the yearly limit on a loss against other income, read by its one deflating reader.
  ['tax.capitalLossLimit', 'src/engine/capitalLoss.ts', 'capitalLossLimit'],
  // The surtax build's U3: the 3.8% surtax's rate and two lines, read by its one pricer (and the line helper beside it).
  ['tax.niit', 'src/engine/taxCore.ts', 'niit'],
  // Lane tax-b5: the yearly limit of a loss carried over, the itemizing figures and the gift from an IRA, each read by its
  // one pure module.
  ['tax.capitalLossLimit', 'src/engine/capitalLoss.ts', 'capitalLossLimit'],
  ['tax.saltCap', 'src/engine/itemized.ts', 'saltCap'],
  ['tax.homeLoanInterestLimit', 'src/engine/itemized.ts', 'homeLoanInterestLimit'],
  ['tax.charitableGiving', 'src/engine/itemized.ts', 'charitableGiving'],
  ['tax.medicalDeductionFloor', 'src/engine/itemized.ts', 'medicalDeductionFloor'],
  ['tax.itemizedDeductionCut', 'src/engine/itemized.ts', 'itemizedDeductionCut'],
  ['tax.iraGiftToCharity', 'src/engine/itemized.ts', 'iraGiftToCharity'],
  ['state.* (the whole priced-profile family)', 'src/engine/stateTax.ts', 'STATE_TAX_PROFILES'],
  // Gap 6's U12: the table rows and the guideline rows are read through their coverage-year keyed lists, in the one
  // home of the regime's table selection and the poverty line (`acaTableForCoverageYear`, `fplForHousehold`).
  // Note 26b: the prices B9 fills in, read by the list's own lookups, whose one reader outside the engine is intake's
  // (`src/intake/marketplaceFigures.ts`).
  ['marketplace.marketplaceCountyPrices', 'src/intake/marketplaceFigures.ts', 'countyMarketplaceQuote'],
  ['marketplace.marketplaceStateAverages', 'src/intake/marketplaceFigures.ts', 'stateAverageMarketplaceQuote'],
  ['marketplace.marketplaceStateAgeCurves', 'src/engine/constants/marketplacePrices.ts', 'marketplaceStateAgeCurves'],
  ['health.acaApplicablePercentage', 'src/engine/healthOverlay.ts', 'acaApplicablePercentageByCoverageYear'],
  ['health.acaApplicablePercentage2027', 'src/engine/healthOverlay.ts', 'acaApplicablePercentageByCoverageYear'],
  ['health.acaApplicablePercentageEnhanced', 'src/engine/healthOverlay.ts', 'acaApplicablePercentageEnhanced'],
  ['health.federalPovertyGuidelines', 'src/engine/healthOverlay.ts', 'federalPovertyGuidelinesByCoverageYear'],
  ['health.federalPovertyGuidelines2026', 'src/engine/healthOverlay.ts', 'federalPovertyGuidelinesByCoverageYear'],
  // The copay gate's D7 depth (b9-40): the readout's count of futures within reach of help with copays and deductibles
  // reads the line through the one predicate beside the poverty line (`withinCopayHelp`); observed, never priced.
  ['health.costSharingReductionCeiling', 'src/engine/healthOverlay.ts', 'costSharingReductionCeiling'],
  // The finish plan's step 8: how premiums and the household's required share grow, read by its two functions there.
  ['health.marketplaceCostTrend', 'src/engine/healthOverlay.ts', 'marketplaceCostTrend'],
  ['health.personalMedicalTrend', 'src/engine/healthOverlay.ts', 'personalMedicalTrend'],
  // Long-term care (Build 1): the growth rate, read by the one function that builds a person's cost series.
  ['health.longTermCareTrend', 'src/engine/longTermCare.ts', 'longTermCareTrend'],
  ['tax.chainedIndexGap', 'src/engine/taxCore.ts', 'chainedIndexGap'],
  ['health.irmaa', 'src/engine/taxOverlay.ts', 'irmaa'],
  // Gap 6's U5 step (2): the realized CPI-U windows the statute's line form indexes from, read by its one builder.
  ['health.cpiUAugustWindows', 'src/engine/healthOverlay.ts', 'cpiUAugustWindows'],
  // The Part B pricing's binding re-homed to healthOverlay's `boundPartBPricingSchedule` (2026-09-27 — the
  // ONE binding the bill site and the step card's crossing price both read); the witness moves with it.
  ['health.partB2026', 'src/engine/healthOverlay.ts', 'partB2026'],
  ['health.medicareCostTrend', 'src/engine/healthOverlay.ts', 'medicareCostTrend'], // the trend unit's consumption half (074)
  ['health.acaAgeRatingCurve', 'src/engine/healthOverlay.ts', 'acaAgeRatingCurve'],
  ['health.medicareExtrasTypical', 'src/intake/intakeMap.ts', 'medicareExtrasTypicalMonthly'],
  ['socialSecurity.fullRetirementAge', 'src/engine/socialSecurityBenefit.ts', 'fraMonthsForBirthYear'],
  ['socialSecurity.survivorFullRetirementAge', 'src/engine/socialSecurityBenefit.ts', 'fraMonthsForBirthYear'],
  ['socialSecurity.workerReduction', 'src/engine/socialSecurityBenefit.ts', 'workerReduction'],
  ['socialSecurity.spousalRate', 'src/engine/socialSecurityBenefit.ts', 'spousalRate'],
  // The deposit limits, read through the year's row (`contributionLimitsFor`).
  ['contributions.employerPlan2026', 'src/intake/sanity.ts', 'contributionLimitsFor'],
  ['contributions.employerPlan2027', 'src/intake/sanity.ts', 'contributionLimitsFor'],
  ['contributions.hsa2026', 'src/intake/sanity.ts', 'contributionLimitsFor'],
  ['contributions.hsa2027', 'src/intake/sanity.ts', 'contributionLimitsFor'],
  // The pay check's payroll keys (A3), each bound to the producer that reads it. The family's walk
  // rule (consumed iff the construct carries W) landed with the check (A6).
  ['workingYears.oasdiRate', 'src/engine/payrollTax.ts', 'oasdiRate'],
  ['workingYears.oasdiWageBase', 'src/engine/payrollTax.ts', 'workingYearsRowFor'],
  ['workingYears.oasdiWageBase2027', 'src/engine/payrollTax.ts', 'workingYearsRowFor'],
  ['workingYears.hiRate', 'src/engine/payrollTax.ts', 'hiRate'],
  ['workingYears.additionalMedicareTax', 'src/engine/payrollTax.ts', 'additionalMedicareTax'],
  // The pay check's earnings-test keys (A4), bound to the producer that reads them.
  ['workingYears.earningsTestExemptAmounts', 'src/engine/earningsTest.ts', 'workingYearsRowFor'],
  ['workingYears.earningsTestExemptAmounts2027', 'src/engine/earningsTest.ts', 'workingYearsRowFor'],
  ['workingYears.earningsTestWithholdingRates', 'src/engine/earningsTest.ts', 'earningsTestWithholdingRates'],
  // The yearly yield build's U3: the estimate's table, read by its one producer in intake (intake-baked into the profile).
  ['yieldTable.stocks', 'src/intake/taxableYield.ts', 'yieldTableStocks'],
  ['yieldTable.bonds', 'src/intake/taxableYield.ts', 'yieldTableBonds'],
  ['yieldTable.cash', 'src/intake/taxableYield.ts', 'yieldTableCash'],
] as const

/** Doc/meta/parked rows: NO run-layer (engine outside constants, or intake) file may import
 *  one. If a run-layer consumer appears, the NOT_RUN_CONSUMED set must shrink in that change. */
const EXCLUDED_ROWS = [
  'legalBasis',
  'mfjToSingleTransition',
  'inOutRule',
  'deemedFilingDobCutoff',
  'acaPtc',
  'partA2026',
  'magiDefinitions',
  'hsaFourthBucketRules',
  'obbbaHsa2026',
] as const

/** Crude but sufficient: strip block + line comments so doc mentions can't fake consumption. */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')

const importLinesOf = (src: string): string =>
  stripComments(src)
    .split('\n')
    .filter((l) => /^\s*(import\b|[A-Za-z0-9_$]+,?\s*$|\{|\})/.test(l))
    .join('\n')

describe('consumedConstants — SOURCE-BIND (the mapping tracks the live tree, never a hand list)', () => {
  const root = process.cwd()

  it('every includable row has its named consumption witness in place', () => {
    for (const [key, file, symbol] of WITNESSES) {
      const src = stripComments(readFileSync(join(root, file), 'utf8'))
      expect(new RegExp(`\\b${symbol}\\b`).test(src), `${key}: ${file} must still read ${symbol}`).toBe(true)
    }
  })

  it('every excluded (doc/meta/parked) row has NO run-layer consumer', async () => {
    const { readdirSync, statSync } = await import('node:fs')
    const files: string[] = []
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name)
        if (statSync(full).isDirectory()) {
          if (name === '__tests__' || full.includes(join('engine', 'constants'))) continue
          walk(full)
        } else if (/\.tsx?$/.test(name)) files.push(full)
      }
    }
    walk(join(root, 'src', 'engine'))
    walk(join(root, 'src', 'intake'))
    for (const name of EXCLUDED_ROWS) {
      const consumers = files.filter((f) =>
        new RegExp(`\\b${name}\\b`).test(importLinesOf(readFileSync(f, 'utf8'))),
      )
      expect(consumers, `${name} is excluded as doc/meta — no run-layer import may exist`).toEqual([])
    }
  })

  it('every NON-excluded registry entry in a walkable family is either witnessed here or a regime/presence-refined sibling', () => {
    // Completeness backstop: a NEW priced entry added to a walkable family must either gain a
    // witness row above (it will be consumed → include) or join NOT_RUN_CONSUMED (doc) — this
    // test names the unclassified stragglers so the classification is a conscious act.
    const witnessed = new Set(WITNESSES.map(([k]) => k.split(' ')[0]))
    const excluded = new Set<string>(EXCLUDED_ROWS)
    const stragglers = Object.keys(ALL_CONSTANTS).filter((key) => {
      const [family, name] = key.split('.') as [string, string]
      if (family === 'solver') return false // never walked — the ε clause owns them
      if (excluded.has(name)) return false
      if (witnessed.has(key)) return false
      if (family === 'state') return false // family-witnessed via STATE_TAX_PROFILES
      // Regime/presence-refined or sibling-witnessed rows (one witness per consumer file+symbol
      // family is enough to bind the read pattern):
      const siblingWitnessed = [
        'tax.ordinaryBracketsSingle',
        'tax.standardDeductionMFJ',
        'tax.standardDeductionSingle',
        'tax.age65AdditionMFJ',
        'tax.age65AdditionSingle',
        'tax.ordinaryBracketsSingle2027',
        'tax.standardDeductionMFJ2027',
        'tax.standardDeductionSingle2027',
        'tax.age65AdditionMFJ2027',
        'tax.age65AdditionSingle2027',
        'tax.stateIncomeTax',
        'socialSecurity.spouseReduction',
        'socialSecurity.delayedRetirementCredit',
        'socialSecurity.survivorReduction',
        'socialSecurity.ribLim',
        'contributions.ira2026',
        'contributions.annualAdditions415c2026',
        'contributions.ira2027',
        'contributions.annualAdditions415c2027',
        'health.acaEnhancedSubsidyStatus', // enforced by the token's OWN aca-freshness clause
      ]
      return !siblingWitnessed.includes(key)
    })
    expect(stragglers, 'unclassified registry entries — classify each (witness or doc-exclude)').toEqual([])
  })
})
