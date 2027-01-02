---
title: "A cold reader's or an adversary's figure, argued from the page, is a guess: a walk hunter priced a premium off a quote the seed never uses, a hold was nearly argued from the copy when a measured pair already closed it, and a \"the retype flips the headline\" finding died once the honest answer was run and flipped it identically"
date: 2026-11-23
phase: build 2's U11 walks (walks 5 and 6, b9-6's Caddie card) and the composites fit plan (b9-3)
modules: [src/ui/devSeeds.ts, src/intake/intakeMap.ts, e2e/reviewSurface.ts]
tags: [measurement, caddie, walk, hold, refuter, adversary, counterpart, honest-counterpart, seed-fields, engine-oracle, controls, reproduce-committed, fit, composites, probe, coupled-levers, twin, split, decomposition, order-dependent, hero-split, candidate-rows, spending-order, conversion, measure-before-council, plain-remedy, arm-nr, registered-method, measure-before-words, calibration, rendered-figure, thin-hold, true-percentile, event-count, page-definition, two-helpers-disagree, page-prints-it, finer-count, console-log]
---

## Problem

Four walk and plan findings, each argued from the screen or the brief before anyone ran the engine:
- **Walk 5's hunter** priced Sam's working-year premium off the $1,100 reference-plan quote ($13,200 a year). But
  `stillWorking` answers `employerPlanCoversRetiredMember: true` (`src/ui/devSeeds.ts`), so no pay-side premium is
  entered anywhere. One refuter was handed a correction mid-run.
- **b9-6's hold (e)** feared that a clause defused a rosy lean. U11 had already measured the pair (the stale household
  with no date, the twin at 9, the twin's $10,985 cap), so the chair closed the hold the other way in-session: the lean
  is wrong for that household, and the clause's figure over-promises. Without the measurement, the card would have
  argued it from the copy.
- **Walk 6's R1** said the retype "flips" household A's headline from no date to 2035. The honest "Yes" at $90,000,
  run at the same seed and tier, flips it the same way, so that finding died. The real rosy residue was smaller and
  sat under the rounding: a lower bound of 0.87 against the honest 0.85 at zero margin, and on household B one rung
  of words ("about 8 of 10" against "about 7 of 10").
- **The composites fit plan (b9-3, 2026-11-20).** An adversary predicted how far real composite frames breach 731 px.
  Temporary `AGED_PLANTS` entries and a 70-line probe (a dev server on its own port, the candidate CSS appended after
  the page settles) measured twenty composites and five ladder candidates in minutes. The probe first reproduced the
  committed numbers to 0.1 px. It then matched the adversary to 0.1 px on three frames and found a worse one (778.5
  px against a predicted 755).

## Root Cause

Seats and adversaries reason from what the page and the brief show, not from the household's fields or the engine.
A figure they derive borrows the nearest plausible input (a reference quote the seed has turned off). And a claim
that a reader's act changes the answer is a claim about a DIFFERENCE: the act against the honest act the same reader
could have taken. Reading the act's effect alone ("the headline flips") counts every effect the honest act shares.
Arguing the words cannot settle either one. The engine (or, for a frame, the real page) is the oracle, and it costs
minutes.

## Fix

Each case was settled by measuring. The hunter's figure was traced to the seed's own field. The hold was closed from
U11's measured pair. R1 was re-measured as the counterpart write at the same seed and tier, on both households (a
session-folder record, lost with the Dell, insight 156). The fit probe ran its controls before its candidates, and
the plants were snapshotted before and restored with `cmp` after.

## Key Insight

**Before a card names a money finding, or a council argues its words, run it.** Trace every figure a seat used to
the seed field it comes from. Measure a "this act changes the answer" claim as the act minus the honest
counterpart, at the same seed and tier, on more than one household. And make any probe reproduce a committed number
first, so its new numbers mean something. A measurement can flip a hold either way: it can kill a finding the copy
made look certain, or show a worse case than the adversary predicted.

## Also Applies To

- Every Caddie hold and refuter prescription that names a dollar figure, a date or a rung; and every council brief
  built on a seat's figure ([[105]]: a prescription inherits no trust from its diagnosis).
- [[141]]: once the figure is measured, compute it on the population its caveat names.
- [[135]]: write the prediction down, then let the measurement judge it.
- [[148]]: measure a change on a frozen HEAD copy before making it; the same order, applied to a finding.
- [[098]]: a council's figure is a premise too, so probe the engine at the quoted figure.

## Extended (2026-12-03): when two levers are picked as a pair, "how much of the gain comes from each" has no single answer, so a reader's split is a guess about which plan to measure; read every twin, and look in the solve's own records first

b9-4's Caddie read of `solve:health`'s Winner card (`docs/caddie/cold-read-log.md`, 2026-12-03, H1). The hero read
"~$140,000 more left to your heirs" for a plan that pairs a spending order ("Brokerage first") with a Roth conversion
of $15,335 a year. The card's first impression asked how much of the $140,000 "comes from the part it is sure about
and how much from the part it calls a coin flip", and three seats answered it from the page: most of it holds without
converting. Their remedy was to split the hero into an order part and a conversion part.

The engine says that split has no single value. A "twin" here is the winning plan with the conversion turned off, and
which twin you mean depends on which order you keep. Against the plan today ($1,979,604 on seed B, the hero's own
futures; the winner's edge is $142,249):
- "Low-tax room first" with no conversion (`grid:bracket-fill:0`, $2,088,640) keeps about 77% of the edge.
- "A little from each" with no conversion (`grid:proportional:0`, $2,026,364) keeps about 33%.
- The winner's own order with no conversion (`conventional:taxable-first:0`, $1,989,285) keeps about 7% (about
  $9,700), and its odds of lasting, 93.40%, fall below the plan today's 93.87%.

So the seats' "most of it holds" was true for one twin and badly wrong for the twin a reader would act on ("keep
brokerage first, skip the conversion"), and any one split printed on the card would have misled for the other two.
Council `wf_be96737b-9a7`'s Hawk vetoed every single split, and the register's closed Tier 0 hinge entry carries the
NEGATIVE: never split the hero between the spending order and the conversion (`a5f15bac` built the hinge that names
the plan instead; why a comparison line must name the plan it compares against is [[200]]).

The figures cost no run. They were already on disk, in the rows U4's crown diagnosis wrote the evening before
(`b9-yield-tools/u4-diagnosis/channel.json`, 2026-12-02: every candidate the crown reads named, at full precision on
both seeds). The card's oracle read them, and the council argued from them.

**What it adds.** When an answer comes from two levers chosen together, "how much comes from each" depends on which
twin you subtract: the winner with one lever turned off while the other stays at one of its settings. Coupled levers
give each twin a different share. Before a seat's or a council's split reaches a card, list every twin, read or run
each one, and if their shares disagree, the split itself is the false claim: say the pair was picked together and
print no share. Look in the solve's own candidate records first, since a diagnosis run often already holds every twin.

## Extended (2026-12-15, gap 9's rails, b9-81, `555a9cff4` before `255cf4ea0`): run the plain remedy for an open council question before the council sits

The third rails question had no measured remedy, and three earlier rulings had each registered a remedy nobody had run.
This time the plainest one, the living-ratio arm with no restart at a first death, was written down as a method
(`555a9cff4`, labelled as registered by no council), planted and measured before the council. It failed its own
condition (`healthgap` 9 to 8 of 10), and the fourth council ruled on its figures (`255cf4ea0`): it became arm NR, with
lines that decide it.

What it adds: a council argues best over a measured option. When a question goes to a council with no measured remedy,
run the plainest remedy first and hand the seats its figures, its failure included.

## Extended (2026-12-15, gap 9's U10, `wf_dab66a27-6fd`): measure before the council and before the words, and calibrate each probe on a figure the page rendered

Before U10's fix round wrote a sentence, eight engine measurements (m1 to m8), each checked by a second seat, took the
chair's open rows (`b9-100-u10-chair\measure-digest.md`, outside the repo). A rosy reading the panel's refuters had kept
did not hold: on `floorceiling` saved on Guardrails, a thin hold lifts the rule's count by nothing (0.9785 at $3,900,
$1,950 and $0 a month). A premise fell: fact 2's "1 in 10 ... or less" was not a true percentile of all futures, since
the fold read each run-out future only up to its run-out year (the true 1 in 10 is $41,600 against the printed $59,600;
insight 216). And a clerk's median of 11 years on a limit was the engine's event count; on the page's own definition of
the count it is 12. Every probe first reproduced, word for word, a figure the walked page rendered before it measured
the unknown.

What it adds: measure each open row through the engine before the council and before the words, and make each probe
reproduce a rendered figure first, so it measures the page's own population and definition.

## Extended (2027-01-02, `4b8e450ed`): when two helpers' figures for one page disagree, have the page print it

On `recbudgetguardrails` the builder's run gave your plan 88 futures in 100 and Recommended 85. The reviewer's run gave both
88. Each had run the real engine, and each figure was passed on as the fact in turn. A browser check already stood on that
page, so one printed line there (`[finer-count]`, `e2e/rc-screens.spec.ts`) settled it: 88 and 85.

What it adds: an engine run is still a guess about the page when the helper builds the plan its own way. Where a test already
opens the page, have it print the figure before anyone repeats either one.
