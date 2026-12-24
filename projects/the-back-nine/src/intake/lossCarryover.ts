/**
 * src/intake/lossCarryover.ts: the capital loss the household carried over from past years (`CurrentScenario.lossCarryover`,
 * lane tax-b5), as the run and the screens read it. ONE home for one rule: the figure counts only when it was typed for the
 * plan's own first year. A setup begun in December and finished in January, or a saved plan moved to a new year, starts
 * later than the figure, and the return in between used some of it up, so an older figure counts for nothing until he
 * enters the newer one. A move names it (`figuresToCheck`, `src/ui/planMove.ts`).
 */
import type { ScenarioDraft } from '@store/memoryModel'

type LossDraft = Pick<ScenarioDraft, 'lossCarryover' | 'startCalendarYear'>

/** Whether the saved figure is for another year than the plan's first, so B9 leaves it out and the card asks again. */
export const lossFromAnotherYear = (d: LossDraft): boolean => d.lossCarryover !== undefined && d.lossCarryover.year !== d.startCalendarYear

/** The loss the run starts with, in the plan's first year's dollars. Undefined for a blank card, a typed $0 and another
 *  year's figure alike: all three build the same run. */
export const countedLoss = (d: LossDraft): number | undefined =>
  d.lossCarryover === undefined || lossFromAnotherYear(d) || !(d.lossCarryover.amount > 0) ? undefined : d.lossCarryover.amount
