/**
 * P3·U11 — the per-year healthcare readout emission, end to end:
 *   - simulate-level: the opt-in observe-only contract (byte-identity + presence companions,
 *     the healthcareEnabled domain gate, the over-cliff fraction, the lifetime Σ pair).
 *   - overlay-level: the healthOut sink's funded-years alignment, and the TWO survivor
 *     crossing-year fixtures insight 014 mandates — the ACA cliff relocates AT the death year
 *     (current-year clock: fplForHousehold(2) → (1)), while the single-filing IRMAA table
 *     first bites exactly `magiLookbackYears` AFTER the death (the lagged clock) even as the
 *     base Part B count halves immediately. Static both-alive / survivor-forever fixtures
 *     cannot see either relocation — only the crossing year can.
 *
 * Expected figures are hand-derived from the published constants (DND 012): FPL 15,650 +
 * 5,500 ⇒ cliff 84,600 (couple) / 62,600 (survivor); the flat 9.96% top band ⇒ PTC at MAGI
 * 70,000 = 12,000 − 6,972 = 5,028 ⇒ net premium 9,972. Tier positions/surcharges are READ
 * from the canonical table (the single-source gate).
 */
import { describe, it, expect } from 'vitest'
import { buildDraws, buildHealthReadout, simulate, steadyFuture, type SimOutput } from '../simulate'
import { withinCopayHelp } from '../healthOverlay'
import { runTaxAwareDecumulation, type HealthYearSink, type TaxOverlayConfig } from '../taxOverlay'
import { irmaa, medicareCostTrend, partB2026 } from '@engine/constants'
import { validationMarket } from '@engine/reference/methodology'
import type { OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

const MALE_60: PersonInputs = {
  sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 60,
  earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70,
}
const FEMALE_60: PersonInputs = { ...MALE_60, sex: 'female' }

const MALE_66: PersonInputs = {
  sex: 'male', currentAge: 66, birthYear: 1960, retirementAge: 65,
  earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70,
}
const FEMALE_66: PersonInputs = { ...MALE_66, sex: 'female' }

const flatN = (len: number, val: number): number[] => Array.from({ length: len }, () => val)

const dist = (o: SimOutput) => {
  if (o.indeterminate) throw new Error(`unexpected indeterminate: ${o.reason}`)
  if (o.infeasible) throw new Error(`unexpected infeasible: ${o.reason}`)
  return o.distribution
}

/** The real-dollar base Part B premium for a calendar year, hand-derived (DND 012) by applying
 *  the sourced `medicareCostTrend` formula BY HAND from constants read symbolically — never via
 *  the engine's `buildPartBPricingSchedule`. Anchor year and earlier CLAMP to the anchor
 *  (partB2026, scale 1); table years = V.E2 nominal ÷ (1 + cpiNearTermAvg)^(y − anchor) (the
 *  horizon-matched near-term deflator); beyond the table edge = the edge's real × the ultimate
 *  real escalator ((1 + ultimateNominalGrowth)/(1 + cpiUltimate)) per year. The Part B IRMAA
 *  surcharge for year y then scales by baseRealAt(y)/anchor; the Part D add-on trends separately
 *  ({@link partDRealAt}, off Table V.E4). */
const baseRealAt = (calendarYear: number): number => {
  const trend = medicareCostTrend.value
  const anchor = partB2026.value.standardPremiumMonthly
  if (calendarYear <= trend.anchorYear) return anchor
  const edgeYear = trend.anchorYear + trend.premiums.length
  if (calendarYear <= edgeYear) {
    const nominal = trend.premiums.find((p) => p.calendarYear === calendarYear)!.nominalMonthly
    return nominal / (1 + trend.cpiNearTermAvg) ** (calendarYear - trend.anchorYear)
  }
  const realUltimate = (1 + trend.ultimateNominalGrowth) / (1 + trend.cpiUltimate)
  const edgeNominal = trend.premiums[trend.premiums.length - 1]!.nominalMonthly
  const edgeReal = edgeNominal / (1 + trend.cpiNearTermAvg) ** (edgeYear - trend.anchorYear)
  return edgeReal * realUltimate ** (calendarYear - edgeYear)
}

/** The real-dollar Part D IRMAA add-on for a calendar year + tier index, hand-derived (DND 012)
 *  from the sourced Table V.E4 (`medicareCostTrend.partDIrmaa`) BY HAND — never via the engine's
 *  schedule. Anchor year and earlier = the pinned anchor add-on (`irmaa.tiers[k].partDSurchargeMonthly`,
 *  the one home — V.E4's 2026 row equals it); table years = V.E4 nominal ÷ (1 + cpiNearTermAvg)^(y −
 *  anchor), the SAME horizon-matched deflator as Part B (the 2030 §11201 cliff is real primary data,
 *  ~3× on tier 1); beyond the table edge the REAL add-on HOLDS at its 2035 level (the printed horizon
 *  ends — an unsourced tail is never extrapolated). This is the disaggregated Part D term the engine
 *  reaches as `partD_k × scales.partDByTier[k]` (the anchor cancels), so the combined year-y tier-k
 *  monthly surcharge = tier_k.partBSurcharge × (baseRealAt(y)/anchor) + partDRealAt(y, k). */
const partDRealAt = (calendarYear: number, tierIdx: number): number => {
  const trend = medicareCostTrend.value
  const anchorAddOn = irmaa.value.tiers[tierIdx]!.partDSurchargeMonthly
  if (calendarYear <= trend.anchorYear) return anchorAddOn
  const edgeYear = trend.anchorYear + trend.partDIrmaa.length
  const y = Math.min(calendarYear, edgeYear) // beyond the edge: HOLD the 2035 real add-on
  const nominal = trend.partDIrmaa.find((r) => r.calendarYear === y)!.addOnsMonthly[tierIdx]!
  return nominal / (1 + trend.cpiNearTermAvg) ** (y - trend.anchorYear)
}

/** A real-dollar pre-65 couple whose ACA window (years 0–4) then Medicare window (5+) both
 *  land inside a 12-year fixed horizon. Proportional drawdown from a 50/50 pool keeps every
 *  path's MAGI comfortably above the 100%-FPL floor and under the 84,600 cliff. */
function healthParams(over: Partial<SimulationParams> = {}, overlayOver: Partial<OverlayParams> = {}): SimulationParams {
  return {
    initialPortfolio: 2_000_000,
    annualSpendingReal: 90_000,
    stockWeight: 0.5,
    people: [MALE_60, FEMALE_60],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: validationMarket.value,
    paths: 500,
    maxHorizonYears: 12,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: false,
      startCalendarYear: 2026,
      buckets: { taxable: 1_000_000, pretax: 1_000_000, roth: 0 },
      initialTaxableBasis: 1_000_000,
      filing: 'mfj',
      healthcareEnabled: true,
      slcsp: flatN(12, 12_000),
      enrolledPremium: flatN(12, 15_000),
      ...overlayOver,
    },
    ...over,
  }
}

describe('healthReadout — the simulate-level emission (opt-in, observe-only)', () => {
  it('is OBSERVE-ONLY: an opted-in run is byte-identical to an opted-out run on every joint field, and only the opted-in run carries the series', () => {
    const params = healthParams()
    const off = dist(simulate(params, 777))
    const on = dist(simulate(params, 777, { healthReadout: true }))
    expect(on.terminalValuesReal).toEqual(off.terminalValuesReal)
    expect(on.depletionYears).toEqual(off.depletionYears)
    expect(on.survivalFraction).toBe(off.survivalFraction)
    expect(off.healthReadout).toBeUndefined()
    expect(on.healthReadout).toBeDefined()
  })

  it('ssBenefitP50 is the household’s FULL Social Security benefit that year — 0 while nobody has claimed, the claimed benefit once someone has (the health sheet’s conversion tile prices the benefit taxation a converted dollar triggers off it)', () => {
    // Hand-derived (DND 012, the SSA rules — never the engine's benefit function): a $28,000 PIA
    // claimed at 62 by a 1964 birth (FRA 67) is 60 months early, 36 × 5/9 % + 24 × 5/12 % = 30 % off:
    // $2,333.33 a month × 0.70 = $1,633.33, dime-floored (POMS RS 00615.101) to $1,633.30 → $19,599.60
    // a year. The spouse (60, claiming at 70, no PIA) adds nothing in year 0. Fixed horizon: nobody
    // dies, so every path draws the same benefit and the median is exact.
    const claimsAt62: PersonInputs = { ...MALE_60, currentAge: 62, birthYear: 1964, retirementAge: 62, pia: 28_000, socialSecurityClaimAge: 62 }
    const claimed = dist(simulate(healthParams({ people: [claimsAt62, FEMALE_60] }), 777, { healthReadout: true }))
    // The FULL benefit — never its taxable portion (the piece IRMAA-MAGI carries), which this year's
    // provisional income keeps well under 19,599.60.
    expect(claimed.healthReadout!.byYear[0]!.ssBenefitP50).toBeCloseTo(19_599.6, 6)
    const unclaimed = dist(simulate(healthParams(), 777, { healthReadout: true }))
    expect(unclaimed.healthReadout!.byYear.every((y) => y.ssBenefitP50 === 0), 'no PIA on either member: no benefit in any year').toBe(true)
  })

  it('presence companions: the ACA window shows a real subsidized premium; the Medicare window shows the real base Part B; the anchors are live (insight 029 — never vacuous)', () => {
    const on = dist(simulate(healthParams(), 777, { healthReadout: true }))
    const byYear = on.healthReadout!.byYear
    expect(byYear.length).toBe(12) // fixed horizon, nobody dies — full cohort every year
    const acaYear = byYear[0]! // both 60 — priced
    expect(acaYear.acaPricedFraction).toBeGreaterThan(0.99)
    expect(acaYear.acaNetPremiumP50).toBeGreaterThan(0) // a real premium was paid…
    expect(acaYear.acaNetPremiumP50).toBeLessThan(15_000) // …but a real PTC was retained (under the cliff)
    expect(acaYear.overCliffFraction).toBe(0)
    expect(acaYear.acaMagiP50).toBeGreaterThan(21_150) // above the 100%-FPL floor (couple FPL, hand-derived)
    expect(acaYear.cohortFraction).toBe(1)
    // Year 5 = both 65: ACA stops pricing (no pre-65 member), Medicare starts (biological onset).
    // Sim year 5 = calendar 2031 (startCalendarYear 2026), so the base is the TRENDED real Part B for
    // 2031 (V.E2 nominal deflated), not the flat anchor — the Medicare-cost-trend unit's per-year base.
    const medicareYear = byYear[5]!
    expect(medicareYear.acaPricedFraction).toBe(0)
    expect(medicareYear.acaNetPremiumP50).toBe(0)
    expect(medicareYear.medicareBaseP50).toBeCloseTo(2 * 12 * baseRealAt(2031), 6)
    expect(medicareYear.irmaaSurchargeP50).toBe(0) // spending-driven MAGI sits far under the first MFJ tier
    // WHO the base covers rides the wire (council 2026-09-13): nobody at 60, both at 65.
    expect(acaYear.medicareEnrolledP50).toBe(0)
    expect(medicareYear.medicareEnrolledP50).toBe(2)
  })

  it('medicareEnrolledP50 is the count the base line was billed on — a 66/60 household reads 1 while the base is one person’s bill and 2 once the younger turns 65 (externally derived: count × 12 × the trended base; the on-ramp base is not half the era base)', () => {
    // A member already enrolled needs the two pre-sim look-back MAGIs (sub-tier: the base is surcharge-free).
    const on = dist(simulate(healthParams({ people: [MALE_66, FEMALE_60] }, { irmaaMagiSeed: [60_000, 60_000] }), 777, { healthReadout: true }))
    const byYear = on.healthReadout!.byYear
    const oneEnrolled = byYear[0]! // 66 enrolled, 60 not — calendar 2026
    expect(oneEnrolled.medicareEnrolledP50).toBe(1)
    expect(oneEnrolled.medicareBaseP50).toBeCloseTo(1 * 12 * baseRealAt(2026), 6)
    const bothEnrolled = byYear[5]! // the younger turns 65 — calendar 2031
    expect(bothEnrolled.medicareEnrolledP50).toBe(2)
    expect(bothEnrolled.medicareBaseP50).toBeCloseTo(2 * 12 * baseRealAt(2031), 6)
    // The on-ramp base is NOT half the era base: the trend moves between the two calendar years.
    expect(bothEnrolled.medicareBaseP50).not.toBeCloseTo(2 * oneEnrolled.medicareBaseP50, 6)
  })

  it('medicareEnrolledP50 is the PRICING count, never the biological count65: a 66/66 household with one spouse enrolling at sim-year 3 (still working) reads 1 enrolled — one base bill — until that onset lands, then 2; an age proxy would read 2 from the first year (review 2026-09-13 late: the split the wire exists to carry)', () => {
    // Person 0’s onset is sim-year 3 (unenrolled, unbilled until then); person 1 enrolled before the sim (needs the look-back seeds).
    const on = dist(
      simulate(
        healthParams({ people: [MALE_66, FEMALE_66] }, { medicareOnsetSimYear: [3, 0], irmaaMagiSeed: [60_000, 60_000] }),
        777,
        { healthReadout: true },
      ),
    )
    const byYear = on.healthReadout!.byYear
    // count65 is 2 in every year (both are 66+); the pricing count is 1 until the onset — the wire must say 1.
    expect(byYear[0]!.medicareEnrolledP50).toBe(1)
    expect(byYear[0]!.medicareBaseP50).toBeCloseTo(1 * 12 * baseRealAt(2026), 6)
    expect(byYear[2]!.medicareEnrolledP50).toBe(1) // sim-year 2 — the year before the onset
    expect(byYear[3]!.medicareEnrolledP50).toBe(2) // sim-year 3 — the onset lands (calendar 2029)
    expect(byYear[3]!.medicareBaseP50).toBeCloseTo(2 * 12 * baseRealAt(2029), 6)
  })

  it('investmentIncomeP50 (the surtax build’s U4, KTD9) is PRESENT only where the year’s median is above $0: at full basis year 1 realizes no gain and carries no field; the same household at 40% basis realizes gain on every path’s year-1 draw and carries it', () => {
    const fullBasis = dist(simulate(healthParams(), 777, { healthReadout: true })).healthReadout!.byYear
    expect('investmentIncomeP50' in fullBasis[0]!, 'basis = value: the year-1 draw realizes $0 of gain').toBe(false)
    const lowBasis = dist(simulate(healthParams({}, { initialTaxableBasis: 400_000 }), 777, { healthReadout: true })).healthReadout!.byYear
    expect(lowBasis[0]!.investmentIncomeP50!).toBeGreaterThan(0)
  })

  it('investmentIncomeP50 is the hand median of the funded paths’ figures, and absent where that median is $0 (buildHealthReadout over a three-path set)', () => {
    const rows = (a: number, b: number, c: number) => [[a, b, c]]
    const zeros = () => [[0, 0, 0], [0, 0, 0]]
    const readout = buildHealthReadout(
      {
        acaNetPremium: zeros(), medicareBase: zeros(), irmaaSurcharge: zeros(), medicareExtras: zeros(), medicareEnrolled: zeros(),
        acaMagi: zeros(), irmaaMagi: zeros(), ssBenefit: zeros(), agi: zeros(), taxFreeInterest: zeros(), taxPaid: zeros(), conversion: zeros(),
        // Year 1: 30,000 / 10,000 / 20,000 → the middle figure, 20,000. Year 2: one path of three has any → median 0.
        investmentIncome: [...rows(30_000, 10_000, 20_000), [0, 0, 5_000]],
        overCliff: [0, 0], acaPriced: [0, 0], cohort: [3, 3], copayHelp: { priced: 0, within: 0 },
      },
      3,
    )
    expect(readout.byYear[0]!.investmentIncomeP50).toBe(20_000)
    expect('investmentIncomeP50' in readout.byYear[1]!).toBe(false)
  })

  it('taxPaidP50 and conversionP50 (the conversion tile’s block, the Tier 0 26¢ entry’s 2026-12-03 bullet) are the overlay’s own figures: on one named future each readout year equals the ledger row’s taxPaid and conversion — one producer, two sinks', () => {
    const params = { ...healthParams({}, { conversions: [20_000, 20_000] }), paths: 1 }
    const d = dist(simulate(params, 777, { healthReadout: true, namedFuture: steadyFuture(params), ledgerRows: true }))
    const rows = d.ledgerRows!
    const years = d.healthReadout!.byYear
    expect(years.length, '[non-vacuity] a year to read').toBeGreaterThan(2)
    for (const y of years) {
      const row = rows[y.yearsFromNow - 1]!
      expect(y.taxPaidP50, `row ${y.yearsFromNow}`).toBe(row.taxPaid)
      expect(y.conversionP50, `row ${y.yearsFromNow}`).toBe(row.conversion)
    }
    expect(years[0]!.conversionP50, 'the first year’s conversion').toBe(20_000)
    expect(years[2]!.conversionP50, 'none in the third year').toBe(0)
    expect(years[0]!.taxPaidP50, '[non-vacuity] the year pays tax').toBeGreaterThan(0)
  })

  it('taxPaidP50 and conversionP50 are the hand medians of the funded paths’ figures (buildHealthReadout over a three-path set)', () => {
    const zeros = () => [[0, 0, 0]]
    const readout = buildHealthReadout(
      {
        acaNetPremium: zeros(), medicareBase: zeros(), irmaaSurcharge: zeros(), medicareExtras: zeros(), medicareEnrolled: zeros(),
        acaMagi: zeros(), irmaaMagi: zeros(), ssBenefit: zeros(), investmentIncome: zeros(), agi: zeros(), taxFreeInterest: zeros(),
        taxPaid: [[5_000, 3_000, 4_000]],
        conversion: [[20_000, 0, 20_000]],
        overCliff: [0], acaPriced: [0], cohort: [3], copayHelp: { priced: 0, within: 0 },
      },
      3,
    )
    expect(readout.byYear[0]!.taxPaidP50).toBe(4_000)
    expect(readout.byYear[0]!.conversionP50).toBe(20_000)
  })

  it('agiP50 and taxFreeInterestP50 (the yearly yield build’s KTD13) are the hand medians, PRESENT only in a year some path carried tax-free interest', () => {
    const zeros = () => [[0, 0, 0], [0, 0, 0]]
    const readout = buildHealthReadout(
      {
        acaNetPremium: zeros(), medicareBase: zeros(), irmaaSurcharge: zeros(), medicareExtras: zeros(), medicareEnrolled: zeros(),
        acaMagi: zeros(), ssBenefit: zeros(), investmentIncome: zeros(), taxPaid: zeros(), conversion: zeros(),
        // Year 1: AGI 50,000 / 70,000 / 60,000 and tax-free 0 / 3,000 / 1,000 → medians 60,000 and 1,000; the Medicare
        // income (AGI + tax-free) is 50,000 / 73,000 / 61,000 → 61,000, which is NOT AGI's 60,000 plus 1,000 by accident
        // of the order only: medians are taken path by path. Year 2: no path has any, so neither field is emitted.
        agi: [[50_000, 70_000, 60_000], [40_000, 40_000, 40_000]],
        taxFreeInterest: [[0, 3_000, 1_000], [0, 0, 0]],
        irmaaMagi: [[50_000, 73_000, 61_000], [40_000, 40_000, 40_000]],
        overCliff: [0, 0], acaPriced: [0, 0], cohort: [3, 3], copayHelp: { priced: 0, within: 0 },
      },
      3,
    )
    expect(readout.byYear[0]!.agiP50).toBe(60_000)
    expect(readout.byYear[0]!.taxFreeInterestP50).toBe(1_000)
    expect(readout.byYear[0]!.irmaaMagiP50).toBe(61_000)
    expect('agiP50' in readout.byYear[1]!).toBe(false)
    expect('taxFreeInterestP50' in readout.byYear[1]!).toBe(false)
  })

  it('the domain gate: a healthcare-OFF overlay run emits NO series even when opted in (the categorical-door contract), and its lifetime Σs are zero', () => {
    const params = healthParams({}, { healthcareEnabled: false, slcsp: [], enrolledPremium: [] })
    const out = dist(simulate(params, 777, { healthReadout: true }))
    expect(out.healthReadout).toBeUndefined()
    expect(out.taxAware).toBeDefined()
    expect(out.taxAware!.lifetimeNetPremiumReal.every((v) => v === 0)).toBe(true)
    expect(out.taxAware!.lifetimeMedicareCostReal.every((v) => v === 0)).toBe(true)
  })

  it('the lifetime Σ pair rides taxAware for a priced run: every path paid a real premium and (post-65) a real Medicare base', () => {
    const out = dist(simulate(healthParams(), 777, { healthReadout: true }))
    const ta = out.taxAware!
    expect(ta.lifetimeNetPremiumReal.length).toBe(500)
    expect(ta.lifetimeNetPremiumReal.every((v) => Number.isFinite(v) && v > 0)).toBe(true)
    expect(ta.lifetimeMedicareCostReal.every((v) => Number.isFinite(v) && v > 0)).toBe(true)
  })

  it('P3·U11 follow-up — a post-65 Medicare-ONLY run (healthcareEnabled WITHOUT the ACA quote pair) emits the Medicare series: base Part B priced, ACA all-zero', () => {
    // The widened intake gate (intakeMap.medicareOnlyPriced) shape: healthcareEnabled true, NO
    // enrolledPremium/slcsp. wantHealth still fires (the domain gate is healthcareEnabled, not the
    // ACA streams), so the sink emits the medicareBase/irmaaSurcharge series while acaNetPremium is
    // all-zero and acaCliffState -1 (never ACA-priced) on every year. Both spouses 66 ⇒ enrolled
    // from year 0; the seed covers years 0..lookback-1.
    const params: SimulationParams = {
      initialPortfolio: 2_000_000,
      annualSpendingReal: 90_000,
      stockWeight: 0.5,
      people: [MALE_66, FEMALE_66],
      survivorSpendingRatio: 0.75,
      drawdownPolicy: 'proportional',
      market: validationMarket.value,
      paths: 500,
      maxHorizonYears: 6,
      longevityMode: 'fixed-horizon',
      overlay: {
        taxEnabled: true,
        rmdEnabled: false,
        startCalendarYear: 2026,
        buckets: { taxable: 1_000_000, pretax: 1_000_000, roth: 0 },
        initialTaxableBasis: 1_000_000, // gain 0 ⇒ IRMAA-MAGI is spending-driven, far under the MFJ tier
        filing: 'mfj',
        healthcareEnabled: true,
        irmaaMagiSeed: [60_000, 60_000],
      },
    }
    const on = dist(simulate(params, 777, { healthReadout: true }))
    expect(on.healthReadout).toBeDefined()
    const year0 = on.healthReadout!.byYear[0]!
    expect(year0.acaPricedFraction, 'no marketplace quote ⇒ ACA never prices').toBe(0)
    expect(year0.acaNetPremiumP50).toBe(0)
    expect(year0.overCliffFraction, 'acaCliffState -1 ⇒ no over-cliff paths').toBe(0)
    expect(year0.medicareBaseP50, 'both enrolled ⇒ 2 × 12 × base Part B').toBeCloseTo(
      2 * 12 * partB2026.value.standardPremiumMonthly,
      6,
    )
    expect(year0.irmaaSurchargeP50, 'MAGI far under the first MFJ tier').toBe(0)
    // The lifetime Σ pair confirms a real Medicare cost with zero ACA premium.
    expect(on.taxAware!.lifetimeMedicareCostReal.every((v) => Number.isFinite(v) && v > 0)).toBe(true)
    expect(on.taxAware!.lifetimeNetPremiumReal.every((v) => v === 0)).toBe(true)
  })

  it('overCliffFraction reads 1 when a committed conversion pushes every priced path over the cliff — and the full enrolled premium is paid', () => {
    const params = healthParams({}, { conversions: flatN(12, 100_000) })
    const on = dist(simulate(params, 777, { healthReadout: true }))
    const acaYear = on.healthReadout!.byYear[0]!
    expect(acaYear.overCliffFraction).toBe(1) // ACA-MAGI ≥ 100k conversion alone — over 84,600 on every path
    expect(acaYear.acaNetPremiumP50).toBe(15_000) // PTC 0 ⇒ the full enrolled premium
  })
})

// ---------------------------------------------------------------------------
// Overlay-level: the sink's alignment + the two crossing-year relocations.
// ---------------------------------------------------------------------------

const freshSink = (): HealthYearSink => ({
  acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [],
})
const zeros = (n: number) => Array.from({ length: n }, () => 0)
const STOCK_W = 0.5

describe('healthReadout — the overlay healthOut sink', () => {
  it('records FUNDED years only (the Σ-accrual sibling rule): a depleting path’s arrays stop before the depletion year', () => {
    // Taxable-only 50k (basis = value ⇒ zero tax) against a 40k spend: year 0 funds, year 1 depletes.
    const cfg: TaxOverlayConfig = {
      taxEnabled: true, rmdEnabled: false,
      household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } },
    }
    const sink = freshSink()
    const res = runTaxAwareDecumulation(
      { taxable: 50_000, pretax: 0, roth: 0 }, zeros(3), zeros(3), [40_000, 40_000, 40_000], STOCK_W,
      'proportional', cfg, { initialTaxableBasis: 50_000, healthOut: sink },
    )
    expect(res.depletionYear).toBe(1)
    expect(sink.acaNetPremium.length).toBe(1) // year 0 only — the depletion year observed nothing
    expect(sink.acaCliffState.length).toBe(1)
  })

  it('the ACA cliff RELOCATES at the death year (insight 014, current-year clock): the same 70k MAGI is under the couple’s 84,600 and over the survivor’s 62,600', () => {
    const cfg: TaxOverlayConfig = {
      taxEnabled: true, rmdEnabled: false,
      household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1968 }, spouse: { birthYear: 1968 } },
    }
    const both = { living: [{ birthYear: 1968 }, { birthYear: 1968 }] }
    const one = { living: [{ birthYear: 1968 }] }
    const sink = freshSink()
    runTaxAwareDecumulation(
      { taxable: 1_000_000, pretax: 500_000, roth: 0 }, zeros(4), zeros(4), flatN(4, 40_000), STOCK_W,
      'taxable-first', cfg,
      {
        // Above the value through the horizon's price rise (commit A shrinks the basis each year; every year here is
        // inside the Trustees' table, so each step is the near-term average): gain 0 ⇒ ACA-MAGI is exactly the 70k
        // conversion, every year.
        initialTaxableBasis: 1_000_000 * (1 + medicareCostTrend.value.cpiNearTermAvg) ** 4 + 1_000,
        healthcareEnabled: true,
        slcsp: flatN(4, 12_000),
        enrolledPremium: flatN(4, 15_000),
        conversions: flatN(4, 70_000),
        householdYears: [both, both, one, one],
        healthOut: sink,
      },
    )
    // Years 0–1 (couple): 70,000 ≤ 84,600 ⇒ priced UNDER; years 2–3 (survivor): 70,000 > 62,600 ⇒ OVER.
    expect(sink.acaCliffState).toEqual([0, 0, 1, 1])
    expect(sink.acaMagi[0]).toBeCloseTo(70_000, 6)
    // Under the cliff: PTC = 12,000 − 9.96% × 70,000 = 5,028 ⇒ net 9,972 (hand-derived, flat top band).
    expect(sink.acaNetPremium[0]).toBeCloseTo(9_972, 2)
    // Over the survivor's cliff: PTC 0 ⇒ the full enrolled premium.
    expect(sink.acaNetPremium[2]).toBeCloseTo(15_000, 6)
  })

  it('the survivor’s IRMAA table bites exactly magiLookbackYears AFTER the death while the base Part B count halves IMMEDIATELY (insight 014, both clocks in one run)', () => {
    const lookback = irmaa.value.magiLookbackYears // 2 — read from the canonical schedule
    const tier1 = irmaa.value.tiers[0]!
    const partB = partB2026.value.standardPremiumMonthly
    const cfg: TaxOverlayConfig = {
      taxEnabled: true, rmdEnabled: false,
      household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1958 }, spouse: { birthYear: 1958 } },
    }
    const both = { living: [{ birthYear: 1958 }, { birthYear: 1958 }] }
    const one = { living: [{ birthYear: 1958 }] }
    const startCal = cfg.household.startCalendarYear // sim year t ⇒ calendar startCal + t
    const sink = freshSink()
    // A constant 120k IRMAA-MAGI: under the MFJ tier-1 threshold, over the SINGLE tier-1 threshold
    // (and under single tier-2) — so the surcharge appears IFF the single table is the billed column.
    runTaxAwareDecumulation(
      { taxable: 1_500_000, pretax: 1_000_000, roth: 0 }, zeros(6), zeros(6), flatN(6, 40_000), STOCK_W,
      'taxable-first', cfg,
      {
        // Above the value through the horizon's price rise (commit A): gain 0 ⇒ IRMAA-MAGI is exactly the 120k conversion.
        initialTaxableBasis: 1_500_000 * (1 + medicareCostTrend.value.cpiNearTermAvg) ** 6 + 1_000,
        healthcareEnabled: true,
        irmaaMagiSeed: [120_000, 120_000], // both enrolled at year 0 (age 68) — the pre-sim bills, under MFJ tier 1
        conversions: flatN(6, 120_000),
        householdYears: [both, both, one, one, one, one], // the death lands at year 2
        healthOut: sink,
      },
    )
    // The base halves AT the death year — the "immediate" halving is 2→1 in the enrolled COUNT.
    // Under the trend the base is each year's OWN real Part B: year 0 = calendar 2026 (the anchor,
    // scale 1 ⇒ exactly partB), year 2 = calendar 2028 (V.E2-deflated, > the anchor) — so the drop is
    // NOT to half the year-0 dollars; it is one survivor × year-2's higher base (insight 091 trace).
    expect(sink.medicareBase[0]).toBeCloseTo(2 * 12 * baseRealAt(startCal), 6)
    expect(sink.medicareBase[2]).toBeCloseTo(1 * 12 * baseRealAt(startCal + 2), 6)
    // The surcharge stays 0 through death+lookback−1 (the billed filing is the LAGGED year's — still MFJ)…
    for (let t = 0; t < 2 + lookback; t++) expect(sink.irmaaSurcharge[t]).toBe(0)
    // …and fires at death+lookback exactly, on the single tier-1 step (per-person × the 1 enrolled
    // survivor). BOTH programs trend on THAT sim year (the surcharge rides the CURRENT year's scales
    // while MAGI + filing stay the lagged year's): the Part B term scales by baseRealAt(y)/anchor and
    // the Part D add-on is its OWN V.E4 real value (partDRealAt) — so years 4 (2030) and 5 (2031) carry
    // DIFFERENT surcharges, and 2030 already reflects the §11201 Part D cliff (tier-1 ~3× jump).
    const singleTier1Annual = (t: number): number =>
      1 * 12 * (tier1.partBSurchargeMonthly * (baseRealAt(startCal + t) / partB) + partDRealAt(startCal + t, 0))
    expect(sink.irmaaSurcharge[2 + lookback]).toBeCloseTo(singleTier1Annual(2 + lookback), 6)
    expect(sink.irmaaSurcharge[2 + lookback + 1]).toBeCloseTo(singleTier1Annual(2 + lookback + 1), 6)
    // ACA never priced (no pre-65 member) — every year reads the not-priced sentinel.
    expect(sink.acaCliffState).toEqual([-1, -1, -1, -1, -1, -1])
  })
})

describe('the copay count (the copay gate’s D7 depth, b9-40): how many futures have a marketplace year within reach of help with copays and deductibles', () => {
  it('withinCopayHelp reads 2.5 × the coverage year’s poverty line for the people living, inclusive, on the cent grain (coverage 2026 reads HHS’s 2025 guidelines: $15,650 for one, $21,150 for two, so $39,125 and $52,875)', () => {
    // Externally derived (DND 012): HHS's published 2025 figures times 45 CFR § 155.305(g)(1)(i)(C)'s 250%, never the
    // engine's own table; coverage year 2026 is the price index's base year, so its real dollars are the nominal ones.
    expect(withinCopayHelp(52_875, 2, 2026, 0), 'two people at the line: "does not exceed"').toBe(true)
    expect(withinCopayHelp(52_875.01, 2, 2026, 0), 'a cent over').toBe(false)
    expect(withinCopayHelp(52_875.004, 2, 2026, 0), 'float dust under a cent reads at the line').toBe(true)
    expect(withinCopayHelp(39_125, 1, 2026, 0), 'one person at the line').toBe(true)
    expect(withinCopayHelp(39_125.01, 1, 2026, 0), 'one person a cent over').toBe(false)
    expect(withinCopayHelp(52_875, 1, 2026, 0), 'the couple’s line is over one person’s').toBe(false)
  })

  it('copayHelpFraction is the hand count over ALL paths, and absent where no path had a year priced on the marketplace (buildHealthReadout)', () => {
    const zeros = () => [[0, 0, 0, 0]]
    const agg = (priced: number, within: number) => ({
      acaNetPremium: zeros(), medicareBase: zeros(), irmaaSurcharge: zeros(), medicareExtras: zeros(), medicareEnrolled: zeros(),
      acaMagi: zeros(), irmaaMagi: zeros(), ssBenefit: zeros(), investmentIncome: zeros(), agi: zeros(), taxFreeInterest: zeros(),
      taxPaid: zeros(), conversion: zeros(), overCliff: [0], acaPriced: [priced], cohort: [4], copayHelp: { priced, within },
    })
    expect(buildHealthReadout(agg(3, 1), 4).copayHelpFraction, 'one of FOUR paths (the denominator is every path)').toBe(0.25)
    expect(buildHealthReadout(agg(3, 0), 4).copayHelpFraction, 'none within reach is a count of 0, present').toBe(0)
    expect('copayHelpFraction' in buildHealthReadout(agg(0, 0), 4), 'no path on the marketplace: the readout it always emitted').toBe(false)
  })

  it('on a 500-future run, the count equals each future replayed as a named future and read off its own ledger rows: a future counts where any year priced on the marketplace is within reach', () => {
    // Year 0 is the same in every future, so the spread comes from the brokerage gain the markets move: half the basis, 80%
    // stocks, and spending that puts year 0 just over the line, so a bad run of markets brings a later year within reach
    // (6 of these 500 futures; `healthnc`'s own run, 27 of 2,000, b9-36).
    const params = healthParams({ annualSpendingReal: 70_000, stockWeight: 0.8 }, { initialTaxableBasis: 500_000 })
    const seed = 777
    const fraction = dist(simulate(params, seed, { healthReadout: true })).healthReadout!.copayHelpFraction
    expect(fraction, 'the run prices the marketplace, so the count is present').toBeDefined()
    // The oracle: the run's own draws, each path replayed alone (`namedFuture` reproduces a path's bytes), its ledger rows
    // read year by year. A different producer of the same years (the ledger sink, not the readout's), folded by hand.
    const draws = buildDraws(seed, params.paths, params.maxHorizonYears, params.people.length)
    let within = 0
    for (let p = 0; p < params.paths; p++) {
      const named = { stockZ: draws.stockZ[p]!, bondZ: draws.bondZ[p]!, longevityU: draws.longevityU[p]! }
      const rows = dist(simulate({ ...params, paths: 1 }, seed, { namedFuture: named, ledgerRows: true })).ledgerRows!
      if (rows.some((r) => r.acaIncome !== undefined && withinCopayHelp(r.acaIncome, r.alive.filter(Boolean).length, 2026 + r.t, 0))) within++
    }
    expect(within, '[non-vacuity] some futures dip within reach').toBeGreaterThan(0)
    expect(within, '[non-vacuity] and some never do').toBeLessThan(params.paths)
    expect(fraction! * params.paths).toBeCloseTo(within, 9)
  })
})
