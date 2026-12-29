/**
 * src/ui/screens/profile/drawers/loanFields.ts: a loan's drawer, its pure half (gap 4's U7; the plan
 * `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`, R5, R9, R11, R12; KTD7, KTD10), and the words Net
 * Worth's Loans rows print.
 *
 * THE RECORD (KTD7). A name, whose it is, the balance with the month and year it was read, the yearly rate (a FRACTION:
 * the kit's percent box saves one, so a typed "6" is 0.06, insight 188), the monthly payment of principal and interest,
 * and an optional early payoff year. The read month and year are stamped from the wall date when a loan is added or its
 * balance changes, never before the plan's build year; any other edit keeps them, because the schedule walks from the
 * month the balance was read and the balance on screen is that month's. A loan that starts later holds the amount borrowed
 * and its first payment's month instead, both typed: nothing stamps it, and it keeps them once it has started.
 *
 * THE ONE WALK. Every read-back, refusal and row word below reads `src/intake/loanSchedule.ts` (the payoff month, the
 * early payoff's lump, the last payment's year, `loanProblems`), the walk the engine's charge reads too, so no drawer
 * and no run can disagree about when a loan ends.
 *
 * A loan is named by its stable id everywhere (the drawer's door, its card, the list it edits), never by its place in
 * the list (insight 201). Deleting the last one takes the `loans` key with it: the field is absent, never an empty list.
 */
import { priceFrameOf } from '@intake/ownRates'
import { lumpAfterSale, salePaidLoans } from '@intake/saleCosts'
import { oneTimeYearRange } from '@intake/intakeMap'
import { loanProblems, loanSchedule, type LoanMonth } from '@intake/loanSchedule'
import { formatMoney, formatMoneyCents } from '@intake/moneyFormat'
import { withLoans } from '@intake/whatIf'
import { workingYearCostFigure } from '@intake/workingYearQuote'
import { canonicalIdentityToken, type LoanOwner, type LoanRecord } from '@shared/model'
import { INTEREST_RATE_MAX, INTEREST_RATE_MIN, interestRateInRange } from '@shared/spendingBounds'
import type { ScenarioDraft } from '@store/memoryModel'
import { livingIn, runsOn, speaksToOne } from '../forOne'
import type { FieldErrors } from './drawerSave'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'

export type LoanField= 'name' | 'owner' | 'balance' | 'interestRate' | 'monthlyPayment' | 'payoffYear' | 'start' | 'startYear'

/** The drawer's buffered fields, each blank until typed (never a default: a loan's figures come off its statement). */
export interface LoanForm {
  readonly name: string | undefined
  readonly owner: LoanOwner | undefined
  readonly balance: number | undefined
  /** The balance box was typed in, the same figure included: on a balance from before the plan's first year, that says it is
   *  still what is owed (`countsFrom`). */
  readonly balanceTyped?: true
  readonly interestRate: number | undefined
  readonly monthlyPayment: number | undefined
  readonly payoffYear: number | undefined
  /** A loan not yet taken (`LoanRecord.startsThen`), with its first payment's month and year. */
  readonly later?: boolean | undefined
  readonly startMonth?: number | undefined
  readonly startYear?: number | undefined
}

/** "January 2026": a month and year as the drawer and the rows print them. */
export function monthYearWords(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

/** The twelve months as a list's choices. */
export const MONTH_ITEMS: readonly { readonly value: string; readonly label: string }[] = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(2026, i, 1)),
}))

/** The wall date's month, read once where a drawer opens (the stamp's clock; never the engine's). */
export function wallMonth(at: Date = new Date()): LoanMonth {
  return { year: at.getFullYear(), month: at.getMonth() + 1 }
}

/** Whose a loan is, in the household's words ("Alex", "Sam", "Both of you"; one person's, "You"). */
export function loanOwnerWords(d: ScenarioDraft, owner: LoanOwner): string {
  if (owner === 'both') return speaksToOne(d) ? copy.personYou : copy.blueprintBothOfYou
  return tablePerson(d, owner === 'first' ? 0 : 1, 0, 0).label
}

/** A loan's row line for its end: its early payoff year, else its last payment's year (the walk's own). */
export function loanEndWords(loan: LoanRecord): string {
  const s = loanSchedule(loan, loan.balanceYear, loan.balanceYear)
  if (s.lastChargeYear === null) return copy.loanRowNeverPaidOff
  return s.payoffLump !== undefined ? slots.loanRowPaidOffEarly(s.lastChargeYear) : slots.loanRowLastPayment(s.lastChargeYear)
}

export function storedLoan(d: ScenarioDraft, id: string): LoanRecord | undefined {
  return (d.loans ?? []).find((l) => l.id === id)
}

export function loanFormFrom(stored: LoanRecord | undefined): LoanForm {
  return {
    name: stored?.name,
    owner: stored?.owner,
    balance: stored?.balance,
    interestRate: stored?.interestRate,
    monthlyPayment: stored?.monthlyPayment,
    payoffYear: stored?.payoffYear,
    ...(stored?.startsThen === true ? { later: true, startMonth: stored.balanceMonth, startYear: stored.balanceYear } : {}),
  }
}

const monthCount = (m: LoanMonth): number => 12 * m.year + m.month

export { loanOwedNow } from '@intake/loanBalances'
export { loanEndedBefore } from '@intake/loanSchedule'

/** The month after this one: a loan taken today has its first payment then. */
export const nextMonth = (m: LoanMonth): LoanMonth => (m.month === 12 ? { year: m.year + 1, month: 1 } : { year: m.year, month: m.month + 1 })

/** The month a form's loan counts from: the first payment's, typed, on a loan that starts later (null until both boxes are
 *  in), else the month its balance is read ({@link loanReadMonth}). The one place the two are told apart. */
function countsFrom(form: LoanForm, stored: LoanRecord | undefined, balance: number, now: LoanMonth, buildYear: number): LoanMonth | null {
  // The same figure typed again on a balance from before the plan's first year is a new reading of it, else the refusal in
  // `buildLoan` could never be answered by someone whose statement hasn't changed.
  if (form.later !== true) return loanReadMonth(form.balanceTyped === true && stored !== undefined && stored.balanceYear < buildYear ? undefined : stored, balance, now, buildYear)
  return form.startMonth === undefined || form.startYear === undefined ? null : { year: form.startYear, month: form.startMonth }
}

/** Why a first payment can't be then, each under its own box: a month already past (a stored one is kept, even once it has
 *  passed), or a year past the plan's last. */
function startProblems(d: ScenarioDraft, stored: LoanRecord | undefined, start: LoanMonth, now: LoanMonth): FieldErrors<LoanField> {
  if (stored?.startsThen === true && stored.balanceYear === start.year && stored.balanceMonth === start.month) return {}
  const floor = now.year < d.startCalendarYear ? { year: d.startCalendarYear, month: 1 } : now
  if (monthCount(start) < monthCount(floor)) return { start: slots.errLoanStartPast(monthYearWords(floor.year, floor.month)) }
  const { first, last } = oneTimeYearRange(d)
  return last !== undefined && start.year > last ? { startYear: slots.errOneTimeYearRange(String(first), String(last)) } : {}
}

/**
 * The month the balance is read in (KTD7): the stored one while the balance is the stored figure, else this month, never
 * before the plan's build year (a wall clock behind the build year reads as the build year's January: the schedule never
 * charges a month before the plan's first year as already read).
 */
export function loanReadMonth(stored: LoanRecord | undefined, balance: number, now: LoanMonth, buildYear: number): LoanMonth {
  if (stored !== undefined && stored.balance === balance) return { year: stored.balanceYear, month: stored.balanceMonth }
  return now.year < buildYear ? { year: buildYear, month: 1 } : now
}

/** The read month to name on the balance box: the stored one, while the box holds the stored figure and that month is
 *  not this one (null: nothing to name). */
export function loanBalanceReadIn(stored: LoanRecord | undefined, form: LoanForm, now: LoanMonth): string | null {
  if (stored === undefined || form.balance !== stored.balance) return null
  if (stored.balanceYear === now.year && stored.balanceMonth === now.month) return null
  return monthYearWords(stored.balanceYear, stored.balanceMonth)
}

/**
 * The earliest early payoff year the drawer takes (the one floor `buildLoan` refuses below and `loanReadBacks` reads):
 * never before the year the balance is read (the codec's law), and a year typed now never in the past, so it is the later
 * of the read year and this year. A kept stored year is floored at the read year only: a payoff year saved last year
 * still saves on a rename this year (never re-floored at today). A home sale the plan still holds open in that year pays the
 * loan then, and its drawer sends him here to say so: that year is taken too, on a plan opened a year late as well.
 */
export function loanPayoffFloor(payoffYear: number, stored: LoanRecord | undefined, readYear: number, now: LoanMonth, d: Pick<ScenarioDraft, 'oneTimeInflows' | 'startCalendarYear'>): number {
  const sold = (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.closed !== true && i.year === payoffYear && i.year >= d.startCalendarYear)
  return sold || payoffYear === stored?.payoffYear ? readYear : Math.max(readYear, now.year)
}

const positive = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v) && v > 0
const rateOk = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v) && interestRateInRange(v)
const percentWords = (fraction: number): string => String(Number((fraction * 100).toFixed(2)))

/** The loan the fields describe, for the read-backs: null until the three figures the walk needs are there. */
export function loanCandidate(form: LoanForm, stored: LoanRecord | undefined, id: string, now: LoanMonth, buildYear: number): LoanRecord | null {
  if (!positive(form.balance) || !rateOk(form.interestRate) || !positive(form.monthlyPayment)) return null
  const read = countsFrom(form, stored, form.balance, now, buildYear)
  if (read === null) return null
  return {
    id,
    name: form.name?.trim() ?? '',
    owner: form.owner ?? 'both',
    balance: form.balance,
    balanceYear: read.year,
    balanceMonth: read.month,
    interestRate: form.interestRate,
    monthlyPayment: form.monthlyPayment,
    ...(form.payoffYear !== undefined ? { payoffYear: form.payoffYear } : {}),
    ...(form.later === true ? { startsThen: true as const } : {}),
  }
}

export function deleteLoan(d: ScenarioDraft, id: string): ScenarioDraft {
  return withLoans(d, (d.loans ?? []).filter((l) => l.id !== id))
}

/**
 * Save: the edited loan in the list (an edit in its own place, a new one on the end), or every refusal under the field
 * it names, the walk's problems included (KTD7: a payment that never pays the balance off, or pays it off only after a
 * century of payments with no early payoff year inside it, and an early payoff year past the natural payoff). A Save
 * with nothing changed writes nothing (no re-stamp).
 */
export function buildLoan(
  d: ScenarioDraft,
  stored: LoanRecord | undefined,
  id: string,
  seed: LoanForm,
  form: LoanForm,
  now: LoanMonth,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<LoanField> } {
  if (stored !== undefined && canonicalIdentityToken(form) === canonicalIdentityToken(seed)) return { ok: true, draft: d }
  const fields: FieldErrors<LoanField> = {}
  const name = form.name?.trim() ?? ''
  // On a plan for one, whose it is isn't asked: a new loan is theirs, by where they stand in the plan.
  const owner = form.owner ?? (speaksToOne(d) ? (livingIn(d)[0] === 0 ? 'first' : 'second') : undefined)
  if (name === '') fields.name = copy.errLoanName
  if (owner === undefined) fields.owner = copy.errLoanOwner
  if (!positive(form.balance)) fields.balance = form.later === true ? copy.trayLoanBorrowNeeded : copy.errLoanBalance
  if (!rateOk(form.interestRate)) fields.interestRate = slots.errLoanRate(percentWords(INTEREST_RATE_MIN.value), percentWords(INTEREST_RATE_MAX.value))
  if (!positive(form.monthlyPayment)) fields.monthlyPayment = copy.errLoanPayment
  const read = positive(form.balance) || form.later === true ? countsFrom(form, stored, form.balance ?? 0, now, d.startCalendarYear) : null
  if (form.later === true) {
    if (form.startMonth === undefined) fields.start = copy.errLoanStartMonth
    if (form.startYear === undefined) fields.startYear = copy.errLoanStartYear
    if (read !== null) Object.assign(fields, startProblems(d, stored, read, now))
    // The walk counts a new payment or rate from the first payment, and the plan never charges the months before its own
    // first year: part of the loan would go at no cost (the tray's `start-before-plan`).
    const moved = stored?.startsThen === true && (form.monthlyPayment !== stored.monthlyPayment || form.interestRate !== stored.interestRate)
    if (moved && read !== null && read.year < d.startCalendarYear) fields.monthlyPayment = slots.trayLoanOldStart(d.startCalendarYear)
  } else if (stored !== undefined && read !== null && read.year < d.startCalendarYear && (form.monthlyPayment !== stored.monthlyPayment || form.interestRate !== stored.interestRate)) {
    // The same, from the month an old balance was read (the tray's `balance-before-plan`). Only the stored balance can be
    // that old: a new one is read this month, and then the Save goes through.
    fields.balance = slots.errLoanOldBalance(d.startCalendarYear)
  }
  if (form.payoffYear !== undefined && read !== null) {
    const floor = loanPayoffFloor(form.payoffYear, stored, read.year, now, d)
    if (form.payoffYear < floor) fields.payoffYear = form.later === true && read.year > now.year ? slots.errLoanPayoffBeforeStart(floor) : slots.errLoanPayoffPast(floor)
  }
  if (Object.keys(fields).length > 0 || read === null || owner === undefined) return { ok: false, fields }
  const loan: LoanRecord = {
    id,
    name,
    owner,
    balance: form.balance!,
    balanceYear: read.year,
    balanceMonth: read.month,
    interestRate: form.interestRate!,
    monthlyPayment: form.monthlyPayment!,
    ...(form.payoffYear !== undefined ? { payoffYear: form.payoffYear } : {}),
    ...(form.later === true ? { startsThen: true as const } : {}),
  }
  for (const p of loanProblems(loan)) {
    if (p.kind === 'never-paid-off') fields.monthlyPayment = slots.errLoanNeverPaidOff(formatMoneyCents(Math.round(p.firstMonthInterest * 100) / 100))
    else if (p.kind === 'outlives-walk') fields.monthlyPayment = form.later === true ? copy.trayLoanTooLong : slots.errLoanOutlivesWalk(p.years)
    else fields.payoffYear = slots.errLoanPayoffAfterNatural(monthYearWords(p.naturalPayoff.year, p.naturalPayoff.month))
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const list = [...(d.loans ?? [])]
  const at = list.findIndex((l) => l.id === id)
  if (at < 0) list.push(loan)
  else list[at] = loan
  return { ok: true, draft: withLoans(d, list) }
}

/** The statement check the drawer reads back for a loan (R11, KTD10): its payoff month at its payment. Null until the loan
 *  is complete, for a payment whose walk finds no payoff within its century (no month to check), and for a loan not yet
 *  taken (no statement to check). */
export function loanStatementCheck(candidate: LoanRecord | null): string | null {
  if (candidate === null || candidate.startsThen === true) return null
  const s = loanSchedule(candidate, candidate.balanceYear, candidate.balanceYear)
  if (s.naturalPayoff === null) return null
  return slots.loanPayoffReadBack(formatMoneyCents(candidate.monthlyPayment), monthYearWords(s.naturalPayoff.year, s.naturalPayoff.month))
}

/**
 * Whether Save holds the drawer open once for the statement check (b9-56, the loan half's review, round 2). Save blurs
 * the focused box and saves in the same press, so a payment typed and saved straight from its box would never show the
 * payoff read-back, KTD10's designed guard (a payment with tax and insurance in it pays off years early). A new loan, or
 * one whose balance, rate or payment moved, holds when the check it saves with is not the one on screen when the press
 * began (`shown`: null when none was). The second press, the check then on screen, saves; so does one whose check was
 * already shown, an edit that moves none of the three figures, and a loan with no month to check.
 */
export function loanSaveHolds(stored: LoanRecord | undefined, saving: LoanRecord, shown: string | null): boolean {
  const moved =
    stored === undefined ||
    saving.balance !== stored.balance ||
    saving.interestRate !== stored.interestRate ||
    saving.monthlyPayment !== stored.monthlyPayment
  if (!moved) return false
  const check = loanStatementCheck(saving)
  return check !== null && check !== shown
}

/** The read-backs under the fields (R11, KTD10): the payoff month with its statement check, and an early payoff's lump.
 *  Empty until the loan is complete. A payment whose walk finds no payoff within its century has no month to check; its
 *  refusal speaks at Save (`loanProblems`), unless an early payoff year inside the century ends it, whose lump reads back
 *  (round 2). An early payoff year past the natural payoff keeps the payoff month, which says why Save refuses it, and has
 *  no lump; nor does one below the floor Save refuses (`loanPayoffFloor`: the walk holds nothing before the read year, so
 *  a lump there would read "the $0 still owed"), nor one past the walk's century (refused too). */
/** How a loan's early payoff is paid, in the plan `d` once it holds `loan`: by a home sale of that year, by the year's income
 *  and savings, or by both. */
export function loanLumpWords(d: ScenarioDraft, loan: LoanRecord, lump: number): string {
  const held = (d.loans ?? []).some((l) => l.id === loan.id)
  const loans = held ? d.loans!.map((l) => (l.id === loan.id ? loan : l)) : [...(d.loans ?? []), loan]
  const paid = salePaidLoans({ ...d, loans }, priceFrameOf(d))
  const by = paid.find((p) => p.loanId === loan.id)
  const sale = d.oneTimeInflows?.find((i) => i.id === by?.saleId)
  if (by === undefined || sale === undefined) return slots.loanLumpReadBack(loan.payoffYear!, formatMoney(Math.round(lump)))
  const left = lumpAfterSale(loan, lump, paid)
  return slots.loanLumpBySale(loan.payoffYear!, formatMoney(Math.round(by.owed)), sale.name, left > 0 ? formatMoney(Math.round(left)) : null)
}

export function loanReadBacks(d: ScenarioDraft, candidate: LoanRecord | null, stored: LoanRecord | undefined, now: LoanMonth): readonly string[] {
  if (candidate === null) return []
  const s = loanSchedule(candidate, candidate.balanceYear, candidate.balanceYear)
  const check = loanStatementCheck(candidate)
  const out = check === null ? [] : [check]
  // No statement to check: its own end, and only one end where an early year comes first.
  if (candidate.startsThen === true && s.naturalPayoff !== null && s.payoffLump === undefined) {
    out.push(slots.trayLoanEnds(formatMoneyCents(candidate.monthlyPayment), monthYearWords(candidate.balanceYear, candidate.balanceMonth), monthYearWords(s.naturalPayoff.year, s.naturalPayoff.month)))
  }
  if (
    s.payoffLump !== undefined &&
    candidate.payoffYear !== undefined &&
    candidate.payoffYear >= loanPayoffFloor(candidate.payoffYear, stored, candidate.balanceYear, now, d) &&
    !loanProblems(candidate).some((p) => p.kind === 'outlives-walk')
  ) {
    // A year the plan has moved past: the run charges nothing for this loan.
    out.push(candidate.payoffYear < d.startCalendarYear ? slots.loanPayoffPassed(candidate.payoffYear) : loanLumpWords(d, candidate, s.payoffLump))
  }
  return out
}

/**
 * Where the payment must be left out (R12, KTD10): the spending figure or its lines, and, for a household with someone
 * working, what a working year costs; with a working-year cost on the plan, that figure and the payment by name, because
 * a figure typed before the loan was entered never goes stale on its own. No sum is changed for them.
 */
export function loanLeaveOutWords(d: ScenarioDraft, payment: number | undefined): readonly string[] {
  // The run's people: with one of them passed, their job's expense card is gone.
  const working = runsOn(d).people.some((p) => p.workStatus === 'working')
  const out: string[] = [working ? copy.loanLeaveOutWorking : copy.loanLeaveOutRetired]
  const w = d.workingYearCost === undefined ? 0 : workingYearCostFigure(d.workingYearCost)
  if (working && w > 0 && positive(payment)) {
    out.push(slots.loanLeaveOutW(formatMoney(Math.round(w)), formatMoney(Math.round(12 * payment))))
  }
  return out
}
