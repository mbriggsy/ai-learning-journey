/**
 * src/ui/ruleFigures.ts: what every sentence about a spending style's cost reads off the engine's facts: how a share of the
 * plan rounds, when the typical share is fit to print, when a tie makes "1 in 10" false, which limit a count names, and why
 * a style was not worked out. A leaf: it imports no screen and no stylesheet. Probability's long caption
 * (`probabilityView.ts`) and the headline's short price (`headlineWords.ts`) both read it here, so the two can never
 * disagree on a share, or on when one may be printed.
 */
import { spendingRuleBuildForRun } from '@intake/intakeMap'
import { formatPercent } from '@intake/moneyFormat'
import type { RuleDeepestLevel, RuleDeepestRanOut, SpendingRuleFacts } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from './copy'
import { runOutShare, type RunOutShare } from './runOutShare'

/** A share of the plan, as a whole percent; one that rounds to 100% while it sits below or above says so in words. */
export function shareOfPlan(ratio: number): string {
  const n = Math.round(ratio * 100)
  if (n === 100 && ratio < 1) return copy.probabilityRuleJustUnder
  if (n === 100 && ratio > 1) return copy.probabilityRuleJustOver
  return slots.probabilityRulePercent(n)
}

/** A share of the plan that is a SETTING the household typed (Floor and Ceiling's lower limit, `1 − lowerShare`, from the
 *  draft or the engine's `lowerRatio`, which is that same figure), at its entry box's own grain (`formatPercent`, two
 *  decimals: U11 round 1, A2's rule, item C4): 12.5% below the plan prints 87.5%, never 88%. `shareOfPlan` stays for the
 *  engine's medians. One that prints as 100 while it sits off 100 (finer than the box's grain, which a saved figure never
 *  is) keeps `shareOfPlan`'s words. */
export function settingShare(ratio: number): string {
  const t = formatPercent(ratio)
  if (t === '100' && ratio < 1) return copy.probabilityRuleJustUnder
  if (t === '100' && ratio > 1) return copy.probabilityRuleJustOver
  return slots.probabilityRuleSettingPercent(t)
}

/** Floor and Ceiling's lower share from a side's own draft (`undefined` for another rule or no draft). */
export const lowerShareOf = (d: Pick<ScenarioDraft, 'spendingStyle'> | null): number | undefined => (d?.spendingStyle?.style === 'floor-and-ceiling' ? d.spendingStyle.lowerShare : undefined)

/** A count of futures in words, through Confidence's own share words (a count of none is "fewer than 1 in 100", never
 *  "about 0": R14). */
export const futuresOf = (count: number, futures: number): RunOutShare => runOutShare(count, futures)

/** The 1-in-10 pick as the engine reads it: a funded future's level, or a future that ran out (no level). */
export type RuleDeepest = RuleDeepestLevel | RuleDeepestRanOut

/** Where a tie makes the futures at or below the 1-in-10 level read otherwise than the nearest rank does (pass 3, the
 *  review's blocker 4; insight 216), their measured count, which then stands in place of the tenth; else null. */
export function lowYearTie(d: RuleDeepestLevel, futures: number): RunOutShare | null {
  const atOrBelow = futuresOf(d.futuresAtOrBelow, futures)
  return atOrBelow.words !== futuresOf(Math.ceil(futures / 10), futures).words ? atOrBelow : null
}

/** The limit a count of futures on a limit names, for its typical years (U10's small read, P-W1): the engine counts every
 *  funded year at either limit (`foldRuleFuture`, `limitSpentAt`), so Guardrails' essentials, its one limit; Floor and
 *  Ceiling's lower limit or its essentials where every counted year met that one (`SpendingRuleFacts.limitsMet`); else
 *  its lowest spending, which a year at either limit is (the rule never takes a year below the higher of the two). */
export type YearsLimit = 'lower' | 'essentials' | 'lowest'
export const yearsLimitOf = (facts: SpendingRuleFacts): YearsLimit =>
  facts.style === 'guardrails' ? 'essentials' : facts.limitsMet === 'lower' || facts.limitsMet === 'essentials' ? facts.limitsMet : 'lowest'

/** Half or more of the futures a share is read over had already run out by then (the year after a run-out's U6, R7):
 *  the median is then no typical spending (a capped paid share can sit above a funded one, and at exactly half the
 *  median averages the two), so fact 1, fact 4 and the drift pair print no share, and the caption's drift form never
 *  stands in for fact 1 there. A count, read off the engine's own `ranOutBy` against the population, never a rank. */
export const halfRanOut = (ranOutBy: number, futures: number): boolean => ranOutBy * 2 >= futures

/** Fact 1's drift prints a share (it is read, and fewer than half of its futures had run out by then). */
export const driftShares = (d: SpendingRuleFacts['drift']): d is NonNullable<SpendingRuleFacts['drift']> => d !== undefined && !halfRanOut(d.ranOutBy, d.living)

/** Fact 1's drift where its share both prints ({@link driftShares}) and prints below 100%: a share that rounds to 100% is
 *  no price. Null anywhere else. */
export const driftBelowPlan = (d: SpendingRuleFacts['drift']): NonNullable<SpendingRuleFacts['drift']> | null => (driftShares(d) && Math.round(d.ratio * 100) <= 99 ? d : null)

/** Whose age a share is read at: the first person's name ('' where blank), and the second's, or null for a household of
 *  one. */
export interface DriftNames {
  readonly name: string
  readonly secondName: string | null
}

/** A household's two names, off its draft. */
export const driftNamesOf = (people: ScenarioDraft['people']): DriftNames => ({
  name: (people[0]?.name ?? '').trim(),
  secondName: people.length > 1 ? (people[1]?.name ?? '').trim() : null,
})

/** When fact 1's age falls, naming the person the engine read it at (`drift.person`). */
export const driftWhen = (names: DriftNames, d: Pick<NonNullable<SpendingRuleFacts['drift']>, 'person' | 'age'>): string => slots.probabilityRuleWhen(driftName(names, d.person), d.age)

/** A person's name inside that clause: '' reads "you" (the first person, unnamed), and an unnamed second is "your spouse". */
export const driftName = (names: DriftNames, person: 0 | 1): string => (person === 0 ? names.name : names.secondName || copy.personSpouseMid)

/** Why a style was not worked out: its pass failed in the run; no budget and a blank hold figure; no savings to work on. */
export type UnreadCause = 'failed' | 'hold' | 'no-savings'

/** R16's words for a cause: its first sentence, then (the hold) where it is asked, then the ring's line. */
export function unreadSentences(cause: UnreadCause, rule: string, self: string): string[] {
  const first = cause === 'failed' ? slots.probabilityRuleUnreadFailed(rule) : cause === 'hold' ? slots.probabilityRuleUnreadHold(rule) : slots.probabilityRuleUnreadNoSavings(rule)
  return [first, ...(cause === 'hold' ? [copy.probabilityRuleUnreadHoldWhere] : []), slots.probabilityRuleUnreadRing(self)]
}

/** R16's second cause for a copy that holds a style and built no rule (read through the same call `buildParams` spreads
 *  the rule from, insight 081); null where it built one, or none. */
export function unbuiltCauseOf(d: ScenarioDraft): UnreadCause | null {
  const build = spendingRuleBuildForRun(d)
  if (build?.kind !== 'unbuilt') return null
  return build.reason === 'hold-figure-unanswered' ? 'hold' : 'no-savings'
}
