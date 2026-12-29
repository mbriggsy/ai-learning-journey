---
title: "A second finger makes no click, so buttons beside a held bar look dead"
date: 2026-12-29
modules: [src/client/parts.tsx, src/client/phone.tsx, test/play.mjs]
tags: [touch, pointer-events, hold-to-peek, testing]
---

## Problem

People hold the bar with one thumb and tap with the other. The tap did nothing and said nothing.

## Root Cause

While one finger is down, a browser sends `pointerdown` and `pointerup` for the second, but no `click`. A button with only `onClick` never hears it. Seen in Chromium; not tried on a real iPhone.

## Fix

`useTap` in `src/client/parts.tsx`. It counts a finger that lifts where it landed, ignores one that moved more than 10 px (that was a scroll), and skips the click that may follow. Fixing only the vats was not enough: the reviewers found "Lock it in" and the clock dead in the same way, one tap later.

To test it, use `Input.dispatchTouchEvent` with an `id` on every point; Playwright's `tap` is one finger. To lift one of two fingers, send `touchEnd` with only the finger that lifts.

## Key Insight

**On a screen with something to hold, every button must listen for the finger, not the click.**
