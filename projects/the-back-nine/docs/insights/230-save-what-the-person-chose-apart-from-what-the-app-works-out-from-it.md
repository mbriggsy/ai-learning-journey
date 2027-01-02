---
title: "A kept strategy said \"Your numbers have changed since then\" on a plan nobody had touched, and a stored county price was about to go stale four ways: a figure the app works out was mixed with what the person chose"
date: 2027-01-02
phase: his sit-down's county prices (b9-152, 2026-12-21) and the kept recommendation (2026-12-24)
modules: [src/intake/marketplaceFigures.ts, src/shared/model.ts, src/store/savedRecommendation.ts, src/engine/solver/solverCodeVersion.ts]
tags: [saved-field, derived-value, stale-figure, marker, marketplaceArea, county-price, fingerprint, numbersCause, inputs-unknown, false-blame, cause, tax-tables, new-year, solverCodeVersion, savedRecommendation, calm-but-wrong]
---

## Problem

1. **A price about to be stored.** The household picks a county, and the app fills in its marketplace prices. The plan was
   to save those prices with a mark that said "this one is the app's". Mapping it first found four things that make the
   saved price wrong with nothing to say so: a new year, a corrected birth year, a move, and next year's price list.
2. **A false cause.** A strategy the household had kept said "Your numbers have changed since then" on a plan nobody had
   touched. It happened to every strategy kept before the 2027 tax figures went in.

## Root Cause

Both put a choice and a figure worked out from it in one place. A worked-out figure has inputs of its own, and they move
without the person. In the second case one fingerprint covered the household's entries and the list of strategies tried.
The conversion amounts in that list follow the tax tables, so new tables changed the fingerprint. One string that differs
can't say which half moved.

## Fix

- `7ad34501a` saves the county alone (`health.marketplaceArea`). One module, `src/intake/marketplaceFigures.ts`, works the
  price out each time it is read. A typed price wins, and a blank beside a county means the app's price. All four ways to
  go stale went, and the mark with them.
- `c9fdf718d` blames their numbers only where nothing of the app's own moved (`numbersCause`). Kept strategies hold only
  the one string, so it reads the version and the table dates saved beside it. Where one of those moved, the card says
  what moved, then "B9 can’t tell whether your numbers have changed too."

The second cure leans on every table having a date or a version of its own. One that moves without either would bring the
false sentence back, so the rule for raising `SOLVER_CODE_VERSION` now names everything the run is built from.

## Key Insight

For each new saved field, list what its value depends on. If any of it can change without the person, save the choice and
work the value out at every read, through one function.

A check that must say WHY something changed needs two records: what the person entered, and what the app made from it. With
only one, it may say that something changed. It may name a cause only after ruling the other out, and where both could have
moved, "can't tell" is the true answer.

## Also Applies To

- [[096]]: a fingerprint covers only what it is given. This is the other side: it also moves with everything it is given.
- [[101]]: a warning must hold for every cause that can raise it, not only for the one its author had in mind.
- A record of what was shown on a day is different: it keeps the figures, and the date they were true.
