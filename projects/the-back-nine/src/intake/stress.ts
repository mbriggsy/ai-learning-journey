/*
 * src/intake/stress.ts — Retirement → Stress Test's stresses (Act 6 · RC11; plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11): the ones B9 can run honestly today with no engine work, each an edit to a COPY of the committed plan's draft,
 * run on the what-if runner's one core on the plan's own futures (`src/ui/workbench/stressRun.ts`). Pure: no clock, no
 * store, no write path; a writer never touches the draft it is handed.
 *
 * ONE WRITER PER STRESS, each editing only its own input (the unit's test compares the copy field by field):
 *  - SOCIAL SECURITY pays X% less than the statements say, from the start: every person's statement figure (`pia`, the
 *    benefit at full retirement age) scaled. The trace (RC11, 2026-11-25): `pia` is the ONLY entered input to a benefit.
 *    The engine derives every benefit from it (`socialSecurityBenefit.ts`): the own benefit (claim-age factor on `pia`),
 *    the spousal excess (0.5 of the higher `pia` less the lower), the survivor benefit (§202 off the deceased's `pia`)
 *    and the earnings test's held-back months (`earningsTest.ts`, off the same own and spousal figures), and a person
 *    already claiming has no separate "already receives" figure (it is `pia` and the claim age). The higher earner is
 *    picked by comparing the two `pia`s, which one scale keeps in order. So scaling `pia` scales every one of them.
 *  - OUT-OF-POCKET medical costs run X% higher: the figure (`health.oopMedicalAnnual`) scaled. It sits INSIDE the
 *    spending (the spend question's own words; `compileBudget` injects it into the essentials floor), so the household
 *    pays the rise: under a budget the total re-reconciles to the lines plus the new figure (the plan's own OOP write,
 *    `AssumptionPanel.tsx`'s), with no budget the one spending figure rises by the same dollars, and a working year's
 *    pay-check figure (W, which holds the same medical cost) rises by them too. Nothing else moves.
 *  - THE ACA SUBSIDY RULES switch: the `aca-subsidy` lever's own writer (`withEnhancedSubsidies`, the one write that
 *    lever's arm in `applyBundle` makes, so the same draft), to current law's smaller discount. Offered only where the
 *    engine prices marketplace cover (`healthcarePriced`: a marketplace quote entered and someone under 65 today) AND
 *    the plan counts on the bigger discount coming back: on a plan already on current law the switch is the hopeful
 *    case, never a stress, and a bar that rose under "stress" (or a Combined bar it lifted) would read as false comfort.
 *    The gate reads today's ages, not the years a plan actually buys cover in: a plan whose years before 65 all sit on
 *    an employer plan still draws this bar, where it moves nothing.
 *
 * A stress with nothing to act on is REFUSED BY NAME: no benefit to scale, no out-of-pocket figure to raise, no one under
 * 65 with a marketplace quote, or a plan already on current law.
 *
 * ONE TABLE (the engine-stresses plan's KTD8, docs/plans/features/engine-stresses-build-spec.md): every stress site reads
 * `STRESS_IDS` (the page's order) and the records keyed by it (`STRESS_RANGES` here; the words and colours in
 * `stressView.ts`, typed so a new id fails typecheck until each has its entry), so a new stress is one more entry and its
 * writer, never an edit to the hook, the settings, the tray or the tests that count bars.
 *
 * WHICH CAN READ ABOVE BASELINE (the plan's R9): only Social Security. A smaller benefit is less income, and less income
 * can drop a year under a line where a cost tied to income jumps (current law's marketplace discount ends whole past its
 * limit; Medicare's income surcharge rises in steps), saving more than the benefit lost. Every smooth effect of the cut
 * (tax on the benefit, the discount's slope) saves less than it costs. The other two only add costs or take a discount
 * away: a higher out-of-pocket figure is more spending, drawn from savings as more income, never less; and at every
 * income current law's discount is no larger than the bigger discount it replaces.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import type { ScenarioDraft } from '@store/memoryModel'
import type { WorkingYearCostV3 } from '@shared/model'
import { healthcarePriced } from './intakeMap'
import { withEnhancedSubsidies } from './whatIf'

/** The stresses, in the page's order (after Baseline; Combined last). */
export const STRESS_IDS = ['social-security', 'out-of-pocket', 'subsidy-rules'] as const
export type StressId = (typeof STRESS_IDS)[number]

/** Each sized stress's slider: its bounds, step and the size it starts at, every value a whole number in the slider's own
 *  unit (RC11's two are percents of an input; the pilot's call, RC11). A stress with no entry is a switch, with no size. */
export const STRESS_RANGES = {
  'social-security': { min: 5, max: 50, step: 5, start: 20 },
  'out-of-pocket': { min: 10, max: 200, step: 10, start: 50 },
} as const
export type SizedStressId = keyof typeof STRESS_RANGES
export type SwitchStressId = Exclude<StressId, SizedStressId>
/** The sized stresses, in the page's order. */
export const SIZED_STRESS_IDS: readonly SizedStressId[] = STRESS_IDS.filter((id): id is SizedStressId => id in STRESS_RANGES)

export const isSizedStress = (id: StressId): id is SizedStressId => id in STRESS_RANGES

/** One chosen stress and its size (Social Security pays `size`% less, from the start; out-of-pocket medical costs run
 *  `size`% higher), or a switch (the ACA subsidy rules to current law). */
export type StressChoice = { readonly id: SizedStressId; readonly size: number } | { readonly id: SwitchStressId }

/** Why a stress cannot run on this plan, by name. */
export type StressRefusal =
  | { readonly kind: 'no-benefit' }
  | { readonly kind: 'no-out-of-pocket' }
  | { readonly kind: 'no-marketplace-years' }
  | { readonly kind: 'already-current-law' }
  | { readonly kind: 'size-outside-range'; readonly id: SizedStressId; readonly size: number }

export type StressedDraft = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly refusal: StressRefusal }

/** A dollar figure snapped to the cent (the grain the engine reads a benefit at). */
const cents = (x: number): number => Math.round(x * 100) / 100

const inRange = (id: SizedStressId, size: number): boolean => {
  const r = STRESS_RANGES[id]
  return Number.isInteger(size) && size >= r.min && size <= r.max
}

/** Whether a stress can run on this plan, or why not. */
export function stressOffer(draft: ScenarioDraft, id: StressId): StressRefusal | null {
  if (id === 'social-security') return draft.people.some((p) => (p.pia ?? 0) > 0) ? null : { kind: 'no-benefit' }
  if (id === 'out-of-pocket') return (draft.health.oopMedicalAnnual ?? 0) > 0 ? null : { kind: 'no-out-of-pocket' }
  if (!healthcarePriced(draft)) return { kind: 'no-marketplace-years' }
  return draft.enhancedSubsidies === true ? null : { kind: 'already-current-law' }
}

/** W, the pay check's yearly cost, raised by `dollars` (its own figure, whichever kind it is). */
function raisedW(w: WorkingYearCostV3, dollars: number): WorkingYearCostV3 {
  return w.kind === 'confirmed' ? { ...w, quotedReal: cents(w.quotedReal + dollars) } : { ...w, amountReal: cents(w.amountReal + dollars) }
}

/** One stress written on a copy of `draft`, or its refusal by name. Never writes `draft`. */
export function applyStress(draft: ScenarioDraft, choice: StressChoice): StressedDraft {
  const refusal = stressOffer(draft, choice.id)
  if (refusal !== null) return { ok: false, refusal }
  if (choice.id === 'social-security') {
    if (!inRange(choice.id, choice.size)) return { ok: false, refusal: { kind: 'size-outside-range', id: choice.id, size: choice.size } }
    const keep = (100 - choice.size) / 100
    const people = draft.people.map((p) => (p.pia === undefined ? p : { ...p, pia: cents(p.pia * keep) }))
    return { ok: true, draft: { ...draft, people: people as unknown as ScenarioDraft['people'] } }
  }
  if (choice.id === 'out-of-pocket') {
    if (!inRange(choice.id, choice.size)) return { ok: false, refusal: { kind: 'size-outside-range', id: choice.id, size: choice.size } }
    const was = draft.health.oopMedicalAnnual!
    const now = cents(was * (1 + choice.size / 100))
    const rise = now - was
    const health = { ...draft.health, oopMedicalAnnual: now }
    const spending = budgetGoverns(draft.budget)
      ? budgetYearZeroFullTotal(draft.budget, now)
      : draft.annualSpendingReal === undefined
        ? undefined
        : cents(draft.annualSpendingReal + rise)
    return {
      ok: true,
      draft: {
        ...draft,
        health,
        ...(spending !== undefined ? { annualSpendingReal: spending } : {}),
        ...(draft.workingYearCost !== undefined ? { workingYearCost: raisedW(draft.workingYearCost, rise) } : {}),
      },
    }
  }
  // The lever's shared writer, called directly: `applyBundle` would hand back exactly this draft (its arm never refuses),
  // and it takes the balances' year, a clock this switch never reads.
  return { ok: true, draft: withEnhancedSubsidies(draft, false) }
}

/** Every chosen stress at once (Combined), in the page's order; the first refusal by name. */
export function applyStresses(draft: ScenarioDraft, choices: readonly StressChoice[]): StressedDraft {
  let d = draft
  for (const id of STRESS_IDS) {
    const choice = choices.find((c) => c.id === id)
    if (choice === undefined) continue
    const next = applyStress(d, choice)
    if (!next.ok) return next
    d = next.draft
  }
  return { ok: true, draft: d }
}
