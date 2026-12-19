---
title: "A tolerance ruled in whole futures and compared on shares needs half a future added: \"within 40 of 16,000\" written as `best - x <= 0.0025` refused a plan exactly 40 behind at 10,880 of the 15,961 possible counts"
date: 2026-12-19
phase: the finish plan's step 7, the working couple's strategy (b9-137)
modules: [src/engine/constants/solver.ts, src/engine/solver/select.ts, src/engine/solver/__tests__/oddsTrade.test.ts]
tags: [tolerance, float, boundary, inclusive, survival-share, counts, futures, half-unit, quarter-point, workingTieTolerance, solverWorkingOddsGive, exhaustive-test, selection]
---

## Problem

Briggsy ruled that a working couple's strategy may give up a quarter of a point of odds for its goal: 1 future in 400, 40
of 16,000. The engine holds odds as shares, so the plain form is `best - x <= 0.0025`. That form refuses a plan exactly 40
futures behind at 10,880 of the 15,961 counts the best plan can have. It was seen while the rule was being built, before
it shipped (`d53bd39a0`).

## Root Cause

The rule is about whole futures and the compare is about floats. Neither a share like 13,940 ÷ 16,000 less another, nor
0.0025 itself, is exact, and the error can fall on either side. Away from the edge it never matters. A rule with "at most
40" in it lives on the edge, so whether a plan qualified depended on rounding.

## Fix

`workingTieTolerance(paths)` returns (0.0025 × paths + 0.5) ÷ paths: 40.5 futures, as a share. 40 is always in and 41
always out, because no real gap sits near 40.5. `oddsTrade.test.ts` walks every count from 41 to 16,000 and checks both.
It also counts how often the bare form fails, so the test says why the half is there.

## Key Insight

When a limit is a whole number of things, compare it halfway to the next one. The half moves the cut to a place no real
value can be, so float error has nothing to decide. The count is small enough to check every case, so test every case: a
sample at one round number can pass by luck.

## Also Applies To

- Any "at most N of M" or "at least N in 10" rule read from a share: a trigger, a band edge, a tie.
- Comparing the counts themselves as integers is as good, where both are at hand.
- [[012]]: float noise at an integer cliff. [[216]]: futures tied at a level, joined across one float step.
- [[146]]: the same habit for money, where the unit is a cent.
