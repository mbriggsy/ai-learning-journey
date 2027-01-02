/**
 * The shared plaintext model + the engine's I/O contract (the leaf layer).
 *
 * `src/shared` is the bottom of the dependency graph: the pure engine, the crypto
 * layer, the store, and every UI surface import these types; shared imports NOTHING
 * from a feature layer (ESLint-enforced). This file is therefore the single home of
 * the vocabulary the whole app agrees on — the outcome-state set, the engine's
 * parameter + result shapes, and the persisted-scenario skeleton.
 *
 * SCOPE (P1·U1): the spine runs tax-free / healthcare-free, so this defines the
 * engine's core contract + a minimal plaintext `Scenario`. U2/U3 extend `Scenario`
 * with per-person account buckets + birth years (the schemaVersion-2 field shape);
 * U4 wraps it in the persisted record types + owns the `schemaVersion` DECODE ladder
 * (branch per version, refuse newer, no field migration — every step is a later bump's label-only relabel, listed
 * once on {@link CURRENT_SCHEMA_VERSION}). Those extensions are additive — the fields here are written from v1.
 */

// ---------------------------------------------------------------------------
// Outcome-state set — engine-owned, single-sourced HERE (contract: the engine is
// the sole authority that selects the state and owns every band edge). The P3
// budget split adds the essentials-floor reading (the relief line — reported, never
// ranked; council wf_cfa961da-13c) over these same states — never a 7th state.
// ---------------------------------------------------------------------------

/** The single-metric first-answer outcome states. */
export type OutcomeState =
  | 'on-track' // comfortably funded across the futures
  | 'borderline' // near a band edge — a coin-flip-ish reading
  | 'off-track' // materially underfunded across the futures
  | 'indeterminate' // not enough (or incoherent) input to answer honestly
  | 'over-funded' // all/near-all futures survive — the 10/10-honesty ceiling
  | 'already-failing' // depleted (or near it) before the horizon even runs

/** Exhaustive, ordered list — the iteration surface for tests + UI. Keep in sync
 *  with `OutcomeState` (a compile-time check below proves it covers the union). */
export const OUTCOME_STATES = [
  'on-track',
  'borderline',
  'off-track',
  'indeterminate',
  'over-funded',
  'already-failing',
] as const

// Compile-time exhaustiveness: if `OutcomeState` gains a member not in the array
// (or vice-versa), one of these assignments fails to typecheck.
type _StatesCoverUnion = (typeof OUTCOME_STATES)[number] extends OutcomeState ? true : never
type _UnionCoveredByStates = OutcomeState extends (typeof OUTCOME_STATES)[number] ? true : never
const _statesExhaustive: _StatesCoverUnion & _UnionCoveredByStates = true
void _statesExhaustive

// ---------------------------------------------------------------------------
// Never-depleted sentinel (DND/009). The engine's "portfolio survived the whole
// horizon" outcome MUST persist as an explicit out-of-domain integer — never
// Infinity/NaN/null, which JSON.stringify / IndexedDB silently coerce to null.
// Real depletion years are absolute indices >= 0, so -1 is cleanly out-of-domain.
// U4 owns the persisted decode (a bare null is corruption, NOT never-depleted).
// ---------------------------------------------------------------------------

/** Sentinel depth-of-failure value: the portfolio never depleted across the horizon.
 *  A finite integer on purpose (survives JSON/IndexedDB round-trip; DND/009). */
export const NEVER_DEPLETED = -1

/** Per-path depth of failure: the absolute year index (>= 0) at which the portfolio
 *  first hit zero, or {@link NEVER_DEPLETED} if it survived the full horizon. */
export type DepletionYear = number

/** True for a real depletion (a non-sentinel, in-domain year index). */
export const isDepleted = (d: DepletionYear): boolean => d !== NEVER_DEPLETED && d >= 0

// ---------------------------------------------------------------------------
// Couple / longevity inputs.
// ---------------------------------------------------------------------------

/** Biological sex selects the cohort mortality curve (women's materially higher —
 *  the couple last-survivor figure is the formula applied to the two sex-specific
 *  curves, never a hardcoded constant). */
export type Sex = 'male' | 'female'

/** Exhaustive vocabulary array (the codec's membership surface — same compile-time
 *  exhaustiveness pattern as OUTCOME_STATES, so the union and the array can't drift). */
export const SEXES = ['male', 'female'] as const
type _SexesCover = (typeof SEXES)[number] extends Sex ? true : never
type _SexCovered = Sex extends (typeof SEXES)[number] ? true : never
const _sexesExhaustive: _SexesCover & _SexCovered = true
void _sexesExhaustive

/** One spouse's inputs for the spine. Ages are in whole years at the simulation's
 *  year 0; the earned-income bridge truncates a person's income at the earlier of
 *  their retirement year and their sampled death year (never credit a dead earner). */
export interface PersonInputs {
  readonly sex: Sex
  /** Whole-year age at simulation year 0. */
  readonly currentAge: number
  /** Birth year — keys the Social Security FRA lookup the SS sub-engine needs EVEN when `pia`
   *  is 0 (the FRA factor is computed before the zero short-circuits, so a spine run still needs
   *  a valid year). Previously derived only from `overlay.startCalendarYear` (absent on a spine
   *  run); now a first-class per-person input so the sub-engine is total. The intake sanity layer
   *  owns the `currentAge === startCalendarYear − birthYear` invariant. */
  readonly birthYear: number
  /** Birth month, 1 (January) to 12 (schema version 36). Optional, and never "still needed". Absent: every rule keeps its
   *  whole-year reading (a claim year pays twelve months), byte for byte. Present: `src/engine/birthMonth.ts` counts the
   *  claim year by the checks that arrive, and the earnings test places full retirement age in its month; and
   *  `src/engine/turning65.ts` splits the year they turn 65 into marketplace months and Medicare months. */
  readonly birthMonth?: number
  /** Whole-year age at which this person's earned income stops (retirement). */
  readonly retirementAge: number
  /** How many months of the stop year (the year they turn `retirementAge`) they work, 1 to 11, from January. Built per tested
   *  stop, never saved ({@link PersonInputsV3} leaves it out). `retirementAge` stays the stop year's age, so a reader of the year
   *  with no pay asks `firstYearWithNoPay` (`src/engine/benefitYear.ts`) and a reader of the stop year asks `stopYearOf`. Absent:
   *  the stop is on January 1, byte-identical to every run before it. Never without the working-year cost: part of that year
   *  is charged at it, and with none the year would cost nothing. */
  readonly stopYearMonths?: number
  /** Flat real earned income per year while working ([year0, min(retirement, death))).
   *  0 disables the bridge for this person (part of the reduce-to-spine condition). */
  readonly earnedIncomeReal: number
  /** A smaller job after the main one (the separate-stops build's D3): from the whole-year age `fromAge` until
   *  `retirementAge` this person earns `payReal` a year in place of `earnedIncomeReal`. Built per tested stop, never
   *  saved ({@link PersonInputsV3} leaves it out). Absent: one flat pay to the stop, byte-identical to every run before
   *  it. Never $0, which is a stop and not a job; `validateParams` refuses one, and refuses it without the accumulation
   *  construct, whose working-year rules price these years. */
  readonly laterPay?: LaterPay
  /** Pay that changes before the main job ends: from the whole-year age `fromAge` this person earns `payReal` a year, a whole
   *  figure in place of the one before it. In order of age, each after `currentAge`; {@link laterPay} ends them. The run's form of
   *  the saved {@link PersonInputsV3.paySteps}, never saved itself. Absent: the same pay to the stop, byte-identical. Never $0, for
   *  `laterPay`'s reason, and never without the accumulation construct. */
  readonly paySteps?: readonly PayStepAtAge[]
  /** Annual real Primary Insurance Amount — the benefit at full retirement age (67) off the SSA
   *  statement, stored ×12 from the monthly entry. The SS sub-engine (`socialSecurityBenefit.ts`)
   *  derives the actual claim-age-adjusted own + Method-C spousal + §202 survivor benefit from it.
   *  0 disables SS for this person (the reduce-to-spine zero — plan §1/§7). */
  readonly pia: number
  /** Whole-year age at which this person's Social Security begins — the claim age the sub-engine
   *  applies the actuarial reduction/credit against (bounded [62, 70] at the R19 gate). */
  readonly socialSecurityClaimAge: number
}

/** {@link PersonInputs.laterPay}. `mainJobMonths`: how many months of the year they turn `fromAge` the main job still pays, 1 to
 *  11, from January: the first stopper's months, since the smaller job starts when they stop. Absent: none. */
export interface LaterPay {
  readonly fromAge: number
  readonly payReal: number
  readonly mainJobMonths?: number
}

/** One change of pay in the run's frame ({@link PersonInputs.paySteps}). */
export interface PayStepAtAge {
  readonly fromAge: number
  readonly payReal: number
}

/** One change of pay on the run's clock: from sim year `from` on, `pay` a year, whole. */
export interface PayChange {
  readonly from: number
  readonly pay: number
}

/** What a person earns in each working year (the separate-stops build's U1, D3): one flat figure; or a figure that changes once,
 *  where a smaller job follows the main one, `before` through sim year `from` − 1 and `after` from `from` on; or, where they
 *  entered changes of pay, a first figure and its changes in order of year. A plain number stays a member, so a run whose pay
 *  never changes holds the number it always held, and so does the one-change form: it sits inside what a saved recommendation's
 *  fingerprint hashes ({@link CoverByFuture}). The union is the guard: a reader that does arithmetic on it fails typecheck until
 *  it asks `payInYear` (`src/engine/benefitYear.ts`) for a year (insight 212). */
export type PayByYear =
  | number
  | { readonly before: number; readonly from: number; readonly after: number }
  | { readonly first: number; readonly changes: readonly PayChange[] }

/** Who keeps working after the household's main jobs end, and for how long (the separate-stops build's D1 to D5). The date
 *  search still tests one stop Y, the year the main jobs end; this person stops at Y + `years`. Absent: everyone who works
 *  stops together, byte-identical to every run before it. */
export interface LaterStop {
  /** The one who keeps working, an index into the household's people. They must be working today. */
  readonly personIndex: 0 | 1
  /** Whole years past the first stop, 1 or more. */
  readonly years: number
  /** A smaller job's yearly pay in today's dollars, above $0. Absent: the same job goes on, its pay (changes entered included), deposits and
   *  employer match included. With it, that person's deposits and match end at the first stop (D4). */
  readonly payReal?: number
  /** Whether that job's health plan covers them both. `false`: their cover at work ends at the first stop, so whoever is
   *  under 65 buys marketplace cover from then, its discount counting the pay, and whoever is 65 starts Medicare (the
   *  build's U6). */
  readonly coversBoth: boolean
  /** When Retirement expenses start (schema version 30; the spending-by-year build): the year the first of them stops, or
   *  the year the second does. ABSENT means nobody has answered, and runs as `'second-stop'` does. The two are kept apart so
   *  a choice B9 made is never shown as their answer; `laterStopFor` takes `'second-stop'` off, so a run only ever sees
   *  `'first-stop'` or no field. */
  readonly spendingStarts?: SpendingStart
}

/** When a couple who stop in different years start their Retirement expenses ({@link LaterStop.spendingStarts}). */
export const SPENDING_STARTS = ['first-stop', 'second-stop'] as const
export type SpendingStart = (typeof SPENDING_STARTS)[number]

/** {@link LaterStop} as it is saved (schema version 23): how the smaller job's pay is shown, by the month, or absent for by
 *  the year. Display only, and present only beside `payReal`; `laterStopFor` takes it off before a run. */
export type LaterStopV23 = LaterStop & { readonly payPeriod?: 'month' }

/** The FROZEN v1/v2 persisted person shape — carries the pre-swap, already-claim-adjusted
 *  `socialSecurityReal` scalar (NOT `pia`, NOT `birthYear`: a v1/v2 blob never had them). The live
 *  {@link PersonInputs} now carries `pia` + `birthYear`; `Scenario`(v1) and {@link ScenarioV2}
 *  reference THIS legacy shape so dropping `socialSecurityReal` from the base does not strip it from
 *  the persisted v1/v2 type shapes (plan §10). No v1/v2 blobs exist in the wild (no build ever wrote one —
 *  the first Save shipped in U8 writing v3), so this is pure type/codec hygiene — do NOT extend `PersonInputs` (the SS field differs)
 *  and do NOT add `pia`/`birthYear` here. */
export interface PersonInputsLegacy {
  readonly sex: Sex
  readonly currentAge: number
  readonly retirementAge: number
  readonly earnedIncomeReal: number
  readonly socialSecurityReal: number
  readonly socialSecurityClaimAge: number
}

// ---------------------------------------------------------------------------
// Market assumptions. The engine is PURE — the caller injects every moment; the
// engine reads no defaults of its own. The methodology-default sets (historically-
// calibrated for validation; conservative Pfau/Kitces for production) live in
// src/engine/reference/methodology.ts, source-stamped + directional.
// ---------------------------------------------------------------------------

/** First two moments of an asset's annual return, in the space named by
 *  {@link MarketAssumptions.space}. */
export interface AssetMoment {
  /** Arithmetic mean annual return (e.g. 0.088 = 8.8%). */
  readonly mean: number
  /** Standard deviation of the annual return. */
  readonly stdDev: number
}

/** Whether {@link AssetMoment} means/stdDevs are stated as ordinary ("simple")
 *  per-period returns or already in log space. The engine converts simple→log
 *  internally (μ_log = ln(1+m) − σ_log²/2) — declaring the space forbids the
 *  silent simple-mean-with-log-σ mix that biases every percentile. NOTE: the P1
 *  spine implements `'simple'` ONLY; `'log'` is reserved for a future scope
 *  expansion and is rejected as indeterminate by the engine's R19 gate until then. */
export type MomentSpace = 'simple' | 'log'

/** One stock market drop ({@link SimulationParams.stockShocks}): the stocks held at the opening of sim year `year` fall
 *  by the fraction `drop`, and that is the year's whole stock return. Read by the two year loops and the year's return
 *  only; the solver's steady anchor and the money picture never carry it (a stress copy never reaches them). */
export interface StockShock {
  readonly year: number
  readonly drop: number
}

/** The market the spine draws from. ALL buckets share ONE return draw per year
 *  (contract #2) — `stock`/`bond` describe the two return streams blended by
 *  `stockWeight`; they are NEVER drawn independently per account bucket. */
export interface MarketAssumptions {
  readonly stock: AssetMoment
  readonly bond: AssetMoment
  /** Annual inflation, used to keep withdrawals real if moments are nominal. When
   *  moments are already real, set mean 0 / stdDev 0 and treat returns as real. One reader on a real-moment market: a
   *  Stress Test market drop's year earns a NOMINAL 0 at this figure (`shockYearStockReturn`), so the production market's
   *  3% is read there (and checked by `validateParams` wherever a drop is carried). */
  readonly inflation: AssetMoment
  /** Correlation between the stock and bond return draws (typically ~0 historically). */
  readonly stockBondCorrelation: number
  /** The space `stock`/`bond`/`inflation` are stated in. */
  readonly space: MomentSpace
  /** True if the moments are already real (inflation-adjusted) — then withdrawals
   *  are held flat in real terms and `inflation` is informational only. NOTE: the P1
   *  spine implements `true` ONLY (real moments); nominal moments (`false`, with
   *  inflation deflation) are a future scope expansion, rejected as indeterminate by
   *  the engine's R19 gate until then. */
  readonly returnsAreReal: boolean
}

// ---------------------------------------------------------------------------
// Drawdown policy — sequencing as a first-class engine parameter (R9). The named
// set is the substrate the manual control (P3·U10) and the solver (P4·U15) drive;
// neither re-implements decumulation. The policy decides WHICH bucket funds each
// year's net withdrawal — it consumes ZERO draws. On a single collapsed pool every
// policy is inert (part of reduce-to-spine).
// ---------------------------------------------------------------------------

export type DrawdownPolicy =
  | 'proportional' // draw from every bucket pro-rata to its balance
  | 'taxable-first' // exhaust taxable, then pre-tax, then Roth
  | 'pre-tax-first' // exhaust pre-tax, then taxable, then Roth
  | 'bracket-fill' // fill ordinary income to a target edge, then draw tax-free (U2-aware)
  | 'custom' // the user's own bucket order (P3·U10) — carries a `drawdownOrder` alongside

export const DRAWDOWN_POLICIES = [
  'proportional',
  'taxable-first',
  'pre-tax-first',
  'bracket-fill',
  'custom',
] as const

// Compile-time: the vocabulary array exactly covers the union (both directions) — the
// codec + validateParams membership checks read the array, so a policy added to the
// union cannot silently skip them.
type _PoliciesCover = (typeof DRAWDOWN_POLICIES)[number] extends DrawdownPolicy ? true : never
type _PolicyCovered = DrawdownPolicy extends (typeof DRAWDOWN_POLICIES)[number] ? true : never
const _policiesExhaustive: _PoliciesCover & _PolicyCovered = true
void _policiesExhaustive

/** The GENERAL drawdown sources a custom order permutes — every bucket EXCEPT the
 *  medical-earmarked `hsa` (never a general spending source; the M5 laundering guard).
 *  Structurally the engine's `GeneralBucketKey`; the canonical persisted vocabulary
 *  lives here in the leaf layer (sequencing.ts carries the compile-time tie). */
export const DRAWDOWN_ORDER_KEYS = ['taxable', 'pretax', 'roth'] as const
export type DrawdownOrderKey = (typeof DRAWDOWN_ORDER_KEYS)[number]

/** The Roth-conversion lever's persisted inputs (P3·U10 — R9's second control). The user's
 *  TUNABLE facts persist; the per-year `OverlayParams.conversions` vector is DERIVED at the
 *  params builder (fidelity-over-duplication, the budget precedent). ABSENT ⇒ no conversions
 *  ⇒ reduce-to-spine byte-identity (presence-keyed — an all-zero vector is NEVER written).
 *  Offsets are sim-years from `startCalendarYear` — t = 0 is the plan's BUILD year, which is
 *  "today" only in the year the plan was built (U17 §S1: every render surface speaks the
 *  CALENDAR year, `startCalendarYear + offset`, for exactly this reason; a plan moved to a later
 *  year keeps that calendar year, `asOfYear`). Y-INVARIANT on the
 *  date route (the same absolute schedule rides every swept candidate — dateSearch's existing
 *  `...overlayBase` semantics): "starting in calendar year startCalendarYear + N, convert
 *  $X a year for M years."
 *  All fields finite (DND-009); the engine clamps each year to the legal pool net of the
 *  non-convertible RMD (`[0, priorYearEndPretax − RMD]`) — magnitude is structurally safe. */
export interface RothConversionAmountPlan {
  /** Requested conversion per active year (real $, > 0 — a zero plan is written as ABSENCE,
   *  never a present-but-empty lever; the codec rejects 0 so present ⟹ meaningful). */
  readonly annualAmountReal: number
  /** First active sim-year offset from `startCalendarYear` (integer ≥ 0; 0 = the BUILD year —
   *  NOT "this year" on an aged vault; the write side refuses an offset behind the plan clock). */
  readonly startYearOffset: number
  /** Consecutive active years (integer ≥ 1). Years past the horizon are inert. */
  readonly years: number
}

/** The Roth plan's second arm (gap 6, `docs/plans/features/fill-to-a-line-build-spec.md` KTD2): each year of the window
 *  converts the most it can while the year's settled income stays at or under `line` (the engine sizes it inside the
 *  year, {@link ConversionLineTarget}). It carries NO `annualAmountReal`: no amount exists until the engine runs the
 *  year, so every reader that names an amount must learn the line (KTD11 — the line and the years it fills to it,
 *  never an invented amount). Window fields as the amount arm's. Saved since schema version 13 (U4), in each of the
 *  plan's three homes; the codec tells the arms apart by `line` alone and refuses a line arm carrying an amount. */
export interface RothConversionLinePlan {
  readonly line: ConversionLine
  readonly startYearOffset: number
  readonly years: number
}

/** One stretch of conversions: an amount each year, or a line to fill to, over its own years. */
export type RothConversionStretch = RothConversionAmountPlan | RothConversionLinePlan

/** The Roth plan's third form (saved since schema version 38): two or more stretches, in order of first year, none
 *  overlapping another. The years between two stretches convert nothing. A plan of ONE stretch is never written as a list:
 *  it stays the bare form every earlier save carries. Build one with {@link rothPlanOf}, read any form with
 *  {@link rothStretches}. */
export interface RothConversionStretchesPlan {
  readonly stretches: readonly RothConversionStretch[]
}

/** The persisted Roth plan: an amount (the arm every save before gap 6 carries, unchanged on disk with no discriminant
 *  written), a line to fill to (KTD2), or a list of either. ONE key holds all three: a second conversions key beside this
 *  one would ride unseen through every place that strips or swaps the plan's conversions. */
export type RothConversionPlan = RothConversionStretch | RothConversionStretchesPlan

/** The plan is ONE stretch that fills to a line (narrowing by shape: only the line arm carries `line`). A list is never
 *  one, whatever its stretches hold: a page that names a line reads {@link rothStretches}. */
export const isRothLinePlan = (plan: RothConversionPlan): plan is RothConversionLinePlan => 'line' in plan

/** The plan is a list of stretches. */
export const isRothStretches = (plan: RothConversionPlan): plan is RothConversionStretchesPlan => 'stretches' in plan

/** Do two stretches convert the same way: the same amount, or the same line. */
const sameRothChoice = (a: RothConversionStretch, b: RothConversionStretch): boolean =>
  isRothLinePlan(a) ? isRothLinePlan(b) && a.line === b.line : !isRothLinePlan(b) && a.annualAmountReal === b.annualAmountReal

/** Neighbours that touch and convert the same way, as the one long stretch they are. */
function joinTouching(stretches: readonly RothConversionStretch[]): readonly RothConversionStretch[] {
  const out: RothConversionStretch[] = []
  for (const s of stretches) {
    const last = out[out.length - 1]
    if (last !== undefined && last.startYearOffset + last.years === s.startYearOffset && sameRothChoice(last, s)) {
      out[out.length - 1] = { ...last, years: last.years + s.years }
    } else out.push(s)
  }
  return out
}

/** THE ONE READER of a Roth plan's stretches, whatever its form: a bare plan is a list of itself. Two that touch and
 *  convert the same way come back as one, so every page says of them what it says of one long stretch. */
export const rothStretches = (plan: RothConversionPlan): readonly RothConversionStretch[] =>
  isRothStretches(plan) ? joinTouching(plan.stretches) : [plan]

/** THE ONE WRITER: a Roth plan from its stretches, in order of first year. None is no plan, one is the bare form, and more
 *  are a list. The caller has already refused two that share a year. */
export function rothPlanOf(stretches: readonly RothConversionStretch[]): RothConversionPlan | undefined {
  const joined = joinTouching([...stretches].sort((a, b) => a.startYearOffset - b.startYearOffset))
  return joined.length <= 1 ? joined[0] : { stretches: joined }
}

/** Do two Roth plans describe the SAME plan: stretch by stretch, the same kind, the same amount or line, and the same
 *  window. The one comparison every reader shares (the solver's `sameDecumulationPlan`, the Winner card's and Tax's
 *  `sameConversion`), so a line plan and an amount plan are never the same plan. */
export function sameRothConversionPlan(a: RothConversionPlan, b: RothConversionPlan): boolean {
  const x = rothStretches(a)
  const y = rothStretches(b)
  return x.length === y.length && x.every((s, i) => s.startYearOffset === y[i]!.startYearOffset && s.years === y[i]!.years && sameRothChoice(s, y[i]!))
}

/** Expand the persisted lever inputs into the engine's per-year `conversions` vector
 *  (indexed by absolute sim-year, zero before and between the stretches, truncated at the horizon).
 *  Pure + shared: the intake builder and the two-arm orchestrator (roth.ts) both derive
 *  from THIS one function, so the lever and the comparison can never disagree about
 *  which years convert. Returns undefined when every stretch lies entirely past the
 *  horizon — absence stays the reduce-to-spine signal, never a zero-fill.
 *  An amount compiles to plain numbers (the same bits as before gap 6); a line writes a fresh
 *  `{ line }` target in each of its years (KTD1: one key, two entry shapes). */
export function expandRothConversion(plan: RothConversionAmountPlan, horizonYears: number): readonly number[] | undefined
export function expandRothConversion(plan: RothConversionPlan, horizonYears: number): readonly ConversionEntry[] | undefined
export function expandRothConversion(plan: RothConversionPlan, horizonYears: number): readonly ConversionEntry[] | undefined {
  const inside = rothStretches(plan).filter((s) => s.startYearOffset < horizonYears)
  const last = inside[inside.length - 1]
  if (last === undefined) return undefined
  const out = new Array<ConversionEntry>(Math.min(last.startYearOffset + last.years, horizonYears)).fill(0)
  for (const s of inside) {
    for (let t = s.startYearOffset; t < s.startYearOffset + s.years && t < horizonYears; t++) out[t] = isRothLinePlan(s) ? { line: s.line } : s.annualAmountReal
  }
  return out
}

// ---------------------------------------------------------------------------
// The lines a Roth conversion can fill to (gap 6, `docs/plans/features/fill-to-a-line-build-spec.md`,
// KTD2 and KTD6). ONE closed vocabulary the engine and the UI share: the engine's `magiLandscape.ts`
// gives each line's value in a year's own frame (`lineValueFor`), so no page re-types a line. The list
// is the FULL one (the 35% top and the fifth Medicare line included) so a later widening of what the
// tray offers needs no schema step.
// ---------------------------------------------------------------------------

/** The top of an ordinary-income bracket, named by the bracket's rate in percent: the band of that
 *  rate in the year's filing column (`bracketsFor`), whose top dollar is still taxed at that rate. */
export const BRACKET_TOP_LINES = ['bracket-10', 'bracket-12', 'bracket-22', 'bracket-24', 'bracket-32', 'bracket-35'] as const
export type BracketTopLine = (typeof BRACKET_TOP_LINES)[number]
/** The rate, in percent, each bracket-top line names (the engine finds the band by it and refuses a
 *  table with no such band — never a positional guess). */
export const BRACKET_TOP_LINE_PERCENT: Readonly<Record<BracketTopLine, number>> = {
  'bracket-10': 10,
  'bracket-12': 12,
  'bracket-22': 22,
  'bracket-24': 24,
  'bracket-32': 32,
  'bracket-35': 35,
}

/** A Medicare surcharge line: `medicare-n` is "income no higher than the nth surcharge line" (KTD2's
 *  index i = n − 1 — the schedule's `tiers[n − 1]`), so `medicare-1` keeps the year's income billed no
 *  surcharge two years on. Its value is that tier's LAST SAFE dollar in the schedule compared for the
 *  income year, at that year's filing (`magiLandscape.irmaaTierStepLine`, the last-safe rule's one home). */
export const MEDICARE_LINES = ['medicare-1', 'medicare-2', 'medicare-3', 'medicare-4', 'medicare-5'] as const
export type MedicareLine = (typeof MEDICARE_LINES)[number]
/** Each Medicare line's number n (its tier index is n − 1). */
export const MEDICARE_LINE_NUMBER: Readonly<Record<MedicareLine, number>> = {
  'medicare-1': 1,
  'medicare-2': 2,
  'medicare-3': 3,
  'medicare-4': 4,
  'medicare-5': 5,
}

/** The marketplace discount's income limit: 400% of the poverty line for the people living, under
 *  subsidy rules that have one (the engine's cliff dollar, `cliffMagiFor`). */
export const MARKETPLACE_LIMIT_LINE = 'marketplace-limit' as const
export type MarketplaceLimitLine = typeof MARKETPLACE_LIMIT_LINE

/** Every line a conversion can fill to (the closed vocabulary; the codec's membership surface for a
 *  saved line plan since schema version 13, U4, so the schema-surface pin records it). Persisted forever
 *  once a real save carries one (§7.3's newer reader's half: never lose a value). */
export const CONVERSION_LINES = [...BRACKET_TOP_LINES, ...MEDICARE_LINES, MARKETPLACE_LIMIT_LINE] as const
export type ConversionLine = (typeof CONVERSION_LINES)[number]

type _LinesCover = (typeof CONVERSION_LINES)[number] extends BracketTopLine | MedicareLine | MarketplaceLimitLine ? true : never
type _LineCovered = BracketTopLine | MedicareLine | MarketplaceLimitLine extends (typeof CONVERSION_LINES)[number] ? true : never
const _linesExhaustive: _LinesCover & _LineCovered = true
void _linesExhaustive

/** Narrowing guards over the one vocabulary (membership by the arrays, never a string prefix). */
export const isBracketTopLine = (line: ConversionLine): line is BracketTopLine =>
  (BRACKET_TOP_LINES as readonly string[]).includes(line)
export const isMedicareLine = (line: ConversionLine): line is MedicareLine => (MEDICARE_LINES as readonly string[]).includes(line)

/** A year's request to fill to a line (gap 6's KTD1): the engine converts the largest whole dollar whose SETTLED year
 *  (after the year's spending draw) lands at or under the line's aim in that year's own frame, or $0 where the year's
 *  rules lack the line (KTD6). Carried on the one `conversions` key beside the dollar amounts, never a sibling key. */
export interface ConversionLineTarget {
  readonly line: ConversionLine
}

/** One year's entry of `OverlayParams.conversions` (KTD1): a requested dollar amount, or a line to fill to. An amount
 *  plan's vector stays a plain `number[]`, so its bits never move. */
export type ConversionEntry = number | ConversionLineTarget

/** The entry is a line target (narrowing by shape: an amount is a number, a line target an object). */
export const isConversionLineTarget = (entry: ConversionEntry): entry is ConversionLineTarget => typeof entry !== 'number'

/** Does the year REQUEST a conversion: an amount above $0, or any line target (a line target reads as converting —
 *  the over-read the reach walk and the money picture may make, gap 6's U2 step 2; the engine may still size it to $0).
 *  A missing entry requests none. */
export function conversionRequested(entry: ConversionEntry | undefined): boolean {
  if (entry === undefined) return false
  return typeof entry === 'number' ? entry > 0 : true
}

/** A well-formed entry at the engine's boundary (`validateParams` and the overlay's backstop): a finite amount ≥ 0, or a
 *  plain object whose ONE key is a `line` inside the closed list ({@link CONVERSION_LINES}). Anything else is
 *  malformed. A line its year's rules lack is well-formed (it runs and converts $0, KTD6). */
export function conversionEntryWellFormed(entry: unknown): boolean {
  if (typeof entry === 'number') return Number.isFinite(entry) && entry >= 0
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
  const keys = Object.keys(entry)
  if (keys.length !== 1 || keys[0] !== 'line') return false
  const line: unknown = (entry as { readonly line: unknown }).line
  return typeof line === 'string' && (CONVERSION_LINES as readonly string[]).includes(line)
}

/** A line year's record on the year-by-year row (gap 6's U2 step 6): the line the year filled to (`kind`) and the
 *  dollar the fill aimed at in the year's own frame (`target`, the line's aim, `magiLandscape.lineAim`). Present only
 *  in a year where the line exists (the search ran), so the rows name the years the plan fills to its line. */
export interface LedgerLineFill {
  readonly kind: ConversionLine
  readonly target: number
}

// ---------------------------------------------------------------------------
// The recommendation Tier-2 goal (Act-4 · U15 — the surplus goal the solver
// optimizes ABOVE Tier 1, full-plan survival; the chosen-goal field the second beat sets).
// THE ONE canonical membership surface (the STATE_ROSTER precedent): the engine's
// ranking objective (`evaluate.ts`'s `OracleGoal` aliases this), the codec's enum
// gate, and the intake GoalPicker all read THIS array — a goal added to the union
// cannot silently skip them (the derived type + the codec's needVocab both track it).
// ---------------------------------------------------------------------------

/** The Tier-2 surplus goals the recommender ranks on above Tier 1's full-plan survival (R21):
 *  `leave-more` = maximize the after-tax-to-heirs bequest (first-order §1014/IRD at the
 *  disclosed heir bracket — never the gross figure); `pay-less-tax` = minimize the lifetime
 *  ALL-IN cost (income tax + the net ACA premium + Medicare — never income tax alone;
 *  Briggsy's 2026-10-05 ruling, {@link TaxAwareDistribution}).
 *  (`live-bigger-now` is a plan-named third goal deferred past U15 — it ranks a
 *  confidence-over-fixed-spending statistic, not a distributional dollar, so it joins this
 *  vocabulary additively when its objective wiring lands.) */
export const RECOMMENDATION_GOALS = ['leave-more', 'pay-less-tax'] as const
export type RecommendationGoal = (typeof RECOMMENDATION_GOALS)[number]

// Compile-time exhaustiveness (the OUTCOME_STATES pattern) — the array and the derived
// type can never drift, and the codec's needVocab reads the array.
type _GoalsCover = (typeof RECOMMENDATION_GOALS)[number] extends RecommendationGoal ? true : never
type _GoalCovered = RecommendationGoal extends (typeof RECOMMENDATION_GOALS)[number] ? true : never
const _goalsExhaustive: _GoalsCover & _GoalCovered = true
void _goalsExhaustive

// ---------------------------------------------------------------------------
// Tax-and-accounts overlay input (U2). Federal filing status is shared vocabulary
// (the engine's tax overlay + the persisted scenario both speak it). The overlay is
// OPTIONAL on the engine input: absent ⇒ the tax-blind spine (the reduce-to-spine
// validation/golden mode — Trinity/Bengen, NOT a product first-answer path); present
// ⇒ `simulate` runs the tax-aware decumulation (what the date first-answer requires —
// dateSearch rejects a tax-blind date as the superseded on-ramp).
// ---------------------------------------------------------------------------

/** Federal income-tax filing status. MFJ for the couple; flips to single the year after the
 *  first death (no QSS grace — §Strand 5). The engine's tax overlay re-exports this. */
export type FilingStatus = 'mfj' | 'single'

/** Exhaustive vocabulary array (the codec's membership surface). */
export const FILING_STATUSES = ['mfj', 'single'] as const
type _FilingsCover = (typeof FILING_STATUSES)[number] extends FilingStatus ? true : never
type _FilingCovered = FilingStatus extends (typeof FILING_STATUSES)[number] ? true : never
const _filingsExhaustive: _FilingsCover & _FilingCovered = true
void _filingsExhaustive

/**
 * The retirement-state vocabulary (the state-tax unit; the FILING_STATUSES / MEDICARE_EXTRAS_KINDS
 * precedent — the ONE canonical membership surface the engine's R19 gate, the codec, and the intake
 * picker read). It is the ROSTER FOOTPRINT + an EXPLICIT `'elsewhere'`:
 *   - the v1 PRICED subset `{NC, PA, FL}` (engine `PRICED_STATES` ⊆ this — asserted in
 *     `engine/stateTax.ts`) get their state income tax priced into every headline;
 *   - the DEFERRED roster `{SC, GA, DE}` are recognised-but-UNPRICED — a valid persistable value the
 *     engine takes on the structural `+ 0` no-op branch (byte-identical to the spine) until they are
 *     primary-pinned + built; the v1 picker does not expose them (they collapse to `'elsewhere'`);
 *   - `'elsewhere'` is an EXPLICIT member: a chosen "somewhere else" is a fact worth persisting,
 *     distinct from never-asked ABSENT (the field is optional/undefined for a pre-unit or unanswered
 *     household — the disclosed-out posture verbatim).
 * A value OUTSIDE this set crossing the untyped worker/codec boundary is corruption (R19 → the calm
 * indeterminate), NEVER silently treated as `'elsewhere'` — a typo'd `'NC'` silently unpriced would
 * UNDERSTATE tax for a household that meant a priced state (the survival-overstating, calm-but-wrong
 * direction). Pricing membership is `PRICED_STATES` (engine); this is the persistable/legal vocabulary.
 */
export const STATE_ROSTER = ['NC', 'PA', 'FL', 'SC', 'GA', 'DE', 'elsewhere'] as const
export type RetirementState = (typeof STATE_ROSTER)[number]

/** Roster membership guard — the enum-membership surface for the R19 gate + the codec (the untyped
 *  boundary means the compile-time `RetirementState` type is a promise the runtime must still check). */
export const isRetirementState = (s: string): s is RetirementState =>
  (STATE_ROSTER as readonly string[]).includes(s)

/** An account split by tax treatment (real dollars). Structurally the engine's
 *  `AccountBuckets`; the canonical plaintext vocabulary lives here in the leaf layer. */
export interface AccountBalances {
  /** Brokerage / after-tax: a withdrawal realizes a pro-rata capital gain. */
  readonly taxable: number
  /** Traditional / pre-tax (IRA/401k): withdrawals + RMDs are ordinary income. */
  readonly pretax: number
  /** Roth: tax-free growth and withdrawals. */
  readonly roth: number
  /** HSA (U3 · M5): the 4th, MEDICAL-EARMARKED bucket — qualified medical spend is tax-free and
   *  MAGI-invisible; it is NEVER a general drawdown source. Optional under the schemaVersion-2
   *  additive bump: absent ⇒ 0 ⇒ byte-identical to the 3-bucket model. */
  readonly hsa?: number
}

/** One person's per-account contribution streams (C2 — the accumulation plan's signed inflow
 *  term). Each stream is per-year real $, indexed by ABSOLUTE sim-year, AUXILIARY (a missing/
 *  short entry ⇒ $0 that year, never the end of data). The intake layer expands the entered
 *  flat-real amounts into these streams, applying the age-band contribution ceilings PER RUNWAY
 *  YEAR (the §109 super catch-up expires at 64 — a flat projection would compound legally-
 *  impossible amounts, the calm-but-wrong-optimistic sin); the ENGINE consumes the streams as
 *  given and enforces only the structural boundaries (per-path death truncation + the
 *  retirement stop + the HSA Medicare-enrollment zeroing — C2 §7/§3b). */
export interface PersonContributionStreams {
  /** → the taxable bucket; an after-tax dollar enters at FULL basis (basis += contribution). */
  readonly taxable?: readonly number[]
  /** → the pretax bucket (this person's OWN ledger slot when the per-person split is active). */
  readonly pretax?: readonly number[]
  /** → the roth bucket. */
  readonly roth?: readonly number[]
  /** → the hsa bucket; zeroed from THIS person's Medicare-enrollment onset (default: their
   *  65th sim-year — keyed to the contributing owner, never the spouse; C2 §3b). */
  readonly hsa?: readonly number[]
  /** Employer match — ALWAYS lands in the pretax bucket (the confirmed default rule), even
   *  when the employee deferral is Roth (a SECURE 2.0 §604 Roth match is a deferred option). */
  readonly employerMatch?: readonly number[]
  /** The part of `pretax` the tax return does not deduct (a traditional IRA deposit he said he does not deduct), so it stays in
   *  this worker's taxed pay. It is INSIDE `pretax`, never beside it: at most that year's `pretax` (validated, R19), and never
   *  added to a total. Read only through `pretaxPremium.deductedDepositsOf`. ABSENT ⇒ every pre-tax dollar comes off. */
  readonly pretaxNotDeducted?: readonly number[]
}

/** The accumulation construct (C2). Its PRESENCE — not its values — is the gate (§1): present ⇒
 *  the working-year zero-withdrawal clamp is live (§7) and the contribution inflows fold into the
 *  per-year update; ABSENT ⇒ the byte-identical decumulation-only engine. A zero-valued-but-
 *  constructed run is deliberately NOT byte-identical to construct-absent (the clamp changes
 *  working-year nets) — presence-keyed, never value-derived (a 1¢ contribution change must never
 *  flip the draw regime). */
export interface AccumulationParams {
  /** Per-person contribution streams, aligned by index to `people` (validated, R19). */
  readonly contributionsByPerson: readonly PersonContributionStreams[]
  /** The working-year tax floor (2026-10-20, KTD11): each person's entered working-year INVESTMENT
   *  income (annual real $, aligned by index to `people`, finite ≥ 0 — validated, R19), the raw
   *  vector the date route derives beside the IRMAA override (`intakeMap.buildDateInput` →
   *  `DateSearchInput` → `buildCandidateParams`). `simulate.cashTermsForYear` sums the slots of the
   *  members WORKING in a §7-clamped year into that year's outside income I, which the tax overlay
   *  prices at the costliest of three readings (excluded / ordinary / preferential). ABSENT ⇒ I = 0
   *  in every clamped year (presence-keyed; the three readings then coincide bit for bit). */
  readonly workingYearInvestmentByPerson?: readonly number[]
  /** The interest and dividends of someone who has STOPPED, while the other works (annual real $, by person, finite ≥ 0). It
   *  counts in the marketplace discount's income alone (`taxOverlay.marketplaceOutsideIncome`), never in the working year's tax,
   *  and only while that person lives. Asked where the one who stopped buys their own cover. ABSENT ⇒ byte-identical. */
  readonly stoppedInvestmentByPerson?: readonly number[]
  /** Each worker's health premiums taken from pay before tax, per ABSOLUTE sim year (real $): off that worker's taxable pay and
   *  payroll-tax wages, never off the year's cash in (W already holds the premium as money out). Rides only with
   *  `workingYearCostReal`; the date route cuts it where the main job, or its cover, ends. ABSENT ⇒ byte-identical. */
  readonly pretaxPremiumByPerson?: readonly (readonly number[])[]
  /** The working-year pay check (2026-10-21, `docs/plans/features/working-year-pay-check-build-spec.md`):
   *  W, the household's answer to what a year costs while anyone still works (annual real $, finite,
   *  0 ≤ W ≤ `ENGINE_MAX_DOLLAR` — validated, R19). Its PRESENCE keys every new working-year term (the
   *  pay check and the earnings test, KTD1); ABSENT ⇒ every run is byte-identical to the run without
   *  it. It rides only with the tax AND healthcare overlays (the check charges payroll and income tax,
   *  and Medicare is priced only under healthcare). Lands on each candidate through `DateSearchInput`
   *  (`buildCandidateParams` rebuilds this construct, so a W placed on the base construct is dropped). */
  readonly workingYearCostReal?: number
  /** The employer's HSA dollar inside each person's `hsa` stream, per person (aligned by index to
   *  `people`) and per ABSOLUTE sim-year, scaled by the same family factor the deposit is (R7, KTD6):
   *  the pay check charges a worker only their OWN deposits, so it subtracts this share. Each entry is
   *  finite ≥ 0 and never above that person's `hsa[t]`; it rides only with `workingYearCostReal`. */
  readonly employerHsaByPerson?: readonly (readonly number[])[]
  /** Build 2, the working-year left over (`docs/plans/features/working-year-surplus-build-spec.md`, R7–R11): the
   *  whole-dollar year-0 Left over a "saved" answer was given against — the household said all of a working
   *  year's left over goes into savings, at this figure. A whole dollar, 1 ≤ x ≤ `ENGINE_MAX_DOLLAR`, and only
   *  beside `workingYearCostReal` (validated, R11); intake carries it only while W is fresh (R7). Each clamped
   *  working year in which everyone is alive then credits the smallest of the year's cash, that cash on the
   *  printed grain, the run's own year-0 Left over on that grain, and this figure, to the taxable account at
   *  year end (R8, R9). ABSENT ⇒ no credit code runs: every run is byte-identical to the run without it.
   *  Lands on each candidate through `DateSearchInput`, as W does. */
  readonly workingYearLeftOverSavedReal?: number
  /** Retirement spending that starts at the FIRST of two stops (the spending-by-year build, feature 2), written per tested
   *  stop by `buildCandidateParams`. From `fromYear` (a sim year) the budget's years are counted, in place of the last stop.
   *  A YEAR BETWEEN (`t >= fromYear` with a living worker) stays a working year: pay, taxes, deposits and cover are untouched,
   *  and its cost is the year's retirement spending, medical growth in, plus `premiumsReal`, in place of
   *  {@link workingYearCostReal}. `premiumsReal`: the health premiums the later job still takes out of pay, above $0; ABSENT
   *  where cover is charged elsewhere or none was entered. `monthsBefore`: how many months of `fromYear` the first stopper
   *  still works, 1 to 11; they are charged at {@link workingYearCostReal}. ABSENT ⇒ retirement spending from January. Only
   *  beside `workingYearCostReal`. ABSENT ⇒ every run is byte-identical to the run without it. */
  readonly retirementSpending?: { readonly fromYear: number; readonly monthsBefore?: number; readonly premiumsReal?: number }
}

/** One person's COMPILED other-income leaf (R40 · KTD-4) — the per-year real-$ vectors
 *  `compileIncomeStreams` pre-weights at build time, indexed by ABSOLUTE sim-year, AUXILIARY (a
 *  missing/short entry ⇒ $0 that year, never the end of data). TWO death-state variants are pre-summed
 *  across this person's streams so the path loop does ZERO allocation — it only SELECTS (KTD-4): FULL
 *  while the owner lives, SURVIVOR (`Σ streams·survivorPct`, derived PER-STREAM) once the owner has died
 *  with the spouse alive, $0 once both are dead. `gross` nets the household withdrawal (seam 1);
 *  `taxable` enters `nonSSordinary` (seam 2 — SS-§86 / ACA-MAGI / IRMAA-MAGI ride it, KTD-1); `investment`
 *  is the part of `taxable` that is net investment income (the surtax build's KTD4). Each vector
 *  is DROPPED when all-zero (`nonZero`), so absence is the reduce-to-spine signal — never a zero-fill. */
export interface PersonIncomeStream {
  /** FULL gross (owner alive): Σ this person's streams' per-year real $. */
  readonly grossFull?: readonly number[]
  /** FULL taxable: Σ streams' `gross·effectiveTaxableFraction`. */
  readonly taxableFull?: readonly number[]
  /** SURVIVOR gross (owner dead, spouse alive): Σ streams' `gross·survivorPct` — derived PER-STREAM,
   *  never a scalar reweight of FULL (KTD-4 — a single household survivor scalar is the swap-mutant bug). */
  readonly grossSurvivor?: readonly number[]
  /** SURVIVOR taxable: Σ streams' `gross·survivorPct·effectiveTaxableFraction`. */
  readonly taxableSurvivor?: readonly number[]
  /** FULL investment income (the 3.8% surtax build, `docs/plans/features/niit-surtax-build-spec.md` KTD4): Σ the
   *  streams' taxable part that is net investment income (IRC §1411(c)(1)(A); Form 8960) — a rental's, an `other`
   *  stream's (KTD6's stopgap until the household is asked) and a `qualified: false` annuity's
   *  (`gross·effectiveTaxableFraction`, the same per-stream term as {@link taxableFull}); a pension's, alimony's and a
   *  `qualified: true` annuity's add 0. So each entry is at most the same year's `taxableFull` entry. */
  readonly investmentFull?: readonly number[]
  /** SURVIVOR investment income: {@link investmentFull}'s streams × each stream's `survivorPct`, inside the owner's
   *  window, exactly as {@link taxableSurvivor} is built. */
  readonly investmentSurvivor?: readonly number[]
}

/** The other-income construct (R40 · KTD-3). Its PRESENCE on `OverlayParams.income` — not its values —
 *  is the reduce-to-spine key (R40.6): ABSENT ⇒ the byte-identical no-income engine. Compiled ONCE in
 *  `buildParams` (income is Y-invariant — KTD-8a), never per date-search candidate. */
export interface IncomeParams {
  /** Per-person compiled leaves, aligned by index to `people`; the OWNER's own death gates each (KTD-7). */
  readonly incomeByPerson: readonly PersonIncomeStream[]
}

/** An inherited IRA's withdrawal pace (the Act 5 plan's KTD21): only what the law requires; even amounts over
 *  the years left through the law's last year; or even amounts ending in a chosen earlier calendar year. Every
 *  year takes at least the law's minimum and at most the balance. */
export type InheritedPace =
  | { readonly kind: 'law-minimum' }
  | { readonly kind: 'even' }
  | { readonly kind: 'even-to-year'; readonly lastYear: number }
/** The pace kinds, the R19 membership vocabulary (`validateParams`). */
export const INHERITED_PACE_KINDS = ['law-minimum', 'even', 'even-to-year'] as const satisfies readonly InheritedPace['kind'][]
type _PaceKindsCover = InheritedPace['kind'] extends (typeof INHERITED_PACE_KINDS)[number] ? true : never
const _paceKindsCovered: _PaceKindsCover = true
void _paceKindsCovered

/** Who gets an inherited IRA when the heir dies first (KTD22): the other member keeps its schedule and its
 *  last year; someone else takes it out of the run in that year. */
export const INHERITED_LEFT_TO = ['other-member', 'someone-else'] as const
export type InheritedLeftTo = (typeof INHERITED_LEFT_TO)[number]

/** One calendar year's withdrawal the custodian reported for a year before the asked year (KTD25). */
export interface InheritedEarlierWithdrawal {
  readonly calendarYear: number
  readonly amount: number
}

/**
 * One entered inherited traditional IRA, as the engine runs it (the Act 5 plan's U12; KTD21 to KTD25). Version 1's
 * case only: a non-spouse heir who is not an eligible beneficiary, of an owner who died in 2020 or later (intake
 * refuses every other case, KTD17). One per account, never pooled (26 CFR 1.408-8(e)).
 *
 * Its balance sits INSIDE the authoritative total (KTD22): it counts in `initialPortfolio` and the R19 sum gate
 * beside the buckets, and grows by the year's one shared factor, but it is outside `AccountBuckets` and the
 * withdrawal order, so no conversion, spending policy, owner RMD or first-death rollover can reach it. Each year it
 * pays out its paced withdrawal, which counts toward the year's spending need first (any part beyond the need
 * moves to taxable at full basis), and it is the year's last source when the general accounts run short.
 *
 * Every asked figure carries its calendar year (KTD25): the ledger takes its first paced withdrawal in the row of
 * `openYear` (`openYear − startCalendarYear`). An earlier row (a plan aged past its build year) computes no
 * minimum for a year already past and books the custodian's reported withdrawal as income only (its money is
 * already in today's balances or spent); the same holds for what has already come out in `openYear`.
 */
export interface InheritedLedgerParams {
  /** The dead owner's birth year. */
  readonly ownerBirthYear: number
  /** Born January to June: present only where the law draws its line by date (an owner born in 1948 or 1949). */
  readonly ownerBornFirstHalf?: boolean
  /** The dead owner's death year (2020 or later). */
  readonly ownerDeathYear: number
  /** Did the owner die before April 1? Present only when the death fell in the required-beginning year. */
  readonly ownerDiedBeforeApril1?: boolean
  /** The heir, an index into `people` (whose birth year the schedule reads). */
  readonly heirIndex: number
  /** The account's balance today — part of `initialPortfolio` (KTD22). */
  readonly balance: number
  /** The calendar year the asked figures belong to (KTD25). */
  readonly openYear: number
  /** That year's whole minimum: the custodian's figure, or the one computed from last December 31's balance; for a
   *  death in that year, the owner's amount still to come out plus `takenInOpenYear` (intake's `openYearFigureOf`). */
  readonly openYearFigure: number
  /** What has already come out in `openYear` (income in that row with no balance). */
  readonly takenInOpenYear: number
  /** The owner's own death-year minimum left on December 31 of the death year (KTD25; 54.4974-1(g)(3)): owed in
   *  `openYear` beside that year's own minimum, and `takenInOpenYear` counts against the two together (gap 3's
   *  review: a make-up taken this year sits in it). Present only when the owner died the year before `openYear` on
   *  or after the required beginning date. */
  readonly deathYearUntaken?: number
  /** The custodian's reported withdrawal for each calendar year from `startCalendarYear` to `openYear − 1`. */
  readonly earlierWithdrawals: readonly InheritedEarlierWithdrawal[]
  readonly pace: InheritedPace
  /** Who gets it if the heir dies first — required for a couple, absent for one person. */
  readonly leftTo?: InheritedLeftTo
  /** On a run of one person whose spouse has passed: the late heir's birth year, for an account that was theirs. Its yearly
   *  minimums keep the late heir's own divisor, as in a couple's run. ABSENT: `heirIndex`'s own birth year. */
  readonly heirBirthYear?: number
}

/** One home sale's figures as intake hands them to the engine (gap 5's KTD4; the input `homeSaleTaxableGain` in
 *  `src/engine/homeSale.ts` reads, re-exported there). */
export interface HomeSaleGainInput {
  /** What the home sells for after agent fees and closing costs (the amount realized), in TODAY's dollars. */
  readonly soldForReal: number
  /** What was paid for it, as R4 asks it (the basis the law reads: {@link OneTimeHomeSale.paidDollars}), in the FIXED
   *  dollars it was paid in. */
  readonly paidDollars: number
  /** Whether any of the gain may be left out (KTD6: decided by intake from the main-home answer and the list). */
  readonly excludable: boolean
  /** The household-figure deflator for the sale year (fixed dollars ÷ this = today's dollars): finite, above 0. */
  readonly deflator: number
  /** A sale when care begins, where someone's care in a care home began four or more years before it: only the single
   *  amount is left out, whoever is living ({@link CareHomeParams.homeSale}). Absent on every other sale. */
  readonly singleOnly?: true
}

/**
 * One piece of one-time money in as the engine runs it (gap 5's plan, `docs/plans/features/one-time-money-in-build-
 * spec.md`, KTD1 to KTD3 and KTD12; the saved form is {@link OneTimeInflow}). Its cash joins the taxable account at
 * the END of its calendar year at full cost basis, through the same four year-end sites as build 2's left-over credit,
 * on every path that is still funded and still living in that year: never income, never spending, never a deposit
 * (`contributionTotal` feeds the ACA empty-overlap throw), and a year that runs the money out forfeits it.
 */
export interface OneTimeInflowParams {
  /** The CALENDAR year the money arrives; the engine reads it as sim year `year − startCalendarYear` (KTD1), so
   *  every stop the date search tests credits the same calendar year. */
  readonly year: number
  /** The money that joins the taxable account, in today's dollars: a gift's amount, or a home sale's kept figure
   *  ($0 for a sale that had closed by the save year, R17). At least $0. */
  readonly cashReal: number
  /** Gap 5's U9: PRESENT exactly on a home sale (KTD4, KTD7): the figures its gain is computed from, the shape
   *  `homeSaleTaxableGain` (`src/engine/homeSale.ts`) reads, so the run and intake's read-back share one input. The
   *  sale's federally taxed slice is a long-term gain in its year (federal tax, §86, both MAGIs); its state channels
   *  ride their own treatments. A sale carries no heir fields (a home is the household's, KTD10). ABSENT on a gift. */
  readonly homeSale?: HomeSaleGainInput
  /** On a couple's plan only, for an item that is ONE person's: that person, an index into `people` (KTD12). Present
   *  exactly when {@link leftTo} is; both absent for an item that is both people's and on a one-person plan. */
  readonly heirIndex?: number
  /** `'someone-else'`: the item counts only while {@link heirIndex} is living in its year (living while
   *  `t < deathOffset`); `'other-member'`: it counts while anyone is. */
  readonly leftTo?: InheritedLeftTo
}

/** One person's cover before Medicare, as the plan has it: every price a full yearly price by ABSOLUTE sim year (real $), 0
 *  from their 65th sim year; with `monthsAt65`, that year holds those months' price and the years after it 0. */
export interface PersonCoverInput {
  /** Their own part of the marketplace price and of its benchmark, on the age curve (`intakeMap.marketplaceSharesByYear`). */
  readonly marketplacePremium: readonly number[]
  readonly marketplaceBenchmark: readonly number[]
  /** A plan that is not on the marketplace. `whole`: until Medicare. `cobra`: the old job's plan for 18 months, then the
   *  marketplace. */
  readonly other?: { readonly kind: 'whole' | 'cobra'; readonly premium: readonly number[] }
  /** The months of the year they turn 65 that come before Medicare, where a birth month gives any (`turning65.ts`). */
  readonly monthsAt65?: number
  /** They have stopped, another person still works, and the plan at work does not cover them: their cover is their own from
   *  the year they stopped. `discount` false: they could join that plan, so they get no marketplace discount while it lasts
   *  (26 U.S.C. §36B(c)(2)(B), (C); 26 CFR §1.36B-2(c)(3)). What that plan costs is never asked, and the law gives the
   *  discount back where it is dear, so a yes can read too low. */
  readonly own?: { readonly discount: boolean }
}

/** What B9 knows of the months before the birthday of someone who turns 65 in the plan's first year. `priced`: what their own cover
 *  costs in them is in the price lists. `atWork`: a plan at work covers them ($0) for as long as that cover lasts. Neither: B9
 *  can't price those months, so the year stays whole on Medicare. */
export interface FirstYearCover {
  readonly priced: boolean
  readonly atWork: boolean
}

/** One household member, in the builder's vocabulary: their whole-year age at sim year 0 and
 *  their work-stop offset in sim-years (`retirementAge − currentAge`; ≤ 0 = already retired).
 *  In the date sweep every still-working person's offset IS the candidate `Y` (§0), except the one
 *  who keeps working after it (`LaterStop`), whose offset is `Y` plus their own extra years. */
export interface HealthStreamPerson {
  readonly currentAge: number
  readonly retireOffset: number
  /** When this person's cover at work ends, in sim-years: their own stop, but `Y` where their later job gives no cover for
   *  them both (the separate-stops build's D5: Medicare follows the cover, not the job). REQUIRED: read as the stop, it
   *  would drop years of premiums. */
  readonly coverOffset: number
  /** How many months of year `coverOffset` that cover still runs, 1 to 11, from January. `coverOffset` stays the year it ends
   *  in, so every price starts that year. Absent: it ends on January 1. */
  readonly coverMonths?: number
  /** That cover ended some time before the plan's first year, held to it here: COBRA's 18 months may be over, so its first year
   *  takes the dearer of COBRA and the marketplace. Absent: it ends when `coverOffset` says. */
  readonly coverEndedBefore?: true
}

/** What one future's own health lists are built from (`healthcareStreams.streamsForFuture`): the tested stop's people, the entered
 *  schedules before any gate, and each person's own part of the price. */
export interface CoverByFuture {
  readonly people: readonly HealthStreamPerson[]
  readonly entered: {
    readonly oopMedical?: readonly number[]
    /** Each worker's yearly pay plus investment income, as `EnteredHealthSchedules.workingYearIrmaaMagiByPerson`. */
    readonly workingYearIrmaaMagiByPerson?: readonly PayByYear[]
  }
  /** Absent where the run prices no cover before Medicare. */
  readonly parts?: readonly PersonCoverInput[]
  /** Whether the run's lists carry `preMedicareCover`; its presence changes how a $0 benchmark is read, so a future's never adds it. */
  readonly splitByPerson: boolean
  /** The last cover at work ends at a tested stop, not some time in the past (`composeCover`). */
  readonly coverEndsAhead: boolean
}

/** The engine-side tax/accounts overlay input (U2). `taxEnabled` and `rmdEnabled` are INDEPENDENT
 *  switches (RMD is a forced-distribution mechanic, not a tax). `buckets` must sum to
 *  `initialPortfolio` (validated, R19); the >10yr-younger-spouse JLLS divisor (M6b·A) and the
 *  optional per-person pre-tax split (M6b·B, `pretaxByPerson`) ride on top. */
export interface OverlayParams {
  readonly taxEnabled: boolean
  readonly rmdEnabled: boolean
  /** The simulation's year-0 calendar anchor (drives RMD ages + the senior-bonus 65+ count). */
  readonly startCalendarYear: number
  /** Aggregated initial account split; the sum must equal `initialPortfolio`. */
  readonly buckets: AccountBalances
  /** Per-person INITIAL pre-tax split (U2·M6b·B), aligned by index to `people` (owner = 0, spouse
   *  = 1). Its sum must equal `buckets.pretax` (validated, R19). PRESENT ⇒ each spouse's IRA forces
   *  its OWN RMD on its OWN age (+ its own sole-spouse Joint-Life beneficiary), and a deceased
   *  spouse's IRA rolls to the survivor. ABSENT ⇒ the M6a aggregate pool (all pre-tax on the owner)
   *  — the byte-identical default. P2 intake maps the schemaVersion-2 `PersonAccounts.pretax` here. */
  readonly pretaxByPerson?: readonly number[]
  /** No retirement account pays for anything before its owner turns 60 (the separate-stops build's D6 and D7: the household's
   *  own rule, "nothing before 59½", read on whole-year ages). Pre-tax money opens owner by owner, so it needs
   *  {@link pretaxByPerson}. The Roth pot has no per-owner ledger, so it opens when every living owner of it is 60: each
   *  person named here (they have a Roth account), and each person a conversion has moved pre-tax money for.
   *  A year whose open money cannot pay its need counts as savings running out. The HSA and an inherited IRA are never
   *  held. ABSENT ⇒ nothing is held, byte-identical. */
  readonly retirementHold?: { readonly rothOwners: readonly boolean[] }
  /** The household says it saves the income a year nobody works leaves after its spending, health premiums and tax: the
   *  year's left over lands in the taxable account at year end, at full basis, on each track its own. A year the money
   *  runs out saves nothing. Carried only for that answer; ABSENT ⇒ what is left is kept nowhere. */
  readonly retiredIncomeSaved?: true
  /** Year-0 cost basis of the taxable bucket (real $). REQUIRED when `taxEnabled` and the taxable
   *  bucket is non-empty — no safe default (burned/062); the engine rejects an absent basis (R19). */
  readonly initialTaxableBasis?: number
  /** Initial filing status; the engine flips it to single at the sampled first death (M6a). */
  readonly filing: FilingStatus
  /** The household's retirement state of residence (the state-tax unit). ABSENT/undefined ⇒ the
   *  disclosed-out posture: NO state income tax is priced and the layer is a structural `+ 0` no-op
   *  (byte-identical to the spine). PRESENT + in `PRICED_STATES` (engine) ⇒ that state's income tax
   *  folds into the SAME per-year gross-up fixed point as federal tax (a second addend, never bolted
   *  on after) and into `totalTaxPaidReal`. A recognised-but-unbuilt roster code or `'elsewhere'` is
   *  a legitimate value the engine also takes on the `+ 0` branch. This flag lives on `params.overlay`
   *  (the `healthcareEnabled` precedent) so the route's BUILT params carry it — the S5 producer's-output
   *  state-priced predicate reads it there, never re-deriving geography. R19-validated at the boundary. */
  readonly retirementState?: RetirementState
  /** Per-year requested Roth conversions, indexed by ABSOLUTE year (clamped to the legal pre-tax
   *  pool net of the non-convertible RMD inside the engine). Each entry is a dollar amount or, since gap 6's U2
   *  (KTD1), a line target the engine sizes inside the year ({@link ConversionEntry}). */
  readonly conversions?: readonly ConversionEntry[]
  /** Per-year `bracket-fill` ceiling OVERRIDE (the max discretionary pre-tax draw), indexed by
   *  ABSOLUTE year. Read ONLY when `drawdownPolicy` is `bracket-fill`. An EXPLICIT entry wins
   *  (the direct-caller / P4-solver injection seam); a MISSING entry is ENGINE-DERIVED per
   *  path-year (U11, `magiLandscape`): the min of the active rails' fill headrooms — the next
   *  federal bracket edge, the 400%-FPL ACA cliff in a priced cliff-regime year, and the next
   *  IRMAA step where the recorded MAGI is actually billed inside the horizon. The old
   *  missing-entry ⇒ +Infinity ⇒ silent pre-tax-first degrade is retired — a caller wanting the
   *  uncapped shape passes an explicit +Infinity. IN-MEMORY params only, never persisted
   *  (+Infinity would null under JSON/IndexedDB — DND 009). */
  readonly bracketFillCeilings?: readonly number[]
  // --- U3 healthcare overlay streams (consumed from M3 Slice 4; absent/`healthcareEnabled` false ⇒
  //     the healthcare-blind path, byte-identical to the spine). Each cost stream is per-year real $,
  //     indexed by ABSOLUTE year, and carries its own `Number.isFinite`-FIRST R19 guard at
  //     `validateParams` (insights 008/010) — as-we-go (DON'T front-load a guessed input shape). ---
  /** Master switch for the pre-65 ACA / post-65 IRMAA healthcare overlay. ABSENT/false ⇒ no healthcare
   *  cost is priced (reduce-to-spine). NOTE: enabling alone never prices a premium — the per-year ACA
   *  predicate ALSO requires a finite positive `enrolledPremium[t]`, so a stray `true` in a year with no
   *  premium is inert (the finiteness-FIRST predicate, M3 Slice 4). */
  readonly healthcareEnabled?: boolean
  /** Selects the ARPA/IRA ENHANCED applicable-% table (no 400%-FPL cliff; flat 8.5% open top band) over
   *  the statutory cliff regime (`acaApplicablePercentageEnhanced` vs `acaApplicablePercentage`). Both
   *  tables ship verbatim from primary law (never faked), so the caller picks the regime matching the
   *  plan year's enacted subsidy law. ABSENT/false ⇒ the statutory cliff regime. */
  readonly enhancedSubsidies?: boolean
  /** Per-year Second-Lowest-Cost Silver Plan premium (real $), the §36B benchmark the Premium Tax Credit
   *  is computed against (`PTC = max(0, slcsp − applicable% × MAGI)`), indexed by ABSOLUTE year. */
  readonly slcsp?: readonly number[]
  /** Who holds which cover before Medicare, by person and ABSOLUTE year: each person's part of the year's full price
   *  (`healthcareStreams.composeCover`). Read as PROPORTIONS only (the split by person), so a copy that raises both price lists by
   *  one percent needs no edit here. Its presence also says a benchmark of $0 means "nobody gets the discount this year"
   *  (`acaRegime.discountRulesInYear`). ABSENT for a plan where everyone under 65 is on the marketplace once cover at work ends. */
  readonly preMedicareCover?: readonly PersonCoverParts[]
  /** What a future whose deaths change the health lists builds its own from ({@link CoverByFuture}): a couple alone. A copy that raises the
   *  two price lists raises the prices in here with them (`stress.withDearerPremiums`). ABSENT ⇒ every future reads the lists above. */
  readonly coverByFuture?: CoverByFuture
  /** Per-year premium the household pays before Medicare, BEFORE any PTC (real $), indexed by ABSOLUTE year — the
   *  structural upper bound on the net premium (`net = max(0, enrolled − PTC)`). With `preMedicareCover` it holds every
   *  person's plan, on the marketplace or not. A finite positive value in a pre-65 year, a working one included, triggers
   *  the ACA fixed point (M3 Slice 4). */
  readonly enrolledPremium?: readonly number[]
  /** The 2 PRE-SIM IRMAA-MAGI values `[MAGI[−2], MAGI[−1]]` (real $), seeding the post-65 IRMAA
   *  2-year-lagged feed-forward (M4). Year t's surcharge keys off IRMAA-MAGI[t−2]; for t < 2 that
   *  year is before the sim, so the caller supplies the household's actual prior MAGI (e.g. from recent
   *  returns). REQUIRED (fail-loud, never default 0) iff a member is Medicare-enrolled (≥65) in year 0
   *  (needs seed[0]) or year 1 (needs seed[1]); a default-0 would falsely zero the surcharge →
   *  understate cost → overstate survival (the cardinal calm-but-wrong sin). Unused once the sim has
   *  ≥2 years of its own history. ABSENT is legitimate when no one is near 65 at the start. */
  readonly irmaaMagiSeed?: readonly number[]
  /** Per-person Medicare-enrollment ONSET in SIM-YEAR terms (C3 §3b), aligned by index to `people`:
   *  person i is Medicare-enrolled (IRMAA-priced + Part B-billed) from sim-year
   *  `medicareOnsetSimYear[i]`; values ≤ 0 mean enrolled before the sim. ABSENT ⇒ the biological-65
   *  default (`t ≥ 65 − currentAge_i` ⇔ `currentAge_i + t ≥ 65` — provably today's predicate
   *  verbatim, byte-identical). The date-search supplies `onset_i = max(65 − currentAge_i,
   *  retireOffset_i)` (employer coverage past 65 delays Medicare — the only off-switch for a member
   *  working past 65, since no premium stream gates IRMAA; `healthcareStreams.ts` builds it). ONLY
   *  the IRMAA gate + pricing count key off this; the §63(f)/senior-bonus `count65` and the ACA
   *  `pre65` denominator stay BIOLOGICAL (a 65+ worker still gets the age-65 deduction and is still
   *  not a marketplace member). The HSA contribution zeroing keys off the contributing OWNER's onset. */
  readonly medicareOnsetSimYear?: readonly number[]
  /** Who turns 65 in the plan's FIRST year with the months before their birthday priced, aligned by index to `people`: their year is
   *  split into those months and then Medicare, as any later one is (`turning65.partYearsFor`). `true` only where B9 holds what
   *  the months cost (a price in the two lists above, or an explicit 0 for cover at work): intake decides it, and on the date route
   *  each tested stop does (`healthcareStreams.ts`). ABSENT ⇒ the first year is whole, byte for byte. */
  readonly medicareMidFirstYear?: readonly boolean[]
  /** Per-year ADDITIVE working-year IRMAA-MAGI override (real $, C3 §3b), indexed by ABSOLUTE year:
   *  the overlay records `irmaaMagiHistory[t] = override[t] + computed irmaaMagi` — ADDITIVE, never
   *  replacement (a working-year Roth conversion, claimed-while-working SS, or a 73+ worker's RMD
   *  lands in the COMPUTED component; replacement or `max()` would understate the sum; additive errs
   *  only conservative/later and equals replacement in the common clamped working year whose computed
   *  MAGI is exactly 0). REQUIRED (coverage-gated at `validateParams`) for bridge years inside the
   *  IRMAA lookback of any member's onset: the lagged read at such a year otherwise finds a clamped
   *  working year's ≈$0 computed MAGI → lowest tier → understated surcharge → a falsely-EARLY date,
   *  SILENTLY (0 is finite — the fail-loud seed guard only catches undefined/NaN). Built
   *  from the entered working-year income, whole pay (`healthcareStreams.ts`); each path hands the overlay these figures less
   *  what the year's taxable pay leaves out (`simulate.medicareIncomeOverride`). */
  readonly irmaaMagiOverride?: readonly number[]
  /** Per-person Medicare-EXTRAS monthly premium (real $ — Part D / Medigap / Medicare-Advantage
   *  beyond Part B), aligned by index to `people` (owner = 0, spouse = 1); the ask-for-Medicare-
   *  extras unit (wf_efc6ece2-675). Charged as a per-person HETEROGENEOUS vector: each year adds
   *  Σ over {living ∩ Medicare-enrolled} of THAT person's own `extras[i] × 12`, ending at each
   *  death — NEVER `enrolledCount × average` (count×avg reproduces the optimistic survivor
   *  under-charge per-person pricing exists to kill: the surviving high-premium spouse keeps
   *  their FULL premium). Enrollment gates on the same onset machinery as Part B
   *  ({@link medicareOnsetSimYear} / biological-65 default). REAL-FLAT, unlike Part B (no
   *  sourced trend exists — disclosed in both homes). EXCLUDED from the HSA qualified-spend cap
   *  (Pub 969: Medigap is not a qualified premium — extras must never ride the `medicareCost`
   *  arg into `hsaQualifiedSpend`). ABSENT or all-zero ⇒ byte-identical reduce-to-spine
   *  (Σ 0 — the shipped Medicare goldens are a superset, never perturbed). Values are RESOLVED
   *  dollars (the intake's payment fork resolves entered / affirmed-$0 / typical BEFORE the
   *  engine — the engine never sees provenance). */
  readonly medicareExtrasMonthly?: readonly number[]
  // --- U3 · M5: the HSA spend-side inputs (absent / `buckets.hsa` 0 ⇒ the 3-bucket path,
  //     byte-identical — the as-we-go default). ---
  /** Per-year out-of-pocket QUALIFIED medical cost (real $), indexed by ABSOLUTE year. CAP-ONLY —
   *  PINNED: it sizes the HSA qualified-spend cap and NEVER joins the funding need (the household
   *  spending figure is DEFINED as already including OOP medical — the containment premise; premiums
   *  are the only health cost priced on top). At `buckets.hsa = 0` the stream is inert. */
  readonly oopMedical?: readonly number[]
  /** WHICH person owns the household HSA (the `people` index: 0 = owner, 1 = spouse). The 65+
   *  Medicare-premium spend privilege keys to the OWNER's age, never the spouse's (Pub 969), so this
   *  is REQUIRED whenever `taxEnabled` and the run can ever hold HSA dollars (`buckets.hsa > 0` OR a
   *  positive hsa contribution stream — C2 re-derived the liveness property) — a person-0 default
   *  would mis-key the privilege for a spouse-owned HSA (burned/062). On the owner's death the HSA
   *  rolls to the surviving spouse and the privilege re-keys immediately. */
  readonly hsaOwnerIndex?: number
  // --- C2: the accumulation construct (the pre-retirement saving phase). ABSENT ⇒ the
  //     byte-identical decumulation-only engine (presence-keyed, §1). ---
  /** The accumulation construct (C2): per-person per-account contribution streams. PRESENT ⇒ the
   *  working years carry the contribution inflow and the household's spending net is clamped to 0
   *  while a LIVING person is still working (the household lives on salary — §7); the engine
   *  rejects `initialPortfolio === 0` with the construct present (a $0 start would read depleted
   *  at t=0 and silently swallow every contribution — R19). */
  readonly accumulation?: AccumulationParams
  // --- R40: the other-income construct (ongoing non-earned income — pension/rental/annuity/alimony/
  //     other). ABSENT ⇒ the byte-identical no-income engine (presence-keyed, R40.6). ---
  /** Compiled per-person other-income leaves (R40). PRESENT ⇒ each year's gross nets the household
   *  withdrawal (seam 1) and the taxable portion enters `nonSSordinary` ONCE (seam 2 — SS-§86 / ACA-MAGI /
   *  IRMAA-MAGI all ride the single producer, KTD-1); the per-owner SURVIVOR variant is selected at the
   *  owner's sampled death (KTD-4/KTD-7). Income passes the date-sweep UN-truncated (Y-invariant, KTD-8a). */
  readonly income?: IncomeParams
  // --- The Act 5 plan's U12: inherited IRAs (KTD21 to KTD25). ABSENT ⇒ the byte-identical engine
  //     (presence-keyed, AE7): every term the ledgers add is structurally absent, never `+ 0`. ---
  /** One ledger per entered inherited IRA. Requires `taxEnabled` (R19). Their balances count in
   *  `initialPortfolio` beside `buckets` (the R19 sum gate reads both). */
  readonly inheritedIras?: readonly InheritedLedgerParams[]
  // --- Gap 5's U2: one-time money in (KTD2). ABSENT ⇒ the byte-identical engine: every year-end site reads build 2's
  //     credit alone, and no row carries a one-time field. Never an empty list (R19 refuses one). ---
  /** One entry per inheritance or gift (U9 adds a home sale). Requires `taxEnabled` (R19). */
  readonly oneTimeInflows?: readonly OneTimeInflowParams[]
  // --- The yearly yield build's U3 (`docs/plans/features/yearly-yield-build-spec.md`, KTD4): the taxable money's yearly
  //     yield profile. ABSENT ⇒ no yield (presence-keyed, so hand-built fixtures keep their figures). ---
  /** The yield rates the taxable money pays each year (`src/intake/taxableYield.ts`, the one producer): `pool`, year 0's
   *  dollar-weighted profile over the entered brokerage accounts (a typed 1099 at its own rates, an untyped account at the
   *  estimate), and `built`, the estimate every dollar the run moves into taxable money carries (R7). Attached by
   *  `buildOverlay` to every tax-on run. Carried and validated since U3; charged since U4 (`taxOverlay.ts`, KTD6): each
   *  funded year whose opening taxable balance is above $0 pays that balance times the running profile, reinvested. */
  readonly taxableYield?: TaxableYieldProfile
  /** The capital loss carried into the plan's first year (`engine/capitalLoss.ts`), in that year's dollars: finite and
   *  above $0. It comes off each year's gains, then off other income up to the law's yearly limit, working years included,
   *  and what is left loses value with prices. Requires `taxEnabled`. ABSENT ⇒ no loss: byte-identical (a $0 is refused, so
   *  there is one OFF shape). */
  readonly capitalLossCarryover?: number
  /** What the household could itemize, and its giving ({@link ItemizedParams}). Requires `taxEnabled`. ABSENT ⇒ the standard
   *  deduction and no gift from an IRA: byte-identical (an entry with nothing in it is refused, so there is one OFF shape). */
  readonly itemized?: ItemizedParams
  /** The household's set withdrawals ({@link SetWithdrawalParams}). Requires `taxEnabled` and `pretaxByPerson`. ABSENT ⇒ none:
   *  byte-identical (all zeros is refused, so there is one OFF shape). */
  readonly setWithdrawals?: SetWithdrawalParams
}

/** What the household takes from each kind of account by its own choice, one figure a sim year (absolute, so a stop-date search
 *  never moves them), real dollars, finite, at least $0 (`engine/setWithdrawals.ts`). Several set withdrawals add up here. */
export interface SetWithdrawalParams {
  /** Each person's own pre-tax money, aligned to `people`: $0 in every year before they turn 60. */
  readonly pretaxByPerson: readonly (readonly number[])[]
  readonly taxable: readonly number[]
  readonly roth: readonly number[]
}

/**
 * What a run may deduct in place of the standard deduction (`engine/itemized.ts`), and whether its giving comes straight from
 * an IRA. Every dollar here is ALREADY inside the household's spending: the engine never adds one to it, so a figure the
 * spending does not hold must stay out. At least one of the three money figures is above $0, or `medical` is set. Real
 * dollars, finite, at least $0. State income tax is the engine's own figure for the year, never entered.
 */
export interface ItemizedParams {
  /** Property tax by sim year, one entry a year of the horizon at least: $0 once the main home is sold. */
  readonly propertyTaxReal: readonly number[]
  /** Interest on the loans that bought, built or improved the home, by sim year as {@link propertyTaxReal}, AFTER the law's
   *  limit on the balance (`engine/itemized.homeInterestAllowed`, in the loans' own dollars). */
  readonly homeInterestReal: readonly number[]
  /** Cash gifts to charity a year while everyone lives; after one passes, the survivor's spending share of it. A pass counts
   *  only what it spends: none on the essentials pass, none after a run-out, less in a year a spending style cuts. */
  readonly givingReal: number
  /** Count medical costs, in years no one works: Medicare's bill, the other Medicare premiums and
   *  `OverlayParams.oopMedical`, less what the HSA paid. Marketplace premiums never. */
  readonly medical?: true
  /** Count long-term care costs too. Only beside {@link medical}. */
  readonly careCounts?: true
  /** PRESENT ⇒ giving comes straight from an IRA where it can (a gift the law leaves out of income, which counts toward the
   *  required withdrawal): each person's IRA dollars over their pre-tax dollars today, 0 to 1, aligned to `people`. From
   *  the year a person turns 71, in years no one works. Needs `pretaxByPerson`, giving above $0 and a share above 0. */
  readonly iraGiftShareByPerson?: readonly number[]
}

/** One year's deductible costs before the law's floors and caps, real dollars (`engine/itemized.ts`). `medical` is after what the
 *  HSA paid; `giving` is the cash gifts alone, never a gift from an IRA; `stateTax` is the year's own state income tax. */
export interface ItemizedYear {
  readonly propertyTax: number
  readonly stateTax: number
  readonly homeInterest: number
  readonly giving: number
  readonly medical: number
}

/** A year's itemized deductions as Schedule A allows them, real dollars: state and local taxes after their cap, giving and
 *  medical after their floors, `cut` the high-income cut (IRC §68), and `total` the four less the cut. */
export interface ItemizedDeduction {
  readonly stateAndLocal: number
  readonly homeInterest: number
  readonly giving: number
  readonly medical: number
  readonly cut: number
  readonly total: number
}

/**
 * One taxable yield profile (the yearly yield build, R2, R5, R6): four rates, each a FRACTION of the year's opening
 * taxable balance (0.0075 means 0.75% a year; insight 188), so the year's yield in each part is that balance times the
 * rate. Finite and at least 0 (`validateParams` and the overlay's backstop refuse anything else).
 */
export interface TaxableYieldRates {
  /** Ordinary income: interest (1099-INT boxes 1 and 3) and the dividends that are not qualified (1099-DIV 1a less 1b). */
  readonly ordinary: number
  /** Qualified dividends (1099-DIV box 1b), taxed at the long-term rates. */
  readonly qualified: number
  /** Capital-gain distributions (1099-DIV box 2a), taxed at the long-term rates. */
  readonly capitalGainDistributions: number
  /** Tax-free interest (1099-INT box 8 plus 1099-DIV box 12): typed only, never estimated (R10), so 0 on the estimate. */
  readonly taxFree: number
}

/** The two profiles the run carries (KTD4): `pool` for the taxable money at year 0, `built` for run-built money. When no
 *  entered brokerage account with dollars carries a typed form, `pool` IS `built` (the same object), never a re-computed
 *  mean of the same rates (a mean can miss them by one rounding step, and KTD7's skip compares them exactly). */
export interface TaxableYieldProfile {
  readonly pool: TaxableYieldRates
  readonly built: TaxableYieldRates
  /** The mix that shifts: how the rates follow the plan's mix. Year `t` pays each running rate plus share[t] of `change`,
   *  never under 0. PRESENCE-KEYED: absent ⇒ the running rates, read as before. */
  readonly shift?: TaxableYieldShift
}

/** The yield's half of a mix that shifts ({@link TaxableYieldProfile.shift}): the estimate at the target mix LESS the
 *  estimate at today's (each rate signed), and how far along the path each sim year stands (0 today, 1 at the target), one
 *  entry per year of the horizon. A change, never the target's own rates, so the 1099 figures a household typed stay under
 *  it: only what the move itself does to the estimate is added. */
export interface TaxableYieldShift {
  readonly change: TaxableYieldRates
  readonly share: readonly number[]
}

/** One funded year's yield in dollars (the yearly yield build's U4, KTD6 and KTD17): the year's opening taxable balance
 *  times each rate of the running profile (`taxOverlay.taxableYieldForYear`), in today's dollars. Reinvested: income with
 *  no money moved, the whole of it added to the cost basis at the year's top. */
export interface TaxableYieldYear {
  /** Interest and the dividends that are not qualified: ordinary income (AGI, the brackets, §86, both health incomes). */
  readonly ordinary: number
  /** Qualified dividends: in AGI, taxed at the long-term rates stacked on ordinary income. */
  readonly qualified: number
  /** Capital-gain distributions: in AGI, taxed at the long-term rates. */
  readonly capitalGainDistributions: number
  /** Tax-free interest: out of AGI and every tax, but in §86's provisional income and both health incomes (R10). */
  readonly taxFree: number
}

// ---------------------------------------------------------------------------
// The itemized budget (P3·U9 — the essentials-floor / lifestyle-surplus split).
// ---------------------------------------------------------------------------

/** The v1 budget category vocabulary (council 2026-07-02 — the add-only one-way door:
 *  these strings persist into encrypted vaults, so a shipped category can gain siblings
 *  but never be split or removed). Deliberately EXCLUDES healthcare/medical: the pre-65
 *  premium is overlay-COMPUTED (never user-typed — plan 3-controls.md, U9 gap-line rule),
 *  and out-of-pocket medical is compile-INJECTED into the sticky floor single-sourced
 *  from the health intake — a user-typed medical line would double-count or silently
 *  starve the HSA qualified-spend cap (the oopMedical containment premise,
 *  taxOverlay.ts §oopMedical). A scoped OOP-only category may join additively in U11. */
export const BUDGET_CATEGORIES = [
  'housing',
  'utilities',
  'food',
  'transportation',
  'travel',
  'gifts',
  'other',
] as const
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number]

/** The budget's two line tiers (R20): essentials = the lines the FLOOR track (the
 *  essentials-only reading — reported, never ranked) evaluates; discretionary = what the full
 *  track adds. NOT the objective's tiers: the solver's Tier 1 ranks the FULL track's survival
 *  (D1 / R21, council wf_cfa961da-13c 2026-10-12). Never a third tier. */
export const BUDGET_TIERS = ['essentials', 'discretionary'] as const
export type BudgetTier = (typeof BUDGET_TIERS)[number]

/** One itemized budget line (persisted on {@link CurrentScenario} — additive-optional within
 *  schemaVersion 3). All amounts are TODAY'S-DOLLAR (real) figures, matching the spine's
 *  inflation-adjusted convention. The window is a pair of integer year-OFFSETS from the
 *  HOUSEHOLD work-stop anchor (year 0 = the year work stops; for an already-retired
 *  household that is now; on the date route it is the swept candidate offset Y — the
 *  window is calendar-planned, so per-candidate expansion is deterministic and CRN-safe).
 *  `endYear` ABSENT = lifelong (the {@link IncomeStream.endAge} absence precedent;
 *  never `null`/`Infinity` — DND/009: a null in a number slot is named corruption).
 *  Forward-looking planning input. What a month really cost is its own record, which no run reads ({@link PastSpending}). */
export interface BudgetLineItem {
  /** The line's stable id (schema version 6, the workbench plan's KTD16): what a kept what-if's
   *  spending lever names it by. Optional — a version-5 plan relabeled to 6 is honest without one —
   *  and minted only where a draft enters without one (`draftFromScenario`, deterministic; the budget
   *  editor's Add, random; both in `src/shared/stableIds.ts`), carried through every edit. Never read
   *  by a params builder or the budget compile: an id reaching the engine would move every solver
   *  fingerprint. Unique among the plan's lines (codec-enforced). */
  readonly id?: string
  readonly category: BudgetCategory
  /** The user's own name for the line ("Groceries", "See the grandkids"). Display-only. */
  readonly label: string
  /** Real dollars per year while the window is active. Non-negative (R19). */
  readonly annualAmountReal: number
  /** The household types and reads this line's amount by the month (his sit-down's note 16). How it is SHOWN only:
   *  `annualAmountReal` stays the year's figure, and no params builder or budget compile reads this. ABSENT = by the year,
   *  so there is one way to say each. Never beside `everyYears` (a repeat's amount is one occurrence's); written only when
   *  chosen, never as an `undefined`-valued key. Additive within the version (`docs/architecture.md` §7.3). */
  readonly amountPeriod?: 'month'
  readonly tier: BudgetTier
  /** First active year, an offset from the household work-stop anchor (0 = the first
   *  retirement year). Integer ≥ 0. */
  readonly startYear: number
  /** Last active year (inclusive), same offset basis. ABSENT = lifelong.
   *  Must be ≥ `startYear` when present (R19). */
  readonly endYear?: number
  /** How often the line repeats (schema version 8, gap 4's KTD5): charged in its start year and every `everyYears`
   *  years after, inside its window, so `annualAmountReal` is then the cost of ONE occurrence, not a year's. Counted in
   *  the window's own frame, years since the stop (insight 167), and read through `isActiveAt` alone. A whole number
   *  from 2 to 50 (`spendingBounds.ts`); ABSENT = every year, and 1 is refused (a second spelling of absent). Written
   *  only when answered, never as an `undefined`-valued key. */
  readonly everyYears?: number
  /** How the line's dollars change (schema version 8, gap 4's KTD4): a nominal yearly increase that REPLACES general
   *  inflation, as a fraction (0.05 = 5 %). 0 = the same dollar amount every year (a fixed-rate mortgage payment);
   *  above 0, up to 0.15, = up by that much a year (`spendingBounds.ts`). ABSENT = with prices, today's behavior and
   *  code path, byte-identical (insight 055). With it, `annualAmountReal` is the line's price in the plan's first year:
   *  the engine grows it from there by sim year and divides by the one price index (KTD3), so its cost in a calendar
   *  year is the same whatever stop is tested. Written only when answered. */
  readonly growthRate?: number
}

/** The compiled, engine-facing budget construct (produced by `src/budget/budgetToSpending.ts`;
 *  the engine consumes it and cannot import src/budget — this @shared type is the seam).
 *  Three per-RETIREMENT-year real-dollar component profiles, each indexed by
 *  k = years-since-household-work-stop and pre-extended to `maxHorizonYears` (a missing/short
 *  tail entry reads 0 via the auxiliary-stream `?? 0` idiom — never end-of-data).
 *
 *  The survivor composition is realized PER-PATH inside the engine (insight 040 — the
 *  sampled first death is a stochastic, per-path event): with r = 1 while both spouses are
 *  alive, else `survivorSpendingRatio`,
 *    essentials(t) = sticky[k] + r·scalableEssentials[k]
 *    full(t)       = essentials(t) + r·discretionary[k]
 *  `sticky` (housing, utilities, `other`-tagged-essentials, and the compile-INJECTED
 *  out-of-pocket medical floor) does NOT scale at widowhood — scaling the survivor's fixed
 *  costs by the couple ratio would understate the survivor floor, the cardinal
 *  calm-but-wrong direction (council 2026-07-02: ratio-on-total in the engine is VETOED;
 *  r is never baked into these profiles). Containment premise: the injected medical keeps
 *  the floor track's essentials ≥ the overlay's `oopMedical[t]` — the engine's
 *  `validateParams` enforces it fail-loud per year.
 *
 *  A line that changes at its own rate (`BudgetLineItem.growthRate`, gap 4's KTD1 and KTD6) never joins the three
 *  profiles: it rides {@link CompiledBudget.rated} as its own track, its typed amounts by k beside its price factors by
 *  sim year t, and the engine adds factor[t] × amount[k] to its route's term above. So a profile entry is always a
 *  typed amount, and a budget with no rated line compiles exactly as before. */
export interface CompiledBudget {
  /** Survivor-sticky essentials dollars per retirement-year (never scaled by r). */
  readonly sticky: readonly number[]
  /** Ratio-scaled essentials dollars per retirement-year. */
  readonly scalableEssentials: readonly number[]
  /** Ratio-scaled discretionary (lifestyle-surplus) dollars per retirement-year. */
  readonly discretionary: readonly number[]
  /** The lines that change at their own rate (gap 4's U4), one track each, in the plan's line order. PRESENCE-KEYED:
   *  absent when the plan has none (never an empty list, which `validateParams` refuses: one OFF shape), so every run
   *  without one is byte-identical to the run before the field existed. */
  readonly rated?: readonly RatedBudgetTrack[]
}

/** Which of the three compiled profiles a line's dollars join: its tier and category decide it, the same rule
 *  (`compileBudget`) for a rated line as for any other. */
export type BudgetRoute = 'sticky' | 'scalableEssentials' | 'discretionary'

/** The three routes, for the engine's domain check. */
export const BUDGET_ROUTES: readonly BudgetRoute[] = ['sticky', 'scalableEssentials', 'discretionary']

/** One line that changes at its own rate, in the two frames its cost needs (gap 4's KTD1; insight 167): its window and
 *  repeat count from the stop (k), its price from the plan's first year (t, so a calendar year costs the same whatever
 *  stop the date search tests). In sim year t its charge is `factorByT[t] × amountByK[k]`, on its route. */
export interface RatedBudgetTrack {
  readonly route: BudgetRoute
  /** The line's TYPED dollars by k, its window and repeat applied, never grown or deflated (the year-0 readers, the
   *  reconciliation check and the survivor's held share of W, read `amountByK[0]` as the typed amount: KTD6). At least
   *  the horizon long. */
  readonly amountByK: readonly number[]
  /** Its price factor by sim year t, built at intake (`src/intake/priceFrame.ts`): (1 + its rate)^t ÷ the deflator of t
   *  (KTD3, KTD4). The engine only multiplies by it; at least the horizon long. */
  readonly factorByT: readonly number[]
}

// ---------------------------------------------------------------------------
// One named future (the year-by-year table's run — docs/plans/rightcapital-map.md, workbench plan
// U2, KTD1/KTD2/KTD4).
// ---------------------------------------------------------------------------

/** One future named by the caller, run by `simulate` as its single path through the whole shipped
 *  machinery (transform, decumulation, overlays): the same scores `buildDraws` draws for one path.
 *  `stockZ` / `bondZ` are standard-normal market scores per sim-year, the bond leg's BEFORE the
 *  correlation mix (length = the run's `maxHorizonYears`); `longevityU` is one lifespan score per
 *  person in [0, 1], aligned to `people` (`sampleDeathYearOffset`'s u: small = long life). Steady is
 *  every market score 0: the engine's own transform turns 0 into each asset's middle return, so no
 *  return is typed anywhere (KTD2). Validated by `validateNamedFuture` (finiteness first, then
 *  lengths); a run with it requires `paths === 1`. */
export interface NamedFuture {
  readonly stockZ: readonly number[]
  readonly bondZ: readonly number[]
  readonly longevityU: readonly number[]
}

/** One ledger's dollars at a row's edge (real $). */
export interface LedgerBalances {
  readonly taxable: number
  readonly pretax: number
  readonly roth: number
  readonly hsa: number
}

/** A working year's own cash lines, as the pay check composed them (`taxOverlay.workingYearCashLines`, the
 *  lines the money picture reads; workbench plan KTD8): the tax on pay rides here, never in `taxPaid`. */
export interface LedgerWorkingYear {
  /** Σ the living workers' gross pay. */
  readonly pay: number
  /** The year's Social Security as paid. */
  readonly socialSecurity: number
  /** The other-income gross (pensions, rentals and the like). */
  readonly otherIncome: number
  /** The federal payroll tax on the year's pay. */
  readonly payrollTax: number
  /** The income tax the outside income carries by itself, federal and state. */
  readonly taxOnOutsideIncome: number
  /** The household's own deposits (the employer's match is not the household's money). */
  readonly ownDeposits: number
  /** What the working year costs (W, survivor-adjusted), and in a year split at a stop {@link spentWhileWorking}. */
  readonly workingYearCost: number
  /** In a year split at a stop, what its worked months leave after their own costs and the run does not keep: money that never pays
   *  for the months after the stop. Inside {@link workingYearCost}, and shown as not counted as saved, as a whole working year's is
   *  ({@link LedgerYearRow.incomeNotKept}). PRESENT only where there is some. */
  readonly spentWhileWorking?: number
  /** The year's loan payments, their own line beside W and never scaled by the survivor share (gap 4's U12, KTD8):
   *  the check's {@link SimulationParams.loanPaymentsReal} at this year. PRESENT only in a year a loan is charged, so a
   *  plan with no loans keeps this shape byte for byte. */
  readonly loanPayments?: number
  /** The year's long-term care cost, its own line beside W and never scaled by the survivor share
   *  ({@link SimulationParams.longTermCare}). PRESENT only in a year care is charged, so a plan with no care cost keeps
   *  this shape byte for byte. */
  readonly careCost?: number
  /** The year's purchases, their own line beside W and never scaled by the survivor share
   *  ({@link SimulationParams.purchasesReal}). PRESENT only in a year one is charged, so a plan with none keeps this shape
   *  byte for byte. */
  readonly purchaseCost?: number
  /** Money in less money out: negative when the year runs short. */
  readonly leftOver: number
  /** max(0, −leftOver): drawn from savings on top of the year's need. */
  readonly shortfall: number
  /** The part of the year's premiums and taxes this left over paid, because the 59½ hold kept shut what would have (U7).
   *  PRESENT only in such a year, so every other row keeps its shape. */
  readonly paidFromLeftOver?: number
}

/** The year's income tax by KIND, with the income it was charged on (tax by year), real $. The WHOLE household's year:
 *  in a working year the pay and the other income are in it beside what savings add. The four taxes and
 *  {@link unknownKindTax} add up to `taxPaid`, plus `workingYear.taxOnOutsideIncome` in a working year (to the cent, never
 *  bit for bit). Payroll tax is apart, in `workingYear.payrollTax`. Never a split by cause: no part says what a
 *  conversion or a sale cost. */
export interface LedgerTaxParts {
  /** Federal income tax at the ordinary rates. */
  readonly ordinaryTax: number
  /** Federal income tax at the long-term gain rates. */
  readonly gainsTax: number
  /** The 3.8% tax on net investment income. */
  readonly surtax: number
  /** State income tax. In a state whose tax on pay sits in the household's own working-year cost (Pennsylvania), that
   *  part is not here. */
  readonly stateTax: number
  /** The 0.9% Additional Medicare Tax on pay. It is INSIDE `workingYear.payrollTax` already: Form 1040 carries it (line 23,
   *  with the surtax) and no other payroll tax, so the form needs it by itself. Never add it to both. */
  readonly additionalMedicare: number
  /** What B9 charges above the return these lines describe, because the entered investment income of a working year has no
   *  kind on record and the run takes its costliest readings. The lines take it as ordinary income, as
   *  {@link LedgerLoopRow.bracketIncome} does. 0 in every other year. */
  readonly unknownKindTax: number
  /** The pre-tax money the year's tax read: the draw or the required withdrawal, whichever is larger. A gift sent straight
   *  from an IRA is never in it, and the required withdrawal is what the gift left to take. */
  readonly pretaxTaxed: number
  /** The inherited IRAs' income. */
  readonly inheritedTaxed: number
  /** Interest and the dividends taxed at ordinary rates (one figure: the yield keeps no finer split). */
  readonly interest: number
  readonly qualifiedDividends: number
  readonly taxFreeInterest: number
  /** The year's whole long-term gain: sales, a home sale's taxed part, gain distributions, and
   *  {@link qualifiedDividends} too. What {@link capitalLoss} took off the gains is already off it. */
  readonly gain: number
  /** A loss carried over from past years, in a year that opens with any left: what came off the year's gains, what came off
   *  its other income (already off {@link agi}, and off no other part here), the part of that the deductions had already
   *  covered, which the law lets the household keep (`kept`, inside `left`), and what goes on to later years, in this year's
   *  dollars. ABSENT in every other year. */
  readonly capitalLoss?: { readonly gains: number; readonly other: number; readonly kept: number; readonly left: number }
  /** The investment income entered for a working year. */
  readonly enteredInvestment: number
  /** The part of Social Security the federal return taxes. */
  readonly socialSecurityTaxed: number
  /** Adjusted gross income. */
  readonly agi: number
  /** The whole deduction the year took: the standard deduction (with the age-65 addition and {@link nonItemizerGiving}) or
   *  {@link itemized}'s total, whichever is larger, plus {@link seniorBonus}. */
  readonly deduction: number
  /** The senior bonus inside {@link deduction}. An itemizing year keeps it. */
  readonly seniorBonus: number
  /** The year's itemized deductions, PRESENT only in a year they beat the standard deduction. */
  readonly itemized?: ItemizedDeduction
  /** Cash gifts deducted beside the standard deduction (IRC §170(p)), inside {@link deduction}. PRESENT only in a year that
   *  takes the standard deduction and has some. */
  readonly nonItemizerGiving?: number
  readonly ordinaryTaxable: number
  /** The gain left after any deduction the ordinary income did not use. */
  readonly gainTaxable: number
}

/** One inherited IRA's year in the sink (the Act 5 plan's U12, KTD21 to KTD25), real $. Its income in the year is
 *  `booked + taken`; `start − leftTheRun − taken` is what it carries into the year's growth. */
export interface LedgerInheritedEntry {
  /** The balance at the year's top (its prior December 31 balance). */
  readonly start: number
  /** Income the custodian reported with no balance moved this row (KTD25): an earlier row's withdrawal on a plan
   *  aged past its build year, or what already came out in the asked year. */
  readonly booked: number
  /** What the law required out this row, never more than `start`: 0 before the asked year and in a year no minimum
   *  is owed; the asked figure still owed plus any untaken death-year amount in the asked year; the whole balance in
   *  the law's last year. */
  readonly required: number
  /** What came out as a withdrawal: the paced amount (KTD21) plus this ledger's share of the year's last-source
   *  draw (a year the general accounts could not fund). */
  readonly taken: number
  /** `taken − required`. */
  readonly aboveRequired: number
  /** The part of `taken` beyond the year's need, moved to taxable at full basis (inside the total). */
  readonly movedToTaxable: number
  /** The whole balance that left the total because the heir died and the account was left to someone else: never
   *  spending, never anyone's income. */
  readonly leftTheRun: number
  readonly end: number
  /** The law's last year for this account (the tenth after the death), which takes everything left. */
  readonly last: boolean
}

/** One year's gifts sent straight from an IRA to charity. They leave pre-tax money and pay for giving that is already in the
 *  year's spending, so the draws fall by the same dollars. Never income on the federal return, never also a deduction. */
export interface LedgerIraGift {
  readonly total: number
  /** Each person's part, from their own pre-tax money, aligned to the run's people. */
  readonly byPerson: readonly number[]
  /** The part of {@link total} that met a required withdrawal. */
  readonly towardRequired: number
}

/** One set withdrawal's year: the figure asked, and what the year took. */
export interface LedgerSetWithdrawal {
  readonly pot: 'pretax' | 'taxable' | 'roth'
  /** Whose pre-tax money. PRESENT only on `pretax`. */
  readonly personIndex?: number
  readonly asked: number
  /** From pre-tax, a required withdrawal at least as large meets the whole figure. */
  readonly taken: number
  /** Why less was taken, PRESENT only then: the pot held less, the year needed no more, or the pot is shut under 59½. */
  readonly short?: 'balance' | 'need' | 'age'
}

/** What the tax overlay's own year loop records for one year of the year-by-year table (workbench plan U3,
 *  KTD5–KTD8). Indexed by sim-year `t` (calendar year `startCalendarYear + t`, insight 134): every flow
 *  happened during year t, `start` is year t's opening and `end` its close. In a funded year each ledger
 *  reconciles by the loop's own arithmetic:
 *    taxable_end = (start − draw + rmdToTaxable + Σ inherited movedToTaxable) × growthScale + contribution + leftOverCredit
 *                  + oneTimeIn (gap 5; present only in a run carrying one-time money)
 *                  + incomeSaved (present only in a run that saves a retired year's left over income)
 *    pretax_end  = (start − iraGift − conversion − draw − rmdToTaxable) × growthScale + contribution
 *                  (iraGift is {@link LedgerIraGift}'s total, present only in a year with one)
 *    roth_end    = (start + conversion − draw) × growthScale + contribution
 *    hsa_end     = (start − hsaSpend) × growthScale + contribution
 *    each inherited end = (start − leftTheRun − taken) × growthScale
 *  (`growthScale` is 0 on the loop's knife-edge branch, where the year closes on its inflows alone).
 *  The year's opening and closing totals are `ledgerRowStartTotal` / `ledgerRowEndTotal` (`@engine/sequencing`,
 *  the Act 5 plan's KTD22: the four buckets plus each inherited ledger), never a sum of `start` or `end` alone.
 *  The year the money runs out records one last row with `ranOut` set. Its spending, its loan payments and its
 *  premiums are what the year asked for. Its draws are money the accounts really held, and its tax is on money really
 *  drawn. Its deposits and credit are forfeited, its close is zero, and it does not reconcile. What the year paid, and
 *  the years after it, are beside the rows ({@link LedgerAfterRunOut}). */
export interface LedgerLoopRow {
  readonly t: number
  readonly start: LedgerBalances
  /** Each person's own pre-tax balance at the opening, after any first-death rollover that year;
   *  present only when the run keeps a per-person pre-tax ledger. */
  readonly pretaxStartByPerson?: readonly number[]
  /** Pre-tax moved to Roth (the year's clamped conversion; in a line year, the size the search settled). */
  readonly conversion: number
  /** Gap 6's U2: the line the year filled to and its aim ({@link LedgerLineFill}). PRESENT only in a year carrying a line
   *  target whose line exists in the year, so an amount plan's row keeps its shape byte for byte. */
  readonly lineFill?: LedgerLineFill
  /** The year's set withdrawals. PRESENT only in a year with one. From pre-tax, what they add above {@link rmd} sits in
   *  {@link draw} and {@link rmdToTaxable}. */
  readonly setWithdrawals?: readonly LedgerSetWithdrawal[]
  /** What the set withdrawals from pre-tax added above the required withdrawal, everyone's together. PRESENT with
   *  {@link setWithdrawals} (0 where the law's own was as large). */
  readonly setAboveRequired?: number
  /** The year's required withdrawal from pre-tax (the household total). In a year with an {@link iraGift} its
   *  `towardRequired` met that much of it, so the draw and {@link rmdToTaxable} cover the rest. */
  readonly rmd: number
  /** What each general ledger paid toward the year's grossed-up need. */
  readonly draw: { readonly taxable: number; readonly pretax: number; readonly roth: number }
  /** Each person's share of the pre-tax draw (the loop's own split: from their required withdrawal first, the rest by
   *  the balance left after it); present with `pretaxStartByPerson`. */
  readonly pretaxDrawByPerson?: readonly number[]
  /** The HSA's qualified medical spend. */
  readonly hsaSpend: number
  /** The year's gifts sent straight from an IRA to charity ({@link LedgerIraGift}). PRESENT only in a year with one. */
  readonly iraGift?: LedgerIraGift
  /** The part of the required withdrawal, or of a larger set withdrawal, beyond the year's pre-tax draw, moved to taxable. Above 0 it is
   *  one of R13's four flags: a required withdrawal larger than the year's need, kept as a transfer. */
  readonly rmdToTaxable: number
  /** Deposits landed at year end, per ledger (the household's and the employer's). */
  readonly contribution: LedgerBalances
  /** Build 2's left-over credit to taxable (0 when none). */
  readonly leftOverCredit: number
  /** Gap 5's one-time money (KTD9): the year's total credited to taxable at year end, at full basis (0 in a year
   *  with none, and in the year the money runs out, which forfeits it). PRESENT only when the run carries
   *  `OverlayParams.oneTimeInflows`, so a run without any keeps its row shape byte for byte. */
  readonly oneTimeIn?: number
  /** Each item's share of {@link oneTimeIn}, index-aligned with `OverlayParams.oneTimeInflows` (the drill names an
   *  item by it): 0 for an item of another year, an item whose heir has died (KTD12), and every item in the year
   *  the money runs out, so the drill never names money the run did not count. Present with `oneTimeIn`. */
  readonly oneTimeInByItem?: readonly number[]
  /** Gap 5's U9 (KTD9): the federally taxed slice of the year's home sales, summed (each sale floored at $0 first),
   *  in today's dollars: the long-term gain the year's federal tax, §86 and both MAGIs read. Income with no money
   *  moved, so it is no term of the reconciliation above; its tax is inside `taxPaid`. PRESENT only in a FUNDED year
   *  with a sale dated in it (0 when the exclusion covers the whole gain), never on the run-out row: a run without a
   *  sale, and every other year, keeps its row shape byte for byte. */
  readonly homeSaleTaxedGain?: number
  /** The yearly yield build's U4 (KTD17): the year's interest and dividends, each part in today's dollars (the opening
   *  taxable balance times the running profile). Income with no money moved, like {@link homeSaleTaxedGain}: reinvested,
   *  so it is no term of the reconciliation above and its tax is inside `taxPaid`. PRESENT only in a FUNDED year that
   *  carries a yield (tax on, a profile, an opening taxable balance above $0), never on the run-out row. */
  readonly taxableYield?: TaxableYieldYear
  /** The one shared growth factor the year applied to every ledger's after-withdrawal balance. */
  readonly growthScale: number
  readonly end: LedgerBalances
  /** Each person's own pre-tax balance at the close; present with `pretaxStartByPerson`. */
  readonly pretaxEndByPerson?: readonly number[]
  /** Each inherited IRA's year, in `OverlayParams.inheritedIras`' order (the Act 5 plan's U12). PRESENT only when the
   *  run carries an inherited ledger, so a run without one keeps its row shape byte for byte. */
  readonly inherited?: readonly LedgerInheritedEntry[]
  /** Income tax paid in the year (federal and state as the overlay solves them), by the portfolio or, in a year nobody
   *  works, by income above the spending first. In a
   *  working year this is only what the portfolio's own income adds; the tax on pay is in `workingYear`. */
  readonly taxPaid: number
  /** The year's income above its spending that its tax and premiums did not take; in a year with a conversion, the tax and
   *  premiums the year would have without it (savings pay what the conversion adds). PRESENT only in a year nobody works whose
   *  income is above its spending (0 where the bills took it all), so every other row keeps its shape. */
  readonly incomeLeft?: number
  /** The part of {@link incomeLeft} the run saved: it landed in taxable at year end. PRESENT only where `incomeLeft` is and
   *  the run carries `OverlayParams.retiredIncomeSaved` (0 in the year the money runs out). */
  readonly incomeSaved?: number
  /** The health premiums the year priced (0 where none): the premium before Medicare after any credit (`acaNet`: marketplace
   *  cover, and any other plan at its full price), the Medicare bill (base Part B plus the IRMAA surcharge, `irmaaSurcharge` of it the surcharge) and the entered
   *  Part D / Medigap / Medicare Advantage premiums. */
  readonly premiums: {
    readonly acaNet: number
    readonly medicare: number
    readonly irmaaSurcharge: number
    readonly medicareExtras: number
  }
  /** Each person's part of {@link premiums}, in the run's people order ({@link PersonPremiums}): the same dollars split, never
   *  more dollars, so nothing adds them beside `premiums`. $0 for a person who has died. */
  readonly premiumsByPerson: readonly PersonPremiums[]
  /** The income the ACA cliff reads (ACA-MAGI), present only in a year the overlay priced the ACA. */
  readonly acaIncome?: number
  /** The income IRMAA reads: the figure the overlay recorded for the bill two years on (KTD7), present
   *  whenever healthcare is priced. */
  readonly irmaaIncome?: number
  /** Gap 6's U6 (R11, KTD5): the income the bracket tops read — the year's ordinary taxable income as
   *  `ordinaryPlusCapitalGainsTax` computes it on the settled year's converged components (long-term gains stack above
   *  it, so they are not in it), plus, in a clamped working year, the pay and the entered investment income as ordinary.
   *  The one figure a bracket-top line search compares (`taxOverlay.ts`'s `bracketLineIncome`, read once on the year the
   *  loop kept), in the year's real dollars, the frame the year's bracket tops are in. On every row, the run-out row
   *  included: the sink rides only with tax on (`runTaxAwareDecumulation` refuses `ledgerOut` otherwise), so every row
   *  is a taxed year's. Observe-only: it moves no other figure of any run. */
  readonly bracketIncome: number
  /** The year's tax by kind and the income under it ({@link LedgerTaxParts}). ABSENT only in a working year with no
   *  priced cost: nothing charges the tax on that year's pay. Observe-only. */
  readonly taxParts?: LedgerTaxParts
  readonly filing: FilingStatus
  /** Who is alive in the year, aligned to the run's people. */
  readonly alive: readonly boolean[]
  /** A first death has happened and a survivor remains: from this year the deceased's pre-tax money,
   *  if any, is the survivor's (the first-death rollover). */
  readonly rolledOver: boolean
  /** The pay check's lines, present in a working year the household priced (W). */
  readonly workingYear?: LedgerWorkingYear
  /** A pre-tax draw from a ledger whose owner's whole age that year is 59 or less (60 is the first age
   *  left unflagged). The run charges no early-withdrawal penalty on it. */
  readonly earlyPretaxDraw: boolean
  /** The money ran out in this year (the run's last row). */
  readonly ranOut: boolean
  /** What the 59½ hold still kept shut when the money the plan may spend ran out (the separate-stops build's D7): the year's
   *  pre-tax and Roth money it could not draw on. PRESENT only on a `ranOut` row of a held run with some left, so every other
   *  row keeps its shape. The run counts the future as run out all the same. */
  readonly heldAtRunOut?: number
  /** Map gap 9 (the reacting-spending plan's KTD8): what the spending rule did in the year ({@link LedgerRuleYear}).
   *  PRESENT only on a row of the rule's track (`simulate`'s `ledgerTrack: 'rule'`), on every row of it; a full-track or
   *  floor-track row carries no such key, with a rule on the run or without one. */
  readonly ruleYear?: LedgerRuleYear
}

/**
 * The year after a run-out (`docs/plans/features/after-run-out-build-spec.md`, KTD1 to KTD4): one year of the tax
 * overlay's run-out tail, pushed into the optional sink `runTaxAwareDecumulation` takes (`TaxYearInputs.runOutTailOut`).
 * On a future whose money runs out in year D the sink receives, in year order, the run-out year's entry
 * ({@link RunOutYearEntry}, `t` = D), then one entry per year from D + 1 through the future's last year: a retired year's
 * ({@link RunOutRetiredEntry}) or a clamped working year's marker ({@link RunOutWorkingEntry}); a future that lasts adds
 * nothing. Real dollars. Living spending is never here: the one
 * helper `runOutYearPaid` (`@engine/spendingRule`) forms what a year paid for living from its entry and that year's rule
 * terms (KTD3). It lives in this leaf, never in the overlay: the overlay imports `@engine/spendingRule`, so a type
 * declared there and read by the helper would close an import cycle (`importCycles.test.ts` counts type-only imports).
 * Observe-only: no figure of the run reads it, and a run without the sink never prices a year after its run-out.
 */
export type RunOutTailEntry = RunOutYearEntry | RunOutRetiredEntry | RunOutWorkingEntry

/** The run-out year's entry (KTD4): what the year's depletion test found it could not pay. */
export interface RunOutYearEntry {
  readonly t: number
  readonly kind: 'run-out'
  /** What the year had to pay out less what it had (at least 0), from the depletion test's own figures: on the HSA
   *  branch the gross withdrawal over the general accounts (the HSA paid its qualified spend); on the branch where the
   *  whole total runs out, the gross withdrawal, the HSA spend and any inherited balance leaving the run over the total
   *  at the year's top after any market drop. Exact, not a bound: the draw is capped at what the accounts held, so the
   *  tax and premiums in it are on money really drawn. HSA money beyond the year's medical is left out. The entry carries
   *  no tax or premiums of its own: that year paid tax on the whole pool drawn. The year's income above its spending has
   *  already paid what it could of the tax and premiums, so no reader takes it off again. */
  readonly shortfall: number
  /** That income's part the bills did not take. PRESENT only above 0: a balance that left the run, or a conversion's bill, took the last dollar. */
  readonly incomeLeft?: number
}

/** A clamped working year after the run-out (KTD2 step 3, the plan's U10, A4): a marker that prices nothing. The tail walks
 *  the year only to carry Medicare's income history through it (the working-year floor's taxable benefit, with the pay
 *  in its provisional income), so a retired year two years on bills on it. The spending rule reads no working year:
 *  `runOutYearPaid` throws on this entry, and the fold reads 1 there (R3). */
export interface RunOutWorkingEntry {
  readonly t: number
  readonly kind: 'working'
}

/** A retired year after the run-out (KTD2 steps 1, 2 and 4): the tax and premiums the year's own income still pays, with
 *  nothing left to draw. */
export interface RunOutRetiredEntry {
  readonly t: number
  readonly kind: 'retired'
  /** The income tax on the year's other income alone (the gross-up at net 0 on an empty pool), federal and state. */
  readonly tax: { readonly federal: number; readonly state: number }
  /** The year's premiums in the ledger row's four fields: the marketplace premium after its credit, the Medicare bill
   *  (base Part B plus the income surcharge; `irmaaSurcharge` is part of `medicare`, never added beside it) and the
   *  entered Part D / Medigap / Medicare Advantage premiums. */
  readonly premiums: LedgerLoopRow['premiums']
}

/** Why a Guardrails year had no rails, so no test was read (the reacting-spending plan's KTD4; the engine's
 *  `guardrailsDue`). `ran-out-as-entered`: this future has run out of money on the spending as entered, so the
 *  steady-market reference is gone. `no-entered-dollars`: the spending as entered takes nothing from savings that
 *  year. `no-steady-savings`: the steady-market savings are 0 or less. `no-reading`: the test's figure is not a
 *  finite number above 0 (no savings to read it against). */
export type RuleNoRailsCause = 'ran-out-as-entered' | 'no-entered-dollars' | 'no-steady-savings' | 'no-reading'

/** One cause a Guardrails cut (or skipped raise for inflation) that was due moved no spending, each a pure read the rule's
 *  settle takes AFTER it decided the year, and each ENOUGH ON ITS OWN to hold the move back (council wf_d239fe29-a5a,
 *  2026-12-13, the ruling's ENGINE paragraph). "The landing year" is the year after (where a move would show):
 *  - `'cut-size-zero'` (a cut only): the settings make each cut 0%, so a cut moves nothing.
 *  - `'no-price-rise'` (a skip only): the year's skip factor is 1 or more (`1 ÷ (1 + the price rate)`), so there was no
 *    raise for inflation to skip. Reached only where the price rate is 0 or less: the sim years before the price frame's
 *    base year (a plan built before 2026); the engine's sourced price path has no falling year.
 *  - `'watched-covered'`: income paid the watched year's spending with Guardrails (R5n's gate, the watched year's half,
 *    at the multiplier the year ran on, at the cent).
 *  - `'landing-covered'`: income pays the landing year's spending with Guardrails at the multiplier it would open with
 *    without the move (R5n's gate, the landing year's half, read on its own, never short-circuited by the watched half).
 *  - `'last-year'`: the year is the future's last, so there is no landing year for a move to show in.
 *  - `'no-living-next-year'`: the landing year has no living spending to lower.
 *  - `'essentials'`: the landing year had nothing left above its essentials for the move to take: it has living
 *    spending, the multiplier before this move sits at or under the landing year's essentials share
 *    (`1 − cuttable ÷ living`), and the give-back did not lift the landing year's recorded spending above its essentials
 *    (`toCents(min(0, −net)) ≤ toCents(−cuttable)`). Read on the dollars, never through the at-essentials flag. */
export type RuleHeldCause = 'cut-size-zero' | 'no-price-rise' | 'watched-covered' | 'landing-covered' | 'last-year' | 'no-living-next-year' | 'essentials'

/** Why a Guardrails cut or skip that was due moved no spending, on the rule lane's row only ({@link LedgerRuleYear}'s
 *  `heldCut` and `heldSkip`; council wf_d239fe29-a5a, 2026-12-13). Never in the tally, the reading or the facts.
 *  - `causes`: the SET of {@link RuleHeldCause}s that hold, each enough on its own, in one fixed order: the size cause
 *    first (`'cut-size-zero'` or `'no-price-rise'`), then `'watched-covered'`, `'landing-covered'`, `'last-year'`,
 *    `'no-living-next-year'`, `'essentials'`. Empty only where `residual` is present.
 *  - `residual`: PRESENT exactly where `causes` is empty: `'skip-instead'` (on `heldCut` only) or `'cut-instead'` (on
 *    `heldSkip` only), where both were due and the gate took the other move alone because it was enough by itself for
 *    income to pay the landing year's spending (the row's own flags then carry that other move FIRED: the row throws
 *    otherwise); or `'under-a-cent'`, where the move was taken and lowered the landing year's recorded spending by less
 *    than a cent.
 *  - `drew`: the watched year drew from savings, at the cent (the rule pass's own watched dollars, R5d: the year's draws,
 *    HSA spending and inherited spending, snapped to the cent, above 0). Where income paid the year's spending
 *    (`'watched-covered'`) what it drew is exactly what sits outside that test: the year's taxes and health premiums. */
export interface RuleHeldRecord {
  readonly causes: readonly RuleHeldCause[]
  readonly residual?: 'skip-instead' | 'cut-instead' | 'under-a-cent'
  readonly drew: boolean
}

/**
 * One year of a spending rule's pass, on a row of the rule's track (map gap 9; the reacting-spending plan's KTD8), read
 * only by the rule's own charts (R20, R21; never beside a plan-as-entered figure, insight 056). The row's money columns
 * around it are the rule pass's own: its balances, draws and tax, and its `spending` and `incomeNotKept` read the rule's
 * spending. Every dollar figure here is LIVING spending (loans, the entered out-of-pocket medical, premiums and tax are in
 * neither side, R6).
 */
export interface LedgerRuleYear {
  /** The year's watched rate on the rule's pass (KTD9): the rate the rule's settle read, worked out by the loop from its
   *  own figures in the order the row readers use, so it equals `watchedRate(ledgerRowWatchedDollars(row),
   *  ledgerRowOpeningSavings(row))` exactly (R29). In the year the money runs out it is what the accounts could still pay
   *  over the opening savings (the draws are capped at what is there, so at most about 1, lower with an HSA), not the
   *  rate the year needed. */
  readonly watchedRate: number
  /** Guardrails: the share the rule STARTS from in this year (its first, or its restart after a death), where the year
   *  holds a cost one event brings ({@link OneYearCost}) and the share is worked out without it, or where it is worked out
   *  over the savings before a fall today ({@link SpendingRule}'s `lostTodayReal`). PRESENT only in such a year; a reader
   *  that names the starting share reads this first. */
  readonly startingShare?: number
  /** What {@link startingShare} leaves out. PRESENT exactly where it is; empty where only a fall today sets it apart. */
  readonly startingShareWithout?: readonly OneYearCost[]
  /** The year's living spending under the rule, and as entered (real $). PRESENT in every year the run draws for (from
   *  the rule's start year on, and in a retired-or-unclamped year before it, where the two are equal); absent in a
   *  working year the run holds to salary, which has no living spending to move. On the Guardrails pass a cut is
   *  recorded only down to what income alone pays that year, up to the plan (R5t): in a year income covers, the
   *  spending taken stays above the multiplier's share of the plan, and the row's draw is 0 either way. */
  readonly livingTaken?: number
  readonly livingEntered?: number
  /** Guardrails: the year's test, as the settle read it (KTD4; the fourth rails' council's final form). `x` is the rule's
   *  multiplier, times the savings a steady market would have left the plan as entered, over the year's opening savings,
   *  over the centre's scale: with a calculated starting rate, 1 on the steady path at the plan and above 1 with savings
   *  behind it (a typed rate reads the future's own start-year rate over the typed one there). No dollar of the year is
   *  in it, so it is NOT a function of {@link watchedRate}. `cutLine` is 1 + the cut trigger: a cut is due at `x` over
   *  it. `raiseLine` is 1 − the raise trigger, and `levelLine` is that share of the starting rate (a rate, a fraction
   *  like {@link watchedRate}): a raise is due at `x` under `raiseLine` with the watched rate under `levelLine`.
   *  PRESENT only in a year the test was read; absent before the start year, in a year with no rails (KTD4's named
   *  causes), in a first-death year that comes after the start year (which fires no cut and no raise) and in the year
   *  the money runs out. A first death in the start year itself anchors the rule, so its test is read and recorded, and
   *  with a typed starting rate it can fire. The ages are not applied here: past the cut's or the raise's age `x` can
   *  cross a line and nothing is due, which {@link events} shows. Nor is a crossing under the age always a move: a due
   *  cut, skip or raise that moved no recorded spending in the year it lands in carries its held-back flag, so `x` past
   *  a line with no cut or raise flag is not an error and must never be read as "cut" or "raised".
   *
   *  Three records beside them say why `x` past a line moved nothing, written by the rule's own test and never worked
   *  out by a reader (the council of 2026-12-13, `docs/decisions/spending-rule-council-u8-chart.md`). `cutOpen` and
   *  `raiseOpen`: the year's age is under the cut's age, and under the raise's, by the rule's own age reading (the
   *  first person's, then the survivor's from a first death in which the first person died: R5g), so a chart draws
   *  each line only where its record is true. `raiseBlockedByLevel`: the raise was open and `x` was under `raiseLine`,
   *  and the watched rate was not under `levelLine`, so the level line alone stopped a raise. It is false wherever a
   *  raise was due, wherever `x` is not under `raiseLine`, and past the raise's age. */
  readonly test?: {
    readonly x: number
    readonly cutLine: number
    readonly raiseLine: number
    readonly levelLine: number
    readonly cutOpen: boolean
    readonly raiseOpen: boolean
    readonly raiseBlockedByLevel: boolean
  }
  /** Guardrails: why the year had no rails. PRESENT exactly on a year whose {@link events} carry the no-rails flag,
   *  absent on every other row (a year with a test, a year before the start, the year the money runs out, and every Floor
   *  and Ceiling row). A first-death restart carries none, EXCEPT one in the very year the plan as entered runs out (U10
   *  fix round 2, section E, 2026-12-14): it carries the reset flag AND the no-rails flag with `'ran-out-as-entered'`,
   *  so the first row carrying that cause is the run-out year, never the year after. (A restart in a later year follows
   *  rows that already carry it, and keeps the reset flag alone.) The restart reads no test either way, and every later
   *  year has no rails, so the flag moves nothing. */
  readonly noRailsCause?: RuleNoRailsCause
  /** Guardrails: why a cut that was due moved no spending ({@link RuleHeldRecord}; council wf_d239fe29-a5a, 2026-12-13).
   *  PRESENT exactly on a year whose {@link events} carry the cut-held-back flag (`RULE_EVENT.cutWithheld`), absent on
   *  every other row (and on every Floor and Ceiling row, which has no cut). Written by the rule's own settle after it
   *  decided the year, never worked out by a reader; a held flag with no record throws when the row is built. */
  readonly heldCut?: RuleHeldRecord
  /** Guardrails: the same for a skipped raise for inflation that the year's return called for and that moved no spending.
   *  PRESENT exactly on a year whose {@link events} carry `RULE_EVENT.skipWithheld`, absent on every other row. */
  readonly heldSkip?: RuleHeldRecord
  /** Floor and Ceiling (step 4 of the U10 fix round's section E, 2026-12-13): this future has run out of money on the
   *  spending as ENTERED by this year (the year is at or past the year the entered pass ran out; the engine's
   *  `RuleFutureFacts.ranOutAsEnteredYear`), so the rule's steady-market reference has no entered dollars to follow and
   *  its multiplier holds from the year after (`openRuleYear`). PRESENT (`true`) on every Floor and Ceiling row from the
   *  rule's start year on whose year is at or past that run-out year, absent on every other row: before it, in a future
   *  that lasts as entered, and on every Guardrails row (whose {@link noRailsCause} `'ran-out-as-entered'` says the same
   *  thing for a year with no rails). So the first row that carries it is the year the plan as entered runs out (or the
   *  rule's start year, where that came first). */
  readonly ranOutAsEntered?: true
  /** Floor and Ceiling: the year's two bounds, in dollars of living spending: (1 − the lower share) and (1 + the upper
   *  share) times the year's living spending as entered (R2, R5e). PRESENT from the rule's start year on, in every year
   *  with living spending; the essentials can stop a cut above the lower bound (R7), which {@link events} shows. */
  readonly bounds?: { readonly lower: number; readonly upper: number }
  /** The year's settle, as `RULE_EVENT` bit flags (`src/engine/spendingRule.ts`), 0 for none, PRESENT on every rule-track
   *  row. A cut, a raise or a skip flagged here moves NEXT year's spending; a hold at the essentials and a year at a bound
   *  describe this year's. 0 before the start year, in a year with no savings, and in the year the money runs out (which
   *  never settles).
   *
   *  "The rule did not fire" is NEVER `events === 0`. Guardrails fired in a year only when it carries the cut, raise or
   *  skip bit (`RULE_FIRED`), and each of those says the recorded spending of the year it lands in moved its way (the
   *  label law). Reset (the first death), noRails, heldAtEssentials and a cut, a skip or a raise held back (cutWithheld,
   *  skipWithheld, raiseWithheld: due, and no recorded dollar moved) are observations, so a quiet steady future still
   *  carries the reset bit in its first-death year (where that year comes after the start year; a death in or before
   *  the start year is the start itself and carries none).
   *  Floor and Ceiling has no firing event: it moves spending between its bounds with no flag at all, so whether it moved
   *  a year's spending reads from {@link livingTaken} against {@link livingEntered} at a cent's tolerance, never exact
   *  equality (savings over steady savings can round a year that moved nothing to 65,599.99999999997 against 65,600). */
  readonly events: number
}

/** One year of the year-by-year table: the loop's row plus the year's cash, from `simulate`'s own cash
 *  assembly for that year (the call that set the year's net; insight 081). The engine sums income streams
 *  before the loop, so streams are named by person, never one by one. */
export interface LedgerYearRow extends LedgerLoopRow {
  /** Each person's gross pay (alive and still working). */
  readonly payByPerson: readonly number[]
  /** The part of each person's pay in the year's tax base: pay less their own pre-tax deferral. Pay is
   *  taxed only in a working year the run holds to salary; a retired person has none. */
  readonly payTaxableByPerson: readonly number[]
  /** The health premiums the year took off pay before tax, both people's. ABSENT in a year none came off, so a page that says
   *  they did reads it here. */
  readonly pretaxPremium?: number
  /** Each person's other income, gross and taxable. A dead owner's survivor stream is the survivor's. */
  readonly otherIncomeByPerson: readonly { readonly gross: number; readonly taxable: number }[]
  /** Social Security paid to the household: the one paid figure the year's tax and cash read. */
  readonly socialSecurity: number
  /** The year's spending on the recorded pass: the essentials floor's on the floor pass. A working year
   *  shows what it costs (W) plus its loan payments (gap 4's U12, KTD8), and leaves this out where the household
   *  gave no W. */
  readonly spending?: number
  /** The year's loan payments, in real dollars (gap 4's U6 and U12, KTD8): the part of {@link spending} that went to the
   *  household's loans ({@link SimulationParams.loanPaymentsReal} at this year), the same on the floor pass; in a working
   *  year, the pay check's own loan line ({@link LedgerWorkingYear.loanPayments}). Written only in a year a loan was
   *  charged: absent on every row of a plan with no loans, in a year nothing is owed, and in a working year with no W
   *  (which charges nothing, R8). */
  readonly loanPayments?: number
  /** The year's long-term care cost, in real dollars: the part of {@link spending} that paid for care
   *  ({@link SimulationParams.longTermCare}), the same on the floor pass; in a working year, the pay check's own care
   *  line ({@link LedgerWorkingYear.careCost}). Written only in a year care was charged. */
  readonly careCost?: number
  /** The year's purchases, in real dollars: the part of {@link spending} that paid for them
   *  ({@link SimulationParams.purchasesReal}), the same on the floor pass; in a working year, the pay check's own line
   *  ({@link LedgerWorkingYear.purchaseCost}). Written only in a year one was charged. */
  readonly purchaseCost?: number
  /** Income above spending that the tool does not keep (R13), 0 where none: a retired year's income
   *  past its spending, health premiums and tax ({@link LedgerLoopRow.incomeLeft}), or a working year's left over past its credit, on the printed grain (no saved
   *  answer, the part above the credit's cap, any year after a death). */
  readonly incomeNotKept: number
}

/**
 * A year table's later years (`docs/plans/features/after-run-out-phase-b-build-spec.md`, KTD6 to KTD8): where the
 * recorded pass runs out of money, what the run-out year paid and what each year after it, to the future's last, had, was
 * billed and paid. It sits beside the rows ({@link Distribution.ledgerAfterRunOut}), never as more rows: readers take the
 * last row as the end of the money. Three states a reader tells apart: the key ABSENT (the recorded pass lasts), the years
 * ({@link LedgerAfterRunOutRead}), or unread with its reason ({@link LedgerAfterRunOutUnread}).
 */
export type LedgerAfterRunOut = LedgerAfterRunOutRead | LedgerAfterRunOutUnread

/** The years, in year order: the run-out year (the `t` of the last row) first, then one entry for each year after it to the
 *  future's last, so a run-out in the plan's last year holds one entry. */
export interface LedgerAfterRunOutRead {
  readonly years: readonly LedgerYearAfterRunOut[]
}

/** Pricing the years failed: every row stands as it is, and nothing here says what the run-out year paid or what came
 *  after it. `reason` is the defect's own message. */
export interface LedgerAfterRunOutUnread {
  readonly unread: true
  readonly reason: string
}

/** One year of the list, by kind. Each figure is in real dollars. */
export type LedgerYearAfterRunOut = LedgerRunOutYear | LedgerRetiredYearAfterRunOut | LedgerWorkingYearAfterRunOut

/**
 * What a year from the run-out on paid, and what it fell short by. With M the year's money (its income, plus what savings
 * really gave in the run-out year), S {@link spendingAsked}, T the year's income tax and P its premiums (the marketplace
 * premium, the Medicare bill and the extras; the surcharge is inside the Medicare bill):
 *
 *     M + shortBy = S + T + P + incomeLeft
 *
 * Tax and premiums come out of the year's money first, then the loans, then the rest of the spending.
 */
export interface LedgerYearPaid {
  /** The spending the plan asks for in the year, on the pass the rows record: the out-of-pocket medical and the loan
   *  payments are inside it, tax and premiums are not. */
  readonly spendingAsked: number
  /** The part of {@link spendingAsked} the year paid: 0 where tax and premiums took all the money there was. */
  readonly spendingPaid: number
  /** The year's loan payments, inside {@link spendingAsked}: 0 where none is charged. */
  readonly loanOwed: number
  /** The part of {@link loanOwed} the year paid, inside {@link spendingPaid}: loans come before all other spending, the
   *  medical included. The run does not carry an unpaid part into a later year. */
  readonly loanPaid: number
  /** How far the year's money fell under its spending, tax and premiums together: 0 where it covered them. Above
   *  {@link spendingAsked} where some tax or premium went unpaid too. */
  readonly shortBy: number
  /** The part of {@link shortBy} above {@link spendingAsked}: tax and premiums the year was billed and could not pay. */
  readonly unpaidBills: number
  /** The year's money above its spending, tax and premiums: 0 where it fell short. The run does not carry it into the
   *  next year. */
  readonly incomeLeft: number
}

/** On a year after the run-out list that holds a loan's early payoff nobody could make: from there the loan's own usual
 *  payments go on, inside each later year's {@link LedgerYearPaid.loanOwed}. */
interface MissedPayoffYear {
  /** The loans' ids. */
  readonly payoffsMissed?: readonly string[]
}

/** The year the money ran out, where no one is held to salary. Its income, tax and premiums are on the last ledger row,
 *  so they are not copied here. */
export interface LedgerRunOutYear extends LedgerYearPaid, MissedPayoffYear {
  readonly kind: 'run-out'
  readonly t: number
  /** Who is alive in the year, aligned to the run's people. */
  readonly alive: readonly boolean[]
  /** What the health savings account held at the year's top less what it paid that year, 0 where there is none: money the
   *  run stops counting at the run-out, when the row closes every account at zero. */
  readonly hsaLeft: number
}

/** A year after the run-out with no one held to salary: it lives on its income alone. */
export interface LedgerRetiredYearAfterRunOut extends LedgerYearPaid, MissedPayoffYear {
  readonly kind: 'retired'
  readonly t: number
  /** Who is alive in the year, aligned to the run's people. */
  readonly alive: readonly boolean[]
  /** Social Security paid to the household, one figure as on a ledger row. */
  readonly socialSecurity: number
  /** Each person's other income, gross and taxable. A dead owner's survivor stream is the survivor's. */
  readonly otherIncomeByPerson: LedgerYearRow['otherIncomeByPerson']
  /** The income tax on the year's income, federal and state together, as billed: {@link unpaidBills} can hold part of it. */
  readonly taxBilled: number
  /** The year's premiums as billed, in a ledger row's four fields (`irmaaSurcharge` is inside `medicare`, never added
   *  beside it): {@link unpaidBills} can hold part of them. */
  readonly premiums: LedgerLoopRow['premiums']
  /** The year's long-term care cost, inside {@link spendingAsked} as {@link LedgerYearRow.careCost} is inside a row's
   *  spending. Written only in a year care was charged. */
  readonly careCost?: number
}

/** A year the run holds to salary: one after the run-out, or the run-out year itself. It carries the year's income alone,
 *  and in the run-out year the HSA money left. The run prices no bill of a working year once the money is gone, so no
 *  figure here says what the year cost, paid or fell short by. */
export interface LedgerWorkingYearAfterRunOut extends MissedPayoffYear {
  readonly kind: 'working'
  readonly t: number
  /** Who is alive in the year, aligned to the run's people. */
  readonly alive: readonly boolean[]
  /** Each person's gross pay (alive and still working). */
  readonly payByPerson: readonly number[]
  /** Each person's other income, gross and taxable. A dead owner's survivor stream is the survivor's. */
  readonly otherIncomeByPerson: LedgerYearRow['otherIncomeByPerson']
  /** Social Security paid to the household, one figure as on a ledger row. */
  readonly socialSecurity: number
  /** {@link LedgerRunOutYear.hsaLeft}, where the money ran out in this very year; absent in every later year. */
  readonly hsaLeft?: number
}

// ---------------------------------------------------------------------------
// A spending rule that reacts to the markets (map gap 9: Guardrails, and Floor and Ceiling;
// `docs/plans/features/reacting-spending-build-spec.md`).
// ---------------------------------------------------------------------------

/** Guardrails' settings (the plan's R1, R4; RightCapital's form). Every share and size is a FRACTION (0.2 is 20%;
 *  insight 188), and the params carry every number: the engine reads no default (KTD1). */
export interface GuardrailsSettings {
  readonly style: 'guardrails'
  /** A cut can fire only in a year the age is under this: the first person's, or the survivor's once the first has died (R5g). */
  readonly cutBeforeAge: number
  /** A raise can fire only in a year the same age is under this (R5g). */
  readonly raiseBeforeAge: number
  /** How far over 1 the rule's test figure `x` must run for a cut to be due (0.2: `x` over 1.2, which with a calculated
   *  starting rate is savings a sixth or more behind the steady path at the plan; `LedgerRuleYear.test`). */
  readonly cutTriggerShare: number
  /** How far under 1 `x` must run for a raise to be due (0.2: `x` under 0.8). The year's watched rate must also be
   *  under that share of the starting rate (RightCapital's level line). */
  readonly raiseTriggerShare: number
  /** The cut's size, as a share of living spending (0.1 cuts 10%). 0 turns the cut off. */
  readonly cutSize: number
  /** The raise's size. 0 turns the raise off. */
  readonly raiseSize: number
  /** Skip the year's inflation raise after a year whose return, before inflation, was zero or less (R5i, KTD5). */
  readonly skipInflationAfterLoss: boolean
  /** The starting withdrawal rate: worked out by the run (R5r), or the household's own typed fraction. */
  readonly startingRate: 'calculated' | number
}

/** Floor and Ceiling's settings (R2, R4): how far under and over the plan's own living spending the rule may go,
 *  each a FRACTION (0.15 is 15% below). */
export interface FloorCeilingSettings {
  readonly style: 'floor-and-ceiling'
  readonly lowerShare: number
  readonly upperShare: number
}

/** The spending rule a run carries (KTD1): one style's settings, and the two figures the engine cannot find
 *  elsewhere, each present only where it applies. */
export type SpendingRule = (GuardrailsSettings | FloorCeilingSettings) & {
  /** A plan with NO budget: how much of the one spending figure has to hold (R8), a yearly figure in real dollars.
   *  A cut never takes the year's spending below it. Stepped down in a survivor year the way the spending is, then
   *  held to the year's spending (KTD3), so a figure above the spending is never refused here (R28). Never written
   *  beside a budget, whose own essential lines are the figure. */
  readonly holdFigureReal?: number
  /** A plan WITH a budget: the entered out-of-pocket medical (real dollars a year), which the compiled budget folds
   *  into its fixed part and has no field for (KTD3). The rule leaves it out of living spending, so no cut or raise
   *  moves it. Without a budget the same figure is {@link SimulationParams.survivorOopMedicalReal}. */
  readonly heldMedicalReal?: number
  /** Dollars the savings lost today, before the plan's first year opened: a what-if in which one company's stock falls
   *  (`stockFall`, `src/intake/whatIf.ts`), whose accounts already open without them. A rule that starts in that first year
   *  starts its line from the savings before the fall, and reads the fall in that year's return, as it does for a market
   *  drop ({@link SimulationParams.stockShocks}); one that starts later never reads it. Above 0, and PRESENT on such a
   *  what-if's run alone: no plan carries it, and nothing saves it. */
  readonly lostTodayReal?: number
}

/** A cost one event brings in one year, which Guardrails' starting share leaves out: a purchase that does not come every
 *  year, what a home sale does to that year's bills, an early loan payoff. */
export type OneYearCost = 'purchase' | 'homeSale' | 'loanPayoff'

/** What one year hands a spending rule (KTD3), from the same call that set the year's net (`cashTermsForYear`):
 *  the plan as entered, in the pieces a rule moves. With a rule's multiplier `m`, the year's spending under the
 *  rule is the entered spending plus `max(−cuttable, (m − 1) × living)`, and its net is `netUnclamped` plus that
 *  same amount, held at 0. */
export interface SpendingRuleYearTerms {
  /** The year's portfolio-funded need before it is held at 0: spending (loans included) less every income. */
  readonly netUnclamped: number
  /** L: the year's living spending as entered. Loans and the entered out-of-pocket medical are in neither it nor
   *  any figure a rule moves (R6). */
  readonly living: number
  /** X: the dollars a cut may take. Under a budget, the year's extras; without one, the spending above the larger
   *  of the hold figure and the medical. Never below 0, never above `living`. */
  readonly cuttable: number
  /** The year's one-off purchases ({@link SimulationParams.oneOffPurchasesReal}), which `netUnclamped` holds. PRESENT only in
   *  a year one is charged. Read only where Guardrails sets its starting share: a car bought that year is not the share the
   *  household draws from then on. */
  readonly oneOffs?: number
  /** The year's early loan payoffs ({@link SimulationParams.loanPayoffsReal}), which `netUnclamped` holds: read beside
   *  `oneOffs`, for the same figure alone. PRESENT only in a year one is charged. */
  readonly loanPayoffs?: number
  /** The box "Stop your retirement expenses" stopped this year's living spending
   *  ({@link CareHomeParams.stopLiving}): `living` and `cuttable` are 0, the year is in no yearly median or its counts, and
   *  Floor and Ceiling is at no limit in it. Present only in such a year. */
  readonly stoppedByCare?: true
}

/** "No value" in a spending rule's reading: a numeric sentinel, never `NaN` or `Infinity` (it crosses the wire and
 *  is saved; KTD7). No ratio, year or dollar figure a rule reads is ever negative. */
export const RULE_NO_VALUE = -1

/** A spending rule's reading from its own pass on the run's futures (the reacting-spending plan's KTD7): what the
 *  rule's row, its four facts (R13) and the rule's date are reduced from. Every ratio and dollar figure is LIVING
 *  spending under the rule against that year's living spending as entered; loans, medical, premiums and tax are in
 *  neither side. It holds no per-future-per-year array. */
export interface SpendingRuleRead {
  readonly style: SpendingRule['style']
  /** Fraction of futures whose savings lasted under the rule. Continuous, pre-quantization. */
  readonly survivalFraction: number
  /** Per future: the year the money ran out under the rule, or {@link NEVER_DEPLETED}. Aligned with the entered
   *  pass's `depletionYears`. */
  readonly depletionYears: readonly DepletionYear[]
  /** Per future: the lowest ratio the rule asked for in any year up to the year the future ran out, with that
   *  year and its two dollar figures. A future the rule never took below the plan reads 1; one the rule never
   *  started in reads {@link RULE_NO_VALUE} in all four. */
  readonly lowestRatio: readonly number[]
  readonly lowestRatioYear: readonly number[]
  readonly lowestRuleLiving: readonly number[]
  readonly lowestPlanLiving: readonly number[]
  /** Per future (the U7 caption council, 2026-12-12, item 3b): what that lowest year actually SPENT against the rule's
   *  limits, read on its recorded dollars at the cent, never from a bound event (a bound can fire while the essentials
   *  hold spending above it, the council's attack 4): {@link RULE_LIMIT}'s `lower` where the year stood at Floor and
   *  Ceiling's lower limit, `essentials` where it stood at the year's essentials (living spending less the cuttable
   *  dollars), `none` otherwise and in a year that spent less than a cent under its plan (pass 3c); {@link RULE_NO_VALUE}
   *  with no lowest year. */
  readonly lowestAtLimit: readonly number[]
  /** Per future (item 3d): 1 where that lowest year falls in or after the first-death year (one person living), 0 where it
   *  falls before it or no death falls in the run; {@link RULE_NO_VALUE} with no lowest year. Set at fold time. */
  readonly lowestAlone: readonly number[]
  /** Per future (pass 3 of the caption, the review's blocker 1): 1 where ANY FUNDED year from the rule's start year on
   *  stood on a limit, read as {@link lowestAtLimit} is (the cent-read on that year's RECORDED living spending against its
   *  terms: Floor and Ceiling's lower limit, or the essentials where something is cuttable, only in a year that spent a
   *  cent or more under its plan, pass 3c); 0 otherwise, for a future the rule never started in, and for an unrun future.
   *  Never a bound event (attack 4). The pinned caption's count of futures that "have a year cut to" a limit reads this,
   *  never the lowest year alone: a future cut deeper in a couple's year off any limit can still stand on one person's
   *  essentials later. Exactly `yearsOnLimit > 0`.
   *
   *  FUNDED (council wf_a4311f41-1e3, 2026-12-13, the run-out population): a future that runs out is read up to the year
   *  BEFORE its run-out year. The run-out year is recorded at what the rule asked for, not at what the money paid (the
   *  year never settles), so it never counts here, in {@link yearsOnLimit} or in {@link limitsMet}. */
  readonly yearOnLimit: readonly number[]
  /** Per future (measured ruling 4 of the U10 fix round, 2026-12-13): HOW MANY funded years stood on a limit, each read
   *  exactly as {@link yearOnLimit} reads its years (counted at the very branch that sets that flag in `foldRuleFuture`), so
   *  it is above 0 exactly where {@link yearOnLimit} is 1, and 0 everywhere that flag is 0. A count of years, not of
   *  events: a year on a limit is counted once whichever limit it met. Never the bound-event counts
   *  ({@link yearsAtEssentials}, {@link yearsAtLowerBound}), which disagree with it future by future (m4). */
  readonly yearsOnLimit: readonly number[]
  /** Per future (B-H5 of the U10 fix round 2, 2026-12-14): 1 where ANY FUNDED year from the rule's start year on SPENT a
   *  cent or more under its plan (the year's recorded living spending under the rule against its living spending as
   *  entered, the difference read at the cent: the first test {@link yearOnLimit} reads), whatever moved it; 0 otherwise,
   *  for a future the rule never started in, and for an unrun future. Set in `foldRuleFuture`'s loop over the funded years,
   *  the loop that sets {@link yearOnLimit}, so it is 1 wherever that flag is (every year on a limit is a year under its
   *  plan). FUNDED as that flag reads it (the run-out population council, 2026-12-13): a future that runs out is read up to
   *  the year BEFORE its run-out year, which is recorded at the rule's ask and never settles; a year after a run-out is in
   *  no reading. So a future that runs out is 1 only where a year before its run-out year spent under its plan. Never read
   *  from {@link lowestRatio}, which runs through the run-out year and is not read at the cent.
   *
   *  What puts a year under its plan: Floor and Ceiling, only its multiplier under 1 (savings behind the steady path, or
   *  held there once the plan as entered has run out) with a cent or more cuttable; Guardrails, a cut or a skipped raise
   *  for inflation still in force. A skip ALONE puts a year under its plan in today's dollars, so for Guardrails this is
   *  not a count of cuts. */
  readonly yearBelowPlan: readonly number[]
  /** Per future (the second rails council's "what the row must carry", fact 3): Guardrails, 1 where the future ran out in
   *  a year whose rail age (`ruleRailAge`: the first person's, then the living person's once the first person is the one
   *  gone) is at or past the cut's age (`cutBeforeAge`), when cuts no longer fire; 0 otherwise (a future that lasts, one
   *  that ran out before that age, and every Floor and Ceiling future). */
  readonly ranOutPastCutAge: readonly number[]
  /** Per future: Guardrails' cuts that changed the next year's recorded spending (R5t: a cut that leaves the year
   *  paid by income, as the rule with no cut would have, changes none). */
  readonly cuts: readonly number[]
  /** Per future: Guardrails' flagged cuts that took the same dollars in the landing year as the rule with no cut would
   *  have (its skip alone reaches the essentials). A cut the landing year's essentials share stops whole is flagged
   *  held back and is not counted here. */
  readonly cutsStoppedWhole: readonly number[]
  readonly raises: readonly number[]
  readonly skips: readonly number[]
  /** Per future: years the rule's spending stood at the essentials (a cut, a skip or a bound stopped there). */
  readonly yearsAtEssentials: readonly number[]
  /** Per future: Floor and Ceiling's years at its lower and at its upper bound. */
  readonly yearsAtLowerBound: readonly number[]
  readonly yearsAtUpperBound: readonly number[]
  /** Per future: how many FUNDED years from the rule's start year on SPENT a cent or more above their plan (the year's
   *  recorded living spending under the rule against its living spending as entered, the difference read at the cent: the
   *  mirror of {@link yearBelowPlan}'s read), counted in `foldRuleFuture`'s funded loop. Never the run-out year (the rule's
   *  ask, never paid), never a year less than a cent above (section E part 2 of the U10 fix round 2, 2026-12-14, council
   *  wf_bb695dec-cde item 1c: it once counted every year whose ratio was over 1, the run-out year included). A year above
   *  the plan is a Guardrails raise in force, or a Floor and Ceiling year with its multiplier over 1. */
  readonly yearsAbovePlan: readonly number[]
  /** Per future: of `cuts`, those landing in the first-death year or the three years after it (R13's fact 4). */
  readonly cutsAfterDeath: readonly number[]
  /** Per year: the median ratio over the futures with someone living that year, and how many those are. A future
   *  that has run out stays in it at what the year PAID for living over its living as entered (the year after a run-out,
   *  `docs/plans/features/after-run-out-build-spec.md` KTD5: from the run-out year on, the run-out year included, through
   *  `runOutYearPaid`, never above the ratio the rule was asking when the money ran out), and at 1 in a year before the
   *  rule's start year. {@link RULE_NO_VALUE} where no future has anyone living. */
  readonly medianRatioByYear: readonly number[]
  readonly livingCountByYear: readonly number[]
  /** Per year: of the futures {@link livingCountByYear} counts, how many had already run out by that year (a run-out
   *  year at or before it), so each sits in the year's median at what its year paid, not at what the rule asked for
   *  (U11 round 1, item E1: fact 1's drift reads it, {@link SpendingRuleFacts.drift}'s `ranOutBy`, the figure's population
   *  note). Counted in `foldRuleFuture`'s per-year loop, beside the ratio it pushes. 0 where no future has anyone living. */
  readonly ranOutByYear: readonly number[]
  /** Per year: the same pair over the futures in a survivor year (Floor and Ceiling's fact 4). */
  readonly survivorMedianRatioByYear: readonly number[]
  readonly survivorCountByYear: readonly number[]
  /** Per year: of the futures {@link survivorCountByYear} counts, how many had already run out by that year, as
   *  {@link ranOutByYear} counts them (U11 round 2, item P1: fact 4 reads it, {@link SpendingRuleFacts.survivorDrift}'s
   *  `ranOutBy`). Counted in `foldRuleFuture`'s per-year loop, beside the survivor ratio it pushes. 0 where no future is
   *  in a survivor year. */
  readonly survivorRanOutByYear: readonly number[]
  /** Per year, three PLAN figures (fact 4's dollars; the council on R5e's bounds, 2026-12-12): the year's living
   *  spending as entered with one person living, Floor and Ceiling's lowest living spending in that same year (its
   *  lower bound, or the essentials where they stop the cut sooner), and the year's living spending as entered with
   *  everyone living. Not medians over futures: a year's spending as entered reads only how many are living, so each
   *  is one number a year, read off the engine's own cash function. {@link RULE_NO_VALUE} where the year hands the
   *  rule no terms or no living spending; in every year of the first two for a household of one; and in every year
   *  of the limit under Guardrails, which has none. */
  readonly survivorPlanLivingByYear: readonly number[]
  readonly survivorLowerLimitByYear: readonly number[]
  readonly couplePlanLivingByYear: readonly number[]
  /** Per year, two more PLAN figures off the same cash function (the U7 caption council, item 3c): the year's essentials
   *  (living spending less the cuttable dollars) with everyone living and with one person living, which R9's floors
   *  read. {@link RULE_NO_VALUE} where the year hands the rule no terms or no living spending, and (the survivor's) for a
   *  household of one. */
  readonly coupleEssentialsByYear: readonly number[]
  readonly survivorEssentialsByYear: readonly number[]
  /** RUN-LEVEL, not per future (pass 3c, the 3b verification's ranges R2 and sentences N2 to N4): what the years that
   *  stood on a limit met ({@link yearOnLimit}'s years, every future's, so funded years only: a run-out year never feeds
   *  it), gathered at fold time per base (the two of you:
   *  before the future's first death; one of you: from it; a household of one's in `couple`). Each base's figures are
   *  read over those years alone, so every end a sentence prints is a figure some counted year met, and a limit no
   *  counted year met is never named. A base is `undefined` where no counted year fell in it. `lowerRatio`: Floor and
   *  Ceiling's lower limit as a share of the plan (1 less the rule's lower share) where some counted year met it, else
   *  `undefined`. The by-year plan arrays above stay: fact 4 reads the first three, R9's floors the two essentials. */
  readonly limitsMet: RuleLimitsMet
  /** RUN-LEVEL, fact 3's figure (the year after a run-out, KTD7): what a year after a future's money ran out paid for
   *  living, per base, reduced from every (future, year) pair from the year after the run-out (or the rule's start year,
   *  if later) to the future's last year, the run-out year itself left out. ABSENT (never a key holding `undefined`)
   *  where no future has such a year; a base with no pair is absent inside it ({@link RuleAfterRunOut}). */
  readonly afterRunOut?: RuleAfterRunOut
}

/** Fact 3's figure ({@link SpendingRuleRead.afterRunOut}, {@link SpendingRuleFacts.afterRunOut}), by base: `couple` over the
 *  years with everyone living (a household of one's years land here, the parent plan's R9 convention), `alone` over the
 *  years one of you is on your own (in or after the future's first-death year). A base with no pair is ABSENT, never a
 *  reduced figure: a median over an empty population is no figure (insight 176), and the block itself is absent where
 *  neither base has a pair. */
export interface RuleAfterRunOut {
  readonly couple?: RuleAfterRunOutBase
  readonly alone?: RuleAfterRunOutBase
}

/** One base's years after a run-out ({@link RuleAfterRunOut}): real dollars, each median by the reading's own median (the
 *  fan's `bandPercentile` at 0.5) over the same pairs. A pair is a year in which the plan as entered has living spending: a
 *  year it asks nothing for living (every budget line ended) left nothing out, so it is in no figure but `futures`.
 *  `livingPaid` is what each year paid for living (`runOutYearPaid`: the year's income less its tax, premiums, held
 *  medical and loans, floored at 0 and capped at the rule's last ask); `livingEntered` the year's living spending as
 *  entered, what the plan asks for and never what it paid: {@link yearsEnteredOut} says how often the plan as entered was
 *  out of money too. The two medians are taken apart, so their ratio is no year's share. `essentialsLow` and
 *  `essentialsHigh`: these pairs' own essentials (living as entered less the cuttable dollars), lowest and highest, never
 *  the whole run's span. `years` is how many pairs; `futures` how many futures have such a year at all, so it can pass
 *  `years` where a future's every such year asks nothing. `yearsWithNothing` is how many pairs paid nothing for living,
 *  read at the cent (both medians tie there, insight 216), and `futuresWithNothing` how many futures have at least one.
 *  `yearsEnteredOut`: how many pairs sit at or after the same future's run-out year on the plan as entered. */
export interface RuleAfterRunOutBase {
  readonly livingPaid: number
  readonly livingEntered: number
  readonly essentialsLow: number
  readonly essentialsHigh: number
  readonly years: number
  readonly futures: number
  readonly yearsWithNothing: number
  readonly futuresWithNothing: number
  readonly yearsEnteredOut: number
}

/** The limits the counted years met ({@link SpendingRuleRead.limitsMet}, {@link SpendingRuleFacts.deepest}'s `limit`). */
export interface RuleLimitsMet {
  readonly couple: RuleLimitBase | undefined
  readonly alone: RuleLimitBase | undefined
  readonly lowerRatio: number | undefined
}

/** What a future's lowest year spent against the rule's limits ({@link SpendingRuleRead.lowestAtLimit}). */
export const RULE_LIMIT = { none: 0, lower: 1, essentials: 2 } as const

/** The tolerance two lowest ratios are compared within when the facts count the futures at or below a level
 *  ({@link SpendingRuleFacts.deepest}'s `futuresAtOrBelow`) and gather the futures tied with the pick. Ratios live near
 *  0 to 1.5; a tie at a limit splits by a float step (about 1e-16), and two different years of ONE future differ by far
 *  more than a cent in a dollar of spending (1e-5 of a $1,000 year). 1e-9 is a million float steps above the one and ten
 *  thousand times under the other. Across futures two continuous levels (a Guardrails give-back year, a Floor and Ceiling
 *  year off its limits) can sit closer than that; the most that does is join one such future to a count. */
export const RULE_RATIO_TOLERANCE = 1e-9

/** One of the household's bases as the years that stood on a limit met it ({@link SpendingRuleRead.limitsMet}; pass 3c, in
 *  place of 3b's read over every plan year): what they met, and the limit's dollars and the plan's living spending, each as
 *  its lowest and highest over those years (equal where every such year met one figure). Each end is a figure some
 *  counted year met. */
export interface RuleLimitBase {
  /** Floor and Ceiling's lower limit in every such year, the essentials in every such year (Guardrails always), or each
   *  in some (`both`). */
  readonly kind: 'lower' | 'essentials' | 'both'
  readonly limitLow: number
  readonly limitHigh: number
  readonly planLow: number
  readonly planHigh: number
  /** Each limit's own dollars, lowest and highest, over the years that met it (`undefined` where none did), so a
   *  sentence that a limit's dollars change names only a limit that moved. */
  readonly lower: RuleLimitSpan | undefined
  readonly essentials: RuleLimitSpan | undefined
}

/** One limit's dollars over the years that met it ({@link RuleLimitBase}). */
export interface RuleLimitSpan {
  readonly low: number
  readonly high: number
}

/** A rule's reading that could not be read (R16): the plan-as-entered answer stands, and the row says why. */
export interface SpendingRuleUnread {
  readonly unread: true
  readonly style: SpendingRule['style']
  readonly reason: string
}

export type SpendingRuleReading = SpendingRuleRead | SpendingRuleUnread

/** R13's four facts and R14's cause, as counts and figures, reduced from one {@link SpendingRuleRead} by the one reducing
 *  function (`reduceRuleFacts`, `src/engine/spendingRule.ts`; KTD7). Here in the leaf layer because a date candidate's
 *  facts cross the worker wire on the date outcome ({@link DateRuleOutcome}). The words are U7's; nothing here is
 *  rounded. */
export interface SpendingRuleFacts {
  readonly style: SpendingRule['style']
  /** How many futures the reading holds. */
  readonly futures: number
  /** FACT 1, the drift: the typical future's living spending under the rule against the plan, at the latest of the
   *  YOUNGER person's 90, 85 and 80 at which at least half the futures still have someone living (the after-run-out review:
   *  it was the first person's, whose 90 can leave a younger spouse most of the plan), or at the older person's where
   *  theirs falls in a later year. `person`: whose age that is, the
   *  person's place in the plan (the first's where the two ages are alike, and for a household of one), so the words name
   *  them and no screen works it out. `living` is how many futures the median is over. `ranOutBy` is how many of those `living` futures had already run out by that
   *  year (a run-out year at or before it, `SpendingRuleRead.ranOutByYear`): each sits in the median at what its year
   *  paid for living (the year after a run-out, KTD5), the figure's population note (insight 141; U11 round 1, items E1
   *  and C1). `undefined` when no such age falls inside the run. */
  readonly drift:
    | { readonly person: 0 | 1; readonly age: number; readonly year: number; readonly ratio: number; readonly living: number; readonly ranOutBy: number }
    | undefined
  /** FACT 2, the cuts. Guardrails: futures whose spending was cut at least once outside fact 4's window.
   *  Floor and Ceiling: futures with a bound EVENT in some year (its multiplier at the lower bound, or asking below the
   *  essentials), which fires even where nothing is cuttable and the year spends at the plan; no sentence prints it (pass
   *  3b: the page counts {@link yearOnLimitFutures}); only the measure record's script reads it. */
  readonly cutFutures: number
  /** Guardrails only (pass 3, the review's blocker 3): futures with at least one of its cuts, counted once, the
   *  after-death window included (`cuts > 0`). The pair caption's count, where "at least one cut" names every
   *  cut; {@link cutFutures} keeps fact 2's own words ("This count leaves out the first four years one of you is on your
   *  own").
   *  `undefined` for Floor and Ceiling. */
  readonly anyCutFutures: number | undefined
  /** Both rules (pass 3, the review's blocker 1): futures with ANY year on a limit, read at the cent on what the year
   *  spent (`SpendingRuleRead.yearOnLimit`), in either of the household's bases: Floor and Ceiling's lower limit or the
   *  essentials, only in a year that spent a cent or more under its plan (pass 3c: at a lower share of 0 the limit is the
   *  plan, and a year at the plan was cut by nothing). The pinned caption's count ("have a year cut to" a limit), and since
   *  pass 3b Floor and Ceiling's count of futures at its lowest everywhere (fact 2 off a limit, the pair's lead). Never
   *  `cutFutures` or `yearsAtEssentials`, which count bound EVENTS (attack 4). Funded years only (the run-out population
   *  council, 2026-12-13): a future that runs out counts here only if a year BEFORE its run-out year stood on a limit. */
  readonly yearOnLimitFutures: number
  /** Measured ruling 4 (the U10 fix round, 2026-12-13): the typical number of years on a limit among the futures
   *  {@link yearOnLimitFutures} counts: the MEDIAN, over exactly those futures (each with at least one such year), of each
   *  one's count of funded years on a limit (`SpendingRuleRead.yearsOnLimit`), by the engine's one median convention
   *  (`confidence.ts`' `median`: the middle value, or the mean of the two middle values for an even count, so it can end
   *  in .5). A whole number of years at least 1, or a half. ABSENT (never a key holding `undefined`) exactly where
   *  {@link yearOnLimitFutures} is 0. The words print it beside each "at least one year" count; nothing here is rounded. */
  readonly yearsOnLimitMedian?: number
  /** B-H5 of the U10 fix round 2 (2026-12-14), both rules: futures with ANY funded year that spent a cent or more under its
   *  plan (`SpendingRuleRead.yearBelowPlan`), however far under. Never under {@link yearOnLimitFutures}: every year on a
   *  limit is a year under its plan, and a reading where a future has one without the other throws.
   *  - An event count over FUNDED years, as {@link yearOnLimitFutures} is (the run-out population council, 2026-12-13): a
   *    future that runs out counts only where a year BEFORE its run-out year spent under its plan; its run-out year (the
   *    rule's ask, never settled) and the years after it never count. So the futures it leaves out can still run out
   *    ({@link runOuts}): it never says the rest spend as planned in every year.
   *  - Floor and Ceiling: a year under its plan is the rule lowering spending (its multiplier under 1 with a cent or more
   *    cuttable), so this is its count of futures with any year cut, by any share.
   *  - Guardrails: a year under its plan follows a cut OR a skipped raise for inflation still in force (a skip alone does
   *    it, in today's dollars), so this is NOT a count of cuts: {@link cutFutures} and {@link anyCutFutures} are. */
  readonly yearBelowPlanFutures: number
  /** Council P's Q1 (U11, 2026-12-18), both rules: futures with ANY funded year that spent a cent or more ABOVE its plan
   *  (`SpendingRuleRead.yearsAbovePlan` over 0: a Guardrails raise in force, or a Floor and Ceiling year with its
   *  multiplier over 1). Funded years only, as {@link yearBelowPlanFutures} counts: a run-out year (the rule's ask, never
   *  paid) never counts. A future can count here and there both, so the two never print in one sentence (the council's
   *  attack 2: two any-year counts share a unit but not a reach); it prints only with {@link yearsAbovePlanMedian}. */
  readonly yearAbovePlanFutures: number
  /** The typical number of funded years above the plan among the futures {@link yearAbovePlanFutures} counts: the MEDIAN,
   *  over exactly those futures, of each one's `SpendingRuleRead.yearsAbovePlan`, by the engine's one median convention
   *  (as {@link yearsOnLimitMedian}: a whole number of years at least 1, or a half). ABSENT (never a key holding
   *  `undefined`) exactly where {@link yearAbovePlanFutures} is 0. */
  readonly yearsAbovePlanMedian?: number
  /** Pass 3c (the 3b verification's sentences N4): which limits the years {@link yearOnLimitFutures} counts met, over both
   *  bases (`SpendingRuleRead.limitsMet`'s kinds); `undefined` where no year met one. Read on and off a limit, so Floor and
   *  Ceiling's fact 2 off a limit names only the limits met. */
  readonly limitsMet: 'lower' | 'essentials' | 'both' | undefined
  /** FACT 2's depth: the 1-in-10 deepest year over ALL futures (nearest rank), as the rule's living spending against that
   *  same year's plan, both dollar figures, living spending with the out-of-pocket medical in neither (the rule's base).
   *
   *  THE RANKING (council wf_a4311f41-1e3, 2026-12-13, the run-out population; it amends R13 item 2 and the caption
   *  council's item 5): every future is ranked, and a future that RUNS OUT under the rule ranks below every funded level,
   *  by a branch on its run-out year (`SpendingRuleRead.depletionYears`), never by a made-up ratio; run-outs among
   *  themselves by run-out year, earliest first, then by index. The funded futures follow by their lowest ratio (a future
   *  the rule never started in counts as 1, never left out). So the pick is one of three things:
   *  - `undefined`: a funded future whose rule never asked for less than the plan (nor a cent less).
   *  - {@link RuleDeepestRanOut} (`ranOut: true`): the pick is a future that ran out, so there is NO level to print (at
   *    least 1 in 10 futures run out). Only where a funded year met a limit does it carry that limit's figures.
   *  - {@link RuleDeepestLevel} (no `ranOut` key): a funded future's lowest year, as below. */
  readonly deepest: RuleDeepestLevel | RuleDeepestRanOut | undefined
  /** FACT 3: futures that run out under the rule. Not all of them run out as entered: {@link lostFutures} last as entered
   *  (the council of 2026-12-14, wf_bb695dec-cde: "still" is measured false on two rule plans, so no word says these are
   *  the futures that run out as entered too). Where at least 1 in 10 run out (the 1-in-10 pick ran out), Probability's
   *  caption leads with this count (the ran-out caption council, wf_8992970e-325). */
  readonly runOuts: number
  /** FACT 3, Guardrails (the second rails council): of {@link runOuts}, those that ran out at or past the cut's age by the
   *  rail's own age (`SpendingRuleRead.ranOutPastCutAge`); the rest ran out before it. `undefined` for Floor and Ceiling. */
  readonly runOutsPastCutAge: number | undefined
  /** FACT 4, Guardrails: futures with a cut landing in the first-death year or the three years after it. Never inside
   *  {@link cutFutures}' count of cuts. */
  readonly afterDeathCutFutures: number | undefined
  /** FACT 4, Floor and Ceiling: the survivor years' spending against the plan, read at fact 1's year over the
   *  futures in a survivor year then. `undefined` with no such future or no fact 1 year. `limit` is that year's three
   *  plan figures in dollars (the council on R5e's bounds, 2026-12-12): the lowest the rule can take a survivor's
   *  living spending, against what the plan has the survivor spending and what it has the couple spending.
   *  `undefined` where the reading holds any of the three as no value. `ranOutBy` is how many of those `futures` had
   *  already run out by that year (`SpendingRuleRead.survivorRanOutByYear`): each sits in the median at what its year
   *  paid for living (the year after a run-out, KTD5), so from half of `futures` on the median is no typical spending
   *  (U11 round 2, item P1: the page then prints no share). */
  readonly survivorDrift:
    | {
        readonly ratio: number
        readonly futures: number
        readonly ranOutBy: number
        readonly limit: { readonly lowerLimit: number; readonly survivorPlan: number; readonly couplePlan: number } | undefined
      }
    | undefined
  /** R14: futures that run out under the rule and last as entered, and how many of those spent a cent or more above the
   *  plan in some FUNDED year before their run-out year (`SpendingRuleRead.yearsAbovePlan`: a Guardrails raise, or a
   *  Floor and Ceiling year above the plan). Never the run-out year itself, which is the rule's ask and never paid. */
  readonly lostFutures: number
  readonly lostFuturesAbovePlan: number
  /** R14's mirror (section E part 2 of the U10 fix round 2, 2026-12-14; council wf_bb695dec-cde item 1c): futures that run
   *  out AS ENTERED and last under the rule, on the same futures (the entered pass's run-out years against the rule's), and
   *  how many of those spent a cent or more under the plan in some year (`SpendingRuleRead.yearBelowPlan`; such a future
   *  lasts, so every year it ran is funded). Under the plan is a cut OR a skipped raise for inflation in force on
   *  Guardrails, so {@link savedBelowPlan} is not a count of cuts there. Both always present (0 where none).
   *  PRINTED (U10's fix round 2, section C): fact 3 on every styled page carries {@link lostFutures} and
   *  {@link savedFutures} both, after its after-run-out line; each cause clause prints only where every count above none
   *  equals its gate field ({@link lostFuturesAbovePlan}, {@link savedBelowPlan}), and the saved clause's verb is read
   *  from the side's own style and skip setting ("cut" where only a cut can put a year under the plan, "a cut or a
   *  skipped raise" where Guardrails' skip is on), never from a count. */
  readonly savedFutures: number
  readonly savedBelowPlan: number
  /** R9's one-person floor (gap 9's U7, pass 4: the promise quotes it in dollars): the year's essentials with one person
   *  living (`SpendingRuleRead.survivorEssentialsByYear`, living spending less the cuttable dollars), its lowest and
   *  highest over every year that hands the rule one person's terms. ABSENT (never a key holding `undefined`, never
   *  `Infinity` or `NaN`) for a household of one and where no year hands a value. The screen quotes a figure only where the
   *  two ends print alike. */
  readonly survivorEssentials?: { readonly low: number; readonly high: number }
  /** R9's floor with everyone living (pass 5: the promise's first figure is the engine's, as the one-person figure is):
   *  `SpendingRuleRead.coupleEssentialsByYear`, its lowest and highest over every year that hands the rule everyone's
   *  terms; a household of one's floor sits here. ABSENT where no year hands a value, on the same rules as
   *  {@link survivorEssentials}. The engine holds the hold figure at the year's spending, so a spending below the hold
   *  reads here as the spending, never as the hold. */
  readonly coupleEssentials?: { readonly low: number; readonly high: number }
  /** FACT 3's figure (the year after a run-out, KTD7): `SpendingRuleRead.afterRunOut`, copied as the reading holds it.
   *  ABSENT where the reading's is ({@link RuleAfterRunOut}). */
  readonly afterRunOut?: RuleAfterRunOut
}

/** FACT 2's depth when the 1-in-10 pick is a future that RAN OUT under the rule ({@link SpendingRuleFacts.deepest}; the run-out
 *  population council, 2026-12-13): no level, no year, no dollars, so no sentence can print a level, a percentile or "never
 *  below" there. `limit`: what the funded years {@link SpendingRuleFacts.yearOnLimitFutures} counts met in each base
 *  (`SpendingRuleRead.limitsMet`, the same figures {@link RuleDeepestLevel}'s `limit` carries on a limit), present exactly
 *  where some funded year met a limit (the pinned form's figures: the council routes a run-out pick to the pinned form when
 *  a funded year met a limit), `undefined` where none did. */
export interface RuleDeepestRanOut {
  readonly ranOut: true
  readonly limit: RuleLimitsMet | undefined
}

/** FACT 2's depth at a funded future's lowest year ({@link SpendingRuleFacts.deepest}): the pick is a future that never ran
 *  out, so every count and figure here is over the funded ranking's level. The U7 caption council (2026-12-12,
 *  `docs/decisions/spending-rule-council-u7-caption.md`, item 3), pass 3 and the run-out population council (2026-12-13):
 *  - `ratio`: the nearest rank's own lowest ratio (the level).
 *  - `year`, `ruleLiving`, `planLiving`, `atLimit`, `alone`: the REPRESENTATIVE of the futures tied with the pick (their
 *    lowest ratios within {@link RULE_RATIO_TOLERANCE} of it), taken by content, never by the sort's index (attack 3,
 *    the review's blocker 4): the base most of the tied futures' low years fall in (the couple's on an even split), then
 *    the earliest low year in that base, then the lowest future index. A future that ran out is never in the tie, so
 *    never the representative.
 *  - `futuresAtOrBelow`: how many futures, over ALL futures, rank at or below the pick: EVERY future that ran out (each
 *    ranks below every funded level), plus every funded future whose lowest ratio is at or below the pick's, compared
 *    within {@link RULE_RATIO_TOLERANCE} (a tie at a limit splits by a float step: 0.82 and 0.8200000000000001 at a lower
 *    share of 0.18). So where {@link SpendingRuleFacts.runOuts} is above 0, this count holds them, and the words that
 *    print it name the run-outs. Never `cutFutures`, which counts bound EVENTS. Off a limit it is at least the nearest
 *    rank (ties above it join): the tie's count form reads it.
 *  - `futuresAtOrBelowBelowPlan`: of `futuresAtOrBelow`, the ones with a funded year a cent or more below the plan
 *    (`SpendingRuleRead.yearBelowPlan`), so among the futures {@link SpendingRuleFacts.yearBelowPlanFutures} counts (the
 *    first count's reach); never above either count. The run-outs `futuresAtOrBelow` holds include futures that ran out
 *    without ever spending a funded year below the plan, so a sentence that names the futures at or below the level as
 *    some of those with a year below the plan prints this count, never `futuresAtOrBelow`.
 *  - `atLimit`: what the representative's lowest year actually spent (`SpendingRuleRead.lowestAtLimit`): Floor and
 *    Ceiling's lower limit, the essentials, or neither.
 *  - `alone`: off a limit only, whether the representative's lowest year had one person living (set at fold time);
 *    `undefined` on a limit, where the caption prints each base's own figures and never the year's base.
 *  - `limit`: on a limit only, what the years the count includes met in each of the household's bases
 *    (`SpendingRuleRead.limitsMet`, pass 3c: read over those years alone, never every plan year; never withheld because
 *    something moves, pass 3b; funded years only): the two of you (everyone living), and one of you (`undefined` for a
 *    household of one, and where no counted year fell in that base). `lowerRatio`: Floor and Ceiling's lower limit as a
 *    share of the plan's living spending (1 less the rule's own lower share), where some counted year met it; `undefined`
 *    where none did (and for Guardrails). Never the picked future's own year.
 *  `ranOut` is never present here (the {@link RuleDeepestRanOut} branch's tag): read `d.ranOut === true` to tell them apart. */
export interface RuleDeepestLevel {
  readonly ranOut?: undefined
  readonly ratio: number
  readonly year: number
  readonly ruleLiving: number
  readonly planLiving: number
  readonly futuresAtOrBelow: number
  readonly futuresAtOrBelowBelowPlan: number
  readonly atLimit: 'lower' | 'essentials' | 'none'
  readonly alone: boolean | undefined
  readonly limit: RuleLimitsMet | undefined
}

/** A spending rule's reading as a screen shows it (map gap 9; R11, R13, R14, R16): the rule pass's own count in the
 *  headline's grammar with R13's facts, or the unread reading with its reason. Tagged once, engine-side, by `summarize`
 *  (`src/engine/confidence.ts`) from the run's own params, as the essentials reading is ({@link SimulationResult.floorReading}),
 *  so no screen re-derives a band edge, the count's clamp or whose age fact 1 reads. `headline` runs the joint headline's
 *  quantize, band and 9-cap pipeline on the RULE pass's survival, its `already-failing` keyed to the rule pass's own
 *  run-out years. Nothing in `facts` is rounded: the words are the screen's. */
export type SpendingRuleSummary =
  | { readonly kind: 'read'; readonly style: SpendingRule['style']; readonly headline: Headline; readonly facts: SpendingRuleFacts }
  | { readonly kind: 'unread'; readonly style: SpendingRule['style']; readonly reason: string }

// ---------------------------------------------------------------------------
// Engine parameters (the injected, pure input to `simulate`).
// ---------------------------------------------------------------------------

/** One person's long-term care cost as the engine reads it ({@link SimulationParams.longTermCare}). */
export interface CareCostForPerson {
  /** How many of this person's last years the care lasts: a whole number, {@link CARE_YEARS_MIN} to {@link CARE_YEARS_MAX}. */
  readonly years: number
  /** The care cost in sim year `t`, in the engine's real dollars, its growth above prices already inside (intake builds
   *  it). One entry per sim year of the horizon, each finite and ≥ 0; the engine reads only the entries of a care year. */
  readonly costByYearReal: readonly number[]
}

/** The bounds of a care need's length, in years (RightCapital's card: 1 to 10). One home for the engine's refusal, the
 *  codec's and the drawer's. */
export const CARE_YEARS_MIN = 1
export const CARE_YEARS_MAX = 10

/** What changes at home once everyone still living is in a care home ({@link SimulationParams.careHome}). The year is each
 *  future's own (`careHomeStart`, `src/engine/longTermCare.ts`), and it holds from there to the last death. */
export interface CareHomeParams {
  /** Whether each person's care is in a care home, in `people` order. The care cost itself carries no kind. A flag stands
   *  only on a person with a care cost, and at least one is set. */
  readonly inCareHome: readonly boolean[]
  /** The box that stops retirement expenses: from that year the spending is the medical figure alone, or the year's own
   *  spending where that is less. `heldMedicalReal` is the entered yearly medical figure, the part that goes on. */
  readonly stopLiving?: { readonly heldMedicalReal: number }
  /** The box that sells the home, in that same year of each future: the sale every one-time home sale is
   *  ({@link OneTimeInflowParams}), its year worked out per future. A future where the year never comes sells nothing. */
  readonly homeSale?: CareHomeSaleParams
}

/** The home sold when care begins: a dated sale's figures, with the household-figure deflator for each sim year. */
export interface CareHomeSaleParams {
  /** What it sells for after fees, in today's dollars. */
  readonly soldForReal: number
  /** What is kept to invest, in today's dollars: it lands at the end of the sale's year. */
  readonly cashReal: number
  /** What was paid, in its own dollars. */
  readonly paidDollars: number
  /** The main home, so a part of the gain may be left out. */
  readonly excludable: boolean
  /** One per sim year of the horizon: the sale year's is read. */
  readonly deflatorByYear: readonly number[]
  /** On a run of one person whose spouse has passed: the late one's own years in a care home were four or more, so only the
   *  single amount is left out, even by the year after the passing. ABSENT on every other run. */
  readonly singleOnly?: true
}

/** The life insurance policies a run counts ({@link SimulationParams.lifeInsurance}). */
export interface LifeInsuranceParams {
  /** One entry per person, in `people` order: the policy ON that person, paid to the other one, or null for none. One whose
   *  money goes to someone else is never here. At least one is a policy. */
  readonly policies: readonly (LifePolicyParams | null)[]
  /** One per sim year of the horizon: the printed amount divided by the payout year's is what it buys in today's dollars. */
  readonly deflatorByYear: readonly number[]
}

export interface LifePolicyParams {
  /** What the policy pays, in the dollars printed on it. Above $0. */
  readonly amountDollars: number
  /** When it ends: never; at a whole age of theirs; or `'work'`, when they stop working in this very run (read off
   *  {@link PersonInputs}, so every tested stop has its own end). */
  readonly ends: 'never' | 'work' | { readonly age: number }
}

/**
 * The household's savings in cash: one share of ALL of them (never an account's), growing at one return after inflation
 * that is the same in every future. It takes no draw of its own: the year's one (stock, bond) pair is drawn as before,
 * and the cash is blended into the return of everything that is not stocks (`simulate.withCash`). So a share here is a
 * share of all the savings, inside the part `stockWeight` leaves.
 *
 * PRESENCE-KEYED on `SimulationParams.cash`: intake writes it only where the mix holds cash in some year.
 */
export interface CashShare {
  /** The yearly return after inflation. The caller's (`methodology.cashRealReturn`): the engine injects nothing. */
  readonly realReturn: number
  /** The share in today's mix, in [0, 1 − stockWeight]. */
  readonly weight: number
  /** The share in each sim year, on a plan whose mix shifts: present exactly when `stockWeightByYear` is, the same
   *  length, and opening at `weight`. */
  readonly weightByYear?: readonly number[]
}

/** What a one-person run knows of the spouse who passed ({@link SimulationParams.lateSpouse}). */
export interface LateSpouseParams {
  /** Their full benefit (at full retirement age), a year, in today's dollars. 0: no record. */
  readonly pia: number
  /** The whole age their own benefit started, 62 to 70. ABSENT: they never started it, and the engine works out what their
   *  record was worth when they passed. Never the age they had planned: that would pay credits never earned. */
  readonly startedAge?: number
  readonly birthYear: number
  /** Birth month, 1 to 12, where the plan holds it. */
  readonly birthMonth?: number
  /** The calendar year they passed, no later than the plan's first year. */
  readonly passedYear: number
  /** The whole age the one left starts the survivor benefit, 60 or later. Nothing is paid on that record before it, and its
   *  reduction is the one at that age, for life. ABSENT: the first age allowed. ⚑ Never set from a search that reads one
   *  future's lifespan. */
  readonly survivorStartAge?: number
}

/** The pure input to the Monte Carlo engine. Deterministic in (`params`, `seed`):
 *  the same params + the same 32-bit seed reproduce a byte-identical distribution
 *  on one JS engine. The seed is INJECTED by the caller (P2 orchestration); the
 *  engine reads no entropy/clock/environment of its own. */
export interface SimulationParams {
  /** Starting portfolio value (real dollars at year 0). */
  readonly initialPortfolio: number
  /** Desired total real spending per year (the figure the first-answer reads against). */
  readonly annualSpendingReal: number
  /** Fraction of the portfolio in stocks (the rest in bonds, and cash where {@link cash} rides); rebalanced annually. */
  readonly stockWeight: number
  /** The mix that shifts (the shifting mix build): the stock share the savings are split at in each sim year, one entry
   *  per year of the horizon, read by both year loops in place of {@link stockWeight} and by the steady growth factor
   *  (`simulate.steadyGrowthFactor`). Household-level, like the scalar: every account shares it, and the year's ONE
   *  (stock, bond) return pair is drawn exactly as before (a by-year share is arithmetic after the draw, never a draw).
   *  Entry 0 IS `stockWeight` (today's mix), so the opening split and a drop in year 0 read the same number.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ every year reads `stockWeight` in the same expressions (byte-identical to every earlier
   *  run). Exactly `maxHorizonYears` entries, each finite and in [0, 1] (`validateParams`). Built from the household's
   *  saved path by `intakeMap.buildParams`. */
  readonly stockWeightByYear?: readonly number[]
  /** The savings held in cash (the cash build): ABSENT ⇒ no cash, every year grows as it always has (byte-identical).
   *  See {@link CashShare}. */
  readonly cash?: CashShare
  /** The couple. MVP models two persons; a single person is the degenerate case. */
  readonly people: readonly PersonInputs[]
  /** Survivor spending as a fraction of the couple's spending after the first death
   *  (grounded ~0.75; too-low understates the survivor's need — the unsafe direction). */
  readonly survivorSpendingRatio: number
  /** The household-ENTERED out-of-pocket medical M (real $/yr — intake `oopMedicalAnnual`), held
   *  WHOLE in a BUDGETLESS couple's survivor years (council 2026-10-08, wf_7eb3303c-7f3). With it
   *  present, a survivor year spends m + r·(S − m), m = min(M, S), instead of r·S; the couple
   *  years and the budget arm never read it.
   *
   *  A DISCLOSED CONSERVATIVE LEAN (insight 055's error-direction law), not a finding: the survivor
   *  ratio is grounded on TOTAL household spending (Blanchett — `docs/decisions/ss-computation.md`),
   *  and holding the entered medical out of that scaling is the cautious reading of a question the
   *  research does not settle. Only the household's OWN M is held whole — never an imputed sticky
   *  share of S (the council's no-creep clause).
   *
   *  PRESENCE-KEYED: ABSENT ⇒ the literal pre-change r·S (byte-identical to every earlier run);
   *  M = 0 ⇒ byte-identical too (0 + r·(S − 0) = r·S). Set by `intakeMap.buildParams` ONLY when the
   *  draft has no budget — `validateParams` refuses it beside a {@link budget}, whose sticky floor
   *  already carries the same M. LIFELONG: never the window-gated `overlay.oopMedical` stream, and
   *  never read by the HSA qualified-spend cap (that stays on `overlay.oopMedical[t]`). M > S is
   *  CLAMPED (m = S), never refused — the spend solve's trim ladder builds such probes itself.
   *  Finite ≥ 0 within the engine dollar domain (R19, fail-loud — insight 010). */
  readonly survivorOopMedicalReal?: number
  /** Stock market drops (the engine-stresses plan's KTD3, U3; Stress Test's two market-drop bars): each entry drops the
   *  stocks held at the OPENING of its plan year (sim year `year`, 0 = the plan's first) by `drop`, and that drop is the
   *  year's whole stock return in dollars (the year's drawn stock return is replaced by a nominal 0, real
   *  `1/(1 + i + s) − 1` at the market's inflation figure plus the run's price shift, its normal still drawn and consumed,
   *  so the futures stay paired). Bonds that year, and every later year, run as drawn. RightCapital's words: "an immediate
   *  drop in the equity portion … Subsequently, investments are assumed to grow as they would have in the Baseline plan,
   *  one year after the market drop" (insight 211: the last clause is the deciding one).
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no drop code runs anywhere (byte-identical to every earlier run). Never an empty list (one
   *  OFF shape); each year at most once; `0 ≤ drop ≤ 1` (holdings never below zero); `year` inside the horizon. A stress
   *  copy sets it (`src/intake/stress.ts`), never the plan. */
  readonly stockShocks?: readonly StockShock[]
  /** A longer life (the engine-stresses plan's KTD4, U4; Stress Test's longer-lives bar): every person on every path lives
   *  this many whole years past the death the life table draws for them, each capped at the table's last age (119 − that
   *  person's current age, `SURVIVAL_MAX_AGE`), so every death stays inside the run's horizon (`horizonFor` covers the
   *  youngest to 119) and no path ends while someone is alive. The draws are untouched (the same uniforms, the same
   *  normals); only the offsets read from them move, once, before any reader, so every reader moves with them. A capped
   *  death moves fewer years, which can reorder who dies first: the survivor is whoever the shifted offsets say.
   *  RightCapital's words: "extends both the client and co-client's planning horizon by the number of years specified".
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no shift code runs (byte-identical to every earlier run). A whole number ≥ 1 (one OFF
   *  shape); refused in `fixed-horizon` mode, which samples no lifespans to shift. A stress copy sets it, never the plan. */
  readonly lifespanShiftYears?: number
  /** Higher taxes (the engine-stresses plan's KTD5, U5; Stress Test's higher-taxes bar): every tax the engine charges is
   *  this many times today's, every year — the federal ordinary rates, the long-term gain rates, the 3.8% surtax, the
   *  state rate and the payroll taxes on pay — applied as the same multiple of each rate at its producer
   *  (`taxCore.ordinaryPlusCapitalGainsTax`, `stateTax.stateIncomeTax`, `payrollTax.payrollTaxForYear`). Every bracket
   *  edge, deduction and line stays where it is, so the rails aim where they did and pay the higher rates. RightCapital's
   *  words: "Assumes an increase in the total taxes paid by the percentage indicated. For example, if the client is paying
   *  $20,000/yr in taxes, a 20% higher tax stress will increase the tax expense to $24,000."
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no factor code runs (byte-identical to every earlier run). Above 1 and at most
   *  `ENGINE_MAX_TAX_RATE_FACTOR` (the gross-up's pass cap is proven there; 1 is a second OFF shape, refused); only with
   *  the tax overlay on (a tax-blind run charges no tax to raise). A stress copy sets it, never the plan. */
  readonly taxRateFactor?: number
  /** Higher premiums (Stress Test's health premiums bar, 2026-12-24): every year's Medicare Part B premium and its income
   *  surcharge (Part B's and Part D's) are this many times B9's own figure for that year. The surcharge's income lines stay.
   *  The other premiums a run charges are inputs of the run, so the same stress raises them there: the marketplace premium
   *  and its benchmark, the premiums beyond Part B and the premiums inside a working year's cost (`src/intake/stress.ts`).
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no factor code runs (byte-identical to every earlier run). Above 1 (1 is a second OFF shape,
   *  refused); only with the health overlay on. A stress copy sets it, never the plan. */
  readonly medicarePremiumFactor?: number
  /** Higher inflation (the engine-stresses plan's KTD6, U6; Stress Test's higher-inflation bar): prices rise this much
   *  faster every year (a fraction: 0.01 is one percentage point), added to the price index's rate in every calendar
   *  year after the later of the plan's build year and the index's anchor year (`priceIndex.ts`' `priceShiftFor`; each
   *  run turns this number into the value its price reads take with `simulate.ts`' `priceShiftOfRun`). Everything that grows with
   *  prices keeps its real value (the engine is real-dollar: Social Security, indexed brackets, the wage base, spending),
   *  except a figure printed for a year after the plan's first year, which is already in dollars and so loses the shift's
   *  years up to its own;
   *  every figure fixed in dollars
   *  loses value faster: the frozen tax thresholds (the §86 lines, the senior bonus, the 3.8% surtax's and the 0.9% tax's
   *  lines, North Carolina's deduction), the poverty row and the Medicare surcharge lines' price frame, and the taxable
   *  account's cost basis. Medicare's Part B and Part D paths keep their own real path (the plan's KTD6.5). The intake
   *  figures fixed in dollars (a home sale's price paid and exclusion, a payment at the same dollar amount, a pension
   *  without a full raise, the HSA catch-up) take it through the stress copy's build, and the investments' real returns
   *  fall through the copy's market (their nominal returns don't follow, KTD6.6): both set by the same stress choice.
   *  RightCapital's words: "Increases all inflation rates by the percentage indicated. For example, if general inflation is
   *  2.5% and you indicate that inflation will be 1% higher, we will use 3.5% as the general inflation rate."
   *
   *  PRESENCE-KEYED: ABSENT ⇒ every reader is handed 0, which leaves each price level's bits as they were (byte-identical
   *  to every earlier run). Above 0 and at most `ENGINE_MAX_INFLATION_SHIFT` (0 is a second OFF shape, refused); only with
   *  the tax overlay on (a tax-blind run deflates nothing). A stress copy sets it, never the plan. */
  readonly inflationShift?: number
  /** The household's own yearly inflation (`ownRates.inflationPct`, a fraction here): in every calendar year after the
   *  plan's first it replaces the Trustees' rate in each price read (`priceIndex.ts`' module header), with
   *  {@link inflationShift} still added on top. The market carries the same figure as its own inflation.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ the Trustees' path, byte-identical to every earlier run. Inside
   *  `ENGINE_MIN_INFLATION_RATE` .. `ENGINE_MAX_INFLATION_RATE`; only with the tax overlay on. The plan sets it. */
  readonly inflationRate?: number
  /** The compiled itemized budget (P3·U9). ABSENT ⇒ the un-itemized degenerate: the engine spends
   *  the flat `annualSpendingReal` scalar (ratio-on-total at widowhood, unless
   *  {@link survivorOopMedicalReal} rides — then m + r·(S − m), the 2026-10-08 lean) and emits NO
   *  floor surface — byte-identical to every pre-U9 run when that field is absent. PRESENT ⇒ the
   *  per-year spend expands from the three component profiles (see {@link CompiledBudget}) and the
   *  run evaluates BOTH tracks — essentials-only (the floor) and full — on the SAME single shared
   *  draw set (contract #1: a tier is a different SPEND on the SAME paths, never a re-simulation),
   *  emitting {@link Distribution.floor} + a floor reading. When present, `annualSpendingReal` MUST
   *  equal the budget's year-0 full-track total (the reconciliation invariant the store maintains
   *  atomically) so every scalar consumer stays coherent. */
  readonly budget?: CompiledBudget
  /** The household's loans (gap 4's plan, `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`, U6; R7, R8,
   *  KTD2, KTD3, KTD8): what all its loans charge in each sim year `t`, in the engine's real dollars. Index `t` is a
   *  calendar year (`startCalendarYear + t`), never a year from the stop, so a loan ends in its own year whatever stop
   *  the date search tests (every candidate carries this series through its spread). Intake builds it
   *  (`intakeMap.buildParams`): each loan's schedule in its fixed dollars (`src/intake/loanSchedule.ts`), summed, then
   *  divided by the one price index (`src/intake/priceFrame.ts`' deflator, at the build's price shift), so a fixed
   *  payment shrinks in real terms; an early payoff's lump sits in its year.
   *
   *  A year the run draws for adds it to the essentials as a sticky cost, on the full track and the floor track alike,
   *  never scaled by the survivor share (a death does not shrink a loan, R8; `cashTermsForYear`). A working year the run
   *  holds to salary charges it as that year's own pay-check line beside W, whole on a survivor path too (gap 4's U12:
   *  `WorkingYearCheckTerms.loanPayments`), and a working year with no W charges none of it (R8). Never part of
   *  {@link annualSpendingReal}, the budget, or the budget's year-0 reconciliation: the spend solve's probes move
   *  `annualSpendingReal` alone and carry this series unscaled.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no loan code runs (byte-identical to every earlier run); a plan with no loans, or an empty
   *  list, writes no key. When present it covers every sim year of the horizon, each entry finite ≥ 0 within the dollar
   *  domain (`validateParams`; 0 in a year nothing is owed). */
  readonly loanPaymentsReal?: readonly number[]
  /** The part of {@link loanPaymentsReal} that pays a loan off early, by sim year. It charges nothing of its own: Guardrails'
   *  starting share reads its year without it, since that dollar is paid once. A loan's own payments stay in the share.
   *
   *  PRESENCE-KEYED, beside Guardrails alone: intake writes it only where the plan holds that style and a payoff falls inside
   *  the run, and {@link planAsEntered} takes it off with the rule, so no run without the rule (the solver's, whose
   *  fingerprint reads every key) can tell it was there. Never above its year of `loanPaymentsReal` (`validateParams`). */
  readonly loanPayoffsReal?: readonly number[]
  /** Each loan with an early payoff inside the run, and what it charges if nobody can make that payoff
   *  (`docs/plans/features/unpaid-loan.md`). The run charges nothing from it: only the reads of the years after a pass ran out
   *  of money do (`simulate`'s `loansStillOwed`), so no odds, date or ranking can move with it.
   *
   *  PRESENCE-KEYED: absent where no payoff falls inside the run. Intake writes it only beside a spending style, whose reading
   *  is one of its two readers, and {@link planAsEntered} takes it off with the style, so no solver's fingerprint can tell it was
   *  there. The year tables, its other reader, put it on their own runs (`tableRequestsOn`). */
  readonly loansPaidEarly?: readonly EarlyPayoff[]
  /** Out-of-pocket medical's growth above the household's entered figure, by sim year, in today's dollars (the finish plan's
   *  step 8, item 2). The entered figure is already inside the spending, so this carries only what is added to it, on both
   *  tracks, in a year nobody works. PRESENCE-keyed: intake writes it only where the household entered a figure above 0. */
  readonly medicalGrowthReal?: readonly number[]
  /** Long-term care (the build menu's Build 1, 2026-12-23): what a care need costs each person, charged in the LAST
   *  `years` of that person's life in every future. One entry per person in `people` order, `null` for a person with no
   *  care cost. The last years are worked out per future from its own death years (`t < death && t >= death - years`,
   *  `cashTermsForYear`; insight 040), so a short life starts care today and a longer-life stress moves it later.
   *
   *  A care year adds `costByYearReal[t]` to the essentials as a sticky cost, on the full track and the floor track alike,
   *  outside the survivor share and the spending rule (living spending continues beside it). A working year the run
   *  holds to salary charges it as that year's own pay-check line beside W (`WorkingYearCheckTerms.careCost`), and a
   *  working year with no W charges none of it, the loans' rule. Never part of {@link annualSpendingReal} or the budget:
   *  the spend solve's probes carry it unscaled.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no care code runs (byte-identical to every earlier run). Intake writes no key when no
   *  person has a care cost; a list of all `null` is refused (one OFF shape, `validateParams`). */
  readonly longTermCare?: readonly (CareCostForPerson | null)[]
  /** The household's purchases (the spending-by-year build): what they cost in each sim year, summed, in the engine's real
   *  dollars. Entry `t` is the calendar year `startCalendarYear + t`, so no tested stop moves a purchase.
   *
   *  A year the run draws for adds its entry to the essentials as a sticky cost, on the full track and the floor track
   *  alike, outside the survivor share and the spending rule. A working year the run holds to salary charges it as that
   *  year's own pay-check line beside W (`WorkingYearCheckTerms.purchaseCost`), and a working year with no W charges none of
   *  it, the loans' rule (the date route always carries W). Never part of {@link annualSpendingReal} or the budget.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no purchase code runs (byte-identical to every earlier run). Intake writes the key only when
   *  some year is charged. */
  readonly purchasesReal?: readonly number[]
  /** The part of {@link purchasesReal} that does not come every year (a car, a trip every third year), by sim year. A one-off
   *  says nothing about the years after it, so two figures that anchor later years read their year without it: the saved
   *  left over's cap and Guardrails' starting share. A cost that comes every year stays in both, as a loan does. Never above
   *  its year of `purchasesReal`, and it rides only with it. ABSENT when every purchase charged comes every year. */
  readonly oneOffPurchasesReal?: readonly number[]
  /** The long-term care card's boxes: what changes at home once everyone still living is in a care home.
   *
   *  `stopLiving` stops the living spending on both tracks from that year, in a year the run draws for
   *  and in a year between two stops that charges retirement spending (`AccumulationParams.retirementSpending`). Medical, its growth,
   *  loans, purchases, care, premiums and tax go on, and any other working year keeps its cost as entered.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no box code runs (byte-identical to every earlier run). Intake writes it only with a box on;
   *  one with no box, or without {@link longTermCare}, is refused (one OFF shape, `validateParams`). */
  readonly careHome?: CareHomeParams
  /** Life insurance on either of a couple, paid to the other one: in a future where the insured one dies first with the
   *  policy still running, the money joins the taxable account at the end of the first year the other is on their own, as
   *  one-time money does ({@link OneTimeInflowParams}; `lifePayoutItem`, `src/engine/lifeInsurance.ts`). Not income
   *  (26 U.S.C. §101(a)(1)). It needs the tax overlay, which keeps that account.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no policy code runs (byte-identical to every earlier run). Intake writes it only for a policy
   *  that pays the other one; one with no policy is refused (one OFF shape, `validateParams`). */
  readonly lifeInsurance?: LifeInsuranceParams
  /** The one of a couple who is left, planning on: a run of ONE person with the other's Social Security record beside it
   *  ({@link LateSpouseParams}; `src/engine/lateSpouse.ts`). It moves three things and no other: the survivor benefit, the
   *  lines Medicare reads for a year before the plan, and the part of a home sale's gain left out. Every figure beside it
   *  (spending, accounts, income) is already one person's: no survivor share is taken here.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no code of it runs (byte-identical to every earlier run). Refused beside two people, without
   *  the tax overlay, or with the overlay filing jointly (`validateParams`). */
  readonly lateSpouse?: LateSpouseParams
  /** A spending rule that reacts to the markets (map gap 9; `docs/plans/features/reacting-spending-build-spec.md`,
   *  KTD1): Guardrails, or Floor and Ceiling, with every setting on it. The rule moves living spending only, as its
   *  own pass on the run's own futures; the plan as entered still runs, and stays the headline.
   *
   *  PRESENCE-KEYED: ABSENT ⇒ no rule code runs (byte-identical to every earlier run). Intake writes no key at all
   *  when the household chose no style: never `undefined`, never a neutral object. */
  readonly spendingRule?: SpendingRule
  /** TEST-ONLY (the engine's underscore-hook idiom): plant a fault in one future's spending-rule pass, a throw or a
   *  non-finite value, so a test can watch the pass's own catch and finite check void the rule's reading while the
   *  entered answer stands (the reacting-spending plan's KTD6, U2). Read by `simulate` alone and only when the run
   *  carries {@link spendingRule}; never written by product code (a consumer pin in
   *  `src/engine/__tests__/spendingRulePass.test.ts` holds the line). */
  readonly _spendingRulePlant?: { readonly pathIndex: number; readonly fault: 'throw' | 'non-finite' }
  /** TEST-ONLY (the engine's underscore-hook idiom): plant a fault in the second run a year table that runs out takes for
   *  its later years ({@link Distribution.ledgerAfterRunOut}): `throw` makes it throw, `other-year` makes it come back with
   *  another run-out year. The run the rows came from is never touched, so a test can watch the rows stand while the later
   *  years read unread. Never written by product code (a consumer pin in
   *  `src/engine/__tests__/ledgerAfterRunOut.test.ts` holds the line). */
  readonly _ledgerAfterRunOutPlant?: 'throw' | 'other-year'
  /** Which bucket-drawdown policy funds each year's net withdrawal. Inert on a
   *  single pool (the spine), meaningful once U2 splits the portfolio into buckets. */
  readonly drawdownPolicy: DrawdownPolicy
  /** The user's own bucket order (P3·U10). REQUIRED iff `drawdownPolicy === 'custom'`
   *  (validated both ways — an order riding a named policy is as wrong as a custom
   *  policy with no order); a permutation of the three GENERAL buckets (never `hsa`). */
  readonly drawdownOrder?: readonly DrawdownOrderKey[]
  /** The market the spine draws from (injected; see {@link MarketAssumptions}). */
  readonly market: MarketAssumptions
  /** Number of Monte Carlo paths. */
  readonly paths: number
  /** Maximum cohort horizon in years — the normals matrix is allocated to THIS and
   *  indexed by absolute year, so the draw schedule is a pure function of dimensions
   *  only (contract #1). Financial inputs select WHICH draws are consumed, never how
   *  many or their order. */
  readonly maxHorizonYears: number
  /** Longevity handling:
   *   - `sampled` (the product default): each path samples per-spouse death years and
   *     runs to the couple's last death, with the survivor spending step-down.
   *   - `fixed-horizon`: every path survives exactly `maxHorizonYears` with full
   *     spending (no mortality) — the Trinity-comparable validation mode the Mode-B
   *     MC band asserts against the 30-year historical anchor. */
  readonly longevityMode: 'sampled' | 'fixed-horizon'
  /** The tax-and-accounts overlay (U2). ABSENT ⇒ the tax-blind spine (the reduce-to-spine
   *  validation mode, NOT the product first-answer — the date first-answer REQUIRES the overlay;
   *  dateSearch rejects a tax-blind date as the superseded on-ramp). PRESENT ⇒ `simulate` runs
   *  the tax-aware decumulation, feeding the
   *  per-year survivor regime + SS + conversion streams it derives from the death timeline.
   *  Under the EXHAUSTIVE OFF condition (single pool, tax off, RMD-inert, conversion 0) the
   *  tax-aware run is byte-identical to the spine (the reduce-to-spine golden, contract #3). */
  readonly overlay?: OverlayParams
}

/** One loan's early payoff, in the engine's real dollars ({@link SimulationParams.loansPaidEarly}). */
export interface EarlyPayoff {
  /** The loan's own id. */
  readonly loanId: string
  /** The payoff's sim year. */
  readonly at: number
  /** What {@link SimulationParams.loanPaymentsReal} holds for this loan in that year. */
  readonly chargedReal: number
  /** What the loan charges in each sim year with no early payoff, on its own schedule: 0 before {@link at}. */
  readonly usualReal: readonly number[]
  /** What it still owes at each sim year's end on those payments, from {@link at} on: 0 before it, and once it is paid. */
  readonly owedReal: readonly number[]
  /** What $1 more paid on it at the end of {@link at} takes off {@link owedReal} by each later year's end, its interest saved: 0
   *  before {@link at}. */
  readonly creditReal: readonly number[]
  /** A home sale pays it. The run drops a sale from the year the money runs out, so from then on nobody makes this payoff. */
  readonly bySale?: true
}

/**
 * THE PLAN AS ENTERED (map gap 9; the reacting-spending plan's KTD10): `params` with no {@link SimulationParams.spendingRule}
 * key and none of {@link SimulationParams.loanPayoffsReal} or {@link SimulationParams.loansPaidEarly}, which intake writes beside the rule alone, every other key untouched; params that carry no such key come back as they came, the same object, so a run that never
 * held a rule is unchanged. The one owner of "the plan as entered": every run that must stay on it goes through it (the
 * solve's base, the spend solve's probes, the date sweep's band re-run, a copy's runs by default, the conversion counter), so
 * `solverRunFingerprint`, `SOLVER_CODE_VERSION` and the solver's ranking never see a rule (the headline run and the date
 * candidates carry it; their count and date read the entered pass). It lives here because the engine's `solveSpend` calls it
 * and the engine imports only this layer. A key set to `undefined` is removed too: the identity tool digests keys (KTD1).
 */
export function planAsEntered(params: SimulationParams): SimulationParams {
  if (!('spendingRule' in params)) return params
  const { spendingRule: _rule, loanPayoffsReal: _payoffs, loansPaidEarly: _early, ...asEntered } = params
  return asEntered
}

// ---------------------------------------------------------------------------
// Engine result (the contract the worker boundary, confidence.ts, and viz read).
// ---------------------------------------------------------------------------

/** A reading's value + the raw distance to its next rounding edge. confidence.ts emits it; NO production code
 *  reads a margin. The HEADLINE's (`xOfTen`'s, beside {@link Headline.stateMarginToEdge}) fed the store's sticky
 *  seam, deleted at Act 6 · RC21 with no reader left (every printed count reads the raw headline since RC4); the
 *  dollar's `perMonthReal` wears the shape too, its margin unread since phase C deleted the sticky dollar. */
export interface WithMargin<T> {
  readonly value: T
  /** Raw distance to the nearest band/step edge (in the underlying continuous unit). */
  readonly marginToEdge: number
}

/** The first-answer headline. Denominator pinned at 10 (a P2 display contract; the
 *  raw→display rounding target is owned by the engine). The top of scale renders as
 *  the over-funded near-ceiling, never a bald "10 of 10". */
export interface Headline {
  /** Integer 0..10 — the "X of 10" reading. */
  readonly xOfTen: WithMargin<number>
  /** The outcome state the engine selected for this distribution. */
  readonly outcomeState: OutcomeState
  /** Raw distance of the QUANTIZED survival fraction to the nearest outcome-state band
   *  edge (min over the engine's exported `BANDS` edges, in survival-fraction units) —
   *  the third stateless margin, emitted for the P3 sticky STATE gate (memoryModel's
   *  cross-edit hysteresis over the verb-tense/copy-state flip). That gate left with the sticky seam
   *  at Act 6 · RC21: the margin is still emitted, with no production reader (architecture §9).
   *  `xOfTen.marginToEdge` cannot stand in for it: the x-of-10 display lattice
   *  coincides with the onTrack/borderline edges but NOT the over-funded edge.
   *  Computed on the SAME quantized value the band compare reads (the margin and the
   *  decision share one source); 0 on the indeterminate reading (the existing
   *  zero-margin convention). */
  readonly stateMarginToEdge: number
}

/** The "as the survivor" reading (U7 e1c) — the joint {@link Headline}'s grammar applied to the
 *  survivor-conditioned distribution, so the survivor sentence speaks the SAME vocabulary ("X of 10",
 *  the outcome word) as the joint one. PRESENT on a {@link SimulationResult} iff the run emitted a
 *  {@link SurvivorConditioned} surface (≥ 1 survivor phase). The `xOfTen` rounds the SURVIVOR fraction
 *  through the identical quantize→clamp the joint headline uses (incl. the 9-cap honesty clamp); the
 *  `outcomeState` is selected on the survivor fraction but reserves `already-failing` for the
 *  whole-plan-DOA case (the joint early-death signal), since a survivor cannot be a calm survivor of a
 *  plan that was unfundable from year 0. Carries the {@link SurvivorConditioned} income step-down and the
 *  spending basis so a consumer renders the whole survivor statement from one reading. */
export interface SurvivorReading {
  /** Integer 0..9 — the "X of 10 as the survivor" reading (the joint 9-cap honesty clamp applies). */
  readonly xOfTen: WithMargin<number>
  /** The outcome word the engine selected for the SURVIVOR fraction (same enum as the joint reading). */
  readonly outcomeState: OutcomeState
  /** Pass-through of {@link SurvivorConditioned.incomeStepDownMonthlyReal} — the $/month income cliff. */
  readonly incomeStepDownMonthlyReal: number
  /** Pass-through of {@link SurvivorConditioned.incomeBeforeStepMonthlyReal} and its after: the cliff's two ends. */
  readonly incomeBeforeStepMonthlyReal: number
  readonly incomeAfterStepMonthlyReal: number
  /** Pass-through of {@link SurvivorConditioned.spendingBasis} — the spend the survivor verdict assumes,
   *  beside the couple's (the card's "B9 starts from about $X a month of spending on your own (today: $Y
   *  together)." line; ruled 2026-10-14). Carried VERBATIM by `confidence.ts` `buildSurvivorReading`,
   *  never re-derived UI-side (insight 045).
   *
   *  PRESENT on every reading this build's engine emits — the surface always carries it. OPTIONAL in the
   *  type so a reading from any other producer renders the card WITHOUT the line rather than a $0 one
   *  (insight 044, fail to absent). No shipping path persists a SurvivorReading (traced 2026-10-14): the
   *  vault holds the {@link CurrentScenario} inputs and the {@link SavedRecommendationV3} record only — neither
   *  carries a survivor field — so every card, the aged `?vault=` plants included, renders from a fresh
   *  run of this build; the only producers without it are the dev preview fixtures that opt out. */
  readonly spendingBasis?: SurvivorSpendingBasis
}

/** The spend the survivor verdict ASSUMES, beside the couple's (the register's Tier 1 *The survivor
 *  card's "still covers you" never says what spending it assumes…*, RULED 2026-10-14, b9-toronto1).
 *  Both are the engine's OWN spend composition at YEAR 0 (the year the line's "today" names) — read off
 *  `simulate.ts` `cashTermsForYear` itself through `survivorSpendingBasis`, never a re-typed share (the
 *  "75 %" is false on an itemized household: 87.7 % on `budget`). Real $/month (annual ÷ 12), finite
 *  (DND 009 — every input is a validated finite figure).
 *
 *  NEITHER figure includes health-insurance premiums: ACA, Medicare (Part B, any Part D / Medigap / MA
 *  premium) and IRMAA are priced by the overlay ON TOP of the spend (the intake's `spendLeaveOutFor` tells the
 *  household to leave them out), so a surface quoting these must never present them as all-in.
 *
 *  When a budget window (a later start or a finite end) moves the survivor's spend INSIDE the simulated
 *  horizon, the year-0 figures are an anchor, not a steady state, so `steady` is false and the card carries
 *  no line. The gate measures the horizon, never `isRampedBudget`: a ramped line whose change falls past
 *  the horizon reads steady. No card-bearing dev seed is ramped (`dip` is, on the date route: no card). Ramped
 *  words: his, never a silent swap (the register's *The survivor card's spending-basis line is withheld on a RAMPED budget…*). */
export interface SurvivorSpendingBasis {
  /** The survivor-year spend at year 0 (one spouse gone): budgetless m + r·(S − m), m = min(M, S) (r·S
   *  with no entered M — `budgetlessSurvivorSpending`); itemized (sticky[0] + r·scalableEssentials[0]) +
   *  r·discretionary[0] (sticky never scales). Real $/month. */
  readonly survivorMonthlyReal: number
  /** The same year-0 composition with everyone alive (r = 1) — `annualSpendingReal / 12` by the budget
   *  reconciliation invariant (pinned in the tests, never assumed). Real $/month. */
  readonly coupleMonthlyReal: number
  /** True when the survivor spends `survivorMonthlyReal` in EVERY year of the horizon (each spouse in turn the
   *  one gone at year 0); the couple's track is never read (its figure is dated "today"). The card shows the line
   *  ONLY when steady: a bare year-0 figure as THE spend is the over-claim copy.ts's "to start" law forbids. */
  readonly steady: boolean
}

/** The verdict's dollar reading: the DIRECTION its clause is keyed on + the entered spend it quotes. The
 *  magnitude is never quoted — the only solved figure is the spend lane's (`spendSolve.ts`, `spendClauseFor`). */
export interface DollarAdjustment {
  /** An UNRENDERED heuristic kept beside `direction` as its evidence (and a field tests anchor non-vacuity
   *  on) — never quoted, never held; measured WRONG (the trim over-cut ~2× on `retired`, the room oversold
   *  `surplus` onto borderline). Signed $/month: − trim (−spend × the survival gap), + room (the p10 draw),
   *  0 on the line; `rethink` keeps the − proxy. Its `marginToEdge` has had no reader since phase C. */
  readonly perMonthReal: WithMargin<number>
  /** The entered spending per month (`annualSpendingReal / 12`; the `trim` heuristic's base), carried on the
   *  reading so every magnitude clause (room or trim, sized or not) quotes the spend of the SAME run as the
   *  verdict — never re-derived UI-side from the draft: the store keeps the last answer up while a re-run is
   *  in flight, and a draft-read spend beside it is the mixed-pair sin. Real dollars, unrounded. */
  readonly spendPerMonthReal: number
  /** `rethink` = already-failing (0 of 10, unfundable from the start): a figure-less, lever-agnostic
   *  verdict, never the sufficiency-implying `trim`. The fork lives in the PURE engine (`buildDollar`),
   *  so the UI clause is a key-lookup that can't re-derive it (Council 2026-06-29). */
  readonly direction: 'trim' | 'room' | 'on-the-line' | 'rethink'
}

/** Per-path tax-aware solver surfaces (U3·M6 — the strategic review's SOLVER OUTPUT
 *  CONTRACT, the P4 argmax inputs). PRESENT on a {@link Distribution} iff the run carried
 *  the tax overlay (presence-keyed — a spine run has no tax data, and zero-fill would
 *  CONTRADICT `terminalValuesReal`, so absence is the honest shape). Six parallel arrays,
 *  each length === paths, every entry a finite number (DND/009 — they cross the worker
 *  wire and will persist).
 *
 *  The `terminal*` figures are each path's state at ITS OWN horizon end — in `sampled`
 *  longevity mode that is the couple's SAMPLED last-death year (the §1014/IRD
 *  leave-more-to-heirs surface: pre-tax = IRD to heirs, taxable's embedded gain
 *  steps up, Roth passes tax-free), capped at `maxHorizonYears` (a path whose couple
 *  outlives the window reports the window end — the censored case); in `fixed-horizon`
 *  mode it is the fixed horizon end. A depleted path reports zeros.
 *
 *  These are parallel ACCOUNTING surfaces (the `totalNetPremiumReal` pattern): they never
 *  perturb the headline trajectory, and `objective ≡ headline` means the P4 objective
 *  reads THESE — never recomputes them in objective.ts (the M3 sign-inversion class). The
 *  pay-less-tax ALL-IN cost (Briggsy's 2026-10-05 ruling) is income tax + net premium +
 *  Medicare, summed per path from `lifetimeTaxPaidReal`, `lifetimeNetPremiumReal` and
 *  `lifetimeMedicareCostReal` in ONE home (`objectiveHeadline.ts`'s
 *  `lifetimeAllInCostPerPath`), and pay-less-tax RANKS on it (SOLVER_CODE_VERSION 10): its Tier-2
 *  statistic, its SE vector, its surplus grade axis and its displayed hero are that ONE per-path sum
 *  (mean: `lifetimeAllInCostMeanReal`), never income tax alone. `lifetimeTaxPaidReal` itself keeps
 *  meaning income tax — the state-tax disclosure and the oracle's income-tax pins read it as such. */
export interface TaxAwareDistribution {
  /** Σ income tax actually paid across the path's funded years (real $; federal ordinary +
   *  preferential cap-gains PLUS the priced-state flat layer for a PRICED_STATES household —
   *  one lifetime-tax lens, the state-tax unit). Accrued AFTER the depletion check — a year
   *  the portfolio could not fund counts nothing (the sibling rule). */
  readonly lifetimeTaxPaidReal: readonly number[]
  /** The taxable bucket's value at the path's horizon end (real $). */
  readonly terminalTaxableReal: readonly number[]
  /** The pre-tax bucket at the path's horizon end — the IRD-to-heirs surface (real $). */
  readonly terminalPretaxReal: readonly number[]
  /** The Roth bucket at the path's horizon end (real $). */
  readonly terminalRothReal: readonly number[]
  /** The HSA bucket at the path's horizon end (real $; 0 when the run had no HSA). */
  readonly terminalHsaReal: readonly number[]
  /** The taxable bucket's COST BASIS at the path's horizon end (real $) — with
   *  `terminalTaxableReal` it gives the embedded gain §1014 forgives at death. */
  readonly terminalTaxableBasisReal: readonly number[]
  /** Σ net ACA premium actually paid across the path's funded years (real $; enrolled − PTC,
   *  P3·U11). Accrued AFTER the depletion check (the sibling rule). 0 on a path the healthcare
   *  overlay never priced. The U11 regime-toggle preview headlines the MEDIAN of
   *  `lifetimeNetPremiumReal + lifetimeMedicareCostReal` per arm — the regime's effect
   *  concentrates in the pre-65 ACA years and may barely move the portfolio median. */
  readonly lifetimeNetPremiumReal: readonly number[]
  /** Σ Medicare cost actually paid across the path's funded years (real $; base Part B + IRMAA +
   *  the Part D / Medigap / MA extras, per enrolled person — `taxOverlay.ts:5540`; P3·U11), an
   *  addend of the pay-less-tax all-in cost. Same accrual rule as its siblings. */
  readonly lifetimeMedicareCostReal: readonly number[]
  /** The inherited IRAs' summed balance at the path's horizon end (real $; the Act 5 plan's U12) — counted
   *  at the heirs' bracket in the after-tax bequest. PRESENT iff the run carried inherited ledgers
   *  (presence-keyed: absent ⇒ the byte-identical shape). */
  readonly terminalInheritedReal?: readonly number[]
}

/** One x-grid sample of the per-year portfolio-value percentile fan (the U6/U7 confidence
 *  band's INPUT — the "living-cohort" fan). Real (today's) dollars; the five percentiles are
 *  the band edges the renderer draws (it never invents intermediate percentiles). Computed
 *  ONLY among paths whose household still EXISTS at this year — ≥1 spouse alive AND within the
 *  window. The honesty rule (decided product-side): a path that has DEPLETED but whose couple
 *  is still alive reads $0 here (the ruin floor — the single most important honest signal, so
 *  it MUST stay in the cohort); a path whose couple has BOTH died drops out (it is no longer a
 *  household to hold a portfolio — counting its death-terminal forward would overstate later-
 *  year wealth, the calm-but-wrong-optimistic direction). The fan therefore THINS at later
 *  years as couples die — {@link BandFanYear.cohortFraction} carries that so a band narrowing
 *  because few couples remain can never misread as rising certainty. */
export interface BandFanYear {
  /** Whole years from today (the household clock). 0 = today (the degenerate anchor — every
   *  path starts at `initialPortfolio`); k = the END of sim-year k−1. Monotonic increasing. */
  readonly yearsFromNow: number
  /** 10th percentile portfolio value (the low-futures edge), real $, ≥ 0. */
  readonly p10: number
  /** 25th percentile, real $, ≥ 0. */
  readonly p25: number
  /** 50th percentile (the median path), real $, ≥ 0. */
  readonly p50: number
  /** 75th percentile, real $, ≥ 0. */
  readonly p75: number
  /** 90th percentile (the high-futures edge), real $, ≥ 0. */
  readonly p90: number
  /** Fraction of ALL paths whose household still exists at this year (1 at today, monotone
   *  non-increasing). The honest "how much of the cohort backs this slice" signal — the UI
   *  de-emphasizes a thin late-year band rather than drawing false confidence. */
  readonly cohortFraction: number
}

/** The per-year living-cohort portfolio-value percentile fan — the U6/U7 band's INPUT.
 *
 *  A PARALLEL ACCOUNTING surface (the {@link TaxAwareDistribution} precedent): a pure
 *  observation of per-year portfolio state ALREADY computed inside the decumulation loop. It
 *  perturbs NO draw, path result, or golden — a fan-emitting run's `terminalValuesReal` /
 *  `survivalFraction` / `depletionYears` are byte-identical to the same run without it (the
 *  reduce-to-spine guard proves this). It is OPT-IN per call (`simulate`'s `bandFan` option):
 *  the single headline run requests it; the date-search's many candidates never do (perf +
 *  wire payload). The engine emits compact per-year percentiles — never the raw paths×years
 *  matrix — so the wire payload stays ~years×6, not paths×years. */
export interface BandFan {
  /** One entry per x-grid point, today (index 0) through the run's max horizon, in
   *  `yearsFromNow` order. */
  readonly byYear: readonly BandFanYear[]
}

/** One year of the healthcare readout series (P3·U11 — the Healthcare sheet's INPUT). All
 *  medians are computed among the year's FUNDED living paths (the household exists and the
 *  portfolio funded the year — a depleted-but-alive year pays nothing, so it is excluded from
 *  the cost medians while `cohortFraction` still counts it); the UI withdraws the series where
 *  the cohort thins, exactly like the band (insight 048's pure-gate discipline lives UI-side).
 *  The over-cliff signal is a per-year FRACTION, never a mean — a mean would smear the
 *  discontinuity out of visibility (insight 062). */
export interface HealthReadoutYear {
  /** Whole years from today — k = the END of sim-year k−1 (the {@link BandFanYear} clock). */
  readonly yearsFromNow: number
  /** Median net ACA premium paid (real $/yr; enrolled − PTC, 0 in a year no path priced). */
  readonly acaNetPremiumP50: number
  /** Median BASE Medicare cost (real $/yr; base Part B × enrolled count — income-invariant). */
  readonly medicareBaseP50: number
  /** Median IRMAA surcharge (real $/yr; the income-sensitive step on top of the base —
   *  deliberately SPLIT from the base so the readout can tell the danger-years story). */
  readonly irmaaSurchargeP50: number
  /** Median Medicare-EXTRAS cost (real $/yr; Σ over living∩enrolled of each person's own
   *  Part D / Medigap / MA premium × 12 — income-invariant, deterministic per living-set;
   *  SPLIT from the base line so "base Part B" never silently inflates). 0 when the run
   *  carries no extras vector. */
  readonly medicareExtrasP50: number
  /** Median Medicare-ENROLLED count (people) — the living ∩ enrolled set the PRICING count bills
   *  `medicareBaseP50` on (per-person onset-aware: a still-working 65+ spouse is not enrolled, a
   *  dead spouse is never billed). The health sheet's enrollment frame reads THIS, never a UI-side
   *  biological age-65 proxy (council 2026-09-13 — the proxy reproduced the one-enrollee-as-era
   *  defect on the not-yet-retired half). 0 in a year nobody is enrolled. A median over integer
   *  counts is itself an integer except at an exact 50/50 tie between paths. */
  readonly medicareEnrolledP50: number
  /** Median ACA-MAGI (real $) — the shadow-rate readout's EMPIRICAL anchor (the council's
   *  unbiased-best-estimate contract: the simulation's own median, never a modeled skeleton). */
  readonly acaMagiP50: number
  /** Median IRMAA-MAGI (real $) — the IRMAA-side anchor (distinct calculator; never reuse one). */
  readonly irmaaMagiP50: number
  /** Median Social Security benefit received (real $/yr) — the household's FULL benefit, the same
   *  converged `ssBenefitFull` component both MAGIs above read (single producer). The health sheet's
   *  conversion tile reads it to price the benefit taxation a converted dollar triggers (IRS Pub 915:
   *  in the 85 % phase one more ordinary dollar adds $0.85 of taxable benefit) — the two MAGIs alone
   *  cannot recover it, because medians do not subtract. 0 in a year nobody has claimed. */
  readonly ssBenefitP50: number
  /** Median net INVESTMENT income (real $/yr) — the figure the 3.8% surtax (IRC §1411, Form 8960 line 12) was charged
   *  on that year: the converged draw's realized gain plus a sale's taxed part plus the ongoing income's investment part,
   *  the same sum the gross-up hands `ordinaryPlusCapitalGainsTax`, read from the converged components (`realizedGain` +
   *  the context's `ongoingInvestment`), never from inputs; a new investment-income source added to the gross-up's sum is
   *  added here too, or the tile reads the surtax low. In a §7-clamped year it holds the portfolio's part alone (B's
   *  investment part and I ride the floor), so a reader of a clamped year would read it low. The
   *  health sheet's conversion tile reads it to price the surtax a converted dollar adds where the income past the line,
   *  not the investment income, is the smaller side (the surtax build's U4, KTD9). PRESENT only when the year's median is
   *  above 0 (absent ⇔ $0), so a run with no investment income carries the readout it always carried. Like every median
   *  here it is taken path by path, so it and the MAGI medians are not one path's figures (the sheet's convention). */
  readonly investmentIncomeP50?: number
  /** Median AGI (real $) — the converged components' `nonSSordinary + realizedGain + ssBenefitTaxable`, path by path (the
   *  yearly yield build's U4, KTD13). The health tiles read the anchor year's AGI here, because `irmaaMagiP50` stops being
   *  AGI once it holds tax-free interest, and medians do not subtract. PRESENT only in a year some path carried tax-free
   *  interest (otherwise `irmaaMagiP50` IS the AGI median, and the readout keeps its shape). */
  readonly agiP50?: number
  /** Median tax-free interest (real $), path by path: the typed 1099 figure the yield carries into §86's provisional
   *  income and both health incomes, never AGI (R10). PRESENT with {@link agiP50}. */
  readonly taxFreeInterestP50?: number
  /** The year's deductible costs, each part's own median path by path ({@link ItemizedYear}): with the AGI median they give
   *  the conversion tile the deduction the run took. PRESENT exactly when the run carries `OverlayParams.itemized`. */
  readonly itemizedP50?: ItemizedYear
  /** Median income tax the portfolio funds (real $/yr; federal, state and the 3.8% surtax: the overlay's `taxPaidThisYear`,
   *  which the ledger's `taxPaid` also reads). The conversion tile prices a conversion that takes the year past the
   *  marketplace line as a block: this plus {@link acaNetPremiumP50}, here and in a run without the plan's conversions in
   *  the marketplace years. */
  readonly taxPaidP50: number
  /** Median Roth conversion made that year (real $; the overlay's request clamped to the pre-tax money left after the
   *  year's required withdrawal, 0 in a year with none). The conversion tile reads whether its anchor year carries one,
   *  and how much, off this field, never off the draft's schedule (insight 132: the engine decides the clamp). */
  readonly conversionP50: number
  /** Fraction of the year's ACA-PRICED paths whose MAGI landed strictly over the 400%-FPL
   *  cliff (PTC = 0). 0 when no path priced — read it only where `acaPricedFraction > 0`. */
  readonly overCliffFraction: number
  /** Fraction of ALL paths where ACA actually priced this year (the denominator disclosure
   *  for `overCliffFraction` — same all-paths denominator family as `cohortFraction`). A year that charges only plans with no
   *  discount to get (`acaRegime.discountRulesInYear`) is 0 here, though {@link acaNetPremiumP50} is not. */
  readonly acaPricedFraction: number
  /** Fraction of ALL paths whose household still exists at this year (the {@link BandFanYear}
   *  semantics — the thin-cohort honesty gate reads this). */
  readonly cohortFraction: number
  /** PRESENT only in a year someone's Medicare starts partway through (they turn 65 in it and their birth month is in,
   *  `turning65.ts`): its premiums cover part of a year, so no reader may quote one as a yearly price, and nobody is on one
   *  kind of cover all year. */
  readonly partYear?: true
  /** PRESENT with {@link partYear}: the median months of Medicare billed that year over everyone living on it (13 for one all
   *  year and one from December), path by path. What a monthly premium or surcharge is multiplied by in that year's bill. */
  readonly medicareMonthsP50?: number
}

/** The per-year healthcare readout series (P3·U11). A PARALLEL observed surface (the
 *  {@link BandFan} precedent): opt-in per call (`simulate`'s `healthReadout` option — the
 *  single headline run requests it; the date-search's candidates never do), observed from
 *  per-year state the overlay already computes, byte-identical to an opt-out run on every
 *  joint field. PRESENT iff opted in AND the run's overlay priced healthcare
 *  (`healthcareEnabled`) — a household outside the engine's priced healthcare domain has NO
 *  honest series to show (the U11 categorical-door contract), so absence is the honest shape. */
export interface HealthReadout {
  /** One entry per sim year (yearsFromNow 1..), ending where no household survives. */
  readonly byYear: readonly HealthReadoutYear[]
  /** Fraction of ALL paths with at least one funded year priced on the marketplace whose income for the marketplace is
   *  within reach of help with copays and deductibles (`healthOverlay.withinCopayHelp`: at or under 2.5 × that year's
   *  poverty line for the people living). PRESENT ⇔ some path had a funded year priced on the marketplace; observed,
   *  never consumed. Read on a run WITHOUT the household's conversion, it says how often that help is within reach for a
   *  conversion to cost (the Action Items tray's copay sentence). */
  readonly copayHelpFraction?: number
  /** What each person pays, in the run's people order. `simulate` always emits it with the series; absent only where a
   *  caller reduces collectors that hold no person's. */
  readonly byPerson?: readonly HealthPersonReadout[]
}

/** How a person's premiums were priced in a year, as the engine decided it (never read off an age: cover at work can delay
 *  Medicare). `other`: a former employer's plan, COBRA or another plan at full price. `none`: B9 priced no premium for them
 *  that year (cover through work, or they have died).
 *  The two `…-then-medicare`: the year they turn 65, with their birth month in: `acaNet` is the months before it, the rest
 *  the months from it. */
export type PremiumCover = 'marketplace' | 'other' | 'medicare' | 'marketplace-then-medicare' | 'other-then-medicare' | 'none'
/** The year they turn 65 on both kinds: their own cover, then Medicare. */
export const endsOnMedicare = (cover: PremiumCover): cover is 'marketplace-then-medicare' | 'other-then-medicare' =>
  cover === 'marketplace-then-medicare' || cover === 'other-then-medicare'

/** One person's part of each year's full price before Medicare: on the marketplace, and on any other plan. */
export interface PersonCoverParts {
  readonly marketplace: readonly number[]
  readonly other: readonly number[]
}

/** One person's part of a year's health premiums (`healthOverlay.premiumsByPerson` makes the split). The four figures mean
 *  what the household's do: `medicare` already holds `irmaaSurcharge`. */
export interface PersonPremiums {
  readonly acaNet: number
  readonly medicare: number
  readonly irmaaSurcharge: number
  readonly medicareExtras: number
  readonly cover: PremiumCover
}

/** A person's whole premium for a year: the surcharge is inside the Medicare bill, so it is not added again. */
export const personPremiumTotal = (p: PersonPremiums): number => p.acaNet + p.medicare + p.medicareExtras

/** The age bands of a person's premiums, on their own age, in order. */
export const HEALTH_AGE_BANDS = ['before-65', '65-79', '80-on'] as const
export type HealthAgeBand = (typeof HEALTH_AGE_BANDS)[number]
export const healthAgeBand = (age: number): HealthAgeBand => (age < 65 ? 'before-65' : age < 80 ? '65-79' : '80-on')

/** A person's premiums for the year they reach `age` in, by the age band they pay them in. One band, but for the year they
 *  turn 65 on both kinds of cover: the months before Medicare are before 65, the Medicare months from 65. */
export const premiumsByAgeBand = (age: number, p: PersonPremiums): readonly { readonly id: HealthAgeBand; readonly dollars: number }[] =>
  endsOnMedicare(p.cover)
    ? [{ id: 'before-65', dollars: p.acaNet }, { id: healthAgeBand(age), dollars: p.medicare + p.medicareExtras }]
    : [{ id: healthAgeBand(age), dollars: personPremiumTotal(p) }]

/** One person's premiums across the futures. Every figure is the middle of a set of futures' own figures, so two people's
 *  need not add up to the household's. Real dollars. */
export interface HealthPersonReadout {
  /** The middle of every future's own sum over that person's paid years. */
  readonly lifetimeP50: number
  /** One entry per {@link HealthReadout.byYear} year, in step with it. */
  readonly years: readonly HealthPersonYear[]
  /** The bands that person still has ahead, in {@link HEALTH_AGE_BANDS} order; a band already behind them has no entry. */
  readonly bands: readonly HealthPersonBand[]
}

export interface HealthPersonYear {
  readonly yearsFromNow: number
  /** Their whole premium that year, the middle of the futures counted in {@link payingFraction}: a future where they have
   *  died, or the money has run out, is not in it and never counts as $0. */
  readonly premiumP50: number
  /** The share of ALL futures where they are alive that year. */
  readonly livingFraction: number
  /** The share of ALL futures where they are alive and the year was funded. */
  readonly payingFraction: number
  /** The shares of ALL futures where B9 priced their marketplace cover, or their Medicare, in a funded year. Both hold only in
   *  the year they turn 65 with their birth month in: Medicare's start is the run's, the same in every future. */
  readonly marketplaceFraction: number
  /** The share with a former employer's plan, COBRA or another plan at full price. Present only above 0. */
  readonly otherFraction?: number
  readonly medicareFraction: number
}

export interface HealthPersonBand {
  readonly band: HealthAgeBand
  /** The middle of each future's own sum over the band, among the futures in {@link reachedFraction}. */
  readonly premiumP50: number
  /** The share of ALL futures with a funded year in the band that they are alive for. */
  readonly reachedFraction: number
  /** The share of ALL futures where B9 priced any premium for them in the band. */
  readonly coveredFraction: number
}

/** The survivor-conditioned outcome (U7 e1 — the "as the survivor" reading). An OBSERVED surface,
 *  never re-simulated: each path already simulates the full couple→survivor→both-dead timeline (the
 *  survivor spending step-down + the §202 benefit are baked into the cash terms), so this READS the
 *  sampled deaths + the resolved depletion and conditions on widowhood. A PARALLEL accounting surface
 *  (the {@link BandFan} / {@link TaxAwareDistribution} precedent): a survivor-emitting run's joint
 *  `terminalValuesReal` / `survivalFraction` / `depletionYears` are byte-identical to one without it.
 *
 *  A SURVIVOR PHASE exists on a path iff one spouse outlives the other WITHIN the window — the
 *  earliest death is strictly before the latest AND falls inside `maxHorizonYears`. The survivor
 *  inherits the plan, so ANY depletion on such a path — even one that struck while BOTH were alive —
 *  is a survivor FAILURE (the equal-weight definition; blessed 2026-06-27). The fraction conditions on
 *  widowhood, so on a fragile plan it is typically ≤ the joint `survivalFraction` — the honest signal
 *  that the survivor faces more risk than the calm joint headline shows. (NOT a guaranteed inequality:
 *  paths where both die together / both outlive the window are excluded from the denominator.) */
export interface SurvivorConditioned {
  /** Paths with an observed survivor phase (one spouse outliving the other within the window) — the
   *  denominator. The "X of 10 futures where one of you is on your own" the reading conditions on. */
  readonly survivorPhasePaths: number
  /** Of those, the count whose portfolio never depleted ({@link NEVER_DEPLETED}) — the numerator. */
  readonly survivorSurvivors: number
  /** `survivorSurvivors / survivorPhasePaths` — the survivor-conditioned survival fraction (the
   *  "X of 10 as the survivor" reading). In [0, 1]; presence guarantees the denominator is > 0. */
  readonly survivalFraction: number
  /** The same share on the essentials-only pass, over the same futures. PRESENT only where the caller asked for both
   *  tracks (the date search) and the run carries a budget. */
  readonly floorSurvivalFraction?: number
  /** The median drop in monthly NON-PORTFOLIO household income at widowhood (U7 e1b), real $/month,
   *  ≥ 0. Non-portfolio income = Social Security + ongoing other income (R40, survivor-gated) + earned
   *  income — every dollar that funds spending BEFORE a portfolio withdrawal; the portfolio draw and
   *  the survivor SPENDING step-down are deliberately excluded (this is the INCOME cliff, not the net
   *  cash-need change). Observed by a COUNTERFACTUAL at each survivor-phase path's STEADY-STATE year
   *  (the later of the first-death year and both spouses' SS-claim years, held inside the survivor's
   *  living window): the household income if both were alive that year MINUS the income the survivor
   *  actually has. Anchoring at the steady-state year — NOT the raw first-death year — keeps a death
   *  that lands after retirement but before claiming (where the §202 widow benefit at 60 would
   *  front-run an as-yet-unclaimed retirement benefit and read as income RISING) from UNDERSTATING the
   *  true permanent cliff; each per-path drop is also floored at 0, so the figure is ≥ 0. Median across
   *  survivor-phase paths. PRE-TAX: it does NOT fold in the MFJ→single bracket flip. That flip's sign
   *  on the AFTER-tax cliff is household-dependent — the survivor pays a higher rate PER DOLLAR (narrower
   *  brackets, half the standard deduction, lower SS-taxation thresholds) but on LESS income, so the
   *  after-tax drop can be either shallower or deeper than this pre-tax figure. We therefore report the
   *  UNAMBIGUOUS pre-tax income cliff and let `verdictSurvivorStepDown` flag the bracket shift as a
   *  SEPARATE qualitative consequence — never an ambiguous tax delta baked into $X. The copy's $X reads this. */
  readonly incomeStepDownMonthlyReal: number
  /** The step-down's two ends (B26 of the U11 cold read), real $/month, pre-tax like the drop: the household's
   *  non-portfolio income with both alive at the median path's measurement year (the mean of the two middle paths' on an
   *  even count, paths ordered by their drop), and that less the median drop, so the two ends and
   *  {@link incomeStepDownMonthlyReal} always agree. An OBSERVATION from the same pure cash function, zero draws
   *  (`simulate.ts` `survivorIncomeStepMonthlyReal`). */
  readonly incomeBeforeStepMonthlyReal: number
  readonly incomeAfterStepMonthlyReal: number
  /** The spend the survivor fraction above ASSUMES, beside the couple's — see {@link SurvivorSpendingBasis}
   *  (ruled 2026-10-14). An OBSERVATION like the step-down: `survivorSpendingBasis` re-runs the draw-free
   *  `cashTermsForYear` at year 0 in the post-loop reduction, so it consumes ZERO draws and moves no other
   *  byte of the run (every joint field, the four fields above and the floor track stay byte-identical).
   *  REQUIRED: computed whenever the surface exists (≥ 1 survivor phase ⇒ a couple). */
  readonly spendingBasis: SurvivorSpendingBasis
}

/** The essentials-floor track's outcome (P3·U9). PRESENT on a {@link Distribution} iff the run
 *  carried a {@link SimulationParams.budget} construct. UNLIKE `bandFan`/`survivorConditioned`,
 *  this is NOT a free observation of already-computed state — it is a GENUINE second
 *  decumulation + overlay pass per path (the essentials-only spend vector on the SAME shared
 *  draws/deaths/returns), so the bandFan byte-identity-guard pattern proves nothing here; the
 *  floor's correctness guard is the degenerate-identity golden (essentials ≡ full ⇒ the two
 *  tracks agree exactly) plus its presence companions. On the overlay-free spine (every overlay
 *  OFF, as the U9 pin runs) every full-track success is an essentials-track success on the same
 *  path (essentials spend ≤ full spend per year on identical draws), so `floor.survivalFraction ≥
 *  survivalFraction` path-for-path there — the tier-ordering law U9 pins. It is NOT a law under
 *  the overlays, nor on the retired route as such: R27's 100%-FPL PTC floor can invert it (less
 *  spend → lower MAGI → no PTC), and U10's conversions — the solver's own candidates — make that
 *  reachable in principle, so the full track is no lower bound on the floor (council
 *  wf_cfa961da-13c, 2026-10-12). Unmeasured on a real household — the pre-65 ACA probe. */
export interface FloorTrack {
  /** Fraction of paths whose portfolio funded the ESSENTIALS-ONLY spend every year.
   *  Continuous in [0, 1], pre-quantization — the essentials-floor statistic: reported (the
   *  relief line, the floor date), never ranked. The solver's Tier 1 reads the FULL
   *  {@link Distribution.survivalFraction} (D1 / R21, council wf_cfa961da-13c 2026-10-12). */
  readonly survivalFraction: number
  /** Per-path depletion year AGAINST THE ESSENTIALS-ONLY SPEND (or {@link NEVER_DEPLETED}).
   *  Length === paths, paths-aligned with the full track's `depletionYears`. */
  readonly depletionYears: readonly DepletionYear[]
}

/** The raw, continuous distribution the headline rounds FROM — emitted alongside the
 *  rounded outputs so callers can re-round under their own (stateful) rules. */
export interface Distribution {
  /** Terminal real portfolio values, one per path (the full sample, not just pass/fail). */
  readonly terminalValuesReal: readonly number[]
  /** Per-path depth of failure: the absolute year index of depletion, or
   *  {@link NEVER_DEPLETED}. Length === paths. */
  readonly depletionYears: readonly DepletionYear[]
  /** Fraction of paths that survived every year against the FULL spend — the statistic the
   *  X-of-10 headline reads. Continuous in [0, 1], pre-quantization. Computed as
   *  `survivors / paths`, where a path FAILS by depleting against the full per-year spend
   *  (the flat `annualSpendingReal` scalar, or the budget's full track when a
   *  {@link SimulationParams.budget} is present). This is FULL-LIFESTYLE survival — since
   *  P3·U9 the essentials floor is its own surface ({@link Distribution.floor}), present iff
   *  a budget rode the run; in the un-itemized degenerate the two coincide. */
  readonly survivalFraction: number
  /** Per-path tax-aware solver surfaces (U3·M6). PRESENT iff the run carried the tax
   *  overlay — see {@link TaxAwareDistribution} for the presence contract. */
  readonly taxAware?: TaxAwareDistribution
  /** The per-year living-cohort portfolio-value percentile fan (U6/U7 band INPUT). PRESENT iff
   *  the caller opted in via `simulate`'s `bandFan` option — see {@link BandFan} for the
   *  presence + byte-identity contract. A parallel presentation surface; the headline never
   *  rounds from it. */
  readonly bandFan?: BandFan
  /** The per-year healthcare readout series (P3·U11). PRESENT iff the caller opted in via
   *  `simulate`'s `healthReadout` option AND the overlay priced healthcare — see
   *  {@link HealthReadout} for the presence + byte-identity contract. */
  readonly healthReadout?: HealthReadout
  /** The survivor-conditioned outcome (U7 e1). PRESENT iff the caller opted in via `simulate`'s
   *  `survivorConditioned` option AND ≥ 1 path had a survivor phase — see {@link SurvivorConditioned}
   *  for the presence + byte-identity contract. A parallel observed surface; the joint
   *  `survivalFraction` is never derived from it. */
  readonly survivorConditioned?: SurvivorConditioned
  /** The essentials-floor track (P3·U9). PRESENT iff the run carried a
   *  {@link SimulationParams.budget} — see {@link FloorTrack} for why the bandFan
   *  byte-identity pattern does NOT apply (a genuine second compute, param-driven,
   *  not caller-opt-in). */
  readonly floor?: FloorTrack
  /** A spending rule's reading (map gap 9; the reacting-spending plan's KTD6, KTD7): the rule's own pass on the run's
   *  own futures (the same draws, lifespans and tax inputs), or {@link SpendingRuleUnread} when that pass failed in any
   *  future (the entered answer above stands either way). PRESENT iff the run carried
   *  {@link SimulationParams.spendingRule}: param-driven, a genuine third pass like {@link floor}, never an
   *  observation. */
  readonly rule?: SpendingRuleReading
  /** The year-by-year table's ledger rows (workbench plan U3), present only when a named-future run
   *  asked for them (`simulate`'s `ledgerRows` option); the pass its `ledgerTrack` named (full
   *  spending by default, the essentials floor, or a spending rule's own pass, map gap 9's KTD8). A rule-track run
   *  whose rule pass could not be read carries no rows (its `rule` is unread, KTD6). */
  readonly ledgerRows?: readonly LedgerYearRow[]
  /** The table's later years, where its money runs out (`docs/plans/features/after-run-out-phase-b-build-spec.md`, KTD6
   *  to KTD8): the run-out year and every year after it, on the pass the rows record, from that pass run once more with
   *  the overlay's tail sink on (no new draw); or unread with its reason, the rows standing. PRESENT exactly where the last
   *  of {@link ledgerRows} has `ranOut` on the full or the essentials track; absent where that pass lasts, whatever the
   *  other pass did. The rule's track writes no such key: it has its own three lists, below. Observe-only: nothing in the
   *  run reads it. */
  readonly ledgerAfterRunOut?: LedgerAfterRunOut
  /** A rule-track ledger run whose RULE pass ran out of money (map gap 9, b9-106; both kinds of future since the key
   *  figure's council, 2026-12-16: the plan as entered lasts, or runs out too, sooner, later or in the same year). The
   *  rule track's rows end on the rule's run-out row, so the later years reach no row; this carries their living spending
   *  AS ENTERED, what the plan asks for, `living[i]` for year `fromT + i`, from the rule's run-out year (`fromT`, that
   *  row's own `t`) through the future's last year: each the year's own rule terms (`SpendingRuleYearTerms.living`, the
   *  figure every rule-track row's `ruleYear.livingEntered` carries; loans and the held out-of-pocket medical in neither),
   *  real dollars. Where the plan as entered runs out too it is NOT what those years paid: {@link enteredLivingPaid} is.
   *  PRESENT only beside the rule track's `ledgerRows` on such a future; absent on every other run (no rule, another
   *  track, a rule that lasts, a run-out before the rule's start year, an unread rule). Observe-only: nothing in the run
   *  reads it; Retirement Details' key figure and rule charts read it. */
  readonly enteredLivingFromRuleRunOut?: { readonly fromT: number; readonly living: readonly number[] }
  /** The year after a run-out (`docs/plans/features/after-run-out-build-spec.md`, KTD8, R11): on the same future,
   *  what the rule's own later years paid for living, `living[i]` for year `fromT + i`, from the rule's run-out year
   *  (`fromT`, the same year as {@link enteredLivingFromRuleRunOut}'s) through the future's last year, real dollars. Each
   *  is the one helper `runOutYearPaid`'s figure (`@engine/spendingRule`) from the rule pass's run-out tail and that
   *  year's rule terms: the first, the run-out year's ask less what its depletion test found unpaid (partly paid from the
   *  last savings); each later one the year's other income less its income tax, premiums, held medical
   *  and loans, at least 0 and capped at the rule's last ask. PRESENT exactly where {@link enteredLivingFromRuleRunOut}
   *  is (beside the rule track's `ledgerRows` on such a future), absent on every other run, an unread rule's included.
   *  Observe-only: nothing in the run reads it; Retirement Details draws it, and sums it beside its twin (U7). */
  readonly ruleLivingFromRunOut?: { readonly fromT: number; readonly living: readonly number[] }
  /** The key figure's council (2026-12-16): on a rule-track ledger run whose ENTERED pass ran out of money, what the plan
   *  as entered PAID for living, `living[i]` for year `fromT + i`, from the rule's start year (`fromT`) through the
   *  future's last year, real dollars, whatever the rule's own pass did. A year before that pass's run-out paid its living
   *  spending as entered (the year's rule terms); from its run-out year on, each is `runOutYearPaid`'s figure
   *  (`@engine/spendingRule`) at the plan's own ask, from the tail of the same pass run once more with the overlay's tail
   *  sink on: no new draw, and a defect there reads the RULE unread, never the entered answer. PRESENT only beside the
   *  rule track's `ledgerRows` where `depletionYears` holds a run-out at or after the rule's start year; absent where
   *  the plan as entered lasts (it paid what it asked for), and on every other run. Observe-only: nothing in the run reads
   *  it; Retirement Details' rule charts draw it and its key figure sums it. */
  readonly enteredLivingPaid?: { readonly fromT: number; readonly living: readonly number[] }
}

/** The resolved engine output. */
export interface SimulationResult {
  readonly distribution: Distribution
  readonly headline: Headline
  readonly dollar: DollarAdjustment
  /** The "as the survivor" reading (U7 e1c). PRESENT iff `distribution.survivorConditioned` is —
   *  i.e. the run opted into the survivor surface AND ≥ 1 path had a survivor phase. A PARALLEL
   *  reading (the joint headline never rounds from it). */
  readonly survivorReading?: SurvivorReading
  /** The essentials-floor verdict (P3·U9) — the joint {@link Headline}'s grammar applied to the
   *  floor track (identical quantize→band→9-cap pipeline, `already-failing` keyed to the FLOOR's
   *  own depletion signal). PRESENT iff `distribution.floor` is (i.e. the run carried a budget).
   *  A PARALLEL reading; the full-track headline never rounds from it. Engine-tagged so no UI
   *  layer ever re-derives a threshold (the U7/D2 honesty contract). */
  readonly floorReading?: Headline
  /** The spending rule's reading as a screen shows it (map gap 9; {@link SpendingRuleSummary}). PRESENT iff
   *  `distribution.rule` is (the run carried a spending rule), so a plan with no style carries no such key. A PARALLEL
   *  reading: the headline, the dollar and every other reading above stay the plan as entered. */
  readonly ruleSummary?: SpendingRuleSummary
  /** The seed this result was produced under (round-trips through U4 persistence
   *  bit-identically, so a reopened plan reproduces the identical headline). */
  readonly seed: number
}

/** Tri-state engine outcome — a thrown engine error surfaces as a defined CALM
 *  result, never a hung promise / unhandled rejection / dead worker. The worker
 *  stays alive + reusable. (`indeterminate` invalid-input is a RESOLVED result whose
 *  headline carries the `indeterminate` outcome state — distinct from `calm-error`,
 *  which is an internal failure.) */
export type EngineOutcome =
  | { readonly kind: 'resolved'; readonly result: SimulationResult }
  | { readonly kind: 'calm-error'; readonly reason: string }

// ---------------------------------------------------------------------------
// P3·U10 — the two-arm control comparison (the manual sequencing + Roth levers).
// The WIRE-CROSSING request/outcome vocabulary lives here in the leaf layer (the
// DateSearchOutcome precedent); the orchestration lives in src/engine/roth.ts.
// ---------------------------------------------------------------------------

/** Which control the two-arm comparison varies — the SOLE difference between arms
 *  (contract #2: shared CRN; the delta is signal, never luck).
 *  - `conversion`: with-arm = the candidate {@link RothConversionPlan}; without-arm =
 *    no conversions. The base drawdown policy is HELD FIXED across both arms.
 *  - `sequencing`: selected-policy arm vs the neutral `proportional` baseline arm
 *    (the tax-aware baseline's named policy). The conversion stream is HELD FIXED. */
export type TwoArmControl =
  | { readonly kind: 'conversion'; readonly plan: RothConversionPlan }
  | {
      readonly kind: 'sequencing'
      readonly policy: DrawdownPolicy
      /** REQUIRED iff `policy === 'custom'` (the persisted biconditional's wire mirror). */
      readonly order?: readonly DrawdownOrderKey[]
    }
  | {
      /** P3·U11 — the enhanced-ACA-subsidy regime what-if: with-arm = `enhanced`, without-arm
       *  = the base params VERBATIM (the current applied regime). Meaningful only when the
       *  base overlay prices healthcare (else the arms are identical — the engine returns
       *  the defined indeterminate, the R19 calm contract). */
      readonly kind: 'subsidy-regime'
      readonly enhanced: boolean
    }

/** One arm's compact reading — everything TwoFutures + the delta chrome render from,
 *  and nothing else (the per-path arrays stay worker-side; this crosses by structured
 *  clone). All fields JSON-safe (DND/009). */
export interface TwoArmReading {
  /** The arm's joint headline (the same quantize→band→9-cap pipeline as the spine). */
  readonly headline: Headline
  /** The arm's "as the survivor" reading — the DELTA's primary basis (the plan's
   *  emotional headline is the survivor's number). PRESENT iff ≥ 1 survivor phase. */
  readonly survivorReading?: SurvivorReading
  /** The arm's per-year percentile fan (the TwoFutures series input). */
  readonly bandFan?: BandFan
  /** RAW pre-quantize joint survival fraction ∈ [0,1] — the monotonicity contract's
   *  value (the clamped X-of-10 string can plateau; this must not jitter). */
  readonly survivalFraction: number
  /** RAW pre-quantize survivor-conditioned fraction — present iff the survivor surface is. */
  readonly survivorFraction?: number
  /** The LOWER-median depletion year across paths (never-depleted paths order past every
   *  real year). ABSENT when the median path never depletes — the "~N years longer"
   *  secondary is only quotable when both arms have a real median (never fabricated). */
  readonly medianDepletionYear?: number
  /** The arm's median LIFETIME healthcare cost (real $; per-path Σ net ACA premium + Σ
   *  Medicare cost, then the median — P3·U11). PRESENT iff the arm ran the tax overlay.
   *  The regime-toggle preview HEADLINES the delta of this figure — the regime's effect
   *  concentrates in the pre-65 ACA years and may barely move the portfolio median
   *  (council 2026-07-03). */
  readonly lifetimeHealthCostMedianReal?: number
}

/** The two-arm comparison outcome. `indeterminate` = an arm's INPUT was incomputable
 *  (the R19 contract — e.g. no account buckets to convert); `infeasible` = an arm's
 *  overlay computation failed mid-path (the typed M6 sentinel, never a dropped path). */
export type TwoArmOutcome =
  | {
      readonly kind: 'two-arm'
      /** The control applied (the candidate plan / the selected policy). */
      readonly with: TwoArmReading
      /** The baseline (no conversions / the `proportional` policy). */
      readonly without: TwoArmReading
      /** `with − without` on the RAW fractions, survivor-basis when BOTH arms carry the
       *  survivor surface (the plan's primary framing), else joint-basis. The tests'
       *  monotonicity contract reads THIS, never a clamped string. */
      readonly rawDelta: number
      readonly deltaBasis: 'survivor' | 'joint'
      /** `with.medianDepletionYear − without.medianDepletionYear` — positive = the
       *  with-arm's median path lasts ~N years LONGER. PRESENT iff BOTH arms have a
       *  real median depletion year (never fabricated from a never-depleting median). */
      readonly medianYearsDelta?: number
    }
  | { readonly kind: 'indeterminate'; readonly reason: string }
  | { readonly kind: 'infeasible'; readonly reason: string }

// ---------------------------------------------------------------------------
// Persisted scenario skeleton (P1·U1 minimal; U2/U3 add buckets + birth years;
// U4 wraps it in the encrypted record types). `schemaVersion` exists from v1 so a
// version-branching decode ladder is possible at all (U4 contract).
// ---------------------------------------------------------------------------

/** The plaintext scenario the user builds. v1 carries the spine inputs + the seed;
 *  later phases extend it (additively) with buckets, budgets, goal, and saved
 *  recommendation. */
export interface Scenario {
  /** Migration discriminant — read before any other field on decrypt (U4). */
  readonly schemaVersion: 1
  readonly initialPortfolio: number
  readonly annualSpendingReal: number
  readonly stockWeight: number
  /** Frozen legacy person shape (carries `socialSecurityReal`, never the live `pia`) — see
   *  {@link PersonInputsLegacy}. The live engine swap to `pia` does not retroactively reshape a
   *  persisted v1 blob. */
  readonly people: readonly PersonInputsLegacy[]
  readonly survivorSpendingRatio: number
  readonly drawdownPolicy: DrawdownPolicy
  /** The injected 32-bit seed, persisted as a first-class field so a reopened plan
   *  reproduces byte-identically (contract #1). */
  readonly seed: number
}

// ---------------------------------------------------------------------------
// schemaVersion-2 scenario shape (U2 · M6a). The v1 spine inputs + the tax-overlay
// fields: PER-PERSON account buckets + birth year, the household filing status, and
// provenance stamps. DEFINED HERE for the contract + the decode ladder — it
// is NOT the forward-written persist shape: the guided intake first-writes CurrentScenario
// at P2·U8 (see the current-shape block below), and v2 survives only as a decode-
// ladder member (`AnyScenario`), decoded as-is with no up-convert. The decode ladder
// is owned by U4. CONSUMED VIA `OverlayParams`: P2 intake maps these
// per-person fields down to the engine's `OverlayParams` — the aggregated `buckets`
// PLUS the optional per-person pre-tax split (`pretaxByPerson`, U2·M6b·B — shipped:
// present ⇒ each spouse forces its own RMD; absent ⇒ the byte-identical aggregate pool).
// ---------------------------------------------------------------------------

/** One spouse's account split + birth year (schemaVersion-2). Aligned by index to a v2
 *  scenario's `people`. `birthYear` keys the SECURE-2.0 RMD band + the age-65 deduction; in P2
 *  intake it derives from the calendar year − age (a ±1yr birth-month approximation, sufficient
 *  for the discrete thresholds). `taxableBasis` is the year-0 cost basis of `taxable` (real $);
 *  bundling it here forecloses the parallel-array transposition footgun. */
export interface PersonAccounts {
  readonly birthYear: number
  readonly taxable: number
  /** Year-0 cost basis of the taxable bucket (real $); ≤ `taxable` (the rest is unrealized gain). */
  readonly taxableBasis: number
  readonly pretax: number
  readonly roth: number
  /** This person's OWN HSA (U3 · M5; real $). Per-person because HSA ownership is individual —
   *  the 65+ Medicare-premium spend privilege keys to the OWNER's age and the 55+ catch-up lands
   *  in each spouse's own account (Pub 969 via `hsaFourthBucketRules`/`hsa2026`). Intake sums
   *  these into the aggregated `OverlayParams.buckets.hsa` + derives `hsaOwnerIndex`. Optional
   *  under the schemaVersion-2 additive bump: absent ⇒ 0. */
  readonly hsa?: number
  /** This person's per-account contribution streams (C2; the persisted mirror of the engine's
   *  `AccumulationParams.contributionsByPerson[i]`). Additive under schemaVersion-2 — absent ⇒
   *  no contributions (the decumulation-only scenario). NOT YET WRITTEN to disk: P2 intake
   *  expands the entered flat-real amounts into these streams (per-runway-year age-band
   *  ceilings) and maps them down to `OverlayParams.accumulation`. */
  readonly contributions?: PersonContributionStreams
}

// ---------------------------------------------------------------------------
// The date-search result vocabulary (C3 — the fuck-off date). Lives HERE (the leaf
// layer) because the worker wire (`engineWire.ts`) must speak it while importing only
// @shared. Three FIRST-CLASS outcomes per track (§3c) — `indeterminate` stays reserved
// for INPUT failure (a no-date is a defined ANSWER on valid input), the `OutcomeState`
// enum stays closed (never a 7th state), and every persisted field is a finite numeric
// (DND/009 — the NEVER_DEPLETED = −1 precedent; the no-offset cases simply carry no
// offset field, never an Infinity/NaN sentinel).
// ---------------------------------------------------------------------------

/** The date-search compute tier (§3c, the two-tier posture): during-entry surface-early
 *  refires run at the headline path count (`provisional` — the coarser haircut errs
 *  later/conservative, rendered under D1's provisional string class); the FINAL crowned
 *  date (+ every post-completion/override re-grade) runs at the pinned 16k (`final` —
 *  the designed-tolerance assertion scopes here). The path counts are pinned engine
 *  constants (dateSearch.ts), not caller-tunable numbers. */
export type DateSearchTier = 'provisional' | 'final'

/** One evaluated candidate offset's reading — the per-offset curve entry (surfaced on
 *  every outcome, load-bearing for the no-date answer's calm explanation). */
export interface DateOffsetReading {
  /** The candidate offset Y (whole sim-years from today; the date = today + Y). */
  readonly offsetYears: number
  /** The point-estimate survival fraction at this offset (`survivors / paths`). */
  readonly survivalFraction: number
  /** The conservative one-sided lower confidence bound (`p̂ − z·SE`), QUANTIZED to the
   *  survival grid BEFORE the bar comparison — the value the crowning rule reads (§3c:
   *  reading the lower bound is what stops a lucky-noise offset from being crowned a
   *  false-earliest date; the point estimate is always ≥ it, the disclosed margin). */
  readonly quantizedLowerBound: number
  /** `quantizedLowerBound ≥ BANDS.onTrack` — the per-offset clear/fail the rule reads. */
  readonly clears: boolean
}

/** The grade a crowned (or window-edge) date carries: the SAME quantized lower bound that
 *  crowned it (one run, one statistic, one grade — objective ≡ headline, §3c; the
 *  drill-down renders THIS, never an independent recompute) + its margin above the bar. */
export interface DateGrade {
  /** The crowned offset's quantized lower bound (the conservative grade). */
  readonly quantizedLowerBound: number
  /** The crowned offset's point-estimate survival (≥ the bound — the conservative margin,
   *  disclosed; a drill-down can only read equal-or-better, never worse). */
  readonly survivalFraction: number
  /** `quantizedLowerBound − BANDS.onTrack` (≥ 0 for a crowned date) — the lower-bound
   *  margin, the date↔confidence tradeoff made explicit (R28). */
  readonly marginAboveBar: number
}

/** One track's (floor / lifestyle) date-search outcome — the three first-class cases (§3c), and a fourth where they typed
 *  their own stop. Every track of one answer is typed, or none is.
 *  The candidate = the earliest offset whose quantized lower bound clears AND keeps clearing
 *  through the window top (equivalently: the start of the longest clearing suffix; it exists
 *  iff the top offset clears). */
export type DateTrackOutcome =
  | {
      /** The candidate exists BELOW the window top (≥ 1 later offset of keeps-holding
       *  evidence by construction). A floor candidate (`offsetYears === 0`) reads
       *  "work-optional AT today" — the one-sided window-FLOOR semantic: maximal evidence,
       *  no extra disclosure (never a claim about the past — negative offsets are never
       *  evaluated, by design). */
      readonly kind: 'confirmed-date'
      readonly offsetYears: number
      readonly grade: DateGrade
      /** Cleared-then-dipped offsets BELOW the candidate (the non-monotone-region
       *  disclosure — the ACA-cliff signature; empty when the curve is clean). */
      readonly nonMonotoneOffsets: readonly number[]
      readonly curve: readonly DateOffsetReading[]
    }
  | {
      /** The candidate IS the window top: ZERO later offsets of evidence (the keeps-holding
       *  rule is vacuous) — reported WITH the unconfirmed-tail disclosure, never silently
       *  crowned (unconfirmed-optimistic) and never folded into no-date (pessimistic-false).
       *  Carries the non-monotone disclosure TOO when earlier offsets cleared-then-dipped. */
      readonly kind: 'window-edge-unconfirmed'
      readonly offsetYears: number
      readonly grade: DateGrade
      readonly nonMonotoneOffsets: readonly number[]
      readonly curve: readonly DateOffsetReading[]
    }
  | {
      /** No candidate (the top offset fails — nothing clears, or a dip never recovers
       *  in-window): a first-class DEFINED result — "no work-optional date within the
       *  window" — never "never free," never silently the window-top offset, never a crash,
       *  never `indeterminate`. The curve carries the calm per-offset explanation. */
      readonly kind: 'no-date-in-window'
      readonly nonMonotoneOffsets: readonly number[]
      readonly curve: readonly DateOffsetReading[]
    }
  | {
      /** They typed when they stop (`DateSearchInput.typedFirstStop`), so no date was looked for: this track is read at that
       *  stop, however low its odds. It carries no `offsetYears`, no `grade` and no dip list on purpose: a reader that takes
       *  it for a date found must not compile. */
      readonly kind: 'at-typed-stop'
      /** The `curve`'s own entry at the typed stop: the count the page leads with and that year's bar are one figure. */
      readonly atStop: DateOffsetReading
      /** The outcome word for that count, off this track's own run-out years (`outcomeStateAt`, confidence.ts). Any word. */
      readonly outcomeState: OutcomeState
      readonly curve: readonly DateOffsetReading[]
    }

/** The crowned date's confidence band (D2 slice 2): the crowned candidate's per-year projection
 *  fan + the ENGINE's reading of that SAME distribution (the band's outcome-state tag). Bundled so
 *  the fan and its tag are atomically present-or-absent — a fan without its reading is
 *  unrepresentable, and the UI re-derives NEITHER (it reads the engine's authority tag, never a
 *  recomputed grade — the "UI re-derives nothing" law, bandData.ts §outcomeState). A crowned
 *  candidate is on-track-or-better by construction (its quantized lower bound cleared the bar), so
 *  `outcomeState` ∈ {`on-track`, `over-funded`} — never a fail state. At a typed stop it is the `lifestyle` track's own
 *  word, and can be any. Rides the date wire by
 *  structured clone with the rest of the outcome (the fan is compact years×6 FINITE numbers —
 *  DND/009-clean, the $0 ruin floor reads as a real 0; no transferable). */
export interface DateBand {
  readonly fan: BandFan
  readonly outcomeState: OutcomeState
  /** The crowned offset the fan was projected at — the work-stops (accumulation→decumulation)
   *  inflection year. Carried so the UI reads the band's OWN inflection rather than re-deriving it
   *  from a sibling track field (the "UI re-derives nothing" law). In v1 floor ≡ lifestyle so this
   *  equals `floor.offsetYears`; once U9 splits the tracks, a band crowned off one track still names
   *  its own offset. */
  readonly offsetYears: number
  /** WHICH TRACK ALL THREE FIELDS ABOVE RIDE (council 2026-07-30 — the FLIP).
   *
   *  ⚑ THE ONE-BRANCH LAW, and it is load-bearing: `fan`, `outcomeState` and `offsetYears` are
   *  chosen by a SINGLE track decision, and this field IS that decision, published. Writing the
   *  three as independent conditionals is the failure insight 056 names — and it has a measured
   *  worst case here: a band whose `outcomeState` keys to the full track while its `fan` keys to
   *  the floor renders an `on-track` tag over a median that flatlines to $0 (full-track terminal
   *  $0 vs floor-track $4,366,017 on the floor-dated/lifestyle-no-date shape). The honest tag
   *  would actively vouch for a ruined picture.
   *
   *  WHY IT IS PUBLISHED RATHER THAN INFERRED: the UI used to re-derive "is the band floor-crowned"
   *  from `composeDateSplit(...).kind === 'split'` (answerView.ts). That derivation is WRONG under
   *  the flip — a both-dated split is still `'split'` while its band now rides lifestyle — and the
   *  symptom is an x-axis marker reading "Essentials date" while sitting at the lifestyle year
   *  (chair-verified, S6 Card 2's family). The renderer must read the engine's authority tag, never
   *  re-derive it: the same law the `offsetYears` doc above already states.
   *
   *  `'lifestyle'` whenever the lifestyle track crowned — the band then draws the world the hero
   *  claim actually names. `'floor'` is the fallback for a household whose full-lifestyle date does
   *  not land inside the window (the `datemixed` shape), where a lifestyle band is undefined; that
   *  face owes a first-class "no full-lifestyle date in this window" tell rather than a silent
   *  essentials picture under a lifestyle headline.
   *
   *  The on-track-or-better invariant above survives on BOTH arms because the state is keyed to the
   *  same track as the fan, and a crowned reading on either track cleared the bar by construction. */
  readonly track: 'floor' | 'lifestyle'
}

/** The crowned year's own run, beside the fan it draws (the finish plan's step 6): when each future runs out, and what
 *  health care costs. Both ride the fan's one track decision (`track`, {@link DateBand}), so they never describe another
 *  spending than the picture above them. Plain arrays: the outcome crosses the worker wire, and the fit cache stores it. */
export interface DateReadings {
  readonly offsetYears: number
  readonly track: 'floor' | 'lifestyle'
  /** Per future, on `track`'s own spending, or {@link NEVER_DEPLETED}. */
  readonly depletionYears: readonly DepletionYear[]
  /** The health figures (full spending only: the readout never watches the essentials pass). PRESENT only where the run
   *  priced health care on the `lifestyle` track. */
  readonly health?: {
    readonly readout: HealthReadout
    readonly lifetimeNetPremiumReal: readonly number[]
    readonly lifetimeMedicareCostReal: readonly number[]
  }
}

/** How the survivor fares at one tested stop year (the finish plan's step 6): the share of the futures that leave one of
 *  them on their own whose money lasts, read by the SAME one-sided bound as that year's own odds, so the two counts under
 *  one ring are one statistic. `floor` is the essentials-only pass, PRESENT iff the run carries a budget. */
export interface DateSurvivor {
  readonly offsetYears: number
  /** How many futures leave one of them on their own: what each share below is read over. */
  readonly futures: number
  readonly lifestyle: DateOffsetReading
  readonly floor?: DateOffsetReading
  readonly incomeStepDownMonthlyReal: number
  readonly incomeBeforeStepMonthlyReal: number
  readonly incomeAfterStepMonthlyReal: number
  readonly spendingBasis: SurvivorSpendingBasis
}

/** The run-level date-search outcome. `input-failure` is the indeterminate-CLASS variant
 *  (the §0 grammar): an all-retired household (the offset axis is undefined — never a
 *  `Y == 0` "work-optional today" crown), an ANY-candidate `validateParams` rejection (the
 *  all-or-nothing policy: an unevaluated offset voids the "earliest" claim, so a rejecting
 *  candidate fails the RUN, naming the offending input — never drop-and-continue), or a
 *  zero-width window. `cancelled` = the cooperative mid-sweep stop (a lock / a newer
 *  request): no further candidate dispatched, nothing date-shaped rendered. */
export type DateSearchOutcome =
  | {
      readonly kind: 'dates'
      /** The essentials-floor track. In the v1 degenerate (single-total-spend) budget the two
       *  tracks are byte-identical and the dates COINCIDE (rendered as one); the P3·U9 budget
       *  split separates them. The SHAPE admits every mixed case now — {floor: date, lifestyle:
       *  no-date}, the mirrors, and floor > lifestyle (the 100%-FPL-floor signature, correct
       *  surprising-but-honest output); the mixed cases are pinned at the DECISION layer
       *  (`dateSplit.test.ts:56`/`:67`/`:77`, insight 014), the `dateinvert` seed still OWED. */
      readonly floor: DateTrackOutcome
      /** The full-budget lifestyle track (terminates independently). */
      readonly lifestyle: DateTrackOutcome
      readonly tier: DateSearchTier
      /** The window top this run evaluated (the §3c evidence anchor — a persisted result
       *  names its own window; a width change re-runs the honesty battery). */
      readonly windowTopYears: number
      readonly seed: number
      /** The crowned date's projection band (D2 slice 2) — PRESENT iff a date was crowned
       *  (`confirmed-date` / `window-edge-unconfirmed`) or a stop was typed (then at that stop, on the full budget); a
       *  `no-date-in-window` run carries none (nothing to project). The fan is `candidates[crownedOffset]`'s at THIS run's seed —
       *  CRN-identical to the fan-OFF sweep reading that crowned the date. See {@link DateBand}. */
      readonly band?: DateBand
      /** What that same run says beside its fan ({@link DateReadings}). PRESENT iff `band` is. */
      readonly atDate?: DateReadings
      /** How the one left on their own fares at each tested stop year ({@link DateSurvivor}), in offset order: the ring can
       *  read a year the crowned run never covers (a spending style's date, or the window's last year with no date). ABSENT
       *  for one person, and where no future has a survivor. */
      readonly survivorByOffset?: readonly DateSurvivor[]
      /** Map gap 9: the spending rule's date, a second reading beside the entered date ({@link DateRuleOutcome}).
       *  PRESENT iff the searched params carried {@link SimulationParams.spendingRule}; absent on every other run, so
       *  the outcome of a plan with no style is byte for byte what it was. `floor`, `lifestyle` and `band` never read it. */
      readonly rule?: DateRuleOutcome
    }
  | { readonly kind: 'input-failure'; readonly reason: string }
  | { readonly kind: 'cancelled' }

/**
 * The spending rule's date on the date route (map gap 9; the reacting-spending plan's R12, KTD6, KTD7, KTD10): every
 * date candidate carries the rule, so each candidate's one engine call yields the rule pass's survival beside the
 * entered one, and the rule's date is the stop that clears the SAME bar on the rule's curve, by the same rule
 * (`decideTrack`: the quantized one-sided lower bound, the longest clearing suffix). It is a second reading beside the
 * entered date and never replaces or feeds it: the entered date, its key, the band and the solver read only the entered
 * pass.
 *
 * `read`: `track` is the rule's curve decided, its `curve` dense on the offset axis like the entered tracks'. `facts` is
 * every candidate's own four facts, `facts[y]` offset `y`'s (the same dense axis, one per curve entry), each reduced by the
 * one reducing function from that candidate's own rule pass and its own entered run-out years, so the rule's date reads
 * its own candidate's facts, never the base run's or a neighbour's.
 *
 * `unread`: some candidate's rule pass could not be read (KTD6). An unread offset voids "earliest" on the rule's curve as
 * an unevaluated one does on the entered curve, so the whole rule date is unread, naming the first such candidate. The
 * entered date stands.
 */
export type DateRuleOutcome =
  | {
      readonly kind: 'read'
      readonly style: SpendingRule['style']
      readonly track: DateTrackOutcome
      readonly facts: readonly SpendingRuleFacts[]
    }
  | { readonly kind: 'unread'; readonly style: SpendingRule['style']; readonly reason: string }

// ---------------------------------------------------------------------------
// The working-year money picture (the pay check's KTD12 — `docs/plans/features/working-year-pay-check-build-spec.md`
// R16, U6): one engine producer, `src/engine/workingYearLedger.ts`, composed on the main thread from a built
// run that carries W, through the same functions the run's year loop calls. Never persisted and never on the
// worker wire; every field is finite (DND 009). The picture's money grain is the cent: each figure's whole
// dollars are rounded from its engine value snapped to the cent.
// ---------------------------------------------------------------------------

/** One figure of the picture: the whole dollars it shows and the engine's own unrounded value. */
export interface WorkingYearLedgerAmount {
  /** Whole dollars, ≥ 0 — the figure as shown; its group gives its sign. */
  readonly dollars: number
  /** The engine's unrounded value (real $, ≥ 0). On year 0's lines it is `Object.is` the run's own year-loop
   *  figure; on the held-back and Medicare figures it is the producer's read of the run's own functions (the
   *  path's earnings-test schedule, `medicareChargeForYear`). */
  readonly exact: number
}

/** Is a year's held-back Social Security the law's figure, or the most that year can hold back — the
 *  full-retirement-age year's stopgap until the birth month is asked (the pay check's KTD11)? */
export const WORKING_YEAR_WITHHELD_BASES = ['law', 'fraYearAtMost'] as const
export type WorkingYearWithheldBasis = (typeof WORKING_YEAR_WITHHELD_BASES)[number]

/** Why a later working year enters the picture (KTD12), in the order a year lists them. The per-person codes
 *  carry `person`; the household codes ({@link WORKING_YEAR_LEDGER_HOUSEHOLD_EVENT_CODES}) carry none; the loan codes
 *  ({@link WORKING_YEAR_LEDGER_LOAN_EVENT_CODES}) carry `loan`. */
export const WORKING_YEAR_LEDGER_EVENT_CODES = [
  /** A member files for Social Security: their own benefit starts, or a spousal benefit that starts with the
   *  filing (a spousal-only filer's own filing), or both. */
  'claim',
  /** A member's spousal benefit starts on its own, after their own filing, when the other spouse files. */
  'spousalStart',
  /** The year after a start year that held only some of its checks (a birth month is in): the first year with all twelve,
   *  of a member's own claim, or of a spousal benefit that started on its own. */
  'claimFullYear',
  'spousalFullYear',
  /** On a run of one person with a late spouse's record: the survivor benefit starts, and the first year it pays all twelve. */
  'survivorStart',
  'survivorFullYear',
  /** The earnings test holds back a different amount, releases what it held, or a credit for held-back months
   *  starts — a move no start explains. Named beside a start when the start cannot explain it: a release (some
   *  EARNER's charged excess falls — never read off the household's held-back figure, which a claim held in
   *  full can raise past it) or a credit. */
  'earningsTestStep',
  /** A member's Medicare starts (paid from savings, never in the bottom line). */
  'medicareStarts',
  /** A member turns 65: the larger standard deduction (and, inside its window, the senior bonus) lowers the tax
   *  on the outside income — named where the year before or the year itself carries federal tax on it. */
  'turns65',
  /** A member's savings deposit steps down as a catch-up window closes. */
  'catchUpStepDown',
  /** A member's pay goes up, or down, by a dated change they entered (schema version 52). */
  'payUp',
  'payDown',
  /** A member's own deposits go up, or down, by a dated change they entered (schema version 45). */
  'depositsUp',
  'depositsDown',
  /** A member moves deposits out of pre-tax, by a dated change, with no rise in the total: the year's tax goes up. */
  'depositsLessPretax',
  /** A member's pension or other income starts. */
  'incomeStarts',
  /** A member's pension or other income ends. */
  'incomeEnds',
  /** A loan's first payment falls in this year, or this year holds more of its payments than its start year did (schema version 28's loan
   *  that starts later): each lowers the year against the one before. */
  'loanStarts',
  /** A loan's payments have ended on schedule: the year after its last payment (gap 4's U12, KTD12). */
  'loanEnds',
  /** A loan is paid off early: its early payoff year, which pays what is still owed at once and no payments (gap 4's
   *  U12, KTD12). */
  'loanPaidOff',
  /** A purchase is paid for (the spending-by-year build). One that repeats every year is named in its first year of the
   *  picture alone. */
  'purchase',
  /** The household's state changes its income-tax rate (NC's enacted steps). */
  'stateRateStep',
  /** The year after the senior bonus's last year, for a household whose return carried the bonus and whose
   *  federal tax on the outside income that year is above $0 — so losing the bonus raised it. */
  'seniorBonusSunset',
  /** The first year of the law's $10,000 cap on the state and local tax a return deducts (2030), for a household that
   *  itemized more than that the year before and owes federal tax on the outside income: the smaller deduction raised it. */
  'saltCapDrop',
  /** A short year no named event can have made short — no event, or only ones that raise the bottom line or sit
   *  outside it (listed beside it) — the year before not short. */
  'erosion',
  /** The same, the year before short too: the year continues the short years before it, beside any event it
   *  names. */
  'stillShort',
] as const
export type WorkingYearLedgerEventCode = (typeof WORKING_YEAR_LEDGER_EVENT_CODES)[number]

/** The codes about the whole household, which carry no `person`. */
export const WORKING_YEAR_LEDGER_HOUSEHOLD_EVENT_CODES = [
  'earningsTestStep',
  'stateRateStep',
  'seniorBonusSunset',
  'saltCapDrop',
  'erosion',
  'stillShort',
] as const satisfies readonly WorkingYearLedgerEventCode[]
export type WorkingYearLedgerHouseholdEventCode = (typeof WORKING_YEAR_LEDGER_HOUSEHOLD_EVENT_CODES)[number]
/** The codes about one of the household's loans (gap 4's U12, KTD12), which carry `loan`: a loan is often both
 *  people's, so it fits neither a member nor the household, and its words must name it. */
export const WORKING_YEAR_LEDGER_LOAN_EVENT_CODES = ['loanStarts', 'loanEnds', 'loanPaidOff'] as const satisfies readonly WorkingYearLedgerEventCode[]
export type WorkingYearLedgerLoanEventCode = (typeof WORKING_YEAR_LEDGER_LOAN_EVENT_CODES)[number]
/** The code about one of the household's purchases, which carries `purchase`. */
export const WORKING_YEAR_LEDGER_PURCHASE_EVENT_CODES = ['purchase'] as const satisfies readonly WorkingYearLedgerEventCode[]
export type WorkingYearLedgerPurchaseEventCode = (typeof WORKING_YEAR_LEDGER_PURCHASE_EVENT_CODES)[number]
export type WorkingYearLedgerPersonEventCode = Exclude<
  WorkingYearLedgerEventCode,
  WorkingYearLedgerHouseholdEventCode | WorkingYearLedgerLoanEventCode | WorkingYearLedgerPurchaseEventCode
>

/** One reason a later working year is named: a per-person code with the member it is about (an index into
 *  `people`), a household code, or a loan code with the loan it is about — an index into the draft's `loans` list,
 *  which the engine never sees: intake builds the event from that list and owns the index (KTD12). */
export type WorkingYearLedgerEvent =
  | { readonly code: WorkingYearLedgerPersonEventCode; readonly person: number }
  | { readonly code: WorkingYearLedgerHouseholdEventCode }
  | { readonly code: WorkingYearLedgerLoanEventCode; readonly loan: number }
  /** The purchase: an index into the draft's `purchases` list, on the loan's terms. */
  | {
      readonly code: WorkingYearLedgerPurchaseEventCode
      readonly purchase: number
      /** It comes every year, so it explains the years after this one too. ABSENT for any other. */
      readonly everyYear?: true
    }

/** Why year 0's held-back Social Security does or does not raise a benefit later in the run (the
 *  earnings-test schedule's crediting rule, KTD11). More than one can hold in one year. */
export interface WorkingYearHeldBackRaise {
  /** Some held-back month is credited: it raises that benefit later, after its payee's full retirement age. */
  readonly credited: boolean
  /** Some raises nothing in the run only because its year may hold someone's full retirement age (the
   *  earner's stopgap, or the payee's own) — the law credits the months before it: gloomy, until the
   *  birth-month ask. */
  readonly untilBirthMonth: boolean
  /** Some was held from someone past full retirement age all year, whom the law credits nothing. */
  readonly pastFullRetirementAge: boolean
}

/** Year 0 of the picture: every line of the year's check (R5), grouped. Σ `comingIn` dollars − Σ `goingOut`
 *  dollars === `bottomLine`, exactly (largest remainder). */
export interface WorkingYearLedgerYear0 {
  readonly calendarYear: number
  readonly comingIn: {
    /** The living workers' gross pay. */
    readonly pay: WorkingYearLedgerAmount
    /** Social Security as PAID this year, after the earnings test (R11). */
    readonly socialSecurity: WorkingYearLedgerAmount
    /** Pensions and other ongoing income, gross. */
    readonly otherIncome: WorkingYearLedgerAmount
  }
  /** The Social Security the earnings test held back this year — named inside the Social Security line,
   *  never in the sum (R16). Its own nearest dollar. */
  readonly socialSecurityHeldBack: WorkingYearLedgerAmount
  readonly withheldBasis: WorkingYearWithheldBasis
  /** Whether what was held back raises a benefit later in the run, by reason — the Social Security line's
   *  own words. All false when nothing is held back. */
  readonly heldBackRaise: WorkingYearHeldBackRaise
  readonly goingOut: {
    /** Federal Social Security and Medicare payroll tax (R8). */
    readonly payrollTax: WorkingYearLedgerAmount
    /** The income tax the outside income carries by itself, federal and state (R6). */
    readonly taxOnOutsideIncome: WorkingYearLedgerAmount
    /** The household's own savings deposits (R7). */
    readonly ownDeposits: WorkingYearLedgerAmount
    /** W, what the household says a working year costs. */
    readonly workingYearCost: WorkingYearLedgerAmount
    /** The year's loan payments, their own line beside W (gap 4's U12, KTD8, KTD12). PRESENT only when a loan is
     *  charged in year 0, so a plan with no loans keeps this shape byte for byte. */
    readonly loanPayments?: WorkingYearLedgerAmount
    /** The year's purchases, their own line after the loans. PRESENT only when one is charged in year 0. */
    readonly purchaseCost?: WorkingYearLedgerAmount
  }
  /** The STATE slice of `goingOut.taxOnOutsideIncome` — never in the sum (that line already holds it). $0
   *  wherever the run charges no state tax on this income (no income tax, or an unpriced state); for a
   *  class-based state (PA) it is the tax on the income OTHER than pay only — PA's tax on pay is the
   *  household's to put in W. Its own nearest dollar. The tax line's label reads it, so the line never
   *  claims a state tax the run did not charge (the b9-5 Caddie re-walk). */
  readonly taxOnOutsideIncomeState: WorkingYearLedgerAmount
  /** Signed whole dollars: left over (≥ 0) or short (< 0). On the cash `c` snapped to the cent,
   *  `c < 0 ? −⌈−c⌉ : ⌊c⌋` — a draw reads at least "Short $1", a surplus rounds down, never −0. */
  readonly bottomLine: number
  /** The engine's unrounded cash (money in less money out). */
  readonly cash: number
  /** What year 0 leaves before its one-off purchases, by `bottomLine`'s rule: the figure the left-over question asks about and the
   *  most a later year credits ({@link leftOverCapOf}). A one-off car says nothing about what the years after it leave.
   *  PRESENT only when year 0 charges one. */
  readonly leftOverBeforePurchases?: number
  /** Also paid from savings — Medicare, and the own cover of the one who stopped; never netted into the sum. Each its own
   *  nearest dollar. */
  readonly alsoFromSavings: {
    /** Year 0's full price of the one who stopped's own cover before Medicare, BEFORE any marketplace discount: the run's own
     *  list (`OverlayParams.enrolledPremium`). The discount turns on the year's whole income, which this picture never
     *  solves. PRESENT only where the year charges one. */
    readonly coverBeforeMedicare?: WorkingYearLedgerAmount
    /** Part B and the income surcharge, as billed. */
    readonly medicarePremiums: WorkingYearLedgerAmount
    /** The income-surcharge slice of `medicarePremiums`. */
    readonly medicareSurcharge: WorkingYearLedgerAmount
    /** The entered Part D / Medigap / Medicare Advantage premiums. */
    readonly medicareExtras: WorkingYearLedgerAmount
  }
  /** Show the worded line "plus any income tax on what savings pays out or earns, which the answer counts": year 0
   *  funds Medicare, extras, cover before Medicare or a shortfall from savings, or a Roth conversion, a required withdrawal or an
   *  inherited IRA's withdrawal lands, a home sale's taxed part lands, or (the yearly yield build's KTD18) year 0's
   *  taxable money pays a yield. */
  readonly savingsTaxLine: boolean
}

/** Year 0's left over as the later years are held to it: before its one-off purchases, where it has any. */
export const leftOverCapOf = (year0: Pick<WorkingYearLedgerYear0, 'bottomLine' | 'leftOverBeforePurchases'>): number =>
  year0.leftOverBeforePurchases ?? year0.bottomLine

/** A later working year the picture names: one in which a discrete event moves this household's lines, or
 *  whose own bottom line is short (always named). Worded conditionally: "if you're still working in …". */
export interface WorkingYearLedgerLaterYear {
  /** Years after year 0 (1 or more). */
  readonly yearsIn: number
  readonly calendarYear: number
  /** Why it is named, in a fixed order (code, then person or loan); never empty; each code and member (or loan) at
   *  most once. */
  readonly events: readonly WorkingYearLedgerEvent[]
  /** Signed whole dollars, by year 0's rule. */
  readonly bottomLine: number
  readonly cash: number
  readonly withheldBasis: WorkingYearWithheldBasis
}

/** One working year of the picture's window, named or not: its printed bottom line and the cash it rests on, the
 *  run's own composition for that year. Nothing draws it; the typed-below line reads it (the whole-window rebuild,
 *  `docs/plans/features/typed-below-whole-window-rebuild-spec.md` KTD1), so no year is ever filled from a listed row
 *  before it — an unlisted year that drifts prints its own figure. */
export interface WorkingYearLedgerWindowYear {
  /** Years after year 0 (0 for year 0 itself). */
  readonly yearsIn: number
  readonly calendarYear: number
  /** Signed whole dollars, by year 0's rule. */
  readonly bottomLine: number
  /** The engine's unrounded cash (money in less money out). */
  readonly cash: number
}

/** The working-year money picture: year 0 in full, then every later working year that changes or runs short. */
export interface WorkingYearLedger {
  readonly year0: WorkingYearLedgerYear0
  /** In year order; at most one entry per later working year (nine on the date route's window). */
  readonly laterYears: readonly WorkingYearLedgerLaterYear[]
  /** Every working year of the window, in year order, index-aligned with the sim year (entry t is year t; entry 0
   *  carries year 0's own `bottomLine` and `cash`). Observe-only: nothing in the engine's year loop reads it. */
  readonly workingYears: readonly WorkingYearLedgerWindowYear[]
}

/** The schemaVersion-2 plaintext scenario: the v1 spine inputs + the U2 tax-overlay fields.
 *  Additive over v1 — every v1 field carries through unchanged, so the migration is a pure
 *  extension (U4). The provenance stamps make a statutory bracket change read as a deliberate
 *  vintage bump, never silent inflation drift. */
export interface ScenarioV2 {
  /** Migration discriminant — read before any other field on decrypt (U4). */
  readonly schemaVersion: 2
  readonly initialPortfolio: number
  readonly annualSpendingReal: number
  readonly stockWeight: number
  /** Frozen legacy person shape ({@link PersonInputsLegacy}) — v2 shares the v1 person; the live
   *  swap to `pia` rides only the base `PersonInputs`/`PersonInputsV3`, never the persisted v1/v2. */
  readonly people: readonly PersonInputsLegacy[]
  readonly survivorSpendingRatio: number
  readonly drawdownPolicy: DrawdownPolicy
  readonly seed: number
  // --- U2 tax-overlay additions (additive over v1) ---
  /** Per-person account buckets + birth year, aligned by index to `people`. */
  readonly accounts: readonly PersonAccounts[]
  /** Household filing status while the couple is intact (flips to single at the first death). */
  readonly filing: FilingStatus
  /** The simulation's year-0 calendar anchor (drives RMD ages + the senior-bonus 65+ count). */
  readonly startCalendarYear: number
  /** The tax-table vintage applied (e.g. `'OBBBA-2025'`) — a bracket change is a vintage bump. */
  readonly taxVintage: string
  /** The methodology app-default version stamp (which default market/assumption set was applied). */
  readonly appDefaultVersion: string
}

// ---------------------------------------------------------------------------
// The CURRENT scenario shape — the field set introduced as schemaVersion 3 (P2 · D1 —
// the account-level intake). The v2 semantics + the ENTERED truth the guided setup
// captures: per-person identity + work-status, the user's actual account list, the
// ticker-keyed manual classifications, and the household health-cost entry.
//
// ONE FIELD GENERATION, A LABEL PER BUMP. The schema-v4 bump (2026-10-31, Briggsy's OK on the
// register entry *A copy of the app built before the pay check opens a plan carrying W…*)
// relabeled this shape 4, so a copy built before it refuses a plan carrying W calmly ("saved
// by a newer version") instead of running it without the pay check. The schema-v5 bump
// (build 2's go-live, `docs/plans/features/working-year-surplus-build-spec.md` KTD6) adds ONE
// optional field, the left-over answer (`workingYearLeftOver`), and relabels the shape 5: a
// version-4 copy ignoring a "saved" answer would drop a left over the version-5 copy credits
// (§7.3's rule (a)), so it must refuse the plan. The schema-v6 bump (the workbench plan's KTD16,
// U9 — gap 2's saved shapes) adds three OPTIONAL shapes and relabels the shape 6: a stable id on
// each entered account and budget line, the kept what-ifs list (`keptWhatIfs`), and the saved
// recommendation's Roth conversion plan. A version-5 copy's account editor rebuilds an account
// without its id and its Add mints none, so one save there would strip the targets every kept
// what-if names (§7.3's rule (c)) — it must refuse the plan. The schema-v7 bump (the workbench
// plan's U13 — gap 3's saved shapes) adds three NESTED shapes and relabels the shape 7: the `inherited-ira` account kind, the account's `inherited`
// facts, and the `inherited-pace` lever kind. A version-6 copy refuses the new kind and lever kind
// as damaged, and its account editor rebuilds an account from its form, dropping the nested facts
// (§7.3's rules (a) to (c)) — it must refuse the plan. The schema-v8 bump (gap 4's U2) adds two
// NESTED optional fields on a budget line, its repeat (`everyYears`) and its own rate
// (`growthRate`), and relabels the shape 8: a version-7 copy would charge such a line every year at
// prices, answering differently (§7.3's rule (a)) — it must refuse the plan. The schema-v9 bump
// (gap 5's U1) adds one OPTIONAL top-level list, the one-time money in (`oneTimeInflows`, an
// inheritance or gift), and relabels the shape 9: a version-8 copy would run the plan without the
// money (§7.3's rule (a)). The schema-v10 bump (gap 5's U7) adds the home-sale kind to that list and
// relabels the shape 10: a version-9 copy refuses the new kind as damaged and, read as a gift, would
// count the kept money with no tax on the gain (§7.3's rules (a) and (b)) — it must refuse the plan.
// The schema-v11 bump (the one-time what-if build's U3) adds one lever KIND a kept what-if can hold,
// `one-time-inflow` (leave a one-time item out, or move its year), with its own op vocabulary, and
// relabels the shape 11: a version-10 copy refuses the new kind as damaged (§7.3's rule (b)) — it must
// refuse the plan. The schema-v12 bump (the yearly yield build's U3, KTD5) adds one NESTED optional field on a
// brokerage account, its 1099 figures (`yieldForm`), and one key in the date vintage stamp (`yieldTableAsOf`), and
// relabels the shape 12: a version-11 copy's account editor rebuilds the account without the form and drops it on
// save (§7.3's rule (c)) — it must refuse the plan. The schema-v13 bump (gap 6's U4, the fill-to-a-line plan's KTD2)
// adds the Roth plan's line arm ({@link RothConversionLinePlan}: `line`, from {@link CONVERSION_LINES}, with the window
// and no amount) in all three of the plan's homes (the plan's own `rothConversion`, the saved recommendation's, a kept
// what-if's Roth lever), and relabels the shape 13: a version-12 copy calls a Roth plan with no `annualAmountReal`
// damaged (§7.3's rule (b)) — the whole plan, or the saved recommendation it then drops — so it must refuse the plan at
// its header, and no older copy ever runs an amount in a line's place. The schema-v14 bump (gap 4's U14, KTD9) adds one
// optional top-level list, the loans (`loans`), and relabels the shape 14: a version-13 copy charges no loan payment, a
// rosier answer (§7.3's rule (a)) — it must refuse the plan. This history stops there: each later bump's reason is
// written once, as its step's older-reader judgment in `docs/architecture.md` §7.3 and on its step in
// `scenarioCodec.ts`'s VERSION LADDER header. Every version from 3 below {@link CURRENT_SCHEMA_VERSION} carries every
// field the current version requires, less the optional ones a later version added ({@link CurrentScenario}'s docblock
// names which), and never a newer one; the codec relabels each, one literal step at a time, up to the current version at
// decode, forever.
// The sub-types keep their `V3`
// names (`PersonInputsV3`, `SavedRecommendationV3`, `WorkingYearCostV3`, the `*VintageV3` stamps,
// `SCENARIO_V3_FIELDS`, the codec's `checkV3Fields`): they name this field GENERATION, which
// every version from 4 up carries; a shape a later version added is named for its version
// ({@link WorkingYearLeftOverV5}, {@link KeptWhatIfV6}, {@link InheritedIraV7}, {@link YieldFormV12}). When a future field must bump the version:
// `docs/architecture.md` §7.3.
//
// What follows is the shape's history as first written (dated, kept as written):
//
// DEFINED HERE for the single-shape rule (phase-2 contract #1e: `memoryModel`
// holds the same to-be-persisted MODEL shape, so an intake field can never be
// captured on screen yet silently dropped at Save). First WRITTEN to disk by
// P2·U8, which owns — IN the same change (the as-we-go rule) — the codec's
// `checkV3Fields` + `version === 3` branch and the v2→v3 up-convert (never built — see below). Until then
// `AnyScenario` stays v1|v2 and the codec's newer-version refuse keeps any
// stray v3 blob calm (never a mis-parse, never healthcare silently OFF).
//
// FIDELITY OVER DUPLICATION (deliberate v2→v3 shape change): v2's
// `initialPortfolio`, `stockWeight`, and per-person `accounts` aggregates are
// NOT carried as stored fields — each is now a pure DERIVATION of
// `enteredAccounts` (+ `tickerClassifications`), owned by `src/intake/intakeMap.ts`
// (portfolio = Σ valueToday; stockWeight = the household blend collapse, §5
// cash→bond; PersonAccounts = the per-person bucket fold). A stored copy beside
// its own inputs is a stale-value hazard inside an encrypted vault — the
// calm-but-wrong class. The prescribed v2→v3 up-convert (UNBUILT — U8 shipped without it;
// register: "The couple's own data") would mint synthetic entered accounts from the old
// aggregates (one per nonzero bucket per person, no ticker), so the ladder stays total.
// ---------------------------------------------------------------------------

/** Work status is ASKED, never inferred (a salary-$0 still-working person must
 *  still route date-first — D1). It is also what keeps the constructed
 *  placeholder honest: for `'retired'`, `retirementAge` is the ENTERED stop age
 *  (`≤ currentAge` is the legitimate entry — the status-conditional R19 rule);
 *  for `'working'`, `retirementAge` is the intakeMap-CONSTRUCTED placeholder
 *  (strictly > currentAge, never user-asked — the date IS the product's answer). */
export const WORK_STATUSES = ['working', 'retired'] as const
export type WorkStatus = (typeof WORK_STATUSES)[number]

/** Per-person intake identity over the spine person. `currentAge` is derived once at entry from
 *  DOB → `birthYear` against `startCalendarYear` (whole-year convention — the same ±1yr birth-month
 *  approximation `PersonAccounts.birthYear` documents); the intake sanity layer owns the
 *  `currentAge === startCalendarYear − birthYear` invariant. `birthYear` is inherited from the base
 *  {@link PersonInputs} now (it keys the SS FRA lookup + the per-person mortality cohort) — it is no
 *  longer re-declared here (single-source on the base). */
export interface PersonInputsV3 extends Omit<PersonInputs, 'retirementAge' | 'stopYearMonths' | 'laterPay' | 'paySteps'> {
  /** Their pay from a later year on (schema version 52): each change with its calendar year, in order. Absent, never an empty
   *  list, means today's pay until the main job ends; legal only while they still work. Read it through
   *  `src/shared/paySteps.ts`. */
  readonly paySteps?: readonly PayStep[]
  /** When they plan to stop working, the way they typed it (schema version 53). Legal only while they still work. Absent: B9 finds
   *  the year. Never {@link retirementAge}, which a person still working never carries: that one is a fact about the past, and this
   *  one is a plan. Read it through `src/intake/laterStop.ts`, which alone turns it into a stop. */
  readonly plannedStop?: PlannedStop
  /** How this person's pay, and their interest and dividends outside B9 (`health.workingYearInvestmentByPerson`), are
   *  shown (schema version 23, his sit-down's note 37): by the month, or absent for by the year. Display only: both
   *  figures stay the year's, and `buildPeople` never copies these. */
  readonly payPeriod?: 'month'
  readonly workInvestPeriod?: 'month'
  /** Display name for the paired two-person screens (PII — encrypted at rest, R39). */
  readonly name: string
  readonly workStatus: WorkStatus
  /** The persisted retirement age is a BICONDITIONAL of `workStatus` (council 2026-06-30, Option B —
   *  the honest model). PRESENT (the entered stop age) for a `'retired'` person; ABSENT for a
   *  `'working'` person — the swept fuck-off-date is their ANSWER, not an input, so the persisted
   *  model carries no synthetic value (storing `currentAge + 1` would be the masquerade `intakeMap`'s
   *  own comment forbids: a value `questions.tsx`'s flip-to-retired would surface as "entered"). The
   *  ENGINE's `PersonInputs.retirementAge` stays REQUIRED — `buildPeople` reconstructs the placeholder
   *  for the date run, kept PRIVATE to intakeMap, never on disk. The codec (`checkPersonV3`) enforces
   *  the biconditional at runtime (reject-on-present for working); the `?` alone can't forbid a value. */
  readonly retirementAge?: number
}

/** Account types the intake offers. The kind→bucket map is intakeMap's
 *  (`401k`/`403b`/`traditional-ira` → pretax · `roth-401k`/`roth-ira` → roth ·
 *  `brokerage` → taxable · `hsa` → hsa · `inherited-ira` → its own grouping, one engine ledger per
 *  account, never pre-tax), as is the kind→catch-up-account-kind map for the C1 ceiling checks
 *  (employer plans vs IRA vs HSA; an inherited IRA takes no deposits). `inherited-ira` joined at
 *  schema version 7 (the Act 5 plan's U13): it carries {@link EnteredAccount.inherited}. */
export const ACCOUNT_KINDS = [
  '401k',
  '403b',
  'traditional-ira',
  'roth-401k',
  'roth-ira',
  'brokerage',
  'hsa',
  'inherited-ira',
] as const
export type AccountKind = (typeof ACCOUNT_KINDS)[number]

/** One account as the user entered it (R35/R36 — user-entered values, no live
 *  lookup). The model stores the ENTERED truth; every aggregate is derived. */
export interface EnteredAccount {
  /** The account's stable id (schema version 6, the workbench plan's KTD16): what a kept what-if's
   *  deposits lever names it by. Optional — a version-5 plan relabeled to 6 is honest without one —
   *  and minted only where a draft enters without one (`draftFromScenario`, deterministic; the account
   *  editor's Add, random; both in `src/shared/stableIds.ts`), carried through every edit (the account
   *  editor rebuilds the account from its form, so it carries the id across by hand). Never read by a
   *  params builder: an id reaching the engine would move every solver fingerprint. Unique among the
   *  plan's accounts (codec-enforced). */
  readonly id?: string
  /** What the household calls this account (schema version 17; his sit-down, note 5). Optional: absent, every screen names
   *  it by its owner and kind (`enteredAccountName`). Never blank when present (codec-enforced), never read by a params
   *  builder, and left out of the balances' own clock (`balancesYearFor`): a name is not a balance. */
  readonly name?: string
  /** Index into `people` — whose account this is (drives the per-person bucket
   *  fold, HSA ownership, and the per-owner contribution streams). */
  readonly ownerIndex: number
  readonly kind: AccountKind
  /** The ONE fund or stock the whole account holds (the account drawer's "One fund or stock"). Its mix is
   *  the fund table's, else the household's answer for that ticker (`tickerClassifications`); neither is a named missing
   *  fact, never a silent default (burned/062). */
  readonly ticker?: string
  /** The account's stock/bond/cash mix, entered directly (exact %): how its mix is known when neither `ticker` nor
   *  `holdings` says it (burned/062 — never a silent default blend). */
  readonly manualBlend?: TickerClassification
  /** What the account holds, line by line (schema version 17; his sit-down, notes 2, 4 and 6): each fund or stock by its
   *  ticker and its dollars, and its cash. At least one line when present, and never beside `ticker` or `manualBlend`
   *  (codec-enforced). The run reads the MIX from them, weighted by their own dollars, and the balance from `valueToday`,
   *  which the drawer writes as their sum (docs/decisions/portfolio-holdings.md). */
  readonly holdings?: readonly HoldingV17[]
  /** Today's balance (real $). Absent only in a draft, on an account added on Savings whose balance is still owed (his
   *  sit-down's note 27): the plan's still-needed list names it and no run starts. A saved plan always holds it (the
   *  codec requires it), so a plan that still owes one reads not ready. */
  readonly valueToday?: number
  /** The day this balance was last entered (schema version 29): the LOCAL calendar day as an epoch day, `savedAt`'s unit
   *  and range ({@link SAVED_AT_EPOCH_DAY_MIN}; codec-enforced). Optional, and ABSENT means never dated: an account in a
   *  setup not saved yet, or one on a plan saved before version 29 until it opens (`draftFromScenario` reads that plan's own
   *  `savedAt`, and leaves it absent where the plan has none). A record of when, never of money: carried through every edit
   *  of the account (`buildAccount`), and never read by a params builder. */
  readonly balanceAsOf?: number
  /** Each balance a newer one replaced, or that he cleared (schema version 29), oldest first: at least one when present
   *  (codec-enforced), ABSENT when there is none. Balance Sheet's History reads it (`balanceHistory`, `src/store/balanceDates.ts`): a
   *  balance that was written over can't be asked for again. Carried through every edit, and never read by a params builder. */
  readonly pastBalances?: readonly PastBalance[]
  /** Cost basis (real $) — taxable kinds only; summed per person → `taxableBasis` (the account's own figure, never a
   *  line's: {@link HoldingV17}). */
  readonly basis?: number
  /** Flat-real annual contribution while the owner works (R31). Ceiling-checked
   *  against C1 at the current age; intakeMap applies the per-runway-year
   *  step-down when an age-band expires mid-runway. */
  readonly annualContribution?: number
  /** Flat-real annual employer match while the owner works — always a PRETAX
   *  inflow regardless of the account's own kind (R31). Employer-PLAN kinds only
   *  (401k/403b/Roth-401(k)); an HSA's employer money is {@link hsaEmployerAnnual}. */
  readonly employerMatchAnnual?: number
  /** Flat-real annual EMPLOYER contribution to an HSA while the owner works (HSA
   *  kind only). Routes to the HSA bucket like the owner's own HSA contribution —
   *  NOT the pretax employer-match channel — and counts WITH the personal
   *  contribution against the single HSA family ceiling (employer + employee share
   *  one statutory limit). */
  readonly hsaEmployerAnnual?: number
  /** How the three deposit figures above are shown (schema version 20; his sit-down's note 17): by the month, or absent
   *  for by the year. Display only: the figures stay the year's, and no params builder reads this. Present only beside a
   *  deposit (`buildAccount`), and left out of the balances' own clock (`balancesYearFor`). */
  readonly depositPeriod?: 'month'
  /** The deposits from a later year on (schema version 45): each change holds the whole figures from its year, and the three
   *  above hold until the first one. In rising order of year, no two the same, and at least one when present
   *  (codec-enforced); never on an inherited IRA, nor on an account a what-if adds. Read only through
   *  `src/shared/depositSteps.ts`. */
  readonly depositSteps?: readonly DepositStep[]
  /** Does he deduct what goes into this traditional IRA on his tax return (schema version 50)? One answer for today's deposit
   *  and every dated change. OPTIONAL, and ABSENT means he has not said: B9 reads it as deducted. Only on a
   *  `'traditional-ira'` (codec-refused on any other kind, and on an account a what-if adds). */
  readonly depositDeducted?: boolean
  /** An inherited IRA's own facts (schema version 7, the Act 5 plan's U13): PRESENT exactly when `kind` is
   *  `'inherited-ira'` (codec-enforced both ways). The account's owner (`ownerIndex`) is the HEIR. An inherited IRA
   *  carries no basis, deposit, match or HSA employer dollar (codec-refused on the kind). */
  readonly inherited?: InheritedIraV7
  /** One tax year's 1099 figures for a brokerage account (schema version 12, the yearly yield build's KTD5): the account's
   *  own yield rates (R5) in place of the estimate. PRESENT only on `kind: 'brokerage'` (codec-enforced both ways), and
   *  only complete: a blank box is never saved as $0 (AE7). Carried through every account edit, a mix or ticker edit
   *  included, and dropped only on a kind change away from brokerage (`buildAccount`); a what-if's mix lever sets it
   *  aside (it describes holdings the lever replaced). No drawer asks it until the build's U5. */
  readonly yieldForm?: YieldFormV12
}

/** What goes into an account from a calendar year on (schema version 45, {@link EnteredAccount.depositSteps}): whole figures a year
 *  in today's dollars, never an amount added to the ones before. $0 is a stop. An employer figure that is ABSENT means none
 *  from that year, never "as before"; each is legal only on the kinds that carry it today. */
export interface DepositStep {
  readonly fromYear: number
  readonly annualContribution: number
  readonly employerMatchAnnual?: number
  readonly hsaEmployerAnnual?: number
}

/** A person's pay from a calendar year on (schema version 52, {@link PersonInputsV3.paySteps}): the whole figure a year in today's
 *  dollars, never an amount added to the one before. Above $0: a year with no pay is a stop, which B9 finds. */
export interface PayStep {
  readonly fromYear: number
  readonly payReal: number
}

/** When a person plans to stop working (schema version 53, {@link PersonInputsV3.plannedStop}), one way or the other: at a whole
 *  age, on that birthday, or at the start of a month (1 to 12) of a calendar year. The month is the first one with no pay. */
export type PlannedStop = { readonly age: number } | { readonly year: number; readonly month: number }

/** One balance a newer one replaced (schema version 29, {@link EnteredAccount.pastBalances}). */
export interface PastBalance {
  /** The local day it had been entered, an epoch day as {@link EnteredAccount.balanceAsOf} is. */
  readonly asOf: number
  /** The balance as it was entered on that day, in that day's dollars. */
  readonly valueToday: number
}

/** What the homes the plan does not sell are worth ({@link CurrentScenario.homeKept}). A home with a sale in the plan is never in
 *  it: its worth is the sale's `soldForReal`. */
export interface HomeKept {
  /** Today's dollars, before any loan on it (a loan is its own record). $0 allowed: they own no such home. */
  readonly worthReal: number
  /** The local day the figure was entered, an epoch day as {@link EnteredAccount.balanceAsOf} is. */
  readonly asOf: number
}

/** An account he deleted, kept for Balance Sheet's History (schema version 32, {@link CurrentScenario.deletedAccounts}): without
 *  it, deleting an old account would lower every total before the day it left. */
export interface DeletedAccount {
  /** The name the screens showed at the delete, his own or the composed one ("your Roth IRA"): an unnamed account's name is
   *  worked out from the live list, which this account has left. Never blank (codec-enforced). */
  readonly name: string
  readonly kind: AccountKind
  /** The local day it was deleted, an epoch day as {@link EnteredAccount.balanceAsOf} is. From that day it counts $0. */
  readonly deletedOn: number
  /** Every balance it held that has a day, the last one included, at least one (codec-enforced). */
  readonly balances: readonly PastBalance[]
}

/** One kind of spending on the Past Spending page (schema version 46). It belongs to a Retirement expenses line, to the
 *  medical costs they pay themselves, or to neither. */
export interface PastCategory {
  /** What a month's amounts name it by, from 1: a new one is one more than the highest kept, so no amount ever changes hands. */
  readonly n: number
  /** The name it had at its last Save, never blank: what it goes by once its line is gone. */
  readonly name: string
  /** The {@link BudgetLineItem.id} it belongs to. An id no line has any more is legal: deleting a line never damages a plan. */
  readonly lineId?: string
  /** `health.oopMedicalAnnual`'s own category, one at most, and never beside {@link lineId}. */
  readonly medical?: true
  /** Off the list for new months. Its past stays. */
  readonly hidden?: true
}

/** What one calendar month cost (schema version 46), in the dollars they paid. */
export interface PastMonth {
  /** The calendar month, '2026-11'. */
  readonly month: string
  /** They said this is everything they spent in it. ONLY a finished month is in a total or an average. */
  readonly finished?: true
  /** A category's `n`, then whole dollars. A category that is not here has no figure for the month, which is never $0. */
  readonly spent: readonly (readonly [n: number, dollars: number])[]
}

/** What past months cost, by category (schema version 46, {@link CurrentScenario.pastSpending}). Pairs and small numbers, not
 *  ids and names: thirty years of months ride in every save. */
export interface PastSpending {
  readonly categories: readonly PastCategory[]
  readonly months: readonly PastMonth[]
}

/** An account's balance as a total counts it: one still owed (note 27) or not a finite number counts $0. Only for totals
 *  shown beside the accounts; a run never starts while a balance is owed (`missingRequiredFacts`). */
export const countedBalance = (a: Pick<EnteredAccount, 'valueToday'>): number =>
  a.valueToday !== undefined && Number.isFinite(a.valueToday) ? a.valueToday : 0

/** Whether an account still owes its balance (note 27). It counts $0 above, so no page may read a $0 total as "holds
 *  nothing" while one does. */
export const owesBalance = (a: Pick<EnteredAccount, 'valueToday'>): boolean => a.valueToday === undefined

/** One line of what an account holds (schema version 17; a fund's own cost basis, 18). A fund or a stock is its ticker, read as `EnteredAccount.ticker`
 *  is: the fund table, else the household's answer for that ticker (a single stock is saved there as the `simple` choice
 *  `stocks`). Cash is all cash. `valueToday` is the line's dollars, a weight for the mix only. */
export type HoldingV17 =
  | {
      readonly kind: 'fund'
      readonly ticker: string
      readonly valueToday: number
      /** The line's own cost basis (schema version 18), on a brokerage account alone. Absent: not said yet. The engine
       *  reads the account's `basis`, which is the lines' sum plus the cash once every line has its own, and the total
       *  the household typed until then (`accountBasisOf`, accountFields.ts). */
      readonly basis?: number
    }
  | { readonly kind: 'cash'; readonly valueToday: number }

/**
 * One tax year's 1099 figures for a brokerage account (schema version 12; the yearly yield build's R5 and KTD5): the tax
 * year and seven NOMINAL dollar figures of that tax year, as the forms print them. The account's yield rates are each
 * figure over the same year's December 31 balance (`formRates`, `src/intake/taxableYield.ts`). Every dollar is finite
 * and at least $0, box 1b never above box 1a, and the balance above $0 (codec-enforced).
 */
/** The least December 31 balance a 1099 form may carry: every rate divides by it, and a balance of a cent's fraction
 *  makes an Infinity rate the engine refuses on every run (U3's review). ONE home: the codec refuses below it, and the
 *  account drawer's Save refuses below it in words that quote it (the yearly yield build's U5). */
export const YIELD_FORM_MIN_DECEMBER_BALANCE = 1

export interface YieldFormV12 {
  /** The tax year the forms are for (an integer; no ceiling at the plan's build year: a plan keeps its build year as it
   *  ages, so a newer form is still a good one). */
  readonly taxYear: number
  /** 1099-DIV box 1a, total ordinary dividends. */
  readonly ordinaryDividends: number
  /** 1099-DIV box 1b, qualified dividends (part of box 1a). */
  readonly qualifiedDividends: number
  /** 1099-DIV box 2a, total capital-gain distributions. */
  readonly capitalGainDistributions: number
  /** 1099-INT box 1, interest income (it leaves out box 3's). */
  readonly interest: number
  /** 1099-INT box 3, interest on U.S. savings bonds and Treasury obligations. */
  readonly treasuryInterest: number
  /** Tax-free interest: 1099-INT box 8 plus 1099-DIV box 12, one figure. */
  readonly taxFreeInterest: number
  /** The account's balance on December 31 of the tax year: the denominator of every rate. */
  readonly decemberBalance: number
}

/**
 * The saved facts of one inherited traditional IRA (schema version 7; the Act 5 plan's U13, KTD17, KTD21 and KTD25).
 * Version 1's one case: a non-spouse heir who is not an eligible beneficiary, of an owner who died in 2020 or later.
 * Intake asks every fact and guesses none; each optional field is present exactly where the rule asks it, and a case
 * version 1 does not model is refused at intake and never saved, so the refusal-only answers (a Roth, a spouse, money
 * still in the owner's job's plan, a successor beneficiary, an eligible beneficiary, a missed minimum, a shared
 * account) are not stored: a saved account is a served one. `intakeMap`'s inherited-IRA rules (`inheritedIra.ts`)
 * re-check the stored facts against the household's later edits.
 */
export interface InheritedIraV7 {
  /** The dead owner's birth year. */
  readonly ownerBirthYear: number
  /** Born January to June: present only where the law draws its line by date (an owner born in 1948 or 1949, where the
   *  half moves the required beginning date across the death). */
  readonly ownerBornFirstHalf?: boolean
  /** The dead owner's death year (2020 or later). */
  readonly ownerDeathYear: number
  /** Did the owner die before April 1? Present only when the death fell in the required-beginning year. */
  readonly ownerDiedBeforeApril1?: boolean
  /** Present only when the owner's and the heir's birth years are exactly ten apart: the household's answer, by the
   *  two birthdays, that the heir is MORE than ten years younger (IRC 401(a)(9)(E)(ii)(III)). Only `true` is ever
   *  stored: an heir not more than ten years younger is an eligible beneficiary, refused (KTD17). */
  readonly heirMoreThanTenYearsYounger?: true
  /** The calendar year the asked figures belong to (KTD25): the year the account was entered. */
  readonly askedYear: number
  /** That year's figure, by the shape the rule asks for it (KTD25). */
  readonly askedFigure: InheritedAskedFigureV7
  /** What has already come out in `askedYear` (income in that year). */
  readonly takenInAskedYear: number
  /** The owner's own death-year minimum left on December 31 of the death year, the custodian's figure (54.4974-1(g)(3)):
   *  present only when the owner died the year before `askedYear` on or after the required beginning date. A fixed
   *  figure, so `takenInAskedYear` (which may hold a make-up of it) counts against it and the year's own minimum together. */
  readonly deathYearUntaken?: number
  /** The custodian's withdrawal for each calendar year of the plan before `askedYear` (`startCalendarYear` to
   *  `askedYear − 1`, ascending), empty when the account was entered in the plan's first year. */
  readonly earlierWithdrawals: readonly InheritedEarlierWithdrawal[]
  /** Who gets it if the heir dies first: required for a couple, absent for one person. */
  readonly leftTo?: InheritedLeftTo
  /** The plan's pace (KTD21). Required: intake writes "only what the law requires" at Add. */
  readonly pace: InheritedPace
}

/** The asked year's figure (KTD25), by what the rule asks. */
export type InheritedAskedFigureV7 =
  /** The rule asks no figure this year: no yearly minimum is owed (the owner died before the required beginning date,
   *  in a year before the last), or it is the ten-year end, when everything left comes out. */
  | { readonly kind: 'not-asked' }
  /** The custodian's figure for the year, with last December 31's balance, the cross-check (KTD25). */
  | { readonly kind: 'custodian'; readonly figure: number; readonly decemberBalance: number }
  /** The household could not give the custodian's figure: it is computed from last December 31's balance and labeled
   *  as computed (the household said the account was not shared with another beneficiary). */
  | { readonly kind: 'computed'; readonly decemberBalance: number }
  /** The owner died in the asked year on or after the required beginning date: the owner's own death-year amount still
   *  to come out now (the custodian's live figure, already net of `takenInAskedYear`) is the year's one figure (never
   *  added twice). */
  | { readonly kind: 'death-year'; readonly untaken: number }
/** The asked-figure kinds, the codec's membership vocabulary. */
export const INHERITED_ASKED_FIGURE_KINDS = ['not-asked', 'custodian', 'computed', 'death-year'] as const satisfies readonly InheritedAskedFigureV7['kind'][]
type _AskedFigureKindsCover = InheritedAskedFigureV7['kind'] extends (typeof INHERITED_ASKED_FIGURE_KINDS)[number] ? true : never
const _askedFigureKindsCovered: _AskedFigureKindsCover = true
void _askedFigureKindsCovered

/** The manual ticker classification (R37 fallback): the calm 3-choice answer, or
 *  the advanced exact-% split (intake enforces sum-to-100). Keyed by ticker in
 *  `CurrentScenario.tickerClassifications` — answered once, reused across accounts
 *  WITHIN the flow, persisted only at Save inside the encrypted record (R39). */
export const TICKER_CLASSIFICATION_CHOICES = ['stocks', 'bonds', 'cash'] as const
export type TickerClassificationChoice = (typeof TICKER_CLASSIFICATION_CHOICES)[number]
export type TickerClassification =
  | { readonly kind: 'simple'; readonly choice: TickerClassificationChoice }
  | {
      readonly kind: 'exact'
      readonly stockPct: number
      readonly bondPct: number
      readonly cashPct: number
    }

/** Household health-cost entry (D1 §3b). The compact ENTERED form — the per-age
 *  escalation (federal age curve, per-member split, staggered Medicare exit) and
 *  the per-sim-year flattening are intakeMap's derivation, never stored.
 *  Premiums are $/month as quoted (healthcare.gov / KFF artifacts are monthly);
 *  intakeMap owns the ×12. `oopMedicalAnnual` neither age-escalates nor stops at
 *  65 (B1 cap-only semantics). */
export interface HealthIntakeV3 {
  /** The plan-you'd-pick marketplace premium, today's quote ($/mo), for everyone under 65 who will be on the marketplace
   *  (`preMedicareCoverByPerson`). REQUIRED while anyone will be (absent coverage is the optimistic direction — the
   *  cardinal sin). */
  readonly enrolledPremiumMonthlyToday?: number
  /** The SLCSP benchmark, today's quote ($/mo). Same requiredness as enrolled. */
  readonly slcspMonthlyToday?: number
  /** Where B9 takes the two prices above from (schema version 21; his sit-down's note 26): a county's five-digit FIPS code
   *  on the government's price list, or a state's two letters for its average. Absent: the household types both. Beside it,
   *  a price that is absent is B9's own, worked out each time it is read and never stored; a price that is present was
   *  typed, and wins. Read both through `marketplaceFigures` (`src/intake/marketplaceFigures.ts`), never raw. */
  readonly marketplaceArea?: string
  /** The calendar year the typed prices above are for (schema version 29). Written where a plan holding a typed price
   *  moves to a later year (`asOfYear`, `src/store/setupDraft.ts`), and by the health drawer at the plan's OWN year, a mark: those
   *  prices were asked for whoever turns 65 in it too (`marketplaceFigures.asks65`). ABSENT everywhere else: a typed price is for
   *  the plan's own first year, for everyone still under 65 at the end of it. Before that year, `marketplaceFigures` works out the
   *  plan's year from it at every read, so the price he typed is not written over; a marked price alone loses the part of whoever
   *  turned 65 as the plan leaves its year (`withoutTurned65`). Any other new price drops it (`writeHealthQuote`). Since schema version 39 it
   *  dates every typed health price, a plan's off the marketplace too ({@link PreMedicareCoverV39}, `otherCoverPrice`). */
  readonly marketplaceQuoteYear?: number
  /** Out-of-pocket medical ($/yr) — OPTIONAL in this shape, and OWED by intake once there is spending
   *  (`medicalOwed`, `missingRequiredFacts`): under a budget since 2026-12-10, because the compile adds it on top of the
   *  lines, and beside one figure since 2026-12-22, because a blank leaves out how fast it rises. A typed $0 is an answer. It sizes the HSA qualified-spend cap
   *  (`overlay.oopMedical`), and it is held whole in a couple's survivor years on BOTH
   *  spend arms: a budget injects it into the sticky floor (`compileBudget`, U9a), and a
   *  BUDGETLESS run carries it as `SimulationParams.survivorOopMedicalReal` (the 2026-10-08
   *  disclosed conservative lean). So a blank is NOT one-directional — the former
   *  "pessimistic-safe" reading held only while the cap was its one job: a blank disables
   *  the cap (for an HSA household the most pessimistic reading, measured) AND the survivor
   *  lean (for a budgetless couple without an HSA, the less cautious reading). Its question
   *  copy must carry the containment contrast (with NO budget, OOP already lives INSIDE the spend
   *  figure) and say what a blank means (the council's B3 — `copy.ts` `oopHint`, the no-budget hint). */
  readonly oopMedicalAnnual?: number
  /** The `t < lookback` prior-year ACTUAL MAGIs (Y-invariant — pre-sim tax
   *  returns no candidate can move). Collected only when a member is at/near 65. */
  readonly irmaaMagiSeed?: readonly number[]
  /** Per-person working-year INVESTMENT income (interest/dividends/cap-gains/K-1) ON TOP of the
   *  entered salary, aligned by index to `people` — the genuinely-new half of the working-year
   *  IRMAA-MAGI (C3 → Option B, simplified 2026-06-30). The PAY half is NOT re-collected:
   *  `intakeMap.buildDateInput` derives the engine's per-person override as
   *  `earnedIncomeReal + investment` (the salary already funds the bridge — re-asking it was
   *  redundant + confusing, and the engine cannot model a time-varying salary anyway). This
   *  investment income is on the R40 OUT-list and reaches the engine ONLY through this field — the
   *  IRMAA override AND, since the working-year tax floor (2026-10-20, KTD11), the clamped working
   *  year's income tax, where it is priced at the costliest of three readings (excluded / ordinary /
   *  preferential; `buildDateInput` passes the raw vector through) — so omitting it under-states
   *  Medicare cost and the working-year tax = the cardinal sin — hence it's a first-class required
   *  input (an explicit 0, never a silent skip). EXCLUDES the separately-modeled R40 streams
   *  (pension/rental/annuity/alimony) — those ride `ongoingTaxableIrmaaOnly` in every year, so
   *  entering one here double-counts (KTD-9). A retired member's slot is 0. (A bonus/RSU spike
   *  above the steady salary is a DISCLOSED simplification — the override uses the steady figure;
   *  conservative-or-disclose, R40.) */
  readonly workingYearInvestmentByPerson?: readonly number[]
  /** Does the plan at work of the one still working also cover the one who has stopped and is under 65, for as long as that
   *  work goes on? Asked of the households {@link anyRetiredPre65WhileAnotherWorks} selects, and never defaulted: absent is a
   *  missing fact there. Yes: B9 adds no premium for them until the last cover at work ends. No: they have cover of their
   *  own, and B9 charges their own part of the price in the working years too (`healthcareStreams.composeCover`). Until
   *  2026-12-24 a No was refused. An optional field since schema version 3, with no step of its own. */
  readonly employerPlanCoversRetiredMember?: boolean
  /** Schema version 39: the cover each person has before Medicare once cover at work ends, by person. Absent, or a missing
   *  entry: the marketplace. Written only while somebody is on another kind (`steps.writePreMedicareCover`). */
  readonly preMedicareCoverByPerson?: readonly PreMedicareCoverV39[]
  /** Schema version 39: could the one who stopped join the plan at work of the one still working? Yes: no marketplace discount
   *  for them while that work goes on (26 U.S.C. §36B(c)(2), 26 CFR §1.36B-2(c)(3)). Absent: owed where it is asked. */
  readonly couldJoinPlanAtWork?: boolean
  /** Schema version 39: the interest and dividends of the one who stopped, a year, from money outside the entered accounts. It
   *  counts in the discount's income while the other works. Absent: owed where it is asked; 0 is an answer. */
  readonly stoppedInvestmentIncome?: number
}

/** The kinds of cover before Medicare (schema version 39). `cobra` is the old job's plan for 18 months, then the marketplace.
 *  `former-employer` and `full-price` both start from the price typed, with no discount. `full-price` is sold to one person or
 *  family, so it also rises with age (`marketplaceFigures.otherPlanAgeStep`). */
export const PRE_MEDICARE_COVER_KINDS = ['marketplace', 'former-employer', 'cobra', 'full-price'] as const
export type PreMedicareCoverKind = (typeof PRE_MEDICARE_COVER_KINDS)[number]
export interface PreMedicareCoverV39 {
  readonly kind: PreMedicareCoverKind
  /** That person's own plan's price, $ a month, for the plan's own first year or for `marketplaceQuoteYear` where that is
   *  there: read it through `otherCoverPrice`. 0 is an answer. Never on `marketplace`; absent on another kind: owed. */
  readonly premiumMonthlyToday?: number
}

/** The display unit the household spend figure was ANSWERED in. An explicit
 *  user answer (the ambiguous-magnitude force-confirm makes it one — R19), so
 *  it persists per the single-shape fidelity rule; `annualSpendingReal` stays
 *  the canonical engine quantity (annual = entered ×12 when monthly — a unit
 *  preference beside its value, not a second source). */
export const SPEND_ENTRY_PERIODS = ['month', 'year'] as const
export type SpendEntryPeriod = (typeof SPEND_ENTRY_PERIODS)[number]

// ---------------------------------------------------------------------------
// Other income in retirement (R40) — the persisted per-person stream entity. A
// generic ongoing non-earned stream (pension/rental/alimony/annuity/other) that keeps
// paying after work stops. The `type` label SEEDS intake defaults only; the engine
// consumes the COMPILED `PersonIncomeStream` leaf (above), never this entity (KTD-3 —
// the compiled leaf is never persisted, fidelity-over-duplication). Tax treatment is a
// discriminated union keyed on `type` (KTD-6, mirroring `TickerClassification`) so the
// contradictions "a pension carries an annuity exclusion" / "alimony carries a direct
// taxable fraction" are UNREPRESENTABLE in authored code; `compileIncomeStreams` derives
// the effective taxable fraction. At restore the union is erased (`JSON.parse + as`), so
// U8's `checkIncomeStreamV3` re-validates the full arm. Decisions: docs/decisions/
// other-income-r40.md. Requirements: product §7 (R40.1–R40.10).
// ---------------------------------------------------------------------------

export const INCOME_TYPES = ['pension', 'rental', 'alimony', 'annuity', 'other'] as const
export type IncomeType = (typeof INCOME_TYPES)[number]

/** COLA handling for a stream's gross (R40.2 · KTD-2). `real-flat` ⇒ the real value holds (zero
 *  variance — a DETERMINISTIC floor in the confidence band, the U6/D2 render flag); `nominal-flat` ⇒
 *  deflated by inflation only (erodes in real terms); `fixed-pct` ⇒ grows at `colaPct` nominal then
 *  deflated (`colaPct` REQUIRED-and-finite). */
export const COLA_MODES = ['real-flat', 'nominal-flat', 'fixed-pct'] as const
export type ColaMode = (typeof COLA_MODES)[number]

/** The per-`type` tax-treatment arm (KTD-6 — the discriminated union). `compileIncomeStreams` reads it
 *  to the effective taxable fraction: pension/rental/other ⇒ `taxableFraction` (default 1, the
 *  conservative fully-taxable; an entered `< 1` is the DISCLOSED-optimistic basis-recovery opt-in);
 *  alimony ⇒ DERIVED from the agreement date (post-2018 ⇒ 0, not taxable & MAGI-invisible; pre-2019 ⇒ 1;
 *  a pre-2019 instrument expressly modified to adopt the post-2018 rules ⇒ 0); annuity ⇒ qualified ⇒ 1,
 *  non-qualified ⇒ `1 − exclusionFraction`. No redundant derived fraction is persisted (KTD-6). */
export type IncomeTaxTreatment =
  | { readonly type: 'pension'; readonly taxableFraction?: number }
  | { readonly type: 'rental'; readonly taxableFraction?: number }
  | { readonly type: 'other'; readonly taxableFraction?: number }
  | {
      readonly type: 'alimony'
      /** The instrument was EXECUTED after 2018-12-31 (TCJA ⇒ not taxable to the recipient, MAGI-
       *  invisible). The highest-leverage field in the feature — NEVER defaulted (intake asks it). */
      readonly executedAfter2018: boolean
      /** A pre-2019 instrument EXPRESSLY modified after 2018 to adopt the post-2018 tax rules ⇒ also
       *  not taxable. Consulted only when `executedAfter2018 === false`; intake default is no. */
      readonly modifiedAdoptsPost2018Rules?: boolean
    }
  | { readonly type: 'annuity'; readonly qualified: true }
  | {
      readonly type: 'annuity'
      readonly qualified: false
      /** The exclusion ratio (basis / expected return) — the TAX-FREE fraction; effective taxable =
       *  `1 − exclusionFraction`. v1 holds it CONSTANT (the exclusion never exhausts) — disclosed-
       *  optimistic, understates late-life MAGI (the KTD OUT-list). ∈ [0,1], gated entity-side. */
      readonly exclusionFraction: number
    }

/** One persisted other-income stream (R40 · KTD-3, on `CurrentScenario.incomeStreams`) — the common fields +
 *  the `type`-keyed tax-treatment union. Entity scalars (`survivorPct` / `taxableFraction` /
 *  `exclusionFraction` ∈ [0,1]) are range-gated ENTITY-side (intake sanity + U8's codec): they are
 *  multiplied away at compile, so the engine never sees them to range-check (KTD-4). */
export type IncomeStream = {
  /** The stream's stable id (schema version 24): what a what-if's new-income lever names the stream it adds by, so the
   *  same stream is never added twice. Optional: an income entered on the Income page carries none. Never blank when
   *  present, unique among the plan's streams (codec-enforced), and never read by a params builder. */
  readonly id?: string
  /** Whose stream this is — the `people` index (0 = owner, 1 = spouse). Its OWNER's sampled death gates
   *  the SURVIVOR variant, independently per person (KTD-7). */
  readonly ownerIndex: 0 | 1
  /** Gross real $/yr at SIM-YEAR 0 — the anchor (KTD-8b: an already-receiving stream reads exactly this
   *  at t=0). A not-yet-started stream is anchored here too: its value WHEN it begins is this evolved by
   *  COLA/deflation to the start offset (the exponent is the ABSOLUTE sim-year, never re-anchored at the
   *  start) — so a future nominal stream reads conservatively LOWER than `annualRealToday` at its start. */
  readonly annualRealToday: number
  /** The OWNER's age the stream STARTS paying. `≤ currentAge` ⇒ already-receiving, clamped to t=0
   *  (KTD-8b), never rejected. */
  readonly startAge: number
  /** The OWNER's age the stream STOPS (its last paying year). ABSENT ≡ lifetime (DND-009 — never an
   *  `Infinity` / `NaN` / numeric-magic sentinel; `JSON.stringify` silently nulls those). */
  readonly endAge?: number
  readonly colaMode: ColaMode
  /** The fixed NOMINAL growth rate, REQUIRED-and-finite when `colaMode === 'fixed-pct'` (absent/null is
   *  corruption — never coerced to 0, the optimistic-erosion direction; U8's codec enforces). */
  readonly colaPct?: number
  /** The fraction of the stream the SURVIVOR keeps once the owner dies (∈ [0,1]; KTD-7 RECEIPTS figure,
   *  distinct from the household `survivorSpendingRatio` NEEDS figure — they compose at seam 1). No-safe-
   *  default for any continuing stream (R40.7); alimony is 0 by law (§71(b)(1)(D)). */
  readonly survivorPct: number
  /** What the household calls it (schema version 23, his sit-down's note 37), so two pensions read apart. Never blank;
   *  ABSENT = named by its owner and kind. */
  readonly name?: string
  /** How `annualRealToday` is shown (schema version 23): by the month, or absent for by the year. Display only: the
   *  figure stays the year's, and no params builder reads this. */
  readonly amountPeriod?: 'month'
} & IncomeTaxTreatment

/** The kinds of one-time money in (gap 5's plan, KTD10), a list as {@link INCOME_TYPES} is. Version 9 holds the
 *  inheritance or gift (`'gift'`); the home sale (`'homeSale'`) joins at version 10, with the home-sale half (the
 *  plan's U7). Each kind is one member of the {@link OneTimeInflow} union, held equal to this list by the check below
 *  the union. */
export const ONE_TIME_INFLOW_KINDS = ['gift', 'homeSale'] as const
export type OneTimeInflowKind = (typeof ONE_TIME_INFLOW_KINDS)[number]

/** What every piece of one-time money in carries, whatever its kind. */
interface OneTimeInflowCommon {
  /** Stable id, unique among the plan's items (a drawer edits an item by it). */
  readonly id: string
  /** The household's own name for it ("Mom's estate", "Selling the house"). */
  readonly name: string
  /** The CALENDAR year the money arrives (KTD1: the engine turns it into a sim year as `year − startCalendarYear`;
   *  never a year counted from the work stop, which would move the money with every stop the date search tries). */
  readonly year: number
  /** The money that joins the taxable account at the end of {@link year}, in today's dollars. A gift's is what is
   *  received; a home sale's is what is kept to invest (each member says its own bounds). */
  readonly amountReal: number
}

/** An inheritance or gift (schema version 9; gap 5's plan, KTD10 and KTD12): no tax on it (R7). */
export interface OneTimeGift extends OneTimeInflowCommon {
  readonly kind: 'gift'
  /** The money received, in today's dollars: the cash or investments after any estate or inheritance tax, or a gift
   *  of cash (R3). Above $0. */
  readonly amountReal: number
  /** On a couple's plan only, for an item that is ONE person's: that person, an index into `people` (KTD12). Absent
   *  when the item is both people's, and always on a one-person plan. Present exactly when {@link leftTo} is. */
  readonly heirIndex?: number
  /** Whether the item still comes to the other person when {@link heirIndex} has died first (gap 3's vocabulary):
   *  `'other-member'` it does, `'someone-else'` it doesn't, and the year loop then counts it only while the heir is
   *  living in its year. Present exactly when `heirIndex` is. */
  readonly leftTo?: InheritedLeftTo
}

/** A home sale (schema version 10; gap 5's plan, R4, R17 and KTD10). A home is the household's, so it names no heir.
 *  Its gain (the sale amount in the sale year less what was paid) is taxed above the main-home exclusion (R8, R9).
 *  A sale whose answer to "ever rented out or depreciated" is yes is refused in words at entry (R4), never saved. */
export interface OneTimeHomeSale extends OneTimeInflowCommon {
  readonly kind: 'homeSale'
  /** What the household keeps to invest after paying off any loan on the home and buying the next one, before any
   *  income tax on the sale, in today's dollars (R4): $0 allowed, at most {@link soldForReal}, and $0 when
   *  {@link closed} (that money is in the balances already). */
  readonly amountReal: number
  /** What the home would sell for today after agent fees and closing costs, in TODAY's dollars (R4; a home keeps pace
   *  with prices until it is sold, the plan's assumption). Above $0. */
  readonly soldForReal: number
  /** What was paid for the home, plus the closing costs paid when buying it and any improvements, less any home energy
   *  tax credit claimed on the home or its improvements, less any insurance money for damage (or casualty loss deducted)
   *  not spent on repairs, and less any gain rolled into it from a home sold before May 1997 (R4 as amended by U10's
   *  review, wf_efe2d165-3c0: the basis the law reads), in the FIXED dollars it was paid in: never today's dollars, so the
   *  engine deflates it to the sale year beside the exclusion (KTD4). $0 allowed. */
  readonly paidDollars: number
  /** The household's answer: lived in as the main home by everyone in the household, and owned by at least one of them,
   *  for at least 2 of the 5 years before the sale (§121(b)(2)(A)'s joint test), with no gain on another main home left
   *  out of tax in the 2 years before it (R4; §121(b)(3), the drawer's `homeSaleMainHomeHelp`). Intake reads it, with the
   *  list's other sales, into whether the sale's gain can be left out (KTD6). */
  readonly mainHome: boolean
  /** Written, as the literal `true`, only when the sale had closed by the year the balances were saved (R17); then
   *  {@link amountReal} is 0 and its tax still counts. ABSENT means not closed: never written as `false` (DND 009). */
  readonly closed?: true
  /** What the next home is worth, in today's dollars (schema version 40): $0 is "no next home", and ABSENT is not
   *  answered. Never on a {@link closed} sale, whose next home is owned today ({@link HomeKept}). Display only, as
   *  {@link HomeKept} is. */
  readonly nextHomeReal?: number
}

/** One persisted piece of one-time money in (gap 5's plan, `docs/plans/features/one-time-money-in-build-spec.md`,
 *  KTD10), on `CurrentScenario.oneTimeInflows`: an inheritance or gift (version 9), or a home sale (version 10), told
 *  apart by `kind`. Its kept money is credited to the taxable account at the end of its calendar year at full cost
 *  basis, never an income stream (a stream's surplus is floored away) and never an account (an account would add the
 *  money to today's balances). Every field is FLAT on the item: the R7 registry's gate does not see nested fields
 *  (`src/ui/assumptionRegistry.ts`). A reader that treats the kinds differently switches on `kind` with a `never`
 *  default (insight 147), so a new kind fails to compile wherever it would otherwise run as another. */
export type OneTimeInflow = OneTimeGift | OneTimeHomeSale

/** Every field any kind of {@link OneTimeInflow} carries (a plain `keyof` of the union keeps only the shared ones): the
 *  key set the facts registry places by compile. */
export type OneTimeInflowKey = keyof OneTimeGift | keyof OneTimeHomeSale

/** The kind list and the union name the same kinds, both ways: a kind added to one and not the other fails to compile
 *  here, so the codec can never accept a kind the type does not describe, nor the type hold one the codec refuses. */
const _oneTimeKindsMatchUnion: [OneTimeInflowKind] extends [OneTimeInflow['kind']]
  ? [OneTimeInflow['kind']] extends [OneTimeInflowKind]
    ? true
    : never
  : never = true
void _oneTimeKindsMatchUnion

/** Whose a loan is (gap 4's plan, KTD7): the first person, the second, or both. Display only (Blueprint's per-person
 *  Net Worth columns): a death never shrinks a loan's payment (R8). Bounded by the household's people at decode: a
 *  one-person plan holds only `'first'`. */
export const LOAN_OWNERS = ['first', 'second', 'both'] as const
export type LoanOwner = (typeof LOAN_OWNERS)[number]

/**
 * A mortgage or other fixed-payment loan (schema version 14; gap 4's plan,
 * `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`, R5, KTD2, KTD7), on `CurrentScenario.loans`.
 * RightCapital's Loan on Net Worth: paid at its fixed monthly payment until the balance is paid, in every year it runs,
 * working or retired. Never an `EnteredAccount` kind (KTD2: `initialPortfolio` would add the balance to the money, rosy,
 * and the mix lever would blend it). Its schedule is worked out once, in intake, from the balance, rate and payment,
 * counted from the month the balance was read (`src/intake/loanSchedule.ts`); the codec checks shape only and never runs
 * that walk (KTD9). Every field is FLAT on the record (the R7 registry's gate does not see nested fields).
 */
export interface LoanRecord {
  /** Stable id, unique among the plan's loans (a drawer edits a loan by it). */
  readonly id: string
  /** The household's own name for it ("Mortgage", "Car loan"). */
  readonly name: string
  /** Whose it is ({@link LOAN_OWNERS}). */
  readonly owner: LoanOwner
  /** What was still owed when the balance was read, in the dollars of that month (a loan's dollars are fixed, never
   *  today's: the engine deflates each year's payment by the one price index, KTD3). Above $0. */
  readonly balance: number
  /** The calendar year the balance was read (KTD7: the inherited IRA's `askedYear` precedent, because the plan's first
   *  year says nothing of when a balance was read). Stamped by the drawer from the wall date when the loan is added or its
   *  balance changes, never before the plan's first year; any other edit keeps it, and so does a move to a later year. */
  readonly balanceYear: number
  /** The month the balance was read, 1 (January) to 12; the schedule walks month by month from it. */
  readonly balanceMonth: number
  /** The yearly interest rate, a fraction (0.06 means 6%), 0 to 0.30 (`src/shared/spendingBounds.ts`). The schedule's
   *  walk never divides by the rate, so 0% needs no path of its own. */
  readonly interestRate: number
  /** The monthly payment of principal and interest only (property tax and insurance stay in the expenses), in fixed
   *  dollars. Above $0. */
  readonly monthlyPayment: number
  /** A calendar year the loan is paid off early (Key Decisions: a calendar year only, never an age or a retirement,
   *  which would make the remaining balance depend on each tested stop): that year pays the balance the walk holds at
   *  its start, at once, and no payments. At or after {@link balanceYear}. ABSENT means paid on schedule. */
  readonly payoffYear?: number
  /** A loan not yet taken when it was entered (schema version 28). With it, {@link balance} is the amount borrowed and
   *  {@link balanceYear} and {@link balanceMonth} are the month of the FIRST PAYMENT, typed by the household and never
   *  re-stamped: the plan charges nothing before that month, then the payments that fall in each year. ABSENT means a loan
   *  already owed, whose payments run from the plan's first year. */
  readonly startsThen?: true
}

/** One purchase in a calendar year (schema version 30; the spending-by-year build): a car, a trip, a wedding. It sits on
 *  top of either way of entering spending, and the date search never moves its year. */
export interface PurchaseRecord {
  /** Stable id, unique among the plan's records (a drawer edits a purchase by it). */
  readonly id: string
  /** The household's own name for it ("New car"). */
  readonly name: string
  /** The calendar year it is paid, or the first one of a repeat. A year before the plan's first is a fact about the past:
   *  it is saved, and it is not charged. */
  readonly year: number
  /** What it costs at today's prices, for each time. Above $0. */
  readonly amount: number
  /** It repeats every this many years (1 to 50). ABSENT means once. 1 is every year: a budget line writes that as absence,
   *  where a purchase's absence already means once, so the two fields have separate ranges
   *  (`purchaseEveryYearsInRange`). */
  readonly everyYears?: number
  /** The last calendar year a repeat may be paid. Only beside {@link everyYears}, and never before {@link year}. ABSENT
   *  means it repeats to the end of the plan. */
  readonly throughYear?: number
  /** Its own yearly change in place of prices', a fraction ({@link BudgetLineItem.growthRate}'s range and meaning: 0 is
   *  the same dollar amount every year). ABSENT means it rises with prices. */
  readonly growthRate?: number
  /** The home sale this cost was typed on ({@link OneTimeHomeSale.id}; schema version 51): the sale's drawer writes it, and
   *  it follows the sale's year. ABSENT: a purchase of its own. One that names no sale of the plan reads as a purchase of its
   *  own too, never as damage. Always beside {@link saleSide}. */
  readonly saleId?: string
  /** Whose cost it is: `before`, the home that sells, through the year of the sale; `after`, the next home, from the year
   *  after. */
  readonly saleSide?: SaleSide
}

/** The two homes' yearly costs a home sale can hold ({@link PurchaseRecord.saleSide}). */
export const SALE_SIDES = ['before', 'after'] as const
export type SaleSide = (typeof SALE_SIDES)[number]

// ---------------------------------------------------------------------------
// Schema version 15 — the saved spending style (map gap 9, the reacting-spending plan
// `docs/plans/features/reacting-spending-build-spec.md`, KTD11 and KTD12, U5). Every vocabulary below binds from the
// first real save (§7.3's newer reader's half: never lose a value).
// ---------------------------------------------------------------------------

/** The two spending styles a plan can hold (R1, R2): the tags of {@link GuardrailsSettings} and
 *  {@link FloorCeilingSettings}, spelled as the engine's rule spells them. "Keeps pace with inflation" is not a value
 *  here: on the plan it is the field's ABSENCE (R3), and in a style lever the explicit none. */
export const SPENDING_STYLE_KINDS = ['guardrails', 'floor-and-ceiling'] as const
export type SpendingStyleKind = (typeof SPENDING_STYLE_KINDS)[number]

/** Guardrails as the plan saves it (R1, R4): the tag and every setting, so the engine never reads a default (KTD1).
 *  Every share, size and rate is a FRACTION (0.2 is 20%), the unit `parsePercent` (`src/intake/moneyFormat.ts`) makes
 *  (insight 188); each range lives once, in `src/shared/spendingBounds.ts` (KTD12). */
export interface GuardrailsStyleV15 {
  readonly style: 'guardrails'
  /** The age a cut can fire before: a whole number of years, 50 to 120 (R4: two ages, the cut's and the raise's, as
   *  RightCapital's form has them; never a calendar year, KTD11). */
  readonly cutBeforeAge: number
  /** The age a raise can fire before: a whole number of years, 50 to 120. */
  readonly raiseBeforeAge: number
  /** How far above the plan the rule's test must run for a cut, a fraction, 0.01 to 1. */
  readonly cutTriggerShare: number
  /** How far below the plan the rule's test must run for a raise, a fraction, 0.01 to 1. */
  readonly raiseTriggerShare: number
  /** The cut's size, a fraction of living spending, 0 to 0.5. 0 turns the cut off. */
  readonly cutSize: number
  /** The raise's size, a fraction of living spending, 0 to 0.5. 0 turns the raise off. */
  readonly raiseSize: number
  /** The skip box: no inflation raise after a year whose return, before inflation, was zero or less. */
  readonly skipInflationAfterLoss: boolean
  /** The starting rate: `'calculated'` (worked out by each future, R5r), or the household's typed rate, a fraction above
   *  0 and at most 0.2 (0 means no rails, R5n, so it is never a rate to type). A typed rate stays as typed until the
   *  household changes it (R5q). */
  readonly startingRate: 'calculated' | number
}

/** Floor and Ceiling as the plan saves it (R2, R4): how far below and above each year's planned living spending the rule
 *  may go, each a FRACTION (0.15 is 15% below): the lower share 0 to 1, the upper 0 to 2 (`spendingBounds.ts`). */
export interface FloorCeilingStyleV15 {
  readonly style: 'floor-and-ceiling'
  readonly lowerShare: number
  readonly upperShare: number
}

/** The plan's spending style (schema version 15), on `CurrentScenario.spendingStyle` and in a style lever. */
export type SpendingStyleV15 = GuardrailsStyleV15 | FloorCeilingStyleV15

// Compile-time, both ways: a saved style IS one of the engine's rule settings (so intake hands it on as saved, never
// filling a setting from a default, KTD1), and every setting the engine's rule takes is saved (a setting the engine
// gains later fails here until the schema decides how a saved plan carries it).
type _StyleIsRuleSettings = SpendingStyleV15 extends GuardrailsSettings | FloorCeilingSettings ? true : never
type _RuleSettingsSaved = [keyof GuardrailsSettings] extends [keyof GuardrailsStyleV15]
  ? [keyof FloorCeilingSettings] extends [keyof FloorCeilingStyleV15]
    ? true
    : never
  : never
const _styleTiedToRule: _StyleIsRuleSettings & _RuleSettingsSaved = true
void _styleTiedToRule

/** A style choice in a what-if (the Roth lever's shape, insight 167): a rule with every setting, or the explicit none,
 *  "keeps pace with inflation" (a real answer, never the absence of one). It never carries the hold figure, a fact of
 *  the plan (R19, KTD11). */
export const SPENDING_STYLE_CHOICE_KINDS = ['none', 'rule'] as const
export type SpendingStyleChoiceKind = (typeof SPENDING_STYLE_CHOICE_KINDS)[number]
export type SpendingStyleChoiceV15 = { readonly kind: 'none' } | { readonly kind: 'rule'; readonly rule: SpendingStyleV15 }

/** His own figures for an average year ({@link CurrentScenario.ownRates}), each a percent as he entered it, BEFORE inflation.
 *  A blank box is an absent key, and that figure stays B9's own. */
export interface OwnRates {
  readonly stockPct?: number
  readonly bondPct?: number
  readonly inflationPct?: number
}
/** What a saved plan may hold in each: what the engine can run, never what is believable (the card's own limits are
 *  `src/engine/reference/rateLimits.ts`, and they sit inside), so a later change to a limit can't close a saved plan. */
export const OWN_RATE_FIELD_BOUNDS = {
  stockPct: { min: -10, max: 30 },
  bondPct: { min: -10, max: 30 },
  inflationPct: { min: 1, max: 6 },
} as const satisfies Record<keyof OwnRates, { readonly min: number; readonly max: number }>
/** What a saved plan may hold as {@link CurrentScenario.investingCostPct}: wider than the card's own limit, for the same reason. */
export const INVESTING_COST_BOUNDS = { min: 0, max: 10 } as const

/** The cards that hold figures typed for two people, by the Save that makes them one person's ({@link PassedRecordV49.savedSince}). */
export const PASSED_CARDS = ['retirement', 'working', 'deductions', 'health'] as const
export type PassedCard = (typeof PASSED_CARDS)[number]

/** What each card held for the two of them when it was first saved for one: what Undo puts back. An absent field was absent. */
export interface CoupleFiguresV49 {
  readonly retirement?: {
    readonly annualSpendingReal?: number
    readonly spendEntryPeriod?: SpendEntryPeriod
    readonly budget?: readonly BudgetLineItem[]
    readonly holdFigureReal?: number
    readonly survivorSpendingRatio?: number
    readonly spendingStyle?: CurrentScenario['spendingStyle']
    readonly oopMedicalAnnual?: number
  }
  readonly working?: { readonly workingYearCost?: WorkingYearCostV3; readonly workingYearLeftOver?: WorkingYearLeftOverV5; readonly workingYearCostStarted?: WorkingYearCostStartedV23 }
  readonly deductions?: { readonly lossCarryover?: LossCarryover; readonly taxDeductions?: TaxDeductions }
  readonly health?: Pick<HealthIntakeV3, 'enrolledPremiumMonthlyToday' | 'slcspMonthlyToday' | 'marketplaceQuoteYear' | 'marketplaceArea' | 'preMedicareCoverByPerson'>
}

/** One of the two has passed (schema version 49; {@link CurrentScenario.passed}). Both people stay in the saved plan, with
 *  everything typed; `src/intake/planForOne.ts` is the one place that reads this into a plan for the one left. */
export interface PassedRecordV49 {
  /** Who passed: an index into `people`. */
  readonly personIndex: number
  /** The calendar year, no later than the plan's first. */
  readonly year: number
  /** Had they started Social Security? Yes keeps the start age typed for them. */
  readonly started: boolean
  /** The age their benefit started, 62 to 70: asked only where the typed one is above the age they reached (it was a plan, not
   *  a fact). ABSENT: the typed one. */
  readonly startedAge?: number
  /** The age the one left starts the survivor benefit, 60 or later. ABSENT: the earliest. */
  readonly survivorStartAge?: number
  /** The cards saved since, each with the couple's figures that Save replaced. ABSENT: none. Never empty. */
  readonly savedSince?: CoupleFiguresV49
}

/**
 * The version every save writes — the ONE home of the current `schemaVersion` (the schema-v4
 * plan's KTD1). The mint (`scenarioFromDraft`), the codec's top arm and its "newer" threshold,
 * and the hydrate gate (`IntakeApp`) all read it; no production file re-types it, except the
 * codec's label-only steps (3 → 4, 4 → 5, 5 → 6, 6 → 7, 7 → 8, 8 → 9, 9 → 10, 10 → 11, 11 → 12, 12 → 13, 13 → 14, 14 → 15, 15 → 16, 16 → 17, 17 → 18, 18 → 19, 19 → 20, 20 → 21, 21 → 22, 22 → 23, 23 → 24, 24 → 25, 25 → 26, 26 → 27, 27 → 28, 28 → 29, 29 → 30, 30 → 31, 31 → 32, 32 → 33, 33 → 34, 34 → 35, 35 → 36, 36 → 37, 37 → 38, 38 → 39, 39 → 40, 40 → 41, 41 → 42, 42 → 43, 43 → 44, 44 → 45, 45 → 46, 46 → 47, 47 → 48, 48 → 49, 49 → 50, 50 → 51 and 51 → 52, 52 → 53), each of which names its LITERAL successor (a
 * step that jumps to "current" would carry an old plan past whatever step a later bump adds), and
 * their refusals of an older-labeled plan carrying a field only a later version writes. Declared here, above the type
 * it discriminates, as {@link BACKUP_FORMAT_VERSION} is: `model.ts` is the only home without an
 * import cycle.
 *
 * A ONE-WAY DOOR ONCE A REAL SAVE CARRIES IT: a build with a lower ladder top shows that save as
 * "saved by a newer version" with no newer version to update to. Never revert a bump or lower
 * this constant after a real save — roll forward (`docs/architecture.md` §7.3). Each bump raises
 * the version-floor test in its own follow-up commit.
 */
export const CURRENT_SCHEMA_VERSION = 53

/** Where a year nobody works sends the income left after spending, health premiums and tax (schema version 33;
 *  {@link CurrentScenario.retiredIncomeLeft}). */
export const RETIRED_INCOME_LEFT_KINDS = ['saved', 'spent'] as const
export type RetiredIncomeLeftKind = (typeof RETIRED_INCOME_LEFT_KINDS)[number]

/** A mix that shifts (schema version 26; {@link CurrentScenario.mixPath}): three whole-savings percentages, each 0 or more
 *  and adding up to 100, reached in `byYear`. The years are CALENDAR years, so a January never moves them and two people
 *  need no "whose age". `fromYear`, where entered, is the first year that differs from today's mix, at or before `byYear`
 *  (the same year: one change, all at once); absent, it is the plan's second year. */
export interface MixPath {
  readonly stockPct: number
  readonly bondPct: number
  readonly cashPct: number
  readonly byYear: number
  readonly fromYear?: number
}

/** A capital loss carried over from past years (schema version 37; {@link CurrentScenario.lossCarryover}): `amount` is the
 *  loss carried into the calendar year `year`, in that year's dollars, short-term and long-term added together. */
export interface LossCarryover {
  readonly amount: number
  readonly year: number
}

/** A yearly cost the household may deduct (schema version 42): `amount` a year in today's dollars, and whether their
 *  expenses already hold it. ONLY `true` counts it: B9 never adds the cost to spending, so a cost the plan does not spend
 *  lowers no tax, and its card asks for it on Expenses first. */
export interface DeductibleCost {
  readonly amount: number
  readonly inExpenses?: boolean
}

/** What the household may deduct on their tax return (schema version 42; {@link CurrentScenario.taxDeductions}). A key that
 *  is absent is a question not answered, and counts for nothing; an `amount` of 0 is an answer and counts for nothing too. */
export interface TaxDeductions {
  readonly propertyTax?: DeductibleCost
  /** Cash gifts to charity. `fromIra`: B9 sends them straight from an IRA from the year a person turns 71. */
  readonly giving?: DeductibleCost & { readonly fromIra?: true }
  /** The loans ({@link LoanRecord.id}) that bought, built or improved the home. An id no loan has any more counts for
   *  nothing, so deleting a loan never damages a plan. */
  readonly homeLoanIds?: readonly string[]
  /** Count medical costs and Medicare premiums, in years no one works. */
  readonly medical?: true
  /** Count long-term care costs too: the person needs help every day, and a doctor or nurse writes the plan of care. Read
   *  only beside `medical`. */
  readonly care?: true
}

/** One person who gets part of what is left when the last of them passes (schema version 44; {@link CurrentScenario.heirs}).
 *  `name` is never blank: an unnamed heir has none. `sharePercent` is above 0, to two decimals: every heir has one and they add
 *  to exactly 100, or none has and the shares are equal. */
export interface Heir {
  readonly id: string
  readonly name?: string
  readonly sharePercent?: number
}

/** A yearly withdrawal from one kind of account, in the years the household chooses (schema version 47;
 *  {@link CurrentScenario.setWithdrawals}): `amountReal` a year in today's dollars, from calendar year `firstYear`, `years` of
 *  them. Two never share a year for one kind of account and one person. */
export type SetWithdrawal = {
  readonly amountReal: number
  readonly firstYear: number
  readonly years: number
} & (
  | { readonly pot: 'pretax'; /** Whose pre-tax money: an index into `people`. */ readonly personIndex: number }
  | { readonly pot: 'roth' | 'taxable'; readonly personIndex?: never }
)
/** The kinds of account a set withdrawal can come from. */
export const SET_WITHDRAWAL_POTS = ['pretax', 'roth', 'taxable'] as const
export type SetWithdrawalPot = (typeof SET_WITHDRAWAL_POTS)[number]

/** The current plaintext scenario: the account-level intake truth, written as
 *  {@link CURRENT_SCHEMA_VERSION} (versions 3 to 52 carry the same fields less the optional ones a
 *  later version added — the left-over answer at 5; the ids, the kept what-ifs and the record's
 *  Roth plan at 6; the inherited-IRA kind, its facts and its pace lever at 7; a budget line's repeat
 *  and rate at 8; the one-time money list at 9; its home-sale kind at 10; the one-time lever kind at
 *  11; a brokerage account's 1099 figures and the yield table's stamp at 12; the Roth plan's line arm
 *  at 13; the loans list at 14; the spending style, the hold figure and the style lever kind at 15; who
 *  keeps working after the first stop and the 59½ rule at 16; an account's name and its lines at 17; a line's own cost
 *  basis at 18; the single-stock lever at 19; how an account's deposits are shown, and the health premiums inside a
 *  working year's cost, at 20; where B9 takes the marketplace prices from at 21; a working year's cost line by line at 22;
 *  "neither of us works longer" as an answer, a pension's or other income's own name, and how each income figure is shown
 *  at 23; an income's id and the later-stop, new-income and new-account lever kinds at 24; each person's long-term care
 *  cost at 25; a mix that moves to a new one by a year at 26; the loan and new-loan lever kinds at 27; a loan that starts
 *  later at 28;
 *  the day each account's balance was entered, the balances it replaced, and the year his typed
 *  marketplace prices are for, at 29; the purchases, and
 *  when Retirement expenses start for a couple who stop in different years, at 30; a Social Security
 *  cut at 31; the accounts he deleted, with their dated balances, and his notes on the plan, at
 *  32; where a retired year's left over income goes at 33;
 *  the long-term care card's boxes at 34; the new-purchase lever kind at 35;
 *  each person's birth month at 36; a capital loss carried over from past years at 37;
 *  a Roth plan of several stretches at 38;
 *  each person's cover before Medicare, and the two answers about the cover of the one who stopped, at 39;
 *  what a home he keeps and a dated sale's next home are worth at 40;
 *  life insurance at 41;
 *  what they may deduct on their tax return at 42;
 *  the health premiums taken from pay before tax at 43;
 *  their heirs at 44;
 *  an account's deposits that change in a later year at 45;
 *  what past months cost at 46;
 *  the set withdrawals at 47;
 *  his own growth and inflation rates at 48;
 *  which of the two has passed, and whether a kept what-if was made for one person, at 49;
 *  what investing costs a year, and whether a traditional IRA deposit is deducted, at 50;
 *  the home sale a purchase belongs to, at 51, a person's pay from a later year on, at 52, when a person plans to stop, at 53 — and relabel at decode).
 *  See the section comment above for the label history, the define-now/write-at-U8 contract
 *  and the deliberate fidelity-over-duplication shape change vs v2. */
export interface CurrentScenario {
  /** Migration discriminant — read before any other field on decrypt (U4). */
  readonly schemaVersion: typeof CURRENT_SCHEMA_VERSION
  /** Exactly two (the married-couple precondition — the cold-start frame's one
   *  orientation line). */
  readonly people: readonly PersonInputsV3[]
  readonly enteredAccounts: readonly EnteredAccount[]
  /** Ticker → manual classification, for tickers the C1 table doesn't carry. */
  readonly tickerClassifications: Readonly<Record<string, TickerClassification>>
  readonly health: HealthIntakeV3
  /** The household retirement-spend figure (the preamble question — the v1
   *  degenerate budget; the P3 budget builder reconciles to it). */
  readonly annualSpendingReal: number
  readonly spendEntryPeriod: SpendEntryPeriod
  readonly survivorSpendingRatio: number
  readonly drawdownPolicy: DrawdownPolicy
  readonly filing: FilingStatus
  /** The plan's first year, sim year 0. A Save never moves it; entering this year's balances does (`src/ui/planMove.ts`). */
  readonly startCalendarYear: number
  readonly taxVintage: string
  readonly appDefaultVersion: string
  /** The injected 32-bit seed, minted EXACTLY once at the first engine run and
   *  persisted unchanged (phase-2 contract #1b — the reloaded headline is
   *  byte-identical to the screenshot). */
  readonly seed: number
  /** R40 — the persisted per-person other-income streams (pension/rental/alimony/annuity/other).
   *  ALWAYS present, `[]` when none (never `undefined`): the empty list IS the absence, so reduce-to-
   *  spine reads structurally and `compileIncomeStreams` maps `[]`/all-empty → no `OverlayParams.income`. */
  readonly incomeStreams: readonly IncomeStream[]
  /** P3·U9 — the itemized budget line items. ADDITIVE-OPTIONAL within schemaVersion 3
   *  (the hsa/`contributions` tolerant-reader precedent — a pre-U9 v3 vault simply lacks
   *  the field and decodes unchanged; no version bump, no migration). ABSENT ⇒ the
   *  un-itemized degenerate (the `annualSpendingReal` scalar IS the budget). PRESENT ⇒
   *  the line items are the persisted truth; the engine's {@link CompiledBudget} construct
   *  and the two per-year track vectors are DERIVED at the params builder, never stored
   *  (fidelity-over-duplication), and `annualSpendingReal` must equal the year-0
   *  full-track total (the reconciliation invariant — incl. the compile-injected
   *  out-of-pocket medical floor). */
  readonly budget?: readonly BudgetLineItem[]
  /** P3·U10 — the Roth-conversion lever's persisted inputs. ADDITIVE-OPTIONAL within
   *  schemaVersion 3 (the budget/hsa tolerant-reader precedent — a pre-U10 vault simply
   *  lacks the field and decodes unchanged; no version bump). ABSENT ⇒ no conversions ⇒
   *  reduce-to-spine; the per-year engine vector is DERIVED at the params builder via
   *  {@link expandRothConversion}, never stored. */
  readonly rothConversion?: RothConversionPlan
  /** P3·U10 — the custom bucket order. REQUIRED iff `drawdownPolicy === 'custom'` (the
   *  codec enforces the biconditional — an order riding a named policy or a custom policy
   *  with no order is unrepresentable-persisted, the retirementAge-biconditional precedent).
   *  NOTE the compat edge this vocab extension accepts deliberately: a pre-U10 reader
   *  decoding a 'custom' vault fails LOUD (needVocab → corrupt → the damaged door), never
   *  computes a silently-wrong named-policy answer — loud-over-silent, the cardinal rule. */
  readonly drawdownOrder?: readonly DrawdownOrderKey[]
  /** P3·U11 — the enhanced-ACA-subsidy WHAT-IF regime toggle. ADDITIVE-OPTIONAL within
   *  schemaVersion 3 (the budget/rothConversion precedent). PRESENCE-KEYED with the literal
   *  `true`: ABSENT ⇒ the statutory 2026 reverted/cliff-on regime (current law — the engine's
   *  byte-identical default); `false` is UNREPRESENTABLE (the sheet's Apply STRIPS the key on
   *  revert, never writes false — DND 009's strip-the-key discipline; a persisted `false`
   *  reads as writer-bug corruption at the codec). The engine flag it feeds
   *  ({@link OverlayParams.enhancedSubsidies}) selects the ARPA/IRA applicable-% table
   *  (no 400%-FPL cliff) over the reverted one. */
  readonly enhancedSubsidies?: true
  /** The ask-for-Medicare-extras payment fork (council wf_efc6ece2-675, F1/F2). ADDITIVE-
   *  OPTIONAL within schemaVersion 3 (the budget/rothConversion precedent — a pre-unit vault
   *  lacks the field and decodes unchanged). WHEN PRESENT: exactly `people.length` entries,
   *  aligned by index (owner = 0, spouse = 1) — a TOP-LEVEL key, never nested under `health`,
   *  so the R7 assumption-registry compile gate fires (a nested `health.*` sub-field dodges
   *  `Record<keyof ScenarioDraft, …>` — the assumptionRegistry landmine). Resolution at the
   *  params builder: 'entered' → the person's own monthly dollar; 'none' → an AFFIRMED $0
   *  (honest — the Medicare-Advantage arm); 'typical' / 'unanswered' / the ABSENT field →
   *  the conservative-HIGH typical FUNDED (never a silent $0 — deleting a real recurring
   *  bill is the cardinal optimistic sin; absence of the OOP mirror deletes no bill — OOP
   *  lives inside the spend figure — though its blank is household-dependent since the
   *  2026-10-08 survivor lean (see `HealthIntakeV3.oopMedicalAnnual`); absence HERE would
   *  delete a real bill, hence the typical funded). 'unanswered' is the honest persisted hole for an asked-but-
   *  skipped member — never a fabricated 'typical' adoption. */
  readonly medicareExtrasByPerson?: readonly MedicareExtrasEntryV3[]
  /** The household's retirement state of residence (the state-tax unit; council
   *  wf_cc065e3b-bc1 / wf_d04148cb-1e5). ADDITIVE-OPTIONAL within schemaVersion 3 (the
   *  budget/rothConversion/enhancedSubsidies tolerant-reader precedent — a pre-unit vault
   *  lacks the field and decodes unchanged; no version bump, no migration). A TOP-LEVEL key
   *  (never nested), so the R7 assumption-registry compile gate fires (the medicareExtrasByPerson
   *  reasoning). TWO ABSENCE SEMANTICS, deliberately distinct:
   *   - the field ABSENT/undefined = the household was never asked (a pre-unit vault or an
   *     unanswered step) ⇒ the disclosed-out posture VERBATIM: NO state income tax is priced;
   *   - an EXPLICIT `'elsewhere'` = the household answered "somewhere else / outside the built
   *     set" — a FACT worth persisting, distinct from never-asked (the intake picker's 4th arm).
   *  Both are UNPRICED at the engine (only `PRICED_STATES` {NC,PA,FL} members price; every other
   *  roster code and `'elsewhere'` take the structural `+ 0` no-op, byte-identical to the spine).
   *  The distinction is NOT a strip-on-revert field like `enhancedSubsidies`: `'elsewhere'` is a
   *  real answer that persists as itself, never collapsed to absence (a chosen "somewhere else"
   *  ≠ an unanswered household — the advocate's trust law, S3). The engine flag it feeds
   *  ({@link OverlayParams.retirementState}) rides `params.overlay` presence-keyed (intakeMap),
   *  so the route's BUILT params carry it — the S5 producer's-output state-priced predicate reads
   *  it THERE, never re-deriving geography. `needVocab`-gated at the codec against `STATE_ROSTER`. */
  readonly retirementState?: RetirementState
  /** P3·U11 — the healthcare vintage stamp (contract #6's four clocks, one atomic object —
   *  a partial stamp set is meaningless). WRITTEN FRESH at every Save from the CURRENT
   *  build's canonical constants (`scenarioFromDraft` overwrites whatever the draft carried
   *  — the answer being saved was computed under this build, so write-time truth IS the
   *  honest stamp); READ by U13's staleness check against the live constants at unlock,
   *  BEFORE the recompute refreshes anything. ADDITIVE-OPTIONAL: a pre-U11 vault lacks it —
   *  absent-stamp = not-applicable (contract #6). The dated legislative NOTE the U11 surface
   *  renders reads the LIVE constants at read time, never this stamp (reVerifyEveryBuild —
   *  a persisted as-of must never masquerade as current truth). */
  readonly healthcareVintage?: HealthcareVintageV3
  /** P3·U13 — the save wall-time anchor: finite integer **epoch-day** (UTC days since
   *  1970-01-01; DND 009 — never a millisecond value that reads as a plausible year, never
   *  Infinity/NaN). ENCRYPTED with the model (a cleartext timestamp beside the vault would
   *  leak activity recency; staleness renders only post-unlock anyway) and codec-RANGE-gated
   *  (an in-range garbage value is worse than a reject — insight 046). STAMPED FRESH by
   *  `scenarioFromDraft` at every save-commit; EXCLUDED from the dirty/clean compare and the
   *  draft↔v3 round-trip guard via {@link scenarioIdentity} (the ONE shared normalizer — a
   *  fresh stamp per encode would read as a permanently-dirty session). ADDITIVE-OPTIONAL:
   *  a pre-U13 vault lacks it, and an absent anchor SUPPRESSES every "~N years since your
   *  save" claim — never fabricated from `startCalendarYear` (the plan's first year, which is
   *  not when it was saved), never defaulted to "today". */
  readonly savedAt?: number
  /** P3·U13 — the structured tax vintage (the enrichment the opaque `taxVintage` string
   *  could never carry: that literal is hardcoded, never re-stamped, and moves on NO real
   *  bracket refresh). Minted by `taxVintageStamp()` (tax.ts) from the canonical constants,
   *  WRITTEN FRESH at every save (write-time truth — the healthcareVintage precedent), read
   *  by U13's staleness comparator at unlock. The legacy string stays untouched (add-only).
   *  RMD-age rule + senior-bonus sunset are deliberately NOT stamped and neither got a CLOCK —
   *  the plan's "derived read-time note" for both was withdrawn in the U13 build. Neither has
   *  derivable drift; a change to either RULE fires the tax clock (`staleness.ts:36-50`). */
  readonly taxVintageDetail?: TaxVintageV3
  /** P3·U13 — the date-surface vintage (the two fixture clocks the fuck-off-date answer
   *  decays on): the contribution-limit table year (the catch-up step-down shapes the
   *  projected stream) and the ticker-blend/TDF static-snapshot as-of (a stale snapshot
   *  silently misstates the household stock weight). Minted by `dateVintageStamp()`
   *  (constants/index.ts), WRITTEN FRESH at every save, read by U13 at unlock. */
  readonly dateVintage?: DateVintageV3
  /** The state-tax vintage stamp (the state-tax unit; the healthcareVintage/taxVintageDetail
   *  precedent). The federal `taxVintageDetail` keys only on (taxYear, legalBasis) and would
   *  NEVER fire on a state-only rate change (NC's expected step-down, a Q1-silent change) — the
   *  state constants live in their OWN `stateTaxConstants` table, so they need their OWN clock
   *  (074's law: a stamp nothing reads prices nothing). Minted by `stateTaxVintageStamp()`
   *  (engine/constants/stateTax) from the roster's canonical constants, WRITTEN FRESH at every
   *  save (write-time truth — the healthcareVintage precedent), READ by `src/store/staleness.ts`
   *  at unlock. ADDITIVE-OPTIONAL: a pre-unit vault lacks it (absent = not-comparable, quiet —
   *  never coerced to "unchanged"). Follows the vintage-in-identity rule ({@link scenarioIdentity}
   *  strips ONLY the wall-time `savedAt`): build-deterministic, so two same-build saves stamp
   *  identically and an untouched next-day session still reads clean. */
  readonly stateTaxVintage?: StateTaxVintageV3
  /** Act-4 · U15 — the recommender's chosen Tier-2 goal (the surplus goal the solver ranks
   *  ABOVE Tier 1's full-plan survival; R21). ADDITIVE-OPTIONAL within schemaVersion 3 (the
   *  budget/rothConversion/retirementState tolerant-reader precedent — a pre-U15 vault lacks
   *  the field and decodes unchanged; NO schemaVersion bump — the runway supersession ruled the
   *  Act-4 bump narrative counterfactual). THE EXPLICIT UNSET SENTINEL IS ABSENCE (burned/062):
   *  an unchosen goal is the field ABSENT/undefined, NEVER a plausible default goal — the solve
   *  is never dispatched while unset (memoryModel's precondition), and no Tier-1-only tie-break
   *  is ever crowned as advice. It is a USER FACT, not a stamped-fresh field: `scenarioFromDraft`
   *  carries it via `...draft` (the retirementState precedent, unlike the vintage stamps).
   *  `needVocab`-gated at the codec against {@link RECOMMENDATION_GOALS}; an out-of-vocab string
   *  is corruption named loud (never silently coerced to a default goal — the calm-but-wrong
   *  shape of fabricating a goal the user never picked). */
  readonly chosenGoal?: RecommendationGoal
  /** The household's ASSUMED HEIR TAX BRACKET — the first-order §1014/IRD marginal rate a
   *  `leave-more` solve scores the pre-tax + HSA bequest at. ADDITIVE-OPTIONAL within
   *  schemaVersion 3 (the `chosenGoal`/`rothConversion` tolerant-reader precedent — a vault
   *  predating the seat lacks the field and decodes unchanged; NO schemaVersion bump).
   *
   *  ABSENCE MEANS "TOOK OUR DEFAULT", and that is why it must NEVER be seeded.
   *  `solveDispatch` reads `draft.heirBracket ?? solverAssumedHeirBracket.value`, so an absent
   *  field and an explicit 0.24 rank identically — but they are different FACTS, and seeding the
   *  default into `createMemoryModel` would erase the distinction permanently.
   *  ⚠️ **DO NOT copy `survivorSpendingRatio`'s shape here.** That field is REQUIRED and seeded
   *  from the app-default era; a required-field copy would fail `needFinite` on every vault
   *  written before this shipped — bricking them all at restore.
   *
   *  RANGE IS LOAD-BEARING, NOT COSMETIC: `afterTaxBequestPerPath` (`objectiveHeadline.ts`)
   *  THROWS unless this is finite in **[0, 1)** — note the EXCLUSIVE 1. So the codec range-gates
   *  it on restore rather than merely checking finiteness: a persisted `24` (a percent typed
   *  where a fraction belongs) is finite, in-range garbage that would sail through a naive guard
   *  and blow up inside the engine. `needUnitFraction` is [0, 1] INCLUSIVE and is therefore NOT
   *  the right helper.
   *
   *  RANKING-AFFECTING, and staleness is already handled: `solverRunFingerprint` carries
   *  `heirBracket`, so editing it demotes a saved recommendation through the shipped path with
   *  no new wiring. */
  readonly heirBracket?: number
  /** The household's answer to "what does a year cost while someone still works?" — W, the pay
   *  check's one new setup answer (`docs/plans/features/working-year-pay-check-build-spec.md`
   *  KTD4). It landed ADDITIVE-OPTIONAL within schemaVersion 3 (the `heirBracket` precedent, never
   *  seeded); a user fact carried through `...draft` at Save. It is also the field the schema-v4
   *  bump exists for (2026-10-31): a copy built before it ignored W and ran the working years
   *  without the pay check, unflagged, so every save since writes version 4 or later, which such a
   *  copy refuses (§7.3's rule (a)). Optional still: a version-3 plan saved before W shipped has none,
   *  and a current copy opens it with W unanswered (the register's shape-keyed W ask). Absent ⇒ no working-year
   *  check, and every run is byte-identical to a build without it (R18). The intake REQUIRES it on
   *  the date route: a missing fact until it carries, and the W step's gate (council wf_4e81f0de-84e);
   *  the codec still keeps it optional. Its figure is ANNUAL real dollars on both kinds; `entryPeriod` is a
   *  display unit only (the `spendEntryPeriod` precedent). TOP-LEVEL so the R7 registry compile
   *  gate reaches it (the `medicareExtrasByPerson` reasoning). */
  readonly workingYearCost?: WorkingYearCostV3
  /** The same card, started and not finished ({@link WorkingYearCostStartedV23}). OPTIONAL; never an answer. */
  readonly workingYearCostStarted?: WorkingYearCostStartedV23
  /** Build 2's answer: what happens to a working year's left-over pay
   *  (`docs/plans/features/working-year-surplus-build-spec.md` R1, R2, KTD1) — the field the
   *  schema-v5 bump exists for. OPTIONAL, and ABSENT means unanswered: nothing defaults it to a
   *  reply (never `?? 'spent'`), and absent stays distinct from "not sure" everywhere. Only a
   *  `saved` answer the run carries moves the engine: W carried and fresh, and a known money picture
   *  whose printed year-0 Left over is $1 or more (R7 as amended at the go-live; its one home is
   *  `LEFT_OVER_CARRIES`, `src/intake/workingYearLeftOverState.ts`). Every other state runs today's
   *  engine byte for byte (R10). A user fact carried through `...draft` at Save, never
   *  stamped fresh. TOP-LEVEL so the R7 registry compile gate reaches it (the
   *  `medicareExtrasByPerson` reasoning; `src/shared/model.ts`'s W comment ruled "build 2's
   *  surplus answer gets its own top-level key"). */
  readonly workingYearLeftOver?: WorkingYearLeftOverV5
  /** The workbench's kept what-ifs (schema version 6; the workbench plan's KTD16, KTD18): each a stable
   *  id, a name and a bundle of lever values. OPTIONAL, and ABSENT means none kept (never an empty
   *  default written in). A USER FACT carried through `...draft` at Save, never stamped fresh; the plan's
   *  own answer never reads it (a what-if runs on a COPY of the draft, KTD10), so no params builder may
   *  touch it. Its levers name accounts and lines by id and may outlive what they name (an account
   *  deleted after the keep): the codec checks each lever's shape, never that its target still exists
   *  — that is the apply arm's question (U14), and a decode refusal there would call a good plan
   *  "damaged" after an ordinary edit. TOP-LEVEL, so the R7 registry and the facts registry each place
   *  it by compile. */
  readonly keptWhatIfs?: readonly KeptWhatIfV6[]
  /** One-time money in (schema version 9, the home sale at 10; gap 5's plan, KTD2 and KTD10): inheritances, gifts and
   *  home sales, each one's kept money credited to the taxable account at the end of its calendar year. OPTIONAL, and ABSENT means none: never written as an empty list
   *  (DND 009; the identity recorder digests key presence), so a plan whose last item is deleted writes no key. A USER
   *  FACT carried through `...draft` at Save. A kept what-if carries the plan's items as they are (no lever touches
   *  them). TOP-LEVEL, so the R7 registry and the facts registry each place it by compile. */
  readonly oneTimeInflows?: readonly OneTimeInflow[]
  /** Mortgages and other fixed-payment loans (schema version 14; gap 4's plan, R5, KTD2, KTD7), entered on Profile →
   *  Net Worth. OPTIONAL, and ABSENT means none: never written as an empty list (DND 009; the identity recorder digests
   *  key presence), so deleting the last loan writes no key; the codec still accepts an empty list, which every reader
   *  treats as absent (KTD9). A USER FACT carried through `...draft` at Save, never seeded or re-stamped. TOP-LEVEL, so
   *  the R7 registry and the facts registry each place it by compile. */
  readonly loans?: readonly LoanRecord[]
  /** How the plan's living spending reacts to the markets (schema version 15; the reacting-spending plan's R3, R4, R19,
   *  KTD11): Guardrails or Floor and Ceiling, with every setting ({@link SpendingStyleV15}). OPTIONAL, and ABSENT means
   *  "keeps pace with inflation" (R3): a plan that never chose a rule writes no key, so its bytes are today's but the
   *  label. A USER FACT carried through `...draft` at Save, never seeded or re-stamped. The codec checks each setting
   *  against its one range (`src/shared/spendingBounds.ts`, KTD12). TOP-LEVEL, so the R7 registry and the facts registry
   *  each place it by compile. */
  readonly spendingStyle?: SpendingStyleV15
  /** The hold figure (schema version 15; R8, R19, KTD11, KTD13): how much of the one spending figure has to hold, so no
   *  cut takes the spending below it. Yearly REAL dollars, as {@link annualSpendingReal} is (the Living drawer asks it in
   *  the spending figure's own period, {@link spendEntryPeriod}, and stores it yearly), out-of-pocket medical in and loans
   *  out, as the spending figure has them. A FACT OF THE PLAN, apart from the style: kept when the style goes back to
   *  keeping pace with inflation, dropped by the drawer when the plan takes a budget, and ignored by intake under one.
   *  OPTIONAL, and ABSENT means NOT ANSWERED: never $0 and never the spending figure, and no code reads it as `?? 0` or
   *  `?? spending` (KTD14; one predicate is the only reader of "answered"). The codec checks its own range only (finite,
   *  $0 or more, under the dollar ceiling), never against the spending or beside a budget (KTD11: a legal edit elsewhere
   *  must never make a plan unsaveable). TOP-LEVEL, beside the spending figure in both registries. */
  readonly holdFigureReal?: number
  /** Who keeps working after the first of them stops, for how long, at what pay, and whether that job's health plan covers
   *  them both (schema version 16; the separate-stops build's D1 to D5). The engine's own input type, with how its pay is
   *  shown beside it ({@link LaterStopV23}). OPTIONAL, and ABSENT runs them stopping in the same year: 0 years is never
   *  written (D8). A USER FACT carried through
   *  `...draft` at Save. Intake runs it only while both people work (`laterStopFor`), and a move to retired clears it. */
  readonly laterStop?: LaterStopV23
  /** They answered that neither of them works longer (schema version 23, his sit-down's note 37). The run is the same with
   *  or without it (absent `laterStop` already stops them together); it tells their answer from a question nobody has
   *  answered. `true` or ABSENT, never `false`, and never beside `laterStop`. A move to retired clears it. */
  readonly stopTogether?: true
  /** What a long-term care need would cost each person (schema version 25; the build menu's Build 1): one entry per
   *  person, {@link LongTermCareEntryV25}. OPTIONAL, and ABSENT means nobody has answered: no care cost is counted, and
   *  the drawer opens with RightCapital's default filled in. A list where nobody has a cost is their answer, "no care
   *  cost": it runs as absent does and the drawer opens on it. TOP-LEVEL, so both registries' compile gates reach it. A
   *  USER FACT carried through `...draft` at Save; intake turns it into {@link SimulationParams.longTermCare}. */
  readonly longTermCareByPerson?: readonly LongTermCareEntryV25[]
  /** Purchases in a calendar year of their own, a car or a trip ({@link PurchaseRecord}, schema version 30; the
   *  spending-by-year build), entered on Profile → Goals. OPTIONAL, and ABSENT means none: never written as an empty list,
   *  so deleting the last one writes no key; the codec accepts an empty list, which every reader treats as absent.
   *  TOP-LEVEL, so both registries' compile gates reach it. A USER FACT carried through `...draft` at Save; intake turns it
   *  into {@link SimulationParams.purchasesReal}. */
  readonly purchases?: readonly PurchaseRecord[]
  /** The boxes beside each person's long-term care cost (schema version 34; {@link CareHomeChanges}). OPTIONAL, and ABSENT means no box is on. The
   *  codec refuses it with no box on, or where nobody has care in a care home: the drawer's Save drops it then. A USER
   *  FACT carried through `...draft` at Save; intake turns it into {@link SimulationParams.careHome}. */
  readonly careHomeChanges?: CareHomeChanges
  /** Each person's life insurance policy (schema version 41; {@link LifePolicy}): one entry per person, the policy ON that
   *  person, or null for none. OPTIONAL, and ABSENT means neither has one (two nulls are never written). A USER FACT carried
   *  through `...draft` at Save; intake turns it into {@link SimulationParams.lifeInsurance}. */
  readonly lifeInsuranceByPerson?: readonly (LifePolicy | null)[]
  /** The household's own rule that no retirement account pays for anything before its owner turns 60, "nothing before
   *  59½" (schema version 16; the separate-stops build's D6 and D7). `true` or ABSENT, never `false`: a plan with no rule
   *  writes no key (D8). A USER FACT carried through `...draft` at Save. */
  readonly retirementAccountsHeld?: true
  /** The mix of stocks, bonds and cash the household's savings move to, and by which year (schema version 26; the shifting
   *  mix build). OPTIONAL, and ABSENT holds today's mix for life. Household-level, never one per account. A USER FACT
   *  carried through `...draft` at Save; intake reads it only through `src/intake/mixPath.ts`. */
  readonly mixPath?: MixPath
  /** How much less Social Security pays than the statements say (schema version 31): a whole percent, 1 to 100, for both
   *  people, every year from the plan's first, a benefit already being paid included. OPTIONAL, and ABSENT is full
   *  benefits; a typed 0 is written as absence. B9 never fills it in. `pia` stays as entered: intake reads the counted figure
   *  only through `src/intake/benefitCut.ts`. A USER FACT carried through `...draft` at Save. */
  readonly socialSecurityCutPct?: number
  /** His own yearly rates (schema version 48; {@link OwnRates}). OPTIONAL, and ABSENT means B9's own figures; never an empty
   *  record. B9 never fills one in. A USER FACT carried through `...draft` at Save; intake reads it only through
   *  `src/intake/ownRates.ts`. */
  readonly ownRates?: OwnRates
  /** What his funds and any adviser cost, a percent of savings a year (schema version 50). OPTIONAL, and ABSENT means he has not
   *  said, so nothing comes off; a typed 0 is kept, because it is an answer. B9 never fills it in. A USER FACT carried through
   *  `...draft` at Save; intake reads it only through `src/intake/ownRates.ts`. */
  readonly investingCostPct?: number
  /** One of the two has passed (schema version 49; {@link PassedRecordV49}). OPTIONAL, and ABSENT means both are living. A
   *  USER FACT carried through `...draft` at Save. `people` still holds both; only `src/intake/planForOne.ts` acts on it. */
  readonly passed?: PassedRecordV49
  /** The accounts he deleted that had held a balance in an earlier month (schema version 32; the net worth history), in the
   *  order he deleted them. OPTIONAL, and ABSENT means none; never held as an empty list. Bookkeeping carried through
   *  `...draft` at Save, never read by a params builder. */
  readonly deletedAccounts?: readonly DeletedAccount[]
  /** His notes on the plan, in his own words (schema version 32): plain text, at most `PLAN_NOTES_MAX` characters
   *  (`src/shared/nameBounds.ts`). OPTIONAL, and ABSENT when there are none; never blank. A USER FACT carried through
   *  `...draft` at Save, never read by a params builder. */
  readonly planNotes?: string
  /** What the homes this plan does not sell are worth (schema version 40). OPTIONAL and never owed: ABSENT means not
   *  answered, which is not $0 ("we own no home"). Display only: net worth reads it (`src/intake/netWorth.ts`), and no
   *  params builder does. */
  readonly homeKept?: HomeKept
  /** What past months cost (schema version 46; Dashboard → Past Spending). OPTIONAL and never owed: ABSENT means nothing is
   *  typed; never held empty. Display only: the page sets it beside Retirement expenses, and no params builder reads it. A
   *  USER FACT carried through `...draft` at Save. */
  readonly pastSpending?: PastSpending
  /** Where the income left over in a year nobody works goes (schema version 33). OPTIONAL and never owed: ABSENT means the
   *  household has not said, and the plan runs as `'spent'` does. It says nothing about a working year, whose left over is
   *  `workingYearLeftOver`'s own question. */
  readonly retiredIncomeLeft?: RetiredIncomeLeftKind
  /** The capital loss carried over from past years (schema version 37; lane tax-b5), and the year it is carried into.
   *  OPTIONAL and never owed: ABSENT means not answered, and an `amount` of 0 is the answer "no loss". Both run alike. A
   *  `year` that is not the plan's first year is an older return's figure: it counts for nothing, and the card asks for the
   *  newer one. A USER FACT carried through `...draft` at Save; intake turns it into
   *  {@link OverlayParams.capitalLossCarryover}. */
  readonly lossCarryover?: LossCarryover
  /** What they may deduct on their tax return (schema version 42; lane tax-b5's Build B): property tax, giving, the home's
   *  loans, medical and care costs. OPTIONAL and never owed: ABSENT means the standard deduction every year, as before. A
   *  USER FACT carried through `...draft` at Save; intake turns it into {@link OverlayParams.itemized}. */
  readonly taxDeductions?: TaxDeductions
  /** Who gets what is left when the last of them passes, in the entered order (schema version 44). OPTIONAL and never owed:
   *  ABSENT means not answered, and the list is never empty. DISPLAY ONLY: no run reads it (Estate → Flowchart does), so it is
   *  off every run's key (`src/intake/heirs.ts`). A USER FACT carried through `...draft` at Save. */
  readonly heirs?: readonly Heir[]
  /** The set withdrawals (schema version 47), the withdrawal order's companion: the rest of each year follows the order.
   *  OPTIONAL, ABSENT meaning none, never an empty list. A lever tried and applied in the Action items tray; intake turns it
   *  into {@link OverlayParams.setWithdrawals}. */
  readonly setWithdrawals?: readonly SetWithdrawal[]
  /** Act-4 · U17 — the SAVED RECOMMENDATION record (the spec's Q5 payload). ADDITIVE-OPTIONAL
   *  within schemaVersion 3 (the chosenGoal/rothConversion/savedAt tolerant-reader precedent —
   *  a pre-U17 vault lacks the field and decodes unchanged; NO schemaVersion bump). ABSENCE IS
   *  THE UNSET SENTINEL (burned/062): a household that never saved a recommendation has NO
   *  record, never an empty/default one.
   *
   *  IT IS A USER FACT, MINTED ONCE, NEVER RE-STAMPED. It rides `scenarioFromDraft` via
   *  `...draft` (the chosenGoal/retirementState precedent) and MUST NEVER join the candidate
   *  literal's stamped-fresh block beside the vintages — that is insight 073 verbatim: a
   *  per-encode stamp inside a compared payload turns every identity compare into a clock
   *  compare, and every same-day test stays green while a returning household's badge lies.
   *  {@link scenarioIdentity} therefore keeps it (it strips ONLY the wall-time `savedAt`), and
   *  the aged-vault witness in `draftFromScenario.test.ts` pins an OLD `mintedAt` surviving a
   *  hydrate → re-encode byte-identically.
   *
   *  THE ONE TOLERATED CODEC DROP: a structurally-bad record DELETES THE ATOM and keeps the
   *  model (`scenarioCodec.ts` — the file's only deliberate divergence from loud-over-silent).
   *  A household's whole plan must never become unopenable because its recommendation memory
   *  went bad; the record is a memory, the plan is the asset.
   *
   *  RE-PRESENTATION IS THE TRICHOTOMY'S JOB, NEVER THIS FIELD'S: presence proves a
   *  recommendation was once saved, NOT that it is current. `src/store/savedRecommendation.ts`
   *  decides that from (fingerprint, solver code version, the RECORD's own era). */
  readonly savedRecommendation?: SavedRecommendationV3
}

/** The grade vocabulary MIRRORED for the persistence layer. The engine's own `Grade`
 *  (`@engine/validation/gradeCalibration`) is unreachable from here — src/shared is a LEAF that
 *  must not import a feature layer (the eslint layer ban), the same constraint that forced the
 *  {@link MAX_REAL_DOLLAR} / COLA_PCT_MAX re-declarations. A SOURCE-BIND test
 *  (`src/shared/__tests__/savedRecommendationVocab.test.ts`, which MAY import @engine) asserts
 *  this array is the engine union's FULL extension in BOTH directions, so a new engine grade
 *  reds the build instead of silently decoding as corruption (and dropping the atom). */
export const SAVED_RECOMMENDATION_GRADES = ['just-do-it', 'coin-flip'] as const
export type SavedRecommendationGrade = (typeof SAVED_RECOMMENDATION_GRADES)[number]

/**
 * THE SAVED RECOMMENDATION RECORD (U17 Q5) — a FLAT PROJECTION of one solve, carrying the
 * identity it was solved under, the action it crowned, an ENUMERATED verdict, and the ERA that
 * priced it.
 *
 * WHY NO REMEMBERED DOLLARS. Q5 ships the verdict as enums ONLY, rendered inside the record card
 * and never hoisted into the live headline — and the spec's preserved dissent carries a SECONDARY
 * FLIP: any read where a reader quotes a remembered figure as CURRENT drops the record to the
 * identity triple alone. An enum cannot be misread as a current dollar; a `$412,900` can. No
 * balance, no delta, no survival fraction is persisted here — by construction, not by discipline.
 *
 * WHY THE ERA RIDES THE RECORD AND NOT JUST THE SCENARIO. `scenarioFromDraft` RE-MINTS every
 * vintage stamp at every save, so the scenario's stamps describe the LAST SAVE, not the solve.
 * A plan whose recommendation was found under old brackets and then re-saved after a bracket
 * change would read "no clock fired" while the remembered verdict was priced under superseded
 * rules — the constant-blind-fingerprint hole one level up, and the calm-but-wrong sin.
 * `savedRecommendation.ts` compares THIS era, never the scenario's.
 */
export interface SavedRecommendationV3 {
  /** The epoch-DAY the record was minted (the same finite-integer unit + range gate as
   *  {@link CurrentScenario.savedAt} — DND 009, insight 046: an epoch-MILLISECOND value here is a
   *  finite integer that silently reads as year ~55000). DELIBERATELY NOT `scenario.savedAt`:
   *  that stamp re-mints on every re-save, so a household that edits its budget and re-saves
   *  would see its recommendation's age reset to today while the ranking behind it aged. */
  readonly mintedAt: number
  /** The `SolverRunFingerprint` of the remembered run — an OPAQUE identity string, compared with
   *  `===` and NEVER parsed (the engine owns its format and versions it with its own embedded
   *  schema tag, precisely so an old persisted value can never spuriously match a new recompute).
   *
   *  TYPED AS A PLAIN `string`, AND NOTHING ANYWHERE NARROWS IT (the honest limitation — swept at
   *  the F-pass, insight 087: this doc used to claim "the store's trichotomy binds the two by
   *  passing a real `SolverRunFingerprint` in", which is FALSE). The engine's alias is
   *  `export type SolverRunFingerprint = string` (`solverRunFingerprint.ts`) — a BARE alias, not a
   *  branded/nominal type — so passing one into `deriveSavedRecommendationStatus` narrows nothing:
   *  an S5 writer that persisted a `candidateId`, a seed, or any other opaque engine string here
   *  would COMPILE, LINT, and leave every trichotomy arm GREEN (both operands would simply be
   *  strings that never match, so the record would read `inputs-changed` forever — a silent,
   *  permanent, un-re-presentable memory with no named reason anywhere).
   *
   *  WHAT S5 MUST DO ABOUT IT, since the type cannot: mint this from the COMMITTED
   *  `SolveAnswer.fingerprint` (`memoryModel.ts` — the committed arm carries it, and since the
   *  2026-09-03 edit-time kill the pending arm does too; produced by the private `fingerprintOf` at
   *  `:698`) — the identity of the run this record actually describes — and NEVER from a fresh
   *  recompute taken at save time. The trichotomy's `freshFingerprint` is the OTHER operand,
   *  `MemoryModel.currentDraftFingerprint()` (`memoryModel.ts:976`): what the draft WOULD solve
   *  now. The two are equal at the mint and diverge afterwards, and that divergence IS the mechanism
   *  — so minting from the fresh side instead would stamp the record with inputs the recommendation
   *  was never computed against, which on a stale draft is a calm-but-wrong memory rather than a
   *  detectable one. Pin it with a test that round-trips a REAL built fingerprint through
   *  mint → encode → decode → `deriveSavedRecommendationStatus` and asserts `current` (the
   *  producer's-output bind, insights 080/081). A shared-side re-derivation is unavailable by layer
   *  law, so the bind must be a TEST — it cannot be a type.
   *
   *  (An earlier draft of this note instructed S5 to mint from `buildSolverRunFingerprint(...)` — a
   *  symbol that has never existed anywhere in this repo. Insight 087: a phantom pointer sends its
   *  reader hunting for a seam that was never missing.) */
  readonly fingerprint: string
  /** The ranking-CODE version the run was solved under (`SOLVER_CODE_VERSION`) — a monotone
   *  integer ≥ 1. Compared with `!==`, never `<`: a record from a NEWER build (a vault written
   *  by a later build, opened by this one) is equally un-re-presentable, because THIS build's
   *  code cannot reproduce that ranking. Fail-closed in both directions. */
  readonly solverCodeVersion: number
  /** The Tier-2 goal the run ranked for. Persisted on the RECORD as well as the scenario
   *  because the scenario's `chosenGoal` is live and editable: a household that flips the goal
   *  picker after saving must not have its old record silently re-labelled with the new goal. */
  readonly goal: RecommendationGoal
  readonly action: SavedRecommendationActionV3
  readonly verdict: SavedRecommendationVerdictV3
  readonly era: SavedRecommendationEraV3
}

/** WHAT WAS RECOMMENDED — the crowned arm, flattened.
 *
 *  THE CONVERSION RIDES SINCE SCHEMA VERSION 6 (`rothConversion`, the workbench plan's KTD16): the
 *  rail runs the recommendation as a what-if (R22), so the record must carry the whole plan the
 *  winner converts, window included — `candidateId` embeds only the amount, inside an id that is
 *  OPAQUE and never parsed (below). Conversion candidates rank live since 2026-07-19 (Part B went
 *  `'trended'`), so a crowned arm CAN carry a real `RothConversionPlan`; a crown that converts nothing
 *  carries the explicit none, never an absent key. A record minted before version 6 lacks the field
 *  (absent = not recorded, never "converts nothing"). */
export interface SavedRecommendationActionV3 {
  /** The `solverCandidateId` of the winning arm — OPAQUE, never parsed into its parts (the
   *  engine owns that grammar; a shared-side parser would be a second producer to drift). */
  readonly candidateId: string
  readonly policy: DrawdownPolicy
  /** REQUIRED iff `policy === 'custom'` — the codec enforces the biconditional in BOTH
   *  directions (the {@link CurrentScenario.drawdownOrder} precedent): a 'custom' action with no
   *  order names nothing, and an order riding a named policy would silently NOT govern. */
  readonly drawdownOrder?: readonly DrawdownOrderKey[]
  /** The winner's Roth conversion plan, copied off the committed solve's winning arm
   *  (`savedRecommendationMint.ts`): the plan itself, or the explicit none when the crown converts
   *  nothing. OPTIONAL only because a record minted before schema version 6 lacks it; every mint since
   *  writes it. A version-6 field: a record whose plan carries a lower label and this key drops at
   *  decode (no build writing that label writes it). */
  readonly rothConversion?: RothConversionChoiceV6
}

/**
 * THE REMEMBERED VERDICT — enumerated, never a dollar (see the interface header).
 *
 * THE GRADE'S DECISION AXIS IS **NOT** STORED HERE, DELIBERATELY (the F-pass ruling). It is a PURE
 * FUNCTION of two fields this record already carries: the engine's own
 * `gradeAxisFor(goal, surplusRegime)` (`@engine/solver/solve`) is the axis's SOLE producer, and
 * `solve.ts` is its only call site. Persisting the output beside its two inputs made 8 of the 12
 * (goal, surplusRegime, axis) triples REPRESENTABLE-BUT-IMPOSSIBLE — a decoder verified
 * `goal:'leave-more'` + axis `'pay-less-tax'` + `surplusRegime:false` into a valid vault, which
 * would let a card say "just do it" on the pay-less-tax axis about a run graded on SURVIVAL. The
 * card derives the axis at render through `gradeAxisFor` instead: fidelity over duplication, the
 * same law that keeps the per-year conversion vector out of the vault. A derived value stored
 * beside its inputs is not redundancy — it is a second producer that can disagree with the first.
 */
export interface SavedRecommendationVerdictV3 {
  /** The calibrated grade. ABSENT = the grade was WITHHELD (the B-family floor refusal, or no
   *  runner-up to grade against) — absence IS the sentinel (burned/062), never a defaulted
   *  'coin-flip', which would fabricate a reading the run never made. */
  readonly grade?: SavedRecommendationGrade
  /** The grade's own qualifier (`GradeResult.subTenthCollapse`): the winner's advantage over the
   *  runner-up cleared every band but rounds below one display tenth. Recorded with the grade; no
   *  surface routes on it since milestone 2's review, round 3 (`recommendationView.ts`: it never
   *  compares the household's plan, and the hero is a dollar delta against that plan).
   *
   *  PRESENT **IFF** `grade` IS PRESENT — the codec enforces the biconditional in BOTH directions
   *  (the `action.drawdownOrder`-iff-`custom` idiom in the same file, and the
   *  `MedicareExtrasEntryV3` precedent). It lives INSIDE the engine's `GradeResult`
   *  (`gradeCalibration.ts`), so `{ subTenthCollapse: true }` with no grade is UNPRODUCIBLE — and
   *  a required boolean would force the withheld arm's writer to invent a `false`, which is
   *  precisely the structurally-dormant disclosure fed from an empty default that solve.ts's
   *  phasing law forbids ("the figure and its disclosure land TOGETHER"). Absent grade ⇒ no
   *  qualifier to make; present grade ⇒ the qualifier ships with it. */
  readonly subTenthCollapse?: boolean
  /** The winner IS the conventional prior — the no-change routing signal (R25). Persisted
   *  because "we looked and your current strategy already wins" is a DIFFERENT remembered
   *  verdict from "switch to this", and the card must not re-tell it as a switch. */
  readonly noChange: boolean
  /** The 10/10 → surplus pivot signal: the run was decided on the surplus goal rather than
   *  Tier 1's full-plan survival. Persisted for the same reason as `noChange` — it changes what the
   *  remembered sentence MEANS, not merely how it looks. It is ALSO half of the axis derivation
   *  above (`gradeAxisFor(goal, surplusRegime)`), so it must never be re-derived record-side. */
  readonly surplusRegime: boolean
  /**
   * DID THE LIVE SURFACE REFUSE TO MAKE A DOLLAR CLAIM AT ALL? — the no-DOLLAR compose register.
   *
   * WHY IT CANNOT BE RE-DERIVED FROM THIS RECORD, which is the whole reason it is a stored field.
   * Its producer is `recommendationView.ts`:
   *     `const noDollar = isNoChange || !winnerDisplaysAhead || deltaCollapsesToZero`
   * Only the first disjunct (`noChange`) is reconstructible here. The other
   * two are read off seed-B headline figures — the winner's and the no-action baseline's — that
   * this record DELIBERATELY does not carry (no remembered dollars; see the interface header). So
   * a record minted from a display-INVERSION run, or from a delta that formats to `'0'`, would be
   * BYTE-IDENTICAL to a record minted from a live "switch to taxable-first, keeps ~$41k more"
   * surface. The card would then re-tell as an ACTIVE switch a run whose own live surface refused
   * to claim any switch at all — an overstatement in the calm-but-wrong direction.
   *
   * IT MUST BE COPIED FROM THE VIEW'S OWN `noDollar` AT MINT (S5), NEVER RE-COMPUTED. Insight 081
   * is binding: single-sourcing by re-deriving a producer's inputs forks at that producer's first
   * early return — and `recommendedView` has several. The mint reads the composed view's register
   * (`mode === 'no-change'`), it does not re-run the predicate. It carries NO dollars: it is one
   * bit saying "the live surface spoke in the no-dollar register", nothing about magnitude.
   */
  readonly noDollarRegister: boolean
}

/**
 * THE ERA THAT PRICED THE REMEMBERED RUN — a snapshot of the five vintage-bearing fields
 * `deriveStaleness` compares, taken at MINT time and frozen there.
 *
 * **ALL FIVE ARE REQUIRED.** This is the one place the scenario-level stamps' famous
 * "absent = NOT-COMPARABLE, keep that clock quiet" contract DOES NOT TRANSPLANT, and the reason
 * is a premise, not a preference:
 *
 *  - THE SCENARIO'S contract has a real population. A pre-U13 vault legitimately PREDATES the
 *    stamps: it was written by a build that had no `taxVintageDetail` to write, so absence there
 *    means "this vault cannot describe a delta it never stamped", and judging it against a stamp
 *    it never carried would be fabricating a comparison. Quiet is the honest answer.
 *  - THE RECORD IS BORN AT U17, AFTER ALL FOUR STAMPS ALREADY EXIST, and its ONLY minter
 *    (`scenarioFromDraft`, which writes every one of the four unconditionally at every save, plus
 *    the S5 gesture that reads them off that same scenario) can always supply all five. There is
 *    NO population of legitimately-stampless records. Absence can therefore only ever be a MINTER
 *    BUG — and it fails OPEN in the cardinal-sin direction.
 *
 * WHAT FAILING OPEN LOOKED LIKE (the defect this requirement closes). Every `deriveStaleness`
 * clock is gated on `saved… !== undefined`, so a record carrying `{ appDefaultVersion }` ALONE
 * pins `rulesMoved: false` FOREVER: the trichotomy's conjunct 3 would answer "no rules moved"
 * however far tax / healthcare / state-tax / date law had drifted, and the record would re-present
 * as CURRENT. Conjunct 1 cannot backstop it — `solverRunFingerprint` EXCLUDES the constant
 * vintages BY DESIGN (its own header says so), which is the entire reason conjunct 3 exists.
 *
 * SO A RECORD THAT CANNOT CARRY ITS ERA IS REFUSED AT THE CODEC AND DROPS VIA THE NON-FATAL ATOM
 * — fail-CLOSED, matching conjunct 1's own treatment of the unanswerable case
 * ('inputs-unavailable': an identity question we cannot answer is never answered "yes"). The
 * household loses a memory; it never gets a stale ranking spoken in the present tense.
 *
 * (The overlay in `savedRecommendation.ts` writes all five keys through a
 * `Required<Pick<CurrentScenario, keyof SavedRecommendationEraV3>>` literal, so omitting one — or
 * re-optionalizing one here — is a COMPILE error rather than a silently-quiet clock.)
 */
export interface SavedRecommendationEraV3 {
  readonly appDefaultVersion: string
  readonly taxVintageDetail: TaxVintageV3
  readonly stateTaxVintage: StateTaxVintageV3
  readonly healthcareVintage: HealthcareVintageV3
  readonly dateVintage: DateVintageV3
}

/** The kinds of long-term care a person's card can hold (schema version 25). The first three fill in a national yearly
 *  cost the household can change (`src/intake/referenceData.ts`); `own` is a figure of their own. The kind is a label on
 *  the saved dollars: the engine reads the dollars and the years. The kind reaches a run only through the card's boxes
 *  ({@link CareHomeChanges}), as whether the care is in a care home. */
export const LONG_TERM_CARE_KINDS = ['home', 'assisted-living', 'nursing-home', 'own'] as const
export type LongTermCareKind = (typeof LONG_TERM_CARE_KINDS)[number]
/** The kinds that are a care home, where a person no longer lives at home. Home care is not one, and neither is `own`: B9
 *  does not know what kind of care that is. */
export const CARE_HOME_KINDS = ['assisted-living', 'nursing-home'] as const satisfies readonly LongTermCareKind[]
/** Every value a saved entry's `kind` can hold: no cost, or a kind of care. The codec's one vocabulary for it, so a kind
 *  added later is a recorded change (§7.3 rule (b): an older copy calls a kind it does not know "damaged"). */
export const LONG_TERM_CARE_ENTRY_KINDS = ['none', ...LONG_TERM_CARE_KINDS] as const

/** One person's long-term care answer as saved (schema version 25): no care cost, or a kind of care, its yearly cost in
 *  today's dollars (above $0) and how many of that person's last years it lasts ({@link CARE_YEARS_MIN} to
 *  {@link CARE_YEARS_MAX}, whole). */
export type LongTermCareEntryV25 =
  | { readonly kind: 'none' }
  | { readonly kind: LongTermCareKind; readonly yearlyCost: number; readonly years: number }

/** The long-term care card's boxes (schema version 34): what changes at home once everyone still living is in a care home.
 *  Present only with a box on. */
export interface CareHomeChanges {
  /** Their retirement expenses stop. `true` or absent, never `false`. */
  readonly stopsLiving?: true
  /** Their home sells, to help pay for care. Never beside a home sale in `oneTimeInflows`: a plan counts one. */
  readonly homeSale?: CareHomeSale
}

/** The home sold when care begins, as saved: a dated sale's answers ({@link OneTimeHomeSale}) less its name and year. */
export interface CareHomeSale {
  /** What it would sell for today after fees, above $0. */
  readonly soldForReal: number
  /** What is kept to invest, in today's dollars, at most what it sells for. */
  readonly amountReal: number
  /** What was paid, in its own dollars. */
  readonly paidDollars: number
  readonly mainHome: boolean
}

/** When a life insurance policy ends (schema version 41): never; at an age of theirs; or when they stop working (cover from a
 *  job). */
export const LIFE_POLICY_ENDS = ['never', 'age', 'work'] as const
export type LifePolicyEnds = (typeof LIFE_POLICY_ENDS)[number]
/** The last age a policy can end at, the life tables' own last (`SURVIVAL_MAX_AGE`): a calendar year entered as an age would
 *  otherwise pay in every future. */
export const LIFE_POLICY_AGE_MAX = 119

/** One person's life insurance policy, as saved (schema version 41). A policy that has already ended is legal: a birthday or a
 *  stop on another card ends one, and the run then counts nothing for it. */
export interface LifePolicy {
  /** What it pays, in the dollars printed on it, above $0. */
  readonly amount: number
  readonly ends: LifePolicyEnds
  /** The whole age it ends at, 1 to {@link LIFE_POLICY_AGE_MAX}. Present exactly where `ends` is `'age'`. */
  readonly endsAtAge?: number
  /** Whether the other one of them gets the money. A policy that pays someone else is kept as his answer and never run. */
  readonly paysOther: boolean
}

/** The three user-forkable arms of the Medicare-extras payment fork plus the honest
 *  persisted hole. Discriminated on `kind` with codec-enforced biconditionals:
 *  `monthly` iff 'entered'; `adoptionVintage` iff 'typical'. */
export const MEDICARE_EXTRAS_KINDS = ['none', 'entered', 'typical', 'unanswered'] as const
export type MedicareExtrasKind = (typeof MEDICARE_EXTRAS_KINDS)[number]

/** One person's Medicare-extras fork answer (the ask-for-Medicare-extras unit). */
export interface MedicareExtrasEntryV3 {
  /** 'none' = "I pay ~nothing beyond Part B" (the Medicare-Advantage arm — an AFFIRMED $0,
   *  honest); 'entered' = "I pay $X/mo" (own dollar in `monthly`); 'typical' = "not sure —
   *  use a typical figure" (an EXPLICIT adoption, era-stamped in `adoptionVintage`);
   *  'unanswered' = asked, not answered (funds the typical, carries NO adoption stamp —
   *  the system never fabricates an adoption the user didn't make). */
  readonly kind: MedicareExtrasKind
  /** The person's own combined monthly Part D / Medigap / MA premium (real $).
   *  PRESENT iff `kind === 'entered'` (codec biconditional). */
  readonly monthly?: number
  /** The typical-figure era adopted (`medicareExtrasTypical.value.vintage` at adoption
   *  time — F2's saved-era key; NEVER re-derived from `value == current-typical`, the
   *  appDefaults inversion trap). PRESENT iff `kind === 'typical'` (codec biconditional). */
  readonly adoptionVintage?: string
}

/** The two ways a household answers W (the pay check's KTD4): `confirmed` — "yes, the quote is
 *  what a working year costs" — or `entered`, a figure of its own. A closed vocabulary: build 2's
 *  surplus answer gets its own top-level key, never a new kind here. */
export const WORKING_YEAR_COST_KINDS = ['confirmed', 'entered'] as const
export type WorkingYearCostKind = (typeof WORKING_YEAR_COST_KINDS)[number]

/** Which state income tax W was asked to hold, persisted with the answer (KTD18) so a change of
 *  state is never silent: `agi-derived` (NC's kind — the tool charges it on pay, so W leaves it
 *  out), `class-based` (PA's kind — the tool does not, so W keeps PA's tax on pay in), `none` (no
 *  state income tax), `unpriced` (a state the tool does not price, or none answered — W keeps it
 *  in). A shared-leaf vocabulary, deliberately NOT the engine's `StateBaseSystem` names; the
 *  mapping lives in `src/intake/workingYearQuote.ts`, exhaustive over the engine's type. */
export const WORKING_YEAR_STATE_TAX_READINGS = ['agi-derived', 'class-based', 'none', 'unpriced'] as const
export type WorkingYearStateTaxReading = (typeof WORKING_YEAR_STATE_TAX_READINGS)[number]

/** One line of an itemized working year (schema version 22, his sit-down's note 30). A budget line's first fields and no
 *  more: the engine charges every working year the same total, so a line has no kind, years, repeat or rate of its own. */
export type WorkingCostLineV22 = Pick<BudgetLineItem, 'category' | 'label' | 'annualAmountReal' | 'amountPeriod'>

/** What they spend while either works, line by line (schema version 22): at least one line, and the medical costs they pay
 *  themselves in a box of their own (annual real $, 0 is an answer), as on Retirement expenses. */
export interface WorkingCostItemizedV22 {
  readonly lines: readonly WorkingCostLineV22[]
  readonly medicalReal: number
}

/** A working year's cost not finished yet (added inside schema version 23, with no step; his sit-down's note 34): what the
 *  card's boxes hold so far, so a typed list is never lost to a figure he has to look up. Every figure is the year's.
 *  NOT AN ANSWER: `workingYearCost` stays ABSENT beside it, so the answer waits, and nothing may read it as a figure. A
 *  finished answer wins: the write that lands one drops this, and a plan holding both (a copy from before this field
 *  finished the card) reads the answer. Read through `startedWorkingCost` (`src/intake/workingCostStarted.ts`), never raw. */
export interface WorkingYearCostStartedV23 {
  /** The boxes' unit; each line has its own. */
  readonly entryPeriod: SpendEntryPeriod
  /** One figure: what they spend. Never beside `lines` or `medicalReal`, the line-by-line parts. */
  readonly spendingReal?: number
  readonly lines?: readonly WorkingCostLineV22[]
  readonly medicalReal?: number
  readonly premiumsReal?: number
  /** Schema version 43, as the finished answer's own; never without `premiumsReal`. */
  readonly pretaxPremiumsByPerson?: readonly number[]
}

/** The persisted W answer (KTD4), discriminated on `kind`. Both figures are ANNUAL real dollars,
 *  > 0 and ≤ the engine's dollar ceiling (codec-enforced). A real union, unlike the extras
 *  entry's loose interface: the draft never holds a figure-less `entered` (the type-a-figure
 *  choice lives in component state until a valid figure commits). */
export type WorkingYearCostV3 =
  | {
      readonly kind: 'confirmed'
      /** The quote the household said yes to (annual real $), kept so a later move of the
       *  quote's inputs reads as stale (KTD21), never silent. */
      readonly quotedReal: number
      readonly stateTaxReading: WorkingYearStateTaxReading
    }
  | {
      readonly kind: 'entered'
      /** The household's own figure (annual real $). */
      readonly amountReal: number
      /** The unit the figure was typed in — display only; the figure is already annual. */
      readonly entryPeriod: SpendEntryPeriod
      /** The health premiums inside {@link amountReal} (annual real $; schema version 20, his sit-down's note 19): the
       *  card asks what they spend and their premiums apart and stores the sum, so the engine reads `amountReal` alone.
       *  0 is an answer. ABSENT = never asked apart (a figure from before version 20), never 0. Always below
       *  `amountReal` (the spending part is above $0; codec-enforced), and never beside `keptOverQuoteReal`: an answer
       *  given in two parts was typed, not kept from a yes. */
      readonly premiumsReal?: number
      /** How much of {@link premiumsReal} comes out of each person's pay before tax, by person (annual real $; schema version
       *  43): taken off that worker's pay for income tax and payroll tax (26 U.S.C. §§106, 125, 3121(a)(5)(G)), and never off
       *  `amountReal`, which holds the premium as money out. Together at most `premiumsReal` (codec-enforced, to half a cent),
       *  and never without it. ABSENT = not answered: B9 taxes that pay, as it always did. A part above $0 is on file. */
      readonly pretaxPremiumsByPerson?: readonly number[]
      /** The spending inside {@link amountReal}, line by line (schema version 22, his sit-down's note 30). The engine reads
       *  `amountReal` alone, and the lines, the medical costs and `premiumsReal` add up to it (codec-enforced; the one sum
       *  is `workingCostParts.ts`), so every writer that moves the total moves a part with it or drops this. ABSENT = one
       *  figure. Never without `premiumsReal`. */
      readonly itemized?: WorkingCostItemizedV22
      readonly stateTaxReading: WorkingYearStateTaxReading
      /** THE KEEP STAMP (build 2's KTD10, R13): present iff this figure is a stale YES the household
       *  KEPT through the stale note's door, rather than one it typed. Its value is the quote the stale
       *  note showed at that keep (annual real $; the quote it had said yes to where no quote was left
       *  to show), > 0 and ≤ the engine's dollar ceiling (codec-enforced). A kept figure goes stale when
       *  today's quote rises ABOVE THE FIGURE: it was a yes to the spending once, so a later rise in the
       *  spending past it must say so (the "can look better than it is" side), where a typed figure is
       *  never staled on a quote the household never saw (the register entry's ⚑ NEGATIVE).
       *
       *  ABSENT = typed (or kept by a copy built before U5, a group with no saves in it). Every writer
       *  states the stamp's fate (`src/intake/workingYearQuote.ts`): only a keep that converts a
       *  `confirmed` answer mints it; a keep or a re-tap of an `entered` figure, and a unit tap, carry it
       *  forward; a typed figure drops it. The name is bound (KTD10): never `quotedReal`,
       *  `amountReal` or `entryPeriod`, each of which a version-4 copy built before U5 refuses or reads
       *  on this kind — under a new name every version-4 codec tolerates it as an unknown key. */
      readonly keptOverQuoteReal?: number
    }

/** The three replies to build 2's left-over question (KTD1): "All of it goes into savings or
 *  investments" (`saved`), "Spent, or kept as cash" (`spent`), "Some of it, or not sure"
 *  (`not-sure`). A closed vocabulary whose spellings bind from the first real save (§7.3's newer
 *  reader's half: a vocabulary never loses a value). The fourth state, unanswered, is the field's
 *  ABSENCE, never a token here. No name says "surplus": that word already names the spine seed
 *  `surplus`, `surplusRegime` and the Tier-2 goal. */
export const WORKING_YEAR_LEFT_OVER_KINDS = ['saved', 'spent', 'not-sure'] as const
export type WorkingYearLeftOverKind = (typeof WORKING_YEAR_LEFT_OVER_KINDS)[number]

/** The persisted left-over answer (KTD1, R2), discriminated on `kind` — an object union like W's,
 *  so a field added later is additive. `saved` records the whole-dollar year-0 Left over it was
 *  given against: an integer from 1 to the codec's `MAX_REAL_DOLLAR` (the engine's
 *  `ENGINE_MAX_DOLLAR`; `src/shared` may not import the engine), so one answer consents to one
 *  figure and a bare "saved" can never re-bind silently to a larger left over (Key Decisions).
 *  `spent` and `not-sure` record no figure (codec-enforced, both directions). Named for the
 *  version that introduced it: it is the one field version 5 added to the v3 generation. */
export type WorkingYearLeftOverV5 =
  | {
      readonly kind: 'saved'
      /** The printed year-0 Left over the household chose "All of it" against (whole real $). */
      readonly quotedReal: number
    }
  | { readonly kind: 'spent' }
  | { readonly kind: 'not-sure' }

// ---------------------------------------------------------------------------
// Schema version 6 — gap 2's saved shapes (the workbench plan `docs/plans/5-workbench-plan.md`,
// KTD16 and KTD18, U9). Written once, here; U14 writes the apply arms against these types. Every
// vocabulary below binds from the first real save (§7.3's newer reader's half: never lose a value).
// ---------------------------------------------------------------------------

/** A Roth conversion choice: the plan itself, or the explicit none. One shape for the saved
 *  recommendation's action and for the Roth lever, so U19's convert-to-a-line mode is one change to
 *  {@link RothConversionPlan} for both (KTD16). `none` is a real answer ("converts nothing"), never the
 *  absence of one; the plan arm carries a meaningful plan (amount > 0, or a line from the closed list since
 *  schema version 13 — the codec's plan check). */
export const ROTH_CONVERSION_CHOICE_KINDS = ['none', 'plan'] as const
export type RothConversionChoiceKind = (typeof ROTH_CONVERSION_CHOICE_KINDS)[number]
export type RothConversionChoiceV6 =
  | { readonly kind: 'none' }
  | { readonly kind: 'plan'; readonly plan: RothConversionPlan }

/** The nineteen lever kinds a kept what-if can hold (KTD15, KTD16; `inherited-pace` joined at schema
 *  version 7, U13; `one-time-inflow` at version 11, the one-time what-if build's U3; `spending-style` at version 15, the
 *  reacting-spending plan's U5; `stock-fall` at version 19, U21; `later-stop`, `new-income` and `new-account` at version
 *  24, his build menu's what-if pair; `loan` and `new-loan` at version 27; `new-purchase` at
 *  version 35; `set-withdrawals` at version 47): the choices still open. A CLOSED vocabulary — every home that chooses by kind
 *  is an exhaustive `Record<WhatIfLeverKind, …>` (insight 147), so a kind added later fails to
 *  compile in each one. */
export const WHAT_IF_LEVER_KINDS = [
  'stop-year',
  'spending',
  'deposits',
  'mix',
  'roth',
  'withdrawal-order',
  'claim-age',
  'aca-subsidy',
  'inherited-pace',
  'one-time-inflow',
  'spending-style',
  'stock-fall',
  'later-stop',
  'new-income',
  'new-account',
  'loan',
  'new-loan',
  'new-purchase',
  'set-withdrawals',
] as const
export type WhatIfLeverKind = (typeof WHAT_IF_LEVER_KINDS)[number]

/** What a spending lever does: add, replace or remove one whole budget line (by its id), or set the
 *  one-figure total of a household with no itemized budget. */
export const WHAT_IF_SPENDING_OPS = ['add', 'replace', 'remove', 'total'] as const
export type WhatIfSpendingOp = (typeof WHAT_IF_SPENDING_OPS)[number]

/** What a one-time lever does to the item it names (schema version 11; the one-time what-if plan's KTD1): leave it
 *  out (the what-if runs as if the item were deleted), or move it to another calendar year. Persisted forever once a
 *  real save carries them (§7.3's newer reader's half). */
export const WHAT_IF_ONE_TIME_OPS = ['leave-out', 'move'] as const
export type WhatIfOneTimeOp = (typeof WHAT_IF_ONE_TIME_OPS)[number]

/** How far a single stock falls in a what-if (schema version 19, U21): by half, or to nothing. Persisted forever once a
 *  real save carries them (§7.3's newer reader's half). */
export const WHAT_IF_STOCK_FALLS = ['half', 'zero'] as const
export type WhatIfStockFall = (typeof WHAT_IF_STOCK_FALLS)[number]

/** Who works longer in a what-if (schema version 24): the plan's own answer in the plan's own shape (insight 167), years
 *  counted from the first stop, or the explicit "neither" (a real answer, the Roth lever's shape). Persisted forever once
 *  a real save carries them (§7.3's newer reader's half). */
export const WHAT_IF_LATER_STOP_KINDS = ['together', 'later'] as const
export type WhatIfLaterStopKind = (typeof WHAT_IF_LATER_STOP_KINDS)[number]
export type WhatIfLaterStopV24 = { readonly kind: 'together' } | { readonly kind: 'later'; readonly laterStop: LaterStopV23 }

/** An income a what-if adds (schema version 24): {@link IncomeStream}'s own shape, so Apply writes it unchanged, which is
 *  why its id is required here (an added stream lands in the plan with the id it was kept under, and a second run on
 *  that plan is refused by name, never counted twice). */
export type WhatIfIncomeStreamV24 = IncomeStream & { readonly id: string }

/** An account a what-if adds (schema version 24): {@link EnteredAccount}'s own shape with its id required, for the same
 *  reason. It opens at $0 and takes deposits only: an opening balance would be money the household doesn't have. So it
 *  carries its mix as typed (`manualBlend`), a balance of 0, and never a ticker, lines, 1099 figures or inherited facts
 *  (codec-enforced). */
export type WhatIfAccountV24 = EnteredAccount & { readonly id: string; readonly valueToday: 0; readonly manualBlend: TickerClassification }

/** The set withdrawals of a what-if (schema version 47): the plan's own list, never empty, or the explicit none. */
export const SET_WITHDRAWALS_CHOICE_KINDS = ['none', 'list'] as const
export type SetWithdrawalsChoice = { readonly kind: 'none' } | { readonly kind: 'list'; readonly list: readonly SetWithdrawal[] }

/** A budget line inside a spending lever: `BudgetLineItem`'s own shape, years counted from the stop
 *  exactly as the plan's lines are (KTD18), so Apply writes it unchanged — which is why its id is
 *  required here (an added line lands in the plan with the id it was kept under). */
export type WhatIfBudgetLineV6 = BudgetLineItem & { readonly id: string }

/** The withdrawal-order lever: the policy, plus the custom order when (and only when) it is custom. */
export type WhatIfWithdrawalOrderV6 =
  | { readonly policy: Exclude<DrawdownPolicy, 'custom'> }
  | { readonly policy: 'custom'; readonly drawdownOrder: readonly DrawdownOrderKey[] }

/**
 * THE ONE TABLE — what each lever kind carries beside its `kind` (KTD16's vocabulary). A mapped type
 * over {@link WhatIfLeverKind}, tied both ways below, so a kind missing here fails to compile.
 *  - `stop-year`: the household's one stop year, as a CALENDAR year (the one calendar value in a
 *    bundle; each run turns it into the date search's offset, the year less `startCalendarYear`, and
 *    refuses one outside the date window — KTD15). Every still-working person stops then.
 *  - `spending`: one lever per target line — add or replace a whole line ({@link WhatIfBudgetLineV6}),
 *    remove one by `lineId`, or the one-figure `total` for a household with no itemized budget. A line
 *    lever re-reconciles the copy's total through the plan's own budget writer (`commitBudgetPatch`).
 *  - `deposits`: per account, by `accountId`, the yearly deposit. The employer match and the employer
 *    HSA dollar are optional OVERRIDES, absent meaning the plan's own fact, so a kept what-if never
 *    freezes an employer figure the household later edits. No left-over field: money no longer
 *    deposited counts as spent (reads low, never rosy); "freed deposits saved" is a filed D7 build.
 *  - `mix`: the household's one stock / bond / cash split, in percent (each ≥ 0, the three summing to
 *    100 — the codec's own rule, stricter than an account mix's positive-sum check). Kept and compared,
 *    never applied (KTD15).
 *  - `roth`: the Roth plan, or the explicit none ({@link RothConversionChoiceV6}).
 *  - `withdrawal-order`: {@link WhatIfWithdrawalOrderV6}.
 *  - `claim-age`: one lever per person not yet claimed, by `personIndex` into `people`.
 *  - `aca-subsidy`: the enhanced-subsidy regime, on or off (`enhanced`) — both are real what-ifs,
 *    unlike the plan's presence-keyed `enhancedSubsidies: true`.
 *  - `inherited-pace` (schema version 7, U13 — offered by U17's tray row): per inherited IRA, by
 *    `accountId`, the pace its withdrawals follow (KTD21).
 *  - `one-time-inflow` (schema version 11, the one-time what-if plan's U3): per one-time item, by its stable
 *    `itemId` (never its place in the list, insight 167), leave it out, or move it to `year`, a CALENDAR year (the
 *    frame the item's own `year` uses). A leave-out carries no year (the codec refuses one; absence never carries a
 *    meaning, DND 009). The apply arm refuses by name what may count money twice or leave a gain untaxed (KTD4).
 *  - `spending-style` (schema version 15, the reacting-spending plan's KTD11): the plan's spending style, a rule with
 *    every setting or the explicit none ({@link SpendingStyleChoiceV15}), the Roth lever's shape. One per plan. It never
 *    carries the hold figure, a fact of the plan the copy keeps as the plan has it (R19).
 *  - `stock-fall` (schema version 19, U21): one company's stock, by its `ticker`, falls today by half or to zero, in
 *    EVERY account that holds it (one company's fall reaches them all). Never a dollar figure or a line's place: the cut
 *    is worked from what the plan holds when the what-if runs (insight 167). Kept and compared, never applied.
 *  - `later-stop` (schema version 24): who works past the first stop, for how many years, at which pay and with which
 *    cover, or neither ({@link WhatIfLaterStopV24}). One per plan. The first stop stays the `stop-year` lever's (or the
 *    plan's own): this lever never holds a calendar year. Runs only while both people work.
 *  - `new-income` (schema version 24): one lever per added stream, by the stream's own `id` ({@link WhatIfIncomeStreamV24}).
 *  - `new-account` (schema version 24): one lever per added account, by the account's own `id` ({@link WhatIfAccountV24}).
 *  - `loan` (schema version 27): one of the plan's loans, by its stable `loanId`, with a higher `monthlyPayment`, an earlier
 *    `payoffYear` (a CALENDAR year, the frame the loan's own uses), or both. Only what changed is held, so a later edit of
 *    the plan's balance or rate reaches it (insight 167); absent means the plan's own, and one of the two is always there.
 *  - `new-loan` (schema version 27): one lever per added loan, by the loan's own `id`, the plan's own record, so Apply writes
 *    it unchanged. Its payments are charged; the money borrowed is spent and never joins savings.
 *  - `new-purchase` (schema version 35): one lever per added purchase, by the purchase's own `id`, the plan's own record, so
 *    Apply writes it unchanged. Its `year` is a CALENDAR year (the frame the record's own uses) and no lever moves it.
 *  - `set-withdrawals` (schema version 47): the whole list, or the explicit none ({@link SetWithdrawalsChoice}), the Roth
 *    lever's shape. One per plan.
 */
export interface WhatIfLeverFieldsV6 {
  readonly 'stop-year': { readonly calendarYear: number }
  readonly spending:
    | { readonly op: 'add' | 'replace'; readonly line: WhatIfBudgetLineV6 }
    | { readonly op: 'remove'; readonly lineId: string }
    | { readonly op: 'total'; readonly annualSpendingReal: number }
  readonly deposits: {
    readonly accountId: string
    readonly annualContribution: number
    readonly employerMatchAnnual?: number
    readonly hsaEmployerAnnual?: number
  }
  readonly mix: { readonly stockPct: number; readonly bondPct: number; readonly cashPct: number }
  readonly roth: { readonly conversion: RothConversionChoiceV6 }
  readonly 'withdrawal-order': WhatIfWithdrawalOrderV6
  readonly 'claim-age': { readonly personIndex: number; readonly claimAge: number }
  readonly 'aca-subsidy': { readonly enhanced: boolean }
  readonly 'inherited-pace': { readonly accountId: string; readonly pace: InheritedPace }
  readonly 'one-time-inflow':
    | { readonly itemId: string; readonly op: 'leave-out' }
    | { readonly itemId: string; readonly op: 'move'; readonly year: number }
  readonly 'spending-style': { readonly choice: SpendingStyleChoiceV15 }
  readonly 'stock-fall': { readonly ticker: string; readonly to: WhatIfStockFall }
  readonly 'later-stop': { readonly choice: WhatIfLaterStopV24 }
  readonly 'new-income': { readonly stream: WhatIfIncomeStreamV24 }
  readonly 'new-account': { readonly account: WhatIfAccountV24 }
  readonly loan: { readonly loanId: string; readonly monthlyPayment?: number; readonly payoffYear?: number }
  readonly 'new-loan': { readonly loan: LoanRecord }
  readonly 'new-purchase': { readonly purchase: PurchaseRecord }
  readonly 'set-withdrawals': { readonly choice: SetWithdrawalsChoice }
}

// Compile-time: the table's keys ARE the kind vocabulary (both directions) — a kind added to the array
// without a row here, or a row with no kind, fails to compile.
type _LeverTableCovers = keyof WhatIfLeverFieldsV6 extends WhatIfLeverKind ? true : never
type _LeverKindsCovered = WhatIfLeverKind extends keyof WhatIfLeverFieldsV6 ? true : never
const _leverTableExhaustive: _LeverTableCovers & _LeverKindsCovered = true
void _leverTableExhaustive

/** One lever: its `kind` and that kind's fields, a closed discriminated union built from the table. */
export type WhatIfLeverV6 = {
  [K in WhatIfLeverKind]: { readonly kind: K } & WhatIfLeverFieldsV6[K]
}[WhatIfLeverKind]

/** One kept what-if (KTD18): a stable id, the household's name for it, and its bundle — at most one
 *  lever per kind and target (codec-enforced). Its levers point at accounts and lines by id. */
export interface KeptWhatIfV6 {
  readonly id: string
  readonly name: string
  readonly levers: readonly WhatIfLeverV6[]
  /** Made after one of the two passed (schema version 49), so its people and figures are one person's. It runs only on a plan
   *  for one, and one without this runs only on a plan for two. */
  readonly madeForOne?: true
}

/** The persisted structured tax vintage (P3·U13 → the controls-surface clock). Keyed on the
 *  two things a real statutory/table change moves: the table year and the legal-basis
 *  sentence (verbatim from the canonical entry — any wording change is a vintage bump, the
 *  `acaStatus` precedent). */
export interface TaxVintageV3 {
  /** The tax year the bracket/deduction tables are keyed to (`TAX_YEAR`). */
  readonly taxYear: number
  /** The legal-basis display sentence, verbatim (`legalBasis.value`). */
  readonly legalBasis: string
}

/** The persisted date-surface vintage (P3·U13 → the fuck-off-date clock). */
export interface DateVintageV3 {
  /** The contribution-limit table year (`CONTRIBUTION_YEAR`). */
  readonly contributionYear: number
  /** The ticker-blend/TDF static-snapshot as-of date (ISO), aggregated across the
   *  classification table (`BLEND_SNAPSHOT_AS_OF`). */
  readonly blendSnapshotAsOf: string
  /** The working-years table's vintage (`WORKING_YEARS_VINTAGE`: payroll tax and the Social
   *  Security earnings test — the pay check's U13). Additive-optional: a save without it is not
   *  comparable, so the clock stays quiet (the healthcare sub-vintage precedent). */
  readonly workingYearsVintage?: string
  /** The yield table's as-of date (ISO; `YIELD_TABLE_AS_OF`, the yearly yield build's KTD12): the date the estimate's
   *  figures describe, moved only when a figure changes. Additive-optional like {@link workingYearsVintage}: a save
   *  without it is not comparable, so the clock stays quiet. Written since schema version 12. */
  readonly yieldTableAsOf?: string
}

/** The persisted state-tax vintage (the state-tax unit → the `controls.stateTaxMoved` clock in
 *  `src/store/staleness.ts`). Each field is one v1-PRICED state's COMPLETE decumulation profile,
 *  JSON-serialized from `STATE_TAX_PROFILES[state]` (itself assembled from the sourced `.value`s
 *  — source-bound, insight 022; a drifted producer is a clock that never fires). Why the whole
 *  profile rather than a current-year rate scalar: the roster's flat rates are HELD FORWARD (the
 *  NC hawk-veto), so a FUTURE pinned step (e.g. NC 3.49%/2030) changes an out-year the household
 *  still prices while leaving the current-year rate untouched — a scalar would MISS it, the
 *  serialized schedule catches it. Why PER-STATE (not one whole-roster digest): the staleness
 *  reader compares ONLY the household's OWN state's field, so an NC rate change never alarms a
 *  PA or FL vault (the alarm-when-fine the staleness header refuses is a lie even in the safe
 *  direction). FL's profile is a constitutional $0 and is byte-identical forever by construction
 *  — an FL vault never stales. All plain strings (DND-009-clean). A stateless/'elsewhere'/unbuilt
 *  household is route-gated OUT of the clock entirely (it prices no state tax — nothing to stale). */
export interface StateTaxVintageV3 {
  /** North Carolina's full decumulation profile (`STATE_TAX_PROFILES.NC`), serialized — the
   *  flat-rate schedule (incl. any future pinned step), standard deduction, and every treatment
   *  flag. Compared ONLY for an `retirementState === 'NC'` household. */
  readonly ncProfile: string
  /** Pennsylvania's full decumulation profile (`STATE_TAX_PROFILES.PA`), serialized. Compared
   *  ONLY for a `retirementState === 'PA'` household. */
  readonly paProfile: string
  /** Florida's decumulation profile (`STATE_TAX_PROFILES.FL`, the constitutional $0), serialized.
   *  Compared ONLY for a `retirementState === 'FL'` household; constant by construction. */
  readonly flProfile: string
}

/** `savedAt` codec range gate (insight 046 — a bare finiteness check would admit an epoch-
 *  MILLISECOND value that silently reads as year ~55000). Epoch-days: 2020-01-01 ≈ 18263,
 *  2100-01-01 ≈ 47482 — generous on both sides of any real save this product can mint. */
export const SAVED_AT_EPOCH_DAY_MIN = 18_263
export const SAVED_AT_EPOCH_DAY_MAX = 47_482

/** The ONE dirty-compare / round-trip normalizer (P3·U13). `scenarioFromDraft` stamps a
 *  fresh `savedAt` on every encode, and its output is BOTH the disk payload AND the
 *  dirty-compare operand (resultSave.ts) — so identity is judged on the scenario MINUS the
 *  wall-time stamp, or an untouched session would read permanently dirty the day after its save.
 *
 *  THE REMAINING KEYS' ORDER IS NOT STABLE, AND NO CONSUMER MAY DEPEND ON IT (this header
 *  asserted the opposite until U17·S3·D5 — swept here rather than left to mislead the next
 *  maintainer, insight 087). The old claim rested on "both operands are codec-decode outputs":
 *  `decodeScenario` is a validated PASS-THROUGH CAST of `JSON.parse`'s output — it CONSTRUCTS
 *  NOTHING, so the order is just the source text's, which nothing pins, and `IntakeApp`'s
 *  persist-seed reconstruction already re-orders one operand.
 *
 *  A DISK-IDENTITY CONSUMER THEREFORE COMPARES {@link scenarioIdentityKey}, NEVER
 *  `JSON.stringify` OF THIS. This function's own contract is only: the same fields, minus
 *  `savedAt`. Deep-equality consumers (`toEqual` in the round-trip guard) are fine as they are —
 *  it is STRING comparison that must go through the canonical key. */
export function scenarioIdentity(scenario: CurrentScenario): Omit<CurrentScenario, 'savedAt'> {
  const { savedAt: _savedAt, ...identity } = scenario
  return identity
}

/**
 * A KEY-ORDER-INSENSITIVE canonical serialization of {@link scenarioIdentity} — the string the
 * dirty/clean compare (resultSave.ts) and any future disk-identity consumer compare with `===`.
 *
 * WHY IT EXISTS (U17 · D5 — a live latent bug, not a tidy-up). The compare used to be a raw
 * `JSON.stringify(scenarioIdentity(a)) === JSON.stringify(scenarioIdentity(b))`, justified in
 * resultSave.ts with *"decodeScenario builds every object."* That justification is FALSE:
 * `scenarioCodec.ts`'s v3 arm is a validated PASS-THROUGH CAST of `JSON.parse`'s output — it
 * constructs nothing. The compare was safe only because `JSON.parse` preserves the source text's
 * key order, which NOTHING pins — and `IntakeApp`'s persist-seed reconstruction already
 * destructures `savedAt` off and re-appends it, moving that key to LAST on ONE operand only.
 * The right fix is to REMOVE the dependency on key order, not to document the accident: a future
 * field-order change in `encodeScenario` would otherwise flip an untouched session to a
 * permanently-dirty badge (or, worse in the other direction, make the two operands incomparable
 * for reasons no test names).
 *
 * ARRAYS KEEP THEIR ELEMENT ORDER, DELIBERATELY. `people`, `budget`, `drawdownOrder`,
 * `incomeStreams`, `enteredAccounts`, `medicareExtrasByPerson` are all order-MEANINGFUL (owner vs
 * spouse, the drawdown sequence, the budget's own line order). Sorting them would make a REAL
 * reorder — swapping which spouse is person 0, re-sequencing the drawdown buckets — compare
 * CLEAN. That is a silent lie in the dangerous direction, on the one badge whose whole job is to
 * tell the truth about the disk.
 *
 * NON-FINITE numbers get a DISTINCT token rather than `JSON.stringify`'s `null` coercion (DND
 * 009): the codec already refuses to decode one, but a normalizer that collapses NaN, Infinity
 * and null onto one encoding would hide a real difference if a hand-built operand ever carried
 * one. `undefined` object values are OMITTED, matching absent ≡ present-undefined (both operands
 * originate from `JSON.parse`, where the distinction cannot exist). The same canonicalization
 * shape as `@engine/validation/solverRunFingerprint`'s `canon` — re-declared, not imported,
 * because src/shared is a leaf that must not import the engine (the {@link MAX_REAL_DOLLAR}
 * precedent); the two serve different consumers and are not required to agree byte-for-byte.
 */
export function scenarioIdentityKey(scenario: CurrentScenario): string {
  return canonicalIdentityToken(scenarioIdentity(scenario))
}

/** {@link scenarioIdentityKey}'s recursive worker: plain objects rebuild with SORTED keys, arrays
 *  keep element order, every primitive carries a TYPE PREFIX so a number, a numeric-looking
 *  string and a boolean can never share an encoding at the same position. */
export function canonicalIdentityToken(v: unknown): string {
  if (v === null) return 'N'
  if (v === undefined) return 'U'
  switch (typeof v) {
    case 'number':
      // `x` is the non-finite token: JSON.stringify would emit `null` for NaN/Infinity and
      // collapse three distinct values onto one encoding (DND 009's silent-null trap).
      return Number.isFinite(v) ? `n${v}` : `x${String(v)}`
    case 'boolean':
      return v ? 'bT' : 'bF'
    case 'string':
      return `s${JSON.stringify(v)}`
    case 'object': {
      if (Array.isArray(v)) return `[${v.map(canonicalIdentityToken).join(',')}]`
      const o = v as Record<string, unknown>
      const keys = Object.keys(o)
        .filter((k) => o[k] !== undefined)
        .sort()
      return `{${keys.map((k) => `${JSON.stringify(k)}=${canonicalIdentityToken(o[k])}`).join(',')}}`
    }
    default:
      // functions / symbols / bigint never survive a JSON round-trip, so a decoded scenario can
      // never carry one — reaching here means a caller handed us something that never came off
      // disk. Loud, never a silently-equal encoding.
      throw new Error(
        `[canonicalIdentityToken] non-serializable value of type ${typeof v} — an identity key is over plain data only (scenarioIdentityKey, draftIdentityKey, bufferMoved)`,
      )
  }
}

/** The persisted healthcare vintage (P3·U11 → read by U13). Each field is a compact,
 *  purpose-built value copied from its OWN canonical constant (per-figure provenance —
 *  insight 022; never one citation blanketing the family): a change in any one is a vintage
 *  bump U13 can name. All plain finite numbers/strings (DND 009). */
export interface HealthcareVintageV3 {
  /** The newest coverage year of the marketplace rows and the printed Part B premium (`COVERAGE_YEAR`). The Medicare
   *  surcharge table is dated by its own `irmaa.billYear`, which no stamp carries. */
  readonly coverageYear: number
  /** The ACA legislative regime sentence, verbatim from the canonical entry
   *  (`acaEnhancedSubsidyStatus.value.regime2026`) — any wording change is a regime bump. */
  readonly acaStatus: string
  /** The date the legislative status was last verified (`…verifiedOn`, ISO date string). */
  readonly acaVerifiedOn: string
  /** The HHS poverty-guidelines year the FPL denominators come from (prior-year rule). */
  readonly fplGuidelineYear: number
  /** The IRMAA top-tier freeze horizon (`irmaa.topTierFrozenThrough` — re-indexes after;
   *  the frozen-vs-live split a maintainer must not "helpfully" index early, insight 022). */
  readonly irmaaTopTierFrozenThrough: number
  /** The standard Part B monthly premium (an annually-moving figure — a cheap, precise
   *  proxy for the whole CMS vintage). */
  readonly partBStandardMonthly: number
  /** The Medicare-extras typical's era string (`medicareExtrasTypical.value.vintage`).
   *  ADDITIVE-OPTIONAL (a pre-extras-unit stamp lacks it — absent = not-comparable, quiet;
   *  the staleness reader never coerces absence to "unchanged"). The extras-typical clock
   *  additionally gates on the vault actually having a typical-EXPOSED member (any fork
   *  entry not 'entered'/'none', or the field absent) — a household of entered dollars
   *  does not care that the typical moved. */
  readonly medicareExtrasTypicalVintage?: string
  /** The Part-B cost-trend table's era string (`medicareCostTrend.value.vintage` — the trend
   *  sourcing unit). ADDITIVE-OPTIONAL (a pre-trend stamp lacks it — absent = not-comparable,
   *  quiet; never coerced to "unchanged"). A Trustees-edition adoption mints a new vintage and
   *  fires the clock on every vault saved under the old table BY DESIGN (the extras-2026b
   *  precedent). NOT every run, though: `partBPricingByT` is built only under
   *  `healthcareEnabled && taxEnabled` (`taxOverlay.ts`), so a run that built no healthcare
   *  overlay re-prices nothing under a new edition — the staleness compare carries that exposure
   *  gate (`staleness.ts`, U17 §S4, insight 087; this clause used to claim "no exposure gate"). */
  readonly partBTrendVintage?: string
}

/** The exhaustive v3 field set — U8's `checkV3Fields` checklist (burned/063: the
 *  codec arm iterates THIS list, so a field added to the interface cannot
 *  silently skip validation — it fails the compile-time tie below first).
 *  Versions 6 to 8 carry this set less `oneTimeInflows` and `loans` (the top-level fields versions 9 and 14 added;
 *  version 7's new shapes are all nested: an account kind, an account's `inherited` facts and a lever kind; so are
 *  version 8's, a budget line's two fields); version 5 carries that less `keptWhatIfs`, the one top-level
 *  field the schema-v6 bump added, and versions 3 and 4 less `workingYearLeftOver` too, the one the
 *  schema-v5 bump added (each step is label-only for that reason: a relabeled older plan lacks a key
 *  its type already calls optional). A new TOP-LEVEL field must join this
 *  list to compile, and whether it also BUMPS {@link CURRENT_SCHEMA_VERSION} is decided by the rule
 *  in `docs/architecture.md` §7.3 (would an older copy that ignores it answer differently, refuse
 *  one of its values, or drop it on save?). A new VALUE in a vocabulary the codec checks, or a new
 *  key in a vintage stamp, never touches this list: the codec suite's schema-surface pin holds
 *  those. A key nested inside a sub-object (a person, an account, a stream, `health`) trips
 *  neither — §7.3 makes it the author's call. */
export const SCENARIO_V3_FIELDS = [
  'schemaVersion',
  'people',
  'enteredAccounts',
  'tickerClassifications',
  'health',
  'annualSpendingReal',
  'spendEntryPeriod',
  'survivorSpendingRatio',
  'drawdownPolicy',
  'filing',
  'startCalendarYear',
  'taxVintage',
  'appDefaultVersion',
  'seed',
  'incomeStreams',
  'budget',
  'rothConversion',
  'drawdownOrder',
  'enhancedSubsidies',
  'medicareExtrasByPerson',
  'retirementState',
  'healthcareVintage',
  'savedAt',
  'taxVintageDetail',
  'dateVintage',
  'stateTaxVintage',
  'chosenGoal',
  'heirBracket',
  'workingYearCost',
  'workingYearCostStarted',
  'workingYearLeftOver',
  'keptWhatIfs',
  'oneTimeInflows',
  'loans',
  'spendingStyle',
  'holdFigureReal',
  'laterStop',
  'stopTogether',
  'longTermCareByPerson',
  'purchases',
  'careHomeChanges',
  'lifeInsuranceByPerson',
  'retirementAccountsHeld',
  'mixPath',
  'socialSecurityCutPct',
  'ownRates',
  'investingCostPct',
  'passed',
  'deletedAccounts',
  'planNotes',
  'homeKept',
  'pastSpending',
  'retiredIncomeLeft',
  'lossCarryover',
  'taxDeductions',
  'heirs',
  'setWithdrawals',
  'savedRecommendation',
] as const

// Compile-time: the field array exactly covers CurrentScenario (both directions).
type _V3FieldsCover = (typeof SCENARIO_V3_FIELDS)[number] extends keyof CurrentScenario ? true : never
type _V3KeysCovered = keyof CurrentScenario extends (typeof SCENARIO_V3_FIELDS)[number] ? true : never
const _v3FieldsExhaustive: _V3FieldsCover & _V3KeysCovered = true
void _v3FieldsExhaustive

/** The union of the scenario shapes a decode can RETURN. The current shape joined at P2·U8 (its
 *  codec arm + first writer), labeled 3 until the schema-v4 bump and relabeled at every bump since; it now carries
 *  {@link CURRENT_SCHEMA_VERSION}, and a plan labeled anywhere from 3 to the version below it never appears here — the
 *  codec relabels each to its successor before returning, so no such label is in any type and comparing
 *  `schemaVersion` with one is a compile error. v1/v2 remain only as legacy decode-ladder members, decoded as-is (no
 *  up-convert), which the hydrate gate refuses. Anything above the current version surfaces the
 *  calm "saved by a newer version" state, never a mis-parse. */
export type AnyScenario = Scenario | ScenarioV2 | CurrentScenario

// ---------------------------------------------------------------------------
// The at-rest vault record shapes (P1·U4) — the SINGLE-SOURCED definition the
// serializer (src/store/db.ts) writes and the no-key-leak security gate asserts
// against (burned/063: the gate imports THESE shapes/field sets, so adding a field
// to a record cannot silently bypass the "no raw key material" check; the
// compile-time checks below force the field arrays to track the interfaces).
//
// Exactly THREE ENCRYPTED record types exist (the model + the two wraps — the set
// {@link VAULT_KEYS} names and loadVault classifies). The wraps each carry their OWN
// fresh salt + IV; the model record carries no salt (DK is raw random bytes, not
// derived). Bytes are Uint8Array on purpose — IndexedDB structured-clones them natively.
//
// A FOURTH, plaintext SIBLING lives in the same object store — {@link BackupNoteRecord}
// under {@link BACKUP_NOTE_KEY} — but is DELIBERATELY NOT in VAULT_KEYS: it is a note
// ABOUT the vault (did an off-device backup get saved from this device?), never a vault
// record, so loadVault's three-key read can never let the note's presence/absence flip
// the damage verdict. It holds no key material, so it stays outside the no-leak gate's
// three-record iteration.
// ---------------------------------------------------------------------------

/** The model encrypted under DK. */
export interface ModelRecord {
  readonly iv: Uint8Array
  readonly ciphertext: Uint8Array
}

/** DK wrapped under a credential key (passphrase- or recovery-derived). `salt` is the
 *  KDF salt the credential key was derived with; `wrappedDataKey` is AES-GCM ciphertext
 *  of the raw DK bytes — NEVER the raw bytes (the at-rest blob is exactly
 *  PBKDF2-strength protected, no more). */
export interface WrapRecord {
  readonly salt: Uint8Array
  readonly iv: Uint8Array
  readonly wrappedDataKey: Uint8Array
}

/** The exhaustive field sets — the no-leak gate's iteration surface. */
export const MODEL_RECORD_FIELDS = ['iv', 'ciphertext'] as const
export const WRAP_RECORD_FIELDS = ['salt', 'iv', 'wrappedDataKey'] as const

// Compile-time: the field arrays exactly cover the interfaces (both directions).
type _ModelFieldsCover = (typeof MODEL_RECORD_FIELDS)[number] extends keyof ModelRecord ? true : never
type _ModelKeysCovered = keyof ModelRecord extends (typeof MODEL_RECORD_FIELDS)[number] ? true : never
type _WrapFieldsCover = (typeof WRAP_RECORD_FIELDS)[number] extends keyof WrapRecord ? true : never
type _WrapKeysCovered = keyof WrapRecord extends (typeof WRAP_RECORD_FIELDS)[number] ? true : never
const _recordFieldsExhaustive: _ModelFieldsCover & _ModelKeysCovered & _WrapFieldsCover & _WrapKeysCovered = true
void _recordFieldsExhaustive

/** The vault's fixed IndexedDB geometry: one DB, one object store, three ENCRYPTED keys. */
export const VAULT_DB_NAME = 'the-back-nine-vault'
export const VAULT_STORE_NAME = 'vault'
export const VAULT_KEYS = ['model', 'passphraseWrap', 'recoveryWrap'] as const
export type VaultKey = (typeof VAULT_KEYS)[number]

// ---------------------------------------------------------------------------
// The backup-made SENTINEL (U8-tail) — a plaintext sibling note ABOUT the vault, in the
// SAME object store but DELIBERATELY OUTSIDE {@link VAULT_KEYS} (loadVault reads only the
// three named record keys, so a lost/garbled/absent note can never flip the damage
// verdict). It records that an off-device backup file was saved from THIS device, so a
// decrypt-on-return can re-offer the backup exactly when none is on record. The safe
// direction is baked into the reader: absent OR malformed reads as "no backup" (→ re-offer),
// never a false "a backup exists".
// ---------------------------------------------------------------------------

/** The backup-made note. `exportedCount` is a monotone count of confirmed off-device
 *  exports from this device — a NUMBER on purpose (DND/009: never Infinity/NaN/null, which
 *  JSON.stringify / IndexedDB silently coerce; IndexedDB structured-clones a plain number
 *  cleanly). Absent ⇒ no backup ever made here; > 0 ⇒ at least one was. */
export interface BackupNoteRecord {
  readonly exportedCount: number
}

/** The exhaustive field set (mirrors MODEL/WRAP_RECORD_FIELDS — the compile-time gate below
 *  forces it to track the interface, so a field added to the note can't silently escape). */
export const BACKUP_NOTE_FIELDS = ['exportedCount'] as const

/** The note's object-store key — a sibling of, never a member of, {@link VAULT_KEYS}. */
export const BACKUP_NOTE_KEY = 'backupNote'

/** The setup kept as it is typed, before the first Save (`src/store/setupDraft.ts`): the one record in the store that is
 *  plain and holds the household's figures (Briggsy's ruling, 2026-12-19). A sibling of {@link VAULT_KEYS}, never a
 *  member: `loadVault` can't read it as a vault. It sits in the vault's own store so that the first Save, which clears the
 *  store in the transaction that writes the vault, deletes it in that same step. */
export const SETUP_DRAFT_KEY = 'setupDraft'

// Compile-time: the field array exactly covers the interface (both directions).
type _BackupNoteFieldsCover = (typeof BACKUP_NOTE_FIELDS)[number] extends keyof BackupNoteRecord ? true : never
type _BackupNoteKeysCovered = keyof BackupNoteRecord extends (typeof BACKUP_NOTE_FIELDS)[number] ? true : never
const _backupNoteFieldsExhaustive: _BackupNoteFieldsCover & _BackupNoteKeysCovered = true
void _backupNoteFieldsExhaustive

// ---------------------------------------------------------------------------
// The export/backup envelope (P1·U4). Export = encrypted blob; restore = file +
// recovery phrase → set new passphrase. The file carries the model box + the
// recoveryWrap ONLY — deliberately NOT the passphraseWrap: the spec'd restore path
// re-mints a fresh passphrase wrap, and carrying the old one would make an exported
// file sitting in cloud storage openable by the (possibly weak, possibly shared)
// OLD passphrase — widening the negative-pairing guarantee ("file without the
// phrase recovers nothing") into a hole. Bytes are base64 strings (a JSON file).
// `format` + `formatVersion` are checked BEFORE any decrypt (a foreign/corrupt file
// surfaces as "this backup file looks damaged", never a GCM stack trace).
// ---------------------------------------------------------------------------

export const BACKUP_FORMAT = 'the-back-nine-backup'
export const BACKUP_FORMAT_VERSION = 1

/** A GCM box with base64-encoded bytes (the JSON-file form of a vault box). */
export interface BackupBoxV1 {
  readonly iv: string
  readonly ciphertext: string
}

export interface BackupFileV1 {
  readonly format: typeof BACKUP_FORMAT
  readonly formatVersion: typeof BACKUP_FORMAT_VERSION
  readonly model: BackupBoxV1
  readonly recoveryWrap: {
    readonly salt: string
    readonly iv: string
    readonly wrappedDataKey: string
  }
}

// Compile-time: the backup file's wrap carries EXACTLY the WrapRecord field set (as
// base64 strings) and its model box exactly the ModelRecord set — a future field
// added to a record cannot silently fail to ride exports (it fails to typecheck
// here until BackupFileV1 + a format-version decision account for it).
type _BackupWrapCovers = (typeof WRAP_RECORD_FIELDS)[number] extends keyof BackupFileV1['recoveryWrap']
  ? true
  : never
type _BackupWrapCovered = keyof BackupFileV1['recoveryWrap'] extends (typeof WRAP_RECORD_FIELDS)[number]
  ? true
  : never
type _BackupModelCovers = (typeof MODEL_RECORD_FIELDS)[number] extends keyof BackupBoxV1 ? true : never
type _BackupModelCovered = keyof BackupBoxV1 extends (typeof MODEL_RECORD_FIELDS)[number] ? true : never
const _backupShapesTracked: _BackupWrapCovers & _BackupWrapCovered & _BackupModelCovers & _BackupModelCovered = true
void _backupShapesTracked
