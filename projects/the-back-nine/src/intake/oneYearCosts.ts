/**
 * src/intake/oneYearCosts.ts: what one event costs in one year of a plan, by the plan's own entries: the costs Guardrails'
 * starting share leaves out (`withSharesWithoutOneOffs`, `src/engine/spendingRule.ts`). For a page that holds the plan and no
 * rule row: Settings' sentence, and the shell's share for this year. Retirement Details reads the engine's own record on the
 * row (`LedgerRuleYear.startingShareWithout`).
 */
import type { OneYearCost } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { loanSchedule } from './loanSchedule'
import { homeSaleReadBack } from './oneTimeInflow'
import { priceFrameOf } from './ownRates'
import { oneOffsInYear } from './purchases'
import { lumpAfterSale, salePaidLoans } from './saleCosts'

/** Does a home sale on Income owe tax in `year`? One whose gain is all left out changes nothing in its year. A sale when care
 *  begins is in no one year (each future has its own), so only a year's own row can say it. */
const saleTaxedIn = (d: ScenarioDraft, year: number): boolean =>
  (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.year === year && homeSaleReadBack(d, i).gain.taxedReal > 0)

/** The costs one event brings in `year`, in the engine's order. `homeSale`: whether a taxed sale is among them, for a caller
 *  that knows it from the year's own row. */
export function oneYearCostsIn(d: ScenarioDraft, year: number, homeSale: boolean = saleTaxedIn(d, year)): readonly OneYearCost[] {
  const paid = salePaidLoans(d, priceFrameOf(d))
  const payoff = (d.loans ?? []).some((loan) => {
    const { byYear, payoffLump, lastChargeYear } = loanSchedule(loan, year, year)
    return payoffLump !== undefined && lastChargeYear === year && lumpAfterSale(loan, byYear[0]!, paid) > 0
  })
  return [
    ...(oneOffsInYear(d, year).length > 0 ? (['purchase'] as const) : []),
    ...(homeSale ? (['homeSale'] as const) : []),
    ...(payoff ? (['loanPayoff'] as const) : []),
  ]
}
