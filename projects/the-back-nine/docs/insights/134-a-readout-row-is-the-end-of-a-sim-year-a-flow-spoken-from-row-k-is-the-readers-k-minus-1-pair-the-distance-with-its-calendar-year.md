---
title: "A readout row is the END of a sim-year: a STOCK at row k is 'k years out' but a FLOW at row k (a year's premiums) was paid during sim-year k−1 — speak the flow's distance as k−1 and pair it with the calendar year start + k − 1, or the card contradicts its own step card"
date: 2026-09-24
phase: Act 4 hardening (Briggsy's eye on the Medicare premium card — "seven years out — from what?")
modules: [src/ui/copy.ts, src/ui/healthSheetChrome.ts, src/intake/HealthcareSheet.tsx, src/shared/model.ts, src/ui/__tests__/healthSheetChrome.test.ts, src/ui/__tests__/healthSheetSeedGate.test.ts]
tags: [readout-clock, off-by-one, calendar-year, plan-clock, medicare, era-lines, copy-law, stock-vs-flow, single-producer, death-year, deathOffset, living-predicate, reviewer-disagreement, home-sale-exclusion, two-clocks, years-from-today, year-end, fan-clock, convention, unify, agesIn, whose-age]
---

## Problem

Briggsy read the 61/59 household's premium card cold: *"From about seven years out, while you're both on Medicare
… "* — "seven years out from WHAT?" The line had been DATED on 2026-09-14 from the wire's own `yearsFromNow`
(reviewed by 62 agents) and still floated: nothing on the card said what the years counted from, and a reader
adding 2026 + 7 got 2033, a year the household is not both on Medicare (the younger turns 65 in 2032).

## Root Cause

`HealthReadoutYear.yearsFromNow` is the fan's clock: row k = the END of sim-year k−1 (`model.ts`). That is exactly
right for a STOCK — the band's "Looking about 42 years out, your savings land between…" reads the balance AT row
42, which is 42 years from today. It is one too many for a FLOW: the premiums the medicare row carries were paid
DURING sim-year k−1, so row 7's ~$5,800 is 2032's bill, six years from now. The step card on the same sheet
already dated its anchor by the flow rule (`anchorCalendarYear = startCalendarYear + yearsIn`, `yearsIn =
anchor.yearsFromNow − 1` — council 2026-07-09 C4, the single-producer clock), while the era line two paragraphs
up spoke the raw row. Two conventions on one card; the fuck-off date route uses a third (a sim-year offset,
`startCalendarYear + offset`). Nobody noticed because no line printed a CALENDAR year beside its distance — the
only thing that makes an off-by-one visible to a reader.

## Fix

The era slots take a distance AND a calendar year (`irmaaStepEraStart(total, yearsFromNow, calendarYear)`,
`irmaaStepOnRampSpan(span, total, anchorYearsFromNow, anchorCalendarYear)`) in Briggsy's ruled form — *"About six
years from now, around 2032, while you're both on Medicare, …"* / *"Before that, starting about four years from now,
around 2030, and for about two years, …"*. The composer feeds both from ONE rule: calendar = start + k − 1,
distance = k − 1 − `yearsSincePlanBuilt` (the plan clock now reaches `composeHealthSheet` through the sheet's
`savedAnchor`, so an aged vault counts from today; a distance ≤ 0 keeps the year alone). Pins: the DATED arm
re-cut, an aged-vault arm, both seeds through the real engine, the plan clock through the component; six mutants red.

## Key Insight

**Before speaking a readout row's distance, ask whether the figure is a STOCK (a balance at the row's instant — k
years out) or a FLOW (something paid during the year that ENDS at the row — sim-year k−1, calendar start + k − 1).
Then print the calendar year beside the distance: a bare "N years out" can be off by one forever and no reader
can tell; "N years from now, around YYYY" is checkable against the household's own ages.** Corollary: when a
sheet already dates one figure by a ratified clock, every other dated figure on it must derive from that same
clock — a second convention on the same surface is a contradiction waiting for an eye.

## Also Applies To

Every flow spoken from a readout row: the ACA card's "the first N years" / "for about N years" spans, the
extras lines, any future "in year N the surcharge is …" sentence, the health sheet's discount fact. The band's
stock lines (`bandReadout*`, `bandAtRangeGone`'s "about N years out") are correct as rows. The fuck-off date's
`offsetYears` is a sim-year index already — do not "correct" it. The tape/Caddie corpus: a prediction about a
dated line should name the calendar it expects, so the tape can score the off-by-one class at all.

## Extended (2026-11-27, b9-1, gap 5's plan): when two reviewers disagree on an off-by-one, read the predicate that builds the year

Gap 5's plan leaves $500,000 of a main home's gain out of tax while both people are living (the year one dies
included) and in the first year after a death (its R8). Two independent helpers read the engine's death timing
opposite ways: the flow analyzer gave the survivor the $500,000 in the first two single years, the architecture pass
only in the first. The predicate settled it: `simulate.ts` counts a person as living while `t < deathOffset`, so they
are counted through the year they die, and the first single year is the year after. The flow analyzer's reading was
rosy by a year. The plan's AE3 now pins all three cases (a sale in the death year, the year after, and the second year
after).

What it adds: an off-by-one in the year a person stops counting is the same class as this insight's row-versus-year
slip, and two confident readings of it are a signal, not a vote. Read the predicate that builds the year, and never
pick the reading that sounds right.

## Extended (2026-12-08, b9-42): two clocks, both true at their instants, and why neither was unified

Comparisons labels the end-of-2058 balance "Sam’s age 91 (2058)"; Snapshot's fan labels the same balance "Ages 94 and
92" (the register's closed *Comparisons and Snapshot's fan label the same year-end balance with ages one apart…*). The
fan runs on years from today: point k is k years after the plan's start, at today's ages plus k (`fanLabels`' `agesAt`),
and its moments (a stop, a Medicare start) sit at the start of the year they begin (`bandAnnotations.ts`'s `workStops` is
the year offset). Every ledger chart prints a year's end with that year's ages (`yearOf`, `agesIn`). Under ages from the
birth year alone, the model's ages turn at New Year, so December 31, 2058 is Sam's 91 and January 1, 2059 is Sam's 92:
both labels are true at their own instant.

Unifying breaks a real reading either way. On year-ends, the fan would start a year younger than the household (today's
balance is the end of last year), and a 2031 stop would sit at the tick labelled 2030. On the fan's clock, Comparisons'
last point would land in a year the plan never reaches, and Comparisons would part from Cash Flows' table, where the
exact figures live. A third option, labelling the fan's points "the start of 2059", was refused too: year 0 is the
build year, so in December the home chart would call today "the start of 2026". The fix that shipped was the narrow
one: a one-age sentence now names whose age it is ("at Alex’s age 92"). The one sentence that crosses the clocks reads the
fan at k = t + 1, the same instant.

**What it adds:** before unifying two conventions, write out what each one's own chart needs from it (a start point
at today, event markers at a year's start, agreement with a table) and test the unified form against each need. Two
conventions that are each true where they are drawn can be the right answer. Then name the moment wherever a sentence
crosses from one to the other.
