/**
 * src/intake/laterStop.ts: the two answers of the separate-stops build (`docs/plans/features/separate-stops-build-spec.md`,
 * U4) as the runs read them: who keeps working after the first stop, and the 59½ rule.
 *
 * The later stop is asked, shown and run only while BOTH people work: with one worker there is no first stop to work past.
 * A move to retired clears the saved answer (`familyFields.ts`), and this is the one read that decides whether it runs.
 */
import type { LaterStop } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

export const bothWork = (d: Pick<ScenarioDraft, 'people'>): boolean => d.people.every((p) => p.workStatus === 'working')

/** The later stop this plan runs with, or undefined: they stop in the same year. How its pay is shown (`payPeriod`) is the
 *  card's alone, so it never reaches a run. */
export function laterStopFor(d: Pick<ScenarioDraft, 'people' | 'laterStop'>): LaterStop | undefined {
  if (d.laterStop === undefined || !bothWork(d)) return undefined
  if (d.laterStop.payPeriod === undefined) return d.laterStop
  const { payPeriod: _shown, ...run } = d.laterStop
  return run
}

/** The plan with the question of a later stop not answered: neither a later stop nor "neither of us" (`stopTogether`). */
export function withoutLaterStop(d: ScenarioDraft): ScenarioDraft {
  if (d.laterStop === undefined && d.stopTogether === undefined) return d
  const { laterStop: _gone, stopTogether: _answer, ...rest } = d
  return rest
}

/** The calendar year the 59½ rule opens this person's accounts: the year they turn 60, the run's own line (a whole age under
 *  59½ is held, `retirementHeldAt` in `src/engine/taxOverlay.ts`). Undefined once they are past it, or with no age known. */
export function retirementOpensIn(d: Pick<ScenarioDraft, 'people' | 'startCalendarYear'>, i: 0 | 1): number | undefined {
  const age = d.people[i].currentAge
  return age === undefined || age >= 60 ? undefined : d.startCalendarYear + 60 - age
}

/** Someone's accounts are still under the rule's age line (the year they turn 60), or an age isn't known yet. */
export const anyUnder60 = (d: Pick<ScenarioDraft, 'people'>): boolean => d.people.some((p) => p.currentAge === undefined || p.currentAge < 60)
