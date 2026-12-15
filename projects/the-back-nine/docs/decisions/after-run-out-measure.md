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

**U3 (2026-12-15, b9-109).** U1's probe, rerun unchanged with the same command, after every other check of the unit.
**Measured on the working tree on `b53c2b35a`** (U10 committed, U3's change not yet committed: the rule's pass hands
the overlay the tail's sink in every candidate of the search, the lane's figure, and the spine and tax-off fill), on
the replacement Lenovo with nothing else using the CPU (a 5-second sample beforehand: no process above 0.5 s), 7.4 GB
of memory free:

| Run | Time | Outcome |
|---|---|---|
| 1 | 90.7 s | `7a6d188cd98be4d2`, dates, rule read |
| 2 | 91.9 s | `7a6d188cd98be4d2`, dates, rule read |
| 3 | 91.8 s | `7a6d188cd98be4d2`, dates, rule read |
| **Median** | **91.8 s** | |

**Stop condition 4:** 91.8 s against the 106.1 s line, 3.8% over U1's 88.4 s base. It holds.

**The outcome:** the same hash as U1's, `7a6d188cd98be4d2`. Nothing on the many-futures path reads the tail (KTD9), and
the tail threw in no candidate's rule pass (a throw would read the rule unread and void its date, which moves the hash).

**U4 (2026-12-15, b9-109): the timing.** U1's probe, rerun unchanged with the same command, last and alone, after
every other check of the unit and after the compare below. **Measured on the working tree on `f6b21206d`** (U3
committed, U4's change not yet committed: the fold reads each year from a run-out through `runOutYearPaid` and gathers
fact 3's pairs in every candidate of the search), on the replacement Lenovo with nothing else using the CPU (a 5-second
sample beforehand: no process above 0.44 s), 7.0 GB of memory free, 07:31 to 07:36 EST:

| Run | Time | Outcome |
|---|---|---|
| 1 | 88.8 s | `1003003693ed2988`, dates, rule read |
| 2 | 89.4 s | `1003003693ed2988`, dates, rule read |
| 3 | 89.4 s | `1003003693ed2988`, dates, rule read |
| **Median** | **89.4 s** | |

**Stop condition 4:** 89.4 s against the 106.1 s line, 1.1% over U1's 88.4 s base. It holds.

**The outcome:** `1003003693ed2988`, no longer U1's `7a6d188cd98be4d2`. The reading moves by design (each candidate's
facts: fact 1's drift, fact 4's share and fact 3's new block); the compare below shows nothing else moved, and the rule
reads in every run.

**U4: the field-by-field compare (KTD9).** Part 2P's probe (`b9-105-u11\build-2p\snap2p.mts`), extended to KTD9's keys,
in this build's record folder (`build-u4\snapU4.mts`, `build-u4\compareU4.mjs`). Its base is U10's commit `b53c2b35a`,
frozen by `git archive` (so a U3 move inside a predicted arm would show as an unexpected field); the tree is U4's
working tree on `f6b21206d`. Each run's whole result is written with every non-integer number as its float64 bits:
each styled retired key's spine at 2,000 futures through `runEngine` and back through `fromWire`; each date key's date
search at both tiers (provisional 2,000, final 16,000) and its deep run (`buildTableBase`'s crowned candidate through
`runEngine`, record.ts's `deep` arm); and the unstyled controls. The compare asserts on every key and tier that every
rule reading reads (`kind` `'read'`, no `unread`), that the only fields that differ are `medianRatioByYear`,
`survivorMedianRatioByYear`, `drift.ratio`, `survivorDrift.ratio` (at any depth, `ruleSummary` and the date outcomes'
facts included) and the added `afterRunOut` block, and that every moved ratio is at or below its old value. A
self-test (a moved `survivalFraction` and a raised ratio planted in a copy of the tree's snapshot) reads FAIL on both.

| Key | Arm | Result |
|---|---|---|
| `budgetguardrails` | spine (wire, fromWire) | `rule.medianRatioByYear` 23 years lower (at most 0.5346), `survivorMedianRatioByYear` 21 lower (at most 0.5346); `afterRunOut` added on the reading and on `ruleSummary`'s facts; fact 1's drift unmoved (0.847 at 90, 24 of 1,157 run out) |
| `recbudgetguardrails` | spine | the same figures as `budgetguardrails` |
| `floorceiling` | spine | each median 1 year lower (at most 0.1505); block added; drift and fact 4 unmoved (1 at 90) |
| `dateguardrails` | provisional | `drift.ratio` 10 candidates lower (at most 0.6939); block added on all 11 candidates' facts |
| `dateguardrails` | final | `drift.ratio` 9 candidates lower (at most 0.6822); block added on all 11 |
| `dateguardrails` | deep | each median 22 years lower (at most 0.0365); block added |
| `datencguardrails` | provisional | `drift.ratio` 1 candidate lower (Y4, 0.0013); block added on all 11 |
| `datencguardrails` | final | `drift.ratio` 1 candidate lower (Y1, 0.0012); block added on all 11 |
| `datencguardrails` | deep | `medianRatioByYear` 18 years lower, `survivorMedianRatioByYear` 19 (at most 0.0348); block added |
| `datefloorceiling` | provisional | `drift.ratio` and `survivorDrift.ratio` 4 candidates lower each (at most 0.8137); block added on all 11 |
| `datefloorceiling` | final | the same, 4 candidates each (at most 0.8137); block added on all 11 |
| `datefloorceiling` | deep | each median 11 years lower (at most 0.15); block added |
| `retired`, `budget` | spine | IDENTICAL |
| `datesplit` | provisional, final, deep | IDENTICAL |

**Verdict: PASS.** 423 moved ratios, every one strictly lower, none higher; no other field moved; every rule date and
track is unchanged (the rule's date stays at 7 on `dateguardrails`, 0 on `datencguardrails`, 8 on `datefloorceiling`, at
both tiers). The largest drops sit on the earliest date candidates, where most of fact 1's futures had run out by 90
(`dateguardrails` Y0 at the final tier: 0.8412 to 0.1863, 7,908 of 9,516 run out; `datefloorceiling` Y0: 1 to 0.1863,
7,429 of 9,516): there the median falls on a run-out future's paid share, the case U6's half-or-more forms are for. U5
measures the routing.

## U5: the routing, measured before any word

Owed (U5).
