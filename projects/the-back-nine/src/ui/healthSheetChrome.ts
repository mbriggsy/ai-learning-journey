/**
 * src/ui/healthSheetChrome.ts — the health picture's PURE composition seam (P3·U11; since Act 6 · RC10 read by
 * Retirement → Health Care, `healthCareView.ts`, the sheet it was built for having left with that unit).
 *
 * Every honesty decision the page renders is decided HERE, in exported pure functions
 * (insight 048 — an honesty gate inline in an undrivable render path is untested despite a
 * green suite): the empirical anchors picked off the wire's {@link HealthReadout} series, the
 * thin-cohort withdrawal, the shadow-rate decomposition, the IRMAA step readout and the dated
 * legislative note. The page is dumb wiring over this view-model.
 *
 * THE ANCHOR CONTRACT (council 2026-07-03, the unbiased-skeleton dissolution): every figure
 * anchors to the simulation's OWN per-year medians (`acaMagiP50` / `irmaaMagiP50` — an
 * unbiased best estimate by construction), never a modeled skeleton; the landscape geometry
 * around that anchor (cliff distance, next step, marginal rate, subsidy drag, a priced state's
 * marginal) is read through the SAME canonical modules the engine prices with (`magiLandscape` →
 * `taxCore` / `healthOverlay` / `stateTax` / the constants) — single producer, so the readout can
 * never disagree with the engine about where a cliff sits. Three disclosed approximations, all under
 * the `~`/`about` hedge: the drag probe uses TODAY'S benchmark (the escalated stream is engine-side);
 * the state probe taxes the whole AGI (overstating only); the federal probe treats the non-benefit
 * income as ordinary and keeps the first bracket on a sheltered AGI (overstating, save a realized gain
 * straddling the 0 % band — for a couple only past the subsidy cliff, filed). The step card's crossing PRICE is NOT an approximation:
 * it reads the bill year's surcharge scales through the engine's own binding
 * (`healthOverlay.irmaaBillScalesFor`), so the card quotes what the engine bills.
 *
 * REGIME AWARENESS: the cliff lines exist only under the reverted/cliff table; an APPLIED
 * enhanced regime removes them (no cliff exists to warn about) and swaps the dated status
 * note to the what-if variant (an applied hypothesis must never read as current law —
 * council condition Q1).
 */
import type { ForOne } from '@shared/passed'
import type { FilingStatus, HealthReadout, HealthReadoutYear, ItemizedYear, CurrentScenario, RothConversionPlan, SimulationParams } from '@shared/model'
import { conversionRequested, isRothLinePlan, isRothStretches, MARKETPLACE_LIMIT_LINE, planAsEntered, rothStretches } from '@shared/model'
import { marketplacePlaceName } from './screens/profile/profileView'
import { conversionLineName, lineAbsentRuns, lineEchoWords, lineStretchesOf, lineYears, type CommittedPlanRows } from './rothLinePlan'
import {
  cliffMagiFor,
  marginalOrdinaryRate,
  nextIrmaaStep,
  subsidyLossPerDollar,
} from '@engine/magiLandscape'
import type { PriceShift } from '@engine/priceIndex'
import { priceFrameOf } from '@intake/ownRates'
import { deductionStack, netInvestmentIncomeTax, taxableSocialSecurity } from '@engine/taxCore'
import { stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import type { PricedState } from '@engine/constants/stateTax'
import { acaTableForCoverageYear, fplForHousehold, irmaaBillScalesFor, irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { acaCheckOverdue } from '@engine/validation/oracleToken'
import { acaEnhancedSubsidyStatus, irmaa } from '@engine/constants/health'
import { COHORT_FADE } from '@viz/cohort'
import { copy, slots, type LineAbsentRun } from './copy'
import { buildSpineParams, hasOtherCover, marketplacePriceByYear, resolveMedicareExtrasMonthly } from '@intake/intakeMap'
import { lineYearsInRun } from '@intake/conversionLines'
import { marketplaceFigures, pricedAt65, type MarketplaceInputs } from '@intake/marketplaceFigures'
import type { YieldEstimateFlag } from './yieldEstimateFlag'

/** Humane rounding for a readout dollar (the `~$X` grammar owns the imprecision). */
const roundDollar = (v: number): number => Math.round(v / 100) * 100
const formatDollar = (v: number): string => roundDollar(v).toLocaleString('en-US')
/** A MONTHLY premium formats at whole-dollar grain — the $100 grain above is the ANNUAL
 *  readout's humane rounding and would flatten a $203/mo figure to $200 (a false precision
 *  loss in the other direction: the "about" hedge owns the fuzz, the digits stay real). */
const formatMonthlyDollar = (v: number): string => Math.round(v).toLocaleString('en-US')

/** The dated legislative check, formatted for prose (Intl-owned, never hand-assembled). */
function verifiedOnFormatted(): string {
  // The ISO date is a calendar DATE (no timezone) — parse the parts, never `new Date(iso)`
  // (UTC-midnight shifts a day west of Greenwich).
  const [y, m, d] = acaEnhancedSubsidyStatus.value.verifiedOn.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(y!, m! - 1, d!))
}

/** A year is QUOTABLE only while the living cohort is thick enough to speak for (the band's
 *  own COHORT_FADE.full discipline — a median over few living paths is noise in a line's
 *  clothing). Exported planted-fail style: the tests drive it directly. */
export function quotableYears(readout: HealthReadout): readonly HealthReadoutYear[] {
  return readout.byYear.filter((y) => y.cohortFraction >= COHORT_FADE.full)
}

/** The ACA anchor: the first quotable WHOLE year where the overlay actually priced a marketplace
 *  year for most futures. Null when the household has no priced window (post-65, or the
 *  series is absent — the date route). A year someone's Medicare starts partway through (`partYear`) is never quoted as a
 *  year's price, here or in the two Medicare anchors below. */
export function acaAnchor(readout: HealthReadout): HealthReadoutYear | null {
  return quotableYears(readout).find((y) => y.acaPricedFraction >= 0.5 && y.partYear !== true) ?? null
}

/** The Medicare anchor: the first quotable WHOLE year where a base Part B bill actually landed. Shared by
 *  the premium card's on-ramp figure (or its one figure, when the era IS the anchor) AND the step card, which prints the
 *  income this year's bill looks back to (the anchor's year less the look-back, never before the plan's first year; council
 *  wf_5bb94d33-81d, 2026-12-07) and reads its two-of-you fork at that bill's row — it never moves. */
export function medicareAnchor(readout: HealthReadout): HealthReadoutYear | null {
  return quotableYears(readout).find((y) => y.medicareBaseP50 > 0 && y.partYear !== true) ?? null
}

/** The Medicare ERA anchor (council 2026-09-13): the first quotable year in which EVERYONE the
 *  household entered is enrolled on the middle path — read off the wire's `medicareEnrolledP50`
 *  (living ∩ enrolled, per-person onset-aware), never a biological age proxy (a still-working 65+
 *  spouse is not enrolled; the proxy reproduced the one-enrollee-as-era defect on the not-yet-retired
 *  half). Equal to {@link medicareAnchor} when everyone is enrolled from the first billed year (an
 *  all-65+ household); null when the plan never reaches such a year inside the quotable window. */
export function medicareEraYear(readout: HealthReadout, peopleCount: number): HealthReadoutYear | null {
  return (
    quotableYears(readout).find((y) => y.medicareBaseP50 > 0 && y.medicareEnrolledP50 >= peopleCount && y.partYear !== true) ?? null
  )
}

/** The first quotable year at least `count` people are on Medicare, a part year included: WHEN it starts, where the anchors
 *  above say what a year of it costs. The same year as theirs but for a birth month that splits it. */
const medicareFrom = (readout: HealthReadout, count: number, priced: HealthReadoutYear): HealthReadoutYear =>
  quotableYears(readout).find((y) => y.medicareBaseP50 > 0 && y.medicareEnrolledP50 >= count) ?? priced

/** One FACT of the stepped readout (cold-read 2026-07-03: the content is the first-class
 *  citizen — each empirical fact renders as a calm eyebrow + a tabular-nums dollar anchor +
 *  the honed sentence(s), the "calm stepped readout, tabular-nums anchor" the U11 pre-build
 *  ratification named). The figure is a VISUAL anchor only (aria-hidden in render): every
 *  quantity also lives inside a hedged body sentence, so the a11y tree hears it exactly once. */
export interface HealthFact {
  readonly id: 'coverage' | 'discount' | 'conversion' | 'mixed' | 'medicare' | 'step'
  readonly eyebrow: string
  readonly figure?: string
  readonly lines: readonly string[]
  /** The estimate line and its link, one per entered brokerage account resting on the estimated yield (the yearly yield
   *  build's KTD11): only on the marketplace fact (`discount`, both arms) and the Medicare step card (`step`), the
   *  readouts that measure the room to a line ({@link withYieldEstimate}). */
  readonly estimate?: readonly YieldEstimateFlag[]
}

/** The sheet's composed view: the dated status note + the fact readout, in reading order. */
export interface HealthSheetView {
  /** The dated legislative-status note (always present — read from LIVE constants). */
  readonly statusLine: string
  /** The stepped fact readout — empty when no wire series exists (the date route / pre-resolve).
   *  Presence rules per fact are unchanged from the flat-line era: coverage/discount/conversion
   *  need the ACA anchor (discount folds the headroom context + the over-cliff odds); medicare/
   *  step need the Medicare anchor (step also needs a remaining tier). */
  readonly facts: readonly HealthFact[]
}

/** The dollar the state probe adds — "one more converted dollar", the tile's own unit. */
const STATE_PROBE_DOLLARS = 1

/** The dollar the federal probe adds — the same unit as {@link STATE_PROBE_DOLLARS}. */
const FEDERAL_PROBE_DOLLARS = 1

/** Bisection halvings for the anchor's other income — 64 shrink any AGI far below a cent. */
const OTHER_INCOME_PASSES = 64

/**
 * The run's own FEDERAL tax on one more converted dollar at the conversion tile's anchor (closes the
 * register's Tier 0 "The health sheet's conversion tile prices the federal tax at the bare bracket
 * rate — a household drawing Social Security before 65 reads "about 22¢ all told" where the run
 * charges about 32¢"). The bare bracket the tile read holds only while no benefit is taxed: the run
 * taxes Social Security through `taxableSocialSecurity` (IRS Pub 915 Worksheet 1), so with
 * provisional income in the 50 % or 85 % phase one more ordinary dollar also adds $0.50 or $0.85 of
 * taxable benefit, and the converted dollar is taxed 1.5× or 1.85× the bracket. Inside the senior
 * bonus's phase-out band the shrinking deduction adds its own slope. SINGLE PRODUCER: both slopes are
 * finite differences on the engine's own `taxableSocialSecurity` and `deductionStack`, so no
 * threshold, phase rate or 85 % is re-typed here (the register entry's NEGATIVE):
 *
 *   federal = marginalOrdinaryRate(taxable) × (taxable dollars one more converted dollar adds)
 *             + the 3.8% surtax across the AGI dollars it adds (below)
 *
 * The anchor's other income is recovered from the AGI the bracket term already reads: AGI = other +
 * taxableSocialSecurity(other, benefit) rises at least a dollar per dollar of `other`, so bisection
 * finds the one `other` that AGI implies. Where the two medians are incoherent (the benefit's own
 * taxable floor at zero other income already exceeds the AGI) it clamps at 0. The whole of `other`
 * is treated as ordinary — the wire carries no gain split, as it never has for the bracket term.
 *
 * THE SHELTERED ANCHOR KEEPS ITS CONVENTION. Where the deduction still covers the whole AGI
 * (taxable 0) the run charges no federal tax on the next dollar; the tile has always read the first
 * bracket there (the next TAXABLE dollar's rate — the overstating direction), and the probe leaves
 * that figure as it was rather than multiply a rate the run does not charge. A year with no benefit
 * adds exactly 0 to both slopes, so every such household with no surtax term (under the line, or no
 * investment income) reads the bare bracket it always read, byte-identically.
 *
 * THE 3.8% SURTAX (the surtax build's U4, KTD9): the run charges 3.8% of the smaller of the year's investment income
 * and its AGI past the line, so a converted dollar adds 3.8¢ on each AGI dollar it makes (`agiStep`, the benefit it
 * pulls into tax included) only where the income past the line is the smaller side; where investment income is, the
 * dollar adds nothing. A third finite difference, on the engine's own `netInvestmentIncomeTax` across that AGI step,
 * so the rate and the line (frozen nominal, deflated to the anchor's calendar year) are never re-typed here. THE
 * MEDIANS CONVENTION: `investmentIncome` (`investmentIncomeP50`) and `agi` (`irmaaMagiP50`) are each the year's median
 * taken path by path, so they are not one path's figures — the sheet's standing convention, as `agi` already pairs
 * with `ssBenefit`. `investmentIncome` is REQUIRED (the readout's absent field is passed as 0): a caller that forgot
 * it would compile and read the surtax-free figure, calm. Under the line, or with no investment income, the term is
 * +0 and the figure is byte-identical to the surtax-free one. The sheltered anchor returns before it: an AGI the
 * deduction still covers sits far under the line.
 *
 * TAX-FREE INTEREST (the yearly yield build's U4, KTD13): `agi` is the anchor year's AGI median (`agiP50` where tax-free
 * interest rode, else `irmaaMagiP50`, which is then the AGI), and `taxFreeInterest` the tax-free median (`taxFreeInterestP50`,
 * 0 where absent): it sits in §86's provisional income beside the other income (Pub 915 Worksheet 1, line 3), so the
 * benefit a converted dollar pulls into tax is read on that provisional — and never in AGI, the deduction's MAGI or the
 * surtax's MAGI. REQUIRED like `investmentIncome`: at 0 the figure is byte-identical to the one before it.
 *
 * ITEMIZED DEDUCTIONS: `itemized` is the anchor year's deductible costs (`itemizedP50`), so the deduction is the one the run
 * took, and its shrink across the step holds the medical and giving floors and the state and local cap. REQUIRED, undefined
 * for a plan that enters nothing to itemize. The state tax in it stands still: the dollar's own state tax would deduct a
 * little more, so the figure is never under.
 *
 * `priceShift` is the plan's own price frame (`priceShiftFor` of its build year), which every line and bracket here is read in.
 */
export function federalConversionMarginal(at: {
  readonly filing: FilingStatus
  readonly calendarYear: number
  readonly count65: number
  readonly agi: number
  readonly ssBenefit: number
  readonly investmentIncome: number
  readonly taxFreeInterest: number
  readonly itemized: ItemizedYear | undefined
  readonly priceShift: PriceShift
}): number {
  const deduction = (agi: number): number => deductionStack(at.filing, at.count65, agi, at.calendarYear, at.priceShift, at.itemized)
  const taxable = Math.max(0, at.agi - deduction(at.agi))
  const bracket = marginalOrdinaryRate(taxable, at.filing, at.calendarYear, at.priceShift)
  if (taxable <= 0) return bracket
  const taxedBenefit = (other: number): number =>
    taxableSocialSecurity(at.taxFreeInterest > 0 ? other + at.taxFreeInterest : other, at.ssBenefit, at.filing, at.calendarYear, at.priceShift)
  const other = at.ssBenefit > 0 ? otherIncomeBehind(at.agi, taxedBenefit) : at.agi
  // AGI dollars the probe adds: the probe itself + the benefit it pulls into tax (Pub 915).
  const agiStep = FEDERAL_PROBE_DOLLARS + (taxedBenefit(other + FEDERAL_PROBE_DOLLARS) - taxedBenefit(other))
  // Taxable dollars: that AGI step + whatever the deduction stack shrinks by across it.
  const deductionShrink = deduction(at.agi) - deduction(at.agi + agiStep)
  // The surtax across the same AGI step: 3.8¢ an AGI dollar where the income past the line binds, +0 elsewhere.
  const surtax =
    at.investmentIncome > 0
      ? netInvestmentIncomeTax(at.investmentIncome, at.agi + agiStep, at.filing, at.calendarYear, at.priceShift) -
        netInvestmentIncomeTax(at.investmentIncome, at.agi, at.filing, at.calendarYear, at.priceShift)
      : 0
  return (bracket * (agiStep + deductionShrink) + surtax) / FEDERAL_PROBE_DOLLARS
}

/** The other income (AGI less taxable benefit) behind `agi` — the root of `other + taxed(other) =
 *  agi`, strictly increasing in `other`. 0 when the medians are incoherent (see above). */
function otherIncomeBehind(agi: number, taxed: (other: number) => number): number {
  if (taxed(0) >= agi) return 0
  let lo = 0
  let hi = agi // other + taxed(other) ≥ agi at other = agi: the root sits in [lo, hi]
  for (let pass = 0; pass < OTHER_INCOME_PASSES; pass++) {
    const mid = (lo + hi) / 2
    if (mid + taxed(mid) < agi) lo = mid
    else hi = mid
  }
  return lo
}

/**
 * The run's own STATE tax on one more converted dollar at the conversion tile's anchor — the third
 * term of "all told" beside the federal term ({@link federalConversionMarginal}) and the subsidy
 * drag (closes the register's Tier 0 "The health sheet's "about 22¢ all told" leaves out the North
 * Carolina tax the run itself charges"). SINGLE PRODUCER: a finite difference on the engine's own
 * `stateIncomeTax`, so every rate, year step, deduction and age gate is the one the run prices
 * with — no rate is re-typed here (the constants discipline; the register entry's NEGATIVE).
 *
 * `state` is the RUN's priced state (`pricedStateForRun` — the producer's output, never the draft's
 * geography, insights 080/081). `undefined` (unpriced, 'elsewhere', unbuilt) is a literal 0: the
 * sheet's "Not counted here" list names state tax for that household, and its figure stays
 * byte-identical. FL is the engine's structural 0, so it reads 0 the same way.
 *
 * THE CHANNEL SPLIT THE WIRE LACKS — taken in the CONSERVATIVE direction (an overstated cost, never
 * an understated one): the wire carries the anchor's AGI (`irmaaMagiP50`), not the engine's per-
 * channel split, so the WHOLE AGI rides `ongoingTaxable` — the one channel every priced income-tax
 * state taxes flat at every age. That counts the taxable Social Security NC and PA exempt, and the
 * retirement draw PA exempts at the qualified age, so the state base is never smaller than the run's
 * own; for a flat rate over a standard deduction the marginal is non-decreasing in the base, so the
 * probe can read the full rate where the run reads less (taxable SS lifting the AGI over NC's
 * deduction while the run's SS-free base sits under it). One case leans the other way, by under half a cent: a list with
 * medical costs on it shrinks by 7.5% of federal income, and the run's dollar can lift that by more than $1 where it brings
 * Social Security into tax. The probe dollar
 * rides `conversion`, the channel the tile is about (NC taxes it; PA only below the qualified age).
 *
 * `minLivingAge` is the caller's MIN over EVERY entered member at the anchor (living or not — the
 * wire carries no living set), so it can only sit at or below the run's own living minimum: PA's
 * exemption is granted no more often than the engine grants it. An unknown age reads as below every
 * qualified age (taxed).
 *
 * `priceShift` is the plan's own price frame (`priceShiftFor` of its build year), which the state's lines are read in.
 */
export function stateConversionMarginal(at: {
  readonly state: PricedState | undefined
  readonly filing: FilingStatus
  readonly calendarYear: number
  readonly agi: number
  readonly minLivingAge: number
  readonly priceShift: PriceShift
  /** The anchor's deductible costs, for a state with an itemized list of its own; undefined for a run with none. */
  readonly items: ItemizedYear | undefined
}): number {
  if (at.state === undefined) return 0
  const without: StateTaxYearContext = {
    state: at.state,
    filing: at.filing,
    calendarYear: at.calendarYear,
    priceShift: at.priceShift,
    pretaxDistribution: 0,
    conversion: 0,
    ongoingTaxable: at.agi,
    realizedGain: 0,
    ssBenefitTaxable: 0,
    minLivingAge: at.minLivingAge,
    ...(at.items !== undefined ? { items: at.items } : {}),
  }
  const withProbe: StateTaxYearContext = { ...without, conversion: STATE_PROBE_DOLLARS }
  return (stateIncomeTax(withProbe) - stateIncomeTax(without)) / STATE_PROBE_DOLLARS
}

/** The live cliff line the sheet reads for one calendar year (null under an applied enhanced regime, which has none), on
 *  the modal both-alive household's poverty line (the survivor flip is its own note), with that year's own table and
 *  poverty line (the marketplace limit by coverage year, gap 6's U12: the engine's `acaTableForCoverageYear` and
 *  `fplForHousehold`, so the sheet's line is the run's line in every year). One home: the composer and
 *  {@link conversionCounterYears} read it, so the second run is asked exactly where the conversion tile will look.
 *  `frame` is the plan's own price frame, whose dollars the line is in. `people`: how many the plan has, two or, for the one of a
 *  couple who is left, one, whose limit is far lower. */
function sheetCliff(enhancedSubsidies: boolean | undefined, calendarYear: number, frame: PriceShift, people: number) {
  const table = acaTableForCoverageYear(enhancedSubsidies === true, calendarYear)
  const fplDollar = fplForHousehold(people, calendarYear, frame)
  return { table, fplDollar, cliff: cliffMagiFor(table, fplDollar) }
}

/** A readout row's calendar year: the series clock's `yearsFromNow` counts the END of sim-year k − 1. */
function readoutCalendarYear(startCalendarYear: number, y: HealthReadoutYear): number {
  return startCalendarYear + y.yearsFromNow - 1
}

/**
 * The discount fact's later-limit line (the Tier 1 *Health Care quotes one year's line…*, b9-cloud-23): each coverage year
 * reads its own guidelines (gap 6's U12), so a later marketplace year's limit can print lower in today's dollars than the
 * anchor's, and the anchor's figure must never stand for it (the entry's NEGATIVE). Returns the lowest later quotable
 * marketplace year's limit, only where it prints lower than the anchor's; undefined otherwise.
 */
function laterLimitLine(
  readout: HealthReadout,
  anchor: HealthReadoutYear,
  anchorCliff: number,
  startCalendarYear: number,
  enhancedSubsidies: boolean | undefined,
  frame: PriceShift,
  people: number,
): string | undefined {
  let low: number | undefined
  for (const y of quotableYears(readout)) {
    // "Before Medicare" is the line's own scope: a mixed year (a Medicare bill landed while most futures still price
    // marketplace cover) is the mixed years' card's ({@link mixedFact}; council wf_cab79ec0-d53, 2026-12-07).
    if (y.yearsFromNow <= anchor.yearsFromNow || y.acaPricedFraction < 0.5 || y.medicareBaseP50 > 0) continue
    const cliff = sheetCliff(enhancedSubsidies, readoutCalendarYear(startCalendarYear, y), frame, people).cliff
    if (cliff !== null && (low === undefined || cliff < low)) low = cliff
  }
  return low !== undefined && roundDollar(low) < roundDollar(anchorCliff) ? slots.shadowRateLaterLimit(formatDollar(low)) : undefined
}

/**
 * THE CONVERSION THAT TAKES ITS YEAR PAST THE LINE (the Tier 0 *The health sheet's "26¢ on each dollar converted"…*, its
 * 2026-12-03 bullet; the yearly yield build's U6 Caddie card, M1). Past the marketplace line the next converted dollar loses
 * no discount (the credit is already 0), so the marginal tile reads the tax alone. But where the household's OWN conversion
 * that year is what takes the year past the line, that reading prices a dollar on top of a conversion that has already cost
 * the year's whole discount: `health`'s tile read 12¢ while its $20,000 cost about $13,300 that year (measured through the
 * app's own calls, 2026-12-03: 10 of 10 futures past the line with it, 0 of 10 without). The honest price is the block's,
 * from a SECOND run on the same futures with that year's conversion taken out ({@link conversionCounterRequest}; since the
 * re-walk below, every marketplace year's conversion, together): the
 * difference in the year's income tax plus net premium (`taxPaidP50`, `acaNetPremiumP50`) — the tax on the draws that pay
 * those costs included, since the run funds them. THE MEDIANS: the anchor is the plan's first year for every spine household
 * with a marketplace year, and every future starts that year from the same balances, so the two runs' medians differ future
 * for future and their difference IS each future's difference; a later anchor (none ships) reads the medians' difference,
 * an approximation.
 *
 * EVERY MARKETPLACE YEAR THE PLAN CONVERTS IN (the U6 re-walk, b9-7): `health` converts $20,000 a year in 2026 to 2029, and
 * in the middle future each of those years' conversion takes that year past the line (with: medians 90,800 to 91,000 of
 * ACA income; without them: 65,200 to 68,000). The one-year block priced 2026's alone, ~$13,300 under "Roth conversions in
 * those years", while the four cost ~$54,900 (estimate) and ~$53,000 (typed form), measured through the app's own calls.
 * So the second run takes out every conversion the plan makes in a marketplace year, together, and the tile sums each such
 * year's difference. A later year's difference is the medians' difference (the approximation above): on the steady ledger,
 * another engine surface, the four-year sums land within 0.5 % (`healthSheetSeedGate.test.ts`). The window is the years the
 * conversions are MADE: a later year's knock-on (the smaller IRA's lower draws in Sam's solo marketplace years, about
 * $1,000 a year back) is left out, the cautious side, and `healthgap`'s decades of marketplace cover never enter the sum.
 *
 * THE MEDICARE SURCHARGE THEY RAISE (the yield build's U8 review): Medicare bills its income surcharge on the income of
 * `magiLookbackYears` before, so a conversion at 63 or 64 can raise a bill at 65, a cost the run charges. The block adds each
 * year's rise in the surcharge over the conversion years and that many years after the last (a year that falls is left
 * out, the cautious side), named with the years it is billed.
 * Where it rounds to $0 (every shipped seed: their incomes sit far under the first surcharge line) the words are the ones
 * before it. The base premium never moves with income, so it never enters.
 */
export type ConversionCounter =
  /** No second run was asked for: the host found none owed ({@link conversionCounterRequest} null), or a caller composes
   *  without one. Where the tile needs one it reads the could-not-work-it-out words, never the marginal figure. */
  | { readonly kind: 'none' }
  | { readonly kind: 'working' }
  | { readonly kind: 'ready'; readonly readout: HealthReadout | undefined }
  | { readonly kind: 'failed' }

/** The marketplace years the plan converts in: the quotable years most futures price marketplace cover in (the
 *  {@link acaAnchor} rule) that carry a conversion as the overlay made it (`conversionP50`, the wire's own figure, never the
 *  draft's schedule — insight 132), in order. */
function marketplaceConversionYears(readout: HealthReadout): readonly HealthReadoutYear[] {
  return quotableYears(readout).filter((y) => y.acaPricedFraction >= 0.5 && y.conversionP50 > 0)
}

/** The sim-years whose conversions the second run takes out, or null where none is owed: every marketplace year the plan
 *  converts in, wherever ANY of them sits past a live cliff on the middle path with its conversion (there a conversion may
 *  be what takes the year past, and the per-dollar tile cannot say), or the anchor year does. The U6 re-walk and its review
 *  (b9-7): keyed first on the anchor alone, the run was never asked where the plan's conversions start a year later (the
 *  tile read 22¢ on `health` converting from 2027 while they cost about $46,100), and it priced the anchor alone where later
 *  years crossed too. The yield build's U8 review: an anchor past the line on its own (a one-time income in the first year)
 *  read "no discount left to lose" while the plan's later conversions under the line each lost about 10¢ a dollar, so an
 *  anchor past the line owes the run too. Where the anchor and every conversion year stay under the line the marginal tile
 *  holds (the drag is right inside the room). */
export function conversionCounterYears(
  readout: HealthReadout | undefined,
  enhancedSubsidies: boolean | undefined,
  /** The plan's build year (`draft.startCalendarYear`): each year's line is its own calendar year's (gap 6's U12). */
  startCalendarYear: number,
  frame: PriceShift,
  people = 2,
): readonly number[] | null {
  if (readout === undefined) return null
  // An applied enhanced regime has no line in any year (its table carries no cliff).
  if (enhancedSubsidies === true) return null
  const cliffIn = (y: HealthReadoutYear): number => sheetCliff(enhancedSubsidies, readoutCalendarYear(startCalendarYear, y), frame, people).cliff!
  const years = marketplaceConversionYears(readout)
  if (years.length === 0) return null
  const anchor = acaAnchor(readout)
  if (!(anchor !== null && anchor.acaMagiP50 > cliffIn(anchor)) && !years.some((y) => y.acaMagiP50 > cliffIn(y))) return null
  return years.map((y) => y.yearsFromNow - 1)
}

/** The second run ({@link ConversionCounter}): the committed answer's own params (`buildSpineParams` of its own draft, the
 *  builder the headline run used) as entered, with no spending rule (`planAsEntered`, map gap 9's KTD10), and with every
 *  marketplace year's conversion taken out ({@link conversionCounterYears}), and nothing else, on the answer's own seed,
 *  observing the health readout alone. Null where none is owed, or where the draft no longer builds a spine run with a
 *  conversion in each of those years. */
export function conversionCounterRequest(
  draft: Parameters<typeof buildSpineParams>[0],
  readout: HealthReadout | undefined,
  /** The seed the committed answer's run was made on (its `result.seed`, as `whatIfRun.ts` reads it), never the draft's: a
   *  first answer's draft is captured before its seed is minted (`memoryModel`'s `builtFrom`), so it carries none (the U8
   *  review: Health Care read "couldn't be worked out" until the final answer landed). */
  seed: number,
): { readonly params: SimulationParams; readonly seed: number; readonly options: { readonly healthReadout: true } } | null {
  // A plan that fills to the marketplace limit is priced by its own arm ({@link marketplaceLineFact}, gap 6's KTD13), which
  // reads no second run. A list that also converts another way is priced by the second run wherever one is owed.
  if (fillsOnlyToMarketplaceLimit(draft.rothConversion)) return null
  const years = conversionCounterYears(readout, draft.enhancedSubsidies, draft.startCalendarYear, priceFrameOf(draft), draft.people.length)
  if (years === null || years.length === 0) return null
  const params = buildSpineParams(draft)
  // On the plan as entered (map gap 9, KTD10): the counter prices the plan's own conversions, never under a spending
  // rule. With no rule it is the same params object.
  const stripped = params === null ? null : withoutConversionYears(planAsEntered(params), years)
  return stripped === null ? null : { params: stripped, seed, options: { healthReadout: true } }
}

/** The counter run's strip ({@link conversionCounterRequest}): `params` with each of `years`' conversion entries set to 0
 *  and nothing else, or null where any of those years requests no conversion. Gap 6's U2 (KTD1, KTD13): a line target
 *  reads as converting ({@link conversionRequested}), and the strip zeroes it in those years exactly as it zeroes an
 *  amount (one key, one rule), so a line plan's other years keep their line. */
export function withoutConversionYears(params: SimulationParams, years: readonly number[]): SimulationParams | null {
  const overlay = params.overlay
  const conversions = overlay?.conversions
  if (overlay === undefined || conversions === undefined || !years.every((i) => conversionRequested(conversions[i]))) return null
  const out = new Set(years)
  return { ...params, overlay: { ...overlay, conversions: conversions.map((c, i) => (out.has(i) ? 0 : c)) } }
}

/** Calendar years in prose: a run of three or more as "2026 to 2029", other years one by one, joined "2026, 2027 and
 *  2029". */
function yearsInWords(years: readonly number[]): string {
  const items: string[] = []
  for (let i = 0; i < years.length; ) {
    let j = i
    while (j + 1 < years.length && years[j + 1] === years[j]! + 1) j++
    if (j - i >= 2) items.push(`${years[i]} to ${years[j]}`)
    else for (let k = i; k <= j; k++) items.push(`${years[k]}`)
    i = j + 1
  }
  return items.length === 1 ? items[0]! : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** The span the plan's marketplace conversions cover, as a phrase: "in 2026", "from 2026 to 2029" (one run of three or
 *  more years), or "in 2026 and 2027" / "in 2026, 2028 and 2029". */
export function yearSpanWords(years: readonly number[]): string {
  const words = yearsInWords(years)
  return years.length >= 3 && !words.includes(',') && !words.includes(' and ') ? `from ${words}` : `in ${words}`
}

/** One MIXED year ({@link mixedYears}): its readout row, its calendar year and its own coverage-year limit. */
interface MixedYear {
  readonly y: HealthReadoutYear
  readonly calendarYear: number
  readonly cliff: number
}

/**
 * THE MIXED YEARS (council wf_cab79ec0-d53, 2026-12-07, 8/10; the register's Tier 0 *The step card's room covers the
 * one-enrollee years…*): the quotable years where a Medicare bill landed (`medicareBaseP50 > 0`) while most futures still
 * price marketplace cover (`acaPricedFraction >= 0.5`) under a live limit. In such a year one of a couple is on Medicare
 * and the other's discount is still judged on the household's income, so the discount's limit, not a Medicare step, is
 * the line that year's income meets first. Read off the wire, never the draft's ages or `medicareEnrolledP50 === 1`
 * (insight 132: the engine decided who is priced where). Quotable already means a cohort of at least half (COHORT_FADE).
 * An applied enhanced regime has no limit, so it has no mixed year. `healthnc`: 2030 and 2031; `healthgap`: 2030 to 2050.
 * A year someone goes from the one to the other partway through (`partYear`) is one of them: its months of cover are judged on
 * that whole year's income, so its room and its odds count. The card's words then change ({@link mixedFact}).
 */
export function mixedYears(
  readout: HealthReadout,
  enhancedSubsidies: boolean | undefined,
  startCalendarYear: number,
  frame: PriceShift,
  people = 2,
): readonly MixedYear[] {
  return quotableYears(readout).flatMap((y) => {
    if (!(y.medicareBaseP50 > 0 && y.acaPricedFraction >= 0.5)) return []
    const calendarYear = readoutCalendarYear(startCalendarYear, y)
    const cliff = sheetCliff(enhancedSubsidies, calendarYear, frame, people).cliff
    return cliff === null ? [] : [{ y, calendarYear, cliff }]
  })
}

/**
 * The mixed years' card ({@link mixedYears}; council wf_cab79ec0-d53). Two arms:
 *  · ROOM: no mixed year has most futures past its limit (`overCliffFraction < 0.5`) and the year with the least room
 *    still has some. The card names the stretch, then that year's own income against its own limit (each year in its own
 *    frame, insight 139: `healthgap`'s room runs from ~$18,300 in 2030 down to ~$2,200, so the first year would read
 *    rosy), the year's odds, then the gap guard every printed gap under the limit carries (`calibrationGapGuard`, insight
 *    162). Its hero wears the year.
 *  · PAST: some mixed year has most futures past its limit, or the least room is none. No room and no hero: a median
 *    room over a year most futures have already lost sits on the wrong population (insight 141). It names the stretch,
 *    the limit, and how many years most futures are past it.
 * `printedYear` is the calendar year the room arm prints (null for the past arm): the step card points here only for it.
 * Where any of the years is a part year, the eyebrow and the opening are the ones true of every year named (`part`): "one of
 * you is on Medicare and the other still buys" is false of a year one person, or both, move in.
 */
function mixedFact(years: readonly MixedYear[], forOne: boolean): { readonly fact: HealthFact; readonly printedYear: number | null; readonly part: boolean } | null {
  if (years.length === 0) return null
  // One person's only such year is the one they turn 65 in.
  const part = forOne || years.some((m) => m.y.partYear === true)
  const eyebrow = part ? copy.healthFactMixedPart : copy.healthFactMixed
  const span = yearSpanWords(years.map((m) => m.calendarYear))
  const many = years.length > 1
  const tightest = years.reduce((low, m) => (m.cliff - m.y.acaMagiP50 < low.cliff - low.y.acaMagiP50 ? m : low))
  const room = roundDollar(tightest.cliff) - roundDollar(tightest.y.acaMagiP50)
  const pastCount = years.filter((m) => m.y.overCliffFraction >= 0.5).length
  if (pastCount === 0 && room > 0) {
    const ofTen = Math.round(tightest.y.overCliffFraction * 10)
    return {
      printedYear: tightest.calendarYear,
      part,
      fact: {
        id: 'mixed',
        eyebrow,
        figure: slots.healthFigRoomIn(formatDollar(room), tightest.calendarYear),
        lines: [
          (forOne ? slots.healthMixedRoomYours : part ? slots.acaCostMixedRoomPart : slots.acaCostMixedRoom)(span, many, tightest.calendarYear, formatDollar(tightest.y.acaMagiP50), formatDollar(tightest.cliff), formatDollar(room)),
          ...(ofTen >= 1 ? [slots.acaCostMixedOdds(tightest.calendarYear, ofTen)] : []),
          copy.calibrationGapGuard,
        ],
      },
    }
  }
  const cliffs = years.map((m) => m.cliff)
  return {
    printedYear: null,
    part,
    fact: {
      id: 'mixed',
      eyebrow,
      lines: [(forOne ? slots.healthMixedPastYours : part ? slots.acaCostMixedPastPart : slots.acaCostMixedPast)(span, many, formatDollar(Math.min(...cliffs)), formatDollar(Math.max(...cliffs)), pastCount, years.length)],
    },
  }
}

/** The conversion tile where the second run is owed ({@link conversionCounterYears}): the block where the household's own
 *  conversions are what take their years past the line — one year's in the one-year words, the years' sum where the plan
 *  converts in more than one marketplace year — and, where none of them does, the measured sum in the no-crossing words.
 *  Never the anchor's per-dollar figure: it prices the anchor year's own next dollar, and the plan's conversion years sit
 *  at other incomes (the U8 review: an anchor past the line on its own read "no discount left to lose" over later
 *  conversions under it; its round 2: an anchor under the line read its 12¢ over later years past the line both ways,
 *  which the run measured at 22¢). Where every one of those years is past the line without its conversion in 10 of 10
 *  futures of the run without them (its own count, rounded at 9.5 of 10; never the middle future alone, the round-3 harm
 *  gate) and no discount is measured, the no-crossing words say so (no discount left to lose) and name the tax alone.
 *  Words in place of a figure while the second run works or where it could not, never the per-dollar figure (fail
 *  closed). The tax, the discount and the Medicare surcharge are each rounded to the readout's grain once (summed over the
 *  years first), and the printed total is their sum, so the printed parts always add to it. Where a year that crosses does
 *  so in fewer than 9.5 of 10 futures, a second line says the figure is the middle future's and points to the chart's
 *  counts (the re-walk's fix seats: after 2026 `health`'s years cross in 5 to 6 of 10); where none crosses, the same line
 *  points the other way wherever any of those years is past the line in 1 to 9 of 10 futures, with its conversion or
 *  without it, whatever the middle future reads (the round-2 review keyed it on years under the line without their
 *  conversion; the round-3 harm gate widened it to a year past the line both ways in the middle future but not in every
 *  future). */
function conversionBlockFact(
  withRows: readonly HealthReadoutYear[],
  years: readonly HealthReadoutYear[],
  counter: ConversionCounter,
  /** Each year's own marketplace limit (gap 6's U12: keyed by coverage year). */
  cliffOf: (y: HealthReadoutYear) => number,
  calendarYearOf: (y: HealthReadoutYear) => number,
): HealthFact {
  const eyebrow = copy.healthFactConversion
  const calendar = years.map(calendarYearOf)
  const first = calendar[0]!
  const many = years.length > 1
  const span = yearSpanWords(calendar)
  if (counter.kind === 'working') {
    return { id: 'conversion', eyebrow, lines: [many ? slots.healthConversionWorkingYears(span) : slots.healthConversionWorking(first)] }
  }
  const unworked: HealthFact = { id: 'conversion', eyebrow, lines: [many ? slots.healthConversionUnworkedYears(span) : slots.healthConversionUnworked(first)] }
  if (counter.kind !== 'ready' || counter.readout === undefined) return unworked
  const withoutRows = counter.readout.byYear
  const parts: {
    readonly year: number
    readonly converted: number
    readonly tax: number
    readonly discount: number
    readonly crosses: boolean
    readonly pastWithout: boolean
    /** The share of futures past the line with the conversion (the committed run's count). */
    readonly share: number
    /** The same share in the run without the conversions (the counter run's own count). */
    readonly shareWithout: number
  }[] = []
  for (const [i, y] of years.entries()) {
    const without = withoutRows.find((w) => w.yearsFromNow === y.yearsFromNow)
    if (without === undefined) return unworked
    const cliff = cliffOf(y)
    const converted = y.conversionP50 - without.conversionP50
    const tax = y.taxPaidP50 - without.taxPaidP50
    const discount = y.acaNetPremiumP50 - without.acaNetPremiumP50
    // Fail closed: a run that took nothing out, or a year whose conversion lowers its tax or its premium, prices nothing.
    if (!(converted > 0) || tax < 0 || discount < 0) return unworked
    parts.push({
      year: calendar[i]!,
      converted,
      tax,
      discount,
      crosses: y.acaMagiP50 > cliff && without.acaMagiP50 <= cliff,
      pastWithout: without.acaMagiP50 > cliff,
      share: y.overCliffFraction,
      shareWithout: without.overCliffFraction,
    })
  }
  // The Medicare income surcharge the conversions raise, billed on the income of `magiLookbackYears` before (the engine's
  // own look-back, never re-typed): each year's rise over the conversion years and that many after the last.
  const lookback = irmaa.value.magiLookbackYears
  const billFrom = years[0]!.yearsFromNow
  const billThrough = years[years.length - 1]!.yearsFromNow + lookback
  let surchargeSum = 0
  const billed: number[] = []
  for (const w of withRows) {
    if (w.yearsFromNow < billFrom || w.yearsFromNow > billThrough) continue
    const without = withoutRows.find((r) => r.yearsFromNow === w.yearsFromNow)
    if (without === undefined) return unworked
    const more = w.irmaaSurchargeP50 - without.irmaaSurchargeP50
    // Only the years that rise: a year that falls is a knock-on saving, left out on the cautious side like the others, so
    // the years named carry the amount named (the round-2 review: +$2,400 in 2028 netted against −$2,300 in 2029 read
    // "~$100 … billed in 2028").
    surchargeSum += Math.max(0, more)
    if (Math.round(more) > 0) billed.push(calendarYearOf(w))
  }
  // Counted only where it rounds above $0.
  const surcharge = roundDollar(surchargeSum) > 0 && billed.length > 0 ? roundDollar(surchargeSum) : 0
  const surchargeWords = surcharge > 0 ? { amountFormatted: formatDollar(surcharge), billedSpan: yearSpanWords(billed) } : undefined
  const sum = (k: 'converted' | 'tax' | 'discount') => parts.reduce((s, p) => s + p[k], 0)
  const crossing = parts.filter((p) => p.crosses)
  if (crossing.length === 0) {
    const tax = roundDollar(sum('tax'))
    const discount = roundDollar(sum('discount'))
    const total = tax + discount + surcharge
    // Nothing priced at the readout's grain (a conversion too small to round to $100 of cost): fail closed.
    if (!(total > 0)) return unworked
    const converted = formatDollar(sum('converted'))
    const cost = formatDollar(total)
    // Shares in tenths, the 9.5-of-10 rule the crossing arm's odds line uses: 10 is every future, 1 to 9 a split.
    const tenths = (share: number) => Math.round(share * 10)
    // "No discount left to lose" only where the run measures none lost (a measured loss is named, never said away) AND
    // every one of those years is past the line without its conversion in 10 of 10 futures, never on the middle future
    // alone (the round-3 harm gate: past it in the middle future without the conversions but in only 5 to 9 of 10, the
    // rest of the futures lose that year's whole discount to its conversion, and the words said none was left to lose).
    // EVERY future, never the 9.5-of-10 rounding the odds lines use: the words state a certainty, and the U8 gate's last
    // pass measured `health` with a $2.1M brokerage at 0.98 of futures past the line without 2029's conversion, so in about
    // 2 of 100 futures that conversion takes the year past the line and costs its whole discount (council 2026-07-18 Q3:
    // 0.95 never reads as every future). Short of every future the plain no-crossing words carry the middle future's sum.
    const pastAnyway = discount === 0 && parts.every((p) => p.pastWithout && p.shareWithout >= 1)
    // The middle future's sum says nothing of the futures on the other side of the line from it: where any of those years
    // sits past the line in 1 to 9 of 10 futures with its conversion, or in 1 to 9 of 10 without it, a second line says the
    // figure is the middle future's and points to the chart's counts, whatever the middle future reads (the round-3 harm
    // gate: keyed on years under the line without their conversion alone, a year past it in the middle future both ways
    // but in only 5 of 10 without its conversion read the tax alone with no such line, while in the other futures its
    // conversion took it past the line and cost the whole discount).
    const split = (share: number) => tenths(share) >= 1 && tenths(share) <= 9
    const noneOdds = parts.some((p) => split(p.share) || split(p.shareWithout)) ? [slots.healthConversionNoneOdds(many)] : []
    return {
      id: 'conversion',
      eyebrow,
      figure: slots.healthFigBlock(cost, converted),
      lines: [
        slots.shadowRateBlockNone(converted, span, many, cost, tax > 0 ? formatDollar(tax) : null, discount > 0 ? formatDollar(discount) : null, surchargeWords, pastAnyway),
        ...noneOdds,
      ],
    }
  }
  const odds = crossing.some((p) => Math.round(p.share * 10) < 10) ? [slots.healthConversionCrossOdds(many)] : []
  const a = parts[0]!
  // The tax and the discount each rounded once, the total their sum (so the words' parts add to the figure).
  const firstTax = roundDollar(a.tax)
  const firstDiscount = roundDollar(a.discount)
  const firstCost = formatDollar(firstTax + firstDiscount)
  if (!many) {
    const cost = formatDollar(firstTax + firstDiscount + surcharge)
    return {
      id: 'conversion',
      eyebrow,
      figure: slots.healthFigBlock(cost, formatDollar(a.converted)),
      lines: [slots.shadowRateBlock(formatDollar(a.converted), first, cost, formatDollar(firstTax), formatDollar(firstDiscount), surchargeWords), ...odds],
    }
  }
  const tax = roundDollar(sum('tax'))
  const discount = roundDollar(sum('discount'))
  const converted = formatDollar(sum('converted'))
  const cost = formatDollar(tax + discount + surcharge)
  return {
    id: 'conversion',
    eyebrow,
    figure: slots.healthFigBlock(cost, converted),
    lines: [
      crossing.length === parts.length
        ? slots.shadowRateBlockYears(converted, span, cost, formatDollar(tax), formatDollar(discount), first, firstCost, surchargeWords)
        : slots.shadowRateBlockYearsSome(
            converted,
            span,
            yearsInWords(crossing.map((p) => p.year)),
            crossing.length === 1,
            cost,
            formatDollar(tax),
            formatDollar(discount),
            surchargeWords,
          ),
      ...odds,
    ],
  }
}

/**
 * Compose the sheet's readout lines from the wire series + the draft's categorical facts.
 * `readout` undefined (the date route / a pre-resolve open) composes the status line alone —
 * the sheet still teaches, it just quotes no empirical figures.
 *
 * `todayEpochDay` is INJECTED (this module reads no clock — the ui composition layer supplies
 * it, exactly as `appModel` does for the solve dispatch). It decides ONE thing: whether the
 * dated status line may still speak as though the legislative check were current. The window
 * itself is NOT re-derived here — `acaCheckOverdue` is the same predicate the token's refusal
 * rides, so this sheet and the recommendation beside it can never disagree about the fact.
 */
export function composeHealthSheet(
  readout: HealthReadout | undefined,
  draft: Pick<CurrentScenario, 'filing' | 'enhancedSubsidies' | 'startCalendarYear' | 'retirementState' | 'ownRates'> & {
    /** Ages feed the ACA anchor's biological `count65` for the deduction stack (the engine's own
     *  split: `count65` stays biological for §63(f), the pricing count is onset-aware) and the state
     *  probe's `minLivingAge` (PA's qualified-age gate — {@link stateConversionMarginal}). Medicare
     *  ENROLLMENT is read off the wire (`medicareEnrolledP50`), never re-derived here from ages
     *  (council 2026-09-13); the era year needs only the household's COUNT. */
    readonly people: MarketplaceInputs['people']
    /** Present on a plan for the one of a couple who is left: every sentence is then one person's. */
    readonly forOne?: ForOne
    /** `irmaaMagiSeed`: the incomes the household entered for Medicare's look-back before the plan's first year (index 0
     *  two years back, 1 one year back) — the step card credits a pre-plan bill's income to them, never to the plan. */
    readonly health: MarketplaceInputs['health'] & { readonly irmaaMagiSeed?: readonly (number | undefined)[] }
    /** The extras answers — the none form's gate reads the run's own vector off them (the extras block). */
    readonly medicareExtrasByPerson?: CurrentScenario['medicareExtrasByPerson']
  },
  todayEpochDay: number,
  /** The RUN's priced state (`pricedStateForRun`, threaded from the sheet's `statePricedNote`) — the
   *  conversion tile adds the state tax on a converted dollar only for a state the run prices. A
   *  POSITIONAL parameter, not a draft field: it is the run's decision, not a categorical fact the
   *  draft holds (`draft.retirementState` is geography — insight 080). REQUIRED (explicitly
   *  `undefined` when unpriced), never optional: a computed priced state that a caller forgot to
   *  hand down would silently restore the federal-only figure — the `disclosuresFor` trapdoor
   *  (recommendationView.ts), where the omission compiles clean and reads calm. */
  pricedState: PricedState | undefined,
  /** Calendar years since the plan was built (the plan clock's `yearsSincePlanBuilt`) — the era
   *  lines count their distance from TODAY; 0 on every fresh session (the byte-identity). */
  sincePlanBuilt = 0,
  /** The run without the plan's marketplace-year conversions, where one is owed ({@link ConversionCounter}). Defaulted for the
   *  callers that compose no conversion past the line; where the tile needs it and none came, it reads the
   *  could-not-work-it-out words, never the marginal figure (fail closed). The page's host passes it, required there
   *  (`HealthCareInput.conversionCounter`). */
  counter: ConversionCounter = { kind: 'none' },
  /** The plan fills to the marketplace limit (gap 6's KTD13, {@link marketplaceLineFillFor}): the tile's own arm, never the
   *  per-dollar figure or the block. Absent for every other plan. */
  marketplaceLine?: MarketplaceLineFill,
  /** Someone under 65 has a plan that isn't plain marketplace cover ({@link otherCoverFor}): the cost card then speaks of
   *  "your cover", never "the plan you'd buy", and the tile reads the run's own benchmark. Absent for every other plan. */
  otherCover?: OtherCover,
): HealthSheetView {
  const enhancedApplied = draft.enhancedSubsidies === true
  const checkedOn = verifiedOnFormatted()
  const overdue = acaCheckOverdue(todayEpochDay)
  const statusLine = enhancedApplied
    ? (overdue ? slots.acaCostStatusEnhancedOverdue(checkedOn) : slots.acaCostStatusEnhanced(checkedOn))
    : (overdue ? slots.acaCostStatusOverdue(checkedOn) : slots.acaCostStatus(checkedOn))
  if (readout === undefined) return { statusLine, facts: [] }

  const facts: HealthFact[] = []

  const anchor = acaAnchor(readout)
  if (anchor !== null) {
    // The anchor year's own line, table and poverty line (gap 6's U12: keyed by coverage year).
    const { table, fplDollar, cliff } = sheetCliff(draft.enhancedSubsidies, readoutCalendarYear(draft.startCalendarYear, anchor), priceFrameOf(draft), draft.people.length)
    // The middle path PAST a live cliff: its median net premium is the full price (every credit past the line is 0, and the
    // net premium only rises with income, so the median income's premium is the median premium), so the coverage line says
    // so rather than "after the discount" (the U6 card's M17).
    const past = cliff !== null && anchor.acaMagiP50 > cliff
    // Whose price the cost starts from: B9's, where the plan's own box is blank beside a picked place.
    const b9 = draft.health.enrolledPremiumMonthlyToday === undefined ? marketplaceFigures(draft).b9 : null
    facts.push({
      id: 'coverage',
      eyebrow: otherCover === undefined ? copy.healthFactCoverage : copy.healthFactCoverageOtherCover,
      figure: slots.healthFigPerYear(formatDollar(anchor.acaNetPremiumP50)),
      lines: [
        otherCover === undefined
          ? past ? (draft.forOne !== undefined ? slots.healthCostNetFullYours : slots.acaCostNetFull)(formatDollar(anchor.acaNetPremiumP50), readoutCalendarYear(draft.startCalendarYear, anchor)) : slots.acaCostNet(formatDollar(anchor.acaNetPremiumP50), readoutCalendarYear(draft.startCalendarYear, anchor))
          : past ? slots.acaCostNetFullOtherCover(formatDollar(anchor.acaNetPremiumP50), readoutCalendarYear(draft.startCalendarYear, anchor)) : slots.acaCostNetOtherCover(formatDollar(anchor.acaNetPremiumP50), readoutCalendarYear(draft.startCalendarYear, anchor)),
        ...(b9 !== null ? [slots.healthPriceBehindCost(marketplacePlaceName(draft.retirementState, b9), b9.county === null, otherCover !== undefined)] : []),
      ],
    })

    // The over-cliff frequency: the WORST quotable priced year (a cliff smeared into an
    // average stops being visible — insight 062; the fraction is the honest channel).
    // The years before Medicare only (the card says "before Medicare"): the mixed years' odds are their own card's
    // ({@link mixedFact}; council wf_cab79ec0-d53, 2026-12-07).
    const worst = quotableYears(readout)
      .filter((y) => y.acaPricedFraction >= 0.5 && y.medicareBaseP50 === 0)
      .reduce((max, y) => Math.max(max, y.overCliffFraction), 0)
    // UNCLAMPED by design (insight 062's no-silent-clamp cousin): at ≥ 10 the slot renders the
    // valence-neutral adverse ceiling ("more than 9 of 10"), never the good-news "better than"
    // and never a snapped "10 of 10" (council 2026-07-18 Q3, the hawk's veto).
    const worstOfTen = Math.round(worst * 10)
    const cliffLine = cliff !== null && worstOfTen >= 1 ? slots.acaCostCliff(worstOfTen) : undefined

    // The shadow rate at the empirical anchor: ordinary marginal rate (through the same
    // deduction stack and benefit taxation the tax math uses) + the subsidy drag (through the
    // same sliding scale the overlay prices with). count65 at the anchor from the household's own ages, and the
    // anchor's CALENDAR year from the SAME yearsIn clock (council 2026-07-09 C4 — the senior
    // bonus windows out of the stack past 2028, and the readout must age exactly with the
    // engine's own year, single-producer contract).
    const yearsIn = anchor.yearsFromNow - 1 // the series clock: k = END of sim-year k−1
    const count65 = draft.people.filter(
      (p) => p.currentAge !== undefined && p.currentAge + yearsIn >= 65,
    ).length
    const anchorCalendarYear = draft.startCalendarYear + yearsIn
    // The yearly yield build's KTD13: the anchor year's AGI is its own median where tax-free interest rode (the Medicare
    // income then holds that interest, which is not AGI), else the Medicare income median, which IS the AGI there.
    const agi = anchor.agiP50 ?? anchor.irmaaMagiP50
    // The federal tax on the converted dollar — the bracket times the taxable dollars it adds, the
    // Social Security it pulls into tax included (the register's Tier 0 "The health sheet's
    // conversion tile prices the federal tax at the bare bracket rate — …"), plus the 3.8% surtax
    // those AGI dollars add where the income past the line is the smaller side (the surtax build's U4).
    const marginal = federalConversionMarginal({
      filing: draft.filing,
      calendarYear: anchorCalendarYear,
      count65,
      agi,
      ssBenefit: anchor.ssBenefitP50,
      investmentIncome: anchor.investmentIncomeP50 ?? 0,
      taxFreeInterest: anchor.taxFreeInterestP50 ?? 0,
      itemized: anchor.itemizedP50,
      priceShift: priceFrameOf(draft),
    })
    // The benchmark's price in the anchor's own year, from the builder the run's price list comes from (today's quote read
    // low for a later year: no ageing, and since the finish plan's step 8 no premium growth either).
    // Where someone has another plan the quote is not for everyone, and the run holds the benchmark at the marketplace
    // premium (`healthcareStreams.composeCover`), so the run's own list is read instead.
    const slcspAnnual =
      otherCover !== undefined ? (otherCover.slcsp[yearsIn] ?? 0) : marketplacePriceByYear(
        marketplaceFigures(draft).slcsp ?? 0,
        draft.people.flatMap((p) => (p.currentAge !== undefined ? [p.currentAge] : [])),
        draft.startCalendarYear,
        yearsIn + 1,
        // Someone who turns 65 in the plan's first year is in the quote where the run prices their months: their part leaves with them.
        draft.people.flatMap((p, i) => (p.currentAge !== undefined ? [pricedAt65(draft, i) ? p.birthMonth : undefined] : [])),
      )[yearsIn] ?? 0
    // The drag term exists only while the credit is genuinely alive at the anchor: past the
    // cliff the PTC is already 0, but `slidingScalePtc` is deliberately CLIFF-REMOVED (the
    // solver owns the branch), so an over-cliff anchor would otherwise report a phantom
    // smooth drag (~10¢) the household cannot actually lose twice (ultramode 2026-07-03 —
    // conservative-direction, but an overstated teaching figure is still an overstatement).
    const creditAlive = cliff === null || anchor.acaMagiP50 <= cliff
    const drag =
      slcspAnnual > 0 && creditAlive
        ? subsidyLossPerDollar(anchor.acaMagiP50, slcspAnnual, fplDollar, table)
        : 0
    // The state tax on the converted dollar ("the tax on it" is federal AND state where the run
    // prices a state — the register's Tier 0 "The health sheet's "about 22¢ all told" leaves out the
    // North Carolina tax the run itself charges"): the same anchor calendar year, the same yearsIn
    // age clock, the same AGI the federal term reads. An unpriced household adds a literal 0, so
    // its figure is byte-identical to the federal-only figure it always read.
    const anchorAges = draft.people.map((p) => (p.currentAge === undefined ? undefined : p.currentAge + yearsIn))
    const stateMarginal = stateConversionMarginal({
      state: pricedState,
      filing: draft.filing,
      calendarYear: anchorCalendarYear,
      agi,
      minLivingAge:
        anchorAges.length > 0 && anchorAges.every((a) => a !== undefined)
          ? Math.min(...anchorAges)
          : Number.NEGATIVE_INFINITY,
      priceShift: priceFrameOf(draft),
      items: anchor.itemizedP50,
    })
    const cents = Math.round((marginal + drag + stateMarginal) * 100)

    // The discount fact: the income-vs-cutoff context first (it defines the line the odds
    // sentence leans on), the over-cliff odds folded in as its second sentence when quotable.
    // The income and the limit are the anchor year's own, named by year; the printed room is the printed limit less the
    // printed income, so the reader's subtraction matches it (the Tier 1 *Health Care quotes one year's line…*,
    // b9-cloud-23). The branch still reads the unrounded gap.
    const headroom = cliff !== null ? cliff - anchor.acaMagiP50 : 0
    const shownGap = cliff !== null ? roundDollar(cliff) - roundDollar(anchor.acaMagiP50) : 0
    const laterLimit = cliff !== null ? laterLimitLine(readout, anchor, cliff, draft.startCalendarYear, draft.enhancedSubsidies, priceFrameOf(draft), draft.people.length) : undefined
    if (cliff !== null && headroom > 0) {
      facts.push({
        id: 'discount',
        eyebrow: copy.healthFactDiscount,
        figure: slots.healthFigRoom(formatDollar(shownGap)),
        lines: [
          slots.shadowRateHeadroom(
            anchorCalendarYear,
            formatDollar(anchor.acaMagiP50),
            formatDollar(cliff),
            formatDollar(shownGap),
          ),
          ...(cliffLine !== undefined ? [cliffLine] : []),
          ...(laterLimit !== undefined ? [laterLimit] : []),
        ],
      })
    } else if (cliff !== null && headroom < 0) {
      // PAST the line on the middle path (the U6 card's M3): the household's own marketplace-years income and how far past
      // the line it sits, in the under-the-line twin's shape — before this the page's only income figure was the Medicare
      // years' lower one, which read as room under the line — then the odds line, its referent now in place.
      facts.push({
        id: 'discount',
        eyebrow: copy.healthFactDiscount,
        figure: slots.healthFigPast(formatDollar(-shownGap)),
        lines: [
          slots.shadowRateOverLine(anchorCalendarYear, formatDollar(anchor.acaMagiP50), formatDollar(cliff), formatDollar(-shownGap)),
          ...(cliffLine !== undefined ? [cliffLine] : []),
          ...(laterLimit !== undefined ? [laterLimit] : []),
        ],
      })
    } else if (cliff !== null && worstOfTen >= 1) {
      // AT the line to the dollar (no room, not past): the odds truth alone, and no headroom sentence precedes it in this
      // branch, so the cutoff dollar rides INLINE (audit 2026-07-03: the shared odds line borrowed a referent from a
      // sentence that never renders here).
      facts.push({
        id: 'discount',
        eyebrow: copy.healthFactDiscount,
        lines: [slots.acaCostCliffOverCliff(worstOfTen, formatDollar(cliff)), ...(laterLimit !== undefined ? [laterLimit] : [])],
      })
    }

    // The per-dollar reading: past the line the next converted dollar costs the tax alone (no discount left to lose); under
    // it, the tax plus the discount the dollar burns (the drag is right inside the room). Where the plan converts in a
    // marketplace year past the line, or the anchor is past it, the second run's block replaces it, its measured sum in
    // every arm ({@link conversionBlockFact}): the anchor's per-dollar figure is the anchor year's own, never a price on the
    // plan's other years (the U8 review's round 2: an anchor under the line read its 12¢ over later years the run measured
    // at 22¢).
    const perDollar: HealthFact = past
      ? { id: 'conversion', eyebrow: copy.healthFactConversion, figure: slots.healthFigCents(cents), lines: [slots.shadowRateTaxOnly(cents)] }
      : { id: 'conversion', eyebrow: copy.healthFactConversion, figure: slots.healthFigCents(cents), lines: [slots.shadowRateLine(cents)] }
    const blockOwed = cliff !== null && conversionCounterYears(readout, draft.enhancedSubsidies, draft.startCalendarYear, priceFrameOf(draft), draft.people.length) !== null
    facts.push(
      marketplaceLine !== undefined && (marketplaceLine.others !== true || (!blockOwed && marketplaceLine.years?.length !== 0))
        ? marketplaceLineFact(readout, marketplaceLine, draft.startCalendarYear, draft.enhancedSubsidies, priceFrameOf(draft), draft.people.length)
        : blockOwed
        ? conversionBlockFact(
            readout.byYear,
            marketplaceConversionYears(readout),
            counter,
            (y) => sheetCliff(draft.enhancedSubsidies, readoutCalendarYear(draft.startCalendarYear, y), priceFrameOf(draft), draft.people.length).cliff!,
            (y) => readoutCalendarYear(draft.startCalendarYear, y),
          )
        : perDollar,
    )
  }

  // The mixed years' card, after the marketplace cards it belongs with (council wf_cab79ec0-d53, 2026-12-07).
  const mixed = mixedFact(mixedYears(readout, draft.enhancedSubsidies, draft.startCalendarYear, priceFrameOf(draft), draft.people.length), draft.forOne !== undefined)
  if (mixed !== null) facts.push(mixed.fact)

  const medicare = medicareAnchor(readout)
  if (medicare !== null) {
    // The "before the next step" anchor (cold-read 2026-07-03): base + any surcharge the
    // middle path already pays — the wire's split (council Q3) rendered at last.
    const totalNow = medicare.medicareBaseP50 + medicare.irmaaSurchargeP50
    const nowF = formatDollar(totalNow)
    // The ERA year (council 2026-09-13, 8/10): the first quotable year EVERYONE is enrolled. Three
    // arms, the anchor above UNMOVED in all of them —
    //  · DEGENERATE (the era IS the anchor — every all-65+ household, every one-person household, and
    //    a pre-65 couple who reach 65 the same calendar year, `healthss`): the one-figure composition,
    //    its extras spoken by the no-era arm's singular carve-out (2026-10-15 — one law for every arm:
    //    the healthss walk read the bare "~$5,200" as the couple's whole Medicare bill). The era IS
    //    the anchor is the ONLY degenerate case: the council's "equal rounded totals" collapse was a confirmed
    //    BLOCKER (review 2026-09-13 late) — one enrollee + a look-back surcharge (2,700 + 3,100)
    //    collides at the $100 grain with two at base (5,800), and the collapse then spoke the
    //    ANCHOR's surcharge under the multi-year frame — a surcharge the era years never pay. Two
    //    frames that share one figure are still two frames; the era arm binds them by frame. For two
    //    or more the card is DATED and "start at" under the both-on-it eyebrow, with his trend clause
    //    on an unsurcharged first year (2026-10-15/16, b9-toronto3 — the healthss walk's other read:
    //    the undated frame quoted the era's cheapest year as every year); the 2026-09-13 council's
    //    "today's slots byte-identical" clause for this arm predates a door-bearing degenerate seed
    //    and now binds only the one-person form.
    //  · ERA (a later year): the LOUD figure is the era's total; the one-enrollee on-ramp years are
    //    quoted SECOND with their span; the surcharge AND the extras each bound per QUOTED year —
    //    by FRAME, with the figure re-quoted — never one predicate spanning both years;
    //  · NO ERA (never reached inside the quotable window): the on-ramp figure with its frame
    //    stated and the era NOT invented — ONE figure, so its extras line is the singular form.
    // The extras carve-out is spoken, never folded (provenance-mixed — a typical placeholder is
    // "not an actual bill"). The figure is base + the wire's `irmaaSurchargeP50` — the COMBINED
    // Part B + Part D IRMAA — so the noun is "Part B premiums and any income surcharge" and the
    // carve-out names the drug and supplement PLANS themselves (what the figure leaves out).
    const era = medicareEraYear(readout, draft.people.length)
    // When each starts: the year the engine first bills it, which a birth month can make a part year.
    const startsIn = medicareFrom(readout, 1, medicare).yearsFromNow - 1
    const bothFrom = medicareFrom(readout, draft.people.length, era ?? medicare).yearsFromNow - 1
    // The anchor year already pays an income surcharge on the middle path (the one-figure arms' split line).
    const surcharged = roundDollar(medicare.irmaaSurchargeP50) > 0
    // His trend clause on the ONE-figure cards (2026-10-16): a lone "start at" read as WHEN, not as a rise.
    // Never on a surcharged first year — a look-back surcharge can make that year the DEAREST (a big
    // conversion at 63–64 bills at 65), where "keep rising" would point the wrong way (review wf_0f6a7da2-fb1).
    const oneFigureTrend: readonly string[] = surcharged ? [] : [copy.irmaaStepTrendNoteOne]
    // "You told B9 those would cost nothing … the lines below add none" holds only when EVERY person's
    // priced extras are $0 — read off the producer itself (`resolveMedicareExtrasMonthly`, the vector `buildParams`
    // prices and the per-person lines below print). A $0 median beside anyone priced above $0 (the later enrollee on
    // a wide-gap no-era card, a tiny entry) takes the pointer twin, which claims no amount — never "add none".
    const extrasMonthly = resolveMedicareExtrasMonthly(draft)
    const extrasAllNone = extrasMonthly.every((m) => m === 0)
    // An entry under the $100 grain (below ~$4 a month): a year that rounds to $0 beside it is not "nothing".
    const extrasTinyEntry = extrasMonthly.some((m) => m > 0 && roundDollar(m * 12) === 0)
    const extrasNoneOne = extrasAllNone ? copy.irmaaStepExtrasNoneOne : copy.medicareExtrasPointerOne
    if (era === medicare && draft.forOne !== undefined) {
      // The one of a couple who is left: the couple's one-figure card, dated the same way, with one person on it.
      facts.push({
        id: 'medicare',
        eyebrow: copy.healthFactMedicare,
        figure: slots.healthFigPerYear(nowF),
        lines: [
          copy.irmaaStepStory,
          slots.healthMedicareStartYours(nowF, startsIn - sincePlanBuilt, draft.startCalendarYear + startsIn),
          surcharged ? slots.irmaaStepSurchargeOf(nowF, formatDollar(medicare.irmaaSurchargeP50)) : copy.irmaaStepOnRampBase,
          ...(surcharged ? [] : [copy.healthTrendNoteYours]),
          roundDollar(medicare.medicareExtrasP50) > 0
            ? slots.healthExtrasAddYours(formatDollar(medicare.medicareExtrasP50))
            : extrasAllNone
              ? copy.healthExtrasNoneYours
              : copy.healthExtrasPointerYours,
        ],
      })
    } else if (era === medicare) {
      // ONE figure on this card — the singular carve-out, the no-era arm's own law.
      const extrasLine =
        roundDollar(medicare.medicareExtrasP50) > 0
          ? slots.irmaaStepExtrasAddOne(formatDollar(medicare.medicareExtrasP50))
          : extrasNoneOne
      if (draft.people.length >= 2) {
        // Two or more, all enrolled from the first billed year: the figure is the two-of-you era's FIRST
        // year, and on an unsurcharged first year the run's real Part B escalator makes that the era's
        // CHEAPEST (`healthss`: ~$5,200 in 2029 rising to ~$7,700 by 2047, today's dollars — the
        // register's Tier 0 *The one-figure Medicare card quotes the cheapest Medicare year as every
        // year…*). So the card speaks the era arm's own ruled frame — dated, "start at" (the 2026-09-13
        // council's trend carrier) — under the eyebrow that agrees with it, the split on the no-era arm's
        // single-year lines, and his trend clause (`oneFigureTrend`). The figure itself never moves.
        facts.push({
          id: 'medicare',
          eyebrow: copy.healthFactMedicareBoth,
          figure: slots.healthFigPerYear(nowF),
          lines: [
            copy.irmaaStepStory,
            slots.irmaaStepEraStart(nowF, bothFrom - sincePlanBuilt, draft.startCalendarYear + bothFrom),
            surcharged ? slots.irmaaStepSurchargeOf(nowF, formatDollar(medicare.irmaaSurchargeP50)) : copy.irmaaStepOnRampBase,
            ...oneFigureTrend,
            extrasLine,
          ],
        })
      } else {
        // One person — never minted by the intake (`people: [{}, {}]` at birth), so the pre-build sentence
        // stands: "while you're both on Medicare" would be false, and dated one-person words were never ruled.
        facts.push({
          id: 'medicare',
          eyebrow: copy.healthFactMedicare,
          figure: slots.healthFigPerYear(nowF),
          lines: [
            copy.irmaaStepStory,
            surcharged ? slots.irmaaStepNowSurcharged(nowF, formatDollar(medicare.irmaaSurchargeP50)) : slots.irmaaStepNowBase(nowF),
            extrasLine,
          ],
        })
      }
    } else if (era !== null) {
      const eraF = formatDollar(era.medicareBaseP50 + era.irmaaSurchargeP50)
      const nowSurcharged = roundDollar(medicare.irmaaSurchargeP50) > 0
      const eraSurcharged = roundDollar(era.irmaaSurchargeP50) > 0
      const surchargeLine =
        nowSurcharged && eraSurcharged
          ? slots.irmaaStepSurchargeBoth(nowF, formatDollar(medicare.irmaaSurchargeP50), eraF, formatDollar(era.irmaaSurchargeP50))
          : nowSurcharged
            ? slots.irmaaStepSurchargeOnRampOnly(nowF, formatDollar(medicare.irmaaSurchargeP50), eraF)
            : eraSurcharged
              ? slots.irmaaStepSurchargeEraOnly(eraF, formatDollar(era.irmaaSurchargeP50), nowF)
              : copy.irmaaStepBothBase
      // The extras per QUOTED year (the engine charges them per enrolled person, so the on-ramp's
      // median is about half the era's): one figure when the years agree at the $100 grain, two
      // when they differ, the "nothing while only one of you is" arm when the on-ramp prices none.
      const eraExtras = roundDollar(era.medicareExtrasP50)
      const nowExtras = roundDollar(medicare.medicareExtrasP50)
      const extrasLine =
        eraExtras === 0 && nowExtras === 0
          ? extrasAllNone
            ? copy.irmaaStepExtrasNone
            : copy.medicareExtrasPointer
          : eraExtras === nowExtras
            ? slots.irmaaStepExtrasAdd(formatDollar(era.medicareExtrasP50))
            : nowExtras === 0
              ? extrasTinyEntry
                ? copy.medicareExtrasPointer
                : slots.irmaaStepExtrasAddEraOnly(formatDollar(era.medicareExtrasP50))
              : slots.irmaaStepExtrasAddBoth(formatDollar(era.medicareExtrasP50), formatDollar(medicare.medicareExtrasP50))
      facts.push({
        id: 'medicare',
        // The hero's frame (council wf_9921d7e3-55b): the eyebrow names the enrollment state the loud
        // figure prices — the era arm's figure is the years BOTH are on it. The eyebrow is the visible
        // caption AND the section's accessible name, so the frame reaches both channels at zero height.
        eyebrow: copy.healthFactMedicareBoth,
        figure: slots.healthFigPerYear(eraF),
        // Both eras are DATED with the wire's own `yearsFromNow` (the Caddie read 2026-09-14: an
        // undated "first 21 years" was read from today, putting the on-ramp figure over the ACA
        // years) — the era's distance on its line, the anchor's distance as the on-ramp's origin.
        lines: [
          copy.irmaaStepStory,
          // Each distance pairs with the CALENDAR year under the C4 single-producer clock (row k = the END of
          // sim-year k−1 ⇒ calendar start + k − 1 — the same `yearsIn` the step card dates its anchor by) and
          // counts from TODAY via the plan clock (Briggsy's 2026-09-24 eye: "seven years out — from what?").
          slots.irmaaStepEraStart(eraF, bothFrom - sincePlanBuilt, draft.startCalendarYear + bothFrom),
          slots.irmaaStepOnRampSpan(bothFrom - startsIn, nowF, startsIn - sincePlanBuilt, draft.startCalendarYear + startsIn),
          // The ONE basis clause (his 2026-09-24 ruling): why this pair scales by the trend while the extras
          // pair below doubles — after the on-ramp line so both figures are in view; the no-era arm has one
          // figure and no ratio to explain.
          copy.irmaaStepEraTrendNote,
          surchargeLine,
          extrasLine,
        ],
      })
    } else {
      facts.push({
        id: 'medicare',
        // The no-era arm's figure prices the years ONE of you is on it — its eyebrow says so.
        eyebrow: copy.healthFactMedicareOne,
        figure: slots.healthFigPerYear(nowF),
        lines: [
          copy.irmaaStepStory,
          slots.irmaaStepOnRampOpen(nowF),
          surcharged ? slots.irmaaStepSurchargeOf(nowF, formatDollar(medicare.irmaaSurchargeP50)) : copy.irmaaStepOnRampBase,
          ...oneFigureTrend,
          // ONE figure on this card — the singular carve-out (review 2026-09-13 late).
          roundDollar(medicare.medicareExtrasP50) > 0
            ? slots.irmaaStepExtrasAddOne(formatDollar(medicare.medicareExtrasP50))
            : extrasNoneOne,
          copy.irmaaStepNoEraYear,
        ],
      })
    }
    // THE PRINTED YEAR (council wf_5bb94d33-81d, 2026-12-07, 8/10; the register's Tier 0 *The step card's headroom is
    // measured on the anchor year's OWN income…*): the first income year a Medicare bill judges that the plan can still
    // change — the anchor's year less the look-back (the income its bill reads, `taxOverlay.medicareChargeForYear`'s
    // `magiForBill`), never before the plan's first year (a year already past is the household's entered figure, nothing to
    // decide). On every all-65+ household that is the anchor's own row; before Medicare it is the year the first bill looks
    // back to (`healthnc`: 2028 for the 2030 bill). That row's OWN median income, since "B9 expects … that year" speaks
    // of the futures living that year (insight 141; on the spine it is the very figure the bill reads, the seed gate's pin). The look-back
    // is the constant's, never a hand 2. A printed row the readout does not carry, or a thin one, omits the card: never the
    // anchor's frame in its place. THE VIEW'S CLOCK (the register's Tier 0 *The Medicare step card dates its years on the
    // plan clock…*, b9-cloud-27): "never before" counts from TODAY, not the plan's first year — on a plan reopened later
    // (`sincePlanBuilt`, the premium card's own clock above) a year already lived is no longer one the plan can change, so
    // the card prints this year's income at the earliest, and the bill it meets (`healthnc` reopened in 2029: 2029's income,
    // the 2031 bill). THE FIRST BILL, a part year's or not: the first BILLED year, never the first whole one the premium card
    // quotes (a birth month can split them), since the income two years before it is already being judged.
    const lookback = irmaa.value.magiLookbackYears
    const firstBilledYear = draft.startCalendarYear + startsIn
    const incomeYear = Math.max(firstBilledYear - lookback, draft.startCalendarYear + Math.max(0, sincePlanBuilt))
    const printed = quotableYears(readout).find((y) => readoutCalendarYear(draft.startCalendarYear, y) === incomeYear)
    // THE PRICE FRAME (2026-09-26): the printed row's MAGI is a FLOW earned during sim-year k − 1 (insight 134 — the era
    // lines above use the same clock), so it meets the lines compared for that calendar year: the step it quotes is the
    // real-dollar line THAT year's income will meet. The crossing is PRICED in the same frame: the bill that MAGI meets
    // (the schedule's own MAGI year + its look-back), at the scales the engine bills it at.
    const stepSchedule = irmaaScheduleAsCompared(irmaa.value, incomeYear, priceFrameOf(draft))
    const step = printed === undefined ? null : nextIrmaaStep(printed.irmaaMagiP50, draft.filing, stepSchedule, irmaaBillScalesFor(stepSchedule))
    if (printed !== undefined && step !== null) {
      const stepBillYear = stepSchedule.comparedAtMagiYear + stepSchedule.magiLookbackYears
      // The household's OWN number for the step ("just tell them"): the enrolled count read OFF THE WIRE
      // (`medicareEnrolledP50` — living ∩ enrolled, onset-aware; the age proxy that lived here re-derived the engine's
      // predicate and drifted from it, council 2026-09-13) at the BILL the crossing is priced on (insight 099: every term
      // in that bill's frame), never a flat ×2 — one enrolled leads with the per-person figure on the each-of-you arm, whose
      // hero wears its unit and whose sentence ALSO quotes the two-of-you figure under the era the premium card just
      // established (the Caddie read 2026-09-14: a reader binding the step to "while you're both on it" halved it). A bill
      // row the readout does not carry reads the each-of-you arm, which quotes both. Both figures are formatted ONCE from
      // the unrounded product — 2 × the rounded '1,100' would read $2,200, $100 under the tier's real ×2.
      const billRow = readout.byYear.find((y) => readoutCalendarYear(draft.startCalendarYear, y) === stepBillYear)
      const bothEnrolled = billRow !== undefined && billRow.medicareEnrolledP50 >= 2
      const perPersonYear = step.surchargeDeltaMonthlyPerPerson * 12
      const addEach = formatDollar(perPersonYear)
      const addBoth = formatDollar(perPersonYear * 2)
      // A bill whose year someone's Medicare starts partway through is priced over its own months, off the wire, and said as
      // that year's: twelve a person would name a sum no bill charges.
      const billMonths = billRow?.partYear === true ? Math.round(billRow.medicareMonthsP50 ?? 0) : 0
      const partBill = billMonths > 0 ? { year: stepBillYear, addFormatted: formatDollar(step.surchargeDeltaMonthlyPerPerson * billMonths), months: billMonths, bothEnrolled } : null
      // The bill's sentence (the council's words, flagged for Briggsy): only where the printed year comes before the first
      // Medicare year, so the year reads as the one that bill looks back to; null on every all-65+ household.
      const billSentenceYear = incomeYear < firstBilledYear ? stepBillYear : null
      // The room above is the printed year's; a LATER bill (after the first Medicare year's) the middle path already pays a
      // surcharge on (a home sale's gain, a large withdrawal) would leave "under it" standing over a cost the answer counts
      // (U11's Caddie pre-walk, 2026-11-28: `homesale`'s 2030 gain bills ~$16,900 in 2032 under "roughly ~$138,800 under
      // it"). Name the first such bill, the income year it looks back to, and how many later years pay one too. Kept after
      // the ANCHOR, not the printed year's bill (the council's Hawk veto): a 2027 bill judged on income entered for 2025 is
      // named on no other line of the sheet.
      // Where a part year comes before the anchor, the premium card quotes no figure for it, so its bill is one of them too,
      // and so is the anchor's.
      const surchargedFrom = startsIn < medicare.yearsFromNow - 1 ? startsIn + 1 : medicare.yearsFromNow + 1
      const laterSurcharged = quotableYears(readout).filter((y) => y.yearsFromNow >= surchargedFrom && roundDollar(y.irmaaSurchargeP50) > 0)
      const firstLater = laterSurcharged[0]
      const laterBillYear = firstLater === undefined ? 0 : readoutCalendarYear(draft.startCalendarYear, firstLater)
      const laterIncomeYear = laterBillYear - lookback
      // The income the bill looks back to, quoted beside the step's line above (rule 1: both ends of the gap), credited to
      // whoever set it: the plan's row inside the plan; before it, the figure the household entered for the look-back (the
      // engine bills sim-year t < look-back on `irmaaMagiSeed[t]`); a row the readout doesn't carry is named without one.
      const laterIncomeRow = firstLater === undefined ? undefined : readout.byYear.find((y) => readoutCalendarYear(draft.startCalendarYear, y) === laterIncomeYear)
      const enteredSeed = firstLater === undefined || laterIncomeYear >= draft.startCalendarYear ? undefined : draft.health.irmaaMagiSeed?.[firstLater.yearsFromNow - 1]
      const laterIncome =
        laterIncomeRow !== undefined
          ? { formatted: formatDollar(laterIncomeRow.irmaaMagiP50), entered: false }
          : enteredSeed !== undefined
            ? { formatted: Math.round(enteredSeed).toLocaleString('en-US'), entered: true }
            : null
      // THE LIMIT COMES FIRST (council wf_cab79ec0-d53, 2026-12-07, 8/10, the Honesty Hawk's veto honored): keyed on the
      // PRINTED row and its year, never the anchor's. Where most futures still price marketplace cover that year under a
      // live limit below the step, the room under the surcharge line is withheld (`healthnc` 2030 printed ~$165,700 there
      // while the limit left ~$16,900). No Medicare condition: the printed year can come before anyone's Medicare. Read off
      // the wire (insight 132).
      // Rules with NO limit (the bigger discount's, `cliff` null) in that same marketplace year withhold the room too (the
      // step-card Caddie card, b9-cloud-28, ⚑ HOLDS, measured): no cliff, but every added dollar still costs discount, and
      // `healthnc`'s 2028 "roughly ~$146,100 under it" read as room to convert to five of six seats, while converting it
      // loses the year's whole discount and overshoots the line. The marketplace leads instead (`irmaaStepNextDiscountShrinks`).
      const marketplaceYear = printed.acaPricedFraction >= 0.5
      const limitFirst = marketplaceYear ? sheetCliff(draft.enhancedSubsidies, incomeYear, priceFrameOf(draft), draft.people.length).cliff : null
      const past = printed.overCliffFraction >= 0.5 ? Math.round(printed.overCliffFraction * 10) : null
      const roomUnder = formatDollar(roundDollar(step.threshold) - roundDollar(printed.irmaaMagiP50))
      const forOne = draft.forOne !== undefined
      const stepLine = forOne
        ? limitFirst !== null && limitFirst < step.threshold
          ? slots.healthStepLimitFirstYours(incomeYear, formatDollar(limitFirst), past, mixed?.printedYear === incomeYear, formatDollar(step.threshold), addEach, billSentenceYear, partBill)
          : marketplaceYear && limitFirst === null
            ? slots.healthStepDiscountShrinksYours(incomeYear, formatDollar(step.threshold), addEach, billSentenceYear, partBill)
            : slots.healthStepNextYours(incomeYear, formatDollar(step.threshold), formatDollar(printed.irmaaMagiP50), roomUnder, addEach, billSentenceYear, partBill)
        : limitFirst !== null && limitFirst < step.threshold
          ? slots.irmaaStepNextLimitFirst(
              incomeYear,
              formatDollar(limitFirst),
              past,
              mixed?.printedYear === incomeYear && (mixed.part ? 'part' : true),
              formatDollar(step.threshold),
              addEach,
              addBoth,
              bothEnrolled,
              billSentenceYear,
              partBill,
            )
          : marketplaceYear && limitFirst === null
            ? slots.irmaaStepNextDiscountShrinks(incomeYear, formatDollar(step.threshold), addEach, addBoth, bothEnrolled, billSentenceYear, partBill)
            : slots.irmaaStepNext(
                incomeYear,
                formatDollar(step.threshold),
                formatDollar(printed.irmaaMagiP50),
                roomUnder,
                addEach,
                addBoth,
                bothEnrolled,
                billSentenceYear,
                partBill,
              )
      facts.push({
        id: 'step',
        eyebrow: copy.healthFactStep,
        figure: partBill !== null ? slots.healthFigStepAddIn(partBill.addFormatted, partBill.year) : forOne ? slots.healthFigStepAdd(addEach) : bothEnrolled ? slots.healthFigStepAdd(addBoth) : slots.healthFigStepAddEach(addEach),
        lines: [
          stepLine,
          ...(firstLater === undefined
            ? []
            : [slots.irmaaStepCrossedLater(laterIncomeYear, laterIncome, laterBillYear, formatDollar(firstLater.irmaaSurchargeP50), laterSurcharged.length - 1)]),
        ],
      })
    }
  }

  return { statusLine, facts }
}

/** The facts whose reading is the room to a line, or the word that a year is over one (the yearly yield build's KTD11):
 *  the marketplace fact, in both its arms (the room under the cliff, `healthFigRoom` and `shadowRateHeadroom`; the
 *  over-cliff reading, `acaCostCliffOverCliff`), and the Medicare step card (`irmaaStep*`). */
const ESTIMATE_FACTS: ReadonlySet<HealthFact['id']> = new Set(['discount', 'mixed', 'step'])

/** The sheet with the yield's source lines on each fact that measures the room to a line, where the household holds
 *  entered brokerage money (`yieldEstimateFlags`: the estimate's line, or, since the U6 fix round's M10, the saved forms'
 *  line); none where there is none. Every other fact, and the status line, unchanged. */
export function withYieldEstimate(view: HealthSheetView, flags: readonly YieldEstimateFlag[]): HealthSheetView {
  if (flags.length === 0) return view
  return { ...view, facts: view.facts.map((f) => (ESTIMATE_FACTS.has(f.id) ? { ...f, estimate: flags } : f)) }
}

/**
 * Should the verdict surfaces wear the priced-Medicare disclosure — the AFFIRMATION that base Part
 * B + the income surcharge are COUNTED in the answer, on top of the spending, TOGETHER with the narrowed residual of what still
 * isn't (copy `verdictMedicarePriced` + `verdictMedicareResidual`; the Roth lever's own
 * `rothMedicareResidualNote`)? True exactly when the run PRICED Medicare and the household reaches
 * no Healthcare door.
 *
 * THE INPUTS ARE PRICING FACTS, NEVER AGES — this is the insight-080 fix, and it is STRUCTURAL. The
 * predecessor (`medicareUnpriced`) keyed the disclosure off ages: every member a known 65+. At write
 * time that equalled the pricing-complement because the intake gate (which needs a pre-65 member) was
 * the ONLY producer of `healthcareEnabled`. Then `dateSearch.ts:229` became a SECOND producer — it
 * forces `healthcareEnabled: true` on every date candidate — and the age predicate silently lied: a
 * still-working all-65+ household read "Medicare not priced" over numbers Medicare had already moved.
 * Keying the disclosure off the RUN's own pricing decision closes that by construction, and this
 * signature has no `people[]` parameter, so no age can reach it to re-open the equivalence (the
 * age-mutation witness is type-level: there is no age to mutate). The caller supplies the decision
 * READ OFF THE BUILT PARAMS, never re-derived from the builder's inputs:
 * `medicarePriced = isDateRoute || spineMedicarePriced` — where `spineMedicarePriced` returns
 * `buildSpineParams(d)?.overlay?.healthcareEnabled === true`. (The first shipped caller re-derived
 * via the age predicate `medicareOnlyPriced` and diverged from the run at buildOverlay's degenerate
 * early-return — the SS-only $0-portfolio household built NO overlay yet read "priced"; the
 * ultramode fold 2026-07-10 closed it. A producer's output is the only non-drifting source.)
 *
 * On the verdict surfaces the residual is WITHHELD for a household that reaches the health door; since Act 6 · RC10
 * Retirement → Health Care prints the affirmation and the residual together for every household it charts
 * (`healthCareView.ts`'s footnotes), the residual's held-flat sentence standing for the old sheet's own held-flat line.
 * The two lines SHIP TOGETHER — the affirmative alone would imply ALL of Medicare is priced, a fresh optimistic lie.
 */
export function showMedicarePricedNote(run: {
  readonly medicarePriced: boolean
  readonly reachesHealthDoor: boolean
}): boolean {
  return run.medicarePriced && !run.reachesHealthDoor
}

/** One person's extras disclosure input (the ask-for-Medicare-extras unit): the BUILT funded
 *  monthly dollar (the params builder's output — insight 081) + the draft-side provenance.
 *  Mirrors `intakeMap.MedicareExtrasPersonView` structurally (kept structural here so this
 *  pure chrome module needs no intake import). */
export interface MedicareExtrasDisclosurePerson {
  readonly monthly: number
  readonly provenance: 'entered' | 'affirmed-zero' | 'typical'
  /** The person's display label — their name, or the You/Your-spouse fallback. */
  readonly who: string
}

/** The HERO's on-typical appendix (F5, population A — the non-door household): the
 *  bi-directional per-person disclosure, appended INSIDE the residual paragraph (same
 *  block — the tallest composite frame gains no new row). `undefined` when nobody is
 *  on-typical: an entered/affirmed household needs no typical caveat. BOTH-on-typical
 *  collapses to one sentence (the triple-note anaphora lesson, U13). */
export function composeMedicareExtrasTypicalNote(
  view: readonly MedicareExtrasDisclosurePerson[] | null,
): string | undefined {
  if (view === null) return undefined
  const typicals = view.filter((p) => p.provenance === 'typical')
  if (typicals.length === 0) return undefined
  const fig = formatMonthlyDollar(typicals[0]!.monthly)
  if (typicals.length >= 2) return slots.medicareExtrasTypicalBoth(fig)
  return slots.medicareExtrasTypicalOne(typicals[0]!.who, fig)
}

/** The DOOR SHEET's extras block (F5, population B — the household whose verdict residual is
 *  structurally withheld by {@link showMedicarePricedNote}; also the spine door household):
 *  per-person provenance lines, deliberately INDEPENDENT of the wire readout (the date route's
 *  sheet composes with `readout === undefined`, so a wire-fact home would silently vanish for
 *  exactly the population the F5 floor protects). NULL when the run prices no Medicare-bearing
 *  overlay — no claim is made. Its own legible lines — never folded into the six-item
 *  omissions run-on. */
export function composeMedicareExtrasLines(
  view: readonly MedicareExtrasDisclosurePerson[] | null,
): readonly string[] | null {
  if (view === null) return null
  return view.map((p) =>
    p.provenance === 'entered'
      ? slots.medicareExtrasFactEntered(p.who, formatMonthlyDollar(p.monthly))
      : p.provenance === 'affirmed-zero'
        ? slots.medicareExtrasFactNone(p.who)
        : slots.medicareExtrasFactTypical(p.who, formatMonthlyDollar(p.monthly)),
  )
}

// ---------------------------------------------------------------------------
// Gap 6's U7 (KTD13, AE6): the conversion tile on a plan that fills to the marketplace limit.
// ---------------------------------------------------------------------------

/** Every stretch of the plan fills to the marketplace discount's income limit (gap 6's KTD13): the conversion tile's own
 *  arm. A list that also holds another stretch takes it only where no conversion takes a marketplace year past the limit:
 *  such a year's cost is the second run's to price. */
const fillsOnlyToMarketplaceLimit = (plan: RothConversionPlan | undefined): boolean =>
  plan !== undefined && rothStretches(plan).every((s) => isRothLinePlan(s) && s.line === MARKETPLACE_LIMIT_LINE)

/** A plan that fills to the marketplace limit, as the conversion tile prices it (gap 6's KTD13). The page's host reads
 *  it from the plan's own run ({@link marketplaceLineFillFor}). */
export interface MarketplaceLineFill {
  /** The plan's words where it is a list of stretches: each stretch that fills to the limit, in its own years. Absent: one
   *  stretch, said from the fields below. */
  readonly echo?: string
  /** The plan also holds a stretch that converts another way. The tile prices the limit's stretches alone, and says so. */
  readonly others?: true
  /** The calendar years the plan fills to the limit (`rothLinePlan.lineFillYears`, KTD11's one helper over the committed
   *  rows: the years it converts in), `null` where those rows are not in hand (and the plan's own run has the limit in some year), `[]` where no
   *  year of the plan has the limit. */
  readonly years: readonly number[] | null
  /** The years that have the limit but convert nothing (`rothLinePlan.lineYears`' `none`, gap 6's U11), named as such in
   *  the echo; absent read as none. */
  readonly none?: readonly number[]
  /** Why the plan's window runs past the limit's years (`rothLinePlan.lineAbsentRuns`), said in the echo; absent read as
   *  none. */
  readonly absent?: readonly LineAbsentRun[]
  /** The run's own full marketplace premium by sim year, before any discount (the built `overlay.enrolledPremium`, the
   *  figure the engine discounts, the same in every future), so a year's whole discount is this less the middle future's
   *  net premium. */
  readonly fullPremium: readonly number[]
  /** The calendar years in which a person on marketplace cover turns 65 and their birth month is blank. The engine prices
   *  that whole year on Medicare for them (`intakeMap`'s premium stream drops their share in their 65th sim year), though
   *  their cover runs until their birthday month, so that year's discount reads low (the register's *Ages are whole years
   *  from the birth year alone…*): never priced here. With the month in, their months before it are in the price. */
  readonly turning65Years: readonly number[]
}

/**
 * The conversion tile on a plan that fills to the marketplace limit (gap 6's KTD13, AE6): no per-dollar figure (the
 * marginal reading's slope ignores the limit the plan sits under, insight 068), the years the plan fills to the limit
 * (`rothPlanEchoLine`, the plan's words wherever it is named), and one more dollar of income priced as the year's whole
 * discount, in the years the middle future sits AT that year's limit (its marketplace income within a dollar of the
 * sheet's own line, `sheetCliff`): a year whose fill stopped short (pre-tax money gone, so it converts what is left and
 * sits under the limit) or that is past the limit on its own is named by the first line and left out of the second, as
 * is any year a member turns 65 (`turning65Years`). The discount is the year's full premium less the middle future's net
 * premium: the middle future's own discount, since the engine charges every future the same full premium (a future
 * where someone died meets a lower limit and keeps a LARGER discount, never a smaller one). Fails closed to the line and
 * the figure-free price where the rows are not in hand, and to the line alone where no year is at its limit.
 */
function marketplaceLineFact(readout: HealthReadout, fill: MarketplaceLineFill, startCalendarYear: number, enhancedSubsidies: boolean | undefined, frame: PriceShift, people: number): HealthFact {
  const eyebrow = copy.healthFactConversion
  const echo = fill.echo ?? slots.rothPlanEchoLine(conversionLineName(MARKETPLACE_LIMIT_LINE), fill.years, fill.none, fill.absent)
  const others = fill.others === true ? [copy.healthConversionOtherStretches] : []
  if (fill.years === null) return { id: 'conversion', eyebrow, lines: [echo, copy.healthConversionLineDiscountAny, ...others] }
  const quotable = quotableYears(readout)
  const priced = fill.years.flatMap((year) => {
    if (fill.turning65Years.includes(year)) return []
    const t = year - startCalendarYear
    const y = quotable.find((r) => r.yearsFromNow === t + 1)
    const full = fill.fullPremium[t]
    const limit = sheetCliff(enhancedSubsidies, year, frame, people).cliff
    if (y === undefined || full === undefined || limit === null || y.acaPricedFraction < 0.5) return []
    // At the limit in the middle future: within its last whole dollar under it, and not past it.
    if (!(y.acaMagiP50 >= limit - 1 && y.acaMagiP50 <= limit)) return []
    const discount = full - y.acaNetPremiumP50
    return roundDollar(discount) > 0 ? [{ year, discount }] : []
  })
  if (priced.length === 0) return { id: 'conversion', eyebrow, lines: [echo, ...others] }
  const low = formatDollar(Math.min(...priced.map((p) => p.discount)))
  const high = formatDollar(Math.max(...priced.map((p) => p.discount)))
  return {
    id: 'conversion',
    eyebrow,
    lines: [echo, slots.healthConversionLineDiscount(yearsInWords(priced.map((p) => p.year)), priced.length > 1, low, high), ...others],
  }
}

/** Cover before Medicare that isn't all plain marketplace cover, as the sheet reads it: the run's own benchmark by sim year. */
export interface OtherCover {
  readonly slcsp: readonly number[]
}
/** {@link OtherCover} off the plan's own built run, or undefined where everyone under 65 is on the marketplace. */
export function otherCoverFor(draft: Parameters<typeof buildSpineParams>[0]): OtherCover | undefined {
  if (!hasOtherCover(draft)) return undefined
  return { slcsp: buildSpineParams(draft)?.overlay?.slcsp ?? [] }
}

/** The tile's marketplace-limit input from the plan's own run (KTD13): `undefined` unless the plan fills to the limit.
 *  `committed` is the committed answer's rows under the plan they ran (`CommittedPlanRows`), `null` while they are not in
 *  hand; then the plan's own built params decide whether any year has the limit at all (`lineYearsInRun`), so the
 *  figure-free price is never spoken under rules with no limit. The full premium is the plan's own built stream
 *  (`buildSpineParams`, the builder the readout's run used). */
export function marketplaceLineFillFor(draft: Parameters<typeof buildSpineParams>[0], committed: CommittedPlanRows | null): MarketplaceLineFill | undefined {
  const plan = draft.rothConversion
  const stretches = lineStretchesOf(plan).filter((s) => s.line === MARKETPLACE_LIMIT_LINE)
  if (plan === undefined || stretches.length === 0) return undefined
  const params = buildSpineParams(draft)
  const read = stretches.map((s) => lineYears(s, committed, plan))
  const fromRows = read.every((r) => r !== null) ? { fills: read.flatMap((r) => r.fills), none: read.flatMap((r) => r.none) } : null
  const years = fromRows?.fills ?? (lineYearsInRun(params, MARKETPLACE_LIMIT_LINE).length > 0 ? null : [])
  const turning65Years = draft.people.flatMap((p) =>
    p.currentAge !== undefined && p.currentAge < 65 && p.birthMonth === undefined ? [draft.startCalendarYear + 65 - p.currentAge] : [],
  )
  const echo = isRothStretches(plan) ? stretches.map((s) => lineEchoWords(s, committed, { plan, startCalendarYear: draft.startCalendarYear })).join(' ') : undefined
  return { ...(echo !== undefined ? { echo } : {}), ...(fillsOnlyToMarketplaceLimit(plan) ? {} : { others: true as const }), years, none: fromRows?.none ?? [], absent: stretches.flatMap((s) => lineAbsentRuns(s, committed, plan)), fullPremium: params?.overlay?.enrolledPremium ?? [], turning65Years }
}
