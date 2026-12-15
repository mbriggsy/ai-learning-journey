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
 * over, from the canonical IRMAA table, at the filing status two years back. Every household here is retired; each
 * scenario asserts its run-out year D, worked by hand, before any figure.
 *
 * THE FRAME. The federal fixtures start in 2022, a plan built before the trend table's 2026 anchor (an aged plant's
 * shape): every one of their calendar years sits at or before the anchor, so their price level is 1 (the §86 lines and
 * the senior bonus are the statute's nominal figures), every Medicare bill year is at or before 2026 (the pinned table's
 * lines, the anchor's standard premium, scales of 1), and the hand figures need no price index. The state fixtures and
 * the stresses start in 2026 (a state's rate schedule begins in 2026), and their later years divide each frozen figure
 * by the price level worked by hand from the Trustees' near-term rate (`priceLevel`).
 *
 * Rates in comments are written "≈0.04": the constants gate reads comments too.
 */
import { describe, it, expect } from 'vitest'
import { runTaxAwareDecumulation, type HealthYearSink, type Household, type HouseholdYear, type TaxOverlayConfig, type TaxYearInputs } from '@engine/taxOverlay'
import { runOutYearPaid } from '@engine/spendingRule'
import { cashTermsForYear } from '@engine/simulate'
import type { PersonOffsets } from '@engine/benefitYear'
import type { GeneralBucketKey } from '@engine/sequencing'
import {
  age65AdditionMFJ,
  age65AdditionSingle,
  irmaa,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsSingle,
  partB2026,
  seniorBonus,
  ssProvisionalThresholds,
  standardDeductionMFJ,
  standardDeductionSingle,
  stateRateForYear,
  stateStandardDeductionFor,
} from '@engine/constants'
import {
  NEVER_DEPLETED,
  type CompiledBudget,
  type FilingStatus,
  type LedgerLoopRow,
  type MarketAssumptions,
  type PersonInputs,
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

/** The federal income tax on an AGI with no capital gain (so the bonus's MAGI is the AGI): the standard deduction, the
 *  §63(f) addition per 65+ filer, and inside its window Schedule 1-A Part V's bonus (each 65+ person's $6,000 less 6% of
 *  MAGI over the start, both frozen nominal, over the price level), then the bracket table band by band. */
const federalByHand = (agi: number, filing: FilingStatus, count65: number, calendarYear: number, level: number): number => {
  const sb = seniorBonus.value
  const inWindow = calendarYear >= seniorBonus.effectiveFrom! && calendarYear <= seniorBonus.sunsetAfter!
  const start = (filing === 'mfj' ? sb.phaseOutStart.mfj : sb.phaseOutStart.single) / level
  const bonusEach = Math.max(0, sb.perPerson65Plus / level - sb.phaseOutRatePerDollar * Math.max(0, agi - start))
  const deduction =
    (filing === 'mfj' ? standardDeductionMFJ.value : standardDeductionSingle.value) +
    (filing === 'mfj' ? age65AdditionMFJ.value : age65AdditionSingle.value) * count65 +
    (inWindow ? bonusEach * count65 : 0)
  const taxable = Math.max(0, agi - deduction)
  let tax = 0
  let bandFloor = 0
  for (const band of filing === 'mfj' ? ordinaryBracketsMFJ.value : ordinaryBracketsSingle.value) {
    const bandTop = band.upTo === null ? taxable : Math.min(taxable, band.upTo)
    if (bandTop > bandFloor) tax += (bandTop - bandFloor) * band.rate
    if (band.upTo === null || taxable <= band.upTo) break
    bandFloor = band.upTo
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
    // deduction, frozen nominal, so over the price level: 2027 ≈ ($60,000 − $25,500 ÷ ≈1.032) × ≈0.035 ≈ $1,231.65.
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
    expect(retiredAt(sink, 1).tax.state).toBeCloseTo(1_231.65, 1)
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
    // price level ≈1.032): Worksheet 1 on the deflated lines leaves 85% of the benefit taxable, $34,000; AGI $94,000;
    // the bonus 2 × $6,000 ÷ ≈1.032; tax ≈$5,128.65. Living paid = $100,000 − $5,000 − the tax, never the HSA's money.
    const lvl = priceLevel(2027)
    const taxY1 = federalByHand(60_000 + worksheet1(40_000, 60_000, 'mfj', lvl), 'mfj', 2, 2027, lvl)
    expect(taxY1).toBeCloseTo(5_128.65, 2)
    const e1 = retiredAt(sink, 1)
    expect(taxOf(e1)).toBeCloseTo(taxY1, 6)
    const later = runOutYearPaid({ entry: e1, terms: terms(30_000, 125_000), last: 1, runOutDelta: 0 })
    expect(later.living).toBeCloseTo(100_000 - 5_000 - taxY1, 6)
  })

  it('income above the year’s spending (its net held at 0) is added back against a shortfall the premiums made', () => {
    // A 2022 couple on $40,000 of Social Security alone, a $1,000 Roth, a net of 0 (income covers spending). Medicare on
    // the seed: 2 × 12 × the premium ≈$4,869.60. No tax (Worksheet 1 line 7 $20,000 under line 8). The gross is the
    // premium, over the $1,000: D = 0 on the whole-total branch, shortfall ≈$3,869.60.
    const { result, sink } = tinyPoolRun(COUPLE_2022, 3, { ssBenefits: flat(3, 40_000), healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000] }, 0)
    expect(result.depletionYear).toBe(0)
    const shortfall = COUPLE_MEDICARE_SEED - 1_000
    expect(runOutEntry(sink).shortfall).toBeCloseTo(shortfall, 9)
    // Spending $35,000: income is $5,000 over it (need −$5,000), more than the shortfall: the year pays all $35,000.
    const covered = runOutYearPaid({ entry: runOutEntry(sink), terms: terms(-5_000, 35_000), last: 1, runOutDelta: 0 })
    expect(covered.living).toBe(35_000)
    expect(covered.ratio).toBe(1)
    // Spending $38,000: $2,000 over it, so $3,869.60 − $2,000 = $1,869.60 goes unpaid: $36,130.40.
    const part = runOutYearPaid({ entry: runOutEntry(sink), terms: terms(-2_000, 38_000), last: 1, runOutDelta: 0 })
    expect(part.living).toBeCloseTo(38_000 - (shortfall - 2_000), 6)
  })

  it('never above the ask: a raise’s ask is the cap, and a cut’s recorded living is what the shortfall comes off', () => {
    const entry: RunOutYearEntry = { t: 4, kind: 'run-out', shortfall: 1_000 }
    // A raise of $5,000 on $50,000 of living (need $20,000): ask $55,000, ratio 1.1. Paid $55,000 − $1,000 = $54,000.
    const raise = runOutYearPaid({ entry, terms: terms(20_000, 50_000, 10_000), last: 1.1, runOutDelta: 5_000 })
    expect(raise.living).toBe(54_000)
    expect(raise.ratio).toBeCloseTo(1.08, 12)
    // The same with $8,000 of income over the ask (need −$13,000 at the raise): nothing goes unpaid, the ask exactly.
    const flush = runOutYearPaid({ entry, terms: terms(-13_000, 50_000, 10_000), last: 1.1, runOutDelta: 5_000 })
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

describe('what the tail refuses (U2 step 5) and the sink’s presence (KTD1, R4)', () => {
  it('the sink needs tax on', () => {
    expect(() =>
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 1_000 }, zeros(2), zeros(2), flat(2, 50_000), STOCK_W, 'proportional', { taxEnabled: false, rmdEnabled: false }, { runOutTailOut: [] }),
    ).toThrow(/runOutTailOut.*taxEnabled/)
  })

  it('until U10 the tail refuses a year priced on the marketplace after the run-out', () => {
    // A couple of 60 on the marketplace with a $60,000 pension runs out in year 0; year 1 is a marketplace year.
    const sixty: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } }
    expect(() =>
      tinyPoolRun(sixty, 3, { ongoingTaxableGrossUp: flat(3, 60_000), healthcareEnabled: true, enrolledPremium: flat(3, 15_000), slcsp: flat(3, 12_000) }),
    ).toThrow(/marketplace/)
  })

  it('until U10 the tail refuses a clamped working year after the run-out', () => {
    const sixty: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } }
    expect(() =>
      tinyPoolRun(sixty, 3, { contributions: [], workingYearOutsideIncome: [undefined, { ordinaryBase: 80_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }] }),
    ).toThrow(/working year/)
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
