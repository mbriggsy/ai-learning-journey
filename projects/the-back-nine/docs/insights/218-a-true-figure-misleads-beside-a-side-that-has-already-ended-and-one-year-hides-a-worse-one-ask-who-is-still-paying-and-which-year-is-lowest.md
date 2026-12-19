---
title: "A true figure misleads beside a side that has already ended, and one year hides a worse one: the rule charts set Guardrails' spending beside a plan that went on paying for seven more years, then beside a plan that was out of money too, and told a span by its last year (about $47,000) while an earlier year paid nothing"
date: 2026-12-16
phase: gap 9, the year after a run-out (b9-106 to b9-111)
modules: [src/ui/screens/retirement/ruleChartView.ts, src/ui/screens/retirement/probabilityView.ts, src/ui/copy.ts, src/engine/spendingRule.ts, src/engine/simulate.ts]
tags: [comparison, same-years, over-the-same-years, run-out, after-run-out, one-side-ended, asked-vs-paid, asked, paid, dashed-line, chart-line, series-name, mark, span, last-year, lowest-year, closing-figure, council-words, state-coverage, both-out, guardrails, rule-charts, fact-3, rosy, calm-but-wrong, cold-read, enteredLivingPaid, rdRuleTotal, blank-cell, zero-vs-blank, unpaid-loan, mortgage, loan-column, paid-off]
---

## Problem

Five lines about a spending rule and the plan as entered. Every figure was the engine's, and each misled by what stood
beside it or by what it left out:

- **One side's years stopped early (b9-106).** The rule ran out in 2043 and the plan as entered lasted to 2049. The key
  figure gave about $1,310,000 with Guardrails against about $1,010,000 as entered "over the same years", 2026 to 2042.
  A cold reader took it as Guardrails spending about $300,000 more. The plan as entered went on paying for seven more
  years, $360,500 (`cc34cead6`).
- **A line drew what was asked after the payer was broke (b9-110).** On shipped rough charts the dashed "Living spending
  as entered" ran on at $51,500 a year for the six years from that plan's run-out. It paid $18,371 in the first and about
  $12,000 a year after. The sentence under the chart already gave paid dollars. Four seats of six caught the line, on
  the second cold read (`a0d20515a`).
- **A council's exact words, used in a state it was not shown (b9-110).** "With Guardrails about $12,000 in 2049, where
  you entered $51,500" is true where the plan as entered lasts. Where both had run out it set what one side paid beside
  what the other had only asked for. Both paid the same that year, to the dollar, in 137 of 139 such lanes, so it read
  as a loss Guardrails caused.
- **The same pair on another page (b9-111's review, high).** Fact 3 set about $11,400 paid beside "where your plan spends
  about $51,500". On `budgetguardrails` as shipped, the plan as entered was out of money too in all 647 of those years
  (fixed in `0f5aebeb1`).
- **A span told by its last year (b9-111's review, high).** A household out of money in 2031, its pension starting later,
  read "about $47,000 in 2056 either way". Its 2032 paid nothing (fixed in `33b93e7f6`).

## Root Cause

Each check asked "is this figure true?" and stopped. A comparison also claims that its two sides are the same kind of
figure over the same stretch. A run-out breaks that without a sign on the page: from that year "what your plan spends"
is only what it asked for, and a window cut at one side's run-out leaves out years the other side still pays. One year
standing for a span claims the other years are like it, and an income that starts late makes the last year the best one.

## Fix

- The engine now carries what each side paid in every year to the plan's end (`Distribution.enteredLivingPaid` and the
  two later-year lists), so both sides are priced over the whole plan.
- The dashed line draws what was paid from the run-out year on, with a round mark on that year named in the legend and in
  a note under the chart.
- Where both sides are out, the sentence gives both paid figures, or "either way" where they print alike. Fact 3 counts
  how many of its years find the plan as entered out of money too.
- Where a later year pays less than the last one, the line names the lowest year, and the years that leave nothing.
- The register's NEGATIVEs on the Tier 0 *After a future's money runs out…* hold the bans.

> **Out of date (corrected 2026-12-17):** the line no longer names those years. Since `58e378d56` the charts draw every
> year to the plan's last, and the line closes on the last year with the lowest figure before it. The current close lives
> in `ruleLowClause` and `ruleNothingWhy` (`src/ui/copy.ts`).

## Key Insight

**Before two figures share a sentence or a chart, ask of each side: is it still paying in these years, and is this what
it paid or what it asked for? Before one year speaks for a span, ask: is there a worse one?**

- Where an event ends one side's window, say what the other side does after it, or say that the comparison stops there.
- When a figure changes from asked to paid, change every mark that draws it, and say on the chart where the meaning
  turns. A reader believes the line over the paragraph.
- Words a council ruled are true in the states its facts covered. List the other states the slot prints in (one side
  out, the other out, both out, neither) and check the words in each before building.

## Also Applies To

- [[175]]: there a window shared as a minimum cut every run's total. Here the window was stated and true, and the part
  left out was still the story.
- [[160]]: a line's meaning is set by what renders beside it. This is that law for figures whose sides can end.
- [[078]]: the pair fixed on the rule charts was still on Probability a day later. Look for the meaning, not the slot.
- [[169]]: a chart's options are not its picture. Here the words were right and the picture was not.
- A what-if that sells, retires or dies in another year than the plan; any total "over the years shown"; any "in 2056"
  that closes a line about many years.

## Extended (2026-12-19): a blank after a row of payments reads as paid off

The plan for a year table that runs on past the run-out (b9-114) left the loan column blank wherever nothing was paid. A
reviewer ran a household with a $300,000 mortgage through the engine: it owed $22,350 in 2032, and about $20,000 or more in
each of the next three years, and paid none of it. Its four cells would have been blank, under a standing note that the
payment shrinks "until the loan is paid off". It would have read as a mortgage that was gone. The plan now prints 0 in those
years with a note that the payment went unpaid, and drops "until the loan is paid off" there.

What it adds: a blank says "nothing owed". Where something was owed and not paid, print the 0, say what went unpaid, and
re-read any standing note that explains why the figures stop.
