/**
 * src/ui/screens/dashboard/balanceSheetView.ts: Dashboard → Balance Sheet's one pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC16; ref 2.2; `rc-shell/balsheet-01.png`). `BalanceSheet.tsx` draws what this
 * returns and decides nothing.
 *
 * WHAT IT SHOWS. Three folder tabs:
 * - Current: the headline "Your invested accounts total $X" with the balances' premise beside it (Snapshot's own line,
 *   with the aged-balances year where the plan was saved in an earlier year), one column per kind (taxable, pre-tax, Roth,
 *   HSA), each named on the axis with its balance printed, then the stopgap lines; the DETAILS handle opens the kinds'
 *   breakdown under the panel (RightCapital's pull tab), each kind and the total as label and value, then the premise and
 *   the stopgap lines.
 * - Details: the accounts by kind, each kind's total over its accounts, each account named by its owner and kind.
 * - History (RightCapital's Historical): what the accounts held, one point for each month in which he entered a balance or
 *   deleted an account (`balanceHistory`), as a line and a table under it. Each total is in the dollars of its own day. It
 *   is the accounts alone, never net worth: B9 keeps no past loan balance and no past home value, and the tab says so. An
 *   account he deleted still counts up to its last day; the tab lists each, with a Delete for one kept by mistake.
 * THE LOANS (gap 4's U13, R9): a plan holding a loan lists a Loans group after the invested kinds, in the Details tab and
 * in the Current tab's breakdown (and on the empty page, which has no kinds): each loan by its name, whose it is and the
 * month its balance was read, its balance in parentheses, and the group's total in parentheses. Never a liabilities bar.
 * The headline stays the invested accounts' total.
 * NET WORTH TODAY (2026-12-24): the accounts, each home owned today, less the loans, as rows on Current, every figure
 * `netWorthToday`'s (`@intake/netWorth`). Only where the plan holds a figure for a home owned today: without one, a total net
 * of the loans would read poorer than the household is. Until then one line asks for the home.
 *
 * ONE FIGURE, ONE DERIVATION: the kinds and their total are `investedKinds` (Snapshot's Invested accounts card's split:
 * each account rounded to the dollar, then summed), and the accounts, the premise and the stopgap lines are Net Worth's
 * own (`netWorthView`), word for word, the loans' rows too, so this page never prints a third wording of a line two pages already carry
 * (insights 078, 170). Every figure is one the household entered (a fact, so no "~").
 *
 * READ-ONLY (plan 4.0): the page's one door (to Profile → Net Worth, where accounts are added and changed) and History's
 * Deletes, the page's only writes, are drawn only on a tab that can write.
 */
import { KIND_TO_BUCKET } from '@intake/intakeMap'
import { holdsHomeFigure, netWorthToday } from '@intake/netWorth'
import { owesBalance } from '@shared/model'
import { balanceHistory, type HistoryPoint } from '@store/balanceDates'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildYTicks, niceLattice, type YTick } from '@viz/bandData'
import type { HistoryLinePoint } from '@viz/charts/historyOptions'
import type { KindBar } from '@viz/charts/kindBarsOptions'
import { copy, slots } from '../../copy'
import { formatEnteredDollar, mmAxisFormatterFor } from '../../money'
import { BUCKET_LOOK, accountName, balancesOwed } from '../investment/investmentView'
import { formatEpochDay } from '../profile/drawers/balancesFields'
import { wallMonth } from '../profile/drawers/loanFields'
import { netWorthView } from '../profile/profileView'
import { INVESTED_LABEL, investedKinds, type InvestedKindId } from './snapshotView'

export type BalanceTab = 'current' | 'details' | 'history'

export interface BalanceRow {
  readonly label: string
  readonly value: string
}

export interface BalanceDetailsGroup {
  readonly id: InvestedKindId
  readonly name: string
  readonly total: string
  readonly accounts: readonly { readonly id: string; readonly name: string; readonly balance: string }[]
}

/** The Loans group (gap 4's U13): Net Worth's own rows, each a debt in parentheses as of its read month. */
export interface BalanceLoans {
  readonly title: string
  /** The loans' total, in parentheses. */
  readonly total: string
  readonly rows: readonly { readonly id: string; readonly name: string; readonly meta: string; readonly balance: string }[]
}

/** Net worth today, as rows: the accounts, each home, the loans, and the total (absent where it can't be given; `notes` say why). */
export interface BalanceNetWorth {
  readonly title: string
  readonly rows: readonly BalanceRow[]
  readonly total: BalanceRow | null
  readonly notes: readonly string[]
}

/** The door to Profile → Net Worth; absent on a read-only tab. */
export interface BalanceDoor {
  readonly label: string
}

/** One row of History's table. */
export interface HistoryRow {
  readonly id: number
  readonly day: string
  readonly total: string
  readonly change: string
  /** The accounts first counted here and the ones deleted, in words. */
  readonly notes: readonly string[]
}

/** The History tab. */
export type BalanceHistoryView =
  | { readonly kind: 'none'; readonly words: string }
  | {
      readonly kind: 'points'
      readonly title: string
      /** One point only: its day and total in a sentence, and when the next one comes. No chart, and no table of one row. */
      readonly only: string | null
      /** Null with one point, or where every total is $0. */
      readonly chart: { readonly points: readonly HistoryLinePoint[]; readonly ticks: readonly YTick[]; readonly description: string } | null
      /** Newest first; empty with one point. */
      readonly rows: readonly HistoryRow[]
      readonly notes: readonly string[]
      /** The accounts he deleted, in the saved list's own order (`index`, which its Delete names). */
      readonly deleted: readonly { readonly index: number; readonly name: string; readonly meta: string }[]
      readonly canDelete: boolean
    }

export type BalanceSheetView =
  | {
      /** No accounts entered, or none with a balance yet: the words, the stopgap lines, the door. */
      readonly kind: 'empty'
      readonly intro: string
      readonly words: string
      /** The plan's loans, or null with none. */
      readonly loans: BalanceLoans | null
      readonly netWorth: BalanceNetWorth | null
      readonly notes: readonly string[]
      readonly door: BalanceDoor | null
      /** Shown beside Current where it holds a point: deleting his last account never hides what it held. */
      readonly history: BalanceHistoryView
    }
  | {
      readonly kind: 'kinds'
      readonly intro: string
      /** "Your invested accounts total $X". */
      readonly headline: string
      readonly total: number
      /** The balances' premise, beside the headline (Snapshot's and Net Worth's line, aged year included). */
      readonly asEntered: string
      /** The bars, or null where every account holds $0 (`zeroWords` then says so). */
      readonly chart: { readonly bars: readonly KindBar[]; readonly ticks: readonly YTick[]; readonly title: string; readonly description: string } | null
      readonly zeroWords: string | null
      readonly netWorth: BalanceNetWorth | null
      /** The DETAILS handle's breakdown: each kind and the total, then the premise and the stopgap lines under its list
       *  (Snapshot's Invested accounts card prints both inside its list's card; on the phone this is a full-screen sheet,
       *  so the figures never stand without the words that qualify them). The same strings as `asEntered` and `notes`. */
      readonly breakdown: {
        readonly title: string
        readonly rows: readonly BalanceRow[]
        readonly total: BalanceRow
        /** After the invested total: the plan's loans, or null with none. */
        readonly loans: BalanceLoans | null
        readonly notes: readonly string[]
      }
      /** The Details tab: each kind with accounts, its accounts by owner, then the loans (null with none). */
      readonly details: { readonly title: string; readonly groups: readonly BalanceDetailsGroup[]; readonly loans: BalanceLoans | null }
      /** The stopgap lines (what B9 does not hold yet), under the chart and under the accounts. */
      readonly notes: readonly string[]
      readonly door: BalanceDoor | null
      readonly history: BalanceHistoryView
    }

const dollars = (v: number): string => `$${formatEnteredDollar(v)}`

/** A total's change from the point before, signed in the figure itself, so no colour has to say which way it went. */
const changeWords = (delta: number): string => (delta === 0 ? copy.balanceHistoryNoChange : `${delta > 0 ? '+' : '\u2212'}${dollars(Math.abs(delta))}`)

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function historyView(d: ScenarioDraft, readOnly: boolean): BalanceHistoryView {
  const gone = d.deletedAccounts ?? []
  const { points, undated } = balanceHistory(d.enteredAccounts, gone)
  const last = points.at(-1)
  if (last === undefined) return { kind: 'none', words: copy.balanceHistoryNone }
  const nameOf = (a: HistoryPoint['joined'][number]['account']): string => ('deletedOn' in a ? a.name : accountName(d, a))
  const several = points.length > 1
  const lattice = niceLattice(Math.max(...points.map((p) => p.total)))
  const deleted = gone.map((a, index) => ({
    index,
    name: a.name,
    meta: slots.balanceHistoryDeletedMeta(copy[INVESTED_LABEL[KIND_TO_BUCKET[a.kind]]], formatEpochDay(a.deletedOn), dollars(Math.round(a.balances.reduce((x, y) => (y.asOf >= x.asOf ? y : x)).valueToday))),
  }))
  // What the totals leave out, by name: an account with money and no day, and one that has never had a balance. One whose
  // balance he cleared still counts at its last kept one, and is named for that.
  const owing = d.enteredAccounts.filter(owesBalance)
  const never = owing.filter((a) => a.pastBalances === undefined).map((a) => accountName(d, a))
  const cleared = owing.filter((a) => a.pastBalances !== undefined).map((a) => accountName(d, a))
  const leftOut = [...(undated.length > 0 ? [slots.balanceHistoryUndated(undated.map((a) => accountName(d, a)))] : []), ...(never.length > 0 ? [slots.balancesOwedLine(never)] : [])]
  return {
    kind: 'points',
    title: copy.balanceHistoryTitle,
    only: several ? null : slots.balanceHistoryOnly(formatEpochDay(last.day), dollars(last.total), leftOut.length === 0),
    chart:
      !several || lattice.intervals < 1
        ? null
        : {
            description: copy.balanceHistoryDescription,
            ticks: buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)),
            points: points.map((p) => ({
              day: p.day,
              total: p.total,
              figure: dollars(p.total),
              month: MONTH.format(new Date(p.day * 86_400_000)),
              words: slots.balanceHistoryPoint(formatEpochDay(p.day), dollars(p.total)),
            })),
          },
    rows: several
      ? points
          .map((p, i) => ({
            id: p.day,
            day: formatEpochDay(p.day),
            total: dollars(p.total),
            change: i === 0 ? copy.balanceHistoryFirst : changeWords(p.total - points[i - 1]!.total),
            notes: [
              ...p.joined.map((j) => slots.balanceHistoryJoined(nameOf(j.account), dollars(j.balance))),
              ...p.left.map((l) => slots.balanceHistoryLeft(l.account.name, dollars(l.balance))),
            ],
          }))
          .reverse()
      : [],
    notes: [
      ...leftOut,
      ...(cleared.length > 0 ? [slots.balanceHistoryCleared(cleared)] : []),
      ...(several ? [copy.balanceHistoryKeeps, copy.balanceHistoryChange] : []),
      copy.balanceHistoryDollars,
      holdsHomeFigure(d) ? `${copy.balanceHistoryLeavesOut} ${copy.balanceHistoryNotAll}` : copy.balanceHistoryLeavesOut,
      ...(gone.some((a) => KIND_TO_BUCKET[a.kind] === 'taxable') ? [copy.investBucketTaxableHolds] : []),
    ],
    deleted,
    canDelete: !readOnly,
  }
}

function netWorthRows(d: ScenarioDraft, owedLine: string | null): BalanceNetWorth | null {
  const today = netWorthToday(d, wallMonth())
  if (today === null) return null
  return {
    title: copy.netWorthTodayTitle,
    rows: [
      { label: copy.netWorthTodayAccounts, value: dollars(today.accounts) },
      ...today.homes.map((h) => ({ label: h.kind === 'kept' ? copy.netWorthTodayKept : h.kind === 'dated' ? slots.netWorthColSale(h.name!) : copy.careSaleName, value: dollars(Math.round(h.worthReal)) })),
      ...((d.loans ?? []).length > 0 ? [{ label: copy.netWorthLoans, value: slots.netWorthDebt(dollars(today.loansTotal)) }] : []),
    ],
    total: today.total === null ? null : { label: copy.netWorthTotal, value: today.total < 0 ? slots.netWorthDebt(dollars(-today.total)) : dollars(today.total) },
    notes: [
      ...(owedLine !== null ? [owedLine] : []),
      ...(today.passedSale !== null ? [slots.netWorthTodayPassedSale(today.passedSale.name, today.passedSale.year)] : []),
      ...(d.homeKept === undefined ? [copy.netWorthOtherHome] : d.homeKept.worthReal > 0 ? [slots.netWorthTodayEntered(formatEpochDay(d.homeKept.asOf))] : []),
      ...today.later.map((h) => slots.netWorthTodayBoughtAfter(h.name!, h.boughtAfter!)),
      ...(today.homes.some((h) => h.kind !== 'kept' && h.noCare !== true) ? [copy.netWorthTodayPrices] : []),
      ...(today.homes.some((h) => h.noCare === true) ? [copy.netWorthNoCareOne] : []),
      copy.netWorthLoansOnly,
      copy.netWorthBeforeTax,
      copy.netWorthLeavesOut,
    ],
  }
}

export function balanceSheetView(d: ScenarioDraft, agedBalancesYear: number | undefined, readOnly: boolean): BalanceSheetView {
  const worth = netWorthView(d, agedBalancesYear, readOnly)
  // Net Worth's lines: the premise first, then the stopgap lines (its own docblock's order).
  const [asEntered, ...lines] = worth.notes
  const always = [...lines, ...(readOnly || holdsHomeFigure(d) ? [] : [copy.balanceSheetHomeAsk])]
  // An account still owing its balance counts $0 in every figure here, so the page names it (note 27).
  const owed = balancesOwed(d)
  const owedLine = owed.length > 0 ? slots.balancesOwedLine(owed) : null
  const stopgaps = owedLine === null ? always : [owedLine, ...always]
  const history = historyView(d, readOnly)
  const netWorth = netWorthRows(d, owedLine)
  const door = readOnly ? null : { label: copy.balanceSheetChangeAccounts }
  const loans: BalanceLoans | null =
    worth.loans.rows.length === 0
      ? null
      : { title: worth.loans.label, total: worth.loans.total, rows: worth.loans.rows.map((r) => ({ id: r.id, name: r.name, meta: r.meta, balance: r.balance })) }
  if (d.enteredAccounts.length === 0) {
    return { kind: 'empty', intro: copy.balanceSheetIntro, words: copy.profileNetWorthNoAccountsReadOnly, loans, netWorth, notes: stopgaps, door, history }
  }
  const { kinds, total } = investedKinds(d)
  // Nothing counted yet and a balance owed: never "your accounts total $0".
  if (owedLine !== null && total === 0) {
    return { kind: 'empty', intro: copy.balanceSheetIntro, words: owedLine, loans, netWorth, notes: always, door, history }
  }
  const max = Math.max(...kinds.map((k) => k.value))
  const lattice = niceLattice(max)
  const chart =
    lattice.intervals < 1
      ? null
      : {
          title: copy.balanceSheetChartTitle,
          description: copy.balanceSheetDescription,
          ticks: buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)),
          bars: kinds.map(
            (k): KindBar => ({
              id: k.id,
              name: k.label,
              value: k.value,
              figure: dollars(k.value),
              colorIndex: BUCKET_LOOK[k.id].colorIndex,
              pattern: BUCKET_LOOK[k.id].pattern,
              point: slots.taxAllocPoint(k.label, dollars(k.value)),
            }),
          ),
        }
  // Each account's row from Net Worth, grouped by its kind, the first person's accounts before the second's.
  const rowById = new Map(worth.investment.rows.map((r) => [r.id, r]))
  const groups = kinds.flatMap((k): BalanceDetailsGroup[] => {
    const accounts = d.enteredAccounts
      .map((a, index) => ({ a, index }))
      .filter(({ a }) => KIND_TO_BUCKET[a.kind] === k.id)
      .sort((x, y) => x.a.ownerIndex - y.a.ownerIndex || x.index - y.index)
      .map(({ index }) => {
        const row = rowById.get(`account-${index}`)!
        return { id: row.id, name: row.name, balance: row.balance }
      })
    return accounts.length === 0 ? [] : [{ id: k.id, name: k.label, total: dollars(k.value), accounts }]
  })
  return {
    kind: 'kinds',
    intro: copy.balanceSheetIntro,
    headline: slots.balanceSheetTotal(dollars(total)),
    total,
    asEntered: asEntered!,
    chart,
    zeroWords: chart === null ? copy.balanceSheetZero : null,
    netWorth,
    breakdown: {
      title: copy.snapshotInvestedTitle,
      rows: kinds.map((k) => ({ label: k.label, value: dollars(k.value) })),
      total: { label: copy.snapshotInvestedTotal, value: dollars(total) },
      loans,
      notes: [asEntered!, ...stopgaps],
    },
    details: { title: copy.balanceSheetDetailsTitle, groups, loans },
    notes: stopgaps,
    door,
    history,
  }
}
