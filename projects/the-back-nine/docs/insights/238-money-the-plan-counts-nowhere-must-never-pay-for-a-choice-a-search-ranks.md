---
title: "A larger pension made the money last in fewer futures, and the first cure made a Roth conversion's tax look free, so the search picked $178,917 a year where the charged run picks $87,376: both times a floor had dropped money without a word"
date: 2027-01-02
phase: Income a retired year does not spend (pricing-ledger row 29, solver 34; `708be7563`, `b7f192635`)
modules: [src/engine/taxOverlay.ts, src/engine/simulate.ts, src/engine/__tests__/incomeAboveSpending.test.ts, docs/plans/features/retired-income-left-build-spec.md, docs/architecture.md]
tags: [floor-at-zero, dropped-money, free-tax, roth-conversion, optimizer, ranking, search, solver, income-above-spending, pension, surpluswidest, conservation, money-in-money-out, cash-balance, bill, which-balance-falls, set-withdrawal, suite-green, large-figure]
---

## Problem

Two wrong answers came from one place, one after the other.

- On a made-up couple (`datetwostops`), a new income of $144,000 a year from age 65 took the odds from 87 to 67 in 100. More money
  coming in made the plan worse.
- The cure let that income pay the year's bills first. Then the strategy search began to like Roth conversions too much. On
  `surpluswidest` it picked $178,917 a year. With the conversion's tax charged to savings, it picks $87,376.

The test suite was green both times. The first fault was seen by typing a large income and reading the odds. The second was seen
by asking whether a sentence about the tax was true.

## Root Cause

In a year nobody works, the amount to draw from savings was floored at $0. Income above spending fell out at that floor, and no
balance ever held it. But the tax on that income and the year's health premiums were still drawn from savings. So each extra
dollar of income cost savings its tax and gave nothing back.

The first cure let the dropped income pay every bill of the year, a conversion's tax included. The plan still counts that income
nowhere. So paying with it lowers no balance, and the ranking saw a tax that cost nothing. A search takes as much of a free thing
as it can.

## Fix

Income above spending pays the bills the year would have with no conversion. The tax and premium a conversion adds come from
savings (`settleAt` in `taxOverlay.ts` settles the year once with no conversion, to know which is which). Where no savings can be
touched, before 59½, the income steps in, so the year does not read as run out. A set withdrawal is charged the same way. The tests
work one year by hand with a conversion and one without, and hold money in less money out over every retired year.

## Key Insight

For each bill a ranked choice can cause, name the balance that falls when it is paid. If no balance falls, the choice is free to
the search, and it will take too much of it. Money the plan drops, ignores or "doesn't count" must never be what pays.

A floor at zero is where money goes missing. Wherever one touches the year's cash, add up one year by hand: everything in,
everything out, and what is left by name. Then try the input at a size no test has. A bigger income, a bigger balance or a lower
bill must never make the answer worse.

## Also Applies To

- Any new choice that adds taxable income (a set withdrawal, a harvested gain, a sale): test it on a couple whose income is above its spending.
- [[224]]: another way a ranking can like the wrong thing, by ranking on a figure the page does not print.
- [[240]]: a search leans on any fault in what it searches, and that is how you can see the fault.
