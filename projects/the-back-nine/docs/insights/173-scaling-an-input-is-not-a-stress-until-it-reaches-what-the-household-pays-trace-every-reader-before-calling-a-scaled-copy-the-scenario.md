---
title: Scaling an input is not a stress until it reaches what the household pays — out-of-pocket medical sits inside the spending figure, so on a budgetless plan raising `health.oopMedicalAnnual` alone moves only the HSA cap and the survivor years' held medical (on `?seed=health`, $500 a year after a first death and nothing before), a calm near-"no change"; the RC11 stress raises the spending, and a working plan's W, by the same dollars
date: 2026-11-25
phase: Act 6 (RC11 Stress Test, b9-11)
modules: [src/intake/stress.ts, src/budget/budgetToSpending.ts, src/intake/intakeMap.ts, src/engine/simulate.ts, src/intake/AssumptionPanel.tsx, src/intake/__tests__/stress.test.ts]
tags: [stress-test, scenario, scaled-input, containment, inside-the-spending, out-of-pocket, oopMedicalAnnual, annualSpendingReal, budgetless, survivor-lean, hsa-cap, working-year-cost, every-reader, no-op, rosy, calm-but-wrong, correction-vs-rise, reader-share, split-the-stress, size-plausibility, higher-inflation, market-half, fixed-dollar-half, frozen-lines, KTD6, single-stock, stock-fall, what-if, baseline-after-the-shock, rule-start, open-rule-year, yield-form, december-balance, form-1099, rate-base]
---

## Problem

The RC11 plan defined "Out-of-pocket medical costs run X% higher" as "the out-of-pocket figure scaled". On a plan with
no budget, a copy with only `health.oopMedicalAnnual` scaled leaves the plan's spending where it was. The page would
show a stress that hardly moves anything, read as "your plan shrugs off higher medical costs". That is the rosy side.
(Under a budget, the figure alone would instead break the spending's reconciliation, which the engine's backstop
turns into no answer; the intake's `oopStep` comment records that case.)

## Root Cause

The figure is a breakdown of another input, not a cost added on top of it. The spend question asks for everything
"and the medical costs you pay out of pocket" (`copy.spendHelp`), and the out-of-pocket help says those costs "should
already be inside your spending figure" (`copy.oopHelp`). Under a budget the code holds this as an equality:
`compileBudget` injects the figure into the essentials floor, `budgetYearZeroFullTotal` is the lines plus the figure,
and `anchorTarget` takes it back out of the spending for the lines' target (`budgetToSpending.ts`). With no budget,
only two readers of the figure stay in the run (`intakeMap.ts`):

- `overlay.oopMedical`, which "sizes the HSA cap and nothing else";
- `survivorOopMedicalReal`, which keeps the figure whole in a lone survivor's spending
  (`simulate.ts` `budgetlessSurvivorSpending`: m + r·(S − m)).

Neither is the spending a couple pays each year. On `?seed=health` ($4,000 inside $78,000, no HSA account, survivor
share 0.75), the stress at its starting size of 50% (`STRESS_RANGES`), applied to the figure alone, would raise
spending only after a first death, by $2,000 × 0.25 = $500 a year. Every year before that would stay the same.

> **Out of date (corrected 2026-12-23):** "only two readers", and so "would stay the same". Since `452483bf7`
> (2026-12-19) the run also charges how much faster than prices the figure rises, in every retired year. The current
> readers live in `src/intake/intakeMap.ts` (`survivorOopMedicalReal`, `medicalGrowthReal`) and `cashTermsForYear` in
> `src/engine/simulate.ts`. The help lines this section quotes were reworded too; the medical question's words are the
> `oop…` keys in `src/ui/copy.ts`. The figure is still part of the one spending figure, so the lesson stands.

The plan's own edit is no template here. The assumption panel's budgetless write (`AssumptionPanel.tsx`, the
`health.oopMedicalAnnual` field) leaves `annualSpendingReal` alone on purpose: entering the figure says how much of the
spending already given is medical. It does not say the spending went up. A stress means the costs rose, so it is a
different write to the same field.

> **Out of date (corrected 2026-12-09):** `AssumptionPanel.tsx` was deleted with the interim assumptions panel at Act 6 ·
> RC18 (`6fef3010`). The plan's own write of the figure, which re-reconciles the spending under a budget and leaves it
> alone with none, lives in `writeOopMedical` (`src/intake/steps.ts`).

## Fix

`applyStress` for `out-of-pocket` (`912caf66`) scales the figure and raises the spending that holds it by the same
dollars:

- under a budget, `annualSpendingReal` re-reconciles to `budgetYearZeroFullTotal(budget, now)`, the panel's own write;
- with no budget, `annualSpendingReal + rise`;
- on a working plan, W (`workingYearCost`, which holds the same medical cost) gets the same rise through `raisedW`.

`stress.test.ts` compares each copy field by field: `health` changes only `annualSpendingReal` and
`health.oopMedicalAnnual`, with the spending up by half the figure, and `datesplit` also moves W by that amount. On
`health` the stressed couple now spends $80,000 a year, and a survivor $61,500 instead of $59,500.

## Key Insight

When a field is a part of another input (a breakdown of a total the household already gave), scaling the part alone
changes only the code that reads the part on its own. It never changes the total the part lives in, so the scenario
quietly reads as nearly "no change". Before calling a scaled copy of a field "the scenario", list every reader of the
field and ask whether the thing the scenario names, here what the household pays, is among them. If it is not, the
scenario has to move the total too. Also check what the field's existing editor means by its write. "My figure was
this" is a correction, and "this cost rose" is a scenario. They are different edits of the same field.

## Also Applies To

- Any future stress on a cost the spend question keeps inside the spending figure: a Part A premium the household
  pays, and state income tax where B9 does not price the state (`copy.spendHelp` keeps both "inside this figure").
- W, the working-year pay-check figure, which holds the same medical cost (`workingYearQuote.ts`) and would need the
  same rise from any medical scenario.
- The same habit from two other sides: [[058-a-reconciliation-invariant-with-many-input-writers-is-not-closed-by-fencing-one]]
  (every writer of a reconciled pair) and
  [[143-a-reach-measurement-must-enumerate-every-portfolio-funded-dollar-and-every-magi-read]] (count reach by the
  change's consumers, not by the feature's own nouns).

## Extended (2026-12-09, the engine-stresses plan's U6 `123929ab`): after tracing every reader, measure each reader's share before calling a stress's size plausible

Higher inflation's plan (KTD6) spent most of its words on the readers this insight says to trace: every frozen tax line,
the poverty row, the IRMAA frame, the taxable basis and every dollar figure intake fixes (a pension without a full
raise, a home sale's price paid, a budget line at the same dollar amount). U6 (b9-49) threaded the shift through all of
them. At 1 point it took `retired` from 88.05% to 77.95%. Split through the app's own calls, the two halves read very
differently: the market half alone (each real mean lowered so the nominal return stays put, since RightCapital raises
"all inflation rates" and a return assumption is not one) read 78.35%, the same as lower returns at 1 point; every fixed-dollar reader
together read 87.75%, about 0.3 points. The size of the bar is almost all RightCapital's definition of the returns, and
almost none of it the frozen lines.

What it adds: a complete reader list says the stress reaches what the household pays; it does not say which reader
carries the size. Split the stress into its parts and measure each through the real app before judging whether the
bar's size is plausible, and before deciding where the review's attention goes: here the market half carries about
thirty times the cost of every frozen line together (9.70 points against 0.30).

## Extended (2026-12-19, `c03cd77a8`): when a what-if cuts a balance, trace every figure that is measured against that balance

The single-stock what-if lowers an account's balance before the run opens. The dollars lost were right. Two figures
measured against the balance were not:

- **The rule's normal moved with the fall.** Guardrails takes the savings at its first year as its normal
  (`openRuleYear`, `src/engine/spendingRule.ts`). For an all-retired couple that year is today, after the fall, so the
  rule never saw it. On a made-up couple losing $600,000 of $1,500,000, the futures with a cut went down, from 1,197 to
  1,158 of 2,000, while the futures that ran out went from 9 to 385. The odds were true and the rule's own count read
  calm. The row now says the rule starts from the savings after the fall and makes no cut for the fall itself.

  > **Out of date (corrected 2026-12-28):** the row and the rule. The run now carries the dollars lost (`lostTodayReal`,
  > `src/shared/model.ts`), so the rule starts from the savings before the fall and cuts for it.

- **The 1099 rate's base did not move, and should have.** Typed 1099 dollars become rates over the form's December
  balance, and the rates are applied to today's balance. With the form left alone, another fund's dividends shrank
  because the stock fell. On a made-up account, average lifetime tax read $67,617 against $87,750 with those dividends
  kept whole. The pre-build map had chosen to leave the form alone, and the first test pinned that as right. `stockFall`
  now scales the form's December balance with the account, which keeps its dollars.

What it adds: for each figure set against the changed balance (a baseline, a rate, a share), ask which balance it means,
the one before or the one after. A baseline taken after the shock cannot see the shock, so say so beside its count. A
figure that describes the old holdings keeps its dollars only if its base moves with them.
