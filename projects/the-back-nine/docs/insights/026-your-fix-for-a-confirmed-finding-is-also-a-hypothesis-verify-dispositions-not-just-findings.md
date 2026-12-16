---
title: Your FIX for a confirmed finding is also a hypothesis — adversarial verification must target the synthesizer's dispositions, not just the reviewers' findings
date: 2026-06-10
phase: P1 (C3 — the date-search boundary review)
modules: [engine/simulate, engine/dateSearch, workflow/review-cadence]
tags: [review-cadence, adversarial-verify, dispositions, fix-direction, over-rejection, insight-005, expected-text-update, predict-the-words, keep-stamp, laundering-path, plan-check, blind-readers, readers-after-fixes, invented-floor, shared-fault, split-on-the-fix, plan-step, bandPercentile]
---

## Problem

After the 12-lens C3 review, the main loop synthesized dispositions for every finding
— including a P1 fix instrument and a decideTrack guard design — with careful inline
reasoning and a Sequential-Thinking lock. The 9-agent verification stage then
**overturned both**: not the findings (which were real), but the main loop's own
chosen fixes.

## Root Cause

Insight 005 established "a review finding is a hypothesis" — but the synthesizer's
*response* to a confirmed finding carries the same epistemic status and gets none of
the same scrutiny by default. Two concrete failures: (1) the P1 blanket-reject of
zero-income still-working people rested on "no honest override value exists" — false
against source (the override figure is entered working-year **MAGI**, not
salary-derived; `model.ts` blesses `earnedIncomeReal: 0` as a first-class state), and
under the sweep's all-or-nothing policy the blanket reject would have input-failed
the product's own work-optional-by-choice demographic. (2) The decideTrack
strictly-increasing guard ("keep U9 latitude") would have **legitimized** gapped
curves — exactly the unevaluated-dip false-early crown the rule exists to prevent;
the honest v1 guard is `offsetYears === index`. Both errors were reasoned, plausible,
and wrong in ways only a source-tracing adversary caught.

## Fix

The verification stage's prompts now state the proposed disposition explicitly and
instruct refuters to attack **it** (over-rejection, contract contradiction, shipped-
test breakage, residual completeness) — not merely re-confirm the finding. R2's
"adjusted" verdict (right direction, wrong instrument) and V5's guard reversal were
the direct product of disposition-targeted prompts.

## Key Insight

**Feed the verifiers your fix, not just the finding — and let them attack the fix.**
A verify stage that only re-confirms findings rubber-stamps the synthesizer's
response to them. The two highest-value verdicts of this review were "the finding is
real AND your fix is wrong" — a verdict class that cannot exist unless the
disposition is in the prompt. Corollary: "verdict: adjusted" must be a first-class
outcome beside confirmed/refuted/abstain, or instrument-level corrections get
shoehorned into one of the wrong buckets.

## Also Applies To

- The /ultramode-code-review skill's verify stage (encode disposition-targeting).
- Any "decide-then-execute" fork where the main loop picks among reviewer-proposed
  fixes — the pick itself is the highest-leverage thing to refute.
- Plan-amendment dispositions (document vs fix vs reject) after doc reviews.

## Extended (2026-11-23): an expected-text update after a behavior change is a fix, so predict its words first

When a behavior change forces a test's expected words to change, the new expected text is a disposition too, and
"just update the expected text" is where a defect hides. In build 2's U13 (b9-3), the re-entry gate's Keep arm had to
change its row. The words were predicted before the run: "the figure you kept". Had the run printed "your own figure",
that would have meant typing a figure and then pressing Keep strips the keep stamp. A stale kept figure would then come
back as a typed one, fresh forever, and the stale check would never fire again. The prediction made that a red
instead of a quiet re-pin.

The lesson: before running a test whose expected text a change forces to move, write down every word the new run
should print, and say what each different word would mean. Read the run against the prediction. A mismatch is a
finding, not a fixture to update.

## Extended (2026-12-16, the plan for the year after a run-out, b9-108, `1d0d499de` then `5ceced5da`): a fix made while judging a review is new text nobody has reviewed, and readers who agree on a fault can split on its fix

The plan's check returned 21 findings, and the pilot judged each and wrote the fixes. Three blind readers then read the
fixed plan whole. Two of their faults were in the pilot's own fixes:

- **A floor nobody asked for.** "A base prints only where its futures are at least 1 in 100 of those read" had no incident
  behind it and cut content (the owner reader). It was removed.
- **A fact from the wrong function.** "`median([])` returns 0" is true of `src/engine/median.ts`. The median this code is
  handed is `bandPercentile`, which gives NaN on an empty list (the rules reader).

The readers also agreed on faults and split on fixes. Builder and rules both found the proof runs for U3 and U4 had no
method. The owner found U3's was a repeat, so the pilot dropped it and gave U4's a method. Owner and rules both found the
plan's own year views split off into another plan. They wanted each reader's window decided now. The pilot took the
request's own option, a later phase of the same plan, with a reason no reader gave: Phase A moves the files Phase B would
cite.

What it adds: run the last independent read after the fixes, never before them, and give a fix you invented the scrutiny
you gave the finding. When two readers name the same fault, check the fault against the code, then choose the fix from
the request's own options. Agreement is evidence for the fault only.
