/**
 * src/intake/laterStop.ts: the two answers of the separate-stops build (`docs/plans/features/separate-stops-build-spec.md`,
 * U4) as the runs read them: who keeps working after the first stop, and the 59½ rule.
 *
 * The later stop is asked, shown and run only while BOTH people work: with one worker there is no first stop to work past.
 * A move to retired clears the saved answer (`familyFields.ts`), and this is the one read that decides whether it runs.
 *
 * And the ages they typed to stop at (`docs/plans/features/typed-stop-ages.md`): {@link typedStopsFor} alone turns ages into stops
 * and months. With both ages in, the ages say who works longer and by how much; the saved answer says the rest.
 */
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { LATER_STOP_YEARS_MAX } from '@shared/incomeBounds'
import type { LaterStop, LaterStopV23, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '@ui/copy'
import { workingYearStateTaxReading } from './workingYearQuote'

export const bothWork = (d: Pick<ScenarioDraft, 'people' | 'passed'>): boolean =>
  d.passed === undefined && d.people.length === 2 && d.people.every((p) => p.workStatus === 'working')

/** When each of them stops, off the ages they typed. */
export interface TypedStops {
  /** Years from the plan's first year to the first stop: 0 or more. */
  readonly firstStop: number
  /** How many months of their stop year each person works, by person: 0 for a stop on January 1, and for anyone not working. */
  readonly monthsByPerson: readonly number[]
  /** Who stops last, and how many years after the first. Absent where they stop in one year, or one person works. */
  readonly later?: { readonly personIndex: 0 | 1; readonly years: number }
  /** Who typed an age they reached before the plan's first year: it runs as stopped on that January 1. */
  readonly passed: readonly number[]
}

type StopAges = Pick<ScenarioDraft, 'people' | 'passed'>

/** The living people who still work: the ones who can type an age. */
export const workingPeople = (d: StopAges): readonly number[] => d.people.flatMap((p, i) => (p.workStatus === 'working' && !(d.people.length === 2 && d.passed?.personIndex === i) ? [i] : []))

/** Someone typed an age and someone else who works did not: both, or neither. */
export const stopAgeMissing = (d: StopAges): readonly number[] => {
  const working = workingPeople(d)
  const blank = working.filter((i) => d.people[i]!.plannedStopAge === undefined)
  return blank.length === working.length ? [] : blank
}

/**
 * The stops the typed ages give, or undefined where none is typed, one is still blank, or an age today isn't known.
 * Work stops at the birthday, so the stop year is the one they reach that age in, and its months are the whole ones before the
 * birthday month (none with no birth month).
 *
 * EACH STOP IS HELD TO THE PLAN'S FIRST YEAR BEFORE THE GAP IS TAKEN. Stops in 2031 and 2034 on a plan moved to 2033 are 0 and 1, so
 * the second is still 2034. The gap of the raw ages, 3, would move it to 2036: two more years of pay nobody typed.
 */
export function typedStopsFor(d: StopAges): TypedStops | undefined {
  const working = workingPeople(d)
  if (working.length === 0 || working.some((i) => d.people[i]!.plannedStopAge === undefined || d.people[i]!.currentAge === undefined)) return undefined
  const raw = (i: number): number => d.people[i]!.plannedStopAge! - d.people[i]!.currentAge!
  const passed = working.filter((i) => raw(i) < 0)
  const stops = working.map((i) => Math.max(0, raw(i)))
  const firstStop = Math.min(...stops)
  const last = Math.max(...stops)
  const monthsByPerson = d.people.map((p, i) => (working.includes(i) && !passed.includes(i) ? (p.birthMonth ?? 1) - 1 : 0))
  return { firstStop, monthsByPerson, ...(last > firstStop ? { later: { personIndex: working[stops.indexOf(last)] as 0 | 1, years: last - firstStop } } : {}), passed }
}

/** The ages give one of them a later stop, and nothing saved says which job that is or whether its plan covers them both. Each
 *  default would be the rosy guess, so the plan waits for the answer. */
export function laterJobMissing(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean {
  const later = typedStopsFor(d)?.later
  return later !== undefined && d.laterStop?.personIndex !== later.personIndex
}

/** The typed ages can't run yet: one of two is blank, the first stop is past the years B9 tries, the stops are too far apart, or the
 *  later job isn't answered. An edit on another card can do any of these, so it is a fact the plan waits for, never a refusal. */
export function stopAgesOwed(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean {
  if (stopAgeMissing(d).length > 0 || laterJobMissing(d)) return true
  const typed = typedStopsFor(d)
  return typed !== undefined && (typed.firstStop > DATE_OFFSET_WINDOW_TOP || (typed.later?.years ?? 0) > LATER_STOP_YEARS_MAX.value)
}

/** The later stop as the plan has it, its display fields kept: the saved answer, its person and years the typed ages' own where
 *  both are in. Every reader of the draft's `laterStop` asks this, so none can show a gap the ages no longer give. */
export function laterStopSaved(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): LaterStopV23 | undefined {
  if (d.laterStop === undefined || !bothWork(d)) return undefined
  const typed = typedStopsFor(d)
  if (typed === undefined || (typed.later?.personIndex === d.laterStop.personIndex && typed.later.years === d.laterStop.years)) return d.laterStop
  return typed.later === undefined || laterJobMissing(d) ? undefined : { ...d.laterStop, years: typed.later.years }
}

/** The later stop this plan runs with, or undefined: they stop in the same year. How its pay is shown (`payPeriod`) is the
 *  card's alone, so it never reaches a run. Retirement expenses from the second stop is what an unanswered plan runs, so that
 *  answer is taken off too: the two runs are one, byte for byte. */
export function laterStopFor(d: Pick<ScenarioDraft, 'people' | 'passed' | 'laterStop'>): LaterStop | undefined {
  const saved = laterStopSaved(d)
  if (saved === undefined) return undefined
  if (saved.payPeriod === undefined && saved.spendingStarts !== 'second-stop') return saved
  const { payPeriod: _shown, spendingStarts, ...run } = saved
  return spendingStarts === 'first-stop' ? { ...run, spendingStarts } : run
}

/** Whether this plan's Retirement expenses start at the first of two stops (`LaterStop.spendingStarts`): the one read every
 *  sentence about which years they cover takes. */
export const spendsFromFirstStop = (d: Pick<ScenarioDraft, 'people' | 'passed' | 'laterStop'>): boolean => laterStopFor(d)?.spendingStarts === 'first-stop'

/** The same read for a what-if's copy, by the rule its later-stop lever is applied with (`whatIf.ts`): a lever that says
 *  nothing of when Retirement expenses start leaves the plan's answer standing. No such lever: the plan's own. */
export function spendsFromFirstStopUnder(d: Pick<ScenarioDraft, 'people' | 'passed' | 'laterStop'>, levers: readonly WhatIfLeverV6[]): boolean {
  const lever = levers.find((l) => l.kind === 'later-stop')
  if (lever?.kind !== 'later-stop') return spendsFromFirstStop(d)
  if (lever.choice.kind === 'together' || !bothWork(d)) return false
  return (lever.choice.laterStop.spendingStarts ?? laterStopSaved(d)?.spendingStarts) === 'first-stop'
}

/** Years from the first stop to the one a budget's own years count from: 0 where one stop, or spending from the first. For a
 *  page with only a draft; one with a run reads the run's own `retirementSpending`. */
export function yearsToSpending(d: Pick<ScenarioDraft, 'people' | 'passed' | 'laterStop'>): number {
  const later = laterStopFor(d)
  return later === undefined || later.spendingStarts === 'first-stop' ? 0 : later.years
}

/** The plan with the question of a later stop not answered: neither a later stop nor "neither of us" (`stopTogether`). */
export function withoutLaterStop(d: ScenarioDraft): ScenarioDraft {
  if (d.laterStop === undefined && d.stopTogether === undefined) return d
  const { laterStop: _gone, stopTogether: _answer, ...rest } = d
  return rest
}

/** The calendar year the 59½ rule opens this person's accounts: the year they turn 60, the run's own line (a whole age under
 *  59½ is held, `retirementHeldAt` in `src/engine/taxOverlay.ts`). Undefined once they are past it, or with no age known. */
export function retirementOpensIn(d: Pick<ScenarioDraft, 'people' | 'startCalendarYear'>, i: 0 | 1): number | undefined {
  const age = d.people[i]?.currentAge
  return age === undefined || age >= 60 ? undefined : d.startCalendarYear + 60 - age
}

/** Someone's accounts are still under the rule's age line (the year they turn 60), or an age isn't known yet. */
export const anyUnder60 = (d: Pick<ScenarioDraft, 'people'>): boolean => d.people.some((p) => p.currentAge === undefined || p.currentAge < 60)

const premiumsEnteredApart = (d: ScenarioDraft): number | undefined => (d.workingYearCost?.kind === 'entered' ? d.workingYearCost.premiumsReal : undefined)

/** Retirement expenses start at the first stop, the later job covers them both, and no premium was entered on its own: the
 *  years between charge none, which can only flatter the answer. */
export const laterPremiumsMissing = (d: ScenarioDraft): boolean =>
  spendsFromFirstStop(d) && laterStopSaved(d)?.coversBoth === true && premiumsEnteredApart(d) === undefined

/** Under “When the first of you stops”: what the years between charge, and the two things only the household can add. The later
 *  job's premiums come from the working-year answer, where they were entered on their own; with no cover for both, marketplace
 *  cover is charged instead and the note under that answer says so. `covers`: the drawer's own answer, saved or not. */
export function firstStopSpendingWords(d: ScenarioDraft, covers: boolean | undefined): string {
  const premiums = premiumsEnteredApart(d)
  return [
    copy.laterStopSpendFirstHelp,
    ...(covers !== true || premiums === 0 ? [] : [premiums === undefined ? copy.laterStopSpendPremiumsOut : copy.laterStopSpendPremiumsIn]),
    ...(workingYearStateTaxReading(d) === 'unpriced' ? [copy.laterStopSpendStateTax] : []),
    copy.laterStopSpendOtherTax,
    copy.laterStopSpendAddOnGoals,
  ].join(' ')
}
