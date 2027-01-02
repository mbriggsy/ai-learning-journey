---
title: "A plan built in 2027 would have compared 2027-dollar income with 2026-dollar tax lines, and every family of figures had to move together: one test proved the move, because it is the same plan in other units"
date: 2027-01-02
phase: The plan's own dollars (`2f3773f5b`), before the printed 2027 figures
modules: [src/engine/priceIndex.ts, src/engine/taxCore.ts, src/engine/healthOverlay.ts, src/engine/payrollTax.ts, src/engine/__tests__/planYearFrame.test.ts, src/intake/__tests__/planYearLimits.test.ts]
tags: [units, change-of-units, scaling, price-frame, real-dollars, anchor-year, base-year, plan-year, new-year, frameDollarsPer, priceShiftFor, metamorphic-test, no-expected-figure, frozen-line, statutory-line, deposit-limit, legal-limit, external-fixture, every-family]
---

## Problem

A household types its figures in the dollars of its plan's first year. Every law figure in the engine sat in 2026 dollars. For a
plan built in 2027 the two no longer matched: tax lines about 2.4% too low, which is harsh, and Medicare's premium about 2.4% too
low, which is rosy. From January 1 every new plan would be one.

The cure touches brackets, deductions, gains lines, the poverty line, Medicare, payroll tax and the earnings test. An expected
figure by hand for each family and year is a long list, and a family left out would look like a small, believable difference.

## Root Cause

The price level had one fixed starting year, and "today's dollars" meant that year to the engine and the plan's own first year to
the household. While both were 2026, nothing could show it.

## Fix

One rule in `priceIndex.ts`: a run's dollars are those of the plan's first year, or 2026 if that is later. Every price read counts from there.

The proof is a change of units. A plan built in 2027 and one built in 2026 describe the same law in two kinds of dollars, and one
2026 dollar is 1.0241 of the 2027 ones. So for each calendar year:

- every line in the 2027 plan is 1.0241 times the 2026 plan's line;
- every tax, on amounts 1.0241 times as large, is 1.0241 times the 2026 plan's tax;
- a line the law never raises reads exactly as printed in the plan's own first year.

`planYearFrame.test.ts` runs that over the income tax, payroll tax, poverty and Medicare figures. The 1.0241 is typed from the
Trustees' printed rate, never read from the code under test.

The units test passed with one real fault beside it. The build had scaled the deposit limits too, and a fresh reader caught it:
the screens call that figure the legal limit, so it must be the printed one. `planYearLimits.test.ts` holds those apart.

## Key Insight

When a change is about whose dollars a figure is in, don't check the figures one by one. Change the units of the whole problem and
ask for the same answer in the new units. One test covers every family you run through it, types almost no expected figures, and a
family left behind stands out at once.

It can't tell you what should move. First sort the figures: those of the law that follow prices, those the law holds still, those a
page promises as printed, and those the household typed. Only the first kind simply scales. Then anchor the test with a few printed
figures in their own year, or both sides can share one mistake.

## Also Applies To

- Any move between dollars of today and dollars of the year, monthly and yearly figures, or one person's share and the couple's.
- [[212]]: pass the frame as a required argument, so typecheck lists the readers.
- [[023]]: an outside figure checks the arithmetic, never which rule was chosen. Sorting the figures is choosing the rule.
