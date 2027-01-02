---
title: "Money has a grain, and every rule that compares, rounds or prints a money figure must read the SAME one — six defects across the pay check and the Social Security engine were a rule whose edge, rounding or tie read a different grain from the screen or from its sibling: 40¢ a month ran as W behind \"$0\", float dust floored $3,060 to −$3,061, Math.round read a true −$12.005 as \"Short $12\", and a dime floor in one function left its sibling cap a dime above the law"
date: 2026-10-31
phase: the pay check (A7 and its review, Phase B, the whole-file review — rulings 39 and 40); the RIB-LIM reorder (b9-11); the earnings test (b9-12)
modules: [src/intake/sanity.ts, src/intake/fields.tsx, src/engine/workingYearLedger.ts, src/engine/moneyGrain.ts, src/engine/earningsTest.ts, src/engine/socialSecurityBenefit.ts]
tags: [money, grain, rounding, cents, float-dust, tie-rule, gloomy-side, edge, display, mixed-basis, dime, round-fixtures, stored-precision, roundCents, difference-of-rounded, snap-operands, silent-comparison, same, print-rounding, predicate-grain, yes-no, none-taxed, read-back, home-sale, exclusion-edge, homeSaleReadBackLines, order-of-addition, re-sum, one-producer, sibling-sum, exact-zero, difference-of-sums, float-step, acaCliffFillLanded, portfolioOrdinaryIncome, federalGain, inheritedSplit, float-product, snap-the-difference, toCents, guardrails, floor-and-ceiling, steady-future, at-essentials-flag, sub-cent, gap-endpoints, ceiling-ladder, calibration, total-beside-parts, subtractableDollarBlock, addableDollarBlock, shared-step, savings]
---

## Problem

Six separate findings in five days (2026-10-27 → 10-31), across the pay check and the Social Security engine:
- The zero rules refused `≤ 0` while the field printed whole dollars: 40¢ a month read "$0" on screen and ran as W.
- A stale sentence compared at the cent and printed whole dollars: "$84,000 … now $84,000".
- A floor-based dollar rule turned float dust into a dollar: $3,060.0000000000005 of payroll, as a money-out line,
  floored to −$3,061 on a round-number household.
- `Math.round` let the float's dust pick a true tie's side: payroll on $72,570 is a half cent, and a true −$12.005
  read "Short $12".
- Owed − withheld in floating point left a crumb: a year withheld in full read −3.6e-12.
- Flooring the PIA to the dime for the survivor's full rate while the RIB-LIM cap read the raw figure paid a cap a
  dime above the law (the b9-11 law lens).

## Root Cause

Money is discrete — the cent in the ledger, the dollar on screen, the dime in an SSA benefit — and it is computed in
binary floats. Each rule picked its grain implicitly and alone: the zero rule took the float's, the field the
dollar's; a floor saw dust as a real remainder; a round left the tie to the dust's sign; a normalization inside one
function gave its sibling a different basis. None of these is an arithmetic error. Each is two places that must agree
reading the same quantity at different grains.

## Fix

One grain per quantity, one home each: `showsAsZero` (`sanity.ts`, under 50¢ in the unit typed — spend and W share
it); the ledger's `toCents` (nearest cent, a half-cent tie within `HALF_CENT_DUST` toward −∞, never −0) and its
largest-remainder rounding, so a true −$12.005 reads "Short $13" whichever way the float lands; the earnings test sums
a withheld year's remaining months in exact cents (and keeps the composed float where nothing is withheld, for
bit-identity); `formatMoneyPair` prints both figures to the cent when they differ but round to one dollar; and all
three RIB-LIM amounts read ONE PIA floored to the dime (`piaDime`).

> **Out of date (corrected 2026-11-01):** build 2's U3 moved the cent snap, its dust tolerance and the bottom line
> out of the ledger into a leaf, so the tax overlay can read the same grain. The current cent snap lives in
> `src/engine/moneyGrain.ts` (`toCents`, `workingYearBottomLine`); the largest-remainder rounding stays in
> `src/engine/workingYearLedger.ts` (`roundLinesToBottomLine`).

## Key Insight

**For every rule that touches a money figure, name its grain, snap to it BEFORE comparing, flooring or printing, give
it a tie rule (the gloomy side, within a dust tolerance), and make every sibling that reads the same quantity read the
same snapped value.** At each edge ask what the SCREEN shows there: a rule that refuses what the screen does not show,
or allows what it shows as zero, lies at its own boundary. The tells: `<= 0`, `Math.floor`, `Math.round` or `===` on
a raw float dollar; a normalization applied inside one function of a family.

## Also Applies To

- Every gate the money picture reads (they all compare at the cent), every "Short $N" / "Left over $N", every stale
  check that compares two money figures, and any future field with a zero or a floor rule.
- [[012]] — a ceil quantized against an integer cliff is a no-op; the same grain question at a cliff.
- [[129]] — read the integer grid at the producer seam; the grain of a spoken year.
- `confidence.ts`'s headline quantization (`CLAUDE.md`) — a grain chosen before a band edge, for statistics.
- [[174]]'s 2026-12-10 extension — a before-and-after pair printed on its size's grain read a 20% rise as none
  ("about $500 … about $500"); a pair is rounded by its difference (`risePair`).

## Extended (2026-11-23): round fixtures hide a grain, a stored figure sets the other side's grain, and differences and silent comparisons read one too

Five cases from build 2, each the same law at a new site:
- **A fixture family of round figures cannot see a grain or an order.** Every multi-year credit arm had a whole-dollar
  year 0, and no credited year drew. So two wrong readings passed green: year 0's cap read off the raw cash, and a
  gross-up reading the credit's basis. They were rosy by under $1 a year, and by $460 on a taxed $60,000 draw. When a
  rule names a grain or an order, give it one fixture where the alternatives differ: a fractional cent, or a credited
  year that draws at a taxed gain.
- **Compare at the precision the other side is stored at.** A monthly figure written as `entered × 12`, unrounded, sat
  a float hair under a quote snapped to the cent and printed "$84,999.96 is below $84,999.96". A predicate over a
  rounded figure rounds its other side the same way (`roundCents` in `workingYearQuote.ts`), as its siblings already
  did (b9-1, `ec3514a7`).
- **A difference of two figures rounded the gloomy way can sit under the raw difference.** Shortfalls round up, so
  "$4,015 − $16" printed "at most $3,999" for C at $8,416.67 a month, where the engine draws $3,999.96 less: false on
  the rosy side by up to $0.99 (the rebuild review's round 1, #1). Compute a bound on the raw grain and round it up,
  and accept being up to $1 over the reader's own subtraction as the lesser fault.
- **Snap each operand to the cent before subtracting, never the difference.** Round 1's fix rounded the raw draws'
  difference to the cent, so a figure typed to a tenth of a cent printed "at most $3,999" under both the cent grain
  ($3,999.01) and the reader's subtraction. And the R5 invariant compared the printed figure with the raw float, so a
  cash ending in a fraction of a cent redded a figure that was right to the cent (round 2, #2 and #7, `6b63c697`).
  `stillShortDifferenceDollars` now snaps each cash to the cent exactly as its printed shortfall is (`centDrawOf`), then
  rounds the difference up to the dollar.
- **A comparison that prints no figure still reads a grain.** `same`'s equality kept comparing the two printed
  (rounded-up) shortfalls, so "adds the same" stood over draws up to 99¢ a year apart (C at $104,999.01; round 3, two
  seats). It now reads the two draws on the cent grain too, and a twin invariant reads the claim itself (`same` means
  equal in cents), seen red first (b9-5, `d5fb99ba`).

**Rule:** sweep every comparison of two money figures for its grain, the silent ones included. Snap operands before
any arithmetic between them. Put one fixture where the grains or the orders disagree, or the suite cannot tell them apart.

## Extended (2026-11-29, the home-sale half's whole-file review): a figure rounded for print must never feed a yes/no that a neighbour decides from the raw value

The sale drawer's read-back (`homeSaleReadBackLines` in `src/ui/screens/profile/drawers/oneTimeFields.ts`) rounded the
gain to $100, then took the taxed part as that rounded gain less the exact exclusion. So a gain within about $50 of the
exclusion read "none of it is taxed", while the state line beside it, which read the unrounded taxed part, said the
state taxes it. `23a97c8b` (b9-12) shows the gain to the dollar wherever the $100 grain would round a taxed part away.

What it adds: a yes/no (is anything taxed?) reads a grain too. Derive every yes/no on one surface from one grain, and
never from a figure rounded for print while the line beside it decides from the raw value.

## Extended (2026-12-07): "the consumer's own arithmetic" means its producer, and a figure meant to be zero needs a route that is zero

The same float dust (insight 012's 2026-12-07 correction: the bracket-fill marketplace rail landing 1.455e-11 over the
limit) came through three doors in gap 6's U11 (b9-cloud-20 and 21):

- **A sibling sum is not the producer.** The rail's prescription judged the landing in `acaMagiAtFill`, the rail
  module's sum of the year's marketplace income, which adds the same parts as the solve. It greened the no-yield and
  line-plan arms. With a brokerage yield it adds the gain after Social Security and folds the yield's ordinary part into
  ongoing income, while the solve adds the gain first and the yield's ordinary part last, so all 3 yield households in
  the arm stayed over. The fix (`9db48ed`) extracted the solve's two sums term for term (`taxOverlay.ts`'s
  `portfolioOrdinaryIncome` and `federalGain`) and judged the landing through them (`magiLandscape.acaCliffFillLanded`).
- **The same dust can throw.** The solver's marketplace anchor, `floor(limit − baseline)`, re-summed one float step
  over on incomes typed to the cent ($55,603.29 + $2,734.71), and `railAcrossWindow` threw "the window minimum is
  wrong": a failed solve, not a wrong premium. It now settles in its own sum (`candidates.ts`'s
  `largestWholeDollarWithin`). That sum is still the rail module's, not the run's, so a 2026 home-sale household typed
  to the cent can still land an anchored candidate one float step over (7 of 148; the register's Tier 1 *The
  solver's marketplace anchor is judged in the rail module's order of addition…*). b9-cloud-22 closed it at the
  root: `acaMagiAtFill` itself became the solve's sum (`portfolioOrdinaryIncome` moved into `magiLandscape`, the
  yield's ordinary part carried apart on the frame, `committedYieldOrdinary`), so the anchor and the rail's landing
  judge the limit through one function, the run's.
- **A zero computed as a difference is not zero.** U11 round 3 (`adcf31e`): `inheritedSplit` took the general
  accounts' shortfall as the target less a re-sum of the allocation. The re-sum's dust (2.9e-11) was drawn as
  inherited-IRA income, ordinary income that put the rail's exact landing over: the year paid $24,000 of premium against
  $10,426, and a marketplace-limit line plan converted $0 where its room was $23,852. The shortfall now reads
  `target − min(target, generalDrawableTotal)`, exactly 0 whenever the general accounts cover the target.

**What it adds:** two sums of the same parts in different orders are two producers. Judge a landing through the very
function the comparing code calls (extract it if it is inline), never through a sibling that "adds the same things".
And a quantity the code means to be exactly zero must come from a route that gives zero (a cap, a `min`), never from
the difference of two sums of the same parts.

## Extended (2026-12-15, gap 9's final form and its loops, `20fd4370d` and `9142d05ac`; gap 6's U8, `c4c11ed6d`): a decision on a float product of money reads the cent and snaps the difference, a steady future sits one float step from every "equal" line, and a gap's two endpoints print on one grain

- **A decision, not a print (`20fd4370d`; `docs/decisions/spending-rule-council-fourth.md`, the as-built readings, item 9).**
  Guardrails' covered-year test read raw floats, and the multiplier's dollars are a float product: `(0.9 − 1) × 60,000`
  is −5,999.999999999999. On `surplus` income covers all but $6,000 of $60,000, so after one cut the year drew about
  $9.1e-13 in floats, R5n's gate let a second cut through, and the label law flagged it for the same sub-cent "fall":
  294 of 19,946 flagged cuts on `surplus` and its two sister seeds at 400 futures, their deepest 1-in-10 year 0.81 of
  the plan where it is 0.90. The first fix snapped each side to the cent. The review's re-check found the mirror: two
  records most of a cent apart sit on one cent, so a cut let through on six tenths of a cent of draw was taken with no
  flag. The fix that held snaps the DIFFERENCE of two records, and never snaps the money itself. The gate's test
  predated the build, so every earlier measurement's cut counts on those seeds carried the same step.
- **The steady future (`9142d05ac`; `docs/decisions/spending-rule-measure.md`, "One defect the limit probe found").**
  Floor and Ceiling's multiplier on a steady market is the year's savings over the steady-market savings: 1, give or
  take a float step. Its at-essentials flag still compared raw floats (b9-83 had left that rule's first test as it
  was, as-built items 2 and 8), so in a year with nothing cuttable a step under 1 read "held at the essentials" with
  spending at the plan to the cent: 44 steady years on three seeds (`dip` 15, `datefixed` 28, `daterepeat` 1). The
  steady lane reads moves, and the many-futures counts could not see it either: no random future sits on the line,
  so all 20 seeds' fingerprints are the same after the fix.
- **Two endpoints (`c4c11ed6d`).** Calibration first printed the year's income on the ceiling sibling's $1,000 ladder
  beside lines printed to the dollar: `healthline` read "about $85,000" beside "At the income limit ($84,600)". Each
  figure was right on its own grain, and the pair was a contradiction at the boundary. The income now prints to the
  dollar, rounded up, and every comparison reads the cent.

What it adds: a rule that DECIDES on money compares at the printed grain and snaps the difference between two records,
never each side. Probe an exactly steady future for flags as well as moves: it is the one input that lands on every
"equal" line. Two figures printed as the ends of one gap share one grain.

## Extended (2027-01-02, `4c371957e`): a total printed beside its parts shares one step with them, fine enough that they subtract

Savings' growth line said the market "adds $8,000" beside gains of $180,000 and losses of $180,000. Each figure was rounded on
the step for its own size, so each was right, and the reader's own subtraction gave $0. `subtractableDollarBlock`
(`src/ui/money.ts`) already did this job on Comparisons. The new line had called the plain formatter.

What it adds: one shared step is not always enough. The step gets finer until the printed total IS the difference of the
printed parts (or their sum: `addableDollarBlock`). Any line that prints a total with its parts calls one of the two. Still
open the same way: the register's *The Winner card's figures don't subtract to its headline…*.
