---
title: "A plan listed every reader of the stop year and its note said each row had a test, but four had none and one was never built: Retirement Details read 0.2% for 8.4%, and a later stop \"saved\" $1,200 of tax where it costs about $17,000 more"
date: 2027-01-02
phase: The typed stops' code review (`1c13c71fe`), and Medicare's surcharge on a working year's pay (`758454844`, `e2b8ccb05`)
modules: [docs/plans/features/typed-stop-ages.md, src/engine/__tests__/stopYearMonths.test.ts, src/ui/workbench/tableRun.ts, src/engine/pretaxPremium.ts, src/engine/solver/solveAnchor.ts, src/engine/__tests__/typedBelowTaxRider.test.ts, src/ui/devSeeds.ts]
tags: [reader-list, every-reader, checklist, table-of-gates, built-note, test-per-row, firstRetiredYear, noPayFrom, part-year, taxablePayOf, medicare-surcharge, solver-year-frame, third-reader, tuned-household, near-line, premise-check, dev-seed-name, green-ci]
---

## Problem

- **A table with an empty row.** The plan for a year worked in part had a table of everything that reads the stop year: what moves to
  the first year with no pay, and what stays. The note on the first unit said every row had a line in its test file. Seven units
  were built, with CI green. The code review counted. Four rows had no test, and one of them, `firstRetiredYear`, had never been
  built. So the pages took a year with eleven months of pay for a year nobody works. Retirement Details read a withdrawal rate of
  0.2% where the truth is 8.4%. Comparisons said a later stop pays about $1,200 less income tax. It pays about $17,000 more.
- **A list one reader short.** The plan to take pre-tax deposits out of Medicare's surcharge income named two readers of a worker's
  pay: the year's tax and the surcharge. The solver's own year frame was a third. Left alone, it would have kept the old figure.

## Root Cause

The table was written as a map, and the note turned it into a claim. Nobody put the rows beside the names of the tests. The row
that was never built belongs to the pages, and the unit that owned the table was an engine unit.

The short list came from following the feature's own path. The solver works out the same year again for itself, off that path.

## Fix

The run now carries the first year with no pay, and every page that means it reads that (`TableMeta.noPayFrom`). One function,
`taxablePayOf`, gives the tax, the surcharge and the solver the same pay.

The second change also moved a made-up couple tuned to sit just beside a Medicare line. Two tests went red, because they ask for a
year where the line falls between the two answers, and their copy of the couple was moved back to it. The dev household
`datesavedtypednearline` is the same couple. Its tests stayed green, and it is no longer near a line.

## Key Insight

A list of readers is worth what its rows are checked with. Before a note says "every row has a test", count: write the test's name
in the row, or "none". A row with no name is work not done. When the rows cross from the engine to the pages, give each row an owner too.

Expect the list to be one short. Look where a feature's own path doesn't go: the solver, which builds its own years, and the
pages, which work out a year or a share for themselves. Better still, leave one function to read.

Then ask which test households were tuned to the figure you moved. A couple set beside a line goes quiet when the line's figure
moves, unless its test checks that the line is still there.

## Also Applies To

- [[212]]: a required argument makes typecheck write the list. Where the reader works the figure out again, nothing will.
- [[205]]: a done line must name something the close can look up. "Every row has a test" is one only with the names in it.
- [[242]]: the same hunt for the reader nobody listed, when two places disagree.
