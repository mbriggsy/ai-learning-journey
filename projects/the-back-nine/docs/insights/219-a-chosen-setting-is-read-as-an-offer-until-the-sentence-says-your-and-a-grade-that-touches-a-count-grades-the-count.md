---
title: "A chosen setting is read as an offer until the sentence says \"your\", and a grade that touches a count grades the count: \"without Guardrails. With it, off track\" was taken as an optional extra by nine of nine cold seats, and \"4 of 10 last, off track\" as four futures off track and six fine"
date: 2026-12-16
phase: gap 9, the headline where the chosen rule lowers the count (b9-111)
modules: [src/ui/copy.ts, src/ui/ruleScope.ts, src/ui/screens/retirement/probabilityView.ts]
tags: [headline, possessive, your, ownership, chosen-setting, optional-extra, without-with, spending-style, guardrails, grade, state-word, off-track, on-track, count, n-of-10, word-order, outcome-between, last-as-final, ceiling-form, lower-count, ring, cold-read, caddie, rosy, council-fallback, ruleLowerSentence]
---

## Problem

On a plan saved with Guardrails, where the rule lowers the count, the headline gives both counts. It was read cold three
times on 2026-12-16 (`docs/caddie/cold-read-log.md`, the b9-111 card). The figures were the same each time:

1. "…without Guardrails; with it, 4 of 10 last, off track." (`49a3ac221`). "Last" read as "final", and two spouses read
   four futures off track and six fine.
2. "…without Guardrails. With it, off track: the money lasts in 4 of 10." (`0f5aebeb1`). That misreading was gone. But all
   nine seats took Guardrails for an extra the couple could skip ("I took the 7 as ours"), and eight kept the higher
   count first.
3. "…with spending as entered. With your Guardrails, off track: the money lasts in 4 of 10." (`33b93e7f6`). Nine of nine
   said the couple chose it and that it lowers the count.

One form still failed on the third read. "With your Guardrails, about 14 in 100 more futures run out of money, which
reads on track" read as running out being on track, in all six of its reads.

## Root Cause

- **Whose it is.** "Without X; with it…" is how a product is offered. Nothing in the sentence said the couple had already
  chosen the setting, so the reader kept the figure that came without it.
- **What the grade grades.** A state word attaches to the nearest thing. Beside "4 of 10" it describes the four futures.
  Beside "run out of money" it describes running out. It was meant for the plan.

## Fix

The household's choice is named once, with "your". The grade comes first, then the outcome in words, then the count: "off
track: the money lasts in 4 of 10". Both changes were fallbacks the two councils had written down, so neither
needed a new sitting (`docs/decisions/spending-rule-council-lower-count.md`, "The words as they stand"). The
ceiling form took one more turn the same day: "it drops to on track: about 14 in 100 more futures run out of money". Six of
six then read it as a fall, and none read running out as on track.

> **Out of date (corrected 2026-12-17):** `ruleLowerSentence`, which wrote these forms, is gone since `8db586d0e`: the lead now
> gives the count with the style first ("Off track with your Guardrails: the money lasts in…") and the count without it second.
> The current words live in `src/ui/headlineWords.ts` and the `styled*` entries of `src/ui/copy.ts`.

## Key Insight

- **Say "your" wherever a sentence tells a household what its own setting does.** Without it, a chosen setting reads as an
  offer, and the reader keeps the count that leaves it out: here, the rosier one.
- **Put the outcome between a grade and a number.** Then read the grade against the words on each side of it, at every end
  of the range. A form that works for "off track" can fail for "on track".
- **Have each council write its fallback words and what would trigger them.** The next cold read can then settle the
  wording without another sitting.

## Also Applies To

- [[160]] (a joiner attaches to the figure it follows) and [[162]] (a reader acts on a sentence, not its truth value): the
  same habit, here with a grade and a setting.
- [[208]]: a correction rides at the rosy figure's level. Words have a limit, though: on the last read five of nine still
  took the big ring's count, which leaves the rule out, as their own.
- Any line of the form "without X … with X" about something the plan already holds: the subsidy rules, a Roth conversion,
  a claim age.
