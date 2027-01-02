---
title: "A build dropped for cost and a later one were the same road under two names, and another plan spent work on a case the register had already called impossible"
date: 2027-01-02
phase: The Roth-amount revisit (b9-sitdown-4, `142333c12`) and health premiums per person (`52e384c0a`)
modules: [docs/backlog.md, docs/after-version-1.md, src/engine/taxOverlay.ts, src/engine/solver/candidates.ts, src/engine/longevity.ts]
tags: [register, backlog, search, mechanism, premise, closed-entry, dropped-build, duplicate-entry, before-designing, brief, plan-step, line-plan, fill-to-a-line, gap-fill, roster, impossible-case, death-before-65, mortality-table, rightcapital, reference-screens]
---

## Problem

Twice in one week a design started without something the register already held.

- **The Roth amount.** In October a build that gave the strategy search more dollar amounts to try was dropped: it made the
  search 73% to 242% slower on one made-up household, against a limit of 33%. In December another build taught the engine to
  convert up to a line each year (a bracket top, a Medicare line), sized inside the year loop. Its leftover was filed as a new
  entry: *The solver never proposes a line plan*. Two weeks later a revisit of the October question was about to start from
  nothing. Nobody had seen that the December build was the road the October entry asked for.
- **Premiums per person.** The brief and the plan for splitting health premiums between two people both spent work on a death
  before 65. Three plan readers let it through. No run can hold one.

## Root Cause

Each search used the feature's name. The October entry speaks of rail anchors and a roster, the December one of a line plan and
a grid. Yet the October entry's own prescription asks for an amount that follows what the household really draws, and that is
what a fill to a line does.

The second case was on file too: *Nobody in the model can die before 65* had been open since October. The plan took the death
for granted, so nobody searched for it.

## Fix

`142333c12` joined the two Roth entries: the revisit now starts by measuring line plans in the search, with the cost and the
prescription already written. What joined them was a question from outside, how RightCapital does it. The repo's own notes on
its screens had the answer: it ranks lines, never dollar amounts.

The premium split kept its handling of an early death, tested directly, and the test's name says that no run reaches it.

## Key Insight

Before designing, search the register three ways, and read closed entries as well as open ones:

- **By name**, as always.
- **By mechanism:** what the code would do, in the words of the code. "Sized inside the year loop", "fills to", the function's name.
- **By premise:** what must be true for the case to come up at all. "Dies before 65", "both still working", "no budget".

A closed entry holds a reason. When a later build removes it (here the cost: one fill to a line may stand in for dozens of
amounts), the entry is open again and nothing says so. So when a new ability lands, search the closed entries for work it
makes possible or cheaper.

## Also Applies To

- [[105]]: an entry's premise is checked in the code before its size is measured. This is the step before: find the entry.
- A question about how another tool does something: read the repo's own reference of that tool before the web.
