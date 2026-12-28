/**
 * `acaRegime.ts` — can the ACA REGIME (`overlay.enhancedSubsidies`) reach ANY simulated quantity of a
 * run? ONE rule, two consumers (the solve-time build, 2026-10-03):
 *
 *  - the named-driver probe's INERTNESS gate (`validation/gradeCalibration.ts` `ACA_ENHANCED_PROBE`):
 *    when false, the probe's enhanced-regime world is byte-identical to the base world, so its full
 *    two-seed re-search (a third of a Medicare-only solve) could only re-crown the base winner;
 *  - the intake's "did THIS run price the ACA discount?" (`intakeMap.ts` `acaPricedOverlayArm`), which
 *    decides the ACA disclosures — the same question of the plan's own years ({@link planReachesDiscount}), so one rule.
 *
 * A LEAF on purpose: a type-only import, no runtime dependency, so the intake layer reaches it without
 * pulling the overlay machinery into the main bundle.
 *
 * EXACT, NOT APPROXIMATE. The regime flag picks WHICH applicable-% table `taxOverlay.ts`'s `acaTable`
 * holds, and the table's CONTENTS are read in exactly two places there, both behind a finite POSITIVE
 * `enrolledPremium[t]`, the run's own or one future's (`OverlayParams.coverByFuture`): the ACA-cliff rail (`acaTable.cliffFplFraction` → `cliffMagiFor`, the
 * bracket-fill ceiling) and the priced ACA year (`solveAcaFundedGross(…, acaTable, …)`). Every other
 * `acaTable !== undefined` read is a bare healthcare-on gate, identical under both regimes. So with no
 * finite positive premium in any year, the flag reaches nothing. The pre-65 clause both sites ALSO carry
 * is deliberately NOT mirrored here: dropping it only over-approximates "reachable" (the probe still
 * runs), which keeps the rule sound if either site's age gate ever changes.
 *
 * ⚠️ EDIT TOGETHER: a new read of the table's contents, or of `enhancedSubsidies`, that is not behind a
 * positive enrolled premium makes this rule UNSOUND — the probe would skip a world that can flip the
 * crown and name the sampling-noise sentinel instead of the ACA driver. `acaProbeInertness.test.ts`
 * holds a census of both read sets and reds on a new one.
 *
 * Since 2026-12-24 a year can charge a premium with no table read at all: a run that carries `preMedicareCover` skips both
 * sites' limit in a year with a $0 benchmark ({@link discountRulesInYear}). The solve still takes the table there, and at a $0
 * benchmark its answer is the full premium under either table, so the flag reaches nothing in such a year.
 *
 * PURE (engine-purity lint) — a function of the overlay alone.
 */
import type { OverlayParams } from '@shared/model'

export function acaRegimeReachable(overlay: OverlayParams | undefined): boolean {
  return planReachesDiscount(overlay) || (overlay?.healthcareEnabled === true && aloneOnMarketplace(overlay))
}

/** The same question of the plan's own years, the ones it has when nobody passes: what a page says the run prices. A worker's early
 *  death can open marketplace cover on that future alone; the pages speak of the plan, and the probe above must not miss it. */
export function planReachesDiscount(overlay: OverlayParams | undefined): boolean {
  return overlay?.healthcareEnabled === true && (overlay.enrolledPremium ?? []).some((e, t) => discountRulesInYear(e, overlay.slcsp?.[t], overlay.preMedicareCover))
}

/** Can a future with a death reach the discount though the run's own list never does? One left on their own buys cover from their own
 *  stop, or from the death where that is later, and a first death can fall in any year from 1. */
function aloneOnMarketplace(overlay: OverlayParams): boolean {
  const inputs = overlay.coverByFuture
  return (inputs?.parts ?? []).some((part, i) =>
    part.marketplacePremium.some((price, t) => t >= Math.max(1, inputs!.people[i]!.coverOffset) && price > 0 && (part.marketplaceBenchmark[t] ?? 0) > 0),
  )
}

/**
 * Do the marketplace discount's rules (its limit, its table) reach a year that charges `enrolled`? THE ONE HOME of the
 * question: the year loop, the solver's anchors, the line picker and {@link acaRegimeReachable} all ask it here.
 *  - No `preMedicareCover` on the run: everyone under 65 is on the marketplace, so any charged year, a typed $0 benchmark
 *    included (such a plan has always kept the limit, and keeps its bytes).
 *  - With it, a year with a $0 benchmark is one where nobody can get the discount: a former employer's plan, COBRA, or
 *    someone who could join the plan at work. The premium is still charged, in full; no limit is worth staying under.
 */
export function discountRulesInYear(enrolled: number | undefined, slcsp: number | undefined, cover: OverlayParams['preMedicareCover']): boolean {
  return enrolled !== undefined && Number.isFinite(enrolled) && enrolled > 0 && (cover === undefined || (slcsp ?? 0) > 0)
}
