---
title: "A form that takes one figure two ways can save a figure nobody entered: switching from lines to one total fell back to the last saved total, $3,000 a month too low, and a tap on the unit turned a saved $500 a month into $500 a year"
date: 2027-01-02
phase: the Expenses cards of his sit-down, and the typed retirement ages (b9-150, b9-153, bi-163, b9-sitdown-39)
modules: [src/ui/screens/profile/drawers/expensesFields.ts, src/ui/screens/profile/drawers/ExpensesDrawers.tsx, src/ui/screens/profile/drawers/workingCostFields.ts, src/ui/screens/profile/drawers/WorkingCostDrawer.tsx, src/ui/screens/profile/drawers/laterStopFields.ts]
tags: [form, drawer, switch, toggle, unit, month-or-year, one-figure, line-by-line, itemize, refill, stale-seed, blank-means-none, refusal, twin-card, copied-fix, withLivingPeriod, withBoxes, listedSpending, oneFigureFromLines, switchStopWay, plannedStop, age-or-month, rosy-direction]
---

## Problem

Several drawers let a person give one figure two ways: by the month or the year, as one total or line by line, as an age
or a month and year. Each kind of switch could save a figure nobody entered.

1. **The unit.** In Retirement expenses, a tap on the spending's unit turned a saved medical figure of $500 a month into
   $500 a year. That box sits further down the drawer, so nobody saw it change.
2. **A total against its lines.** In Expenses while you work, raise a line and switch to "One figure". The box held the
   last SAVED total, $3,000 a month under the lines on screen, and Save was ready to keep it.
3. **The twin card.** Retirement expenses held fault 2 too. Its first fix copied only the refill, and three faults came
   with it: a blank box saved as "delete the list, keep no figure", a tap on the other unit cut the app's own figure to a
   twelfth, and deleting every line left a blank where Save on the list kept the total.
4. **An age against a month.** January 2030 is no age for a May birthday, so the age box has nothing true to show. And
   blank means "no stop" on that card.

A reader with fresh eyes found the first three. No test had failed on any of them.

## Root Cause

The far side of the switch was filled once, when the drawer opened, or it kept its digits while their meaning moved. "The
digits stay and the meaning moves" is right for a box somebody just typed in. It is wrong for a figure the app converted
to show, or worked out itself.

## Fix

- `8ff21b967`: `withLivingPeriod` compares each box's yearly money with the plan's. The same money is shown again in the
  new unit; typed digits stay. A unit tapped there and back answers nothing (`withBoxes`).
- `bcccff464`, `d96bf78f9`: "One figure" holds what the lines on screen come to now (`listedSpending`,
  `oneFigureFromLines`), and is blank while a line is unfinished. A figure typed there stays. A blank over saved lines is
  refused.
- `757caa11a`: `switchStopWay` shows the same stop only where that is exact, never the nearest age. Otherwise the boxes
  open blank, Save refuses and names what is kept, and switching back shows it.

## Key Insight

Before building a switch between two ways to give one figure, write down what the other side holds in each state, and what
Save would write there:

- **After an unsaved edit on this side:** worked out from the screen, never from the save.
- **When this side is unfinished, or has no exact equal:** blank, and Save refuses and says what is kept.
- **What a blank means there.** If it means "none", a Save over it deletes an answer.
- **Who put the figure there.** Digits the person typed keep their digits when the unit moves. A figure from the save or
  from the app keeps its money.

A twin that needs the same fix needs all four. Copying the one line that fills the box brings back the other three faults.

## Also Applies To

- [[180]]: a guard put in one host misses its siblings. Here the sibling got the guard, but only part of it.
- [[059]]: blank and invalid must stay two things wherever blank is a real answer.
- Any pair still to come: percent or dollars, a monthly or a yearly benefit, a date or a count of years.
