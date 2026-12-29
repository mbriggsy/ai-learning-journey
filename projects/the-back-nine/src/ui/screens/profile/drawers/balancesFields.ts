/**
 * src/ui/screens/profile/drawers/balancesFields.ts: the balances drawer's pure half, and the rule an account's own drawer
 * follows for a balance (the build menu's "Fresh balances, and moving your plan to the new year", 2026-12-23).
 *
 * ONE LIST, EVERY ACCOUNT. Each row shows the account's last balance and the day he entered it, with a BLANK box: an
 * account held as one figure has one box, an account that lists what it holds has one per line and one for cash. The
 * boxes start blank on purpose: a box that opens on the old figure can't tell "the same as before" from "not looked at"
 * (the kit's money box commits nothing while its text is unchanged).
 *
 * A SAVED PLAN MOVES TO A LATER YEAR HERE, AND ONLY HERE, WITH EVERY BALANCE ENTERED. A saved plan's first year never
 * moved, so a balance entered the next year was read as the first year's money, and a worker's pay, deposits and growth
 * since then were counted twice (the register's Tier 0 *A saved plan's first year never moves…*). The mirror is as
 * wrong: a plan moved with an old balance left in it reads last year's money as this year's, and for a retired couple
 * that skips a year of withdrawals, the rosy side (the plan readers' find, 2026-12-23). So:
 *  - in the plan's own year, a box left blank keeps its balance and its date;
 *  - in a later year, this drawer's Save owes every box, then moves the plan (`movedToYear`). The same figure entered again
 *    is an entry: he looked. An inherited IRA's balance is owed like any other (left out, money he took from it into another
 *    account was counted in both: the review's finding 2). Its yearly questions stay in its own drawer: the plan names
 *    them as still needed after the move, and no answer runs until they are in;
 *  - an account's own drawer never takes a balance into a saved plan that is behind the calendar. It says where to go
 *    (`buildAccountSave`). Every other edit there is as before.
 *
 * THE EDIT FIRST, THEN THE MOVE. Each account is written by its own drawer's Save rule (`buildAccountEdit`) on the plan AS
 * IT STOOD, then the whole plan moves. The move never touches an account, so the order changes no figure, and a deposit
 * the new age alone puts over its limit is not refused on a balance box that can't fix it. The moved plan with no edit
 * is the `base` the drawer frame judges the edit against (`saveEdit`): what the new year alone trips is left to its own
 * card, and named in the drawer before he saves (`moveChecks`).
 *
 * AN ACCOUNT THAT HOLDS NOTHING. A bank account, or one held by its lines, can't be saved at $0 (`readHoldings`), so its
 * refusal here says what to do instead: delete it. One held as one figure takes $0.
 */
import { canonicalIdentityToken, type EnteredAccount } from '@shared/model'
import { isBankAccount } from '@intake/accountKinds'
import { nobodyOnMarketplace, showsCoverBeforeMedicare } from '@intake/intakeMap'
import { carriedCover, carriedPrices, coverPriced } from '@intake/marketplaceFigures'
import { loansPaidEarlyBetween } from '@intake/loanSchedule'
import { mixPathPassed } from '@intake/mixPath'
import { oneOffsInYear, purchasesLeftBehind, purchaseYears } from '@intake/purchases'
import { balanceFigureMoved, withBalanceCleared, withBalanceEntered } from '@store/balanceDates'
import { epochDayToCalendarYear } from '@store/staleness'
import type { ScenarioDraft } from '@store/memoryModel'
import { movedToYear } from '../../../planMove'
import type { BalancesYear } from '../../../resultSave'
import { copy, slots } from '../../../copy'
import { accountName } from '../../investment/investmentView'
import { placeOf, runsOn } from '../forOne'
import { accountFormFromDraft, buildAccountEdit, type AccountDrawerForm, type AccountField } from './accountFields'
import { problemsBroughtIn, type FieldErrors } from './drawerSave'

/** A box's name in the form: the account's place in the plan, then which of its figures. */
export type BalanceBoxId = `${number}:value` | `${number}:cash` | `${number}:line:${number}`

export interface BalanceBox {
  readonly id: BalanceBoxId
  /** What the box holds: "Balance", "Cash", or a line's ticker. */
  readonly label: string
  /** The figure it holds now; undefined where there is none yet (a balance still owed, an account with no cash). */
  readonly was: number | undefined
}

export interface BalanceRow {
  readonly index: number
  readonly name: string
  /** `one`: one figure. `lines`: a box for each line and one for cash. */
  readonly how: 'one' | 'lines'
  /** The account's balance now; undefined while it is still owed. */
  readonly was: number | undefined
  /** The day that balance was entered (a local epoch day); undefined where it carries no date. */
  readonly asOf: number | undefined
  readonly boxes: readonly BalanceBox[]
  /** An inherited IRA's: the year its yearly figures are for. A move past it asks for them again, in the account's own drawer. */
  readonly yearlyFor?: number
  /** It went to someone else when one of the two passed: no run counts it, so a move owes no balance for it. */
  readonly gone?: true
}

/** What he has entered: a figure for each box he filled. A box left blank is absent or undefined. */
export type BalancesForm = Readonly<Partial<Record<BalanceBoxId, number | undefined>>>

/** The drawer's rows, in the plan's order. */
export function balanceRows(d: ScenarioDraft): readonly BalanceRow[] {
  return d.enteredAccounts.map((a, index): BalanceRow => {
    const row = { index, name: accountName(d, a), was: a.valueToday, asOf: a.balanceAsOf, ...(a.inherited !== undefined ? { yearlyFor: a.inherited.askedYear } : {}), ...(placeOf(d, 'accountFrom', index) < 0 ? { gone: true as const } : {}) }
    if (isBankAccount(a)) return { ...row, how: 'one', boxes: [{ id: `${index}:cash`, label: copy.balancesBoxBalance, was: a.valueToday }] }
    if (a.holdings === undefined) return { ...row, how: 'one', boxes: [{ id: `${index}:value`, label: copy.balancesBoxBalance, was: a.valueToday }] }
    const funds = a.holdings.filter((h) => h.kind === 'fund')
    const cash = a.holdings.filter((h) => h.kind === 'cash')
    return {
      ...row,
      how: 'lines',
      boxes: [
        ...funds.map((h, k): BalanceBox => ({ id: `${index}:line:${k}`, label: h.ticker, was: h.valueToday })),
        { id: `${index}:cash`, label: copy.balancesBoxCash, was: cash.length === 0 ? undefined : cash.reduce((s, h) => s + h.valueToday, 0) },
      ],
    }
  })
}

/** A balance's day as the drawer and Net Worth print it ("December 20, 2026"). The day number is its own calendar
 *  (`epochDayToCalendarYear`'s note), so it is read in UTC, never shifted by the reader's time zone. */
export const formatEpochDay = (epochDay: number): string =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(epochDay * 86_400_000))

/** The year Save would move the plan to: today's, where it is past the plan's first year. Null: Save moves nothing. */
export const movesToYear = (d: Pick<ScenarioDraft, 'startCalendarYear'>, todayEpochDay: number): number | null => {
  const year = epochDayToCalendarYear(todayEpochDay)
  return year > d.startCalendarYear ? year : null
}

/** The health prices he entered for an earlier year than the plan's first, in a sentence: B9 runs its own for the new year. */
export function pricesCarried(run: ScenarioDraft, moved: boolean): readonly string[] {
  const other = run.people.flatMap((p, i) => (p.currentAge === undefined || coverPriced(run, i) ? (carriedCover(run, i) ?? []) : []))[0]
  const prices = other ?? (showsCoverBeforeMedicare(run) && !nobodyOnMarketplace(run) ? carriedPrices(run) : null)
  return prices === null ? [] : [slots.balancesMoveCheckPrices(prices.from, run.startCalendarYear, other !== undefined, moved)]
}

/**
 * What the drawer tells him to check before a move to `year`, beyond pay, spending and deposits (`balancesMoveCheck`):
 *  - health prices he entered himself, the marketplace's or another plan's: B9 works the new year's out from them
 *    (`marketplaceFigures.ts`), and his own new prices are better (B9's own follow by themselves and are never stored);
 *  - a mix that changes over the years. It starts from the accounts' own mix, which a move leaves as he last entered it.
 *    One that is over by `year` runs no more: B9 then holds that mix for life, often more stocks than he planned, so the
 *    Goals card's own words for it are said here, before he saves (the review's finding 5);
 *  - a purchase he was to pay for in a year the move passes: the moved plan never charges it, so he is asked whether he paid;
 *  - a loan he was to pay off early in one: the same;
 *  - each fact the new year alone puts against a rule on another card (a deposit over a new age's limit), in the frame's
 *    own words for a problem elsewhere. Save does not refuse on these; the card they sit on does, when he opens it.
 */
export function moveChecks(d: ScenarioDraft, year: number): readonly string[] {
  const moved = movedToYear(d, year, 'drawer')
  // The new year's prices and problems are the run's: with one of them passed, nothing of theirs is asked again.
  const run = runsOn(moved)
  const lines = [
    ...pricesCarried(run, false),
    ...(d.mixPath === undefined
      ? []
      : [mixPathPassed(moved) ? slots.balancesMoveTrips(copy.balancesMoveYourMix, slots.mixPathPassed(d.mixPath.byYear, year)) : slots.balancesMoveCheckMix(year)]),
    ...purchasesLeftBehind(d, year).map((p) => slots.balancesMovePurchase(p.purchase.name, p.years, p.later, p.purchase.everyYears !== undefined)),
    ...loansPaidEarlyBetween(d.loans, d.startCalendarYear, year).map((l) => slots.balancesMoveLoan(l.name, l.payoffYear)),
    ...problemsBroughtIn(runsOn(d), run).map((p) => slots.balancesMoveTrips(p.place, p.words)),
  ]
  return [...new Set(lines)]
}

/** What the drawer says in any year about the figures a new balance does not bring with it. `year`: the plan's first year once
 *  this drawer has saved. */
export function balancesNotes(d: ScenarioDraft, year: number): readonly string[] {
  const rows = balanceRows(d)
  return [
    // A brokerage account held as one figure keeps the cost basis he entered; held by lines, each line keeps its own.
    ...(d.enteredAccounts.some((a) => a.kind === 'brokerage' && !isBankAccount(a)) ? [copy.balancesNoteBasis] : []),
    ...(rows.some((r) => r.how === 'lines') ? [copy.balancesNoteLines] : []),
    // One paid already this year is out of the balances he enters now, and the plan would charge it a second time.
    ...oneOffsInYear(d, year).map((p) => {
      const next = p.everyYears === undefined ? undefined : purchaseYears(p, year + 1, year + p.everyYears)[0]
      return slots.balancesNotePurchase(p.name, year, next ?? null)
    }),
  ]
}

type Built<K extends string> =
  | { readonly ok: true; readonly draft: ScenarioDraft; readonly base: ScenarioDraft }
  | { readonly ok: false; readonly fields: FieldErrors<K> }

/** The account with what he entered put in its boxes, as its own drawer's form would hold it. A line entered as $0 is a
 *  line he sold: it leaves the list. */
function formWith(seed: AccountDrawerForm, row: BalanceRow, form: BalancesForm): AccountDrawerForm {
  const { index } = row
  if (row.how !== 'lines') return seed.bank === true ? { ...seed, cash: form[`${index}:cash`] } : { ...seed, valueToday: form[`${index}:value`] }
  const lines = seed.lines.map((l, k) => ({ ...l, valueToday: form[`${index}:line:${k}`] })).filter((l) => l.valueToday !== 0)
  return { ...seed, lines, cash: form[`${index}:cash`] }
}

/**
 * The drawer's Save. `today` is the page's day (`currentEpochDay`); `balances` the year frame the account forms read
 * (`DrawerBodyProps.balancesYear`).
 *  - In the plan's own year: each account with a filled box is written and dated today; a blank box keeps its balance.
 *  - In a later year: every box that holds a figure, or still owes one, is owed; then the plan moves to today's year.
 *  - An account that lists what it holds is entered whole in any year: once one box is filled, every box that held a
 *    figure is owed, since one date can't say which lines are fresh.
 * The figure a new balance replaces is kept, with its date (`withBalanceEntered`). A refusal from the account's own rule
 * shows on the row's first filled box. An inherited IRA whose yearly figures are already owed takes its balance alone
 * (`yearlyMayWait`): they are asked in its own drawer, before this Save and after it.
 */
export function buildBalancesEdit(d: ScenarioDraft, form: BalancesForm, today: number, balances?: BalancesYear): Built<BalanceBoxId> {
  const year = movesToYear(d, today)
  const fields: Partial<Record<BalanceBoxId, string>> = {}
  let draft = d
  for (const row of balanceRows(d)) {
    const filled = row.boxes.filter((b) => form[b.id] !== undefined)
    // A cash box on an account that held no cash is the one box never owed.
    const owes = (b: BalanceBox): boolean => form[b.id] === undefined && (b.was !== undefined || row.how === 'one')
    const owed = year !== null && row.gone !== true ? row.boxes.filter(owes) : row.how === 'lines' && filled.length > 0 ? row.boxes.filter(owes) : []
    for (const b of owed) fields[b.id] = year !== null ? copy.errBalancesEveryBalance : copy.errBalancesEveryLine
    if (filled.length === 0 || owed.length > 0) continue
    if ((row.how === 'lines' || isBankAccount(d.enteredAccounts[row.index]!)) && filled.every((b) => form[b.id] === 0)) {
      fields[filled[0]!.id] = copy.errBalancesZero
      continue
    }
    const seed = accountFormFromDraft(draft, { index: row.index }, d.startCalendarYear, balances)
    const built = buildAccountEdit(draft, row.index, seed, formWith(seed, row, form), { yearlyMayWait: true })
    if (!built.ok) {
      fields[filled[0]!.id] = Object.values(built.fields).join(' ')
      continue
    }
    const accounts = [...built.draft.enteredAccounts]
    accounts[row.index] = withBalanceEntered(d.enteredAccounts[row.index], accounts[row.index]!, today)
    draft = { ...built.draft, enteredAccounts: accounts }
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  return year === null ? { ok: true, draft, base: d } : { ok: true, draft: movedToYear(draft, year, 'drawer'), base: movedToYear(d, year, 'drawer') }
}

/**
 * An account's own drawer's Save. `saved`: the plan has been saved (`DrawerBodyProps.balancesYear` is defined).
 *
 * An edit that enters no balance (a deposit, a name, a mix by hand) is the account drawer's rule alone
 * (`buildAccountEdit`) and leaves every date as it was. One that enters a balance (`balanceFigureMoved`):
 *  - in the plan's own year, is dated today, the figure it replaces kept;
 *  - on a SAVED plan behind the calendar, is refused, with where to go: one balance must never move a plan whose other
 *    balances are last year's (the header);
 *  - on a plan never saved and behind the calendar (a setup left open over New Year), is dated today and moves the plan as
 *    the pick-up of a kept setup does (`movedToYear`'s `pick-up`): the balances he has not entered are last year's, so one
 *    with no day is dated in that year, never left for the first Save to date.
 *
 * One that CLEARS a balance (a Savings drawer may leave it owed) enters none, so it moves no year and is never refused for
 * one. The figure it held is kept with its date, as a replaced one is.
 */
export function buildAccountSave(
  d: ScenarioDraft,
  index: number | 'new',
  seed: AccountDrawerForm,
  form: AccountDrawerForm,
  today: number,
  options: { readonly balanceMayWait?: boolean; readonly saved?: boolean } = {},
): { readonly ok: true; readonly draft: ScenarioDraft; readonly base?: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<AccountField> } {
  const { saved = false, ...rule } = options
  const built = buildAccountEdit(d, index, seed, form, rule)
  if (!built.ok) return built
  const at = index === 'new' ? built.draft.enteredAccounts.length - 1 : index
  const was = index === 'new' ? undefined : d.enteredAccounts[index]
  const now = built.draft.enteredAccounts[at]
  // A Save with nothing edited can still write (a list whose lines miss the saved balance is made to add up): a repair,
  // not an entry, so the date stays.
  const unedited = index !== 'new' && canonicalIdentityToken(form) === canonicalIdentityToken(seed)
  if (built.draft === d || now === undefined || unedited) return built
  const withAccount = (account: EnteredAccount): ScenarioDraft => ({ ...built.draft, enteredAccounts: built.draft.enteredAccounts.map((a, i) => (i === at ? account : a)) })
  if (was?.valueToday !== undefined && now.valueToday === undefined) return { ok: true, draft: withAccount(withBalanceCleared(was, now, today)) }
  if (!balanceFigureMoved(was, now)) return built
  const year = movesToYear(d, today)
  if (year !== null && saved) {
    const words = slots.accountBalanceNeedsMove(d.startCalendarYear)
    return { ok: false, fields: form.mixHow === 'lines' && form.bank !== true ? { holdings: words } : { value: words } }
  }
  const dated = withAccount(withBalanceEntered(was, now, today))
  return year === null ? { ok: true, draft: dated } : { ok: true, draft: movedToYear(dated, year, 'pick-up'), base: movedToYear(d, year, 'pick-up') }
}
