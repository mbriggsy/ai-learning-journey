---
title: "A moving scene looks different in every photo, and a photo at the wrong moment hides what it should show"
date: 2026-12-31
phase: the cartoon ending (plan 006)
modules: [test/photos.mjs, src/client/film-screen.tsx]
tags: [testing, photos, playwright, animation, getAnimations, currentTime, setFixedTime, false-green, bubbles]
---

## Problem

The film had to be checked for cut-off words and wrong names while everything in it moves. And when that worked, half of the Monsters' joke was missing from every photo: "I'm full." was there, and the answer never was. The checks were green.

## Root Cause

- The script stops the page's clock, but CSS animations run on a clock of their own and carry on while the photo is being set up.
- The meeting was photographed at 3.0 seconds, and the answer starts to appear at 3.0 seconds. It was on the page with no opacity yet. The check for covered words had just been taught to skip what can't be seen, so it skipped the answer too.

## Fix

- `page.clock.setFixedTime` before the page opens, and the moment is picked by the `startedAt` that is sent. Then every animation is paused and set to that moment: `for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms }`.
- The script now works out from the night what the board must say at every place, and reads it back: cards, tapes, tags, stamps, and how many bubbles can be seen. Four faults planted at once turned it red in each of its four parts.

## Key Insight

**A check that looks for bad things on the screen can't miss something that isn't there.** Cut off, covered, overlapping: all of them are true of nothing. So also say what must be there, worked out from the facts and not from the screen. And take the photo well after the last thing has arrived, never at the second it starts.

## Also Applies To

Any screen with something that comes in late: the votes landing one by one, the "Out" stamp, a second question in a round with the Copycat. Also a new scene in the film: give it its moments in `MOMENTS`.
