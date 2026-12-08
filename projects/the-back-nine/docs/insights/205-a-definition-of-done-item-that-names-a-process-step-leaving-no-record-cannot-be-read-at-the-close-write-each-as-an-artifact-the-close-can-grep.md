---
title: A Definition of Done item that names a process step leaving no record cannot be read at the close — gap 6's "each unit was opened with /brief" was instructed by every handoff from b9-10 on and read "not provable" at the gap's close, while two more process items had slipped until that read wrote them; write each process item as an artifact the close can grep, and read the list at every unit's close
date: 2026-12-08
phase: Gap 6 (fill to a line), its close (b9-cloud-23, `9a72850`)
modules: [docs/plans/features/fill-to-a-line-build-spec.md, TODO.md]
tags: [definition-of-done, close, gap-close, unit-close, process-step, process-item, evidence, provable, not-provable, record, artifact, grep, brief, commit-message, for-briggsy, goal-capsule, departures, handoff, as-read, gap-6]
---

## Problem

Gap 6's close (b9-cloud-23, `9a72850`) read its plan's Definition of Done item by item against git and the tree, never
against the closes' summaries. Ten of 13 items were met, each with a sha or a test beside it. One could not be read at
all: "Each unit was opened with `/brief <its topic>`". Every handoff from b9-10 on had told the next session to do it,
yet no commit, close block or plan note records a single unit's `/brief`, and session transcripts are not in the
repository. The plan's "As read" list says it plainly: not provable after the fact.

Two more process items had slipped the same way and were met only because that read wrote them. Three commits' new
words (`340701e`, `4babfd7`, `758849d`) were quoted in their commit messages but never in a "For Briggsy" line, and the
plan's four Goal-Capsule departures (from gap 6's row and from RightCapital) had never been put to him.

## Root Cause

A Definition of Done is read from what the work leaves behind. A product item leaves a commit, a test or a line in a
doc. A process item ("open each unit with `/brief`", "quote each new string to Briggsy", "put the departures to him")
happens inside a session and leaves nothing unless someone writes it down. These lived in the handoffs as instructions,
and no unit's close was asked to record that it had done them. Read once at the gap's end, many units later, a step that
was done and not recorded looks exactly like a step that was skipped.

## Fix

The close recorded what it still could: TODO's "For Briggsy" line now carries the three commits' words and the four
departures, each with the pilot's default. The `/brief` item stands as "not provable", and this lesson was filed. Nothing
can rebuild the missing record.

## Key Insight

Write every process item in a Definition of Done as something the close can grep: a line in the unit's commit message
(for example "/brief: <topic>"), a TODO line, a row in the plan's As-built. A step that cannot leave a record cannot be a
Done item; make it a habit and drop it from the list. And read the Definition of Done at each unit's close, not once at
the gap's end. A missed product item turns up later as a red test. A missed process item turns up only when someone reads
the list, and by then the session that skipped it is gone.

## Also Applies To

- Any checklist item phrased as an action rather than a result ("reviewed", "walked", "council consulted"): name the id
  the action produces (a review's `wf_` id, a card in `docs/caddie/cold-read-log.md`, a row in `docs/council-log.md`), as
  this project's commit messages already do for reviews.
- [[154]]: a process rule the pilot writes into a plan is not a ruling, and nothing re-checks it. This is its other
  half: a process rule nobody can check at all.
