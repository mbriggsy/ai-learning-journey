---
title: "A new card can break an old card's promise"
date: 2026-12-31
modules: [src/game/roles.ts, src/client/words.ts]
tags: [rules, words, new-cards]
---

## Problem

The Quitter wins by being thrown out, and then the Monsters lose. The Monster's own phone still said "To win: don't let a Monster go out of the airlock." A Monster who did just that, and steered the vote onto the Quitter, lost. And the Quitter's line on the main board, "The Monsters then lose", read to the crew as "then we win". They don't.

## Root Cause

A change list holds what is new. The sentences that turned false were the ones nobody touched. The engine was right all along, so no rules test could see it.

## Fix

`goalText()` adds the Quitter to the Monster side's "to win" line in rounds that have that card. The list of cards is public, so that gives nothing away; hinting from it that a card could or couldn't have been swapped still isn't allowed.

## Key Insight

**When a card changes who wins or who goes out, read every "to win" line, voting rule and ending as the player holding each OTHER card.** Look for a round where doing what it says loses. And keep one word for one thing: "your pick" was the vote on one phone and the night's tap on all the others.
