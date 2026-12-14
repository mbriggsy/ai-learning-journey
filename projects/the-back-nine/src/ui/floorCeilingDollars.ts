/**
 * src/ui/floorCeilingDollars.ts: Floor and Ceiling's two limits in dollars on a plan with ONE spending figure, while
 * everyone in the plan is living (U10's walk, A-W4 and A-W5; the chair's ruling: from the draft, no run, never on a
 * budget). One home for the Living drawer's read-back under the lower-limit box and Settings → Methodology's limits line,
 * so the two can never part.
 *
 * The terms are the engine's own (`cashTermsForYear` in `src/engine/simulate.ts`, a year with everyone living and no
 * budget): the living spending L is the spending S less the entered out-of-pocket medical (held whole, and never more
 * than S); the cuttable dollars X are S less the larger of the hold figure (never more than S) and that medical. Floor
 * and Ceiling's multiplier is held between `1 − lower` and `1 + upper` (`openRuleYear` in `src/engine/spendingRule.ts`),
 * and the year's spending moves by `max(−X, (m − 1) × L)` (`ruleDelta`). So:
 *  - the lower limit's dollars are `(1 − lower) × L + medical`;
 *  - the upper limit's dollars are `(1 + upper) × L + medical`;
 *  - where the hold figure (capped at S) sits above the lower limit's dollars, a cut stops at the hold first.
 * A year one of a couple is on their own steps the spending and the hold down (`budgetlessSurvivorSpending`), which this
 * never reads: the words say "while you are both living".
 */

/** The yearly dollars, unrounded. `holdAbove` is the hold figure where it stops a cut before the lower limit, else null.
 *  `high` is NaN while the upper share is blank (the drawer's box); the lower limit needs only its own share. */
export interface FloorCeilingDollars {
  readonly low: number
  readonly high: number
  readonly holdAbove: number | null
}

/** Whole cents, so a hold a float hair over the limit never reads as above it. */
const cents = (v: number): number => Math.round(v * 100)

export function floorCeilingDollars(
  spendingYear: number,
  medicalYear: number | undefined,
  lowerShare: number,
  upperShare: number,
  holdYear: number | undefined,
): FloorCeilingDollars | null {
  if (!(Number.isFinite(spendingYear) && spendingYear > 0) || !Number.isFinite(lowerShare)) return null
  const medical = medicalYear === undefined || !Number.isFinite(medicalYear) ? 0 : Math.min(Math.max(0, medicalYear), spendingYear)
  const living = spendingYear - medical
  const low = (1 - lowerShare) * living + medical
  const high = (1 + upperShare) * living + medical
  const hold = holdYear === undefined || !Number.isFinite(holdYear) ? null : Math.min(holdYear, spendingYear)
  return { low, high, holdAbove: hold !== null && cents(hold) > cents(low) ? hold : null }
}
