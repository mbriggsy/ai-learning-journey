/**
 * src/ui/screens/investment/holdingsView.ts: Investment → Holdings, the page's facts (RightCapital's Holdings tab; his
 * build menu's "One table of everything you own", 2026-12-21). Pure: `Holdings.tsx` draws it and decides nothing.
 *
 * WHAT IT SAYS. Every holding the household entered, one row each, account by account in the order entered: what it is,
 * the account, its balance, and a cost basis and a gain or loss ONLY where a cost basis was entered. B9 keeps no share
 * counts or prices (`docs/decisions/portfolio-holdings.md`), so the table has none.
 *
 * AN ACCOUNT HAS ONE OF THREE SHAPES, and each gets its rows, so no account is missing from the table: a list of
 * holdings (a row per line); one ticker (one row); percents entered by hand (one row that says so, with the mix). An
 * account with no balance yet gets a row that says so.
 *
 * COST BASIS (insight 178: absent is "not said yet", never $0). Only a taxable account takes one (`takesBasis`); a
 * retirement account's or an HSA's rows show none, and a note says why. A line prints its OWN cost (`HoldingV17.basis`),
 * and a cash line's cost is its dollars. A line with no cost of its own prints "Not answered yet" where the account has
 * no cost at all, and prints nothing where the household entered one cost for the whole account (`EnteredAccount.basis`,
 * the figure the run taxes by): that cost is never spread over the lines, and a note quotes it with the account's gain.
 * Where an older file's lines miss the account's balance, each line is shown by its share of the balance (as the mix
 * reads it) with no cost: a cost entered against the line's own dollars is not a cost of the share.
 *
 * MONEY HAS ONE GRAIN HERE (insight 146): balance and cost are each rounded to the dollar, the gain is the difference of
 * the two printed figures, and the total is the sum of the printed balances.
 */
import { findBlendRow } from '@engine/reference/tickerBlend'
import { isSingleStock } from '@intake/householdMix'
import { KIND_TO_BUCKET, blendOf } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { takesBasis } from '../profile/drawers/accountFields'
import { accountName, wholePercents } from './investmentView'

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
  // The taxable accounts' own sums, from the figure the run taxes by (the account's cost), each rounded first.
  let taxableBalance = 0
  let taxableCost = 0
  let taxableCount = 0

  d.enteredAccounts.forEach((a, i) => {
    const account = cap(accountName(d, a))
    const key = (n: number) => `${a.id ?? i}-${n}`
    const balance = a.valueToday
    if (balance === undefined) {
      rows.push({ key: key(0), holding: copy.profileNotAnswered, detail: '', account, balance: copy.profileNotAnswered, cost: '', gain: '' })
      return
    }
    const costApplies = takesBasis(a.kind)
    if (!costApplies) noCostKind = true
    if (KIND_TO_BUCKET[a.kind] === 'taxable') {
      // The account's cost: the one the plan taxes by, else its lines' own where every line has one (a cash line's is
      // its dollars, so a bank account never owes a cost) and the lines add up to the balance.
      const lines = a.holdings
      const linesAddUp = lines !== undefined && Math.abs(lines.reduce((s, h) => s + h.valueToday, 0) - balance) < 1
      const linesCost =
        lines !== undefined && linesAddUp && lines.every((h) => h.kind === 'cash' || h.basis !== undefined)
          ? lines.reduce((s, h) => s + (h.kind === 'cash' ? h.valueToday : (h.basis ?? 0)), 0)
          : undefined
      const accountCost = a.basis ?? linesCost
      if (accountCost === undefined) costOwed.push(a)
      else {
        taxableCount += 1
        taxableBalance += Math.round(balance)
        taxableCost += Math.round(accountCost)
      }
    }
    /** One row for the whole account (one ticker, or percents): the account's own cost. */
    const whole = (holding: string, detail: string): void => {
      const b = Math.round(balance)
      total += b
      const cost = !costApplies ? null : a.basis === undefined ? undefined : Math.round(a.basis)
      rows.push({
        key: key(0),
        holding,
        detail,
        account,
        balance: money(b),
        cost: cost === null ? '' : cost === undefined ? copy.profileNotAnswered : money(cost),
        gain: cost === null || cost === undefined ? '' : gainWords(b, cost),
      })
    }
    if (a.holdings !== undefined) {
      const sum = a.holdings.reduce((s, h) => s + h.valueToday, 0)
      const misses = Math.abs(sum - balance) >= 1
      if (misses) scaled.push(a)
      const ownCosts = a.holdings.every((h) => h.kind === 'cash' || h.basis !== undefined)
      if (costApplies && !misses && !ownCosts && a.basis !== undefined) wholeAccount.push(slots.holdingsTableWholeAccount(accountName(d, a), money(Math.round(a.basis)), gainWords(Math.round(balance), Math.round(a.basis))))
      a.holdings.forEach((h, n) => {
        const b = Math.round(sum > 0 ? (h.valueToday / sum) * balance : 0)
        total += b
        // The line's own cost: a cash line's is its dollars. Null: no cost to show on this row.
        const cost = !costApplies || misses ? null : h.kind === 'cash' ? b : h.basis !== undefined ? Math.round(h.basis) : a.basis === undefined ? undefined : null
        rows.push({
          key: key(n),
          holding: h.kind === 'cash' ? copy.holdingsTableCash : h.ticker,
          detail: h.kind === 'cash' ? '' : tickerDetail(d, h.ticker),
          account,
          balance: money(b),
          cost: cost === null ? '' : cost === undefined ? copy.profileNotAnswered : money(cost),
          gain: cost === null || cost === undefined ? '' : gainWords(b, cost),
        })
      })
    } else if (a.ticker !== undefined) {
      whole(a.ticker, tickerDetail(d, a.ticker))
    } else if (a.manualBlend !== undefined) {
      const { stock, bond, cash } = blendOf(a.manualBlend)
      const sum = stock + bond + cash
      const [s, b, c] = sum > 0 ? wholePercents([stock / sum, bond / sum, cash / sum]) : [0, 0, 0]
      whole(copy.holdingsTableByPercents, slots.holdingsTableMix(s!, b!, c!))
    } else {
      whole(copy.profileNotAnswered, '')
    }
  })

  const names = (list: readonly EnteredAccount[]): string[] => list.map((a) => accountName(d, a))
  return {
    kind: 'table',
    rows,
    total: money(total),
    notes: [
      ...(taxableCount > 0 && costOwed.length === 0 ? [slots.holdingsTableTaxable(money(taxableBalance), money(taxableCost), gainWords(taxableBalance, taxableCost))] : []),
      ...wholeAccount,
      ...(costOwed.length > 0 ? [slots.holdingsTableCostOwed(names(costOwed))] : []),
      ...(scaled.length > 0 ? [slots.holdingsTableScaled(names(scaled), scaled.length > 1)] : []),
      ...(noCostKind ? [copy.holdingsTableNoCostNote] : []),
      agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear),
    ],
  }
}
