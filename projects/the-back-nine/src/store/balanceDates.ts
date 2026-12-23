/**
 * src/store/balanceDates.ts: each account's balance has its own date (schema version 29; the build menu's "Fresh balances",
 * 2026-12-23). Pure.
 *
 * ONLY ENTERING A BALANCE MOVES ITS DATE. Before this, the one date was the plan's `savedAt`, which every save stamps: a
 * save of any other card made old balances look new. `balanceAsOf` is written here and nowhere else, by the two doors a
 * balance is entered through (the balances drawer and an account's own drawer).
 *
 * THE OLD FIGURE IS KEPT. A balance a newer one replaces goes on the account's `pastBalances`, with the day it had been
 * entered, for a later net worth history. A correction on the same day replaces the figure and adds no point.
 *
 * Days are LOCAL epoch days, `savedAt`'s unit (`currentEpochDay`, `src/ui/scenarioFromDraft.ts`). No params builder reads
 * either field: they are the household's bookkeeping, never an input to a run.
 */
import type { EnteredAccount, PastBalance } from '@shared/model'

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

const lineDollars = (a: EnteredAccount): string => JSON.stringify((a.holdings ?? []).map((h) => [h.kind, h.kind === 'fund' ? h.ticker : '', h.valueToday]))

/** Whether an edit entered a balance: the account's figure moved, or, on an account that lists what it holds before and
 *  after, the dollars on one of its lines did. A new account with a balance counts. A name, a deposit or a mix does not,
 *  and neither does a change in HOW the same balance is held (a list in place of a mix by hand, a bank account made
 *  another kind): with the total unchanged no figure was entered, and dating it today would make an old balance read as
 *  new, the rosy side. */
export function balanceFigureMoved(was: EnteredAccount | undefined, now: EnteredAccount): boolean {
  if (now.valueToday === undefined) return false
  if (was === undefined || was.valueToday !== now.valueToday) return true
  return was.holdings !== undefined && now.holdings !== undefined && lineDollars(was) !== lineDollars(now)
}

/** `now`, its balance entered on `today`: dated today, with the balance it replaces kept on the list. `was` is the
 *  account before the edit (undefined: a new account). The same figure entered again is an entry too: he looked. */
export function withBalanceEntered(was: EnteredAccount | undefined, now: EnteredAccount, today: number): EnteredAccount {
  if (now.valueToday === undefined) return now
  const replaced: PastBalance | undefined =
    was?.valueToday !== undefined && was.balanceAsOf !== undefined && was.balanceAsOf !== today ? { asOf: was.balanceAsOf, valueToday: was.valueToday } : undefined
  const past = replaced === undefined ? was?.pastBalances : [...(was?.pastBalances ?? []), replaced]
  const { pastBalances: _carried, ...rest } = now
  return { ...rest, balanceAsOf: today, ...(past !== undefined ? { pastBalances: past } : {}) }
}
