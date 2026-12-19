---
title: A capture harness that visits addresses misses every state behind a click — since Act 6 the Caddie walk shot each page at its default tab with no drawer open, so no drawer, drill or tab was ever pre-walked (the gift half shipped with no walk at all) and U11's pre-walk first reached none of the states it was owed; name the states a pre-walk owes and prove the bundle holds each before any seat reads
date: 2026-11-29
phase: gap 5 (one-time money in), U11's Caddie pre-walk (b9-3, 2026-11-28)
modules: [e2e/caddie-walk.spec.ts, .claude/skills/caddie/SKILL.md]
tags: [caddie, pre-walk, capture-harness, walk-harness, bundle, states, drawer, drill, tab, route-walk, address-walk, SEED_EXTRAS, coverage, cold-read, act-6, interaction-state, presence-check, gift-half, home-sale, instrument-shape, SOLVE_GOAL, goal, leave-more, pay-less-tax, harness-setting, default-setting, solve-walk, wrong-branch, hinge, solver-18, crown-goal, KTD16, face, waiting-words, aria-busy, no-busy-flag, figure-free-card, calibrationSettled, settle-wait, U9, route-pair, retired-and-working, two-builders, tray-note, date-route, textContent, hidden-text, control-range, slider-min-max, stop-year, walk-fault]
---

## Problem

The Caddie's walk harness (`e2e/caddie-walk.spec.ts`, `pnpm caddie:walk`) shot each page at its default tab with no
drawer open. Act 6 put most new surfaces behind a click: a drawer on Profile, a drill on Cash Flows, a tab on Blueprint
or Maps. So from Act 6 on, no drawer, drill or tab was ever captured, and no seat ever read one. Gap 5's gift half
shipped with no walk at all. U11's pre-walk (b9-3, the home sale on the screens) got as far as a first run before
anyone checked the bundle, and that run reached none of the states START HERE named (the sale drawer, its read-back,
Add income → Home sale).

## Root Cause

The harness was built when a route was a screen, so its coverage model was "every address". Act 6 moved the new
surfaces to states inside an address. The seats read only what the bundle holds. A state missing from the bundle is
not flagged as missing: it is simply never judged, and a card can clear a unit whose new surface no seat saw.

## Fix

`89de63cc` added `SEED_EXTRAS`: a walker keyed by seed, run after the pages; a seed with no row walks as before.
`homesale`'s walker opens the sale drawer three ways (as opened, scrolled to its read-back, and moved to the plan's
first year and answered closed), the empty new sale through Add income → Home sale, Blueprint's Goals tab, Cash
Flows' Income drill and Maps on the sale year (2030). Every pressed word is the catalog's. The walk then ran green at
REAL and PHONE, and the eight seats read the states the unit was owed (the card: `docs/caddie/cold-read-log.md`,
2026-11-28 (b9-3)).

## Key Insight

A capture harness covers the states it visits, and visiting an address is not visiting what sits behind its clicks.
Before a pre-walk's seats read, list the states the unit owes (each drawer, drill, tab and branch the change touched)
and check that the bundle holds a capture of each. A seat cannot flag a state it never saw, so a missing state looks
exactly like a clean one.

## Also Applies To

- Any capture or audit instrument older than the app shape it measures: when a screen moves behind a click, the
  instrument needs a step that presses it.
- [[168]]'s 2026-11-25 extension: a clean audit means nothing until it shows it looked at the right thing (a presence
  count, here for a bundle).
- [[100]]: a promise verb is tested in every state that renders it. The same "list the states" step, for a test.
- Every later pre-walk: a new drawer or tab gets its `SEED_EXTRAS` row in the same unit that builds it.

## Extended (2026-12-03): the harness's own settings pick a state too, and a wrong one fills the bundle with the right card in the wrong branch

**The case** (b9-4, `2d2d06cc`). Solver 18 (`a32459a4`) added a hinge line to the Winner card on Tax → Tax
Strategies: "A plan that converts nothing comes out close to this one here, so whether to convert at all could go
either way." Its proof solved `health` at the goal "leave more", the goal the yield build reads every crown at (KTD16
in `docs/plans/features/yearly-yield-build-spec.md`). The walk harness picks a `solve:` walk's goal from `SOLVE_GOAL`
in `e2e/caddie-walk.spec.ts`. That map named only `surplus` and `steer` for "Leave more behind", so every other seed,
`health` included, walked at the default, "Pay less tax". `solve:health` would have captured a whole Winner card, on
the right page and in the state the Caddie skill calls `committed`, solved at a goal where, in `2d2d06cc`'s words, it
"could never show the card a32459a4 changed". The fix came before the card's walk 1: `2d2d06cc` added `health` to
`SOLVE_GOAL`, and walk 1 (`docs/caddie/cold-read-log.md`, 2026-12-03 (b9-4)) captured "A close call" and the hinge
line. All five seats read that line the wrong way (HARD-FLAG; what they read and why: [[200]]), which led to
`a5f15bac`'s rewrite. At the default goal no seat would have seen it.

**What it adds to the lesson above.** The states a pre-walk owes are not only drawers, drills and tabs behind a
click. A setting the harness chooses for itself (the goal, the seed, a plan setting) decides which branch the page
draws. A wrong setting leaves no hole in the bundle: it fills the slot with a picture of the right card in another
branch, so a check that the bundle "holds the Winner card" passes. Two checks close it. Set the harness to the
settings the change was proved under (here, the crown read's goal), and check the bundle for the change's own words
(the new line in the capture's text), never just for the card's name.

Still open: `order` walks at "Pay less tax" too (`docs/landmines.md`, the b9-4 `SOLVE_GOAL` bullet), and `a5f15bac`
names `order` as the household for one of the hinge's new branches ("the runner-up below, this same order with no
conversion"). A walk of it owes the same check first.

## Extended (2026-12-07, gap 6's U9 walk): the right page and the right card can still show the wrong face

U9's pre-walk (b9-cloud-18, `73a48c0`) found two surfaces that change their words with no busy flag. Calibration shows
"Working out your plan year by year…" until the plan's rows land, and Health Care's line card is figure-free until
then, and priced after. The walk shot both early: a wait on `aria-busy` passed while the faces still showed their
waiting words. The walk now waits on each face's own words: Calibration past `copy.calibrationWaiting`, its veil down
and its chart's series drawn (`calibrationSettled` in `e2e/caddie-walk.spec.ts`), and Health Care past its figure-free
card to the priced one. **What it adds:** a state can live inside one card, so wait on the face's own words; `aria-busy`
is one signal, never the only one.

## Extended (2026-12-15, b9-101, clerk D's H1): a line checked on one route is false on the other, beside a line another builder added

Round 1 rewrote the tray's needs-a-hold note ("…so both can then be tried here") and checked it at both sizes on a
retired seed; another builder added the line under it for a still-working plan ("a spending rule is read only on your
plan, not on a what-if"). On the date route the two print together and the first is false: `whatIfRun.ts` keeps a
what-if's rule only while the answer is not a date. Four cold seats caught it (`b9-101-u10-read\chair-table-d.txt`);
no test covered the pair. `077ea9158` made the note true on a still-working plan.

What it adds: the route is a state behind a choice too. Read each changed line on a retired seed and a still-working
one, with a spending style and without, and beside every line another builder in the same round added to that state.

## Extended (2026-12-19, b9-125, `94c27d73c`, `77cb15d54`): a walk's step reads the page as it is drawn, and a control's own range

The walk gained a lane for a still-working couple with a spending style. Its first failures were the walk's own.

- **It read words nobody sees.** The check that a what-if had landed read `textContent`, and a ring's held rows keep
  "Loading…" in the page, hidden, to hold their height. So `dateshort`'s first walk never saw a landing. The check now
  reads rendered words only.
- **It typed a year the control refuses.** The walk moved the stop year one year later. Four of seven households failed
  there. Two already stop in the window's last year, 2036, and the tray rightly refused 2037. Two stop this year, which
  the walk's own setup check would not accept. The walk now reads the slider's `min` and `max`, and goes a year earlier
  where the plan stops in the last year.

What it adds: a step that works on the household it was written on holds that household's facts. Before running it over a
list, take each typed value from the control's own limits, and read what is rendered, not what is in the page.
