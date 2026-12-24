---
title: Single-sourcing by re-deriving a producer's INPUTS forks at its first early return — only the producer's OUTPUT cannot drift (and a regression witness unseen RED can be vacuous twice)
date: 2026-07-10
phase: Act 3 follow-up (the Medicare pricing unit — ultramode fold, wf_f185192f-11c)
modules: [ui, intake]
tags: [single-source, producer, early-return, disclosure, proxy, mutant, vacuous-witness, source-bind, medicare, counterfactual-run, producer-write, weakmap-memo, two-lists, host-list, clause-host, core-carries-decision, membership-test, countsRated, producer-record, two-causes, predicate-naming, quoteIsAveraged, ratedQuoteNote, first-year-lead, working-year-quote, rated-line, oneTimeLeverChanges, no-change, is-a-change, lever, apply-line, what-if-notes, one-time-money, later-build, older-piece, bare-composer, host-seam, runReadsNoW, workingYearCostStaleLine, key-prefix, select-by-rule, lean-ban, R16, taxRateFactor, twin-call, act-6, build-2]
---

## Problem

The Medicare unit shipped `medicarePriced = isDateRoute || healthcarePriced || medicareOnlyPriced`
in Result.tsx, commented "single-sourced with buildOverlay so enablement and disclosure never
drift" — both sides read the SAME predicate. Six review lenses independently converged on the same
defect: the SS-only $0-portfolio all-65+ household saw "Medicare's premiums for the two of you are
already in these numbers" over a run that priced NO Medicare at all.

## Root Cause

`buildOverlay` has a degenerate EARLY RETURN ($0 accounts + no premium + no income ⇒ NO overlay,
intakeMap.ts:1011-1017) that fires UPSTREAM of its `medicareOnly` branch. Sharing the predicate is
sharing the producer's INPUTS — and any input-level re-derivation silently forks from the
producer's actual decision at every early return, guard, or exception path the producer has (or
grows later). The bitter part: this unit was BUILT to kill insight 080's class (an age proxy
diverging from the pricing decision), cited 080 in its comments — and recurred the class one level
up, replacing "ages as a proxy for the gate" with "the gate's inputs as a proxy for its output."

## Fix

`spineMedicarePriced(d) = buildSpineParams(d)?.overlay?.healthcareEnabled === true` — the
disclosure reads the producer's OUTPUT (the exact builder the headline run uses; null builder ⇒ no
claim). Pinned as a chain: the behavioral divergence witness at the seam (intakeMap.test), the
note-iff-prop pins at the components, and a source-bind on Result's derivation line — because the
divergence household is STRUCTURALLY unreachable through every render channel the component
harness can drive: the hero needs a planted answer the door tests don't stand up (insight 029),
and every sheet channel needs an account, which destroys the divergence itself (the early return
requires $0 accounts). The source-bind was proven RED under a planted revert-mutant, then reverted.

> **Out of date (corrected 2026-11-20):** the hero channel now reaches the divergence household. W9-R7's harness
> plants an answered draft (the `getSnapshot` wrapper in `src/ui/__tests__/resultPayCheckLine.test.tsx`), and since
> `2d0de57a` that file's "the hero reads the ANSWERED draft whole" list pins the hero's priced term behaviorally with
> it (its Medicare case). The source-bind in `resultControlDoors.test.tsx` still stands beside it.

## Key Insight

Two rules. (1) A "single-sourced, never drifts" claim between a producer and a mirror is only true
when the mirror reads the producer's OUTPUT. Sharing input predicates is proxy-by-derivation:
sweep every mirror for input-re-derivation whenever a producer gains an early return or a new
guard (020's first-consumer lesson at the derivation level; 044's comment-is-a-claim applies to
the "never drift" comment itself). (2) Never trust a regression witness you have not SEEN go red —
the first two witnesses here were vacuous for INDEPENDENT reasons (an un-planted surface; a
channel whose precondition destroys the divergence), and both passed green under the planted
defect. Plant the mutant first; a witness that never went red proves nothing.

## Also Applies To

- Every UI mirror of an engine/build decision (`xPriced`, `xEnabled`, `xApplied`): read the built
  params / the resolved answer's artifacts, not the draft predicates that feed the builder.
- Insight 080 (the same class one level down — ages as proxy); 020 (first-consumer gating); 029
  (structurally-zero assertions); 032 (the source-bind mechanism); 048 (undrivable render paths).
- Any test harness whose mocks make a surface unconditionally absent: an absence assertion there
  is green under every defect — pair it with a planted-red proof or move the pin to a drivable seam.

## Extended (2026-11-23): build 2's three cases (a counterfactual run, a list two hosts test against, a host nobody listed)

The rule held three more times in build 2's copy, each in a new shape.

- **A counterfactual run is read through the producer's own write.** The check sentence's figure at the quote is the
  money picture of `writeConfirmedWorkingYearCost(d)`, the "Yes" tap's own write (`src/intake/workingYearQuote.ts`). A
  re-derived S − (quote − W) would drift from R8's cap. The cost: the re-confirmed draft is a fresh object, so the
  picture's own memo misses on every render, and `checkAtQuoteMemo` (a WeakMap keyed on the SOURCE draft, in
  `src/intake/workingYearLeftOver.ts`) carries it.
- **Two lists for one test drift.** Keep's condition on the W row (`workingYearCostKeepCondition`) tested a typed
  figure against a list of costs with no state income tax, while the Result door's list under the same $6,000 test had
  it, so a Pennsylvania household following the W row kept a figure about $4,600 too low (every working year $2,100
  cheaper). Two review lenses found it independently (L1-4, L3-1), refuter-measured; `360bea64` made the two lists one
  function (`workingCostHelpCountItems` in `src/ui/copy.ts`).
- **A fix that names its hosts misses the host nobody listed.** The walk-6 round review prescribed the moved left over's
  pair fix for two hosts (the Result's slot clause and the gate's moved line). The same words also ride a fired rules
  line as its clause (`leftOverClauseHost` on the Result, `composeReentry`'s clause host on the gate), and R1's refuter
  had called that host clean from the typed line alone. b9-5 (`5f96411d`) put the basis on the core every host already
  reads (`WorkingYearLeftOverMoved.typedBelow`, the typed-below line's own predicate), so all three followed with no call
  site changed; mutants P1 to P4 proved it.

**What the three add:** a host list in a prescription is a claim, and so is "these two lists say the same thing". Put
the decision, and the list a test reads, in the one core every host reads; then a host nobody named still follows.

## Extended (2026-11-27): a note that ran its own count, and a predicate named after one of two causes (gap 4's line half, review rounds 1 and 2)

Two more forks, both on the W question's budget quote (`workingYearQuote` in `src/intake/workingYearQuote.ts`), one per
review round.

- **A second count of "which lines the quote counts" forked the day it shipped.** U15 (`a7b97513`) added a note under
  the quote: a line that changes at its own rate is counted at its first-year price. `ratedQuoteNote` decided which lines
  the quote counts with its own test, any rated line not left out (`!leftOutOfQuote`). The quote itself counts less than
  that: a repeat only if it starts inside its first cycle, any other line only if it is on in year 0. So an essential
  that starts in year 3, or a repeat that starts after its first cycle, added $0 to the quote and still got the note.
  Five of the review's seven lenses found it. Round 1 (`4cd23dc8`) had the quote write down what it counted while it
  counts (`countsRated`), and the note reads that.
- **A predicate named after one cause missed the other.** The same round 1 commit stopped the quote's lead from saying
  "first year" when a repeat is counted at its yearly average, with `averaged = quote.repeats.length > 0`. But the figure
  is no year's own total for a second reason too: a rated line is counted at its plan-first-year price, and the engine
  charges it its price in the year work stops. So on `daterising` and `datefixed` the lead still read "Your budget's
  first year after work stops comes to $36,000 a year" while the engine priced that year at $37,445 and $33,086 (a 2031
  stop; P0 by round 2's verifier). The two below-notes had no test at all and always said "first year". Round 2
  (`3598bae0`) added `quoteIsAveraged` beside the quote (a repeat at its average, or `countsRated`); the lead and both
  below-notes read it, and all three now say "counts here as".

**What the two add:** a sentence about what a producer counted reads the producer's own record of it, never a second
membership test, however close the test looks. And when a property has two causes, a predicate named after one of them
(`repeats.length > 0` standing in for "this figure is no year's own total") is a fork waiting for the second cause. Name
the predicate after the property, keep it beside the producer, and have every sentence that leans on the property read
it.

## Extended (2026-11-29, the one-time what-if build's whole-file review): "does this change anything?" is the producer's rule too

The one-time lever's arm treats a kept move to the item's own year as no change, but the row's note ("likely low for a
later sale") and Apply's line ("Applying moves … to 2031") read only the lever, so a move that changes nothing read as
a real one. Four of the review's seven lenses found it (b9-11, `bd3586c0`). The fix is one exported predicate,
`oneTimeLeverChanges` (`src/intake/whatIf.ts`), read by the arm, the notes and Apply's line.

What it adds: this insight's rule covers "is it a change?" as well as "is it allowed?". Every surface that describes a
change reads the producer's own predicate for whether it changes anything, never the raw lever.

## Extended (2026-12-10, build 2's whole-file review round 1, `95d45f726`): a later build hosts an older build's piece without the checks its first host did around it

Eight seats read build 2 as it stands after Act 6. Every piece of build 2 had passed its own review, and the engine's
credit, the saved shape and the drawer's timing came back clean; all 17 findings sat where Act 6's hosts meet it. Three
share one shape: a later build reading an older build's piece without what the first reader had around it.

- **(F2) A host that calls the composer bare.** The re-entry gate drew W's out-of-date line only where its report's
  exposure said the run reads W. Act 6's banner called the composer bare, so once spending or the state moved, an
  all-retired plan, whose run never reads W, was told on Snapshot, Probability and Cash Flows that "This answer still
  uses your last figure for what a year costs while you're working". The check (`runReadsNoW`) now lives inside the
  composers, `workingYearCostStaleLine` and `workingYearCostStaleDoor` (`src/intake/workingYearLeftOver.ts`), so every
  host inherits it.
- **(F3) A guard that picks its strings by the first build's names.** The test that bans a direction for the left-over
  credit (the plan's R16) chose its strings by build 2's key prefixes, so 26 strings added by later builds were never
  read, and one of them, the tray's Apply note, already said "can read lower". It now chooses by rule. How that fix was
  pinned is [[165]]'s 2026-12-10 extension.
- **(A4) An optional key the twin call never got.** The overlay gained an optional key, `taxRateFactor`, and the money
  picture's year-0 floor, the overlay's twin call, never passed it (no caller reaches it on a stressed run today). The
  price shift had been made a REQUIRED argument, so the compiler listed every caller; the optional factor listed none
  ([[212]]).

Also from the round: one verifier's probe raised a P2 to a P1 by reproducing a case the finder had only inferred. On
`datesaved` with a deposits what-if, Savings' what-if chart said "Your plan counts none of it as saved" beside the plan's
"your plan adds ~$150,000".

What it adds: when a new build hosts an older build's piece, part of that piece's honesty lived in its old hosts. Move
each check into the piece itself (the composer, never only the gate that called it), have a guard choose its targets by
the rule it enforces rather than by the names the first build used, and make an input the piece's twin calls must share
a required argument. Then look for the findings where the two builds meet: a piece that passed its own review is
reviewed again through each host that now reads it.
