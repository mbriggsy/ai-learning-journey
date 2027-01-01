---
title: "An honest Copycat whose story checked out was trusted less than one who said only its card"
date: 2027-01-01
modules: [src/bots/think.ts]
tags: [bots, belief, weights, probability, copycat, walk, mixing, testing, planted-fault]
---

## Problem

"I was dealt the Copycat" left a player at 22% likely to hold a Monster. "I copied Ann's card: the Night Guard", with Ann saying the same, made it 38%. Telling the truth in full got honest players thrown out.

## Root Cause

The walk in `believe()` picks one player out of all the others as the one that was copied. So the truth paid for that choice: it is right in one deal of several. A made-up copy was weighed by its card alone and named its player for free. The same happened with "crew who misspeak". A liar was also taken to pick any kind of card equally often, while `play.ts` draws by how many the round has.

## Fix

`madeUp` in `think.ts` says how often somebody who makes it up names this player and this card, in the way `play.ts` does it. It is used in all the places where a told copy is weighed.

## Key Insight

**When the truth has to be about one of several, a lie has to pay for picking one too.** The check takes a minute and needs no rounds: lay out a table by hand, add a claim that nobody can check, and belief must stay where it was. Add one that checks out, and it must not rise. Work one small table out on paper when it doesn't.

If you change how machines lie in `play.ts`, change the weight in `think.ts` with it. They describe the same thing twice.

## Also Applies To

Any new story with a free choice in it: whom, which vat, which two. And the tests of belief: six of nine faults planted there turned nothing red at first, because each test laid out a table that other evidence had already settled. Plant the fault, and see it go red.
