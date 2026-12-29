/**
 * src/ui/ruleScope.ts: the line on every page whose figures stay on spending as entered while the plan holds a spending
 * style (R23, gap 9's U9). The solver and every table lane run without the style (KTD10), and so does every count but the
 * ones Probability, Stress Test, Social Security's Summary and the Winner card's table read with it, each beside its cost. Each page's host asks here for the one line that names the style, says the page's
 * figures are without it, and says where to read it. On a plan dated only on the essentials those figures count the
 * essentials alone, and the line says only that they are without the style ({@link answerTrack}).
 *
 * The main answer itself READS the style (`headlineWords.ts`): Snapshot's ring and the answer pinned over Cash Flows. So on
 * those two pages the line first leaves that answer out ("Every other figure", "Apart from the answer pinned at the top"),
 * and no line here repeats its count or its date. While someone works and the answer reads the style, Snapshot's dials,
 * Health Care and Goals read it too (the headline plan's KTD6), so those pages print no such line (S13). Where the answer
 * stays as entered (the style not worked out, or the only date the essentials' own), so does the line.
 *
 * A plan, run or pair that holds no style gets null, and its page prints nothing new.
 */
import { lastYearTried } from '@engine/dateSearch'
import { spendingRuleBuildForRun } from '@intake/intakeMap'
import type { ModelAnswer } from '@store/memoryModel'
import type { SpendingStyleKind, WhatIfLeverV6 } from '@shared/model'
import { copy, slots, type RuleScopePlace, type SpendTrack } from './copy'
import { readingCount } from './readingCount'
import { headlineWords } from './headlineWords'
import { unreadSentences, type UnreadCause } from './ruleFigures'
import { planRuleName, styleName, styleOfBundle } from './spendingStyleName'
import { headlineExtras, hostReadingFor, ringsReadStyles } from './workbench/whatIfRun'

type Resolved = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
const resolved = (answer: ModelAnswer): Resolved | null => (answer.kind === 'headline' || answer.kind === 'date' ? answer : null)

/** The track the answer's runs are on once work stops (`buildTableBase`'s own reading of the band): the essentials alone
 *  where the plan's only date is the essentials' one, else the spending as entered. */
const answerTrack = (answer: Resolved): SpendTrack =>
  answer.kind === 'date' && answer.outcome.kind === 'dates' && answer.outcome.band?.track === 'floor' ? 'floor' : 'full'

/** Whether your plan's style builds a rule (the same build the run spreads the rule from), so Retirement Details draws
 *  its rule chart and Probability reads the rule. */
const buildsRule = (answer: Resolved): boolean => spendingRuleBuildForRun(answer.draft)?.kind === 'rule'

/** Why your plan's style was not worked out, or null where it was. Null too for a run the engine turned down: that one has no count with
 *  the style or without it, and Probability gives no reason beside it. */
function unreadCause(answer: Resolved): UnreadCause | null {
  const r = hostReadingFor(answer)
  return r.kind === 'entered' && r.why === 'unread' && readingCount(r.entered) !== null ? r.cause : null
}

/** Where your plan's rule reading is: Probability, and Retirement Details' rule chart where the plan's style builds a rule
 *  (so the pointer never names a chart the menu does not offer). Where the style isn't worked out, it says that instead. */
function planWhere(answer: Resolved, rule: string): string {
  const cause = unreadCause(answer)
  return cause !== null ? slots.ruleScopeUnreadWhere(rule, cause !== 'failed') : slots.ruleScopePlanWhere(rule, buildsRule(answer))
}

/** The pointer after R23's reason (U10's small read, O-W5): your plan's reading on Retirement → Analysis, carrying the
 *  rule's costs only where they are read there. All retired: where the style builds a rule AND the headline run read it
 *  (`ruleSummary` 'read'; a pass that failed, KTD6, reads none, and Probability and Retirement Details say it isn't worked
 *  out: U11 round 1, D5). Still working: wherever the answer is read with the style, whose facts Probability reads at that
 *  answer's stop year, its date or with none the window's last year. Elsewhere (the style not worked out, or the essentials'
 *  own date, which gives the facts no stop year) the plain pointer. */
function planPlace(answer: Resolved): RuleScopePlace {
  const details = buildsRule(answer)
  const read = answer.kind === 'date' ? hostReadingFor(answer).kind === 'working' : headlineExtras(answer.result).rule?.kind === 'read'
  return { kind: 'reading', details, costs: details && read }
}

/** A page that draws your plan's own run (Cash Flows on your plan, Social Security with every benefit started, Health Care, Tax → Calibration). `why`
 *  `'table'` on Cash Flows' year table and Maps (`slots.ruleScopePlan`: R23's reason for counts and readings is not the
 *  plan's reason for a table; U10's second read, C-W7 fork (b)). After R23's reason, its one pointer carries the costs
 *  (`slots.ruleScopeCostsWhere`). Where a line above it on the page already says the real reason, the page takes
 *  {@link planRuleScopeAlone} instead; a page that reads the style with the answer takes {@link enteredRuleScope}. */
export function planRuleScope(answer: ModelAnswer, why: boolean | 'table' = true): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  return slots.ruleScopePlan(rule, why === true && unreadCause(a) === null ? slots.ruleScopeCostsWhere(rule, planPlace(a)) : planWhere(a, rule), why, false, answerTrack(a))
}

/** The same page's line where the page's own line above it already says the real reason no figure reads the style:
 *  the scope alone, nothing after it (`slots.ruleScopePlanAlone`):
 *  Blueprint → Goals, whose date line says the date with the style isn't worked out or that the style has none, wherever
 *  it prints this line. `dateAlone`: the page prints the answer's date line and no run's figure (Goals), and that line
 *  reads the spending as entered on either track. Social Security's Comparison, which reads no style in any state, prints it
 *  where Summary reads none either; its Every age prints it in sight at his window, over its own reason in a closed row.
 *  Null with no style. */
export function planRuleScopeAlone(answer: ModelAnswer, dateAlone = false): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  return slots.ruleScopePlanAlone(rule, dateAlone ? 'full' : answerTrack(a))
}

/** The line on a page that reads the style wherever your plan's answer does (Stress Test, Snapshot, the plan on paper, Social
 *  Security, and Health Care while someone works), where this answer reads none. {@link planRuleScope}'s reason, that a count with a style
 *  needs its costs beside it, is false there: those pages give the costs. So the line says why this answer reads none: the
 *  style wasn't worked out, in its cause's own words, or only the essentials have a date. The tax pages never read a
 *  style, so their reason stays {@link planRuleScope}'s. */
export function enteredRuleScope(answer: ModelAnswer): string | null {
  const alone = planRuleScopeAlone(answer)
  const reading = hostReadingFor(answer)
  if (alone === null || reading.kind !== 'entered') return alone
  const rule = styleName(reading.style)
  // The cause's last sentence is about the ring Probability prints it under.
  const why = reading.why === 'essentials' ? slots.ruleScopeOnlyEssentialsDated(rule, lastYearTried(reading.draft.startCalendarYear, reading.windowYears)) : unreadSentences(reading.cause, rule, copy.probabilityRuleSelfPlan).slice(0, -1).join(' ')
  return `${alone} ${why}`
}

/** Social Security's lines, tab by tab. Where the answer reads the style so do Summary's odds, and every tab says its own scope.
 *  With none read, Summary says why ({@link enteredRuleScope}). Three read none in any state, so an unread answer is never
 *  their reason: Comparison draws the steady market, and says its scope alone; Every age tries the ages without the style, and
 *  says why; a page with every benefit started keeps {@link planRuleScope}'s. */
export function claimsRuleScopes(answer: ModelAnswer, track: SpendTrack): {
  readonly settled: string | null
  readonly comparison: string | null
  readonly summary: string | null
  readonly ages: { readonly line: string; readonly alone: string; readonly why: string } | null
} {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return { settled: null, comparison: null, summary: null, ages: null }
  const { kind } = hostReadingFor(a)
  const read = kind === 'retired' || kind === 'working'
  const here = slots.claimsHereWithout(rule, track)
  const alone = read ? here : slots.ruleScopePlanAlone(rule, answerTrack(a))
  const why = slots.claimsSearchWhyWithout(rule)
  const own = `${here} ${slots.claimsHereWhere(rule)}`
  return { settled: planRuleScope(a), comparison: read ? own : alone, summary: read ? own : enteredRuleScope(a), ages: { line: `${alone} ${why}`, alone, why } }
}

/** Snapshot's ring card, for the whole page. All retired the ring above it reads the style, so the line speaks of every
 *  other figure, and where the composer owes no price it says where what the style does is read. While someone works and
 *  the answer reads the style, the dials read it too, and the fan names itself, so there is no line (S13). With the style
 *  not worked out the ring is as entered too, under the reason, so the line gives no second one. Still working on the
 *  essentials' own date, that reason ({@link enteredRuleScope}). No clock is read: the date's kind and
 *  whether a price is owed are the same on any. */
export function snapshotRuleScope(answer: ModelAnswer): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  const reading = hostReadingFor(a)
  if (reading.kind === 'working') return null
  // The composer's own decision of whether a price stands with the ring's count. Its `today` arm is a run the engine turned
  // down, or a search that found no dates (an input failure, a cancel).
  const words = headlineWords(reading, { host: { kind: 'snapshot' }, planClockYears: 0 }, {})
  if (words.kind === 'ruled') {
    return slots.ruleScopeSnapshot(rule, words.price === null && words.ring.price === null ? 'unpriced' : 'priced')
  }
  if (a.kind !== 'date') return words.kind === 'today' ? planRuleScope(a) : slots.ruleScopeSnapshot(rule, 'unread')
  const unread = reading.kind === 'entered' && reading.why === 'unread'
  if (unread && answerTrack(a) === 'full') return slots.ruleScopeSnapshot(rule, 'unread')
  if (reading.kind === 'entered' && !unread) return enteredRuleScope(a)
  // Left: a style not worked out on a plan dated on the essentials alone; else no reading.
  const place: RuleScopePlace = unread ? { kind: 'date' } : { kind: 'reading', details: buildsRule(a), costs: false }
  return slots.ruleScopePlan(rule, slots.ruleScopeCostsWhere(rule, place), !unread, false, answerTrack(a))
}

/** The solver's pages (Tax Strategies' tabs): every strategy ranked and drawn on your plan with spending as entered. `beside`:
 *  the Strategies tab with the Winner card's table, whose counts are read with the style. */
export function strategiesRuleScope(answer: ModelAnswer, beside = false): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  return a === null || rule === null ? null : slots.ruleScopeStrategies(rule, planWhere(a, rule), beside)
}

/** What Cash Flows draws: your plan, the picked run (a what-if, the working one or a kept one, or Recommended), or your
 *  plan beside the what-if open on Analysis. */
export type CashFlowsRuleRun =
  | { readonly kind: 'plan' }
  | { readonly kind: 'what-if'; readonly bundle: readonly WhatIfLeverV6[] }
  | { readonly kind: 'recommended'; readonly bundle: readonly WhatIfLeverV6[] }
  | {
      readonly kind: 'paired'
      readonly bundle: readonly WhatIfLeverV6[]
      /** The what-if's name inside a sentence. */
      readonly whatIfName: string
      /** KTD16: the what-if differs from your plan only in its spending style (the two tables are identical). */
      readonly styleOnly: boolean
      /** The left side is Recommended (the solver's pick, whose ranking leaves the rule out, KTD10). */
      readonly recommended: boolean
    }

/** Cash Flows' line for the run it draws, Maps included: the rule ITS copy holds, never your plan's by default. The page
 *  pins the main answer over its figures, so a line that speaks of every figure leaves that answer out wherever it reads
 *  anything else: your plan's where the answer reads the style (S23), a what-if's and Recommended's always. `file`: the form
 *  that closes the downloaded file, which has no answer pinned over it and keeps the plain opening. A side's reading with
 *  its style is its ring on Probability, on either route (S21), except where every ring is read on the essentials without
 *  one (S20). */
export function cashFlowsRuleScope(answer: ModelAnswer, run: CashFlowsRuleRun, file = false): string | null {
  const a = resolved(answer)
  if (a === null) return null
  const planStyle: SpendingStyleKind | undefined = a.draft.spendingStyle?.style
  const ring = ringsReadStyles(a)
  if (run.kind === 'plan') {
    const planRule = planRuleName(a.draft)
    const { kind } = hostReadingFor(a)
    return planRule !== null && (kind === 'retired' || kind === 'working') ? slots.ruleScopePlan(planRule, slots.ruleScopeSpendingWhere(planRule), 'table', !file, answerTrack(a)) : planRuleScope(a, 'table')
  }
  const own = styleOfBundle(run.bundle, planStyle)
  if (run.kind === 'what-if') return own === undefined ? null : slots.ruleScopeWhatIf(styleName(own), ring, file, answerTrack(a))
  if (run.kind === 'recommended') return own === undefined ? null : slots.ruleScopeRecommended(styleName(own), file)
  // The pair: both tables drawn without a rule, where either side holds a style. On the plan's own track, but where the
  // answer reads the style and the what-if holds a stop-year lever, both sides stop at the lever's year and the year your
  // plan's rings read, on the headline's own spending, the full budget (`copyBasesFor`, `headlineSideFor`).
  if (planStyle === undefined && own === undefined) return null
  const lever = run.bundle.some((l) => l.kind === 'stop-year') && hostReadingFor(a).kind === 'working'
  const track: SpendTrack = lever ? 'full' : answerTrack(a)
  const rule = planStyle === undefined ? styleName(own!) : own === undefined || own === planStyle ? styleName(planStyle) : null
  // Where the readings are: each side that holds a rule is read with it by its ring on Probability (your plan's on the right,
  // the what-if's or Recommended's on the left once open there), and where only one does, that ring is named by whose it is.
  // Where every ring is read on the essentials without a style, no ring: your plan's reading with its style is where the
  // other pages say it is.
  const where = ring
    ? slots.ruleScopePairedWhere(rule === null || (planStyle !== undefined && own !== undefined) ? null : { rule, side: planStyle !== undefined ? copy.probabilityRuleSelfPlan : run.whatIfName })
    : planStyle !== undefined
      ? planWhere(a, styleName(planStyle))
      : ''
  return slots.ruleScopePaired(run.whatIfName, rule, run.styleOnly, where, run.recommended, track)
}
