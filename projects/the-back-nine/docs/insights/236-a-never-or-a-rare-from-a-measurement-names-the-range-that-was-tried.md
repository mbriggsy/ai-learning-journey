---
title: "\"No date moves\", \"at most 4 futures\" and \"that case is rare\" were each true of what had been tried and false of the app: an ordinary couple's date moved three years, the 4 was 23, and the rare case was 132 plans of 221"
date: 2027-01-02
phase: Income a retired year does not spend (`708be7563`), the years after the money runs out (`b1c454353`), health premiums per person (`52e384c0a`)
modules: [src/engine/taxOverlay.ts, src/engine/simulate.ts, src/engine/__tests__/healthByPerson.test.ts, src/engine/__tests__/incomeAboveSpending.test.ts]
tags: [measurement, range-tried, never, rare, at-most, corner-case, no-date-moves, dev-seeds, made-up-households, sample, population, walk, recount, second-instrument, care-cost, run-out, non-vacuity, rare-case-count, death-before-65, claim-wording, prediction-line]
---

## Problem

Three claims from two days of building, each written with confidence and each wrong, and one case nobody had counted.

- **"No date moves."** A priced change let income above spending pay a retired year's bills. Its commit message still says no
  date moves. The walk before the release typed two couples of its own. One couple's date went from 2029 to 2026. The other's
  odds went from 15 to 77 in 100.
- **"At most 4 futures."** The same build wrote this about what its Guardrails choice costs. A fresh reader found up to 23 of 2,000.
- **"It is a corner case."** A care cost that starts only after the money runs out was ruled rare, so no page named it. A fresh
  reader counted 132 of 221 plans with care that run out. In one, the yearly shortage jumped from about $33,000 to about
  $150,000 with no word why.
- **A case that never happens.** The plan for splitting health premiums by person spent work on a death before 65. No run could
  hold one: the life table it used started at 65.

## Root Cause

A measurement speaks for what was measured. "No date moves" came from 15 of the repo's made-up plans compared in full and a
quick search on its 35 dated ones. Those plans were made for other work. None paired a date still years away with income well
above spending after the stop, which is what the change is about. The "4" came from three incomes. The "rare" came from no count
at all. Each sentence then dropped its range and read as a fact about every household.

## Fix

- Before the release, a second session that had not built the change replayed 7.1 million retired years with its own
  arithmetic. Every year closed within six cents, and the big moves were the old fault undone.
- The "4" was corrected in the code and the docs. The ruling on the care cost was reversed the same day, and `b1c454353` names it.
- The premium test counts how often each of its rare cases comes up, and fails if any count is 0. That count showed the death
  before 65 coming up never. The test now gives half its couples ages 64 and 45, so one can die while the other still buys
  marketplace cover, and it tests the early death directly on the overlay.

## Key Insight

A "no", a "never", a "rare" or an "at most" from a measurement names the range tried, in the same sentence: "no date moves on
the 35 dated plans in the repo". Written that way, the next reader sees what is missing.

Then widen the range on purpose:

- **Build the household from what the change touches,** with a large figure in it.
- **Count a case before you rule it a corner.** A count over made-up plans takes minutes.
- **Make a test for a rare case count itself.** A green test whose case never came up proves nothing.
- **Have a surprise recounted** by someone who did not build it, with their own arithmetic.

## Also Applies To

- [[225]]: size a fault at the sample the app runs. This is the same rule for which households were in it.
- [[237]]: the same kind of claim, about a direction.
- [[141]] and [[143]]: a figure belongs to the population it was measured on.
- [[243]]: the register already said nobody in a run could die before 65.
