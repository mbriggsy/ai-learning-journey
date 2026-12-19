---
title: "A fallback that changes what a number means must not reach a comparison: a strategy that lost the couple's date read \"work stops in 2028, in your plan today 2036\", because the year fell back to the essentials' date and was set beside a full-budget one"
date: 2026-12-19
phase: the finish plan's step 7, the working couple's strategy (b9-139)
modules: [src/intake/stopYears.ts, src/ui/screens/tax/strategiesView.ts]
tags: [fallback, comparison, like-with-like, datePairsOf, pickDateWords, stop-year, essentials-date, full-budget, track, lost-date, calm-but-wrong, rosy, null-over-fallback, step-7]
---

## Problem

Tax Strategies says what a recommended strategy does to the year work stops. On `datesplit`'s couple with $2,200 a year
more spending, the plan's date on the full budget was 2036, and the strategy had no full-budget date at all. The card read:
"With this strategy, work stops in 2028. In your plan today, work stops in 2036." A lost date was told as eight years
sooner. The step's one fresh reader found it by running two real date searches (`508c54cc0`).

## Root Cause

The household's headline year has a fallback: where the full budget has no date, it is the date for the essentials alone.
On the headline that is honest, because the page says which of the two it is. `datePairsOf` took the year and dropped
the part that says which (`track`). The pair then held a full-budget year on one side and an essentials-only year on the
other. A budget couple that loses its full date nearly always still has an essentials date, so the sentence written for a
lost date almost never printed.

The tests were green. One fed hand-typed pairs that `datePairsOf` cannot produce; another pinned the wrong reading.

## Fix

`datePairsOf` counts the headline year only where its track is the full budget, else null. Null reaches the "lost",
"found" and "still has no date" sentences that were already written. The essentials' date keeps its own line. The test
builds both sides from date outcomes.

## Key Insight

A fallback is safe where the page names it and unsafe where the value travels without its name. Before comparing two
values, ask whether either can come from a fallback. If so, carry what kind each one is and compare like with like, or
use null and say there is nothing to compare. Null has words. A stand-in has the wrong ones, and they can point the rosy
way.

## Also Applies To

- Any delta, arrow or "in your plan today" line built from a headline reading: the odds, the count, the lifetime cost.
- The same reader found the search itself running at the fallback year while spending the full budget, and two tabs
  saying "full budget" over essentials-only figures. One fallback, three readers: list every reader of a value that has
  one.
- [[201]]: a door that falls back to a list position opens a different record. [[029]]: build a fixture through its
  producer.
