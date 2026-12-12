/**
 * The saved spending style, read for a run (map gap 9, the reacting-spending plan's U5 steps 3 and 4; KTD1, KTD3, KTD13,
 * KTD14, R8, R16): the ONE reader of "is the hold figure answered" ({@link holdFigureAnswered}), the ONE decision of
 * what a plan's style builds ({@link spendingRuleBuild}): no rule, the engine's rule, or a style the run could not build
 * with its reason; and the hold figure's two notes ({@link holdFigureNotes}). `buildParams` (`intakeMap.ts`) spreads the rule from it, and the rule's row (U7) reads the reason
 * from the same call on the same draft (`spendingRuleBuildForRun`), so the two can never disagree (insight 081).
 *
 * A leaf on purpose: it imports no other intake module, so `sanity.ts` and `intakeMap.ts`, which import each other
 * already, can both read it without widening that loop.
 */
import type { OverlayParams, SpendingRule, SpendingStyleKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { budgetGoverns } from '@budget/budgetModel'

/**
 * IS THE HOLD FIGURE ANSWERED? (KTD14, R8; the `budgetOopOwed` pattern, `src/budget/budgetToSpending.ts`.) The hold
 * figure is how much of a no-budget plan's one spending figure has to hold, so no cut takes the spending below it
 * (`CurrentScenario.holdFigureReal`). ABSENT means NOT ANSWERED: never $0 and never the spending figure (insight 178: an
 * input the engine would read as "absent means nothing" is never a silent default). A typed $0 is an answer.
 *
 * The ONE reader of that question (insight 212): no code reads the field as `?? 0` or `?? spending`, and every reader that
 * needs the dollars takes them through this guard, which narrows the field to a number. It never joins
 * `missingRequiredFacts`: a missing hold figure never withholds the plan-as-entered answer (R8). Where the household
 * chooses, the drawer refuses a style without it (U6); everywhere else a style without it builds no rule and says why
 * ({@link spendingRuleBuild}).
 */
export function holdFigureAnswered(holdFigureReal: number | undefined): holdFigureReal is number {
  return holdFigureReal !== undefined
}

/** Why a plan that holds a style builds no rule (R16; the row shows the rule as unread, with this reason, and the
 *  plan-as-entered answer stands). Codes, not words: the row's words are U7's.
 *  - `hold-figure-unanswered`: a plan with no budget whose hold figure is blank (KTD14's copy: a what-if that removed the
 *    budget from a plan with no hold figure; or a saved plan the drawer would not have saved).
 *  - `no-savings`: the run builds no tax overlay (no accounts, no marketplace premium, no income and no one-time money;
 *    `buildOverlay`'s early return), so there are no savings for a rule to act on, and the engine refuses the skip on
 *    such a run by name (its size is the price index's rate for the year, which only the overlay's build year can
 *    give). A refused run would withhold the plan-as-entered answer (R8, R16; the plan's *Minor faults*, U2's review). */
export type SpendingRuleUnbuiltReason = 'hold-figure-unanswered' | 'no-savings'

/** What a plan's saved style builds (KTD1): nothing (no style: "keeps pace with inflation", R3), the engine's rule, or a
 *  style that could not build, with its reason (R16). */
export type SpendingRuleBuild =
  | { readonly kind: 'none' }
  | { readonly kind: 'rule'; readonly rule: SpendingRule }
  | { readonly kind: 'unbuilt'; readonly style: SpendingStyleKind; readonly reason: SpendingRuleUnbuiltReason }

/**
 * The rule a draft's saved style builds, decided once (KTD1, KTD3, KTD14).
 *
 *  - No style: `none`, and the params carry NO `spendingRule` key (R3, R26: presence-keyed; never `undefined`, never a
 *    neutral rule, since the identity recorder digests a present key).
 *  - A style, but the run built no tax overlay: `unbuilt`, `no-savings` (see {@link SpendingRuleUnbuiltReason}).
 *  - A style under a budget: the rule, every saved setting as saved (the engine reads no default, KTD1), and the entered
 *    out-of-pocket medical as `heldMedicalReal`: the same scalar `compileBudget` folds into the budget's fixed part,
 *    which has no field for it (KTD3), so no cut or raise moves it. A hold figure saved beside a budget is IGNORED (the
 *    budget's own essential lines are the figure; KTD11).
 *  - A style with no budget: the rule with the hold figure as `holdFigureReal` when it is answered, yearly real dollars
 *    as saved (the spending figure's own unit, KTD13). Blank: `unbuilt`, `hold-figure-unanswered`, never a rule with
 *    the figure read as $0 or as the spending (insight 178), and never a missing fact (R8).
 *
 * `overlay` is the run's BUILT overlay (`buildOverlay`'s output, `undefined` where it built none), a REQUIRED argument
 * so every caller hands over the producer's own decision rather than re-deriving "has savings" (insights 081, 212).
 * A hold figure saved with no style builds nothing: the field is a fact of the plan, kept for when a style returns.
 */
export function spendingRuleBuild(d: ScenarioDraft, overlay: OverlayParams | undefined): SpendingRuleBuild {
  const style = d.spendingStyle
  if (style === undefined) return { kind: 'none' }
  if (overlay === undefined) return { kind: 'unbuilt', style: style.style, reason: 'no-savings' }
  if (budgetGoverns(d.budget)) {
    const medical = d.health.oopMedicalAnnual
    return { kind: 'rule', rule: { ...style, ...(medical !== undefined ? { heldMedicalReal: medical } : {}) } }
  }
  const hold = d.holdFigureReal
  if (!holdFigureAnswered(hold)) return { kind: 'unbuilt', style: style.style, reason: 'hold-figure-unanswered' }
  return { kind: 'rule', rule: { ...style, holdFigureReal: hold } }
}

/** One note on the hold figure (KTD13): a later edit elsewhere (the Medical drawer, a tray lever, the spending figure)
 *  put the saved hold figure above the spending figure or below the entered out-of-pocket medical. Both figures are
 *  yearly real dollars, the one unit the comparison reads (insight 188). */
export type HoldFigureNote =
  | { readonly kind: 'above-spending'; readonly holdReal: number; readonly spendingReal: number }
  | { readonly kind: 'below-medical'; readonly holdReal: number; readonly medicalReal: number }

/**
 * The hold figure's two notes (KTD13): a NOTE, never a block. Deliberately NOT a `validateDraft` rule (`sanity.ts`):
 * every rule there refuses a Save (a Profile drawer checks the edited draft with all of `allRuleFields` touched), and
 * KTD13 says a later edit that crosses either line is never refused (a legal edit elsewhere must never make a plan
 * unsaveable, KTD11; the engine clamps the figure, KTD3). It follows the budgetless out-of-pocket-above-spending note
 * instead (`oopExceedsBudgetlessSpend`, `steps.ts`): a pure read the surface shows beside the figure, both dollars
 * in-sentence. The Living drawer's own Save refuses both crossings at entry, by the field (U6).
 *
 * It reads only where the run reads the figure: a style chosen, no budget (a hold figure beside a budget is ignored,
 * KTD11) and the figure answered ({@link holdFigureAnswered}). STRICT on both sides, as the medical note is: a hold
 * figure equal to the spending holds all of it, and one equal to the medical holds exactly the medical; a blank
 * spending or medical figure never fires (nothing entered, nothing to contradict).
 */
export function holdFigureNotes(d: ScenarioDraft): readonly HoldFigureNote[] {
  const hold = d.holdFigureReal
  if (d.spendingStyle === undefined || budgetGoverns(d.budget) || !holdFigureAnswered(hold)) return []
  const out: HoldFigureNote[] = []
  const spending = d.annualSpendingReal
  if (spending !== undefined && hold > spending) out.push({ kind: 'above-spending', holdReal: hold, spendingReal: spending })
  const medical = d.health.oopMedicalAnnual
  if (medical !== undefined && hold < medical) out.push({ kind: 'below-medical', holdReal: hold, medicalReal: medical })
  return out
}
