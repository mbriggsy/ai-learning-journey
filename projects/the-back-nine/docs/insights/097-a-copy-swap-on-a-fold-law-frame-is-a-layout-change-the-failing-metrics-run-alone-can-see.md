---
title: "A copy swap on a fold-law frame is a LAYOUT change only the failing-metrics environment can see — and the shortest true referent is the cure, not whitespace surgery"
date: 2026-07-19
phase: Act 4 (solver & recommendation)
modules: []
tags: [copy-edit, fold-law, frame-law, vertical-fit, layout-change, ci-only-red, ubuntu-metrics, wrap-class, r13-caveat, shortest-referent, whitespace-surgery, qualifier, re-quote, second-sentence, in-clause, form-not-cut, first-year, repeat, verdict-clause, plan-drift, surpluswidestrelief, column, seam-1088, narrowest-column, live-dom-swap, measure-candidates, way-back, nowrap, selector-coverage, tray, prescribed-words, shortest-wording-first, full-last-line, general-referent, instruction-keeps-names, loan-words, character-count, last-line-slack, break-point, pennsylvania-aside, verdictResidualStatePA, comparisons, notes-column, ship-for-slack, clause-reach, every-seed-probe, households-that-print, walked-seeds, action-items-handle]
---

# 097 — A copy swap on a fold-law frame is a LAYOUT change only the failing-metrics environment can see — and the shortest true referent is the cure, not whitespace surgery

## Problem

**Context (the Medicare-cost-trend unit, 2026-07-19).** The trend unit's interim residual
sentence ("The extra-coverage premiums and the drug-plan piece of the income surcharge are held
flat…", ~+50 chars over its predecessor) passed the local `verify:fit` 28/28 on Windows — and
put CI RED (run 29696587230): on ubuntu's text metrics the sentence wrapped ONE extra line on
the budget composite (the tallest frame), pushing the protected R13 disclaimer to bottom=801
vs the 800 fold.

## Root Cause

One pixel, Linux only — the burned/055 class (a green local Windows run is not proof)
recurring through the COPY channel: nobody edited layout, someone edited a SENTENCE.

## Fix

**The cure was the truth getting shorter, not the frame getting looser.** The same day's Part D
sourcing pass made the interim sentence FALSE (the drug-plan piece now trends), so the referent
narrowed again to "The extra-coverage premiums are held flat…" — back inside the one-line
class — and CI went green (run 29697251176) with zero whitespace surgery. The insight-075 trap
was live and avoided: a whitespace fix authored on Windows would have been a shipped guess,
unprovable in the environment that failed.

## Key Insight

**Rules:**
1. **Treat every copy edit that lands on a fold-law frame as a layout change.** The fit gate's
   per-seed arms are the enforcement, but LOCAL fit green is necessary, never sufficient — the
   breach class lives in the CI metrics delta (~one line taller on the tallest stack). Budget
   fold-law sentences by their WRAP CLASS (does this stay one line at the narrow measure under
   taller metrics?), not by character count deltas alone.
2. **When a residual/disclosure sentence outgrows its line, first ask whether the TRUTH can get
   shorter** — a referent narrowed to what is genuinely still true is both the honest edit and
   the layout fix. Whitespace surgery in a regime you cannot measure locally (075) is the last
   resort, never the first.
3. **A 1px CI-only fold breach is not flaky CI** — it is the fold law working in the one
   environment whose metrics can catch it. Never suppress, re-run, or tolerance it away.

## Also Applies To

**Also applies to:** any real-browser layout gate whose enforcement environment differs from
the dev box (font metrics, DPR, line-height rounding); disclosure/legalese strings that grow by
accretion on the tallest composite frame.

## Extended (2026-11-27): when the truth can't get shorter, the form can — a second sentence that re-quotes a figure pays for the figure twice

Gap 4's U15 (`a7b97513`, b9-16) made Probability's spending clause say when its monthly figure is the first year's and
name the repeating line inside it (a year-0 car read as every year's spending is the rosy side). The pilot first wrote
that as a sentence of its own after the clause: "That $40,000 a month is your first year’s spending, with “Travel” at
$360,000 in it…". On `?seed=surpluswidestrelief` (the widest names) at his 1440×731 window, the fit arm (Gap 4 · U15 in
`e2e/rc-screens.spec.ts`) put the R13 caveat at 733.2 px, under the 731 px frame. The plan had drafted the other form
(U15 in `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`: "$10,000 a month in your first year, with a
$40,000 car in it"), and moving to it held the frame: "There looks to be room to spend more than $40,000 a month in your
first year, with “Travel” at $360,000 in it, which comes back every 5 years." Every fact stayed. `verdictFirstYear` in
`src/ui/copy.ts` carries a comment saying why it sits inside the sentence.

Nothing could be cut here: the first year, the line's name, its price and how often it comes back are each a fact the
household needs. What could go was the re-quote. A second sentence has to point back at the figure ("That $40,000 a month
is…") before it can say anything about it, so it pays for the figure again. A qualifier set right after the figure,
inside the sentence that already carries it, pays nothing extra.

This adds a rung to Rule 2 above. When a sentence on a frame-law page grows, ask first whether the truth can get shorter.
If it can't, look for a new sentence that re-names something the old one already said, and fold its qualifier in beside
the figure it qualifies. That is a change of form, never a cut of content. And when a plan has drafted the words' form,
building a different form is a layout change of its own: here the fit arm was run on the widest names and caught it
before the commit.

## Extended (2026-12-08, b9-cloud-31's tray way back): a prescription's words are a layout change at the narrowest column, and the check must read the element the words live in

The register prescribed new words for the tray's way back, the button under each changed row's compared value that puts
the row back to the plan's value: "Back to your plan’s". At the 1088 seam, where the tray's two column groups sit side
by side, those words, held on one line with their arrow, ran 166 px wide in a ~116 px compared column, on every row of
`dip`, `budget`, `inherited` and `healthnc`. No seam arm in `e2e/rc-screens.spec.ts` would have caught it: the arm that
checks controls against the compared column read only inputs, comboboxes and sliders, never this button, which sits
unseen under each row until the row is changed. The session measured before editing, by swapping each candidate's words
into the live page and reading its box against the column on those four seeds at three sizes, with no code change. It
shipped "Use this" (100 px, inside its column at 1088, 1440 and on the phone; `2deef9a`). The seam arm now reads every
row's way back inside its column, planted red once with the long words (11 rows on `dip`, 10 on `budget`, 7 on
`inherited`).

**What it adds.** Rule 1 holds for a column as well as a fold: words handed over by a review or the register are a
layout change at the narrowest place they render. Measure the candidates in the live page before the edit (swap the
text, read the box), which costs no build. And a layout check covers only the elements it selects: when new words land in
an element no arm reads, add that element to the arm and plant it red.

## Extended (2026-12-09, gap 4's U13, `51d106e2`): measure the shortest true wording first; if it overflows, no wording fits and the call is a form change

U13 added loan words to Probability's spending clause. On `?seed=surpluswidestrelief` at 1440×731 with U15's repeat also
set, the clause's last line was already full and the R13 caveat sat at 709.2 px, 21.8 px inside the 731 px frame. Eight
wordings were swapped into the live clause with no code change, from ", on top of your loan payments through 2031" (43
characters) down to ", plus loan payments" (20). Each added one 24 px line and put the caveat at 733.2. Since even the
shortest truth overflowed, "which words?" was settled in one run, and the overflow went to the register as a form change
in the column (*Probability's column overflows his window by 2 px when a repeat and a loan stack on the tallest
composite…*), never a cut.

With a loan and no repeat, one line of loan words fits: the plan's drafted form ("on top of your loan payments through
2031") holds the caveat at 709.2. The first build had named each loan there, and two 20-character names put the caveat
a line below his window. So the verdict's claim takes the general referent, and the leave-out instruction (the Living
drawer, the W question) still names each loan.

What it adds: Rule 2's ladder has a cheap bottom rung. Before arguing wordings, swap the shortest true one into the live
page. If it overflows, every longer one does, and what is left is form. And when a name costs a line, a claim can take
the general referent ("your loan payments"), but an instruction keeps the names, because the household has to act on
them.

## Extended (2026-12-10, b9-63, `91c12d723`): characters cut do not predict lines, and the wording ships for its slack, not for fitting first

On Retirement → Analysis → Comparisons at 1440×731, Pennsylvania's state clause ran four lines in the 502 px notes
column and put the ACTION ITEMS handle at 731.2 of 731 on seven seeds. The register prescribed a shorter aside, "usually
small, since Pennsylvania leaves most retirement income untaxed" (71 characters against the old 79), and it still ran
four lines. Wordings were swapped into the live page before any edit. Four others ran three lines with 9 px left on the
last (493 of 502): "…since most retirement income is untaxed there" is 60 characters, and "…since the state leaves…"
is 68. The one shipped, "usually small, as most retirement income is untaxed there" (57 characters,
`verdictResidualStatePA` in `src/ui/copy.ts`), runs three lines with 73 px left on the last: 731.2 → 710.9 on all seven.
The register entry (*Comparisons' ACTION ITEMS handle sits below his 1440×731 window…*) lists the four as a NEGATIVE,
too close to trust on ubuntu's metrics.

What it adds: Rule 1's "wrap class, not character count", measured. Three characters between 60 and 57 moved the last
line's room by 64 px, and eight between 68 and 60 moved it not at all, because only a moved break changes the last line.
So read each candidate's last line in the live page, and when several fit, ship the one with the most room on it, since
ubuntu breaks lines differently from the laptop (Rule 3). The first wording to fit is not the answer. A register's
prescribed words are one candidate among the rest ([[105]]).

## Extended (2026-12-15, gap 9's U10 fix round 3, `845cf5fdb` then `0110640db`): a clause on a sentence many households print is measured on every household that prints it

Round 3 added "…though the plan runs to Alex's age 91, in 2059" to the run-out line and measured it on the seeds the
round walked; one frame landed 0.4 px inside the window (`date` rough, Retirement Details' spending chart, 730.6 px).
The follow-up first had a probe list every seed and band offset whose views print the clause, then measured those at
1440×731: seven all-retired seeds had the ACTION ITEMS handle past 731 px (774.9 at worst, on `pabudgetone`), and so
did several still-working ones (`b9-103-u10-small-read\builder-R3b.txt`). `0110640db` gave those charts the wider
notes column.

What it adds: a copy change's layout reach is the set of households that print it, not the set that was walked.
Enumerate that set first, with a probe over every seed through the real view, then measure it.
