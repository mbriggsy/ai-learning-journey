---
title: A sizable build goes to a fresh builder's window; the orchestrator's window is for the unanchored review, the gates and the commit
date: 2026-11-23
phase: Build 2's walk-9 spec (b9-2, 2026-11-20) and the workbench's U7 review fixes (b9-1, 2026-11-23)
modules: [docs/plans/, src/ui/workbench/]
tags: [context-window, builder-agent, orchestrator, delegation, review-fixes, verify-dont-trust, window-budget, handoff, parallel-forks, file-ownership, fork-brief, caddie, panel, chair, split-by-kind, triage, fix-round, holds-rule, hard-flag, own-unit, register, pre-existing, session-budget, probe-files, git-status, refuter, engine-unit, line-by-line, identity-run, truncated-report, idle-notice, plan-step, two-sessions, draft-handoff, unanchored-probe, real-engine-probe, zero-volatility, kind-of-year, clerk, chair-clerk, split-by-target, verified-table, panel-digest, hand-fixtures, real-engine-seat, random-settles, fix-back-to-reviewer, stay-out-of-the-tree, commit-before-builder, doc-reanchor, readings, run-once, tool-owner, double-apply, builder-brief]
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

## Extended (2026-12-11, gap 9's plan, b9-73 and b9-74): the plan step's two halves each fill a session

The split by window holds for planning too. b9-73 opened gap 9 with a `/brief`, RightCapital's own pages, a full
council and the plan skill's research, and reached the 50% no-fan-out line as the first draft was written: about 12% at
the start, 31% after the brief, the pages and the council, 41% after the plan skill's rule files and four research
gists, 50.6% after the draft (506 lines, `4189a08e0`). The deepening, the check and the three blind readers are all
fan-outs, so they moved to b9-74 with the dossiers in a record folder. b9-74 did that whole second half, every fault
fixed, from its start to about 53% (31% after the deepening was written in, 40% two-thirds through the check's fixes,
50% during the readers' fixes; `1e3ec25ed`, `230ceb3d4`, `2f282abe8`). These window figures are the sessions' own
reads, recorded in TODO's distill list.

What it adds: a plan for a new construct is two sessions of work with nothing else in them. The first settles the
construct (brief, primary source, council) and writes the draft; the second deepens, checks and reads it. Plan the
handoff between them at the draft, with the dossiers written down, rather than discovering it at 50%.

## Extended (2026-12-11, gap 9's U2, U3 and second rails ruling): the unanchored reviewer's best tool is the real engine on a case the plan never ran

Three times in one build, a reviewer given the code and the plan or ruling (never the builder's report) found what
every hand fixture and planted fault had passed, and each time by running the engine, not by reading:

- **U2 (`7de7d0a1b`):** both markets' spread set to 0 on the `inherited` seed. A ratio other than 1 on a steady market
  is a plan event firing the rule, and Floor and Ceiling sat ten years at its lower bound. The ruling's formula had no
  term for an inherited IRA leaving the run ([[164]]'s 2026-12-11 extension has the case).
- **U3 (`a8cf41c81`, `wf_598ca53d-b5b`):** three seats ran 582 rule-track runs on a steady market across 97 seed
  variants, found no code defect, and found three of the new row type's doc comments false by probing each kind of
  year ([[044]]'s 2026-12-11 extension).
- **The second rails ruling (`03967452b`):** the reviewer wrapped `rulePassSettle` in a probe and ran `surplus` at 1,000
  futures: with a cut and a skip due in one year, one of them bought $0 ([[164]]'s 2026-12-11 extension).

What it adds: give the unanchored seat the engine and a job, not only the diff. Its question is "which household or
which kind of year has this code never been run on?", and its answer is a probe run, kept as a test when it finds
something.

## Extended (2026-12-15, gap 9's U10 read, b9-99, `wf_e1406a79-cb5`): a panel bigger than the chair's window is chaired through clerks, each writing a verified table for its targets

U10's panel read 171 captured states over ten targets with 380 agents; its digest alone was about 440 KB. Four read-only
clerks each took two or three targets and one brief (`b9-99-u10\chair-clerk-brief.md`, outside the
repo): verify every surviving finding against the bundle, merge repeats, match the register and the rulings, classify
HOLDS, prescribe, and list every kill with the thin ones flagged. The four tables came to about 100 KB, which the chair
read whole.

What it did not buy: the tables were written apart, so repeats across tables are the chair's to merge, and that merge is
a stage that can drop a row (insight 092's 2026-12-15 extension: a HIGH row lost between a clerk table and the merged
list).

## Extended (2026-12-15, gap 9's final form, `20fd4370d`, and U5's three builder rounds, b9-88): hand fixtures agree with the code wherever the ruling's arithmetic is exact, so the seat on the real engine finds the defect; and the session stays out of the tree while a builder runs

- **The split (`20fd4370d`).** The pilot built the engine change. One builder re-derived the rule's fixtures by hand
  from the ruling's witnesses, told that a red from a right derivation is a finding about the engine; every test title
  at HEAD was accounted for by name, none retired, and it found nothing. One reviewer, given the ruling and the code
  and not the builder's account, wrote its own model of the chair's seven steps and ran 400,000 random settles against
  it and about 14 million real settles over 71 seeds. Hand fixtures and the reviewer's model agree with the code
  wherever the ruling's arithmetic is exact. The defect (a float product read as a draw: insight 146's 2026-12-15
  extension) lived where it is not, and only the real settles reached it. The fix went back to the same seat, which
  found the fix's own gap (the mirror). The 21 planted faults ran after both seats were off the engine file.
- **The tree (b9-88; `docs/landmines.md`, the b9-88 `doc:reanchor` entry).** Three builder rounds built U5. The
  first overlapped the session's uncommitted `TODO.md` and register edits, and its re-anchor mixed the two writers:
  `TODO.md` put back byte for byte, five moves undone, the session's note applied from a saved patch, thirteen
  citations moved by hand. The next two rounds ran with the session's edits committed and the tree left alone, and
  nothing mixed (insight 083's coupling through the tree). The rounds' brief also asked for "Readings", and one came
  back naming where the plan's sentence was wrong about the code: KTD13 says `validateDraft` carries the notes "as it
  does today", but every `validateDraft` rule refuses a drawer's Save
  (`docs/plans/features/reacting-spending-build-spec.md`, U5's Readings).

What it adds: on an engine change, put the unanchored seat on the real engine, never only on a model of the ruling,
and send the fix back to it. Commit the session's own edits before a builder starts and stay out of the tree until it
reports. Ask the builder for its readings of the plan against the code.

## Extended (2026-12-15, b9-96, `650f65928`): a tool whose law is "runs once, last" needs one owner per commit, named in the brief

Pass 5's builder ran `pnpm doc:reanchor HEAD --apply` on its tree; the lead changed one more line and ran it again
from the same base, which moved all 188 citations a second time and turned `verify:doc-stats` red on seven blank-line
citations (`docs/landmines.md`, the b9-96 entry). The tool's head says it runs once (`scripts/reanchor-citations.mjs`);
the brief had not said who runs it, and the same double run was already on that landmines file three times (b9-5,
b9-14, b9-15).

What it adds: when a builder and the lead share a tree, a tool that is not idempotent gets one owner per commit: the
lead, once, after the last edit, and the builder's brief says not to run it.
