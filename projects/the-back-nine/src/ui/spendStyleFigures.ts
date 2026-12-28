/**
 * src/ui/spendStyleFigures.ts: the spending style's figures in the household's own terms, worked out from the draft (or
 * the Living drawer's staged form) with no run, for the drawer and Settings → Methodology alike (U10's second read, A-W1
 * fork (a), A-H6, A-W7), so the two hosts can never part. Every figure is the engine's own arithmetic, named where it is
 * used:
 *  - a budget whose lines do not vary by year (`isRampedBudget` false, every line with a dollar figure): its lines, its
 *    essential lines and its extras. In `cashTermsForYear` (`src/engine/simulate.ts`) the rule's living spending `L` is
 *    the year's spending less the held medical, which under such a budget is the lines' total in every year while
 *    everyone is living, and the cuttable dollars `X` are its extras, so the floor `L − X` is its essential lines;
 *  - Guardrails' trigger as a distance from the steady market while the spending share stands at 100%, and since U10's
 *    small read (L-H4) how each trigger box reads by where the rule starts (`triggerReadingOf`: a typed start scales both
 *    share lines by typed ÷ own, so the box's own multiple never prints there);
 *  - what the first year's check does at a typed starting share.
 */
import type { BudgetLineItem } from '@shared/model'
import { isRampedBudget, isSurvivorSticky } from '@budget/budgetModel'
import { formatMoney, formatPercent } from '@intake/moneyFormat'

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

/** How far from the steady market's savings a move needs them while the spending share stands at 100%: `more` than the
 *  percent `behind` it, or `less` than the percent `ahead` of it (a typed start can put the line on the other side). */
export interface TriggerGap {
  readonly percent: string
  readonly about: boolean
  readonly more: boolean
  readonly side: 'behind' | 'ahead'
}

/** A distance in percent as the words print it: whole, `about` where rounding moved it; under half a percent, to the
 *  tenth (never "0"). */
function gapPercent(v: number): { readonly percent: string; readonly about: boolean } {
  const whole = Math.round(v)
  if (whole >= 1) return { percent: String(whole), about: Math.abs(v - whole) > 1e-9 }
  const tenth = Math.max(0.1, Math.round(v * 10) / 10)
  return { percent: String(tenth), about: Math.abs(v - tenth) > 1e-9 }
}

/** The savings, over the steady market's, at which a share line of `line` times the savings share is crossed while the
 *  spending share stands at 100% (`x = 1 ÷ (savings ÷ steady)` against the line), as a gap: a cut is due UNDER it, a
 *  raise OVER it (`guardrailsDue`, both strict). */
function gapAt(kind: 'cut' | 'raise', line: number): TriggerGap {
  const r = 1 / line
  const ahead = kind === 'cut' ? r > 1 : r >= 1
  const p = gapPercent(Math.abs(r - 1) * 100)
  return { ...p, more: kind === 'cut' ? !ahead : ahead, side: ahead ? 'ahead' : 'behind' }
}

/** Guardrails' trigger in the household's terms while the spending share stands at 100% and the start is worked out
 *  (`guardrailsDue`: `x = m × steady ÷ savings ÷ scale`, the scale 1, `m` 1). A cut is due at `x` over `1 + trigger`, so
 *  at savings under `1 ÷ (1 + trigger)` of the steady market's, more than `1 − 1 ÷ (1 + trigger)` behind it; a raise at
 *  `x` under `1 − trigger`, so at savings over `1 ÷ (1 − trigger)` of it, more than `1 ÷ (1 − trigger) − 1` ahead. A whole
 *  percent, `about` where rounding moved it. Null for a blank or impossible trigger. */
export function triggerGap(kind: 'cut' | 'raise', trigger: number): TriggerGap | null {
  if (!Number.isFinite(trigger) || trigger <= 0 || (kind === 'raise' && trigger >= 1)) return null
  return gapAt(kind, kind === 'cut' ? 1 + trigger : 1 - trigger)
}

/**
 * How a trigger box's line reads (U10's small read, L-H4), by where the rule starts:
 *  - `calculated`: the start worked out, so the scale is 1 and the box's own multiple holds (`triggerGap`). Also a typed
 *    start on a plan whose first year draws nothing: there the settle keeps the scale at 1 and the typed share is the
 *    raise's level line only.
 *  - `typed`: a typed share on a plan already retired, its own share known. The settle's anchor sets the scale to
 *    typed ÷ own (`settleRuleYear`), the same figure in every future there (each opens this year on the same savings and
 *    draws the same first year; measured on `budgetguardrails`, the builder's report; NOT on a plan with a long-term care
 *    cost, where a future charged care in its first year draws more: `CARE_STEADY_FIGURES`, copy.ts), so the test reads the spending
 *    share against `(1 ± trigger) × typed ÷ own` times the savings share. `times` that multiple to two decimals, `same`
 *    where it prints as the box's own. `aged`: the plan's first year once the calendar has passed it, for the words.
 *  - `moves`: a typed share whose scale no figure here can give: on a plan still working (each future's own first-year
 *    share sets its own), before the plan's own share is known, or with the box blank. Words only, no figure.
 *    `oneTime`: this year holds a cost the starting share leaves out, so the Living drawer's words say the draw is counted without it
 *    (Settings' start line says it for its row).
 * Null for a blank or impossible trigger (the box then prints no line).
 */
export type TriggerReading =
  | { readonly kind: 'calculated'; readonly gap: TriggerGap }
  | { readonly kind: 'typed'; readonly start: string; readonly now: string; readonly times: string; readonly about: boolean; readonly same: boolean; readonly gap: TriggerGap; readonly aged?: number }
  | { readonly kind: 'moves'; readonly start: string | null; readonly working: boolean; readonly oneTime?: true }

/** A multiple to two decimals, trailing zeros dropped (1.43, 0.95, 1.2). */
const times2 = (n: number): string => String(Math.round(n * 100) / 100)

export function triggerReadingOf(
  kind: 'cut' | 'raise',
  trigger: number,
  start: 'calculated' | number,
  own: number | undefined,
  working: boolean,
  oneTime = false,
  aged?: number,
): TriggerReading | null {
  if (!Number.isFinite(trigger) || trigger < 0 || (kind === 'raise' && trigger >= 1)) return null
  // The box's own reading (none at a trigger of 0, where the line sits on the steady market itself).
  const calc = triggerGap(kind, trigger)
  const calculated = calc === null ? null : ({ kind: 'calculated', gap: calc } as const)
  if (start === 'calculated') return calculated
  if (!(Number.isFinite(start) && start > 0)) return { kind: 'moves', start: null, working, ...(oneTime && !working ? { oneTime: true as const } : {}) }
  if (working || own === undefined || !Number.isFinite(own)) return { kind: 'moves', start: formatPercent(start), working, ...(oneTime && !working ? { oneTime: true as const } : {}) }
  if (!(own > 0)) return calculated
  const base = kind === 'cut' ? 1 + trigger : 1 - trigger
  const line = (base * start) / own
  const t = times2(line)
  return {
    kind: 'typed',
    start: formatPercent(start),
    now: (own * 100).toFixed(1),
    times: t,
    about: Math.abs(line - Number(t)) > 1e-9,
    same: t === times2(base),
    gap: gapAt(kind, line),
    ...(aged !== undefined ? { aged } : {}),
  }
}

/** A share in percent with at most two decimals, trailing zeros dropped ("3.5", "5.25"). */
const pct = (fraction: number): string => String(Math.round(fraction * 10_000) / 100)

/** What the first year's check does at a typed starting share (A-H6). With a typed start the settle's anchor sets the
 *  scale to `typed ÷ own` (`settleRuleYear`), and `m` and the steady savings stand at 1 and the opening savings, so the
 *  first check reads `x = own ÷ typed`: a cut is due where `x > 1 + cutTrigger`, so at a typed share under
 *  `own ÷ (1 + cutTrigger)`; a raise where `x < 1 − raiseTrigger` and this year's share is under the level line
 *  `(1 − raiseTrigger) × typed` (`guardrailsDue`, both strict), so at one over `own ÷ (1 − raiseTrigger)`. Null where
 *  `own` is unknown or 0 (the typed share is then the level line only) or a figure is blank. `open` (U11 round 2, S2):
 *  which moves can come in that first year (a size above 0 and the first person under that move's age); a closed
 *  move's share is null and `move` never names it. */
export function firstCheckOf(
  own: number | undefined,
  typed: number,
  cutTrigger: number,
  raiseTrigger: number,
  open: { readonly cut: boolean; readonly raise: boolean } = { cut: true, raise: true },
): { readonly cutBelow: string | null; readonly raiseAbove: string | null; readonly move: 'none' | 'cut' | 'raise' } | null {
  if (own === undefined || !(own > 0) || ![typed, cutTrigger, raiseTrigger].every(Number.isFinite) || !(typed > 0) || raiseTrigger >= 1) return null
  const cutBelow = own / (1 + cutTrigger)
  const raiseAbove = own / (1 - raiseTrigger)
  const x = own / typed
  const move = open.cut && x > 1 + cutTrigger ? 'cut' : open.raise && x < 1 - raiseTrigger && own < (1 - raiseTrigger) * typed ? 'raise' : 'none'
  return { cutBelow: open.cut ? pct(cutBelow) : null, raiseAbove: open.raise ? pct(raiseAbove) : null, move }
}
