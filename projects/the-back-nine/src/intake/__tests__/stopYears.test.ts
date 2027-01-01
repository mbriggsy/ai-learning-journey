import { describe, expect, it } from 'vitest'
import { datePairsOf, enteredStopOf, stopYearsOf, strategyOutcomeOf, type EnteredStop, type StopYear } from '../stopYears'
import type { DateBand, DateRuleOutcome, DateSearchOutcome, DateTrackOutcome } from '@shared/model'

/**
 * The two stop years (the headline plan's KTD4), one row per state. Every expected year and track is typed by hand from
 * the ruling (docs/decisions/spending-rule-council-headline.md, council B's headline and entered years), never read back
 * from the function. The window runs ten years, so its last year is offset 10.
 */

type Dates = Extract<DateSearchOutcome, { kind: 'dates' }>

const date = (offsetYears: number): DateTrackOutcome =>
  ({ kind: 'confirmed-date', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as DateTrackOutcome
const edge = (offsetYears: number): DateTrackOutcome =>
  ({ kind: 'window-edge-unconfirmed', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as DateTrackOutcome
const none: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }

const read = (track: DateTrackOutcome): DateRuleOutcome => ({ kind: 'read', style: 'guardrails', track, facts: [] })
const unread: DateRuleOutcome = { kind: 'unread', style: 'guardrails', reason: 'x' }

/** The band follows the full budget's date where it has one, else the essentials' (the engine's own choice). */
function outcome(essentials: DateTrackOutcome, full: DateTrackOutcome, rule?: DateRuleOutcome, withBand = true): Dates {
  const on = (t: DateTrackOutcome) => (t.kind === 'no-date-in-window' || t.kind === 'at-typed-stop' ? null : t.offsetYears)
  const band =
    on(full) !== null ? { offsetYears: on(full)!, track: 'lifestyle' } : on(essentials) !== null ? { offsetYears: on(essentials)!, track: 'floor' } : undefined
  return {
    kind: 'dates',
    floor: essentials,
    lifestyle: full,
    tier: 'final',
    windowTopYears: 10,
    seed: 1,
    ...(band !== undefined && withBand ? { band: band as DateBand } : {}),
    ...(rule !== undefined ? { rule } : {}),
  } as Dates
}

const at = (offsetYears: number): StopYear => ({ offsetYears, track: 'full', basis: 'searched' })
const essentialsAt = (offsetYears: number): StopYear => ({ offsetYears, track: 'floor', basis: 'searched' })
const LAST: StopYear = { offsetYears: 10, track: 'full', basis: 'window-last' }

describe('stopYearsOf: the headline year and the entered year', () => {
  const rows: readonly [state: string, outcome: Dates, entered: StopYear, headline: StopYear][] = [
    ['sooner with the style', outcome(date(2), date(9), read(date(7))), at(9), at(7)],
    ['the same date', outcome(date(2), date(5), read(date(5))), at(5), at(5)],
    ['later with the style', outcome(date(0), date(0), read(date(6))), at(0), at(6)],
    ['today with the style', outcome(date(0), date(5), read(date(0))), at(5), at(0)],
    ['at the window’s edge with the style', outcome(date(2), date(9), read(edge(10))), at(9), at(10)],
    ['only with the style', outcome(none, none, read(date(6))), LAST, at(6)],
    // Never the date as entered: the style can clear the bar at that year and miss it later.
    ['none with the style, a date without it', outcome(date(2), date(9), read(none)), at(9), LAST],
    ['neither', outcome(none, none, read(none)), LAST, LAST],
    ['the style unread', outcome(date(2), date(9), unread), at(9), at(9)],
    ['the style unread, no date as entered', outcome(none, none, unread), LAST, LAST],
    ['only the essentials dated, the style finds none', outcome(date(7), none, read(none)), essentialsAt(7), essentialsAt(7)],
    // The spending track moves with the year: this date is the full budget's.
    ['only the essentials dated, the style finds a date', outcome(date(7), none, read(date(8))), essentialsAt(7), at(8)],
    ['only the essentials dated, the style unread', outcome(date(7), none, unread), essentialsAt(7), essentialsAt(7)],
  ]
  it.each(rows)('%s', (_state, o, entered, headline) => {
    expect(stopYearsOf(o)).toEqual({ kind: 'years', entered, headline })
  })

  it.each([
    ['a date', outcome(date(2), date(9)), at(9)],
    ['only the essentials dated', outcome(date(7), none), essentialsAt(7)],
    ['no date', outcome(none, none), LAST],
  ] as const)('no style, %s: one year, both ways', (_state, o, year) => {
    expect(stopYearsOf(o)).toEqual({ kind: 'years', entered: year, headline: year })
  })

  it('a track dated with no band withholds both, the style’s date included', () => {
    expect(stopYearsOf(outcome(none, date(3), undefined, false))).toEqual({ kind: 'band-missing' })
    expect(stopYearsOf(outcome(date(3), none, undefined, false))).toEqual({ kind: 'band-missing' })
    expect(stopYearsOf(outcome(date(2), date(9), read(date(7)), false))).toEqual({ kind: 'band-missing' })
  })
})

/**
 * Why the entered year is not the answer's own (council B's letters A to D in the same ruling), one row per state, typed by
 * hand: which of the three sentences a page drawn at that year prints, or null for the words it has always printed.
 */
describe('enteredStopOf: what a page drawn at the entered year says of it', () => {
  const rows: readonly [state: string, outcome: Dates, want: EnteredStop | null][] = [
    // A: the full budget has a date as entered, and the style's is another year, or there is none.
    ['sooner with the style', outcome(date(2), date(9), read(date(7))), { kind: 'without', styleDatedElsewhere: true }],
    ['today with the style', outcome(date(0), date(5), read(date(0))), { kind: 'without', styleDatedElsewhere: true }],
    ['later with the style', outcome(date(0), date(0), read(date(6))), { kind: 'without', styleDatedElsewhere: true }],
    ['none with the style, a date without it', outcome(date(2), date(9), read(none)), { kind: 'without', styleDatedElsewhere: false }],
    // The headline then stands in the window's last year too, on no date: still not the same answer.
    ['none with the style, a date without it in the window’s last year', outcome(date(2), edge(10), read(none)), { kind: 'without', styleDatedElsewhere: false }],
    // B: a date only with the style.
    ['only with the style', outcome(none, none, read(date(6))), { kind: 'only-with', styleDatedElsewhere: true }],
    ['only with the style, in the window’s last year', outcome(none, none, read(edge(10))), { kind: 'only-with', styleDatedElsewhere: false }],
    // C: only the essentials as entered, the full budget with the style.
    ['only the essentials dated, the style finds a later date', outcome(date(7), none, read(date(8))), { kind: 'essentials', styleDatedElsewhere: true }],
    ['only the essentials dated, the style finds an earlier one', outcome(date(7), none, read(date(5))), { kind: 'essentials', styleDatedElsewhere: true }],
    ['only the essentials dated, the style finds the same year, on the full budget', outcome(date(7), none, read(date(7))), { kind: 'essentials', styleDatedElsewhere: false }],
    // D: today's words are true.
    ['one date both ways', outcome(date(2), date(5), read(date(5))), null],
    ['one date both ways, in the window’s last year', outcome(date(2), edge(10), read(edge(10))), null],
    ['neither', outcome(none, none, read(none)), null],
    ['only the essentials dated, the style finds none', outcome(date(7), none, read(none)), null],
    ['the style unread', outcome(date(2), date(9), unread), null],
    ['only the essentials dated, the style unread', outcome(date(7), none, unread), null],
    ['no style, a date', outcome(date(2), date(9)), null],
    ['no style, no date', outcome(none, none), null],
    ['a track dated with no band: no page draws a year', outcome(date(2), date(9), read(date(7)), false), null],
  ]
  it.each(rows)('%s', (_state, o, want) => {
    expect(enteredStopOf(o)).toEqual(want)
  })
})

describe('strategyOutcomeOf: the answer a recommended strategy is worked out on', () => {
  it('a date for the essentials alone is no date for the full budget: the window’s last year', () => {
    const entered = (o: Dates) => { const y = stopYearsOf(strategyOutcomeOf(o)); return y.kind === 'years' ? y.entered : y.kind }
    expect(entered(outcome(date(2), none))).toEqual({ offsetYears: 10, track: 'full', basis: 'window-last' })
    expect(entered(outcome(date(2), none, read(date(8)))), 'with a style that has a date, too').toEqual({ offsetYears: 10, track: 'full', basis: 'window-last' })
    const full = outcome(date(2), date(6), read(date(4)))
    expect(strategyOutcomeOf(full), 'a full-budget date: the answer itself').toBe(full)
    expect(entered(outcome(date(2), date(6), undefined, false)), 'a missing band still withholds').toBe('band-missing')
  })
})

describe('datePairsOf: the plan’s dates beside the same dates with the pick on it', () => {
  it('reads all three dates on both sides, and null where a side has none', () => {
    expect(datePairsOf(outcome(date(2), date(6)), outcome(date(3), date(6)))).toEqual({
      headline: { plan: 6, pick: 6 }, // the year read stands still while the essentials’ date moves
      full: { plan: 6, pick: 6 },
      essentials: { plan: 2, pick: 3 },
    })
    expect(datePairsOf(outcome(none, none), outcome(date(9), none))).toEqual({
      headline: { plan: null, pick: null }, // the essentials' date alone is no headline date
      full: { plan: null, pick: null },
      essentials: { plan: null, pick: 9 },
    })
  })

  it('a lost full-budget date reads as lost, and a found one as found, whatever date the essentials have', () => {
    expect(datePairsOf(outcome(date(2), date(10)), outcome(date(2), none))?.headline).toEqual({ plan: 10, pick: null })
    expect(datePairsOf(outcome(date(2), none), outcome(date(2), date(9)))?.headline).toEqual({ plan: null, pick: 9 })
  })

  it('the headline is the spending style’s year where there is one', () => {
    expect(datePairsOf(outcome(date(2), date(6), read(date(4))), outcome(date(2), date(6), read(date(5))))?.headline).toEqual({ plan: 4, pick: 5 })
  })
})

describe('a stop they typed: both years are that stop, and there is no date to speak of', () => {
  const typed = { kind: 'at-typed-stop' } as unknown as DateTrackOutcome
  const answer = (rule?: DateRuleOutcome): Dates => ({ ...outcome(none, none, rule), floor: typed, lifestyle: typed, band: { offsetYears: 3, track: 'lifestyle' } as DateBand })
  const AT: StopYear = { offsetYears: 3, track: 'full', basis: 'typed' }

  it.each([['no style', undefined], ['a style not worked out', unread], ['a style read', read(typed)]])('%s', (_name, rule) => {
    expect(stopYearsOf(answer(rule))).toEqual({ kind: 'years', entered: AT, headline: AT })
    expect(enteredStopOf(answer(rule))).toBeNull()
    expect(strategyOutcomeOf(answer(rule))).toEqual(answer(rule))
  })

  it('with no band the year is withheld, never the last year B9 tries', () => {
    const { band: _band, ...bare } = answer()
    expect(stopYearsOf(bare as Dates)).toEqual({ kind: 'band-missing' })
  })

  it('no date stands beside another one, on either side', () => {
    expect(datePairsOf(answer(), outcome(date(2), date(6)))).toBeUndefined()
    expect(datePairsOf(outcome(date(2), date(6)), answer())).toBeUndefined()
  })
})
