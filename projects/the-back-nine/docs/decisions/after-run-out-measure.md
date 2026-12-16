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

**Measured 2026-12-15 (b9-109)**, on the tree at `943d46f99` (U4 on main; "new") and on U4's frozen copy of U10's commit
`b53c2b35a` ("old", the same `git archive` U4's compare used). Nothing in `src/` changed. Every figure below is in the
probe's output files; each heading names the table of `tables.txt` it comes from (T0 to T11).

**What it reads.** The six styled keys, each built the way `scripts/engine-sweep/record.ts` builds it (a dev seed, or for
`recbudgetguardrails` the aged plant through the save, the codec round trip and the hydrate):

- the retired route, `budgetguardrails`, `floorceiling` and `recbudgetguardrails`: the spine at its shipped 2,000
  futures through the app's wire call (`runEngine`, then `fromWire`);
- the date route, `dateguardrails`, `datencguardrails` and `datefloorceiling`: the final-tier date search (16,000
  futures), then the one candidate the date block reads.

Every sentence and form comes from Probability's own view (`probabilityView`), fed the real answer. The probe traces every
`slots.*` call the view makes, and a form is the slot whose words sit in the printed sentence. On the retired route the
pair is read the same way: your plan beside a what-if that switches the household to the other rule (the style lever
through `applyBundle`, run on the same seed).

**The probe.** A copy of `scripts/measure-spending-rule.ts` with a `--u5` mode added, outside the repo:
`C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-108-after-run-out\measure-u5\measure-u5.ts`.
It was run from the project folder:

- new: `pnpm exec tsx --tsconfig ./tsconfig.json <probe> --u5 --keys=<keys> --out=<folder>\new`;
- old: the same command with `--tsconfig <that folder>\..\build-u4\base\tsconfig.json`, so every `@…` import binds to
  the frozen copy's own `src`.

The retired keys and the planted household below ran in one call, each date key in a call of its own, and each call
ran alone. The outputs are `measure-u5\new\<key>.json` and `measure-u5\old\<key>.json`.
`measure-u5\tables.py` turns them into `measure-u5\tables.txt`, the tables T0 to T11 these sections quote.

**The method and its proof (table T0).** Gap 9's record (§6) proved a measurement by running each future alone and
showing the pieces add back up to the engine's own reading. This does the same. Each future is run alone, by name, on
the run's own draws, at one future. Its one-future reading's ratio in each year is that future's ratio in the fold (the
median of one value is that value).

Those ratios were then reduced again with the engine's own median (`bandPercentile` at 0.5) over the populations the
fold uses. The result equals the engine's `Distribution.rule`, bit for bit, in every year of all six per-year arrays:
the median ratio, the living count, the run-out count, and the same three for the futures with one of you on your own.
That held on all nine readings a side, old and new: the six keys and the three pair what-ifs (`recbudgetguardrails`' is
`budgetguardrails`' own). Future by future, both run-out years, the lowest ratio, the years lived and the first-death
year also agree, 2,000 of 2,000 and 16,000 of 16,000.

On the new side, fact 3's block was rebuilt from the same pieces. Each year's paid dollars are its ratio times its
living spending as entered (`cashTermsForYear`'s own terms). In every base the rebuilt block has the engine's years,
futures and years with nothing, exactly. Its medians are the engine's too: the gap is $0 everywhere but one base, where
it is $0.000000000007.

On the date route, the candidate run again (`buildCandidateParams` at the rule's date, then `simulate`) and reduced by
`reduceRuleFacts` equals the search outcome's `rule.facts[offset]`, field for field, on all three keys and both sides.
Only after that were the tables read.

### The stop year each page reads (T1)

The date block reads one candidate: the rule's own date (`ruleDateWords`, `rule.facts[r.offsetYears]`). In its "later"
state it also reads the year before's count of lost futures, and in its "none found" state the last candidate's; U4
moves neither field, and no shipped key is in either state.

| Key | Where Probability reads the rule |
|---|---|
| `budgetguardrails`, `recbudgetguardrails` | the spine (the same params: digest `3ed79156b23bc38a` for both) |
| `floorceiling` | the spine |
| `dateguardrails` | the rule's date, 2033 (7 years out), "sooner" than the date as entered, 2035 |
| `datencguardrails` | the rule's date, 2026 (today), the "same" as the date as entered |
| `datefloorceiling` | the rule's date, 2034 (8 years out), "sooner" than 2035 |

### Fact 1, fact 4 and the pair: old and new (T2, T3, T4)

The middle column of each table counts how many of the figure's futures had run out by fact 1's age (insight 141: each
count over the population its figure reads). "At or below" is the count of futures whose year sits at or below the
median (insight 216).

**Fact 1** (the typical future at Alex's 90):

| Reading | Futures read | Of them run out by then | Old | New | At or below the median, old → new |
|---|---|---|---|---|---|
| `budgetguardrails` (and `recbudgetguardrails`) | 1,157 | 24 (16 in that very year) | 84.70% | 84.70% | 579 → 580 |
| `floorceiling` | 1,316 | 7 | 100% | 100% | 979 → 979 |
| `dateguardrails` at 2033 | 9,516 | 1,048 (164 in that year) | 89.18% | **86.06%** | 4,760 → 4,783 (run-outs among them 588 → 1,022) |
| `datencguardrails` at 2026 | 10,419 | 1 | 85.90% | 85.90% | 5,214 → 5,214 |
| `datefloorceiling` at 2034 | 9,516 | 807 | 100% | 100% | 6,226 → 6,226 |
| `budgetguardrails`' Floor and Ceiling what-if | 1,157 | 67 | 100% | 100% | 1,020 → 1,020 |
| `floorceiling`'s Guardrails what-if | 1,316 | 2 (both in that year) | 89.54% | **89.50%** | 660 → 658 |

**Fact 4** (Floor and Ceiling's share with one of you on your own; Guardrails' fact 4 is its count of cuts):

| Reading | Futures read | Of them run out by then | Old | New |
|---|---|---|---|---|
| `floorceiling` | 986 | 6 | 100% | 100% |
| `datefloorceiling` at 2034 | 7,573 | 699 | 100% | 100% |
| `budgetguardrails`' Floor and Ceiling what-if | 933 | 63 | 100% | 100% |

Only two printed figures move. `dateguardrails`' fact 1 moves from 89% to 86%, in fact 1 and in its caption's
sooner-date price. The pair's Guardrails side on `floorceiling` moves from 90% to 89%. Everywhere else the median does
not move: its run-out futures sat at or below it before and after, except one on `budgetguardrails` that crossed from
above it to below, where the median held because two futures sit at its level (T2).

Inside the populations, the run-out futures' own median falls a long way: on `budgetguardrails` from 73.79% to 36.74%,
and on `dateguardrails` from 85.99% to 18.63% (T2).

**The forms, read through the view.** Every fact 1 is `probabilityRuleFactDrift`, old and new. Every printed fact 4 is
`probabilityRuleFactSurvivorDrift`, old and new.

No reading lands in a half-or-more form, before or after: not fact 1, not fact 4, not the pair. The largest share run
out is `dateguardrails`' 1,048 of 9,516 (11%), which is 1 in 10 or more but under half. The half-or-more cases exist
only at the early date candidates, which no shipped page reads (T9): stopping today, in a year or in two, on both date
keys. Stopping today, 7,908 of `dateguardrails`' 9,516 have run out by 90, and 5,960 of `datefloorceiling`'s 7,573 in
fact 4.

**The pair** (T4). It prints on every retired key, old and new. Neither side has 1 in 10 or more futures run out, so
today's drop never fires; half or more, U6's new key, would not fire either. The cell's words change on `floorceiling`
alone: "spends 90% of what its side spends with Guardrails" becomes "89%". The date route shows no pair: the pair law is
the retired route's.

### The captions (T2b)

Every caption keeps its form. The figure moves in one, `dateguardrails`' sooner caption: "with Guardrails, the typical
future spends at most 89% …" becomes "at most 86% …". The run-out lead still opens the caption on `dateguardrails`,
`datefloorceiling` and the Floor and Ceiling half of `budgetguardrails`' pair. The drift form still opens it on
`budgetguardrails` and `datencguardrails`, and the pinned form on `floorceiling`.

### Fact 3's figure (T5; new only, since the block did not exist before U4)

What a year after the run-out paid for living, as a median over every such year (the run-out year left out). The plan's
living spending for the same years is beside it. "At or below" counts the years whose paid figure sits at or below the
median.

| Reading | Base | Paid (median) | As entered (median) | Years, futures | At or below | With nothing left |
|---|---|---|---|---|---|---|
| `budgetguardrails` | the two of you | $21,084.64 | $59,600 | 7 years, 2 futures (fewer than 1 in 100) | 4 of 7 | 0 |
| | one of you | $11,435.72 | $51,500 | 647 years, 140 futures (about 7 in 100) | 378 of 647 | 0 |
| `floorceiling` | the two of you | $42,980.24 | $78,000 | 8 years, 2 futures (fewer than 1 in 100) | 4 of 8 | 0 |
| | one of you | $25,233.31 | $58,500 | 157 years, 36 futures (about 2 in 100) | 81 of 157 | 0 |
| `dateguardrails` at 2033 | the two of you | $25,355.60 | $66,000 | 1,602 years, 339 futures (about 2 in 100) | 813 of 1,602 | 0 |
| | one of you | $10,368.92 | $57,000 | 13,157 years, 2,049 futures (about 13 in 100) | 6,637 of 13,157 | 0 |
| `datencguardrails` at 2026 | the two of you | $39,877.50 | $78,000 | 4 years, 2 futures (fewer than 1 in 100) | 2 of 4 | 0 |
| | one of you | $22,433.15 | $58,500 | 191 years, 56 futures (fewer than 1 in 100) | 105 of 191 | 0 |
| `datefloorceiling` at 2034 | the two of you | $25,355.60 | $66,000 | 1,094 years, 238 futures (about 1 in 100) | 571 of 1,094 | 0 |
| | one of you | $10,368.92 | $57,000 | 10,722 years, 1,660 futures (about 10 in 100) | 5,564 of 10,722 | 0 |

`recbudgetguardrails` reads `budgetguardrails`' figures exactly. The pair what-ifs are in T5.

**What the table shows.**

- **No year has nothing left.** No year on any shipped reading paid $0 for living; the lowest is $755, one year of
  `dateguardrails`' one-of-you base.
- **The figure barely moves with time or the markets.** Within a base, the median by year after the run-out stays
  within 3% from the first year on. On `dateguardrails`' one-of-you base, for example, it reads $10,618 in the first
  year, $10,557 in the second and $10,369 from the third. Only 4 of that base's 13,157 years sit under half its median,
  each in the first year after its run-out; their cause was not traced. Every other base has none. So A5's premise, that
  the figure reads almost like a plan figure, is measured true.
- **Every median sits below the plan's own essentials in its base.** On `dateguardrails` one of you is paid $10,369
  against essentials of $42,000, and the two of you $25,356 against $46,000; on `budgetguardrails`, $11,436 against
  $38,000 and $21,085 against $41,600. The essentials figures are the engine's `coupleEssentials` and
  `survivorEssentials` (T5).
- **The two date keys share their medians.** They are the same household on the same draws, and a year after a run-out
  pays from income, which no rule moves. Their populations differ.
- **m7 stands with tax in.** The plan's Problem Frame quotes m7's 22% and 36% for `budgetguardrails`, read before income
  tax. With tax in, the medians read 22.2% and 35.4% of the plan.

### A3: fact 2, and the re-rank by lowest paid year (T6)

Fact 2 is identical old and new: every field but the two moved ratios and the new block, on all eight readings and at
every one of the eleven date candidates on each date key. Settings' quoted figure is fact 2's too (below).

The re-rank ranks every future by its lowest paid year from the rule's start, with no run-out branch. The pick is the
nearest rank at 1 in 10.

| Reading | Run-outs against the pick | Shipped fact 2 | Re-ranked |
|---|---|---|---|
| `budgetguardrails`, `recbudgetguardrails` | 174 against 200 | 69.80% | 69.80% (the same) |
| `floorceiling` | 44 against 200 | 85.00% | 85.00% (the same) |
| `datencguardrails` | 67 against 1,600 | 60.32% | 60.32% (the same) |
| `floorceiling`'s Guardrails what-if | 43 against 200 | 65.48% | 65.63% (higher) |
| `dateguardrails` | 2,305 against 1,600 | the run-out count (the pick ran out) | 18.41%, a run-out future's paid year |
| `datefloorceiling` | 1,879 against 1,600 | the run-out count | 19.04%, a run-out future's paid year |
| `budgetguardrails`' Floor and Ceiling what-if | 392 against 200 | the run-out count | 22.21%, a run-out future's paid year |

This is A3's case, measured. Where fewer than 1 in 10 futures run out, the re-rank prints the same level or a higher
one, never a gloomier one. Where 1 in 10 or more run out, the page prints the run-out count, and the re-rank would print
a run-out year's paid share as if it were a level.

As a check, on every future that lasts, its lowest year re-read equals the engine's own `lowestRatio`, on all eight
readings.

### The counts (T7)

- **A6: run-outs before a planned Social Security claim. None.** 0 of fact 1's population on every shipped reading:
  0 of 1,157 (`budgetguardrails`, `recbudgetguardrails` and its what-if), 0 of 1,316 (`floorceiling` and its what-if),
  0 of 9,516 (`dateguardrails`, `datefloorceiling`) and 0 of 10,419 (`datencguardrails`). The same holds over fact 4's
  population and over every run-out.
  - A run-out counts here when, in its run-out year, a living person with a benefit has a claim year still ahead.
  - `budgetguardrails`' two have claimed already (claim years 1 and 3 years ago). `floorceiling` and `datencguardrails`
    claim in years 1 and 2, and no future runs out that early. The date keys claim in years 8 and 9, and none runs out
    before.
- **Years with nothing left for living: none.** 0 in every base of every reading.
- **A4: run-outs before the rule's start year: none.** 0 on every reading, so no deposit is forfeited. The date keys
  carry deposits, but none runs out while still working.
- **One-time money dated after a run-out: 0, and by construction.** None of the six keys, nor either pair what-if,
  carries any one-time money. The count cannot be measured on a styled seed.

### The rule chart's lane (T8)

| Household | Market | The rule runs out | As entered | The plan as entered after it | What the rule's years paid (`ruleLivingFromRunOut`) |
|---|---|---|---|---|---|
| `budgetguardrails` at a typed 8% start (the skip on: `ruleChartView.test.ts`' "the engine's own household") | steady | 2043 | lasts | $360,500 (7 × $51,500, 2043 to 2049) | **$86,219.11**: $14,814, $12,029, $11,979, $11,928, $11,876, $11,823, $11,770 |
| the same | rough | 2042 | 2044 | none (not a lost future) | none |

The first year, 2043, is the run-out year, paid partly from the last savings. Every year sits far under the rule's last
ask that year (133.10% of $51,500, or $68,546.50).

No shipped key's lane loses a future in either market: in all twelve lanes the rule lasts, so `ruleLivingFromRunOut` is
absent. On the old side the field does not exist; U3 added it.

**Added by U8 (2026-12-16).** Since the key figure's council the engine prices both sides to the plan's last year where both
run out, so the table's second row has figures now. From the council's clerk (`spending-rule-council-u8-key-figure.md`, the
dossier), and the built lane prints the same totals at the page's grain (`ruleChartView.test.ts` pins the sentence on the engine's own rows):

| The typed 8% household, rough | With the rule (out in 2042) | As entered, paid (out in 2044) |
|---|---|---|
| 2026 to 2041 | $1,028,671.36 | $953,600.00 |
| 2042 to 2049 | $130,405.33: $46,922, $12,079, $12,029, $11,979, $11,928, $11,876, $11,823, $11,770 | $188,847.09: $59,600, $51,500, $18,371, then the same $11,979 to $11,770 |
| 2026 to 2049 | $1,159,076.69 | $1,142,447.09 (asked for: $1,373,700) |

In the steady market the plan as entered ends 2049 with $162,267.00 left, $148,581.83 of it pre-tax.

### Settings' quoted figure (T11)

`copy.settingsSpendRuleIncome` quotes record 9401's run on `retired`. Re-read with `--counts --rules=G,G0
--seeds=retired` on both sides, every figure it quotes is unchanged: the worst 1 in 10 at 65.48%, the share that lasts
97.85%, 1,104 cuts, and 88.05% as entered.

Only fact 1's median moves there, from 89.54% to 89.50%, and the sentence does not quote it. Its earlier-rule figures
(74.65%, 99.10%, 310 cuts) come from a rebuilt copy of a retired engine that no tree code runs.

### Stop conditions 5 and 7

- **Stop condition 7 does not fire.** A6's count is 0 on every shipped reading: 0 of 1,157, 0 of 1,316, 0 of 9,516 and
  0 of 10,419 futures in fact 1's population, against the line of 1 in 1,000. A6 goes to U8 as its own Tier 0 entry
  with this count. U11's Methodology names claiming Social Security earlier than planned as left out.
- **Stop condition 5 does not fire.** Each ruled form keeps its premise and its reach, old and new:
  - **The run-out-led caption** (`spending-rule-council-run-outs.md`, ruling 2). It leads where the 1-in-10 pick ran
    out: `dateguardrails`, `datefloorceiling` and the Floor and Ceiling half of `budgetguardrails`' pair. Fact 2 is
    identical, so that reach is unchanged. Its premise, that a run-out is the worse price than a decade at the
    essentials, is now measured: every after-run-out median sits below its base's essentials.
  - **Fact 2's pinned form** (ruling 1, item 3). Its premise, an event count over funded years, is untouched: U4 moves
    no funded year, and the form reaches the same pages.
  - **The never-below sentence.** It prints on no shipped reading, old or new.

  Ruling 1's dissent wants a cold read of whether readers take the pinned essentials for the worst case once the money
  runs out. It now has its figure: $41,600 of essentials against $21,085 paid after a run-out on `budgetguardrails`.
  That is for U8's read. The date-seat council's note quotes `dateguardrails`' "at most 89%" for the seat's next
  sitting; it now reads 86%.

### What the words units must not say

The figures above contradict these:

1. **"A future that has run out counts at what it last spent … so the true share can only be lower."** Fact 1, fact 4
   and the pair still print it on main, and it is now false wherever a run-out sits in the population. Such a future
   counts at what its year paid. U6 removes it as planned; no form may keep it.
2. **"At most" in the drift caption, on its old reason.** The printed share now counts paid years. Those are floored
   in the run-out year and capped at the last ask, both gloomy. The only rosy approximation the plan names, A6, reaches
   no shipped reading. Nothing measured leaves the printed share above the true one, so "at most" has no premise (R10).
3. **A claim that the half-or-more forms reach a shipped page.** None does (T2 to T4, T9). Their only reach is at the
   date keys' first three candidates, which no page reads, so their tests stay hand-built.
4. **A year with nothing left, on any shipped page.** 0 such years. The clause is for hand-built blocks.
5. **Fact 3's two-of-you figure as typical, without its population.** On `budgetguardrails`, `floorceiling` and
   `datencguardrails` it comes from 2 futures (4 to 8 years), fewer than 1 in 100.
6. **A year after a run-out spends "what your other income pays"**, in fact 3, the ran-out caption's clause or U7's
   sentence. The figure is income less tax, premiums, the held medical and the loans, capped at the last ask. U7's
   first year is the run-out year itself, partly paid from savings: $14,814 against about $12,000 after.

### What this does not measure

- Each date key at a stop year other than the rule's own date. T9 gives every candidate's facts from the engine, but no
  page reads them there.
- Whether a pair sits at the cap (the rule's last ask). The probe does not read the last ask future by future, so the
  cap count is not here.
- The cause of the four low first years on `dateguardrails`' one-of-you base.
- The frame. U6 measures the widest words (stop condition 6).

## U6: the frame readings (stop condition 6)

**Read 2026-12-15 (b9-110)** on Windows, at his window (1440×731 at 2 dpr) and on the phone (390×844 at 3 dpr), each
harness run alone on a quiet tree, with U6's words in the tree (uncommitted at the time; the commit that carries them
carries this section). Both runs pass: `pnpm verify:fit -g "spending rule on Probability"` 9 of 9 (35.5 s) and
`-g "spending rule's date on Probability"` 3 of 3 (1.8 min).

**What U6 changed in the first frame.** Every caption form got shorter or kept its length: the ran-out caption's clause
("Once a future’s money is gone, it spends only what’s left of your income.", 73 characters) took the stopgap's place (74),
and the drift form lost "at most". The captions' reserves hold the widest of each, so the caption boxes could only stay or
shrink. The difference cell's reserve grew: the drift pair's second sentence now gives each side's count of the futures
that had run out by then (its widest form, with "fewer than 1 in 100" on both sides, replaces pass 3's 93-character hedge).
Fact 1, fact 3 and fact 4 grew; the facts follow the first frame on both routes.

| Arm | Reading (px from the top of the window) |
|---|---|
| `budgetguardrails`, at load | rule rows 517.2; caption 684.7; caveat 417.6; facts 962.2 to 1,683.7 |
| `floorceiling`, at load | rule rows 517.2; caption 654.7; caveat 417.6; facts 889.6 to 1,672.0 |
| `floorceiling`, Guardrails what-if (style only), landed | rows and captions 722.2, unmoved at the landing; difference cell 509.0; caveat 561.6; facts 991.1 to 2,467.3, unmoved |
| `budgetguardrails`, a line lowered, landed | rows and captions 661.3, unmoved; difference cell 365.0; caveat 417.6 |
| `budgetguardrails`, the two-change what-if, landed | captions 722.2 and 701.9; caveat 633.6 |
| `floorceiling`, the style taken off, landed | caption 722.2; caveat 441.6 |
| `datencguardrails` (same), at load and after a what-if | caption 440.8; block 464.8; moved notes 708.3; caveat 573.4; unmoved at the landing |
| `dateguardrails` (sooner), at load | caption and block 509.4; caveat 694.9 |
| phone, `floorceiling` and `budgetguardrails` | the reading order holds; each facts group as tall as its words (1,374.7 and 1,269.5); no sideways scroll |
| phone, `datencguardrails` | the reading order holds; the block and the facts reachable |

Every caption reads what ruling 2's record read before U6 (684.7, 661.3, 722.2; `dateguardrails`' caveat 694.9), so the
tightest seat, the pair halves' 722.2 with 8.8 px to spare, did not move. Stop condition 6 does not fire.
