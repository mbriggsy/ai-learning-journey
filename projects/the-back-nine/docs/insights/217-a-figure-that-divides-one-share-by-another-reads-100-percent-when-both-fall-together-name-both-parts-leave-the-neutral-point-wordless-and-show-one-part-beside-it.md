---
title: "A figure that divides one share by another reads 100% when both shares have fallen together, so a \"100% = the plan\" label turns it into an on-plan meter: the Guardrails test figure read 96% on dateguardrails' rough 2046 with spending at 70% of entered and savings about 28% behind the steady path"
date: 2026-12-15
phase: gap 9, U8 (the Guardrails chart council, b9-97, `wf_8e256fff-7bb`)
modules: [src/ui/screens/retirement/ruleChartView.ts, src/engine/spendingRule.ts, src/ui/copy.ts]
tags: [ratio, normalized-share, two-shares, neutral-point, on-plan-meter, 100-percent, guardrails, test-figure, rule-check, withdrawal-rate, banned-words, counterweight, probe-before-council, council, red-team, chart-label, reacting-rule, harm-absorbed-as-cuts, flat-count, claim-age, what-if-comparison, count-without-the-rule]
---

## Problem

The pilot's lead for the Guardrails chart labelled the rule's test figure "a percent of the plan's pace, 100% = the
plan". The council's red team worked one measured row: `dateguardrails`, rough future, 2046, test figure 0.964 with
spending at 0.697 of what was entered, so savings at about 72% of the steady path. The bar sat near 96%, "about on
plan", while the household lived at its essentials with savings 28% behind. Names for an absolute load ("strain",
"load", "how hard your spending leans on your savings") failed the other way: on `budgetguardrails`' steady future the
figure reads 1.000 in every year while the withdrawal rate climbs from 4.20% to 22.00%, and on `datencguardrails`'
rough future it reads 1.963 on a 2.50% draw (`docs/decisions/spending-rule-council-u8-chart.md`).

## Root Cause

The figure is spending as a share of what was entered divided by savings as a share of the steady path. Its neutral
point, 100%, means "the two shares are equal", not "on plan": both can fall together and leave it at 100%. Any one-word
name picks one of the two shares, or an absolute quantity the figure does not track.

## Fix

The ruling: the bar carries the raw figure in one hue between its two lines, beside a chart of the living spending taken
against the spending as entered, and the two charts always ship together; the 100% tick never says "the plan"; banned
for the bar are withdrawal rate, strain, load, pace, ratio and on plan, among others. All ten seats ended on that form.
`200da33fa` later replaced the first build's "100% is not on plan." (eight seat-readings could not parse it) with "A bar
near 100% doesn't show whether both fell: when they fall together the bar barely moves. The living spending chart shows
your spending."

## Key Insight

A ratio of two normalized quantities needs both parts named, its neutral point left wordless, and a view of one part in
the same glance. Before naming such a figure, work a row where both parts moved together, from the engine's own rows.
The attack here was possible because a probe of the rule track's rows sat in the council's dossier before it met
(insight 163).

## Also Applies To

- Any index against a moving baseline: a funded ratio (assets over liabilities, both falling), a "share of plan"
  spending figure whose plan moves.
- Probability's "spends 100% of what its side spends" lines, where the side's own spending is the base.
- Words built for a link from the node it feeds (insight 181): speak the figure the element itself carries.

## Extended (2026-12-19, b9-116's red team): a count read under a rule that reacts also stays flat when things get worse

With Guardrails on, a worse choice does not have to lower the count. The rule absorbs the harm as spending cuts. On
`dateguardrails`, stopping in 2033, claiming Social Security at 62 instead of 67 takes the plan without the style from
77.81% to 74.62%, so the count falls from 8 of 10 to 7. With Guardrails the same choice reads 85.59% and 85.48%, 9 of 10
both times. All six council seats had agreed to compare what-ifs on the count with the style alone. A reader would have
seen that claiming early costs nothing. The ruling prints each side's count without the style as well, in the same frame
as the rings.

What it adds: here too one part hides the other, the odds holding still while the spending falls. Wherever choices are
compared under a rule that reacts, show the same choices without the rule beside them.
