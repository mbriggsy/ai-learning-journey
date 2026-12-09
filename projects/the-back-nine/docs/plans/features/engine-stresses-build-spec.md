---
title: Stress Test's engine stresses - Plan
type: feat
date: 2026-12-08
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Stress Test's engine stresses - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it).

---

## Goal Capsule

- **Objective:** On Retirement → Stress Test, Briggsy sees how his plan's odds hold up under every stress RightCapital offers: a market drop now, a market drop when he stops working, lower returns, higher inflation, higher taxes and a longer life. Each is figured honestly on his plan's own futures, so he can tell which risks really threaten his retirement and which don't.
- **Means:** each new stress is a presence-keyed construct carried in the run's parameters and set on the stress copy, never a change to the plan or to the futures it draws (KTD1).
- **Authority:** `CLAUDE.md` and `docs/architecture.md` (engine law) outrank this plan; the R-IDs below outrank the KTDs on product behavior; the KTDs outrank a unit on mechanism.
- **Stop conditions:** a unit stops and is fixed, never shipped, while `pnpm engine:identity` reads anything but IDENTICAL for a run without its construct (R15: a leak into the plan's own runs) or while a stress can't run on the plan's own futures (R14). At run time, per plan, a stress that can only help is refused by name (R8); one with mixed effects ships with R9's words and stays in Combined (KTD9).
- **Execution profile:** commits on `main`, one unit per commit (more where a unit says so), each engine commit carrying `pnpm engine:identity`'s first line. Engine units that land in one session may share one commit and one identity run (each construct is presence-keyed, so one absent-construct run answers for all of them); the run is about 80 minutes, alone. No PRs: the repo works on `main` (`CLAUDE.md`, Test cadence).
- **Who finishes:** the pilot builds; Briggsy reads the finished page, and gets the Open Questions in one plain line with their defaults at the close of the session before U2 (building on the defaults meanwhile).

---

## Product Contract

### Summary

Add the six stresses RightCapital runs that B9 does not: a market drop now, a market drop at retirement, lower asset returns, higher inflation, higher taxes and a longer life. Each is a bar beside Baseline, RC11's three stresses and Combined, sized by a sentence slider in the Action Items tray. The stopgap line that promises them retires as the last one lands.

### Problem Frame

Act 6 · RC11 built the Stress Test page with only the stresses that are edits to the plan's inputs: Social Security pays less, out-of-pocket medical costs run higher, and the ACA subsidy rules switch (`src/intake/stress.ts`). The rest of RightCapital's set needs the engine, and the page says so in words (`copy.stressStopgap`: "Market drops, higher inflation, higher taxes, lower returns and longer lives come with B9's stress-test build."). The RightCapital map's order puts this next (`docs/plans/rightcapital-map.md`, item 8; confirmed half built 2026-12-08). Briggsy's plan leans hardest on exactly these risks (sequence of returns at his stop date, inflation, tax law, living long), so the page that should answer "what could break this?" answers only the smaller half today.

### Requirements

**The six stresses**

RightCapital's own definitions are the spec (its help page, *Stress Test*, `https://help.rightcapital.com/module-overview/client-portal/retirement/stress-test`, read 2026-12-08): each row below quotes its words.

- R1. **A market drop now** ("an immediate drop in the equity portion of the client's investments by the percentage indicated. Subsequently, investments are assumed to grow as they would have in the Baseline plan, one year after the market drop"): in every future, the stocks held at the start of the plan's first year lose X% before anything else happens that year, and the drop is that year's whole stock return (the year's drawn stock return is not added on top). Bonds that year, and everything from the next year on, run as drawn.
- R2. **A market drop at retirement:** the same drop at the start of the year work stops, on a working household's plan at its base stop year. Where no one still works, or work stops in the plan's first year (stop offset 0, the same year as R1's), it is refused by name and points to R1.
- R3. **Lower returns** ("reduces variable investment returns by the percentage indicated across the board"; B9 reads "percentage" as points, as the inflation row's own example does): in every future, stocks and bonds each earn X percentage points less on average every year (each mean lowered by X, so each year's return falls by about X).
- R4. **Higher inflation** ("Increases all inflation rates by the percentage indicated. For example, if general inflation is 2.5% and you indicate that inflation will be 1% higher, we will use 3.5% as the general inflation rate." — the whole cell, re-read 2026-12-09 per insight 211; RightCapital's return assumptions are not inflation rates, so they stay): prices rise X percentage points faster every year, and the investments' nominal returns stay what they were, so their real returns fall (KTD6). Everything that grows with prices keeps its real value: Social Security, indexed tax brackets, Medicare's premium path, and a budget line set to rise at its own rate, which rises X points faster. Everything fixed in dollars loses value faster: the frozen tax thresholds, the taxable account's cost basis, a home sale's price paid and exclusion, a pension or other income without a full cost-of-living raise, and a budget line or payment set to stay the same dollar amount.
- R5. **Higher taxes** ("an increase in the total taxes paid by the percentage indicated … $20,000/yr in taxes, a 20% higher tax stress will increase the tax expense to $24,000"): every tax the engine charges is X% higher every year, applied as the same multiple of each rate at its producer (KTD5): the federal ordinary rates, the capital-gains rates, the 3.8% surtax, the state rate and the payroll taxes on pay, with every bracket edge where it is.
- R6. **A longer life** ("extends both the client and co-client's planning horizon by the number of years specified"): in every future, each person lives N years longer than the life table draws, each capped at the table's last age (119).

**The page**

- R7. Each stress is a bar printing its "X of 10" odds beside Baseline, RC11's three and Combined, sized by a sentence slider row in the tray, and Combined runs every chosen stress at once.
- R8. A stress with nothing to act on, or one that can only help on this plan, is refused by name and kept out of Combined (insight 172).
- R9. The notes under the chart say what the counts can't (insight 174):
  1. One grouped line names every stress whose bar prints Baseline's count, wherever at least one does (it replaces `copy.stressNoneMoves`' every-bar-equal trigger). Every bar it names has a number; a failed bar is never "the same".
  2. Where Baseline already prints "0 of 10", that line says no stress can read lower, never that the plan held.
  3. Each bar that lands above Baseline gets one line: a fixed sentence per stress, written in the copy (for inflation, that costs fixed in dollars shrink in today's dollars; for a longer life, that more years as a couple can cost less than years alone), never a per-plan attribution. Any stress with mixed effects can rise: a longer life turns survivor years into couple years, and higher inflation shrinks fixed costs.
  4. Where Combined holds a stress whose own bar landed above Baseline, one line says Combined includes it.
- R10. Each slider starts at RightCapital's own size where it shows one: a 20% drop, "5 yrs. longer" and "higher by 1%" (`docs/research/rightcapital-ui-reference.md` §2.13's tray screenshot). Every other start (the drop at retirement, taxes at its help page's worked example of 20%, lower returns) and every range's ends are the pilot's call, written in `src/intake/stress.ts`'s docblock as RC11's were (`STRESS_RANGES`, "the pilot's call, RC11"); the market-moments editor's sourced-bound NEGATIVE governs bounds on the plan's own market, which a stress never edits (Key Decisions). Every value is a whole number in its slider's own unit (percent, points, years), as RC11's `inRange` requires. Where the engine bounds a size (KTD5's tax top), the range stays under it.
- R11. A run that fails keeps its slot and its name under the chart, draws no column, and says why in the notes by name, RC11's way (`copy.stressBarError`, `copy.stressBarNoCount`). No failure's words promise that Refresh or waiting helps: every failure a stress run can meet repeats (the engine is pure, so a calm error or an infeasible run fails the same way for the same request; a dead worker refuses every later call; a run killed by a store reset is re-sent by its lane already, `src/store/runLanes.ts`). An engine refusal (`indeterminate`) is a failed run on both routes, never a count, and its words drop `copy.stressBarNoCount`'s "yet".
- R12. Until the last stress lands, the stopgap names only the stresses still missing; then it is gone.
- R13. The page holds the fit law at his 1440×731 window and on the phone with every bar and tray row on, and a screen reader hears every bar's name and count.

**Engine honesty**

- R14. Every stress runs on the plan's own futures: the same seed, paths, horizon and people, with no new draw and no change to the draw schedule's dimensions (`docs/architecture.md` §2–3; the workbench plan's KTD11, `futuresDiffer` in `src/ui/workbench/whatIfRun.ts`).
- R15. Every new construct is presence-keyed: a run without it is byte-identical to today's, and `pnpm engine:identity` reads IDENTICAL on every seed and aged plant (`docs/architecture.md` §5).
- R16. Every new parameter has a `validateParams` arm (finite first) whose refusal is planted red once (`docs/architecture.md` §6).
- R17. Every construct's fixture is derived by an independent path, never through the engine's own formula (DND 012).

### Key Decisions

- **The stresses are what-ifs, not edits to the plan's market.** Lower returns and higher inflation sit close to the market-moments editor Briggsy kept deferred on 2026-07-09 (the register's *The market-moments editor (returns + inflation)…*). A stress never changes the plan's own assumptions or what Settings shows; it shows one downside beside the plan. His 2026-11-22 order (the map's item 8, RightCapital's set, which includes Asset return and Inflation) scopes them in. The editor's sourced-bound NEGATIVE governs bounds on the plan's own market, which a stress never edits, so stress sizes are RightCapital's or the pilot's recorded call (R10). Its other NEGATIVE binds: a stressed market never inherits the default market's disclosure. Governs R3, R4, R10. His to overrule (Open Questions).
- **"Higher inflation" means RightCapital's: prices rise faster and the returns don't follow.** RightCapital raises "all inflation rates" and leaves its return assumptions alone, so in its nominal engine real returns fall by the shift. B9's engine is real-dollar, so holding the real returns instead would raise nominal returns one for one, and the bar would move only the fixed-dollar figures, some of which help (a fixed payment shrinks): a bar near or above Baseline on the risk this page exists to show. So the stress lowers the real means through the same market edit as lower returns (KTD2, KTD6.6). The pilot's call from RightCapital's definition under his 2026-11-22 order; his to overrule. Governs R4.
- **"Higher taxes" means every tax charged, scaled at each rate, not a 2017-law table.** RightCapital's stress is "the total taxes paid", so the factor reaches every tax the engine charges, payroll included. Scaling each rate at its producer equals scaling the total, and it keeps the marginal rates the bracket-fill rails aim at honest. The One Big Beautiful Bill Act made today's rates permanent (`src/engine/constants/tax.ts`), so no scheduled reversion exists, and a pre-2018 table would need a new sourced constants set. Governs R5.
- **"A longer life" shifts each drawn lifespan, not the life table.** A uniform shift is RightCapital's wording ("you will live 5 yrs. longer") and keeps the draws; a better mortality curve is a calibration choice that overlaps the open cohort entry (the register's *Mortality is keyed to the primary household's 1969/1972 cohorts…*). Governs R6.

### Scope Boundaries

- Out, considered and not built:
  - A drop in a random year: it needs a draw of its own (the workbench plan's KTD30), which breaks R14.
  - Taxes reverting to 2017 law: no sourced table, and no scheduled sunset to point to.
  - A random or sampled inflation path: the engine samples no inflation, and the register keeps a per-path inflation draw for the deferred richer market draw.
  - An infeasible result kept apart from an error in the run lane: every failure a stress run meets repeats, so one honest sentence covers them all (R11).
  - Offer gates for a plan with the tax overlay off: `buildTableBase` already withholds every stress on such a plan (`no-ledger`, `src/intake/intakeMap.ts`), so the gate could never decide anything.
  - A stopgap line composed from the table: each stress unit removes its own words from the one literal sentence (R12, U2–U6).
  - Taking a stress out of Combined once its own bar lands above Baseline: Combined would have to wait for that bar and run again. R9's line on Combined says so instead.
- Not resolved here (their own register entries): the pension erosion rate's 3% against the price index (Tier 0), whose base this stress inherits and only shifts (KTD6); Medicare premiums' cost trend under general inflation.
- Reached only in part, and said so in the bar's words (U5): a state income tax the engine never charges is not raised. On an unpriced state the state tax sits inside the spending figure, and a Pennsylvania household's working-year tax on pay sits inside its own W figure (`WORKING_YEAR_STATE_TAX_READINGS`, `src/shared/model.ts`); both are dollar figures the household entered, which a rate factor can't reach.

### Deferred to Follow-Up Work

- A third named one-path future, "a crash in year one" (the register's *Only two named futures…*), can reuse U3's drop construct.
- The steady and rough rows under a stress (Comparisons, Cash Flows): this plan draws only the many-futures count, as RC11 does.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One seam for every new stress: a params edit on the stress copy.** The draft carries no market, life table or tax tables: `buildParams` writes `productionMarket.value` into every run (`src/intake/intakeMap.ts`), and the tax tables are module constants. So `DraftCopy` (`src/ui/workbench/whatIfRun.ts`) gains an optional params edit that `copyRunFor` applies to the copy's built params after `buildTableBase` and before `futuresDiffer` and the row requests; U6 adds a second optional field, the inflation build option, which `copyRunFor` passes into the copy's `buildTableBase` call. An edit that moved a dimension is then refused by name. The fit harness's cache (`src/store/fitEngineCache.ts`) wraps only the date search, so every stress run in a fit arm runs live; U7 budgets the new arms from a measured live Refresh. Draft writers stay as RC11 built them.
- KTD2. **Lower returns is a params edit with no engine code.** A new market object with each mean lowered by X points. `buildDraws` reads no market input, so the futures stay paired (R14). Never mutate the shared `productionMarket.value`. `toLogMoments` derives the log spread from the simple mean, so the log spread nudges up slightly; that is the model's own transform and stays.
- KTD3. **Both market drops are one engine construct: a list of stock shocks, one per plan year.** A presence-keyed parameter holds a non-empty list of {plan year, drop} entries, absent when no drop is chosen and never an empty list, so Combined carries both drops (each drop's params edit appends its own entry). It has two parts, both RightCapital's ("subsequently, investments are assumed to grow as they would have in the Baseline plan, one year after the market drop"):
  1. **The drop, at the OPENING of the shock year,** before that year's withdrawal: the stocks held fall by the drop. In the spine that is `state.stock × (1 − drop)`. In the tax-aware loop it is the authoritative state the same way, and every balance inside its total by the state total's ratio: the four buckets, the per-person pre-tax ledger (under per-person RMDs `buckets.pretax` is rebuilt from it at year end, so a drop left off it comes undone) and every inherited-IRA ledger. The taxable basis doesn't move (a fall in price is not a sale). It lands after the year's bookkeeping that reads the prior year-end (the RMD's balance) and before anything that reads this year's balances (the yearly yield's opening balance, conversions, the withdrawal), so the year's withdrawal, its tax and its depletion test all read the dropped balances.
  2. **The drop is that year's whole stock return:** the year's stock return is set to 0 where the returns are formed (`src/engine/simulate.ts`, `realStock`), its normal still drawn and consumed (R14). Bonds that year, and every later year, run as drawn. Keeping the drawn stock return on top would make a 20% drop cost about 16% at the 5% real mean, a fifth milder than RightCapital's.
  - One helper beside `stepYear` (`src/engine/decumulation.ts`) applies part 1, called at the top of the year by both loops (`runDecumulation` and the tax overlay's year loop, `src/engine/taxOverlay.ts`), so the order can't drift between them (`stepYear`'s contract #3). The list reaches all four decumulation calls in `simulate.ts`: the full and floor passes of the plain loop and of the overlay (a working plan on the floor track reads the floor pass's survival).
  - Applying the drop to the year's return instead of the opening holdings would take that year's whole withdrawal at pre-drop prices: rosy by about 6% of the stress at a 6% draw, 60% in stocks and a 20% drop (0.72 of the 12 points lost).
  - "Now" is sim year 0, the plan's first year, on the balances as entered; its words name no year (an aged plan already shows the stale banner). "At retirement" is the copy's stop offset (`planBase.stopOffsetYears`, the plan's base stop year, which the stress copy holds).
- KTD4. **A longer life shifts each sampled death by N years, each person capped at the life table's last age (119 − that person's current age).** Applied once, after `sampleCouplePath` (`src/engine/simulate.ts`), so every reader of the death offsets moves with it: survivor spending, the survivor benefit, the filing flip, the earnings test and the overlay's living set. Capping at 119 keeps every death inside the run's horizon, so no path ends while someone is still alive. That would be rosy, with fewer years to fund. A capped death moves fewer than N years, so the cap can reorder who dies first; the survivor is re-read from the shifted offsets, never carried over. The shift can raise a count (years alone become years as a couple: two checks, joint brackets, full spending), so its bar takes R9's sentence where it lands above Baseline. Refused in `fixed-horizon` mode by `validateParams` (the golden and oracle runs use it).
- KTD5. **Higher taxes is one rate factor read at each rate's single producer.** One presence-keyed factor f multiplies the federal ordinary rates (`bracketsFor` / `progressiveOrdinaryTax`, `src/engine/taxCore.ts`), the 15% and 20% capital-gains rates, the 3.8% surtax, the state rate (`stateIncomeTax`) and the payroll taxes on pay (`src/engine/payrollTax.ts`). Bracket edges stay.
  - **Never on the bracket table.** f is applied where a rate charges tax or is read as a marginal rate (`progressiveOrdinaryTax`, `marginalOrdinaryRate` in `src/engine/magiLandscape.ts`, the gain rates, the surtax, the state and payroll producers), never to `bracketsFor`'s table: `bracketTopLineValue` (`magiLandscape.ts`) finds a bracket top by matching `Math.round(band.rate * 100)` to the line's percent and throws on a miss, so a scaled table (12/22/24% read as 14/26/29%) would fail every line-plan run under the stress. The rails and the marginal readout then aim at the same edges and price the stressed rates.
  - **The gross-up bounds the factor.** The gross-up fixed point converges because its slope k stays under 1 (sup k = 0.78 at today's rates, the derivation above `GROSS_UP_MAX_PASSES` in `src/engine/taxOverlay.ts`), and every term of k is a rate, so the factor scales it: k = 0.78 f. Payroll tax is charged on pay, not on a withdrawal, so it adds nothing to k. The contraction holds below f = 1/0.78 ≈ 1.28. The top is CHOSEN at f = 1.2: RightCapital's own 20% example, k ≤ 0.94 with margin under 1, and the pass cap below proven there. `validateParams` refuses a factor above the one the cap is proven at (a computability bound, insight 203), and the slider's range sits in `stress.ts`. The start is also 20%, so the slider can only make the stress milder (Open Questions).
  - **The pass cap rises to match.** At that k the file's own corner formula needs more than 192 passes (about 450 at the straddle corner and 700 for the unbounded tail, n ≈ ln(tax/ε)/ln(1/k)). So U5 raises `GROSS_UP_MAX_PASSES` to the count the formula gives at the top factor and rewrites the derivation at it. The loop returns the moment it converges, so every run that converges inside 192 passes today is untouched, and `pnpm engine:identity` still reads IDENTICAL: only a run that would have thrown changes. Raising the cap was rejected before only because no reachable corner needed it; this factor makes one.
  - **Combined is proven too** (U6), where higher inflation shrinks the frozen thresholds while the rates rise.
- KTD6. **Higher inflation is one shift s added to both of the tool's inflation figures, plus the returns that don't follow.**
  1. A presence-keyed shift adds s to the one price index's near-term and ultimate rates (`src/engine/priceIndex.ts`). Every cache of a value that depends on the index is keyed on the shift as well as the year: the index's own memo and the IRMAA lines' `comparedMemo` (`src/engine/healthOverlay.ts`, `irmaaScheduleAsCompared`), the only two module-level caches in `src/engine` that read the index (grep, 2026-12-08). Without that, a stressed run and the plan's runs in one worker would read each other's lines.
  2. Every engine reader takes the run's shift. The readers are the §86 thresholds, the senior bonus, the surtax and 0.9% lines, the NC deduction, the IRMAA lines, the poverty row and the taxable basis. The shift is a REQUIRED argument through the price-index family and every function that reads it (`taxableSocialSecurity`, `deductionStack` and the rest), never an optional one defaulting to 0, so typecheck finds every caller: the bracket-fill and MAGI rails in `src/engine/magiLandscape.ts` call two of them with a calendar year, and a missed caller would aim the rails at unshifted lines. A run without the stress passes 0, and adding 0 leaves every rate's bits as they were (R15).
  3. The intake-built deflators read it through a build option on the stress copy's `buildTableBase` (added in U6, the unit that uses it): the home sale's deflator, the HSA catch-up ceiling and the rated budget lines (`src/intake/priceFrame.ts`). A line set to stay the same dollar amount (rate 0) takes the shifted deflator and shrinks in real terms: rate 0 is the household's "same dollar amount", a fixed payment (`priceFrame.ts`' own docblock). A line set to rise at its own rate keeps its unstressed real factors (computed as today, with the unshifted deflator): its rate is a forecast made at today's inflation, and RightCapital raises "all inflation rates". Never pass g + s through `ratedLineFactors`: it isn't the same real path ((1 + g + s)/(1 + i + s) ≠ (1 + g)/(1 + i)), and the 0–15% rate gate throws on it.
  4. Income streams without a full cost-of-living raise (`src/intake/otherIncome.ts`, `grossAtYear`) are deflated by the market's own inflation figure (`productionMarket.value.inflation.mean`, passed to `compileIncomeStreams` at both of its call sites in `src/intake/intakeMap.ts`), not by the price index; the build option passes that figure plus s. A stream's fixed raise (`fixed-pct`) stays as entered, since it is written into the payment, so its real value falls faster. The base erosion rate stays as filed (the Tier 0 contradiction is not this plan's).
  5. Medicare's Part B and Part D schedules keep their unstressed real path. They read the CPI constants directly over fixed nominal Trustees premiums, so a higher deflator alone would make Medicare cheaper (the trace's rosy landmine). Medical prices rise with general prices, as RightCapital's raise of every inflation rate has them.
  6. The returns don't follow (Key Decisions): the stress copy's market takes each real mean m to (1 + m)(1 + i)/(1 + i + s) − 1, with i the market's own inflation figure, so the nominal return the mean stood for is unchanged. It is the same market edit as lower returns (KTD2): spreads and correlation unchanged, `buildDraws` unread, the futures paired. Social Security, indexed brackets and wage-indexed figures keep their real values: the engine is real-dollar (`returnsAreReal`).
- KTD7. **Refusals live in intake, by name, before any run, decided from the plan as compiled.** One offer gate per stress beside RC11's `stressOffer`, reading the copy's built params where the draft cannot say (whether the plan holds stocks, the stop offset), so a refused stress never starts a run and Combined never waits on one. A drop with no stocks, and "at retirement" on an all-retired plan or at a base stop offset of 0 (pointing to "now", R2), are each refused by name; refusals never go into the engine (insight 203). Taxes and inflation need no gate: every plan a stress runs on has the tax overlay on (Scope Boundaries), so frozen tax thresholds and taxes always exist to act on.
- KTD8. **The stress vocabulary becomes one table.** RC11 hard-codes its three ids in about eight places: the four fixed subscriptions in `useStress`, its settings, `sameSettings`, `chosenStresses`, the tray rows, `STRESS_COLOR`, the palette's neighbour pairs and the e2e label counts. Nine stresses go through one entry per stress (id, kind, range, words, colour, offer gate) that those sites read. Nothing else is generalized.
- KTD9. **Combined composes draft writers, then the build, then params edits, in a fixed composition order kept apart from the page's order.** The page shows RightCapital's order (§2.13: Baseline · Market drop now · Market drop at retirement · Taxes · Social Security · Longevity · Inflation · Health care, with RC11's subsidy rules beside it · Asset return · Combined); the table carries that display order and a separate composition order. The draft writers run first (RC11's fold), then the copy's build (with the inflation build option), then each params edit. The two market edits compose lower returns first (it subtracts its points), then inflation's KTD6.6 form on the result. Both drops append to KTD3's one list, each landing in its own year. The tax factor and the lifespan shift touch nothing the others write. Combined's count is measured on the composed run, never assumed from its parts (insight 133). A stress with mixed effects on this plan stays in Combined; only a stress refused under R8 leaves it, and R9's lines name a bar that lands above Baseline and say when Combined holds it.

### High-Level Technical Design

```mermaid
flowchart TB
  A[Tray settings] --> B[Stress table: offer gate per stress]
  B -->|refused| R[Refusal words, out of Combined]
  B -->|offered| C[Draft writers: RC11's three]
  C --> D[buildTableBase on the copy, with the inflation build option]
  D --> E[Params edits: returns, drop shocks, tax factor, lifespan shift, inflation shift and its returns]
  E --> F{futuresDiffer: same seed, paths, horizon, people?}
  F -->|no| R2[Refused: futures differ]
  F -->|yes| G[engine.run on the plan's own futures]
  G --> H[Bar: X of 10, or its error words]
```

### Assumptions

- The page keeps RC11's choose-and-Refresh mechanism; each new stress is one more tray row and bar through it.
- On a working plan, stress runs hold the plan's base stop year and never re-search the date (as RC11's do).
- RightCapital's own starting sizes (a 20% drop, 5 years longer, inflation 1 point higher) are the starts it shows; taxes start at its help page's 20% example; every other start and every range end is the pilot's call, recorded as RC11's were (R10).

### Sequencing

Build order: U1, U9, U2, U3, U4, U5, U6, U7, U8 (U9 is numbered last but built second; unit IDs never renumber).
- U1 first (the seam and the table carry RC11's three unchanged), then U9 lays the page out for eleven bars and their notes before any new bar exists, so no stress unit meets a red fit arm it has no room to fix.
- U2 needs no engine code and lands next. Then the engine stresses, smallest first: U3, U4, U5, U6. U6 comes last because it reuses U2's market edit and proves Combined's convergence at U5's tax top.
- U7 measures Refresh, adds the closing e2e arms and walks the page; U8 closes the docs.
- Each stress unit lands its own row and bar and removes its own words from the stopgap, so the page grows one stress at a time and the stopgap shrinks with it until U6 deletes it (R12). A unit whose bar or notes still turn a fit arm red fixes it in that unit, measured first on the failing seed (insight 192).
- The ACA cliff partial (TODO's ON THE CLOCK, on or after 2026-12-12) comes before any unit that day; a `verify:aca` red then is that clock, not this build.

---

## Implementation Units

### U1. The params seam and the stress table

- **Goal:** the runner can carry a params edit on a stress copy, and every stress site reads one table; RC11's three stresses send exactly today's requests, and only their failure and same-count words change (R9, R11).
- **Requirements:** R7, R8, R9, R11, R14; KTD1, KTD7, KTD8, KTD9.
- **Dependencies:** none.
- **Files:** `src/ui/workbench/whatIfRun.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/workbench/useStress.ts`, `src/intake/stress.ts`, `src/ui/screens/retirement/stressView.ts`, `src/ui/screens/retirement/StressTest.tsx`, `src/viz/charts/stressBarsOptions.ts`, `src/ui/copy.ts`, `e2e/rc-screens.spec.ts` (the RC11 arms); tests `src/ui/workbench/__tests__/stressRun.test.ts`, `src/intake/__tests__/stress.test.ts`, `src/ui/screens/retirement/__tests__/stressView.test.ts`, `src/ui/__tests__/copyGuard.test.ts`.
- **Approach:**
  1. Add the optional params edit to `DraftCopy`; `copyRunFor` applies it after the copy's build and before `futuresDiffer`.
  2. Move RC11's ids into one table per KTD8, with its display order and composition order (KTD9); `useStress` subscribes per table entry instead of a fixed four.
  3. Make the tests that count stresses read the table, so each later unit adds an entry without editing them. Today they pin RC11's three by hand:
     - `stressView.test.ts`: the stopgap literal and the notes list on `retired` (~:87–93), and the tray rows and Edit list compared with `toEqual` on `health` and `retired` (~:166–191).
     - `stressRun.test.ts`: the asks' keys and `chosenStresses` (~:170–176), and the request counts (~:171–206), whose lanes are built for RC11's four bars only (~:162), so a new id's slot would get a real lane in jsdom.
     - `e2e/rc-screens.spec.ts`: the motion arm's painted count on `health` (~:3634), the tray arm's row count on `health` and `datesplit` (~:3643), and the label counts and per-seed `names` (~:3553, 3567–3571).
     Each later unit still adds its own copy slots' render samples (`copyGuard.test.ts`, "every slot has a render sample").
  4. Reword `copy.stressBarError`, and `copy.stressBarNoCount` where it reports an engine refusal, so no failure's words promise that Refresh or waiting helps (R11): the stress couldn't be worked out on the plan's futures, so it shows no count.
  5. An `indeterminate` engine result is a failed run on both routes (R11). Today the date route turns its survival fraction of 0 into an offset reading that prints "0 of 10" (`whatIfReading` in `whatIfRun.ts`, which reads `survivalFraction` without looking at `headline.outcomeState`). The reading becomes null there instead. `whatIfReading` serves every what-if surface (Probability's tray, Comparisons), so the fix reaches them too, and rightly: a refusal is never a count anywhere.
  6. Replace `copy.stressNoneMoves`' every-bar-equal trigger with R9's notes (`stressView.ts`): the grouped same-count line, the floor case, and the above-Baseline and Combined lines, each from a fixed sentence the table entry carries. Of RC11's three only Social Security can rise (built: a smaller benefit is less income, which can fall under the marketplace discount's income limit or a step of Medicare's income surcharge and save more than it costs; `src/intake/stress.ts`' docblock), so its sentence lands here; the other two only add costs or take a discount away, and carry none.
  7. Offer gates may read the copy's built params (KTD7), decided before any request. Built with U3, whose drop gates are the first to read them: no RC11 gate does, so a seam built here would have had no test.
- **Patterns to follow:** `copyRunFor`'s one core; RC11's refusal words (`REFUSAL_WORDS`); `survivorOopMedicalReal` as a presence-keyed top-level param.
- **Test scenarios:**
  - RC11's three stresses produce byte-equal requests before and after.
  - A copy with a params edit that lowers a market mean reaches `engine.run` with the edited params and the plan's seed, paths and horizon.
  - A params edit that changes `maxHorizonYears` is refused `futures-differ` before any request.
  - The params edit never writes the committed answer's params (a frozen-object spy).
  - Combined with a draft stress and a params edit applies both (one request carries both). Moved to U2, the first params edit.
  - A failed run keeps its named slot, draws no column, and its note names it in words that never offer Refresh.
  - An `indeterminate` result on a date-route copy shows its failed words, never "0 of 10", on the stress page and in Probability's what-if half.
  - Two of three stressed bars at Baseline's count: the grouped line names exactly those two. A Baseline of "0 of 10": the line says no stress can read lower. A bar above Baseline draws its stress's sentence, and Combined holding it draws Combined's line.
  - A stress refused by a compiled-params gate makes no request, and Combined runs without it. Moved to U3, the first such gate.
- **Verification:** the RC11 unit files green, with only the expectations step 3 moves onto the table and R9 and R11 reword changed; the RC11 fit arms on `retired`, `health`, `dip` and the tray arm's `datesplit` green on Windows (the `health` arm's `stressNoneMoves` assertion becomes the grouped line).

### U9. The page laid out for eleven bars (built second, after U1)

- **Goal:** before any new bar exists, the page has room for every bar, tray row and note the build will add, at his 1440×731 window and on the phone.
- **Requirements:** R9, R13; KTD8.
- **Dependencies:** U1.
- **Files:** `src/ui/screens/retirement/StressTest.tsx`, `src/ui/screens/retirement/stressView.ts`, `src/viz/charts/stressBarsOptions.ts`, `src/viz/palette.ts`, `src/ui/kit/Slider.tsx` (an optional value-text prop, so other trays are untouched), `src/ui/copy.ts`, `e2e/rc-screens.spec.ts`; tests `src/viz/charts/__tests__/stressBarsOptions.test.ts`, `src/viz/__tests__/colorblind.test.tsx`, `src/ui/screens/retirement/__tests__/stressView.test.ts`.
- **Approach:**
  1. Load the four design skills and `dataviz` first (`CLAUDE.md`).
  2. Plant the worst case into the live page and measure it (insights 097, 192): eleven candidate bars with their names, and the worst-case notes (every refusal a seed produces for a stress left on, such as "at retirement" on `retired`; R9's lines; the state clause). Measure at 1440×731 and on the phone (390 px wide) against today's room: `dip`'s handle has 11 px. The chart is a fixed 230 px at his window (`STRESS_CHART_HEIGHT`), so the notes grow the page.
  3. Decide and build from that measurement: the phone's form (each of eleven columns gets about 30 px, so horizontal bars there are the first candidate), the laptop count label's form (the widest count, "better than 9 in 10", is about 130 px at the 14 px label against an eleven-bar slot of about 110 px, and today only the phone wraps it), and the notes' budget.
  4. Size the tray's fixed value cell (`StressTest.tsx`, sized for "200% higher") to the widest value each new range allows ("5 yrs. longer" at least), measured at 1088 and on the phone.
  5. Give the kit Slider value text, so a screen reader hears each value with its unit ("20% drop", "5 years longer", "1 point higher").
  6. Assign the six new bars' colour slots and the default order's neighbour-pair rows (`RC_PAIRS`). The names under the bars and the printed counts carry each bar, never the hue (ref §2.13), so a pair Edit makes adjacent needs no verdict row of its own.
  7. Remove the plants.
- **Test scenarios:**
  - With eleven planted bars and the worst-case notes, the bars and the tray fit one frame at his window down to the ACTION ITEMS handle, the page's "this is a model" caveat (`docs/product.md` R13) inside; on the phone, no sideways scroll and the caveat reached.
  - No count label overlaps another at his window with eleven planted ceiling counts.
  - A slider's accessible value carries its unit.
- **Verification:** the RC11 fit arms green on Windows (`-g`) with the plants and again without them.
- **As built (2026-12-08), from the plant's measurements** (eleven bars at the ceiling count, his window and the phone):
  - The ceiling's count (126 px on one line) outgrew an eleven-bar slot (111 px), so past six bars every count wraps onto two lines (`STRESS_ONE_LINE_COUNTS_MAX`).
  - On the phone eleven columns were 22 px each, so the phone draws the bars across: a row per bar, its name and size in a fixed left column, its count past the bar's end (`stressPhoneHeight`).
  - At his window the notes run in three columns. The stresses a plan can't run now share one line under the chart (`copy.stressNotRun`), with each one's reason in the tray. The chart's spare top and bottom spacing came off (230 → 218 px, the plot unchanged).
  - **The notes' budget is six:** with eleven bars and six notes (the same-count line, two above-Baseline lines, Combined's line, the not-run line and the state clause) the handle lands at 726.6 px of 731, and a seventh note does not fit. U5 measures its state-tax note against this budget (the not-run line's form, or its bar's tray row, before a line of its own), and an above-Baseline sentence stays one sentence.
  - Colour slots reserved (`stressView.ts`' `STRESS_COLOR` docblock): market drop now 5 red, market drop at retirement 2 orange, higher taxes 11 teal, longer lives 7 orchid, higher inflation 10 sand, lower returns 9 deep indigo. Nine `RC_PAIRS` rows cover every neighbour pair in the default order, each at the floor (the weakest is red beside orange, 0.102).
  - The tray's size cell is 8rem ("10 years longer" measures 111 px), and the kit Slider's optional `valueText` gives a screen reader each size in its row's own words.

### U2. Lower returns

- **Goal:** the "Stocks and bonds earn X points less on average every year" bar.
- **Requirements:** R3, R7, R10; KTD2.
- **Dependencies:** U1, U9.
- **Files:** `src/intake/stress.ts` (its table entry, with U9's colour slot, and its range), `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`; tests as U1's.
- **Approach:** the edit builds a new market with both means lowered, through one helper U6 reuses for its own returns (KTD6.6). The first params edit also builds Combined's fold (moved from U1, which had none to test it on): the table's composition order (KTD9) and `applyStresses` handing back the composed params edit beside the draft, so one request carries both; its start and range are the pilot's call, recorded in `stress.ts`'s docblock (R10). This unit's commit removes "lower returns" from the literal `copy.stressStopgap` (R12; the e2e arm compares against the constant, so it stays green) and adds the new copy slots' render samples (`copyGuard.test.ts`).
- **Test scenarios:**
  - The stressed run's market means are each the plan's minus X; the stock and bond spreads and the correlation are unchanged; `productionMarket.value` is unchanged after (deep-equal to a snapshot).
  - On `retired` the bar's count is at or below Baseline's; the seed where it moves a whole step is named (insight 174).
  - A size outside the range is refused `size-outside-range`.
- **Verification:** the bar on `retired`, `health` and `dip` in the dev app, with each count read against a scratch probe through the app's own calls; the RC11 fit arms on those seeds and the tray arm's `datesplit` green on Windows (`-g`).
- **As built (2026-12-08, b9-46):**
  - The range is 1 to 3 points, step 1, starting at 1 (`STRESS_RANGES`' docblock says why: RightCapital's own asset-return start did not survive the screenshots, so it starts where its inflation row does; at 3 a 50/50 mix of the production market earns about nothing after inflation). Its words: "Lower returns" under the bar, "1 point less" for the size, and the tray's "Stocks and bonds each earn less on average every year than your plan assumes".
  - **Lower returns can read above Baseline, so it carries R9's sentence** (`copy.stressAboveLowerReturns`). R9 named only a longer life and higher inflation, but lower returns reaches the same lines Social Security does, another way: smaller savings pay smaller required withdrawals and less investment income, and less income can drop under the marketplace discount's limit or a step of Medicare's income surcharge (`src/intake/stress.ts`' docblock). On every seed measured it only lowered the count.
  - Combined's fold: `STRESS_COMPOSITION_ORDER` beside `STRESS_IDS`; `applyStresses` composes each params edit onto the one before it and hands the result back as `editParams`, which is the core's `DraftCopy` field, so `stressRunFor` needed no change. `stressOffer` and `applyStress` are now exhaustive switches over the ids, so U3–U6's new ids fail typecheck there instead of falling into the subsidy-rules branch.
  - Measured through the app's own calls (`buildSpineParams` or `runDateSearch` for Baseline; `stressRunFor` → `runEngine` → `whatIfReading` → `ringFace` for the bar), Baseline then 1, 2 and 3 points: `retired` 9 of 10 (88.05%) → 8 (78.35%), 7 (66.00%), 5 (51.85%), the seed where the start size moves a whole step; `health` 9 of 10 (94.50%) → 9 (87.85%), 8 (76.30%), 6 (63.50%), so at the start R9's grouped line names it; `surplus` "better than 9 in 10" at every size (99.95% at 3); `dip` 9 of 10 (88.65%) → 8 (82.27%), 7 (73.89%), 6 (64.07%); `datesplit` 9 of 10 (85.31%) → 7 (74.34%), 6 (60.91%), 5 (46.51%). The dev app at his window printed the same counts on `retired`, `health` and `dip`.
  - **The chart's credit got a band of its own at the laptop** (`stressBarsOptions.ts`, `spacingBottom` 8 → 16, off the plot; the chart's 218 px and the page's frame unchanged). With five bars `health`'s last name ("every stress at once") ran 20 px into "Highcharts.com"; four bars cleared it by 10 px, and every unit that adds a bar pushes the last name further right. U9's eleven-bar plant missed it because the chart-text audit (`e2e/hcTextAudit.ts`) checks data labels against marks and each other, never an axis label against the credit. Measured clear afterwards on `retired` and `health`, at his window and on the phone (where the bars lie across and the credit was already clear).

### U3. The market drops (engine)

- **Goal:** the "Stocks drop X% right away" and "Stocks drop X% the year you stop working" bars.
- **Requirements:** R1, R2, R7, R8, R13–R17; KTD3, KTD7.
- **Dependencies:** U1, U9.
- **Files:** `src/shared/model.ts` (the presence-keyed parameter), `src/engine/decumulation.ts` (the opening-drop helper beside `stepYear`; `runDecumulation`'s call), `src/engine/simulate.ts` (`validateParams` arm; the shock year's stock return set to 0 where `realStock` is formed; the list handed to all four decumulation calls), `src/engine/taxOverlay.ts` (the year loop's call: the state, the buckets, the per-person pre-tax ledger and the inherited ledgers scaled together), `src/intake/stress.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/marketShock.test.ts` (new), `src/engine/__tests__/simulate.test.ts` (R19 arm), the U1 test files.
- **Approach:**
  1. The parameter is KTD3's non-empty list of {plan year, drop}; `validateParams` refuses what is malformed in every world (insight 203): an empty list, a repeated year, a non-finite drop, a drop below 0 or above 1 (holdings below zero), and a year outside the horizon.
  2. Part 1 of KTD3 at the opening of each shock year, after the prior-year-end reads and before the year's withdrawal, through the one helper both loops call, on every balance inside the total.
  3. Part 2 of KTD3: the shock year's stock return is 0, its normal still consumed.
  4. Hand the list to all four decumulation calls (the full and floor passes of the plain loop and of the overlay); the named futures read the same loops.
  5. The offer gates, with the seam U1 left to them (U1's step 7): the offers decided from the plan as compiled (the committed answer's own `buildTableBase`), and the copy's writer re-checking the same. No stocks (`stockWeight` 0) refuses both drops; an all-retired plan, or a working plan whose base stop offset is 0, refuses "at retirement" and points to "now" (R2).
  6. This unit's commit removes the market drops from the literal `copy.stressStopgap` (R12) and adds the new copy slots' render samples.
- **Execution note:** write the byte-identity and CRN tests first; they must be green before the shock exists.
- **Test scenarios:**
  - Absent: every existing engine golden byte-identical; `pnpm engine:identity` IDENTICAL on every key.
  - Present at year 0 with a 20% drop on the spine: the opening stock holding is 80% of the undropped one, the year-0 withdrawal comes out of the dropped total, year 0's stock return is 0 and its bond return the drawn one, and every later year's returns are the drawn ones, derived by hand from `buildDraws`' normals (an independent path, DND 012).
  - The tax-aware loop at the same shock, on a couple with per-person RMDs and an inherited IRA: the state's stock holding falls by the drop; every bucket, each person's pre-tax ledger and the inherited ledger fall by the state total's ratio before the year's withdrawal is sized; buckets plus ledgers still equal the state at year end; the taxable basis is unchanged.
  - On a working plan's floor track, the floor pass's survival moves under the drop.
  - CRN: the same normals are consumed with and without the shock (draw counts and order equal).
  - At year k on a date-route copy: the shock lands at the opening of the copy's stop offset, read off `planBase.stopOffsetYears`.
  - Combined with both drops on a date-route copy (`dip`): both shocks land, each in its own year, and no other year moves.
  - All-stock and all-bond plans: an all-bond plan is refused by name; an all-stock plan moves by the full drop. A date-route copy at stop offset 0 refuses "at retirement" by name and makes no request.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** both bars on `retired` (now only), `dip` (both) in the dev app; counts read against a probe; the RC11 fit arms on those seeds and the tray arm's `datesplit` green on Windows (`-g`).
- **As built, the engine half (2026-12-08, b9-46; steps 1–4, no bar yet):**
  - `SimulationParams.stockShocks` (`StockShock` in `src/shared/model.ts`); `validateParams` refuses a non-list, an empty list, a non-object entry, a drop outside [0, 1] or non-finite, a year outside the horizon or not whole, and a year named twice. `stockDropAt` and `droppedState` beside `stepYear` (`src/engine/decumulation.ts`); `runDecumulation` takes the list as its new last argument; `simulate` zeroes a shock year's stock return where `realStock` is formed, hands the list to both spine passes and, through `taxInputs`, to both overlay passes.
  - **The inherited ledgers needed more than KTD3 said.** Scaling `l.balance` at the drop did nothing: a ledger's year captures its terms at the top (`inheritedYearTerms`: `top`, the pace, the room) and the year end rebuilds the balance from the room, while `totalBefore` sums `top`, so the year-end growth scale smeared the ledger's undropped $12,000 across every account (insight 093; the per-destination test caught it, every account off by the same 0.97945). Built: the drop now lands before the ledgers' year, and `inheritedYearTerms` takes the drop ratio. The law's minimum still reads the December balance; `top`, an exit, the last year's take-it-all, the pace, the floor and the room read what the account holds after the drop. Absent, `held` is the same number as the December balance.
  - The year-by-year table (`ledgerRows`) refuses a run carrying a drop, by name: its opening row is taken before the drop lands. Nothing asks both today; the register's *Only two named futures…* "crash in year one" lifts it when it builds the row's drop.
  - Tests: `src/engine/__tests__/marketShock.test.ts`, every figure by hand. It covers the spine at years 0 and 1 (the drift-held stocks), a drop that runs the path out, `simulate` on a market with no spread (part 2, including a drop of 0), futures paired before the shock year on a drawn market, every `validateParams` arm, the table's refusal, and each overlay destination on both pre-tax branches (per person and pooled). The tests also cover the basis unmoved and an empty path with no NaN.
- **Left for the intake half (steps 5–6), a prescription:**
  - **The ids** go first in `STRESS_IDS`, in RightCapital's order: `'drop-now'`, `'drop-at-retirement'`. They go last in `STRESS_COMPOSITION_ORDER` (each appends its own `StockShock`; the gate keeps their years apart). Ranges: 5 to 50, step 5, start 20, both (the pilot's call, in the docblock). Colours: 5 and 2.
  - **The facts.** The offer gates need facts the draft can't give: the compiled `stockWeight`, and the stop offset that only a date route's outcome knows. Add `StressPlanFacts { stockWeight; stopOffsetYears }` to `stressOffer`, `applyStress` and `applyStresses`. Compute it once from the committed answer's `buildTableBase(answer.draft, outcome)`: in `useStress` (memoized with the offers), and in `copyRunFor` by passing `planBase.params` as `makeCopy`'s third argument, which `whatIfRunFor`'s lambda ignores.
  - **The gates:** `stockWeight` 0 refuses both drops (`no-stocks`, carrying its id so the tray's two lines name each); an undefined stop offset refuses "at retirement" (`no-work-years`); 0 refuses it too, pointing to "now" (`stops-this-year`).
  - **The writers:** `editParams: (p) => ({ ...p, stockShocks: [...(p.stockShocks ?? []), { year, drop: size / 100 }] })`, with year 0 for now and the stop offset for retirement.
  - **The words:** names "Market drop now" and "Market drop at retirement". Tray: "Stocks fall right away, at the start of your plan" and "Stocks fall in the year you stop working". Size: `${pct}% drop`. Each drop can read above Baseline the way lower returns can (smaller savings, smaller required withdrawals and yield), so move `copy.stressAboveLowerReturns` to one slot naming the bar and give all three that slot. The stopgap becomes "Higher inflation, higher taxes and longer lives come with B9’s stress-test build."
  - **The e2e trap:** `e2e/rc-screens.spec.ts` derives each seed's bars from the table (`stressNamesAtStart`, `stressTrayRowsAtStart`) with no answer in hand, so on `dip` and `datesplit` it can't know whether "at retirement" is offered. Either read the stop offset off the page (`[data-stress-reads-at]` already names the year) or pin each date seed's offer by name from a probe. Never let the expected bar list come from the code under test.
- **As built, the intake half (2026-12-08, b9-47; steps 5–6):**
  - As prescribed: the ids first in `STRESS_IDS` and last in `STRESS_COMPOSITION_ORDER`, 5 to 50 in steps of 5 from 20 (the docblock's reasons: RightCapital's own 20 for "now", "at retirement" starting beside it, 50 about the worst calendar year US stocks have had), colours 5 and 2, the writers appending their own `StockShock`. The facts are one derivation, `planFacts(params, stopOffsetYears)`, read by the page's hook through `stressPlanFacts(answer)` (`src/ui/workbench/stressRun.ts`, off the answer's own `buildTableBase`) and by the runner's writer through `makeCopy`'s third argument, `planParams`. The hook's offers are null where the answer builds no run, where Shell already shows its waiting words.
  - **The gates' order:** no stocks first for both drops, so "at retirement" never points to a "now" that is refused too; then `no-work-years` (nobody's work status is working: the spine), then `stops-this-year` (a stop offset of 0).
  - **The refusals' words**, each checked against every plan that reaches it (insight 101): "Market drop now: your plan holds no stocks, so there is nothing to drop." (a run with no accounts, a $0 total, or every account in bonds and cash); "Market drop at retirement: nobody in your plan is still working, so there is no stop year for it to fall in. Market drop now falls at the start of your plan."; "Market drop at retirement: the stop year your plan’s answer uses is your plan’s first year, where Market drop now already falls." The $0-total case surfaced a pre-existing gap, filed Tier 2: *A plan whose accounts all hold $0 today is run all in bonds…*.
  - **Above Baseline: one line per reason, not per bar.** Each table entry's `above` is now a slot taking the names of every bar above Baseline for that reason (`slots.stressAboveSmallerSavings` for both drops and lower returns, `slots.stressAboveSocialSecurity`), so three bars rising for one reason take one line, inside U9's six-note budget. With one name, each reads exactly as U1's and U2's sentences did.
  - **Counts through the app's own calls** (a scratch probe: the date search or the spine run for Baseline, `stressRunFor` → `simulate` → `summarize` → `whatIfReading` → `ringFace` per bar), Baseline then each drop at 20% (and "now" at 10/30/50): `retired` 9 of 10 (88.05%) → now 8 (76.45%; 82.45, 69.20, 50.05), the seed where the start size moves a whole step, "at retirement" refused (`no-work-years`); `health` 9 (94.50%) → now 9 (88.45%), "at retirement" refused; `dip` (stop offset 5) 9 (88.65%) → now 8 (78.47%), at retirement 8 (77.74%, its drop landing in year 5), Combined 4 (37.09%) with both drops in their own years; `datesplit` (offset 9) 9 (85.31%) → now 8 (77.46%), at retirement 8 (77.51%). Every size ran monotone.
  - **Colours against the neighbours a refusal makes:** U9 measured the eleven-bar order only. On a retired plan "at retirement" is refused, so "now" (red) sits beside Social Security's light green (0.10 floor cleared; a row in `RC_PAIRS`), and on a working plan "at retirement" (orange) does too, at 0.084 under deuteranopia: a `cue` row, the bars' names and counts, until U5 puts higher taxes between them. U5 inherits the lasting one (its step 7): red beside U9's teal measured 0.063.
  - **The fit arms:** the nine RC11 arms green on Windows; the handle at his window at 661.7 (`retired`), 686.0 (`health`) and 667.7 (`dip`) of 731; `datesplit`'s Refresh with six runs landed in 18.3 s.
  - **The e2e trap**, the first way: `stressFactsOnPage` reads the stop year off `[data-stress-reads-at]` (the ring's caption: the plan's first year plus the offset every bar reads) and the stock share off `householdStockWeight`, so the expected bars on `dip` and `datesplit` come off the page's own year, never off a date answer the spec can't compute.

### U4. A longer life (engine)

- **Goal:** the "Each of you lives N years longer" bar.
- **Requirements:** R6, R7, R9, R13–R17; KTD4.
- **Dependencies:** U1, U9.
- **Files:** `src/shared/model.ts`, `src/engine/simulate.ts`, `src/engine/longevity.ts` (only if the cap reads best there), `src/intake/stress.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/longevity.test.ts`, `src/engine/__tests__/lifespanShift.test.ts` (new), `src/engine/__tests__/simulate.test.ts`.
- **Approach:** the shift is applied once after `sampleCouplePath`, capped at the table's last age, before any reader of the death offsets; refused in `fixed-horizon` mode, and `validateParams` refuses a non-finite or negative shift. Its table entry carries R9's above-Baseline sentence (KTD4). This unit's commit removes "longer lives" from the literal `copy.stressStopgap` (R12) and adds the new copy slots' render samples.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - Present with N = 5: each person's death offset is the unshifted one plus 5, or that person's cap of 119 − current age where it is lower, computed from the uniforms through the life table by hand; no death moves earlier.
  - The survivor is re-read from the shifted offsets: a couple where the cap reorders the deaths gets the shifted survivor, and the survivor benefit starts at the shifted first death.
  - No path's horizon ends before its last death (the cap).
  - CRN: the same uniforms and normals are consumed with and without the shift.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** the bar on `retired` and `health`; the count against a probe; the share of paths that hit the cap, measured and written in the docblock; whether any seed's bar lands above Baseline, found or ruled out by the probe; the RC11 fit arms on those seeds and the tray arm's `datesplit` green on Windows (`-g`).
- **As built (2026-12-08, b9-47; engine and intake in one commit):**
  - `SimulationParams.lifespanShiftYears` (`src/shared/model.ts`); `validateParams` refuses a non-finite shift, one not a whole number ≥ 1 (one OFF shape, as the drops' list), and one on a `fixed-horizon` run. In `simulate`'s path loop, right after `sampleCouplePath`, each death becomes `max(d, min(d + N, 119 − currentAge))` and the horizon the shifted last death: one array every reader already reads, so the named futures (their scores ride the same loop) carry it too, and nothing needed refusing. The outer `max` keeps a death the table drew at its edge from moving earlier.
  - **The cap is never a drawn death:** the sampler's last drawable year sits below the table's last age (a man of 61 draws deaths 5 to 52 years out, and 57, never 58), so a capped death is one no unshifted run can reach. The equivalence test therefore takes the plain shift (`health`, deaths 20 and 26 → 25 and 31: the shifted run equals, ledger row for ledger row, the unshifted run on scores drawing 25 and 31); the cap and the reorder it causes are checked by hand on a flat couple (112 and 110, caps 7 and 9: 945 unshifted, 920 shifted with him now dying first) and on a single person at 112 (every path's end balance names its shifted death).
  - **Intake:** `'longer-life'` after Social Security in the page's order (RightCapital's), after lower returns in Combined's; 1 to 10 years from 5 (`STRESS_RANGES`' docblock); no offer gate (every intake run samples lifespans); colour 7. Words: "Longer life" / "5 years longer"; tray "Everyone in your plan lives longer than the life tables expect"; R9's line "Longer life reads above your plan: when both of you live longer, more of the years are lived as a couple, with two Social Security checks and joint tax brackets, which can cost your savings less than years alone." ("both of you" holds wherever it shows: one person's longer life adds years only at the end, so it can only lower the count). The stopgap: "Higher inflation and higher taxes come with B9’s stress-test build."
  - **Measured through the app's own calls** (Baseline → 5 years; then 1, 3, 10): `retired` 88.05% → 8 of 10 (79.20%; 86.65, 83.15, 69.80); `health` 94.50% → 9 (90.35%; 93.75, 92.00, 85.90); `dip` 88.65% → 9 (85.80%; 88.13, 86.99, 83.23); `datesplit` 85.31% → 8 (79.59%; 84.23, 82.06, 73.83). Monotone in size, no seed above Baseline. The cap binds on almost no draw: of 4,000 drawn deaths, 0 at 5 years and 5 at 10 on `retired`, 1 and 8 on `health`.
  - **Colours:** orchid beside out-of-pocket's salmon (`health`) and beside lower returns' deep indigo (`retired`, which refuses both health stresses) each clear the floor: `RC_PAIRS` rows marked "until U6", when higher inflation lands between them.

### U5. Higher taxes (engine)

- **Goal:** the "Every tax you pay is X% higher" bar. Its tray sentence quotes the size in dollars, as RightCapital's own example does ("each $1,000 of tax becomes $1,200" at 20%), so "X% higher" can't be read as X points on every bracket beside the points-sized rows.
- **Requirements:** R5, R7, R10, R11, R13–R17; KTD5.
- **Dependencies:** U1, U9.
- **Files:** `src/shared/model.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/payrollTax.ts`, `src/engine/taxOverlay.ts` (`GROSS_UP_MAX_PASSES` and its derivation; the working-year check), `src/engine/magiLandscape.ts` (`marginalOrdinaryRate` scaled; `bracketTopLineValue` left on the unscaled table), `src/engine/simulate.ts` (`validateParams`), `src/intake/stress.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/taxOverlay.test.ts` (the convergence sweep at the range's top), `src/engine/__tests__/taxRateScale.test.ts` (new), `src/engine/__tests__/stateTax.test.ts`, `src/engine/__tests__/magiLandscape.test.ts`.
- **Approach:**
  1. List every reader of a tax rate before the edit (insight 173): the ordinary producer, the capital-gains rates, the surtax, the state rate, the payroll taxes, the rails and the marginal readout, and every tax a working year's check charges (`taxOverlay.ts`, the pay-check block). Make each read the factor where the rate charges tax or is read as a marginal rate, never on the bracket table (KTD5).
  2. `validateParams` refuses a non-finite factor, one at or below 0, and one above 1.2, the factor the pass cap is proven at (KTD5). The slider's range sits in `stress.ts` under that top; its start is 20%.
  3. Raise `GROSS_UP_MAX_PASSES` to the count KTD5's corner formula gives at f = 1.2, and rewrite the derivation's comment at that factor. Re-run the gross-up convergence sweep at f = 1.2 alone; every case converges inside the new cap. The Combined arm (with the top inflation shift) is U6's, the first unit that has both.
  4. A run that still fails is a failed run: R11's words (U1), never words that offer Refresh.
  5. Where the factor can't reach part of a state's tax (Scope Boundaries: an unpriced state, or a Pennsylvania working year's tax on pay inside W), the bar's note says which part isn't raised.
  6. This unit's commit removes "higher taxes" from the literal `copy.stressStopgap` (R12) and adds the new copy slots' render samples.
  7. **Its colour against a refusal's neighbour** (found by U3, 2026-12-08): every retired plan refuses market drop at retirement, so on a retired plan market drop now (red, 5) sits beside higher taxes for good, and U9's reserved teal (11) measured 0.063 against red under deuteranopia, under the 0.10 floor (orange against teal, the working plan's pair, clears it). Measure the free slots against both red and orange, and against Social Security's light green on the other side, and take one that clears all three; only where none does, keep teal with a `cue` row in `RC_PAIRS` (the precedent: Social Security beside out-of-pocket medical). Then drop U3's interim rows that name "until U5" in `src/viz/palette.ts`.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - A $100,000 single-filer ordinary income at factor 1.2: federal tax equals 1.2 times the hand-figured 2026 tax from the published brackets (an independent oracle).
  - Bracket edges unchanged: income at an edge is still at that edge, and `bracketTopLineValue` returns today's top for the 12%, 22% and 24% lines under the factor.
  - NC at factor 1.2: the state tax is 1.2 times today's on the same base.
  - A working seed's year-0 payroll tax is 1.2 times the hand-figured statutory figure.
  - The bracket-fill rail at a 12% top aims at the same edge and prices the stressed rate.
  - The convergence sweep at f = 1.2 converges inside the new cap.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** the bar on `retired`, `healthnc` and `dip` in the dev app; the count against a probe; the RC11 fit arms on `retired`, `dip` and the tray arm's `datesplit` green on Windows (`-g`; no RC11 arm runs on `healthnc`).
- **As built (2026-12-09, b9-48; engine and intake in one commit):**
  - `SimulationParams.taxRateFactor`; `validateParams` refuses a non-finite factor, one at or below 1 (1 is a second OFF shape, as the drops' and the longer life's), one above `ENGINE_MAX_TAX_RATE_FACTOR` (1.2, `src/engine/engineDomain.ts`), and one on a tax-blind run (no tax to raise: a desynced caller, never a silent no-op).
  - **The producers take an optional factor, presence-keyed:** `ordinaryPlusCapitalGainsTax` scales its sum (each band, both gain rates and the surtax are a rate times a base the factor never touches, so one multiply scales every rate), `stateIncomeTax` scales the rate (`StateTaxYearContext.rateFactor`), `payrollTaxForYear` the three rates. The overlay carries it on `TaxYearInputs`, `GrossUpContext` and the working-year floor (`WorkingYearFloorContext` → `PreparedWorkingYearFloor`), so the gross-up's federal and state tax, the floor's readings and state pair, both charges, Pennsylvania's tax on the outside income and the pay check's payroll tax all charge it. `federalTaxBesideSs` takes it as a REQUIRED argument, so no caller in the overlay can leave it out. A planted fault at each of the 15 sites (the overlay's 9 carries, the 4 refusal arms, the Additional Medicare rate, the simulate pass-through) turned `taxRateScale.test.ts` red.
  - **`marginalOrdinaryRate` is not scaled (step 1 reached nothing):** no engine path calls it. Its one reader is the health sheet's readout of the plan's own run, which a stress never draws. Every bracket edge reader (`bracketTopLineValue`, `nextBracketEdgeAbove`) is untouched by construction; the test fills a conversion to the 12% top under the factor and lands on the same edge with the same dollars, paying 1.2 times the tax.
  - **The pass cap is 768** (192 × 4; the derivation above `GROSS_UP_MAX_PASSES`): at k = 0.936 the self-limiting corner needs about 450 passes and the conservative unbounded tail about 699. An 8,640-point scan of real fixed points peaked at k = 0.7799 at the law's rates (the 15→20% straddle corner, under the 0.78 the cap was sized for) and 0.869 at f = 1.2 (the 37% tail with the torpedo uncapped). At f = 1.2, 12 of its 17,280 runs threw at the old 192 cap, all on a $1,000,000 benefit, and all converge at 768. The f = 1.2 sweep in `taxOverlay.test.ts` pins that input (planted back to 192, it reds) and a slope arm at 0.869.
  - **Intake:** `'higher-taxes'` after the two drops in the page's order (RightCapital's), after lower returns in Combined's. 5 to 20% in steps of 5, starting at 20, the top (`STRESS_RANGES`' docblock): the slider can only make it milder. No offer gate. Its R9 line is the smaller-savings one (each year's bigger tax is drawn from the savings; its own year's bigger draw only adds income), shared with the drops and lower returns.
  - **The colour is blue (slot 0), not U9's teal:** teal measured 0.063 against red and green 0.057; blue clears red (0.202), orange (0.325) and light green (0.247). Umber clears all three but is the inherited IRA's, always zigzag. Blue's two weak pairs are neighbours a refusal makes: Baseline (0.074, a plan with no stocks refuses both drops) and orchid (0.068, a plan with no Social Security benefit). Each is a `cue` row in `RC_PAIRS`; U3's two "until U5" rows are gone.
  - **The state the factor can't reach (step 5) is a tray line, not a note:** U9's six-note budget stays whole. `taxStressUnreached` reads the plan's priced state off the BUILT overlay (`StressPlanFacts.pricedState`). An unpriced state reads "Higher taxes doesn’t raise state income tax, which isn’t priced yet." (beside the page's own state clause under the chart). Pennsylvania with a stop year after the first reads "Higher taxes doesn’t raise Pennsylvania’s tax on your pay in your working years." North Carolina, Florida and a retired Pennsylvania plan draw no line. The tray arm checks the line on `health` and `datesplit`.
  - **Words:** "Higher taxes" / "20% higher"; the tray's "Every tax you pay rises by this share, every year: 20% turns each $1,000 of tax into $1,200"; the stopgap "Higher inflation comes with B9’s stress-test build."
  - **Counts through the app's own calls** (Baseline, then 5, 10, 15 and 20%): `retired` 88.05% → 87.65, 87.35, 86.90, 86.70; `health` 94.50% → 94.50, 94.40, 94.20, 94.15; `healthnc` 93.85% → 93.55, 93.40, 93.15, 93.05; `dip` 88.65% → 88.52, 88.43, 88.38, 88.26. Every one stays "9 of 10", so R9's grouped line names Higher taxes on each: these plans pay little tax (`retired`'s median lifetime tax $133,666, $160,505 at 20%). Monotone in size, none above Baseline. The dev app at his window drew the bar and the tray line on `retired`.
  - **The fit arms:** the nine RC11 arms green on Windows; `datesplit`'s Refresh with eight runs landed in 24.8 s.

### U6. Higher inflation (engine and intake)

- **Goal:** the "Prices rise X points faster every year, and your investments' returns don't keep up" bar.
- **Requirements:** R4, R7, R8, R9, R10, R13–R17; KTD5, KTD6.
- **Dependencies:** U1, U9, U2 (its market-edit helper), U5 (its tax top, for the Combined convergence arm).
- **Files:** `src/engine/priceIndex.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/payrollTax.ts`, `src/engine/magiLandscape.ts` (its calls into the index's readers), `src/engine/healthOverlay.ts` (the poverty row, the IRMAA lines and `comparedMemo`'s key only; Part B and D untouched), `src/engine/taxOverlay.ts` (the basis step), `src/engine/simulate.ts` (`validateParams` arm for the shift), `src/shared/model.ts`, `src/intake/intakeMap.ts` (the build option, and `compileIncomeStreams`' two call sites), `src/intake/priceFrame.ts`, `src/intake/oneTimeInflow.ts`, `src/intake/sanity.ts`, `src/intake/otherIncome.ts`, `src/intake/stress.ts`, `src/ui/workbench/whatIfRun.ts` (`DraftCopy`'s build-option field, passed into the copy's `buildTableBase`), `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/frozenNominalDeflation.test.ts`, `src/engine/__tests__/taxableBasisDeflation.test.ts`, `src/engine/__tests__/ssThresholdDeflation.test.ts`, `src/engine/__tests__/inflationShift.test.ts` (new), `src/engine/__tests__/ratedBudgetLine.test.ts`, `src/engine/__tests__/homeSale.test.ts`, `src/engine/__tests__/taxOverlay.test.ts` (the Combined convergence arm), `src/engine/__tests__/magiLandscape.test.ts`.
- **Approach:**
  1. Before the edit, list every caller of the price-index family and of each function that reads it (insight 173; KTD6.2's required argument makes typecheck the list's proof).
  2. Thread the shift through the price-index family (level, growth, frame step) as a required argument; key both caches on it (KTD6.1).
  3. Each engine reader in KTD6.2 passes the run's shift, the rails' calls in `magiLandscape.ts` included; Part B and Part D keep their direct, unshifted reads (KTD6.5).
  4. The build option, one step at a time:
     1. `DraftCopy` gains the option field and `copyRunFor` passes it into the copy's `buildTableBase` (KTD1).
     2. `buildTableBase` hands it down its call chain: `buildSpineParams` or `dateInputFor`, `buildDateInputBeforeLeftOver`, `buildParams` and `buildOverlay`.
     3. At the leaves: the home sale's deflator and the HSA catch-up ceiling take the shifted index; a rate-0 rated line takes the shifted deflator, and a rated line at its own rate keeps its unstressed factors (KTD6.3); `compileIncomeStreams` takes the inflation figure plus s at both call sites (KTD6.4); the one-time inflow's deflator (`oneTimeInflow.ts`) and `contributionCeilingInYear` (`sanity.ts`) take the shifted index.
  5. The stress copy's market takes KTD6.6's lowered real means through U2's helper.
  6. `validateParams` refuses a non-finite shift (insight 203); the slider's range lives in `stress.ts`'s `size-outside-range` check, as RC11's does.
  7. Re-run the gross-up convergence sweep at U5's tax top together with this unit's top shift (Combined). If it fails inside the cap, lower the inflation slider's top until it holds, never the proof.
  8. Its table entry carries R9's above-Baseline sentence ("costs fixed in dollars shrink in today's dollars").
  9. This unit's commit, the last stress unit, deletes `copy.stressStopgap`, its use in `stressView.ts` and the RC11 e2e assertion on it (`e2e/rc-screens.spec.ts`, the first `[data-stress-note]`) (R12), and adds the new copy slots' render samples.
- **Execution note:** the frozen-nominal pins are the oracle family; extend each with a shifted arm derived by its closed form (`Math.pow`), never through `cumulativePriceIndex`.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL; the Part B equality pin unchanged.
  - With a 1-point shift, the 2040 §86 threshold equals $32,000 divided by the closed-form level at the shifted rates.
  - The NC deduction, the senior bonus (2027–28), the surtax and 0.9% lines, the IRMAA lines and the taxable basis each move by their closed form.
  - One process computes a year's IRMAA lines unshifted, then shifted, then unshifted again; each matches its own closed form (the cache keyed on the shift).
  - The Part B and Part D schedules are byte-equal with and without the shift.
  - The stressed market's means are each (1 + m)(1.03)/(1.03 + s) − 1 of the plan's; spreads and correlation unchanged.
  - A rated budget line at "stays the same dollar amount" costs less in real terms by the closed form; a line at its own rate keeps exactly its unstressed factors, and a 15% line raises no throw; a home sale's taxable gain rises by its closed form; a no-COLA pension shrinks at (3% + shift); a `fixed-pct` stream keeps its raise and shrinks faster.
  - Social Security, the federal brackets and the wage base are unchanged.
  - The bracket-fill rail under the shift aims at the shifted §86 and senior-bonus lines.
  - The Combined convergence sweep (U5's tax top with this unit's top shift) converges inside the cap.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** the bar on `retired`, `healthnc`, `homesale` and `dip` in the dev app; each count against a probe; one seed where the bar lands above Baseline found or ruled out, its words read; the RC11 fit arms on `retired`, `dip` and the tray arm's `datesplit` green on Windows (`-g`; no RC11 arm runs on `healthnc` or `homesale`).
- **As built (2026-12-09, b9-49; engine and intake in one commit):**
  - `SimulationParams.inflationShift` (a fraction); `validateParams` refuses a non-finite shift, one at or below 0 (a second OFF shape), one above `ENGINE_MAX_INFLATION_SHIFT` (0.03, `src/engine/engineDomain.ts`) and one on a tax-blind run.
  - **The price path:** the shift is added to the rate of every calendar year AFTER the anchor; the anchor's own step (the price rise behind the household) stays as sourced, so the level and every growth read agree. The memo is keyed per shift. `priceShift` is a REQUIRED argument through `cumulativePriceIndex`, `cpiGrowth`, `framePriceStep` and every reader: taxCore's eight (the senior bonus, the deduction stack, both ordinary-tax functions, §86, both surtax functions, the ordinary taxable income), `StateTaxYearContext`, `payrollTaxForYear`, the health overlay's seven (the poverty row, copay help, the IRMAA frame and its memo, the CPI-U projection, the statute line), `magiLandscape`'s two contexts and `marketplaceLimitLineValue`, and the overlay's year context, gross-up, floor and Medicare charge. Typecheck listed them; the plan's own readers (the health sheet, Calibration, the tray, the drawers, the budget form) pass 0 by name, and `conversionLines`, `solveAnchor` and the working-year ledger read their params' shift. 361 test call sites took the argument by a TypeScript-compiler codemod, 61 test literals the field.
  - **Intake (KTD6.3, KTD6.4):** `TableBaseWhatIf.inflationShift` runs down an internal `buildParams(d, priceShift)` (the public `buildSpineParams` and `buildDateInput` stay at 0): the income streams at the market's inflation plus the shift, the home sale's deflator, the HSA catch-up ceiling (`familyScaleAt`'s runway frame), and a budget line at rate 0 on the shifted deflator while a line at its own rate keeps its unstressed factors. The build writes no engine field: the stress's params edit sets the run's `inflationShift` and its market from the same choice, so the two can't drift.
  - **The stress:** `'higher-inflation'` after the longer life in the page's order (RightCapital's), right after lower returns in Combined's (KTD9); 1 to 3 points from 1 (`STRESS_RANGES`' docblock); no offer gate; colour sand (10). Sand clears the floor beside orchid and salmon (U9's rows) and beside the marketplace discount's sky and lower returns' deep indigo (new rows, for a plan refusing one or both health stresses); U4's two "until U6" rows are gone. Words: "Higher inflation" / "1 point higher"; tray "Prices rise faster every year than your plan assumes, and your investments’ returns don’t keep up"; its own R9 line (`stressAboveFixedDollars`): "Higher inflation reads above your plan: a cost fixed in dollars, like a payment that stays the same amount, costs less in today’s dollars when prices rise faster, and less income can drop under the marketplace discount’s limit or a step of Medicare’s income surcharge." The stopgap is deleted (`copy.stressStopgap`, `stressView`'s notes, its tests and the RC11 e2e read).
  - **Combined's convergence (step 7):** U5's grids at f = 1.2 with the 3-point shift, from starts 2046 and 2066 (at a 2026 start year 0 sits on the anchor, where the shift moves nothing), every run inside 768, the 192-pass thrower included; the slope arm's household at 2046 reads k = 0.857 with and without the shift (the shift moves lines, never a rate). So the top stays 3 points.
  - **Counts through the app's own calls** (Baseline, then 1, 2, 3 points; the date seeds at a fixed band offset, 4 and 5): `retired` 88.05% → 77.95, 65.65, 51.95; `health` 94.50% → 87.40, 75.15, 62.50; `healthnc` 93.85% → 86.50, 73.60, 60.35; `budget` 70.10% → 58.65, 47.65, 36.20; `dip` 83.39% → 75.52, 65.99, 55.99; `datesplit` 66.08% → 51.44, 37.34, 25.47. Split at 1 point: the market half (real returns down about a point, KTD6.6) equals lower returns at 1 point on every seed probed (`retired` 78.35), and the fixed-dollar half alone costs about 0.3 (`retired` 87.75, `health` 94.20, `datesplit` 65.76). Monotone, none above Baseline; Combined with every stress at its top converges on all six seeds.
  - **Residual, harsh:** a plan built after the index's anchor year takes the shift from the anchor's step on the engine's frozen lines (the index is anchor-based) but from its own build year on intake's figures; no fresh plan is built after the anchor until the constants roll.
  - Seven planted faults turned `inflationShift.test.ts` red: the memo keyed on 0, each of the four refusals, the rail reading 0, and the anchor's own step shifted.

### U7. The page at nine stresses, measured and walked

- **Goal:** with every real bar on, the page holds the fit law and reads right, and Refresh finishes in time.
- **Requirements:** R7, R9, R11, R13.
- **Dependencies:** U2–U6 (U9 laid the page out first).
- **Files:** `e2e/rc-screens.spec.ts` (the RC11 arms); a layout touch in `src/ui/screens/retirement/StressTest.tsx` or `src/viz/charts/stressBarsOptions.ts` only if a real measurement differs from U9's planted one.
- **Approach:**
  1. Measure Refresh's wall time with all bars on `dip` (16,000 paths each) and `health`, live: the fit harness's cache never holds a stress run (KTD1). RC11's arm allows 360 s: if a full Refresh does not fit, find out why first and never raise the limit blindly.
  2. Add one e2e arm on one seed where most counts move (measure `dip` or `retired` first): each moved bar sits at or below Baseline, or carries R9's sentence. It closes the register's *No real-browser arm shows a stress landing its own reading*, whose prescription is one seed.
  3. Add the `surplus` arm at his window: no count overlaps another with every stress on.
- **Test scenarios:**
  - Every bar's name and "X of 10" reach the chart's accessible description.
  - With every real stress on, the bars and the tray fit one frame at his window down to the ACTION ITEMS handle, the page's "this is a model" caveat inside; on the phone, no sideways scroll and the caveat reached.
- **Verification:** the RC11 fit arms green on Windows and CI; a Caddie walk of the page at both viewports before it is called done.

### U8. Docs

- **Goal:** every doc tells the truth about the page and the engine.
- **Requirements:** R12, R15.
- **Dependencies:** U7.
- **Files:** `docs/architecture.md` (§2's enumerated CRN-safe regime-shifters, which gain the drop list and the lifespan shift; §5's presence-key table and a row for each construct; §7 where a contract changes), `docs/roadmap.md`, `docs/plans/rightcapital-map.md` (item 8 built), `docs/backlog.md`, `docs/glossary.md`.
- **Approach:** the drop list and the lifespan shift join §2's exhaustive set; one row per construct in §5, with what it changes and its absence identity; `GROSS_UP_MAX_PASSES`' new value in §7 wherever the docs name 192; the map's item 8 closed; the register entry *Only two named futures…* pointed at U3's construct, and *No real-browser arm shows a stress landing its own reading* closed by U7's arm. File in the register the flow analysis's later items: a plan picker (RightCapital stresses the current or a proposed plan), saved stress choices (RC11 ruled them session-only; keep), the subsidy gate's today's-ages leftover (the built-params gates make it nearly free), and "lives to about X" words with named futures that carry the stress.
- **Test expectation:** none, documentation only; `pnpm verify:doc-stats` holds.
- **Verification:** `pnpm verify:doc-stats` OK.

---

## Verification Contract

| When | Command or check | Proves |
|---|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, the unit files the change reaches (`pnpm vitest run <files>`) | types, layers, engine purity, the unit's scenarios |
| Every engine commit | `pnpm engine:identity` (alone, about 80 minutes), its first line in the commit message; engine units landing in one session may share one commit and one run | R15: IDENTICAL for every seed and aged plant without the construct |
| Every commit that moves a cited line or the test count | `pnpm doc:reanchor` from the diff, then the README and roadmap test count; `pnpm verify:doc-stats` | the live docs' ~370 line citations into `taxOverlay.ts`, `intakeMap.ts`, `simulate.ts` and `healthOverlay.ts` still land |
| U2–U6 | a scratch probe through the app's own calls (`DEV_SEEDS`, `buildTableBase`, `runEngine`) per named seed | each bar's count is the engine's, not a rendering guess |
| U1–U7 | the RC11 arms of `pnpm verify:fit` on the unit's seeds, on Windows (`-g`), then CI's six jobs | R13 at his window and the phone, as each bar and note lands |
| U8 and any doc or count change | `pnpm verify:doc-stats` | the docs and counts agree |
| Before calling it shipped | one Caddie walk of the page (both viewports) | R8, R9 and the words read right |

---

## Definition of Done

- All six stresses draw a bar on the plan's own futures, refusing by name where they must, and Combined composes them.
- `pnpm engine:identity` read IDENTICAL on each engine commit, its line in the message.
- The stopgap line is gone, and `copy.stressStopgap` is deleted.
- The RC11 fit arms are green on CI with every stress on; the Caddie card files no HOLD.
- The architecture §5 rows, the roadmap and the map record the build.
- No dead-end or experimental code from abandoned approaches is left in the diff.

---

## Open Questions

- **His to overrule, not blocking:** whether lower returns and higher inflation fall under his 2026-07-09 market-editor deferral. The pilot's read is no: a stress is a downside what-if beside the plan, and his 2026-11-22 order names RightCapital's set (Key Decisions).
- **His to overrule, not blocking:** the two definitions the pilot took from RightCapital's help page (Key Decisions): higher inflation lowers the investments' real returns (their nominal returns stay), and higher taxes raises every tax charged, payroll included.
- **His to overrule, not blocking:** the tax slider tops out at 20%, where it also starts, so it can only be made milder. The engine's convergence proof allows up to about 28% (KTD5); 20% is RightCapital's own example and keeps the proof's margin. Default: 20%.
- All three reach him in one plain line with their defaults at the close of the session before U2 (Goal Capsule).

---

## Sources

- The research dossiers (machine-local, best effort): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-43-engine-stresses-research\` (`repo-research.md`, `trace.md`, `learnings.md`, `spec-flow.md`). The trace carries the figure-by-figure inflation table and the Part B and Part D landmine; `spec-flow.md` grades about 25 flow gaps. Every one now has a home: the must-plan ones in the requirements and KTDs, the should-plan ones in R9 (the partial and floor equal-count cases), KTD3 (an aged plan's "now"), U5 step 5 (an unpriced state), U9 (screen reader, tray, layout) and U7 (time, seeds), the later ones filed by U8.
- RightCapital's help page, *Stress Test* (`https://help.rightcapital.com/module-overview/client-portal/retirement/stress-test`, read 2026-12-08): each stress's own definition, quoted in R1–R6.
- `docs/plans/rightcapital-map.md`, item 8 and §6's Stress tests row; `docs/plans/6-rightcapital-ui-plan.md`, RC11; `docs/research/rightcapital-ui-reference.md` §2.13.
- Insights 133 (Combined measured, not assumed), 172, 173, 174, 097 and 192 (measure the frame first), 203 (refuse in intake), and DND 012.
