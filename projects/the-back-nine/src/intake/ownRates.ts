/**
 * src/intake/ownRates.ts: his own growth and inflation (`CurrentScenario.ownRates`, schema version 48), and what investing costs
 * him a year (`CurrentScenario.investingCostPct`, version 50). Pure. The ONE home
 * of the market a plan runs in: every params builder, Settings and the drawer read it here, and no other file under
 * `src/intake` or `src/ui` reads `productionMarket` (`ownRates.test.ts` holds that).
 *
 * BEFORE INFLATION IN, AFTER INFLATION OUT. He enters the figures people quote, and the engine's market is after inflation:
 * (1 + entered) / (1 + inflation) - 1. Rounded to ten decimals, so B9's own 8.15% and 4.03%, entered by hand beside 3%, give
 * the engine's own 0.05 and 0.01 to the last bit. "Average" is the plain average of single years, as the engine's mean is.
 *
 * GROWTH WITH NO INFLATION takes off the market's own 3%, the higher of B9's two inflation figures: the cautious side.
 * INFLATION WITH NO GROWTH leaves B9's growth after inflation as it is.
 *
 * ONE INFLATION FIGURE SETS BOTH OF B9'S: the market's own (a pension with no raise, a stress's returns) and the price path
 * (`SimulationParams.inflationRate`, every tax line fixed in dollars). Medicare's and the marketplace's growth OVER prices,
 * the swings, and cash's return after inflation stay B9's.
 *
 * WHAT INVESTING COSTS (a fund's expense ratio, an adviser's yearly percentage) comes off both growth averages, his or B9's, once a
 * year: (1 + average after inflation) x (1 - cost) - 1. Every run is in {@link marketFor}, so none can miss it. The limits on
 * what he types, and B9's own figures, are before costs ({@link marketBeforeCosts}): the history behind them paid none. Cash pays
 * no cost: a money fund's yield is quoted after its own. An adviser's percentage on cash is missed (his answer reads a little
 * too good; the drawer says so).
 */
import { priceShiftFor, type PriceShift } from '@engine/priceIndex'
import { productionMarket } from '@engine/reference/methodology'
import { RATE_LIMITS, type RateLimit } from '@engine/reference/rateLimits'
import type { MarketAssumptions, OwnRates } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

export type RatesDraft = Pick<ScenarioDraft, 'ownRates' | 'investingCostPct'>
export type OwnRateField = keyof OwnRates
export const OWN_RATE_FIELDS = ['stockPct', 'bondPct', 'inflationPct'] as const satisfies readonly OwnRateField[]

/** Does the plan hold any rate of his own? Not which: `ownRates` itself says. */
export const holdsOwnRates = (d: RatesDraft): boolean => OWN_RATE_FIELDS.some((f) => d.ownRates?.[f] !== undefined)

/** His inflation as a fraction, or `undefined` where the price path stays B9's. */
export const inflationRateOf = (d: RatesDraft): number | undefined => (d.ownRates?.inflationPct === undefined ? undefined : d.ownRates.inflationPct / 100)

/** What growth entered before inflation has taken off it: his, else the market's own. */
export const inflationTakenOff = (rates: OwnRates | undefined): number => (rates?.inflationPct === undefined ? productionMarket.value.inflation.mean : rates.inflationPct / 100)

/** A figure before inflation (a percent) as a fraction after it. */
export const afterInflation = (pct: number, inflation: number): number => Math.round(((1 + pct / 100) / (1 + inflation) - 1) * 1e10) / 1e10

/** A fraction after inflation as a percent before it, unrounded. */
export const beforeInflation = (real: number, inflation: number): number => ((1 + real) * (1 + inflation) - 1) * 100

/** What investing costs a year, in percent, where it takes anything off: `undefined` for a blank and for 0. */
export const investingCostOf = (d: Pick<RatesDraft, 'investingCostPct'>): number | undefined => ((d.investingCostPct ?? 0) > 0 ? d.investingCostPct : undefined)

/** A yearly average after `costPct` a year comes off it, to the ten decimals {@link afterInflation} keeps. */
export const afterCosts = (mean: number, costPct: number): number => Math.round(((1 + mean) * (1 - costPct / 100) - 1) * 1e10) / 1e10

/** The market this plan runs in: {@link marketBeforeCosts}, less what investing costs. With no cost it is that very object. */
export function marketFor(d: RatesDraft): MarketAssumptions {
  const before = marketBeforeCosts(d)
  const cost = investingCostOf(d)
  if (cost === undefined) return before
  return { ...before, stock: { ...before.stock, mean: afterCosts(before.stock.mean, cost) }, bond: { ...before.bond, mean: afterCosts(before.bond.mean, cost) } }
}

/** The plan's market before what investing costs. With no rate of his own it is B9's own object, never a copy. */
export function marketBeforeCosts(d: RatesDraft): MarketAssumptions {
  const own = productionMarket.value
  if (!holdsOwnRates(d)) return own
  const { stockPct, bondPct } = d.ownRates!
  const inflation = inflationTakenOff(d.ownRates)
  return {
    ...own,
    stock: stockPct === undefined ? own.stock : { ...own.stock, mean: afterInflation(stockPct, inflation) },
    bond: bondPct === undefined ? own.bond : { ...own.bond, mean: afterInflation(bondPct, inflation) },
    inflation: inflationRateOf(d) === undefined ? own.inflation : { ...own.inflation, mean: inflation },
  }
}

/** The plan's price frame, with a stress copy's `points` on top (none on the plan's own build). */
export const priceFrameOf = (d: RatesDraft & Pick<ScenarioDraft, 'startCalendarYear'>, points?: number): PriceShift => priceShiftFor(points, d.startCalendarYear, inflationRateOf(d))

/** One box's range as its own figure is entered (percents, before inflation), with the years each end comes from. */
export interface EnteredRange {
  readonly lowest: number
  readonly highest: number
  readonly lowestYears: RateLimit
  readonly highestYears: RateLimit
}

/** Rounded INTO the range at a tenth, so the figure a refusal names is one the box takes. */
const inward = (pct: number, side: 'up' | 'down'): number => (side === 'up' ? Math.ceil(pct * 10 - 1e-9) : Math.floor(pct * 10 + 1e-9)) / 10

/** The range of `field` beside the inflation these rates hold: growth's limits are after inflation (`rateLimits.ts`). */
export function enteredRange(field: OwnRateField, rates: OwnRates | undefined): EnteredRange {
  const { lowest, highest } = RATE_LIMITS[field === 'stockPct' ? 'stock' : field === 'bondPct' ? 'bond' : 'inflation']
  const inflation = inflationTakenOff(rates)
  const entered = (l: RateLimit): number => (field === 'inflationPct' ? l.rate * 100 : beforeInflation(l.rate, inflation))
  return { lowest: inward(entered(lowest), 'up'), highest: inward(entered(highest), 'down'), lowestYears: lowest, highestYears: highest }
}

/** A fraction whose tenth of a percent would print as "-0", as 0. */
export const withoutMinusZero = (fraction: number): number => (Math.round(fraction * 1000) === 0 ? 0 : fraction)
