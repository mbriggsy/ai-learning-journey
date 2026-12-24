/** src/ui/ownRatesLine.ts: the one line a page carries while the answer it shows runs on a rate of his own
 *  (`src/intake/ownRates.ts`), read off the draft the page's figures were run from, never the live one. */
import type { OwnRateField, RatesDraft } from '@intake/ownRates'
import type { ScenarioDraft } from '@store/memoryModel'
import { cutLineOf } from './benefitCutLine'
import { slots } from './copy'

const NAMES: readonly (readonly [OwnRateField, string])[] = [
  ['stockPct', 'stock growth'],
  ['bondPct', 'bond growth'],
  ['inflationPct', 'inflation'],
]

export function ownRatesLineOf(d: RatesDraft): string | null {
  const names = NAMES.filter(([f]) => d.ownRates?.[f] !== undefined).map(([, name]) => name)
  return names.length === 0 ? null : slots.ownRatesOn(names)
}

/** What a year table's figures hold that is his own word against B9's: his Social Security cut, then his rates. */
export const ownLinesOf = (d: RatesDraft & Pick<ScenarioDraft, 'socialSecurityCutPct'>): string | null =>
  [cutLineOf(d), ownRatesLineOf(d)].filter((l) => l !== null).join(' ') || null
