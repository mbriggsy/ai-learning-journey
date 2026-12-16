---
title: "A headline figure must be computed on the SAME population its own caveat names — the pay-check MEASURED bullet led with survivor shortfalls of ~$33,197 / ~$15,372 a year taken over every death row, then said only the deaths the engine draws count; 379 of those rows were deaths the engine never draws"
date: 2026-10-21
phase: D7 queue 1(a) — the working-year pay check, measurement → council
modules: [src/engine/longevity.ts, src/engine/simulate.ts, docs/backlog.md]
tags: [measurement, population, reachability, caveat, headline, calm-but-wrong, red-team, council, survivor, dev-seeds, directional-caveat, unit, claim-years, path-years, re-derive, intake-gates, carried, window, time-axis, same-moment, one-path-vs-many, fan-k-plus-one, statistic-mismatch, denominator, definition, range-members, fingerprint-count, quoted-out-of-table, fold-time, gathered-not-predicted, by-year-arrays, fix-round-findings, event-name, yearBelowPlan, skipped-raise, saved-clause, relative-clause, n-in-100, futures-that, share-of-the-group, joint-count, lost-and-saved-counts, fact-3]
---

## Problem

The pay-check measurement's skeptic walked every single-death timeline on the eight date seeds and wrote 3,080 rows, each
marked `reachable` or not. The pilot condensed it into the register's MEASURED bullet: "`dip` comes up short by as much as
~$33,197 a year and `datemixed` by as much as ~$15,372 … Only the deaths the engine actually draws count: none before 65.
Within those, it is about 0.8–1.5 % of paths." The same figures went to Briggsy in chat as "go short by up to $33,000 a
year". Every sentence was individually defensible; the bullet as a whole was false. The council's red team re-read the
rows file: on reachable rows `datemixed` is never short and `dip` has ONE short path-year (~0.8 %, −$14,474), all of it a
retirement-only budget line charged in a working year. The $33,197 and $15,372 exist only on deaths the engine cannot
draw (271 + 108 rows). Every opening seat of the council had reasoned from the false headline.

## Root Cause

The magnitude and the caveat were computed over DIFFERENT populations: the max was taken over all rows, the qualifier
("only reachable deaths count") was applied in prose afterwards, and the one sentence that did both ("within those, about
0.8–1.5 %") quoted a probability without re-computing the magnitude beside it. A reader binds the number to the caveat
that follows it, so the caveat silently promotes an unreachable maximum to a reachable one. The skeptic's own write-up had
the split right; the pilot's summary collapsed it while compressing.

## Fix

The bullet was rewritten from the rows file (`survivor-rows.json`, filtered on `reachable`): reachable counts and
magnitudes first, the unreachable counts named as such, the earnings-test lower bound as its own labelled case. The chair
and the pilot each re-counted independently before the correction landed (council `wf_2247c0df-73b`; `docs/council-log.md`
2026-10-21). The memory note carrying the same figure was corrected in the same pass.

## Key Insight

**Every figure in a sentence must be computed on the population that sentence's caveat names — filter FIRST, then take
the max, the mean or the count.** When a summary pairs a magnitude with a scope qualifier ("only X counts", "within the
draws the engine makes", "on the seeds we ship"), recompute the magnitude under the qualifier; never let prose do the
filtering. The tell: a sentence whose number came from one query and whose qualifier came from reading the column next
to it.

## Also Applies To

- Every measurement bullet the register carries (MEASURED / Seen blocks): reach counts, worst-case dollars, "N of 10".
- Probability-plus-magnitude pairs anywhere ("~2 of 10 futures, up to $X") — both halves on the same filter.
- Council and Caddie briefs: an elder reasons from the brief's headline, so a mis-filtered brief poisons every seat.
- [[135]] — write the prediction down before measuring; this is the same discipline one step later, at the summary.
- [[214]] (2026-12-11): a cause label printed beside a count is a claim about that count's population, and a verifier's matching counts do not clear it; and [[164]]'s 2026-12-11 extension: a ruling's stated reason is run on the household where the lever it relies on has no purchase.

## Extended (2026-11-23): the population includes the caveat's direction, the count's unit, every gate before the engine, and the window

Four later cases, each a figure whose population was named wrong or not at all:
- **A directional caveat is a claim about the population too.** "Low path counts under-count this, read it as a
  floor" sat beside the demotion-frequency probe's 15 % at 400 paths. It was backwards: 11 % at 1,600. One run at 4×
  the paths took five minutes and inverted the conclusion. A caveat worth writing beside a number is worth one more run.
- **A count needs its unit, and a verifier who re-derives it.** The pilot's U11 write-up said K5 reached "13 more
  households"; the truth was 25 claim years. Three more figures had no key set or the wrong unit (360,000 readings of
  36,000 path-years). Every tool was green. Only a verifier re-deriving each count from the raw output caught them.
- **Every gate between the household and the engine filters the population, not just the engine's own.** U1's first
  draft gave `datecoststale` a credit stream and a crown prediction from the engine's carry rule (asked = S ≥ $1). But
  that seed's W is stale, and R7 carries nothing on a stale W, so the intake never hands the engine that credit. The
  verifier caught it, and the stream tool then recorded `carried` per seed.
- **A range quoted beside a window must be read on that window.** The register said `date`'s left over runs
  "$16,985 → $59,986 across 2026–2034". The $59,986 is 2035's; across 2026–2034 the left over peaks at $37,223. U1
  measured every year and corrected both lines.

**Rule:** name a figure's population on every axis it has (which households, through which gates, in which unit,
over which years), and have someone re-derive the count from raw output before it leaves the record. A direction
written beside a number ("read it as a floor") is a claim, so measure it or drop it.

## Extended (2026-12-08, b9-37's middle line): a one-path figure beside a many-futures figure is compared at the same moment, over the same people

Comparisons' steady caption gained a line naming the many futures' middle beside the steady path's end (`84a58d4`). The
register had quoted the fan's median "at year 32, $1,489,850", but a ledger row t is the end of calendar year start + t,
which the fan stores at k = t + 1: the matching reading was $1,466,660, a year later. And a different statistic would
have flipped the claim: Probability's bar (each future's balance at the second death) sits under the steady end on
`surpluswidestrelief` ($3.53mm against $3.65mm) while the fan sits above it ($3.83mm), so "the middle of the many
futures runs higher" printed as a blanket line would have been false there. The gate reads the fan at k = t + 1, on the
drawn years only, keyed to the rows' own answer, and words the line from which way the two figures fall
(`steadyBesideMiddle`). **What it adds:** a comparison's population has a time axis too: the same year-end, the same
people living, the same statistic, or the claim holds on one household and reverses on the next.

## Extended (2026-12-15, gap 9's measurements, b9-86 and b9-87): a figure no cell reads still needs its definition, a range quoted "on these N" names its members, and two true counts of one column each say what they count

- **A denominator (`530705c86`, `a3f254c3e`; `docs/decisions/spending-rule-measure.md`, the two-way table's
  correction).** The table printed "230,207 futures have a first death in a rule year". It was the script's
  `d − sy < na`, which lets a death before the start year through, and the verifier got other counts and left it open.
  Re-derived from the saved event files it is three named groups: 225,755 with a restart year (B-death's own count),
  1,762 with the death in the start year, 2,690 with it before. A code-for-code compare of the two trees on the last
  two groups showed no cell moved.
- **A range (the verifier's finding 5, corrected).** "1.0856 to 1.5481 on these 12" was the nine of one class. One of
  the twelve implied a scale under 1, and the saved dumps gave 0.8092 to 1.5481 over all twelve.
- **A unit (`1c6028fdc`, council `wf_726df344-d3d`).** The record's summary said the limits flip moved the reading on
  "19 of 20" rows, which counts fingerprints. The council's dossier carried it as the share of futures that last,
  where the column reads 17 down, 3 unchanged, none up. Seats re-counted the column themselves, and the seat's words
  use 17 (`docs/decisions/spending-rule-council-r5e-bounds.md`).

What it adds: give every printed figure its definition, even one no cell reads; name the members behind a range; and
a count carries its unit wherever it is quoted. "Rows whose reading moved at all" is never "plans that last less
often".

## Extended (2026-12-15, gap 9's U7 passes 3 to 3c, b9-95, and U10's fix round 2, `8d59995d5` and `be6e22cff`): a printed figure is gathered from the years its count includes, and a count is named by the event that makes it on every style

- **Gathered, not predicted.** Pass 3 of the rule row's price figure (`36883370f`) was read by six blind lenses with
  an adversary each (`wf_028c58b3-02f`): 40 findings, 5 high after verification. Pass 3b's focused check
  (`wf_f2772c70-32e`): 16, 2 high. Pass 3c's (`wf_543d7c47-cd5`): 9, each low or refuted after verification. Each fix
  round's findings sat in the code that round added, and one defect came back three times: a figure predicted from the
  plan's inputs where the sentence is about what futures did (a count by lowest year where the sentence says "a year",
  changed in `36883370f`; a limit's dollars read off the plan's by-year arrays, `53246934e`; a year at the plan read as
  on a limit, `db2d99438`). Pass 3c's subject is the cure: each base's limit figures come from the years the count
  includes.
- **Named by its event.** The engine's "any funded year under the plan" (`8d59995d5`) is a cut count on Floor and
  Ceiling and not on Guardrails, where a skipped raise alone puts a year under the plan (1,372 of `budgetguardrails`'
  1,906 counted futures have no cut). The same trap sat in the saved clause's "after it cut spending" (183 of 424 saved
  futures have no cut), caught by the replay and not by the council; with the skip on it now reads "after a cut or a
  skipped raise took spending below" (`be6e22cff`).

What it adds: gather every printed figure at fold time from the same futures and years its count includes, never
predict it from the plan. Before a count gets a verb, list every event that puts a future in it, on each style that
prints it.

## Extended (2026-12-16, the year after a run-out's U8, `a0d20515a`): "N in 100 futures that …" is read as a share of the futures it describes

Probability's fact 3 printed "About 31 in 100 futures that last on your plan without Guardrails run out with it". The
count was right: 620 of all 2,000 futures. But "that last on your plan" sits on the noun, so it reads as a share of the
1,402 that last, and that share is 44 in 100. Read that way the line is rosier than the truth (about 22 futures lost in
100, not 31). The saved count had the same fault in the gloomy direction: 21 in 100 printed, where the saved are 424 of
the 598 that run out, 71 in 100. A council had fixed the words (`docs/decisions/spending-rule-council-run-outs.md`,
ruling 3) and the base went unnoticed. Three of six fresh seats raised it and every refuter kept it.

What it adds: the clause after "futures" names the population, whatever the code divides by. For a count over everyone,
put both conditions inside the sentence: "In about 31 in 100 futures, your plan lasts without Guardrails and runs out of
money with it". For a share of a group, divide by the group.
