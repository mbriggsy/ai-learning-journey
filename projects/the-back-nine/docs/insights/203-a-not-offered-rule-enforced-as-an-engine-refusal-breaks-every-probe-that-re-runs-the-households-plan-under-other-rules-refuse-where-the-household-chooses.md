---
title: A "not offered" rule enforced as an engine refusal breaks every solver probe that re-runs the household's own plan under other rules — gap 6's fill to the marketplace limit, refused where the subsidy rules have no limit, would have failed the solve inside the enhanced-subsidy probe
date: 2026-12-07
phase: Gap 6 (fill to a line), the plan and its review (b9-10)
modules: [src/engine/simulate.ts, src/engine/validation/gradeCalibration.ts, src/engine/validation/evaluate.ts, src/ui/workbench/whatIfRun.ts, src/ui/screens/retirement/trayView.ts]
tags: [refusal, engine-refusal, validateParams, input-surface, not-offered, probe, ACA_ENHANCED_PROBE, counterfactual-world, solver, collectCandidateOutcome, indeterminate, line-plan, marketplace-limit, medicare-line, applyBundle, tray, KTD6, KTD12, convert-zero, total-engine]
---

## Problem

Gap 6 lets a household fill Roth conversions up to a line, and some lines do not exist under some rules: the
marketplace limit exists only in a year priced on the marketplace under subsidy rules that have a limit (not under the
enhanced subsidy), and a Medicare line only in a year whose income someone is billed on. The obvious design refuses a
plan whose line its year's rules lack inside the engine (`validateParams` or the overlay's backstop). The plan's review
(three lenses) found what that breaks. The solve's subsidy-rules probe, `ACA_ENHANCED_PROBE`
(`src/engine/validation/gradeCalibration.ts`), switches the household to the enhanced subsidy and searches the whole
roster again, the household's own line plan (its baseline) included. Under those rules the marketplace limit is gone,
so the refusal would make that candidate indeterminate, and `collectCandidateOutcome`
(`src/engine/validation/evaluate.ts`) throws on an indeterminate candidate ("the base passed validation, so this is an
enumerator/harness bug"). A household that chose a legal plan would get a failed solve.

## Root Cause

"Not offered" is a rule about what the household may choose, at the moment they choose it. The engine is called with
more than the household's choices: the solver's probes and twins build parameter sets nobody typed, by changing one rule
or one lever and re-running the household's own plan. A refusal inside the engine applies to all of them, so a probe's
changed world hits a rule written for the household's world. And the solver rightly treats an indeterminate candidate
as its own bug, loudly.

## Fix

The plan (KTD6, KTD12) put the refusal where the household chooses and made the engine total. `validateParams` refuses
only a malformed entry or a line id outside the closed list; a line its year's rules lack runs and converts $0 (the
conversions check in `src/engine/simulate.ts` names the probe as the reason), and so does a Medicare-line entry with
healthcare off. The tray and `applyBundle` own the refusal ("No year from 2026 to 2033 has <the line> in this what-if,
so filling up to it would convert nothing…"), judged on the what-if's own built params. U3's test: a solve whose
household fills to the marketplace limit completes the subsidy-rules probe and scores the line baseline without a throw.

## Key Insight

Before enforcing a "you can't choose that" rule in the engine, list every caller that builds parameters the household
did not type: probes that flip a rule, twins that drop a lever, sweeps across dates. If any of them can produce the
refused combination from a legal plan, the refusal belongs where the household chooses (the form, the tray, the apply
path), and the engine gives the combination a defined meaning, here "converts $0". The engine refuses only what is
malformed in every world.

## Also Applies To

- Insight 076 (a new deep throw narrows what the upstream gate admits): the same contract seen from the other side, an
  engine refusal reaching callers that are not the household at all.
- Any choice tied to a law a probe or a what-if can switch: an account kind a state lacks, a deduction a sunset removes,
  a Medicare line in a year nobody is billed.
- The date route's sweep re-runs the plan at every stop year: a line that exists at one stop year and not another must
  run quietly at both.
