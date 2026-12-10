---
title: A sizable build goes to a fresh builder's window; the orchestrator's window is for the unanchored review, the gates and the commit
date: 2026-11-23
phase: Build 2's walk-9 spec (b9-2, 2026-11-20) and the workbench's U7 review fixes (b9-1, 2026-11-23)
modules: [docs/plans/, src/ui/workbench/]
tags: [context-window, builder-agent, orchestrator, delegation, review-fixes, verify-dont-trust, window-budget, handoff, parallel-forks, file-ownership, fork-brief, caddie, panel, chair, split-by-kind, triage, fix-round, holds-rule, hard-flag, own-unit, register, pre-existing, session-budget, probe-files, git-status, refuter, engine-unit, line-by-line, identity-run, truncated-report, idle-notice]
---

## Problem

The walk-9 spec's U2 (34 files, a 3,069-line test file of hand-typed pins) would have crossed b9-2's wrap line
mid-build had the orchestrating session built it itself. On 2026-11-23, U7's whole-file review returned 21 findings
coupled across the same few files with the orchestrator's window at 45%, and the gates, the docs and the close still
owed.

## Root Cause

An orchestrating session spends its window on everything around a build: briefs, reviews, gate runs, doc updates, the
close. A big build done inline consumes the room those steps need, and a build cut off at the wrap line hands the next
session half a unit.

## Fix

One builder agent at xhigh, its brief carrying every decision the orchestrator had already settled (the files, the
rules, a hard width budget, what NOT to touch: no commit, no browser gates, no docs but one register entry), built
each case in its own window. The orchestrator kept the parts that need an unanchored eye: a reviewer handed the code
and the spec but never the builder's conclusions (b9-2: no blocker, 7 fixes, every chair prediction matched), and its
own re-run of every gate (b9-1: typecheck, lint, the touched tests, the build, the fit and CSP arms, plus one planted
fault in the builder's new never-run phone assertion, which turned red as it should).

## Key Insight

Split by window, not by skill. A builder spends a fresh window on the code; the orchestrator spends its own on
judgment no builder can give itself: the unanchored review, the gates run with its own hands, the docs and the commit.
A builder's "all green" is a report, never a gate result, until the orchestrator has re-run it.

## Also Applies To

- Coupled fixes across the same files: one builder, sequential, never parallel builders on one tree (they leave
  cross-file fallout each flags and neither fixes).
- Any new assertion a builder wrote but never ran: plant one fault before trusting it.

## Extended (2026-11-23): parallel builders work when each owns a file list and none runs a shared gate

The "never parallel builders on one tree" line above holds for fixes coupled across the same files. Work that splits
cleanly by file can go wide. For the typed-below rebuild's commit 3 (b9-1, `c8fd5bc8`, 45 files), the parent kept `src` and
every gate, and four forks each owned an explicit file list (the unit tests, copyGuard, the e2e specs, the docs) and
were forbidden the suite, `verify:fit` and the sweep while siblings ran. They built the tests, specs and docs in about
20 minutes without one conflict, and the parent's window held near 43% through the build. A fork inherits the whole
context, so its brief names only its files and the pilot's calls. The split is by file ownership, and the shared gates
stay with the orchestrator ([[083]]: agents in one tree couple through the tree, so a gate run by one lane reads
another lane's half-written files).

## Extended (2026-12-03): a panel that covers a whole surface hands the chair more than one session can fix, so split its findings by kind before a builder gets any of them

The yearly yield build's U6 Caddie pre-walk (b9-5) captured 17 states at both sizes, the ones behind a click included
([[196]]), and its panel (`wf_030e6e04-f69`, 135 agents) wrote 87 raw findings. A clerk merged them into 57; the
refuters left 34 standing, split 3 and killed 11 (the card: `docs/caddie/cold-read-log.md`, 2026-12-03 (b9-5)). That is
more than one session can fix, so before any split by window the chair split what survived by the kind of work each
finding needed:

- **Words and layout the change itself wrote: one builder round, the same session** (`31f20815`, 30 files). The card
  lists 28 findings fixed there, from the estimate sentence that now names the mix and rate it uses (M5, M30, M4) to
  Cash Flows' drill header (M35). The builder worked from the refuters' checked prescriptions; the pilot re-ran the
  gates and read the captures.
- **HOLDS findings that needed the engine: their own unit, with the card held at HARD-FLAG until it landed.** M1 was
  the blocker ([[068]] carries its case), and M3, M17 and M19 rode with it. That unit alone took the next two sessions:
  b9-6 measured and built it (`3ec204d1`, 69 files, an identity run of 75.5 min a side), and b9-7's re-walk found it
  priced one of the plan's four conversions (`5fc7b189`).
- **The rest: the register** (`090d1958`). Two findings the change only exposed were re-found on standing Tier 0
  entries (M2, M15; M2 also got a stopgap sentence in the builder round). Three became new entries: M38 (the
  withdrawal allocator never looks at the required withdrawal, an engine fix of its own), M37 (the phone drill cuts
  its last column mid-digit, "Not the yield's own defect") and the completeness critic's December-balance typo (a
  refusal that needs a measurement before it can be built).

Each kind needs a different tool. A builder fixes words from a checked prescription in one pass. A HOLDS finding needs
the engine to measure the figure before anyone writes a word (the Caddie skill's HOLDS rule), and its unit can outgrow
a session by itself. A defect the change did not cause belongs on a register entry that carries its own negatives. Had
M1 ridden the builder round, the 28 word fixes would have sat uncommitted for two sessions behind it.

One cost of refuters who check "through the engine": they write probe tests to run it (`temp/*.test.ts`,
`src/ui/__tests__/zz-tmp-*.test.ts`), and those land in the tree while the panel is still running. Insight 005's cure,
read-only reviewers, cannot serve a seat that has to run the engine, so sweep `git status -uall` after every panel
(`docs/landmines.md`, "Caddie walks and fleets").

What it adds: the chair's step before the split by window is a split by kind. The Key Insight's split still holds for
each pile; it just comes second. A panel that covers a whole surface hands the chair three piles, not one list: the
change's own words (a builder round now), the figures that need the engine (their own unit, the card held until it
lands), and the rest, defects the change did not cause or builds that need their own measuring (the register).

## Extended (2026-12-09, gap 4's U12, `5a78ba67`): an engine unit goes to a builder too, the orchestrator reads its engine half line by line, and a cut-off report is asked for before the review

At 45% of the window, U12 (loans in working years: the pay check's own line, the cash lines, the money picture with its
events and rows, a seed; 61 files) went to one builder (opus, xhigh). Its brief carried the plan's sections for the
unit, the previous unit's as-built shape, the presence-keyed identity rule, and the censuses a new seed must join. The
orchestrator read the engine half of the diff line by line, ran typecheck, lint, the identity run (IDENTICAL 90 of 90)
and the re-anchor with its own hands, and shipped at 55%.

What it adds:
- The split holds for engine work, with the review made heavier where calm-but-wrong lives. An identity run proves only
  that plans WITHOUT the new input did not move; whether the new line is charged right is the line-by-line read's job.
- The builder's last report arrived cut off in the idle notice. The tail of a report is where a builder lists what it
  did not run or measure, so ask for the rest by message before starting the review ([[177]]: a message wakes an idle
  seat).
