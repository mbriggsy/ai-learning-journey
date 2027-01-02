---
title: "A right answer can arrive a third slower and only a timeout says so: scaling the tax brackets by year kept every figure correct and made each simulated year 33 to 39% slower, and it reached the app with six browser checks red"
date: 2026-12-19
phase: the finish plan's step 8 (b9-145 to b9-147)
modules: [src/engine/taxCore.ts, src/engine/dateSearch.ts]
tags: [performance, hot-path, map-lookup, flat-array, float64array, heap-number, taxCore, gross-up, timeout, verify-fit, ci-duration, cpu-profile, bench, parent-commit, bit-identical, many-small-changes, sum-of-slowdowns, inside-the-noise, ci-machine-spread, two-to-one, fastest-with-fastest, red-job, second-red, failing-test-names, tablewidest]
---

## Problem

Six browser checks on `?seed=dateinherit`, `dateloan` and `dip` went red on CI. Each waited 150 seconds for a final answer
that never settled. All six passed on the laptop. The first handoff could not say whether CI was slow or the app was, and the
change had already gone to the app's own address.

## Root Cause

The tax brackets had just become a figure per year (`279cf7104`). The figures were right. Each tax calculation now went
through three or four keyed map lookups, and each year's scaled brackets were small frozen objects whose decimal edges the
JavaScript engine stores apart. The gross-up runs that code several times per pass, per year, per future. Nothing in the
suite times the engine, so a third more work on every simulated year read as six unrelated timeouts.

Two facts were on hand from the first red run. The job's own length had gone from 29 minutes to 40. And the search does a
fixed amount of work, 11 stop years on a pinned number of futures, so a longer search can only mean a dearer year.

## Fix

One record per year and filing status, found by its place in a plain array, with the edges and rates in flat number arrays.
The arithmetic and its order did not change. Timed against the commit before the bracket change, with the two versions run in
turn on a quiet laptop, a simulated year went from 1.33 to 1.39 times the old cost down to 1.04 to 1.07. Every dev household's
whole result came out identical to the bit.

## Key Insight

When a check times out on work of a fixed size, the timeout is a measurement. One job's length against the last green run's
settles nothing, since CI's machines differ by about two to one (the 2027-01-02 section below). Don't call the machine slow
on it, and never raise the limit first: the person using the app waits too. Time the commit against its own parent, in turn,
with nothing else running. Any change inside the yearly loop owes that timing when it is made, because no test will ask for it.

## Also Applies To

- A keyed cache in a hot loop: it saves the work and still costs the lookup. A dense key (a year, an index) wants an array.
- [[148]]: measure on a frozen copy of the parent. [[121]]: the other cause of the same symptom, too many workers for the cores.

## Extended (2027-01-02): many slowdowns "inside the noise" add up to a tenth, one job's length proves nothing, and a red job can hide a second red

- **The sum.** In about two days at the end of December, some forty commits changed the two files of the yearly loop. The lanes
  that timed themselves compared with their own parent, and each gap was smaller than its spread: one read 2.14% slower with
  runs 4% apart, another 4% to 8% on a machine that swung wider. CI's time for one search (`?seed=tablewidest`) still rose about a
  tenth end to end, on the fastest machines and the slowest alike: 840 to 924 seconds, and 1,613 to 1,779.
- **The check this file used to give.** Over 56 green runs in four days that search took 840 to 1,779 seconds, in no order. So
  29 minutes against 40, the clue above, could have been the machine alone. The bench against the parent is what proved it.
- **The second red.** Main's unit job was red on a stale quote. The commit that cured it was red again, on a made-up $72,000 that
  the constants gate refuses because it equals a printed deposit limit. That failure had stood in the log since `69a712baf`, and
  nobody had read past the job's colour.

What it adds: after many small changes to one hot path, time the sum once, against the commit before the first. To read a slowdown
from CI, compare the fastest runs with the fastest and the slowest with the slowest, over ten or more. And on every red, read the
names of the failing tests, each time. "Still red for the known reason" is a claim about the names, not the colour.
