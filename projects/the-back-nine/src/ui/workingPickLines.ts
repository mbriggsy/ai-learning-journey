/**
 * The lines a recommended strategy owes a couple still working, beside its figures: the year work stops that it was worked
 * out at, whether taking it moves that year, and what it leaves out of an early withdrawal. Empty with everyone retired.
 */
import { enteredStopOf, stopYearsOf, strategyOutcomeOf } from '@intake/stopYears'
import type { DatesOutcome, MemoryModelSnapshot, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from './copy'
import { pickDatesOf, pickDateWords } from './pickDates'
import { styleName } from './spendingStyleName'
import { draftStopTimes } from './workbench/tableRun'

export interface WorkingPickLines {
  /** The year the figures stop work in, and whose year it is ({@link standingPickStop}). */
  readonly stop: readonly string[]
  /** What the strategy does to that year ({@link pickDateWords}). */
  readonly dates?: string
  /** Present where an early withdrawal could flatter a strategy here. */
  readonly earlyDraw?: string
}

/** Where the sentence stands: over every strategy's figures; on a page that shows one strategy's alone (Snapshot's card); or
 *  beside the Winner card's table, whose counts have a year of their own. */
type StopPlace = 'claims' | 'figures' | 'others'

/** The year work stops in the strategies a search tries, and whose year it is. Undefined where the answer gives none. */
export function strategyStopLines(draft: ScenarioDraft, outcome: DatesOutcome, place: StopPlace = 'claims'): readonly string[] | undefined {
  const years = stopYearsOf(strategyOutcomeOf(outcome))
  if (years.kind === 'band-missing') return undefined
  const { entered } = years
  const at = draftStopTimes(draft, entered.offsetYears)
  const apart = enteredStopOf(outcome)
  const style = draft.spendingStyle?.style
  // The essentials alone have a date: {@link strategyOutcomeOf} ran the full budget at the window's last year.
  if (outcome.band?.track === 'floor') return [slots.strategyNoFullDate(place, at, apart?.kind === 'essentials' && style !== undefined ? styleName(style) : null)]
  if (entered.basis === 'typed') return [slots.typedStop(place, at)]
  const dated = entered.basis === 'searched'
  const stop =
    apart !== null && style !== undefined
      ? slots.enteredStop(place, at, { kind: apart.kind, rule: styleName(style) })
      : place === 'figures'
        ? dated ? slots.mapsStopsIn(at) : slots.mapsNoDate(at)
        : dated ? slots.claimsWorkStops(at, place) : slots.claimsWorkStopsNoDate(at, place)
  return [stop]
}

/** The same for the pick that stands. Off the plan's newest final date, not the one held from when Find ran: a style added
 *  since leaves the pick and its year alone and changes whose year it is. A date that moves the year drops the pick. */
export function standingPickStop(snapshot: MemoryModelSnapshot, place: StopPlace = 'claims'): readonly string[] | undefined {
  const { solve, draft } = snapshot
  return solve.kind === 'committed' && solve.dateOutcome !== undefined ? strategyStopLines(draft, snapshot.heldDate ?? solve.dateOutcome, place) : undefined
}

export function workingPickLines(snapshot: MemoryModelSnapshot, place: StopPlace = 'claims'): WorkingPickLines | undefined {
  const { solve, draft } = snapshot
  if (solve.kind !== 'committed' || solve.dateOutcome === undefined || solve.payload.kind !== 'recommended') return undefined
  const stop = standingPickStop(snapshot, place)
  if (stop === undefined) return undefined
  const dates = pickDatesOf(snapshot, solve.fingerprint)
  // Nothing before 60 is the household's own rule where they set it, and the search keeps it; else an early draw is free
  // here. Read on today's age: a working year can draw too, for the tax on what savings earn.
  const early = draft.retirementAccountsHeld !== true && draft.people.some((p) => p.currentAge !== undefined && p.currentAge < 60)
  return {
    stop,
    ...(dates !== undefined ? { dates: pickDateWords(dates, draft, solve.payload.winner.conversion !== null) } : {}),
    ...(early ? { earlyDraw: copy.taxStratEarlyDraw } : {}),
  }
}
