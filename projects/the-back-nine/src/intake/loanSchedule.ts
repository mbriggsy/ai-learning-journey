/**
 * src/intake/loanSchedule.ts: a loan's payments by calendar year, and the problems only its walk can see (gap 4's plan,
 * `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`, U5, R6, R7, KTD7).
 *
 * ONE WALK, ONE HOME. The engine's yearly charge (U6, which deflates it by the one price index, KTD3), the loan drawer's
 * payoff read-back and early-payoff lump (U7), Net Worth's last-payment year, and the money picture's payoff events
 * (U12) all read this module's output, so no two screens can disagree about when a loan ends or what it costs.
 *
 * THE WALK (KTD7). Month by month from the month the balance was read: each month adds a twelfth of the yearly rate to
 * the balance and takes the payment (or what is left, when that is less). A balance left after a scheduled payment that
 * is under 1% of the payment is paid with that payment, so a payment rounded to the cent never makes a stray last month
 * (the textbook $300,000 at 6% for 30 years leaves $1.58 after its 360th $1,798.65). No rounding to the cent inside the
 * walk, so it agrees with the closed form B(1 + i)^n − P((1 + i)^n − 1)/i. A 0% loan needs no path of its own: the walk
 * never divides by the rate.
 *
 * WHAT A YEAR CHARGES (KTD7, the full-year convention every budget line follows). Every plan year from the first
 * through the year before the payoff charges 12 payments, including the months of the read year before the read month
 * and any plan year before the read year (both harsh: they charge months the household may already have paid). The
 * natural payoff year charges the walk's own payments that year (the months still owed, the leftover included). With an
 * early payoff year, that year charges the balance the walk holds at its start, at once, and no payments, and nothing is
 * charged after it. A payoff past the plan's last year charges every year to the last. A payment that never pays the
 * balance off (at or below the first month's interest), or that pays it off only after a century of payments, charges
 * 12 payments every year and leaves the rest unpaid: the drawer refuses both before Save ({@link loanProblems}), the
 * second unless an early payoff year inside the century ends it (that year's lump is the walk's exact balance); the
 * codec never runs this walk (KTD9), so only a hand-made record reaches the walk with one.
 *
 * DOLLARS. Everything here is in the loan's own fixed dollars (a payment never changes in dollars, R7). Deflating to the
 * engine's real dollars is U6's job, never this module's.
 */
import type { LoanRecord } from '@shared/model'

/** How far the walk goes before it calls a balance never paid off: a century of monthly payments, far past any plan's
 *  last year. A payment just above the first month's interest can take longer than that (or a small one at 0%); the
 *  drawer refuses such a loan unless an early payoff year inside the century ends it ({@link loanProblems}), and a
 *  hand-made one is read as outliving the plan, its payments charged to the plan's last year. */
const MAX_MONTHS = 1_200

/** The walk's reach in whole years, as the drawer's refusal says it. */
export const LOAN_WALK_YEARS = MAX_MONTHS / 12

/** A balance left after a scheduled payment below this share of the payment is paid with that payment (KTD7). */
const LEFTOVER_SHARE = 0.01

/** A calendar month: the year, and the month 1 (January) to 12. */
export interface LoanMonth {
  readonly year: number
  readonly month: number
}

/** One loan's schedule over a plan's calendar years. */
export interface LoanSchedule {
  /** The dollars charged in each calendar year from the plan's first year through its last, in the loan's fixed dollars:
   *  index 0 is the first year. 0 in a year nothing is owed. */
  readonly byYear: readonly number[]
  /** What is still owed at the end of each of the same calendar years, in the loan's fixed dollars: 0 from the year of its
   *  last charge on. `null` where the walk holds no balance: a year before the balance was read, or past its century. */
  readonly endBalanceByYear: readonly (number | null)[]
  /** The month of the walk's last payment, on the payments alone (the early payoff year aside): what the drawer's
   *  read-back names ("paid off in December 2055"). `null` when the balance outlives a century of payments. */
  readonly naturalPayoff: LoanMonth | null
  /** The early payoff year's lump: the balance the walk holds at that year's start (never below 0). Present only when
   *  the loan carries `payoffYear` at or before its natural payoff. */
  readonly payoffLump?: number
  /** The calendar year of the loan's last charge: the early payoff year, else the natural payoff's year. `null` when
   *  the payments never end (the balance outlives a century of them). */
  readonly lastChargeYear: number | null
}

/** What the walk finds, independent of any plan's years. */
interface Walk {
  /** The walk's payments by calendar year (the read year onward). */
  readonly paid: ReadonlyMap<number, number>
  /** The balance the walk holds at the start of each calendar year it enters after the read year, before January's
   *  payment; the read year's own start holds the read balance. Years after the payoff are absent (0). */
  readonly balanceAtStart: ReadonlyMap<number, number>
  readonly naturalPayoff: LoanMonth | null
}

function walk(loan: LoanRecord): Walk {
  const rate = loan.interestRate / 12
  const payment = loan.monthlyPayment
  const paid = new Map<number, number>()
  const balanceAtStart = new Map<number, number>([[loan.balanceYear, loan.balance]])
  let balance = loan.balance
  let year = loan.balanceYear
  let month = loan.balanceMonth
  for (let step = 0; step < MAX_MONTHS; step++) {
    const due = balance * (1 + rate)
    let pay = Math.min(payment, due)
    balance = due - pay
    if (balance > 0 && balance < LEFTOVER_SHARE * payment) {
      pay += balance
      balance = 0
    }
    paid.set(year, (paid.get(year) ?? 0) + pay)
    if (balance <= 0) return { paid, balanceAtStart, naturalPayoff: { year, month } }
    month += 1
    if (month > 12) {
      month = 1
      year += 1
      balanceAtStart.set(year, balance)
    }
  }
  return { paid, balanceAtStart, naturalPayoff: null }
}

/**
 * A loan's charges over a plan's calendar years, `firstYear` through `lastYear` inclusive (KTD7; the module header's
 * rules). An empty list when `lastYear` is before `firstYear`.
 */
export function loanSchedule(loan: LoanRecord, firstYear: number, lastYear: number): LoanSchedule {
  const w = walk(loan)
  const yearly = 12 * loan.monthlyPayment
  const naturalYear = w.naturalPayoff?.year ?? null
  // An early payoff year past the natural payoff is the drawer's refusal (`loanProblems`); here the payments alone run.
  const early = loan.payoffYear !== undefined && (naturalYear === null || loan.payoffYear <= naturalYear) ? loan.payoffYear : undefined
  const payoffLump = early === undefined ? undefined : Math.max(0, w.balanceAtStart.get(early) ?? 0)
  const last = early ?? naturalYear
  const byYear: number[] = []
  const endBalanceByYear: (number | null)[] = []
  for (let y = firstYear; y <= lastYear; y++) {
    // A year ends on the balance the next one starts with, December's payment made.
    endBalanceByYear.push(y < loan.balanceYear ? null : last !== null && y >= last ? 0 : (w.balanceAtStart.get(y + 1) ?? null))
    if (early !== undefined) {
      byYear.push(y < early ? yearly : y === early ? payoffLump! : 0)
    } else if (naturalYear === null || y < naturalYear) {
      byYear.push(yearly)
    } else {
      byYear.push(y === naturalYear ? (w.paid.get(y) ?? 0) : 0)
    }
  }
  return {
    byYear,
    endBalanceByYear,
    naturalPayoff: w.naturalPayoff,
    ...(payoffLump !== undefined ? { payoffLump } : {}),
    lastChargeYear: last,
  }
}

/** A problem only the walk can see, which the loan drawer refuses before Save (KTD7). */
export type LoanProblem =
  /** The payment is at or below the first month's interest, so the balance never falls. */
  | { readonly kind: 'never-paid-off'; readonly firstMonthInterest: number }
  /** The payment beats the first month's interest but the walk finds no payoff within its century (`naturalPayoff`
   *  null) and no early payoff year inside the century ends it: $1,502 a month on $300,000 at 6%, or $200 a month on
   *  $300,000 at 0%. Its own kind, since "the first month's interest alone is $X" is false there (b9-56, the loan half's
   *  review). With an early payoff year the walk holds a balance for (round 2), the loan has an exact lump and saves. */
  | { readonly kind: 'outlives-walk'; readonly years: number }
  /** The early payoff year comes after the payments alone would have paid the loan off. */
  | { readonly kind: 'payoff-after-natural'; readonly naturalPayoff: LoanMonth }

/** The plan's loans as a sentence that quotes the household's spending names them (gap 4's U13, R12): the spending
 *  figure never holds a loan (KTD8, KTD10), so every such sentence says the loan payments come on top of it, through the
 *  last year any of them charges. */
export interface LoansBesideSpending {
  /** The latest last-charge year among them (the walk's own, an early payoff year included); `null` when one never ends
   *  (the drawer refuses that payment, so only a hand-made record reaches it). */
  readonly lastYear: number | null
}

/** Null without a loan. */
export function loansBesideSpending(loans: readonly LoanRecord[] | undefined): LoansBesideSpending | null {
  if (loans === undefined || loans.length === 0) return null
  let lastYear: number | null = Number.NEGATIVE_INFINITY
  for (const loan of loans) {
    const end = loanSchedule(loan, loan.balanceYear, loan.balanceYear).lastChargeYear
    lastYear = end === null || lastYear === null ? null : Math.max(lastYear, end)
  }
  return { lastYear }
}

/** The problems a loan's walk finds: empty when the drawer may save it. */
export function loanProblems(loan: LoanRecord): readonly LoanProblem[] {
  const firstMonthInterest = loan.balance * (loan.interestRate / 12)
  if (loan.monthlyPayment <= firstMonthInterest) return [{ kind: 'never-paid-off', firstMonthInterest }]
  const { naturalPayoff, balanceAtStart } = walk(loan)
  if (naturalPayoff === null) {
    return loan.payoffYear === undefined || !balanceAtStart.has(loan.payoffYear) ? [{ kind: 'outlives-walk', years: LOAN_WALK_YEARS }] : []
  }
  if (loan.payoffYear !== undefined && loan.payoffYear > naturalPayoff.year) {
    return [{ kind: 'payoff-after-natural', naturalPayoff }]
  }
  return []
}
