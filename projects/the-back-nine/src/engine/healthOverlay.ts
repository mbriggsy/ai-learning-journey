/**
 * The income-aware healthcare overlay (P1·U3). Like the tax overlay, it is the structural
 * sibling of the earned-income bridge (cross-cutting contract #3): a per-year deterministic
 * transform of the cash-flow term, indexed by absolute year, consuming ZERO random draws, that
 * grosses the withdrawal UP further (net ACA premium pre-65 / IRMAA surcharge post-65 are
 * spending) and reduces byte-identically to the spine when off. The whole unit is PURE — no
 * entropy/clock/environment (the engine-purity lint covers `src/engine/**`).
 *
 * STATUS (per-milestone detail in git log; the load-bearing tested contracts in CLAUDE.md +
 * docs/insights/): U3 ships M1–M5 — the federal constants (`constants/health.ts`: ACA applicable-%,
 * FPL guidelines, the IRMAA schedule), the TWO MAGI calculators (below; ACA-MAGI and IRMAA-MAGI are
 * deliberately distinct numbers, research §4a — the single fact the whole pre-65↔post-65 model rests
 * on), the pre-65 ACA premium fixed-point + explicit 400%-FPL cliff (`solveAcaFundedGross`, wired
 * into `taxOverlay.ts`/`simulate.ts`), the post-65 IRMAA 2-yr-lagged feed-forward, and M5's HSA 4th
 * bucket SPEND side (`hsaQualifiedSpend` below, wired into `taxOverlay.ts` — the 2026-06-08 reshape
 * moved HSA *contributions* to the accumulation track's C2). M6 (the final cross-overlay
 * integration battery + the solver output contract, 2026-06-10) COMPLETES the unit.
 * Each cost-input stream + its reduce-to-spine wiring lands with its first
 * consumer, carrying a `Number.isFinite`-first R19 guard at BOTH `validateParams` and the overlay
 * backstop (insights 008/010 — the proven U2 as-we-go pattern). See
 * docs/plans/1-engine.md (U3) +
 * docs/decisions/accumulation-fuck-off-date.md (B1 / HSA spend) +
 * docs/research/pre65-healthcare.md.
 *
 * LOAD-BEARING CONTRACTS (do not regress; each is documented + tested at its implementation site):
 *   1. MAGI is read ONLY off the tax overlay's converged FLOORED components. `taxOverlay.ts`'s
 *      `solveGrossWithdrawal` emits them on a {@link GrossUpSolution} (the `realizedGain` is already
 *      past its `Math.max(0, …)` floor). Re-deriving MAGI from a raw taxable-gain/loss ledger would
 *      let a down-market NEGATIVE gain flow in and UNDERSTATE both MAGIs — the project's named
 *      calm-but-wrong sign-inversion (an understated MAGI makes a conversion look cheaper than it is).
 *   2. The 400%-FPL cliff is a RELATIONAL branch on float MAGI: a RAW `magi > cliffMagi` (gap 6's U12). §36B's 400% is
 *      inclusive, and since the limit is keyed by coverage year and deflated into the engine's dollars it sits OFF the
 *      whole-dollar grid, so a ceil would read a year up to $1 under the limit as over and take its whole discount
 *      (insight 012's 2026-09-26 refinement; on the 2026 row's whole-dollar limit the two compares agree, insight 012
 *      itself). Finiteness is checked first (insight 010).
 *   3. Tax-free interest (the yearly yield build's U4, R10) enters BOTH MAGIs AND §86 provisional income in ONE change:
 *      `MagiComponents.taxFreeInterest` is the one field both calculators add, and the gross-up that fills it also puts
 *      the same dollars in `taxableSocialSecurity`'s other income (`taxOverlay.ts`'s `solveGrossWithdrawal`), never in
 *      AGI, the federal tax or the surtax. Touching the MAGIs alone would still understate IRMAA-MAGI (the taxable SS
 *      feeding it is computed from the provisional income), and the provisional income alone would understate both.
 */
import type { CapitalLossSplit } from '@engine/capitalLoss'
import {
  acaAgeRatingCurve,
  acaApplicablePercentageByCoverageYear,
  acaApplicablePercentageEnhanced,
  costSharingReductionCeiling,
  cpiUAugustWindows,
  federalPovertyGuidelinesByCoverageYear,
  irmaa,
  marketplaceCostTrend,
  medicareCostTrend,
  medicareExtrasTypical,
  partB2026,
  personalMedicalTrend,
  type AcaApplicablePercentageTable,
  type CoverageYearRow,
  type IrmaaSchedule,
  type IrmaaTier,
  type MarketplaceGrowthPin,
  type MedicareCostTrendTable,
} from '@engine/constants'
import type { FilingStatus, ItemizedYear, PersonPremiums } from '@shared/model'
import { cpiGrowth, cumulativePriceIndex, frameDollarsPer, priceFrameBase, priceFrameYear, type PriceShift } from '@engine/priceIndex'

/**
 * The per-year ingredients BOTH MAGIs are built from — the tax overlay's converged-gross
 * quantities (the funded `gross` is solved upstream in `taxOverlay.ts`, then these are read off
 * at convergence). Grouping them into one object means the two calculators read the SAME inputs
 * and can differ ONLY in their documented Social-Security treatment — they can never silently
 * diverge on anything but SS.
 *
 * AGI, as the overlay composes it, is `nonSSordinary + realizedGain + ssBenefitTaxable` — so the
 * two MAGIs below are each that AGI, differing only in whether the SS term is the FULL benefit
 * (ACA) or its TAXABLE portion (IRMAA).
 *
 * STATUTORY-COMPLETENESS NOTE: the full MAGI definition also adds tax-exempt interest and excluded foreign earned
 * income to BOTH variants (26 U.S.C. §36B(d)(2)(B); 42 U.S.C. §1395r(i)(4)). Tax-exempt interest is carried since the
 * yearly yield build's U4 ({@link MagiComponents.taxFreeInterest}: the typed 1099-INT box 8 plus 1099-DIV box 12 a
 * brokerage account pays, never estimated). Excluded foreign income has no input, so it stays omitted. THE RULE AS
 * BUILT (the landmine this note once carried): tax-free interest is in BOTH MAGIs **and** in §86 provisional income
 * (`taxableSocialSecurity`'s first argument in `taxOverlay.ts`), in the SAME gross-up pass, so IRMAA-MAGI also carries
 * the taxable Social Security it pulls in; it never reaches AGI, the federal brackets, the surtax's MAGI or the
 * deduction's.
 */
export interface MagiComponents {
  /** Ordinary income excluding Social Security: the pre-tax distribution actually taxed
   *  (`max(spending pre-tax draw, RMD)`) + any Roth conversion. (Roth / taxable-basis
   *  withdrawals are NOT ordinary income, so they never enter here — the MAGI-invisible lever.) */
  readonly nonSSordinary: number
  /** Realized long-term capital gain / qualified dividends for the year (in AGI; floored at 0 by
   *  the producer — a down-market loss must not become negative MAGI; see M3 landmine #1). */
  readonly realizedGain: number
  /** The FULL Social-Security benefit (gross), before the provisional-income haircut — the figure
   *  ACA-MAGI effectively counts in full. */
  readonly ssBenefitFull: number
  /** The TAXABLE portion of the SS benefit (IRS Pub 915 Worksheet 1 result) — the part that lands
   *  in AGI, and therefore the only SS that IRMAA-MAGI sees. */
  readonly ssBenefitTaxable: number
  /** Tax-free interest (the yearly yield build's U4, KTD6 step 4): out of AGI, in BOTH MAGIs (and, by its producer, in
   *  §86's provisional income). REQUIRED, so no producer can leave it out and read calm; 0 in a year with none, where
   *  each calculator's `+ 0` keeps its sum's bits. */
  readonly taxFreeInterest: number
  /** A carried-over capital loss's year (`capitalLoss.ts`): what it took off the gains and off other income. Both are
   *  ALREADY off {@link realizedGain} and {@link nonSSordinary} (which can then sit under $0), so no calculator reads it;
   *  the year loop does, to move the balance on. ABSENT in a year with no loss. */
  readonly capitalLoss?: CapitalLossSplit
  /** The year's deductible costs, its whole state income tax in them, as the year's federal tax read them. No calculator reads
   *  it (no deduction is in either MAGI); every reader of the year's taxable income does. ABSENT for a run that enters
   *  nothing to itemize. */
  readonly itemized?: ItemizedYear
}

/**
 * A solved per-year gross-up (M3): the converged gross withdrawal PLUS the floored MAGI ingredients
 * read off the converging pass. Surfacing the components HERE — instead of recomputing MAGI off a
 * raw taxable-gain ledger — is the load-bearing fix for the named sign-inversion (a down-market
 * negative gain would understate MAGI; see the M3 wiring landmines above). `taxOverlay.ts`'s
 * `solveGrossWithdrawal` produces this; the ACA solver consumes `acaMagi(components)` off it.
 */
export interface GrossUpSolution {
  readonly gross: number
  /** Present only where the funding need was below 0 (a year nobody works whose income is above its spending): the part of
   *  that income the need and its tax did not take, at least 0. `gross` is 0 wherever this is above 0. */
  readonly incomeLeft?: number
  readonly components: MagiComponents
}

/**
 * ACA-MAGI (pre-65 premium-tax-credit basis): `AGI + non-taxable SS + tax-exempt interest` (+ excluded
 * foreign income, 0 here), so the FULL Social-Security benefit effectively counts (the
 * non-taxable portion is added back on top of the taxable portion already in AGI). Drives the
 * §36B PTC and the 400% FPL cliff. (research §4a; IRS Pub 974 / Form 8962.)
 */
export function acaMagi(c: MagiComponents): number {
  return c.nonSSordinary + c.realizedGain + c.ssBenefitFull + c.taxFreeInterest
}

/**
 * The year's income for the marketplace discount: {@link acaMagi} of what the portfolio and Social Security bring, plus the
 * income no withdrawal brings (`outsideIncome`: a working year's pay and investment income, 0 in a year nobody works). The
 * ONE sum the solve, the rails, the line search and every readout judge the limit by, so none can add it in another order
 * (insight 146).
 */
export function marketplaceIncome(c: MagiComponents, outsideIncome: number): number {
  return acaMagi(c) + outsideIncome
}

/**
 * IRMAA-MAGI (post-65 Medicare Part B/D surcharge basis): `AGI + tax-exempt interest`,
 * with NO Social-Security add-back — so only the TAXABLE portion of SS (already in AGI) counts.
 * Distinct from {@link acaMagi} by exactly the non-taxable SS portion; the IRMAA bill keys off
 * this value two years in arrears (the lag is M4). (research §4a; IRMAA-MAGI per SSA / Form 1040.)
 */
export function irmaaMagi(c: MagiComponents): number {
  return c.nonSSordinary + c.realizedGain + c.ssBenefitTaxable + c.taxFreeInterest
}

// =========================================================================
// The pre-65 ACA premium-funding fixed-point (M3 · Slice 2).
//
// Pre-65, the household funds spending PLUS a marketplace health premium that is offset by a
// §36B Premium Tax Credit. The PTC depends on ACA-MAGI, which depends on the withdrawal, which
// depends on the net premium — a same-year circular reference (the IRS resolves the identical
// SEHI↔PTC circularity iteratively, Pub 974 / Rev. Proc. 2014-41). We solve it as a BISECTION
// over the net premium P ∈ [0, enrolled], because the map gains a DISCONTINUITY at the 400%-FPL
// cliff: rather than let an iterator oscillate across it, we hoist the cliff OUT into an explicit
// two-candidate branch (under-cliff bisection vs over-cliff PTC=0) and pick the cheaper feasible.
//
// PURE: a function of (cash inputs, the constants, an injected `fundNet` closure). Reads ZERO draws
// (CRN-safe). The two MAGI calculators above are the only way MAGI is obtained — never recomputed
// off a raw-gain ledger (the named sign-inversion; M2 landmine #1).
// =========================================================================

/** Solve the inner tax gross-up for a given net-of-health spending target, returning the converged
 *  gross AND its floored MAGI components (a {@link GrossUpSolution}). `taxOverlay.ts`'s
 *  `solveGrossWithdrawal` is wrapped in this shape (Slice 4); a synthetic closure stands in for it
 *  in this slice's unit tests. The ACA solver calls it ONCE per probe and reads `acaMagi(.components)`. */
export type FundNet = (netTotal: number) => GrossUpSolution

/** The resolved pre-65 ACA outcome for one year: the gross withdrawal to fund (feeds `stepYear`),
 *  the net premium actually paid (the presence companion + `totalNetPremiumReal`), the PTC, the
 *  converged ACA-MAGI + its components, and two disclosure flags. */
export interface AcaSolution {
  /** {@link GrossUpSolution.incomeLeft}, once the premium is paid too. */
  readonly incomeLeft?: number
  /** The gross withdrawal that self-consistently funds baseNet + tax + the net health premium. */
  readonly gross: number
  /** The ACA net premium paid this year (enrolled − PTC, floored at 0). */
  readonly netPremium: number
  /** The §36B Premium Tax Credit applied (≥ 0; 0 over the cliff or below the 100%-FPL floor). */
  readonly ptc: number
  /** The converged ACA-MAGI (full SS counts) — the value the cliff/floor branches key off. */
  readonly magi: number
  readonly components: MagiComponents
  /** TRUE iff MAGI < 100% FPL (Medicaid territory): PTC forced to 0 (the ratified CONSERVATIVE
   *  direction — never an optimistic phantom marketplace credit), disclosed to the caller. */
  readonly belowFloor: boolean
  /** TRUE iff the cliff regime priced PTC = 0 because MAGI is strictly above the 400%-FPL cliff. */
  readonly overCliff: boolean
}

// Bisection controls. The bracket [0, enrolled] is STRUCTURAL (net premium is physically bounded:
// PTC ≥ 0 ⇒ net ≤ enrolled; net = max(0, enrolled − PTC) ⇒ net ≥ 0), so it needs no probing/expansion.
// The residual r(P) = impliedNetPremium(P) − P is monotone DECREASING WITHIN a single applicable-% band
// (the outer ACA loop is a gentle contraction there, slope ≈ applicable% ≤ ~0.10 — research §4b), but it
// is NOT globally monotone: the reverted table's applicable % JUMPS UP at 133% FPL (2.10→3.14), so r jumps
// UP where MAGI crosses 1.33×FPL and TWO self-consistent roots can bracket it (an under-133% one at 2.10%,
// an over-133% one at 3.14%). solveAcaFundedGross therefore SPLITS [0, enrolled] at the net premium where
// MAGI crosses each applicable-% discontinuity, bisects each (now-monotone) segment, and picks the CHEAPEST
// feasible self-consistent root — the rational household's equilibrium, and the same "pick cheaper" rule the
// cliff branch already uses. 64 halvings shrink any realistic premium far below a cent; a non-converged
// segment solve THROWS (fail-loud, never a default, burned/062) — ⚑ EXCEPT at the 100%-FPL eligibility floor,
// which is never split: where the subsidized premium's MAGI sits under the line and the full premium's over
// it, r jumps DOWN there with no root, and bisectSegment returns its probe once `b - a < ACA_EPSILON`
// with the residual still in the thousands. solveAcaFundedGross's last step refuses that probe: the year pays the
// FULL premium and funds it (the cautious reading; every year since solver 28). (Globally-unique-root
// was the M3 assumption the U3-exit code-review pilot corrected — the 133% kink was previously unhandled.)
const ACA_MAX_PASSES = 64
const ACA_EPSILON = 1e-6 // dollars (net-premium / bracket-width precision)
/** A kept probe funds the premium it charges to well under a cent at every real root; past this it is no root. */
const ACA_ROOT_TOLERANCE = 0.01

/** The row a coverage year reads from a table keyed by coverage year (`CoverageYearRow`, ascending): its own year's
 *  row, the newest row for a year past it, the oldest for a year before it (an aged plan built before 2026 reads the
 *  2026 row, as it always has). A non-integer year fails loud (a NaN would read the oldest row silently, insight 010). */
function coverageYearRow<T>(rows: readonly CoverageYearRow<T>[], coverageYear: number): CoverageYearRow<T> {
  if (!Number.isInteger(coverageYear)) {
    throw new Error(`[healthOverlay] coverageYear must be an integer calendar year (got ${coverageYear}) — insight 010`)
  }
  let row = rows[0]
  if (row === undefined) throw new Error('[healthOverlay] a coverage-year table has no rows (burned/062)')
  for (const r of rows) if (r.coverageYear <= coverageYear) row = r
  return row
}

/** The household's Federal Poverty Line dollar for `size` people in `coverageYear`, in the engine's REAL dollars (gap
 *  6's U12): the guidelines that coverage year reads (`federalPovertyGuidelinesByCoverageYear`: coverage 2026 the 2025
 *  guidelines, 2027 the 2026 ones), `base + (size−1)×increment` in that row's NOMINAL dollars, divided by the row's
 *  coverage-year price LEVEL (`cumulativePriceIndex`, insight 138: a level read, never a ratio of two). Past the newest
 *  row the newest row's deflated value holds (flat in real dollars); before the oldest the oldest's (index 1, the
 *  figures exactly as before). Every caller passes its own year's calendar year; the cliff dollar is DERIVED
 *  (`cliffFplFraction × fplForHousehold`), never re-typed. `priceShift`: the run's higher-inflation shift (the engine-stresses
 *  plan's KTD6.2; 0 without it): a published row is a fixed NOMINAL figure, so a faster price rise lowers its real value,
 *  and the rows past the newest hold that lowered value (the guidelines index with prices). */
export function fplForHousehold(size: number, coverageYear: number, priceShift: PriceShift): number {
  const row = coverageYearRow(federalPovertyGuidelinesByCoverageYear, coverageYear)
  const g = row.entry.value
  const printed = g.base + Math.max(0, size - 1) * g.perAdditionalPerson
  // A row older than the run's own dollars (a plan built after the newest row's year) is carried forward to them, as
  // every printed table is (`priceIndex.frameDollarsPer`); dividing by its level, 1 there, would leave it a year low.
  if (row.coverageYear < priceFrameYear(priceShift)) return printed * frameDollarsPer(row.coverageYear, priceShift)
  return printed / cumulativePriceIndex(row.coverageYear, priceShift)
}

/** Whether a marketplace year's income sits within reach of help with copays and deductibles: its income for the
 *  marketplace (`acaMagi`, the income the help reads) at or under 2.5 × the coverage year's poverty line for the people
 *  living (`costSharingReductionCeiling` over {@link fplForHousehold}, the year's own frame), compared on the cent grain
 *  (insight 146: a year sitting exactly at the line reads at it, never a float's dust over), the line inclusive ("does
 *  not exceed"). The ONE predicate: the many-futures run's count ({@link HealthReadout}'s `copayHelpFraction`) and the
 *  Action Items tray's copay gate (`trayView.copayHelpReach`) both read it, so the count and the gate can never judge one
 *  year two ways (insight 132). Observed, never priced: no run charges the help. */
export function withinCopayHelp(acaIncome: number, livingCount: number, coverageYear: number, priceShift: PriceShift): boolean {
  const line = costSharingReductionCeiling.value.fplFraction * fplForHousehold(livingCount, coverageYear, priceShift)
  return Math.round(acaIncome * 100) <= Math.round(line * 100)
}

/** One calendar year's rates on the marketplace growth path (`marketplaceCostTrend`): a straight line between two pins,
 *  the first pin's rates before it and the last's past it. */
function marketplaceRates(calendarYear: number): Omit<MarketplaceGrowthPin, 'calendarYear'> {
  const pins = marketplaceCostTrend.value.pins
  let from = pins[0]
  if (from === undefined) throw new Error('[healthOverlay] the marketplace growth path has no pins (burned/062)')
  for (const to of pins) {
    if (calendarYear <= to.calendarYear) {
      const span = to.calendarYear - from.calendarYear
      const w = span > 0 ? Math.max(0, calendarYear - from.calendarYear) / span : 0
      return {
        premiumOverPrices: from.premiumOverPrices + w * (to.premiumOverPrices - from.premiumOverPrices),
        premiumOverIncome: from.premiumOverIncome + w * (to.premiumOverIncome - from.premiumOverIncome),
      }
    }
    from = to
  }
  return from
}

/** How far marketplace premiums for one fixed age have outgrown prices by each year of a plan, as a factor on today's
 *  quote (`marketplaceCostTrend`): 1 through the year the quote was typed ({@link priceFrameBase}), then the published
 *  step for each year one covers and the path's rate for every other. Intake multiplies it into both yearly price lists
 *  (`intakeMap.escalateQuote`), beside the age curve. A running product of each year's own step, never a quotient of two
 *  levels (insight 138). It takes no price shift: in a higher-inflation run premiums rise with prices, as Medicare's do. */
export function marketplaceGrowthFactors(startCalendarYear: number, horizonYears: number): readonly number[] {
  const base = priceFrameBase(startCalendarYear)
  const published = marketplaceCostTrend.value.publishedSteps
  const factors: number[] = []
  let factor = 1
  for (let t = 0; t < horizonYears; t += 1) {
    const year = startCalendarYear + t
    if (year > base) {
      const step = published.find((s) => s.calendarYear === year)
      factor *=
        step !== undefined
          ? step.monthly / step.monthlyBefore / cpiGrowth(year - 1, year, 0)
          : 1 + marketplaceRates(year).premiumOverPrices
    }
    factors.push(factor)
  }
  return factors
}

/** A premium printed for `quoteYear`, as the quote a plan built in `startCalendarYear` would have typed. A plan's quote is
 *  read at its own year's prices and grown from there ({@link marketplaceGrowthFactors}), so a later year's price is first
 *  taken back over the same published steps; the growth then lands on the printed price in `quoteYear`. A quote for the
 *  plan's own year, or an earlier one, is returned as it is, like a typed one. */
export function quoteInPlanYear(monthly: number, quoteYear: number, startCalendarYear: number): number {
  let quote = monthly
  for (let year = priceFrameBase(startCalendarYear) + 1; year <= quoteYear; year += 1) {
    const step = marketplaceCostTrend.value.publishedSteps.find((s) => s.calendarYear === year)
    if (step === undefined) throw new Error(`[healthOverlay] no published premium step into ${year} (burned/062)`)
    quote *= step.monthlyBefore / step.monthly
  }
  return quote
}

/** {@link quoteInPlanYear}'s mirror: a premium quoted for `quoteYear`, as the price of the later year a plan now starts in,
 *  for one fixed age (intake adds the years on the age curve). In each year's own dollars, so it is the rise the plan built in
 *  `quoteYear` charges by then ({@link marketplaceGrowthFactors}) with the price rise put back in: a published step as it is
 *  printed, and every other year the path's rate over prices times that year's price rise. Like the growth, it starts after
 *  the year the quote is read at ({@link priceFrameBase}). A quote for the plan's own year, or a later one, comes back as it is. */
export function quoteForwardToPlanYear(monthly: number, quoteYear: number, startCalendarYear: number): number {
  let quote = monthly
  for (let year = priceFrameBase(quoteYear) + 1; year <= startCalendarYear; year += 1) {
    const step = marketplaceCostTrend.value.publishedSteps.find((s) => s.calendarYear === year)
    quote *= step !== undefined ? step.monthly / step.monthlyBefore : (1 + marketplaceRates(year).premiumOverPrices) * cpiGrowth(year - 1, year, 0)
  }
  return quote
}

/** Medicare's cost sharing per person: one calendar year's step over prices (`personalMedicalTrend.costSharing`). */
function costSharingRate(calendarYear: number): number {
  for (const row of personalMedicalTrend.value.costSharing) if (row.throughYear === null || calendarYear <= row.throughYear) return row.overPrices
  throw new Error(`[healthOverlay] no cost-sharing rate serves ${calendarYear} (burned/062)`)
}

/** The drug plan's step over prices into `calendarYear`: the printed premium over the year before's, less the year's price
 *  rise; past the printed years the sourced rate. */
function partDRealStep(calendarYear: number): number {
  const { partDBase, partDAfter } = personalMedicalTrend.value
  const printed = (year: number): number | undefined =>
    year === medicareCostTrend.value.anchorYear
      ? medicareExtrasTypical.value.partDBaseBeneficiaryMonthly
      : partDBase.find((r) => r.calendarYear === year)?.nominalMonthly
  const now = printed(calendarYear)
  if (now === undefined) return 1 + partDAfter
  const before = printed(calendarYear - 1)
  if (before === undefined) throw new Error(`[healthOverlay] the drug plan's printed premiums have a gap before ${calendarYear} (burned/062)`)
  return now / before / cpiGrowth(calendarYear - 1, calendarYear, 0)
}

/** {@link medicareExtrasGrowth} by the year the figure was typed, then by calendar year: a cache of a pure function (the
 *  year loop asks per enrolled year, per path). */
const extrasGrowth = new Map<number, Map<number, number>>()

/** How far the premiums beyond Part B (the drug plan and the supplement) have outgrown prices by `calendarYear`, as a factor
 *  on the monthly figure the household gave or the typical one: 1 through the year it was typed ({@link priceFrameBase}).
 *  The figure is one lump, so each part grows on its own path and the two are weighed as the sourced typical figure is made
 *  up ($38.99 of drug plan in $243.99). A higher-inflation run leaves it alone, as it does Part B. */
export function medicareExtrasGrowth(startCalendarYear: number, calendarYear: number): number {
  const base = priceFrameBase(startCalendarYear)
  if (calendarYear <= base) return 1
  let byYear = extrasGrowth.get(base)
  if (byYear === undefined) extrasGrowth.set(base, (byYear = new Map()))
  const cached = byYear.get(calendarYear)
  if (cached !== undefined) return cached
  let drugPlan = 1
  let supplement = 1
  for (let y = base + 1; y <= calendarYear; y += 1) {
    drugPlan *= partDRealStep(y)
    supplement *= 1 + costSharingRate(y)
  }
  const { partDBaseBeneficiaryMonthly: d, medigapPlanGNationalAvgMonthly: g } = medicareExtrasTypical.value
  const factor = (d * drugPlan + g * supplement) / (d + g)
  byYear.set(calendarYear, factor)
  return factor
}

/** How far a household's out-of-pocket medical costs have outgrown prices by each sim year, as a factor on the yearly figure
 *  it gave: 1 through the year it was typed. The figure is the household's, so each person carries an equal share of it, on
 *  the path for their own age: the all-ages rate before 65, Medicare's cost sharing from 65. */
export function outOfPocketGrowthFactors(startCalendarYear: number, ages: readonly number[], horizonYears: number): readonly number[] {
  if (ages.length === 0) throw new Error('[healthOverlay] outOfPocketGrowthFactors needs at least one age')
  const base = priceFrameBase(startCalendarYear)
  const shares = ages.map(() => 1)
  const factors: number[] = []
  for (let t = 0; t < horizonYears; t += 1) {
    const year = startCalendarYear + t
    if (year > base) {
      ages.forEach((age, i) => {
        shares[i]! *= 1 + (age + t >= 65 ? costSharingRate(year) : personalMedicalTrend.value.outOfPocketBefore65)
      })
    }
    factors.push(shares.reduce((s, x) => s + x, 0) / shares.length)
  }
  return factors
}

/** The grown tables by coverage year: a cache of a pure function (the gross-up asks per pass, per year, per path). */
const grownAcaTables = new Map<number, AcaApplicablePercentageTable>()

/** The applicable-percentage table a marketplace year reads (gap 6's U12): the ENHANCED regime's statutory table
 *  (fixed, never keyed) where `enhanced`, else the reverted table re-issued for `coverageYear`
 *  (`acaApplicablePercentageByCoverageYear`; before the oldest row the oldest). Past the newest row every percentage
 *  grows from it by as much as premiums outgrew income per person, one step for each year before the coverage year
 *  (26 U.S.C. §36B(b)(3)(A)(ii)(I): "for the preceding calendar year"), so the household's own share rises with the
 *  premiums {@link marketplaceGrowthFactors} grows. The one home of the regime's table selection: the year loop, the
 *  solver's marketplace anchor and the health sheet read it. */
export function acaTableForCoverageYear(enhanced: boolean, coverageYear: number): AcaApplicablePercentageTable {
  if (enhanced) return acaApplicablePercentageEnhanced.value
  const row = coverageYearRow(acaApplicablePercentageByCoverageYear, coverageYear)
  const newest = acaApplicablePercentageByCoverageYear[acaApplicablePercentageByCoverageYear.length - 1]
  if (row !== newest || coverageYear === row.coverageYear) return row.entry.value
  const cached = grownAcaTables.get(coverageYear)
  if (cached !== undefined) return cached
  let growth = 1
  for (let y = row.coverageYear; y < coverageYear; y += 1) growth *= 1 + marketplaceRates(y).premiumOverIncome
  const table: AcaApplicablePercentageTable = {
    ...row.entry.value,
    bands: row.entry.value.bands.map((b) => ({
      ...b,
      applicablePctLow: b.applicablePctLow * growth,
      applicablePctHigh: b.applicablePctHigh * growth,
    })),
  }
  grownAcaTables.set(coverageYear, table)
  return table
}

/**
 * The applicable contribution percentage (as a FRACTION, e.g. 0.0844) for a household at
 * `fplFraction` of the poverty line, LINEARLY interpolated within its band. The caller gates the
 * 100%-FPL floor (below it there is no marketplace credit), so this is reached only for
 * `fplFraction ≥ eligibilityFloor`. The OPEN top band (`fplFractionHigh === null`, the enhanced
 * regime's "400% and higher") is FLAT. Above the last FINITE band with no open band (the reverted
 * regime above 400% FPL) the cliff-removed residual flat-extends the last band's high % — the cliff
 * itself is applied SEPARATELY as a feasibility gate, never folded in here.
 */
export function applicableContributionFraction(fplFraction: number, table: AcaApplicablePercentageTable): number {
  for (const band of table.bands) {
    if (band.fplFractionHigh === null) {
      if (fplFraction >= band.fplFractionLow) return band.applicablePctLow / 100
    } else if (fplFraction >= band.fplFractionLow && fplFraction < band.fplFractionHigh) {
      const span = band.fplFractionHigh - band.fplFractionLow
      const w = span > 0 ? (fplFraction - band.fplFractionLow) / span : 0
      return (band.applicablePctLow + w * (band.applicablePctHigh - band.applicablePctLow)) / 100
    }
  }
  // Reverted regime, above the top finite band: flat-extend the last band's high % (cliff-removed).
  const last = table.bands[table.bands.length - 1]
  // An EMPTY bands array is a MALFORMED table, not a 0%-contribution household: returning 0 here would
  // mean PTC = SLCSP (a phantom FULL subsidy) for everyone — the calm-but-wrong, survival-overstating
  // direction. Fail loud rather than default a figure the table failed to provide (burned/062). Dead for
  // the shipped 6-band tables; guards a future/corrupt vintage across the untyped boundary. (U3-exit pilot.)
  if (last === undefined) throw new Error('[healthOverlay] applicableContributionFraction: table has no bands (burned/062)')
  return last.applicablePctHigh / 100
}

/**
 * The CLIFF-REMOVED §36B PTC: `max(0, SLCSP − applicable% × MAGI)`. The 400%-FPL cliff is NOT
 * applied here (the solver branches on it explicitly); below the 100%-FPL eligibility floor the
 * credit is 0 (the ratified CONSERVATIVE direction — Medicaid territory, never an optimistic
 * phantom subsidy). Caller floors `netPremium = max(0, enrolled − min(ptc, enrolled))`.
 */
export function slidingScalePtc(
  magi: number,
  slcsp: number,
  fplDollar: number,
  table: AcaApplicablePercentageTable,
): number {
  const fplFraction = magi / fplDollar
  if (fplFraction < table.eligibilityFloorFplFraction) return 0
  const contribution = applicableContributionFraction(fplFraction, table) * magi
  return Math.max(0, slcsp - contribution)
}

/** Months of a year in which the same people hold marketplace cover, and their part of the year's price by the age curve (the
 *  enrolled premium and the benchmark are built in one proportion, so one share serves both). A SHARE, never dollars: a copy of
 *  a plan that raises its prices keeps its stretches. */
export interface CoverStretch {
  readonly months: number
  readonly share: number
}

/**
 * The §36B credit of a year whose people are covered for different months (`turning65.ts`), cliff-removed as
 * {@link slidingScalePtc} is: each month's is the lesser of that month's premium and its benchmark less a twelfth of the
 * applicable percentage times the WHOLE year's income (26 U.S.C. 36B(b)(2)), and the year's is their sum. Every month of a
 * stretch is alike, so a stretch is netted whole; two stretches never are: a month whose benchmark is under the household's
 * share gives nothing and takes nothing from another. `slcsp` and `enrolled` are the YEAR's figures.
 */
export function slidingScalePtcByStretch(
  magi: number,
  slcsp: number,
  enrolled: number,
  fplDollar: number,
  table: AcaApplicablePercentageTable,
  stretches: readonly CoverStretch[],
): number {
  const fplFraction = magi / fplDollar
  if (fplFraction < table.eligibilityFloorFplFraction) return 0
  const contribution = applicableContributionFraction(fplFraction, table) * magi
  let credit = 0
  for (const s of stretches) credit += Math.min(enrolled * s.share, Math.max(0, slcsp * s.share - (contribution * s.months) / 12))
  return credit
}

/**
 * The FPL-fraction thresholds where the applicable-% schedule JUMPS — a band whose low % differs from the
 * previous band's high %. The ACA residual netPremium(P)−P is monotone WITHIN a band but jumps UP at such a
 * threshold, so {@link solveAcaFundedGross} splits its bracket there to keep each segment monotone. The
 * reverted table has exactly ONE (133% FPL: 2.10→3.14); the enhanced table has none (every band joins
 * continuously). Continuous KINKS (slope changes with matching endpoints) need no split — only true jumps.
 */
function applicablePctDiscontinuityFractions(table: AcaApplicablePercentageTable): number[] {
  const out: number[] = []
  for (let i = 1; i < table.bands.length; i++) {
    const prev = table.bands[i - 1]
    const cur = table.bands[i]
    if (prev !== undefined && cur !== undefined && cur.applicablePctLow !== prev.applicablePctHigh) {
      out.push(cur.fplFractionLow)
    }
  }
  return out
}

const leftOf = (sol: GrossUpSolution): { readonly incomeLeft?: number } => (sol.incomeLeft === undefined ? {} : { incomeLeft: sol.incomeLeft })
/** What the year needed, tax and premium in it: the gross drawn, or below 0 by the income left. */
const needOf = (sol: GrossUpSolution): number => (sol.incomeLeft === undefined ? sol.gross : sol.gross - sol.incomeLeft)

/**
 * Solve the self-consistent gross withdrawal that funds `baseNet` of spending PLUS the year's net
 * ACA premium, given the benchmark `slcsp`, the actual `enrolled` premium, the household's
 * `fplDollar`, the applicable-% `table` (reverted = cliff regime; enhanced = no cliff), and the
 * inner-gross-up `fundNet` closure.
 *
 * STRUCTURE (cliff regime):
 *  1. R19 backstop — finiteness FIRST on every external input (insight 008/010); fail loud, never coerce.
 *  2. probe-at-0 — if even net-premium 0 (the most generous, lowest-withdrawal assumption) lands
 *     OVER the cliff, no under-cliff solution can exist (MAGI rises with the withdrawal),
 *     so go straight to the over-cliff (PTC=0) solve — skipping the bisection (the plan's named
 *     "high-spend, no feasible under-cliff" case).
 *  3. SPLIT [0, enrolled] at the net premiums where MAGI crosses an applicable-% DISCONTINUITY (the
 *     133%-FPL kink in the reverted table), so the residual is monotone within each segment. Without
 *     this the residual jumps UP at the kink → two self-consistent roots → a bracketing-dependent
 *     converge. No discontinuity in range (incl. the enhanced table) ⇒ one segment ⇒ the prior path.
 *  4. Bisect each monotone segment for a self-consistent under-cliff root and drop any root over the
 *     cliff (a RAW compare, gap 6's U12: the limit is deflated off the whole-dollar grid, so no ceil).
 *     STRICT cliff: 400% FPL EXACTLY is eligible (IRC §36B 100–400%).
 *  5. Among the feasible roots pick the CHEAPEST (least net premium ⇒ least withdrawal ⇒ smallest gross
 *     — `fundNet` is monotone): the rational household's equilibrium, and consistent with preferring
 *     under-cliff over over-cliff. None feasible ⇒ the over-cliff (PTC=0) solve.
 *
 * Enhanced regime (`cliffFplFraction === null`): no cliff branch — the bisection's sliding scale
 * already includes the flat-8.5% open top band above 400% FPL, so it is always feasible.
 *
 * `outsideIncome` (the separate-stops build's U6): the year's marketplace income that no withdrawal brings, a working
 * year's pay and investment income ({@link marketplaceIncome}). REQUIRED, 0 in a year nobody works: left out, a year with
 * pay reads a near-full discount, the rosy side.
 *
 * NO ROOT AT THE 100%-FPL FLOOR: a year's income can sit on the line, where funding the discounted premium lands it under
 * and funding the full one lands it over, so no premium is the one its own income owes. Such a year pays the FULL premium
 * and funds it (the cautious reading: no discount on income that only the full premium brings), with pay or without. The
 * probe the bisection stops on is never returned: it funded thousands less than it charged, and the gap read as tax.
 *
 * `stretches`: the year's months of cover, where someone goes to Medicare partway through it ({@link slidingScalePtcByStretch});
 * absent in every whole year. The net premium still never falls as income rises, so the search above holds.
 */
export function solveAcaFundedGross(
  baseNet: number,
  slcsp: number,
  enrolled: number,
  fplDollar: number,
  table: AcaApplicablePercentageTable,
  fundNet: FundNet,
  outsideIncome: number,
  stretches?: readonly CoverStretch[],
): AcaSolution {
  // (1) R19 backstop — finiteness FIRST (a NaN sails through every relational guard; insight 010).
  // validateParams shields `simulate`; this is the engine's own fail-loud backstop for a direct
  // caller (a future P3 control / P4 solver). Reject, never coerce (burned/062).
  // Below 0 is a year nobody works whose income is above its spending and Medicare: that income pays the premium first.
  if (!Number.isFinite(baseNet)) throw new Error(`[healthOverlay] baseNet must be finite (got ${baseNet})`)
  if (!Number.isFinite(slcsp) || slcsp < 0) throw new Error(`[healthOverlay] slcsp must be finite ≥ 0 (got ${slcsp})`)
  if (!Number.isFinite(enrolled) || enrolled < 0) throw new Error(`[healthOverlay] enrolledPremium must be finite ≥ 0 (got ${enrolled})`)
  if (!Number.isFinite(fplDollar) || fplDollar <= 0) throw new Error(`[healthOverlay] fplDollar must be finite > 0 (got ${fplDollar})`)
  if (!Number.isFinite(outsideIncome) || outsideIncome < 0) throw new Error(`[healthOverlay] outsideIncome must be finite ≥ 0 (got ${outsideIncome})`)

  const cliffMagi = table.cliffFplFraction !== null ? table.cliffFplFraction * fplDollar : null

  // Evaluate the cliff-removed self-consistent quantities at a candidate net premium P.
  const probeAt = (p: number) => {
    const sol = fundNet(baseNet + p)
    const magi = marketplaceIncome(sol.components, outsideIncome)
    if (!Number.isFinite(magi)) throw new Error('[healthOverlay] non-finite ACA-MAGI in the ACA solve (insight 010 — finiteness before any compare)')
    const ptc =
      stretches === undefined ? slidingScalePtc(magi, slcsp, fplDollar, table) : slidingScalePtcByStretch(magi, slcsp, enrolled, fplDollar, table, stretches)
    const netPremium = Math.max(0, enrolled - Math.min(ptc, enrolled))
    return { sol, magi, ptc, netPremium }
  }

  // The no-subsidy candidate: PTC = 0, the full enrolled premium funded (one call). Over the cliff, or on the 100%-FPL
  // line with no root.
  const fullPremiumSolution = (overCliff: boolean): AcaSolution => {
    const sol = fundNet(baseNet + enrolled)
    const magi = marketplaceIncome(sol.components, outsideIncome)
    if (!Number.isFinite(magi)) throw new Error('[healthOverlay] non-finite ACA-MAGI (over-cliff solve, insight 010)')
    return { gross: sol.gross, ...leftOf(sol), netPremium: enrolled, ptc: 0, magi, components: sol.components, belowFloor: false, overCliff }
  }
  const overCliffSolution = (): AcaSolution => fullPremiumSolution(true)

  // Solve the cliff-removed residual r(P) = netPremium(P) − P over a SINGLE monotone segment [lo, hi]
  // (r is strictly decreasing there). Returns the converged probe, or null when r has the same sign at both
  // ends (⇒ the root lives in another segment). ⚑ At the never-split 100%-FPL floor r can jump DOWN past zero
  // with no root, and the `b - a < ACA_EPSILON` exit returns a NON-root probe, which the solve's last step
  // replaces with the full premium. Finiteness-gated (insight 010).
  const bisectSegment = (lo: number, hi: number): ReturnType<typeof probeAt> | null => {
    const loProbe = probeAt(lo)
    const hiProbe = probeAt(hi)
    const rLo = loProbe.netPremium - lo
    const rHi = hiProbe.netPremium - hi
    if (!Number.isFinite(rLo) || !Number.isFinite(rHi)) {
      throw new Error('[healthOverlay] non-finite ACA residual (insight 010)')
    }
    if (Math.abs(rLo) < ACA_EPSILON) return loProbe
    if (Math.abs(rHi) < ACA_EPSILON) return hiProbe
    if (rLo < 0 || rHi > 0) return null // no sign change ⇒ the root is outside this segment
    let a = lo
    let b = hi
    for (let pass = 0; pass < ACA_MAX_PASSES; pass++) {
      const mid = (a + b) / 2
      const e = probeAt(mid)
      const r = e.netPremium - mid
      if (!Number.isFinite(r)) throw new Error('[healthOverlay] non-finite ACA residual (insight 010)')
      if (Math.abs(r) < ACA_EPSILON || b - a < ACA_EPSILON) return e
      if (r > 0) a = mid
      else b = mid
    }
    throw new Error(
      `[healthOverlay] ACA net-premium bisection did not converge in ${ACA_MAX_PASSES} passes ` +
        `(baseNet=${baseNet}, slcsp=${slcsp}, enrolled=${enrolled}) — refusing an unconverged premium (burned/062)`,
    )
  }

  // (2) probe-at-0: if even the lowest-withdrawal assumption is over the cliff, no under-cliff solution can
  // exist (MAGI rises monotonically with the withdrawal). A RAW compare (gap 6's U12, insight 012's refinement):
  // §36B's 400% is inclusive and a deflated limit sits off the whole-dollar grid.
  const at0 = probeAt(0)
  if (cliffMagi !== null && at0.magi > cliffMagi) return overCliffSolution()

  // (3) Partition [0, enrolled] at the net premiums where MAGI crosses an applicable-% DISCONTINUITY so each
  // segment's residual is monotone. r jumps UP at such a threshold (the 133%-FPL kink, 2.10→3.14), which
  // would otherwise admit TWO self-consistent roots and let a single bisection converge to a bracketing-
  // dependent one. MAGI is monotone-increasing in P (via fundNet), so each crossing maps to ONE net premium,
  // found by an inner bisection. (No discontinuity in range — incl. the whole enhanced table — ⇒ no split ⇒
  // identical to the prior single-bisection path, so every existing fixture is byte-identical.)
  const atEnrolled = probeAt(enrolled)
  const findPForMagi = (targetMagi: number): number => {
    let a = 0
    let b = enrolled
    for (let pass = 0; pass < ACA_MAX_PASSES; pass++) {
      const mid = (a + b) / 2
      if (probeAt(mid).magi < targetMagi) a = mid
      else b = mid
      if (b - a < ACA_EPSILON) return (a + b) / 2 // converged — the located split net premium
    }
    // Fail-loud SYMMETRY with bisectSegment (burned/062): 64 halvings of [0, enrolled] shrink the
    // bracket far below ACA_EPSILON, so this is unreachable in practice — but a SILENT (a+b)/2 on an
    // unconverged bracket is a MIS-LOCATED split point (a wrong segment boundary → the wrong, more-
    // expensive root, no thrown error). Refuse it rather than default. (U3-exit code-review-pilot
    // follow-up — the inner split-locator was the one iterative solve here that did NOT fail loud.)
    throw new Error(
      `[healthOverlay] findPForMagi (MAGI-discontinuity split) did not converge in ${ACA_MAX_PASSES} ` +
        `passes (targetMagi=${targetMagi}, enrolled=${enrolled}) — refusing a mis-split premium (burned/062)`,
    )
  }
  const splitPs = applicablePctDiscontinuityFractions(table)
    .map((frac) => frac * fplDollar)
    .filter((tau) => tau > at0.magi && tau < atEnrolled.magi)
    .map(findPForMagi)
    .sort((x, y) => x - y)
  const bounds = [0, ...splitPs, enrolled]

  // (4) Bisect each monotone segment; among the FEASIBLE (under-cliff) self-consistent roots keep the
  // CHEAPEST (lowest net premium ⇒ lowest gross — the rational household's equilibrium, and the same
  // "pick cheaper" rule the cliff branch uses).
  let best: ReturnType<typeof probeAt> | null = null
  for (let s = 0; s < bounds.length - 1; s++) {
    const lo = bounds[s] ?? 0
    const hiRaw = bounds[s + 1] ?? enrolled
    // An interior upper bound IS a discontinuity (MAGI = threshold there evaluates with the NEXT band);
    // sample the sign just inside it so this segment stays on its own monotone branch (insight 010 near-edge).
    const interiorRight = s + 1 < bounds.length - 1
    const hi = interiorRight ? Math.max(lo, hiRaw - ACA_EPSILON) : hiRaw
    const root = bisectSegment(lo, hi)
    if (root === null) continue
    if (cliffMagi !== null && root.magi > cliffMagi) continue // infeasible — over the 400% cliff (raw, as step 2)
    if (best === null || root.netPremium < best.netPremium) best = root
  }

  // (5) No feasible under-cliff root in any segment ⇒ over the cliff: fund the full enrolled premium at
  // PTC = 0 (the cliff regime). Enhanced/no-cliff always yields a feasible root, so best ≠ null there.
  if (best === null) {
    if (cliffMagi !== null) return overCliffSolution()
    throw new Error(
      `[healthOverlay] ACA net-premium solve found no feasible root in any segment ` +
        `(baseNet=${baseNet}, slcsp=${slcsp}, enrolled=${enrolled}) — refusing an unconverged premium (burned/062)`,
    )
  }

  // (6) Feasible (or enhanced/no-cliff). Below the 100%-FPL floor the PTC was forced to 0 inside
  // slidingScalePtc (conservative); surface the disclosure flag.
  const belowFloor = best.magi / fplDollar < table.eligibilityFloorFplFraction
  // A year whose income sits on the 100%-FPL line with no root: what the kept probe charges is not what it funds.
  if (Math.abs(needOf(best.sol) - needOf(fundNet(baseNet + best.netPremium))) > ACA_ROOT_TOLERANCE) return fullPremiumSolution(false)
  return {
    gross: best.sol.gross,
    ...leftOf(best.sol),
    netPremium: best.netPremium,
    ptc: best.ptc,
    magi: best.magi,
    components: best.sol.components,
    belowFloor,
    overCliff: false,
  }
}

// =========================================================================
// The post-65 IRMAA surcharge + full Medicare cost (M4).
//
// Post-65 the household enrolls in Medicare and (premium-free Part A assumed) loses the ACA PTC —
// income-sensitivity switches OFF the ACA cliff and ON the IRMAA step (research §76). IRMAA is a
// 2-year-LAGGED FEED-FORWARD, NOT a fixed point (research §4c): the surcharge for year t keys off
// IRMAA-MAGI[t−2], which is already known, so within year t it is a CONSTANT addend to the spending
// the gross-up funds — never a search variable, so the step-discontinuity hazard (insight 013) cannot
// reach a root-finder here (it would only bite if a solver searched over an IRMAA-affected quantity).
// The Part-B cost-trend schedule (the trend sourcing unit, council wf_c673339e-257) — the
// pure derivation from the sourced `medicareCostTrend` table to per-sim-year REAL pricing.
// Consumed by runTaxAwareDecumulation (taxOverlay), which binds the constants and passes the
// per-year pricing, through `medicareChargeForYear`, into `medicareAnnualCharge` — the consumption half of the U14 token's
// Medicare-trend clause (insight 074: a stamp nothing reads prices nothing).
// =========================================================================

/** The per-program IRMAA surcharge trend scales for one billed year (the hawk-honored
 *  DISAGGREGATION): Part B surcharges ride the trended Part B base via the statutory
 *  cost-share identity (tier totals = {35/50/65/80/85}% of full program cost vs the base's
 *  25% ⇒ surcharge ∝ base, exact 2026 tie-out at scale 1); Part D surcharges ride their OWN
 *  primary path — PER TIER (Table V.E4 verbatim): the IRA §11201 2030 formula reset moves the
 *  tiers by DIFFERENT ratios (tier 1 ≈ 3.57× vs tier 5 ≈ 2.46×), so a scalar Part D scale —
 *  or Part B's ratio — mis-prices the exact cliff the primary prints. */
export interface IrmaaSurchargeScales {
  readonly partB: number
  /** Per-tier Part D scale, ascending, length = the IRMAA tier count (the consumer asserts
   *  the length against the schedule — a tier-count drift fails loud, never mis-indexes). */
  readonly partDByTier: readonly number[]
}

/** The anchor-year (2026) scales — the identity element: the scales of a 2026 bill (and, by the
 *  pre-anchor clamp, of any earlier one), for tests of the step function itself. Never the price of
 *  a later bill — that is {@link irmaaBillScalesFor}.
 *  Length 5 = the IRMAA tier count (shape-test-pinned); the length assert in the consumer
 *  makes a 6th-tier drift loud here too. */
export const IRMAA_ANCHOR_SCALES: IrmaaSurchargeScales = { partB: 1, partDByTier: [1, 1, 1, 1, 1] }

/** Finiteness-first (insight 010): a NaN scale would silently zero or corrupt a surcharge
 *  through the multiply — reject loudly, never coerce (burned/062). */
function assertSurchargeScales(scales: IrmaaSurchargeScales, tierCount: number): void {
  if (!(Number.isFinite(scales.partB) && scales.partB > 0)) {
    throw new Error(`[healthOverlay] IRMAA surcharge scales must be finite > 0 (got partB=${scales.partB}) — insight 010`)
  }
  if (scales.partDByTier.length !== tierCount) {
    throw new Error(
      `[healthOverlay] partDByTier carries ${scales.partDByTier.length} scales for ${tierCount} tiers — a mis-length silently mis-prices a tier (burned/062)`,
    )
  }
  for (const s of scales.partDByTier) {
    if (!(Number.isFinite(s) && s > 0)) {
      throw new Error(`[healthOverlay] IRMAA surcharge scales must be finite > 0 (got a partD tier scale ${s}) — insight 010`)
    }
  }
}

/** One sim year's REAL Part B pricing, in the run's own dollars (`priceIndex.ts`' header, THE FRAME). */
export interface PartBYearPricing {
  /** The standard Part B monthly premium in the run's real dollars. */
  readonly baseMonthlyReal: number
  /** The IRMAA surcharge scales for the year ({@link IrmaaSurchargeScales}). */
  readonly scales: IrmaaSurchargeScales
}

/**
 * Build the per-sim-year REAL Part B pricing schedule from the sourced trend table — shape (c),
 * the year-keyed primary table, deflated HORIZON-MATCHED:
 *
 *   - year < anchor (an aged vault's 2024/2025 year-0): CLAMP to the anchor value — the
 *     conservative direction (realized 2024/2025 real premiums sit BELOW the 2026 level), and
 *     total (no new refusal domain for the 085 aged-plant class; validateParams unchanged).
 *   - anchor: `partBBaseMonthlyAnchor` verbatim (scale 1 by definition — V.E2's finalized 2026
 *     row IS `partB2026.standardPremiumMonthly`; the identity is test-pinned, one home).
 *   - table years (anchor+1 .. edge): nominal V.E2 verbatim ÷ (1 + cpiNearTermAvg)^(y − anchor)
 *     — the near-term deflator on the near decade, the ultimate past the edge (2.41% and
 *     2.4% a year since 2026-12-19).
 *   - beyond the table edge: real(edge) × realUltimate^(y − edge) where realUltimate =
 *     (1 + ultimateNominalGrowth)/(1 + cpiUltimate) — C0-continuous at the splice BY
 *     CONSTRUCTION (the tail anchors at the edge's own real value), pinned by test.
 *
 * The Part B surcharge scale is baseMonthlyReal(y)/anchor (the cost-share identity). The
 * Part D surcharge scales are PER-TIER off Table V.E4 verbatim (the Part D sourcing pass,
 * 2026-07-19): scale_k(y) = realAddOn_k(y)/anchorAddOn_k with the same horizon-matched
 * deflator — the 2030 §11201 formula reset moves tiers by DIFFERENT ratios, so neither a
 * scalar nor a base-premium derivation survives the primary. Beyond the table edge the Part D
 * scales HOLD their edge-year real level (the printed horizon ends at 2035 — an unsourced
 * tail is never extrapolated as sourced; the hold's optimistic direction is the disclosed
 * residual) while Part B rides its sourced ultimate escalator.
 *
 * Iterative (cumulative multiplies, no per-year pow) — this runs once per PATH inside the
 * 16k-path loop, so the construction stays O(horizon) multiplies.
 */
export function buildPartBPricingSchedule(
  trend: MedicareCostTrendTable,
  partBBaseMonthlyAnchor: number,
  /** The anchor-year Part D IRMAA add-ons per tier — bound from `irmaa.tiers[].partDSurchargeMonthly`
   *  (the one home) by the caller; V.E4's 2026 row equals it to the cent (identity test-pinned). */
  partDAnchorMonthlyByTier: readonly number[],
  startCalendarYear: number,
  horizon: number,
  /** The run's price frame. The table's dollars are its anchor year's; a run whose dollars are a later year's reads
   *  every premium and scale carried forward to that year. `0`: the anchor year's dollars, as the table has them. */
  priceShift: PriceShift,
): readonly PartBYearPricing[] {
  if (!Number.isInteger(startCalendarYear)) {
    throw new Error(
      `[healthOverlay] buildPartBPricingSchedule: startCalendarYear must be an integer (got ${startCalendarYear}) — insight 010`,
    )
  }
  if (!Number.isInteger(horizon) || horizon < 0) {
    throw new Error(`[healthOverlay] buildPartBPricingSchedule: horizon must be a non-negative integer (got ${horizon})`)
  }
  if (!(Number.isFinite(partBBaseMonthlyAnchor) && partBBaseMonthlyAnchor > 0)) {
    throw new Error(
      `[healthOverlay] buildPartBPricingSchedule: the anchor premium must be finite > 0 (got ${partBBaseMonthlyAnchor}) — burned/062`,
    )
  }
  // The table contract (shape-test-pinned on the constant; re-asserted here fail-loud because
  // the derivation below WALKS it): ascending contiguous from anchor+1, the Part D rows on the
  // SAME year lattice (one table, one edge), every add-on finite > 0 at the anchor's tier count.
  trend.premiums.forEach((row, i) => {
    if (row.calendarYear !== trend.anchorYear + 1 + i || !(Number.isFinite(row.nominalMonthly) && row.nominalMonthly > 0)) {
      throw new Error(
        `[healthOverlay] buildPartBPricingSchedule: malformed trend table at index ${i} (year ${row.calendarYear}, nominal ${row.nominalMonthly}) — expected ascending contiguous from ${trend.anchorYear + 1} (burned/062)`,
      )
    }
  })
  if (partDAnchorMonthlyByTier.length === 0 || partDAnchorMonthlyByTier.some((a) => !(Number.isFinite(a) && a > 0))) {
    throw new Error(
      `[healthOverlay] buildPartBPricingSchedule: the Part D anchor add-ons must be non-empty finite > 0 (got [${partDAnchorMonthlyByTier}]) — burned/062`,
    )
  }
  if (trend.partDIrmaa.length !== trend.premiums.length) {
    throw new Error(
      `[healthOverlay] buildPartBPricingSchedule: the Part D table carries ${trend.partDIrmaa.length} rows vs ${trend.premiums.length} premium rows — one table, one edge (burned/062)`,
    )
  }
  trend.partDIrmaa.forEach((row, i) => {
    if (
      row.calendarYear !== trend.anchorYear + 1 + i ||
      row.addOnsMonthly.length !== partDAnchorMonthlyByTier.length ||
      row.addOnsMonthly.some((a) => !(Number.isFinite(a) && a > 0))
    ) {
      throw new Error(
        `[healthOverlay] buildPartBPricingSchedule: malformed Part D trend row at index ${i} (year ${row.calendarYear}) — expected ascending contiguous from ${trend.anchorYear + 1} with ${partDAnchorMonthlyByTier.length} finite positive add-ons (burned/062)`,
      )
    }
  })
  const tableEdgeYear = trend.anchorYear + trend.premiums.length
  const realUltimate = (1 + trend.ultimateNominalGrowth) / (1 + trend.cpiUltimate)
  // ONE walk over calendar years from the anchor to the sim's last year, carrying the cumulative
  // near-term deflator and the tail escalator as running products — the real premium for every
  // year is derived exactly once, then sliced into the sim window (pre-anchor years clamp).
  const lastYear = startCalendarYear + horizon - 1
  const realByYear = new Map<number, number>()
  let deflator = 1
  let tailReal = 0
  for (let y = trend.anchorYear; y <= Math.max(lastYear, trend.anchorYear); y++) {
    let real: number
    if (y === trend.anchorYear) {
      real = partBBaseMonthlyAnchor
    } else if (y <= tableEdgeYear) {
      deflator *= 1 + trend.cpiNearTermAvg
      real = trend.premiums[y - trend.anchorYear - 1]!.nominalMonthly / deflator
    } else {
      real = tailReal * realUltimate
    }
    tailReal = real
    realByYear.set(y, real)
  }
  // The Part D per-tier REAL scales per calendar year: table years deflate V.E4 verbatim by the
  // same horizon-matched deflator and divide by the anchor add-ons; pre-anchor years are the
  // identity; beyond the edge the EDGE year's real scales HOLD (the printed horizon ends).
  const anchorPartDScales: readonly number[] = partDAnchorMonthlyByTier.map(() => 1)
  const partDScalesByYear = new Map<number, readonly number[]>()
  {
    let deflatorD = 1
    let lastScales: readonly number[] = anchorPartDScales
    for (let y = trend.anchorYear; y <= Math.max(lastYear, trend.anchorYear); y++) {
      if (y > trend.anchorYear && y <= tableEdgeYear) {
        deflatorD *= 1 + trend.cpiNearTermAvg
        const row = trend.partDIrmaa[y - trend.anchorYear - 1]!
        const d = deflatorD
        lastScales = row.addOnsMonthly.map((nominal, k) => nominal / d / partDAnchorMonthlyByTier[k]!)
      }
      partDScalesByYear.set(y, lastScales)
    }
  }
  // THE FRAME (`priceIndex.ts`' header): everything above is in the anchor year's dollars. A plan built in a later year
  // typed its figures in that year's dollars, so its premium and both surcharge scales are carried forward to it on the
  // one price path (the same rate the deflator above divides by). 1 on `0` and on a frame at the anchor year.
  const inFrame = priceShift !== 0 && priceShift.after > trend.anchorYear ? cpiGrowth(trend.anchorYear, priceShift.after, priceShift) : 1
  const schedule: PartBYearPricing[] = []
  for (let t = 0; t < horizon; t++) {
    const y = startCalendarYear + t
    // Pre-anchor CLAMP (conservative — realized 2024/2025 real premiums sit below the anchor).
    const anchorDollars = y <= trend.anchorYear ? partBBaseMonthlyAnchor : realByYear.get(y)!
    const baseMonthlyReal = inFrame === 1 ? anchorDollars : anchorDollars * inFrame
    if (!(Number.isFinite(baseMonthlyReal) && baseMonthlyReal > 0)) {
      throw new Error(
        `[healthOverlay] buildPartBPricingSchedule: non-finite real premium at sim year ${t} (calendar ${y}) — refusing (burned/062)`,
      )
    }
    const partDAnchorDollars = y <= trend.anchorYear ? anchorPartDScales : partDScalesByYear.get(y)!
    const partDByTier = inFrame === 1 ? partDAnchorDollars : partDAnchorDollars.map((scale) => scale * inFrame)
    schedule.push({
      baseMonthlyReal,
      scales: { partB: baseMonthlyReal / partBBaseMonthlyAnchor, partDByTier },
    })
  }
  return schedule
}

/** The engine's ONE binding of {@link buildPartBPricingSchedule} to the sourced constants — the
 *  V.E2 / V.E4 trend, the 2026 Part B anchor, the IRMAA table's Part D anchor add-ons. The bill site
 *  (`taxOverlay`) and every readout of a later bill ({@link irmaaBillScalesFor}) read it, so a readout
 *  can never price a crossing on a binding the engine does not bill with. */
export function boundPartBPricingSchedule(
  startCalendarYear: number,
  horizon: number,
  priceShift: PriceShift,
  /** Higher premiums (`SimulationParams.medicarePremiumFactor`): the multiple of the year's base premium and of every
   *  surcharge scale. REQUIRED, `undefined` on a run with none, so no caller can bill a stress copy at the plan's prices. */
  premiumFactor: number | undefined,
): readonly PartBYearPricing[] {
  const schedule = buildPartBPricingSchedule(
    medicareCostTrend.value,
    partB2026.value.standardPremiumMonthly,
    irmaa.value.tiers.map((t) => t.partDSurchargeMonthly),
    startCalendarYear,
    horizon,
    priceShift,
  )
  return premiumFactor === undefined ? schedule : schedule.map((year) => dearerPartB(year, premiumFactor))
}

/** One year's Part B pricing at `factor` times its prices: the base premium, the Part B surcharge and each tier's Part D
 *  surcharge. The income lines the surcharge starts at are the schedule's own and never move. */
const dearerPartB = ({ baseMonthlyReal, scales }: PartBYearPricing, factor: number): PartBYearPricing => ({
  baseMonthlyReal: baseMonthlyReal * factor,
  scales: { partB: scales.partB * factor, partDByTier: scales.partDByTier.map((s) => s * factor) },
})

/** The IRMAA surcharge scales of the bill a compared schedule's MAGI meets — calendar year
 *  `comparedAtMagiYear + magiLookbackYears`, the year the engine bills that MAGI in (its
 *  `partBPricingByT[t]`). Keyed on the compared schedule itself, so a crossing's LINE and its PRICE
 *  can never sit in two frames. Every value the schedule's walk derives is keyed on the calendar year
 *  and the run's frame alone, so a one-year slice starting at the bill year IS the engine's slot for it (test-pinned).
 *  The frame is the one the schedule was compared in. It prices readouts of a plan's own run, which never carries higher
 *  premiums (a stress copy's run is read for its odds alone). */
export function irmaaBillScalesFor(schedule: ComparedIrmaaSchedule): IrmaaSurchargeScales {
  assertComparedIrmaaSchedule(schedule, 'irmaaBillScalesFor')
  return boundPartBPricingSchedule(schedule.comparedAtMagiYear + schedule.magiLookbackYears, 1, schedule.comparedInFrame, undefined)[0]!.scales
}

// =========================================================================
// These two functions are the pure pieces; the per-year IRMAA-MAGI history, the 2yr lag, the seed for
// a sim starting near 65, and the survivor MFJ→single threshold flip (lagged +2yr, since year t's
// threshold uses filing[t−2]) all live in taxOverlay.ts (the history in runTaxAwareDecumulation; the rest in medicareChargeForYear).
//
// PURE: a function of (the IRMAA-MAGI scalar, filing, the constants). Reads ZERO draws (CRN-safe).
// =========================================================================

/**
 * The IRMAA schedule AS COMPARED against one MAGI year's REAL dollars — the only schedule a tier
 * reader accepts (the brand: a raw `IrmaaSchedule` does not type-check, and a cast that smuggles one
 * in fails loud at {@link assertComparedIrmaaSchedule}). Lines are REAL dollars, in the frame they were compared in.
 */
export interface ComparedIrmaaSchedule extends IrmaaSchedule {
  /** The calendar year whose MAGI these lines meet (the bill lands `magiLookbackYears` later). */
  readonly comparedAtMagiYear: number
  /** The run's price frame the lines were put in: {@link irmaaBillScalesFor} prices the bill in the same one. */
  readonly comparedInFrame: PriceShift
  /** One NOMINAL dollar of that MAGI year, in real dollars — the step between an inclusive line and
   *  its last safe dollar (a return's MAGI is whole nominal dollars). */
  readonly oneNominalDollarReal: number
  /** THE PUBLISHED LINES (gap 6's U5, council `wf_db3f07a5-428`): per tier, bill `comparedAtMagiYear + magiLookbackYears − 1`'s
   *  lines — the ones CMS prints the November of the MAGI year, before that year's conversion is made — over the SAME
   *  MAGI year's price level, in real dollars. The source of the Medicare AIM alone (`magiLandscape.medicareTierAim`);
   *  never a bill or predicate reader (they read `tiers`, the lines the income actually meets two years on), so a fill
   *  aims at the line already printed while every bill and crossing still reads the line the law applies. */
  readonly publishedLines: readonly { readonly singleMagiThreshold: number; readonly mfjMagiThreshold: number }[]
}

/**
 * THE PRICE FRAME (the Tier 1 entry, 2026-09-26): the lines a MAGI of `magiCalendarYear` is compared
 * against, in the engine's REAL dollars. The legal test is nominal MAGI(Y − lookback) against the
 * nominal line of bill year Y (42 U.S.C. §1395r(i)(4)(B)(i)); in real dollars the matching line is
 * nominal(Y) ÷ index(Y − lookback) — the MAGI year's price level, NEVER the bill year's (built and
 * refuted 2026-09-25: that frame lands every line below its anchor).
 *
 * nominal(Y) is the statute's own line for bill year Y ({@link irmaaStatuteSingleLine}: each tier's
 * statutory amount indexed by the realized CPI-U, then rounded — never last year's rounded line
 * compounded, the form gap 6's U5 step (2) replaced, which sat one $1,000 step off wherever rounding
 * carried: bill 2027's tier 3 at $176,000 where CMS printed $177,000) on the SINGLE line; the joint line
 * keeps the pinned ratio (2× for tiers 1–4, 150 % for the top — (i)(3)(C)(ii), which doubles "the dollar
 * amounts otherwise applicable … for the calendar year", the rounded single line), derived, never
 * re-typed. A bill year at or before the schedule's own holds its pinned lines, which ARE the statute's
 * output for that year (test-pinned): only the aged pre-anchor dev plants bill earlier, and their MAGI
 * years read the clamped price level 1, so the anchor year's lines are their frame's lines.
 *
 * HIGHER INFLATION (the engine-stresses plan's KTD6.1–2, U6): `priceShift` is the run's shift. It reaches both halves of the
 * frame: the CPI-U projected past the newest realized window (so an indexed tier grows faster in nominal dollars) and the
 * MAGI year's level (so it holds its real value), while the top tier's freeze, a fixed nominal line, loses value faster.
 * The memo is keyed on the shift as well as the year, so a stress copy and the plan's runs in one worker never read each
 * other's lines.
 *
 * Pure: a function of the schedule, the year, the shift and the canonical index; reads no clock, no draw.
 */
export function irmaaScheduleAsCompared(schedule: IrmaaSchedule, magiCalendarYear: number, priceShift: PriceShift): ComparedIrmaaSchedule {
  if (!Number.isInteger(magiCalendarYear)) {
    throw new Error(
      `[healthOverlay] irmaaScheduleAsCompared: the MAGI year must be an integer calendar year (got ${magiCalendarYear}) — insight 010`,
    )
  }
  // A cache of this pure function (the bill site asks per path, per year) — never state the answer
  // depends on; keyed on the schedule OBJECT, so a test's hand-built schedule never reads another's.
  let byShift = comparedMemo.get(schedule)
  if (byShift === undefined) comparedMemo.set(schedule, (byShift = new Map()))
  let byYear = byShift.get(priceShift)
  if (byYear === undefined) byShift.set(priceShift, (byYear = new Map()))
  const cached = byYear.get(magiCalendarYear)
  if (cached !== undefined) return cached
  const compared = compareIrmaaSchedule(schedule, magiCalendarYear, priceShift)
  byYear.set(magiCalendarYear, compared)
  return compared
}

/** {@link irmaaScheduleAsCompared}'s memo: per schedule object, per price shift, per MAGI year. */
const comparedMemo = new WeakMap<IrmaaSchedule, Map<PriceShift, Map<number, ComparedIrmaaSchedule>>>()

function compareIrmaaSchedule(schedule: IrmaaSchedule, magiCalendarYear: number, priceShift: PriceShift): ComparedIrmaaSchedule {
  const billYear = magiCalendarYear + schedule.magiLookbackYears
  const magiLevel = cumulativePriceIndex(magiCalendarYear, priceShift)
  const realLines = (tier: IrmaaTier, bill: number): { singleMagiThreshold: number; mfjMagiThreshold: number } => {
    const nominalSingle = nominalSingleLineForBill(tier, schedule, bill, priceShift)
    const nominalMfj = nominalSingle * (tier.mfjMagiThreshold / tier.singleMagiThreshold)
    return { singleMagiThreshold: nominalSingle / magiLevel, mfjMagiThreshold: nominalMfj / magiLevel }
  }
  const tiers = schedule.tiers.map((tier) => ({ ...tier, ...realLines(tier, billYear) }))
  // The aim's source: the same builder one bill year earlier, over the SAME MAGI year's level (never the lines compared
  // for the year before, which divide by that year's level: the b9-13 close's landmine). An aged plan whose bill
  // billYear − 1 sits at or before the schedule's own holds the pinned lines, as the line builder does (the plan's
  // aged-plant frame, U5).
  const publishedLines = schedule.tiers.map((tier) => realLines(tier, billYear - 1))
  return { ...schedule, tiers, comparedAtMagiYear: magiCalendarYear, comparedInFrame: priceShift, oneNominalDollarReal: 1 / magiLevel, publishedLines }
}

/** The NOMINAL single line of `tier` for `billYear`, the one builder both the lines and the published lines read: a
 *  bill year at or before the schedule's own holds its pinned line (the statute's own output for that year,
 *  test-pinned), a later one the statute's ({@link irmaaStatuteSingleLine}). */
function nominalSingleLineForBill(tier: IrmaaTier, schedule: IrmaaSchedule, billYear: number, priceShift: PriceShift): number {
  return billYear <= schedule.billYear ? tier.singleMagiThreshold : irmaaStatuteSingleLine(tier, schedule, billYear, priceShift)
}

/**
 * The 12-month CPI-U average ending August of `augustYear` (§1395r(i)(5)(A)): the mean of a realized window's
 * published months ({@link cpiUAugustWindows}; the August-2026 window has eleven, October 2025 never published), and
 * past the newest realized window that window's average carried forward on the ONE Trustees path (`cpiGrowth` — a
 * growth read from a base at or after the index anchor's year before, never a quotient of clamped levels and never
 * a second index; insight 138). Fail-loud before the oldest window: nothing the statute reads sits there. `priceShift`: the
 * run's higher-inflation shift, read only by the projection (a realized window is history).
 */
export function cpiUAugustAverage(augustYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(augustYear)) {
    throw new Error(`[healthOverlay] cpiUAugustAverage: the August year must be an integer calendar year (got ${augustYear})`)
  }
  const windows = cpiUAugustWindows.value
  const newest = windows[windows.length - 1]!
  const windowAverage = (w: (typeof windows)[number]): number => {
    const published = w.septemberToAugust.filter((v): v is number => v !== null)
    return published.reduce((s, v) => s + v, 0) / published.length
  }
  if (augustYear > newest.augustYear) return windowAverage(newest) * cpiGrowth(newest.augustYear, augustYear, priceShift)
  const w = windows.find((x) => x.augustYear === augustYear)
  if (w === undefined) {
    throw new Error(
      `[healthOverlay] cpiUAugustAverage: no CPI-U window ending August ${augustYear} (the table starts at August ${windows[0]!.augustYear}) — refusing (burned/062)`,
    )
  }
  return windowAverage(w)
}

/**
 * The statute's NOMINAL single line of `tier` for bill year `billYear`, 42 U.S.C. 1395r(i)(5) (read at the primary
 * 2026-12-04): the tier's own statutory amount (`statuteSingleAmount`) increased by the rise of the 12-month CPI-U
 * average ending August of `billYear − 1` over the average ending August of its base (A) — `lineCpiBaseAugust` (2018)
 * for a 'cpi-lagged' tier, `topTierFrozenThrough − 1` (2026) for the 'frozen-then-cpi' top tier, which (C) holds at its
 * statutory amount until then — and rounded to the nearest $1,000 AFTER the increase (B). A bill year whose August
 * sits at or before its base is the statutory amount itself (2019 for tiers 1–4, where (A) skips 2018 and 2019; through
 * 2027 for the top). The growth factor is carried to four decimal places, in whole basis points so the rounding after
 * is exact (half up): the only simple rule that reproduces every table CMS printed for 2020–2027, 32 lines
 * (`cpiUAugustWindows`' note; witnessed in `healthOverlay.test.ts`). The five-tier table begins with 2019, so an
 * earlier bill year refuses. `priceShift`: the run's higher-inflation shift ({@link cpiUAugustAverage}'s projection).
 */
export function irmaaStatuteSingleLine(tier: IrmaaTier, schedule: IrmaaSchedule, billYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(billYear) || billYear < 2019) {
    throw new Error(`[healthOverlay] irmaaStatuteSingleLine: the five-tier table begins with bill year 2019 (got ${billYear})`)
  }
  const baseAugust = tier.lineIndexing === 'frozen-then-cpi' ? schedule.topTierFrozenThrough - 1 : schedule.lineCpiBaseAugust
  if (billYear - 1 <= baseAugust) return tier.statuteSingleAmount
  const basisPoints = Math.round((10_000 * cpiUAugustAverage(billYear - 1, priceShift)) / cpiUAugustAverage(baseAugust, priceShift))
  return Math.round((tier.statuteSingleAmount * basisPoints) / 10_000_000) * 1_000
}

/** Fail loud on a schedule that was never put through {@link irmaaScheduleAsCompared} — the runtime
 *  half of the brand (a cast, or a JS caller, would otherwise compare REAL MAGI with un-priced lines). */
export function assertComparedIrmaaSchedule(schedule: ComparedIrmaaSchedule, where: string): void {
  if (!Number.isInteger(schedule.comparedAtMagiYear) || !(schedule.oneNominalDollarReal > 0)) {
    throw new Error(
      `[healthOverlay] ${where}: the IRMAA schedule must be the one AS COMPARED for a MAGI year (irmaaScheduleAsCompared) — a raw schedule would compare real MAGI with un-priced lines`,
    )
  }
}

/**
 * THE ONE tier predicate — does `tier` apply at this IRMAA-MAGI? `magi > line` for a
 * lower-bound-EXCLUSIVE tier (the statute's "more than" rows, tiers 1–4); `magi >= line` for an
 * INCLUSIVE one (the top tier's "at least"). The billing walk below and every rail that stops
 * "under the step" (magiLandscape.nextIrmaaStepLine) read this, so the bill and the rail can never
 * disagree about which dollar crosses. The raw compare is used directly — NO ceil/round "for noise"
 * (insight 012): on the compared schedule a line is a nominal whole-dollar line over the MAGI year's
 * price level, and real MAGI over that same level, so `>` / `>=` in real dollars IS the nominal test.
 */
export function irmaaTierApplies(magi: number, tier: IrmaaTier, filing: FilingStatus): boolean {
  const line = filing === 'mfj' ? tier.mfjMagiThreshold : tier.singleMagiThreshold
  return tier.lowerBoundInclusive ? magi >= line : magi > line
}

/**
 * The per-person MONTHLY IRMAA surcharge (Part B + Part D combined) for an IRMAA-MAGI + filing
 * status: the highest tier that APPLIES ({@link irmaaTierApplies} — over an exclusive line, at-or-over
 * the inclusive top line), else 0 (the implicit base tier — no surcharge). A PURE STEP function: $1
 * over a line owes the FULL tier (research §4c).
 *
 * Finiteness FIRST (insight 010): a NaN MAGI sails through every `>` comparison as false and would
 * silently return 0 — a phantom no-surcharge → understated cost → overstated survival, the cardinal
 * calm-but-wrong sin. Reject it loudly before any compare (burned/062), never coerce.
 */
export function irmaaTierSurchargeMonthly(
  magi: number,
  filing: FilingStatus,
  /** The lines AS COMPARED for the MAGI's year ({@link irmaaScheduleAsCompared}) — REQUIRED in that
   *  form, like `scales`: a raw schedule would compare real MAGI with un-priced lines. */
  schedule: ComparedIrmaaSchedule,
  /** The per-program trend scales for the billed year (the trend unit's DISAGGREGATION —
   *  council wf_c673339e-257, hawk-honored). REQUIRED, never defaulted: a caller that forgot
   *  the scale would silently price the 2026 surcharge into a 2035 bill (insight 020 — the
   *  second consumer is not protected by the first one remembering). Tests of the step function
   *  itself pass {@link IRMAA_ANCHOR_SCALES}; a readout of a LATER bill passes that bill year's
   *  ({@link irmaaBillScalesFor} — the step card's `magiLandscape.nextIrmaaStep`). */
  scales: IrmaaSurchargeScales,
): number {
  if (!Number.isFinite(magi)) {
    throw new Error(
      `[healthOverlay] irmaaTierSurchargeMonthly: IRMAA-MAGI must be finite (got ${magi}) — a NaN passes every > compare (insight 010)`,
    )
  }
  assertComparedIrmaaSchedule(schedule, 'irmaaTierSurchargeMonthly')
  assertSurchargeScales(scales, schedule.tiers.length)
  // tiers are ascending (constants.shape pins it); the LAST one that applies is the highest.
  let surchargeMonthly = 0
  for (let k = 0; k < schedule.tiers.length; k++) {
    const tier = schedule.tiers[k]!
    if (irmaaTierApplies(magi, tier, filing))
      surchargeMonthly = tier.partBSurchargeMonthly * scales.partB + tier.partDSurchargeMonthly * scales.partDByTier[k]!
  }
  return surchargeMonthly
}

/**
 * The full post-65 Medicare premium cost for one year (real $): the income-INVARIANT base Part B
 * premium PLUS the income-sensitive IRMAA surcharge (Part B + Part D), per Medicare-enrolled person,
 * annualized (×12). `enrolledCount` is the household's Medicare-ENROLLED living count that year
 * (C3 §3b: per-person onset-aware — `|living ∩ {i : t ≥ onset_i}|`, with biological 65 the
 * absent-signal default; a member working past 65 is NOT enrolled, so their base Part B never
 * prices — the mirror of the ACA pre-65 gate); a couple both enrolled pays ×2 BY THE COUNT,
 * never a hard-coded ×2 (research §44/§4c).
 *
 * The overlay funds this whole cost (the post-65 analog of funding the full pre-65 net ACA premium),
 * so terminalReal drops by the grossed-up withdrawal that pays it. SCOPE — disclosed boundaries,
 * never silent omissions (the cardinal rule):
 *   - Part D BASE plan premium is NOT in this function: it rides the extras vector (`medicareExtrasMonthly`,
 *     added on top of spending in taxOverlay.ts). Only the income-related Part D SURCHARGE is here.
 *   - The Part B deductible / OOP cost-sharing is not a premium — it is HSA / OOP-medical (M5).
 *   - Premium-free Part A is assumed (a retired couple with a 40-quarter history, §Strand 5);
 *     purchased Part A premiums (partA2026) are out of scope.
 *
 * `irmaaMagiForBill` is IRMAA-MAGI[t−2] (the 2-year lag) and `filing` is the filing status of THAT
 * lagged year (so the survivor MFJ→single threshold flip is itself lagged +2yr) — both from the caller.
 * The figure is {@link medicareAnnualCharge}'s `cost`.
 */
export function medicareAnnualCost(
  irmaaMagiForBill: number,
  filing: FilingStatus,
  enrolledCount: number,
  schedule: ComparedIrmaaSchedule,
  partBBaseMonthly: number,
  scales: IrmaaSurchargeScales,
): number {
  return medicareAnnualCharge(irmaaMagiForBill, filing, enrolledCount, schedule, partBBaseMonthly, scales).cost
}

/** One year's Medicare bill and its IRMAA slice — see {@link medicareAnnualCharge}. */
export interface MedicareAnnualCharge {
  /** {@link medicareAnnualCost}: base Part B + the IRMAA surcharge, × enrolled × 12. */
  readonly cost: number
  /** The IRMAA surcharge slice of `cost` (Part B + Part D), × enrolled × 12 — so the base is
   *  `cost − surcharge`. */
  readonly surcharge: number
}

const NO_MEDICARE_CHARGE: MedicareAnnualCharge = Object.freeze({ cost: 0, surcharge: 0 })

/**
 * The year's Medicare bill ({@link medicareAnnualCost}) and its IRMAA slice from ONE tier lookup, so the
 * readout's base-vs-surcharge split can never disagree with the bill (the pay check's A5: the overlay's
 * year charge and the working-year money picture both read it). Same arguments and the same arithmetic
 * as the bill, operand for operand.
 */
export function medicareAnnualCharge(
  irmaaMagiForBill: number,
  filing: FilingStatus,
  enrolledCount: number,
  schedule: ComparedIrmaaSchedule,
  partBBaseMonthly: number,
  /** The billed year's surcharge trend scales (the trend unit's per-program disaggregation). */
  scales: IrmaaSurchargeScales,
  /** The months billed over everyone enrolled, in a year someone's Medicare starts partway through (`turning65.ts`); absent,
   *  twelve for each. */
  personMonths?: number,
): MedicareAnnualCharge {
  assertComparedIrmaaSchedule(schedule, 'medicareAnnualCost')
  if (enrolledCount <= 0) return NO_MEDICARE_CHARGE
  const surchargeMonthly = irmaaTierSurchargeMonthly(irmaaMagiForBill, filing, schedule, scales)
  if (personMonths !== undefined) return { cost: personMonths * (partBBaseMonthly + surchargeMonthly), surcharge: personMonths * surchargeMonthly }
  return {
    cost: enrolledCount * (partBBaseMonthly + surchargeMonthly) * 12,
    surcharge: enrolledCount * surchargeMonthly * 12,
  }
}

// =========================================================================
// The HSA 4th bucket — qualified spend (U3 · M5, SPEND side; contributions are
// the accumulation track's C2). Pub 969 rules ship verbatim in
// `constants/health.ts` (`hsaFourthBucketRules`); this is their engine.
// =========================================================================

/**
 * The year's QUALIFIED, MAGI-INVISIBLE HSA spend (U3 · M5) — the dollars the HSA bucket may pay
 * out tax-free this year. The cap is the year's HSA-payable medical outlay:
 *
 *     min( hsaBalance,                                  — you cannot spend what you do not have
 *          oopMedical + (ownerIs65Plus ? medicareCost : 0),  — the QUALIFIED set (Pub 969)
 *          fundingNeed )                                — never more than the year actually spends
 *
 * THE QUALIFIED SET, verbatim from `hsaFourthBucketRules` (Pub 969 / IRC §223):
 *   - Out-of-pocket medical (`oopMedical[t]`, the modeled stream) — qualified at ANY age.
 *   - Medicare premiums (base Part B + the IRMAA surcharge — a premium surcharge is still a
 *     premium under exception (4) "Medicare and other health coverage if you were 65 or older";
 *     Medigap is excluded and is NOT modeled) — qualified ONLY when the HSA OWNER (the account
 *     beneficiary) is 65+. The privilege keys to the OWNER's age, NEVER the spouse's: a 65+
 *     spouse's premiums are unqualified while the owner is under 65 (`ownerIs65Plus` is the
 *     caller-resolved owner gate, spousal-rollover aware).
 *   - THE TRAP (structural): the ACA marketplace premium is NOT in the formula — it is never
 *     HSA-payable in the normal case (COBRA / unemployment-comp exceptions are out of the MVP,
 *     disclosed). A cap that included the enrolled/net premium would overstate "HSA covers
 *     healthcare" — the calm-but-wrong-optimistic direction.
 *
 * `fundingNeed` is the year's total non-ACA-premium cash need (`net + medicareCost`): clamping at
 * it keeps an incoherent `oopMedical > spending` input well-defined (the HSA pays at most what
 * the household actually spends; the excess stays in the bucket) and guarantees the caller's
 * `fundingNet = fundingNeed − spend ≥ 0` (the gross-up never receives a negative need).
 *
 * MAGI-INVISIBILITY is BY CONSTRUCTION: the returned spend reduces what the portfolio must fund
 * BEFORE the gross-up, and never enters `MagiComponents` (not `nonSSordinary`, not
 * `realizedGain`) — so both MAGIs genuinely DROP when medical is HSA-funded instead of
 * IRA-funded (the loop-breaking lever, research §4a).
 *
 * THE LAUNDERING CONTRACT (the post-65 NON-qualified path — NOT routed in M5): a post-65
 * non-qualified HSA withdrawal is ORDINARY INCOME (the 20% penalty is waived at 65, the income
 * inclusion is not — `hsaFourthBucketRules.penaltyWaivedAt65`); it would enter
 * `MagiComponents.nonSSordinary` at its producer (`solveGrossWithdrawal`), raising BOTH MAGIs.
 * The M5 engine never produces one — HSA outflow is qualified-only (this cap) and the general
 * drawdown structurally cannot reach the bucket (`GeneralBucketKey`); the engine instead
 * declares general-depletion with a stranded HSA — conservative, and ⚠️ **NOT disclosed**: this
 * comment claimed "(conservative, disclosed)" until 2026-08-02, when a sweep found NO user-facing
 * disclosure anywhere for the stranded HSA. The direction is safe; the claim of disclosure was
 * false. Filed Tier-0 — fix this comment in the SAME change that adds the disclosure, or it re-rots.
 * FORWARD LANDMINE:
 * any future consumer that routes non-qualified HSA spend (the P4 solver's last-resort draw)
 * MUST add it to `nonSSordinary` in the SAME change — an MAGI-free general draw from the HSA is
 * the named income-laundering bug.
 *
 * Finiteness FIRST (insight 010): every argument is validated before any compare — a NaN sails
 * through `Math.min` (NaN propagates) into the funding arithmetic and would poison the year.
 */
export function hsaQualifiedSpend(args: {
  readonly hsaBalance: number
  readonly oopMedical: number
  readonly medicareCost: number
  readonly ownerIs65Plus: boolean
  readonly fundingNeed: number
}): number {
  const { hsaBalance, oopMedical, medicareCost, ownerIs65Plus, fundingNeed } = args
  if (!Number.isFinite(hsaBalance) || hsaBalance < 0)
    throw new Error(`[healthOverlay] hsaQualifiedSpend: hsaBalance must be finite and ≥ 0 (got ${hsaBalance}) — insight 010`)
  if (!Number.isFinite(oopMedical) || oopMedical < 0)
    throw new Error(`[healthOverlay] hsaQualifiedSpend: oopMedical must be finite and ≥ 0 (got ${oopMedical}) — insight 010`)
  if (!Number.isFinite(medicareCost) || medicareCost < 0)
    throw new Error(`[healthOverlay] hsaQualifiedSpend: medicareCost must be finite and ≥ 0 (got ${medicareCost}) — insight 010`)
  if (!Number.isFinite(fundingNeed) || fundingNeed < 0)
    throw new Error(`[healthOverlay] hsaQualifiedSpend: fundingNeed must be finite and ≥ 0 (got ${fundingNeed}) — insight 010`)
  const qualifiedCap = oopMedical + (ownerIs65Plus ? medicareCost : 0)
  return Math.min(hsaBalance, qualifiedCap, fundingNeed)
}

// =========================================================================
// Who pays which part of a year's premiums
// =========================================================================

/** The age a marketplace plan is priced at in the calendar year someone REACHES `ageReached`: their age on January 1, a year
 *  less. The one home of the rule: every price, split and rescaling by age goes through it.
 *
 *  THE LAW (45 CFR, October 1, 2025 edition, govinfo.gov, opened 2026-12-24; no later rule amends either section).
 *  §147.102(a)(1)(iii): "the enrollee's age as of the date of policy issuance or renewal must be used." §144.103, Policy year
 *  (2), a plan that isn't grandfathered: "a calendar year for which health insurance coverage provides coverage for health
 *  benefits." CMS's enrollment manual (October 1, 2026, section 2.5.1) says it outright: "Issuers must use the annual renewal
 *  date of January 1 to age rate enrollees when coverage continues into the next plan year", and nobody's own
 *  birthday re-rates a plan in between. The benchmark follows the same age (26 CFR 1.36B-3(e)).
 *
 *  Three readings a little low, the rosy side. Someone born on January 1 is a year older that day (B9 asks no day of birth).
 *  Cover first bought after a birthday in mid-year is priced at the age that day, and so is a younger spouse when the older
 *  one leaves their policy for Medicare (the manual, same section): B9 works in whole years.
 *
 *  Medicare is the other age: it starts in the year someone REACHES 65, so that year has no marketplace price, except the
 *  months before the birthday where the birth month is in (`turning65.ts`), priced at 64. */
export function marketplaceAge(ageReached: number): number {
  return Math.max(0, Math.trunc(ageReached) - 1)
}

/** What an insurer charges someone in the year they REACH this age, as a multiple of a 21-year-old's price: the federal
 *  default curve at their {@link marketplaceAge} (64 and up read the 64 row). It takes the age reached, never one already
 *  taken back to January 1. Intake builds the marketplace price from it (`intakeMap.escalateQuote`) and
 *  {@link premiumsByPerson} splits the price by it. */
export function marketplaceAgeFactor(ageReached: number): number {
  const a = marketplaceAge(ageReached)
  if (a <= 14) return acaAgeRatingCurve.value.childFactorThrough14
  const row = acaAgeRatingCurve.value.factors.find((r) => r.age === Math.min(a, 64))
  if (row === undefined) throw new Error(`[healthOverlay] no age-curve factor for age ${a}`)
  return row.factor
}

/** A year's premiums as charged, and who could owe them. */
export interface PremiumSplitInputs {
  /** The age each person reaches in the year, and whether they are alive in it, in the run's people order. */
  readonly ages: readonly number[]
  readonly alive: readonly boolean[]
  /** The living people the year's Medicare bill was priced on. */
  readonly medicareEnrolledIndices: readonly number[]
  /** The year charged a premium before Medicare (after the discount it can still be $0). */
  readonly coverPriced: boolean
  /** Who holds which cover that year, each person's part of its full price, and that full price
   *  (`OverlayParams.preMedicareCover`). Absent: everyone under 65 is on the marketplace. */
  readonly cover?: readonly { readonly marketplace: number; readonly other: number }[]
  readonly fullPrice?: number
  readonly acaNet: number
  readonly medicare: number
  readonly irmaaSurcharge: number
  /** Each enrolled person's own premiums beyond Part B that year. */
  readonly medicareExtrasOf: (person: number) => number
  /** Each person's months of cover before Medicare and of Medicare, in a year someone's Medicare starts partway through
   *  (`turning65.ts`); absent in a whole year. */
  readonly months?: { readonly marketplaceMonths: readonly number[]; readonly medicareMonths: readonly number[] }
}

/**
 * Splits a year's premiums by person. It moves no money: the parts add up to what the year was charged.
 *  - Part B and the surcharge are the same for each person on Medicare, so the bill is shared equally.
 *  - The premiums beyond Part B are each person's own figure, never a count times an average.
 *  - The marketplace premium, after the discount, is shared by the living people under 65 in the proportion the price was
 *    built in: their age factors that year, by the age on January 1 (the quote, its growth and the first year's ages are common to both and cancel).
 *    Where one under 65 has died, the one still under 65 carries the whole charge: nobody who has died has a cost, and no
 *    charged dollar is lost. (The price is built from ages alone, so it would still hold the one who died. No run reaches
 *    that: the mortality table starts at 65, so nobody is sampled to die before it, `longevity.ts`.)
 *  - In a year someone's Medicare starts partway through, each part follows each person's own months as well, so the discount is
 *    shared as each one's full price for the year stands. Someone with months of both is `marketplace-then-medicare`, or
 *    `other-then-medicare` where the months before were on another plan.
 *  - With `cover`, the year's own parts say who pays what. A plan that is not on the marketplace gets no discount, so its
 *    part of the full price is that person's, whole; what is left of the charge is shared by the marketplace parts. The
 *    parts are read as proportions, so a copy that raises both price lists by one percent still adds up.
 * Throws where a charge has nobody to carry it: a defect, or a direct caller's people who are not the household's own.
 */
export function premiumsByPerson(inputs: PremiumSplitInputs): readonly PersonPremiums[] {
  const { ages, alive, medicareEnrolledIndices: enrolled, months } = inputs
  const beforeMedicare = (i: number): boolean => inputs.coverPriced && alive[i] === true && (months !== undefined ? months.marketplaceMonths[i]! > 0 : ages[i]! < 65)
  const parts = inputs.cover
  const partsSum = parts === undefined ? 0 : parts.reduce((a, p, i) => (beforeMedicare(i) ? a + p.marketplace + p.other : a), 0)
  const others = ages.map((_, i) => (parts !== undefined && beforeMedicare(i) && partsSum > 0 ? (inputs.fullPrice ?? 0) * ((parts[i]?.other ?? 0) / partsSum) : 0))
  const marketplaceNet = parts === undefined ? inputs.acaNet : Math.max(0, inputs.acaNet - others.reduce((a, b) => a + b, 0))
  const factors = ages.map((age, i) => {
    if (!beforeMedicare(i)) return 0
    // The year's own parts already hold each one's months.
    if (parts !== undefined) return parts[i]?.marketplace ?? 0
    return months !== undefined ? months.marketplaceMonths[i]! * marketplaceAgeFactor(age) : marketplaceAgeFactor(age)
  })
  const personMonths = months === undefined ? 0 : enrolled.reduce((sum, i) => sum + months.medicareMonths[i]!, 0)
  const medicareShare = (bill: number, i: number): number => (months === undefined ? bill / enrolled.length : bill * (months.medicareMonths[i]! / personMonths))
  const factorSum = factors.reduce((a, b) => a + b, 0)
  if ((inputs.acaNet > 0 && !(factorSum > 0 || partsSum > 0)) || (inputs.medicare > 0 && enrolled.length === 0)) {
    throw new Error('[healthOverlay] a premium was charged in a year with nobody in the household to carry it — a defect')
  }
  return ages.map((_, i): PersonPremiums => {
    const factor = factors[i]!
    const onMedicare = enrolled.includes(i)
    const before = others[i]! > 0 ? 'other' : factor > 0 ? 'marketplace' : 'none'
    return {
      acaNet: (factor > 0 ? marketplaceNet * (factor / factorSum) : 0) + others[i]!,
      medicare: onMedicare ? medicareShare(inputs.medicare, i) : 0,
      irmaaSurcharge: onMedicare ? medicareShare(inputs.irmaaSurcharge, i) : 0,
      medicareExtras: onMedicare ? inputs.medicareExtrasOf(i) : 0,
      cover: !onMedicare ? before : before === 'none' ? 'medicare' : `${before}-then-medicare`,
    }
  })
}
