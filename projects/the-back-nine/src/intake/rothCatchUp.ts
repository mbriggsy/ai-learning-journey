/**
 * src/intake/rothCatchUp.ts: the part of a person's pre-tax deposits at work that the law makes Roth. Words only: B9 never moves a
 * deposit by itself, and no run reads this.
 *
 * THE LAW (26 U.S.C. §414(v)(7)(A), from 2026): someone whose Social Security wages from the employer were over a line LAST year
 * makes every catch-up deposit of this year as Roth. The line is printed with each year's deposit limits
 * (`EmployerPlanLimits.rothCatchUpPayOver`). B9 asks no last year's pay and no employer, so it reads the pay entered as both, and
 * the words say "if". Premiums taken from pay before tax are not those wages, so they come off first.
 *
 * ONE YEAR ALONE: the plan's first, and only where B9 holds that year's own printed figures. Before or after them the pay line and the
 * limits are another year's, so nothing is said. A dated deposit change gets no line of its own.
 *
 * NEVER MORE THAN THE LAW ASKS: a deposit past the whole limit (one a move to a new year or a new age left behind) holds more over the
 * base limit than a catch-up can be. What is past the catch-up can't go in at all, as Roth or not.
 */
import { catchUpForAge, contributionLimitsFor } from '@engine/constants/contributions'
import type { ScenarioDraft } from '@store/memoryModel'
import { KIND_TO_BUCKET } from './intakeMap'
import { depositCeilingOf, overLegalLimit } from './sanity'
import type { AccountKind } from '@shared/model'
import { pretaxPremiumsOf } from './workingYearQuote'

export interface RothCatchUp {
  /** The dollars that must be Roth: what is over the base limit, up to this person's catch-up and less the Roth already in it. */
  readonly part: number
  /** The pay line, in dollars a year, of the year before {@link year}. */
  readonly payOver: number
  /** The plan's first year, whose law this is. */
  readonly year: number
  /** The most that can go in before tax once the catch-up is Roth: the base limit. */
  readonly base: number
  /** How far the pre-tax deposits are over {@link base}: a deposit lowered by this lands on it. */
  readonly over: number
  /** The person already has a Roth 401(k) in the plan. */
  readonly holdsRoth: boolean
  /** The two forms can take the steps and leave the plan as he means it. Not beside a dated change to a deposit at work: a new Roth
   *  deposit runs on through the later years too, on top of the change, so it can pass that year's limit or save more than he said. */
  readonly steps: boolean
}

/** A deposit at work that goes in before tax. */
export const isPretaxAtWork = (kind: AccountKind): boolean => depositCeilingOf(kind) === 'employerPlan' && KIND_TO_BUCKET[kind] === 'pretax'

/** What of this person's pre-tax deposits at work must be Roth in the plan's first year; null where nothing must. */
export function rothCatchUpOf(d: ScenarioDraft, ownerIndex: number): RothCatchUp | null {
  const owner = d.people[ownerIndex]
  if (owner?.workStatus !== 'working' || owner.currentAge === undefined || owner.earnedIncomeReal === undefined) return null
  const limits = contributionLimitsFor(d.startCalendarYear)
  if (limits.year !== d.startCalendarYear) return null
  // `currentAge` is the age reached in the plan's first year, the one the law reads.
  if (!Number.isInteger(owner.currentAge) || owner.currentAge < 0 || owner.currentAge > 120) return null
  const { electiveDeferral: base, rothCatchUpPayOver: payOver } = limits.employerPlan.value
  if (owner.earnedIncomeReal - (pretaxPremiumsOf(d)[ownerIndex] ?? 0) <= payOver) return null
  const own = d.enteredAccounts.filter((a) => a.ownerIndex === ownerIndex && depositCeilingOf(a.kind) === 'employerPlan')
  const goesIn = (pretax: boolean): number => own.filter((a) => isPretaxAtWork(a.kind) === pretax).reduce((sum, a) => sum + (a.annualContribution ?? 0), 0)
  const over = goesIn(true) - base
  const part = Math.min(over, catchUpForAge(owner.currentAge, 'employerPlan', limits) - goesIn(false))
  // Cents over come from a year's limit typed by the month.
  if (!overLegalLimit(part, 0)) return null
  return { part, payOver, year: limits.year, base, over, holdsRoth: own.some((a) => !isPretaxAtWork(a.kind)), steps: own.every((a) => a.depositSteps === undefined) }
}
