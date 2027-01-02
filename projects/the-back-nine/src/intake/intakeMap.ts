/**
 * intakeMap — the intake→engine param contract (D1; the transitive contract
 * between the single plaintext draft and U1's `SimulationParams`). READ-ONLY
 * over the draft: every aggregate the engine needs (portfolio, stockWeight,
 * buckets, basis, streams) is DERIVED here and never stored (the
 * fidelity-over-duplication rule on CurrentScenario).
 *
 * THE RENDER ANCHOR (D1: "anchored to the engine contract, not a UI-side
 * account list"): the builders return null exactly while
 * `missingRequiredFacts()` is non-empty; the moment it empties, the params they
 * build must be `validateParams`-ACCEPTED — the coupling is pinned by a test
 * (a draft with zero missing facts builds accepting params), so the UI
 * threshold cannot drift from the engine's. Below the anchor the surface shows
 * the input-incomplete placeholder NAMING the missing inputs (and why the tool
 * never makes one up — R36). Engine-side rejections that slip past
 * (the engine's own coverage rules) surface as its defined input-failure /
 * indeterminate — the same placeholder, engine-worded.
 *
 * NO IN-RANGE DEFAULTS (burned/062): an absent required fact is never patched
 * with a plausible value — it is NAMED. Methodology assumptions (market
 * moments, horizon, survivor ratio) are the pre-applied-and-surfaced class,
 * never stand-ins for user facts.
 *
 * THE ESCALATOR (D1 §3b — the single per-age→per-year owner): the household
 * today's-quote scalars split per member by the federal age-curve ratio at
 * the plan's first year, escalate along each member's OWN ages (the age on
 * January 1, `healthOverlay.marketplaceAge`), and the flattened
 * per-year value sums only members pre-65 at t — so the staggered Medicare
 * exit prices the younger spouse's SOLO value between the two 65th birthdays
 * (a flat couple-level scalar misprices direction-indeterminately). Applies to
 * `enrolledPremium` AND `slcsp`; `oopMedical` does NOT step down (B1 cap-only
 * semantics — a 65+ member's out-of-pocket continues). The values are
 * AGE-ANCHORED as-if-retired; `healthcareStreams.ts` window-gates them per
 * candidate (never reshapes — its §3b contract).
 */
import { lumpAfterSale, payoffYearCharge, salePaidLoans, type SalePaidLoan } from './saleCosts'
import { monthsBeforeMedicare } from '@engine/turning65'
import { marketplaceAgeFactor as ageFactor, marketplaceGrowthFactors, medicareExtrasGrowth, outOfPocketGrowthFactors } from '@engine/healthOverlay'
import { cpiGrowth, priceFrameBase, priceShiftPoints, withoutPoints, type PriceShift } from '@engine/priceIndex'
import { inflationRateOf, marketFor, priceFrameOf } from './ownRates'
import {
  expandRothConversion,
  leftOverCapOf,
  type AccountKind,
  type DateSearchOutcome,
  type EnteredAccount,
  type EarlyPayoff,
  type LoanRecord,
  type PersonInputs,
  type SimulationParams,
  type OverlayParams,
  type PersonContributionStreams,
  type RetirementState,
  type TickerClassification,
  type WorkingYearLedger,
} from '@shared/model'
import {
  buildCandidateParams,
  DATE_OFFSET_WINDOW_TOP,
  DATE_SEARCH_PATHS,
  workingYearTaxReach,
  workingYearTaxReachOfRun,
  type DateSearchInput,
} from '@engine/dateSearch'
import { carriedCheckCanMeetAFullYear } from '@engine/earningsTest'
import { personOffsetsFor, survivorMedicalLeanMoves } from '@engine/simulate'
import { benefitPersonOf } from '@engine/benefitYear'
import { spousalPartTurnsOnStartOrCredits } from '@engine/socialSecurityBenefit'
import { workingYearLedger, type WorkingYearDraftEvent } from '@engine/workingYearLedger'
import { cashRealReturn } from '@engine/reference/methodology'
import { findBlendRow, stockWeightForBlend } from '@engine/reference/tickerBlend'
import { medicareCostTrend, medicareExtrasTypicalMonthly } from '@engine/constants/health'
import { planReachesDiscount } from '@engine/acaRegime'
import { isPricedState, type PricedState } from '@engine/constants/stateTax'
import { anyDollar, asksDepositDeducted, depositsInYear, everDeposits } from '@shared/depositSteps'
import { payInCalendarYear } from '@shared/paySteps'
import { deductedDepositsOf } from '@engine/pretaxPremium'
import { stateDeductionsReach } from '@engine/stateTax'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import type { ExposureRead } from '@store/staleness'
import { compileBudget, medicalOwed } from '@budget/budgetToSpending'
import { laterStopFor, runAfterFirstStop, stopAgesOwed, typedStopsFor } from './laterStop'
import { nominalDeflator, ratedLineFactors } from './priceFrame'
import { loanSchedule } from './loanSchedule'
import { careHomeParams, careHomeSaleOf, longTermCareParams } from './longTermCare'
import { countedLoss } from './lossCarryover'
import { countsLifeInsurance, lifeInsuranceParams } from './lifeInsurance'
import { itemizedParamsFor } from './taxDeductions'
import { setWithdrawalsParams } from './setWithdrawals'
import { purchasesAhead, comesEveryYear, purchasesParams, purchaseYears } from './purchases'
import { coverKindOf, coverPriced, holds65Cover, marketplaceFigures, monthsBefore65ThisYear, needsMarketplacePrice, otherCoverPrice, otherPlanAgeStep, pricedAt65 } from './marketplaceFigures'
import { cobraInYear, composeCover, type ComposedCover, type FirstYearCover, type PersonCoverInput } from '@engine/healthcareStreams'
import { annualAdditionsCeilingInYear, contributionCeilingFor, contributionCeilingInYear, depositCeilingOf, isEmployerPlanKind } from './sanity'
import { compileIncomeStreams } from './otherIncome'
import { inheritedFactsProblems, inheritedLedgerParams, isInheritedAccount, type InheritedAccount } from './inheritedIra'
import { oneTimeInflowParams, oneTimeInflowProblems, type OneTimeYearRange } from './oneTimeInflow'
import { planForOne, storedPerson } from './planForOne'
import { countedPia } from './benefitCut'
import { blendedMix } from './householdMix'
import { liveMixPath, mixPartIn, mixPathShare, type LiveMixPath } from './mixPath'
import { taxableYieldProfile, yieldChangeBetween } from './taxableYield'
import { spendingRuleBuild, type SpendingRuleBuild } from './spendingStyle'
import { stopYearsOf, type StopYearBasis, type StopYearWhich } from './stopYears'
// One way only (build 2's KTD2): `workingYearQuote` imports nothing from this module, and the shown-state
// leaf imports no intake module, so neither edge closes a loop.
import { isWorkingYearCostStale, pretaxPremiumsOf, workingYearCostFigure } from './workingYearQuote'
import { LEFT_OVER_CARRIES, leftOverShownState, type LeftOverShownState } from './workingYearLeftOverState'
import { copy, type CopyKey } from '@ui/copy'

// The W figure's one read moved to `workingYearQuote` (KTD2); its other callers keep importing it here.
export { workingYearCostFigure } from './workingYearQuote'

// ---------------------------------------------------------------------------
// kind → bucket / family maps
// ---------------------------------------------------------------------------

/** The groupings `KIND_TO_BUCKET` files an account kind in, in the order the Dashboard and Investment pages draw them
 *  (taxable, then the tax-deferred, then the tax-free, then the inherited IRAs, U13). THE one bucket vocabulary, as `ACCOUNT_KINDS` is the kinds': every
 *  home that chooses by bucket keys a `Record<KindBucket, …>` or walks this list, so a grouping added here fails to
 *  compile in each home until it is named (the Act 5 plan's KTD20, insight 147). */
export const KIND_BUCKETS = ['taxable', 'pretax', 'roth', 'hsa', 'inherited'] as const
export type KindBucket = (typeof KIND_BUCKETS)[number]

/** Exported for the U13 re-entry read-back (ui) — the ONE kind→bucket map; the balance
 *  confirm's per-bucket sums must group exactly the way the engine's buckets do, or the
 *  read-back would disagree with the plan it fronts. */
export const KIND_TO_BUCKET: Readonly<Record<AccountKind, KindBucket>> = {
  '401k': 'pretax',
  '403b': 'pretax',
  'traditional-ira': 'pretax',
  'roth-401k': 'roth',
  'roth-ira': 'roth',
  brokerage: 'taxable',
  hsa: 'hsa',
  'inherited-ira': 'inherited',
}

/** One entered account inside an engine ledger: its place in the draft's account list, its name where the household gave
 *  one, its kind, its owner and its balance. The year-by-year table names each from these, never from the live draft;
 *  the name reaches no engine input. */
export interface SourceAccount {
  readonly index: number
  readonly name?: string
  readonly kind: AccountKind
  readonly ownerIndex: number
  /** It was the late one's, on a plan for the one left: it keeps their name. */
  readonly late?: true
  readonly valueToday: number
}

/**
 * The engine's ledgers and the entered accounts inside each (workbench plan U7, KTD6, R6) — the ONE grouping.
 * `buildOverlay`'s ledger balances are summed from it, and the year-by-year table names each source's accounts
 * from the same call, captured with the run it describes (never from the live draft), so the table's "this source
 * holds these accounts" can never disagree with the balance the engine opened that ledger at (insight 081).
 * Each list keeps the draft's account order: the sums below add in exactly the order they always did.
 * One list per grouping, by the bucket vocabulary itself, so a grouping added to `KIND_BUCKETS` fails to compile here
 * until its accounts have a home (KTD20).
 */
export interface AccountSources extends Readonly<Record<KindBucket, readonly SourceAccount[]>> {
  readonly taxable: readonly SourceAccount[]
  readonly roth: readonly SourceAccount[]
  readonly hsa: readonly SourceAccount[]
  /** Every pre-tax account, the household's one pre-tax total. */
  readonly pretax: readonly SourceAccount[]
  /** Each person's own pre-tax accounts, in the people's order — the per-person ledgers the run keeps. */
  readonly pretaxByPerson: readonly (readonly SourceAccount[])[]
  /** Every inherited IRA, in the draft's order: EACH ITS OWN LEDGER (KTD22, never pooled; 26 CFR 1.408-8(e)), so this
   *  list is a list of sources, never one source's accounts. Never pre-tax: an inherited IRA opens no Roth row (R24). */
  readonly inherited: readonly SourceAccount[]
}

export function accountSources(d: ScenarioDraft): AccountSources {
  const pick = (keep: (a: EnteredAccount) => boolean): SourceAccount[] =>
    d.enteredAccounts.flatMap((a, index) =>
      // A balance still owed (note 27) counts $0 in a total shown; no run reads these while one is owed (`buildParams`).
      keep(a) ? [{ index, ...(a.name !== undefined ? { name: a.name } : {}), kind: a.kind, ownerIndex: a.ownerIndex, ...(a.id !== undefined && d.forOne?.lateIds.includes(a.id) === true ? { late: true as const } : {}), valueToday: a.valueToday ?? 0 }] : [],
    )
  const inBucket = (bucket: KindBucket) => (a: EnteredAccount) => KIND_TO_BUCKET[a.kind] === bucket
  return {
    taxable: pick(inBucket('taxable')),
    roth: pick(inBucket('roth')),
    hsa: pick(inBucket('hsa')),
    pretax: pick(inBucket('pretax')),
    pretaxByPerson: d.people.map((_, i) => pick((a) => a.ownerIndex === i && inBucket('pretax')(a))),
    inherited: pick(inBucket('inherited')),
  }
}

/** A source's opening balance: its accounts summed in the draft's order, from 0. */
export const sourceBalance = (accounts: readonly SourceAccount[]): number =>
  accounts.reduce((s, a) => s + a.valueToday, 0)

// ---------------------------------------------------------------------------
// the missing-required-facts surface (the placeholder's naming source)
// ---------------------------------------------------------------------------

/** WHY a fact stops the answer — the two arms need DIFFERENT WORDS, and collapsing them
 *  ships a false invitation.
 *
 *  `'absent'` is the ordinary arm: the household has not entered this yet, so
 *  "Still needed: … — the tool never guesses these, it prices only what you enter" is exactly
 *  true, and entering it clears the block.
 *
 *  `'unrepresentable'` is the arm where the household HAS answered and the v1 model cannot
 *  carry the answer. Nothing they type will clear it. Rendering that under the same
 *  "still needed / never guesses" frame tells a reader who already answered that they have
 *  not, and invites a retry that CANNOT succeed — the shape filed against
 *  `?seed=failing`'s "adjust a number, or re-open this, to try again". `kindHsa` shipped
 *  under the wrong frame this way: a household entering TWO spouses' HSAs reads
 *  "Still needed: HSA" having entered two. */
export type MissingFactKind = 'absent' | 'unrepresentable'

export interface MissingFact {
  /** Catalog key for the placeholder line naming this input. */
  readonly labelKey: CopyKey
  /** Which person it concerns (absent for household-level facts). */
  readonly personIndex?: 0 | 1
  /** Absent ⇒ `'absent'` (the overwhelmingly common arm; keeps every existing call site
   *  honest without a churn edit). See {@link MissingFactKind}. */
  readonly kind?: MissingFactKind
  /** The record the fact is entered on, where that is one of a list: the account's place in `enteredAccounts`, or the
   *  item's in `oneTimeInflows`, read from the same draft this list was (the pages' doors, `src/ui/missingFactDoors.ts`).
   *  No sentence reads either: two facts that differ only here still share one name. */
  readonly accountIndex?: number
  readonly oneTimeIndex?: number
  /** The calendar year the fact is for, where one of the two look-back incomes is in and only the later one is owed: its
   *  name is then that box's own label (`missingFactName`). */
  readonly year?: number
}

/** Pre-65 OR not-yet-KNOWN age — the ONE ACA-question domain (asked until proven 65+).
 *  EXPORTED because three surfaces must gate on the SAME predicate: this missing-fact list,
 *  the intake step (questions.tsx), and the AssumptionPanel row. A panel that NAMES a fact it
 *  does not HOME is the R7 completeness break this export closes.
 *  NOT interchangeable with `healthcarePriced` below — that one is known-ages-only by design
 *  (an unknown age is not a claim), so do not collapse them. */
export const anyPre65OrUnknown = (d: ScenarioDraft): boolean =>
  planForOne(d).people.some((p) => p.currentAge === undefined || p.currentAge < 65)

const anyNear65 = (d: ScenarioDraft): boolean =>
  d.people.some((p) => p.currentAge !== undefined && p.currentAge >= 64)

/** Is cover before Medicare on this plan's cards: someone under 65, or of an age still unknown, or someone who turns 65 in the plan's
 *  first year whose cover the plan holds something about. A card, never a debt: {@link anyPre65OrUnknown} owns what is owed. */
export const showsCoverBeforeMedicare = (d: ScenarioDraft): boolean => anyPre65OrUnknown(d) || holds65Cover(planForOne(d))

export const isDateRoute = (d: ScenarioDraft): boolean =>
  planForOne(d).people.some((p) => p.workStatus === 'working')

/** The employer-coverage question's ONE domain: someone is still working AND someone else is
 *  already retired and not yet 65.
 *
 *  EXPORTED for the same R7 reason `anyPre65OrUnknown` is (see above) — the missing-fact list,
 *  the intake step, and any surface that names this fact must gate on the SAME predicate, or
 *  the app names a fact it does not home.
 *
 *  WHY EXACTLY THIS SHAPE. `buildHealthcareStreams` zeroes the entered ACA + OOP schedules
 *  across `[0, windowStart)`, `windowStart = max_i retireOffset_i`. On the date route
 *  `dateSearch` re-stamps every STILL-WORKING member's offset to the candidate `Y`
 *  (`retirementAge > currentAge` is its still-working test) and leaves an already-retired
 *  member's own (≤ 0) offset verbatim — so for every candidate `Y ≥ 1` that member's own
 *  pre-65 years are the zeroed ones. The gap is therefore non-empty exactly when a retired
 *  member has pre-65 years left to lose, i.e. `currentAge < 65`.
 *
 *  DELIBERATELY NOT `anyPre65OrUnknown`'s unknown-age arm: an unknown age already blocks the
 *  answer through `birthYearLabel`, so folding it in here would double-name the same block and
 *  ask a question whose own domain is not yet known. Once the age lands, this fires on the
 *  next evaluation.
 *
 *  SPINE ROUTE IS UNAFFECTED, PROVEN STRUCTURALLY, NOT ASSUMED: `buildHealthcareStreams` has
 *  exactly ONE production caller (`dateSearch.ts`), and `buildSpineParams` returns null on the
 *  date route — so no spine run can carry a window-gated stream. */
export const anyRetiredPre65WhileAnotherWorks = (d: ScenarioDraft): boolean =>
  isDateRoute(d) &&
  d.people.some((p) => p.workStatus === 'retired' && p.currentAge !== undefined && p.currentAge < 65)

/** The one who stopped, before 65, with cover of their OWN while the other works (the plan at work does not cover them), or null. */
export function ownCoverPerson(d: ScenarioDraft): 0 | 1 | null {
  if (d.passed !== undefined || !isDateRoute(d) || d.health.employerPlanCoversRetiredMember !== false) return null
  // Someone who turns 65 in the plan's first year counts while B9 prices the months before their birthday (`pricedAt65`).
  const i = d.people.findIndex((p, n) => p.workStatus === 'retired' && coverPriced(d, n))
  return i < 0 ? null : (i as 0 | 1)
}

/** {@link ownCoverPerson}, where that cover is or becomes the marketplace's: the ones asked whether they could join the plan at
 *  work and what they earn from money outside the accounts. ONE test, for the owed facts, the drawer's boxes and the run. */
export function ownMarketplaceCover(d: ScenarioDraft): 0 | 1 | null {
  const i = ownCoverPerson(d)
  return i !== null && needsMarketplacePrice(coverKindOf(d.health, i)) ? i : null
}

/** Can a working year's income move a marketplace discount: the one who stopped has cover of their own there, and could not join
 *  the plan at work. */
export const discountWhileWorking = (d: ScenarioDraft): boolean => ownMarketplaceCover(d) !== null && d.health.couldJoinPlanAtWork === false

/** Every required user-fact still absent for the CURRENT route. Empty ⇒ the
 *  builders produce engine-accepted params (the coupling test pins this). */
/** On a plan where one of the two has passed: the facts of the plan for the one left, with those of the late one's Social
 *  Security record. Every index is the HANDED plan's own: the stored plan's places for the stored plan, and, for a plan already
 *  for one, 0 for the one left and 1 for the one who passed (`missingFactDoors.ts` turns those into the stored places). */
export function missingRequiredFacts(typed: ScenarioDraft): readonly MissingFact[] {
  const d = planForOne(typed)
  const one = d.forOne
  const facts = factsOwed(d)
  if (one === undefined) return facts
  const all = [...facts, ...one.owed.map((f): MissingFact => ({ labelKey: LATE_FACT_LABEL[f], personIndex: 1 }))]
  if (d === typed) return all
  return all.map((f) => ({
    ...f,
    ...(f.personIndex !== undefined ? { personIndex: storedPerson(d, f.personIndex) } : {}),
    ...(f.accountIndex !== undefined ? { accountIndex: one.accountFrom[f.accountIndex]!, personIndex: typed.enteredAccounts[one.accountFrom[f.accountIndex]!]!.ownerIndex as 0 | 1 } : {}),
    ...(f.oneTimeIndex !== undefined ? { oneTimeIndex: one.oneTimeFrom[f.oneTimeIndex]! } : {}),
  }))
}

const LATE_FACT_LABEL = { birthYear: 'birthYearLabel', pia: 'ssAmountLabel', socialSecurityClaimAge: 'ssClaimLabel' } as const

function factsOwed(d: ScenarioDraft): readonly MissingFact[] {
  const out: MissingFact[] = []
  const dateRoute = isDateRoute(d)

  d.people.forEach((p, idx) => {
    const i = idx as 0 | 1
    if (p.workStatus === undefined) out.push({ labelKey: 'workStatusLegend', personIndex: i })
    if (p.birthYear === undefined) out.push({ labelKey: 'birthYearLabel', personIndex: i })
    // currentAge is derived from birthYear at entry (questions.tsx); a present
    // birthYear with an absent currentAge would be a writer bug the gate must
    // catch, so buildPeople's `currentAge!` stays honest — the render anchor is
    // "no missing ⟹ validateParams accepts", which requires an integer currentAge.
    else if (p.currentAge === undefined) out.push({ labelKey: 'birthYearLabel', personIndex: i })
    if (p.sex === undefined) out.push({ labelKey: 'sexLegend', personIndex: i })
    if (p.workStatus === 'working' && p.earnedIncomeReal === undefined)
      out.push({ labelKey: 'salaryLabel', personIndex: i })
    if (p.workStatus === 'retired' && p.retirementAge === undefined)
      out.push({ labelKey: 'stopAgeLabel', personIndex: i })
    if (p.pia === undefined) out.push({ labelKey: 'ssAmountLabel', personIndex: i })
    if (p.socialSecurityClaimAge === undefined)
      out.push({ labelKey: 'ssClaimLabel', personIndex: i })
    // C3 → B: working-year investment income is its own required fact (an explicit 0, never a
    // silent skip). The PAY half is the already-required salary (`salaryLabel` above) — not
    // re-asked; the IRMAA override derives it (`buildDateInput`).
    if (dateRoute && p.workStatus === 'working' && d.health.workingYearInvestmentByPerson?.[i] === undefined)
      out.push({ labelKey: 'workInvestmentLabel', personIndex: i })
  })

  // W, what a year costs while someone still works (council wf_4e81f0de-84e, 2026-12-09: "withhold"). On the date route
  // a run without it draws nothing from savings in a working year, as if pay covered every cost, so it can show a date
  // years early or one the run with W never finds. So it is asked, never noted around (D7): one household fact, named by
  // its card's own title, entered on the working-years card. Keyed on the ONE carriage rule
  // (`carriesWorkingYearCost`, the rule `buildDateInput` lands W by), never on presence alone: a typed $0 never rides, so
  // it is still owed. A STALE W is not missing: the engine keeps using the last figure the household gave (R4), the
  // stale standing line says so, and the `working-cost-unanswered` gate asks on the drawer's Save. The codec keeps W
  // optional, so a plan can be saved while it is owed.
  if (dateRoute && !carriesWorkingYearCost(d)) out.push({ labelKey: 'profileWorkingCostName' })
  // The ages they typed to stop at, where they can't run as they stand: no run is built on a guess at the rest of them.
  if (dateRoute && stopAgesOwed(d)) out.push({ labelKey: 'profileRetirementAgeName' })

  // NOT-VALIDLY-PRESENT, not merely present (the hawk's widened F9 gate, council
  // 2026-07-08): the engine ACCEPTS a $0 spend (validateParams `x >= 0` — a legitimate
  // degenerate for CRN draw isolation), so a zeroed/garbage spend that slipped past the
  // field rule would render a confident "over-funded" verdict on a household spending
  // nothing — the rosiest calm-but-wrong. One NaN-safe clause catches undefined, 0,
  // negative, and NaN alike (`!(x > 0)`). Named by its card's own title, as W and the medical figure are (note 40).
  {
    const s = d.annualSpendingReal
    if (s === undefined || !(s > 0)) out.push({ labelKey: 'profileKindLiving' })
  }

  // The out-of-pocket medical figure, once there is spending. Under a governing budget (the register's *A budget household that leaves the
  // out-of-pocket card blank…*, measured 2026-12-10 through the app's own calls). The compile adds the figure ON TOP of the
  // lines (`compileBudget`) and the budget's help tells the household to give those costs no line, so a blank card ran
  // with none of them in any year: on `dip` the date read year 5 blank against year 6 with $4,000 typed and year 7 with
  // $8,000, and on `budget` the odds read 85.9% blank against 70.1% with its own $6,000. So it is asked, never noted
  // around (D7, insight 178): a typed $0 is an answer, a blank is owed, named by its card's own title. With NO budget
  // the spending figure holds the cost, and what a blank leaves out is how fast it rises over other prices, so that
  // answer read too good as well: owed there too (his sit-down's note 34). Before any spending is in, the spending above
  // is what the card owes.
  if (medicalOwed(d.budget, d.annualSpendingReal, d.health.oopMedicalAnnual)) out.push({ labelKey: 'profileMedicalName' })

  // The date needs a POSITIVE portfolio to test (the engine rejects a $0 start
  // with the accumulation construct present — simulate.ts §C2); a $0-balance
  // account would pass a presence check yet every candidate would reject → an
  // empty-missing dead-end. Require a positive total. The spine's $0 flows to an
  // honest 0-of-10 instead (no construct ⇒ no reject). An account still owing its balance is named below instead, so a
  // lone one added on Savings never reads as "add an account" too.
  const owesBalance = d.enteredAccounts.some((a) => a.valueToday === undefined)
  if (dateRoute && !owesBalance && d.enteredAccounts.reduce((s, a) => s + (a.valueToday || 0), 0) <= 0)
    out.push({ labelKey: 'addAccount' })

  // An account added on Savings is saved with its deposits and no balance (his sit-down's note 27): the balance is owed,
  // asked on Net Worth, and no run starts without it.
  d.enteredAccounts.forEach((a, accountIndex) => {
    if (a.valueToday === undefined) out.push({ labelKey: 'accountValueLabel', personIndex: a.ownerIndex as 0 | 1, accountIndex })
  })

  // Brokerage basis: required per entered taxable account (no safe default).
  d.enteredAccounts.forEach((a, accountIndex) => {
    if (a.kind === 'brokerage' && a.basis === undefined)
      out.push({ labelKey: 'accountBasisLabel', personIndex: a.ownerIndex as 0 | 1, accountIndex })
  })

  // Every entered account needs a resolvable blend: a recognized ticker, a
  // household classification for a missed ticker, or the per-account manual
  // blend (burned/062 — never a silent default).
  d.enteredAccounts.forEach((a, accountIndex) => {
    if (resolveBlend(a, d.tickerClassifications) === null)
      out.push({ labelKey: 'classifierLegend', personIndex: a.ownerIndex as 0 | 1, accountIndex })
  })

  // The ACA quote pair: REQUIRED for any household with a pre-65 member, and equally for a
  // not-yet-KNOWN age (the question is asked until the household is proven 65+) — absent
  // coverage prices healthcare at zero, the optimistic cardinal direction.
  if (d.people.some((p, i) => (p.currentAge === undefined || p.currentAge < 65) && needsMarketplacePrice(coverKindOf(d.health, i)))) {
    const { enrolled, slcsp } = marketplaceFigures(d)
    if (enrolled === undefined) out.push({ labelKey: 'enrolledPremiumLabel' })
    if (slcsp === undefined) out.push({ labelKey: 'slcspLabel' })
  }

  // Another plan than the marketplace (schema version 39): its price is owed, 0 included as an answer.
  d.people.forEach((p, i) => {
    const cover = d.health.preMedicareCoverByPerson?.[i]
    if (p.currentAge !== undefined && p.currentAge < 65 && cover !== undefined && cover.kind !== 'marketplace' && cover.premiumMonthlyToday === undefined)
      out.push({ labelKey: 'healthOtherPriceLabel', personIndex: i as 0 | 1 })
  })

  // The employer-coverage premise (the mixed-household pre-65 gap). The window gate prices an already-retired pre-65 member
  // at $0 premiums AND $0 out-of-pocket for every year the other one keeps working — honest ONLY under employer family
  // coverage, so it is asked. A "no" was refused until 2026-12-24; now their own cover is priced in those years
  // (`healthcareStreams.composeCover`), and where that is the marketplace the discount turns on two more facts.
  if (anyRetiredPre65WhileAnotherWorks(d)) {
    if (d.health.employerPlanCoversRetiredMember === undefined) out.push({ labelKey: 'employerCoverageLegend' })
    const own = ownMarketplaceCover(d)
    if (own !== null && d.health.couldJoinPlanAtWork === undefined) out.push({ labelKey: 'healthCouldJoinLegend' })
    if (own !== null && d.health.couldJoinPlanAtWork === false && d.health.stoppedInvestmentIncome === undefined)
      out.push({ labelKey: 'healthStoppedIncomeLabel', personIndex: own })
  }

  // The IRMAA seed: the engine fail-louds without it when a member is
  // Medicare-enrolled inside the 2-year lookback.
  if (anyNear65(d)) {
    const [older, newer] = d.health.irmaaMagiSeed ?? []
    if (older === undefined || newer === undefined)
      out.push({ labelKey: 'qIrmaaSeedHeading', ...(older !== undefined ? { year: d.startCalendarYear - 1 } : {}) })
  }

  // v1 model limitation, surfaced honestly: the engine carries ONE household
  // HSA owner (the 65+ premium-spend privilege keys to the owner's age) — two
  // spouses' HSAs cannot yet be represented without mis-keying it.
  // UNREPRESENTABLE, not absent: this household entered TWO HSAs. Under the old untyped shape it
  // rendered "Still needed: HSA" — naming an input they had already supplied twice, under a line
  // promising the tool prices what you enter. The block is real; only its frame was wrong.
  const hsaOwners = new Set(d.enteredAccounts.filter((a) => a.kind === 'hsa').map((a) => a.ownerIndex))
  if (hsaOwners.size > 1) out.push({ labelKey: 'kindHsaBothSpouses', kind: 'unrepresentable' })

  // An inherited IRA's facts, re-judged against the live draft (U13): a fact still owed, or a case version 1 refuses
  // (`inheritedFactsProblems` names which, and the heir it concerns).
  d.enteredAccounts.forEach((a, accountIndex) => {
    if (a.kind !== 'inherited-ira') return
    if (!isInheritedAccount(a)) {
      out.push({ labelKey: 'inheritedFigureLabel', personIndex: a.ownerIndex as 0 | 1, accountIndex })
      return
    }
    for (const p of inheritedFactsProblems(d, a)) out.push({ labelKey: p.labelKey, personIndex: a.ownerIndex as 0 | 1, kind: p.kind, accountIndex })
  })

  // Gap 5's U3 (KTD11): an inheritance or gift whose year has fallen outside the plan's years (a birth year moved in
  // Family moves the last one) is a year the drawer re-asks, never a silent drop or an engine refusal.
  if (d.oneTimeInflows !== undefined) {
    const range = oneTimeYearRange(d)
    d.oneTimeInflows.forEach((item, oneTimeIndex) => {
      for (const p of oneTimeInflowProblems(item, range)) out.push({ labelKey: p.labelKey, kind: p.kind, oneTimeIndex })
    })
  }

  return out
}

// ---------------------------------------------------------------------------
// blend resolution (stockWeight derivation)
// ---------------------------------------------------------------------------

const CLASSIFICATION_BLENDS: Readonly<
  Record<'stocks' | 'bonds' | 'cash', { stock: number; bond: number; cash: number }>
> = {
  // The calm 3-choice maps to deliberately round blends ("mostly" ≈ the
  // conventional balanced reading) — entered truth stays in the classification;
  // these are its documented rendering, applied identically everywhere.
  stocks: { stock: 100, bond: 0, cash: 0 },
  bonds: { stock: 0, bond: 100, cash: 0 },
  cash: { stock: 0, bond: 0, cash: 100 },
}

/** The ONE rendering of a classification as three percentages — the engine's stockWeight
 *  derivation reads it (below), and the allocation editor seeds its legs from it so what the
 *  screen shows is exactly what an untouched Add re-commits (a legacy 'simple' blend used to
 *  seed three BLANK legs while the parent silently kept and re-committed it; 2026-09-03). */
export function blendOf(c: TickerClassification): { stock: number; bond: number; cash: number } {
  return c.kind === 'simple'
    ? CLASSIFICATION_BLENDS[c.choice]
    : { stock: c.stockPct, bond: c.bondPct, cash: c.cashPct }
}

/** An account's stock fraction in [0,1], or null when unresolvable (missing
 *  classification — a named missing fact, never a default).
 *
 *  THE DATED TABLE IS READ IN EXACTLY ONE PLACE — {@link tickerParts}' `findBlendRow` hit. Everything
 *  else (a household classification for a missed ticker, the per-account manual blend, a cash line) is the
 *  user's own entry and is inert under a `BLEND_SNAPSHOT_AS_OF` bump. {@link blendTableReadForRun}
 *  asks the same question through {@link readsFundTable} for U17 §S4's staleness exposure; if the branch
 *  order here ever changes, change it there in the same edit. */
export function resolveBlend(
  account: EnteredAccount,
  classifications: ScenarioDraft['tickerClassifications'],
): number | null {
  const source = blendSourceOf(account, classifications)
  if (source === null) return null
  if (source.kind !== 'holdings') return stockWeightForBlend(source.parts)
  let weighted = 0
  for (const line of source.lines) weighted += stockWeightForBlend(line.parts) * line.valueToday
  return weighted / source.total
}

/** A stock, bond and cash split as entered or published: shares or percents, read over their own sum. */
export type BlendParts = { readonly stock: number; readonly bond: number; readonly cash: number }

const ALL_CASH: BlendParts = { stock: 0, bond: 0, cash: 100 }

/** The mix a ticker stands for: the fund table's, else the household's own answer for it, else null. ONE home, read for
 *  an account's one ticker and for each line of its holdings. */
export function tickerParts(ticker: string, classifications: ScenarioDraft['tickerClassifications']): BlendParts | null {
  const row = findBlendRow(ticker)
  if (row !== undefined) return row
  const classified = classifications[ticker]
  return classified === undefined ? null : blendOf(classified)
}

/** Where an account's mix comes from, in `resolveBlend`'s own branch order: the lines it holds, each by its own dollars;
 *  else its one ticker; else the mix entered by hand; null where none resolves (one line B9 can't read leaves the whole
 *  account unread, never read on the rest). ONE home of the order, read by the run and by every page, so no page prints
 *  a mix the run doesn't use (a ticker'd account's hand-entered mix is never read). */
export function blendSourceOf(
  account: EnteredAccount,
  classifications: ScenarioDraft['tickerClassifications'],
):
  | { readonly kind: 'one'; readonly parts: BlendParts }
  | { readonly kind: 'holdings'; readonly lines: readonly { readonly parts: BlendParts; readonly valueToday: number }[]; readonly total: number }
  | null {
  if (account.holdings !== undefined) {
    const lines: { readonly parts: BlendParts; readonly valueToday: number }[] = []
    let total = 0
    for (const h of account.holdings) {
      const parts = h.kind === 'cash' ? ALL_CASH : tickerParts(h.ticker, classifications)
      if (parts === null) return null
      lines.push({ parts, valueToday: h.valueToday })
      total += h.valueToday
    }
    return total > 0 ? { kind: 'holdings', lines, total } : null
  }
  if (account.ticker !== undefined) {
    const parts = tickerParts(account.ticker, classifications)
    return parts === null ? null : { kind: 'one', parts }
  }
  return account.manualBlend === undefined ? null : { kind: 'one', parts: blendOf(account.manualBlend) }
}

/** Does this account's mix read a row of the bundled fund table (its one ticker, or a line holding dollars)? */
const readsFundTable = (a: EnteredAccount): boolean =>
  a.holdings !== undefined
    ? a.holdings.some((h) => h.kind === 'fund' && h.valueToday > 0 && findBlendRow(h.ticker) !== undefined)
    : a.ticker !== undefined && findBlendRow(a.ticker) !== undefined

/** The household stockWeight: value-weighted across resolved accounts (§5 —
 *  the cash→bond fold lives in `stockWeightForBlend`). Null until every
 *  account resolves and total value > 0. */
export function householdStockWeight(d: ScenarioDraft): number | null {
  if (d.enteredAccounts.length === 0) return null
  let weighted = 0
  let total = 0
  for (const a of d.enteredAccounts) {
    const w = resolveBlend(a, d.tickerClassifications)
    const v = a.valueToday
    if (w === null || v === undefined || !Number.isFinite(v)) return null
    weighted += w * v
    total += v
  }
  return total > 0 ? weighted / total : null
}

// ---------------------------------------------------------------------------
// the ACA quote escalator (§3b)
// ---------------------------------------------------------------------------

/** Expand a household monthly today's-quote into the AGE-ANCHORED per-sim-year
 *  ANNUAL schedule (the escalator + the staggered-exit composition). `ages`: the age each
 *  person REACHES in the plan's first year; the curve reads each year's age on January 1
 *  (`marketplaceAgeFactor`), and the year someone reaches 65 is Medicare's. `growth`: how far
 *  premiums for one fixed age have outgrown prices by each sim year
 *  (`healthOverlay.marketplaceGrowthFactors`), required, so no caller can price a later
 *  year at today's quote without saying so. `birthMonths`: each one's, in step with `ages`
 *  (undefined where blank): with one in, their 65th year holds the months before their Medicare starts
 *  (`turning65.monthsBeforeMedicare`); blank, or January, holds none. The quote is for whoever has months of cover in the plan's first
 *  year, so someone 65 in it is in the quote exactly where their month is handed in ({@link coverBirthMonth}). Exported for the test
 *  battery. */
export function escalateQuote(
  monthlyToday: number,
  ages: readonly number[],
  horizonYears: number,
  growth: readonly number[],
  birthMonths?: readonly (number | undefined)[],
): readonly number[] {
  const inQuote = (a: number, i: number): boolean => coverMonthsAtAge(a, birthMonths?.[i]) > 0
  const members = ages.filter(inQuote)
  // Read before the filter's places move: in step with `members`.
  const monthsAt65 = ages.flatMap((a, i) => (inQuote(a, i) ? [monthsBeforeMedicare(birthMonths?.[i])] : []))
  if (members.length === 0) return new Array<number>(horizonYears).fill(0)
  const factorSum = members.reduce((s, a) => s + ageFactor(a), 0)
  const out: number[] = []
  for (let t = 0; t < horizonYears; t += 1) {
    let yearTotal = 0
    const grown = growth[t]
    if (grown === undefined) throw new Error(`[intakeMap] escalateQuote: no growth factor for sim year ${t}`)
    for (const [i, age] of members.entries()) {
      const ageAtT = age + t
      const months = ageAtT === 65 ? monthsAt65[i]! : 0
      if (ageAtT >= 65 && months === 0) continue // their 65th sim-year ends their ACA pricing
      const share = monthlyToday * (ageFactor(age) / factorSum)
      const price = share * (ageFactor(ageAtT) / ageFactor(age))
      yearTotal += months > 0 ? (price * months) / 12 : price
    }
    out.push(yearTotal * 12 * grown)
  }
  return out
}

/** A person's birth month as the price lists take it: none for someone who turns 65 in the plan's first year while B9 can't price
 *  the months before it (`marketplaceFigures.pricedAt65`), so no list holds a price for them. */
const coverBirthMonth = (d: ScenarioDraft, i: number): number | undefined => (d.people[i]?.currentAge === 65 && !pricedAt65(d, i) ? undefined : d.people[i]?.birthMonth)

/** The months of cover before Medicare in the year someone is `age`: 12, none past it, and the year they turn 65
 *  the ones before the birthday month (none while it is blank). */
const coverMonthsAtAge = (age: number, birthMonth: number | undefined): number => (age < 65 ? 12 : age === 65 ? monthsBeforeMedicare(birthMonth) : 0)

/** {@link escalateQuote}, person by person: each one's own part of the quote by year, in the order of `ages`, 0 for anyone the
 *  quote is not for (`null`) or from their 65th sim year, which holds the months before Medicare where `birthMonths` gives any,
 *  as `escalateQuote`'s does. The parts add up to its answer to the last bits of a float; it stays
 *  the producer for a plan whose cover is all one quote. */
export function marketplaceSharesByYear(
  monthlyToday: number,
  ages: readonly (number | null)[],
  startCalendarYear: number,
  horizonYears: number,
  birthMonths?: readonly (number | undefined)[],
): readonly (readonly number[])[] {
  const growth = marketplaceGrowthFactors(startCalendarYear, horizonYears)
  const priced = (a: number | null, i: number): a is number => a !== null && coverMonthsAtAge(a, birthMonths?.[i]) > 0
  const factorSum = ages.filter(priced).reduce((s, a) => s + ageFactor(a), 0)
  return ages.map((age, i) =>
    Array.from({ length: horizonYears }, (_, t) =>
      priced(age, i) ? ((monthlyToday * ageFactor(age + t)) / factorSum) * coverMonthsAtAge(age + t, birthMonths?.[i]) * growth[t]! : 0,
    ),
  )
}

/** Each person's cover before Medicare as the engine composes it, or `undefined` where the plain marketplace answer holds
 *  (everyone under 65 on the marketplace once cover at work ends): the two lists are then the quote's own, bit for bit.
 *  Another plan's price grows as marketplace premiums do, and with the person's age where that plan is sold by age
 *  (`otherPlanAgeStep`: never COBRA or a former employer's plan). */
function coverInputs(d: ScenarioDraft, horizonYears: number): readonly PersonCoverInput[] | undefined {
  if (ownCoverPerson(d) === null && !d.people.some((_, i) => coverPriced(d, i) && coverKindOf(d.health, i) !== 'marketplace')) return undefined
  return coverPartsOf(d, horizonYears)
}

/** Each person's own part of every price before Medicare, a plain marketplace plan's too: what a future whose deaths change the
 *  health lists builds its own from (`OverlayParams.coverByFuture`). A plain plan's parts add up to its one quote's list. */
function coverPartsOf(d: ScenarioDraft, horizonYears: number): readonly PersonCoverInput[] {
  const own = ownCoverPerson(d)
  const { enrolled = 0, slcsp = 0 } = marketplaceFigures(d)
  const ages = d.people.map((p, i) => (needsMarketplacePrice(coverKindOf(d.health, i)) ? p.currentAge! : null))
  const birthMonths = d.people.map((_, i) => coverBirthMonth(d, i))
  const premiums = marketplaceSharesByYear(enrolled, ages, d.startCalendarYear, horizonYears, birthMonths)
  const benchmarks = marketplaceSharesByYear(slcsp, ages, d.startCalendarYear, horizonYears, birthMonths)
  const growth = marketplaceGrowthFactors(d.startCalendarYear, horizonYears)
  return d.people.map((p, i) => {
    const kind = coverKindOf(d.health, i)
    const monthly = otherCoverPrice(d, i) ?? 0
    return {
      marketplacePremium: premiums[i]!,
      marketplaceBenchmark: benchmarks[i]!,
      ...(kind !== 'marketplace'
        ? { other: { kind: kind === 'cobra' ? ('cobra' as const) : ('whole' as const), premium: growth.map((g, t) => monthly * coverMonthsAtAge(p.currentAge! + t, birthMonths[i]) * g * otherPlanAgeStep(kind, p.currentAge!, p.currentAge! + t)) } }
        : {}),
      ...(coverPriced(d, i) && monthsBeforeMedicare(p.birthMonth) > 0 ? { monthsAt65: monthsBeforeMedicare(p.birthMonth) } : {}),
      ...(i === own ? { own: { discount: d.health.couldJoinPlanAtWork === false } } : {}),
    }
  })
}

/** The sim year someone retired left their cover at work: their own stop, or, on a plan for the one left, the year of the passing
 *  where that is later, since COBRA chosen after it can come from the late one's job. */
const coverEndedAt = (d: ScenarioDraft, p: ScenarioDraft['people'][number]): number => {
  const own = (p.retirementAge ?? Number.NaN) - (p.currentAge ?? Number.NaN)
  return d.forOne === undefined ? own : Math.max(own, d.forOne.year - d.startCalendarYear)
}

/** The two price lists `buildOverlay` lands where {@link coverInputs} holds. All retired: the run's own, from the years people
 *  stopped. Someone working: the pre-sweep base, which no run reads (each tested date is composed anew); it holds every year
 *  a plan could be charged at any tested date and leaves COBRA out, so "nobody can reach the discount" stays a proof
 *  ({@link dateBaseAcaPriced}). */
function coverLists(d: ScenarioDraft, inputs: readonly PersonCoverInput[]): ComposedCover {
  const people = d.people.map((p) => ({
    currentAge: p.currentAge!,
    retireOffset: 0,
    coverOffset: isDateRoute(d) ? 0 : coverEndedAt(d, p),
  }))
  if (!isDateRoute(d)) return composeCover(people, inputs, false)
  return composeCover(people, inputs.map(({ marketplacePremium, marketplaceBenchmark, monthsAt65, other }) => ({ marketplacePremium, marketplaceBenchmark, ...(monthsAt65 !== undefined ? { monthsAt65 } : {}), ...(other?.kind === 'whole' ? { other } : {}) })), true)
}

/** Today's marketplace quote as the price of every year of a plan, in today's dollars: each person's own age along the
 *  curve, times how far premiums outgrow prices ({@link marketplaceGrowthFactors}). The ONE composition: the run's two
 *  price lists and the health page's conversion tile both read it, so no screen can price a later year at today's quote. */
export function marketplacePriceByYear(
  monthlyToday: number,
  ages: readonly number[],
  startCalendarYear: number,
  horizonYears: number,
  birthMonths?: readonly (number | undefined)[],
): readonly number[] {
  return escalateQuote(monthlyToday, ages, horizonYears, marketplaceGrowthFactors(startCalendarYear, horizonYears), birthMonths)
}

// ---------------------------------------------------------------------------
// contribution streams (R31 + the per-runway-year step-down)
// ---------------------------------------------------------------------------

interface OwnerFamilyKey {
  readonly ownerIndex: number
  readonly family: 'employerPlan' | 'ira' | 'hsa'
}

/** The deposit-ceiling family a kind's deposits share, read from sanity's one table (`depositCeilingOf`), never re-typed;
 *  null where they share none: an uncapped kind, and a kind that takes no deposits (the Act 5 plan's KTD20; the ternary
 *  this replaced copied the table by hand and filed any kind it did not name in the IRA family, under that ceiling). */
const familyOf = (kind: AccountKind): OwnerFamilyKey['family'] | null => {
  const ceiling = depositCeilingOf(kind)
  return ceiling === null || ceiling === 'takes-no-deposits' ? null : ceiling
}

/** A contribution is built ONLY for a working owner — a retired owner's stale
 *  stream (an account added while working, then flipped to retired) is engine-
 *  inert at runtime (t<retire truncation) yet trips the §6 raw-stream ACA-overlap
 *  pre-check, breaking the render-anchor coupling (D1 review C1). */
/** A contribution is built ONLY for a working owner: the builder's own gate, exported so the workbench's facts page
 *  shows an account's yearly contributions only where the run carries them (Act 5, U8). */
export const isWorkingOwner = (d: ScenarioDraft, ownerIndex: number): boolean =>
  d.passed?.personIndex !== ownerIndex && d.people[ownerIndex]?.workStatus === 'working'

/** What one owner puts into one ceiling family in sim-year `t`, as entered: the sum the ceiling is held against. */
const familyDepositsAt = (d: ScenarioDraft, ownerIndex: number, family: OwnerFamilyKey['family'], t: number): number =>
  d.enteredAccounts.reduce((s, a) => {
    if (a.ownerIndex !== ownerIndex || familyOf(a.kind) !== family) return s
    const goesIn = depositsInYear(a, d.startCalendarYear + t)
    return s + (goesIn.annualContribution ?? 0) + (goesIn.hsaEmployerAnnual ?? 0)
  }, 0)

/** Per-year scale for one (owner, family): 1 today (the R19 rule blocked
 *  over-ceiling entry), shrinking when an age band expires mid-runway (the
 *  60–63 super catch-up stepping down at 64). `frame` is REQUIRED, never defaulted:
 *  - `'runway'` — the ceiling the contribution STREAM obeys, in the engine's real dollars
 *    for runway year t (`contributionCeilingInYear`): each year's own printed limits, and the HSA family's
 *    statute-FIXED $1,000 age-55 catch-up, which erodes year by year (the frozen-nominal Tier 0).
 *  - `'band'` — the age-band ceiling by the plan's FIRST year's limits (`contributionCeilingFor`): moves
 *    ONLY when a catch-up window opens or closes, never when a new year's limits come in (the 2027 IRA limit
 *    stood still in print, so in a 2026 plan's dollars it falls: no window closed). `firstStepDownYear` reads this frame, so
 *    its disclosure ("a catch-up window closes") never fires on the continuous erosion. */
function familyScaleAt(
  d: ScenarioDraft,
  ownerIndex: number,
  family: OwnerFamilyKey['family'],
  t: number,
  frame: 'runway' | 'band',
  /** The build's price frame ({@link ownPriceFrame}, or a what-if copy's with the higher-inflation shift, the
   *  engine-stresses plan's KTD6.3), read by the `'runway'` frame only: the limits in the plan's dollars, and the frozen
   *  HSA catch-up. The `'band'` frame reads the plan's build year itself. */
  priceShift: PriceShift,
  /** The year whose DEPOSITS the ceiling is held against: year `t` itself, but for {@link catchUpStepDowns}, which compares two
   *  years' room for one year's deposits. */
  depositsOf: number = t,
): number {
  const owner = d.people[ownerIndex]
  // A non-working owner contributes nothing, so no scale (and no step-down) —
  // mirrors the engine's t<retire truncation and keeps firstStepDownYear honest.
  if (owner?.workStatus !== 'working') return 1
  if (owner.currentAge === undefined || !Number.isInteger(owner.currentAge)) return 1
  const ageAtT = owner.currentAge + t
  if (ageAtT > 120) return 1
  // The HSA family ceiling is the COMBINED employer+employee limit (sanity.ts's
  // combinedContribution + the entry gate both use it), and the stream scales BOTH
  // the personal and the employer HSA dollar by this factor — so the denominator
  // must include the employer dollar too, or a future HSA step-down would under-trim
  // the combined inflow (the optimistic sin). hsaEmployerAnnual is 0 off the HSA
  // family, so this is inert for employerPlan/ira.
  const combined = familyDepositsAt(d, ownerIndex, family, depositsOf)
  if (combined <= 0) return 1
  const sampleKind: AccountKind =
    family === 'employerPlan' ? '401k' : family === 'hsa' ? 'hsa' : 'traditional-ira'
  let ceiling: number | null
  if (frame === 'band') {
    ceiling = contributionCeilingFor(sampleKind, ageAtT, d.startCalendarYear)
  } else {
    // The ceiling of runway year t in real dollars (the calendar the engine prices it in) — never the
    // today-only figure, or a statute-frozen catch-up would ride flat-real (indexed) through the runway.
    const startYear = d.startCalendarYear
    if (startYear === undefined) {
      throw new Error(
        '[intakeMap] familyScaleAt: the draft carries no startCalendarYear — a runway ceiling is priced in its calendar year’s real dollars (no silent flat default, burned/062)',
      )
    }
    ceiling = contributionCeilingInYear(sampleKind, ageAtT, startYear + t, priceShift)
  }
  return ceiling === null ? 1 : Math.min(1, ceiling / combined)
}

/** One catch-up step-down: the sim-year (≥1) a catch-up WINDOW closes on an owner's deposits. */
interface CatchUpStepDown {
  readonly yearsIn: number
  readonly ownerIndex: number
}

/** Every (sim-year, owner) at which a catch-up WINDOW closes on that owner's deposits — THE step-down
 *  predicate (insight 081): `firstStepDownYear`'s disclosure reads the first, and the money picture's
 *  draft events (`workingYearDraftEvents`) read them all, because a couple can have two (the pay
 *  check's KTD12, as built A7). Reads the `'band'` frame, so the HSA catch-up's continuous real
 *  erosion is never a window closing, and the `'runway'` frame beside it, so a window whose room a new year's higher
 *  limits give back is never told as a fall. `familyScaleAt`'s early returns already confine a drop to a
 *  WORKING owner who DEPOSITS in that family, so every entry moves a real deposit. Both years are read on the later one's
 *  deposits: a dated change (`depositSteps`) moves the sum the ceiling is held against, and is no window closing. One entry per
 *  (year, owner) however many of the owner's families step down together; in year order, then owner. */
function catchUpStepDowns(d: ScenarioDraft, horizonYears: number): readonly CatchUpStepDown[] {
  const shift = ownPriceFrame(d)
  const out: CatchUpStepDown[] = []
  for (let t = 1; t < horizonYears; t += 1) {
    for (let ownerIndex = 0; ownerIndex < d.people.length; ownerIndex += 1) {
      const falls = (family: OwnerFamilyKey['family'], frame: 'runway' | 'band'): boolean =>
        familyScaleAt(d, ownerIndex, family, t, frame, shift) < familyScaleAt(d, ownerIndex, family, t - 1, frame, shift, t)
      // What the run really puts in must fall too: a dated rise typed at the later year's limit can sit a few cents over it.
      const goesIn = (family: OwnerFamilyKey['family'], at: number): number => familyDepositsAt(d, ownerIndex, family, at) * familyScaleAt(d, ownerIndex, family, at, 'runway', shift)
      const stepsDown = (['employerPlan', 'ira', 'hsa'] as const).some((family) => falls(family, 'band') && falls(family, 'runway') && goesIn(family, t) < goesIn(family, t - 1))
      if (stepsDown) out.push({ yearsIn: t, ownerIndex })
    }
  }
  return out
}

/** The first sim-year (≥1) a catch-up WINDOW closes on any of the owner's streams — the calm
 *  disclosure names this year (D1). Null when no step-down occurs in horizon. Reads the `'band'`
 *  frame: the HSA catch-up's continuous real erosion is not a window closing. */
export function firstStepDownYear(d: ScenarioDraft, horizonYears: number): number | null {
  return catchUpStepDowns(d, horizonYears)[0]?.yearsIn ?? null
}

/** One owner's contribution streams PLUS the employer's dollar inside the `hsa` stream, per year
 *  (the pay check's KTD6 intake half): the check charges a worker's OWN deposits, so it subtracts
 *  the employer's HSA dollar the `hsa` stream carries. The employer share is the SAME product the
 *  stream adds (`a.hsaEmployerAnnual * scale`, gated on `kind === 'hsa'`), so `hsa` is byte-
 *  identical to before and each year's share is ≤ that year's `hsa` (an ordered sum of
 *  non-negatives only grows — `validateParams`' per-year bound). A non-working owner deposits
 *  nothing: `[]`, never a hole (`validateParams` refuses an undefined entry). */
function contributionChannelsFor(
  d: ScenarioDraft,
  ownerIndex: number,
  horizonYears: number,
  priceShift: PriceShift,
): { readonly streams: PersonContributionStreams; readonly employerHsa: readonly number[] } {
  // Only a WORKING owner contributes; a retired owner's stale stream is engine-
  // inert at runtime but trips the §6 raw-stream ACA-overlap pre-check, so omit
  // it here to keep no-missing ⟹ validateParams accepts (D1 review C1).
  if (!isWorkingOwner(d, ownerIndex)) return { streams: {}, employerHsa: [] }
  const channels: Record<'taxable' | 'pretax' | 'roth' | 'hsa' | 'employerMatch', number[]> = {
    taxable: [],
    pretax: [],
    roth: [],
    hsa: [],
    employerMatch: [],
  }
  // The part of `pretax` from a traditional IRA whose deposit he does not deduct (schema version 50): still in `pretax`, and still taxed pay.
  const notDeducted: number[] = []
  const employerHsa: number[] = []
  for (let t = 0; t < horizonYears; t += 1) {
    const sums = { taxable: 0, pretax: 0, roth: 0, hsa: 0, employerMatch: 0 }
    let employerHsaT = 0
    let notDeductedT = 0
    for (const a of d.enteredAccounts) {
      if (a.ownerIndex !== ownerIndex) continue
      const bucket = KIND_TO_BUCKET[a.kind]
      // An inherited IRA takes no deposits (U13, KTD20: the codec and the account form refuse one), and its ledger is not
      // a deposit channel, so it adds nothing here.
      if (bucket === 'inherited') continue
      const goesIn = depositsInYear(a, d.startCalendarYear + t)
      const family = familyOf(a.kind)
      const scale = family === null ? 1 : familyScaleAt(d, ownerIndex, family, t, 'runway', priceShift)
      sums[bucket] += (goesIn.annualContribution ?? 0) * scale
      if (asksDepositDeducted(a.kind) && a.depositDeducted === false) notDeductedT += (goesIn.annualContribution ?? 0) * scale
      if (a.kind === 'hsa' && goesIn.hsaEmployerAnnual !== undefined) {
        // Employer HSA money joins the owner's OWN hsa inflow (same bucket, same
        // family scale) — never the pretax employer-match channel. The combined
        // employer+employee HSA ceiling is the sanity-layer guard, not a stream trim.
        const employer = goesIn.hsaEmployerAnnual * scale
        sums.hsa += employer
        employerHsaT += employer
      }
      if (goesIn.employerMatchAnnual !== undefined && isEmployerPlanKind(a.kind)) {
        // §415(c) additions: cap contribution+match at the per-year additions
        // ceiling (the band on top), trimming the MATCH first (it is the
        // employer's dollars that lose room when the band expires).
        const owner = d.people[ownerIndex]
        const ageAtT =
          owner?.currentAge !== undefined && Number.isInteger(owner.currentAge)
            ? owner.currentAge + t
            : null
        const additionsCeiling =
          ageAtT !== null && ageAtT <= 120 ? annualAdditionsCeilingInYear(ageAtT, d.startCalendarYear + t, priceShift) : null
        const employee = (goesIn.annualContribution ?? 0) * scale
        const match =
          additionsCeiling === null
            ? goesIn.employerMatchAnnual
            : Math.min(goesIn.employerMatchAnnual, Math.max(0, additionsCeiling - employee))
        sums.employerMatch += match
      }
    }
    channels.taxable.push(sums.taxable)
    channels.pretax.push(sums.pretax)
    channels.roth.push(sums.roth)
    channels.hsa.push(sums.hsa)
    channels.employerMatch.push(sums.employerMatch)
    employerHsa.push(employerHsaT)
    // Two sums of the same dollars in another order can part in the last bit, and the part can't pass the whole.
    notDeducted.push(Math.min(notDeductedT, sums.pretax))
  }
  const nonZero = (s: number[]) => (s.some((v) => v !== 0) ? s : undefined)
  const taxable = nonZero(channels.taxable)
  const pretax = nonZero(channels.pretax)
  const roth = nonZero(channels.roth)
  const hsa = nonZero(channels.hsa)
  const employerMatch = nonZero(channels.employerMatch)
  const pretaxNotDeducted = nonZero(notDeducted)
  return {
    streams: {
      ...(taxable ? { taxable } : {}),
      ...(pretax ? { pretax } : {}),
      ...(roth ? { roth } : {}),
      ...(hsa ? { hsa } : {}),
      ...(employerMatch ? { employerMatch } : {}),
      ...(pretaxNotDeducted ? { pretaxNotDeducted } : {}),
    },
    employerHsa,
  }
}

function contributionStreamsFor(
  d: ScenarioDraft,
  ownerIndex: number,
  horizonYears: number,
  priceShift: PriceShift,
): PersonContributionStreams {
  return contributionChannelsFor(d, ownerIndex, horizonYears, priceShift).streams
}

// ---------------------------------------------------------------------------
// the builders
// ---------------------------------------------------------------------------

/** Working people get the CONSTRUCTED placeholder (strictly > currentAge — the
 *  named convention, owned HERE, never user-asked and never stored in the
 *  draft, so it can never masquerade as an entered value; §0 classifies
 *  `retirementAge > currentAge` as still-working and the date-search overrides
 *  it per candidate). */
const PLACEHOLDER_YEARS_AHEAD = 1

/** A person's pay in the run's frame: the plan's first year's, and each change after it at the age they reach that year. Someone
 *  who has stopped has none, and no change adds no key: the very run it always was. */
function payFor(d: ScenarioDraft, p: PersonDraft): Pick<PersonInputs, 'earnedIncomeReal' | 'paySteps'> {
  if (p.workStatus !== 'working') return { earnedIncomeReal: p.earnedIncomeReal! }
  const later = (p.paySteps ?? []).filter((s) => s.fromYear > d.startCalendarYear)
  return {
    earnedIncomeReal: payInCalendarYear(p, d.startCalendarYear)!,
    ...(later.length > 0 ? { paySteps: later.map((s) => ({ fromAge: p.currentAge! + s.fromYear - d.startCalendarYear, payReal: s.payReal })) } : {}),
  }
}

function buildPeople(d: ScenarioDraft): readonly PersonInputs[] {
  return d.people.map((p) => ({
    sex: p.sex!,
    currentAge: p.currentAge!,
    birthYear: p.birthYear!,
    // Never an `undefined` key: a blank month builds the very run it always did.
    ...(p.birthMonth === undefined ? {} : { birthMonth: p.birthMonth }),
    retirementAge:
      p.workStatus === 'working' ? p.currentAge! + PLACEHOLDER_YEARS_AHEAD : p.retirementAge!,
    ...payFor(d, p),
    pia: countedPia(d, p.pia!),
    socialSecurityClaimAge: p.socialSecurityClaimAge!,
  }))
}

function horizonFor(d: ScenarioDraft): number {
  const youngest = Math.min(...d.people.map((p) => p.currentAge ?? 65))
  // Cover the longest-supported life (SSA table top 119), bounded by the
  // engine's domain gate.
  return Math.max(1, Math.min(119 - youngest + 1, 100))
}

/** The calendar years an inheritance or gift can fall in (gap 5's KTD1, KTD11): the plan's first year through its last
 *  horizon year, the exact range the engine's arm refuses outside of, because `buildParams` passes this same
 *  {@link horizonFor} as `maxHorizonYears` on both routes. The last year is undefined while any person's age is unknown:
 *  `horizonFor` would read a placeholder 65 for it, and the missing birth year already blocks the run. */
export function oneTimeYearRange(typed: ScenarioDraft): OneTimeYearRange {
  const d = planForOne(typed)
  const agesKnown = d.people.every((p) => p.currentAge !== undefined)
  return { first: d.startCalendarYear, last: agesKnown ? d.startCalendarYear + horizonFor(d) - 1 : undefined }
}

/** Some working owner's account takes money while they work (their own deposit, an employer's match, or an employer's HSA
 *  dollar), today or from a later year: the accumulation construct's presence key, and the one read for any word that says the working years save. */
export const workingYearsContribute = (d: ScenarioDraft): boolean =>
  d.enteredAccounts.some((a) => isWorkingOwner(d, a.ownerIndex) && everDeposits(a))

/** Whether a working owner's account takes money in `calendarYear` itself: a dated change can stop every deposit before then. */
export const depositsGoInDuring = (d: ScenarioDraft, calendarYear: number): boolean =>
  d.enteredAccounts.some((a) => isWorkingOwner(d, a.ownerIndex) && anyDollar(depositsInYear(a, calendarYear)))

/** Whether anything opens the run's tax and health overlay: `buildOverlay`'s early return, which says why each one does.
 *  `income`: the plan's other income, compiled. */
const opensOverlay = (d: ScenarioDraft, income: ReturnType<typeof compileIncomeStreams>): boolean =>
  d.enteredAccounts.length > 0 ||
  marketplaceFigures(d).enrolled !== undefined ||
  // Another plan's price, where nobody needs a marketplace one (health cover before 65).
  healthcarePriced(d) ||
  income !== undefined ||
  (d.oneTimeInflows ?? []).length > 0 ||
  careHomeSaleOf(d) !== undefined ||
  // A life insurance payout lands in the taxable account the tax overlay keeps, as a home sale's money does.
  countsLifeInsurance(d) ||
  // The late one's Social Security rides the run's calendar, which the overlay holds.
  d.forOne !== undefined

function buildOverlay(d: ScenarioDraft, horizonYears: number, priceShift: PriceShift): OverlayParams | undefined {
  const accounts = d.enteredAccounts
  // R40 — compile the ongoing other-income streams ONCE here (income is Y-invariant, KTD-8a: the
  // date-search never recompiles it; it passes through `buildCandidateParams`'s `...overlayBase`
  // un-truncated). Returns undefined for no/empty/$0 streams (reduce-to-spine, R40.6). The
  // deterministic inflation point estimate is the methodology constant (KTD-2), never re-typed. A stress copy's
  // higher inflation adds its shift (the engine-stresses plan's KTD6.4): a stream without a full raise loses value that
  // much faster, and a fixed raise stays as entered (it is written into the payment). 0 on every plan's own build.
  const income = compileIncomeStreams(
    d.incomeStreams,
    d.people.map((p) => p.currentAge!),
    horizonYears,
    marketFor(d).inflation.mean + priceShiftPoints(priceShift),
  )
  // The early-return guard now admits an INCOME-ONLY household: a friend whose whole picture is a
  // pension/rental and a spend figure (no entered accounts, no marketplace premium) must still get
  // a tax-aware overlay — income hits SS-§86 / ACA-MAGI / IRMAA-MAGI, so a tax-blind run would be
  // calm-but-wrong. (Pre-R40 only accounts or a health premium opened the overlay.)
  // Gap 5's KTD2: an inheritance or gift opens it too. The money lands in the taxable account the tax overlay keeps, and
  // the engine refuses the list without `taxEnabled`, so a household with no accounts, no premium and no income but a
  // gift gets an overlay carrying it (its run still ends in year 0 on a $0 portfolio, before the money's year).
  const oneTimeInflows = (d.oneTimeInflows ?? []).map((item) => oneTimeInflowParams(d, item, priceShift))
  // A home sold when care begins opens it too: the money lands in the taxable account the tax overlay keeps.
  const { enrolled, slcsp } = marketplaceFigures(d)
  const cover = healthcarePriced(d) ? coverInputs(d, horizonYears) : undefined
  if (!opensOverlay(d, income)) return undefined

  // The ledger balances, summed from the ONE grouping the year-by-year table names its sources from.
  const sources = accountSources(d)
  const pretaxByPerson = sources.pretaxByPerson.map(sourceBalance)
  const taxable = sourceBalance(sources.taxable)
  const basis = accounts.reduce(
    (s, a) => (a.kind === 'brokerage' ? s + (a.basis ?? 0) : s),
    0,
  )
  const hsa = sourceBalance(sources.hsa)
  const hsaAccounts = accounts.filter((a) => a.kind === 'hsa')
  const hsaOwnerIndex = hsaAccounts.length > 0 ? hsaAccounts[0]!.ownerIndex : undefined

  // Filtered together, so each month stays beside its own age.
  const aged = d.people.flatMap((p, i) => (Number.isFinite(p.currentAge) ? [i] : []))
  const ages = aged.map((i) => d.people[i]!.currentAge!)
  const birthMonths = aged.map((i) => coverBirthMonth(d, i))
  // The authoritative gate is healthcarePriced (single-sourced with the U11 door — insight 020/027).
  const healthcareOn = healthcarePriced(d)
  // P3·U11 follow-up (the post-65 Medicare pricing unit) — an all-known-ages, all-65+ household
  // reaches no ACA quote pair yet pays base Part B + IRMAA every year. Enable healthcare WITHOUT
  // the ACA streams: the priced pipeline (taxOverlay's `acaTable !== undefined && enrolledCount > 0`
  // gate) then fires for Medicare while ACA self-skips on its own `pre65 > 0` price gate. Mutually
  // exclusive with `healthcareOn` (that needs a pre-65 member; this needs none). NOTE the
  // degenerate early-return above sits UPSTREAM of this branch: a $0-account/no-income all-65+
  // household never reaches it (no overlay ⇒ Medicare priced $0), which is exactly why the UI
  // disclosure reads `spineMedicarePriced` (the BUILT output), never this predicate (ultramode
  // fold 2026-07-10 — the enablement/disclosure "never drift" claim was false at the early return).
  const medicareOnly = medicareOnlyPriced(d)

  // Who splits the plan's first year at their 65th birthday. With nobody working, whoever B9 prices; else each tested stop settles
  // it (`healthcareStreams.ts`), from what `buildDateInputBeforeLeftOver` hands the search.
  const firstYear = firstYearCoverOf(d)
  const splitsFirst = firstYear !== undefined && !isDateRoute(d) ? firstYear.map((c) => c.priced) : undefined
  const noPremiums = new Array<number>(horizonYears).fill(0)

  const accumulation = workingYearsContribute(d)
    ? { contributionsByPerson: d.people.map((_, i) => contributionStreamsFor(d, i, horizonYears, priceShift)) }
    : undefined

  const seed = d.health.irmaaMagiSeed
  const seedComplete = seed?.[0] !== undefined && seed?.[1] !== undefined

  const oop = d.health.oopMedicalAnnual

  // The ask-for-Medicare-extras vector — resolved for EVERY Medicare-bearing overlay arm
  // (healthcareOn prices Medicare at each member's 65-crossing; medicareOnly from year 0).
  // Never gated on the fork being answered: the ABSENT/unanswered fork FUNDS the typical
  // (forbidden shape (b) — a silent $0 for an unasked household deletes a real recurring bill).
  const medicareExtras = healthcareOn || medicareOnly ? resolveMedicareExtrasMonthly(d) : undefined

  // P3·U10 — the Roth-conversion lever: expand the persisted plan into the per-year engine
  // vector via the ONE shared expander (the same function roth.ts's with-arm derives from, so
  // the lever and the comparison can never disagree about which years convert). Spread-if-
  // present ONLY (an absent lever must not write `conversions` at all — an all-zero vector is
  // NOT absence; reduce-to-spine is presence-keyed). Y-INVARIANT on the date route by
  // construction: this runs once in buildParams and rides every swept candidate through
  // `buildCandidateParams`'s `...overlayBase` (the hard-gate mechanism hook).
  const conversions =
    d.rothConversion !== undefined ? expandRothConversion(d.rothConversion, horizonYears) : undefined

  // The Act 5 plan's U13 — one engine ledger per inherited IRA (KTD22), from the ONE grouping, in the draft's order.
  // PRESENCE-keyed: a household holding none writes no field (the engine refuses an empty list: one OFF shape). Their
  // balances stay in `buildParams`' kind-blind portfolio sum, which is exactly the R19 gate's buckets plus the ledgers.
  const inheritedIras = sources.inherited.map((s) => inheritedLedgerParams(d, d.enteredAccounts[s.index] as InheritedAccount))

  // The yearly yield build's U3 (KTD4): the taxable money's yield profile, from the ONE producer, on EVERY tax-on run
  // (this overlay is always tax-on): a household with no taxable money today can still build it (required-withdrawal
  // excess, deposits, the left-over credit, one-time money), and that money carries the estimate. The accounts the
  // producer lists on the estimate never ride the params. Carried since U3; charged from U4.
  const { pool, built } = taxableYieldProfile(d)
  // A capital loss from past years (lane tax-b5): PRESENCE-keyed, so blank, $0 and an older year's figure build one run. A
  // household the early return above leaves with no overlay is charged no tax at all, so its loss has nothing to lower.
  const loss = countedLoss(d)
  // What their tax return may deduct (lane tax-b5's Build B), PRESENCE-keyed the same way.
  const itemized = itemizedParamsFor(d, sources.pretaxByPerson, horizonYears, priceShift)
  const setWithdrawals = setWithdrawalsParams(d, horizonYears)
  // The mix that shifts: the yield moves with it, by the change in the estimate between today's mix and the target's.
  const path = liveMixPath(d)
  const shift =
    path === null
      ? undefined
      : { change: yieldChangeBetween(path.today, path.target), share: Array.from({ length: horizonYears }, (_, t) => mixPathShare(path, d.startCalendarYear + t)) }
  // The 59½ rule (the separate-stops build's D6): PRESENCE-keyed, so a plan without it builds the run it always did. It
  // names who has a Roth account; the engine adds whoever a conversion moves pre-tax money for.
  const hold =
    d.retirementAccountsHeld === true
      ? { rothOwners: d.people.map((_, i) => accounts.some((a) => a.ownerIndex === i && KIND_TO_BUCKET[a.kind] === 'roth')) }
      : undefined

  return {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: d.startCalendarYear,
    buckets: {
      taxable,
      pretax: sourceBalance(sources.pretax),
      roth: sourceBalance(sources.roth),
      ...(hsa > 0 ? { hsa } : {}),
    },
    pretaxByPerson,
    ...(hold !== undefined ? { retirementHold: hold } : {}),
    // Only the one answer that moves money: unanswered and 'spent' build the same params (lane G).
    ...(d.retiredIncomeLeft === 'saved' ? { retiredIncomeSaved: true as const } : {}),
    ...(taxable > 0 ? { initialTaxableBasis: basis } : {}),
    filing: d.filing,
    // The household's retirement state (the state-tax unit) — PRESENCE-KEYED: an absent draft
    // field writes NO overlay field (the disclosed-out posture; reduce-to-spine is structural,
    // never a default — an 'elsewhere'/unbuilt code is a legit value the engine takes on the `+ 0`
    // no-op). BOTH routes thread it through this ONE builder: buildSpineParams reads it directly,
    // buildDateInput carries it on `params.overlay` (swept per candidate via `...overlayBase`).
    // The S5 producer's-output state-priced predicate reads THIS BUILT `overlay.retirementState`
    // (never `draft.retirementState`) — so the degenerate-overlay household (the early-return
    // above ⇒ no overlay ⇒ no state field) correctly prices no state tax (insight 081).
    ...(d.retirementState !== undefined ? { retirementState: d.retirementState } : {}),
    ...(healthcareOn
      ? {
          healthcareEnabled: true,
          ...(cover !== undefined
            ? coverLists(d, cover)
            : {
                enrolledPremium: marketplacePriceByYear(enrolled!, ages, d.startCalendarYear, horizonYears, birthMonths),
                slcsp: marketplacePriceByYear(slcsp!, ages, d.startCalendarYear, horizonYears, birthMonths),
              }),
          // P3·U11 — the enhanced-subsidy what-if regime, spread-if-present (absence IS the
          // statutory reverted regime — the engine's `?? false` default stays byte-identical).
          ...(d.enhancedSubsidies === true ? { enhancedSubsidies: true } : {}),
          ...(splitsFirst !== undefined ? { medicareMidFirstYear: splitsFirst } : {}),
          // All retired: a future where one of a couple dies before 65 charges the other one's cover alone. Each tested date writes its own.
          ...(d.people.length === 2 && !isDateRoute(d)
            ? {
                coverByFuture: {
                  people: d.people.map((p) => ({ currentAge: p.currentAge!, retireOffset: 0, coverOffset: coverEndedAt(d, p) })),
                  entered: {},
                  parts: coverPartsOf(d, horizonYears),
                  splitByPerson: cover !== undefined,
                  coverEndsAhead: false,
                },
              }
            : {}),
        }
      : medicareOnly
        ? // The Medicare-only branch: healthcareEnabled with NO ACA quote pair. The seed rides
          // the unconditional spread below (already collected for any member ≥ 64).
          // The one of 65 whom the plan at work covers until their birthday: their months owe an explicit $0, never an absent price.
          { healthcareEnabled: true, ...(firstYear !== undefined ? { enrolledPremium: noPremiums, slcsp: noPremiums } : {}) }
        : {}),
    ...(seedComplete ? { irmaaMagiSeed: [seed![0]!, seed![1]!] } : {}),
    ...(medicareExtras !== undefined ? { medicareExtrasMonthly: medicareExtras } : {}),
    ...(oop !== undefined
      ? { oopMedical: outOfPocketGrowthFactors(d.startCalendarYear, d.people.map((p) => p.currentAge!), horizonYears).map((f) => oop * f) }
      : {}),
    ...(hsaOwnerIndex !== undefined ? { hsaOwnerIndex } : {}),
    ...(accumulation !== undefined ? { accumulation } : {}),
    ...(income !== undefined ? { income } : {}),
    ...(conversions !== undefined ? { conversions } : {}),
    ...(inheritedIras.length > 0 ? { inheritedIras } : {}),
    // Gap 5's KTD2: PRESENCE-keyed, in the draft's order (the row's `oneTimeInByItem` is index-aligned with it). A plan
    // with none writes no field: the engine refuses an empty list (one OFF shape).
    ...(oneTimeInflows.length > 0 ? { oneTimeInflows } : {}),
    taxableYield: { pool, built, ...(shift !== undefined ? { shift } : {}) },
    ...(loss !== undefined ? { capitalLossCarryover: loss } : {}),
    ...(itemized !== undefined ? { itemized } : {}),
    ...(setWithdrawals !== undefined ? { setWithdrawals } : {}),
  }
}

/** The run's cash (`SimulationParams.cash`), PRESENCE-KEYED: no key where the mix holds no cash in any year of the run.
 *  The share is `blendedMix`'s, the one Investment → Asset Allocation shows, so a fund's own cash counts. Year by year on
 *  a mix that shifts, through the same `mixPartIn` as the stock share beside it. */
function cashInRun(d: ScenarioDraft, path: LiveMixPath | null, horizonYears: number): Pick<SimulationParams, 'cash'> {
  const weight = blendedMix(d.enteredAccounts, d.tickerClassifications)?.mix.cash ?? 0
  const weightByYear = path === null ? undefined : Array.from({ length: horizonYears }, (_, t) => (t === 0 ? weight : mixPartIn(path, 'cash', d.startCalendarYear + t)))
  if (!(weight > 0 || weightByYear?.some((w) => w > 0))) return {}
  return { cash: { realReturn: cashRealReturn.value, weight, ...(weightByYear !== undefined ? { weightByYear } : {}) } }
}

/** `priceShift`: the build's price frame. A plan's own build passes {@link ownPriceFrame} (0 for a plan built in or before
 *  2026). A what-if copy's may add the higher-inflation build option (the engine-stresses plan's KTD6.3; {@link TableBaseWhatIf}):
 *  every dollar figure intake fixes in dollars (a pension without a full raise, a home sale's price paid and exclusion, a
 *  budget line at the same dollar amount, the HSA catch-up) loses value that much faster. It writes no engine field: the
 *  stress's own params edit sets the run's `inflationShift` and its market (`src/intake/stress.ts`). */
function buildParams(d: ScenarioDraft, priceShift: PriceShift): SimulationParams | null {
  if (missingRequiredFacts(d).length > 0) return null
  const horizonYears = horizonFor(d)
  const stockWeight = householdStockWeight(d)
  // Every balance is in: an owed one is a missing fact, and the gate above returned.
  const portfolio = d.enteredAccounts.reduce((s, a) => s + (a.valueToday ?? 0), 0)
  const overlay = buildOverlay(d, horizonYears, priceShift)
  const path = liveMixPath(d)
  const ruleBuild = spendingRuleBuild(d, overlay)
  return {
    initialPortfolio: portfolio,
    annualSpendingReal: d.annualSpendingReal!,
    // With any account entered, the derived household weight is the SOLE
    // source (missingRequiredFacts gates unresolved blends before this line).
    // householdStockWeight is null ONLY at zero accounts — the spine-route
    // coherent-dire $0 portfolio, where every return multiplies zero and the
    // weight is mathematically INERT: 0 is a placeholder that measures
    // nothing, never an in-range default standing in for a real blend
    // (burned/062).
    stockWeight: stockWeight ?? 0,
    // The mix that shifts, PRESENCE-KEYED: no key for a plan that holds today's mix for life, and none where there is no
    // mix to move from. Year 0 is `householdStockWeight`'s own figure, the scalar above, to the bit.
    ...(path !== null && stockWeight !== null
      ? { stockWeightByYear: Array.from({ length: horizonYears }, (_, t) => (t === 0 ? stockWeight : mixPartIn(path, 'stock', d.startCalendarYear + t))) }
      : {}),
    ...cashInRun(d, path, horizonYears),
    people: buildPeople(d),
    // The record of the one who passed, PRESENCE-KEYED, cut as the plan cuts every benefit.
    ...(d.forOne?.record !== undefined ? { lateSpouse: { ...d.forOne.record, pia: countedPia(d, d.forOne.record.pia) } } : {}),
    survivorSpendingRatio: d.survivorSpendingRatio,
    drawdownPolicy: d.drawdownPolicy,
    // P3·U10 — the custom order rides iff present; the 'custom'⟺order biconditional is
    // maintained at the control's write site + re-proven by validateParams (two-gate rule).
    ...(d.drawdownOrder !== undefined ? { drawdownOrder: d.drawdownOrder } : {}),
    market: marketFor(d),
    paths: 2_000,
    maxHorizonYears: horizonYears,
    longevityMode: 'sampled',
    // The budgetless survivor-medical lean (council 2026-10-08, B1): the household-ENTERED OOP
    // medical, carried as its own LIFELONG scalar so a budgetless couple's survivor years hold it
    // whole (`simulate.ts` `budgetlessSurvivorSpending`). PRESENCE-KEYED and BUDGETLESS ONLY: a
    // budget already injects the same M into its sticky floor below (validateParams refuses the
    // pair), and an absent entry writes no key at all (the reduce-to-spine signal). Never the
    // overlay's window-gated `oopMedical` stream — that one sizes the HSA cap and nothing else.
    // Every downstream builder spreads these params (`buildCandidateParams`, `buildSolveRequest`,
    // `applyCandidate`, `buildArmParams`, the spend solve's probes), so it rides each of them.
    ...(d.budget === undefined && d.health.oopMedicalAnnual !== undefined
      ? { survivorOopMedicalReal: d.health.oopMedicalAnnual }
      : {}),
    ...(overlay !== undefined ? { overlay } : {}),
    // His own inflation, PRESENCE-KEYED: only where he entered one and the run prices tax, whose price reads are its readers.
    ...(overlay?.taxEnabled === true && inflationRateOf(d) !== undefined ? { inflationRate: inflationRateOf(d)! } : {}),
    // P3·U9 — the compiled budget construct, DERIVED here (fidelity-over-duplication: only
    // the line items persist; the three component profiles are re-compiled every build).
    // The OOP-medical injection reads the SAME intake scalar `buildOverlay` fills the
    // overlay's oopMedical stream from — the single-source that makes the engine's
    // containment gate true by construction. Absent budget ⇒ absent construct ⇒ the
    // un-itemized scalar path, byte-identical to pre-U9. A line that changes at its own rate (gap 4's
    // U4) gets its price factors by sim year here, where the build year lives (`priceFrame.ts`, KTD3
    // and KTD4); the compile asks only for a rated line, so a plan without one never reaches the throw.
    ...(d.budget !== undefined
      ? {
          budget: compileBudget(d.budget, d.health.oopMedicalAnnual, horizonYears, (growthRate) => {
            if (d.startCalendarYear === undefined) {
              throw new Error(
                '[intakeMap] a budget line that changes at its own rate is priced from the plan’s build year, and the draft carries no startCalendarYear (no silent flat default, burned/062)',
              )
            }
            // A line at the same dollar amount (rate 0) is a fixed payment and takes the build's shift; a line at its own
            // rate keeps its unstressed factors (`priceFrame.ts`' header, KTD6.3), on his own inflation where he entered one.
            return ratedLineFactors(growthRate, d.startCalendarYear, horizonYears, growthRate === 0 ? priceShift : withoutPoints(priceShift))
          }),
        }
      : {}),
    // Gap 4's U6 (KTD2, KTD3, KTD8): the loans' real charges by sim year, PRESENCE-KEYED (no key for a plan with none
    // or an empty list, so every such run is the earlier run bit for bit).
    // Out-of-pocket medical's growth over prices, above the entered figure the spending already holds; the overlay's stream
    // (the HSA cap) carries the same growth from the same factors.
    ...((d.health.oopMedicalAnnual ?? 0) > 0
      ? {
          medicalGrowthReal: outOfPocketGrowthFactors(d.startCalendarYear, d.people.map((p) => p.currentAge!), horizonYears).map(
            (f) => d.health.oopMedicalAnnual! * (f - 1),
          ),
        }
      : {}),
    ...(d.loans !== undefined && d.loans.length > 0
      ? loanPaymentsRealFor(d.loans, d.startCalendarYear, horizonYears, priceShift, salePaidLoans(d, priceShift), ruleBuild.kind === 'rule' && ruleBuild.rule.style === 'guardrails')
      : {}),
    // Beside a style alone: with none, only a year table reads it, and puts it on its own run (`tableRequestsOn`).
    ...(ruleBuild.kind === 'rule' ? loansPaidEarlyFor(d, horizonYears, priceShift) : {}),
    // Long-term care (Build 1), PRESENCE-KEYED: no key unless a person has a care cost.
    ...longTermCareParams(d.longTermCareByPerson, horizonYears),
    ...careHomeParams(d, d.health.oopMedicalAnnual, horizonYears, priceShift),
    // Life insurance, PRESENCE-KEYED: no key unless a policy pays the other one.
    ...lifeInsuranceParams(d, horizonYears, priceShift),
    // The purchases (the spending-by-year build), PRESENCE-KEYED: no key unless one is charged inside the run.
    ...purchasesParams(d.purchases, d.startCalendarYear, horizonYears, priceShift),
    // Map gap 9's U5 (KTD1, KTD3, KTD14): the spending rule, PRESENCE-KEYED (no key for a plan with no style, or a style
    // that cannot build, so every such run is the earlier run bit for bit). Every downstream builder spreads these params
    // (date candidates included, KTD10); the strips that drop it live in `planAsEntered` (`@shared/model`). A style that
    // cannot build carries its reason through `spendingRuleBuildForRun`, never through the params.
    ...(ruleBuild.kind === 'rule' ? { spendingRule: ruleBuild.rule } : {}),
  }
}

/**
 * The loans' charges by sim year in the engine's real dollars (gap 4's U6; KTD3, KTD7, KTD8): each loan's schedule in its
 * own fixed dollars by calendar year from the build year (`loanSchedule.ts`, the one walk every screen reads), summed,
 * then divided by the one price index's growth from the build year (`priceFrame.nominalDeflator`), so a payment that
 * never changes in dollars shrinks in real terms and stops in its own calendar year on every tested stop. A payment is
 * a figure fixed in dollars, so it takes the build's `priceShift`, as a line at the same dollar amount does (higher
 * inflation shrinks it faster; `priceFrame.ts`' header). Index `t` is the calendar year `startCalendarYear + t`.
 *
 * `payoffs`: also the part of it that pays a loan off early, for Guardrails' starting share (`loanPayoffsReal`), with no key
 * where no payoff falls inside the run. A loan's early payoff year charges its balance and no payments, so that loan's whole
 * entry is the payoff, unless a home sale pays it: then the year's own payments come first, and only what the sale leaves is
 * the payoff. Both lists are summed in the same order and then divided once, so a payoff never passes its year.
 */
function loanPaymentsRealFor(
  loans: readonly LoanRecord[],
  startCalendarYear: number,
  horizonYears: number,
  priceShift: PriceShift,
  paidBySale: readonly SalePaidLoan[],
  payoffs: boolean,
): Pick<SimulationParams, 'loanPaymentsReal' | 'loanPayoffsReal'> {
  const dollars = new Array<number>(horizonYears).fill(0)
  const early = new Array<number>(horizonYears).fill(0)
  for (const loan of loans) {
    const { byYear, payoffLump, lastChargeYear } = loanSchedule(loan, startCalendarYear, startCalendarYear + horizonYears - 1)
    for (let t = 0; t < horizonYears; t++) {
      const payoff = payoffLump !== undefined && startCalendarYear + t === lastChargeYear
      // A home sale in the payoff's year pays its part of it, before the money reaches savings (`salePaidLoans`).
      dollars[t]! += payoff ? payoffYearCharge(loan, byYear[t]!, paidBySale) : byYear[t]!
      if (payoff) early[t]! += lumpAfterSale(loan, byYear[t]!, paidBySale)
    }
  }
  const real = (series: readonly number[]): number[] => series.map((nominal, t) => nominal / nominalDeflator(startCalendarYear, t, priceShift))
  return { loanPaymentsReal: real(dollars), ...(payoffs && early.some((x) => x > 0) ? { loanPayoffsReal: real(early) } : {}) }
}

/**
 * The loans paid off early inside the run, and what each charges if nobody can make that payoff
 * (`docs/plans/features/unpaid-loan.md`): the same loan's schedule with no payoff year, from the payoff's year on. PRESENCE-KEYED:
 * no key where no payoff falls inside the run. `priceShift` is the build's own, so both series stand in one frame.
 */
export function loansPaidEarlyFor(d: Pick<ScenarioDraft, 'loans' | 'oneTimeInflows' | 'startCalendarYear'>, horizonYears: number, priceShift: PriceShift): Pick<SimulationParams, 'loansPaidEarly'> {
  const start = d.startCalendarYear
  const paidBySale = salePaidLoans(d, priceShift)
  const out = (d.loans ?? []).flatMap((loan): EarlyPayoff[] => {
    const { payoffLump, lastChargeYear } = loanSchedule(loan, start, start)
    if (payoffLump === undefined || lastChargeYear === null || lastChargeYear < start || lastChargeYear >= start + horizonYears) return []
    const at = lastChargeYear - start
    const { payoffYear: _early, ...onItsPayments } = loan
    const deflators = Array.from({ length: horizonYears }, (_, t) => nominalDeflator(start, t, priceShift))
    const real = (nominal: number, t: number): number => nominal / deflators[t]!
    const usual = loanSchedule(onItsPayments, start, start + horizonYears - 1)
    const from = (series: (t: number) => number): number[] => deflators.map((_, t) => (t < at ? 0 : real(series(t), t)))
    return [
      {
        loanId: loan.id,
        at,
        chargedReal: real(payoffYearCharge(loan, payoffLump, paidBySale), at),
        usualReal: from((t) => usual.byYear[t]!),
        // Past the walk's century the balance is not known: never under what was owed at the payoff.
        owedReal: from((t) => usual.endBalanceByYear[t] ?? payoffLump),
        creditReal: from((t) => deflators[at]! * (1 + loan.interestRate / 12) ** (12 * (t - at))),
        ...(paidBySale.some((p) => p.loanId === loan.id) ? { bySale: true as const } : {}),
      },
    ]
  })
  return out.length > 0 ? { loansPaidEarly: out } : {}
}

/** The price frame of a plan's own build, with no stress: the dollars of its build year (`priceIndex.ts`' header). The
 *  same value a what-if copy of the plan builds in ({@link buildTableBase}), so the two read one set of deposit limits. */
const ownPriceFrame = (d: ScenarioDraft): PriceShift => priceFrameOf(d)

/** The spine (all-retired) route builder — `ParamsBuilders.buildSpineParams`. */
export function buildSpineParams(typed: ScenarioDraft): SimulationParams | null {
  const d = planForOne(typed)
  return spineParamsAt(d, ownPriceFrame(d))
}

/** The spine builder at a what-if copy's higher-inflation build option ({@link buildParams}). */
function spineParamsAt(d: ScenarioDraft, priceShift: PriceShift): SimulationParams | null {
  if (isDateRoute(d)) return null
  return buildParams(d, priceShift)
}

/** P3·U10 — the entered pre-tax total (the Roth lever's "is there anything to convert?" gate;
 *  mirrors the engine's own indeterminate closure — the UI just decides which calm face shows). */
export function draftPretaxTotal(d: ScenarioDraft): number {
  return d.enteredAccounts.reduce(
    (s, a) => (KIND_TO_BUCKET[a.kind] === 'pretax' ? s + (a.valueToday ?? 0) : s),
    0,
  )
}

/** P3·U11 — the engine's healthcare-PRICED domain as a draft predicate: the marketplace quote
 *  pair is entered AND a member is pre-65 (the exact gate `buildOverlay` prices on — this IS
 *  that expression, extracted so the Healthcare DOOR can never drift from the engine's own
 *  domain; insight 020/027: one predicate, every consumer). A post-65-only household reads
 *  false — its honesty surface is the verdict-level PRICED-Medicare disclosure
 *  (`showMedicarePricedNote` → `verdictMedicarePriced` + `verdictMedicareResidual`; the age-keyed
 *  unpriced note was retired by the Medicare-pricing unit, insight 080), never a hollow door (the
 *  council's categorical-gating condition, 2026-07-03). */
export function healthcarePriced(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  const under65 = d.people.flatMap((p, i) => (Number.isFinite(p.currentAge) && p.currentAge! < 65 ? [i] : []))
  // Nobody under 65: one of them can still have the months before a birthday in the plan's first year, where B9 prices them.
  if (under65.length === 0) return d.people.some((_, i) => pricedAt65(d, i))
  const { enrolled, slcsp } = marketplaceFigures(d)
  const quoted = enrolled !== undefined && slcsp !== undefined
  return under65.every((i) => {
    const kind = coverKindOf(d.health, i)
    return (quoted || !needsMarketplacePrice(kind)) && (kind === 'marketplace' || d.health.preMedicareCoverByPerson?.[i]?.premiumMonthlyToday !== undefined)
  })
}

/** Can the marketplace discount reach this plan: a premium is priced ({@link healthcarePriced}) and someone under 65 is on the
 *  marketplace, now or once COBRA runs out. "A premium is charged" and "the discount's rules apply" were one question until
 *  a former employer's plan could be entered. Every row, line and stress about the discount asks THIS one. */
export function marketplaceDiscountApplies(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  if (!healthcarePriced(d) || !d.people.some((_, i) => coverPriced(d, i) && needsMarketplacePrice(coverKindOf(d.health, i)))) return false
  // All retired, the years are known: COBRA can last until Medicare, and then no year reaches the marketplace.
  if (isDateRoute(d) || d.people.some((p) => p.currentAge === undefined || p.retirementAge === undefined)) return true
  const cover = coverInputs(d, horizonFor(d))
  return cover === undefined || coverLists(d, cover).slcsp.some((b) => b > 0)
}

/** The person chose COBRA, but the job it came from ended too long ago for the 18 months to reach the plan's first year, so no
 *  year charges it (`cobraInYear`). Someone still working may start it at any tested date, so it is never over there, except for
 *  the one who already has cover of their own. */
export function cobraIsOver(d: ScenarioDraft, i: 0 | 1): boolean {
  if (coverKindOf(d.health, i) !== 'cobra') return false
  const own = ownCoverPerson(d) === i
  if (isDateRoute(d) && !own) return false
  const stops = d.people.filter((_, j) => !own || j === i).map((p) => coverEndedAt(d, p))
  const s = Math.max(...stops)
  return Number.isFinite(s) && [0, 1].every((t) => cobraInYear(s, t, false) === null)
}

/** Someone under 65 has a plan that isn't plain marketplace cover: the pages then name the cost "Cover before Medicare". */
export const hasOtherCover = (typed: ScenarioDraft): boolean => {
  const d = planForOne(typed)
  return d.people.some((p, i) => (p.currentAge === undefined || coverPriced(d, i)) && coverKindOf(d.health, i) !== 'marketplace')
}

/** Someone is under 65, and nobody who is will ever be on the marketplace: no price is needed and no discount can reach the
 *  plan. An unknown age could still need one, so it answers no. */
export const nobodyOnMarketplace = (typed: ScenarioDraft): boolean => nobodyOnIt(planForOne(typed))
const nobodyOnIt = (d: ScenarioDraft): boolean =>
  hasOtherCover(d) && d.people.every((p, i) => (p.currentAge !== undefined && !coverPriced(d, i)) || !needsMarketplacePrice(coverKindOf(d.health, i)))

/** What B9 knows of the months before the birthday of whoever turns 65 in the plan's first year, by person, or undefined where it
 *  can price nobody's: the year then stays whole on Medicare, and Health Care says so. `priced`: `marketplaceFigures.pricedAt65`.
 *  `atWork`: he has said a plan at work covers them, so those months cost $0 while it lasts: the one who stopped, or the first of
 *  the two to stop where the other's later job covers them both. */
export function firstYearCoverOf(d: ScenarioDraft): readonly FirstYearCover[] | undefined {
  const later = laterStopFor(d)
  const covers = d.people.map((p, i): FirstYearCover => ({
    priced: pricedAt65(d, i),
    atWork:
      monthsBefore65ThisYear(p) > 0 &&
      isDateRoute(d) &&
      (p.workStatus === 'retired' ? d.health.employerPlanCoversRetiredMember === true : later !== undefined && later.personIndex !== i && later.coversBoth),
  }))
  return covers.some((c) => c.priced || c.atWork) ? covers : undefined
}

/** Does this plan split its first year at a 65th birthday, at some stop B9 tries (ledger v35's reach)? */
export const firstYearSplitForRun = (d: ScenarioDraft): ExposureRead =>
  buildSpineParams(d) === null && buildDateInput(d) === null ? 'unknown' : firstYearCoverOf(d) !== undefined ? 'priced' : 'unpriced'

/** P3·U11 follow-up (the post-65 Medicare pricing unit) — the all-known-ages, all-65+ household:
 *  every member is 65+, so the household reaches no ACA marketplace quote pair, yet it pays base
 *  Part B + the IRMAA surcharge every year. This is the EXACT complement of `healthcarePriced`'s
 *  `ages.some(a < 65)` over known ages — buildOverlay's Medicare-only ENABLEMENT branch (age IS
 *  Medicare's enablement domain). It is NOT the disclosure seam: buildOverlay's degenerate
 *  early-return ($0 accounts + no premium + no income ⇒ NO overlay at all) sits UPSTREAM of this
 *  predicate, so "age says priceable" and "the run actually priced" genuinely diverge there —
 *  the ultramode fold's SS-only $0-portfolio witness. The disclosure reads `spineMedicarePriced`
 *  below, which reads the BUILT params' own overlay decision (the producer's output, never a
 *  re-derivation of its inputs — insight 080's fold-time sharpening). An unknown age is NOT a
 *  claim (the missing-fact gate has not resolved it), so the whole household must be age-known:
 *  a household with a still-unknown age reads false here AND false in `healthcarePriced` unless
 *  a KNOWN member is pre-65. */
export function medicareOnlyPriced(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  return (
    d.people.length > 0 &&
    d.people.every((p) => p.currentAge !== undefined) &&
    !d.people.some((_, i) => coverPriced(d, i))
  )
}

/** The SPINE-route "was Medicare priced in this run" — read off the BUILT params' own overlay
 *  decision, never re-derived from the draft's ages. `buildSpineParams` is the exact builder the
 *  headline run uses, so this is true iff the run's overlay carried `healthcareEnabled` — which
 *  the degenerate early-return household ($0 accounts, no premium, no income ⇒ overlay absent,
 *  Medicare priced $0) correctly reads as FALSE even though `medicareOnlyPriced` (ages) is true.
 *  A missing-facts draft (builder null) also reads false — no claim before a run exists. The
 *  date route never calls this (dateSearch forces `healthcareEnabled` on every candidate —
 *  structurally priced; Result's `isDateRoute` term short-circuits first). */
export function spineMedicarePriced(d: ScenarioDraft): boolean {
  return buildSpineParams(d)?.overlay?.healthcareEnabled === true
}

/** Does the SPINE run carry an inherited IRA's ledger (the Act 5 plan's U13)? Read off `buildSpineParams`' OWN overlay, the
 *  solve's base (insight 081), never the draft's account list: the recommendation holds every such ledger's pace fixed,
 *  and its disclosure says so exactly when the run carries one. */
export function spineInheritedHeld(d: ScenarioDraft): boolean {
  return (buildSpineParams(d)?.overlay?.inheritedIras?.length ?? 0) > 0
}

/** Roster-filter a BUILT overlay's `retirementState` to a PRICED code (or `undefined`). The ONE
 *  place the S5 disclosure turns a built-params field into a "priced?" answer: an absent field,
 *  `'elsewhere'`, and every recognised-but-UNBUILT roster state (SC/GA/DE) fall through to
 *  `undefined` (isPricedState is roster membership, NEVER a truthy string check). */
function pricedOverlayState(code: RetirementState | undefined): PricedState | undefined {
  return code !== undefined && isPricedState(code) ? code : undefined
}

/** The SPINE route's "which priced state did THIS run price?", read off `buildSpineParams`' OWN
 *  overlay output — the producer's OUTPUT, NEVER `draft.retirementState` (insight 081: the
 *  degenerate-overlay $0-portfolio/no-income household builds NO overlay ⇒ NO `retirementState`
 *  field ⇒ prices no state tax, even when the draft says 'NC'). `buildSpineParams` returns null on
 *  the date route, so this is spine-only by construction (undefined there). */
export function spineStatePriced(d: ScenarioDraft): PricedState | undefined {
  return pricedOverlayState(buildSpineParams(d)?.overlay?.retirementState)
}

/** The DATE route's own read — off `buildDateInput`'s `overlayBase` (`params.overlay`), the exact
 *  vector every swept candidate inherits. Read HERE (not via a bare `isDateRoute` disjunct): the
 *  Medicare `isDateRoute ||` shortcut works only because `dateSearch` forces `healthcareEnabled`
 *  on every candidate — but it does NOT force state pricing (roster-gated), so an 'elsewhere'
 *  date-route household must read UNPRICED, never a false "counted" (insight 080's exact
 *  recurrence). `buildDateInput` returns null on the spine route ⇒ undefined there. */
export function dateStatePriced(d: ScenarioDraft): PricedState | undefined {
  return pricedOverlayState(buildDateInput(d)?.params.overlay?.retirementState)
}

/** The route-aware S5 state-priced predicate: the PricedState code THIS run priced, else
 *  undefined. A route-safe UNION of the two producers' outputs (each is undefined on the OTHER
 *  route — `buildSpineParams`/`buildDateInput` return null off-route), so it needs NO
 *  `isDateRoute` disjunct: the forbidden `isDateRoute || spineStatePriced` would falsely price
 *  every date-route household, 'elsewhere' included. Result threads the result to every disclosure
 *  home; each derives its boolean gate as `!== undefined`. */
export function pricedStateForRun(d: ScenarioDraft): PricedState | undefined {
  return spineStatePriced(d) ?? dateStatePriced(d)
}

/** What a page may say of the household's state tax: the state this run priced; `'not-run'` where B9 prices the state but this
 *  plan built no tax part (nothing to tax yet, or a fact still owed); undefined where B9 does not price it, or none is chosen.
 *  The draft's state is read only to say "not run", never that a tax was counted ({@link pricedStateForRun}). */
export type RunStateTax = PricedState | 'not-run' | undefined
export function stateTaxForRun(d: ScenarioDraft): RunStateTax {
  return pricedStateForRun(d) ?? (spendStatePriced(d) ? 'not-run' : undefined)
}

/** One producer's built overlay, read for "does THIS run price the ACA discount in some year?" —
 *  mirrors the engine's own per-year gate (taxOverlay: `acaTable` present ⇔ `healthcareEnabled`,
 *  AND a finite positive `enrolledPremium[t]`; the pre-65 age condition is already baked into the
 *  built stream — the escalator sums only members pre-65 at t, and the Medicare-only branch ships
 *  NO quote stream at all). Reading the OUTPUT keeps every conservative arm free (insight 081):
 *  the degenerate early-return builds no overlay ⇒ false, and an unknown-age household never
 *  reaches `healthcareOn` ⇒ no stream ⇒ false — both KEEP the pre-65 omissions clause. The rule
 *  itself lives ONCE in `@engine/acaRegime` (the named-driver probe's inertness gate asks the same
 *  question, 2026-10-03) — never re-typed here. */
function acaPricedOverlayArm(o: OverlayParams | undefined): boolean {
  return planReachesDiscount(o)
}

/** The SPINE route's "did THIS run price the ACA discount?" — {@link acaPricedOverlayArm} over
 *  `buildSpineParams`' OWN overlay, the sibling of {@link spineMedicarePriced}. EXPORTED (never
 *  re-typed) for U17 §S4's staleness exposure record: a copy of this arithmetic under a comment
 *  claiming it matches is not a pin (insights 032/081) — the consumer source-binds to THIS.
 *
 *  This is the read that makes the all-65+ household honest: it takes `buildOverlay`'s
 *  Medicare-only branch (`intakeMap.ts:683-686` — "healthcareEnabled with NO ACA quote pair"),
 *  so `enrolledPremium` is absent, the engine's per-year ACA gate
 *  (`taxOverlay.ts:4526-4531`) can never open, and this correctly reads FALSE. `buildSpineParams`
 *  returns null on the date route ⇒ false there (the caller handles that route separately —
 *  reading false as "unpriced" off-route would be the insight-080 shortcut, not a fact). */
export function spineAcaPriced(d: ScenarioDraft): boolean {
  return acaPricedOverlayArm(buildSpineParams(d)?.overlay)
}

/** The DATE route's BASE-overlay ACA read — `buildDateInput`'s pre-sweep `params.overlay`, the
 *  vector every swept candidate inherits.
 *
 *  BOTH DIRECTIONS, AND WHERE EACH IS VALID:
 *    · FALSE is EXACT everywhere. Where everyone goes on the marketplace, `buildCandidateParams` derives each
 *      candidate's two lists from this one through `buildHealthcareStreams`, which only WINDOW-GATES an entered
 *      stream and never synthesizes one, so gating can only SHRINK positives: no base stream ⇒ no candidate offset can
 *      price ACA ⇒ the household is PROVEN unexposed (`date65`, the all-65+ still-working seed, is the witness). Where
 *      somebody has another plan, or cover of their own, each candidate composes its lists anew from `coverByPerson`
 *      instead; this base is then every year a plan could be charged at any tested date, with COBRA left out
 *      ({@link coverLists}), so a year with a discount at some date has one here. That is the
 *      arm the staleness silence rides, and it cannot lie.
 *    · TRUE describes THE BASE RUN — correct for a surface that describes the pre-crown state.
 *
 *  WHY INSIGHT 088 DOES NOT BITE AT THE RE-ENTRY GATE (pilot ruling 2026-07-25). 088 says a
 *  predicate must read the producer of the run THE SURFACE DESCRIBES. The re-entry gate runs at
 *  UNLOCK, BEFORE any date search dispatches — there IS no crowned run for it to describe, so
 *  the base overlay IS this surface's producer. 088's trap is a surface sitting beside a CROWNED
 *  preview (the Roth omissions note, where a work-to-65+ crown window-gates ACA to zero years
 *  while the base stream is still positive) — a different surface, a different producer.
 *
 *  FORBIDDEN BESIDE ANY CROWNED SURFACE. Do not reuse this predicate next to a landed date,
 *  preview, or verdict: there it WOULD claim an exposure the crowned run may not have. That
 *  neighbourhood has its own producer read — {@link acaPricedForRun}, off
 *  `buildControlPreviewParams` — and it is not interchangeable with this one.
 *
 *  WHAT READING IT AS `'unknown'` COST (the first cut, corrected): the enhanced-subsidy flip —
 *  the ONE legislative event `verify:aca` gates every build on — would have reached pre-65
 *  marketplace planners, the population it hits hardest, as the nameless "we can't tell" line
 *  with no hero echo, where the pre-U17 build named it. A silent stale on the most consequential
 *  clock in the app, to dodge a trap that is not set here. */
export function dateBaseAcaPriced(d: ScenarioDraft): boolean {
  return acaPricedOverlayArm(buildDateInput(d)?.params.overlay)
}

/** "Did the DATE route's run price Medicare?" — `dateSearch` forces `healthcareEnabled: true` on
 *  EVERY candidate (`dateSearch.ts:418`), so the only question left is whether a run exists at
 *  all: `buildDateInput` returns null off-route / on missing facts, and an overlay-less
 *  household (the degenerate early-return) prices no healthcare whatever the sweep forces —
 *  `buildCandidateParams` throws on it and `runDateSearch` pre-rejects it calmly. Reading the
 *  BUILT overlay's presence (never the ages) is the insight-080 fix: the age predicate
 *  `medicareOnlyPriced` diverges from the run at exactly that early return. */
export function dateMedicarePriced(d: ScenarioDraft): boolean {
  return buildDateInput(d)?.params.overlay !== undefined
}

/** The BUILT params of the run THIS draft describes, route-unioned — the {@link pricedStateForRun}
 *  idiom, and route-safe for the same reason: each builder returns null OFF its own route
 *  (`buildSpineParams` on the date route, `buildDateInput` on the spine), so the `??` can never
 *  cross routes. A spine household that builds no overlay still yields non-null PARAMS here (the
 *  $0-portfolio coherent-dire run) — the overlay's absence is the fact the readers below want,
 *  never a proxy for "no run happened". */
function builtRunParams(d: ScenarioDraft): SimulationParams | null {
  return buildSpineParams(d) ?? buildDateInput(d)?.params ?? null
}

/** "Is anyone in THIS run paid Social Security?" — the pricing ledger's `socialSecurity` family. */
export const socialSecurityForRun = (d: ScenarioDraft): boolean => {
  const params = builtRunParams(d)
  return params !== null && (params.people.some((p) => p.pia > 0) || (params.lateSpouse?.pia ?? 0) > 0)
}

/** "Does THIS run hold a spousal part that turns on when it starts or on delayed credits?" — the ledger's row-level
 *  `reach: 'spousal-part'`, the engine's own test over the people the run is built from. */
export const spousalPartForRun = (d: ScenarioDraft): boolean =>
  spousalPartTurnsOnStartOrCredits((builtRunParams(d)?.people ?? []).map((p) => benefitPersonOf(p)))

/** Does THIS run hold cash in some year? Its own key (`cashInRun`), so a fund's own cash counts here as it does in the run. */
export const cashInRunFor = (d: ScenarioDraft): boolean => builtRunParams(d)?.cash !== undefined

/** "Can THIS run reach a first year alone where a check held back in December meets a year pay holds whole?" — the ledger's
 *  row-level `reach: 'carried-check'`, the earnings test's own read. On the date route the built run holds whoever works at a
 *  stop still ahead, so the read says they work, whatever date the search finds. `'unknown'` where no run can be built or the
 *  benefit rules refuse the draft (a claim age outside 62 to 70): the unlock must never crash on it. */
export function carriedCheckForRun(d: ScenarioDraft): ExposureRead {
  const people = builtRunParams(d)?.people
  if (people === undefined) return 'unknown'
  try {
    return carriedCheckCanMeetAFullYear(people, personOffsetsFor(people).offsets) ? 'priced' : 'unpriced'
  } catch {
    return 'unknown'
  }
}

/** "Did counting deaths before 65 move THIS run?" — the ledger's `lifespans` family. Read off the built run's people, so on the plan for
 *  one the late one's age never counts. `'priced'`: someone living is under 65. `'unknown'`: a couple of 65 or older with one still at
 *  work, whose Medicare income and budget's years can move, in the futures where the worker dies first. `'unpriced'` is a PROOF: nothing moves. */
export function lifespansForRun(d: ScenarioDraft): ExposureRead {
  const people = builtRunParams(d)?.people
  if (people === undefined) return 'unknown'
  if (people.some((p) => p.currentAge < 65)) return 'priced'
  return people.length > 1 && personOffsetsFor(people).offsets.some((o) => o.retire > 0) ? 'unknown' : 'unpriced'
}

/** "Did THIS run build a tax overlay at all?" — the FEDERAL tax family's exposure read for U17
 *  §S4's staleness gate. `taxEnabled: true` is hardcoded on every built overlay
 *  (`intakeMap.ts:653`) and `consumedConstants.ts:119` gates the whole `tax.` family on exactly
 *  that flag, so overlay-absent ⟺ no tax constant was consumed ⟺ the recompute is byte-identical
 *  under any tax vintage. The population that reads FALSE is real and save-ready: `buildOverlay`'s
 *  degenerate early return (no accounts, no marketplace premium, no ongoing income) — a
 *  Social-Security-only household.
 *
 *  ITS OWN READ, never `!spineMedicarePriced` (insight 081). The two agree on every household the
 *  app can build TODAY — but by coincidence, not by law: `missingRequiredFacts` requires the
 *  marketplace quote pair whenever a member is pre-65 (lines 213-219) and an all-65+ household
 *  takes the Medicare-only branch, so a save-ready overlay always carries `healthcareEnabled`.
 *  Two unrelated rules, one accidental equality — precisely the shape insight 080 records
 *  breaking. This reads the flag it is actually about. */
export function overlayBuiltForRun(d: ScenarioDraft): boolean {
  return builtRunParams(d)?.overlay !== undefined
}

/** What THIS draft's saved style builds for its run (map gap 9's U5, R16, KTD14): the same {@link spendingRuleBuild}
 *  call `buildParams` spreads `spendingRule` from, on the run's own built overlay, so a style the run could not build
 *  carries its reason here (the rule's row shows it as unread, U7) and the params carry no rule. `undefined` when the
 *  draft builds no run at all (a missing fact): there is no rule reading to be unread. Route-unioned through
 *  `builtRunParams`; a what-if copy reads the copy's own draft. */
export function spendingRuleBuildForRun(d: ScenarioDraft): SpendingRuleBuild | undefined {
  const params = builtRunParams(d)
  return params === null ? undefined : spendingRuleBuild(d, params.overlay)
}

/** "Does THIS run price a contribution stream?" — the accumulation construct on the run's own
 *  BASE overlay, U17 §S4's exposure read for the contribution-limit clock.
 *
 *  READ THE BASE, NOT A CANDIDATE. `buildCandidateParams` sets `accumulation` on EVERY date
 *  candidate unconditionally (`dateSearch.ts:419` — its presence keys the §7 working-year
 *  zero-withdrawal clamp), so a candidate's `accumulation !== undefined` is a constant `true`
 *  and discriminates nothing. What it actually carries is this base overlay's streams,
 *  TRUNCATED (`truncateStreams(enteredContributions?.[i] ?? {}, Y)`) — and `buildOverlay` spreads
 *  `accumulation` only when {@link workingYearsContribute} holds: some WORKING owner's account carries a
 *  positive contribution, match, or employer-HSA dollar. A 66/retired +
 *  62/working couple whose accounts all belong to the retired spouse therefore sweeps candidates
 *  with `{}` streams and reads no limit: `consumedConstants.ts:174` gates the `contributions.`
 *  family on the construct, and the limits are read only INSIDE `contributionStreamsFor` (each year's
 *  deposit ceiling and the §415(c) match trim), which returns early for a non-working
 *  owner (`intakeMap.ts:467-470`) and never runs for an owner with no accounts. */
export function contributionsPricedForRun(d: ScenarioDraft): boolean {
  return builtRunParams(d)?.overlay?.accumulation !== undefined
}

/** "Does the 2026-10-08 survivor-medical lean move THIS run's spend?" — the engine-pricing ledger's
 *  `spending` family exposure read (ledger v11) for U17 §S4's staleness gate. The BUILT params of the
 *  run this draft describes (route-unioned — the field is LIFELONG and Y-invariant, so the date
 *  route's base params carry exactly what every swept candidate inherits through
 *  `buildCandidateParams`' spread), read through the engine's OWN predicate
 *  (`survivorMedicalLeanMoves` — budgetless ∧ couple ∧ sampled ∧ M > 0 ∧ S > 0 ∧ r ≠ 1), never a
 *  re-derivation from the draft's fields (insights 080/081). FALSE means no survivor year moved:
 *  the field absent or 0, a single person or a budget is byte-identical; r = 1 is unmoved up to one
 *  ulp when M carries cents (never a displayed figure). TRUE includes r > 1 — refused when
 *  committed, but a vault can still carry one (the codec checks finiteness only), and there the
 *  lean moves the spend too. */
export function survivorMedicalLeanForRun(d: ScenarioDraft): boolean {
  const params = builtRunParams(d)
  return params !== null && survivorMedicalLeanMoves(params)
}

/** "Does THIS run carry spending the household fixed in its own dollars?" — the built params' compiled budget holds a
 *  rated track (gap 4's U4: a line that stays the same dollar amount or goes up by its own percent), or the run carries
 *  loans (gap 4's U6: `loanPaymentsReal`), or it charges a purchase with a yearly change of its own. Each is divided by the price path's growth (`priceFrame.ts`'s `cpiGrowth`,
 *  which reads `medicareCostTrend`), so a new edition of that table re-prices it even where no Medicare is priced (the
 *  register's gap 4 leftover (c)). Route-unioned like its siblings: the compiled budget and the loans' series are
 *  Y-invariant and ride every swept candidate. It reads rated lines, loans and purchases only, so FALSE is not a proof that nothing
 *  outside Medicare reads the path: a Guardrails skip reads it every year (`simulate`'s skip frame, `framePriceStep`)
 *  and is not counted here. */
export function priceFramedSpendingForRun(d: ScenarioDraft): boolean {
  const params = builtRunParams(d)
  // His own inflation replaces the path, so a new edition of the table moves none of it.
  if (params === null || params.inflationRate !== undefined) return false
  if ((params.budget?.rated?.length ?? 0) > 0 || params.loanPaymentsReal !== undefined) return true
  // The built series can't say which purchase it came from, so the list is read: one that rises with prices is in today's
  // dollars and never touches the price path.
  return purchasesAhead(d, d.startCalendarYear + params.maxHorizonYears - 1).some((p) => p.growthRate !== undefined)
}

/** "Can the 2026-10-20 working-year tax floor move THIS run?" — the engine-pricing ledger's ROW-LEVEL
 *  `reach: 'working-years'` read (ledger v12, both of its families) for U17 §S4's staleness gate. Each
 *  route walks its OWN producer through the engine's one predicate (insights 080/081 — never an age,
 *  pension or route shortcut):
 *    · DATE — `workingYearTaxReach` over `buildDateInput`'s output: every candidate the sweep builds,
 *      on the no-death and every single-death timeline (a still-working survivor's §202 benefit and an
 *      inherited pre-tax pool are inside the clamp's domain — insight 027).
 *    · SPINE — `workingYearTaxReachOfRun` over `buildSpineParams`' output: an all-retired run carries
 *      no accumulation construct (`buildOverlay` builds it only for a WORKING owner's contribution),
 *      so it never clamps — read from the walk, not asserted from the route.
 *  `'unknown'` where no run can be built (the missing-facts residual), and where the date route's
 *  candidate construction THROWS on a draft that is otherwise buildable — `runDateSearch` turns that
 *  same throw into its calm input-failure, so the exposure is genuinely undecidable, and the re-entry
 *  gate (which reads this at unlock) must never crash on it. Never a silent `'unpriced'`. */
export function workingYearTaxForRun(d: ScenarioDraft): ExposureRead {
  const input = buildDateInput(d)
  if (input !== null) {
    try {
      return workingYearTaxReach(input)
    } catch {
      return 'unknown'
    }
  }
  const spine = buildSpineParams(d)
  return spine === null ? 'unknown' : workingYearTaxReachOfRun(spine)
}

/** "Can what lowers federal income, or the state's own itemized list, lower THIS run's state tax?": the ledger's
 *  `reach: 'state-deductions'` read, off the BUILT params on either route. An unbuildable draft reads `'unknown'`. */
export function stateDeductionsForRun(d: ScenarioDraft): ExposureRead {
  const params = builtRunParams(d)
  if (params === null) return 'unknown'
  return params.overlay !== undefined && stateDeductionsReach(params.overlay, d.startCalendarYear, priceFrameOf(d)) ? 'priced' : 'unpriced'
}

/** "Does THIS run read the yield table's figures?" — the exposure read for the yield table's clock (the yearly yield
 *  build's KTD12; `DateVintageV3.yieldTableAsOf`), three-valued like its working-year siblings, read off the BUILT params
 *  of the run this draft describes (route-unioned: the profile and every money source below are Y-invariant, so the date
 *  route's base params carry what every swept candidate inherits), never a re-derivation from the draft's fields.
 *   · `'unknown'` — no run can be built (the missing-facts residual).
 *   · `'unpriced'` — the run carries no tax-on profile (the yield is priced nowhere), or every entered brokerage account
 *     with dollars is typed AND nothing the run does can build taxable money: no figure of the table is ever multiplied.
 *   · `'priced'` — the profile producer lists an entered account resting on the estimate, a mix that shifts moves the
 *     entered taxable money's rates by the table's figures, or the built overlay carries a
 *     source that can build taxable money, which always takes the estimate (R7): required withdrawals on with pre-tax
 *     money (entered, or deposited by a deferral or a match), a taxable deposit stream, a saved left over (the construct's,
 *     or the date route's input), a retired year's saved income, one-time money, a life insurance payout, or an inherited IRA. Over-including only over-discloses (an RMD excess
 *     that never comes, a deposit the run forfeits). */
export function yieldTableReadForRun(d: ScenarioDraft): ExposureRead {
  const params = builtRunParams(d)
  if (params === null) return 'unknown'
  const overlay = params.overlay
  if (overlay === undefined || overlay.taxEnabled !== true || overlay.taxableYield === undefined) return 'unpriced'
  if (taxableYieldProfile(d).estimatedAccounts.length > 0) return 'priced'
  // The mix that shifts moves even a typed account's rates, by the change in the table's estimate.
  if (overlay.taxableYield.shift !== undefined && overlay.buckets.taxable > 0) return 'priced'
  const streams = overlay.accumulation?.contributionsByPerson ?? []
  const positive = (s: readonly number[] | undefined): boolean => s !== undefined && s.some((x) => x > 0)
  const pretaxHeld = overlay.buckets.pretax > 0 || streams.some((s) => positive(s.pretax) || positive(s.employerMatch))
  if (overlay.rmdEnabled && pretaxHeld) return 'priced'
  if (streams.some((s) => positive(s.taxable))) return 'priced'
  if (overlay.accumulation?.workingYearLeftOverSavedReal !== undefined) return 'priced'
  if (buildDateInput(d)?.workingYearLeftOverSavedReal !== undefined) return 'priced'
  if (overlay.retiredIncomeSaved === true) return 'priced'
  if (overlay.oneTimeInflows !== undefined || params.careHome?.homeSale !== undefined || params.lifeInsurance !== undefined || overlay.inheritedIras !== undefined) return 'priced'
  return 'unpriced'
}

/** "Does THIS run's stock weight READ the dated ticker-blend table?" — U17 §S4's exposure read
 *  for the `BLEND_SNAPSHOT_AS_OF` clock, and the reason the nameless aggregate's sentence is true
 *  of every household that hears it.
 *
 *  THREE CONJUNCTS, each a proof of consumption:
 *    1. A run exists at all (`builtRunParams`) — an unbuildable draft proves nothing either way.
 *    2. `householdStockWeight` is non-null. It returns null at zero accounts, at any unresolved
 *       blend, AND at a $0 total (line 318) — in which case `buildParams` takes the documented
 *       inert `stockWeight ?? 0` (line 716) and NO table row can move the answer.
 *    3. Some account with real dollars resolves through the table, by its one ticker or by a line it
 *       holds ({@link readsFundTable}: `findBlendRow`, the SAME function, never a re-typed ticker list).
 *       A household of manual blends (every `?vault` plant's base seed today) is provably inert:
 *       `BLEND_SNAPSHOT_AS_OF` is one MAX `asOf` over ALL rows (`tickerBlend.ts:1573-1577`), so
 *       re-dating a single fund fires the clock for everyone — telling THEM "the fund data we
 *       read your accounts against changed" was the same falsehood the healthcare split killed.
 *  The `valueToday > 0` term in (3) is not decoration: `householdStockWeight` weights each row by
 *  dollars, so a $0-balance ticker account contributes `w × 0` and its row is equally inert. */
export function blendTableReadForRun(d: ScenarioDraft): boolean {
  if (builtRunParams(d) === null) return false
  if (householdStockWeight(d) === null) return false
  return d.enteredAccounts.some((a) => (a.valueToday ?? 0) > 0 && readsFundTable(a))
}

/** "Does the run the Roth preview describes price the ACA discount?" — the O16 council's
 *  producer's-output predicate (2026-07-17, wf_fd7f75cb-916) for the omissions note's pre-65
 *  axis. The engine prices the conversion→MAGI→discount coupling in BOTH preview arms whenever
 *  ACA is priced (taxOverlay's per-year gate; roth.ts runs both arms at identical fidelity), so
 *  the note's "pre-65 health-plan side effects — not counted" clause is FALSE exactly there and
 *  must narrow to the true residual (plan cost-sharing).
 *
 *  Reads {@link buildControlPreviewParams} — the EXACT params builder the two-arm preview beside
 *  the note executes — never `buildDateInput`'s pre-sweep base overlay (the O16 ultramode fold,
 *  same day: the base quote stream is positive for any member pre-65 TODAY, but the CROWNED
 *  candidate window-gates ACA to post-crown pre-65 years, so a work-to-65+ crown prices ZERO
 *  ACA years while the base read claimed priced — the insight-081 class one producer deeper.
 *  The state sibling {@link pricedStateForRun} can read the base overlay only because
 *  `retirementState` is Y-invariant; the quote stream is not). Spine: the same spine params as
 *  the headline. No crowned date: null ⇒ false — conservative, and the note only renders beside
 *  a landed preview, which is withheld there anyway. */
export function acaPricedForRun(typed: ScenarioDraft, crownedOffsetYears: number | undefined): boolean {
  const d = planForOne(typed)
  return acaPricedOverlayArm(buildControlPreviewParams(d, crownedOffsetYears)?.overlay)
}

/** {@link acaPricedForRun}'s other no: the run charges cover before Medicare, and nobody can get the marketplace discount in any
 *  year of it (other plans at full price, or someone who could join the plan at work). A conversion's income then changes no
 *  health cost before 65. False on a plan whose cover is all plain marketplace. */
export function noDiscountInRun(typed: ScenarioDraft, crownedOffsetYears: number | undefined): boolean {
  const d = planForOne(typed)
  if (!hasOtherCover(d) && ownCoverPerson(d) === null) return false
  const o = buildControlPreviewParams(d, crownedOffsetYears)?.overlay
  return o?.preMedicareCover !== undefined && !planReachesDiscount(o)
}

/** Does the plan price this draft's state income tax, so the spending question leaves that tax out? DRAFT-keyed
 *  deliberately: the instruction precedes the run, so it reads the answer being edited, not a producer's output; OUTPUT
 *  surfaces (the verdict/lever/sheet disclosures) stay producer-keyed via {@link pricedStateForRun} (insight 081). */
export function spendStatePriced(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  return d.retirementState !== undefined && isPricedState(d.retirementState)
}

/** The typical monthly extras in the dollars of the plan's own build year. The sourced figure is a 2026 price, so a plan built
 *  later starts from it grown ({@link medicareExtrasGrowth}) and repriced to that year, as a figure typed that year would be.
 *  A plan built in or before 2026 reads the sourced figure itself. */
export function typicalExtrasMonthlyFor(startCalendarYear: number): number {
  const sourced = medicareExtrasTypicalMonthly()
  const from = medicareCostTrend.value.anchorYear
  const to = priceFrameBase(startCalendarYear)
  return to === from ? sourced : sourced * medicareExtrasGrowth(from, to) * cpiGrowth(from, to, 0)
}

/** Resolve the Medicare-extras payment fork to per-person MONTHLY dollars (the ask-for-
 *  Medicare-extras unit — the ONE fork→dollar owner; the engine never sees provenance):
 *  'entered' → the person's own dollar; 'none' → an AFFIRMED $0 (the Medicare-Advantage arm,
 *  honest); 'typical' / 'unanswered' / an ABSENT field → the conservative-HIGH typical
 *  FUNDED — never a silent $0 (forbidden shape (b): absence deletes a real recurring bill,
 *  the cardinal optimistic sin; contrast oopMedical, whose blank is owed by intake beside any spending,
 *  `medicalOwed`, so no run reads it).
 *  A mid-entry 'entered' with NO committed dollar also degrades to the TYPICAL (conservative
 *  — an unfinished answer never zeroes a bill; the R19 sanity rule names the half-answered
 *  state at the field before Save can persist it). */
export function resolveMedicareExtrasMonthly(
  d: Pick<ScenarioDraft, 'medicareExtrasByPerson' | 'startCalendarYear'> & { readonly people: ReadonlyArray<unknown> },
): readonly number[] {
  const typical = typicalExtrasMonthlyFor(d.startCalendarYear)
  return d.people.map((_, i) => {
    const e = d.medicareExtrasByPerson?.[i]
    if (e === undefined) return typical
    if (e.kind === 'none') return 0
    if (e.kind === 'entered') {
      return e.monthly !== undefined && Number.isFinite(e.monthly) ? e.monthly : typical
    }
    return typical // 'typical' | 'unanswered'
  })
}

/** Whether the run charges Medicare once every fact the plan still owes is in, for a card with no run to read. Someone
 *  working: a date needs savings to test. Someone under 65: the marketplace price, or their own plan's, is owed until it is in,
 *  and it opens the overlay. Everyone 65 or older: only where something opens it, so a couple with no accounts and no other income reads no. */
export function chargesMedicareOnceAnswered(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  const ages = d.people.map((p) => p.currentAge)
  if (isDateRoute(d) || ages.some((a) => a === undefined || a < 65)) return true
  return opensOverlay(d, compileIncomeStreams(d.incomeStreams, ages as number[], horizonFor(d), marketFor(d).inflation.mean))
}

/** One person's extras disclosure state (the F5 three-way, per person). */
export interface MedicareExtrasPersonView {
  /** The BUILT funded monthly dollar (the params builder's own output — insight 081: the
   *  priced claim reads the producer's OUTPUT, never a re-derivation of its inputs). */
  readonly monthly: number
  /** Where the dollar came from — a DRAFT fact (who chose what at the fork), which is an
   *  intake-provenance claim, not an engine claim, so reading the draft for it is honest. */
  readonly provenance: 'entered' | 'affirmed-zero' | 'typical'
}

/** The route-aware BUILT-params extras view (F5's disclosure source). NULL ⇒ this run prices
 *  no Medicare-bearing overlay at all (missing facts / the degenerate early-return / no
 *  healthcare arm) — no claim is made. `buildParams` is the ONE shared body both routes
 *  consume (the date route's candidates inherit the identical Y-invariant vector through
 *  `buildCandidateParams`'s `...overlayBase`), so this is the producer-output read for
 *  BOTH populations. */
export function medicareExtrasView(typed: ScenarioDraft): readonly MedicareExtrasPersonView[] | null {
  const d = planForOne(typed)
  const overlay = buildParams(d, ownPriceFrame(d))?.overlay
  if (overlay?.healthcareEnabled !== true) return null
  const vector = overlay.medicareExtrasMonthly
  if (vector === undefined) return null
  return vector.map((monthly, i) => {
    const e = d.medicareExtrasByPerson?.[i]
    const provenance: MedicareExtrasPersonView['provenance'] =
      e?.kind === 'entered' && e.monthly !== undefined
        ? 'entered'
        : e?.kind === 'none'
          ? 'affirmed-zero'
          : 'typical'
    return { monthly, provenance }
  })
}

/** {@link MedicareExtrasPersonView} + the person's display label, resolved ONCE. */
export interface MedicareExtrasDisclosurePersonView extends MedicareExtrasPersonView {
  readonly who: string
}

/** The ONE disclosure-view assembly both F5 homes consume (Result's hero appendix + the
 *  Healthcare door sheet). The You/Your-spouse name fallback is resolved here exactly once
 *  so the two populations can never drift on name semantics — the byte-duplicated per-home
 *  IIFE pair was folded by the extras ultramode review (2026-07-12). */
export function medicareExtrasDisclosureView(
  d: ScenarioDraft,
): readonly MedicareExtrasDisclosurePersonView[] | null {
  const view = medicareExtrasView(d)
  if (view === null) return null
  return view.map((p, i) => ({
    ...p,
    who: d.people[i]?.name ?? (i === 0 ? copy.personYou : copy.personSpouse),
  }))
}

/**
 * P3·U10 — the control-preview anchor: the SimulationParams the two-arm what-if runs against.
 * All-retired ⇒ the spine params at today's anchor (the household's live answer). Still-working
 * ⇒ the CROWNED candidate's params (the plan the date answer named) — the caller passes the
 * crowned lifestyle offset from the resolved answer; with NO crowned date there is no honest
 * plan anchor and the preview is withheld (null — the surface says so calmly rather than
 * fabricating a "retire now" the household never chose). Built at the PROVISIONAL path tier:
 * the preview is a live what-if, and the committed Apply re-runs the full pipeline anyway.
 */
export function buildControlPreviewParams(
  d: ScenarioDraft,
  crownedOffsetYears: number | undefined,
): SimulationParams | null {
  if (!isDateRoute(d)) return buildSpineParams(d)
  if (crownedOffsetYears === undefined) return null
  const input = buildDateInput(d)
  if (input === null) return null
  return buildCandidateParams(input, crownedOffsetYears, DATE_SEARCH_PATHS.provisional)
}

/**
 * A what-if's left-over credit: the PLAN's own (`carriedWorkingYearLeftOver` on the plan's committed draft), carried
 * into the copy's build, never one re-judged on the copy (the workbench plan's U14 left-over rule). A spending lever
 * moves the working-year quote on the copy alone, so a confirmed W reads stale there and a re-judgment would drop the
 * credit, mixing the spending effect with a phantom loss. Never rosy: `workingYearCredit` caps the credit at the
 * what-if run's own year-0 print and that year's cash. `fromPlan` undefined: the plan carries none, so neither does
 * the what-if. Passed by a what-if's build only (`buildTableBase`'s `whatIf`); absent, a builder judges its own draft.
 */
export interface PlanLeftOver {
  readonly fromPlan: number | undefined
}

/** The date input a build compiles from: `buildDateInput`, or, for a what-if's copy, the same input carrying the
 *  plan's own left-over figure in place of the copy's own judgment (`PlanLeftOver`). */
function dateInputFor(d: ScenarioDraft, whatIf: TableBaseWhatIf | undefined): DateSearchInput | null {
  if (whatIf === undefined) return buildDateInput(d)
  const input = buildDateInputBeforeLeftOver(d, priceFrameOf(d, whatIf.inflationShift))
  if (input === null) return null
  const { leftOver } = whatIf
  return leftOver.fromPlan === undefined ? input : { ...input, workingYearLeftOverSavedReal: leftOver.fromPlan }
}

/**
 * The year-by-year table's base run (workbench plan KTD9): the run whose one named future the table shows, and the
 * spending pass its ledger rows record.
 *
 *  - All retired: the spine params, the full pass.
 *  - Working: the candidate at the stop year `which` names, on that year's own spending track (`stopYears.ts`, the one
 *    home of both years). `'entered'` is the plan as entered: the band's offset on the band's track (the floor track
 *    records the essentials floor's pass, and the table's heading says so), or, with neither track dated, the window top
 *    on the full pass; the heading says no date was found in the window. `'headline'` follows the plan's spending style.
 *  - Working, a track dated but no band: withheld, and the table says so.
 *
 * `which` is required, so typecheck lists every caller, and a call without it throws: Vitest does not typecheck, and a
 * call in the old shape hands the what-if in its place.
 *
 * `outcome` is the store's COMMITTED date answer for this very draft (the caller's contract: the table is requested on
 * each committed date answer, never on the edit, KTD9). The account grouping is captured here, with the run, so the
 * table names each source's accounts from the compile that opened its ledgers, never from the live draft.
 *
 * A what-if's rows (U14) pass `whatIf`: `d` is then the what-if's copy and `outcome` the PLAN's committed answer, so
 * the track and the route stay the plan's; the candidate is built at the stop-year lever's offset when the bundle holds
 * one (else the plan's own), carrying the plan's left-over credit (`PlanLeftOver`).
 */
export interface TableBaseWhatIf {
  /** The stop-year lever's offset; absent ⇒ the plan's own (the band's, or the window top). */
  readonly offsetYears?: number
  readonly leftOver: PlanLeftOver
  /** Higher inflation's build option (the engine-stresses plan's KTD1 and KTD6.3; a stress copy's, through
   *  `DraftCopy.inflationShift`): the points, as a fraction, every dollar figure intake fixes in dollars loses value faster
   *  ({@link buildParams}). Absent ⇒ 0, every figure as the plan's own build makes it. */
  readonly inflationShift?: number
}

/** Which plan a table's run is: everyone retired (`spine`), or why work stops in its year ({@link StopYearBasis}). */
export type TableRoute = 'spine' | 'dated' | 'no-date' | 'typed'

export type TableBase =
  | {
      readonly kind: 'run'
      readonly params: SimulationParams
      readonly track: 'full' | 'floor'
      readonly route: TableRoute
      readonly sources: AccountSources
      /** The date route only: the offset the candidate was built at (the band's, or the window top), so the
       *  table's heading names the stop year from this builder's own number, never a second derivation. */
      readonly stopOffsetYears?: number
      /** Beside `stopOffsetYears`: where that offset came from, the committed answer's own (the band's, or the window
       *  top) or a what-if's stop-year lever, so a heading never credits a lever's year to the answer's date. */
      readonly stopFrom?: 'answer' | 'lever'
    }
  | {
      readonly kind: 'withheld'
      /** `no-run`: the draft builds no run. `no-date-answer`: the date route has no committed date search yet.
       *  `band-missing`: a track is dated and the run carried no band. `no-ledger`: the run has no tax overlay (no
       *  accounts, no premium and no income), so the engine keeps no yearly ledger to show. */
      readonly reason: 'no-run' | 'no-date-answer' | 'band-missing' | 'no-ledger'
    }

export function buildTableBase(typed: ScenarioDraft, outcome: DateSearchOutcome | undefined, which: StopYearWhich, whatIf?: TableBaseWhatIf): TableBase {
  const d = planForOne(typed)
  if (which !== 'headline' && which !== 'entered') throw new Error('buildTableBase: say which stop year, "headline" or "entered"')
  const withLedger = (
    params: SimulationParams,
    track: 'full' | 'floor',
    route: TableRoute,
    stopOffsetYears?: number,
  ): TableBase =>
    params.overlay?.taxEnabled === true
      ? {
          kind: 'run',
          params,
          track,
          route,
          sources: accountSources(d),
          ...(stopOffsetYears !== undefined ? { stopOffsetYears, stopFrom: whatIf?.offsetYears !== undefined ? ('lever' as const) : ('answer' as const) } : {}),
        }
      : { kind: 'withheld', reason: 'no-ledger' }
  if (!isDateRoute(d)) {
    const spine = spineParamsAt(d, priceFrameOf(d, whatIf?.inflationShift))
    return spine === null ? { kind: 'withheld', reason: 'no-run' } : withLedger(spine, 'full', 'spine')
  }
  const input = dateInputFor(d, whatIf)
  if (input === null) return { kind: 'withheld', reason: 'no-run' }
  if (outcome?.kind !== 'dates') return { kind: 'withheld', reason: 'no-date-answer' }
  const years = stopYearsOf(outcome)
  if (years.kind === 'band-missing') return { kind: 'withheld', reason: 'band-missing' }
  const stop = years[which]
  const offset = whatIf?.offsetYears ?? stop.offsetYears
  return withLedger(buildCandidateParams(input, offset, DATE_SEARCH_PATHS.final), stop.track, routeOf(stop.basis), offset)
}

/** The {@link TableRoute} of a stop year: one for each reason a run stops in it. */
function routeOf(basis: StopYearBasis): Exclude<TableRoute, 'spine'> {
  switch (basis) {
    case 'searched':
      return 'dated'
    case 'window-last':
      return 'no-date'
    case 'typed':
      return 'typed'
  }
}

/** The date route builder — `ParamsBuilders.buildDateInput`. The engine owns
 *  every Y-dependent transform (`buildCandidateParams`); this supplies the
 *  ORIGINAL entered params + the per-person working-year MAGI figures, W, and — build 2 — the saved
 *  left over (`workingYearLeftOverSavedReal`), carried ONLY in the two saved shown states (R7, and the
 *  Phase A review's obligation (a)): a "saved" answer, W carried and fresh, a KNOWN money picture whose
 *  printed year-0 Left over is $1 or more. Knowing that needs the money picture, so it reads
 *  {@link workingYearLeftOverShownState}; the picture composes from {@link buildDateInputBeforeLeftOver},
 *  never from here, or the two would call each other forever. The answer is checked FIRST, so an
 *  absent, spent or not-sure draft never composes the picture and builds exactly what it did before
 *  (R10). The key is presence-keyed: never written as `undefined`. */
export function buildDateInput(typed: ScenarioDraft): DateSearchInput | null {
  const d = planForOne(typed)
  const input = buildDateInputBeforeLeftOver(d, ownPriceFrame(d))
  if (input === null) return null
  const saved = carriedWorkingYearLeftOver(d)
  return saved === undefined ? input : { ...input, workingYearLeftOverSavedReal: saved }
}

/** The stored figure `buildDateInput` carries, or `undefined`. The answer's kind is read first (the R10
 *  short-circuit above); only a "saved" draft reads the shown state, and so the picture. Exported for the typed-below
 *  line (`workingYearLeftOver.ts`), which credits each answer with exactly the figure its run carries, so the line and
 *  the engine can never disagree on which answers are credited (insight 081). */
export function carriedWorkingYearLeftOver(typed: ScenarioDraft): number | undefined {
  const d = planForOne(typed)
  const answer = d.workingYearLeftOver
  if (answer?.kind !== 'saved') return undefined
  return LEFT_OVER_CARRIES[workingYearLeftOverShownState(d)] ? answer.quotedReal : undefined
}

/** Build 2's ONE draft-level read of the left-over question's shown state (R3) — the carriage above,
 *  the walk's question, the panel seat, the methodology row (KTD11) and the stale lines (U14) all call
 *  it, so no two of them can decide it differently. The facts: the stored answer, W's staleness
 *  (`isWorkingYearCostStale`, the one stale predicate), and the money picture's PRINTED year-0 bottom
 *  line ({@link workingYearLeftOverLive}). The order lives in the pure leaf, `leftOverShownState`.
 *
 *  A plan whose first stop entered is this year has no picture to draw, so its question is never asked. An answer it already
 *  holds still stands ({@link leftOverOfWholeYear}): the odds of stopping this year, a what-if at this year and the plan Apply
 *  saves then count the same money. */
export function workingYearLeftOverShownState(typed: ScenarioDraft): LeftOverShownState {
  const d = planForOne(typed)
  return leftOverShownState({
    answer: d.workingYearLeftOver,
    wStale: isWorkingYearCostStale(d),
    liveYear0: workingYearLeftOverLive(d) ?? (d.workingYearLeftOver === undefined ? null : leftOverOfWholeYear(d)),
  })
}

const wholeYearLeftOverMemo = new WeakMap<ScenarioDraft, number | null>()

/** What one whole working year would leave over on a plan whose first stop entered is this year: {@link workingYearLeftOverLive}'s
 *  figure with the stops a year later. `null` on every other plan, and where that run can't be built. It is only what a stored
 *  answer is judged on, never shown: the run holds each year's credit to that year's own cash. */
function leftOverOfWholeYear(d: ScenarioDraft): number | null {
  const memo = wholeYearLeftOverMemo.get(d)
  if (memo !== undefined) return memo
  const ledger = typedStopsFor(d)?.firstStop === 0 ? composeWorkingYearLedger(d, composeWindowTopParams(d, 1)) : 'unknown'
  const read = ledger === 'unknown' ? null : leftOverCapOf(ledger.year0)
  wholeYearLeftOverMemo.set(d, read)
  return read
}

/** The money picture's printed year-0 bottom line for THIS draft, before that year's purchases (`leftOverCapOf`; signed
 *  whole dollars: a left over is ≥ 0, a short year < 0), or `null` when there is no picture (`workingYearLedgerForRun` reads
 *  `'unknown'`: W absent or $0, a refused or unbuildable run). The figure the question shows and a
 *  "saved" reply stores (KTD8: the producer's printed figure, never the probe hook, never the raw cash). */
export function workingYearLeftOverLive(typed: ScenarioDraft): number | null {
  const d = planForOne(typed)
  const ledger = workingYearLedgerForRun(d)
  return ledger === 'unknown' ? null : leftOverCapOf(ledger.year0)
}

/** The money picture's printed year-0 "What you put into savings" row for THIS draft (whole dollars, the
 *  household's OWN deposits: `ownDepositsForYear` takes the match and the employer's HSA dollar out), or
 *  `null` exactly where {@link workingYearLeftOverLive} is. The left-over question's check sentence states it
 *  beside the left over, and their sum: both rows of one ledger read, so that sum is the picture's own
 *  arithmetic (Σ in − Σ out is the bottom line exactly), never a figure the screen doesn't print. */
export function workingYearLeftOverDepositsLive(typed: ScenarioDraft): number | null {
  const d = planForOne(typed)
  const ledger = workingYearLedgerForRun(d)
  return ledger === 'unknown' ? null : ledger.year0.goingOut.ownDeposits.dollars
}

/** `buildDateInput` without build 2's left-over figure — everything the date input carried before it.
 *  The money picture composes from THIS (the producer never reads the figure; and reading the carriage
 *  from inside the picture would recurse), and so does `workingYearCostForRun`, which reads only W. */
function buildDateInputBeforeLeftOver(plan: ScenarioDraft, priceShift: PriceShift): DateSearchInput | null {
  if (!isDateRoute(plan)) return null
  // Once the first of them has stopped, the one who works on is on the later job they entered: in the run alone, never the saved plan.
  const d = runAfterFirstStop(plan)
  const params = buildParams(d, priceShift)
  if (params === null) return null
  // C3 → Option B (simplified): Medicare's working-year IRMAA-MAGI = the already-entered salary
  // (`earnedIncomeReal`, which also funds the bridge; the run takes off what the year's taxable pay leaves out,
  // `simulate.medicareIncomeOverride`) PLUS working-year investment income —
  // derived HERE at the boundary, never a stored sum and never a re-asked salary. A working
  // member needs the investment figure (its explicit 0 can't be a silent skip); a non-working
  // member contributes 0 (healthcareStreams also zeroes them by window). It is the
  // plan's first year's pay: a change of pay they entered re-bases each later year from it (`dateSearch.medicareIncomeByYear`). A
  // bonus they don't enter as a change is the DISCLOSED simplification.
  const investment = d.health.workingYearInvestmentByPerson
  const complete =
    investment !== undefined &&
    d.people.every((p, i) => p.workStatus !== 'working' || investment[i] !== undefined)
  // The working-year tax floor (2026-10-20, KTD11): the RAW per-person investment figure rides beside
  // the override under the SAME completeness gate, so `override − earnedIncomeReal === investment`
  // holds for every working member (a retired member's slot is 0 in both — they never work a year).
  const laterStop = laterStopFor(d)
  const typed = typedStopsFor(d)
  const cover = healthcarePriced(d) ? coverInputs(d, params.maxHorizonYears) : undefined
  const firstYear = firstYearCoverOf(d)
  const own = ownMarketplaceCover(d)
  // Where they could join the plan at work there is no discount to figure, so their income is not asked (nor read).
  const stoppedIncome = own !== null && d.health.couldJoinPlanAtWork === false ? d.health.stoppedInvestmentIncome : undefined
  return {
    params,
    ...(cover !== undefined ? { coverByPerson: cover } : {}),
    ...(d.people.length === 2 ? { byFuture: healthcarePriced(d) ? { parts: coverPartsOf(d, params.maxHorizonYears) } : {} } : {}),
    ...(firstYear !== undefined ? { firstYearCover: firstYear } : {}),
    ...(stoppedIncome !== undefined ? { stoppedInvestmentByPerson: d.people.map((_, i) => (i === own ? stoppedIncome : 0)) } : {}),
    ...(laterStop !== undefined ? { laterStop } : {}),
    ...(typed !== undefined ? { typedFirstStop: typed.firstStop } : {}),
    ...(typed !== undefined && typed.passed.length > 0 ? { stopsPassed: typed.passed } : {}),
    ...(complete
      ? {
          workingYearIrmaaMagiByPerson: d.people.map((p, i) =>
            p.workStatus === 'working' ? (payInCalendarYear(p, d.startCalendarYear) ?? 0) + (investment[i] ?? 0) : 0,
          ),
          workingYearInvestmentByPerson: d.people.map((p, i) =>
            p.workStatus === 'working' ? (investment[i] ?? 0) : 0,
          ),
        }
      : {}),
    // The pay check (KTD2): W and the employer's HSA share ride as top-level `DateSearchInput` keys
    // — NEVER on `params.overlay.accumulation`, which `buildCandidateParams` drops and rebuilds per
    // candidate. They ride TOGETHER under W alone (`validateParams` refuses the stream without W), so
    // a draft without W would build byte-identically to before (R18). Since 2026-12-09 no such draft
    // reaches here: a W that does not carry is a missing fact on the date route, so `buildParams`
    // above returns null first; the presence-keyed spread stays as the type guard and the engine's
    // byte-identity contract (council wf_4e81f0de-84e). A stale W still rides: the engine
    // keeps using the last figure the household gave (R4) — but build 2's saved left over does NOT
    // ride under a stale W (R7; `buildDateInput` adds it only in the saved shown states). A W of $0
    // never rides: the W step writes a typed 0 into the draft so `working-cost-zero` can hold Continue
    // on it (Phase B ruling 17), and that transient 0 must never run as a free working year (rosy) —
    // it is a missing fact like an absent W, so no run is built. The codec refuses a persisted 0, so no
    // saved plan holds one.
    ...(d.workingYearCost !== undefined && carriesWorkingYearCost(d)
      ? {
          workingYearCostReal: workingYearCostFigure(d.workingYearCost),
          // The stop year's months are charged at W, so they ride only beside it.
          ...(typed !== undefined && typed.monthsByPerson.some((m) => m > 0) ? { stopYearMonthsByPerson: typed.monthsByPerson } : {}),
          // Only for a plan whose retirement spending starts at the first stop: any other builds the input it built before.
          ...(laterStop?.spendingStarts === 'first-stop' && d.workingYearCost.kind === 'entered' && (d.workingYearCost.premiumsReal ?? 0) > 0
            ? { workingYearPremiumsReal: d.workingYearCost.premiumsReal }
            : {}),
          employerHsaByPerson: d.people.map(
            (_, i) => contributionChannelsFor(d, i, params.maxHorizonYears, priceShift).employerHsa,
          ),
          // Only a worker's, and only where one is above $0: an answer of 0 is the run without it.
          ...(pretaxPremiumsOf(d).some((x) => x > 0)
            ? { pretaxPremiumByPerson: pretaxPremiumsOf(d).map((x) => new Array<number>(params.maxHorizonYears).fill(x)) }
            : {}),
        }
      : {}),
  }
}

/** Does this draft's W ride into a date run? Present AND above $0 — the ONE carriage rule
 *  `buildDateInput` lands W by. `missingRequiredFacts` names W on the date route exactly where this is false, and
 *  the W drawer's money picture draws only where it is true, so neither re-derives it. */
export function carriesWorkingYearCost(typed: ScenarioDraft): boolean {
  const d = planForOne(typed)
  return d.workingYearCost !== undefined && workingYearCostFigure(d.workingYearCost) > 0
}

/** "Does THIS run carry the pay check's W?" — the one read both the methodology row's arm (U9,
 *  KTD22) and the working-years staleness clock's exposure (U13) take, off the BUILT input
 *  (insight 132: the arm is the run's, never a re-derivation from the draft). The date route reads
 *  `buildDateInput`'s own W and confirms the window-top candidate lands it (the construct the
 *  money picture composes); the spine never carries W (`buildSpineParams` has no accumulation
 *  route for it), so a stored W on an all-retired draft reads `'unpriced'`. `'unknown'` where no
 *  run can be built, or the candidate build throws (the `workingYearTaxForRun` shape). It reads the
 *  input before build 2's left-over figure: W rides identically there, and a saved draft then pays no
 *  money-picture compose for a question about W. */
export function workingYearCostForRun(typed: ScenarioDraft): ExposureRead {
  const d = planForOne(typed)
  const input = buildDateInputBeforeLeftOver(d, ownPriceFrame(d))
  if (input !== null) {
    try {
      return buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, 1).overlay?.accumulation
        ?.workingYearCostReal !== undefined
        ? 'priced'
        : 'unpriced'
    } catch {
      return 'unknown'
    }
  }
  return buildSpineParams(d) === null ? 'unknown' : 'unpriced'
}

/** The later-year events only the DRAFT can name for the money picture (the pay check's KTD12, as
 *  built A7: `WorkingYearLedgerInput.draftEvents`) — what the compiled run has lost:
 *   · every catch-up step-down, per (year, owner), on `firstStepDownYear`'s `'band'` frame (one
 *     predicate, `catchUpStepDowns`) — a couple can have two;
 *   · each other-income stream's first paying year (`incomeStarts`, only when it starts after year 0)
 *     and the year after its last (`incomeEnds`), read off THAT STREAM COMPILED ALONE with
 *     `buildOverlay`'s exact arguments. The run pre-sums a person's streams into one leaf, so a
 *     pension that ends beside a second stream never reaches 0 there; and the compile owns the
 *     start clamp and the end cut, so a year is never derived from a raw `endAge − currentAge`, which
 *     goes negative for a stream already ended and would make the producer refuse the whole picture.
 *     A stream that pays nothing in the horizon (a $0 or already-ended one) compiles to nothing and
 *     names nothing. A lifetime stream's `incomeEnds` lands at the horizon, past every working year,
 *     where the producer never reads it;
 *   · a loan that starts later names `loanStarts` in the year of its first payment, and again in the next year where that one
 *     charges more (a part year, then a whole one): each lowers the year against the one before;
 *   · each loan's end (gap 4's U12, KTD12), read off THAT LOAN'S OWN schedule (`loanSchedule.ts`, the walk the engine's
 *     series is summed from; never the summed series, which cannot say whose payment stopped — insight 145) and named
 *     by its index in `d.loans`, the one list this function and the picture's words both read (the engine never sees
 *     it, so this is the index's only check): a loan paid on schedule names `loanEnds` in the year after its last
 *     payment (as `incomeEnds` takes last + 1); a loan with an early payoff year names `loanPaidOff` in that year,
 *     which pays what is still owed at once and no payments (the year after its last monthly payment too, so it names
 *     no second `loanEnds`). A loan that charges nothing in the plan's years (paid off before its first) names
 *     nothing, and one whose payments outlive a century of them has no end to name.
 *   · each year a person's dated deposit changes land (`depositSteps`), named by the way their own deposits move
 *     ({@link depositChangeEvents}).
 *  `horizonYears` is the run's own (`params.maxHorizonYears`), so every year here is the run's frame. */
export function workingYearDraftEvents(d: ScenarioDraft, horizonYears: number): readonly WorkingYearDraftEvent[] {
  const events: WorkingYearDraftEvent[] = catchUpStepDowns(d, horizonYears).map(({ yearsIn, ownerIndex }) => ({
    yearsIn,
    code: 'catchUpStepDown',
    person: ownerIndex,
  }))
  events.push(...depositChangeEvents(d, horizonYears))
  const currentAges = d.people.map((p) => p.currentAge!)
  for (const s of d.incomeStreams) {
    const gross = compileIncomeStreams([s], currentAges, horizonYears, marketFor(d).inflation.mean)
      ?.incomeByPerson[s.ownerIndex]?.grossFull
    if (gross === undefined) continue
    const first = gross.findIndex((x) => x !== 0)
    const last = gross.findLastIndex((x) => x !== 0)
    if (first >= 1) events.push({ yearsIn: first, code: 'incomeStarts', person: s.ownerIndex })
    events.push({ yearsIn: last + 1, code: 'incomeEnds', person: s.ownerIndex })
  }
  const paidBySale = salePaidLoans(d, ownPriceFrame(d))
  for (const [index, loan] of (d.loans ?? []).entries()) {
    const schedule = loanSchedule(loan, d.startCalendarYear, d.startCalendarYear + horizonYears - 1)
    if (schedule.lastChargeYear === null) continue
    const lastYearsIn = schedule.lastChargeYear - d.startCalendarYear
    if (lastYearsIn < 0) continue
    if (loan.startsThen === true) {
      const start = loan.balanceYear - d.startCalendarYear
      const charge = (t: number): number => schedule.byYear[t] ?? 0
      // A year that pays the loan off at once is named `loanPaidOff`, below.
      if (start >= 1 && charge(start) > 0 && loan.payoffYear !== loan.balanceYear) events.push({ yearsIn: start, code: 'loanStarts', loan: index })
      if (start >= 0 && charge(start + 1) > charge(start) && loan.payoffYear !== loan.balanceYear + 1) events.push({ yearsIn: start + 1, code: 'loanStarts', loan: index })
    }
    // One a home sale pays whole costs its year only the usual payments, and ends with them.
    if (schedule.payoffLump !== undefined && lumpAfterSale(loan, schedule.payoffLump, paidBySale) > 0) events.push({ yearsIn: lastYearsIn, code: 'loanPaidOff', loan: index })
    else events.push({ yearsIn: lastYearsIn + 1, code: 'loanEnds', loan: index })
  }
  // Each purchase, in each calendar year it is paid; one paid every year in its first year of the plan alone (the years
  // after it are no change). Named by its index in `d.purchases`, on the loans' terms.
  for (const [index, p] of (d.purchases ?? []).entries()) {
    const years = purchaseYears(p, d.startCalendarYear, d.startCalendarYear + horizonYears - 1)
    const everyYear = comesEveryYear(p)
    for (const y of everyYear ? years.slice(0, 1) : years) {
      events.push({ yearsIn: y - d.startCalendarYear, code: 'purchase', purchase: index, ...(everyYear ? { everyYear: true as const } : {}) })
    }
  }
  return events
}

/** What a person's dated deposit changes do to their own deposits (the match and the employer's HSA dollar left out), in each year
 *  one lands: `depositsUp` or `depositsDown` where both the figures they entered and the deposits the run makes moved that way
 *  (a legal limit can hold a rise still), and `depositsLessPretax` where money moved out of pre-tax without the total rising:
 *  that raises the year's tax, so it can make a year short on its own. An IRA deposit he does not deduct is not pre-tax there. All read at the cent. */
function depositChangeEvents(d: ScenarioDraft, horizonYears: number): WorkingYearDraftEvent[] {
  const events: WorkingYearDraftEvent[] = []
  d.people.forEach((_, person) => {
    if (!isWorkingOwner(d, person)) return
    const own = d.enteredAccounts.filter((a) => a.ownerIndex === person)
    const landing = new Set(own.flatMap((a) => (a.depositSteps ?? []).map((s) => s.fromYear - d.startCalendarYear)))
    if (landing.size === 0) return
    const cents = (x: number): number => Math.round(x * 100)
    const entered = (t: number): number => cents(own.reduce((s, a) => s + (depositsInYear(a, d.startCalendarYear + t).annualContribution ?? 0), 0))
    const { streams, employerHsa } = contributionChannelsFor(d, person, horizonYears, ownPriceFrame(d))
    const at = (s: readonly number[] | undefined, t: number): number => s?.[t] ?? 0
    const pretax = (t: number): number => cents(deductedDepositsOf(streams, t))
    const total = (t: number): number => cents(at(streams.pretax, t) + at(streams.roth, t) + at(streams.taxable, t) + at(streams.hsa, t) - at(employerHsa, t))
    for (const t of [...landing].sort((a, b) => a - b)) {
      if (t < 1 || t >= horizonYears) continue
      const moved = Math.sign(total(t) - total(t - 1))
      if (moved !== 0 && Math.sign(entered(t) - entered(t - 1)) === moved) events.push({ yearsIn: t, code: moved > 0 ? 'depositsUp' : 'depositsDown', person })
      if (moved <= 0 && pretax(t) < pretax(t - 1) && total(t) - pretax(t) > total(t - 1) - pretax(t - 1)) events.push({ yearsIn: t, code: 'depositsLessPretax', person })
    }
  })
  return events
}

/** The money picture's reads, memoized on the draft REFERENCE: every draft edit makes a new object, so
 *  a stale entry can never be served, and an unmounted draft's entry goes with it (a WeakMap). */
const workingYearLedgerMemo = new WeakMap<ScenarioDraft, WorkingYearLedger | 'unknown'>()

/** The working-year money picture of THIS draft (the pay check's U6b; KTD12) — the main-thread read
 *  (Departures item 4): the working-cost drawer's picture and Profile → Expenses must render from the
 *  draft before, or without, any sweep, and a W edit must redraw without one. Called by the
 *  working-cost drawer, Profile → Expenses, the left-over composers and — since build 2 — by `buildDateInput`
 *  on a draft whose left-over answer is "saved" (the carriage must know the picture is known, obligation
 *  (a)); memoized on the draft reference, so each draft composes it once.
 *
 *  It hands the engine producer the window-top candidate (`buildCandidateParams(input,
 *  DATE_OFFSET_WINDOW_TOP, 1)`: every worker stops at the window top, so its working years 0..top − 1
 *  read the same as every candidate still working then) and the draft's own events
 *  (`workingYearDraftEvents`). Every line is the producer's; nothing here computes a figure.
 *
 *  `'unknown'` where there is no picture to show: no date run can be built (the missing-facts
 *  residual, or the all-retired route), the run carries no W, the run's horizon is one
 *  `runDateSearch` turns away (at or below the window top — mirrored so the picture never shows
 *  numbers for a run the date search refuses), or the candidate build or the producer THROWS (a
 *  claim age the engine refuses — the `workingYearTaxForRun` shape). The caller tells a missing fact
 *  from a refusal through `missingRequiredFacts`.
 *
 *  NAMES: the result TYPE `WorkingYearLedger` (`@shared/model`) and the producer FUNCTION
 *  `workingYearLedger` (`@engine/workingYearLedger`) differ only in their first letter's case. */
export function workingYearLedgerForRun(typed: ScenarioDraft): WorkingYearLedger | 'unknown' {
  const d = planForOne(typed)
  const memo = workingYearLedgerMemo.get(d)
  if (memo !== undefined) return memo
  const read = composeWorkingYearLedger(d, workingYearWindowTopParams(d))
  workingYearLedgerMemo.set(d, read)
  return read
}

function composeWorkingYearLedger(d: ScenarioDraft, params: SimulationParams | 'unknown'): WorkingYearLedger | 'unknown' {
  if (params === 'unknown') return 'unknown'
  try {
    return workingYearLedger({ params, draftEvents: workingYearDraftEvents(runAfterFirstStop(d), params.maxHorizonYears) })
  } catch {
    return 'unknown'
  }
}

/** The window-top candidate's params, memoized on the draft reference like the picture's own read. */
const windowTopParamsMemo = new WeakMap<ScenarioDraft, SimulationParams | 'unknown'>()

/** The ONE window-top route (the survivor-path build's KTD1, `docs/plans/features/typed-below-survivor-path-build-spec.md`):
 *  the candidate params the money picture composes from — `buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, 1)` on
 *  the input BEFORE the left-over figure — or `'unknown'` on exactly the picture's `'unknown'` conditions: no date run
 *  can be built, the run carries no W, a horizon at or below the window top, or the candidate build throws. The money
 *  picture ({@link workingYearLedgerForRun}) and the typed-below line's survivor read (`workingYearLeftOver.ts`) both
 *  read it, so the two can never build different candidates (insight 088: the producer of the run the surface describes).
 *  The input before the left-over figure, never `buildDateInput`: the carriage reads the picture, so composing from the
 *  carried input would recurse without end; the figure rides the input, never the params, so nothing here misses it.
 *  A pure function of the draft (no clock: the draft carries `startCalendarYear`). */
export function workingYearWindowTopParams(typed: ScenarioDraft): SimulationParams | 'unknown' {
  const d = planForOne(typed)
  const memo = windowTopParamsMemo.get(d)
  if (memo !== undefined) return memo
  const read = composeWindowTopParams(d)
  windowTopParamsMemo.set(d, read)
  return read
}

/** `least`: the earliest first stop to build it at ({@link leftOverOfWholeYear}'s one year); 0, the plan's own. */
function composeWindowTopParams(d: ScenarioDraft, least = 0): SimulationParams | 'unknown' {
  const input = buildDateInputBeforeLeftOver(d, ownPriceFrame(d))
  if (input === null || input.workingYearCostReal === undefined) return 'unknown'
  // With ages typed the picture ends before the first stop they give: none where that is this year, which holds no whole working year.
  const last = Math.max(least, input.typedFirstStop ?? DATE_OFFSET_WINDOW_TOP)
  if (last < 1 || input.params.maxHorizonYears <= last) return 'unknown'
  try {
    return buildCandidateParams(input, last, 1)
  } catch {
    return 'unknown'
  }
}
