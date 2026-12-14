/**
 * src/ui/spendStyleFigures.ts: the spending style's figures in the household's own terms, worked out from the draft (or
 * the Living drawer's staged form) with no run, for the drawer and Settings → Methodology alike (U10's second read, A-W1
 * fork (a), A-H6, A-W7), so the two hosts can never part. Every figure is the engine's own arithmetic, named where it is
 * used:
 *  - a budget whose lines do not vary by year (`isRampedBudget` false, every line with a dollar figure): its lines, its
 *    essential lines and its extras. In `cashTermsForYear` (`src/engine/simulate.ts`) the rule's living spending `L` is
 *    the year's spending less the held medical, which under such a budget is the lines' total in every year while
 *    everyone is living, and the cuttable dollars `X` are its extras, so the floor `L − X` is its essential lines;
 *  - Guardrails' trigger as a distance from the steady market while the spending share stands at 100%;
 *  - what the first year's check does at a typed starting share.
 */
import type { BudgetLineItem } from '@shared/model'
import { isRampedBudget, isSurvivorSticky } from '@budget/budgetModel'
import { formatMoney } from '@intake/moneyFormat'

/** A budget's yearly figures where its lines do not vary by year: the lines' total, the essential lines and the extras. */
export interface LevelBudget {
  readonly lines: number
  readonly essentials: number
  readonly extras: number
}

/** The level budget's figures, or null where any line starts late, ends, repeats or has its own rate (its figures then
 *  move by year, so no one figure is true), or any line has no dollar figure yet (a blank box in the drawer). */
export function levelBudgetOf(items: readonly BudgetLineItem[] | undefined): LevelBudget | null {
  if (items === undefined || items.length === 0 || isRampedBudget(items)) return null
  if (!items.every((it) => Number.isFinite(it.annualAmountReal) && it.annualAmountReal >= 0)) return null
  const lines = items.reduce((s, it) => s + it.annualAmountReal, 0)
  if (!(lines > 0)) return null
  const essentials = items.reduce((s, it) => (it.tier === 'essentials' ? s + it.annualAmountReal : s), 0)
  return { lines, essentials, extras: lines - essentials }
}

/** Some essential line steps down once one of a couple is on their own: a survivor share under 100% and an essential
 *  line outside the survivor-sticky categories (`cashTermsForYear`: `sticky + r × scalableEssentials`). */
export function essentialsStepDown(items: readonly BudgetLineItem[] | undefined, survivorShare: number | undefined): boolean {
  return survivorShare !== undefined && survivorShare < 1 && (items ?? []).some((it) => it.tier === 'essentials' && !isSurvivorSticky(it))
}

/** A dollar figure as whole dollars, and whether it was whole already (to the cent): A-W7 fork (a), "about" only where
 *  rounding moved it. */
export function wholeDollars(v: number): { readonly text: string; readonly exact: boolean } {
  const r = Math.round(v)
  return { text: formatMoney(r), exact: Math.abs(v - r) < 0.005 }
}

/** Guardrails' trigger in the household's terms while the spending share stands at 100% and the start is worked out
 *  (`guardrailsDue`: `x = m × steady ÷ savings ÷ scale`, the scale 1, `m` 1). A cut is due at `x` over `1 + trigger`, so
 *  at savings under `1 ÷ (1 + trigger)` of the steady market's, more than `1 − 1 ÷ (1 + trigger)` behind it; a raise at
 *  `x` under `1 − trigger`, so at savings over `1 ÷ (1 − trigger)` of it, more than `1 ÷ (1 − trigger) − 1` ahead. A whole
 *  percent, `about` where rounding moved it. Null for a blank or impossible trigger. */
export function triggerGap(kind: 'cut' | 'raise', trigger: number): { readonly percent: string; readonly about: boolean } | null {
  if (!Number.isFinite(trigger) || trigger <= 0 || (kind === 'raise' && trigger >= 1)) return null
  const v = (kind === 'cut' ? 1 - 1 / (1 + trigger) : 1 / (1 - trigger) - 1) * 100
  const r = Math.round(v)
  return { percent: String(r), about: Math.abs(v - r) > 1e-9 }
}

/** A share in percent with at most two decimals, trailing zeros dropped ("3.5", "5.25"). */
const pct = (fraction: number): string => String(Math.round(fraction * 10_000) / 100)

/** What the first year's check does at a typed starting share (A-H6). With a typed start the settle's anchor sets the
 *  scale to `typed ÷ own` (`settleRuleYear`), and `m` and the steady savings stand at 1 and the opening savings, so the
 *  first check reads `x = own ÷ typed`: a cut is due where `x > 1 + cutTrigger`, so at a typed share under
 *  `own ÷ (1 + cutTrigger)`; a raise where `x < 1 − raiseTrigger` and this year's share is under the level line
 *  `(1 − raiseTrigger) × typed` (`guardrailsDue`, both strict), so at one over `own ÷ (1 − raiseTrigger)`. Null where
 *  `own` is unknown or 0 (the typed share is then the level line only) or a figure is blank. */
export function firstCheckOf(
  own: number | undefined,
  typed: number,
  cutTrigger: number,
  raiseTrigger: number,
): { readonly cutBelow: string; readonly raiseAbove: string; readonly move: 'none' | 'cut' | 'raise' } | null {
  if (own === undefined || !(own > 0) || ![typed, cutTrigger, raiseTrigger].every(Number.isFinite) || !(typed > 0) || raiseTrigger >= 1) return null
  const cutBelow = own / (1 + cutTrigger)
  const raiseAbove = own / (1 - raiseTrigger)
  const x = own / typed
  const move = x > 1 + cutTrigger ? 'cut' : x < 1 - raiseTrigger && own < (1 - raiseTrigger) * typed ? 'raise' : 'none'
  return { cutBelow: pct(cutBelow), raiseAbove: pct(raiseAbove), move }
}
