---
title: "Rank on the figure you print: the strategy search picked the plan that was cheapest on average while the page was to print the middle future, and the pick read worse than its own runner-up on both printed figures"
date: 2026-12-19
phase: The finish plan, step 7 (the withdrawal strategy for a working couple, `d164dbef5`)
modules: [src/engine/solver/objectiveHeadline.ts, src/engine/solver/select.ts, src/engine/solver/oddsTrade.ts, src/engine/validation/evaluate.ts]
tags: [ranking, objective, headline, mean-vs-median, average, middle-future, skew, runner-up, winner, recommendation, solver, pay-less-tax, leave-more, single-source, goalMiddleReal, assertObjectiveMatchesHeadline, guard-blind, dominated-pick, working-couple, grade, confidence-word, fairly-sure, recommendGradeOddsOnly, ranking-key-change]
---

## Problem

For a couple still working, the search kept the plans whose odds were within a quarter of a point of the best, then took
the cheapest. "Cheapest" meant the lowest average lifetime cost. The page was to print the middle future's cost, because
the richest futures pull the average far up.

On `datesavedfourbuckets`, at 16,000 futures and on the goal of paying less tax, the pick cost $535,000 in the middle
future and lasted in 12,585 futures. Its runner-up cost $519,400 and lasted in 12,617. The plan as it stood cost
$526,300. So the recommended plan would have stood on the page beside a runner-up that beat it on both figures.

## Root Cause

Each choice was right alone. The average was the existing statistic, and the middle was the honest one to show. On skewed
money the two can order the same plans differently.

There was already a guard that the ranked figure matches the shown one (`assertObjectiveMatchesHeadline`). It recomputes
the stored headline, which is an average, and compares it with an average. It knew nothing of the middle figure the new
page would print, so it could not catch this.

## Fix

With someone still working, the goal ranks on the middle future's figure. One function, `goalMiddleReal`, gives that
figure to the ranking and to the printed row. The tie-break for the plan with the best odds reads it too. With everyone
retired, the average still does both jobs.

It was measured before it landed: eight couples, every plan ranked both ways and then read on a second set of futures.
Ranked on the middle, the pick was never worse. It was better on one couple of eight for paying less tax ($19,000) and on
two of eight for leaving more.

## Key Insight

A winner has to win on the figures the reader sees. Feed the ranking and the printed row from one function, so they
cannot drift apart. When the displayed statistic changes, the ranking is one of its readers. And check what a "ranked
equals shown" guard actually compares: it protects only the figure it was given.

Before shipping a ranked list, print the winner and the runner-up side by side in the page's own figures, and look for a
row where the runner-up wins all of them.

## Also Applies To

- Any list sorted on one statistic and labelled with another: an average beside a middle, a rounded count beside a raw
  share, a score from one set of futures beside a figure from another.
- The all-retired search, if its page ever moves from the average to the middle future: the ranking has to move in the
  same commit.
- Insight 141: a headline figure and its caveat must share one population. Here the ranking and the headline must share
  one statistic.

## Extended (2027-01-02, `8f353f7fa` and `c93c5058b`): a word of confidence rests on the figure that made the choice

The fix above moved the ranking to the middle future's dollars. The grade beside the pick went on reading the odds. On a made-up
working couple the card said "fairly sure" over a pick that led by $173 on about $1.1 million. Over 21 other sets of futures
that lead was $0 or less in 10. The pick's odds were ahead in all 21, so the grade was right about the odds and had never looked
at the choice. The card now says what was checked and what was not (`recommendGradeOddsOnly`, `src/ui/copy.ts`; the measurement
is in `docs/decisions/survival-tie-tolerance.md`).

What it adds: a grade is one more reader of the ranking's figure. When the ranking key changes, list every claim of confidence
built on the old one in the same build. Each must read the new figure, or say what it did check.
