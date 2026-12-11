---
title: Spending that reacts to the markets - Plan
type: feat
date: 2026-12-10
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Spending that reacts to the markets - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it).

---

## Goal Capsule

- **Objective:** A household can choose a spending rule that reacts to the markets (Guardrails, or Floor and Ceiling) and see, beside its unchanged headline answer, what that rule does to its odds and to its spending: how far spending drifts, how deep the cuts go, and how many futures still run out.
- **Means:** a presence-keyed `spendingRule` on the run's params that runs as its own pass on the same futures, so the plan as entered and the rule's reading come from one call (KTD1, KTD2, KTD6).
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` (engine law) outrank this plan. The council's ruling `wf_1ab54062-e39` (`docs/council-log.md`, the 2026-12-10 row) outranks the R-IDs where they disagree. The R-IDs outrank the KTDs on product behavior, and the KTDs outrank a unit on mechanism.
- **Origin:** map gap 9 (`docs/plans/rightcapital-map.md`, *The order*, item 9); RightCapital's own rules (`docs/research/rightcapital-spending-strategies.md`); the register's *The "just the essentials" odds assume living on essentials from today…*, prescription (1).
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; his one call (a re-key of the headline to the rule) is filed, not asked.
- **The clock:** the ACA cliff partial (on or after 2026-12-12) and the Monday `engine:identity` run (2026-12-14, with the one-run strip `TODO.md`'s *Dated* row names) fall inside this build and come first when due.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. A run with no style chosen moves any existing key (a failing byte-identity test, or the weekly identity run moving a key no commit predicted).
  3. U4 measures one of B9's readings (R5) pushing the rule's odds up by more than the rule row discloses. Stop before U5 and take that reading to `/council`.
  4. A unit would change the relief line's words or count, the headline's key, the date's key or the solver's ranking.
  5. U7's seat measurement finds no seat that keeps the rule's count and its facts in the first frame at 1440×731. Take the seat to `/council`.

---

## Product Contract

### Summary

Build RightCapital's two market-reacting spending strategies, Guardrails and Floor and Ceiling, as a spending style the household chooses in the Living expenses drawer or tries in the Action Items tray. The plan as entered stays the headline, the date and the solver's ranking. The rule's reading sits beside it as its own labelled row, with four measured facts about what the rule costs, and Retirement Details gains each rule's chart.

### Problem Frame

Every B9 future spends the plan exactly as entered, whatever the markets do (the map's *Spending styles* row). RightCapital lets a plan cut spending after bad years and raise it after good ones, and its probability of success rises when it does. That rise is bought with spending cuts, and RightCapital's pages never say how often or how deep they run. The council's red team showed how far that can mislead: on B9's market a 50/50 portfolio's return is zero or less in about one year in four (a back-of-envelope from `src/engine/reference/methodology.ts`, unmeasured), so Guardrails' default skipped inflation raise would fire in nearly every future and wear the typical future's spending down by about 20% over a long retirement. A higher count with no account of that is calm-but-wrong.

The register's relief-line entry asked for the same construct from the other side: the "just the essentials" count assumes cutting from today, and the household was told extras are what could give if it ever came to that. This build makes the construct. It does not touch the relief line.

### Requirements

**The two rules**

- R1. **Guardrails** follows RightCapital's definition as restated in `docs/research/rightcapital-spending-strategies.md` (*Guardrails*): a starting withdrawal rate, a cut when the year's rate runs a set share above it, a raise when it runs a set share below, both only before a set age, and an optional skipped inflation raise after a year whose return was zero or negative. Defaults are RightCapital's: age 80; 20% above cuts 10%; 20% below raises 10%; the skip on; the starting rate calculated.
- R2. **Floor and Ceiling** follows the same document (*Floor and Ceiling*): the starting year's living spending over that year's opening savings is held as a rate, each later year's living spending is that rate times the year's opening savings, and it is held between a floor and a ceiling set from the plan's own spending. Defaults are RightCapital's: floor 15% below, ceiling 20% above. On a plan with level spending, RightCapital's worked example holds to the dollar ($70,000 on $2,000,000; openings of $2,100,000, $1,650,000 and $2,500,000 give $73,500, $59,500 and $84,000).
- R3. A style is off unless the household chooses one. A plan with no style runs exactly as it does today, byte for byte.
- R4. Every setting is the household's to edit: Guardrails' age, both trigger shares, both step sizes, the skip box, and the starting rate (calculated or typed); Floor and Ceiling's two shares.
- R5. Where RightCapital's pages are silent, B9 reads the rule as below. Each row is recorded as B9's reading in the methodology row (R24), and U4 measures which way it pushes.

| ID | The question RightCapital leaves open | B9's reading | Source |
|---|---|---|---|
| R5a | When does a rule start? | In each future, the first year no living person is still working (year 0 for a household already retired) | council |
| R5b | Is the calculated starting rate one figure for the plan, or one per future? | One per future, from that future's own start year | council |
| R5c | Is a skipped raise ever made up? | Never | council |
| R5d | What does the watched rate count? | Dollars leaving savings to fund the year (spending, tax and health premiums, after income) over the savings at the year's opening. Never a conversion's amount or a required withdrawal moved to the brokerage account | council; premiums counted is the pilot's |
| R5e | How does the rule meet a plan whose spending changes by year? | As a multiplier on that same year's spending as entered, so budget windows survive | council |
| R5f | What happens to Guardrails at the first death? | The calculated starting rate is set again from the survivor's first year, and that year fires no cut or raise. A typed rate stays as typed | council; the typed case is the pilot's |
| R5g | Whose age is "age 80"? | The first person's, counted from their birth year whether or not they are living | pilot |
| R5h | What is "the previous year's return" in a stress year with a market drop? | The drop counts as that year's return | council |
| R5i | Zero or negative in which dollars? | Before inflation, as RightCapital's form means it. In B9's today's-dollar engine that is a real return at or below `1/(1 + i) − 1`, where `i` is the run's expected inflation | pilot (KTD5) |
| R5j | What if a skip and a cut land in the same year? | Both apply | pilot |
| R5k | Does Floor and Ceiling change at a death? | No. Its multiplier reads savings, not withdrawals, so lost income cannot trip it | pilot |

**Which dollars move**

- R6. A rule moves living spending only. Loan payments, entered out-of-pocket medical, health premiums and tax are never moved by a cut or a raise.
- R7. A rule never asks for less than the household's essentials. With a budget, those are the lines marked essential. A cut that would go below them stops at them.
- R8. A plan with no budget is asked one question, how much has to hold, shown only once a style is picked. A blank means not answered, never $0 and never the spending figure. No rule can be saved or tried without an answer, and a missing answer never withholds the plan-as-entered answer.
- R9. The words say the rule never asks the household to spend below its essentials. No string promises spending cannot fall below them: a future that runs out still runs out.

**The answer**

- R10. The headline count, the date route's date and the solver's ranking stay on the plan as entered. No solver run carries the rule.
- R11. When a style is chosen, the rule's reading is its own labelled row beside the headline on Retirement → Analysis → Probability and on the Snapshot's ring card: the rule named, its own count, its own caption. It fades with the headline while a run is in flight, and its seat is reserved while a style is chosen.
- R12. On the date route the rule's date shows beside the entered date, each named.
- R13. The rule's row carries four facts from the same run, kept apart, each naming the futures it counts: (1) the typical future's spending against the plan at a named late age; (2) how many futures take a 10% cut, and the 1-in-10 deepest year as the rule's spending against that same year's plan, over all futures, both dollar figures shown; (3) how many futures still run out, counted on their own; (4) cuts that follow a death, tagged and never counted as market cuts. The words are written only after U4 has measured each fact on the dev seeds.
- R14. Copy never says "safer" and never prints "about 0 of 10". Where the rule's count is lower than the plan's, the row says the raises cost odds.
- R15. The relief line, its words and its count are untouched, and the essentials pass never runs under a rule.
- R16. A failure inside the rule's pass leaves the plan-as-entered answer standing and shows the rule's reading as unread, with its reason.

**Choosing a style**

- R17. The Living expenses drawer offers the style (keeps pace with inflation, Guardrails, Floor and Ceiling), the chosen style's settings as a fieldset with a legend and labelled inputs, and R8's question. The Goals card names the chosen style.
- R18. The Action Items tray gains a Retirement Spending select. A what-if that changes the style shows each side's rule reading, and a style-only change never reads as "both read X of 10".
- R19. The chosen style, its settings and the hold figure are saved with the plan and with a kept what-if.

**The charts**

- R20. With Guardrails chosen, Retirement Details offers a Guardrails chart: each year's watched rate as bars with the upper and lower rails, beside the year's living spending with the plan as entered drawn over it.
- R21. With Floor and Ceiling chosen, Retirement Details offers a Floor and Ceiling chart: each year's living spending with the floor and the ceiling drawn over it, and the total living spending over the plan.
- R22. Every line has its own dash pattern and a worded label, a cut and a raise year each carry a shape and a text description, and a future in which the rule never fired says so in words. Colour is never the only signal.

**The other screens**

- R23. Stress Test, the Social Security comparison, Tax Strategies and the Cash Flows year table stay on the plan as entered. When a style is chosen each says so in one line.
- R24. The methodology screen gains a row for the spending rules: what each does, and each of R5's readings named as B9's.

**Engine honesty**

- R25. The rule's pass runs on the plan's own futures: the same market draws, the same lifespans, no draw added.
- R26. Every new input and output is absent when no style is chosen, so the weekly identity run reads IDENTICAL on every existing key.
- R27. Every expected value in a rule test is derived by an independent path: RightCapital's own worked figures, or arithmetic worked by hand in the test's comment.
- R28. The engine refuses an incoherent rule (a share outside its range, a floor above the ceiling, a hold figure above the spending) with a named error, each arm seen red once. A rule the household merely cannot have yet is refused where it chooses, never in the engine.
- R29. The watched rate has one definition, shared by the rule and by Retirement Details' existing withdrawal-rate chart.

### Key Decisions

- **Both rules, to RightCapital's definitions and defaults, every setting editable** (council `wf_1ab54062-e39`, chosen over one rule first and over read-only defaults: the skip box decides whether Guardrails is a slow drift or a step cut, so it must be the household's to see and uncheck). Governs R1, R2, R4.
- **The rule moves living spending but never asks for less than essentials** (council, chosen over RightCapital's whole-figure parity and over extras-only: parity would cut a Part A premium and an unpriced state's tax; extras-only leaves a plan with no budget nothing to react with). Governs R6, R7, R8.
- **The headline, the date and the solver stay on the plan as entered** (council; the Honesty Hawk's veto on the pilot's lean: ranked under a rule, a strategy with heavier required withdrawals would trip more cuts and win by them). Governs R10, R11, R12.
- **Four facts kept apart, measured before any words** (council, chosen over one "futures with a cut" count, which would read "more than 9 in 10" on every plan and hide the drift). Governs R13, R14.
- **The relief line is not this build's** (the register's ⚑ NEGATIVE; its words and its count are Briggsy's). Governs R15.

### Scope Boundaries

- No named strategy library, no copy-and-rename of strategies, no advisor Models page (the map's section 8: the advisor back office is out). The settings live in the drawer.
- The Spending Smile and Spending Stages are not built as styles: a spending line at its own rate and budget windows already reach them (the map's *Spending styles* row).
- No change to how the essentials pass, the relief line or the date route's essentials date work.
- No per-future inflation is added to the engine. The skip uses the run's expected inflation (KTD5).
- Considered and not built: a rule-pass retry or recovery mode beyond R16's unread reading. Evidence that would change it: a rule pass failing on a dev seed.

#### Deferred to Follow-Up Work

Each is filed in `docs/backlog.md` by U10.

- The Income Lab style if/then card (`docs/research/rightcapital-ui-reference.md` section 4, item 3).
- A count of the futures a rule rescues and the futures it loses against the plan as entered.
- The rule's reading under each Stress Test bar, in the Social Security comparison and on the Winner card.
- A re-key of the headline, the date and the solver's ranking to the rule. This is Briggsy's D1 call; the council row's dissent says what would flip it.
- A one-person dev seed: every seed is a couple today, so no rule seed can show a single household.

### Sources

- The council's verdict: `docs/council-log.md`, the 2026-12-10 row (`wf_1ab54062-e39`).
- RightCapital's rules, defaults, screens and charts: `docs/research/rightcapital-spending-strategies.md`.
- The register: `docs/backlog.md`, *The "just the essentials" odds assume living on essentials from today…* and the CLOSED *The relief line's trim note reads as trimming when needed…* (the measurements and both ⚑ NEGATIVE blocks).
- The closest built precedents: `docs/plans/features/engine-stresses-build-spec.md` (presence-keyed constructs through one helper both loops call) and the `FloorTrack` pass (`src/shared/model.ts`, `src/engine/simulate.ts`).
- Insights this plan leans on (`docs/insights/`): 014, 056, 093, 141, 150, 151, 163, 164, 167, 173, 176, 192, 196, 203, 205, 211, 212.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **`spendingRule` is a presence-keyed key on `SimulationParams`, and the params carry every number.** Intake writes no key at all when no style is chosen (never `undefined`, never a neutral object: `scripts/engine-sweep/record.ts` digests a present key). The engine reads no default: the saved style holds every setting, so a default that later moves cannot move a saved plan. Rejected: defaults read at run time, which would need a staleness exposure the day one changes.
- KTD2. **One module, `src/engine/spendingRule.ts`, owns the rule, and each loop calls it at two points.** The spine's loop (`runDecumulation`, `src/engine/decumulation.ts`) and the overlay's (`runTaxAwareDecumulation`, `src/engine/taxOverlay.ts`) each read the year's net withdrawal in exactly one place. On a rule pass that read becomes the module's figure for the year; with no rule the loop keeps its literal `netWithdrawals[t]` read, with no helper call and no new local in the arithmetic (insight 093). After the year settles, each loop hands the module the year's watched rate and return, which set next year's state. The pattern is `stockDropAt` / `droppedState`. New arguments are appended after `stockShocks`, never inserted.
- KTD3. **The rule's year is the as-entered year plus a delta.** `cashTermsForYear` (`src/engine/simulate.ts`) gains observation fields as extra locals, never a re-expression of `spending` or `essentialsSpending`: the net before its clamp at 0, the year's living spending `L` (spending less loans and held out-of-pocket medical), and the dollars a cut may take `X` (the extras under a budget; spending less the hold figure without one). With multiplier `m`, the rule's spending is the entered spending plus `max(−X, (m − 1) × L)`, and the rule's net is the pre-clamp net plus that delta, clamped at 0. A multiplier of exactly 1 adds an exact 0, so a rule that cannot fire reproduces the entered pass byte for byte (the degenerate golden, R27). Rejected: scaling the assembled withdrawal vector, which is already netted against income and clamped.
- KTD4. **Both rules are a multiplier `m` on `L` with per-future state.** Guardrails: `m` starts at 1 in the start year (R5a); after each settled year before the age (R5g) a rate more than the upper share above the starting rate multiplies next year's `m` by one minus the cut, and a rate more than the lower share below multiplies it by one plus the raise; a strict "more than" on both. Floor and Ceiling: `m` is the starting rate times the year's opening savings over the start year's `L`, held between one minus the floor share and one plus the ceiling share. Savings at a year's opening is `totalValue(state)` after any market drop, which includes the HSA and any inherited IRA.
- KTD5. **The skip reads a nominal return in a real-dollar engine through one named inflation figure.** The engine's returns are real and it holds no per-future inflation. The year's portfolio return is the growth both loops already apply (the target-weight blend of the year's stock and bond returns); in a `stockShocks` year the opening drop is folded in (R5h). The skip fires when that real return is at or below `1/(1 + i) − 1`, with `i` the run's `market.inflation.mean` plus any `inflationShift`, the same figure `shockYearRealStock` uses. A skip multiplies `m` by `1/(1 + i)`. Rejected: triggering on a real return at or below zero, which would fire whenever the nominal return is under about 3%, far more often than RightCapital's rule.
- KTD6. **The rule's run is one more pass on the same futures, and only the rule's reading can fail with it.** `simulate` runs it after the full pass and the essentials pass, sharing their draws, deaths and tax inputs. The rule's own inputs are spread into its own call, never into the shared `taxInputs` object (which would make the entered pass react). With a budget it is a third pass. A throw or a non-finite result inside it is caught on its own: the result carries the rule as unread with a reason, and the entered answer stands (R16). Rejected: the `FloorTrack` failure shape, where one catch makes the whole candidate infeasible.
- KTD7. **The result is `Distribution.rule`, appended after `floor` and absent without a rule.** It carries the rule pass's survival fraction and per-path depletion years, and per-path observations sized for R13: the lowest ratio of the rule's spending to the entered spending and that year's two dollar figures, the ratio at the named late age, and counts of cuts, raises, skips and cuts after a death. U4 may trim or add a field before any screen reads one. The wire (`src/engine/engineProtocol.ts`, `engineWire.ts`, the worker's transfer list) enumerates each field by hand. The `horizon <= 0` branch fills the rule's arrays as it fills the floor's.
- KTD8. **The ledger gains a `'rule'` track whose rows carry what the rule did.** `ledgerTrack` becomes `'full' | 'floor' | 'rule'`. A rule-track row carries, as keys present only on that track: the spending taken, the spending as entered, the watched rate, the year's bounds (the two rails, or the floor and the ceiling in dollars) and the year's events. Today a row's spending is joined after the loop from the as-entered cash terms; on the rule track the loop's own figure is the row's. The table lanes (`src/ui/workbench/tableRun.ts`) gain a rule lane read only by R20 and R21's charts, so no surface pairs rule rows with plan-as-entered figures (insight 056). The ledger refuses a market-drop run today; the rule lane inherits that.
- KTD9. **The watched rate is one function over a year's row fields, and a test pins the loop to it.** The function (dollars drawn from the three account kinds, the HSA's spending and an inherited IRA's spent part, over the opening total) is what `src/ui/screens/retirement/analysisRuns.ts` computes today. It moves to one shared home, the existing chart and the rule's chart both read it, and a test holds every rule-track row's `watchedRate` equal to it (R29). On the overlay-free spine the rate is the year's net withdrawal over the opening total.
- KTD10. **The date route reads a third curve; the solver, the spend solve and the Roth preview never see the rule.** Date candidates keep the key, so each candidate's one call yields the rule's survival beside the entered one and the rule's date is the stop that clears the same bar on the rule's curve. `passesPerCandidate` (`src/engine/dateSearchProfile.ts`) becomes `1 | 2 | 3` and its two test pins move with it. `buildSolveRequest` (`src/intake/solveDispatch.ts`), the spend solve's builder and the Roth two-arm preview strip the key, so `solverRunFingerprint` and `SOLVER_CODE_VERSION` do not move and choosing a style never marks a saved recommendation out of date. Stress Test's copies and the Social Security comparison strip it too (R23).
- KTD11. **The saved plan takes one schema step for the style and the tray lever together.** `draft.spendingRule` (the style, every setting, and the hold figure) and the new what-if lever kind land in one step from the current version to the next (14 to 15 if this lands before the early-withdrawal plan, which words its own step the same way). The loans step `86c96e0bf` is the template; the floor is raised in its own later commit, and the old-copy refusal is proven on the step's parent (insights 150, 151). The lever carries the whole style record with a none choice, the Roth lever's shape (insight 167). The style stores an age, never a calendar year.
- KTD12. **The defaults live in `src/engine/constants/spendingRuleDefaults.ts`, read by intake only.** It follows `yieldTable.ts`: a cited snapshot that is not law, with its own shape test in `src/engine/constants/__tests__/constants.shape.test.ts`. The values are too common (80, 0.2, 0.1, 0.15) for the inlined-value grep, so the shape test pins them by key. The codec's allowed ranges live in `src/shared/spendingBounds.ts`, because the shared layer cannot import the engine. `docs/architecture.md` §8's "engine-consumed only" sentence is amended in U10 to name this second non-law module.
- KTD13. **The hold figure is asked in the spending figure's own frame and follows it.** It includes out-of-pocket medical and excludes loans, as the spending figure does. In a survivor year it steps down through the same function the spending does (`budgetlessSurvivorSpending`), so the cuttable share keeps its proportion. The drawer refuses a figure above the spending or below the entered out-of-pocket medical. `applyStress`'s out-of-pocket writer (`src/intake/stress.ts`) raises it by the same dollars it raises the spending, or stressed medical would become dollars a rule can cut.
- KTD14. **A missing hold figure is refused where the household chooses, never as a missing fact.** It never joins `missingRequiredFacts` (which would withhold the entered answer, R8). The drawer's Save refuses a style without it. On a plan with no budget and no saved hold figure, the tray's select shows the two rules as unavailable with a line pointing at the Living expenses drawer. One predicate, in the style of `budgetOopOwed`, is the only reader of "is the hold figure answered"; no code reads it as `?? 0` or `?? spending` (insight 212).
- KTD15. **The engine is built and fixtured first, measured second, and worded third.** U1 to U3 land the construct with no caller a household can reach, U4 measures through the real engine, and every string, seat and chart waits on U4. The council asked for measurement before words, and a measurement before the construct exists would need a replay that cannot run the tax loop, where every budget seed lives. A reading U4 finds rosy stops the build (stop condition 3) and its fixtures are re-derived.
- KTD16. **A style-only what-if replaces the "both read" line.** Where two rings print the same count and their styles differ, the difference line gives way to a line pointing at the two rule rows, the `floorUnread` precedent in `src/ui/workbench/railChrome.ts`.

### High-Level Technical Design

One future's year on the rule's pass, and where the two calls into the rule's module sit:

```mermaid
flowchart TB
  A[cashTermsForYear: entered spending, pre-clamp net, living L, cuttable X] --> B{rule pass, and the rule has started?}
  B -->|no| C[net = netWithdrawals t, the literal read]
  B -->|yes| D[call 1: multiplier m for the year]
  D --> E[delta = max of -X and m-1 times L]
  E --> F[net = max of 0 and pre-clamp net + delta]
  C --> G[the loop's year: tax, premiums, draws, growth]
  F --> G
  G --> H[call 2: the year's watched rate and return]
  H --> I{Guardrails: before the age, rate past a rail?}
  I -->|above the upper| J[next m times 1 - cut]
  I -->|below the lower| K[next m times 1 + raise]
  H --> L{skip on, nominal return at or below zero?}
  L -->|yes| M[next m times 1 over 1 + i]
  H --> N[ledger row and per-path observations]
```

The passes of one `simulate` call, all on one set of draws and deaths:

```mermaid
flowchart TB
  S[one set of market draws and lifespans] --> P1[full pass: the plan as entered]
  S --> P2[essentials pass: only with a budget]
  S --> P3[rule pass: only with a style]
  P1 --> O1[headline, date key, solver's Tier 1]
  P2 --> O2[the relief line, the essentials date]
  P3 --> O3[Distribution.rule: the rule row, the rule's date, the charts]
  P3 -. a failure here .-> U[rule unread, with its reason]
```

### Assumptions

These are the pilot's bets, not confirmed by Briggsy or ruled by the council. Each is small, reversible, and named where it lands.

- The pilot's rows of R5 (R5d's premiums, R5f's typed rate, R5g, R5i, R5j, R5k).
- A kept what-if's row in the plan list names its style, so two what-ifs that differ only by style do not look the same (U9).
- The tray shows the two rules as unavailable on a plan with no budget and no saved hold figure, rather than carrying the question itself (KTD14).
- The Cash Flows year table stays on the plan as entered, and Retirement Details' two charts are the only year-by-year view of a rule (KTD8).
- New rule seeds are added to the dev seeds, and the one-frame law is not assumed to hold on them until measured (insight 192; U7).

### Risks

| Risk | Mitigation |
|---|---|
| A new argument or local changes the bytes of a run with no rule | KTD2 and KTD3's absent-path rules; U2's tests compare the entered and essentials passes with a rule present against the same passes without one, vector by vector; stop condition 2 |
| The rule row and four facts do not fit Probability's first frame, which has about one line to spare on its tightest seed | U7 opens by measuring candidate seats on a rule seed at 1440×731 on Windows and on CI before any words; stop condition 5 |
| A fourth intro line on the date route pushes every Analysis tab's chart handle past the window (the chart height was set by a three-line intro) | U7 measures the date seeds with the rule's date line planted, and names the tabs it re-measures |
| The rule's pass adds about half again to a budget plan's run time, and doubles a plan without one, on every date candidate | U4 times a headline run and a date sweep with and without a style; a sweep that leaves the worker's budget goes to the pilot as a finding before U5 |
| The skipped raise erodes spending in the typical future far more than a reader expects | U4 measures it; R13's first fact exists to show it; the drawer's skip box is the household's to uncheck (R4) |
| A cut lowers income enough to change a marketplace discount or a Medicare surcharge, so a rule future fails that the entered one survives | No law says the rule's count is the higher one (R14); U4 lists every seed where it is lower |
| A steady future fires no rule, so a chart shows nothing happening | R22's words say so; U4 records which futures fire |
| The early-withdrawal plan takes the same schema number | KTD11 words the step as the current version plus one |

### Sequencing

U1, U2, U3 (the engine, no caller a household can reach), then U4 (the measurement). U5 (the saved plan and intake) may start beside U4 but writes no household-facing string. U6 to U9 wait on U4. U10 and U11 close.

---

## Implementation Units

| Unit | Title | Key files | Depends on |
|---|---|---|---|
| U1 | The rule's module and the year's new observations | `src/engine/spendingRule.ts`, `src/engine/simulate.ts` | none |
| U2 | The rule's pass through both loops, and its result | `src/engine/decumulation.ts`, `src/engine/taxOverlay.ts`, `src/engine/simulate.ts`, `src/shared/model.ts` | U1 |
| U3 | The rule's ledger track, the date route's third curve, and the strips | `src/engine/simulate.ts`, `src/engine/dateSearch.ts`, `src/intake/solveDispatch.ts` | U2 |
| U4 | The measurement | `scripts/measure-spending-rule.ts`, `docs/decisions/spending-rule-measure.md` | U3 |
| U5 | The saved style, its defaults and the params | `src/shared/model.ts`, `src/shared/scenarioCodec.ts`, `src/intake/intakeMap.ts` | U3 |
| U6 | Choosing a style: the drawer, the Goals card and the tray | `src/ui/screens/profile/drawers/ExpensesDrawers.tsx`, `src/ui/screens/retirement/ActionItemsTray.tsx` | U4, U5 |
| U7 | The rule's row, its facts and the rule's date | `src/ui/screens/retirement/probabilityView.ts`, `src/ui/ringReading.ts` | U4, U5 |
| U8 | Retirement Details' two charts | `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/workbench/tableRun.ts` | U4, U5 |
| U9 | The other screens' lines and the methodology row | `src/ui/copy.ts`, `src/engine/reference/methodology.ts` | U7 |
| U10 | The Caddie pre-walk, the docs and the register | `docs/` | U6 to U9 |
| U11 | The whole-file review and `/distill` | none | U10 |

### U1. The rule's module and the year's new observations

- **Goal:** the rule exists as pure arithmetic with hand-derived fixtures, and a path-year exposes the pieces a rule needs, with no caller yet.
- **Requirements:** R1, R2, R5a to R5k, R6, R7, R27.
- **Dependencies:** none.
- **Files:** `src/engine/spendingRule.ts` (new), `src/engine/simulate.ts` (`cashTermsForYear`), `src/shared/model.ts` (the rule's types), `src/engine/__tests__/spendingRule.test.ts` (new), `src/engine/__tests__/` (the existing `cashTermsForYear` test file).
- **Approach:**
  1. Type the rule on the shared model: a style tag, Guardrails' settings (the age and whose it is, two trigger shares, two step sizes, the skip flag, the starting rate as calculated or a number), Floor and Ceiling's two shares, and for a plan with no budget the hold figure. Shares are stored as fractions (insight 188).
  2. Write the module as a state machine per future: an opening state, the multiplier for a year (KTD4), and the settle step (KTD4, KTD5, R5f, R5j). It reads no clock and no entropy.
  3. Add KTD3's three observation fields to `cashTermsForYear`'s return, as extra locals beside the untouched expressions. Under a budget `X` is the year's `r × discretionary` term including rated extras; without one it is the spending less the hold figure, each stepped by the survivor function (KTD13).
- **Execution note:** write the hand fixtures first; each test's comment carries its arithmetic.
- **Patterns to follow:** `stockDropAt` and `droppedState` in `src/engine/decumulation.ts` (a small pure helper both loops call); `src/engine/__tests__/marketShock.test.ts` for hand-worked fixtures.
- **Test scenarios:**
  - RightCapital's worked Floor and Ceiling example: a starting $70,000 on $2,000,000 gives a rate of 3.5%; openings of $2,100,000, $1,650,000 and $2,500,000 give $73,500, $59,500 and $84,000 (RightCapital's own figures).
  - Guardrails, a hand sequence: $80,000 on $2,000,000 is a starting rate of 4%, rails at 4.8% and 3.2%. A year at 5.0% makes the next year $72,000. A later year at 3.0% makes the next year $79,200.
  - A rate of exactly 4.8% fires nothing (strictly more than).
  - The skip: with `i` at 3%, a year whose nominal return is exactly zero makes the next year's $80,000 into $77,669.90; a year a hair above zero does not.
  - A skip and a cut in one year multiply: $80,000 × 0.9 / 1.03.
  - The age: in the year the first person turns 80 and after, a rate past a rail fires nothing, and the skip still fires.
  - Essentials hold: living spending of $80,000 with $5,000 of extras under a 10% cut asks for $75,000, and the year's event says it was held at essentials.
  - A raise leaves fixed dollars alone: with $12,000 of loans and $4,000 of medical beside $80,000 of living spending, a 10% raise adds $8,000.
  - A multiplier of exactly 1 gives a delta that is exactly 0.
  - The first death: the calculated starting rate is set again from that year, that year fires nothing, and a cut the year after is tagged as following a death. A typed rate is not reset.
  - Before the start year the rule is inert. A worker who dies before retiring makes the start year and the reset year the same year.
  - Floor and Ceiling at a death: the multiplier is unchanged by the lost income.
  - The new observation fields on a budget fixture and a no-budget fixture, each in a both-alive year and a survivor year, against hand values; every field `cashTermsForYear` returned before is unchanged.
- **Verification:** the new test file passes; typecheck and lint pass; the commit says `engine identity: predicts none`.

### U2. The rule's pass through both loops, and its result

- **Goal:** `simulate` runs the rule's pass on the same futures and returns `Distribution.rule`, and a run with no rule is unchanged.
- **Requirements:** R3, R15, R16, R25, R26, R27, R28.
- **Dependencies:** U1.
- **Files:** `src/engine/decumulation.ts`, `src/engine/taxOverlay.ts`, `src/engine/simulate.ts` (the path loop, `validateParams`, the `horizon <= 0` branch), `src/shared/model.ts` (`SimulationParams.spendingRule`, `Distribution.rule`), `src/engine/engineProtocol.ts`, `src/engine/engineWire.ts`, `src/engine/engine.worker.ts`, `src/engine/__tests__/spendingRulePass.test.ts` (new), the existing wire and worker tests.
- **Approach:**
  1. Thread the rule into each loop as KTD2 says: the one read of the year's net, and the settle call after the year's growth. In the overlay the watched rate's numerator is the year's gross withdrawal plus its HSA spending (KTD9).
  2. Add the third pass to `simulate` (KTD6), with its own catch, its own sink for KTD7's per-path observations, and the rule's inputs spread into its own call only.
  3. Add `validateParams` arms for R28's incoherent rules.
  4. Carry `Distribution.rule` over the wire, field by field.
- **Execution note:** write the byte-identity tests and the degenerate golden before the wiring.
- **Patterns to follow:** the essentials pass in `simulate` (how a second pass shares draws and inputs); `stockShocks` (declared on the params, validated, threaded to both loops, appended last); `decisionSurfaceIdentical` in `src/engine/validation/rankingStability.ts` for comparing passes vector by vector.
- **Test scenarios:**
  - The degenerate golden: a rule that cannot fire (Guardrails with no skip and rails no future reaches) gives a rule pass equal to the entered pass on every vector, byte for byte.
  - With a rule present, the entered pass and the essentials pass equal the same run's passes without the rule, on every vector the decision reads and on `floor`.
  - RightCapital's worked example through `runDecumulation`, with fixed returns chosen by hand so the openings land on $2,100,000, $1,650,000 and $2,500,000.
  - The same hand sequence through `runTaxAwareDecumulation` on an all-Roth household with no Medicare, which runs the spine's arithmetic: both loops agree to the dollar.
  - U1's Guardrails sequence through both loops, the crossing years included: the cut year, the raise year, the age year, a death year, and the quiet fields in each (insight 014).
  - A `stockShocks` year fires the skip in the following year.
  - No draw is consumed: the draws after a run with a rule equal the draws after the same run without.
  - A planted throw inside the rule's pass leaves the entered result intact and marks the rule unread with its reason; the candidate is not infeasible.
  - Each `validateParams` arm, seen red once.
  - `horizon <= 0` with a rule fills the rule's arrays.
  - The wire round trip keeps every `rule` field, and a result without a rule has no `rule` key.
- **Verification:** the tests pass; typecheck and lint pass; the commit says `engine identity: predicts none`.

### U3. The rule's ledger track, the date route's third curve, and the strips

- **Goal:** a year-by-year row can show what the rule did, the date route yields the rule's date, and no run that must stay as entered carries the rule.
- **Requirements:** R10, R12, R23, R26, R29.
- **Dependencies:** U2.
- **Files:** `src/engine/simulate.ts` (the ledger), `src/shared/model.ts` (the row's rule-track keys), `src/engine/dateSearch.ts`, `src/engine/dateSearchProfile.ts`, `src/intake/solveDispatch.ts`, the spend solve's and the Roth preview's request builders in `src/intake`, `src/intake/stress.ts`, the shared home of the watched-rate function (KTD9), `src/ui/screens/retirement/analysisRuns.ts`, their test files, `src/engine/__tests__/budgetTwoTrack.test.ts` and the worker test that pin `passesPerCandidate`.
- **Approach:**
  1. Add the `'rule'` ledger track and its keys (KTD8).
  2. Move the watched-rate function to its shared home and point the existing chart at it (KTD9).
  3. Give each date candidate's result the rule's survival, and the date outcome the rule's date, present only with a rule (KTD10).
  4. Strip the key in the four builders KTD10 names and in Stress Test's copies.
- **Patterns to follow:** `ledgerTrack: 'floor'` end to end (`simulate`, `engineProtocol.ts`, `tableRun.ts`); the essentials date on the date route.
- **Test scenarios:**
  - On a rule-track run every row's `watchedRate` equals the shared function over that row's own fields, on a budget fixture, a no-budget fixture and one with an HSA.
  - A rule-track row's spending taken equals the loop's figure in a cut year, a raise year and a held year; its events match U1's sequence.
  - A full-track or floor-track row has none of the rule-track keys.
  - The entered date and every entered candidate figure are unchanged with a rule present.
  - The rule's date is the stop whose rule curve clears the bar: on a hand fixture where the rule's cuts rescue one more stop, the rule's date is one year earlier than the entered date.
  - `passesPerCandidate` reads 1 with no budget and no rule, 2 with one of them, 3 with both.
  - `buildSolveRequest` on a plan with a style returns a request with no `spendingRule`, and its fingerprint equals the same plan's without the style.
  - The spend solve's request, the Roth preview's two arms and a stress copy carry no `spendingRule`.
- **Verification:** the tests pass; typecheck and lint pass; the commit says `engine identity: predicts none`.

### U4. The measurement

- **Goal:** every figure the words, the seats and the readings depend on is measured through the real engine and committed.
- **Requirements:** R5, R13, R14.
- **Dependencies:** U3.
- **Files:** `scripts/measure-spending-rule.ts` (new, committed, writes nothing), `docs/decisions/spending-rule-measure.md` (new: the tables and what each decides).
- **Approach:** the script builds each dev seed's params through the app's own calls, adds a rule, and runs `simulate`. It covers the budget seeds and the no-budget seeds, retired and still working, at each rule's defaults, and prints:
  1. How often the skip fires per future, and how often a 10% cut and a raise fire.
  2. The typical future's spending against the plan at ages 80 and 90, with the skip on and off.
  3. Whether the steady future and each rough future fire any rule.
  4. Each seed's entered count beside the rule's, with every seed where the rule's is lower listed.
  5. The share of each budget seed's spending a cut can reach.
  6. The lowest year's two dollar figures at the 1-in-10 future, over all futures and over the futures that last.
  7. Cuts in the year after a death, with R5f's reset and (from the entered run's rows) what would fire without it.
  8. Which way each of R5's readings pushes the rule's count: a typed starting rate equal to the steady future's against the calculated one (R5b); the skip on against off (R5c); the first person's age against the second's (R5g); and from the entered run's rows, how often the rate would cross a rail with premiums counted and without (R5d).
  9. The time of a headline run and of a date sweep, with and without a rule.
- **Patterns to follow:** `scripts/measure-one-future.ts` and its record `docs/decisions/workbench-one-future.md`.
- **Test scenarios:** Test expectation: none -- the script changes no behavior; its record is the deliverable.
- **Verification:** the record holds all nine tables with the commit they were run at; each of R13's four facts has a measured example on at least one budget seed and one no-budget seed; stop condition 3 is judged and the judgment is written in the record.

### U5. The saved style, its defaults and the params

- **Goal:** a plan can hold a style, and intake turns it into the engine's rule, with nothing written for a plan that has none.
- **Requirements:** R3, R4, R8, R19, R26, R28.
- **Dependencies:** U3.
- **Files:** `src/shared/model.ts`, `src/shared/scenarioCodec.ts`, `src/shared/stableIds.ts`, `src/shared/spendingBounds.ts` (new), `src/engine/constants/spendingRuleDefaults.ts` (new), `src/engine/constants/__tests__/constants.shape.test.ts`, `src/intake/intakeMap.ts`, `src/intake/whatIf.ts`, `src/intake/stress.ts`, `src/intake/steps.ts`, `src/ui/assumptionRegistry.ts`, `src/ui/workbench/factRegistry.ts`, `src/ui/devSeeds.ts`, their test files.
- **Approach:**
  1. The schema step (KTD11): the field, the lever kind, the codec's arms and ranges, the refusal of an older label that carries the field, the pin at the new version. The floor is raised in its own commit after.
  2. The defaults module and its shape test (KTD12).
  3. `intakeMap` spreads `spendingRule` only when a style is chosen and, on a plan with no budget, only when the hold figure is answered (KTD1, KTD14).
  4. The hold figure's predicate, its drawer-side validation rule and the out-of-pocket stress (KTD13, KTD14).
  5. Rule seeds for the dev list: a retired budget couple on Guardrails, a retired couple with no budget on Floor and Ceiling with a hold figure, and a still-working budget couple on Guardrails.
- **Patterns to follow:** the loans step `86c96e0bf` and its floor commit `1dd1b5b7d`; `yieldTable.ts` and its shape test; the line plan's presence-keyed spread in `intakeMap.ts`; `budgetOopOwed` in `src/budget/budgetToSpending.ts`.
- **Test scenarios:**
  - A plan with no style builds params with no `spendingRule` key, and every existing seed's params are unchanged key for key.
  - Each style builds the rule with every saved setting; a setting the household changed reaches the engine.
  - A no-budget plan with a style and a blank hold figure builds params with no rule and no missing fact, and the predicate reads not answered.
  - The codec round-trips each style; a share outside its range, a floor above the ceiling and a hold figure above the spending are each refused.
  - The old-copy proof, run on the step's parent: a copy at the old version refuses a save that carries the field.
  - The out-of-pocket stress on a no-budget plan with a style raises the hold figure by the dollars it raises the spending.
  - The tray lever applies a style to a copy and a none choice removes it; a kept what-if round-trips it.
  - The defaults' shape test pins each value to its key and its citation.
- **Verification:** the tests pass; typecheck and lint pass. The schema commit and the floor commit carry no identity line unless they change `intakeMap` code; the `intakeMap` commit says `engine identity: predicts none; the three rule seeds are new keys, not compared`.

### U6. Choosing a style: the drawer, the Goals card and the tray

- **Goal:** the household can choose, edit and try a style.
- **Requirements:** R4, R8, R9, R17, R18.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/screens/profile/drawers/ExpensesDrawers.tsx`, `src/ui/screens/profile/drawers/expensesFields.ts`, `src/ui/screens/profile/profileView.ts`, `src/ui/screens/retirement/ActionItemsTray.tsx`, `src/ui/screens/retirement/trayView.ts`, `src/ui/copy.ts`, their test files, `e2e/rc-screens.spec.ts`, `e2e/csp.spec.ts`.
- **Approach:**
  1. Load `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  2. The drawer: a choice group for the style under the spending fields; the chosen style's fieldset, its legend the rule's sentence and each input labelled with its whole clause; the hold question for a plan with no budget. Fields revealed by a choice appear at once and focus stays on the choice.
  3. The Goals card's value names the style.
  4. The tray's select, with KTD14's unavailable state.
- **Patterns to follow:** the `form.approach` choice group and its conditional fields in `ExpensesDrawers.tsx`; the newest select row in the tray and its fit arms; the kit's fieldset, number and percent inputs.
- **Test scenarios:**
  - Choosing Guardrails shows its fieldset with RightCapital's defaults; changing a value and saving writes it to the draft.
  - On a plan with no budget, Save with a blank hold figure is refused with the reason by the field; with a budget the question does not appear.
  - Choosing keeps pace with inflation removes the style from the draft.
  - Each input has an accessible name that reads as its clause, and the fieldset's legend is announced.
  - The tray's select applies a style to the what-if; on a no-budget plan with no hold figure both rules are unavailable and the line points at the drawer.
  - The CSP arm opens the drawer with a style chosen and the tray's select, with no violation.
- **Verification:** the tests pass; the fit arms that read the drawer and the tray pass on Windows (`-g`, alone); the drawer and the tray are seen working in a real browser at laptop and phone sizes.

### U7. The rule's row, its facts and the rule's date

- **Goal:** the rule's reading sits beside the headline with its measured facts, on both routes.
- **Requirements:** R9, R11, R12, R13, R14, R16, R18.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/ruleFacts.ts` (new: the pure reduction from `Distribution.rule` to R13's facts), `src/ui/screens/retirement/probabilityView.ts`, `src/ui/screens/retirement/Probability.tsx`, `src/ui/ringReading.ts`, `src/ui/screens/dashboard/snapshotView.ts`, `src/ui/workbench/pinnedLines.ts`, `src/ui/workbench/railChrome.ts`, `src/ui/shell/Shell.tsx` (the announcer), `src/ui/copy.ts`, `src/ui/__tests__/copyGuard.test.ts`, their test files, `e2e/rc-screens.spec.ts`.
- **Approach:**
  1. Measure the seat first, before any words: plant the widest plausible row and facts on each rule seed and read the first frame at 1440×731 on Windows and on CI, and the date seeds with a fourth intro line. Candidates: the facts inside the row block, in the shared notes under both halves, or in the key-figure column. Record the readings and the choice in `docs/decisions/spending-rule-measure.md`.
  2. The facts module takes the futures it counts as an argument, and each fact's label names them (insights 141, 176).
  3. On the retired route the row joins the headline's row block, so it fades with it. On the date route the rule's date joins the intro at the four places the essentials date line prints.
  4. One polite announcement when the rule's reading lands, from the Shell's status region, which sits outside the busy veil.
  5. The unread state (R16) and the style-only what-if's line (KTD16).
  6. The words, from U4's figures: R13's four facts, R14's rules, and "on your own by" for a cut that follows a death, never the word death in a survivor key (`docs/landmines.md`, the survivor keys' lexicon).
- **Patterns to follow:** the essentials relief line end to end (`src/ui/twoTier.ts`, its caption, its gates); `floorLineText` and its four call sites; `floorUnread` in `railChrome.ts`; the spend figure's one announcement in `Shell.tsx`.
- **Test scenarios:**
  - Each fact against a small hand-built `Distribution.rule`: the typical future's ratio, the 10% cut count, the 1-in-10 deepest year's two figures over all futures, the run-outs, the after-death cuts counted apart.
  - A rule whose count is lower than the plan's prints the raises-cost-odds sentence, and no template prints "safer" or a count of zero as "about 0".
  - The row is in the faded block while a run is in flight, and its seat holds while a style is chosen and no reading has landed.
  - A plan with no style renders no row and reserves nothing.
  - The rule unread renders its reason and leaves the headline as it was.
  - A style-only what-if with equal counts shows KTD16's line, never "both read".
  - The date route prints both dates, each named, at all four places; a plan with no style prints none.
  - One announcement on landing, none on a re-render.
  - `copyGuard` samples for every new slot.
- **Verification:** the tests pass; the fit arms that read Probability, the Snapshot and the date route's intro pass on Windows (`-g`, alone) and on CI; each rule seed's row is seen in a real browser at laptop and phone sizes.

### U8. Retirement Details' two charts

- **Goal:** each rule's chart shows, year by year in one chosen future, what the rule did.
- **Requirements:** R20, R21, R22, R29.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/workbench/tableRun.ts` (the rule lane), `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/screens/retirement/RetirementDetails.tsx`, `src/viz/charts/` (the two options builders and the end-label seat), `src/ui/copy.ts`, their test files, `e2e/chart-text.spec.ts`, `e2e/hcTextAudit.ts`'s pairs table.
- **Approach:**
  1. Load `dataviz`, `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  2. The rule lane runs the chosen future on the `'rule'` ledger track. The chart menu offers a rule's chart only when that style is chosen.
  3. Guardrails: the watched-rate bars with the two rails from the row's own fields, beside the living spending as an area with the plan as entered as a dashed line. Floor and Ceiling: the living spending with the two bounds, and the total at the right.
  4. The rails stop at the age, so their labels cannot sit at the plot's right edge: seat each where the marks audit passes.
  5. A cut and a raise year each carry a shape; a skip is the gap to the dashed line and carries no mark. Every chart has a text description, and a future in which nothing fired says so.
  6. Every series is drawn with animation off.
- **Patterns to follow:** the existing withdrawal-rate chart; the newest chart with a dashed comparison line; `seatEndLabels` and `endLabelReserveFor` in `src/viz/charts/stackedAreasOptions.ts`; the pairs table rows and the chart-text arms.
- **Test scenarios:**
  - On a rule-lane fixture with a cut, a raise and a held year, the view model's series equal the rows' own fields (no figure re-derived in the UI).
  - The rails end at the age; the bounds run every year.
  - A future with no event yields the nothing-fired sentence and no marks.
  - The chart menu lists a rule's chart only with that style chosen.
  - The chart-text arms at phone and at his window: every required word present, visible and unclipped, every mark inside the frame, no label over a mark.
  - Each new pairing has its row in the pairs table and passes the colour-blind probe.
- **Verification:** the tests pass; the chart-text arms for Retirement Details pass on Windows (`-g`, alone) and on CI; both charts are seen in a real browser at laptop and phone sizes on a rule seed, in a steady and a rough future.

### U9. The other screens' lines and the methodology row

- **Goal:** every screen that stays on the plan as entered says so when a style is chosen, and the method is written down.
- **Requirements:** R23, R24.
- **Dependencies:** U7.
- **Files:** `src/ui/screens/retirement/stressView.ts`, `src/ui/screens/retirement/socialSecurityView.ts`, `src/ui/screens/tax/strategiesView.ts`, `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/screens/retirement/planListView.ts`, `src/engine/reference/methodology.ts`, `src/ui/copy.ts`, their test files.
- **Approach:** one line per screen, shown only with a style chosen, in a slot each screen already has for a standing note; the plan list's kept what-if rows name their style; the methodology row states both rules and names each of R5's readings as B9's.
- **Test scenarios:**
  - Each of the four screens shows its line with a style chosen and nothing without.
  - Two kept what-ifs that differ only by style have different rows in the plan list.
  - The methodology row lists every R5 reading.
- **Verification:** the tests pass; the fit arms that read each changed slot pass on Windows (`-g`, alone).

### U10. The Caddie pre-walk, the docs and the register

- **Goal:** the changed surfaces are cold-read, and every doc that describes them is true.
- **Requirements:** all (the record of them).
- **Dependencies:** U6 to U9.
- **Files:** `docs/caddie/cold-read-log.md`, `docs/plans/rightcapital-map.md`, `docs/roadmap.md`, `docs/architecture.md`, `docs/backlog.md`, `docs/plans/features/README.md`, `docs/plans/6-rightcapital-ui-plan.md`, `docs/research/rightcapital-ui-reference.md`, `docs/glossary.md`, `e2e/caddie-walk.spec.ts`.
- **Approach:**
  1. The Caddie pre-walk of the drawer with each style chosen, the tray's select, the rule row on both routes, and both charts. The harness visits addresses, so each state behind a choice is named in its extras and proven present in the bundle (insight 196). The chaired card ships.
  2. The map's item 9 note and its *Spending styles* row; the roadmap's You-Are-Here row; `docs/architecture.md`'s overlay contract for the rule's pass and §8's sentence (KTD12); the features index row; the Act 6 plan's gap row; the UI reference's two "wait for map gap 9" notes; glossary entries for the two rules and the watched rate.
  3. The register: file each item under *Deferred to Follow-Up Work*; add a rider to *The "just the essentials" odds…* that its prescription (1) is discharged (the council row and the built construct) and its prescription (2) stays Briggsy's; correct the header's open count.
- **Test scenarios:** Test expectation: none -- docs and a walk.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its bundle's states listed.

### U11. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U10.
- **Files:** none planned.
- **Approach:** the `ultramode-code-review` skill over every file the build touched, an adversary among the seats and every finding verified against source before it is acted on; then `/distill`.
- **Test scenarios:** Test expectation: none -- review.
- **Verification:** the review's commit names its seats and its findings; the distill commit names the insights it wrote.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` | the change and what it reaches |
| A commit that changes `src/engine` or `intakeMap` code | its message carries `engine identity: predicts …` | the weekly run has a prediction to read against |
| A doc or a cited line moved | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` | citations still resolve |
| A copy slot added or moved | its `copyGuard` sample, and the fit arms that read the slot (`pnpm verify:fit -g <arm>`, on Windows, alone) | the slot's words and its frame |
| A chart added or changed | the chart-text arms for that chart (`-g`, alone) | the chart-text contract (`docs/architecture.md` §12) |
| After each push | the CI runs for the full sha, both workflows | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | every existing key IDENTICAL; the rule seeds new, not compared |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

## Definition of Done

- Every requirement R1 to R29 is met by a unit whose tests pass on CI.
- A plan with no style is byte-identical to today: the Monday identity run after U5 reads IDENTICAL on every existing key.
- `docs/decisions/spending-rule-measure.md` holds U4's nine tables and U7's seat readings, and every figure in a string traces to it.
- Each of the drawer, the tray's select, the rule row on both routes and both charts has been seen working in a real browser at laptop and phone sizes.
- The Caddie card for the changed surfaces is in the cold-read log.
- The docs U10 names are true, and the register holds the five deferred items and the rider.
- No code from an abandoned approach is left in the tree.
- The whole-file review and `/distill` have run, each leaving its commit.

## Open Questions

- His to overrule, not blocking: should the headline, the date and the solver's ranking move to the rule once a household chooses one? Default: no, as the council ruled; filed for him in U10 with what would flip it.
