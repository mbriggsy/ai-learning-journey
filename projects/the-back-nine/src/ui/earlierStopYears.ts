/**
 * src/ui/earlierStopYears.ts: the stop years before the style's date that clear and then don't hold (the headline rulings'
 * S8), read off the working reading's own curve. Both homes of those words ask here, each at its own plan clock: the
 * composer's note (`headlineWords.ts`) and a dipped bar on Odds by stop year (`probabilityView.ts`). A leaf like the
 * composer: it takes only types from `whatIfRun.ts`, so nothing that reads the words pulls in the run code.
 */
import { carriedWorkingYearLeftOver, depositsGoInDuring } from '@intake/intakeMap'
import { datedOffset } from '@intake/stopYears'
import type { ScenarioDraft } from '@store/memoryModel'
import { offsetHasPassed } from '@viz/curveMarks'
import type { HeadlineReading, StopYearPair } from './workbench/whatIfRun'

/** The earlier stop years that clear with the style, before its date, or anywhere in the window where it has none. Every
 *  year is an offset from the plan's first. */
export interface EarlierStopYears {
  /** The years that clear, as they fall; never empty. */
  readonly clear: readonly number[]
  /** The years after the first of them, and before the date (or through the window's last year), that don't. */
  readonly miss: readonly number[]
  /** The first year that clears, read both ways: the price S8 prints is this year's. */
  readonly first: StopYearPair
  /** The cause may be said: the style's date is later or not found, and more of the futures only the style loses had spent
   *  above the plan at the first year that misses than at the year before it (the engine's `lostFuturesAbovePlan`). Where
   *  the date is as soon or sooner another cause can be the one at work (health costs before Medicare, on `dip`). Null
   *  where it may not. Its words name what a later stop adds: more years of saving where the working years put money into
   *  the accounts (`saving`), else only the later stop (`stop`): on `dateborder` nothing goes in while anyone works. */
  readonly cause: EarlierCause | null
}

/** What a later stop adds, in the run's own working years: deposits into the accounts, or none. */
export type EarlierCause = 'saving' | 'stop'

/** The working year a later stop adds, `offset` years into the plan, puts money into the accounts: a working owner's own deposit, an employer's dollar, or the left-over
 *  pay the run carries as saved (`buildDateInput`'s own two reads, so the words and the run can never disagree). */
const workingYearSaves = (draft: ScenarioDraft, offset: number): boolean => depositsGoInDuring(draft, draft.startCalendarYear + offset) || carriedWorkingYearLeftOver(draft) !== undefined

/**
 * S8's years, or null where none is left. `planClockYears`: calendar years since the plan was built. A stop year that has
 * passed is never offered or priced: the first one still ahead (this year counts) gives its own price, its own years that
 * miss and its own cause. The reading itself holds no clock and asks at 0, where every year is still ahead. Null where they
 * typed their stop: these words are about why an earlier year can't be the date.
 */
export function earlierStopYears({ state, draft, track, curve }: Pick<Extract<HeadlineReading, { kind: 'working' }>, 'state' | 'draft' | 'track' | 'curve'>, planClockYears: number): EarlierStopYears | null {
  if (track.kind === 'at-typed-stop') return null
  const clear = track.nonMonotoneOffsets.filter((offset) => !offsetHasPassed(offset, planClockYears))
  const [from] = clear
  if (from === undefined) return null
  const at = (offset: number): StopYearPair | undefined => curve.find((y) => y.offsetYears === offset)
  const first = at(from)
  if (first === undefined) throw new Error('earlierStopYears: a year that clears has no reading on the curve')
  const until = datedOffset(track) ?? track.curve.length
  const miss = track.curve.filter((r) => r.offsetYears > from && r.offsetYears < until && !r.clears).map((r) => r.offsetYears)
  const [gone] = miss
  const atMiss = gone === undefined ? undefined : at(gone)
  const yearBefore = gone === undefined ? undefined : at(gone - 1)
  const rises = atMiss !== undefined && yearBefore !== undefined && atMiss.facts.lostFuturesAbovePlan > yearBefore.facts.lostFuturesAbovePlan
  const said = rises && (state === 'later' || state === 'none-with' || state === 'neither')
  return { clear, miss, first, cause: !said ? null : workingYearSaves(draft, gone! - 1) ? 'saving' : 'stop' }
}
