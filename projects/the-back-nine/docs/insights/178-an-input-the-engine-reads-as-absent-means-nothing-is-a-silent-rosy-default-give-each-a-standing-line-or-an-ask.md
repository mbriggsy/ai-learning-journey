---
title: An input the engine reads as "absent means nothing needed" is a silent rosy default — with no W on the date route the run draws $0 in every working year, so the answer reads as if pay covers every cost; give each such input a standing line or an ask
date: 2026-11-26
phase: Act 6, the RightCapital clone (RC13b, b9-2, 2026-11-25)
modules: [src/engine/simulate.ts, src/ui/answerNotes.ts, src/ui/shell/staleLines.ts, src/intake/intakeMap.ts]
tags: [absent-input, default, rosy-direction, calm-but-wrong, D7, standing-line, missing-facts, W, working-year-cost, provisional-answer, presence-keyed, ask-or-say, stopgap-outlived-its-reason, withhold, still-needed, deleted-surface, negative-reopened, measure-the-covered-route, profile-family, prescription-seed, witness-seed, live-channel, non-measurement, statebill, datesplit, datesaved, unpriced-state, state-tax-bill, also-applies-to-worklist, file-the-day-written, out-of-pocket, oopMedicalAnnual, budget, blank-card, budgetOopOwed, help-change, blank-meaning, ruling-premise, B3]
---

## Problem

RC13b (`87e3c807`) moved the W question (what a working year costs) into the Pre-retirement living expenses drawer. A
date-route household that had not answered it still got a fully figured answer, with nothing on any page saying the
working years were costed at nothing.

## Root Cause

The engine reads W by presence (`accumulation.workingYearCostReal`, `src/engine/simulate.ts`): absent, the working years
draw $0 from savings, the pre-W behaviour, and the date comes out as early as if pay covered every cost. That is the
right engine contract (reduce-to-spine), but it means the UI holds the only chance to say so. W could not join the
missing facts that withhold an answer, because the walk's early provisional answer must stand before W is asked (the
pay check spec's KTD3). So the gap printed a confident date with no sign.

## Fix

A standing line, `w-unanswered`, first in `composeAnswerNotes` (`src/ui/answerNotes.ts`) and drawn by the StaleBanner
(`src/ui/shell/staleLines.ts`) on every figured page, names the lean and opens the drawer that asks W.

## Key Insight

Every input the engine treats as "absent means none" (a cost, a premium, a tax, a drag) is a default in the rosy
direction the moment a household leaves it blank. List those inputs for each route, and for each one either ask it
before an answer shows (a missing fact) or, where the answer must show first, carry a standing line on every page that
prints a figure. D7's rule (use it, ask for it, or say nobody can know it) has no fourth arm where silence is allowed.

## Also Applies To

- Any presence-keyed overlay input left blank: investment income while working, the out-of-pocket medical figure, a
  state the tax roster does not price.
- A new surface that prints an answer (a page, a drawer, a chart): it inherits the standing lines only if it reads the
  same composer ([[170]]: a condition carried to one new reader skips the others).
- [[142]]: the same rule from the other side, a disclosure written instead of using a number the household gave.

## Extended (2026-12-09, council `wf_4e81f0de-84e`, `2a253fc2`): the standing line was a stopgap whose reason had already left, and the measurement showed what it was covering

> **Out of date since this extension:** the Root Cause's "W could not join the missing facts" and the Fix's standing
> line. W is now a still-needed fact on the date route, and the `w-unanswered` line is gone.

The standing line was allowed only because "the answer must show first": the walk drew a provisional answer before the
W step. Act 6's RC14 (`c43d7a50`) deleted the walk the day before this insight was written. The first-run stepper shows
no answer and its Complete already runs W's gate, so nothing still needed the answer to show first. The line stayed for
two weeks as the remedy, and the council's NEGATIVE "never make W a missing fact" stayed with it, each citing a surface
that no longer existed. The one route left into a shown run with no W was Profile → Family (a retired person switched
to working), which reached any household.

b9-57 measured what the line was standing over, through the app's own date search: on `mortgage`, one person back at
work on $30,000, the answer with no W read "8 years, 87.1%" and the run with W found no date in the window; with a 2029
payoff, "4 years, 93.3%" against no date. "Can read better than it really is" does not size "a date where there is
none" ([[162]]). The council ruled the Key Insight's first arm: ask it before an answer shows. W joins
`missingRequiredFacts` where it does not carry (`carriesWorkingYearCost`), and the line and its arms are deleted.

What it adds:
- The second arm (a standing line where the answer must show first) holds only while something still forces the answer
  to show first. When the surface that forced it is deleted, every standing line that leaned on it goes back to an ask.
  Sweep them in the unit that deletes the surface ([[018]]: a NEGATIVE's reason is a premise too).
- A standing line's direction word is not a measurement. Before a line like this ships as more than a one-session
  stopgap, run the route it covers with and without the input, on a household where the input bites (here: pay below
  the working-year cost, a plan that is not already on track). The seeds all read the same or worse without W, so the
  rosy case showed only on a household built for the route.

## Extended (2026-12-10, b9-61's state-bill measurement, `e4e8ea3d`): the seed a prescription names is a guess about where the input bites

The register's Tier 0 *A state tax bill kept in the spending answer rides into the working-year quote…* prescribed its
measurement on `datesplit`: in an unpriced state, "Yes" at the quote (the retirement-income tax bill inside it, the tax
on pay missing) against the quote less the bill plus the tax on pay, through `buildDateInput` and `runDateSearch` at the
final tier. Ten runs there (`statebill.mts`), with a $3,000 or $6,000 bill and $5,400 or $9,000 of tax on pay, gave the
same date and the same odds to three places on every working-year figure. `datesplit`'s two earners clear a working year
by $55,000 or more and its left over is not saved, so W reaches nothing there: no year runs short, and no credit is read
off W. The second pass on `datesaved` (one earner at $150,000, the left over saved) found the year: 8 years at the
$87,000 quote against 9 with the tax on pay added.

What it adds: the extension above says to run a covered route on a household where the input bites. A prescription that
names a seed has made that choice already, and it can be wrong. Before running it, list the channels the changed input
reaches (for W: a year that runs short, a saved left over) and check that the named seed has one of them live; where
none is, pick one that does. A flat result on a seed with no live channel is no measurement, not a "no move".

## Extended (2026-12-10, b9-66, `133af94dc`): an "Also applies to" line is a worklist, and a help that says where a cost goes changes what its blank means

This insight's own list above named "the out-of-pocket medical figure" on 2026-11-26, and no register entry was filed.
The Caddie walk on Stress Test found it two weeks later (panel `wf_475acfc5-0ea`, filed Tier 0): a budget household
that leaves the out-of-pocket card blank runs with no out-of-pocket medical in any year. Measured through the app's own
calls before the build: on `dip` the date read 5 years out with the card blank, 6 with $4,000 typed and 7 with $8,000;
`budget` read 85.9% blank against 70.1% with its own $6,000; 10 of the 14 budget seeds carried no figure. The gap had
also widened. `208930021` changed the budget's help to send these costs off the lines (the compile adds the card's
figure on top of them), which turned a blank from "probably in a line" into "nowhere". Council `wf_7eb3303c-7f3`'s B3
(2026-10-08, "the figure stays optional") still rested on the old help. `133af94dc` makes the blank card a still-needed
fact under a budget (`budgetOopOwed` in `src/budget/budgetToSpending.ts`, read by `missingRequiredFacts`), takes a typed
$0 as an answer, and narrows B3 to households with no budget.

> **Out of date (corrected 2026-12-23):** `budgetOopOwed`, and B3 still standing for households with no budget. Since
> `78e4a0a0b` (2026-12-22) a blank is owed beside one spending figure too. The current rule lives in `medicalOwed`
> (`src/budget/budgetToSpending.ts`).

What it adds: an "Also applies to" list names gaps nobody has measured. File each line as a register entry the day it
is written, or it waits for someone to trip on it. And a help change that tells the household where a cost goes changes
what that cost's blank field means: in the same commit, re-read every ruling that rested on the old meaning and every
reader of the blank ([[160]]'s 2026-12-10 extension is the same move for the sentences that quote a figure, [[212]]'s
for the code that reads the blank).
