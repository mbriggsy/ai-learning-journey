---
title: "How to check sounds when nobody has listened to them yet"
date: 2026-12-31
modules: [src/client/sound.ts, src/client/cues.ts, scripts/solo.mjs]
tags: [sound, effects, autoplay, testing, browser, voice, music, speed, elevenlabs, loudness, taste]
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

## Extended (2027-01-01): what a picture of a sound can't tell

- **It chooses between takes, and it can't judge the idea.** It found the strong openings, the chopped ends and the missing beat. It missed "too tropical" and "total garbage". So Briggsy gets two early, before the rest are made.
- **Music and a joke need turns, not a mix.** Over the music the narrator was misheard, though a machine understood every word. Now he waits for the last chord, and the line lands.
- **A setting that the model doesn't have is ignored without a word.** `speed` did nothing for `eleven_v4`, so the "slow" voice was never slow. Read the model's own guide before you blame the voice.
- **Loudness needs a stretch as long as the ear's, about 0.2 seconds.** Measured over 0.05, a noise of 0.9 seconds "as loud as the pop" comes out louder than the pop.
