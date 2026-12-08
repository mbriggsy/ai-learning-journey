---
title: A rail change measured on its crowns can still break a premise no crown reads — gap 6's published-line Medicare aim held both crowns and broke the line search's one-turn premise on a household no crown touches, seen only by a seedless property arm about one run in 8; the cause was a $0 guard right for one reader and wrong for another, in a branch the aim woke
date: 2026-12-07
phase: Gap 6 (fill to a line), U5 step (4) (built b9-14, traced and landed b9-15, `0c6d588`)
modules: [src/engine/magiLandscape.ts, src/engine/taxOverlay.ts, src/engine/__tests__/fillToLine.pbt.test.ts]
tags: [premise, KTD4, one-turn, property-test, fast-check, seedless, printed-seed, replay-the-seed, examples, counterexample-pin, mutant-checked, crowns, crown-re-read, rail, bracket-fill, draw-ceiling, conversion-room, guard-value, two-readers, dead-branch, window-widened, irmaaStepFillHeadroom, medicare-aim, rmd, published-line-aim, medicare-4, bracket-fill-gain, settled-year, settleOnRails, post-fill-draw, line-pick, fixed-point, property-premise, old-code-behavior, closed-form-artifact]
---

## Problem

Gap 6's U5 ruled the published-line aim: every fill to a Medicare surcharge line aims at the last safe dollar of the
line already printed when the year's money moves (bill Y + 1's for income year Y), about a year's line growth under the
line the year is judged against. Step (3) twinned the aim on the measurement harness: both crowns (`surplus`,
`surpluswidest`) held, and the council's flip test was not met. Step (4) built it (b9-14), and two whole-suite runs
passed. Then `fillToLine.pbt.test.ts`'s Medicare arm went red: KTD4's premise, that the line search's yes/no answer
turns once as the conversion grows, failed. The answer went yes, no, yes, no on a household no crown touches:
bracket-fill, a taxable account at a 20% basis, RMD age, a fill to `medicare-4`. The arm draws a new seed every run and
failed about once in 800 draws, about one run in 8. b9-14 left the build uncommitted.

## Root Cause

Traced by b9-15. `irmaaStepFillHeadroom` (`src/engine/magiLandscape.ts`) returned an explicit $0 when the year's
committed income already sat between the aim and the line. $0 is right for a conversion room: the line search subtracts
the RMD and floors at 0. But the same rail is the bracket-fill order's PRE-TAX DRAW ceiling, whose first RMD dollars
add no income (`max(f, rmd)`). There, $0 refused to spend the RMD's own cash, so the year sold its taxable account (an
80% gain), its Medicare income jumped about $60,000 past `medicare-4`'s aim, and it fell back once the income crossed
line 3. The branch had been dead: before the aim, the window between the aim and the line was under a dollar wide. The
aim widened it to a year's line growth, and the wrong value came alive. No crown household lands in that window with an
RMD and a low-basis taxable account, so no crown could see it.

## Fix

`0c6d588` (b9-15): the rail returns `c.rmd` in that branch (the free fill, exactly what a baseline AT the aim already
got); the conversion searches keep their $0. The red case became the property's first example
(`examples: [[AIM_BAND_CASE]]`), proven by planting the old $0 back, which reproduces the exact counterexample; both
properties then ran 15,000 cases per year kind clean. The crowns were re-read at full precision: both keep winner,
runner-up, grade and survival, and every bracket-fill plan leaves a little more. The marketplace rail's twin, the same
$0 when the RMD alone is over the limit, was filed Tier 1.

## Key Insight

A design is measured on its crowns, but every reader of the value it changes consumes it, and each reader has premises
(the answer turns once, the fill is never below the RMD) that no crown reads. Before landing a rail change, list the
readers of the changed value and the premise each assumes, and test each one. A guard value is right only for a
reader: "no room, so $0" is a conversion's answer and the wrong answer for a draw ceiling, so a value two readers share
is checked against both. A change that moves a parameter can wake a branch that was dead, so re-read every branch whose
window it widens. And a property arm with no fixed seed is read by many runs or by its printed seed, never by one green
run; once it finds a rare counterexample, pin that case in `examples` and prove the pin with the old fault planted back.

## Also Applies To

- Insight 111 (a fix that makes a frame reachable inherits every consumer that was right only because the frame was
  unreachable): the same wake-up, for an engine branch instead of a UI frame.
- Insight 020 (a guard gated on its first consumer): here the guard's VALUE suited its first reader.
- The register's Tier 1 *The bracket-fill order's marketplace-limit rail gives a $0 draw ceiling when the RMD alone
  is over the limit…*: the same $0 on the marketplace rail (`acaCliffFillHeadroom`), closed the same way by b9-cloud-22
  (both branches return the RMD; SOLVER 26, ledger row v21).
- Every fast-check arm in this repo without a fixed seed: a red seen once is a finding to replay by its seed, never a
  flake.

## Extended (2026-12-08, b9-cloud-24's bracket-fill rails): a rail sized on committed income misses the income the year's last draw creates, and a property written from the old code can encode its defect

Under bracket-fill a year's pre-tax draw ceiling was the smallest of its rails, each sized on committed income. The rest
of the year's need came from the taxable account, and that draw realized a gain no rail had counted. The probe, on a
frozen patched copy of HEAD over the steady future of every dev seed's bracket-fill candidates: of 16,870 bracket-fill
years, 1,106 landed over a rail's line and 489 over a line that bills (407 past the marketplace limit, 100 over a
Medicare line). `surpluswidest`'s winner sat over its aim by exactly the gain in every survivor year 2046–2050 ($1,160
to $2,467). The closed register entry *The bracket-fill order's Medicare rail lands over its own line…* holds the rest.

`cf2a6ae` (SOLVER 27, ledger row v22) re-solves such a year on settled trials. Each rail's line is picked from the
settled year at the RMD's fill, the smallest fill and so the most gain the year can realize; then the fill is the largest
whose settled year holds every picked line. The register's second shape read literally, a fixed point on the rail's own
committed baseline, comes apart once the gain crosses a line: the line pick then moves with the fill it is meant to
bound.

The seedless property arm caught two things during the build. One was a bug: an early return on a ceiling already pinned
at the RMD skipped the re-pick, so Medicare income fell $51,000 as the conversion rose (fixed). One was real: while a
Medicare or marketplace rail holds income at its line against a gain-bearing draw, a converted dollar displaces more
than a dollar of pre-tax draw, so ordinary income falls as the conversion grows. `fillToLine.pbt.test.ts`'s second
property had assumed it could not fall. That premise came from the old closed form, under which that income stayed flat:
an artifact of the form, not a fact of the law. The property now asserts the bracket income only where no such rail can
bind.

**What it adds.** Size a rail on the year as it settles, counting what the draw that completes the year creates, and
pick its line where that income is largest. And when a fix breaks a property, ask where the property came from: one
written from the old code's behavior can encode the old code's defect, and the honest move is to narrow it to what the
law guarantees.
