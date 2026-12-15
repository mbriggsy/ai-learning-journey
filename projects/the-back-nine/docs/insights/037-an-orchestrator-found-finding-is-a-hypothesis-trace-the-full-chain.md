---
title: The orchestrator's own "pre-verified" finding is still a hypothesis — a partial-chain trace manufactures false confidence
date: 2026-06-14
phase: P2 (D1 — the account-level intake; ultramode review)
modules: [intake, store, engine]
tags: [review, adversarial-verify, over-confidence, source-trace, false-confidence, data-contract, magi, withheld-hypothesis, coverage-measure, council, land-now, chaired-verdict, trace-before-build, builder-brief, brief-premise, brief-constraint, lead-claim, typed-start, first-frame-constraint]
---

## Problem

During the D1 holistic review, the orchestrator surfaced a finding the 10-agent
panel did NOT raise: `buildDateInput` (intakeMap.ts) drops the whole
`workingYearIrmaaMagiByPerson` array when any person's slot is `undefined`, so a
ONE-working/one-retired household loses the working spouse's required IRMAA
override → understated surcharge → a falsely-early "fuck-off date." It was traced
to source on the producer (intakeMap) AND the engine consumer
(healthcareStreams.ts), declared **"pre-verified,"** and reported to the user as
a real P1 *before any fix was written*. The adversarial-verify stage REFUTED it.

## Root Cause

The trace covered two of the **three** files the claim depends on. The premise —
"worker slot filled while the retired slot is `undefined`" — is structurally
unreachable: the actual UI **writer** (`questions.tsx` workIncome `onCommit`)
forces `next[j] = 0` for every retired person on *every* commit, so the array is
never holed that way. And even a manufactured hole is caught **loudly**:
`simulate.ts`'s bridge-year override-required gate returns a typed input-failure,
never a silent understatement. The consumer and the array's producer were read;
the array's *writer* and the engine's *backstop gate* — the two sites that close
the hole — were not. "Pre-verified" rested on a convincing subset.

## Fix

Dropped the finding; no code change. The proposed `?? 0` rewrite would have
replaced a fail-loud-on-genuine-hole with a silent 0-fill — strictly worse. The
cadence worked: the finding had been routed to a refuter *because* the panel
missed it, and the refuter read the third file. (The 11 genuinely-real fixes from
the same review all shipped.)

## Key Insight

An **orchestrator-found** finding — one you discover yourself, outside the review
panel — is ALSO a hypothesis, and the more dangerous kind: finding it yourself
*feels* like verifying it. "Pre-verified" is true only after tracing the FULL
chain — every producer, consumer, writer, AND gate between — not the two ends
that first look suspicious. A trace of N−1 of N relevant sites manufactures
confidence in proportion to how convincing the subset is. So the adversarial
refuter earns its keep most against your OWN findings: route them with the same
"default to refuted" skepticism as a reviewer's, and explicitly tell it to read
the files you didn't. (Distinct from insight 026, which verifies your *fixes* for
confirmed findings; this is about your independently-*found* claims.)

## Also Applies To

- Any "I already checked it" claim made to the user before the fix — the check's
  *completeness* is the unverified part.
- A reviewer's "X is inconsistent with Y" claim needs BOTH X and Y traced: this
  session's DA1 claimed AccountEntry clears errors on input vs the R19 grammar on
  blur — but AccountEntry clears on blur too (`onCommit`), so the inconsistency
  premise was false though the underlying law-adherence gap was real.
- Any multi-layer data-flow finding: trace the writer, the reader, and every gate
  — a value's hazard is rarely visible from just the two ends.

## Extended (2026-10-29, the A7 review) — hold your own hypothesis OUT of the reviewers' prompts

The A7 review's coordinator suspected one gate before launch (the senior bonus's end reused `turns65`'s "the year
before owed some" gate — see [[102]]'s extension) and kept it out of every prompt. Six of the nine lenses found it
independently (`wf_b97c0055-346`). A hypothesis handed to a reviewer comes back confirmed, not tested; held back, it
becomes a free measure of the fan-out's own coverage — if the lenses reach your suspicion unaided, their silence
elsewhere means more. Write the suspicion down before launch, withhold it, then check whether the review found it.

## Extended (2026-11-23): a council's "land now" list is a set of hypotheses too; trace each item in the code before building it

The seat's plan (b9-2) met the same trap at a council's output. Council `wf_2976a19c-c00` put the record card's row
under the save slot on its land-now list, "it fixes the affirmative-alone frame on today's seat too", while its own
"yours to close" line left the seat open. But today's caveat is a full-width row after the slack, so that row paints
the card above the caveat (a CSS-only reorder) and repeats July's 702 → 858 px breach. The council's reason held only
for the survivor fold. Two researchers found it independently, and the plan carries it as C1. A chaired verdict feels
verified the way a self-found finding does. Trace each item it says to execute now against the code it would change,
and check it against the verdict's own open items, before building it.

## Extended (2026-12-15, gap 9's U8 and U11): a premise or a constraint the lead writes into a builder's brief is built exactly, as if it were checked

Two cases where the builder did precisely what the brief said and every check passed:

- **A premise (U11 round 1's part B; round 2's C1).** The lead's brief said that on a typed starting share the cut and
  raise lines are scaled figures, and asked for "about" where rounding moved them. The engine never scales a row's
  line; a typed start scales only the bars. The builder built the rule, wrote a test with line values the engine
  cannot produce, and the chart printed "about 113%" for a line drawn at 112.5%. Round 2's rule-charts seat caught it by
  reading where the row's line is written (`b9-105-u11\chair-merged-r2.md`, C1: "the lead's own brief was wrong").
- **A constraint (U8, `e9e17f759`).** The council ruled the Guardrails page may scroll. The lead's brief added "keep
  both plots and the explainer inside the first frame". The builder met it with plots 92 px tall. The lead's own look
  at the screenshots found the squeeze, and round 2 moved the explainer above the pair and gave the plots 136 px
  (`b9-97-u8\u8-brief.md`, `builder-u8-round2.md`, outside the repo).

What it adds: a brief is the orchestrator's claim in its most trusted form, because the builder has no reason to doubt
it and every check it writes inherits it. Give a premise in a brief the same one-line source a figure gets, or put it
as a question the builder settles in the code first. And mark which limits in a brief are a ruling's and which are the
lead's own, so the builder and the look know which one may give.
