---
title: The year after a run-out - Plan
type: feat
date: 2026-12-15
deepened: 2026-12-15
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
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` (engine law) outrank this plan. The run-out councils' three rulings (`docs/decisions/spending-rule-council-run-outs.md`) outrank the register entry's Prescription where they disagree, and both outrank the R-IDs. Two departures from the Prescription's letter are deliberate: R8 keeps fact 2's run-out branch (ruling 1, `wf_a4311f41-1e3`) where the Prescription says to let fact 2 count the paid years (A3), and R9 keeps a short clause in the ran-out caption where the Prescription deletes its twin (ruling 2: the caption leads with fact 3's run-out count and its after-run-out line). The R-IDs outrank the KTDs on product behavior, and the KTDs outrank a unit on mechanism.
- **Origin:** the register's Tier 0 *After a future's money runs out, no figure says what it spends…* (`docs/backlog.md`), filed by council `wf_a4311f41-1e3`; it holds one of the two open HOLDS rows on gap 9's U10 card (`docs/caddie/cold-read-log.md`, the 2026-12-14 (b9-103) entry: "What a household lives on once its money is gone").
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; words go to `/council` on a real fork.
- **The clock:** the Monday `engine:identity` run (2026-12-21, from `755e40bb2`) and the ACA record's law-number read fall inside this build and come first when due.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. Any figure of a run as entered moves: a byte-identity test fails, or the weekly identity run moves a key or arm no commit predicted.
  3. A moved rule figure rises (U4's field-by-field compare finds a per-year ratio above its old value). The cap (A2) has failed; fix it before U5.
  4. The tail slows `dateguardrails`' final date search by more than 20% in node (the median of three timings, U1's against U3's and U4's). Why 20%: CI's runner swings about 2× in speed from run to run (insight 121), and at 2× a styled date answer near 120 s on a fast runner has about 25% left of the fit harness's 300 s wait (`docs/landmines.md`, the b9-95 entry). Re-plan the reach before the next unit.
  5. U5 finds a form a council ruled (the run-out-led caption, fact 2's pinned form, the never-below sentence) losing its premise or its reach on a shipped reading. Take that form to `/council` with the measurement before U6.
  6. A words unit's widest form does not fit Probability's first frame at 1440×731 or the phone's on either route. Take the seat to `/council`; never trim content to fit.
  7. U5 finds A6's pre-claim count material (A6's line) on a shipped reading. Plan and build the claim re-pricing before U6; no hedge is removed until it lands.

---

## Product Contract

### Summary

The engine prices every year after a future's money runs out: the household's other income, less the income tax and premiums that year still pays, the held medical and the loan payments. Probability's late-life figures count those years at what was paid, fact 3's stopgap line becomes a figure of what such a year spends, and the rule chart's lost future gets the sum of its later years. The plan's own year views (Cash Flows, the download, the run-out lines) are Phase B, a later phase of this plan, planned in full once Phase A lands.

### Problem Frame

A future's years stop at its run-out year: `runTaxAwareDecumulation` (`src/engine/taxOverlay.ts`) breaks out of its year loop on depletion, and nothing models the years the household goes on living. Gap 9's rule reading then reads a future that runs out through its funded years only, or at what the rule last asked for. Fact 1's typical spending late in life and fact 4's share once one of you is on your own both count such a future at its last ask, for every later year. That reads rosier than true, and the page hedges it ("so the true share can only be lower"). Fact 3 says in words what such a year can spend ("Once a future’s money is gone, it spends only what your other income pays.", `copy.probabilityRuleFactRunOutsAfter`), which is true but gives no figure; a cold reader took "other income" for a cushion. Measured on `budgetguardrails` (the register entry's m7): a year after a run-out leaves about 36% of the plan's living spending for one of you and about 60% for the two of you before Medicare's premiums, about 22% and 36% after them, with income tax still left out (a household 68 or older: m7 read no year before 65).

D7 says use it: every figure such a year needs is entered (the other income, the held medical, the loans) or already priced by the engine (the tax, Medicare with its surcharge, the marketplace premium).

### Requirements

**The engine prices the years after a run-out**

- R1. For each future that runs out, each retired year from its run-out year through its last year carries what it paid: the other income, the income tax on it (federal and state, with Social Security's taxation), the premiums (Medicare with its income surcharge and extras, the marketplace premium after its credit before 65), the held medical and the loan payments. The living spending left is floored at 0.
- R2. The run-out year carries what it paid for living, derived from the depletion test's own figures: a floor, since the shortfall counts the tax and premiums on draws that never happened, and never above the rule's recorded living for that year (KTD4).
- R3. Years after a run-out that fall before the rule's start year (a run-out while someone still works) stay the plan's own year, as today; the pricing carries Medicare's income history through them (A4).
- R4. No figure of any run as entered moves, and no market draw is added. The run's depletion years, survival, balance fan, health readout, lifetime totals and ledgers are unchanged, proven key for key.
- R5. The priced years use the run's own price shift, tax factor, filing status by year (the first death included) and Medicare's two-year income lookback, exactly as the loop prices a funded year.
- R6. A defect in the pricing reads the rule unread (the parent plan's KTD6), never the entered answer, and never a silent fallback to the old figure. The pricing never throws on inputs the loop accepted: on the date route an unread rule voids the rule's date.

**The rule's reading counts them**

- R7. Fact 1's drift, fact 4's survivor share and the drift pair count each year after a run-out at what was paid, capped at the rule's last ask (A2). The run-out counts stay, as each figure's population note (insight 141); the hedges that said such a future counts at what it last spent go.
- R8. Fact 2 keeps the run-out branch the council ruled: a future that runs out ranks below every funded level, and no fact-2 field moves (A3).
- R9. Fact 3's stopgap line is replaced by an engine-reduced figure of what a year after the run-out spends, for the two of you and for one of you, beside the plan's spending for the same years (A5). The ran-out caption's twin of the stopgap becomes a short clause with no dollars.
- R10. The Guardrails caption's drift form follows fact 1, with its "at most" premise checked against the new drift.
- R11. On a future the rule loses while the plan as entered lasts, the rule chart's key figure gives the sum of what the rule's later years paid for living.
- R12. Settings → Methodology gains a paragraph saying what goes into a year after a run-out and what is left out (KTD10).

**Measurement, words and the read**

- R13. Every changed figure is measured on the rule seeds, on both routes and at every stop year the date block reads, before any word changes.
- R14. The words are the pilot's; a real fork goes to `/council`. Screen units load `back-nine-design`; a chart change loads `dataviz`.
- R15. A cold read of the changed states rules on the HOLDS row "What a household lives on once its money is gone": closed, or named with what still holds it.

### Scope Boundaries

- The headline odds, the dates, the solver's ranking, the depletion years and every count of futures that run out do not move.
- The rule does not react after a run-out (R5o of the parent plan): no cut, raise or settle runs in a priced year.
- Lifetime totals (tax, premiums, Social Security) keep their windows; no priced year joins them.
- **Not built, gloomy, named in Methodology, each filed by U8:** Medicaid and Medicare's help for low incomes (a household under 65 below the poverty line pays the full marketplace premium); one-time money and deposits dated after a run-out (forfeited, since refilling savings would un-deplete a future and move the rule pass's run-out years and counts, which this plan freezes); an HSA left at an HSA run-out (forfeited, as today).
- **Not built, rosy, measured:** a run-out before a planned Social Security claim keeps the claim as entered, so the later benefit is the delayed one a household with no money could not have waited for. U5 counts it; a material count is built before U6 (A6, stop condition 7), and otherwise U8 files it as its own Tier 0 entry.
- **Not built:** an unpaid-bills figure per year after a run-out. Phase B adds it to the pure helper (KTD3) once its window ruling says what it needs.

#### Phase B and later work

- **Phase B: the plan's own year views** (the b9-103 rider). A later phase of this plan, not a plan of its own: Cash Flows' rows and download, the run-out lines (`slots.cmpOneRanOut`, `slots.rdShortRanOut`, `slots.analysisRanOut`), Maps, and Health Care's and Social Security's run-out words. It is planned in full (written, deepened, checked and read, then appended here as U12 on) when U8 lands, for four reasons:
  1. It is a different quantity: total spending paid, since a budget plan without a rule keeps its medical inside `budget.sticky`.
  2. Its engine half puts the tail on the plan as entered's ledger runs and moves `table.*` identity arms on unstyled keys, a different proof from Phase A's.
  3. A Cash Flows row would print the marketplace premium below the poverty line as that year's own figure, where Phase A folds it into a median and names it (gloomy), so the Medicaid entry U8 files is ruled first.
  4. Phase A moves the files Phase B would cite, so its line citations would rot before its first unit.

  Before its first unit Phase B decides which runs carry the tail (the plan as entered's ledger runs and its drawn futures), each reader's window (insight 175: Cash Flows' rows, the download, the run-out lines, Maps and the health and Social Security pages, each said once), and what a row prints below the poverty line. This plan's Definition of Done covers Phase A; the register entry stays open on Phase B. The sink records each year's parts so Phase B can reuse them (KTD2).
- The rule chart drawing bars past the rule's own run-out, and its key figure where both passes run out.

### Open Questions

The pilot's answers, built as written; Briggsy may overrule any of them.

1. **Does fact 2 count the years after a run-out at what was paid, as the Prescription says?** Recommended: no. It keeps ruling 1's branch (A3): a re-rank by paid level is never the gloomier, and fact 3 now carries what such a year pays.
2. **Is the ran-out caption's twin of the stopgap deleted outright, as the Prescription says?** Recommended: it becomes a short clause with no dollars (R9), since ruling 2 has the caption lead with fact 3's run-out count and its after-run-out line.
3. **Are the plan's own year views built in this plan?** Recommended: yes, as Phase B, planned in full when U8 lands (the reasons above); the register entry stays open on it.

### Sources

- The register entry and its riders; `docs/decisions/spending-rule-council-run-outs.md`; the parent plan `docs/plans/features/reacting-spending-build-spec.md` (R13, KTD6, KTD8, "U7 as built" to "U11 round 3 as built").
- The m7 measurement and its independent probe, outside the repo: `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-100-u10-chair\measure-digest.md` ("m7-worst-year"), `m7-worst-year\indep.ts`.
- The research dossiers behind this plan, outside the repo (machine-local, best effort; this plan governs any disagreement): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-107-after-run-out-plan\research\` (`repo-research.md`, `engine-trace.md`, `consumers.md`, `spec-flow.md`).
- Insights 029, 137, 141, 148, 175 and 176 (`docs/insights/`).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **The tail is priced inside `runTaxAwareDecumulation`, after the year loop ends on a run-out, in a module-private function that writes only to its own sink.** Two facts decide the home: Medicare's income history (`irmaaMagiHistory`) is a function-scope local the result never returns, and `solveGrossWithdrawal` is module-private; pricing outside would replay the loop's context assembly in a second place, where it can drift. The function sits beside `solveGrossWithdrawal`, takes one read-only input record (the function-scope streams: `ssBenefits`, `ongoingTaxableGrossUp`, `ongoingTaxableIrmaaOnly`, `ongoingInvestmentGrossUp`, `irmaaMagiOverride`, `irmaaMagiSeed`, `bridgeYearMask`, `medicareOnsetSimYear`, `medicareExtrasMonthly`, `slcsp`, `enrolledPremium`, `householdYears`, `workingYearOutsideIncome`; `partBPricingByT`, `acaTableFor`, `priceShift`, `taxRateFactor`, `horizon`, `policy`, `customOrder`, the household; a copy of the history; the run-out year's capture, KTD4) and returns the year entries, so "writes only its sink" is a function boundary. It never writes `state`, `buckets`, `basis`, `depletionYear`, a lifetime total, `healthOut`, `balancesOut`, `ledgerOut`, the probe, the result or the rule's tally, and never calls `rulePassNet` or `rulePassSettle`. It runs only when the caller passes the new optional sink (`runOutTailOut`), so a run without it is byte-identical by construction. The sink's type lives in `src/shared/model.ts`: `taxOverlay.ts` imports `@engine/spendingRule`, so a type declared in the overlay and read by the helper would be an import cycle (`importCycles.test.ts` counts type-only imports).
- KTD2. **The sink records each year's tax and premiums; it never forms living.** For the run-out year D (step 5 only) and each year from D + 1 to the future's last year:
  1. *A retired year* prices tax with `solveGrossWithdrawal` at net 0 on this context: `drawPool` = `EMPTY_BUCKETS`; `rmd`, `conversion` and `taxableBasis` 0; `bracketFillCeiling` +Infinity; `policy` and `customOrder` as given; `ssBenefit`, `ongoingTaxable` and `ongoingInvestment` from the year's streams; `filing`, `count65`, `calendarYear`, `priceShift` and `minLivingAge` from `overlayYearContext`; `retirementState` and `taxRateFactor` spread as the loop spreads them. `workingYear`, `inherited`, `homeSale` and `taxableYield` are absent (no clamp after the start year; the ledgers are emptied at the run-out; one-time money is forfeited; no taxable balance). The year's tax is that gross at net 0, never the marketplace solve's gross by itself, which holds the premium. A year the loop does not clamp is priced this way whatever the rule's start year (a spouse still working with no contributions has no accumulation construct, so no clamp); the fold still reads 1 before the start year (KTD5).
  2. Where healthcare is on (the loop's gate, `acaTableFor !== undefined`), Medicare's cost and extras come from `medicareChargeForYear` with the filing status lagged as the loop lags it, and anyone under 65 on the marketplace pays the premium after its credit from `solveAcaFundedGross` (below 100% of the poverty line, the full premium).
  3. *A clamped working year* after the run-out prices nothing; it prepares the working-year floor from `workingYearOutsideIncome[t]` exactly as the loop does, so its history entry carries the taxable Social Security a provisional income with the pay in it implies, and records a working marker (U10). A floor-less entry would bill Medicare too low two years on: the rosy direction.
  4. A history entry (`recordedIrmaaIncome`) is written for every year from D + 1 on, before any later year bills on it; D + 1 and D + 2 bill on the loop's own entries (D's being the whole pool drawn).
  5. The run-out year's sink entry carries its shortfall (KTD4) and no income-only tax: that year paid tax on the whole pool drawn.

  Each entry carries its year, its kind (run-out, retired or working), the tax as federal and state, the premiums in `LedgerLoopRow.premiums`' four fields (`acaNet`, `medicare`, `irmaaSurcharge`, `medicareExtras`; the surcharge is part of `medicare`, never added beside it), and on the run-out year its shortfall, so Phase B can reuse it.
- KTD3. **One pure helper turns a sink entry into living paid, and every reader calls it.** It lives in `src/engine/spendingRule.ts` beside `foldRuleFuture`. Given the sink's entry, that year's rule terms (the year's living as entered among them), the rule's last recorded ratio (`tally.ratio[D]`) and, for branch 1, the run-out year's recorded delta (`tally.delta[D]`), it returns the year's living paid and its ratio, by one of two branches (as built in U2: `runOutYearPaid`):
  1. *The run-out year D* (its entry carries the shortfall: KTD4's on the overlay, KTD6's on the spine and a tax-off overlay; no tax or premiums): KTD4's living paid, from the recorded living for D (the rule's ask that year), the recorded delta and `netUnclamped`.
  2. *A year after D:* left = (`living` − `netUnclamped`) − tax − premiums, since `living − netUnclamped` is exactly the year's income less the held medical and the loans (`cashTermsForYear` forms `living` = spending − medical before the loans join and `netUnclamped` = spending with the loans less every income); living = left clamped to [0, last × living as entered] (A2).

  A tail year with no living spending as entered reads `last`, its old value (A2's cap on the ratio), never 0 ÷ 0 and never `livingRatioAt`'s 1, which would rise above the old figure and trip stop condition 3 on a correct build. No new year-terms field: a U2 test pins the identity against `cashTermsForYear`'s own `nonPortfolioIncomeReal`, `loanReal` and medical on a household with a loan and held medical.
- KTD4. **The run-out year's living paid comes from the depletion test's own figures, captured before the break.** At each of the two `depletionYear = t` sites the loop copies, only when the sink is present, the year's gross, HSA spend, inherited exit and the branch's available figure into a function-scope holder. On the `stepYear` branch the available figure is the total at the year's top after any market drop, read before `state = step.state` overwrites it; on the HSA branch it is the general pool plus each inherited ledger's paced cash and tail room, and the HSA's qualified spend counts as paid (the HSA held it). The shortfall = gross (plus the HSA spend and the inherited exit on the `stepYear` branch) − available. Where income exceeded the year's spending at the recorded level the net was held at 0, so the surplus = max(0, −(`netUnclamped` + the recorded delta)) is added back: living paid = clamp(recorded living − max(0, shortfall − surplus), 0, recorded living), in the rule's own dollars (the parent plan's R5t makes the recorded living and the money delta give the same net). The helper applies it (KTD3, branch 1). It can never disagree with the verdict that the year ran out, and never sits above the ask.
- KTD5. **The fold reads living paid for every retired year from the run-out on, in the two per-year pushes only.** For each year from max(D, startYear) on, D included, the helper's ratio enters `ratiosByYear` and (from the first death) `survivorRatiosByYear`, in place of `tally.ratio[D]` for D and `last` after it. `tally.ratio`, the lowest-ratio scan (which reads D's ask), `limitsMet`, `yearOnLimit`, `yearBelowPlan`, `yearsAbovePlan`, the tie representative and both run-out counts read the tally as today, so fact 2 does not move (A3). Years before `startYear` push 1 (R3). The priced tail rides on `RulePass` as a new field, so the fold's `Pick<RulePass, …>` grows and its call site in `simulate.ts` is untouched. In the type the field is optional (a future that lasts carries none, nor do the tests' many hand-built passes); for a run-out future it is required at run time: a missing year, or a year at or after the start year marked working, throws inside the rule pass's `try` (R6).
- KTD6. **The spine and a tax-off overlay take the tail by their own convention.** The sink requires tax on (an entry throw, `ledgerOut`'s twin); `simulate.ts` passes it only to a tax-on overlay. On the spine (`runDecumulation`; a degenerate household in the app, the spine twin in tests) and on a tax-off overlay (a test and direct-caller shape; the app always sets `taxEnabled: true`), `simulate.ts` fills the tail from the rule terms alone, tax and premiums 0, which is also the overlay's tax-off arithmetic, so the reading's reduce-to-spine identity holds. The spine's run-out-year shortfall is that year's net less `tally.opening[D]`, with no sink and no change to `runDecumulation`. Its limit, named: a tax-off overlay with a live HSA can declare its run-out on the general pool while the opening counts the HSA, so that shortfall reads small; only tests and direct callers build that shape.
- KTD7. **Fact 3's figure is gathered while futures come in and reduced in `finishRuleReading`.** `reduceRuleFacts` takes only a `SpendingRuleRead`, which by contract holds no per-future-per-year array, so per-base bins live in `RuleReadingBins` and never cross a wire. `finishRuleReading` reduces them with its injected median into an optional run-level block on `SpendingRuleRead` (present only where some future has a year after its run-out): for each base, the median over every (future, year) pair from max(D + 1, startYear) on of living paid, the median of living as entered over the same pairs, the count of those years and of their futures, and the count of years with nothing left for living (read at the cent, `toCents`). The bases are "everyone living" and "one of you on your own"; a household of one lands in the first, the parent plan's R9 convention. A base with no pairs is absent from the block, never a reduced figure: the injected median, `bandPercentile`, returns NaN on an empty list, and `median.ts`'s returns 0 (insight 176). `reduceRuleFacts` copies the block onto `SpendingRuleFacts`. `Distribution.rule` carries it by a copy function the `limitsMet` way (`copyLimitsMet`), never a transfer buffer, so the round-trip test's buffer count stays 31; `ruleSummary` and `DateRuleOutcome.facts` carry the facts by structured clone with no wire code.
- KTD8. **The rule chart's figure is a sibling of `enteredLivingFromRuleRunOut`.** `Distribution.ruleLivingFromRunOut?: { fromT; living[] }`, written in the same `try` under the same lost-future gate, from the rule-track ledger run's tail and the helper; it rides where `enteredLivingFromRuleRunOut` rides (`simulate.ts`' result gate, `engineProtocol.ts`, `engineWire.ts`). A lost future never runs out before the start year: before it the rule's pass returns the literal net (`rulePassNet`), so both passes would run out together. Its proof is unit tests: the identity tool records only the table's two views, never the rule lane (`scripts/engine-sweep/record.ts`, `recordTable`).
- KTD9. **Four engine commits, each with its own proof.** U2: the retired-year pricer, the sink, the run-out-year capture and the helper, called by nothing (`engine identity: predicts none`). U10: the marketplace years and the working-year walk (`predicts none`). U3: the rule pass and the rule-track ledger run pass the sink, the spine and tax-off convention, and `ruleLivingFromRunOut`; nothing on the many-futures path reads the tail (`predicts none`; proof: U2's presence test, and U4's compare, whose base is U10's commit, shows any U3 move). U4: the fold and `finishRuleReading` read it (`predicts` `spine.rule` and `spine.ruleSummary` on `budgetguardrails`, `floorceiling` and `recbudgetguardrails`; `provisional.rule`, `final.rule`, `deep.rule` and `deep.ruleSummary` on `dateguardrails`, `datencguardrails` and `datefloorceiling`; every other arm and every unstyled key IDENTICAL; no `ENGINE_PRICING_LEDGER` row, since no pricing family names a rule-reading figure, and no `SOLVER_CODE_VERSION` bump, since the solver strips the rule). U4's field-by-field compare freezes U10's commit as its base, so a U3 move inside a predicted arm shows as an unexpected field; only `medianRatioByYear`, `survivorMedianRatioByYear`, `drift.ratio`, `survivorDrift.ratio` and the new block may move, each ratio at or below its old value. A predicted arm on a key with no rule run-outs may read IDENTICAL, which is no fault. The compare's method: copy part 2P's probe (outside the repo, `b9-105-u11\build-2p\`: a `git archive` of the base commit, `snap2p.mts` writing every number as float64 bits, `compare2p.mjs`) into this build's record folder; run each styled key's spine at 2,000 futures and each date key's search at both tiers (provisional 2,000 and final 16,000, `dateSearch.ts`' `DATE_SEARCH_PATHS`); and assert on every key and tier that the rule reads (`kind` `'read'`) with its date and track unchanged, so a tail that throws at the final tier cannot hide inside a predicted arm.
- KTD10. **The Methodology paragraph names the basis.** What goes in (Social Security, pensions, other income; federal and state income tax; Medicare with its surcharge and extras; the marketplace premium after its credit; the held medical; loans) and what is left out (Medicaid and low-income Medicare help; one-time money and deposits after a run-out; an HSA left at an HSA run-out; claiming Social Security earlier than planned), beside `slots.settingsSpendRuleEnds` in `src/ui/screens/settings/spendRuleRows.ts`.

### High-Level Technical Design

Where the tail is made and who reads it (Phase A):

```mermaid
flowchart TB
  L[runTaxAwareDecumulation year loop] -->|run-out break| T[fenced tail block KTD1]
  T -->|writes only| S[runOutTailOut sink KTD2]
  S --> F[simulate: the rule pass carries the tail KTD5, KTD6]
  F -->|many futures| FO[foldRuleFuture calls the helper KTD3, KTD5]
  FO --> FR[finishRuleReading: fact 3 block KTD7]
  FR --> RF[reduceRuleFacts: drift, survivorDrift, copies the fact 3 block]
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

### System-Wide Impact

- **Passes.** Only the rule's pass carries the sink, and only on a tax-on overlay. The entered pass, the essentials (floor) pass, the band re-run and every rule-stripped run (`planAsEntered`: the solver, the spend solve, the date band, the table's two views, the health sheet, the tax-winner, tax-baseline and claims copies) are byte-identical, so no headline, date, band, fan, health readout, lifetime total, ledger row or ranking moves.
- **The rule's reading.** Only `medianRatioByYear`, `survivorMedianRatioByYear`, `drift.ratio`, `survivorDrift.ratio` and the new fact-3 block move, each at or below its old value (KTD5, KTD9). Fact 2 and `copy.settingsSpendRuleIncome`'s quoted figure do not move.
- **The date sweep.** Each candidate's facts move as above; the entered date, the floor and lifestyle tracks, the band and the rule's curve and date keep their values, since the rule pass's run-out years and survival are unchanged. A throw in the tail or in a new reducer guard reads the rule unread, and on the date route that voids the rule's date and curve (`dateSearch.ts`), so the tail must never throw on inputs the loop accepted (R6). U3's IDENTICAL compare is that proof across every styled seed.
- **Copies.** On the retired route the what-if tray and a kept what-if in the compare slot keep the rule, stress copies included (`whatIfRun.ts` `copyRunFor`), so they run the tail and their facts move like the plan's. Date-route copies drop the rule, as today.
- **Saved plans.** No persisted field and no new input on `SimulationParams`; a saved plan recomputes under current code. No `ENGINE_PRICING_LEDGER` row, no `SOLVER_CODE_VERSION` bump, and the pricing witness is unchanged (it reads `cashTermsForYear(...).net` only).
- **Stresses.** The tail reads the run's own `taxRateFactor` and price shift; the lifespan stress lengthens the horizon it walks; market shocks never reach it (it reads no return).
- **Cost.** The tail runs in every date candidate's rule pass, the deep run, the rule lane and every kept retired copy. Stop condition 4 times the costliest of these, the styled date search, where the tail runs in every candidate.

### Assumptions

These are the pilot's bets, made without a confirming read; each says what would change it.

- A1. **Loan payments come out before living.** A mortgage does not stop when savings run out, and leaving it out reads rosier. Changes if a council rules a year after a run-out reads living before loans.
- A2. **Each later year is capped at the rule's last ask** (`last` × that year's living as entered). The rule has stopped, so its last level is what it would ask; income above it is not kept, the engine's own convention. Every moved figure is then at or below its old value, which makes U4's prediction checkable. Capping at the plan's living instead could rise above today's figure on a future the rule had cut.
- A3. **Fact 2 keeps the run-out branch.** With R run-outs and the pick at k = ⌈N/10⌉: when R < k the branch prints a funded level L with a true count, and a re-rank by paid level could only print L or higher; when R ≥ k the branch prints the run-out count and the caption leads with it. A re-rank is never the gloomier, would reverse two council rulings (`wf_a4311f41-1e3` ruling 1, `wf_8992970e-325` ruling 2) and needs a flag so "a year at 25%" is not read as a cut. U5 computes the re-rank level on each seed as a check and reports any seed where it differs. This departs from the register Prescription's "let fact 1 and fact 2 count those years at what was paid"; the Authority line ranks ruling 1 above it, and U8 records the departure as a ⚑ NEGATIVE on the register entry.
- A4. **A run-out before the rule's start year prices nothing until then.** The rule reads no working year, and a pricer reading `terms[t]` there would throw and void the reading (on the date route, the rule's date). Today such a future reads 100% of the plan for life; after this build its retired years are priced.
- A5. **Fact 3's figure is a median per base over (future, year) pairs, the run-out year left out.** It mirrors the parent plan's R9 two-base line (`probabilityRuleNeverAsksFigure`) and m7's split, and keeps the step at the first death visible. From D+3 on a year's paid level barely depends on the markets, so the figure reads almost like a plan figure. A base prints wherever it has years, with its population named (insight 141), as fact 3's counts and fact 4's "fewer than 1 in 100" form already print small populations. Changes if U5 shows a base whose figure would mislead on a shipped reading: then fact 3's form goes to `/council` with the measurement before U6.
- A6. **A run-out before a planned claim stays as entered** (D7: the household's number), measured in U5. A material count (1 in 1,000 or more of a drift population on a shipped reading) brings the claim's re-pricing at the run-out into this plan before U6 removes any hedge (stop condition 7): the delayed benefit reads every year from the claim on rosier (the years between the run-out and the claim read gloomier, with no benefit yet), and under D7 a gap is a build, never a note. Below the line U8 files it as its own Tier 0 entry (reach never lowers a Tier 0), and the Methodology paragraph names it as a stopgap.

### Alternatives Considered

- **Continue the year loop past the run-out.** Rejected: every existing sink (the health readout's medians, the balance fan, the ledgers, the lifetime totals) would see the new years unless each were fenced, and `foldRuleFuture`'s length check would throw.
- **A separate pass in `simulate.ts` after the run.** Rejected: it needs the private gross-up exported and Medicare's income history returned from the loop, and it replays the loop's context assembly in a second place, where the two can drift.
- **Re-rank fact 2 by each future's lowest paid year.** Rejected for this plan (A3).

### Risks

| Risk | Mitigation |
|---|---|
| The tail slows the styled date search (it runs in every candidate's rule pass; `dateguardrails`' final answer takes about 122 s on the laptop and up to about 167 s on CI's slower runners, against the fit harness's 300 s wait: `docs/landmines.md`, the b9-95 entry) | U1 times it before, U3 after; stop condition 4 |
| The identity tool cannot see rule-track runs, so KTD8's figure has no weekly proof | unit tests seen red first, as `cc34cead6` did |
| Medicare's income history continued wrongly bills D+3 on | the fixture crosses D+3 and a first death with the single thresholds at d+2 (U2) |
| Removing the stopgap moves Probability's frame (the caption reserve holds every form; landmine b9-91) | U6 measures the widest forms on both routes at REAL and phone; stop condition 6 |
| Words pinned by hand in tests and e2e regexes go stale (`e2e/rc-screens.spec.ts`'s drift-pair regex; `probabilityView.test.ts`; `ruleChartView.test.ts`) | grep `e2e/` and the tests for every changed slot in the words commit |

### Sequencing

U1 → U2 → U10 → U3 → U4 → U5 → U6, U7 and U11 (any order, after U5) → U8 → U9; then Phase B's plan step. Each engine commit carries its own proof (KTD9); U4's compare is based on U10's commit, so U4 need not wait for a Monday run.

---

## Implementation Units

U10 and U11 below are this plan's own units. Gap 9's units are always written "gap 9's U10" or "the parent plan's U10".

### U1. Measure first: the date search's time

- **Goal:** the timing base stop condition 4 judges U3 and U4 against, taken before any engine change. (The run-out counts do not move with this build, so U5 takes them once, after U4.)
- **Requirements:** stop condition 4.
- **Dependencies:** none.
- **Files:** `docs/decisions/after-run-out-measure.md` (new: the method, the timings, the commit measured); the timing probe in this build's record folder outside the repo (`C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-<session>-after-run-out\`), kept there for U3 and U4 to rerun.
- **Approach:** on the tree before U2, time `dateguardrails`' final date search in node, alone, three times, through the app's own call (`runDateSearch(buildDateInput(draft), seed, { tier: 'final' })`, as `scripts/engine-sweep/record.ts` makes it); the median is the base.
- **Test expectation:** none -- a measurement that changes no code.
- **Verification:** the record holds the three timings and their median with the commit they were taken at.

### U2. The retired-year pricer, the run-out-year capture and the helper

- **Goal:** the engine can price every retired year after a run-out and the run-out year itself, proven against independent derivations, with no caller yet.
- **Requirements:** R1, R2, R5; KTD1, KTD2 (steps 1, 2 for Medicare, 4, 5), KTD3, KTD4.
- **Dependencies:** U1.
- **Files:** `src/engine/taxOverlay.ts` (the module-private tail function, the sink option, the two break-site captures), `src/shared/model.ts` (the sink's type, documented as `enteredLivingFromRuleRunOut`'s doc is), `src/engine/spendingRule.ts` (the helper), `src/engine/__tests__/runOutTail.test.ts` (new).
- **Approach:**
  1. Add the optional sink to the overlay's options; absent, nothing new runs.
  2. At both `depletionYear = t` sites, capture the run-out year's figures (KTD4) when the sink is present.
  3. After the loop, call the tail function for the retired years (KTD2) and write its entries to the sink.
  4. Write the helper (KTD3).
  5. Until U10, the tail throws on a marketplace year or a clamped working year after the run-out: nothing calls it in product before U3, and U2's fixtures are retired households of 65 and over.
- **Execution note:** write each fixture's expected figure by hand from the outside source before running the engine on it; each scenario asserts its run-out year D before any figure.
- **Patterns to follow:** the gross-up's own context in the loop; `spendingRuleTrack.test.ts`' "a lost future's later years as entered…" for a hand-worked household; `taxOverlay.test.ts`' Pub 915 block; `medicarePricing.test.ts`' "post-65 Medicare pricing — the seed→history handoff crossing"; `stateTax.test.ts` for NC, PA and FL; `healthReadout.test.ts`' "the overlay healthOut sink" for a presence test. Every dated figure is read from `@engine/constants`; the constants gate (`constants.shape.test.ts`) scans test comments too, so rates are written "≈0.04".
- **Test scenarios** (each a direct call to `runTaxAwareDecumulation` with fixed returns, but the helper's identity, which calls `cashTermsForYear`):
  - A retired couple on Social Security and a taxable pension runs out in year D: each later year's tax matches IRS Pub 915 Worksheet 1 plus the brackets worked by hand.
  - The same couple's D+1 and D+2 bill Medicare above the first surcharge tier on the loop's entries (D's is the whole pool drawn), and D+3 bills under it on D+1's priced income.
  - A first death after the run-out, at d, the first year the deceased is not living (the engine counts a person alive while `t < deathOffset`, so a death takes effect at the start of year d, and the hand figure follows that year): the survivor benefit and single filing both from d, and the single surcharge thresholds from d+2, since the bill reads the filing status two years back.
  - A PA household with ongoing rental income, which PA taxes at its flat rate (Social Security is exempt in NC, PA and FL): the state tax matches PA's flat base rule worked by hand from the DOR's rule. Not a pension: the engine taxes the generic income stream on purpose where PA would exempt an eligible-plan pension (`stateTax.ts`, the cautious reading), so a pension fixture would either disagree with the law or copy the engine. An NC household with a taxable pension, worked by hand on NC's rule.
  - The higher-taxes and higher-inflation stresses: a tail year's tax moves exactly as the loop's own year would under the same `taxRateFactor` and price shift.
  - The run-out year on the `stepYear` branch and on the HSA branch: living paid equals the recorded living less the uncovered shortfall, never above the ask; with income above the year's spending (net held at 0) the surplus is added back.
  - A year whose tax, premiums, medical and loans exceed its income: living 0.
  - A future that runs out in its own last year: one entry, the run-out year.
  - The cap: income well above the last ask gives living at the cap.
  - The helper's identity: `living − netUnclamped` equals `cashTermsForYear`'s `nonPortfolioIncomeReal` less its medical and `loanReal`, on a household with a loan and held medical.
  - One-time money dated after the run-out adds nothing to a tail year; after an HSA-branch run-out the later years pay the held medical from income, never the forfeited HSA; a claim set after the run-out pays no Social Security until its year.
  - Presence: the same run with and without the sink is byte-identical on every recorded figure (the result, the ledger, the health and balance sinks, the lifetime totals).
- **Verification:** the new tests pass and were seen red first; `pricingWitness.test.ts`, `importCycles.test.ts`, the constants gate and the spending-rule suites pass unchanged; the commit says `engine identity: predicts none`.

### U10. The marketplace years and the working-year walk

- **Goal:** the tail prices a year under 65 on the marketplace, and walks working years after a run-out without pricing them, each against its own outside oracle.
- **Requirements:** R1, R3, R5; KTD2 (steps 2 for the marketplace, 3); A4.
- **Dependencies:** U2.
- **Files:** `src/engine/taxOverlay.ts`, `src/engine/__tests__/runOutTail.test.ts`.
- **Approach:**
  1. Under 65 on the marketplace: `solveAcaFundedGross` on the year's base with the coverage year's table; below 100% of the poverty line the full premium.
  2. A clamped working year after the run-out: prepare the working-year floor from `workingYearOutsideIncome[t]` as the loop does, write the history entry from it (wages through `irmaaMagiOverride`), record the marker, price nothing; respect the `bridgeYearMask` lag read, which throws in `medicareChargeForYear` on a non-finite override.
- **Patterns to follow:** `taxOverlay.test.ts`' "M3 Slice 5: the integrated PTC value-correctness battery" (the zero-return read-off, `fplForHousehold` read, the cliff derived); `healthOverlay.test.ts`' Rev. Proc. tables; the working-year floor's own tests.
- **Test scenarios:**
  - A couple of 60 after a run-out, named coverage year: the premium after the credit matches §36B worked by hand, the applicable percentage read from constants.
  - The same couple below 100% of the poverty line: the full premium.
  - A run-out in a working year with Social Security claimed while working: the working years carry the marker and a history entry equal to what the loop would have written, and its taxable Social Security, on a provisional income with the pay in it, matches IRS Pub 915 Worksheet 1 worked by hand (the outside oracle; insight 137); the first retired year is priced.
  - A bridge-year lag read with a finite override passes; the tail never throws on inputs the loop accepted.
- **Verification:** the tests pass and were seen red first; the commit says `engine identity: predicts none`.
- **U10 as built (b9-109, 2026-12-15):**
  - The unit also touched `src/shared/model.ts` (the `working` kind, `RunOutWorkingEntry`) and `src/engine/spendingRule.ts` (`runOutYearPaid` throws on a working marker); the Files line above named neither. `slcsp` joined `RunOutTailInputs` and the call site (KTD1 listed it; U2 left it out).
  - The marketplace solve runs on the year's funding need at net 0 (its Medicare bill and extras), as the loop forms it. On an empty pool every probe reads the same income, so the premium is the §36B figure at that income, and the register's Tier 0 *The ACA solve finds no root at the 100 %-FPL line…* cannot reach a tail year. A marketplace year on a bridge year throws the loop's wage-blind refusal (no `simulate` path reaches it: `validateParams`' sibling arm).
  - The walk prepares the floor in every walked year and writes the history entry only where healthcare is on (the loop's gate). Scenario 3's "history entry equal to the loop's" is read off the bill two years on and against a funded twin's ledger (insight 011), since the marker carries no figure.
  - **For Phase B, not Phase A:** a walked working year with a member already on Medicare (working past 65 with no onset delay) carries no Medicare bill, and a walked year a direct caller also priced on the marketplace carries no premium, though the loop would charge each. Phase A never reads a working year (R3); Phase B's year views will.

### U3. The rule pass carries the tail; the rule lane gets its later years

- **Goal:** the tail is computed on every rule run that needs it, nothing on the many-futures path reads it, and the rule chart's lost future has its figure on the wire.
- **Requirements:** R4, R6, R11; KTD5 (the `RulePass` field), KTD6, KTD8, KTD9.
- **Dependencies:** U10.
- **Files:** `src/engine/simulate.ts` (`runRulePass` passes the sink; the spine and tax-off convention; the lost-future block writes `ruleLivingFromRunOut`), `src/engine/spendingRule.ts` (`RulePass` gains the tail field), `src/shared/model.ts`, `src/engine/engineWire.ts`, `src/engine/engineProtocol.ts`, `src/engine/__tests__/spendingRuleTrack.test.ts`, `src/engine/__tests__/spendingRulePass.test.ts`, `src/engine/__tests__/spendingRuleUnreadSeams.test.ts`, `docs/decisions/after-run-out-measure.md` (the timing).
- **Approach:**
  1. `runRulePass` passes the sink on a tax-on overlay and fills the tail by KTD6 otherwise; the entered and essentials passes never get one.
  2. Inside the rule pass's `try`, on a rule-track ledger run's lost future, write `ruleLivingFromRunOut` beside `enteredLivingFromRuleRunOut` through the helper.
  3. Rerun U1's timing probe against U1's base (stop condition 4) and record it. No frozen-copy compare here: U4's, based on U10's commit, shows any U3 move (KTD9).
  4. Plant the faults through a `vi.mock` wrapper around the exported `runTaxAwareDecumulation` that calls the real one and drops a sink entry (part E's seam pattern in `spendingRuleUnreadSeams.test.ts`); no new `_spendingRulePlant` kind.
- **Patterns to follow:** `enteredLivingFromRuleRunOut` end to end (write site, result spread, wire); part E's per-site seam tests in `spendingRuleUnreadSeams.test.ts`.
- **Test scenarios:**
  - With a rule present, the entered and essentials passes are the run without one, vector by vector (the existing arm, still green).
  - A new lost-future household, built the way b9-106's was (`spendingRuleTrack.test.ts`, "a lost future's later years as entered…", is the pattern, not the fixture: it has no income and no healthcare): healthcare on with its Medicare income seed, Social Security and a taxable pension, and its run-out years derived by hand on both passes (the rule runs out, the plan as entered lasts) before any figure. `ruleLivingFromRunOut` equals the helper's figures worked by hand, its first entry is the run-out year's living paid, and its tax and Medicare are above $0.
  - Absent on the five shapes `enteredLivingFromRuleRunOut` is absent on (the rule lasts, both run out, the full track, many futures, a planted throw).
  - The spine twin and a tax-off overlay: tax and premiums 0, and the reading's reduce-to-spine identity still holds.
  - A short tail handed to the lane's write: the rule reads unread with its reason, every entered field unchanged.
  - The wire round trip carries `ruleLivingFromRunOut`.
- **Verification:** the tests pass; the timing is in the measure record and the commit message; the commit says `engine identity: predicts none` with its reason (no reading key added; the lane is never recorded).
- **U3 as built (b9-109, 2026-12-15):**
  - `RulePass.runOutTail` is present (empty) on every pass `simulate` builds, and `checkedRunOutTail` checks it right after every rule pass, many futures included, inside the pass's `try`: a lasting future carries no entry, a run-out future exactly one per year from D on with the run-out entry first, and no working marker from the start year on. A defect reads the rule unread everywhere, never only at the lane. The fold's `Pick<RulePass, …>` did not need to grow; U4 adds the read.
  - `fillRunOutTailFromTerms` is the spine's and a tax-off overlay's tail (KTD6). Its run-out-year net is `max(0, netUnclamped + tally.delta[D])` from the start year, the loop's literal net before it. A tax-off overlay with a live HSA can put that net under the opening, so the shortfall is floored at 0 (KTD6's "reads small" at its extreme; tests and direct callers only).
  - No file tests the wire alone: `ruleLivingFromRunOut`'s round trip sits beside its twin's in `spendingRuleTrack.test.ts`. A planted throw never reaches the result gate (it lands in the future's catch first), so the gate's arm plants `finishRuleReading` (`spendingRuleUnreadSeams.test.ts`).
  - For a hand fixture with Social Security: a monthly PIA rounds down to the dime (§215(g)), so give the PIA as a whole dime a month, or work the rounding.

### U4. The fold and the reducer count the paid years

- **Goal:** fact 1's drift, fact 4's survivor share and the drift pair read living paid, and fact 3's figure exists.
- **Requirements:** R7, R8, R9 (engine half), R10 (engine half); KTD5, KTD7, KTD9.
- **Dependencies:** U3.
- **Files:** `src/engine/spendingRule.ts` (`foldRuleFuture`, `RuleReadingBins`, `newRuleReadingBins`, `finishRuleReading`, `reduceRuleFacts`), `src/shared/model.ts` (`SpendingRuleRead`, `SpendingRuleFacts`), `src/engine/engineWire.ts` (`SpendingRuleReadWire`, `ruleFromWire`), `src/engine/engineProtocol.ts` (`ruleToWire`), `src/engine/__tests__/spendingRule.test.ts`, `src/engine/__tests__/spendingRuleRanges.test.ts`, `src/engine/__tests__/spendingRulePass.test.ts`, `src/engine/__tests__/spendingRuleTrack.test.ts`, `src/engine/__tests__/spendingRuleUnreadSeams.test.ts`, any figure-only re-pin in `src/ui/screens/retirement/__tests__/probabilityView.test.ts` and `ruleChartView.test.ts` (both run the real engine on styled seeds), and `docs/decisions/after-run-out-measure.md` (the timing and the compare's result).
- **Approach:**
  1. The fold reads the `RulePass` tail field in the two per-year pushes (KTD5).
  2. The bins gather KTD7's pairs; `finishRuleReading` reduces the run-level block; `reduceRuleFacts` copies it onto the facts.
  3. The block crosses `Distribution.rule`'s wire by a copier the `copyLimitsMet` way.
  4. The existing run-out folds break by design: `spendingRulePass.test.ts`' direct `foldRuleFuture` calls on run-out futures (the it-blocks from about line 1750 to 1979, about a dozen calls, each found by a run-out year as its last argument) carry no tail and pin medians read at the carried ask. Give each a tail written by hand, with paid figures worked independently, and re-derive the medians it pins. Never a tail built to reproduce the old carried ask: that test would pin nothing new.
  5. The builder's field-by-field compare against U10's commit, by KTD9's method and at both tiers, and the date search timed again; both into the measure record and the commit message.
- **Patterns to follow:** pass 3c's `limitsMet` / `copyLimitsMet` (a run-level figure across the reading's wire); part E (`cdb685665`) and part 2P (`378f44483`) for the prediction line's form; `spendingRuleRanges.test.ts`' pass-through that recounts real futures independently.
- **Test scenarios:**
  - A hand-built result with one run-out future: its years from D on enter `medianRatioByYear` at living paid over living as entered (D at its paid figure), and the drift reads them.
  - The same in survivor years: `survivorMedianRatioByYear` and fact 4's share read living paid.
  - Fact 2 is byte-identical before and after on a hand-built result with run-outs on both sides of the pick.
  - Years before `startYear` after a run-out push 1.
  - Fact 3's block: per base, the median over pairs from max(D + 1, startYear), with its counts; absent where no future has a year after its run-out; a household of one in the "everyone living" base.
  - A run-out future with a missing tail year throws: once at `foldRuleFuture` directly, once through `simulate` with the reason given and every entered field unchanged.
  - On real seeds through the pass-through: every year of both medians at or below its old value, and at least one strictly lower.
  - Each date candidate's fact-3 block equals `reduceRuleFacts` on that candidate's own reading.
  - The round trip carries the block, and `ruleWireBuffers(...).size` stays 31.
- **Verification:** the tests pass; the commit's prediction line is KTD9's U4 line; the field-by-field compare shows only KTD9's fields moved.
- **U4 as built (b9-109, 2026-12-15):**
  - Fact 3's block is `afterRunOut: { couple?, alone? }` on `SpendingRuleRead` and `SpendingRuleFacts`, each base `{ livingPaid, livingEntered, years, futures, yearsWithNothing }` (the `limitsMet` convention: a household of one lands in `couple`); a key with nothing under it is absent. `reduceRuleFacts` copies it through `checkedAfterRunOut` (counts fit the run, medians finite and at least 0: a defect throws, so the rule reads unread), and `finishRuleReading` throws on a non-finite median over a base with pairs. A tail year whose living as entered is $0 is a pair that paid nothing (counted in `yearsWithNothing`): the gloomy side, unchecked on the seeds.
  - Step 4 as found: 13 direct fold calls in 7 it-blocks, running to about line 2085, each needing its `terms` extended to the horizon (the fold reads every tail year's terms); and the degenerate golden (a rule that can move nothing), which pinned every median at exactly 1, re-derived to "at most 1, and exactly 1 wherever at most ⌊(n − 1) ÷ 2⌋ of the year's n futures ran out". `spendingRuleUnreadSeams.test.ts` needed nothing: U3's `checkedRunOutTail` catches a short sink before the fold sees it, so the fold's own refusal is tested through `spendingRulePass.test.ts`' fold pass-through.
  - The compare against `b53c2b35a` passed: 423 ratios moved, all lower; nothing else moved; the controls identical; every rule date and track unchanged. The largest drops are on the earliest date candidates, where most of fact 1's futures had run out by 90 (`dateguardrails` final Y0 0.8412 → 0.1863, 7,908 of 9,516 run out): fact 1's median there is a run-out future's paid share, the case U5 routes for U6. The timing: 89.4 s (`docs/decisions/after-run-out-measure.md`).

### U5. The routing, measured before any word

- **Goal:** what every changed figure and form reads on each styled key, so the words are written to measured figures.
- **Requirements:** R13; A3, A4, A5, A6.
- **Dependencies:** U4.
- **Files:** `docs/decisions/after-run-out-measure.md` (its second half); the probe in the record folder (a copy of `scripts/measure-spending-rule.ts` extended there, never in the tree).
- **Approach:**
  1. On each styled key, and at every stop year the date block reads, record the old and new drift, survivor share and drift-pair figures, fact 3's block per base with its population (A5), which caption and fact forms each lands in (fact 1's, fact 4's and the pair's half-or-more forms among them), and the re-rank check (A3).
  2. Count run-outs before a planned claim among the drift and survivor populations (A6), years with nothing left for living, run-outs before the start year (A4) and forfeited one-time money (for U8's register entry).
  3. Record `ruleLivingFromRunOut`'s sum on the planted lost future (`budgetguardrails` at a typed 8% start, steady market) and on any shipped seed whose lane loses a future.
  4. Confirm `copy.settingsSpendRuleIncome`'s quoted worst 1 in 10 is unchanged, and judge stop conditions 5 and 7.
- **Test expectation:** none -- a measurement.
- **Verification:** every figure a string will quote traces to a table in the record.

### U6. Probability's words

- **Goal:** Probability says what a year after the money is gone spends, and no hedge stays that the build made untrue.
- **Requirements:** R7, R9, R10, R14.
- **Dependencies:** U5.
- **Files:** `src/ui/copy.ts`, `src/ui/screens/retirement/probabilityView.ts`, `src/ui/screens/retirement/__tests__/probabilityView.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts`.
- **Approach:**
  1. Load `back-nine-design`.
  2. Fact 3: replace `copy.probabilityRuleFactRunOutsAfter` with the figure (each base's median, the plan's spending beside it, the population named).
     - A base prints wherever it has years, its population named in the page's share words (fact 4's "fewer than 1 in 100" form among them). A base absent from the block prints no figure, and with neither base present fact 3 keeps only its count.
     - Wherever a base's count of years with nothing left for living is above none, fact 3 says so in the page's share words, over the years that base's figure reads; the clause sits in fact 3's reserve.
     - Delete the stopgap from `slots.probabilityRuleFactSurvivorRanOut` (step 3 gives that form its new words). The ran-out caption's twin becomes a short clause with no dollars, no longer than today's stopgap, and replaces the stopgap in `runOutLeadReserve`; `/council` if the clause is a real fork.
  3. Fact 1, fact 4 and the drift pair:
     - Their hedges go (`slots.probabilityRuleFactDrift`, `slots.probabilityRuleFactSurvivorDrift`, `slots.probabilityRuleDriftPair`, and `slots.probabilityRuleDrift`'s "at most").
     - Each names how many of the futures it reads had run out by that age (`drift.ranOutBy`, `survivorDrift.ranOutBy`) wherever that count is above none, in the page's share words (R7). U5 records which form each reading lands in and its widest words; it does not decide whether the clause prints.
     - Where half or more of a figure's futures had run out by that age, the figure prints no typical share: fact 4 keeps its half-or-more form, and fact 1 gains one. Each says how many had run out and points to fact 3's figure for what such a year pays. Why no share: a median over a population half or more run out is not the rule's typical spending, and it need not be a run-out future's either (a capped paid share can sit above a funded one, and at exactly half `bandPercentile` averages the two), so printed as a share it could read as the rule cutting below its own floor (A3's reason). `/council` if the words are a real fork.
     - The pair cell's drop is re-keyed from 1 in 10 to half or more on either side: `driftReadsAsks`' reason, a share read at the last ask, is gone, and the line above is the new one.
  4. Grep `e2e/` and the tests for every changed slot: the drift-pair regex in `e2e/rc-screens.spec.ts`; in `probabilityView.test.ts` the hand-typed stopgap and hedge (about 17 lines with "other income pays" and 10 with "last spent", `G_RUN_OUTS`, `FC_RUN_OUTS`, `RAN_LEAD`, `SHORT_TAIL` and the `NO_SHARE` pin among them); about 6 lines in `ruleChartView.test.ts`.
  5. Measure the widest form of every changed slot at 1440×731 and on the phone, on both routes (stop condition 6).
- **Patterns to follow:** the parent plan's R9 two-base line (`probabilityRuleNeverAsksFigure`); `src/ui/copyGuard.ts`' `FALSE_CERTAINTY_INTERNAL`, `SURVIVAL_CLAIMS` and the essentials-claim law; every figure from the engine's facts, none worked out in the view (the register's ⚑ NEGATIVE).
- **Test scenarios:**
  - On `budgetguardrails`' facts, fact 3 prints both bases' figures with the plan's spending beside them, and no stopgap.
  - Where no future runs out, fact 3 prints no figure and no stopgap.
  - On hand-built blocks: a couple with each base empty in turn (that base prints nothing, never $0); a base from futures fewer than 1 in 100 (it prints, with that population named); a household of one (the first base only); run-outs whose futures all end in their run-out year (no block, fact 3's count alone); a base with years that left nothing for living (its clause prints).
  - The ran-out caption on the typed-5% `budgetguardrails` household leads with its count and ends in the short clause.
  - Fact 1 and the drift pair print no "counts at what it last spent" hedge; each figure's run-out count prints wherever it is above none, and not where it is none.
  - On hand-built facts with half or more of fact 1's and of fact 4's futures run out by the age read: each prints no typical share, says how many had run out and points to fact 3; with half or more on one pair side, the pair cell drops its sentence and keeps its reserve; at a share under half, each prints its share with its count.
  - The date route reads fact 3 from the rule date's own candidate, whose hand-built block differs from its neighbours'.
  - The caption reserve holds the widest new ran-out caption and fact 3 on both routes (the `sharedRule.reserve` assertions).
  - Every new or changed slot has a `SLOT_RENDER` sample and clears the copy guard.
- **Verification:** the unit tests pass; `-g "spending rule on Probability"` and `-g "spending rule's date on Probability"` pass on Windows alone; the frame readings are in the record; the page is seen in a real browser at laptop and phone sizes.

### U11. Settings' Methodology paragraph

- **Goal:** Methodology says what goes into a year after a run-out and what is left out.
- **Requirements:** R12, R14; KTD10.
- **Dependencies:** U5 (A6's outcome decides one item).
- **Files:** `src/ui/copy.ts`, `src/ui/screens/settings/spendRuleRows.ts`, `src/ui/screens/settings/__tests__/settingsView.test.ts`, `src/ui/__tests__/copyGuard.test.ts`.
- **Approach:** load `back-nine-design`; one paragraph beside `slots.settingsSpendRuleEnds`: an entry of the spending-style row's `lines`, not a new row. It names claiming Social Security earlier than planned as left out only where A6's re-pricing was not built.
- **Test scenarios:**
  - The paragraph names each item KTD10 lists, on a Guardrails plan and a Floor and Ceiling plan.
  - A plan with no style shows no such paragraph.
- **Verification:** the tests pass; the paragraph is seen in a real browser.

### U7. The rule chart's key figure

- **Goal:** on a future the rule loses, the rule chart says what its later years pay.
- **Requirements:** R11, R14.
- **Dependencies:** U3 (the figure), U5 (its recorded value).
- **Files:** `src/ui/workbench/whatIfRun.ts` (`RuleYield`, `ruleYieldOf`), `src/ui/screens/retirement/ruleChartView.ts` (`ruleRowsOf`, `keyFigures`), `src/ui/copy.ts` (`slots.rdRuleTotal`), `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`.
- **Approach:**
  1. Load `back-nine-design`.
  2. Carry `ruleLivingFromRunOut` through the yield to the ready rows; `keyFigures` sums it over the same years it sums `enteredLivingFromRuleRunOut`. The third sentence's whole clause after its semicolon ("from then on you spend only what your other income pays, and that amount isn’t shown here") is replaced by that sum, named as the rule's living spending from its run-out year on, never as what other income pays: the sum is income less tax, premiums, the held medical and the loans, capped (KTD3), and its first year is the run-out year, partly paid from the last savings (KTD4). Correct `rdRuleTotal`'s doc comment, which cites the deleted `probabilityRuleFactRunOutsAfter`.
  3. The whole-plan pair prints: both sums now cover the same years, which removes b9-106's one reason against it (the rule's years after its run-out were on no row). U8's cold read checks it; `/council` only if the read flags it.
- **Test scenarios:**
  - The planted `budgetguardrails` at a typed 8% start, steady market: the sentence gives U5's recorded sum beside the plan as entered's 7 × $51,500, and every year sits at or below the rule's last ratio × $51,500.
  - The one-year form ("In the plan’s last year…") gives that year's figure.
  - No lost future: the sentence family prints what it prints today.
  - On a lost future, `rdRuleTotal` no longer prints "only what your other income pays" or "isn’t shown here", and the whole-plan pair gives both totals over the same years.
  - Every changed `rdRule*` slot clears `rdRuleWords.test.ts`' BANNED list and has its samples.
- **Verification:** the unit tests pass; `-g "Retirement Details' rule charts"` passes on Windows alone; the chart is seen in a real browser at both sizes.

### U8. The cold read, the docs and the register

- **Goal:** a read rules on the HOLDS row, and every doc that describes the tail is true.
- **Requirements:** R15.
- **Dependencies:** U6, U7, U11.
- **Files:** `docs/caddie/cold-read-log.md`, `e2e/caddie-walk.spec.ts` (the planted lost-future state if it is not reachable by address), `docs/architecture.md`, `docs/roadmap.md`, `docs/plans/features/README.md`, `docs/plans/features/reacting-spending-build-spec.md` (a pointer under the parent plan's U10 card), `docs/backlog.md`, `docs/landmines.md`, `docs/glossary.md`.
- **Approach:**
  1. The Caddie pre-walk of the changed states: Probability on `floorceiling`, `budgetguardrails`, `dateguardrails` and `datencguardrails` (states 05, 10 to 13, 21), the typed-5% ran-out caption, the planted lost-future chart and the Methodology paragraph. The chair rules on whether readers now find what a year after the money is gone spends.
  2. `docs/architecture.md`: the overlay contract gains the tail and its sink, and §5's off-condition table its row (sink absent: nothing new runs).
  3. The register:
     - Add a ⚑ NEGATIVE to this entry first, the refuted re-rank: fact 2 is not re-ranked by paid level, since a re-rank is never the gloomier (A3), and never without a council.
     - Mark this entry's Phase A half built where the read closes the HOLDS row (otherwise name what the card holds). The entry stays open on Phase B, whose prescription is this plan's Phase B section.
     - File as gloomy entries: the forfeited one-time money (with U5's count) and Medicaid with Medicare's low-income help (a household under 65 below the poverty line pays the full marketplace premium; Phase B's rows wait on its ruling).
     - File A6 as its own Tier 0 entry with U5's count, unless its re-pricing was built before U6 (stop condition 7).
     - Add this change to *The engine-pricing ledger cannot name a date-route or spending-figure change…*; correct the header's open count.
- **Test expectation:** none -- docs and a read.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its states listed, and the HOLDS row is marked closed or names what still holds it.

### U9. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U8.
- **Files:** none planned; the review's fixes land where they fall.
- **Approach:** the whole-file review of every file U2 to U11 touched, blind seats each with an adversary and every finding verified against the source before it is acted on (the round briefs to copy are in `b9-105-u11\`, outside the repo: `COMMON2.md`, `VERIFY2.md`, `BUILD.md`); its fixes; then `/distill`.
- **Test expectation:** none -- the review's fixes carry their own tests.
- **Verification:** each round's findings and verdicts are in the record folder; `/distill` leaves its commit.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>`; with every engine unit the constants gate, `pricingWitness.test.ts` and `importCycles.test.ts`; with U3 and U4 also `spendingRuleUnreadSeams.test.ts` and `worker.test.ts` | the change and what it reaches |
| A commit that changes `src/engine` code | its message carries `engine identity: predicts …` (KTD9's lines) | the weekly run has a prediction to read against |
| Every engine commit, and any commit that moves a cited line | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` (code comments cite `taxOverlay.ts`, `simulate.ts`, `model.ts` and `engineProtocol.ts` by line) | citations still resolve |
| A copy slot added or changed | its `SLOT_RENDER` sample, a grep of `e2e/` and the tests for the slot, and the fit arms that read it (`pnpm verify:fit -g <arm>`, Windows, alone) | the slot's words and its frame |
| After each push | a code push: both workflows by full sha; a docs-only push: the quick job, with the suite and fit read on the last code commit | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | every moved key matches a prediction line from the commits since the checkpoint (U4's among them) |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

---

## Definition of Done

- Every requirement R1 to R15 is met by a unit whose tests pass on CI.
- A run as entered is byte-identical to today: every key the Monday identity run moves matches a prediction line since its checkpoint (U4's among them), and U4's compare at both tiers is in its commit and the measure record.
- `docs/decisions/after-run-out-measure.md` holds U1's timing base, U5's tables and U3's and U4's timings, and every figure in a string traces to it.
- Probability (both routes), the rule chart and the Methodology paragraph have been seen working in a real browser at laptop and phone sizes.
- The Caddie card for the changed states is in the cold-read log, and the HOLDS row "What a household lives on once its money is gone" is closed or names what still holds it.
- The register holds fact 2's ⚑ NEGATIVE, the forfeited one-time money and Medicaid entries, and A6's Tier 0 entry with its count (or, if the count was material, A6's build landed before U6); the entry stays open on Phase B.
- No code from an abandoned approach is left in the tree, probe scratch included.
- The whole-file review and `/distill` have run, each leaving its commit.
- Phase B's plan step is START HERE's next item, or has run.

## Minor faults from the plan's read (2026-12-15), not folded

- The Methodology paragraph's left-out list does not name PA's exemption of eligible-plan pensions or PA's Schedule SP Tax Forgiveness (both gloomy). Not this build's: they bite every PA year, not only a year after a run-out, and each has its own register entry (*In Pennsylvania the tool taxes a pension the household marked as a pension…*, *Pennsylvania's Tax Forgiveness is unmodeled…*).
