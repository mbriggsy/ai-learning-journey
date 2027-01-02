---
title: "A new answer, lever or cause makes old sentences false on pages the build never opened: once a care box could stop spending, the style chart still blamed the first death, with every figure right and every test green"
date: 2027-01-02
phase: The build menu (long-term care's boxes, income you don't spend, a purchase as a what-if, 2026-12-24) and the typed stops (2027-01-01)
modules: [src/ui/copy.ts, src/ui/screens/retirement/ruleChartView.ts, src/ui/screens/retirement/probabilityView.ts, src/ui/screens/retirement/savingsView.ts, src/ui/workbench/pinnedLines.ts]
tags: [copy, stale-sentence, old-sentence, new-answer, new-lever, new-cause, cause-of-a-figure, sentence-picker, gate, what-it-denies, search-the-copy, words-read, with-and-without, sentence-diff, dev-households, string-walk, datesIn, hidden-reserve, reserveForms, one-of-two, no-date, after-a-rebase, other-pages]
---

## Problem

Three builds had right figures and false words on pages they had not touched. No test failed; a fresh reader or the next merge
found each one.

- **A new cause.** A box can stop a couple's retirement expenses once everyone still living is in a care home (`a5a96d906`). The
  style chart still explained that year's drop by the first death, or by a budget line that had ended. Probability said "still
  living" of a group that left the stopped futures out.
- **A new answer.** Income left over in years no one works can go into savings (`6c1061085`). Savings still said "There are no
  deposits this year", and Blueprint "Nothing goes in once work has stopped". Retirement Details and Cash Flows had lines like
  them.
- **A new lever.** A what-if can add a purchase (`4ccfac58d`). A code comment from the same night said no what-if changes a
  purchase, "so your plan's answer speaks for both halves", and the code under it did just that.

## Root Cause

Each old sentence was true of everything the app could do when it was written. The fault sits in the code that picks the
sentence: it tests the facts that used to be enough, and the new thing adds a state it can't see. A builder opens the pages the
build changed. The false sentences are on the others.

## Fix

The code that picks the sentence learned the new fact (the chart names care and its year; the half whose what-if adds the
purchase says so), or the sentence was narrowed to what stays true ("no deposits from pay").

## Key Insight

A feature is done when it has also been searched for what it made false. Each of these finds what the others miss:

1. **Search the copy and the comments for what the new thing denies** ("no", "nothing", "only", "never"), and for every sentence
   that gives a cause for a figure it moves. Search again after each rebase: a neighbour's new sentence can be the false one.
2. **Print the sentences that differ.** A small script composes each page on every dev household with and without the change and
   writes out only those; it took four seconds. Ask of each: for which plans does it print, and is it true for all of them? The
   usual faults are one of two people, a couple still working, and a plan with no date. It can't show an old sentence that
   should have changed and didn't.
3. **Walk every string when a whole word goes false.** A plan with its stops entered has no date to find, so a test walks every
   string a page's view holds and fails on any word about a date (`datesIn`, `e2694716f`). It found the hidden copies that hold
   the answer box's room, which no list of readers had named.

Before calling a sentence the odd one out, read how the app already uses its words: "you keep" on a home sale's card means what
is left after the loan, so the other sentence was the wrong one (`faf8c0619`).

## Also Applies To

- [[018]]'s 2026-12-09 extension: the "B9 doesn't count this yet" lines a feature closes, the same debt for one kind of sentence.
- [[101]]: a sentence must be true of every household its predicate reaches. A new feature makes that set larger.
