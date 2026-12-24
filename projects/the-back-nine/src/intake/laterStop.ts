/**
 * src/intake/laterStop.ts: the two answers of the separate-stops build (`docs/plans/features/separate-stops-build-spec.md`,
 * U4) as the runs read them: who keeps working after the first stop, and the 59½ rule.
 *
 * The later stop is asked, shown and run only while BOTH people work: with one worker there is no first stop to work past.
 * A move to retired clears the saved answer (`familyFields.ts`), and this is the one read that decides whether it runs.
 */
import type { LaterStop, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '@ui/copy'
import { workingYearStateTaxReading } from './workingYearQuote'

export const bothWork = (d: Pick<ScenarioDraft, 'people' | 'passed'>): boolean =>
  d.passed === undefined && d.people.length === 2 && d.people.every((p) => p.workStatus === 'working')

/** The later stop this plan runs with, or undefined: they stop in the same year. How its pay is shown (`payPeriod`) is the
 *  card's alone, so it never reaches a run. Retirement expenses from the second stop is what an unanswered plan runs, so that
 *  answer is taken off too: the two runs are one, byte for byte. */
export function laterStopFor(d: Pick<ScenarioDraft, 'people' | 'passed' | 'laterStop'>): LaterStop | undefined {
  if (d.laterStop === undefined || !bothWork(d)) return undefined
  if (d.laterStop.payPeriod === undefined && d.laterStop.spendingStarts !== 'second-stop') return d.laterStop
  const { payPeriod: _shown, spendingStarts, ...run } = d.laterStop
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
  return (lever.choice.laterStop.spendingStarts ?? d.laterStop?.spendingStarts) === 'first-stop'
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
  spendsFromFirstStop(d) && d.laterStop?.coversBoth === true && premiumsEnteredApart(d) === undefined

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
