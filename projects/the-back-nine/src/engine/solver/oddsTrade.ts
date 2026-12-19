/**
 * `oddsTrade.ts` — what the quarter-point rule gave up, and what it bought (the finish plan's step 7; D1, Briggsy's ruling
 * of 2026-12-18: for a household still working, the pick is the best plan for the goal among those whose odds are within a
 * quarter of a point of the best).
 *
 * The pick can therefore hold lower odds than another plan searched, so a page that shows it owes the reader both counts.
 * Every figure here is read on the SECOND set of futures (seed B), as every displayed arm is, never on the set that chose
 * the pick. The counts are raw futures: the X of 10 rounds every pair this rule can produce to one number.
 *
 * `middleReal` is the middle future's own figure (the median), never the average the search ranks on: the richest futures
 * pull the average of a lifetime's taxes far above the middle, and the two can even disagree about which plan costs less.
 */
import { NEVER_DEPLETED, type DrawdownOrderKey, type DrawdownPolicy, type RothConversionPlan } from '@shared/model'
import { median } from '../median'
import { tier2, type OracleGoal } from '../validation/evaluate'
import { afterTaxBequestPerPath, lifetimeAllInCostPerPath } from './objectiveHeadline'
import type { CandidateEvaluation } from './search'

/** One plan as the trade shows it. */
export interface OddsTradePlan {
  readonly id: string
  readonly policy: DrawdownPolicy
  readonly conversion: RothConversionPlan | null
  readonly drawdownOrder?: readonly DrawdownOrderKey[]
  /** How many of {@link OddsTrade.futures} the money lasts in. */
  readonly lasting: number
  /** The middle future's figure under the goal, in today's dollars: lifetime tax, health premiums and Medicare (pay less
   *  tax), or what is left after the heirs' tax (leave more). */
  readonly middleReal: number
}

export interface OddsTrade {
  /** How many futures each count is out of. */
  readonly futures: number
  readonly pick: OddsTradePlan
  /** ABSENT only where the roster held no second plan. */
  readonly runnerUp?: OddsTradePlan
  /** The household's own plan. */
  readonly today: OddsTradePlan
  /** The plan that ranked first on odds alone (the deciding set's highest, the better goal figure on a tie): what the rule
   *  gave up. The pick itself where nothing was given up. */
  readonly bestOdds: OddsTradePlan
}

function planOf(e: CandidateEvaluation, goal: OracleGoal, heirBracket: number | undefined): OddsTradePlan {
  if (e.b.kind !== 'scored') throw new Error(`[oddsTrade] ${e.id} has no second-set reading — a plan shown must have run`)
  const dist = e.b.distribution
  if (goal === 'leave-more' && heirBracket === undefined) throw new Error('[oddsTrade] leave-more needs the heir bracket it was ranked at')
  const perFuture = goal === 'leave-more' ? afterTaxBequestPerPath(dist, heirBracket!) : lifetimeAllInCostPerPath(dist)
  if (perFuture === undefined) throw new Error(`[oddsTrade] ${e.id} carried no tax surfaces — refusing a middle figure of nothing`)
  const c = e.candidate
  return {
    id: e.id,
    policy: c.policy,
    conversion: c.conversion,
    ...(c.drawdownOrder !== undefined ? { drawdownOrder: c.drawdownOrder } : {}),
    lasting: dist.depletionYears.filter((y) => y === NEVER_DEPLETED).length,
    middleReal: median([...perFuture].sort((a, b) => a - b)),
  }
}

/** The evaluation that ranks first on the deciding set's odds alone, ties to the better goal figure, then list order. */
export function bestOddsEvaluation(evaluations: readonly CandidateEvaluation[], goal: OracleGoal): CandidateEvaluation | undefined {
  let best: CandidateEvaluation | undefined
  for (const e of evaluations) {
    if (e.a.kind !== 'scored' || e.b.kind !== 'scored') continue
    if (best === undefined || best.a.kind !== 'scored') {
      best = e
      continue
    }
    const gap = e.a.score.survival - best.a.score.survival
    if (gap > 0 || (gap === 0 && tier2(e.a.score, goal) < tier2(best.a.score, goal))) best = e
  }
  return best
}

export function oddsTradeFor(input: {
  readonly evaluations: readonly CandidateEvaluation[]
  readonly goal: OracleGoal
  readonly heirBracket: number | undefined
  readonly pick: CandidateEvaluation
  readonly runnerUp: CandidateEvaluation | undefined
  readonly today: CandidateEvaluation
}): OddsTrade {
  const { evaluations, goal, heirBracket, pick, runnerUp, today } = input
  if (pick.b.kind !== 'scored') throw new Error('[oddsTrade] the pick has no second-set reading')
  const read = (e: CandidateEvaluation) => planOf(e, goal, heirBracket)
  return {
    futures: pick.b.distribution.depletionYears.length,
    pick: read(pick),
    ...(runnerUp !== undefined && runnerUp.b.kind === 'scored' ? { runnerUp: read(runnerUp) } : {}),
    today: read(today),
    bestOdds: read(bestOddsEvaluation(evaluations, goal) ?? pick),
  }
}
