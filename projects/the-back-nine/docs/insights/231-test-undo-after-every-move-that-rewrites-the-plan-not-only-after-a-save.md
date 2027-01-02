---
title: "Undo gave the couple's plan back to the byte after every Save, and a damaged one once the plan had moved to a new year"
date: 2027-01-02
phase: the plan for the one who is left (b9-sitdown-32, 2026-12-24)
modules: [src/shared/passed.ts, src/ui/planMove.ts, src/intake/applyForOne.ts, src/ui/__tests__/passedMoves.test.ts]
tags: [undo, undoPassed, passed, savedSince, CARD_FIELDS, new-year, year-move, movedToYear, asOfYear, kept-figures, second-copy, commuting-test, plan-rewrite, spending-style, county, fresh-reader]
---

## Problem

Marking one of a couple as passed turns the plan into a plan for one person, and Undo gives the couple's plan back. The
tests pressed Undo after each card's Save, and after several, and the plan came back byte for byte.

A reader with fresh eyes moved the plan to a new year first and then pressed Undo. The couple's plan came back wrong. The
test written for it holds the cases: a budget line that starts next year, a marketplace price typed for two, a couple where
only the late one worked, and the look-back income of the late one alone. Two more needed no new year: a spending style or
a county chosen for one person stayed after Undo.

## Root Cause

The mark keeps the couple's figures that a card's Save has replaced. So Undo was built, and tested, around Saves. Moving to
a new year rewrites the plan too, and it ran by the rules for one person. The couple's kept figures were moved by a short
second copy of those rules, which knew two fields. The style and the county were missing from the list of what a Save can
replace, and that list was written out twice: once for what to keep and once for what to put back.

## Fix

`dc1b92ff7`:

- `movedToYear` now moves two plans. It undoes the mark, moves the couple's plan by the couple's own rules, moves the plan
  for one beside it, and keeps the couple's moved figures for Undo.
- One list, `CARD_FIELDS`, says which fields each card owns. The Save, Undo and the move all read it.
- The test states the law as an equality. Mark, save, move a year, then Undo must equal the couple's own plan moved a
  year, whichever of the two has passed.

## Key Insight

Undo is a promise about the whole plan, so test it after everything that can rewrite the plan. List those first: each
card's Save, the move to a new year, Apply from a what-if, and a save that is opened again. Then press Undo after each.

The strongest test needs no expected figures. Undo after a move must equal the same move made on the plan that was never
marked. That one equality covers fields nobody thought to list.

And never keep a second, shorter copy of a rule for the figures held aside. Put them back, run the real rule, and take
them out again.

## Also Applies To

- A new saved field on any of the four cards: add it to `CARD_FIELDS`. The names are plain strings, so typecheck never
  notices one that is missing.
- [[147]]: a list of a closed set typed by hand decides silently for the member it leaves out.
- [[167]]: an edit kept in one frame breaks the first time that frame moves.
- Any other way back: a what-if taken off after Apply, a restored backup, a marked plan that is unmarked.
