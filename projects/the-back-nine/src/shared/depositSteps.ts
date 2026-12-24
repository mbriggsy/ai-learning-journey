/**
 * src/shared/depositSteps.ts: what goes into an account in one calendar year (schema version 45, lane savesteps). The ONE reader
 * of an account's deposits by year: today's three figures, until a dated change ({@link DepositStep}) takes over with its own.
 * A step's figures are whole, so nothing is ever added to the figures before it, and a step that says no employer figure means
 * none from its year.
 */
import type { DepositStep, EnteredAccount } from './model'

/** An account's three deposit figures in one year, each exactly as stored (`undefined`: none entered). */
export interface YearDeposits {
  readonly annualContribution: number | undefined
  readonly employerMatchAnnual: number | undefined
  readonly hsaEmployerAnnual: number | undefined
}

type Depositing = Pick<EnteredAccount, 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual' | 'depositSteps'>

/** The dated change in force in `calendarYear`: the last one whose year has come, or `undefined` while today's figures hold. */
export const depositStepIn = (a: Pick<EnteredAccount, 'depositSteps'>, calendarYear: number): DepositStep | undefined =>
  a.depositSteps?.findLast((s) => s.fromYear <= calendarYear)

/** What goes into the account in `calendarYear`. Whether its owner still works is the caller's to know. */
export function depositsInYear(a: Depositing, calendarYear: number): YearDeposits {
  const from = depositStepIn(a, calendarYear) ?? a
  return { annualContribution: from.annualContribution, employerMatchAnnual: from.employerMatchAnnual, hsaEmployerAnnual: from.hsaEmployerAnnual }
}

/** Whether any of the three figures is above $0. */
export const anyDollar = (d: Pick<EnteredAccount, 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual'>): boolean =>
  (d.annualContribution ?? 0) > 0 || (d.employerMatchAnnual ?? 0) > 0 || (d.hsaEmployerAnnual ?? 0) > 0

/** Whether anything goes into the account, today or from a later year. */
export const everDeposits = (a: Depositing): boolean => anyDollar(a) || (a.depositSteps ?? []).some(anyDollar)

/** Whether the owner's own money goes in, today or from a later year. */
export const everOwnDeposit = (a: Pick<EnteredAccount, 'annualContribution' | 'depositSteps'>): boolean =>
  (a.annualContribution ?? 0) > 0 || (a.depositSteps ?? []).some((s) => s.annualContribution > 0)

/** The account as of a later first year: the last change already reached becomes today's figures, and the ones passed go. The
 *  SAME account where none is reached. */
export function depositsAsOfYear<A extends EnteredAccount>(a: A, year: number): A {
  const reached = depositStepIn(a, year)
  if (reached === undefined) return a
  const { annualContribution: _own, employerMatchAnnual: _match, hsaEmployerAnnual: _hsa, depositSteps, ...rest } = a
  const { fromYear: _year, ...figures } = reached
  const later = depositSteps!.filter((s) => s.fromYear > year)
  return { ...rest, ...figures, ...(later.length > 0 ? { depositSteps: later } : {}) } as unknown as A
}
