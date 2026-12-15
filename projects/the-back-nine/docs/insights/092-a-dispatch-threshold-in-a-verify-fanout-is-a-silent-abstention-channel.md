---
title: A dispatch threshold in a verify fan-out is a SILENT abstention channel — findings it drops never reach any bin, and the aggregate looks complete
date: 2026-07-18
phase: Act 4 · the U14 ultramode-review fold
modules: [process — multi-agent review workflows]
tags: [workflow, verify, abstain, threshold, insight-019, insight-084, review-fold, ultramode-review, advisory, overflow, residuals, merge, fix-list, findings-cap, lens-cap, every-lens-capped, bounded-review, overflow-titles, verify-first-then-fix, clerk-table, chair-merge, row-id-diff, dropped-in-routing, B-H3]
---

## Problem

The U14 ultramode review's verify stage dispatched 2 refuters per finding — but only for
findings with `confidence >= 50` (a script-level filter meant to save refuter budget on the
finder's own low-confidence hunches). Three confidence-25 findings were never verified at
all: no vote, no crash, no named residue. The journal's aggregate looked complete — 25
findings, 40 votes, the counts reconciled — and the session that read only the named-so-far
summary would have folded the review "whole" while silently skipping three findings. When
fresh refuters finally ran them, TWO of the three were confirmed real and folded (the ACA
freshness window missing from the ε-guard list; `mean()`'s NaN blindness against its own
"refuse, never NaN" comment).

## Root Cause

Insight 019 taught that a CRASHED verifier must read as ABSTAIN, not refutation — but the
fix there watched the *failure* side-channel. A dispatch-time threshold is a third channel:
the finding never enters the verify stage, so it produces neither a vote NOR a failure.
Nothing downstream distinguishes "verified and clean" from "never sent." The filter's
intent (don't waste refuters on weak hunches) conflated *priority* with *disposition* —
a low-confidence finding is a cheaper-to-verify claim, not a false one. Finder confidence
is the FINDER's self-report; two of the three sub-threshold findings were real.

## Fix

The fold read the journal WHOLE (every finder result, not just the vote list), diffed the
findings-set against the votes-set, and dispatched fresh refuters for the intersection gap —
alongside the 4 crashed-abstention re-runs the TODO already named. Future review scripts:
a dispatch filter must route sub-threshold findings to a NAMED `unverified[]` bin in the
returned result (so the coordinator sees the drop), or verify everything with cheaper
effort instead of not at all.

## Key Insight

**Every path a finding can take through a verify pipeline must terminate in a named bin —
confirmed, refuted, abstained, or unverified — and the aggregate must carry all four.**
Crashes (019), truncation deaths (084), and dispatch thresholds are three shapes of the
same failure: work that silently never happened, indistinguishable in the output from work
that happened and found nothing. The audit move is always the same set-diff: enumerate what
ENTERED the stage, enumerate what EXITED with a verdict, and explain every member of the
difference by name.

## Also Applies To

- Any sampled/quota'd verification (e.g. "verify the top-N findings") — the untouched tail
  needs a named bin.
- CI matrices that skip legs on a condition — a skipped leg reported as absent reads as
  green.
- The Caddie's reader panels: a lens dropped for budget must be listed as not-run on the
  card, never omitted.

## Extended (2026-10-31) — the same set-diff at the MERGE: every bucket of a review result is findings

The silent channel can open one stage later, where the coordinator merges a finished review into a fix list. b9-3
merged the Phase B review from `confirmed` and the overflow; the held-back sentence (confidence 100, rosy words, a
repro) sat in the `advisory` bucket and fell out — b9-4 found it. The pay check's whole-file review (b9-9) merged
every bucket: its 37 overflow titles and 51 residual risks yielded about a dozen more pinned engine mutant survivors
(two of them rosy — $7,700 on one household, and $834 a year), a producer bug (L-D1: a short year whose named events could
not have made it short carried no reason for the shortfall) and several false comments; of the three items sent to
refuters, two were dropped. A bucket name is a severity GUESS made by the reviewer, never a disposition.

**Rule:** merge EVERY bucket a review returns — confirmed, hand-verify, advisory, overflow, residual — then rule each
item by name; verify overflow the way findings are verified. The entered-minus-exited set-diff above runs at the
merge too.

## Extended (2026-11-24, Act 6's milestone 1 review, b9-7): when every lens hits its findings cap, the review was bounded, not done

A per-lens findings cap is a fourth silent channel, one stage earlier than the dispatch threshold: a finding past the
cap never becomes a finding at all, only an overflow title. In milestone 1's whole-file review (`wf_cc34572c-165`) all
11 round-1 lenses hit their 4-finding cap. The fix builders checked about 40 unverified overflow titles against the
source and found most of them real, among them "Try it in the plan" putting Recommended on both halves, a drag losing
its pointer capture, and the lost survivor step-down's sibling paths; each round-1 fix commit (`fd1602be`, `e65d659f`,
`84b2611f`, `7961d013`) lists its "verified overflow, fixed" items.

A lens that stops at its cap tells you its cap, not how many defects it saw. When every lens hits the cap, read the
review as cut short: hand the overflow to the fix builders with "verify first, then fix", or size the cap and the
number of lenses to the scope before the run.

## Extended (2026-12-15, gap 9's U10 reads, b9-101 to b9-103): the set-diff runs between the clerks' tables and the chair's merged list too

U10's second read was chaired through clerk tables (insight 157's 2026-12-15 extension). Table B held a HIGH, HOLDS
row, B-H3 ("room to spend more than $5,470 a month" quoting the first year's total on a budget whose line ends), with
its prescription written. The chair's merged list had no row for it, the register no entry, and fix round 2 was built,
documented and fact-checked without it. The third read's clerk found it only because a refuter re-filed the defect and
the clerk grepped both reads; checking tables B and C row by row then found two more rows with no call
(`b9-103-u10-small-read\chair-table-probability.txt`). Round 3 built it as P-H2.

What it adds: a clerk table is a stage, and the chair's merged list is its exit. Before any builder starts, diff the
tables' row ids against the merged list mechanically, and fail on any row with no call (built, filed, killed or left,
each by name).
