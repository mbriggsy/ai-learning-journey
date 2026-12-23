---
title: A rendered defect is green on every check until someone looks — ten defects across Act 6's first seven units passed every gate and were caught only by an eye on the screenshots; open the builder's screenshots yourself, and make the arm that should have caught each one fail on it
date: 2026-11-25
phase: Act 6, the RightCapital clone (RC1 to RC7, b9-4 to b9-6, 2026-11-24)
modules: [e2e/held/rc-look.spec.ts, e2e/rc-screens.spec.ts, e2e/hcTextAudit.ts, src/viz/charts/]
tags: [look-audit, screenshots, eye-in-the-loop, orchestrator, builder-agent, green-checks, visual-defect, calm-but-wrong, ellipsis-exemption, planted-red, highcharts, fit, phone, clone, vacuous-audit, zero-labels, presence-count, html-overlay, donut, hole, geometric-check, assertCentreInHole, hcAudit, held-instrument, rc-look, RC_ONLY, env-filter, index-lookup, by-id, screenById, wrong-screen, rename, instrument-state, known-state, call-log, progress-mark, stepper-check, legend-paging, series-name, aligned-columns, unnamed-column, inherited-ira, svg-clip, narrow-column, full-width, living-drawer, row-audit, sr-only, hidden-input, base-ui-select, instrument-blind-spot, hyphen, word-split, range-check, no-break-space, nbsp, number-and-unit, every-n-years, fan-note, lone-word, orphan, text-wrap-pretty, text-pretty, blueprint-tile, fix-the-class, field-order, decision-tree, refusal-order, form-layout, home-sale-drawer, sub-row, note-placement, one-time-row, action-items-tray, layout-plant, worst-case-plant, audit-pairs, hcTextFailures, highcharts-credit, credits, axis-label, spacingBottom, stress-test, eleven-bars, shared-row, both-of-you, joint-loan, blueprint, position-is-meaning, midpoint, lone-item, first-cell, longest-string, plant-the-longest, name-wrap, separator-dot, button-is-one-box, still-needed-doors, MissingFactLines, seed-strings]
---

## Problem

Each Act 6 unit came back from its builder with every check green: typecheck, lint, the unit tests it reached, its e2e
arms, and the builder's own look audit where it ran one. An eye on the builder's screenshots then found a defect in
each of the first three units:

- RC1 (`6ded3110`): hovering one chart series faded the other series' printed values to near-invisible.
- RC2a (`06e19238`): the tray's row label was cut to "Monthly spending in retireme…". The builder's look audit had
  exempted ellipsis.
- RC2b (`65021841`): the phone menu's headings rendered in the old serif. Figtree had never been loaded in the main
  app, and the old heading rules leaked inside the new shell.

RC4 (b9-5) added four more, each green on every check: odds labels printed over the neighbouring bars, a phone chart
showing 2 of 11 years, two balance bars of about $1.1mm and $675k drawn the same height, and a worded ring centre
spilling out of its ring at the ceiling. RC5 to RC7 (b9-6) added three: "It sits close to the line" printed beside two
kept what-ifs when neither half was the plan; the fan's right edge labelled "Plan horizon" where the fan really stops at
the thin-cohort cut, 20 years short of the horizon on `retired`, so the run-out chart's "about 8 in 100" sat beside the
whole plan's 12 as two answers to one question (on Snapshot since RC3; found by the orchestrator in RC7's screenshots
and fixed in `a7add642`); and phone rows squeezed to one letter per line, the RC5 builder's own catch.

## Root Cause

A check tests what someone thought to test. Every one of these was a way the screen could be wrong that no assertion
named: a fade nobody measured, an ellipsis the audit was told to forgive, a font nobody checked was loaded, a label true
on one chart and false on the next. Two of them (the equal bars and "Plan horizon") were calm-but-wrong: the page looked
finished and told the household something false. A builder reviewing its own screenshots looks for what it built, and
its audit carries its own exemptions, so the defect passes both.

## Fix

The orchestrator opens the builder's screenshots itself at both sizes on every unit, never the builder's summary of
them (the held look instrument `e2e/held/rc-look.spec.ts` writes them to `temp/rc-shots/<unit>/`). After each catch,
the builder made the arm that should have caught it fail on it, planted once and seen red: `e2e/hcTextAudit.ts`'s
`hcMarks` / `hcMarkFailures` (every bar and label inside the frame, no label over a mark or another label), planted in
source and kept as a permanent arm; the drawn-height ratio check for the balance bars in `e2e/rc-screens.spec.ts`; a
look audit that counts an ellipsis as clipped.

## Key Insight

Green checks prove the screen does what the checks name. A new screen's defects are mostly the ones nobody named yet,
and only an eye finds those. So the look is a gate the orchestrator runs with its own eyes on every unit, and each
thing the eye catches becomes a check, planted red once, so the next unit cannot ship it again. An audit with an
exemption ("ellipsis is fine") cannot see the class it exempts.

## Also Applies To

- [[069]]: comprehension holes in copy are the same class for words; only a cold reader finds them.
- [[157]]: a builder's "all green" is a report until the orchestrator re-runs it; its screenshots are part of that
  report.
- [[123]]: a screenshot proves one frame; the look finds the defect, the measured catalog proves it is gone everywhere.
- Every remaining clone unit (RC8 onward), and any chart re-hosted in a new box.

## Extended (2026-11-25): a clean audit can be blind, because it saw none of what it checks or checked the wrong page

Two more audits in Act 6's second milestone came back clean and proved nothing.

**An audit that reads one layer passes words drawn on another** (RC12, `c2ff8488`, b9-11). Investment's donuts are
Highcharts pies with the centre words in HTML over the hole (`Donut` in `src/viz/charts/InvestmentCharts.tsx`, its
`[data-donut-centre]` layer). `hcAudit` (`e2e/hcTextAudit.ts`) reads only the SVG text Highcharts draws: data labels,
axis labels and titles, plot-line labels, legend items. The rings print none of those, so the text audit in
`auditRings` (`e2e/rc-screens.spec.ts`), run with nothing required (`{ texts: [], counts: {} }`), reads zero labels and
passes whatever the centre does: too big, faded, outside the hole, or missing. The builder added `assertCentreInHole`
beside it: each centre line at the floor size or more and unfaded, every corner of its text inside the hole's circle,
and "no centre words" as a failure when there are none. Its plant (the centre text made too big) went red once. One
watch-out on the fix: the hole's size in the check, `DONUT_HOLE = 0.64`, is a copy of `DONUT_INNER = '64%'` in
`src/viz/charts/donutOptions.ts`, so a hole shrunk in source alone leaves the check measuring against the old, larger
circle. The kit `Ring` (`src/ui/kit/Ring.tsx`) lays its centre and caption over its SVG the same way; RC4's spill there
(in the Problem above) was found by eye, and no e2e arm yet measures those words against the circle.

**A held instrument that indexes into a filtered list shoots the wrong screen** (milestone 2's review, `a883c5e40`,
b9-12). In `e2e/held/rc-look.spec.ts`, RC11 (`912caf66a`) renamed the screen list `ALL_SCREENS` and gave the old name,
`SCREENS`, to a copy filtered by the `RC_ONLY` environment variable. RC11's and RC12's new code looked screens up by id,
but nine older lookups kept their positions on the old name, which now meant the filtered list: `HEALTH = SCREENS[2]`,
`CLAIMS = SCREENS[6]`, `TAX = SCREENS[4]`, `CASH_FLOWS = SCREENS[3]` and five more. With no filter they were still right.
Under a filter they were not (with `RC_ONLY=probability,health-care,social-security`, for one, `SCREENS[2]` is Social
Security). In a capture run during the review, the shots named "health-care" showed Social Security, and the audit on
them was clean, because it audited the page in front of it; the Health Care tray capture, which runs only when
`[data-health-charts]` is on the page, skipped without a word. Only opening the picture found it. The fix is
`screenById`, a lookup by id in the unfiltered `ALL_SCREENS`, now used by every capture block (its landmine is in
`docs/landmines.md`, "The fit gate and e2e").

What both add: a clean audit means nothing until it shows it looked at the right thing. Give an audit a presence count,
so "found none" fails where something must be there (insight 029's presence companion, for an audit). Measure words in
the layer they are drawn in, or with a geometric check of your own. Pick what a capture shows by its name, never by its
position in a list that a filter, an environment variable or a reorder can change, and when a rename hands an old name
to a new meaning, check every reader that already used the name. The eye on the shot stays the last check: it is the
only one that reads the page itself, so it is the only one that catches an instrument aimed at the wrong page.

## Extended (2026-11-26): the instrument's own assumptions and a progress mark are claims too

**A look instrument that toggles shell-level state from an assumed state undoes what an earlier capture left open**
(RC18, `6fef3010`): the tray's handle state lives on the shell and survives a page move, so a capture that pressed the
handle "to open it" shut the tray an earlier capture had opened, then timed out waiting on a row it had just hidden. The
run read as a slow machine until the call log's waiting locator named the row. Put the instrument in a known state
before acting (read the handle's `aria-expanded`, then press only if needed), and read the call log before blaming the
machine.

**A progress mark is a claim the look must check against the facts it summarizes** (RC14, `c43d7a50`): the look found
every setup step marked ✓ while the box under Complete listed that step's missing facts, and "· 5 more" hid what
Complete still needed. Mark a step done only on its own facts and its own check (milestone 3's round 1 made the box name
every fact; round 2 dropped a step's ✓ when its check refuses).

## Extended (2026-11-27, b9-7's U13 look `5a06e5d9`): a series can break a chart through its name alone, and a column beside named groups needs a name too

- **The name, not the data, broke the legend.** Highcharts' aligned legend columns all take the widest item's width.
  Adding "From inherited IRAs" halved the phone legend's columns, so seven rows passed the share of the chart a legend
  may take, and the legend paged ("1/2"), cutting "From Roth" in half. The text audit reads no SVG clip, so it passed.
  A new series' name is a layout change; look at the legend at PHONE.
- **The eye's third catch was words.** Beside two named inherited groups, the household's own unnamed "Required
  withdrawal" column read as the year's whole required amount: it stood blank in 2026 while about $8,755 was required
  from the inherited IRAs. Once some columns name whose money they hold, an unnamed one reads as all of it. Name it too.

## Extended (2026-11-27, gap 4's U8 look `b67796a0` and the line half's review round 2 `3598bae0`): an audit's own blind spots come first, and a break between two whole words passes every word check

- **A layout no check named** (U8, b9-16). The Living drawer's new rate read-back and the date route's note ran five
  lines each in the row's narrow right column, beside an empty left one. Nothing overflowed and no word broke, so every
  arm passed. The eye moved both to the row's full width under the grid.
- **The audit flagged its own blind spots before the page's** (U8's fit arm, b9-16). The check that every box sits
  inside the row first caught the kit's hidden inputs: the ChoiceGroup's radios are screen-reader-only and Base UI's
  Select carries a hidden form input, each a 1 px box off the flow at x 0–1, outside the row. Then a word-split check
  over Probability's column caught "extra-coverage" breaking after its hyphen, which prose may do. Both were the
  instrument's faults, not the page's. The arms now measure what a person sees: the `[data-choice]` labels, the text
  boxes, and the parts of a word between hyphens (`/[^\s-]+/` in the Gap 4 · U15 arm). The landmine is in
  `docs/landmines.md`, "The fit gate and e2e".
- **A number torn from its unit** (round 2, b9-18). The eye, at 1440×731 and 390 on `datefixed`, `daterising` and
  `daterepeat`, found the date route's fan note breaking "5" from "years" at both sizes. It had caught the same break on
  the tray in U9 (`653aee4e`, b9-15), and that fix went to the one string it saw (`trayLineEvery`, no-break spaces). U8
  and U15, written later the same evening, then wrote six more "every N years" strings with plain spaces, the fan note's
  sentence (`budgetRepeatInFirstYear`) among them. Round 2 changed every one in prose: W's repeat sentence, the
  first-year repeat sentence, Probability's clause and Blueprint's four repeat values, all in `src/ui/copy.ts`.
- **A last word alone on its line** (round 2, b9-18). A Blueprint tile's value read "…going up 5% a" over a lone "year"
  at both sizes. The tile values now take `text-pretty` (CSS `text-wrap: pretty`, in `Tile`,
  `src/ui/screens/profile/Blueprint.tsx`), which balances the last lines.

What these add: a word-split check reads whole words, so a break between two words passes it, whether it tears a number
from its unit or leaves one word alone on a line. Hold a number to its unit with a no-break space in the copy, and let a
short wrapped value balance with `text-wrap: pretty`. When the eye catches one break of a shape, fix every string of that
shape in the same pass (grep for the shape), because the next unit writes it again. And when an audit goes red, first
ask whether it measured something a person sees: a hidden input or a hyphen is the instrument's blind spot, not the
page's fault.

## Extended (2026-11-29, gap 5's U11 look and the one-time what-if build's U4 look): a form's field order is a layout, and a row's words go under the box they explain

- **The decision tree's order left each box alone** (U11, b9-2, `d4faa717`). The sale drawer laid its fields out in its
  decision tree's order (sold for, paid, kept), so each money box sat alone in the left column beside an empty one.
  Every fit arm passed: nothing overflowed or broke. The cure put the two today's-dollars figures (what it sells for,
  what is kept) in one row, gave the price paid (in its own year's dollars) a row of its own, and reordered
  `buildHomeSale` (`src/intake/oneTimeInflow.ts`) to refuse kept before paid, in the drawer's new order.
- **A sub-row's note sat over the wrong line** (U4, b9-9, `826cbed3`). The tray's one-time row put its four-line note
  under its picker, so the year box the note explained sat four lines further down, and a refused year's words sat
  above the box that held them. The fit arm passed at all three sizes. The eye at 1440 found it; while a move is
  chosen, the lines now sit under the year box.

What they add: group a form's fields by the frame the reader fills them in (today's dollars together, the past price
alone), then make the code's refusal order follow the screen, never the screen follow the code. A row with a sub-row
puts its words on the item's last row, under the box they explain. No overflow check sees either one: both layouts fit
and read wrong.

## Extended (2026-12-09, the engine-stresses plan's U2 `8bb0c6bd` and U9's plant): a layout plant passes every check its audit never runs

U9 (b9-45) laid Stress Test out for eleven bars by planting eleven bars at the ceiling count and the worst-case notes
into the live page, measuring at his window and the phone, then removing the plant. The next unit, U2 (b9-46), added
the fifth real bar to `health`, and the last bar's name ("every stress at once") ran 20 px into the "Highcharts.com"
credit at the chart's bottom right, with every RC11 fit arm green. The eleven-bar plant had pushed the last name even
further right and missed it the same way: `hcTextFailures` (`e2e/hcTextAudit.ts`) compares each data label with the
marks, the plot lines and the other data labels, and never an axis label, a title or a legend item with the credit. U2
found it by looking, and gave the credit a band of its own (`stressBarsOptions.ts`, the laptop's `spacingBottom` 8 →
16, off the plot). The audit's gap is the register's Tier 2 *The chart-text audit never checks a chart's words against
its "Highcharts.com" credit…*, with every other chart that puts a bottom-right credit beside a category axis still
unmeasured.

> **Out of date (corrected 2026-12-23):** the audit's gap. Since `a53e6d38a` (2026-12-10) the audit compares every shown
> chart word with the credit, and each data label with the plot-line labels. The current checks live in `hcTextFailures`
> (`e2e/hcTextAudit.ts`).

What it adds: a plant is a worst-case input, and it proves only what the audit reading it compares. Before trusting a
plant, write down which pairs of on-screen things the audit checks against each other (here: data label × mark, data
label × plot line, data label × data label) and which it does not (axis labels, titles, the legend, the credit), then
look at the planted frame yourself for the pairs it skips.

## Extended (2026-12-09, gap 4's U13 look, `aff31b50`): a row shared by two columns passes every fit number while it reads as one column's

Blueprint's Net Worth tab puts a joint loan once, in a "Both of you" row under the two people's columns. With a single
joint loan (`?seed=mortgage`, 1440×731) the tile sat in that row's left cell, directly under Alex's column: on the page,
unbroken, unscrolled, every arm green. It read as Alex's loan under a label that said otherwise. Only the eye check saw
it. The tile now sits centred under both columns at a column tile's width, and the U13 arm in `e2e/rc-screens.spec.ts`
checks its centre against the columns' midpoint (within 2 px) and its width.

What it adds: where one thing belongs to two, its position is part of what it says. A fit arm asks whether a thing is on
the page and whole. For anything shared between two columns, people or groups, also assert where it sits against both
(its centre on their midpoint, or its box spanning both), and look at the case with exactly one shared item, where a
grid's default puts it in the first cell.

## Extended (2026-12-10, b9-61's still-needed doors, `f1660b4d`): a look proves the strings it showed, so put the slot's longest string in the frame

The still-needed doors made each name in "Still needed: …" a button that opens its fact's drawer, on Snapshot,
Probability and Cash Flows. The pilot walked them in a real browser at 1440×731 and 390×844 on `?seed=mortgage` with a
person switched to working, and every measure was right. That household's three names are 33 characters or fewer
("Other investment income each year" is the longest). The line can print names of 44 to 80 characters, and on the phone
those wrap. A button is one box however its words wrap, so the separator dot set after the button sat beside the
wrapped name's first line: "Benchmark Silver plan, monthly (whole ·" over "household)", and one fact read as two. The
review's adversary found it (finding 1); the walk's seed had no name long enough to wrap. The fix puts the
dot inside the name's button, in one no-wrap run with the name's last word, hidden from the button's spoken name
(`src/ui/screens/MissingFactLines.tsx`). The final walk set the two longest names into the live line at 390 px.

What it adds: an eye on a screenshot sees only the strings the seed carries, and a wrap is where a short seed hides a
layout's fault. Before a browser look at a slot that prints names from a list, find the longest string the slot can
take (grep the labels it draws from) and put it in the frame, set into the live line where no seed carries it.
