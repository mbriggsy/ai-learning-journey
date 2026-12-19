/**
 * "Is this ranked id the household's plan today?" — ONE home, read by the solve (the no-conversion comparator's
 * `isPlanToday` and `ranksAboveToday`, `solve.ts`) and by the Tax Strategies list (`strategiesView.ts`'s rows and its
 * count of the rest). A leaf with type-only imports, so the UI layer can call it without pulling the solver in.
 *
 * THE BASELINE'S TWIN. For a household with no conversion on a searched order, the roster holds its plan twice: the
 * injected baseline (`baseline:<policy>:0`) and the grid's (or the conventional) conversion-0 point for the same order
 * (`sameDecumulationPlan`'s note in `candidates.ts`). They score identically, so the twin is the same plan as the plan
 * today, never "another strategy". The id (`solverCandidateId`: `<arm>:<policy>:<amount>`) carries all a twin needs: the
 * same policy and amount 0 on a baseline with no conversion. (A grid plan starting after year 0 reads `<amount>@<start>`,
 * never a number, and it converts, so it is never a twin.) A `custom` baseline has no twin (only the injected baseline
 * carries a custom order), and a baseline that converts is a point of its own (the grid has no reason to hold its amount
 * on its years), so for those only the baseline's own id matches.
 */
import type { DrawdownPolicy } from '@shared/model'

/** The fields of the plan today the test reads (a `SolveArm` or a candidate evaluation's id + candidate both fit). */
export interface PlanTodayAnchor {
  readonly id: string
  readonly policy: DrawdownPolicy
  /** `null` = the plan today converts nothing. */
  readonly conversion: object | null
}

export function isBaselinePlan(id: string, baseline: PlanTodayAnchor): boolean {
  if (id === baseline.id) return true
  if (baseline.conversion !== null || baseline.policy === 'custom') return false
  const [arm, policy, amount, ...rest] = id.split(':')
  return rest.length === 0 && arm !== 'baseline' && policy === baseline.policy && amount !== undefined && amount !== '' && Number(amount) === 0
}
