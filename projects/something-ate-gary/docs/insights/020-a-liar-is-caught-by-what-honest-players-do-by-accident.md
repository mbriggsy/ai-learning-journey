---
title: "Computer players who lie well were still caught, by small habits nobody had thought to measure"
date: 2026-12-31
modules: [src/bots/play.ts, src/bots/think.ts, sim/crew.mjs]
tags: [bots, lying, leak, tells, marks, practice-games, order, random, clone, swap-tech]
---

## Problem

Every mark of the plan was met over 1,500 rounds a size: no kind of story came from a liar too often. Still, two sentences named a liar for certain:
- "I swapped Toner's card with Burpee's", with Burpee further left at the table, was always true. A liar never said it that way round.
- When two machines each said "I am a Clone, and the other one is in a vat", the first one was the liar in 339 of 339 rounds.

## Root Cause

An honest story and a made-up one came from two different pieces of code. The honest one kept the order the dice had picked in the night. The made-up one was tidied with `Math.min` and `Math.max`. The other tell was a rule that looked like good sense: "only one Clone can have the other in a vat, so don't claim it second." If no liar ever goes second, whoever goes first is the liar.

The marks counted what somebody had thought of: kinds of story, and two players on one card. Neither the order of two names nor two Clones was on the list.

## Fix

- A made-up swap names its two in the order of the dice, like a true one.
- The Clone may be claimed second too, passed over one time in three, like any other card that is taken.
- Both are marks in `sim/crew.mjs` now, and the order has a test.

A second reader, who hunted for nothing else, found three more after that:
- A Brain Thief who accuses the player they robbed held a bad card 85% of the time. An honest one knows they left the Brain Thief there.
- "I looked at Toner: the Chief", when Toner had said another crew card, came from a liar 72 of 72 times. Crew never lie about that.
- "At dawn my card was the Chief" in a round where nothing could have put the Chief there: 36 of 36.

These were about what an honest player can know, and no longer about order. Each is fixed with a share, never with "always" or "never": a liar who never names the one they robbed clears everybody who does.

## Key Insight

**Draw a lie the way the truth is drawn, by the same steps, and let a liar make the mistakes honest players make.** Every tidy-up (sorting, skipping what can't be true, choosing the best) is a habit, and a habit is a name tag. When you look for tells, don't ask "is this kind of story too often a lie?" but "what can an honest player say that a liar never does?", and the other way round.

A rare kind needs its own count. Two lone Clones came up in 13% of the rounds with Clones, and an average over all stories hid it.

## Also Applies To

The Copycat, once machines play it: what it says it copied, and when. Any new fact a card can tell: look at its order, its numbers and the moment it is said. And a person's phone: it sends two names in the order they were tapped.
