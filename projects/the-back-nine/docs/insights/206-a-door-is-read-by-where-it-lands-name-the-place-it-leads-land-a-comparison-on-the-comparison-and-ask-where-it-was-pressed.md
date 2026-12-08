---
title: A door is read by where it lands — "Try current law in the action items" ran nothing, so the unchanged side's 9 of 10 read as current law's odds; the next build ran current law and landed on the tray's row, about 1,000 px from the answer and under the phone's sheet, and its ask came on a page the press had left; name the place a door leads, land a comparison on the comparison, and ask where the door was pressed
date: 2026-12-08
phase: The what-if rules line's door (b9-cloud-29 `918dc07`; b9-cloud-30 `22ce42a`, `2fb9062`)
modules: [src/ui/shell/Shell.tsx, src/ui/copy.ts, src/ui/screens/retirement/probabilityView.ts, e2e/rc-screens.spec.ts]
tags: [door, landing, door-words, promise, result-not-run, comparison, control-not-result, first-frame, tray, action-items, current-law, subsidy-rules, bigger-discount, ask, stay-here, unkept-work, phone-sheet, caddie, healthnc, tryCurrentLaw, misattributed-figure, calm-but-wrong]
---

## Problem

One button, three cases. On `healthnc` with the bigger marketplace discount applied, a grey line under Probability's
comparison says the plan assumes rules that are not current law, and ends in a door.

1. **Words that promise a result the press does not run** (b9-cloud-29, `918dc07`'s R2). The door read "Try current law
   in the action items". The press opened the tray and ran nothing. The fresh spouse seat (high) then read the unchanged
   "New what-if" ring's 9 of 10 as current law's odds.
2. **A landing on the control, not the result** (b9-cloud-30, `22ce42a`). The rebuilt door ran current law and landed on
   the tray's subsidy row. Five of six Caddie seats (panel `wf_00404951-aeb`) found no answer in that frame: the rings,
   "Both read 9 of 10" and the premiums line sat about 1,000 px above the row, neither side was named in the frame, and on
   the phone the tray's sheet covered all of it. The first impression: "there's no answer on screen … I feel a little
   lost, as if I came in partway through a page."
3. **An ask raised after the move** (the same build). Over an unkept what-if the door must ask before replacing it. Shown
   inside the tray, the ask was scrolled out of the frame by the tray's pull to its row, and covered by the sheet on the
   phone. Moved to Probability, it sat on a page the household had not pressed from, so its "Stay here" named a page the
   press had already left.

## Root Cause

A reader takes a door's words as a label for what the landing shows. Name a result the press does not produce, and
whatever figure sits in the landing frame becomes that result. The landing was chosen from the code's side (the row
whose value the door sets) rather than the reader's (the answer the words promised), so the frame held a form with no
answer. And a question raised after the navigation is asked somewhere the household never chose, so "Stay" keeps them
there instead of where they were.

## Fix

`918dc07` renamed the door for a place: "Open the discount rules in the action items". `2fb9062` made it land on
Probability's comparison, current law on the left and the plan on the right, its run asked at once and the tray left as
it was (its subsidy row holds current law for Apply), and renamed it for what it now runs: "Compare your plan with
current law". Over unkept work the ask comes on the page the door was pressed on, so "Stay here" moves nothing. The door
arm in `e2e/rc-screens.spec.ts` asserts both sides and the named premiums line in the first frame with the tray shut, and
the ask on Health Care with Stay moving nothing; the old pull to the row was planted back and went red.

## Key Insight

A door makes two promises, its words and its landing, and the reader checks the first against the second. Let the words
name only what the press really does: a place if it only goes there, a result only if it runs it. Land where the
promised thing can be read, never on the control that produces it: a door that runs a comparison lands on the
comparison, both sides named, in the first frame at every size (on the phone a sheet can cover the whole landing). Any
question the press raises comes before the move, on the page where it was pressed, so "Stay" means stay.

## Also Applies To

- [[100]]: copy that promises an affordance is a contract with a control. A door is that contract plus the frame it
  lands on.
- [[200]]: a comparison that names no comparator is read against the wrong plan. The landing's two sides must be named
  in the frame too (`4db3485` then named the left side "Current law" in the picker and its half).
- [[160]]: a line's meaning is set by what renders beside it. For a door's words, the landing is what renders beside them.
- Every cross-page door in the shell (Health Care's pointers, the tray's notes): read the frame it lands on at REAL and
  PHONE, with the press's own words beside it.
