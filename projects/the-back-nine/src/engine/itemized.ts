/**
 * Itemized deductions, and gifts sent straight from an IRA (`docs/plans/features/tax-losses-and-deductions-build-spec.md`,
 * Build B). `taxCore` compares {@link itemizedDeduction} with the standard deduction each year and takes the larger.
 *
 * THE LAW, per year (quotes and links in each constant's citation):
 *   1. State and local taxes: property tax and state income tax share one cap ({@link saltCapReal}), less as income rises.
 *   2. Home-loan interest, on a balance up to a limit ({@link homeInterestAllowed}, used once by intake).
 *   3. Cash gifts: at most 60% of income, then only the part over 0.5% of income.
 *   4. Medical costs: the part over 7.5% of income.
 *   5. In the 37% bracket the total falls by 2/37 of the smaller of itself and the taxable income before it over the
 *      bracket's start.
 * Income is AGI throughout, read at $0 when it is under $0. As income rises each part falls, or grows by less than the income
 * does, so taxable income never falls: the property the tax gross-up and the rail searches stand on.
 *
 * PURE; every figure is in the run's real dollars, and each dollar figure the law freezes is divided by the year's price
 * level. A run that enters nothing to itemize never calls this module.
 */
import {
  chainedIndexGap,
  charitableGiving,
  homeLoanInterestLimit,
  iraGiftToCharity,
  itemizedDeductionCut,
  medicalDeductionFloor,
  saltCap,
} from '@engine/constants'
import { cumulativePriceIndex, frameDollarsPer, type PriceShift } from '@engine/priceIndex'
import type { FilingStatus, ItemizedDeduction, ItemizedParams, ItemizedYear } from '@shared/model'

/** The first tax year the itemizing figures cover. An earlier year throws: nothing here says what it allowed. */
export const FIRST_ITEMIZED_YEAR = saltCap.value.firstYear

/** The first year of the state and local cap's low figure, after its last rising one. */
export const SALT_CAP_DROP_YEAR = saltCap.value.lastRisingYear + 1

/** How far the law has raised its state and local figures by a year: 1% a year through the last rising one. */
function saltRise(calendarYear: number): number {
  let rise = 1
  for (let y = saltCap.value.firstYear; y < calendarYear; y++) rise *= 1 + saltCap.value.yearlyRise
  return rise
}

/** The state and local cap for a plan that starts in `startYear`, before a high income lowers it, in that year's own dollars;
 *  for a start after the last rising year, that year's. Only the drawer's sentence reads it. */
export function saltCapPrinted(startYear: number): { readonly year: number; readonly cap: number } {
  const year = Math.min(Math.max(startYear, saltCap.value.firstYear), saltCap.value.lastRisingYear)
  return { year, cap: Math.round(saltCap.value.cap * saltRise(year)) }
}

/** The most state and local tax a return may deduct in `calendarYear` at an income of `agi`, real dollars. */
export function saltCapReal(agi: number, calendarYear: number, priceShift: PriceShift): number {
  const law = saltCap.value
  if (!Number.isInteger(calendarYear) || calendarYear < law.firstYear) {
    throw new Error(`[itemized] the deduction figures start in ${law.firstYear} (got ${calendarYear}) (burned/062)`)
  }
  const index = cumulativePriceIndex(calendarYear, priceShift)
  if (calendarYear > law.lastRisingYear) return law.capAfter / index
  const rise = saltRise(calendarYear)
  const overLine = Math.max(0, agi - (law.incomeLine * rise) / index)
  return Math.max(law.floor / index, (law.cap * rise) / index - law.incomeRate * overLine)
}

/** The part of a year's cash gifts a list may hold at an `income` never under $0 (IRC §170), and of its medical costs (§213):
 *  the federal list and North Carolina's read the same two. */
const givingAllowed = (giving: number, income: number): number => {
  const gifts = charitableGiving.value
  return Math.max(0, Math.min(giving, gifts.cashShareOfIncome * income) - gifts.floorShareOfIncome * income)
}
const medicalAllowed = (medical: number, income: number): number => Math.max(0, medical - medicalDeductionFloor.value * income)

/** A year's itemized deductions at an income of `agi`. `seniorBonus` comes off income before the high-income cut (it is no
 *  itemized deduction, so it is neither cut nor in the income tested); `topBracketStart` is where the 37% bracket starts. */
export function itemizedDeduction(
  items: ItemizedYear,
  agi: number,
  seniorBonus: number,
  topBracketStart: number,
  calendarYear: number,
  priceShift: PriceShift,
): ItemizedDeduction {
  const income = Math.max(0, agi)
  const stateAndLocal = Math.min(items.propertyTax + items.stateTax, saltCapReal(income, calendarYear, priceShift))
  const giving = givingAllowed(items.giving, income)
  const medical = medicalAllowed(items.medical, income)
  const allowed = stateAndLocal + items.homeInterest + giving + medical
  const { numerator, denominator } = itemizedDeductionCut.value
  const cut = (numerator * Math.min(allowed, Math.max(0, income - seniorBonus - topBracketStart))) / denominator
  return { stateAndLocal, homeInterest: items.homeInterest, giving, medical, cut, total: allowed - cut }
}

/** A year's itemized deductions on a state's own return, at a federal `agi` (North Carolina, G.S. 105-153.5(a)(2)): home-loan
 *  interest plus the property tax §164 allows, at most `homeCostsCap` together (nominal dollars: the statute froze it), then
 *  giving and medical costs as the federal list reads them. State income tax is not on it, so property tax has §164's cap to
 *  itself; the high-income cut (§68) does not apply.
 *  Under its 60% ceiling, giving can grow a little faster than the state's base: a dollar drawn can lift federal income by up to
 *  $1.85 where more Social Security becomes taxed, and the state's base by $1. So there the state's tax falls a little as
 *  income rises (`taxOverlay.workingYearStateCharge` has the working year's rule). */
export function stateItemizedDeduction(items: ItemizedYear, agi: number, homeCostsCap: number, calendarYear: number, priceShift: PriceShift): number {
  const income = Math.max(0, agi)
  const propertyTax = Math.min(items.propertyTax, saltCapReal(income, calendarYear, priceShift))
  const home = Math.min(propertyTax + items.homeInterest, homeCostsCap / cumulativePriceIndex(calendarYear, priceShift))
  return home + givingAllowed(items.giving, income) + medicalAllowed(items.medical, income)
}

/** The most {@link stateItemizedDeduction} can come to at any income. */
export function stateItemizedCeiling(items: ItemizedYear, homeCostsCap: number, calendarYear: number, priceShift: PriceShift): number {
  const propertyTax = Math.min(items.propertyTax, saltCapReal(0, calendarYear, priceShift))
  return Math.min(propertyTax + items.homeInterest, homeCostsCap / cumulativePriceIndex(calendarYear, priceShift)) + items.giving + items.medical
}

/** The cash gifts a return that takes the standard deduction may deduct beside it, real dollars (IRC §170(p)). */
export function nonItemizerGiving(giving: number, filing: FilingStatus, calendarYear: number, priceShift: PriceShift): number {
  const { nonItemizerMfj, nonItemizerSingle } = charitableGiving.value
  return Math.min(giving, (filing === 'mfj' ? nonItemizerMfj : nonItemizerSingle) / cumulativePriceIndex(calendarYear, priceShift))
}

/** The most {@link itemizedDeduction} can come to at any income: what a rail search bounds itself by. */
export function itemizedCeiling(items: ItemizedYear, calendarYear: number, priceShift: PriceShift): number {
  return Math.min(items.propertyTax + items.stateTax, saltCapReal(0, calendarYear, priceShift)) + items.homeInterest + items.giving + items.medical
}

/** The interest on a home's loans that the law lets a return deduct: all of it up to the balance limit, then the limit's
 *  share of the balance. Every loan together, in the year's own dollars (the limit is a frozen dollar figure). Intake reads
 *  it once a year of the walk and hands the engine the result (`ItemizedParams.homeInterestReal`). */
export function homeInterestAllowed(interest: number, averageBalance: number): number {
  if (!(interest >= 0) || !(averageBalance >= 0)) throw new Error(`[itemized] a loan's interest and balance must be ≥ 0 (got ${interest}, ${averageBalance})`)
  const limit = homeLoanInterestLimit.value
  return averageBalance > limit ? (interest * limit) / averageBalance : interest
}

/** Is a run's {@link ItemizedParams} well formed for this plan? The refusal's words, or null. Finiteness first: a NaN sails
 *  through every compare. */
export function itemizedRefusal(
  items: ItemizedParams,
  plan: { readonly firstYear: number; readonly years: number; readonly people: number; readonly pretaxByPerson: boolean; readonly taxOn: boolean },
): string | null {
  const { years, people } = plan
  if (!plan.taxOn) return 'itemized needs tax on'
  if (plan.firstYear < FIRST_ITEMIZED_YEAR) return `itemized needs a first year of ${FIRST_ITEMIZED_YEAR} or later (the law's figures start there)`
  const money = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0
  for (const key of ['propertyTaxReal', 'homeInterestReal'] as const) {
    const list: unknown = items[key]
    if (!Array.isArray(list) || list.length < years) return `itemized ${key} must hold one figure a year of the horizon`
    for (let t = 0; t < list.length; t++) if (!money(list[t])) return `itemized ${key} must be finite and ≥ 0`
  }
  if (!money(items.givingReal)) return 'itemized givingReal must be finite and ≥ 0'
  for (const key of ['medical', 'careCounts'] as const) if (items[key] !== undefined && items[key] !== true) return `itemized ${key} must be true or absent`
  if (items.careCounts === true && items.medical !== true) return 'itemized careCounts needs medical'
  const some = (list: readonly number[]): boolean => list.some((x) => x > 0)
  if (!some(items.propertyTaxReal) && !some(items.homeInterestReal) && !(items.givingReal > 0) && items.medical !== true)
    return 'itemized must be absent when nothing in it is above 0 (one OFF shape)'
  const shares: unknown = items.iraGiftShareByPerson
  if (shares !== undefined) {
    if (!plan.pretaxByPerson) return 'itemized iraGiftShareByPerson needs the per-person pre-tax split'
    if (!Array.isArray(shares) || shares.length !== people) return 'itemized iraGiftShareByPerson must hold one share a person'
    for (let i = 0; i < shares.length; i++) if (!money(shares[i]) || (shares[i] as number) > 1) return 'itemized iraGiftShareByPerson must hold shares from 0 to 1'
    if (!some(shares as number[]) || !(items.givingReal > 0))
      return 'itemized iraGiftShareByPerson must be absent when no one can give from an IRA (one OFF shape)'
  }
  return null
}

// =========================================================================
// Gifts sent straight from an IRA (IRC §408(d)(8)).
// =========================================================================

/** The most one person may give from an IRA in `calendarYear`, real dollars: the newest printed limit at or before the year,
 *  carried on by the chained index the law raises it by. */
export function iraGiftLimitReal(calendarYear: number, priceShift: PriceShift): number {
  const { limits } = iraGiftToCharity.value
  let printed = limits[0]!
  if (!Number.isInteger(calendarYear) || calendarYear < printed.taxYear) {
    throw new Error(`[itemized] the IRA gift limits start in ${printed.taxYear} (got ${calendarYear}) (burned/062)`)
  }
  for (const row of limits) if (row.taxYear <= calendarYear) printed = row
  let limit = printed.limit * frameDollarsPer(printed.taxYear, priceShift)
  for (let y = printed.taxYear; y < calendarYear; y++) limit *= 1 - chainedIndexGap.value.realShrinkPerYear
  return limit
}

/** May a person give from an IRA in the year they reach `ageInYear`? The law asks for 70½ on the day of the gift; only from
 *  the year they turn 71 has every birthday passed it by June 30. */
export const iraGiftAge = (ageInYear: number): boolean => ageInYear >= Math.ceil(iraGiftToCharity.value.attainedAge)

/** One person's room for a gift from an IRA this year. */
export interface IraGiftSource {
  /** Their own pre-tax balance as the year's draws find it, and the year's required withdrawal from it. */
  readonly pretax: number
  readonly required: number
  /** The share of both that sits in IRAs. */
  readonly iraShare: number
}

/** One year's gifts from an IRA: each person's, and the part of each that met a required withdrawal. */
export interface IraGiftYear {
  readonly total: number
  readonly byPerson: readonly number[]
  readonly requiredMet: readonly number[]
}

/**
 * Sizes a year's gifts from an IRA: `most` (the year's giving, or what is left of its need if smaller) taken from the people
 * who may give (`undefined` for one who may not), each at most the yearly limit and the IRA share of their pre-tax money.
 * Required withdrawals are met first, as each such dollar is one less of taxed income; the rest splits by the room left.
 * `undefined` when nothing can be given.
 */
export function iraGiftsForYear(most: number, sources: readonly (IraGiftSource | undefined)[], yearlyLimit: number): IraGiftYear | undefined {
  const room = sources.map((s) => (s === undefined ? 0 : Math.min(yearlyLimit, s.pretax * s.iraShare)))
  const firstDollars = sources.map((s, i) => (s === undefined ? 0 : Math.min(room[i]!, s.required * s.iraShare)))
  const allRoom = room.reduce((a, b) => a + b, 0)
  const allFirst = firstDollars.reduce((a, b) => a + b, 0)
  const total = Math.min(most, allRoom)
  if (!(total > 0)) return undefined
  const byPerson =
    total <= allFirst
      ? firstDollars.map((x) => (total * x) / allFirst)
      : firstDollars.map((x, i) => x + ((total - allFirst) * (room[i]! - x)) / (allRoom - allFirst))
  return { total, byPerson, requiredMet: byPerson.map((x, i) => Math.min(x, firstDollars[i]!)) }
}
