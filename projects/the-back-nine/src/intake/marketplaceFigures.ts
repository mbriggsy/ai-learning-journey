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
import { quoteInPlanYear } from '@engine/healthOverlay'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import type { HealthIntakeV3, RetirementState } from '@shared/model'

/** What the prices are worked out from: a draft, or a saved plan. */
export interface MarketplaceInputs {
  readonly people: ReadonlyArray<{ readonly currentAge?: number }>
  readonly retirementState?: RetirementState
  readonly startCalendarYear: number
  readonly health: Pick<HealthIntakeV3, 'enrolledPremiumMonthlyToday' | 'slcspMonthlyToday' | 'marketplaceArea'>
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

/** The two figures the plan runs on, a month: each one typed, or B9's own. `b9`: B9's prices, where either figure is. */
export interface MarketplaceFigures {
  readonly enrolled: number | undefined
  readonly slcsp: number | undefined
  readonly b9: B9Prices | null
}

export function marketplaceFigures(d: MarketplaceInputs): MarketplaceFigures {
  const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } = d.health
  const b9 = enrolled !== undefined && slcsp !== undefined ? null : b9Prices(d)
  return { enrolled: enrolled ?? b9?.planMonthly, slcsp: slcsp ?? b9?.benchmarkMonthly, b9 }
}

/** The year of the price list this plan reads, once the next one is due (his ruling, 2026-12-21: B9 never runs on
 *  out-of-date numbers without saying so); null while the list is current, or the plan reads none of it. */
export function overdueMarketplaceYear(d: MarketplaceInputs, todayEpochDay: number): number | null {
  if (todayEpochDay < epochDayFromIsoDate(MARKETPLACE_PRICES_DUE_ON)) return null
  return marketplaceFigures(d).b9?.coverageYear ?? null
}
