---
title: A convergence probe that contradicted sound algebra was sampling the wrong regime, not refuting it
date: 2026-06-06
phase: P1·U2 (tax overlay) M4 — SS provisional-income fixed point
modules: [src/engine/taxOverlay.ts]
tags: [fixed-point, convergence, contraction, social-security, tax-torpedo, measurement-vs-analysis, GROSS_UP_MAX_PASSES, fixed-point-regime, converged-year, pre-draw-inputs, own-draw, torpedo-capped, higher-taxes, taxRateFactor, slope-witness, real-gross-up, scan, 0.869]
---

## Problem

After folding the Social-Security provisional-income layer into the gross-up fixed point
(`solveGrossWithdrawal`), I needed the worst-case iteration count to justify the
`GROSS_UP_MAX_PASSES` cap. My contraction algebra said the worst case was k ≈ 0.685 (the SS
"tax torpedo": an ordinary dollar pulls up to 0.85 of an SS dollar into income, so the income
response is ×1.85; at the 37% bracket k = 0.37 × 1.85 ≈ 0.685), needing ~76 passes. I then
"measured" it and got **33 passes** — which seemed to refute the algebra. Trusting the
measurement, I rewrote a correct code comment into a wrong one ("64 already had margin / the
0.685 corner is not jointly reachable"). The adversarial review flagged the comment; re-probing
proved the algebra was right all along.

## Root Cause

My probe drove the fixed point with a **large `net`** (e.g. net = $2M). A large net pushes
provisional income past the `0.85 × SS` inclusion cap, so taxable-SS goes **flat** (inclusion
slope → 0) and the torpedo turns **off** — k reverts to ~0.37 and convergence is fast (~33
passes). The k ≈ 0.685 worst case is reachable **only at a large benefit with a *small* net
draw**, where the fixed point lands in the top bracket *while taxable-SS is still uncapped*.
Re-probing at **net = 0** confirmed the slow regime: ~64 passes at SS $1M, ~80 at $5M, ~91 at
$500M — logarithmic growth matching ln10 / ln(1/0.685). The measurement never refuted the
algebra; it silently sampled the cheap regime.

## Fix

Re-probed at net = 0, restored the correct contraction comment with the measured tail numbers,
kept `GROSS_UP_MAX_PASSES = 128` (now *proven* necessary for the high-benefit tail — the
validated input domain does not bound the SS benefit; 128 covers any tax to ~$10^13), and
extended the convergence stress sweep to SS $5M so the slow tail is locked in CI.

> **Out of date (corrected 2026-10-31):** the cap is no longer 128. Pricing state tax raised the
> worst case, and the cap went up with it on 2026-07-15 (`c7e5936c`). The current cap and its
> derivation live in the comment above `GROSS_UP_MAX_PASSES` in `src/engine/taxOverlay.ts`: read them
> there. The lesson below stands.

## Key Insight

**When a measurement contradicts sound algebra, suspect the probe is sampling the wrong regime
before you trust it over the analysis.** A piecewise-linear/capped system has multiple regimes;
a single probe point can sit entirely inside the benign one. Vary the input along the axis the
algebra says controls the worst case (here: small vs large `net`, which flips the SS cap), and
confirm the probe reaches the regime you're trying to bound. The honest move is not "measure
*or* derive" — it's reconcile them, and a clean contradiction usually means the probe is wrong,
not the math.

## Also Applies To

- **M5 (Roth conversion + cap-gains/QD stacking)** extends this *same* fixed point — cap-gains
  add taxable income to provisional, shifting the contraction. Re-derive k and **re-probe at
  small net** before trusting `GROSS_UP_MAX_PASSES`.
- Any fixed-point / Newton cap justified empirically where the rate depends on which linear
  piece (bracket, phase-out band, inclusion cap) the solution lands in.
- The healthcare overlay's ACA/IRMAA cliffs (U3) — same capped-then-flat shape; a convergence
  or sensitivity probe must straddle the cliff, not sit to one side of it.

## Extended (2026-12-09, the engine-stresses plan's U5 `4d3c361a`): the regime to sample is the one at the fixed point, not the one at the inputs before the year's draw

Higher taxes' top factor (f = 1.2) scales the derivation's worst slope to 0.78 × 1.2 = 0.936, and U5 (b9-48) needed a
witness: a real household whose converged year sits above the law's 0.78. The obvious candidates read low:

- A household living on a large benefit with almost no other income sits on the torpedo's uncapped side at its
  inputs. But its own tax is drawn from pre-tax money in the same year, that draw is income, and at f = 1.2 the draw is
  big enough to push the benefit's taxable share to its 85% cap: the torpedo switches off and k reads about 0.49, at
  any benefit size (the comment over the f = 1.2 sweep in `src/engine/__tests__/taxOverlay.test.ts`).
- The surtax's 0.758 witness (`netInvestmentIncomeTax.test.ts`, KTD7) measures the slope of the tax functions straight
  from a pre-tax dollar of 0 to $1,000, with no gross-up at all, so no draw of its own ever lands in its year.

The witness that reads the regime came from an 8,640-point scan of real fixed points, each k measured as 1 − Δnet ÷
Δgross through the real gross-up (each point run again at a $100 step of net, 17,280 runs). Its highest at f = 1.2 was 0.869: joint, rent $140,000, a
$1,000,000 benefit, and a full-basis taxable account sized just under the year's tax ($200,000 at f = 1.2, $100,000 at
the law's rates), so the marginal dollar is pre-tax while the pre-tax draw stays too small to cap the torpedo. That is
(0.37 × 1.85 + NC's rate) × 1.2, the 37% tail with the torpedo live, and the slope arm pins it above 0.78 and under
0.936.

What it adds: in a fixed point the solution's own output feeds its inputs, so the regime a household sits in is a fact
about the converged year, not about the inputs you typed. A probe that reads the slope before the year's own draw (or
skips the gross-up) can sit in a regime the real year never reaches. Measure k through the real solve, and choose
inputs whose converged year lands in the corner, which may mean sizing one input against the answer (here, an
account just under the year's tax).
