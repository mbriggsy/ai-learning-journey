/**
 * src/ui/screens/profile/drawers/ownRatesFields.ts: the pure half of `OwnRatesDrawer.tsx`. The boxes hold fractions, as every
 * percent box does; the plan saves the percent entered. All three are judged together on every Save, since the range a growth
 * box takes moves with the inflation beside it (`enteredRange`). What his funds and any adviser cost is a fourth box with a limit
 * of its own; a 0 there is an answer, and it is saved with the three rates blank.
 */
import type { OwnRates } from '@shared/model'
import { DAMODARAN_1928_1995 } from '@engine/reference/damodaranSeries'
import type { RateLimit } from '@engine/reference/rateLimits'
import { enteredRange, OWN_RATE_FIELDS, type OwnRateField } from '@intake/ownRates'
import { formatPercent, snapPercentToShown } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

/** Every box: the three rates, and the yearly cost. */
export type OwnRatesBox = OwnRateField | 'costPct'
/** Each box's fraction; `undefined` is blank. */
export type OwnRatesForm = Readonly<Record<OwnRatesBox, number | undefined>>
export const BLANK_RATES: Readonly<Record<OwnRateField, undefined>> = { stockPct: undefined, bondPct: undefined, inflationPct: undefined }

/** A percent on the box's own grain (two decimals), so the figure saved is the one on screen. */
const toPct = (fraction: number): number => Math.round(snapPercentToShown(fraction) * 1e4) / 100

export const ownRatesFormFrom = (d: ScenarioDraft): OwnRatesForm => {
  const of = (f: OwnRateField) => (d.ownRates?.[f] === undefined ? undefined : d.ownRates[f]! / 100)
  return { stockPct: of('stockPct'), bondPct: of('bondPct'), inflationPct: of('inflationPct'), costPct: d.investingCostPct === undefined ? undefined : d.investingCostPct / 100 }
}

/** The boxes as the plan would save them; `undefined` with all three blank. */
export function ratesOf(form: Readonly<Record<OwnRateField, number | undefined>>): OwnRates | undefined {
  const held = OWN_RATE_FIELDS.filter((f) => form[f] !== undefined)
  return held.length === 0 ? undefined : (Object.fromEntries(held.map((f) => [f, toPct(form[f]!)])) as OwnRates)
}

/** The years on file, first and last. */
export const HISTORY_YEARS = { from: DAMODARAN_1928_1995[0]!.year, to: DAMODARAN_1928_1995.at(-1)!.year }

const pct = (value: number): string => `${formatPercent(value / 100)}%`

function refusal(field: OwnRateField, rates: OwnRates): string | null {
  const value = rates[field]
  if (value === undefined) return null
  const range = enteredRange(field, rates)
  const side = value > range.highest ? 'high' : value < range.lowest ? 'low' : null
  if (side === null) return null
  const limit = pct(side === 'high' ? range.highest : range.lowest)
  const years: RateLimit = side === 'high' ? range.highestYears : range.lowestYears
  const averaged = `${formatPercent(years.averaged, 1)}%`
  const count = years.to - years.from + 1
  return field === 'inflationPct'
    ? slots.errOwnRateInflation(side, limit, count, averaged, years.from, years.to)
    : slots.errOwnRateGrowth(side, limit, field === 'stockPct' ? 'stocks' : 'bonds', count, averaged, years.from, years.to)
}

/** The most the cost box takes, in percent a year. A dear fund and an adviser together sit under it, so a figure over it is a slip. */
export const COST_LIMIT_PCT = 3

/** The cost as the plan would save it: `undefined` blank, 0 an answer. */
export const costOf = (form: OwnRatesForm): number | undefined => (form.costPct === undefined ? undefined : toPct(form.costPct))

export function buildOwnRates(
  d: ScenarioDraft,
  form: OwnRatesForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<OwnRatesBox> } {
  const rates = ratesOf(form)
  const cost = costOf(form)
  const fields: FieldErrors<OwnRatesBox> = {}
  if (rates !== undefined) {
    for (const f of OWN_RATE_FIELDS) {
      const words = refusal(f, rates)
      if (words !== null) fields[f] = words
    }
  }
  if (cost !== undefined && (cost > COST_LIMIT_PCT || cost < 0)) fields.costPct = cost < 0 ? slots.errOwnCosts('low', '0%') : slots.errOwnCosts('high', pct(COST_LIMIT_PCT))
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  if (cost === d.investingCostPct && OWN_RATE_FIELDS.every((f) => d.ownRates?.[f] === rates?.[f])) return { ok: true, draft: d }
  const { ownRates: _rates, investingCostPct: _cost, ...rest } = d
  return { ok: true, draft: { ...rest, ...(rates !== undefined ? { ownRates: rates } : {}), ...(cost !== undefined ? { investingCostPct: cost } : {}) } }
}
