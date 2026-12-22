/**
 * A yearly figure shown and typed by the month or by the year (his sit-down's notes 16, 17 and 19): what its box holds,
 * the year's figure a typed one makes, and the line under the box that says the same money the other way round. The saved
 * figure is always the year's. One home for a budget line's amount, an account's deposits, the working years' figures and every income figure.
 */
import { copy, slots } from '@ui/copy'
import type { SpendEntryPeriod } from '@shared/model'
import { formatMoney } from './moneyFormat'

/** What the box holds: the year's figure, or a twelfth of it by the month. */
export const shownIn = (annual: number, period: SpendEntryPeriod): number => (period === 'month' ? annual / 12 : annual)

/** The year's figure a typed one makes. */
export const annualOf = (entered: number, period: SpendEntryPeriod): number => (period === 'month' ? entered * 12 : entered)

/** The year's figure once its box is read by the other period: the digits typed stay, and what they mean moves. */
export const rereadIn = (annual: number, from: SpendEntryPeriod, to: SpendEntryPeriod): number => annualOf(shownIn(annual, from), to)

/** …and the same for a box that may still be blank. */
export const rereadOrBlank = (annual: number | undefined, from: SpendEntryPeriod, to: SpendEntryPeriod): number | undefined =>
  annual === undefined ? undefined : rereadIn(annual, from, to)

/** Under the box, always one line, so a year's figure typed as a month's shows itself. Before a figure, what the box will
 *  be taken as. */
export function periodWords(annual: number | undefined, period: SpendEntryPeriod): string {
  const month = period === 'month'
  if (annual === undefined || !Number.isFinite(annual)) return month ? copy.budgetAmountHelpMonth : copy.budgetAmountHelpYear
  return month ? slots.budgetAmountIsYearly(formatMoney(annual)) : slots.budgetAmountIsMonthly(formatMoney(annual / 12))
}
