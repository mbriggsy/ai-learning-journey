---
title: Ceil-quantizing MAGI against an integer cliff does NOT absorb float noise — it equals a raw `>` compare
date: 2026-06-07
phase: P1·U3 (M3 Slice 5 — the integrated PTC value-correctness battery)
modules: [src/engine/healthOverlay.ts]
tags: [quantization, cliff, relational-branch, insight-010, float-noise, ACA, IRMAA, confidence-quantization, measure-zero, exact-landing, rail, aimed-at-threshold, closed-form, re-sum, order-of-addition, overCliff, marketplace-limit, acaCliffFillLanded]
---

## Problem

The 400%-FPL cliff branch quantizes before comparing: `Math.ceil(converged.magi) > cliffMagi`, with
`cliffMagi = 84,600`. The comment + the CLAUDE.md landmine ("quantize MAGI before the relational cliff
branch", citing insight 010 + the `confidence.ts` headline-quantization pattern) imply this ABSORBS
near-edge float noise the way `confidence.ts` quantizes the headline to a coarse grid before the
band-edge decision. While deriving the near-cliff fixture I found it does no such thing.

## Root Cause

`cliffMagi` is an INTEGER and the quantization grid is whole dollars — the SAME grid the threshold
sits on. For integer `N`: `ceil(x) > N  ⟺  ceil(x) ≥ N+1  ⟺  x > N`. So `ceil(magi) > 84,600` is
byte-identical in outcome to a raw `magi > 84,600` for every input. Bisection float dust at the exact
cliff (`84,600.0000003` vs `84,599.9999997`) flips the branch under BOTH forms equally — the ceil
adds nothing. Quantization only absorbs noise when its grid is COARSER than (or offset from) the
decision threshold (confidence.ts: a 1% grid under a band edge that does NOT land on a grid line). A
grid equal to the threshold's own grid is a no-op for the branch.

## Fix

None needed — the `ceil` is still CORRECT, just for a different reason than "noise absorption":
ACA-MAGI is a whole-dollar quantity (Form 8962), so discarding sub-dollar dust is right, and `ceil`
rounds toward "over the cliff" = the CONSERVATIVE direction (never overstate the subsidy → never
overstate survival; the cardinal calm-but-wrong guard). The near-cliff test was framed around what it
actually proves (sub-dollar cents quantize away; the boundary is at 84,600 inclusive and sharp), not
the false "noise can't flip it at the exact cliff" claim.

> **Out of date (corrected 2026-12-07):** the `ceil` is gone. Gap 6's U12 made the marketplace limit a
> coverage-year figure deflated into the engine's dollars, so it sits off the whole-dollar grid and a ceil
> would read a year up to $1 under the limit as over (this insight's own 2026-09-26 refinement, applied to
> the marketplace line). The current compare is raw, and its contract lives in `src/engine/healthOverlay.ts`'s
> header (load-bearing contract 2) and `solveAcaFundedGross`. Float dust at an exact landing now lands on the
> sign of the solve's own sum: the register entry *The bracket-fill order's marketplace-limit rail fills
> income exactly ON the limit…* (closed 2026-12-07; the Key Insight's "measure-zero" is corrected below).

## Key Insight

**Quantizing to the same grid a threshold lives on is a no-op for a relational branch.** Before
trusting "quantize before the compare" to stabilize an edge, check whether the grid is actually coarser
than / offset from the threshold — otherwise `quantize(x) ⊕ N ≡ x ⊕ N` and you've added a comforting
line of code that changes nothing. Exact-threshold inputs are measure-zero in real (float-messy) runs
anyway; lean on the conservative ROUNDING DIRECTION, not on the quantization "absorbing" the edge.

## Also Applies To

M4 IRMAA — its MAGI step-thresholds are integers; do NOT add a `ceil`/`round` "for noise protection"
expecting it to stabilize an exact-threshold MAGI (it won't). Any step-function / cliff with an
integer (or grid-aligned) threshold. Cross-check against [[010-nan-passes-a-relational-guard-because-every-comparison-with-nan-is-false]]
(finiteness-first still applies — a NaN MAGI is rejected before this branch) and the `confidence.ts`
headline quantization (which DOES help, because its grid is deliberately coarser than the band edge).
- **Refinement, 2026-09-26 (the IRMAA price frame, `1c97f55d`):** IRMAA's lines are whole NOMINAL
  dollars, but the engine now compares them in the MAGI year's REAL dollars (`irmaaScheduleAsCompared`:
  the nominal line ÷ that year's `cumulativePriceIndex`), so once the MAGI year passes the index anchor
  a compared line generally sits OFF the whole-dollar grid. The no-`ceil` rule above holds and matters
  more: a `ceil`/`round` on real MAGI would MOVE the compare off the nominal test, not merely fail to
  stabilize it (`irmaaTierApplies` compares raw).

## Corrected (2026-12-07): a rail aimed AT the threshold makes its exact value the common case, not measure-zero

The Key Insight above says exact-threshold inputs are "measure-zero in real (float-messy) runs anyway". That stops
being true the moment code AIMS at the threshold. The bracket-fill order's marketplace rail
(`magiLandscape.acaCliffFillHeadroom`) returns the closed-form fill K = the limit less the year's committed income,
which lands marketplace income exactly on the limit in that module's own sum. The ACA solve re-adds the same parts in
its own order and lands at the limit + 1.455e-11. The compare is raw (since U12, `healthOverlay.ts` contract 2), so
`overCliff` is true and the year pays its whole premium. Gap 6's U11 review (round 1's engine area, b9-cloud-20) found
it on 12 of 400 households typed to four decimals; one probe, Social Security $6,069.585 and ongoing income $58,015.565
under bracket-fill, paid the full premium, and a marketplace-limit line plan there converted $0. The "conservative"
side of the compare is no comfort here: at a reachable point it charges a whole year's premium the household would not
pay (gloomy, and the solver ranks the four policies with it).

The fix (`9db48ed`, b9-cloud-21, `magiLandscape.acaCliffFillLanded`) keeps the limit and the raw compare and moves only
the landing: where the solve's own sum reads the fill over, the fill steps down by its overshoot (at least one float
step), never below the RMD; every other year's fill is K bit for bit. Which sum counts as "the solve's own" turned out
to be a lesson of its own (insight 146's 2026-12-07 extension: the producer, not a sibling that adds the same parts).

**Corrected rule:** an exact-threshold input is measure-zero only when nothing aims at the threshold. A closed form, a
rail or a search that lands ON a raw-compared line makes the line's exact value reachable, so the landing must sit at
or under the line in the arithmetic of the code that makes the comparison.
