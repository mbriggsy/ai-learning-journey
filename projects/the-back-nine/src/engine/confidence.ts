/**
 * Distribution → the first-answer reading (PURE: one run → one reading).
 *
 * Owns the raw→display rounding target for the headline (the dollar magnitude renders nowhere), the outcome-state
 * selection, and every band edge. Cross-engine robustness (contract #1, findings
 * §Strand 2) — stated precisely: the survival statistic is `survivors / paths`, an
 * EXACT integer ratio given the count, so it does NOT drift bit-to-bit across engines.
 * The residual cross-engine risk is a single path landing within transcendental
 * rounding-noise of depletion and flipping the COUNT by ±1 (measure-zero for realistic
 * inputs). Quantizing to a coarse 1% grid BEFORE the band-edge decision gives margin
 * that absorbs MOST such ±1/paths flips (they rarely straddle a grid boundary) and
 * stabilizes the X-of-10 mapping against last-ULP noise in the rounding math — so a
 * screenshot reproduces across engines in the overwhelming common case. It is NOT an
 * absolute bit-identical promise; that is the WASM cross-engine-determinism trigger
 * (CLAUDE.md). This is STATELESS (priorHeadline = null); cross-edit sticky rounding is a
 * P2/P3 concern built on the emitted margins.
 *
 * Framing rule (Kitces): never "probability of failure" — the reading is survival /
 * coverage ("your money lasts in X of 10 futures"), and the top of scale is the
 * over-funded near-ceiling, never a bald "10 of 10" (false certainty).
 */
import {
  NEVER_DEPLETED,
  isDepleted,
  type Distribution,
  type DollarAdjustment,
  type Headline,
  type OutcomeState,
  type SimulationParams,
  type SimulationResult,
  type SpendingRuleFacts,
  type SpendingRuleSummary,
  type SurvivorReading,
} from '@shared/model'
import type { SimOutput } from '@engine/simulate'
import { median } from '@engine/median'
import { reduceRuleFacts } from '@engine/spendingRule'

/** Coarse quantization grid for the survival statistic — 1% is ~13 orders of
 *  magnitude above last-ULP noise, so it absorbs cross-engine transcendental drift
 *  while staying finer than the 10% band width. */
export const SURVIVAL_GRID = 0.01

/** Outcome-state band edges on the QUANTIZED survival fraction (engine-owned).
 *  Below `borderline` is off-track; the already-failing verdict is reserved for the
 *  near-total + EARLY-death case (unfundable from the start), not a late failure. */
export const BANDS = {
  overFunded: 0.98, // ≥ → over-funded near-ceiling
  onTrack: 0.85, // ≥ → on-track
  borderline: 0.65, // ≥ → borderline; below → off-track
} as const

/** The $/month lattice `perMonthReal.marginToEdge` measures to — kept by ruling, though since phase C
 *  (council wf_faa1af2d-052) the magnitude renders nowhere and no production code reads its margin. */
export const DOLLAR_STEP = 10

/** The spend solve's grid ($/month, real) — `spendSolve.ts` searches ONLY grid spends, so the
 *  figure the sentence quotes is exactly the spend a run verified (the formatter asserts it is on
 *  the grid and never re-rounds). Council wf_faa1af2d-052 (2026-09-26). */
export const SPEND_SOLVE_STEP = 100

/** Quantize a survival-type statistic to the coarse grid BEFORE any band-edge decision —
 *  the cross-engine screenshot-reproduction idiom. EXPORTED for the date-search (C3 §3c):
 *  the date is DEFINED as "the earliest offset at which the headline reads on-track-or-
 *  better", so its rule must be the headline's OWN quantize-then-compare — never a
 *  re-typed grid or a raw compare (objective ≡ headline). */
export const quantizeSurvival = (s: number): number => Math.round(s / SURVIVAL_GRID) * SURVIVAL_GRID

/** The 10/10-honesty clamp on a QUANTIZED survival fraction — the displayed "X of 10" count
 *  never reaches 10 (false certainty); the over-funded ceiling reads "9 of 10" with the state
 *  carrying the "more than enough" framing. Tie-break: round-half-up (defined + stable).
 *  EXPORTED as the ONE canonical home (U14 review fold): every headline builder here AND the
 *  solver grade's display-tenth reconciliation (gradeCalibration.ts) read THIS function —
 *  a re-typed mirror of the clamp is a drift seam. */
export const xOfTenClamp = (quantized: number): number => Math.max(0, Math.min(9, Math.round(quantized * 10)))

/** Distance of a QUANTIZED survival fraction to the nearest outcome-STATE band edge —
 *  the third stateless margin ({@link Headline.stateMarginToEdge}, consumed by the P3
 *  sticky state gate in memoryModel). Computed on the SAME quantized value
 *  {@link selectOutcomeState} compares (the margin and the decision share one source),
 *  and over the exported {@link BANDS} object itself — never re-typed edge literals.
 *  The x-of-10 lattice ({@link marginToXOfTenEdge}) cannot substitute: its flip points
 *  coincide with the onTrack/borderline edges (0.85/0.65) but NOT overFunded (0.98). */
export function marginToStateEdge(quantized: number): number {
  let min = Infinity
  for (const edge of Object.values(BANDS)) min = Math.min(min, Math.abs(quantized - edge))
  return min
}

/** Nearest distance to a band edge where `round(s*10)` flips (the (k+0.5)/10 points). */
function marginToXOfTenEdge(survival: number): number {
  const scaled = survival * 10
  const nearestFlip = Math.round(scaled - 0.5) + 0.5 // nearest half-integer
  return Math.abs(scaled - nearestFlip) / 10
}

// `median`, the confidence and facts median, lives in the leaf `median.ts` (the rule's facts reducer reads it too, and
// this module imports that reducer: KTD13's no-cycle pin). Re-exported here, its home before 2026-12-14, for its readers.
export { median }

/** Nearest-rank percentile on an ASCENDING-sorted sample (the band's p10/p90 convention); empty ⇒ 0.
 *  EXPORTED alongside {@link median} as the single convention home (U16 §Q6 source-bind) — the skew
 *  disclosure's p10/p90 read THIS, never a parallel mirror that could drift from the band. */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))
  return sorted[idx] ?? 0
}

/** Median absolute year of depletion among the paths that actually depleted. */
function medianDepletionYear(depletionYears: readonly number[]): number {
  const depleted = depletionYears.filter(isDepleted).sort((a, b) => a - b)
  return depleted.length === 0 ? NEVER_DEPLETED : median(depleted)
}

// The depletion signal is a PARAMETER (P3·U9): each reading's already-failing check keys to
// its own track's depletion depth — the joint headline and the survivor reading pass the
// JOINT depletionYears; the floor reading passes the floor track's own (see each builder).
function selectOutcomeState(quantized: number, depletionYears: readonly number[]): OutcomeState {
  // already-failing: essentially everything fails AND it dies EARLY (the $0-portfolio
  // / unfundable case — "depleted before the horizon even runs"). A plan that fails
  // late in bad futures is off-track, not already-failing.
  if (quantized <= 0.02) {
    const medDeplete = medianDepletionYear(depletionYears)
    return medDeplete !== NEVER_DEPLETED && medDeplete <= 2 ? 'already-failing' : 'off-track'
  }
  if (quantized >= BANDS.overFunded) return 'over-funded'
  if (quantized >= BANDS.onTrack) return 'on-track'
  if (quantized >= BANDS.borderline) return 'borderline'
  return 'off-track'
}

/**
 * The outcome word for a count read at one stop year: `quantizedLowerBound` is that year's own one-sided bound
 * (`offsetReading`, dateSearch.ts), the figure its bar and its count print, never the plain share {@link buildHeadline}
 * rounds. `depletionYears` are the same run's. The one word-picker for a typed stop, so the count and its word are one
 * statistic.
 */
export function outcomeStateAt(quantizedLowerBound: number, depletionYears: readonly number[]): OutcomeState {
  return selectOutcomeState(quantizedLowerBound, depletionYears)
}

function buildHeadline(distribution: Distribution): Headline {
  const survival = distribution.survivalFraction
  const quantized = quantizeSurvival(survival)
  const state = selectOutcomeState(quantized, distribution.depletionYears)
  const xOfTen = xOfTenClamp(quantized) // the canonical 10/10-honesty clamp (see its export)
  return {
    xOfTen: { value: xOfTen, marginToEdge: marginToXOfTenEdge(quantized) },
    outcomeState: state,
    stateMarginToEdge: marginToStateEdge(quantized),
  }
}

/** The "as the survivor" reading (U7 e1c) — the joint {@link buildHeadline} grammar applied to the
 *  survivor-conditioned fraction, so the survivor sentence speaks the SAME vocabulary (the "X of 10"
 *  count, the outcome word) as the joint one. Returns undefined when the run carries no survivor
 *  surface (presence-keyed — the caller opted out, or no path had a survivor phase). The xOfTen runs
 *  the identical quantize → 9-cap honesty clamp the joint headline uses; the outcome state is selected
 *  on the SURVIVOR fraction, but `already-failing` still keys to the JOINT early-death signal (a
 *  survivor cannot be a calm survivor of a plan that was unfundable from year 0 — that DOA reservation
 *  is a whole-plan property, never re-derived from the survivor fraction alone). The two dollar
 *  observations the card quotes — the income step-down and the spending basis (ruled 2026-10-14) — pass
 *  through VERBATIM from the surface (insight 045: one producer, `simulate.ts`). */
function buildSurvivorReading(distribution: Distribution): SurvivorReading | undefined {
  const sc = distribution.survivorConditioned
  if (!sc) return undefined
  const quantized = quantizeSurvival(sc.survivalFraction)
  // already-failing keys to the JOINT depletion signal (the whole-plan DOA reservation —
  // see the builder doc above); the fraction is the survivor-conditioned one.
  const state = selectOutcomeState(quantized, distribution.depletionYears)
  const xOfTen = xOfTenClamp(quantized)
  return {
    xOfTen: { value: xOfTen, marginToEdge: marginToXOfTenEdge(quantized) },
    outcomeState: state,
    incomeStepDownMonthlyReal: sc.incomeStepDownMonthlyReal,
    incomeBeforeStepMonthlyReal: sc.incomeBeforeStepMonthlyReal,
    incomeAfterStepMonthlyReal: sc.incomeAfterStepMonthlyReal,
    spendingBasis: sc.spendingBasis,
  }
}

/** The essentials-floor verdict (P3·U9) — the joint {@link buildHeadline} grammar applied to
 *  the floor track's fraction, so the relief line's floor sentence speaks the SAME vocabulary
 *  ("X of 10", the outcome word) as the hero. Reported, never ranked — the solver's Tier 1 is
 *  the FULL track (council wf_cfa961da-13c). Undefined with no budget (presence-keyed). The
 *  identical quantize → band → 9-cap pipeline; `already-failing` keys to the FLOOR's OWN
 *  depletion signal — "even essentials-only spending is unfundable from the start" IS the floor
 *  reading's DOA case (unlike the survivor reading, whose DOA reservation is a whole-plan JOINT
 *  property). No UI layer re-derives any of this (U7/D2 — the floor reading's state is tagged here). */
function buildFloorReading(distribution: Distribution): Headline | undefined {
  const floor = distribution.floor
  if (!floor) return undefined
  const quantized = quantizeSurvival(floor.survivalFraction)
  const state = selectOutcomeState(quantized, floor.depletionYears)
  const xOfTen = xOfTenClamp(quantized)
  return {
    xOfTen: { value: xOfTen, marginToEdge: marginToXOfTenEdge(quantized) },
    outcomeState: state,
    stateMarginToEdge: marginToStateEdge(quantized),
  }
}

/** The spending rule's reading as a screen shows it (map gap 9; R11, R13, R14, R16; {@link SpendingRuleSummary}): the
 *  joint {@link buildHeadline} grammar applied to the RULE pass's fraction, so the rule's row speaks the same
 *  vocabulary ("X of 10", the ceiling's words) as the headline, with R13's facts reduced by the one reducing function
 *  from this run's own rule pass, its own entered run-out years and its own people's ages (fact 1 picks whose).
 *  Reported, never ranked: the headline, the dollar and the solver stay on the plan as entered. Undefined with no rule (presence-keyed); an unread reading passes through with its reason. The identical
 *  quantize → band → 9-cap pipeline; `already-failing` keys to the rule pass's OWN run-out years, as the essentials
 *  reading's does to its own. */
function buildRuleSummary(distribution: Distribution, params: SimulationParams): SpendingRuleSummary | undefined {
  const rule = distribution.rule
  if (rule === undefined) return undefined
  if ('unread' in rule) return { kind: 'unread', style: rule.style, reason: rule.reason }
  // KTD6 in letter (U11 round 1, item E3): a throw from the reducer (a defect: its own guards) reads the rule unread with
  // its message, never a failure of the plan's entered answer, which `summarize` builds beside it.
  let facts: SpendingRuleFacts
  try {
    facts = reduceRuleFacts(rule, params.people.map((p) => p.currentAge), distribution.depletionYears)
  } catch (e) {
    return { kind: 'unread', style: rule.style, reason: `the rule’s facts could not be reduced: ${e instanceof Error ? e.message : String(e)}` }
  }
  const quantized = quantizeSurvival(rule.survivalFraction)
  return {
    kind: 'read',
    style: rule.style,
    headline: {
      xOfTen: { value: xOfTenClamp(quantized), marginToEdge: marginToXOfTenEdge(quantized) },
      outcomeState: selectOutcomeState(quantized, rule.depletionYears),
      stateMarginToEdge: marginToStateEdge(quantized),
    },
    facts,
  }
}

function buildDollar(distribution: Distribution, params: SimulationParams, state: OutcomeState): DollarAdjustment {
  const sortedTerminal = [...distribution.terminalValuesReal].sort((a, b) => a - b)
  const p10 = percentile(sortedTerminal, 0.1) // conservative (bad-futures) terminal
  const monthlySpend = params.annualSpendingReal / 12

  // Direction from the verdict; magnitude is a COARSE single-run heuristic, UNRENDERED — kept beside the
  // direction as its evidence, never quoted, never held (council 2026-09-25: the trim over-cut ~2× on the
  // `retired` worsened frame — its $2,800 target runs over-funded). The real answer is `spendSolve.ts` (the
  // spend lane); the sentence's only solved figure is its F, gated by `verdictSentence.spendClauseFor`.
  let direction: DollarAdjustment['direction']
  let perMonth: number
  if (state === 'over-funded' || (state === 'on-track' && p10 > 0)) {
    // Even the conservative future leaves a surplus → room to spend its safe draw.
    direction = 'room'
    perMonth = (p10 * 0.04) / 12
  } else if (state === 'borderline' || state === 'on-track') {
    // 'on-track' reaches here only when p10 ≤ 0 (the bad-decile future is depleted: survival in
    // [85%, 90%) ⇒ >10% of paths fail). The plan is mostly on track but its downside is rough, so HOLD —
    // never tell an on-track plan to 'trim' (a self-contradicting message vs the headline), and never
    // offer 'room' off a depleted bad decile. (U3-exit code-review pilot — the prior code fell an
    // on-track/p10≤0 plan through to 'trim'.)
    direction = 'on-the-line'
    perMonth = 0
  } else {
    // off-track / already-failing → a shortfall. Coarse proxy: a fraction of current spend scaled
    // by the shortfall in survival below the on-track floor (NOT a solve, and not rendered — see
    // above). already-failing is unfundable from the start (survival ≈ 0):
    // no single trim is a solve, and the figure SATURATES to ≈ −spend × the gap, carrying ~zero
    // state-specific signal — so it forks to a figure-LESS, lever-agnostic 'rethink' verdict, never
    // the sufficiency-implying 'trim' clause. off-track keeps 'trim', whose clause quotes the entered
    // spend and — only when the spend lane sizes it — spendSolve's F, never this magnitude.
    // (Councils 2026-06-29, 2026-09-25, wf_faa1af2d-052.)
    const gap = Math.max(0, BANDS.onTrack - quantizeSurvival(distribution.survivalFraction))
    perMonth = -monthlySpend * gap
    direction = state === 'already-failing' ? 'rethink' : 'trim'
  }

  // Emitted to keep the WithMargin shape whole; no production reader since phase C (see DOLLAR_STEP).
  const marginToEdge = Math.abs(perMonth - (Math.round(perMonth / DOLLAR_STEP) * DOLLAR_STEP))
  // The entered spend rides the reading (the clause quotes it from the SAME run as the verdict —
  // never a draft-read spend). For `trim` the heuristic is strictly under it: gap ≤ BANDS.onTrack < 1,
  // so spend − |trim| > 0 always (pinned in confidence.test).
  return { perMonthReal: { value: perMonth, marginToEdge }, spendPerMonthReal: monthlySpend, direction }
}

/** The defined indeterminate reading — minimal/incoherent input yields the honest
 *  "not enough to answer" first answer, never a falsely confident number. */
function indeterminateResult(seed: number, params: SimulationParams): SimulationResult {
  return {
    distribution: { terminalValuesReal: [], depletionYears: [], survivalFraction: 0 },
    headline: { xOfTen: { value: 0, marginToEdge: 0 }, outcomeState: 'indeterminate', stateMarginToEdge: 0 },
    // The spend still rides (it is a FACT of the params, not a reading) — no clause renders on
    // indeterminate, and a 0 here would be a plausible-default stand-in (burned/062).
    dollar: { perMonthReal: { value: 0, marginToEdge: 0 }, spendPerMonthReal: params.annualSpendingReal / 12, direction: 'on-the-line' },
    seed,
  }
}

/** Map a simulation output to the first-answer reading. The INFEASIBLE arm is excluded at
 *  the type level (M6): an infeasible candidate has NO distribution to read and is not the
 *  indeterminate input-failure — the caller (engineProtocol's `runEngine`, the P4 solver)
 *  must dispatch it BEFORE summarizing, so a new call site cannot silently conflate the two. */
export function summarize(
  output: Exclude<SimOutput, { infeasible: true }>,
  params: SimulationParams,
  seed: number,
): SimulationResult {
  if (output.indeterminate) return indeterminateResult(seed, params)
  const distribution = output.distribution
  const headline = buildHeadline(distribution)
  const dollar = buildDollar(distribution, params, headline.outcomeState)
  // The survivor reading rides iff the run emitted a survivor surface (presence-keyed — absent, not
  // `undefined`, when there is none, mirroring the distribution's taxAware/bandFan convention).
  const survivorReading = buildSurvivorReading(distribution)
  // The floor reading rides iff the run carried a budget (P3·U9, presence-keyed).
  const floorReading = buildFloorReading(distribution)
  // The rule's reading rides iff the run carried a spending rule (map gap 9, presence-keyed: no key without one).
  const ruleSummary = buildRuleSummary(distribution, params)
  return {
    distribution,
    headline,
    dollar,
    ...(survivorReading ? { survivorReading } : {}),
    ...(floorReading ? { floorReading } : {}),
    ...(ruleSummary ? { ruleSummary } : {}),
    seed,
  }
}
