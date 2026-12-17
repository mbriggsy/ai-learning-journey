---
title: The plan's own years after a run-out - Plan
type: feat
date: 2026-12-16
deepened: 2026-12-16
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
origin: docs/plans/features/after-run-out-build-spec.md
execution: code
---

# The plan's own years after a run-out - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it). Phase A is [after-run-out-build-spec.md](after-run-out-build-spec.md); units here number on from its U11, and "Phase A's KTD2" always names that file.

---

## Goal Capsule

- **Objective:** A household looking at one future in which its savings run out can read what it lives on in every year after that, to the plan's last year, in its own dollars, whether or not it has chosen a spending style.
- **Means:** the rule charts draw the later years they already hold (KTD1), the engine writes the plan's own later years beside its year table (KTD6, KTD7), and Cash Flows prints them (KTD9).
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` outrank this plan. The key figure's ruling (`docs/decisions/spending-rule-council-u8-key-figure.md`) and the register's ⚑ NEGATIVEs outrank the R-IDs. The R-IDs win on product behavior, the KTDs on mechanism, and a unit overrides neither.
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; a wording fork goes to `/council`.
- **The clock:** the Monday `engine:identity` run (2026-12-21, from `755e40bb2`) comes first when due. It reads U14's prediction line if U14 has landed.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. `ledgerRows`, or any other recorded figure of a run as entered, differs with the new field in place.
  3. A rule chart of 30 or more years cannot keep its required words unclipped and its marks apart on the phone. Take the seat to `/council`; never drop years to fit.
  4. Retirement Details' added words push a first frame past 731 px after the `notes` rung is spent. Seat them below the plot.
  5. A household the intake accepts, at its own entered balances, reaches a later year in which someone still works. Price those years (the register entry U17 files says from what) before U15 prints any.
  6. The cold read still finds a reader counting a long run of short years as a few. Take the drawing to `/council`, never to a rewording.

---

## Product Contract

### Summary

Retirement Details' rule charts draw every year past the rule's own run-out, and the sentences that tried to list those years go. The engine gives each single-future year table the years after its run-out: what came in, the tax and premiums still paid, what was left to spend, and what the year fell short by. Cash Flows' Summary, its paired form and its download print those years. Maps, Cash Flows' Accounts and Retirement Details' spending chart say where to find them. Three pages lose a clause the new rows would make false. Every other reader of the year rows stays as it is, and *Each reader, once* says why.

### Problem Frame

A single-future table stops at the year the money runs out. On `date` in the rough market that is 2056, while the plan runs to 2059. Cash Flows' last row there prints the $63,000 the year asked for, under "Spending", beside "Runs out". The year paid $57,493, and the next one pays $20,678. No page says either, and Cash Flows never says the plan goes on.

This is not rare. Over 71 dev seeds in two markets, 57 of 142 tables run out and 54 of those have later years: 1 to 26 of them, 7 in the middle. Those years pay 14% to 44% of the living spending the plan asks for, and none pays it in full. 50 of the 54 have no spending style.

On the rule charts the later years are in hand and told in a paragraph. Three rounds reworded it, and a cold reader still took "2 years leave less for living than 2061 does" as "only 2 bad years", where every year from 2035 fell short of the plan.

### Requirements

**The rule charts**

- R1. Where the rule's money runs out in the drawn future, the spending chart draws both sides to the plan's last year, each at what it paid for living.
- R2. The run-out year shows what it paid, and stays marked as the year the money ran out.
- R3. The key figure keeps its totals, both savings facts and the last year's level, and no longer lists years.
- R4. A year that leaves nothing for living says why, once.
- R5. Where the rule's later years sit under the plan's as entered on the same income, the page says the rule holds them at its last level.
- R6. The charts' spoken descriptions name the run-out year and the years after it, and each later year speaks its own figures.

**The engine's later years**

- R7. A single-future year table whose money runs out carries, for each later retired year, the year's income by source, its tax, its four premiums, its loan payments, the spending the plan asks for, the spending paid, what the year is short by, and any income left over.
- R8. The run-out year carries its spending paid and what it is short by.
- R9. Every existing figure of the run is unchanged, no market draw is added, and a table whose money lasts carries nothing new.
- R10. The later years follow the track the table records: on an essentials-only table they are the essentials pass's.
- R11. A defect in pricing them leaves every funded row in place and is said in words on Cash Flows.
- R12. A year from the run-out on in which someone still works prints its income and the words that its costs are not worked out, never a figure that leaves a cost out. A run-out that itself falls in a working year follows the same rule.

**Cash Flows and its neighbours**

- R13. Cash Flows' Summary and its download run to the plan's last year. "Spending" means what was paid in every row that prints one, the run-out row included, and what the year is short by has a column of its own.
- R14. A year that paid nothing toward spending prints 0, never a blank.
- R15. A row says in the year's notes what its figures leave out or carry over: one-time money dated in or after the run-out year, a Social Security claim still ahead, and a Medicare surcharge billed on income from the run-out year or before it.
- R16. One note under the table says what a year after the run-out counts and what it leaves out.
- R17. The paired form prints each run's later years from that run's own list.
- R18. Maps, Cash Flows' Accounts tables and Retirement Details' spending chart each say that Cash Flows' Summary shows the later years.
- R19. No page says a run's year-by-year rows stop at the run-out, since Cash Flows now prints them past it. A page that stops counting there says so of its own figures. Apart from that clause, every other reader of the year rows prints what it prints today.

**The close**

- R20. A cold read rules on whether a household now finds what a year after the run-out pays, on a plan with no style and on the rule charts.

### Acceptance Examples

- AE1. **Covers R7, R8, R13.** On `date` in the rough market, Cash Flows' 2056 row reads Spending ~57,493 and short by ~5,507. The 2057 row reads Social Security ~28,000, Spending ~20,678 and short by ~42,322. The rows run to 2059.
- AE2. **Covers R14, R15.** On the planted `mkt_claims_ahead` household in the rough market, 2031 has no income, $16,358 of premiums and $4,000 of medical. Spending reads 0, "short by" holds the year's whole spending plus the $16,358, and a note says whose claim starts in 2032.
- AE3. **Covers R1, R3.** On `budgetguardrails` saved with a typed 8% start, in the steady market, the spending chart runs from the first year to 2049 with the hatch on 2043. Guardrails ends at about $12,000 and the spending as entered at $51,500. The paragraph still closes on both totals with both savings facts.
- AE4. **Covers R11.** With a fault planted in the later years' pricing, Cash Flows' funded rows are unchanged to the cell, and the page says the years after 2056 couldn't be worked out.
- AE5. **Covers R10.** On an essentials-only table that runs out, the later years' "asked" is the essentials spending, and a table whose essentials pass lasts carries nothing even where its full pass runs out.

### Scope Boundaries

- The odds, the dates, the solver's ranking, the run-out years and every many-futures figure do not move.
- Premiums are the engine's own below the poverty line. No Medicaid or Medicare low-income help is priced (ruled 2026-12-16, the Tier 1 *The tool counts no Medicaid…*).
- Two neighbours stay their own Tier 0 entries: *A future that runs out before a planned Social Security claim…* and *One-time money and savings deposits dated after…*. R15's notes stand in until each is built.
- No comparison of two runs is widened past a run-out. Retirement Details' comparisons, Comparisons' income tax and Tax Strategies' totals name the years they count, and a wider window would set dollars paid beside dollars asked for.

#### Deferred to Follow-Up Work

U17 files each in the register, unless an entry already holds it.

- A map for each later year, and the plain spending chart drawing them (*Open Questions* 1 and 2).
- Pricing a later year in which someone still works (*Open Questions* 3).
- Social Security's lifetime total past a run-out, where every claim has started by then. The benefits are known, but the page ranks claim ages, so a total there can crown a strategy that ran out waiting.
- Health Care's lifetime premiums on the retired route, which stop at each future's run-out. They read the many futures, and closing that means pricing the tail in every future of a plan with no style.

#### Considered and not built

- **A medical column for later years.** A budget plan with no style keeps its medical inside its spending, and a column of its own needs a rule for which bill goes unpaid first. "Spending" and "short by" need neither. It changes if the household's medical is ever carried apart on a plan with no style.
- **Rule charts where the rule runs out in the first drawn year.** The page keeps its words. A rule that never reached a second year has almost nothing of its own to draw, and Cash Flows now prints the plan's years. It changes if a cold read of that state finds the words rosy.
- **A new dev seed for the rule charts.** `mortgage` with a style typed in its drawer reaches the state in a browser (U12), and hand-built households reach the rest. It changes if that route cannot show a clipped label.

### Open Questions

None blocks the build. The pilot's recommended answers are built as written.

1. **Does Maps draw the later years?** Recommended: no. Its words send the reader to Summary, where the figures are. A map for those years needs a node for unpaid bills and its own scrubber rule.
2. **Does Retirement Details' plain spending chart draw them?** Recommended: no, not in this build. Its run-out line points to Cash Flows. One figure in that line would repeat the paragraph's fault, since later years differ from each other.
3. **Is a later year with someone still working priced now?** Recommended: no. No seed reaches one at 30% of its balances; 14 runs do at 5% or less. The row prints income and says the rest isn't worked out (R12, stop condition 5).

### Sources

- The register's Tier 0 *After a future's money runs out, the plan's own year views show nothing…* (`docs/backlog.md`), its riders and ⚑ NEGATIVEs.
- Insights 111, 141, 148, 169, 175, 176, 181, 186, 195, 208, 212 and 218 (`docs/insights/`).
- Outside the repo, machine-local and best effort (this plan governs any disagreement): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-112-phase-b-plan\research\`. `reach.md` counts what later years hold on every seed, `engine-tables.md` traces the table run, `readers.md` takes each reader in turn, `rule-charts.md` covers the charts, and `learnings.md` the landmines and entries. The planted households are in `b9-111-after-run-out-review\build-C\shapes.ts` and `b9-112-fix-build\v.ts` beside it.

---

## Planning Contract

### Key Technical Decisions

**The rule charts**

- KTD1. **The later years extend the two series that are already drawn, and add no new encoding.** The area and the dashed line run on from the lane's own lists: `ruleLivingFromRunOut` for the rule, and for the plan as entered `enteredLivingPaid` where it runs out, else `enteredLivingFromRuleRunOut`. The hatched band divides the years savings paid from the years income alone paid, which is how the as-entered line already works at its round mark. A sixth legend item would cost the phone a row. The later years are never faked as rows: `livingSums`, the fired sentences, the counts and the run-out line all read drawn rows, and the key figure adds the lists itself, so a faked row counts twice. A missing list throws, as `enteredDrawnOf` does today.
- KTD2. **The axis end and the last funded year become two values.** `lastYear` in `guardrailsChart` is the axis end, the cut for the cut and raise lines, the test for a line that ends later, and the key figure's `through`. Only the axis end moves to the plan's last year. The dollar top reads both futures' lists as well as their rows, since a later year can exceed every drawn one and the council fixed one top per side across both futures.
- KTD3. **The run-out year draws its paid figure, over the hatch.** The band is opaque today and sits above the area, so a figure drawn there would hide while the dashed line shows. The figure comes from the list, never from the row, whose `livingTaken` is what the year asked for. The band's label takes the side with room, because an early run-out leaves too little to its left.
- KTD4. **The check chart keeps the shared year range, with a blank slot for each later year.** There are no savings to check against, so the page says that once, in print and aloud, with the existing `no-reading` cause in a "from 2043 on" form. The cut and raise lines, and Floor and Ceiling's two limits, stop at the last funded year.
- KTD5. **The paragraph loses its lists and gains one sentence.**
  - *Goes:* `laterYears`, `ruleLaterWords`, `ruleNothingYears` and `ruleUnderWords`, in all three forms that use them.
  - *Stays:* the totals, `rdRuleInAll` with both savings facts, the last year on each side, the one-time money sentence, the blank-medical sentence, and `planNothingTo` with its words. A dashed line at $0 looks like a shortfall, and only those words say the plan has no spending that year.
  - *Keeps a home:* why a year leaves nothing (R4), once, with no years named.
  - *New:* the sentence R5 asks for. `runOutYearPaid` caps the rule's later years at its last ask, so a plan that had cut can show $38,000 under $62,000 as entered for 13 years on one income. It prints only where a later year of the rule's sits a cent or more under the as-entered figure while both are out of money.
  - *Must change, false once drawn:* `rdRuleRanOut`, `rdRuleLimitsRanOut`, the skip words for a raise that meets the run-out, the undrawn form of `rdRuleSurvivorStep`, and the limits clause of `rdRuleEnteredOutNote`.

**The engine**

- KTD6. **The later years ride in `Distribution.ledgerAfterRunOut`, a sibling of `ledgerRows`, never as more rows.** Two reasons decide it. Readers find the end of the money from the last row or from `!ranOut`: with years appended, Retirement Details printed "No year runs out of money in the rough market" over a plan that runs out in 2056. And the identity tool digests all of `ledgerRows` as one arm, so appended rows would leave every funded row unproven. The field has three states a reader can tell apart: absent (the money lasts), the years, or unread with its reason. It is named apart from the rule reading's `afterRunOut` block. Nothing in the engine reads it.
- KTD7. **They come from a second run of the recorded pass, with the tail's sink, inside a catch of its own.** The run the rows come from is untouched, so R9 holds by construction. The second run uses the same inputs as `runEnteredTail` does, with the recorded track's own withdrawals, and refuses a tail whose run-out year or length differs from the rows'. A throw writes the unread state. Passing the sink on the first run was measured identical on 1,400 runs and rejected: a throw there returns `infeasible` and loses the table. The trigger is the last row's `ranOut`, never `depletionYears[0]`, which is the full pass's on an essentials table. The rule lane writes no such field; it has its own lists.
- KTD8. **One arithmetic covers the run-out year and every later retired year.** With M the year's money (its income, plus what savings really gave in the run-out year), S the spending asked, T its tax and P its premiums:
  - short by = the part of S + T + P above M, at least 0
  - spending paid = S less what the year is short by, at least 0
  - income left = the part of M above S + T + P, at least 0

  So M + short by = S + T + P + income left in every row. "Short by" can exceed the spending: then some tax or premium goes unpaid too, and the figure says so instead of hiding it. The run-out year's short by is the sink's `shortfall` less any income above its spending. S holds the medical and the loans on both plan shapes, so neither needs a term. The loan figure a later year prints is never above its spending paid (A1). The function sits beside `ledgerYearRow` in `simulate.ts`, and a test holds it equal to `runOutYearPaid` fed the same totals, so the two cannot drift. `ledgerYearRow` itself cannot build a later year: its `incomeNotKept` takes no tax off.

**The screens**

- KTD9. **"Spending" on Cash Flows means paid, in every row that prints it.** Funded years pay in full, so the run-out row is today's only exception, and printing its paid figure gives the column one meaning from top to bottom. The alternative, asked-for spending beside a "paid" column, leaves ~63,000 standing in a year that paid ~20,678, which is the reading four seats of six took from the rule chart's dashed line. "Short by" is its own numeric column in the band that holds "Short year", printed on the run-out row and each later row. It is the dollar the Tier 1 *Cash Flows can't print RightCapital's Total inflows and Total outflows…* asked for; that entry stays open on the employer match.
- KTD10. **A later year is its own kind of row in the view, and every column says what it reads there.** The columns read a `LedgerYearRow`; a later year is not one. Each field names its source on a later year or prints blank, and "Spending" and "short by" print a zero as 0, since `tableFigure` blanks a zero that is not a balance. `holds` counts later years, so a column that fills only after the run-out still appears. `RunRows` carries the list as a required member, so typecheck names every place that builds one (insight 212).
- KTD11. **The row-note machinery never runs on a later year.** It would print the first-death rollover over $0, the "market is steady" line in a future with no savings, and reasons about pay. Later years have their own notes (R15), each built from the household's entries or from the list. `premiumsNote` goes on reading funded years only.
- KTD12. **The weekly identity run moves exactly two arms per view that runs out:** `+table.<view>.ledgerAfterRunOut` and `table.<view>.$keys`. U14's prediction line names the keys from a probe run first: 10 seeds steady and 47 rough, as `reach.md` lists them, plus whichever aged plants run out. `table.<view>.ledgerRows` must read IDENTICAL on every key, which is the proof of R9. Every other unit predicts none.

### Each reader, once

Verdicts are from `readers.md`, checked at `9f7b28b68`. "Left alone" means its words stay true and complete beside the new years.

| Reader | Decision | Why |
|---|---|---|
| Rule charts, Retirement Details | Draws the years (U12, U13) | KTD1 to KTD5 |
| Cash Flows: Summary and download | Prints the years (U15) | Its last row reads rosier than the year was |
| Cash Flows: the paired form | Prints each run's years (U16) | A blank beside the other run's figures reads as "nothing happened" |
| Cash Flows: Accounts tables | One sentence (U15) | Every account is at $0; the table never names the plan's last year |
| Maps | One sentence (U16) | It refuses a map and stops; its scrubber keeps its years |
| Retirement Details: spending chart | One pointer in its run-out line (U16) | The chart about spending names the missing years and gives no size |
| Retirement Details: income and rate charts, both comparisons | Left alone | No draws and no savings to rate; the comparisons name their window |
| Comparisons (`cmpOneRanOut`, `cmpBothRanOut`, income tax) | Left alone | Balances after are $0, and the tax figure names its years |
| Savings (`analysisRanOut`) | Left alone | It reads working years only |
| Social Security (`claimsRanOut`) | One clause reworded (U16); the total filed | It refuses a total, but gives "its year-by-year rows stop there" as the reason |
| Health Care (`healthRanOut`) | One clause reworded (U16); the lifetime figure filed | The same clause. The retired route's words already say the figure reads low |
| Tax Strategies (`taxStratRanOut`) | One clause reworded (U16) | The same clause. Its totals name the year they stop, and `taxStratDetailsRanOut` speaks of its own rows |
| Calibration, Snapshot | Left alone | Nothing is left to convert; the tax total names its last year |
| Roth line words, the tray's gates, Stress Test | Left alone | True today, and a list beside the rows cannot reach them |

A what-if, a kept one, Recommended, both tax strategies, every claim strategy and the still-working route all build their rows through `tableRequestsOn`, so each gets the list at once. The solver and the date search ask for no rows.

### High-Level Technical Design

```mermaid
flowchart TB
  R[simulate: the recorded pass] --> L[ledgerRows, unchanged]
  L -->|last row ran out| A[the same pass again, with the tail's sink, in its own catch KTD7]
  A -->|ok| Y[ledgerAfterRunOut: run-out year + later years KTD8]
  A -->|throws| U[ledgerAfterRunOut: unread + reason]
  Y --> W[engineProtocol, engineWire, the row slots]
  U --> W
  W --> C[Cash Flows: Summary, download, paired form]
  C -.->|pointed at by| M[Maps, Accounts, Retirement Details' spending line]
  L --> O[every other reader, untouched]
  RL[rule lane: three lists, already built] --> RC[rule charts KTD1]
```

What one row means after this build:

| Row | Spending | Short by | Source |
|---|---|---|---|
| Funded year | paid in full | blank | the ledger row, as today |
| The run-out year | paid | what it could not pay | the list's run-out entry |
| A later retired year | paid, 0 where nothing was left | what its bills were above its income | the list |
| The run-out year or a later one, someone working | blank, with words | blank | the list's marker and that year's income |

### System-Wide Impact

- **Cost.** One more single-path pass on each table run that runs out, under a millisecond measured. No many-futures run is touched.
- **Wire.** One optional field, plain data by structured clone, in `engineProtocol.ts`, `ResolvedWire` and `fromWire`. The transfer-buffer count stays 31.
- **Saved plans.** Nothing is persisted, so there is no schema change, no `ENGINE_PRICING_LEDGER` row and no `SOLVER_CODE_VERSION` bump.
- **A plan with a style.** The tables stay the plan as entered's (`planAsEntered`), with R23's line as today. The rule's own later years are on the rule charts alone, and the two are never mixed in one row.

### Assumptions

- A1. **Loans are paid before other spending,** as Phase A's A1 has it. A later year's loan column prints the lesser of the loan and the spending paid. Changes if a council rules the order.
- A2. **A later year's benefit and income are as entered.** A claim still ahead keeps its date, and R15's note says so.
- A3. **`mortgage` with Guardrails at a typed 20% start, in the rough market, still draws an early rule run-out** (measured 2026-12-16: 14 years after the run-out year, with a drop at the first death). U12 confirms it before writing its arm; if it has moved, the arm types the share that shows it.

### Alternatives Considered

- **Append the years to `ledgerRows` with a new flag.** Rejected: KTD6.
- **Have each screen work the years out from the rows and the household's income.** Forbidden by the register's ⚑ NEGATIVE, and `keptIncome` is that figure.
- **Draw the later years on every plain chart of Retirement Details.** Rejected for this build: the smallest set that closes the Tier 0 is the page that prints year rows, plus a pointer from the pages that stop early.

### Risks

| Risk | Mitigation |
|---|---|
| No shipped seed's rule runs out, so a green fit run says nothing of U12 and U13 | U12's arm types a style on `mortgage`; the other shapes run through the real engine in unit tests; U17 reads planted households |
| No seed holds a later year of nothing, late money, a late income or bills above income | `shapes.ts` households in U14's and U15's tests; AE2 |
| A false sentence survives outside the touched slot | U13, U15 and U16 each grep the old slot's words through `src`, `e2e/`, `scripts/` and `docs/` in the same commit (insight 018) |
| `e2e/` is outside typecheck: the walker's `walkLostFuture` passes the paragraph's `later` argument, RC20 compares Maps' scrubber with Summary's rows, and RC6 reads the file's closing lines | each is named in its unit's Files |
| The second year after a run-out can carry a Medicare bill that looks like a mistake ($22,433 after $7,800 on `failingwidest`) | R15's surcharge note |

### Sequencing

U12 → U13 → U14 → U15 → U16 → U17 → U18. U12 and U13 need nothing from U14, and go first because the register entry's rider orders it. U14 can land before or after a Monday identity run; its prediction line serves whichever run follows.

---

## Implementation Units

### U12. The rule charts draw every year

- **Goal:** where the rule's money runs out, both charts run to the plan's last year and every sentence about where they end is true.
- **Requirements:** R1, R2, R6; KTD1 to KTD4.
- **Dependencies:** none.
- **Files:** `src/ui/screens/retirement/ruleChartView.ts`, `src/viz/charts/ruleChartsOptions.ts`, `src/viz/charts/incomeSourcesOptions.ts`, `src/ui/copy.ts`, `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, the option builders' own tests, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts`, and `e2e/reviewSurface.ts`, which takes the drawer helpers (`openDrawerTypedStart`, `saveLivingDrawer`) the arm shares with `e2e/caddie-walk.spec.ts`, since a spec never imports another.
- **Approach:**
  1. Load `back-nine-design` and `dataviz`.
  2. Split the axis end from the last funded year (KTD2), then extend both series from the lists (KTD1, KTD3).
  3. Give the check its blank slots and their sentence, and stop the lines and limits (KTD4).
  4. Change the "ends there" words on KTD5's *must change* list in the same commit, since they are false the moment the years draw. `rdShortRanOut` stays: the plain charts still end there.
  5. Extend the as-entered round mark, its legend item and its note to the shapes where that run-out used to fall past the chart.
  6. Put the run-out year and the years after it in each chart's spoken description, and give each later point its two figures and who is out of money.
- **Execution note:** look at the drawn chart in a real browser before writing the arm. Three faults here show only there: the clipped label, the hidden figure and crowded marks.
- **Patterns to follow:** `enteredDrawnOf` with `rdRuleEnteredOutNote` (a line that turns to paid at a mark); `ranOutPlotBand`; insight 169 (pin drawn geometry, not options).
- **Test scenarios:**
  - Through the real engine, one household for each shape: the rule out while the plan as entered lasts (`budgetguardrails` at 8%, steady); both out, rule first (the same, rough); both out, entered first; both in one year (`span`); the rule lasting (unchanged from today, point for point); the run-out in the plan's last year. In each, every drawn year from the run-out on equals the lane's list.
  - The run-out year's drawn figure is the list's, on a household where the row's `livingTaken` differs from it.
  - The run-out in the first drawn year prints today's words and no chart.
  - The cut and raise lines and the two limits hold no point after the last funded year, with the other future's run longer.
  - A household whose later year exceeds every drawn one (`line_grows`): the dollar top holds it, and is one value across both futures.
  - The band's label sits to the right of an early band and to the left of a late one.
  - The check's later years are blank slots, one sentence covers them, and the same words are in its description.
  - Each description names the run-out year; a later point's words carry both sides' figures.
  - Fit arm, `mortgage` with Guardrails typed at 20%, rough, at his window and on the phone: `hcTextAudit` passes on both charts, the band's label is whole, the two charts' year ticks match, and a point is drawn in the plan's last year.
- **Verification:** the unit tests pass; the new arm passes alone on Windows and was seen red with the label's side forced wrong; the charts are seen in a browser at both sizes on the planted 8% household. The commit says `engine identity: predicts none`.

### U13. The paragraph stops listing years

- **Goal:** the key figure carries totals and reasons, and the drawing carries the years.
- **Requirements:** R3, R4, R5; KTD5.
- **Dependencies:** U12.
- **Files:** `src/ui/copy.ts`, `src/ui/screens/retirement/ruleChartView.ts`, `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/caddie-walk.spec.ts`, `docs/decisions/spending-rule-council-u8-key-figure.md` (its "As built").
- **Approach:**
  1. Load `back-nine-design`.
  2. Take out the four helpers and the `later` argument of the slots that read them.
  3. Place the reason a year leaves nothing, and the sentence R5 asks for, with its condition from KTD5.
  4. Let the step-down note cover a budget line that ends, or a first death, after either run-out. This closes notes (1) and (2) of the register entry's small list.
- **Test scenarios:**
  - On `early_claims` and `span`, the paragraph names no list of years, gives the reason once, and keeps both totals.
  - On `budgetguardrails` at 8%, steady, both savings facts still follow the "in all" pair. On the rough one, the both-out line still closes on 2049 with its "for one of you".
  - `late_pension` at 6%, steady: R5's sentence prints. On a household where the rule had not cut, it does not.
  - A later year in which the plan has no living spending keeps `planNothingTo`'s words.
  - A budget line ending after the run-out, and a first death after it, each get their step note.
  - No string in `src` or `e2e/` holds the deleted words, and every changed slot has its samples.
- **Verification:** the unit tests pass; the rule-chart arms pass on Windows alone; the paragraph is read in a browser on the planted households.

### U14. The engine writes the table's later years

- **Goal:** every single-future table that runs out carries its later years, priced by the engine, with nothing recorded moved.
- **Requirements:** R7 to R12; KTD6 to KTD8, KTD12.
- **Dependencies:** none (built after U13 by *Sequencing*).
- **Files:** `src/shared/model.ts` (the types, each doc sentence true of every kind of year; and `LedgerLoopRow`'s run-out sentence corrected, since only that row's spending, loans and premiums are asked for, while its withdrawals and tax are real), `src/engine/simulate.ts`, `src/engine/engineProtocol.ts`, `src/engine/engineWire.ts`, `src/engine/__tests__/ledgerAfterRunOut.test.ts` (new), `src/engine/__tests__/worker.test.ts` or the wire test its sibling fields use, `docs/architecture.md` (§5 and §7.1, in the same commit).
- **Approach:**
  1. Write the second run and its catch (KTD7) right after the rows are joined, for the full and essentials tracks.
  2. Form the run-out year's figures and each later year's (KTD8). Join each later year to its own `ledgerCash` entry by `t`. Who is alive comes from the run's death years.
  3. A walked working year becomes a marker with that year's income and no cost figure. A run-out that itself falls in a working year gets the marker too, so the screen can leave that row's asked-for spending out (R12).
  4. Carry the field over the wire. Screens read it in U15.
- **Execution note:** write each fixture's figures by hand from the published sources before running the engine on it.
- **Patterns to follow:** `runEnteredTail` and `checkedRunOutTail`; `runOutTail.test.ts` for hand-priced years; `enteredLivingPaid` end to end for the wire; the dime rounding (POMS RS 00615.101) and the constants gate's rule on figures in tests.
- **Test scenarios:**
  - *The hand household:* a couple of 65 and over on a budget, with Social Security, a taxable pension large enough that tax is above $0, held medical, a loan that outlives the run-out, and a first death three or more years after it. Income differs across the two years Medicare looks back over. Worked by hand: the run-out year, the first year after, the first one-person year, and the year the single surcharge thresholds first bill. Income, tax, premiums, loan, asked, paid and short by each match.
  - *Bills above income* (`mkt_claims_ahead`, 2031): spending paid is 0 and short by is the whole spending plus the unpaid premiums.
  - *Paid in full* (`late_pension` once its pension starts): short by is 0 and the income left is what remains after tax and premiums.
  - *State tax* (`nc_pension_rent`): a later year's tax holds both parts, against the hand figure.
  - *No budget:* the same arithmetic where the one spending figure holds the medical.
  - The balance in KTD8 holds to the cent in the run-out year and every later year, on every dev seed that runs out in either market.
  - On the styled seeds, spending paid less medical and loans equals `enteredLivingPaid`, in the years living paid is above 0.
  - Covers AE5. An essentials-track table that runs out carries the essentials' asked figure; one whose full pass alone runs out carries no field.
  - A run-out in the plan's last year: the run-out entry and no later year. A table that lasts: no key at all.
  - A working year after a run-out (`dateshort` at 5% of its balances): the marker, the year's income, no cost figure; the first retired year after it is priced.
  - Covers AE4, engine half. A fault planted in the second run alone: `ledgerRows` unchanged, the unread state with its reason. A second run that ends in another year: the same.
  - The wire round trip carries both states, each copied figure distinct and above 0.
- **Verification:** the tests pass and were seen red first. `reach.md`'s probe, rerun against a frozen copy of the commit before, shows every result equal once the new field is taken out, on all 142 lanes. The commit's prediction line is KTD12's, with its keys.

### U15. Cash Flows prints the later years

- **Goal:** the Summary and its download run to the plan's last year, and every row says what was really paid.
- **Requirements:** R11 to R16, and R18 for Accounts; KTD9 to KTD11.
- **Dependencies:** U14.
- **Files:** `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/workbench/whatIfRun.ts`, `src/ui/workbench/tableRun.ts`, `src/ui/shell/Shell.tsx`, `src/ui/copy.ts`, `src/ui/screens/retirement/__tests__/cashFlowsView.test.ts`, `src/ui/workbench/__tests__/yearTableChrome.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts` (RC6).
- **Approach:**
  1. Load `back-nine-design`.
  2. Carry the list from each delivery site to `RunRows` as a required member (KTD10).
  3. Give each Summary field its later-year source, print the run-out row's three figures from the list, and add the "short by" column.
  4. Word the "Short year" column so it is true of the run-out row, a later row and a working one, and so a skimmer cannot take a later row for a funded one.
  5. Write the year notes (R15) and the one table note (R16). The note adapts `slots.settingsSpendRuleAfterRunOut`, which only a plan with a style can read today.
  6. Give the Accounts tables their sentence, and the unread state its words.
- **Patterns to follow:** `premiumsNote`'s page and file forms; `tableFigure`'s balance flag for a printed zero; `roughCaption` and R23's line unchanged.
- **Test scenarios:**
  - Covers AE1. `date` rough through the real engine: the rows and figures AE1 gives, and the last row is the plan's last year.
  - Covers AE2. `mkt_claims_ahead`: Spending prints "0", short by holds its figure, and the claim note names the person and year.
  - `gift_late`: the year the money is dated says it is left out, and no later cell shows it.
  - `failingwidest`: 2028 carries the surcharge note and 2029 does not.
  - `healthgap` rough: 26 later rows, a dash for the age of someone who has died, marketplace premiums in the Expenses drill for 2049 and 2050, and none of the row-note machinery's sentences after 2048.
  - `mortgage` rough: the loan drill runs on and never exceeds that row's Spending.
  - A run-out in a working year (`dateshort` at 5% of its balances): that row and each later working one print income and the words, with Spending and short by blank; the first retired row after them prints both.
  - A table that lasts prints byte for byte what it prints today, download included.
  - `premiumsNote` names the same years as before on every seed that runs out.
  - Covers AE4, page half. The unread state: the funded rows as today, its words under the table and in the file.
  - The download holds exactly the shown cells, and closes on the new note.
  - Fit arm RC6 on `retired` and `tablewidest`, rough: no sideways page scroll, the lead columns held, the last row the plan's last year.
- **Verification:** the unit tests pass; RC6's arms pass on Windows alone; the page is seen in a browser at both sizes on `healthgap`, `failing` and `mortgage`, rough. `engine identity: predicts none`.

### U16. The paired form, and the pages that point

- **Goal:** two runs read side by side past either's run-out, and every page that stops early says so truly and says where the years are.
- **Requirements:** R17, R18, R19.
- **Dependencies:** U15.
- **Files:** `src/ui/workbench/railChrome.ts`, `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/screens/retirement/mapsView.ts`, `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/copy.ts`, their `__tests__` files (`railChrome.test.ts`, `cashFlowsView.test.ts`, `mapsView.test.ts`, `Maps.test.tsx`, `analysisTabs.test.ts`, `ruleChartView.test.ts`, `socialSecurityView.test.ts`, `healthCareView.test.ts`, `taxRunsView.test.ts`), `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts` (RC6's pair, RC20, RC17).
- **Approach:**
  1. Load `back-nine-design`.
  2. Fill each run's later years in the pair from its own list. Where either run runs out, the pair gains the Spending and "short by" columns, since without them its later rows could show only tax and a $0 total.
  3. Reword Maps' run-out line. "That year's figures hold what the year asked for" would contradict the Summary, which now prints what was paid. The new line says there is no map and where the years are.
  4. Add the pointer to `rdShortRanOut` on the spending chart alone, only where the plan runs on past the run-out. Measure its frames first.
  5. Reword the clause R19 names in `claimsRanOut`, `healthRanOut` and the three forms of `taxStratRanOut`, so the stop is that page's count and never the run's rows. No figure or window moves.
- **Test scenarios:**
  - A pair where one run runs out and the other lasts: the first run's later rows print its own list's figures, the other's are unchanged.
  - A pair where neither runs out: the same columns and cells as today.
  - Maps on `retired` rough: the scrubber's years are the rows through the run-out year, and the line points to the Summary.
  - Retirement Details on `date` rough: the spending chart's line carries the pointer, the income and rate charts' do not. On `steer` rough, which runs out in its last year, none does.
  - R19: the three reworded slots print the new clause with the same names, years and totals as before. The suites of Comparisons, Savings, Calibration, Snapshot, the Roth line words and the tray pass with no assertion edited.
- **Verification:** the unit tests pass. The spending chart's first frame on `date`, `datesplit`, `dateguardrails` and `datefloorceiling`, rough, ends at 731 px or higher up the page on Windows, or takes stop condition 4's seat. RC20's and RC6's changed arms pass on Windows alone.

### U17. The cold read, the docs and the register

- **Goal:** a read rules on R20, and every doc that describes these years is true.
- **Requirements:** R20.
- **Dependencies:** U12 to U16.
- **Files:** `e2e/caddie-walk.spec.ts`, `docs/caddie/cold-read-log.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/backlog.md`, `docs/landmines.md`, `docs/glossary.md`, `docs/plans/6-rightcapital-ui-plan.md` (RC20's ran-out bullet), `docs/plans/features/after-run-out-build-spec.md` (its Phase B section).
- **Approach:**
  1. Walk Cash Flows on `date`, `healthgap`, `failing` and `mortgage`, rough, with one download, and the rule charts on the planted 8% household, `late_pension` and `span`. The last two are planted from outside the repo, as `b9-112-fix-build\look.mjs` did.
  2. The question for the readers: what does this household live on in the fifth year after the money is gone, and how many years are like it?
  3. Close the Tier 0 entry with its NEGATIVEs kept, or name what still holds it. Close the Tier 2 cut-mark entry's spoken half. Strike the short-year half of the totals entry. File the deferred items. Correct the open count.
  4. Sweep the sentences this build made false, from section 4 of `learnings.md`.
- **Test expectation:** none -- docs and a read.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its states and the answer to step 2's question.

### U18. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U17.
- **Files:** none planned; fixes land where they fall.
- **Approach:** the whole-file review of every file U12 to U16 touched: blind seats with an adversary behind each, every finding checked against the source before it is acted on, then one adversary over the fixes. The briefs to copy are `COMMON.md` and `VERIFY.md` in `b9-111-after-run-out-review\` and `BRIEF.md` in `b9-112-fix-adversary\`, outside the repo. Then `/distill`.
- **Test expectation:** none -- the review's fixes carry their own tests.
- **Verification:** each seat's findings and verdicts are in the record folder; `/distill` leaves its commit.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` | the change and what it reaches |
| With U14 | also the constants gate, `pricingWitness.test.ts`, `importCycles.test.ts`, `runOutTail.test.ts`, `spendingRuleTrack.test.ts`, `spendingRuleUnreadSeams.test.ts` | no neighbour of the tail or the wire moved |
| A commit that changes `src/engine` code | its message carries `engine identity: predicts …` (KTD12) | the weekly run has a prediction to read |
| A copy slot added, changed or deleted | its render sample; a grep of `src`, `e2e/` and `scripts/` for the old words; the fit arms that read it (`pnpm verify:fit -g <arm>`, Windows, alone) | the words and their frame |
| A commit that moves a cited line or a doc | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` | citations still resolve |
| After each push | both workflows by full sha; a docs-only push, the quick job | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | U14's arms moved and nothing else did |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

---

## Definition of Done

- Every requirement R1 to R20 is met by a unit whose tests pass on CI.
- Every key the Monday identity run moves matches a prediction line, and `table.<view>.ledgerRows` is IDENTICAL on every key.
- Cash Flows' later years, its download, the paired form, the three pointers and the rule charts have been seen working in a real browser at laptop and phone sizes.
- One cold read of the changed states is in the cold-read log, and the Tier 0 entry is closed or names what still holds it.
- Each item under *Deferred to Follow-Up Work* has a register entry.
- No sentence anywhere says a chart or table ends at a run-out where it no longer does.
- No code from an abandoned approach is left in the tree, probe scratch included.
- The whole-file review, with an adversary behind each seat and one over its fixes, and `/distill` have run, each leaving its commit.
