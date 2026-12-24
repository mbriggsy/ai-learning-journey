/**
 * The birth month's one home for Social Security: which month a claim is first owed, which month its first check comes,
 * and how many checks a year holds. Every place that works out a benefit year reads it (`benefitYear.ts`, the earnings
 * test, the working-year picture, the Roth solver, the screens), so no two can count a claim year differently.
 *
 * THE LAW. A benefit is owed from the month a person reaches the claim age (20 CFR 404.311), but at 62 only from the
 * month AFTER the birthday month: 62 must be held "throughout" the month. Each month is paid in the month after it (62 FR
 * 6114), and cash and tax both follow the check (26 U.S.C. 86(d)(5)). So a claim year at 63 or later holds 11 checks for a
 * January birthday, 6 for June and none for December; at 62, one fewer, and a December birthday at 62 is short in the next
 * year too (its first check comes in February).
 *
 * THE FRAME. Months are counted from January of sim year 0 (month 0), so sim year t is months 12t to 12t + 11. The claim
 * year is the engine's own, `socialSecurityClaimAge - currentAge`.
 *
 * A BLANK MONTH keeps the whole-year reading: twelve checks from January of the claim year. A birthday on the 1st (or, at
 * 62, the 2nd) gains one check, once, by law; the day is never asked. PURE.
 */
const MONTHS = 12
/** The first claim age: a benefit is owed only for a month held at 62 all the way through. */
const FIRST_CLAIM_AGE = 62

/** Throws unless `birthMonth` is a whole number, 1 (January) to 12 (December). */
export function assertBirthMonth(birthMonth: number): void {
  if (!Number.isInteger(birthMonth) || birthMonth < 1 || birthMonth > MONTHS) {
    throw new Error(`[birthMonth] a birth month is a whole number from 1 to 12 (got ${birthMonth})`)
  }
}

/** The first month a claim is owed, counted from January of the claim year (12 is the next January). */
export function firstMonthOwed(claimAge: number, birthMonth: number): number {
  assertBirthMonth(birthMonth)
  return claimAge <= FIRST_CLAIM_AGE ? birthMonth : birthMonth - 1
}

/** Months past the claim birthday at the first month owed: 1 for a claim at 62 with the month known, else 0. The early-claim
 *  reduction counts from the first month owed (20 CFR 404.410), so that claim is one month less early. */
export const monthsPastClaimAge = (claimAge: number, birthMonth: number | undefined): number =>
  birthMonth !== undefined && claimAge <= FIRST_CLAIM_AGE ? 1 : 0

/** When a benefit starts, in months from January of sim year 0. */
export interface ClaimStart {
  /** The first month it is owed for. */
  readonly owed: number
  /** The month its first check comes: the one after `owed`, or `owed` itself where the birth month is blank. */
  readonly check: number
}

/** A claim's start: `claimOffset` is its claim year as a sim year. */
export function claimStart(claimOffset: number, claimAge: number, birthMonth: number | undefined): ClaimStart {
  const january = MONTHS * claimOffset
  if (birthMonth === undefined) return { owed: january, check: january }
  const owed = january + firstMonthOwed(claimAge, birthMonth)
  return { owed, check: owed + 1 }
}

/** The start of a benefit that needs both claims (a spousal part): the later of the two. */
export const laterStart = (a: ClaimStart, b: ClaimStart): ClaimStart => ({
  owed: Math.max(a.owed, b.owed),
  check: Math.max(a.check, b.check),
})

/** How many checks of a benefit come in sim year `t`, 0 to 12. */
export const checksInYear = (start: ClaimStart, t: number): number => Math.min(MONTHS, Math.max(0, MONTHS * (t + 1) - start.check))

/** The first sim year with a check, and the first with all twelve. */
export const firstCheckYear = (start: ClaimStart): number => Math.floor(start.check / MONTHS)
export const firstFullYear = (start: ClaimStart): number => Math.ceil(start.check / MONTHS)

/** What a yearly benefit pays in a year with `checks` of its twelve. A yearly benefit is twelve whole monthly cents. */
export const paidForChecks = (annual: number, checks: number): number =>
  checks === MONTHS ? annual : checks === 0 ? 0 : ((Math.round(annual * 100) / MONTHS) * checks) / 100
