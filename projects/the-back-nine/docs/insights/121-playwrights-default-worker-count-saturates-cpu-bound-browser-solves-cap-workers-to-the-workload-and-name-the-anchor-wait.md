---
title: Playwright's default worker count (50% of cores) saturates CPU-bound browser solves — cap workers to the WORKLOAD's cost and give the anchor wait one named constant
date: 2026-09-05
phase: Act 4 hardening (the chart-text gate)
modules: [playwright.fit.config.ts, e2e/reviewSurface.ts, e2e/chart-text.spec.ts]
tags: [playwright, workers, parallelism, cpu-bound, flake, timeout, engine-solve, ci, serialized-gate, workers-1, solve-budget, lockup, per-seed-budget, runner-speed, laptop-vs-ci, rv-gate, first-ci-reading, 4-vcpu, ci-runner-speed, wait-budget, styled-date, report-artifact, trace, logged-measure, STYLED_DATE_FINAL_MS]
---

## Problem

After the chart-text spec grew from 10 to 18 date-seed renders, two `datesplit` arms (FLOOR, REAL) began timing out on the final-tier anchor (`main.result[data-answer-tier="final"]`, 90 s) — locally only. Each arm alone finishes in ~60 s. CI, on 2 workers, never saw it.

## Root Cause

A date seed's final tier is a 16k-path, multi-offset engine solve running in a browser worker — CPU-bound. Playwright defaults to 50% of logical cores: 10 workers on a 20-thread laptop, so ten Chromium instances solved at once, saturating ~10 physical cores and stretching each ~60 s solve past the fixed 90 s wait. The wait and the per-test budget (120 s) were typed for a lighter suite; the reduced-motion and reader's-font tests render a date seed TWICE and sat at 1.8 min against 2.0. The failure was parallelism, not the engine — the same hazard the RV-gate re-verify had predicted for a co-scheduled 5-minute solve.

## Fix

`workers: process.env.CI ? undefined : '30%'` in the fit config (6 locally; CI unchanged at its default), the anchor wait hoisted to one exported `FINAL_TIER_MS = 150_000` in `reviewSurface.ts` and read by every anchor wait in the spec, per-test `timeout: 180_000` sized for two finals plus measurement.

## Key Insight

The worker count is a property of the WORKLOAD, not the machine: a suite of CPU-bound solves needs workers ≤ the cores those solves can actually share, or every timing budget becomes a function of how many neighbours happen to be solving. Type the anchor wait once, named, where every spec can read it; a re-typed `90_000` in five places is five independent budgets to forget.

## Also Applies To

- The RV gate's own serialized script (`workers: 1`) — the re-verify's prescription, same reason.
- Any e2e suite that grows a seed-per-arm test: count the concurrent solves before trusting the old budgets.
- CI runners with fewer cores: slower wall-clock, no contention — the local machine is the one that flakes.

## Extended (2026-12-03, b9-5, the RV gate's `health` arm, `bb717433`): on a one-at-a-time gate the laptop is the fast machine, so a time budget read there is not a reading

`a5f15bac` added a `?seed=health` arm to the RV gate (`e2e/chart-text-rv.spec.ts`), which runs one test at a time
(`workers: 1` in `playwright.fit-rv.config.ts`). b9-4 ran the arm green on the laptop only, where `health`'s solve
takes 89.4 s. On CI (run 47082426432) it failed on both tries with "no Winner card after the full-precision solve": it
waited out the one solve budget every seed shared, 360 s, which had been set from `surplus`'s CI times. The card never
reached its fit check. That run's two `surplus` arms took 219.7 s and 218.7 s.

Why: CI's runner (four virtual cores) solves several times slower than the laptop: `surplus` takes 27.9 s on the
laptop and took 115.4 s to 218.7 s on CI. The ratio between two seeds holds on both machines (`health` is 3.2 times
`surplus` on the laptop and 2.9 times on CI), but CI's runner swings about 2× in speed from run to run
(`docs/landmines.md`, the fit gate's first bullet), so `health` on a slow runner lands near 630 s. Even one CI reading
misleads on its own: `health`'s first, 332.1 s (run 47111131980, on `bb717433`), sat under the old 360 s only because
that runner was a fast one (`surplus` took 115.4 s beside it).

Fix: `bb717433` made the budget per seed (`COMMITTED_LOCKUP_MS`: `surplus` 360 s, `health` 1,500 s), and `lockupMs`
throws for a seed with no budget, so a new arm can never run on a borrowed one. The 1,500 s wait sits past the config's
900 s per-test timeout, so the `health` test raises its own timeout to its budget plus five minutes; otherwise the
outer clock fires first ([[106]]). `2e86bfd9` wrote the first CI reading into the spec's comment. The steps for the
next new arm are in the same landmines bullet (`docs/landmines.md`, the fit gate's first bullet).

What it adds: this insight's last "Also Applies To" bullet ("the local machine is the one that flakes") holds for a
harness that runs many solves at once, where the laptop's workers fight over its cores. A one-at-a-time gate has no
such fight, so the laptop is just the fast machine and CI's slower cores set the time. Size a new arm's budget from
CI: take its laptop time as a multiple of a seed already measured on CI, apply that multiple to the slowest CI time
seen for that seed, and budget about 2× the result; then replace the estimate with the first CI reading. A green
laptop run proves the arm works, never that it fits CI's clock. A per-seed budget is right here because this gate's
budget was borrowed from another seed; [[106]]'s 2026-12-03 extension sets this commit beside the unit job's F2 cap
raise, which that gate's own register entry barred, and only each gate's entry tells the two apart.

## Extended (2026-12-15, b9-95, `5fe7c0ec1`): a wait sized on one green CI run reds on a slower runner, and the red reads as a hang

`?seed=dateguardrails`'s final answer took 119 s on one CI runner and about 167 s on one about 1.4 times slower, past
the fit arm's 150 s `FINAL_TIER_MS`: two suites red in a row (49022028861, 49030297226) on commits that changed no
engine code. The second run's report artifact settled it in minutes: each test's start, duration and worker, and the
retry's trace (the provisional answer drawn, no error, no failed request). A styled date seed runs the rule's own pass
at every stop year, and the wait had been sized for a plan with no style. `5fe7c0ec1` gives the styled-date helper its
own `STYLED_DATE_FINAL_MS` (300 s) and logs every landing time (`[u7-date-final] <seed>: ... N s`; `docs/landmines.md`,
the b9-95 entry).

What it adds: size a wait from a measure logged on the slowest runner seen, for the workload that arm runs, and log the
measure in the test so each CI run reports it. Read a timeout from the run's own report and trace before calling it a
hang or a regression.
