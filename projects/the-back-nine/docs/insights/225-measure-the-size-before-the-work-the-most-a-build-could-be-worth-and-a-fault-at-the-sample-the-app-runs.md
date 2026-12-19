---
title: "Measure the size before the work: hand-built plans showed the largest part of a planned build was worth little on five of six couples, and a fault that hit two households of four at 4,000 futures hit one of eight at the 16,000 the app runs"
date: 2026-12-19
phase: The finish plan, step 7 (the withdrawal strategy for a working couple)
modules: [docs/plans/features/working-strategy-build-spec.md, docs/plans/finish-plan.md, src/engine/solver/candidates.ts]
tags: [sizing, scope, measure-first, prize, upper-bound, probe, hand-built-plans, per-year-fields, build-size, schema-version, roth-window, withdrawal-order, sample-size, noise, small-sample, futures-count, fault-size, how-common, cut-the-build, finish-plan]
---

## Problem

Two sizes in one step were about to be taken on trust.

- **The prize.** The strategy was first described as an approach that changes by age: one aim from 60 to 65, another
  from 65 to 75. That meant a new save version and a change inside the engine's year loop.
- **The fault.** The search ranked on one figure and the page was to print another. On a quick run of 4,000 futures, the
  pick read worse than its runner-up on two households of four.

## Root Cause

An idea for a feature says what it does, not what it is worth. Its cost gets estimated and its benefit gets assumed.

A fault seen on a small sample has the same gap. On one of the two households the gap at 4,000 futures was $2,000 in
$2,033,000, with the same number of futures lasting. A gap that small can be noise.

## Fix

- **The prize was measured with plans built by hand.** The engine already took a different Roth amount each year and
  could steer the order of draws by year, so plans that change at 65 could be run with no new engine code. Across six
  made-up couples, changing the rules at 65 saved at most $21,000 more over a lifetime on five of them, and $83,000 on
  the sixth, with slightly lower odds. One Roth window that may start later took most of the gain, and the saved plan
  could already hold that. The age-by-age part was left out of version 1.
- **The fault was measured again at 16,000 futures**, the count the app runs, on eight households. For paying less tax,
  the pick lost to its runner-up on one. The fix was still right. The small run had made the fault look four times as
  common as it is.

## Key Insight

Before sizing a build, find the most it could be worth. Often the engine can already run the result by hand, even when
the app cannot offer it. If the best case is small, cut that part before it is designed.

Before judging a fix, size the fault at the sample the product really uses. A small sample is good for finding a fault
and poor for saying how common or how large it is. Quote the count beside the size.

## Also Applies To

- Any "it should also vary by X" idea (by age, by account, by year): run the two extremes by hand first.
- Any before-and-after table for a fix: use the app's own tier, or the fix gets credit for noise.
- Insight 148: once the change is worth making, it says how to measure the change itself.
