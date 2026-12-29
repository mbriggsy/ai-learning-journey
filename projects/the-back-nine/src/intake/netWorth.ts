/**
 * src/intake/netWorth.ts: what the household owns less what it owes, today and at the end of each plan year (lane-networth,
 * 2026-12-24). The one reader: Cash Flows' Net Worth tab and Balance Sheet print what it returns and add nothing up.
 *
 * DISPLAY ONLY. No params builder reads this file, and neither saved figure it reads (`homeKept`, a sale's `nextHomeReal`)
 * reaches a run. A home never pays for spending, so it never moves the odds.
 *
 * A HOME COUNTS ONCE. One with a sale in the plan is worth the sale's own `soldForReal` until the year it sells; `homeKept`
 * is every other home. A home keeps pace with prices, the sale's own rule (`src/engine/homeSale.ts`), so it is flat in
 * today's dollars and never deflated; a loan's balance is fixed dollars and is (`loanBalancesReal`).
 */
import { workingYearBottomLine } from '@engine/moneyGrain'
import type { PriceShift } from '@engine/priceIndex'
import { ledgerRowEndTotal } from '@engine/sequencing'
import { countedBalance, owesBalance, type CareHomeChanges, type CareHomeSale, type EnteredAccount, type HomeKept, type LedgerYearRow, type LoanRecord, type LongTermCareEntryV25, type LedgerAfterRunOut, type OneTimeHomeSale, type OneTimeInflow, type PastSpending } from '@shared/model'
import { careHomeSaleOf } from './longTermCare'
import { loanBalancesReal, loanOwedNow } from './loanBalances'
import { loanEndedBefore, type LoanMonth } from './loanSchedule'
import { nominalDeflator } from './priceFrame'

/** The plan's answers net worth reads. */
export interface NetWorthDraft {
  readonly startCalendarYear: number
  readonly homeKept?: HomeKept
  readonly oneTimeInflows?: readonly OneTimeInflow[]
  readonly longTermCareByPerson?: readonly LongTermCareEntryV25[]
  readonly careHomeChanges?: CareHomeChanges
  /** On a plan for the one left: a home its care no longer sells (`ForOne.homeNotSold`). */
  readonly forOne?: { readonly homeNotSold?: CareHomeSale }
}

/** One home over the plan's sim years. */
export interface PlanHome {
  /** `kept`, `care`, or the dated sale's own id. */
  readonly id: string
  readonly kind: 'kept' | 'dated' | 'care'
  /** On the `care` home of a plan for the one left who counts no care home of their own: no future sells it. */
  readonly noCare?: true
  /** A dated sale's own name. */
  readonly name?: string
  readonly worthReal: number
  /** The first sim year it is owned: 0, or the year the home before it sold. */
  readonly fromT: number
  /** The name of the sale this home is taken as bought after ({@link planHomes}), so a page can say so. */
  readonly boughtAfter?: string
  /** The sim year it sells, or null: this plan never sells it, or its money runs out by then. */
  readonly soldT: number | null
  /** The sale is dated, but the money runs out by its year, so the run leaves the sale out. */
  readonly saleLeftOut: boolean
  /** The sim year of a sale the run leaves out: the loan it was to pay off is owed on, by nobody knows how much. */
  readonly leftOutT?: number
  /** What the sale pays that goes to neither savings nor the next home (a loan he did not enter, most often): above $0, and
   *  only where the next home is answered. */
  readonly unplaced?: number
  /** What the next home is worth from {@link soldT} on: null where it is not answered. Absent where no home sells, where
   *  the home bought is a sale of its own in this plan, and after the care sale. */
  readonly next?: { readonly worthReal: number | null }
}

/** Whether the plan says anything about a home that is owned today: the one gate for printing a net worth. A sale that has
 *  closed holds none. */
export const holdsHomeFigure = (d: Omit<NetWorthDraft, 'startCalendarYear'>): boolean =>
  d.homeKept !== undefined || careHomeSaleOf(d) !== undefined || d.forOne?.homeNotSold !== undefined || (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.closed !== true)

/** What no run reads, taken off a draft for the key of a run: the two home figures, and what past months cost. Typing one then
 *  asks for no run. */
export function withoutHomeWorth<D extends Omit<NetWorthDraft, 'startCalendarYear'> & { readonly pastSpending?: PastSpending }>(draft: D): D {
  const inflows = draft.oneTimeInflows
  const datedNext = inflows?.some((i) => i.kind === 'homeSale' && i.nextHomeReal !== undefined) === true
  if (draft.homeKept === undefined && draft.pastSpending === undefined && !datedNext) return draft
  const { homeKept: _kept, pastSpending: _past, ...rest } = draft
  const strip = ({ nextHomeReal: _next, ...sale }: OneTimeHomeSale): OneTimeHomeSale => sale
  return {
    ...rest,
    ...(inflows !== undefined ? { oneTimeInflows: inflows.map((i) => (i.kind === 'homeSale' ? strip(i) : i)) } : {}),
  } as unknown as D
}

/** What a sale pays less what it keeps and what the next home is worth: above $0 some of it goes elsewhere, below it something
 *  else has to pay. 0 while the next home is not answered. */
export const saleGap = (s: { readonly soldForReal: number; readonly amountReal: number; readonly nextHomeReal?: number | undefined }): number =>
  s.nextHomeReal === undefined ? 0 : Math.round(s.soldForReal - s.amountReal - s.nextHomeReal)
const unplacedOf = (s: Parameters<typeof saleGap>[0]): { readonly unplaced?: number } => (saleGap(s) > 0 ? { unplaced: saleGap(s) } : {})

/** A $0 in the one box beside a sale said "no other home". Once a sale closes or leaves the plan it would say "no home at
 *  all", so the box goes back to not answered and the pages ask again. */
export function askHomesAgain<D extends Omit<NetWorthDraft, 'startCalendarYear'>>(before: D, after: D): D {
  const open = (d: D): number => (d.oneTimeInflows ?? []).filter((i) => i.kind === 'homeSale' && i.closed !== true).length + (careHomeSaleOf(d) !== undefined ? 1 : 0)
  if (after.homeKept?.worthReal !== 0 || open(after) >= open(before)) return after
  const { homeKept: _zero, ...rest } = after
  return rest as unknown as D
}

/**
 * The homes of one run. The list and every worth are the plan's own; `runInflows` is the run's copy of the one-time list,
 * read only for each sale's year, so a what-if that moves a sale moves the year and one that leaves it out keeps the home.
 * `careSaleT` is the sim year the care sale comes in the run's market (null: never). `runOutT` is the year the money runs
 * out: the engine leaves out a sale from that year on, so the home is still owned.
 *
 * Two dated sales of a main home, in different years: the later one is taken as the home bought after the earlier sale
 * ({@link PlanHome.boughtAfter}). It counts from that sale's year, in place of its `nextHomeReal`, and never where the
 * earlier sale is left out. An earlier sale answered "no next home" ($0) bought nothing, so both are owned today.
 */
export function planHomes(
  plan: NetWorthDraft,
  runInflows: readonly OneTimeInflow[],
  careSaleT: number | null,
  runOutT: number | null,
): PlanHome[] {
  const homes: PlanHome[] = []
  if (plan.homeKept !== undefined) homes.push({ id: 'kept', kind: 'kept', worthReal: plan.homeKept.worthReal, fromT: 0, soldT: null, saleLeftOut: false })
  const paid = (t: number): boolean => runOutT === null || t < runOutT
  const sales = (plan.oneTimeInflows ?? []).flatMap((i) => (i.kind === 'homeSale' ? [i] : []))
  const saleT = (id: string): number | null => {
    const item = runInflows.find((i) => i.id === id)
    return item === undefined ? null : item.year - plan.startCalendarYear
  }
  /** The earlier sale, where the later one is the home it bought. A closed one's next home is owned today already. */
  const replacedBy = (earlier: OneTimeHomeSale, later: OneTimeHomeSale): OneTimeHomeSale | undefined =>
    earlier.closed !== true && earlier.nextHomeReal !== 0 && saleT(earlier.id)! < saleT(later.id)! ? earlier : undefined
  const mains = sales.filter((s) => s.mainHome && saleT(s.id) !== null).sort((a, b) => saleT(a.id)! - saleT(b.id)!)
  for (const s of sales) {
    if (s.closed === true) continue
    const t = saleT(s.id)
    const at = mains.indexOf(s)
    const before = at > 0 ? replacedBy(mains[at - 1]!, s) : undefined
    const after = at >= 0 && at + 1 < mains.length && replacedBy(s, mains[at + 1]!) !== undefined
    const boughtT = before === undefined ? 0 : saleT(before.id)!
    // The home before it is never sold in this run, so this one is never bought.
    if (before !== undefined && !paid(boughtT)) continue
    const sold = t !== null && paid(t)
    homes.push({
      id: s.id,
      kind: 'dated',
      name: s.name,
      worthReal: s.soldForReal,
      fromT: Math.max(0, boughtT),
      ...(before !== undefined ? { boughtAfter: before.name } : {}),
      soldT: sold ? t : null,
      saleLeftOut: t !== null && !sold,
      ...(t !== null && !sold ? { leftOutT: t } : {}),
      ...(sold && !after ? { next: { worthReal: s.nextHomeReal ?? null }, ...unplacedOf(s) } : {}),
    })
  }
  const notSold = plan.forOne?.homeNotSold
  if (notSold !== undefined) homes.push({ id: 'care', kind: 'care', noCare: true, worthReal: notSold.soldForReal, fromT: 0, soldT: null, saleLeftOut: false })
  const care = careHomeSaleOf(plan)
  if (care !== undefined) {
    const sold = careSaleT !== null && paid(careSaleT)
    homes.push({
      id: 'care',
      kind: 'care',
      worthReal: care.soldForReal,
      fromT: 0,
      soldT: sold ? careSaleT : null,
      saleLeftOut: careSaleT !== null && !sold,
      // Everyone still living is in a care home, so no home follows it.
      ...(sold ? unplacedOf({ ...care, nextHomeReal: 0 }) : {}),
    })
  }
  return homes
}

/** One year's parts at its end, each a whole dollar as the table prints it, and their sum. */
export interface NetWorthYear {
  readonly t: number
  /** Null in the year the money runs out while some of it is shut until 59½ (`heldAtRunOut`): the run closes every account
   *  at $0, and they still own that money. */
  readonly savings: number | null
  /** One figure a home, in `homes`' order: the home itself, $0 before it is bought and from the year it sells. */
  readonly homes: readonly number[]
  /** What each home's next one adds, in the same order ($0 before the sale, and where it is not answered). */
  readonly nextHomes: readonly number[]
  /** Every home and next home. */
  readonly homesTotal: number
  /** What each loan owes, in the entered order, as a positive figure; null where it is not known: a year before its balance
   *  was read, or once the run can't make every payment ({@link loansUnpaidFrom}). */
  readonly loans: readonly (number | null)[]
  /** Every loan; null where one is. */
  readonly loansTotal: number | null
  /** Null where a part is. */
  readonly total: number | null
}

/**
 * The first sim year in which a run can't pay all its loan payments, or null. Each balance is the loan's own schedule, every
 * payment made; the run carries no unpaid part forward (`LedgerAfterRunOut`), so from that year nobody knows what is owed. An
 * early payoff nobody could make is such a payment, though the year covers the usual one charged in its place. A
 * working year after the run-out is not priced, and a list that can't be read says nothing, so both count as unpaid.
 */
export function loansUnpaidFrom(
  rows: readonly LedgerYearRow[],
  after: LedgerAfterRunOut | null,
  level: (t: number) => number = () => 1,
  /** The homes and loans the page shows: a sale the run-out left out never paid its loan off, and the run's own series,
   *  built before any future, holds that payoff as the sale's (`salePaidLoans`). */
  plan?: { readonly homes: readonly PlanHome[]; readonly loans: readonly LoanRecord[]; readonly startCalendarYear: number },
): number | null {
  const last = rows.at(-1)
  if (last?.ranOut !== true) return null
  if (after === null || !('years' in after)) return last.t
  const short = after.years.find((y) => y.kind === 'working' || y.payoffsMissed !== undefined || y.loanOwed - y.loanPaid >= level(y.t))?.t
  const unsold = (plan?.homes ?? []).flatMap((h) => (h.leftOutT !== undefined && plan!.loans.some((l) => l.payoffYear === plan!.startCalendarYear + h.leftOutT!) ? [h.leftOutT] : []))
  const first = Math.min(short ?? Infinity, ...unsold)
  return Number.isFinite(first) ? first : null
}

/**
 * Net worth at the end of each year: the run's rows, then the years after its money ran out that a page may show
 * (`laterTs`), with no savings left in them. A home sold in a year is gone at its end, when its money has reached savings.
 */
export function netWorthYears(
  rows: readonly LedgerYearRow[],
  after: LedgerAfterRunOut | null,
  laterTs: readonly number[],
  homes: readonly PlanHome[],
  loans: readonly LoanRecord[],
  startCalendarYear: number,
  /** The plan's own price frame, which the loans' payments are priced in too. */
  frame: PriceShift,
  /** Each year's price level, where `rows` and `after` stand in each year's own dollars: the homes and loans, which come from
   *  the plan and not the rows, take it before they are rounded, so a year still adds up. Absent, today's dollars. */
  level: (t: number) => number = () => 1,
): NetWorthYear[] {
  const ends = [
    ...rows.map((r) => ({ t: r.t, savings: r.heldAtRunOut === undefined ? workingYearBottomLine(ledgerRowEndTotal(r)) : null })),
    ...laterTs.map((t) => ({ t, savings: 0 })),
  ]
  const balances = loanBalancesReal(loans, startCalendarYear, Math.max(-1, ...ends.map((e) => e.t)) + 1, frame)
  const unpaidFrom = loansUnpaidFrom(rows, after, level, { homes, loans, startCalendarYear })
  const sum = (parts: readonly (number | null)[]): number | null => (parts.some((p) => p === null) ? null : parts.reduce<number>((s, p) => s + p!, 0))
  return ends.map(({ t, savings }) => {
    const own = homes.map((h) => (t >= h.fromT && (h.soldT === null || t < h.soldT) ? workingYearBottomLine(h.worthReal * level(t)) : 0))
    const next = homes.map((h) => (h.soldT !== null && t >= h.soldT ? workingYearBottomLine((h.next?.worthReal ?? 0) * level(t)) : 0))
    const owed = balances.map((b, k) => {
      const loan = loans[k]!
      const year = startCalendarYear + t
      const end = b.endByT[t] ?? null
      if (end === null) {
        if (loan.startsThen !== true || year >= loan.balanceYear) return null
        // Not borrowed yet, so nothing is owed; one whose first payment is in January was borrowed in this December.
        return loanOwedNow(loan, { year, month: 12 }) ? workingYearBottomLine((loan.balance / nominalDeflator(startCalendarYear, t, frame)) * level(t)) : 0
      }
      // Paid off before the run stopped paying is paid off for good.
      const paidBefore = unpaidFrom !== null && unpaidFrom > 0 && b.endByT[unpaidFrom - 1] === 0
      return unpaidFrom !== null && t >= unpaidFrom && !paidBefore ? null : workingYearBottomLine(end * level(t))
    })
    const homesTotal = sum([...own, ...next])!
    const have = sum([savings, homesTotal])
    const debt = sum(owed)
    return { t, savings, homes: own, nextHomes: next, homesTotal, loans: owed, loansTotal: debt, total: have === null || debt === null ? null : have - debt }
  })
}

/** What they own and owe today, as entered: each figure rounded to the dollar, then added (`investedKinds`' rule). */
export interface NetWorthToday {
  readonly accounts: number
  readonly homes: readonly PlanHome[]
  readonly homesTotal: number
  readonly loansTotal: number
  /** Null while an account still owes its balance, or a sale may already have closed ({@link passedSale}). */
  readonly total: number | null
  /** A sale dated in a year that has passed and never answered as closed: the balances may already hold its money. */
  readonly passedSale: { readonly name: string; readonly year: number } | null
  /** The homes left out as bought after an earlier sale ({@link PlanHome.boughtAfter}). */
  readonly later: readonly PlanHome[]
}

/** Null until the plan holds a figure for a home owned today: savings less a mortgage would read far too poor. */
export function netWorthToday(
  d: NetWorthDraft & { readonly enteredAccounts: readonly EnteredAccount[]; readonly loans?: readonly LoanRecord[] },
  now: LoanMonth,
): NetWorthToday | null {
  if (!holdsHomeFigure(d)) return null
  const all = planHomes(d, d.oneTimeInflows ?? [], null, null)
  const homes = all.filter((h) => h.boughtAfter === undefined)
  const homesTotal = homes.reduce((s, h) => s + Math.round(h.worthReal), 0)
  const accounts = d.enteredAccounts.reduce((s, a) => s + Math.round(countedBalance(a)), 0)
  const loansTotal = (d.loans ?? []).reduce((s, l) => s + (loanOwedNow(l, now) && !loanEndedBefore(l, d.startCalendarYear) ? Math.round(l.balance) : 0), 0)
  const passed = (d.oneTimeInflows ?? []).find((i) => i.kind === 'homeSale' && i.closed !== true && i.year < now.year)
  const known = passed === undefined && !d.enteredAccounts.some(owesBalance)
  return { accounts, homes, homesTotal, loansTotal, total: known ? accounts + homesTotal - loansTotal : null, passedSale: passed === undefined ? null : { name: passed.name, year: passed.year }, later: all.filter((h) => h.boughtAfter !== undefined) }
}
