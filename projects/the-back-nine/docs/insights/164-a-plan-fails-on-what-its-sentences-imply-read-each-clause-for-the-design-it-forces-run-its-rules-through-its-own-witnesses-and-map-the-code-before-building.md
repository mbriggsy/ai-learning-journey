---
title: A checked plan still fails on what its sentences imply, not what they list — a verification clause forces a design, a rule rewrites its own witness table, a ruling's figure has no referent past year 0, a measurement can only return one answer
date: 2026-11-23
phase: Build 2, the surplus question (the working-year credit and its typed-below and survivor follow-ups, 2026-10-31 to 2026-11-16)
modules: [docs/plans/features/, src/intake/intakeMap.ts]
tags: [plan-check, plan-reading, verification-clause, witness-table, referent, grain, ruling-letter, precedence, measurement-by-construction, mappers, plan-vs-code, recursion, figure-free-twin, writer-fates, blind-readers, cross-section, number-contradiction, cost-gate, whole-plan-read, full-depth-review, adversary, KTD14, trial-cap, stop-condition, tripwire, closed-form-first, flagship-seed, by-construction, ruling-formula, missing-term, zero-volatility, steady-market, ruling-reason, feedback, no-purchase, reopen-line, stand-line, acceptance-line, mechanism-vs-acceptance, event-combination, cut-and-skip, guardrails, floor-and-ceiling, inherited-ira, ruling-witnesses, hand-run, readings, before-build, raiseWithheld, done-gate, named-item, two-texts, letter-of-the-ruling, honesty-hawk, min-m-1, replaced-sentences, one-line-many-charts, KTD16, reader-map, R23, ruleScope, from-code-list]
---

## Problem

Build 2's plans were deepened, checked as a whole and read by blind readers, and each build still found defects in
sentences the checks had passed:

- **The go-live (b9-4, `a9cacf22`):** seven mappers, each writing a PLAN-vs-CODE section, found three defects before
  any code was written. Obligation (a), added after the plan, made `buildDateInput` call the money picture, which calls
  `buildDateInput` (infinite recursion). The plan's single new module would have closed an `intakeMap` import loop no
  gate catches (the cycle pin covers `src/engine` only). And a held label-wrapped radio would store a figure the
  household never saw (insight 149's forwarded click).
- **U3:** "the ledger tests pass with only the allowlist edit" forced the ledger to RE-EXPORT the bottom line, because
  its test imports it from the ledger, though the Files list said only "imports it".
- **The typed-below plan (b9-9, `afb74a83`):** its tie rule ("a tie counts as both terms") joined TM at $95,000's
  $15,985-to-$5,985 step into one range, while the plan's own witness table and its U3 test pinned three spans. Four of
  six reviewers found it. The table had been written from intuition.
- **R13 (b9-2, U5):** a kept figure goes stale "when the live quote rises above it". Above the figure, or above the
  stamp?
- **"Never above the quoted figure" (b9-6):** the ruling's words had no referent past year 0. Seven traces found six
  open calls.
- **The survivor plan's KTD4 (b9-3):** the council ruled the figure as each charge snapped to the cent and then rounded
  up. The adversary showed that rule printing a dollar under the cent-grain draw difference, so the plan rounds the raw
  difference up instead. Left unnamed, the plan's own "the council wins on a conflict" would have sent the builder back
  to the rosy formula (the rules reader caught it).
- **The rider plan's near-line step (`wf_0b7520f9-7cd`):** it built a household on either side of a Medicare surcharge
  line and let the finding decide whether the words name the surcharge. The outcome was fixed by construction (or
  vacuous, had the bill landed past the window). All three blind readers caught it.

## Root Cause

Plan checks read a plan for what it lists (units, files, rulings, tests) and for whether it hangs together. These
defects sat in what its sentences make true when applied. A verification clause fixes an export. A rule run on a table
row produces a different row. A noun ("it", "the quoted figure") has a referent in one year or on one grain only. A
ruling's letter, applied, breaks the ruling's own bar. A measurement whose household is built from the mechanism can
return only one answer. And the plan describes the code as the planner believed it to be: a later obligation, the
import graph and a held control are things the plan never runs.

## Fix

- **Map the code before building a multi-unit commit**, each mapper with a PLAN-vs-CODE section. The recursion's cure
  came from that map: a carriage gate that reads a producer's output reads it from a figure-free twin of the input
  (`buildDateInputBeforeLeftOver` in `src/intake/intakeMap.ts`). The twin is honest because year 0's cash never reads
  the year-end credit.
- **Read every verification clause for the design it forces** before choosing one (U3's re-export).
- **Run each rule through each witness by hand at the check**, cell by cell.
- **Settle an open referent by the writer fates first.** Keyed to the stamp, a quote between the two figures stales an
  answer whose own door still shows, and whose Keep (which carries the stamp) can never cure it: a stuck state. So R13
  means the kept figure, decided before any council was needed, and the grammar agreed ("it" is the kept figure).
- **Where a ruling leaves its own figure undefined, trace "what is the referent, on which grain"** and take the open
  calls to a second council (`wf_1b5d9962-73c`), never a planner's pick. Its red team broke two claims every seat held:
  "min(live, stored) is rosy-proof" (both figures sit on the same W) and "cap (a) only errs gloomy" (survivor W_t and K5
  sit below the cap).
- **Name a departure from a ruling's letter where the precedence line can see it** (KTD4).
- **When a mechanism guarantees that some household reaches a case**, settle the call from the mechanism and D7, and
  keep the measurement for the case's size (the rider's U1: $1,665 to $1,791 a year).

## Key Insight

A plan is checked on what it says and fails on what its sentences imply. At the check, ask of every clause: what design
does this verification sentence force? What row does this rule produce on each witness? What does this noun refer to in
every year, and on which grain? What does this ruling's letter print when applied? Could this measurement have come out
any other way? Then map the code before building, because the plan describes the code as the planner believed it.

## Also Applies To

- Every "should pass with only X" verification sentence, every tie or boundary rule written beside a witness table,
  every ruling paraphrased into a KTD.
- Council verdicts folded into a plan: a ruled figure needs its referent and its grain named.
- Siblings: [[025]] (a plan's test scenario is a hypothesis), [[041]] (a plan's mechanical step is a hypothesis),
  [[105]] (a filed prescription does not inherit its diagnosis's trust), [[098]] (a ratified mechanism is still a
  premise).

## Extended (2026-12-07): two numbers in different sections are a contradiction only a whole-plan read sets side by side

Gap 6's plan (b9-11) passed a full-depth document review with an adversary while its cost gate could not be met by its
own search: KTD14 capped a line year at 4 trials, while the System-Wide Impact section estimated about 20 and KTD4's
bisection needs about 17. All three blind readers found it and graded it as blocking. Each number read fine in its own
section, and each review lens read its own slice. KTD14 now records the trials and gates on the project's existing
limits (insight 033's 2026-12-07 extension), and the cost line reads "about 17 where it falls back to bisection".

## Extended (2026-12-11, gap 9's plan, b9-74): a stop condition is a prediction about the measurement, so work it on the flagship seed before it lands

Gap 9's check (`230ceb3d4`) had an adversary ask for tripwires on plan events firing the rule, and the pilot wrote
three into stop condition 3: a flipped reading lowers the printed count; more than 1 future in 10 crosses a rail for a
cause that is not the markets; the steady future alone reaches Floor and Ceiling's lower bound. All three blind readers
then showed, by arithmetic on `retired`, that the condition would halt the build at its first unit (`2f282abe8`). Both
people retire before they claim Social Security at 67, so Guardrails raises about four times running when the claims
start, in nearly every future; and Floor and Ceiling reaches its lower bound in any plan that draws savings down. Two
tripwires fired by construction on behaviour the plan's own fixtures pinned as intended, and the third would have sent
council-ruled readings back to the council. The check's reviewers had read the condition's earlier wording, and none
ran the numbers. The fix: the stop is only a flip of one of the pilot's own readings that changes the "of 10" count,
and the rails' question became one planned council, framed in the plan's Open Questions with a recommended answer.

What it adds: the Key Insight's "could this measurement have come out any other way?" applies to a stop condition
before it is written, and most of all to a guard added during a check, which no one re-reads at the depth of the
original plan. Work each tripwire's closed form on the flagship seed (who claims when, what the plan draws), and set it
beside the plan's own fixtures: a tripwire that fires on behaviour a fixture pins as intended is a contradiction, not a
guard.

## Extended (2026-12-11, gap 9's rails, U2 to the second ruling's build, b9-76 to b9-78): a ruling's formula, its reason and its mechanism each broke on a case the ruling never ran

Gap 9's two rails rulings were followed to the letter by the council's seats, the plan, the builders and their planted
faults. Each part of a ruling then broke on a household its worked examples did not hold:

- **The formula left out a term its own definition names** (`wf_f98b61fa-4b1`, found in U2's review, fixed in
  `7de7d0a1b`). The council defined the steady-market savings as "what this future would hold" and wrote
  `Smid ← (Smid − D) × G + C`. An inherited IRA leaving the run comes out of the rule's own savings and is in neither
  `D` nor `C`, so on a steady market Floor and Ceiling read 1, 1, 0.85, 0.85, … and sat ten years at its lower bound:
  the exact harm the ruling forbids. The unanchored reviewer set both markets' spread to 0 on the `inherited` seed and
  read the ratio by year; that probe is now a test in `src/engine/__tests__/spendingRulePass.test.ts`.
- **The reason was a claim about feedback that fails where the lever has no purchase** (measured in `c1e086fcb`,
  reopened and ruled again in `wf_0d0cd43e-d31`). The ruling centred each rule on the entered dollars because "a cut
  brings the rate back between the rails". Where income covers living spending, the draw is only premiums and tax, a
  cut lowers nothing, and it fires again every year (the record's worked future: a cut each year from year 2 to 5, living
  spending down to 64% of the plan). The restart at the first death, which scales by a ratio of two draws, then fell to
  0.04. The ruling's own numeric reopen line (cuts with savings at or above the steady path, over 1 in 100 futures in any
  year) tripped on the first measurement at 2.45% on `surpluswidestrelief`.
- **The mechanism and the acceptance line disagreed on a combination the worked cases never held** (the second
  ruling's Q1, built in `03967452b`). The ruling gave both a mechanism ("let m be `state.m` after step 1's held reset,
  before the rails and before the skip", one gate test) and a stand line ("zero landed cuts and zero landed skips in a
  covered landing year … any count here is a build defect to fix"). The build followed the mechanism, and hand fixtures
  from the ruling's cases A, B and C passed with every planted fault red. The reviewer ran the real engine on `surplus`
  at 1,000 futures: when a cut and a skip are due in one year, either alone can bring next year's living draw to
  nothing, and the one test took both, so one bought $0 (a cut in 7 futures, a skip in 47); and a skip after a raise was
  held back though it would have lowered a draw (10). Each worked case had one event in the year, so no fixture built
  from them could reach two. As built, each event is tested with the other in place (the smaller alone, else the larger
  alone, else both), the landing year is read at the multiplier a raise this year leaves, and the departure is named in
  the decision record's header and the plan's R5n.

What it adds: a ruling has three parts, and each is run before the build on the case most likely to break it. Run the
formula through every plan event the app models at zero volatility (any move on a steady market is a plan event firing
the rule). Run the reason on a household where the quantity it controls cannot move. Run the acceptance line over every
combination of the mechanism's events, one at a time and together; where the letter of the mechanism fails the
acceptance line, the acceptance line wins and the departure is written where the next reader sees it. And keep
measurable reopen lines in every ruling: here they, not the reviewers, caught the second break.

**What it adds:** a cap asserted in one section and an estimate of the same quantity in another are a contradiction no
section-by-section check can see. At a plan check, list every number that bounds one quantity (a cap, an estimate, an
algorithm's worst case) and read them together. Blind readers who read the whole plan find this; lenses that each read
one part do not.

## Extended (2026-12-15, gap 9's final form, `ffdb84825`): running a ruling's own witnesses by hand before the build finds what its text does not decide

The fourth rails ruling named nine witnesses to run before planting. Worked by hand through the chair's seven steps,
they forced seven readings before a line of the final form existed (`docs/decisions/spending-rule-council-fourth.md`,
the builder's witnesses section): a raise that moves no dollar needed a flag of its own (`raiseWithheld`), a rule-track
row cannot keep two rails once the test is not a rate, a future's last year has no landing year to read, and the level
centre is read by nothing and goes. Each would otherwise have been decided mid-build, inside a diff; every reading was
marked for the ruling's verifier.

What it adds: a ruling's witnesses are the plan check made runnable. Work each through the ruling's steps by hand
before building, write down every place the text gives no single answer, and hand those readings to the verifier.

## Extended (2026-12-15, gap 9's done-gate, b9-86, council `wf_82244ca7-bba`, `a3f254c3e`): a done-gate's named item is never read as empty

The pilot's lead reading closed the done-gate's last branch as "a stated fact, passed": the restart's scale is a term
of the test, and the same ruling states it. The red team broke it on the ruling's own text: the chair wrote the scale
and the defect list in one ruling, "a term of the test" would also excuse the hold write the same list names, and the
one future was an untaken cut, outside the design branch's "takes". The council ruled, 7 of 10, a defect by the letter
with no lawful fix, closed in the form the ruling gave a failed H1p (the build stands, the plan's sentence states it,
the register carries it), never "passed"; the Honesty Hawk's veto fired twice and was honoured (`docs/council-log.md`,
2026-12-11). The same council found a fixture gap: every restart fixture had the multiplier under 1, so a quiet
`min(m, 1)` would have passed. A fixture now pins it above 1.

What it adds: where two texts of a ruling part, the line that names the thing wins and the departure is written down.
A done-gate item that names something is read as naming it.

## Extended (2026-12-15, gap 9's U7 and U9, `c8bc3b312` and `386cde6b6`): a sentence that replaces several is checked against each one it replaces, and "every reader of a run" comes from the code

- **One line, several charts.** KTD16 put one line in place of every "same" sentence on the comparing tabs,
  `cmpAtRetirementSame` by name ("These charts draw both with spending as entered, so no difference shows here."). On the
  chart of what each side holds as retirement begins that reason is false: a spending rule does nothing before the first
  year no one works, so the bars match with the rule too, and the sentence the plan retired ("nothing that differs
  between them moves money before then", `src/ui/copy.ts`) was true. One blind review found it; that chart now gets the
  rule's own reason with its figure (`c8bc3b312`).
- **The reader list.** R23 named 12 surfaces that must say they stay on spending as entered. A read-only map of the code
  by one helper, written before the brief (`b9-98-u9\readers.md`, outside the repo), found 25: 13 the plan's list
  missed (Snapshot's other run readers, more Tax Strategies tabs, Blueprint's Goals, the CSV, and the pinned lead that
  the announcer, Cash Flows' intro and the failure page read). The cure for the count was structure: every host's line
  from one module (`src/ui/ruleScope.ts`) and the lead's clause at its one composer (`386cde6b6`).

What it adds: for a sentence that replaces several, ask of each replaced sentence whether it was false, and whether the
new reason holds on its chart. For a requirement over "every reader", take the list from a map of the code made before
the brief, never from the plan.
