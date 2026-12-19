/**
 * The ask-for-Medicare-extras unit — the F3 engine-channel DND-012 battery (council-ratified
 * 2026-07-11, wf_efc6ece2-675). Extras (each person's own combined Part D / Medigap / MA
 * monthly premium) fund as a per-person HETEROGENEOUS vector: every Medicare-priced year adds
 * `Σ over {living ∩ enrolled} of extras[idx] × 12`, ending at each death — NEVER
 * `enrolledCount × average` (count×avg reproduces the exact optimistic survivor under-charge
 * per-person pricing exists to kill: it passes symmetric couples and hides in aggregate).
 *
 * DND-012 discipline: every expected number is HAND-DERIVED by independent arithmetic (shown
 * in the comment — per-person premium × 12 × the living∩enrolled years, plus the base
 * count × BASE × 12 read symbolically off the constant); never the engine validating itself.
 *
 * THE PLANTED-MUTANT RECORD (insights 080/081 — a witness never SEEN red proves nothing):
 * the count×avg mutant (taxOverlay's extras Σ replaced by
 * `regime.medicareEnrolledCount × (Σ extras / people) × 12`) was PLANTED and BOTH asymmetric
 * arms below went RED (the survivor-years extras read the averaged 1200 ≠ the per-person
 * 2400/0), then the mutant was REVERTED — recorded in the unit's ship notes.
 */
import { describe, it, expect } from 'vitest'
import {
  runTaxAwareDecumulation,
  type HealthYearSink,
  type HouseholdYear,
  type TaxOverlayConfig,
  type Household,
} from '@engine/taxOverlay'
import { validateParams } from '@engine/simulate'
import { type AccountBuckets } from '@engine/sequencing'
import { partB2026, medicareCostTrend } from '@engine/constants'
import type { MarketAssumptions, PersonInputs, SimulationParams } from '@shared/model'

// ---------------------------------------------------------------------------
// Canonical figures — READ from the constants (never re-typed; the copyGuard).
// ---------------------------------------------------------------------------
const BASE = partB2026.value.standardPremiumMonthly // base Part B / person / month (the 2026 anchor)
const TREND = medicareCostTrend.value // the sourced Part B cost-trend table (V.E2, deflated horizon-matched)

const STOCK_W = 0.5
const zeros = (n: number) => Array.from({ length: n }, () => 0)
/** The hand oracle for the ANCHOR-year BASE bill: `count × BASE × 12` (no surcharge — every fixture
 *  below keeps IRMAA-MAGI far under the first MFJ/single tier, seeds and history alike). Valid ONLY
 *  at the 2026 anchor (sim year 0); later years trend — see {@link baseAnnualAt}. */
const baseAnnual = (count: number) => count * BASE * 12
/**
 * The REAL (anchor-dollar) monthly base Part B for a CALENDAR year — the Medicare-cost-trend unit's
 * documented horizon-matched deflation applied BY HAND off the sourced constant (DND-012: never
 * `buildPartBPricingSchedule`). The anchor (and any earlier year) clamps to `BASE`; a table year is
 * its nominal V.E2 premium ÷ (1 + cpiNearTermAvg)^(year − anchor), the deflator accumulated
 * iteratively so it matches the engine's cumulative product byte-for-byte (so the `toEqual` pins
 * below stay exact). Every dated figure is READ off the constant (the nominals + the CPI) — no
 * premium literal is re-typed (the copyGuard). Fixtures here stay inside the table window (≤ 2035).
 */
const baseRealMonthly = (calendarYear: number): number => {
  if (calendarYear <= TREND.anchorYear) return BASE
  const row = TREND.premiums[calendarYear - TREND.anchorYear - 1]
  if (row === undefined) throw new Error(`baseRealMonthly: ${calendarYear} is beyond the trend table edge`)
  let deflator = 1
  for (let y = TREND.anchorYear + 1; y <= calendarYear; y++) deflator *= 1 + TREND.cpiNearTermAvg
  return row.nominalMonthly / deflator
}
/** The trended base bill for `count` enrolled at a CALENDAR year (sim year t ⇒ 2026 + t): the
 *  per-YEAR analog of {@link baseAnnual}. Surcharge-free — every fixture keeps IRMAA-MAGI far
 *  sub-tier — so the whole Medicare base is `count × baseReal(y) × 12`. */
const baseAnnualAt = (count: number, calendarYear: number) => count * baseRealMonthly(calendarYear) * 12

const freshSink = (): HealthYearSink => ({
  acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [],
  acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
})

// ===========================================================================
// GOLDEN 1 — THE ASYMMETRIC SURVIVOR (the spec's F3 ship gate). One spouse $0,
// one $200/mo; the LOW-COST spouse dies first → the survivor is STILL charged
// their FULL $200 × 12 in every survivor year. Then the SWAPPED ordering (the
// HIGH-COST spouse dies first) → survivor extras $0. A count×avg engine cannot
// tell the two orderings apart (both average $100/mo) — the strict inequality
// between the two runs is the mutant-killing witness.
//
// HAND DERIVATION (4-year horizon, owner dies after year 1 ⇒ years {0,1} both
// alive+enrolled, years {2,3} survivor only; MAGI far sub-tier ⇒ base only):
//   base   = (2+2+1+1) × BASE × 12 = 6 × BASE × 12
//   extras (owner $0, spouse $200; owner dies):   (0+200)×12 ×2yr + 200×12 ×2yr = 9_600
//   extras (owner $200, spouse $0; owner dies):   (200+0)×12 ×2yr +   0×12 ×2yr = 4_800
//   count×avg would charge BOTH orderings: 2×100×12 ×2yr + 1×100×12 ×2yr        = 7_200 (WRONG)
// ===========================================================================
/** Table V.E2's drug-plan premium, 2026 to 2035, and Medicare's cost sharing (1.7% a year over prices to 2035, then 2.3%): how far
 *  the typical extras have outgrown prices by `year`, worked by hand, the drug plan being $38.99 of the $243.99. */
const PART_D_PRINTED = [38.99, 41.33, 43.81, 46.44, 68.93, 71.27, 71.59, 74.01, 75.48, 77.81]
const extrasGrowthByHand = (year: number): number => {
  const n = year - 2026
  const toEdge = Math.min(n, 9)
  const drugPlan = (PART_D_PRINTED[toEdge]! / 38.99 / 1.0241 ** toEdge) * 1.017 ** (n - toEdge)
  return (38.99 * drugPlan + 205 * 1.017 ** toEdge * 1.023 ** (n - toEdge)) / 243.99
}

describe('medicare extras — the asymmetric survivor golden (per-person vector, never count×avg)', () => {
  const household: Household = {
    startCalendarYear: 2026,
    filing: 'mfj',
    owner: { birthYear: 1959 }, // 67 at 2026 — enrolled from t=0
    spouse: { birthYear: 1959 },
  }
  const owner = household.owner
  const spouse = household.spouse!
  // Owner dies after year 1 — SAME refs as the household (reference identity is the
  // living-set contract; a stranger ref is rejected loudly).
  const stream: HouseholdYear[] = [
    { living: [owner, spouse] },
    { living: [owner, spouse] },
    { living: [spouse] },
    { living: [spouse] },
  ]
  const POOL: AccountBuckets = { taxable: 0, pretax: 2_000_000, roth: 0 } // never depletes
  const CFG: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household }
  const YEARS = 4
  const run = (extras: readonly number[]) => {
    const sink = freshSink()
    const res = runTaxAwareDecumulation(
      POOL, zeros(YEARS), zeros(YEARS), [40_000, 40_000, 40_000, 40_000], STOCK_W,
      'pre-tax-first', CFG,
      {
        healthcareEnabled: true,
        irmaaMagiSeed: [60_000, 60_000], // sub-tier both pre-sim years; history MAGI ≈ the
        // grossed-up 40k draw — far under every threshold, so the bill is base-only throughout
        householdYears: stream,
        medicareExtrasMonthly: extras,
        healthOut: sink,
      },
    )
    return { res, sink }
  }

  it('the survivor keeps their FULL premium when the $0 spouse dies first (extras [0, 200] — owner dies)', () => {
    const { res, sink } = run([0, 200])
    // Per-year extras, hand-derived: both-alive years charge the spouse's 200×12; the
    // survivor years STILL charge 200×12 — the dead $0 spouse's slot simply leaves the Σ.
    // Each year's charge is grown to that year (2026 to 2029), by hand.
    const extras = [2026, 2027, 2028, 2029].map((y) => 2_400 * extrasGrowthByHand(y))
    sink.medicareExtras!.forEach((x, t) => expect(x, `year ${t}`).toBeCloseTo(extras[t]!, 6))
    // The base line is now per-YEAR trended (V.E2 deflated) — 2026 at the anchor, then 2027/2028/2029
    // stepping up — with counts 2/2/1/1 as the owner dies after year 1; extras never leaked into it
    // (the split stays exact — extras are the SEPARATE sink line, on their own growth).
    const base = [baseAnnualAt(2, 2026), baseAnnualAt(2, 2027), baseAnnualAt(1, 2028), baseAnnualAt(1, 2029)]
    expect(sink.medicareBase).toEqual(base)
    // The lifetime Medicare total = the trended base sum + the four grown extras.
    expect(res.totalMedicareCostReal).toBeCloseTo([...base, ...extras].reduce((a, b) => a + b, 0), 6)
  })

  it('the survivor pays NOTHING when the $200 spouse dies first (extras [200, 0] — owner dies): the orderings genuinely differ', () => {
    const { res: high, sink } = run([200, 0])
    ;[2_400, 2_400 * extrasGrowthByHand(2027), 0, 0].forEach((x, t) => expect(sink.medicareExtras![t], `year ${t}`).toBeCloseTo(x, 6))
    // Same counts (2/2/1/1 — owner dies after year 1) ⇒ the SAME trended base sum as the swapped
    // ordering; the high-cost owner dying leaves the survivor with 0 extras (two years' worth in all).
    const baseSum =
      baseAnnualAt(2, 2026) + baseAnnualAt(2, 2027) + baseAnnualAt(1, 2028) + baseAnnualAt(1, 2029)
    expect(high.totalMedicareCostReal).toBeCloseTo(baseSum + 2_400 + 2_400 * extrasGrowthByHand(2027), 6)
    // THE MUTANT KILLER: count×avg charges both orderings identically (avg 100/mo hides WHO
    // died). The per-person vector makes them differ by exactly the survivor-years' premium gap —
    // the base is byte-identical across the two runs (same counts), so it cancels cleanly.
    const { res: low } = run([0, 200])
    expect(low.totalMedicareCostReal - high.totalMedicareCostReal).toBeCloseTo(2_400 * (extrasGrowthByHand(2028) + extrasGrowthByHand(2029)), 6)
  })
})

// ===========================================================================
// GOLDEN 2 — REDUCE-TO-SPINE / the superset property (F3): an ABSENT vector and
// an ALL-ZERO vector are BYTE-IDENTICAL to each other on every surface (the
// shipped Medicare goldens re-pass unchanged because extras-off adds Σ 0).
// ===========================================================================
describe('medicare extras — absent ≡ all-zero, byte-identical (reduce-to-spine superset)', () => {
  it('terminal, lifetime Medicare, tax, and the per-year sink are exactly equal', () => {
    const POST67: TaxOverlayConfig = {
      taxEnabled: true, rmdEnabled: false,
      household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1959 }, spouse: { birthYear: 1959 } },
    }
    const POOL: AccountBuckets = { taxable: 0, pretax: 2_000_000, roth: 0 }
    const base = { healthcareEnabled: true, irmaaMagiSeed: [60_000, 60_000] } as const
    const sinkA = freshSink()
    const sinkB = freshSink()
    const absent = runTaxAwareDecumulation(POOL, zeros(3), zeros(3), [40_000, 40_000, 40_000], STOCK_W,
      'pre-tax-first', POST67, { ...base, healthOut: sinkA })
    const allZero = runTaxAwareDecumulation(POOL, zeros(3), zeros(3), [40_000, 40_000, 40_000], STOCK_W,
      'pre-tax-first', POST67, { ...base, medicareExtrasMonthly: [0, 0], healthOut: sinkB })
    expect(allZero.terminalReal).toBe(absent.terminalReal) // exact — never toBeCloseTo
    expect(allZero.totalMedicareCostReal).toBe(absent.totalMedicareCostReal)
    expect(allZero.totalTaxPaidReal).toBe(absent.totalTaxPaidReal)
    expect(sinkB.medicareBase).toEqual(sinkA.medicareBase)
    expect(sinkB.medicareExtras).toEqual([0, 0, 0])
  })
})

// ===========================================================================
// GOLDEN 3 — THE ENROLLMENT-ONSET CROSSING (insight 014: test the crossing year,
// not just static positions). Spouse 63 at t=0 crosses 65 at EXACTLY t=2 (the
// biological default onset) — her $250/mo joins the Σ at t=2, not t=1, not t=3.
//
// HAND DERIVATION (4 years, extras [150, 250], both alive throughout):
//   enrolled sets: {owner} @ t=0,1 → 150×12 = 1_800 ; {owner,spouse} @ t=2,3 → 400×12 = 4_800
//   base: 1×BASE×12 @ t=0,1 ; 2×BASE×12 @ t=2,3
// ===========================================================================
describe('medicare extras — the 65-crossing charges the joiner from EXACTLY their onset year', () => {
  it('extras step 1_800 → 4_800 at t=2 (spouse 63→65), the base stepping with it', () => {
    const household: Household = {
      startCalendarYear: 2026,
      filing: 'mfj',
      owner: { birthYear: 1959 }, // 67 — enrolled from t=0
      spouse: { birthYear: 1963 }, // 63 — crosses 65 at t=2
    }
    const CFG: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household }
    const sink = freshSink()
    const res = runTaxAwareDecumulation(
      { taxable: 0, pretax: 2_000_000, roth: 0 }, zeros(4), zeros(4),
      [40_000, 40_000, 40_000, 40_000], STOCK_W, 'pre-tax-first', CFG,
      {
        healthcareEnabled: true,
        irmaaMagiSeed: [60_000, 60_000],
        medicareExtrasMonthly: [150, 250],
        healthOut: sink,
      },
    )
    const extras = [1_800, 1_800, 4_800, 4_800].map((x, t) => x * extrasGrowthByHand(2026 + t))
    sink.medicareExtras!.forEach((x, t) => expect(x, `year ${t}`).toBeCloseTo(extras[t]!, 6))
    // The base steps with the count (1 owner @ t=0,1 → 2 once the spouse joins at t=2) AND trends
    // with the year (2026 anchor → 2027/2028/2029): baseReal(y) rises even as the count doubles.
    const base = [baseAnnualAt(1, 2026), baseAnnualAt(1, 2027), baseAnnualAt(2, 2028), baseAnnualAt(2, 2029)]
    expect(sink.medicareBase).toEqual(base)
    // Lifetime hand total: the per-YEAR trended base sum + the four grown extras.
    expect(res.totalMedicareCostReal).toBeCloseTo([...base, ...extras].reduce((a, b) => a + b, 0), 6)
  })
})

// ===========================================================================
// GOLDEN 4 — THE HSA EXCLUSION (Pub 969: Medigap is NOT a qualified premium).
// Extras join the funding need but must NEVER widen the HSA qualified cap —
// the cap stays oopMedical + (base + surcharge) exactly, extras or no extras.
// ===========================================================================
describe('medicare extras — excluded from the HSA qualified-spend cap (Pub 969)', () => {
  it('the cap is oopMedical + base Medicare only; extras ride the funding need, not the cap', () => {
    const OOP = 10_000
    const POST67: TaxOverlayConfig = {
      taxEnabled: true, rmdEnabled: false,
      household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1959 }, spouse: { birthYear: 1959 } },
    }
    const run = (extras?: readonly number[]) =>
      runTaxAwareDecumulation(
        { taxable: 0, pretax: 1_000_000, roth: 0, hsa: 100_000 }, zeros(1), zeros(1),
        [40_000], STOCK_W, 'pre-tax-first', POST67,
        {
          healthcareEnabled: true, irmaaMagiSeed: [60_000, 60_000],
          oopMedical: [OOP], hsaOwnerIndex: 0,
          ...(extras ? { medicareExtrasMonthly: extras } : {}),
        },
      )
    const withExtras = run([100, 100])
    const without = run()
    // The qualified cap is IDENTICAL with and without extras (base-only bill: 2×BASE×12).
    expect(withExtras.totalQualifiedHsaSpendReal).toBe(without.totalQualifiedHsaSpendReal)
    expect(withExtras.totalQualifiedHsaSpendReal).toBeCloseTo(OOP + baseAnnual(2), 6)
    // The extras still charged in full on the lifetime surface: + (100+100)×12.
    expect(withExtras.totalMedicareCostReal - without.totalMedicareCostReal).toBeCloseTo(2_400, 6)
    // And the HSA paid only the qualified set — its balance is byte-identical across the runs.
    expect(withExtras.finalBuckets.hsa).toBe(without.finalBuckets.hsa)
  })
})

// ===========================================================================
// GOLDEN 5 — the validateParams gates (the R19 calm-refusal layer).
// ===========================================================================
describe('medicare extras — validateParams gates the vector like its per-person siblings', () => {
  const P67: PersonInputs = {
    sex: 'male', currentAge: 67, birthYear: 1959, retirementAge: 65,
    earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70,
  }
  const market: MarketAssumptions = {
    stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 },
    inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0,
    space: 'simple', returnsAreReal: true,
  }
  const params = (extras: readonly number[] | undefined): SimulationParams => ({
    initialPortfolio: 1_000_000,
    annualSpendingReal: 40_000,
    stockWeight: STOCK_W,
    people: [P67, { ...P67, sex: 'female' }],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market,
    paths: 4,
    maxHorizonYears: 5,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026,
      buckets: { taxable: 0, pretax: 1_000_000, roth: 0 },
      filing: 'mfj',
      healthcareEnabled: true,
      irmaaMagiSeed: [60_000, 60_000],
      ...(extras !== undefined ? { medicareExtrasMonthly: extras } : {}),
    },
  })

  it('accepts a valid per-person vector (incl. all-zero) and the absent field', () => {
    expect(validateParams(params(undefined))).toBeNull()
    expect(validateParams(params([0, 0]))).toBeNull()
    expect(validateParams(params([150, 250]))).toBeNull()
  })
  it('rejects a NEGATIVE entry (the insight-046 netted-away optimistic class)', () => {
    expect(validateParams(params([-1, 200]))).toBe('overlay medicareExtrasMonthly invalid')
  })
  it('rejects a NaN entry (a silently un-priced member — insight 010)', () => {
    expect(validateParams(params([Number.NaN, 200]))).toBe('overlay medicareExtrasMonthly invalid')
  })
  it('rejects a length mismatch (a short vector would silently $0 the missing member)', () => {
    expect(validateParams(params([200]))).toBe('overlay medicareExtrasMonthly length must match people')
  })
})

// ===========================================================================
// The OVERLAY's own direct-caller length backstop (the extras ultramode fold,
// 2026-07-12): `.every` skips holes, so a SHORT vector passes the finiteness
// backstop while its consumer indexes past the end — silently $0-ing the
// missing member (cost-understating). validateParams gates production callers
// above; this is the fail-loud second layer the onset/pretax siblings carry.
// This arm IS the planted-fail witness: delete the guard and the run succeeds
// silently, going red here.
// ===========================================================================
describe('medicare extras — the overlay direct-caller length backstop', () => {
  it('a SHORT vector on a 2-person household throws up-front, never a silent under-charge', () => {
    const household: Household = {
      startCalendarYear: 2026,
      filing: 'mfj',
      owner: { birthYear: 1959 },
      spouse: { birthYear: 1959 },
    }
    const stream: HouseholdYear[] = [{ living: [household.owner, household.spouse!] }]
    expect(() =>
      runTaxAwareDecumulation(
        { taxable: 0, pretax: 2_000_000, roth: 0 }, zeros(1), zeros(1), [40_000], STOCK_W,
        'pre-tax-first', { taxEnabled: true, rmdEnabled: false, household },
        {
          healthcareEnabled: true,
          irmaaMagiSeed: [60_000, 60_000],
          householdYears: stream,
          medicareExtrasMonthly: [200], // one entry, two people — the missing member's slot
        },
      ),
    ).toThrow(/medicareExtrasMonthly has 1 entries but the household has 2 people/)
  })
})
