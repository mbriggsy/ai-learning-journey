---
title: A new input that every reader must take is threaded as a REQUIRED argument, with typecheck as the worklist — higher inflation's price shift reached every price-index reader in the engine and intake (and 361 test calls and 61 test literals) with none left on the law's path, while higher taxes' factor, threaded a day earlier as an optional argument, left a reader without it that no check lists
date: 2026-12-09
phase: The RightCapital mandate, map item 8 (the engine-stresses plan's U6, b9-49, `123929ab`; the plan's whole-file review, b9-51, `2a4fcc10`)
modules: [src/engine/priceIndex.ts, src/engine/taxCore.ts, src/engine/stateTax.ts, src/engine/payrollTax.ts, src/engine/healthOverlay.ts, src/engine/taxOverlay.ts, src/engine/magiLandscape.ts, src/engine/workingYearLedger.ts, src/engine/validation/__tests__/acaProbeInertness.test.ts]
tags: [required-argument, optional-argument, default-zero, typecheck-worklist, bottom-up, leaf-first, context-type, codemod, typescript-compiler-api, test-call-sites, literal-zero, plan-readers, price-shift, priceShift, inflationShift, taxRateFactor, rateFactor, census-test, source-text-pin, acaProbeInertness, e2e-outside-typecheck, rosy, stress-test, thread-a-parameter, staleness-exposure, priceFramedSpendingForRun, loan, deflator, trend-edition, predicate-reader, blank-meaning, nullish-default, one-predicate, budgetOopOwed, no-run-fallback, workingYearQuote, extrasValue, out-of-pocket, PriceShift, union-type, neutral-member, as-const, literal-widening, memo-key, frozen-value, priceShiftFor, priceShiftOfRun, import-allowlist, anchor-year-residual, bare-number, StopTimes, stop-year, branded-type, silent-caller, new-kind, union-member, null-has-words, exclude-type, narrowed-input, datedOffset, SearchedTrack, typed-stop, no-date]
---

## Problem

U6 (higher inflation) had to make every figure the law fixes in dollars shrink faster on a stress copy: the §86 lines,
the senior bonus, the deduction stack, both surtax lines, the state context, payroll's 0.9% line, the poverty row,
copay help, the IRMAA frame, the CPI-U projection, the rails' contexts and the overlay's year, gross-up, floor and
Medicare contexts. Each reads the price index through `cumulativePriceIndex`, `cpiGrowth` or `framePriceStep`, often
two or three calls down. A reader that kept reading the law's path on a stress copy would make the stress milder with
no error: the rosy side, on the page whose job is the downside.

The day before, U5 (higher taxes, `4d3c361a`) had threaded its factor as an OPTIONAL argument at its producers
(`ordinaryPlusCapitalGainsTax`, `stateIncomeTax`'s context, `payrollTaxForYear`). The whole-file review (b9-51) found
`workingYearLedger.ts` taking a copy's price shift but not its tax factor (the register's *Stress Test's whole-file
review leftovers…* (g)). No plan reaches it today, and typecheck could not flag it: leaving an optional argument out
compiles.

> **Out of date (corrected 2026-12-19):** the ledger takes the tax factor since `95d45f726` (2026-12-10). The current
> hand-off lives in `src/engine/workingYearLedger.ts`, its `prepareWorkingYearFloor` call. The factor is still optional
> at its three producers, so the lesson stands.

## Root Cause

An optional argument that defaults to the neutral value (0, or a factor of 1) is silent at every caller that leaves it
out. The caller compiles, the plan's own run is right, and only a stressed run reads wrong. So the list of readers
lives in someone's head or a grep, and a reader two calls down is the one that gets missed. A required argument turns
the same list into compile errors, one per caller that has not decided what to pass.

## Fix

U6 made `priceShift` a REQUIRED argument of the index family and of every reader (`src/engine/priceIndex.ts`' header
says why), and worked the change as typecheck listed it:

- **Bottom up.** The leaf signatures first (the three index reads), then each function and context type that calls
  them (`OverlayYearContext`, `StateTaxYearContext`, `MedicareChargeInputs` and the rest), until typecheck was clean.
  Each error is one caller deciding where its shift comes from.
- **A literal 0 only where a reader reads the plan's own run**, written as a named field (`priceShift: 0` in
  `healthSheetChrome.ts`, `calibrationView.ts`; the tray, the drawers and the budget form likewise). A reader that holds
  the run's params reads `params.inflationShift ?? 0`; every run path takes it from its context. `docs/landmines.md`
  keeps that rule ("Every price-index read takes the run's `priceShift`").

  > **Out of date (corrected 2026-12-10):** a reader that holds the run's params no longer reads
  > `params.inflationShift ?? 0`. The argument is a `PriceShift` built by `priceShiftFor` in `src/engine/priceIndex.ts`
  > (b9-70, the anchor-year residual), and the landmine carries the current rule.

  > **Out of date (corrected 2027-01-01):** neither page passes a literal 0 any more (`2f3773f5b`, 2026-12-23), and since a
  > plan can hold its own inflation rate (`d589489fe`, 2026-12-24) a 0 misprices it. A reader of the plan's own run passes
  > `priceFrameOf(draft)` from `src/intake/ownRates.ts`. The current rule is the same landmine in `docs/landmines.md`.
- **The tests moved by a codemod**, not by hand: a TypeScript-compiler script inserted the argument at 361 test call
  sites (by the new parameter's position, which a required parameter holds ahead of any optional tail) and the field
  in 61 test literals (by the object's shape).
- **A source-text census reds on the deliberate edit, and is updated in the same commit.** `acaProbeInertness.test.ts`
  pins every line that reads the ACA table word for word; threading the shift into `fplForHousehold` changed one of
  those lines, and the census's expected text changed with it. A census that reds on a planned edit is doing its job;
  working around it would blind it.
- **e2e is outside typecheck** (`docs/landmines.md`, "e2e is outside `pnpm typecheck`"): grep `e2e/` for every field
  and call the change touches before the fit run.

A run without the stress passes 0, `r + 0` is `r` to the bit, and `engine:identity` read IDENTICAL on 89 of 89 keys.

## Key Insight

When a new input must reach every reader of something (a price frame, a rate factor, a year), make it a REQUIRED
argument and let typecheck be the worklist, from the leaves up. An optional argument with a neutral default compiles at
every caller that forgot it, and the forgetting shows only on the run that sets it. Decide the literal neutral value
only at readers that read the plan's own run, and write it by name there. Move hundreds of test sites with a compiler
codemod, not by hand. And a census test that pins source text reds on purpose: update it with the edit.

## Also Applies To

- Higher taxes' optional `rateFactor` at its three producers, which the register's leftover (g) records beside the
  required price shift: made required, typecheck would list every reader of a tax rate, `workingYearLedger.ts` first.
- A required argument lists the readers; it does not prove each hand-off runs. Insight 165's 2026-12-09 extension
  (pin each hop) is the test-side half.
- Any future engine stress that moves a frame every reader shares (a Medicare premium trend under the stress, the plan's
  build year for the anchor-year residual in `priceIndex.ts`' header).
- Insight 147: an exhaustive type makes the compiler decide each member, the same move for a vocabulary that a required
  argument is for a parameter.

## Extended (2026-12-09, gap 4's U6, `407a04c1`): a staleness exposure is a reader too, and no argument lists it

U6 divides each loan's fixed payments by the price index (`loanPaymentsRealFor` in `src/intake/intakeMap.ts`), the same
path a spending line with its own rate reads. That path's growth reads the Medicare trend table (`cpiGrowth`,
`medicareCostTrend`), so a new edition of the table re-prices every figure divided by it. The staleness exposure that
dates such a run by the table's edition (`ratedBudgetForRun`) asked only whether the compiled budget held a rated track.
A plan with a loan and no rated line would have been re-priced by a new edition with no stale note. No test named it and
no type error could: the exposure never calls the index, it only answers "does this run lean on that path?". U6's
builder found it by tracing every reader of the deflator, outside the plan's file list. The exposure now reads the
loans' series too (renamed `priceFramedSpendingForRun`), and its words name loan payments.

What it adds: a required argument lists the readers that compute with the input. A predicate that says "this run
depends on that table" is a reader the compiler cannot list. When a new figure is divided by a shared path, find the
path's other readers, then every exposure that dates a run by that path (`src/ui/stalenessExposure.ts`), and add the new
figure to each.

## Extended (2026-12-10, b9-66, the adversary's two P2 on `133af94dc`): when a blank changes meaning, every reader that defaults it is a reader to move

`133af94dc` made a budget household's blank out-of-pocket card a fact the answer waits for (insight 178's 2026-12-10
extension). The review's adversary found three faces still reading the blank as $0 while the run refused it. The
working-year question quoted the budget's lines alone and offered "Yes" at that quote (`workingYearQuote` in
`src/intake/workingYearQuote.ts` reads `oopMedicalAnnual ?? 0`). The budget worksheet said "Your answer uses about …"
over no answer. And Goals and Settings showed "Not answered yet" for Medicare extras over a chosen "use the tool's
figure", because no run could be built to read it from. The unit suite (about 7,700 tests) caught none of them. Each now
reads one predicate, `budgetOopOwed` (`src/budget/budgetToSpending.ts`): `missingRequiredFacts`, the worksheet
(`src/intake/budgetForm.ts`), the quote's note (`medicalOwedQuoteNote` in `src/intake/workingCostFace.ts`) and the
extras card's value (`extrasValue` in `src/ui/screens/profile/profileView.ts`, which reads the extras off the run the
household gets once the card is answered).

What it adds: a required argument lists the code that computes with a new input, but `?? 0` and `=== undefined` compile
whatever the blank means, so a change of meaning has readers no compiler lists. When a blank changes meaning, grep every
`?? 0`, every `=== undefined` and every "no run" fallback that reads the field or the run built from it, and give the
new meaning ONE predicate that each of them reads, so the next reader finds the meaning by name.

## Extended (2026-12-10, b9-70, `39da86444`): when a threaded input changes shape, keep the neutral value a member of the new type, and the worklist is only the callers that carried a number

`39da86444` (the anchor-year residual, the register's *Stress Test's whole-file review leftovers…* (h)) changed the
threaded price shift from a number to `0 | { points, after }` (`PriceShift` in `src/engine/priceIndex.ts`): 0 on the
law's path, or the stress copy's points with the year they start after. The literal 0 still fits the new type, so about
360 test calls and every reader of the plan's own run stood untouched, while every bare `number` failed typecheck. The
worklist was 17 source sites and about 45 test sites, exactly the ones that had to decide a start year. Three things
came with it:

- An object literal with no type annotation widens 0 to `number`, so a test context built that way needs
  `priceShift: 0 as const`.
- `priceShiftFor` hands out one shared frozen value per (start year, points), so the two memos (the level's, and the
  Medicare surcharge lines' in `healthOverlay.ts`) key on the value itself, which carries both numbers. The adversary's
  P2: the second memo's key was unpinned until a points-only key was planted there and seen red.

  > **Out of date (corrected 2027-01-01):** the value carries a third field since `d589489fe`, the household's own
  > inflation rate, and the shared value is keyed on it too. The current shape lives in `PriceShift` and `priceShiftFor`
  > in `src/engine/priceIndex.ts`. The lesson stands.

- A source-import allowlist (`src/engine/__tests__/workingYearLedger.test.ts`, KTD12: the picture composes the run's own
  functions and nothing else) turned three call-site builds into one run-owned read, `priceShiftOfRun` in
  `src/engine/simulate.ts`. That removed three hops a test would otherwise have had to pin (insight 165's 2026-12-09
  extension).

What it adds: when a threaded input changes shape, keep the neutral value a member of the new type. The compiler's
worklist is then exactly the callers that carried a real value and now have more to decide, and the hundreds of neutral
callers need no edit. A memo keyed on a shared value is pinned only once a key that drops one of the value's fields has
been planted and seen red.

## Extended (2026-12-19, `8430fb37d`): typecheck lists only the callers whose type changed, so a bare number slips through

Stop years moved from one number to `StopTimes`, one year per person, and the compiler listed the sentences to change. Two
callers passed a plain `number` that held the first person's stop: Blueprint's `StopAnchor.year` and Probability's `stop`.
Both still compiled. Both printed budget years too early by the extra years the other person works. The review found them by
reading.

What it adds: the worklist is only as complete as the types. Before trusting it, search for every place the old figure is
held as a bare `number`, and give the figure its own type first where it has none.

## Extended (2027-01-02): when null already has words, take the new kind out of the function's input type

`datedOffset` (`src/intake/stopYears.ts`) gives a track's date, or null where the search found none. Null has words: "B9 found
no date". Typed retirement ages then added a fourth kind of track, one read at a stop the household typed, where no date was
looked for (`e2694716f`, on `ready/typed-stops`). The easy change was null again. It compiles everywhere, and the callers would
have spoken of a search that never ran.

The function now takes a `SearchedTrack`, the union without the new kind. Each caller that could hold a typed track stopped
compiling, in four files, and each had to say what a typed stop means there: its own answer, the typed year, or nothing to show.

What it adds: a required argument lists the callers that lack a value. A narrower input type lists the callers that would pass
the new kind on without a thought. Before returning null, undefined or a default for a new kind, ask what the callers already
say when they get it. If they say something, the new kind may not use it.
