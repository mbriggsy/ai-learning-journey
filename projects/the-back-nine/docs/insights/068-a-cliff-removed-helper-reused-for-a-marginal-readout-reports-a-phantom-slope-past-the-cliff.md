---
title: "A cliff-removed helper reused for a marginal readout reports a phantom slope past the cliff"
date: 2026-07-03
phase: Act 3 (the levers)
modules: []
tags: [helper-reuse, cliff, discontinuity, marginal-rate, derivative, branch-ownership, reused-zero, composition, pa-floor, seed-move, newly-reached-branch, block-vs-marginal, with-and-without, own-lever, counterfactual-run, roth-conversion, aca-cliff, yearly-yield, hand-re-derivation, cautious-direction, health-sheet, insight-111]
---

# A cliff-removed helper reused for a marginal readout reports a phantom slope past the cliff

**Date:** 2026-07-03 · **Unit:** P3·U11 (the shadow-rate readout) · **Caught by:** the ultramode correctness lens; verified against source

## Problem

`slidingScalePtc` is deliberately **cliff-removed**: the 400%-FPL cliff is applied by its ONE
consumer that owns the branch (`solveAcaFundedGross` hoists the discontinuity into an explicit
two-candidate compare, because a bisection oscillates across it). That division of labor is
correct — *for the solver*.

U11 then reused the same helper for a **marginal** readout: the shadow-rate line probed
`(PTC(magi) − PTC(magi + 1000)) / 1000` to quote "the marketplace help the next dollar burns."
The readout overstated the marginal rate by a phantom term.

## Root Cause

For an anchor **at or past the cliff**, the cliff-removed helper happily returns the
flat-extended top-band slope (~10¢/$) — a smooth drag the real household cannot experience,
because its credit is *already zero*. (A smaller sibling: a $1,000 forward probe that
*straddles* the 133%-FPL applicable-% jump averages that discontinuity into the slope.)

Both errors were **conservative-direction** (a scarier number, never the calm-but-wrong sin),
which is why they survived to review — nothing downstream could notice a teaching percentage
being too high.

## Key Insight

**A helper that was deliberately stripped of a discontinuity is only safe in consumers that
re-own the branch.** When you reuse it for a *derivative* quantity (a slope, a marginal rate, a
finite difference), the missing branch doesn't just shift the value — it manufactures a smooth
gradient where the true function is flat (past a cliff) or jumping (across a threshold). Every
new consumer of a cliff-removed/step-removed primitive must answer: *who applies the branch
here?* If nobody does, gate the derivative on the branch's own predicate (here:
`cliff === null || anchor ≤ cliff` before adding the drag) or bound the probe window away from
every known discontinuity — the table's own jump list already exists
(`applicablePctDiscontinuityFractions`) precisely so consumers don't rediscover this.

## Fix

`healthSheetChrome.composeHealthSheet` zeroes the drag term when the empirical anchor sits past
a live cliff (the credit is gone; the honest marginal is the ordinary bracket alone). The 133%
straddle stays as a disclosed, conservative, teaching-grade residual — its fix (a bounded probe)
rides whenever the readout earns more precision.

## Also Applies To

- `slidingScalePtc` (cliff-removed) vs `solveAcaFundedGross` (owns the 400% branch).
- `applicableContributionFraction` (jump at 133% in the reverted table) — any finite-difference
  probe through it can straddle.
- The same shape to watch at Act 4: the solver's cliff-aware oracle must not read marginal
  slopes through cliff-removed primitives either.

## Extended (2026-10-29, the A6 review, b9-14) — a ZERO reused in a new composition can be a hole

The same reuse hazard holds for a figure, not only a helper. PA's working-year floor pair is 0 because the increment
over pay is pay-invariant (the floor's own question). A6's check asked a new question — what does the outside income
cost by itself? — inherited that 0, and charged PA nothing on a pension or on investment income (the A6 review's
money-law lens; its skeptic reproduced $675.40 a year). Before composing a reused figure into a new total, re-ask
what it MEANS: a zero returned for one composition's reason is not a zero for the next.

## Extended (2026-12-03): the gate asks which side of the cliff the year sits on, never what put it there, and a change that moves a seed across the cliff is that branch's first real test

The yearly yield build's U4 (`e1ac4109`) started charging the brokerage account's yearly interest and dividends. That
pushed the `health` family's first year past the marketplace line of about $84,600 (`health`'s income 65,125 → 90,875;
`healthnc` and `healthgap` 66,032 → 92,261). The seed gate had pinned no seed past the line before, so this insight's
gate now fired on a shipped seed for the first time: the drag went to 0, and the conversion tile fell from 22¢ to 12¢ on
`health` (26¢ → 16¢ on the North Carolina twins). The builder re-derived 12¢ and 16¢ by hand, the seed gate pinned them
("PAST the cliff the credit is already gone, so a converted dollar loses none of it: 0¢"), and the build's review (a
plan-fidelity lens and an adversary, both at xhigh) found no blocker.

U6's Caddie walk did (`docs/caddie/cold-read-log.md` 2026-12-03 (b9-5), M1; all three refuters upheld it, two through
the engine). The year's middle income already held the household's own $20,000 conversion, and that conversion is what
took the year past the line: 10 of 10 futures past it with the conversion, 0 of 10 without. So 12¢ priced a dollar
converted on top of a conversion that had already cost the year's whole discount, and a reader multiplied it out to
"converting $20,000 costs about $2,400 a year". Worked by hand, the conversion cost about 61¢ a dollar. Measured through
the app's own calls, it cost $2,991 of tax plus $10,301 of lost discount, $13,292 on $20,000, about 66¢ a dollar
(`3ec204d1`). The register had filed "past the line the dollar costs only the tax" as a refuted finding because it errs
cautious; `090d1958` amended that line: it holds only where the year is past the line without its conversion.

Why the gate missed it: `creditAlive = cliff === null || anchor.acaMagiP50 <= cliff` (`src/ui/healthSheetChrome.ts`)
reads the year's income after the conversion, and the readout carried no conversion figure, so nothing could tell
"past the line on its own" from "past the line because of the plan's conversion". Its comment says the household
"cannot actually lose twice"; here it had not lost the discount once until the conversion. The fix (`3ec204d1`) added
the year's conversion and tax to the readout (`conversionP50`, `taxPaidP50`), asks a second run on the same futures
with only the anchor year's conversion taken out (`conversionCounterRequest`), and prices that one conversion as a
whole, tax plus lost discount, where it is what takes the year past the line (`conversionPastFact`). Where the year is
past the line on its own, the tile reads the tax alone. That block priced one year, and the plan converts in four: the
block's words are insight 162's case, its widening to every marketplace year the plan converts in (`5fc7b189`) is
insights 139 and 027's, and its sum is insight 062's.

**What it adds:**

- This insight's own fix is right about the next dollar and wrong as the price of the move when the move is what
  crossed the cliff. A per-dollar rate read at the end of a move that crossed a cliff is not what the move costs. Before
  quoting a per-dollar rate near a cliff, ask whether the household's own lever decides which side of the cliff the year
  sits on; where it does, price the whole move as the difference between a run with it and a run without it.
- A change that moves a seed across a threshold makes a branch real for the first time: insight 111's law, with an
  engine change in place of a gate fix. Re-deriving the moved figure by hand, by the branch's own rule, proves the
  branch did what it was written to do, not that it prices the right thing for why the seed is now there. The yield
  plan re-tuned `healthss` to keep a seed under the line and named `health` the "over-cliff arm" without reading what
  that arm priced. When a change lands a seed in a branch no seed took before, read the branch for what it prices.
- A direction filed as cautious was judged on the cases its branch was written for. Check it again when a new kind of
  household reaches the branch.
