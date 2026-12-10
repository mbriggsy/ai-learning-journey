---
title: A fix that makes a frame reachable inherits every kind-blind consumer of that frame — audit the consumers of the newly reachable state, not just the gate you opened
date: 2026-09-03
phase: Post-Act-4 — the 2026-08-20 intake-walk findings (the completed-intake dead end)
modules: [src/ui/IntakeApp.tsx, src/ui/Result.tsx, src/intake/AssumptionPanel.tsx, src/intake/AnswerStrip.tsx]
tags: [reachability, kind-blind, unrepresentable, aria-modal, insight-109, dead-end, ultramode-review, one-producer, store-state, state-machine, idle, inputs-incomplete, reopened-plan, browser-walk, w-withhold, producer-sweep, every-producer, composeReentry, answerOwed, unlock-gate, your-answer, two-conditions, stale-w, typed-below, required-argument, default-argument]
---

## Problem

The completed-intake dead end (finish intake with one required fact blank → "Still needed: …" over a
main with zero controls) was a conflation: `computing = idle || pending` treated the terminal
idle-with-missing-facts frame as the crunch. The fix read `idle` as the crunch only when nothing is
missing, and the plan-ratified escape hatch came back. Every gate test passed, the walk's exact
household was witnessed live, focus was verified. The unit-boundary review then found a P1: on a
household whose ONLY blocker is UNREPRESENTABLE (`?seed=datesolo` — the retiree buys their own pre-65
coverage while the other works; the two-HSA household), the newly reachable door opened an aria-modal
whose echo said "Still needed: Coverage bought on your own…" — a fact nothing typed can clear — while
the strip four inches above it said, honestly, "there is nothing here for you to add".

## Root Cause

The panel's echo was KIND-BLIND. `missingRequiredFacts` emits two kinds (insight 109): `absent`, the
reader's to enter, and `unrepresentable`, answered and un-carryable. The strip had split them since
109 landed (`blockedLeadFor` + one block per kind). The panel hand-rolled a one-kind line under
`answerStillNeeded` — the exact frame copy.ts legislates against by name. Nobody noticed because the
frame was unreachable there: the door never rendered on an idle non-answer, so the echo's incomplete arm
only ever ran post-first-resolve, where the walk had never taken it. The fix did not create the
defect; it made the frame reachable, and the defect came with the frame. A second consumer of the same
state (the `pending` beat the repair newly reaches) had no arm at all and fell to the quiet line.

## Fix

`53486a39`: the echo reads the kind through the strip's own producers — `blockedLeadFor` for the
lead, a new shared `missingFactNames` for the 3-names-plus-overflow list — with one line per kind only
when that bucket is non-empty, plus the `pending` arm. Pinned on `datesolo` (withhold lead, cannot-price
block, NOT "Still needed"), a two-HSA draft, a MIXED draft (both blocks stay — dropping "Still needed"
wholesale would put an unentered fact under "nothing here for you to add"), and pending. Two mutants
killed. Witnessed live: the echo now reads word for word what the strip reads.

> **Out of date (corrected 2026-11-27):** the strip (`AnswerStrip.tsx`), the panel (`AssumptionPanel.tsx`) and
> `Result.tsx` left with the walk at Act 6 · RC14 (`c43d7a50`). The shared producers this Fix reads, `blockedLeadFor`
> and `missingFactNames`, now live in `src/intake/missingFacts.ts`; their consumers are whatever imports that file.

## Key Insight

**When a fix makes a frame reachable, the review target is every consumer of that frame, not the gate
you opened.** List the surfaces that render on the newly reachable state — here the strip, the panel's
echo, the save slot, the focus fallback — and ask of each: does it know every KIND of the state it now
sees, or was it written when only one kind could reach it? A consumer that was correct-by-unreachability
is a latent defect the gate change promotes to live. And the "one producer, every consumer" discipline
is the structural fix: two hand-rolled renderings of one fact list WILL diverge; the second surface
should read the first surface's producer, never re-derive the grammar.

## Also Applies To

- The hatch's other newly reachable states: the save slot on an unrepresentable-only dead end (the draft
  is READY there, so `deriveResultSave` offers "Keep this answer" over an answerless frame — filed) and
  the date route's landing behind an open sheet (no echo `date` arm — filed).
- Any future `MissingFactKind` — a third kind lands in `missingRequiredFacts` and every consumer that
  switches on `kind` must gain an arm; the two that read the shared producers get it for free.
- Insight 109's rule, one level up: 109 said the WRAPPER is copy; this says the wrapper has consumers,
  and reachability is what decides which of them are live.

## Extended (2026-12-09): the newly common frame arrives in a STORE state too, and only opening the screen showed which one

The W withhold (`2a253fc2`) made "a plan saved with a fact still owed, then reopened" a main path: switch a retired
person to working on Profile → Family, save, come back tomorrow. Its review (`wf_34ffb99d-f6f`) put seven
source-reading lenses and eight verifiers on the change, two of them adversaries told to walk that exact sequence, and
none found the defect. The pilot's browser walk of the three screens the builder had not opened found it in minutes:
on the reopened plan Snapshot's tiles said "Being worked out from the steady future…" and Cash Flows "Working out your
plan year by year…", beside "Still needed", and stayed that way.

The cause was one layer below every reader the audit listed. The draft's readers were all right (they name the owed
fact). The STORE was not: `recompute`'s builder-null branch left a model that had never resolved at `idle`, a rule
kept for the walk's mid-intake strip, which Act 6 deleted. `tableRunFor` and `copyRunFor` read `idle` as "an answer is
on its way". In a live session the model had resolved once, so the same owed fact demoted it to `inputs-incomplete`
and the pages were right, which is why every test and every earlier walk passed. The fix went into the store
(`2698a544`: the branch commits `inputs-incomplete` whenever it is asked; `d91bb9af`: a never-resolved model moves to
`pending` for its first run), not into a UI check of the draft, which would have been a second derivation of the
store's own decision (insight 132). It also closed a residual filed on 2026-09-03 against the same branch.

What it adds: when a fix makes a frame common, list the STATE MACHINE states the frame can arrive in, not only the
data's readers: first load against live session, before the first answer against after it, a writable tab against a
read-only one. A rule that says "before X this stays as it was" was written for whatever came before X then; check
that it still exists. And a handoff's "not walked in a browser" list is review work that reading the source does not
replace (insight 168): walk it before trusting a clean review.

## Extended (2026-12-10, b9-60's "your answer" labels, `2ec66976`): when a frame becomes common, list every sentence any producer can push onto it

The W withhold made "a plan saved with a fact still owed" a common frame, and its pages read "Still needed" where the
answer would be. `2ec66976` re-keyed the four labels that still promised "your answer" there, on one predicate,
`answerOwed` (`src/intake/missingFacts.ts`): the lock menu's "Save this plan", the save drawer's "Back to my plan", and
the unlock gate's lead ("Your answer is still waiting on a few facts.") and buttons. The gate's other lines come from
other producers. `composeReentry` (`src/ui/reentryChrome.ts`) pushes W's stale line ("Your answer still uses…") and the
typed-below line ("…so your answer can look better than it really is"), and the staleness report still fires W's fact on
an owed plan, because an owed plan's exposure is 'unknown', never 'unpriced'. No reading of the four labels finds that.
The review's adversary composed the real chain, from the draft through the saved scenario and the staleness report to
the gate's composer, on a household holding two conditions at once: a stale W and another fact owed (the working
person's other investment income). The gate now draws neither line nor its door while a fact is owed, as the pages draw
none without an answer.

The same review found the build's new arguments (`composeReentry`'s owed facts, `SaveFlow`'s `answerOwed`) optional with
a default of "nothing owed", against the gate's own law for its inputs. Made required, they listed nine older test
callers, each now saying "nothing owed" outright (insight 212's rule).

What it adds: re-keying the strings a frame owns does not cover the frame. List every producer that can push a sentence
onto it, read each producer's own trigger on the new state, and compose the case on a household that holds the new
state together with each older condition (a stale figure, a figure typed below the quote). A household with one
condition at a time never shows the clash.
