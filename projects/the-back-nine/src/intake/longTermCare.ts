/**
 * Long-term care, the intake half (the build menu's Build 1, 2026-12-23): the saved answer
 * (`CurrentScenario.longTermCareByPerson`) to the engine's input (`SimulationParams.longTermCare`), and the two readers
 * every screen shares, so "does this plan count a care cost?" has one answer.
 */
import { longTermCareTrend } from '@engine/constants'
import { careCostSeries } from '@engine/longTermCare'
import { cpiGrowth, type PriceShift } from '@engine/priceIndex'
import { CARE_HOME_KINDS } from '@shared/model'
import type { CareCostForPerson, CareHomeChanges, CareHomeParams, CareHomeSale, LongTermCareEntryV25, LongTermCareKind, SimulationParams } from '@shared/model'
import { nominalDeflator } from './priceFrame'
import { LONG_TERM_CARE_TYPICAL } from './referenceData'

/** A person's entry that carries a care cost (the saved shape's second arm). */
export type CareCostEntry = Exclude<LongTermCareEntryV25, { readonly kind: 'none' }>

/** Whether an entry carries a care cost: the one reader of "none". A blank person and an absent list are both none. */
export function hasCareCost(entry: LongTermCareEntryV25 | undefined): entry is CareCostEntry {
  return entry !== undefined && entry.kind !== 'none'
}

/** Whether the plan counts a care cost for anyone. */
export function planCountsCare(entries: readonly LongTermCareEntryV25[] | undefined): boolean {
  return entries !== undefined && entries.some(hasCareCost)
}

/** Whether a person's care is in a care home: the one reader of which kinds count. Home care does not (food and housing go
 *  on at home), and neither does an amount of their own (B9 does not know its kind). */
export const isCareHomeKind = (kind: LongTermCareKind): boolean => (CARE_HOME_KINDS as readonly LongTermCareKind[]).includes(kind)
export const inCareHome = (entry: LongTermCareEntryV25 | undefined): boolean => hasCareCost(entry) && isCareHomeKind(entry.kind)

/** The two saved fields the card writes. */
interface CareAnswers {
  readonly longTermCareByPerson?: readonly LongTermCareEntryV25[]
  readonly careHomeChanges?: CareHomeChanges
}

/** Whether the plan's retirement expenses stop when care begins: the box is on, and someone has care in a care home. */
export function careStopsLiving(d: CareAnswers): boolean {
  return d.careHomeChanges?.stopsLiving === true && (d.longTermCareByPerson ?? []).some(inCareHome)
}

/** The home sale the card's box adds when care begins, or undefined: the box is off, or nobody has care in a care home. */
export function careHomeSaleOf(d: CareAnswers): CareHomeSale | undefined {
  return (d.longTermCareByPerson ?? []).some(inCareHome) ? d.careHomeChanges?.homeSale : undefined
}

/** Whether the plan counts a home sale, dated on Income or when care begins: a closed one included. Whether a home owned today has
 *  a figure is `holdsHomeFigure`'s (`netWorth.ts`). */
export const countsHomeSale = (d: CareAnswers & { readonly oneTimeInflows?: readonly { readonly kind: string }[] }): boolean =>
  (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale') || careHomeSaleOf(d) !== undefined

/** What a sentence about the spending says of care: nothing, that its cost comes on top, or that the spending stops too. */
export type CareBesideSpending = boolean | 'stops'
export const careBesideSpending = (d: CareAnswers): CareBesideSpending => (careStopsLiving(d) ? 'stops' : planCountsCare(d.longTermCareByPerson))

/** The plan with its long-term care cost and the card's boxes taken off, for the odds beside it on Health Care. */
export function withoutCare<D extends CareAnswers>(draft: D): D {
  const { longTermCareByPerson: _care, careHomeChanges: _boxes, ...rest } = draft
  return rest as D
}

/**
 * What a year of a kind of care costs, in the dollars of the plan's first year: the survey's figure, raised for each year
 * after the survey by the price path and by the growth the run gives care above prices (`longTermCareTrend`), the two
 * steps `typicalExtrasMonthlyFor` takes for a Medicare figure. To the nearest $100, a figure a person would type. A plan
 * that starts in the survey's year or before it keeps the survey's own figure: the price path holds no earlier year.
 */
export function typicalCareCostFor(kind: Exclude<LongTermCareKind, 'own'>, startCalendarYear: number): number {
  const surveyed = LONG_TERM_CARE_TYPICAL.yearly[kind]
  const years = startCalendarYear - LONG_TERM_CARE_TYPICAL.surveyYear
  if (years <= 0) return surveyed
  const raised = surveyed * cpiGrowth(LONG_TERM_CARE_TYPICAL.surveyYear, startCalendarYear, 0) * (1 + longTermCareTrend.value.overPrices) ** years
  return Math.round(raised / 100) * 100
}

/**
 * The engine's key, PRESENCE-KEYED: no key at all when nobody has a care cost (so the run is the earlier run bit for
 * bit), else one entry per person in the draft's order, `null` for a person with none. Each cost is the entered yearly
 * figure in today's dollars, grown above prices by the engine's one sourced rate (`careCostSeries`). A today's-dollars
 * figure takes no deflator and no price shift, as the medical figure takes none.
 */
export function longTermCareParams(
  entries: readonly LongTermCareEntryV25[] | undefined,
  horizonYears: number,
): Pick<SimulationParams, 'longTermCare'> | Record<string, never> {
  if (entries === undefined || !planCountsCare(entries)) return {}
  const longTermCare: (CareCostForPerson | null)[] = entries.map((entry) =>
    hasCareCost(entry) ? { years: entry.years, costByYearReal: careCostSeries(entry.yearlyCost, horizonYears) } : null,
  )
  return { longTermCare }
}

/**
 * The card's boxes as the engine's key, PRESENCE-KEYED: no key with no box on, or where nobody has care in a care home.
 * `oopMedicalAnnual` is the entered yearly medical figure, the part of the spending that goes on. The sale's price paid and
 * its exclusion are fixed dollars, so its deflators take the build's `priceShift`, as a dated sale's does.
 */
export function careHomeParams(
  d: CareAnswers & { readonly startCalendarYear: number; readonly forOne?: { readonly lateLongInCare: boolean } },
  oopMedicalAnnual: number | undefined,
  horizonYears: number,
  priceShift: PriceShift,
): Pick<SimulationParams, 'careHome'> | Record<string, never> {
  const stops = careStopsLiving(d)
  const sale = careHomeSaleOf(d)
  if (!stops && sale === undefined) return {}
  const careHome: CareHomeParams = {
    inCareHome: (d.longTermCareByPerson ?? []).map(inCareHome),
    ...(stops ? { stopLiving: { heldMedicalReal: oopMedicalAnnual ?? 0 } } : {}),
    ...(sale !== undefined
      ? {
          homeSale: {
            soldForReal: sale.soldForReal,
            cashReal: sale.amountReal,
            paidDollars: sale.paidDollars,
            excludable: sale.mainHome,
            deflatorByYear: Array.from({ length: horizonYears }, (_, t) => nominalDeflator(d.startCalendarYear, t, priceShift)),
            ...(d.forOne?.lateLongInCare === true ? { singleOnly: true as const } : {}),
          },
        }
      : {}),
  }
  return { careHome }
}
