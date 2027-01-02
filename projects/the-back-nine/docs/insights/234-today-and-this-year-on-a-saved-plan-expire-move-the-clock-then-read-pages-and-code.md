---
title: "\"Today\" and \"this year\" on a saved plan expire on New Year, and a suite that is green at a January clock doesn't show it: over 12,000 tests passed with the clock moved while the app still held 18 faults, two of them wrong answers"
date: 2027-01-02
phase: The first January (the county prices' review, b9-152; the January passes of 2026-12-24 and 12-28)
modules: [src/ui/copy.ts, src/ui/IntakeApp.tsx, src/ui/planMove.ts, src/ui/screens/tax/strategiesView.ts, src/ui/screens/profile/drawers/loanFields.ts]
tags: [today, this-year, now, already-started, expiry-date, saved-plan, first-year, new-year, january, clock, move-the-clock, wall-clock, green-suite, plan-move, kept-setup, tab-left-open, waiting-for-a-fact, cant-do-this, borrowed-words, early-payoff, loan, past-dated, worker-clock, preload]
---

## Problem

- A health line said "at your ages today". It was true in every test and false from the first New Year after a save, because
  the ages are the plan's first year's. A fresh reader asked what the same screen says next January (`cf8accfe6`).
- With the clock moved past New Year, the whole unit suite had one red, a test's own fault. The built app showed four wrong
  things: a tab left open began a 2026 plan; Savings called 2026 deposits "this year"; Comparisons called 2026 balances "your
  savings today"; and Tax Strategies told a North Carolina couple that B9 doesn't work out their state's tax, when the plan was
  only waiting for last year's income.
- Later passes ran the suite again at January clocks, and no red came from the date. Reading the code found 13 more faults and
  walking the built app 6, one of them the same. Two were wrong answers. A new payment on a 2026 loan balance was counted
  from the old month, so about $32,700 of a made-up $300,000 loan vanished. A $180,000 mortgage due to be paid off in 2026, still
  owed, counted as paid once the plan moved to 2027.

## Root Cause

A saved plan has a first year of its own, and its figures belong to that year. "Today", "this year" and "already started" read
the reader's calendar. On the day a plan is made the two agree, so every test and every reader agrees too. And a test checks
only what its author expected: nobody had written down what January should say.

New Year also makes states nobody had seen. A moved plan waits for a fact, and the page lent it the words for "B9 can't do
this". A cost dated before the new first year is charged by no run, and nothing said so.

## Fix

Sentences name the year once it is past, and a new plan starts in the year it is begun (`7cc5b9bba`). A plan that owes a fact
never gets the "can't" sentence (`1d6f24ff8`). A new payment on an old balance waits for today's balance (`71f6ab187`), and a
payoff the plan has moved past is asked about (`5819fb50c`).

## Key Insight

A word that means the reader's day, over a figure from the plan's year, is a claim with an expiry date. Ask of each one: what
does this screen say next January, to somebody who saved and did nothing? Then name the year.

A green suite at the moved clock says the tests hold, not that the app is right. Do all three:

1. **Run the suite there.** Plant "it is 2026" first and see it go red in the main process, a worker and a child. A worker
   started from a string keeps the old day under `node --import` alone: add `--require`.
2. **Walk the built app there:** a saved plan left as it is, one moved to the new year, a half-typed setup picked up again, and
   a tab left open over midnight.
3. **Read every place that reads the day,** or compares a stored year with the plan's first year. For each dated item that year
   has passed, ask who still charges it and who says so.

## Also Applies To

- "Has started" worked out from a year alone is false until the month comes.
- [[166]]: a fixture's typed year is a timer too. [[183]]: an asked figure must name its moment; this is the same rule for a
  printed one. [[193]]: a guard keyed on the wrong clock.
