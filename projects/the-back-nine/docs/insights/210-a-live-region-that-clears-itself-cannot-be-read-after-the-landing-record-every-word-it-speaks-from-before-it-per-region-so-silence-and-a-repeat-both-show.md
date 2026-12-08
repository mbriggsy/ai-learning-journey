---
title: A live region that clears itself a second after speaking cannot be read after the landing — record every word the page's live regions speak from before it, per region, so silence and a repeat both show
date: 2026-12-08
phase: Act 6 follow-ups — Probability's spend figure, spoken (b9-42, `368e320`)
modules: [e2e/rc-screens.spec.ts, src/ui/shell/Shell.tsx, src/intake/a11y.ts, src/ui/screens/retirement/Probability.tsx]
tags: [accessibility, screen-reader, live-region, aria-live, announcer, aria-busy, playwright, e2e, MutationObserver, clear-after, speech, spoken-once, per-region, planted-fault, spend-clause, probability]
---

## Problem

Probability's spend figure lands 4.7–23 s after the page draws, and nothing told a screen reader it arrived (the register's
*Probability's spend figure lands with no word to a screen reader…*). The fix was to speak the landed clause once, through
the Shell's one polite announcer. The proof needed a real browser to show the words were spoken, exactly once. Reading the
live region after the clause landed would not work: by the time Playwright's wait for `data-spend="sized"` resolves and
a read follows, the region may already be empty.

## Root Cause

The announcer (`createAnnouncer`, `src/intake/a11y.ts`) writes the text into the region and clears it after
`CLEAR_AFTER_MS` (1,000 ms), so the same words can be announced again later. Speech is an event, not a state. A check that
reads the DOM after the fact sees a state that has already been wiped, so it can pass or fail depending on timing. And a
log that skips a repeat of the last text cannot see a double announcement: speak, clear (empty, skipped), speak the same
words again (equal to the last entry, skipped).

## Fix

`spendLanding` in `e2e/rc-screens.spec.ts` arms a `MutationObserver` on `document.body` the moment the clause is caught
pending, before anything can land. On every mutation it reads each `[aria-live]` region and pushes the region's text when
that region's own text changes to something non-empty, keyed per region in a `Map`, so an empty-then-same sequence counts
twice. After the landing the test asserts the landed clause appears in that log exactly once, word for word, beside
`aria-busy="true"` on the pending clause and its absence once sized. The check was planted red once, with the
announcement switched off; the failure message printed the log (`spoken: []`), and the plant was reverted by Edit.

## Key Insight

**Test what a page speaks as an event log, never as a DOM read.** A self-clearing live region holds its words for a
moment, so arm a recorder before the event and read the log after it. Key the recorder per region, on a change of that
region's text, or a repeat after a clear disappears. Assert the count ("once"), not presence alone: "never silent" and
"never per probe" are both claims about the count. Print the log in the failure message, so a red says what was spoken.

## Also Applies To

- Every other announcement through the same announcer: the verdict's lead, the save badge, the tray's moves
  (`Shell.tsx`'s `announcer.announce` calls). None is proved in a real browser yet.
- The Tier 0 *The room in a frame that changes the subsidy rules is the plan's alone…*: current law's room will land a
  second figure, and its build decides whether that one is spoken, pinned in the same log.
- Any transient UI that a test must prove happened: a toast with a timeout, a flash highlight, a focus ring that moves on.
- [[060]] binds the announcer's node with a callback ref; this insight is about proving what the node then says.
