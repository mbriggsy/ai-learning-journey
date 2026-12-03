/**
 * GRADE CALIBRATION (U14 S4) — "just do it" really is robust; "coin-flip" really is a
 * coin-flip; a conversion near-tie is DEMOTED (the council's Q3 amendment).
 *
 * THE GRADE ALGORITHM (all-members rule — grade stability is built in, never bolted on):
 * the winner's advantage is read on EVERY member of the deterministic seedB-derived
 * B-family as the mean of the CRN-PAIRED per-path differences in the decision statistic,
 * with its own member band zB · SE(diffs). `just-do-it` requires EVERY member's margin
 * strictly beyond its band — a single luck-flippable member (a margin inside noise, or a
 * sign flip) forces the conservative `coin-flip` reading. Three additional clauses:
 *
 *  - THE MIN-B FLOOR: a member read on fewer than `solverMinBPaths` paths is REFUSED
 *    (thrown) — the margin-vs-band decision must not itself be noise.
 *  - THE CONVERSION-NEAR-TIE DEMOTION (supersession item 7a): the difference-keyed grade's
 *    common-mode shape-bias cancellation is ASYMMETRIC — conversion front-loads balance
 *    reduction, so the non-cancelling i.i.d.-lognormal residual FLATTERS conversion exactly
 *    in the near-tie regime (market-model §3–§5). A converting winner is read against the
 *    closest plan that converts nothing: the runner-up when it converts nothing, otherwise
 *    (survival axis only, solver 18, council wf_61a00a4d-cc4) the best-ranked scored candidate
 *    that converts nothing in the shipped selection order, as well as the runner-up. Any member
 *    margin against that plan below the calibrated SE-multiple (for that comparator, also any margin
 *    at or below zero, so an exact tie with SE 0 demotes) grades `coin-flip` even if every band is
 *    cleared. It can only demote: the crown, the runner-up, the ranking, the multiple
 *    and the tie tolerance are untouched, and where the runner-up already converts nothing the
 *    grade is byte-identical to the runner-up-only rule.
 *  - THE DISPLAY-TENTH RECONCILIATION (S4.4): a survival advantage that rounds below one
 *    display tenth must not render an unchanged `X of 10` under `just-do-it` — when the
 *    winner's and runner-up's displayed tenths agree on ANY member, the grade carries
 *    `subTenthCollapse: true`. The surface once routed it into the no-change state; since
 *    milestone 2's review, round 3 (2026-11-25), it takes S4.4's other remedy, the finer
 *    figure: the hero is a dollar delta against the household's own plan, and the flag (which
 *    never compares that plan) routes nothing (`recommendationView.ts`).
 *
 * FRESH-DRAW PROTOCOL (documented where the machinery lives): seed-set B + every threshold
 * here are used-once-per-release and re-drawn on any change to the candidate set or the
 * thresholds; the N=1 cold-read may revise tone, NEVER these numbers against B outputs.
 *
 * THE SUBSTRATE DISCLOSURE SEAM (S4.5, insight 048): the grade output carries the
 * machine-readable directional-substrate flag composed by a PURE exported function — U16
 * renders the shape-limitation note ADJACENT in the same DOM lockup as the grade, and the
 * seam is testable without a render path.
 */
import type { SimulationParams } from '@shared/model'
import {
  isCalibrated,
  solverBFamilySize,
  solverConversionNearTieDemotionSeMultiple,
  solverMinBPaths,
  solverSelectionTieZ,
} from '@engine/constants'
import { quantizeSurvival, xOfTenClamp } from '@engine/confidence'
import { acaRegimeReachable } from '@engine/acaRegime'
import { solverCandidateId, type CandidateStrategy } from '../solver/candidates'
import {
  afterTaxBequestPerPath,
  evaluateCandidates,
  lifetimeAllInCostPerPath,
  rankCandidates,
  type CandidateOutcome,
  type OracleGoal,
} from './evaluate'
import { deriveBFamilyMember, deriveSeedB, survivalIndicators } from './heldOutSeed'
import { onlyResult, runEvalSync, type EvalSteps } from './evalSteps'

export type Grade = 'just-do-it' | 'coin-flip'

/**
 * A grade could not be READ because the B-family it was handed is too thin to decide on — the min-B
 * per-member path floor, or a family that is not the full m-member set. This is a CALM, EXPECTED
 * shortfall (a base below the calibrated floor), NOT a programming error: the caller demotes it to a
 * NAMED `gradeUnavailable`. A TYPED class (not a bare Error) so solve.ts's catch can narrow to EXACTLY
 * this — every other throw here (the demotion-axis guard, a non-finite difference, the uncalibrated
 * sentinel) is a fail-closed defect that must stay LOUD, never laundered into a calm unavailable.
 */
export class GradeFloorRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GradeFloorRefusal'
  }
}

/** The axis the grade's per-path differences are measured in. `survival` (the on-track headline)
 *  and `pay-less-tax` (the surplus dollar axis) are the U14 live-binding axes; `leave-more` is the
 *  U15 objective-wiring axis (assembled per-solve in solve.ts with the heir bracket, decided HERE).
 *  The demotion margin is calibrated ONLY in survival-fraction units, so any non-survival axis with
 *  a conversion winner over a non-conversion runner-up is UNCALIBRATED (fail-closed). */
export type GradeStatistic = 'survival' | 'pay-less-tax' | 'leave-more'

export interface MemberMargin {
  readonly margin: number
  /** The raw per-member CRN-paired-difference standard error — the demotion width's unit
   *  (the Q4d SE-multiple reads THIS; `band` is its z-scaled tie form). */
  readonly se: number
  readonly band: number
  readonly beyondBand: boolean
  readonly paths: number
}

export interface GradeResult {
  readonly grade: Grade
  /** The winner's margins over the RUNNER-UP, one per B-family member (the shown pair; never the
   *  no-conversion comparator's, which feed `demotionFired` alone). */
  readonly memberMargins: readonly MemberMargin[]
  /** The conversion-near-tie demotion fired: a converting winner sat inside the SE-multiple of a plan
   *  that converts nothing on some member (for the comparator, also at or below a zero margin) — the
   *  runner-up when it converts nothing, or (survival axis, a converting runner-up) the best-ranked scored
   *  candidate that converts nothing. So `demotionFired` with every member of `memberMargins` beyond its
   *  band means the close call is on whether to convert at all: against the runner-up when the runner-up
   *  converts nothing, otherwise against that other plan — never a pair inside the noise. WHICH plan that was
   *  rides the solve payload (`SolveRecommendation.noConversionComparator`, council wf_be96737b-9a7) so the hinge
   *  line can name it: on `health` it is a different order from the winner, not "the winner minus its
   *  conversion" (on `order` it is exactly that, the runner-up). This flag alone does not say which. */
  readonly demotionFired: boolean
  /** True when the winner's advantage over the runner-up clears the bands but rounds below one
   *  display tenth. Recorded with the grade; no surface routes on it (see the header's S4.4 bullet). */
  readonly subTenthCollapse: boolean
}

/** The displayed tenth — READ from the confidence pipeline's own exported pieces (quantize →
 *  the canonical {@link xOfTenClamp} honesty clamp; the U14 review fold killed the re-typed
 *  mirror — one formula, one home, no drift-pin obligation). */
export const displayTenth = (survival: number): number => xOfTenClamp(quantizeSurvival(survival))

/** One member's margin + band from its CRN-paired per-path differences (B-side). */
function memberMargin(pairedDiffs: readonly number[], minPaths: number): MemberMargin {
  const n = pairedDiffs.length
  if (n < minPaths) {
    throw new GradeFloorRefusal(
      `[gradeCalibration] a B-family member read on ${n} paths is below the ${minPaths}-path floor — ` +
        `the margin decision would itself be noise (refused, never averaged)`,
    )
  }
  let sum = 0
  for (const d of pairedDiffs) {
    if (!Number.isFinite(d)) throw new Error('[gradeCalibration] non-finite paired difference (insight 010)')
    sum += d
  }
  const margin = sum / n
  let ss = 0
  for (const d of pairedDiffs) ss += (d - margin) * (d - margin)
  const se = Math.sqrt(ss / (n - 1) / n)
  const band = solverSelectionTieZ.value * se
  return { margin, se, band, beyondBand: margin > band, paths: n }
}

export interface GradeOnFamilyInputs {
  /** Per-member CRN-paired per-path differences (winner − runner-up, oriented so POSITIVE
   *  means the winner is better) in the decision statistic. */
  readonly family: ReadonlyArray<readonly number[]>
  /** The decision statistic the family's differences are measured IN — the demotion margin
   *  is calibrated in SURVIVAL-FRACTION units (solver.ts), so a conversion-winner near-tie
   *  on any other axis REFUSES rather than silently comparing dollars to 0.02 (U14 fold).
   *  `leave-more` joins as a valid PURE-DECISION axis (U15 §S5 — the objective wiring the harness
   *  deferred): `gradeOnFamily` decides its grade from a caller-assembled after-tax-bequest family
   *  (solve.ts owns the per-solve heir-bracket assembly; the DECISION stays this one home). Note the
   *  live-binding {@link gradeRecommendation} still refuses leave-more — it calls {@link pairedDecisionDiffs}
   *  with NO heir bracket (its statistic union excludes leave-more), so the per-solve IRD discount is
   *  absent and the named refusal fires; solve.ts passes the bracket and grades leave-more through THIS. */
  readonly statistic: GradeStatistic
  readonly winnerHasConversion: boolean
  readonly runnerUpHasConversion: boolean
  /** Per-member CRN-paired per-path differences (winner − the best-ranked scored candidate that
   *  converts nothing, winner-positive, the SAME member seeds as `family`) — the second operand of
   *  the conversion-near-tie demotion (solver 18). Supplied ONLY where
   *  {@link noConversionComparatorApplies} holds (survival axis, both the winner and the runner-up
   *  convert); supplied anywhere else it is a caller bug and throws. Absent ⇒ today's runner-up-only
   *  rule (no such candidate, or the test cannot apply). */
  readonly noConversionFamily?: ReadonlyArray<readonly number[]>
  /** Supplied when the decision statistic is survival — enables the display-tenth clause. */
  readonly displayReads?: ReadonlyArray<{ readonly winnerSurvival: number; readonly runnerUpSurvival: number }>
  /** TEST-SEAM ONLY (insight 048): the synthetic arms drive small vectors; the live binding
   *  never passes this — the calibrated floor governs. */
  readonly minPathsOverride?: number
}

/**
 * The demotion-axis CONDITION, ONE home (U14 fold; re-derived under the Q4d SE-multiple): the
 * demotion width is dimensionless (a multiple of the member's own SE), but its CALIBRATION CLASS
 * was measured on the SURVIVAL axis only (the Medicare-bearing post-flip worlds, 2026-07-19) —
 * the shape residual the demotion guards manifests per-axis, so a conversion-winner near-tie on
 * a dollar statistic is UNCALIBRATED (fail-closed), never silently compared against a
 * survival-measured multiple. `true` ⇒ the demotion axis is calibrated for this (statistic,
 * winner/runner-up conversion) triple; `false` ⇒ fail-closed.
 *
 * EXPORTED (U15 §S4.5) as the SINGLE source of the condition: {@link assertDemotionAxisCalibrated}
 * throws on it (the grade path's fail-closed guard), and `select.ts`'s solve path READS it to route
 * the same refusal to a STRUCTURED withheld state (never an uncaught worker throw) — one condition,
 * two enforcement shapes, no re-typed boolean to drift.
 */
export function demotionAxisCalibrated(
  statistic: GradeStatistic,
  winnerHasConversion: boolean,
  runnerUpHasConversion: boolean,
): boolean {
  return !(winnerHasConversion && !runnerUpHasConversion && statistic !== 'survival')
}

/** The demotion-axis guard, ONE home (U14 fold) — the THROWING shape of {@link demotionAxisCalibrated}.
 *  Called by the live binding BEFORE the expensive family evaluation, and again at the pure seam
 *  (no bypass). `select.ts` uses the boolean predicate instead, to route to a structured withheld
 *  state rather than throw. */
function assertDemotionAxisCalibrated(
  statistic: GradeStatistic,
  winnerHasConversion: boolean,
  runnerUpHasConversion: boolean,
): void {
  if (!demotionAxisCalibrated(statistic, winnerHasConversion, runnerUpHasConversion)) {
    throw new Error(
      `[gradeCalibration] the conversion-near-tie demotion SE-multiple is calibrated on the SURVIVAL ` +
        `axis only — a '${statistic}' conversion-winner near-tie needs its own calibrated width ` +
        `(U15's objective wiring); refusing rather than silently skipping the demotion (burned/062)`,
    )
  }
}

/**
 * WHEN the conversion-near-tie demotion also reads the best-ranked plan that converts nothing (solver
 * 18, council wf_61a00a4d-cc4), ONE home: the winner converts, the runner-up converts too (so the
 * runner-up-only rule has no plan that converts nothing to read), and the axis is SURVIVAL — the only
 * axis the SE-multiple was calibrated on. On a dollar axis this is `false`, so the comparator is never
 * evaluated, never throws and never withholds; {@link demotionAxisCalibrated} and `select.ts`'s
 * withhold stay keyed on the runner-up alone. Both grade callers gate their extra evaluation on THIS,
 * and {@link gradeOnFamily} refuses a comparator family supplied where it is `false`.
 */
export function noConversionComparatorApplies(
  statistic: GradeStatistic,
  winnerHasConversion: boolean,
  runnerUpHasConversion: boolean,
): boolean {
  return statistic === 'survival' && winnerHasConversion && runnerUpHasConversion
}

/** The PURE grade decision (the live binding is {@link gradeRecommendation}). */
export function gradeOnFamily(inputs: GradeOnFamilyInputs): GradeResult {
  const familySize = solverBFamilySize.value
  if (!isCalibrated(familySize) || inputs.family.length !== familySize) {
    throw new GradeFloorRefusal(
      `[gradeCalibration] the grade runs over the FULL ${familySize}-member B-family (got ${inputs.family.length}) — ` +
        `a partial family is not a stability check`,
    )
  }
  const minPaths = inputs.minPathsOverride ?? solverMinBPaths.value
  const memberMargins = inputs.family.map((diffs) => memberMargin(diffs, minPaths))
  const allBeyond = memberMargins.every((m) => m.beyondBand)

  // The second operand (solver 18): the winner against the best-ranked scored plan that converts
  // nothing, read only where the runner-up converts too. A family handed in where the test cannot
  // apply, or not over the same full member set, is a caller bug — refused loud, never ignored.
  const comparatorApplies = noConversionComparatorApplies(inputs.statistic, inputs.winnerHasConversion, inputs.runnerUpHasConversion)
  if (inputs.noConversionFamily !== undefined) {
    if (!comparatorApplies) {
      throw new Error(
        '[gradeCalibration] a no-conversion comparator family was supplied where the test cannot apply ' +
          `(statistic '${inputs.statistic}', winner converts ${String(inputs.winnerHasConversion)}, runner-up converts ` +
          `${String(inputs.runnerUpHasConversion)}) — the caller must gate on noConversionComparatorApplies`,
      )
    }
    if (inputs.noConversionFamily.length !== inputs.family.length) {
      throw new Error(
        `[gradeCalibration] the no-conversion comparator family has ${inputs.noConversionFamily.length} members, the ` +
          `grade family ${inputs.family.length} — it must be read on the SAME member seeds`,
      )
    }
  }
  const comparatorMargins =
    inputs.noConversionFamily !== undefined ? inputs.noConversionFamily.map((diffs) => memberMargin(diffs, minPaths)) : undefined

  // The Q4d SE-MULTIPLE demotion (the trend sourcing unit — scale-free by ruling): a conversion
  // winner is demoted when ANY family member's margin sits inside `multiple × its own SE` (the
  // per-member form is the conservative translation of the old absolute compare — one member
  // inside its demotion width is enough caution). The SE is the member's own CRN-paired
  // difference SE, already computed for the band — no second constant (U15 Q3's discipline).
  // The operand is the closest plan that converts nothing: the runner-up when it converts nothing,
  // and since solver 18 the comparator family when the runner-up converts. An OR: it can only demote.
  const demotionSeMultiple = solverConversionNearTieDemotionSeMultiple.value
  const demotionApplies = inputs.winnerHasConversion && !inputs.runnerUpHasConversion
  assertDemotionAxisCalibrated(inputs.statistic, inputs.winnerHasConversion, inputs.runnerUpHasConversion)
  if ((demotionApplies || comparatorMargins !== undefined) && !isCalibrated(demotionSeMultiple)) {
    throw new Error(
      '[gradeCalibration] the conversion-near-tie demotion SE-multiple is UNCALIBRATED (sentinel) — ' +
        'the token refuses upstream; refusing to grade a conversion winner here too (burned/062)',
    )
  }
  // The runner-up rule is solver 17's test, byte for byte. The comparator's adds `margin <= 0`: on an
  // EXACT tie (the winner and the plan that converts nothing identical on every path of a member, so
  // margin 0 and SE 0) `0 < k · 0` is false, and the strongest tie with a plan that converts nothing
  // would grade a confident lean — the calm-but-wrong case this test exists to close.
  const runnerUpInsideWidth = (margins: readonly MemberMargin[]): boolean =>
    isCalibrated(demotionSeMultiple) && margins.some((m) => m.margin < demotionSeMultiple * m.se)
  const comparatorInsideWidth = (margins: readonly MemberMargin[]): boolean =>
    isCalibrated(demotionSeMultiple) && margins.some((m) => m.margin <= 0 || m.margin < demotionSeMultiple * m.se)
  const demotionFired =
    (demotionApplies && runnerUpInsideWidth(memberMargins)) ||
    (comparatorMargins !== undefined && comparatorInsideWidth(comparatorMargins))

  const subTenthCollapse =
    allBeyond &&
    !demotionFired &&
    inputs.displayReads !== undefined &&
    inputs.displayReads.some((r) => displayTenth(r.winnerSurvival) === displayTenth(r.runnerUpSurvival))

  return {
    grade: allBeyond && !demotionFired ? 'just-do-it' : 'coin-flip',
    memberMargins,
    demotionFired,
    subTenthCollapse,
  }
}

// ---- The live binding: run the B-family through the real engine -----------------------------

export interface GradeRecommendationResult extends GradeResult {
  readonly seedB: number
  readonly familySeeds: readonly number[]
}

/**
 * Winner-positive CRN-paired per-path DECISION differences (POSITIVE ⇒ the winner is better) — the
 * ONE home (U15 §S5 fold: solve.ts's private twin was DELETED and imports THIS; the winner-positive
 * sign convention now lives in exactly one place — the M3 sign-inversion class the architecture guards).
 *  - survival:       winner − runner survival indicators;
 *  - pay-less-tax:   runner − winner lifetime ALL-IN cost (`lifetimeAllInCostPerPath` — income tax + net
 *                    ACA premium + Medicare; winner-positive ⇒ the winner COSTS LESS all-in). Its mean is
 *                    the displayed delta (`deltaSkewFor`'s linearity contract), so it must be the ranked
 *                    statistic's own vector, never income tax alone;
 *  - leave-more:     winner − runner after-tax-to-heirs bequest at the per-solve heir bracket (the
 *                    IRD discount the harness deferred — winner-positive ⇒ the winner LEAVES MORE).
 * The two leave-more throws are the burned/062 named refusals (no silent default): an absent heir
 * bracket and an absent tax-aware run each REFUSE loud.
 */
export function pairedDecisionDiffs(
  winner: CandidateOutcome,
  runner: CandidateOutcome,
  statistic: GradeStatistic,
  heirBracket?: number,
): readonly number[] {
  if (winner.kind !== 'scored' || runner.kind !== 'scored') {
    throw new Error('[gradeCalibration] grading requires two SCORED candidates (an infeasible candidate never grades)')
  }
  // EXHAUSTIVE switch + never-guard (the tier2 idiom): a future GradeStatistic member fails tsc HERE,
  // never falling through to the leave-more arm (the sign-inversion class).
  switch (statistic) {
    case 'survival': {
      const w = survivalIndicators(winner.distribution)
      const r = survivalIndicators(runner.distribution)
      return w.map((x, i) => x - r[i]!)
    }
    case 'pay-less-tax': {
      const wVec = lifetimeAllInCostPerPath(winner.distribution)
      const rVec = lifetimeAllInCostPerPath(runner.distribution)
      if (wVec === undefined || rVec === undefined) {
        throw new Error('[gradeCalibration] a pay-less-tax grade requires tax-aware runs (burned/062)')
      }
      // Winner-positive: the winner COSTS LESS all-in, so runner − winner.
      return wVec.map((w, i) => rVec[i]! - w)
    }
    case 'leave-more': {
      // Winner-positive = winner LEAVES MORE, so winner − runner. The heir bracket is the per-solve
      // IRD discount (the reason the harness deferred this to U15's objective wiring).
      if (heirBracket === undefined) {
        throw new Error('[gradeCalibration] a leave-more grade requires a declared heir bracket (burned/062)')
      }
      const wVec = afterTaxBequestPerPath(winner.distribution, heirBracket)
      const rVec = afterTaxBequestPerPath(runner.distribution, heirBracket)
      if (wVec === undefined || rVec === undefined) {
        throw new Error('[gradeCalibration] a leave-more grade requires tax-aware runs (burned/062)')
      }
      return wVec.map((w, i) => w - rVec[i]!)
    }
    default: {
      const _exhaustive: never = statistic
      throw new Error(`[gradeCalibration] pairedDecisionDiffs: unknown statistic ${String(_exhaustive)} — declare its decision vector`)
    }
  }
}

/** The no-conversion comparator handed to a grade caller must convert nothing (a caller bug otherwise —
 *  the demotion's whole point is a plan that converts NOTHING). One home for both grade callers. */
export function assertNoConversionComparator(comparator: CandidateStrategy | undefined): void {
  if (comparator !== undefined && comparator.conversion !== null) {
    throw new Error('[gradeCalibration] the no-conversion comparator converts — it must be a plan that converts nothing')
  }
}

/**
 * Grade a winner against its runner-up on the deterministic B-family (the real engine, the
 * shared apply seam, the calibrated floors — no overrides). `statistic` picks the decision
 * axis; `'survival'` also engages the display-tenth clause. `noConversionComparator` is the
 * best-ranked scored candidate that converts nothing in the shipped selection order (solver 18):
 * evaluated on the SAME member seeds, CRN-paired with the winner, only where
 * {@link noConversionComparatorApplies} holds — elsewhere it is never evaluated.
 */
export function gradeRecommendation(opts: {
  readonly base: SimulationParams
  readonly winner: CandidateStrategy
  readonly runnerUp: CandidateStrategy
  readonly seedA: number
  readonly statistic: 'survival' | 'pay-less-tax'
  readonly noConversionComparator?: CandidateStrategy
}): GradeRecommendationResult {
  const { base, winner, runnerUp, seedA, statistic, noConversionComparator } = opts
  // Fail BEFORE the expensive family evaluation: the demotion axis must be calibrated for
  // this statistic (the guard's one home — gradeOnFamily re-checks at the pure seam).
  assertDemotionAxisCalibrated(statistic, winner.conversion !== null, runnerUp.conversion !== null)
  assertNoConversionComparator(noConversionComparator)
  const comparator =
    noConversionComparator !== undefined &&
    noConversionComparatorApplies(statistic, winner.conversion !== null, runnerUp.conversion !== null)
      ? noConversionComparator
      : undefined
  const seedB = deriveSeedB(seedA)
  const familySize = solverBFamilySize.value
  const familySeeds = Array.from({ length: familySize }, (_, i) => deriveBFamilyMember(seedB, i))
  const family: Array<readonly number[]> = []
  const noConversionFamily: Array<readonly number[]> = []
  const displayReads: Array<{ winnerSurvival: number; runnerUpSurvival: number }> = []
  for (const seed of familySeeds) {
    // One call per member: each candidate simulates on its own (`evaluateCandidates` is a per-candidate
    // map on one seed), so adding the comparator moves neither the winner's nor the runner-up's outcome.
    const [w, r, c] = evaluateCandidates(base, comparator !== undefined ? [winner, runnerUp, comparator] : [winner, runnerUp], seed)
    family.push(pairedDecisionDiffs(w!, r!, statistic))
    if (c !== undefined) noConversionFamily.push(pairedDecisionDiffs(w!, c, statistic))
    if (statistic === 'survival' && w!.kind === 'scored' && r!.kind === 'scored') {
      displayReads.push({ winnerSurvival: w!.score.survival, runnerUpSurvival: r!.score.survival })
    }
  }
  const result = gradeOnFamily({
    family,
    statistic,
    winnerHasConversion: winner.conversion !== null,
    runnerUpHasConversion: runnerUp.conversion !== null,
    ...(comparator !== undefined ? { noConversionFamily } : {}),
    ...(statistic === 'survival' ? { displayReads } : {}),
  })
  return { ...result, seedB, familySeeds }
}

// ---- The named-driver sensitivity probe (S4.2) ----------------------------------------------

export interface NamedDriverProbe {
  readonly name: string
  readonly transform: (base: SimulationParams) => SimulationParams
}

/** Flip the enhanced-subsidies toggle (absent ⇔ the statutory regime — never an explicit `false`). */
const flipEnhancedSubsidies = (base: SimulationParams): SimulationParams => {
  const { enhancedSubsidies: prior, ...rest } = base.overlay!
  return { ...base, overlay: { ...rest, ...(prior === true ? {} : { enhancedSubsidies: true }) } }
}

/** The built-in ACA-regime probe: flip the enhanced-subsidies toggle — only where the regime can
 *  reach the run (`acaRegimeReachable`: healthcare on AND a positive ACA enrolled premium in some
 *  year). Everywhere else the flipped world is byte-identical to the base, so the probe declares
 *  itself inapplicable (returns `base`, the `probed === base` arm below) instead of re-searching the
 *  whole roster to re-crown the same winner — a third of a Medicare-only solve (2026-10-03). ⚠️ If
 *  the probe ever RE-ENUMERATES the roster per world, `solveAnchor.ts` reads the regime (the ACA
 *  cliff anchor) and this inertness proof no longer covers it. */
export const ACA_ENHANCED_PROBE: NamedDriverProbe = {
  name: 'aca-enhanced-subsidies',
  transform: (base) => (acaRegimeReachable(base.overlay) ? flipEnhancedSubsidies(base) : base),
}

/** TEST-SEAM ONLY — the probe's guard before 2026-10-03 (healthcare on ⇒ flip, priced ACA or not):
 *  the solve-payload identity gate's legacy arm (`SolveRequest._probeEveryHealthcareWorld`), kept
 *  executable so the shipped guard stays proven against it. Never in a live probe list. */
export const ACA_ENHANCED_PROBE_HEALTHCARE_GUARD: NamedDriverProbe = {
  name: 'aca-enhanced-subsidies',
  transform: (base) => (base.overlay?.healthcareEnabled === true ? flipEnhancedSubsidies(base) : base),
}

export interface NamedDriverProbeOpts {
  readonly base: SimulationParams
  readonly candidates: readonly CandidateStrategy[]
  readonly goal: OracleGoal
  readonly tieTolerance: number
  readonly seed: number
  readonly heirBracket?: number
  readonly probes?: readonly NamedDriverProbe[]
  /** Optional INJECTED crown function (U15 §S4.2 fold): when supplied it replaces the internal
   *  rankCandidates-based crownOf ENTIRELY, so the probe reflects the SHIPPED selection path
   *  (shrinkage + the withhold arm), not the raw argmax — a probe that flips the raw argmax but NOT
   *  the shrunk crown (or vice versa) would otherwise name a driver the user never sees. Absent ⇒ the
   *  built-in rankCandidates crown stands (U14's calibration tests keep exercising the probe mechanism). */
  readonly crownFor?: (params: SimulationParams) => string
  /** Optional SHIPPED baseline crown: when supplied, skip computing crownOf(base) and use it (the
   *  caller already knows the shipped crown — the selection winner's id — so a full base re-evaluation
   *  is redundant). Must be produced by the SAME crown authority as `crownFor` to compare meaningfully. */
  readonly baselineCrown?: string
}

/**
 * Re-rank the candidates under each probe; the FIRST probe whose world flips the crown is
 * the named driver ("depends on whether enhanced ACA subsidies return"). A near-tie no
 * probe can flip carries the `sampling-noise-near-tie` sentinel — never a fabricated cause.
 * Synchronous: {@link namedDriverProbeSteps} through the lazy sync driver.
 */
export function namedDriverProbe(opts: NamedDriverProbeOpts): { readonly driver: string } {
  const { crownFor } = opts
  return runEvalSync(
    namedDriverProbeSteps({
      ...opts,
      ...(crownFor !== undefined
        ? {
            // eslint-disable-next-line require-yield -- an injected SYNC crown evaluates on its own
            crownForSteps: function* (params: SimulationParams): EvalSteps<string> {
              return crownFor(params)
            },
          }
        : {}),
    }),
  )
}

/**
 * The probe as an evaluation STAGE (`evalSteps.ts`): each probed world's crown is itself a stage
 * (`crownForSteps` — the solve injects its shipped search + selection), run LAZILY, one probe at a
 * time and in order, so the first flipping probe still returns before a later one is evaluated.
 * `crownFor` (sync) is ignored here — {@link namedDriverProbe} adapts it into `crownForSteps`.
 */
export function* namedDriverProbeSteps(
  opts: NamedDriverProbeOpts & { readonly crownForSteps?: (params: SimulationParams) => EvalSteps<string> },
): EvalSteps<{ readonly driver: string }> {
  const { base, candidates, goal, tieTolerance, seed, heirBracket } = opts
  const probes = opts.probes ?? [ACA_ENHANCED_PROBE]
  const crownOf =
    opts.crownForSteps ??
    function* (params: SimulationParams): EvalSteps<string> {
      const outcomes = onlyResult(yield [{ base: params, candidates, seed, opts: { heirBracket } }])
      const ranked = rankCandidates(outcomes, goal, tieTolerance)
      const top = ranked[0]
      if (top === undefined) throw new Error('[gradeCalibration] namedDriverProbe: empty candidate set')
      // The §S0.4 provenance-injective id (never the lossy pre-provenance `policy:amount` — two
      // custom orders would collide, and it drifts from the shipped arm ids the payload writes).
      return solverCandidateId(top.candidate)
    }
  const baseline = opts.baselineCrown ?? (yield* crownOf(base))
  for (const probe of probes) {
    const probed = probe.transform(base)
    if (probed === base) continue // the probe declared itself inapplicable to this world
    if ((yield* crownOf(probed)) !== baseline) return { driver: probe.name }
  }
  return { driver: 'sampling-noise-near-tie' }
}

// ---- The substrate disclosure seam (S4.5) ---------------------------------------------------

export interface ShapeDisclosure {
  /** Machine-readable: the grade's LEVEL rides still-directional methodology substrate —
   *  U16 renders the shape-limitation note ADJACENT in the same DOM lockup as the grade. */
  readonly directionalLevel: boolean
  readonly substrateKeys: readonly string[]
}

/** Pure composition (insight 048 — never inlined in an undrivable render path). */
export function composeShapeDisclosure(disclosedDirectional: readonly string[]): ShapeDisclosure {
  return {
    directionalLevel: disclosedDirectional.length > 0,
    substrateKeys: [...disclosedDirectional].sort(),
  }
}
