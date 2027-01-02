---
title: "The engine disagreeing with a hand-derivation is the ORACLE running in reverse — trace the mechanism before \"fixing\" either side"
date: 2026-07-18
phase: Act 4 (solver & recommendation)
modules: []
tags: [oracle, hand-figure, hand-derivation, independent-derivation, disagreement, trace-the-mechanism, fixture, premise, basis, unscaled-basis, state-evolution, suspect-the-hand, crossed-test, tax-year, price-path, medicare-look-back, dont-bend-the-test]
---

# 091 — The engine disagreeing with a hand-derivation is the ORACLE running in reverse — trace the mechanism before "fixing" either side

## Problem

**Context (U14, 2026-07-18).** Authoring oracle case (i) (the constant-marginal-rate world), the fixture's closed form assumed `basis == value ⇒ realizedGain ≡ 0 for the whole horizon` and set growth to +3% real "because conventional-wisdom optimality is about growth." First run: the engine's lifetime tax came back **$20,818.58 higher** than the hand ledger on the taxable-first arm — and the engine was right. The taxable bucket's VALUE scales by growth every year while its BASIS deliberately does not (`taxOverlay.ts` — appreciation is unrealized gain; scaling basis would zero all future gain), so `basis == value` is true only at t = 0: every year-1+ draw realizes a growing gain fraction at the 20% stacked rate, feeding the gross-up. The premise didn't survive its own world's second year.

## Root Cause

**The reframe that matters:** the disagreement was not a fixture bug to patch — it was the **oracle working in reverse**. The whole DND-012 design exists so that when the engine and an independent derivation disagree, SOMETHING true is learned. Here the derivation was wrong, and the divergence pinpointed the exact omitted mechanism (unscaled basis) in one subtraction. Had the numbers been quietly reconciled by loosening the tolerance or "correcting" the engine-side expectation, the fixture would have shipped as a false gate.

## Fix

**The fix shape:** the case's POINT (a constant marginal rate) never needed growth — `r = 0` restores `basis == value` for ALL years and makes every closed form exact. The retired premise is now a NAMED rule boundary in the fixture ("r = 0 AND basis == value ⇒ realizedGain ≡ 0 in EVERY year — with r > 0 the unscaled basis makes year-1+ draws realize gains"), so the next author inherits the boundary instead of the trap.

## Key Insight

**Rules:**
1. **When the engine and an independent derivation disagree, treat the engine as a candidate truth and trace the MECHANISM of the divergence before touching either side.** The delta's magnitude and direction are diagnostic data (here: ~4,164/yr × 5 in the conservative direction → a per-year tax channel the ledger omitted → gains). "Fixing" the fixture to match, or the engine to match, without the trace converts the oracle into a rubber stamp.
2. **A fixture's world-premise must be re-walked against the engine's STATE EVOLUTION, not just its year-0 state** (insight 023's rule-selection walk, extended along the time axis): `basis == value`, "committed income pins the band," "the balance never exhausts" are all claims about EVERY year of the horizon — name the mechanism that could break each one (growth, drawdown, band drift) and either sit provably outside it (r = 0, sizing ledgers) or make crossing it the point of the case.
3. **Prefer the world that makes the closed form exact over the world that feels realistic.** A fixture is a derivation instrument, not a demo household — realism knobs (growth, vol, long horizons) that don't serve the case's discriminating mechanism only manufacture divergence surface. The realistic regimes belong to the stochastic batteries (S3/S4), which assert properties, not ledgers.

## Extended (2027-01-02): in three more landings the hand was wrong each time, by leaving out something the engine had

Each test was worked by hand before the engine ran, where two finished builds met.

- **The wrong year's table.** A 2027 tax figure used 2026's brackets. 2027 has its own printed ones.
- **One rate where the path has two.** A loan's balance in 2050 grew prices at 2.41% in every year. The plan's path is 2.41% through
  2035 and 2.4% after.
- **A missing input.** A couple near Medicare had no income entered for the years Medicare looks back at, so the first run failed.
  Then a draw that paid a Medicare bill was first read as a working year that came up short.

Each was traced before anything changed. No right code was "fixed", and no test was bent to pass.

What it adds: suspect the hand first, and look for what it left out before what it got wrong. Ask which year's table, which stretch
of the price path, and which figure from an earlier year the engine read and the hand did not. Then work the sum again from the
source, outside the app. Copying the engine's figure into the test ends the check. Suspecting the hand first is an order of work,
not a verdict: in [[240]] the engine was wrong, and the old hand-worked test was wrong with it.
