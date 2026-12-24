/**
 * A capital loss carried over from past years (lane tax-b5, `docs/plans/features/tax-losses-and-deductions-build-spec.md`,
 * Build A). The household enters the loss its last return carried forward; the year loop uses it up year by year.
 *
 * THE LAW, per year (IRC §1211(b), §1212(b); the Capital Loss Carryover Worksheet in Schedule D's instructions):
 *   1. the balance comes off the year's gains first, qualified dividends never (they are not gains, §1(h)(11));
 *   2. up to {@link capitalLossLimit} of the rest comes off other income;
 *   3. what neither used goes on, with no time limit. A year whose taxable income is under $0 keeps the part of (2) that
 *      lowered nothing ({@link capitalLossUsed}).
 *
 * With G the year's gains and L the balance, income moves by max(G − L, −limit): never falling in G, slope 0 or 1, so
 * the tax gross-up's fixed point keeps its shape. PURE; every figure is in the run's real dollars. A run with no loss
 * never calls this module.
 */
import { capitalLossLimit } from '@engine/constants'
import { cumulativePriceIndex, type PriceShift } from '@engine/priceIndex'

/** What one year takes off its gains, and off its other income. */
export interface CapitalLossSplit {
  readonly gain: number
  readonly other: number
}

/** The yearly limit against other income in `calendarYear`'s real dollars: the law froze it in dollars, so it shrinks
 *  with prices (one figure, joint or single: the half limit is for a separate return, which the engine never files). */
export function capitalLossLimitReal(calendarYear: number, priceShift: PriceShift): number {
  return capitalLossLimit.value / cumulativePriceIndex(calendarYear, priceShift)
}

/** The year's split at `gains` (the year's own capital gains: draws, a home sale's taxed part, gain distributions). */
export function splitCapitalLoss(balance: number, limit: number, gains: number): CapitalLossSplit {
  const gain = Math.min(balance, Math.max(0, gains))
  return { gain, other: Math.min(limit, balance - gain) }
}

/** How much of the balance the year used up. `signedTaxable` is taxable income AFTER the split, never floored at $0: the
 *  worksheet's line 1, whose line 3 gives back the part of the limit that came off nothing. */
export function capitalLossUsed(split: CapitalLossSplit, signedTaxable: number): number {
  return split.gain + Math.min(split.other, Math.max(0, signedTaxable + split.other))
}
