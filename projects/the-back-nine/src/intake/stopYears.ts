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
 * WHERE THEY TYPED THEIR OWN STOP (`DateTrackOutcome`'s `at-typed-stop`), both years are that stop, on the full budget, with
 * a style or without: no rule above applies, because no date was looked for.
 *
 * Reads no clock: a date that has passed changes words, never a run.
 */
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import type { DateSearchOutcome, DateTrackOutcome } from '@shared/model'

type DatesOutcome = Extract<DateSearchOutcome, { kind: 'dates' }>

/** Which of the two a caller wants. Required wherever a run is built (`buildTableBase`), so no caller can forget to say. */
export type StopYearWhich = 'headline' | 'entered'

/** Why a run stops work in the year it does. `searched`: a date was found there. `window-last`: none was, so it is the last
 *  year B9 tries. `typed`: they typed that stop. A page's words differ by all three, so none may be read as a yes or no. */
export type StopYearBasis = 'searched' | 'window-last' | 'typed'

export interface StopYear {
  /** Years from the plan's first year to the year work stops. */
  readonly offsetYears: number
  /** What is spent once work stops: the full budget, or the essentials alone. */
  readonly track: 'full' | 'floor'
  readonly basis: StopYearBasis
}

export type StopYears = { readonly kind: 'years' } & Readonly<Record<StopYearWhich, StopYear>> | { readonly kind: 'band-missing' }

/** A track a date was looked for on. */
export type SearchedTrack = Exclude<DateTrackOutcome, { kind: 'at-typed-stop' }>

/** A track's date, in years from the plan's first, or null where it finds none. Null already has words ("B9 found no date"),
 *  so a typed track is not taken here: its caller says what it means there. */
export const datedOffset = (t: SearchedTrack): number | null => (t.kind === 'no-date-in-window' ? null : t.offsetYears)

const WINDOW_TOP: StopYear = { offsetYears: DATE_OFFSET_WINDOW_TOP, track: 'full', basis: 'window-last' }

function enteredYear(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>): StopYear | null {
  const { band, lifestyle, floor } = outcome
  const typed = lifestyle.kind === 'at-typed-stop' || floor.kind === 'at-typed-stop'
  if (band !== undefined) return { offsetYears: band.offsetYears, track: band.track === 'floor' ? 'floor' : 'full', basis: typed ? 'typed' : 'searched' }
  return typed || datedOffset(lifestyle) !== null || datedOffset(floor) !== null ? null : WINDOW_TOP
}

/** Was this answer read at a stop they typed? Then it names no date, and no page may. */
export const readAtTypedStop = (outcome: DatesOutcome): boolean => outcome.lifestyle.kind === 'at-typed-stop'

export function stopYearsOf(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>): StopYears {
  const entered = enteredYear(outcome)
  if (entered === null) return { kind: 'band-missing' }
  const { rule } = outcome
  if (entered.basis === 'typed' || rule === undefined || rule.kind === 'unread' || rule.track.kind === 'at-typed-stop') return { kind: 'years', entered, headline: entered }
  const ruled = datedOffset(rule.track)
  if (ruled !== null) return { kind: 'years', entered, headline: { offsetYears: ruled, track: 'full', basis: 'searched' } }
  return { kind: 'years', entered, headline: entered.track === 'floor' ? entered : WINDOW_TOP }
}

/**
 * The date answer a recommended strategy is worked out on. It spends the full budget, so a date for the essentials alone is
 * no date for it: read there, the full budget would run at a year it cannot reach, and a pick tuned to that year can lose
 * odds in the years it can. Such an answer comes back with no date, and the strategy runs at the window's last year, as any
 * plan with no date does. Every other answer comes back as it is.
 */
export function strategyOutcomeOf(outcome: DatesOutcome): DatesOutcome {
  const years = stopYearsOf(outcome)
  if (years.kind === 'band-missing' || years.entered.track === 'full') return outcome
  const { band: _essentials, rule: _rule, ...rest } = outcome
  return { ...rest, floor: { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] } }
}

/** One date on the plan as it stands and with the pick on it, in years from the plan's first; null = no date in the window. */
export interface DatePair {
  readonly plan: number | null
  readonly pick: number | null
}

/** The year the household reads ({@link stopYearsOf}'s headline) where it is a date on the full budget, and the two tracks.
 *  With the essentials' date alone there is no headline date: set beside a full-budget one, a lost date would read as an
 *  earlier one. */
export type DatePairs = Readonly<Record<'headline' | 'full' | 'essentials', DatePair>>

/** Every date of a plan beside the same date with the recommended strategy on it. A pair moved where its two differ; the
 *  headline can stand still while the essentials' date moves, so a page that says "no date moves" reads all three. Undefined
 *  where either was read at a typed stop: no date is there to move. */
export function datePairsOf(plan: DatesOutcome, pick: DatesOutcome): DatePairs | undefined {
  const headline = (o: DatesOutcome): number | null => {
    const years = stopYearsOf(o)
    return years.kind === 'years' && years.headline.basis === 'searched' && years.headline.track === 'full' ? years.headline.offsetYears : null
  }
  const [full, fullPick, essentials, essentialsPick] = [plan.lifestyle, pick.lifestyle, plan.floor, pick.floor]
  if (full.kind === 'at-typed-stop' || fullPick.kind === 'at-typed-stop' || essentials.kind === 'at-typed-stop' || essentialsPick.kind === 'at-typed-stop') return undefined
  return {
    headline: { plan: headline(plan), pick: headline(pick) },
    full: { plan: datedOffset(full), pick: datedOffset(fullPick) },
    essentials: { plan: datedOffset(essentials), pick: datedOffset(essentialsPick) },
  }
}

/** Why the entered year stands apart from the answer the household reads: one word for each thing a page can say of it. */
export type EnteredStopKind =
  /** The full budget's date as entered; with the style the date is another year, or there is none. */
  | 'without'
  /** No date as entered on either track, and one with the style: the entered year is the window's last, never a date. */
  | 'only-with'
  /** As entered only the essentials have a date, and the style has one on the full budget. */
  | 'essentials'

export interface EnteredStop {
  readonly kind: EnteredStopKind
  /** The style's date is another year than the entered one, so a page drawn at the entered year never shows it. */
  readonly styleDatedElsewhere: boolean
}

/**
 * What a page drawn at the entered year has to say of that year, or null where it is simply the answer's own ("the year your
 * answer's date gives", or the window's last where there is none): no style, one whose date could not be read, one date
 * both ways, no date either way, a headline that is the essentials' own date, or a stop they typed.
 *
 * Decided off the two years alone, so a page and the headline can never part on it. `essentials` stands on one year too:
 * the two dates then spend different money in it.
 */
export function enteredStopOf(outcome: Extract<DateSearchOutcome, { kind: 'dates' }>): EnteredStop | null {
  const years = stopYearsOf(outcome)
  if (years.kind === 'band-missing') return null
  const { entered, headline } = years
  const elsewhere = entered.offsetYears !== headline.offsetYears
  const apart = elsewhere || entered.track !== headline.track || entered.basis !== headline.basis
  if (!apart) return null
  return { kind: entered.basis === 'window-last' ? 'only-with' : entered.track === 'floor' ? 'essentials' : 'without', styleDatedElsewhere: headline.basis === 'searched' && elsewhere }
}
