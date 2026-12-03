---
title: "Non-monotonicity needs a dual-clock collision — every single-clock channel sweeps monotone"
date: 2026-07-03
phase: Act 3 (the levers)
modules: []
tags: [cliff, aca-cliff, median, sum-of-medians, middle-future, year-by-year, multi-year-total, mean, probability-weighted, smear, over-cliff-fraction, odds-line, roth-conversion, conversion-block, health-care, non-monotonic, dual-clock, sweep, aggregation, per-year-median, count, odds, share-past-the-line, two-groups, bimodal, full-premium-draw, hunter-premise, measure-first, monte-carlo, aggregate-smear, non-monotonicity, date-sweep]  # backfilled 2026-09-06 (doc audit) — tag by hand when next touched
---

# Non-monotonicity needs a dual-clock collision — every single-clock channel sweeps monotone

## Problem
The U10 hard gate demanded a REAL engine-produced non-monotone success-vs-stop-date curve (the ACA-cliff dip the ladder's "doesn't hold" tell exists to draw). Ten mechanism-guided probe grids (~1,300 real candidate sims) built exactly the households insight-013 intuition says should dip — near-cliff MAGI, big conversions, max premiums — and every curve came back strictly monotone. The gate looked unsatisfiable as written.

## Root Cause
The gate's premise imagined a *single-clock* mechanism: a conversion (calendar-anchored) trips the cliff, so retiring later is "paradoxically safer." But on the date sweep every single-clock channel is structurally monotone, for three composing reasons a 5-agent prover formalized:
1. **The work-year money gradient dominates (~2:1).** The §7 working-year clamp zeroes net withdrawals and `windowGate` zeroes ACA pricing during work years — each extra work year is worth ≈ spend + contributions + avoided premium, compounded. Every conversion-torch channel is smaller per year.
2. **The conversion fights its own motor.** Tripping the cliff needs a big conversion, but a big conversion drains pre-tax, SHRINKING the pretax share that grows MAGI with later stops — the channel self-defeats (clamped-uniform, no crossing).
3. **MC variance smears the cliff.** Each path crosses at a different offset, so the *fraction* of paths over the cliff is a smooth gentle function of the sweep — the aggregate statistic keeps no step even though each path has one (the per-path discontinuity is real; the average erases it).

## Fix
The channel that DOES invert is a **dual-clock collision**: budget line windows are RETIREMENT-anchored (`compileBudget` indexes years from the stop date) while the Roth conversion window is ABSOLUTE-year. Sweeping the stop date slides one window across the other — the overlap is a **tent function** of the sweep parameter. In collision years, travel-draw MAGI stacks on conversion MAGI OVER the 400%-FPL cliff; either alone stays under. On a household near the 0.85 bar, the tent punches exactly the mid offsets below the bar (`?seed=dip`: dips at 0–2, fails at 3–4, crowns at 5, floor track monotone — lifestyle-specific by mechanism, both tiers).

## Key Insight
When hunting non-monotonicity in a swept objective, ask **what two schedules ride different clocks**. Any two windows on the SAME clock keep a constant phase relationship under the sweep — their interaction is swept monotonically. Only a pair anchored to different clocks (one sweep-relative, one absolute) produces a sweep-dependent overlap, and only an overlap crossing a threshold produces a dip. Corollary: an intuition formed on a *per-path* discontinuity ("the cliff makes later safer") does not survive aggregation — check whether the statistic the decision reads AVERAGES the discontinuity away before betting a gate on it.

## Also Applies To
Any solver/sweep over a parameter that re-anchors part of the model (Act 4's optimizer sweeping conversion windows against retirement-anchored budgets — the same tent, now load-bearing for recommendations); IRMAA's 2-year lookback vs claim-age sweeps; any FIRE-style tool mixing age-anchored and calendar-anchored events.

## Extended (2026-12-03): across a cliff, a sum of each year's middle future is no future's total, and because the futures split in two, the count past the line does not say where the middle future sits

**The case (b9-7, the U6 card's re-walk, `5fc7b189`).** On `?seed=health`, Retirement → Health Care's conversion block
(`conversionBlockFact`, `src/ui/healthSheetChrome.ts`) now prices the plan's Roth conversions over every marketplace
year they are made in: $20,000 a year in 2026 to 2029. It reads "~$54,900 on ~$80,000 converted": each year's extra tax
and lost discount, with the conversions and without them, read from that year's median and then added up. The sheet
also says the plan expects "about ~$90,900 a year of income for your household" in the years before Medicare, "about
~$6,300 past about ~$84,600, where the discount disappears entirely". The counts under its chart say that in 2026 every
future is past the line with its conversion and none is without it; in 2027 to 2029 only 54% to 59% of futures are past
it with the conversions (0% to 6% without). The fix walk's seats (`docs/caddie/cold-read-log.md`, 2026-12-03 (b9-7))
drew two wrong readings from those numbers.

**First, the sum is no future's total.** Each year's middle is picked on its own, so the four need not come from the
same future: the figure adds each year's middle future, a path no one future follows. The copy-law seat (C1), its
hunter (H5) and the review (F3) each flagged it (RW3).

**Second, the count does not say where the middle future sits.** The hunter H1 argued from the counts: if only about
half the futures cross, a later year's middle future must sit near the line, so ~$90,900 could not be each year's
middle income and had to be an average over the years. On that premise it read "~$6,300 of income past the line" as
how much less to convert. Measured through the app's own calls (`buildSpineParams` → `runEngine`), each year's
middle-future income is $90,824 to $91,009. 2026, where all 10 futures in 10 cross, sits at $90,875; the later years,
where only 5 to 6 in 10 cross, sit in the same place. The premise died, the card's figure stood, and the "convert less"
reading went to the register as a re-find (*The health sheet's "26¢ on each dollar converted" holds only inside the
~$18,600 of room…*, its b9-7 bullets).

Why the count misleads: crossing the line pushes income further past it. Past the line the household pays the plan's
full price, and the engine draws that extra money from the accounts: `solveAcaFundedGross`
(`src/engine/healthOverlay.ts`) keeps an answer under the line whenever one exists, and when none does it solves with no
discount at all. In `health` those draws add income too (2026: $90,875 with the $20,000 conversion, $65,250 without, so
$25,625 of income for $20,000 converted). So a future seldom settles just over the line; it lands well past it. The
futures form two groups, one under the line and one about $6,300 past it, with few in between: in each later year 54%
to 59% of futures are past the $84,600 line, yet the middle future is at least $6,224 past it, so at most about 9 in
100 futures sit in that first $6,200. The hunter's reasoning holds only when futures spread evenly around the line.

**The two together make the sum touchy at the cliff.** Each year's term is a step: a year past the line loses its whole
discount, a year under it only the small drag inside the room. A later year's middle future sits about $6,200 past the
line, but it sits there only because 54% to 59% of futures are past it. A drop of 4 to 9 points in that share moves the
middle future across the gap into the lower group, and that year's term, and so the sum, moves by about $10,000 (the
same register entry). The $6,200 is a margin in dollars, not in odds.

**The obvious repair, an average, is the wrong one.** The probability-weighted cost is lower, about $39,500 on `health`
(the review's hand figure), but it blends futures that lose a year's whole discount with futures that keep it: a cost
no future pays, and the cliff smeared out of sight. That is this insight's corollary, already the code's law for the
over-cliff signal ("a per-year FRACTION, never a mean", `HealthReadoutYear` in `src/shared/model.ts`). The same register
entry's NEGATIVE now says "never a mean or a probability-weighted sum on the card".

**What shipped instead:** the words say what the figure is ("year by year, in the middle future",
`shadowRateBlockYears`), and where any year the block prices as crossing does so in fewer than 9.5 of 10 futures, a
second line points to the fraction (`healthConversionCrossOdds`, `src/ui/copy.ts`): "That’s the middle future, year by
year. The counts under the chart show how often each year’s income tips past the line; in a future where a year stays
under, that year’s conversion costs much less."

**What it adds here.** Root Cause 3 says the share of futures past a cliff moves smoothly, because each future crosses
at a different point and the average erases each one's step. That holds for the share. Each future's own income keeps
the step, so the middle future does not move smoothly: it sits inside one group or the other, and it jumps across the
gap when the share passes half. The corollary warned about averaging a cliff across futures; a total across YEARS hides
the same problem in another shape, since a sum of per-year medians is no single future's total and each of its terms
can make that jump. Read a count as the odds a year crosses, never as where the middle future sits. Before arguing a
median from a count, or a count from a median, measure the per-year median through the engine ([[163]]: a figure argued
from the page is a guess). When a page needs a several-year figure over a cliff, call it the middle future year by
year, put the per-year odds beside it, and never trade it for a mean.

**Also applies to** any line whose crossing raises the very number it is judged on (the 133%-FPL step in [[013]] is the
same push at a smaller size), and any words that set "the middle future" beside odds near half, where a small change in
the odds can move the middle future by the whole gap.

## Extended (2026-12-03, b9-9): a word that states a certainty, chosen from the middle future, is false in every future on the other side

The yield build's U8 review (`88579af4`) gave Health Care's conversion block a no-crossing arm, and its second round
added "those years are past the line even without their conversions, so there’s no discount left to lose", chosen
where each year's MEDIAN without the conversions sat past the line. The harm gate's adversary built a household whose
years sat past the line without the conversions in the middle future but in only 5 to 6 of 10 futures, and a refuter
reproduced it through the real engine on `health` (60 to 63 of 100 futures past without, 93 to 100 with): in the other
futures each conversion takes its year past the line and costs that year's whole discount (about $9,000 to $10,000),
and the tile said none was left to lose, with no odds line. The fix keyed the words on the run's own share of futures;
the gate's last pass then found the share rounded the 9.5-of-10 way (0.98 read as every future, about 2 of 100 futures
still losing the discount), so the certainty now needs every future (`shareWithout >= 1`), while the odds lines keep
their rounding.

**The lesson:** at a cliff, a figure may honestly be the middle future's when the words say so, but a sentence that
states a certainty ("no discount left to lose", "stays under", "always") must hold in every future, so key it on the
share of futures, never on the median, and never on a rounded share. Where the futures split, the middle future's
figure needs the line that points at the others.
