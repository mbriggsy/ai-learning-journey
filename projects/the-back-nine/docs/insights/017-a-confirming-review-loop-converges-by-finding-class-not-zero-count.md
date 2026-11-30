---
title: A confirming review-fold loop never reaches zero findings — closure is a finding-CLASS judgment, and even confirmed prescriptions need source-verification before folding
date: 2026-06-10
phase: P1 (the fuck-off-date re-plan, rounds 3–11)
modules: [docs/plans, workflow-orchestration]
tags: [doc-review, adversarial-verify, convergence, closure-criterion, prescription-verification, review-fold-loop, fix-regression, fixed-sentence, second-round, caddie-rewalk, pilot-fix, fresh-reread, hold, threshold, unquoted-quantity, corpus-rule-1, era-naked-twins, irmaa, home-sale]
---

## Problem

A planning doc needed a "fold the findings → re-review → confirm clean" loop before `ce:work`.
Confirmed-finding counts per round: 25 → 15 → 10 → 6 → 3 → 2 → 4 → 3 → 3. Three surprises:
(1) the loop never reached zero — late rounds kept confirming REAL findings; (2) the count
went UP at round 9 (2 → 4); (3) a genuine **P1** appeared at round 6 (the §7 clamp had no
death term — a surviving retiree's draws would be zeroed, flipping conservative survivor
paths maximally optimistic), four rounds after the "main" problems were folded.

## Root Cause

Two different generators are running. The five structured lenses (coherence, feasibility,
scope, product, security) check the doc against fixed frames — they CONVERGE (all were
silent by round 8–11). The adversarial lens **constructs fresh attack scenarios each round**
against the newly-folded text — it is generative, so it never converges to zero; it converges
in **finding class** (engine-contract P1s → architectural seams → owner-assignment/wording
P3s). A zero-count closure criterion therefore never fires, while a naive "two clean rounds"
criterion would have closed BEFORE the round-6 P1 existed (it attacked text the round-5 fold
had just written). Separately: even after adversarial VERIFICATION confirmed findings as
real, the **prescriptions themselves were still hypotheses** — round-3 source-verification
of 7 confirmed roots corrected 5 of them (a missing per-person-ledger credit that was itself
a P1, an unimplementable overlay throw, a wrong fix direction), and the round-2 regression
this whole loop existed to fix had been caused by folding plausible prescriptions as-is.

## Fix

Ran the loop with: (a) a source-verification pass on every prescription BEFORE folding
(one agent per finding, tracing cites against current code — adopted the corrected
prescriptions, not the originals); (b) coherent section rewrites, never line patches;
(c) closure declared when the FINDING CLASS degraded to owner-assignment/wording items
in not-yet-built units AND the generative lens raised zero or P3-only — explicitly NOT
when the count hit zero. 53 verified findings folded across 9 rounds; the residual class
was handed to implementation-time review (per-milestone code review covers it against code).

## Key Insight

A review loop with a generative adversary has no natural zero. Define closure as a
**class threshold** ("nothing engine-contract, nothing honesty-inverting, residue belongs
to a later artifact's own review"), not a count threshold — and expect non-monotone counts,
because each fold creates new text for the adversary to attack. And insight 005 one level
deeper: verification confirms a finding is REAL; it does not make its FIX correct. Folding
a confirmed finding's uncorrected prescription is how round-2's regressions happened —
verify the prescription against source as its own step, every time.

## Also Applies To

- Any iterate-until-clean cadence with an adversarial/red-team stage (code review,
  security review, spec review) — the closure criterion must be class-based.
- `/ultramode-code-review`'s verify stage: extend "verify the finding" to "verify the
  prescribed fix," especially when the fix spans interacting systems.
- A failed/empty review run (e.g. agents dying on a token limit) returns the same shape
  as a clean pass — `confirmed: []` — and must be read as FAILURE, never as clean.

## Extended (2026-10-31) — a fixed sentence is a new sentence: budget the second round

The non-monotone count reappears wherever a fix writes new text. The Phase B Caddie re-walks (b9-5) found one more
holds-type defect in each fix's neighborhood: walk 1, "keep" read as already counted; walk 2, the federal-only line
and the Keep door's mirror ([[103]]'s extension). U11's docs unit (b9-8) verified its drafts against the code (70
findings, [[042]]'s extension), and its own fix pass's new sentences then carried 11 more. Put every fixed sentence in front of fresh readers
or verifiers before clearing it, and plan the second round into the unit's budget instead of discovering it.

## Extended (2026-11-29): the pilot's own fix to a hold is new words too, and a sentence that names a threshold quotes the figure on its other side

Gap 5's U11 pre-walk (b9-3, the home sale on the screens). Finding U11-2, a hold: Health Care's step card read
"roughly ~$138,800 under it" while its own chart billed a ~$16,900 surcharge in 2032. The pilot's round-1 fix
(`aaa54140`) wrote "the plan's income in 2030 runs above that step", after a card that priced the step at ~$2,400,
then charged ~$16,900. Only the fresh re-read (a hunter and a copy-law finder on the committed tree) caught that the
fix failed the taste corpus's rule 1 (a quantity named without its dollar figure) and rule 6 (two figures under one
name that disagree read as a data bug), and it did read as a data bug. Round 2 (`0168245c`) quotes the income the bill
looks back to: "On the middle-of-the-road path, the plan expects about ~$622,500 of income in 2030. Medicare looks back
to it, so the bills in 2032 carry a surcharge of about ~$16,900 that year." (`docs/caddie/cold-read-log.md`,
2026-11-28 (b9-3)).

What it adds: the rule above holds for the pilot's own words as much as for a seat's. A fix to a hold is new words, so
a fresh seat re-reads it before the card clears. And a sentence that names a threshold ("above that step") quotes the
figure on the other side of it, here the household's income, not only the price of the step.
