---
title: A draft back at its open state is not "nothing happened" when an in-flight run sampled the middle — recompute when it ever moved, not when the endpoints differ
date: 2026-11-23
phase: The RightCapital mandate, gap 1 (the workbench's U8, the facts page)
modules: [src/ui/workbench/StepSheet.tsx, src/ui/editorSheets.tsx, src/store/memoryModel.ts]
tags: [endpoint-compare, in-flight, sampled-middle, recompute-skip, stale-final, newest-key, same-input-settle, date-route, provisional-final, epoch, calm-but-wrong, buffered-edit, drawer, buffered-drawer, staged-vs-saved, committed-answer, read-back, living-drawer, two-states, rename, account-name, same-answer-key, captured-words, stored-run, cash-flows]
---

## Problem

U8's step sheet skipped its recompute when the draft at close equalled the draft at open ("nothing changed"). Run at
the store level with a held engine (U8's review, lens A): edit group A and press Done, so a date-route pair starts;
open group B, change a figure and blur; A's provisional lands and its FINAL is dispatched; put B's figure back and
close. No recompute ran, and the final committed: the live draft said spending 84,000, the shown answer was figured
on 90,000, tier final, no refiguring mark.

## Root Cause

`recomputeBoth` dispatches the final only after the provisional resolves, and the store builds a run from the LIVE
draft at dispatch, so the final read B's half-edit. Its key was the newest dispatched, so the store's newest-key
guard accepted it. The endpoint compare saw two equal drafts and concluded no run was owed, but the run that mattered
had read the middle. The store already had the cure for exactly this A→B→A case: its same-input settle cancels a
different-input run in flight and settles on the shown inputs, at no engine cost, but only if something calls it.

## Fix

`StepSheet.tsx` records whether the draft moved at any point while open (`everMovedRef`, reset only on the open edge;
reset on close it was cleared in the closing render before the cleanup read it) and recomputes at the ending when it
ever moved or still differs. A close with no edit costs nothing; a moved-and-reverted close goes through the same-input
settle.

> **Out of date (corrected 2026-12-08):** `src/ui/workbench/StepSheet.tsx` and its `everMovedRef` are no longer in the
> tree (the workbench's sheets left with Act 6's clone). Today's editors are the buffered kit drawers, whose rule is this
> insight's 2026-11-26 extension below and [[158]].

## Key Insight

**"Same at both ends" proves nothing when anything asynchronous may have read the state in between.** Before skipping
work on an endpoint compare, ask who could have sampled the intermediate state (a deferred final, a debounced save, a
lane's queued request) and whether its result can still land as newest. If so, key the skip on "never moved", and let
the store's own idempotent path (here, the same-input settle) absorb the revert.

## Also Applies To

- Any sheet or editor ending that compares draft identity to decide whether to recompute or save (the assumptions
  panel's commit seam recomputes per commit, so it has no skip to get wrong).
- U15's rail lanes: a lever pulled and put back while a previous what-if run is queued.
- The unsaved mark: equal endpoints are the right answer there (no run reads the middle), which is why the hold keeps
  the endpoint compare.

## Extended (2026-11-26): the drawers buffer, so this class is closed there by construction

Act 6's Profile drawers (RC13a, `1c08f228`) edit a copy and write the store only on Save, so no in-flight run can sample
a half-edit and the endpoint compare above has no middle to miss. The duties that buffering adds (a dismiss over unsaved
work asks; the leave guard holds while the buffer differs) are [[158]]'s 2026-11-26 extension. Any editor that still
writes through on each change keeps this insight's rule.

## Extended (2026-12-15, gap 9's U11 round 1, `50a91adf3`): a buffered drawer that prints a figure from the saved answer beside its staged fields describes a plan that is neither

The Living drawer printed "your plan draws about 8.0% this year … savings more than about 16% behind" from the committed
answer's first-year share while its spending box held a staged figure. On the retired seed with 8% typed and $8,000 a
month staged, the plan Save would write draws 9.874% and cuts at the first steady check (H1, found by two seats
independently; `b9-104-u11\adv-state-time\adversary\verdicts.txt`). Labelling the figure "the saved plan's" could not
fix it: the printed multiple was the staged typed share over the saved share. The view cannot recompute an engine
figure (two homes), so `50a91adf3` prints the share only while the staged spending equals the saved plan's, keyed on
the buffer's own "has this moved" tests, and Settings drops it while the answer refigures.

What it adds: the buffering in the extension above closed the in-flight half of this class, not the display half. Any
figure in an edit surface that comes from the committed answer is gated on its inputs being unchanged, or left out. A
label cannot repair a figure built from two states.

## Extended (2026-12-19, b9-144, `ea16447d3`): a skipped recompute is right for the figures and wrong for the words stored beside them

Accounts gained a name. Renaming one moves no engine input, so the store settles on the same answer key and asks for no
new run. That part is correct. But Cash Flows and Maps took their account names from the stored run, so the old name
stayed beside the kept rows until an edit moved the answer or the page was reloaded. The fresh reader proved it on the
real Shell: two runs asked before the rename, two after, the line unchanged. A person's rename had the same hole before
this build. The fix is at the read: while the keys match, the rows come from the stored run and the words from the
current one.

What it adds: an answer key lists what the engine reads, so "same key" says nothing about names and labels. When a run's
result carries words captured at dispatch, take the words from the live plan and only the figures from the store.
