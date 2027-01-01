/**
 * Would taking the recommended strategy move the year work stops? The one reading of the store's check
 * (`winnerDatesOf`) and its one set of words, for the pick's card and the line beside Apply, so the two can never say it
 * two ways. Nothing here with everyone retired, which has no stop year, or with stops they typed, which no strategy moves.
 */
import { dateStandingOf, winnerDatesOf, type MemoryModelSnapshot, type ScenarioDraft } from '@store/memoryModel'
import type { SolverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { typedStopsFor } from '@intake/laterStop'
import { datedOffset, datePairsOf, readAtTypedStop, type DatePair, type DatePairs } from '@intake/stopYears'
import { slots, copy, type StopTimes } from './copy'
import { styleName } from './spendingStyleName'
import { draftStopTimes } from './workbench/tableRun'

export type PickDates =
  | { readonly kind: 'checking' }
  /** No check stands beside the answer on screen: it failed, it could not run, or the pick was saved in an earlier session. */
  | { readonly kind: 'unchecked' }
  /** `rule`: the plan's spending style, where the pick's date was read with it. */
  | { readonly kind: 'checked'; readonly pairs: DatePairs; readonly rule?: string }

/** `fingerprint`: the run the pick on screen came from. A saved pick reads the check only where that very run is the one the
 *  store holds. */
export function pickDatesOf(s: MemoryModelSnapshot, fingerprint: SolverRunFingerprint): PickDates | undefined {
  // The draft and the answer both: an edit still being worked out can stand beside an answer of the other kind.
  const typed = typedStopsFor(s.draft) !== undefined || (s.answer.kind === 'date' && s.answer.outcome.kind === 'dates' && readAtTypedStop(s.answer.outcome))
  if (typed || dateStandingOf(s) === 'none') return undefined
  const check = s.solve.kind === 'committed' && s.solve.fingerprint === fingerprint ? winnerDatesOf(s) : undefined
  if (check?.state === 'checking') return { kind: 'checking' }
  if (check?.state !== 'checked' || s.answer.kind !== 'date' || s.answer.outcome.kind !== 'dates') return { kind: 'unchecked' }
  const { rule } = check.outcome
  const style = s.draft.spendingStyle?.style
  const ruled = style !== undefined && rule?.kind === 'read' && rule.track.kind !== 'at-typed-stop' && datedOffset(rule.track) !== null
  const pairs = datePairsOf(s.answer.outcome, check.outcome)
  return pairs === undefined ? undefined : { kind: 'checked', pairs, ...(ruled ? { rule: styleName(style) } : {}) }
}

/** The year the household reads comes first. Where that one stands still, a date under it that moves is named: "doesn't
 *  move" over a moved essentials date would be false of half the answer. `converts`: the strategy converts to Roth, whose
 *  years are calendar years, so they stay put when the year work stops moves. */
export function pickDateWords(dates: PickDates, draft: ScenarioDraft, converts: boolean): string {
  if (dates.kind === 'checking') return copy.pickDatesChecking
  if (dates.kind === 'unchecked') return copy.pickDatesUnchecked
  const { headline, full, essentials } = dates.pairs
  const rule = dates.rule ?? null
  const at = (offset: number): StopTimes => draftStopTimes(draft, offset)
  const moved = (p: DatePair): boolean => p.plan !== p.pick
  const lead =
    headline.pick === null
      ? headline.plan === null ? copy.pickDatesNone : slots.pickDatesLost(at(headline.plan))
      : headline.plan === null ? slots.pickDatesGained(at(headline.pick), rule) : moved(headline) ? slots.pickDatesMoved(at(headline.pick), at(headline.plan), rule) : slots.pickDatesSame(at(headline.pick), rule)
  if (moved(headline)) return converts && headline.pick !== null ? `${lead} ${copy.pickDatesRothStays}` : lead
  const year = (offset: number | null): number | null => (offset === null ? null : draft.startCalendarYear + offset)
  const under = ([['full', full], ['essentials', essentials]] as const).filter(([, p]) => moved(p)).map(([which, p]) => slots.pickDatesUnder(which, year(p.plan), year(p.pick)))
  return [lead, ...under].join(' ')
}
