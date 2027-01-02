---
title: "A what-if and the plan after Apply disagreed, so the what-if was changed to match and a test held the two equal: both were now wrong, and a third place on the same page had been right all along"
date: 2027-01-02
phase: The typed stops' what-ifs (U7, `28271fdd7`) and the code review that undid it (`1c13c71fe`)
modules: [src/ui/workbench/whatIfRun.ts, src/intake/intakeMap.ts, src/ui/workbench/__tests__/whatIfStops.test.ts]
tags: [agreement, consistency, equality-test, two-sides-equal, third-reading, which-is-right, what-if, apply, saved-left-over, odds-by-stop-year, odds-bar, stop-this-year, single-source, symptom-fix, gloomy]
---

## Problem

A household had said that money left over in a working year is saved. A what-if that stopped work partway through this year counted
that money and read 41.0 futures in 100. The plan after Apply read 39.5. Two answers for one plan is a fault, so the what-if was
changed to leave the money out. A test then held the two equal, input for input, in nine cases.

The code review found a third figure. The bar for this year in "Odds by stop year" still counted the money. On a made-up couple with
$50,000 saved a year, the bar read 57 in 100 beside 53 on the what-if and 53 on the plan after Apply.

## Root Cause

The plan was the one that was wrong. With a stop this year it had no whole working year to show on the card, and the code that reads
the saved answer needed that picture. So the answer was there and nothing read it. The money was real: the household earned it and
said it is saved.

The fix asked "how do I make these two agree?" and took the plan as the truth, because the plan is what gets saved. Nobody asked which
one was right. The test then locked the choice in. An equality test passes just as well when both sides are wrong.

## Fix

The saved answer is now judged on one whole working year, even when the stop is this year, so the plan counts it. The bar, the
what-if and the plan after Apply carry the same figure, and the test compares all three, at two amounts, both from this year and to it.

## Key Insight

Two places that disagree tell you one is wrong. They don't say which. Before making them agree:

1. List every place that prints the figure, or that runs with the same input. A third reading often settles it, and often nobody had it in mind.
2. Work out the right answer from what the household said, without reading either side.
3. Change the wrong one. Then hold all of them equal in one test, and hold one of them to the figure from step 2.

If the cheaper fix is to take something away from the side that has more, stop. Dropping what the household told us is how two
places come to agree on less than the truth.

## Also Applies To

- [[180]]: a guard put in one host misses its siblings. This is the same miss for a figure.
- [[241]]: the list of readers is usually one short.
- [[214]]: a check that matches every count has not checked what the counts mean.
