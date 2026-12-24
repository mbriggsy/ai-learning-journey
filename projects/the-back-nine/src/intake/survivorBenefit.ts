/**
 * src/intake/survivorBenefit.ts: the benefit the one of a couple who is left gets on the record of the one who passed, as the
 * pages say it: when B9 starts to count it and what it pays a year. Every figure is the engine's own year (`lateSpouseYear` on
 * the pair `withLateSpouse` builds from the run's params), so the page and the run can't disagree. Null on any other plan, while
 * a fact of the record is still owed, and where the record pays nothing.
 */
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import { personOffsetsFor } from '@engine/simulate'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildDateInput, buildSpineParams, isDateRoute } from './intakeMap'

export interface SurvivorBenefit {
  /** The first calendar year the plan counts it in, and the age of the one left in it. */
  readonly year: number
  readonly age: number
  /** A full year of it in today's dollars, the plan's own Social Security cut in, before anything held back for pay. */
  readonly yearlyReal: number
  /** It starts inside the plan. False: it had started before the plan's first year. */
  readonly ahead: boolean
  /** It waits for the January after a passing in the plan's own first year. */
  readonly waitsForJanuary: boolean
  /** In some year of the plan it is more than their own benefit, so it is what Social Security pays. */
  readonly larger: boolean
}

/** `claimAge`: another age for their own benefit (a choice on the Social Security page); absent, the plan's. */
export function survivorBenefitOf(d: ScenarioDraft, claimAge?: number): SurvivorBenefit | null {
  if (d.forOne === undefined) return null
  const params = isDateRoute(d) ? (buildDateInput(d)?.params ?? null) : buildSpineParams(d)
  const late = params?.lateSpouse
  const typed = params?.people[0]
  if (params == null || late === undefined || typed === undefined) return null
  const left = claimAge === undefined ? typed : { ...typed, socialSecurityClaimAge: claimAge }
  const horizon = params.maxHorizonYears
  const pair = withLateSpouse(params, { people: [left], offsets: personOffsetsFor([left]).offsets, deathOffsets: [horizon] })
  let first: { readonly t: number; readonly yearlyReal: number } | null = null
  let larger = false
  for (let t = 0; t < horizon; t++) {
    const y = lateSpouseYear(t, pair).survivorYear
    if (y === undefined || !y.survivorEligible || !(y.survivorStream > 0)) continue
    first ??= { t, yearlyReal: y.survivorStream }
    larger ||= y.winner === 'survivor'
  }
  if (first === null) return null
  // The year it began: the January after the passing or the year of the first age, whichever is later; at a named age, that age's.
  const byAge = left.birthYear + (late.survivorStartAge ?? 60)
  const began = late.survivorStartAge === undefined ? Math.max(late.passedYear + 1, byAge) : byAge
  return {
    year: d.startCalendarYear + first.t,
    age: left.currentAge + first.t,
    yearlyReal: first.yearlyReal,
    ahead: first.t > 0 || began >= d.startCalendarYear,
    waitsForJanuary: late.passedYear === d.startCalendarYear && first.t === 1,
    larger,
  }
}
