---
title: When every refuter's fix adds a sentence, the paragraph gets longer, not clearer — run-in labels in body weight are not structure, and a form cure walked without measuring its height comes back "a wall" again
date: 2026-11-23
phase: Build 2 (the surplus question) — U11's Caddie walks 2 to 6 on W's stale paragraph
modules: [src/intake/workingYearLeftOver.ts, src/ui/NotePartsBlock.tsx, src/ui/noteParts.ts, src/ui/copy.ts]
tags: [copy-form, structure, labels, run-in-label, wall-of-text, paragraph-growth, fold-json, caddie, council, measure-first, note-parts, refuter-fixes, suppression-patch, repeated-patch, claim-less, balance-date, aged-line, stale-banner, cash-flows, re-saver, frame-cost, shared-title, pointer-not-restate, moved-notes, what-if-shapes, arm-per-shape, u10-fix-round, sentence-split, cut-sentence, joining-word, rewrite-pass, old-beside-new, per-year-total, year-list, draw-it]
---

## Problem

W's stale paragraph on the working-year step went through walks 2, 3 and 4. Every walk's refuters fixed what their
seats misread by adding a one-fact sentence. The paragraph got longer, not easier, and the threads broke at
connectives that were doing a label's job ("So…", "Until…").

b9-5 took the form question to council `wf_7fa86902-35c` (7/10), which ruled run-in labels as copy words (never color
or `::before`). Walk 5 rendered them mid-line in body weight, and they vanished for every cold reader. Each reader
said the split helped once told it was there.

Walk 5's fix round (`ec3514a7`) put each label on its own line in semibold (a `<br>` plus `<strong>` per label in
`NotePartsBody`, then) and added the reasons walk 5 asked for. Walk 6 measured the gate's note 50 to 90% taller
(`fold.json`, `.reentry-notes`), with C's door ending at 841 px on the 791 px frame. Every seat still called it a
wall, and the labels read clinical even on their own lines (5 of 5).

## Root Cause

Two things were mixed up. Each refuter judged one misread and cured it with words, so a walk of N findings added N
sentences, and nobody owned the paragraph's total. And "structure" was taken to mean label words. A label works only
where its form marks it: a line start and a weight. Words mid-line in body weight are prose, whatever they say.

The walk-6 round then argued form from the readers' word "wall" without measuring what had grown. Walk 6's R6 refuter
re-rendered both walks' paragraphs from `copy.txt` in the project's own font at the captured column (every height
within 1 px of the capture). Removing the breaks and then the semibold one at a time showed about 89% of the growth was
added words, not spacing.

## Fix

Council `wf_22858e04-f7a` ruled on that measurement: structure and routing, not spacing. It retired the one `<p>` on
every host for one shared block component (`NotePartsBlock`, over `noteParts.ts`): an opening, a `dl` of labelled
parts, and the Result's door as the last `dt`/`dd`, with the gate's route moved under its buttons (`e6e9c3649`).

## Key Insight

**Once a walk's fixes all add length, stop fixing sentences and take the form question up whole.** Then:

- **A label is structure only where its form marks it**: a line start and a weight, or a real list/term element.
  Plain label words in running text are copy, and cold readers read straight past them.
- **Before walking a form cure, measure its height against the last walk's bundle.** A `fold.json` diff answers
  "lighter, or only longer?" before a fan-out is spent.
- **Before a council argues form, split the paragraph's growth into words and form** by re-rendering it at the
  captured column and taking out one formal change at a time. Most of what readers call a wall may be words, and then
  the cure is routing and cutting, not spacing.

## Also Applies To

- Insight 162 (what a reader does with a sentence): many of the added sentences were cures for those misreads, so
  the two are one budget. Each rosy misread still gets its fix; the form decides where it lives.
- Insight 097 (a copy swap on a fold-law frame is a layout change): the height measurement here is the same reading.
- Any Caddie round whose fixes all lengthen one block: the record card, the gate's notes, the facts page's groups.

## Extended (2026-11-25, Act 6's milestone 1 review round 3, b9-8): the same tell in code — when a line survives two rounds of suppression patches, make it claim less

The repeated-fix tell is not only about sentences added. Cash Flows' first row said "its balances are as of" the
plan's build year, while the StaleBanner above it carried the aged-balances line. Round 1 and round 2 of milestone 1's
review each patched the clash by hiding the banner's line wherever the two years matched (`CashFlowsView.agedYear`,
`composeStaleLines`' `withAged`), and a re-saver still read a false date: the build year survives every save (U17
S0.3), so "as of" the build year was wrong for anyone who had saved since. Round 3 reworded the row's line to claim no
balance date at all ("the years since are modeled, not records", S0.3's own law). Both lines then stand, the banner
keeps its aged line and its re-confirm door on Cash Flows too, and the suppression code is gone (`31bf6d9e`).

When two rounds of patches each hide a true line to protect another, the protected line is claiming too much. Shrink
its claim to what the code can back; the hiding rules, and the honest warnings they silenced ([[103]]: check a rule
written to quiet a line in the silencing direction), go with it.

## Extended (2026-12-15, gap 9's U10 fix round, `200da33fa` and `68f98e550`): honesty added to a frame-law page costs the frame, and the fixes that held every arm were structural

Three of the five builders in U10's fix round broke a first frame at 1440x731: the rule charts' new lead (Guardrails'
chart boxes at 744.2 px, Floor and Ceiling's caveat at 742.5; part B amended those charts' frame law to the lead and the
plots), Probability's bar titles (+68.75 px: the style-only landing's captions at 774.7, a two-change what-if's caveat
at 788.6), and a ruled pointer that wrapped the Analysis tab strip (part D shipped a shorter true sentence). Probability
came back inside with no arm loosened, by structure and not by shorter words (`b9-100-u10-chair\builder-C.txt`, rounds
2 and 3, outside the repo): one title line over both halves in place of a title over each bar, with 2 px tighter half
gaps (the rule rows 569.75 to 517.2 px); the difference cell's pointer to a reading already in the frame ("each side's
reading with its rule is the first row under its ring") folded into its counts' sentence in place of a restatement; and
the Medicare notes moved under the halves, the seat the date route already used (the two-change caveat 764.6 to 537.6).
The two-change what-if (a style and one other lever) had no arm and broke unseen; it and the what-if that takes the
style off each have one now.

What it adds: when honest additions overflow a frame, look first for what can be said once, pointed at, or seated where
a sibling route already seats it. Give every landed what-if shape an arm, since the shape with no arm is where an
overflow hides.

## Extended (2026-12-19): cutting a long sentence drops what its joining word was holding

The finish plan's rewrite pass split long sentences one fact to a sentence, meaning to change no claim. Its one fresh
reader returned 29 findings, and 28 were fixed in `0da8f1d05`. The unit tests had not caught them, because their expected
words were retyped along with the copy. Three shapes:

- **Whose, and when.** "…, where your plan has about $59,600 for the two of you" became its own sentence, "Your plan has
  about $59,600 for the two of you." After a run-out that reads as money left. It now says "Your plan sets about $59,600
  for the two of you in those years."
- **Per what.** "each working year … comes up $4,015 short in 2029 through 2030" became "The shortfall is $4,015 in 2029
  through 2030", which reads as the two years' total. It now says "Each year's shortfall is".
- **Which one.** "Those premiums", cut loose in the premiums help, pointed at the wrong premiums. It names them now.

What it adds: structure cures a wall of text, but a cut is an edit to meaning. At each cut, ask what the joining word said
(whose, per what, when, which one) and say it again in the new sentence. Check a splitting pass by reading old beside new.

## Extended (2026-12-19): words for a list of years fail at every rewording, so draw the list

On 2026-12-16 the rule charts' key figure was reworded again and again to say what the years after a run-out pay. Each
version was true:

1. The last year alone ("about $47,000 in 2056") hid a year that paid nothing.
2. One named year of nothing (2030) read as the only bad one, over five more at about $2,000.
3. "2 years leave less for living than 2061 does" read to a cold reader as "only 2 bad years", where 2061 itself paid
   under half the plan.

The engine already carried every year to the chart's lane. `58e378d56` drew them all, and the line now gives only the last
year and the lowest before it.

What it adds: when a sentence sums up a per-year list and its second rewording misreads too, stop rewording. Check whether
the data already reaches the screen, and draw it.
