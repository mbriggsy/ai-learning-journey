/**
 * `solveEntry.ts` — mint-then-solve (U15 §S5): the WORKER-side orchestration that turns a raw solve
 * request into the recommendation payload, gated by U14's harness-minted oracle-cleared token.
 *
 * WHY THE MINT LIVES HERE, NOT ACROSS THE WIRE. The {@link OracleClearedToken} is BRANDED (a unique
 * symbol) and constructable only by `mintOracleToken` — it cannot survive `structuredClone` across the
 * worker boundary (the brand strips). So the token must be minted AND consumed on the SAME side: this
 * module runs the harness (the optimality oracle over the committed fixtures + K-candidate ranking
 * stability over THIS household), mints, and hands the token straight to `solve()`. `engineProtocol`'s
 * `runSolve` calls this and packs the payload — the main thread never holds a token.
 *
 * THE TREND CLAUSE (§S5 (2), closed by the trend sourcing unit 2026-07-19). The candidate roster
 * carries the conversion grid (ranking stability's perturbation law REQUIRES a conversion candidate
 * to perturb — rankingStability.ts:199), and the run fingerprint covers that whole roster. The
 * token's trend clause is evaluated on the TRUE amounts of the roster `solve()` ranks — the whole
 * roster, conversions included, now that the trend is sourced AND the Part-B pricing consumes it
 * (the clause reads both halves and is CLEAR). The clause stays load-bearing in the blocking
 * direction: a future regression to an unsourced trend or an un-consuming pricing mode re-blocks
 * every conversion-bearing mint right here (the lying-mirror witness pins it), and `solve()`'s
 * partition re-derives the sequencing-only posture from the same clause (insight 092 — withheld
 * levers enumerate, never silently drop).
 *
 * EVERY EXIT IS A NAMED BIN (insight 092): mint-failed (the harness gate itself broke — never ship),
 * unwitnessable (the harness cannot witness THIS household — a typed refusal, not a defect; 2026-09-04),
 * token-withheld (a real honesty gate fired — state cert / stale ACA / uncalibrated ε), or `solve()`'s
 * own refused / withheld / recommended. No path silently produces nothing.
 *
 * PURE (engine-purity lint): no clock, entropy, or environment — `todayEpochDay` is INJECTED (the ACA
 * freshness clause reads it; the engine reads no clock).
 */
import { conversionRequested, expandRothConversion, isRothLinePlan, isRothStretches, type SimulationParams } from '@shared/model'
import type { SolverRunRanking } from '../validation/solverRunFingerprint'
import { runOptimalityOracle } from '../validation/optimalityOracle'
import { householdVacuity, rankingStabilitySteps, type HouseholdVacuity } from '../validation/rankingStability'
import { runEvalSync, type EvalSteps } from '../validation/evalSteps'
import { evaluateWithholdReasons, mintOracleToken, type WithheldReason, type WithholdEvaluation, type WithholdInputs } from '../validation/oracleToken'
import { deriveSeedB } from '../validation/heldOutSeed'
import { SOLVER_CASES } from '../reference/solver-cases'
import type { CandidateStrategy } from './candidates'
import { SOLVER_CODE_VERSION } from './solverCodeVersion'
import { solveSteps, type SolveInput, type SolveResult } from './solve'
import { abortRequested, solveAborted, type ShouldAbort } from './cancel'

/** The oracle-cleared token was WITHHELD by an honesty gate — no recommendation ships (§S6.3). The
 *  reasons name EVERY true cause (state certification pending / stale ACA / uncalibrated ε), never
 *  blaming the law when a primary is merely un-pinned. Structured; U17's re-entry consumes it. */
export interface SolveTokenWithheld {
  readonly kind: 'token-withheld'
  readonly reasons: readonly WithheldReason[]
  /** Methodology-substrate directional levels shipped-disclosed (the grade's shape note — never blocking). */
  readonly disclosedDirectional: readonly string[]
  readonly solverCodeVersion: number
}

/** The HARNESS GATE ITSELF failed — the optimality oracle found a wrong-best, or ranking stability
 *  found a CRN break. The recommender MUST NOT ship (this is a code defect the gate exists to catch),
 *  surfaced as a calm structured failure, never a throw. */
export interface SolveMintFailed {
  readonly kind: 'mint-failed'
  readonly stage: 'oracle' | 'stability' | 'roster'
  readonly detail: string
  readonly solverCodeVersion: number
}

/** THE HARNESS CANNOT WITNESS THIS HOUSEHOLD (2026-09-04). Ranking stability's perturbation law needs
 *  its ONE +$1,000 step on the first anchored conversion candidate to MOVE that candidate's own
 *  recorded decision surface (insight 029's presence companion), and on this household it does not:
 *  both arms clamp to the same post-RMD headroom (`min(planned, pretax − rmd)`, `taxOverlay.ts:4313`
 *  — a pretax-0 world), or the household is exhausted inside the conversion window so every recorded
 *  vector is zero whatever is converted (`?seed=failing`: a $60k IRA under a ~$72k year-one draw
 *  converts $50,268 and its $51,268 variant UNCLAMPED and still moves nothing — every path depletes
 *  in year 0 before the year's tax accrues), or the perturbed candidate and its variant are both
 *  infeasible (`rankingStability.ts` has the three routes in full). Nothing in the harness broke, so
 *  this is a typed REFUSAL the surface can explain as a decision — never `mint-failed`, which is
 *  reserved for code defects and renders the generic "try again" line, a retry that cannot succeed
 *  here: the vacuity is structural, not transient. The bin is named off its TRIGGER — the harness's
 *  own step leaving the surface byte-identical — never off the verdict a household happens to carry:
 *  the criterion is whether the varied candidate's OWN surface moves, not whether the pool has room
 *  for the dollars. It is verdict-blind — a $900k household with pretax 0 reaches it
 *  (solveEntry.test.ts), and a failing household whose surface still responds never does. Sibling of
 *  the pre-dispatch `no-pretax` refusal (`solveDispatch.ts`), which pre-empts the roster arm the same
 *  way — this one is only knowable after the engine has run, so it lands as a payload arm. */
export interface SolveUnwitnessable {
  readonly kind: 'unwitnessable'
  readonly reason: HouseholdVacuity
  /** The stability prose — diagnostic only, NEVER rendered (the view speaks its own humane line). */
  readonly detail: string
  readonly solverCodeVersion: number
}

/** The full worker-side solve payload (the wire's value model). */
export type SolvePayload = SolveResult | SolveTokenWithheld | SolveMintFailed | SolveUnwitnessable

export interface SolveRequest {
  readonly base: SimulationParams
  /** The FULL enumerated roster (sequencing arms + the conversion grid). The conversion grid is
   *  needed for ranking stability's perturbation law; `solve()` ranks only the sequencing subset. */
  readonly candidates: readonly CandidateStrategy[]
  readonly seedA: number
  readonly ranking: SolverRunRanking
  /** The A-side Tier-1 survival tie-tolerance the ranking runs at. An exact 0 for a
   *  retired household, a quarter of a point for one still working (`buildSolveRequest`;
   *  `docs/decisions/survival-tie-tolerance.md`).
   *  Never the goal-difference `heldOutSeed.selectionTieTolerance` — it feeds Tier-2 shrinkage only. */
  readonly tieTolerance: number
  /** Injected today (epoch-day) — the ACA freshness clause reads it; the engine reads no clock. */
  readonly todayEpochDay: number
  /** TEST-SEAM ONLY: overrides the grade's live 16,000-path B-floor (threaded to `solve`). */
  readonly _gradeMinPaths?: number
  /** TEST-SEAM ONLY — the identity gate's LEGACY arm (`src/ui/__tests__/solvePayloadIdentity.test.ts`):
   *  withhold the stability pass so `solve()`'s crown search re-simulates the roster, as it did before
   *  share-the-pass. The live builder never sets it; the gate proves both arms bit-identical. */
  readonly _resimulateSearch?: true
  /** TEST-SEAM ONLY — the identity gate's legacy PROBE arm: the named-driver probe flips every
   *  healthcare-on world, as it did before the inertness guard (threaded to `solve`). Never live. */
  readonly _probeEveryHealthcareWorld?: true
}

const mintFailed = (stage: SolveMintFailed['stage'], detail: string): SolveMintFailed => ({
  kind: 'mint-failed',
  stage,
  detail,
  solverCodeVersion: SOLVER_CODE_VERSION,
})

const tokenWithheld = ({ withheld, disclosedDirectional }: WithholdEvaluation): SolveTokenWithheld => ({
  kind: 'token-withheld',
  reasons: withheld,
  disclosedDirectional,
  solverCodeVersion: SOLVER_CODE_VERSION,
})

/** Locate the perturbation pair ranking stability requires: a conversion candidate (perturbed) and a
 *  distinct feasible sibling (the conventional baseline). `null` when the roster carries no conversion
 *  candidate — U14 ranking stability cannot prove CRN decoupling without one (a documented limitation:
 *  a household with no anchored conversion grid cannot be validated by the current harness).
 *  The perturbed candidate is an AMOUNT plan (gap 6's KTD8): the household's line plan, riding as the user baseline,
 *  has no amount to step by $1,000, so it is skipped, and so is a list of stretches. Grid amounts come first in the roster, so this is the first grid
 *  amount whenever the grid has one, exactly as before. */
export function perturbationPair(
  candidates: readonly CandidateStrategy[],
): { readonly perturbIndex: number; readonly siblingIndex: number } | null {
  const perturbIndex = candidates.findIndex((c) => c.conversion !== null && 'annualAmountReal' in c.conversion)
  if (perturbIndex < 0) return null
  // The sibling: the conventional baseline (always feasible + conversion-free), else any other index.
  let siblingIndex = candidates.findIndex((c) => c.provenance === 'conventional-baseline')
  if (siblingIndex < 0 || siblingIndex === perturbIndex) {
    siblingIndex = candidates.findIndex((_, i) => i !== perturbIndex)
  }
  if (siblingIndex < 0 || siblingIndex === perturbIndex) return null
  return { perturbIndex, siblingIndex }
}

/**
 * Mint the oracle-cleared token for this household + roster, then solve. Never throws for a defined
 * outcome — every gate failure is a named bin.
 *
 * `shouldAbort` is the OPTIONAL injected cooperative-abort seam (§S6, `cancel.ts`): checked at the
 * coarse stage boundaries bracketing the two dominant cost centers — before the harness gates (the
 * oracle + the 2K-candidate ranking stability) and again before `solve()`'s search + grade — returning
 * a NAMED `aborted` bin. The worker shell injects it (closed over a worker-side latest-solve-epoch, the
 * date-lane `setLatestEpoch` analog); the engine reads no clock. That live transport + finer
 * granularity WAIT on the profile's numbers (§S6) — U15 ships the seam + these coarse checkpoints.
 */
export function solveWithMint(request: SolveRequest, shouldAbort?: ShouldAbort): SolvePayload {
  return runEvalSync(solveWithMintSteps(request, shouldAbort))
}

/**
 * {@link solveWithMint} as an evaluation STAGE (`validation/evalSteps.ts`, the worker-pool build): the
 * same body, its ranking stability and `solve()` delegated as stages. The token is a local of THIS
 * generator — minted and consumed in one frame on whichever side drives it (the pool's coordinator
 * worker, or the single worker's sync wrapper above); it never crosses a wire.
 */
export function* solveWithMintSteps(request: SolveRequest, shouldAbort?: ShouldAbort): EvalSteps<SolvePayload> {
  const { base, candidates, seedA, ranking, tieTolerance, todayEpochDay } = request

  // COOPERATIVE ABORT (§S6) — before ANY compute: a solve superseded before it even started bails here.
  if (abortRequested(shouldAbort)) {
    return solveAborted('solve aborted before the harness gates (a newer dispatch superseded it)')
  }

  // (0) The reasons to withhold, before any simulation. None reads a harness report or a ranking, only the run's inputs and
  // the injected day, and a withheld answer carries no figure, so a household that will be refused is refused at once.
  // Asked on the TRUE amounts of the whole roster `solve()` will rank, conversions included, so the trend clause is honest
  // in both directions: if the trend ever regresses to unsourced, a conversion-bearing set is blocked, never silently
  // ranked. A line plan (the household's own, riding as the user baseline, gap 6's KTD8) reads as converting: its line
  // target, never an amount it does not have.
  const rankedConversionAmounts = candidates.map((c) =>
    // A list of stretches reads as its first converting year's entry.
    c.conversion === null ? undefined : isRothStretches(c.conversion) ? expandRothConversion(c.conversion, base.maxHorizonYears)?.find(conversionRequested) : isRothLinePlan(c.conversion) ? { line: c.conversion.line } : c.conversion.annualAmountReal,
  )
  const withholdInputs: WithholdInputs = { params: base, candidateConversionAmounts: rankedConversionAmounts, todayEpochDay }
  const held = evaluateWithholdReasons(withholdInputs)
  if (held.withheld.length > 0) return tokenWithheld(held)

  // (a) The optimality oracle over the committed fixtures (household-independent; the known-best gate).
  const oracleOut = runOptimalityOracle(SOLVER_CASES)
  if ('failures' in oracleOut) {
    return mintFailed(
      'oracle',
      `the optimality oracle found a wrong-best on the committed roster (${oracleOut.failures
        .map((f) => f.fixtureId)
        .join(', ')}) — the recommender must not ship`,
    )
  }

  // (b) K-candidate ranking stability over THIS household's roster (the CRN-decoupling gate). It
  // REQUIRES a conversion candidate to perturb — the roster's conversion grid supplies it.
  const pair = perturbationPair(candidates)
  if (pair === null) {
    return mintFailed(
      'roster',
      'the candidate roster carries no conversion candidate — U14 ranking stability cannot prove CRN ' +
        'decoupling without one (a household with no anchored conversion grid is not validatable by the current harness)',
    )
  }
  const seedB = deriveSeedB(seedA)
  const stabilityOut = yield* rankingStabilitySteps({
    base,
    candidates,
    seedA,
    seedB,
    perturbIndex: pair.perturbIndex,
    siblingIndex: pair.siblingIndex,
    ranking,
    // The run pair (seedA already above, tieTolerance here) rides the report's fingerprint (§S0.2 v2),
    // so the token's identity binds the tolerance solve() re-checks against — never a stale bless.
    tieTolerance,
  })
  if (!('report' in stabilityOut)) {
    const detail = stabilityOut.violations.map((v) => v.text).join(' | ')
    // THE HOUSEHOLD, NOT THE HARNESS: every violation is a household-conditioned vacuity ⇒ the typed
    // refusal. One harness-class violation beside it ⇒ the gate broke on this run ⇒ mint-failed wins
    // (a code defect never hides behind a household's refusal — `householdVacuity` is that law).
    const vacuity = householdVacuity(stabilityOut)
    if (vacuity !== null) {
      return { kind: 'unwitnessable', reason: vacuity, detail, solverCodeVersion: SOLVER_CODE_VERSION }
    }
    return mintFailed('stability', `ranking stability found a CRN break: ${detail}`)
  }

  // COOPERATIVE ABORT (§S6) — the harness gates (the 2K-candidate ranking stability) just finished;
  // bail before the mint + `solve()`'s search + grade if a newer dispatch superseded this one.
  if (abortRequested(shouldAbort)) {
    return solveAborted('solve aborted after the harness gates, before the mint (a newer dispatch superseded it)')
  }

  // (c) The mint, over the same inputs. It asks for the reasons again, so no token is minted past one.
  const mint = mintOracleToken({ ...withholdInputs, oracleReport: oracleOut.report, stabilityReport: stabilityOut.report })
  if ('withheld' in mint) return tokenWithheld(mint)

  // (d) Solve — the fingerprint re-check inside `solve()` binds the token to THIS exact run. The abort
  // seam threads through so `solve()`'s own pre-search / pre-grade checkpoints fire too (§S6).
  // SHARE-THE-PASS: the stability pass just simulated this exact roster on seedA and seedB — hand it
  // on so the crown search adopts it instead of running it again (`solve()` re-checks its
  // fingerprint against the token's). `_resimulateSearch` is the identity gate's legacy arm.
  const input: SolveInput = {
    base,
    candidates,
    seedA,
    ranking,
    tieTolerance,
    ...(request._gradeMinPaths !== undefined ? { _gradeMinPaths: request._gradeMinPaths } : {}),
    ...(request._resimulateSearch === true ? {} : { sharedPass: stabilityOut.pass }),
    ...(request._probeEveryHealthcareWorld === true ? { _probeEveryHealthcareWorld: true as const } : {}),
  }
  return yield* solveSteps(mint.token, input, shouldAbort)
}
