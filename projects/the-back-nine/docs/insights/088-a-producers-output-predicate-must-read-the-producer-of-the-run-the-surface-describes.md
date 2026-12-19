---
title: A producer's-output predicate must read the producer of the run the surface DESCRIBES — a sibling's producer transfers only for transform-invariant fields
date: 2026-07-17
phase: Act 3 (oracle lane — the O16 reconciliation pass, the ultramode fold's P1)
modules: [intake/intakeMap, ui/Result, engine/dateSearch]
tags: [producer-output, insight-081, predicate, date-route, window-gating, disclosure, preview, input-vs-output-surface, draft-reading, scope-label, per-reading, read-back, facts-page, stored-vs-used, ignored-field, what-if, copy-run, borrowed-input, two-drafts, per-fact-source, year-table, TableMeta, leftOverPlanKeepsNone, leftOverNoteFor, apply-note, left-over-credit, both-directions, spend-track, spends-helper, default-argument, required-argument, essentials-run, its-window, searched-window, moved-subject]
---

## Problem

The O16 pass built `acaPricedForRun` with full insight-080/081 discipline — read the BUILT
overlay, never the draft; conservative false arms for the degenerate/unknown-age/Medicare-only
households — by mirroring the proven state sibling `pricedStateForRun` exactly: a route-safe
union over `buildSpineParams(d)?.overlay` and `buildDateInput(d)?.params.overlay`. The
ultramode review's correctness and adversary-boundary lenses independently converged on the
same P1: on the date route the base overlay's quote stream is positive for any member pre-65
TODAY, but the Roth preview the note sits beside runs the CROWNED candidate, whose transform
(`buildCandidateParams` → `healthcareStreams`) window-gates ACA to post-crown pre-65 years. A
work-to-65+ crown prices ZERO ACA years while the predicate read TRUE — so the note affirmed
"the income-based discount itself is already in these numbers" for a household whose run
prices no discount at all.

## Root Cause

"Read the producer's output" is under-specified when a route has TWO producers: the pre-sweep
base input and the per-candidate transform the answer actually runs. The state sibling reads
the base overlay VALIDLY — but only because `retirementState` is Y-invariant (the candidate
transform's destructure-and-respread never touches it). The quote stream is exactly what the
transform DOES touch. Copying the sibling's producer copied an invariance assumption that the
new field violates. The insight-081 class one level deeper: 081 was "the builder's inputs vs
the builder's output"; this is "the base producer's output vs the transform's output."

## Fix

`acaPricedForRun(d, crownedOffsetYears)` now reads
`buildControlPreviewParams(d, crownedOffsetYears)?.overlay` — the EXACT params builder the
two-arm preview beside the note executes (spine: the spine params; date: the crowned
window-gated candidate; no crown: null ⇒ conservative false, and the note only renders beside
a landed preview anyway). A work-to-65+ crown witness arm pins it (offset 8 ⇒ false, retire-now
⇒ true); the base-overlay mutant was planted red and reverted.

## Key Insight

A disclosure predicate must be keyed to the producer of THE RUN THE SURFACE DESCRIBES — for a
note beside a preview, that is the preview's own params builder, not the route's base input.
Before mirroring a sibling predicate's producer, name the field's invariance across every
transform between that producer and the described run: a Y-invariant field (retirement state)
may be read at the base; a Y-dependent stream (window-gated quotes, contributions, onsets) must
be read downstream of the transform. The tell at review time: the sibling analogy in the code
comment was doing load-bearing work the field couldn't support.

## Also Applies To

- Any future disclosure keyed off `buildDateInput`'s base overlay: `medicareOnsetSimYear`,
  `oopMedical`, accumulation streams are all transform-touched — read the candidate.
- The same trap in reverse: reading the crowned candidate for a claim about the SWEEP
  (all candidates) — the described run there is the sweep, not one candidate.
- Insight 080's family tree: 080 (a second producer of a flag), 081 (inputs vs output),
  088 (base producer vs transform output) — each is "the predicate and the run diverged at a
  seam nobody re-checked."

## Extended (2026-10-31) — input surfaces read the draft; output surfaces read the producer, per reading

Two Phase B cases sharpen which producer a surface must read:
- **Ruling 5 (b9-1).** KTD18 took the W question's state reading from the BUILT run, which is `undefined` on any
  unbuildable draft — so the W step would have told an NC household the opposite of the spend step, and staled its
  answer when a skipped question was filled. An INPUT surface reads the draft (`spendHelpKeyFor`'s doctrine), the same
  source as its sibling input surface; an OUTPUT surface reads the producer of the run it describes. Decide which a
  new surface is before copying a sibling's predicate.
- **The re-walk (b9-5).** "Income tax on that income" read as every income tax where the run charged federal only. A
  label is a claim about scope, and the producer owns scope: the fix read the run's own state slice. The chair's first
  rule (point at W only where the slice is $0) was wrong for PA, whose run prices its tax on investment income and
  leaves its tax on pay to W. A real-seed arm per reading (NC / PA / unpriced / FL) caught it before landing. Key the
  words to what the producer did, per reading — never to one inferred proxy ([[147]] types that partition).

## Extended (2026-11-23): a read-back of the inputs is an output surface wherever the engine ignores or overrides a stored field

U8's facts page lists everything the household told the tool, so it was built as an input surface reading the draft.
Its review (lens B, each case probed against `intakeMap`'s built params) found five lines that printed what was
STORED, not what the run USES: build 2's left-over reply printed as "All of it goes into savings" while its shown
state was `waiting-on-w` and the engine carried nothing; contributions printed for an owner the work step had since
flipped to retired (the builder drops them, `isWorkingOwner`); an account's hand-entered mix printed where a ticker
decides the blend (`resolveBlend` reads the fund table first, now `blendSourceOf`); a governed spending total printed
flat over a ramped budget; budget years printed "into retirement" where the all-retired route's year 0 is the plan's
first year. A draft field the household gave is a fact only while the run reads it as given. Where any gate, override
or anchor sits between the stored field and the run (a status flip, a shown state, a precedence order, a ramp, a
route's year 0), the read-back prints the producer's reading, or it says what the household typed as if the plan used
it. Before printing a stored field, find every place the builder can ignore it, replace it or re-anchor it.

## Extended (2026-12-10, b9-72, build 2's whole-file review round 2, `26d4ae7c4`): a copy run that borrows one input from the plan borrows the plan's sentences too, so each fact beside its rows has its own producer

A what-if carries the plan's left-over credit (U14). A plan that stores "All of it" but carries no credit (its question
hidden by a short first year, or its working-year figure out of date) hands a what-if no credit either, whatever the
what-if's own draft reads. Round 1 "fixed" the year table by reading the meta's state and answer off the plan's draft,
the draft whose credit the run carries. The reasons then stated facts about the plan's draft ("only when your first
working year has one and you say it's saved", "while your figure is out of date") beside rows from the copy's run that
showed the opposite. And Apply gave a plan that keeps $118,895 to $152,865 of credit with no word of it, while the
comparison showed $0 (gloomy, on `datesaved` variants; the existing note covered the other direction of the mismatch
only). Three seats reproduced it independently, and a verifier re-ran it through the tray's own path. Round 1's P1 on
Savings, a what-if's chart saying "Your plan counts none of it as saved" beside the plan's "your plan adds ~$150,000",
was the same bug mirrored. Now the rows say "A what-if keeps a left over only where your plan keeps one, and your plan
keeps none right now", and Apply says the comparison counts none and the applied answer does
(`TableMeta.leftOverPlanKeepsNone`, set where both drafts already meet; `leftOverNoteFor` returns which way).

What it adds: a run built from two drafts has a producer per input, not one producer. For every sentence drawn beside a
copy run's rows, name the draft each of its facts is read off, and test a copy whose draft differs from the plan's on
exactly that fact, in both directions. A sentence keyed to where the run's credit came from, printed beside rows from
the copy's own draft, contradicts them the first time the two drafts differ.

## Extended (2026-12-19): words about how a run was made are read off that run, never off the household's setting or another run's search

- **The setting is not the run (b9-112's review, its one high finding; fixed in `3af611ed9`).** "With spending as
  entered, no year runs out of money in the rough market" was added wherever a side holds a spending style. On
  `datemixed`, whose only date is the essentials' one, the charts' run spends $60,000 a year, the essentials. The
  spending as entered is $98,000, and it ran out in 2042. The line had been bare before. The added scope made it false.
  The fix is one helper (`SPENDS`, `src/ui/copy.ts`) keyed on the run's own track, used by every sentence that says how a
  run spends. Many of the slots took the track with a default of `full`, so a caller that forgets it still says
  "spending as entered". Where a wrong default is a false sentence, make the argument required.
- **"Its window" belongs to the plan that was searched (`1a4a7fa39`).** The ruled words for your plan, "there is no date
  in its window", are false under a what-if's name, because nobody searches a what-if's window. The line now says
  "Claim at 70: without your Guardrails, your plan has no date in its window, so work stops in 2036, the window's last
  year."

What it adds: "with spending as entered", "its window" and "its date" are each a claim about what one run did. Before
adding such a phrase, or moving it to another subject, name the run and find the field on that run that proves it.
