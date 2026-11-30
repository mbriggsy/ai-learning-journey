---
title: A capture harness that visits addresses misses every state behind a click — since Act 6 the Caddie walk shot each page at its default tab with no drawer open, so no drawer, drill or tab was ever pre-walked (the gift half shipped with no walk at all) and U11's pre-walk first reached none of the states it was owed; name the states a pre-walk owes and prove the bundle holds each before any seat reads
date: 2026-11-29
phase: gap 5 (one-time money in), U11's Caddie pre-walk (b9-3, 2026-11-28)
modules: [e2e/caddie-walk.spec.ts, .claude/skills/caddie/SKILL.md]
tags: [caddie, pre-walk, capture-harness, walk-harness, bundle, states, drawer, drill, tab, route-walk, address-walk, SEED_EXTRAS, coverage, cold-read, act-6, interaction-state, presence-check, gift-half, home-sale, instrument-shape]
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
