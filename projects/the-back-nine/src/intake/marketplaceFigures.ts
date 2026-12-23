/**
 * src/intake/marketplaceFigures.ts: the two marketplace prices a plan runs on, the plan he'd buy and the benchmark (his
 * sit-down's note 26: "most mortals (especially this one) doesn't fucking know").
 *
 * The household types them, or picks where B9 takes them from (`health.marketplaceArea`): a county on the government's
 * price list, or the state's average where that list leaves the state out. **A figure in the plan was typed, and wins. A
 * blank one beside a picked place is B9's own**, worked out here each time it is read, from the ages, the state, the plan's
 * year and the list B9 carries now. Nothing stores B9's price, so a birth year, a move, a new year or the next list can
 * never leave an old one behind.
 *
 * A TYPED PRICE FROM AN EARLIER YEAR (`health.marketplaceQuoteYear`, written when a plan moves to a later year) is worked out
 * for the plan's own year at every read, never read as it stands: last year's price at this year's ages is too low, the rosy
 * side. It takes the two steps the plan's own run took from it: how much premiums rose (`quoteForwardToPlanYear`), and each
 * person's year on the age curve. So a plan moved a year reads the price its next year already read
 * (`__tests__/marketplaceQuoteYear.test.ts`).
 *
 * THE ONE HOME of both figures: the run, the missing facts, the cards and the drawer read {@link marketplaceFigures}, never
 * `enrolledPremiumMonthlyToday` or `slcspMonthlyToday`. A place that no longer fits the state prices nothing, so both
 * figures are asked again rather than read from the wrong county.
 */
import {
  countyMarketplaceQuote,
  MARKETPLACE_PRICES_DUE_ON,
  marketplaceCounties,
  marketplaceCountyPrices,
  stateAverageMarketplaceQuote,
  type MarketplaceCounty,
  type MarketplaceQuote,
} from '@engine/constants'
import { marketplaceAgeFactor, quoteForwardToPlanYear, quoteInPlanYear } from '@engine/healthOverlay'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import type { HealthIntakeV3, RetirementState } from '@shared/model'

/** What the prices are worked out from: a draft, or a saved plan. */
export interface MarketplaceInputs {
  readonly people: ReadonlyArray<{ readonly currentAge?: number }>
  readonly retirementState?: RetirementState
  readonly startCalendarYear: number
  readonly health: Pick<HealthIntakeV3, 'enrolledPremiumMonthlyToday' | 'slcspMonthlyToday' | 'marketplaceArea' | 'marketplaceQuoteYear'>
}

/** Where B9 can take prices from in a state: its counties, or its own average. Null where B9 has neither. */
export type MarketplacePlaces =
  | { readonly kind: 'counties'; readonly counties: readonly MarketplaceCounty[] }
  | { readonly kind: 'average'; readonly state: RetirementState }

export function marketplacePlaces(state: RetirementState | undefined): MarketplacePlaces | null {
  if (state === undefined) return null
  const counties = marketplaceCounties(state)
  if (counties.length > 0) return { kind: 'counties', counties }
  return stateAverageMarketplaceQuote(state, []) === null ? null : { kind: 'average', state }
}

/** The picked place, while it still belongs to the household's state. */
export function marketplaceAreaOf(d: MarketplaceInputs): string | undefined {
  const area = d.health.marketplaceArea
  const places = marketplacePlaces(d.retirementState)
  if (area === undefined || places === null) return undefined
  const fits = places.kind === 'average' ? area === places.state : places.counties.some((c) => c.fips === area)
  return fits ? area : undefined
}

/** The ages B9 prices, everyone under 65 (the run's own rule, `escalateQuote`), or null while an age is unknown, is under
 *  the 21 the lists start at, or nobody is under 65. */
export function marketplaceAges(d: Pick<MarketplaceInputs, 'people'>): readonly number[] | null {
  const ages: number[] = []
  for (const { currentAge } of d.people) {
    if (currentAge === undefined || !Number.isInteger(currentAge) || currentAge < 21) return null
    if (currentAge < 65) ages.push(currentAge)
  }
  return ages.length > 0 ? ages : null
}

/** The year B9's lists are for, while the plan starts before it; null once the plan has caught up. In that gap a price quoted
 *  now is next year's, and the run, which reads a typed price at the plan's own year, raises it for that year again. */
export const listYearAhead = (d: Pick<MarketplaceInputs, 'startCalendarYear'>): number | null => {
  const { coverageYear } = marketplaceCountyPrices.value
  return d.startCalendarYear < coverageYear ? coverageYear : null
}

/** B9's own prices for a plan. */
export interface B9Prices {
  /** The county's name, or null for the state's average. */
  readonly county: string | null
  /** The year the list is for, and the benchmark it gives for the ages in the plan's own year, before it is taken back. */
  readonly coverageYear: number
  readonly listBenchmarkMonthly: number
  /** How many people it prices. */
  readonly covers: number
  /** Both prices as the run reads them, at the plan's own year (`quoteInPlanYear`: the run raises premiums each year itself,
   *  so a 2027 price typed into a 2026 plan would take 2027's jump twice). */
  readonly planMonthly: number
  readonly benchmarkMonthly: number
  /** The plan's year, where the list's prices were taken back to it. */
  readonly takenBackTo: number | null
}

/** B9's own prices for the picked place, or null while there is none, or an age is missing. */
export function b9Prices(d: MarketplaceInputs): B9Prices | null {
  const area = marketplaceAreaOf(d)
  const ages = marketplaceAges(d)
  if (area === undefined || ages === null) return null
  const places = marketplacePlaces(d.retirementState)
  const county = places?.kind === 'counties' ? (places.counties.find((c) => c.fips === area)?.name ?? null) : null
  const quote: MarketplaceQuote | null = county === null ? stateAverageMarketplaceQuote(area, ages) : countyMarketplaceQuote(area, ages)
  if (quote === null) return null
  const inPlanYear = (monthly: number): number => quoteInPlanYear(monthly, quote.coverageYear, d.startCalendarYear)
  return {
    county,
    coverageYear: quote.coverageYear,
    listBenchmarkMonthly: quote.benchmarkMonthly,
    covers: ages.length,
    planMonthly: inPlanYear(quote.planMonthly),
    benchmarkMonthly: inPlanYear(quote.benchmarkMonthly),
    takenBackTo: d.startCalendarYear < quote.coverageYear ? d.startCalendarYear : null,
  }
}

/** The age curve's step for the household from `gap` years ago to now: everyone under 65 then, against everyone under 65 now.
 *  Someone who turned 65 between leaves the price, as they leave the run's own list (`escalateQuote`). 1 while an age is
 *  missing (it is owed, and nothing runs) or nobody is under 65 now (nothing reads the price). */
function ageStep(people: MarketplaceInputs['people'], gap: number): number {
  let then = 0
  let now = 0
  for (const { currentAge } of people) {
    if (currentAge === undefined || !Number.isFinite(currentAge)) return 1
    if (currentAge - gap < 65) then += marketplaceAgeFactor(currentAge - gap)
    if (currentAge < 65) now += marketplaceAgeFactor(currentAge)
  }
  return then > 0 && now > 0 ? now / then : 1
}

/** The typed prices as the plan's own year reads them, undefined where one is blank. `from`: the earlier year they were typed
 *  for, or null where they are for the plan's own year and read as they stand. */
function typedPrices(d: MarketplaceInputs): { readonly from: number | null; readonly enrolled: number | undefined; readonly slcsp: number | undefined } {
  const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp, marketplaceQuoteYear: year } = d.health
  if (year === undefined || year >= d.startCalendarYear) return { from: null, enrolled, slcsp }
  const ages = ageStep(d.people, d.startCalendarYear - year)
  const inPlanYear = (typed: number | undefined): number | undefined =>
    typed === undefined ? undefined : quoteForwardToPlanYear(typed, year, d.startCalendarYear) * ages
  return { from: year, enrolled: inPlanYear(enrolled), slcsp: inPlanYear(slcsp) }
}

/** The prices he typed for an earlier year, as the plan reads them now, to the cent (a box and a card hold no more), and that
 *  year. Null where no typed price is from an earlier year. */
export function carriedPrices(d: MarketplaceInputs): { readonly from: number; readonly enrolled: number | undefined; readonly slcsp: number | undefined } | null {
  const { from, enrolled, slcsp } = typedPrices(d)
  if (from === null || (enrolled === undefined && slcsp === undefined)) return null
  const cents = (x: number | undefined): number | undefined => (x === undefined ? undefined : Math.round(x * 100) / 100)
  return { from, enrolled: cents(enrolled), slcsp: cents(slcsp) }
}

/** The two figures the plan runs on, a month: each one typed, or B9's own. `b9`: B9's prices, where either figure is. */
export interface MarketplaceFigures {
  readonly enrolled: number | undefined
  readonly slcsp: number | undefined
  readonly b9: B9Prices | null
}

export function marketplaceFigures(d: MarketplaceInputs): MarketplaceFigures {
  const { enrolled, slcsp } = typedPrices(d)
  const b9 = enrolled !== undefined && slcsp !== undefined ? null : b9Prices(d)
  return { enrolled: enrolled ?? b9?.planMonthly, slcsp: slcsp ?? b9?.benchmarkMonthly, b9 }
}

/** The year of the price list this plan reads, once the next one is due (his ruling, 2026-12-21: B9 never runs on
 *  out-of-date numbers without saying so); null while the list is current, or the plan reads none of it. */
export function overdueMarketplaceYear(d: MarketplaceInputs, todayEpochDay: number): number | null {
  if (todayEpochDay < epochDayFromIsoDate(MARKETPLACE_PRICES_DUE_ON)) return null
  return marketplaceFigures(d).b9?.coverageYear ?? null
}
