/**
 * src/ui/screens/investment/holdingsView.ts: Investment → Holdings, the page's facts (RightCapital's Holdings tab; his
 * build menu's "One table of everything you own", 2026-12-21). Pure: `Holdings.tsx` draws it and decides nothing.
 *
 * WHAT IT SAYS. Every holding in the accounts the household added, one row each, account by account in the order
 * entered: what it is, the account, its balance, and a cost basis and a gain or loss only where the row has a cost
 * basis. B9 keeps no share counts or prices (`docs/decisions/portfolio-holdings.md`), so the table has none.
 *
 * AN ACCOUNT HAS ONE OF THREE SHAPES, and each gets its rows, so no account is missing from the table: a list of
 * holdings (a row per line); one ticker (one row); percents entered by hand (one row that says so, with the mix as
 * typed). An account with no balance yet keeps its row and what it holds; its balance says "Not answered yet", it adds
 * nothing to the total, and a note names it first (`balancesOwedLine`, the other pages' own sentence).
 *
 * COST BASIS (insight 178: absent is "not said yet", never $0). Only a taxable account takes one (`takesBasis`); B9
 * asks none for a retirement account or an HSA, and a note says so. A line prints its OWN cost (`HoldingV17.basis`),
 * and a cash line's cost is its dollars, which a note says. A line with no cost of its own prints "Not answered yet"
 * where the account has no cost at all, and prints nothing where the household entered one cost for the whole account
 * (`EnteredAccount.basis`, the figure the run taxes by): that cost is never spread over the lines, and a note quotes it
 * with the account's gain. An account owes a cost exactly where the plan says it does (`basis` absent, Net Worth's own
 * rule). Where an older file's lines miss the account's balance, each line is shown by its share of the balance (as the
 * mix reads it) with no cost: a cost entered against the line's own dollars is not a cost of the share.
 *
 * MONEY HAS ONE GRAIN HERE (insight 146): an account's rounded balance is handed out over its lines by largest
 * remainder, so the rows add up to it and the total is Net Worth's own, to the dollar. A gain is the difference of the
 * two printed figures.
 */
import { countsHomeSale } from '@intake/longTermCare'
import { findBlendRow } from '@engine/reference/tickerBlend'
import { isSingleStock } from '@intake/householdMix'
import { KIND_TO_BUCKET, blendOf } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { takesBasis } from '../profile/drawers/accountFields'
import { accountName, balancesOwed } from './investmentView'

export interface HoldingRow {
  readonly key: string
  /** The ticker, "Cash", or how the account was entered. */
  readonly holding: string
  /** The fund's name, or what B9 reads the ticker as; empty where there is nothing to add. */
  readonly detail: string
  readonly account: string
  /** "$250,000", or "Not answered yet" on an account with no balance. */
  readonly balance: string
  /** "$150,000"; "Not answered yet" where a cost is owed; empty where none applies or the account holds one cost. */
  readonly cost: string
  /** "$100,000 gain", "$5,000 loss", "No gain or loss"; empty wherever `cost` is not a figure. */
  readonly gain: string
}

export type HoldingsView =
  | { readonly kind: 'words'; readonly words: readonly string[] }
  | {
      readonly kind: 'table'
      readonly rows: readonly HoldingRow[]
      /** The sum of the printed balances. */
      readonly total: string
      readonly notes: readonly string[]
    }

const money = (v: number): string => slots.workbenchFactDollars(formatMoney(v))
const cap = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

/** The gain or loss between two printed figures, in words. */
const gainWords = (balance: number, cost: number): string =>
  balance > cost ? slots.holdingsTableGain(money(balance - cost)) : balance < cost ? slots.holdingsTableLoss(money(cost - balance)) : copy.holdingsTableNoGain

/** A whole-dollar total handed out over its parts by largest remainder (the earlier part first on a tie), so the parts
 *  add up to it exactly: `wholePercents`' rule, for dollars. */
export function splitDollars(parts: readonly number[], total: number): number[] {
  const sum = parts.reduce((s, p) => s + p, 0)
  if (!(sum > 0)) return parts.map(() => 0)
  const raw = parts.map((p) => (p / sum) * total)
  const out = raw.map((r) => Math.floor(r + 1e-9))
  let missing = total - out.reduce((s, v) => s + v, 0)
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r + 1e-9) })).sort((a, b) => b.rem - a.rem || a.i - b.i)
  for (const { i } of order) {
    if (missing <= 0) break
    out[i] = out[i]! + 1
    missing -= 1
  }
  return out
}

/** What B9 reads a ticker as: the fund table's name, else the household's own answer for it. */
function tickerDetail(d: ScenarioDraft, ticker: string): string {
  const row = findBlendRow(ticker)
  if (row !== undefined) return row.name
  const theirs = d.tickerClassifications[ticker]
  if (theirs === undefined) return copy.holdingsTableUnknown
  return isSingleStock(theirs) ? copy.tickerWhatStock : copy.holdingsTableYourMix
}

/**
 * The page. `agedBalancesYear` is the year the balances were entered on a plan reopened in a later year, absent on a
 * fresh one.
 */
export function holdingsView(d: ScenarioDraft, agedBalancesYear: number | undefined): HoldingsView {
  if (d.enteredAccounts.length === 0) return { kind: 'words', words: [copy.holdingsTableNoAccounts] }
  const rows: HoldingRow[] = []
  let total = 0
  const wholeAccount: string[] = []
  const costOwed: EnteredAccount[] = []
  const scaled: EnteredAccount[] = []
  let noCostKind = false
  let cashCostRow = false
  // The taxable accounts' own sums, from the figure the run taxes by (the account's cost), each rounded first.
  let taxableBalance = 0
  let taxableCost = 0
  let taxableCount = 0
  let taxableOwesBalance = false

  d.enteredAccounts.forEach((a, i) => {
    const account = cap(accountName(d, a))
    const key = (n: number) => `${a.id ?? i}-${n}`
    const balance = a.valueToday
    const costApplies = takesBasis(a.kind)
    if (!costApplies) noCostKind = true
    if (KIND_TO_BUCKET[a.kind] === 'taxable') {
      // An account owes a cost exactly where the plan says so: no `basis` (Net Worth's rule, `missingRequiredFacts`').
      if (a.basis === undefined) costOwed.push(a)
      if (balance === undefined) taxableOwesBalance = true
      else if (a.basis !== undefined) {
        taxableCount += 1
        taxableBalance += Math.round(balance)
        taxableCost += Math.round(a.basis)
      }
    }
    /** One row for the whole account (one ticker, percents, or nothing answered): the account's own cost. With no
     *  balance yet it still says what the account holds and what it cost; it has no gain and adds nothing to the total. */
    const whole = (holding: string, detail: string): void => {
      const b = balance === undefined ? undefined : Math.round(balance)
      if (b !== undefined) total += b
      const cost = !costApplies ? null : a.basis === undefined ? undefined : Math.round(a.basis)
      rows.push({
        key: key(0),
        holding,
        detail,
        account,
        balance: b === undefined ? copy.profileNotAnswered : money(b),
        cost: cost === null ? '' : cost === undefined ? copy.profileNotAnswered : money(cost),
        gain: cost === null || cost === undefined || b === undefined ? '' : gainWords(b, cost),
      })
    }
    if (a.holdings !== undefined) {
      const lines = a.holdings
      const sum = lines.reduce((s, h) => s + h.valueToday, 0)
      const misses = balance !== undefined && Math.abs(sum - balance) >= 1
      if (misses) scaled.push(a)
      const ownCosts = lines.every((h) => h.kind === 'cash' || h.basis !== undefined)
      if (costApplies && !misses && !ownCosts && a.basis !== undefined && balance !== undefined) {
        wholeAccount.push(slots.holdingsTableWholeAccount(accountName(d, a), money(Math.round(a.basis)), gainWords(Math.round(balance), Math.round(a.basis))))
      }
      // The account's rounded balance over its lines, so the rows add up to what every other page prints for it.
      const dollars = balance === undefined ? null : splitDollars(lines.map((h) => h.valueToday), Math.round(balance))
      if (dollars !== null) total += dollars.reduce((s, v) => s + v, 0)
      lines.forEach((h, n) => {
        const b = dollars === null ? undefined : dollars[n]!
        // The line's own cost: a cash line's is its dollars. Null: no cost to show on this row.
        const cost = !costApplies || misses || b === undefined ? null : h.kind === 'cash' ? b : h.basis !== undefined ? Math.round(h.basis) : a.basis === undefined ? undefined : null
        if (h.kind === 'cash' && cost !== null) cashCostRow = true
        rows.push({
          key: key(n),
          holding: h.kind === 'cash' ? copy.holdingsTableCash : h.ticker,
          detail: h.kind === 'cash' ? '' : tickerDetail(d, h.ticker),
          account,
          balance: b === undefined ? copy.profileNotAnswered : money(b),
          cost: cost === null ? '' : cost === undefined ? copy.profileNotAnswered : money(cost),
          gain: cost === null || cost === undefined || b === undefined ? '' : gainWords(b, cost),
        })
      })
    } else if (a.ticker !== undefined) {
      whole(a.ticker, tickerDetail(d, a.ticker))
    } else if (a.manualBlend !== undefined) {
      // The mix as typed (Net Worth prints the same three figures), never re-rounded.
      const { stock, bond, cash } = blendOf(a.manualBlend)
      whole(copy.holdingsTableByPercents, slots.holdingsTableMix(stock, bond, cash))
    } else {
      whole(copy.profileNotAnswered, '')
    }
  })

  const names = (list: readonly EnteredAccount[]): string[] => list.map((a) => accountName(d, a))
  const owedBalances = balancesOwed(d)
  const anyTaxable = d.enteredAccounts.some((a) => takesBasis(a.kind))
  return {
    kind: 'table',
    rows,
    total: money(total),
    notes: [
      // What the total leaves out comes first.
      ...(owedBalances.length > 0 ? [slots.balancesOwedLine(owedBalances)] : []),
      // The taxable accounts together, only when every one of them has its balance and its cost.
      ...(taxableCount > 0 && costOwed.length === 0 && !taxableOwesBalance ? [slots.holdingsTableTaxable(taxableCount, money(taxableBalance), money(taxableCost), gainWords(taxableBalance, taxableCost))] : []),
      ...wholeAccount,
      ...(costOwed.length > 0 ? [slots.holdingsTableCostOwed(names(costOwed))] : []),
      ...(scaled.length > 0 ? [slots.holdingsTableScaled(names(scaled), scaled.length > 1)] : []),
      ...(anyTaxable ? [copy.holdingsTableCostIs] : []),
      ...(cashCostRow ? [copy.holdingsTableCashCost] : []),
      ...(noCostKind ? [copy.holdingsTableNoCostNote] : []),
      agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear),
      countsHomeSale(d) ? copy.snapshotInvestedStopgapSale : copy.snapshotInvestedStopgap,
    ],
  }
}
