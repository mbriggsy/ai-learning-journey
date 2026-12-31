---
title: "A search finds the lucky ones, and whatever you forgot to forbid"
date: 2026-12-31
modules: [sim/pool.mjs, sim/gary.mjs, sim/write-mixes.ts]
tags: [practice-games, statistics, mixes, testing]
---

## Problem

The practice games looked at about a hundred card mixes a table size and kept what passed. Three times the winners were wrong, and nothing crashed or looked odd:
- The Quitter mixes picked for three and four players had passed once. Trained six more times, they passed 0 times out of 6.
- Every four-player Quitter mix that passed had a single Monster, so a third of its rounds had none. Another mix made one tapped vat mean "Monster" 85% of the time.
- "Goes out at least as often as a Regular Crew member" was compared with 0 in mixes without Regular Crew, and the search tries those first.

## Root Cause

One training of the bots lands 2 to 5 points from the next. Look at enough mixes and some pass by luck, and those are what a search returns. It also returns whatever no limit forbids.

## Fix

Three trainings, averaged. A limit for each flaw the winners shared (`noMonsterDealt`, `vatTell`). The Quitter is compared with every crew card. The search and the final choice rank by the same number.

## Key Insight

**Measure what a search picked again, with other seeds, and look at what the winners have in common.** If it isn't something you asked for, a limit is missing. For each limit, find one mix that fails it, or it may not be a limit.

A port is proven by its old results: the JavaScript program gave the C++ one's numbers back (13 of 41 to the digit, the worst 1.8 points off) before it was trusted with a new card.
