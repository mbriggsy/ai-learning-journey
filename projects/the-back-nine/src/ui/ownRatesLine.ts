/** src/ui/ownRatesLine.ts: the one line a page carries while the answer it shows runs on a rate of his own, or on what investing
 *  costs him
 *  (`src/intake/ownRates.ts`), read off the draft the page's figures were run from, never the live one. */
import { investingCostOf, type OwnRateField, type RatesDraft } from '@intake/ownRates'
import type { ScenarioDraft } from '@store/memoryModel'
import { formatPercent } from '@intake/moneyFormat'
import { cutLineOf } from './benefitCutLine'
import { copy, slots } from './copy'

const NAMES: readonly (readonly [OwnRateField, string])[] = [
  ['stockPct', 'stock growth'],
  ['bondPct', 'bond growth'],
  ['inflationPct', 'inflation'],
]

/** A growth average after costs, to a hundredth: a fund at 0.04% would show no change at a tenth. Bonds go under 0 from a cost of
 *  about 1%, and a loss is said as one. */
export const afterCostsPct = (mean: number): string => {
  const shown = `${formatPercent(Math.abs(mean), 2)}%`
  return mean < 0 && shown !== '0%' ? `a loss of ${shown}` : shown
}

/** His own rates alone. */
export function ratesLineOf(d: RatesDraft): string | null {
  const names = NAMES.filter(([f]) => d.ownRates?.[f] !== undefined).map(([, name]) => name)
  return names.length === 0 ? null : slots.ownRatesOn(names)
}

/** His own rates, then his costs; null with neither. */
export const ownRatesLineOf = (d: RatesDraft): string | null =>
  [ratesLineOf(d), investingCostOf(d) === undefined ? null : copy.ownCostsOn].filter((l) => l !== null).join(' ') || null

/** What a year table's figures hold that is his own word against B9's: his Social Security cut, then his rates and costs. */
export const ownLinesOf = (d: RatesDraft & Pick<ScenarioDraft, 'socialSecurityCutPct'>): string | null =>
  [cutLineOf(d), ownRatesLineOf(d)].filter((l) => l !== null).join(' ') || null
