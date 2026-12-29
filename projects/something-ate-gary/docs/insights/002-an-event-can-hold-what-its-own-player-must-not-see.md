---
title: "Sending a player their own event is still a leak"
date: 2026-12-29
modules: [src/server/views.ts, src/game/engine.ts, test/views.test.ts]
tags: [leaks, projection, hidden-information, testing]
---

## Problem

The obvious filter for "what did I learn in the night" is `events.filter((e) => e.seat === me)`. It hands the Swap Tech both cards they swapped blind, and the Chief the card they took without looking.

## Root Cause

The rules engine records the whole truth in each event, because the ending needs it. "It happened to me" and "I may know it" are different questions.

## Fix

`learned()` in `views.ts` builds a new object per event type, one named field at a time, and drops any type it doesn't list. The robbed and swapped players get nothing at all.

The test doesn't list leaks. It takes a real state, changes everything a seat may not know (including the forbidden fields inside its own events), and requires that seat's view to stay the same byte for byte. Beside it, a second test proves each phone did get its own secret, or an empty view would pass.

## Key Insight

**Test secrecy by changing the secret, not by searching for it.** If the output moves, it leaked, even through a field nobody thought to look for.
