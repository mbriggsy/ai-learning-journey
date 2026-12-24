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
 * (`__tests__/marketplaceQuoteYear.test.ts`). The price of a plan off the marketplace (`preMedicareCoverByPerson`) is dated by
 * the same year and takes the first step, and the second where that plan is priced by age: {@link otherCoverPrice}.
 *
 * SOMEONE WHO TURNS 65 IN THE PLAN'S FIRST YEAR has months of cover before their birthday month. They are priced only where B9
 * holds what those months cost ({@link pricedAt65}); a price it does not hold would read as $0 beside fewer months of Medicare.
 * A price typed for an earlier year holds them (they were under 65 in it), and so does B9's own. One typed for the plan's own year
 * was asked for everyone "still under 65 at the end of" it, and does not, unless it is MARKED: `marketplaceQuoteYear` at the
 * plan's own year says the drawer asked for them too ({@link asks65}), at the age on January 1.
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
import { marketplaceAge, marketplaceAgeFactor, quoteForwardToPlanYear, quoteInPlanYear } from '@engine/healthOverlay'
import { monthsBeforeMedicare } from '@engine/turning65'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import type { HealthIntakeV3, PreMedicareCoverKind, RetirementState } from '@shared/model'

/** What the prices are worked out from: a draft, or a saved plan. */
export interface MarketplaceInputs {
  readonly people: ReadonlyArray<{ readonly currentAge?: number; readonly birthMonth?: number; readonly workStatus?: 'working' | 'retired' }>
  readonly retirementState?: RetirementState
  readonly startCalendarYear: number
  readonly health: Pick<
    HealthIntakeV3,
    | 'enrolledPremiumMonthlyToday'
    | 'slcspMonthlyToday'
    | 'marketplaceArea'
    | 'marketplaceQuoteYear'
    | 'preMedicareCoverByPerson'
    | 'employerPlanCoversRetiredMember'
    | 'couldJoinPlanAtWork'
    | 'stoppedInvestmentIncome'
  >
}

/** The cover a person has before Medicare (schema version 39); a missing answer is the marketplace. */
export const coverKindOf = (health: Pick<HealthIntakeV3, 'preMedicareCoverByPerson'>, person: number): PreMedicareCoverKind =>
  health.preMedicareCoverByPerson?.[person]?.kind ?? 'marketplace'

/** Whether a kind of cover ends on the marketplace, so the two prices are for that person too: COBRA runs out. */
export const needsMarketplacePrice = (kind: PreMedicareCoverKind): boolean => kind === 'marketplace' || kind === 'cobra'

/** How many times dearer a person's own plan off the marketplace is in one year than in an earlier one for their age alone, each
 *  by the age REACHED in it. A plan sold to a person or a family follows the marketplace's own rule, on healthcare.gov or not:
 *  45 CFR 147.102(a) sets how "health insurance coverage offered in the individual or small group market" may be priced, and
 *  (a)(1)(iii) is the age rule `marketplaceAge` quotes (ecfr.gov, current to 2026-12-22, opened 2026-12-24). So it reads that same
 *  curve, in every state, as a marketplace price does. COBRA and a former employer's plan are the employer's group plan: 1. */
export const otherPlanAgeStep = (kind: PreMedicareCoverKind, ageThen: number, ageNow: number): number =>
  kind === 'full-price' ? marketplaceAgeFactor(ageNow) / marketplaceAgeFactor(ageThen) : 1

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

/** Is someone who reaches this age in the plan's first year still under the 21 B9's lists start at, on January 1? */
export const tooYoungForList = (ageReached: number): boolean => marketplaceAge(ageReached) < 21

/** The months of cover before Medicare someone who turns 65 in the plan's first year needs in it: the ones before their birthday
 *  month. 0 for anyone else, for January, and while the month is blank. */
export const monthsBefore65ThisYear = (p: MarketplaceInputs['people'][number] | undefined): number => (p?.currentAge === 65 ? monthsBeforeMedicare(p.birthMonth) : 0)

/** A typed marketplace price, and whether it is marked as asked for someone who turns 65 in the plan's first year too. */
const quoteTyped = (h: MarketplaceInputs['health']): boolean => h.enrolledPremiumMonthlyToday !== undefined || h.slcspMonthlyToday !== undefined
const quoteMarked = (d: Pick<MarketplaceInputs, 'startCalendarYear' | 'health'>): boolean =>
  quoteTyped(d.health) && d.health.marketplaceQuoteYear !== undefined && d.health.marketplaceQuoteYear >= d.startCalendarYear

/** Is a marketplace price entered now asked for whoever turns 65 in the plan's first year too: someone on the marketplace has
 *  months before their birthday in it, and no price in the plan was typed for the others alone. A marked one stays so. */
export const asks65 = (d: MarketplaceInputs): boolean =>
  quoteMarked(d) ||
  (d.people.some((p, i) => monthsBefore65ThisYear(p) > 0 && needsMarketplacePrice(coverKindOf(d.health, i))) && (!quoteTyped(d.health) || d.health.marketplaceQuoteYear !== undefined))

/** Do both marketplace figures hold someone who turns 65 in the plan's first year: each one typed for a year that held them, or
 *  B9's own (which needs every age it prices, 21 and up)? */
function quoteHolds65(d: MarketplaceInputs): boolean {
  const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp, marketplaceQuoteYear: year } = d.health
  if (quoteTyped(d.health) && year === undefined) return false
  if (enrolled !== undefined && slcsp !== undefined) return true
  return (
    marketplaceAreaOf(d) !== undefined &&
    d.people.every((p, i) => !needsMarketplacePrice(coverKindOf(d.health, i)) || (p.currentAge !== undefined && Number.isInteger(p.currentAge) && !tooYoungForList(p.currentAge)))
  )
}

/** Does B9 hold what this person's own cover costs in the months before Medicare of the plan's first year, the year they turn 65?
 *  COBRA needs both its own price and the marketplace's, since a year that is part COBRA takes the dearer. Someone with cover of
 *  their own while the other works needs the two facts their discount turns on. Never owed: without them that year stays whole. */
export function pricedAt65(d: MarketplaceInputs, person: number): boolean {
  const p = d.people[person]
  if (monthsBefore65ThisYear(p) === 0) return false
  const kind = coverKindOf(d.health, person)
  if (kind !== 'marketplace' && d.health.preMedicareCoverByPerson?.[person]?.premiumMonthlyToday === undefined) return false
  if (!needsMarketplacePrice(kind)) return true
  if (!quoteHolds65(d)) return false
  const own = p?.workStatus === 'retired' && d.health.employerPlanCoversRetiredMember === false && d.people.some((o) => o.workStatus === 'working')
  return !own || d.health.couldJoinPlanAtWork === true || (d.health.couldJoinPlanAtWork === false && d.health.stoppedInvestmentIncome !== undefined)
}

/** Does this person's cover before Medicare have a price in the run: under 65, or 65 in the plan's first year with the months before
 *  the birthday priced ({@link pricedAt65})? False while the age is unknown. */
export const coverPriced = (d: MarketplaceInputs, person: number): boolean => {
  const age = d.people[person]?.currentAge
  return age !== undefined && (age < 65 || pricedAt65(d, person))
}

/** Does the plan hold anything about cover before Medicare for someone who turns 65 in its first year: a price, a place or a plan of
 *  their own? Then its card stays in view with nobody under 65, so what B9 prices can be seen and changed. */
export const holds65Cover = (d: MarketplaceInputs): boolean =>
  d.people.some((p, i) => monthsBefore65ThisYear(p) > 0 && (quoteTyped(d.health) || d.health.marketplaceArea !== undefined || coverKindOf(d.health, i) !== 'marketplace'))

/** Whom the two marketplace prices of the run are for, and whom a price entered now is asked for ({@link asks65}). */
export const onRunQuote = (d: MarketplaceInputs, person: number): boolean => needsMarketplacePrice(coverKindOf(d.health, person)) && coverPriced(d, person)
export const onAskedQuote = (d: MarketplaceInputs, person: number): boolean => {
  const age = d.people[person]?.currentAge
  return needsMarketplacePrice(coverKindOf(d.health, person)) && (age === undefined || age < 65 || (age === 65 && asks65(d)))
}

/** The ages B9's lists price: the age on January 1 of the plan's first year (`marketplaceAge`), for everyone who will be on the
 *  marketplace, now or once COBRA runs out, and has months before Medicare in it that B9 prices ({@link coverPriced}).
 *  Null while an age is unknown, is under the 21 the lists start at, or nobody needs a price. For the two lists alone:
 *  `escalateQuote`, `marketplaceSharesByYear` and `marketplaceAgeFactor` take the age reached. */
export function marketplaceAges(d: MarketplaceInputs): readonly number[] | null {
  const ages: number[] = []
  for (const [i, { currentAge }] of d.people.entries()) {
    if (!needsMarketplacePrice(coverKindOf(d.health, i))) continue
    if (currentAge === undefined || !Number.isInteger(currentAge) || tooYoungForList(currentAge)) return null
    if (coverPriced(d, i)) ages.push(marketplaceAge(currentAge))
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
  /** The year the list is for, and the benchmark it gives for the ages on January 1 of the plan's own year, before it is
   *  taken back. */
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

/** The age curve's step for the people the two prices are for ({@link needsMarketplacePrice}) from `gap` years ago to now, each
 *  year by the age on January 1: everyone who hadn't reached 65 then, against everyone the price is read `for` now. Someone who
 *  turned 65 between leaves the price, as they leave the run's own list (`escalateQuote`); someone on another plan was never in it.
 *  `gap` 0 is a marked price ({@link asks65}): it held everyone who hadn't passed 65. 1 while an age is missing (it is owed, and
 *  nothing runs) or nobody it is for has months to price now (nothing reads the price). */
function ageStep(d: MarketplaceInputs, gap: number, isFor: (d: MarketplaceInputs, person: number) => boolean): number {
  let then = 0
  let now = 0
  for (const [i, { currentAge }] of d.people.entries()) {
    if (!needsMarketplacePrice(coverKindOf(d.health, i))) continue
    if (currentAge === undefined || !Number.isFinite(currentAge)) return 1
    if (gap === 0 ? currentAge <= 65 : currentAge - gap < 65) then += marketplaceAgeFactor(currentAge - gap)
    if (isFor(d, i)) now += marketplaceAgeFactor(currentAge)
  }
  return then > 0 && now > 0 ? now / then : 1
}

/** The earlier year every typed price here is for, or null where they are for the plan's own year and read as they stand. */
const typedForYear = (d: Pick<MarketplaceInputs, 'startCalendarYear' | 'health'>): number | null => {
  const year = d.health.marketplaceQuoteYear
  return year === undefined || year >= d.startCalendarYear ? null : year
}

/** To the cent: a box and a card hold no more. */
const cents = (x: number): number => Math.round(x * 100) / 100

/** The typed prices as the plan's own year reads them, undefined where one is blank, for the people `isFor` names. `from`:
 *  {@link typedForYear}. */
function typedPrices(d: MarketplaceInputs, isFor: (d: MarketplaceInputs, person: number) => boolean): { readonly from: number | null; readonly enrolled: number | undefined; readonly slcsp: number | undefined } {
  const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } = d.health
  const year = typedForYear(d)
  if (year === null) {
    if (!quoteMarked(d)) return { from: null, enrolled, slcsp }
    const part = ageStep(d, 0, isFor)
    return { from: null, enrolled: enrolled === undefined ? undefined : enrolled * part, slcsp: slcsp === undefined ? undefined : slcsp * part }
  }
  const ages = ageStep(d, d.startCalendarYear - year, isFor)
  const inPlanYear = (typed: number | undefined): number | undefined =>
    typed === undefined ? undefined : quoteForwardToPlanYear(typed, year, d.startCalendarYear) * ages
  return { from: year, enrolled: inPlanYear(enrolled), slcsp: inPlanYear(slcsp) }
}

/** The prices he typed for an earlier year, as the drawer's boxes read them now, to the cent (a box and a card hold no more), for
 *  whomever they ask about ({@link onAskedQuote}), and that year. `part`: someone on the marketplace turned 65 in that year, so the
 *  stored price can be the others' part of the one he typed ({@link withoutTurned65}), and no page may quote it as his figure.
 *  Null where no typed price is from an earlier year. */
export function carriedPrices(d: MarketplaceInputs): { readonly from: number; readonly enrolled: number | undefined; readonly slcsp: number | undefined; readonly part?: true } | null {
  const { from, enrolled, slcsp } = typedPrices(d, onAskedQuote)
  if (from === null || (enrolled === undefined && slcsp === undefined)) return null
  const part = d.people.some((p, i) => (p.currentAge ?? 0) - (d.startCalendarYear - from) === 65 && monthsBeforeMedicare(p.birthMonth) > 0 && needsMarketplacePrice(coverKindOf(d.health, i)))
  return { ...(part ? { part: true as const } : {}), from, enrolled: enrolled === undefined ? undefined : cents(enrolled), slcsp: slcsp === undefined ? undefined : cents(slcsp) }
}

/** The plan as it leaves its first year: a marked price ({@link asks65}) loses the part of whoever turned 65 in it. Moved as it
 *  stands, it would read as a price for the others alone, too high for them. The one mover asks for this (`planMove.movedToYear`). */
export function withoutTurned65<D extends MarketplaceInputs>(d: D): D {
  if (!quoteMarked(d)) return d
  const part = ageStep(d, 0, (_, i) => (d.people[i]?.currentAge ?? 0) < 65)
  if (part === 1) return d
  const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } = d.health
  return { ...d, health: { ...d.health, ...(enrolled !== undefined ? { enrolledPremiumMonthlyToday: enrolled * part } : {}), ...(slcsp !== undefined ? { slcspMonthlyToday: slcsp * part } : {}) } }
}

/** What a person's plan off the marketplace costs a month in the plan's own year, undefined while its price is owed. THE read of
 *  `premiumMonthlyToday` wherever its amount counts: one typed for an earlier year is too low as it stands, the rosy side. The
 *  age's own step is 1 while the age is missing (it is owed, and nothing runs). */
export function otherCoverPrice(d: Pick<MarketplaceInputs, 'startCalendarYear' | 'health' | 'people'>, person: number): number | undefined {
  const typed = d.health.preMedicareCoverByPerson?.[person]?.premiumMonthlyToday
  const from = typedForYear(d)
  if (typed === undefined || from === null) return typed
  const age = d.people[person]?.currentAge
  const older = age === undefined || !Number.isFinite(age) ? 1 : otherPlanAgeStep(coverKindOf(d.health, person), age - (d.startCalendarYear - from), age)
  return quoteForwardToPlanYear(typed, from, d.startCalendarYear) * older
}

/** {@link carriedPrices} for that plan: what he typed, the earlier year it is for, and what the plan reads now, to the cent. Null
 *  where the price is for the plan's own year, is owed, or is $0, which no year changes. */
export function carriedCover(d: Pick<MarketplaceInputs, 'startCalendarYear' | 'health' | 'people'>, person: number): { readonly from: number; readonly typed: number; readonly now: number } | null {
  const from = typedForYear(d)
  const typed = d.health.preMedicareCoverByPerson?.[person]?.premiumMonthlyToday
  return from === null || typed === undefined || typed === 0 ? null : { from, typed, now: cents(otherCoverPrice(d, person)!) }
}

/** The two figures the plan runs on, a month: each one typed, or B9's own. `b9`: B9's prices, where either figure is. */
export interface MarketplaceFigures {
  readonly enrolled: number | undefined
  readonly slcsp: number | undefined
  readonly b9: B9Prices | null
}

export function marketplaceFigures(d: MarketplaceInputs): MarketplaceFigures {
  const { enrolled, slcsp } = typedPrices(d, onRunQuote)
  const b9 = enrolled !== undefined && slcsp !== undefined ? null : b9Prices(d)
  return { enrolled: enrolled ?? b9?.planMonthly, slcsp: slcsp ?? b9?.benchmarkMonthly, b9 }
}

/** The plan he'd buy as his card shows it, a month: a price he entered is for everyone it was asked of ({@link onAskedQuote}), though
 *  the run can read it for fewer. */
export const cardPrices = (d: MarketplaceInputs): Pick<MarketplaceFigures, 'enrolled' | 'slcsp'> => {
  const typed = typedPrices(d, onAskedQuote)
  const run = marketplaceFigures(d)
  return { enrolled: typed.enrolled ?? run.enrolled, slcsp: typed.slcsp ?? run.slcsp }
}

/** What the run's price holds for whoever is still under 65 at the end of the plan's first year: what is left to charge once cover
 *  at work ends in a later year. */
export function enrolledUnder65(d: MarketplaceInputs): number | undefined {
  const { enrolled } = marketplaceFigures(d)
  const sum = (isFor: (age: number) => boolean): number =>
    d.people.reduce((s, { currentAge }, i) => (currentAge !== undefined && onRunQuote(d, i) && isFor(currentAge) ? s + marketplaceAgeFactor(currentAge) : s), 0)
  if (enrolled === undefined || !d.people.some((p, i) => p.currentAge === 65 && onRunQuote(d, i))) return enrolled
  return (enrolled * sum((a) => a < 65)) / sum(() => true)
}

/** The year of the price list this plan reads, once the next one is due (his ruling, 2026-12-21: B9 never runs on
 *  out-of-date numbers without saying so); null while the list is current, or the plan reads none of it. */
export function overdueMarketplaceYear(d: MarketplaceInputs, todayEpochDay: number): number | null {
  if (todayEpochDay < epochDayFromIsoDate(MARKETPLACE_PRICES_DUE_ON)) return null
  return marketplaceFigures(d).b9?.coverageYear ?? null
}
