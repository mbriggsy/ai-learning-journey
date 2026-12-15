---
title: "A comparison that names no comparator is read against the plan on screen minus the one lever it mentions, and when a search picked the levers as a pair, that plan is a different one that can measure worse — solver 18's \"A plan that converts nothing comes out close to this one here\" read to all five Caddie seats as \"keep Brokerage first and skip the conversion\", a plan with lower odds than the plan today, while the plan the grade had read was \"A little from each\" with no conversion"
date: 2026-12-03
phase: Act 5 · U23 the yearly yield build
modules: [src/engine/solver/solve.ts, src/engine/solver/select.ts, src/ui/recommendationView.ts, src/ui/copy.ts, e2e/chart-text-rv.spec.ts]
tags: [copy-law, comparison, comparator, unnamed-comparator, referent, twin, minus-one-lever, paired-levers, coupled-controls, withdrawal-order, roth-conversion, conversion-demotion, solver-18, hinge, no-conversion-hinge, noConversionComparator, winnerTwin, payload-field, name-from-payload, caddie, cold-read, calm-but-wrong, witness-seed, exhaustive-record, health, referent-per-side, page-title, what-if-half, your-plan]
---

## Problem

Solver 18 (`a32459a4`) added a check to the grade: where the grade reads the odds and the recommended plan and the
runner-up both convert, it also tests the recommendation against the best-ranked plan that converts nothing, and it
turns "A confident lean" into "A close call" when that plan sits too close. On `?seed=health` under "Leave more
behind" it fired, and the Winner card printed: "A plan that converts nothing comes out close to this one here, so
whether to convert at all could go either way."

b9-4's Caddie read (`89effef4`, five fresh seats at 1440×731 and on the phone) put all five seats on the same reading:
keep "Brokerage first" and just skip the conversion. The copy-law seat asked it outright: "could we spend the brokerage
account first and skip converting?" Measured on the futures the card's figures come from (seed B,
`b9-yield-tools/u4-diagnosis/channel.json`):

- The recommendation, Brokerage first converting $15,335 a year (`taxable-first:15335`): 94.52%, $2,121,854 left behind.
- The plan the grade read, A little from each with no conversion (`proportional:0`): 94.25%, $2,026,364.
- The plan the seats imagined, Brokerage first with no conversion (`conventional:taxable-first:0`): 93.40%, $1,989,285.
- The plan today: 93.87%, $1,979,604.

The plan the seats took away keeps about $9,700 of the recommendation's roughly $142,000 edge over the plan today
(about 7%), and its odds that the money lasts trail even the plan today's. The line was green in its tests and passed
the copy guard's hedge law. On `?seed=order` the same line was true: there the plan the grade read was the runner-up,
the recommended order itself with no conversion.

## Root Cause

The engine chose the comparator as a member of a class: the best-ranked scored plan that converts nothing
(`bestNoConversionIndex` in `src/engine/solver/select.ts`). The payload said only that the check fired, so the copy
could only describe the class ("a plan that converts nothing"). A reader does not leave that blank. He fills it with
the nearest plan: the one on screen with only the named lever changed.

That twin is the comparator only when the levers are independent. The search picks the withdrawal order and the
conversion as a pair, and what the conversion is worth depends on the order: on the same futures, dropping the $15,335
conversion costs Brokerage first about $132,600 of the money left behind ($2,121,854 to $1,989,285), and costs A little
from each about $10,200 ($2,036,521 to $2,026,364). So "this plan minus its conversion" was a different plan from the
one the engine compared against, with lower odds than the plan today. On `order` the two coincide, so a check run only
there would have found the line true.

## Fix

`a5f15bac` (council `wf_be96737b-9a7`, 7/10):

- `SolveRecommendation.noConversionComparator` (`src/engine/solver/solve.ts`) carries the plan the grade read: its id,
  its order, whether it is the plan today, whether it ranks above the plan today, and `winnerTwin`, where the reader's
  likely misreading (the recommended order with no conversion) stands: it IS the comparator, it ranked below it, or it
  was never scored. It is read off the shipped ranking, never saved. `health`, `healthnc` and `order` re-solved byte
  for byte with only that key added, and the solver version did not move.
- `NO_CONVERSION_HINGE` in `src/ui/recommendationView.ts` is an exhaustive Record of seven lines, one per case, falling
  back to the generic hinge where no plan can be named. `health` now reads: "Our projections can overstate what
  converting gains, and that could explain the gap to a plan that uses the “A little from each” order and converts
  nothing, so whether to convert at all could go either way. Keeping “Brokerage first” but dropping its conversion is
  a different plan, and it ranked below the “A little from each” plan."
- The second sentence names the misreading itself and says it is a different plan. No line quotes a figure (a
  converting-versus-not dollar gap is ungraded and leans toward converting), and none ranks the twin against the plan
  today (it trails only on the odds, which nothing grades, and leaves about $9,700 more).
- `e2e/chart-text-rv.spec.ts` gained a `?seed=health` arm that pins that branch word for word and the card inside the
  first frame. A three-seat Caddie re-read found the misreading blocked: "I would not keep 'Brokerage first' and just
  skip converting."

## Key Insight

**A comparison sentence that names no comparator does not stay vague: the reader supplies one, and he supplies the
plan on screen minus the one lever the sentence mentions.** Before a line says "a plan that does X comes out close",
ask which plan the engine actually compared against, and whether it is that twin.

- **When a search picked the levers together, the twin is a different plan**, and nothing on screen says how it does.
  It can measure worse than the plan the household has today, so the vague sentence can invite a move that loses
  ground.
- **When the engine picks the comparator (the best of a class), carry its identity in the payload and name it from
  there.** Copy that describes the class cannot say which member was read.
- **If the reader's likely twin is not the comparator, say so in words**, and put where the twin stands in the payload
  too, so the copy can say it without guessing.
- **Witness the line on a seed where the comparator and the twin differ.** A seed where they coincide makes the vague
  line true and hides the defect.

## Also Applies To

- [[163]]: its 2026-12-03 extension is the other half of this card. The seats' own arithmetic on it ("most of the edge
  holds without converting") was a guess: measured on the same seed B futures, the share the conversion-free twin keeps
  depends on the order kept (about 77%, 33%, or the winner's own twin's 7%, about $9,700), so no single order-versus-
  conversion split may be printed. This insight teaches naming the comparator; that one teaches never printing a split.
- [[196]]: its 2026-12-03 extension is how this line was captured at all. The walk harness's `SOLVE_GOAL` walked
  `health` at "Pay less tax", where the hinge never fires; `2d2d06cc` set it to "Leave more behind" before walk 1, and
  that walk is the one whose five seats misread the line.
- [[069]]: an undefined referent is a comprehension hole. Here the referent was not left blank; every reader filled it
  the same wrong way.
- [[095]]: a "what this hinges on" note must read the shipped decision path. This is the copy half: it must also name
  what that path read.
- [[147]]: the seven lines live in an exhaustive Record, so a new case fails `tsc` until it has words.
- The register's *The well-funded leave-more hold…* entry: a dollar-axis demotion, if calibrated, tests the same
  comparator, and its hinge owes the same naming.
- Any line that compares the shown plan with an unnamed alternative: a what-if "close to your plan", a stress bar, a
  claim-age comparison on Social Security. Name the other plan, or the reader picks it.

## Extended (2026-12-15, gap 9's U7, `d254cd44c`): a sentence written for one half is false on the other when it names the page's own title

The rule's caption said "lower than your plan reads without it" on every side. On a what-if half it meant that
what-if as entered, but "Your plan" is the other half's title, printed beside it with its own count. The builder's
tests and its browser look both missed it, because every one of them looked at a plan beside itself. A blind reviewer
told to trace each sentence's referent per side, with a pair whose two sides differ, found it. Each side is now named
("your plan" on the plan's reading, "this what-if" elsewhere), with a test whose two sides read differently.

What it adds: a word that names a title on the page is read against that title, on every side; test a two-sided
sentence on a pair whose sides differ.
