---
title: "Letting a stop fall in any month, not only on a birthday, showed two years charged less than the law, in an engine hours old with every planted fault caught"
date: 2027-01-02
phase: the typed retirement ages, U1 to U3 (b9-sitdown-37, 2027-01-01)
modules: [src/engine/healthcareStreams.ts, src/engine/dateSearch.ts, src/engine/__tests__/stopYearMonths.test.ts, src/intake/laterStop.ts]
tags: [new-input-value, input-range, part-year, stopYearMonths, plannedStop, year-shape, marketplace-discount, benchmark-cap, own-cover, turning-65, repeating-line, everyYears, years-count-from, proration, rosy-direction, statute, grid, planted-fault, heldAtPremium]
---

## Problem

The engine had just learned to run a year worked in part. Its 34 planted faults were all caught, and a stop was always a
birthday. Then a stop became an age, or any month and year. The rules were read again for that, and two years charged less
for cover than the law does:

- **A spouse with a marketplace plan of their own.** With a stop in November, two $800 plans and a $1,100 benchmark each,
  the year charged $772. The law's months come to $3,772.
- **A spouse who could have joined the plan at work, and turns 65 in the year of the stop.** The worst of 862,488 made-up
  cases fell $883 under the law.

A third was caught while the part year was being built. "A car every 8 years" counts its years from the stop. Charged by
the month, a stop after five months would pay 7/12 of the first car, and nothing later would make up the rest. The plan
and its three readers had missed it.

## Root Cause

The two cover faults were in the code already, and a birthday could reach them. The tests hid them. Beside a spouse's own
plan, each plan's price equalled its benchmark, so the first fault cost $0 ([[197]]). None had that spouse turn 65 in the
same year. Planted faults show that the tests are awake on the shapes they hold, and say nothing about the rest. Any month
made those shapes ordinary, and only then did somebody work them out by the law.

The car is a different mistake from the same start. Splitting a year by the month is right for a cost that runs through
it. It is wrong for a cost whose years are counted from it: the first one is cut, and the count moves on.

## Fix

- `e0a73c0c8`: with a spouse's own cover in the house, each person's benchmark in the stop year is held at their own
  premium, so one person's discount never pays for the other's plan. Where the spouse who could have joined also turns
  65, the year has no discount. Both now read gloomy: the November case charges $7,972. The 862,488 cases, and 2.9 million
  others, were checked against the law's months, and none is under.
- `eff4192b2`: a line that ends or repeats is charged whole in the stop year. Lines that run every year are still split.

## Key Insight

When an input gains new values, the code behind it owes a second reading, however new and well tested it is. List the year
shapes the new values make ordinary: who turns 65 in it, who has cover of their own, who stops in the same year, who has
died. Work each one month by month from the law, then run a grid of made-up households against that same count.

And before any year is charged by the month, ask what counts its years from it. Charge those things whole.

## Also Applies To

- [[197]]: a new field tested only on the branch its author had in mind. This is the same gap when an old field gets new
  values.
- [[137]]: take the figure to check against from the law's own form, never from our reading of it.
- The next inputs to be freed: a claim month, a move in the middle of a year, the month a home is sold.
