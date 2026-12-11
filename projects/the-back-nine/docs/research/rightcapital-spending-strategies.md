---
title: "RightCapital's market-reacting spending strategies: the rules and screens map gap 9 copies"
doc-type: research
status: current (read from RightCapital's own help pages, 2026-12-10)
created: 2026-12-10
derives-from: [docs/plans/rightcapital-map.md, docs/research/rightcapital-ui-reference.md]
sources: [the six RightCapital pages listed under "Where this comes from"]
---

# RightCapital's market-reacting spending strategies

Map gap 9 ("spending that reacts to the markets") copies two RightCapital strategies. This is what RightCapital's own
help pages say each one does, restated in our words with every number kept. **This repo is public:** none of their text
or images is pasted here (the rule of `rightcapital-ui-reference.md`). The pages were read whole on 2026-12-10; open
them again before changing a rule below.

## The five strategies, and which two are the gap

RightCapital ships five spending strategies for the retirement living expense. Three do not react to the markets, and
B9 already reaches each: *Inflation Adjusted* (the default: spending keeps pace with inflation, which is B9's plan as
entered), the *Spending Smile* (inflation minus a set amount, 1 point by default: a B9 spending line at its own rate)
and *Spending Stages* (three age stages, each a set cut: B9's budget windows). Two react to the markets in each
simulated future: **Guardrails** and **Floor and Ceiling**. Those two are gap 9.

Every strategy moves the **retirement living expense only**. Health care, loans, insurance premiums and taxes are
entered elsewhere in RightCapital and are not moved by a strategy.

## Guardrails (the Guyton and Klinger decision rules)

- **The starting rate.** In the year both people are retired ("the year of second retirement"), RightCapital works out
  an initial withdrawal rate from that year's cash outflows. The advisor may type a rate to use in its place.
- **The withdrawal rate it watches** is the share of invested assets withdrawn in a year. Their Withdrawal Rate chart
  says it includes required minimum distributions, manual distributions and any shortfall the year's cash flow leaves.
- **The cut (the capital preservation rule).** Before a set age (default 80), if a year's withdrawal rate is more than a
  set share above the starting rate (default 20%), spending is cut by a set share (default 10%). Their blog says the cut
  lands the following year.
- **The raise (the prosperity rule).** Before the same kind of set age (default 80), if a year's withdrawal rate is more
  than a set share below the starting rate (default 20%), spending is raised by a set share (default 10%), again the
  following year.
- **The skipped raise for inflation.** A checkbox, on by default: when the previous year's portfolio return was zero or
  negative, spending gets no inflation increase for the year. In today's dollars that is a cut of one year's inflation.
  The trigger is "zero or negative": the product's own settings form says so on its checkbox, and so does the overview
  page. The Guardrails page and the blog say only "negative"; the form is the product, so it wins. No page says the
  skipped raise is ever made up later, and Guyton and Klinger's own rule never makes it up.
- **Whose age, and what the rule is for.** The settings form's own text, above its boxes, says "We will use the
  client's age for reference", and describes the strategy as letting retirement spending "fluctuate with market
  performance" (read from the form on 2026-12-10).
- **The chart against the rule.** In RightCapital's own Guardrails chart (its Retirement Details tab, read the same
  day) the first years' rate bars sit at or under the lower guardrail and the expense steps up twice in the first
  five years. So the starting rate it works out is not the first year's own withdrawal rate; the page says only
  "from that year's cash outflows".
- **Settings:** the checkbox; the age, the trigger share and the size of the cut; the same three for the raise; the
  starting rate (calculated, or typed).

## Floor and Ceiling

- **The expense rate.** In the year both people are retired, the rate is that year's living expenses divided by the
  invested assets at the start of that year. The rate then stays fixed.
- **Each later year** the living expense is that rate times the invested assets at the start of the year, held between
  two bounds: no lower than the floor and no higher than the ceiling.
- **The bounds** are set from the first retirement year's living expense: the floor a set share below it (default 15%),
  the ceiling a set share above it (default 20%). Both rise with general inflation each year, so in today's dollars
  both stay level.
- **Their worked example** (no inflation): first-year expenses of $70,000 on $2,000,000 give a rate of 3.5%, a floor of
  $59,500 and a ceiling of $84,000. With $2,100,000 at the start of a year the expense is $73,500. With $1,650,000 the
  rate gives $57,750, so the expense is the floor, $59,500. With $2,500,000 the rate gives $87,500, so the expense is
  the ceiling, $84,000.
- **Settings:** the floor's share and the ceiling's share.

## Where a strategy is chosen

- **The plan itself:** on Profile → Goals, the Retirement Expense card's drawer has a strategy select (default
  Inflation Adjusted).
- **A proposed plan:** the Action Items tray's right column has a "Retirement Spending" select row, beside the Social
  Security, debt and tax strategy rows, with the current plan's choice named to its right.
- **The numbers behind a strategy** live in the advisor's own Models → Retirement Spending page: a list of strategies
  at the left and the chosen one's form at the right. Guardrails' form is a checkbox and two sentences with boxes in
  them ("Before age [80], if withdrawal rate is [20%] greater than initial withdrawal rate, reduce spending by [10%]",
  and its mirror for the raise). Floor and Ceiling's form is two sentences with one box each (the floor's share, the
  ceiling's share). B9 has no advisor back office (the map's section 8), so these numbers need a home on the
  household's own screens.

## The charts a chosen strategy adds to Retirement Details

Both appear in the Retirement Details chart menu only when the plan uses that strategy. Like the rest of that tab they
draw one return scenario, picked at the top right.

- **Guardrails spending strategy:** two charts side by side. Left: one bar per year for the withdrawal rate (orange),
  a second series for a shortage year, and two level lines across the years the rule is live, the upper guardrail and
  the lower guardrail. Right: an area chart of the retirement expense per year, so a cut or a raise is seen beside the
  year whose rate caused it.
- **Floor and ceiling spending strategy:** one chart. An area of the retirement expense per year with the floor and the
  ceiling drawn as two lines over it, and one key figure at the right, the total retirement expense over the plan.

## What RightCapital does not show

Its headline stays the one probability of success. Nothing on these pages says how often spending was cut across the
simulated futures, how deep a cut went, or how long it lasted. A strategy that cuts spending in bad futures raises the
probability for that reason, so B9's own honesty rule (calm-but-wrong is the sin) asks for more than the clone here.

## Where this comes from

Read 2026-12-10:

- `https://help.rightcapital.com/knowledge-base/advisor-portal/planning/models/retirement-spending/retirement-spending-strategies` (the five strategies in detail)
- `https://help.rightcapital.com/knowledge-base/advisor-portal/planning/models/retirement-spending/guardrails`
- `https://help.rightcapital.com/knowledge-base/advisor-portal/planning/models/retirement-spending/floor-and-ceiling`
- `https://help.rightcapital.com/knowledge-base/advisor-portal/planning/models/retirement-spending/where-to-use-retirement-spending-strategies`
- `https://help.rightcapital.com/knowledge-base/client-portal/retirement/analysis/retirement-details-tab-retirement-analysis` (the two charts, and what the withdrawal rate counts)
- `https://www.rightcapital.com/blog/dynamic-retirement-spending-strategies/` (the "following year" timing, and a still of each chart)
