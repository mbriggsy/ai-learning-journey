---
title: A stress that can only help is not a stress — the RC11 plan offered "the ACA subsidy rules switch" wherever someone has years before 65, but every shipped seed is already on current law's smaller discount, so the only switch left was to the bigger one, and its bar would have risen under "stress" and lifted Combined; a scenario whose direction depends on the plan's own setting is offered only where it points down
date: 2026-11-25
phase: Act 6 (RC11 Stress Test, b9-11)
modules: [src/intake/stress.ts, src/intake/whatIf.ts, src/ui/copy.ts, src/intake/__tests__/stress.test.ts]
tags: [stress-test, scenario-direction, sign, downside, false-comfort, rosy, aca, subsidy, enhanced-subsidies, current-law, combined, refusal-by-name, stressOffer, already-current-law, lever, toggle, calm-but-wrong, above-baseline, cliff, one-way, marketplace-limit, irmaa-step, smooth-effect, stress-rises, refusal-kinds, missing-input, not-run, silence-as-coverage, corpus-rule-13, stressNotRunNoOop, historical-sequence, anchor-year, rough-future, still-working, sequence-placement, caption-claim]
---

## Problem

The RC11 plan (`docs/plans/6-rightcapital-ui-plan.md`, RC11) listed three stresses, one of them "The ACA subsidy rules
switch" (the `aca-subsidy` lever, "offered only when someone has years before 65"). Its only gate was reach. No shipped
dev seed sets `enhancedSubsidies` (a grep of `src/ui/devSeeds.ts` finds none), and an absent flag means the statutory
cliff regime, current law (`src/shared/model.ts`, `enhancedSubsidies`). So on every seed that passes that gate,
`?seed=health` among them, a "switch" could only go to the bigger discount. Its bar would rise above Baseline under the title "Stress test", and
Combined, built from every stress at once, would be lifted by it. That is false comfort on a page whose whole job is
the downside.

## Root Cause

The plan named the scenario as a switch of a setting, not as a move in one direction. A switch is worse or better
depending on where the plan already sits: for a plan counting on the bigger discount it is a real stress, and for a plan
already on current law it is the hopeful case. The reach gate ("someone has years before 65") checks that the
scenario touches the plan. It says nothing about which way it pushes.

## Fix

The RC11 builder (`912caf66`) made the stress one-way and gated it on direction:

- `applyStress` writes `{ kind: 'aca-subsidy', enhanced: false }` through `applyBundle` (the plan's own lever write), so
  the stress can only move a plan to current law.

  > **Out of date (corrected 2026-12-08):** `applyStress` no longer goes through `applyBundle`; it calls the lever's shared writer directly, with the same one-way result. The current write lives in `src/intake/stress.ts`, `applyStress`'s subsidy arm (`withEnhancedSubsidies`).
- `stressOffer` returns `{ kind: 'already-current-law' }` unless `draft.enhancedSubsidies === true`. The bar is not drawn,
  and the page and the tray say why in `copy.stressRefusedCurrentLaw`: "your plan already uses current law's smaller
  discount, the cautious case, so switching the rules could only help. It isn't a stress for your plan."
- Combined never carries it. Its choices skip every stress the plan does not offer (`useStress.ts`), and
  `applyStresses` stops at the first refusal anyway (`stress.test.ts` pins `health` with the subsidy stress chosen
  refusing as `already-current-law`).

Still open (the register's milestone 2 leftovers, *The subsidy-rules stress is offered on today's ages, not on
marketplace years at the plan's stop*): the reach half of the gate, `healthcarePriced`, reads today's ages. So a working
plan whose years before 65 all sit on an employer plan can draw a subsidy bar equal to Baseline. That bar is true and
never rosy, and the module header says so.

## Key Insight

Before drawing a scenario as a downside, work out its direction on THIS plan. An edit that sets a field to a value is
worse or better depending on the value the plan already holds. If the plan can already sit at the cautious value, the
"stress" is either nothing or an upside. Offer it only where it points down, refuse it by name everywhere else, and
keep it out of any combined bar. Watch for a scenario named as a "switch", "toggle" or "change" instead of as a one-way
move ("to current law", "20% less"). A reach check (does this touch the plan?) is not a direction check (which way does
it push?).

## Also Applies To

- Map gap 8's coming engine stresses (market drops, higher inflation, higher taxes, lower returns, longer lives): write
  each as a one-way move from whatever the plan already assumes for that input, the way RC11's Social Security
  stress (every `pia` scaled down) and out-of-pocket stress (the figure scaled up) already are.
- Any toggle lever reused as a stress. The Action Items tray's subsidy-rules item (`trayView.ts`, `aca-subsidy`) is a
  what-if, and Probability compares it (`triesSubsidyRules`), so it may honestly go either way. A bar under a "stress"
  title cannot.
- Combined bars and other sums of scenarios: a sum takes the direction of each part, so one upside part hides inside a
  total that still reads as "worse".

## Extended (2026-12-09): a one-way input can still raise the odds where it crosses a cliff

The engine-stresses plan (map item 8) said RC11's three stresses never rise. U1 (`8c105cc8`, b9-45) corrected it:
Social Security can. A smaller benefit is less income, and less income can drop a year under a line where a cost tied
to income jumps: current law's marketplace discount ends whole past its limit, and Medicare's income surcharge rises in
steps. Below such a line the year saves more than the benefit it lost. Every smooth effect of the cut (the tax on the
benefit, the discount's slope) saves less than it costs, so only a cliff can flip the sign. The other two RC11 stresses
cannot rise: a higher out-of-pocket figure is more spending, drawn as more income, and current law's discount is never
larger than the bigger one it replaces.

The same cliffs reached every stress built after it. By U6, seven of the nine (Social Security and all six new ones)
carried a sentence for a bar above Baseline (`src/intake/stress.ts`' docblock, "WHICH CAN READ ABOVE BASELINE"): lower
returns, both market drops and higher taxes through smaller savings (smaller required withdrawals, a smaller taxable
yield), higher inflation through shrinking dollar-fixed costs and the same lines, and a longer life only for a couple
(more years lived as two). None of the six rose on any seed its unit measured, so the words exist for a plan nobody has
probed yet.

**What it adds:** "one-way" is a claim about the input, not about the answer. Before calling a stress one-way, list
every cliff its input crosses on the way to the answer (a limit where a benefit ends whole, a surcharge step, a
bracket's jump) and give the bar its above-Baseline words wherever one exists. A smooth chain cannot flip the sign; a
cliff can.

## Extended (2026-12-09): a refusal list that mixes "doesn't apply" with "a number is missing" reads the missing number as covered

U7's Caddie walk (`7cb0fa7b`, b9-50; the cold-read log's 2026-12-09 card) read one line under the chart: "Not run on
your plan: Market drop at retirement, Out-of-pocket medical and Marketplace discount." Two of those truly do not apply.
Out-of-pocket medical was refused because the plan had no out-of-pocket figure. Four seats read the line as "medical
costs don't apply to us". That is the taste corpus's rule 13 (`.claude/skills/caddie/taste-corpus.md`): silence must
never read as coverage. The fix took the missing figure out of the list into its own sentence in the same note
(`copy.stressNotRunNoOop`: "Out-of-pocket medical isn’t run: your plan has no out-of-pocket figure yet.").

> **Out of date (corrected 2026-12-10):** that sentence was reworded, and the refusal split in two. Under a budget a
> blank card is now a fact the answer waits for, so only a plan with no budget shows the sentence, and an answered $0 is
> its own refusal that stays on the not-run list. The current words live in `src/ui/copy.ts` (`stressNotRunNoOop`,
> `stressRefusedZeroOop`) and the split in `stressOffer` (`src/intake/stress.ts`).

**What it adds:** a refusal by name is not enough when refusals of different kinds share one list. The list's frame
("not run on your plan") lends every name its most common reason. A refusal for a missing input is a question owed to
the household (D7: ask for it), so it gets its own sentence that says the number is missing, never a seat in a list of
things that don't apply.

## Extended (2026-12-15, gap 9's U10 fix round 2, `27ea0a651`): a named historical sequence has an anchor year, and on a still-working plan it lands where the name is false

The rough future replays history from 1966 on the plan's first year. A household that stops work in 2035 meets 1966
to 1974 while still working and retires into 1975, under a caption that read "the worst 30-year start for a retiree".
Measured both ways (`b9-101-u10-read\m1-rough-start\`, outside the repo), the placement was gloomier on money
(`dateguardrails` as entered runs out in 2058; with 1966 at retirement it lasts to 2059) and calmer on the rule's chart
(1 cut and no year at the essentials, against 3 cuts and 14 years). Moving the window to retirement was vetoed as
rosier, so the words changed and the engine did not: a still-working caption says where history's years land
("History's 1966 lands on 2026, while you're still working, ... Work stops in 2035, which meets history's 1975, after
the drop."; council `wf_fda96909-e52`).

What it adds: a scenario named after a history ("the worst start for a retiree", "the 2008 crash") is anchored to a
year. Check where that year lands on every route, retired and still working, before the words name it, and measure which
way a move would read before making it.
