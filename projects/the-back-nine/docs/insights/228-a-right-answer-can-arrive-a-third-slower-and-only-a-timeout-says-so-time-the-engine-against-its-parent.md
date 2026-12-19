---
title: "A right answer can arrive a third slower and only a timeout says so: scaling the tax brackets by year kept every figure correct and made each simulated year 33 to 39% slower, and it reached the app with six browser checks red"
date: 2026-12-19
phase: the finish plan's step 8 (b9-145 to b9-147)
modules: [src/engine/taxCore.ts, src/engine/dateSearch.ts]
tags: [performance, hot-path, map-lookup, flat-array, float64array, heap-number, taxCore, gross-up, timeout, verify-fit, ci-duration, cpu-profile, bench, parent-commit, bit-identical]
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

When a check times out on work of a fixed size, the timeout is a measurement. Compare the job's length with the last green
run's before calling the machine slow, and never raise the limit first: the person using the app waits too. Then time the
commit against its own parent, in turn, with nothing else running. Any change inside the yearly loop owes that timing when it
is made, because no test will ask for it.

## Also Applies To

- A keyed cache in a hot loop: it saves the work and still costs the lookup. A dense key (a year, an index) wants an array.
- [[148]]: measure on a frozen copy of the parent. [[121]]: the other cause of the same symptom, too many workers for the cores.
