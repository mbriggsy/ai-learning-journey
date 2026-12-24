/**
 * src/intake/loanBalances.ts: what each loan still owes at the end of each plan year, in today's dollars, for Cash Flows'
 * Loan balances table. Display only: no run reads it. The balances are the one walk's (`loanSchedule.ts`), divided by the
 * price index the loan's payments are divided by (`intakeMap.ts`' `loanPaymentsRealFor`, on a run with no price stress), so
 * a balance and a payment printed for one year are in the same dollars.
 */
import type { LoanRecord } from '@shared/model'
import { loanSchedule, type LoanMonth } from './loanSchedule'
import type { PriceShift } from '@engine/priceIndex'
import { nominalDeflator } from './priceFrame'

export interface LoanBalances {
  readonly id: string
  readonly name: string
  /** By sim year `t`; `null` where the loan's walk holds no balance (a year before the balance was entered). */
  readonly endByT: readonly (number | null)[]
}

/** Each loan's year-end balances for sim years 0 .. `years` − 1, in the entered order, in `frame`: the plan's own prices. */
export function loanBalancesReal(loans: readonly LoanRecord[], startCalendarYear: number, years: number, frame: PriceShift): LoanBalances[] {
  return loans.map((loan) => ({
    id: loan.id,
    name: loan.name,
    endByT: loanSchedule(loan, startCalendarYear, startCalendarYear + years - 1).endBalanceByYear.map((b, t) => (b === null ? null : b / nominalDeflator(startCalendarYear, t, frame))),
  }))
}

const monthCount = (m: LoanMonth): number => 12 * m.year + m.month

/** Whether a loan is owed now: one that starts later is borrowed a month before its first payment (the walk's own step). */
export const loanOwedNow = (loan: LoanRecord, now: LoanMonth): boolean =>
  loan.startsThen !== true || monthCount(now) >= monthCount({ year: loan.balanceYear, month: loan.balanceMonth }) - 1
