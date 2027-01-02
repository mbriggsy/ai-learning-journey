/**
 * The date hero's two claim lines (`FuckOffDate.tsx` renders them; the pinned answer and the sharpen announce speak
 * them): the hero claim's heading text and the subordinate essentials line, both anchored on the plan clock. Moved
 * out of `FuckOffDate.tsx` by Act 6's RC0, unchanged.
 */
import { copy, slots } from './copy'
import { dateOddsText, floorOddsText } from './dateOdds'
import { outcomeWord } from './outcomeStates'
import type { DateSplitView } from './dateSplit'
import type { BandPlanClockAnchor } from './bandAnnotations'
import { lastYearTried } from '@engine/dateSearch'
import { offsetHasPassed } from '@viz/curveMarks'
import type { DateTrackOutcome } from '@shared/model'

/** The last year B9 tries, for the no-date claims; null with no plan clock to count from. */
const triedTo = (windowTopYears: number, anchor: BandPlanClockAnchor | undefined): number | null =>
  anchor === undefined ? null : lastYearTried(anchor.startCalendarYear, windowTopYears)

/** The hero claim's heading text — shared by the render and the polite sharpen announce, so what
 *  is spoken is exactly what is shown. With an anchor (P3·U13): the calendar label is the
 *  wall-time-STABLE claim (startCalendarYear + offset — byte-identical however old the plan)
 *  and the relative count re-derives from today (offset − years since the plan was BUILT). The
 *  engine's own offset is NEVER mutated — this is presentation arithmetic only. `refiguring`
 *  (W9-R7, KTD6): the no-date claim drops its entered-so-far tail, which the re-figuring line
 *  above it makes false. Where they typed their stop, the lead is the outcome word and the odds at that stop: it holds its
 *  own count, so no host adds one. */
export function heroLead(
  hero: DateTrackOutcome,
  windowTopYears: number,
  anchor?: BandPlanClockAnchor,
  refiguring = false,
): string {
  if (hero.kind === 'no-date-in-window') {
    const lastYear = triedTo(windowTopYears, anchor)
    return refiguring ? slots.noDateInWindowRefiguring(lastYear) : slots.noDateInWindow(lastYear)
  }
  if (hero.kind === 'at-typed-stop') return typedLead(hero, anchor)
  if (hero.offsetYears === 0) return copy.dateFreeToday
  if (anchor === undefined) return slots.dateInYears(hero.offsetYears)
  const calendarYear = anchor.startCalendarYear + hero.offsetYears
  // U17 §S2.5 — the STRICT three-way split (the de-mudded arrived idiom): strictly-past speaks
  // "that year has passed", exactly-this-year speaks "about now" (agreeing with the ladder's "stopping
  // today" crown at the same boundary), future speaks the anchored count. The old non-strict
  // `<= 0` collapsed the first two into one "about now" sentence — false for a genuinely passed
  // year. The past test is the §S0.1 predicate, never a re-typed compare.
  if (offsetHasPassed(hero.offsetYears, anchor.yearsSincePlanBuilt)) {
    return slots.dateInYearsPast(calendarYear)
  }
  if (hero.offsetYears === anchor.yearsSincePlanBuilt) return slots.dateInYearsNow(calendarYear)
  return slots.dateInYearsAnchored(hero.offsetYears - anchor.yearsSincePlanBuilt, calendarYear)
}

/** The lead at a stop they typed, as entered: its word and its count are the track's own. */
function typedLead(track: Extract<DateTrackOutcome, { kind: 'at-typed-stop' }>, anchor: BandPlanClockAnchor | undefined): string {
  const word = outcomeWord(track.outcomeState, 'as-entered')
  // The engine never hands a typed track with no reading: every state it can carry has its word.
  if (word === null) throw new Error('dateHero: a typed stop with no outcome word')
  return slots.typedLead(word, dateOddsText(track.atStop.quantizedLowerBound), anchor === undefined ? null : passedStopYear(track.atStop.offsetYears, anchor))
}

/** The year of the first stop they entered, where it has passed: before the plan's first year, or since the plan was built. */
export const passedStopYear = (offsetYears: number, anchor: BandPlanClockAnchor): number | null =>
  anchor.passedStop ?? (offsetHasPassed(offsetYears, anchor.yearsSincePlanBuilt) ? anchor.startCalendarYear + offsetYears : null)

/** A found date named inside a sentence beside another one the sentence or the line above it names in full, as {@link
 *  heroLead} does: its calendar year alone ("around 2035"), or "today" at offset 0 on any plan clock. */
export function datePhrase(offsetYears: number, anchor: Pick<BandPlanClockAnchor, 'startCalendarYear'>): string {
  return offsetYears === 0 ? copy.probabilityRuleDateToday : slots.probabilityRuleDateAround(anchor.startCalendarYear + offsetYears)
}

/** The subordinate essentials line (split only) — the floor's claim in its own register, its
 *  condition first (council E's Q2). Anchored EXACTLY like `heroLead` (ultramode 2026-07-09):
 *  both lines share one screen, so an aged plan must never show a wall-time-corrected hero beside
 *  a floor replaying its build-day count — two time bases can even invert the true
 *  floor<lifestyle ordering.
 *  Exported for the anchor battery (the heroLead precedent). `refiguring`: heroLead's tail rule. */
export function floorLineText(
  split: Extract<DateSplitView, { kind: 'split' }>,
  windowTopYears: number,
  anchor?: BandPlanClockAnchor,
  refiguring = false,
): string {
  const fl = split.floor
  if (fl.kind === 'not-within-window') {
    // Lifestyle no-date too ⇒ the quiet severity disclosure ("either" — the hero line above
    // already names the last year); lifestyle dated ⇒ the extreme-inversion statement of fact
    // (the inversion note carries the why). Both name their own year (audit 2026-07-03).
    const lastYear = triedTo(windowTopYears, anchor)
    if (split.lifestyle.kind === 'no-date-in-window') return slots.dateFloorNotWithinEither(lastYear)
    return refiguring ? slots.dateFloorNotWithinRefiguring(lastYear) : slots.dateFloorNotWithin(lastYear)
  }
  if (fl.kind === 'at-typed-stop') return slots.typedEssentials(dateOddsText(fl.quantizedLowerBound))
  const odds = floorOddsText(fl.quantizedLowerBound)
  // Offset 0 mirrors heroLead's free-today precedence: "stopping today" holds under any anchor
  // (the essentials clear from the plan's own start and every later year ⇒ still now — no
  // arithmetic to do).
  if (anchor === undefined || fl.offsetYears === 0) {
    return slots.dateFloorCovered(fl.offsetYears, odds, fl.unconfirmed)
  }
  const calendarYear = anchor.startCalendarYear + fl.offsetYears
  // U17 §S2.5 — the same strict three-way split as heroLead (one idiom, each line naming its
  // own date); the past test is the §S0.1 predicate.
  if (offsetHasPassed(fl.offsetYears, anchor.yearsSincePlanBuilt)) {
    return slots.dateFloorCoveredPast(calendarYear, odds, fl.unconfirmed)
  }
  if (fl.offsetYears === anchor.yearsSincePlanBuilt) {
    return slots.dateFloorCoveredNow(calendarYear, odds, fl.unconfirmed)
  }
  return slots.dateFloorCoveredAnchored(calendarYear, odds, fl.unconfirmed)
}
