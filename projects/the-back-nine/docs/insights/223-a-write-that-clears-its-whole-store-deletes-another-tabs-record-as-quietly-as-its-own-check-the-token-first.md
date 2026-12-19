---
title: A write that clears its whole store deletes a throwaway record beside it for free, and deletes another tab's just as quietly — check the neighbour's token before the clear
date: 2026-12-19
phase: the finish plan's step 3, the sit-down's note 7 (b9-143)
modules: [src/store/db.ts, src/store/session.ts, src/store/setupDraft.ts]
tags: [indexeddb, store-clear, transaction, two-tabs, token, setup-draft, first-save, vault, silent-loss, throwaway-record, kept-setup, concurrency]
---

## Problem

Setup now keeps each entry in the browser as it is typed, unlocked, until the first Save locks the plan. Two things had to
hold: the first Save must delete that unlocked copy, and nothing may be lost. The first version met the first and broke the
second. Tab A finishes setup and sits on its plan. Tab B opens the same kept setup and adds ten entries. A saves. B's
entries are gone, with no word in either tab.

## Root Cause

The kept setup lives in the vault's own store, and the vault's first write already cleared that store. So the unlocked copy
went in the same transaction that wrote the locked plan: no window with both, and no cleanup to forget. But `clear()`
deletes whatever is there, not what this tab put there. Writes of the kept setup checked its token. The Save, which deletes
it, did not.

## Fix

The Save is handed the token of the kept setup as this tab last saw it, and refuses where another tab has moved it on
(`src/store/session.ts`, in `28c936034`). The fresh reader found the hole by reading, before it shipped.

## Key Insight

Keeping a throwaway record in the same store as the real one is a good design: the real write removes it in the same
transaction. The price is that the real write is now a delete of someone else's record too. Whoever can delete a record
owes the same check as whoever can overwrite it. Look for broad deletes (`clear()`, a wipe, a restore) whenever a new kind
of record moves into a store, and ask what each would take with it.

## Also Applies To

- Restoring a backup clears the same store, so its door waits behind Start over.
- Any new key added to the vault's store: list the `clear()` calls first.
- [[052]]: the same transaction's point of no return, from the error message's side.
