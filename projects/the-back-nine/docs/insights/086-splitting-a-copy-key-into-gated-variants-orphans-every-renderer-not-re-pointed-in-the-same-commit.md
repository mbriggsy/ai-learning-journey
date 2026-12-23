---
title: Splitting a copy key into predicate-gated variants orphans every renderer not re-pointed in the same commit — the stale variant becomes a false claim
date: 2026-07-16
phase: the state-carrying seed increment (post state-tax unit)
modules: [src/intake/questions.tsx, src/intake/AssumptionPanel.tsx, src/intake/intakeMap.ts, src/ui/copy.ts]
tags: [copy-keys, split-variants, spendHelp, consumer-sweep, insight-080, false-claim, calm-but-wrong, key-removal, e2e-outside-typecheck, copyGuard, phrase-keyed-sweep, shared-phrase, sentence-frame, rider, slot-signature, argument-shape, string-to-object, caddie-walker, fixedRuns, rdRuleTotal, announcement, spoken-words, screen-reader, figure-changes-meaning, reader-that-prints-nothing]
---

## Problem

Days after the state-tax unit shipped, the assumptions panel's spend row still told a priced
NC household "State income tax **isn't priced yet** — …keep that bill inside this figure" —
a flat false statement directly contradicting the intake spend step's "leave that bill out,"
and a federal-style double-count invitation. Every test was green; the unit's own pre-walk had
PILOT-CLEARED three cards. Caught by the seed increment's walk smoke — the first time the
answered-panel face was ever renderable.

## Root Cause

The unit's S5.2 law split the spendHelp monolith into predicate-gated variants
(`spendHelp` / `spendHelpStatePriced`) and gated the intake renderer (`questions.tsx`) — but
the AssumptionPanel spend row was a SECOND renderer of the same key, hardcoding
`helpKey="spendHelp"`. A split leaves the old key valid, so every un-re-pointed renderer keeps
compiling, keeps passing its tests, and silently pins the now-conditional meaning as
unconditional. This is insight 080's shape one layer up: 080 is a second PRODUCER of a flag;
this is a second CONSUMER of a split string. The unit's planted mutants proved the gated
renderer's branch — nothing enumerated the other renderers of the pre-split key.

## Fix

The panel now selects via the same predicate — first as a mirrored ternary, then (the review
fold) hoisted to ONE shared home, `spendHelpKeyFor(draft)` in `intakeMap.ts`, imported by both
input surfaces so they agree **by construction**; component tests pin both directions on both
surfaces. Deliberate scoping kept: input surfaces are DRAFT-keyed (the instruction precedes the
run); output surfaces stay producer-keyed (insight 081).

> **Out of date (corrected 2026-12-10):** both renderers named here left with Act 6 (`questions.tsx` at RC14,
> `c43d7a503`; `AssumptionPanel.tsx` at RC18, `6fef3010c`). The spending help is drawn today by the Living expenses
> drawer, `src/ui/screens/profile/drawers/ExpensesDrawers.tsx`, still chosen by `spendHelpKeyFor`.
>
> **Out of date (corrected 2026-12-23):** `spendHelpKeyFor` and both `spendHelp` keys left on 2026-12-20 (`da2bf621d`). The
> help is now one leave-out list, still drawn by that drawer. The current choice lives in `spendLeaveOutFor`
> (`src/intake/budgetForm.ts`), over `spendStatePriced` (`src/intake/intakeMap.ts`).

## Key Insight

**When a copy key splits into gated variants, the splitting commit must grep every render site
of the OLD key and re-point or justify each one.** The old key staying legal is what makes the
defect silent: the orphaned renderer isn't dead code, it's live code telling yesterday's truth.
And prefer extracting the predicate into one shared helper over mirroring it — a mirror held by
a comment is exactly how this pair had already drifted once. The consumer sweep belongs in the
split's own commit, not a later review: the panel row was unreachable by any walk until a seed
could render it, so only the enumeration could have caught it at ship time.

## Also Applies To

Any `copy.ts` key gaining a `*StatePriced` / `*Retired` / route-variant twin (grep the base key
before splitting); enum widenings where old members keep compiling; feature flags whose OFF
branch remains valid; the four monolithic strings S5.2 split (their other renderers were swept
— spendHelp's panel twin was the miss); any design-token rename that aliases the old token.

## Extended (removal-side twin): a retired copy key that a Playwright spec still reads passes typecheck

`e2e/` is outside `tsconfig.json`'s include (src, `scripts/**/*.ts`, `vite.config.ts`; insight 128), so a spec that
still reads a removed key passes `pnpm typecheck` and fails only in Playwright. Any round that removes or renames a
copy key greps `e2e/` (and `scripts/`) for it before the push; U7's review fixes (2026-11-23) retired
`workbenchLineTaxOnPay` and `workbenchPayCheckNote` and the grep found only a comment.

## Extended (2026-11-23): the guard-side twin — a sweep keyed on a phrase one kind owned goes blind when the phrase spreads

The same move in reverse breaks a GUARD rather than a renderer. copyGuard's "the coda is swept" count found the
typed-below line's coda by matching "plus any income tax on it", which only the coda said. The tax rider build put
one shared rider on every comparison, and the count's key, retyped to the new rider, matched every reading through
the spans too. It kept counting and stayed green, but it was no longer counting the coda: the mutant pass's R3 (the old
rider planted back on the coda) left it green. b9-2 (`024b77cb`) keyed the count on the coda's own sentence frame
("…than it would at your … a year, …", which no span says) and planted the kind's old words to prove the count
still sees it.

A guard that finds a sentence kind by a phrase is a renderer of that kind's identity. When a phrase moves from one
kind to many (a shared rider, a shared lead, a retyped label), re-key every guard that used it on something only
that kind still says, and plant the kind's old words to prove the key bites.

## Extended (2026-12-16, the year after a run-out's U8, `a0d20515a`): an argument that changes shape breaks `e2e/` callers with no red either

`slots.rdRuleTotal`'s last-year figure as entered changed from a string to an object. The Caddie walker
(`e2e/caddie-walk.spec.ts`) builds the words it waits for by calling the app's own slots, and it still passed the string,
so it would have waited for "where undefined has $undefined". Typecheck leaves `e2e/` out, no unit test calls the
walker, and the builder's report did not mention it. A review seat caught it by running the walker's own expressions
against the engine's real lines.

What it adds: the sweep is owed for a slot's signature as well as its key. When an argument moves, is added or changes
type, search `e2e/` and `scripts/` for the slot's name in the same commit.

## Extended (2026-12-19): a row whose figure changes meaning has readers that print nothing

The row under Probability's ring went from the count with the spending style to the count without it (`1f5fb3e5e`). The
announcement made when a what-if's reading lands read that row aloud. Left alone, a listener would have heard only the
count without the style, while the ring showed the other one. The plan listed the sentences to change by where they
print, and this one prints nowhere, so it was not on the list. The build's brief caught it. The announcement now gives
the ring's count, then the count without the style, then the cost.

What it adds: the key and its type can both stay the same while the figure's meaning flips. Grep every reader of the
row's words, and look on purpose for the ones no screen shows: announcements, `aria` text, chart descriptions and
downloaded files.
