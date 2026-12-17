/**
 * src/ui/ruleScope.ts: the line on every page whose figures stay on spending as entered while the plan holds a spending
 * style (R23, gap 9's U9). The solver and every table lane run without the style (KTD10), and so do the counts of Stress
 * Test, Social Security and the rest. Each page's host asks here for the one line that names the style, says the page's
 * figures are without it, and says where to read it. On a plan dated only on the essentials those figures count the
 * essentials alone, and the line says only that they are without the style ({@link answerTrack}).
 *
 * The main answer itself READS the style (`headlineWords.ts`): Snapshot's ring and the answer pinned over Cash Flows. So on
 * those two pages the line first leaves that answer out ("Every other figure", "Apart from the answer pinned at the top"),
 * and no line here repeats its count or its date. Where the answer stays as entered (the style not worked out, or the only
 * date the essentials' own), so does the line.
 *
 * A plan, run or pair that holds no style gets null, and its page prints nothing new.
 */
import { spendingRuleBuildForRun } from '@intake/intakeMap'
import type { ModelAnswer } from '@store/memoryModel'
import type { SpendingStyleKind, WhatIfLeverV6 } from '@shared/model'
import { copy, slots, type RuleScopePlace, type SpendTrack } from './copy'
import { headlineWords } from './headlineWords'
import { planRuleDateKind } from './screens/retirement/probabilityView'
import { planRuleName, styleName, styleOfBundle } from './spendingStyleName'
import { headlineExtras, hostReadingFor } from './workbench/whatIfRun'

type Resolved = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
const resolved = (answer: ModelAnswer): Resolved | null => (answer.kind === 'headline' || answer.kind === 'date' ? answer : null)

/** The track the answer's runs are on once work stops (`buildTableBase`'s own reading of the band): the essentials alone
 *  where the plan's only date is the essentials' one, else the spending as entered. */
const answerTrack = (answer: Resolved): SpendTrack =>
  answer.kind === 'date' && answer.outcome.kind === 'dates' && answer.outcome.band?.track === 'floor' ? 'floor' : 'full'

/** Whether your plan's style builds a rule (the same build the run spreads the rule from), so Retirement Details draws
 *  its rule chart and Probability reads the rule. */
const buildsRule = (answer: Resolved): boolean => spendingRuleBuildForRun(answer.draft)?.kind === 'rule'

/** Where your plan's rule reading is: Probability, and Retirement Details' rule chart where the plan's style builds a rule
 *  (so the pointer never names a chart the menu does not offer). */
function planWhere(answer: Resolved, rule: string): string {
  return slots.ruleScopePlanWhere(rule, buildsRule(answer))
}

/** The pointer after R23's reason (U10's small read, O-W5): your plan's reading on Retirement → Analysis, carrying the
 *  rule's costs only where they are read there. All retired: where the style builds a rule AND the headline run read it
 *  (`ruleSummary` 'read'; a pass that failed, KTD6, reads none, and Probability and Retirement Details say it isn't worked
 *  out: U11 round 1, D5). Still working: where Probability's facts block reads them too, a found or later rule date (a
 *  date missing or not worked out reads no facts: `ruleDateFactsGroup`). Elsewhere the plain pointer, the words the date
 *  route already prints for a rule date not worked out. */
function planPlace(answer: Resolved): RuleScopePlace {
  const details = buildsRule(answer)
  const kind = answer.kind === 'date' ? planRuleDateKind(answer) : null
  const read = answer.kind === 'date' ? kind === 'date' || kind === 'later' : headlineExtras(answer.result).rule?.kind === 'read'
  return { kind: 'reading', details, costs: details && read }
}

/** A page that draws your plan's own run (Cash Flows on your plan, Social Security, Stress Test, Health Care, Tax →
 *  Calibration, Blueprint → Goals). `why` `'table'` on Cash Flows' year table and Maps (`slots.ruleScopePlan`: R23's
 *  reason for counts and readings is not the plan's reason for a table; U10's second read, C-W7 fork (b)). After R23's
 *  reason, its one pointer carries the costs (`slots.ruleScopeCostsWhere`). `dateAlone`: the page prints the answer's date
 *  line and no run's figure (Blueprint → Goals), and that line reads the spending as entered on either track. */
export function planRuleScope(answer: ModelAnswer, why: boolean | 'table' = true, dateAlone = false): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  return slots.ruleScopePlan(rule, why === true ? slots.ruleScopeCostsWhere(rule, planPlace(a)) : planWhere(a, rule), why, false, dateAlone ? 'full' : answerTrack(a))
}

/** Snapshot's ring card, for the whole page. The ring above it reads the style, so the line speaks of every other figure,
 *  and where the composer owes no price it says where what the style does is read, if any page reads it: with no date with
 *  the style, Probability's four facts have no stop year to be read at. With the style not worked out the ring is as entered
 *  too, under the reason, so the line gives no second one. Still working on the essentials' own date, the date said exactly
 *  as the Analysis tabs say it, at Probability. No clock is read: the date's kind and whether a price is owed are the same
 *  on any. */
export function snapshotRuleScope(answer: ModelAnswer): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  const reading = hostReadingFor(a)
  // The composer's own decision of whether a price stands with the ring's count. Its `today` arm is a run the engine turned
  // down, or a search that found no dates (an input failure, a cancel).
  const words = headlineWords(reading, { host: { kind: 'snapshot' }, planClockYears: 0 }, {})
  if (words.kind === 'ruled') {
    const factless = reading.kind === 'working' && !reading.stop.found
    return slots.ruleScopeSnapshot(rule, words.price === null && words.ring.price === null && !factless ? 'unpriced' : 'priced')
  }
  if (a.kind !== 'date') return words.kind === 'today' ? planRuleScope(a) : slots.ruleScopeSnapshot(rule, 'unread')
  const unread = reading.kind === 'entered' && reading.why === 'unread'
  if (unread && answerTrack(a) === 'full') return slots.ruleScopeSnapshot(rule, 'unread')
  const kind = planRuleDateKind(a)
  const place: RuleScopePlace = kind !== null ? { kind: 'date', date: kind } : { kind: 'reading', details: buildsRule(a), costs: false }
  return slots.ruleScopePlan(rule, slots.ruleScopeCostsWhere(rule, place), !unread, false, answerTrack(a))
}

/** The solver's pages (Tax Strategies' tabs): every strategy ranked and drawn on your plan with spending as entered. */
export function strategiesRuleScope(answer: ModelAnswer): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  return a === null || rule === null ? null : slots.ruleScopeStrategies(rule, planWhere(a, rule))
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
 *  that closes the downloaded file, which has no answer pinned over it and keeps the plain opening. */
export function cashFlowsRuleScope(answer: ModelAnswer, run: CashFlowsRuleRun, file = false): string | null {
  const a = resolved(answer)
  if (a === null) return null
  const planStyle: SpendingStyleKind | undefined = a.draft.spendingStyle?.style
  const retired = a.kind === 'headline'
  if (run.kind === 'plan') {
    const planRule = planRuleName(a.draft)
    const { kind } = hostReadingFor(a)
    return planRule !== null && (kind === 'retired' || kind === 'working') ? slots.ruleScopePlan(planRule, slots.ruleScopeSpendingWhere(planRule), 'table', !file, answerTrack(a)) : planRuleScope(a, 'table')
  }
  const own = styleOfBundle(run.bundle, planStyle)
  if (run.kind === 'what-if') return own === undefined ? null : slots.ruleScopeWhatIf(styleName(own), retired, planStyle !== undefined, file, answerTrack(a))
  if (run.kind === 'recommended') return own === undefined ? null : slots.ruleScopeRecommended(styleName(own), file)
  // The pair: both tables drawn without a rule, on the plan's own track, where either side holds a style.
  if (planStyle === undefined && own === undefined) return null
  const rule = planStyle === undefined ? styleName(own!) : own === undefined || own === planStyle ? styleName(planStyle) : null
  // Where the readings are. All retired: each side that holds a rule is read with it by its ring on Probability (your plan's
  // on the right, the what-if's or Recommended's on the left once open there), and where only one does, that ring is named
  // by whose it is. Still working: your plan's date with it, then that a what-if's rule has no reading, or on a plan with no
  // style, that no what-if is read with one (U11 round 1, D3). Probability's rings do read one, so those two are owed new words.
  const where = retired
    ? slots.ruleScopePairedWhere(rule === null || (planStyle !== undefined && own !== undefined) ? null : { rule, side: planStyle !== undefined ? copy.probabilityRuleSelfPlan : run.whatIfName })
    : [...(planStyle !== undefined ? [planWhere(a, styleName(planStyle))] : []), ...(own !== undefined ? [planStyle !== undefined ? copy.ruleScopeWorkingWhatIf : copy.ruleScopeWorkingNoStyle] : [])].join(' ')
  return slots.ruleScopePaired(run.whatIfName, rule, run.styleOnly, where, run.recommended, answerTrack(a))
}
