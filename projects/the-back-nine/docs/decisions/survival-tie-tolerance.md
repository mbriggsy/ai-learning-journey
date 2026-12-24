---
title: The live solve's Tier-1 survival tie-tolerance is an exact 0 — a selection ruling, with its known cost named
doc-type: decision
status: ratified
created: 2026-10-06
derives-from: [docs/product.md, docs/plans/4-recommendation.md, docs/backlog.md]
sources: [src/intake/solveDispatch.ts, src/engine/solver/select.ts, src/engine/solver/search.ts, src/engine/validation/evaluate.ts, src/engine/validation/heldOutSeed.ts, src/engine/constants/solver.ts, src/ui/copyGuard.ts, src/ui/__tests__/copyGuard.test.ts]
---

# The survival tie-tolerance

⚑ **A household still working has its own rule since 2026-12-18 (Briggsy's ruling, D1 in [`product.md`](../product.md)):** the
cheapest plan within a quarter of a point of the best odds. Measured on six working couples, it saved up to $102,000 in lifetime
taxes and premiums over odds alone, and every pick kept better odds than the plan as entered
([the step 7 plan](../plans/features/working-strategy-build-spec.md)). As built
(`workingTieTolerance`, `src/engine/constants/solver.ts`): of 16,000 futures, a plan 40 behind the best is in and one 41 behind is
out; it holds for both goals; and the goal ranks on the MIDDLE future's figure (`select.ts`, `rankOn`), the one the page prints,
with the shrinkage off. Ranked on the average it could crown a plan that printed worse than its runner-up. On eight couples at 16,000
futures the two rankings agreed on seven (pay less) and six (leave more), and where they differed the middle's pick was better on the
second set each time, by $19,000 at most (2026-12-19). The payload carries
what was traded (`oddsTrade.ts`), so the page can print the counts.
**No grade checks the gap that chose the pick** (measured 2026-12-23). The grade compares the pick's odds with the runner-up's
or, where nearly every future lasts, their average dollars; the pick is chosen on the middle future's dollars. On `date65` with
$650,000 in the 401(k) and $54,000 a year of spending, "leave more", the grade was "just-do-it" and the pick led by $173 on
about $1.1 million. Over 21 other sets of 16,000 futures (seeds 910,000 + 7,919 × i) that lead ran from -$293 to $447 and was $0
or less in 10; the pick's odds were ahead of the runner-up's in all 21. So with someone still working the card says what was
checked and what was not (`recommendGradeOddsOnly`, `recommendGradeAverageOnly`). Everything below is the all-retired rule, unchanged.

## What this record decides

The live solve ranks candidates lexicographically (R21, [`product.md`](../product.md)): Tier 1 is survival,
Tier 2 is the household's goal. `select.ts` decides the Tier-1 top set first — a candidate is in it when
`best − survival <= tieTolerance` — and only the top set competes on Tier 2. `buildSolveRequest`
(`src/intake/solveDispatch.ts`) passes **`tieTolerance: 0`**, so only the candidates tying the exact
maximum A-side survival count ever compete on the goal.

Until 2026-10-06 that 0 was justified only as a fallback-knob calibration pin (§S0.1, "the
conservative-safe live value"), while plan 4 contract #2, the U15 spec's S1, `search.ts` and
`evaluate.ts` all described a CRN-difference-keyed tolerance. That contradiction is closed here, in the
code's direction: **the 0 is the selection rule.** The plan text carries an ⚑ AMENDED note pointing here.

## Why 0, and not a looser tolerance

The full council (`wf_6e72eca9-c20`, eight elders, red team, chair, 0 abstentions, 8/10) ruled on the
measurement in the register entry *The live solve ranks survival at `tieTolerance` 0…* (its ⚑ RE-MEASURED
2026-10-06 on v10 block, `wf_822264de-dd5` — two independent legs, 160 cells, 0 disagreements). Four
options were weighed:

| Option | What it does on the 14 solvable dev seeds + two off-roster variants (v10, 16k paths) | Ruling |
|---|---|---|
| **T0** (shipped) | Crowns `nc` on a 4-path edge (z 0.76) that is a true tie — it reverses across 28 independent seed sets (16 better / 11 worse / 1 equal) and leaves ~$10,287 all-in on the table | **KEPT** |
| **T_crn** as pre-specified (`solverSelectionTieZ` 1.96 × the paired per-path survival SE) | Fixes `nc`, but also crowns `borderline` and `budget` candidates that survive WORSE on 27 / 28 and 28 / 28 seed sets (~0.1 pp, pooled z 5–7); `budget`'s admission is knife-edge (z 1.942 vs 1.96) and non-monotone, and flips its calm no-dollar card to an active one | **VETOED** |
| **Gap-closed T_crn** (admit everyone at or above the lowest admitted member) | Removes the non-monotonicity but is a LEVEL band: on `budget` it admits a CRN-resolvable gap (12/1 discordant, z ≈ 3) — the contract #2 failure — and still crowns the repeated loss | **VETOED** |
| **P5 / P20** fixed path counts | P5 moves only `nc` (the true tie — no measured survival loss); P20 is T_crn's move set, losses included. Both are vetoed as not CRN-keyed (contract #2's wording) and not pre-registered | **VETOED** |

**The decisive asymmetry:** T0's error on `nc` is *symmetric noise around a true tie*. Every loosening
that moves `borderline` / `budget` (T_crn, gap-closed T_crn, P20) carries a *systematic bias* toward the
candidate with more dollars and less survival; the one that does not (P5, which moves only `nc`) is not
CRN-keyed and not pre-registered, so it cannot satisfy contract #2 either. Under R21's absolute
floor and the cardinal rule, crowning a repeated survival loss is the sin; missing ~$10k on a true tie is
the named, lesser defect. ⚑ **Re-grounded 2026-10-12** (council `wf_cfa961da-13c`, 8/10 — wording only,
T0 is NOT reopened; flagged with the D1 amendment, RATIFIED by Briggsy 2026-10-12): "R21's absolute floor"
now reads **R21's survival-first order** — on the retired route Tier 1 is full-plan survival, the
hero's own quantity, and it is never traded for the goal. Every arm here was measured on that full key,
so the ruling's evidence is unchanged; reopening T0 still needs the fresh A′/B′ pre-registration below.
The Honesty Hawk's veto covers every loosening (T_crn, gap-closed T_crn and P20 for the repeated loss; P5
for its unregistered, non-CRN shape) and does not touch T0.

## The known cost — the winner's curse

At tolerance 0 the crown is a max over ~60–100 noisy A-side survival counts. It can therefore hold LOWER
true survival than a rival, with no disclosure — the `nc` crown is the measured case. Two consequences
are law:

1. **Never claim T0 "never overstates survival."** It can.
2. **No copy may call or imply the crown is safer, just as safe, or survival-equivalent, or that it won
   on survival.** This is the universal `survival-claim` gate (`src/ui/copyGuard.ts` `SURVIVAL_CLAIMS`,
   pinned by `src/ui/__tests__/copyGuard.test.ts`, mutation-proven). It is universal rather than keyed to
   seed A, because seed A decides the crown but seed B is what the reader sees (insight 099). The
   displayed-count readouts ("about 7 of 10 either way") stay legal — they quote the B display.

⚑ **ACCEPTED by Briggsy 2026-10-12** (`b29a550d`; the 2026-10-06 council's yours-to-close, closed on the
pilot's rec): the ~$10k `nc` true-tie cost is accepted — T0 stands, contained by the `survival-claim` gate.

## What would reopen this

A loosening may be reconsidered only after a pre-registration on a **fresh A′ / B′ seed pair** (the
2026-10-06 pair is spent), covering all of:

- **(a) The essentials floor, measured first.** Every arm so far keyed joint full-spend `survivalFraction`,
  not R21's essentials floor. Whether a ~0.1 pp full-spend gap touches the floor at all is unmeasured — it
  can reframe the whole Tier-1 quantity, in either direction.
  ⚑ **MEASURED 2026-10-08** (`wf_327cd074-d06`; the record is the register's CLOSED entry *The tie-tolerance
  ruling's known cost…*). On the 13 solvable seeds without a budget, the engine's essentials floor IS the
  full-spend track (no floor pass runs without a budget — `simulate.ts:916`), so `borderline`'s repeated
  ~0.1 pp loss is an essentials-floor loss and `nc`'s 4-path edge is a floor tie. On `budget`, the only
  itemized solvable household, no full-spend discordant path between bf:0 and the P20 / T_crn members fails
  the engine floor (0 of 52 on seed A; 0 of 1,522 across 28 seed sets) and the order reverses on it, though a
  plan-as-executed essentials reading keeps bf:0 first. The dissent's first conjunct therefore holds on
  `budget` alone and fails by construction elsewhere: **this ruling stands and the gate stays closed.** The
  measurement exposed a separate question — on an itemized household D1 / R21's Tier-1 clause / contract #4
  name the floor while the shipped Tier 1 and the headline read full spend — filed as its own register entry.
  ⚑ **RULED 2026-10-12** (council `wf_cfa961da-13c`, 8/10; that entry is CLOSED): KEEP the full key —
  on the retired route Tier 1 is full-plan survival, and the essentials floor is reported, never ranked.
  So "R21's essentials floor" above is now the reported reading, not R21's quantity, and this gate's
  premise ("not R21's essentials floor") is superseded; the D1 / R21 amendment is ⚑ RATIFIED by
  Briggsy 2026-10-12. With someone still working the rule is a quarter of a point (Briggsy, 2026-12-18).
- **(b) A membership rule** where every admitted member passes the integer pairwise CRN test against the
  max-survival candidate, with **no level gap closure**, and a multiplicity-adjusted z.
- **(c) A per-household crown seed-stability gate**, not only a zero-hazard count (the knife-edge `budget`
  admission moved on half the seeds measured).
- **(d) Any trade disclosure keyed on the displayed seed-B tenths** and bound to the headline, never on A.
- **(e) Measurement through the shipped `selectCore`**, plus the 4,000-path fallback tier.
- **(f) Any build** as a union input with a precomputed membership set, integer arithmetic and a
  structured fingerprint (`SOLVER_CODE_VERSION` bump); the oracle cases' zero-volatility worlds keep their
  exact 0.

## Never

- Reuse the goal-difference `selectionTieTolerance` (`heldOutSeed.ts`) as the survival tolerance — it
  feeds the Tier-2 shrinkage only.
- Use a level-keyed or B-display band for survival equivalence (contract #2's ε split).
- Fit an X / Y gap cap or an equivalence margin to the 2026-10-06 numbers — post-hoc.
- Describe the `borderline` / `budget` moves as "survival-equivalent".

## The dissent (preserved)

The red team (attack 6) and the craftsman's opening held that T0 is not neutral: it applies a
zero-tolerance veto on full-spend survival — which may not be R21's quantity — so one noisy 4-path edge
outranks ~$10k of the household's goal, and the hero shows a confident $3,700 instead of $13,000.
**What flips it:** the essentials-floor measurement shows ~0.1 pp full-spend gaps never touch the floor,
AND a pre-registered rule meeting (b)–(f) on a fresh pair admits `nc`-type true ties but never a repeated
survival loss.
