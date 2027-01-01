---
title: "A rule that made liars look honest became a lie detector for anybody who could set it off"
date: 2027-01-01
modules: [src/bots/play.ts]
tags: [bots, lying, leak, tells, copycat, clone, superfan, fishing, follow, secret]
---

## Problem

Somebody says "I was dealt the Copycat. I copied Decaf's card: the Chief." An honest Decaf was dealt the Chief and says so. So a lying Decaf was taught to say "the Chief" too, or the two would clash and both be caught. The marks were fine.

But a person can say that sentence too, with any card they like, before Decaf has spoken:
- A person who was dealt a Monster found the Superfan that way 429 of 429 times. The rules never tell them who that is.
- "I copied your card: the Clone" made a liar answer "The other one is you". That person knows it is false. It caught 96 of 338 liars at four seats, and never an honest machine.

## Root Cause

The rule was checked against what the table hears, and there it looks honest. It was never checked against what the one who sets it off knows. They know that their own claim is false, so whoever agrees with it lies.

## Fix

A liar follows such a claim only after another machine, or after somebody it met at the Monsters' meeting, who really may have copied it. The Superfan sees the Monsters and isn't at that meeting, so it doesn't follow them either. After anybody else a liar tells a story as if nothing had been said. `test/think-copycat.test.ts` has both cases.

## Key Insight

**For each rule that reacts to what somebody said, ask: who can say that on purpose, and what do they know that the table doesn't?** If they know their words are false, then whoever agrees with them is a liar. Insight 020 is about habits the whole table can see. This one is about a question asked on purpose, and no count over machine-only rounds can find it, because machines never fish.

## Also Applies To

Owning up after "I took your card" (the plan allows that after one story, and has a mark for it). Anything a machine may one day say in answer to a person's claim.
