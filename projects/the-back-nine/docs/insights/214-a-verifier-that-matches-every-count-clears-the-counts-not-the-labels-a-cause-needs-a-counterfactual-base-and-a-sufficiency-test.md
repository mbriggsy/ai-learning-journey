---
title: A verifier that matched every count cleared the counts, not the labels — gap 9's two measurements were re-derived cell for cell, while the causes and explanations printed beside those counts were wrong, and only an attack on the method found them
date: 2026-12-11
phase: Gap 9, spending that reacts to the markets — U12's measurement (b9-75, `7c56c00c0`) and U4's (b9-77, `c1e086fcb`)
modules: [scripts/measure-spending-rule.ts, docs/decisions/spending-rule-measure.md]
tags: [measurement, verifier, independent-verifier, cause-label, labelling-rule, counterfactual, sufficiency-test, middle-market, steady-market, replay, identity-check, attack-the-method, explanation, worked-future, reach-test, first-cause-bucket, read-row-by-row, counts-vs-labels, report-file-refused, cut-off-report, idle-notice, sendmessage-in-parts, guardrails, rail-crossing, insight-141, insight-143, insight-045, comparator-pool, ratio-of-rates, like-for-like, persistent-step, untraced-deduction, gated-years, describe-not-clear]
---

## Problem

Gap 9's plan needed to know why each future's spending rule would fire: the markets, or the plan's own events (a claim
starting, premiums at 65, a planned drawdown). Two measurements answered it, and each was checked by an independent
verifier that wrote its own code from the engine's rows.

- **U12 (b9-75).** The verifier matched every count in three rounds. Each round it was also told to attack the method,
  and each time it found the cause labels wrong. The plan's first rule (U12 step 4) gave a rail crossing to "the
  markets" when last year's dollars over this year's savings still crossed, and otherwise to the first change the row
  showed, in a fixed order. On `budget`, 479 of the 1,251 cuts it called "the markets" crossed on a middle market too:
  a planned drawdown. On `health`, all 107 raises it called "a conversion" fell in the year the first person moved to
  Medicare, where the premiums moved the dollars more than the conversion's tax did. On `surpluswidestrelief`, 158 cuts
  were named for events that moved the dollars by nothing (record §4). In the later rounds, two replacement rules the
  pilot wrote failed the same way before the rule below held.
- **U4 (b9-77).** Every count reproduced again. Wrong were four explanations: the worked future's income (the record
  said $280,000, the survivor's; the couple's was $500,000 to $554,000), the cause of its later cuts (a plan event on a
  collapsed scale, not "larger savings"), the reach test for cuts that cannot lower the draw (it counted 487 cuts that
  did lower it), and a table that filed each future under the first cause it met (the verifier read every row of the
  306 such futures on three seeds: the second cause was never the cause there) (record §13).

## Root Cause

A count and its label are different claims. The count says how many crossings happened, and an independent rebuild
proves it. The label says why, and that is a claim about what would have happened otherwise. "Last year's dollars still
cross" tests whether the market was enough; it never asks whether the plan alone was enough too. "The first change the
row shows" names an event without asking whether it moved the dollars, or which way. An explanation of a worked future
is a reading of its rows, and a reading can be wrong while every figure in the table is right. A verifier asked to
reproduce the counts reproduces them, and its green says nothing about the labels.

## Fix

The rule is rebuilt on two sufficiency tests on the crossing year (record §4): does the plan alone cross (the year's
own dollars over the savings a middle market would have left that same future, replayed from its own withdrawn dollars
and credits), and does the market alone cross (last year's dollars over the year's real savings). Market alone is "the
markets"; plan alone is split by what tipped it; neither alone is "both were needed"; both is "either would have done
it". A plan change is named only by its own dollar effect in the crossing's direction, and the replay has an identity
check (each future's run-out year from its rows equals the many-futures run). U4's four explanations were corrected in
the record before the council read it, and every later verifier brief says: attack the method and the labels, not only
the counts.

How the verifier's findings got back, which nearly lost the second half of them: told to write its report to a file
in the scratchpad, it was refused by the harness, put the whole report in its reply, and the idle notice cut it after
the first section. Asked by message for the rest in two parts, it sent all of it, and the seat kept its context for two
more rounds. A teammate's report arrives whole when it is SENT as a message and cut off when it only ends the turn
(`docs/landmines.md`, "Claude Code, workflows and sessions").

## Key Insight

A verifier that matches your counts has cleared your counts. Every label, cause and explanation printed beside them is
a separate claim, and it is cleared only by a check aimed at it. A cause label is a counterfactual: it needs a base
(what this same future would have done without the cause, replayed from its own dollars) and a sufficiency test for
each candidate cause, with the event measured by its own effect in the right direction. "The first thing that changed"
is not a cause. So brief a verifier on both jobs, in words: reproduce the counts, then try to break the method and the
labels; and read the explanations (a worked future, a "why" column) row by row against the engine, as you would a
count. Ask for its report in its reply, sent in parts.

## Also Applies To

- [[141]] (a headline figure on the population its caveat names) and [[143]] (a reach measurement enumerates every
  channel): a label is a claim about the population a count sits on, and it needs its own check.
- [[045]] (a counterfactual differenced at an event understates): the base for a cause label is chosen as carefully as
  the base for a size.
- Every "why" column the app prints from the engine (the run-out reason, a Stress Test bar's cause): name a cause only
  when it alone would have been enough, or say "both".
- Record folders and council evidence: a council ruled on U12's labels the next session, so a wrong label would have
  reached a ruling.

## Extended (2026-12-15, gap 9's rails, b9-78 to b9-80): a ratio needs a comparator pool that could have fired the event, a ratio of rates can describe but never clear, and an untraced deduction gets quoted as the cause

Three cases from the rails' measurements (`docs/decisions/spending-rule-rerun-reading.md`,
`docs/decisions/spending-rule-council-third.md`, `docs/decisions/spending-rule-measure.md`):

- **The pool (`e07763156`).** The second rails ruling judged each kind of plan-event year against the ordinary years'
  rate. The pool mixed in years where the event was forbidden: on `datefixed` the gate holds back nearly every cut from
  the next year on (634, 2,705, 2,799 and 2,796 due in years 6 to 9, none taken), so a claim year read 2.83 times
  ordinary and 1.23 times its one ungated neighbour. It mixed states too: survivor-year cuts read 7.75 times ordinary on
  `healthgap`, about 1.6 times like for like. The verifier found both because its brief told it to test the
  comparator, not only the count.
- **Like for like cannot clear (`78ce9c66f`, then council `wf_34779c0b-22a`).** The pilot then compared event years
  with their open neighbouring years only, and read 35 of 47 rows at or under 2 times. The red team broke it from the
  table's own figures and every seat conceded: a claim, Medicare at 65 and required withdrawals each shift the test for
  good, so the neighbour a year later carries the same step, and with the event's rate `x` in both years the ratio is
  `2x ÷ (x + o)`, under 2 by arithmetic. On `datefixed` first-required-withdrawal cuts read 0.94 times neighbours that
  themselves cut in 71.17% of open years, against 30.51% for open ordinary years. The pilot's count had gone to the
  council unverified.
- **An untraced deduction (`26705c1d1`, then `148b2bdb0`, the verifier's finding 1).** H3's 8 cuts after a restore were
  put down to the rule's dollars running past the entered dollars; the two were within 0.7% of each other. The restore
  read the year's opening savings, that year's own market loss then landed, and the replay kept that year's return.
  With that return made steady too, no cut follows any restore.

What it adds: a ratio line names its comparator pool by the conditions the event needs (the same side of each age, not
gated, the same state). A ratio of rates can describe a row, never clear it; whether an event fires the rule is a
counterfactual that takes the event's own dollars out and tests again. Put a new count in front of an adversary before
reading it, name the cases in the verifier's brief and ask for the trace: a deduction printed beside a count as "not
traced" is quoted as the cause.
