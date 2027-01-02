---
title: "A fixed em-reserve is a guess that drifts — reserve layout by stacking the REAL content hidden"
date: 2026-07-03
phase: Act 3 (the levers)
modules: []
tags: [reserve, layout-shift, hidden-stack, known-alternatives, next-state-forms, pinned-answer, transient-line, overlay-padding, fold-law, absolute-position, provisional-tag, data-spend, pending-to-sized, first-frame, scoped-form, reserveClauseFor, door-arm, real-transition, rules-head, share-by-construction, landing, reserve-all-forms, caption-seat, reserve-cost, routine-change, side-drafts, widest-figure, phone-reserve, survivor-row, widest-form-first, shared-chart, copied-height, stressPhoneHeight, care-bars]
---

# A fixed em-reserve is a guess that drifts — reserve layout by stacking the REAL content hidden

## Problem
The odds-ladder's hover readout reserved its height with `min-block-size: 2.6em` ("two lines"). Live, the longest reading wrapped to two REAL lines taller than 2.6em (leading × font-size arithmetic missed), so the box grew on hover and the entire right column jumped — on every single sweep across the dots. Briggsy: "quite jarring."

## Root Cause
An em-reserve encodes a *prediction* about how content wraps: it must simultaneously get the font size, line height, the longest string, AND the container width right — and the width varies per viewport. Any drift (a longer copy string, a narrower pane, a leading token change) silently invalidates the number, and the failure mode is exactly the layout shift the reserve existed to prevent. Insight 035 ("reserve the box") said WHAT; a magic number is the wrong HOW.

## Fix
Reserve structurally: render EVERY possible reading permanently, stacked in one CSS-grid cell (`grid-area: 1 / 1`), `visibility: hidden` except the active one. The cell is always exactly as tall as the tallest reading wraps *at the current width* — correct at every viewport, under any future copy edit, with no number to maintain. (n ≤ 11 spans; visibility toggling costs nothing, and `aria-hidden` on the box keeps the a11y tree single-sourced from the per-dot labels.) Proven live: one distinct readout height and one distinct chart position across all eleven positions.

## Key Insight
When a box must never change size across a set of KNOWN alternatives, don't estimate the maximum — *render* the maximum: stack all alternatives in one cell and toggle visibility. The browser's layout engine computes the true max-wrap for free, per width. An em/px reserve is only honest when the content is genuinely unbounded (user text), where a max-height + overflow policy is the decision — for a closed set it's a guess wearing a constant's confidence.

## Also Applies To
Any swap-on-hover/scrub readout (the band's box reserved differently — audit it under long locale strings); tab panels sized to the tallest tab; toggle button labels ("Save"/"Saving…") that shift width — same pattern with one row.

## Extended (2026-11-23): the known alternatives are the forms the NEXT state can take, not the current one

The workbench's pinned answer (`src/ui/workbench/PinnedAnswer.tsx`) stacked its real lines over a hidden copy of the
current lead, so its box held the current answer's height and grew when the next answer took a longer form: U8's
landing walk (the run held in-page, every frame compared) caught a dated lead ("about 9 years out") becoming the
no-date one, which wrapped and pushed the page switch down 16 px at 1440. The hidden copy now stacks every lead and
second line the next answer can take (`reserveForms`, including the aged-plan forms the review found missing). A
reserve for a box that changes on an event must enumerate the states the event can produce; reserving what is on
screen protects only against changes that cannot happen.

> **Out of date (corrected 2026-12-08):** `PinnedAnswer.tsx` was deleted with the workbench room at Act 6 · RC2b (`65021841`, 2026-11-24). The current `reserveForms` lives in `src/ui/workbench/pinnedLines.ts`, read by `src/ui/shell/Shell.tsx`; Probability's spend clause reserves the same way through `reserveClauseFor` in `src/ui/verdictSentence.ts`.

## Extended (2026-11-23, b9-5's W9-R7): on a fold-law frame, a transient line can overlay the padding instead of taking a row

Two lines come and go with the engine on the Result: W9-R7's re-figuring line and the date's provisional tag. On the
one-frame (fold-law) frame neither a row of their own nor a reserved row was affordable: in the flow they would push
the spine's protected disclaimer past the fold for the length of a run (R5), and a reserve would cost the date hero its
place at every final. Positioned absolute above the two-pane lead (`bottom: 100%`, inside `.result`'s 32 px short-tier
padding), they take no row at all: verdict-to-disclaimer stays 671.1 px with and without them at 1440, 1536 and 1280,
and the date headline sits on its settled pixel through the provisional (`c644ec2f`). The overlay has two limits, and
they are part of the lesson: it holds one line only (a wrap climbs above the page top), and only on the two-pane tier
(on the scrolling tiers a raised root font would push an overlay off the page, so the slot stays in the flow there).
When the frame cannot spare a row, look for space the layout already reserves (padding, a gutter) and state the
conditions under which the overlay still fits.

## Extended (2026-12-08, b9-32's door arm): an arm's first frame is whatever the app has finished when it reads, and a reserve is proven only across the landing the frame really makes

The rules line group's (a) (`f2ee123`) put the plan's subsidy rules at the head of Probability's room sentence beside a
side that runs other rules ("Under the bigger discount your plan assumes, there looks to be room…"). The door arm was
written to read that sentence sized in the door's first frame. It read the pending lead instead: on `healthnc` the
door's first frame caught the plan's spend solve still running (`data-spend="pending"`, the room sentence its lead
alone) as well as current law's run. The arm now waits for `[data-metrics] [data-spend]` to read `sized` before
asserting words, logs the state it caught, and checks that nothing below moves across the real landing, pending to
sized (`docs/landmines.md`, the fit gate's door bullet). That span is what proved the reserve: planted without the scoped
form in its reserve (`reserveClauseFor`, `src/ui/verdictSentence.ts`), the difference line moved 24 px at the landing,
which no check of a single settled frame could see.

**What it adds.** The known alternatives a reserve stacks include every form a new argument (here the rules head) gives
each state. And a test of the reserve reads the frames the app really passes through: read the state attribute the frame
caught (`data-spend`) before asserting its words, and compare positions across the real transition, never between two
frames the plan imagined.

## Extended (2026-12-15, gap 9's U7, `d254cd44c`): a line shared by comparing two texts changes seat at a landing, and a reserve built from the forms in play shrinks when they change

The rule's caption was said once under both halves whenever the halves' captions were equal. With a what-if in flight
over the plan's faded copy they were equal; at the landing they were not, so the caption split into the halves and
moved the column, the handle and Apply. It is now shared only when both halves show the plan's own reading by
construction, so it changes seat at Refresh and never at a landing, and the reserves hold both rules' forms, not only
the forms in play.

What it adds: share a line by construction, never by comparing its texts, and build a reserve from every form the
seat can show. Neither fault moves a row's top, so a fit check reads bottoms and what sits below them.

## Extended (2026-12-15, gap 9's U7, `1f17e3cf2`, `e987eba1f`, `f507d7e20` and `650f65928`): hold room only for what routinely changes, at widths read from the side's own drafts, and measure a slot's widest form before choosing its words

- **Hold for the event, not for every state.** The date block first held every R12 state's widest words, as the
  plan's reserve line asked: 65 to 90 px of blank under the price sentence on every styled date page, and
  `dateguardrails`' caveat 12.1 px inside 731. On that route only the plan's own answer changes the words, and the rest
  of its column moves then anyway, so the reserve was cut to the "Not final yet." tag (the caveat at 654.3;
  `1f17e3cf2`).
- **Read the widths from the side.** The caption's reserve held its widest form with `$999,999` four times. Read from
  the side's own drafts instead (its own rule on a plan half, dollars as wide as its own planned spending), each landed
  caption lost a line with no word cut (685.7 to 665.4 px, 665.4 to 645.1), and at the phone tier the facts groups'
  reserve, about 100 px of white after each group, was dropped (`e987eba1f`; `b9-94-u7-walk\builder-pass2.md`).
- **Measure the widest form first.** "As the survivor, without Floor and Ceiling: 9 of 10" fit its 363 px half with 8 px
  to spare, but the ceiling form ("...: better than 9 in 10") measured 436 px, two lines, so holding its room put a blank
  line under the count on every styled plan. "As the survivor, without it: ..." (the rule's row sits above it) keeps a
  ceiling count on one line (`f507d7e20`, then `650f65928`, item D; pass 4's brief had asked for the seeds' widths
  only).

What it adds: before holding room, ask which event changes the words and whether the page already moves at that event;
hold only what changes without such a move, at widths read from what this side can print; and measure every form a
slot can print, its widest first, before choosing its words.

## Extended (2027-01-02, `0bc6a68ec`): a height copied beside a shared chart is a guess the next change makes wrong

Health Care's two care bars draw through Stress Test's chart. Stress Test gave the chart's credit a row of its own on the phone
and raised its own height to pay for it (`ac18e70e7`). Health Care held its own copy of the old height, 172 px, so there the
credit's row came out of the bars: 2 px between two names where the rule is 6. Both pages now read one function,
`stressPhoneHeight` (`src/viz/charts/stressBarsOptions.ts`), beside the spacing it pays for.

What it adds: a shared chart's height is worked out where its rows are, never typed by each page that draws it. Before
changing its spacing, list every page that draws it.
