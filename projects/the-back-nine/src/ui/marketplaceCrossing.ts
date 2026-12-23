/**
 * src/ui/marketplaceCrossing.ts: the year a plan's own conversions take past the marketplace discount's limit, the one
 * home of that judgment. Calibration's readout prints it for the chosen year (the register's closed Tier 0 *Calibration
 * names a year past the marketplace limit…*, b9-cloud-19) and the Action Items tray's Roth row names every such year in
 * the steady market and the rough one (the register's Tier 2 *The Roth row says a conversion "can shrink or end" the
 * marketplace discount…*, b9-38), so the two pages never disagree on which years cross.
 *
 * Two runs of the same plan in the same future: its own rows, and the rows of the plan with its Roth plan taken out
 * (`{ roth: none }`). A year crosses where it is priced on the marketplace under rules with a limit, its income for the
 * marketplace is past the limit and the run without the conversions has the same year at or under it. The cost is the
 * year's income tax and net marketplace premium, with against without: traced on `dip` 2031 through the app's own calls,
 * the extra draws (+$62,036) are exactly the extra tax (+$10,023) and the lost discount (+$52,013), and the income moves by
 * the conversion plus the extra pre-tax draws (+$71,844), so nothing counts twice. The one read of the run without the
 * conversions past its tax and premium: its income against the limit, a yes or no, never printed (a reader subtracts it
 * from the limit and reads a room the conversion's own draws do not leave: insight 162's 2026-12-03 extension).
 */
import { acaTableForCoverageYear } from '@engine/healthOverlay'
import { marketplaceLimitLineValue } from '@engine/magiLandscape'
import { priceShiftFor } from '@engine/priceIndex'
import type { LedgerYearRow } from '@shared/model'

/** One year the plan's conversions take past the limit. */
export interface MarketplaceCrossing {
  /** The year's limit: 400 % of its coverage year's poverty line for the people living, the line's last safe dollar. */
  readonly limit: number
  /** The year's income tax, with the conversions less without them. */
  readonly tax: number
  /** The year's net marketplace premium, with the conversions less without them: the year's whole discount. */
  readonly discount: number
}

/** A dollar figure on the cent grain (insight 146), so a year sitting exactly at the limit reads at it. */
const cents = (dollars: number): number => Math.round(dollars * 100)

/**
 * Whether the plan's conversions take this year past the marketplace limit, and what that costs the year. `r` is the
 * plan's own row, `without` the same year's row in the run without its conversions, `calendarYear` the row's calendar year
 * (its marketplace coverage year), `enhanced` the plan's subsidy rules (the bigger discount has no limit, so no year
 * crosses). Null where the year is not priced on the marketplace in both runs, has no limit, is not past it, is past it
 * even without the conversions, or loses no discount at the limit (`healthgap` 2030 to 2033 under Calibration's U11 round
 * 3: a premium under the year's own contribution has a $0 discount either way, so there is nothing to lose).
 * `startCalendarYear` is the plan's build year, whose dollars the limit is in.
 */
export function marketplaceCrossing(r: LedgerYearRow, without: LedgerYearRow | undefined, calendarYear: number, enhanced: boolean, startCalendarYear: number): MarketplaceCrossing | null {
  if (r.acaIncome === undefined || without?.acaIncome === undefined) return null
  const limit = limitFor(r, calendarYear, enhanced, startCalendarYear)
  if (limit === null) return null
  if (!(cents(r.acaIncome) > cents(limit) && cents(without.acaIncome) <= cents(limit))) return null
  const discount = r.premiums.acaNet - without.premiums.acaNet
  if (!(discount >= 1)) return null
  return { limit, tax: r.taxPaid - without.taxPaid, discount }
}

/** The year's limit in its own frame: its coverage year's table and poverty line for the people living (null under rules
 *  with no limit), in the dollars of the plan's build year, `startCalendarYear`. */
const limitFor = (r: LedgerYearRow, calendarYear: number, enhanced: boolean, startCalendarYear: number): number | null =>
  marketplaceLimitLineValue(acaTableForCoverageYear(enhanced, calendarYear), r.alive.filter(Boolean).length, calendarYear, priceShiftFor(undefined, startCalendarYear))

/**
 * How far the plan's own row sits under the year's marketplace limit, in dollars on the cent grain (the same comparison
 * {@link marketplaceCrossing} makes, so a year at the limit reads 0): the Roth row's shrink years (the register's Tier 2
 * *The Roth row's discount line calls a year a few hundred dollars under the limit "shrink" only…*). Null where the year
 * is not priced on the marketplace, has no limit, or sits past it. Never read off the run without the conversions (its
 * income is a yes or no, never a figure: this file's docblock), and never printed as room (the caller's guard). The
 * year's own limit rides with it, so a sentence names the line the gap is measured to (insight 139: the line's lead
 * names its first crossing year's limit, another year's frame). `startCalendarYear` is the plan's build year, whose
 * dollars the limit is in.
 */
export function marketplaceGap(r: LedgerYearRow, calendarYear: number, enhanced: boolean, startCalendarYear: number): { readonly gap: number; readonly limit: number } | null {
  if (r.acaIncome === undefined) return null
  const limit = limitFor(r, calendarYear, enhanced, startCalendarYear)
  if (limit === null || cents(r.acaIncome) > cents(limit)) return null
  return { gap: (cents(limit) - cents(r.acaIncome)) / 100, limit }
}
