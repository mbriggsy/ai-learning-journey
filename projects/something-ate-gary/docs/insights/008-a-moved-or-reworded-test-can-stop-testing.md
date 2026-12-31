---
title: "A test that was moved, or that reads words off the screen, can stop testing and still pass"
date: 2026-12-31
modules: [test/round.test.ts, test/views.test.ts, test/play.mjs]
tags: [testing, flaky, random-deal, wording, mutation, false-green]
---

## Problem

Two tests were wrong for hours while everything was green.
- "A phone that drops during a pause keeps its 20 seconds" moved from `dawn` to `deal`. It passed, and it still passed with the code it guards broken.
- The browser game got stuck on "Lock it in", once, after several clean runs. It looked like a rare game bug.

## Root Cause

- In `deal` the wait counts from the later of the drop and the start of the phase. The test paused in the phase's first moment, so the start gave the right answer whatever happened to the drop.
- The browser game decides where to tap by reading the question. It looked for "one player". The Brain Thief's question had been reworded to "a player", so it tapped a vat. That only happens when one of its phones is dealt the Thief, and the deal is random.

## Fix

The pause now starts 5 seconds into the deal. The browser game knows both wordings and prints the cards it was dealt, so a stuck run says why. To check the first, the code was broken in a copy, and the test went red. For the second, its rule for where to tap was run over every real question, and the game was played until a phone held the Thief.

## Key Insight

**After you move a test, or change words a test reads, make it fail once on purpose.** A pass proves nothing until you know what a failure looks like. And when a test depends on a random deal, print the deal: a clean run may only mean the hard card never came up.

## Also Applies To

`test/photos.mjs` types the questions out by hand, so rewording one in `src/game/questions.ts` leaves the photo of the old words passing.
