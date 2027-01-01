/**
 * Health premiums taken from pay before tax, read for one year of one path (`AccumulationParams.pretaxPremiumByPerson`). They are
 * out of a worker's taxable pay (26 U.S.C. §§106, 125), payroll-tax wages (§3121(a)(5)(G)) and the wages Social Security's
 * earnings test counts (42 U.S.C. §§403(f)(5), 409(a)(4)(I)). One reader for all three, so they never disagree on a year.
 *
 * PURE: no clock, no draw. Imports nothing from the engine, so every engine module can read it.
 */
import type { PersonContributionStreams, SimulationParams } from '@shared/model'

/** What a path needs to read a year's premium; ABSENT where no worker entered one. */
export interface PretaxPremiumTerms {
  readonly byPerson: readonly (readonly number[])[]
  /** The share of the working year's cost, the premium inside it, that a year after a death charges. */
  readonly survivorShare: number
  /** The first year that charges retirement spending, and no month of the working year's cost, while someone still works: it
   *  holds the premiums whole. */
  readonly wholeFrom: number
}

export function pretaxPremiumTermsOf(params: SimulationParams): PretaxPremiumTerms | undefined {
  const acc = params.overlay?.accumulation
  const early = acc?.retirementSpending
  return acc?.pretaxPremiumByPerson === undefined
    ? undefined
    : { byPerson: acc.pretaxPremiumByPerson, survivorShare: params.survivorSpendingRatio, wholeFrom: early === undefined ? Infinity : early.fromYear + (early.monthsBefore === undefined ? 0 : 1) }
}

/** What a worker's own deposits take off their taxed pay in sim year `t`: every pre-tax dollar but a traditional IRA deposit he
 *  said he does not deduct (26 U.S.C. §219(g) limits it for someone with a plan at work and higher pay). */
export const deductedDepositsOf = (streams: PersonContributionStreams | undefined, t: number): number => {
  const pretax = streams?.pretax?.[t] ?? 0
  const kept = streams?.pretaxNotDeducted?.[t] ?? 0
  return kept > 0 ? Math.max(0, pretax - kept) : pretax
}

/** One worker's taxable pay: their pay less their own deducted deposits ({@link deductedDepositsOf}) and the premiums taken before tax
 *  (§125), never below 0. The year's tax, Medicare's surcharge income and the solver's year frame all read this one figure. */
export const taxablePayOf = (pay: number, ownDeductedDeposits: number, premium: number): number =>
  Math.max(0, premium > 0 ? pay - ownDeductedDeposits - premium : pay - ownDeductedDeposits)

/** Person `i`'s premium taken before tax in sim year `t`: in a year after a death the cost shrinks and the premium inside it with
 *  it, so pay is never spared more tax than the premium the year charges. The year before the plan reads the plan's first. */
export const pretaxPremiumInYear = (terms: PretaxPremiumTerms, i: number, t: number, allAlive: boolean): number =>
  (terms.byPerson[i]?.[Math.max(0, t)] ?? 0) * (allAlive || t >= terms.wholeFrom ? 1 : terms.survivorShare)
