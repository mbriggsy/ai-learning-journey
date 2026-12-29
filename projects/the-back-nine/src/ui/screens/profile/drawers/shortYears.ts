/**
 * src/ui/screens/profile/drawers/shortYears.ts: the working years that come up short from a dated change on, for the two drawers
 * that take one (an account's deposits, a person's pay). Read off the money picture, never summed here.
 */
import { carriesWorkingYearCost, workingYearLedgerForRun } from '@intake/intakeMap'
import { workingYearCostStaleness } from '@intake/workingYearQuote'
import type { ScenarioDraft } from '@store/memoryModel'

export interface ShortYears {
  readonly first: number
  readonly last: number
  readonly count: number
  readonly worst: number
}

/** The short years of `run` (the plan as it runs) from calendar year `from` to the end of the ten-year picture, and the worst of
 *  them. Null where that picture is not known, its figure for a working year is out of date, or no such year is short. */
export function shortYearsFrom(run: ScenarioDraft, from: number): ShortYears | null {
  if (!carriesWorkingYearCost(run) || workingYearCostStaleness(run) !== null) return null
  const ledger = workingYearLedgerForRun(run)
  if (ledger === 'unknown') return null
  const short = ledger.workingYears.filter((y) => y.calendarYear >= from && y.bottomLine < 0)
  if (short.length === 0) return null
  return { first: short[0]!.calendarYear, last: short.at(-1)!.calendarYear, count: short.length, worst: Math.max(...short.map((y) => -y.bottomLine)) }
}
