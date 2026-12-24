/**
 * ORACLE CASE (iii) — the ACA 400%-FPL cliff inversion (U14 S2).
 *
 * THE POINT: a conversion filling PAST the cliff LOSES — and a HEALTHCARE-BLIND ranking is
 * SIGN-INVERTED on the same candidates. The blind lens sees only the tax-vs-heir-bracket
 * trade (bigger conversion at 12% fed with hb 0.30 always "wins"); the priced lens sees the
 * over-cliff candidate pay the FULL enrolled premium for every conversion year (the whole
 * PTC gone at $1 over — the discontinuity, never a slope). The fixture asserts BOTH
 * rankings: the true one from the engine's priced surfaces, and the blind counterfactual
 * recomputed from the engine's OWN parallel accounting (terminal + lifetimeNetPremiumReal
 * added back) — the inversion witnessed without fabricating a second engine.
 *
 * THE WORLD: MFJ 60/60 (pre65 = 2 all five years, 2026–2030), fixed-horizon 5, r = 0, paths 2;
 * pre-tax-first (every drawn dollar is ordinary income ⇒ MAGI = gross + conversion — the
 * cleanest MAGI ledger); enrolled premium = SLCSP = 24,000/yr. Spending 60,000.
 * pia 0, gains impossible (the basis sits above the value through the horizon’s price rise (`handBasisAboveValue`), and taxable is never even drawn), rmd 0.
 *
 * THE MARKETPLACE LIMIT BY COVERAGE YEAR (gap 6's U12, re-derived 2026-12-04): each year reads its own coverage year's
 * poverty line and contribution table:
 *  - 2026: the 2025 HHS guidelines, FPL(2) = 15,650 + 5,500 = 21,150 ⇒ cliff = 4.0 × 21,150 = 84,600; Rev. Proc.
 *    2025-25's flat top band k = 9.96%.
 *  - 2027–2030: the 2026 HHS guidelines, FPL(2) = 15,960 + 5,680 = 21,640 nominal 2027 dollars, ÷ 2027's price level
 *    1.0241 (one year of the Trustees' 2.41%) = 21,130.75… in the engine's dollars ⇒ cliff = 86,560 / 1.0241 = 84,523.00…;
 *    Rev. Proc. 2026-26's flat top band k = 10.22% in 2027. The poverty line holds in real dollars after it; the band grows by
 *    premiums over income per person, 0.94% a year (the finish plan's step 8): 10.316% in 2028, 10.413%, 10.511%.
 *
 * THE CLOSED FORMS (worked 2026-07-18; re-derived per frame 2026-12-04, on 2027's printed tax figures 2026-12-23; expected() re-derives each coefficient from
 * the canonical tables and FAILS LOUD if a vintage moves any band premise):
 *  - In the 12% federal band, T(m) = 0.12·m − c with c = 0.12·(SD + e10) − 0.10·e10 = 4,360 in 2026. 2027 reads its own
 *    printed deduction and 10% top (33,200 and 25,600, over 1.0241), which then lose 0.28% a year after inflation, so c is
 *    4,390.20, 4,377.90, 4,365.65, 4,353.42 in 2027–2030.
 *  - In the [3.0, 4.0) FPL band the applicable %% is FLAT k ⇒ net premium P = k·m.
 *  - UNDER-cliff equilibrium (funding 60,000 + P + T, MAGI m = gross + A):
 *      m(A) = (60,000 − c + A) / D,  D = 1 − k − 0.12: 0.7804 in 2026, 0.7778 in 2027, 0.77684 in 2028
 *      2026: m(0) = 55,640/0.7804 = 71,296.77…  ·  m(9,000) = 64,640/0.7804 = 82,829.32… (1,770 under 84,600)
 *      2027: m(0) = 55,609.80/0.7778 = 71,496.28  ·  m(9,000) = 64,609.80/0.7778 = 83,067.37 (1,456 under 84,523.00)
 *      2028: m(0) = 71,600.52  ·  m(9,000) = 83,185.92 (1,337 under, the binding year; the just-under candidate)
 *      2029, 2030 (no conversion): m(0) = 71,705.80, 71,812.16. A 10,000 amount would land only $50 under 2028's limit,
 *      so the amount stays at 9,000, clear of the next re-pin (insight 023's premise guard below).
 *  - OVER-cliff (A = 14,000): the would-be under-cliff m = (74,000 − c)/D = 89,236 (2026) / 89,496 (2027) / 89,622 (2028), each over its
 *    year's limit ⇒ the explicit over branch: P = the full 24,000, m = (60,000 − c + A + 24,000)/(1 − 0.12) =
 *    93,640/0.88 = 106,409.09… in 2026, then 106,374.78 and 106,388.75.
 *  - Pre-tax leaves the bucket at exactly m per year in EVERY regime (draw gross = m − A,
 *    plus the A relocation) ⇒ pretax_end = 500,000 − Σm; roth_end = 5,000 + 3A.
 *  - After-tax bequest (hb 0.30) = 20,000 + 0.7·pretax_end + roth_end:
 *      conv-0: 124,461.93  ·  A=9,000×3yr: 127,179.60  ·  A=14,000×3yr: 93,116.60
 *      TRUE ranking: 9,000 > 0 > 14,000 (filling past the cliff LOSES).
 *  - Lifetime net premium: 36,809.31 · 40,335.68 · 87,014.87 (the over candidate pays the
 *    full 24,000 × 3 conversion years) — the crossing-year witness, hand-exact.
 *  - BLIND counterfactual (AT + premiums added back): 161,271.24 · 167,515.27 · 180,131.47
 *      ⇒ the blind argmax is the OVER-cliff candidate — the sign inversion, exact.
 */
import type { PersonInputs, SimulationParams } from '@shared/model'
import { acaApplicablePercentageByCoverageYear, federalPovertyGuidelinesByCoverageYear, marketplaceCostTrend, medicareCostTrend } from '@engine/constants'
import type { CandidateStrategy } from '../../solver/candidates'
import { handBandTop, handBasisAboveValue, handStandardDeduction } from './handTax'
import type { SolverCaseFixture } from './types'

export const CASE_III_HEIR_BRACKET = 0.3
const HORIZON = 5
const SPENDING = 60_000
const ENROLLED = 24_000
const CONV_YEARS = 3
export const CASE_III_UNDER_AMOUNT = 9_000
export const CASE_III_OVER_AMOUNT = 14_000

const people: readonly PersonInputs[] = [
  { sex: 'female', currentAge: 60, birthYear: 1966, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 },
  { sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 },
]

function buildBase(): SimulationParams {
  return {
    initialPortfolio: 525_000,
    annualSpendingReal: SPENDING,
    stockWeight: 0.5,
    people,
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'pre-tax-first',
    market: {
      stock: { mean: 0, stdDev: 0 },
      bond: { mean: 0, stdDev: 0 },
      inflation: { mean: 0, stdDev: 0 },
      stockBondCorrelation: 0,
      space: 'simple',
      returnsAreReal: true,
    },
    paths: 2,
    maxHorizonYears: HORIZON,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true, // inert — ages 60–64
      startCalendarYear: 2026,
      buckets: { taxable: 20_000, pretax: 500_000, roth: 5_000 },
      initialTaxableBasis: handBasisAboveValue(20_000, 2026, HORIZON),
      filing: 'mfj',
      healthcareEnabled: true,
      enrolledPremium: Array.from({ length: HORIZON }, () => ENROLLED),
      slcsp: Array.from({ length: HORIZON }, () => ENROLLED),
    },
  }
}

/** EXPLICIT candidates (documented deviation from the enumerator): the anchor skeleton is
 *  deliberately blind to GROSS-DEPENDENT income (magiLandscape's own fill-model boundary),
 *  and in this world the spending draw IS the MAGI — so the cliff-straddling amounts are
 *  hand-chosen from the closed forms above, one 1,337 under (in its binding year) and one provably over. The
 *  enumerator's rail integration is exercised where its anchors are exact (cases ii/iv/NC). */
function buildCandidates(): readonly CandidateStrategy[] {
  return [
    { policy: 'pre-tax-first', conversion: null, provenance: 'grid' },
    {
      policy: 'pre-tax-first',
      conversion: { annualAmountReal: CASE_III_UNDER_AMOUNT, startYearOffset: 0, years: CONV_YEARS },
      provenance: 'grid',
    },
    {
      policy: 'pre-tax-first',
      conversion: { annualAmountReal: CASE_III_OVER_AMOUNT, startYearOffset: 0, years: CONV_YEARS },
      provenance: 'grid',
    },
  ]
}

/** Re-derive every coefficient from the canonical tables (insight 032), failing loud on any
 *  moved band premise (insight 023 — a silently-moved boundary crowns the wrong best). */
function expected(): Readonly<Record<string, number>> {
  const START = 2026
  // One frame per coverage year the world reads (gap 6's U12): the year's own guideline row and table row, the row's
  // NOMINAL poverty line divided by its coverage year's price level, re-derived here from the Trustees' published
  // near-term rate (one year of it from 2026 to 2027), and the share past the newest table grown by the sourced rate for each
  // earlier year — never through the engine's own `fplForHousehold` or `acaTableForCoverageYear`.
  const frameFor = (coverageYear: number) => {
    const pick = <T,>(rows: readonly { readonly coverageYear: number; readonly entry: { readonly value: T } }[]) =>
      [...rows].reverse().find((r) => r.coverageYear <= coverageYear) ?? rows[0]!
    const g = pick(federalPovertyGuidelinesByCoverageYear)
    const t = pick(acaApplicablePercentageByCoverageYear)
    const level = (1 + medicareCostTrend.value.cpiNearTermAvg) ** (g.coverageYear - START)
    const fplDollar = (g.entry.value.base + g.entry.value.perAdditionalPerson) / level // household of 2
    const table = t.entry.value
    const flatBand = table.bands[table.bands.length - 1]!
    if (flatBand.applicablePctLow !== flatBand.applicablePctHigh) {
      throw new Error('[case-iii] the top finite ACA band is no longer flat — re-derive the closed forms (insight 023)')
    }
    const firstPin = marketplaceCostTrend.value.pins[0]!
    if (coverageYear > firstPin.calendarYear) throw new Error('[case-iii] a year past the growth path’s first pin has another rate — re-derive (insight 023)')
    const grown = (1 + firstPin.premiumOverIncome) ** (coverageYear - t.coverageYear)
    return { fplDollar, cliff: (table.cliffFplFraction ?? Number.NaN) * fplDollar, k: (flatBand.applicablePctLow / 100) * grown, flatBand }
  }
  const frames = Array.from({ length: HORIZON }, (_, i) => frameFor(START + i))
  // T(m) = 0.12·m − c in the 12% band, c on the year's own deduction and 10% top.
  const bandOf = (i: number): { readonly sd: number; readonly e10: number; readonly e12: number; readonly c: number } => {
    const sd = handStandardDeduction('mfj', START + i)
    const e10 = handBandTop(0.1, 'mfj', START + i)
    return { sd, e10, e12: handBandTop(0.12, 'mfj', START + i), c: 0.12 * (sd + e10) - 0.1 * e10 }
  }
  const mOverOf = (i: number): number => (SPENDING - bandOf(i).c + CASE_III_OVER_AMOUNT + ENROLLED) / (1 - 0.12)
  // Each year's equilibrium MAGI and net premium under a candidate converting `a` in each of the first CONV_YEARS.
  const yearOf = (i: number, a: number): { readonly m: number; readonly p: number } => {
    const { cliff, k, fplDollar, flatBand } = frames[i]!
    const { c } = bandOf(i)
    const D = 1 - k - 0.12
    const mUnderIf = (SPENDING - c + a) / D
    if (a === CASE_III_OVER_AMOUNT) {
      if (!(mUnderIf > cliff)) throw new Error('[case-iii] the over amount no longer crosses — re-derive the amounts (insight 023)')
      return { m: mOverOf(i), p: ENROLLED }
    }
    if (!(mUnderIf <= cliff)) throw new Error('[case-iii] the cliff straddle premise moved — re-derive the amounts (insight 023)')
    const frac = mUnderIf / fplDollar
    if (!(frac >= flatBand.fplFractionLow && frac < (flatBand.fplFractionHigh ?? Number.NaN))) {
      throw new Error('[case-iii] an under-cliff equilibrium left the flat band — re-derive (insight 023)')
    }
    return { m: mUnderIf, p: k * mUnderIf }
  }
  const run = (a: number) => Array.from({ length: HORIZON }, (_, i) => yearOf(i, i < CONV_YEARS ? a : 0))
  const conv0 = run(0)
  const under = run(CASE_III_UNDER_AMOUNT)
  const over = run(CASE_III_OVER_AMOUNT)
  // Band-premise guard: every equilibrium MAGI must sit in the 12% federal band.
  for (const years of [conv0, under, over]) {
    years.forEach(({ m }, i) => {
      const { sd, e10, e12 } = bandOf(i)
      if (!(m - sd > e10 && m - sd <= e12)) {
        throw new Error('[case-iii] an equilibrium left the 12% band — re-derive (insight 023)')
      }
    })
  }
  const sumOf = (ys: readonly { readonly m: number; readonly p: number }[], key: 'm' | 'p'): number => ys.reduce((s, y) => s + y[key], 0)
  const pretaxEnd = (sumM: number): number => 500_000 - sumM
  const afterTax = (sumM: number, rothGain: number): number =>
    20_000 + (1 - CASE_III_HEIR_BRACKET) * pretaxEnd(sumM) + (5_000 + rothGain)
  const sum0 = sumOf(conv0, 'm')
  const sumU = sumOf(under, 'm')
  const sumO = sumOf(over, 'm')
  const prem0 = sumOf(conv0, 'p')
  const premU = sumOf(under, 'p')
  const premO = sumOf(over, 'p')
  return {
    cliffMagi2026: frames[0]!.cliff,
    cliffMagi2027: frames[1]!.cliff,
    // Each candidate's equilibrium MAGI by year (2029–2030 convert nothing, so there both read `mBase`).
    ...Object.fromEntries(conv0.map((y, i) => [`mBase${START + i}`, y.m])),
    ...Object.fromEntries(under.slice(0, CONV_YEARS).map((y, i) => [`mUnder${START + i}`, y.m])),
    ...Object.fromEntries(over.slice(0, CONV_YEARS).map((y, i) => [`mOver${START + i}`, y.m])),
    afterTaxConv0: afterTax(sum0, 0),
    afterTaxUnder: afterTax(sumU, CONV_YEARS * CASE_III_UNDER_AMOUNT),
    afterTaxOver: afterTax(sumO, CONV_YEARS * CASE_III_OVER_AMOUNT),
    premiumsConv0: prem0,
    premiumsUnder: premU,
    premiumsOver: premO,
    blindConv0: afterTax(sum0, 0) + prem0,
    blindUnder: afterTax(sumU, CONV_YEARS * CASE_III_UNDER_AMOUNT) + premU,
    blindOver: afterTax(sumO, CONV_YEARS * CASE_III_OVER_AMOUNT) + premO,
  }
}

export const caseAcaCliff: SolverCaseFixture = {
  id: 'case-iii-aca-cliff',
  title: 'ACA 400%-FPL cliff — filling past it LOSES, and the healthcare-blind ranking is sign-inverted',
  goal: 'leave-more',
  preconditions: {
    state: 'absent',
    deterministic: true,
    survivorTransition: false,
    socialSecurity: false,
    capitalGains: false,
    healthcareCliffs: true,
    rmd: false,
    heirBracket: CASE_III_HEIR_BRACKET,
    ruleBoundaries: [
      'no yield profile ⇒ the taxable money pays no yearly interest or dividends (the yearly yield build’s U4: `OverlayParams.taxableYield` is presence-keyed, and this hand-built world carries none, so its closed form holds bit for bit)',
      'the cliff and the bracket top are SEPARATE worlds (plan case (ii) vs (iii)): here the binding ceiling is the subsidy-aware MAGI line (84,600 in 2026, 86,560 ÷ 1.0241 ≈ 84,523.00 from 2027, gap 6’s U12), far below the 12% band top at 133,000',
      'every equilibrium MAGI sits inside the 12% federal band AND (under-cliff) the flat [3,4) FPL band — guarded in expected(), fail-loud on any vintage move',
      'the conversion years ARE the crossing years (the crossing-year drive: the under candidate re-prices its premium in exactly those years; the over candidate pays full enrolled in exactly those years)',
      'the blind counterfactual is recomputed from the engine’s OWN parallel surfaces (terminal + lifetimeNetPremiumReal) — never a second engine',
      'investment income 0 (no income stream carries an investment vector, and no draw realizes a gain) ⇒ the 3.8% surtax is $0 whatever the MAGI (the surtax build’s U3)',
    ],
  },
  seed: 0x5eed3,
  buildBase,
  buildCandidates,
  // U15 §S0.4 provenance labels (amounts unchanged): buildCandidates mints all three EXPLICITLY
  // with `provenance: 'grid'` (the conversion-0 arm here is pre-tax-first, NOT the conventional
  // taxable-first policy, so it is a plain `grid:` point — never `conventional:`).
  expectedRankingIds: [
    `grid:pre-tax-first:${CASE_III_UNDER_AMOUNT}`,
    'grid:pre-tax-first:0',
    `grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`,
  ],
  expected,
  tieTolerance: 0,
}
