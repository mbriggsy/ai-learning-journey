---
title: "A check that lets one thing pass on purpose also lets its neighbours pass"
date: 2027-01-01
phase: the winner page, the talk's lists, the noises of the machines
modules: [test/photos.mjs, test/play.mjs, src/client/tv.css]
tags: [testing, false-green, exception, skip, fallback, photos, findCut, stamp, covered, scroll, expected-value, review]
---

## Problem

Three faults passed every run, and somebody who looked at a photo or read the check found each in a minute:

- A button with half its words hidden, inside a list that scrolls.
- The "Thrown out" stamp over the eyes of whoever had been thrown out, for most of the cards.
- A noise that might never have played: in four runs out of five the test compared the stand-in with the stand-in.

## Root Cause

Each check had an exception, and each exception was right about the one case it was made for.

- A list may be longer than the screen, so text inside it was not checked at all, also not against its own button.
- The stamp lies across the card on purpose, so "the face is behind the stamp" was skipped, however much of the face was gone.
- A machine without a noise of its own plays the pop, so the expected value became the pop too. The run heard one machine, picked at random, and seven of the nine had no noise yet.

## Fix

- The list's exception now ends at the button.
- The stamp is one line along the foot of the card, and the exception is deleted: the plain rule holds again, and goes red if the stamp grows.
- The game waits until all four machines have spoken, so a run nearly always hears one with its own noise.

## Key Insight

**Before you add "except", try to change the thing so that the rule holds.** If the exception has to stay, say how far it goes ("longer than the screen", and not "anything in a list"), and ask what else it lets through. And an expected value may not be worked out with the same fallback as the thing it checks, or both are wrong together.

## Also Applies To

Every `continue` and every `:not()` in `findCut`; `unseen()`, which skips whatever has no opacity yet (insight 024); a test that says "if the file is there".
