/**
 * The lines a recommended strategy owes a couple still working, beside its figures: the year work stops that it was worked
 * out at, whether taking it moves that year, and what it leaves out of an early withdrawal. Empty with everyone retired.
 */
import { enteredStopOf, stopYearsOf } from '@intake/stopYears'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { copy, slots } from './copy'
import { pickDatesOf, pickDateWords } from './pickDates'
import { styleName } from './spendingStyleName'
import { draftStopTimes } from './workbench/tableRun'

export interface WorkingPickLines {
  /** The year the figures stop work in, and whose year it is. Off the SOLVE's own date answer, never the newest one. */
  readonly stop: readonly string[]
  /** What the strategy does to that year ({@link pickDateWords}). */
  readonly dates?: string
  /** Present where an early withdrawal could flatter a strategy here. */
  readonly earlyDraw?: string
}

export function workingPickLines(snapshot: MemoryModelSnapshot): WorkingPickLines | undefined {
  const { solve, draft } = snapshot
  if (solve.kind !== 'committed' || solve.dateOutcome === undefined || solve.payload.kind !== 'recommended') return undefined
  const years = stopYearsOf(solve.dateOutcome)
  if (years.kind === 'band-missing') return undefined
  const { entered } = years
  const at = draftStopTimes(draft, entered.offsetYears)
  const apart = enteredStopOf(solve.dateOutcome)
  const style = draft.spendingStyle?.style
  const stop =
    apart !== null && style !== undefined
      ? slots.enteredStop('claims', at, { kind: apart.kind, rule: styleName(style) })
      : entered.found ? slots.claimsWorkStops(at) : slots.claimsWorkStopsNoDate(at)
  const dates = pickDatesOf(snapshot, solve.fingerprint)
  // Nothing before 60 is the household's own rule where they set it, and the search keeps it; else an early draw is free here.
  const early = draft.retirementAccountsHeld !== true && draft.people.some((p) => p.currentAge !== undefined && p.currentAge + entered.offsetYears < 60)
  return {
    // The search spends the full budget at whichever year it runs, so a date for the essentials alone needs saying.
    stop: entered.track === 'floor' ? [stop, copy.taxStratFullBudget] : [stop],
    ...(dates !== undefined ? { dates: pickDateWords(dates, draft, solve.payload.winner.conversion !== null) } : {}),
    ...(early ? { earlyDraw: copy.taxStratEarlyDraw } : {}),
  }
}
