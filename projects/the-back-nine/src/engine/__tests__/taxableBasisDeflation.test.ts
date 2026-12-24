/**
 * The taxable cost basis follows prices (the yearly yield build's U2, commit A,
 * `docs/plans/features/yearly-yield-build-spec.md`, R1, KTD1; the register's *The brokerage account's cost basis is held
 * at today's dollars forever…*, its Prescription (2)).
 *
 * THE RULE. The household paid fixed dollars for what it holds, so its basis stays fixed in NOMINAL dollars. The engine
 * runs in REAL dollars, so a basis held flat there is indexed: the inflation part of every later gain is never taxed,
 * the rosy direction (insight 135's shape). So at each funded year's end the whole basis (after the draw's pro-rata cut
 * and every arrival at full basis) is divided by the price rise into the next calendar year, from B′ on: the later of
 * the plan's build year and the price index's anchor year. Tax on only.
 *
 * THE ORACLE IS THE NOMINAL PATH (DND 012, insights 137 and 138). Every expected figure is worked the way a household's
 * own records work it: the basis stays the dollars paid, less each sale's share of it (Pub 550, the average-basis share
 * a pro-rata draw takes); a year's value in nominal dollars is its real value times that year's price level; the gain
 * is proceeds less basis in nominal dollars (Form 8949 / Schedule D), converted to real once. The price level is the
 * closed-form `Math.pow` index (`ssThresholdDeflation.test.ts`'s oracle), never the engine's step or its running
 * product, and a plan built before or after the anchor counts its own years (insight 138: count the CPI years). The
 * year's federal tax is Form 1040's Qualified Dividends and Capital Gain Tax Worksheet on the year's own printed
 * table (2026's in 2026, then 2027's in 2026's dollars, `lawIn`), the surtax Form 8960's lines 12 to 17, typed
 * line by line here (the one-time money test's worksheet, for a household with no Social Security and no one 65 or over).
 *
 * WHAT THIS FILE CATCHES: the rule (when the step lands, in which frame, on which money) and its composition into a
 * year's gain and tax. What it misses: a key-level move on a seed, which `pnpm engine:identity` reads.
 */
import { describe, expect, it } from 'vitest'
import {
  runTaxAwareDecumulation,
  type HealthYearSink,
  type Household,
  type OverlayPerson,
  type TaxOverlayConfig,
  type TaxYearInputs,
} from '@engine/taxOverlay'
import {
  capitalGainsBreakpoints,
  capitalGainsBreakpoints2027,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  type OrdinaryBracket,
} from '@engine/constants'
import type { AccountBuckets } from '@engine/sequencing'
import type { LedgerLoopRow, OneTimeInflowParams } from '@shared/model'

const TREND = medicareCostTrend.value
const ANCHOR = TREND.anchorYear
const TABLE_EDGE = ANCHOR + TREND.premiums.length

/** The independent closed-form price level of a calendar year against the anchor: near-term years, then ultimate
 *  years, each by `Math.pow` (1 at and before the anchor). */
function level(calendarYear: number): number {
  if (calendarYear <= ANCHOR) return 1
  const nearYears = Math.min(calendarYear, TABLE_EDGE) - ANCHOR
  const ultimateYears = Math.max(0, calendarYear - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg, nearYears) * Math.pow(1 + TREND.cpiUltimate, ultimateYears)
}

/** The price level of `calendarYear` in the frame of a plan built in `built`: its dollars are the build year's (or the
 *  anchor's, for a plan built before it), so the level counts only the years after the later of the two. */
function frameLevel(built: number, calendarYear: number): number {
  const base = Math.max(built, ANCHOR)
  return calendarYear <= base ? 1 : level(calendarYear) / level(base)
}

const person = (birthYear: number): OverlayPerson => ({ birthYear })
const on = (household: Household, rmdEnabled = false): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled, household })
const single = (start: number, birthYear = 1966): Household => ({ startCalendarYear: start, filing: 'single', owner: person(birthYear) })
const emptySink = (): HealthYearSink => ({
  acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
})

interface Run {
  readonly household: Household
  readonly buckets: AccountBuckets
  readonly net: readonly number[]
  readonly basis: number
  readonly inputs?: TaxYearInputs
  readonly rmd?: boolean
  readonly taxEnabled?: boolean
}

/** One overlay run at zero real returns (the market just keeps pace with prices); `rows` is the year loop's ledger,
 *  `health.investmentIncome` each year's realized gain plus any ongoing investment income. */
function run(r: Run) {
  const years = r.net.length
  const rows: LedgerLoopRow[] = []
  const health = emptySink()
  const config: TaxOverlayConfig =
    r.taxEnabled === false ? { taxEnabled: false, rmdEnabled: r.rmd ?? false, household: r.household } : on(r.household, r.rmd ?? false)
  const out = runTaxAwareDecumulation(
    r.buckets,
    new Array<number>(years).fill(0),
    new Array<number>(years).fill(0),
    [...r.net],
    0.6,
    'proportional',
    config,
    {
      initialTaxableBasis: r.basis,
      ...r.inputs,
      ...(r.taxEnabled === false ? {} : { ledgerOut: rows, healthOut: health }),
    },
  )
  return { out, rows, health }
}

const TAXABLE_ONLY = (value: number): AccountBuckets => ({ taxable: value, pretax: 0, roth: 0 })

describe('AE1 to AE2 and the late-built plan: when the step lands and in which frame (R1, KTD1)', () => {
  it('AE1: a plan built in 2026, $100,000 on a typed $60,000 basis, a market that keeps pace with prices: the 2027 draw realizes 1 − 60,000 ÷ (100,000 × the 2027 price level) of each dollar (41.41% at the Trustees’ near-term 2.41%: $4,141.20 on $10,000), where today’s engine realized 40%', () => {
    const { rows, health } = run({ household: single(2026), buckets: TAXABLE_ONLY(100_000), net: [0, 10_000], basis: 60_000 })
    expect(rows[0]!.draw.taxable, 'premise: year 0 draws nothing').toBe(0)
    const drawn = rows[1]!.draw.taxable
    expect(drawn, 'premise: the 2027 draw comes from taxable').toBeGreaterThan(0)
    // In 2027 dollars the account is worth $100,000 × the level and the household still paid $60,000 for it.
    const share = 1 - 60_000 / (100_000 * level(2027))
    expect(health.investmentIncome[1]! / drawn).toBeCloseTo(share, 12)
    expect(share).toBeGreaterThan(0.4)
  })

  it('AE2: a plan built in 2024 (an aged plant) deflates nothing in its 2024 → 2025 and 2025 → 2026 steps; its first step is 2026 → 2027’s, so 2025 and 2026 draws realize exactly today’s 40% and the 2027 draw the deflated share', () => {
    const { rows, health } = run({ household: single(2024, 1964), buckets: TAXABLE_ONLY(100_000), net: [10_000, 10_000, 10_000, 10_000], basis: 60_000 })
    for (const t of [0, 1, 2]) {
      expect(rows[t]!.draw.taxable, `premise: year ${2024 + t} draws from taxable`).toBeGreaterThan(0)
      // A pro-rata draw keeps basis ÷ value, so before any step every draw realizes 1 − 0.6 exactly.
      expect(health.investmentIncome[t]! / rows[t]!.draw.taxable, `${2024 + t}`).toBeCloseTo(0.4, 12)
    }
    expect(health.investmentIncome[3]! / rows[3]!.draw.taxable).toBeCloseTo(1 - 0.6 / frameLevel(2024, 2027), 12)
    expect(frameLevel(2024, 2027), 'the frame counts one CPI year, 2026 → 2027').toBe(level(2027))
  })

  it('a plan built in 2028: year 0 draws on the typed basis exactly, and its first step is 2028 → 2029’s (the build year’s dollars, never 2026 → 2028’s rise)', () => {
    const { rows, health } = run({ household: single(2028, 1968), buckets: TAXABLE_ONLY(100_000), net: [10_000, 10_000], basis: 60_000 })
    expect(health.investmentIncome[0]! / rows[0]!.draw.taxable).toBeCloseTo(0.4, 12)
    expect(health.investmentIncome[1]! / rows[1]!.draw.taxable).toBeCloseTo(1 - 0.6 / frameLevel(2028, 2029), 12)
    expect(frameLevel(2028, 2029)).toBeCloseTo(level(2029) / level(2028), 15)
  })
})

describe('which money takes the step (KTD1)', () => {
  it('arrivals enter at full basis, then shrink with the year’s step: required-withdrawal excess, a taxable deposit and one-time money (the year-end cash local build 2’s left-over credit rides)', () => {
    const items: OneTimeInflowParams[] = [{ year: 2026, cashReal: 7_000 }]
    const { rows, out } = run({
      household: single(2026, 1950), // 76 in 2026: a required withdrawal
      buckets: { taxable: 0, pretax: 500_000, roth: 0 },
      net: [0],
      basis: 0,
      rmd: true,
      inputs: { contributions: [{ taxableByPerson: [3_000], pretaxByPerson: [0], rothByPerson: [0], hsaByPerson: [0] }], oneTimeInflows: items },
    })
    const excess = rows[0]!.rmdToTaxable
    expect(excess, 'premise: the required withdrawal’s excess moves to taxable').toBeGreaterThan(0)
    // Every arrival is after-tax money bought at 2026’s prices; at the year’s end the basis is in 2027’s.
    expect(out.finalTaxableBasis).toBeCloseTo((excess + 3_000 + 7_000) / level(2027), 9)
  })

  it('the knife-edge branch (the post-draw ledger reads 0 while stepYear’s state stays positive) rebuilds the basis from the year’s inflow, then takes the step; a plan built before the anchor rebuilds it unstepped', () => {
    // build 2's plant (`workingYearCredit.test.ts`): a Roth-only pool T and a stock weight w where w·T + (1 − w)·T lands
    // one float step ABOVE T, with a need of exactly T.
    let plant: { T: number; w: number } | undefined
    for (const T of [1_000.1, 12_345.67, 99_999.99]) {
      for (const w of [0.3, 0.35, 0.45, 0.55, 0.6, 0.65, 0.7]) {
        if (plant === undefined && w * T + (1 - w) * T > T) plant = { T, w }
      }
    }
    expect(plant).toBeDefined()
    const knife = (start: number) => {
      const { T, w } = plant!
      return runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: T }, [0.05], [0.02], [T], w, 'pre-tax-first', on(single(start, start - 60)), {
        oneTimeInflows: [{ year: start, cashReal: 7_000 }],
      })
    }
    const at2026 = knife(2026)
    expect(at2026.finalBuckets.taxable, 'premise: the branch built fresh buckets holding the year’s money').toBe(7_000)
    expect(at2026.finalTaxableBasis).toBeCloseTo(7_000 / level(2027), 9)
    expect(knife(2024).finalTaxableBasis, 'before the anchor the step is 1, and a step of 1 never divides').toBe(7_000)
  })

  it('a run with $0 of basis in every year keeps a $0 basis: never −0, never NaN', () => {
    const { out } = run({ household: single(2026), buckets: { taxable: 0, pretax: 0, roth: 200_000 }, net: [10_000, 10_000, 10_000], basis: 0 })
    expect(Object.is(out.finalTaxableBasis, 0)).toBe(true)
  })

  it('tax off: the basis takes no step (it prices nothing there, and `rankingStability` reads a tax-off run’s finalTaxableBasis)', () => {
    // No draw and no arrival: the typed figure, bit for bit.
    const bare = run({ household: single(2026), buckets: TAXABLE_ONLY(100_000), net: [0, 0, 0], basis: 60_000, taxEnabled: false })
    expect(bare.out.finalTaxableBasis).toBe(60_000)
    // Required withdrawals on: each year's excess enters at full basis and stays unstepped, so the basis is the typed
    // figure plus every dollar the taxable account gained (zero returns, no draw), never that sum over ~1.1 of prices.
    const rmd = run({ household: single(2026, 1950), buckets: { taxable: 100_000, pretax: 300_000, roth: 0 }, net: [0, 0, 0], basis: 60_000, rmd: true, taxEnabled: false })
    const arrived = rmd.out.finalBuckets.taxable - 100_000
    expect(arrived, 'premise: the excess reached taxable').toBeGreaterThan(0)
    expect(rmd.out.finalTaxableBasis).toBeCloseTo(60_000 + arrived, 6)
  })
})

// =============================================================================================
// The hand fixture: three years in nominal dollars from the forms (U2's step 6).
// =============================================================================================

/** The printed joint figures a year reads, and what each is worth in the dollars of a plan built in 2026 (`keep`),
 *  counted by hand. Through 2026: Rev. Proc. 2025-32's 2026 figures as printed. From 2027: Rev. Proc. 2026-35's 2027
 *  figures, back one year at the Trustees' 2.41 %, then 0.28 % less for each year after 2027 (the chained index runs
 *  slower than prices: CBO, February 2026). The 2027 figures are not one multiple of the 2026 ones. */
const lawIn = (year: number) =>
  year < 2027
    ? { keep: 1, deduction: standardDeductionMFJ.value, brackets: ordinaryBracketsMFJ.value, gains: capitalGainsBreakpoints.value.mfj }
    : {
        keep: 0.9972 ** (year - 2027) / 1.0241,
        deduction: standardDeductionMFJ2027.value,
        brackets: ordinaryBracketsMFJ2027.value,
        gains: capitalGainsBreakpoints2027.value.mfj,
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

/** One joint year's federal tax with no Social Security and no one 65 or over, in the engine's real dollars: Form
 *  1040's Qualified Dividends and Capital Gain Tax Worksheet, lines 1–25, on the year's printed brackets, standard
 *  deduction and 0 %/15 % breakpoints (`lawIn`), then Form 8960's line 17 (its $250,000 joint threshold is frozen nominal, so over the year's price level). */
function jointTaxByWorksheet(ordinary: number, gain: number, year: number): number {
  const { keep, deduction, brackets, gains: bp } = lawIn(year)
  const line1 = Math.max(0, ordinary + gain - deduction * keep) // taxable income
  const line4 = gain
  const line5 = Math.max(0, line1 - line4)
  const line7 = Math.min(line1, bp.zeroRateUpTo * keep)
  const line8 = Math.min(line5, line7)
  const line9 = line7 - line8 // taxed at 0 %
  const line10 = Math.min(line1, line4)
  const line12 = line10 - line9
  const line14 = Math.min(line1, bp.fifteenRateUpTo * keep)
  const line16 = Math.max(0, line14 - (line5 + line9))
  const line17 = Math.min(line12, line16)
  const line20 = line10 - (line9 + line17)
  const line23 = line17 * 0.15 + line20 * 0.2 + bracketTax(line5, brackets, keep)
  const line24 = bracketTax(line1, brackets, keep)
  // Form 8960: line 12 is the gain (the pension is never investment income), line 13 MAGI = AGI.
  const f8960line14 = 250_000 / level(year)
  const f8960line16 = Math.min(gain, Math.max(0, ordinary + gain - f8960line14))
  return Math.min(line23, line24) + f8960line16 * 0.038
}

describe('the hand fixture: a couple past the surtax line, one account on a typed basis, three years in nominal dollars (U2 step 6)', () => {
  // A joint return, both under 65, $320,000 a year of pension (ordinary income, never investment income), a $1,000,000
  // brokerage account bought for $600,000, and $50,000 a year of spending the account pays with the year's tax on top.
  const START = 2026
  const PENSION = 320_000
  const household: Household = { startCalendarYear: START, filing: 'mfj', owner: person(1966), spouse: person(1968) }
  const got = run({
    household,
    buckets: TAXABLE_ONLY(1_000_000),
    net: [50_000, 50_000, 50_000],
    basis: 600_000,
    inputs: { ongoingTaxableGrossUp: [PENSION, PENSION, PENSION] },
  })

  // The household's own records, in each year's dollars: the dollars paid stay $600,000 less each sale's share.
  let basisNominal = 600_000
  let valueReal = 1_000_000
  const expected: { gain: number; tax: number; valueReal: number }[] = []
  for (let t = 0; t < 3; t++) {
    const year = START + t
    const drawnReal = got.rows[t]!.draw.taxable
    const valueNominal = valueReal * level(year)
    const proceedsNominal = drawnReal * level(year)
    const basisSold = basisNominal * (proceedsNominal / valueNominal) // Pub 550: the sold share's basis
    const gainNominal = proceedsNominal - basisSold // Form 8949, column (h)
    const gain = gainNominal / level(year) // into the engine's dollars once
    expected.push({ gain, tax: jointTaxByWorksheet(PENSION, gain, year), valueReal })
    basisNominal -= basisSold
    valueReal -= drawnReal // zero real returns: the account keeps pace with prices and loses only the draw
  }

  it('premise: every year draws from the account, and its opening value is the hand ledger’s', () => {
    for (let t = 0; t < 3; t++) {
      expect(got.rows[t]!.draw.taxable, `t=${t}`).toBeGreaterThan(0)
      expect(got.rows[t]!.start.taxable, `t=${t}`).toBeCloseTo(expected[t]!.valueReal, 6)
    }
  })

  it('each year’s realized gain is proceeds less the dollars paid for the sold share, in that year’s dollars, converted once', () => {
    for (let t = 0; t < 3; t++) expect(got.health.investmentIncome[t]!, `t=${t}`).toBeCloseTo(expected[t]!.gain, 6)
  })

  it('each year’s tax is the worksheet’s and Form 8960’s on that gain (the household is past the surtax line every year)', () => {
    for (let t = 0; t < 3; t++) {
      const magiOver = PENSION + expected[t]!.gain - 250_000 / level(START + t)
      expect(magiOver, `t=${t}: past the line`).toBeGreaterThan(expected[t]!.gain)
      expect(got.rows[t]!.taxPaid, `t=${t}`).toBeCloseTo(expected[t]!.tax, 4)
    }
  })

  it('the end basis is the dollars still paid for what is left, in the next year’s prices (KTD1: the horizon-end basis is in 2029’s)', () => {
    expect(got.out.finalTaxableBasis).toBeCloseTo(basisNominal / level(START + 3), 6)
  })
})
