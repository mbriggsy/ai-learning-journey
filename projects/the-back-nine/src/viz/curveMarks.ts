/*
 * src/viz/curveMarks.ts — the D2c odds-ladder marks, PURE (council-decided 2026-06-28; see
 * docs/council-log.md). The producer that feeds the OddsLadder renderer, sited in @viz beside it
 * (like bandData's resolveBandData beside ConfidenceBand) — it imports ONLY @shared/model, so the
 * viz layer can consume it without reaching up into @ui. The date route's secondary "how your
 * work-optional odds shift by WHEN you stop" reads as a DISCRETE integer-rung odds-ladder, NEVER a
 * smooth curve — a spline would manufacture precision the engine (quantized to X-of-10) does not
 * have. This maps each evaluated offset's reading to one ladder mark; the renderer draws
 * dots/lollipops from these, re-deriving nothing (the "UI re-derives nothing" law).
 *
 * THE HONESTY INVARIANTS (each a calm-but-wrong guard the council named; all swept in
 * curveMarks.test.ts across every offset, not just endpoints — insight 029):
 *  - rung = round(qlb·10): the SAME mapping the headline odds use (dateOdds.ts) → the plotted
 *    height and the spoken "X of 10" read ONE number, so plot ≡ text by construction.
 *  - clears (qlb ≥ BANDS.onTrack = 0.85) ⟺ rung ≥ 9, by arithmetic (round(8.5) = 9). The bar is
 *    drawn at the TRUE midpoint {@link BAR_RUNG} = 8.5 (between the highest failing rung 8 and the
 *    lowest clearing rung 9), so "clears vs. dips" reads by POSITION, never by hue (the N=1 reader
 *    is color-blind). The test BINDS 8.5 ≡ BANDS.onTrack·10 so a bar change that broke the
 *    integer-rung "above ⟺ clears" arithmetic fails loudly (insight 033).
 *  - the crown is the engine's DURABLE date (longest clearing suffix, bound to track.offsetYears),
 *    NEVER max(rung): a lucky peak is not a plan (the optimizer's-curse guard, §3c).
 *  - a cleared-then-dipped offset (the non-monotone ACA-cliff signature, R26) is flagged isDip —
 *    it plots ABOVE the bar (it genuinely clears) carrying a worded "doesn't hold" tell: true
 *    geometry, neither hidden/smoothed nor alarmed.
 *  - atCeiling (rung ≥ 10, a ≥ 0.95 bound) must render "better than 9 of 10", NEVER "10 of 10"
 *    (the same defensive clamp the headline odds ride — slots.xOfTen, injected by @ui).
 */
import type { DateTrackOutcome } from '@shared/model'

/** The odds ladder spans rungs 0..10 (the X-of-10 frame). */
export const LADDER_MAX_RUNG = 10

/** The on-track bar's y, drawn at the TRUE midpoint of the highest failing rung (8) and the lowest
 *  clearing rung (9) — NEVER on the rung-9 gridline, so a clearing dot reads visibly ABOVE it and a
 *  failing dot visibly below. Equals BANDS.onTrack·10; the test binds the two so the integer-rung
 *  honesty (clears ⟺ rung ≥ 9) cannot silently drift if the bar moves (insight 033). */
export const BAR_RUNG = 8.5

/** One offset's ladder mark — the honest reading of one evaluated stop-date. The renderer reads
 *  these and re-derives no threshold (clears, the crown, and the non-monotone flags are all the
 *  engine's authority, carried through). */
export interface CurveMark {
  /** The candidate offset AS DISPLAYED — whole years from TODAY (the date = today + offsetYears).
   *  Fresh (elapsed 0) it equals {@link planOffsetYears}; on an aged vault
   *  {@link agedLadderMarks} re-bases it to wall time (council 2026-07-10). */
  readonly offsetYears: number
  /** The engine's own DURABLE plan offset (whole sim-years from the plan's start year) — the
   *  React key and the identity every flag was derived against. Never re-based: display
   *  re-bases, identity doesn't (a re-key would replay the draw-once fade, insight 047). */
  readonly planOffsetYears: number
  /** round(quantizedLowerBound·10) — the published X-of-10 count; the plotted rung and the spoken
   *  odds read this same number (plot ≡ text, dateOdds.ts). */
  readonly rung: number
  /** rung ≥ {@link LADDER_MAX_RUNG} (a ≥ 0.95 bound): render "better than 9 of 10", NEVER a
   *  "10 of 10" certainty mark — the drawer plots it at the top honest rung, not the certainty line. */
  readonly atCeiling: boolean
  /** The engine's per-offset clear/fail (quantized lower bound ≥ the bar). Above {@link BAR_RUNG}
   *  ⟺ this is true, by construction. */
  readonly clears: boolean
  /** A clearing offset that DOESN'T HOLD through the window — the non-monotone ACA-cliff signature
   *  (R26). Plots above the bar (it clears) and wears the "doesn't hold" tell; isDip ⟹ clears. */
  readonly isDip: boolean
  /** This offset is the crowned DURABLE date (the start of the longest clearing suffix), or the stop they typed. At most
   *  one per track; FALSE for every mark on a no-date result. Bound to the engine's crown
   *  (track.offsetYears), never to max(rung). */
  readonly isCrown: boolean
}

/** Map a track's per-offset curve to ladder marks — one per evaluated offset, in engine order
 *  (ascending offset). Pure: reads the engine's outputs (clears, the quantized lower bound, the
 *  crown, the non-monotone flags) and derives no threshold of its own. A no-date track carries no
 *  crown, so every mark's isCrown is false. */
export function curveMarks(track: DateTrackOutcome): readonly CurveMark[] {
  // no-date-in-window carries no crowned offset; the two dated kinds crown track.offsetYears; a typed stop is its own mark,
  // and no year on it "doesn't hold": that is said of a date.
  const typed = track.kind === 'at-typed-stop'
  const crownedOffset = typed ? track.atStop.offsetYears : track.kind === 'no-date-in-window' ? null : track.offsetYears
  const dipped = new Set(typed ? [] : track.nonMonotoneOffsets)
  return track.curve.map((r) => {
    const rung = Math.round(r.quantizedLowerBound * 10)
    return {
      offsetYears: r.offsetYears,
      planOffsetYears: r.offsetYears,
      rung,
      atCeiling: rung >= LADDER_MAX_RUNG,
      clears: r.clears,
      isDip: dipped.has(r.offsetYears),
      isCrown: crownedOffset !== null && r.offsetYears === crownedOffset,
    }
  })
}

/**
 * THE ONE arrived predicate (Act-4 · U17 §S0.1, council wf_f4ced3c8-2f6) — "has this plan
 * stop-year already gone by?" Exported from here and consumed by EVERY surface that gates on
 * it; a re-typed inline compare is the drift that produced the U17 defect (insight 099: the
 * ladder got the guard, the band was the unguarded sibling), and the source-bind pin in
 * `planClockSeam.test.ts` fails if any consumer re-types it.
 *
 * STRICT `<`, and the strictness is load-bearing: at `planOffsetYears === yearsSincePlanBuilt`
 * the stop-year is TODAY — still a real choice, still the hero's own claim — so it is NOT
 * passed (the ladder keeps its "stopping today" crown, `FuckOffDate.test.tsx:212-216`). Only a
 * year strictly BEFORE today is history, and history is not an option an options chart plots.
 *
 * @param planOffsetYears the DURABLE plan offset (whole sim-years from the plan's start year)
 * @param yearsSincePlanBuilt how many calendar years have passed since the plan was BUILT
 *   (0 on every fresh session — the identity, under which nothing is ever passed)
 */
export function offsetHasPassed(planOffsetYears: number, yearsSincePlanBuilt: number): boolean {
  return planOffsetYears < yearsSincePlanBuilt
}

/** Re-base a FRESH mark set to wall time for an AGED vault (council 2026-07-10 — the
 *  two-time-bases family's third sibling; the hero re-derives "years out" from today, so the
 *  ladder must speak the same clock or the giant rosier hero sits over a contradicted ladder).
 *
 *  THE RULING (each clause a named rail):
 *  - DROP already-passed stop-years ({@link offsetHasPassed} — the ONE predicate, never a
 *    re-typed compare): a past year is not a choice — an options chart plots options — and its
 *    odds are counterfactual history computed against build-era balances. FILTER-BEFORE-GEOMETRY:
 *    a negative offset handed to xForOffset silently clamps to the left edge ("today"), a fresh
 *    lie. Trimmed at the ARRAY, so the single-sourced describeMark sentence (aria + scrub)
 *    disappears with the dot — never a CSS-hidden dot an AT user can still reach.
 *  - RE-BASE the survivors' DISPLAY offset to years-from-today (planOffset − yearsSincePlanBuilt);
 *    the boundary planOffset == yearsSincePlanBuilt survives as display 0, "today" (the heroLead
 *    offset-0 precedent). planOffsetYears is untouched — the durable React key.
 *  - IDENTITY (`===`) at yearsSincePlanBuilt ≤ 0: every fresh surface is byte-identical by
 *    REFERENCE (the source-bound rail; every organic save today is same-day).
 *
 *  Input must be a fresh {@link curveMarks} derivation (offsetYears still plan-relative) —
 *  never an already-re-based set (a double re-base would silently shift the clock twice).
 *  The crown-arrived WITHDRAW (the crown has passed ⇒ no ladder at all — never a crownless dot
 *  field) is the MOUNT's law (FuckOffDate); this transform only enforces per-mark honesty.
 *
 *  @param yearsSincePlanBuilt calendar years since the plan was BUILT (U17 §S0.2 — this clock
 *    is anchored on `startCalendarYear`, the BUILD year, NOT on `savedAt`; a re-saver's plan is
 *    years old while their save is minutes old).
 */
export function agedLadderMarks(
  marks: readonly CurveMark[],
  yearsSincePlanBuilt: number,
): readonly CurveMark[] {
  if (yearsSincePlanBuilt <= 0) return marks
  return marks
    .filter((m) => !offsetHasPassed(m.planOffsetYears, yearsSincePlanBuilt))
    .map((m) => ({ ...m, offsetYears: m.planOffsetYears - yearsSincePlanBuilt }))
}

// Moved out of `OddsLadder.tsx` by Act 6's RC0, unchanged.

/** The copy the ladder renders — all injected by @ui (oddsLadderChrome) from copy.ts. The renderer
 *  formats nothing itself: the odds clamp ("better than 9 of 10") and the calm voice live in copy. */
export interface OddsLadderLabels {
  /** Accessible caption for the whole figure (role="img"). */
  readonly caption: string
  /** A rung → its spoken "X of 10" odds (slots.xOfTen, with the never-"10 of 10" ceiling clamp). */
  readonly formatOdds: (rung: number) => string
  /** A household-clock offset → its x-axis tick label (e.g. "today", "6"). */
  readonly formatOffset: (offsetYears: number) => string
  /** The x-axis caption (e.g. "years from now you stop"). */
  readonly xAxisLabel: string
  /** The on-track bar's label (e.g. "on track") — a quiet y-axis-margin anchor beside its bar. */
  readonly barLabel: string
  /** The crown's direct tell (e.g. "your date"). */
  readonly crownLabel: string
  /** A mark → its full worded reading (offset + odds + clears/dips/crown), built in copy. ONE
   *  sentence, TWO channels: the per-dot aria-label AND the hover/scrub readout line. */
  readonly describeMark: (mark: CurveMark) => string
}
