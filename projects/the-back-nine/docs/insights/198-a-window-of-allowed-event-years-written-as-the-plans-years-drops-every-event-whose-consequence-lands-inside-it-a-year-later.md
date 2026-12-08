---
title: A window of allowed event years written as "the plan's years" drops every event whose consequence lands inside the window a year later — a home sale's year starts at the plan's first year, so a home that closed the calendar year before cannot be entered, while the tax on its gain is paid in the plan's first year (about $80,000 on a $1.1M North Carolina sale, never counted; rosy)
date: 2026-11-29
phase: gap 5 (one-time money in), the home-sale half's whole-file review (b9-12, 2026-11-29, `23a97c8b`)
modules: [src/intake/intakeMap.ts, src/intake/oneTimeInflow.ts, src/store/staleness.ts]
tags: [time-window, year-range, lagged-consequence, tax-paid-next-year, prior-year-event, home-sale, oneTimeYearRange, buildHomeSale, plan-first-year, rosy-direction, calm-but-wrong, irmaa-lookback, time-and-frames, whole-file-review, D7, tier-0, dated-input, two-clocks, act-window, sincePlanBuilt, viewer-clock, medicare-step-card, entered-income, disagreeing-clocks]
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

## Extended (2026-12-08, b9-cloud-27's Medicare step card): a lagged consequence runs on two clocks, the lag and the window the household can still act in

Health Care's Medicare step card quoted the anchor year's own income and room, while that year's premium bill is judged
on income from two years before. `6f20fda` (council `wf_5bb94d33-81d`, 8/10) prints
`max(the anchor's year − the look-back, the plan's first year)`, and `5caf566` moved that floor to the viewer's own year
(`startCalendarYear + sincePlanBuilt`): the first income year a bill judges that the household can still change. So the
printed year is the later of two clocks, the lag and the window in which the household can act, never before the plan's
first year nor before today.

The lag alone was the register's shape (a), an engine wire field carrying the income the bill is set on, and the entry
had called it forced. On every all-65+ household it would have printed the ENTERED 2024 income as "the plan expects";
the council's Hawk vetoed it. And the one branch where the two clocks disagree, Medicare in the plan's second year
(the 64/62 case: the printed year clamps to 2026, never the entered 2025, and meets the 2028 bill, not the anchor's
2027), was reached by no seed. Two planted faults (the sentence naming the anchor's year; the clamp undone) passed the
whole suite until review `wf_b96c35ef-bd1` asked, and `59675f7` pinned that branch.

**What it adds to the lesson above.** List each lagged consequence's year, and also the window in which the household can
still change its cause: from the plan's first year and the viewer's today on. A figure shown for acting on is the later
of the two clocks; one before that window is a figure the household entered or already lived, never one "the plan
expects". Then build the case where the two clocks disagree, because no seed is likely to sit there.
