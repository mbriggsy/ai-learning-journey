---
title: A defect-class sweep by code seam misses siblings that render the same MEANING through their own chrome
date: 2026-07-10
phase: P3 (Act 3 · U13 follow-ups — the aged-vault time-base family)
modules: [ui/bandAnnotations, ui/twoFuturesChrome, ui/bandPanelChrome, ui/oddsLadderChrome]
tags: [defect-class, sweep, sibling, time-base, aged-vault, review, rendered-meaning, insight-054, false-promise, until-you, waiting-on-w, fix-scope, sweep-of-one, promise-word, state-readers, split-state, left-over, review-rounds, harm-round, leftOverLineKey, workingYearLeftOverWaitingWords, LEFT_OVER_CARRIES, builder-brief, composer-list, changed-or-left, sibling-screens, recommended-landing]
---

## Problem

The U13 doctrine says one screen, one time base: an aged vault re-derives every "years
out" claim to wall time. The hero and floor line were fixed in the U13 review fold. This
session the band's x-axis was caught live saying "Today 58 / 59" on a 2-year-old vault
(the first `?vault=datestale` walk), fixed, and the ultramode review's caller-contract
adversary then found TwoFutures and the C2 SR sentence as un-fixed siblings — both fixed
too. Hours later a 7-reader Caddie panel's False-PASS Hunter found the odds LADDER still
un-re-based: the hero read "6 years out · 9 of 10" while the ladder's own aria read
"Stopping in 8 years … your date" — a blocker-grade contradiction on the magic moment,
after TWO deliberate sibling sweeps of the same class.

## Root Cause

Each sweep enumerated siblings by CODE SEAM: consumers of `dateAnchor`, then consumers of
`formatAxisDollar`/`deriveDecadeAgeTicks` (the shared chrome the band and TwoFutures ride).
The ladder renders offsets through its OWN chrome (`oddsLadderChrome` → `ladderOffsetTick`
/ `ladderMarkAria`) — it shares no import with the fixed surfaces, so no seam-anchored grep
could reach it. The defect class is defined by RENDERED MEANING (every surface that speaks
"years from now" / "today"), and the class's membership is wider than any one code seam's
consumer list. Insight 054's same-words-siblings rule found the copy siblings; this is its
structural cousin — same-MEANING siblings that share no words and no imports.

## Fix

The ladder re-base was filed REQUIRED with its design fork named (plan-offsets 0..elapsed
are PAST stop-years on an aged vault — drop vs relabel needs a ruling), and shipped the same
day as `6a0128bb` (council wf_99415094-417 ruled DROP + RE-BASE; the review fold is insight 079). The
sweep discipline changed: after fixing a meaning-class defect, enumerate every surface that
RENDERS the same meaning — walk the live screen and list each element speaking that
dimension (here: hero, floor line, band axis, TwoFutures endpoints, C2 sentence, ladder
axis + aria, the gate's elapsed line) — then check each against the fix, regardless of
what it imports.

## Key Insight

A defect class named by meaning ("this screen lies about time") cannot be swept by code
seam ("who imports the anchor"). Seam-anchored greps only find siblings that share
plumbing; independent chrome renders the same lie through different code. Enumerate the
class off the RENDERED SURFACE — list every element that speaks the corrupted dimension
(time, money, odds), then verify each one — and treat a walkable live render as the
enumeration source, since the sibling that escapes is precisely the one with no shared
imports to grep. Corollary: making a previously-unreachable surface walkable is itself a
bug-finding act — every rendering of this family was caught within hours of the aged
vault becoming drivable, and never by the 2,159-test suite.

## Also Applies To

- Any future re-based dimension: a currency/nominal-vs-real display change must sweep every
  surface that renders dollars, not just `formatAxisDollar` consumers (the intake echoes,
  the gate read-back, the assumptions panel each own chrome).
- The one-word-per-mechanism vocabulary (line/cliff/step): a rename swept by copy key
  misses a surface composing the word in a slot template.
- The survivor-frame rule (couple vs survivor anchors): any new chart with its own chrome
  re-raises the question independently of `bandAnnotations`.

## Extended (2026-12-10, b9-72, `26d4ae7c4` and `197f9bbfa`): one false promise was found once a round for three rounds, because each fix patched only the surface its finding named

The class: R3 decides "waiting on W" before it reads the stored answer, so any sentence of the form "until you update or
confirm the figure, no left over is added" promises money to a household for whom the update changes nothing. Each
round of build 2's whole-file review found one more member:

- U11's walk 6 had split the drawer's and Settings' line for a year 0 that comes up short (`updateShort` /
  `updateNone`).
- Round 1 (`95d45f726`) split the year table's reason for a "Spent" or "Not sure" answer.
- Round 2 (`26d4ae7c4`) found Profile's left-over value, Settings' left-over row and the pay-check row still telling
  those answers "Until you update your figure for a working year, no money left over is added", a wait no update ends.
- Round 3 (`197f9bbfa`, the harm round) found the tray's Apply note still unsplit for the short year 0. On `datesaved`
  with spending at $105,000 the first working year is $4,015 short, so no update brings a dollar back, while the
  comparison beside the note had counted $118,895.

The sweep that would have found all of it in round 1: grep the copy for the promise word ("Until you"), list every
reader of the state the fix splits (`leftOverLineKey`, `workingYearLeftOverWaitingWords`, `LEFT_OVER_CARRIES`), then
split each one or write down why it keeps one sentence.

What it adds: a fix scoped to the surface its finding names is a sweep of one. This insight's rule (enumerate the class
by what it means, not by one code seam) applies to the fix's own scope. When a fix splits a state into cases that need
different words, sweep both ways before calling it done: by the words (every string that makes the same promise,
whatever reads it) and by the state (every reader of the value being split, whatever it prints).

## Extended (2026-12-15, gap 9's U11 round 1): the sweep has to be in the builder's brief, or each fix lands only on the screen its brief names

The 2026-12-10 extension above recurred four times in one review (`b9-104-u11\chair-merged.md`): round 3's "though the
plan runs to …" clause reached the plain charts and not the rule's own chart (H2, a high); the both-sides "as entered"
line reached a what-if beside your plan and not Recommended beside it, the default landing (D1); "no what-if is read
with a spending rule" was fixed on the tray and Probability and not on Cash Flows (D3); the "as entered" line reached
Comparisons and Retirement Details and not Confidence's fan (D2). Each fix was right where it landed, and each
builder's brief named one screen.

What it adds: the lesson was on file and still missed, because it lived here and not in the brief. When a read sends
back a clause, the brief lists every composer of that family (grep the slot's siblings and every caller of the helper
that feeds it), and the builder reports each as changed or left, with the reason.
