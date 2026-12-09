---
title: A single-hue band swallows a same-hue overlay line under CVD — measure the composite, and the planted-fail, never trust the prose pair
date: 2026-06-14
phase: P2 (U6 — the colorblind-safe viz foundation)
modules: [viz]
tags: [cvd, palette, oklab, composite, color, accessibility, deuteranopia, culori, planted-fail, measure-not-prose, protanopia, spare-slot, brand-palette, oklch-search, inherited-ira, grayscale, lightness-separated-palette, darker-ink, drawing-order, zIndex, sits-on-a-line, calibration, refusal-neighbours, reachable-subsets, unbuilt-bars, staged-build, adjacent-pairs, RC_PAIRS, STRESS_COLOR, stress-test, derived-pairs-test, cue-row]
---

## Problem

Building the U6 palette (`src/viz/palette.ts`), three CVD claims that "felt"
right were wrong on measurement — two of them in ways a green probe would have
hidden:

1. The band is a single-hue **blue** lightness ramp; series-1 is Okabe–Ito
   **blue** `#0072b2`. Both individually clear the 0.10 oklab CVD floor against
   the paper. But a **blue line drawn over the blue band** collapses to **0.024**
   (deuteranopia) for band positions p ≲ 0.58 — the median/overlay line is
   perceptually **lost in the dark half of the band**. Two CVD-safe colors are
   not a CVD-safe *composite*.
2. The design law's suggested planted-fail (vermilion vs bluish-green, "the
   classic deuter/protan collapse") actually measures **0.132 min — above the
   floor.** As a planted-fail it is **vacuous**: the gate would never fail on it.
   The real anti-pattern is a **matched-luminance red/green** pair (oklch L 0.62,
   hue 30 vs 150) → deuter **0.011**.
3. The band ramp at the base blue's chroma (0.131) gamut-clamps its dark stop and
   drifts the rendered hue ~14° — not actually single-hue. Dropping chroma to
   **0.095** holds the rendered spread to <0.5°.

## Root Cause

CVD distance is a property of the **rendered pixel pair**, not of the tokens.
- A single-hue ordered ramp **reuses one categorical accent's hue by
  construction**, so any line/marker drawn *in that accent* over the ramp is a
  same-hue pair separated only by luminance — and the ramp spans the line's
  luminance, so somewhere on the ramp they coincide. Probing the two tokens
  *against the background* (the easy check) passes; the **composite** (line over
  fill) is the one that fails.
- "Which pairs collapse under CVD" is hue-space intuition, and the
  deuter/protan/tritan transforms are not linear in hue (burned/051). The prose
  forbidden-pair can sit above the floor while a pair nobody flagged sits far
  below it. **The planted-fail is itself a measurement, not a citation.**

## Fix

- Pinned the band chroma at 0.095 (measured single-hue), median→tail L 0.42→0.82,
  luminance-monotonic.
- Planted-fail = the matched-luminance red/green pair (deuter 0.011, **8× under**
  the floor), with the **binding sim asserted explicitly** (`filterDeficiencyDeuter`
  < floor) so a future culori matrix retune that stopped it collapsing fails
  loud instead of silently un-guarding the gate.
- Documented the **blue-on-blue landmine** in `colorblind.test.tsx` with the
  resolution **measured**: the on-band line must be **ink** (`--ink`, ≥0.16 over
  the whole band) or **vermilion** (≥0.19), **never series-blue**. The
  line-over-band composite arm is scoped to land **with** the (held) ConfidenceBand
  component — added the moment the line's color is decided, asserting
  `minCvdDistance(line-over-bandStop, bandStop) ≥ 0.10` across the p-grid.

## Key Insight

A CVD probe that checks tokens **against the background** is necessary but not
sufficient: the dangerous pair is often the **overlay composite** (line-over-fill,
label-over-fill), and a single-hue ramp **guarantees** a same-hue collision with
whatever accent shares its hue. **Probe the composite, and treat the planted-fail
as a number you measure** — a planted pair that turns out to be above the floor
makes the whole "the gate can fail" guarantee vacuous (burned/070), and a
prose-named "forbidden" pair is a compass, not a GPS (burned/051).

## Also Applies To

- **The held U6 render:** verdictSignal icon swatches over tinted surfaces, the
  two-series lines crossing the band (P3) — each is a composite, probe it as one.
- **Any future accent that shares the band's hue family** — it cannot be the
  on-band line color; pick ink or the cross-hue accent.
- **Any "the gate can fail" fixture** (oracle holdouts, copyGuard planted strings,
  CSP control arms): assert the fixture actually trips at the threshold, and pin
  the dimension that makes it trip.

## Extended (2026-11-27, b9-6's U13 screens `f2758540`): a fixed palette's spare slots are not free to take

U13 needed a colour for the inherited IRA, which sits beside the taxable account on every page. Every slot RightCapital's
palette left unused merged with taxable blue under protanopia (orchid 0.068, purple 0.052, indigo 0.074, against the
0.10 floor), and salmon merged with Roth green (0.026). A search of oklch with culori (L 0.3 to 0.9, every hue, the 0.10
floor against all eight hues the part touches) found a dark umber that clears every one of them, the nearest at 0.149.
Taking the next slot would have shipped a `cue` row: a part told from its neighbour by its pattern alone.

Lesson: a brand palette's spare slots were picked for the brand, not for your new part's neighbours. Measure the new part
against the hues it actually sits beside, under each simulated deficiency, before taking the next slot, and search the
space when no slot clears.

## Extended (2026-12-08, b9-39's Calibration colours `504179e`): a palette that separates its hues by lightness cannot be darkened for a grayscale arm

Calibration draws the plan as a pale area (a 35% fill) with every line over it. Measured first, every stroke over that
fill cleared the 0.10 floor under all three simulations (the weakest, the 10% top's sky, at 0.137), and the palette probe
now holds that composite (its plant, the same sky over a fill at 0.5, reads 0.092). The colour seat's grayscale flags
(the sky at 1.48:1 inside the fill) asked for darker inks, and darkening broke the colour arm: sky at oklch L 0.68 fell
to 0.043 against the green edge, green at L 0.58 to 0.045 against the blue run, and the blue/green pair the chart's pair
grammar stands on clears the floor by only 0.008 today. The two "merges" the seat saw were not colours at all. The run
without conversions sits on a bracket line (`health` after the first death: about $50,754 against the 12% top's
$50,400, under a pixel apart), and its dashes drew under the solid line. Drawing it over every line (`zIndex: 1` in
`calibrationOptions.ts`) fixed it, and no palette change could have.

**What it adds:** where a palette tells its hues apart partly by lightness, a grayscale arm and the colour-blind arm pull
in opposite directions: darkening one ink for grayscale moves it onto a neighbour's lightness under simulation. Measure
the darker ink against every neighbour before taking it; leave the grayscale arm to the words (each line named at its
end) when no ink clears both. And before calling two marks a colour merge, check whether one simply sits on the other:
drawing order is a fix no palette gives.

## Extended (2026-12-09, the engine-stresses build `981530d9`, `4d3c361a`, `2a4fcc10`): a colour plan measured on a chart's full order misses the neighbours its refusals and unbuilt bars make

Stress Test draws Baseline, up to nine stress bars in a fixed order, and Combined. U9 (b9-45) reserved a colour for
each new stress and measured every adjacent pair of the full eleven-bar order: nine `RC_PAIRS` rows, each at the 0.10
floor (the weakest 0.102). But a stress the plan refuses draws no bar, so its two neighbours meet. U3's intake half
(b9-47) found two such pairs. Every retired plan refuses "market drop at retirement", so once higher taxes landed, "market
drop now" (red) would sit beside U9's reserved teal on every retired plan, for good: 0.063 under deuteranopia. And
until higher taxes was built, "at retirement" (orange) sat beside Social Security's light green on a working plan, at
0.084. U5 (b9-48) measured the free slots against red, orange and light green, took blue (0.202, 0.325, 0.247), and
gave the two refusal-made pairs blue still merges with (Baseline 0.074, longer lives 0.068) `cue` rows, which stand on
the bars' names and counts. The whole-file review (b9-51) then found one more pair nobody had listed, out-of-pocket
medical beside lower returns, the arrangement on any plan that refuses the marketplace discount (`health` among them).
It now has a row, and a test in `stressView.test.ts` enumerates every subset of the refusable stresses and fails on any
neighbour pair `RC_PAIRS` does not list. (A stress the household turns off in the Edit drawer makes pairs too; those
stand on the bars' names and counts, by the note in `src/viz/palette.ts`, and the test leaves them out.)

What it adds: "the hues it actually sits beside" (the extension above) includes every arrangement a reader can reach:
each refusal, each unit not yet built, each combination of them. List the pairs from the reachable subsets, never from
the full order alone, and once the subsets outgrow a hand list, derive them in a test.
