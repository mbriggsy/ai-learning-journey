# Gap 9: the council's third ruling on the rails (2026-12-11)

> From council `wf_34779c0b-22a` (15 agents, full: the clerk, the six core openers with a rebuttal round, the red team,
> the chair; no abstentions; 7 of 10, council-decided, executed). The Honesty Hawk's veto fired and the ruling honours
> it. It answers the five questions the second ruling's own stand lines sent back
> (`docs/decisions/spending-rule-rerun-reading.md`, "What goes to the next council"). This file is the builder's source
> for the change and for what the next measurement must show. Below the first line are the chair's verdict, the red
> team's attacks and each seat's final position, whole and unedited, because the chair's lines lean on them for their
> definitions. The line numbers they cite were the code's at `03967452b` and the record's
> (`docs/decisions/spending-rule-measure.md`) at `78ce9c66f`; a citation that names a file by its path is kept live by
> the doc gate, so it points at the same code where later builds moved it. Since the fourth ruling's final form was
> built (b9-83), a citation below into `settleRuleYear` (the centre, the two rails, the hold's write) names code that
> is gone or rewritten: read it at `ea9833ad9`.
>
> **What the ruling overrules in the evidence it was given.** The pilot's reading of the like-for-like Q4 count ("most
> of Q4's failure was the yardstick") does not stand. An open neighbour sits one year after a step that persists (a
> claim, Medicare at 65, required withdrawals), so it carries the same shifted test, and a ratio against it cancels the
> very breach it was meant to catch. No ratio clears a row. All 47 rows stay open until the step-removal count (H1)
> reads.

## The ruling in short, as the builder reads it

1. **Remedy 5 is built now, as planted.** At a raise, `raised = m × (1 + the raise)`. If the landing year is covered
   at `raised`, the new multiplier is `max(m, min(raised, 1))`: from under 1 it goes up to 1 at most, from 1 or over
   no raise happens, and it is never pulled down. Otherwise the raise is whole. A skip in the same year is tested at
   that multiplier. Engine identity: predicts none.
2. **Remedy 4 is re-registered in a new form and measured as one arm before it is built.** At the close of a
   Guardrails year that is not the first-death year: if the watched year is covered at the multiplier after the hold,
   that multiplier is under 1, and `S ≥ Smid × max(1, 1/A)`, then `m = max(m after the rails, 1)`. It never trims a
   raise. `steadySavings` joins the settle's finite-or-throw list. If its lines hold it is built with no further
   council. Its two departures from RightCapital are named where the rule is described: it makes up skips, and it
   restores past 80.
3. **The rule's shape stands.** RightCapital's letter (the named conflict with R5p, both costs recorded), arm 5 and
   any cap on raises are rejected. The row fact is corrected: after a first death with spending above the plan, the
   rule can cut on a steady market.
4. **R5g's flip stays provisional until H2 reads.** If H2 fails, the cushion-keeping restart is built: `Smid` is not
   reset at the first death, and `A_d = A_(d−1) × (R_d ÷ D_d) ÷ (R_(d−1) ÷ D_(d−1))`. It is built only if steady-market
   survivor cuts fall, survivor raises do not rise, Q2's two lines hold and no "of 10" count falls.
5. **Ratios are reported tables and clear no row.** H1 decides R5p, run first on `surplus`'s first required
   withdrawal (3.10 times) and `date65`'s claim start (2.04 times).
6. **The build's both-due reading is ratified** (a cut and a skip due in one year; a skip after a raise tested at the
   raised multiplier). A unit fixture is added for the branch where the cut is the smaller move (inflation of a ninth,
   11.11%, or more; the chair's "11.1%" is that figure rounded), which no seed has run. The plan's R5j row and its stop condition 6 are corrected.
7. **The stand lines**, on all 20 seeds, both skip settings, by the year fired:
   - Build checks, each 0 by construction and pinned by a unit test: line 1 as it stands; **B2**, the close never
     leaves `m < 1` in a year remedy 4's test names; **B3**, no raise leaves `m > 1` going into a covered landing year.
     A remedy's own firing year is never counted as a failure.
   - **H1**: cuts, and raises at `m ≥ 1` that are not level-cap releases, that a plan event's own dollars alone fire:
     take those dollars out of that year's `D` and `R` at the actual `S`, `Smid`, `m` and `A`, and test again. Under 1
     in 100 futures each year.
   - **H2**: cuts, raises and restores the death itself causes (the built restart against the cushion-keeping one).
     Each under 1 in 100 survivor futures each year.
   - **H3**: cuts in a steady-market replay after a restore. Under 1 in 100 restores, with `A ≠ 1` counted apart.
   - **H4**: skip on, lasting at or above the plan as entered on every seed except `dip` and `daterepeat`. Skip off,
     `offtracktypical` at or above 22.90%, `mortgage` at or above 43.15%, every other seed at or above as entered.
   - **H5**: no "of 10" count falls.
   - Every line is read inside each combination: a cut and a skip, a raise and a skip, a restore and a raise, a
     restore with a cut or a skip (which must read 0), a restart above 1 and below 1, and a restore at `A ≠ 1`.

**The dissent, kept** (five seats in rebuttal): bar remedy 4 outright while any restart scale other than 1 is in
force. It wins if the remedy 4 arm fails H3 or H2 on restores after a restart that the `S ≥ Smid × max(1, 1/A)` test
still allows, if the untraced 2.80 times row (`healthss`, skip off, survivor-year cuts at m < 1 under the old remedy 4)
traces to such restores, or if restores after a restart read as death-caused in more than 1 in 100 survivor futures.
The letter's dissent wins only if Briggsy rules that RightCapital's letter outranks R5p, or a letter variant without
claim-start raises keeps `borderline`'s run-out protection without `retired` falling from 9 of 10 to 6.

**For Briggsy's after-the-fact read, not blocking:** R5p is kept over RightCapital's letter though the second ruling's
dissent line was met, and remedy 4, if built, departs from RightCapital in two named ways.

## The readings the pilot settled where the chair's words leave a choice (b9-79)

Each is the pilot's, written before any of it was built or measured, and each is the next verifier's to attack.

- **Remedy 5's flags and readings** are the planted arm's (`docs/decisions/spending-rule-measure.md`, "The readings, as
  the pilot settled them", R5-a to R5-f): "stays covered" is tested at the full raised multiplier; a raise that moved
  the multiplier keeps its raise flag; one held back whole carries no flag.
- **B3** is read at the multiplier after the raise and before any skip, as line 5 was. A skip that then lowers the
  landing year's draw to nothing is line 1's business, not B3's.
- **Remedy 4's `Smid`** is the steady-market savings the year opened with, and `A` is the centre's scale in force in
  that year (1 for a calculated starting rate that no restart has scaled; the typed rate over the own rate for a typed
  one; the restart's scale after a first death). "Covered" and "under 1" are read at the multiplier after the hold, as
  the gate's watched half reads them. "m after the rails" is the multiplier after any raise this year, remedy 5
  applied; in such a year the gate has already held back any cut or skip.
- **The cushion-keeping restart** changes two things only: `Smid` is not set to the year's savings, and `A` moves by
  the death year's change in the rule's dollars over the entered dollars. Where any of the four dollar figures is 0 or
  less the factor is 1. The starting rate is set as built, the year fires no cut and no raise as built, and the
  multiplier carries as built.
- **H2's count** is by future and year: an event that fires in a survivor year under the restart as built and does not
  fire in that same future and year under the cushion-keeping restart, over the futures in a survivor year that year.
  The two arms' counts per year are printed beside it, since the arms part after their first differing event.
- **H1's "a plan event's own dollars"** are named by the measuring script from the engine's own year figures (the
  claim's benefit, the premium's change at 65, the required withdrawal's own tax and forced dollars, each in the year
  tested, from the event's year on), never by a year-over-year difference, which would count the market's part too
  (insight 214). The script's method is written in the record before it is run, and an independent verifier attacks
  it.
- **H3's steady-market replay** is the future from the restore on with every later return the steady one, under the
  rule as measured, counting a cut in any later year before the next restore.

---

## The chair's verdict (whole)

Seats: honesty-hawk, architect, minimalist, craftsman, advocate, fiduciary-advisor. Red team ran. No seat abstained. Confidence: 7/10, medium. Tier: council-decided. Hard stop: none (Engine-only work, presence-keyed, with no household caller. It is reversible, spends no money, publishes nothing and destroys no data.) Action: execute.

### Recommendation

(1) Build remedy 5 now, as planted. If the landing year is covered at the full raised m, the new m = max(m, min(raised, 1)), and the skip is tested at that m. Commit line: engine identity: predicts none. Re-register remedy 4 and measure it as one arm; if its lines hold, build it with no further council. The rule: at the close of a Guardrails year that is not the first-death year, if the watched year is covered at the held m, the held m < 1, and S >= Smid x max(1, 1/A), then m = max(m after the rails, 1). Add steadySavings to the finite-or-throw list. Line 4 becomes build check B2 (that close never leaves m < 1). Line 5 becomes B3 (no raise leaves m > 1 going into a covered landing year). Both read 0 by construction, and a remedy's own firing year is never counted as a failure. Name remedy 4's two departures from RightCapital: it makes up skips, and it restores past 80.

(2) The rule's shape stands. Reject the letter (the named R5p conflict, with both costs recorded), arm 5 and any cap. Withdraw the AxD centre. Correct the row: after a first death with spending above the plan, the rule can cut on a steady market. R5g's flip stays provisional until H2 reads. If H2 fails, build the cushion-keeping restart: Smid is not reset, and A_d = A_(d-1) x (R_d/D_d)/(R_(d-1)/D_(d-1)). Build it only if steady-market survivor cuts fall, survivor raises do not rise, Q2 holds and no of-10 count falls.

(3) Ratios become reported tables and clear no row. All 47 rows stay open, with R5p's caveat and no household caller, until H1 reads. Run H1 first on surplus first-RMD (3.10x) and date65 claim start (2.04x).

(4) Ratify. Add a unit fixture for the cut-is-smaller branch (inflation >= 11.1%), which has never run. Fix R5j and stop condition 6.

(5) All 20 seeds, both skip settings, by year fired. Build checks: line 1, B2, B3. Harm lines:
- H1: cuts, and raises at m >= 1 that are not level-cap releases, that a plan event's own dollars alone fire. Take those dollars out of that year's D and R at the actual S, Smid, m and A, and test again. Under 1 in 100 futures each year.
- H2: cuts, raises and restores the death itself causes (the built restart against the cushion-keeping one). Each under 1 in 100 survivor futures each year.
- H3: cuts in a steady-market replay after a restore. Under 1 in 100 restores, with A != 1 counted apart.
- H4: skip on, lasting >= the plan as entered on every seed except dip and daterepeat. Skip off, offtracktypical >= 22.90%, mortgage >= 43.15%, every other seed >= entered.
- H5: no of-10 count falls.

Read every line inside each combination: cut+skip, raise+skip, restore+raise, restore with a cut or skip (must read 0), a restart above 1 and below 1, and a restore at A != 1.

### Rationale

The veto is honoured. The red team's top hit held, and all six seats conceded it. An open neighbour sits one year after a step that persists, so the like-for-like ratio cancels the very R5p breach it is meant to catch. I checked the table at measure.md:6585 and :6613. Datefixed's first-RMD cuts read 0.94x against neighbours that cut in 71.17% of open years, while open ordinary years cut in 30.51%. On surplus the neighbours cut 6.28% against 2.40%. Only a counterfactual that takes the event's dollars out (H1) tests R5p.

Remedy 5 is measured, trims nothing and moves no of-10 count. It also keeps the purpose of "raises stay live": a household under its plan can come back. Remedy 4 as planted fails on two counts:
- It trims earned raises in 208 healthss years, which breaks "raises stay live".
- Its test S >= Smid lets the rate land up to 1/A over centre after a restore that follows an A<1 restart (spendingRule.ts:440-446, 384). The untraced 2.80x row fits this.

The max form fixes the first. The test S >= Smid x max(1, 1/A) fixes the second for every A: the rate after a restore lands at or under centre, and savings stay ahead of the steady path.

Keying a bar on centreScale != 1 would block every fixed-starting-rate household, because that scale is set at the anchor (:313). That is why the form uses A directly rather than the majority's bar. The form is unmeasured, so it is measured as an arm before it is built. Where A = 1 and no raise fires the same year, it equals the measured plant.

The AxD centre would switch off the pull back toward the plan after a death, and no line watches that. The cushion-keeping restart keeps that pull and isolates what the death itself does.

Line 6 already failed on U4 as built. So it stays as a ratchet that can still fail, not a line that reads 0 by construction. Arm 5 still fails it (25.85% against 28.00%, by the clerk's arithmetic across two tables). A cap would be an unsourced constant. The letter raises in 98.32% of claim-start years and takes retired from 9 of 10 to 6 of 10.

No seat abstained, and the red team ran. Confidence is held down by three things: H1, H2 and the remedy 4 arm have never run, all 9 like-for-like causes are untraced, and the fiduciary's widow tax cliff is unmeasured.

### Confidence

Every seat changed its mind after the red team, and the rebuttal answered each of its hits. I checked the deciding table against measure.md:6585 and :6613, and the restart and anchor code at spendingRule.ts:353-362 and :424. Three things hold it below 8. H1 and H2 and the remedy 4 arm are new measurements no one has run, and the last two rulings each broke on a case they never ran (insight 164). All 9 like-for-like causes are untraced. The widow single-filing tax effect is unmeasured.

### Tier

Council-decided, execute: the remedies, the engine mechanics, the stand lines and the both-due ratification. Yours-to-close as a review after the fact, still executing because it is reversible and no household can reach it: keeping R5p over RightCapital's letter even though the Q3 dissent line was met, and remedy 4's two named departures from RightCapital (it makes up skips, and it restores past 80).

### The Honesty Hawk's veto

Fired. The false belief it names: That the like-for-like ratio clears 35 Q4 rows and shows R5p neutral at m != 1. In fact its one-year neighbours carry the event's persistent step, and no step-removal counterfactual was ever run. Also that every survivor cut reacts to the markets, when healthgap shows 104 (skip off 267) cuts on a steady market. Honoured: no ratio clears a row, H1 and H2 decide, the row fact is corrected, and the remedy lines that read 0 by construction are labelled build checks.

The Hawk's opening veto, in its own words: Two false beliefs. (a) That the harms lines 4 and 5 and Q4 guard are measured and cleared. In fact the reworded line 4 and line 5 read 0 by construction (measure.md:5289, 5742), and the like-for-like clearance of 35 rows is one script's count, with no row traced and no independent check. (b) That every Guardrails cut is a reaction to the markets. In fact, after a first death with spending above the plan, the rule cuts on a steady market (healthgap 104, skip off 267). The honest alternative: by-construction counts become build checks that sit beside harm lines able to fail; like for like replaces the worded line only after an independent replay; and the row carries the steady-market survivor cut as a fact.

### Dissent

- **Position:** Remedy 4 should be barred outright while any restart from a death is in force: 'no restore while a restart scale other than 1 is in force'. The survivors it leaves under the plan are counted and named. It is the simplest guard against the post-restart sawtooth, and the healthss 2.80x survivor row is still untraced.
- **Who:** Five seats in rebuttal (minimalist, craftsman, advocate, fiduciary-advisor, architect as a variant keyed on a restart flag). Separately, the second ruling's Q3 dissent (RightCapital's letter), whose line was met but which no seat here argued for.
- **What would flip it:** Any one of these: the remedy 4 arm fails H3 or H2 on restores after a restart that the S >= Smid x max(1, 1/A) test still allows; the 2.80x row traces to such restores; or restores after a restart read as death-caused moves above 1 in 100 survivor futures. For the letter: Briggsy rules that RightCapital's letter outranks R5p, or a letter variant without claim-start raises keeps borderline's run-out protection without retired falling from 9 of 10 to 6 of 10.

## The red team's attacks (whole)

1. **Target:** Answer (3): the like-for-like yardstick replaces the worded Q4 line (all six elders; only the 9 rows still over get traced)
   - **How it fails:** The open neighbour is one year away, and every Q4 kind (a claim, Medicare at 65, required withdrawals) is a step that persists. So the year after the event carries the same shifted cut test (the architect's own factor 1+((m-1)L+tax)/D). A ratio against those neighbours cancels a lasting R5p breach and clears it calmly. Only a sufficiency counterfactual (take out the planned step, count again) tests R5p.
   - **Severity:** high
   - **Evidence:** measure.md:6543, 'a neighbour is one year away'. datefixed first-RMD cuts at m<1 read 0.94x their neighbours, yet those neighbours cut in 71.17% of open years against 30.51% for open ordinary years (2.19x, line 6613). surplus: 6.28% against 2.40% (6585). Open ordinary years still fail 19 of 44 rows, neighbours 9 (6537), so about 10 rows clear only because of the neighbour step.
2. **Target:** The pre-registered restart-centre arm, where Smid steps on A x D after the death (architect, craftsman, fiduciary)
   - **How it fails:** It removes post-death steady-market drift in both directions. A survivor at A=2.8 is never reined in, and a survivor cut below the plan (A<1) never drifts back up. That is line 4's stuck harm again, in uncovered years, which line 4 never counts. Before the death the same future drifts both ways, so the death switches off the rule's mean reversion. That is a death moving spending in the optimistic direction, and the arm's acceptance lines (R5g', Q2, of-10) count only cuts.
   - **Severity:** high
   - **Evidence:** spendingRule.ts:507 (Smid steps on enteredDollars) and :424 (centre = A*D/Smid); the dossier's derivation (iii): a raised future already drifts toward the cut before any death. council-reopen.md:147-148 refused A=max(ratio,m) because a death would tilt the survivor. :75-77 kept raises live so a household under its plan can come back. ruleDelta is (m-1)L, which adds and does not scale with D, so 'exact in scaled units' fails after any later plan event.
3. **Target:** Remedy 4 built with a guard for the first-death YEAR only (minimalist, advocate, fiduciary, craftsman's 4c), and called costless
   - **How it fails:** After a restart with A<1, a restore in ANY later covered year lifts rate over centre to Smid/(A*S), at most 1/A because the remedy itself needs S>=Smid. At A=0.5 that is 2, so a cut fires once the household leaves coverage, then the next covered year restores again: a sawtooth. Harm lines counted as a share of ALL futures (architect L4b, fiduciary S2) dilute a hazard that fires about 52 times on a seed.
   - **Severity:** medium
   - **Evidence:** The plant has no restart term (measure.md:5303). Restarts scaling under one half reach 3.53% on date65 (rerun-reading:103-104), and remedy 4 fires there 52 times (measure:5320). Remedy 4's own run adds a NEW survivor-year cut row at m<1: healthss skip off, 2.80x on 154 events (measure:5322; rerun:209-210). It is untraced, and it is not explained by the death-year case alone.
4. **Target:** Retiring line 6 in favour of 'every lost future raised first' (hawk S5, advocate H1, architect L6, fiduciary S3 skip-off arm)
   - **How it fails:** These lines pass by construction. With m<=1 in every year the rule never spends more than the plan, so they read 100% or 0 unless there is a defect. They are build checks dressed as harm lines, the exact pattern insight 164 forbids. With line 6 gone, nothing bounds the rule's lasting shortfall against the plan as entered on 18 seeds. Meanwhile remedy 4 adds spending past 80, with no landing-year test and no cut rail after 80, which is the after-80 drain that line 6 caught.
   - **Severity:** medium
   - **Evidence:** The architect concedes that with m<=1 'a run-out there is a defect, not a cost'. The verifier found all 188 and 255 lost futures raised first (rerun-reading:92-95). The remedy 4 plant tests only the watched year (measure:5303), while remedy 5 tests the landing year (5304). Insight 164:137-142. Only the craftsman's 'these two must not widen' and the fiduciary's S2 keep any bound.
5. **Target:** The survivor yardstick (matched fresh-start years), and the minimalist's 'no centre change; survivor years do not fail so far as measured'
   - **How it fails:** A fresh start is m=1 with identical passes, so S and Smid drain the same dollars and a steady market cannot drift. A survivor at A>1 drifts by construction, because S drains A*D while Smid drains D. That is an unlike state (insight 141, TODO:707), and the 2x line passes while the restart's own drift makes a large share of the cuts. The minimalist's claim is also false: no skip-on figure exists, and the like-for-like table's survivor rows fail.
   - **Severity:** medium
   - **Evidence:** The matched figure is skip off only, 1.58x, which passes 2x. Yet restart drift alone explains 267 of the 1,321 skip-off survivor cuts and is needed for 548 (rerun-reading:166-176). Against open ordinary years, 11 survivor rows read over 2x, healthgap 7.12x and offtracktypical 8.65x (measure:6537, 6558, 6573). Binding: if the survivor years fail, the flip waits (council-reopen:253-256).
6. **Target:** Ratifying the both-due order, smaller move first (all six; the oracle calls it close to settled)
   - **How it fails:** cutIsSmaller compares multiplier factors (0.9 against 1/(1+price rate)), so the cut counts as the smaller move only when that year's inflation is above about 11.1%. That branch never ran on any of the 20 seeds, so the ratification covers a path no measurement exercised. Line 1's '$0' is judged on the landing year alone, though both moves persist, and a withheld skip is never tested again. Low: in substance the ratification otherwise holds.
   - **Severity:** low
   - **Evidence:** spendingRule.ts:477-485. 'In every cut-and-skip-due year on every seed the smaller move was the skip' (measure:2882-2905). The record itself: what the landing half changed 'is the multiplier's later path, not year 7's draw' (rerun-reading:189-191). Insight 164: run every acceptance line over every combination.

**The most dangerous calm-but-wrong risk:** The riskiest point is that all six elders switch to the like-for-like yardstick. Its neighbour is one year away, and every plan-event kind is a step that persists (a claim, Medicare, required withdrawals), so the year after carries the same shifted cut test. The ratio then cancels exactly the lasting R5p breach it was meant to catch. datefixed's first-withdrawal cuts read 0.94x against neighbours that cut in 71% of open years, against 31% elsewhere. Adopted, 35 rows read as cleared and R5p's neutrality at m!=1 is called measured, though no counterfactual (take out the planned step, count the cuts again) was ever run.

**Could it break the consensus:** yes. I could not break these parts: rejecting the letter, arm 5 and a raise cap, building remedy 5 (it keeps the return-to-plan purpose that 'raises stay live' was written for, council-reopen:75-77), or ratifying the both-due reading in substance. Two other parts do break. The unanimous yardstick switch rests on an untested assumption that the neighbours are clean, and the record's own numbers count against it (the neighbours cut at 2.3 to 2.6 times the open ordinary rate). Two building blocks also have holes: the restart-centre arm switches off post-death mean reversion and has no line that can see it, and remedy 4's death-year-only guard misses later restores after an A<1 restart, where the measured run already shows a new 2.80x survivor cut row.

## Each seat after the red team (whole)

### honesty-hawk (confidence 7; changed its mind: yes)

- **Concedes:** The red team is right, and I was wrong to call like for like the right yardstick. The neighbours carry the persistent step. On datefixed, first-withdrawal cuts at m<1 read 0.94x their neighbours, yet those neighbours cut in 71.17% of open years against 30.51% for open ordinary years (measure.md:6613). So the ratio cancels a lasting R5p breach. My S5 ("lost futures raised first") reads 100% by construction, which makes it a build check and not a harm line (insight 164). Matched fresh starts sit at A=1 and cannot see restart drift, so my S4 compared unlike years. And the both-due "cut is smaller" branch (inflation above about 11.1%) never ran on any seed.
- **Holds:** The VETO stands, and it is sharper. If 35 rows clear on neighbours that carry the step, the user will believe a claim, Medicare or a first required withdrawal cannot fire a cut. No counterfactual was ever run (measure.md:6524). Remedy 4 in my centre form (the max taken after the raise, with S >= Smid/A) restores at a rate at or under centre at any A. That stops the post-restart sawtooth, which a guard on the death year alone misses (the new 2.80x row). It leaves some survivors under the plan, an error on the conservative side, and they get counted. After any restart with A≠1, drift runs both ways, so steady-market raises are counted beside the cuts. The AxD centre errs optimistic. The row's "reacts to the markets" (reopen.md:191) is false.
- **Its recommendation after the debate:** (1) Build remedy 5. Build remedy 4 as m := max(m,1) after the raise, with the savings test S >= Smid/A, so the post-restore rate sits at or under centre at any A. Measure it first. Line 4 becomes a build check, plus a harm line: cuts in the year after a restore stay under 1 in 100 of the restored futures, with restart-scale restores counted apart. (2) The rule stands. Reject the letter, arm 5, a cap and the AxD centre. Line 6: no seed's measured shortfall against the plan as entered may widen. (3) VETO: no row clears on neighbours. Keep the open-years filter and judge R5p by a step-removal counterfactual: cuts that fire with the planned step and not without it, in the event year and after, stay under 1 in 100 futures per year. All 47 rows stay open until it reads. Survivors: count steady-market cuts and raises after a restart, plus the cushion-keeping counterfactual, and the row states them. (4) Ratify, and unit-test the cut-smaller branch. (5) Label every line build or harm.

### architect (confidence 0.74; changed its mind: yes)

- **Concedes:** The red team is right on four points. (1) The like-for-like neighbour sits one year from a step that persists. datefixed's first-RMD neighbours cut in 71.17% of open years against 30.51% of ordinary ones (measure.md:6613), so the ratio can cancel a lasting R5p breach. It describes; it never clears. (2) I withdraw my A×D steady-path arm. Before the death, S drains R while Smid drains D, the same gap the build keeps. Locking in A×D would let a death bank the raises and switch off mean reversion. (3) My L6 reads 0 unless something is broken, so it is a build check. (4) Remedy 4's own run already added an untraced 2.80x survivor-cut row at m<1 (rerun-reading:209), so the restart hazard is live.
- **Holds:** Build remedy 5 now. It is measured, trims nothing and reads only figures already checked. The rule is unreachable, so each commit carries "engine identity: predicts none". Remedy 4's guard must key on a flag set in the restart branch, never on centreScale ≠ 1. A fixed starting rate sets centreScale at the anchor (spendingRule.ts:353), so that test would block every such household's restore from year one. steadySavings joins the finite-or-throw list (278-289): a NaN today silently reads as 'no-steady-savings' (382). The both-due reading stands in substance, but its cut-first branch (cutFactor ≥ skipFactor, so inflation of 11.1% or more, line 344) never ran on any seed. A unit test must plant that branch. No cap, no letter, no arm 5.
- **Its recommendation after the debate:** (1) Build remedy 5 now. Remedy 4 waits for one run: the plant, plus a variant that blocks a restore once the restart flag is set, with the 2.80x row traced. Build whichever clears. Lines 4 and 5 become build checks. Harm line: cuts a steady market alone fires after a restore, before the next restore, stay under 1 in 100 restores. (2) The rule's shape stays. Add a bound that can fail. Skip on: lasting at or above as entered on every seed except dip and daterepeat. Skip off: offtracktypical and mortgage never widen, and no new seed falls short. L6 becomes a build check. (3) R5p is tested by a counterfactual, not a ratio. In every year from a plan event on, take the planned step out of D and R at the actual S and Smid. Cuts at m≤1 that the step alone fires stay under 1 in 100 futures each year. Survivors: run a restart that keeps the cushion. Death-caused cuts and death-caused raises each stay under 1 in 100. (4) Ratify, with the branch unit-tested. The row states the steady-market survivor cuts.

### minimalist (confidence 0.74; changed its mind: yes)

- **Concedes:** The red team is right on four counts, and I checked the first in the table. The open neighbours carry the plan event's lasting step. datefixed's first-withdrawal cuts read 0.94x, but their neighbours cut in 71.17% of open years against 30.51% for open ordinary years (measure:6613). healthgap's turning-65 neighbours cut at 6.29% against 1.01% (6570). So no ratio can clear R5p; only a count with the planned step taken out can. Second, my claim that survivor years do not fail went too far: no skip-on figure exists, and a fresh start is a different state. Third, my first-death-year guard is too narrow: remedy 4 already added an untraced 2.80x survivor row (rerun-reading:209-210). Fourth, the plant's trim of earned raises breaks "raises stay live", and the max form is simpler.
- **Holds:** No new machinery in the rule. Reject arm 5, a raise cap, the letter, and the restart-centre arm (the red team showed that arm switches off mean reversion after a death, where no line looks). Line 6 is not retired. With the skip on, it holds as worded. With the skip off, it becomes a bound that can fail: no new seed below the plan as entered, and offtracktypical and mortgage no lower than 22.90% and 43.15%. Remedy 4 at m=1 spends no more than the plan as entered, so it adds no drain the headline misses. The bar on restores after a restart leaves some survivors under the plan; that count is reported, not hidden. No fourth council unless a sufficiency line fails on a traced cause.
- **Its recommendation after the debate:** (1) Remedy 5 as planted. Remedy 4 as m := max(m, 1): it never trims a raise, and it is barred while a restart scale other than 1 is in force. Lines 4 and 5 become build lines, each pinned by a unit test. (2) The rule's shape is unchanged. Correct the row fact: after a death with spending above the plan, the rule can cut on a steady market. (3) Both ratio yardsticks become reported tables, not gates. Q4 gate: with the planned step taken out of the rule's test from the event year on, the cuts (and the raises at m>=1) that the step alone fires stay under 1 in 100 futures in every year. Survivor gate: cuts that fire under the built restart but not under one that keeps the savings cushion, same bound; the flip waits on it. (4) Ratify; add a unit test for the cut-smaller branch, which never ran on any seed; fix R5j and stop condition 6. (5) Also: steady-market cuts after a restore stay under 1 in 100 restored futures, and line 6 holds as above. All 20 seeds, both skip settings.

### craftsman (confidence 0.7; changed its mind: yes)

- **Concedes:** The red team is right on three points. (a) A like-for-like neighbour sits one year away and carries the plan event's lasting step. On datefixed, first-required-withdrawal neighbours cut in 71.17% of years against 30.51% for open ordinary years (measure.md:6613), so the ratio can cancel an R5p breach. It becomes report-only. (b) My restart-centre arm turns off the survivor's pull back toward the plan, so a death would move spending in the optimistic direction. I withdraw it. The matched fresh-start yardstick is unlike for the same reason. (c) Remedy 4 after any restart with A<1 can open the next year near 1/A, in any later year, not only the death year (the untraced 2.80x row on healthss). I also take the Hawk's and the Advocate's max form: m := max(m,1), which never trims a raise the markets earned.
- **Holds:** Line 6 keeps a bound that can fail. With the skip on, lasting is at or above the plan on every seed but dip and daterepeat. With the skip off, offtracktypical and mortgage are named and must not get worse, and a shortfall on any other seed fails. Remedy 4 cannot cause a drain after 80: it lifts m only to 1, the plan as entered, which is line 6's own yardstick. Both remedies get built. Arm 5, the letter and a cap stay rejected on their measured costs. The both-due order is ratified on stand line 1's terms, because a $0 move is a defect. The cut-smaller branch has never run (it needs inflation above about 11.1%, spendingRule.ts:478). It gets one unit fixture, not a reopen.
- **Its recommendation after the debate:** (1) Build remedy 5 as measured. Build remedy 4 in max form, firing only while A=1. Pre-register one arm: a restore with A≠1 also sets A=1, so the centre returns to the plan with the spending. Measure it against a no-restore-while-A≠1 variant, and trace healthss's 2.80x row first. Line 4: 4a is a build check; 4b counts cuts in the year after a restore, per future that restored, under 1 in 100. (2) The rule stands; line 6 stays bounded as held. (3) Counterfactuals decide R5p and R5g; ratios are reported only. Replay with each plan event's step removed from the rule's watched figures from that year on. Replay with a restart that keeps the cushion (Smid kept, A rescaled by the death's own step). Cuts and raises that differ must stay under 1 in 100 futures per year, on every seed, both settings. (4) Ratify, plus the fixture. (5) Stand lines: these, line 1, 5a and the combination table.

### advocate (confidence 0.7; changed its mind: yes)

- **Concedes:** The red team is right on three points. (a) A like-for-like neighbour is one year after a step that persists, so it carries the same shifted test. Datefixed's first-withdrawal cuts read 0.94x against neighbours that cut in 71.17% of open years, while ordinary open years cut in 30.51% (measure.md:6613, checked). The ratio is only a screen. Only a take-out-the-step counterfactual tests R5p. (b) My remedy-4 guard covers the death year only. A restore under any restart scale other than 1 can sawtooth, and healthss's new 2.80x survivor row is untraced. (c) My H1 passes almost by construction, so line 6 needs a bound that can fail. Matched fresh starts cannot drift, so they are the wrong yardstick for survivors.
- **Holds:** I hold the max form of remedy 4. The plant took back raises the markets earned, and a household cannot trust a "back to your plan" fix that lowers its spending. I hold rejecting the letter, arm 5 and a cap. The survivor cut is the worst moment for trust, so it is settled by a measurement before the flip stands, not by a ratio. I also hold against building the A x D centre arm from this ruling. It would switch off the post-death rein-in in both directions, which is a death moving spending. My cushion-keeping counterfactual keeps the steady path running through the death. Measure it, counting both raises and cuts. Every move the rule makes still needs one plain sentence that is true.
- **Its recommendation after the debate:** (1) Build remedy 5. Build remedy 4 in max form, barred while any restart scale other than 1 is in force until the existing replay's split shows 0 next-year cuts there. Trace healthss's 2.80x row first. Lines 4 and 5 become build checks. (2) The rule's shape stands; reject the letter, arm 5 and a cap. Replace line 6 with a bound that can fail. Skip on: at or above the plan as entered on every seed except dip and daterepeat. Skip off: offtracktypical and mortgage may not widen, and no new seed falls short. (3) Like for like is a screen only. R5p's test: on every cut row, and on raises at m≥1, take out the planned step and count again. Cuts the plan event alone fires stay under 1 in 100 futures per year. Survivors: cuts a steady market alone fires after a death stay under 1 in 100 survivor futures, under both skip settings. The flip waits. (4) Ratify, and unit-test the cut-smaller branch no run reached. (5) Count every line on its own population, never on all futures.

### fiduciary-advisor (confidence 0.72; changed its mind: yes)

- **Concedes:** The red team is right on four points. (1) Like for like cannot see a step that persists. If the year after the event carries the same step, the ratio is 2x/(x+o), which stays under 2 by arithmetic (my derivation). datefixed's first-withdrawal cuts read 0.94x against neighbours that cut in 71.17% of years, against 30.51% for ordinary years (measure:6613). So it cannot clear rows. (2) My A×D centre arm folds pre-death raises into the survivor's new baseline. A widow spending 2.8 times the plan who is never reined in is the poverty case I fear most. I withdraw it. (3) Guarding only the death year misses later restores after A<1 (the new 2.80x survivor row, rerun:209-210), and counting over all futures dilutes the line. (4) My skip-off S3 reads 0 by construction, and matched fresh starts are not like for like when A>1.
- **Holds:** Build both remedies. Remedy 4 takes the max form, so a raise the markets earned is never trimmed. It is barred while any restart scale other than 1 is in force, and survivors left stuck under the plan are counted and named. A restore to the plan as entered, with savings at or above its steady path, drains nothing the headline does not already judge (measure:5320-5323). Reject the letter (retired falls from 9 to 6 of 10), arm 5 and any cap. Line 6 with the skip off stays a disclosed measured cost, held as a ratchet: no new seed falls short, and neither shortfall widens. Ratify the both-due reading, with a unit case for the never-run branch where the cut is the smaller move (spendingRule.ts:478). The widow single-filing tax worry stands, unmeasured.
- **Its recommendation after the debate:** (1) Build remedy 5 as planted. Build remedy 4 as m := max(m, 1), barred in a first-death year and while A≠1. Line 4 becomes a build check. Its harm line: steady-market cuts after a restore stay under 1 in 100 restoring futures. (2) The rebuilt rule stands. Pre-register a ratio-continuous restart: Smid is not reset, and A is scaled by the death year's change in R/D. Build it only if steady-market survivor cuts fall, steady-market survivor raises do not rise, and no of-10 count falls. Survivor line: cuts that fire under the built restart but not the continuous one, under 1 in 100 each year. Skip-off line 6 becomes a ratchet on the two measured shortfalls. (3) No ratio tests R5p. The test is a counterfactual: remove the planned step's dollars from both passes, from the event year on. Cuts that step alone causes at m≠1 stay under 1 in 100. Trace surplus 3.10x and date65 2.04x first. (4) Ratify. (5) Every line on all 20 seeds, both skip settings.
