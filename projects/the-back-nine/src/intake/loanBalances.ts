/**
 * src/intake/loanBalances.ts: what each loan still owes at the end of each plan year, in today's dollars, for Cash Flows'
 * Loan balances table. Display only: no run reads it. The balances are the one walk's (`loanSchedule.ts`), divided by the
 * price index the loan's payments are divided by (`intakeMap.ts`' `loanPaymentsRealFor`, on a run with no price stress), so
 * a balance and a payment printed for one year are in the same dollars.
 */
import type { LoanRecord } from '@shared/model'
import { loanSchedule } from './loanSchedule'
import { nominalDeflator } from './priceFrame'

export interface LoanBalances {
  readonly id: string
  readonly name: string
  /** By sim year `t`; `null` where the loan's walk holds no balance (a year before the balance was entered). */
  readonly endByT: readonly (number | null)[]
}

/** Each loan's year-end balances for sim years 0 .. `years` − 1, in the entered order. */
export function loanBalancesReal(loans: readonly LoanRecord[], startCalendarYear: number, years: number): LoanBalances[] {
  return loans.map((loan) => ({
    id: loan.id,
    name: loan.name,
    endByT: loanSchedule(loan, startCalendarYear, startCalendarYear + years - 1).endBalanceByYear.map((b, t) => (b === null ? null : b / nominalDeflator(startCalendarYear, t, 0))),
  }))
}
