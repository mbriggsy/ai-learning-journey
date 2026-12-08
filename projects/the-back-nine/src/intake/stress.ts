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
 *  - LOWER RETURNS (the engine-stresses plan's U2, R3, KTD2): stocks and bonds each earn X percentage points less on
 *    average every year. RightCapital's words are "reduces variable investment returns by the percentage indicated across
 *    the board"; B9 reads "percentage" as points, as its inflation row's own example does ("higher by 1%"). The draft
 *    holds no market (`buildParams` writes `productionMarket.value` into every run), so this stress is a PARAMS EDIT on
 *    the copy (`editParams`, KTD1): a NEW market with each mean lowered by X, the spreads and the correlation as they
 *    were, and the shared `productionMarket.value` never written. The futures stay the plan's: `buildDraws` reads no
 *    market input, so every future draws the same scores and only their returns fall (R14). The engine derives the log
 *    spread from the simple mean (`toLogMoments`), so a lower mean nudges the log spread up a hair; that is the model's
 *    own transform and stays (on the production market, at every size in the range, a drawn year's stock return comes
 *    out higher under the stress only past a score of about 6, its bond return past about 17: never, in practice).
 *
 * A stress with nothing to act on is REFUSED BY NAME: no benefit to scale, no out-of-pocket figure to raise, no one under
 * 65 with a marketplace quote, or a plan already on current law.
 *
 * ONE TABLE (the engine-stresses plan's KTD8, docs/plans/features/engine-stresses-build-spec.md): every stress site reads
 * `STRESS_IDS` (the page's order) and the records keyed by it (`STRESS_RANGES` here; the words and colours in
 * `stressView.ts`, typed so a new id fails typecheck until each has its entry), so a new stress is one more entry and its
 * writer, never an edit to the hook, the settings, the tray or the tests that count bars.
 *
 * COMBINED'S ORDER IS NOT THE PAGE'S (KTD9): `STRESS_COMPOSITION_ORDER` is the order Combined writes in. The draft writers
 * write the copy's draft (they touch disjoint fields, so their order among themselves never matters); the copy is then
 * built (`copyRunFor`), and only then does each params edit run, in that order, on the built params. The market edits
 * compose lower returns first (it subtracts its points), then higher inflation's form on the result, whatever the page
 * shows first.
 *
 * WHICH CAN READ ABOVE BASELINE (the plan's R9): Social Security and lower returns. A smaller benefit is less income, and
 * less income can drop a year under a line where a cost tied to income jumps (current law's marketplace discount ends
 * whole past its limit; Medicare's income surcharge rises in steps), saving more than the benefit lost. Every smooth
 * effect of the cut (tax on the benefit, the discount's slope) saves less than it costs. Lower returns reaches the same
 * lines another way: smaller savings pay smaller required withdrawals (each is the balance over a divisor) and less
 * investment income (the taxable account's yield is a share of its balance), so a year's income can fall under one of
 * those lines too. The other two only add costs or take a discount away: a higher out-of-pocket figure is more spending,
 * drawn from savings as more income, never less; and at every income current law's discount is no larger than the bigger
 * discount it replaces.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import type { ScenarioDraft } from '@store/memoryModel'
import type { SimulationParams, WorkingYearCostV3 } from '@shared/model'
import { healthcarePriced } from './intakeMap'
import { withEnhancedSubsidies } from './whatIf'

/** The stresses, in the page's order (after Baseline; Combined last). */
export const STRESS_IDS = ['social-security', 'out-of-pocket', 'subsidy-rules', 'lower-returns'] as const
export type StressId = (typeof STRESS_IDS)[number]

/** The order Combined writes its stresses in (KTD9; the module header): every id once. */
export const STRESS_COMPOSITION_ORDER: readonly StressId[] = ['social-security', 'out-of-pocket', 'subsidy-rules', 'lower-returns']

/** Each sized stress's slider: its bounds, step and the size it starts at, every value a whole number in the slider's own
 *  unit (RC11's two are percents of an input; the pilot's call, RC11). A stress with no entry is a switch, with no size.
 *  LOWER RETURNS is in percentage points (the pilot's call, the engine-stresses plan's U2, R10): it starts at 1, the size
 *  RightCapital's inflation row starts at, since its own asset-return start did not survive the screenshots; it tops out
 *  at 3, where a 50/50 mix of the production market (about 3% a year after inflation, `productionMarket`'s docblock)
 *  earns about nothing after inflation for the whole plan. Past that the bar stops being a stress anyone plans against. */
export const STRESS_RANGES = {
  'social-security': { min: 5, max: 50, step: 5, start: 20 },
  'out-of-pocket': { min: 10, max: 200, step: 10, start: 50 },
  'lower-returns': { min: 1, max: 3, step: 1, start: 1 },
} as const
export type SizedStressId = keyof typeof STRESS_RANGES
export type SwitchStressId = Exclude<StressId, SizedStressId>
/** The sized stresses, in the page's order. */
export const SIZED_STRESS_IDS: readonly SizedStressId[] = STRESS_IDS.filter((id): id is SizedStressId => id in STRESS_RANGES)

export const isSizedStress = (id: StressId): id is SizedStressId => id in STRESS_RANGES

/** One chosen stress and its size (Social Security pays `size`% less, from the start; out-of-pocket medical costs run
 *  `size`% higher; stocks and bonds each earn `size` points less every year, on average), or a switch (the ACA subsidy
 *  rules to current law). */
export type StressChoice = { readonly id: SizedStressId; readonly size: number } | { readonly id: SwitchStressId }

/** Why a stress cannot run on this plan, by name. */
export type StressRefusal =
  | { readonly kind: 'no-benefit' }
  | { readonly kind: 'no-out-of-pocket' }
  | { readonly kind: 'no-marketplace-years' }
  | { readonly kind: 'already-current-law' }
  | { readonly kind: 'size-outside-range'; readonly id: SizedStressId; readonly size: number }

/** A params edit: the copy's BUILT params in, a new object out (never a write to the one handed in). */
export type ParamsEdit = (params: SimulationParams) => SimulationParams

/** A stress written on a copy: its draft, and, for a stress the draft can't carry, the edit of the copy's built params
 *  (`DraftCopy.editParams`, KTD1; the runner applies it after the copy's table base), or its refusal by name. */
export type StressedDraft =
  | { readonly ok: true; readonly draft: ScenarioDraft; readonly editParams?: ParamsEdit }
  | { readonly ok: false; readonly refusal: StressRefusal }

/**
 * The params with a NEW market whose stock and bond means are each `f` of the plan's (KTD2; the plan's U6 reuses it for
 * higher inflation's returns, KTD6.6): the spreads, the correlation and every other field as they were. The market the
 * params point at is the shared `productionMarket.value`, so it is copied, never written.
 */
export function withMarketMeans(params: SimulationParams, f: (mean: number) => number): SimulationParams {
  const m = params.market
  return { ...params, market: { ...m, stock: { ...m.stock, mean: f(m.stock.mean) }, bond: { ...m.bond, mean: f(m.bond.mean) } } }
}

/** A dollar figure snapped to the cent (the grain the engine reads a benefit at). */
const cents = (x: number): number => Math.round(x * 100) / 100

const inRange = (id: SizedStressId, size: number): boolean => {
  const r = STRESS_RANGES[id]
  return Number.isInteger(size) && size >= r.min && size <= r.max
}

/** Whether a stress can run on this plan, or why not. One case per id (a new id fails typecheck here until it has one). */
export function stressOffer(draft: ScenarioDraft, id: StressId): StressRefusal | null {
  switch (id) {
    case 'social-security':
      return draft.people.some((p) => (p.pia ?? 0) > 0) ? null : { kind: 'no-benefit' }
    case 'out-of-pocket':
      return (draft.health.oopMedicalAnnual ?? 0) > 0 ? null : { kind: 'no-out-of-pocket' }
    case 'subsidy-rules':
      if (!healthcarePriced(draft)) return { kind: 'no-marketplace-years' }
      return draft.enhancedSubsidies === true ? null : { kind: 'already-current-law' }
    case 'lower-returns':
      // Every run holds a market (`buildParams` writes it into each): a plan holding no savings reads the same count under
      // this stress, which R9's grouped line names, never a stress that helps.
      return null
  }
}

/** W, the pay check's yearly cost, raised by `dollars` (its own figure, whichever kind it is). */
function raisedW(w: WorkingYearCostV3, dollars: number): WorkingYearCostV3 {
  return w.kind === 'confirmed' ? { ...w, quotedReal: cents(w.quotedReal + dollars) } : { ...w, amountReal: cents(w.amountReal + dollars) }
}

/** One stress written on a copy of `draft`, or its refusal by name. Never writes `draft`. One case per id (a new id fails
 *  typecheck here until it has one). */
export function applyStress(draft: ScenarioDraft, choice: StressChoice): StressedDraft {
  const refusal = stressOffer(draft, choice.id)
  if (refusal !== null) return { ok: false, refusal }
  if (choice.id !== 'subsidy-rules' && !inRange(choice.id, choice.size)) {
    return { ok: false, refusal: { kind: 'size-outside-range', id: choice.id, size: choice.size } }
  }
  switch (choice.id) {
    case 'social-security': {
      const keep = (100 - choice.size) / 100
      const people = draft.people.map((p) => (p.pia === undefined ? p : { ...p, pia: cents(p.pia * keep) }))
      return { ok: true, draft: { ...draft, people: people as unknown as ScenarioDraft['people'] } }
    }
    case 'out-of-pocket': {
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
    case 'subsidy-rules':
      // The lever's shared writer, called directly: `applyBundle` would hand back exactly this draft (its arm never
      // refuses), and it takes the balances' year, a clock this switch never reads.
      return { ok: true, draft: withEnhancedSubsidies(draft, false) }
    case 'lower-returns': {
      // Points, so a whole number in the slider's unit becomes a fraction of a return: 1 point is 0.01.
      const points = choice.size / 100
      return { ok: true, draft, editParams: (params) => withMarketMeans(params, (mean) => mean - points) }
    }
  }
}

/** Every chosen stress at once (Combined), in the composition order (KTD9): the draft writers' edits on one draft, and every
 *  params edit composed into one, each run on the one before it; the first refusal by name. */
export function applyStresses(draft: ScenarioDraft, choices: readonly StressChoice[]): StressedDraft {
  let d = draft
  let edit: ParamsEdit | undefined
  for (const id of STRESS_COMPOSITION_ORDER) {
    const choice = choices.find((c) => c.id === id)
    if (choice === undefined) continue
    const next = applyStress(d, choice)
    if (!next.ok) return next
    d = next.draft
    const own = next.editParams
    if (own !== undefined) {
      const before = edit
      edit = before === undefined ? own : (params) => own(before(params))
    }
  }
  return { ok: true, draft: d, ...(edit !== undefined ? { editParams: edit } : {}) }
}
