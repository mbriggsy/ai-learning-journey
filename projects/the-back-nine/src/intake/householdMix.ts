/**
 * The household's stock, bond and cash shares: ONE home, read by the run's yield producer (`taxableYield.ts`, the yearly
 * yield build's KTD4) and by Investment → Asset Allocation (`investmentView.ts`, which re-exports these). Moved here from
 * the Investment page by the yearly yield build's U3, unchanged, because intake cannot import a page.
 *
 * THE MIX IS THE RUN'S. Each account's mix is read through `blendSourceOf` (`intakeMap.ts`), the one home of which mix a
 * run reads (a ticker the fund table knows, else the household's classification of it, else the mix entered by hand; a
 * ticker'd account's hand mix is never read), normalised by its own sum exactly as `stockWeightForBlend` divides (a
 * fund's parts can sum to 97 or 101), and weighted by balance, in `householdStockWeight`'s own order of arithmetic. So the
 * stock share is `householdStockWeight`'s, the weight the run grows the savings at; the tests hold them equal.
 */
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { blendOf, blendSourceOf } from './intakeMap'

export const MIX_PARTS = ['stock', 'bond', 'cash'] as const
export type MixPart = (typeof MIX_PARTS)[number]

/** A stock, bond and cash split as shares of 1. */
export type Mix = Readonly<Record<MixPart, number>>

/** An account's mix as the run reads it (`blendSourceOf`), each part over the three's own sum (`stockWeightForBlend`'s
 *  division), or null where none resolves. */
export function accountMix(account: EnteredAccount, classifications: ScenarioDraft['tickerClassifications']): Mix | null {
  const source = blendSourceOf(account, classifications)
  if (source === null) return null
  const parts = source.kind === 'fund' ? source.row : blendOf(source.blend)
  const sum = parts.stock + parts.bond + parts.cash
  if (!(sum > 0)) return null
  return { stock: parts.stock / sum, bond: parts.bond / sum, cash: parts.cash / sum }
}

/** The balance-weighted mix of some accounts and their total, or null where the accounts hold nothing (an account with
 *  no mix is the caller's to have refused first). */
export function blendedMix(accounts: readonly EnteredAccount[], classifications: ScenarioDraft['tickerClassifications']): { readonly mix: Mix; readonly total: number } | null {
  let total = 0
  const sums = { stock: 0, bond: 0, cash: 0 }
  for (const a of accounts) {
    const m = accountMix(a, classifications)
    if (m === null || !Number.isFinite(a.valueToday)) return null
    total += a.valueToday
    for (const p of MIX_PARTS) sums[p] += m[p] * a.valueToday
  }
  if (!(total > 0)) return null
  return { mix: { stock: sums.stock / total, bond: sums.bond / total, cash: sums.cash / total }, total }
}
