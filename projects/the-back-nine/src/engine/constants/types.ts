/**
 * The canonical-constants discipline (cross-cutting contract #6; burned/057,061,063).
 *
 * Every dated tax/health figure lives in ONE year-keyed module (this directory) as
 * a `Sourced<T>` — carrying its citation and whether it is still `directional`
 * (not yet pinned to its IRS/CMS/HHS primary). Plan, engine overlays, tests, and
 * the U14 consumed-constants audit all READ this module; a constant is never re-typed
 * elsewhere (the single-source grep test enforces it).
 *
 * Every tax figure is now SOURCED (the Joint Life & Last Survivor grid — the last gap —
 * landed in U2·M6b). The `Unsourced` sentinel mechanism remains for any FUTURE gap: a
 * figure the research NAMES but does not yet VALUE is an `Unsourced` whose `.value` THROWS,
 * so a missing figure can never be confused with a plausible measurement (burned/062 — no
 * in-range default fallbacks).
 */

/**
 * The directional KIND split (U14 S0, the Act-4 reconciliation supersession item 5) — how the
 * oracle-token mint predicate treats a still-directional entry the graded run CONSUMES:
 *  - `certification-pinnable` — a dated pin event exists. The entry BLOCKS that household's
 *    oracle-cleared token until its event pins it, and ONLY that household's: a household whose
 *    own figures are pinned is never hostage to another state's calendar.
 *    ⚠️ NO RUN-CONSUMED ENTRY CARRIES THIS KIND TODAY (since 2026-08-02); three PARKED health refs
 *    do (acaPtc, magiDefinitions, obbbaHsa2026, since 2026-09-30), inert while in NOT_RUN_CONSUMED.
 *    The old NC example is not live: its 2027+ out-years waited on the FY2025-26 revenue certification
 *    until S.L. 2026-41 § 44.1(a) enacted the schedule outright AND struck every trigger row through
 *    FY2032-33, so that event gates nothing. The kind stays: the next directional state re-arms it.
 *  - `methodology-substrate` — no dated pin event exists (`productionMarket`, ε's calibration
 *    context, `survivorSpendingRatio`). Does NOT block; the grade ships difference-keyed with the
 *    directional level DISCLOSED. Flipping such an entry's `directionalUntilPinned` to `false`
 *    to clear a gate is a REJECT (laundering — the NC sin in mirror).
 * The shape test requires every `directionalUntilPinned: true` entry to carry a kind — an
 * unclassified directional entry cannot exist (the mint predicate would have to guess).
 */
export type DirectionalKind = 'certification-pinnable' | 'methodology-substrate'

/** A dated figure with provenance. */
export interface Sourced<T> {
  readonly value: T
  /** Where the value came from (research strand or, once pinned, the primary). */
  readonly citation: string
  /** True until confirmed against the named primary (`pinTo`). */
  readonly directionalUntilPinned: boolean
  /** REQUIRED while `directionalUntilPinned` is true (shape-test-enforced): how the U14 mint
   *  predicate treats this entry when a graded run consumes it. See {@link DirectionalKind}. */
  readonly directionalKind?: DirectionalKind
  /** The IRS/CMS/HHS primary this figure must be confirmed against. */
  readonly pinTo?: string
  /** Statutory provenance (e.g. OBBBA), so a law change reads as a vintage bump, not drift. */
  readonly legalBasis?: string
  /** Live, possibly-retroactive policy — CI re-verifies at every build (ACA). */
  readonly reVerifyEveryBuild?: true
  /** Tax year after which this figure is guaranteed stale (e.g. senior bonus → 2028). */
  readonly sunsetAfter?: number
  /** Tax year a scheduled change takes effect (e.g. RMD age 75 → 2033). */
  readonly effectiveFrom?: number
  readonly note?: string
}

/**
 * A required figure that the research NAMES but does not yet VALUE. Reading
 * `.value` throws; consumers (U2/U3) must pin it from `pinTo` first. The thrown
 * error — not a silent default — is the whole point (burned/062).
 */
export interface Unsourced {
  readonly requiresSourcing: true
  readonly directionalUntilPinned: true
  /** An unsourced figure always blocks whatever consumes it (its `.value` throws), so its
   *  kind is `certification-pinnable` — the pin event is the sourcing task itself. */
  readonly directionalKind: DirectionalKind
  readonly citation: string
  readonly pinTo: string
  readonly note?: string
  /** Reading this throws — there is no safe default. */
  readonly value: never
}

/** Any entry in the canonical table — a sourced figure or an unsourced sentinel. */
export type ConstantEntry = Sourced<unknown> | Unsourced

/** Construct a sourced figure. */
export const sourced = <T>(value: T, meta: Omit<Sourced<T>, 'value'>): Sourced<T> => ({
  value,
  ...meta,
})

/** Construct an unsourced sentinel whose `.value` throws until pinned. */
export const unsourced = (pinTo: string, note?: string): Unsourced => ({
  requiresSourcing: true,
  directionalUntilPinned: true,
  directionalKind: 'certification-pinnable',
  citation: 'UNSOURCED — must pin to the primary before use',
  pinTo,
  note,
  get value(): never {
    throw new Error(
      `[constants] a required figure is not yet sourced — pin to ${pinTo} before use. ` +
        `No in-range default (burned/062).${note ? ` ${note}` : ''}`,
    )
  },
})

/** Type guard: is this entry an unsourced sentinel? */
export const isUnsourced = (entry: ConstantEntry): entry is Unsourced =>
  'requiresSourcing' in entry && entry.requiresSourcing === true

// ---- Shared value shapes ----------------------------------------------------

/** One ordinary-income bracket. `upTo` is the upper bound of taxable income for
 *  `rate`; `null` marks the top bracket (no ceiling). */
export interface OrdinaryBracket {
  readonly rate: number
  readonly upTo: number | null
}

/** RMD start-age schedule (the applicable age, 26 CFR 1.401(a)(9)-2(b)(2)), keyed by birth date: a birth year, and
 *  for the 70½ band a birth half. */
export interface RmdAgeBand {
  /** Inclusive upper birth year for this band; `null` = all later births. */
  readonly bornThrough: number | null
  /** The band ends at the close of the FIRST half (June 30) of `bornThrough`'s year, not at its December 31: the
   *  70½ band's date line, "born before July 1, 1949" (-2(b)(2)(ii)). A birth in that year's second half falls to the
   *  next band. Read by `requiredBeginningYear` (`src/engine/rmd.ts`), which takes a birth half; the living member's
   *  reader, `rmdStartAgeForBirthYear`, has none and reads every birth of that year as this band, which moves no
   *  living result (its own docblock says why). */
  readonly bornThroughFirstHalf?: true
  /** The applicable age; 70.5 is the 70½ band (reached six calendar months after the 70th birthday, -6(g)(1)(iv)). */
  readonly age: number
  /** Tax year the band takes effect, when scheduled in the future. */
  readonly effectiveFrom?: number
}

/** The preferential LTCG / qualified-dividend rate schedule for one filing status.
 *  Thresholds are TOTAL taxable income (the gain stacks on top of ordinary income);
 *  20% applies above `fifteenRateUpTo`. */
export interface CapitalGainsRateBreakpoints {
  /** Top of the 0% band (the "maximum zero rate amount"). */
  readonly zeroRateUpTo: number
  /** Top of the 15% band (the "maximum 15-percent rate amount"); 20% applies above. */
  readonly fifteenRateUpTo: number
}

/** 0/15/20% LTCG / qualified-dividend breakpoints by filing status (§1(h)). */
export interface CapitalGainsBreakpoints {
  readonly single: CapitalGainsRateBreakpoints
  readonly mfj: CapitalGainsRateBreakpoints
}

/** One row of the IRS Uniform Lifetime Table (Pub 590-B Table III). `divisor` is the
 *  distribution period (RMD = prior-year-end pre-tax balance ÷ divisor). Age 120 is the
 *  published "120 and over" terminal bucket — the consumer clamps any age ≥ 120 to it. */
export interface UniformLifetimeDivisor {
  readonly age: number
  readonly divisor: number
}

/** The IRS Joint Life & Last Survivor Table (Pub 590-B Table II / Treas. Reg.
 *  § 1.401(a)(9)-9(d)) — the owner × younger-spouse rectangle used for an owner's
 *  lifetime RMD when the SOLE beneficiary spouse is MORE THAN 10 years younger
 *  (gap ≥ 11). A LARGER divisor than the Uniform Lifetime Table → a SMALLER forced
 *  distribution (the age-gap relief). The grid is symmetric in the reg; only the
 *  reachable rectangle is stored. Lookup: `byOwnerThenSpouse[ownerAge][spouseAge −
 *  minSpouseAge]`. Ages ≥ {@link maxAge} clamp to the "120 and over" terminal bucket. */
export interface JointLifeLastSurvivorTable {
  /** Smallest owner age present — the earliest SECURE-2.0 RMD start age (72). */
  readonly minOwnerAge: number
  /** The published "120 and over" terminal age; older ages clamp to it (DND/009). */
  readonly maxAge: number
  /** Smallest spouse age present (1 — the full reachable rectangle, so no validated
   *  input ever falls below the table). */
  readonly minSpouseAge: number
  /** Divisor rows keyed by owner age: `byOwnerThenSpouse[ownerAge][spouseAge −
   *  minSpouseAge]` for spouse ages `minSpouseAge..(ownerAge − 11)`. Finite 1-decimals. */
  readonly byOwnerThenSpouse: Readonly<Record<number, readonly number[]>>
}

/** The IRS Single Life Table (26 CFR 1.401(a)(9)-9(b); Pub 590-B Appendix B Table I, "For Use by Beneficiaries"): the
 *  life expectancy of one person at each age, the divisor an inherited IRA's yearly minimum reads. `byAge[age]` for
 *  ages 0 to {@link lastAge}; the last entry is the source's own "120+" row, so every older age clamps to it. */
export interface SingleLifeTable {
  /** The last age the source prints, as a number: its "120+" row. Older ages clamp to it (DND/009). */
  readonly lastAge: number
  /** How the source labels the last row ("120+"), kept beside it so no reader re-types it. */
  readonly lastAgeLabel: string
  /** Life expectancy by age, index = age, finite 1-decimals that never rise with age. */
  readonly byAge: readonly number[]
}

// ---- State income-tax value shapes (the state-tax unit) ---------------------

/** How a state assembles its taxable base — the trap the broad brush ignored. NC starts
 *  from FEDERAL AGI and applies its own standard deduction (`federal-agi-derived`); PA is a
 *  stand-alone EIGHT-CLASS system with NO linkage to federal AGI (`class-based` — the engine
 *  assembles PA's base from its own converged channels, never a rate on the federal figure);
 *  FL levies NO income tax at all (`no-income-tax`). */
export type StateBaseSystem = 'federal-agi-derived' | 'class-based' | 'no-income-tax'

/** How a state taxes ONE decumulation income stream (SS, pre-tax withdrawals/RMDs,
 *  Roth-conversion income, taxable-account gains). `taxed-ordinary` folds the stream into
 *  the state's ordinary base at the flat rate; `exempt` never enters the base;
 *  `taxed-if-under-qualified-age` is EXEMPT at/after the qualified age but TAXED before it
 *  (PA's 59½ retirement-plan gate — the conservative arm below the gate); `none` is the
 *  no-income-tax state (FL). Never a bare boolean — the age-gated case is a third state. */
export type StateIncomeTreatment =
  | 'taxed-ordinary'
  | 'exempt'
  | 'taxed-if-under-qualified-age'
  | 'none'

/** One flat-rate step: the `rate` takes effect in tax year `fromYear` and is HELD FORWARD
 *  until a later step supersedes it. */
export interface StateRateStep {
  readonly fromYear: number
  readonly rate: number
}

/** A flat state income-tax rate schedule — ASCENDING `steps`, HELD FORWARD (the latest step
 *  whose `fromYear` ≤ the query year wins; a query BEFORE the earliest step is fail-loud,
 *  never a silent 0 — burned/062). A flat-forever state carries ONE step. A legislated or
 *  revenue-triggered step-down is added ONLY once it is primary-pinned — the NC hawk-veto
 *  posture: hold the HIGHER rate (conservative: overstates tax) until a lower rate pins.
 *  The year is CONSUMED at lookup (insight 074) so a future pinned step-down actually
 *  prices instead of being a dead narration note. */
export interface StateFlatRateSchedule {
  readonly steps: readonly StateRateStep[]
}

/** A state standard deduction by filing status (fixed-dollar per the state statute). NC is
 *  fixed / not-indexed / no 65+ add-on; PA is $0 both (its guide's "No provision"); a
 *  no-income-tax state (FL) carries `null` in the profile (not applicable, not $0). */
export interface StateStandardDeduction {
  readonly mfj: number
  readonly single: number
}

// ---- Healthcare value shapes (U3) -------------------------------------------

/** One band of the ACA premium-tax-credit applicable-percentage schedule (IRC
 *  § 36B(b)(3)(A); the year's IRS Rev. Proc.). WITHIN a band the "applicable
 *  percentage" — the share of income a household is expected to contribute toward
 *  the benchmark plan — is LINEARLY interpolated between `applicablePctLow` (at
 *  `fplFractionLow`) and `applicablePctHigh` (at `fplFractionHigh`). Bands are
 *  contiguous; income is a fraction of the Federal Poverty Line. */
export interface AcaApplicablePercentageBand {
  /** Lower bound of the band, as a fraction of FPL (e.g. 1.33 = 133% FPL). */
  readonly fplFractionLow: number
  /** Upper bound of the band, as a fraction of FPL (e.g. 1.5 = 150% FPL). `null` marks the
   *  OPEN-ENDED top band — the enhanced regime's "400% and higher" tier (IRC §36B(b)(3)(A)(iii)),
   *  which is FLAT (applicablePctLow === applicablePctHigh), mirroring {@link OrdinaryBracket.upTo}.
   *  In the 2026 reverted regime there is no open band — the cliff handles above-400%. */
  readonly fplFractionHigh: number | null
  /** Applicable percentage (of income) at the band's lower bound. */
  readonly applicablePctLow: number
  /** Applicable percentage at the band's upper bound; interpolated linearly within. */
  readonly applicablePctHigh: number
}

/** The ACA applicable-percentage sliding scale + the PTC eligibility window. Two regimes share
 *  this shape: the 2026 REVERTED table (`cliffFplFraction` = 4.0, a hard 400%-FPL cliff) and the
 *  ARPA/IRA ENHANCED table (`cliffFplFraction` = null, NO cliff — an open top band caps the
 *  contribution at a flat % above 400% FPL). `eligibilityFloorFplFraction` is the 100%-FPL PTC
 *  floor (below it is Medicaid territory — OUT-but-disclosed, state-dependent). Bands are ascending
 *  and contiguous; the top band ends exactly where the cliff begins (or both are open/null). */
export interface AcaApplicablePercentageTable {
  readonly bands: readonly AcaApplicablePercentageBand[]
  /** PTC drops to $0 strictly above this FPL fraction (the 2026 reverted cliff = 4.0). `null`
   *  marks the ARPA/IRA ENHANCED regime — NO cliff; above 400% FPL the contribution is capped at
   *  the open top band's flat percentage (8.5%) instead of the credit zeroing. */
  readonly cliffFplFraction: number | null
  /** PTC eligibility floor as an FPL fraction (1.0); below it, generally Medicaid. */
  readonly eligibilityFloorFplFraction: number
}

/** The HHS Federal Poverty Guidelines for the 48 contiguous states + DC. A household
 *  of N = `base + (N − 1) × perAdditionalPerson`. ACA uses the PRIOR year's guidelines
 *  for a coverage year (the 2025 guidelines drive the 2026 coverage year). Alaska &
 *  Hawaii have separate, higher tables (OUT-but-disclosed for the MVP). The 400%-cliff
 *  DOLLAR is derived (4.0 × FPL(householdSize)), never stored. */
export interface FederalPovertyGuidelines {
  /** The guideline year (2025 guidelines → 2026 ACA coverage year). */
  readonly guidelineYear: number
  /** Household-of-1 dollar amount. */
  readonly base: number
  /** Per-additional-person increment. */
  readonly perAdditionalPerson: number
}

/** The federal default age-rating curve for ACA individual-market premiums (45 CFR
 *  147.102(e) — the standard 3:1 adult curve most states use). D1's today's-quote →
 *  per-age premium escalator consumes it: an entered ACA quote at the ages on
 *  January 1 is scaled along the curve to price the retired pre-65 window at each year's
 *  January 1 age (`healthOverlay.marketplaceAge`). Ages 0–14
 *  share one child factor; 15..64 are single-year factors; 65+ is Medicare territory
 *  (the 64 row prices anyone older). Age 21 is the reference (factor 1.000); age 64
 *  carries the 3.000 cap. */
export interface AcaAgeRatingCurve {
  /** The single factor for ages 0–14 (the post-2018 child band). */
  readonly childFactorThrough14: number
  /** One row per single year of age, 15..64 inclusive, contiguous ascending. */
  readonly factors: readonly AgeRatingFactor[]
}

/** One single-year age-rating factor. */
export interface AgeRatingFactor {
  readonly age: number
  readonly factor: number
}

/** One county: FIPS code, name, then its benchmark silver plan's monthly price at age 21: the part the discount reads
 *  (essential health benefits), and the full price. */
export type MarketplaceCountyRow = readonly [fips: string, name: string, benchmarkAt21: number, planAt21: number]

/** The benchmark marketplace price by county, by two-letter state (`marketplacePrices.data.ts`, generated). */
export interface MarketplaceCountyPrices {
  readonly coverageYear: number
  /** The day the files were read (ISO). */
  readonly readOn: string
  /** Counties (FIPS) whose benchmark differs by ZIP code. */
  readonly splitCounties: readonly string[]
  readonly states: Readonly<Record<string, readonly MarketplaceCountyRow[]>>
}

/** The average benchmark premium a month at age 40, by two-letter state. */
export interface MarketplaceStateAverages {
  readonly coverageYear: number
  readonly monthlyAtAge40: Readonly<Record<string, number>>
}

// ---- Contribution-limit value shapes (C1) ------------------------------------

/** One age-band catch-up tier. A band applies when the contributor's year-end age
 *  falls in [fromAge, toAge] (both inclusive; `toAge: null` = open-ended). Bands are
 *  ascending and NON-OVERLAPPING, so a per-runway-year lookup steps down automatically
 *  when a band expires (the SECURE 2.0 §109 60–63 "super" band ends at 64 — encoding
 *  the step-down IN the data is what lets intakeMap apply the ceiling per runway year
 *  instead of flat-projecting a today-legal amount through 64+, the calm-but-wrong-
 *  optimistic direction the C1 spec names). */
export interface CatchUpBand {
  readonly fromAge: number
  readonly toAge: number | null
  readonly amount: number
  /** Statutory provenance for a band that exists by a specific section (e.g. §109). */
  readonly legalBasis?: string
}

/** Employer-plan (401(k)/403(b)) elective-deferral limit + age-banded catch-ups.
 *  These are INTAKE SANITY CEILINGS (R19) + the per-runway-year expansion rule —
 *  never a per-year engine formula (the engine consumes the user's entered amounts;
 *  C1 unit, plan §5). */
export interface EmployerPlanLimits {
  /** IRC §402(g) elective-deferral limit (employee salary deferral, all plans combined). */
  readonly electiveDeferral: number
  /** IRC §414(v)(7)(A): LAST year's Social Security wages from the employer whose plan it is. Over this, all of this year's
   *  catch-up deposits must be Roth. */
  readonly rothCatchUpPayOver: number
  /** Ascending non-overlapping catch-up bands; the 60–63 §109 band REPLACES the
   *  age-50 band for those ages (in lieu of, not additive) and expires at 64. */
  readonly catchUpBands: readonly CatchUpBand[]
}

/** IRA contribution limit + the (SECURE 2.0 §108, now-indexed) age-50 catch-up. */
export interface IraLimits {
  readonly contributionLimit: number
  readonly catchUpBands: readonly CatchUpBand[]
}

/** One IRMAA SURCHARGE tier (Medicare Part B + Part D income-related adjustment). A
 *  tier applies when MAGI EXCEEDS its threshold — or REACHES it, when the tier declares
 *  `lowerBoundInclusive` (the statute's "at least" row); $1 over → the full tier. The
 *  consumer selects the highest tier that applies (`healthOverlay.irmaaTierApplies`, the
 *  ONE predicate), else no surcharge. Surcharges are PER ENROLLED PERSON and ADD to the
 *  standard Part B premium (Part D has no modeled base — only the surcharge). */
export interface IrmaaTier {
  /** MAGI threshold for SINGLE filers (the tier's lower line). */
  readonly singleMagiThreshold: number
  /** MAGI threshold for MARRIED-FILING-JOINTLY (the tier's lower line). */
  readonly mfjMagiThreshold: number
  /** Whether a MAGI exactly ON the line already owes this tier. 42 U.S.C. §1395r(i)(3)(C)(i)(III):
   *  tiers 1–4 read "More than $X" (false — the line itself is the tier below's last dollar); the
   *  top reads "At least $500,000" (true — the line dollar owes the top tier). Declared per tier,
   *  never inferred from a tier's index. */
  readonly lowerBoundInclusive: boolean
  /** How the line moves with prices after the schedule's bill year (§1395r(i)(5)): 'cpi-lagged' —
   *  {@link statuteSingleAmount} × the 12-month CPI-U average ending August of the year BEFORE the bill
   *  year over the average ending August of the schedule's `lineCpiBaseAugust` (subparagraph (A);
   *  tiers 1–4); 'frozen-then-cpi' — held nominal through `topTierFrozenThrough`, then the same read
   *  over its August-of-(frozenThrough − 1) base (subparagraph (C); the top tier). Both round to the
   *  nearest $1,000 AFTER the increase (B), so a line is never last year's rounded line compounded.
   *  Read ONLY by `healthOverlay.irmaaStatuteSingleLine`. */
  readonly lineIndexing: 'cpi-lagged' | 'frozen-then-cpi'
  /** The SINGLE dollar amount the statute itself names for this tier's line, the amount (5) indexes:
   *  (2)'s $85,000 threshold and (3)(C)(i)(III)'s $107,000 / $133,500 / $160,000 / $500,000 (the table
   *  for years from 2019). Never a published year's rounded line. */
  readonly statuteSingleAmount: number
  /** Monthly Part B IRMAA surcharge (on top of the standard premium), per person. */
  readonly partBSurchargeMonthly: number
  /** Monthly Part D IRMAA surcharge, per person. */
  readonly partDSurchargeMonthly: number
}

/** The IRMAA schedule. IRMAA uses a `magiLookbackYears`-year-lagged MAGI (2026 IRMAA
 *  is set by 2024 MAGI). `tiers` are the SURCHARGE tiers in ascending MAGI order; the
 *  base/standard tier (no surcharge) is IMPLICIT — return 0 below the first threshold.
 *  The standard Part B premium lives in `partB2026` (single-sourced); per-tier TOTALS
 *  are derived (base + surcharge), never re-typed here. */
export interface IrmaaSchedule {
  /** The BILL year these lines are published for (the nominal anchor every later year's line is
   *  indexed from — `healthOverlay.irmaaScheduleAsCompared`). */
  readonly billYear: number
  /** Years of MAGI lookback (2 — 2026 IRMAA keys off 2024 MAGI). */
  readonly magiLookbackYears: number
  /** Surcharge tiers, ascending; selection = the highest tier that applies (`lowerBoundInclusive`). */
  readonly tiers: readonly IrmaaTier[]
  /** Surcharge is charged per enrolled person (a couple both enrolled pays it twice). */
  readonly perPerson: boolean
  /** The top tier's threshold is inflation-frozen through this year (then re-indexes from the
   *  12-month CPI-U average ending August of this year − 1, §1395r(i)(5)(C)(ii)). */
  readonly topTierFrozenThrough: number
  /** The August whose 12-month CPI-U average the tiers-1–4 lines are indexed from (§1395r(i)(5)(A):
   *  August 2018 "in the case of a calendar year beginning with 2020"). */
  readonly lineCpiBaseAugust: number
  /** A voluntary Roth conversion is NOT an SSA-44 life-changing event (cannot appeal it away). */
  readonly rothConversionIsSsa44LifeChangingEvent: boolean
}

/** One realized 12-month window of the CPI-U (all items, U.S. city average, not seasonally adjusted, 1982–84 = 100;
 *  BLS series CUUR0000SA0) ending with August of `augustYear`: the twelve published monthly indexes, September of
 *  `augustYear − 1` through August, `null` where BLS never published the month (October 2025, the 2025 lapse in
 *  appropriations). The window's average is the mean of the published months (`healthOverlay.cpiUAugustAverage`). */
export interface CpiUAugustWindow {
  readonly augustYear: number
  readonly septemberToAugust: readonly (number | null)[]
}

// ---- Medicare cost-trend value shapes (the trend sourcing unit) ---------------

/** One projected NOMINAL standard Part B monthly premium (2026 Trustees Report Table V.E2,
 *  p.207 — transcribed verbatim). The 2026 anchor row is NOT stored here — the standard
 *  premium's one canonical home is `partB2026.standardPremiumMonthly` (burned/057: a dated
 *  figure is never re-typed; the identity V.E2[2026] == partB2026 is test-pinned). */
export interface PartBPremiumProjectionYear {
  readonly calendarYear: number
  /** The Trustees' projected nominal standard monthly premium for that calendar year. */
  readonly nominalMonthly: number
}

/** One projected NOMINAL monthly Part D IRMAA add-on row (2026 Trustees Report Table V.E4,
 *  p.211–212 — transcribed verbatim, one value per surcharge tier ascending). The 2026 anchor
 *  row is NOT stored here — the Part D surcharges' one canonical home is
 *  `irmaa.tiers[].partDSurchargeMonthly` (identity test-pinned). THE 2030 CLIFF IS REAL DATA:
 *  the IRA §11201 6%/yr cap on the base beneficiary premium lapses after 2029 and the
 *  20%-of-bid formula takes over — the add-ons jump ~3× in 2030 (V.E4 footnote 3). The
 *  per-tier ratios DIVERGE across that boundary (tier 1 ≈ 3.57×, tier 5 ≈ 2.46×), so a
 *  scalar Part-D scale — or any derivation off the Part D base premium — is FALSIFIED by the
 *  primary; the engine consumes these rows verbatim (primary-source-wins over the council's
 *  guessed tied-to-base mechanism, recorded in the build spec). */
export interface PartDIrmaaProjectionYear {
  readonly calendarYear: number
  /** Monthly per-person add-on per surcharge tier, ascending (length = the IRMAA tier count). */
  readonly addOnsMonthly: readonly number[]
}

/**
 * The Medicare cost-trend table (the trend sourcing unit, council wf_c673339e-257).
 * Shape (c): the year-keyed primary table — Table V.E2's nominal premiums verbatim for the
 * near decade, deflated IN-ENGINE horizon-matched (near-term CPI on the near decade, never
 * the ultimate), with the ultimate real escalator beyond the table's edge. Every field is a
 * PRIMARY figure from ONE report edition (no mixing); all derivations (real premiums, the
 * ultimate real growth) happen in the consumer (`buildPartBPricingSchedule`) so each stored
 * figure keeps per-figure provenance (insight 022).
 */
export interface MedicareCostTrendTable {
  /** The ONE Trustees Report edition every figure comes from (2026 — no edition mixing). */
  readonly reportEdition: number
  /** The real-dollar anchor year (2026 — the engine's real-$ basis; scale 1.0 by definition). */
  readonly anchorYear: number
  /** Projected nominal premiums for anchorYear+1 .. the table edge, ascending contiguous
   *  (Table V.E2 verbatim; the anchor-year row lives in `partB2026`). */
  readonly premiums: readonly PartBPremiumProjectionYear[]
  /** Projected nominal Part D IRMAA add-ons for anchorYear+1 .. the table edge, ascending
   *  contiguous (Table V.E4 verbatim; the anchor-year row lives in `irmaa.tiers`). Consumed
   *  per-tier — see {@link PartDIrmaaProjectionYear} for why a scalar scale is forbidden. */
  readonly partDIrmaa: readonly PartDIrmaaProjectionYear[]
  /** Near-term CPI-W average over the table window (the Social Security Trustees' adjusted CPI index, 2026–2035: 2.41%/yr) —
   *  applied uniformly per-year within the table (the horizon-matched deflator; the
   *  uniform-application choice is a named derivation, see the entry note). */
  readonly cpiNearTermAvg: number
  /** Ultimate CPI-W assumption (Table III.B12: 2.4%/yr) — the tail deflator component. */
  readonly cpiUltimate: number
  /** Ultimate per-beneficiary Part B NOMINAL cost growth excl. demographics (§III.D: 3.8%/yr).
   *  The tail's real growth is DERIVED in the consumer: (1+this)/(1+cpiUltimate) − 1 ≈ +1.37%. */
  readonly ultimateNominalGrowth: number
  /** The adoption-era string (the extras-2026b idiom) — a revision of any component mints a
   *  NEW vintage alongside the new figures, firing the U13 staleness clock BY DESIGN. */
  readonly vintage: string
}

/** One year the marketplace growth path is pinned at; the years between two pins run on a straight line between them
 *  (`healthOverlay`'s one reader), before the first pin at the first's rates and past the last at the last's. Both rates
 *  are a year's step over the year before, as fractions. */
export interface MarketplaceGrowthPin {
  readonly calendarYear: number
  /** How fast the benchmark premium for ONE FIXED AGE outgrows prices (ageing is the age curve's, never counted here). */
  readonly premiumOverPrices: number
  /** How fast premiums outgrow income per person (GDP per person), which is what raises the household's required share. */
  readonly premiumOverIncome: number
}

/** What marketplace cover costs in later years (the finish plan's step 8): the steps already published, then the path.
 *  One table, so the premiums and the household's required share can never grow on two readings. */
export interface MarketplaceCostTrendTable {
  /** The published steps: the same benchmark plan's monthly price the year before and in `calendarYear`, in each year's own
   *  dollars. A new year's step is ADDED; an old one stays, since a plan built before it still grows through it. */
  readonly publishedSteps: readonly { readonly calendarYear: number; readonly monthlyBefore: number; readonly monthly: number }[]
  /** Ascending by year. */
  readonly pins: readonly MarketplaceGrowthPin[]
}

/** How a person's own medical costs grow (the finish plan's step 8, item 2): the drug plan's published premiums by year, and
 *  yearly rates over prices for the supplement and for what a household pays out of pocket. */
export interface PersonalMedicalTrendTable {
  /** The drug plan's base premium, nominal dollars a month, ascending from the year after the anchor (2026's own figure is
   *  `medicareExtrasTypical.partDBaseBeneficiaryMonthly`, one home per figure). */
  readonly partDBase: readonly { readonly calendarYear: number; readonly nominalMonthly: number }[]
  /** The drug plan past the printed years, over prices a year. */
  readonly partDAfter: number
  /** Medicare's cost sharing per person, over prices a year, by the last year each rate serves; the last row serves every
   *  later year (`throughYear: null`). The supplement's stand-in, and out-of-pocket costs from 65. */
  readonly costSharing: readonly { readonly throughYear: number | null; readonly overPrices: number }[]
  /** Out-of-pocket costs before 65, over prices a year. */
  readonly outOfPocketBefore65: number
}

// ---- Social Security value shapes (the PIA-driven benefit sub-engine) ---------

/** A reduction/credit rate stated the SSA way: "numerator/denominator of 1% per
 *  month" (e.g. 5/9 of 1%). The per-month fraction OF PIA is `numerator /
 *  (denominator × 100)`; the sub-engine keeps the arithmetic INTEGER so the
 *  published factors (exactly 0.7000 at 62/FRA67) fall out — never a stored decimal. */
export interface PerMonthRate {
  readonly numerator: number
  readonly denominator: number
}

/** A two-segment actuarial-reduction schedule for claiming BEFORE FRA. The first
 *  `firstMonths` months reduce at `firstRate`; each later month at `laterRate`. The
 *  WORKER (POMS RS 00615.101) and SPOUSE (RS 00615.201) schedules DIFFER in the
 *  first segment (5/9 vs 25/36 of 1%) and converge beyond it (both 5/12). */
export interface ReductionSchedule {
  readonly firstMonths: number
  readonly firstRate: PerMonthRate
  readonly laterRate: PerMonthRate
}

/** The delayed-retirement-credit schedule for claiming AFTER FRA (POMS RS
 *  00615.690/.692). A flat `ratePerMonth` accrues from FRA through the month before
 *  `throughAge`; the per-person month cap is DERIVED = `throughAge×12 − fraMonths`
 *  (= 36 at FRA 67), never a literal. Sourced ONLY for the `bornFromYear`+ cohort —
 *  an older birth year (step-down rates) must fail loud, never default to 8%. */
export interface DelayedRetirementCredit {
  readonly ratePerMonth: PerMonthRate
  readonly throughAge: number
  /** Earliest birth year this flat rate covers (1943 — the 8%/yr cohort). */
  readonly bornFromYear: number
}

/** One full-retirement-age (or survivor-FRA) band: births through `bornThrough`
 *  (inclusive; `null` = all later) attain FRA at `fraMonths` (age-in-MONTHS — the
 *  graduated 1955–59 band is fractional, so a bare year silently breaks it). */
export interface FraBand {
  readonly bornThrough: number | null
  readonly fraMonths: number
}

/** The survivor (widow/er) age-reduction rule (POMS RS 00615.301/.310). The
 *  reduction grows from 0 at survivor-FRA to `maxReductionPct` at `earliestAge`; the
 *  per-month fraction is DERIVED from the 60→survivor-FRA span (so it holds 28.5%
 *  across cohorts — never hardcode 19/40). A disabled survivor (DWB) takes the flat
 *  `maxReductionPct` from `disabledEarliestAge`. */
export interface SurvivorReduction {
  readonly earliestAge: number
  readonly disabledEarliestAge: number
  readonly maxReductionPct: number
}

/** The Retirement-Insurance-Benefit limit on a survivor benefit when the deceased
 *  claimed reduced RIB before death (POMS RS 00615.320): the survivor benefit is
 *  capped at the GREATER of `floorPctOfDeathPia` × the death PIA or the deceased's
 *  actual reduced benefit — a "larger-of", with 82.5% a FLOOR within the cap, never
 *  a flat haircut. */
export interface RibLim {
  readonly floorPctOfDeathPia: number
}

/** The deemed-filing DOB cutoff (POMS GN 00204.035; BBA-2015 §831): DOB on/after
 *  this date ⇒ filing for own-retirement OR spousal deems BOTH (restricted
 *  application gone). Survivor benefits are exempt. */
export interface DeemedFilingCutoff {
  readonly year: number
  readonly month: number
  readonly day: number
}
