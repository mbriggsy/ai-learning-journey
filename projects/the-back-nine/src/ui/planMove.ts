/**
 * src/ui/planMove.ts: a plan moved to a later year, whole. The ONE function that moves one: the balances drawer
 * (`balancesFields.ts`), and, on a plan never saved, the pick-up of a setup kept in the browser (`IntakeApp`) and an account's
 * own drawer in a setup left open over New Year.
 *
 * `asOfYear` (`src/store/setupDraft.ts`) moves every year and age. It can't write the spending total: the store may not
 * import the budget's writer. A retired couple's lines move with the plan, so a line that starts in the gap, or a repeating
 * one not due in the new first year, changes what that year costs, and the engine refuses a budget whose first-year total
 * isn't `annualSpendingReal` (the reconciliation check in `validateParams`): no answer on any page, and nothing named as
 * needed (the review's finding 1, 2026-12-23). So the total is written here, in the same step.
 *
 * WHAT TURNS ON WHO MOVES IT:
 *  - `drawer`, the balances drawer, every balance entered: `asOfYear` leaves the look-back income half-filled where someone
 *    is 64 or older ([last year's, blank]: the older figure kept, the new one asked). A saved plan can't hold that, since the
 *    saved shape takes two figures or none, and a plan that can't be saved would lose the balances just entered to a closed
 *    tab while he looks for last year's income. So the pair goes, and the plan asks for both.
 *  - `pick-up`, a plan never saved, by either of its doors: a setup keeps the half it has. A balance entered before balances
 *    had days (schema version 28) gets the last day of the setup's own first year: the year is the one it was entered in, so
 *    the old-balance line speaks. Undated, the line stays quiet, and the open after the first Save dates it that day
 *    (`draftFromScenario`): last year's balance would read as this year's (finding 4). A setup in its own year stays undated.
 */
import { commitBudgetPatch } from '@budget/budgetToSpending'
import { withUndatedFrom } from '@store/balanceDates'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'

export type PlanMover = 'drawer' | 'pick-up'

/** The plan as of `year`. The SAME object where the calendar has not passed its first year. */
export function movedToYear(d: ScenarioDraft, year: number, by: PlanMover): ScenarioDraft {
  if (year <= d.startCalendarYear) return d
  const dated = by === 'pick-up' ? { ...d, enteredAccounts: withUndatedFrom(d.enteredAccounts, d.startCalendarYear) } : d
  const moved = asOfYear(dated, year)
  // The budget moved: only a retired couple's does (`asOfYear` leaves the others the same list).
  const summed =
    moved.budget === undefined || moved.budget === d.budget ? moved : { ...moved, ...commitBudgetPatch(moved.budget, moved.health.oopMedicalAnnual) }
  const pair = summed.health.irmaaMagiSeed
  if (by === 'pick-up' || pair === undefined || pair.every((x) => x !== undefined)) return summed
  const { irmaaMagiSeed: _half, ...health } = summed.health
  return { ...summed, health }
}

/** Whether the move's words name pay and deposits (`slots.planMovedYear`, `slots.balancesMoveCheck`): only a household where
 *  someone works has them. */
export const anyoneWorks = (d: Pick<ScenarioDraft, 'people'>): boolean => d.people.some((p) => p.workStatus === 'working')
