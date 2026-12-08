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
- **Stop conditions:** stop a stress and refuse it by name rather than ship it if it cannot run on the plan's own futures (R14), if `pnpm engine:identity` reads anything but IDENTICAL for a run without it (R15), or if it can only help on this plan (R8). A stress with mixed effects ships with R9's words and stays in Combined (KTD9).
- **Execution profile:** commits on `main`, one unit per commit (more where a unit says so), each engine commit carrying `pnpm engine:identity`'s first line. No PRs: the repo works on `main` (`CLAUDE.md`, Test cadence).
- **Who finishes:** the pilot builds; Briggsy reads the finished page.

---

## Product Contract

### Summary

Add the six stresses RightCapital runs that B9 does not: a market drop now, a market drop at retirement, lower asset returns, higher inflation, higher taxes and a longer life. Each is a bar beside Baseline, RC11's three stresses and Combined, sized by a sentence slider in the Action Items tray. The stopgap line that promises them retires as the last one lands.

### Problem Frame

Act 6 · RC11 built the Stress Test page with only the stresses that are edits to the plan's inputs: Social Security pays less, out-of-pocket medical costs run higher, and the ACA subsidy rules switch (`src/intake/stress.ts`). The rest of RightCapital's set needs the engine, and the page says so in words (`copy.stressStopgap`: "Market drops, higher inflation, higher taxes, lower returns and longer lives come with B9's stress-test build."). The RightCapital map's order puts this next (`docs/plans/rightcapital-map.md`, item 8; confirmed half built 2026-12-08). Briggsy's plan leans hardest on exactly these risks (sequence of returns at his stop date, inflation, tax law, living long), so the page that should answer "what could break this?" answers only the smaller half today.

### Requirements

**The six stresses**

RightCapital's own definitions are the spec (its help page, *Stress Test*, `https://help.rightcapital.com/module-overview/client-portal/retirement/stress-test`, read 2026-12-08): each row below quotes its words.

- R1. **A market drop now** ("an immediate drop in the equity portion of the client's investments by the percentage indicated. Subsequently, investments are assumed to grow as they would have in the Baseline plan"): in every future, the stocks held at the start of the plan's first year lose X% before anything else happens that year, then that year's market and every later year's run as drawn; bonds are untouched.
- R2. **A market drop at retirement:** the same drop at the start of the year work stops, on a working household's plan at its base stop year. Where no one still works, or work stops in the plan's first year (stop offset 0, the same year as R1's), it is refused by name and points to R1.
- R3. **Lower returns** ("reduces variable investment returns by the percentage indicated across the board"): in every future, stocks and bonds each earn X percentage points less every year.
- R4. **Higher inflation** ("increases all inflation rates by the percentage indicated"; RightCapital's return assumptions are not inflation rates, so they stay): prices rise X percentage points faster every year, and the investments' nominal returns stay what they were, so their real returns fall (KTD6). Everything that grows with prices keeps its real value: Social Security, indexed tax brackets, Medicare's premium path, and a budget line set to rise at its own rate, which rises X points faster. Everything fixed in dollars loses value faster: the frozen tax thresholds, the taxable account's cost basis, a home sale's price paid and exclusion, a pension or other income without a full cost-of-living raise, and a budget line or payment set to stay the same dollar amount.
- R5. **Higher taxes** ("an increase in the total taxes paid by the percentage indicated … $20,000/yr in taxes, a 20% higher tax stress will increase the tax expense to $24,000"): every tax the engine charges is X% higher every year, applied as the same multiple of each rate at its producer (KTD5): the federal ordinary rates, the capital-gains rates, the 3.8% surtax, the state rate and the payroll taxes on pay, with every bracket edge where it is.
- R6. **A longer life** ("extends both the client and co-client's planning horizon by the number of years specified"): in every future, each person lives N years longer than the life table draws, each capped at the table's last age (119).

**The page**

- R7. Each stress is a bar printing its "X of 10" odds beside Baseline, RC11's three and Combined, sized by a sentence slider row in the tray, and Combined runs every chosen stress at once.
- R8. A stress with nothing to act on, or one that can only help on this plan, is refused by name and kept out of Combined (insight 172).
- R9. The notes under the chart say what the counts can't (insight 174):
  1. One grouped line names every stress whose bar prints Baseline's count, wherever at least one does (it replaces `copy.stressNoneMoves`' every-bar-equal trigger). Every bar it names has a number; a failed bar is never "the same".
  2. Where Baseline already prints "0 of 10", that line says no stress can read lower, never that the plan held.
  3. Each bar that lands above Baseline gets one line naming why, in the household's terms.
  4. Where Combined holds a stress whose own bar landed above Baseline, one line says Combined includes it.
- R10. Every slider's range and starting size is sourced and cited, never a plausible guess (the register's *The market-moments editor…* NEGATIVE; burned/062). RightCapital's own starting sizes are the sourced starts: a 20% drop and "5 yrs. longer" and "higher by 1%" (`docs/research/rightcapital-ui-reference.md` §2.13's tray screenshot), and 20% for taxes (its help page's example). Lower returns' start and every range's ends are found at the build; a range's top is also bounded by the engine where KTD5 says so.
- R11. A run that fails keeps its slot and its name under the chart, draws no column, and says why in the notes by name, RC11's way (`copy.stressBarError`, `copy.stressBarNoCount`). No failure's words promise that Refresh helps: every failure a stress run can meet repeats (the engine is pure, so a calm error or an infeasible run fails the same way for the same request; a dead worker refuses every later call; a run killed by a store reset is re-sent by its lane already, `src/store/runLanes.ts`). An engine refusal (`indeterminate`) is a failed run on both routes, never a count.
- R12. Until the last stress lands, the stopgap names only the stresses still missing; then it is gone.
- R13. The page holds the fit law at his 1440×731 window and on the phone with every bar and tray row on, and a screen reader hears every bar's name and count.

**Engine honesty**

- R14. Every stress runs on the plan's own futures: the same seed, paths, horizon and people, with no new draw and no change to the draw schedule's dimensions (`docs/architecture.md` §2–3; the workbench plan's KTD11, `futuresDiffer` in `src/ui/workbench/whatIfRun.ts`).
- R15. Every new construct is presence-keyed: a run without it is byte-identical to today's, and `pnpm engine:identity` reads IDENTICAL on every seed and aged plant (`docs/architecture.md` §5).
- R16. Every new parameter has a `validateParams` arm (finite first) whose refusal is planted red once (`docs/architecture.md` §6).
- R17. Every construct's fixture is derived by an independent path, never through the engine's own formula (DND 012).

### Key Decisions

- **The stresses are what-ifs, not edits to the plan's market.** Lower returns and higher inflation sit close to the market-moments editor Briggsy kept deferred on 2026-07-09 (the register's *The market-moments editor (returns + inflation)…*). A stress never changes the plan's own assumptions or what Settings shows; it shows one downside beside the plan. His 2026-11-22 order (the map's item 8, RightCapital's set, which includes Asset return and Inflation) scopes them in. The editor's NEGATIVEs bind anyway: sourced ranges (R10), and a stressed market never inherits the default market's disclosure. Governs R3, R4, R10. His to overrule (Open Questions).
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

- KTD1. **One seam for every new stress: a params edit on the stress copy.** The draft carries no market, life table or tax tables: `buildParams` writes `productionMarket.value` into every run (`src/intake/intakeMap.ts`), and the tax tables are module constants. So `DraftCopy` (`src/ui/workbench/whatIfRun.ts`) gains an optional params edit that `copyRunFor` applies to the copy's built params after `buildTableBase` and before `futuresDiffer` and the row requests. An edit that moved a dimension is then refused by name. The fit harness's cache (`src/store/fitEngineCache.ts`) wraps only the date search, so every stress run in a fit arm runs live; U7 budgets the new arms from a measured live Refresh. Draft writers stay as RC11 built them.
- KTD2. **Lower returns is a params edit with no engine code.** A new market object with each mean lowered by X points. `buildDraws` reads no market input, so the futures stay paired (R14). Never mutate the shared `productionMarket.value`. `toLogMoments` derives the log spread from the simple mean, so the log spread nudges up slightly; that is the model's own transform and stays.
- KTD3. **Both market drops are one engine construct: a list of stock shocks, one per plan year.** A presence-keyed parameter holds a non-empty list of {plan year, drop} entries, absent when no drop is chosen and never an empty list, so Combined carries both drops (each drop's params edit appends its own entry). At the OPENING of a shock year, before that year's withdrawal, the stocks held fall by the drop: the spine's `state.stock × (1 − drop)`, and in the tax-aware loop the authoritative state the same way and every bucket by the same total ratio, the taxable basis unmoved (a fall in price is not a sale). So that year's withdrawal, its tax and its depletion test all read the dropped balances, and the year's own return and every later one run as drawn, which is RightCapital's "subsequently, investments are assumed to grow as they would have in the Baseline plan". One helper beside `stepYear` (`src/engine/decumulation.ts`) applies it, called at the top of the year by both loops (`runDecumulation` and the tax overlay's year loop, `src/engine/taxOverlay.ts`), so the order can't drift between them (`stepYear`'s contract #3). Applying it to the year's return instead would take that year's whole withdrawal at pre-drop prices: rosy by about 6% of the stress at a 6% draw, 60% in stocks and a 20% drop (0.72 of the 12 points lost). "Now" is plan year 0 (on an aged plan, the balances' year); "at retirement" is the copy's stop offset (`planBase.stopOffsetYears`, the plan's base stop year, which the stress copy holds).
- KTD4. **A longer life shifts each sampled death by N years, each person capped at the life table's last age (119 − that person's current age).** Applied once, after `sampleCouplePath` (`src/engine/simulate.ts`), so every reader of the death offsets moves with it: survivor spending, the survivor benefit, the filing flip, the earnings test and the overlay's living set. Capping at 119 keeps every death inside the run's horizon, so no path ends while someone is still alive. That would be rosy, with fewer years to fund. Refused in `fixed-horizon` mode by `validateParams` (the golden and oracle runs use it).
- KTD5. **Higher taxes is one rate factor read at each rate's single producer.** One presence-keyed factor f multiplies the federal ordinary rates (`bracketsFor` / `progressiveOrdinaryTax`, `src/engine/taxCore.ts`), the 15% and 20% capital-gains rates, the 3.8% surtax, the state rate (`stateIncomeTax`) and the payroll taxes on pay (`src/engine/payrollTax.ts`). Bracket edges stay. The MAGI rails and the marginal readout read the same producer, so bracket-fill aims at the stressed rates too.
  - **The gross-up bounds the factor.** The gross-up fixed point converges because its slope k stays under 1 (sup k = 0.78 at today's rates, the derivation above `GROSS_UP_MAX_PASSES` in `src/engine/taxOverlay.ts`), and every term of k is a rate, so the factor scales it: k = 0.78 f. Payroll tax is charged on pay, not on a withdrawal, so it adds nothing to k. The factor's hard top is therefore f ≤ 1.2 (k ≤ 0.94, still a contraction), refused above by `validateParams`.
  - **The pass cap rises to match.** At that k the file's own corner formula needs more than 192 passes (about 450 at the straddle corner and 700 for the unbounded tail, n ≈ ln(tax/ε)/ln(1/k)). So U5 raises `GROSS_UP_MAX_PASSES` to the count the formula gives at the top factor and rewrites the derivation at it. The loop returns the moment it converges, so every run that converges inside 192 passes today is untouched, and `pnpm engine:identity` still reads IDENTICAL: only a run that would have thrown changes. Raising the cap was rejected before only because no reachable corner needed it; this factor makes one.
  - **Combined is proven too** (U6), where higher inflation shrinks the frozen thresholds while the rates rise.
- KTD6. **Higher inflation is one shift s added to both of the tool's inflation figures, plus the returns that don't follow.**
  1. A presence-keyed shift adds s to the one price index's near-term and ultimate rates (`src/engine/priceIndex.ts`). Every cache of a value that depends on the index is keyed on the shift as well as the year: the index's own memo and the IRMAA lines' `comparedMemo` (`src/engine/healthOverlay.ts`, `irmaaScheduleAsCompared`), the only two module-level caches in `src/engine` that read the index (grep, 2026-12-08). Without that, a stressed run and the plan's runs in one worker would read each other's lines.
  2. Every engine reader takes the run's shift. The readers are the §86 thresholds, the senior bonus, the surtax and 0.9% lines, the NC deduction, the IRMAA lines, the poverty row and the taxable basis.
  3. The intake-built deflators read it through a build option on the stress copy's `buildTableBase` (added in U6, the unit that uses it): the home sale's deflator, the HSA catch-up ceiling and the rated budget lines (`src/intake/priceFrame.ts`). A line set to stay the same dollar amount (rate 0) takes the shifted deflator and shrinks in real terms. A line set to rise at its own rate g rises at g + s, so its real path is unchanged: its rate is a forecast made at today's inflation, and RightCapital raises "all inflation rates".
  4. Income streams without a full cost-of-living raise (`src/intake/otherIncome.ts`, `grossAtYear`) are deflated by the market's own inflation figure (`productionMarket.value.inflation.mean`, passed to `compileIncomeStreams` at both of its call sites in `src/intake/intakeMap.ts`), not by the price index; the build option passes that figure plus s. A stream's fixed raise (`fixed-pct`) stays as entered, since it is written into the payment, so its real value falls faster. The base erosion rate stays as filed (the Tier 0 contradiction is not this plan's).
  5. Medicare's Part B and Part D schedules keep their unstressed real path. They read the CPI constants directly over fixed nominal Trustees premiums, so a higher deflator alone would make Medicare cheaper (the trace's rosy landmine). Medical prices rise with general prices, as RightCapital's raise of every inflation rate has them.
  6. The returns don't follow (Key Decisions): the stress copy's market takes each real mean m to (1 + m)(1 + i)/(1 + i + s) − 1, with i the market's own inflation figure, so the nominal return the mean stood for is unchanged. It is the same market edit as lower returns (KTD2): spreads and correlation unchanged, `buildDraws` unread, the futures paired. Social Security, indexed brackets and wage-indexed figures keep their real values: the engine is real-dollar (`returnsAreReal`).
- KTD7. **Refusals live in intake, by name, before any run, decided from the plan as compiled.** One offer gate per stress beside RC11's `stressOffer`, reading the copy's built params where the draft cannot say (whether the plan holds stocks, the stop offset), so a refused stress never starts a run and Combined never waits on one. A drop with no stocks, and "at retirement" on an all-retired plan or at a base stop offset of 0 (pointing to "now", R2), are each refused by name; refusals never go into the engine (insight 203). Taxes and inflation need no gate: every plan a stress runs on has the tax overlay on (Scope Boundaries), so frozen tax thresholds and taxes always exist to act on.
- KTD8. **The stress vocabulary becomes one table.** RC11 hard-codes its three ids in about eight places: the four fixed subscriptions in `useStress`, its settings, `sameSettings`, `chosenStresses`, the tray rows, `STRESS_COLOR`, the palette's neighbour pairs and the e2e label counts. Nine stresses go through one entry per stress (id, kind, range, words, colour, offer gate) that those sites read. Nothing else is generalized.
- KTD9. **Combined composes draft writers, then the build, then params edits, in the table's order.** The draft writers run first (RC11's fold), then the copy's build (with the inflation build option), then each params edit. The two market edits compose in the table's order (lower returns subtracts its points, then inflation's KTD6.6 form applies to the result). Both drops append to KTD3's one list, each landing in its own year. The tax factor and the lifespan shift touch nothing the others write. Combined's count is measured on the composed run, never assumed from its parts (insight 133). A stress with mixed effects on this plan stays in Combined; only a stress refused under R8 leaves it, and R9's lines name a bar that lands above Baseline and say when Combined holds it.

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
- RightCapital's own starting sizes (a 20% drop, 5 years longer, inflation 1 point higher, taxes 20% higher) are the sourced starts; lower returns' start and every range's ends are found while sourcing (R10).

### Sequencing

U1 first (the seam and the table carry RC11's three unchanged). U2 needs no engine code and lands next. Then the engine stresses, smallest first: U3, U4, U5, U6. U6 comes last because it reuses U2's market edit and proves Combined's convergence at U5's tax top. U7 measures and closes the page; U8 closes the docs. Each stress unit lands its own row and bar and removes its own words from the stopgap, so the page grows one stress at a time and the stopgap shrinks with it until U6 deletes it (R12).

---

## Implementation Units

### U1. The params seam and the stress table

- **Goal:** the runner can carry a params edit on a stress copy, and every stress site reads one table; RC11's three stresses send exactly today's requests, and only their failure and same-count words change (R9, R11).
- **Requirements:** R7, R8, R9, R11, R14; KTD1, KTD7, KTD8, KTD9.
- **Dependencies:** none.
- **Files:** `src/ui/workbench/whatIfRun.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/workbench/useStress.ts`, `src/intake/stress.ts`, `src/ui/screens/retirement/stressView.ts`, `src/ui/screens/retirement/StressTest.tsx`, `src/viz/charts/stressBarsOptions.ts`, `src/ui/copy.ts`; tests `src/ui/workbench/__tests__/stressRun.test.ts`, `src/intake/__tests__/stress.test.ts`, `src/ui/screens/retirement/__tests__/stressView.test.ts`.
- **Approach:**
  1. Add the optional params edit to `DraftCopy`; `copyRunFor` applies it after the copy's build and before `futuresDiffer`.
  2. Move RC11's ids into one table per KTD8; `useStress` subscribes per table entry instead of a fixed four.
  3. Reword `copy.stressBarError` so no failure's words promise that Refresh helps (R11): the stress couldn't be worked out on the plan's futures, so it shows no count.
  4. An `indeterminate` engine result is a failed run on both routes (R11). Today the date route turns its survival fraction of 0 into an offset reading that prints "0 of 10" (`whatIfReading` in `whatIfRun.ts`, which reads `survivalFraction` without looking at `headline.outcomeState`); the reading becomes null there instead, as the spine's already shows no count.
  5. Replace `copy.stressNoneMoves`' every-bar-equal trigger with R9's notes, items 1 and 2 (`stressView.ts`): the grouped same-count line and the floor case. Items 3 and 4 land with U6, the first stress that can rise.
  6. Offer gates may read the copy's built params (KTD7), decided before any request.
- **Patterns to follow:** `copyRunFor`'s one core; RC11's refusal words (`REFUSAL_WORDS`); `survivorOopMedicalReal` as a presence-keyed top-level param.
- **Test scenarios:**
  - RC11's three stresses produce byte-equal requests before and after (the existing stressRun tests unchanged and green).
  - A copy with a params edit that lowers a market mean reaches `engine.run` with the edited params and the plan's seed, paths and horizon.
  - A params edit that changes `maxHorizonYears` is refused `futures-differ` before any request.
  - The params edit never writes the committed answer's params (a frozen-object spy).
  - Combined with a draft stress and a params edit applies both (one request carries both).
  - A failed run keeps its named slot, draws no column, and its note names it in words that never offer Refresh.
  - An `indeterminate` result on a date-route copy shows its failed words, never "0 of 10".
  - Two of three stressed bars at Baseline's count: the grouped line names exactly those two. A Baseline of "0 of 10": the line says no stress can read lower.
  - A stress refused by a compiled-params gate makes no request, and Combined runs without it.
- **Verification:** the RC11 unit files green, with only the expectations R9 and R11 reword changed (`stressNoneMoves`' every-bar-equal test, `stressBarError`'s words); the RC11 fit arms on `retired`, `health` and `dip` green on Windows (the `health` arm's `stressNoneMoves` assertion becomes the grouped line).

### U2. Lower returns

- **Goal:** the "Stocks and bonds earn X points less every year" bar.
- **Requirements:** R3, R7, R10; KTD2.
- **Dependencies:** U1.
- **Files:** `src/intake/stress.ts` (its table entry and range), `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`, `src/viz/palette.ts` (a neighbour-pair verdict row for the new bar); tests as U1's plus `src/viz/__tests__/colorblind.test.tsx` (the palette's pair verdicts).
- **Approach:** the edit builds a new market with both means lowered, through one helper U6 reuses for its own returns (KTD6.6); the range and starting size are sourced first, the source cited in the copy docblock (R10). This unit's commit removes "lower returns" from the literal `copy.stressStopgap` (R12; the e2e arm compares against the constant, so it stays green).
- **Test scenarios:**
  - The stressed run's market means are each the plan's minus X; the stock and bond spreads and the correlation are unchanged; `productionMarket.value` is unchanged after (deep-equal to a snapshot).
  - On `retired` the bar's count is at or below Baseline's; the seed where it moves a whole step is named (insight 174).
  - A size outside the sourced range is refused `size-outside-range`.
- **Verification:** the bar on `retired`, `health` and `dip` in the dev app, with each count read against a scratch probe through the app's own calls; the RC11 fit arms on those seeds green on Windows (`-g`), since every new bar and note moves the frame `dip` has 11 px of room in.

### U3. The market drops (engine)

- **Goal:** the "Stocks drop X% right away" and "Stocks drop X% the year you stop working" bars.
- **Requirements:** R1, R2, R7, R8, R13–R17; KTD3, KTD7.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts` (the presence-keyed parameter), `src/engine/decumulation.ts` (the opening-drop helper beside `stepYear`), `src/engine/simulate.ts` (`validateParams` arm; the spine's call, and the shock list handed to the overlay), `src/engine/taxOverlay.ts` (the year loop's call, the buckets scaled with the state), `src/intake/stress.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/marketShock.test.ts` (new), `src/engine/__tests__/simulate.test.ts` (R19 arm), `src/viz/__tests__/colorblind.test.tsx`, the U1 test files.
- **Approach:**
  1. The parameter is KTD3's non-empty list of {plan year, drop}; `validateParams` refuses an empty list, a repeated year, a non-finite drop, a drop outside (0, 1) and a year outside the horizon.
  2. Applied per KTD3 at the opening of each shock year, before its withdrawal, through the one helper both loops call; the named futures read the same loops.
  3. The offer gates: no stocks (`stockWeight` 0) refuses both drops; an all-retired plan, or a working plan whose base stop offset is 0, refuses "at retirement" and points to "now" (R2).
  4. On an aged plan "now" is the balances' year (sim year 0 is `startCalendarYear`), and the words say so there.
  5. This unit's commit removes the market drops from the literal `copy.stressStopgap` (R12).
- **Execution note:** write the byte-identity and CRN tests first; they must be green before the shock exists.
- **Test scenarios:**
  - Absent: every existing engine golden byte-identical; `pnpm engine:identity` IDENTICAL on every key.
  - Present at year 0 with a 20% drop on the spine: the opening stock holding is 80% of the undropped one, the year-0 withdrawal comes out of the dropped total, and the year's return and every later one are the drawn ones, derived by hand from `buildDraws`' normals (an independent path, DND 012).
  - The tax-aware loop at the same shock: its authoritative state's stock holding falls by the drop, every bucket falls by the state total's ratio before the year's withdrawal is sized, and the taxable basis is unchanged.
  - CRN: the same normals are consumed with and without the shock (draw counts and order equal).
  - At year k on a date-route copy: the shock lands at the opening of the copy's stop offset, read off `planBase.stopOffsetYears`.
  - Combined with both drops on a date-route copy (`dip`): both shocks land, each in its own year, and no other year moves.
  - All-stock and all-bond plans: an all-bond plan is refused by name; an all-stock plan moves by the full drop. A date-route copy at stop offset 0 refuses "at retirement" by name and makes no request.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** both bars on `retired` (now only), `dip` (both) in the dev app; counts read against a probe; the RC11 fit arms on those seeds green on Windows (`-g`).

### U4. A longer life (engine)

- **Goal:** the "Each of you lives N years longer" bar.
- **Requirements:** R6, R7, R13–R17; KTD4.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts`, `src/engine/simulate.ts`, `src/engine/longevity.ts` (only if the cap reads best there), `src/intake/stress.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/longevity.test.ts`, `src/engine/__tests__/lifespanShift.test.ts` (new), `src/engine/__tests__/simulate.test.ts`, `src/viz/__tests__/colorblind.test.tsx`.
- **Approach:** the shift is applied once after `sampleCouplePath`, capped at the table's last age, before any reader of the death offsets; refused in `fixed-horizon` mode.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - Present with N = 5: each person's death offset is the unshifted one plus 5, capped at 119 − current age, computed from the uniforms through the life table by hand.
  - Survivor order is preserved (a uniform shift keeps ties and order); the survivor benefit's start year moves N later.
  - No path's horizon ends before its last death (the cap).
  - The fan's cohort cut moves later or stays, never earlier.
- **Verification:** the bar on `retired` and `health`; the count against a probe; the share of paths that hit the cap, measured and written in the docblock; the RC11 fit arms on those seeds green on Windows (`-g`). This unit's commit removes "longer lives" from the literal `copy.stressStopgap` (R12).

### U5. Higher taxes (engine)

- **Goal:** the "Every tax you pay is X% higher" bar. Its tray sentence quotes the size in dollars, as RightCapital's own example does ("each $1,000 of tax becomes $1,200" at 20%), so "X% higher" can't be read as X points on every bracket beside the points-sized rows.
- **Requirements:** R5, R7, R10, R11, R13–R17; KTD5.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/payrollTax.ts`, `src/engine/taxOverlay.ts` (`GROSS_UP_MAX_PASSES` and its derivation; the working-year check), `src/engine/magiLandscape.ts` (only if a rate reader is found outside the producers), `src/engine/simulate.ts` (`validateParams`), `src/intake/stress.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/taxOverlay.test.ts` (the convergence sweep at the range's top), `src/engine/__tests__/taxRateScale.test.ts` (new), `src/engine/__tests__/stateTax.test.ts`, `src/engine/__tests__/magiLandscape.test.ts`, `src/viz/__tests__/colorblind.test.tsx`.
- **Approach:**
  1. List every reader of a tax rate before the edit (insight 173): the ordinary producer, the capital-gains rates, the surtax, the state rate, the payroll taxes, the rails and the marginal readout, and every tax a working year's check charges (`taxOverlay.ts`, the pay-check block). Make each read the factor.
  2. `validateParams` refuses a non-finite factor, one at or below 1, and one above 1.2 (KTD5's contraction bound). The slider's range sits under that top; its start is RightCapital's 20%.
  3. Raise `GROSS_UP_MAX_PASSES` to the count KTD5's corner formula gives at f = 1.2, and rewrite the derivation's comment at that factor. Re-run the gross-up convergence sweep at f = 1.2 alone; every case converges inside the new cap. The Combined arm (with the top inflation shift) is U6's, the first unit that has both.
  4. A run that still fails is a failed run: R11's words (U1), never words that offer Refresh.
  5. Where the factor can't reach part of a state's tax (Scope Boundaries: an unpriced state, or a Pennsylvania working year's tax on pay inside W), the bar's note says which part isn't raised.
  6. This unit's commit removes "higher taxes" from the literal `copy.stressStopgap` (R12).
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - A $100,000 single-filer ordinary income at factor 1.2: federal tax equals 1.2 times the hand-figured 2026 tax from the published brackets (an independent oracle).
  - Bracket edges unchanged: income at an edge is still at that edge.
  - NC at factor 1.2: the state tax is 1.2 times today's on the same base.
  - A working seed's year-0 payroll tax is 1.2 times the hand-figured statutory figure.
  - The bracket-fill rail at a 12% top aims at the same edge and prices the stressed rate.
  - The convergence sweep at f = 1.2 converges inside the new cap; a run converging inside 192 passes today takes the same pass count after the cap rises.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** the bar on `retired`, `healthnc` and `dip`; the count against a probe; the RC11 fit arms on those seeds green on Windows (`-g`).

### U6. Higher inflation (engine and intake)

- **Goal:** the "Prices rise X points faster every year, and your investments' returns don't keep up" bar.
- **Requirements:** R4, R7, R8, R9, R10, R13–R17; KTD5, KTD6.
- **Dependencies:** U1, U2 (its market-edit helper), U5 (its tax top, for the Combined convergence arm).
- **Files:** `src/engine/priceIndex.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/payrollTax.ts`, `src/engine/healthOverlay.ts` (the poverty row, the IRMAA lines and `comparedMemo`'s key only; Part B and D untouched), `src/engine/taxOverlay.ts` (the basis step), `src/engine/simulate.ts` (`validateParams` arm for the shift), `src/shared/model.ts`, `src/intake/intakeMap.ts` (the build option, and `compileIncomeStreams`' two call sites), `src/intake/priceFrame.ts`, `src/intake/oneTimeInflow.ts`, `src/intake/sanity.ts`, `src/intake/otherIncome.ts`, `src/intake/stress.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/screens/retirement/stressView.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/frozenNominalDeflation.test.ts`, `src/engine/__tests__/taxableBasisDeflation.test.ts`, `src/engine/__tests__/ssThresholdDeflation.test.ts`, `src/engine/__tests__/inflationShift.test.ts` (new), `src/engine/__tests__/ratedBudgetLine.test.ts`, `src/engine/__tests__/homeSale.test.ts`, `src/engine/__tests__/taxOverlay.test.ts` (the Combined convergence arm), `src/viz/__tests__/colorblind.test.tsx`, `src/ui/screens/retirement/__tests__/stressView.test.ts`.
- **Approach:**
  1. Thread the shift through the price-index family (level, growth, frame step) as an argument; key both caches on it (KTD6.1).
  2. Each engine reader in KTD6.2 passes the run's shift; Part B and Part D keep their direct, unshifted reads (KTD6.5).
  3. Add the build option to `buildTableBase` (`src/intake/intakeMap.ts`) and wire it: the intake deflators and rated lines (KTD6.3), and the income streams' inflation figure (KTD6.4).
  4. The stress copy's market takes KTD6.6's lowered real means through U2's helper.
  5. `validateParams` refuses a non-finite shift and one outside its sourced range.
  6. Re-run the gross-up convergence sweep at U5's tax top together with this unit's top shift (Combined). If it fails inside the cap, lower the inflation slider's top until it holds, never the proof.
  7. R9's items 3 and 4 (`stressView.ts`): a bar that lands above Baseline gets its line naming why in the household's terms, and Combined's line where it holds such a stress.
  8. This unit's commit, the last stress unit, deletes `copy.stressStopgap`, its use in `stressView.ts` and the RC11 e2e assertion on it (`e2e/rc-screens.spec.ts`, the first `[data-stress-note]`) (R12).
- **Execution note:** the frozen-nominal pins are the oracle family; extend each with a shifted arm derived by its closed form (`Math.pow`), never through `cumulativePriceIndex`.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL; the Part B equality pin unchanged.
  - With a 1-point shift, the 2040 §86 threshold equals $32,000 divided by the closed-form level at the shifted rates.
  - The NC deduction, the senior bonus (2027–28), the surtax and 0.9% lines, the IRMAA lines and the taxable basis each move by their closed form.
  - One process computes a year's IRMAA lines unshifted, then shifted, then unshifted again; each matches its own closed form (the cache keyed on the shift).
  - The Part B and Part D schedules are byte-equal with and without the shift.
  - The stressed market's means are each (1 + m)(1.03)/(1.03 + s) − 1 of the plan's; spreads and correlation unchanged.
  - A rated budget line at "stays the same dollar amount" costs less in real terms by the closed form; a line at its own rate g keeps its real path (rises at g + s); a home sale's taxable gain rises by its closed form; a no-COLA pension shrinks at (3% + shift); a `fixed-pct` stream keeps its raise and shrinks faster.
  - Social Security, the federal brackets and the wage base are unchanged.
  - The Combined convergence sweep (U5's tax top with this unit's top shift) converges inside the cap.
  - A bar above Baseline draws its line; a Combined holding it draws Combined's line.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** the bar on `retired`, `healthnc`, `homesale` and `dip`; each count against a probe; one seed where the bar lands above Baseline found or ruled out, its words read; the RC11 fit arms on those seeds green on Windows (`-g`).

### U7. The page at nine stresses

- **Goal:** every bar, tray row and word holds the fit law and reads right, and Refresh finishes in time.
- **Requirements:** R7, R9, R11, R12, R13.
- **Dependencies:** U2–U6.
- **Files:** `src/ui/screens/retirement/StressTest.tsx`, `src/ui/screens/retirement/stressView.ts`, `src/viz/charts/stressBarsOptions.ts`, `src/ui/copy.ts`, `e2e/rc-screens.spec.ts` (the RC11 arms); tests `src/ui/screens/retirement/__tests__/stressView.test.ts`, `src/viz/charts/__tests__/stressBarsOptions.test.ts`.
- **Approach:**
  1. Before any layout change, measure the frame at 1440×731 and on the phone with every stress on and the worst-case notes on: up to eleven bars where the subsidy stress is offered, every refusal the seed produces, R9's lines and the state clause, against the 11 px of room `dip`'s handle has today. The chart is a fixed 230 px at his window (`STRESS_CHART_HEIGHT`), so it's the notes that grow the page. Swap the candidates into the live page first (insights 097, 192). On the phone each of eleven columns gets about 30 px, so horizontal bars there are the first candidate to measure.
  2. At his window, measure the widest count, "better than 9 in 10" (about 130 px at the 14 px label), against an eleven-bar slot of about 110 px on the over-funded seed `surplus`, and decide the laptop count label's form from that (today only the phone wraps it).
  3. Size the tray's fixed value cell (`StressTest.tsx`, sized for "200% higher") to the widest new value ("5 yrs. longer", "1.5 points higher"), measured at 1088 and on the phone.
  4. Measure Refresh's wall time with all bars on `dip` (16,000 paths each) and `health`, live: the fit harness's cache never holds a stress run (KTD1). RC11's arm allows 360 s: if a full Refresh does not fit, find out why first and never raise the limit blindly.
  5. Load the four design skills and `dataviz` first (`CLAUDE.md`).
  6. Extend the e2e arms: each new bar's name and count, the audit's label counts (`'axis-label': 6 + bars` and the per-seed `names` lists), one arm per stress on a seed where its count moves, and the `surplus` arm at his window.
- **Test scenarios:**
  - Every bar's name and "X of 10" reach the chart's accessible description, and each slider's value is read with its unit ("30% drop", "5 years longer", "1 point higher").
  - With every stress on, the bars and the tray fit one frame at his window down to the ACTION ITEMS handle, the page's "this is a model" caveat (`docs/product.md` R13) inside.
  - On `surplus` at his window, no count overlaps another.
  - On the phone, no sideways scroll and the caveat reached.
  - A failed run keeps its named slot and its words are in the notes.
- **Verification:** the RC11 fit arms green on Windows and CI; a Caddie walk of the page at both viewports before it is called done.

### U8. Docs

- **Goal:** every doc tells the truth about the page and the engine.
- **Requirements:** R12, R15.
- **Dependencies:** U7.
- **Files:** `docs/architecture.md` (§5's presence-key table and a row for each construct; §7 where a contract changes), `docs/roadmap.md`, `docs/plans/rightcapital-map.md` (item 8 built), `docs/backlog.md`, `docs/glossary.md`.
- **Approach:** one row per construct in §5, with what it changes and its absence identity; `GROSS_UP_MAX_PASSES`' new value in §7 wherever the docs name 192; the map's item 8 closed; the register entry *Only two named futures…* pointed at U3's construct. File in the register the flow analysis's later items: a plan picker (RightCapital stresses the current or a proposed plan), saved stress choices (RC11 ruled them session-only; keep), the subsidy gate's today's-ages leftover (the built-params gates make it nearly free), and "lives to about X" words with named futures that carry the stress.
- **Test expectation:** none, documentation only; `pnpm verify:doc-stats` holds.
- **Verification:** `pnpm verify:doc-stats` OK.

---

## Verification Contract

| When | Command or check | Proves |
|---|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, the unit files the change reaches (`pnpm vitest run <files>`) | types, layers, engine purity, the unit's scenarios |
| Every engine commit | `pnpm engine:identity` (alone, about 80 minutes), its first line in the commit message | R15: IDENTICAL for every seed and aged plant without the construct |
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

---

## Sources

- The research dossiers (machine-local, best effort): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-43-engine-stresses-research\` (`repo-research.md`, `trace.md`, `learnings.md`, `spec-flow.md`). The trace carries the figure-by-figure inflation table and the Part B and Part D landmine; `spec-flow.md` grades about 25 flow gaps. Every one now has a home: the must-plan ones in the requirements and KTDs, the should-plan ones in R9 (the partial and floor equal-count cases), U3 step 4 (an aged plan's "now"), U5 step 5 (an unpriced state), U7 (time, screen reader, tray, seeds), the later ones filed by U8.
- RightCapital's help page, *Stress Test* (`https://help.rightcapital.com/module-overview/client-portal/retirement/stress-test`, read 2026-12-08): each stress's own definition, quoted in R1–R6.
- `docs/plans/rightcapital-map.md`, item 8 and §6's Stress tests row; `docs/plans/6-rightcapital-ui-plan.md`, RC11; `docs/research/rightcapital-ui-reference.md` §2.13.
- Insights 133 (Combined measured, not assumed), 172, 173, 174, 097 and 192 (measure the frame first), 203 (refuse in intake), and DND 012.
