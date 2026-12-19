/**
 * Solver-validation calibration constants (U14 — the Act-4 validation harness; council
 * wf_d873be6e-5b2, the reconciliation supersession). The held-out-seed defense (S5) and the
 * grade calibration (S4) read these; U15's solver inherits them through the harness.
 *
 * DISCIPLINE (burned/062 — the sentinel law): a not-yet-calibrated quantity is an explicit
 * OUT-OF-RANGE sentinel (−1; every valid domain here is strictly positive), never a plausible
 * in-range default — an uncalibrated ε that read as a plausible 0.0x would silently decide the
 * very near-ties the optimizer overfits. `isCalibrated` checks finiteness FIRST (insights
 * 008/010: a NaN passes both `??` and every relational guard), so a NaN can never pass a
 * `> ε` compare downstream. The oracle-cleared token REFUSES (`epsilon-uncalibrated`) while
 * any required field is uncalibrated — a calm typed refusal, never a throw at mint time.
 *
 * FRESH-DRAW PROTOCOL (the plan's contract #2, unchanged): the pre-specified quantities below
 * were fixed BEFORE any held-out-B draw existed (anti garden-of-forking-paths); seed-set B and
 * every threshold here are used-once-per-release and re-drawn/re-derived on any change to the
 * candidate set or thresholds. N=1 cold-read feedback may revise tone, NEVER these numbers.
 */
import { sourced } from './types'

/**
 * The SELECTION tie-tolerance z (S5 — the ε SPLIT's selection half). Survival-equivalence
 * between two candidates is decided on the CRN-DIFFERENCE: |p̂_i − p̂_j| ≤ z · SE_diff where
 * SE_diff is computed A-SIDE from the per-path paired outcome indicators (CRN shrinks the
 * difference variance far below the level variance — a level-keyed band over-declares ties
 * and can drop a survival-relevant gap into Tier-2). Two-sided 95% ⇒ z = 1.96 (a TIE decision
 * is two-sided; the date-search's 1.645 is a one-sided lower-bound decision — a different
 * question, deliberately not reused). PRE-SPECIFIED 2026-07-18, before any B draw.
 *
 * LIVE STATUS (2026-10-06): the live solve's Tier-1 survival top set does NOT consume this z — it is
 * {@link solverWorkingOddsGive} for a household still working, and for a retired one an exact `tieTolerance` 0 by ruling (`docs/decisions/survival-tie-tolerance.md`, council
 * `wf_6e72eca9-c20`: the T_crn construction above crowned a repeated small survival loss on two dev
 * seeds). Today it is read by the Tier-2 shrinkage (`heldOutSeed.ts` `selectionTieTolerance`, fed the
 * goal vector by `select.ts`), the grade (`gradeCalibration.ts`) and the oracle token. A Tier-1
 * consumer must clear that record's reopen gates first; the value itself is unchanged.
 */
export const solverSelectionTieZ = sourced(1.96, {
  citation:
    'U14 S5 (council wf_d873be6e-5b2): pre-specified two-sided 95% normal quantile on the A-side CRN pairwise-difference SE — fixed 2026-07-18 before any held-out-B draw (the fresh-draw protocol)',
  directionalUntilPinned: false,
  note: 'Deciding survival-equivalence on a B-measured level band re-contaminates the held-out (the planted-fail arm pins this). The selection tolerance is z · SE_diff(pair), SE from paired per-path indicators on seed-set A only.',
})

/**
 * The minimum held-out-B path floor (S4.1): the grade's margin-vs-tolerance decision must not
 * itself be noise. 16,000 mirrors the date-search final tier's pinned-paths argument
 * (architecture §9: z·SE ≤ ½·SURVIVAL_GRID at the decision bar), re-applied to the grade's
 * B-side margin read.
 */
export const solverMinBPaths = sourced(16_000, {
  citation:
    'U14 S4: the date-search final-tier precedent (architecture §9 — 16,000 paths puts z·SE inside half a survival-grid cell at the bar), re-derived for the held-out grade read; pre-specified 2026-07-18',
  directionalUntilPinned: false,
  note: 'A grade computed on fewer B paths is refused (the harness fails loud), never quietly averaged.',
})

/**
 * The deterministic B-FAMILY size m (S4.1 — the grade-stability check): the one persisted
 * seedB indexes a fixed SplitMix-expanded family seedB[0..m−1] of independent hold-out
 * streams; the grade must agree across all m or the case is FORCED conservative (coin-flip).
 * Re-derivable from the single seedB ⇒ byte-reproducible on re-entry (U17's contract).
 */
export const solverBFamilySize = sourced(5, {
  citation:
    'U14 S4: pre-specified 2026-07-18 — five independent held-out streams give a real luck-flip detection arm while keeping the per-solve compute profile linear (U15 budgets m × B-paths)',
  directionalUntilPinned: false,
  note: 'A borderline (model, goal) whose grade flips across the family is forced to coin-flip — never allowed to luck-flip to "just do it".',
})

/**
 * The ACA-legislative freshness window the oracle token enforces (days since
 * `acaEnhancedSubsidyStatus.value.verifiedOn`). Mirrors the verify:aca CI gate's
 * `maxAgeDays: 30` rolling window (aca-last-verified.json) so the ENGINE-side refusal
 * (`aca-unverified`) and the CI-side red fire on the same calendar — the token never
 * recommends over a staler ACA fact than the build gate itself would accept.
 */
export const solverAcaFreshnessWindowDays = sourced(30, {
  citation:
    'U14 S6: mirrors scripts/verify-aca-status.ts maxAgeDays (aca-last-verified.json, the reVerifyEveryBuild CI hook) — one calendar, two enforcement layers',
  directionalUntilPinned: false,
  note: 'The mint takes an INJECTED todayEpochDay (the engine reads no clock); age > window ⇒ withheld aca-unverified.',
})

/**
 * The conversion-near-tie DEMOTION SE-MULTIPLE (S4.3, re-shaped by the trend sourcing unit —
 * U15 council Q4d, ratified by wf_c673339e-257): the difference-keyed grade's shape-bias
 * cancellation is ASYMMETRIC (conversion front-loads balance reduction, so the non-cancelling
 * i.i.d.-lognormal residual FLATTERS conversion exactly in the near-tie regime). A
 * conversion-lever winner whose held-out-B survival margin over the no-conversion runner-up
 * (since solver 18, also over the best-ranked plan that converts nothing when the runner-up
 * converts too) sits inside THIS multiple of the member's own CRN-difference SE grades
 * coin-flip — never "just do it". SCALE-FREE by construction (the ruling's point): the demotion width rides the
 * run's own difference resolution instead of a world-specific absolute dollar/fraction, so it
 * travels across worlds whose margins and bands differ in magnitude. No second constant — the
 * SE is the already-built per-member paired-difference SE the band machinery computes.
 *
 * CALIBRATED 2026-07-19 (the Q4d measurement, 16,000 paths × the 5-member B-family, real
 * engine, on the mandated MEDICARE-BEARING POST-TREND-FLIP worlds — all-65+ MFJ, trended
 * Part B + scaled IRMAA, 30k×3yr conversion winner over conversion-0): the measured class —
 * two fragility variants (spend 124k and 112k on a $1.9M-pretax household) — carries member
 * margins 0.0021…0.0041 survival with per-member SE ≈ 0.00037–0.00051 (bands = 1.96·SE ≈
 * 0.00073–0.00099; every member beyondBand — CRN resolves the margin, so the demotion is
 * genuinely about the SHAPE RESIDUAL, never sampling noise). The class's max margin/SE ratio
 * ≈ 8.1 (max margin/band 4.15 × z 1.96) → the multiple = 10: the measured class + ~23%
 * headroom, the U14 class-plus-headroom idiom. (Re-measured 2026-12-19 on the current prices and brackets: 7.56 at 124k and 8.20
 * at 112k, 22% of headroom, so the multiple stands.) The known-robust contrast (margins ≈ 0.125,
 * ratio ≈ 49 SE) stays far outside the demotion width. The residual's true magnitude remains
 * UNQUANTIFIED in v1 (the dissent's point); the standing flip condition — a near-tie stress
 * test showing the difference-keyed grade inverts a ranking under the richer block-bootstrap
 * draw — would re-derive this value, not merely bump it.
 */
export const solverConversionNearTieDemotionSeMultiple = sourced(10, {
  citation:
    'Q4d calibration 2026-07-19 (16k × 5-member B-family, real engine, Medicare-bearing post-trend-flip worlds per U15 council Q4d + wf_c673339e-257): measured class margins 0.0021–0.0041 at margin/SE ratios ≤ 8.1 → 10 = the class max + headroom (the U14 class-plus-headroom idiom); supersedes the pre-flip absolute 0.02 (U14 S4 2026-07-18, measured Medicare-BLIND)',
  directionalUntilPinned: true,
  // The demotion width's LEVEL is methodology (no dated pin event will ever "certify" it);
  // the dissent's flip condition (a richer-draw near-tie inversion) would re-derive it.
  directionalKind: 'methodology-substrate',
  note: 'Dimensionless multiple of the per-member held-out-B paired-difference SE (survival axis ONLY — the calibration class was measured on survival; any other axis stays fail-closed). Applies ONLY when the winner carries a nonzero conversion (the flattered direction), read against the closest plan that converts nothing: the runner-up when it converts nothing, and, since solver 18 (council wf_61a00a4d-cc4), on the survival axis when the runner-up converts too, the best-ranked scored candidate that converts nothing in the shipped selection order. Demote-only: it never moves the crown, the runner-up or the ranking; a no-conversion winner is never demoted.',
})

/**
 * The R7 ASSUMED HEIR BRACKET (U16 §S3 / F4) — the first-order §1014/IRD marginal rate a `leave-more`
 * solve scores the pre-tax + HSA bequest at when the household has not overridden it. The live solve
 * builder reads `draft.heirBracket ?? THIS` into `ranking.heirBracket`; the S3 disclosure formats
 * whatever it supplies, and the household's editable home is the ASSUMPTIONS PANEL — the
 * `heir-bracket` seat, a radio over the statutory ordinary ladder, gated on the leave-more goal
 * (`recommendationView.ts` NAMES the disclosure; the panel HOMES the editor — one editor home per
 * fact, insight 058). So the value is genuinely the DEFAULT, never a hidden constant.
 * (Corrected 2026-08-14: this block, its citation, and its note all asserted an editability that
 * did not exist — no heir seat was in `assumptionRegistry.ts` or `AssumptionPanel.tsx` at all, and
 * the disclosure's "adjust it in your assumptions" clause had to be deleted 2026-08-02 for pointing
 * at a control nobody had built. The seat now exists, so the claim is true — but note it was FALSE
 * and load-bearing for six months, inside the constants provenance a reader is meant to trust.)
 * Representative middle federal ordinary bracket: a household
 * inheriting a traditional IRA (IRD, taxed at the heir's ordinary rate) is typically in peak earning
 * years. A METHODOLOGY ASSUMPTION, not a dated legal figure — `directionalUntilPinned`
 * (methodology-substrate: ships disclosed + editable, never blocks the mint; the token's
 * consumed-constant walk is overlay-flag-keyed and never reaches this ranking param). NOT in the
 * `solverConstants` aggregate / `ALL_CONSTANTS` on purpose: it is a ranking DEFAULT the user edits,
 * not a validation-calibration threshold the harness reads. In [0, 1) per `scoreFromDistribution`.
 */
export const solverAssumedHeirBracket = sourced(0.24, {
  citation:
    'U16 §S3 (F4): the representative middle federal ordinary marginal bracket (24% MFJ, TCJA/OBBBA schedule) as the leave-more IRD/§1014 heir-bracket DEFAULT — R7-editable at the AssumptionPanel heir-bracket seat, surfaced not hidden',
  directionalUntilPinned: true,
  // A methodology default (the household edits it); no dated event certifies a heir bracket. Ships
  // disclosed via the R7 note, never blocks — the mint's directional walk never consumes it.
  directionalKind: 'methodology-substrate',
  note: 'The DEFAULT heir marginal rate the live leave-more solve ranks the after-tax bequest at; the household overrides it at the AssumptionPanel heir-bracket seat (persisted as CurrentScenario.heirBracket, additive-optional — ABSENT means they took this default). Deliberately outside solverConstants/ALL_CONSTANTS — a ranking default, not a harness-read calibration threshold.',
})

/**
 * How many conversion amounts each window contributes when a WORKING household's search holds two windows (from the stop,
 * and from the year both are 65): the smallest ones. Every amount of both would nearly double the roster, and the
 * solve's time with it. One window is never cut. Outside `solverConstants` / `ALL_CONSTANTS`, as the heir bracket above
 * is: it sizes the search and is no calibration threshold the harness reads.
 */
export const solverAmountsPerWindow = sourced(12, {
  citation:
    'Step 7 roster measurement 2026-12-18 (six made-up working couples at their stop year, 4,000 futures, one seed): the 12 smallest amounts per window gave the same three picks as every amount (best odds; cheapest, and most left, within a quarter point of them) on all six, at 101 plans against 185 to 189; 8 per window moved the best-odds pick on one',
  directionalUntilPinned: true,
  directionalKind: 'methodology-substrate',
  note: 'The 12 reach about $250,000 a year or more on all six couples, so what is left out is the very large conversions. Applies only where a roster holds two windows.',
})

/**
 * The odds a still-working household's pick may give up for its goal: a quarter of a point, 1 future in 400 (D1, Briggsy's
 * ruling of 2026-12-18, the finish plan's step 7). Measured first on six working couples: it saved up to $102,000 in lifetime
 * taxes and premiums over odds alone, and every pick kept better odds than the plan as entered; past half a point the middle
 * future ended poorer. A retired household gives up nothing (`docs/decisions/survival-tie-tolerance.md`). Outside
 * `solverConstants`, as {@link solverAssumedHeirBracket} is: a ranking rule, not a calibration threshold.
 */
export const solverWorkingOddsGive = sourced(0.0025, {
  citation: 'docs/decisions/survival-tie-tolerance.md, the 2026-12-18 ruling; measured in docs/plans/features/working-strategy-build-spec.md',
  directionalUntilPinned: false,
  note: 'A share of futures. Compared through `workingTieTolerance`, never bare: survival shares are floats, and a bare 0.0025 refuses a plan exactly 40 futures of 16,000 behind at most counts.',
})

/** {@link solverWorkingOddsGive} as the tolerance a run of `paths` futures compares at: half a future over the ruled count, so
 *  a plan exactly that many behind is always in and one more is always out, whatever the two shares round to. */
export const workingTieTolerance = (paths: number): number => (solverWorkingOddsGive.value * paths + 0.5) / paths

/** Finiteness-FIRST calibration check (insights 008/010/039): a NaN/Infinity/sentinel is
 *  detectably uncalibrated — it must never reach a `> ε` compare. */
export const isCalibrated = (x: number): boolean => Number.isFinite(x) && x > 0

export const solverConstants = {
  solverSelectionTieZ,
  solverMinBPaths,
  solverBFamilySize,
  solverAcaFreshnessWindowDays,
  solverConversionNearTieDemotionSeMultiple,
} as const
