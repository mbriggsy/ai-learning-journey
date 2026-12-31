---
title: "How to check sounds when nobody has listened to them yet"
date: 2026-12-31
modules: [src/client/sound.ts, src/client/cues.ts, scripts/solo.mjs]
tags: [sound, effects, autoplay, testing, browser]
---

## Problem

Claude can't hear. Bought effects were wrong in ways no test saw: a card deal with one slap instead of five, a gavel that struck once, a sad horn that was only hiss. And the every-seat page stayed silent all evening while the tests said sound worked.

## Root Cause

- A file that exists and plays proves nothing about what is in it.
- A browser driven by a test counts every step as a click, so it never shows the "press any key for sound" sign and never stays silent. On the every-seat page, a key goes to the outer page, never to the board inside it.

## Fix

Draw each clip and count it: its hits, a late start, a chopped end, how loud (`C:/wt/gary-sounds/look.py`). Where the maker kept giving one hit, two real single hits placed in time made a better gavel. The every-seat page is opened with a Chrome flag that lets sound through.

## Key Insight

**You can't hear, but you can count.** Write down what the clip must hold ("five slaps in one second") and measure that before anybody listens. And whether a page may make sound can only be tested in a browser nobody drives.

## Also Applies To

The narrator's lines: length, silence at the start, and a chopped last word.
