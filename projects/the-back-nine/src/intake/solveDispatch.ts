/**
 * `solveDispatch.ts` — the intake-layer solve-request builder (U16 §S1): the sibling of
 * `buildSpineParams` / `buildDateInput` that turns a completed draft into a {@link SolveRequest} for
 * the recommend-second beat, or a TYPED {@link SolveBlockReason} when the draft cannot HONESTLY
 * build one (the steer-seed increment, 2026-07-23 — the old builder-NULL convention collapsed every
 * arm into one `buckets-defaulted` gap whose note told the wrong story on a facts-broken re-dispatch
 * and a false "lump sum" story on every household; `memoryModel.dispatchSolve` now commits
 * `blocked{<the named reason>}`).
 *
 * EVERY FIELD FROM ITS CANONICAL PRODUCER (the fleet's ONE LAW):
 *   - `base`        ← `buildSpineParams` (the tax-aware all-retired params), or, with someone still
 *                     working, the date search's own candidate at the year work stops as entered
 *                     (`planAtStop`), with `paths` lifted to the full-precision `solverMinBPaths` floor
 *                     so the live solve runs the SEARCH and the grade B-family at 16,000 paths (S5
 *                     deferred — no interactive down-sampling; a below-floor base would yield a calm
 *                     "couldn't grade it");
 *   - `candidates`  ← `enumerateSolveCandidates` (the shipped enumerator over the source-bound anchor
 *                     context — the window's first year's committed-income skeleton + every conversion-window year's
 *                     own committed frame, each rail judged in its year's frame — `solver/solveAnchor.ts`); with
 *                     someone still working it is handed the first stop, and converts from there on;
 *   - `ranking`     ← `draft.chosenGoal` (the OracleGoal is the RecommendationGoal 1:1) + the R7
 *                     `solverAssumedHeirBracket` default for a leave-more solve (undefined for
 *                     pay-less-tax);
 *   - `seedA`       ← `draft.seed` (the ONE minted shared-draw CRN seed the spine beat already set);
 *   - `tieTolerance`← with someone still working, a quarter of a point (`workingTieTolerance`; D1, Briggsy's ruling of
 *                     2026-12-18: the best plan for the goal within 1 future in 400 of the best odds).
 *                     With everyone retired, 0 — a SELECTION RULING, not only a calibration pin (`docs/decisions/
 *                     survival-tie-tolerance.md`, council `wf_6e72eca9-c20`, 2026-10-06): every
 *                     loosening measured on v10 that moves `borderline` / `budget` (the pre-specified
 *                     CRN-paired `solverSelectionTieZ` test, gap-closed membership, a 20-path count)
 *                     crowns a REPEATED small survival loss there, which R21's survival-first order
 *                     forbids (Tier 1 — on the retired route the hero's own full-plan survival — is
 *                     never traded for the goal; ⚑ re-grounded 2026-10-12, council wf_cfa961da-13c,
 *                     wording only — T0 not reopened; was "R21's absolute floor");
 *                     a 5-path count moves only `nc` but is not CRN-keyed or pre-registered. The known cost is
 *                     the winner's curse — at 0 the crown can sit on a CRN-unresolvable edge (`nc`, a
 *                     true tie, ~$10k all-in left on the table), so no copy may call the crown safer or
 *                     survival-equivalent (`copyGuard.ts` `SURVIVAL_CLAIMS`). §S0.1 also pinned the
 *                     fallback knobs at 0, the strictest regime;
 *   - `todayEpochDay` ← INJECTED by the ui composition layer (`appModel` reads `currentEpochDay()`), so
 *                     this builder stays a deterministic function of its arguments and the engine
 *                     stays clock-free.
 *
 * THE TYPED REFUSAL (which arm names which reason):
 *   - `'spine-unready'` — the goal is unset (defensive; the store's `dispatchSolve` reads `chosenGoal`
 *     FIRST for the precise `goal-unset` gap, so the live pick never reaches here goal-unset), the
 *     seed has not been minted (the recommend-second gate requires a committed spine beat, which
 *     mints it), the plan builder is null (a missing fact), or someone still works and there is no
 *     stop year to read: no final date answer was handed over, or a track was dated with no band
 *     (`stopYearsOf`). No date in the window is NOT a refusal: the stop is then the window's last year,
 *     the one the rest of the app draws. The strategy read FOLLOWS the main answer — its note says so, and it
 *     must never claim an accounts problem on a facts-broken re-dispatch (the reachable arm: a
 *     committed rec goes `stale` on a fact-clearing edit, the stale card's re-open control survives,
 *     and the re-confirm lands here).
 *   - `'no-roth-years'` — someone still works, and required withdrawals have begun by the year work stops, so there is no
 *     year to move money to Roth in first (`workingWindowsFor` is empty). Read BEFORE `'no-pretax'`, whose note asks for
 *     more pre-tax savings: false for a couple who may hold plenty.
 *   - `'no-pretax'` — the run carries no tax overlay (no per-person buckets at all — the degenerate
 *     $0-accounts/no-income household), or no anchored conversion candidate. NOTE the second arm is
 *     WIDER than "zero pre-tax dollars" (review wf_6f89fe6f-35a P1): `candidates.legalAmounts` rejects every
 *     rail-anchored amount above the post-RMD headroom, so a small-IRA household below every rail
 *     ALSO lands here. The one user truth both arms share — and the one the note speaks — is that
 *     there is NOT ENOUGH pre-tax savings entered for a sequencing/conversion strategy to rank.
 *
 * The oracle-cleared token is NOT this builder's concern — it is minted worker-side inside `runSolve`
 * (it is branded, it cannot cross the wire).
 */
import type { DatesOutcome, ScenarioDraft, SolveBlockReason, SolvedPick } from '@store/memoryModel'
import type { SolveRequest } from '@engine/solver/solveEntry'
import type { SolverRunRanking } from '@engine/validation/solverRunFingerprint'
import { enumerateSolveCandidates, workingWindowsFor } from '@engine/solver/solveAnchor'
import { buildCandidateParams, type DateSearchInput } from '@engine/dateSearch'
import { solverAssumedHeirBracket, solverMinBPaths, workingTieTolerance } from '@engine/constants'
import { planAsEntered, type SimulationParams } from '@shared/model'
import { buildDateInput, buildSpineParams, isDateRoute } from './intakeMap'
import { stopYearsOf, strategyOutcomeOf } from './stopYears'
import { withDrawdownPolicy, withRothConversion } from './whatIf'

/** The plan the solver ranks on and, with someone still working, the sim year of the first stop. */
interface PlanToSolve {
  readonly plan: SimulationParams
  readonly firstStop?: number
}

function retiredPlan(draft: ScenarioDraft): PlanToSolve | null {
  const plan = buildSpineParams(draft)
  return plan === null ? null : { plan }
}

/**
 * A working household's plan at the year work stops, or null with no stop year to read. The ENTERED year, never the
 * headline's: that one follows the spending style, and the solver ranks the plan as entered, so choosing a style must
 * move neither the run nor its fingerprint. With a date for the essentials alone, the window's last year
 * ({@link strategyOutcomeOf}). Where they typed their stops, the first of them, read off the input itself: an edit to a stop
 * then marks the old pick out of date at once. Two stops: this is the first one, and the candidate adds the later itself.
 * The year rides beside the plan because the params cannot tell it: at stop year 0 they look like a retired couple's.
 */
function planAtStop(draft: ScenarioDraft, dateOutcome: DatesOutcome | undefined): PlanToSolve | null {
  const input = buildDateInput(draft)
  if (input === null || dateOutcome === undefined) return null
  const years = stopYearsOf(strategyOutcomeOf(dateOutcome))
  if (years.kind === 'band-missing') return null
  const firstStop = input.typedFirstStop ?? years.entered.offsetYears
  return { plan: buildCandidateParams(input, firstStop, solverMinBPaths.value), firstStop }
}

/**
 * Build the live solve request from a completed draft + the injected today (epoch-day), or the
 * TYPED refusal naming which precondition failed (see the module header). Deterministic in its
 * arguments — the ui layer injects the clock, so the fingerprint (which excludes `todayEpochDay`)
 * stays stable across ticks.
 *
 * `dateOutcome`: the FINAL date answer for this draft, read only with someone still working. Optional
 * because an all-retired plan has none; left out for a working one, the request is refused.
 */
export function buildSolveRequest(draft: ScenarioDraft, todayEpochDay: number, dateOutcome?: DatesOutcome): SolveRequest | SolveBlockReason {
  const goal = draft.chosenGoal
  if (goal === undefined) return 'spine-unready' // the goal precedes the solve (defensive — the store gaps goal-unset first)
  const seedA = draft.seed
  if (seedA === undefined) return 'spine-unready' // the shared-draw CRN seed is minted by the spine beat first

  const built = isDateRoute(draft) ? planAtStop(draft, dateOutcome) : retiredPlan(draft)
  if (built === null) return 'spine-unready' // a missing fact, or no stop year to read yet
  const { plan, firstStop } = built

  // Full precision (S5 deferred): the seed-A search AND the grade B-family run at `solverMinBPaths`. On the plan as
  // entered (map gap 9, KTD10, R10): the solver never ranks under a spending rule, and every fingerprint is built from
  // this base, so choosing a style never marks a saved recommendation out of date. With no rule it is the same object.
  const base = { ...planAsEntered(plan), paths: solverMinBPaths.value }

  if (firstStop !== undefined && workingWindowsFor(base, firstStop).length === 0) return 'no-roth-years'

  // `draft.rothConversion` rides along so the injected user baseline is the household's WHOLE current
  // strategy — their withdrawal order AND their standing conversion. Passing only the order (through
  // `base.drawdownPolicy`) is what made the arm the surface labels "your plan today" a plan with their
  // conversion deleted; see the field's own note in `candidates.ts`.
  const set = enumerateSolveCandidates(base, draft.rothConversion, firstStop)
  if (set === null) return 'no-pretax' // no tax overlay — no per-person split (no pre-tax dollars at all)
  // No anchored conversion candidate ⇒ ranking stability cannot run ⇒ the honest bucket precondition
  // (never a mint-failed{roster} surfaced live). WIDER than pretax===0: an entered-but-small pre-tax
  // pool below every rail-anchored amount (`candidates.legalAmounts`) lands here too — the note speaks "not
  // enough entered", true on both.
  //
  // ⚠️ `anchoredRail !== undefined`, NOT merely `conversion !== null`, AND THAT IS NOT A TIGHTENING —
  // it is what this line meant before the baseline carried a conversion. The injected user baseline is
  // deliberately UNSCREENED (it is the household's standing plan, not an amount the solver proposes),
  // so a bare `conversion !== null` would let it satisfy a gate that exists to prove the SOLVER has a
  // rail-anchored grid to perturb — silently narrowing this refusal for a household with an applied
  // lever but no headroom, a scope change nobody decided. `anchoredRail` rides grid conversions only
  // (candidates.ts), so this restores the predicate's original meaning exactly.
  if (!set.candidates.some((c) => c.conversion !== null && c.anchoredRail !== undefined)) return 'no-pretax'

  // The heir bracket is the household's when they have set one, ours when they have not. `??`, not
  // `||`: a legitimately-chosen 0 (an heir who owes nothing) must not fall through to the default.
  const ranking: SolverRunRanking =
    goal === 'leave-more'
      ? { goal, heirBracket: draft.heirBracket ?? solverAssumedHeirBracket.value }
      : { goal }

  return {
    base,
    candidates: set.candidates,
    seedA,
    ranking,
    tieTolerance: isDateRoute(draft) ? workingTieTolerance(base.paths) : 0,
    todayEpochDay,
  }
}

/**
 * The date search on the draft as Apply would leave it with this pick: its order and its Roth plan, through the writers
 * Apply's own levers use. The draft keeps its spending style, which the search for the pick leaves out: the year the
 * household reads is the style's, so a check without it would miss a move in that year.
 */
export function buildWinnerDateInput(draft: ScenarioDraft, pick: SolvedPick): DateSearchInput | null {
  return buildDateInput(withRothConversion(withDrawdownPolicy(draft, pick.policy, pick.drawdownOrder), pick.conversion ?? undefined))
}
