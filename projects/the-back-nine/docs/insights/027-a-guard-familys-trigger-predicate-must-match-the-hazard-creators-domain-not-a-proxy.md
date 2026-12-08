---
title: A guard family's trigger predicate must match the HAZARD CREATOR's domain — a correlated proxy predicate covers only the overlap (the zero-income-worker P1)
date: 2026-06-10
phase: P1 (C3 — the date-search boundary review)
modules: [engine/simulate, engine/taxOverlay, engine/healthcareStreams]
tags: [guards, predicates, domain-mismatch, insight-020, IRMAA, working-year-clamp, calm-but-wrong, horizon, maxHorizonYears, sampled-lifespan, validateParams, inherited-ledger, aged-plan, infeasible-run, anchor-year, first-year-proxy, one-year-trigger, widened-fix, kept-out-cases, second-run, counterfactual-run, roth-conversion, aca-cliff, conversion-block, healthss, rosy-direction, insight-139, lineFill, line-presence, at-the-line, marketplaceLineFact, acaMagiP50, healthline, pre-tax-ran-dry, gloomy, lineYears, U7, caveat-gate, named-futures, middle-future-proxy, rough-market, additive-caveat]
---

## Problem

A still-working person with `earnedIncomeReal: 0` under the accumulation construct
produced a silent falsely-early date (the cardinal optimistic sin): their clamped
working years recorded ≈$0 IRMAA-MAGI, the Medicare bill lag-read it, lowest tier,
understated cost — and **none** of the three guards built specifically to make that
hazard loud fired. Found only by the review's boundary adversary; reachable through
both v1 routes.

## Root Cause

A predicate-domain mismatch between the hazard's CREATOR and its GUARDS. The §7
working-year clamp — the thing that *creates* the ≈$0 recorded MAGI — keys
income-blind (`livingWorker = alive && t < retire`). The §3b guard family
(validateParams' override-coverage arm, the per-path bridgeMask, hence both overlay
throws) keyed on `earnedIncomeReal > 0` — the *bridge's* predicate, a correlated
proxy that covers only the salaried subset of the clamp's domain. The plan itself
carried the split: §7 wrote the income-blind predicate while §3b reasoned from
"a still-working person with earned income." Insight 020's class ("gate on the
property, not the first consumer"), recurring a third time in a new shape: not
*where* the guard sits, but *what its predicate tests*.

## Fix

Re-key `isBridgeYear` + the bridgeMask to the hazard's creators: `earnedIncomeReal >
0 || accumulation present` (construct-gated — without the construct the clamp never
fires, a zero-income worker's computed draw-MAGI is honest, and the income-positive
shape stays exact). Post-fix, guard-domain ≡ clamp-domain. NOT a blanket reject of
zero-income workers (see insight 026): their honest override is their entered MAGI
figure — K-1/investment income, or an explicit 0, which for a live-on-cash household
is the CORRECT lowest tier. Plan §3b body amended in place.

## Key Insight

**When a guard exists because mechanism X corrupts a value, derive the guard's
trigger from X's own firing predicate — never from a sibling mechanism that merely
correlates with X.** The recognition signal: two predicates that "describe the same
years" in prose but differ by one conjunct in code (`earned > 0` here). Audit move:
for every guard, name the hazard-creating code site and diff the two predicates
clause by clause; any clause present in the creator but absent in the guard is an
unguarded subdomain.

## Also Applies To

- Any future §7-clamp consumer (the ACA price-gate arm shares `isBridgeYear` — it
  re-keyed in the same edit).
- U9's two-track split, if either track gains its own working-year transform.
- The deferred per-person-asymmetry feature (its retired-on-ACA + working-spouse
  household reads these exact predicates).

## Extended (2026-11-27, gap 3's review round 1, `3d472807`): a bound the gate checks against one horizon and the loop runs against another

`validateParams` checked an inherited IRA's asked year against `maxHorizonYears`. The overlay built each ledger's rows
against the path's own length, which ends at that path's last death. On a plan aged a year, one sampled path ended in
row 0, the ledger's rows threw, and the whole run came back infeasible. Every engine test ran a fixed horizon, where
the two bounds are the same number, so none could see it. The engine invariants seat found it by probing a sampled
lifespan.

What it adds: a horizon is a predicate too. The gate's bound must be the bound the loop uses; a proxy that agrees with
it on every fixed-horizon fixture covers only the overlap. A feature with a row past row 0 gets a sampled-lifespan arm.

## Extended (2026-12-03): a trigger keyed on the plan's first year stayed when a fix widened the block to every year, and hid the same rosy price wherever that year was not where it bit

**The case** (the yearly yield build's U6 re-walk, b9-7, `5fc7b189`). Health Care's conversion block
(`src/ui/healthSheetChrome.ts`) prices a Roth conversion whole, tax plus the marketplace discount it costs, from a
second run on the same futures with the conversion taken out. `3ec204d1` built it for one year, the anchor (the plan's
first marketplace year, 2026 on every seed). Two decisions read that year alone: the run was asked only where the anchor
sat past the line (about $84,600) with a conversion that year (`conversionCounterYear`), and where the anchor stayed
past the line even without its conversion, the tile fell back to the tax alone. Its tests pinned the one-year scope: a
run that took out every year's conversion was one of its red-proven faults.

The re-walk found the block priced one of `health`'s four $20,000 conversions: ~$13,300 shown, ~$54,900 owed. The fix
widened the block to sum every marketplace year, and the run was still asked through the anchor alone. The fix walk's
two fresh seats, on `health`, found no rosier reading. The fix's review (one adversary at xhigh, reading the code) found
the cases the anchor kept out, all rosy and all there before the fix:

- A first year past the line on its own (a one-time income in 2026) read the tax-alone 12¢, while the later
  conversions cost about $41,500 (F1).
- Conversions that start a year after the anchor got no run, so the tile read the per-dollar 22¢ (`health` converting
  from 2027), while they cost about $46,100 (F2).
- The shipped `healthss` was one of them. `e1ac4109` had re-tuned it back under the line in its first year (about $600
  of room; $561 by the seed gate), so its tile read 32¢, while its 2028 conversion takes that year past the line in the
  middle future (54 % of futures with it, none without). The three years cost about $29,100.

Why nothing earlier caught it: the walk reaches Health Care on `health` only, and `health`, `healthnc` and `healthgap`
all convert from 2026 with the anchor crossing, so the anchor stood in for every year on every walked seed. `healthss`'s
32¢ was pinned by a hand derivation (32.16¢ through the tax bands) that was right about the one year it read.

The fix: `conversionCounterYears` asks the run wherever ANY marketplace year the plan converts in sits past the line
with its conversion, and takes all those years' conversions out together; `conversionBlockFact` judges each year on
its own (past the line with its conversion, under without it). Each kept-out case has its own pin, each red-proven: the
anchor-only trigger, the tax-alone return on a first year past the line, and the crossing test without its "under
without" half.

**What it adds:**

- One year is a proxy too. "The first year does X" stands in for "some year does X" only on households where the first
  year is where X happens. This insight's audit move finds it: the hazard's predicate (a marketplace year past the line
  with its conversion and under without it) and the trigger's (the anchor past the line with a conversion) differ by
  the words "the anchor".
- When a fix widens what a figure covers, re-key its trigger on the widened claim, then list every case the old trigger
  refused (here: a first year with no conversion, under the line, or past the line on its own) and put a fixture in
  each. A walk cannot show them, because every walked seed takes the old trigger's branch. Insight 139's 2026-12-03
  extension ("a one-year figure under a heading that names many years reads as the whole") holds the frame side of a
  claim that widens from one year to many; 099's b9-1 extension holds a gate kept from an old hero.
- A seed tuned to sit just under a line in the one year a readout reads witnesses that year only, and a hand
  derivation proves the arithmetic of the year it reads, never that it is the year to read (insight 023).

## Extended (2026-12-03, b9-9): a fix that widens a trigger must price the newly reached cases with the measured quantity, not the old proxy

U8's review (`88579af4`) found Health Care's conversion tile chose "past the line" from the plan's first year alone, so a
first year past the line for another reason, beside later conversions under it, read "no discount left to lose" at
about 12¢. Round 1's fix widened the trigger (the second run is now owed wherever the first year is past and the plan
converts), but it also added an early return for the case where every conversion year is past the line without its
conversion, and that return printed the FIRST year's rate. The widened trigger now reached a household whose first
year sat UNDER the line and converted nothing: the tile printed that year's 10¢ to 12¢ beside "~$18,000 of room",
while the run it had just asked for measured 22¢, and HEAD had read 22¢ to 27¢ there. Three round-2 lenses found it on
their own; round 2 dropped the early return, so wherever the run is ready the tile prints the run's own measured sum.

**The lesson:** when a fix widens which cases reach a branch, the cases it newly lets in are exactly the ones the old
proxy was never checked against. Price every reached case with the quantity the widened trigger made available (here,
the second run's measured sum), and review the fix code as its own round: the regression was new code no first-round
reviewer had read.

## Extended (2026-12-07, gap 6's U7): a year the engine records a line in is not a year AT the line

Health Care's marketplace tile (U7, b9-cloud-16) priced "one more dollar of income would cost that year's whole
marketplace discount" in every year whose row records `lineFill`. The engine records it in every year the line exists,
including years whose search stopped where the pre-tax money ran out, far under the limit. On `healthline` with a
$40,000 IRA the tile printed ~$6,000 to ~$15,900 at stake in years where one more dollar costs a few cents. U7's
adversary seat found it (P1). The fix (`758849d`, `marketplaceLineFact` in `src/ui/healthSheetChrome.ts`) prices only
years whose middle-future income sits within its last dollar of the limit (`acaMagiP50` from the limit − 1 to the
limit). It was gloomy, and still harmful: a household that believes it is at the cliff skips income it could take. U11
(`b88c6ef`) met the same proxy in the line plan's words, which named years converting $0 as years it fills
(`rothLinePlan.lineYears` now splits `fills` from `none`).

**What it adds:** the line's presence in a year is a proxy; the hazard is that year's own income at the edge. A reader
that prices a line's edge tests the year's income against the edge, never whether the line exists that year.

## Extended (2026-12-08, b9-35 and b9-36's copay gate): a caveat's gate is a guard too, and its domain is every future the hazard can reach, not the one future the page draws

The Roth row's copay clause ("help with copays and deductibles, which a conversion's extra income can cost you") was to
be gated on whether the household's income, without a conversion, sits above where that help ends (2.5 × the poverty
line). A gate reading the steady (middle) future alone would drop the clause where a worse future still needs it:
`healthnc` spending $60,000 clears the line in the steady market (1.05×) and dips under it in the rough one (0.96×), so
the steady-only gate would have told a household it can bite that the help "isn’t at stake" (rosy). b9-35 gated on
every named future the app already runs (`e2df38d`). b9-36 went one level deeper: two named futures are no floor
either. Replaying each of the plan's 2,000 futures as a named future put 27 of them under the line (every one a bad
start) while the steady and rough markets both cleared it, because the rough market's bad years fell after the
marketplace years. The shipped form keeps the clause and adds what the tool knows, naming the futures it read
(`8e7dde4`). **What it adds:** a gate that removes a caveat is a guard whose trigger must cover the hazard's whole
domain. A one-path proxy (the middle future, or a handful of named ones) covers only the overlap, so a claim checked on
named futures says so in its words, and the caveat stays where the proxy cannot rule the hazard out.
