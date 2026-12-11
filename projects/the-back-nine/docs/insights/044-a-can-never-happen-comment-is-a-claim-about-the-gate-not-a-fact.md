---
title: A "this can never happen" comment is a claim about a gate, not a fact — when it's sourced from intuition it hides a latent crash
date: 2026-06-27
phase: Act 2 · U7 (confidence-statement surface)
modules: [src/viz/bandData.ts, src/engine/simulate.ts]
tags: [comments, invariants, fail-loud, degenerate-input, validator-boundary, producer-seam, false-guarantee, ultramode-review, docblock-reason, stated-reason, measured-claim, derivation-comment, pass-cap, GROSS_UP_MAX_PASSES, STRESS_RANGES, longer-life, life-table-cap, scan, probe, claim-word, always, floor-claim, usually, every-seed, seed-sweep, fill-to-a-line, healthline, raisedTax, higher-taxes, doc-comment-contract, row-type, wire-type, LedgerRuleYear, RULE_FIRED, kind-of-year, next-unit]
---

## Problem

`resolveBandData` (the band's producer seam, documented as "the one place the fail-loud honesty
guards fire") carried a confident comment: *"the fan's today anchor (initialPortfolio > 0) is always
in the lattice, so the input is always > 0 … the `dollarMax > 0` the asymmetric scale guard requires
can never be violated by a real fan."* The seam's only dollar guard was `dollarMax = max(niceCeil(maxP90), maxP90)`
— i.e. `dollarMax >= maxP90`. Four independent ultramode-review lenses converged on the same P2.

## Root Cause

The premise was false. `validateParams` admits `initialPortfolio === 0` (`finiteNonNeg` is `x >= 0`);
only the **accumulation** construct rejects a $0 start (`simulate.ts:1685`). A $0-portfolio,
income-funded decumulation household (lives on Social Security / a pension) is a valid — and
plausible — run. Its fan is all-$0 ⇒ `maxP90 = 0` ⇒ `dollarMax = max(niceCeil(0)=0, 0) = 0`.

`isFixedLattice` rightly *accepts* an all-$0 fan (it is ordered, finite, non-negative — not
malformed), and the guard `dollarMax >= maxP90` is **trivially satisfied at the degenerate boundary**
(`0 >= 0`), so the seam returned an un-drawable `dollarMax = 0` with no throw. The fail-loud was
deferred downstream to `yForDollars` (`dollarMax <= 0` → `RangeError`), firing mid-render in the pure
renderer the architecture forbids from re-validating — crashing the band for a real household. The
test echoed the same false premise in a comment while only exercising a $1.4M fixture, so the case
was **unguarded AND untested**.

## Fix

Fail loud **at the seam** on `!(dollarMax > 0)` with a producer-meaningful message (the $0-portfolio
household renders its verdict without a portfolio band — a D2 concern). Corrected the comment (and the
test's echo) to state the real domain: `initialPortfolio === 0` is valid; `dollarMax > 0` is enforced
here, not guaranteed by the input. Added a planted all-$0-fan throw test.

## Key Insight

A load-bearing **"X can never happen" comment is a claim about a gate, not a fact.** Trace it to the
validator that would enforce X — never to intuition. A degenerate input the validator *admits* but a
comment *excludes* is a latent crash the comment actively hides: it is **worse than no comment**,
because it tells the next engineer (here, the future D2 wiring) the case is handled when it isn't.
Corollary: a guard predicate satisfiable *at* the degenerate boundary (`>= maxP90`, true at `0=0`)
does not enforce the strict invariant a downstream consumer needs (`> 0`) — assert the strict
invariant the consumer actually requires, at the producer seam. (The false comment was a *beacon*,
not camouflage — why a confirming loop converges on it, [[017]].)

## Also Applies To

- Any `// safe because <upstream> guarantees <X>` comment — re-read the upstream gate's *actual*
  predicate (`>=` vs `>`, `finiteNonNeg` admitting 0), not your memory of its intent.
- Boundary-admitting guards elsewhere: a `>=`/`<=` check that a degenerate (zero/empty/single) input
  satisfies trivially while a downstream consumer needs the strict form. Sibling of [[020]] (guard
  gated on its first consumer) and [[043]] (loud on one degenerate, calm on its sibling) — the new
  angle here is the *false-guarantee comment* that masks the gap.
- Tests that only exercise the non-degenerate fixture (the $1.4M fan) while a comment asserts the
  degenerate is impossible — pin the degenerate input explicitly ([[029]], [[032]]).

## Extended (2026-12-09, the engine-stresses plan's U4 `cd37170d` and U5 `4d3c361a`): a docblock's stated reason is a measured claim too

Twice in two days a draft wrote a reason into a derivation's docblock that nobody had measured, and the measurement
then said otherwise. Both were corrected before their unit's commit.

- **U4 (b9-47), the longer life's range.** The first draft of `STRESS_RANGES`' docblock (`src/intake/stress.ts`) said
  that past 10 years most drawn lives already reach the life table's last age. The probe found the cap (119 less the
  person's age) binding on 5 of 4,000 drawn deaths at 10 years on `retired` (0.13%) and 0 at 5; on `health`, 8 and 1.
  The docblock now says the cap almost never binds inside the range, with those counts.
- **U5 (b9-48), the gross-up's pass cap.** A draft of the derivation above `GROSS_UP_MAX_PASSES`
  (`src/engine/taxOverlay.ts`) said no scanned input needed more than 192 passes even at higher taxes' top factor. The
  scan found 12 of its 17,280 runs at f = 1.2 that threw at 192, all on a $1,000,000 benefit. Every one converges at the
  new 768, and the sweep in `taxOverlay.test.ts` pins that input (planted back to 192, it reds).

What it adds: a reason is a figure in words. "Most lives reach the cap", "nothing needed more than N" and "this never
binds" each have a number behind them, and the number is measured before the sentence is written, the same as a
"can never happen" is traced to its gate.

## Extended (2026-12-10, b9-65, the adversary's finding 2 on `f4a266db4`): "never", "always" and "a floor" are claims about every plan, so sweep every seed before writing one

Stress Test's higher-taxes line prints the plan's first-year tax and that tax times the stress's factor. Its first tail
said the real bill runs "a bit more", and the draft's docblocks called the raised figure a floor, after three seeds
(`health`, `retired`, `nc`) had come out above it. Through the run a higher-taxes bar makes, the retired seeds came out
0% to 4.3% above it at 20% (`health` $6,527 against $6,453, `nc` $9,592 against $9,227), and one came out under:
`healthline`, 0.1% under, whose fill to an income line gives up a conversion dollar for each extra dollar taken out.
The line now says "usually a little more once the extra is paid from savings", `raisedTax`'s docblock in
`src/intake/stress.ts` names `healthline`, and a test in `stressView.test.ts` pins `healthline` under the figure and
`health`, `retired`, `nc` and `borderline` at or above it, at every size.

What it adds: a claim word on the screen or in a docblock ("never", "always", "a floor", "at least") is a claim about
every plan that reaches the code, and three seeds that agree are three cases. Sweep every seed that reaches the code
before writing the word, and look first at plans that steer by a line or a limit (a fill to an income line, a cap, a
rail): there the next dollar can move the other way. Where one plan breaks the claim, the word is "usually", and a test
pins that plan on its side.

## Extended (2026-12-11, gap 9's U3 review, b9-77, `a8cf41c81`, `wf_598ca53d-b5b`): a doc comment on a new row or wire type is a contract the next unit builds on

U3's builder wrote the docs of `LedgerRuleYear`, the rule's yearly ledger row, with every gate green. Three independent
seats, given the code and the plan, ran the engine on each kind of year and found three of those docs false. "The rule
did not fire" was documented as `events === 0`, wrong both ways: a quiet Guardrails couple carries the reset bit at the
first death, and Floor and Ceiling moves spending with no flag at all. The run-out year's rate was documented as the
rate the year tried to draw at, and it is the capped draws. The rails were documented as absent in the first-death
year, and they are recorded when that death is the rule's start year. No code was wrong. The chart unit (U8) would have
built on the first doc and drawn "the rule never fired" over a chart of cuts. The docs, KTD6 and U8's step now give
the real test, built on `RULE_FIRED`.

What it adds: on a type that a later unit reads, each doc sentence is a claim about every kind of year the engine can
produce, and the next unit will build on it without re-reading the code. Give one review seat the whole job of
checking each sentence against each kind of year (a quiet year, the first-death year, the start year, the run-out year,
each rule), by running the engine, not by reading. A doc on a decision should name the field that carries the decision
([[132]]), never a test on raw inputs that only looks like it.
