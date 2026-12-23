/**
 * Long-term care, the intake half (the build menu's Build 1, 2026-12-23): the saved answer
 * (`CurrentScenario.longTermCareByPerson`) to the engine's input (`SimulationParams.longTermCare`), and the two readers
 * every screen shares, so "does this plan count a care cost?" has one answer.
 */
import { longTermCareTrend } from '@engine/constants'
import { careCostSeries } from '@engine/longTermCare'
import { cpiGrowth } from '@engine/priceIndex'
import type { CareCostForPerson, LongTermCareEntryV25, LongTermCareKind, SimulationParams } from '@shared/model'
import { LONG_TERM_CARE_TYPICAL } from './referenceData'

/** A person's entry that carries a care cost (the saved shape's second arm). */
export type CareCostEntry = Exclude<LongTermCareEntryV25, { readonly kind: 'none' }>

/** Whether an entry carries a care cost: the one reader of "none". A blank person and an absent list are both none. */
export function hasCareCost(entry: LongTermCareEntryV25 | undefined): entry is CareCostEntry {
  return entry !== undefined && entry.kind !== 'none'
}

/** Whether the plan counts a care cost for anyone. */
export function planCountsCare(entries: readonly LongTermCareEntryV25[] | undefined): boolean {
  return entries !== undefined && entries.some(hasCareCost)
}

/** The plan with its long-term care cost taken off, for the odds beside it on Health Care. */
export function withoutCare<D extends { readonly longTermCareByPerson?: readonly LongTermCareEntryV25[] }>(draft: D): D {
  const { longTermCareByPerson: _care, ...rest } = draft
  return rest as D
}

/**
 * What a year of a kind of care costs, in the dollars of the plan's first year: the survey's figure, raised for each year
 * after the survey by the price path and by the growth the run gives care above prices (`longTermCareTrend`), the two
 * steps `typicalExtrasMonthlyFor` takes for a Medicare figure. To the nearest $100, a figure a person would type. A plan
 * that starts in the survey's year or before it keeps the survey's own figure: the price path holds no earlier year.
 */
export function typicalCareCostFor(kind: Exclude<LongTermCareKind, 'own'>, startCalendarYear: number): number {
  const surveyed = LONG_TERM_CARE_TYPICAL.yearly[kind]
  const years = startCalendarYear - LONG_TERM_CARE_TYPICAL.surveyYear
  if (years <= 0) return surveyed
  const raised = surveyed * cpiGrowth(LONG_TERM_CARE_TYPICAL.surveyYear, startCalendarYear, 0) * (1 + longTermCareTrend.value.overPrices) ** years
  return Math.round(raised / 100) * 100
}

/**
 * The engine's key, PRESENCE-KEYED: no key at all when nobody has a care cost (so the run is the earlier run bit for
 * bit), else one entry per person in the draft's order, `null` for a person with none. Each cost is the entered yearly
 * figure in today's dollars, grown above prices by the engine's one sourced rate (`careCostSeries`). A today's-dollars
 * figure takes no deflator and no price shift, as the medical figure takes none.
 */
export function longTermCareParams(
  entries: readonly LongTermCareEntryV25[] | undefined,
  horizonYears: number,
): Pick<SimulationParams, 'longTermCare'> | Record<string, never> {
  if (entries === undefined || !planCountsCare(entries)) return {}
  const longTermCare: (CareCostForPerson | null)[] = entries.map((entry) =>
    hasCareCost(entry) ? { years: entry.years, costByYearReal: careCostSeries(entry.yearlyCost, horizonYears) } : null,
  )
  return { longTermCare }
}
