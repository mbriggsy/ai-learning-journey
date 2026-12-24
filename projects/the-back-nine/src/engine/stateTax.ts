/**
 * The PURE per-state income-tax primitive (the state-tax unit) — a SECOND, parallel income-tax
 * system that folds into the SAME per-year gross-up fixed point as the federal `taxCore` family
 * ({@link taxOverlay.solveGrossWithdrawal}, a second addend INSIDE the fixed point, never bolted on
 * after convergence). It is the structural sibling of `taxCore.ts`: a deterministic function of the
 * year's already-converged income channels + filing + calendar year + household age context, reading
 * ONLY the canonical year-keyed state constants (architecture §8 — a dated figure is never re-typed;
 * the copyGuard greps for the bare rate/deduction tokens, so this module references them ONLY through
 * the S1 lookups {@link stateRateForYear} / {@link stateStandardDeductionFor}, never as literals).
 *
 * THE STATE BASE IS NOT THE FEDERAL BASE (the correctness trap the broad brush ignored, recon §4):
 * the roster's income-tax states EXEMPT Social Security entirely and tax long-term capital gains as
 * ORDINARY income (no 0/15/20 preferential schedule), so a state rate can NEVER be applied to the
 * federal taxable figure. Each state assembles its OWN base from the converged channels, per its
 * per-figure treatment flags:
 *   - NC (`federal-agi-derived`): (pre-tax distribution + conversion + ongoing other-income + realized
 *     gain) − the NC standard deduction for the year's filing status (statute-frozen, so DEFLATED to the
 *     year's real dollars by `cumulativePriceIndex`), floored at 0, × the flat rate.
 *     SS never enters (the (b)(3) subtraction ⇒ `ssTreatment: 'exempt'`), so the NC state term rides
 *     WITHOUT the ×1.85 federal SS-torpedo (the k-invariant, insights 006/007).
 *   - PA (`class-based`): NEVER a rate on the federal AGI. At/above the qualified age (59½) the
 *     retirement-plan distribution AND the Roth conversion are EXEMPT — only the taxable-account
 *     income (ongoing other-income + realized gain) is taxed at the flat rate, no standard deduction.
 *     BELOW the qualified age the conservative arm taxes the distribution + conversion too (the
 *     under-59½ conversion exemption could not be primary-pinned; the date route can reach those ages).
 *   - A home sale's gain (gap 5's KTD7) rides two channels of its own, never `realizedGain`: NC taxes the federal
 *     slice of an excludable sale and the whole gain of any other; PA exempts an excludable sale whole (no dollar
 *     limit) and taxes any other's whole gain at the flat rate.
 *   - A brokerage account's yearly taxable interest and dividends (the yearly yield build's KTD6) ride one channel of
 *     their own: NC and PA tax them at the flat rate at any age. Tax-free interest is never on it.
 *   - What lowers federal income lowers a `federal-agi-derived` base too: the year's part of a loss carried in from past
 *     years, and a gift sent straight from an IRA, which is in no part of it. NC then takes the larger of its standard
 *     deduction and its own itemized list, whatever the federal return took. PA carries no loss forward, keeps the gift as a
 *     withdrawal and has no list.
 *   - FL (`no-income-tax`): a STRUCTURAL literal 0 — no base arithmetic at all, so a priced-$0 state is
 *     byte-identical to an absent state (the FL honesty demonstration; never a computed-then-zeroed
 *     value that would perturb the reduce-to-spine float lineage).
 *
 * PURE: no entropy/clock/environment (the engine-purity lint covers `src/engine/**`); zero draws
 * (CRN-safe). Its fixtures are DND-012 externally derived (hand-computed from each state DOR worksheet
 * + the canonical constants, NEVER from this function's own output).
 */
import {
  STATE_TAX_PROFILES,
  isPricedState,
  stateItemizedHomeCostsCapFor,
  stateRateForYear,
  stateStandardDeductionFor,
  type PricedState,
  type StateBaseSystem,
  type StateIncomeTreatment,
} from '@engine/constants'
import type { FilingStatus, ItemizedYear, OverlayParams, RetirementState } from '@shared/model'
import { stateItemizedCeiling, stateItemizedDeduction } from '@engine/itemized'
import { cumulativePriceIndex, type PriceShift } from '@engine/priceIndex'

// Compile-time guard: every PRICED state is a member of the shared persistable roster vocabulary
// (model.ts owns the vocab; the engine owns the priced subset — they must not drift). A future
// deferred state added to PRICED_STATES that was never added to STATE_ROSTER fails to compile here.
type _PricedInRoster = PricedState extends RetirementState ? true : never
const _pricedInRoster: _PricedInRoster = true
void _pricedInRoster

/**
 * The year's already-converged income channels + household context the state tax reads. Bundled into
 * ONE named object so the several same-typed scalars can never be silently transposed at the call site
 * (the {@link GrossUpContext} / {@link TaxYearInputs} discipline — a positional swap would compile
 * clean and mis-tax the year, the calm-but-wrong class). Every channel is the SAME floored value the
 * federal primitive reads on the converging pass, so the state term stays inside the one 1-D fixed point.
 */
export interface StateTaxYearContext {
  /** A PRICED state (the caller keys on `isPricedState` membership BEFORE constructing this — an
   *  unbuilt/absent state takes the structural `+ 0` branch and never reaches here). */
  readonly state: PricedState
  /** The year's resolved filing status (survivor-aware; selects the NC standard deduction). */
  readonly filing: FilingStatus
  /** The sim year's CALENDAR year (`startCalendarYear + t`) — CONSUMED at the rate lookup (insight
   *  074) so a future pinned NC step-down actually prices instead of being a dead narration note. */
  readonly calendarYear: number
  /** Higher inflation (the engine-stresses plan's KTD6.2, `SimulationParams.inflationShift`): the run's price shift, read
   *  where the state's frozen standard deduction is deflated. REQUIRED (0 without the stress), so no caller can price a
   *  stress copy's year on the law's price path. */
  readonly priceShift: PriceShift
  /** Pre-tax distribution this year = `max(spending pre-tax draw, RMD)` — the ordinary retirement-plan
   *  income. NC taxes it; PA taxes it only BELOW the qualified age. */
  readonly pretaxDistribution: number
  /** The Roth-conversion taxable amount (the ranking-relevant lever). NC taxes it in full at the flat
   *  rate; PA at the qualified age costs $0 (the key PA-vs-NC asymmetry). */
  readonly conversion: number
  /** R40 ongoing other taxable income (pension / rental / annuity / pre-2019 alimony taxable portion).
   *  Taxed flat by BOTH NC (in AGI) and PA (as a taxable class — conservative: an eligible-plan pension
   *  would be PA-exempt at the qualified age, but the generic stream can't distinguish, so it is taxed;
   *  the constants note names this). No per-figure treatment flag — always in the flat base for a
   *  priced income-tax state, regardless of age. */
  readonly ongoingTaxable: number
  /** The realized long-term capital gain — folded into the flat ORDINARY base (no LTCG preference in
   *  NC/PA; `capGainsTreatment: 'taxed-ordinary'`). */
  readonly realizedGain: number
  /** The FEDERALLY-taxable Social-Security portion — EXEMPT for the whole v1 roster (`ssTreatment`),
   *  so it contributes 0 and the state term rides WITHOUT the federal ×1.85 torpedo. Passed (not
   *  dropped at the call site) so the treatment flag is the single home of the exemption + a future
   *  SS-taxing state would need only the flag flipped (and a k re-derivation — see the overlay comment). */
  readonly ssBenefitTaxable: number
  /** The MINIMUM integer age among the household's LIVING members this year — the household-granularity
   *  qualified-age gate for a `taxed-if-under-qualified-age` (class-based) state. The aggregate pre-tax
   *  draw + the conversion are NOT per-person-attributable at the coupling point (recon §5: the
   *  conversion is an AGGREGATE scalar; the spending pre-tax draw is aggregate too), so PA grants the
   *  retirement/conversion exemption ONLY when EVERY living member has attained the qualified age
   *  (min ≥ qualifiedAge). A mixed-age household is TAXED — OVERSTATES PA tax, the conservative
   *  direction, never the optimistic understatement sin. NC/FL ignore it (`qualifiedAge` is null).
   *  Integer-age proxy for 59½ (the engine's ±1yr age is integral): the gate fires at age 60, one year
   *  conservative vs the true mid-year 59½ crossing — overstating PA tax in the boundary year. */
  readonly minLivingAge: number
  /** The working-year tax floor (2026-10-20, KTD7): a §7-CLAMPED working year's outside ordinary
   *  income — the household's taxable pay + clamped ongoing taxable + its entered working-year
   *  investment income (B + I, the state taking I ONCE, as ordinary). PRESENCE-keyed: ABSENT ⇒ the
   *  literal pre-floor base. Read ONLY by a `federal-agi-derived` state (NC — AGI carries the wages;
   *  G.S. 105-153.3(1) / 105-153.4(a), no 401(k) add-back), where it sits inside the base the standard
   *  deduction reduces. A `class-based` state (PA) ignores it STRUCTURALLY: PA taxes compensation at
   *  the same flat rate with no deduction (61 Pa. Code §101.6(c)(7)–(8)), so the increment over it is
   *  pay-invariant and ignoring it keeps PA exact — true only because Schedule SP Tax Forgiveness is
   *  OUT (the constants note's caveat). FL is the structural 0. The CALLER owns the subtraction
   *  (`taxOverlay.workingYearStateCharge`) — this function only prices the base it is handed. */
  readonly clampedOrdinaryBase?: number
  /** An inherited IRA's withdrawals this pass (the Act 5 plan's U12/KTD23): the paced amount, the last-source
   *  draw above it and any income the ledger books with no balance. Their OWN channel, priced by the profile's
   *  `inheritedDistributionTreatment` (NC taxes them as ordinary income, PA exempts them at any age, FL is the
   *  structural 0) — never `pretaxDistribution` (PA's 59½ gate) or `ongoingTaxable` (PA's flat base).
   *  PRESENCE-keyed: absent ⇒ the literal base without it. */
  readonly inheritedDistribution?: number
  /** A home sale's gain this year (gap 5's plan, KTD7), split by whether the sale may leave its gain out: the
   *  federally taxed slices of the year's excludable sales (`homeSaleTaxableGain`'s `taxedReal`), priced by the
   *  profile's `homeSaleGainExcludableTreatment` (NC taxes them; PA exempts them whole, its exclusion having no dollar
   *  limit; FL is the structural 0) ... The CALLER sums each channel over the year's sales with every sale's gain
   *  already floored at $0 (a loss on one home never offsets another's gain). Never `realizedGain`, the draws' own
   *  gains, which PA taxes: an excluded gain there would be taxed. PRESENCE-keyed: absent ⇒ the literal base. */
  readonly homeSaleGainExcludable?: number
  /** ... and the whole gains of the year's other sales (`wholeGainReal`; with no exclusion it is their federal slice
   *  too), priced by `homeSaleGainNotExcludableTreatment` (NC and PA both tax them, PA with no 59½ gate). */
  readonly homeSaleGainNotExcludable?: number
  /** A brokerage account's yearly TAXABLE interest and dividends (the yearly yield build's U4, KTD6 step 5): the yield's
   *  ordinary part, qualified dividends and capital-gain distributions, summed by the caller. Priced by the profile's
   *  `taxableYieldTreatment` (NC and PA at the flat rate at any age, FL the structural 0), inside the base the deduction
   *  reduces. Never `realizedGain` (the draws' own gains) nor `ongoingTaxable` (PA's clamped-year check reads that).
   *  Tax-free interest is never handed here: it enters no state's base (R11). PRESENCE-keyed: absent ⇒ the literal base. */
  readonly taxableYield?: number
  /** What a loss carried in from past years took off this year's gains and off its other income, one sum (`capitalLoss.ts`'s
   *  split). Read by a `federal-agi-derived` state alone (NC: G.S. 105-153.4(a) starts from federal AGI, and no change in
   *  105-153.5 or 105-153.6 names a capital loss). A `class-based` state ignores it: PA carries no loss forward and sets no
   *  class's loss against another's income. PRESENCE-keyed: absent ⇒ the literal base. */
  readonly capitalLossTaken?: number
  /** The year's gifts sent straight from an IRA, which `pretaxDistribution` never holds. Federal AGI leaves them out, so a
   *  `federal-agi-derived` state does too (NC added them back for 2014 through 2018 alone, G.S. 105-153.5(c2)(3)). A
   *  `class-based` state counts them as the withdrawal they are (B9 has not read PA's own rule, so it takes the costlier
   *  side). PRESENCE-keyed. */
  readonly iraGift?: number
  /** The year's deductible costs, for a state with an itemized list of its own ({@link stateItemizedDeduction}; its `stateTax`
   *  is never read here). The state takes the larger of the list and its standard deduction. PRESENCE-keyed: absent, or a
   *  list no larger ⇒ the standard deduction, to the bit. */
  readonly items?: ItemizedYear
  /** Higher taxes (the engine-stresses plan's KTD5, `SimulationParams.taxRateFactor`): the multiple of the state's rate a
   *  stress copy charges. PRESENCE-keyed: absent ⇒ the law's rate. */
  readonly rateFactor?: number
}

/** How much of the clamped working year's outside ordinary income enters the state's base, by its
 *  base system (the working-year tax floor, KTD7). Exhaustive like {@link includeByTreatment}: a new
 *  base system must choose its rule here, never fall to a silent 0 (tsc holds the door). */
function includeClampedBase(amount: number, system: StateBaseSystem): number {
  switch (system) {
    case 'federal-agi-derived':
      return amount
    case 'class-based':
    case 'no-income-tax':
      return 0
    default: {
      const never: never = system
      throw new Error(`unhandled state base system ${String(never)}`)
    }
  }
}

/** What a past loss takes off the state's base, by its base system. Exhaustive, as {@link includeClampedBase} is. */
function lossOffBase(amount: number, system: StateBaseSystem): number {
  switch (system) {
    case 'federal-agi-derived':
      return amount
    case 'class-based':
    case 'no-income-tax':
      return 0
    default: {
      const never: never = system
      throw new Error(`unhandled state base system ${String(never)}`)
    }
  }
}

/** How much of a gift sent straight from an IRA the state counts as a withdrawal, by its base system. Exhaustive likewise. */
function giftInBase(amount: number, system: StateBaseSystem): number {
  switch (system) {
    case 'class-based':
      return amount
    case 'federal-agi-derived':
    case 'no-income-tax':
      return 0
    default: {
      const never: never = system
      throw new Error(`unhandled state base system ${String(never)}`)
    }
  }
}

/** How much of a channel enters the state's flat ordinary base under its per-figure treatment flag.
 *  `taxed-if-under-qualified-age` is the ONLY age-gated case (PA's 59½ retirement-plan gate — EXEMPT
 *  at/after the qualified age, TAXED below it, the conservative arm). */
function includeByTreatment(amount: number, treatment: StateIncomeTreatment, qualified: boolean): number {
  switch (treatment) {
    case 'exempt':
    case 'none':
      return 0
    case 'taxed-ordinary':
      return amount
    case 'taxed-if-under-qualified-age':
      return qualified ? 0 : amount
    default: {
      // Exhaustive by construction: a new StateIncomeTreatment member (a future graduated or
      // partially-excluded regime) must pick its inclusion rule HERE, never fall to a silent 0
      // (the optimistic direction) — tsc holds the door (the ultramode review fold, 2026-07-15).
      const never: never = treatment
      throw new Error(`unhandled state income treatment ${String(never)}`)
    }
  }
}

/**
 * The household's state income tax for one converged year (real $). Folds into the gross-up fixed
 * point as a second addend beside the federal `ordinaryPlusCapitalGainsTax` — so the cash a year needs
 * is grossed up to net spending AFTER the state tax the withdrawal triggers, jointly with federal.
 *
 * A no-income-tax state (FL) is a STRUCTURAL literal 0 (early return, no base arithmetic) so a
 * priced-$0 state is byte-identical to an absent state. Never a negative tax (the base floors at 0).
 */
export function stateIncomeTax(ctx: StateTaxYearContext): number {
  const profile = STATE_TAX_PROFILES[ctx.state]
  // A no-income-tax state (FL): a literal, structural 0 — NO base arithmetic, so `+ 0` is an exact
  // IEEE no-op and FL is byte-identical to an absent state (the honesty demonstration, not a
  // computed-then-zeroed value).
  if (profile.rateSchedule === null) return 0
  // Household-granularity qualified-age gate: qualified iff EVERY living member has attained the
  // state's qualified age (min living age ≥ it). NC has no gate (qualifiedAge null ⇒ always "qualified",
  // but NC's treatments are `taxed-ordinary`, which ignores the flag).
  const qualified = profile.qualifiedAge === null || ctx.minLivingAge >= profile.qualifiedAge
  const pretaxDistribution =
    ctx.iraGift === undefined ? ctx.pretaxDistribution : ctx.pretaxDistribution + giftInBase(ctx.iraGift, profile.baseSystem)
  const baseBeforeLoss =
    includeByTreatment(pretaxDistribution, profile.retirementIncomeTreatment, qualified) +
    includeByTreatment(ctx.conversion, profile.conversionTreatment, qualified) +
    includeByTreatment(ctx.realizedGain, profile.capGainsTreatment, qualified) +
    includeByTreatment(ctx.ssBenefitTaxable, profile.ssTreatment, qualified) +
    // Ongoing other-income has no per-figure flag — both NC (AGI) and PA (taxable class) tax it flat,
    // regardless of age. It sits INSIDE the base the standard deduction reduces (matters only for NC;
    // PA's deduction is $0).
    ctx.ongoingTaxable +
    // The working-year floor's outside income (KTD7) — `+ 0` exactly when absent or ignored by the
    // base system, so every pre-floor call and every PA / FL call prices the literal pre-floor base.
    (ctx.clampedOrdinaryBase === undefined ? 0 : includeClampedBase(ctx.clampedOrdinaryBase, profile.baseSystem)) +
    // An inherited IRA's withdrawals (U12) on their own channel — `+ 0` exactly when no ledger rides.
    (ctx.inheritedDistribution === undefined
      ? 0
      : includeByTreatment(ctx.inheritedDistribution, profile.inheritedDistributionTreatment, qualified)) +
    // A home sale's gain (gap 5's KTD7) on its two channels, inside the base the deduction reduces (NC's AGI holds
    // it) — `+ 0` exactly when no sale rides, so a year without one prices the literal base.
    (ctx.homeSaleGainExcludable === undefined
      ? 0
      : includeByTreatment(ctx.homeSaleGainExcludable, profile.homeSaleGainExcludableTreatment, qualified)) +
    (ctx.homeSaleGainNotExcludable === undefined
      ? 0
      : includeByTreatment(ctx.homeSaleGainNotExcludable, profile.homeSaleGainNotExcludableTreatment, qualified)) +
    // The yearly yield (the yearly yield build's U4) on its own channel — `+ 0` exactly when no yield rides.
    (ctx.taxableYield === undefined ? 0 : includeByTreatment(ctx.taxableYield, profile.taxableYieldTreatment, qualified))
  // A loss from past years, off the whole base before the deduction, as federal AGI holds it. The floor below stops a base
  // it takes under $0.
  const base = ctx.capitalLossTaken === undefined ? baseBeforeLoss : baseBeforeLoss - lossOffBase(ctx.capitalLossTaken, profile.baseSystem)
  // The statute's deduction is a FROZEN NOMINAL figure (NC: no COLA; PA: none at all), so in the
  // engine's real dollars it shrinks every year — deflated by the ONE price index for this CALENDAR
  // year (identity at the anchor, so year 0 is the statute figure). Subtracting it flat would index
  // what the law froze: the rosy direction, growing with the horizon (the frozen-nominal Tier 0).
  // A future state whose deduction the law INDEXES must not be deflated — flag it on the profile then.
  // Higher taxes (the engine-stresses plan's KTD5): a stress copy's factor scales the rate, never the deduction or the
  // base (ABSENT ⇒ the law's rate, untouched).
  const lawRate = stateRateForYear(ctx.state, ctx.calendarYear)
  const rate = ctx.rateFactor === undefined ? lawRate : lawRate * ctx.rateFactor
  const standardDeduction =
    stateStandardDeductionFor(ctx.state, ctx.filing) / cumulativePriceIndex(ctx.calendarYear, ctx.priceShift)
  const homeCostsCap = ctx.items === undefined ? null : stateItemizedHomeCostsCapFor(ctx.state)
  if (ctx.items === undefined || homeCostsCap === null) return Math.max(0, base - standardDeduction) * rate
  // The list's floors read federal AGI. A state with a list is `federal-agi-derived` and exempts Social Security, so its base
  // before any deduction, with the taxed benefit put back, IS that income.
  const federalAgi = base + ctx.ssBenefitTaxable
  const list = stateItemizedDeduction(ctx.items, federalAgi, homeCostsCap, ctx.calendarYear, ctx.priceShift)
  return Math.max(0, base - Math.max(standardDeduction, list)) * rate
}

/** Can what lowers federal income, or the state's own itemized list, lower this run's state tax? The pricing ledger's
 *  `'state-deductions'` reach, read off a built overlay. A past loss, a gift from an IRA and counted medical costs always
 *  answer yes. A list answers yes where the most it can hold passes the single standard deduction in some year (a couple's
 *  survivor files single). May say yes to a run that never moves, never no to one that does. */
export function stateDeductionsReach(overlay: Pick<OverlayParams, 'retirementState' | 'capitalLossCarryover' | 'itemized'>, firstYear: number, priceShift: PriceShift): boolean {
  const state = overlay.retirementState
  if (state === undefined || !isPricedState(state) || STATE_TAX_PROFILES[state].baseSystem !== 'federal-agi-derived') return false
  if (overlay.capitalLossCarryover !== undefined) return true
  const { itemized } = overlay
  if (itemized === undefined) return false
  if (itemized.iraGiftShareByPerson !== undefined || itemized.medical === true) return true
  const cap = stateItemizedHomeCostsCapFor(state)
  if (cap === null) return false
  return itemized.propertyTaxReal.some((propertyTax, t) => {
    const year = firstYear + t
    const items: ItemizedYear = { propertyTax, stateTax: 0, homeInterest: itemized.homeInterestReal[t] ?? 0, giving: itemized.givingReal, medical: 0 }
    return stateItemizedCeiling(items, cap, year, priceShift) > stateStandardDeductionFor(state, 'single') / cumulativePriceIndex(year, priceShift)
  })
}
