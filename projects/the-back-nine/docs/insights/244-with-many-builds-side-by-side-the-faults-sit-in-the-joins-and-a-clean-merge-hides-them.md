---
title: "Every build passed its own tests and its own reader, and the faults sat where two builds met, where git reported nothing"
date: 2027-01-02
phase: The December swarm (12-23 and 12-24) and the joined releases of 12-28 and 12-29
modules: [src/engine/lateSpouse.ts, src/intake/ownRates.ts, src/intake/__tests__/ownRates.test.ts, src/ui/planMove.ts, process]
tags: [parallel-builds, swarm, join, seam, clean-merge, no-conflict, rebase, stacked-branches, new-reader, changed-meaning, seam-test, seam-review, fresh-reader, asked-twice, same-cure, inflation, price-frame, pretax-premium, pay-test, grep-test, confirmed-find, cloud-lanes]
---

## Problem

In the last week of December many finished builds landed on main one after another. Each had passed its own tests and its own
fresh reader. In none of these places did git point at the fault:

- **A figure changed under a new reader.** One build took health premiums off pay before tax. Another had added a note on the
  first Social Security payment, and the note still asked with the whole pay (`3d747e795`). It told a made-up worker that pay
  could hold back some or all of the first year's payments. With the premium off, they start in April.
- **Two rules met on one line.** In a plan for one person, the pay test counted a quarter of a $6,000 premium as pay, and held
  back $15,510 in place of $14,760 (`385daa79c`).
- **Readers that never met the thing they should read.** One build let the household type its own inflation rate. Four places
  written by other builds still used B9's: the estate chart's loans, a later deposit's legal limit (two places) and the state
  deductions (their tests: `59cae9361`).
- **The same cure twice.** Two builds each noticed that a loan's early payoff year can fall behind a plan moved to a new year.
  Each added a question about it, on neighbouring lines. Git kept both, so the household would have been asked twice. The join
  made it one question, `balancesMoveLoan` (`a87616f89`).

Five builds that had each passed a reader were then read again, only where they meet. That read confirmed 33 faults, 22 of them
new in that release.

## Root Cause

Git compares lines. A fault at a join needs no shared line: one build changes what a figure means, and another, written at the
same time, reads it the old way. Neither build's tests can see it, because each was written when the other did not exist. Each
build's reader saw one half.

## Fix

What worked, in this order:

1. **List what each branch cures and which figure's meaning it changes**, beside the list of files both sides touched. The
   double question shows up only in the first list.
2. **After each rebase, read every file both sides changed**, then look for new readers of whatever the other side moved. A
   required argument makes typecheck list them ([[212]]). Where a bare 0 or a default still compiles, a test that searches the
   source names them, as `ownRates.test.ts` does for every call that prices a year.
3. **Write one test where the two builds meet**, its figures worked by hand before it is run, and see it fail without the cure.
4. **Give one reader everything that lands together**, with the meeting places as the whole brief. Check each find again before
   fixing it: that review's skeptics turned down none of the 33, so "confirmed" was not a hard test.

## Key Insight

A clean merge says two builds did not edit the same lines. It says nothing about whether they agree. When builds run side by
side, the join is a piece of work of its own, with its own list, its own test and its own reader. Ask of every pair: what does
this one now mean differently, and who in the other one reads it?

## Also Applies To

- [[083]]: agents in one folder disturb each other while they work. This is the later half: separate folders, and the trouble
  comes at the merge.
- [[226]]: two figures that stand side by side belong in one push.
- A single long branch, rebased after main has moved for a week: main is the other build.
