/**
 * src/ui/screens/investment/singleStocksView.ts: Investment → Single Stocks, the page's facts (RightCapital's
 * Concentration tab; his build menu's "Big single-holding warnings", 2026-12-21). Pure: `SingleStocks.tsx` draws it and
 * decides nothing.
 *
 * WHAT IT SAYS. Each single stock the household holds, once, with its dollars summed across every account that holds it
 * (`singleStocksByTicker`, the one home Asset Allocation's line and the what-if's stock fall read too) and its share of
 * the savings. A stock at or above the limit is named as one. The share's bottom is every account's counted balance,
 * the bottom of Asset Allocation's single-stock line, so the two pages never print two shares for one household.
 *
 * THE LIMIT is the page's own state, never saved: 5% at the start, 1% to 20%, RightCapital's own figures (its help
 * page "Concentration", read 2026-12-23: "equal to or greater than 5% of the total portfolio value", a slider from 1%
 * to 20%). No answer reads it.
 *
 * THE WARNING IS DECIDED ON THE PRINTED SHARE (insight 146): a stock is at the limit when its whole percent, as printed,
 * reaches it. A share of 4.6% prints "5%" and is named at a limit of 5%: the cautious side, and never a "5%" row that
 * reads both ways.
 *
 * WHAT IT CAN'T SEE is said on the page, first among its notes (insight 103, the silencing direction): an account with no
 * balance yet is left out of every figure and named; an account whose mix B9 can't read is named (a stock may be missing
 * there); an account entered as percents holds no ticker, so a stock inside it is invisible; and a company answered as a
 * fund is no single stock, so the page says what puts a stock on it. While any of the first three holds, an all-clear
 * says "B9 can see", never a flat "none".
 */
import { accountMix, singleStocksByTicker } from '@intake/householdMix'
import { formatMoney } from '@intake/moneyFormat'
import { countedBalance, owesBalance } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { accountName, balancesOwed } from './investmentView'

/** The limit's range and its start, in whole percents of the savings. */
export const STOCK_LIMIT = { min: 1, max: 20, start: 5 } as const

export interface SingleStockRow {
  readonly ticker: string
  /** Its dollars across every account, "$120,000". */
  readonly figure: string
  /** Its share of the savings as printed, a whole percent (0 where it prints "under 1%"). */
  readonly percent: number
  /** The share's words: "24%", or "under 1%". */
  readonly share: string
  /** The accounts that hold it, by name. */
  readonly accounts: readonly string[]
  /** At or above the limit, by the printed percent. */
  readonly over: boolean
  /** The row's words for the limit: at or above it, or under it. */
  readonly standing: string
  /** The bar's length as a share of its track, 0 to 1. */
  readonly bar: number
}

export type SingleStocksView =
  | { readonly kind: 'words'; readonly words: readonly string[]; readonly notes: readonly string[] }
  | {
      readonly kind: 'stocks'
      readonly limit: number
      /** The limit in words, "5% of your savings". */
      readonly limitWords: string
      /** How many stocks are at or above the limit, in a sentence. */
      readonly count: string
      /** Largest first. */
      readonly rows: readonly SingleStockRow[]
      /** Where the limit's mark sits on every bar's track, 0 to 1. */
      readonly limitAt: number
      readonly notes: readonly string[]
    }

const money = (v: number): string => slots.workbenchFactDollars(formatMoney(Math.round(v)))

const cap = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

/** The limit held to its range and to a whole percent. */
export const clampStockLimit = (limit: number): number =>
  Number.isFinite(limit) ? Math.min(STOCK_LIMIT.max, Math.max(STOCK_LIMIT.min, Math.round(limit))) : STOCK_LIMIT.start

/**
 * The page. `agedBalancesYear` is the year the balances were entered on a plan reopened in a later year (Snapshot's own
 * premise line), absent on a fresh one.
 */
export function singleStocksView(d: ScenarioDraft, limitAsked: number, agedBalancesYear: number | undefined): SingleStocksView {
  if (d.enteredAccounts.length === 0) return { kind: 'words', words: [copy.singleStocksNoAccounts], notes: [] }
  const limit = clampStockLimit(limitAsked)
  // The share's bottom is the raw sum, Asset Allocation's own (`singleStocks`, investmentView.ts), so the two pages print
  // one share. The printed total is each account rounded, then summed: Net Worth's and Tax Allocation's, to the dollar.
  const total = d.enteredAccounts.reduce((s, a) => s + countedBalance(a), 0)
  const printedTotal = d.enteredAccounts.reduce((s, a) => s + Math.round(countedBalance(a)), 0)

  // What the figures leave out, said on every state of the page.
  const owed = balancesOwed(d)
  const unread = d.enteredAccounts.filter((a) => !owesBalance(a) && accountMix(a, d.tickerClassifications) === null)
  const byPercents = d.enteredAccounts.some((a) => a.holdings === undefined && a.ticker === undefined && a.manualBlend !== undefined && countedBalance(a) > 0)
  const blind = [
    ...(owed.length > 0 ? [slots.balancesOwedLine(owed)] : []),
    ...(unread.length > 0 ? [slots.singleStocksUnread(unread.map((a) => accountName(d, a)), unread.length > 1)] : []),
    ...(byPercents ? [copy.singleStocksPercentsNote] : []),
  ]
  const how = slots.singleStocksHow(copy.tickerWhatStock, copy.shellPageNetWorth)

  // A balance still owed is never "$0" (`owesBalance`'s rule): the page asks for it before it says the accounts hold nothing.
  if (!(total > 0)) return owed.length > 0 ? { kind: 'words', words: [slots.singleStocksNeedsBalance(owed)], notes: blind.slice(1) } : { kind: 'words', words: [copy.singleStocksZero], notes: blind }
  const held = singleStocksByTicker(d)
    .filter((s) => Math.round(s.dollars) >= 1)
    .sort((a, b) => b.dollars - a.dollars || a.ticker.localeCompare(b.ticker))
  if (held.length === 0) return { kind: 'words', words: [copy.singleStocksNone, how], notes: blind }

  const percentOf = (dollars: number): number => Math.round((dollars / total) * 100)
  // A bar is as long as its row's PRINTED percent (the raw share only where the row prints "under 1%"), so a bar and its
  // standing never disagree: a 4.6% stock prints "5%", is at a limit of 5%, and its bar ends on the limit's line.
  const drawn = (dollars: number): number => (percentOf(dollars) >= 1 ? percentOf(dollars) : (dollars / total) * 100)
  // One scale for every bar, from 0: wide enough for the limit's whole range, so moving the limit moves its mark and
  // never the bars.
  const scale = Math.max(STOCK_LIMIT.max, ...held.map((s) => drawn(s.dollars)))
  const rows = held.map((s): SingleStockRow => {
    const percent = percentOf(s.dollars)
    const over = percent >= limit
    return {
      ticker: s.ticker,
      figure: money(s.dollars),
      percent,
      share: slots.singleStocksShare(percent),
      accounts: s.accountIndexes.map((i, at) => (at === 0 ? cap(accountName(d, d.enteredAccounts[i]!)) : accountName(d, d.enteredAccounts[i]!))),
      over,
      standing: over ? copy.singleStocksOver : copy.singleStocksUnder,
      bar: drawn(s.dollars) / scale,
    }
  })
  const together = held.reduce((s, x) => s + x.dollars, 0)
  return {
    kind: 'stocks',
    limit,
    limitWords: slots.singleStocksLimitValue(limit),
    count: slots.singleStocksCount(rows.filter((r) => r.over).length, limit, blind.length > 0),
    rows,
    limitAt: limit / scale,
    notes: [
      // What the page can't see comes first: it qualifies every figure under it.
      ...blind,
      ...(held.length > 1 ? [slots.singleStocksTogether(money(together), percentOf(together))] : []),
      slots.singleStocksSavings(money(printedTotal)),
      agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear),
      copy.singleStocksPlanNote,
      // A company the household answered as a fund is not listed: the page says what puts a stock here.
      how,
      slots.singleStocksMark(limit),
      slots.singleStocksLimitNote(STOCK_LIMIT.start),
    ],
  }
}
