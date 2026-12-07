---
title: "A crown that flips when the engine starts charging a new input may be the input's real dollars or a residual of how the model charges it, and neither the residual's per-path direction nor an argument about which plan it hurts can say which: U4's yearly yield flipped three of four crowns while its first residual read gloomy on every path it moved"
date: 2026-12-03
phase: Act 5 · U23 the yearly yield build (U4's crown diagnosis, b9-3, `9b8d07a9`)
modules: [src/engine/simulate.ts, src/engine/taxOverlay.ts, src/engine/solver, docs/plans/features/yearly-yield-build-spec.md]
tags: [crown-re-read, crown-flip, diagnosis, attribution, residual, model-residual, truth-run, two-pass, capture-pass, strip-the-input, reproduce-to-the-dollar, whole-solve, ranking, runner-up, grade, near-tie, per-path-direction, net-direction, lead-not-diagnosis, frozen-copy, scratch-patch, yearly-yield, taxable-yield, R20, KTD16, solver-17, runner-up-swap, hinge-sentence, winner-card, rv-arm, near-tie-below-winner, field-by-field, U12]
---

## Problem

U4 (`e1ac4109`, solver 17) started charging the brokerage account's yearly yield. The crown re-read (`b2881e87`)
flipped three of four crowns: `surplus` swapped its winner and runner-up (`bracket-fill:185721` now over
`bracket-fill:148300`), `order` crowned `bracket-fill:28922` over `bracket-fill:0` (it was `bracket-fill:34597` over
`proportional:49070`), and `health` crowned `taxable-first:15335` over `bracket-fill:15335` (it was `proportional:0`
over `baseline:proportional:20000`). The plan's rule: a flip the yield's own dollars cause is the truth and ships; a
flip caused by one of the model's known shortcuts goes to a council.

Those shortcuts (R20 in `docs/plans/features/yearly-yield-build-spec.md`) were already measured path by path in b9-2.
(1) The yield is figured on the year's opening balance, even on dollars drawn at the year's top ($480,000 opening and
$60,000 drawn: the yield is still figured on $480,000). It read gloomy on every path it moved, rosy on none of 2,613.
(2) Required-withdrawal money spilled into the brokerage account earns no yield in the year it arrives. It read rosy
on the paths it moved. And the plan held an argued lead: shortcut (1) charges a plan that draws brokerage money at the
year's top more, so it leans against `health`'s taxable-first winner, not toward it. None of that says whether a
crown would stand without the shortcuts.

## Root Cause

A per-path direction is a fact about one figure on one plan. A crown is a comparison across the whole list of plans,
and a shortcut that reaches every plan charges each by a different amount, so its effect on the order is unsigned until
it is computed (insight 133: a lean on both sides of a comparison has no net direction). Here the two shortcuts also
run opposite ways. The argued lead reasoned about two plans, while the solver's pick, its runner-up and its grade read
every plan, so a near-tie for second place was outside its view.

## Fix

Two reruns on a frozen copy (scratch tools in `b9-yield-tools/u4-diagnosis/`, never committed):

- **Strip the input.** `channel.mts` ran each crown's plans on the solve's own two seeds with the yield on and with the
  yield profile taken out of the overlay. With it out, every plan it ran read the solver-16 figures to the dollar
  (`health`'s `proportional:0` on seed B: $2,283,013 left behind, 95.025% lasting); with it on, the solver-17 figures
  (`taxable-first:15335`: $2,121,854). So U4's whole move is the yield. The conversion amounts on the plan grid moved
  only because the starting point now counts year 0's yield as income already committed (`order`'s $5,675 a year lower,
  `34597` to `28922`; `health`'s $17,399 lower, `32734` to `15335`), so the old plans no longer existed on the new code
  and had to be rebuilt on the same conversion window to compare them.
- **Correct the shortcuts and rerun the whole solve.** `patch-truth.mjs` patches the copy's `simulate()` and
  `taxOverlay.ts` so every simulate call the solve makes runs twice: a capture pass records each path's brokerage draw
  and required-withdrawal spill, year by year, then a truth pass figures the yield on the opening balance less that
  draw plus half the spill. Two passes are needed because the yield is figured at the year's top, before the year's
  draw is known (one pass deep: the truth pass reads the built run's draws). The corrected solve crowned the same
  three winners, so each traces to the yield's dollars and ships (for `health`, the yield lifts a taxable-first plan's
  early income over the poverty line, where the marketplace credit starts: year-0 net premium $19,200 to $2,979).

The runner-up and the grade did not hold. On `health` the corrected run put `proportional:0` second and graded it a
coin-flip (built: `bracket-fill:15335` second, "just do it"); on `order` it put `proportional:43395` second (built:
`bracket-fill:0`). Both new runners-up had stood third in the built ranking, so a rerun of only the built top two would
have shown them in the same order and passed. That half went to council `wf_61a00a4d-cc4` and was fixed at solver 18
(`a32459a4`); why the grade followed whichever plan ranked second, and the fix, live in [[099]]'s 2026-12-03
extension. The argued lead held for the winner it argued about and said nothing about second place.

## Key Insight

**To tell a ranking move the new input made from one the model's shortcut made, measure it twice; never argue it.**
First strip the input and demand the old read to the dollar: then the move is the input alone, nothing else the commit
touched. Then rerun the whole solve (every plan, both seeds, the pick, the runner-up, the grade) with the shortcut
corrected, and compare the crown field by field. A field that holds is the input's truth and ships; a field that moves
is the shortcut's and goes to a council. A shortcut's per-path direction and an argument about which plan it hurts are
leads, not a diagnosis, and correcting only the crowned pair misses the plan that rises from third.

## Also Applies To

- Every later build that charges a new input with recorded shortcuts: the yield's third shortcut (a bond-heavy basis
  past its value) was counted but never run through a solve.
- [[099]]: its 2026-12-03 extension is the grade half of this diagnosis, a guard that named its comparator by rank
  place and so followed whichever plan the tie-break put second.
- [[133]]: a lean that reaches both sides of a comparison has no net direction; its 2026-11-29 extension measures the
  crown before and after a change, and this is the step when that crown moves.
- [[194]]: a shortcut's direction is counted per path against the expected truth; this runs the truth through the
  whole ranking.
- [[148]]: "only added" is proved by stripping the addition; here stripping the input proves the move is the input's.
- [[095]]: a diagnostic must run the shipped decision path, which is why the patch wraps `simulate()` itself rather
  than re-scoring two plans.
- [[163]]: a claim that something changes the answer is measured against the honest counterpart; the truth run is the
  built run's.

## Extended (2026-12-07): a re-read that checks the winners passes while the words move, so read every field a page prints

U12's crown re-read (b9-12, `d809cc7`) checked that every winner held once the marketplace limit was read by coverage
year: `health` kept `grid:taxable-first:15335` and its coin-flip grade. But its second and third places, tied at the
previous read, swapped, and `grid:proportional:0` (the plan that converts nothing) became the runner-up. The Winner
card's hinge sentence reads the runner-up, so it took its runner-up branch, and the RV chart-text arm that pinned the old
branch went red on CI (run 47285684525; re-pinned in `1a7bbf9`). The card printed the right words for the new ranking;
the re-read never looked at the field they came from.

**What it adds:** a crown re-read is complete only when it compares every field a page prints from the crown (winner,
runner-up, grade, the hinge sentence's subject), not the winner alone, and names the arms that pin each. A near-tie
below the winner is a field that moves.
