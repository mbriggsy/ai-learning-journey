/**
 * Gap 6's U2 (`docs/plans/features/fill-to-a-line-build-spec.md` R1 to R5, KTD1, KTD4 to KTD6, AE1 to AE3): the line mode
 * in the engine. A year whose `conversions` entry is a line target converts the largest whole dollar whose SETTLED year
 * (after its spending draw) lands at or under the line's aim, in that year's own frame, or $0 where the year's rules lack
 * the line.
 *
 * THE HAND FIXTURE (DND 012, insights 137 and 139) is worked from the forms, never from an engine function: Form 1040's
 * tax computation with Rev. Proc. 2025-32's 2026 figures in 2026 and Rev. Proc. 2026-35's 2027 figures from 2027 (the
 * brackets, the standard deduction and its age-65 addition), the 2027 ones ÷ 2027's price level and × 0.9972 for every
 * year after 2027 (the law raises them by the chained index, 0.28 % a year slower than prices: `law`), Schedule 1-A
 * Part V for the senior deduction (statute-frozen nominal, so deflated by the year's price level), and Pub 915
 * Worksheet 1 for the taxable Social Security. The price level is the closed form (1 + cpi)^n of the Trustees' rate, an
 * independent path to the engine's running product. Its income changes year to year: Social Security is claimed in
 * year 2 (2028), and the senior deduction ends after 2028.
 *
 * Every other arm checks the search's contract (c* answers yes and c* + $1 answers no) by running AMOUNT plans at c* and
 * c* + 1 and reading the settled year through the `yearSettled` probe, never by reaching into the loop.
 */
import { describe, it, expect } from 'vitest'
import {
  runTaxAwareDecumulation,
  type Household,
  type HouseholdYear,
  type SettledYearReading,
  type TaxOverlayConfig,
  type TaxYearInputs,
  type LineFillReading,
} from '@engine/taxOverlay'
import { medicareCostTrend, irmaa } from '@engine/constants'
import { irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { medicareLineValue, medicareTierAim } from '@engine/magiLandscape'
import { type AccountBuckets } from '@engine/sequencing'
import {
  conversionEntryWellFormed,
  conversionRequested,
  type ConversionEntry,
  type ConversionLine,
  type DrawdownPolicy,
  type LedgerLoopRow,
} from '@shared/model'

const START = 2026
const zeros = (n: number): number[] => new Array<number>(n).fill(0)

/** The closed-form price level of a calendar year against the anchor: (1 + near-term CPI)^n through the printed table's
 *  edge, the ultimate rate beyond (1 at and before the anchor) — `taxOverlay.test.ts`'s frozen-nominal oracle. */
const closedFormIndex = (calendarYear: number): number => {
  const trend = medicareCostTrend.value
  if (calendarYear <= trend.anchorYear) return 1
  const edge = trend.anchorYear + trend.premiums.length
  return (1 + trend.cpiNearTermAvg) ** (Math.min(calendarYear, edge) - trend.anchorYear) * (1 + trend.cpiUltimate) ** Math.max(0, calendarYear - edge)
}

/** A printed bracket top, standard deduction or age-65 addition in a year's real 2026 dollars: 2026 reads its 2026 print;
 *  2027 its 2027 print ÷ 2027's price level; each later year keeps 0.28 % less than the one before (CBO, February 2026).
 *  The two prints are not one multiple of each other, so every sum is worked from its own year's parts. */
const law = (calendarYear: number, printed2026: number, printed2027: number): number =>
  calendarYear < 2027 ? printed2026 : (printed2027 / closedFormIndex(2027)) * 0.9972 ** (calendarYear - 2027)

// ---------------------------------------------------------------------------
// The law, typed from the forms (never read from the engine's constants): the 2026 figures, and beside each the 2027
// print (Rev. Proc. 2026-35, §3.01 Tables 1 and 3, §3.15(1) and (3)) a later year reads.
// ---------------------------------------------------------------------------
/** Rev. Proc. 2025-32 Table 1 (§1(j)(2)(A), married filing jointly): 10% to $24,800, 12% to $100,800, 22% to $211,400. */
const MFJ_10_TOP = 24_800
const MFJ_12_TOP = 100_800
const MFJ_22_TOP = 211_400
const MFJ_10_TOP_2027 = 25_600
const MFJ_12_TOP_2027 = 104_050
const MFJ_22_TOP_2027 = 218_250
/** Table 3 (single): the 22% band ends at $105,700. */
const SINGLE_22_TOP = 105_700
const SINGLE_22_TOP_2027 = 109_125
/** §4.14(1) standard deduction: $32,200 joint, $16,100 single; §4.14(3) the age-65 addition: $1,650 per spouse on a
 *  joint return, $2,050 for a single filer. */
const STD_MFJ = 32_200
const STD_SINGLE = 16_100
const AGED_MFJ = 1_650
const AGED_SINGLE = 2_050
const STD_MFJ_2027 = 33_200
const STD_SINGLE_2027 = 16_600
const AGED_MFJ_2027 = 1_700
const AGED_SINGLE_2027 = 2_100
/** Form 1040's tax on taxable income of exactly $100,800, joint: 10% of $24,800 plus 12% of the next $76,000. */
const TAX_AT_MFJ_12_TOP = 0.1 * MFJ_10_TOP + 0.12 * (MFJ_12_TOP - MFJ_10_TOP) // $11,600
/** The same on 2027's table at $104,050: 10% of $25,600 plus 12% of the next $78,450 (Pub 15-T (2027) prints $11,974). */
const TAX_AT_MFJ_12_TOP_2027 = 0.1 * MFJ_10_TOP_2027 + 0.12 * (MFJ_12_TOP_2027 - MFJ_10_TOP_2027) // $11,974
/** Schedule 1-A Part V (lines 32 to 37): $6,000 per qualifying spouse, less 6% of MAGI over $150,000 (joint), each
 *  reduced separately; both dollar figures statute-frozen, so in a year's real dollars each is ÷ the price level. */
const BONUS = 6_000
const BONUS_START_MFJ = 150_000
const BONUS_RATE = 0.06
/** Pub 915 Worksheet 1 (joint): 50% of the excess over $32,000, 85% of the excess over $44,000, capped at 85% of the
 *  benefit; both lines statute-frozen nominal. */
const SS_LINE_1 = 32_000
const SS_LINE_2 = 44_000

const on = (household: Household): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled: false, household })
const couple = (ownerBirth: number, spouseBirth: number): Household => ({
  startCalendarYear: START,
  filing: 'mfj',
  owner: { birthYear: ownerBirth },
  spouse: { birthYear: spouseBirth },
})
const line = (l: ConversionLine): ConversionEntry => ({ line: l })

interface Scenario {
  readonly buckets: AccountBuckets
  readonly nets: readonly number[]
  readonly policy: DrawdownPolicy
  readonly config: TaxOverlayConfig
  readonly inputs: TaxYearInputs
  readonly customOrder?: readonly ('taxable' | 'pretax' | 'roth')[]
}

/** One run of a scenario with the given conversions vector: its rows, its settled readings (the LAST trial reported for
 *  each year — for an amount plan, its only one) and the line search's readings. */
function runWith(s: Scenario, conversions: readonly ConversionEntry[]) {
  const ledgerOut: LedgerLoopRow[] = []
  const settled: SettledYearReading[] = []
  const fills: LineFillReading[] = []
  const years = s.nets.length
  const result = runTaxAwareDecumulation(
    s.buckets,
    zeros(years),
    zeros(years),
    s.nets,
    0.6,
    s.policy,
    s.config,
    {
      ...s.inputs,
      conversions,
      ledgerOut,
      _workingYearProbe: { yearSettled: (t, r) => (settled[t] = r), lineFilled: (t, f) => (fills[t] = f) },
    },
    s.customOrder,
  )
  return { result, rows: ledgerOut, settled, fills }
}

/** The settled reading of year `t` under an AMOUNT plan: years before `t` convert what the line run converted, year `t`
 *  converts `c` (so year `t` opens on the line run's own balances). */
function settledAt(s: Scenario, lineRows: readonly LedgerLoopRow[], t: number, c: number): SettledYearReading {
  const amounts = lineRows.slice(0, t).map((r) => r.conversion)
  const { settled } = runWith(s, [...amounts, c])
  const r = settled[t]
  if (r === undefined) throw new Error(`no settled reading for year ${t}`)
  return r
}

// ===========================================================================
// The hand fixture: a couple both born 1960 (66 in 2026, both 65+ every year) filling to the top of the 12% bracket,
// 2026 to 2029. No taxable account (no gain), healthcare off, no required withdrawal (rmd off). Each year spends
// $30,000 beyond Social Security. The explicit bracket-fill ceilings (the engine's direct-caller seam) send 2026's and
// 2027's spending to Roth (ceiling $0: a draw that adds no income, so c* is a closed form) and 2028's and 2029's to
// pre-tax (no ceiling: the settled year's gross-up is exercised). Social Security of $40,001 a year starts in 2028.
// ===========================================================================
const SS = 40_001
const NET = 30_000
const handScenario: Scenario = {
  buckets: { taxable: 0, pretax: 1_500_000, roth: 500_000 },
  nets: [NET, NET, NET, NET],
  policy: 'bracket-fill',
  config: on(couple(1960, 1960)),
  inputs: { ssBenefits: [0, 0, SS, SS], bracketFillCeilings: [0, 0, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY] },
}

/*
 * THE DERIVATION (Form 1040 line 15 = AGI − (standard deduction + age-65 additions + Schedule 1-A line 37)).
 * P = the year's price level. From 2027 a chained figure is its 2027 print × k, k = 0.9972^(y − 2027) / 1.0241.
 * D(M, y) = (33,200 + 2 × 1,700)k + 2 × max(0, 6,000/P − 0.06 × max(0, M − 150,000/P)), M the year's MAGI (no gains, no
 * tax-free interest: MAGI is AGI), and the top of the 12% band is $104,050k; 2026 reads 32,200 + 2 × 1,650 and $100,800.
 *
 * 2026 (P = 1). Spending is drawn from Roth: AGI = c. With no phase-out, D = 47,500 and c* = 100,800 + 47,500 =
 *   148,300; MAGI 148,300 < 150,000, so the phase-out never starts (true at c* + 1 too). Taxable income at c* is exactly
 *   100,800 (at the line: yes); at c* + 1 it is 100,801 (over).
 * 2027 (P = 1.0241, k = 1/1.0241). Roth again: AGI = c. Without a phase-out c would be 140,650k + 12,000/P = 149,057.71,
 *   past the real start 150,000/P = 146,470.07, so each spouse's line 35 phases: taxable = c − 36,600k − 2 × (6,000/P −
 *   0.06 (c − 150,000/P)) = 1.12 c − 36,600k − 30,000/P. At the top, 104,050k = 101,601.41: c = (140,650k + 30,000/P) / 1.12
 *   = 148,780.46, so c* = 148,780 (taxable 101,600.89; at c* + 1, 101,602.01).
 * 2028 (P = 1.0241², k = 0.9972/1.0241). Social Security of $40,001 begins. Provisional income is AGI-less-SS + 20,000.50 ≈
 *   134,000, far past the frozen $44,000 line, so the 85% cap binds: 0.85 × 40,001 = 34,000.85 taxable (checked below at the
 *   NOMINAL lines; the deflated lines are lower, which only raises the worksheet's figure). The spending draw comes from
 *   pre-tax, so the draw g = 30,000 + T and T is the year's tax. At taxable income exactly at the top, 104,050k =
 *   101,316.92, T = 11,974k = 11,659.48 and g = 41,659.48, so MAGI M = c + g + 34,000.85. Inside the phase-out (checked
 *   below): 1.12 M − 36,600k − 30,000/P = 104,050k, so M = (140,650k + 30,000/P) / 1.12 = 147,821.60 and c = M − 75,660.33 =
 *   72,161.27, so c* = 72,161. Within the 12% band the year's taxable income moves 1.12 / (1 − 0.1344) ≈ $1.29 per converted
 *   dollar (T rises 12 cents of each taxable dollar and the draw g carries T), so the floor of c is the largest whole dollar
 *   at or under the top.
 * 2029 (k = 0.9972²/1.0241). The senior deduction is gone (Schedule 1-A covers 2025 to 2028): D = 36,600k, and at the top
 *   M = 140,650k = 136,572.08 and g = 30,000 + 11,974k = 41,626.83, so c = M − g − 34,000.85 = 60,944.39 and c* = 60,944
 *   (one converted dollar moves taxable income 1/0.88 ≈ $1.14).
 */
const P27 = closedFormIndex(2027)
const P28 = closedFormIndex(2028)
const BASE_DEDUCTION = STD_MFJ + 2 * AGED_MFJ // 35,500 in 2026
const BASE_DEDUCTION_2027 = STD_MFJ_2027 + 2 * AGED_MFJ_2027 // 36,600 in 2027's print
const TOP_12 = (year: number) => law(year, MFJ_12_TOP, MFJ_12_TOP_2027)
const TOP_12_PLUS_DEDUCTION = (year: number) => law(year, MFJ_12_TOP + BASE_DEDUCTION, MFJ_12_TOP_2027 + BASE_DEDUCTION_2027)
const TAXABLE_SS = 0.85 * SS // the 85% cap
const G_AT_TOP = (year: number) => NET + law(year, TAX_AT_MFJ_12_TOP, TAX_AT_MFJ_12_TOP_2027) // the pre-tax draw at the top, 2028 and 2029
const PHASED_TOP_MAGI = (year: number) =>
  (TOP_12_PLUS_DEDUCTION(year) + (2 * (BONUS + BONUS_RATE * BONUS_START_MFJ)) / closedFormIndex(year)) / 1.12
const HAND = {
  2026: MFJ_12_TOP + BASE_DEDUCTION + 2 * BONUS,
  2027: Math.floor(PHASED_TOP_MAGI(2027)),
  2028: Math.floor(PHASED_TOP_MAGI(2028) - G_AT_TOP(2028) - TAXABLE_SS),
  2029: Math.floor(TOP_12_PLUS_DEDUCTION(2029) - G_AT_TOP(2029) - TAXABLE_SS),
} as const

describe('gap 6 · the hand fixture: a 65+ couple filling to the 12% top, 2026 to 2029 (Form 1040, Schedule 1-A, Pub 915)', () => {
  it('the derivation’s own premises hold, on the forms’ figures', () => {
    // 2026: no phase-out at c* or c* + 1.
    expect(HAND[2026] + 1).toBeLessThan(BONUS_START_MFJ)
    // 2027: inside the phase-out and the bonus still positive at c* (a both-65+ couple's line 35 is gone at 250,000/P).
    expect(PHASED_TOP_MAGI(2027)).toBeGreaterThan(BONUS_START_MFJ / P27)
    expect(PHASED_TOP_MAGI(2027)).toBeLessThan((BONUS_START_MFJ + BONUS / BONUS_RATE) / P27)
    // 2028: the same, at 2028's price level.
    expect(PHASED_TOP_MAGI(2028)).toBeGreaterThan(BONUS_START_MFJ / P28)
    expect(PHASED_TOP_MAGI(2028)).toBeLessThan((BONUS_START_MFJ + BONUS / BONUS_RATE) / P28)
    // The 85% cap binds near c* in 2028 and 2029 even at the NOMINAL lines: the worksheet's tiered figure (lines 9 to 18)
    // at the smaller of the two years' provisional incomes near c* (the $30,000 spending draw, c* and half the benefit;
    // the year's tax only adds) already exceeds 85% of the benefit.
    const lowestProvisional = NET + HAND[2029] + SS / 2
    const tiered = Math.min(SS / 2, 0.5 * (SS_LINE_2 - SS_LINE_1)) + 0.85 * (lowestProvisional - SS_LINE_2)
    expect(tiered).toBeGreaterThan(TAXABLE_SS)
    // The fixture's hand figures, as worked in the derivation block.
    // 2028: (140,650 × 0.9972 / 1.0241 + 30,000 / 1.0241²) / 1.12 − 41,659.48 − 34,000.85 = 72,161.27.
    expect(HAND).toEqual({ 2026: 148_300, 2027: 148_780, 2028: 72_161, 2029: 60_944 })
  })

  it('each year converts its hand c*, its taxable income at c* sits at or under the year’s 12% top ($100,800 in 2026; from 2027 the $104,050 printed for it, in 2026 dollars, × 0.9972 a year after) and at c* + $1 over it', () => {
    const conversions = [line('bracket-12'), line('bracket-12'), line('bracket-12'), line('bracket-12')]
    const { rows, fills } = runWith(handScenario, conversions)
    expect(rows.map((r) => r.conversion)).toEqual([HAND[2026], HAND[2027], HAND[2028], HAND[2029]])
    rows.forEach((r, t) => {
      const top = TOP_12(START + t)
      expect(r.lineFill, `year ${t}`).toEqual({ kind: 'bracket-12', target: expect.closeTo(top, 6) })
      expect(fills[t]?.conversion, `year ${t}: the probe names the same c*`).toBe(r.conversion)
      const at = settledAt(handScenario, rows, t, r.conversion)
      const over = settledAt(handScenario, rows, t, r.conversion + 1)
      expect(at.ordinaryTaxableIncome, `year ${t} at c*`).toBeLessThanOrEqual(top)
      expect(over.ordinaryTaxableIncome, `year ${t} at c* + 1`).toBeGreaterThan(top)
    })
    // 2026 lands exactly on the line (no gross-up, whole-dollar arithmetic).
    expect(settledAt(handScenario, rows, 0, HAND[2026]).ordinaryTaxableIncome).toBe(MFJ_12_TOP)
  })

  it('U6 (R11): each row’s bracket income is the year’s ordinary taxable income worked from the forms at its c*', () => {
    // Taxable income X at a conversion c, per the derivation block. The tax on X inside the 12% band is 0.12 X + K, with
    // K = Form 1040's tax at the top less 12% of the top (−$496 in 2026, −$512 × k after). In 2028 and 2029 the spending draw carries that tax, so
    // MAGI is c + 30,000 + (0.12 X + K) + the taxable benefit and X is solved for in closed form.
    const K = (year: number) => law(year, TAX_AT_MFJ_12_TOP - 0.12 * MFJ_12_TOP, TAX_AT_MFJ_12_TOP_2027 - 0.12 * MFJ_12_TOP_2027)
    const D = (year: number) => law(year, BASE_DEDUCTION, BASE_DEDUCTION_2027)
    const PHASE = 2 * (BONUS + BONUS_RATE * BONUS_START_MFJ) // 30,000: the two spouses' phased bonus, nominal
    const handX = [
      (c: number) => c - BASE_DEDUCTION - 2 * BONUS,
      (c: number) => 1.12 * c - D(2027) - PHASE / P27,
      (c: number) => (1.12 * (c + NET + K(2028) + TAXABLE_SS) - D(2028) - PHASE / P28) / (1 - 1.12 * 0.12),
      (c: number) => (c + NET + K(2029) + TAXABLE_SS - D(2029)) / 0.88,
    ] as const
    const { rows } = runWith(handScenario, [line('bracket-12'), line('bracket-12'), line('bracket-12'), line('bracket-12')])
    expect(rows.map((r) => r.conversion), '[test setup] the hand c*').toEqual([HAND[2026], HAND[2027], HAND[2028], HAND[2029]])
    rows.forEach((r, t) => {
      const hand = handX[t]!(r.conversion)
      const top = TOP_12(START + t)
      expect(hand, `[test setup] year ${t}: the hand figure sits within $1.30 under the top`).toBeGreaterThan(top - 1.3)
      expect(hand, `[test setup] year ${t}`).toBeLessThanOrEqual(top)
      expect(r.bracketIncome, `year ${t}`).toBeCloseTo(hand, 2)
      // The row's figure is the search's own reading of the kept year, bit for bit (one producer, insight 093).
      expect(r.bracketIncome, `year ${t}: the search's figure`).toBe(settledAt(handScenario, rows, t, r.conversion).bracketIncome)
    })
    expect(rows[0]!.bracketIncome, '2026 lands exactly on the line').toBe(MFJ_12_TOP)
  })

  it('U6: an amount plan’s rows carry the year’s bracket income too, the settled year’s own figure (a tax-off run keeps no rows: the sink is refused)', () => {
    const amounts = runWith(handScenario, [25_000, 0, 10_000, 0])
    expect(amounts.rows).toHaveLength(4)
    amounts.rows.forEach((r, t) => expect(r.bracketIncome, `year ${t}`).toBe(amounts.settled[t]!.bracketIncome))
  })
})

// ===========================================================================
// AE3: a first death in 2030 inside a window filling to the 22% top. The death year files jointly
// (`mfjToSingleTransition`: the dying spouse is in the year's living set, the overlay's per-path convention, alive iff
// t < the death offset); 2031 files single. Spending from Roth, no Social Security, no bonus after 2028: c* is the line
// plus the deduction, by hand, in that year's figures, rounded down to a whole dollar.
// ===========================================================================
describe('gap 6 · AE3: a first death in 2030 keeps 2030’s 22% top joint and moves 2031’s to the single filer’s', () => {
  const h = couple(1960, 1960)
  const both: HouseholdYear = { living: [h.owner, h.spouse!] }
  const widow: HouseholdYear = { living: [h.owner] }
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 3_000_000, roth: 500_000 },
    nets: zeros(6).map(() => 20_000),
    policy: 'bracket-fill',
    config: on(h),
    inputs: { householdYears: [both, both, both, both, both, widow], bracketFillCeilings: zeros(6) },
  }
  it('2030 converts the joint top plus the joint deduction, 2031 the single top plus the single deduction', () => {
    const { rows } = runWith(s, zeros(6).map(() => line('bracket-22')))
    // 2030 (t = 4), joint, both 70: (218,250 + 33,200 + 2 × 1,700) / 1.0241 × 0.9972³ = 246,768.14. 2031 (t = 5), single,
    // 71: (109,125 + 16,600 + 2,100) / 1.0241 × 0.9972⁴ = 123,424.82.
    expect(rows[4]!.filing).toBe('mfj')
    expect(rows[5]!.filing).toBe('single')
    const joint2030 = law(2030, MFJ_22_TOP + STD_MFJ + 2 * AGED_MFJ, MFJ_22_TOP_2027 + STD_MFJ_2027 + 2 * AGED_MFJ_2027)
    const single2031 = law(2031, SINGLE_22_TOP + STD_SINGLE + AGED_SINGLE, SINGLE_22_TOP_2027 + STD_SINGLE_2027 + AGED_SINGLE_2027)
    expect([Math.floor(joint2030), Math.floor(single2031)], 'the hand figures above').toEqual([246_768, 123_424])
    expect(rows[4]!.conversion).toBe(Math.floor(joint2030))
    expect(rows[5]!.conversion).toBe(Math.floor(single2031))
    expect(rows[4]!.lineFill).toEqual({ kind: 'bracket-22', target: expect.closeTo(law(2030, MFJ_22_TOP, MFJ_22_TOP_2027), 6) })
    expect(rows[5]!.lineFill).toEqual({ kind: 'bracket-22', target: expect.closeTo(law(2031, SINGLE_22_TOP, SINGLE_22_TOP_2027), 6) })
  })
})

// ===========================================================================
// AE1 and the other arms: a year already over its line converts $0 and the next is sized on its own; the pre-tax cap;
// the marketplace limit; the Medicare lines; a clamped working year; amount plans unchanged; the readers.
// ===========================================================================
describe('gap 6 · AE1: a year already over its line converts $0, and the next year is sized on its own', () => {
  // 2026 spends $260,000 from pre-tax (no ceiling): taxable income about $226,000 is past the 22% top before any
  // conversion. 2027 spends $20,000 from Roth.
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 2_000_000, roth: 500_000 },
    nets: [260_000, 20_000],
    policy: 'bracket-fill',
    config: on(couple(1960, 1960)),
    inputs: { bracketFillCeilings: [Number.POSITIVE_INFINITY, 0] },
  }
  it('2026 converts $0 with its line present on the row; 2027 converts to its own top', () => {
    const { rows, fills } = runWith(s, [line('bracket-22'), line('bracket-22')])
    expect(rows[0]!.conversion).toBe(0)
    expect(rows[0]!.lineFill, 'the line exists in the year, so the row names it').toEqual({ kind: 'bracket-22', target: MFJ_22_TOP })
    expect(settledAt(s, rows, 0, 0).ordinaryTaxableIncome).toBeGreaterThan(MFJ_22_TOP)
    expect(fills[0]?.trials, 'one trial: c = 0 already answers no').toBe(1)
    expect(rows[1]!.conversion).toBeGreaterThan(0)
    const top2027 = law(2027, MFJ_22_TOP, MFJ_22_TOP_2027) // 218,250 / 1.0241 = 213,113.95
    expect(settledAt(s, rows, 1, rows[1]!.conversion).ordinaryTaxableIncome).toBeLessThanOrEqual(top2027)
    expect(settledAt(s, rows, 1, rows[1]!.conversion + 1).ordinaryTaxableIncome).toBeGreaterThan(top2027)
  })
})

describe('gap 6 · the pre-tax cap: a fill that would exceed pre-tax less the year’s RMD converts exactly that', () => {
  // A single filer born 1945 (81 in 2026: an RMD year) with $60,000 of pre-tax filling to the 24% top (about $219,900 of
  // room), and an inherited IRA riding (a 2026-opened ledger the line never converts).
  const h: Household = { startCalendarYear: START, filing: 'single', owner: { birthYear: 1945 } }
  const ledger = {
    ownerBirthYear: 1945,
    ownerDeathYear: 2023,
    heirIndex: 0,
    balance: 100_000,
    openYear: START,
    openYearFigure: 3_496.5,
    takenInOpenYear: 0,
    earlierWithdrawals: [],
    pace: { kind: 'law-minimum' as const },
  }
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 60_000, roth: 300_000 },
    nets: [10_000, 10_000],
    policy: 'bracket-fill',
    config: { taxEnabled: true, rmdEnabled: true, household: h },
    inputs: { bracketFillCeilings: [0, 0], inheritedLedgers: [ledger] },
  }
  it('year 0 converts its opening pre-tax less its RMD, and the inherited ledger is not converted', () => {
    const { rows } = runWith(s, [line('bracket-24'), line('bracket-24')])
    const r0 = rows[0]!
    expect(r0.rmd).toBeGreaterThan(0)
    expect(r0.conversion).toBe(r0.start.pretax - r0.rmd)
    expect(r0.inherited, 'the inherited ledger rides').toBeDefined()
    // The inherited ledger's row is the same as under a run that converts that same amount.
    const amount = runWith(s, [r0.conversion, 0]).rows[0]!
    expect(r0.inherited).toEqual(amount.inherited)
    // Year 1 opens with the float dust the clamp leaves (a few trillionths of a dollar): the cap converts exactly that.
    expect(rows[1]!.conversion, 'nothing left to convert').toBe(rows[1]!.start.pretax - rows[1]!.rmd)
    expect(rows[1]!.conversion).toBeLessThan(1e-6)
  })
})

describe('gap 6 · the marketplace limit: at c* the ACA solve reads under the limit, at c* + $1 over', () => {
  // A couple of 60 (born 1966) priced on the marketplace under the cliff rules, spending from Roth.
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 600_000, roth: 300_000 },
    nets: [40_000, 40_000, 40_000],
    policy: 'bracket-fill',
    config: on(couple(1966, 1966)),
    inputs: {
      healthcareEnabled: true,
      enrolledPremium: [14_000, 14_000, 14_000],
      slcsp: [12_000, 12_000, 12_000],
      bracketFillCeilings: zeros(3),
    },
  }
  it('every year fills to the limit, the solve’s own flag deciding', () => {
    const { rows } = runWith(s, zeros(3).map(() => line('marketplace-limit')))
    rows.forEach((r, t) => {
      expect(r.conversion, `year ${t}`).toBeGreaterThan(0)
      expect(r.lineFill?.kind).toBe('marketplace-limit')
      expect(settledAt(s, rows, t, r.conversion).acaOverLimit, `year ${t} at c*`).toBe(false)
      expect(settledAt(s, rows, t, r.conversion + 1).acaOverLimit, `year ${t} at c* + 1`).toBe(true)
    })
  })
  it('AE2: a year after the younger spouse turns 65 converts $0, its line absent from the row', () => {
    // The owner born 1962 turns 65 in 2027 (on Medicare from then, so the two seed incomes cover its first bills), the
    // younger spouse born 1963 in 2028. 2026 and 2027 are priced on the marketplace (someone is pre-65); from 2028
    // nobody is, so 2028 and 2029 convert $0 and their rows carry no line.
    const late: Scenario = {
      ...s,
      nets: [40_000, 40_000, 40_000, 40_000],
      config: on(couple(1962, 1963)),
      inputs: { ...s.inputs, enrolledPremium: zeros(4).map(() => 14_000), slcsp: zeros(4).map(() => 12_000), irmaaMagiSeed: [90_000, 90_000], bracketFillCeilings: zeros(4) },
    }
    const { rows } = runWith(late, zeros(4).map(() => line('marketplace-limit')))
    expect(rows[0]!.conversion).toBeGreaterThan(0)
    expect(rows[1]!.conversion).toBeGreaterThan(0)
    expect(rows[1]!.lineFill?.kind).toBe('marketplace-limit')
    expect([rows[2]!.conversion, rows[3]!.conversion]).toEqual([0, 0])
    expect([rows[2]!.lineFill, rows[3]!.lineFill]).toEqual([undefined, undefined])
  })
  it('under the enhanced subsidy rules (no limit) the plan runs and converts $0 in every year, no throw', () => {
    const enhanced: Scenario = { ...s, inputs: { ...s.inputs, enhancedSubsidies: true } }
    const { rows } = runWith(enhanced, zeros(3).map(() => line('marketplace-limit')))
    expect(rows.map((r) => r.conversion)).toEqual([0, 0, 0])
    expect(rows.every((r) => r.lineFill === undefined)).toBe(true)
  })
})

describe('the bracket-fill marketplace rail lands at or under the limit in the solve’s own sum, never on float dust over it', () => {
  // A couple of 60 under bracket-fill with a need far past the rail, so the pre-tax draw IS the rail's fill and lands the
  // year's marketplace income on the 2026 limit ($84,600). The closed form K = limit − the committed parts, and the solve
  // re-adds the parts in its own order: with these four-decimal incomes the re-sum came to $84,600 + 1.455e-11, which the
  // raw compare (rightly) reads as over the limit, so the year paid its whole premium (the register's Tier 1 *The
  // bracket-fill order's marketplace-limit rail fills income exactly ON the limit…*). Taxable money at its basis, so the
  // draw after the fill realizes no gain.
  const LIMIT_2026 = 84_600
  const ENROLLED = 30_000
  const scenario = (ss: number, ongoing: number, extra: TaxYearInputs = {}): Scenario => ({
    buckets: { taxable: 300_000, pretax: 2_000_000, roth: 1_000_000 },
    nets: [150_000],
    policy: 'bracket-fill',
    config: on(couple(1966, 1966)),
    inputs: { initialTaxableBasis: 300_000, ssBenefits: [ss], ongoingTaxableGrossUp: [ongoing], healthcareEnabled: true, enrolledPremium: [ENROLLED], slcsp: [28_000], ...extra },
  })
  const keepsTheDiscount = (s: Scenario, label: string) => {
    const { rows, settled } = runWith(s, [0])
    expect(settled[0]!.acaOverLimit, label).toBe(false)
    expect(settled[0]!.acaIncome, label).toBeLessThanOrEqual(LIMIT_2026)
    expect(settled[0]!.acaIncome, `${label}: the fill still reaches the limit`).toBeGreaterThan(LIMIT_2026 - 0.01)
    expect(rows[0]!.premiums.acaNet, `${label}: the year keeps its discount`).toBeLessThan(ENROLLED)
  }
  it('no plan: three four-decimal households whose re-sum landed on the dust keep the discount', () => {
    keepsTheDiscount(scenario(6_069.585, 58_015.565), 'the review’s probe')
    keepsTheDiscount(scenario(7_508.5991, 51_253.2339), 'a sweep’s first')
    keepsTheDiscount(scenario(7_515.9128, 51_344.3512), 'a sweep’s second')
  })
  it('no plan, with a yield: the gain, the tax-free interest and the yield’s ordinary part are summed in the solve’s order', () => {
    // The yield commits an ordinary part, a long-term part and tax-free interest; the rail's frame adds them in a
    // different order from the solve, so a landing judged in the frame's own sum can still be dust over in the solve's.
    const yieldAt = (i: number): TaxYearInputs => {
      const rates = { ordinary: 0.0201 + i * 1e-6, qualified: 0.0059 + i * 3e-7, capitalGainDistributions: 0.0013, taxFree: 0.0007 + i * 1e-7 }
      return { taxableYield: { pool: rates, built: rates } }
    }
    keepsTheDiscount(scenario(7_025.8949, 45_239.4921, yieldAt(277)), 'yield 277')
    keepsTheDiscount(scenario(7_062.4634, 45_695.0786, yieldAt(282)), 'yield 282')
    keepsTheDiscount(scenario(7_091.7182, 46_059.5478, yieldAt(286)), 'yield 286')
  })
  it('U11 round 3: with an inherited IRA, its last-source draw adds no float dust past the limit (no plan, and a line plan)', () => {
    // An inherited IRA (owner born 1945, died 2023, a law-minimum pace): `inheritedSplit` took the general accounts'
    // shortfall from a RE-SUM of the allocation, which left about 2.9e-11 the general accounts could not "cover", drawn
    // as inherited income: the rail's exact landing read one float step over (the engine seat's 2026 and line-plan rows).
    const inherited = (balance: number, figure: number): TaxYearInputs => ({
      inheritedLedgers: [
        { ownerBirthYear: 1945, ownerDeathYear: 2023, heirIndex: 0, balance, openYear: 2026, openYearFigure: figure, takenInOpenYear: 0, earlierWithdrawals: [], pace: { kind: 'law-minimum' }, leftTo: 'other-member' },
      ],
    })
    const withInherited = (ss: number, ongoing: number, balance: number, figure: number): Scenario => {
      const s = scenario(ss, ongoing, inherited(balance, figure))
      return { ...s, buckets: { taxable: 400_000, pretax: 2_000_000, roth: 1_000_000 }, inputs: { ...s.inputs, initialTaxableBasis: 400_000, enrolledPremium: [24_000], slcsp: [22_000] } }
    }
    const noPlan = withInherited(5_834.23, 55_668.61, 235_628.14, 3_522.49)
    const { rows, settled } = runWith(noPlan, [0])
    expect(settled[0]!.acaOverLimit).toBe(false)
    expect(rows[0]!.premiums.acaNet).toBeLessThan(24_000)
    const lined = withInherited(9_796.1, 46_891.26, 229_679.5, 4_060.47)
    const line_ = runWith(lined, [line('marketplace-limit')])
    expect(line_.rows[0]!.conversion).toBeGreaterThan(20_000)
    expect(settledAt(lined, line_.rows, 0, line_.rows[0]!.conversion).acaOverLimit).toBe(false)
  })
  it('a marketplace-limit line plan converts, its c* landing at or under the limit and c* + $1 over it', () => {
    // The dust read c = 0 as over, so the search's first trial answered no and the plan converted $0.
    const s = scenario(6_069.585, 58_015.565)
    const { rows } = runWith(s, [line('marketplace-limit')])
    expect(rows[0]!.conversion).toBeGreaterThan(0)
    expect(settledAt(s, rows, 0, rows[0]!.conversion).acaOverLimit).toBe(false)
    expect(settledAt(s, rows, 0, rows[0]!.conversion + 1).acaOverLimit).toBe(true)
  })
})

describe('the bracket-fill marketplace rail, with the RMD alone over the limit, lets the year spend the RMD’s own cash (the register’s Tier 1 *…gives a $0 draw ceiling when the RMD alone is over the limit…*)', () => {
  // A couple in 2026: an owner of 76 (born 1950) whose $3,000,000 IRA forces an RMD of about $126,600, over the $84,600
  // limit by itself, and a spouse of 60 (born 1966) on the marketplace. The year needs $60,000. The marketplace rail can
  // keep nothing under the limit, but a pre-tax draw up to the RMD adds no income (`max(f, rmd)`), so the need comes
  // from the RMD's own cash, never from taxable savings at a gain or from Roth while the RMD moves to taxable.
  it('the need is drawn from the RMD, none from taxable savings or Roth', () => {
    const s: Scenario = {
      buckets: { taxable: 500_000, pretax: 3_000_000, roth: 500_000 },
      nets: [60_000],
      policy: 'bracket-fill',
      config: { taxEnabled: true, rmdEnabled: true, household: couple(1950, 1966) },
      inputs: { initialTaxableBasis: 250_000, ssBenefits: [0], healthcareEnabled: true, enrolledPremium: [24_000], slcsp: [22_000], irmaaMagiSeed: [130_000, 130_000] },
    }
    const r = runWith(s, [0]).rows[0]!
    expect(r.rmd, 'premise: the RMD alone is past the 2026 limit').toBeGreaterThan(84_600)
    expect(r.draw.taxable).toBe(0)
    expect(r.draw.roth).toBe(0)
    expect(r.draw.pretax).toBeGreaterThan(60_000) // the need and its tax
    expect(r.draw.pretax).toBeLessThanOrEqual(r.rmd)
    expect(r.rmdToTaxable).toBeCloseTo(r.rmd - r.draw.pretax, 6)
  })
})

describe('the bracket-fill rails count the gain the taxable draw after the fill realizes (the register’s Tier 1 *The bracket-fill order’s Medicare rail lands over its own line…*)', () => {
  // Under bracket-fill the pre-tax draw fills to a rail sized on the year's committed income, and the rest of the need
  // comes from the taxable account. That draw realizes a gain, and the gain lifts the year's income past the very line
  // the fill stopped at: the marketplace year loses its whole discount, the Medicare year pays the step, the bracket
  // year's Social Security torpedo carries it over the edge. Each arm's taxable account sits under its basis's value, so
  // the draw after the fill realizes a gain (a premise each arm checks on the row).
  const LIMIT_2026 = 84_600
  const ENROLLED = 30_000
  /** A couple of 60 on the marketplace in 2026 (no RMD, no Medicare), a taxable account at `basisShare` of its value. */
  const marketplace = (net: number, ss: number, ongoing: number, basisShare: number): Scenario => ({
    buckets: { taxable: 300_000, pretax: 2_000_000, roth: 1_000_000 },
    nets: [net],
    policy: 'bracket-fill',
    config: on(couple(1966, 1966)),
    inputs: { initialTaxableBasis: 300_000 * basisShare, ssBenefits: [ss], ongoingTaxableGrossUp: [ongoing], healthcareEnabled: true, enrolledPremium: [ENROLLED], slcsp: [28_000] },
  })
  const drewTaxableAtAGain = (r: LedgerLoopRow, label: string): void => {
    expect(r.draw.taxable, `${label}: premise, the year draws taxable money after the fill`).toBeGreaterThan(1_000)
  }

  it('the marketplace rail: the year keeps its discount, its income filled to the limit (to the cent) with the gain counted', () => {
    // $80,000 of need, $64,000 of committed income (in the 12% band, so the marketplace rail binds before the bracket
    // edge), the taxable account at 80% basis (a 20% gain share). The closed form fills pre-tax to $20,600, and the
    // taxable draw for the rest realized a gain that carried the year past the limit.
    const s = marketplace(80_000, 6_000, 58_000, 0.8)
    const { rows, settled } = runWith(s, [0])
    drewTaxableAtAGain(rows[0]!, 'marketplace')
    expect(settled[0]!.acaOverLimit).toBe(false)
    expect(settled[0]!.acaIncome).toBeLessThanOrEqual(LIMIT_2026)
    expect(settled[0]!.acaIncome, 'the fill still reaches the limit').toBeGreaterThan(LIMIT_2026 - 0.02)
    expect(rows[0]!.premiums.acaNet, 'the year keeps its discount').toBeLessThan(ENROLLED)
  })

  it('the marketplace rail: where even the RMD’s fill (here $0) leaves the gain over the limit, nothing discretionary fits, so the ceiling is the RMD', () => {
    // A 40% gain share and $120,000 of need: the taxable draw alone realizes more than the room, at any fill.
    const s = marketplace(120_000, 6_000, 58_000, 0.6)
    const { rows, settled } = runWith(s, [0])
    expect(settled[0]!.acaOverLimit, 'premise: the year is over the limit at any fill').toBe(true)
    expect(rows[0]!.draw.pretax, 'the committed-over rule: the RMD’s free fill, $0 at 60').toBe(0)
  })

  it('a marketplace-limit line plan fills to the limit: c* lands at or under it within the $3 grain, c* + $1 over (the entry’s K1)', () => {
    const s = marketplace(80_000, 6_000, 58_000, 0.8)
    const { rows } = runWith(s, [line('marketplace-limit')])
    const at = settledAt(s, rows, 0, rows[0]!.conversion)
    expect(at.acaOverLimit).toBe(false)
    expect(at.acaIncome, 'the search fills to the limit, never stopping short by the gain').toBeGreaterThan(LIMIT_2026 - 3)
    expect(settledAt(s, rows, 0, rows[0]!.conversion + 1).acaOverLimit).toBe(true)
  })

  /** A couple of 66 (born 1960), healthcare on, three years so 2026's income is billed in 2028: a $150,000 pension and
   *  $60,000 of Social Security put committed income in the 22% band, under the first Medicare line, where the Medicare
   *  rail binds before the bracket edge. */
  const medicare = (net: number, basisShare: number): Scenario => ({
    buckets: { taxable: 600_000, pretax: 2_500_000, roth: 400_000 },
    nets: [net, net, net],
    policy: 'bracket-fill',
    config: on(couple(1960, 1960)),
    inputs: {
      initialTaxableBasis: 600_000 * basisShare,
      ssBenefits: [60_000, 60_000, 60_000],
      ongoingTaxableGrossUp: [150_000, 150_000, 150_000],
      healthcareEnabled: true,
      irmaaMagiSeed: [150_000, 150_000],
    },
  })
  const aim2026 = (tier: number) => medicareTierAim(irmaaScheduleAsCompared(irmaa.value, 2026, 0), tier, 'mfj')

  it('the Medicare rail: the year’s recorded income lands at or under the first line’s aim (to the cent), the gain counted', () => {
    const s = medicare(40_000, 0.9)
    const { rows, settled } = runWith(s, [0, 0, 0])
    drewTaxableAtAGain(rows[0]!, 'medicare')
    expect(settled[0]!.irmaaIncome).toBeLessThanOrEqual(aim2026(0))
    expect(settled[0]!.irmaaIncome, 'the fill still reaches the aim').toBeGreaterThan(aim2026(0) - 0.02)
  })

  it('the Medicare rail: where even the RMD’s fill carries the year past the first line, it aims at the next line, as for committed income past a line, so the fill runs on to the next rail that binds', () => {
    // $55,000 of need at a 50% basis: the taxable draw alone (the fill at the RMD, $0 at 66) realizes enough gain to put
    // the year over the first line, so the first step is paid at any fill. The Medicare rail moves to the second line's
    // aim ($282,000), and the fill runs on until the 22% top ($211,400 of ordinary taxable income) binds first; aimed at
    // the first line, it stopped about $22,900 short of that top with the year over the first line all the same.
    const s = medicare(55_000, 0.5)
    const { rows, settled } = runWith(s, [0, 0, 0])
    drewTaxableAtAGain(rows[0]!, 'medicare, past the first line')
    const firstLine = medicareLineValue('medicare-1', irmaaScheduleAsCompared(irmaa.value, 2026, 0), 'mfj')
    expect(settled[0]!.irmaaIncome, 'premise: over the first line').toBeGreaterThan(firstLine)
    expect(settled[0]!.irmaaIncome).toBeLessThanOrEqual(aim2026(1))
    expect(settled[0]!.ordinaryTaxableIncome).toBeLessThanOrEqual(MFJ_22_TOP)
    expect(settled[0]!.ordinaryTaxableIncome, 'filled to the 22% top, the rail that binds once the Medicare rail moves up').toBeGreaterThan(MFJ_22_TOP - 0.02)
  })

  it('the bracket-edge rail: the gain’s lift to taxable Social Security never carries ordinary taxable income past the edge the fill stopped at', () => {
    // A couple of 66 with $40,000 of Social Security and nothing else committed: the next edge above the baseline is the
    // 10% top ($24,800), and the gain the taxable draw realizes raises §86's provisional income, so more of the benefit
    // is taxed than the fill allowed for.
    const s: Scenario = {
      buckets: { taxable: 400_000, pretax: 1_500_000, roth: 300_000 },
      nets: [60_000],
      policy: 'bracket-fill',
      config: on(couple(1960, 1960)),
      inputs: { initialTaxableBasis: 200_000, ssBenefits: [40_000] },
    }
    const { rows, settled } = runWith(s, [0])
    drewTaxableAtAGain(rows[0]!, 'bracket edge')
    expect(settled[0]!.ordinaryTaxableIncome).toBeLessThanOrEqual(MFJ_10_TOP)
    expect(settled[0]!.ordinaryTaxableIncome, 'the fill still reaches the edge').toBeGreaterThan(MFJ_10_TOP - 0.02)
  })
})

describe('gap 6 · a Medicare line: income year 2030 lands at or under its aim (the line already printed, U5), under the line its bill reads; a year billed past the horizon converts $0', () => {
  // A couple of 66 (born 1960), healthcare on, seven years (2026 to 2032): income years 2026 to 2030 are billed inside
  // the horizon (bill year t + 2 ≤ 6), 2031 and 2032 are not.
  const H = 7
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 2_500_000, roth: 400_000 },
    nets: zeros(H).map(() => 30_000),
    policy: 'bracket-fill',
    config: on(couple(1960, 1960)),
    inputs: { healthcareEnabled: true, irmaaMagiSeed: [120_000, 120_000], bracketFillCeilings: zeros(H) },
  }
  it('fills to the first line’s aim in each billed year, its recorded income at or under the aim and one dollar more over it', () => {
    const { rows } = runWith(s, zeros(H).map(() => line('medicare-1')))
    const schedule = irmaaScheduleAsCompared(irmaa.value, 2030, 0)
    const line2030 = medicareLineValue('medicare-1', schedule, 'mfj')
    // Bill 2031's joint line over 2030's level: 2 × $124,000 ÷ 1.0241⁴, counted by hand in magiLandscape.test's far-year
    // fixture; the line its income meets (bill 2032) sits above it.
    const aim2030 = medicareTierAim(schedule, 0, 'mfj')
    expect(aim2030).toBeCloseTo(225_466.6, 1)
    expect(aim2030).toBeLessThan(line2030)
    expect(rows[4]!.lineFill).toEqual({ kind: 'medicare-1', target: aim2030 })
    expect(settledAt(s, rows, 4, rows[4]!.conversion).irmaaIncome).toBeLessThanOrEqual(aim2030)
    expect(settledAt(s, rows, 4, rows[4]!.conversion + 1).irmaaIncome).toBeGreaterThan(aim2030)
    for (const t of [0, 1, 2, 3, 4]) expect(rows[t]!.conversion, `billed year ${t}`).toBeGreaterThan(0)
    expect([rows[5]!.conversion, rows[6]!.conversion], 'bills past the horizon').toEqual([0, 0])
    expect([rows[5]!.lineFill, rows[6]!.lineFill]).toEqual([undefined, undefined])
  })
  it('with healthcare off the Medicare line runs and converts $0 in every year, no throw', () => {
    const off: Scenario = { ...s, inputs: { bracketFillCeilings: zeros(H) } }
    const { rows } = runWith(off, zeros(H).map(() => line('medicare-1')))
    expect(rows.every((r) => r.conversion === 0 && r.lineFill === undefined)).toBe(true)
  })
})

describe('gap 6 · a clamped working year filling to the 22% top counts the pay and the investment income as ordinary', () => {
  // A 60-year-old couple's clamped working year: $90,000 of pay (B) and $10,000 of entered investment income (I).
  const s: Scenario = {
    buckets: { taxable: 0, pretax: 800_000, roth: 300_000 },
    nets: [0],
    policy: 'bracket-fill',
    config: on(couple(1966, 1966)),
    inputs: {
      contributions: [],
      bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: 90_000, investmentIncome: 10_000, ordinaryBaseInvestment: 0 }],
      bracketFillCeilings: [0],
    },
  }
  it('the conversion plus B plus I fills the joint 22% top above the joint deduction (no Social Security, nobody 65)', () => {
    const { rows } = runWith(s, [line('bracket-22')])
    // The portfolio's draw is from Roth, so the return's ordinary taxable income is c + 90,000 + 10,000 − 32,200.
    expect(rows[0]!.conversion).toBe(MFJ_22_TOP + STD_MFJ - 100_000)
    // The probe's bracket income is the search's figure (pay and I in); its ordinary taxable income is the portfolio's own.
    const at = settledAt(s, rows, 0, rows[0]!.conversion)
    expect(at.bracketIncome).toBe(MFJ_22_TOP)
    expect(at.ordinaryTaxableIncome).toBe(MFJ_22_TOP - 100_000)
    expect(settledAt(s, rows, 0, rows[0]!.conversion + 1).bracketIncome).toBe(MFJ_22_TOP + 1)
    // U6 (R11): the row records the same figure, the pay and I counted ($100,000 above the portfolio's own $111,400).
    expect(rows[0]!.bracketIncome).toBe(MFJ_22_TOP)
  })
})

describe('gap 6 · amount plans and the readers', () => {
  const s: Scenario = {
    buckets: { taxable: 50_000, pretax: 900_000, roth: 200_000 },
    nets: [45_000, 45_000, 45_000],
    policy: 'proportional',
    config: on(couple(1958, 1960)),
    inputs: { initialTaxableBasis: 40_000, ssBenefits: [30_000, 30_000, 30_000] },
  }
  it('an amount plan’s rows carry no line field and no search runs', () => {
    const { rows, fills } = runWith(s, [25_000, 0, 10_000])
    expect(rows.map((r) => r.conversion)).toEqual([25_000, 0, 10_000])
    expect(rows.every((r) => !('lineFill' in r))).toBe(true)
    expect(fills).toEqual([])
  })
  it('a line target reads as converting; an amount converts only above $0', () => {
    expect(conversionRequested({ line: 'bracket-12' })).toBe(true)
    expect(conversionRequested(1)).toBe(true)
    expect(conversionRequested(0)).toBe(false)
    expect(conversionRequested(undefined)).toBe(false)
  })
  it('the boundary refuses a malformed entry or a line outside the closed list, and only those', () => {
    expect(conversionEntryWellFormed({ line: 'bracket-22' })).toBe(true)
    expect(conversionEntryWellFormed(0)).toBe(true)
    for (const bad of [{ line: 'bracket-15' }, { line: 'bracket-22', amount: 5 }, {}, null, 'bracket-22', -1, Number.NaN, [{ line: 'bracket-22' }]])
      expect(conversionEntryWellFormed(bad), JSON.stringify(bad)).toBe(false)
    const bogus = [{ line: 'bracket-15' }] as unknown as ConversionEntry[]
    expect(() => runWith(s, bogus)).toThrow(/conversions/)
  })
})
