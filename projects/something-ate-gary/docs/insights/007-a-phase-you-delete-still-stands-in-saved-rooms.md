---
title: "A phase you delete still stands in the rooms already saved, and one of them can hang the server"
date: 2026-12-31
modules: [src/game/round.ts, src/server/room.ts]
tags: [state-machine, saved-state, durable-objects, migration, infinite-loop]
---

## Problem

The plan was to take the `dawn` phase out, and the compiler was happy to. Briggsy's own round was paused at dawn at that moment. In a version without `dawn`, that room stands in a phase no code knows: the TV draws nothing, and as soon as its clock runs the server either throws or loops for ever (tried in a scratch copy, before the build).

## Root Cause

A room is read back from storage as whatever was saved, and `storage.get<Room>()` only promises the type; nothing checks it. So the compiler finds every use of the old phase in the code and none in the data. `step()` moves phases on in a `while` loop that ends because each phase opens the next, and an unknown phase opens nothing. One server runs every room, so one old room stops them all.

## Fix

`readSaved()` in `src/game/round.ts` is the only way a saved room gets in. It fills in missing fields, and a room in a phase this version doesn't know goes back to its lobby with its players, no round, and a higher `phaseNo`. `test/round.test.ts` loads an old dawn room running, overdue and paused.

## Key Insight

**When you delete a state, ask what is saved in it right now.** The compiler checks the code, not the storage. Give saved data one door, and let that door send anything it doesn't know somewhere safe.

## Also Applies To

Renaming or removing a card in `src/game/roles.ts`: a saved round holds the dealt cards and the question texts by value.
