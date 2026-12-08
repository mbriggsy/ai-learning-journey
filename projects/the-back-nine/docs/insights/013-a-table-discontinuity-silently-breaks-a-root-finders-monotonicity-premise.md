---
title: A discontinuity in a sourced table silently breaks a root-finder's monotonicity premise — segment the bracket at the jump
date: 2026-06-07
phase: P1·U3 (the U3-exit code-review pilot — the first formal ce:review pass on src/engine/**)
modules: [src/engine/healthOverlay.ts]
tags: [fixed-point, bisection, monotonicity, discontinuity, ACA, IRMAA, optimizer-curse, calm-but-wrong, code-review-pilot, insight-006, insight-007, line-search, secant, local-slope, convex-metric, bracket-never-halves, trial-count, searchLineFill, neighbour-dollar, flat-range, on-the-line, float-dust, monotonicity-property, bracket-fill, dust-tolerance, arbitrary-point, regula-falsi, illinois, false-position, flat-side, halving-fallback, RAIL_HALVING_MAX_PASSES, settleOnRails, RAIL_SETTLE_CASE, fast-check-seed, budget-then-fallback, metric-not-money, displaced-dollar, brokerage-gain, who-pays, one-sweep, calibration-i]
---

## Problem

`solveAcaFundedGross` solved the same-year premium↔MAGI circularity by bisecting the residual
`r(P) = netPremium(P) − P` over `[0, enrolled]`, with a comment asserting `r` is "monotone DECREASING …
a unique root exists and bisection is unconditionally convergent." That premise is FALSE in the default
(2026 reverted) regime: the §36B applicable-percentage table JUMPS at 133% FPL (2.10% → 3.14%, a real IRS
discontinuity, correctly transcribed). As the candidate net premium `P` rises, ACA-MAGI rises; when MAGI
crosses 1.33×FPL the contribution jumps up ~$293, the PTC drops, so `netPremium(P)` — and `r(P)` — JUMP
UP. The residual is monotone within each band but not across the jump, so **two self-consistent equilibria
can bracket it** (an under-133% one at 2.10%, an over-133% one at 3.14%). The single bisection still
terminates, but converges to whichever root its midpoint sequence funnels toward — typically the more
expensive over-133% root — overstating the premium / understating survival, or biasing a solver ranking in
a band MAGI-management deliberately targets. No test, insight, or doc caught it; `TODO.md` even propagated
the false "monotone" claim. Every existing fixture passed because `flatMagi` holds MAGI constant (no
crossing) and `linearMagi` was only ever pointed at the 400% cliff, never the 133% kink.

## Root Cause

A root-finder's convergence guarantee rests on a **shape assumption about the function**, and that shape is
only as true as the data feeding it. Here the data is a sourced federal table whose legislated structure has
an upward step the algorithm's author didn't carry into the convergence reasoning. Bisection needs the
residual monotone on the bracket; an upward jump in `applicable%` injects an upward jump in `r`, voiding it.
The 400% cliff was hoisted into an explicit two-candidate branch precisely because it is a discontinuity —
but the 133% jump is the SAME class of hazard and was left inside the naive bisection. (Distinct from
[[006-gross-up-convergence-probe-wrong-regime]] / [[007-capgains-stacking-raised-convergence-k-and-broke-automatic-contraction]],
which are about the contraction RATE of the inner gross-up; this is about the outer residual losing
monotonicity entirely.)

## Fix

Make the solver table-driven about its own discontinuities. `applicablePctDiscontinuityFractions(table)`
returns the FPL fractions where a band's low % ≠ the previous band's high % (reverted: one, at 1.33;
enhanced: none — every band joins continuously). The solver maps each in-range threshold to the net premium
where MAGI crosses it (MAGI is monotone in `P`, so an inner bisection finds it), SPLITS `[0, enrolled]` at
those points, bisects each now-monotone segment, and returns the **cheapest feasible self-consistent root**
(the rational household's equilibrium — consistent with the existing under-cliff-over-over-cliff "pick
cheaper" rule). With no discontinuity in range — including the entire enhanced table — there is one segment
and the path is byte-identical to the prior single bisection, so every existing fixture is untouched.
Two subtleties: (1) at the exact split `P` the threshold belongs to the NEXT band, so sample each interior
upper edge at `hi − ε` to keep the segment on its own monotone branch; (2) continuous KINKS (slope changes
with matching endpoints) need no split — only true JUMPS do.

## Key Insight

**A root-finder inherits its data's discontinuities. "Monotone, unique root" is a claim about the function
ON the bracket, and a sourced step-table can falsify it without any code change.** When you hoist one
discontinuity out of an iterator (the 400% cliff), audit the table for EVERY other one — and prefer
deriving the split points FROM the table over hard-coding the one you happened to notice. A bisection that
"converges" is not the same as a bisection that converges to the RIGHT (or a deterministic, or the
cost-correct) root when multiple equilibria exist.

## Also Applies To

**M4 IRMAA is a step function** — its surcharge brackets are hard cliffs in MAGI; any solver/feed-forward
that searches over an IRMAA-affected quantity faces the same multi-root hazard at each step edge (and recall
[[012-ceil-quantizing-against-an-integer-cliff-is-a-no-op-vs-a-raw-compare]]: the integer-threshold ceil is
conservative-by-rounding, not noise-absorbing). More broadly: any fixed point / bisection over a quantity
whose cost curve is piecewise-defined from a sourced schedule (tax brackets crossing a deduction phase-out,
CSR thresholds at 150/200/250% FPL, the SS-torpedo inclusion kinks). Before trusting a monotonicity comment,
grep the table the residual reads for adjacent-band value mismatches. And the process lesson behind the
catch: a FRESH whole-layer review found this where per-milestone, stream-scoped adversarial reviews could
not — cross-cutting invariants (the residual's global shape) are invisible to a review aimed at one new
stream. (The pilot's per-persona effectiveness verdict was recorded in `TODO.md` the day this was written
and now survives only in git: `git show 59de94af:projects/the-back-nine/TODO.md`, the "Code-review pilot —
DONE (2026-06-07)" block. The cadence it adopted was refined by a second pilot the same day (`f469a1a1`) and
lives in the ultramode-code-review skill, `projects/skills/ultramode-code-review/SKILL.md`.)

## Extended (2026-12-07): a cliff or a convex metric starves the usual secant fallback, so step by the local slope

Gap 6's line search (U2, b9-11) finds the largest whole-dollar conversion whose settled year answers "at or under the
line". The usual secant rule with a bisection fallback (bisect when a step leaves the bracket, or when two steps fail to
halve it) averaged about 20 trials per line year on `health` filling to the marketplace limit. Two shapes starved it. A
chord through a "no" trial past a cliff lands far short, because the cliff's jump makes the chord too steep. And on a
convex metric every chord closes from the "no" side, so the bracket's "yes" end barely moves, the bracket never halves,
and the rule bisects one step before the secant would have landed. The built search (`searchLineFill` in
`src/engine/taxOverlay.ts`) steps by the secant through the two latest trials when they answer alike (the local slope),
falls back to the bracket's chord when that points outside, tries the dollar beside each secant guess, and gives the
secant at most 6 steps (`LINE_SEARCH_SECANT_STEPS`) before bisecting: 6.4 trials per line year on `health` (max 12),
6.3 to 7.1 on `dip`.

**What it adds:** a fallback tuned for smooth functions misfires on exactly the shapes a tax line has. A cliff and a
one-sided curve both keep the bracket from halving, so "two steps that fail to halve it" gives up early. Take the slope
from trials on the same side of the line, and try each guess's neighbouring dollar, which ends a whole-dollar search in
one step once the guess is close.

## Extended (2026-12-07): where a policy fills to the same line the search aims at, the answer is float dust across a range of identical money

Under `bracket-fill` the order's own rail fills pre-tax draws up to the chosen bracket top. A conversion aimed at that
same top then holds the year's taxable income ON the line across a range of conversion amounts: each converted dollar
replaces a pre-tax spending dollar, so the tax and the end balances are identical across the range, and the yes/no
answer flips on about $0.000001 of float dust. That is no jump, so there is nothing to split (this insight's fix does
not apply), and the search stays strict. `fillToLine.pbt.test.ts` counts a reading within $0.0001 of the aim (`DUST`)
as either answer, and any readout that names the chosen amount names one arbitrary point of that range (U8's
Calibration readout inherits it).

**What it adds:** check whether anything else in the year fills to the line the search aims at. If so, the metric sits
flat ON the line over a range, float order decides the answer there, and a monotonicity property must accept either
answer within a stated dust. Never present the chosen point of that range as a decision.

> **Out of date (corrected 2026-12-08):** b9-40 measured it on `health` (the register's *Calibration's and the tray line
> row's 2026-12-07 Caddie leftovers…*, its (i)). There the search returned the range's top every time, because every
> settled trial on it sat under the line; dust over the line is possible elsewhere (the property test's `DUST`
> docblock), so the top is not guaranteed. The range is identical money only where Roth money pays the spending a
> converted dollar displaces. Where the brokerage account pays it, the sale's gain is taxed, so the points differ in
> tax. The measured figures and the rule live in that entry's (i).

## Extended (2026-12-08, b9-33's rail search): false position crawls beside a flat side, so give it a budget and fall back to halving

`cf2a6ae`'s bracket-fill rail search (`settleOnRails`, the rails that count the gain of the draw after the fill) finds
the largest fill whose settled year holds every picked line by regula falsi with the Illinois step, inside 64 trials.
CI's unit job at `229d93f`, an unrelated commit, went red on a random fast-check seed (-1256723523, the inherited year of
`fillToLine.pbt.test.ts`): a single heir on bracket-fill whose 2026 search "did not settle in 64 trials", its bracket
still 36 cents wide. Traced pass by pass: above a fill of about $13,024.83 the year draws only what it needs, so a higher
ceiling changes nothing and the search's excess sits flat at +$0.05 out to the $22,851 upper bound. Regula falsi weights
each end by its excess, so every step landed a hair inside the flat side, and the Illinois halving took about 15 trials
to undo it each time.

`f8d9e6c` keeps the 64 false-position trials as they were, then halves the bracket for up to 48 more
(`RAIL_HALVING_MAX_PASSES`), which closes any bracket under 0.005 × 2^48 wide whatever the curve; past both budgets it
still throws. Every search that settled inside the old budget runs the same trials, so `engine:identity` read IDENTICAL
89 of 89. The counterexample is pinned as `RAIL_SETTLE_CASE`, red before the fix and green after.

**What it adds.** The 2026-12-07 extension above found a cliff and a convex curve starving the secant. A flat side starves
false position the same way: a near-zero value at one end pins every chord to that end. Give the fast method a budget,
then a fallback that converges whatever the curve (halving), placed after the old budget so every search that already
converged stays byte-identical. And trace a search that will not settle pass by pass before raising its cap: the trace
names the shape, a bigger cap only hides it.

## Extended (2026-12-08, b9-40's Calibration (i), `3d78fdd`): a range flat in the metric a search reads is not flat in money

The float-dust extension above said the flat range was "identical money", and b9-39 drafted a prescription from it:
the range "lands the same income and tax". b9-40 measured it before building anything, with one sweep of the year's
conversion and every other year left to its own search. On `health` 2032 under `bracket-fill`, conversions from about
$35,000 to $107,361 all landed $100,800 of taxable income, the metric the search reads. But each converted dollar
displaces a spending dollar, and the next account in the order pays it. There that was the brokerage account, whose sale
carried a gain taxed at 15%: +$2,566 at the top of the range. With that money moved into Roth, so that Roth paid the
displaced spending, the same range matched to the cent. The draft would have made the plan's conversion look free beside
a cheaper one. No code changed; the register's (i) and this insight's out-of-date note record the measurement.

**What it adds:** a search's metric is one reading of the year, not its cost. Where a range sits flat in that metric,
ask who pays the dollar each point displaces, and read that account's own cost (a taxed gain, a penalty, a lost
discount) before calling the points the same money. One sweep of the year, against the full tax and the end balances,
settles it.
