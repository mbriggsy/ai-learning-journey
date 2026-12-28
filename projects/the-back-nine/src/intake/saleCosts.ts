/**
 * src/intake/saleCosts.ts: the two homes' yearly costs typed on a home sale (saved shape 50), and what a change to the sale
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
import { loanProblems, loanSchedule } from './loanSchedule'
import { withPurchases } from './purchases'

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

/** The plan once a sale goes. A move that happened leaves both costs in their years, as purchases of their own, and every
 *  loan alone. One that never will: the next home's cost goes, and this home's goes on with no last year. That cost is never
 *  taken out: it left his expenses when he typed it here, so without it the plan would hold no home cost at all. Each loan
 *  the sale paid off goes back to its own payments. `d` still holds the sale, which the caller takes out. */
export function withoutSale(d: ScenarioDraft, sale: Pick<OneTimeHomeSale, 'id' | 'year' | 'closed'>): ScenarioDraft {
  const happened = saleHappened(d, sale)
  const freed = happened ? d : withLoansChanged(d, saleLoans(d, sale.id, sale.year), payoffDropped)
  if (!(d.purchases ?? []).some((p) => p.saleId === sale.id)) return freed
  return withPurchases(
    freed,
    d.purchases!.flatMap((p) => {
      if (p.saleId !== sale.id) return [p]
      const { saleId: _sale, saleSide: side, ...own } = p
      if (happened) return [own]
      if (side === 'after') return []
      const { throughYear: _through, ...on } = own
      return [on]
    }),
  )
}

/** What a change to a sale did beside the sale itself, for the words that say so: which costs it held, and each loan whose
 *  early payoff moved or went. */
export interface SaleEffects {
  readonly before: boolean
  readonly after: boolean
  readonly loansMoved: readonly string[]
  readonly loansFreed: readonly string[]
}

export function saleEffects(from: ScenarioDraft, to: Pick<ScenarioDraft, 'loans'>, saleId: string): SaleEffects {
  const changed = (d: LoanRecord): LoanRecord | undefined => {
    const now = (to.loans ?? []).find((l) => l.id === d.id)
    return now !== undefined && now.payoffYear !== d.payoffYear ? now : undefined
  }
  const named = (gone: boolean): readonly string[] =>
    (from.loans ?? []).flatMap((l) => {
      const now = changed(l)
      return now !== undefined && (now.payoffYear === undefined) === gone ? [l.name] : []
    })
  return { before: recordOf(from, saleId, 'before') !== undefined, after: recordOf(from, saleId, 'after') !== undefined, loansMoved: named(false), loansFreed: named(true) }
}
