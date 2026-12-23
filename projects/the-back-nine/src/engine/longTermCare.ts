/**
 * Long-term care (the build menu's Build 1, 2026-12-23): what a care need costs a person in the last years of that
 * person's life, RightCapital's fixed-years card. `SimulationParams.longTermCare` holds the contract.
 *
 * Two pure functions. Intake builds each person's cost by sim year once ({@link careCostSeries}); the year loop asks, per
 * timeline, what is due in a year ({@link careCostForYear}). Neither draws a random number, so paired futures stay
 * paired, and a run with no care cost calls neither.
 */
import { longTermCareTrend } from '@engine/constants'
import type { CareCostForPerson } from '@shared/model'

/**
 * One person's care cost by sim year, in today's dollars: the yearly figure the household entered, grown above prices by
 * the one sourced rate (`longTermCareTrend`) for each year after the plan's first. Entry `t` is what a year of care
 * costs if it falls in sim year `t`; the engine reads only the entries of a care year.
 */
export function careCostSeries(yearlyCostToday: number, horizonYears: number): readonly number[] {
  const growth = 1 + longTermCareTrend.value.overPrices
  const series: number[] = []
  let cost = yearlyCostToday
  for (let t = 0; t < horizonYears; t += 1) {
    series.push(cost)
    cost *= growth
  }
  return series
}

/**
 * The long-term care cost due in sim year `t` on one timeline: each person's own figure for the year when `t` is one of
 * the last `years` years that person is alive. Alive at `t` is `t < death`, so the last year alive is `death - 1` and the
 * care years are `death - years` to `death - 1`; a life shorter than the care starts it at year 0 (never a year before
 * the plan; insight 040). Two people in care in one year are both charged. It reads the timeline's death years only.
 */
export function careCostForYear(care: readonly (CareCostForPerson | null)[], t: number, deathOffsets: readonly number[]): number {
  let due = 0
  for (let i = 0; i < care.length; i++) {
    const person = care[i]
    if (person === null || person === undefined) continue
    const death = deathOffsets[i] ?? 0
    if (t < death && t >= death - person.years) due += person.costByYearReal[t] ?? 0
  }
  return due
}
