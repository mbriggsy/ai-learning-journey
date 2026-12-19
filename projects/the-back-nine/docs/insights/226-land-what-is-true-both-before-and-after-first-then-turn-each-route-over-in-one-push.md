---
title: "Land what is true both before and after first, then turn each route over in one push: the ruled build order would have left your plan's ring at 9 beside Recommended's 7 until the what-if unit landed"
date: 2026-12-19
phase: The headline on the spending style, the plan (b9-117, `1a48ea6cd`)
modules: [docs/plans/features/headline-spending-style-build-spec.md]
tags: [build-order, plan, unit-order, sequencing, half-built, contradiction, between-commits, main, trunk, flip, true-both-ways, sentence-sort, changeover, one-push, rings, what-if, recommended, spending-style, guardrails]
---

## Problem

The main count and date were to start following the household's spending style, on every page. The ruling listed the build
in natural pieces: the retired route's headline, then the still-working date, then the what-ifs, then the page sentences.

Each piece was sound and the end was right. The middle was not. After the first piece, the plan's ring would read 9 with
the style beside Recommended's 7 without it. After the second, a ring stopping in 2033 would stand beside a what-if
stopping in 2035. Work lands straight on main, so main would have contradicted itself until the third piece landed.

## Root Cause

The order followed the code's parts, not what a reader sees at once. Two figures that stand side by side belong to one
change, even when different files make them. A list of units shows what each one builds on. It does not show whether every
page is true after each unit.

## Fix

The plan sorted the sentences the change touched by one question: is the new wording also true today?

- **True both ways** went first. These are sentences that could be written to hold before and after, such as a line that
  names which year a table uses. They landed early and changed no figure.
- **True only after** went into two flips, one for the retired route and one for the still-working route. Each flip moved
  all of its rings, and its two units were built as separate commits and pushed together.

The order of work changed. No ruled word did.

## Key Insight

When a change alters what a figure means, read the page as it would stand after each unit. If two neighbours would
disagree, they belong in the same push. Shrink that push by first landing everything that is true both before and after.
What is left to flip is short.

## Also Applies To

- Any change of basis across pages: today's dollars against future dollars, a new year a table starts from, one person's
  figures against the couple's.
- A rename the household sees: wording that fits both names first, then the switch.
- Insight 190: units are cut by which path the build takes first. Here they are cut by what is true at each step.
