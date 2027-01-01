---
title: "A test that was moved, or that reads words off the screen, can stop testing and still pass"
date: 2026-12-31
modules: [test/round.test.ts, test/views.test.ts, test/play.mjs]
tags: [testing, flaky, random-deal, wording, mutation, false-green, photos, cut-off, expected-value, seat, alarm, ping, load, simulation, control-group]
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

## Extended (2026-12-31): photo checks that could not go red

The review of the painted version planted faults, and these checks stayed green:
- **"Cut off" measured to the outer edge of the frame.** The browser cuts at the inner one, so a whole line could hide under a painted border. With the inner edge it found two hidden lines, and a stamp hanging over its row that nobody had reported.
- **"The question box changes size with the card" measured the box after the question was hidden,** when it holds the same cover for everybody. That is the leak it was there to catch.
- **The made-up ending never had anybody who was swapped, out and a winner,** so the widest row of tags was never drawn.
- **Nineteen wrong facts** ("Vat 1" for "Vat 3", the crew's win for the Monsters') passed, because the tests looked at the shape of a sentence and not at its fact.

**Measure while the thing is on screen, at the edge where it is really cut, with the fullest data there can be.** Then plant one fault for each check and see it go red.

## Extended (2026-12-31): a test that asks the code what the answer should be

The Copycat's tests were all green, and about 270 planted faults found these holes:
- **The expected words came from the function under test.** `expect(questions).toEqual(seats.map(firstQuestion))` stays green when the Copycat's question and everybody else's are swapped. Now the test holds the plan's own sentences.
- **The special player always sat in the same seat.** With the Copycat in seat 1 every time, `cat <= 0` for `cat < 0` threw away the first player's answer and nothing went red. Now it sits in the first, second and last seat.
- **Every example had the easy reason too.** The ending "a Monster is still aboard" was tested with a real Monster in a hand, so a line that forgot the Copycat still passed.
- **Sentences typed straight into a page** were read by nobody. `test/photos.mjs` now reads the board's signs as well as photographing them.

**Write down the expected answer from the rules, never from the code.** Put the odd one out in the first and the last place, and pick the example in which only the new rule can give the right answer.

## Extended (2026-12-31): words checked by their shape again

The film's tests read its captions on 16,000 random nights, and a reviewer could still swap the two cards in "Bo went to bed as ... Bo woke up with ...", name the wrong vat, or drop one of two people voted out, all green. The tests only asked whether a line had "still" in it, or a name on the board. The test for the bubbles passed with no bubbles at all: it looped over the list, and the list was empty.

**A loop over what the code gives back proves nothing when it gives back nothing.** Count first. And take each fact in a sentence from the engine's own record (`e.saw`, `e.target`, `whatMoved`), never from the object the sentence was made from.

## Extended (2026-12-31): four more ways to measure nothing

From the computer players:
- **Something else did the job.** The test "an alarm that fails rings again" passed with the repair taken out, because the ping woke the room ten seconds later. Look at when a thing happened, and not only at whether it did.
- **The page was read before its pictures were in.** "Every card's claim page is the same, letter for letter" failed on a busy laptop, with another card each time. A name is measured anew once the helmet beside it has loaded, and the check read it too early. It waits now, and prints the first difference: without that, a leak and a slow laptop look the same.
- **The honest person never spoke.** The program that measures fairness compared "a person who is honest" with the machines. In 90 of 240 rounds that person's claim was refused by the game and nobody noticed, so the number was about somebody half silent. A refused claim stops the program now.
- **The code changed in the middle of a ten-minute run.** Long measurements load their files as they go. Run them from a copy of `src` and `sim`.

**Let a helper in a test fail loudly when it can't do its part.** A silent one turns the test into a different one.
