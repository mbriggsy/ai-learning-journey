/**
 * src/ui/workbench/cashBefore.ts: the plan's answer with its cash grown as bonds, beside the one now (the cash build). When
 * cash began to earn its own return, every plan with cash got a new answer though nobody changed a number. Investment → Asset
 * Allocation shows both.
 *
 * "BEFORE" IS THE COMMITTED ANSWER'S OWN RUN WITH ITS `cash` KEY TAKEN OFF: the same plan, seed and futures, never an answer
 * saved earlier (B9 keeps none), and never saved itself. Someone still working: a second date search. Everyone retired: one
 * run. The page asks for it only while it is open (`useCashBefore.ts`).
 *
 * WHO SEES IT: a plan whose own run holds at least {@link CASH_SHOWN_FROM} of its savings in cash in some year. Read off the
 * run and not the ring, which shows today's mix for the accounts picked: a mix that shifts into cash later moves the date too,
 * and a fund's own half a percent, which the ring can round up to 1%, asks for nothing.
 */
import { cashRealReturn } from '@engine/reference/methodology'
import { marketFor } from '@intake/ownRates'
import type { DateSearchInput } from '@engine/dateSearch'
import type { SimulationParams, SimulationResult } from '@shared/model'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { CASH_SHOWN_FROM } from '@intake/householdMix'
import { datePairsOf, readAtTypedStop, type DatePair, type DatePairs } from '@intake/stopYears'
import type { DatesOutcome, ModelAnswer } from '@store/memoryModel'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../copy'
import { countWords } from '../readingCount'
import { draftStopTimes } from './tableRun'
import { headlineReadingFor, planReadingFor } from './whatIfRun'

/** The run to ask for: `key` is the answer it stands beside. */
export type CashBeforeAsk =
  | { readonly kind: 'date'; readonly key: string; readonly input: DateSearchInput; readonly seed: number }
  | { readonly kind: 'odds'; readonly key: string; readonly params: SimulationParams; readonly seed: number }

/** What came back, for the answer at `key`. */
export type CashBeforeGot = { readonly key: string } & (
  | { readonly kind: 'date'; readonly outcome: DatesOutcome }
  | { readonly kind: 'odds'; readonly result: SimulationResult }
  | { readonly kind: 'failed' }
)

export interface CashBeforeView {
  readonly kind: 'waiting' | 'failed' | 'shown'
  readonly words: readonly string[]
}

const holdsEnough = (p: SimulationParams): boolean => p.cash !== undefined && Math.max(p.cash.weight, ...(p.cash.weightByYear ?? [])) >= CASH_SHOWN_FROM

const cashAsBonds = (p: SimulationParams): SimulationParams => {
  const { cash: _cash, ...asBonds } = p
  return asBonds
}

type BuiltRun = { readonly kind: 'date'; readonly input: DateSearchInput } | { readonly kind: 'odds'; readonly params: SimulationParams }

function builtRun(draft: ScenarioDraft): BuiltRun | null {
  const params = buildSpineParams(draft)
  if (params !== null) return { kind: 'odds', params }
  const input = buildDateInput(draft)
  return input === null ? null : { kind: 'date', input }
}

/** Does this plan hold enough cash, in some year of its run, to be shown its answer both ways? */
export function showsCashBefore(draft: ScenarioDraft): boolean {
  const run = builtRun(draft)
  return run !== null && holdsEnough(run.kind === 'date' ? run.input.params : run.params)
}

/** The run that stands beside `answer`, or null: too little cash, or no final answer to stand beside. */
export function cashBeforeAsk(answer: ModelAnswer): CashBeforeAsk | null {
  if ((answer.kind !== 'date' && answer.kind !== 'headline') || answer.tier !== 'final') return null
  const run = builtRun(answer.draft)
  if (run === null) return null
  if (run.kind === 'date') {
    if (answer.kind !== 'date' || answer.outcome.kind !== 'dates' || !holdsEnough(run.input.params)) return null
    return { kind: 'date', key: answer.inputKey, input: { ...run.input, params: cashAsBonds(run.input.params) }, seed: answer.outcome.seed }
  }
  if (answer.kind !== 'headline' || !holdsEnough(run.params)) return null
  return { kind: 'odds', key: answer.inputKey, params: cashAsBonds(run.params), seed: answer.result.seed }
}

/** The count the household reads for an answer: with its spending style where the style was read, else as entered. Of every
 *  retired plan, and of one still working whose stops are typed: with a date to compare, {@link dateWords} speaks instead. */
function headlineCount(answer: ModelAnswer): string | null {
  const read = headlineReadingFor(answer)
  const reading = read === null || read.kind === 'today' ? planReadingFor(answer) : read.kind === 'entered' ? read.entered : read.ruled
  return reading === null ? null : countWords(reading)
}

/** `before` is the pair's `plan` and `now` its `pick` ({@link datePairsOf}). */
function dateWords({ headline, full, essentials }: DatePairs, now: DatesOutcome, draft: ScenarioDraft): readonly string[] {
  const at = (offset: number) => draftStopTimes(draft, offset)
  const year = (offset: number | null): number | null => (offset === null ? null : draft.startCalendarYear + offset)
  const under = (which: 'full' | 'essentials', p: DatePair): string => slots.cashBeforeUnder(which, year(p.plan), year(p.pick))
  const moved = (p: DatePair): boolean => p.plan !== p.pick
  // With a spending style read, `headline` is the date with it and `full` the one without, which this page never names: two
  // full dates in one paragraph would contradict each other, and the home page's.
  const tracks = (now.rule?.kind === 'read' ? [['essentials', essentials]] : [['full', full], ['essentials', essentials]]) as readonly (readonly ['full' | 'essentials', DatePair])[]
  // No date on the full spending either way: the essentials' date is then the one the household reads, moved or not.
  if (headline.plan === null && headline.pick === null) {
    const only = tracks.filter(([, p]) => p.plan !== null || p.pick !== null)
    return only.length === 0 ? [copy.cashBeforeNone] : only.map(([which, p]) => under(which, p))
  }
  if (headline.pick === null) return [slots.cashBeforeLost(at(headline.plan!))]
  if (headline.plan === null) return [slots.cashBeforeGained(at(headline.pick))]
  if (moved(headline)) {
    // Either reason holds only while bonds earn more than cash, which a bond figure of his own can turn round.
    return [slots.cashBeforeMoved(at(headline.pick), at(headline.plan)), ...(marketFor(draft).bond.mean <= cashRealReturn.value ? [] : [headline.pick < headline.plan ? copy.cashBeforeSooner : copy.cashBeforeLater])]
  }
  return [slots.cashBeforeSame(at(headline.pick)), ...tracks.filter(([, p]) => moved(p)).map(([which, p]) => under(which, p))]
}

/**
 * The page's words, or null where the plan shows none. `settled`: `answer` is the final one for the plan as it stands. `got`
 * for another answer's key is no answer to this one.
 */
export function cashBeforeView(draft: ScenarioDraft, answer: ModelAnswer, settled: boolean, got: CashBeforeGot | null): CashBeforeView | null {
  if (!showsCashBefore(draft)) return null
  // An answer that came back with nothing to stand beside (a refusal, a missing fact) has its own words on its own pages.
  if (answer.kind === 'compute-error' || answer.kind === 'inputs-incomplete') return null
  if (!settled) return { kind: 'waiting', words: [copy.cashBeforeWaitingAnswer] }
  const ask = cashBeforeAsk(answer)
  if (ask === null) return null
  const typed = answer.kind === 'date' && answer.outcome.kind === 'dates' && readAtTypedStop(answer.outcome)
  const date = ask.kind === 'date' && !typed
  if (got === null || got.key !== ask.key) return { kind: 'waiting', words: [typed ? copy.cashBeforeWaitingTyped : date ? copy.cashBeforeWaitingDate : copy.cashBeforeWaitingOdds] }
  const failed: CashBeforeView = { kind: 'failed', words: [date ? copy.cashBeforeFailedDate : copy.cashBeforeFailedOdds] }
  const pairs = got.kind === 'date' && answer.kind === 'date' && answer.outcome.kind === 'dates' ? datePairsOf(got.outcome, answer.outcome) : undefined
  if (pairs !== undefined && answer.kind === 'date' && answer.outcome.kind === 'dates') return { kind: 'shown', words: dateWords(pairs, answer.outcome, answer.draft) }
  const before = got.kind === 'odds' && answer.kind === 'headline' ? headlineCount({ ...answer, result: got.result }) : got.kind === 'date' && typed ? headlineCount({ ...answer, outcome: got.outcome }) : undefined
  if (before !== undefined) {
    const now = headlineCount(answer)
    if (now === null || before === null) return failed
    return { kind: 'shown', words: [now === before ? slots.cashBeforeOddsSame(now) : slots.cashBeforeOddsMoved(now, before)] }
  }
  return failed
}
