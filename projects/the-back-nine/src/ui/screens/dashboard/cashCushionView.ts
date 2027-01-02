/**
 * src/ui/screens/dashboard/cashCushionView.ts: Dashboard → Cash Cushion, the page's facts (RightCapital's Liquidity
 * tab; his build menu's "Cash cushion check", 2026-12-21). Pure: `CashCushion.tsx` draws it and decides nothing.
 *
 * WHAT IT SAYS. The cash the household can reach today, against a target number of months of expenses, and the gap in
 * dollars. A check only: no answer reads it, and the plan sets no cash aside, which the page says beside how the run grows cash.
 *
 * CASH is `cashOnHand` (`householdMix.ts`): bank accounts, and the cash inside the other taxable accounts.
 * RightCapital's own default ("all bank account assets, in addition to cash within taxable investment accounts", its
 * help page "Liquidity Analysis", read 2026-12-23). Cash inside a retirement account or an HSA is left out, and the
 * page says so.
 *
 * EXPENSES are the household's own figure for the life it leads now, a twelfth of the yearly figure: Expenses while you
 * work where either one works, else Retirement expenses; plus the payments of every loan still charging this year,
 * and a twelfth of each purchase that comes every year,
 * since both figures leave loans and purchases out (`copy.ts`, the cards' own help). Neither figure is a whole month's costs, and the
 * page says what each leaves out, from the answer itself (the review's findings 1 to 5):
 *   - Expenses while you work hold the health premiums only where the household entered them apart (`premiumsReal`);
 *     otherwise B9 does not know, and says so. They leave out federal income tax and payroll tax, and the Medicare
 *     premiums of anyone who has stopped, with that person's own health plan where they have one: savings pay it, on top. A
 *     stale answer carries its own sentence, first.
 *   - Retirement expenses leave out federal income tax and the Medicare and marketplace premiums B9 adds, so the lead
 *     sentence itself says "before" them: a note alone would leave "covers N months" too good. Under a line-by-line
 *     budget the figure is the first year's total, so the card's own first-year notes ride along, and a blank medical
 *     figure is named.
 *   - A loan paid off early THIS year is charged as one lump by the plan; the page names the lump it leaves out.
 *
 * WHAT IT CAN'T SEE comes first among the notes, and softens the lead (insight 103; `owesBalance`'s rule that a missing
 * balance is never "$0"): while a taxable account has no balance yet or holds a line B9 can't read, the lead says "the
 * cash B9 can see", and $0 of it reads "B9 can see no cash yet", never "you have none".
 *
 * THE TARGET is the page's own state, never saved: 3 months at the start, 1 to 12, RightCapital's own figures.
 *
 * MONEY HAS ONE GRAIN HERE (insight 146). Every row is rounded to the dollar first, and the totals, the target and the
 * gap are sums of the printed rows, so the page adds up as printed. The months the cash covers are cut to one decimal,
 * never rounded up: cash that covers 2.96 months prints "2.9", beside a gap that says it is short of 3.
 */
import { lumpAfterSale, salePaidLoans } from '@intake/saleCosts'
import { priceFrameOf } from '@intake/ownRates'
import { budgetGoverns } from '@budget/budgetModel'
import { medicalOwed } from '@budget/budgetToSpending'
import { isBankAccount } from '@intake/accountKinds'
import { firstYearRepeatNote } from '@intake/budgetForm'
import { cashOnHand } from '@intake/householdMix'
import { hasOtherCover, isDateRoute, KIND_TO_BUCKET, ownCoverPerson } from '@intake/intakeMap'
import { loanSchedule, type LoanMonth } from '@intake/loanSchedule'
import { comesEveryYear, purchaseCostIn, purchasesInYear } from '@intake/purchases'
import { formatMoney } from '@intake/moneyFormat'
import { governedSpendNotes } from '@intake/steps'
import { runAfterFirstStop } from '@intake/laterStop'
import { workingYearCostFigure, workingYearCostStaleSentence } from '@intake/workingYearQuote'
import { owesBalance } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { cashReturnWords } from '../../cashReturn'
import { copy, slots } from '../../copy'
import { accountName } from '../investment/investmentView'
import { loanOwedNow, wallMonth } from '../profile/drawers/loanFields'

/** The target's range and its start, in months of expenses. */
export const CUSHION_MONTHS = { min: 1, max: 12, start: 3 } as const

export interface CushionRow {
  readonly label: string
  readonly figure: string
}

export interface CushionBar {
  readonly id: 'cash' | 'target'
  readonly label: string
  readonly figure: string
  /** The bar's length as a share of its track, 0 to 1. */
  readonly bar: number
}

export type CashCushionView =
  | { readonly kind: 'words'; readonly words: readonly string[]; readonly notes: readonly string[] }
  | {
      readonly kind: 'cushion'
      readonly months: number
      /** The target in words, "3 months of expenses". */
      readonly monthsWords: string
      /** How many months of expenses the cash covers, in a sentence. */
      readonly covers: string
      /** The gap between the cash and the target, in a sentence that quotes both. */
      readonly gap: string
      /** The cash is less than the target. */
      readonly short: boolean
      /** Cash on hand, then the target, on one scale from $0. */
      readonly bars: readonly [CushionBar, CushionBar]
      /** The expenses of one month, row by row, and their total. */
      readonly expenses: { readonly rows: readonly CushionRow[]; readonly total: CushionRow }
      /** The cash, account by account, and its total. */
      readonly cash: { readonly rows: readonly CushionRow[]; readonly total: CushionRow }
      readonly notes: readonly string[]
    }

const money = (v: number): string => slots.workbenchFactDollars(formatMoney(Math.round(v)))
const cap = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

/** The target held to its range and to a whole month. */
export const clampCushionMonths = (months: number): number =>
  Number.isFinite(months) ? Math.min(CUSHION_MONTHS.max, Math.max(CUSHION_MONTHS.min, Math.round(months))) : CUSHION_MONTHS.start

/** What the expenses figure leaves out, read from the answer itself. */
function expensesNotes(d: ScenarioDraft, working: boolean): readonly string[] {
  if (working) {
    const w = d.workingYearCost
    const premiumsEntered = w !== undefined && w.kind === 'entered' && w.premiumsReal !== undefined
    return [
      premiumsEntered ? copy.cushionWorkingPremiumsIn : copy.cushionWorkingPremiumsUnknown,
      ...(ownCoverPerson(d) !== null ? [copy.cushionWorkingOwnCoverOut] : d.people.some((p) => p.workStatus !== 'working') ? [copy.cushionWorkingMedicareOut] : []),
      copy.cushionWorkingTaxOut,
    ]
  }
  const governs = budgetGoverns(d.budget)
  const repeat = governs && d.budget !== undefined ? firstYearRepeatNote(d.budget) : null
  return [
    hasOtherCover(d) ? copy.cushionRetiredNoteOtherCover : copy.cushionRetiredNote,
    ...(repeat !== null ? [repeat] : []),
    ...(governs && d.budget !== undefined ? governedSpendNotes(d.budget) : []),
    ...(governs && medicalOwed(d.budget, d.annualSpendingReal, d.health.oopMedicalAnnual) ? [slots.cushionMedicalBlank(copy.profileMedicalName)] : []),
  ]
}

/**
 * The page. `year` is the calendar year today (the shell's): a loan counts while its schedule still charges in it.
 * `agedBalancesYear` is the year the balances were entered on a plan reopened in a later year, absent on a fresh one.
 */
export function cashCushionView(d: ScenarioDraft, monthsAsked: number, year: number, agedBalancesYear: number | undefined, now: LoanMonth = wallMonth()): CashCushionView {
  const months = clampCushionMonths(monthsAsked)
  const working = isDateRoute(d)
  const expensesName = working ? copy.profileWorkingCostName : copy.profileKindLiving

  // ── The cash, each account rounded to the dollar, then summed ──
  const held = cashOnHand(d)
  const cashRows = held.positions
    .map((p) => {
      const account = d.enteredAccounts[p.accountIndex]!
      const name = accountName(d, account)
      // A bank account is all cash, so its row is the account; any other row is the cash inside the account.
      return { label: isBankAccount(account) ? cap(name) : slots.cushionCashIn(name), dollars: Math.round(p.dollars) }
    })
    .filter((r) => r.dollars >= 1)
  const cash = cashRows.reduce((s, r) => s + r.dollars, 0)

  // What the cash can't see: it comes first among the notes, and it softens every sentence that states the cash.
  const owed = d.enteredAccounts.filter((a) => KIND_TO_BUCKET[a.kind] === 'taxable' && owesBalance(a))
  const blind = [
    ...(owed.length > 0 ? [slots.balancesOwedLine(owed.map((a) => accountName(d, a)))] : []),
    ...(held.unread.length > 0 ? [slots.cushionUnread(held.unread.map((i) => accountName(d, d.enteredAccounts[i]!)), held.unread.length > 1)] : []),
  ]
  const partial = blind.length > 0
  const stale = working ? (workingYearCostStaleSentence(d)?.sentence ?? null) : null
  const premise = agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear)
  const about = [...blind, ...(stale !== null ? [stale] : []), copy.cushionCountsNote, premise]
  const cashAlone = cash >= 1 ? slots.cushionCashAlone(money(cash), partial) : partial ? copy.cushionNoCashSeen : copy.cushionNoCash

  // ── One month of expenses ──
  // The run's own working-year cost: once the first of them has stopped, it holds Retirement expenses that started then.
  const costNow = working ? runAfterFirstStop(d).workingYearCost : undefined
  const spendingYear = working ? (costNow === undefined ? undefined : workingYearCostFigure(costNow)) : d.annualSpendingReal
  if (spendingYear === undefined) {
    return { kind: 'words', words: [slots.cushionNeedsExpenses(expensesName, copy.shellModuleProfile, copy.shellPageExpenses), cashAlone], notes: about }
  }
  const spending = Math.round(spendingYear / 12)
  const charging = (d.loans ?? []).filter((l) => (loanSchedule(l, year, year).byYear[0] ?? 0) > 0)
  // A loan not yet borrowed is no part of a month now, nor is one paid off in the year it starts, which has no payments.
  const loans = Math.round(charging.reduce((s, l) => s + (loanOwedNow(l, now) && !(l.startsThen === true && l.payoffYear === l.balanceYear) ? l.monthlyPayment : 0), 0))
  // A loan paid off early this year: the plan charges the rest at once, which no month's expenses here hold.
  const frame = priceFrameOf(d)
  const paidBySale = salePaidLoans(d, frame)
  const lumps = charging.flatMap((l) => {
    const whole = l.payoffYear === year ? loanSchedule(l, year, year).payoffLump : undefined
    const lump = whole === undefined ? undefined : lumpAfterSale(l, whole, paidBySale)
    return lump !== undefined && Math.round(lump) >= 1 ? [slots.cushionPayoffLump(year, money(lump), l.name)] : []
  })
  // A purchase that comes every year is a cost of living, so it is in the month: a home's cost typed on its sale by its own
  // name, the rest together. One paid this year alone is no month's expense, and is named with its price.
  const paidNow = purchasesInYear(d, year)
  const cost = (p: (typeof paidNow)[number]): number => purchaseCostIn(p, d.startCalendarYear, year, frame)
  const monthOf = (list: typeof paidNow): number => Math.round(list.reduce((s, p) => s + cost(p), 0) / 12)
  const home = monthOf(paidNow.filter((p) => p.saleSide !== undefined))
  const yearly = monthOf(paidNow.filter((p) => p.saleSide === undefined && comesEveryYear(p)))
  lumps.push(...paidNow.filter((p) => !comesEveryYear(p)).map((p) => slots.cushionPurchase(year, p.name, money(cost(p)))))
  const month = spending + loans + home + yearly
  if (!(month > 0)) {
    return { kind: 'words', words: [slots.cushionNoExpenses(expensesName), cashAlone], notes: about }
  }

  const target = months * month
  const gap = cash - target
  // Cut to one decimal, never rounded up.
  const covered = Math.floor((cash / month) * 10 + 1e-9) / 10
  // One scale for both bars, from $0: wide enough for the target's whole range, so moving the target never moves the cash.
  const scale = Math.max(cash, CUSHION_MONTHS.max * month)
  return {
    kind: 'cushion',
    months,
    monthsWords: slots.cushionMonthsValue(months),
    covers: cash >= 1 ? slots.cushionCovers(covered, partial, !working) : partial ? copy.cushionNoCashSeen : copy.cushionNoCash,
    gap: gap > 0 ? slots.cushionAbove(money(gap), months, money(target)) : gap < 0 ? slots.cushionShort(money(-gap), months, money(target)) : slots.cushionAtTarget(months, money(target)),
    short: gap < 0,
    bars: [
      { id: 'cash', label: copy.cushionCashLabel, figure: money(cash), bar: cash / scale },
      { id: 'target', label: slots.cushionTargetLabel(months), figure: money(target), bar: target / scale },
    ],
    expenses: {
      rows: [
        { label: expensesName, figure: slots.cushionEachMonth(money(spending)) },
        ...(home > 0 ? [{ label: copy.cushionHomeLabel, figure: slots.cushionEachMonth(money(home)) }] : []),
        ...(yearly > 0 ? [{ label: copy.cushionYearlyLabel, figure: slots.cushionEachMonth(money(yearly)) }] : []),
        ...(loans > 0 ? [{ label: copy.cushionLoansLabel, figure: slots.cushionEachMonth(money(loans)) }] : []),
      ],
      total: { label: copy.cushionTotal, figure: slots.cushionEachMonth(money(month)) },
    },
    cash: {
      rows: cashRows.map((r) => ({ label: r.label, figure: money(r.dollars) })),
      total: { label: copy.cushionTotal, figure: money(cash) },
    },
    notes: [...about, ...lumps, ...expensesNotes(d, working), copy.cushionPlanNoAside, slots.cashGrows(cashReturnWords()), slots.cushionTargetNote(CUSHION_MONTHS.start)],
  }
}
