---
title: "A reach measurement must enumerate EVERY portfolio-funded dollar and EVERY MAGI read in the year — the register said the working-year tax floor reached no `date` / `dateborder` / `datesplit` / `datemixed` / `atceiling` year because it counted conversions and RMDs only; the Medicare draw and Social Security's IRMAA read reached every date seed"
date: 2026-10-21
phase: the working-year tax floor (B) — U4, the measurement (b9-6)
modules: [src/engine/simulate.ts, src/engine/taxOverlay.ts, src/engine/healthOverlay.ts, docs/plans/features/working-year-tax-floor-build-spec.md]
tags: [reach, measurement, enumerate, channels, irmaa, medicare, social-security, working-year-clamp, register-claim, prediction, changed-function-domain, outputs-vs-function, additive-sum, irmaa-magi-history, fundingNet, gross-vs-net, hsa, stop-condition, proof-households, missing-cost, only-where, saved-left-over, left-over-credit, premium2, datesaved, second-pass, cure-is-a-change, cautious-cure, exact-cure, statebill, unpriced-state, typed-below, weigh-the-gain]
---

## Problem

The register entry that planned the working-year tax floor recorded "no reach" for five of the eight date seeds: in a
clamped working year their portfolios fund no conversion and no required withdrawal, so the floor would move nothing.
The build's U4 measurement counted reached path-years per channel and found every date seed reached: `date` / `atceiling`
through the Medicare draw (29,330 path-years) and SS (12,051); `dateborder` / `datesplit` / `datemixed` through Social
Security ALONE (6,085), which moves no income-tax draw (T(0, ss) is $0 there) but enters IRMAA-MAGI on the provisional
that now carries the pay, and is billed two years on.

## Root Cause

"Reach" was measured by the channels the change was DESIGNED for (the portfolio income a household chooses: conversions,
RMDs) instead of by the channels the change TOUCHES: every dollar the portfolio funds in the year (the Medicare premium
draw, `taxOverlay.ts`'s `fundingNet`) and every downstream reader of the year's income (MAGI for IRMAA two years later,
the ACA price gate). A pricing change alters any quantity computed from the base it moves, so its reach is the union of
every consumer of that base, not the subset its author had in mind.

## Fix

U4 counted clamped path-years per channel — conversion, RMD (a retired spouse's included), Medicare draw, SS (survivor
included), pension and I — two-sided at both tiers, before and after the change. The build spec's *U4 — the measurement*
records the table and names where the register's "no reach" came from; the ledger row v12 carries the SS-only seeds'
IRMAA move as its residual (b).

## Key Insight

**Measure reach by enumerating the change's CONSUMERS, not its intended inputs: list every dollar the portfolio funds in
the year and every read of the year's income (tax, provisional, MAGI for every look-back), then count each channel.**
"No reach" is a claim that every channel reads zero; a measurement that skipped a channel cannot make it. The tell: a
reach table whose rows are the feature's own nouns.

## Also Applies To

- Every ledger row's `reach` qualifier and every "unscored / no seed moves" claim in a commit or register entry.
- The D7 builds that move a working year's base (the pay check, the yield model, NIIT): each re-touches IRMAA's look-back.
- [[096]] — a fail-closed serialization is only as closed as its argument list; this is the same enumeration over consumers.
- [[214]] (2026-12-11): naming which channel caused a crossing needs a counterfactual base and a sufficiency test per channel, each measured by its own dollar effect in the crossing's direction.

## Extended (2026-10-31) — a prediction is a claim about REACH before SIZE; enumerate the changed function's domain

Two later cases, one level down from this insight's consumers:
- **U10 (b9-6).** The plan predicted `dip`'s crown would move "at most one year earlier". It could not move at all: the
  earnings test reaches only offsets that work past the 62 claim, and the crown IS the claim year, so offsets 0–4 are
  byte-identical by construction. Measuring EVERY seed, not only the ones predicted to move, also caught two docblock
  crowns ("≈ 7 years out", "floor ≈ 4") that were wrong before the change.
- **The RIB-LIM reorder (b9-11).** "Only the early claimers can move" was false: the dime floor's delayed-credit path
  reaches every pre-1960 cohort claiming at 67 (past a ~66 FRA). A probe of the CHANGED FUNCTION over every seed's
  death orders and drawable death ages, old against new (`b9-seed-probe\reach.mts`), settled it. And "the seed reads
  byte-identical" is a statement about OUTPUTS: `failing`'s function moved on all 93 cells while no output reads it
  (every path is depleted in year 0).

**Rule:** before predicting where a result goes, ask which inputs the new mechanism can touch at all; then enumerate
the changed function's own domain (every seed, every drawable branch), never infer reach from whom the change is
"for", and keep "the function moved" apart from "an output moved".

## Extended (2026-11-23): a channel is closed only when every term of its sum is read, and a proof's households must carry every channel it names

Three cases from build 2's typed-below line:
- **One term of an additive sum read, the others skipped.** The survivor council's angle (1) cleared IRMAA because the
  working-year MAGI override is the same for both answers. But the IRMAA-MAGI history write is additive: it records
  the override plus the MAGI the computed gross-up adds (`taxOverlay.ts`, `irmaaMagiHistory`), and that second term
  differs between answers. The plan's spec-flow pass caught it (b9-3). The coda held for a different reason: no living
  member is Medicare-enrolled in a survivor working year. The all-alive half went to the register.
- **Equal net is not equal gross.** Two answers' draws can match on `fundingNet` (draws net of income tax) while their
  income tax differs. The account mix that earlier credits and shortfalls left behind prices a later year's tax on the
  same draw: the quote's run pays more tax on the Medicare premium, about $76–$182 a year on TM and $1,639 under
  taxable-first. The survivor proof and round 3's sweeps all read `fundingNet` and saw a residual of $0; only a
  per-year tax compare found it (b9-5, round 3's T).
- **An identity proved on households that lack a channel proves nothing about that channel.** U1's `fundingNet`
  identity held on 17 runs, none with an HSA, and would have redded on the first one: the HSA pays the surcharge
  outside `fundingNet`. The council's red team rated it low. The chair made it blocking, because the plan's own stop
  condition named an HSA that no run could trigger: a stop no run can trigger is no stop.

**Rule:** before calling a channel closed, read every term of the sum that feeds it, not the one the two answers share.
Name the gross, the net and the tax when one engine output stands in for a lean. And give every channel a proof's stop
condition names at least one run that carries it.

## Extended (2026-12-10, b9-59's second premium measurement): a cost missing from a figure reaches the answer through every quantity computed from that figure

The register's CLOSED *One "Yes" on the working-year quote counts no health premium…* was measured twice, each time
"Yes" at the quote against the quote plus a premium, through the app's own date search at the final tier. b9-58's first
pass (`premium.mts`) concluded: "A missing premium moves the date only where pay does not cover the working year."
`date` (pay $150,000, W $84,000) read 9 years at 87.0% with its $1,100-a-month premium added or not, and so did the other
seeds whose pay cleared W.

The second pass (b9-59, `premium2.mts`) ran `datesaved`: `date`'s couple with the left over answered "All of it" at
$16,985, so pay clears the working year by that much. It read 7 years at the quote, 8 years with $600 or $1,100 a month
more, and 9 years with $1,200 more. The same couple with the left over unanswered read 9 years both ways. The year's
left over is computed off W, and the saved credit is read off the left over, so a W short by the premium overstates the
credit, and the credit carried the error to the date. The first pass measured the channel the cost was missing from (a
working year's draw from savings) and had no arm for the quantity computed from the same figure.

**What it adds:** the Key Insight's enumeration holds for a cost left out of a figure as well as for a dollar added to
one. Before writing "only where", list every quantity computed from that figure (here W sets both a short year's draw
and the saved left over), and give each a seed where it is live.

## Extended (2026-12-10, b9-61's state-bill cure): a cure is a change too, so weigh the exact cure's gain against every consumer of the figure its act moves

The register's CLOSED *A state tax bill kept in the spending answer rides into the working-year quote…* was measured on
`datesaved` in an unpriced state, with $3,000 of state-tax bill counted in its spending and $7,500 of state tax on pay
(`statebill.mts`, final tier). Three arms: "Yes" at the $87,000 quote read 8 years (0.855); the quote plus the tax on
pay, the bill left in ($94,500), 9 years (0.866); the quote less the bill plus the tax on pay ($91,500), 9 years
(0.873). The pilot read the first and last as "rosy 8 years, honest 9 years" and drafted the prescription's exact cure:
take the bill out of the working-year figure and add the tax on pay. The middle arm already said the cautious cure (add
the tax, leave the bill in) reads the same 9 years at 0.007 lower odds.

The review's adversary (finding 6 on the first wording of `e4e8ea3d`) found four ways that act makes W too low:

1. A budget's state-tax line that starts in a later year was never in the quote (`workingYearQuote` counts a line only
   if it is active in the first year after work stops), so taking it out subtracts money the quote never held.
2. A household can owe its state on a pension, Social Security or dividends while it works (`datesaved` carries $30,000
   of working-year investment income), and the kept bill roughly stood in for that tax.
3. A W typed below the quote draws "this answer can look better than it really is" in the drawer, on the Result and on
   the unlock gate: a false warning that pushes a correct figure back up, or teaches the household to ignore it.
4. "Leave that bill out of this figure" was read as the spending figure, the one figure on screen, which takes the bill
   out of every year after work stops.

The first wording was thrown away before any commit. The shipped sentence (`copy.workingCostHelpStateUnpriced`) keeps
the bill in, says it does not cover the tax on pay, and names the lean: "a working year can count some state tax twice,
which leans the answer cautious". The entry's NEGATIVE now bans telling the household to take the bill out of W.

**What it adds:** the Key Insight's rule applies to a cure. The exact cure's measured gain is the effect it was designed
for; the household's act reaches every consumer of the figure it moves (the quote's rule for which lines it holds, tax
on other income, the typed-below warning, the figure the words seem to name). When a measurement prices both a cautious
and an exact cure, compare the exact one's gain with what following its words can break before writing it, and where
the cautious arm reads within noise, ship the cautious cure. A prescription's "take it out" is a hypothesis, the same as
its diagnosis (insight 105).
