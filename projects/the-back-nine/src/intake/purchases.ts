/**
 * The purchases, the intake half (the spending-by-year build, 2026-12-23): the saved list (`CurrentScenario.purchases`) to
 * the engine's input (`SimulationParams.purchasesReal`), and the readers every screen shares, so "which years does this
 * purchase charge?" has one answer.
 */
import type { PurchaseRecord, SimulationParams } from '@shared/model'
import { withoutPoints, type PriceShift } from '@engine/priceIndex'
import type { ScenarioDraft } from '@store/memoryModel'
import { ratedLineFactors } from './priceFrame'

/** Whether a purchase comes every year, for more than one year. Any other is a one-off in the year it falls. A home's cost
 *  typed on a sale always does, where the home sells in the first year too: a home costs money before and after. */
export const comesEveryYear = (p: Pick<PurchaseRecord, 'year' | 'everyYears' | 'throughYear' | 'saleSide'>): boolean =>
  p.saleSide !== undefined || (p.everyYears === 1 && (p.throughYear === undefined || p.throughYear > p.year))

/** The calendar years from `from` through `to` (both in) that a purchase is paid in: its own year, and each later turn of a
 *  repeat through its last year. A repeat that began before `from` still charges its later turns. */
export function purchaseYears(p: Pick<PurchaseRecord, 'year' | 'everyYears' | 'throughYear'>, from: number, to: number): readonly number[] {
  if (p.everyYears === undefined) return p.year >= from && p.year <= to ? [p.year] : []
  const last = Math.min(to, p.throughYear ?? to)
  const years: number[] = []
  const behind = Math.max(0, Math.ceil((from - p.year) / p.everyYears))
  for (let y = p.year + behind * p.everyYears; y <= last; y += p.everyYears) years.push(y)
  return years
}

/** What a purchase costs in one calendar year it is paid in, in the engine's real dollars. With no change of its own that is
 *  the figure as entered: it is in today's dollars already, so it takes no deflator and no price shift. With its own yearly
 *  change it follows a budget line's rule (`ratedLineFactors`): today's price grows from the plan's first year, and only the
 *  same dollar amount every year (rate 0) takes the build's price shift. */
function costFactors(p: PurchaseRecord, startCalendarYear: number, horizonYears: number, priceShift: PriceShift): readonly number[] | null {
  if (p.growthRate === undefined) return null
  return ratedLineFactors(p.growthRate, startCalendarYear, horizonYears, p.growthRate === 0 ? priceShift : withoutPoints(priceShift))
}

/** What a purchase costs in one calendar year it is paid in, in the plan's own dollars. */
export function purchaseCostIn(p: PurchaseRecord, startCalendarYear: number, year: number, priceShift: PriceShift): number {
  const t = Math.max(0, year - startCalendarYear)
  return p.amount * (costFactors(p, startCalendarYear, t + 1, priceShift)?.[t] ?? 1)
}

/** The engine's key, PRESENCE-KEYED: no key when no purchase is charged inside the run, so a plan whose purchases are all in
 *  the past builds the run of a plan with none. */
export function purchasesParams(
  purchases: readonly PurchaseRecord[] | undefined,
  startCalendarYear: number,
  horizonYears: number,
  priceShift: PriceShift,
): Pick<SimulationParams, 'purchasesReal' | 'oneOffPurchasesReal'> {
  const byYear = new Array<number>(horizonYears).fill(0)
  const yearly = new Array<number>(horizonYears).fill(0)
  let charged = false
  let anyOneOff = false
  for (const p of purchases ?? []) {
    const factors = costFactors(p, startCalendarYear, horizonYears, priceShift)
    for (const y of purchaseYears(p, startCalendarYear, startCalendarYear + horizonYears - 1)) {
      const t = y - startCalendarYear
      const cost = factors === null ? p.amount : p.amount * factors[t]!
      byYear[t]! += cost
      charged = true
      if (comesEveryYear(p)) yearly[t]! += cost
      else anyOneOff = true
    }
  }
  if (!charged) return {}
  return { purchasesReal: byYear, ...(anyOneOff ? { oneOffPurchasesReal: byYear.map((x, t) => Math.max(0, x - yearly[t]!)) } : {}) }
}

/** The purchases the plan charges in one calendar year, in the draft's order. */
export function purchasesInYear(d: Pick<ScenarioDraft, 'purchases'>, year: number): readonly PurchaseRecord[] {
  return (d.purchases ?? []).filter((p) => purchaseYears(p, year, year).length > 0)
}

/** The purchases still to be paid in the plan's own years (from its first year on). */
export function purchasesAhead(d: Pick<ScenarioDraft, 'purchases' | 'startCalendarYear'>, lastYear: number): readonly PurchaseRecord[] {
  return (d.purchases ?? []).filter((p) => purchaseYears(p, d.startCalendarYear, lastYear).length > 0)
}

/** What a move of the plan's first year to `year` leaves behind: each purchase with a payment in the years it passes, except one
 *  that comes every year. A moved plan never charges those payments, so the move asks about each one (`moveChecks`). `later`:
 *  it has payments still to come. */
export function purchasesLeftBehind(
  d: Pick<ScenarioDraft, 'purchases' | 'startCalendarYear'>,
  year: number,
): readonly { readonly purchase: PurchaseRecord; readonly years: readonly number[]; readonly later: boolean }[] {
  return (d.purchases ?? []).flatMap((purchase) => {
    const years = comesEveryYear(purchase) ? [] : purchaseYears(purchase, d.startCalendarYear, year - 1)
    return years.length === 0 ? [] : [{ purchase, years, later: purchase.everyYears !== undefined && purchaseYears(purchase, year, year + purchase.everyYears).length > 0 }]
  })
}

/** The one-off purchases the plan charges in one calendar year. */
export const oneOffsInYear = (d: Pick<ScenarioDraft, 'purchases'>, year: number): readonly PurchaseRecord[] => purchasesInYear(d, year).filter((p) => !comesEveryYear(p))

/** The purchases list: set it, or strip the KEY when empty (never `[]`). Profile's drawer and a what-if's added purchase both
 *  write through it. */
export function withPurchases(d: ScenarioDraft, list: readonly PurchaseRecord[]): ScenarioDraft {
  if (list.length > 0) return { ...d, purchases: list }
  const { purchases: _list, ...rest } = d
  return rest
}
