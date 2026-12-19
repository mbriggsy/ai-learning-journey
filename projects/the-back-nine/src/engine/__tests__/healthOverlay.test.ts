import { describe, it, expect } from 'vitest'
import {
  acaMagi,
  irmaaMagi,
  solveAcaFundedGross,
  slidingScalePtc,
  applicableContributionFraction,
  fplForHousehold,
  acaTableForCoverageYear,
  marketplaceGrowthFactors,
  medicareExtrasGrowth,
  outOfPocketGrowthFactors,
  irmaaTierSurchargeMonthly,
  irmaaScheduleAsCompared,
  irmaaStatuteSingleLine,
  cpiUAugustAverage,
  medicareAnnualCost,
  medicareAnnualCharge,
  hsaQualifiedSpend,
  IRMAA_ANCHOR_SCALES,
  type MagiComponents,
  type FundNet,
} from '@engine/healthOverlay'
import { acaApplicablePercentage, acaApplicablePercentage2027, acaApplicablePercentageEnhanced, cpiUAugustWindows, irmaa, medicareCostTrend, partB2026 } from '@engine/constants'

// ---------------------------------------------------------------------------
// P1·U3 · M2 — the two MAGI calculators are PROVABLY DISTINCT.
//
// Externally-derived (DND/012): every expected figure below is hand-computed from the
// PUBLISHED definitions, never by re-running the calculator under test.
//   - research §4a (docs/research/pre65-healthcare.md):
//       ACA-MAGI   = AGI + NON-taxable SS  (+ muni interest + excluded foreign income, 0 in MVP)
//                    → the FULL SS benefit effectively counts
//       IRMAA-MAGI = AGI                   (+ muni interest, 0 in MVP) → NO SS add-back
//   - AGI (as the overlay composes it) = nonSSordinary + realizedGain + the TAXABLE portion of SS
//
// The load-bearing consequence the whole pre-65↔post-65 model rests on:
//       ACA-MAGI − IRMAA-MAGI === ssBenefitFull − ssBenefitTaxable === the non-taxable SS portion.
// (Tax-free interest is its own field since the yearly yield build's U4: 0 in these fixtures, and its own arms below
//  read it in both MAGIs. Excluded foreign income has no input and stays omitted.)
// ---------------------------------------------------------------------------

describe('the yearly yield build’s U4 (KTD6 step 4): tax-free interest is in BOTH MAGIs, never AGI', () => {
  it('both calculators add it one for one, so the gap between them stays the non-taxable benefit alone', () => {
    const without: MagiComponents = { nonSSordinary: 40_000, realizedGain: 10_000, ssBenefitFull: 30_000, ssBenefitTaxable: 25_500, taxFreeInterest: 0 }
    const withIt: MagiComponents = { ...without, taxFreeInterest: 1_800 }
    expect(acaMagi(withIt)).toBe(81_800) // 40,000 + 10,000 + 30,000 + 1,800
    expect(irmaaMagi(withIt)).toBe(77_300) // 40,000 + 10,000 + 25,500 + 1,800
    expect(acaMagi(withIt) - irmaaMagi(withIt)).toBe(acaMagi(without) - irmaaMagi(without))
  })

  it('at $0 each calculator’s `+ 0` keeps its sum’s bits (a fractional sum, both MAGIs)', () => {
    const c: MagiComponents = { nonSSordinary: 40_013.37, realizedGain: 0.1 + 0.2, ssBenefitFull: 30_000.07, ssBenefitTaxable: 25_500.11, taxFreeInterest: 0 }
    expect(Object.is(acaMagi(c), c.nonSSordinary + c.realizedGain + c.ssBenefitFull)).toBe(true)
    expect(Object.is(irmaaMagi(c), c.nonSSordinary + c.realizedGain + c.ssBenefitTaxable)).toBe(true)
  })
})

describe('healthOverlay — M2: ACA-MAGI and IRMAA-MAGI are two distinct calculators', () => {
  it('85%-capped SS: ACA-MAGI exceeds IRMAA-MAGI by exactly the non-taxable SS portion', () => {
    const c: MagiComponents = {
      nonSSordinary: 40_000,
      realizedGain: 10_000,
      ssBenefitFull: 30_000,
      ssBenefitTaxable: 25_500, // 0.85 × 30,000 — the 85% inclusion cap; non-taxable = 4,500
      taxFreeInterest: 0,
    }
    expect(acaMagi(c)).toBe(80_000) // 40,000 + 10,000 + 30,000 (FULL SS)
    expect(irmaaMagi(c)).toBe(75_500) // 40,000 + 10,000 + 25,500 (TAXABLE SS)
    expect(acaMagi(c) - irmaaMagi(c)).toBe(4_500) // 30,000 − 25,500 = the non-taxable SS
  })

  it('50%-band SS: a larger non-taxable portion widens the gap by exactly that portion', () => {
    const c: MagiComponents = {
      nonSSordinary: 20_000,
      realizedGain: 0,
      ssBenefitFull: 24_000,
      ssBenefitTaxable: 6_000, // non-taxable = 18,000
      taxFreeInterest: 0,
    }
    expect(acaMagi(c)).toBe(44_000) // 20,000 + 24,000
    expect(irmaaMagi(c)).toBe(26_000) // 20,000 + 6,000
    expect(acaMagi(c) - irmaaMagi(c)).toBe(18_000)
  })

  it('large realized gain enters BOTH definitions identically (it cancels in the gap; only the SS treatment differs)', () => {
    const c: MagiComponents = {
      nonSSordinary: 30_000,
      realizedGain: 60_000, // dominates the year, but is in AGI for both
      ssBenefitFull: 20_000,
      ssBenefitTaxable: 17_000, // non-taxable = 3,000
      taxFreeInterest: 0,
    }
    expect(acaMagi(c)).toBe(110_000) // 30,000 + 60,000 + 20,000 (FULL SS)
    expect(irmaaMagi(c)).toBe(107_000) // 30,000 + 60,000 + 17,000 (TAXABLE SS)
    expect(acaMagi(c) - irmaaMagi(c)).toBe(3_000) // gain cancels; only non-taxable SS remains
  })

  it('presence companion (burned/027) — no SS: the two MAGIs COINCIDE (the gap is purely SS-driven, not a baked-in offset)', () => {
    const c: MagiComponents = {
      nonSSordinary: 50_000,
      realizedGain: 5_000,
      ssBenefitFull: 0,
      ssBenefitTaxable: 0,
      taxFreeInterest: 0,
    }
    expect(acaMagi(c)).toBe(55_000)
    expect(irmaaMagi(c)).toBe(55_000)
    expect(acaMagi(c) - irmaaMagi(c)).toBe(0)
  })

  it('the defining identity holds across varied fixtures (ACA−IRMAA === full SS − taxable SS; IRMAA === AGI)', () => {
    const cases: readonly MagiComponents[] = [
      { nonSSordinary: 40_000, realizedGain: 10_000, ssBenefitFull: 30_000, ssBenefitTaxable: 25_500, taxFreeInterest: 0 },
      { nonSSordinary: 0, realizedGain: 0, ssBenefitFull: 50_000, ssBenefitTaxable: 0, taxFreeInterest: 0 },
      { nonSSordinary: 100_000, realizedGain: 40_000, ssBenefitFull: 12_000, ssBenefitTaxable: 10_200, taxFreeInterest: 0 },
    ]
    for (const c of cases) {
      // The two definitions differ ONLY in their SS treatment (full vs taxable).
      expect(acaMagi(c) - irmaaMagi(c)).toBe(c.ssBenefitFull - c.ssBenefitTaxable)
      // IRMAA-MAGI is exactly AGI = nonSS ordinary + realized gain + TAXABLE SS (no add-back).
      expect(irmaaMagi(c)).toBe(c.nonSSordinary + c.realizedGain + c.ssBenefitTaxable)
      // ACA-MAGI swaps the taxable SS for the FULL SS benefit.
      expect(acaMagi(c)).toBe(c.nonSSordinary + c.realizedGain + c.ssBenefitFull)
    }
  })
})

// ---------------------------------------------------------------------------
// P1·U3 · M3 Slice 2 — the pure pre-65 ACA premium-funding solver.
//
// Externally-derived (DND/012): every expected PTC / net premium below is hand-computed from the
// published §36B formula + the committed constants, never by re-running the solver under test. The
// inner tax gross-up is isolated behind a SYNTHETIC fundNet, so these unit tests exercise the ACA
// bisection + cliff branch + floor logic ALONE (the integrated gross-up lands in Slice 5's fixtures).
// ---------------------------------------------------------------------------

const REVERTED = acaApplicablePercentage.value
const ENHANCED = acaApplicablePercentageEnhanced.value
const FPL2 = fplForHousehold(2, 2026, 0) // 21,150 (2025 HHS, household of 2: coverage year 2026)

// A synthetic inner gross-up: MAGI is a CONSTANT `m` regardless of the funded net (so the ACA
// bisection's behaviour is exactly predictable), and gross === the net it is handed.
const flatMagi =
  (m: number): FundNet =>
  (netTotal) => ({
    gross: netTotal,
    components: { nonSSordinary: m, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: 0 },
  })
// A synthetic inner gross-up where MAGI RISES with the funded net (intercept + slope·net) — so a
// household can sit under the cliff at zero premium yet cross it once the premium is funded.
const linearMagi =
  (intercept: number, slope: number): FundNet =>
  (netTotal) => ({
    gross: netTotal,
    components: { nonSSordinary: intercept + slope * netTotal, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: 0 },
  })

describe('healthOverlay — M3 Slice 2: applicableContributionFraction + slidingScalePtc (pure)', () => {
  it('interpolates the reverted table linearly within a band and snaps to the upper band at an edge', () => {
    // 175% FPL → band [1.5,2.0] 4.19%→6.60%, midpoint → 5.395% (externally derived).
    expect(applicableContributionFraction(1.75, REVERTED)).toBeCloseTo(0.05395, 8)
    // 250% FPL is a band boundary → the [2.5,3.0] band's low, 8.44% (matches the fixture's edge).
    expect(applicableContributionFraction(2.5, REVERTED)).toBeCloseTo(0.0844, 8)
  })

  it('the enhanced table interpolates from 0% and caps at a flat 8.5% in the open top band (no cliff)', () => {
    // 175% FPL enhanced → band [1.5,2.0] 0%→2%, midpoint → 1.0%.
    expect(applicableContributionFraction(1.75, ENHANCED)).toBeCloseTo(0.01, 8)
    // 450% / 1200% FPL enhanced → the open "400% and higher" band → flat 8.5% (a real credit, no cliff).
    expect(applicableContributionFraction(4.5, ENHANCED)).toBeCloseTo(0.085, 8)
    expect(applicableContributionFraction(12, ENHANCED)).toBeCloseTo(0.085, 8)
  })

  it('slidingScalePtc forces PTC=0 below the 100%-FPL floor (the ratified conservative direction)', () => {
    // 85% FPL (MAGI 18,000 vs FPL 21,150) → below floor → 0, even with a generous benchmark.
    expect(slidingScalePtc(18_000, 24_000, FPL2, REVERTED)).toBe(0)
    // Just above the floor → a positive credit (the floor is a hard step, not a smooth fade).
    expect(slidingScalePtc(21_200, 24_000, FPL2, REVERTED)).toBeGreaterThan(0)
  })
})

describe('healthOverlay — M3 Slice 2: solveAcaFundedGross (bisection + cliff branch + floor)', () => {
  it('under-cliff: nets the benchmark credit and funds baseNet + the net premium (the clean fixture)', () => {
    // MAGI 52,875 = 250% FPL, 8.44% → contribution 4,462.65; SLCSP=enrolled=24,000 → PTC 19,537.35,
    // net premium 4,462.65 (externally derived; the under-cliff-clean fixture).
    const r = solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(52_875), 0)
    expect(r.overCliff).toBe(false)
    expect(r.belowFloor).toBe(false)
    expect(r.ptc).toBeCloseTo(19_537.35, 4)
    expect(r.netPremium).toBeCloseTo(4_462.65, 4)
    expect(r.gross).toBeCloseTo(44_462.65, 4) // baseNet 40,000 + net premium
    // Monotonicity (the judge mustFix): the feasible under-cliff gross is ≤ the over-cliff gross
    // (less premium ⇒ less withdrawal). Over-cliff would fund the full enrolled premium.
    expect(r.gross).toBeLessThanOrEqual(40_000 + 24_000)
  })

  it('interpolation through the solver: 175% FPL nets the interpolated 5.395% contribution', () => {
    // MAGI 37,012.50 = 175% FPL → 5.395% → contribution 1,996.824375 (the interpolation fixture).
    const r = solveAcaFundedGross(30_000, 20_000, 20_000, FPL2, REVERTED, flatMagi(37_012.5), 0)
    expect(r.netPremium).toBeCloseTo(1_996.824375, 4)
    expect(r.ptc).toBeCloseTo(18_003.175625, 4)
  })

  it('probe-at-0 short-circuit: a household already over the cliff at zero premium funds the FULL premium (PTC=0)', () => {
    // MAGI 90,000 > 84,600 cliff at every premium → no feasible under-cliff → over-cliff solve.
    const r = solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(90_000), 0)
    expect(r.overCliff).toBe(true)
    expect(r.ptc).toBe(0)
    expect(r.netPremium).toBe(24_000)
    expect(r.gross).toBe(64_000) // baseNet 40,000 + full enrolled premium 24,000
  })

  it('cliff CROSSING during the solve: under-cliff at zero premium, but funding the premium crosses it → over-cliff', () => {
    // MAGI = baseNet + net premium. At baseNet 84,000 the zero-premium MAGI (84,000) is UNDER the
    // 84,600 cliff, but the self-consistent under-cliff solution pushes MAGI over it → the post-
    // bisection feasibility check (a raw compare since gap 6's U12) catches it and falls to the over-cliff solve.
    const r = solveAcaFundedGross(84_000, 24_000, 24_000, FPL2, REVERTED, linearMagi(0, 1), 0)
    expect(r.overCliff).toBe(true)
    expect(r.ptc).toBe(0)
    expect(r.netPremium).toBe(24_000)
    expect(r.gross).toBe(84_000 + 24_000)
  })

  it('below 100% FPL: conservative PTC=0 + the belowFloor disclosure flag (never an optimistic phantom credit)', () => {
    // MAGI 18,000 = 85% FPL → Medicaid territory → PTC 0, full premium, belowFloor flagged.
    const r = solveAcaFundedGross(10_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(18_000), 0)
    expect(r.belowFloor).toBe(true)
    expect(r.overCliff).toBe(false)
    expect(r.ptc).toBe(0)
    expect(r.netPremium).toBeCloseTo(24_000, 4)
    expect(r.gross).toBeCloseTo(34_000, 4)
  })

  it('the ENHANCED regime has NO cliff: a 946%-FPL household still gets a credit capped at 8.5%', () => {
    // MAGI 200,000 = 946% FPL; enhanced open band 8.5% → contribution 17,000; SLCSP=enrolled=30,000
    // → PTC 13,000, net premium 17,000. Over 400% FPL yet subsidised — the toggle's whole point.
    const r = solveAcaFundedGross(50_000, 30_000, 30_000, FPL2, ENHANCED, flatMagi(200_000), 0)
    expect(r.overCliff).toBe(false)
    expect(r.belowFloor).toBe(false)
    expect(r.ptc).toBeCloseTo(13_000, 4)
    expect(r.netPremium).toBeCloseTo(17_000, 4)
    expect(r.gross).toBeCloseTo(67_000, 4)
  })

  it('R19: non-finite inputs + a non-finite MAGI fail LOUD (insight 010 — finiteness before any compare)', () => {
    const good = flatMagi(52_875)
    expect(() => solveAcaFundedGross(NaN, 24_000, 24_000, FPL2, REVERTED, good, 0)).toThrow(/baseNet/)
    expect(() => solveAcaFundedGross(40_000, NaN, 24_000, FPL2, REVERTED, good, 0)).toThrow(/slcsp/)
    expect(() => solveAcaFundedGross(40_000, 24_000, Infinity, FPL2, REVERTED, good, 0)).toThrow(/enrolledPremium/)
    expect(() => solveAcaFundedGross(40_000, 24_000, 24_000, 0, REVERTED, good, 0)).toThrow(/fplDollar/)
    // A NaN MAGI from the inner gross-up must throw, never sail through `magi > cliff` as "under".
    expect(() => solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(NaN), 0)).toThrow(/non-finite ACA-MAGI/)
  })

  // The separate-stops build's U6: pay and investment income sit in the discount's income, and no withdrawal brings them.
  // Worked on Form 8962's lines from the primaries: the 2025 poverty line for two, $21,150 (line 4), and Rev. Proc.
  // 2025-25's 6.60% at exactly 200% of it (line 7): $42,300 × 6.60% = $2,791.80 is the household's own part (line 8a).
  it('outside income counts in full: $12,300 from savings and $30,000 of pay is a $42,300 year, at 200% of the line', () => {
    const r = solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(12_300), 30_000)
    expect(r.magi).toBe(42_300)
    expect(r.netPremium).toBeCloseTo(2_791.8, 4)
    expect(solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(12_300), 0).belowFloor, 'without the pay the same year reads as under the line').toBe(true)
  })

  it('the 400% limit is the year’s whole income: $84,600 keeps the discount, a dollar more of pay loses all of it', () => {
    const at = (pay: number) => solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(50_000), pay)
    expect(at(34_600)).toMatchObject({ overCliff: false, netPremium: expect.closeTo(8_426.16, 4) as number }) // 9.96% × 84,600
    expect(at(34_601)).toMatchObject({ overCliff: true, netPremium: 24_000, ptc: 0 })
  })

  it('on the 100% line with no root, a year with pay pays and funds the full premium', () => {
    // Income is 40% of what savings fund plus $1,000 of pay: $18,600 with no premium to fund, under $21,150, so the full
    // $19,200 is owed; funding that puts it at $26,280, over the line, where 2.10% is owed and $2,951.88 is left to pay;
    // and funding only that falls back under the line.
    const r = solveAcaFundedGross(44_000, 16_800, 19_200, FPL2, REVERTED, linearMagi(0, 0.4), 1_000)
    expect(r).toMatchObject({ netPremium: 19_200, ptc: 0, overCliff: false, gross: 63_200 })
  })

  // The closed register entry's four cases: a couple on $44,000 of essentials with a $19,200 premium and a $16,800
  // benchmark, no pay, its income a fixed share of what savings fund. With the discount the year owes $2,400 plus 2.10%
  // of its income (Rev. Proc. 2025-25, under 133% of the line); under $21,150 it owes the full $19,200.
  it('with no pay, every year funds the premium it reports, on the 100% line or either side of it', () => {
    const at = (share: number) => solveAcaFundedGross(44_000, 16_800, 19_200, FPL2, REVERTED, linearMagi(0, share), 0)
    // 33.33%: even the full premium's $63,200 brings $21,064.56, under the line. The full premium, as before.
    expect(at(0.3333)).toMatchObject({ netPremium: 19_200, ptc: 0, belowFloor: true, overCliff: false, gross: expect.closeTo(63_200, 2) as number })
    // 40%: the full premium brings $25,280, over the line, where $2,793.06 is owed; funding only that brings $18,717,
    // under it. 45%: $28,440, then $2,842.67 and $21,079. No premium fits its own income, so the full one is paid.
    for (const share of [0.4, 0.45]) {
      expect(at(share), `${share}`).toMatchObject({ netPremium: 19_200, ptc: 0, overCliff: false, gross: 63_200 })
    }
    // 49.55%: P = 2,400 + 2.10% × 49.55% × (44,000 + P), so P = 2,857.842 ÷ 0.9895945 = $2,887.89, and it funds it.
    expect(at(0.4955)).toMatchObject({ netPremium: expect.closeTo(2_887.89, 2) as number, belowFloor: false, gross: expect.closeTo(46_887.89, 2) as number })
  })

  it('outside income is checked like every other input', () => {
    expect(() => solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(50_000), Number.NaN)).toThrow(/outsideIncome/)
    expect(() => solveAcaFundedGross(40_000, 24_000, 24_000, FPL2, REVERTED, flatMagi(50_000), -1)).toThrow(/outsideIncome/)
  })

  // U3-exit code-review pilot (correctness-1): the reverted table's applicable % JUMPS at 133% FPL
  // (2.10→3.14), so the residual netPremium(P)−P is NOT globally monotone — it jumps UP where MAGI
  // crosses 1.33×FPL, admitting TWO self-consistent roots (an under-133% one at 2.10% and an over-133%
  // one at 3.14%). The prior single bisection converged to a bracketing-dependent (here, the more
  // expensive over-133%) root. The segmented solver must find BOTH and return the CHEAPEST feasible —
  // the rational household's equilibrium, the cost-correct direction.
  it('the 133%-FPL applicable-% discontinuity: picks the CHEAPER under-133% equilibrium, not the over-133% one', () => {
    // MAGI(P) = baseNet + P (linearMagi slope 1). FPL(2) = 21,150 ⇒ 133% FPL = 28,129.50. baseNet 27,400
    // ⇒ MAGI spans [27,400, 31,400], straddling 133%. SLCSP = enrolled = 4,000 ⇒ netPremium = applicable%×MAGI.
    //   UNDER-133% root (2.10%): P = 0.021×(27,400+P)/(1) ⇒ 0.979P = 575.40 ⇒ P = 587.7426, MAGI = 27,987.7426.
    //   OVER-133% root (≈3.14%+ interp): a SEPARATE, more expensive self-consistent equilibrium (~888) —
    //   what the un-segmented single bisection converged to. The cheapest feasible is the under-133% one.
    const r = solveAcaFundedGross(27_400, 4_000, 4_000, FPL2, REVERTED, linearMagi(0, 1), 0)
    expect(r.overCliff).toBe(false)
    expect(r.belowFloor).toBe(false)
    // THE regression assertion: the converged MAGI is on the CHEAP (under-133%) side. The prior single
    // bisection landed ABOVE 28,129.50 (the over-133% root) — this fails on the un-segmented solver.
    expect(r.magi).toBeLessThan(1.33 * FPL2)
    expect(r.netPremium).toBeCloseTo(587.7426, 2)
    expect(r.magi).toBeCloseTo(27_987.7426, 1)
    expect(r.gross).toBeCloseTo(27_987.7426, 1) // baseNet + netPremium (linearMagi: gross = the funded net)
    // SELF-CONSISTENCY (a true equilibrium): the net premium implied at the converged MAGI by the
    // independently-tested slidingScalePtc equals the returned net premium.
    const impliedPtc = slidingScalePtc(r.magi, 4_000, FPL2, REVERTED)
    const impliedNet = Math.max(0, 4_000 - Math.min(impliedPtc, 4_000))
    expect(impliedNet).toBeCloseTo(r.netPremium, 4)
  })
})

// ---------------------------------------------------------------------------
// P1·U3 · M4 — the post-65 IRMAA surcharge + full Medicare cost (pure step function).
//
// Externally-derived (DND/012): every expected dollar below is hand-computed from the committed
// `irmaa` constant + `partB2026.standardPremiumMonthly`, never by re-running the function under test.
// The threshold INPUTS are read FROM the constant (the single-source copyGuard forbids re-typing a
// dated figure — CLAUDE.md), and the boundary is probed at threshold and threshold+1; the expected
// SURCHARGES (95.7 = 81.2+14.5 etc.) are hand-summed literals, an independent check.
//
// IRMAA is a PURE STEP function: tiers 1–4 apply when IRMAA-MAGI STRICTLY EXCEEDS their line
// (lower-bound-EXCLUSIVE, the statute's "more than"; $1 over → the FULL tier — research §4c, insight
// 013); the TOP tier applies AT its line ("at least" — the inclusive arm below). The combined
// per-person monthly surcharge is Part B + Part D; the full annual cost adds the income-INVARIANT
// base Part B premium and scales by the Medicare-enrolled (65+) count × 12. The thresholds are
// INTEGER dollars, so NO ceil/round "for noise" is applied (insight 012 — a provable no-op on a
// `> N` branch); the conservative direction is inherent in the step.
//
//   Tier   Part B surch + Part D surch = combined monthly
//   1       81.2 + 14.5  =  95.7
//   2       (tier-2 B) + 37.5  = 240.4
//   3       324.6 + 60.4  = 385.0
//   4       446.3 + 83.3  = 529.6
//   5       487.0 + 91.0  = 578.0   (the frozen top tier breaks MFJ = 2×single)
// ---------------------------------------------------------------------------

// The identity frame (MAGI 2024 → bill 2026: the pinned lines) — these are anchor-year fixtures; the
// price frame has its own block below (irmaaScheduleAsCompared).
const IRMAA = irmaaScheduleAsCompared(irmaa.value, 2024, 0)
const PARTB_BASE = partB2026.value.standardPremiumMonthly // read, never re-typed (copyGuard)
// Threshold inputs read from the constant (single-source); +1 probes the exclusive boundary.
const T = IRMAA.tiers
const singleThresh = (i: number) => T[i]!.singleMagiThreshold
const mfjThresh = (i: number) => T[i]!.mfjMagiThreshold

// ---------------------------------------------------------------------------
// Gap 6's U12 — the marketplace limit by COVERAGE year. Expected figures typed from the primary sources (HHS's 2025
// and 2026 poverty guidelines, 90 FR / 91 FR 1797; Rev. Proc. 2025-25 and 2026-26 §3.01) and the price index's own
// published input (the 2026 Social Security Trustees Report's CPI index, 2.41% a year, `medicareCostTrend.cpiNearTermAvg`),
// never by calling the helper on both sides (DND 012).
// ---------------------------------------------------------------------------
describe('gap 6’s U12 — the poverty line and the contribution table keyed by coverage year', () => {
  // The engine's dollars are 2026's; 2027's price level is one year of the Trustees' near-term rate.
  const LEVEL_2027 = 1 + 0.0241
  const LIMIT_2_2027 = (4 * 21_640) / LEVEL_2027 // $86,560 nominal ÷ 1.0241 ≈ $84,523.00
  const LIMIT_1_2027 = (4 * 15_960) / LEVEL_2027 // $63,840 nominal ÷ 1.0241 ≈ $62,337.66

  it('the published inputs: the index’s 2027 rate is the Trustees’ 2.41%, and 2027’s limit for two is about $77 under 2026’s', () => {
    expect(medicareCostTrend.value.cpiNearTermAvg).toBe(0.0241)
    expect(LIMIT_2_2027).toBeCloseTo(84_522.995801, 5)
    expect(LIMIT_1_2027).toBeCloseTo(62_337.662338, 5)
    expect(84_600 - LIMIT_2_2027).toBeCloseTo(77.004, 2)
  })

  it('coverage 2026 reads exactly today’s figures: the 2025 guidelines, a limit of $84,600 for two and $62,600 for one', () => {
    expect(fplForHousehold(2, 2026, 0)).toBe(21_150)
    expect(4 * fplForHousehold(2, 2026, 0)).toBe(84_600)
    expect(4 * fplForHousehold(1, 2026, 0)).toBe(62_600)
    expect(acaTableForCoverageYear(false, 2026)).toBe(acaApplicablePercentage.value)
  })

  it('coverage 2027 reads the 2026 guidelines in nominal dollars, deflated by 2027’s price level: $86,560 and $63,840 nominal', () => {
    expect(4 * fplForHousehold(2, 2027, 0)).toBeCloseTo(LIMIT_2_2027, 6)
    expect(4 * fplForHousehold(1, 2027, 0)).toBeCloseTo(LIMIT_1_2027, 6)
    // A household of four: 15,960 + 3 × 5,680 = 33,000 nominal.
    expect(fplForHousehold(4, 2027, 0)).toBeCloseTo(33_000 / LEVEL_2027, 6)
  })

  it('past the newest row the poverty line holds flat in real dollars; a year before the oldest row reads the oldest', () => {
    for (const year of [2028, 2031, 2050]) {
      expect(fplForHousehold(2, year, 0), `${year}`).toBe(fplForHousehold(2, 2027, 0))
    }
    for (const year of [2020, 2024, 2025]) {
      expect(fplForHousehold(2, year, 0), `${year}`).toBe(21_150)
      expect(acaTableForCoverageYear(false, year), `${year}`).toBe(acaApplicablePercentage.value)
    }
    expect(() => fplForHousehold(2, 2027.5, 0)).toThrow(/integer calendar year/)
    expect(() => fplForHousehold(2, Number.NaN, 0)).toThrow(/integer calendar year/)
  })

  it('the 2027 contribution table is Rev. Proc. 2026-26’s: bands as published, its top band 10.22%', () => {
    const t = acaTableForCoverageYear(false, 2027)
    expect(t.bands.map((b) => [b.fplFractionLow, b.fplFractionHigh, b.applicablePctLow, b.applicablePctHigh])).toEqual([
      [0, 1.33, 2.15, 2.15],
      [1.33, 1.5, 3.23, 4.3],
      [1.5, 2.0, 4.3, 6.78],
      [2.0, 2.5, 6.78, 8.66],
      [2.5, 3.0, 8.66, 10.22],
      [3.0, 4.0, 10.22, 10.22],
    ])
    expect(t.cliffFplFraction).toBe(4.0)
    expect(t.eligibilityFloorFplFraction).toBe(1.0)
    // 350% of the poverty line sits in the flat top band: 10.22%.
    expect(applicableContributionFraction(3.5, t)).toBeCloseTo(0.1022, 10)
  })

  it('past the newest table the household’s share grows by premiums over income per person, one step per earlier year (26 U.S.C. §36B(b)(3)(A)(ii)(I))', () => {
    // CMS, private insurance per enrollee over GDP per person, 2026 to 2034: (13,155 / 9,222) / (124,127 / 93,752), an
    // eighth root, 0.94% a year. Coverage year Y reads the growth of the years 2027 to Y − 1.
    const perYear = 1.0094
    expect((13_155 / 9_222 / (124_127 / 93_752)) ** (1 / 8)).toBeCloseTo(perYear, 4)
    const top = (year: number) => acaTableForCoverageYear(false, year).bands[5]!.applicablePctHigh
    expect(top(2028)).toBeCloseTo(10.22 * perYear, 9) // ≈ 10.32%
    expect(top(2035)).toBeCloseTo(10.22 * perYear ** 8, 9) // ≈ 11.01%
    expect(top(2035)).toBeCloseTo(11.01, 2)
    // 2036 is the last year at 0.94%; 2037's step sits one fourteenth of the way to 2050's 0.7%.
    expect(top(2038) / top(2037)).toBeCloseTo(1 + 0.0094 - 0.0024 / 14, 9)
    // Every percentage grows alike; the bands' edges, the 400% limit and the 100% floor are the law's own and hold.
    const t = acaTableForCoverageYear(false, 2028)
    const published: ReadonlyArray<readonly [number, number]> = [[2.15, 2.15], [3.23, 4.3], [4.3, 6.78], [6.78, 8.66], [8.66, 10.22], [10.22, 10.22]]
    published.forEach(([low, high], i) => {
      expect(t.bands[i]!.applicablePctLow).toBeCloseTo(low * perYear, 9)
      expect(t.bands[i]!.applicablePctHigh).toBeCloseTo(high * perYear, 9)
    })
    expect(t.bands.map((b) => [b.fplFractionLow, b.fplFractionHigh])).toEqual(acaApplicablePercentage2027.value.bands.map((b) => [b.fplFractionLow, b.fplFractionHigh]))
    expect([t.cliffFplFraction, t.eligibilityFloorFplFraction]).toEqual([4.0, 1.0])
  })

  it('premiums outgrow prices: the published 2027 step, 2.2% a year to 2036, then easing; a quote starts growing the year after it was typed', () => {
    // KFF's benchmark at age 40, $624 a month in 2026 and $703 in 2027, over the year's 2.41% price rise: 10.0% real.
    const step2027 = 703 / 624 / 1.0241
    expect(step2027).toBeCloseTo(1.1001, 4)
    const from2026 = marketplaceGrowthFactors(2026, 80)
    expect(from2026[0]).toBe(1)
    expect(from2026[1]).toBeCloseTo(step2027, 9)
    expect(from2026[2]).toBeCloseTo(step2027 * 1.022, 9)
    expect(from2026[10]).toBeCloseTo(step2027 * 1.022 ** 9, 9) // 2036
    expect(from2026[17]! / from2026[16]!).toBeCloseTo(1.0205, 9) // 2043, halfway from 2.2% (2036) to 1.9% (2050)
    expect(from2026[24]! / from2026[23]!).toBeCloseTo(1.019, 9) // 2050
    expect(from2026[74]! / from2026[73]!).toBeCloseTo(1.017, 9) // 2100
    expect(from2026[79]! / from2026[78]!).toBeCloseTo(1.017, 9) // past the last pin, its rate
    // A quote typed in 2027 is a 2027 price, so the published step is behind it.
    expect(marketplaceGrowthFactors(2027, 3)[0]).toBe(1)
    expect(marketplaceGrowthFactors(2027, 3)[1]).toBeCloseTo(1.022, 9)
    // A plan built before the price path begins (2026) grows from 2026, as its other dollars do.
    expect(marketplaceGrowthFactors(2023, 5).slice(0, 4)).toEqual([1, 1, 1, 1])
    expect(marketplaceGrowthFactors(2023, 5)[4]).toBeCloseTo(step2027, 9)
  })

  it('the extras grow by parts: the drug plan on its printed premiums (the 2030 step), the supplement on Medicare’s cost sharing', () => {
    // 2027 by hand: 41.33 ÷ 38.99 ÷ 1.0241 = 1.03507 on $38.99 of the $243.99, 1.017 on the other $205.
    expect(medicareExtrasGrowth(2026, 2027)).toBeCloseTo((38.99 * (41.33 / 38.99 / 1.0241) + 205 * 1.017) / 243.99, 12)
    // The later years worked apart from the engine (python, the same published rows).
    for (const [year, factor] of [[2030, 1.15565], [2035, 1.23523], [2050, 1.70676], [2056, 1.86168]] as const) expect(medicareExtrasGrowth(2026, year), `${year}`).toBeCloseTo(factor, 5)
    // Today's figure holds through the year it was typed: the plan's own year, or 2026 for an older plan.
    expect([medicareExtrasGrowth(2026, 2026), medicareExtrasGrowth(2023, 2025), medicareExtrasGrowth(2030, 2030)]).toEqual([1, 1, 1])
    expect(medicareExtrasGrowth(2030, 2031)).toBeCloseTo((38.99 * (71.27 / 68.93 / 1.0241) + 205 * 1.017) / 243.99, 12)
  })

  it('out-of-pocket medical grows on each person’s own age: 1.6% a year before 65, Medicare’s cost sharing from 65', () => {
    const solo = outOfPocketGrowthFactors(2026, [60], 12)
    expect(solo[0]).toBe(1)
    expect(solo[4]).toBeCloseTo(1.016 ** 4, 12) // 64 in 2030
    expect(solo[5]).toBeCloseTo(1.016 ** 4 * 1.017, 12) // 65 in 2031
    expect(solo[10]).toBeCloseTo(1.016 ** 4 * 1.017 ** 5 * 1.023, 12) // 2036, the second rate
    expect(outOfPocketGrowthFactors(2026, [60, 66], 2)[1]).toBeCloseTo((1.016 + 1.017) / 2, 12)
  })

  it('the enhanced regime’s table is statutory and never keyed; its poverty-line denominator is', () => {
    for (const year of [2026, 2027, 2040]) expect(acaTableForCoverageYear(true, year)).toBe(acaApplicablePercentageEnhanced.value)
  })

  it('the raw compare: income $0.50 under a deflated limit keeps the discount, $0.50 over loses it (a ceil read the under year as over)', () => {
    const fpl2 = fplForHousehold(2, 2027, 0)
    const table = acaTableForCoverageYear(false, 2027)
    const under = LIMIT_2_2027 - 0.5 // ≈ 84,522.496: a ceil rounds it to 84,523, over the ≈ 84,522.996 limit
    expect(Math.ceil(under)).toBeGreaterThan(LIMIT_2_2027)
    const kept = solveAcaFundedGross(40_000, 24_000, 24_000, fpl2, table, flatMagi(under), 0)
    expect(kept.overCliff).toBe(false)
    // Just under 400% of the poverty line: the flat top band, 10.22% × MAGI (Rev. Proc. 2026-26 §3.01).
    expect(kept.ptc).toBeCloseTo(24_000 - 0.1022 * under, 4) // ≈ $15,361.80
    expect(kept.netPremium).toBeCloseTo(0.1022 * under, 4)
    const lost = solveAcaFundedGross(40_000, 24_000, 24_000, fpl2, table, flatMagi(LIMIT_2_2027 + 0.5), 0)
    expect(lost.overCliff).toBe(true)
    expect(lost.ptc).toBe(0)
    expect(lost.netPremium).toBe(24_000)
  })
})

describe('healthOverlay — M4: irmaaTierSurchargeMonthly (the pure per-person step function)', () => {
  it('returns 0 below the first tier (the base/standard tier is implicit — no surcharge)', () => {
    expect(irmaaTierSurchargeMonthly(singleThresh(0) - 9_000, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0)
    expect(irmaaTierSurchargeMonthly(singleThresh(0) - 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0)
    expect(irmaaTierSurchargeMonthly(mfjThresh(0) - 1, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0)
  })

  it('a tier-1–4 line is lower-bound-EXCLUSIVE: AT the line = no surcharge, $1 OVER = the full tier (insight 013)', () => {
    expect(irmaaTierSurchargeMonthly(singleThresh(0), 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0) // exactly at → not exceeded
    expect(irmaaTierSurchargeMonthly(singleThresh(0) + 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(95.7, 6) // $1 over → tier 1
    expect(irmaaTierSurchargeMonthly(mfjThresh(0), 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0)
    expect(irmaaTierSurchargeMonthly(mfjThresh(0) + 1, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(95.7, 6)
  })

  it('selects the HIGHEST tier that applies (single schedule)', () => {
    expect(irmaaTierSurchargeMonthly(singleThresh(1), 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(95.7, 6) // AT tier-2 edge ⇒ still tier 1
    expect(irmaaTierSurchargeMonthly(singleThresh(1) + 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(240.4, 6) // tier 2
    expect(irmaaTierSurchargeMonthly(singleThresh(2) + 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(385.0, 6) // tier 3
    expect(irmaaTierSurchargeMonthly(singleThresh(3) + 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(529.6, 6) // tier 4
    expect(irmaaTierSurchargeMonthly(singleThresh(4) + 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(578.0, 6) // tier 5
  })

  it('MFJ uses the doubled thresholds (tiers 1–4) — a couple-income that is tier 2 single is below tier 1 MFJ', () => {
    // A MAGI between the single tier-2 edge and the MFJ tier-1 edge: single → tier 2, MFJ → 0.
    const m = singleThresh(1) + 1 // > single tier-2 edge, and (= 137,001) < MFJ tier-1 edge (218,000)
    expect(irmaaTierSurchargeMonthly(m, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(240.4, 6)
    expect(irmaaTierSurchargeMonthly(m, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBe(0)
  })

  it('the FROZEN top tier breaks MFJ = 2×single (the top MFJ edge is NOT 2× the single edge)', () => {
    // Just over the top MFJ edge → tier 5. If that edge were 2×single, this MAGI would be only tier 4.
    expect(irmaaTierSurchargeMonthly(mfjThresh(4) + 10_000, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(578.0, 6)
    expect(irmaaTierSurchargeMonthly(mfjThresh(3) + 10_000, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(529.6, 6) // tier 4 (not yet top)
    // The structural fact the freeze creates: the top MFJ edge is strictly below 2× the top single edge.
    expect(mfjThresh(4)).toBeLessThan(2 * singleThresh(4))
  })

  it('the TOP tier is lower-bound-INCLUSIVE by statute: a MAGI exactly ON the line bills the 85 % tier (42 U.S.C. §1395r(i)(3)(C)(i)(III) + (ii))', () => {
    // The statute's own words, read at the primary source 2026-09-26 (law.cornell.edu): "More than $160,000
    // but less than $500,000 — 80 percent · At least $500,000 — 85 percent", and for a joint return the
    // second-to-last row's dollar amount is 150 % (not 2×) — $750,000. The lines are typed HERE from the
    // statute (DND-012), never read from the schedule under test. Tiers 1–4 read "more than", so they keep
    // their exclusive lower bound (the arm above).
    const TOP_SINGLE_LINE = 500_000
    const TOP_MFJ_LINE = 1.5 * 500_000
    expect(singleThresh(4)).toBe(TOP_SINGLE_LINE) // the constant IS the statute's line (frozen through 2027)
    expect(mfjThresh(4)).toBe(TOP_MFJ_LINE)
    // ON the line → the top tier (487.0 Part B + 91.0 Part D, hand-summed from the CMS 2026 releases).
    expect(irmaaTierSurchargeMonthly(TOP_MFJ_LINE, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(578.0, 6)
    expect(irmaaTierSurchargeMonthly(TOP_SINGLE_LINE, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(578.0, 6)
    // One whole dollar under → still tier 4 (446.3 + 83.3).
    expect(irmaaTierSurchargeMonthly(TOP_MFJ_LINE - 1, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(529.6, 6)
    expect(irmaaTierSurchargeMonthly(TOP_SINGLE_LINE - 1, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toBeCloseTo(529.6, 6)
  })

  it('the inclusivity is DECLARED per tier on the schedule — only the top tier, never an index hard-coded in the walk', () => {
    expect(T.map((t) => t.lowerBoundInclusive)).toEqual([false, false, false, false, true])
    // A schedule that declared tier 1 inclusive would bill ON tier 1's line — the walk reads the flag.
    const tier1Inclusive = { ...IRMAA, tiers: T.map((t, i) => (i === 0 ? { ...t, lowerBoundInclusive: true } : t)) }
    expect(irmaaTierSurchargeMonthly(mfjThresh(0), 'mfj', tier1Inclusive, IRMAA_ANCHOR_SCALES)).toBeCloseTo(95.7, 6)
  })

  it('R19: a non-finite MAGI fails LOUD before any tier comparison (insight 010 — every compare with NaN is false)', () => {
    expect(() => irmaaTierSurchargeMonthly(NaN, 'single', IRMAA, IRMAA_ANCHOR_SCALES)).toThrow(/finite/)
    expect(() => irmaaTierSurchargeMonthly(Infinity, 'mfj', IRMAA, IRMAA_ANCHOR_SCALES)).toThrow(/finite/)
  })
})

// ---------------------------------------------------------------------------
// The IRMAA lines AS COMPARED (the price-frame Tier 1, 2026-09-26). The legal test is nominal MAGI(Y−2)
// against nominal line(Y) (§1395r(i)(4)(B)(i)); the engine's MAGI is REAL, so the matching real line is
// nominal(Y) ÷ index(Y − 2). nominal(Y) per §1395r(i)(5), read at the primary 2026-12-04 (gap 6's U5 step (2)):
//   tiers 1–4 (A): the statute's own amount ($85,000 / $107,000 / $133,500 / $160,000, (2)(A) and
//     (3)(C)(i)(III)) × the 12-month CPI-U average ending August of Y−1 over the one ending August 2018, (B)
//     rounded to the nearest $1,000 AFTER, joint = 2× the rounded single (i)(3)(C)(ii);
//   top (C): $500,000 through 2027, then × the average ending August of Y−1 over August 2026, rounded, joint 150 %.
// Two hand oracles, each independent of the engine on its own axis (insight 137):
//   - realized years: the tables CMS PRINTED, typed from cms.gov (the fact sheets "20xx Medicare Parts A & B Premiums
//     and Deductibles", 2020–2027, read 2026-12-04; 2027's also matches SSA's POMS HI 01101.020) — the line every
//     bill CMS sends is drawn on, so it witnesses the form, the BLS figures and CMS's rounding at once;
//   - projected years: the GROWTH COUNTED in Augusts past the newest realized window (August 2026), each one year of
//     the Trustees' near-term rate (READ, never re-typed), never read off the engine's index (insight 138). The
//     realized ratio A(2026) / A(2018) is the mean of each window's published months, summed here.
// Only the MAGI year's price LEVEL is the index's convention: 1 at and before the 2026 anchor, (1 + r)^n after.
// ---------------------------------------------------------------------------
describe('the IRMAA lines AS COMPARED for a bill year (irmaaScheduleAsCompared)', () => {
  const r = medicareCostTrend.value.cpiNearTermAvg
  const level = (y: number) => (y <= 2026 ? 1 : (1 + r) ** (y - 2026))
  const round1000 = (x: number) => Math.round(x / 1_000) * 1_000
  const RAW = irmaa.value
  // 2026's printed row is the pinned table itself: typed from CMS's 2026 fact sheet into the constants module and pinned
  // figure by figure there (constants.shape.test.ts); the single-source gate forbids re-typing it here.
  const pinned2026 = RAW.tiers.slice(0, 4).map((t) => t.singleMagiThreshold) as unknown as readonly [number, number, number, number]
  const pinned2026Joint = RAW.tiers.slice(0, 4).map((t) => t.mfjMagiThreshold) as unknown as readonly [number, number, number, number]
  const TOP_JOINT = 1.5 * 500_000
  // Typed in THOUSANDS (every printed line is a whole thousand): 2020's tier 2 ($109,000 / $218,000) shares its digits
  // with 2026's tier 1, which the single-source gate reserves for the constants module.
  type Row = readonly [number, number, number, number]
  const thousands = (row: Row): Row => row.map((v) => v * 1_000) as unknown as Row
  /** CMS's printed single lines, tiers 1–4, by bill year (the top is $500,000 / 150 % joint in every one of them). */
  const CMS_PRINTED: Readonly<Record<number, Row>> = {
    2020: thousands([87, 109, 136, 163]),
    2021: thousands([88, 111, 138, 165]),
    2022: thousands([91, 114, 142, 170]),
    2023: thousands([97, 123, 153, 183]),
    2024: thousands([103, 129, 161, 193]),
    2025: thousands([106, 133, 167, 200]),
    2026: pinned2026,
    2027: thousands([112, 141, 177, 212]),
  }
  /** CMS's printed JOINT lines, tiers 1–4 — typed separately from the single ones, so the 2× rule is witnessed too. */
  const CMS_PRINTED_JOINT: Readonly<Record<number, Row>> = {
    2020: thousands([174, 218, 272, 326]),
    2021: thousands([176, 222, 276, 330]),
    2022: thousands([182, 228, 284, 340]),
    2023: thousands([194, 246, 306, 366]),
    2024: thousands([206, 258, 322, 386]),
    2025: thousands([212, 266, 334, 400]),
    2026: pinned2026Joint,
    2027: thousands([224, 282, 354, 424]),
  }
  const windowMean = (augustYear: number): number => {
    const months = cpiUAugustWindows.value.find((w) => w.augustYear === augustYear)!.septemberToAugust.filter((v): v is number => v !== null)
    return months.reduce((s, v) => s + v, 0) / months.length
  }
  /** Four decimal places, as CMS carries the factor (the only simple rule that prints every table below). */
  const round4 = (x: number) => Math.round(x * 10_000) / 10_000
  const realized = windowMean(2026) / windowMean(2018)

  it('the statute’s form reproduces EVERY table CMS printed, 2020–2027: four indexed tiers × eight years = 32 single lines to the dollar, each joint line twice its single, the top $500,000 / $750,000 throughout', () => {
    for (const [year, printed] of Object.entries(CMS_PRINTED)) {
      const y = Number(year)
      expect(RAW.tiers.slice(0, 4).map((t) => irmaaStatuteSingleLine(t, RAW, y, 0)), `bill ${y}`).toEqual(printed)
      expect(printed.map((s) => 2 * s), `bill ${y} joint = 2× single (i)(3)(C)(ii)`).toEqual(CMS_PRINTED_JOINT[y])
      expect(irmaaStatuteSingleLine(RAW.tiers[4]!, RAW, y, 0), `bill ${y} top`).toBe(500_000)
    }
  })

  it('bill 2026’s pinned lines ARE the statute’s 2026 output (one rule; the pinned table is its 2026 statement, pinned equal)', () => {
    expect(RAW.billYear).toBe(2026)
    expect(RAW.tiers.map((t) => irmaaStatuteSingleLine(t, RAW, 2026, 0))).toEqual(RAW.tiers.map((t) => t.singleMagiThreshold))
  })

  it('bill 2026 and earlier (MAGI ≤ 2024): every compared line is the pinned 2026 line — the lines’ own year, the identity frame, and an aged plant’s clamped frame', () => {
    for (const magiYear of [2018, 2022, 2024]) {
      const c = irmaaScheduleAsCompared(RAW, magiYear, 0)
      expect(c.tiers.map((t) => t.singleMagiThreshold), `MAGI ${magiYear}`).toEqual(RAW.tiers.map((t) => t.singleMagiThreshold))
      expect(c.tiers.map((t) => t.mfjMagiThreshold), `MAGI ${magiYear}`).toEqual(RAW.tiers.map((t) => t.mfjMagiThreshold))
    }
  })

  it('bill year 2027 (MAGI 2025): the compared lines are CMS’s printed 2027 table to the dollar — tier 3 $177,000 / $354,000, where compounding the rounded 2026 line by the Trustees’ 2.41 % prints $175,000; the top still frozen', () => {
    const c = irmaaScheduleAsCompared(RAW, 2025, 0)
    expect(c.tiers.slice(0, 4).map((t) => t.singleMagiThreshold)).toEqual(CMS_PRINTED[2027])
    expect(c.tiers.slice(0, 4).map((t) => t.mfjMagiThreshold)).toEqual(CMS_PRINTED_JOINT[2027])
    expect([c.tiers[4]!.singleMagiThreshold, c.tiers[4]!.mfjMagiThreshold]).toEqual([500_000, TOP_JOINT])
    // ⚑ NEGATIVE (the register's *The Medicare surcharge lines are compounded from the rounded 2026 line…*): the old form.
    expect(round1000(pinned2026[2] * (1 + r)), 'the compounded form at 2.41 %').toBe(175_000)
    // …and compounding cannot be rescued by the realized index: the realized growth puts tier 1 a step over CMS.
    expect(round1000(pinned2026[0] * (windowMean(2026) / windowMean(2025))), 'the compounded form at the realized rise').toBe(113_000)
  })

  it('the October 2025 gap: the August-2026 window averages its ELEVEN published months; filling October from a neighbour, or the factor at full precision, misprints CMS’s 2027 table', () => {
    const w2026 = cpiUAugustWindows.value.find((w) => w.augustYear === 2026)!.septemberToAugust
    expect(w2026.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0), 'only October (index 1) is missing').toEqual([1])
    expect(cpiUAugustWindows.value.filter((w) => w.augustYear !== 2026).every((w) => w.septemberToAugust.every((v) => v !== null))).toBe(true)
    expect(cpiUAugustAverage(2026, 0)).toBeCloseTo(windowMean(2026), 9)
    const tiers = [85_000, 107_000, 133_500, 160_000]
    const lines = (factor: number) => tiers.map((a) => round1000(a * factor))
    expect(lines(round4(realized)), 'eleven months, four places: CMS').toEqual(CMS_PRINTED[2027])
    expect(lines(realized)[1], 'full precision prints tier 2 a step high').toBe(142_000)
    const sum11 = windowMean(2026) * 11
    for (const october of [w2026[0]!, w2026[2]!, (w2026[0]! + w2026[2]!) / 2]) {
      const filled = (sum11 + october) / 12 / windowMean(2018)
      expect(lines(round4(filled)).slice(2), `October filled with ${october}`).toEqual([176_000, 211_000])
    }
  })

  it('bill year 2028 (MAGI 2026): tiers 1–4 = amount × round4(A(2026)/A(2018) × (1 + r)) — one projected August past the newest window: tier 1 $115,000 / $230,000; the top $500,000 × round4(1 + r) = $512,000 / $768,000 (150 %)', () => {
    const c = irmaaScheduleAsCompared(RAW, 2026, 0)
    const factor = round4(realized * (1 + r))
    expect(round1000(85_000 * factor)).toBe(115_000)
    RAW.tiers.slice(0, 4).forEach((t, k) => {
      expect(c.tiers[k]!.singleMagiThreshold, `tier ${k + 1} single`).toBe(round1000(t.statuteSingleAmount * factor) / level(2026))
    })
    expect(c.tiers[0]!.mfjMagiThreshold).toBe(230_000)
    expect(c.tiers[4]!.singleMagiThreshold).toBe(round1000(500_000 * round4(1 + r)))
    expect(c.tiers[4]!.singleMagiThreshold).toBe(512_000)
    expect(c.tiers[4]!.mfjMagiThreshold).toBe(768_000) // 1.5 × 512,000
  })

  it('a far bill year (2034, MAGI 2032): tiers 1–4 carry SEVEN projected Augusts past the realized August 2026 (from the 2018 base), the top the same seven (from its own 2026 base), each over index(2032); never the bill year’s frame', () => {
    const c = irmaaScheduleAsCompared(RAW, 2032, 0)
    const projected = (1 + r) ** (2033 - 2026)
    RAW.tiers.forEach((t, k) => {
      const factor = round4(t.lineIndexing === 'frozen-then-cpi' ? projected : realized * projected)
      const nominalSingle = round1000(t.statuteSingleAmount * factor)
      expect(c.tiers[k]!.singleMagiThreshold, `tier ${k + 1} single`).toBeCloseTo(nominalSingle / level(2032), 6)
      // ⚑ NEGATIVE (the refuted 2026-09-25 build): deflating by the BILL year's index lands BELOW the anchor.
      expect(c.tiers[k]!.singleMagiThreshold).toBeGreaterThan(nominalSingle / level(2034))
    })
  })

  it('the builder refuses what the statute never priced: a bill year before the five-tier table (2019), a CPI window before August 2018', () => {
    expect(irmaaStatuteSingleLine(RAW.tiers[0]!, RAW, 2019, 0), '2019: the amount itself ((A) skips 2018 and 2019)').toBe(85_000)
    expect(() => irmaaStatuteSingleLine(RAW.tiers[0]!, RAW, 2018, 0)).toThrow(/2019/)
    expect(() => cpiUAugustAverage(2017, 0)).toThrow(/August 2018/)
    expect(() => cpiUAugustAverage(2026.5, 0)).toThrow(/integer/)
  })

  it('the top tier stays FROZEN nominal through 2027: bill 2027 (MAGI 2025) still compares $750,000 MFJ', () => {
    expect(irmaaScheduleAsCompared(RAW, 2025, 0).tiers[4]!.mfjMagiThreshold).toBe(1.5 * 500_000)
  })

  it('the compared schedule carries its MAGI year and ONE nominal dollar in real terms (the inclusive line’s last safe dollar is one NOMINAL dollar under it)', () => {
    const c = irmaaScheduleAsCompared(RAW, 2030, 0)
    expect(c.comparedAtMagiYear).toBe(2030)
    expect(c.oneNominalDollarReal).toBeCloseTo(1 / level(2030), 12)
  })

  it('the bill through the compared schedule: $220,000 MFJ of 2025 MAGI and $228,000 of 2026 MAGI owe NOTHING (the real lines are $224,000 / $230,000) — where the anchor lines, and the one-CPI-year-low frame, billed tier 1', () => {
    expect(irmaaTierSurchargeMonthly(220_000, 'mfj', irmaaScheduleAsCompared(RAW, 2025, 0), IRMAA_ANCHOR_SCALES)).toBe(0)
    expect(irmaaTierSurchargeMonthly(228_000, 'mfj', irmaaScheduleAsCompared(RAW, 2026, 0), IRMAA_ANCHOR_SCALES)).toBe(0)
    expect(irmaaTierSurchargeMonthly(220_000, 'mfj', irmaaScheduleAsCompared(RAW, 2024, 0), IRMAA_ANCHOR_SCALES)).toBeCloseTo(95.7, 6)
  })

  it('a non-integer MAGI year fails LOUD (never a silent identity)', () => {
    expect(() => irmaaScheduleAsCompared(RAW, 2026.5, 0)).toThrow(/integer/)
  })

  it('the RAW schedule is not a compared one — the type refuses it, and a cast that smuggles it in fails LOUD at runtime', () => {
    // @ts-expect-error — IrmaaSchedule lacks the compared brand (a reader that forgot the price frame does not compile)
    expect(() => irmaaTierSurchargeMonthly(1, 'mfj', RAW, IRMAA_ANCHOR_SCALES)).toThrow(/AS COMPARED/)
  })
})

describe('healthOverlay — M4: medicareAnnualCost (base Part B + IRMAA surcharge) × enrolled × 12', () => {
  it('below the first tier: only the income-invariant base Part B premium (no surcharge)', () => {
    // 1 enrolled, MAGI below tier 1: PARTB_BASE × 12 (no surcharge).
    expect(medicareAnnualCost(singleThresh(0) - 9_000, 'single', 1, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)).toBeCloseTo(PARTB_BASE * 12, 6)
  })

  it('tier 1 single: (base + surcharge 95.7) × 12 per person', () => {
    // MAGI just over tier-1 edge → (PARTB_BASE + 95.7) × 12.
    expect(medicareAnnualCost(singleThresh(0) + 1, 'single', 1, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)).toBeCloseTo((PARTB_BASE + 95.7) * 12, 6)
  })

  it('per-person scaling: a couple both enrolled pays exactly twice (×count, never hardcoded ×2)', () => {
    // MFJ, MAGI just over tier-2 edge → surcharge 240.4; (base + 240.4) × 12 per person; ×2 for two enrolled.
    const m = mfjThresh(1) + 1
    const one = medicareAnnualCost(m, 'mfj', 1, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)
    const two = medicareAnnualCost(m, 'mfj', 2, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)
    expect(one).toBeCloseTo((PARTB_BASE + 240.4) * 12, 6)
    expect(two).toBeCloseTo(2 * one, 6)
  })

  it('zero enrolled (nobody on Medicare) = zero cost (the pre-65 / reduce-to-spine domain)', () => {
    expect(medicareAnnualCost(mfjThresh(1) + 1, 'mfj', 0, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)).toBe(0)
  })
})

// The pay check's A5 (docs/plans/features/working-year-pay-check-build-spec.md, KTD7): the overlay's year
// charge and the money picture read the bill AND its IRMAA slice, so one tier lookup now feeds both. The
// proof of a pure refactor: a FROZEN copy of the pre-A5 arithmetic (medicareAnnualCost's own formula, and
// the overlay's readout split, a second call at the same arguments), swept over every tier edge.
describe('medicareAnnualCharge — the bill and its IRMAA slice from one tier lookup (A5)', () => {
  const frozenCost = (magi: number, filing: 'single' | 'mfj', count: number, scales: typeof IRMAA_ANCHOR_SCALES): number =>
    count <= 0 ? 0 : count * (PARTB_BASE + irmaaTierSurchargeMonthly(magi, filing, IRMAA, scales)) * 12
  const frozenSurcharge = (magi: number, filing: 'single' | 'mfj', count: number, scales: typeof IRMAA_ANCHOR_SCALES): number =>
    count * irmaaTierSurchargeMonthly(magi, filing, IRMAA, scales) * 12
  // A later bill's scales (non-unit, so every product is a real float multiply), shaped like the anchor's.
  const LATER = { partB: 1.237, partDByTier: IRMAA_ANCHOR_SCALES.partDByTier.map((s, k) => s * (1.05 + k / 100)) }

  it('the bill and the slice are Object.is the pre-A5 arithmetic at every tier edge, both filings, one and two enrolled', () => {
    for (const scales of [IRMAA_ANCHOR_SCALES, LATER]) {
      for (const filing of ['single', 'mfj'] as const) {
        const edge = filing === 'single' ? singleThresh : mfjThresh
        const magis = [0, ...T.flatMap((_, i) => [edge(i), edge(i) + 1, edge(i) + 0.37])]
        const slicesReached = new Set<number>()
        for (const magi of magis) {
          for (const count of [1, 2]) {
            const charge = medicareAnnualCharge(magi, filing, count, IRMAA, PARTB_BASE, scales)
            expect(Object.is(charge.cost, frozenCost(magi, filing, count, scales)), `cost ${filing} ${magi} ×${count}`).toBe(true)
            expect(Object.is(charge.surcharge, frozenSurcharge(magi, filing, count, scales)), `slice ${filing} ${magi} ×${count}`).toBe(true)
            expect(Object.is(medicareAnnualCost(magi, filing, count, IRMAA, PARTB_BASE, scales), charge.cost)).toBe(true)
            if (count === 1) slicesReached.add(charge.surcharge)
          }
        }
        // Non-vacuity: no surcharge, and every tier's own.
        expect(slicesReached.size, `${filing}: the base tier and each surcharge tier`).toBe(T.length + 1)
      }
    }
  })

  it('nobody enrolled: no bill and no slice', () => {
    expect(medicareAnnualCharge(mfjThresh(4) + 1, 'mfj', 0, IRMAA, PARTB_BASE, IRMAA_ANCHOR_SCALES)).toEqual({ cost: 0, surcharge: 0 })
  })
})

// ---------------------------------------------------------------------------
// U3 · M5 — hsaQualifiedSpend (the pure qualified-spend cap).
//
// Externally-derived (DND/012): every expected figure is the hand-applied Pub 969
// rule (the qualified set = OOP at any age + Medicare premiums ONLY when the OWNER
// is 65+; the ACA premium is structurally absent from the formula — the trap),
// never a re-run of the function under test.
// ---------------------------------------------------------------------------
describe('U3 · M5 — hsaQualifiedSpend (pure cap goldens, DND/012)', () => {
  it('owner UNDER 65: the cap is OOP alone — Medicare premiums are NOT qualified (the owner-age key)', () => {
    // min(50,000, 8,000 + 0, 60,000) = 8,000 — the 5,000 Medicare cost is excluded while the owner
    // is under 65 (a 65+ SPOUSE does not open the privilege — Pub 969, owner-age-keyed).
    expect(
      hsaQualifiedSpend({ hsaBalance: 50_000, oopMedical: 8_000, medicareCost: 5_000, ownerIs65Plus: false, fundingNeed: 60_000 }),
    ).toBe(8_000)
  })

  it('owner 65+: Medicare premiums join the qualified set', () => {
    // min(50,000, 8,000 + 5,000, 60,000) = 13,000.
    expect(
      hsaQualifiedSpend({ hsaBalance: 50_000, oopMedical: 8_000, medicareCost: 5_000, ownerIs65Plus: true, fundingNeed: 60_000 }),
    ).toBe(13_000)
  })

  it('the balance binds: you cannot spend what you do not have', () => {
    expect(
      hsaQualifiedSpend({ hsaBalance: 3_000, oopMedical: 8_000, medicareCost: 0, ownerIs65Plus: false, fundingNeed: 60_000 }),
    ).toBe(3_000)
  })

  it('the funding need binds: the HSA pays at most what the year actually spends (an incoherent oop > spending stays defined)', () => {
    expect(
      hsaQualifiedSpend({ hsaBalance: 50_000, oopMedical: 40_000, medicareCost: 0, ownerIs65Plus: false, fundingNeed: 10_000 }),
    ).toBe(10_000)
  })

  it('zero OOP + owner under 65 ⇒ zero spend (general spending can NEVER flow through the cap — the laundering floor)', () => {
    expect(
      hsaQualifiedSpend({ hsaBalance: 500_000, oopMedical: 0, medicareCost: 0, ownerIs65Plus: false, fundingNeed: 100_000 }),
    ).toBe(0)
  })

  it('R19: every argument is finiteness-checked FIRST (a NaN propagates through Math.min — insight 010)', () => {
    const good = { hsaBalance: 10_000, oopMedical: 1_000, medicareCost: 0, ownerIs65Plus: false, fundingNeed: 50_000 }
    expect(() => hsaQualifiedSpend({ ...good, hsaBalance: NaN })).toThrow(/hsaBalance/)
    expect(() => hsaQualifiedSpend({ ...good, hsaBalance: -1 })).toThrow(/hsaBalance/)
    expect(() => hsaQualifiedSpend({ ...good, oopMedical: NaN })).toThrow(/oopMedical/)
    expect(() => hsaQualifiedSpend({ ...good, oopMedical: Infinity })).toThrow(/oopMedical/)
    expect(() => hsaQualifiedSpend({ ...good, medicareCost: NaN })).toThrow(/medicareCost/)
    expect(() => hsaQualifiedSpend({ ...good, fundingNeed: NaN })).toThrow(/fundingNeed/)
    expect(() => hsaQualifiedSpend({ ...good, fundingNeed: -5 })).toThrow(/fundingNeed/)
  })
})
