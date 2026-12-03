/**
 * src/ui/yieldDollars.ts: what a brokerage account would pay in a year at today's balance, in the words' dollars (the
 * yearly yield build's U5, moved here by its U6 fix round, M6). The account drawer's dollar sentence and the readouts'
 * estimate and source lines all read THESE functions, so the figure a readout quotes and the figure the drawer quotes can
 * never disagree (insight 132): one derivation, from the run's one producer (`taxableYield.ts`).
 */
import type { ScenarioDraft } from '@store/memoryModel'
import type { TaxableYieldRates, YieldFormV12 } from '@shared/model'
import { YIELD_TABLE_AS_OF } from '@engine/constants'
import { blendedMix, type Mix } from '@intake/householdMix'
import { formRates, SHIPPED_YIELD_TABLE, taxableYieldProfile } from '@intake/taxableYield'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import type { YieldMixWords } from './copy'

/** An ISO calendar date ("2026-12-01") in words ("December 1, 2026"), parsed by its parts (never `new Date(iso)`, which
 *  reads UTC midnight and shifts a day west of Greenwich; the health sheet's `verifiedOnFormatted`). */
function isoDateWords(iso: string): string {
  const [y, m, day] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(y!, m! - 1, day!))
}

/** The yield table's as-of date in words ("December 1, 2026"): the window's last day, read from the table. */
export const yieldTableDateWords = (): string => isoDateWords(YIELD_TABLE_AS_OF)

/** The table's three yearly yields, each a percent bare of "%" ("1.08"), read from the shipped table. */
export const yieldTableRateWords = (): YieldMixWords => ({
  stock: formatPercent(SHIPPED_YIELD_TABLE.stock.yield),
  bond: formatPercent(SHIPPED_YIELD_TABLE.bond.yield),
  cash: formatPercent(SHIPPED_YIELD_TABLE.cash.yield),
})

/** A mix in whole percents, bare of "%" (the words say "about"). */
export const mixWords = (m: Mix): YieldMixWords => ({
  stock: String(Math.round(m.stock * 100)),
  bond: String(Math.round(m.bond * 100)),
  cash: String(Math.round(m.cash * 100)),
})

/** The sum of the four rates: what one dollar of balance pays in a year, tax-free interest included. */
export const wholeRate = (r: TaxableYieldRates): number => r.ordinary + r.qualified + r.capitalGainDistributions + r.taxFree

/** A yearly dollar for a sentence: the health sheet's $100 grain, whole dollars under $1,000, bare of "$" (the slot
 *  supplies it). Null where it would round to $0 (an account of a few dollars), so no sentence prints "$0" for a yield
 *  that is not nothing: it says nothing there instead. */
export function sentenceDollars(v: number): string | null {
  const shown = v < 1_000 ? Math.round(v) : Math.round(v / 100) * 100
  return shown >= 1 ? formatMoney(shown) : null
}

/** The estimate for an account of `valueToday` on `draft`: the producer's `built` rates (the household's mix over every
 *  entered account, the dated table), the mix they read, and the sentence's dollars. Null where the household's mix does
 *  not resolve (the producer then falls back to all bonds, as the run grows, which would print an all-bond figure while a
 *  mix is still unanswered). `amount` is null where the yield rounds to $0. */
export function estimateDollars(
  draft: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>,
  valueToday: number,
): { readonly rate: number; readonly mix: Mix; readonly amount: string | null } | null {
  const blend = blendedMix(draft.enteredAccounts, draft.tickerClassifications)
  if (blend === null) return null
  const rate = wholeRate(taxableYieldProfile(draft).built)
  return { rate, mix: blend.mix, amount: sentenceDollars(valueToday * rate) }
}

/** A saved or typed form's figure for an account of `valueToday`: the form's own rates (`formRates`) at today's balance.
 *  Null where it rounds to $0. */
export const formDollars = (form: YieldFormV12, valueToday: number): string | null => sentenceDollars(valueToday * wholeRate(formRates(form)))
