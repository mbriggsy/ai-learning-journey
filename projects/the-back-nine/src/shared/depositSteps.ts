/**
 * src/shared/depositSteps.ts: what goes into an account in one calendar year (schema version 45, lane savesteps). The ONE reader
 * of an account's deposits by year: today's three figures, until a dated change ({@link DepositStep}) takes over with its own.
 * A step's figures are whole, so nothing is ever added to the figures before it, and a step that says no employer figure means
 * none from its year.
 */
import type { AccountKind, DepositStep, EnteredAccount } from './model'

export type EmployerDepositField = 'employerMatchAnnual' | 'hsaEmployerAnnual'
/** The employer's figure each kind of account carries, if any: a match at work, or a deposit into an HSA. Exhaustive, so a new
 *  kind fails to compile here until it is decided. */
export const EMPLOYER_DEPOSIT_FIELD: Readonly<Record<AccountKind, EmployerDepositField | null>> = {
  '401k': 'employerMatchAnnual',
  '403b': 'employerMatchAnnual',
  'roth-401k': 'employerMatchAnnual',
  'traditional-ira': null,
  'roth-ira': null,
  brokerage: null,
  hsa: 'hsaEmployerAnnual',
  'inherited-ira': null,
}

/** The kinds whose deposit a tax return may or may not deduct, so the drawer asks (schema version 50): a traditional IRA's. A
 *  pre-tax deposit at work is out of the wages themselves (26 U.S.C. §402(e)(3)), whatever the income. Exhaustive, as above. */
const DEPOSIT_DEDUCTED_ASKED: Readonly<Record<AccountKind, boolean>> = {
  '401k': false,
  '403b': false,
  'roth-401k': false,
  'traditional-ira': true,
  'roth-ira': false,
  brokerage: false,
  hsa: false,
  'inherited-ira': false,
}
export const asksDepositDeducted = (kind: AccountKind): boolean => DEPOSIT_DEDUCTED_ASKED[kind]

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
