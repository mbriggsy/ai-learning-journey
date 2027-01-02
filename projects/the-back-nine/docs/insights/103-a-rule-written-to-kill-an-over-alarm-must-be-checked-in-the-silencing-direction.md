---
title: A rule written to kill an over-alarm must be checked in the silencing direction — and a marker's relevance is its referent's, never its own
date: 2026-07-25
phase: Act-4 · U17 S4 (the exposure-gated action-warning register)
modules: [src/store/staleness.ts, src/ui/stalenessExposure.ts, src/intake/intakeMap.ts]
tags: [alarm-when-fine, silent-stale, exposure-gate, vintage-stamp, producers-output, calm-but-wrong, pilot-ruling, new-control, both-directions, keep-door, harmless-misread, refuter, literal-act, retype, scope-clause, rosy-over-confusing, park-the-words, borrowed-threshold, sibling-gate, median-turns-at-half, run-out-futures, silencing-a-true-sentence, hedge-alone, due-not-landed, first-year-cut, cant-repair, steady-market, backed-out, true-warning-dropped, typed-settings, typed-start, reachable-states, unshipped-state, edge-rates, probe-coverage, return-condition, no-date, later-date, count-the-silences, sort-by-harm, rounding-agreement, finer-count, agreesWithCount, per-100, withheld-figure]
---

## Problem

S4 existed to kill an alarm-when-fine: an all-65+ household prices zero ACA (it takes `buildOverlay`'s
Medicare-only branch, ships no `enrolledPremium`, and can never open the engine's ACA gate) yet was
told *"Health-coverage rules have been updated since your save"* whenever the `acaStatus` stamp moved.
The fix was a per-clock exposure gate.

To decide which clocks could be gated, the pilot ruled: **"a clock may name itself only if its exposure
predicate is a producer's-output read you have PROVEN in source; where the stamp field has no
run-layer reader, aggregate it under a nameless sentence."** The build applied it faithfully. Two
vintage markers — `coverageYear` and `irmaaTopTierFrozenThrough` — have no engine reader, so both were
bucketed to the aggregate, which by design counts toward `anyStale` but **never `rulesMoved`**.

A verifier produced the counter-example from the repo's own tripwire. `irmaaTopTierReindex.tripwire.test.ts`
prescribes that the 2028 re-index *"bump the `irmaa` constant + its constants.shape pins, then move
`topTierFrozenThrough` forward"* — the priced table and its marker move **together, by construction**.
Under the new rule a returning vault would then read `rulesMoved: false`, the hero echo dark, and
`savedRecommendation`'s conjunct 3 `current: true` — re-presenting a ranking priced against superseded
IRMAA brackets as current advice. **A silent stale, built while fixing an over-alarm.**

## Root Cause

Two failures, one of them structural and one of them a habit.

**The rule measured the wrong object.** A vintage marker's entire job is to *date a table*; asking
whether the marker itself is read is a category error, like asking whether a library index card is
load-bearing. The tell was available and unexamined: `taxVintageDetail.taxYear` has no engine reader
either, and nobody would have argued `taxMoved` should go nameless. **A rule that the existing code
already violates in a case everyone accepts is not a rule yet.**

**The rule was only stress-tested in the direction of the bug being fixed.** The whole stage was framed
as "stop over-claiming," so every review question asked *"can this still fire when it shouldn't?"* and
none asked *"can this now fail to fire when it should?"* Under that framing "aggregate it" reads as the
cautious choice — it sounds like restraint. It is not: for a clock that feeds a re-presentation gate,
declining to name is declining to warn.

## Fix

(`0c2fe6cb`) The heuristic was withdrawn and replaced:

> A clock NAMES itself iff the household's run consumed the **TABLE THE STAMP DATES**, decided by a
> producer's-output read. Whether the stamp FIELD has an engine reader is irrelevant.
> AGGREGATE only where exposure is genuinely UNDECIDABLE — no producer read can attribute it.

That collapsed the aggregate to one structural member (the ticker-blend snapshot, whose MAX-across-all-rows
stamp genuinely cannot be attributed to a household). The header carries the withdrawn heuristic, the
tripwire counter-example, and a **boundary clause** that keeps the corrected rule from sliding the other
way: exposure answers *"did this run READ that table?"*, never *"did that table CHANGE their number?"* —
the second needs a re-simulation, which is the work the module exists to avoid. That clause is why
`irmaa-freeze` correctly names itself even for a household below the first tier.

The same review pass found three more clocks failing in the *silencing*-adjacent direction once the
question was finally asked in both directions (tax naming itself for an overlay-less household,
contributions for a household with empty streams, blend for a manual-blend portfolio).

## Key Insight

**When you write a rule to suppress false positives, immediately construct its worst false NEGATIVE and
decide whether you can live with it.** The suppression direction always feels like rigor, which is
exactly why it escapes review — restraint and negligence produce the same diff.

Two concrete moves that would have caught this at authoring time:

1. **Apply the candidate rule to a case already settled.** If it re-decides something the codebase
   accepts today (`taxMoved`), the rule is wrong or incomplete — before any new code is written.
2. **For a pointer, a marker, a stamp, or any indirection: gate on the REFERENT.** Its relevance is
   never its own. Asking whether the pointer is read answers a different question than the one asked.

Related: 099 (a guard on the sibling path indicts the unguarded primary — there the sibling's *presence*
was the evidence; here an accepted sibling's *treatment* was), 101 (a warning must describe its
predicate's whole extension — S4's originating defect, and the corrected rule is that law applied per
clock), 102 (a transplanted contract carries words but not premise — the same session's other
premise-not-checked failure, one layer down in the schema), 088 (read the producer of the run the
surface describes — the law S4's gates are built on, and which the pilot over-applied once by
forgetting the unlock gate has no crowned run to describe).

## Extended (2026-10-30, the Phase B Caddie re-walk) — a fix that adds a CONTROL has its own rosy direction

b9-5's Keep door closed one rosy path (the easy Yes cut W when spending fell) and, read cold as the stale note's only
visible action, opened its mirror: a one-tap keep BELOW today's spending where spending rose. The gate that cured it
(the door shows only at or above the quote) came from the second panel's first-look seat, not the chair. A control is
a rule a reader applies: re-read every new control in BOTH directions of the quantity it moves, the same way this
insight checks a suppression rule in its silencing direction.

## Extended (2026-11-23): a "harmless" rating and a scope clause each have a rosy direction too

Two copy cases where the cure for one problem was judged only in its own direction:

- **A refuter's "it's the household's own number (D7)" can hide the rosy path (b9-5, 2026-11-09).** N3's refuter
  rated typing $84,000 by hand into W as harmless: the household gave the number, so the tool uses it. The council's
  red team traced what that retype does in the code: it clears the stale line for good and credits the whole
  $16,985 (filed Tier 0, the register's retype entry). "Harmless" is a claim in the silencing direction. Before
  rating a misread harmless, trace what the reader's literal act does in the code.
- **A scope clause added to cure one misread can mint a rosier one (b9-10, 2026-09-27).** "On your drug plan" was
  added to stop one misreading of the Part D surcharge, and read as escaping the charge on a $0 plan. Allow one
  refinement, then park the words, with every draft, as the brief for whoever takes it next. Rosy outranks confusing:
  revert to the confusing-but-not-rosy wording rather than ship the rosier cure.

Both are this insight's move: when a fix quiets one reading, construct the worst reading it newly allows.

## Extended (2026-12-15, gap 9's U11 round 2, `378f44483`): a drop threshold copied from a sibling fix is a guess; find where this sentence turns false

Round 1's part C dropped the side-by-side drift sentence where 1 in 10 of the futures it read had run out. Round 2
found the same run-out futures inside Floor and Ceiling's "one of you on your own" fact, a median printed with no count
and no hedge, and both seats' first fix was the same 1-in-10 drop. Two adversaries refuted it from two sides
(`b9-105-u11\r2\engine\adversary\verdicts.txt` and `r2\probability\adversary\verdicts.txt`, outside the repo). With every
run-out ranked below every funded future, the median stays a funded future's 100% until half have run out: on
`floorceiling` with every account at 70%, 130 of 986 had run out and the share was still true; at about 64% the
run-outs cross half (495 of 986). So the drop would have silenced a sound sentence, a shipped seed's provisional reading
among them (`datefloorceiling`, 102 of 977). The other proposal, a hedge alone, needed no count but still printed
"100%" where 888 of 986 had run out (every account at 50%). The commit prints the count beside the share under half,
and no share from half on.

What it adds: the point where a gated sentence turns false is a property of its own statistic (a median turns at half,
a tenth percentile at one in ten), never of the sibling sentence the gate was copied from. Work out where this sentence
turns, then check the gate both ways: what it silences that was true, and what it still prints that is false.

## Extended (2026-12-16, b9-111's review, row H7): a warning that is wrong on some plans was dropped by a test that could not tell them from the plans where it is true

Probability says Guardrails "can't repair a plan that runs out on a steady market". On a typed 3% start that reads 1 of
10 as entered and 8 of 10 with the rule, that is false and gloomy. The fix dropped the clause wherever the typed share
brings a first-year cut. But that test reads a cut as DUE. Where the next year's income holds the cut back, nothing is
cut, the warning is true, and it would have gone too. The fix was built, then backed out before the commit. The entry
(Tier 1, *Probability says "it can't repair a plan that runs out on a steady market"…*) now names the fact it needs from
the engine: whether the steady future runs out, as entered and with the rule.

What it adds: a sentence about an outcome is silenced only by that outcome. When the page knows only a cause that usually
brings it (a cut due, a threshold passed), a too-gloomy warning stays, and the missing fact is filed as the build.

## Extended (2026-12-19): check a sentence on the households that reach its state, and typed settings reach states no shipped seed does

Two sentences about a spending style, both checked on households that could not show the fault:

- **"Your plan's odds don't get as good" (b9-116).** It and its twin, "take longer to get as good", printed where the
  style found no date, or a later one. No default setting reaches either state. 145 date searches, typed starting rates
  among them, reached them 14 times, and the sentence was false in 13: an earlier stop year did clear the line. On
  `dateborder` at a typed 6%, stopping in 2033 reads 98% with the rule, and 2036 misses. The line now names the years
  that clear and the years that don't (`docs/decisions/spending-rule-council-headline.md`).
- **"Every future has a year that spends more than your plan" (`8ce3f09ce`).** A council allowed the sentence on one
  condition: it goes back if it ever reads "every future" where the typical future spends under 100% of the plan. The
  probe ran 14 households and the condition held, so it shipped. The next review ran higher typed starts and found five
  that broke it (`budgetguardrails` at 6, 7 and 8%, `healthgap` and `borderline` at 8%). At 6% the line stood beside "the
  typical future spends 95%".

What it adds: a probe proves a sentence only for the states it reached. List the inputs that can lead to the state, run
them at the edges of what a household can type (the `~G<n>` forms, for a starting rate), and count how many runs landed
in the state before reading the result. A condition that held on runs that never came near it has not been tested.

## Extended (2027-01-02, `4b8e450ed`): count what a guard silences, and sort that list by harm

Probability's comparison adds each side's finer count ("Out of 100 futures, ..."). At first it printed only where the figure
rounded to exactly the count on its ring, so the page could never seem to disagree with itself. It read as careful. A fresh
reader ran 8,158 real pairs, and the guard had silenced 320. Where both rings print one count, 48 pairs were 9 or more points
apart, and the guard had silenced 34 of them: 64 against 54 read "Both read 6 of 10." and nothing more. The sentence had been
built for those pairs. Every figure held back was one point from agreeing, so the guard now allows one (`agreesWithCount`,
`src/ui/readingCount.ts`).

What it adds: a guard's wrong silences are not spread evenly. A rounding check fails at the edge of a step, which is where two
sides with one count stand furthest apart. 320 of 8,158 sounds small until the list is sorted by the gap it hid. Run the guard
over real cases, list what it drops, and read that list worst first before calling it safe.
