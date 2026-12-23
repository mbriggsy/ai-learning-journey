/**
 * Long-term care, the intake half (the build menu's Build 1, 2026-12-23): the saved answer
 * (`CurrentScenario.longTermCareByPerson`) to the engine's input (`SimulationParams.longTermCare`), and the two readers
 * every screen shares, so "does this plan count a care cost?" has one answer.
 */
import { careCostSeries } from '@engine/longTermCare'
import type { CareCostForPerson, LongTermCareEntryV25, SimulationParams } from '@shared/model'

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
