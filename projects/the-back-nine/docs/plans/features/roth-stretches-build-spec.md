# Roth conversions in several stretches: the record (lane-roth, item 1, 2026-12-24)

**What he gets.** A Roth plan can hold several stretches: an amount for some years, another amount or a fill up to a line in others. The tray's
Roth row has "Add another stretch", and each stretch has its own Delete. Years between stretches convert nothing, and the row names them.

**What did not change.** A plan with no Roth plan, or with one stretch, keeps its bytes on disk, its run and its words. B9 still proposes one
stretch. No engine math changed, so there is no ledger row and no solver version: no saved recommendation can hold a list from an older build,
and a roster with no list keeps every id, order and figure.

## The shape (saved shape 38)

- One key, `rothConversion`, holds one stretch (an amount or a line, as before) or `{ stretches: [...] }`, two or more. **Never a second key**: every
  place that strips or swaps the plan's conversions would carry it through unseen.
- `rothStretches` is the one reader and `rothPlanOf` the one writer (`src/shared/model.ts`). Two stretches that touch and convert the same way are
  one long stretch in both, so every page says of them what it says of one.
- The codec refuses a list of one or none, a figure beside the list, a list inside it, stretches out of order, two that share a year, and two that
  are one. One check serves the plan's three homes: the plan, the saved recommendation, a kept what-if.
- `expandRothConversion` gives the engine its one entry a year: $0 before and between the stretches, cut at the plan's end.

## The solver

- His list rides whole as "your plan today". Its id names every stretch with its years, so two lists are never merged. It is never the plan the
  ranking check steps by $1,000, and it sorts after every amount and line. Applying a pick replaces every stretch; the Winner card says how many.

## What the pages needed

- **A sentence about a line spoke for the whole plan** ("so your plan converts nothing"). For one stretch of several it now speaks of that
  stretch's own years (`rothStretchEchoLine`).
- **`isRothLinePlan` of a list is false, and typecheck can't see a note that quietly vanishes.** The tray's cautions, line picker and discount
  advice read every stretch (`lineStretchesOf`).
- **The rows answer only for the whole plan they ran.** `lineYears` and `lineAbsentRuns` take that plan beside the stretch, since another
  stretch's conversions move this one's years.
- **Every edit of a list writes the whole list.** So a stretch his plan already holds is not refused for a line it never had, nor for a first year
  that has passed. Its length can change.
- **Health Care's conversion tile.** Where a list fills to the marketplace limit and also converts another way, the second run prices any year a
  conversion takes past the limit. Where none does, the tile prices the limit's years and says the other stretches are not priced there.

## Left out

- Which account to convert from, and a capital gains line (the register's *The Roth plan holds one window…*).
- A better amount for B9's own proposal (`docs/after-version-1.md`).
