/**
 * The yearly yield charged (the yearly yield build's U4, commit B, `docs/plans/features/yearly-yield-build-spec.md`,
 * R2 to R4, R9 to R13, R20; KTD6 to KTD9, KTD17).
 *
 * THE RULE. Each funded year whose OPENING taxable balance is above $0 pays that balance times the running profile, in
 * four parts. It is reinvested: no cash, no second market draw, the whole of it added to the cost basis at the year's
 * top. Interest and non-qualified dividends are ordinary income; qualified dividends and capital-gain distributions are
 * taxed at the long-term rates stacked on ordinary income; every taxable part is investment income for the 3.8% surtax
 * and sits in AGI, §86's provisional income, both health incomes and a priced state's own channel; tax-free interest
 * (typed only) sits in §86's provisional income and both health incomes, and nowhere else.
 *
 * THE ORACLE IS THE FORM (DND 012, insight 137). Every expected figure is worked here, line by line, from Form 1040's
 * Qualified Dividends and Capital Gain Tax Worksheet, Pub 915 Worksheet 1 and Form 8960, on the year's own printed table
 * read from the constants (never re-typed; from 2027 the 2027 table in 2026's dollars, `lawIn`), and the nominal hand
 * fixture keeps the household's own records in nominal dollars (the
 * dollars paid stay fixed; a year's value is its real value times that year's price level) and converts to real once.
 * No expected figure is read from the engine's own functions.
 *
 * WHAT THIS FILE CATCHES: the rule and its composition into a year's income, tax and basis. What it misses: a key-level
 * move on a seed, which `pnpm engine:identity` reads.
 */
import { describe, expect, it } from 'vitest'
import {
  reweightTaxableYield,
  runTaxAwareDecumulation,
  taxableYieldForYear,
  type HealthYearSink,
  type Household,
  type OverlayPerson,
  type PreparedWorkingYearFloor,
  type TaxOverlayConfig,
  type TaxYearInputs,
  type WorkingYearCashLines,
  type WorkingYearCheckTerms,
} from '@engine/taxOverlay'
import { stateIncomeTax } from '@engine/stateTax'
import { simulate, steadyFuture, type SimOutput } from '@engine/simulate'
import {
  capitalGainsBreakpoints,
  capitalGainsBreakpoints2027,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle,
  ordinaryBracketsSingle2027,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  standardDeductionSingle,
  standardDeductionSingle2027,
  type OrdinaryBracket,
} from '@engine/constants'
import { validationMarket } from '@engine/reference/methodology'
import type { AccountBuckets } from '@engine/sequencing'
import type { LedgerLoopRow, PersonInputs, SimulationParams, TaxableYieldProfile, TaxableYieldRates } from '@shared/model'

const TREND = medicareCostTrend.value
const ANCHOR = TREND.anchorYear
const TABLE_EDGE = ANCHOR + TREND.premiums.length

/** The independent closed-form price level of a calendar year against the anchor (`ssThresholdDeflation.test.ts`'s
 *  oracle): near-term years, then ultimate years, each by `Math.pow`. */
function level(calendarYear: number): number {
  if (calendarYear <= ANCHOR) return 1
  const nearYears = Math.min(calendarYear, TABLE_EDGE) - ANCHOR
  const ultimateYears = Math.max(0, calendarYear - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg, nearYears) * Math.pow(1 + TREND.cpiUltimate, ultimateYears)
}

const person = (birthYear: number): OverlayPerson => ({ birthYear })
const couple = (start = 2026, retirementState?: Household['retirementState']): Household => ({
  startCalendarYear: start,
  filing: 'mfj',
  owner: person(1966),
  spouse: person(1968),
  ...(retirementState !== undefined ? { retirementState } : {}),
})
const single = (start = 2026, birthYear = 1966): Household => ({ startCalendarYear: start, filing: 'single', owner: person(birthYear) })
const on = (household: Household, rmdEnabled = false): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled, household })
const emptySink = (): HealthYearSink => ({
  acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
})
const ROTH_FIRST = ['roth', 'taxable', 'pretax'] as const

/** AE4's typed rates: ordinary 0.75%, qualified 1.25%, capital-gain distributions 0.25%, tax-free 0.375%. */
const AE4: TaxableYieldRates = { ordinary: 0.0075, qualified: 0.0125, capitalGainDistributions: 0.0025, taxFree: 0.00375 }
/** AE6's estimate at its own readings (2.011% ordinary, 0.594% qualified; no distributions, no tax-free). */
const AE6: TaxableYieldRates = { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 }
/** A typed pool beside the estimate (every account typed): the profile the run carries. */
const typed = (pool: TaxableYieldRates, built: TaxableYieldRates = AE6): TaxableYieldProfile => ({ pool, built })
/** No typed form: the producer hands over the estimate itself as the pool (the same object). */
const estimate = (rates: TaxableYieldRates): TaxableYieldProfile => ({ pool: rates, built: rates })

interface Run {
  readonly household: Household
  readonly buckets: AccountBuckets
  readonly net: readonly number[]
  readonly basis: number
  readonly inputs?: TaxYearInputs
  readonly profile?: TaxableYieldProfile
  readonly policy?: 'proportional' | 'pre-tax-first' | 'custom' | 'bracket-fill'
  readonly rmd?: boolean
  readonly taxEnabled?: boolean
  readonly stock?: readonly number[]
  readonly bond?: readonly number[]
}

/** One overlay run at zero real returns unless told otherwise; the ledger rows and the health sink ride along. */
function run(r: Run) {
  const years = r.net.length
  const rows: LedgerLoopRow[] = []
  const health = emptySink()
  const taxOn = r.taxEnabled !== false
  const config: TaxOverlayConfig = taxOn ? on(r.household, r.rmd ?? false) : { taxEnabled: false, rmdEnabled: r.rmd ?? false, household: r.household }
  const policy = r.policy ?? 'custom'
  const out = runTaxAwareDecumulation(
    r.buckets,
    [...(r.stock ?? new Array<number>(years).fill(0))],
    [...(r.bond ?? new Array<number>(years).fill(0))],
    [...r.net],
    0.6,
    policy,
    config,
    {
      initialTaxableBasis: r.basis,
      ...r.inputs,
      ...(r.profile !== undefined ? { taxableYield: r.profile } : {}),
      ...(taxOn ? { ledgerOut: rows, healthOut: health } : {}),
    },
    policy === 'custom' ? [...ROTH_FIRST] : undefined,
  )
  return { out, rows, health }
}

// ---------------------------------------------------------------------------------------------
// The forms, typed line by line (the constants' printed table for the year asked).
// ---------------------------------------------------------------------------------------------

/** The printed federal figures a year reads, and what each is worth in the dollars of a plan built in 2026 (`keep`),
 *  counted by hand. Through 2026: Rev. Proc. 2025-32's 2026 figures as printed. From 2027: Rev. Proc. 2026-35's 2027
 *  figures, back one year at the Trustees' 2.41 %, then 0.28 % less for each year after 2027 (the chained index runs
 *  slower than prices: CBO, February 2026). The 2027 figures are not one multiple of the 2026 ones. */
const lawIn = (filing: 'mfj' | 'single', year: number) => {
  const joint = filing === 'mfj'
  return year < 2027
    ? {
        keep: 1,
        deduction: (joint ? standardDeductionMFJ : standardDeductionSingle).value,
        brackets: (joint ? ordinaryBracketsMFJ : ordinaryBracketsSingle).value,
        gains: capitalGainsBreakpoints.value[filing],
      }
    : {
        keep: 0.9972 ** (year - 2027) / 1.0241,
        deduction: (joint ? standardDeductionMFJ2027 : standardDeductionSingle2027).value,
        brackets: (joint ? ordinaryBracketsMFJ2027 : ordinaryBracketsSingle2027).value,
        gains: capitalGainsBreakpoints2027.value[filing],
      }
}

/** The year's Tax Table / Tax Computation Worksheet, each band's top × `keep`: each band's rate on the income inside it. */
const bracketTax = (taxable: number, brackets: readonly OrdinaryBracket[], keep: number): number => {
  let tax = 0
  let floor = 0
  for (const b of brackets) {
    const bandTop = b.upTo === null ? taxable : b.upTo * keep
    const top = Math.min(taxable, bandTop)
    if (top > floor) tax += (top - floor) * b.rate
    if (taxable <= bandTop) break
    floor = bandTop
  }
  return tax
}

/** Form 1040's Qualified Dividends and Capital Gain Tax Worksheet, lines 1–25, with no Social Security and no one 65 or
 *  over: `ordinary` is every ordinary-income item (Form 1040 lines 1 to 8 less the long-term items), `longTerm` is line 4
 *  (qualified dividends on line 2, plus line 3's capital gain: a sale's gain and capital-gain distributions). */
function worksheetTax(filing: 'mfj' | 'single', ordinary: number, longTerm: number, year: number): number {
  const { keep, deduction, brackets, gains: bp } = lawIn(filing, year)
  const line1 = Math.max(0, ordinary + longTerm - deduction * keep)
  const line4 = longTerm
  const line5 = Math.max(0, line1 - line4)
  const line7 = Math.min(line1, bp.zeroRateUpTo * keep)
  const line8 = Math.min(line5, line7)
  const line9 = line7 - line8
  const line10 = Math.min(line1, line4)
  const line12 = line10 - line9
  const line14 = Math.min(line1, bp.fifteenRateUpTo * keep)
  const line16 = Math.max(0, line14 - (line5 + line9))
  const line17 = Math.min(line12, line16)
  const line20 = line10 - (line9 + line17)
  const line23 = line17 * 0.15 + line20 * 0.2 + bracketTax(line5, brackets, keep)
  const line24 = bracketTax(line1, brackets, keep)
  return Math.min(line23, line24)
}

/** Form 8960: line 12 the net investment income, line 13 MAGI (AGI here: no foreign exclusion; tax-exempt interest is
 *  never in it), line 14 the threshold (frozen nominal, so over the year's price level), line 17 = 3.8% of line 16. */
function form8960(filing: 'mfj' | 'single', investment: number, magi: number, year: number): number {
  const line14 = (filing === 'mfj' ? 250_000 : 200_000) / level(year)
  const line16 = Math.min(investment, Math.max(0, magi - line14))
  return line16 * 0.038
}

// =============================================================================================
// AE3: no taxable money, no change (R4) — written before any yield case.
// =============================================================================================

describe('AE3: a run whose taxable ledger is $0 in every year keeps every figure (R4)', () => {
  it('the overlay: rows, the health sink and the result equal the profile-free run’s field for field, and no row carries a yield', () => {
    const base: Run = { household: couple(), buckets: { taxable: 0, pretax: 800_000, roth: 200_000 }, net: [40_000, 40_000, 40_000], basis: 0, policy: 'proportional', inputs: { ssBenefits: [30_000, 30_000, 30_000] } }
    const without = run(base)
    const withYield = run({ ...base, profile: typed(AE4) })
    expect(withYield.rows).toEqual(without.rows)
    expect(withYield.health).toEqual(without.health)
    expect(withYield.out).toEqual(without.out)
    for (const row of withYield.rows) expect('taxableYield' in row).toBe(false)
  })

  it('simulate: a tax-on run with $0 of taxable money in every year of every path emits the same distribution, readout and rows', () => {
    const PERSON: PersonInputs = { sex: 'male', currentAge: 66, birthYear: 1960, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }
    const params = (taxableYield?: TaxableYieldProfile): SimulationParams => ({
      initialPortfolio: 1_000_000,
      annualSpendingReal: 50_000,
      stockWeight: 0.5,
      people: [PERSON, { ...PERSON, sex: 'female' }],
      survivorSpendingRatio: 0.75,
      drawdownPolicy: 'proportional',
      market: validationMarket.value,
      paths: 64,
      maxHorizonYears: 10,
      longevityMode: 'fixed-horizon',
      overlay: {
        taxEnabled: true,
        rmdEnabled: false,
        startCalendarYear: 2026,
        buckets: { taxable: 0, pretax: 600_000, roth: 400_000 },
        filing: 'mfj',
        healthcareEnabled: true,
        irmaaMagiSeed: [60_000, 60_000],
        ...(taxableYield !== undefined ? { taxableYield } : {}),
      },
    })
    const dist = (o: SimOutput) => {
      if (o.indeterminate || o.infeasible) throw new Error(`unexpected: ${o.reason}`)
      return o.distribution
    }
    const a = dist(simulate(params(), 11, { healthReadout: true }))
    const b = dist(simulate(params(typed(AE4)), 11, { healthReadout: true }))
    expect(b).toEqual(a)
    const named = (p: SimulationParams) => dist(simulate({ ...p, paths: 1 }, 11, { namedFuture: steadyFuture(p), ledgerRows: true }))
    expect(named(params(typed(AE4))).ledgerRows).toEqual(named(params()).ledgerRows)
  })

  it('a year whose opening taxable balance is $0 carries no yield; the year after required-withdrawal excess builds some does', () => {
    // 76 in 2026 (born 1950): a required withdrawal larger than the year's need moves its excess to taxable.
    const { rows } = run({ household: single(2026, 1950), buckets: { taxable: 0, pretax: 500_000, roth: 0 }, net: [0, 0], basis: 0, rmd: true, policy: 'proportional', profile: estimate(AE6) })
    expect(rows[0]!.start.taxable).toBe(0)
    expect('taxableYield' in rows[0]!).toBe(false)
    expect(rows[1]!.start.taxable, 'premise: the excess reached taxable').toBeGreaterThan(0)
    expect(rows[1]!.taxableYield!.ordinary).toBeCloseTo(rows[1]!.start.taxable * 0.02011, 9)
  })
})

// =============================================================================================
// The nominal hand fixture (U4's execution note): three years in nominal dollars from the forms.
// =============================================================================================

describe('the nominal hand fixture: a typed account, a draw in each year, three years by the forms in nominal dollars, converted once', () => {
  // A joint return, both under 65, no Social Security, $320,000 a year of pension (ordinary income, never investment
  // income), a $1,000,000 brokerage account bought for $600,000, $50,000 of spending a year the account pays with the
  // year's tax on top. Its typed forms read 1.0% ordinary, 1.5% qualified, 0.5% capital-gain distributions and 0.2%
  // tax-free interest of the December 31 balance.
  const START = 2026
  const PENSION = 320_000
  const RATES: TaxableYieldRates = { ordinary: 0.01, qualified: 0.015, capitalGainDistributions: 0.005, taxFree: 0.002 }
  const got = run({
    household: couple(START),
    buckets: { taxable: 1_000_000, pretax: 0, roth: 0 },
    net: [50_000, 50_000, 50_000],
    basis: 600_000,
    policy: 'proportional',
    profile: typed(RATES),
    inputs: { ongoingTaxableGrossUp: [PENSION, PENSION, PENSION] },
  })

  // The household's own records, in each year's dollars.
  let basisNominal = 600_000
  let valueReal = 1_000_000
  const expected: { valueReal: number; ordinary: number; longTerm: number; investment: number; tax: number }[] = []
  for (let t = 0; t < 3; t++) {
    const year = START + t
    const L = level(year)
    const valueNominal = valueReal * L
    // The 1099s: each figure is the year's opening value (in that year's dollars) times its rate.
    const interestNominal = valueNominal * 0.01
    const qualifiedNominal = valueNominal * 0.015
    const distributionsNominal = valueNominal * 0.005
    const taxFreeNominal = valueNominal * 0.002
    // Reinvested: every dollar paid buys more shares at the year's top, so the dollars paid for the account rise by it.
    basisNominal += interestNominal + qualifiedNominal + distributionsNominal + taxFreeNominal
    const drawnReal = got.rows[t]!.draw.taxable
    const proceedsNominal = drawnReal * L
    const basisSold = basisNominal * (proceedsNominal / valueNominal) // Pub 550: the sold share's basis
    const gain = (proceedsNominal - basisSold) / L // Form 8949, column (h), into the engine's dollars once
    const ordinary = PENSION + interestNominal / L // Form 1040 lines 1 and 2b (taxable interest), in real dollars
    const longTerm = gain + (qualifiedNominal + distributionsNominal) / L // the worksheet's line 4 (line 2 + line 3)
    const investment = gain + (interestNominal + qualifiedNominal + distributionsNominal) / L // Form 8960 lines 1, 2a, 5a
    expected.push({
      valueReal,
      ordinary,
      longTerm,
      investment,
      tax: worksheetTax('mfj', ordinary, longTerm, year) + form8960('mfj', investment, ordinary + longTerm, year),
    })
    basisNominal -= basisSold
    valueReal -= drawnReal // zero real returns: the account keeps pace with prices and loses only the draw
  }

  it('premise: every year draws from the account, and its opening value is the hand ledger’s (the yield never moved the balance)', () => {
    for (let t = 0; t < 3; t++) {
      expect(got.rows[t]!.draw.taxable, `t=${t}`).toBeGreaterThan(0)
      expect(got.rows[t]!.start.taxable, `t=${t}`).toBeCloseTo(expected[t]!.valueReal, 6)
    }
  })

  it('each year’s ordinary income and long-term stack are the forms’ (AGI = their sum: tax-free interest is never in it)', () => {
    for (let t = 0; t < 3; t++) expect(got.health.agi[t]!, `t=${t}`).toBeCloseTo(expected[t]!.ordinary + expected[t]!.longTerm, 6)
  })

  it('each year’s investment income is Form 8960’s: interest, dividends and capital-gain distributions beside the sale’s gain', () => {
    for (let t = 0; t < 3; t++) expect(got.health.investmentIncome[t]!, `t=${t}`).toBeCloseTo(expected[t]!.investment, 6)
  })

  it('each year’s federal tax is the worksheet’s plus Form 8960’s (past the surtax line every year)', () => {
    for (let t = 0; t < 3; t++) {
      expect(expected[t]!.ordinary + expected[t]!.longTerm - 250_000 / level(START + t), `t=${t}: past the line`).toBeGreaterThan(expected[t]!.investment)
      expect(got.rows[t]!.taxPaid, `t=${t}`).toBeCloseTo(expected[t]!.tax, 4)
    }
  })

  it('the end basis is the dollars still paid for what is left, the reinvested yield included, in the next year’s prices', () => {
    expect(got.out.finalTaxableBasis).toBeCloseTo(basisNominal / level(START + 3), 6)
  })

  it('each funded row carries the year’s yield, each part, the tax-free interest included', () => {
    for (let t = 0; t < 3; t++) {
      const v = expected[t]!.valueReal
      const y = got.rows[t]!.taxableYield!
      expect(y.ordinary, `t=${t}`).toBeCloseTo(v * 0.01, 6)
      expect(y.qualified, `t=${t}`).toBeCloseTo(v * 0.015, 6)
      expect(y.capitalGainDistributions, `t=${t}`).toBeCloseTo(v * 0.005, 6)
      expect(y.taxFree, `t=${t}`).toBeCloseTo(v * 0.002, 6)
    }
  })
})

// =============================================================================================
// AE5: each part reaches exactly its reads (R2, R3, R9, R10).
// =============================================================================================

describe('AE5: AE4’s rates on a $480,000 opening balance reach exactly the reads the plan’s table gives each part', () => {
  // A joint return, both under 65, $40,000 of Social Security, nothing spent, the year's tax (here $0) paid from Roth.
  // The yield: ordinary $3,600, qualified $6,000, distributions $1,200, tax-free $1,800.
  // Pub 915 Worksheet 1 with the yield: line 1 benefits 40,000; line 2 half 20,000; line 3 other income 10,800 (the
  // taxable yield); line 4 tax-exempt interest 1,800; line 6 combined 32,600; line 8 base 32,000; line 9 600; line 10
  // 12,000; line 11 0; line 12 600; line 13 300; line 14 300; line 16 300; line 17 34,000; line 18 = 300 taxable.
  // Without it: line 6 = 20,000, under the base, so 0 taxable.
  const at = (profile?: TaxableYieldProfile) =>
    run({ household: couple(), buckets: { taxable: 480_000, pretax: 0, roth: 1_000_000 }, net: [0], basis: 480_000, profile, inputs: { ssBenefits: [40_000] } })
  const without = at()
  const withYield = at(typed(AE4))

  it('the row carries each part: ordinary $3,600, qualified $6,000, distributions $1,200, tax-free $1,800', () => {
    const y = withYield.rows[0]!.taxableYield!
    expect(y.ordinary).toBeCloseTo(3_600, 9)
    expect(y.qualified).toBeCloseTo(6_000, 9)
    expect(y.capitalGainDistributions).toBeCloseTo(1_200, 9)
    expect(y.taxFree).toBeCloseTo(1_800, 9)
    expect('taxableYield' in without.rows[0]!).toBe(false)
  })

  it('AGI rises by $10,800 plus the $300 of benefits it pulls into tax; investment income by $10,800; the tax-free interest is never AGI', () => {
    expect(without.health.agi[0]).toBe(0)
    expect(withYield.health.agi[0]!).toBeCloseTo(10_800 + 300, 9)
    expect(withYield.health.investmentIncome[0]! - without.health.investmentIncome[0]!).toBeCloseTo(10_800, 9)
    expect(withYield.health.taxFreeInterest[0]!).toBeCloseTo(1_800, 9)
  })

  it('the marketplace income rises by $12,600 (the full benefit was already in it); the Medicare income by $12,600 plus the $300 of benefits', () => {
    expect(withYield.health.acaMagi[0]! - without.health.acaMagi[0]!).toBeCloseTo(12_600, 9)
    expect(withYield.health.irmaaMagi[0]! - without.health.irmaaMagi[0]!).toBeCloseTo(12_600 + 300, 9)
  })

  it('the basis rises by $12,600 at the year’s top while the balance does not move; the tax here is $0 (the deduction shelters it all)', () => {
    expect(withYield.rows[0]!.end.taxable).toBeCloseTo(480_000, 6)
    expect(withYield.out.finalTaxableBasis).toBeCloseTo((480_000 + 12_600) / level(2027), 6)
    expect(without.out.finalTaxableBasis).toBeCloseTo(480_000 / level(2027), 6)
    expect(withYield.rows[0]!.taxPaid).toBe(0)
  })
})

describe('tax-free interest: §86, the marketplace income and the Medicare income read it; AGI, the federal tax and the surtax do not', () => {
  const TAX_FREE_ONLY: TaxableYieldRates = { ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 0.005 }
  // $400,000 × 0.5% = $2,000 of tax-free interest. A couple past the surtax line on a $300,000 pension: the interest
  // moves no tax figure at all.
  it('with no Social Security: both health incomes rise by $2,000; AGI, investment income and the tax are unmoved bit for bit', () => {
    const at = (profile?: TaxableYieldProfile) =>
      run({ household: couple(), buckets: { taxable: 400_000, pretax: 0, roth: 2_000_000 }, net: [0], basis: 400_000, profile, inputs: { ongoingTaxableGrossUp: [300_000] } })
    const a = at()
    const b = at(typed(TAX_FREE_ONLY))
    expect(b.health.acaMagi[0]! - a.health.acaMagi[0]!).toBeCloseTo(2_000, 9)
    expect(b.health.irmaaMagi[0]! - a.health.irmaaMagi[0]!).toBeCloseTo(2_000, 9)
    expect(Object.is(b.health.agi[0], a.health.agi[0])).toBe(true)
    expect(Object.is(b.health.investmentIncome[0], a.health.investmentIncome[0])).toBe(true)
    expect(Object.is(b.rows[0]!.taxPaid, a.rows[0]!.taxPaid)).toBe(true)
  })

  it('with Social Security in §86’s 50% phase: the provisional income carries it, so the taxable benefit rises by Pub 915’s half of it, and AGI by only that', () => {
    // $30,000 of benefits, $20,000 of pension: line 6 = 20,000 + 15,000 = 35,000 → 0.5 × 3,000 = 1,500 taxable.
    // With $2,000 of tax-exempt interest on line 4: 37,000 → 0.5 × 5,000 = 2,500. AGI rises by 1,000, not by 2,000.
    const at = (profile?: TaxableYieldProfile) =>
      run({ household: couple(), buckets: { taxable: 400_000, pretax: 0, roth: 2_000_000 }, net: [0], basis: 400_000, profile, inputs: { ongoingTaxableGrossUp: [20_000], ssBenefits: [30_000] } })
    const a = at()
    const b = at(typed(TAX_FREE_ONLY))
    expect(a.health.agi[0]!).toBeCloseTo(20_000 + 1_500, 9)
    expect(b.health.agi[0]!).toBeCloseTo(20_000 + 2_500, 9)
    expect(b.health.irmaaMagi[0]!).toBeCloseTo(20_000 + 2_500 + 2_000, 9)
    expect(b.health.acaMagi[0]!).toBeCloseTo(20_000 + 30_000 + 2_000, 9)
  })
})

// =============================================================================================
// AE10 and AE11: the state's channel and the surtax.
// =============================================================================================

describe('AE10: a $10,800 taxable yield in a 2026 year — NC $430.92, PA $331.56 at any age, FL $0; tax-free interest in no state’s base', () => {
  // The pure pricer: a base already above NC's deduction ($100,000 of pension).
  const ctx = (state: 'NC' | 'PA' | 'FL', minLivingAge: number) => ({
    state,
    filing: 'mfj' as const,
    calendarYear: 2026,
    priceShift: 0 as const,
    pretaxDistribution: 0,
    conversion: 0,
    ongoingTaxable: 100_000,
    realizedGain: 0,
    ssBenefitTaxable: 0,
    minLivingAge,
  })
  it('the state pricer on its own channel', () => {
    const rise = (state: 'NC' | 'PA' | 'FL', age: number) => stateIncomeTax({ ...ctx(state, age), taxableYield: 10_800 }) - stateIncomeTax(ctx(state, age))
    expect(rise('NC', 60)).toBeCloseTo(430.92, 9)
    expect(rise('PA', 50), 'under 59½').toBeCloseTo(331.56, 9)
    expect(rise('PA', 62), 'over 59½').toBeCloseTo(331.56, 9)
    expect(rise('FL', 60)).toBe(0)
  })

  it('through the year loop: AE5’s yield (its $1,800 of tax-free interest included) adds $430.92 of NC tax and $331.56 of PA tax, at either age, and none in FL', () => {
    // The year's tax is paid from Roth, so the state's own tax is the run's tax less the same run in an unpriced state.
    const stateTax = (state: 'NC' | 'PA' | 'FL', birthYears: [number, number], profile?: TaxableYieldProfile) => {
      const household = (rs?: Household['retirementState']): Household => ({ ...couple(2026, rs), owner: person(birthYears[0]), spouse: person(birthYears[1]) })
      const r = (rs?: Household['retirementState']) =>
        run({ household: household(rs), buckets: { taxable: 480_000, pretax: 0, roth: 2_000_000 }, net: [0], basis: 480_000, profile, inputs: { ongoingTaxableGrossUp: [100_000] } }).rows[0]!.taxPaid
      return r(state) - r('elsewhere')
    }
    const rise = (state: 'NC' | 'PA' | 'FL', ages: [number, number]) => stateTax(state, ages, typed(AE4)) - stateTax(state, ages)
    expect(rise('NC', [1966, 1968])).toBeCloseTo(430.92, 6)
    expect(rise('PA', [1976, 1978]), 'both under 59½').toBeCloseTo(331.56, 6)
    expect(rise('PA', [1964, 1966]), 'both over 59½').toBeCloseTo(331.56, 6)
    expect(rise('FL', [1966, 1968])).toBe(0)
  })
})

describe('AE11: a joint 2026 return with MAGI $240,000 and $5,000 of investment income — AE5’s yield takes the surtax from $0 to $30.40', () => {
  // $240,000 of ongoing income, $5,000 of it rent (investment income); the year's tax paid from Roth; no Social Security.
  const at = (profile?: TaxableYieldProfile) =>
    run({
      household: couple(),
      buckets: { taxable: 480_000, pretax: 0, roth: 3_000_000 },
      net: [0],
      basis: 480_000,
      profile,
      inputs: { ongoingTaxableGrossUp: [240_000], ongoingInvestmentGrossUp: [5_000] },
    }).rows[0]!.taxPaid
  it('Form 8960 by hand: before, MAGI is under the line (line 16 = 0); after, MAGI $250,800 and investment income $15,800, so line 16 = $800 and line 17 = $30.40', () => {
    expect(form8960('mfj', 5_000, 240_000, 2026)).toBe(0)
    expect(form8960('mfj', 15_800, 250_800, 2026)).toBeCloseTo(30.4, 9)
    expect(at()).toBeCloseTo(worksheetTax('mfj', 240_000, 0, 2026), 6)
    // The worksheet with the yield: ordinary 243,600 (its $3,600 of interest), line 4 = $7,200 of qualified dividends and
    // distributions, so the whole return reads the worksheet plus the surtax's $30.40.
    expect(at(typed(AE4))).toBeCloseTo(worksheetTax('mfj', 243_600, 7_200, 2026) + 30.4, 6)
  })
})

// =============================================================================================
// AE12: the clamped working year (R12; insight 197: I = 0 first, and no state priced).
// =============================================================================================

describe('AE12: in a clamped working year the yield is the portfolio’s own income — the floor’s readings keep their bits', () => {
  const H = 2
  const terms = (investmentIncome: number): WorkingYearCheckTerms => ({
    wagesByPerson: [90_000],
    ongoingGross: 0,
    ownDeposits: 6_000,
    workingYearCost: 60_000,
    ongoingTaxable: 0,
    investmentIncome,
    allAlive: true,
  })
  const go = (I: number, state: Household['retirementState'] | undefined, profile?: TaxableYieldProfile) => {
    const prepared: PreparedWorkingYearFloor[] = []
    const composed: WorkingYearCashLines[] = []
    const outside = { ordinaryBase: 84_000, investmentIncome: I, ordinaryBaseInvestment: 0 }
    const household: Household = { ...single(2026, 1976), ...(state !== undefined ? { retirementState: state } : {}) }
    const result = run({
      household,
      buckets: { taxable: 300_000, pretax: 200_000, roth: 0 },
      net: [0, 0],
      basis: 300_000,
      policy: 'pre-tax-first',
      profile,
      inputs: {
        contributions: Array.from({ length: H }, () => ({ taxableByPerson: [0], pretaxByPerson: [6_000], rothByPerson: [0], hsaByPerson: [0] })),
        bridgeYearMask: [true, true],
        workingYearOutsideIncome: [outside, outside],
        workingYearCheck: [terms(I), terms(I)],
        irmaaMagiOverride: [90_000, 90_000],
        _workingYearProbe: { floorPrepared: (_t, f) => prepared.push(f), checkComposed: (_t, _f, lines) => composed.push(lines) },
      },
    })
    return { ...result, prepared, composed }
  }
  it('the portfolio’s increment by the forms: $250,000 of pay past the single line, AE5’s yield on $480,000, the tax paid from Roth — T(B + P) − T(B), the surtax on all $10,800 of the yield', () => {
    // B = $250,000 of pay (never investment income), I = 0, no Social Security, so T(0, ss) = 0. P is the yield alone:
    // ordinary $3,600, long-term $7,200, investment income $10,800 (Form 8960 lines 1, 2a and 5a). MAGI with it is
    // $260,800, $60,800 past the $200,000 line, so line 16 is the whole $10,800 and line 17 $410.40.
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation({ taxable: 480_000, pretax: 0, roth: 1_000_000 }, [0], [0], [0], 0.6, 'custom', on(single(2026, 1976)), {
      initialTaxableBasis: 480_000,
      taxableYield: typed(AE4),
      contributions: [{ taxableByPerson: [0], pretaxByPerson: [0], rothByPerson: [0], hsaByPerson: [0] }],
      bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: 250_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      ledgerOut: rows,
    }, [...ROTH_FIRST])
    const increment =
      worksheetTax('single', 253_600, 7_200, 2026) - worksheetTax('single', 250_000, 0, 2026) + form8960('single', 10_800, 260_800, 2026) - form8960('single', 0, 250_000, 2026)
    expect(form8960('single', 10_800, 260_800, 2026)).toBeCloseTo(410.4, 9)
    expect(rows[0]!.taxPaid).toBeCloseTo(increment, 6)
  })

  /** One clamped 2026 working year, single, AE4's yield on a $300,000 brokerage account bought for $300,000, nothing
   *  spent, the year's tax paid from Roth — so the draw that pays it adds no income to any base, and every figure the
   *  year's tax moves by is the yield's alone. I = 0 (the floor's one reading). */
  const clampedRothYear = (o: { pay: number; birthYear: number; state?: Household['retirementState']; ss?: number; profile?: TaxableYieldProfile }) => {
    const rows: LedgerLoopRow[] = []
    const health = emptySink()
    const household: Household = { ...single(2026, o.birthYear), ...(o.state !== undefined ? { retirementState: o.state } : {}) }
    runTaxAwareDecumulation({ taxable: 300_000, pretax: 0, roth: 1_000_000 }, [0], [0], [0], 0.6, 'custom', on(household), {
      initialTaxableBasis: 300_000,
      ...(o.profile !== undefined ? { taxableYield: o.profile } : {}),
      ...(o.ss !== undefined ? { ssBenefits: [o.ss] } : {}),
      contributions: [{ taxableByPerson: [0], pretaxByPerson: [0], rothByPerson: [0], hsaByPerson: [0] }],
      bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: o.pay, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      ledgerOut: rows,
      healthOut: health,
    }, [...ROTH_FIRST])
    return { row: rows[0]!, health }
  }

  it('the state’s channel by hand: $84,000 of pay, AE4’s yield on $300,000, the tax paid from Roth — NC adds $269.325 and PA $207.225; the tax-free interest enters neither', () => {
    // The yield: ordinary $2,250 (0.75%), qualified $3,750 (1.25%), distributions $750 (0.25%), tax-free $1,125 (0.375%).
    // A state taxes the three taxable parts (Form 1040 lines 2b, 3b and 7): $2,250 + $3,750 + $750 = $6,750; the $1,125
    // of tax-free interest enters no state's base.
    // NC (D-400, AGI-derived): the $84,000 of pay already fills NC's $12,750 single deduction, so every one of the
    // $6,750 is taxed at 2026's 3.99%: 6,750 × 3.99% = $269.325.
    // PA (PA-40, class-based): interest and dividends at 3.07% with no deduction, at any age (the earner here is 50, under
    // 59½): 6,750 × 3.07% = $207.225. Pay is a class PA prices inside the pay check, never here.
    // Federal, the same in every state (Roth pays the tax, so no draw is income): the worksheet's increment on the
    // yield alone. Ordinary $84,000 → $86,250 sits in the 22% band, and the $4,500 of long-term income stacks above the
    // 0% line, so 2,250 × 22% + 4,500 × 15% = $495 + $675 = $1,170.
    const federal = worksheetTax('single', 84_000 + 2_250, 4_500, 2026) - worksheetTax('single', 84_000, 0, 2026)
    expect(federal).toBeCloseTo(1_170, 9)
    const paid = (state?: Household['retirementState'], profile?: TaxableYieldProfile) => clampedRothYear({ pay: 84_000, birthYear: 1976, state, profile }).row.taxPaid
    // Without the yield the portfolio adds nothing: $0 of tax in every state (the pay's own tax rides the floor).
    for (const state of [undefined, 'NC', 'PA'] as const) expect(paid(state), `${state ?? 'no state priced'}, no yield`).toBe(0)
    expect(paid(undefined, typed(AE4)), 'no state priced').toBeCloseTo(federal, 6)
    expect(paid('NC', typed(AE4)) - paid(undefined, typed(AE4)), 'NC: 3.99% × $6,750').toBeCloseTo(269.325, 6)
    expect(paid('PA', typed(AE4)) - paid(undefined, typed(AE4)), 'PA: 3.07% × $6,750').toBeCloseTo(207.225, 6)
    expect(paid('NC', typed(AE4))).toBeCloseTo(1_170 + 269.325, 6)
  })

  it('§86 by hand: $20,000 of pay and $24,000 of Social Security, AE4’s yield on $300,000 — the tax-free interest sits in Pub 915’s line 4, so $9,493.75 of the benefit is taxable', () => {
    // Single, 64 in 2026 (no age-65 deduction), the tax paid from Roth. 2026 is the anchor year, so §86's frozen
    // $25,000 / $34,000 lines are the statute's own figures.
    // Pub 915 Worksheet 1, with the yield:
    //   line 1  benefits                                                    24,000
    //   line 2  half of line 1                                              12,000
    //   line 3  wages 20,000 + interest 2,250 + dividends 3,750 + distributions 750 = 26,750
    //   line 4  tax-exempt interest (AE4's 0.375% of $300,000)               1,125
    //   line 5  lines 2 + 3 + 4                                             39,875
    //   line 6  adjustments 0; line 7 = 39,875
    //   line 8  base amount (single)                                        25,000
    //   line 9  line 7 − line 8                                             14,875
    //   line 10                                                              9,000
    //   line 11 line 9 − line 10                                             5,875
    //   line 12 smaller of line 9 or line 10                                 9,000
    //   line 13 half of line 12                                              4,500
    //   line 14 smaller of line 2 or line 13                                 4,500
    //   line 15 85% of line 11                                               4,993.75
    //   line 16 lines 14 + 15                                                9,493.75
    //   line 17 85% of line 1                                               20,400
    //   line 18 taxable benefits, smaller of 16 or 17                        9,493.75
    // Dropping line 4 would read line 5 = 38,750, line 11 = 4,750, line 16 = 4,500 + 4,037.50 = 8,537.50: $956.25 short.
    // Without the yield (pay alone): line 5 = 12,000 + 20,000 = 32,000, line 9 = 7,000, line 11 = 0, line 13 = 3,500,
    // so line 18 = 3,500.
    const without = clampedRothYear({ pay: 20_000, birthYear: 1962, ss: 24_000 })
    const withYield = clampedRothYear({ pay: 20_000, birthYear: 1962, ss: 24_000, profile: typed(AE4) })
    // The sink's AGI in a clamped year is the portfolio's income plus the year's taxable benefit (the pay rides the
    // floor): $0 + 3,500 without; $2,250 + $4,500 + $9,493.75 with.
    expect(without.health.agi[0]!).toBeCloseTo(3_500, 9)
    expect(withYield.health.agi[0]!).toBeCloseTo(6_750 + 9_493.75, 9)
    // The tax the portfolio funds: the return with the yield less the return on the pay alone (T(0, ss) = $0: $12,000
    // of provisional income is under the line). With it, ordinary 20,000 + 2,250 + 9,493.75 = 31,743.75 and $4,500
    // of long-term income, all inside the 0% band (taxable income $20,143.75 < $49,450). Without, ordinary
    // 20,000 + 3,500 = 23,500. So $1,629.25 − $740 = $889.25.
    const increment = worksheetTax('single', 20_000 + 2_250 + 9_493.75, 4_500, 2026) - worksheetTax('single', 20_000 + 3_500, 0, 2026)
    expect(increment).toBeCloseTo(889.25, 9)
    expect(withYield.row.taxPaid).toBeCloseTo(increment, 6)
    expect(without.row.taxPaid).toBe(0)
  })

  // I = 0 first (the floor's one-reading branch), then I = $21,000 (three readings); with no state priced, then NC.
  for (const I of [0, 21_000]) {
    for (const state of [undefined, 'NC'] as const) {
      it(`I = ${I}, ${state ?? 'no state priced'}: each reading’s bases and base tax, and the check’s lines, equal the yield-free run’s bit for bit; the yield lands in the portfolio’s tax`, () => {
        const without = go(I, state)
        const withYield = go(I, state, typed(AE4))
        expect(withYield.prepared, 'the floor, reading by reading').toEqual(without.prepared)
        expect(withYield.prepared[0]!.readings.length).toBe(I === 0 ? 1 : 3)
        expect(withYield.composed, 'the check’s lines (its tax on the outside income included)').toEqual(without.composed)
        for (let t = 0; t < H; t++) {
          expect(withYield.rows[t]!.workingYear!.taxOnOutsideIncome, `t=${t}: never the check's tax line`).toBe(without.rows[t]!.workingYear!.taxOnOutsideIncome)
          expect(withYield.rows[t]!.taxPaid, `t=${t}: the portfolio's increment carries the yield's tax`).toBeGreaterThan(without.rows[t]!.taxPaid + 1_000)
          expect('taxableYield' in withYield.rows[t]!).toBe(true)
        }
      })
    }
  }
})

// =============================================================================================
// AE9: the re-weighting (KTD7).
// =============================================================================================

describe('AE9: the profile is re-weighted by dollars only when run-built money lands (R7, R8; KTD7)', () => {
  it('the arithmetic: AE8’s profile on $400,000 kept and $100,000 of required-withdrawal excess at AE6’s estimate → 1.4044% ordinary, 0.8376% qualified', () => {
    // By hand: (400,000 × 1.25275% + 100,000 × 2.011%) ÷ 500,000 = (5,011 + 2,011) ÷ 500,000 = 1.4044%;
    // (400,000 × 0.8985% + 100,000 × 0.594%) ÷ 500,000 = (3,594 + 594) ÷ 500,000 = 0.8376%.
    const ae8: TaxableYieldRates = { ordinary: 0.0125275, qualified: 0.008985, capitalGainDistributions: 0, taxFree: 0 }
    const next = reweightTaxableYield(ae8, AE6, 400_000, 100_000)
    expect(next.ordinary).toBeCloseTo(0.014044, 14)
    expect(next.qualified).toBeCloseTo(0.008376, 14)
    expect(next.capitalGainDistributions).toBe(0)
    expect(next.taxFree).toBe(0)
  })

  it('nothing landing, or a running profile already the estimate: nothing is computed (the same object back)', () => {
    const ae8: TaxableYieldRates = { ordinary: 0.0125275, qualified: 0.008985, capitalGainDistributions: 0, taxFree: 0 }
    expect(reweightTaxableYield(ae8, AE6, 400_000, 0)).toBe(ae8)
    expect(reweightTaxableYield(AE6, AE6, 400_000, 100_000)).toBe(AE6)
    // Equal by value, not by object, is still "the estimate": no rounding step is taken.
    expect(reweightTaxableYield({ ...AE6 }, AE6, 400_000, 100_000)).toEqual(AE6)
  })

  it('through the year loop: a typed account beside required-withdrawal excess takes the formula’s rates next year; a run with no form keeps one profile', () => {
    const base: Run = { household: single(2026, 1950), buckets: { taxable: 400_000, pretax: 600_000, roth: 0 }, net: [0, 0], basis: 400_000, rmd: true, policy: 'proportional' }
    const typedRun = run({ ...base, profile: typed(AE4) })
    const r0 = typedRun.rows[0]!
    expect(r0.rmdToTaxable, 'premise: excess lands').toBeGreaterThan(0)
    const kept = (r0.start.taxable - r0.draw.taxable) * r0.growthScale
    const landed = r0.rmdToTaxable * r0.growthScale
    const want = (k: keyof TaxableYieldRates) => (kept * AE4[k] + landed * AE6[k]) / (kept + landed)
    const y1 = typedRun.rows[1]!.taxableYield!
    const open1 = typedRun.rows[1]!.start.taxable
    expect(y1.ordinary / open1).toBeCloseTo(want('ordinary'), 12)
    expect(y1.qualified / open1).toBeCloseTo(want('qualified'), 12)
    expect(y1.taxFree / open1).toBeCloseTo(want('taxFree'), 12)
    // No form: the estimate rides every year, so each year's yield is its opening balance times the estimate exactly.
    const plain = run({ ...base, profile: estimate(AE6) })
    for (const row of plain.rows) expect(row.taxableYield!.ordinary).toBe(row.start.taxable * AE6.ordinary)
  })

  it('the knife-edge branch resets the running profile to the estimate', () => {
    // build 2's plant (`workingYearCredit.test.ts`): a Roth-only pool T and a stock weight w where w·T + (1 − w)·T lands
    // one float step ABOVE T, with a need of exactly T, then a gift lands; next year's yield is on the estimate alone.
    let plant: { T: number; w: number } | undefined
    for (const T of [1_000.1, 12_345.67, 99_999.99]) {
      for (const w of [0.3, 0.35, 0.45, 0.55, 0.6, 0.65, 0.7]) {
        if (plant === undefined && w * T + (1 - w) * T > T) plant = { T, w }
      }
    }
    expect(plant).toBeDefined()
    const { T, w } = plant!
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: T }, [0.05, 0], [0.02, 0], [T, 0], w, 'pre-tax-first', on(single(2026, 1966)), {
      oneTimeInflows: [{ year: 2026, cashReal: 7_000 }],
      taxableYield: typed(AE4),
      ledgerOut: rows,
    })
    expect(rows[0]!.growthScale, 'premise: the knife-edge branch ran').toBe(0)
    expect(rows[1]!.start.taxable).toBe(7_000)
    expect(rows[1]!.taxableYield!.ordinary).toBe(7_000 * AE6.ordinary)
    expect(rows[1]!.taxableYield!.taxFree).toBe(0)
  })
})

// =============================================================================================
// AE13 and AE14: the opening balance, and a basis past its value (R20).
// =============================================================================================

describe('AE13: the yield is figured on the opening balance, whatever is drawn at the year’s top', () => {
  it('$480,000 opening, $60,000 drawn (the deduction shelters the year, so no tax rides on top): the yield is still $3,600 of ordinary income (480,000 × 0.75%)', () => {
    const { rows } = run({ household: single(), buckets: { taxable: 480_000, pretax: 0, roth: 0 }, net: [60_000], basis: 480_000, policy: 'proportional', profile: typed(AE4) })
    expect(rows[0]!.draw.taxable).toBeCloseTo(60_000, 6)
    expect(rows[0]!.taxableYield!.ordinary).toBeCloseTo(3_600, 9)
    expect(rows[0]!.taxableYield!.qualified).toBeCloseTo(6_000, 9)
  })
})

describe('AE14: a bond-heavy pool whose basis has passed its value — the draw realizes $0, the basis is never capped, the yield is taxed in full', () => {
  it('$480,000 on a $600,000 basis plus the $12,600 credited: a $0 gain, an uncapped basis, and the worksheet’s tax on the pension and the yield', () => {
    // Single, $60,000 of pension; the yield: ordinary $3,600, long-term $7,200, tax-free $1,800.
    const { rows, health, out } = run({
      household: single(),
      buckets: { taxable: 480_000, pretax: 0, roth: 0 },
      net: [60_000],
      basis: 600_000,
      policy: 'proportional',
      profile: typed(AE4),
      inputs: { ongoingTaxableGrossUp: [60_000] },
    })
    const drawn = rows[0]!.draw.taxable
    expect(health.investmentIncome[0]!, 'the draw realizes $0: investment income is the yield alone').toBeCloseTo(10_800, 9)
    expect(health.agi[0]!).toBeCloseTo(60_000 + 10_800, 9)
    // The basis: the credited $612,600 less the draw's pro-rata share, then the price step; never capped at the balance.
    const basisEnd = (612_600 * (1 - drawn / 480_000)) / level(2027)
    expect(out.finalTaxableBasis).toBeCloseTo(basisEnd, 6)
    expect(out.finalTaxableBasis).toBeGreaterThan(rows[0]!.end.taxable)
    expect(rows[0]!.taxPaid).toBeCloseTo(worksheetTax('single', 63_600, 7_200, 2026), 6)
  })
})

// =============================================================================================
// The marketplace cliff, the Medicare history, the row and a tax-off run.
// =============================================================================================

describe('the marketplace solve: a pre-65 household whose yield is well past its room prices the over-cliff year', () => {
  // A couple at 60 and 58, $50,000 of pension: ACA-MAGI $50,000 against a $84,600 cliff (400% of the 2-person line).
  // A $1,000,000 account at 4% ordinary interest adds $40,000: $90,000, past the cliff by $5,400.
  const INTEREST: TaxableYieldRates = { ordinary: 0.04, qualified: 0, capitalGainDistributions: 0, taxFree: 0 }
  const at = (profile?: TaxableYieldProfile) =>
    run({
      household: couple(),
      buckets: { taxable: 1_000_000, pretax: 0, roth: 2_000_000 },
      net: [60_000],
      basis: 1_000_000,
      profile,
      inputs: { ongoingTaxableGrossUp: [50_000], healthcareEnabled: true, slcsp: [20_000], enrolledPremium: [24_000] },
    })
  it('without the yield the year is under the cliff and earns a credit; with it the year is over: no credit, the whole $24,000 premium paid', () => {
    const under = at()
    const over = at(estimate(INTEREST))
    expect(under.health.acaCliffState[0]).toBe(0)
    expect(under.health.acaNetPremium[0]!).toBeLessThan(24_000)
    expect(over.health.acaMagi[0]!).toBeCloseTo(90_000, 6)
    expect(over.health.acaCliffState[0]).toBe(1)
    expect(over.health.acaNetPremium[0]).toBe(24_000)
  })
})

describe('the bracket-fill rails in the year loop: the yield is committed before the fill is sized (KTD8)', () => {
  // A couple at 60 and 58 under bracket-fill, no Social Security, $300,000 of taxable money, a need ($150,000) far past
  // any rail, so the pre-tax draw IS the derived fill. The yield at these rates: $6,000 ordinary, $3,000 qualified,
  // $1,500 of distributions, $1,200 tax-free. The fill is the smallest rail's room, so each arm reads which terms its
  // binding rail commits: dropping a term from the year loop's frame (review of U4, 2026-12-02) fills past the line.
  const MIXED: TaxableYieldRates = { ordinary: 0.02, qualified: 0.01, capitalGainDistributions: 0.005, taxFree: 0.004 }
  const fill = (profile?: TaxableYieldProfile, inputs?: TaxYearInputs): number =>
    run({ household: couple(), buckets: { taxable: 300_000, pretax: 2_000_000, roth: 0 }, net: [150_000], basis: 300_000, profile, policy: 'bracket-fill', inputs })
      .rows[0]!.draw.pretax
  it('the bracket edge binds (no other income): the fill shrinks by the ordinary yield alone, $6,000; the long-term part and the tax-free interest never fill an ordinary bracket', () => {
    const without = fill()
    expect(without, 'premise: the fill binds below the need').toBeGreaterThan(0)
    expect(without - fill(estimate(MIXED))).toBeCloseTo(6_000, 6)
  })
  it('the marketplace cliff binds ($60,000 of pension, a priced premium): the fill shrinks by every part, $11,700, tax-free interest included', () => {
    const aca: TaxYearInputs = { ongoingTaxableGrossUp: [60_000], healthcareEnabled: true, slcsp: [20_000], enrolledPremium: [24_000] }
    const without = fill(undefined, aca)
    expect(without, 'premise: the cliff leaves room for the fill').toBeGreaterThan(11_700)
    expect(without - fill(estimate(MIXED), aca)).toBeCloseTo(11_700, 6)
  })
})

describe('the Medicare history: a year’s yield raises the income recorded, and the bill two years on', () => {
  // A couple at 66 and 64 (enrolled from 65), $150,000 of pension, the tax paid from Roth: under the first surcharge line.
  // A $3,000,000 account at 4% ordinary interest adds $120,000: $270,000 recorded, past it.
  const INTEREST: TaxableYieldRates = { ordinary: 0.04, qualified: 0, capitalGainDistributions: 0, taxFree: 0 }
  const at = (profile?: TaxableYieldProfile) => {
    const recorded: number[] = []
    const r = run({
      household: { startCalendarYear: 2026, filing: 'mfj', owner: person(1960), spouse: person(1962) },
      buckets: { taxable: 3_000_000, pretax: 0, roth: 5_000_000 },
      net: [0, 0, 0],
      basis: 3_000_000,
      profile,
      inputs: {
        ongoingTaxableGrossUp: [150_000, 150_000, 150_000],
        healthcareEnabled: true,
        irmaaMagiSeed: [150_000, 150_000],
        _workingYearProbe: { irmaaMagiRecorded: (_t, m) => recorded.push(m) },
      },
    })
    return { ...r, recorded }
  }
  it('year 0 records $120,000 more; the year-2 bill carries a surcharge the yield-free run does not', () => {
    const a = at()
    const b = at(estimate(INTEREST))
    expect(b.recorded[0]! - a.recorded[0]!).toBeCloseTo(120_000, 6)
    expect(a.health.irmaaSurcharge[2]).toBe(0)
    expect(b.health.irmaaSurcharge[2]!).toBeGreaterThan(0)
  })
})

describe('the row’s yield field (KTD17): income with no money moved — the taxable reconciliation is unchanged', () => {
  it('a funded year with a yield carries it; the reconciliation (start less the draw plus arrivals, grown) holds without it', () => {
    const { rows } = run({
      household: single(2026, 1950),
      buckets: { taxable: 400_000, pretax: 300_000, roth: 0 },
      net: [30_000, 30_000],
      basis: 300_000,
      rmd: true,
      policy: 'proportional',
      profile: typed(AE4),
      stock: [0.05, -0.1],
      bond: [0.02, 0.01],
    })
    for (const r of rows) {
      expect(r.taxableYield, `t=${r.t}`).toBeDefined()
      const reconciled = (r.start.taxable - r.draw.taxable + r.rmdToTaxable) * r.growthScale + r.contribution.taxable + r.leftOverCredit
      expect(r.end.taxable, `t=${r.t}`).toBeCloseTo(reconciled, 6)
    }
  })
})

describe('a tax-off run with taxable money: no yield, no basis step, the final basis bit for bit', () => {
  it('the profile changes nothing when tax is off', () => {
    const base: Run = { household: single(), buckets: { taxable: 400_000, pretax: 0, roth: 0 }, net: [10_000, 10_000], basis: 300_000, policy: 'proportional', taxEnabled: false }
    const a = run(base).out
    const b = run({ ...base, profile: typed(AE4) }).out
    expect(b).toEqual(a)
  })
})

describe('taxableYieldForYear: the opening balance times each rate, and nothing at $0', () => {
  it('a $0 balance (or a negative float dust) carries no yield; a positive one each part', () => {
    expect(taxableYieldForYear(0, AE4)).toBeUndefined()
    expect(taxableYieldForYear(-1e-9, AE4)).toBeUndefined()
    const y = taxableYieldForYear(480_000, AE4)!
    expect(y.ordinary).toBeCloseTo(3_600, 9)
    expect(y.taxFree).toBeCloseTo(1_800, 9)
  })
})
