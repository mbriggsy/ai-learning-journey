/**
 * src/ui/futureDollarsWords.ts: the one list of the sentences that differ while "Show future dollars" is on (`futureDollars.ts`).
 * A sentence not named here says the same thing in both. A page added to the switch adds its pairs here and reads them
 * through {@link wordsOn}; sentences that hold a figure of their own are slots, picked beside their figure.
 */
import { copy, slots, type CopyKey } from './copy'
import { formatPercent } from '@intake/moneyFormat'
import { formatDeltaDollar } from './money'
import { cumulativePriceIndex, priceFrameYear, type PriceShift } from '@engine/priceIndex'
import { inEachYearsDollars, levelAt } from './futureDollars'
import { priceFrameOfMeta, type TableMeta } from './workbench/tableRun'

export const EACH_YEARS_WORDS = {
  bandYAxis: 'bandYAxisEach',
  snapshotFanDescription: 'snapshotFanDescriptionEach',
  cashFlowsLoanNote: 'cashFlowsLoanNoteEach',
  cashFlowsLoanBalancesNote: 'cashFlowsLoanBalancesNoteEach',
  cashFlowsFlatGrowth: 'cashFlowsFlatGrowthEach',
  cashFlowsOneTimeNote: 'cashFlowsOneTimeNoteEach',
  cashFlowsOneTimeNoteSale: 'cashFlowsOneTimeNoteSaleEach',
  cashFlowsOneTimeNoteBoth: 'cashFlowsOneTimeNoteBothEach',
  cashFlowsOneTimeNotePaired: 'cashFlowsOneTimeNotePairedEach',
  cashFlowsOneTimeNotePairedSale: 'cashFlowsOneTimeNotePairedSaleEach',
  cashFlowsOneTimeNotePairedBoth: 'cashFlowsOneTimeNotePairedBothEach',
  cashFlowsOneTimeNoteLife: 'cashFlowsOneTimeNoteLifeEach',
  cashFlowsOneTimeNotePairedLife: 'cashFlowsOneTimeNotePairedLifeEach',
  cashFlowsOneTimeNoteLifeBeside: 'cashFlowsOneTimeNoteLifeBesideEach',
  cashFlowsOneTimeNotePairedLifeBeside: 'cashFlowsOneTimeNotePairedLifeBesideEach',
  marketGrowthNote: 'marketGrowthNoteEach',
  rdSpendNote: 'rdSpendNoteEach',
  rdSpendNoteLoans: 'rdSpendNoteLoansEach',
  netWorthYearEnd: 'netWorthYearEndEach',
  netWorthHomePrices: 'netWorthHomePricesEach',
  netWorthLoanDollars: 'netWorthLoanDollarsEach',
  taxEstimateBandsNote: 'taxEstimateBandsNoteEach',
} as const satisfies Partial<Record<CopyKey, CopyKey>>

/** A sentence as a page in these dollars says it: the one in the list where `each` is true, else the key's own words. */
export const wordsIn = (each: boolean, key: CopyKey): string => {
  const other: CopyKey | undefined = (EACH_YEARS_WORDS as Partial<Record<CopyKey, CopyKey>>)[key]
  return copy[each && other !== undefined ? other : key]
}

/** {@link wordsIn} for a run: the dollars its rows stand in. */
export const wordsOn = (meta: Pick<TableMeta, 'eachYear'>, key: CopyKey): string => wordsIn(inEachYearsDollars(meta), key)

/** A future figure of year `t` on this run beside what it is in today's dollars. Null where the two are one, and for a figure
 *  at or below $0. */
export function buysToday(meta: TableMeta, t: number, shown: number): string | null {
  const level = levelAt(meta, t)
  return futureBuysWords(meta.startCalendarYear + t, shown, level)
}

/** {@link buysToday} from a year and its level, for a figure on no run (the range of futures). */
export function futureBuysWords(year: number, shown: number, level: number): string | null {
  const today = formatDeltaDollar(shown / level)
  return level === 1 || shown <= 0 || today === '0' ? null : slots.futureBuys(formatDeltaDollar(shown), year, today)
}

/** The same said on $100, in the last year drawn: for a page with no one large figure. */
export function hundredBuys(meta: TableMeta, lastT: number): string | null {
  const level = levelAt(meta, lastT)
  return level === 1 ? null : slots.futureHundredBuys(meta.startCalendarYear + lastT, String(Math.round(100 / level)))
}

/** The rate a frame raises its figures by, from its base year to `lastYear`, as an average year. */
export function futureRateWords(frame: PriceShift, lastYear: number): string | null {
  const base = priceFrameYear(frame)
  if (lastYear <= base) return null
  const own = frame !== 0 && frame.rate !== undefined
  const rate = own ? frame.rate! : cumulativePriceIndex(lastYear, frame) ** (1 / (lastYear - base)) - 1
  return slots.futureRate(own ? formatPercent(rate) : String(Math.round(rate * 1000) / 10), own)
}

/** What a turned page says once about its dollars: what a year's money is today (where the page has no line of its own on a
 *  large figure, `large`), the rate, and what looks low. `balances`: it shows balances, or 'growth' alone. `income`: it shows income.
 *  Empty in today's dollars, and where no year shown has other prices than today's. */
export function futureLines(meta: TableMeta, lastT: number, show: { readonly balances: boolean | 'growth'; readonly income: boolean; readonly large?: string | null }): string[] {
  if (!inEachYearsDollars(meta) || levelAt(meta, lastT) === 1) return []
  const frame = priceFrameOfMeta(meta)
  const own = frame !== 0 && frame.rate !== undefined
  const buys = show.large ?? hundredBuys(meta, lastT)
  const rate = futureRateWords(frame, meta.startCalendarYear + lastT)
  return [
    ...(buys !== null ? [buys] : []),
    ...(rate !== null ? [rate] : []),
    ...(show.balances !== false && !own ? [show.balances === 'growth' ? copy.futureGrowthOnlyLow : copy.futureGrowthLow] : []),
    ...(show.income && meta.eachYear?.fixedIncome === true ? [copy.futureIncomeLow] : []),
  ]
}
