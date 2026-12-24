---
title: A stored rate's unit is a fact no range check can see — gap 4's draft plan stored a line's growth (0 to 15) and a loan's rate (0 to 30) as percents while the app's percent box saves a fraction, so a typed 5 would be saved as 0.05, pass the 0-to-15 check, and run the line at 0.05% a year and the loan at almost no interest, rosy and silent
date: 2026-11-27
phase: The RightCapital mandate, gap 4 (spending lines that repeat or change at their own rate): the plan's deepening, the saved-data reader (b9-13, before the plan's first commit `b3a68293`)
modules: [src/shared/spendingBounds.ts, src/shared/model.ts, src/intake/moneyFormat.ts, src/shared/scenarioCodec.ts, src/budget/budgetModel.ts, src/ui/screens/profile/drawers/__tests__/livingLineRepeatRate.test.tsx]
tags: [units, percent-vs-fraction, rate, growthRate, interestRate, growthPct, parsePercent, PercentInput, colaPct, range-check-blind, codec, spendingBounds, single-bounds-module, docblock, end-to-end-test, rosy-direction, calm-but-wrong, plan-deepening, loan, sentinel, zero-means-same, rounding, snap, nan-staging, lineChangeOf, period, monthly-vs-yearly, times-12, pia, social-security, statement-figure, field-name, app-print, print-on-seeds-first, stress-test, sizeBase]
---

## Problem

Gap 4's draft plan, before its first commit, stored a spending line's yearly growth as `growthPct`, 0 to 15, and a
loan's interest rate as 0 to 30, both in percent. The app's percent box (the kit's `PercentInput`, through
`parsePercent`, `src/intake/moneyFormat.ts:45-51`) saves a fraction: a typed "5" becomes 0.05, the same unit `colaPct`
uses for an income's yearly raise. Built as drafted, a typed 5% would be saved as 0.05, pass the 0-to-15 check, and be
read by the engine as 0.05% a year: a line that barely rises, so its real cost shrinks as prices climb, and a loan that
charges almost no interest. Both are rosy, and nothing would say a word. The deepening's saved-data reader caught it.

## Root Cause

A unit lives in the writer's head, not in the number. A range check compares a number with two bounds and cannot know
which unit the writer meant. Here the overlap ran one way: every fraction a typed rate can make (0 to 0.15) sits inside
a percent range of 0 to 15, so every mix-up in that direction passes. The codec checks shape and range only, and the
confidence fan cannot flag a wrong fixed rate either ([[050]]), so nothing further along would catch it.

## Fix

The plan names one unit, the fraction (0.05 means 5%), in each field's decision (KTD4 for `growthRate`, KTD7 for the
loan's `interestRate`) and in the field's own docblock (`src/shared/model.ts:1154-1160`). The bounds live in one cited
module, `src/shared/spendingBounds.ts`, written as the literals `parsePercent` makes (`parsePercent('15') === 0.15`), and
every check reads it: the codec, `validateBudgetItems` and the Living drawer. An end-to-end test types "5" into the
drawer and follows it to the engine: saved as 0.05, priced at sim year 10 as 1.05^10 divided by prices' growth
(`src/ui/screens/profile/drawers/__tests__/livingLineRepeatRate.test.tsx:81-93`). The loan's bound (a fraction, at most
0.30) and its typed-percent-to-monthly-rate test wait for the loan half, deferred until a plan needs a loan.

> **Out of date (corrected 2026-12-09):** the loan's bound landed with gap 4's U14 (`86c96e0b`, schema version 14). It
> lives in `src/shared/spendingBounds.ts`'s `INTEREST_RATE_MIN` and `INTEREST_RATE_MAX`. The typed-percent-to-monthly-rate
> test is the loan drawer's (the plan's U7).

## Key Insight

When a field holds a rate, its unit is a fact the codec cannot check, so write it down where every writer and reader
looks: the field's decision and its docblock, in the unit the input already produces. Here the fraction also has the
safer range, because it refuses the other unit's numbers: under a fraction ceiling of 0.15, any rate of 1% or more
written as a whole percent fails; under a percent ceiling of 15, every fraction passes. Keep the bounds in one module
every check reads, and prove the unit with one test that starts at the typed text and ends at the factor the engine
uses. A test that builds the saved record by hand assumes the unit it should be proving.

## Also Applies To

- The loan half when it is built: `interestRate` as a fraction, typed percent to monthly rate end to end (the plan's
  KTD7 and U7).
- Any future rate, share or ratio field: a fee, a return assumption, a withdrawal rate, a survivor percentage.
- [[050]]: the same family, the range gate as the only defense for a fixed rate; this is the half a range gate cannot do.
- [[046]]: finiteness is not range; here, range is not unit.

## Extended (2026-11-28, b9-3, gap 4's leftover (e)): a value that also stands for another answer can never be a rounding result

The same field's 0 is a sentinel. A line's `growthRate` of 0 means "stays the same dollar amount", not "goes up by 0%"
(`lineChangeOf` in `src/intake/budgetForm.ts`: absent goes up with prices, 0 stays the same, anything else is the
household's own rate). Snapping a typed 0.001% to the box's two decimals would have saved 0, flipped the line to "stays
the same dollar amount" and hidden its percent box. A positive rate under the box's grain now stages NaN, which the
validator refuses in words ("Type how much it goes up each year…"), while a rate the box can show saves as shown
("15.004" saves as 15%).

What it adds: a unit is one meaning a range check cannot see, and a sentinel is another. Before snapping, rounding or
defaulting a field, check whether the value it could land on stands for a different choice.

## Extended (2026-12-10, b9-64, `6e2c4793a`): a stored dollar figure's period is a unit too, and a new line takes it from the app's own print, never the field's name

Stress Test's Social Security size line (`sizeBase` in `src/ui/screens/retirement/stressView.ts`) first printed
"$28,000 and $22,000 a month" on `health`. A person's `pia` in the draft is a year's benefit: the intake asks the
monthly statement figure and stores it times 12, and the field's docblock in `src/shared/model.ts` says so ("Annual real
Primary Insurance Amount … stored ×12 from the monthly entry"). The line read the field as its name suggests, a monthly
statement figure. A scratch test that printed every new line on six seeds showed it before any expected string was
written; unit strings written from the same reading would have pinned the wrong unit. The line now divides by 12, as
Profile and the re-entry gate print the figure (`p.pia / 12`), and `StressBases.statementFigures` in
`src/intake/stress.ts` says "AS STORED: a year's benefit". On `health` it reads "Your statement figures at full
retirement age, $2,333 and $1,833 a month, become about $1,867 and $1,467."

What it adds: a dollar figure has a period, and like a rate's unit no range check sees it. Here the docblock already
said "annual" and the writer still went by the name. Before quoting a stored figure, find where the app already prints
it to the household and take the unit from that print. And print a new line on real seeds before writing any expected
string: a test written from the same reading pins the same mistake.
