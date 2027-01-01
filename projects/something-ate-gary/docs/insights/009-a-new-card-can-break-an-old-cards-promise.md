---
title: "A new card can break an old card's promise"
date: 2026-12-31
modules: [src/game/roles.ts, src/client/words.ts]
tags: [rules, words, new-cards, leaks, wording, copycat]
---

## Problem

The Quitter wins by being thrown out, and then the Monsters lose. The Monster's own phone still said "To win: don't let a Monster go out of the airlock." A Monster who did just that, and steered the vote onto the Quitter, lost. And the Quitter's line on the main board, "The Monsters then lose", read to the crew as "then we win". They don't.

## Root Cause

A change list holds what is new. The sentences that turned false were the ones nobody touched. The engine was right all along, so no rules test could see it.

## Fix

`goalText()` adds the Quitter to the Monster side's "to win" line in rounds that have that card. The list of cards is public, so that gives nothing away; hinting from it that a card could or couldn't have been swapped still isn't allowed.

## Key Insight

**When a card changes who wins or who goes out, read every "to win" line, voting rule and ending as the player holding each OTHER card.** Look for a round where doing what it says loses. And keep one word for one thing: "your pick" was the vote on one phone and the night's tap on all the others.

## Extended (2026-12-31): a second wording can be the leak

With the Copycat in the round, a dozen old sentences were no longer always true ("they were all in the vats", "before any swaps"). The obvious repair is to change a sentence when the Copycat did something. But the phone would then say so: a Superfan who reads the odd wording knows that somebody copied a Monster.

**A second wording goes by what the whole table can see, the list of cards, and never by what happened.** It then has to be true whatever happened, so write it vaguer, not cleverer: "P2 started out as a Monster too." And leave every other round's words alone, letter for letter: playing the old code and the new one with the same dice, and comparing what each screen is sent, proves that in seconds.
