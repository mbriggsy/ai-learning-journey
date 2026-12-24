# Gap 9: the council's second ruling on the rails (2026-12-11)

> The chair's ruling, whole and unedited below the line, from council `wf_0d0cd43e-d31` (15 agents, full: the clerk, the
> six core openers with a rebuttal round, the red team, the chair; no abstentions; 7 of 10, council-decided, executed).
> It answers the five questions U4's measurement raised (`docs/decisions/spending-rule-measure.md` §7 to §13) under the
> plan's stop conditions 6 and 3 (`docs/plans/features/reacting-spending-build-spec.md`, Open Questions). This file is
> the builder's source for the change and for what the next measurement must show: every stand line and every reopen
> condition is here in the chair's own words. The line numbers it cites are the code's at `a8cf41c81`, but for one:
> fact 4's line under "Also ruled" is a path-and-line citation the doc gate keeps live, so it points at the line as built
> (the ruling was built on 2026-12-11, b9-78; the chair wrote 606).
>
> **One reading the build added (the pilot's, b9-78; the plan's R5n carries it).** Q1 tests the gate once, at the
> multiplier before the rails and the skip. With a cut and a skip due in one year, either alone can cover the landing
> year, and the one test then takes both, so one buys $0: the very count stand line 1 calls a build defect. As built,
> each is tested with the other in place (the smaller alone if that is enough, else the larger alone, else both), and a
> skip after a raise is tested at the raised multiplier. Stand line 1's "multiplier without the cut" is therefore the
> landing multiplier with that one event taken out and everything else as it happened.

---

## The ruling: Gap 9 rails, reopened under stop conditions 6 and 3: the chair's ruling (2026-12-11)

Seats: honesty-hawk, architect, minimalist, craftsman, advocate, fiduciary-advisor. Red team ran. No seat abstained.
The Honesty Hawk vetoed Q1(c) and a pooled-only Q4 (the architect and the advocate joined the veto on (b) and (c)).
This ruling ships neither. Confidence: 7/10, medium. Tier: council-decided (engine semantics, reversible, no caller a
household can reach). Hard stop: none. Action: build, then re-run `scripts/measure-spending-rule.ts --u4`.

Code read for this ruling: `src/engine/spendingRule.ts` (ruleDelta 133-137, settleRuleYear 230-283, guardrailsRails
287-323, rulePassNet 574-613, rulePassSettle 640-665). Spec rows R5f, R5g, R5n and R5p read at
`docs/plans/features/reacting-spending-build-spec.md:66-76`, and the 12-10 row at `docs/council-log.md:30`.

## Dependencies

- Q2 depends on Q1.
- Q5's R5m confirm depends on Q1.
- Q3's population is the run-outs under the rule as rebuilt by Q1, so Q3 depends on Q1, and on Q5's R5g, whose age ends
  the cuts.
- Q4's excess on surplus and healthss rides Q1's mechanism. Its excess on borderline and budget does not: that comes
  from KTD4's ratio when m ≠ 1, and Q4 pre-registers the remedy for it.
- The carry (Q5) and R5i (Q5) stand on their own.

## Q1: a cut that cannot lower the draw

**Answer: (a), in this form. A cut or a skip fires only where both the watched year and the landing year draw from
savings for living spending, on the rule's own pass. Raises stay live. (b) and (c) are rejected.**

The change, in plain arithmetic:

- Define `covered(T, m) := T.netUnclamped + ruleDelta(m, T) <= 0` for a year's terms T.
- In `settleRuleYear` (Guardrails branch), let m be `state.m` after step 1's held reset (line 252), before the rails
  and before the skip.
- Let `gate = covered(y.terms, m) || (y.nextTerms !== undefined && covered(y.nextTerms, m))`.
  - `y.nextTerms` is a new readonly field on RuleSettleYear. `rulePassSettle` fills it from `pass.terms[t + 1]`.
  - In the horizon's last year there is no t+1, so only the watched year is tested (nothing lands anyway).
- If gate is true:
  - The cut does not fire. In `guardrailsRails`, where `age < cutBeforeAge && rate > upper` holds, return a new counted
    flag (`cutWithheld`) in place of the cut.
  - The skip does not multiply m. At line 274 add `&& !gate`, and when a skip was due, set a counted flag
    (`skipWithheld`). This also holds in the first-death year, where only the skip can act.
  - The raise test runs as built. (Raise and cut cannot both be due: upper = 1.2c, lower ≤ 0.8c.)
  - Smid steps as built.
- Add `y.terms.netUnclamped`, `living` and `cuttable`, and the same three on `y.nextTerms`, to the settle's non-finite
  throw (lines 232-241). As built, `NaN <= 0` would decide a cut in silence (insight 010).
- Floor and Ceiling is untouched.
- A plan with no rule runs none of this. Engine identity: predicts none.

Why both years:
- A watched year that is covered blocks the cut. So a death or a claim in t+1 can never unlock a cut (red team attack 1).
- A landing year that is covered blocks the cut. So a cut that buys nothing is never landed at a claim year. Under the
  watched-year-only form, a cut fired just before a claim lands in the claim year and buys nothing. By derivation, it
  then holds m below 1 through every covered year, until savings run about 25% ahead of the steady path (a raise needs
  rate/centre ≈ Smid/S < 0.8 there). That is far more than "one wasted cut".
- Plan events, and a death, can then only hold a cut back, never fire one. R5p's binding sentence holds.

Why raises stay live: under "no rails" in covered years, a household whose spending falls under its income (after a real
cut, after skips, or after a late claim) could never be raised, while its surplus is thrown away as income not kept
(red team attack 2; the seats conceded it).

Hand-worked example. The draw on top of this is premiums and tax in every case.
- Watched year t: living L = $480,000, cuttable X = $360,000, no loans, income $450,000.
  - netUnclamped = +$30,000. At m = 1, ruleDelta = max(0 − 360,000, 0) = 0, so the sum is +30,000 > 0 (not covered).
- Landing year t+1, case A (a claim starts, income $520,000):
  - netUnclamped = −$40,000, and −40,000 + 0 ≤ 0, so covered. No cut and no skip.
  - As built, the cut to m = 0.9 gives ruleDelta = max(−360,000, −48,000) = −48,000.
  - The living draw is then max(0, −88,000) = 0, the same as the max(0, −40,000) = 0 it would have been without the cut.
  - The cut moves $0, and income not kept rises from $40,000 to $88,000.
- Case B (no claim, income $450,000):
  - The sum is +30,000 > 0, so the rails run as built.
  - The cut lands at max(0, 30,000 − 48,000) = 0, lowering the living draw by $30,000.
- Case C (watched year income $500,000):
  - The sum is −20,000 ≤ 0, so no cut and no skip, whatever t+1 holds.

Stands if the re-run (all 20 seeds, skip on and off, 2,000 futures) shows every one of these:
1. Zero landed cuts and zero landed skips in a covered landing year, and zero fired from a covered watched year.
   - The script computes this count from the landing year's terms and the multiplier without the cut, never from the
     new flags.
   - This is the verifier's strict test, moved into the committed `scripts/measure-spending-rule.ts`.
   - Any count here is a build defect to fix. It does not reopen the ruling.
2. Result (i): cuts with m ≤ 1 while savings sit at or above the steady-market savings, under 1 in 100 futures in every
   year on every seed.
3. The steady lane still fires nothing on any seed.
4. Futures stuck under the plan, under 1 in 100 in every year on every seed. A future counts when it is in a covered
   watched year with m < 1 and opening savings at or above the steady-market savings.
5. Covered-year raises, under 1 in 100 futures in every year on every seed. A raise counts when its landing year is still
   covered at the raised m, and m was already ≥ 1 before it (the mirror: spending above the plan, funded only by income
   not kept).
6. Guardrails' lasting count is at or above the plan as entered on every seed except dip and daterepeat.
7. Surpluswidestrelief's future 12 shows no cut and no skip in years 2 to 5, and a restart scale of exactly 1.

Reported, with no line on them:
- Each seed's 1-in-10 deepest year and its middle at 90.
- The 'of 10' counts.
- The lasting count against U4 as built. A fall on swr is the honest number, not a regression.
- The withheld cuts and skips, split by which half withheld them (watched, landing, both).
- Futures with three or more yearly cut-and-raise swaps.
- Floor and Ceiling's cuts in covered years.
- Datefixed's strict and loose counts.

Reopens if 2, 4, 5 or 6 fails on any seed under either skip setting. The remedies are pre-registered and measured
before they are built:
- For 4: in a covered watched year with m < 1 and opening savings at or above the steady-market savings, m returns to 1,
  never past it.
- For 5: a raise whose landing year stays covered stops at m = 1.

Rejected:
- (b) either forks R29's one watched rate (`sequencing.ts:96-116`, read by three screens) or moves those screens on
  every plan. The plant that was measured kept ordinary tax in. In a covered year (b)'s rate reads 0 and raises every
  year (the mirror ratchet).
- (c) reopens the 12-10 veto by name, and D7 says words do not cure a known wrong. The hawk's veto stands on it.

Dissent: the watched-year-only form (architect, minimalist, advocate, fiduciary). The report line on withheld cuts by
half is its test (see the dissent at the end).

## Q2: the first-death restart's scale

**Answer: no bound of its own now.** Q1 removes the measured feeder: cuts and skips in covered years before the death.

Worked future under Q1:
- Years 2 to 5 are covered (income $500k to $554k against $480k of living spending).
- So no cut and no skip fires, and m = 1 at the death.
- The two passes are identical, so ruleDollars = enteredDollars and A = 1. As built, A was 5,811 / 144,964 = 0.040.
- Year 9's first required withdrawal then moves both passes alike.
- This is derived from the code. Stand check 7 proves it.

No numeric floor, now or later:
- It would be an unsourced constant.
- By three seats' derivation, A = max(ratio, m) would let a death tilt the survivor toward raises: rate/centre at the
  death becomes (ratio/m) × Smid/S < Smid/S.

Stands if, on every seed, skip on and off:
- (i)'s cuts that follow a first-death restart, counted apart, stay under 1 in 100 futures in every year; and
- restarts scaling under one half stay at or under 4.4% of restarts (the other seeds' as-built ceiling; swr was 37.3%).

Reopens if either fails. The next council then picks between two arms, both measured first:
- **The deferred restart.** A death year whose rule-pass living net (netUnclamped + ruleDelta(m)) is ≤ 0 restarts
  nothing. The first later year with a net > 0 restarts on its own dollars, and the years between fire no cut.
- **No restart at the first death.** As already measured, it moved no 'of 10' count.

Dissent: the honesty-hawk's opening. Bound it now with A ≥ m, because a collapsed scale also blocks every later raise
(the one-way ratchet). Its test is the restart lines above.

## Q3: run-outs that took no cut first

**Answer: not yet shown either way.**
- The verifier showed that the ruled centre's rail was not crossed before 80 in 306 futures.
- That judges the rule by its own rail. It cannot refute a dissent whose claim is that the centred rail is the wrong rail.
- "The age setting doing what it says" is true of the age. Whether the centre defines a real drain away is the dissent's
  own question.

The rule does not change. Run the dissent's own pre-registered test (`council-log:13`: "barely move borderline's
run-out age where the letter's did"):

- **The letter arm**, a scratch plant like §10's flips:
  - at anchoring set `state.levelCentre = state.startingRate`;
  - skip the first-death branch;
  - no Q1 gate;
  - raises, the skip and R5g as built.
  - Run it on borderline, budget and retired, skip on and off.
- **The population**: the futures that run out with no cut first under the rule as rebuilt by Q1.
- **The dissent wins** if, on borderline or on budget, the letter arm's median run-out age over that population is at
  least 2 years later than the rebuilt rule's median over the same futures. A future that lasts counts at the horizon's
  last age.
  - Example: rebuilt median 92.0, letter median 94.5. The gap is 2.5 ≥ 2, so the dissent wins.
- Retired's base (19 run-outs) is reported only. Datesplit and date65 get re-read row by row as the 306 were.
- **A win goes back to council** as a named conflict with R5p, with both costs measured: the letter fires on plan events,
  and its raise to about 146% was vetoed on 12-10. It is never the letter by itself.

What the row must carry. These are facts for the later string unit, not the strings:
- Cuts and raises stop at the age the household set (80 by default), and the row names whose age it is.
- The skip goes on after that age.
- The rule reacts to the markets, not to the plan's own drawdown, and does not repair a plan that runs out on a steady
  market.
- Fact 3 counts run-outs before and after the cut's age on separate lines.
- "Took no cut" is never worded as "spending held at the plan": none of borderline's 201 or budget's 211 run-outs
  stayed at the plan.

Dissent: the honesty-hawk's opening, "the dissent's mechanism, confirmed". Its test is the letter arm.

## Q4: single kinds of plan-event year

**Answer: a single kind counts, cuts and raises apart.**
- U4 step 1 measured by kind and direction, and pooling 3.03× into 1.72× hides the event (insight 141).
- So result (ii) tripped as worded.
- It is judged again on the re-run, because Q1 changes the surplus and healthss baselines.

The measurement, for each seed, each kind (claim start, 65, first RMD, first death, survivor years) and each direction:
- The event rate per future-year, split by m at the year's start: = 1, < 1, > 1.
- Raises the level cap held back the year before (cap releases) are set apart and reported beside it.
- Each split is compared with the ordinary years' rate in the same m split.
- The two neighbouring years' rate is reported beside it.

Reopens if any kind with at least 50 landed events in its m ≠ 1 split reads over 2× the ordinary m ≠ 1 rate, on any
seed, under either skip setting.
- Example: first-RMD years at m < 1 with 4,000 future-years and 200 cuts give 5.0%. Ordinary m < 1 years with 100,000
  future-years and 2,000 cuts give 2.0%. That is 2.5×, so it reopens.
- A kind over 2× in the m = 1 split (with at least 50 events) is a defect to trace, not a ruling question. At m = 1, with
  no restart, the passes are identical and no plan event can move rate over centre.

The remedy is pre-registered and measured now as a scratch arm, the living-ratio test, so the next council has its
numbers:
- Let r = ruleLivingRatio(m, terms).
- A cut fires when r × Smid ÷ S ÷ A > 1 + cut trigger.
- A raise fires when r × Smid ÷ S ÷ A < 1 − raise trigger, and the rate passes the level test
  (rate < (1 − raise trigger) × starting rate).
- At the first death, A = r in that year (Smid is reset to S), so the year sits on its centre.

On a reopen, the council picks between that arm and the letter (the Q3 arm), both measured. Never a reset on a list of
plan events.

Amend R5p now (insight 164): "A planned step can hold back a raise, or release one the level cap held back. Its
neutrality is exact only while the rule has not moved spending (m = 1 and no restart scale), until Q4's re-measure
clears or its remedy is built."

Dissent: the minimalist's opening. Read the line taken together, as the council log worded it (1.72×), and do not
reopen. It wins if the m ≠ 1 split shows no kind over 2×.

## Q5: the four readings

- **R5m, every year again: CONFIRM**, on Q1's gate. With the gate, every repeat cut lowers a real draw, so KTD4's "a cut
  brings the rate back" holds again, and RightCapital's chart steps twice in five years. It stands while Q1's lines 2, 4
  and 5 hold. Re-run the once-per-crossing flip as a report. Source column: "the council, 2026-12-11, on the Q1 gate".
- **The multiplier carries through a death: CONFIRM.**
  - It is the rails council's own verdict text (`council-log:13`), and the Authority line puts that above the Source
    column.
  - Setting m back to 1 would be a death moving spending, which R5p forbids. Measured: budget goes from 9 to 8.
  - Correct R5f's Source column to "council (both), the carry included".
- **R5g: FLIP to the living person's age after the first death**, standing on the re-run.
  - age(t) = firstPersonAge + t while the first person lives. From the first death on, if the first person is the one
    who died, it is secondPersonAge + t.
  - One-person plans and second-person-first deaths are unchanged.
  - Example: client 70, spouse 49, the client dies in year 8. Year 12 reads 82 as built (no cut rail) and 61 flipped
    (the rails run).
  - It stands if, on healthgap and every couple seed, Q1's line 2 holds and every survivor-year single kind stays under
    2× (the Q4 line). Fact 4 and the depth are reported.
  - If the survivor years fail, the flip waits on the Q2/Q4 remedy and is re-measured with it. The fix goes in the
    centre, never in a dead person's clock. No household reaches the rule in between.
- **R5i's two figures: CONFIRM.** The trigger is a nominal zero in the frame the returns are drawn in. The size is the
  price index's rate, the engine's one meaning of fixed dollars (KTD5). Source column: council.

Dissent on R5g: the honesty-hawk wants it kept as built until the flip's survivor cuts are traced, since the flip took
healthgap's cut futures from 888 to 1,249, untraced. Its test is the stand line above.

## Also ruled (small, in the same change)

- Fact 4's window counts a cut that lands in the death year: `t >= d` in place of `t > d` at `spendingRule.ts:1286`.
  Such a cut, fired at d−1, shrinks A.
- The script counts each event by the year it was fired and by the year it lands.
- R5n's text becomes: "A year whose living spending income covers, on the rule's own pass, in the watched year or in the
  landing year, fires no cut and no skip. Its raise rail stays. The entered-dollars no-rails causes stay as built."
  Source: the council, 2026-12-11.
- Named and not ruled: B9 drops surplus retired income as "income not kept" (`simulate.ts:1177-1193`). That is the deeper
  reason a covered-year cut buys nothing. Fixing it would move every plan with surplus income. The pilot checks the
  register for it.
- Inherited caveat: every no-budget seed's hold is the script's 60%, not a household figure.

## The re-run, in one list

Arms, skip on and off, all 20 seeds:
1. The rebuilt rule (Q1 gate, R5g flipped, fact 4 at t ≥ d).
2. The same with R5g as built.
3. The letter arm (Q3).
4. The living-ratio arm (Q4).
5. The R5m once-per-crossing flip on the rebuilt rule (report only).

Counts: Q1's stand lines 1 to 7 and its reports, Q2's restart lines, Q3's run-out comparison, and Q4's m-split table.

## The strongest dissent, preserved

**The watched-year-only form** (architect; adopted after rebuttal by the minimalist, the advocate and the fiduciary, and
named by the red team as "the form that survives"):

> "terms[t+1] belongs to the future and carries next year's death and plan events. Reading them at t's settle would let
> a coming death block or allow a cut ... it keeps the settle a function of the year that ran." (architect)
> "A household decides on the year it just lived ... The cost is one wasted cut at a claim year, which we disclose."
> (fiduciary)

Why the chair did not take it:
- Both-years can only withhold a cut, never allow one, so attack 1 does not reach it.
- A death that makes the landing year covered withholds a cut that would have bought nothing.
- The "one wasted cut" holds m below 1 through every covered year after it (derivation above). Disclosing it is the D7
  staple.

What would flip it: the re-run shows the landing-year half withholding cuts in under 1 in 1,000 futures in every year on
every seed (so it buys nothing over the simpler form), or a landing-half withholding is shown to distort a restart scale.
Either way the field comes out, and the watched-year form ships.

**The 12-10 dissent** (the letter) lives on in Q3's arm. It wins on the run-out-age line, and a win returns to council.
