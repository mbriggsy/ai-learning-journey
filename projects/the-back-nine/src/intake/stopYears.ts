/**
 * The two stop years of a plan with someone still working (the headline plan's KTD4), read off one date answer.
 *
 *  - **entered**: where the plan as entered stops work. The band's own offset on the band's own track (`DateBand.track`,
 *    the engine's published decision, never re-derived); with no date on either track, the window's top on the full budget.
 *  - **headline**: where the answer the household reads stops work, its spending style counted. The first that applies:
 *      1. no style, or a style whose date could not be read: the entered year;
 *      2. the style has a date: that date, on the full budget;
 *      3. the style has none, and as entered only the essentials have one: the entered year, on the essentials;
 *      4. the style has none otherwise: the window's top, on the full budget. Never the date as entered: the style can
 *         clear the bar there and miss it later, so a ring drawn there would read 9 of 10 under "no date"
 *         (docs/decisions/spending-rule-council-headline.md, council B's fallback).
 *
 * The spending track moves with the year: a year alone would draw essentials-only spending at a date found on the full
 * budget, a plan neither date means. A track dated with no band withholds both years, as the table always has.
 *
 * Reads no clock: a date that has passed changes words, never a run.
 */
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import type { DateSearchOutcome, DateTrackOutcome } from '@shared/model'

/** Which of the two a caller wants. Required wherever a run is built (`buildTableBase`), so no caller can forget to say. */
export type StopYearWhich = 'headline' | 'entered'

export interface StopYear {
  /** Years from the plan's first year to the year work stops. */
  readonly offsetYears: number
  /** What is spent once work stops: the full budget, or the essentials alone. */
  readonly track: 'full' | 'floor'
  /** A date was found there; false: the window's top, where no date was. */
  readonly found: boolean
}

export type StopYears = { readonly kind: 'years' } & Readonly<Record<StopYearWhich, StopYear>> | { readonly kind: 'band-missing' }

/** A track's date, in years from the plan's first, or null where it finds none. */
export const datedOffset = (t: DateTrackOutcome): number | null => (t.kind === 'no-date-in-window' ? null : t.offsetYears)

const WINDOW_TOP: StopYear = { offsetYears: DATE_OFFSET_WINDOW_TOP, track: 'full', found: false }

function enteredYear(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>): StopYear | null {
  const { band } = outcome
  if (band !== undefined) return { offsetYears: band.offsetYears, track: band.track === 'floor' ? 'floor' : 'full', found: true }
  return datedOffset(outcome.lifestyle) !== null || datedOffset(outcome.floor) !== null ? null : WINDOW_TOP
}

export function stopYearsOf(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>): StopYears {
  const entered = enteredYear(outcome)
  if (entered === null) return { kind: 'band-missing' }
  const { rule } = outcome
  if (rule === undefined || rule.kind === 'unread') return { kind: 'years', entered, headline: entered }
  const ruled = datedOffset(rule.track)
  if (ruled !== null) return { kind: 'years', entered, headline: { offsetYears: ruled, track: 'full', found: true } }
  return { kind: 'years', entered, headline: entered.track === 'floor' ? entered : WINDOW_TOP }
}
