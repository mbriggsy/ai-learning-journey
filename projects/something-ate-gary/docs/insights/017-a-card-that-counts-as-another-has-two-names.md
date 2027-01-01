---
title: "A card that counts as another card has two names, and every reader of it must pick one"
date: 2026-12-31
modules: [src/game/roles.ts, src/game/engine.ts, src/client/words.ts, src/client/art.ts]
tags: [new-cards, types, counted, printed, endings, copycat]
---

## Problem

The Copycat copies a card and counts as it until the round is over, wherever its card goes. So one field, `final`, now answers two questions: what would you see if you turned this card over, and whose side is its holder on? Every old line that read it answered only one. Handing the printed cards to `judge()` names the wrong winner, and no test of the old cards can go red, because for all of them the two answers are the same.

## Root Cause

"The card" was one idea until a card came along that isn't what it is printed as. Nothing in the code said which of the two a line meant, so nothing could complain when it was the wrong one.

## Fix

- One function says what a card counts as: `countsAs(card, copied)`.
- What comes out of it has a type of its own, `Counted`, without the Copycat in it. `judge()` takes only counted cards, and `SIDE[...]` gives "any side" for a printed Copycat, which the words for a side don't accept. Forgetting the function no longer compiles.
- The night has the same split. Who acts goes by the "acting" deal, with the copied card in the Copycat's seat. The cards that move are the printed ones.
- Then a rule for everything else that reads a card: sides, goals, endings and pictures go by what it counts as. What somebody saw, got or gave stays what is printed.

## Key Insight

**When one value starts to mean two things, give the new meaning its own type before you change any reader.** The compiler then lists every place that has to choose. It listed the vote, the engine's tests and the line about sides. It could not list the places that only compare (`s.final === 'monster'` in an ending): search for those by hand, and give each a test in which the two answers differ.

## Also Applies To

Anything that looks at a card after the night: computer players claiming a card, the cartoon ending saying what somebody was, and any later card that changes what it is.
