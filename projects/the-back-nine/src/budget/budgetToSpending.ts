/**
 * The budget compile (P3·U9): itemized line items → the engine-facing
 * {@link CompiledBudget} — three per-RETIREMENT-year real-dollar component profiles
 * (sticky / scalableEssentials / discretionary), each pre-extended to
 * `maxHorizonYears` and indexed by k = years-since-household-work-stop.
 *
 * THE MEDICAL INJECTION (council 2026-07-02 — the honesty-hawk veto's fix): the
 * household's out-of-pocket qualified medical (`health.oopMedicalAnnual`, the SAME
 * intake scalar the overlay's `oopMedical[t]` HSA-cap stream is filled from) is
 * compile-INJECTED into the STICKY component as an implicit lifelong floor line —
 * single-sourced, never user-typed (there is deliberately no medical budget
 * category). This keeps the containment premise — oopMedical ⊆ the floor track's
 * spending — true BY CONSTRUCTION: the floor's essentials can never budget below
 * the medical cost the HSA cap is sized off, and `annualSpendingReal` (reconciled
 * to the year-0 full total) includes OOP medical exactly as the un-itemized scalar
 * always has. ABSENT intake OOP ⇒ inject nothing (burned/062 — never a plausible
 * default; the overlay side is equally absent, which only disables the HSA cap —
 * the pessimistic-safe direction ON THIS BUDGET ARM; on the budgetless arm a blank
 * also drops the 2026-10-08 survivor-medical lean, the less cautious reading for a
 * couple without an HSA — `HealthIntakeV3.oopMedicalAnnual`). The engine's
 * `validateParams` re-asserts containment fail-loud per year (the belt to this braces).
 *
 * PURITY + LAYERING: pure functions of their arguments; imports @shared only. The
 * engine consumes the OUTPUT via `SimulationParams.budget` — the per-path survivor
 * composition (r-selection at the sampled first death) happens INSIDE the engine
 * (insight 040), never here: these profiles are r-free by contract.
 *
 * STRUCTURAL THROWS: a non-integer/negative/reversed window is a programmer error
 * here (the codec rejects it on restore, R19 blocks it at entry) — compiling it
 * "faithfully" would silently drop the line, so it throws. Domain-bad AMOUNTS
 * (negative/non-finite) compile faithfully and are the ENGINE's to reject to a calm
 * indeterminate (`validateParams` — the engine, never the UI, decides).
 *
 * A LINE THAT CHANGES AT ITS OWN RATE (gap 4's U4, KTD1 and KTD6): its price depends on the sim year, which this layer
 * cannot know (it imports @shared only, and the date search compiles once for every tested stop), so the line leaves the
 * three profiles for its own track: its route, its TYPED amounts by k (window and repeat applied) and the factors by t
 * the caller's builder hands back (`src/intake/priceFrame.ts`). The profiles therefore hold typed amounts only, and a
 * budget with no rated line compiles to exactly the same three arrays and no `rated` key.
 */
import type { BudgetLineItem, BudgetRoute, CompiledBudget, RatedBudgetTrack } from '@shared/model'
import { everyYearsInRange, growthRateInRange } from '@shared/spendingBounds'
import { budgetGoverns, isActiveAt, isSurvivorSticky } from './budgetModel'

/** The profile a line's dollars join: discretionary by tier, else sticky or scalable by category (the sticky rule,
 *  `budgetModel.ts`). One rule for a rated line and any other. */
function routeOf(item: BudgetLineItem): BudgetRoute {
  return item.tier === 'discretionary' ? 'discretionary' : isSurvivorSticky(item) ? 'sticky' : 'scalableEssentials'
}

/**
 * Compile the itemized budget into the engine construct.
 *
 * @param items            The persisted line items (today's-dollar annual amounts).
 * @param oopMedicalAnnual The intake OOP-medical scalar to inject sticky+lifelong
 *                         (pass the SAME field the overlay's oopMedical stream is
 *                         built from, or undefined when the household never entered
 *                         one — never a default).
 * @param maxHorizonYears  Profile length — the engine's `maxHorizonYears`, so any
 *                         anchor ≥ 0 stays in range (k = t − anchor ≤ t < horizon).
 * @param ratedFactors     A line's price factors by sim year for its rate (gap 4's U4), `maxHorizonYears` long:
 *                         intake's `ratedLineFactors` bound to the plan's build year. Needed only when a line carries
 *                         `growthRate`; a rated line without it throws (never a quiet factor of 1).
 */
export function compileBudget(
  items: readonly BudgetLineItem[],
  oopMedicalAnnual: number | undefined,
  maxHorizonYears: number,
  ratedFactors?: (growthRate: number) => readonly number[],
): CompiledBudget {
  if (!Number.isInteger(maxHorizonYears) || maxHorizonYears <= 0) {
    throw new Error(`[budget] compileBudget requires a positive integer horizon (got ${maxHorizonYears})`)
  }
  for (const [i, item] of items.entries()) {
    if (!Number.isInteger(item.startYear) || item.startYear < 0) {
      throw new Error(`[budget] items[${i}].startYear must be an integer ≥ 0 (got ${item.startYear})`)
    }
    if (item.endYear !== undefined && (!Number.isInteger(item.endYear) || item.endYear < item.startYear)) {
      throw new Error(
        `[budget] items[${i}].endYear must be an integer ≥ startYear (got ${item.endYear} < ${item.startYear}) — a reversed window would silently drop the line`,
      )
    }
    if (item.everyYears !== undefined && !everyYearsInRange(item.everyYears)) {
      throw new Error(
        `[budget] items[${i}].everyYears must be a whole number from 2 to 50 (got ${item.everyYears}) — compiling it would charge the wrong years`,
      )
    }
    if (item.growthRate !== undefined && !(Number.isFinite(item.growthRate) && growthRateInRange(item.growthRate))) {
      throw new Error(
        `[budget] items[${i}].growthRate must be a finite fraction from 0 to 0.15 (got ${item.growthRate}) — compiling it would price the wrong dollars`,
      )
    }
  }

  const sticky = new Array<number>(maxHorizonYears).fill(0)
  const scalableEssentials = new Array<number>(maxHorizonYears).fill(0)
  const discretionary = new Array<number>(maxHorizonYears).fill(0)
  const rated: RatedBudgetTrack[] = []

  for (const [i, item] of items.entries()) {
    const route = routeOf(item)
    if (item.growthRate !== undefined) {
      // Its own track (KTD6): the typed amount in each year the window and repeat charge it, never grown here.
      const factorByT = ratedFactors?.(item.growthRate)
      if (factorByT === undefined || factorByT.length < maxHorizonYears) {
        throw new Error(
          `[budget] items[${i}] changes at its own rate, so it needs its price factors for every sim year (${maxHorizonYears}; got ${factorByT?.length ?? 'no factor builder'}) — never a quiet factor of 1`,
        )
      }
      const amountByK = new Array<number>(maxHorizonYears).fill(0)
      for (let k = item.startYear; k < maxHorizonYears; k++) if (isActiveAt(item, k)) amountByK[k] = item.annualAmountReal
      rated.push({ route, amountByK, factorByT })
      continue
    }
    const target = route === 'discretionary' ? discretionary : route === 'sticky' ? sticky : scalableEssentials
    // The line's years come from the one window helper (gap 4's KTD5, the workbench plan's KTD27): its window and,
    // since schema version 8, its repeat. The sum per year runs in the same item order as before, so a budget with no
    // repeat compiles byte-identically.
    for (let k = item.startYear; k < maxHorizonYears; k++) if (isActiveAt(item, k)) target[k]! += item.annualAmountReal
  }

  // The injected OOP-medical floor line: sticky (held whole at widowhood — a disclosed
  // conservative lean, insight 055) and lifelong (B1 cap-only semantics — a 65+
  // member's out-of-pocket continues; the overlay stream it must dominate is flat).
  if (oopMedicalAnnual !== undefined) {
    for (let k = 0; k < maxHorizonYears; k++) sticky[k]! += oopMedicalAnnual
  }

  // PRESENCE-KEYED (insight 055): no rated line, no `rated` key, so the construct is the same object shape as before.
  return rated.length > 0 ? { sticky, scalableEssentials, discretionary, rated } : { sticky, scalableEssentials, discretionary }
}

/** The reconciliation figure: the FULL-track total at retirement-year 0 — typed
 *  lines active at k=0 (both tiers) PLUS the injected OOP medical. `budgetDraftPatch`
 *  writes `annualSpendingReal` to exactly this in the same update that writes the
 *  items (the invariant every scalar consumer — buildDollar, the answer strip,
 *  sanity — stays coherent through). A budget with no line active at k=0 is
 *  R19-warned upstream (`no-line-at-year-zero`), never silently anchored. */
export function budgetYearZeroFullTotal(
  items: readonly BudgetLineItem[],
  oopMedicalAnnual: number | undefined,
): number {
  let total = oopMedicalAnnual ?? 0
  for (const item of items) if (isActiveAt(item, 0)) total += item.annualAmountReal
  return total
}

/** THE ESSENTIALS TWIN of {@link budgetYearZeroFullTotal} — the floor track's year-0 spend, for
 *  surfaces that must name BOTH spending levels (the 2026-07-30 council's naming layer: a reader
 *  looking at a two-date household cannot size the gap that CAUSES the two dates unless both
 *  figures are on screen).
 *
 *  ⚑ WHY THIS IS DERIVED HERE AND NOT AT THE CALL SITE, which is the whole correctness story: the
 *  obvious computation — sum the user's typed lines — is WRONG in two independent ways, and both
 *  fail SILENTLY toward a rosier or a scarier number.
 *    1. It omits the INJECTED out-of-pocket medical. `compileBudget` adds `oopMedicalAnnual` to the
 *       STICKY floor on top of the typed lines (its injection loop), held whole at widowhood (a disclosed
 *       conservative lean, insight 055) and lifelong. A raw line-sum therefore UNDERSTATES essentials
 *       by exactly M — the mirror of the double-count `anchorTarget` exists to prevent.
 *    2. It ignores tiering. Essentials is everything NOT discretionary — `compileBudget` routes a
 *       line to `discretionary` only on `tier === 'discretionary'`, and BOTH other destinations
 *       (`sticky` and `scalableEssentials`) are floor spend. Filtering on `isSurvivorSticky` instead
 *       would silently drop the scalable half.
 *  The predicate below mirrors `compileBudget`'s routing exactly, and shares `isActiveAt` with its
 *  full-total sibling rather than re-typing the window arithmetic (insight 081 — a re-derivation
 *  forks at the producer's first special case).
 *
 *  Both totals are FIRST-YEAR (retirement-year 0) figures in today's dollars. A surface quoting them
 *  owes that qualification in words: a ramped budget's later years differ, and an unqualified
 *  "$X a year" over a ramped plan is its own calm-but-wrong. */
export function budgetYearZeroEssentialsTotal(
  items: readonly BudgetLineItem[],
  oopMedicalAnnual: number | undefined,
): number {
  let total = oopMedicalAnnual ?? 0
  for (const item of items) {
    if (item.tier !== 'discretionary' && isActiveAt(item, 0)) total += item.annualAmountReal
  }
  return total
}

/** THE RECONCILIATION INVARIANT, made atomic (council 2026-07-02): a budget edit and its
 *  reconciled `annualSpendingReal` land in ONE draft update, so no consumer can ever
 *  observe the items and the scalar disagreeing. Callers apply it as
 *  `model.update((d) => ({ ...d, ...budgetDraftPatch(items, d.health.oopMedicalAnnual) }))`
 *  — pure and layer-free here (the store is ESLint-banned from importing @budget, so the
 *  composition happens at the intake/ui call site, exactly like the params builders). */
export function budgetDraftPatch(
  items: readonly BudgetLineItem[],
  oopMedicalAnnual: number | undefined,
): { readonly budget: readonly BudgetLineItem[]; readonly annualSpendingReal: number } {
  return { budget: items, annualSpendingReal: budgetYearZeroFullTotal(items, oopMedicalAnnual) }
}

/** THE LINES-TARGET (U9b build-gate 1 — the OOP-medical net): the figure the user's TYPED
 *  lines should sum to so the committed year-0 full total lands back on the scalar S their
 *  answer already used. `compileBudget` INJECTS the intake OOP-medical M into the sticky
 *  floor ON TOP of typed lines and `budgetYearZeroFullTotal` = Σactive@0 + M — so a target
 *  quoted at the raw S invites typing S in lines and committing S+M, a silently-PESSIMISTIC
 *  answer jump on builder-open (the red team's double-count hit). target = max(0, S − M);
 *  absent M nets nothing (burned/062 — absence is absence, never a default). */
export function anchorTarget(
  annualSpendingReal: number,
  oopMedicalAnnual: number | undefined,
): number {
  return Math.max(0, annualSpendingReal - (oopMedicalAnnual ?? 0))
}

/** IS THE OUT-OF-POCKET MEDICAL FIGURE STILL OWED? There is spending on the card and no medical answer. Under a budget
 *  `compileBudget` adds the figure on top of the lines, so a blank would run with none of those costs. Beside one figure
 *  the costs are inside it, and a blank would run without how fast they rise (`medicalGrowthReal`): too good either way.
 *  So the answer waits for the figure (`missingRequiredFacts`; his sit-down's note 34 for the one figure), and a typed $0
 *  is an answer. With no spending yet, the spending is what the card owes. ONE predicate (insight 048) for that list and for
 *  every face that would otherwise read the blank as $0 (the lines' readout, the Medicare extras card's read of the run it
 *  will get). */
export function medicalOwed(
  budget: readonly BudgetLineItem[] | undefined,
  annualSpendingReal: number | undefined,
  oopMedicalAnnual: number | undefined,
): boolean {
  return oopMedicalAnnual === undefined && (budgetGoverns(budget) || (annualSpendingReal ?? 0) > 0)
}

/** The builder's ONE commit seam (U9b build-gate 2): a non-empty item list commits the
 *  atomic {@link budgetDraftPatch}; an EMPTY list is the "back to a single number" escape —
 *  `budget` returns to strictly-undefined and `annualSpendingReal` is deliberately NOT
 *  touched (the last reconciled scalar keeps governing). `budget: []` must never be
 *  written: an empty array is truthy at the intakeMap params gate, compiles to an
 *  all-zero-lines budget, and collapses year-0 spending to just the injected medical —
 *  the engine's reconciliation backstop would fire loud, but the UI must never mint it. */
export function commitBudgetPatch(
  items: readonly BudgetLineItem[],
  oopMedicalAnnual: number | undefined,
):
  | { readonly budget: readonly BudgetLineItem[]; readonly annualSpendingReal: number }
  | { readonly budget: undefined } {
  return items.length === 0 ? { budget: undefined } : budgetDraftPatch(items, oopMedicalAnnual)
}
