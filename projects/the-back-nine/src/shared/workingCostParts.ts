/**
 * src/shared/workingCostParts.ts: what an itemized working year comes to (his sit-down's note 30). ONE sum, read by the
 * writer that stores the total and by the codec that refuses parts which don't add up to it, so the two can't drift.
 */
import type { WorkingCostItemizedV22 } from './model'

/** The year's total of an itemized working year: its lines, its medical costs, and the health premiums beside them. */
export const itemizedWorkingCostReal = (itemized: WorkingCostItemizedV22, premiumsReal: number): number =>
  itemized.lines.reduce((sum, line) => sum + line.annualAmountReal, 0) + itemized.medicalReal + premiumsReal

/** Whether two yearly totals are the same money. A month's figure times 12 leaves dust in the last bits (insight 146), so
 *  they are compared to half a cent, never with `===`. */
export const sameYearlyTotal = (a: number, b: number): boolean => Math.abs(a - b) < 0.005

/** Whether the premiums taken from pay before tax come to more than the premiums they are part of, on the same half cent. */
export const pretaxOver = (byPerson: readonly (number | undefined)[], premiumsReal: number): boolean => {
  const sum = byPerson.reduce<number>((a, x) => a + (x ?? 0), 0)
  return sum > premiumsReal && !sameYearlyTotal(sum, premiumsReal)
}
