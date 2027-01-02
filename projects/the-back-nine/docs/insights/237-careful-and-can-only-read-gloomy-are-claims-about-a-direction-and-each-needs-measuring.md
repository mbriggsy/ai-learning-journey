---
title: "Three times a gap was called the careful side, and three times it was not: one made-up couple hid the sign, a rare case was the usual one, and a \"miss\" moved four things of which only one failed safe"
date: 2027-01-02
phase: Deaths before 65 (`33b787f0a`, `1324614da`), a loan nobody could pay off early (`8058c3406`, `2f68d29c6`), the typed stops' plan (`87fce8af3`)
modules: [docs/backlog.md, docs/plans/features/unpaid-loan.md, docs/plans/features/typed-stop-ages.md, src/engine/simulate.ts, src/engine/dateSearch.ts, src/engine/healthcareStreams.ts]
tags: [direction, sign, careful-side, conservative, gloomy, rosy, calm-but-wrong, one-household, savings-level, move-the-savings, early-death, mortality, one-pay, early-payoff, partial-payment, how-often, part-year, year-gate, pay-gate, cost-gate, plan-sentence, blind-readers, decompose, lean]
---

## Problem

- **Deaths before 65.** The engine let nobody die before 65. On a made-up couple with one pay and $1,700,000 saved, adding those
  deaths raised the odds a little, 86.57 to 86.88 in 100. So leaving them out read "a little too gloomy", and nothing was built.
  Then only the savings were cut, to $1,190,000. The same change now lowered the odds, 86.10 to 84.90, and the couple's date, ten
  years out, was gone. For them the app had been reading too good.
- **A loan's early payoff.** When the money ran out before a planned payoff, the loan had vanished. The fix counted a payoff made
  only in part as nothing, and called that the careful side. Measured, a large payoff often empties the savings itself: 938 of
  1,000 futures in one made-up plan, with most of the balance paid. The "careful" rule charged 19 more years of payments on a loan
  with 5 left.
- **A year worked in part.** The plan for typed stops told its builder that a year gate missed "reads gloomy, never rosy". That
  was true of the pay gate alone. The same change moves costs, cover and Medicare's income too. On the plan's own example, a cost
  gate missed charged $72,000 where the year costs $82,500.

## Root Cause

Each direction came from looking at one thing: one household, one guess at how often a payoff is paid in part, one term of a
change with four. A lean has no sign of its own. It depends on the household, on how often the case comes up, and on which part
of the change you look at. And the word "careful" stops the looking: the plan's sentence told its builder there was nothing to test.

## Fix

- The early deaths were measured again at three savings levels and five survivor shares. The register entry (*Nobody in the model
  can die before 65…*) has the tables and says what decides the sign: how many years of one pay the plan still counts on.
- What the last savings paid now comes off the loan (`2f68d29c6`), so its payments end that much sooner.
- All three blind readers of the plan found the sentence. It now says a missed pay gate reads gloomy and a missed cost, cover or
  income gate reads rosy, and asks for a test line for each.

## Key Insight

"Careful", "conservative" and "can only read gloomy" are findings, not comforts. Measure before writing one:

1. **Move the savings.** Run the couple at a comfortable level and at one where the date is in doubt. A couple tuned to a
   comfortable date hides the sign.
2. **Count the case.** The side you call careful is chosen for a rare event. If it is the usual one, the careful side is the error.
3. **Take the change apart.** List every term it moves (pay, costs, cover, tax, a figure read two years later) and give each its own
   sign. One name for the whole is a guess.

## Also Applies To

- [[236]]: the same habit in "never" and "rare".
- [[143]]: list every channel a change reaches before giving its size.
- A "where it still leans" table in any plan: each row needs its measurement, not its adjective.
