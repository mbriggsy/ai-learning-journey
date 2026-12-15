---
title: "A claim that holds ACROSS years must judge each year in that year's OWN frame — its lines AND its income: the IRMAA window check compared year 0's income with later years' lines (a combination no year has), and a constant-income witness world could not see it"
date: 2026-09-28
phase: Act 4 hardening (the year-0 IRMAA anchors, SOLVER_CODE_VERSION 8 — b344f591..65213d00; caught by council wf_71f675da-8cf's red team before commit)
modules: [src/engine/solver/candidates.ts, src/engine/solver/solveAnchor.ts, src/engine/solver/__tests__/candidates.test.ts, src/engine/solver/__tests__/solveAnchor.test.ts]
tags: [frame, cross-year, window, skeleton, witness-world, irmaa, social-security, oracle-independence, red-team, calm-but-wrong, copy-across-years, short-years, every-year-row, omission, straddle, event-years, unlisted-year, drift-year, money-picture, typed-below, household-lever, repeated-choice, conversion-schedule, one-year-figure, window-heading, rate-to-total, anchor-year, conversion-block, health-care, marketplace, aca-cliff, roth-conversion, D7, price-frame, bill-year, first-reachable-bill, irmaaBillScalesFor, step-card, picker-label, conversionLineChoice, todays-schedule, two-limits, shrink-year, limit-changes-each-year, gap-to-own-limit, rothDiscountEnds, line-selection, chart-lines, calibration, medicare-lines]
---

## Problem

A Roth candidate repeats ONE amount across the pre-RMD window; the register prescribed a "window-minimum LINE" point beside
the year-0 IRMAA anchor so the grid would carry an amount that stays under each surcharge step in every billed year. Built as
prescribed, every gate was green — typecheck, the full suite, 5 of 6 mutants killed, a hand-composed top-tier witness — and
each point carried `holdsAcrossWindow`. It was false on 12 of 15 seeds: on `retired` both spouses claim Social Security at 67,
so from 2027 up to $45,900 of MAGI arrives that the check never saw (the tier-2 "holding" point 291,073 bills at 336,973).
The prescription had passed an ultramode review and a 19-seat + 19-refuter verify pass. Only the council's red team caught it.

## Root Cause

The check composed a per-year quantity from TWO frames: year k's lines (`irmaaScheduleAsCompared(schedule, y_k)`) against
year 0's committed income (one skeleton, built from year-0 Social Security). "Under year k's line on year 0's income" is a
combination no single year has, so "holds in every year" was a claim about a household that does not exist. The same
fixed-skeleton idiom was correct for what the anchor was first built for (one year), which is why it read as safe when
extended. And every witness lived in the "linear world" — constant income across years, only the calendar moving — the one
world where the mixed frame and the true frame AGREE. A witness world held constant along the axis the bug varies on cannot
fail; the mutants were killed against the same blind world.

## Fix

`solveAnchor.committedIncomeForYear` builds each window year's committed frame from the seams the engine's year-t loop reads
(Social Security through `householdBenefits` + the `cashFlowForYear` claim gates, the income leaves' `taxableFull[t]`, the
65+ count; no RMD after year 0, asserted). `IrmaaAnchorContext.billedYears` carries one frame per billed year; the window
point is the minimum over years of each year's own ROOM (line_k − committed MAGI_k, bisected in frame k through the bill's
predicate), never the minimum of lines against one skeleton. `holdsAcrossWindow` became `firstCrossingMagiYear`, its frame
named on the field. The kill: a witness whose income VARIES by year (`retired`'s claims, the §86 cap premise asserted) and two
mutants aimed at the frame itself (every billed year on year-0 income; Social Security timed at year 0) — both red.

## Key Insight

Before trusting any "holds for every year / every path / every member" claim, list the terms of the per-unit quantity and ask
of each: **whose** year is it read from? If the terms come from different units' frames, the claim describes no real unit.
Then check the witness world: a fixture that holds constant the very axis the claim spans (income across years, members
across a household) makes the mixed frame and the true frame coincide — green by construction, and mutation testing inside
that world inherits the blindness. Vary the spanned axis in at least one witness. A prescription that "every review agreed
on" can carry the frame error in its own wording; the adversarial seat is what re-reads the frame, not the confirmers.

Secondary, the same session (insight 091's direction): a hand-derived Social Security figure must honor SSA's monthly
dime-floor (POMS RS 00615.101) — a $20,000 PIA is $19,999.20 a year; the engine was right, the hand figure was not.

## Also Applies To

- The sibling ACA-cliff and bracket-edge anchors (register Tier 1) — year-0 frames against a repeating amount when this was
  written; the senior-bonus sunset and mid-window claims move taxable income under them (the crowned anchors on `order` /
  `borderline`). BUILT 2026-10-03 (`SOLVER_CODE_VERSION` 9) on this insight's law: one window walk for all three rails.
- The Roth sheet's planned fact lines ("in 2026, about $X fits under…") — each figure must be its own year's room.
- Insight 014 (a threshold dragged by an evolving state — test the crossing year) and the anchors' own draw
  frame (committed income, the policy's discretionary draw excluded — ruled 2026-10-04, council `wf_919f377d-274`):
  a frame that omits a term is honest only when the claim names the frame. (Earlier docs cited insight 133 for this;
  133 is the two-arm lean.)
- Any cross-year aggregate built from a year-0 "skeleton" (headroom, room sentences, step cards): re-read which year each
  term belongs to whenever the claim widens from one year to many.

## Extended (2026-11-23): a SENTENCE across years has the same law — check what the answer does in every year it covers

U11's walk-7 round (the typed-below line, where a household's typed working-year figure sits below today's spending)
hit this insight four times in copy rather than in a solver:

- **Take a short-years sentence's figures from a rule the engine keeps, and pin the rule where it can be seen (b9-6,
  walk 7's R1, `d4c38295`).** W comes off each working year's cash dollar for dollar, so a year's cash at the typed
  figure is its cash at the quote plus the gap, and the credit is min(that, the cap). b9-6 pinned that identity on
  TM's four shared rows ($21,000 each) before composing R1's sentence from the run's shortfalls.
- **"True in every case" can still be calm-but-wrong by omission (the round review's RF-B).** For the case the rule
  cannot cover (a year short at the typed figure too), R1 used a fallback: "those years cost $G less each, so … takes
  less". Every word holds. But on a run that straddles the gap, the years whose shortfall is below $G take nothing
  from savings and ADD a credit, and the sentence never says so (C typed at $101,000: $348 in 2031–2032). Checking
  that the verb holds is not enough: check what the answer does in each year the sentence covers.
- **A figure sized for one year must be checked in every year it recurs (walk 7's R4).** R4's refuter scoped "That
  year, this answer adds $6,000 your pay doesn't really leave over" to 2026 for exactness, knowing the cap binds every
  year. The round review's whole-window probe found the same over-credit in later years. (Its own figures were read
  on the wrong metric, the credit minus the print at the quote; council `wf_f74697d1-f2e` re-measured on the pair the
  defect was found with: $6,000 a year on A in 2033–2034 as well, where that probe had shown nothing.) Print every
  year's row at both figures before scoping a figure to one year.
- **A ledger that lists only its event years cannot stand in for every year (the round review's RF-A).** The money
  picture names a later year only on an event or when it comes up short. A drift year (an income stream that does not
  inflate) that stays positive is unlisted and prints differently from the listed year before it. "An unlisted year
  carries the last listed row" held on every seed and failed on the first drift household.

The common thread is this insight's: a claim about a window is a claim about each year in it, and a witness set
whose years all behave alike (whole-dollar, no straddle, no drift) cannot show a year that does not.

## Extended (2026-12-03): a one-year figure under a heading that names many years reads as the whole, so a figure for the household's own repeated choice must price every year the plan makes it

Health Care's conversion tile (`src/ui/healthSheetChrome.ts`) sits under the heading "Roth conversions in those years",
meaning the years before Medicare. Once the yearly yield put `health` past the marketplace line, `3ec204d1` priced the
conversion there as a block: "~$13,300 on ~$20,000 converted", about $3,000 more income tax plus the year's whole
discount, about $10,300. Every word was true of 2026. But `health` converts $20,000 a year from 2026 to 2029, and in the
middle future each later year's conversion takes that year past the line too (with the conversion, that year's median
income is 90,800 to 91,000 and 54 % to 59 % of futures are past the line; without it, 65,200 to 68,000 and 0 % to 6 %).
The four conversions cost about $54,900, about $11,200 of income tax and $43,700 of lost discount: four times the figure
shown, and on the rosy side. `healthnc` (~$58,300) and `healthgap` (~$57,600) each showed ~$14,300.

All four seats of the b9-7 re-walk (on `752444c7`) found it, each on its own; the cold first look found it from the
screenshot alone, with no household facts. The spouse seat: "We're converting $20,000 a year for four years, not one,
and the page only prices 2026 … So are the next three conversions also costing us around $13,000 each? I can't tell."
The false-pass hunter's rosy reading held: "our conversion plan costs about $13,300 all told".

**Why the figure covered one year.** The tile it replaced was a per-dollar rate measured at the anchor year (the first
year most futures price on the marketplace, 2026 here). A rate measured in one year speaks fairly for a converted dollar
in any year like it. The block kept that frame: its second run took out "ONLY the anchor year's conversion"
(`3ec204d1`'s message). As a dollar total, the same frame speaks for that one year only. This is the main insight's
"correct for what the anchor was first built for (one year)" again, except that this time the claim widened because the
figure changed kind (a rate became a total), not because its words changed. The same anchor frame also decided when the
second run was asked at all; the fix's review found that side (the cold-read log's RW2), and it is its own lesson
([insight 027](027-a-guard-familys-trigger-predicate-must-match-the-hazard-creators-domain-not-a-proxy.md), its 2026-12-03 extension).

**The fix (`5fc7b189`).** The second run takes out every marketplace year's conversion together
(`conversionCounterYears`, `conversionCounterRequest`), and the tile adds up each year's tax and lost discount over the
years the conversions are made, keeping 2026's share in its own sentence: "So those conversions could cost about
~$54,900 from 2026 to 2029 … In 2026 alone, the conversion could cost about ~$13,300, tax and lost discount together."
The seed gate (`src/ui/__tests__/healthSheetSeedGate.test.ts`) pins each seed's four-year words, and the sum against
the steady future's ledger within 1 %.

Lesson: before shipping a figure that prices something the household itself does, list the years its plan does it and
check that the figure's run covers every one of them. The household gave the engine four conversions and the figure
used one, which is D7's "use it" broken inside a single tile. A heading that names a span of years ("in those years",
"before Medicare") tells the reader the figure is that span's whole price, so a true one-year figure under it reads as
the plan's total. And when a figure changes kind (a rate becomes a dollar total), re-read the year frame it inherited:
one year is a fair sample for a rate and the whole answer for a total.

Watch for it wherever a figure prices a choice the plan repeats: a conversion schedule, yearly deposits in the working
years, a yearly withdrawal.

## Extended (2026-12-07): a price beside a line must come from the first bill the decision can reach

The register's closed Tier 0 *The Medicare step card prices crossing the next surcharge step at 2026 prices…*
(2026-09-27) found the step card's line in the year's frame and its price in the anchor's: "~$1,100 a year" beside a
bill the household meets years later, up to ~38 % low. Its fix put both in one frame by construction
(`healthOverlay.irmaaBillScalesFor`, the bill year's scales read off the compared schedule). Gap 6's U7 (b9-cloud-16)
made the same split in a label: the tray's Medicare line picker said "about $96 a month each in 2026", priced on 2026's
schedule, though no conversion from 2026 on is billed before 2028, and the line a fill on `health` can first reach is
the 2030 bill (~$136 a month each in today's dollars). U7's adversary caught it. `conversionLineChoice`
(`src/ui/rothLinePlan.ts`) now prices the first reachable bill on the step card's bill-year scales.

**What it adds:** a price printed beside a line is one more term of the claim: read it from the year the decision's
consequence lands (the first bill it can reach), on the scales that line's own card uses, never from today's schedule
because the label is shown today. Here the old price was rosy, because Medicare's surcharges grow faster than prices.

## Extended (2026-12-08, b9-41's shrink words `d88d180`): a gap printed in one paragraph with a limit from another year is read against that limit

The Roth row's discount line leads with the marketplace limit of its first crossing year: on `healthss`, $83,876 in
2027, in today's dollars. b9-41 added the shrink year that comes closest to losing its discount, with its gap. That gap
was measured to its own year's limit (2026's $84,600), and printed as "about $500 under it" it read against the lead's
$83,876. On `healthnc` a reader once took the gap for the income itself: $84,600 − $83,876 = $724, close to the printed
"$700". The fix names the gap's own year's limit by value in the same sentence, "($84,600; the limit changes each
year)", so the two limits in one paragraph read as two years, not a clash (the `rothDiscountEnds` docblock in
`src/ui/copy.ts`, THE SHRINK YEARS' DISTANCE).

**What it adds:** judging each year in its own frame is not enough when the page prints two years' frames side by side.
A figure measured against its own year's line must name that line, or the reader measures it against the line already
printed. Where the line moves between years, say so in the same sentence.

## Extended (2026-12-15, gap 6's U8, `c4c11ed6d`): a chart's choice of lines is a claim across years too

Calibration's first cut drew all five Medicare surcharge lines, up to about $775,000, over incomes under $260,000.
The lines are now chosen in each year's own frame, and the readout names the chosen year's own two lines.

What it adds: which lines a chart draws is judged year by year, like the figures it draws them against.
