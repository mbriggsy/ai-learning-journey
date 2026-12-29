---
title: "A decoy that is fair on average gives people away in a single round"
date: 2026-12-29
modules: [src/game/questions.ts, test/views.test.ts]
tags: [leaks, decoys, hidden-information, testing]
---

## Problem

Every phone taps at night. Cards with nothing to choose get a harmless question of the same shape: one player, two players, one vat, two vats. The shape was picked from all of them at random. In 31% to 54% of rounds, some phone was asked for a shape that **no card in that round could cause**. Two players tapped, no Swap Tech on the TV's list: that person sleeps. Some of them were Monsters.

## Root Cause

The decoy was compared with the whole game. A neighbor compares it with the card list on the TV. The test had the same mistake: it pooled hundreds of rounds, and over all of them the shapes matched.

## Fix

`questionFor()` chooses among the questions this round's cards could really ask, one turn per card. So one vat comes up twice as often when both a Monster and the Chief could be behind it. The test runs every mix the game deals, one at a time.

## Key Insight

**A decoy must be believable to someone who knows everything public right now.** Check it against the public facts of one round, never against an average.
