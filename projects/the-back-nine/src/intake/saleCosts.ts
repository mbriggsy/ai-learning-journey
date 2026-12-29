/**
 * src/intake/saleCosts.ts: the two homes' yearly costs typed on a home sale (saved shape 51), and what a change to the sale
 * does to them and to the loans it pays off. The costs are saved as yearly purchases, so every page that reads a purchase
 * reads them. This home's runs through the year of the sale, whose money comes at that year's end; the next one's from the
 * year after.
 *
 * ONE HELPER A CHANGE. Profile's Save and Delete, a what-if's arm and Apply (which runs the arm) all come here, so none of
 * them can move the sale and leave its costs behind: the cheaper home would then start before the dear one was sold.
 */
import type { LoanRecord, OneTimeHomeSale, PurchaseRecord, SaleSide } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import type { ScenarioDraft } from '@store/memoryModel'
import type { PriceShift } from '@engine/priceIndex'
import { loanProblems, loanSchedule } from './loanSchedule'
import { nominalDeflator } from './priceFrame'
import { comesEveryYear, oneOffsInYear, withPurchases } from './purchases'

type SaleDraft = Pick<ScenarioDraft, 'oneTimeInflows' | 'purchases'>

/** The place in the one-time list of the home sale a purchase belongs to, or -1: a purchase of its own, or one whose sale is
 *  no longer in the plan. */
export const linkedSaleIndex = (d: Pick<ScenarioDraft, 'oneTimeInflows'>, p: Pick<PurchaseRecord, 'saleId'>): number =>
  p.saleId === undefined ? -1 : (d.oneTimeInflows ?? []).findIndex((i) => i.kind === 'homeSale' && i.id === p.saleId)

/** What a sale's two boxes hold, a year, in today's dollars; blank is not entered. */
export interface SaleCosts {
  readonly before: number | undefined
  readonly after: number | undefined
}

const recordOf = (d: SaleDraft, saleId: string, side: SaleSide): PurchaseRecord | undefined =>
  (d.purchases ?? []).find((p) => p.saleId === saleId && p.saleSide === side)

/** The sale's costs as its boxes show them. A side typed as $0 has no record, so beside the other one it reads back as 0. */
export function saleCostsOf(d: SaleDraft, saleId: string): SaleCosts {
  const before = recordOf(d, saleId, 'before')?.amount
  const after = recordOf(d, saleId, 'after')?.amount
  return before === undefined && after === undefined ? { before, after } : { before: before ?? 0, after: after ?? 0 }
}

/** One side's record in its years. This home's keeps the first year it was saved with, unless the sale is now before it. */
function dated(p: PurchaseRecord, side: SaleSide, saleYear: number): PurchaseRecord {
  const { throughYear: _through, ...rest } = p
  return side === 'before' ? { ...rest, year: Math.min(p.year, saleYear), throughYear: saleYear } : { ...rest, year: saleYear + 1 }
}

/** The plan with the sale's two costs as typed. An edit keeps its record's id, name and place; a side cleared or typed as $0
 *  has no record. `names`: what a new record is called. The sale need not be in the list yet. */
export function withSaleCosts(d: ScenarioDraft, sale: Pick<OneTimeHomeSale, 'id' | 'year'>, costs: SaleCosts, names: Readonly<Record<SaleSide, string>>): ScenarioDraft {
  let list = [...(d.purchases ?? [])]
  const taken = idsInUse(d)
  taken.add(sale.id)
  for (const side of ['before', 'after'] as const) {
    const amount = costs[side]
    const stored = recordOf({ purchases: list }, sale.id, side)
    if (amount === undefined || !(amount > 0)) {
      list = list.filter((p) => p !== stored)
      continue
    }
    if (stored !== undefined) {
      list = list.map((p) => (p === stored ? dated({ ...p, amount }, side, sale.year) : p))
      continue
    }
    const id = freshStableId(taken)
    taken.add(id)
    list.push(dated({ id, name: names[side], year: d.startCalendarYear, amount, everyYears: 1, saleId: sale.id, saleSide: side }, side, sale.year))
  }
  return withPurchases(d, list)
}

/** The loans an open sale pays off: each whose early payoff year is the sale's own (the household set it there). None where
 *  another open sale shares the year, since the loan can be that one's. */
export function saleLoans(d: Pick<ScenarioDraft, 'loans' | 'oneTimeInflows'>, saleId: string, year: number): readonly LoanRecord[] {
  const shared = (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale' && i.id !== saleId && i.closed !== true && i.year === year)
  return shared ? [] : (d.loans ?? []).filter((l) => l.payoffYear === year && loanSchedule(l, year, year).lastChargeYear === year)
}

/** A loan with its early payoff in another year. A loan its own payments end before then needs none. One not yet begun in
 *  that year stays as it is: no balance is there to pay. */
function payoffMoved(loan: LoanRecord, year: number): LoanRecord {
  if (year < loan.balanceYear) return loan
  const { payoffYear: _was, ...rest } = loan
  const ends = loanSchedule(rest, year, year).lastChargeYear
  return ends !== null && ends < year ? rest : { ...rest, payoffYear: year }
}

/** A loan with no early payoff. One whose payments alone never end it keeps the year. */
function payoffDropped(loan: LoanRecord): LoanRecord {
  const { payoffYear: _was, ...rest } = loan
  return loanProblems(rest).length > 0 ? loan : rest
}

function withLoansChanged(d: ScenarioDraft, which: readonly LoanRecord[], change: (l: LoanRecord) => LoanRecord): ScenarioDraft {
  if (which.length === 0) return d
  return { ...d, loans: d.loans!.map((l) => (which.includes(l) ? change(l) : l)) }
}

/** The plan once an open sale moves to `year`: both costs in their new years, and each loan it pays off paid off then. `d`
 *  still holds the sale in its old year, which the caller rewrites. */
export function withSaleMoved(d: ScenarioDraft, sale: Pick<OneTimeHomeSale, 'id' | 'year'>, year: number): ScenarioDraft {
  const moved = withLoansChanged(d, saleLoans(d, sale.id, sale.year), (l) => payoffMoved(l, year))
  if (!(d.purchases ?? []).some((p) => p.saleId === sale.id)) return moved
  return { ...moved, purchases: d.purchases!.map((p) => (p.saleId === sale.id && p.saleSide !== undefined ? dated(p, p.saleSide, year) : p)) }
}

/** Whether deleting this sale leaves its move standing: it has closed, or its year is behind the plan. */
export const saleHappened = (d: Pick<ScenarioDraft, 'startCalendarYear'>, sale: Pick<OneTimeHomeSale, 'closed' | 'year'>): boolean =>
  sale.closed === true || sale.year < d.startCalendarYear

/** The plan once a sale goes. A move that happened leaves both costs in their years and every loan alone. One that never
 *  will: the next home's cost goes, and this home's goes on with no last year. That cost is never taken out: it left his
 *  expenses when he typed it here, so without it the plan would hold no home cost at all. Each loan the sale paid off goes
 *  back to its own payments. A cost that stays keeps the link, though its sale is gone: it is still a home's cost, so
 *  Snapshot's month counts it and Guardrails never reads it as a one-off. `d` still holds the sale, which the caller takes
 *  out. */
export function withoutSale(d: ScenarioDraft, sale: Pick<OneTimeHomeSale, 'id' | 'year' | 'closed'>): ScenarioDraft {
  if (saleHappened(d, sale)) return d
  const freed = withLoansChanged(d, saleLoans(d, sale.id, sale.year), payoffDropped)
  if (!(d.purchases ?? []).some((p) => p.saleId === sale.id)) return freed
  return withPurchases(
    freed,
    d.purchases!.flatMap((p) => {
      if (p.saleId !== sale.id) return [p]
      const { throughYear: _through, ...on } = p
      return p.saleSide === 'after' ? [] : [on]
    }),
  )
}

/** What a change to a sale does beside the sale itself, for the words that say so: which costs it holds, and each loan it
 *  pays off whose early payoff goes to the sale's new year, or is gone. `to` is the plan after the WHOLE change, so a loan
 *  the same what-if gives another year is named by neither. `year`: the sale's new year, null where the sale goes. */
export interface SaleEffects {
  readonly before: boolean
  readonly after: boolean
  readonly loansMoved: readonly string[]
  readonly loansFreed: readonly string[]
}

export function saleEffects(from: ScenarioDraft, to: Pick<ScenarioDraft, 'loans'>, sale: Pick<OneTimeHomeSale, 'id' | 'year'>, year: number | null): SaleEffects {
  const paid = (from.loans ?? []).filter((l) => l.payoffYear === sale.year)
  const now = (l: LoanRecord): LoanRecord | undefined => (to.loans ?? []).find((x) => x.id === l.id)
  return {
    before: recordOf(from, sale.id, 'before') !== undefined,
    after: recordOf(from, sale.id, 'after') !== undefined,
    loansMoved: paid.filter((l) => year !== null && year !== sale.year && now(l)?.payoffYear === year).map((l) => l.name),
    loansFreed: paid.filter((l) => now(l) !== undefined && now(l)!.payoffYear === undefined).map((l) => l.name),
  }
}

/** What the plan still holds in the sale's old year once the sale goes or moves: entered apart from it, so nothing says it is the
 *  move's, and nothing takes it along. The words name it, or say it stays. */
export interface SaleLeavesBehind {
  /** The one-off purchases of the sale's year, by name: the next home's price can be one. */
  readonly buys: readonly string[]
  /** The loans that start with the sale: their first payment is in its year or the one after. */
  readonly borrows: readonly string[]
  /** Costs with years of their own, where the sale holds none: spending lines, or purchases that come every year. */
  readonly timed: 'lines' | 'purchases' | 'both' | null
}

/** `loans`: the loans after the whole change. */
export function saleLeavesBehind(d: Pick<ScenarioDraft, 'purchases' | 'budget'>, loans: readonly LoanRecord[], sale: Pick<OneTimeHomeSale, 'id' | 'year'>): SaleLeavesBehind {
  const own = !(d.purchases ?? []).some((p) => p.saleId === sale.id)
  const yearly = own && (d.purchases ?? []).some(comesEveryYear)
  const lines = own && d.budget !== undefined
  return {
    buys: oneOffsInYear(d, sale.year).map((p) => p.name),
    borrows: loans.filter((l) => l.startsThen === true && (l.balanceYear === sale.year || l.balanceYear === sale.year + 1)).map((l) => l.name),
    timed: lines && yearly ? 'both' : lines ? 'lines' : yearly ? 'purchases' : null,
  }
}

/** Whether any of it is there. */
export const leavesAnything = (left: SaleLeavesBehind): boolean => left.buys.length > 0 || left.borrows.length > 0 || left.timed !== null

/** A loan an open sale pays off: how much of its last payment the sale's kept money covers. */
export interface SalePaidLoan {
  readonly saleId: string
  readonly loanId: string
  /** The calendar year of both. */
  readonly year: number
  /** What the sale pays, in today's dollars. */
  readonly real: number
  /** What it leaves for that year's income and savings, in the loan's own dollars; 0 where the sale pays it all. */
  readonly leftOver: number
  /** What was owed when the sale closed, and the year's own payments before that, both in the loan's own dollars. */
  readonly owed: number
  readonly payments: number
}

/** Under half a cent is float dust, never a debt. */
const HALF_CENT = 0.005

/**
 * What the plan's open home sales pay of their loans. A closing pays the loan before the money reaches the seller, so a loan
 * whose early payoff falls in a sale's year is taken from the money that sale keeps, up to all of it, in list order. The run
 * reads this at both ends: the sale brings that much less ({@link keptAfterLoans}) and the year's loan payments charge that
 * much less (`loanPaymentsRealFor`), so a dollar is paid once. A closed sale's money is in the balances already, and the
 * care card's sale has no year: neither pays one here. `priceShift` is the build's own, as every figure fixed in dollars
 * takes.
 *
 * THE SALE CLOSES AT ITS YEAR'S END, as its money comes, so the year's own payments are made first and the sale pays what is
 * left after them. (An early payoff with no sale to pay it is paid at the year's start, with no payments: `loanSchedule`.)
 */
export function salePaidLoans(d: Pick<ScenarioDraft, 'oneTimeInflows' | 'loans' | 'startCalendarYear'>, priceShift: PriceShift): readonly SalePaidLoan[] {
  const out: SalePaidLoan[] = []
  const owed = new Map<string, number>()
  for (const sale of d.oneTimeInflows ?? []) {
    if (sale.kind !== 'homeSale' || sale.closed === true || sale.year < d.startCalendarYear) continue
    let kept = sale.amountReal
    for (const loan of d.loans ?? []) {
      if (loan.payoffYear !== sale.year) continue
      const { payoffLump, lastChargeYear } = loanSchedule(loan, sale.year, sale.year)
      if (payoffLump === undefined || lastChargeYear !== sale.year) continue
      const { payoffYear: _early, ...onItsPayments } = loan
      const usual = loanSchedule(onItsPayments, sale.year, sale.year)
      const left = usual.endBalanceByYear[0] ?? payoffLump
      const deflator = nominalDeflator(d.startCalendarYear, sale.year - d.startCalendarYear, priceShift)
      const due = owed.get(loan.id) ?? left
      const real = Math.min(kept, due / deflator)
      if (real < HALF_CENT) continue
      kept -= real
      const rest = due - real * deflator
      const leftOver = rest < HALF_CENT ? 0 : rest
      owed.set(loan.id, leftOver)
      out.push({ saleId: sale.id, loanId: loan.id, year: sale.year, real, leftOver, owed: left, payments: usual.byYear[0]! })
    }
  }
  return out
}

/** What a sale brings to savings once it has paid its loans, in today's dollars. */
export function keptAfterLoans(sale: Pick<OneTimeHomeSale, 'id' | 'amountReal'>, paid: readonly SalePaidLoan[]): number {
  const own = paid.filter((p) => p.saleId === sale.id)
  if (own.length === 0) return sale.amountReal
  const left = own.reduce((kept, p) => kept - p.real, sale.amountReal)
  return left < HALF_CENT ? 0 : left
}

/** What a loan's early payoff year still charges, in the loan's own dollars: its lump, or, where a sale pays it, that year's
 *  payments and whatever the sale could not cover. */
export function payoffYearCharge(loan: Pick<LoanRecord, 'id'>, lump: number, paid: readonly SalePaidLoan[]): number {
  const last = paid.filter((p) => p.loanId === loan.id).at(-1)
  return last === undefined ? lump : last.payments + last.leftOver
}

/** The part of that charge that is no usual payment: all of the lump, or what a sale left of it. */
export const lumpAfterSale = (loan: Pick<LoanRecord, 'id'>, lump: number, paid: readonly SalePaidLoan[]): number => paid.filter((p) => p.loanId === loan.id).at(-1)?.leftOver ?? lump
