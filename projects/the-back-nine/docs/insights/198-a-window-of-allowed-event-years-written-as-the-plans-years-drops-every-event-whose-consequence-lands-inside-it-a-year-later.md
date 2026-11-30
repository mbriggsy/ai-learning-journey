---
title: A window of allowed event years written as "the plan's years" drops every event whose consequence lands inside the window a year later — a home sale's year starts at the plan's first year, so a home that closed the calendar year before cannot be entered, while the tax on its gain is paid in the plan's first year (about $80,000 on a $1.1M North Carolina sale, never counted; rosy)
date: 2026-11-29
phase: gap 5 (one-time money in), the home-sale half's whole-file review (b9-12, 2026-11-29, `23a97c8b`)
modules: [src/intake/intakeMap.ts, src/intake/oneTimeInflow.ts, src/store/staleness.ts]
tags: [time-window, year-range, lagged-consequence, tax-paid-next-year, prior-year-event, home-sale, oneTimeYearRange, buildHomeSale, plan-first-year, rosy-direction, calm-but-wrong, irmaa-lookback, time-and-frames, whole-file-review, D7, tier-0, dated-input]
---

## Problem

The home-sale half's review (its time-and-frames adversary) found that a sale's year runs from the plan's first year:
`oneTimeYearRange` in `src/intake/intakeMap.ts`, and `buildHomeSale`'s range refusal in `src/intake/oneTimeInflow.ts`
("The year it closes is X or later, from this plan’s first year on."). So a home that closed in the year before the
plan's first year (a plan built in February 2026 for a sale closed in November 2025) cannot be entered. Its money is
already in the balances the household types. But the tax on its gain is paid after that year ends, in the plan's first
year, and nothing in the plan charges it. Worked by hand: a couple's North Carolina main home, $1,100,000 after costs,
$250,000 paid, about $350,000 taxed: about $52,500 federal, $13,300 surtax and $14,900 North Carolina, so about
$80,000 paid in April 2026 out of balances the run counts as free to spend. The higher income also raises the Medicare
surcharge two years on, which the run never sees.

## Root Cause

The range was written from the engine's side. An inflow is a cash event, the engine's years are the plan's years, so
the event's years were set to the plan's years. But a sale has two dated effects: the money, in the sale's year, and
the tax, paid after that year ends. The window was set for the first and cut off the second. The code already knew the
lag: the staleness rule (`src/store/staleness.ts`, KTD11) says "the tax on a year's gain is paid after that year ends",
and the year range never read it.

## Fix

Not built yet. Filed Tier 0 in `docs/backlog.md` ("A home sold the year before the plan's first year has no place on
the plan…") with its prescription: let a sale's year be the year before the plan's first, closed only (its money
already in the balances), charge its tax in year 0 as a cash need (the household's own figure, or the gain priced
alone with a line that it can read low), and feed the gain into the surcharge's look-back for the plan's second year,
never into year 0's own income. Its negative: never date the prior-year sale into year 0 as an ordinary sale.

## Key Insight

For every dated input, list each consequence and the year it lands, not only the event's own year. Where a consequence
lags its event (a tax paid the year after, a surcharge that reads income from two years before, a payment due after the
year of its trigger), the window of allowed event years must reach back far enough to admit every event whose lagged
consequence still lands inside the plan. A range written as "the plan's years" is right for the event and silently
drops its tail.

## Also Applies To

- Any income in the year before the plan whose tax is still owed: a large Roth conversion, a sale of investments (the
  register entry names both).
- The Medicare surcharge's two-year look-back: the plan's first two years' surcharges read income from before the plan
  starts ([[139]]: judge each year in its own frame).
- [[193]]: the balances' save year is the other date a one-time item is judged against. Both are clocks the household's
  entries sit on, and each needs its consequences listed by year.
