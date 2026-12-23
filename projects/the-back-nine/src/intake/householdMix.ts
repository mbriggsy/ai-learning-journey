/**
 * The household's stock, bond and cash shares: ONE home, read by the run's yield producer (`taxableYield.ts`, the yearly
 * yield build's KTD4) and by Investment → Asset Allocation (`investmentView.ts`, which re-exports these). Moved here from
 * the Investment page by the yearly yield build's U3, unchanged, because intake cannot import a page.
 *
 * THE MIX IS THE RUN'S. Each account's mix is read through `blendSourceOf` (`intakeMap.ts`), the one home of which mix a
 * run reads (the lines it holds, each by its own dollars; else its one ticker; else the mix entered by hand; a
 * ticker'd account's hand mix is never read), normalised by its own sum exactly as `stockWeightForBlend` divides (a
 * fund's parts can sum to 97 or 101), and weighted by balance, in `householdStockWeight`'s own order of arithmetic. So the
 * stock share is `householdStockWeight`'s, the weight the run grows the savings at; the tests hold them equal.
 */
import { findBlendRow } from '@engine/reference/tickerBlend'
import type { EnteredAccount, TickerClassification } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { KIND_TO_BUCKET, blendSourceOf, tickerParts, type BlendParts } from './intakeMap'

export const MIX_PARTS = ['stock', 'bond', 'cash'] as const
export type MixPart = (typeof MIX_PARTS)[number]

/** A stock, bond and cash split as shares of 1. */
export type Mix = Readonly<Record<MixPart, number>>

/** An account's mix as the run reads it (`blendSourceOf`), each part over the three's own sum (`stockWeightForBlend`'s
 *  division), or null where none resolves. */
export function accountMix(account: EnteredAccount, classifications: ScenarioDraft['tickerClassifications']): Mix | null {
  const source = blendSourceOf(account, classifications)
  if (source === null) return null
  if (source.kind === 'one') return sharesOf(source.parts)
  // Line by line, in `resolveBlend`'s own order of arithmetic, so the stock share is the run's to the bit.
  const sums = { stock: 0, bond: 0, cash: 0 }
  for (const line of source.lines) {
    const m = sharesOf(line.parts)
    if (m === null) return null
    for (const p of MIX_PARTS) sums[p] += m[p] * line.valueToday
  }
  return { stock: sums.stock / source.total, bond: sums.bond / source.total, cash: sums.cash / source.total }
}

/** A split over its own sum, or null where it sums to nothing. */
function sharesOf(parts: BlendParts): Mix | null {
  const sum = parts.stock + parts.bond + parts.cash
  if (!(sum > 0)) return null
  return { stock: parts.stock / sum, bond: parts.bond / sum, cash: parts.cash / sum }
}

/** Did the household say this ticker is one company's stock? The account drawer's "A single stock" is this arm's only
 *  writer. */
export const isSingleStock = (c: TickerClassification | undefined): boolean => c?.kind === 'simple' && c.choice === 'stocks'

/** One single stock in one account: the account's place in the entered list, the ticker, and its dollars there. */
export interface SingleStockPosition {
  readonly accountIndex: number
  readonly ticker: string
  readonly dollars: number
}

/** Every single stock the household holds, account by account: each such line of an account's holdings, and each account
 *  whose one ticker is such a stock. A ticker the fund table knows is a fund, whatever the plan once answered for it. ONE
 *  home: the dollars Asset Allocation names, the stocks a what-if offers and the cut it makes all read it. */
export function singleStockPositions(d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): readonly SingleStockPosition[] {
  const single = (ticker: string): boolean => findBlendRow(ticker) === undefined && isSingleStock(d.tickerClassifications[ticker])
  const out: SingleStockPosition[] = []
  d.enteredAccounts.forEach((a, accountIndex) => {
    // A balance still owed (note 27) holds no dollars to count; such an account holds no ticker either.
    const balance = a.valueToday
    if (balance === undefined) return
    if (a.holdings !== undefined) {
      // Each line's share of its account, over the lines' own sum, as the mix is read: a file whose lines miss its balance
      // never counts more than the account holds.
      const sum = a.holdings.reduce((s, h) => s + h.valueToday, 0)
      for (const h of a.holdings) {
        if (h.kind === 'fund' && single(h.ticker) && sum > 0) out.push({ accountIndex, ticker: h.ticker, dollars: (h.valueToday / sum) * balance })
      }
    } else if (a.ticker !== undefined && single(a.ticker)) out.push({ accountIndex, ticker: a.ticker, dollars: balance })
  })
  return out
}

/** One single stock across the whole household: its dollars summed over every account that holds it, and those
 *  accounts' places in the entered list. */
export interface SingleStockHolding {
  readonly ticker: string
  readonly dollars: number
  readonly accountIndexes: readonly number[]
}

/** Each single stock once, summed across accounts ({@link singleStockPositions}'s dollars), in the order the plan first
 *  holds it. A ticker is the one the household saved, trimmed and in capitals: two share classes of one company are two
 *  stocks here. Investment → Single Stocks reads it. */
export function singleStocksByTicker(d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): readonly SingleStockHolding[] {
  const byTicker = new Map<string, { dollars: number; accountIndexes: number[] }>()
  for (const p of singleStockPositions(d)) {
    const held = byTicker.get(p.ticker) ?? { dollars: 0, accountIndexes: [] }
    held.dollars += p.dollars
    if (!held.accountIndexes.includes(p.accountIndex)) held.accountIndexes.push(p.accountIndex)
    byTicker.set(p.ticker, held)
  }
  return [...byTicker].map(([ticker, held]) => ({ ticker, dollars: held.dollars, accountIndexes: held.accountIndexes }))
}

/** The dollars that ride on single companies, all together. */
export const singleStockDollars = (d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): number =>
  singleStockPositions(d).reduce((s, p) => s + p.dollars, 0)

/** The balance-weighted mix of some accounts and their total, or null where the accounts hold nothing (an account with
 *  no mix is the caller's to have refused first). */
export function blendedMix(accounts: readonly EnteredAccount[], classifications: ScenarioDraft['tickerClassifications']): { readonly mix: Mix; readonly total: number } | null {
  let total = 0
  const sums = { stock: 0, bond: 0, cash: 0 }
  for (const a of accounts) {
    const m = accountMix(a, classifications)
    const v = a.valueToday
    if (m === null || v === undefined || !Number.isFinite(v)) return null
    total += v
    for (const p of MIX_PARTS) sums[p] += m[p] * v
  }
  if (!(total > 0)) return null
  return { mix: { stock: sums.stock / total, bond: sums.bond / total, cash: sums.cash / total }, total }
}

/** The least share of all the savings in cash that a page speaks of: under it, it is a fund's own fraction of a percent, which
 *  the run still counts. */
export const CASH_SHOWN_FROM = 0.01

/** Cash the household can reach today, in one account: the account's place in the entered list and its cash in dollars. */
export interface CashPosition {
  readonly accountIndex: number
  readonly dollars: number
}

/** A holding or a mix that is cash and nothing else: a cash line, a money market fund the fund table reads as all cash,
 *  or a ticker the household answered as cash. */
const allCash = (p: BlendParts): boolean => p.stock === 0 && p.bond === 0 && p.cash > 0

/**
 * Cash on hand, account by account, in the taxable accounts only (bank accounts are among them): cash inside a
 * retirement account or an HSA can't be reached without tax or a penalty, and is never counted.
 *   - An account that lists its holdings: each all-cash line, by its share of the lines' own sum times the balance (as
 *     `singleStockPositions` reads a line), so lines that miss the balance never count more than the account holds. The
 *     few percent of cash inside a stock or bond fund is the fund's, never cash on hand. A line B9 has no answer for
 *     leaves the account `unread` too, and the cash lines B9 CAN read there are still counted (as a single stock is).
 *   - An account with one ticker: its whole balance where that ticker is all cash, else nothing.
 *   - An account entered as percents: its cash percent of the balance.
 * An account with no balance yet holds nothing to count (the page names it: `owesBalance`). `unread` is each taxable
 * account whose mix B9 can't read, by its place in the list: its cash is unknown, never $0. Dashboard → Cash Cushion
 * reads it.
 */
export function cashOnHand(d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'>): { readonly positions: readonly CashPosition[]; readonly unread: readonly number[] } {
  const positions: CashPosition[] = []
  const unread: number[] = []
  d.enteredAccounts.forEach((a, accountIndex) => {
    if (KIND_TO_BUCKET[a.kind] !== 'taxable') return
    const balance = a.valueToday
    if (balance === undefined) return
    let dollars: number
    if (a.holdings !== undefined) {
      // Line by line, never through the account's whole mix: one line B9 can't read must not drop the cash it can.
      const sum = a.holdings.reduce((s, h) => s + h.valueToday, 0)
      let cash = 0
      let blindLine = false
      for (const h of a.holdings) {
        const parts = h.kind === 'cash' ? null : tickerParts(h.ticker, d.tickerClassifications)
        if (h.kind !== 'cash' && parts === null) blindLine = true
        else if (h.kind === 'cash' || allCash(parts!)) cash += h.valueToday
      }
      if (blindLine || !(sum > 0)) unread.push(accountIndex)
      dollars = sum > 0 ? (cash / sum) * balance : 0
      if (dollars > 0) positions.push({ accountIndex, dollars })
      return
    }
    const source = blendSourceOf(a, d.tickerClassifications)
    if (source === null || source.kind !== 'one') {
      unread.push(accountIndex)
      return
    }
    if (a.ticker !== undefined) {
      dollars = allCash(source.parts) ? balance : 0
    } else {
      const sum = source.parts.stock + source.parts.bond + source.parts.cash
      dollars = sum > 0 ? (source.parts.cash / sum) * balance : 0
    }
    if (dollars > 0) positions.push({ accountIndex, dollars })
  })
  return { positions, unread }
}
