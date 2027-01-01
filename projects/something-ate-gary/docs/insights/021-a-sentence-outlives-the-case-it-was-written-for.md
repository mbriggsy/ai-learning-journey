---
title: "The board said things that weren't so, because a sentence written for the simple case was used for all of them"
date: 2026-12-31
modules: [src/game/said.ts, src/game/claims.ts]
tags: [words, sentences, claims, reasons, truth, testing, random-talks, copycat, looked, met, certain]
---

## Problem

The machines gave good reasons in wrong words:
- "We can't all be the Clone. There are two." when only two said so. The third one was a card somebody had seen in a vat.
- "Nobody has said a thing against me", one line after somebody had.
- "Vic was dealt one" about a Night Guard who found the Monster at dawn. That is the very mix-up this game must not make.
- "That fits. But you said so yourself."

The unit tests were green, and some of them held the wrong sentence.

## Root Cause

Each reason is a type with one sentence, and the sentence was written with one example in mind. The reason "this card is in more places than the round has of it" can come from three players who claim it, or from two and a look. The type is the same, and the sentence is true of only one of them. The code that finds a reason was checked against the rules. The words were checked against the example they were written for.

## Fix

- Each sentence asks the record for what it says: how many claim the card, whose look makes it one too many, whether that player was dealt the Monster or found it.
- "No story puts a Monster on me now" replaces "nobody has said a thing against me". The "now" took a second reader: after a swap, a story had put it there and somebody had moved it on.
- Then 180 random talks with people who claim anything were played, and a script read every sentence back: counted the players who say Clone when the board says "three of us", and looked up who was dealt what.

## Key Insight

**For each sentence, ask what must be true for it to be said, and then whether the code that picks it checks exactly that.** A number, "nobody", "all" and "both" are claims of their own. Play many random talks, print one of each shape of sentence, and read them: the odd ones stand out within a page.

## Also Applies To

The film's captions and the winner's reasons. Every new `Why` in `claims.ts`. The Copycat will have two cards to speak of, so each sentence about "dealt" has to be read again.

## Extended (2027-01-01): a new card makes an old certainty a maybe

The Copycat swaps before anybody looks. Until then "I looked at Vic: the Chief" had meant "Vic was dealt the Chief", and three things rested on it: the record held it against Vic, the machines took it as certain, and the board said "Vic, that can't be true. I know you were the Chief." to somebody honest. The same with a Clone who "met" a Copycat, and with a Brain Thief who found their own card at somebody else's.

The record now keeps how somebody knows a thing (`looked`, `met`), and `isCertain` decides between "I know you were" and "I saw the Chief at you". A look that a told swap explains is put back to where the card was dealt (`undone`), so that it can still back somebody up.

**When a card changes the order of the night, go through everything that says "so they were dealt it": the record, the thinking and the words are three places.**
