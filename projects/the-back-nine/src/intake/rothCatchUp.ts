/**
 * src/intake/rothCatchUp.ts: the part of a person's pre-tax deposits at work that the law makes Roth. Words only: B9 never moves a
 * deposit by itself, and no run reads this.
 *
 * THE LAW (26 U.S.C. §414(v)(7)(A), from 2026): someone whose Social Security wages from the employer were over a line LAST year
 * makes every catch-up deposit of this year as Roth. The line is printed with each year's deposit limits
 * (`EmployerPlanLimits.rothCatchUpPayOver`). B9 asks no last year's pay and no employer, so it reads the pay entered as both, and
 * the words say so. Premiums taken from pay before tax are not those wages, so they come off first.
 *
 * THE PLAN'S FIRST YEAR ALONE: a dated deposit change gets no line of its own.
 */
import { catchUpForAge, contributionLimitsFor } from '@engine/constants/contributions'
import type { ScenarioDraft } from '@store/memoryModel'
import { KIND_TO_BUCKET } from './intakeMap'
import { depositCeilingOf, overLegalLimit } from './sanity'
import type { AccountKind } from '@shared/model'
import { pretaxPremiumsOf } from './workingYearQuote'

export interface RothCatchUp {
  /** The dollars over the base limit, the part that must be Roth. */
  readonly part: number
  /** The pay line, in dollars a year. */
  readonly payOver: number
  /** The person already has a Roth 401(k) in the plan. */
  readonly holdsRoth: boolean
}

/** A deposit at work that goes in before tax. */
export const isPretaxAtWork = (kind: AccountKind): boolean => depositCeilingOf(kind) === 'employerPlan' && KIND_TO_BUCKET[kind] === 'pretax'

/** What of this person's pre-tax deposits at work must be Roth in the plan's first year; null where nothing must. */
export function rothCatchUpOf(d: ScenarioDraft, ownerIndex: number): RothCatchUp | null {
  const owner = d.people[ownerIndex]
  if (owner?.workStatus !== 'working' || owner.currentAge === undefined || owner.earnedIncomeReal === undefined) return null
  const limits = contributionLimitsFor(d.startCalendarYear)
  // `currentAge` is the age reached in the plan's first year, the one the law reads.
  if (!Number.isInteger(owner.currentAge) || owner.currentAge < 0 || owner.currentAge > 120 || catchUpForAge(owner.currentAge, 'employerPlan', limits) === 0) return null
  const { electiveDeferral, rothCatchUpPayOver: payOver } = limits.employerPlan.value
  if (owner.earnedIncomeReal - (pretaxPremiumsOf(d)[ownerIndex] ?? 0) <= payOver) return null
  const own = d.enteredAccounts.filter((a) => a.ownerIndex === ownerIndex && depositCeilingOf(a.kind) === 'employerPlan')
  const pretax = own.filter((a) => isPretaxAtWork(a.kind)).reduce((sum, a) => sum + (a.annualContribution ?? 0), 0)
  if (!overLegalLimit(pretax, electiveDeferral)) return null
  return { part: pretax - electiveDeferral, payOver, holdsRoth: own.some((a) => !isPretaxAtWork(a.kind)) }
}
