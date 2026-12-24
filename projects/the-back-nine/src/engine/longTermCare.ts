/**
 * Long-term care (the build menu's Build 1, 2026-12-23): what a care need costs a person in the last years of that
 * person's life, RightCapital's fixed-years card. `SimulationParams.longTermCare` holds the contract.
 *
 * Three pure functions. Intake builds each person's cost by sim year once ({@link careCostSeries}); the year loop asks, per
 * timeline, what is due in a year ({@link careCostForYear}), and when care takes over the home ({@link careHomeStart}). None draws a random number, so paired futures stay
 * paired, and a run with no care cost calls neither.
 */
import { longTermCareTrend } from '@engine/constants'
import type { CareCostForPerson, CareHomeParams, OneTimeInflowParams } from '@shared/model'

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

/**
 * The first sim year in which every person still living is in a care home, on one timeline, or `undefined` where that
 * never comes. It holds from there to the last death. A person whose care is in a care home (`inCareHome`) is there from
 * `death - years`, never before year 0; anyone else is at home until they die. So the year is the latest of those, and it
 * must fall while someone is alive: where only the first to die has care, it never comes.
 */
export function careHomeStart(
  care: readonly (CareCostForPerson | null)[],
  inCareHome: readonly boolean[],
  deathOffsets: readonly number[],
): number | undefined {
  let start = 0
  let lastDeath = 0
  for (let i = 0; i < deathOffsets.length; i++) {
    const death = deathOffsets[i] ?? 0
    const person = care[i]
    const leavesHome = inCareHome[i] === true && person ? Math.max(0, death - person.years) : death
    if (leavesHome > start) start = leavesHome
    if (death > lastDeath) lastDeath = death
  }
  return start < lastDeath ? start : undefined
}

/** The calendar-year gap from the start of someone's care home years to the sale at which the joint exclusion is no longer
 *  counted (26 U.S.C. §121(d)(7): a year lived at home in the five before the sale). */
const CARE_YEARS_BEFORE_SINGLE = 4

/**
 * The home sold when care begins, on one timeline: a one-time item dated in the year {@link careHomeStart} gives, or
 * `undefined` with no such box, where that year never comes, or where it is past the run's last year.
 */
export function careHomeSaleItem(
  care: readonly (CareCostForPerson | null)[],
  careHome: CareHomeParams,
  deathOffsets: readonly number[],
  startCalendarYear: number,
): OneTimeInflowParams | undefined {
  const sale = careHome.homeSale
  if (sale === undefined) return undefined
  const start = careHomeStart(care, careHome.inCareHome, deathOffsets)
  const deflator = start === undefined ? undefined : sale.deflatorByYear[start]
  if (start === undefined || deflator === undefined) return undefined
  const longInCare = care.some((c, i) => c !== null && careHome.inCareHome[i] === true && start - Math.max(0, (deathOffsets[i] ?? 0) - c.years) >= CARE_YEARS_BEFORE_SINGLE)
  return {
    year: startCalendarYear + start,
    cashReal: sale.cashReal,
    homeSale: {
      soldForReal: sale.soldForReal,
      paidDollars: sale.paidDollars,
      excludable: sale.excludable,
      deflator,
      ...(longInCare || sale.singleOnly === true ? { singleOnly: true as const } : {}),
    },
  }
}
