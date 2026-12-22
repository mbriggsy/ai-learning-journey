/**
 * src/intake/workingCostStarted.ts: the working years' card, started and not finished (his sit-down's note 34). The ONE
 * reader of `workingYearCostStarted`: what is typed so far, and which boxes are still owed. It never makes a figure: with a
 * box owed `workingYearCost` is absent, so no run is built and the still-needed list names the card.
 */
import { copy, slots } from '@ui/copy'
import type { WorkingYearCostStartedV23 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/** What is typed so far; undefined with nothing typed, or once the answer is in (a finished answer wins). */
export const startedWorkingCost = (d: ScenarioDraft): WorkingYearCostStartedV23 | undefined => (d.workingYearCost === undefined ? d.workingYearCostStarted : undefined)

/** Whether it was started line by line: only that side has lines or medical costs of their own. */
export const startedByLine = (s: WorkingYearCostStartedV23): boolean => s.lines !== undefined || s.medicalReal !== undefined

/** The card's words while it isn't finished: the boxes still to enter, in the card's order. Null with nothing started. */
export function startedWords(d: ScenarioDraft): string | null {
  const s = startedWorkingCost(d)
  if (s === undefined) return null
  const owed = startedByLine(s)
    ? [...(s.lines === undefined ? [copy.workingCostOwedLines] : []), ...(s.medicalReal === undefined ? [copy.workingCostOwedMedical] : [])]
    : s.spendingReal === undefined
      ? [copy.workingCostOwedSpending]
      : []
  return slots.workingCostUnfinished([...owed, ...(s.premiumsReal === undefined ? [copy.workingCostOwedPremiums] : [])])
}
