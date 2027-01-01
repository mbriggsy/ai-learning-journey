/**
 * The working-year money picture (the pay check's U6a — `docs/plans/features/working-year-pay-check-build-spec.md`
 * R16, KTD12): year 0 of a W-present run's check, line by line in the household's own numbers, then every
 * later working year in which a discrete event moves the household's lines or whose own bottom line is short.
 *
 * ONE ROUTE TO EVERY FIGURE (Departures item 4; the chair's NEGATIVE "Never compute the tax on pay in the UI,
 * or twice"). The picture is composed on the main thread, before or without any sweep, by the same functions
 * the run's year loop calls, on the same inputs: `cashTermsForYear` with the path's earnings-test schedule,
 * `overlayYearContext`, `prepareWorkingYearFloor`, `workingYearCashLines` (which prices the payroll tax and
 * reads Social Security off the floor) and `medicareChargeForYear`. Nothing here prices a tax; the import
 * allowlist below is pinned by a source test (`__tests__/workingYearLedger.test.ts`), and year 0 is pinned to
 * the overlay's own recorded year 0.
 *
 * THE TIMELINE. Nobody dies (the no-death timeline), and the run's own working window is the picture's: on the
 * date route the caller passes the window-top candidate, whose main jobs all end at the same offset, so the
 * working years are 0..top − 1 (a later stop's extra years are not in the picture: it ends where the first
 * main job does) and year t's lines are the same for every candidate that still works in year t
 * (the deposits are cut at the stop, the onset of a worker's Medicare sits at or past it, and the earnings
 * test's figure for a year reads only that year and the ones before it). The picture never reads a crown.
 *
 * THE LATER-YEAR EVENTS (KTD12), each gated on this household, every gate read at the cent (the picture's
 * grain — a sub-cent part names nothing):
 *  - a claim, a spousal start, or an earnings-test step — gated on the year's Social Security PAID or HELD BACK
 *    moving (the run's own figures, constant in real terms between discrete changes, a new year's
 *    printed exempt amounts among them); named by who starts, and
 *    as a test step when no start explains the move. A start can only add to the excess each EARNER's benefits
 *    absorb, and never starts a credit (a credit exists only for a benefit paid in an earlier year), so beside a
 *    start a release — some earner's charged excess falling (the schedule's `chargedExcess`) — or a credit
 *    taking effect is named as the test's own step too. Never read off the household's held-back figure (a
 *    release beside a claim the test holds in full leaves it rising) nor per payee (a spousal start on a working
 *    earner's record re-splits his charge across the family, so his own hold falls while nothing is released);
 *  - a member's Medicare onset (the year context's enrolled set grows) — paid from savings, never in the sum;
 *  - a member turning 65 (the context's 65+ count grows) where the year before or the year itself carries
 *    federal tax on the outside income (as built A7 — a discrete step the ruled list left out). Gaining a
 *    deduction can only lower a tax, so it moves the year exactly when the year would owe without it: a year
 *    that owes proves it, and a year before that owed reads a tax the larger deduction takes to $0 (the b9-9
 *    review: gated on the year before alone, a claim that made the year itself owe hid it);
 *  - a change of pay a person entered, read off the run's own pay for the year;
 *  - a catch-up step-down, a person's own dated deposit change and an income stream starting or ending — named by the draft, which the compiled run
 *    has lost (a person's streams are pre-summed into one leaf; the 'band' ceiling frame lives in intake); two
 *    of a member's streams stepping in one year name it once;
 *  - a loan ending (the year after its last payment) or paid off early (its payoff year) — named by the draft
 *    from each loan's own schedule, which the run has lost (it carries one summed series, and no loans list), so
 *    such an event names the loan by its index in the draft's list (gap 4's U12, KTD12);
 *  - a pinned law step (`workingYearLawSteps`): a state rate step where the year's state line, before or after,
 *    is above 0; the senior bonus's sunset where the year before carried the bonus and THIS year's federal tax on
 *    the outside income is above 0 — losing a deduction can only raise a tax, so it moves the year exactly then
 *    (the A7 review, `wf_b97c0055-346`: gated on the year before, a bonus that had zeroed 2028's tax hid 2029's);
 *    the state and local cap's drop in 2030 the same way, where the year before itemized more than the new cap.
 * A short year that no named event can have made short — none, or only events that raise the bottom line or sit
 * outside it ({@link CAN_LOWER_THE_BOTTOM_LINE}) — is short by drift, so it is `erosion` (the year before not
 * short) or `stillShort` too, beside any events it names (the b9-9 review: a short year whose one reason was
 * Medicare's onset, or the larger deduction at 65, handed that reason to every short year after it). Drift —
 * the frozen figures the price index deflates, the brackets and the deduction (the law raises them a little slower than
 * prices), an eroding pension — never names a year unless that year is short.
 *
 * ROUNDING (KTD12, as built A7). The money grain is the cent: each line's engine value and the year's cash are
 * snapped to the cent first, so float dust can never move a dollar (a $3,060.0000000000005 payroll line reads
 * $3,060), and a half-cent tie goes toward −∞ (the gloomy side: money in down, money out and a draw further
 * out — a true −$12.005 reads "Short $13" whichever way the float lands). The bottom line is KTD12's rule on
 * that cash — `c < 0 ? −⌈−c⌉ : ⌊c⌋ + 0`: a draw reads at least "Short $1", a surplus rounds down, and −0 never
 * appears. The lines are rounded by largest remainder twice (to the cent against the cash, then to the dollar
 * against the bottom line), so they sum to it exactly. The cent snap, its tie rule and the bottom line live in
 * `moneyGrain.ts` (build 2 KTD4), the one home the tax overlay reads too; the largest remainder stays here.
 *
 * PURE: no clock, entropy or environment; draw-free. Finite fields only (DND 009). THROWS on a run it cannot
 * describe — one `validateParams` refuses, one without W, or one in which nobody holds their main job in year 0 —
 * and on a
 * malformed draft event; the intake read U6b builds (`intakeMap.workingYearLedgerForRun`) will catch to `'unknown'`.
 */
import type {
  SimulationParams,
  WorkingYearLedger,
  WorkingYearLedgerAmount,
  WorkingYearLedgerEvent,
  WorkingYearLedgerEventCode,
  WorkingYearLedgerLaterYear,
  WorkingYearLedgerLoanEventCode,
  WorkingYearLedgerPurchaseEventCode,
  WorkingYearLedgerWindowYear,
  WorkingYearHeldBackRaise,
  WorkingYearWithheldBasis,
} from '@shared/model'
import { WORKING_YEAR_LEDGER_EVENT_CODES, WORKING_YEAR_LEDGER_LOAN_EVENT_CODES, WORKING_YEAR_LEDGER_PURCHASE_EVENT_CODES, conversionRequested } from '@shared/model'
import {
  bothAliveYearBenefit,
  cashTermsForYear,
  capitalLossSteady,
  homeSaleCommittedGainAllLiving,
  inheritedCommittedIncomeSteady,
  itemizedYearSteady,
  overlayHouseholdFor,
  payInYear,
  personOffsetsFor,
  priceShiftOfRun,
  stopYearOfOffsets,
  validateParams,
} from '@engine/simulate'
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import {
  earningsTestSchedule,
  HELD_BACK_CREDITED,
  HELD_BACK_PAST_FRA,
  HELD_BACK_UNTIL_BIRTH_MONTH,
} from '@engine/earningsTest'
import { pretaxPremiumTermsOf } from '@engine/pretaxPremium'
import {
  medicareChargeForYear,
  overlayYearContext,
  prepareWorkingYearFloor,
  taxableYieldForYear,
  workingYearCashLines,
  deductionRisesAt65,
  workingYearLawSteps,
  type HouseholdYear,
  type OverlayYearContext,
  type PreparedWorkingYearFloor,
  type WorkingYearCashLines,
} from '@engine/taxOverlay'
import { rmdStartAgeForBirthYear } from '@engine/rmd'
import { bottomLineFromCents, finite, toCents, workingYearBottomLine } from '@engine/moneyGrain'

// The printed grain lives in one leaf (build 2 KTD4), so the tax overlay reads it without importing this module;
// the bottom line is re-exported here, so no importer of it changes.
export { workingYearBottomLine } from '@engine/moneyGrain'

/** The later-year events only the draft can name (see the module docblock). */
export const WORKING_YEAR_DRAFT_EVENT_CODES = ['catchUpStepDown', 'depositsUp', 'depositsDown', 'depositsLessPretax', 'incomeStarts', 'incomeEnds', 'loanStarts', 'loanEnds', 'loanPaidOff', 'purchase'] as const
export type WorkingYearDraftEventCode = (typeof WORKING_YEAR_DRAFT_EVENT_CODES)[number]

/** One event the draft names for a later working year — `yearsIn` in the run's sim-year frame. A member's deposit or
 *  income names the member; a loan's end or early payoff (gap 4's U12, KTD12) names the loan. */
export type WorkingYearDraftEvent =
  | {
      readonly yearsIn: number
      readonly code: Exclude<WorkingYearDraftEventCode, WorkingYearLedgerLoanEventCode | WorkingYearLedgerPurchaseEventCode>
      /** The member whose deposit or income it is (an index into `people`). */
      readonly person: number
    }
  | {
      readonly yearsIn: number
      readonly code: WorkingYearLedgerLoanEventCode
      /** The loan it is about: an index into the draft's `loans` list, which the run never carries, so the producer
       *  can check only that it is a whole number ≥ 0 — intake, which builds the event from that list, owns its range. */
      readonly loan: number
    }
  | {
      readonly yearsIn: number
      readonly code: WorkingYearLedgerPurchaseEventCode
      /** The purchase it is about: an index into the draft's `purchases` list, on the loan's terms. */
      readonly purchase: number
      /** It comes every year: this is its first year, and it explains the years after it too. */
      readonly everyYear?: true
    }

const isLoanDraftEvent = (e: WorkingYearDraftEvent): e is Extract<WorkingYearDraftEvent, { readonly loan: number }> =>
  (WORKING_YEAR_LEDGER_LOAN_EVENT_CODES as readonly string[]).includes(e.code)
const isPurchaseDraftEvent = (e: WorkingYearDraftEvent): e is Extract<WorkingYearDraftEvent, { readonly purchase: number }> =>
  (WORKING_YEAR_LEDGER_PURCHASE_EVENT_CODES as readonly string[]).includes(e.code)

/** What the picture is composed from. */
export interface WorkingYearLedgerInput {
  /** A built run that carries W (`overlay.accumulation.workingYearCostReal`). On the date route: the
   *  window-top candidate (`buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, 1)`). */
  readonly params: SimulationParams
  /** The draft's own later-year events: every year a catch-up window closes on an owner's deposit
   *  (intake's 'band' frame, `firstStepDownYear`'s), every other-income stream's first paying year and
   *  the year after its last, and each loan's end (the year after its last payment) or early payoff year (gap 4's
   *  U12, read off that loan's own schedule). The producer trusts each to move what it names (it cannot see a
   *  pre-summed stream or the summed loan series), so the caller gates them: a step-down only for an owner who
   *  deposits. A malformed event (a year that is not a whole number ≥ 0, an unknown code, a person outside `people`,
   *  a loan index that is not a whole number ≥ 0) throws wherever it sits; a well-formed one outside the later
   *  working years is never read. */
  readonly draftEvents: readonly WorkingYearDraftEvent[]
}

/** One composed working year — the year loop's own objects for it. */
interface ComposedYear {
  readonly t: number
  readonly ss: number
  readonly context: OverlayYearContext
  readonly floor: PreparedWorkingYearFloor
  readonly lines: WorkingYearCashLines
  /** The tax on the year's outside income had pay stayed at the year before's: the year's own where it did. */
  readonly taxAtPriorPay: number
}

/**
 * Round signed line values (money in positive, money out negative) to whole dollars that sum EXACTLY to the
 * bottom line of their own sum `cash`: largest remainder to the cent against `cash` snapped to the cent, then
 * largest remainder to the dollar against {@link workingYearBottomLine}. A line moves only by its own
 * remainder — a line already whole never takes a bump — and ties go to the line listed first. Returns signed
 * whole dollars, index-aligned (a money-in line never reads below 0, a money-out line never above 0).
 */
export function roundLinesToBottomLine(signed: readonly number[], cash: number): number[] {
  const n = signed.length
  for (let k = 0; k < n; k++) finite(signed[k]!, `line ${k}`)
  // Stage 1 — to the cent, against the cash snapped to the cent.
  const cents = signed.map(toCents)
  const cashCents = toCents(finite(cash, 'the cash'))
  let d1 = cashCents - cents.reduce((a, b) => a + b, 0)
  if (d1 !== 0) {
    const residual = (k: number): number => signed[k]! * 100 - cents[k]!
    const step = d1 > 0 ? 1 : -1
    // The lines rounded furthest AGAINST the needed direction take the cent, largest first.
    const takers = signed
      .map((_, k) => k)
      .filter((k) => step * residual(k) > 0)
      .sort((a, b) => step * residual(b) - step * residual(a) || a - b)
    if (takers.length === 0) {
      throw new Error(`[workingYearLedger] the lines' cents miss the cash by ${d1} with no line to absorb it — a defect`)
    }
    for (let k = 0; d1 !== 0; k++, d1 -= step) cents[takers[k % takers.length]!] = cents[takers[k % takers.length]!]! + step
  }
  // Stage 2 — to the dollar, exactly, in integer cents: 0 ≤ d2 < the count of lines with a cent remainder.
  const bottom = bottomLineFromCents(cashCents)
  const dollars = cents.map((c) => Math.floor(c / 100))
  let d2 = bottom - dollars.reduce((a, b) => a + b, 0)
  const remainder = (k: number): number => cents[k]! - 100 * dollars[k]!
  const order = cents
    .map((_, k) => k)
    .filter((k) => remainder(k) > 0)
    .sort((a, b) => remainder(b) - remainder(a) || a - b)
  if (d2 < 0 || d2 > order.length) {
    throw new Error(`[workingYearLedger] the dollar remainder ${d2} is outside 0..${order.length} — a defect`)
  }
  for (let k = 0; d2 > 0; k++, d2--) dollars[order[k]!] = dollars[order[k]!]! + 1
  return dollars.map((x) => x + 0)
}

const amountOf = (dollars: number, exact: number): WorkingYearLedgerAmount => ({ dollars: dollars + 0, exact })
/** A figure shown outside the sum: its own nearest dollar, from the cent. */
const standalone = (exact: number, label: string): WorkingYearLedgerAmount =>
  amountOf(Math.round(toCents(finite(exact, label)) / 100), exact)

const codeOrder = (code: WorkingYearLedgerEventCode): number => WORKING_YEAR_LEDGER_EVENT_CODES.indexOf(code)
/** Who or what an event is about: its member, its loan (gap 4's U12), or −1 for a household code. The code is
 *  compared first everywhere this is read, so a member and a loan sharing an index never meet. */
const subjectOf = (e: WorkingYearLedgerEvent): number => ('person' in e ? e.person : 'loan' in e ? e.loan : 'purchase' in e ? e.purchase : -1)
const byCodeThenSubject = (a: WorkingYearLedgerEvent, b: WorkingYearLedgerEvent): number =>
  codeOrder(a.code) - codeOrder(b.code) || subjectOf(a) - subjectOf(b)
/** Above $0 at the picture's grain, the cent. */
const aboveZero = (dollars: number): boolean => toCents(dollars) > 0

/**
 * Whether a named event can LOWER a year's bottom line — the only events a short year's shortness can be read
 * from. Every other one, by the law's own direction on this no-death working timeline, raises the bottom line
 * or sits outside it: a benefit that starts adds to what is paid (an excess can hold back at most the new
 * benefit, but for the dollar floors of a month 404.439 splits — under $2 — and the tax on it is under the
 * benefit); a raise in pay brings more than its taxes and the $1 in $2 the test holds back for it, but
 * where a month's split between two benefits loses part of what was held (that year is read on its own figures, below); a release or a credit pays more; the larger deduction at 65
 * only lowers a tax; a deposit that steps or goes down leaves more (its tax is under the deposit); an income that starts
 * is taxed at under 100 %; Medicare is paid from savings, never in the sum; a loan's end (the year after its last
 * payment) takes a line of money out away. A cut in pay, an income's end, the senior bonus's end and the state and local cap's drop can lower it, and so can a
 * state rate step (the law steps say THAT the rate moved, not which way), a loan's start, a loan's early payoff (its year pays
 * what is still owed at once, gap 4's U12), a purchase, a deposit that goes up, and money moved out of pre-tax deposits at no
 * higher total (it is taxed now). Exhaustive over the codes, so a new code must say which it is.
 */
const CAN_LOWER_THE_BOTTOM_LINE: Readonly<Record<WorkingYearLedgerEventCode, boolean>> = {
  claim: false,
  spousalStart: false,
  claimFullYear: false,
  spousalFullYear: false,
  survivorStart: false,
  survivorFullYear: false,
  earningsTestStep: false,
  medicareStarts: false,
  turns65: false,
  catchUpStepDown: false,
  payUp: false,
  payDown: true,
  depositsUp: true,
  depositsDown: false,
  depositsLessPretax: true,
  incomeStarts: false,
  incomeEnds: true,
  loanStarts: true,
  loanEnds: false,
  loanPaidOff: true,
  purchase: true,
  stateRateStep: true,
  seniorBonusSunset: true,
  saltCapDrop: true,
  erosion: false,
  stillShort: false,
}

/** A year's printed bottom line without its one-off purchases: its own bottom line where it has none. */
const beforeOneOffs = (lines: WorkingYearCashLines): number => workingYearBottomLine(lines.cashBeforeOneOffs ?? lines.cash)

/**
 * The working-year money picture of a W-present run (see the module docblock). THROWS on a run it cannot
 * describe and on a malformed draft event.
 */
export function workingYearLedger(input: WorkingYearLedgerInput): WorkingYearLedger {
  const { params, draftEvents } = input
  const invalid = validateParams(params)
  if (invalid !== null) throw new Error(`[workingYearLedger] the run is not computable: ${invalid}`)
  const overlay = params.overlay
  if (overlay?.accumulation?.workingYearCostReal === undefined) {
    throw new Error('[workingYearLedger] the money picture describes a run that carries W (workingYearCostReal)')
  }
  const { people: overlayPeople, config } = overlayHouseholdFor(params)
  // validateParams admits W only with the tax and health overlays on, so the config carries the household and
  // the year bills Medicare.
  if (!config.taxEnabled || overlay.healthcareEnabled !== true) {
    throw new Error('[workingYearLedger] W rides only with the tax and health overlays (validateParams)')
  }
  const household = config.household
  const people = params.people
  const { offsets, higherClaimOffset } = personOffsetsFor(people)

  // The no-death timeline over the years everyone who works still holds their main job (the run's horizon caps it). It
  // ends at the first stop, or the year a smaller job takes over (the separate-stops build), so neither ever falls inside
  // the picture and no event has to name one. A change of pay in the main job does fall inside it, and `payUp` or `payDown`
  // names its year. With one shared stop it is the whole working window, as it always was.
  let span = params.maxHorizonYears
  let anyoneWorks = false
  offsets.forEach((o, i) => {
    if (o.retire <= 0) return
    anyoneWorks = true
    const smallerJob = people[i]!.laterPay
    // The stop year itself, never the year after it: a year worked in part is not a whole working year to show.
    const stop = stopYearOfOffsets(o)
    span = Math.min(span, stop, smallerJob === undefined ? stop : smallerJob.fromAge - people[i]!.currentAge)
  })
  if (!anyoneWorks) span = 0
  if (span < 1) throw new Error('[workingYearLedger] nobody works the whole of year 0 — the money picture has no working year to show')
  const noDeath = people.map(() => params.maxHorizonYears)
  const schedule = earningsTestSchedule(withLateSpouse(params, { people, offsets, deathOffsets: noDeath, higherClaimOffset, horizonYears: span, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }))
  // Every year's living set is everyone — THESE references, the ones the household holds (identity-matched).
  const householdYears: HouseholdYear[] = Array.from({ length: span }, () => ({ living: overlayPeople }))
  const heldBack = (t: number): number => (schedule.tested ? schedule.withheld[t]! : 0)
  const basisOf = (t: number): WorkingYearWithheldBasis =>
    schedule.tested && schedule.fraYearAtMost[t] === 1 ? 'fraYearAtMost' : 'law'
  const raiseOf = (t: number): WorkingYearHeldBackRaise => {
    const bits = schedule.tested ? schedule.heldBackCredit[t]! : 0
    return {
      credited: (bits & HELD_BACK_CREDITED) !== 0,
      untilBirthMonth: (bits & HELD_BACK_UNTIL_BIRTH_MONTH) !== 0,
      pastFullRetirementAge: (bits & HELD_BACK_PAST_FRA) !== 0,
    }
  }

  // A capital loss from past years, on its steady roll (year 0 is the run's own): it lowers the tax the pay carries.
  const losses = capitalLossSteady(params, span)
  const years: ComposedYear[] = []
  for (let t = 0; t < span; t++) {
    const items = itemizedYearSteady(params, t)?.items
    const cash = cashTermsForYear(t, params, offsets, noDeath, higherClaimOffset, schedule)
    if (cash.workingYearOutside === undefined || cash.workingYearCheck === undefined) {
      throw new Error(`[workingYearLedger] sim year ${t} is inside the working window but carries no check — a wiring fault`)
    }
    const context = overlayYearContext(household, householdYears, t, priceShiftOfRun(params), overlay.medicareOnsetSimYear)
    // The year loop's own preparation, on the same fields (taxOverlay's floor block), the higher-taxes factor
    // included: payroll and the outside income's tax both read it off the floor. It was left out once (build 2's
    // whole-file review, round 1, A4): an optional key, so no compiler listed this caller when the overlay gained it.
    // Presence-keyed as `simulate` passes it, so a run with no factor adds no key.
    const check = cash.workingYearCheck
    const floorOf = (outside: NonNullable<typeof cash.workingYearOutside>): PreparedWorkingYearFloor => prepareWorkingYearFloor(outside, {
      ssBenefit: cash.ss,
      filing: context.filing,
      count65: context.count65,
      calendarYear: context.calendarYear,
      priceShift: context.priceShift,
      ...(context.pricedState !== undefined ? { pricedState: context.pricedState } : {}),
      minLivingAge: context.minLivingAge,
      ...(losses?.[t] !== undefined ? { lossOffset: losses[t]!.withNoGain } : {}),
      ...(items !== undefined ? { items, check } : {}),
      ...(params.taxRateFactor !== undefined ? { taxRateFactor: params.taxRateFactor } : {}),
    })
    const floor = floorOf(cash.workingYearOutside)
    const lines = workingYearCashLines(check, floor)
    // Where pay moved too, what the year's tax would be on the pay of the year before: the deposits' own part of the move.
    const payMoved = offsets.reduce((sum, o) => sum + (t === 0 || o.retire <= 0 ? 0 : payInYear(o.earnedIncomeReal, t) - payInYear(o.earnedIncomeReal, t - 1)), 0)
    const taxAtPriorPay =
      payMoved === 0
        ? lines.taxOnOutsideIncome
        : workingYearCashLines(check, floorOf({ ...cash.workingYearOutside, ordinaryBase: Math.max(0, cash.workingYearOutside.ordinaryBase - payMoved) })).taxOnOutsideIncome
    years.push({ t, ss: cash.ss, context, floor, lines, taxAtPriorPay })
  }

  // ---- Year 0. ----
  const y0 = years[0]!
  const l0 = y0.lines
  // Gap 4's U12 (KTD8, KTD12): year 0's loan payments are a going-out line of their own, last, present exactly when the
  // run's year 0 charges one — so the lines still sum to the bottom line exactly, and a loanless picture's list is the
  // seven lines it always was (the ties the largest remainder breaks go to the line listed first).
  const loan0 = l0.loanPayments
  // The year's purchases, after the loans: their line's place depends on whether a loan has one.
  const purchase0 = l0.purchaseCost
  const purchaseLine = loan0 !== undefined ? 8 : 7
  const signed = [
    l0.pay,
    l0.socialSecurity,
    l0.ongoingIncome,
    -l0.payroll.total,
    -l0.taxOnOutsideIncome,
    -l0.ownDeposits,
    -l0.workingYearCost,
    ...(loan0 !== undefined ? [-loan0] : []),
    ...(purchase0 !== undefined ? [-purchase0] : []),
  ]
  const rounded = roundLinesToBottomLine(signed, l0.cash)
  const inLine = (k: number): WorkingYearLedgerAmount => amountOf(rounded[k]!, signed[k]!)
  const outLine = (k: number): WorkingYearLedgerAmount => amountOf(-rounded[k]!, -signed[k]!)
  // Year 0's look-back lands before the plan's first year, so the bill reads the seed: no history and no
  // bridge mask are read (the charge's own lag arm), and the Part B price is bound for the year itself.
  const medicare = medicareChargeForYear({
    household,
    householdYears,
    ...(overlay.medicareOnsetSimYear !== undefined ? { medicareOnsetSimYear: overlay.medicareOnsetSimYear } : {}),
    t: 0,
    priceShift: y0.context.priceShift,
    year: y0.context,
    irmaaMagiHistory: [],
    irmaaMagiSeed: overlay.irmaaMagiSeed ?? [],
    irmaaMagiOverride: overlay.irmaaMagiOverride ?? [],
    bridgeYearMask: [],
    premiumFactor: params.medicarePremiumFactor,
    ...(overlay.medicareExtrasMonthly !== undefined ? { medicareExtrasMonthly: overlay.medicareExtrasMonthly } : {}),
  })
  // A required withdrawal lands in year 0 when a living holder at or past their start age holds pre-tax
  // dollars — the overlay's RMD gate, on the ages it ages (the household's birth years): each person's own
  // pool on the per-person split, else the one pool on its holder (`living[0]`, the first person).
  const atRmdAge = (i: number): boolean => {
    const p = overlayPeople[i]!
    return household.startCalendarYear - p.birthYear >= rmdStartAgeForBirthYear(p.birthYear)
  }
  const perPerson = overlay.pretaxByPerson
  const rmdLands =
    overlay.rmdEnabled &&
    (perPerson !== undefined
      ? overlayPeople.some((_, i) => (perPerson[i] ?? 0) > 0 && atRmdAge(i))
      : overlay.buckets.pretax > 0 && atRmdAge(0))
  // A set withdrawal from pre-tax lands in year 0 the same way: its tax comes out of savings.
  const setPretaxLands = overlay.setWithdrawals?.pretaxByPerson.some((figures, i) => figures[0]! > 0 && (perPerson?.[i] ?? 0) > 0) === true
  // Gap 6's U2: a line target in year 0 reads as converting (the over-read this picture may make).
  const conversionLands = conversionRequested(overlay.conversions?.[0]) && overlay.buckets.pretax > 0
  // An inherited IRA's withdrawal lands in year 0 when its row books or paces any income (the Act 5 plan's U12): the
  // asked figure still owed, any untaken death-year amount, what already came out, or what the pace takes — read
  // through the overlay loop's own ledger functions, so the line and the run can never disagree on year 0.
  const inheritedLands = (inheritedCommittedIncomeSteady(params, 1)?.[0] ?? 0) > 0
  // A home sale dated in year 0 with a taxed slice (gap 5's U9): its tax is drawn from savings in that year, read
  // through the year loop's own `homeSaleYear` with everyone living (the picture's no-death timeline).
  const homeSaleLands = (homeSaleCommittedGainAllLiving(params, 0) ?? 0) > 0
  // The yearly yield build's KTD18: year 0's taxable money pays a yield whose tax savings pays — read through the year
  // loop's own `taxableYieldForYear` on the built overlay's year-0 balance and pool profile (this picture is tax-on by its
  // guard above). Without it a working household whose only trigger is a brokerage account got no line while savings
  // pays the yield's tax every working year.
  const year0Yield =
    overlay.taxableYield !== undefined ? taxableYieldForYear(overlay.buckets.taxable, overlay.taxableYield.pool) : undefined
  const yieldLands =
    year0Yield !== undefined &&
    year0Yield.ordinary + year0Yield.qualified + year0Yield.capitalGainDistributions + year0Yield.taxFree > 0
  // Extras ride only beside an enrolled member, whose base Part B bill is already above $0. A draw is read at
  // the picture's own grain: a cash of −3.6e-12 (float dust on a hand $0.00) reads "Left over $0" and draws
  // nothing the line could speak of.
  const bottomLine0 = workingYearBottomLine(l0.cash)
  // The own cover of the one who stopped, in the years the other works: the run charges it in year 0 and savings pay it.
  // Nobody else is charged before Medicare while a job covers them, so year 0's list holds that person's price alone. It is
  // read here at its full price: what the discount takes off is the year loop's to solve, never this picture's.
  const coverBeforeMedicare = overlay.enrolledPremium?.[0] ?? 0
  const savingsTaxLine =
    medicare.cost > 0 || coverBeforeMedicare > 0 || bottomLine0 < 0 || conversionLands || rmdLands || setPretaxLands || inheritedLands || homeSaleLands || yieldLands

  // ---- The later years. ----
  for (const e of draftEvents) {
    // A loan code names its loan (an index the run cannot bound: no loans list reaches the engine, gap 4's U12); every
    // other code names a member of `people`. Each reads only the key its code carries.
    const subjectOk = isLoanDraftEvent(e)
      ? Number.isInteger(e.loan) && e.loan >= 0
      : isPurchaseDraftEvent(e)
        ? Number.isInteger(e.purchase) && e.purchase >= 0
        : Number.isInteger(e.person) && e.person >= 0 && e.person < people.length
    if (!Number.isInteger(e.yearsIn) || e.yearsIn < 0 || !(WORKING_YEAR_DRAFT_EVENT_CODES as readonly string[]).includes(e.code) || !subjectOk) {
      throw new Error(`[workingYearLedger] a malformed draft event (${JSON.stringify(e)})`)
    }
  }
  // One person with a late spouse's record: their year's Social Security with nothing held back, off the same pair the run reads.
  const late = params.lateSpouse
  const pair = withLateSpouse(params, { people, offsets, deathOffsets: noDeath })
  /** How many checks of the survivor benefit come in a year, 0 where their own benefit is the larger one. */
  const survivorChecks = (t: number): number => {
    const y = lateSpouseYear(t, pair).survivorYear
    if (y === undefined || !y.survivorEligible || !(y.survivorStream > y.ownStream)) return 0
    // In the year it starts by age, with the birth month in, each check comes a month after the month it is owed for.
    const startsByAge = people[0]!.currentAge + t === (late?.survivorStartAge ?? 60)
    return y.owedFrom === undefined || !startsByAge ? 12 : 11 - y.owedFrom.widow
  }
  const ageAt = (i: number, t: number): number => household.startCalendarYear + t - overlayPeople[i]!.birthYear
  // Year t's lift from credited held-back months: the paid and held-back figures against the run's uncredited
  // pieces, summed in `cashTermsForYear`'s order — 0 until a credit takes effect, then flat.
  const creditLift = (t: number, ss: number): number => {
    if (late !== undefined) return ss + heldBack(t) - lateSpouseYear(t, pair).paid
    let uncredited = 0
    for (let i = 0; i < people.length; i++) {
      const pieces = bothAliveYearBenefit(t, offsets[i]!, higherClaimOffset)
      uncredited += pieces.own
      uncredited += pieces.spousal
    }
    return ss + heldBack(t) - uncredited
  }
  // Every working year of the window, named or not (the whole-window rebuild's KTD1): each year's own composed cash and
  // its print on the one grain. A year the loop below does not list is never filled from the listed year before it.
  const workingYears: WorkingYearLedgerWindowYear[] = years.map((y) => ({
    yearsIn: y.t,
    calendarYear: y.context.calendarYear,
    bottomLine: workingYearBottomLine(y.lines.cash),
    cash: y.lines.cash,
  }))
  const laterYears: WorkingYearLedgerLaterYear[] = []
  for (let t = 1; t < years.length; t++) {
    const prior = years[t - 1]!
    const year = years[t]!
    const events: WorkingYearLedgerEvent[] = []
    // Social Security: gated on the year's paid or held-back figure moving.
    if (toCents(year.ss) !== toCents(prior.ss) || toCents(heldBack(t)) !== toCents(heldBack(t - 1))) {
      const starts: WorkingYearLedgerEvent[] = []
      for (let i = 0; i < people.length; i++) {
        // Their own benefit adds nothing in a year the larger survivor benefit pays whole, so its start moves no figure.
        if (late !== undefined && survivorChecks(t) === 12) continue
        const o = offsets[i]!
        const pieces = bothAliveYearBenefit(t, o, higherClaimOffset)
        const ownStarts = pieces.ownStart === t && o.socialSecurityReal > 0
        const spousalStarts = pieces.spousalStart === t && o.spousalExcessAnnual > 0
        // Their own filing starts their Social Security: the own benefit, a spousal benefit that starts with
        // it, or both. Otherwise a spousal benefit can start on its own, when the other spouse files later.
        if (pieces.ownStart === t && (ownStarts || spousalStarts)) starts.push({ code: 'claim', person: i })
        else if (spousalStarts) starts.push({ code: 'spousalStart', person: i })
        // With a birth month in, a start year can hold 1 to 11 checks, and the next year fills up: the start's own second
        // half, never the test's step.
        const before = bothAliveYearBenefit(t - 1, o, higherClaimOffset)
        // Not in a year pay holds any of it back: the test's own step names that one.
        const fills = (now: number | undefined, was: number | undefined): boolean => heldBack(t) === 0 && now === 12 && was !== undefined && was > 0 && was < 12
        const spousalFills = o.spousalExcessAnnual > 0 && fills(pieces.spousalChecks, before.spousalChecks)
        if (fills(pieces.ownChecks, before.ownChecks) && (o.socialSecurityReal > 0 || spousalFills)) starts.push({ code: 'claimFullYear', person: i })
        else if (spousalFills) starts.push({ code: 'spousalFullYear', person: i })
      }
      // The survivor benefit on a late spouse's record starts by an age too, and fills up the year after with a birth month in.
      if (late !== undefined) {
        const was = survivorChecks(t - 1)
        const now = survivorChecks(t)
        const code = was === 0 && now > 0 ? 'survivorStart' : was > 0 && was < 12 && now === 12 && heldBack(t) === 0 ? 'survivorFullYear' : undefined
        if (code !== undefined) starts.push({ code, person: 0 })
      }
      events.push(...starts)
      // A start only adds to the excess an earner's benefits absorb and never starts a credit, so with no start
      // every move is the test's, and beside one a release or a credit taking effect still is (the A7 review: a
      // claim in the year a spouse's credits start hid them). A release is read per EARNER — some earner's
      // charged excess falling — never off the household's held-back figure (the b9-9 review: her FRA-year
      // release beside his claim, held in full, left it rising and went unnamed) and never per payee (a spousal
      // start on a working earner's record re-splits his charge across the family by 404.439: his own hold
      // falls, and the month's dollar floors move the household's, while nothing is released).
      const released = schedule.tested && schedule.chargedExcess.some((c) => toCents(c[t]!) < toCents(c[t - 1]!))
      const credited = toCents(creditLift(t, year.ss)) !== toCents(creditLift(t - 1, prior.ss))
      if (starts.length === 0 || released || credited) events.push({ code: 'earningsTestStep' })
    }
    for (const i of year.context.medicareEnrolledIndices) {
      if (!prior.context.medicareEnrolledIndices.includes(i)) events.push({ code: 'medicareStarts', person: i })
    }
    // Who turns 65 this year — the context's own 65+ count must agree (nobody dies on this timeline).
    const turned65 = overlayPeople.flatMap((_, i) => (ageAt(i, t) === 65 ? [i] : []))
    if (turned65.length !== year.context.count65 - prior.context.count65) {
      throw new Error(`[workingYearLedger] sim year ${t}: ${turned65.length} member(s) turn 65 but the year context's 65+ count moved by ${year.context.count65 - prior.context.count65} — a wiring fault`)
    }
    // Gaining a deduction can only lower a tax: a year that owes proves the larger one lowered it, and a year
    // before that owed reads a tax it takes to $0 (the b9-9 review: gated on the year before alone, a claim
    // that made this year owe hid it). The senior bonus's end, a deduction LOST, reads this year alone (below).
    // A year that itemizes may gain nothing at 65 ({@link deductionRisesAt65}).
    if (
      deductionRisesAt65(year.floor) &&
      (aboveZero(prior.lines.taxOnOutsideIncomeParts.federal) || aboveZero(year.lines.taxOnOutsideIncomeParts.federal))
    ) {
      for (const i of turned65) events.push({ code: 'turns65', person: i })
    }
    // A change of pay they entered: the run's own figure for the year against the year before.
    offsets.forEach((o, i) => {
      if (o.retire <= 0) return
      const moved = toCents(payInYear(o.earnedIncomeReal, t)) - toCents(payInYear(o.earnedIncomeReal, t - 1))
      if (moved !== 0) events.push({ code: moved > 0 ? 'payUp' : 'payDown', person: i })
    })
    for (const e of draftEvents) {
      if (e.yearsIn !== t) continue
      // Money moved out of pre-tax is a reason only where the tax it adds is more than the deposits it saves: anywhere else the
      // year has more left, and naming it would hide that the year was short anyway.
      if (
        e.code === 'depositsLessPretax' &&
        toCents(year.taxAtPriorPay - prior.lines.taxOnOutsideIncome) <= toCents(prior.lines.ownDeposits - year.lines.ownDeposits)
      ) {
        continue
      }
      const event: WorkingYearLedgerEvent = isLoanDraftEvent(e)
        ? { code: e.code, loan: e.loan }
        : isPurchaseDraftEvent(e)
          ? { code: e.code, purchase: e.purchase, ...(e.everyYear === true ? { everyYear: true as const } : {}) }
          : { code: e.code, person: e.person }
      if (!events.some((x) => x.code === event.code && subjectOf(x) === subjectOf(event))) events.push(event)
    }
    const steps = workingYearLawSteps(prior.floor, year.floor)
    if (
      steps.stateRateStep &&
      (aboveZero(prior.lines.taxOnOutsideIncomeParts.state) || aboveZero(year.lines.taxOnOutsideIncomeParts.state))
    ) {
      events.push({ code: 'stateRateStep' })
    }
    if (steps.seniorBonusSunset && aboveZero(year.lines.taxOnOutsideIncomeParts.federal)) events.push({ code: 'seniorBonusSunset' })
    const { federal, state } = year.lines.taxOnOutsideIncomeParts
    if ((steps.saltCapDrop && aboveZero(federal)) || (steps.stateSaltCapDrop && aboveZero(state))) events.push({ code: 'saltCapDrop' })
    const bottomLine = workingYearBottomLine(year.lines.cash)
    // A short year no named event can have made short is short by drift: it says so beside what it names, so
    // a run of short years it anchors never borrows a reason that only helped (the b9-9 review).
    // A one-off purchase explains its own year only: a year short without it says so too, and the year after one is judged on the
    // year before as it was without it, so a car never answers for the short years that follow.
    // A raise is a reason only where the test held back more for it, and that and its taxes took more than it brought.
    const afterItsTaxes = (l: WorkingYearCashLines): number => l.pay + l.socialSecurity - l.payroll.total - l.taxOnOutsideIncome
    const raiseCostMore = toCents(heldBack(t)) > toCents(heldBack(t - 1)) && toCents(afterItsTaxes(year.lines)) < toCents(afterItsTaxes(prior.lines)) && events.some((e) => e.code === 'payUp')
    const shortAnyway = beforeOneOffs(year.lines) < 0
    if (shortAnyway && !raiseCostMore && !events.some((e) => (e.code !== 'purchase' || e.everyYear === true) && CAN_LOWER_THE_BOTTOM_LINE[e.code])) {
      events.push({ code: beforeOneOffs(prior.lines) < 0 ? 'stillShort' : 'erosion' })
    }
    if (events.length === 0) continue
    laterYears.push({
      yearsIn: t,
      calendarYear: year.context.calendarYear,
      events: events.sort(byCodeThenSubject),
      bottomLine,
      cash: year.lines.cash,
      withheldBasis: basisOf(t),
    })
  }

  return {
    year0: {
      calendarYear: y0.context.calendarYear,
      comingIn: { pay: inLine(0), socialSecurity: inLine(1), otherIncome: inLine(2) },
      socialSecurityHeldBack: standalone(heldBack(0), 'the held-back Social Security'),
      withheldBasis: basisOf(0),
      heldBackRaise: raiseOf(0),
      goingOut: {
        payrollTax: outLine(3),
        taxOnOutsideIncome: outLine(4),
        ownDeposits: outLine(5),
        workingYearCost: outLine(6),
        ...(loan0 !== undefined ? { loanPayments: outLine(7) } : {}),
        ...(purchase0 !== undefined ? { purchaseCost: outLine(purchaseLine) } : {}),
      },
      taxOnOutsideIncomeState: standalone(l0.taxOnOutsideIncomeParts.state, 'the state income tax'),
      bottomLine: bottomLine0,
      cash: l0.cash,
      ...(l0.cashBeforeOneOffs !== undefined ? { leftOverBeforePurchases: workingYearBottomLine(l0.cashBeforeOneOffs) } : {}),
      alsoFromSavings: {
        ...(coverBeforeMedicare > 0 ? { coverBeforeMedicare: standalone(coverBeforeMedicare, 'the cover before Medicare') } : {}),
        medicarePremiums: standalone(medicare.cost, 'the Medicare premiums'),
        medicareSurcharge: standalone(medicare.surcharge, 'the Medicare surcharge'),
        medicareExtras: standalone(medicare.extras, 'the Medicare extras'),
      },
      savingsTaxLine,
    },
    laterYears,
    workingYears,
  }
}
