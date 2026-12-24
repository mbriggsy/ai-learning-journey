/**
 * src/store/balanceDates.ts: each account's balance has its own date (schema version 29; the build menu's "Fresh balances",
 * 2026-12-23). Pure.
 *
 * ONLY ENTERING A BALANCE MOVES ITS DATE. Before this, the one date was the plan's `savedAt`, which every save stamps: a
 * save of any other card made old balances look new. A day is written here for the two doors a balance is entered through
 * (the balances drawer and an account's own drawer). A balance from before days existed gets one in two places, never
 * today's: a saved plan's as it opens, from its own save day (`draftFromScenario`), and a kept setup's as it is picked up
 * in a later year ({@link withUndatedFrom}, through `src/ui/planMove.ts`).
 *
 * THE OLD FIGURE IS KEPT. A balance a newer one replaces, or one he clears, goes on the account's `pastBalances`, with the
 * day it had been entered, and Balance Sheet's History reads them ({@link balanceHistory}). A correction on the same day replaces the figure and adds no point.
 *
 * Days are LOCAL epoch days, `savedAt`'s unit (`currentEpochDay`, `src/ui/scenarioFromDraft.ts`). No params builder reads
 * either field: they are the household's bookkeeping, never an input to a run.
 */
import { countedBalance, type DeletedAccount, type EnteredAccount, type PastBalance } from '@shared/model'

type Dated = Pick<EnteredAccount, 'balanceAsOf' | 'valueToday'>

/** The days of the balances that carry one. An account still owing its balance has none to date. */
const days = (accounts: readonly Dated[] | undefined): readonly number[] =>
  (accounts ?? []).flatMap((a) => (a.valueToday !== undefined && a.balanceAsOf !== undefined ? [a.balanceAsOf] : []))

/** The day the newest balance was entered, or undefined where no balance carries a date. */
export function newestBalanceDay(accounts: readonly Dated[] | undefined): number | undefined {
  const all = days(accounts)
  return all.length === 0 ? undefined : Math.max(...all)
}

/** The day the oldest balance was entered, or undefined where no balance carries a date. */
export function oldestBalanceDay(accounts: readonly Dated[] | undefined): number | undefined {
  const all = days(accounts)
  return all.length === 0 ? undefined : Math.min(...all)
}

/** What an account's lines hold, in dollars alone: no ticker, and in no order. A ticker corrected, or the same lines listed
 *  in another order, enters no balance. A line added or taken off does: the figures entered are not the same ones. */
const lineDollars = (a: EnteredAccount): string => JSON.stringify((a.holdings ?? []).map((h) => h.valueToday).sort((x, y) => x - y))

/** Whether an edit entered a balance: the account's figure moved, or, on an account that lists what it holds before and
 *  after, the dollars on its lines did ({@link lineDollars}). A new account with a balance counts. A name, a deposit, a
 *  ticker or a mix does not, and neither does a change in HOW the same balance is held (a list in place of a mix by hand,
 *  a bank account made another kind): with the total unchanged no figure was entered, and dating it today would make an old
 *  balance read as new, the rosy side. */
export function balanceFigureMoved(was: EnteredAccount | undefined, now: EnteredAccount): boolean {
  if (now.valueToday === undefined) return false
  if (was === undefined || was.valueToday !== now.valueToday) return true
  return was.holdings !== undefined && now.holdings !== undefined && lineDollars(was) !== lineDollars(now)
}

/** The past balances of an account whose balance changes on `today`: `was`'s own list, with the balance it held added where
 *  that one has an earlier day. One entered today is a correction and is not kept. */
function pastWith(was: EnteredAccount | undefined, today: number): { readonly pastBalances?: readonly PastBalance[] } {
  const replaced: PastBalance | undefined =
    was?.valueToday !== undefined && was.balanceAsOf !== undefined && was.balanceAsOf !== today ? { asOf: was.balanceAsOf, valueToday: was.valueToday } : undefined
  const past = replaced === undefined ? was?.pastBalances : [...(was?.pastBalances ?? []), replaced]
  return past !== undefined ? { pastBalances: past } : {}
}

/** `now`, its balance entered on `today`: dated today, with the balance it replaces kept on the list. `was` is the
 *  account before the edit (undefined: a new account). The same figure entered again is an entry too: he looked. */
export function withBalanceEntered(was: EnteredAccount | undefined, now: EnteredAccount, today: number): EnteredAccount {
  if (now.valueToday === undefined) return now
  const { pastBalances: _carried, ...rest } = now
  return { ...rest, balanceAsOf: today, ...pastWith(was, today) }
}

/** `now`, its balance cleared on `today` (a Savings drawer may leave one owed): the figure `was` held is kept on the list as
 *  a replaced one is, and its day goes with it, since an owed balance has none. */
export function withBalanceCleared(was: EnteredAccount, now: EnteredAccount, today: number): EnteredAccount {
  const { balanceAsOf: _day, pastBalances: _carried, ...rest } = now
  return { ...rest, ...pastWith(was, today) }
}

/** The accounts of a setup begun in `year`, each balance with no day on it dated that year's last day: it was entered in that
 *  year, before balances had days. The SAME list where every balance has its day. An account still owing its balance has
 *  none to date. */
export function withUndatedFrom(accounts: readonly EnteredAccount[], year: number): readonly EnteredAccount[] {
  const undated = (a: EnteredAccount): boolean => a.valueToday !== undefined && a.balanceAsOf === undefined
  const lastDay = Date.UTC(year, 11, 31) / 86_400_000
  return accounts.some(undated) ? accounts.map((a) => (undated(a) ? { ...a, balanceAsOf: lastDay } : a)) : accounts
}

/** Does the plan hold a balance entered before `year`? One with no day on it is from before balances had days, so it counts. */
export const holdsBalanceBefore = (accounts: readonly EnteredAccount[], year: number): boolean =>
  accounts.some((a) => a.valueToday !== undefined && (a.balanceAsOf === undefined || a.balanceAsOf < Date.UTC(year, 0, 1) / 86_400_000))

/** One point of the history: what every account held on the last day of a month on which a balance was entered or an account
 *  was deleted. */
export interface HistoryPoint {
  readonly day: number
  readonly total: number
  /** Why a total can jump with no money made or lost: the accounts first counted here (never on the first point, where all
   *  of them are), and the ones deleted since the point before. Each with what it held. */
  readonly joined: readonly { readonly account: EnteredAccount | DeletedAccount; readonly balance: number }[]
  readonly left: readonly { readonly account: DeletedAccount; readonly balance: number }[]
}

export interface BalanceHistory {
  /** Oldest first, one at most in a calendar month. */
  readonly points: readonly HistoryPoint[]
  /** The accounts holding money whose balance has no day, so no point counts them. */
  readonly undated: readonly EnteredAccount[]
}

/** A day number's calendar month, counted from year 0. The number is its own calendar, so it is read in UTC. */
const monthOf = (epochDay: number): number => {
  const t = new Date(epochDay * 86_400_000)
  return t.getUTCFullYear() * 12 + t.getUTCMonth()
}

/** Every balance of an account that has a day, oldest first; of two on one day the later in the list stands. A clock can be set
 *  back (a flight west, a wrong date put right), so a replaced balance can carry a later day than the one that replaced it.
 *  It is then read as of the newer one's day: the account's balance today is always its newest. */
export function datedBalances(a: Pick<EnteredAccount, 'balanceAsOf' | 'valueToday' | 'pastBalances'>): readonly PastBalance[] {
  const now = a.valueToday !== undefined && a.balanceAsOf !== undefined ? [{ asOf: a.balanceAsOf, valueToday: a.valueToday }] : []
  const last = now[0]?.asOf ?? Infinity
  return [...(a.pastBalances ?? []).map((b) => (b.asOf > last ? { ...b, asOf: last } : b)), ...now].sort((x, y) => x.asOf - y.asOf)
}

/** Whether a deleted account belongs in the history: it held a balance in an earlier month than `today`'s. One entered and
 *  deleted within a month is a typing mistake, and no point ever counted it for long. */
export const heldInEarlierMonth = (balances: readonly PastBalance[], today: number): boolean => balances.some((b) => monthOf(b.asOf) < monthOf(today))

/** What the accounts held over time. ONE POINT A MONTH, the month's last: a setup entered over three days is no climb. An
 *  account not entered again keeps its last balance, and a deleted one counts until the day it was deleted. Each balance is
 *  rounded to the dollar and then summed, as every total on the page is. Dollars are the day's own, never restated. */
export function balanceHistory(accounts: readonly EnteredAccount[], deleted: readonly DeletedAccount[] = []): BalanceHistory {
  const held = [
    ...accounts.map((account) => ({ account, balances: datedBalances(account), until: Infinity })),
    ...deleted.map((account) => ({ account, balances: [...account.balances].sort((x, y) => x.asOf - y.asOf), until: account.deletedOn })),
  ]
  const lastOfMonth = new Map<number, number>()
  for (const day of [...held.flatMap((h) => h.balances.map((b) => b.asOf)), ...deleted.map((d) => d.deletedOn)]) {
    const month = monthOf(day)
    lastOfMonth.set(month, Math.max(day, lastOfMonth.get(month) ?? day))
  }
  const newest = (balances: readonly PastBalance[], day: number): number | undefined => {
    const b = balances.findLast((x) => x.asOf <= day)
    return b === undefined ? undefined : Math.round(b.valueToday)
  }
  const at = (h: (typeof held)[number], day: number): number | undefined => (day >= h.until ? undefined : newest(h.balances, day))
  const days = [...lastOfMonth.values()].sort((x, y) => x - y)
  const points = days.map((day, i): HistoryPoint => {
    const before = days[i - 1]
    return {
      day,
      total: held.reduce((sum, h) => sum + (at(h, day) ?? 0), 0),
      joined:
        before === undefined
          ? []
          : held.flatMap((h) => {
              const balance = at(h, day)
              return balance !== undefined && newest(h.balances, before) === undefined ? [{ account: h.account, balance }] : []
            }),
      left:
        before === undefined
          ? []
          : deleted.flatMap((account) =>
              account.deletedOn > before && account.deletedOn <= day ? [{ account, balance: newest([...account.balances].sort((x, y) => x.asOf - y.asOf), day) ?? 0 }] : [],
            ),
    }
  })
  return { points, undated: accounts.filter((a) => a.balanceAsOf === undefined && countedBalance(a) > 0) }
}
