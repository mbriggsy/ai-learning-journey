/**
 * 2026 income-aware healthcare constants (pre65-healthcare doc). ACA-PTC
 * (pre-65), IRMAA (post-65), HSA (the 4th bucket). Each figure is `Sourced` with
 * its citation + directional marker.
 *
 * The spine reads NOTHING from here; only the healthcare overlay (U3) consumes it.
 */
import {
  sourced,
  type AcaAgeRatingCurve,
  type ConstantEntry,
  type AcaApplicablePercentageTable,
  type CpiUAugustWindow,
  type FederalPovertyGuidelines,
  type IrmaaSchedule,
  type MarketplaceCostTrendTable,
  type MedicareCostTrendTable,
  type PersonalMedicalTrendTable,
} from './types'
import type { HealthcareVintageV3 } from '@shared/model'

/** The newest coverage year this table holds: its poverty and applicable-percentage rows, and CMS's printed Part B premium.
 *  It never dates a 2026 anchor (`partB2026`, `irmaa.billYear`, `medicareCostTrend.anchorYear`), which stay where they are. */
export const COVERAGE_YEAR = 2027

/**
 * THE load-bearing pre-65 fact. Enhanced ARPA/IRA subsidies EXPIRED 2025-12-31;
 * 2026 reverted to the pre-ARPA cliff regime. A House extension passed 2026-01-08
 * but stalled in the Senate and is NOT enacted as of the verified date — possibly
 * retroactive if restored. This flips the entire pre-65 calculus and can invert
 * which strategy wins, so it is re-verified at EVERY build (the CI
 * aca-last-verified.json gate enforces this) and BLOCKS all pre-65 ACA fixtures.
 */
export const acaEnhancedSubsidyStatus = sourced(
  {
    enhancedExpired: '2025-12-31',
    regime2026: 'reverted to pre-ARPA (400% FPL cliff back; higher contribution %s)',
    pendingExtension:
      'H.R. 1834 (a shell vehicle; the ACA substance arrived by substitute) passed the House 2026-01-08 (230–196) and has sat on Senate Legislative Calendar No. 319 since 2026-02-10 — THE SENATE HAS NEVER VOTED ON IT (the S 3385 cloture failure, 51–48, PREDATES it by four weeks and is not the answer to it), and when the must-pass Senate CR (H.R. 6500) passed 90–6 on 2026-08-08 not one of its 13 filed amendments touched §36B — that CR became Pub. L. 119-103 on 2026-09-02 (the House concurred 370–48 on 2026-09-01, a straight concurrence) carrying ZERO §36B text, the forecast Sept 14–30 attachment window closed empty, the next must-pass cliff is its §106(3) date of December 11, 2026 (re-read from the slip law 2026-12-07), and four days before it no CR, omnibus or minibus text exists; H.R. 2347, the permitting and energy vehicle the Senate floor carried from 2026-11-09, became Pub. L. 119-155 on 2026-12-03 (the House concurred 249–176 on 2026-12-01 in the Senate amendment, a straight concurrence) carrying ZERO §36B text, the law ceiling stands at 119-155 with every law above 119-102 swept clean at enrolled or slip text, the Senate rejected the motion to proceed to S.J. Res. 197 (the CRA disapproval of the NBPP-2027 rule) 48–51 on 2026-09-29, and H.R. 1834 / H.R. 10730 / S. 3385 / S. 5066 and the other parked vehicles are unmoved — every one of them dies with the 119th Congress at noon 2027-01-03. NOT enacted as of 2026-12-07; a later enactment WOULD be retroactive to all of 2026 (H.R. 1834 §1(c) is tax-year based), but only for months the household actually PAID a Marketplace premium (§36B(c)(2)(A)), and it runs only THROUGH TAX YEAR 2028 — §1(a)/(b) substitute “before January 1, 2029”, so the toggle it would flip is a three-year extension, never a permanent restoration (two referral-only bills would restore it permanently: H.R. 10730 retroactive to 2026 per its §2(d), S. 5496 from 2027 per its §102(c))',
    verifiedOn: '2026-12-07',
  },
  {
    citation: 'aca-last-verified.json — the verify:aca primary-read record (26 U.S.C. §36B granule at uscode.house.gov, the enacted-public-law sweep, the pending bills’ text on govinfo), CI-red past maxAgeDays 30; its as-of date is value.verifiedOn',
    directionalUntilPinned: false,
    pinTo: 'enacted statute / IRS notice — re-verify at EVERY build',
    reVerifyEveryBuild: true,
    note: 'Model cliff-on/reverted as the 2026 base; expose enhanced as a scenario toggle; NEVER hard-code "no enhanced subsidies forever."',
  },
)

/** ACA applicable-percentage sliding scale + the PTC eligibility window for COVERAGE YEAR 2026
 *  (reverted / pre-ARPA regime) — the oldest row of {@link acaApplicablePercentageByCoverageYear}.
 *  Each band's applicable % is LINEARLY interpolated; the 400% subsidy cliff is BACK for 2026. Read
 *  verbatim from IRS Rev. Proc. 2025-25 §3.01 and cross-verified against an independent secondary; the
 *  only previously-missing value was the 133%-band lower bound (3.14%). LEGISLATIVELY GATED
 *  (reVerifyEveryBuild) — if the enhanced subsidies are restored, the cliff disappears and the whole
 *  scale changes. */
export const acaApplicablePercentage = sourced<AcaApplicablePercentageTable>(
  {
    bands: [
      { fplFractionLow: 0, fplFractionHigh: 1.33, applicablePctLow: 2.1, applicablePctHigh: 2.1 },
      { fplFractionLow: 1.33, fplFractionHigh: 1.5, applicablePctLow: 3.14, applicablePctHigh: 4.19 },
      { fplFractionLow: 1.5, fplFractionHigh: 2.0, applicablePctLow: 4.19, applicablePctHigh: 6.6 },
      { fplFractionLow: 2.0, fplFractionHigh: 2.5, applicablePctLow: 6.6, applicablePctHigh: 8.44 },
      { fplFractionLow: 2.5, fplFractionHigh: 3.0, applicablePctLow: 8.44, applicablePctHigh: 9.96 },
      { fplFractionLow: 3.0, fplFractionHigh: 4.0, applicablePctLow: 9.96, applicablePctHigh: 9.96 },
    ],
    cliffFplFraction: 4.0,
    eligibilityFloorFplFraction: 1.0,
  },
  {
    citation:
      'IRS Rev. Proc. 2025-25 §3.01 (rp-25-25.pdf, read verbatim cell-by-cell) + secondary cross-verified (currentfederaltaxdevelopments.com; healthinsurance.org) — zero disagreement',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2025-25 §3.01 (irs.gov/pub/irs-drop/rp-25-25.pdf)',
    reVerifyEveryBuild: true,
    note: '2026 REVERTED regime (vs 0–8.5% enhanced 2021–2025). Applicable % is LINEARLY interpolated within each FPL band; the 400% subsidy cliff is BACK (PTC = 0 strictly above 400% FPL). PTC eligibility floor = 100% FPL (below = Medicaid, OUT-but-disclosed, state-dependent). The FPL% denominator for 2026 coverage uses the 2025 HHS guidelines (prior-year).',
  },
)

/** ACA applicable-percentage sliding scale for COVERAGE YEAR 2027 (reverted regime) — IRS Rev. Proc.
 *  2026-26 §3.01, the annual re-index of the 2026 table above (clause (ii) indexing). Same band edges, same
 *  400% cliff and 100% floor; every percentage rises (2.15% to 10.22%). Gap 6's U12 keyed the reverted table by
 *  coverage year ({@link acaApplicablePercentageByCoverageYear}); a coverage year past this row grows from it. */
export const acaApplicablePercentage2027 = sourced<AcaApplicablePercentageTable>(
  {
    bands: [
      { fplFractionLow: 0, fplFractionHigh: 1.33, applicablePctLow: 2.15, applicablePctHigh: 2.15 },
      { fplFractionLow: 1.33, fplFractionHigh: 1.5, applicablePctLow: 3.23, applicablePctHigh: 4.3 },
      { fplFractionLow: 1.5, fplFractionHigh: 2.0, applicablePctLow: 4.3, applicablePctHigh: 6.78 },
      { fplFractionLow: 2.0, fplFractionHigh: 2.5, applicablePctLow: 6.78, applicablePctHigh: 8.66 },
      { fplFractionLow: 2.5, fplFractionHigh: 3.0, applicablePctLow: 8.66, applicablePctHigh: 10.22 },
      { fplFractionLow: 3.0, fplFractionHigh: 4.0, applicablePctLow: 10.22, applicablePctHigh: 10.22 },
    ],
    cliffFplFraction: 4.0,
    eligibilityFloorFplFraction: 1.0,
  },
  {
    citation:
      'IRS Rev. Proc. 2026-26 §3.01 (IRB 2026-31, https://www.irs.gov/irb/2026-31_IRB; the PDF irs.gov/pub/irs-drop/rp-26-26.pdf, 106,799 B, sha256 b3ce6c8c10450371df5c07921de4c32c8e8ceff79fa57a42e6362c09e727ed60, byte-identical to the file aca-last-verified.json records, Last-Modified 2026-07-21), read from the IRB’s own HTML 2026-12-04 and matching the ACA record’s hand re-type: “Less than 133%” 2.15/2.15 · “At least 133% but less than 150%” 3.23/4.3 · “At least 150% but less than 200%” 4.3/6.78 · “At least 200% but less than 250%” 6.78/8.66 · “At least 250% but less than 300%” 8.66/10.22 · “At least 300% but not more than 400%” 10.22/10.22',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2026-26 §3.01 (irs.gov/pub/irs-drop/rp-26-26.pdf)',
    reVerifyEveryBuild: true,
    note: 'Coverage (taxable) year 2027 (§5: effective for taxable years beginning in 2027; §4 supplements Rev. Proc. 2014-37, it does not supersede 2025-25, which still governs 2026). §3.02’s required contribution percentage for 2027 is 10.22%. The FPL% denominator for 2027 coverage uses the 2026 HHS guidelines (prior-year).',
  },
)

/** ACA applicable-percentage sliding scale for the ARPA/IRA ENHANCED regime (the 2021–2025
 *  temporary percentages — the SCENARIO TOGGLE, NOT the 2026 base case). Read verbatim from IRC
 *  §36B(b)(3)(A)(iii) (added by ARPA 2021 §9661, extended by IRA 2022 §12001) and cross-verified
 *  against KFF / healthinsurance.org / IRS. Two structural differences from the reverted table:
 *  (1) the percentages are FIXED, not inflation-indexed (clause (ii) "shall not apply"); (2) there
 *  is NO 400% cliff — above 400% FPL the contribution is capped at a flat 8.5% (the open top band,
 *  `fplFractionHigh: null`), so `cliffFplFraction` is null. LEGISLATIVELY GATED (reVerifyEveryBuild):
 *  the 2026 extension is pending and possibly retroactive — this is the regime the engine toggles. */
export const acaApplicablePercentageEnhanced = sourced<AcaApplicablePercentageTable>(
  {
    bands: [
      { fplFractionLow: 0, fplFractionHigh: 1.5, applicablePctLow: 0, applicablePctHigh: 0 },
      { fplFractionLow: 1.5, fplFractionHigh: 2.0, applicablePctLow: 0, applicablePctHigh: 2.0 },
      { fplFractionLow: 2.0, fplFractionHigh: 2.5, applicablePctLow: 2.0, applicablePctHigh: 4.0 },
      { fplFractionLow: 2.5, fplFractionHigh: 3.0, applicablePctLow: 4.0, applicablePctHigh: 6.0 },
      { fplFractionLow: 3.0, fplFractionHigh: 4.0, applicablePctLow: 6.0, applicablePctHigh: 8.5 },
      { fplFractionLow: 4.0, fplFractionHigh: null, applicablePctLow: 8.5, applicablePctHigh: 8.5 },
    ],
    cliffFplFraction: null,
    eligibilityFloorFplFraction: 1.0,
  },
  {
    citation:
      'IRC §36B(b)(3)(A)(iii) (ARPA 2021 §9661, extended by IRA 2022 §12001), read verbatim from Cornell LII (law.cornell.edu/uscode/text/26/36B) + cross-verified vs KFF / healthinsurance.org / IRS (gemini-grounding) — zero disagreement; clause (ii) indexing does NOT apply (fixed statutory percentages). ✓ RE-CONFIRMED 2026-08-02 AGAINST THE PRIMARY, twice independently: the OLRC granule (uscode.house.gov, USC-prelim-title26-section36B) serves clause (iii) with these six bands and the open “400.0 percent and higher” top band. The original transcription was SECONDARY; it now has a primary behind it',
    directionalUntilPinned: false,
    pinTo: 'IRC §36B(b)(3)(A)(iii) — the enacted ARPA/IRA statute (+ any 2026 extension notice)',
    reVerifyEveryBuild: true,
    legalBasis: 'ARPA 2021 §9661; IRA 2022 §12001',
    note: 'The 2021–2025 ENHANCED regime — the scenario TOGGLE; the 2026 base case is the reverted/cliff-on `acaApplicablePercentage`. Percentages are FIXED (clause (ii) indexing does NOT apply). NO 400% cliff: the open top band (fplFractionHigh null) caps the contribution at a flat 8.5% above 400% FPL. The pending 2026 extension is possibly retroactive — never hard-code "enhanced forever" NOR "reverted forever".',
  },
)

/** 2025 HHS Federal Poverty Guidelines (48 contiguous states + DC) — the table ACA
 *  uses for the 2026 COVERAGE year (the prior-year guidelines apply), the oldest row of
 *  {@link federalPovertyGuidelinesByCoverageYear}. A household of N = base + (N − 1) ×
 *  perAdditionalPerson. The 400% cliff DOLLAR is DERIVED (4.0 × FPL(householdSize)), never
 *  re-typed — e.g. household-of-2 = $21,150 → cliff $84,600 exactly. Alaska/Hawaii have
 *  separate higher tables (OUT-but-disclosed). */
export const federalPovertyGuidelines = sourced<FederalPovertyGuidelines>(
  { guidelineYear: 2025, base: 15_650, perAdditionalPerson: 5_500 },
  {
    citation:
      '2025 HHS Poverty Guidelines, 48 contiguous + DC (ASPE computations table + Federal Register, cross-verified); base + uniform $5,500 increment reconstruct all household sizes exactly',
    directionalUntilPinned: false,
    pinTo: 'HHS 2025 Poverty Guidelines (Federal Register, ~Jan 2025)',
    note: '2025 guidelines drive 2026 ACA coverage-year eligibility (prior-year FPL). household(N) = 15,650 + (N−1)×5,500; household-of-2 = 21,150; 400% = 84,600 (DERIVED, not stored). AK/HI separate higher tables OUT-but-disclosed.',
  },
)

/** 2026 HHS Federal Poverty Guidelines (48 contiguous states + DC) — the table ACA uses for the 2027
 *  COVERAGE year (26 CFR 1.36B-1(h): the guidelines in effect on the first day of the open-enrollment period,
 *  i.e. the ones HHS published that January). Household of N = 15,960 + (N − 1) × 5,680; household-of-2 =
 *  $21,640 → cliff $86,560 nominal (DERIVED, never stored). The dollars are NOMINAL 2027 dollars: the engine
 *  deflates them into its own by the coverage year's price level (`healthOverlay.fplForHousehold`). */
export const federalPovertyGuidelines2026 = sourced<FederalPovertyGuidelines>(
  { guidelineYear: 2026, base: 15_960, perAdditionalPerson: 5_680 },
  {
    citation:
      'HHS, “Annual Update of the HHS Poverty Guidelines”, 91 FR 1797, Federal Register document 2026-00755, published 2026-01-15, effective 2026-01-13 (full text https://www.federalregister.gov/documents/full_text/text/2026/01/15/2026-00755.txt, 11,666 B, sha256 fbddaefee61048aace09f738186dc3b4350cbdf885053e6b61bd0a9230214614, read 2026-12-04): 48 contiguous states + DC, 1 → $15,960, 2 → $21,640, 3 → $27,320, 4 → $33,000, 5 → $38,680, 6 → $44,360, 7 → $50,040, 8 → $55,720, add $5,680 for each person over 8; base + uniform $5,680 increment reconstruct all eight rows exactly',
    directionalUntilPinned: false,
    pinTo: 'HHS 2026 Poverty Guidelines (Federal Register 2026-00755, 2026-01-15)',
    note: '2026 guidelines drive 2027 ACA coverage-year eligibility (prior-year FPL). household(N) = 15,960 + (N−1)×5,680; household-of-2 = 21,640; 400% = 86,560 for two, 63,840 for one (DERIVED, not stored). The newest row: HHS publishes the next each January (the 2027 guidelines, for coverage year 2028; `fplGuidelines.reverify.tripwire.test.ts` reds from 2027-02-01). AK ($7,100 increment) and HI ($6,530) separate higher tables OUT-but-disclosed.',
  },
)

/** One coverage year's row of a table the marketplace re-issues each year: the row serves its `coverageYear` and,
 *  as the newest row, every later year (held flat in real dollars by the reader); the oldest row also serves every
 *  earlier year (an aged plan built before 2026 reads it, as it always has). Ascending, no duplicate years. */
export interface CoverageYearRow<T> {
  readonly coverageYear: number
  readonly entry: { readonly value: T }
}

/** The poverty guidelines BY COVERAGE YEAR (gap 6's U12; the register's *The marketplace limit is the 2025 poverty
 *  guidelines held flat…*): coverage year t reads the guidelines HHS published in January of t − 1 (26 CFR
 *  1.36B-1(h)). Read only through `healthOverlay.fplForHousehold`, which deflates a row's nominal dollars by its
 *  coverage year's price level. */
export const federalPovertyGuidelinesByCoverageYear: readonly CoverageYearRow<FederalPovertyGuidelines>[] = [
  { coverageYear: 2026, entry: federalPovertyGuidelines },
  { coverageYear: 2027, entry: federalPovertyGuidelines2026 },
]

/** Where help with copays and deductibles (cost-sharing reductions on a silver marketplace plan) ends: household income
 *  at or under 2.5 × the coverage year's poverty line for the household, the same income and poverty line the discount
 *  reads. The same under both subsidy rules (the enhanced rules widened the discount, never this help). The dollar is
 *  DERIVED (`fplFraction × healthOverlay.fplForHousehold`), never stored: $52,875 for two in coverage year 2026. No run
 *  prices the help (the register's *Knowingly omitted costs…*); it is read through `healthOverlay.withinCopayHelp` alone,
 *  by the health readout's count of futures within its reach and by the Action Items tray's Roth notes, to say whether a
 *  conversion's extra income could cost it (the register's *The 2026-10-06 pre-land read's other pre-existing findings…*,
 *  its D7 bullet). Observed, so the consumed-constants walk lists it with the health family's reads. */
export const costSharingReductionCeiling = sourced(
  { fplFraction: 2.5 },
  {
    citation:
      '45 CFR § 155.305(g)(1)(i)(C) (eCFR full text, versioner API at 2026-12-01, read 2026-12-08): the Exchange must determine an applicant eligible for cost-sharing reductions if he or she “Is expected to have a household income that does not exceed 250 percent of the FPL, for the benefit year for which coverage is requested”; § 155.305(g)(2) sets the three categories (100–150 %, over 150–200 %, over 200–250 %); § 155.305(g)(1)(ii): a silver-level plan only',
    directionalUntilPinned: false,
    pinTo: '45 CFR § 155.305(g) (eCFR)',
    note: 'Inclusive: an income exactly at 2.5 × the poverty line still qualifies ("does not exceed"). The floor (100 % of the poverty line, or Medicaid where a state expanded it) is not read: under it a conversion could only raise income toward the help, never cost it.',
  },
)

/** The reverted-regime applicable-percentage table BY COVERAGE YEAR (gap 6's U12): the IRS re-indexes it each year
 *  by Rev. Proc., and a year past the newest row grows from it by {@link marketplaceCostTrend}. The enhanced table
 *  (`acaApplicablePercentageEnhanced`) is statutory and fixed, so it is not keyed.
 *  Read only through `healthOverlay.acaTableForCoverageYear`. */
export const acaApplicablePercentageByCoverageYear: readonly CoverageYearRow<AcaApplicablePercentageTable>[] = [
  { coverageYear: 2026, entry: acaApplicablePercentage },
  { coverageYear: 2027, entry: acaApplicablePercentage2027 },
]

/**
 * How marketplace cover's price grows (the finish plan's step 8, 2026-12-19; the register's *Pre-65 health insurance is
 * priced with no cost growth*). The household types today's quote; the engine turns this table into a growth factor for
 * each calendar year (`healthOverlay.marketplaceGrowthFactors`), and intake multiplies it into both yearly price lists.
 * The law's other half is in the same table: the share of income a household must pay itself rises by as much as premiums
 * outgrow incomes (26 U.S.C. §36B(b)(3)(A)(ii)(I)), so the years past the newest published percentage table grow by
 * `premiumOverIncome` (`healthOverlay.acaTableForCoverageYear`). Growing the premiums alone would make the discount too
 * generous. Every figure and where it was read: `docs/research/health-cost-growth.md`.
 */
export const marketplaceCostTrend = sourced<MarketplaceCostTrendTable>(
  {
    publishedSteps: [{ calendarYear: 2027, monthlyBefore: 624, monthly: 703 }],
    pins: [
      { calendarYear: 2036, premiumOverPrices: 0.022, premiumOverIncome: 0.0094 },
      { calendarYear: 2050, premiumOverPrices: 0.019, premiumOverIncome: 0.007 },
      { calendarYear: 2100, premiumOverPrices: 0.017, premiumOverIncome: 0.004 },
    ],
  },
  {
    citation:
      'Read 2026-12-19. publishedSteps: KFF, “9 Things to Watch for the 2027 ACA Open Enrollment Period”, Table 1 (corrected 2026-11-06): the average benchmark premium at age 40, $624 a month in 2026 and $703 in 2027 (final rates; KFF is not a government source, and CMS printed no 2027 average). 2036 premiumOverPrices: CBO, February 2026 baseline, “Nationwide Average Annual Benchmark Premium for a 21-Year-Old ACA Marketplace Enrollee” (workbook 60523-2026-02; CBO’s GitHub data), $5,950 in 2027 to $8,850 in 2036, 4.51% a year over CBO’s own CPI-U of 2.27%, so 2.2% over prices, for one fixed age. 2036 premiumOverIncome: CMS, National Health Expenditure projections 2025–2034, Table 17 private insurance per enrollee ($9,222 in 2026 to $13,155 in 2034) over Table 1 GDP per person ($93,752 to $124,127), 0.94% a year. 2050 and 2100: the 2026 Medicare Trustees Report p.167, the whole health sector per person grows “GDP plus 0.7 percent (or 4.3 percent) for 2050, gradually declining to GDP plus 0.4 percent by 2100 (or 4.1 percent)”, over its 2.4% price assumption. Income is GDP per person: Rev. Proc. 2014-37 §4.02, kept by Rev. Proc. 2026-26 §2',
    directionalUntilPinned: false,
    pinTo: 'CBO’s next baseline + CMS’s next National Health Expenditure projections + the year’s published benchmark premium (add its step, never replace an earlier one)',
    legalBasis: '26 U.S.C. §36B(b)(3)(A)(ii)',
    note: 'DERIVATION CHOICES: the straight line between pins (the Trustees also interpolate years 11 to 25, p.174); CBO’s average applied to every year from 2028, since its yearly steps carry $10 rounding. CBO’s own 2027 step (+1.2%) missed the published rates by 11 points, so the published step replaces it. The second statutory adjustment ((ii)(II), premiums over prices) stays off while the credits sit under 0.504% of GDP; the IRS says it is off for 2027. KNOWN LEANS: growth starts the year after the plan was built, so a quote typed late in 2026 (it may already be a 2027 price) or updated in a later year grows twice over those years (the cautious side). The required share takes the projection’s 2027 premium growth (4.7%), not the marketplace’s larger jump, which is a small part of the measure the law uses. No government body projects one family’s premium past 2036: the later pins are sector averages. A change to these figures ships with an ENGINE_PRICING_LEDGER row on `aca` (no vintage stamp dates them).',
  },
)

/** ACA-PTC formula + SLCSP handling. The engine is handed the SLCSP and never solves for it (it moves with the county and
 *  the ages; the single biggest honesty lever). Intake hands it the household's own figure, or B9's from the government's
 *  price list for the county they pick (`src/intake/marketplaceFigures.ts`). */
export const acaPtc = sourced(
  {
    formula: 'PTC = benchmark SLCSP premium − (applicable % × MAGI); PTC = 0 if MAGI > 400% FPL (cliff, 2026)',
    slcspIsInput: true,
  },
  {
    citation: 'pre65-healthcare doc; IRC §36B',
    directionalUntilPinned: true, directionalKind: 'certification-pinnable', // grounded synthesis; its pinTo (Pub 974 / Form 8962) is uncited
    pinTo: 'IRS Pub 974 / Form 8962 instructions (+ IRC §36B)',
    note: 'SLCSP = second-lowest-cost Silver plan in the rating area; taken in advance as APTC, reconciled on Form 8962. The engine never makes one up: it is typed, or it is the county’s own from CMS’s price list (`marketplaceCountyPrices`), or the state’s average where that list leaves the state out, and the app says which (Briggsy’s ruling, 2026-12-21, in place of “Do NOT synthesize SLCSP”).',
  },
)

/** IRMAA — the income surcharge on Medicare Part B & D. 2026 surcharges are set by
 *  2024 MAGI (a 2-year lookback). A HARD step-function (per person): $1 over a tier
 *  threshold → that tier's FULL surcharge; the TOP tier's line is INCLUSIVE ("At least $500,000",
 *  42 U.S.C. §1395r(i)(3)(C)(i)(III) — read at the primary source 2026-09-26), so a MAGI exactly
 *  ON it already owes the top tier; tiers 1–4 read "More than" and exclude their line. The standard Part B premium lives in
 *  `partB2026` (single-sourced); per-tier TOTALS are derived (base + surcharge),
 *  never re-typed. Cross-verified vs CMS + The Finance Buff + an internal cost-share
 *  identity (Part B total = {25/35/50/65/80/85}% × full cost). MFJ thresholds = 2×
 *  single for tiers 1–4; the frozen top tier deliberately breaks it (750k ≠ 2×500k). */
export const irmaa = sourced<IrmaaSchedule>(
  {
    // The bill year these lines and surcharges were printed for, never COVERAGE_YEAR: a later bill's lines come from the
    // statute (`healthOverlay.irmaaStatuteSingleLine`), its surcharges from the 2026 ones on `medicareCostTrend`.
    billYear: 2026,
    magiLookbackYears: 2,
    tiers: [
      { singleMagiThreshold: 109_000, mfjMagiThreshold: 218_000, lowerBoundInclusive: false, lineIndexing: 'cpi-lagged', statuteSingleAmount: 85_000, partBSurchargeMonthly: 81.2, partDSurchargeMonthly: 14.5 },
      { singleMagiThreshold: 137_000, mfjMagiThreshold: 274_000, lowerBoundInclusive: false, lineIndexing: 'cpi-lagged', statuteSingleAmount: 107_000, partBSurchargeMonthly: 202.9, partDSurchargeMonthly: 37.5 },
      { singleMagiThreshold: 171_000, mfjMagiThreshold: 342_000, lowerBoundInclusive: false, lineIndexing: 'cpi-lagged', statuteSingleAmount: 133_500, partBSurchargeMonthly: 324.6, partDSurchargeMonthly: 60.4 },
      { singleMagiThreshold: 205_000, mfjMagiThreshold: 410_000, lowerBoundInclusive: false, lineIndexing: 'cpi-lagged', statuteSingleAmount: 160_000, partBSurchargeMonthly: 446.3, partDSurchargeMonthly: 83.3 },
      { singleMagiThreshold: 500_000, mfjMagiThreshold: 750_000, lowerBoundInclusive: true, lineIndexing: 'frozen-then-cpi', statuteSingleAmount: 500_000, partBSurchargeMonthly: 487.0, partDSurchargeMonthly: 91.0 },
    ],
    perPerson: true,
    topTierFrozenThrough: 2027,
    lineCpiBaseAugust: 2018,
    rothConversionIsSsa44LifeChangingEvent: false,
  },
  {
    citation:
      'CMS "2026 Medicare Parts A & B Premiums and Deductibles" fact sheet + the 2026 Part D IRMAA release (Nov 2025), cross-verified vs The Finance Buff (computing from CMS) + an internal cost-share identity — zero disagreement',
    directionalUntilPinned: false,
    pinTo: 'CMS 2026 IRMAA fact sheet / Federal Register notice; IRMAA-MAGI per SSA / 1040',
    note: '2026 IRMAA set by 2024 MAGI (2-yr lookback). Per person (a couple both enrolled pays ×2). Tiers 1–4 are lower-bound-EXCLUSIVE ("more than" — $1 over → full tier); the top tier is lower-bound-INCLUSIVE ("at least", §1395r(i)(3)(C)(i)(III) — the line dollar itself owes it). First four thresholds inflation-index annually; the top tier (≥$500k single / ≥$750k MFJ) is frozen through 2027, re-indexes 2028. A voluntary Roth conversion is NOT an SSA-44 life-changing event. MFS uses single thresholds then one step at $391k (OUT — couple model only). `statuteSingleAmount` and `lineCpiBaseAugust` are the statute\'s own figures (42 U.S.C. 1395r(i)(2)(A), (i)(3)(C)(i)(III), (i)(5)(A) and (C), law.cornell.edu, read 2026-12-04): $85,000 / $107,000 / $133,500 / $160,000 / $500,000 single, the tiers-1–4 base the 12-month average ending August 2018; every later line is one of them indexed then rounded (`healthOverlay.irmaaStatuteSingleLine`), the pinned 2026 lines its 2026 output (test-pinned).',
  },
)

/**
 * The realized CPI-U (BLS series CUUR0000SA0: all items, U.S. city average, not seasonally adjusted) for every 12-month
 * window ending August that the Medicare surcharge lines read (42 U.S.C. 1395r(i)(5)(A): "the average of the Consumer Price
 * Index for all urban consumers (United States city average) for the 12-month period ending with August"). August 2018 is
 * the tiers-1–4 base, August 2026 the newest realized window (the top tier's 2028 base and the start of every projected
 * line); 2019–2025 are kept so every table CMS printed for 2020–2027 is witnessed to the dollar (`healthOverlay.test.ts`).
 * A window past the newest is projected on the Trustees' path (`healthOverlay.cpiUAugustAverage`, `cpiGrowth`), never a
 * second index (insight 138). Generated from the BLS response (never hand-typed, insight 009): October 2025 is `null`,
 * because BLS never published it, so the August-2026 window averages its eleven published months.
 */
export const cpiUAugustWindows = sourced<readonly CpiUAugustWindow[]>(
  [
    { augustYear: 2018, septemberToAugust: [246.819, 246.663, 246.669, 246.524, 247.867, 248.991, 249.554, 250.546, 251.588, 251.989, 252.006, 252.146] },
    { augustYear: 2019, septemberToAugust: [252.439, 252.885, 252.038, 251.233, 251.712, 252.776, 254.202, 255.548, 256.092, 256.143, 256.571, 256.558] },
    { augustYear: 2020, septemberToAugust: [256.759, 257.346, 257.208, 256.974, 257.971, 258.678, 258.115, 256.389, 256.394, 257.797, 259.101, 259.918] },
    { augustYear: 2021, septemberToAugust: [260.28, 260.388, 260.229, 260.474, 261.582, 263.014, 264.877, 267.054, 269.195, 271.696, 273.003, 273.567] },
    { augustYear: 2022, septemberToAugust: [274.31, 276.589, 277.948, 278.802, 281.148, 283.716, 287.504, 289.109, 292.296, 296.311, 296.276, 296.171] },
    { augustYear: 2023, septemberToAugust: [296.808, 298.012, 297.711, 296.797, 299.17, 300.84, 301.836, 303.363, 304.127, 305.109, 305.691, 307.026] },
    { augustYear: 2024, septemberToAugust: [307.789, 307.671, 307.051, 306.746, 308.417, 310.326, 312.332, 313.548, 314.069, 314.175, 314.54, 314.796] },
    { augustYear: 2025, septemberToAugust: [315.301, 315.664, 315.493, 315.605, 317.671, 319.082, 319.799, 320.795, 321.465, 322.561, 323.048, 323.976] },
    { augustYear: 2026, septemberToAugust: [324.8, null, 324.122, 324.054, 325.252, 326.785, 330.213, 333.02, 335.123, 333.952, 333.918, 334.98] },
  ],
  {
    citation:
      'BLS Public Data API v2, series CUUR0000SA0, 2017–2026 (fetched 2026-12-04, response sha256 50a9fc32bb96102e…); October 2025 footnoted "Data unavailable due to the 2025 lapse in appropriations"',
    directionalUntilPinned: false,
    pinTo: 'BLS CPI-U CUUR0000SA0 monthly indexes; CMS\'s printed IRMAA tables 2020–2027 as the cross-check',
    note:
      'CMS\'s computation reproduced (read 2026-12-04, every table on cms.gov 2020–2027, four tiers each, 32 lines): the eleven-month mean for August 2026, with the growth factor carried to four decimal places (1.3224 for 2027), reproduces all 32. Every way of filling October from its neighbours (September, November, their mean or their geometric mean) prints $176,000 / $211,000 for 2027\'s tiers 3 and 4 where CMS printed $177,000 / $212,000; the eleven-month factor at full precision (1.3224328) prints $142,000 for tier 2 where CMS printed $141,000. CMS does not publish its rounding; a factor truncated to four places fits too. Load each new August window when BLS publishes it (mid-September): `cpiUWindow.reverify.tripwire.test.ts`.',
  },
)

/** 2026 Medicare Part B standard premium + deductible (per person). */
export const partB2026 = sourced(
  { standardPremiumMonthly: 202.9, annualDeductible: 283 },
  {
    citation: 'CMS fact sheet "2026 Medicare Parts A & B Premiums and Deductibles" (released 2025-11-14; cms.gov, read 2026-09-30): standard Part B premium $202.90, annual Part B deductible $283; $202.90 is also the 2026 row of Trustees Table V.E2 (medicareCostTrend)',
    directionalUntilPinned: false,
    pinTo: 'CMS fact sheet (Nov 2025) / Federal Register',
    note: 'Per person — a couple both enrolled pays ~$405.80/mo at the standard rate (before IRMAA).',
  },
)

/**
 * The Medicare-cost-trend constant — SOURCED (the trend sourcing unit, 2026-07-19; council
 * wf_c673339e-257 over the research packet `docs/research/medicare-cost-trend.md`,
 * wf_933cef3b-16b — every figure cross-checker-verified byte-for-byte against the primary PDF).
 * This entry was the first live `Unsourced` sentinel: Part B was priced REAL-FLAT (a disclosed
 * modeling choice, architecture §7.2), which UNDER-penalized late-year IRMAA cliff-crossing —
 * the exact payoff channel of Roth-conversion candidates — so the Act-4 reconciliation ruled it
 * HARD solver-BLOCKING (`medicare-trend-unsourced`) until a sourced trend landed AND was
 * genuinely consumed by the Part-B pricing (insight 074). Both halves land in the trend unit's
 * one atomic change: this table + `buildPartBPricingSchedule` (healthOverlay) +
 * `PART_B_PRICING_MODE: 'trended'` (taxOverlay) + the solver-seam re-wire.
 *
 * Shape (c), the year-keyed primary table (council-ruled, rank-flip-probe-gated): nominal
 * premiums, CMS's final figure for 2027 and V.E2 verbatim 2028–2035 (2026 lives in `partB2026` — one home per figure), deflated
 * in-engine by the HORIZON-MATCHED near-term CPI (2.41%/yr avg on the near decade; the
 * packet called a 2.4% near-term rate a horizon mismatch, on a table the report's own figures contradict),
 * then the ultimate real escalator ((1.038/1.024)−1 ≈ +1.37%/yr, derived in the consumer)
 * beyond 2035. Pre-anchor years CLAMP to the anchor (conservative: realized 2024/2025 real
 * premiums sit BELOW the 2026 level — $174.70/$185.00 nominal). The IRMAA Part B surcharges
 * scale with the trended base via the statutory cost-share identity (tier totals =
 * {35/50/65/80/85}% of full cost vs the base's 25% — surcharge ∝ base); Table V.E3 is the
 * DND-009 cross-check for that derivation, NEVER a second stored vector (the hawk-honored
 * disaggregation: Part D surcharges do NOT ride Part B's ratio).
 */
export const medicareCostTrend = sourced<MedicareCostTrendTable>(
  {
    reportEdition: 2026,
    anchorYear: 2026,
    premiums: [
      { calendarYear: 2027, nominalMonthly: 209.4 },
      { calendarYear: 2028, nominalMonthly: 224.5 },
      { calendarYear: 2029, nominalMonthly: 238.5 },
      { calendarYear: 2030, nominalMonthly: 255.5 },
      { calendarYear: 2031, nominalMonthly: 272.1 },
      { calendarYear: 2032, nominalMonthly: 290.2 },
      { calendarYear: 2033, nominalMonthly: 313.6 },
      { calendarYear: 2034, nominalMonthly: 338.5 },
      { calendarYear: 2035, nominalMonthly: 360.6 },
    ],
    partDIrmaa: [
      { calendarYear: 2027, addOnsMonthly: [15.4, 39.7, 64.0, 88.3, 96.4] },
      { calendarYear: 2028, addOnsMonthly: [16.3, 42.1, 67.9, 93.6, 102.2] },
      { calendarYear: 2029, addOnsMonthly: [17.3, 44.6, 71.9, 99.3, 108.4] },
      { calendarYear: 2030, addOnsMonthly: [51.7, 103.4, 155.1, 206.8, 224.0] },
      { calendarYear: 2031, addOnsMonthly: [53.5, 106.9, 160.4, 213.8, 231.6] },
      { calendarYear: 2032, addOnsMonthly: [53.7, 107.4, 161.1, 214.8, 232.7] },
      { calendarYear: 2033, addOnsMonthly: [55.5, 111.0, 166.5, 222.0, 240.5] },
      { calendarYear: 2034, addOnsMonthly: [56.6, 113.2, 169.8, 226.4, 245.3] },
      { calendarYear: 2035, addOnsMonthly: [58.4, 116.7, 175.1, 233.4, 252.9] },
    ],
    cpiNearTermAvg: 0.0241,
    cpiUltimate: 0.024,
    ultimateNominalGrowth: 0.038,
    vintage: 'medicare-trend-2026b',
  },
  {
    citation:
      'The 2027 premium is CMS’s final figure: 91 FR 74570 (CMS-8094-N, Doc. 2026-23601, 2026-11-19, read 2026-12-23: "The standard monthly Part B premium rate for all enrollees for 2027 is $209.40"), and by hand 50% of the $418.70 aged actuarial rate = $209.35, to the nearest 10 cents; it was the Trustees’ $209.50 projection until 2026-12-23 (the vintage string did not move: it also dates the price path, which did not, and ENGINE_PRICING_LEDGER row v30 discloses the 10 cents). The premiums from 2028 and everything below are the Trustees’ projections. 2026 Medicare Trustees Report (cms.gov, released 2026-06-09; one edition), verified byte-for-byte against the primary PDF (research wf_933cef3b-16b + the Part D pass, both 2026-07-19): premiums = Table V.E2 p.207 verbatim from 2028 (2033 is $313.60 in the primary — secondary press printing $313.65 loses); the 2026 anchor $202.90 (finalized) lives in partB2026, identity test-pinned. partDIrmaa = Table V.E4 p.211–212 verbatim per tier; its 2027 row equals CMS’s final 2027 add-ons to the cent (fact sheet, 2026-11-17, and SSA POMS HI 01101.020) (the 2026 anchor row [14.50, 37.50, 60.40, 83.30, 91.00] lives in irmaa.tiers, identity test-pinned to the cent); THE 2030 JUMP IS THE PRIMARY’S OWN DATA — IRA §11201’s 6%/yr base-premium cap covers 2024–2029, and for 2030+ the 20%-of-bid formula governs (report p.148: "the base beneficiary premium will be set at the maximum of a) 6 percent increase from the prior year and b) 20 percent of the national average monthly bid amount and the estimated catastrophic reinsurance"; V.E4 footnote 3 names the faster 2030+ growth). cpiNearTermAvg = the 2026 Social Security Trustees Report’s adjusted CPI index (its estimates-in-dollars section, VI.G, intermediate: 2026 = 100.00, 2027 = 102.46, 2028 = 104.92, 2035 = 123.87; read 2026-12-19 through a search index, since ssa.gov refuses downloads), 2.41% a year from 2026 to 2035; cross-checked the same day in this Medicare report’s own figures (Table V.D1 nominal over Figure II.F2 constant dollars: 2.39% a year, 2035 = 1.237). It was 3.2% until 2026-12-19, the CPI column of Table II.D1, a split of cost growth into parts that neither series can be squared with; cpiUltimate = §III.B Table III.B12 CPI-W ultimate 2.4%; ultimateNominalGrowth = §III.D ultimate per-beneficiary Part B cost growth 3.8%/yr nominal EXCL. demographics (the report’s "1.7% real" is GDP-deflated, NOT CPI — importing it overstates CPI-real by ~0.35pp; the packet’s named trap).',
    directionalUntilPinned: false,
    pinTo:
      '2026 Medicare Trustees Report Tables V.E2 (p.207) / V.E4 (p.211–212) / III.B12 + the 2026 Social Security Trustees Report’s adjusted CPI index (VI.G) + §III.D + the §11201 passage (p.148); ANNUAL RE-VERIFY against each new Trustees Report (~June; the medicareTrend.reverify tripwire reds when the 2027 edition is due un-adopted)',
    note:
      'DERIVATION CHOICES (named, insight 022): the near-term deflator applies the 2.41% AVERAGE uniformly per table year (per-year CPI rows are not transcribed; horizon-matched by construction); the ultimate real growth is derived in the consumer ((1+0.038)/(1+0.024)−1 ≈ +1.37%/yr), never stored. KNOWN LEAN, 10 and 20 cents a month: a later bill’s Part B surcharges are the 2026 ones times the premium’s rise, so 2027’s first and top tiers read $83.80 and $502.60 where CMS prints $83.70 and $502.40 (the harsh side). 2027’s low nominal step (+3.2%) is a policy artifact — never anchor a single year (packet). Real-flat is FALSIFIED in every window: near-term ≈+4.1%/yr real over horizon-matched CPI, ultimate ≈+1.4%/yr. PART D IS CONSUMED PER-TIER VERBATIM (never a scalar scale, never derived from the Part D base premium — the per-tier ratios diverge across the 2030 boundary, tier 1 ≈ 3.57× vs tier 5 ≈ 2.46×; primary-source-wins over the council’s guessed tied-to-base mechanism, dated in the build spec); beyond the 2035 table edge the Part D add-ons HOLD their 2035 real level (the printed horizon ends — an unsourced tail is never extrapolated as sourced; the optimistic direction of the hold is disclosed in the residual) while Part B rides its sourced ultimate escalator. Consumers: buildPartBPricingSchedule (healthOverlay) → runTaxAwareDecumulation’s per-year pricing (taxOverlay, PART_B_PRICING_MODE ’trended’); the U14 token’s trend clause reads both halves. The vintage bump fires the U13 staleness clock on vaults stamped by the pre-V.E4 trend build (`part-b-trend-2026a`) BY DESIGN; a vault saved BEFORE the trend unit carries no `partBTrendVintage` at all, so that clock stays quiet for it (absent = not-comparable) — the engine-pricing ledger’s 2026-07-19 row is what discloses the trend to those vaults (`src/engine/pricingVersion.ts`; corrected 2026-09-27, the ledger’s history audit).',
  },
)

/** 2026 Medicare Part A purchased premiums + deductible (read against CMS 2026-09-30;
 *  parked — consumed only if the tool models post-65 Part A spend). */
export const partA2026 = sourced(
  { purchasedPremiumsMonthly: [311, 565] as const, annualDeductible: 1_736 },
  {
    citation: 'CMS fact sheet "2026 Medicare Parts A & B Premiums and Deductibles" (released 2025-11-14; cms.gov, read 2026-09-30): Part A buy-in $311/mo with 30+ quarters of coverage, $565/mo full, inpatient hospital deductible $1,736 — this primary read retired the old MEDIUM grade',
    directionalUntilPinned: false,
    pinTo: 'CMS 2026 Part A fact sheet',
    note: 'Parked (not run-consumed): consume only if the tool models post-65 Part A spend.',
  },
)

/** The ask-for-Medicare-extras conservative-HIGH typical (council wf_efc6ece2-675, F2): the
 *  Medigap+Part-D regime path, NEVER a population mean — the bimodal distribution's MA-$0
 *  mass drags a mean down, which understates the Medigap couple (the optimistic sin). Two
 *  components, each carried verbatim from its own primary; the combined figure is DERIVED in
 *  {@link medicareExtrasTypicalMonthly}, never re-typed. `vintage` is the adoption-era string
 *  the intake stamps onto a kind:'typical' fork entry (F2 provenance) — any revision of
 *  either component mints a NEW vintage string alongside the new figures. */
export const medicareExtrasTypical = sourced(
  {
    partDBaseBeneficiaryMonthly: 38.99,
    medigapPlanGNationalAvgMonthly: 205,
    vintage: 'extras-2026b',
  },
  {
    citation:
      'Part D: CMS fact sheet "2026 Medicare Part D Bid Information and Part D Premium Stabilization Demonstration Parameters" (2025-07-28; re-fetched + Medicare.gov LEP-page second-sourced 2026-07-18): "For 2026, the base beneficiary premium will be $38.99." Medigap G: 2026-vintage typical anchor $205/mo at 65 — NO government/actuarial national average exists (CMS/KFF publish none); anchored to the 2026 sourced central band ~$150–$220 (MoneyGeek 2026 age-65 avg ~$220, per-carrier $196–$306; other 2026 cites ~$166–$189) and the prior KFF 2023 book average $164 grown by the Telos Actuarial 2026 filing increases +12–26% across six named carriers (CBS News / KFF Health News; CSG Actuarial corroborates 11.7%/12.7%) → $184–$207. Researched + adversarially second-sourced 2026-07-18 (U14 S0), zero source disagreements.',
    directionalUntilPinned: false,
    pinTo: 'a future official national Medigap Plan G average if one is ever published (none exists today — the 2026 pin is the multi-source anchor above); the Part D component is CMS-primary-pinned',
    note: 'Conservative-HIGH by REGIME CHOICE (the Medigap+PartD path; roughly half of enrollees pay ~$0 extra on Medicare Advantage). $205 sits at the top of the Telos-implied refresh ($164 × 1.26 ≈ $207) and mid-high in the 2026 central band — extras-too-LOW is the optimistic sin for a funded budget, so the anchor errs high, never inflated past the sourced band. Consumed by the intakeMap fork resolution (absent / unanswered / typical arms all FUND this — never a silent $0), the intake fork label, and the assumption-panel seat. A later year’s cost grows from it by `personalMedicalTrend`. Combined ≈ $244/mo/person. The vintage bump (extras-2026a → extras-2026b) deliberately fires the U13 staleness clock on vaults that adopted the old figure.',
  },
)

/**
 * How the costs Medicare's own bill leaves out grow (the finish plan's step 8, item 2, 2026-12-19; the register's
 * *Out-of-pocket medical costs and Medicare's drug-plan and supplement premiums never grow*). Read through
 * `healthOverlay.medicareExtrasGrowth` (the drug plan and the supplement) and `healthOverlay.outOfPocketGrowthFactors`.
 * Every figure and where it was read: `docs/research/health-cost-growth.md`, sections 2 to 5.
 */
export const personalMedicalTrend = sourced<PersonalMedicalTrendTable>(
  {
    partDBase: [
      { calendarYear: 2027, nominalMonthly: 41.33 },
      { calendarYear: 2028, nominalMonthly: 43.81 },
      { calendarYear: 2029, nominalMonthly: 46.44 },
      { calendarYear: 2030, nominalMonthly: 68.93 },
      { calendarYear: 2031, nominalMonthly: 71.27 },
      { calendarYear: 2032, nominalMonthly: 71.59 },
      { calendarYear: 2033, nominalMonthly: 74.01 },
      { calendarYear: 2034, nominalMonthly: 75.48 },
      { calendarYear: 2035, nominalMonthly: 77.81 },
    ],
    partDAfter: 0.017,
    costSharing: [
      { throughYear: 2035, overPrices: 0.017 },
      { throughYear: 2050, overPrices: 0.023 },
      { throughYear: null, overPrices: 0.014 },
    ],
    outOfPocketBefore65: 0.016,
  },
  {
    citation:
      'Read 2026-12-19. partDBase: the 2026 Medicare Trustees Report, Table V.E2 p.207, base beneficiary premium, verbatim (the 2030 step is the law’s own: p.148, “projected to result in a substantial premium increase from $46.44 in 2029 to $68.93 in 2030”). partDAfter: the same report p.17, Part D per person 4.1% a year by 2050, over its 2.4% prices. costSharing: the same report’s Figure II.F2 data (total out-of-pocket less premium, 2025 dollars a month): $295.0 in 2026, $344.5 in 2035, $485.6 in 2050, $636.0 in 2070, so 1.7%, 2.3% and 1.4% a year over prices. outOfPocketBefore65: CMS, National Health Expenditure projections 2025–2034, Table 3, out-of-pocket per person $1,826 in 2026 to $2,512 in 2034, 4.07% a year over its 2.41% CPI-U',
    directionalUntilPinned: false,
    pinTo: 'the next Medicare Trustees Report (Table V.E2, Figure II.F2, p.17) + CMS’s next National Health Expenditure projections',
    note: 'DERIVATION CHOICES: NO official forecast of Medicare supplement premiums exists, so the supplement grows as Medicare’s cost sharing does, the official measure closest to what it pays for (a stand-in, and the app says so). It leaves out one person’s own ageing. partDAfter holds the 2050 rate for every later year; the report eases it to about 1.5% by 2100, so the hold leans cautious. KNOWN LEAN, the rosy side: what a working year costs is one flat figure, so out-of-pocket growth is charged only from the year nobody works. A change to these figures ships with an ENGINE_PRICING_LEDGER row on `medicare` and `spending` (no vintage stamp dates them).',
  },
)

/** The one derived combined monthly figure — computed from the entry, never re-typed. */
export function medicareExtrasTypicalMonthly(): number {
  const t = medicareExtrasTypical.value
  return t.partDBaseBeneficiaryMonthly + t.medigapPlanGNationalAvgMonthly
}

/** TWO distinct MAGI calculators — ACA-MAGI ≠ IRMAA-MAGI (mandatory). */
export const magiDefinitions = sourced(
  {
    acaMagi: 'AGI + tax-exempt (muni) interest + non-taxable portion of Social Security + excluded foreign earned income',
    irmaaMagi: 'AGI + tax-exempt interest (does NOT add back non-taxable Social Security)',
    leverNote:
      'Roth conversion income, traditional withdrawals, cap gains, taxable interest/dividends raise both MAGIs dollar-for-dollar; qualified Roth distributions are MAGI-invisible (the lever); return of basis counts only the gain.',
  },
  {
    citation: 'pre65-healthcare doc',
    // Directional until pinned: a grounded synthesis (not read verbatim) with a live
    // pinTo and a healthcare exit-gate item — matches acaPtc's provenance grade.
    directionalUntilPinned: true, directionalKind: 'certification-pinnable',
    pinTo: 'IRS Pub 974 / Form 8962 (ACA); SSA / 1040 (IRMAA)',
    note: 'The engine needs two separate MAGI calculators; the full SS benefit effectively counts for ACA but not IRMAA. Confirm the non-taxable-SS add-back wording on Form 8962 (exit gate).',
  },
)

// NOTE: the HSA contribution limits + HDHP thresholds (`hsa2026`) MOVED to
// `contributions.ts` at C1 — they are CONTRIBUTION-limit figures (one canonical home,
// burned/057). This module keeps the SPEND-side HSA rules below.

/** The federal default age-rating curve for ACA individual-market premiums (45 CFR
 *  147.102(d)-(e) — the standard 3:1 adult curve, effective for plan years ≥ 2018).
 *  D1's today's-quote → per-age-schedule escalator consumes it: an entered ACA quote
 *  at the household's ages on January 1 of the plan's first year scales along the curve
 *  to price the retired pre-65 window at each year's January 1 age
 *  (`healthOverlay.marketplaceAge`, the law's age, a year under the age reached).
 *  Age 21 is the reference (1.000); 64 carries the 3.000 cap. The 64 row prices the
 *  months before a 65th birthday (`turning65.ts`: with a birth month in; a blank month leaves that year wholly on Medicare).
 *  This is the federal DEFAULT — some states rate on their own curves (AL, DC, MA, MN, MS, OR, UT) and NY/VT community-rate (no age factor):
 *  OUT-but-disclosed, same class as the AK/HI FPL tables. */
export const acaAgeRatingCurve = sourced<AcaAgeRatingCurve>(
  {
    childFactorThrough14: 0.765,
    factors: [
      { age: 15, factor: 0.833 },
      { age: 16, factor: 0.859 },
      { age: 17, factor: 0.885 },
      { age: 18, factor: 0.913 },
      { age: 19, factor: 0.941 },
      { age: 20, factor: 0.970 },
      { age: 21, factor: 1.000 },
      { age: 22, factor: 1.000 },
      { age: 23, factor: 1.000 },
      { age: 24, factor: 1.000 },
      { age: 25, factor: 1.004 },
      { age: 26, factor: 1.024 },
      { age: 27, factor: 1.048 },
      { age: 28, factor: 1.087 },
      { age: 29, factor: 1.119 },
      { age: 30, factor: 1.135 },
      { age: 31, factor: 1.159 },
      { age: 32, factor: 1.183 },
      { age: 33, factor: 1.198 },
      { age: 34, factor: 1.214 },
      { age: 35, factor: 1.222 },
      { age: 36, factor: 1.230 },
      { age: 37, factor: 1.238 },
      { age: 38, factor: 1.246 },
      { age: 39, factor: 1.262 },
      { age: 40, factor: 1.278 },
      { age: 41, factor: 1.302 },
      { age: 42, factor: 1.325 },
      { age: 43, factor: 1.357 },
      { age: 44, factor: 1.397 },
      { age: 45, factor: 1.444 },
      { age: 46, factor: 1.500 },
      { age: 47, factor: 1.563 },
      { age: 48, factor: 1.635 },
      { age: 49, factor: 1.706 },
      { age: 50, factor: 1.786 },
      { age: 51, factor: 1.865 },
      { age: 52, factor: 1.952 },
      { age: 53, factor: 2.040 },
      { age: 54, factor: 2.135 },
      { age: 55, factor: 2.230 },
      { age: 56, factor: 2.333 },
      { age: 57, factor: 2.437 },
      { age: 58, factor: 2.548 },
      { age: 59, factor: 2.603 },
      { age: 60, factor: 2.714 },
      { age: 61, factor: 2.810 },
      { age: 62, factor: 2.873 },
      { age: 63, factor: 2.952 },
      { age: 64, factor: 3.000 },
    ],
  },
  {
    citation:
      'CMS/CCIIO Insurance Standards Bulletin "Guidance Regarding Age Curves and State Reporting" (2016-12-16), Appendix I "Federal default standard age curve" (cms.gov PDF, fetched + parsed 2026-06-10; adult curve traceable to 77 FR 70584 at 70595, child bands to 81 FR 61456 at 61462) — cross-verified CELL-FOR-CELL against an independently-typeset secondary (ValuePenguin/LendingTree age-ratio table), zero disagreement; pdftotext column misalignment caught + realigned, proven by column parity AND the independent secondary',
    directionalUntilPinned: false,
    pinTo: 'CMS CCIIO age-curve guidance Appendix I (45 CFR 147.102) — confirm still the operative default for the coverage year',
    note: 'Factors are premium ratios to the age-21 base (3:1 adult cap, ACA §1201/PHS Act §2701). The 2018-effective curve remains operative (CMS has issued no superseding curve; 2026 state rate filings still apply it). Bands (45 CFR 147.102(d)): one for 0 to 14, one a year from 15 to 20 and 21 to 63, one for 64 and older. Read at the age on January 1 through `healthOverlay.marketplaceAgeFactor` (the quote escalator, a moved plan’s price, the split by person) and by B9’s own price lists (`marketplacePrices.ts`).',
  },
)

/** HSA "4th bucket" rules (eligibility + qualified-premium traps; Pub 969 verbatim). */
export const hsaFourthBucketRules = sourced(
  {
    medicareZeroesContribution: true,
    sixMonthPartARetroactiveLookback: true,
    acaMarketplacePremiumsAreQualified: false,
    qualifiedPremiumExceptions: ['long-term care', 'COBRA', 'while on unemployment comp', 'Medicare & other 65+ coverage except Medigap'],
    penaltyWaivedAt65: true,
    medicarePremiumPrivilegeKeyedToOwnerAge: true,
    magiInvisible: true,
  },
  {
    citation: 'pre65-healthcare doc; IRS Pub 969 (read verbatim 2026-06-04); IRC §223',
    directionalUntilPinned: false,
    pinTo: 'IRS Pub 969 (confirm 2026 edition)',
    note: 'THE TRAP: a pre-65 Marketplace early retiree’s HSA covers OOP tax-free but NOT the monthly premium (unless on unemployment comp or COBRA). After 65 the 20% penalty is waived (behaves like a Traditional IRA). HSA spending counts toward neither ACA-MAGI nor IRMAA-MAGI.',
  },
)

/** OBBBA HSA provisions (2026) — mostly OUT/disclosed. */
export const obbbaHsa2026 = sourced(
  {
    bronzeAndCatastrophicHsaCompatibleFrom: '2026-01-01',
    telehealthPreDeductibleSafeHarborPermanent: true,
    directPrimaryCareFeesEligibleUpTo: { selfOnly: 150, family: 300 },
  },
  {
    citation: 'pre65-healthcare doc (advisory sources; statute not read)',
    directionalUntilPinned: true, directionalKind: 'certification-pinnable',
    pinTo: 'enacted H.R.1 text / IRS implementing notice',
    legalBasis: 'OBBBA H.R.1',
    note: 'Bronze/Catastrophic HSA-compatibility expands WHO can contribute; it does NOT make ACA premiums HSA-payable.',
  },
)

/** The CURRENT build's healthcare vintage stamp (P3·U11 — contract #6's four clocks in one
 *  atomic object; the {@link HealthcareVintageV3} the Save path writes). Each field is copied
 *  from its OWN canonical entry above (per-figure provenance, insight 022 — never re-typed,
 *  never one citation blanketing the family). U13 compares a persisted stamp against THIS at
 *  unlock to name exactly which clock moved. */
export function healthcareVintageStamp(): HealthcareVintageV3 {
  return {
    coverageYear: COVERAGE_YEAR,
    acaStatus: acaEnhancedSubsidyStatus.value.regime2026,
    acaVerifiedOn: acaEnhancedSubsidyStatus.value.verifiedOn,
    // The NEWEST row's guideline year (gap 6's U12): a new row moves it, so the `fpl-guideline` clock fires.
    fplGuidelineYear: federalPovertyGuidelinesByCoverageYear[federalPovertyGuidelinesByCoverageYear.length - 1]!.entry.value.guidelineYear,
    irmaaTopTierFrozenThrough: irmaa.value.topTierFrozenThrough,
    partBStandardMonthly: partB2026.value.standardPremiumMonthly,
    medicareExtrasTypicalVintage: medicareExtrasTypical.value.vintage,
    partBTrendVintage: medicareCostTrend.value.vintage,
  }
}

/**
 * How fast long-term care costs grow above prices, one rate for every kind of care (the build menu's Build 1, 2026-12-23).
 * Read through `longTermCare.careCostSeries`, which intake calls for a household that entered a care cost. The citation
 * and the note below carry the sources and the arithmetic.
 */
export const longTermCareTrend = sourced(
  { overPrices: 0.0114 },
  {
    citation:
      'Read 2026-12-23. The 2026 Medicare Trustees Report, Table II.C1 p.15, intermediate, 2050-2100: real-wage growth 1.14% a year (average covered wage 3.57%, CPI 2.4%), restated p.76 (cms.gov/oact/tr/2026). That care prices grow with wages is HHS’s own method: Favreault and Johnson for HHS/ASPE, January 2021, p.11, “prices for nursing homes and residential care grow at the same rate as the average national wage”; the same rule in the ASPE brief “Long-Term Services and Supports for Older Americans: Risks and Financing, 2022”, table notes',
    directionalUntilPinned: false,
    pinTo: 'the next Medicare Trustees Report, Table II.C1 (about June 2027)',
    note: 'DERIVATION CHOICES: already a real, compounded rate (1.0357 / 1.024 − 1), so CPI is never subtracted again. One rate for every kind of care. HHS grows HOME care more slowly, halfway between wages and prices (0.57% real); B9 uses the full rate, the cautious side, because BLS home care prices beat the halfway rule (CUUR0000SEMD03 over CPI-U: 0.71% a year real from 2006-11 to 2026-11, 1.63% from 2016-11). It is the report’s LONG-RANGE rate (2050 to 2100), applied here from the plan’s first year; no near-term path was read. KNOWN LEAN, the rosy side: nursing home prices (CUUR0000SEMD02) ran 1.36% a year real from 1997-11 to 2026-11 (1.08% from 2006-11), and RightCapital’s defaults (5% health, 2.5% general) are 2.44% real. No saved plan held a care cost when this joined the table, so it shipped with no ENGINE_PRICING_LEDGER row; a change to the figure ships with one.',
  },
)

/** The full health table — also the iteration surface for the shape test. */
export const healthConstants = {
  acaEnhancedSubsidyStatus,
  acaApplicablePercentage,
  acaApplicablePercentage2027,
  acaApplicablePercentageEnhanced,
  acaAgeRatingCurve,
  federalPovertyGuidelines,
  federalPovertyGuidelines2026,
  costSharingReductionCeiling,
  marketplaceCostTrend,
  acaPtc,
  irmaa,
  cpiUAugustWindows,
  partB2026,
  medicareCostTrend,
  partA2026,
  medicareExtrasTypical,
  personalMedicalTrend,
  longTermCareTrend,
  magiDefinitions,
  hsaFourthBucketRules,
  obbbaHsa2026,
} satisfies Record<string, ConstantEntry>
