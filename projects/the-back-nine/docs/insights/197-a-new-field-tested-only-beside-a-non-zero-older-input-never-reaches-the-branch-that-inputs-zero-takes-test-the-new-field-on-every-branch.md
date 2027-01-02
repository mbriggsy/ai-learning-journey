---
title: A new field tested only beside a non-zero older input never reaches the branch that older input's zero takes — `prepareWorkingYearFloor` keeps one reading when no investment income is entered (I = 0), every test of the surtax's new field (B's investment part) also set I above 0, so setting that one reading's investment base to 0 passed all 3,166 engine and intake tests; test a new field on every branch of the function it joins, the older input's zero branch first
date: 2026-11-29
phase: the 3.8% surtax build's whole-file review (b9-8, 2026-11-29, `072435e1`)
modules: [src/engine/taxOverlay.ts, src/engine/__tests__/netInvestmentIncomeTax.test.ts]
tags: [test-design, branch-coverage, new-field, zero-branch, short-circuit, cross-product, fixture-sharing, co-set-inputs, planted-fault, mutation-survival, surtax, niit, investment-income, prepareWorkingYearFloor, working-year-floor, rosy-direction, whole-file-review, testing-lens, equivalence-test, oracle-reach, unreachable-by-construction, life-table-cap, lifespanShiftYears, longer-life, survivor-reorder, hand-worked-case, copy-arm, source-arm, budget-quote, nothing-added, out-of-pocket-medical, oopMedicalAnnual, datefixed, datesplit, datemixed, workingYearQuote, witness, worked-example, at-essentials-flag, nothing-cuttable, equal-figures, distinct-values, same-value-fixture, wrong-person, benchmark-cap, marketplace-premium, stopYearMonths]
---

## Problem

The surtax build gave the working-year floor a new input, B's investment part (`ordinaryBaseInvestment`: the rent and
other investment income inside the outside income B), so that each reading of the floor carries its own investment
base for the 3.8% surtax. The whole-file review's testing lens read the branches of `prepareWorkingYearFloor`
(`src/engine/taxOverlay.ts`). When no investment income is entered (I = 0), it keeps one reading, `[b, 0, bInv]`,
instead of three. Every test that set the new field also set I above 0; the floor's grid test, for one, runs I over
5,000, 60,000 and 250,000. A planted fault, that one reading's investment base set to 0, passed all 3,166 engine and
intake tests. In life it drops the surtax on a working household's rent: rosy.

## Root Cause

The new field was tested on the branch its author had in mind (three readings: I excluded, as ordinary income or as
preferential income). The older input I splits the function into two branches, and the fixtures always set I together
with the new field, so one branch never saw the new field. A suite covers a cell of "branch × input" only where some
fixture sits in it.

## Fix

`072435e1` added an arm on the I = 0 branch with rent in B: $26,400 of rent, MAGI $426,400, and a surtax of $1,003.20
by Form 8960's lines (the rent is the smaller side). It checks the one reading's investment base is B's investment
part, and it kills the planted fault.

## Key Insight

When a new field joins a function that already branches on an older input, test the new field on every branch, and the
older input's zero branch first. A zero often takes a short cut (one reading, an early return, a skipped loop) written
before the new field existed. Read the function's branches before writing the field's tests, list the cells (each
branch with the new field set), and put a fixture in each. A fixture family that always sets the older input above
zero cannot see its own short cut.

## Also Applies To

- [[081]]: an early return is where a mirror forks from its producer; here it is where a suite forks from the code.
- [[029]]: a surface no fixture drives off its default passes any fault. A branch no fixture reaches with the new field
  set is the same blind spot.
- [[165]]: a branch no input reached shipped untested. There it was a float-dust branch no ordinary input lands on;
  here an ordinary branch the fixtures happened to skip.
- Insight 140's test note: a mutant keyed on a property every fixture shares survives.
- Every later input added to the floor or the gross-up: test it with I = 0, and with no state priced (the floor's
  other branch, `ctx.pricedState`).

## Extended (2026-12-09, the engine-stresses plan's U4 `cd37170d`): a test built by equivalence reaches only what its construction can draw

U4 (b9-47) shifts each drawn death N years later, capped at the life table's last age (119 less the person's age), and
re-reads the survivor from the shifted deaths. Its main test is an equivalence: on `health`'s real plan, a run shifted
5 years on chosen scores equals, ledger row for ledger row, the unshifted run on scores that draw the shifted deaths
(20 and 26 years out become 25 and 31). That construction cannot reach the cap. The sampler's last drawable death
sits below the table's last age (a man of 61 draws deaths 5 to 52 years out, and 57, never 58), so no unshifted run
can put a death at the cap, and so no equivalence can test a capped death or the reorder a cap causes. Those were
checked by hand instead: a flat couple of 112 and 110 (caps 7 and 9: 945 unshifted, 920 shifted, he now dying first)
and a single person at 112, where every path's end balance names its shifted death
(`src/engine/__tests__/lifespanShift.test.ts`).

What it adds: an oracle built from the code's own unchanged path ("the shifted run equals an unshifted run that draws
the same deaths") covers only the outputs that path can produce. List the branches the new construct adds (here the
cap and the reorder), ask whether the old path can ever produce each one, and give each one it cannot a hand-worked
case.

## Extended (2026-12-10, b9-59's budget arm of the W fork, `be5e80fd` then `77243895`): a string with a source arm is tested where that source's other inputs are non-zero

`be5e80fd`'s fork told a budget household "That $X is your budget’s figure, with nothing added." Its one budget test
opened the drawer on `datefixed`, a budget seed with no out-of-pocket medical, so "nothing added" was true there and the
arm passed. But the quote is the budget's first-year lines plus out-of-pocket medical (`workingYearQuote`,
`src/intake/workingYearQuote.ts`), and `datesplit` and `datemixed` carry $8,000 of it. On those seeds the fork said
"with nothing added" under a line saying the tool had added the $8,000 (the review's adversary, finding 1). `77243895`
says what the tool did not add (no health premium, none of the other costs in the "Count everything" list), and a new
arm opens `datesplit` and asserts that a budget quote with medical added never reads "with nothing added"
(`workingCostDrawer.test.tsx`).

What it adds: a copy string branches too. An arm per source (spending or budget) reads every input that source's figure
is built from, and the cell that tests the arm is the one where those inputs are non-zero. A fixture that leaves one at
zero tests the only case where the claim cannot fail.

## Extended (2026-12-15, gap 9's final form, `20fd4370d`): a reading worked on one witness is false at the zero of an input that witness never varied

Witness 3 of the fourth rails' ruling worked the at-essentials flag as `m <= 1 − X ÷ L` on $80,000 of living spending
with $5,000 cuttable. With nothing cuttable (`X` of 0) the share is 1, so the plan itself (`m` of 1) reads "at the
essentials" (`1 <= 1`) in every such year of a future the rule never cut. It was found before the build, by asking
what the expression returns at each input's zero; the flag as built also needs a cut to have been asked
(`docs/decisions/spending-rule-council-fourth.md`, the as-built readings, item 1).

What it adds: a ruling's worked witness is a fixture with the same blind spot as any other. Before building a reading
from one, set each of its inputs to 0 and read what the expression returns.

## Extended (2027-01-02): two figures that are equal in a fixture hide which one the code reads

Where a spouse has a marketplace plan of their own, the year of a stop must hold each person's benchmark at their own plan's
price. The tests of that year gave every plan a price equal to its benchmark, $1,100 a month. So the missing cap cost $0
there, and $3,000 on a household with $800 plans ($772 charged, $3,772 by the law; [[233]]). The tests then written for the
cap used two plans at the same $800. A cap read off the spouse's price, planted on purpose, passed all 52 tests of the two
cover files. A $500 plan beside a $1,100 one catches it: $7,972 charged, and $772 with the fault (`stopYearMonths.test.ts`,
"each one’s own plan is the cap", `e0a73c0c8`).

What it adds: a zero is not the only value that hides a branch. Where two figures in a fixture are equal, a test can't tell
a limit from no limit, or one person's figure from the other's. Give every figure in a fixture its own value, and each
person their own.
