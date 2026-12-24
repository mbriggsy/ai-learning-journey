/**
 * The 3.8% surtax on net investment income (IRC §1411; the surtax build's U3,
 * `docs/plans/features/niit-surtax-build-spec.md`, R3 to R6, KTD1 to KTD5).
 *
 * THE ORACLE IS THE FORM (DND 012, insight 137): `form8960` below is IRS Form 8960 (2025), Part I to Part III, typed
 * line by line from the form, with line 14's threshold table typed from the form ($250,000 for a joint return or a
 * qualifying surviving spouse, $200,000 single) and its 3.8% from line 17 — never read from the constants module and
 * never a call to the pricer. Acceptance examples AE1 to AE4 carry the plan's figures from the primaries ($665.00,
 * $2,470.00, $1,900, $760: the last two are the IRS's own, Q&A #11 Ex. 2 and Treas. Reg. §1.1411-2(b)(2)), never engine
 * output. The engine runs in real dollars and §1411(b) has no indexing clause, so line 14 is divided by the year's price
 * level (the closed-form `Math.pow` index, `ssThresholdDeflation.test.ts`'s oracle); in 2026, the index's anchor
 * year, that is the form's own figure.
 *
 * WHAT THIS FILE CATCHES: the rule and its composition into the federal total and the year loop. What it misses is a
 * key-level move on a seed, which `pnpm engine:identity` reads.
 */
import { describe, expect, it } from 'vitest'
import {
  federalMagi,
  netInvestmentIncomeTax,
  netInvestmentIncomeTaxLine,
  ordinaryPlusCapitalGainsTax,
  taxableSocialSecurity,
} from '@engine/taxCore'
import { homeSaleTaxableGain } from '@engine/homeSale'
import {
  prepareWorkingYearFloor,
  runTaxAwareDecumulation,
  workingYearCashLines,
  workingYearFederalCharge,
  type HealthYearSink,
  type Household,
  type HouseholdYear,
  type OverlayPerson,
  type PreparedWorkingYearFloor,
  type TaxOverlayConfig,
  type TaxYearInputs,
} from '@engine/taxOverlay'
import { stateIncomeTax } from '@engine/stateTax'
import { simulate, steadyFuture } from '@engine/simulate'
import { validationMarket } from '@engine/reference/methodology'
import { medicareCostTrend, stateRateForYear } from '@engine/constants'
import type { AccountBuckets } from '@engine/sequencing'
import type { FilingStatus, IncomeParams, InheritedLedgerParams, LedgerLoopRow, OneTimeInflowParams, SimulationParams } from '@shared/model'

const TREND = medicareCostTrend.value
const ANCHOR = TREND.anchorYear
const TABLE_EDGE = ANCHOR + TREND.premiums.length

/** The independent closed-form price level: near-term years then ultimate years, each by `Math.pow`. */
function oracleIndex(calendarYear: number): number {
  if (calendarYear <= ANCHOR) return 1
  const nearYears = Math.min(calendarYear, TABLE_EDGE) - ANCHOR
  const ultimateYears = Math.max(0, calendarYear - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg, nearYears) * Math.pow(1 + TREND.cpiUltimate, ultimateYears)
}

/** Form 8960 (2025), the lines this household can fill. Each is a positive dollar figure; an absent line is 0. */
interface Form8960Lines {
  /** Line 1: taxable interest. */
  readonly line1?: number
  /** Line 2: ordinary dividends. */
  readonly line2?: number
  /** Line 3: annuities from nonqualified plans (the taxable part). */
  readonly line3?: number
  /** Line 4a: rental real estate, royalties and the like (net rent). */
  readonly line4a?: number
  /** Line 5a: net gain from the disposition of property (a home sale's gain after the §121 exclusion). */
  readonly line5a?: number
  /** Line 7: other modifications to investment income. */
  readonly line7?: number
  /** Line 13: modified adjusted gross income (an individual's AGI). */
  readonly line13: number
}

/** Line 14's table (2025 instructions): married filing jointly or qualifying surviving spouse, $250,000; single or
 *  head of household, $200,000. */
const LINE_14 = { mfj: 250_000, single: 200_000 } as const satisfies Record<FilingStatus, number>

/** Form 8960, Part I to Part III, line by line. Part II (lines 9a to 11) is 0: the engine leaves out the allocable
 *  deductions (R10, gloomy). `year` deflates line 14 into the engine's real dollars. */
function form8960(f: Form8960Lines, filing: FilingStatus, year: number) {
  const line4c = f.line4a ?? 0 // line 4b, the non-§1411 trade-or-business adjustment: 0
  const line5d = f.line5a ?? 0 // lines 5b and 5c: 0
  const line8 = (f.line1 ?? 0) + (f.line2 ?? 0) + (f.line3 ?? 0) + line4c + line5d + (f.line7 ?? 0) // line 6: 0
  const line11 = 0
  const line12 = line8 - line11
  const line13 = f.line13
  const line14 = LINE_14[filing] / oracleIndex(year)
  const line15 = Math.max(0, line13 - line14)
  const line16 = Math.min(line12, line15)
  const line17 = line16 * 0.038
  return { line8, line12, line13, line14, line15, line16, line17 }
}

describe('Form 8960 by line — AE1 to AE4, the figures from the primaries', () => {
  it('AE1 (R3, R4): a joint 2026 return, $40,000 of brokerage gain, $10,000 of dividends, $15,000 of net rent, MAGI $267,500 — line 12 $65,000, line 15 and 16 $17,500, line 17 $665.00; the pricer agrees', () => {
    const f = form8960({ line2: 10_000, line4a: 15_000, line5a: 40_000, line13: 267_500 }, 'mfj', 2026)
    expect(f.line12).toBe(65_000)
    expect(f.line13).toBe(267_500)
    expect(f.line15).toBe(17_500)
    expect(f.line16).toBe(17_500)
    expect(f.line17).toBeCloseTo(665, 9)
    expect(netInvestmentIncomeTax(65_000, 267_500, 'mfj', 2026, 0)).toBeCloseTo(665, 9)
    // The composition: the federal total carries it on its own MAGI (ordinary $227,500 with the dividends and rent in
    // it, the $40,000 gain on top), and nothing else moves.
    expect(federalMagi(227_500, 40_000)).toBe(267_500)
    expect(
      ordinaryPlusCapitalGainsTax(227_500, 40_000, 65_000, 'mfj', 0, 2026, 0, undefined) - ordinaryPlusCapitalGainsTax(227_500, 40_000, 0, 'mfj', 0, 2026, 0, undefined),
    ).toBeCloseTo(665, 6)
  })

  it('AE2 (R2, R3): AE1 plus a $50,000 Roth conversion — $2,470.00; the conversion is in MAGI and never in investment income, so it adds $1,805', () => {
    const f = form8960({ line2: 10_000, line4a: 15_000, line5a: 40_000, line13: 267_500 + 50_000 }, 'mfj', 2026)
    expect(f.line12, 'the conversion never reaches line 8').toBe(65_000)
    expect(f.line15).toBe(67_500)
    expect(f.line16, 'investment income is now the smaller side').toBe(65_000)
    expect(f.line17).toBeCloseTo(2_470, 9)
    expect(netInvestmentIncomeTax(65_000, 317_500, 'mfj', 2026, 0)).toBeCloseTo(2_470, 9)
    expect(netInvestmentIncomeTax(65_000, 317_500, 'mfj', 2026, 0) - netInvestmentIncomeTax(65_000, 267_500, 'mfj', 2026, 0)).toBeCloseTo(1_805, 9)
    expect(
      ordinaryPlusCapitalGainsTax(277_500, 40_000, 65_000, 'mfj', 0, 2026, 0, undefined) - ordinaryPlusCapitalGainsTax(277_500, 40_000, 0, 'mfj', 0, 2026, 0, undefined),
    ).toBeCloseTo(2_470, 6)
  })

  it('AE3 (R1, R4): a joint home sale realizing $600,000 with $500,000 excluded, $125,000 of other investment income, MAGI $300,000 — the Q&A’s $1,900; the taxed part comes from `homeSaleTaxableGain`', () => {
    const sale = homeSaleTaxableGain({ soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: 1 }, 0, [99, 99])
    expect(sale.wholeGainReal).toBe(600_000)
    expect(sale.excludedReal).toBe(500_000)
    const f = form8960({ line5a: sale.taxedReal, line7: 125_000, line13: 300_000 }, 'mfj', 2026)
    expect(f.line12).toBe(225_000)
    expect(f.line15).toBe(50_000)
    expect(f.line17).toBeCloseTo(1_900, 9)
    expect(netInvestmentIncomeTax(sale.taxedReal + 125_000, 300_000, 'mfj', 2026, 0)).toBeCloseTo(1_900, 9)
  })

  it('AE4 (R4): a single return, MAGI $220,000 including $50,000 of investment income — $760 (Treas. Reg. §1.1411-2(b)(2))', () => {
    const f = form8960({ line1: 50_000, line13: 220_000 }, 'single', 2026)
    expect(f.line15).toBe(20_000)
    expect(f.line16).toBe(20_000)
    expect(f.line17).toBeCloseTo(760, 9)
    expect(netInvestmentIncomeTax(50_000, 220_000, 'single', 2026, 0)).toBeCloseTo(760, 9)
  })

  it('the line helper is line 14 in the year’s real dollars: the form’s figure at the anchor, the form’s figure over the closed-form index after it', () => {
    expect(netInvestmentIncomeTaxLine('mfj', 2026, 0)).toBe(250_000)
    expect(netInvestmentIncomeTaxLine('single', 2026, 0)).toBe(200_000)
    for (const y of [2027, 2036, 2066]) {
      expect(netInvestmentIncomeTaxLine('mfj', y, 0), `${y}`).toBeCloseTo(form8960({ line13: 0 }, 'mfj', y).line14, 6)
      expect(netInvestmentIncomeTaxLine('single', y, 0), `${y}`).toBeCloseTo(form8960({ line13: 0 }, 'single', y).line14, 6)
    }
    expect(() => netInvestmentIncomeTaxLine('mfj', 2026.5, 0)).toThrow(/integer calendar year/)
  })

  it('the pricer refuses a non-finite or negative investment income (a NaN would compare false and read a silent $0)', () => {
    expect(() => netInvestmentIncomeTax(Number.NaN, 300_000, 'mfj', 2026, 0)).toThrow(/investment income/)
    expect(() => netInvestmentIncomeTax(-1, 300_000, 'mfj', 2026, 0)).toThrow(/investment income/)
    expect(() => ordinaryPlusCapitalGainsTax(300_000, 0, Number.NaN, 'mfj', 0, 2026, 0, undefined)).toThrow(/investment income/)
  })

  it('§86 composes beneath it: taxable Social Security sits in MAGI (line 13) and never in investment income', () => {
    // Single, 2026: $150,000 of rent and $60,000 of benefit. Provisional income $180,000 puts the 85% cap on: $51,000 of
    // benefit taxed, MAGI $201,000, $1,000 over the line, so line 16 is $1,000 and line 17 $38.
    const ss = taxableSocialSecurity(150_000, 60_000, 'single', 2026, 0)
    expect(ss).toBe(51_000)
    const f = form8960({ line4a: 150_000, line13: 150_000 + ss }, 'single', 2026)
    expect(f.line17).toBeCloseTo(38, 9)
    expect(
      ordinaryPlusCapitalGainsTax(150_000 + ss, 0, 150_000, 'single', 0, 2026, 0, undefined) - ordinaryPlusCapitalGainsTax(150_000 + ss, 0, 0, 'single', 0, 2026, 0, undefined),
    ).toBeCloseTo(38, 6)
  })
})

// =============================================================================================
// The year-level cases: the pricer composed into the federal total, both pricing sites and the year loop.
// =============================================================================================

const START = 2026
const person = (birthYear: number): OverlayPerson => ({ birthYear })
const on = (household: Household, rmdEnabled = false): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled, household })
const single = (owner: OverlayPerson, start = START): Household => ({ startCalendarYear: start, filing: 'single', owner })
const ROTH_ONLY: AccountBuckets = { taxable: 0, pretax: 0, roth: 5_000_000 }
interface YearRunOptions {
  readonly buckets?: AccountBuckets
  readonly net?: number
  readonly policy?: 'proportional' | 'pre-tax-first'
  readonly rmd?: boolean
}
/** One overlay run at zero returns; `rows` is the year loop's own ledger, `health` its MAGI sink. */
function yearRun(household: Household, years: number, inputs: TaxYearInputs, opts: YearRunOptions = {}) {
  const rows: LedgerLoopRow[] = []
  const health: HealthYearSink = {
    acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
  }
  const out = runTaxAwareDecumulation(
    opts.buckets ?? ROTH_ONLY,
    new Array<number>(years).fill(0),
    new Array<number>(years).fill(0),
    new Array<number>(years).fill(opts.net ?? 40_000),
    0.6,
    opts.policy ?? 'proportional',
    on(household, opts.rmd ?? false),
    { ...inputs, ledgerOut: rows, healthOut: health },
  )
  return { out, rows, health }
}
const flat = (n: number, v: number): number[] => new Array<number>(n).fill(v)

describe('AE7 (R6) — below the line every bit is unchanged', () => {
  it('the pricer returns +0 under the line with investment income > 0, and the federal total equals the investment-income-0 call bit for bit', () => {
    for (const filing of ['mfj', 'single'] as const) {
      for (const y of [2026, 2036, 2066]) {
        const line = netInvestmentIncomeTaxLine(filing, y, 0)
        for (const magi of [0, line / 2, line]) {
          expect(Object.is(netInvestmentIncomeTax(90_000, magi, filing, y, 0), 0), `${filing} ${y} magi ${magi}`).toBe(true)
        }
        // At and under the line, with a gain and ordinary income, the total is the 0-investment total bit for bit.
        for (const [o, g] of [[0, 0], [60_000, 0], [line * 0.6, line * 0.3]] as const) {
          expect(Object.is(ordinaryPlusCapitalGainsTax(o, g, g + 5_000, filing, 1, y, 0, undefined), ordinaryPlusCapitalGainsTax(o, g, 0, filing, 1, y, 0, undefined))).toBe(true)
        }
      }
    }
  })

  it('a full run with investment income every year and MAGI under the line every year: its rows equal the rows with investment income 0, field for field', () => {
    // Single, 2026–2028: $100,000 of rent (taxable and investment income) and a pre-tax draw of about $55,000 — MAGI
    // about $155,000, under the line in every year (about $187,800 in 2028).
    const household = single(person(1960))
    const base: TaxYearInputs = { ongoingTaxableGrossUp: flat(3, 100_000) }
    const opts: YearRunOptions = { buckets: { taxable: 0, pretax: 2_000_000, roth: 0 }, policy: 'pre-tax-first' }
    const withNii = yearRun(household, 3, { ...base, ongoingInvestmentGrossUp: flat(3, 100_000) }, opts)
    const without = yearRun(household, 3, base, opts)
    expect(withNii.rows.length).toBe(3)
    for (let t = 0; t < 3; t++) {
      expect(withNii.health.acaMagi[t]!, 'premise: MAGI under the line').toBeLessThan(netInvestmentIncomeTaxLine('single', START + t, 0))
    }
    expect(withNii.rows).toStrictEqual(without.rows)
    expect(Object.is(withNii.out.terminalReal, without.out.terminalReal)).toBe(true)
    expect(Object.is(withNii.out.totalTaxPaidReal, without.out.totalTaxPaidReal)).toBe(true)
  })
})

describe('U4 (KTD9) — the health sink records the investment income the year’s surtax was charged on', () => {
  it('the draw’s realized gain plus the ongoing investment part: a taxable-only household at 60% basis realizes 40¢ of gain on each dollar drawn in year 0, beside $30,000 of rent', () => {
    // Year 0 at zero returns: gain = draw × (1 − 600,000 / 1,000,000) = 0.4 × draw; the rent's $30,000 is all
    // investment income (Form 8960 line 4a). Both figures by hand, never from the gross-up's formula.
    const { rows, health } = yearRun(
      single(person(1960)),
      1,
      { initialTaxableBasis: 600_000, ongoingTaxableGrossUp: [30_000], ongoingInvestmentGrossUp: [30_000] },
      { buckets: { taxable: 1_000_000, pretax: 0, roth: 0 } },
    )
    const drawn = rows[0]!.draw.taxable
    expect(drawn, 'premise: the year draws from taxable').toBeGreaterThan(0)
    expect(health.investmentIncome).toHaveLength(1)
    expect(health.investmentIncome[0]!).toBeCloseTo(0.4 * drawn + 30_000, 6)
  })

  it('a Roth-only year with no investment stream records an exact $0 (the readout field it feeds is then absent)', () => {
    const { health } = yearRun(single(person(1960)), 2, {})
    expect(health.investmentIncome.map((x) => Object.is(x, 0))).toEqual([true, true])
  })
})

describe('AE5 (R4) — the joint line in the year of a death, the single line after it', () => {
  // A couple under 65; the first spouse dies in 2026 (year d), counted living through that year, so 2026 files jointly
  // and 2027 (d + 1) files single. Roth-funded, so the surtax adds no income of its own: a year's tax is exactly the
  // federal tax on the stream (and the sale).
  const a = person(1964)
  const b = person(1966)
  const couple: Household = { startCalendarYear: START, filing: 'mfj', owner: a, spouse: b }
  const householdYears: HouseholdYear[] = [{ living: [a, b] }, { living: [b] }]

  it('$230,000 of rent: under the joint $250,000 line in year d (no surtax), over the single line in d + 1 — Form 8960 by line', () => {
    const base: TaxYearInputs = { householdYears, ongoingTaxableGrossUp: flat(2, 230_000) }
    const withNii = yearRun(couple, 2, { ...base, ongoingInvestmentGrossUp: flat(2, 230_000) })
    const without = yearRun(couple, 2, base)
    expect(withNii.rows[0]!.taxPaid - without.rows[0]!.taxPaid, 'year d: the joint line').toBeCloseTo(0, 9)
    const f = form8960({ line4a: 230_000, line13: 230_000 }, 'single', 2027)
    expect(f.line17).toBeGreaterThan(1_000) // non-vacuous: the single line in d + 1 (about $195,293) is crossed
    expect(withNii.rows[1]!.taxPaid - without.rows[1]!.taxPaid, 'year d + 1: the single line').toBeCloseTo(f.line17, 6)
  })

  it('a sale in d + 1 excludes the joint $500,000 (the first year with one living) and meets the single $200,000 line', () => {
    // A $150,000 pension (never investment income) both years; in 2027 a home sold for $900,000, paid $300,000: a
    // $600,000 gain, $500,000 left out, $100,000 taxed — line 5a. MAGI $250,000; the single line $200,000 / 1.0241.
    const sale: OneTimeInflowParams = { year: 2027, cashReal: 0, homeSale: { soldForReal: 900_000, paidDollars: 300_000, excludable: true, deflator: 1 } }
    const got = yearRun(couple, 2, { householdYears, ongoingTaxableGrossUp: flat(2, 150_000), oneTimeInflows: [sale] })
    expect(got.rows[1]!.homeSaleTaxedGain, 'the joint exclusion in the first year with one living').toBe(100_000)
    const f = form8960({ line5a: 100_000, line13: 250_000 }, 'single', 2027)
    const regular = ordinaryPlusCapitalGainsTax(150_000, 100_000, 0, 'single', 0, 2027, 0, undefined)
    expect(f.line16, 'the single line binds: MAGI’s excess is the smaller side').toBeCloseTo(250_000 - 200_000 / 1.0241, 6)
    expect(got.rows[1]!.taxPaid).toBeCloseTo(regular + f.line17, 6)
    // The joint line would leave only about $5,883 over it: the $200,000 line is the one met.
    expect(f.line17).toBeGreaterThan(form8960({ line5a: 100_000, line13: 250_000 }, 'mfj', 2027).line17 + 1_500)
  })
})

describe('R2 — retirement-account money raises the MAGI side and is never the base (the Act 5 plan’s promised run-level test)', () => {
  // Single, 2026, $20,000 of rent (investment income). Roth funds the rest, so the surtax adds no income of its own:
  // the run with the rent's investment vector less the run without it is the surtax alone.
  const rent: TaxYearInputs = { ongoingTaxableGrossUp: [20_000] }
  const withRent: TaxYearInputs = { ...rent, ongoingInvestmentGrossUp: [20_000] }
  const delta = (household: Household, extra: TaxYearInputs, opts: YearRunOptions) =>
    yearRun(household, 1, { ...withRent, ...extra }, opts).out.totalTaxPaidReal - yearRun(household, 1, { ...rent, ...extra }, opts).out.totalTaxPaidReal

  it('a required withdrawal: about $272,727 on $6,000,000 at 78 lifts MAGI to about $292,727 — the rent alone is the base, so the surtax is 3.8% × $20,000 = $760 (with the RMD as investment income it would be about $3,524)', () => {
    const owner78 = single(person(1948))
    const opts: YearRunOptions = { buckets: { taxable: 0, pretax: 6_000_000, roth: 1_000_000 }, net: 10_000, rmd: true }
    expect(delta(owner78, {}, opts)).toBeCloseTo(0.038 * 20_000, 6)
    // The MAGI side is what the RMD raised: with no RMD the same household sits under the line and owes none.
    expect(delta(owner78, {}, { ...opts, rmd: false })).toBeCloseTo(0, 9)
  })

  it('an inherited IRA’s withdrawal: $300,000 taken whole in 2026 lifts MAGI to $320,000 — again $760, never 3.8% of the withdrawal', () => {
    const ledger: InheritedLedgerParams = {
      ownerBirthYear: 1945,
      ownerDeathYear: 2020,
      heirIndex: 0,
      balance: 300_000,
      openYear: START,
      openYearFigure: 0,
      takenInOpenYear: 0,
      earlierWithdrawals: [],
      pace: { kind: 'even-to-year', lastYear: START },
    }
    const heir = single(person(1968))
    const opts: YearRunOptions = { buckets: { taxable: 0, pretax: 0, roth: 500_000 }, net: 0 }
    expect(delta(heir, { inheritedLedgers: [ledger] }, opts)).toBeCloseTo(0.038 * 20_000, 6)
    expect(delta(heir, {}, opts), 'no withdrawal: under the line').toBeCloseTo(0, 9)
  })
})

describe('R5 — the readers of the tax carry it: the gross that pays the surtax feeds IRMAA’s history and ACA-MAGI', () => {
  // A couple of 60, 2026, $300,000 of rent, funded pre-tax first: the draw that pays the tax is ordinary income, and
  // MAGI's excess (about $300,000 + the draw − $250,000) is under the rent, so each drawn dollar owes the surtax too.
  const couple60: Household = { startCalendarYear: START, filing: 'mfj', owner: person(1966), spouse: person(1966) }
  const opts: YearRunOptions = { buckets: { taxable: 0, pretax: 3_000_000, roth: 0 }, policy: 'pre-tax-first', net: 60_000 }
  const rent: TaxYearInputs = { ongoingTaxableGrossUp: [300_000] }
  /** `healthcare` turns the healthcare overlay on for BOTH runs: only then does the year loop write IRMAA's history
   *  (the write sits behind the ACA table), and the probe hands back each figure the history records. */
  const runs = (healthcare = false) => {
    const recordedWith: number[] = []
    const recordedWithout: number[] = []
    const health = (sink: number[]): TaxYearInputs =>
      healthcare ? { healthcareEnabled: true, _workingYearProbe: { irmaaMagiRecorded: (_t, m) => sink.push(m) } } : {}
    const withNii = yearRun(couple60, 1, { ...rent, ongoingInvestmentGrossUp: [300_000], ...health(recordedWith) }, opts)
    const without = yearRun(couple60, 1, { ...rent, ...health(recordedWithout) }, opts)
    return { withNii, without, recordedWith, recordedWithout, taxRise: withNii.rows[0]!.taxPaid - without.rows[0]!.taxPaid }
  }

  it('the surtax raises the gross, and the year’s tax rises by more than the surtax at the no-surtax gross (the tax on the tax)', () => {
    const { without, taxRise } = runs()
    const magiWithout = without.health.acaMagi[0]!
    expect(magiWithout - 300_000, 'premise: the draw is the rest of MAGI').toBeGreaterThan(60_000)
    const atWithout = netInvestmentIncomeTax(300_000, magiWithout, 'mfj', START, 0)
    expect(atWithout).toBeGreaterThan(1_000)
    expect(taxRise).toBeGreaterThan(atWithout)
  })

  it('ACA-MAGI comes from the gross that pays the surtax: it rises by exactly the gross’s rise (the tax’s rise)', () => {
    const { withNii, without, taxRise } = runs()
    expect(withNii.health.acaMagi[0]! - without.health.acaMagi[0]!).toBeCloseTo(taxRise, 6)
  })

  it('the IRMAA-MAGI the history records (the figure a bill two years on reads) rises by the same', () => {
    // Healthcare on for both runs, so the history is written (healthcare off, it stays empty). A couple of 60: no one
    // is on Medicare, and the record is written all the same.
    const { recordedWith, recordedWithout, taxRise } = runs(true)
    expect(recordedWith, 'the history is written once, for the one year').toHaveLength(1)
    expect(recordedWithout).toHaveLength(1)
    expect(taxRise, 'non-vacuous: the surtax moves the year').toBeGreaterThan(1_000)
    expect(recordedWith[0]! - recordedWithout[0]!).toBeCloseTo(taxRise, 6)
  })
})

describe('the unclamped feed reaches the gross-up through `simulate` (the run-level twin of U2’s hand-off test)', () => {
  it('a retired single household with no taxable bucket and $300,000 of rent over the line: each year’s tax rises by Form 8960’s line 17 over the same run with the stream as a pension', () => {
    const HORIZON = 4
    const build = (income: IncomeParams): SimulationParams => ({
      initialPortfolio: 3_000_000,
      annualSpendingReal: 400_000,
      stockWeight: 0.6,
      people: [{ sex: 'female', currentAge: 70, birthYear: 1956, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }],
      survivorSpendingRatio: 1,
      drawdownPolicy: 'proportional',
      market: validationMarket.value,
      paths: 1,
      maxHorizonYears: HORIZON,
      longevityMode: 'fixed-horizon',
      overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: START, buckets: { taxable: 0, pretax: 0, roth: 3_000_000 }, filing: 'single', income },
    })
    const rental: IncomeParams = { incomeByPerson: [{ grossFull: flat(HORIZON, 300_000), taxableFull: flat(HORIZON, 300_000), investmentFull: flat(HORIZON, 300_000) }] }
    const pension: IncomeParams = { incomeByPerson: [{ grossFull: flat(HORIZON, 300_000), taxableFull: flat(HORIZON, 300_000) }] }
    const rowsOf = (params: SimulationParams) => {
      const out = simulate(params, 7, { namedFuture: steadyFuture(params), ledgerRows: true })
      if (out.indeterminate || out.infeasible) throw new Error(`must resolve: ${JSON.stringify(out)}`)
      return out.distribution.ledgerRows!
    }
    const withNii = rowsOf(build(rental))
    const asPension = rowsOf(build(pension))
    expect(withNii.length).toBe(HORIZON)
    for (let t = 0; t < HORIZON; t++) {
      // MAGI is the $300,000 of rent (Roth funds the rest); the excess over the year's line is the smaller side.
      const f = form8960({ line4a: 300_000, line13: 300_000 }, 'single', START + t)
      expect(f.line16, `t=${t}: MAGI's excess binds`).toBeLessThan(300_000)
      expect(withNii[t]!.taxPaid - asPension[t]!.taxPaid, `t=${t}`).toBeCloseTo(f.line17, 6)
    }
  })
})

describe('the working-year floor — each reading’s own investment base (KTD5)', () => {
  // A clamped 2026 year, joint, nobody 65, no Social Security: pay after deferrals $400,000 plus $26,400 of rent is B,
  // the rent is B's investment part, and I = $21,000 (`tablewidest`'s shape). The pre-surtax composition is re-typed
  // from the pricers with investment income 0 (`federalTaxBesideSs`'s order of operations: §86 over ordinary + gain,
  // the gain stacked on top).
  const t0 = (o: number, g: number, ss: number, filing: FilingStatus, y: number) =>
    ordinaryPlusCapitalGainsTax(o + taxableSocialSecurity(o + g, ss, filing, y, 0), g, 0, filing, 0, y, 0, undefined)
  const ctx = { ssBenefit: 0, filing: 'mfj' as const, count65: 0, calendarYear: START, priceShift: 0 as const, minLivingAge: 50 }
  const B = 400_000 + 26_400
  const B_INV = 26_400
  const I = 21_000
  const firstMax = (xs: readonly number[]) => xs.reduce((best, x, i) => (x > xs[best]! ? i : best), 0)

  it('the bases: the excluded reading carries B’s investment part alone (I is tax-exempt there), the ordinary and preferential readings B’s investment part + I', () => {
    const floor = prepareWorkingYearFloor({ ordinaryBase: B, investmentIncome: I, ordinaryBaseInvestment: B_INV }, ctx)
    expect(floor.readings.map((r) => r.investmentBase)).toEqual([B_INV, B_INV + I, B_INV + I])
    // zeroTax, T(0, ss), takes 0: the same figure as with no outside income at all.
    expect(floor.zeroTax).toBe(0)
  })

  it('AE8 (R1, R5): rent and I both count, investment income binding — the check’s tax line rises by 3.8% × (rent + I) = $1,801.20, and the costliest reading is the one without the surtax', () => {
    const floor = prepareWorkingYearFloor({ ordinaryBase: B, investmentIncome: I, ordinaryBaseInvestment: B_INV }, ctx)
    const pre = [t0(B, 0, 0, 'mfj', START), t0(B + I, 0, 0, 'mfj', START), t0(B, I, 0, 'mfj', START)]
    const lines = workingYearCashLines(
      { wagesByPerson: [262_000, 188_000], ongoingGross: 26_400, ownDeposits: 0, workingYearCost: 0, ongoingTaxable: 26_400, investmentIncome: I, allAlive: true },
      floor,
    )
    expect(lines.taxOnOutsideIncomeParts.federal).toBeCloseTo(Math.max(...pre) + 0.038 * (26_400 + 21_000), 6)
    expect(0.038 * (26_400 + 21_000)).toBeCloseTo(1_801.2, 9)
    expect(firstMax(floor.readings.map((r) => r.baseTax)), 'the same reading wins').toBe(firstMax(pre))
    // The excluded reading gains only the rent's surtax.
    expect(floor.readings[0]!.baseTax).toBeCloseTo(pre[0]! + 0.038 * 26_400, 6)
  })

  it('with no investment income entered (I = 0), the one reading still carries B’s investment part: a working household’s rent pays its surtax', () => {
    // The whole-file review's planted fault (the I = 0 branch's base set to 0) passed all 3,166 engine and intake tests.
    const floor = prepareWorkingYearFloor({ ordinaryBase: B, investmentIncome: 0, ordinaryBaseInvestment: B_INV }, ctx)
    expect(floor.readings.map((r) => r.investmentBase)).toEqual([B_INV])
    // Form 8960 by line: $26,400 of net rent (line 4a), MAGI $426,400; the rent is the smaller side, so $1,003.20.
    const f = form8960({ line4a: B_INV, line13: B }, 'mfj', START)
    expect(f.line16).toBe(B_INV)
    expect(f.line17).toBeCloseTo(1_003.2, 9)
    expect(floor.readings[0]!.baseTax).toBeCloseTo(t0(B, 0, 0, 'mfj', START) + f.line17, 6)
  })

  it('with the surtax binding, the excluded reading never becomes the costliest, and the costliest reading is the pre-surtax one on every point of a grid', () => {
    let binding = 0
    for (const filing of ['mfj', 'single'] as const) {
      for (const y of [2026, 2036]) {
        for (const ss of [0, 40_000, 90_000]) {
          for (const b of [60_000, 180_000, 300_000, 650_000]) {
            for (const bInv of [0, 30_000]) {
              for (const i of [5_000, 60_000, 250_000]) {
                const floor = prepareWorkingYearFloor(
                  { ordinaryBase: b + bInv, investmentIncome: i, ordinaryBaseInvestment: bInv },
                  { ssBenefit: ss, filing, count65: 0, calendarYear: y, priceShift: 0, minLivingAge: 50 },
                )
                const pre = [t0(b + bInv, 0, ss, filing, y), t0(b + bInv + i, 0, ss, filing, y), t0(b + bInv, i, ss, filing, y)]
                const got = floor.readings.map((r) => r.baseTax)
                if (got[1]! > pre[1]! + 1) binding += 1
                expect(firstMax(got), `${filing} ${y} ss ${ss} B ${b + bInv} Binv ${bInv} I ${i}`).toBe(firstMax(pre))
                expect(firstMax(got)).not.toBe(0)
              }
            }
          }
        }
      }
    }
    expect(binding, 'non-vacuity: the surtax binds on many grid points').toBeGreaterThan(30)
  })

  it('a sale in a clamped year that lifts MAGI over the line: the surtax on the base’s I lands in the portfolio’s increment, never the check’s tax line (the floor’s attribution rule)', () => {
    // Pay $150,000 (B, no investment part) and I = $50,000: every reading's MAGI is at most $200,000, under the joint
    // line, so the base carries no surtax. A $100,000 slice of home-sale gain (the portfolio's gain and its
    // investment income) lifts the ordinary and preferential readings to $300,000: line 12 is I + the slice =
    // $150,000, line 15 $50,000, line 17 $1,900 — in the charge. The excluded reading reaches exactly $250,000: 0.
    const floor = prepareWorkingYearFloor({ ordinaryBase: 150_000, investmentIncome: 50_000, ordinaryBaseInvestment: 0 }, ctx)
    const pre = [t0(150_000, 0, 0, 'mfj', START), t0(200_000, 0, 0, 'mfj', START), t0(150_000, 50_000, 0, 'mfj', START)]
    const lines = workingYearCashLines(
      { wagesByPerson: [150_000], ongoingGross: 0, ownDeposits: 0, workingYearCost: 0, ongoingTaxable: 0, investmentIncome: 50_000, allAlive: true },
      floor,
    )
    expect(lines.taxOnOutsideIncomeParts.federal, 'the check’s line: no surtax').toBeCloseTo(Math.max(...pre), 6)
    const s = form8960({ line5a: 100_000, line7: 50_000, line13: 300_000 }, 'mfj', START).line17
    expect(s).toBeCloseTo(1_900, 9)
    const increments = [
      t0(150_000, 100_000, 0, 'mfj', START) - pre[0]!,
      t0(200_000, 100_000, 0, 'mfj', START) - pre[1]! + s,
      t0(150_000, 150_000, 0, 'mfj', START) - pre[2]! + s,
    ]
    expect(workingYearFederalCharge(floor, 0, 100_000, 100_000, 0, undefined).tax).toBeCloseTo(Math.max(...increments), 6)
    expect(Math.max(...increments), 'non-vacuous: a surtax-carrying reading wins').toBe(Math.max(increments[1]!, increments[2]!))
  })

  it('the portfolio’s pre-tax money is never the base: a $34,000 conversion on a floor over the line adds only to the MAGI side', () => {
    // B = $230,000 (pay), I = $80,000, 2026. The ordinary reading's MAGI goes $310,000 → $344,000, its excess $60,000 →
    // $94,000, and line 12 is I alone ($80,000): the excess binds before, I binds after — 3.8% × ($80,000 − $60,000) =
    // $760 of increment. Were the conversion investment income, line 12 would be $114,000 and the excess would bind
    // both times: 3.8% × $34,000 = $1,292, $532 more. (The excluded reading moves by the same $532: 0 against
    // 3.8% × min($34,000, $14,000).) The engine hands the charge the portfolio's GAIN as its investment income, never
    // the pre-tax money, so the $760 reading is the one priced.
    const floor: PreparedWorkingYearFloor = prepareWorkingYearFloor({ ordinaryBase: 230_000, investmentIncome: 80_000, ordinaryBaseInvestment: 0 }, ctx)
    const asConversion = workingYearFederalCharge(floor, 34_000, 0, 0, 0, undefined).tax
    const asIfInvestment = workingYearFederalCharge(floor, 34_000, 0, 34_000, 0, undefined).tax
    expect(asIfInvestment - asConversion).toBeCloseTo(0.038 * (94_000 - 80_000), 6)
    // By reading, the base then base + the conversion (each with its own line 17): excluded carries no investment
    // income; ordinary and preferential carry I, with the excess binding before and I after.
    const increments = [
      t0(264_000, 0, 0, 'mfj', START) - t0(230_000, 0, 0, 'mfj', START),
      t0(344_000, 0, 0, 'mfj', START) + 0.038 * 80_000 - (t0(310_000, 0, 0, 'mfj', START) + 0.038 * 60_000),
      t0(264_000, 80_000, 0, 'mfj', START) + 0.038 * 80_000 - (t0(230_000, 80_000, 0, 'mfj', START) + 0.038 * 60_000),
    ]
    expect(asConversion).toBeCloseTo(Math.max(...increments), 6)
  })
})

describe('KTD7 — the single 35 % corner’s witness: a pre-tax dollar’s slope is about 0.76, under the comment’s sup of 0.78', () => {
  it('2026, single, 66, NC: rent $140,000 and Social Security $230,000 — taxable benefits $192,350 (uncapped), MAGI $332,350, the MAGI side binding; the slope is (0.35 + 0.038) × 1.85 + NC’s rate', () => {
    const rent = 140_000
    const ss = 230_000
    const y = START
    const total = (p: number) => {
      const ssTaxable = taxableSocialSecurity(rent + p, ss, 'single', y, 0)
      const federal = ordinaryPlusCapitalGainsTax(rent + p + ssTaxable, 0, rent, 'single', 1, y, 0, undefined)
      const state = stateIncomeTax({ state: 'NC', filing: 'single', calendarYear: y, priceShift: 0, pretaxDistribution: p, conversion: 0, ongoingTaxable: rent, realizedGain: 0, ssBenefitTaxable: ssTaxable, minLivingAge: 66 })
      return { federal, state, ssTaxable }
    }
    const at = total(0)
    expect(at.ssTaxable).toBeCloseTo(192_350, 6)
    expect(at.ssTaxable).toBeLessThan(0.85 * ss) // uncapped: the torpedo is live
    const magi = rent + at.ssTaxable
    expect(magi).toBeCloseTo(332_350, 6)
    expect(rent, 'investment income above MAGI’s excess: the MAGI side binds').toBeGreaterThan(magi - netInvestmentIncomeTaxLine('single', y, 0))
    const step = 1_000
    const next = total(step)
    const k = (next.federal + next.state - (at.federal + at.state)) / step
    expect(k).toBeCloseTo((0.35 + 0.038) * 1.85 + stateRateForYear('NC', y), 6)
    expect(k).toBeLessThan(0.78)
    expect(k).toBeGreaterThan(0.75)
  })
})

describe('KTD9 (the yearly yield build’s U4) — the slope witness’s yield arm: the yield adds no corner above 0.78', () => {
  // The same 0.76 corner, composed as the gross-up composes a year carrying a yield (`taxOverlay.taxableYieldReads`): the
  // yield's ORDINARY part (interest) in the ordinary base AND the surtax's investment income — the rent's own kind — and
  // NC's yield channel; its tax-free interest in §86's provisional income only; its long-term part in the gain.
  const ss = 230_000
  const y = START
  const total = (p: number, interest: number, longTerm: number, taxFree: number) => {
    const ssTaxable = taxableSocialSecurity(interest + p + longTerm + taxFree, ss, 'single', y, 0)
    const federal = ordinaryPlusCapitalGainsTax(interest + p + ssTaxable, longTerm, interest + longTerm, 'single', 1, y, 0, undefined)
    const state = stateIncomeTax({ state: 'NC', filing: 'single', calendarYear: y, priceShift: 0, pretaxDistribution: p, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: ssTaxable, minLivingAge: 66, taxableYield: interest + longTerm })
    return federal + state
  }
  const slope = (interest: number, longTerm: number, taxFree: number) => (total(1_000, interest, longTerm, taxFree) - total(0, interest, longTerm, taxFree)) / 1_000

  it('$140,000 of interest standing where the rent stood reads the corner’s own slope, (0.35 + 0.038) × 1.85 + NC’s rate ≈ 0.758: the derivation’s "ordinary investment income" is the yield’s ordinary part', () => {
    const k = slope(140_000, 0, 0)
    expect(k).toBeCloseTo((0.35 + 0.038) * 1.85 + stateRateForYear('NC', y), 6)
    expect(k).toBeLessThan(0.78)
  })

  it('tax-free interest beside it only brings the 85 % cap closer: $10,000 of it caps the torpedo and the slope FALLS (it fills no bracket and no MAGI the surtax reads)', () => {
    const k0 = slope(140_000, 0, 0)
    const kTaxFree = slope(140_000, 0, 10_000)
    expect(kTaxFree).toBeLessThan(k0)
    // Capped: the marginal pre-tax dollar pays the bracket, the surtax and NC, with no benefit pulled in.
    expect(kTaxFree).toBeCloseTo(0.35 + 0.038 + stateRateForYear('NC', y), 6)
  })

  it('qualified dividends in the gain beside it (the long-term part) open no corner either: the slope stays at or under the corner’s', () => {
    for (const longTerm of [5_000, 40_000]) expect(slope(140_000, longTerm, 0)).toBeLessThanOrEqual(slope(140_000, 0, 0) + 1e-9)
  })
})
