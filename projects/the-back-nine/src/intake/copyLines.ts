/**
 * Copying a list of lines between the two expense cards (his sit-down's note 30: "do I have to do it twice?"). A copy is a
 * press, never automatic; it takes the other card's SAVED lines, each under a new id (a kept what-if may name the old one),
 * and after it the two lists have nothing to do with each other.
 *
 *  - RETIREMENT TO WORK: a line charged in the first year and every year. One that starts later or comes back every few
 *    years is left out BY NAME: charged every working year, a car every five years would cost five times too much. A line
 *    that ends, or changes at its own rate, is copied at today's amount: they pay it now.
 *  - WORK TO RETIREMENT: every line arrives essential, the cautious side, and the card says so.
 */
import type { BudgetLineItem, WorkingCostItemizedV22, WorkingCostLineV22 } from '@shared/model'
import { linePeriodOf } from './budgetForm'
import { lineDisplayName } from './budgetLines'

/** A retirement line the working years don't get, and why. */
export type LeftOutLine = { readonly name: string; readonly why: 'starts' } | { readonly name: string; readonly why: 'repeats'; readonly everyYears: number }

export interface LinesForWork {
  readonly lines: readonly BudgetLineItem[]
  readonly leftOut: readonly LeftOutLine[]
}

/** A line as the plain list stages it: essential and every year, which the working-years card never shows or saves. */
export const plainLine = (line: WorkingCostLineV22, id: string): BudgetLineItem => ({
  id,
  category: line.category,
  label: line.label,
  annualAmountReal: line.annualAmountReal,
  ...(line.amountPeriod === 'month' ? { amountPeriod: 'month' as const } : {}),
  tier: 'essentials',
  startYear: 0,
})

/** A staged line as the working-years answer saves it. */
export const savedWorkingLine = (line: BudgetLineItem): WorkingCostLineV22 => ({
  category: line.category,
  label: line.label,
  annualAmountReal: line.annualAmountReal,
  ...(linePeriodOf(line) === 'month' ? { amountPeriod: 'month' as const } : {}),
})

export function retirementLinesForWork(budget: readonly BudgetLineItem[], mintId: () => string): LinesForWork {
  const lines: BudgetLineItem[] = []
  const leftOut: LeftOutLine[] = []
  for (const line of budget) {
    if (line.startYear > 0) leftOut.push({ name: lineDisplayName(line), why: 'starts' })
    else if (line.everyYears !== undefined) leftOut.push({ name: lineDisplayName(line), why: 'repeats', everyYears: line.everyYears })
    else lines.push(plainLine(line, mintId()))
  }
  return { lines, leftOut }
}

export const workLinesForRetirement = (itemized: Pick<WorkingCostItemizedV22, 'lines'>, mintId: () => string): readonly BudgetLineItem[] =>
  itemized.lines.map((line) => plainLine(line, mintId()))
