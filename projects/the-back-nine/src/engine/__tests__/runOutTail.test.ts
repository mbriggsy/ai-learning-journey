/**
 * The year after a run-out, U2 (`docs/plans/features/after-run-out-build-spec.md`, KTD1 to KTD4; R1, R2, R5): the tax
 * overlay prices each retired year after a future's money runs out into its own sink (`runOutTailOut`), the run-out
 * year carries its shortfall from the depletion test's own figures, and one pure helper (`runOutYearPaid`) turns an
 * entry and that year's rule terms into the living spending the year paid.
 *
 * ORACLES (DND 012, insight 137): every expected figure is worked by hand from the outside source before the engine
 * runs, never copied from an engine output. Taxable Social Security is IRS Pub 915 Worksheet 1, line by line
 * (`worksheet1` below: the form is the rule's oracle, never our paraphrase); the federal tax is the standard deduction,
 * the §63(f) addition per 65+ filer, Schedule 1-A Part V's senior bonus (per person, inside 2025 to 2028) and the
 * bracket table, each read from `@engine/constants` and applied by hand; the state's flat rate and deduction the same
 * way; the Medicare bill is the standard premium plus the add-ons of the highest tier whose line the lagged income is
 * over, from the canonical IRMAA table, at the filing status two years back. Each scenario asserts its run-out year D,
 * worked by hand, before any figure.
 *
 * U10 (KTD2 steps 2 and 3, R3, A4) adds the two kinds of year U2 refused: a year under 65 on the marketplace, whose
 * premium after its credit is §36B worked by hand (`netPremiumByHand`: the applicable percentage read off the coverage
 * year's table in `@engine/constants`, the poverty line as the engine reads it, `fplForHousehold`, checked against the
 * guidelines' own figures), and a clamped working year, walked without pricing, whose Medicare income entry is the
 * loop's own sum with its taxable benefit from Worksheet 1 on a provisional income that holds the pay. The tail is
 * module-private, so a walked year's entry is read off the bill two years on (insight 011), with fixtures built so an
 * entry missing any term bills a different tier.
 *
 * THE FRAME. The federal fixtures start in 2022, a plan built before the trend table's 2026 anchor (an aged plant's
 * shape): every one of their calendar years sits at or before the anchor, so their price level is 1 (the §86 lines and
 * the senior bonus are the statute's nominal figures), every Medicare bill year is at or before 2026 (the pinned table's
 * lines, the anchor's standard premium, scales of 1), and the hand figures need no price index. The state fixtures and
 * the stresses start in 2026 (a state's rate schedule begins in 2026), and their later years divide each frozen figure
 * by the price level worked by hand from the Trustees' near-term rate (`priceLevel`). The federal brackets, the standard
 * deduction and the §63(f) addition are the printed 2026 figures through 2026, then the printed 2027 ones in 2026's dollars
 * (`lawIn`).
 *
 * Rates in comments are written "≈0.04": the constants gate reads comments too.
 */
import { describe, it, expect } from 'vitest'
import {
  runTaxAwareDecumulation,
  type HealthYearSink,
  type Household,
  type HouseholdYear,
  type TaxOverlayConfig,
  type TaxYearInputs,
  type WorkingYearOutsideIncome,
} from '@engine/taxOverlay'
import { fplForHousehold } from '@engine/healthOverlay'
import { runOutYearPaid } from '@engine/spendingRule'
import { cashTermsForYear } from '@engine/simulate'
import type { PersonOffsets } from '@engine/benefitYear'
import type { GeneralBucketKey } from '@engine/sequencing'
import {
  acaApplicablePercentage,
  acaApplicablePercentage2027,
  age65AdditionMFJ,
  age65AdditionMFJ2027,
  age65AdditionSingle,
  age65AdditionSingle2027,
  federalPovertyGuidelines,
  federalPovertyGuidelines2026,
  irmaa,
  medicareCostTrend,
  niit,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle,
  ordinaryBracketsSingle2027,
  partB2026,
  seniorBonus,
  ssProvisionalThresholds,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  standardDeductionSingle,
  standardDeductionSingle2027,
  stateRateForYear,
  stateStandardDeductionFor,
  type AcaApplicablePercentageTable,
} from '@engine/constants'
import {
  NEVER_DEPLETED,
  type CompiledBudget,
  type FilingStatus,
  type InheritedLedgerParams,
  type LedgerLoopRow,
  type MarketAssumptions,
  type PersonInputs,
  type RetirementState,
  type RunOutRetiredEntry,
  type RunOutTailEntry,
  type RunOutYearEntry,
  type SimulationParams,
  type SpendingRuleYearTerms,
} from '@shared/model'

// ---------------------------------------------------------------------------------------------------------------------
// The hand oracles (each reads only the constants and the outside rule it names)
// ---------------------------------------------------------------------------------------------------------------------

const TREND = medicareCostTrend.value

/** A frozen nominal figure's price level in `calendarYear`: 1 at and before the trend table's anchor, then the product
 *  of (1 + the Trustees' near-term CPI rate) over each year after it (every year here is inside the printed table). */
const priceLevel = (calendarYear: number): number => {
  if (calendarYear > TREND.anchorYear + TREND.premiums.length) throw new Error('priceLevel: past the printed table')
  let level = 1
  for (let y = TREND.anchorYear + 1; y <= calendarYear; y++) level *= 1 + TREND.cpiNearTermAvg
  return level
}

/** IRS Pub 915 Worksheet 1 (taxable benefits), line by line. Lines 8 and 10 are §86's base amount and the gap to its
 *  adjusted base amount, frozen nominal (read from `ssProvisionalThresholds`), over the year's price level. These
 *  households have no tax-exempt interest (line 4) and no adjustments (line 6). */
const worksheet1 = (benefits: number, otherIncome: number, filing: FilingStatus, level: number): number => {
  const th = filing === 'mfj' ? ssProvisionalThresholds.value.mfj : ssProvisionalThresholds.value.single
  const line1 = benefits
  const line2 = line1 * 0.5
  const line3 = otherIncome
  const line4 = 0
  const line5 = line2 + line3 + line4
  const line6 = 0
  if (!(line6 < line5)) return 0
  const line7 = line5 - line6
  const line8 = th.fiftyPctOver / level
  if (!(line8 < line7)) return 0
  const line9 = line7 - line8
  const line10 = (th.eightyFivePctOver - th.fiftyPctOver) / level
  const line11 = Math.max(0, line9 - line10)
  const line12 = Math.min(line9, line10)
  const line13 = line12 / 2
  const line14 = Math.min(line2, line13)
  const line15 = line11 * 0.85
  const line16 = line14 + line15
  const line17 = line1 * 0.85
  return Math.min(line16, line17) // line 18
}

/** The printed federal figures a year reads, and what each is worth in the dollars of a plan built in 2026 or before
 *  (`keep`), counted by hand. Through 2026: the 2026 figures as printed. From 2027: the 2027 figures (Rev. Proc. 2026-35),
 *  back one year at the Trustees' 2.41 %, then 0.28 % less for each year after 2027 (the chained index runs slower than
 *  prices: CBO, February 2026). The 2027 figures are not one multiple of the 2026 ones. */
const lawIn = (filing: FilingStatus, year: number) => {
  const joint = filing === 'mfj'
  return year < 2027
    ? {
        keep: 1,
        deduction: (joint ? standardDeductionMFJ : standardDeductionSingle).value,
        addition: (joint ? age65AdditionMFJ : age65AdditionSingle).value,
        brackets: (joint ? ordinaryBracketsMFJ : ordinaryBracketsSingle).value,
      }
    : {
        keep: 0.9972 ** (year - 2027) / 1.0241,
        deduction: (joint ? standardDeductionMFJ2027 : standardDeductionSingle2027).value,
        addition: (joint ? age65AdditionMFJ2027 : age65AdditionSingle2027).value,
        brackets: (joint ? ordinaryBracketsMFJ2027 : ordinaryBracketsSingle2027).value,
      }
}

/** The federal income tax on an AGI with no capital gain (so the bonus's MAGI is the AGI): the standard deduction, the
 *  §63(f) addition per 65+ filer, and inside its window Schedule 1-A Part V's bonus (each 65+ person's $6,000 less 6% of
 *  MAGI over the start, both frozen nominal, over the price level), then the bracket table band by band. The
 *  deduction, the addition and every band's top are the year's own printed figures (`lawIn`). */
const federalByHand = (agi: number, filing: FilingStatus, count65: number, calendarYear: number, level: number): number => {
  const sb = seniorBonus.value
  const law = lawIn(filing, calendarYear)
  const inWindow = calendarYear >= seniorBonus.effectiveFrom! && calendarYear <= seniorBonus.sunsetAfter!
  const start = (filing === 'mfj' ? sb.phaseOutStart.mfj : sb.phaseOutStart.single) / level
  const bonusEach = Math.max(0, sb.perPerson65Plus / level - sb.phaseOutRatePerDollar * Math.max(0, agi - start))
  const deduction =
    law.deduction * law.keep +
    law.addition * law.keep * count65 +
    (inWindow ? bonusEach * count65 : 0)
  const taxable = Math.max(0, agi - deduction)
  let tax = 0
  let bandFloor = 0
  for (const band of law.brackets) {
    const lineTop = band.upTo === null ? taxable : band.upTo * law.keep
    const bandTop = Math.min(taxable, lineTop)
    if (bandTop > bandFloor) tax += (bandTop - bandFloor) * band.rate
    if (taxable <= lineTop) break
    bandFloor = lineTop
  }
  return tax
}

/** The year's Medicare bill for a bill year at or before 2026 whose income year is before the anchor (price level 1,
 *  the pinned table's lines, the anchor's standard premium, every surcharge scale 1): per enrolled person, 12 × (the
 *  standard premium plus the Part B and Part D add-ons of the highest tier whose line the lagged income is over; tiers 1
 *  to 4 are "more than" lines). */
const medicareByHand = (lagged: number, filing: FilingStatus, enrolled: number): { cost: number; surcharge: number } => {
  let addOns = 0
  for (const tier of irmaa.value.tiers) {
    const line = filing === 'mfj' ? tier.mfjMagiThreshold : tier.singleMagiThreshold
    if (tier.lowerBoundInclusive ? lagged >= line : lagged > line) addOns = tier.partBSurchargeMonthly + tier.partDSurchargeMonthly
  }
  return { cost: enrolled * (partB2026.value.standardPremiumMonthly + addOns) * 12, surcharge: enrolled * addOns * 12 }
}

// ---------------------------------------------------------------------------------------------------------------------
// Fixtures and readers
// ---------------------------------------------------------------------------------------------------------------------

const zeros = (n: number): number[] => Array.from({ length: n }, () => 0)
const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const TAX_ON = (household: Household): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled: false, household })
const ROTH_FIRST: readonly GeneralBucketKey[] = ['roth', 'taxable', 'pretax']
const STOCK_W = 0.5

const runOutEntry = (sink: readonly RunOutTailEntry[]): RunOutYearEntry => {
  const e = sink[0]
  if (e === undefined || e.kind !== 'run-out') throw new Error('the sink does not open on the run-out year')
  return e
}
const retiredAt = (sink: readonly RunOutTailEntry[], t: number): RunOutRetiredEntry => {
  const e = sink.find((x) => x.t === t)
  if (e === undefined || e.kind !== 'retired') throw new Error(`no retired entry for year ${t}`)
  return e
}
const taxOf = (e: RunOutRetiredEntry): number => e.tax.federal + e.tax.state

/** A retired couple, both born 1955 (67 in 2022: 65 or over, Medicare from year 0), no state priced. */
const OWNER_55 = { birthYear: 1955 }
const SPOUSE_55 = { birthYear: 1955 }
const COUPLE_2022: Household = { startCalendarYear: 2022, filing: 'mfj', owner: OWNER_55, spouse: SPOUSE_55 }

/**
 * THE COUPLE (scenarios 1 and 2). $40,000 of Social Security and a $40,000 taxable pension every year, Medicare from
 * year 0 on a pre-sim income of $100,000, $380,000 pre-tax and nothing else, drawn Roth first. Year 0 converts $230,000
 * to Roth and nets $160,000; year 1 nets $170,000; zero returns.
 *
 * D BY HAND. Year 0 (2022): the conversion leaves $150,000 pre-tax and $230,000 Roth. Medicare bills the $100,000 seed,
 * under the first tier: 2 × 12 × the 2026 premium ≈ $4,869.60. Other income is the conversion and the pension, $270,000:
 * Worksheet 1 line 7 = $290,000, line 16 far over line 17, so 85% of the benefit is taxable, $34,000; AGI $304,000. No
 * bonus in 2022: deduction $32,200 + 2 × $1,650 = $35,500, taxable $268,500: 10% of $24,800 + 12% of $76,000 + 22% of
 * $110,600 + 24% of $57,100 = $2,480 + $9,120 + $24,332 + $13,704 = $49,636. The Roth pays the draws, which add no
 * income, so the gross is $160,000 + $4,869.60 + $49,636 = $214,505.60, under the $380,000 total: funded. Year 1
 * (2023): $15,494.40 Roth and $150,000 pre-tax, $165,494.40 in all, against $170,000 + $4,869.60 (the second seed):
 * the year cannot be paid, so D = 1. Its draws take everything: other income $150,000 + $40,000, taxable benefit
 * $34,000, AGI $224,000, taxable $188,500, tax $2,480 + $9,120 + 22% of $87,700 = $30,894; gross $205,763.60;
 * shortfall $205,763.60 − $165,494.40 = $40,269.20.
 *
 * Medicare's income history the tail bills on: year 0's $304,000 (tier 2: over the second joint line, under the third),
 * year 1's $224,000 (tier 1), and from year 2 the tail's own, $40,000 + $19,600 = $59,600 (under every line).
 */
const coupleRun = (extra: Partial<TaxYearInputs> = {}) => {
  const sink: RunOutTailEntry[] = []
  const result = runTaxAwareDecumulation(
    { taxable: 0, pretax: 380_000, roth: 0 },
    zeros(5),
    zeros(5),
    [160_000, 170_000, 170_000, 170_000, 170_000],
    STOCK_W,
    'custom',
    TAX_ON(COUPLE_2022),
    {
      ssBenefits: flat(5, 40_000),
      ongoingTaxableGrossUp: flat(5, 40_000),
      conversions: [230_000],
      healthcareEnabled: true,
      irmaaMagiSeed: [100_000, 100_000],
      runOutTailOut: sink,
      ...extra,
    },
    ROTH_FIRST,
  )
  return { result, sink }
}

// The couple's hand figures (each worked in the fixture's comment).
const COUPLE_TAX_Y0 = federalByHand(230_000 + 40_000 + worksheet1(40_000, 270_000, 'mfj', 1), 'mfj', 2, 2022, 1)
const COUPLE_MEDICARE_SEED = medicareByHand(100_000, 'mfj', 2).cost
const COUPLE_GROSS_Y0 = 160_000 + COUPLE_MEDICARE_SEED + COUPLE_TAX_Y0
const COUPLE_TOTAL_Y1 = 380_000 - COUPLE_GROSS_Y0
const COUPLE_TAX_Y1 = federalByHand(150_000 + 40_000 + worksheet1(40_000, 190_000, 'mfj', 1), 'mfj', 2, 2023, 1)
const COUPLE_GROSS_Y1 = 170_000 + COUPLE_MEDICARE_SEED + COUPLE_TAX_Y1
const COUPLE_HISTORY = [
  230_000 + 40_000 + worksheet1(40_000, 270_000, 'mfj', 1),
  150_000 + 40_000 + worksheet1(40_000, 190_000, 'mfj', 1),
  40_000 + worksheet1(40_000, 40_000, 'mfj', 1),
]

/** A run whose money runs out in year 0 on a $1,000 Roth: everything after is the tail. */
const tinyPoolRun = (household: Household, horizon: number, inputs: TaxYearInputs, net = 50_000) => {
  const sink: RunOutTailEntry[] = []
  const result = runTaxAwareDecumulation(
    { taxable: 0, pretax: 0, roth: 1_000 },
    zeros(horizon),
    zeros(horizon),
    flat(horizon, net),
    STOCK_W,
    'proportional',
    TAX_ON(household),
    { ...inputs, runOutTailOut: sink },
  )
  return { result, sink }
}

/** Every number compared by `Object.is`, every array element by element, every object key by key. */
const expectSameBits = (a: unknown, b: unknown, path: string): void => {
  if (typeof a === 'number' || typeof b === 'number') {
    expect(Object.is(a, b), `${path}: ${String(a)} vs ${String(b)}`).toBe(true)
    return
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    expect(Array.isArray(a) && Array.isArray(b), `${path}: an array on one side only`).toBe(true)
    const xs = a as unknown[]
    const ys = b as unknown[]
    expect(xs.length, `${path}.length`).toBe(ys.length)
    xs.forEach((x, i) => expectSameBits(x, ys[i], `${path}[${i}]`))
    return
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort()
    const kb = Object.keys(b).sort()
    expect(ka, `${path} keys`).toEqual(kb)
    for (const k of ka) expectSameBits((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`)
    return
  }
  expect(a, path).toBe(b)
}

// ---------------------------------------------------------------------------------------------------------------------
// Scenario 1 and the zero branch: the couple's tail years are taxed on their income alone (Pub 915 + the brackets)
// ---------------------------------------------------------------------------------------------------------------------

describe('the run-out tail prices each retired year after the run-out (KTD2 step 1, R1, R5)', () => {
  it('the couple runs out in year 1, and its years 2 to 4 are taxed at net 0 on an empty pool, matching Worksheet 1 and the brackets', () => {
    const { result, sink } = coupleRun()
    // D first (worked in the fixture's comment).
    expect(COUPLE_GROSS_Y0).toBeLessThan(380_000)
    expect(170_000 + COUPLE_MEDICARE_SEED).toBeGreaterThan(COUPLE_TOTAL_Y1)
    expect(result.depletionYear).toBe(1)
    expect(sink.map((e) => [e.t, e.kind])).toEqual([
      [1, 'run-out'],
      [2, 'retired'],
      [3, 'retired'],
      [4, 'retired'],
    ])
    // Each tail year (insight 197's zero branch: no draw, no pool, income taxed): Worksheet 1 on $40,000 of benefits and
    // $40,000 of pension: line 5 $60,000, line 9 $28,000, line 11 $16,000, line 14 $6,000, line 15 $13,600, line 16
    // $19,600 under line 17's $34,000, so $19,600 is taxable; AGI $59,600.
    //   2024: no bonus; taxable $59,600 − $35,500 = $24,100, all in the 10% band: $2,410.
    //   2025, 2026: the bonus is 2 × $6,000 (AGI far under the $150,000 start), deduction $47,500, taxable $12,100: $1,210.
    const handTaxable = worksheet1(40_000, 40_000, 'mfj', 1)
    expect(handTaxable).toBeCloseTo(19_600, 9)
    for (const [t, worked] of [[2, 2_410], [3, 1_210], [4, 1_210]] as const) {
      const e = retiredAt(sink, t)
      const hand = federalByHand(40_000 + handTaxable, 'mfj', 2, 2022 + t, priceLevel(2022 + t))
      expect(hand).toBeCloseTo(worked, 9)
      expect(e.tax.federal).toBeCloseTo(hand, 6)
      expect(e.tax.federal).toBeGreaterThan(0)
      expect(e.tax.state).toBe(0)
      expect(e.premiums.acaNet).toBe(0)
      expect(e.premiums.medicareExtras).toBe(0)
    }
  })

  it('the 3.8% surtax on investment income reaches every year after the run-out', () => {
    // $250,000 of rent (investment income) and $40,000 of Social Security, 85% of it taxable, $34,000: an income of
    // $284,000, $34,000 over the joint line. The surtax is the rate on the smaller of the rent and that $34,000, $1,292,
    // beside the brackets on $284,000 − $35,500 = $248,500: $2,480 + $9,120 + $24,332 + 24% of $37,100 = $44,836 (the
    // bonus years' $150,000 start is far under this income, so no bonus). $46,128 in all, each of years 1 to 4.
    const { result, sink } = tinyPoolRun(COUPLE_2022, 5, { ssBenefits: flat(5, 40_000), ongoingTaxableGrossUp: flat(5, 250_000), ongoingInvestmentGrossUp: flat(5, 250_000) })
    expect(result.depletionYear).toBe(0)
    const agi = 250_000 + worksheet1(40_000, 250_000, 'mfj', 1)
    expect(agi).toBe(284_000)
    const surtax = niit.value.rate * Math.min(250_000, agi - niit.value.thresholdMfj)
    expect(surtax).toBeCloseTo(1_292, 9)
    for (const t of [1, 2, 3, 4]) {
      const hand = federalByHand(agi, 'mfj', 2, 2022 + t, 1) + surtax
      expect(hand).toBeCloseTo(46_128, 9)
      expect(taxOf(retiredAt(sink, t)), `year ${t}`).toBeCloseTo(hand, 6)
    }
  })

  it('a run that lasts adds nothing to the sink', () => {
    const sink: RunOutTailEntry[] = []
    const result = runTaxAwareDecumulation(
      { taxable: 0, pretax: 0, roth: 2_000_000 }, zeros(4), zeros(4), flat(4, 50_000), STOCK_W, 'proportional', TAX_ON(COUPLE_2022),
      { ssBenefits: flat(4, 40_000), runOutTailOut: sink },
    )
    // $2,000,000 of Roth against four years of $50,000 (no tax on Roth draws, taxable benefit on no other income 0).
    expect(result.depletionYear).toBe(NEVER_DEPLETED)
    expect(sink).toEqual([])
  })

  it('a future that runs out in its own last year carries one entry, the run-out year', () => {
    // One year, $50,000 net against a $1,000 Roth: D = 0, the horizon's last year. Nothing taxable (no income): the
    // gross is the net, the shortfall $50,000 − $1,000 = $49,000.
    const { result, sink } = tinyPoolRun(COUPLE_2022, 1, {})
    expect(result.depletionYear).toBe(0)
    expect(sink).toHaveLength(1)
    expect(runOutEntry(sink).t).toBe(0)
    expect(runOutEntry(sink).shortfall).toBeCloseTo(49_000, 9)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Scenario 2: Medicare's two-year lookback continues across the run-out
// ---------------------------------------------------------------------------------------------------------------------

describe('Medicare after the run-out bills on the loop’s entries, then the tail’s own (KTD2 steps 2 and 4)', () => {
  it('D+1 bills tier 2 on year 0’s income, D+2 tier 1 on the run-out year’s (the whole pool drawn), D+3 no tier on D+1’s priced income', () => {
    const { result, sink } = coupleRun()
    expect(result.depletionYear).toBe(1)
    // The history, by hand: year 0 $304,000 (over the second joint line, under the third), year 1 $224,000 (over the first,
    // under the second), year 2 $59,600 (under the first).
    expect(COUPLE_HISTORY[0]).toBeCloseTo(304_000, 9)
    expect(COUPLE_HISTORY[1]).toBeCloseTo(224_000, 9)
    expect(COUPLE_HISTORY[2]).toBeCloseTo(59_600, 9)
    // Year 2 (D+1) bills on year 0, year 3 (D+2) on year 1, year 4 (D+3) on year 2; both enrolled, filing joint throughout.
    // Tier 2's add-ons are ≈$240.40 a month a person (Part B plus Part D), tier 1's ≈$95.70.
    const hand = [medicareByHand(COUPLE_HISTORY[0]!, 'mfj', 2), medicareByHand(COUPLE_HISTORY[1]!, 'mfj', 2), medicareByHand(COUPLE_HISTORY[2]!, 'mfj', 2)]
    const tier2 = irmaa.value.tiers[1]!
    const tier1 = irmaa.value.tiers[0]!
    expect(hand[0]!.surcharge).toBeCloseTo(2 * 12 * (tier2.partBSurchargeMonthly + tier2.partDSurchargeMonthly), 9)
    expect(hand[1]!.surcharge).toBeCloseTo(2 * 12 * (tier1.partBSurchargeMonthly + tier1.partDSurchargeMonthly), 9)
    expect(hand[2]!.surcharge).toBe(0)
    for (let i = 0; i < 3; i++) {
      const e = retiredAt(sink, 2 + i)
      expect(e.premiums.medicare, `year ${2 + i}`).toBeCloseTo(hand[i]!.cost, 9)
      expect(e.premiums.irmaaSurcharge, `year ${2 + i}`).toBeCloseTo(hand[i]!.surcharge, 9)
    }
  })

  it('a first death after the run-out: the survivor’s benefit and single filing from d, the single surcharge lines from d + 2', () => {
    // One death: the owner (born 1955) is not living from year 2, so d = 2 (living while t < the death year). The spouse
    // (born 1956) keeps a $90,000 pension; Social Security is $50,000 while both live ($30,000 + $20,000), then the
    // survivor's benefit, the larger, $30,000. $1,000 of Roth against $50,000 a year: D = 0 (the year needs $50,000 plus
    // its Medicare).
    const owner = { birthYear: 1955 }
    const spouse = { birthYear: 1956 }
    const household: Household = { startCalendarYear: 2022, filing: 'mfj', owner, spouse }
    const both: HouseholdYear = { living: [owner, spouse] }
    const one: HouseholdYear = { living: [spouse] }
    const { result, sink } = tinyPoolRun(household, 5, {
      householdYears: [both, both, one, one, one],
      ssBenefits: [50_000, 50_000, 30_000, 30_000, 30_000],
      ongoingTaxableGrossUp: flat(5, 90_000),
      healthcareEnabled: true,
      irmaaMagiSeed: [100_000, 100_000],
    })
    expect(result.depletionYear).toBe(0)
    // Taxable benefit and AGI by year, Worksheet 1:
    //   joint (years 0, 1): line 7 $115,000, line 9 $83,000, line 16 $66,350 over line 17's $42,500: $42,500; AGI $132,500.
    //   single (years 2 to 4): line 7 $105,000, line 9 $80,000, line 16 $64,850 over line 17's $25,500: $25,500; AGI $115,500.
    const jointAgi = 90_000 + worksheet1(50_000, 90_000, 'mfj', 1)
    const singleAgi = 90_000 + worksheet1(30_000, 90_000, 'single', 1)
    expect(jointAgi).toBeCloseTo(132_500, 9)
    expect(singleAgi).toBeCloseTo(115_500, 9)
    // Tax by year:
    //   1 (2023, joint, two 65+): taxable $132,500 − $35,500 = $97,000: $2,480 + 12% of $72,200 = $11,144.
    //   2 (2024, single, one 65+): deduction $16,100 + $2,050 = $18,150, taxable $97,350: $1,240 + $4,560 + 22% of
    //     $46,950 = $16,129.
    //   3, 4 (2025, 2026, single): the bonus $6,000 − 6% of ($115,500 − $75,000) = $3,570; taxable $93,780:
    //     $1,240 + $4,560 + 22% of $43,380 = $15,343.60.
    const handTax = [
      federalByHand(jointAgi, 'mfj', 2, 2023, 1),
      federalByHand(singleAgi, 'single', 1, 2024, 1),
      federalByHand(singleAgi, 'single', 1, 2025, 1),
      federalByHand(singleAgi, 'single', 1, 2026, 1),
    ]
    expect(handTax.map((x) => Math.round(x * 100) / 100)).toEqual([11_144, 16_129, 15_343.6, 15_343.6])
    for (let i = 0; i < 4; i++) expect(retiredAt(sink, 1 + i).tax.federal, `year ${1 + i}`).toBeCloseTo(handTax[i]!, 6)
    // Medicare by year (the bill reads the income and the filing status two years back):
    //   1: the second seed, joint, both enrolled: no tier.
    //   2 (d): the loop's year 0, $132,500 joint, only the survivor enrolled: no tier on the joint lines.
    //   3 (d + 1): the tail's year 1, $132,500, filed jointly that year: no tier. (On the single lines it would be tier 1.)
    //   4 (d + 2): the tail's year 2, $115,500, filed single that year: tier 1 on the single lines.
    expect(medicareByHand(jointAgi, 'single', 1).surcharge).toBeGreaterThan(0) // a single line at d + 1 would bill here
    expect(medicareByHand(singleAgi, 'mfj', 1).surcharge).toBe(0) // a joint line at d + 2 would not
    const handMedicare = [
      medicareByHand(100_000, 'mfj', 2),
      medicareByHand(jointAgi, 'mfj', 1),
      medicareByHand(jointAgi, 'mfj', 1),
      medicareByHand(singleAgi, 'single', 1),
    ]
    for (let i = 0; i < 4; i++) {
      const e = retiredAt(sink, 1 + i)
      expect(e.premiums.medicare, `year ${1 + i}`).toBeCloseTo(handMedicare[i]!.cost, 9)
      expect(e.premiums.irmaaSurcharge, `year ${1 + i}`).toBeCloseTo(handMedicare[i]!.surcharge, 9)
    }
    // The run-out year's shortfall: $50,000 + Medicare on the seed + year 0's joint tax (the Roth draw adds no income)
    // less the $1,000 it had.
    const grossY0 = 50_000 + medicareByHand(100_000, 'mfj', 2).cost + federalByHand(jointAgi, 'mfj', 2, 2022, 1)
    expect(runOutEntry(sink).shortfall).toBeCloseTo(grossY0 - 1_000, 6)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Scenario 4: the state's tax in a year after the run-out (PA's flat base, NC's flat rate over its deduction)
// ---------------------------------------------------------------------------------------------------------------------

describe('the state’s tax after the run-out (KTD2 step 1)', () => {
  const owner = { birthYear: 1956 }
  const spouse = { birthYear: 1956 }

  it('Pennsylvania: rental income at the flat rate, Social Security exempt, no deduction', () => {
    // $40,000 of Social Security and $30,000 of rent (investment income, the 3.8% surtax far off at this income). PA taxes
    // the rent at its flat rate (≈0.03) with no deduction and exempts the benefit: $30,000 × the rate ≈ $921 a year.
    const { result, sink } = tinyPoolRun({ startCalendarYear: 2026, filing: 'mfj', owner, spouse, retirementState: 'PA' }, 3, {
      ssBenefits: flat(3, 40_000),
      ongoingTaxableGrossUp: flat(3, 30_000),
      ongoingInvestmentGrossUp: flat(3, 30_000),
    })
    expect(result.depletionYear).toBe(0)
    for (const t of [1, 2]) {
      const hand = 30_000 * stateRateForYear('PA', 2026 + t)
      expect(hand).toBeCloseTo(921, 6)
      expect(retiredAt(sink, t).tax.state).toBeCloseTo(hand, 9)
    }
  })

  it('North Carolina: a taxable pension at the flat rate over the frozen deduction, Social Security exempt', () => {
    // $40,000 of Social Security and a $60,000 pension. NC exempts the benefit and taxes the pension over its joint
    // deduction, frozen nominal, so over the price level: 2027 ≈ ($60,000 − $25,500 ÷ ≈1.0241) × ≈0.035 ≈ $1,224.99.
    const { result, sink } = tinyPoolRun({ startCalendarYear: 2026, filing: 'mfj', owner, spouse, retirementState: 'NC' }, 3, {
      ssBenefits: flat(3, 40_000),
      ongoingTaxableGrossUp: flat(3, 60_000),
    })
    expect(result.depletionYear).toBe(0)
    for (const t of [1, 2]) {
      const year = 2026 + t
      const hand = Math.max(0, 60_000 - stateStandardDeductionFor('NC', 'mfj') / priceLevel(year)) * stateRateForYear('NC', year)
      expect(retiredAt(sink, t).tax.state, `year ${t}`).toBeCloseTo(hand, 9)
    }
    expect(retiredAt(sink, 1).tax.state).toBeCloseTo(1_224.99, 1)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Scenario 5: the stresses reach a tail year exactly as they reach the loop's own year
// ---------------------------------------------------------------------------------------------------------------------

describe('the higher-taxes and higher-inflation stresses move a tail year as they move the loop’s own (R5)', () => {
  const owner = { birthYear: 1956 }
  const spouse = { birthYear: 1956 }
  const nc: Household = { startCalendarYear: 2026, filing: 'mfj', owner, spouse, retirementState: 'NC' }
  const income: TaxYearInputs = { ssBenefits: flat(3, 40_000), ongoingTaxableGrossUp: flat(3, 60_000) }
  /** The loop's own year with the same income: a $10,000,000 Roth and nothing to fund, so each year's gross is the tax on
   *  that income alone (a Roth draw adds none), recorded on the ledger row. */
  const loopOwnTax = (stress: TaxYearInputs): number[] => {
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 10_000_000 }, zeros(3), zeros(3), zeros(3), STOCK_W, 'proportional', TAX_ON(nc), {
      ...income,
      ...stress,
      ledgerOut: rows,
    })
    return [1, 2].map((t) => rows.find((r) => r.t === t)!.taxPaid)
  }
  const tailTax = (stress: TaxYearInputs): number[] => {
    const { result, sink } = tinyPoolRun(nc, 3, { ...income, ...stress })
    expect(result.depletionYear).toBe(0)
    return [1, 2].map((t) => taxOf(retiredAt(sink, t)))
  }

  it('each tail year’s tax is the loop’s own year’s, bit for bit, with no stress, at 1.5 × the rates and at 3 points more inflation', () => {
    const plain = tailTax({})
    expectSameBits(plain, loopOwnTax({}), 'no stress')
    const higherTaxes = tailTax({ taxRateFactor: 1.5 })
    expectSameBits(higherTaxes, loopOwnTax({ taxRateFactor: 1.5 }), 'higher taxes')
    const higherInflation = tailTax({ inflationShift: 0.03 })
    expectSameBits(higherInflation, loopOwnTax({ inflationShift: 0.03 }), 'higher inflation')
    // Each stress moves the tail year (the moved witness): every rate × 1.5 multiplies the year's federal and state tax by
    // 1.5; faster inflation shrinks the frozen §86 lines, the bonus and NC's deduction faster, so more is taxed.
    for (let i = 0; i < 2; i++) {
      expect(plain[i]).toBeGreaterThan(0)
      expect(higherTaxes[i]).toBeCloseTo(1.5 * plain[i]!, 6)
      expect(higherInflation[i]).toBeGreaterThan(plain[i]!)
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Scenarios 6 to 9: the helper (KTD3), both branches, from the run-out year's figures (KTD4) and a later year's
// ---------------------------------------------------------------------------------------------------------------------

const terms = (netUnclamped: number, living: number, cuttable = 0): SpendingRuleYearTerms => ({ netUnclamped, living, cuttable })
const retiredEntry = (t: number, federal: number, state: number, medicare: number): RunOutRetiredEntry => ({
  t,
  kind: 'retired',
  tax: { federal, state },
  premiums: { acaNet: 0, medicare, irmaaSurcharge: 0, medicareExtras: 0 },
})

describe('the run-out year’s living paid comes from the depletion test’s own figures (KTD3 branch 1, KTD4, R2)', () => {
  it('the branch where the whole total runs out: the couple’s year 1 pays its ask less the uncovered shortfall', () => {
    const { result, sink } = coupleRun()
    expect(result.depletionYear).toBe(1)
    // The shortfall by hand: the year's gross less the total at its top (the fixture's comment), ≈$40,269.20.
    expect(COUPLE_GROSS_Y1 - COUPLE_TOTAL_Y1).toBeCloseTo(40_269.2, 6)
    const entry = runOutEntry(sink)
    expect(entry.t).toBe(1)
    expect(entry.shortfall).toBeCloseTo(COUPLE_GROSS_Y1 - COUPLE_TOTAL_Y1, 6)
    // The year's rule terms at the plan: $80,000 of income against $250,000 of living spending (no medical, no loan), so
    // a need of $170,000; recorded at the plan (delta 0, ratio 1). Paid: $250,000 − $40,269.20 = $209,730.80.
    const paid = runOutYearPaid({ entry, terms: terms(170_000, 250_000, 50_000), last: 1, runOutDelta: 0 })
    expect(paid.living).toBeCloseTo(250_000 - (COUPLE_GROSS_Y1 - COUPLE_TOTAL_Y1), 6)
    expect(paid.ratio).toBeCloseTo(paid.living / 250_000, 12)
    expect(paid.living).toBeLessThanOrEqual(250_000)
  })

  it('the HSA branch: the general accounts cannot pay the gross; the HSA’s qualified spend counts as paid', () => {
    // A couple born 1956 in 2026, healthcare off: $40,000 of Social Security, a $60,000 pension, $10,000 of Roth and a
    // $50,000 HSA owned by the first, $5,000 of out-of-pocket medical, a $30,000 net.
    // D BY HAND: the HSA pays min($50,000, $5,000 medical, the $30,000 need) = $5,000, so the gross-up funds $25,000.
    // Tax on the pension and the benefit (2026, price level 1): Worksheet 1 line 7 $80,000, line 16 $36,600 over line
    // 17's $34,000: $34,000; AGI $94,000; deduction $35,500 + 2 × $6,000 = $47,500; taxable $46,500: $2,480 + 12% of
    // $21,700 = $5,084. Gross $30,084 over the general accounts' $10,000: the HSA branch, D = 0 (the whole $60,000 total
    // would have covered $30,084 + $5,000, so only the general test can end the year). Shortfall $30,084 − $10,000 = $20,084.
    const household: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1956 }, spouse: { birthYear: 1956 } }
    const sink: RunOutTailEntry[] = []
    const result = runTaxAwareDecumulation(
      { taxable: 0, pretax: 0, roth: 10_000, hsa: 50_000 }, zeros(3), zeros(3), flat(3, 30_000), STOCK_W, 'proportional', TAX_ON(household),
      { ssBenefits: flat(3, 40_000), ongoingTaxableGrossUp: flat(3, 60_000), oopMedical: flat(3, 5_000), hsaOwnerIndex: 0, runOutTailOut: sink },
    )
    const taxY0 = federalByHand(60_000 + worksheet1(40_000, 60_000, 'mfj', 1), 'mfj', 2, 2026, 1)
    expect(taxY0).toBeCloseTo(5_084, 9)
    expect(result.depletionYear).toBe(0)
    expect(runOutEntry(sink).shortfall).toBeCloseTo(25_000 + taxY0 - 10_000, 9)
    // The year's terms: $100,000 of income, $130,000 of spending of which $5,000 is the held medical, so living $125,000
    // and a need of $30,000. Paid at the plan: $125,000 − $20,084 = $104,916 (the HSA's $5,000 was the medical, paid).
    const paid = runOutYearPaid({ entry: runOutEntry(sink), terms: terms(30_000, 125_000), last: 1, runOutDelta: 0 })
    expect(paid.living).toBeCloseTo(104_916, 6)
    // After it, the HSA's $45,000 is forfeited (as today): a later year pays the held medical from income. Year 1 (2027,
    // price level ≈1.0241): Worksheet 1 on the deflated lines leaves 85% of the benefit taxable, $34,000; AGI $94,000;
    // the bonus 2 × $6,000 and 2027's deduction, $33,200 + 2 × $1,700 = $36,600, both ÷ ≈1.0241: $47,456.30; taxable
    // ≈$46,543.70; 10% to $25,600 ÷ ≈1.0241 ≈ $24,997.56, then 12%: tax ≈$5,085.29. Living paid = $100,000 − $5,000 − the tax, never the HSA's money.
    const lvl = priceLevel(2027)
    const taxY1 = federalByHand(60_000 + worksheet1(40_000, 60_000, 'mfj', lvl), 'mfj', 2, 2027, lvl)
    expect(taxY1).toBeCloseTo(5_085.29, 2)
    const e1 = retiredAt(sink, 1)
    expect(taxOf(e1)).toBeCloseTo(taxY1, 6)
    const later = runOutYearPaid({ entry: e1, terms: terms(30_000, 125_000), last: 1, runOutDelta: 0 })
    expect(later.living).toBeCloseTo(100_000 - 5_000 - taxY1, 6)
  })

  /** An IRA inherited from an owner who died in 2021, the first person its heir, nothing owed yet in 2022. */
  const inherited = (balance: number, leftTo: InheritedLedgerParams['leftTo']): InheritedLedgerParams => ({
    ownerBirthYear: 1945,
    ownerDeathYear: 2021,
    heirIndex: 0,
    balance,
    openYear: 2022,
    openYearFigure: 0,
    takenInOpenYear: 0,
    earlierWithdrawals: [],
    pace: { kind: 'law-minimum' },
    leftTo,
  })

  it('an inherited balance that leaves the run in the run-out year is no money of that year’s: it stays in the shortfall', () => {
    // $60,000 of Roth and an inherited $100,000 left to someone else, whose heir, the first person, is gone from year 1.
    // Year 0 nets nothing. Year 1 nets $200,000: the inherited $100,000 leaves the run that year, so the Roth's $60,000 is
    // all there is, and Roth draws carry no tax. D = 1, $200,000 − $60,000 = $140,000 unpaid ($40,000 if the $100,000 counted).
    const sink: RunOutTailEntry[] = []
    const both = { living: [OWNER_55, SPOUSE_55] }
    const one = { living: [SPOUSE_55] }
    const result = runTaxAwareDecumulation(
      { taxable: 0, pretax: 0, roth: 60_000 }, zeros(3), zeros(3), [0, 200_000, 200_000], STOCK_W, 'proportional', TAX_ON(COUPLE_2022),
      { householdYears: [both, one, one], inheritedLedgers: [inherited(100_000, 'someone-else')], runOutTailOut: sink },
    )
    expect(result.depletionYear).toBe(1)
    expect(runOutEntry(sink).shortfall).toBeCloseTo(140_000, 9)
  })

  it('the HSA branch counts an inherited balance among the money the year had', () => {
    // A $50,000 HSA, an inherited $30,000 and $10,000 of Roth, $5,000 of out-of-pocket medical, a $50,000 net, no other
    // income. The HSA pays the $5,000 of medical, so $45,000 is left to find, and the general money is $30,000 + $10,000 =
    // $40,000: D = 0 on the HSA branch (the whole $90,000 would have covered it). The $30,000 is income under the
    // deduction, no tax: $45,000 − $40,000 = $5,000 unpaid ($35,000 if the inherited money were left out).
    const sink: RunOutTailEntry[] = []
    const result = runTaxAwareDecumulation(
      { taxable: 0, pretax: 0, roth: 10_000, hsa: 50_000 }, zeros(3), zeros(3), flat(3, 50_000), STOCK_W, 'proportional', TAX_ON(COUPLE_2022),
      { oopMedical: flat(3, 5_000), hsaOwnerIndex: 0, inheritedLedgers: [inherited(30_000, 'other-member')], runOutTailOut: sink },
    )
    expect(result.depletionYear).toBe(0)
    expect(runOutEntry(sink).shortfall).toBeCloseTo(5_000, 9)
  })

  it('income above the year’s spending pays the premiums first, so the shortfall already counts it and no reader takes it off again', () => {
    // A 2022 couple on $40,000 of Social Security alone, a $1,000 Roth. Medicare on the seed: 2 × 12 × the premium
    // ≈$4,869.60. No tax (Worksheet 1 line 7 $20,000 under line 8). Spending $38,000 leaves $2,000 of income: it pays
    // that much of the premium, the Roth's $1,000 pays the next part, and ≈$1,869.60 goes unpaid.
    const income = { ssBenefits: flat(3, 40_000), healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000] }
    const { result, sink } = tinyPoolRun(COUPLE_2022, 3, { ...income, incomeAboveSpending: flat(3, 2_000) }, 0)
    expect(result.depletionYear).toBe(0)
    const shortfall = COUPLE_MEDICARE_SEED - 2_000 - 1_000
    expect(runOutEntry(sink)).toEqual({ t: 0, kind: 'run-out', shortfall: expect.closeTo(shortfall, 9) as number })
    const part = runOutYearPaid({ entry: runOutEntry(sink), terms: terms(-2_000, 38_000), last: 1, runOutDelta: 0 })
    expect(part.living).toBeCloseTo(38_000 - shortfall, 6)
    // Spending $35,000 leaves $5,000, more than the premium: nothing is drawn, and the money lasts.
    expect(tinyPoolRun(COUPLE_2022, 3, { ...income, incomeAboveSpending: flat(3, 5_000) }, 0).result.depletionYear).toBe(NEVER_DEPLETED)
  })

  it('a household with no savings runs out in year 0 with income left, and the entry carries it', () => {
    // The same couple with nothing saved: $5,000 above spending less the premium leaves ≈$130.40, and nothing goes unpaid.
    const sink: RunOutTailEntry[] = []
    runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 0 }, zeros(2), zeros(2), flat(2, 0), STOCK_W, 'proportional', TAX_ON(COUPLE_2022), {
      ssBenefits: flat(2, 40_000), healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000], incomeAboveSpending: flat(2, 5_000), runOutTailOut: sink,
    })
    const entry = runOutEntry(sink)
    expect(entry.shortfall).toBe(0)
    expect(entry.incomeLeft).toBeCloseTo(5_000 - COUPLE_MEDICARE_SEED, 9)
    expect(runOutYearPaid({ entry, terms: terms(-5_000, 35_000), last: 1, runOutDelta: 0 }).living).toBe(35_000)
  })

  it('never above the ask: a raise’s ask is the cap, and a cut’s recorded living is what the shortfall comes off', () => {
    const entry: RunOutYearEntry = { t: 4, kind: 'run-out', shortfall: 1_000 }
    // A raise of $5,000 on $50,000 of living (need $20,000): ask $55,000, ratio 1.1. Paid $55,000 − $1,000 = $54,000.
    const raise = runOutYearPaid({ entry, terms: terms(20_000, 50_000, 10_000), last: 1.1, runOutDelta: 5_000 })
    expect(raise.living).toBe(54_000)
    expect(raise.ratio).toBeCloseTo(1.08, 12)
    // The same with $8,000 of income left once the bills are paid: nothing goes unpaid, the ask exactly.
    const flush = runOutYearPaid({ entry: { ...entry, incomeLeft: 8_000 }, terms: terms(-13_000, 50_000, 10_000), last: 1.1, runOutDelta: 5_000 })
    expect(flush.living).toBe(55_000)
    expect(flush.ratio).toBe(1.1)
    // A cut recorded at −$5,000 (ratio 0.9, need $20,000): paid $45,000 − $1,000 = $44,000.
    const cut = runOutYearPaid({ entry, terms: terms(20_000, 50_000, 10_000), last: 0.9, runOutDelta: -5_000 })
    expect(cut.living).toBe(44_000)
    // A shortfall larger than the ask: nothing paid, never below 0.
    const none = runOutYearPaid({ entry: { ...entry, shortfall: 80_000 }, terms: terms(20_000, 50_000), last: 1, runOutDelta: 0 })
    expect(none.living).toBe(0)
    expect(none.ratio).toBe(0)
  })
})

describe('a year after the run-out pays its income less tax, premiums, the held medical and the loans, capped at the last ask (KTD3 branch 2, A1, A2)', () => {
  it('a year whose tax, premiums, medical and loans exceed its income pays 0 for living', () => {
    // The surplus couple's year 1: no tax, Medicare on the second seed ≈$4,869.60.
    const { result, sink } = tinyPoolRun(COUPLE_2022, 3, { ssBenefits: flat(3, 40_000), healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000] }, 0)
    expect(result.depletionYear).toBe(0)
    const e1 = retiredAt(sink, 1)
    expect(taxOf(e1)).toBe(0)
    expect(e1.premiums.medicare).toBeCloseTo(COUPLE_MEDICARE_SEED, 9)
    // $40,000 of income, $50,000 of spending of which $10,000 is held medical, a $28,000 loan: living $40,000, need
    // $50,000 + $28,000 − $40,000 = $38,000; left $40,000 − $10,000 − $28,000 − ≈$4,869.60 < 0: living 0.
    const paid = runOutYearPaid({ entry: e1, terms: terms(38_000, 40_000), last: 1, runOutDelta: 0 })
    expect(paid.living).toBe(0)
    expect(paid.ratio).toBe(0)
  })

  it('income well above the last ask pays the cap, last × the year’s living as entered', () => {
    const { result, sink } = coupleRun()
    expect(result.depletionYear).toBe(1)
    // Year 2's entry ($2,410 of tax, Medicare at tier 2) against $300,000 of income and $100,000 of living spending: left
    // ≈$286,950.80, far over the cap 0.8 × $100,000 = $80,000.
    const paid = runOutYearPaid({ entry: retiredAt(sink, 2), terms: terms(-200_000, 100_000, 20_000), last: 0.8, runOutDelta: -20_000 })
    expect(paid.living).toBe(0.8 * 100_000)
    expect(paid.ratio).toBe(0.8)
    // Income $10,000 over the plan's $50,000 of living (need −$10,000) under a raised last ask of 1.2 (cap $60,000): the
    // year keeps what income leaves above the plan, $60,000 − $1,000 − $200 − $3,000 = $55,800, ratio 1.116.
    const above = runOutYearPaid({ entry: retiredEntry(5, 1_000, 200, 3_000), terms: terms(-10_000, 50_000), last: 1.2, runOutDelta: 10_000 })
    expect(above.living).toBeCloseTo(55_800, 9)
    expect(above.ratio).toBeCloseTo(1.116, 12)
  })

  it('the couple’s years after its run-out pay their income less the tax and the Medicare bill, its surcharge inside it, never beside it', () => {
    const { result, sink } = coupleRun()
    expect(result.depletionYear).toBe(1)
    // Each later year: $80,000 of income against $250,000 of living as entered (need $170,000), at the plan's ask (1).
    // Left = $80,000 − the year's tax − its Medicare bill: year 2 $80,000 − $2,410 − ≈$10,639.20; year 3 $80,000 − $1,210 −
    // ≈$7,166.40; year 4 $80,000 − $1,210 − ≈$4,869.60. Each under the cap ($250,000).
    const handBills = COUPLE_HISTORY.map((m) => medicareByHand(m, 'mfj', 2).cost)
    const handTaxes = [2, 3, 4].map((t) => federalByHand(40_000 + worksheet1(40_000, 40_000, 'mfj', 1), 'mfj', 2, 2022 + t, 1))
    for (let i = 0; i < 3; i++) {
      const paid = runOutYearPaid({ entry: retiredAt(sink, 2 + i), terms: terms(170_000, 250_000), last: 1, runOutDelta: 0 })
      expect(paid.living, `year ${2 + i}`).toBeCloseTo(80_000 - handTaxes[i]! - handBills[i]!, 6)
      expect(paid.ratio).toBeCloseTo(paid.living / 250_000, 12)
    }
  })

  it('the marketplace premium and the extra coverage come off what a year spends, beside the Medicare bill', () => {
    // $50,000 of living against a need of $10,000: $40,000 of income. Tax $1,200; premiums $6,000 for the marketplace after
    // its credit, $5,400 for Medicare ($1,200 of it the surcharge, already inside) and $1,200 for extra coverage, $12,600
    // in all. Left for living: $40,000 − $1,200 − $12,600 = $26,200, under the cap.
    const entry: RunOutRetiredEntry = { t: 5, kind: 'retired', tax: { federal: 1_000, state: 200 }, premiums: { acaNet: 6_000, medicare: 5_400, irmaaSurcharge: 1_200, medicareExtras: 1_200 } }
    const paid = runOutYearPaid({ entry, terms: terms(10_000, 50_000), last: 1, runOutDelta: 0 })
    expect(paid.living).toBe(26_200)
    expect(paid.ratio).toBeCloseTo(0.524, 12)
  })

  it('a premium, a shortfall or a need that is not a number is refused, never read as a figure', () => {
    const entry: RunOutRetiredEntry = { ...retiredEntry(5, 1_000, 200, 3_000), premiums: { acaNet: 0, medicare: Number.NaN, irmaaSurcharge: 0, medicareExtras: 0 } }
    expect(() => runOutYearPaid({ entry, terms: terms(10_000, 50_000), last: 1, runOutDelta: 0 })).toThrow(/tax or premiums/)
    expect(() => runOutYearPaid({ entry: { t: 4, kind: 'run-out', shortfall: Number.NaN }, terms: terms(10_000, 50_000), last: 1, runOutDelta: 0 })).toThrow(/shortfall/)
    expect(() => runOutYearPaid({ entry: retiredEntry(5, 1_000, 200, 3_000), terms: terms(Number.NaN, 50_000), last: 1, runOutDelta: 0 })).toThrow(/terms/)
  })

  it('a year with no living spending as entered reads the last ratio, never 0 ÷ 0 and never 1', () => {
    // Something left (capped at 0.7 × $0) and nothing left (a $10,000 need, so −$14,200 left): both $0 at ratio 0.7.
    const capped = runOutYearPaid({ entry: retiredEntry(5, 1_000, 200, 3_000), terms: terms(-10_000, 0), last: 0.7, runOutDelta: -3_000 })
    expect(capped.living).toBe(0)
    expect(capped.ratio).toBe(0.7)
    const short = runOutYearPaid({ entry: retiredEntry(5, 1_000, 200, 3_000), terms: terms(10_000, 0), last: 0.7, runOutDelta: -3_000 })
    expect(short.living).toBe(0)
    expect(short.ratio).toBe(0.7)
    const runOutYear = runOutYearPaid({ entry: { t: 4, kind: 'run-out', shortfall: 2_000 }, terms: terms(5_000, 0), last: 0.7, runOutDelta: 0 })
    expect(runOutYear.living).toBe(0)
    expect(runOutYear.ratio).toBe(0.7)
  })

  it('living − need is the year’s income less its held medical and loans, by cashTermsForYear’s own fields (no new terms field)', () => {
    const retiree = (over: Partial<PersonInputs> = {}): PersonInputs => ({
      sex: 'male', currentAge: 70, birthYear: 1956, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65, ...over,
    })
    const market: MarketAssumptions = {
      stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 },
      stockBondCorrelation: 0, space: 'simple', returnsAreReal: true,
    }
    const H = 30
    const base = (over: Partial<SimulationParams>): SimulationParams => ({
      initialPortfolio: 2_000_000, annualSpendingReal: 100_000, stockWeight: 0.5,
      people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
      survivorSpendingRatio: 0.6, drawdownPolicy: 'proportional', market, paths: 10, maxHorizonYears: H, longevityMode: 'fixed-horizon',
      ...over,
    })
    const offsets = (params: SimulationParams): PersonOffsets[] =>
      params.people.map((p) => ({ retire: p.retirementAge - p.currentAge, claim: p.socialSecurityClaimAge - p.currentAge, earnedIncomeReal: 0, socialSecurityReal: 20_000, spousalExcessAnnual: 0 }))
    const budget: CompiledBudget = { sticky: flat(H, 40_000), scalableEssentials: flat(H, 30_000), discretionary: flat(H, 14_000) }
    const cells: readonly { params: SimulationParams; medical: number; hand: number }[] = [
      // No budget: $100,000 of spending, $10,000 of it the entered medical, a $12,000 loan, $40,000 of Social Security:
      // living $90,000, need $100,000 + $12,000 − $40,000 = $72,000; living − need = $40,000 − $10,000 − $12,000 = $18,000.
      {
        params: base({ survivorOopMedicalReal: 10_000, loanPaymentsReal: flat(H, 12_000), spendingRule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 80_000 } }),
        medical: 10_000,
        hand: 18_000,
      },
      // A budget of $84,000 holding $4,000 of medical, the same loan and income: living $80,000, need $56,000; $24,000.
      {
        params: base({ annualSpendingReal: 84_000, budget, loanPaymentsReal: flat(H, 12_000), spendingRule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, heldMedicalReal: 4_000 } }),
        medical: 4_000,
        hand: 24_000,
      },
    ]
    for (const { params, medical, hand } of cells) {
      const cash = cashTermsForYear(4, params, offsets(params), [50, 50], 0)
      const t = cash.spendingRuleTerms!
      expect(t.living - t.netUnclamped).toBeCloseTo(cash.nonPortfolioIncomeReal - Math.min(medical, cash.spendingReal - cash.loanReal) - cash.loanReal, 9)
      expect(t.living - t.netUnclamped).toBeCloseTo(hand, 9)
      // So the helper's later year pays exactly that, less the year's tax and premiums: $1,000 + $200 + $3,000.
      const paid = runOutYearPaid({ entry: retiredEntry(5, 1_000, 200, 3_000), terms: t, last: 1, runOutDelta: 0 })
      expect(paid.living).toBeCloseTo(hand - 4_200, 9)
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Scenario 11: what a year after the run-out never counts, and a claim after it
// ---------------------------------------------------------------------------------------------------------------------

describe('what the tail leaves out, and a claim after the run-out (KTD2 step 1)', () => {
  it('one-time money dated after the run-out, a gift and a home sale, adds nothing to a tail year', () => {
    const plain = coupleRun()
    const withMoney = coupleRun({
      oneTimeInflows: [
        { year: 2024, cashReal: 100_000 },
        { year: 2025, cashReal: 600_000, homeSale: { soldForReal: 900_000, paidDollars: 100_000, excludable: false, deflator: 1 } },
      ],
    })
    expect(plain.result.depletionYear).toBe(1)
    expect(withMoney.result.depletionYear).toBe(1)
    expectSameBits(withMoney.sink, plain.sink, 'sink')
  })

  it('a claim set after the run-out pays no Social Security until its year', () => {
    // A 2022 couple with a $40,000 pension, claiming $40,000 of Social Security from year 3 (2025); D = 0 on a $1,000 Roth.
    //   1, 2 (2023, 2024): AGI $40,000 (no benefit), taxable $4,500: $450.
    //   3, 4 (2025, 2026): the benefit adds $19,600 taxable (scenario 1's worksheet), AGI $59,600, the bonus 2 × $6,000,
    //   taxable $12,100: $1,210.
    const { result, sink } = tinyPoolRun(COUPLE_2022, 5, { ssBenefits: [0, 0, 0, 40_000, 40_000], ongoingTaxableGrossUp: flat(5, 40_000) })
    expect(result.depletionYear).toBe(0)
    const hand = [
      federalByHand(40_000 + worksheet1(0, 40_000, 'mfj', 1), 'mfj', 2, 2023, 1),
      federalByHand(40_000 + worksheet1(0, 40_000, 'mfj', 1), 'mfj', 2, 2024, 1),
      federalByHand(40_000 + worksheet1(40_000, 40_000, 'mfj', 1), 'mfj', 2, 2025, 1),
      federalByHand(40_000 + worksheet1(40_000, 40_000, 'mfj', 1), 'mfj', 2, 2026, 1),
    ]
    expect(hand.map((x) => Math.round(x * 100) / 100)).toEqual([450, 450, 1_210, 1_210])
    for (let i = 0; i < 4; i++) expect(retiredAt(sink, 1 + i).tax.federal, `year ${1 + i}`).toBeCloseTo(hand[i]!, 6)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Until U10, and the sink's own rules
// ---------------------------------------------------------------------------------------------------------------------

describe('the sink’s own rules and its presence (KTD1, R4)', () => {
  it('the sink needs tax on', () => {
    expect(() =>
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 1_000 }, zeros(2), zeros(2), flat(2, 50_000), STOCK_W, 'proportional', { taxEnabled: false, rmdEnabled: false }, { runOutTailOut: [] }),
    ).toThrow(/runOutTailOut.*taxEnabled/)
  })

  it('a run with the sink is the run without it on every recorded figure: the result, the ledger, the health and balance sinks, the lifetime totals', () => {
    // A richer run that runs out partway with a survivor in its tail: NC, Medicare with extras, a conversion each year, a
    // taxable account at a gain, the bracket-fill order, a death in year 4.
    const owner = { birthYear: 1956 }
    const spouse = { birthYear: 1957 }
    const household: Household = { startCalendarYear: 2026, filing: 'mfj', owner, spouse, retirementState: 'NC' }
    const both: HouseholdYear = { living: [owner, spouse] }
    const one: HouseholdYear = { living: [spouse] }
    const freshHealth = (): HealthYearSink => ({
      acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [],
      investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
    })
    const run = (withSink: boolean) => {
      const ledgerOut: LedgerLoopRow[] = []
      const healthOut = freshHealth()
      const balancesOut: number[] = []
      const sink: RunOutTailEntry[] = []
      const result = runTaxAwareDecumulation(
        { taxable: 100_000, pretax: 300_000, roth: 50_000 },
        [0.05, -0.1, 0.02, 0.03, 0.04, 0.01],
        [0.01, 0.02, 0.01, 0.0, 0.01, 0.02],
        flat(6, 150_000),
        STOCK_W,
        'bracket-fill',
        TAX_ON(household),
        {
          initialTaxableBasis: 90_000,
          ssBenefits: [50_000, 50_000, 50_000, 50_000, 30_000, 30_000],
          ongoingTaxableGrossUp: flat(6, 30_000),
          conversions: [20_000, 20_000],
          householdYears: [both, both, both, both, one, one],
          healthcareEnabled: true,
          irmaaMagiSeed: [150_000, 150_000],
          medicareExtrasMonthly: [30, 40],
          ledgerOut,
          healthOut,
          balancesOut,
          ...(withSink ? { runOutTailOut: sink } : {}),
        },
      )
      return { result, ledgerOut, healthOut, balancesOut, sink }
    }
    const without = run(false)
    const withSink = run(true)
    // The run runs out partway (the tail runs: the presence witness), the same year with the sink or without it.
    expect(without.result.depletionYear).not.toBe(NEVER_DEPLETED)
    expect(without.result.depletionYear).toBeLessThan(4)
    expect(withSink.result.depletionYear).toBe(without.result.depletionYear)
    expect(withSink.sink.length).toBe(6 - without.result.depletionYear)
    expect(without.sink).toEqual([])
    expectSameBits(withSink.result, without.result, 'result')
    expectSameBits(withSink.ledgerOut, without.ledgerOut, 'ledgerOut')
    expectSameBits(withSink.healthOut, without.healthOut, 'healthOut')
    expectSameBits(withSink.balancesOut, without.balancesOut, 'balancesOut')
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// U10, scenarios 1 and 2: a year under 65 on the marketplace after the run-out (KTD2 step 2)
// ---------------------------------------------------------------------------------------------------------------------

/** The applicable percentage (IRC §36B(b)(3)(A), the coverage year's Rev. Proc. table): the band the fraction of the
 *  poverty line sits in, linear between its two ends; the open top band (the enhanced rules') is flat. */
const applicableByHand = (fraction: number, table: AcaApplicablePercentageTable): number => {
  for (const b of table.bands) {
    if (b.fplFractionHigh === null) {
      if (fraction >= b.fplFractionLow) return b.applicablePctLow / 100
    } else if (fraction >= b.fplFractionLow && fraction < b.fplFractionHigh) {
      const w = (fraction - b.fplFractionLow) / (b.fplFractionHigh - b.fplFractionLow)
      return (b.applicablePctLow + w * (b.applicablePctHigh - b.applicablePctLow)) / 100
    }
  }
  throw new Error('applicableByHand: above every band (the cliff decides before the table is read)')
}

/** The premium after its credit, §36B by hand (Form 8962's order): the income for the marketplace over the coverage year's
 *  poverty line for the people living; under 100% of the line no credit (§36B(c)(1)(A)), over the 400% line none in the
 *  cliff regime; otherwise the credit is the benchmark premium less the applicable percentage of the income, never below
 *  $0, and the premium paid is the enrolled premium less the credit, never below $0. */
const netPremiumByHand = (income: number, benchmark: number, enrolled: number, line: number, table: AcaApplicablePercentageTable): number => {
  const fraction = income / line
  if (fraction < table.eligibilityFloorFplFraction) return enrolled
  if (table.cliffFplFraction !== null && fraction > table.cliffFplFraction) return enrolled
  const credit = Math.max(0, benchmark - applicableByHand(fraction, table) * income)
  return Math.max(0, enrolled - Math.min(credit, enrolled))
}

describe('a year under 65 on the marketplace after the run-out pays the premium after its credit (KTD2 step 2, U10, R1, R5)', () => {
  // The coverage years 2023 to 2026 read the 2026 table (Rev. Proc. 2025-25, the oldest row) and the 2025 guidelines
  // (the oldest row), at the price level 1 of a year at or before the anchor.
  const TABLE = acaApplicablePercentage.value
  const G = federalPovertyGuidelines.value
  const owner = { birthYear: 1962 }
  const spouse = { birthYear: 1962 }
  const household: Household = { startCalendarYear: 2022, filing: 'mfj', owner, spouse }
  const both: HouseholdYear = { living: [owner, spouse] }
  const one: HouseholdYear = { living: [spouse] }
  /** A $15,000 enrolled premium against a $12,000 benchmark every year. */
  const onMarketplace = (inputs: TaxYearInputs): TaxYearInputs => ({ healthcareEnabled: true, enrolledPremium: flat(5, 15_000), slcsp: flat(5, 12_000), ...inputs })
  /** The loop's own years on the same income: a $10,000,000 Roth and nothing to fund, so each year pays its premium and
   *  tax from the Roth (which adds no income), recorded on the ledger row. */
  const loopOwnRows = (h: Household, inputs: TaxYearInputs): LedgerLoopRow[] => {
    const rows: LedgerLoopRow[] = []
    const r = runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 10_000_000 }, zeros(5), zeros(5), zeros(5), STOCK_W, 'proportional', TAX_ON(h), { ...inputs, ledgerOut: rows })
    expect(r.depletionYear).toBe(NEVER_DEPLETED)
    return rows
  }
  const rowAt = (rows: readonly LedgerLoopRow[], t: number): LedgerLoopRow => {
    const r = rows.find((x) => x.t === t)
    if (r === undefined) throw new Error(`no ledger row for year ${t}`)
    return r
  }

  it('a couple of 60 pays §36B’s premium after its credit, and a first death moves both the poverty line and the filing', () => {
    // Both born 1962 (61 to 64 in the tail: nobody is 65), a $50,000 taxable pension, no Social Security. The owner is not
    // living from year 3 (d = 3). D = 0: the year needs $50,000 and its premium against a $1,000 Roth.
    const inputs = onMarketplace({ householdYears: [both, both, both, one, one], ongoingTaxableGrossUp: flat(5, 50_000) })
    const { result, sink } = tinyPoolRun(household, 5, inputs)
    expect(result.depletionYear).toBe(0)
    expect(sink.map((e) => [e.t, e.kind])).toEqual([
      [0, 'run-out'],
      [1, 'retired'],
      [2, 'retired'],
      [3, 'retired'],
      [4, 'retired'],
    ])
    // The poverty lines: two people, the base plus one increment, $21,150; one person, the base.
    const line2 = G.base + G.perAdditionalPerson
    const line1 = G.base
    expect(line2).toBe(21_150)
    for (const y of [2023, 2024]) expect(fplForHousehold(2, y, 0)).toBe(line2)
    for (const y of [2025, 2026]) expect(fplForHousehold(1, y, 0)).toBe(line1)
    // THE COUPLE'S YEARS (1, 2; 2023, 2024). The income for the marketplace is the pension, $50,000 (no benefit, no gain,
    // no tax-exempt interest): 50,000 ÷ 21,150 ≈ 2.364 of the line, in the 200%-to-250% band and ≈0.728 of the way up it,
    // so the applicable percentage is ≈0.066 + ≈0.728 × (≈0.0844 − ≈0.066) ≈ 7.94%; the household's share ≈$3,969.88;
    // the credit $12,000 − that ≈ $8,030.12; the premium after it $15,000 − $8,030.12 ≈ $6,969.88.
    //   Tax: joint, nobody 65: $50,000 − $32,200 = $17,800, all at 10%: $1,780. The gross-up at net 0, never the
    //   marketplace solve's gross (which holds the premium).
    // THE SURVIVOR'S YEARS (3, 4; 2025, 2026). One person living, filing single: 50,000 over the one-person line ≈ 3.19 of
    // it, the flat 300%-to-400% band (≈0.0996): the share $4,980, the credit $7,020, the premium after it $7,980. Under
    // the 400% line (4 × the one-person line), so the credit holds.
    //   Tax: single, nobody 65: $50,000 − $16,100 = $33,900: 10% of $12,400 + 12% of $21,500 = $1,240 + $2,580 = $3,820.
    const coupleNet = netPremiumByHand(50_000, 12_000, 15_000, line2, TABLE)
    const survivorNet = netPremiumByHand(50_000, 12_000, 15_000, line1, TABLE)
    expect(coupleNet).toBeCloseTo(6_969.88, 2)
    expect(survivorNet).toBeCloseTo(7_980, 9)
    expect(50_000).toBeLessThan(TABLE.cliffFplFraction! * line1)
    const handTax = [
      federalByHand(50_000, 'mfj', 0, 2023, 1),
      federalByHand(50_000, 'mfj', 0, 2024, 1),
      federalByHand(50_000, 'single', 0, 2025, 1),
      federalByHand(50_000, 'single', 0, 2026, 1),
    ]
    expect(handTax.map((x) => Math.round(x * 100) / 100)).toEqual([1_780, 1_780, 3_820, 3_820])
    const handNet = [coupleNet, coupleNet, survivorNet, survivorNet]
    const rows = loopOwnRows(household, inputs)
    for (let i = 0; i < 4; i++) {
      const t = 1 + i
      const e = retiredAt(sink, t)
      expect(e.premiums.acaNet, `year ${t}`).toBeCloseTo(handNet[i]!, 6)
      expect(e.tax.federal, `year ${t}`).toBeCloseTo(handTax[i]!, 6)
      expect(e.tax.state).toBe(0)
      expect(e.premiums.medicare).toBe(0)
      expect(e.premiums.irmaaSurcharge).toBe(0)
      expect(e.premiums.medicareExtras).toBe(0)
      // The loop's own year at net 0 prices the same premium, bit for bit (the tail prices it exactly as the loop does).
      expect(Object.is(e.premiums.acaNet, rowAt(rows, t).premiums.acaNet), `year ${t}: the loop's ${rowAt(rows, t).premiums.acaNet}`).toBe(true)
    }
  })

  it('a named coverage year: 2027 reads its own Rev. Proc. table and the 2026 guidelines over its price level; 2028 holds the guidelines and grows the table', () => {
    // A 2026 couple both born 1966 (61 and 62 in the tail), a $60,000 pension, the same premium and benchmark. D = 0.
    // THE POVERTY LINE: coverage year 2027 reads the guidelines HHS published in January 2026 (26 CFR 1.36B-1(h)), two
    // people $15,960 + $5,680 = $21,640 nominal, over 2027's price level (≈1.0241): ≈$21,130.75. Coverage year 2028, past
    // the newest row, holds that real figure.
    // THE TABLE: Rev. Proc. 2026-26 §3.01 for 2027; for 2028, past the newest row, every percentage 0.94% higher (premiums
    // over income per person), so the share is ≈$5,886.30 and the premium after the credit ≈$8,886.30.
    //   60,000 ÷ ≈21,130.75 ≈ 2.839 of the line, in the 250%-to-300% band, ≈0.679 of the way up it: the applicable
    //   percentage ≈0.0866 + ≈0.679 × (≈0.1022 − ≈0.0866) ≈ 9.72%; the share ≈$5,831.48; the credit $12,000 − that ≈
    //   $6,168.52; the premium after it ≈$8,831.48. (On 2026's table and guidelines the same income would read ≈2.837 of
    //   the line and ≈9.46%, a different premium: the coverage year decides.)
    //   Tax: joint, nobody 65, on 2027's printed figures, k = 1 ÷ 1.0241 in 2027: 10% of $25,600k + 12% of ($60,000 −
    //   $33,200k − $25,600k) = $7,200 − $4,496k ≈ $2,809.80; in 2028, k = 0.9972 ÷ 1.0241: ≈$2,822.10.
    const h66: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } }
    const inputs: TaxYearInputs = { healthcareEnabled: true, enrolledPremium: flat(3, 15_000), slcsp: flat(3, 12_000), ongoingTaxableGrossUp: flat(3, 60_000) }
    const { result, sink } = tinyPoolRun(h66, 3, inputs)
    expect(result.depletionYear).toBe(0)
    const G26 = federalPovertyGuidelines2026.value
    const line = (G26.base + G26.perAdditionalPerson) / priceLevel(2027)
    expect(G26.base + G26.perAdditionalPerson).toBe(21_640)
    expect(fplForHousehold(2, 2027, 0)).toBeCloseTo(line, 9)
    expect(fplForHousehold(2, 2028, 0)).toBeCloseTo(line, 9)
    const net = netPremiumByHand(60_000, 12_000, 15_000, line, acaApplicablePercentage2027.value)
    expect(net).toBeCloseTo(8_831.48, 1)
    expect(Math.abs(net - netPremiumByHand(60_000, 12_000, 15_000, G.base + G.perAdditionalPerson, TABLE))).toBeGreaterThan(100)
    for (const t of [1, 2]) {
      const e = retiredAt(sink, t)
      // The premium after the credit is $15,000 − ($12,000 − share): $3,000 more than the share, which alone grows.
      expect(e.premiums.acaNet, `year ${t}`).toBeCloseTo(t === 1 ? net : 3_000 + (net - 3_000) * 1.0094, 6)
      expect(e.tax.federal, `year ${t}`).toBeCloseTo(federalByHand(60_000, 'mfj', 0, 2026 + t, priceLevel(2026 + t)), 6)
    }
    expect(federalByHand(60_000, 'mfj', 0, 2027, priceLevel(2027))).toBeCloseTo(7_200 - 4_496 / 1.0241, 9)
    expect(federalByHand(60_000, 'mfj', 0, 2028, priceLevel(2028))).toBeCloseTo(7_200 - (4_496 * 0.9972) / 1.0241, 9)
  })

  it('the stresses reach a marketplace tail year exactly as they reach the loop’s own: its premium and tax, bit for bit (R5)', () => {
    // The 2026 couple above. Faster inflation lowers the poverty line's real value (a published nominal figure), so the
    // same income reads higher on the scale and pays more; higher taxes leave the premium alone (it reads income, not
    // tax) and raise the tax. Each tail year's premium is the loop's own year's at net 0, bit for bit, and its tax the
    // loop's to the solve's own residual.
    const h66: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } }
    const base: TaxYearInputs = { healthcareEnabled: true, enrolledPremium: flat(3, 15_000), slcsp: flat(3, 12_000), ongoingTaxableGrossUp: flat(3, 60_000) }
    const read = (stress: TaxYearInputs) => {
      const { result, sink } = tinyPoolRun(h66, 3, { ...base, ...stress })
      expect(result.depletionYear).toBe(0)
      const rows: LedgerLoopRow[] = []
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 10_000_000 }, zeros(3), zeros(3), zeros(3), STOCK_W, 'proportional', TAX_ON(h66), { ...base, ...stress, ledgerOut: rows })
      for (const t of [1, 2]) {
        const e = retiredAt(sink, t)
        const row = rowAt(rows, t)
        expect(Object.is(e.premiums.acaNet, row.premiums.acaNet), `year ${t}: ${e.premiums.acaNet} vs the loop's ${row.premiums.acaNet}`).toBe(true)
        // The loop's ledger tax is read off its converged identity (gross less the funded need and the premium), which
        // carries the marketplace solve's sub-cent residual (about 1e-6); the tail's is the gross-up's own.
        expect(taxOf(e)).toBeCloseTo(row.taxPaid, 4)
      }
      return [1, 2].map((t) => retiredAt(sink, t))
    }
    const plain = read({})
    const inflation = read({ inflationShift: 0.03 })
    const taxes = read({ taxRateFactor: 1.5 })
    for (let i = 0; i < 2; i++) {
      expect(inflation[i]!.premiums.acaNet).toBeGreaterThan(plain[i]!.premiums.acaNet)
      expect(taxes[i]!.premiums.acaNet).toBe(plain[i]!.premiums.acaNet)
      expect(taxOf(taxes[i]!)).toBeCloseTo(1.5 * taxOf(plain[i]!), 6)
    }
  })

  it('under 100% of the poverty line the couple pays the full premium, as it does over the 400% line', () => {
    // A $15,000 pension: 15,000 ÷ 21,150 ≈ 0.71 of the line, under 100%: no credit (§36B(c)(1)(A)), the full $15,000.
    //   Tax: $15,000 under the $32,200 deduction: $0 (the zero branch, insight 197).
    // A $90,000 pension: over 4 × $21,150 = $84,600: no credit in the cliff regime, the full $15,000.
    //   Tax: $90,000 − $32,200 = $57,800: $2,480 + 12% of $33,000 = $6,440.
    for (const [pension, tax] of [[15_000, 0], [90_000, 6_440]] as const) {
      const inputs = onMarketplace({ ongoingTaxableGrossUp: flat(5, pension) })
      const { result, sink } = tinyPoolRun(household, 5, inputs)
      expect(result.depletionYear).toBe(0)
      expect(netPremiumByHand(pension, 12_000, 15_000, G.base + G.perAdditionalPerson, TABLE)).toBe(15_000)
      expect(federalByHand(pension, 'mfj', 0, 2023, 1)).toBeCloseTo(tax, 9)
      const rows = loopOwnRows(household, inputs)
      for (let t = 1; t < 5; t++) {
        const e = retiredAt(sink, t)
        expect(e.premiums.acaNet, `pension ${pension}, year ${t}`).toBe(15_000)
        expect(e.tax.federal, `pension ${pension}, year ${t}`).toBeCloseTo(federalByHand(pension, 'mfj', 0, 2022 + t, 1), 6)
        expect(Object.is(e.premiums.acaNet, rowAt(rows, t).premiums.acaNet)).toBe(true)
      }
    }
  })

  it('a member turning 65 inside the tail: Medicare starts on the seed and crosses to the history, and the marketplace stops when the last of them is 65', () => {
    // The owner, born 1958, is 65 in 2023 (year 1: Medicare from then, biological 65); the spouse, born 1960, in 2025
    // (year 3). A $40,000 pension every year, the owner's $30,000 benefit from year 1, the same premium and benchmark, and
    // a pre-sim income of $300,000 behind year 1's bill. D = 0 ($50,000 and the premium against $1,000).
    const owner58 = { birthYear: 1958 }
    const spouse60 = { birthYear: 1960 }
    const mixed: Household = { startCalendarYear: 2022, filing: 'mfj', owner: owner58, spouse: spouse60 }
    const inputs = onMarketplace({ ongoingTaxableGrossUp: flat(5, 40_000), ssBenefits: [0, 30_000, 30_000, 30_000, 30_000], irmaaMagiSeed: [300_000, 300_000] })
    const { result, sink } = tinyPoolRun(mixed, 5, inputs)
    expect(result.depletionYear).toBe(0)
    // YEARS 1, 2 (2023, 2024): the spouse is under 65, so the household is on the marketplace at the couple's line.
    //   The income for the marketplace counts the whole benefit: $40,000 + $30,000 = $70,000, ≈3.31 of the line, the flat
    //   band (≈0.0996): the share $6,972, the credit $5,028, the premium after it $9,972.
    //   Tax: Worksheet 1 on $30,000 and $40,000: line 5 $55,000, line 9 $23,000, line 11 $11,000, line 14 $6,000, line 15
    //   $9,350, line 16 $15,350 under line 17's $25,500: $15,350 taxable; AGI $55,350; the deduction $32,200 + one
    //   $1,650 = $33,850; taxable $21,500: $2,150 (no bonus before 2025).
    //   Medicare, the owner alone: year 1 reads the seed (its income year is before the sim), $300,000 on the joint lines:
    //   tier 2. Year 2 reads year 0, the loop's run-out year: the pension alone (a Roth draw adds nothing), $40,000: no
    //   tier. That is the lag read crossing from the seed to the history.
    // YEARS 3, 4 (2025, 2026): both 65 or over: the entered premium is not priced (nobody under 65), both on Medicare.
    //   Tax: the bonus 2 × $6,000 (AGI under the joint start), the deduction $32,200 + 2 × $1,650 + $12,000 = $47,500,
    //   taxable $7,850: $785.
    //   Medicare, both: year 3 reads year 1 (the tail's own marketplace year, $55,350), year 4 reads year 2 ($55,350): no
    //   tier.
    const agi = 40_000 + worksheet1(30_000, 40_000, 'mfj', 1)
    expect(agi).toBeCloseTo(55_350, 9)
    const mixedNet = netPremiumByHand(70_000, 12_000, 15_000, G.base + G.perAdditionalPerson, TABLE)
    expect(mixedNet).toBeCloseTo(9_972, 9)
    const hand = [
      { net: mixedNet, tax: federalByHand(agi, 'mfj', 1, 2023, 1), bill: medicareByHand(300_000, 'mfj', 1) },
      { net: mixedNet, tax: federalByHand(agi, 'mfj', 1, 2024, 1), bill: medicareByHand(40_000, 'mfj', 1) },
      { net: 0, tax: federalByHand(agi, 'mfj', 2, 2025, 1), bill: medicareByHand(agi, 'mfj', 2) },
      { net: 0, tax: federalByHand(agi, 'mfj', 2, 2026, 1), bill: medicareByHand(agi, 'mfj', 2) },
    ]
    expect(hand.map((h) => Math.round(h.tax * 100) / 100)).toEqual([2_150, 2_150, 785, 785])
    const tier2 = irmaa.value.tiers[1]!
    expect(hand[0]!.bill.surcharge).toBeCloseTo(12 * (tier2.partBSurchargeMonthly + tier2.partDSurchargeMonthly), 9)
    for (const h of hand.slice(1)) expect(h.bill.surcharge).toBe(0)
    for (let i = 0; i < 4; i++) {
      const t = 1 + i
      const e = retiredAt(sink, t)
      expect(e.premiums.acaNet, `year ${t}`).toBeCloseTo(hand[i]!.net, 6)
      expect(e.tax.federal, `year ${t}`).toBeCloseTo(hand[i]!.tax, 6)
      expect(e.premiums.medicare, `year ${t}`).toBeCloseTo(hand[i]!.bill.cost, 9)
      expect(e.premiums.irmaaSurcharge, `year ${t}`).toBeCloseTo(hand[i]!.bill.surcharge, 9)
    }
  })

  it('a marketplace year on a bridge year with no floor throws in the tail exactly where the loop throws (its wage-blind arm)', () => {
    // No construct, so year 1 is a bridge year with no floor (the earned-income bridge): the loop refuses to price the
    // marketplace there (a wage-blind income reads a phantom credit), and so does the tail. The same inputs funded throw
    // the same refusal in the loop's own year 1.
    const inputs = onMarketplace({ ongoingTaxableGrossUp: flat(5, 50_000), bridgeYearMask: [false, true, false, false, false] })
    expect(() => tinyPoolRun(household, 5, inputs)).toThrow(/priced ACA year cannot land on BRIDGE year 1/)
    expect(() => loopOwnRows(household, inputs)).toThrow(/priced ACA year cannot land on BRIDGE year 1/)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// U10, scenarios 3 and 4: a clamped working year after the run-out is walked, never priced (KTD2 step 3, R3, A4)
// ---------------------------------------------------------------------------------------------------------------------

describe('a clamped working year after the run-out is walked: its floor writes Medicare’s income history, and it prices nothing (KTD2 step 3, U10, R3)', () => {
  // A couple both born 1958 (64 to 68), working through 2024 (years 0 to 2, each a clamped year under the construct) on
  // Social Security claimed while working, $30,000 a year. A $60,000 pension rides the clamp in the working years (in the
  // floor's ordinary base and Medicare's own feed, never the year's return) and the year's return after. Medicare from
  // year 3 (a working member's onset is the year after work ends). The override carries each working year's pay and its
  // entered investment income.
  const owner = { birthYear: 1958 }
  const spouse = { birthYear: 1958 }
  const household: Household = { startCalendarYear: 2022, filing: 'mfj', owner, spouse }
  const outside = (pay: number, investment: number): WorkingYearOutsideIncome => ({ ordinaryBase: pay + 60_000, investmentIncome: investment, ordinaryBaseInvestment: 0 })
  const working = (over: Partial<TaxYearInputs> = {}): TaxYearInputs => ({
    contributions: [],
    bridgeYearMask: [true, true, true, false, false],
    // Year 1 has investment income (I > 0: the floor's three readings); year 2 has none (its one-reading short cut).
    workingYearOutsideIncome: [outside(150_000, 0), outside(125_000, 10_000), outside(200_000, 0)],
    irmaaMagiOverride: [150_000, 125_000 + 10_000, 200_000],
    ongoingTaxableIrmaaOnly: [60_000, 60_000, 60_000],
    ongoingTaxableGrossUp: [0, 0, 0, 60_000, 60_000],
    ssBenefits: flat(5, 30_000),
    medicareOnsetSimYear: [3, 3],
    healthcareEnabled: true,
    ...over,
  })
  // THE HISTORY THE WALK WRITES, by hand: the loop's own sum (the override, the income the year's return computes, the
  // clamped pension; insight 143). With the pool empty the year's return draws nothing, so what it computes is the
  // taxable benefit alone, on a provisional income that holds the pay and the entered investment income (§86(b)(2): both
  // are in AGI), IRS Pub 915 Worksheet 1:
  //   year 1: other income $125,000 + $60,000 + $10,000 = $195,000; line 5 $210,000, line 9 $178,000, line 16 far over
  //   line 17's $25,500: $25,500 taxable. Entry $135,000 + $25,500 + $60,000 = $220,500: over the first joint line,
  //   under the second (tier 1).
  //   year 2: other income $200,000 + $60,000 = $260,000: $25,500 again. Entry $200,000 + $25,500 + $60,000 = $285,500:
  //   over the second joint line, under the third (tier 2).
  const H1 = 125_000 + 10_000 + worksheet1(30_000, 125_000 + 60_000 + 10_000, 'mfj', 1) + 60_000
  const H2 = 200_000 + worksheet1(30_000, 200_000 + 60_000, 'mfj', 1) + 60_000
  // THE RETIRED YEARS (3, 4; 2025, 2026), both 67 and 68, the pension now in the year's return: Worksheet 1 on $30,000
  // and $60,000: line 5 $75,000, line 9 $43,000, line 11 $31,000, line 14 $6,000, line 15 $26,350, line 16 $32,350 over
  // line 17: $25,500; AGI $85,500; the deduction $32,200 + 2 × $1,650 + the bonus 2 × $6,000 = $47,500; taxable $38,000:
  // $2,480 + 12% of $13,200 = $4,064.
  const RETIRED_AGI = 60_000 + worksheet1(30_000, 60_000, 'mfj', 1)

  it('a run-out in a working year: each later working year carries the marker, its history is Pub 915’s with the pay in it, and the first retired years bill on it', () => {
    const { result, sink } = tinyPoolRun(household, 5, working())
    // D first: year 0 needs $50,000 and more against a $1,000 Roth.
    expect(result.depletionYear).toBe(0)
    expect(sink.map((e) => [e.t, e.kind])).toEqual([
      [0, 'run-out'],
      [1, 'working'],
      [2, 'working'],
      [3, 'retired'],
      [4, 'retired'],
    ])
    expect(sink[1]).toEqual({ t: 1, kind: 'working' })
    expect(sink[2]).toEqual({ t: 2, kind: 'working' })
    expect(H1).toBeCloseTo(220_500, 9)
    expect(H2).toBeCloseTo(285_500, 9)
    // An entry missing a term bills a lower tier, so the bill tells them apart: year 1's without the benefit ($195,000),
    // without the clamped pension ($160,500), or with the pay left out of the provisional income (Worksheet 1 on the
    // $10,000 alone: line 5 $25,000 under line 8, nothing taxable: $195,000) bills no tier; year 2's without the benefit
    // ($260,000) or without the pension ($225,500) bills tier 1, under its tier 2.
    expect(medicareByHand(H1, 'mfj', 2).surcharge).toBeGreaterThan(0)
    for (const wrong of [H1 - 25_500, H1 - 60_000, 125_000 + 10_000 + worksheet1(30_000, 10_000, 'mfj', 1) + 60_000]) {
      expect(medicareByHand(wrong, 'mfj', 2).surcharge).toBe(0)
    }
    for (const wrong of [H2 - 25_500, H2 - 60_000]) {
      expect(medicareByHand(wrong, 'mfj', 2).surcharge).toBeLessThan(medicareByHand(H2, 'mfj', 2).surcharge)
    }
    expect(RETIRED_AGI).toBeCloseTo(85_500, 9)
    // Year 3 bills on the walk's year-1 entry (tier 1), year 4 on its year-2 entry (tier 2), both enrolled, filed jointly.
    for (const [t, h] of [[3, H1], [4, H2]] as const) {
      const e = retiredAt(sink, t)
      const tax = federalByHand(RETIRED_AGI, 'mfj', 2, 2022 + t, 1)
      expect(tax).toBeCloseTo(4_064, 9)
      expect(e.tax.federal, `year ${t}`).toBeCloseTo(tax, 6)
      expect(e.premiums.medicare, `year ${t}`).toBeCloseTo(medicareByHand(h, 'mfj', 2).cost, 9)
      expect(e.premiums.irmaaSurcharge, `year ${t}`).toBeCloseTo(medicareByHand(h, 'mfj', 2).surcharge, 9)
      expect(e.premiums.acaNet).toBe(0)
    }
  })

  it('the walk writes what the loop writes: the same years funded record the same income for Medicare, and bill the same', () => {
    const rows: LedgerLoopRow[] = []
    const funded = runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 10_000_000 }, zeros(5), zeros(5), zeros(5), STOCK_W, 'proportional', TAX_ON(household), { ...working(), ledgerOut: rows })
    expect(funded.depletionYear).toBe(NEVER_DEPLETED)
    // The loop's own entries for the two working years are the hand figures.
    expect(rows.find((r) => r.t === 1)!.irmaaIncome).toBeCloseTo(H1, 6)
    expect(rows.find((r) => r.t === 2)!.irmaaIncome).toBeCloseTo(H2, 6)
    // And the tail's bills two years on are the loop's, bit for bit.
    const { sink } = tinyPoolRun(household, 5, working())
    for (const t of [3, 4]) {
      const loop = rows.find((r) => r.t === t)!.premiums
      expect(Object.is(retiredAt(sink, t).premiums.medicare, loop.medicare), `year ${t}`).toBe(true)
      expect(Object.is(retiredAt(sink, t).premiums.irmaaSurcharge, loop.irmaaSurcharge), `year ${t}`).toBe(true)
    }
  })

  it('a bridge-year lag read passes with a finite override, and without one throws in the tail exactly where the loop throws', () => {
    // The run above reads bridge years 1 and 2 (from years 3 and 4) with finite overrides and passes. With no override
    // for year 2, year 4's bill would read a working year's income with the pay left out (the lowest tier, the rosy
    // direction): the loop refuses it, and so does the tail.
    expect(() => tinyPoolRun(household, 5, working())).not.toThrow()
    const noOverride = working({ irmaaMagiOverride: [150_000, 125_000 + 10_000] })
    expect(() => tinyPoolRun(household, 5, noOverride)).toThrow(/BRIDGE year 2 with no finite irmaaMagiOverride\[2\]/)
    expect(() =>
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 10_000_000 }, zeros(5), zeros(5), zeros(5), STOCK_W, 'proportional', TAX_ON(household), noOverride),
    ).toThrow(/BRIDGE year 2 with no finite irmaaMagiOverride\[2\]/)
  })

  it('with a priced state and with none, the walk prices nothing and the first retired year is taxed on its own income', () => {
    // A 2026 couple born 1964, healthcare off, working years 0 to 2 (year 1 with $5,000 of investment income, the others
    // none), $30,000 of rent riding the clamp (investment income, so B's investment part) and then the year's return.
    // Year 3 (2029): AGI $30,000 under the $33,200 × 0.9972² ÷ 1.0241 ≈ $32,237 deduction: no federal tax. Pennsylvania taxes the rent at its flat
    // rate (≈0.03) with no deduction: $30,000 × the rate ≈ $921. With no state, or one the engine does not price, $0.
    const paOwner = { birthYear: 1964 }
    const paSpouse = { birthYear: 1964 }
    const rent = (investment: number): WorkingYearOutsideIncome => ({ ordinaryBase: 90_000 + 30_000, investmentIncome: investment, ordinaryBaseInvestment: 30_000 })
    const run = (state: RetirementState | undefined) =>
      tinyPoolRun({ startCalendarYear: 2026, filing: 'mfj', owner: paOwner, spouse: paSpouse, ...(state !== undefined ? { retirementState: state } : {}) }, 4, {
        contributions: [],
        workingYearOutsideIncome: [rent(0), rent(5_000), rent(0)],
        ongoingTaxableGrossUp: [0, 0, 0, 30_000],
        ongoingInvestmentGrossUp: [0, 0, 0, 30_000],
      })
    for (const state of ['PA', 'elsewhere', undefined] as const) {
      const { result, sink } = run(state)
      expect(result.depletionYear).toBe(0)
      expect(sink.map((e) => [e.t, e.kind]), String(state)).toEqual([
        [0, 'run-out'],
        [1, 'working'],
        [2, 'working'],
        [3, 'retired'],
      ])
      const e = retiredAt(sink, 3)
      expect(e.tax.federal).toBe(0)
      const hand = state === 'PA' ? 30_000 * stateRateForYear('PA', 2029) : 0
      if (state === 'PA') expect(hand).toBeCloseTo(921, 6)
      expect(e.tax.state, String(state)).toBeCloseTo(hand, 9)
    }
  })

  it('the helper refuses a working entry: the rule reads no working year (U4’s fold reads 1 before the start year)', () => {
    expect(() => runOutYearPaid({ entry: { t: 1, kind: 'working' }, terms: terms(10_000, 50_000), last: 1, runOutDelta: 0 })).toThrow(/working/)
  })

  it('a run whose tail walks working years and prices marketplace years is the run without the sink on every recorded figure', () => {
    // Both born 1962: working years 0 to 2 (clamped), retired on the marketplace in years 3 and 4 (63, 64), on Medicare
    // from year 5 (65). Real returns, a taxable account at a gain, the bracket-fill order, the money running out in a
    // working year so the tail walks the rest of them.
    const o = { birthYear: 1962 }
    const s = { birthYear: 1962 }
    const h: Household = { startCalendarYear: 2022, filing: 'mfj', owner: o, spouse: s }
    const freshHealth = (): HealthYearSink => ({
      acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [],
      investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
    })
    const run = (withSink: boolean) => {
      const ledgerOut: LedgerLoopRow[] = []
      const healthOut = freshHealth()
      const balancesOut: number[] = []
      const sink: RunOutTailEntry[] = []
      const result = runTaxAwareDecumulation(
        { taxable: 50_000, pretax: 50_000, roth: 20_000 },
        [0.05, -0.1, 0.02, 0.03, 0.04, 0.01, 0.02],
        [0.01, 0.02, 0.01, 0.0, 0.01, 0.02, 0.01],
        [30_000, 120_000, 60_000, 60_000, 60_000, 60_000, 60_000],
        STOCK_W,
        'bracket-fill',
        TAX_ON(h),
        {
          initialTaxableBasis: 40_000,
          contributions: [],
          bridgeYearMask: [true, true, true, false, false, false, false],
          workingYearOutsideIncome: [outside(90_000, 0), outside(90_000, 5_000), outside(90_000, 0)],
          irmaaMagiOverride: [90_000, 95_000, 90_000],
          ongoingTaxableIrmaaOnly: [60_000, 60_000, 60_000],
          ongoingTaxableGrossUp: [0, 0, 0, 60_000, 60_000, 60_000, 60_000],
          ssBenefits: [0, 0, 0, 0, 0, 30_000, 30_000],
          healthcareEnabled: true,
          enrolledPremium: [0, 0, 0, 15_000, 15_000, 15_000, 15_000],
          slcsp: flat(7, 12_000),
          ledgerOut,
          healthOut,
          balancesOut,
          ...(withSink ? { runOutTailOut: sink } : {}),
        },
      )
      return { result, ledgerOut, healthOut, balancesOut, sink }
    }
    const without = run(false)
    const withSink = run(true)
    // The money runs out in a working year, the same year with the sink or without it; the tail walks a working year and
    // prices a marketplace year (the presence witnesses).
    expect(without.result.depletionYear).toBeLessThan(2)
    expect(withSink.result.depletionYear).toBe(without.result.depletionYear)
    expect(withSink.sink.some((e) => e.kind === 'working')).toBe(true)
    expect(withSink.sink.some((e) => e.kind === 'retired' && e.premiums.acaNet > 0)).toBe(true)
    expect(withSink.sink.some((e) => e.kind === 'retired' && e.premiums.medicare > 0)).toBe(true)
    expect(without.sink).toEqual([])
    expectSameBits(withSink.result, without.result, 'result')
    expectSameBits(withSink.ledgerOut, without.ledgerOut, 'ledgerOut')
    expectSameBits(withSink.healthOut, without.healthOut, 'healthOut')
    expectSameBits(withSink.balancesOut, without.balancesOut, 'balancesOut')
  })
})
