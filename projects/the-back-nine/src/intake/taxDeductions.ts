/**
 * src/intake/taxDeductions.ts: what the household may deduct on their tax return (`CurrentScenario.taxDeductions`, lane
 * tax-b5's Build B), as the run and the screens read it. ONE home for what counts: the run ({@link itemizedParamsFor}), the
 * card and the drawer all read {@link countedDeductions}, so no screen can say a figure counts that the run leaves out.
 *
 * B9 never adds one of these costs to spending. Property tax and giving count only once the household says their expenses
 * hold them; a loan's payments, medical costs and care costs are in the plan already.
 */
import { FIRST_ITEMIZED_YEAR, homeInterestAllowed } from '@engine/itemized'
import type { PriceShift } from '@engine/priceIndex'
import type { AccountKind, DeductibleCost, ItemizedParams, LoanRecord } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { loanSchedule } from './loanSchedule'
import { planCountsCare } from './longTermCare'
import { nominalDeflator } from './priceFrame'

type DeductionsDraft = Pick<ScenarioDraft, 'taxDeductions' | 'loans' | 'oneTimeInflows' | 'longTermCareByPerson' | 'startCalendarYear'>

/** What counts today. */
export interface CountedDeductions {
  /** Dollars a year, today's: $0 where nothing is entered, or their expenses do not hold it yet. */
  readonly propertyTax: number
  readonly giving: number
  /** The home's loans the plan still holds, in the plan's order. */
  readonly homeLoans: readonly LoanRecord[]
  readonly medical: boolean
  /** Care costs too: only beside {@link medical}, and only where the plan has a care cost. */
  readonly care: boolean
  /** Giving goes straight from an IRA where the law lets it. */
  readonly fromIra: boolean
  /** The last year property tax and the home's loans count: the year the plan sells the main home owned today. Absent with no
   *  such sale. A sale that has closed is of a home already gone: the property tax and the loans on this card are the home's
   *  that followed it. */
  readonly homeUntil?: number
}

const counts = (cost: DeductibleCost | undefined): number => (cost?.inExpenses === true ? cost.amount : 0)

/** Whether a cost above $0 waits for the answer that their expenses hold it, so B9 leaves it out for now. */
export const waitsForExpenses = (cost: DeductibleCost | undefined): boolean => cost !== undefined && cost.amount > 0 && cost.inExpenses !== true

export function countedDeductions(d: DeductionsDraft): CountedDeductions {
  const said = d.taxDeductions
  const ids = new Set(said?.homeLoanIds ?? [])
  const giving = counts(said?.giving)
  const sales = (d.oneTimeInflows ?? []).flatMap((item) => (item.kind === 'homeSale' && item.mainHome && item.closed !== true ? [item.year] : []))
  return {
    propertyTax: counts(said?.propertyTax),
    giving,
    homeLoans: ids.size === 0 ? [] : (d.loans ?? []).filter((l) => ids.has(l.id)),
    medical: said?.medical === true,
    care: said?.medical === true && said.care === true && planCountsCare(d.longTermCareByPerson),
    fromIra: giving > 0 && said?.giving?.fromIra === true,
    ...(sales.length > 0 ? { homeUntil: Math.min(...sales) } : {}),
  }
}

/** The kinds a gift can leave straight from (IRC §408(d)(8): an IRA; never a workplace plan, a Roth here, or an inherited IRA,
 *  which B9 spends down on its own rules). Exhaustive, so a new kind fails to compile until it has an answer. */
const GIVES_TO_CHARITY: Readonly<Record<AccountKind, boolean>> = {
  '401k': false,
  '403b': false,
  'traditional-ira': true,
  'roth-401k': false,
  'roth-ira': false,
  brokerage: false,
  hsa: false,
  'inherited-ira': false,
}

/** The accounts one person's pre-tax money is in, as `accountSources` groups them. */
type PretaxAccounts = readonly { readonly kind: AccountKind; readonly valueToday: number }[]

/** Each person's IRA dollars over their pre-tax dollars today; $0 of pre-tax money is a share of 0. */
export const iraShares = (pretaxByPerson: readonly PretaxAccounts[]): number[] =>
  pretaxByPerson.map((accounts) => {
    const sum = (list: PretaxAccounts): number => list.reduce((s, a) => s + a.valueToday, 0)
    const all = sum(accounts)
    return all > 0 ? sum(accounts.filter((a) => GIVES_TO_CHARITY[a.kind])) / all : 0
  })

/**
 * The engine's `OverlayParams.itemized`, or undefined where nothing would count (one OFF shape: a blank card, a typed $0 and a
 * cost their expenses do not hold build the run they always did). Property tax and giving hold their value with prices, so
 * they are flat in the run's real dollars. The home's loans are in fixed dollars: their interest is summed, limited once a year
 * over all of them together ({@link homeInterestAllowed}), then divided by the same price growth as their payments
 * (`intakeMap.loanPaymentsRealFor`). A plan whose first year is before {@link FIRST_ITEMIZED_YEAR} keeps the standard deduction.
 */
export function itemizedParamsFor(d: DeductionsDraft, pretaxByPerson: readonly PretaxAccounts[], horizonYears: number, priceShift: PriceShift): ItemizedParams | undefined {
  const start = d.startCalendarYear
  if (start < FIRST_ITEMIZED_YEAR) return undefined
  const { propertyTax, giving, homeLoans, medical, care, fromIra, homeUntil } = countedDeductions(d)
  const years = Array.from({ length: horizonYears }, (_, t) => t)
  const owned = (t: number): boolean => homeUntil === undefined || start + t <= homeUntil
  const schedules = homeLoans.map((loan) => loanSchedule(loan, start, start + horizonYears - 1))
  const sumAt = (t: number, of: 'interestByYear' | 'averageBalanceByYear'): number => schedules.reduce((s, x) => s + x[of][t]!, 0)
  const propertyTaxReal = years.map((t) => (owned(t) ? propertyTax : 0))
  const homeInterestReal = years.map((t) =>
    owned(t) ? homeInterestAllowed(sumAt(t, 'interestByYear'), sumAt(t, 'averageBalanceByYear')) / nominalDeflator(start, t, priceShift) : 0,
  )
  const some = (list: readonly number[]): boolean => list.some((x) => x > 0)
  if (!some(propertyTaxReal) && !some(homeInterestReal) && !(giving > 0) && !medical) return undefined
  const shares = fromIra ? iraShares(pretaxByPerson) : []
  return {
    propertyTaxReal,
    homeInterestReal,
    givingReal: giving,
    ...(medical ? { medical: true } : {}),
    ...(care ? { careCounts: true } : {}),
    ...(some(shares) ? { iraGiftShareByPerson: shares } : {}),
  }
}
