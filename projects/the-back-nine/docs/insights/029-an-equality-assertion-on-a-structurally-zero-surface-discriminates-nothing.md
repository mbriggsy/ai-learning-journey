---
title: An equality assertion on a structurally-zero surface discriminates nothing — a planted zeroing survived 567 green tests
date: 2026-06-10
phase: P1·U3·M6 (the per-path taxAware collection + boundary review)
modules: [src/engine/simulate.ts, src/engine/__tests__/simulate.test.ts]
tags: [mutation-survival, vacuous-assertion, presence-companion, test-design, taxAware, collection-wiring, identity-assertion, probe-argument, re-pin-vacuity, rounding-order-witness, exactly-one-side, equality-arm-term, parent-assertion, zero-band, tax-charged, bracket, home-sale, R6, run-out-year, presence-twin, resolved-frame, fixture-title, case-name, right-pick, probabilityView, rules-gate, kept-what-if, wrong-argument, candidates-own, date-route, floor, clamp, ruleDelta, cuttable, design-the-mutant, mutant-first, zero-by-construction, probe-reach, branch-count, presence-check, give-back, held-at-essentials, exemption, G1, label-law, raiseWithheld, re-derive-per-build, witness-path, fit-arm, new-words, grep-the-run-log, planted-household, no-seed-reaches, lost-future, typed-start, state-never-rendered, shared-curve, own-curve, producer-built-input, hand-typed-pair, datePairsOf, bulk-retype, pin-the-fact, moved-constant, soft-expect, move-the-household, scan-balances, premise-lost, green-but-blind]
---

## Problem

M6's faithful per-path collection test looked airtight: it reconstructs every path's inputs
exactly and asserts all six collected `Distribution.taxAware` surfaces **byte-exact** against a
direct overlay run — `expect(ta.terminalHsaReal[p]).toBe(direct.finalBuckets.hsa ?? 0)`, a
`toBe` on every path. The review's mutation adversary then replaced simulate's HSA collection
line with a hardcoded `0` and ran the suite: **all 567 tests stayed green.**

## Root Cause

Every fixture that exercised the collection had `hsa` structurally absent/0 — so BOTH sides of
the byte-exact equality were 0 regardless of what the collection line did. The only HSA-live
M6 fixture (the full-stack CRN block) never read `taxAware.terminalHsaReal` at all. An equality
assertion is only as discriminating as the value it pins: when the asserted surface is
structurally zero (or any default) on both sides, `toBe` passes for the correct code, the
zeroed mutant, the dropped field, and the stale default alike. The headline couldn't catch it
either — `terminalValuesReal` comes from `totalValue(state)`, a SEPARATE lineage from
`finalBuckets`, so a per-path-surface zeroing ships silently into the wire and the future
§1014 leave-more objective.

## Fix

Thread a LIVE hsa through BOTH sides of the faithful-collection fixture (bucket + owner +
oopMedical in the simulate overlay AND the direct reconstruction — they must stay byte-exact
twins), plus a some-path non-zero companion:
`expect(ta.terminalHsaReal.some((h) => h > 0)).toBe(true)` (some-path, not per-path — a
depleted path's 0 stays legitimate). The mutant now fails.

## Key Insight

**For every surface a change COPIES (collection wiring, pack/unpack, field mapping), at least
one fixture must drive that surface to a provably NON-default value — and assert it.** This is
the presence-companion discipline (burned/027) applied to field *plumbing* rather than feature
*effects*: "A equals B byte-exact" is vacuous when A and B are both structurally the default.
The review question for any mapping of N fields: "for each field, name the fixture where its
value differs from the default AND from every sibling field" (a swap-mutant needs pairwise-
distinct values; a zeroing-mutant needs non-zero ones). Siblings: insight 015 (equal-valued
seeds can't discriminate an index), insight 021 (anchors-only pinning admits smooth
corruption) — this is the same class at the COPYING layer.

## Also Applies To

The wire pack/unpack maps (engineProtocol/engineWire — a consistent field swap round-trips
identically; the review left this as a tracked advisory); the future ScenarioV2→V3 migration
(every new persisted field needs a non-default round-trip fixture); any fromWire/serializer
test built on fixtures whose optional fields are all absent; UI display mappings of
multi-field results.

## Extended (2026-10-29, A6, b9-14) — a "reads the SAME object" test that checks what a probe was HANDED

A6's check was meant to read the one prepared working-year floor. A version composed from a SECOND floor preparation
survived its test, because the test checked the object the probe was passed — the prepared floor — while the
composition used the copy. An identity assertion on a probe's argument says nothing about what the code READ. Pin it
by a value only the right object carries (an NC household through the loop, a later calendar year), the same
non-default-value rule as above, applied to identity instead of equality.

## Extended (2026-11-23): a witness goes blind when its two sides stop differing, and a re-pin can make that happen

The rule above, "drive the surface to a value that differs", also has to hold for every term an equality compares, for
every pattern a both-sides check reads, and after every change to the figures a fixture sits on. Four cases:

- **A price fix killed a rounding-order witness.** The chrome arm pinned that the two-of-you figure is formatted once,
  not built as 2 × the rounded one-person figure. At the bill-year prices, both seeds rounded to the same number either
  way, so after the re-pin the arm could no longer tell the two orders apart. After any re-pin, plant each
  rounding-order mutant again. If one survives, rebuild the witness on a fixture where the two roundings differ (an
  aged 2024 start did).
- **A "never both sides" check never saw one kind of sentence.** The typed-below density law required that no sentence
  carry both a typed figure and a quote figure. Its typed side matched only "your figure of $". The credit kinds' first
  sentence ("This answer adds at most $X") matched neither side, so a quote figure planted there passed (round 2 of the
  whole-window rebuild's review, `6b63c697`). The check now requires EXACTLY one side on every sentence that carries a
  figure, and a test proves every cell (kind × quote × one-year form) is reached.
- **One term of an equality arm read the same in both drafts.** W9-R7's equality arm (insight 056's 2026-11-23
  extension) renders the surface answered at A with the live state moved to B, and requires it to equal the surface
  settled at A. The hero Medicare note's `medicarePriced` read true in BOTH drafts of every case, because every case
  kept a member working, so a planted read of the live draft for that term failed nothing. `2d0de57a` added a case
  where the edit flips that term alone: both members retire on Social Security only, with no accounts, so the builder
  makes no overlay. The case also asserts the sentence it guards, present at A and absent at B. If a seed change ever
  stops moving it, the test fails instead of going quietly blind. The plant now fails exactly one test in 5,347, on its
  own equality line. For an equality arm over N terms, find a case where each term differs between the two sides.
- **A child assertion that implies the parent hides a mutant on the parent** (b9-2's seat arm, 2026-10-19). The parent
  was checked only through a sibling assertion that implied it, so a mutant on the parent survived wherever that
  sibling's fixtures did not reach. Assert each parent directly. (The other half of that arm's lesson, varying the
  incidental property every fixture shares, is insight 140's.)

## Extended (2026-11-29, gap 5's U9 review): a "tax charged" fixture whose taxed slice sits in a 0% band charges nothing either way

The R6 run-out test (U9, a home sale's taxed gain) was titled as proving the sale's tax is charged in the run-out year.
Its sale's taxed slice, $100,000, sat in the 0% long-term band, so the tax was $0 with the sale and without it, and the
test could not fail on a missing charge. The review found it (b9-1). The presence twin, a $600,000 sale that is not
excludable ($70,335 by a hand worksheet), is the arm that can go red.

What it adds: a tax is structurally zero below its first bracket. A fixture meant to show a tax is charged must land
where the tax is nonzero, so that the missing charge changes the expected figure.

## Extended (2026-12-08, b9-32's review): a case is the frame the view resolves, not the input it was handed

`probabilityView.test.ts`'s byte-identity arm for the rules head (`f2ee123`) listed the frames whose two sides share the
plan's subsidy rules, one of them "two kept what-ifs on the plan's rules". Its input passed `compared: { pick: 'plan' }`,
and `probabilityView` resolves a right pick of `'plan'` to your plan, whatever bundle rides with it. So the case built
"your plan beside a what-if", a frame another case already covered, and no case put a shared-rules kept what-if on the
right. Review `wf_ab803c76-19b` found that the right side's half of the rules gate could be deleted with every test
green. The case now picks a kept what-if (`kept:q`), and that deletion, planted after the fix, goes red.

**What it adds.** A fixture's title names the frame it means; the view decides the frame it gets. Inside each case,
assert the resolved state the title claims (here the right half's title), or name the case by what it builds. It is the
A6 rule above one level up: check what the code resolved, not what the test handed it.

## Extended (2026-12-11, gap 9's U3 and the second rails ruling, b9-77 and b9-78): a test that the right argument was used needs a fixture where the wrong one gives a different answer, and a floor can make them equal

Two cases from the same build:

- **"The candidate's own" passed with the wrong argument** (`a8cf41c81`, the U3 review's B-1). U3's date-route test
  asserted that each date candidate's facts equal the reducing function over that candidate's own reading. It stayed
  green with the rule's own run-outs or the second person's age handed in, because its fixture had no drift age inside
  its 20-year run and no lost future on any of the sweep's 11 candidates. The verifier ran all 11 before saying so. The
  fix is a second sweep (`spendingRuleTrack.test.ts`, a first person of 62, a second of 55, a rule that only raises)
  chosen so each wrong argument moves a figure: read with the second person's age there is no drift at all, and read
  with the rule's own run-outs there are no lost futures. The test asserts both, and each wrong argument was planted
  and seen red.
- **A floor made the two multipliers give the same dollars** (b9-78, `03967452b`). The pilot's new test "the gate reads
  the multiplier after a year at the essentials is set back to the level taken" first used the same terms for the
  watched year and the landing year. `ruleDelta` floors at the cuttable dollars, and with $24,000 cuttable the
  multiplier before the reset (0.9) and after it (0.95) both take −$24,000, so the test passed under either order. It
  was caught while WRITING the planted fault for it ("what edit would this test fail on?"), before any run. The landing
  year now has $360,000 cuttable, so the two multipliers part: 30,000 − 48,000 against 30,000 − 24,000.

What it adds: the 2026-11-23 rule ("a witness goes blind when its two sides stop differing") applies to every argument a
test says was the right one. Name each wrong argument the code could have used and check that the fixture gives it a
different answer; a floor, a clamp, a cap or an empty window (no drift age, no lost future) can make them equal.
Writing the planted fault while writing the test is itself the check: if no edit you can name turns it red, it tests
nothing.

## Extended (2026-12-15, gap 9's rails, b9-81 and b9-82): a check that reads 0 says nothing past its probe's reach, and a presence check says a change fired, not that each branch did

- **A 0 by construction (`6d7bd9ae0`).** H1 on the living-ratio arm passed: in 2,187,136 switched-off runs no cut
  stopped firing. But H1's three switches move a year's benefit, bill and required withdrawal, and none moves its living
  or cuttable dollars, so the runs said nothing about a year held at the essentials, where the arm's test does read the
  tested year. The verifier found it by asking for any path from the plan's figures to the test, not by re-running the
  switch.
- **One branch never ran (`ea9833ad9`).** The give-back's with-and-without compare held to the bit on 248,000 futures,
  and the presence check showed it biting in 53,153 years, so the compare looked well exercised. The formula has two
  branches (a year that draws, cut past its draw; a year income covers whole). A counter added for the second read 0:
  in 679,168 rule years income covered the plan whole, and in none was the multiplier under the plan.

What it adds: write a check's reach beside its 0, what its probe moves and what it cannot. A presence check proves a
change fired somewhere; count each branch of the changed formula, and name the branches only unit fixtures reach.

## Extended (2026-12-15, gap 9's final form, b9-84, `c061dbd03`): a build check written for one build has its exemptions re-derived on the next

G1 holds every event flag equal with the give-back and without it. On the final form the label law reads the recorded
spending, so which flag a due raise carries (`raise` or `raiseWithheld`) is itself a reading of the record, and G1 as
written could not hold. The split was settled in writing before the run: G1's money digest keeps one bit ("a raise
was due") and the record side keeps which flag. A cut's and a skip's flags stay whole, with the reason written: the
gate lets them through only into a year that draws at the multiplier before the move, so the record there is the
multiplier's own figure either way. A hand-run witness needs the same care: witness 1 was worked "taking the path
through year 8 as built", and the measured path differs there (year 8's skip is held back by the landing-floor bound,
so two skips are remembered, not three; `docs/decisions/spending-rule-measure.md`, "Witness 1's exact path").

What it adds: when the build under a with-and-without check changes, re-derive in writing which fields may differ,
before the run; and measure a hand witness's path before building on it.

## Extended (2026-12-16, the year after a run-out's U7 and U8, `b629a2ee4` then `0e12f22b9`): a frame arm proves nothing about words its seeds never draw, and the household planted to draw them finds older faults

- **The arm.** U7's new rule-chart line prints only on a future the rule loses while the plan as entered lasts, and no
  shipped seed's charts draw one. The fit arm "Retirement Details' rule charts" still passed 10 of 10: every seed drew the
  old two-sentence line. The builder found it by searching the run logs for the new words (0 hits) and said so in the
  report and the commit.
- **The household.** Drawing the line took `budgetguardrails` with a typed 8% start. The held look (`955cbc027`) and the
  Caddie walker (`0e12f22b9`, states 86 to 88) now plant it. Reading that one household cold turned up totals that stopped
  at the run-out, a count that named the wrong group ([[141]]) and a skipped-raise sentence that was false in three of
  its six years. The last two also print on a shipped seed.

What it adds: when a change adds words, search the arm's own run log for them before quoting its green. Zero hits means
the arm is not evidence, so plant the household that draws them. Then read that household's whole page, not only the new
line: a state no seed reaches is one nobody has read.

## Extended (2026-12-19): three more ways a green test says nothing, and how to move a constant that a hundred tests read

- **Both readings had the same numbers** (b9-117, found by reading the tests before the headline build). Every
  still-working fixture gave the spending rule the SAME odds curve as the plan as entered. A ring that read the entered
  curve at the rule's year would have passed them all. Where a page picks between two readings, give each its own curve
  before building on the fixture.
- **The fixture was an input the producer never makes** (b9-139, `508c54cc0`). `pickDateWords` was tested on hand-typed
  pairs of years. `datePairsOf`, which builds the pairs, could not produce those pairs for those plans, so the "lost date"
  words were green while the real page said something false (the full case: insight 221). Build the input through the real
  producer, then assert the words.
- **The pin was retyped by the edit it should have caught** (the rewrite pass, `6b2499d25`). A script replaced old
  words with new in the copy and in every test. A literal pin then agreed with whatever the copy said; only a second
  assertion in the same test went red. Where a sentence protects a fact (a direction, a hedge, an order), pin the fact in
  its own assertion.

**When a constant moves and many tests go red** (b9-140 to b9-142: the price rate, then medical growth, `452483bf7`,
102 red tests in 29 files on its first full run):

1. **See every mismatch in one run.** A test stops at its first failure. A throwaway config, rooted at the project, read
   each `expect(` in a `.test.ts` file as `expect.soft(`, so one run listed them all. The final proof is a run without it.
2. **Sort the reds.** A test that checks a figure gets the figure re-derived. A test that names a state ("close to the
   line", "top count") gets its household moved. Scan balances for the state, take the middle of the range
   that holds it, and scan every other reading the household's tests need: $1,170,000 gave `floorceiling` its top count
   back and also lifted the what-if beside it to the same count. Ten households moved this way. Pasting the new number
   would have left each test proving nothing.
3. **Read the premises of the tests that stayed green.** `spendingRulePass.test.ts` proves a trigger reads the market's
   inflation and not the price index's. It only works while the market's figure (3%) sits under the index's (then
   3.2%). At the index's new 2.41% either reading skips the raise, so the test could no longer tell them apart, and its
   expected size was built from the constant, so that moved too. The market's figure is now 2%.

What it adds: the 2026-11-23 rule says to re-plant after a re-pin. A moved constant also blinds tests nobody re-pinned.
Search for tests that compare something WITH the constant, not only for those that print it.
