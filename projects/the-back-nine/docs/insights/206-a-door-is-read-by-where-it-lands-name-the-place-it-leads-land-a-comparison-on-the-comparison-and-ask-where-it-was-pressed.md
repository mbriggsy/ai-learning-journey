---
title: A door is read by where it lands — "Try current law in the action items" ran nothing, so the unchanged side's 9 of 10 read as current law's odds; the next build ran current law and landed on the tray's row, about 1,000 px from the answer and under the phone's sheet, and its ask came on a page the press had left; name the place a door leads, land a comparison on the comparison, and ask where the door was pressed
date: 2026-12-08
phase: The what-if rules line's door (b9-cloud-29 `918dc07`; b9-cloud-30 `22ce42a`, `2fb9062`)
modules: [src/ui/shell/Shell.tsx, src/ui/copy.ts, src/ui/screens/retirement/probabilityView.ts, e2e/rc-screens.spec.ts]
tags: [door, landing, door-words, promise, result-not-run, comparison, control-not-result, first-frame, tray, action-items, current-law, subsidy-rules, bigger-discount, ask, stay-here, unkept-work, phone-sheet, caddie, healthnc, tryCurrentLaw, misattributed-figure, calm-but-wrong, pointer, pointer-verb, starting-state, leave-a-few-on, edit-list, after-the-action, mildest-outcome, stress-test, combined, stressSomeOff, stressCombinedHowLikely, refresh, TrayRefresh, bringTrayIntoView, moved-reader, laptop-landing, unfiled-twin, page-to-top, follow-the-pointer, go-to, place-without-the-thing, loan-drawer, deposit, work-status, unsafe-destination, press-the-button]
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
- [[174]]'s 2026-12-10 extension on the how-likely note: "a few can pile up" named a case the page drew no bar for. The
  extension below is the pointer that sends the reader to size it.

## Extended (2026-12-10, b9-67, `1ef1c2996`): a door that sends the reader to DO something is read twice more, at the control as it opens and on the page their action leaves

Stress Test draws one stress or all of them, and its how-likely note said "a few can pile up" with no way to size a few
(the register's *Stress Test's whole-file review leftovers…*, item (i)). The tray's Edit already picks which stresses
Combined runs. The first pointer, "Choose a few to test together under Action items → Edit.", was true. A fresh spouse
went looking for boxes to tick, in a list that opens with all seven ticked. "Leave a few on", the drawer's own "left
on", let the next fresh reader predict the landing: everything on, turn all but two or three off. Then the false-pass
hunter read the page after the pointer is followed. A mild pair whose bars and Combined all print Baseline's count drops
the how-likely note (it shows only where Combined reads below Baseline) and leaves a row of 9s: "a few don't pile up for
us", one pick standing in for 21 pairs on `health`. The fix was a note for that state (`slots.stressSomeOff`): "Five
stresses are turned off under Action items → Edit. A different few can read lower." The second fresh spouse said that
line was why they would test another few. The how-likely note now ends "Action items → Edit: leave a few on to test them
together." (`slots.stressCombinedHowLikely`).

What it adds: a pointer's verb takes the control's starting state ("choose" fits an empty list, "leave on" a full one).
And a door that sends the reader to DO something has two more landings to read: the control as it opens, and the page
their action leaves behind. Read that page in its mildest outcome, where one calm result can stand in for every choice
they did not make, and give that state its own line.

## Extended (2026-12-10, b9-69, `5f54324e1`): a fix that moves the reader makes a new landing for every action taken from where it leaves them

The filed hole was the phone's: a Refresh pressed in the Action Items sheet ran the bars behind the sheet (the
register's *Stress Test's whole-file review leftovers…* (i), part (2)). The same hole stood at his window and was never
filed. Since `f4a266db4` the handle's press stands the page under its handle (the kit's `bringTrayIntoView`), so the
opened tray filled the window and every Refresh drew its answer above it. It was found by asking what the laptop shows
after the same press. `5f54324e1` built the landing in the kit (`TrayRefresh`, `src/ui/kit/Tray.tsx`), so every page
with a tray has it: a Refresh that ran takes the page to its top with focus on its heading, as an arrival does, and on
the phone the sheet shuts first. On a wide window the tray stays open. What the footer needed to stay in view is
[[213]]; the sheet's focus landing is [[071]]'s 2026-12-10 extension.

What it adds: a fix that scrolls or moves the reader (here, the tray brought up under its handle) changes where every
later action lands. For each action that can be taken from the new position, read its landing again at every size,
not only on the surface where the hole was filed.

## Extended (2027-01-02): a sentence that sends the household somewhere is only as true, and as safe, as the place

Three new sentences, each right where it stood and each wrong about the place it named.

- **The place said the opposite (`7110830ee`).** After a plan moves to a new year, a line asks whether a loan due to be paid off
  early the year before was paid, and sends the household to the loan's drawer. The drawer still said B9 takes that payoff from
  the year's income. The run charges nothing for it.
- **The place didn't have the thing (`40d3b6932`).** The pay card said to change a deposit under Profile → Net Worth. Deposits
  are under Savings. 13,094 tests, a fresh reader and 30 browser arms had passed the sentence, because each checked that the
  words were there.
- **The place did damage (`1c13c71fe`).** "If they have stopped, change Work status" was the right advice. But an older Save
  there deleted the other person's smaller job and put their full pay back: on a made-up couple, 22 futures in 100 read 44.

What it adds: test a pointer by following it, on the plan that shows the sentence. Is the thing there? What does the place say
about it? Do what the sentence asks, save, and compare the answer before and after. The place is older than the sentence, and
nobody wrote it for a reader who arrives this way.
