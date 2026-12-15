# The year after a run-out: the measurements

The record the plan `docs/plans/features/after-run-out-build-spec.md` names for its measurements: U1's timing base
(stop condition 4), U3's and U4's timings and U4's compare, and U5's routing tables. Every figure a string of this
build quotes traces to a table here.

## U1: the date search's timing base (2026-12-15, b9-108)

**What it times.** `dateguardrails`' final-tier date search in node, through the app's own call, the one
`scripts/engine-sweep/record.ts` makes: `runDateSearch(buildDateInput(draft), seed, { tier: 'final' })`. The rule's
pass runs in every candidate of that search, so once the tail lands it is the costliest place the tail runs.

**The probe.** Outside the repo, in this build's record folder:
`C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-108-after-run-out\time-date-search.mts`.
Run from the project root, alone, serial and unpinned: `pnpm exec tsx "<that path>" dateguardrails 3`. It prints
each run's time, the median, and a sha256 of the whole outcome, and it throws if two runs' outcomes differ. U3 and U4
rerun it unchanged.

**Measured at `5ceced5da`**, the tree before U2 (no engine change since `cc34cead6`), on the replacement Lenovo with
nothing else using the CPU (a 5-second sample beforehand: no process above 0.6 s), 8.9 GB of memory free:

| Run | Time | Outcome |
|---|---|---|
| 1 | 87.6 s | `7a6d188cd98be4d2`, dates, rule read |
| 2 | 88.4 s | `7a6d188cd98be4d2`, dates, rule read |
| 3 | 88.5 s | `7a6d188cd98be4d2`, dates, rule read |
| **Median (the base)** | **88.4 s** | |

**Stop condition 4's line:** 20% over the base, **106.1 s**. A U3 or U4 median above it stops the build to re-plan
the reach.

**Not the browser's figure.** `docs/landmines.md` (the b9-95 entry) reads the same seed's final answer at about 122 s
on this laptop in the browser and 119 s to about 167 s on CI's runners. Those times include the browser and worker
start-up; this node base is the engine's own time, which is what the tail adds to.

## U3 and U4: the timings and U4's compare

Owed (U3, U4).

## U5: the routing, measured before any word

Owed (U5).
