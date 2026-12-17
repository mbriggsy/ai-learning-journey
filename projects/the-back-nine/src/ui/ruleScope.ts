/**
 * src/ui/ruleScope.ts: R23's line for every screen that stays on spending as entered (gap 9's U9). The headline, the
 * date, the solver and every table lane run without the spending rule (KTD10); the rule's own reading shows only on
 * Retirement → Analysis → Probability and in Retirement Details' rule chart. Each page's host asks here for the one line
 * that names the rule, says the page's figures are with spending as entered, without it, and says where its reading is. On a
 * plan dated only on the essentials those figures count the essentials alone, and the line says only that they are without
 * the rule ({@link answerTrack}).
 * A plan, run or pair that holds no style gets null, and its page prints nothing new. No line gives the rule's reading,
 * except Snapshot's ring card where the headline's own run reads the rule's count lower: that count and its grade, the
 * shared lead's own (`planRuleLower`; R23 as amended by the lower-count council, 2026-12-16).
 */
import { spendingRuleBuildForRun } from '@intake/intakeMap'
import type { ModelAnswer } from '@store/memoryModel'
import type { SpendingStyleKind, WhatIfLeverV6 } from '@shared/model'
import { copy, slots, type RuleScopePlace, type SpendTrack } from './copy'
import { planRuleDateKind, planRuleLower } from './screens/retirement/probabilityView'
import { planRuleName, styleName, styleOfBundle } from './spendingStyleName'
import { headlineExtras } from './workbench/whatIfRun'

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
 *  reason, its one pointer carries the costs (`slots.ruleScopeCostsWhere`). `pinnedRule`: the page pins the answer's lead and
 *  that lead prints the rule's lower count (Cash Flows alone). `dateAlone`: the page prints the answer's date line and no
 *  run's figure (Blueprint → Goals), and that line reads the spending as entered on either track. */
export function planRuleScope(answer: ModelAnswer, why: boolean | 'table' = true, pinnedRule = false, dateAlone = false): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  return slots.ruleScopePlan(rule, why === true ? slots.ruleScopeCostsWhere(rule, planPlace(a)) : planWhere(a, rule), why, pinnedRule, dateAlone ? 'full' : answerTrack(a))
}

/** Snapshot's ring card, for the whole page: all retired, the rule's count and grade where the headline's own run reads that
 *  count lower; still working, the date said exactly as the Analysis tabs' "where" clause says it, at Probability (its
 *  kind reads no clock, so the line takes none). */
export function snapshotRuleScope(answer: ModelAnswer): string | null {
  const a = resolved(answer)
  const rule = a === null ? null : planRuleName(a.draft)
  if (a === null || rule === null) return null
  if (a.kind === 'date') {
    // The date answer found no dates (an input failure, a cancel): Probability reads no rule date, so no costs either.
    const kind = planRuleDateKind(a)
    const place: RuleScopePlace = kind !== null ? { kind: 'date', date: kind } : { kind: 'reading', details: buildsRule(a), costs: false }
    return slots.ruleScopePlan(rule, slots.ruleScopeCostsWhere(rule, place), true, false, answerTrack(a))
  }
  const lower = planRuleLower(a)
  return lower === null ? slots.ruleScopePlan(rule, slots.ruleScopeCostsWhere(rule, planPlace(a)), true) : slots.ruleScopePlanLower(rule, lower)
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
      /** The left side is Recommended (the solver's pick, never read with a rule, KTD10). */
      readonly recommended: boolean
    }

/** Cash Flows' line for the run it draws: the rule ITS copy holds, never your plan's by default. `file`: the form that
 *  closes the downloaded file, where a form has one (no answer is pinned over a file: the what-if's, U11 round 1, D6; and
 *  your plan's and Recommended's where the pinned lead prints the rule's lower count, which the page's line then leaves
 *  out). */
export function cashFlowsRuleScope(answer: ModelAnswer, run: CashFlowsRuleRun, file = false): string | null {
  const a = resolved(answer)
  if (a === null) return null
  const planStyle: SpendingStyleKind | undefined = a.draft.spendingStyle?.style
  const retired = a.kind === 'headline'
  const pinnedRule = !file && planRuleLower(a) !== null
  if (run.kind === 'plan') return planRuleScope(a, 'table', pinnedRule)
  const own = styleOfBundle(run.bundle, planStyle)
  if (run.kind === 'what-if') return own === undefined ? null : slots.ruleScopeWhatIf(styleName(own), retired, planStyle !== undefined, file, answerTrack(a))
  if (run.kind === 'recommended') return own === undefined ? null : slots.ruleScopeRecommended(styleName(own), planWhere(a, styleName(own)), pinnedRule)
  // The pair: both tables drawn without a rule, on the plan's own track, where either side holds a style.
  if (planStyle === undefined && own === undefined) return null
  const rule = planStyle === undefined ? styleName(own!) : own === undefined || own === planStyle ? styleName(planStyle) : null
  // Where the readings are. All retired: each side that holds a rule shows it under its ring on Probability (your plan's on
  // the right, the what-if's on the left once open there). Still working: only your plan's is read (R12), so a what-if's
  // rule is said to have no reading, and on a plan with no style, that no what-if is read with one (U11 round 1, D3).
  // Recommended beside your plan: only your plan's reading exists, and the line gives Recommended's own reason (KTD10).
  const where = run.recommended
    ? planStyle !== undefined
      ? planWhere(a, styleName(planStyle))
      : ''
    : retired
    ? slots.ruleScopePairedWhere(planStyle !== undefined && own !== undefined ? null : rule)
    : [...(planStyle !== undefined ? [planWhere(a, styleName(planStyle))] : []), ...(own !== undefined ? [planStyle !== undefined ? copy.ruleScopeWorkingWhatIf : copy.ruleScopeWorkingNoStyle] : [])].join(' ')
  return slots.ruleScopePaired(run.whatIfName, rule, run.styleOnly, where, run.recommended, answerTrack(a)).trimEnd()
}
