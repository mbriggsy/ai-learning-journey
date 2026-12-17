/*
 * src/ui/money.ts — the ui-layer money FORMATTERS for the U7 answer surface.
 *
 * Numbers (not copy) — the sanctioned numeric channel feeds copy SLOTS a pre-formatted string,
 * so the copyGuard's free-numeral scan never sees a hardcoded figure (copy.ts SLOT DISCIPLINE).
 * The intake layer has its own `formatMoney` (src/intake/fields.tsx); ui does not reach across to
 * it (the copy.ts convention) and must NOT import @engine for a display constant (no ui→engine
 * coupling exists, and the rounding below is a PRESENTATION choice, not the engine's grid). Pure
 * Intl — no React, no state.
 *
 * The humane formatters round by design (back-nine-design §3 "no spurious precision") to a calm
 * figure, never cents. Two are EXACT by provenance instead: `formatSolvedSpend` (the spend solve's
 * verified grid figure — the verdict clause's sized F IS a solve, so it is never re-rounded) and
 * `formatEnteredDollar` (a dollar the household typed).
 */

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** $/month magnitudes round to this for a calm verdict figure ("$430", never "$427.13"). A UI
 *  display choice (humane precision) — deliberately NOT imported from the engine's DOLLAR_STEP
 *  (ui owns its own presentation; it shares the $10 granularity only because the same humane
 *  rounding is right in both places). Exported for the design ceiling's widest figure (the ceiling less
 *  one step, `src/ui/devSeeds.ts`), so the seeds and their pins read it, never re-type it. */
export const PER_MONTH_DISPLAY_STEP = 10

/** A $/month magnitude for the verdict clause — sign-agnostic (the clause WORD carries the
 *  direction: "room" / "less"), rounded so "$430", never "$427.13". Pre-formats the slot input,
 *  so the rendered clause stays free of a hardcoded numeral. */
export function formatPerMonth(perMonthReal: number): string {
  return grouped.format(stepPerMonth(perMonthReal))
}

/** The spend solve's verified figure, grouped. NEVER re-rounds: the solve searched only the
 *  SPEND_SOLVE_STEP grid, so the figure IS the spend a run verified — an off-grid value is a broken
 *  invariant to see, never to paper over (a rounded figure would quote a spend nobody ran). */
export function formatSolvedSpend(monthlyReal: number, step: number): string {
  if (!Number.isInteger(monthlyReal / step) || monthlyReal <= 0) {
    throw new Error(`solved spend ${monthlyReal} is not a positive multiple of the ${step} grid`)
  }
  return grouped.format(monthlyReal)
}

/** |x| onto the $/month display grid (a PER_MONTH_DISPLAY_STEP multiple), unformatted. */
function stepPerMonth(perMonthReal: number): number {
  return Math.round(Math.abs(perMonthReal) / PER_MONTH_DISPLAY_STEP) * PER_MONTH_DISPLAY_STEP
}

/** The Q1 recommendation DELTA hero magnitude — grouped with thousands separators and rounded to a
 *  humane, magnitude-scaled step so a comparative reads calm and never spuriously precise
 *  (back-nine-design §3): "$48,000", "$6,300", "$230,000" — never "$47,832". SIGN-AGNOSTIC on purpose
 *  (|x|): the copy WORD carries the direction ("more" / "less"), exactly like {@link formatPerMonth}, so
 *  the slot never renders a bare "$-". The delta is a bequest/all-in-cost figure (tens of thousands to
 *  low millions), so the step scales: nearest $100 under $10k, nearest $1,000 under $100k, nearest
 *  $10,000 above — two significant figures, the ruler naming a calm gridline, not a solve. Pre-formats
 *  the slot input so the rendered comparative carries no hardcoded numeral (copy.ts SLOT DISCIPLINE). */
export function formatDeltaDollar(deltaReal: number): string {
  const v = Math.abs(deltaReal)
  return grouped.format(Math.round(v / deltaStep(v)) * deltaStep(v))
}

/** A figure printed beside the larger one it falls short of, `over` in whole dollars: {@link formatDeltaDollar}'s own step,
 *  then the next finer until it prints under it ($125,718 beside $129,000 is "$126,000", never "$130,000"), and a dollar
 *  under where only cents part them. Bare of "$", like its sibling. */
export function deltaDollarUnder(deltaReal: number, over: number): string {
  const v = Math.abs(deltaReal)
  let step = deltaStep(v)
  const on = () => Math.round(v / step) * step
  while (step > 1 && on() >= over) step /= 10
  return grouped.format(Math.min(on(), over - 1))
}

/** {@link formatDeltaDollar}'s step for a magnitude: $100 under $10,000, $1,000 under $100,000, else $10,000. */
const deltaStep = (v: number): number => (v < 10_000 ? 100 : v < 100_000 ? 1_000 : 10_000)

/** A block of figures printed TOGETHER (a total and its parts) on ONE grain: the smallest figure's own
 *  {@link formatDeltaDollar} step, and never coarser than $1,000, so a part's move shows in the total at the same grain
 *  (Health Care's lifetime block, the yearly yield build's U6 card M19: on two grains a part rose ~$9,000 while the total,
 *  rounded to $10,000, held). Returns one formatter for the block, sign-agnostic and bare of "$" like its sibling. */
export function deltaDollarBlock(...figures: readonly number[]): (v: number) => string {
  const step = Math.min(1_000, ...figures.map((f) => deltaStep(Math.abs(f))))
  return (v) => grouped.format(Math.round(Math.abs(v) / step) * step)
}

/** Two figures printed beside the difference between them (Comparisons' two end labels and its metric, U10's second read,
 *  D-W5): the block's grain ({@link deltaDollarBlock}), then finer until the printed difference IS the difference of the
 *  two printed figures, so the reader's own subtraction holds ("~$162,000" and "~$139,000" beside "~$24,000 less" did
 *  not: 162,400 less 138,600 is 23,800). Sign-agnostic and bare of "$", like its siblings. */
export function subtractableDollarBlock(a: number, b: number): (v: number) => string {
  let step = Math.min(1_000, ...[a, b, a - b].map((f) => deltaStep(Math.abs(f))))
  const on = (v: number) => Math.round(Math.abs(v) / step) * step
  while (step > 1 && Math.abs(on(a) - on(b)) !== on(a - b)) step /= 10
  return (v) => grouped.format(on(v))
}

/** Parts printed beside their totals (Retirement Details' key figure on a lost future, the after-run-out plan's U7: the
 *  drawn years' sum and the later years' sum, then the two in all, on each side): the block's grain
 *  ({@link deltaDollarBlock}) over every part, then finer until each printed total IS the sum of its printed parts, so the
 *  reader's own addition holds, as {@link subtractableDollarBlock} does for a difference. Each argument is one total's
 *  parts, all of one sign (living spending), and the total is their sum. Sign-agnostic and bare of "$", like its
 *  siblings. */
export function addableDollarBlock(...totals: readonly (readonly number[])[]): (v: number) => string {
  let step = Math.min(1_000, ...totals.flat().map((f) => deltaStep(Math.abs(f))))
  const on = (v: number) => Math.round(Math.abs(v) / step) * step
  const adds = () => totals.every((parts) => parts.reduce((s, p) => s + on(p), 0) === on(parts.reduce((s, p) => s + p, 0)))
  while (step > 1 && !adds()) step /= 10
  return (v) => grouped.format(on(v))
}

/** The recommendation lockup's ABSOLUTE-magnitude prose dialect — the portfolio-scale figures quoted in
 *  a sentence (the §S2 leave-more median quote + the §S3b viz-aria endpoint magnitudes). The DELTA hero is
 *  a difference ({@link formatDeltaDollar}); these are the portfolio LEVELS the sentence compares, and a
 *  couple's bequest/portfolio level runs in the low millions, where "$4,240,000" of full grouped digits
 *  reads as a spreadsheet cell, not calm prose. So a level ≥ $1M joins the SPINE's humane "$X.XM" dialect
 *  (the same one the confidence band's scrub readout speaks) — ONE decimal, deliberately NOT
 *  formatAxisDollar's exact-when-round two-decimal RULER precision (a sentence is prose, not a gridline;
 *  back-nine-design §3 no-spurious-precision). A sub-$1M level stays GROUPED humane digits via
 *  formatDeltaDollar (never formatAxisDollar's "$Xk" axis unit), so the lockup's small-figure dialect is
 *  the delta's, never a third one. SIGN-AGNOSTIC (|x|): the copy WORD carries direction, like the family.
 *  Returns BARE of the "$" glyph (unlike formatAxisDollar) — the copy SLOT supplies it (copy.ts SLOT
 *  DISCIPLINE), so the rendered sentence carries no hardcoded numeral. The $1M unit boundary is the SAME
 *  one formatAxisDollar draws (the shared prose/axis dialect line). */
export function formatAbsoluteDollar(dollars: number): string {
  const v = Math.abs(dollars)
  if (v < 1_000_000) return formatDeltaDollar(v)
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
}

/**
 * THE ACTIONABLE dialect — a dollar the reader may RE-TYPE INTO A CONTROL, rounded DOWN.
 *
 * ⚠️ ROUNDING DOWN IS A CORRECTNESS RULE HERE, NOT A PRESENTATION CHOICE. Every conversion amount
 * the solver's GRID proposes sits at or under a rail: the IRMAA-step and bracket-edge arms are built
 * by `largestWholeDollarWithin(metric, rail, …)`, and the ACA-cliff arm by a closed-form floor
 * (`flooredOrNull`, the MAGI inversion being linear). One dollar more crosses the rail — on a Medicare
 * step, the step's AIM (gap 6's U5: the line already printed, under the line itself). The delta
 * dialect rounds to NEAREST, so an anchored $43,600 renders "$44,000" — four hundred dollars PAST the
 * cliff the solver constructed that candidate to sit under, quoted to a household that can type it
 * straight into the Roth lever and eat a full unsubsidized premium for the year. A calm, plausible
 * figure whose only defect is that acting on it costs money: the cardinal sin exactly. (Corrected
 * 2026-08-05: this block used to say flooring was "THE ONLY DIFFERENCE" from the delta dialect and
 * that EVERY solver amount came from `largestWholeDollarWithin`. Neither was true — see the
 * divergences below, and the two non-`largestWholeDollarWithin` sources named here.)
 *
 * FLOORING IS SAFE BY CONSTRUCTION on a grid amount, not by luck: each rail metric is MONOTONE in the
 * amount, so every value at or below the anchor clears the same rail the anchor clears.
 *
 * ⛔ IT IS NOT SAFE ON THE HOUSEHOLD'S OWN FIGURE — USE {@link formatEnteredDollar} THERE. This block
 * used to argue the floor was safe unconditionally because "on the household's own (already round)
 * amount the floor is a no-op." NOTHING ENFORCES THAT ROUNDNESS: `RothLever` accepts any finite
 * positive number and the money field parses a decimal fraction, so a typed $43,617 would render
 * "$43,000" — a $617 downward misquote of a figure the reader typed themselves, on a surface that
 * calls it their plan. The third source of a solver amount is the injected USER-BASELINE candidate,
 * which carries that unscreened figure and no rail at all. The two dialects are therefore split by
 * PROVENANCE: a figure WE propose floors; a figure THEY entered renders exactly.
 *
 * THREE DIVERGENCES FROM {@link formatDeltaDollar}, not one: the floor, the negative handling
 * (`Math.max(0, …)` clamps where the delta dialect's `Math.abs` mirrors), and the sub-step fallback
 * below (which the delta dialect has no analog for — `formatDeltaDollar(60)` is "100").
 *
 * ⚠️ THE LADDER STOPS AT $1,000 — IT DOES NOT SHARE THE DELTA DIALECT'S $10,000 TOP STEP, and that
 * divergence was bought on a real frame (2026-08-05). The first cut shared the whole ladder so "the
 * surface speaks ONE small-figure dialect", which is an AESTHETIC argument; flooring is a correctness
 * one, and above $100k the two collided. `?seed=surplus` crowned a conversion anchored in
 * [$140k, $150k) and the shared ladder rendered it "~$140,000" — up to $9,999 A YEAR, across a
 * nine-year window, of the very move the solver crowned, discarded by a DISPLAY choice and never
 * recoverable by the reader (they type what they are shown). Step size does not affect SAFETY at all —
 * flooring a monotone metric clears the rail at any granularity — so the coarse step bought nothing
 * and cost most of a recommendation. At $1,000 the worst case is $999.
 *
 * This is not the spurious precision back-nine-design §3 bans: that rule forbids a figure MORE precise
 * than the estimate behind it, and the anchored amount is an exact whole dollar. $148,000 is LESS
 * precise than the truth, and the slot's `~` carries the hedge. The delta hero keeps its own coarse
 * ladder because it is a comparative magnitude nobody types; this figure is an instruction.
 *
 * Bare of the "$" glyph, which the copy slot supplies (copy.ts SLOT DISCIPLINE). The sub-step guard is
 * not defensive dressing — without it a figure smaller than its own step floors to "$0", which would
 * be a rendered falsehood rather than a rounding.
 */
export function formatActionableDollar(dollars: number): string {
  const v = Math.max(0, dollars)
  const step = v < 10_000 ? 100 : 1_000
  const stepped = Math.floor(v / step) * step
  return grouped.format(stepped >= 1 ? stepped : Math.floor(v))
}

/**
 * THE CEILING dialect — the ceiling sibling of {@link formatActionableDollar} (gap 6's KTD11, R12): a figure that says
 * how far income sits OVER a line, or the income a line reads, rounds UP on the same ladder ($100 steps under $10,000,
 * $1,000 from there), so it never prints below the truth: income a reader sees is never lower than the engine's, so the
 * gap under a line is never overstated by the rounding, and an overage never reads smaller than it is. "$612 over" prints
 * 700 (AE7); $43,600.01 prints 44,000.
 *
 * SNAPPED TO THE CENT FIRST (insight 146, money has a grain): float dust above a whole figure is no real remainder, so
 * $600.0000000001 prints 600, not 700; a real cent over is a real overage. The half-cent tie rounds up (`Math.round`),
 * the cautious side here. Below one step it prints the whole dollar above the truth ($40 over prints 40, never 100):
 * the floor's sub-step guard, mirrored. Integer cents throughout, so no step is ever crossed by float error.
 * Bare of the "$" glyph, which the copy slot supplies.
 */
export function formatCeilingDollar(dollars: number): string {
  const cents = Math.round(Math.max(0, dollars) * 100)
  const stepCents = cents < 1_000_000 ? 10_000 : 100_000
  if (cents < stepCents) return grouped.format(Math.ceil(cents / 100))
  return grouped.format((Math.ceil(cents / stepCents) * stepCents) / 100)
}

/**
 * THE ENTERED dialect — a dollar the household TYPED, quoted back EXACTLY.
 *
 * The provenance sibling of {@link formatActionableDollar}, and the reason that one is not applied
 * everywhere. Both of the humane dialects move a figure off its true value — the delta dialect to the
 * nearest step, the actionable dialect DOWN to it — and both are correct for a figure the TOOL
 * produced (a comparative magnitude; a re-typeable amount that must not cross its rail). Neither is
 * correct for a figure the READER produced: $43,617 typed into the Roth lever must read back as
 * "$43,617". Rounding the reader's own number, on a surface that calls it their plan, is a misquote —
 * the same defect family as `94ea8d00` ("your plan today" was their plan with their conversion
 * deleted), one decimal place down.
 *
 * NOT spurious precision (back-nine-design §3): the no-false-precision law bans a figure more precise
 * than the ESTIMATE behind it, and there is no estimate here — this is the reader's own input, whose
 * true value is known to the dollar. It matches the intake layer's `formatMoney` (src/intake/fields.tsx)
 * by construction, so the same entered plan reads identically on the Roth lever and here; ui does not
 * import across the layer boundary (the copy.ts convention), so the dialect is restated, not shared.
 *
 * Whole dollars (the model carries no cents), bare of the "$" glyph like the rest of the family — the
 * copy SLOT supplies it (copy.ts SLOT DISCIPLINE). Sign-agnostic for symmetry with the family; an
 * entered amount is `> 0` by codec (a zero plan is written as ABSENCE).
 */
export function formatEnteredDollar(dollars: number): string {
  return grouped.format(Math.abs(dollars))
}

/** The heir-bracket disclosure percent — the assumed IRD bracket (a fraction in [0,1)) as a whole
 *  percent for the leave-more heir-bracket note ("about 24%"). Humane: rounded to a whole percent (a
 *  bequest bracket is a coarse assumption, never spuriously precise — back-nine-design §3). Sign-free
 *  (a bracket is ≥ 0); the copy WORD ("about") carries the hedge. Pre-formats the slot input so the
 *  rendered note carries no hardcoded numeral (copy.ts SLOT DISCIPLINE). */
export function formatBracketPercent(bracketFraction: number): string {
  return `${Math.round(Math.abs(bracketFraction) * 100)}`
}

/** A humane y-axis tick — "$0", "$1.2M", "$500k". The band fan tops out in the low millions for a
 *  couple, so k/M suffixes keep the gridline legible without false precision. Negative inputs can't
 *  occur (a fan percentile is ≥ 0), but |x| is taken defensively so a stray sign never prints "$-".
 *
 *  EXACT-WHEN-ROUND (Caddie O5, 2026-07-10): a value that IS a round number of thousands (M range)
 *  or hundreds (k range) renders exactly — "$0.25M", "$12.5M", "$37.5k" — instead of being rounded
 *  into a lying gridline label. The quartered-ceiling era put ticks at values like 2,250,000, which
 *  the old 1-decimal path labeled "$2.3M": an evenly-spaced ladder reading unevenly. The lattice no
 *  longer PRODUCES those values (Card 10, 2026-09-11 — niceLattice picks the nice STEP first, so
 *  every gridline is a whole multiple of {1, 2, 2.5, 5} × 10^e), but the law stays: exactness here
 *  is the RULER naming its own gridline — not spurious precision (back-nine-design §3 bans false
 *  precision; a tick label that misstates its line's value is the opposite failure), and the scrub /
 *  AT-sentence path still rides this same formatter on ARBITRARY values, where the round-ness gate
 *  misses and the humane rounding is what prints.
 *  The gate is INTEGER arithmetic (`v % 1_000`), never a float round-trip ("1.1" × 1e6 misses
 *  1,100,000 in binary); Number→template prints the shortest exact decimal ("2.25", "1.125"). */
export function formatAxisDollar(dollars: number): string {
  const v = Math.abs(dollars)
  if (v >= 1_000_000) {
    if (v % 1_000 === 0) return `$${v / 1_000_000}M`
    const m = (v / 1_000_000).toFixed(1).replace(/\.0$/, '')
    return `$${m}M`
  }
  if (v >= 1_000) {
    if (v % 100 === 0) return `$${v / 1_000}k`
    const k = Math.round(v / 1_000)
    // 999,500 to 999,999 round up to a thousand thousands: a million, in the million's own unit (never "$1000k").
    return k >= 1_000 ? '$1M' : `$${k}k`
  }
  // 999.50 to 999.99 round up to a thousand dollars: a thousand in its own unit (never "$1000").
  const whole = Math.round(v)
  return whole >= 1_000 ? '$1k' : `$${whole}`
}

/** ONE dialect per axis lattice (O8, 2026-07-17 — corpus rule 36, the fcc35556 axis family):
 *  `formatAxisDollar` picks its unit per-VALUE, so any $M-class ceiling whose gridlines dip under
 *  $1M rendered a mixed ladder — "$750k" between "$1.5M" gridlines, an evenly-spaced ruler
 *  reading unevenly. This factory locks a lattice to its TOP tick's unit: an $≥1M ceiling
 *  formats every non-zero tick in M (a $1.25M lattice reads "$0.25M, $0.5M, $0.75M, $1M, $1.25M" —
 *  a nice step's multiples are exact in M units, so Number→template prints the shortest exact
 *  decimal, the O5 exact-when-round law), $0 stays "$0" (never "$0M" — the ruin-floor anchor reads
 *  plain). A sub-$1M ceiling keeps the per-value formatter (its gridlines never cross a unit
 *  boundary in the band's reachable domain — the $0-portfolio household is screened upstream).
 *  DELIBERATE SCOPE: tick lattices only. The scrub/tooltip readout keeps per-value units
 *  ("$623k" in a sentence, never "$0.623M") — the axis is the ruler, the readout is prose. */
export function axisDollarFormatterFor(ceiling: number): (dollars: number) => string {
  if (ceiling < 1_000_000) return formatAxisDollar
  return (dollars: number): string => {
    const v = Math.abs(dollars)
    if (v === 0) return '$0'
    // The same exact-when-round gate as the per-value M branch (integer arithmetic, never a
    // float round-trip); a non-round stray falls back to the humane 1-decimal.
    if (v % 1_000 === 0) return `$${v / 1_000_000}M`
    return `$${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
}

/** Act 6's millions (plan 4.0, "Figures"; ref 3.5: RightCapital writes a million as "mm"): the axis dialect above, its
 *  `M` written `mm` ("$2.5mm", "$500k"). One value at a time, for a figure printed in a sentence, a tile or a tooltip;
 *  the `$` is the formatter's, the `~` hedge the copy slot's. */
export function formatMmDollar(dollars: number): string {
  return formatAxisDollar(dollars).replace(/M$/, 'mm')
}

/** The same figure one step finer in millions ("$1.64mm"): for two figures side by side that {@link formatMmDollar}
 *  prints alike while the gap between them shows (Probability's bars). Under a million the `k` grain is already a
 *  thousand dollars, finer than a bar can show, so there it is the plain figure. */
export function formatMmDollarFine(dollars: number): string {
  const v = Math.abs(dollars)
  return v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}mm` : formatMmDollar(dollars)
}

/** The same `mm` dialect for one axis lattice (`axisDollarFormatterFor`'s one-unit-per-lattice law). */
export function mmAxisFormatterFor(ceiling: number): (dollars: number) => string {
  const f = axisDollarFormatterFor(ceiling)
  return (dollars: number): string => f(dollars).replace(/M$/, 'mm')
}
