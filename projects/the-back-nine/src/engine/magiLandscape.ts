/**
 * The MAGI landscape (P3·U11) — the ONE canonical translator between a year's COMMITTED,
 * gross-independent income context and the income-cliff geometry the tool must never
 * silently optimize over: the 400%-FPL ACA cliff, the IRMAA step thresholds, and the
 * federal ordinary-bracket edges.
 *
 * TWO consumers, ONE producer (the council-ratified single-producer contract, 2026-07-03):
 *   1. The engine's `bracket-fill` ceiling derivation (`taxOverlay.ts`): each rail's
 *      fill-dollar HEADROOM — the largest discretionary pre-tax draw that keeps the rail's
 *      metric at-or-under the rail — with the effective per-year ceiling = min over the
 *      ACTIVE rails. Activation predicates live with the hazard creator (the overlay owns
 *      "is ACA priced this year", "is anyone enrolled at t+lookback" — insight 027); the
 *      MATH lives here so the readout and the allocation can never drift apart.
 *   2. The U11 shadow-rate / healthcare readout (via the engine's emission surface): the
 *      marginal decomposition (ordinary bracket rate, subsidy phase-out drag, the next
 *      IRMAA step's cost) evaluated at an EMPIRICAL anchor (the simulation's own median
 *      MAGI — an unbiased best estimate by construction, never a modeled skeleton).
 *
 * THE FILL MODEL (documented, disclosed): `f` is the year's discretionary pre-tax draw
 * (`alloc.pretax` under `bracket-fill`). Ordinary income at fill `f` is
 * `max(f, rmd) + conversion + ongoingTaxable` (a fill below the forced RMD adds nothing —
 * the RMD is distributed regardless), plus an inherited IRA's booked and paced withdrawal where
 * the run carries one (U12). A home sale's taxed slice (gap 5's U9, `committedGain`) is a committed long-term gain in
 * every MAGI read but never ordinary income. A taxable account's yearly yield (the yearly yield build's U4, KTD8) is
 * committed too: its ordinary part rides `ongoingTaxable`, its qualified dividends and capital-gain distributions ride
 * `committedGain` beside a sale's slice, and its tax-free interest rides `committedTaxFree` (both health incomes and §86's
 * provisional only). The draws' own realized-gain term is modeled 0 AT THE CAP:
 * bracket-fill draws pre-tax FIRST, so the taxable bucket is untouched until the pre-tax
 * room exhausts — the DISCRETIONARY draw this ceiling caps respects the rail by
 * construction, while income the fill does not control (a taxable-bucket realization
 * funding the rest of the year, working-year wages) can still move MAGI — and so can the
 * fill's own fallback: once the taxable and Roth buckets run dry, `bracketFill` draws the
 * rest of the year's spending from pre-tax ABOVE this ceiling (`sequencing.ts` step 3, the
 * red team's verified hit at council wf_919f377d-274, 2026-10-04). That boundary is
 * DISCLOSED at the readout, and the empirical per-year over-cliff fraction reports the
 * truth of the whole distribution — the conservatism lives in copy + measurement, never
 * as a bias inside these numbers (the council's unbiased-skeleton contract).
 *
 * PURE: no entropy/clock/environment (the engine-purity lint covers `src/engine/**`).
 * Every dated figure is READ from `@engine/taxCore` / `@engine/healthOverlay` /
 * `@engine/constants` — never re-typed here (architecture §8; burned/063).
 */
import type { PriceShift } from '@engine/priceIndex'
import { bracketsFor, deductionCeiling, deductionStack, taxableSocialSecurity } from '@engine/taxCore'
import {
  acaMagi,
  assertComparedIrmaaSchedule,
  fplForHousehold,
  irmaaTierApplies,
  irmaaTierSurchargeMonthly,
  slidingScalePtc,
  type ComparedIrmaaSchedule,
  type IrmaaSurchargeScales,
} from '@engine/healthOverlay'
import type { AcaApplicablePercentageTable } from '@engine/constants'
import {
  BRACKET_TOP_LINE_PERCENT,
  MEDICARE_LINE_NUMBER,
  isBracketTopLine,
  isMedicareLine,
  type BracketTopLine,
  type ConversionLine,
  type FilingStatus,
  type ItemizedYear,
  type MedicareLine,
} from '@shared/model'

/**
 * The year's committed, GROSS-INDEPENDENT ordinary-income context — every term is known
 * before the gross-up fixed point runs (the RMD off the prior-year-end balance, the
 * clamped conversion, the R40 unclamped ongoing taxable, the SS benefit, the resolved
 * filing regime), so a headroom derived from it is a CONSTANT inside the fixed point —
 * the same well-behavedness contract `bracketFillCeilings` already carries.
 */
export interface CommittedYearIncome {
  /** The forced pre-tax distribution (RMD) — ordinary income whether or not the fill reaches it. */
  readonly rmd: number
  /** The year's (feasibility-clamped) Roth conversion — ordinary income. */
  readonly conversion: number
  /** The unclamped ongoing other-income taxable entering `nonSSordinary` (R40 seam 2). */
  readonly ongoingTaxable: number
  /** The FULL Social-Security benefit for the year (the Pub-915 inclusion is derived here). */
  readonly ssBenefit: number
  readonly filing: FilingStatus
  readonly count65: number
  /** The sim year's CALENDAR year (`startCalendarYear + t`) — windows the senior bonus
   *  inside the deduction stack (the sunset unit, council 2026-07-09), deflating its frozen dollar
   *  figures inside that window (`taxCore.seniorBonusFor`, 2026-09-25), AND deflates the frozen
   *  §86 provisional-income thresholds via `cumulativePriceIndex` (`taxCore.taxableSocialSecurity`,
   *  2026-09-24) in EVERY year, not only 2025–2028 — never clamp it or pass the anchor year.
   *  Gross-independent like every other term, so the headroom stays a constant inside the fixed point. */
  readonly calendarYear: number
  /** Higher inflation (the engine-stresses plan's KTD6.2): the run's price shift, read wherever {@link calendarYear} deflates
   *  a frozen figure (the senior bonus, the §86 thresholds), so the rails aim at the lines the stressed run charges.
   *  REQUIRED, 0 without the stress. */
  readonly priceShift: PriceShift
  /** The inherited IRAs' income the year books and paces (the Act 5 plan's U12): ordinary income whether or not the
   *  fill reaches it, and never fill. PRESENT only when the run carries an inherited ledger, so every frame without
   *  one keeps its literal pre-U12 arithmetic (AE7). */
  readonly inheritedDistribution?: number
  /** Gap 5's U9 (KTD8): the year's home-sale slice, a long-term gain the fill does not control. It lifts ACA-MAGI,
   *  IRMAA-MAGI (the sum and §86's provisional), the ACA-cliff closed form, and the deduction's MAGI and provisional
   *  inside {@link taxableIncomeAtFill} — never {@link ordinaryAtFill} nor the ordinary taxable income the bracket edge
   *  compares, because a long-term gain stacks ABOVE the ordinary brackets (`taxCore.ordinaryPlusCapitalGainsTax`).
   *  PRESENT only when the run carries a sale (the solver's anchor: every frame, 0 in a year with none; the engine's
   *  fill: a year with one), so every other frame keeps its literal pre-U9 arithmetic. */
  readonly committedGain?: number
  /** The yearly yield build's U4 (KTD8): the year's tax-free interest (the typed 1099-INT box 8 plus 1099-DIV box 12 a
   *  brokerage account pays). Out of AGI, so it never reaches the bracket edge's ordinary income nor the deduction's
   *  MAGI; in §86's provisional income and both health incomes, so {@link acaMagiAtFill} and {@link irmaaMagiAtFill} take
   *  it by name and the ACA-cliff closed form subtracts it. PRESENT only when above $0, so every other frame keeps its
   *  literal arithmetic. (The yield's ordinary part rides {@link committedYieldOrdinary}; its qualified dividends and
   *  capital-gain distributions ride {@link committedGain}, summed with a sale's slice.) */
  readonly committedTaxFree?: number
  /** The yearly yield's ordinary part (interest and non-qualified dividends): ordinary income in every rail, kept apart
   *  from {@link ongoingTaxable} so the marketplace sum adds it where the solve does, after the inherited income
   *  ({@link portfolioOrdinaryIncome}; the register's Tier 1 *The solver's marketplace anchor is judged in the rail
   *  module's order of addition…*). Every other reader adds it to `ongoingTaxable` first ({@link ongoingWithYield}), the
   *  association the frame folded it in before, so their bits are unmoved. PRESENT whenever the year carries a yield (even
   *  at $0), so every frame without one keeps its literal arithmetic. */
  readonly committedYieldOrdinary?: number
  /** A carried-over capital loss's part against OTHER income this year (`capitalLoss.ts`), with only the committed gains
   *  counted (its part against those gains is already off {@link committedGain}): it comes off ordinary income in every
   *  rail, the marketplace sum included, in the solve's own place. A draw's gain can only make it smaller, so a fill sized on
   *  it can land over; `taxOverlay`'s rail search re-solves that year. PRESENT exactly in a year that carries a loss. */
  readonly committedLossOffset?: number
  /** What the household could itemize this year, its state income tax at $0 (nobody knows it before the fill). The state tax
   *  only adds to the deduction, so a fill sized here stops a little short of a bracket edge, never over. It moves
   *  {@link taxableIncomeAtFill} alone: no deduction is in AGI. PRESENT exactly when the run enters something to itemize. */
  readonly committedItems?: ItemizedYear
}

// Bisection controls — the fail-loud discipline mirrors the ACA solver's (burned/062):
// 64 halvings shrink any realistic bracket far below a cent; a non-converged solve THROWS.
const LANDSCAPE_MAX_PASSES = 64
const LANDSCAPE_EPSILON = 1e-6 // dollars

/** The ongoing taxable income with the yield's ordinary part added first: the association every rail but the
 *  marketplace sum reads ({@link ordinaryAtFill}, the ACA-cliff closed form), bit for bit the value the frame carried
 *  folded before the part rode its own field. */
function ongoingWithYield(c: CommittedYearIncome): number {
  const withYield = c.committedYieldOrdinary === undefined ? c.ongoingTaxable : c.ongoingTaxable + c.committedYieldOrdinary
  return c.committedLossOffset === undefined ? withYield : withYield - c.committedLossOffset
}

/** What a rail search adds to its upper bound: ordinary income at a fill `f` can sit this far under `f` (0 with no
 *  carried-over loss). */
export const boundSlack = (c: CommittedYearIncome): number => c.committedLossOffset ?? 0

/** Ordinary income (excl. SS inclusion) at discretionary pre-tax fill `f` — the fill model's
 *  one nonlinearity below the RMD: `max(f, rmd)` (a fill under the forced RMD is free). An inherited withdrawal is
 *  its own additive term, never folded into `rmd` (U12): `max(f, rmd)` would count a fill as meeting it. */
function ordinaryAtFill(c: CommittedYearIncome, f: number): number {
  return c.inheritedDistribution === undefined
    ? Math.max(f, c.rmd) + c.conversion + ongoingWithYield(c)
    : Math.max(f, c.rmd) + c.conversion + ongoingWithYield(c) + c.inheritedDistribution
}

/**
 * Everything the PORTFOLIO supplies as ordinary income at a pre-tax distribution (spending-or-RMD, whichever binds): it,
 * the conversion, the ongoing taxable income, the inherited income (U12, its own addend) and the yield's ordinary part
 * (U4), added in that order. ONE producer: the solve's components (`taxOverlay`'s `solveGrossWithdrawal`) and the
 * marketplace sum every rail and anchor judges the limit by ({@link acaMagiAtFill}), so neither can add the year's
 * income in an order the other does not (insight 146). A carried-over loss's part against other income comes off last; with
 * little other income the sum can then sit under $0, as adjusted gross income can.
 */
export function portfolioOrdinaryIncome(
  pretaxDistribution: number,
  conversion: number,
  ongoingTaxable: number,
  inheritedIncome: number | undefined,
  yieldOrdinary: number | undefined,
  lossOffset: number | undefined,
): number {
  const beforeYield =
    inheritedIncome === undefined
      ? pretaxDistribution + conversion + ongoingTaxable
      : pretaxDistribution + conversion + ongoingTaxable + inheritedIncome
  const beforeLoss = yieldOrdinary === undefined ? beforeYield : beforeYield + yieldOrdinary
  return lossOffset === undefined ? beforeLoss : beforeLoss - lossOffset
}

/** ACA-MAGI at fill `f`, in the SOLVE's own sum: its ordinary income ({@link portfolioOrdinaryIncome}), then the gain
 *  (a sale's slice and the yield's long-term part, the solve's `federalGain` with no draw gain: the fill model above),
 *  then the FULL SS benefit (the §36B add-back counts the whole benefit), then tax-free interest, read through
 *  `healthOverlay.acaMagi` — LINEAR in `f` above the RMD, no Pub-915 coupling. The marketplace limit is compared raw
 *  (insight 012), so a sum in any other order can land a float step over where the run lands under: the bracket-fill
 *  rail's landing and the solver's anchor both judge the limit here (the register's Tier 1 *The solver's marketplace
 *  anchor is judged in the rail module's order of addition…*). An absent term adds 0, which moves no bit. */
export function acaMagiAtFill(c: CommittedYearIncome, f: number): number {
  return acaMagi({
    nonSSordinary: portfolioOrdinaryIncome(Math.max(f, c.rmd), c.conversion, c.ongoingTaxable, c.inheritedDistribution, c.committedYieldOrdinary, c.committedLossOffset),
    realizedGain: c.committedGain ?? 0,
    ssBenefitFull: c.ssBenefit,
    ssBenefitTaxable: 0, // not an ACA term (the full benefit is)
    taxFreeInterest: c.committedTaxFree ?? 0,
  })
}

/** IRMAA-MAGI at fill `f`: ordinary + the TAXABLE SS portion (Pub 915 — no full-benefit
 *  add-back). Monotone non-decreasing, continuous, piecewise-linear in `f` (the same
 *  smoothness the gross-up contraction rests on). Tax-free interest (U4, KTD8) is in §86's other income AND in the sum
 *  (42 U.S.C. §1395r(i)(4): AGI plus tax-exempt interest). */
export function irmaaMagiAtFill(c: CommittedYearIncome, f: number): number {
  const ord = ordinaryAtFill(c, f)
  if (c.committedTaxFree !== undefined) {
    const gain = c.committedGain ?? 0
    return ord + taxableSocialSecurity(ord + gain + c.committedTaxFree, c.ssBenefit, c.filing, c.calendarYear, c.priceShift) + gain + c.committedTaxFree
  }
  if (c.committedGain === undefined) return ord + taxableSocialSecurity(ord, c.ssBenefit, c.filing, c.calendarYear, c.priceShift)
  // U9: the gain is in AGI and in §86's other income (Pub 915 Worksheet 1, line 3).
  return ord + taxableSocialSecurity(ord + c.committedGain, c.ssBenefit, c.filing, c.calendarYear, c.priceShift) + c.committedGain
}

/** Federal TAXABLE income at fill `f`: AGI (= IRMAA-MAGI at gain 0 and no tax-free interest) less the full deduction
 *  stack evaluated at that AGI (INSIDE the senior bonus's 2025–2028 window its phase-out
 *  makes the deduction shrink as the fill grows — slope ≈ 1.06 (one 65+ filer) or 1.12 (a both-65+ couple — each $6,000 phases separately) in the phase-out band, and 0
 *  while the deduction still shelters everything; OUTSIDE the window the stack is flat —
 *  std + age-65 only). Monotone non-decreasing in `f` in every year. With tax-free interest (U4, KTD8) the AGI is built
 *  here, never read from {@link irmaaMagiAtFill} (which adds the interest): the interest lifts §86's provisional only. */
export function taxableIncomeAtFill(c: CommittedYearIncome, f: number): number {
  if (c.committedTaxFree !== undefined) {
    const ord = ordinaryAtFill(c, f)
    const gain = c.committedGain ?? 0
    const ordinaryAgi = ord + taxableSocialSecurity(ord + gain + c.committedTaxFree, c.ssBenefit, c.filing, c.calendarYear, c.priceShift)
    return Math.max(0, ordinaryAgi - deductionStack(c.filing, c.count65, ordinaryAgi + gain, c.calendarYear, c.priceShift, c.committedItems))
  }
  if (c.committedGain === undefined) {
    const agi = irmaaMagiAtFill(c, f)
    return Math.max(0, agi - deductionStack(c.filing, c.count65, agi, c.calendarYear, c.priceShift, c.committedItems))
  }
  // U9: the ORDINARY taxable income (the figure the brackets read): the ordinary part of AGI, with the gain lifting §86's
  // provisional and the deduction's MAGI only — `ordinaryPlusCapitalGainsTax`'s own `ordinaryTaxable`.
  const ord = ordinaryAtFill(c, f)
  const ordinaryAgi = ord + taxableSocialSecurity(ord + c.committedGain, c.ssBenefit, c.filing, c.calendarYear, c.priceShift)
  return Math.max(0, ordinaryAgi - deductionStack(c.filing, c.count65, ordinaryAgi + c.committedGain, c.calendarYear, c.priceShift, c.committedItems))
}

/**
 * The largest fill `f ∈ [0, hi]` keeping a monotone non-decreasing `metric` at-or-under
 * `rail`, by bisection. The caller guarantees `metric(0) ≤ rail` (the baseline check) and
 * supplies an `hi` PROVEN to cross (`metric(hi) > rail`) — a violated bound is a caller
 * bug surfaced loudly, never a silent +Infinity (burned/062, the mis-split symmetry).
 */
function largestFillWithin(metric: (f: number) => number, rail: number, hi: number): number {
  if (!(metric(hi) > rail)) {
    throw new Error(
      `[magiLandscape] largestFillWithin: the upper bound ${hi} does not cross the rail ${rail} — ` +
        `the caller's crossing bound is wrong (burned/062: refuse a mis-bracketed solve)`,
    )
  }
  let a = 0 // invariant: metric(a) ≤ rail
  let b = hi // invariant: metric(b) > rail
  for (let pass = 0; pass < LANDSCAPE_MAX_PASSES; pass++) {
    const mid = (a + b) / 2
    if (metric(mid) <= rail) a = mid
    else b = mid
    if (b - a < LANDSCAPE_EPSILON) return a // the known-good side (under-fills by < ε, never over)
  }
  throw new Error(
    `[magiLandscape] largestFillWithin did not converge in ${LANDSCAPE_MAX_PASSES} passes ` +
      `(rail=${rail}, hi=${hi}) — refusing an unconverged headroom (burned/062)`,
  )
}

/**
 * The ACA-cliff rail: the largest discretionary pre-tax fill keeping ACA-MAGI at-or-under
 * `cliffMagi` (400% FPL × the household's guideline dollar — the caller derives it from the
 * ACTIVE table + living count, and calls this ONLY in a year the overlay actually prices ACA
 * under the cliff regime; insight 027 — the predicate lives with the hazard creator).
 *
 * CLOSED FORM (ACA counts the FULL SS benefit, so the metric is linear above the RMD):
 * `K = cliffMagi − conversion − ongoingTaxable − ssBenefit` (less any inherited withdrawal, U12, and any home-sale slice, gap 5's U9);
 * committed-over (even a zero fill lands over, `rmd > K`) ⇒ the RMD, its free fill (a draw ceiling, never $0); else the headroom IS `K`. Sitting exactly AT the cliff is
 * eligible (IRC §36B is 100–400% INCLUSIVE; the ACA solve compares RAW, `magi > cliffMagi`, gap 6's U12). The cliff is
 * the coverage year's limit deflated into the engine's dollars, so from 2027 it sits off the whole-dollar grid and `K`
 * is fractional: a fill of exactly `K` lands ON the limit and keeps the discount (a ceil there would have read it as
 * over — insight 012's 2026-09-26 refinement).
 */
export function acaCliffFillHeadroom(c: CommittedYearIncome, cliffMagi: number): number {
  if (!Number.isFinite(cliffMagi) || cliffMagi <= 0) {
    throw new Error(`[magiLandscape] acaCliffFillHeadroom: cliffMagi must be finite > 0 (got ${cliffMagi}) — insight 010`)
  }
  const kBeforeGain =
    c.inheritedDistribution === undefined
      ? cliffMagi - c.conversion - ongoingWithYield(c) - c.ssBenefit
      : cliffMagi - c.conversion - ongoingWithYield(c) - c.ssBenefit - c.inheritedDistribution
  // U9: a home-sale slice sits in ACA-MAGI one for one, so it comes off K too (absent ⇒ K unchanged).
  const kBeforeTaxFree = c.committedGain === undefined ? kBeforeGain : kBeforeGain - c.committedGain
  // The yearly yield's U4 (KTD8): so does tax-free interest — the cliff stops that many dollars sooner (absent ⇒ K).
  const k = c.committedTaxFree === undefined ? kBeforeTaxFree : kBeforeTaxFree - c.committedTaxFree
  // Committed income alone is over: nothing discretionary fits, but a fill up to the RMD adds no income (`max(f, rmd)`),
  // so the rail gives the RMD's own free fill. This is a pre-tax DRAW ceiling under bracket-fill (`sequencing`), where $0
  // would refuse the RMD's own cash and sell taxable savings or spend Roth before it, as `irmaaStepFillHeadroom`'s
  // aim-band branch does (b9-15). A conversion's room reads it less the RMD, floored at 0 (`lineFillRoom`'s caller).
  if (c.rmd > k) return c.rmd
  return k
}

// The landing's pass cap: each pass takes the whole overshoot off the fill, so one or two passes land it; a run past
// this is a judge that does not fall with the fill (a caller bug), refused loudly (burned/062).
const LANDING_MAX_PASSES = 64

/**
 * The marketplace rail's fill as the year will SETTLE it: {@link acaCliffFillHeadroom}'s closed form, stepped down until
 * `marketplaceIncomeAt` (the solve's OWN sum of the year's marketplace income at a pre-tax fill, in the solve's own
 * order of addition) lands at or under the limit. The closed form puts income on the limit in this module's sum, but
 * the solve re-adds the parts in another order, and the over-the-limit compare is raw (`healthOverlay`, insight 012's
 * one producer), so a re-sum one float step over (1.455e-11 near $84,600) cost the year its whole discount. A fill whose
 * closed form already lands at or under in the solve's sum is returned bit for bit; only a fill the solve reads as over
 * moves, by its overshoot (or at least one float step), never below the RMD (a fill under it adds no income). Where
 * even the RMD's own fill reads over, the committed income alone is over: the RMD, the closed form's committed-over
 * answer (the free fill, never $0: a draw ceiling).
 * The limit is never moved and the compare never loosened (the register's NEGATIVE on this rail).
 */
export function acaCliffFillLanded(c: CommittedYearIncome, cliffMagi: number, marketplaceIncomeAt: (f: number) => number): number {
  let f = acaCliffFillHeadroom(c, cliffMagi)
  for (let pass = 0; f > 0 && marketplaceIncomeAt(f) > cliffMagi; pass++) {
    if (f <= c.rmd) return c.rmd
    if (pass >= LANDING_MAX_PASSES) {
      throw new Error(`[magiLandscape] acaCliffFillLanded: the fill did not land at or under ${cliffMagi} in ${LANDING_MAX_PASSES} passes (burned/062)`)
    }
    f = Math.max(c.rmd, f - Math.max(marketplaceIncomeAt(f) - cliffMagi, f * Number.EPSILON))
  }
  return f
}

/** The income and the Medicare lines it is measured against must be in the dollars of one frame: a schedule compared in
 *  another plan's frame, or a stress copy's, would put every line a price rise off with nothing to show it. */
function assertSameFrame(where: string, c: CommittedYearIncome, schedule: ComparedIrmaaSchedule): void {
  if (schedule.comparedInFrame === c.priceShift) return
  throw new Error(
    `[magiLandscape] ${where}: the schedule is compared in the frame ${JSON.stringify(schedule.comparedInFrame)}, the committed income is in ${JSON.stringify(c.priceShift)}`,
  )
}

/**
 * The IRMAA-step rail: the largest fill keeping THIS year's IRMAA-MAGI at-or-under the next
 * step threshold above the committed baseline (the bill lands at `t + magiLookbackYears`;
 * the caller owns the will-anyone-be-enrolled-then predicate and the filing column — this is
 * the current-tier-holding math only). Baseline at or over the inclusive top line (every tier
 * applies) ⇒ no next step ⇒ +Infinity (the rail does not bind). The fill lands on the step's aim
 * ({@link medicareTierAim}, gap 6's KTD7 — U5's published-line aim, the last safe dollar of the line already printed),
 * never inside the line itself; the last-safe rule ({@link nextIrmaaStepLine}) puts it
 * ON an exclusive line (the tier fires only above it), one NOMINAL dollar UNDER the inclusive top
 * line (its line dollar already owes the top tier). The
 * schedule must be the one compared for `c.calendarYear` — this year's MAGI meets the lines of the
 * bill two years on, in this year's price frame (`healthOverlay.irmaaScheduleAsCompared`).
 */
export function irmaaStepFillHeadroom(c: CommittedYearIncome, schedule: ComparedIrmaaSchedule): number {
  // THIS year's MAGI meets the lines compared for THIS year (the bill lands `magiLookbackYears` later) —
  // a schedule compared for any other year is a desynced clock: fail loud, never a silent frame.
  if (schedule.comparedAtMagiYear !== c.calendarYear) {
    throw new Error(
      `[magiLandscape] irmaaStepFillHeadroom: the schedule is compared for MAGI year ${schedule.comparedAtMagiYear}, the committed income is ${c.calendarYear}'s`,
    )
  }
  assertSameFrame('irmaaStepFillHeadroom', c, schedule)
  const baseline = irmaaMagiAtFill(c, 0)
  const tier = nextIrmaaTierIndex(baseline, c.filing, schedule)
  if (tier === null) return Number.POSITIVE_INFINITY
  // Gap 6's KTD7: the rail fills to the step's AIM ({@link medicareTierAim}, U5's published-line aim), never inside the
  // line. Committed income already past the aim (between it and the line, about a year's line growth wide under the
  // aim) gets no added income: the fill stops at the forced RMD, the part of the fill that adds nothing
  // (`max(f, rmd)`), exactly what a baseline AT the aim gets. Never $0: this figure is the bracket-fill order's PRE-TAX
  // DRAW ceiling (`sequencing.bracketFill`), so a $0 there refuses to spend the RMD's own cash and sells the taxable
  // account instead, whose gains RAISE the year's Medicare income, pushing it over the very line the rail protects
  // (b9-15: up to the whole gain of the account, $60,000 over the line on fillToLine.pbt's counterexample, and the
  // line search's yes/no answer turned back to yes as the conversion grew). The bisection would land on 0 here, since
  // its known-good side never moves off a metric already over the rail, so the branch stays explicit.
  const aim = medicareTierAim(schedule, tier, c.filing)
  if (baseline > aim) return c.rmd
  return irmaaStepFillTo(c, aim)
}

/** The aim of the next Medicare step above `magi` ({@link medicareTierAim} of the lowest tier that does not apply at it,
 *  the tier {@link irmaaStepFillHeadroom} picks from its committed baseline), or `null` when every tier applies. The
 *  bracket-fill order picks the step from the SETTLED year at the RMD's fill, gain counted, when a taxable draw after the
 *  fill realizes a gain (`taxOverlay`'s rail search; the register's Tier 1 *…lands over its own line…*). */
export function medicareStepAimAbove(magi: number, filing: FilingStatus, schedule: ComparedIrmaaSchedule): number | null {
  const tier = nextIrmaaTierIndex(magi, filing, schedule)
  return tier === null ? null : medicareTierAim(schedule, tier, filing)
}

/** The largest fill keeping this year's IRMAA income ({@link irmaaMagiAtFill}) at or under `aim`, the committed
 *  baseline at or under it (the caller's check). */
export function irmaaStepFillTo(c: CommittedYearIncome, aim: number): number {
  // Crossing bound: irmaaMagi(f) ≥ ordinary(f) ≥ f − the loss offset, so f = aim + 1 + that offset provably crosses.
  return largestFillWithin((f) => irmaaMagiAtFill(c, f), aim, aim + 1 + boundSlack(c))
}

/**
 * The federal bracket-edge rail: the largest fill keeping TAXABLE income at-or-under the
 * next ordinary-bracket edge above the committed baseline. Baseline already in the open top
 * band ⇒ +Infinity. Landing exactly AT an edge is exact: the edge dollar itself is taxed at
 * the band's rate and the NEXT dollar at the next band's (the progressive schedule's
 * half-open `(prevEdge, upTo]` bands).
 */
export function bracketEdgeFillHeadroom(c: CommittedYearIncome): number {
  const baseline = taxableIncomeAtFill(c, 0)
  const edge = nextBracketEdgeAbove(baseline, c.filing, c.calendarYear, c.priceShift)
  if (edge === null) return Number.POSITIVE_INFINITY
  return bracketEdgeFillTo(c, edge)
}

/** The largest fill keeping ordinary TAXABLE income ({@link taxableIncomeAtFill}) at or under `edge`, the committed
 *  baseline at or under it (the caller's check): {@link bracketEdgeFillHeadroom}'s fill to the edge it picked, or to the
 *  edge the bracket-fill order picks from the settled year at the RMD's fill (`taxOverlay`'s rail search). */
export function bracketEdgeFillTo(c: CommittedYearIncome, edge: number): number {
  // Crossing bound: taxable(f) ≥ AGI(f) − deduction(f) ≥ f − D₀, where D₀ (`taxCore.deductionCeiling`: with nothing to
  // itemize, the stack at MAGI 0, THIS year) is a figure the deduction never passes — so f = edge + D₀ + 1 provably
  // crosses.
  const d0 = deductionCeiling(c.filing, c.count65, c.calendarYear, c.priceShift, c.committedItems)
  return largestFillWithin((f) => taxableIncomeAtFill(c, f), edge, edge + d0 + 1 + boundSlack(c))
}

// =========================================================================
// Landscape geometry — the readout's pure ingredients (consumed by the U11
// healthcare emission at the empirical median-MAGI anchor).
// =========================================================================

/** The 400%-FPL cliff dollar for the ACTIVE table (`null` under the enhanced regime — no
 *  cliff exists). DERIVED (`cliffFplFraction × fplDollar`), never re-typed (§8). */
export function cliffMagiFor(table: AcaApplicablePercentageTable, fplDollar: number): number | null {
  if (!Number.isFinite(fplDollar) || fplDollar <= 0) {
    throw new Error(`[magiLandscape] cliffMagiFor: fplDollar must be finite > 0 (got ${fplDollar}) — insight 010`)
  }
  return table.cliffFplFraction !== null ? table.cliffFplFraction * fplDollar : null
}

/** The next IRMAA step `magi` has NOT yet crossed, for the filing column — the lowest tier that
 *  does not apply at `magi` (the ONE predicate, `healthOverlay.irmaaTierApplies`) — or `null` when
 *  every tier already applies. Two figures, never conflated:
 *   - `threshold` — the line AS COMPARED, in real dollars — what the words quote (the pinned
 *     statute figure in the identity frame; the price-moved line in a later one);
 *   - `lastSafeMagi` — the highest MAGI still billed below it, what every rail targets: the line
 *     itself when it is lower-bound-EXCLUSIVE (the tier fires only above it), one NOMINAL dollar
 *     under it when INCLUSIVE (the top tier's "at least" — the line dollar owes the tier).
 *  An exclusive line exactly AT `magi` is returned (the next dollar crosses); an inclusive one is
 *  already crossed there. */
export function nextIrmaaStepLine(
  magi: number,
  filing: FilingStatus,
  schedule: ComparedIrmaaSchedule,
): { readonly threshold: number; readonly lastSafeMagi: number } | null {
  const i = nextIrmaaTierIndex(magi, filing, schedule)
  return i === null ? null : irmaaTierStepLine(schedule, i, filing)
}

/** The index of the lowest tier that does not apply at `magi` ({@link nextIrmaaStepLine}'s walk), or `null` when
 *  every tier applies. The bracket-fill rail reads the index to aim at the step ({@link medicareTierAim}). */
function nextIrmaaTierIndex(magi: number, filing: FilingStatus, schedule: ComparedIrmaaSchedule): number | null {
  if (!Number.isFinite(magi)) {
    throw new Error(`[magiLandscape] nextIrmaaStepLine: magi must be finite (got ${magi}) — insight 010`)
  }
  assertComparedIrmaaSchedule(schedule, 'nextIrmaaStepLine')
  for (let i = 0; i < schedule.tiers.length; i++) {
    if (irmaaTierApplies(magi, schedule.tiers[i]!, filing)) continue
    return i
  }
  return null
}

/** ONE tier's step line on a compared schedule — the `threshold` / `lastSafeMagi` pair
 *  {@link nextIrmaaStepLine} returns, for a tier named by its index rather than found by a walk (the
 *  solver's window anchors read the SAME tier across several MAGI years' schedules). The one home of
 *  the last-safe rule: ON an exclusive line, one NOMINAL dollar under an inclusive one. */
export function irmaaTierStepLine(
  schedule: ComparedIrmaaSchedule,
  tierIndex: number,
  filing: FilingStatus,
): { readonly threshold: number; readonly lastSafeMagi: number } {
  assertComparedIrmaaSchedule(schedule, 'irmaaTierStepLine')
  const tier = schedule.tiers[tierIndex]
  if (tier === undefined) {
    throw new Error(`[magiLandscape] irmaaTierStepLine: no tier ${tierIndex} (the schedule has ${schedule.tiers.length})`)
  }
  const threshold = filing === 'mfj' ? tier.mfjMagiThreshold : tier.singleMagiThreshold
  return { threshold, lastSafeMagi: tier.lowerBoundInclusive ? threshold - schedule.oneNominalDollarReal : threshold }
}

/** The next IRMAA step above `magi`: its threshold + the PER-PERSON MONTHLY surcharge jump
 *  crossing it costs (the delta between the tier at `lastSafeMagi + 1` — the first REAL dollar past
 *  the last safe MAGI, which crosses the step in every frame: on an exclusive line it lands one dollar
 *  over, on the inclusive top line at or past it, since 1 ≥ `oneNominalDollarReal` — and the tier at
 *  `magi`, both read through the ONE canonical tier lookup, never a re-typed table). `null` when no
 *  step remains. The caller multiplies by the enrolled count × 12 (never a flat ×2). The LINE is
 *  framed in the caller's MAGI year (the step card: the anchor row's, `irmaaScheduleAsCompared`);
 *  the crossing PRICE is at `scales` — REQUIRED, never defaulted (the `irmaaTierSurchargeMonthly`
 *  rule): the scales of the bill that MAGI meets, `healthOverlay.irmaaBillScalesFor(schedule)`, the
 *  same ones the engine bills that crossing at. The 2026 anchor's scales beside a later year's line
 *  priced the crossing up to ~38 % low (the register's Tier 0 *The Medicare step card prices
 *  crossing the next surcharge step at 2026 prices…*). */
export function nextIrmaaStep(
  magi: number,
  filing: FilingStatus,
  schedule: ComparedIrmaaSchedule,
  scales: IrmaaSurchargeScales,
): { readonly threshold: number; readonly surchargeDeltaMonthlyPerPerson: number } | null {
  const step = nextIrmaaStepLine(magi, filing, schedule)
  if (step === null) return null
  return {
    threshold: step.threshold,
    surchargeDeltaMonthlyPerPerson:
      irmaaTierSurchargeMonthly(step.lastSafeMagi + 1, filing, schedule, scales) -
      irmaaTierSurchargeMonthly(magi, filing, schedule, scales),
  }
}

/** The marginal ordinary rate on the NEXT taxable dollar at `taxableIncome` in `calendarYear` (the band the
 *  next dollar lands in — at an edge exactly, the NEXT band's rate). */
export function marginalOrdinaryRate(taxableIncome: number, filing: FilingStatus, calendarYear: number, priceShift: PriceShift): number {
  if (!Number.isFinite(taxableIncome)) {
    throw new Error(`[magiLandscape] marginalOrdinaryRate: taxableIncome must be finite (got ${taxableIncome}) — insight 010`)
  }
  const t = Math.max(0, taxableIncome)
  for (const band of bracketsFor(filing, calendarYear, priceShift)) {
    if (band.upTo === null || t < band.upTo) return band.rate
  }
  // Unreachable with a well-formed schedule (the last band is open) — fail loud, never 0%
  // (a phantom 0% marginal rate is the cost-understating direction; burned/062).
  throw new Error('[magiLandscape] marginalOrdinaryRate: no bracket matched — malformed schedule (burned/062)')
}

/** `calendarYear`'s next ordinary-bracket edge at-or-above `taxableIncome`, or `null` in the open top
 *  band. An income exactly AT an edge returns that edge (the next dollar crosses it). */
export function nextBracketEdgeAbove(taxableIncome: number, filing: FilingStatus, calendarYear: number, priceShift: PriceShift): number | null {
  if (!Number.isFinite(taxableIncome)) {
    throw new Error(`[magiLandscape] nextBracketEdgeAbove: taxableIncome must be finite (got ${taxableIncome}) — insight 010`)
  }
  const t = Math.max(0, taxableIncome)
  for (const band of bracketsFor(filing, calendarYear, priceShift)) {
    if (band.upTo !== null && t <= band.upTo) return band.upTo
  }
  return null
}

/** The PTC lost per additional MAGI dollar at `magi` (the subsidy phase-out drag), measured
 *  over a $1,000 forward step through the SAME sliding-scale the overlay prices with —
 *  single producer, so the readout can never disagree with the engine's own PTC. Floored at
 *  0 (past the point the credit is exhausted there is nothing left to lose). NOTE: this is
 *  the SMOOTH drag only — the cliff is a separate, explicitly-rendered step, never averaged
 *  into a slope (insight 062: a discontinuity smeared into a mean stops being visible). */
export function subsidyLossPerDollar(
  magi: number,
  slcspAnnual: number,
  fplDollar: number,
  table: AcaApplicablePercentageTable,
): number {
  const STEP = 1_000
  const here = slidingScalePtc(magi, slcspAnnual, fplDollar, table)
  const there = slidingScalePtc(magi + STEP, slcspAnnual, fplDollar, table)
  return Math.max(0, (here - there) / STEP)
}

// =========================================================================
// The lines a Roth conversion fills to (gap 6's U1, `docs/plans/features/fill-to-a-line-build-spec.md` KTD4, KTD6,
// KTD7). Each line's value in a year's OWN frame (its filing, its income year's compared Medicare schedule, its
// people living), one producer per line, read by the year loop's search, the bracket-fill rails, the solver's anchors
// and every UI composer. WHETHER a line exists in a year is the caller's predicate, beside the hazard's creator
// (insight 027): a Medicare line only in a year whose income is billed on the path (`taxOverlay.ts`'s
// `medicareBillsIncomeYear`), the marketplace limit only in a year priced on the marketplace under rules with a limit.
// =========================================================================

/** A bracket top's value: the top dollar of the band whose rate the line names, in the year's filing column
 *  (`bracketsFor` — `calendarYear`'s real dollars: the law raises the tops a little slower than prices, so after the
 *  newest printed table each year's sits a little lower; a year's frame is its filing, its calendar year and the run's price frame). The top dollar itself is
 *  still taxed at the band's rate (the half-open `(prevEdge, upTo]` bands), so it is the line's last safe dollar.
 *  A schedule with no closed band at the line's rate fails loud, never a neighbouring band (burned/062). */
export function bracketTopLineValue(line: BracketTopLine, filing: FilingStatus, calendarYear: number, priceShift: PriceShift): number {
  const percent = BRACKET_TOP_LINE_PERCENT[line]
  for (const band of bracketsFor(filing, calendarYear, priceShift)) {
    if (band.upTo !== null && Math.round(band.rate * 100) === percent) return band.upTo
  }
  throw new Error(`[magiLandscape] bracketTopLineValue: the ${filing} schedule has no closed ${percent}% band (burned/062)`)
}

/** A Medicare line's tier index in the schedule: `medicare-n` is the nth surcharge line, `tiers[n − 1]` (KTD2). */
export function medicareLineTierIndex(line: MedicareLine): number {
  return MEDICARE_LINE_NUMBER[line] - 1
}

/** A Medicare line's value: that tier's LAST SAFE dollar ({@link irmaaTierStepLine}, the last-safe rule's one home) in
 *  the schedule compared for the income year (`healthOverlay.irmaaScheduleAsCompared(…, that year)`), at that year's
 *  filing. Never moved by the aim: the step card reads `lastSafeMagi + 1` as the first dollar over the line (KTD7). */
export function medicareLineValue(line: MedicareLine, schedule: ComparedIrmaaSchedule, filing: FilingStatus): number {
  return irmaaTierStepLine(schedule, medicareLineTierIndex(line), filing).lastSafeMagi
}

/** The marketplace limit's value: the cliff dollar the engine already derives for the year
 *  (`cliffMagiFor(table, fplForHousehold(livingCount, coverageYear))` — 400% of the coverage year's poverty line for the
 *  people living, in the engine's dollars, gap 6's U12), or `null` under rules with no limit (the enhanced regime).
 *  Sitting exactly AT it is eligible (§36B is inclusive), so it is the line's last safe dollar. `priceShift`: the run's
 *  higher-inflation shift (the poverty row's, `fplForHousehold`). */
export function marketplaceLimitLineValue(
  table: AcaApplicablePercentageTable,
  livingCount: number,
  coverageYear: number,
  priceShift: PriceShift,
): number | null {
  return cliffMagiFor(table, fplForHousehold(livingCount, coverageYear, priceShift))
}

/** One year's own frame for its lines: the year's calendar year (its marketplace coverage year), its filing, the
 *  Medicare schedule compared for the year as an income year (`irmaaScheduleAsCompared(…, the year)`), the year's own
 *  ACA table (`undefined` where the year is not priced on the marketplace) and the people living. */
export interface LineFrame {
  readonly calendarYear: number
  /** The run's higher-inflation shift (the engine-stresses plan's KTD6.2; 0 without it), for the marketplace limit's
   *  poverty row. REQUIRED. */
  readonly priceShift: PriceShift
  readonly filing: FilingStatus
  readonly irmaaSchedule: ComparedIrmaaSchedule
  readonly acaTable: AcaApplicablePercentageTable | undefined
  readonly livingCount: number
}

/** Each line's value in a year's own frame (the `lineValueFor` family's one entry by id): the line's last safe
 *  dollar, `null` only for the marketplace limit where the year's rules carry none (healthcare off, or the enhanced
 *  regime). Never the aim (that is {@link lineAim}). */
export function lineValueFor(line: ConversionLine, frame: LineFrame): number | null {
  if (isBracketTopLine(line)) return bracketTopLineValue(line, frame.filing, frame.calendarYear, frame.priceShift)
  if (isMedicareLine(line)) return medicareLineValue(line, frame.irmaaSchedule, frame.filing)
  return frame.acaTable === undefined ? null : marketplaceLimitLineValue(frame.acaTable, frame.livingCount, frame.calendarYear, frame.priceShift)
}

/** The dollar a fill aims at on a Medicare tier — the one home of the Medicare aim (KTD7), read by {@link lineAim},
 *  the bracket-fill order's Medicare rail ({@link irmaaStepFillHeadroom}) and the solver's Medicare anchors
 *  (`solver/candidates.ts`). THE PUBLISHED-LINE AIM (gap 6's U5, council `wf_db3f07a5-428`): the line a year's income
 *  meets is printed the November after that year, after its conversion is done, so the tool aims at the last safe dollar
 *  of the line already printed — bill Y + 1's for income year Y (`schedule.publishedLines`, the same builder one bill
 *  year earlier over year Y's price level) — by the same last-safe rule as {@link irmaaTierStepLine}. A year at its aim
 *  draws the surcharge only if prices fall between the two Augusts or the law changes. Never above the line's own last
 *  safe dollar: a year whose prices fell would print a line over the next one, and the aim is then the line itself.
 *  `lastSafeMagi` and every bill and predicate reader stay on the line (the step card's first dollar over is
 *  `lastSafeMagi + 1`). */
export function medicareTierAim(schedule: ComparedIrmaaSchedule, tierIndex: number, filing: FilingStatus): number {
  const step = irmaaTierStepLine(schedule, tierIndex, filing)
  const printed = schedule.publishedLines[tierIndex]
  if (printed === undefined) {
    throw new Error(`[magiLandscape] medicareTierAim: no published line for tier ${tierIndex} (the schedule carries ${schedule.publishedLines.length})`)
  }
  const line = filing === 'mfj' ? printed.mfjMagiThreshold : printed.singleMagiThreshold
  const lastSafe = schedule.tiers[tierIndex]!.lowerBoundInclusive ? line - schedule.oneNominalDollarReal : line
  return Math.min(lastSafe, step.lastSafeMagi)
}

/** The dollar a fill to `line` aims at (KTD7): on a Medicare line the last safe dollar of the line already printed
 *  ({@link medicareTierAim}, U5's published-line aim). A bracket top and the marketplace limit are published before the
 *  year's conversion, so their aim IS their value. `null` exactly where {@link lineValueFor} is. */
export function lineAim(line: ConversionLine, frame: LineFrame): number | null {
  if (isMedicareLine(line)) return medicareTierAim(frame.irmaaSchedule, medicareLineTierIndex(line), frame.filing)
  return lineValueFor(line, frame)
}

/**
 * The committed-frame room to a CHOSEN bracket top (KTD4 step 1): the largest fill keeping ordinary taxable income
 * ({@link taxableIncomeAtFill}, the figure the brackets read) at or under the line's top, whichever band the
 * committed income sits in. Never {@link bracketEdgeFillHeadroom}, which stops at the NEXT edge above the income, so a
 * 22%-top plan in the 12% band would stop at the 12% top. Committed income already over the top ⇒ an explicit $0.
 * Crossing bound as the edge rail's: taxable(f) ≥ f − D₀, so f = top + D₀ + 1 provably crosses.
 */
export function bracketTopFillRoom(c: CommittedYearIncome, line: BracketTopLine): number {
  const top = bracketTopLineValue(line, c.filing, c.calendarYear, c.priceShift) // the aim is the value: a bracket top is no forecast (KTD7)
  if (taxableIncomeAtFill(c, 0) > top) return 0
  const d0 = deductionCeiling(c.filing, c.count65, c.calendarYear, c.priceShift, c.committedItems)
  return largestFillWithin((f) => taxableIncomeAtFill(c, f), top, top + d0 + 1 + boundSlack(c))
}

/**
 * The committed-frame room to a CHOSEN Medicare line (KTD4 step 1): the largest fill keeping this year's IRMAA income
 * ({@link irmaaMagiAtFill}) at or under the line's aim ({@link medicareTierAim}), whichever tier the committed income
 * sits under. Never {@link irmaaStepFillHeadroom}, which stops at the NEXT step above the income. The schedule must be
 * the one compared for `c.calendarYear` (a desynced clock fails loud). Committed income already past the aim ⇒ an
 * explicit $0 (KTD7). Crossing bound: irmaaMagi(f) ≥ ordinary(f) ≥ f, so f = aim + 1 provably crosses.
 */
export function medicareLineFillRoom(c: CommittedYearIncome, line: MedicareLine, schedule: ComparedIrmaaSchedule): number {
  if (schedule.comparedAtMagiYear !== c.calendarYear) {
    throw new Error(
      `[magiLandscape] medicareLineFillRoom: the schedule is compared for MAGI year ${schedule.comparedAtMagiYear}, the committed income is ${c.calendarYear}'s`,
    )
  }
  assertSameFrame('medicareLineFillRoom', c, schedule)
  const aim = medicareTierAim(schedule, medicareLineTierIndex(line), c.filing)
  if (irmaaMagiAtFill(c, 0) > aim) return 0
  return largestFillWithin((f) => irmaaMagiAtFill(c, f), aim, aim + 1 + boundSlack(c))
}

/**
 * The committed-frame room to a chosen line, by id, in the committed year's own frame: a bracket top through
 * {@link bracketTopFillRoom}, a Medicare line through {@link medicareLineFillRoom}, the marketplace limit through
 * {@link acaCliffFillHeadroom} at its aim. `null` where the line has no value in the frame ({@link lineValueFor}).
 * The frame must be the committed year's own (its filing; its compared schedule is checked by the Medicare helper).
 */
export function lineFillRoom(c: CommittedYearIncome, line: ConversionLine, frame: LineFrame): number | null {
  if (frame.filing !== c.filing) {
    throw new Error(`[magiLandscape] lineFillRoom: the frame files ${frame.filing}, the committed income ${c.filing} — one year's frame`)
  }
  if (isBracketTopLine(line)) return bracketTopFillRoom(c, line)
  if (isMedicareLine(line)) return medicareLineFillRoom(c, line, frame.irmaaSchedule)
  const limit = lineAim(line, frame)
  return limit === null ? null : acaCliffFillHeadroom(c, limit)
}
