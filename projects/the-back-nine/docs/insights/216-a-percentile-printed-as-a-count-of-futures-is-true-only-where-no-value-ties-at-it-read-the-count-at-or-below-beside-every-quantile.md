---
title: "A percentile printed as a count of futures is true only where no value ties at it: Floor and Ceiling's \"1 in 10 futures have a year's spending at 85% ... or less\" sat on the rule's own lower limit, where 1,125 of 2,000 futures sit, so the frame read 5.6 times rarer than true"
date: 2026-12-15
phase: gap 9, U7 (the rule row's price figure; the Caddie pre-walk, b9-94, `e987eba1f`)
modules: [src/engine/spendingRule.ts, src/ui/screens/retirement/probabilityView.ts, src/ui/copy.ts]
tags: [percentile, quantile, tie, tied-values, nearest-rank, count-form, or-less, lower-limit, lattice, floor-and-ceiling, guardrails, futuresAtOrBelow, float-step, caption, rarer-than-true, calm-but-wrong]
---

## Problem

U7's caption printed the tenth-percentile future's low year as "With Floor and Ceiling, 1 in 10 futures have a year's
spending at 85% of what your plan spends, or less". On Floor and Ceiling 85% is the rule's own lower limit, and on
`floorceiling` 1,125 of 2,000 futures sit on it: "or less" described a set 5.6 times larger than "1 in 10". The
Caddie's pre-walk caught it by setting the caption beside the page's own fact two lines down ("about 56 in 100 futures
have a year at its lower limit"). The same tie shows off a limit: Guardrails' multipliers step on a lattice, and with
the skip off 156 futures tie at the printed level (0.729) and 323 of 2,000, 16 in 100, sit at or below it against a
nearest rank of 200 (b9-94's blind review, blocker 4).

## Root Cause

"N in 10 futures have X or less" is a count, but the figure printed is the value at a rank. Where many futures share
that value, the count at or below it is not N in 10. A floor, a cap, a limit or a lattice of multipliers piles futures
onto exactly the values a quantile lands on. Float rounding also splits a tie: at a lower share of 0.18 the 1,020 tied
futures split 668 and 352 one float step apart (`e987eba1f`).

## Fix

`e987eba1f`: the engine reports the count of futures at or below the pick's level, joined across one float step by a
tolerance of 1e-9, and what the low year spent (the lower limit, the essentials, or neither). On a limit the page prints
the count form ("about 56 in 100 futures have a year cut to its lower limit, 85% of what your plan spends: ..."), never
"1 in 10" or "or less"; off a limit the true "1 in 10 ... or less" stays. Pass 3 (`36883370f`) gave the tie off a limit
its measured count too.

## Key Insight

A quantile shown as "N in 10 ... or less" is a count claim, and it is true only where the count of futures at or below
its value is N in 10. Read that count beside every quantile the page prints, and print the count form where the two
differ. Expect ties wherever the engine clamps (a floor, a cap, a limit) or steps on a lattice, and join values one
float step apart before counting.

## Also Applies To

- Any "worst 1 in 10" or median figure of a clamped quantity: spending held at the essentials, a balance floored at $0
  (insight 176), a run-out future counted at what it last spent (insight 163's 2026-12-15 extension).

  > **Out of date (corrected 2026-12-15):** since the year after a run-out's U4 (`943d46f99`), fact 1's drift, fact 4's
  > survivor share and the drift pair count each year from a run-out on at what it paid, capped at the rule's last ask;
  > fact 2 keeps the council's run-out branch. A cap is a clamp, so this lesson's ties can sit at it. The current fold
  > lives in `src/engine/spendingRule.ts`, `runOutYearPaid` and the fold that calls it.
- Percentiles of figures rounded to a grain before ranking (insight 146).
- A "typical future" share read off a median where a mass of futures sits at exactly 100%.
