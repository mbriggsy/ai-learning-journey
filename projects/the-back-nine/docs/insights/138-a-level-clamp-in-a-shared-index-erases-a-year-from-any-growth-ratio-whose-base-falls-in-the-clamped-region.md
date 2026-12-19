---
title: "A level-clamp in a shared price index erases a year from any GROWTH ratio whose base falls in the clamped region — the IRMAA tiers 1–4 lines ran one CPI year low, the build's own witnesses re-derived the clamp, and the one 'equivalent' mutant was the symptom"
date: 2026-09-26
phase: Act 4 hardening (the IRMAA price frame, 1c97f55d; caught the same day by the ultramode review wf_d11fd151-d48, F12)
modules: [src/engine/priceIndex.ts, src/engine/healthOverlay.ts, src/engine/__tests__/healthOverlay.test.ts, src/engine/__tests__/medicarePricing.test.ts]
tags: [price-index, clamp, growth-ratio, level-vs-ratio, pre-anchor, oracle-independence, equivalent-mutant, irmaa, statute-dates, price-shift, inflationShift, priceShift, anchor-year, after-the-anchor, cpiRateFor, stress-test, higher-inflation, year-zero-inert, anchor-year-residual, priceFrameBase, vacuous-probe, regime-witness, start-year, build-year, convergence-arm, flat-years, full-basis, torpedo-regime, priceShiftFor, dollars-year, typical-extras, sourced-default, january-roll, tax-table-roll, chained-index, bracket-top, held-across-years, fplForHousehold]
---

## Problem

1c97f55d priced each IRMAA line as the statute does — nominal(Y) = the pinned 2026 line × CPI(12 months ending
August of Y − 1) / CPI(its base), then ÷ the MAGI year's index. Every witness passed: an "identity for bill 2027" arm,
a hand-derived $224,000 tier-1 MFJ line for bill 2028, the health sheet's `retired` card at $224,000, five mutants of
which four reddened. The fifth — "the top tier's freeze ignored" — survived and was recorded as EQUIVALENT. The same
day's ultramode review showed tiers 1–4 were one CPI year LOW from bill 2027 on (the true bill-2028 line is two years of
CPI above the 2026 figure, not one).

## Root Cause

`cumulativePriceIndex` is 1 at and before its 2026 anchor — a DELIBERATE clamp for deflating a LEVEL ("nothing is
deflated before the sourced path begins"). The tiers-1–4 growth base is August 2025 (the 2026 lines already carry CPI
through it), so the factor `index(Y − 1) / index(2025)` read the clamp as a growth DENOMINATOR: index(2025) = index(2026)
= 1, and the Aug-2025 → Aug-2026 year vanished from every later line. A level read and a ratio read have different
domains of validity; the clamp is only honest for the first. The top tier (base August 2026 = the anchor itself) was
right — which is exactly why "freeze ignored" could not move it: the equivalence was the flat pre-anchor span showing
through, not a property of the statute.

The witnesses could not see it because the hand oracle used the SAME index map (1 through 2026, then (1 + r)^n) — the
arithmetic was independent, the date assumption was not (insight 137's axis: one misread rule, one witness).

## Fix

Filed as the register's Tier 1 *The IRMAA price frame runs tiers 1–4 ONE CPI year low…* with the ruling left open on the
base's one home: an unclamped growth-ratio helper on the same Trustees path, or a sourced August-2025 → August-2026 CPI
step — never un-clamping the level index itself (every level reader depends on it). Every price-frame witness is to be
re-derived by COUNTING the statute's CPI years between the two August bases, not by reading the engine's index.

**Fix landed 2026-09-27 (b9-11):** the base's one home was ruled onto an UNCLAMPED growth helper, `priceIndex.cpiGrowth(from, to)` — one rate function shared with the level index, fail-loud on a base before `anchor − 1` or a backward read — over a sourced CPI step, because the base-to-anchor gap recurs at every annual roll and a realized August is not yet published at a January roll. Every witness was re-derived by counting Augusts; the "equivalent" freeze mutant now reds LOUD for bill years ≤ 2026 (the helper refuses the backward read) and stays equivalent only at bill 2027, where the statute's freeze and its August-2026 re-index base genuinely coincide. `SOLVER_CODE_VERSION` 7.

> **Out of date (corrected 2026-12-04):** since `6d0de62b` (gap 6's U5 step (2), 2026-12-04) no line grows from last year's rounded line: each tier's line is its statutory amount indexed by the realized 12-month CPI-U averages from its own statute base August, rounded after, and `cpiGrowth` carries only the projection past the newest realized window. The current form lives in `src/engine/healthOverlay.ts`, `irmaaStatuteSingleLine` and `cpiUAugustAverage`. The lesson stands: that projection is still a growth read, never a quotient of clamped levels.

## Key Insight

**A clamp belongs to LEVEL reads. Any ratio of two index reads must ask, for EACH end, whether it sits in the clamped
region — a clamped denominator silently deletes the clamped span from the growth.** Derive growth witnesses from the
source's own date arithmetic ("how many Augusts of CPI lie between these two bases?"), never from the engine's index —
an oracle that shares the implementation's index map is one witness, not two. And an EQUIVALENT mutant is a question
before it is a record: "why can this branch never matter?" — here the honest answer ("because the index is flat where
the branch lives") was the defect's fingerprint.

## Also Applies To

- Every `cumulativePriceIndex(a) / cumulativePriceIndex(b)` in the engine (the Part B / Part D trend scales, any future
  re-indexed statute threshold — the §86, NC deduction and senior-bonus deflations read LEVELS and are unaffected).
- Any year-keyed table with a pre-anchor clamp or a post-edge hold used as a ratio (a mortality table's clamped tail, a
  tax table's held-flat future years).
- Any mutant recorded as "equivalent" — re-derive WHY before filing it; if the reason is "the input is flat there", test
  the input.
- **Correction, 2026-09-26:** the first bullet's parenthetical over-named the sites. The only index ratios in non-test
  source are `compareIrmaaSchedule`'s two line-growth factors (the 'cpi-lagged' one IS this insight's defect); the
  Part B / Part D trend scales never read `cumulativePriceIndex` — `buildPartBPricingSchedule` runs its own deflator
  over a base AT the anchor, so no clamped year sits under their ratio.

  > **Out of date (corrected 2026-12-04):** `compareIrmaaSchedule` carries no growth factor since `6d0de62b`; it only deflates the statute's nominal line by the MAGI year's level. The one CPI ratio in the line now lives in `src/engine/healthOverlay.ts`, `irmaaStatuteSingleLine` (two `cpiUAugustAverage` reads).

## Extended (2026-12-09, the engine-stresses plan's U6 `123929ab` and its whole-file review `2a4fcc10`): a shift on a clamped index starts after the anchor, so the anchor year never moves

Higher inflation (U6, b9-49) adds a shift to the Trustees path's rate. The level index is clamped to 1 at and before the
anchor, while `cpiGrowth` reads the anchor year's own step from the year before. Had the shift touched the anchor
year's rate, the two reads would disagree about the anchor year: the level still 1, the growth into it shifted. So the
shift starts in the first year AFTER the anchor (`cpiRateFor`: `calendarYear > trend.anchorYear ? rate + priceShift : rate`,
`src/engine/priceIndex.ts`); the anchor's own step is the price rise already behind the household. "The anchor's own
step shifted" is one of the seven planted faults that turn `inflationShift.test.ts` red.

Two consequences:

- **No price-path stress moves anything in the anchor year.** At a 2026 start, year 0 reads level 1 whatever the shift.
  U6's Combined convergence arm (higher taxes' top factor with the top shift) had to start at 2046 and 2066; at year 0
  of a 2026 plan it would have measured nothing (insight 006's regime lesson, from the input side).
- **"The anchor year is the plan's now" holds only for a plan built in the anchor year.** The whole-file review (b9-51)
  found that a plan built later takes the shift on its own first year's step too, while intake's figures start shifting
  a year later (`priceFrameBase`): the engine's frozen lines sit one shifted year low, about 2.9% at 3 points, harsher
  everywhere but at the poverty row's 100% floor. It is recorded in `priceIndex.ts`' header and filed as (h) in the
  register's *Stress Test's whole-file review leftovers…*.

> **Out of date (corrected 2026-12-10):** the shift no longer starts after the anchor for every plan. Since b9-70 it
> starts after the later of the plan's build year and the anchor year, so a late-built plan's own first step stays as
> sourced and (h) is closed. The current rule lives in `src/engine/priceIndex.ts`, `priceShiftFor` and `cpiRateFor`. The
> lesson stands, one year later for such a plan: every probe set at or before the plan's build year reads the unshifted path.

What it adds: a clamp also decides where a perturbation of the index can begin. Start it where the level and the growth
reads agree (after the anchor), and remember that every probe set at or before the anchor reads the unperturbed path.

## Extended (2026-12-10, b9-70, `39da86444`): a probe that reaches a regime through its start year goes vacuous when the regime's start moves, and only its witness turns it red

`39da86444` moved the shift's start to after the later of the plan's build year and the anchor year (the register's
*Stress Test's whole-file review leftovers…* (h), the out-of-date note above). That made an older probe vacuous.
Combined's convergence arm (`src/engine/__tests__/taxOverlay.test.ts`) ran one-year plans built in 2046 and 2066 to reach
lines the shift had lowered for 20 and 40 years. Once the shift started after each plan's own build year, year 0 of
those plans read the law's lines, and the grids proved nothing. The arm went red only because its witness asserted "the
shift reaches this household".

The rebuild is a plan built in 2026 and probed in its sim year 20 and 40, with every year before the probe flat (no
return, no flow, no income, no pay), so the probe year opens on the buckets as given, in a calendar year whose lines the
shift has lowered. The pool had to change too. A taxable pile at full basis did not survive the flat years: the basis
falls with prices, and the gain lifted the household out of the torpedo regime (slope 0.48 where the arm needs 0.857).
Roth dollars did survive. The arm reads k = 0.857 with and without the shift, and it keeps two witnesses beside the
bound: "the shift reaches this household" and "the regime the cap was raised for" (the slope above 0.78).

What it adds: a probe that reaches a regime through a start year (a calendar year, a build year, an age) rests on a fact
another commit can move. Every such arm carries a line that fails when the regime is not reached, beside the lines that
measure inside it; without that line the arm stays green over a run that tests nothing (insight 006's wrong regime, met
by a test that once reached the right one). And when the probe is rebuilt, check that the regime survives the route
there: flat years still move prices, and a figure that follows prices, like a taxable basis, can carry the household
out of the regime before the probe year.

## Extended (2026-12-19, b9-141 and b9-145): every dated figure has two years, the year it is for and the year its dollars are in

- **A default nobody typed** (`452483bf7`). Medical growth ran "from the year the figure was typed". The typical
  Medicare extras, $243.99 a month, were never typed: they are a 2026 price. A plan built in 2027 would have read them as
  a 2027 price, about 4% low, from its first year, and every later year would have grown from that low base. The fresh
  reader found it. A typed figure takes the plan's year. A sourced default carries its own, and is brought up to the
  plan's year before anything grows from it.
- **A yearly retype** (`279cf7104`, found by its reader before it could happen). The tax table's year rolls each January.
  The price path starts in 2026 until the next Trustees' report. Type in 2027's printed brackets as they stand and they
  sit in 2027 dollars beside 2026 ones: the joint 12% top would read $104,050 where $101,601 is right, 2.41% too wide, the
  rosy side, with every test of the printed table green. The plan had called that roll automatic. The cure is the poverty
  line's: key the table by year and divide each row by its own year's price level (`fplForHousehold`).
- **One copy held across years** (`279cf7104`). Brackets had been flat in today's dollars, so the solver sized a Roth
  conversion to one bracket top for its whole window. Once the tops fell 0.28% a year, adding the year to each bracket
  reader was work the typecheck listed. The single held dollar still compiled. The solver now finds a bracket by its place
  in the table and reads each year's own top.

What it adds: ask of every dated figure which year's dollars it is in, not only which year it is for. And when a flat
figure starts to move by year, search for code that read it once and kept it, because the compiler only finds the readers
that ask again.
