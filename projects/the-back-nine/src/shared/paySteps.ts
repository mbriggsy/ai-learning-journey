/**
 * src/shared/paySteps.ts: what a person earns in one calendar year of their main job (schema version 52, lane pay-steps). The ONE
 * reader of the saved form: today's pay, until a dated change ({@link PayStep}) takes over with its own whole figure. The run's
 * own reader is `payInYear` (`src/engine/benefitYear.ts`). Whether the person still works is the caller's to know.
 */
import type { PayStep, PersonInputsV3 } from './model'

type Paid = Partial<Pick<PersonInputsV3, 'earnedIncomeReal' | 'paySteps'>>

/** The change in force in `calendarYear`: the last one whose year has come, or `undefined` while today's pay holds. */
export const payStepIn = (p: Pick<Paid, 'paySteps'>, calendarYear: number): PayStep | undefined => p.paySteps?.findLast((s) => s.fromYear <= calendarYear)

/** Their pay in `calendarYear`, a year. `undefined`: today's pay is not entered yet. */
export const payInCalendarYear = (p: Paid, calendarYear: number): number | undefined => payStepIn(p, calendarYear)?.payReal ?? p.earnedIncomeReal

/** The person as of a later first year: the last change reached becomes today's pay, and the ones passed go. The SAME person where
 *  none is reached. */
export function payAsOfYear<P extends Paid>(p: P, year: number): P {
  const reached = payStepIn(p, year)
  if (reached === undefined) return p
  const { paySteps, ...rest } = p
  const later = paySteps!.filter((s) => s.fromYear > year)
  return { ...rest, earnedIncomeReal: reached.payReal, ...(later.length > 0 ? { paySteps: later } : {}) } as unknown as P
}
