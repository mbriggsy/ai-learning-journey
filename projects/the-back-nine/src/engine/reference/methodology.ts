/**
 * Engine methodology defaults — return moments + the survivor-spending ratio.
 *
 * These are ENGINE methodology, NOT dated tax/health law, so they live HERE and not
 * in src/engine/constants/ (the spine is tax-free and reads nothing from the tax
 * constants module; this is the separate methodology-default layer the spine reads —
 * findings §Strand 4). Every figure is `Sourced` with the same provenance discipline
 * (citation + directionalUntilPinned) and is fully user-overridable at the params
 * boundary — the engine itself injects nothing.
 *
 * TWO distinct moment sets (do NOT conflate — findings §Strand 4):
 *  - validationMarket — historically-calibrated (Ibbotson SBBI), used ONLY by the
 *    Mode-B MC-band test so MC reproduces Trinity-comparable behavior and lands
 *    high-80s–~90% (below the 95% historical anchor). NEVER the production default.
 *  - productionMarket — deliberately conservative high-CAPE (Pfau/Kitces), the
 *    real-user default, yielding the ~3–3.5% safe-rate band.
 *
 * All moments are REAL (inflation-adjusted), SIMPLE-space arithmetic; the engine
 * converts simple→log internally (rng.toLogMoments) — the σ²/2 drag handled once,
 * the simple/log σ mix forbidden (findings §Strand 4 landmine).
 */
import { sourced, type Sourced } from '@engine/constants/types'
import type { MarketAssumptions } from '@shared/model'

/**
 * Historically-calibrated moments (Ibbotson SBBI 1926→, REAL arithmetic). Stocks
 * real ≈ 8.8% / σ ≈ 19.8%; intermediate-term government bonds real ≈ 2.2% / σ ≈
 * 5.6%; ρ ≈ 0. Cross-check: this blends to a 50/50 real ≈ 5.5% / σ ≈ 10.3%, which
 * matches Pfau's independently-cited 5.6% / 10.6% for a 50/50 portfolio — so a
 * 4%/30yr MC on these lands in the high-80s–~90% band, below Trinity's 95%.
 */
export const validationMarket: Sourced<MarketAssumptions> = sourced(
  {
    stock: { mean: 0.088, stdDev: 0.198 },
    bond: { mean: 0.022, stdDev: 0.056 },
    inflation: { mean: 0.03, stdDev: 0.041 },
    stockBondCorrelation: 0,
    space: 'simple',
    returnsAreReal: true,
  },
  {
    citation:
      'findings §Strand 4; Ibbotson SBBI 1926–2020 nominal (S&P ~12.1%/σ19.8, intermediate-govt ~5.3%/σ5.6, CPI ~3.0%/σ4.1), converted to real (gemini-grounding 2026-06-05)',
    directionalUntilPinned: true,
    // No dated pin event exists (a deliberate re-calibration pass, undated) → methodology
    // substrate: never blocks the U14 oracle token; validation-only anyway (never consumed
    // by a graded production run).
    directionalKind: 'methodology-substrate',
    pinTo: 're-derive from the committed Damodaran series (reference/damodaranSeries.ts, landed 2026-06-11) at a deliberate re-calibration pass — exact SBBI RETIRED (commercial, edition-revised); these summary moments stay directional until that pass',
    note: 'VALIDATION ONLY — calibrates the Mode-B MC band to Trinity behavior. Not a user default. Real intermediate-government bonds (NOT corporate), to pair with Bengen.',
  },
)

/**
 * Conservative production defaults (Pfau/Kitces high-CAPE, REAL arithmetic). Stocks
 * real ≈ 5.0% / σ ≈ 18%; high-grade bonds real ≈ 1.0% / σ ≈ 6%; ρ ≈ 0. A 50/50
 * blends to real ≈ 3.0% / σ ≈ 9.7% — the deliberately conservative ~3–3.5%-safe-
 * rate regime Pfau/Kitces argue for in high valuations. All user-overridable.
 */
export const productionMarket: Sourced<MarketAssumptions> = sourced(
  {
    stock: { mean: 0.05, stdDev: 0.18 },
    bond: { mean: 0.01, stdDev: 0.06 },
    inflation: { mean: 0.03, stdDev: 0.041 },
    stockBondCorrelation: 0,
    space: 'simple',
    returnsAreReal: true,
  },
  {
    citation:
      'Pfau/Kitces high-CAPE conservative real assumptions (gemini-grounding 2026-06-05): stocks real ~3.5–5.5%, bonds real ~0–1.5%, → ~3–3.5% safe rate',
    directionalUntilPinned: true,
    // No dated pin event exists → methodology substrate (U14 S0, supersession item 5): does
    // NOT block the oracle token; the grade ships difference-keyed with the directional level
    // DISCLOSED. Flipping this flag to false to clear a gate is a REJECT (laundering — the
    // NC sin in mirror; the hawk's standing law).
    directionalKind: 'methodology-substrate',
    pinTo: 'Pfau (Retirement Researcher) / Kitces capital-market-assumption articles',
    note: 'The real-user DEFAULT. Deliberately conservative (high valuations); user-overridable.',
  },
)

/**
 * What cash earns a year after inflation, for life: the same in every future, with no swing (`simulate.withCash`).
 *
 * One published table prints cash and inflation side by side for three forecasters (the 2027 Budget's Table 1-2, 91-day
 * Treasury bills and CPI-U). Each one's last printed year, bills over prices:
 *   - CBO, 2035:                  3.0% and 2.3%, so 1.030 / 1.023 - 1 = 0.68% (the lowest: the one used, rounded down)
 *   - Blue Chip consensus, 2036:  3.0% and 2.2%, so 0.78%
 *   - the Administration, 2036:   3.1% and 2.2%, so 0.88%
 *
 * Never the yield table's cash row (what one fund paid last year, before inflation), and never netted against
 * `productionMarket`'s own inflation: a return after inflation is only as good as the inflation it was forecast beside.
 */
export const cashRealReturn: Sourced<number> = sourced(0.0068, {
  citation:
    'Office of Management and Budget, Analytical Perspectives, Budget of the U.S. Government, Fiscal Year 2027, chapter 1 "Economic Assumptions", Table 1-2 "Comparison of Economic Assumptions": CBO for 2035, 91-day Treasury bills 3.0% and CPI-U 2.3% (whitehouse.gov/wp-content/uploads/2026/04/ap_1_assumptions_fy2027.pdf, opened 2026-12-23)',
  directionalUntilPinned: true,
  // A long-run forecast has no dated pin event, as `productionMarket` has none.
  directionalKind: 'methodology-substrate',
  pinTo: 'the next budget\'s Table 1-2, or CBO\'s own long-run three-month Treasury bill rate and CPI-U',
  note: 'The lowest of the three forecasters the table prints. A bill rate is what cash can earn: a bank account that pays less earns less than this.',
})

/**
 * Survivor spending as a fraction of the couple's spending after the first death.
 * Grounded ~0.75 (planning range 67–80%; Blanchett widowhood literature). It scales
 * the survivor's spending on both tracks and so rides Tier 1's full-plan survival (and
 * the reported essentials floor) — its DANGEROUS
 * direction is documented: too LOW understates the survivor's need (the unsafe
 * direction for a survivor product), so the default is never a silent un-sourced
 * number, and a low user edit warrants a calm note (the UI half, P3).
 * It never scales the household's own ENTERED out-of-pocket medical M, held whole
 * on both spend arms: a budget injects M into its sticky floor (`budgetToSpending.ts`
 * `compileBudget`); budgetless, a survivor year spends m + r·(S − m), m = min(M, S)
 * (`simulate.ts` `budgetlessSurvivorSpending`) — the 2026-10-08 DISCLOSED
 * CONSERVATIVE LEAN (council wf_7eb3303c-7f3), never a research finding. Nor does it
 * scale a budget's sticky essentials lines (housing, utilities, other —
 * `budgetModel.ts` `isSurvivorSticky`).
 */
export const survivorSpendingRatio: Sourced<number> = sourced(0.75, {
  citation:
    'findings §Strand 4; Blanchett "My Heart Will Go On" / widowhood-effect literature; planning range 67–80% (gemini-grounding 2026-06-05)',
  directionalUntilPinned: true,
  // No dated pin event → methodology substrate (never blocks the U14 token; ships-disclosed).
  // If ever pinned it needs a SOURCED equivalence-scale anchor (the U12 advisory's ≈⅔ note),
  // never a guessed one (U14 S0 worklist).
  directionalKind: 'methodology-substrate',
  pinTo: 'Blanchett widowhood-effect paper (the exact survivor-spending multiplier)',
  note: 'Unsafe direction = too LOW (understates survivor need). Editable; the low-edit note is the P3 UI half.',
})
