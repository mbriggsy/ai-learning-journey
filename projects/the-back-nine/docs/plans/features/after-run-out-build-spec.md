---
title: The year after a run-out - Plan
type: feat
date: 2026-12-15
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The year after a run-out - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it).

---

## Goal Capsule

- **Objective:** A household whose futures can run out of money reads, on Probability, what a year after the money is gone actually spends, in its own dollars. The rule's figures for late in life count those years at what was paid, not at what the rule last asked for, and the rule chart says what the rule's later years pay in a future it loses.
- **Means:** the engine prices each year from a run-out to the future's last year inside the tax overlay, after its year loop, writing only to a sink of its own (KTD1, KTD2). The rule's reading folds those years (KTD5), and each reader gets its figure from the engine (KTD7, KTD8).
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` (engine law) outrank this plan. The run-out councils' three rulings (`docs/decisions/spending-rule-council-run-outs.md`) and the register entry's Prescription outrank the R-IDs where they disagree. The R-IDs outrank the KTDs on product behavior, and the KTDs outrank a unit on mechanism.
- **Origin:** the register's Tier 0 *After a future's money runs out, no figure says what it spends…* (`docs/backlog.md`), filed by council `wf_a4311f41-1e3`; it holds one of the two open HOLDS rows on gap 9's U10 card (`docs/caddie/cold-read-log.md`, the 2026-12-14 (b9-103) entry: "What a household lives on once its money is gone").
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; words go to `/council` on a real fork.
- **The clock:** the Monday `engine:identity` run (2026-12-21, from `755e40bb2`) and the ACA record's law-number read fall inside this build and come first when due.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. Any figure of a run as entered moves: a byte-identity test fails, or the weekly identity run moves a key or arm no commit predicted.
  3. A moved rule figure rises (U4's field-by-field compare finds a per-year ratio above its old value). The cap (A2) has failed; fix it before U5.
  4. The tail slows `dateguardrails`' final date search by more than 10% in node (U1's timing against U3's). Re-plan the reach before U4.
  5. U5 finds a form a council ruled (the run-out-led caption, fact 2's pinned form, the never-below sentence) losing its premise or its reach on a shipped reading. Take that form to `/council` with the measurement before U6.
  6. A words unit's widest form does not fit Probability's first frame at 1440×731 or the phone's on either route. Take the seat to `/council`; never trim content to fit.

---

## Product Contract

### Summary

The engine prices every year after a future's money runs out: the household's other income, less the income tax and premiums that year still pays, the held medical and the loan payments. Probability's late-life figures count those years at what was paid, fact 3's stopgap line becomes a figure of what such a year spends, and the rule chart's lost future gets the sum of its later years. The plan's own year views (Cash Flows, the download, the run-out lines) follow in a plan of their own.

### Problem Frame

A future's years stop at its run-out year: `runTaxAwareDecumulation` (`src/engine/taxOverlay.ts`) breaks out of its year loop on depletion, and nothing models the years the household goes on living. Gap 9's rule reading then reads a future that runs out through its funded years only, or at what the rule last asked for. Fact 1's typical spending late in life and fact 4's share once one of you is on your own both count such a future at its last ask, for every later year. That reads rosier than true, and the page hedges it ("so the true share can only be lower"). Fact 3 says in words what such a year can spend ("Once a future’s money is gone, it spends only what your other income pays.", `copy.probabilityRuleFactRunOutsAfter`), which is true but gives no figure; a cold reader took "other income" for a cushion. Measured on `budgetguardrails` (the register entry's m7): a year after a run-out leaves about 36% of the plan's living spending for one of you and about 60% for the two of you before Medicare, about 22% and 36% after it, with income tax still left out.

D7 says use it: every figure such a year needs is entered (the other income, the held medical, the loans) or already priced by the engine (the tax, Medicare with its surcharge, the marketplace premium).

### Requirements

**The engine prices the years after a run-out**

- R1. For each future that runs out, each retired year from its run-out year through its last year carries what it paid: the other income, the income tax on it (federal and state, with Social Security's taxation), the premiums (Medicare with its income surcharge and extras, the marketplace premium after its credit before 65), the held medical and the loan payments. The living spending left is floored at 0, with any excess of bills over income recorded apart.
- R2. The run-out year carries what it actually paid for living, derived from the depletion test's own figures, never above the rule's recorded living for that year (KTD4).
- R3. Years after a run-out that fall before the rule's start year (a run-out while someone still works) stay the plan's own year, as today; the pricing carries Medicare's income history through them (A4).
- R4. No figure of any run as entered moves, and no market draw is added. The run's depletion years, survival, balance fan, health readout, lifetime totals and ledgers are unchanged, proven key for key.
- R5. The priced years use the run's own price shift, tax factor, filing status by year (the first death included) and Medicare's two-year income lookback, exactly as the loop prices a funded year.
- R6. A defect in the pricing reads the rule unread (the parent plan's KTD6), never the entered answer, and never a silent fallback to the old figure.

**The rule's reading counts them**

- R7. Fact 1's drift, fact 4's survivor share and the drift pair count each year after a run-out at what was paid, capped at the rule's last ask (A2). The run-out counts stay, as each figure's population note (insight 141); the hedges that said such a future counts at what it last spent go.
- R8. Fact 2 keeps the run-out branch the council ruled: a future that runs out ranks below every funded level, and no fact-2 field moves (A3).
- R9. Fact 3's stopgap line is replaced by an engine-reduced figure of what a year after the run-out spends, for the two of you and for one of you, beside the plan's spending for the same years (A5). The ran-out caption's twin of the stopgap becomes a short clause with no dollars.
- R10. The Guardrails caption's drift form follows fact 1, with its "at most" premise checked against the new drift.
- R11. On a future the rule loses while the plan as entered lasts, the rule chart's key figure gives the sum of what the rule's later years paid for living.
- R12. Settings → Methodology gains a row saying what goes into a year after a run-out and what is left out (KTD10).

**Measurement, words and the read**

- R13. Every changed figure is measured on the rule seeds, on both routes and at every stop year the date block reads, before any word changes.
- R14. The words are the pilot's; a real fork goes to `/council`. Screen units load `back-nine-design`; a chart change loads `dataviz`.
- R15. A cold read of the changed states closes the HOLDS row "What a household lives on once its money is gone".

### Scope Boundaries

- The headline odds, the dates, the solver's ranking, the depletion years and every count of futures that run out do not move.
- The rule does not react after a run-out (R5o of the parent plan): no cut, raise or settle runs in a priced year.
- Lifetime totals (tax, premiums, Social Security) keep their windows; no priced year joins them.
- **Not built, gloomy, named in Methodology:** Medicaid and Medicare's help for low incomes (a household under 65 below the poverty line pays the full marketplace premium); one-time money and deposits dated after a run-out (forfeited, since refilling savings would un-deplete a future and move the run as entered); an HSA left at an HSA run-out (forfeited, as today).
- **Not built, rosy, measured:** a run-out before a planned Social Security claim keeps the claim as entered, so the later benefit is the delayed one a household with no money could not have waited for. U5 counts it; a material count files its own build (A6).
- No unpaid-bills figure prints in this plan; R1 records it for the measurement and for the follow-up plan.

#### Deferred to Follow-Up Work

- **The plan's own year views** (the b9-103 rider): Cash Flows' rows and download, the run-out lines (`slots.cmpOneRanOut`, `slots.rdShortRanOut`, `slots.analysisRanOut`), Maps, and Health Care's and Social Security's run-out words. Its own register entry and plan, split off when this plan closes. Why apart: it is a different quantity (total spending paid, since a budget plan without a rule keeps its medical inside `budget.sticky`), each reader needs its own window ruling (insight 175), the Medicaid premium needs a ruling before any row prints one, and it moves `table.*` identity arms on unstyled keys. This plan's sink records each year's parts so that plan can reuse it (KTD2).
- The rule chart drawing bars past the rule's own run-out, and its key figure where both passes run out.

### Sources

- The register entry and its riders; `docs/decisions/spending-rule-council-run-outs.md`; the parent plan `docs/plans/features/reacting-spending-build-spec.md` (R13, KTD6, KTD8, "U7 as built" to "U11 round 3 as built").
- The m7 measurement and its independent probe, outside the repo: `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-100-u10-chair\measure-digest.md` ("m7-worst-year"), `m7-worst-year\indep.ts`.
- The research dossiers behind this plan, outside the repo (machine-local, best effort; this plan governs any disagreement): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-107-after-run-out-plan\research\` (`repo-research.md`, `engine-trace.md`, `consumers.md`, `spec-flow.md`).
- Insights 029, 137, 141, 148, 175 and 176 (`docs/insights/`).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **The tail is priced inside `runTaxAwareDecumulation`, in a fenced block after the year loop ends on a run-out, and writes only to its own sink.** The block runs only when the caller passes the new optional sink (`runOutTailOut`), so a run without it is byte-identical by construction. It is the only place where the private gross-up (`solveGrossWithdrawal`), Medicare's income history (`irmaaMagiHistory`, a local of the loop), the Part B schedule, the marketplace streams and the stresses' `priceShift` and `taxRateFactor` are all in scope. It never pushes into `healthOut`, `balancesOut` or `ledgerOut`, never accrues a lifetime total, and never calls `rulePassNet` or `rulePassSettle`.
- KTD2. **The sink records each year's money parts; the engine's caller forms living.** For each year from the run-out year to the future's last year the overlay records: the federal plus state income tax on that year's income alone (`solveGrossWithdrawal` with net 0 and `EMPTY_BUCKETS`, passing `provisionalOnly` and `rateFactor` exactly as the loop does), Medicare's cost and extras (`medicareChargeForYear`, the filing status lagged as the loop lags it), the marketplace premium after its credit for anyone under 65 (`solveAcaFundedGross`), a working-year marker, and for the run-out year itself its shortfall (KTD4). It extends its own copy of the income history with each priced year's recorded income (`recordedIrmaaIncome`), so year D+3 on bills on priced years and D+1, D+2 on the loop's entries. `simulate.ts` adds the year's income, held medical and loans from the same `cashTermsForYear` call that set the year's terms.
- KTD3. **One pure helper turns a tail year into living paid, and every reader calls it.** Given the sink's year, that year's cash terms, the rule's last recorded ratio and the year's living as entered, it returns `{ living, unpaid }`: left = income − tax − premiums − held medical − loans; living = left clamped to [0, last × living as entered] (A2); unpaid = max(0, −left). The held medical is the one figure the rule's living already excludes (`cashTermsForYear`'s `m`); the builder exposes it on `SpendingRuleYearTerms` if it is not there, never re-derives it. The helper lives in `src/engine/spendingRule.ts` beside `foldRuleFuture`.
- KTD4. **The run-out year's living paid comes from the depletion test's own figures.** The shortfall is that branch's gross (plus the HSA spend and any inherited exit in the `stepYear` branch) less that branch's available figure; living paid = max(0, the rule's recorded living − shortfall); unpaid = max(0, shortfall − recorded living). It cannot disagree with the engine's verdict that the year ran out, and it is never above the ask.
- KTD5. **The fold reads living paid for every retired year from the run-out on.** `foldRuleFuture`'s per-year loop replaces `last` (the run-out year's ask) with the helper's ratio for `t ≥ max(D, startYear)`; years before `startYear` push 1 as today (R3). The lowest-ratio family, every on-a-limit count, `yearBelowPlan`, `yearsAbovePlan` and `limitsMet` are untouched (A3). `ranOutByYear` and `survivorRanOutByYear` stay. A run-out future on the overlay with no tail entry for a year it needs throws inside the rule pass's `try` (R6).
- KTD6. **The spine's rule pass gets a tail too, by its own convention.** On the spine (`runDecumulation`, no tax engine; a degenerate household in the app, and the spine twin in tests) `simulate.ts` fills the tail from cash terms alone, tax and premiums 0. A test pins that convention; the overlay never falls back to it.
- KTD7. **Fact 3's figure is reduced in the engine onto `SpendingRuleFacts`** as a new optional field, present only where some future has a year after its run-out: for each base (both living; one on their own), the median over every (future, year) pair after a run-out (the run-out year left out) of living paid, the median of the plan's living over the same pairs, the count of those years and of their futures, and the count of years with nothing left for living. It rides `DateRuleOutcome.facts` on both routes and the wire field by field (A5).
- KTD8. **The rule chart's figure is a sibling of `enteredLivingFromRuleRunOut`.** `Distribution.ruleLivingFromRunOut?: { fromT; living[] }`, written in the same `try` under the same lost-future gate, from the rule-track ledger run's tail and the helper; the wire carries it the same way. Its proof is unit tests: the identity tool never records a rule-track run (`scripts/engine-sweep/record.ts`, `recordTable`).
- KTD9. **Three engine commits, each with its own proof.** U2: the pricer, the sink and the helper, called by nothing (`engine identity: predicts none`). U3: the rule pass and the rule-track ledger run pass the sink, nothing on the many-futures path reads it, and `ruleLivingFromRunOut` is added (`predicts none`; the Monday run is IDENTICAL on every key with no strip). U4: the fold and the reducer read it (`predicts` `spine.rule` and `spine.ruleSummary` on `budgetguardrails`, `floorceiling` and `recbudgetguardrails`; `provisional.rule`, `final.rule`, `deep.rule` and `deep.ruleSummary` on `dateguardrails`, `datencguardrails` and `datefloorceiling`; every other arm and every unstyled key IDENTICAL), with the builder's field-by-field compare outside the repo showing only `medianRatioByYear`, `survivorMedianRatioByYear`, `drift.ratio`, `survivorDrift.ratio` and the new fact-3 field moved, each moved ratio at or below its old value.
- KTD10. **The Methodology row names the basis.** What goes in (Social Security, pensions, other income; federal and state income tax; Medicare with its surcharge and extras; the marketplace premium after its credit; the held medical; loans) and what is left out (Medicaid and low-income Medicare help; one-time money and deposits after a run-out; an HSA left at an HSA run-out; claiming Social Security earlier than planned), beside `slots.settingsSpendRuleEnds` in `src/ui/screens/settings/spendRuleRows.ts`.

### High-Level Technical Design

Where the tail is made and who reads it (Phase A):

```mermaid
flowchart TB
  L[runTaxAwareDecumulation year loop] -->|run-out break| T[fenced tail block KTD1]
  T -->|writes only| S[runOutTailOut sink KTD2]
  S --> F[simulate: cash terms + helper KTD3]
  F -->|many futures| FO[foldRuleFuture KTD5]
  FO --> RF[reduceRuleFacts: drift, survivorDrift, fact 3 figure KTD7]
  RF --> W[SpendingRuleFacts on the wire, both routes]
  W --> P[Probability facts and captions]
  F -->|rule-track ledger run, lost future| RL[Distribution.ruleLivingFromRunOut KTD8]
  RL --> C[rule chart key figure]
  L -.->|untouched| X[healthOut, balancesOut, ledgerOut, lifetime totals]
```

What one future's years read after this build:

| Years | Fold reads | Source |
|---|---|---|
| Before `startYear` (funded or not) | 1, the plan's own year | as today (R3) |
| Funded retired years | the rule's recorded ratio | as today |
| The run-out year D (retired) | living paid from the depletion test's figures | KTD4 |
| D+1 to the last year (retired) | living paid, capped at the last ask | KTD2, KTD3 |

### Assumptions

These are the pilot's bets, made without a confirming read; each says what would change it.

- A1. **Loan payments come out before living.** A mortgage does not stop when savings run out, and leaving it out reads rosier. Changes if a council rules a year after a run-out reads living before loans.
- A2. **Each later year is capped at the rule's last ask** (`last` × that year's living as entered). The rule has stopped, so its last level is what it would ask; income above it is not kept, the engine's own convention. Every moved figure is then at or below its old value, which makes U4's prediction checkable. Capping at the plan's living instead could rise above today's figure on a future the rule had cut.
- A3. **Fact 2 keeps the run-out branch.** With R run-outs and the pick at k = ⌈N/10⌉: when R < k the branch prints a funded level L with a true count, and a re-rank by paid level could only print L or higher; when R ≥ k the branch prints the run-out count and the caption leads with it. A re-rank is never the gloomier, would reverse two council rulings (`wf_a4311f41-1e3` ruling 1, `wf_8992970e-325` ruling 2) and needs a flag so "a year at 25%" is not read as a cut. U5 computes the re-rank level on each seed as a check and reports any seed where it differs.
- A4. **A run-out before the rule's start year prices nothing until then.** The rule reads no working year, and a pricer reading `terms[t]` there would throw and void the reading (on the date route, the rule's date). Today such a future reads 100% of the plan for life; after this build its retired years are priced.
- A5. **Fact 3's figure is a median per base over (future, year) pairs, the run-out year left out.** It mirrors R9's two-base line (`probabilityRuleNeverAsksFigure`) and m7's split, and keeps the step at the first death visible. From D+3 on a year's paid level barely depends on the markets, so the figure reads almost like a plan figure. Changes if U5 shows one base too thin to print on a shipped reading.
- A6. **A run-out before a planned claim stays as entered** (D7: the household's number), measured in U5. A material count (1 in 1,000 or more of a drift population on a shipped reading) files a build that re-prices the claim at the run-out.

### Alternatives Considered

- **Continue the year loop past the run-out.** Rejected: every existing sink (the health readout's medians, the balance fan, the ledgers, the lifetime totals) would see the new years unless each were fenced, and `foldRuleFuture`'s length check would throw.
- **A separate pass in `simulate.ts` after the run.** Rejected: it needs the private gross-up exported and Medicare's income history returned from the loop, and an exported pricer with a changed body reds `pricingWitness.test.ts`.
- **Re-rank fact 2 by each future's lowest paid year.** Rejected for this plan (A3).

### Risks

| Risk | Mitigation |
|---|---|
| The tail slows the styled date search (it runs in every candidate's rule pass; `dateguardrails` takes about 108 s in node against the CI fit wait of 300 s) | U1 times it before, U3 after; stop condition 4 |
| The identity tool cannot see rule-track runs, so KTD8's figure has no weekly proof | unit tests seen red first, as `cc34cead6` did |
| Medicare's income history continued wrongly bills D+3 on | the fixture crosses D+3 and a first death with the single thresholds at d+2 (U2) |
| Removing the stopgap moves Probability's frame (the caption reserve holds every form; landmine b9-91) | U6 measures the widest forms on both routes at REAL and phone; stop condition 6 |
| Words pinned by hand in tests and e2e regexes go stale (`e2e/rc-screens.spec.ts`'s drift-pair regex; `probabilityView.test.ts`; `ruleChartView.test.ts`) | grep `e2e/` and the tests for every changed slot in the words commit |

### Sequencing

U1 → U2 → U3 → U4 → U5 → U6 and U7 (either order) → U8 → U9. The weekly identity run lands between commits as its Monday falls; U4 should land after a Monday run that reads U3 IDENTICAL where the calendar allows, and otherwise U4's prediction line names U3's none beside its own moves.

---

## Implementation Units

### U1. Measure first: the run-out tails and the date search's time

- **Goal:** the counts and timings every later unit is judged against, taken before any engine change.
- **Requirements:** R13; A4, A6.
- **Dependencies:** none.
- **Files:** `docs/decisions/after-run-out-measure.md` (new: the method, the tables, the commit measured); the probe outside the repo, in the session's record folder.
- **Approach:**
  1. Freeze HEAD by `git archive` (insight 148) and probe through the app's own calls, at the app's path counts.
  2. For each rule seed and `recbudgetguardrails`, and at every stop year `dateguardrails`, `datencguardrails` and `datefloorceiling` read: futures that run out, the sum of years from each run-out to its future's end, run-outs before the start year, run-outs before a living person's claim year among the futures fact 1 and fact 4 read at their ages, HSA-branch run-outs, years under 65 below the poverty line after a run-out, and forfeited one-time money.
  3. Time `dateguardrails`' final date search in node, alone, three times.
- **Test expectation:** none -- a measurement that changes no code.
- **Verification:** the record holds every table with the commit it was taken at.

### U2. The tail pricer, its sink and the helper

- **Goal:** the engine can price every year after a run-out, proven against independent derivations, with no caller yet.
- **Requirements:** R1, R2, R3, R5, R6; KTD1, KTD2, KTD3, KTD4, KTD6.
- **Dependencies:** U1.
- **Files:** `src/engine/taxOverlay.ts` (the fenced block, the sink option), `src/shared/model.ts` (the sink's type, documented as `enteredLivingFromRuleRunOut`'s doc is), `src/engine/spendingRule.ts` (the helper), `src/engine/simulate.ts` (only if `SpendingRuleYearTerms` must expose the held medical), `src/engine/__tests__/runOutTail.test.ts` (new).
- **Approach:**
  1. Add the optional sink to the overlay's options; with it absent the block never runs.
  2. After the loop, when `depletionYear` is set and the sink is present, walk D to the horizon: a working year (clamped) writes the income history from `irmaaMagiOverride` and the income-only components and records the marker; a retired year prices tax, Medicare and the marketplace premium as KTD2 says and records them.
  3. Record D's shortfall from whichever depletion branch fired (KTD4).
  4. Write the helper (KTD3) and the spine's convention (KTD6).
- **Execution note:** write each fixture's expected figure by hand from the outside source before running the engine on it.
- **Patterns to follow:** the gross-up's own calls in the loop; `spendingRuleTrack.test.ts`' "a lost future's later years as entered…" block for a hand-worked household; `taxOverlay.test.ts`' Pub 915 block; `medicarePricing.test.ts`' lookback crossing; `taxOverlay.test.ts`' M3 Slice 5 for the marketplace credit; `stateTax.test.ts` for NC, PA and FL. Read every dated figure from `@engine/constants` (the copy gate scans test comments too).
- **Test scenarios:**
  - A retired couple on Social Security and a taxable pension runs out in year D: each later year's tax matches IRS Pub 915 Worksheet 1 plus the brackets worked by hand, and its Medicare matches the surcharge tier read from constants.
  - The same couple's D+1 and D+2 bill Medicare on the loop's recorded income (D's is the whole pool drawn), and D+3 bills on D+1's priced income.
  - A first death after the run-out: survivor benefit from the death year, single filing the year after, the single surcharge thresholds from d+2.
  - A couple under 65 on the marketplace after a run-out: the premium after the credit matches §36B worked by hand; below 100% of the poverty line the full premium is charged.
  - NC and PA households: the state tax matches the state's base rule worked by hand (rates written as "≈0.04" in comments).
  - The higher-taxes and higher-inflation stresses: a tail year's tax moves exactly as the loop's own year would under the same `rateFactor` and price shift.
  - A run-out inside a working year: the working years record the marker and carry the income history; the first retired year is priced.
  - The run-out year: the helper's living paid equals the recorded living less the branch's shortfall, never above the ask, on both the `stepYear` branch and the HSA branch.
  - A year whose tax, premiums, medical and loans exceed its income: living 0, unpaid the excess.
  - A future that runs out in its own last year: one entry, the run-out year.
  - The cap: income well above the last ask gives living at the cap.
  - Presence: the same run with and without the sink is byte-identical on every recorded figure (the result, the ledger, the health and balance sinks, the lifetime totals).
  - The spine convention: tax and premiums 0, living = income − held medical − loans.
- **Verification:** the new tests pass and were seen red first; `pricingWitness.test.ts` and the spending-rule suites pass unchanged; the commit says `engine identity: predicts none`.

### U3. The rule pass carries the tail; the rule lane gets its later years

- **Goal:** the tail is computed on every rule run that needs it, with nothing on the many-futures path reading it yet, and the rule chart's lost future has its figure on the wire.
- **Requirements:** R4, R6, R11; KTD8, KTD9.
- **Dependencies:** U2.
- **Files:** `src/engine/simulate.ts` (`runRulePass` passes the sink; the lost-future block writes `ruleLivingFromRunOut`), `src/shared/model.ts`, `src/engine/engineWire.ts`, `src/engine/engineProtocol.ts`, `src/ui/workbench/whatIfRun.ts` (the yield's pass-through), `src/engine/__tests__/spendingRuleTrack.test.ts`, `src/engine/__tests__/spendingRulePass.test.ts`.
- **Approach:**
  1. `runRulePass` passes the sink on the overlay and fills it by KTD6 on the spine; the entered and essentials passes never get one.
  2. Inside the rule pass's `try`, on a rule-track ledger run's lost future, write `ruleLivingFromRunOut` beside `enteredLivingFromRuleRunOut` through the helper.
  3. Time `dateguardrails`' final search as U1 did (stop condition 4).
- **Patterns to follow:** `enteredLivingFromRuleRunOut` end to end (write site, result spread, wire, `whatIfRun.ts`).
- **Test scenarios:**
  - With a rule present, the entered and essentials passes are the run without one, vector by vector (the existing arm, still green).
  - The many-futures reading is byte-identical with the sink wired (every reading field, on a seed with run-outs).
  - A lost future on a hand-worked household that pays tax and Medicare: `ruleLivingFromRunOut` equals the helper's figures worked by hand, and its first entry is the run-out year's living paid.
  - Absent on the five shapes `enteredLivingFromRuleRunOut` is absent on (the rule lasts, both run out, the full track, many futures, a planted throw).
  - The wire round trip carries it.
- **Verification:** the tests pass; the commit says `engine identity: predicts none` with its reason (no reading key added; the lane is a rule-track run the recorder never records); the timing is in the record.

### U4. The fold and the reducer count the paid years

- **Goal:** fact 1's drift, fact 4's survivor share and the drift pair read living paid, and fact 3's figure exists.
- **Requirements:** R7, R8, R9 (engine half), R10 (engine half); KTD5, KTD7, KTD9.
- **Dependencies:** U3.
- **Files:** `src/engine/spendingRule.ts` (`foldRuleFuture`, `reduceRuleFacts`), `src/shared/model.ts` (`SpendingRuleFacts`), `src/engine/engineWire.ts`, `src/engine/engineProtocol.ts`, `src/engine/__tests__/spendingRule.test.ts`, `src/engine/__tests__/spendingRuleRanges.test.ts`, `src/engine/__tests__/spendingRulePass.test.ts`.
- **Approach:**
  1. The fold takes the future's tail and replaces `last` per KTD5.
  2. The reducer reduces KTD7's field from new per-base bins.
  3. Leave fact 2's fields and the lowest-ratio family alone.
- **Patterns to follow:** part E (`cdb685665`) and part 2P (`378f44483`) for a new reading field through the wire and their prediction lines; `spendingRuleRanges.test.ts`' pass-through of `foldRuleFuture` that recounts real futures independently.
- **Test scenarios:**
  - A hand-built result with one run-out future: its years after D enter `medianRatioByYear` at living paid over living as entered, and the drift reads them.
  - The same in survivor years: `survivorMedianRatioByYear` and fact 4's share read living paid.
  - Fact 2 is byte-identical before and after on a hand-built result with run-outs on both sides of the pick.
  - Years before `startYear` after a run-out push 1.
  - Fact 3's figure: per base, the median over (future, year) pairs, the run-out year left out, with its counts; absent where no future has a year after its run-out.
  - A run-out future with a missing tail year throws, and the reading is unread.
  - On a real seed (the pass-through pattern), every moved per-year ratio is at or below its old value.
  - The wire carries the new field on both routes.
- **Verification:** the tests pass; the commit's prediction line is KTD9's U4 line; the builder's field-by-field compare outside the repo shows only KTD9's fields moved, each ratio at or below its old value.

### U5. The routing, measured before any word

- **Goal:** what every changed figure and form reads on each rule seed, so the words are written to measured figures.
- **Requirements:** R13; A3, A5, A6.
- **Dependencies:** U4.
- **Files:** `docs/decisions/after-run-out-measure.md` (its second half); the probe outside the repo (`scripts/measure-spending-rule.ts` already reads `facts.drift`, `deepest` and `medianRatioByYear` and may be extended there).
- **Approach:**
  1. On each rule seed and `recbudgetguardrails`, and at every stop year the date block reads, record the old and new drift, survivor share and drift-pair figures, fact 3's figure per base with its counts, which caption and fact forms each lands in, and the re-rank check (A3).
  2. Count run-outs before a planned claim among the drift and survivor populations (A6) and years with nothing left for living.
  3. Confirm `copy.settingsSpendRuleIncome`'s quoted worst 1 in 10 is unchanged (the branch keeps its pick).
  4. Judge stop condition 5.
- **Test expectation:** none -- a measurement.
- **Verification:** every figure a string will quote traces to a table in the record.

### U6. Probability's words and Settings' row

- **Goal:** Probability says what a year after the money is gone spends, and no hedge stays that the build made untrue.
- **Requirements:** R7, R9, R10, R12, R14; KTD10.
- **Dependencies:** U5.
- **Files:** `src/ui/copy.ts`, `src/ui/screens/retirement/probabilityView.ts`, `src/ui/screens/settings/spendRuleRows.ts`, `src/ui/screens/retirement/__tests__/probabilityView.test.ts`, `src/ui/screens/settings/__tests__/settingsView.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts`.
- **Approach:**
  1. Load `back-nine-design`.
  2. Fact 3: replace `copy.probabilityRuleFactRunOutsAfter` with the figure (both bases, the plan's spending beside each, the population named). The ran-out caption's twin becomes a short clause with no dollars, no longer than today's stopgap; `/council` if the clause is a real fork.
  3. Fact 1, fact 4 and the drift pair: the hedges become a population clause where the run-out count is material; fact 4's no-share form and the pair cell's `driftReadsAsks` drop are kept or removed by what U5 measured.
  4. The Guardrails caption's drift form: keep "at most" only where its premise still holds on U5's figures.
  5. Settings: the Methodology row (KTD10).
  6. Measure the widest form of every changed slot at 1440×731 and on the phone, on both routes (stop condition 6).
- **Patterns to follow:** R9's two-base line (`probabilityRuleNeverAsksFigure`); the copy guard's `FALSE_CERTAINTY_INTERNAL`, `SURVIVAL_CLAIMS` and essentials-claim laws; every figure from the engine's facts, none worked out in the view (the register's ⚑ NEGATIVE).
- **Test scenarios:**
  - On `budgetguardrails`' facts, fact 3 prints both bases' figures and the plan's spending beside them, and no longer prints the stopgap.
  - Where no future runs out, fact 3 prints no figure and no stopgap.
  - The ran-out caption on the typed-5% `budgetguardrails` household leads with its count and ends in the short clause.
  - Fact 1 and the drift pair print no "counts at what it last spent" hedge; the population clause prints where U5 says it is material.
  - Fact 4's three forms route as U5 measured.
  - The date route's rule block prints the same facts at its rule date and at the sooner and later states.
  - Every new or changed slot has a `SLOT_RENDER` sample and clears the copy guard.
  - The Methodology row names each item KTD10 lists.
- **Verification:** the unit tests pass; the fit arms that read the changed slots (`-g "spending rule on Probability"`, the styled date arms through `enterStyledDateProbability`) pass on Windows alone; the frame readings are in the record; the page is seen in a real browser at laptop and phone sizes.

### U7. The rule chart's key figure

- **Goal:** on a future the rule loses, the rule chart says what its later years pay.
- **Requirements:** R11, R14.
- **Dependencies:** U5.
- **Files:** `src/ui/screens/retirement/ruleChartView.ts` (`keyFigures`), `src/ui/copy.ts` (`slots.rdRuleTotal`), `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`.
- **Approach:**
  1. Load `back-nine-design`.
  2. `keyFigures` sums `ruleLivingFromRunOut` over the same years it sums `enteredLivingFromRuleRunOut`, and the third sentence gives that sum in place of "that amount isn’t shown here".
  3. Whether the whole-plan pair prints now that both sums cover the same years goes to `/council`; build its verdict.
- **Test scenarios:**
  - The planted `budgetguardrails` at a typed 8% start, steady market: the sentence gives the rule's later sum beside the plan as entered's 7 × $51,500.
  - The one-year form ("In the plan’s last year…") gives that year's figure.
  - No lost future: the sentence family prints what it prints today.
  - Every changed `rdRule*` slot clears `rdRuleWords.test.ts`' BANNED list and has its samples.
- **Verification:** the unit tests pass; the rule-chart arms (`-g "Retirement Details' rule charts"`) pass on Windows alone; the chart is seen in a real browser at both sizes.

### U8. The cold read, the docs and the register

- **Goal:** the HOLDS row closes on a read, and every doc that describes the tail is true.
- **Requirements:** R15.
- **Dependencies:** U6, U7.
- **Files:** `docs/caddie/cold-read-log.md`, `e2e/caddie-walk.spec.ts` (the planted lost-future state if it is not reachable by address), `docs/architecture.md`, `docs/roadmap.md`, `docs/plans/features/README.md`, `docs/plans/features/reacting-spending-build-spec.md` (a pointer under U10's card), `docs/backlog.md`, `docs/landmines.md`, `docs/glossary.md`.
- **Approach:**
  1. The Caddie pre-walk of the changed states: Probability on `floorceiling`, `budgetguardrails`, `dateguardrails` and `datencguardrails` (states 05, 10 to 13, 21), the typed-5% ran-out caption, the planted lost-future chart and the Methodology row. The chair rules on whether readers now find what a year after the money is gone spends.
  2. `docs/architecture.md`: the overlay contract gains the tail block and its sink, and §5's off-condition table gains its row (sink absent: no block runs).
  3. The register: close this entry's Phase A half and file the plain-lane half as its own Tier 0 entry with this plan's Deferred section as its prescription; file the forfeited one-time money as a gloomy entry; file the pre-claim build if A6's count is material; correct the header's open count.
  4. `docs/landmines.md`: the identity tool never records a rule-track run (where a figure lives only there, unit tests are its proof).
- **Test expectation:** none -- docs and a read.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its states listed, and the HOLDS row is marked closed or names what still holds it.

### U9. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U8.
- **Files:** none planned; the review's fixes land where they fall.
- **Approach:** the whole-file review of every file U2 to U7 touched, blind seats each with an adversary and every finding verified against the source before it is acted on (the round briefs to copy are in `b9-105-u11\`, outside the repo: `COMMON2.md`, `VERIFY2.md`, `BUILD.md`); its fixes; then `/distill` on the lessons the build gathered.
- **Test expectation:** none -- the review's fixes carry their own tests.
- **Verification:** each round's findings and verdicts are in the record folder; `/distill` leaves its commit.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` (the constants gate `src/engine/constants/__tests__/constants.shape.test.ts` and `src/engine/__tests__/pricingWitness.test.ts` with every engine unit) | the change and what it reaches |
| A commit that changes `src/engine` code | its message carries `engine identity: predicts …` (KTD9's lines) | the weekly run has a prediction to read against |
| A doc or a cited line moved | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` | citations still resolve |
| A copy slot added or changed | its `SLOT_RENDER` sample, a grep of `e2e/` and the tests for the slot, and the fit arms that read it (`pnpm verify:fit -g <arm>`, Windows, alone) | the slot's words and its frame |
| After each push | the CI runs for the full sha, both workflows | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | every key IDENTICAL but U4's predicted arms |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

---

## Definition of Done

- Every requirement R1 to R15 is met by a unit whose tests pass on CI.
- A run as entered is byte-identical to today: the Monday identity run after U3 reads IDENTICAL on every key, and the one after U4 moves only KTD9's predicted arms.
- `docs/decisions/after-run-out-measure.md` holds U1's and U5's tables and the timings, and every figure in a string traces to it.
- Probability (both routes) and the rule chart have been seen working in a real browser at laptop and phone sizes.
- The Caddie card for the changed states is in the cold-read log, and the HOLDS row "What a household lives on once its money is gone" is closed or names what still holds it.
- The register holds the plain-lane entry, the forfeited one-time money entry and, if A6's count is material, the pre-claim build.
- No code from an abandoned approach is left in the tree, probe scratch included.
- The whole-file review and `/distill` have run, each leaving its commit.
