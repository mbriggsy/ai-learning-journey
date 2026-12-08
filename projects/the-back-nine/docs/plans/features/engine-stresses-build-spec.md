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
- **Stop conditions:** stop a stress and refuse it by name rather than ship it if it cannot run on the plan's own futures (R14), if `pnpm engine:identity` reads anything but IDENTICAL for a run without it (R13), or if its bar can move the rosy way on a plan where the household would read it as a downside (R8).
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

- R1. **A market drop now:** in every future, stocks lose X% at once in the plan's first year, on top of whatever that year's market does; bonds are untouched.
- R2. **A market drop at retirement:** the same drop in the year work stops, on a working household's plan at its base stop year. Where no one still works, or work stops in the plan's first year (stop offset 0, the same year as R1's), it is refused by name and points to R1.
- R3. **Lower returns:** in every future, stocks and bonds each earn X percentage points less every year.
- R4. **Higher inflation:** prices rise X percentage points faster every year, so every figure the tool holds in fixed dollars loses value faster (the frozen tax thresholds, the taxable account's cost basis, a home sale's price paid and exclusion, a pension without a cost-of-living raise, a fixed budget line or payment), while returns, Social Security, indexed tax brackets and Medicare's premium path keep their real values (KTD6).
- R5. **Higher taxes:** income tax rates are X% higher every year, as a multiple of each rate (at 20% higher the 22% bracket taxes 26.4%): the federal ordinary rates, the capital-gains rates, the 3.8% surtax and the state rate, with every bracket edge where it is.
- R6. **A longer life:** in every future, each person lives N years longer than the life table draws, each capped at the table's last age (119).

**The page**

- R7. Each stress is a bar printing its "X of 10" odds beside Baseline, RC11's three and Combined, sized by a sentence slider row in the tray, and Combined runs every chosen stress at once.
- R8. A stress with nothing to act on, or one that can only help on this plan, is refused by name and kept out of Combined (insight 172).
- R9. Where a bar prints the same count as Baseline, or a higher one, a line says so and why, in the household's terms (insight 174).
- R10. Every slider's range and starting size is sourced and cited, never a plausible guess (the register's *The market-moments editor…* NEGATIVE; burned/062).
- R11. A run that fails shows its own true words on its bar, never a missing or stale bar: a run the engine finds infeasible (it fails the same way every time) never tells him Refresh will fix it.
- R12. Until the last stress lands, the stopgap names only the stresses still missing; then it is gone.
- R13. The page holds the fit law at his 1440×731 window and on the phone with every bar and tray row on, and a screen reader hears every bar's name and count.

**Engine honesty**

- R14. Every stress runs on the plan's own futures: the same seed, paths, horizon and people, with no new draw and no change to the draw schedule's dimensions (`docs/architecture.md` §2–3; KTD11's `futuresDiffer`).
- R15. Every new construct is presence-keyed: a run without it is byte-identical to today's, and `pnpm engine:identity` reads IDENTICAL on every seed and aged plant (`docs/architecture.md` §5).
- R16. Every new parameter has a `validateParams` arm (finite first) whose refusal is planted red once (`docs/architecture.md` §6).
- R17. Every construct's fixture is derived by an independent path, never through the engine's own formula (DND 012).

### Key Decisions

- **The stresses are what-ifs, not edits to the plan's market.** Lower returns and higher inflation sit close to the market-moments editor Briggsy kept deferred on 2026-07-09 (the register's *The market-moments editor (returns + inflation)…*). A stress never changes the plan's own assumptions or what Settings shows; it shows one downside beside the plan. His 2026-11-22 order (the map's item 8, RightCapital's set, which includes Asset return and Inflation) scopes them in. The editor's NEGATIVEs bind anyway: sourced ranges (R10), and a stressed market never inherits the default market's disclosure. Governs R3, R4, R10. His to overrule (Open Questions).
- **"Higher taxes" means rates, not a 2017-law table.** The One Big Beautiful Bill Act made today's rates permanent (`src/engine/constants/tax.ts`), so no scheduled reversion exists, and a pre-2018 table would need a new sourced constants set. Governs R5.
- **"A longer life" shifts each drawn lifespan, not the life table.** A uniform shift is RightCapital's wording ("you will live 5 yrs. longer") and keeps the draws; a better mortality curve is a calibration choice that overlaps the open cohort entry (the register's *Mortality is keyed to the primary household's 1969/1972 cohorts…*). Governs R6.

### Scope Boundaries

- Out, considered and not built:
  - A drop in a random year: it needs a draw of its own (the workbench plan's KTD30), which breaks R14.
  - Taxes reverting to 2017 law: no sourced table, and no scheduled sunset to point to.
  - Payroll tax under "higher taxes": RightCapital's tax stress is income tax, and payroll rates are a separate law; revisit if Briggsy asks.
  - A random or sampled inflation path: the engine samples no inflation, and the register keeps a per-path inflation draw for the deferred richer market draw.
- Not resolved here (their own register entries): the pension erosion rate's 3% against the price index (Tier 0), whose base this stress inherits and only shifts (KTD6); Medicare premiums' cost trend under general inflation.

### Deferred to Follow-Up Work

- A third named one-path future, "a crash in year one" (the register's *Only two named futures…*), can reuse U3's drop construct.
- The steady and rough rows under a stress (Comparisons, Cash Flows): this plan draws only the many-futures count, as RC11 does.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One seam for every new stress: a params edit on the stress copy.** The draft carries no market, life table or tax tables: `buildParams` writes `productionMarket.value` into every run (`src/intake/intakeMap.ts`), and the tax tables are module constants. So `DraftCopy` (`src/ui/workbench/whatIfRun.ts`) gains an optional params edit that `copyRunFor` applies to the copy's built params after `buildTableBase` and before `futuresDiffer` and the row requests. An edit that moved a dimension is then refused by name, and `fitEngineCache` (keyed on the whole request) sees the stress. Draft writers stay as RC11 built them.
- KTD2. **Lower returns is a params edit with no engine code.** A new market object with each mean lowered by X points. `buildDraws` reads no market input, so the futures stay paired (R14). Never mutate the shared `productionMarket.value`. `toLogMoments` derives the log spread from the simple mean, so the log spread nudges up slightly; that is the model's own transform and stays.
- KTD3. **Both market drops are one engine construct: a stock shock in one plan year.** A presence-keyed parameter naming the plan year and the drop is applied where each path-year's stock return is formed (`src/engine/simulate.ts`, after `simpleReturnFromNormal`): that year's return becomes (1 + r)(1 − drop) − 1. It compounds with the drawn return, so the year keeps its own market and adds the drop ("drops immediately, then markets go on"). It lands where both the spine and the tax-aware loops read the return, so every bucket moves alike (§3), and the steady and rough named futures inherit it. "Now" is plan year 0; "at retirement" is the copy's stop offset (`planBase.stopOffsetYears`, the plan's base stop year, which the stress copy holds). The drop lands after that year's withdrawal (`stepYear`'s order), which is a few weeks' difference from "at once" and is named in the docblock.
- KTD4. **A longer life shifts each sampled death by N years, each person capped at the life table's last age (119 − that person's current age).** Applied once, after `sampleCouplePath` (`src/engine/simulate.ts`), so every reader of the death offsets moves with it: survivor spending, the survivor benefit, the filing flip, the earnings test and the overlay's living set. Capping at 119 keeps every death inside the run's horizon, so no path ends while someone is still alive. That would be rosy, with fewer years to fund. Refused in `fixed-horizon` mode by `validateParams` (the golden and oracle runs use it).
- KTD5. **Higher taxes is one rate factor read at each rate's single producer.** One presence-keyed factor multiplies the federal ordinary rates (`bracketsFor` / `progressiveOrdinaryTax`, `src/engine/taxCore.ts`), the 15% and 20% capital-gains rates, the 3.8% surtax and the state rate (`stateIncomeTax`). Bracket edges stay. The MAGI rails and the marginal readout read the same producer, so bracket-fill aims at the stressed rates too. The gross-up fixed point's convergence (sup k = 0.78, 192 passes, `src/engine/taxOverlay.ts`) was proven at today's rates, so the slider's top is set by a re-proof, never above it (U5). The re-proof covers Combined too, where higher inflation shrinks the frozen thresholds while the rates rise.
- KTD6. **Higher inflation is one shift added to the price path, carried to both of its paths.**
  1. A presence-keyed shift adds X points to the one price index's near-term and ultimate rates (`src/engine/priceIndex.ts`). Its memo is keyed on the shift as well as the year.
  2. Every engine reader takes the run's shift. The readers are the §86 thresholds, the senior bonus, the surtax and 0.9% lines, the NC deduction, the IRMAA lines, the poverty row and the taxable basis.
  3. The intake-built deflators read it through a build option on the stress copy's `buildTableBase`: rated budget lines (`src/intake/priceFrame.ts`), the home sale's deflator and the HSA catch-up ceiling.
  4. A pension's erosion rate (`src/intake/otherIncome.ts`) rises by the same shift. Its base 3% stays as filed (the Tier 0 contradiction is not this plan's).
  5. Medicare's Part B and Part D schedules keep their unstressed real path. They read the CPI constants directly over fixed nominal Trustees premiums, so a higher deflator alone would make Medicare cheaper (the trace's rosy landmine). The honest stance is that medical prices rise with general prices.
  6. Real returns, Social Security, indexed brackets and wage-indexed figures do not move: the engine is real-dollar (`returnsAreReal`).
- KTD7. **Refusals live in intake, by name, before any run, decided from the plan as compiled.** One offer gate per stress beside RC11's `stressOffer`, reading the copy's built params where the draft cannot say (whether the plan holds stocks, the stop offset, whether any fixed-dollar reader exists), so a refused stress never starts a run and Combined never waits on one. A drop with no stocks, "at retirement" on an all-retired plan, taxes on a tax-off run and inflation with no fixed-dollar reader are each refused by name; refusals never go into the engine (insight 203).
- KTD8. **The stress vocabulary becomes one table.** RC11 hard-codes its three ids in about eight places: the four fixed subscriptions in `useStress`, its settings, `sameSettings`, `chosenStresses`, the tray rows, `STRESS_COLOR`, the palette's neighbour pairs and the e2e label counts. Nine stresses go through one entry per stress (id, kind, range, words, colour, offer gate) that those sites read. Nothing else is generalized.
- KTD9. **Combined composes draft writers, then the build, then params edits, in the table's order.** The draft writers run first (RC11's fold), then the copy's build (with the inflation build option), then each params edit. The returns edit and the drop compose without conflict (the drop multiplies the year's return the lowered means produced), as do the tax factor and the lifespan shift. Combined's count is measured on the composed run, never assumed from its parts (insight 133). A stress with mixed effects on this plan (higher inflation with large fixed payments) stays in Combined; only a stress refused under R8 leaves it, and R9's line names a bar that lands at or above Baseline.

### High-Level Technical Design

```mermaid
flowchart TB
  A[Tray settings] --> B[Stress table: offer gate per stress]
  B -->|refused| R[Refusal words, out of Combined]
  B -->|offered| C[Draft writers: RC11's three]
  C --> D[buildTableBase on the copy, with the inflation build option]
  D --> E[Params edits: returns, drop shock, tax factor, lifespan shift, inflation shift]
  E --> F{futuresDiffer: same seed, paths, horizon, people?}
  F -->|no| R2[Refused: futures differ]
  F -->|yes| G[engine.run on the plan's own futures]
  G --> H[Bar: X of 10, or its error words]
```

### Assumptions

- The page keeps RC11's choose-and-Refresh mechanism; each new stress is one more tray row and bar through it.
- On a working plan, stress runs hold the plan's base stop year and never re-search the date (as RC11's do).
- RightCapital's own starting sizes (a 20% drop, 5 years longer, inflation 1 point higher) are the starting points to source; the taxes and returns starting sizes are found while sourcing (R10).

### Sequencing

U1 first (the seam and the table carry RC11's three unchanged). U2 needs no engine code and lands next. Then the engine stresses, smallest first: U3, U4, U5, U6. U7 measures and closes the page; U8 closes the docs. Each stress unit lands its own row and bar, so the page grows one stress at a time and the stopgap shrinks with it (R12).

---

## Implementation Units

### U1. The params seam and the stress table

- **Goal:** the runner can carry a params edit on a stress copy, and every stress site reads one table; RC11's three stresses behave exactly as today.
- **Requirements:** R7, R8, R11, R12, R14; KTD1, KTD7, KTD8, KTD9.
- **Dependencies:** none.
- **Files:** `src/ui/workbench/whatIfRun.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/workbench/useStress.ts`, `src/store/runLanes.ts`, `src/intake/stress.ts`, `src/ui/screens/retirement/stressView.ts`, `src/ui/screens/retirement/StressTest.tsx`, `src/viz/charts/stressBarsOptions.ts`, `src/ui/copy.ts`; tests `src/ui/workbench/__tests__/stressRun.test.ts`, `src/intake/__tests__/stress.test.ts`, `src/ui/screens/retirement/__tests__/stressView.test.ts`.
- **Approach:**
  1. Add the optional params edit to `DraftCopy`; `copyRunFor` applies it after the copy's build and before `futuresDiffer`.
  2. Add the build option the inflation stress needs (KTD6.3), unused until U6.
  3. Move RC11's ids into one table per KTD8; `useStress` subscribes per table entry instead of a fixed four.
  4. Make the stopgap a composed line naming only the stresses not yet in the table (R12).
  5. The run lane keeps an infeasible engine result apart from an error (`src/store/runLanes.ts`), and the bar's words for it never promise that Refresh helps (R11).
  6. Offer gates may read the copy's built params (KTD7), decided before any request.
- **Patterns to follow:** `copyRunFor`'s one core; RC11's refusal words (`REFUSAL_WORDS`); `survivorOopMedicalReal` as a presence-keyed top-level param.
- **Test scenarios:**
  - RC11's three stresses produce byte-equal requests before and after (the existing stressRun tests unchanged and green).
  - A copy with a params edit that lowers a market mean reaches `engine.run` with the edited params and the plan's seed, paths and horizon.
  - A params edit that changes `maxHorizonYears` is refused `futures-differ` before any request.
  - The params edit never writes the committed answer's params (a frozen-object spy).
  - Combined with a draft stress and a params edit applies both (one request carries both).
  - The stopgap names exactly the stresses missing from the table, and is absent when none are.
  - An infeasible run reads its own words on its bar, and those words never offer Refresh.
  - A stress refused by a compiled-params gate makes no request, and Combined runs without it.
- **Verification:** the RC11 unit files green with no expectation changed; the RC11 fit arms on `retired`, `health` and `dip` green on Windows.

### U2. Lower returns

- **Goal:** the "Stocks and bonds earn X points less every year" bar.
- **Requirements:** R3, R7, R10; KTD2.
- **Dependencies:** U1.
- **Files:** `src/intake/stress.ts` (its table entry and range), `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`, `src/viz/palette.ts` (a neighbour-pair verdict row for the new bar); tests as U1's plus `src/viz/__tests__/colorblind.test.tsx` (the palette's pair verdicts).
- **Approach:** the edit builds a new market with both means lowered; the range and starting size are sourced first, the source cited in the copy docblock (R10).
- **Test scenarios:**
  - The stressed run's market means are each the plan's minus X; the stock and bond spreads and the correlation are unchanged; `productionMarket.value` is unchanged after (deep-equal to a snapshot).
  - On `retired` the bar's count is at or below Baseline's; the seed where it moves a whole step is named (insight 174).
  - A size outside the sourced range is refused `size-outside-range`.
- **Verification:** the bar on `retired`, `health` and `dip` in the dev app, with each count read against a scratch probe through the app's own calls.

### U3. The market drops (engine)

- **Goal:** the "Stocks drop X% right away" and "Stocks drop X% the year you stop working" bars.
- **Requirements:** R1, R2, R7, R8, R13–R17; KTD3, KTD7.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts` (the presence-keyed parameter), `src/engine/simulate.ts` (`validateParams` arm; the return formation), `src/intake/stress.ts`, `src/ui/workbench/stressRun.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/marketShock.test.ts` (new), `src/engine/__tests__/simulate.test.ts` (R19 arm), the U1 test files.
- **Approach:**
  1. The parameter names a plan year and a drop; `validateParams` refuses a non-finite drop, a drop outside (0, 1), a year outside the horizon and any presence beside `fixed-horizon` mode.
  2. Applied per KTD3 where the stock return is formed, so the tax-aware and spine loops and the named futures all read it.
  3. The two offer gates: no stocks (`stockWeight` 0) refuses both; an all-retired plan refuses "at retirement" and points to "now".
- **Execution note:** write the byte-identity and CRN tests first; they must be green before the shock exists.
- **Test scenarios:**
  - Absent: every existing engine golden byte-identical; `pnpm engine:identity` IDENTICAL on every key.
  - Present at year 0 with a 20% drop: path p's year-0 stock return equals (1 + r)(1 − 0.2) − 1 for the drawn r, derived by hand from `buildDraws`' normals (an independent path, DND 012); every later year's return is unchanged.
  - CRN: the same normals are consumed with and without the shock (draw counts and order equal).
  - At year k on a date-route copy: the shock lands in the copy's stop offset, read off `planBase.stopOffsetYears`.
  - All-stock and all-bond plans: an all-bond plan is refused by name; an all-stock plan moves by the full drop.
  - `validateParams`: each refusal arm planted red once.
- **Verification:** both bars on `retired` (now only), `dip` (both) in the dev app; counts read against a probe.

### U4. A longer life (engine)

- **Goal:** the "Each of you lives N years longer" bar.
- **Requirements:** R6, R7, R13–R17; KTD4.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts`, `src/engine/simulate.ts`, `src/engine/longevity.ts` (only if the cap reads best there), `src/intake/stress.ts`, `src/ui/copy.ts`, `src/viz/palette.ts`; tests `src/engine/__tests__/longevity.test.ts`, `src/engine/__tests__/lifespanShift.test.ts` (new), `src/engine/__tests__/simulate.test.ts`.
- **Approach:** the shift is applied once after `sampleCouplePath`, capped at the table's last age, before any reader of the death offsets; refused in `fixed-horizon` mode.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - Present with N = 5: each person's death offset is the unshifted one plus 5, capped at 119 − current age, computed from the uniforms through the life table by hand.
  - Survivor order is preserved (a uniform shift keeps ties and order); the survivor benefit's start year moves N later.
  - No path's horizon ends before its last death (the cap).
  - The fan's cohort cut moves later or stays, never earlier.
- **Verification:** the bar on `retired` and `health`; the count against a probe; the share of paths that hit the cap, measured and written in the docblock.

### U5. Higher taxes (engine)

- **Goal:** the "Income tax rates are X% higher" bar.
- **Requirements:** R5, R7, R11, R13–R17; KTD5, KTD7.
- **Dependencies:** U1.
- **Files:** `src/shared/model.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/magiLandscape.ts` (only if a rate reader is found outside the producers), `src/engine/simulate.ts` (`validateParams`), `src/intake/stress.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/taxOverlay.test.ts` (the convergence sweep at the range's top), `src/engine/__tests__/taxRateScale.test.ts` (new), `src/engine/__tests__/stateTax.test.ts`, `src/engine/__tests__/magiLandscape.test.ts`.
- **Approach:**
  1. List every reader of an income tax rate before the edit (insight 173): the ordinary producer, the capital-gains rates, the surtax, the state rate, the rails and the marginal readout, and the working-year tax on pay. The learnings dossier says the working-year tax may sit in W rather than `taxPaid`; trace it and make the working-year check see the factor.
  2. Re-run the gross-up convergence sweep at the candidate top factor, alone and with U6's top inflation shift (Combined); the slider's top is the largest sourced size that still converges inside the proven bound in both.
  3. A run that fails to converge comes back infeasible; its bar shows the error words (R11), never a missing bar.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL.
  - A $100,000 single-filer ordinary income at factor 1.2: federal tax equals 1.2 times the hand-figured 2026 tax from the published brackets (an independent oracle).
  - Bracket edges unchanged: income at an edge is still at that edge.
  - NC at factor 1.2: the state tax is 1.2 times today's on the same base.
  - The bracket-fill rail at a 12% top aims at the same edge and prices the stressed rate.
  - The convergence sweep at the range's top converges inside 192 passes.
  - A working seed's working-year tax rises with the factor.
- **Verification:** the bar on `retired`, `healthnc` and `dip`; the count against a probe.

### U6. Higher inflation (engine and intake)

- **Goal:** the "Prices rise X points faster every year" bar.
- **Requirements:** R4, R7, R8, R9, R13–R17; KTD6, KTD7.
- **Dependencies:** U1.
- **Files:** `src/engine/priceIndex.ts`, `src/engine/taxCore.ts`, `src/engine/stateTax.ts`, `src/engine/payrollTax.ts`, `src/engine/healthOverlay.ts` (the poverty row and IRMAA lines only; Part B and D untouched), `src/engine/taxOverlay.ts` (the basis step), `src/shared/model.ts`, `src/intake/intakeMap.ts` (the build option), `src/intake/priceFrame.ts`, `src/intake/oneTimeInflow.ts`, `src/intake/sanity.ts`, `src/intake/otherIncome.ts`, `src/intake/stress.ts`, `src/ui/copy.ts`; tests `src/engine/__tests__/frozenNominalDeflation.test.ts`, `src/engine/__tests__/taxableBasisDeflation.test.ts`, `src/engine/__tests__/ssThresholdDeflation.test.ts`, `src/engine/__tests__/inflationShift.test.ts` (new), `src/engine/__tests__/ratedBudgetLine.test.ts`, `src/engine/__tests__/homeSale.test.ts`.
- **Approach:**
  1. Thread the shift through the price-index family (level, growth, frame step) as an argument; key the memo on it.
  2. Each engine reader in KTD6.2 passes the run's shift; Part B and Part D keep their direct, unshifted reads (KTD6.5).
  3. The build option sets the intake deflators and the pension erosion rate (KTD6.3–KTD6.4).
  4. The offer gate refuses a run with no fixed-dollar reader (tax off, no fixed lines, no nominal pension, no sale).
  5. The bar may land above Baseline on a plan with large fixed payments; R9's line says why ("your fixed payments shrink as prices rise").
- **Execution note:** the frozen-nominal pins are the oracle family; extend each with a shifted arm derived by its closed form (`Math.pow`), never through `cumulativePriceIndex`.
- **Test scenarios:**
  - Absent: byte-identical; engine identity IDENTICAL; the Part B equality pin unchanged.
  - With a 1-point shift, the 2040 §86 threshold equals $32,000 divided by the closed-form level at the shifted rates.
  - The NC deduction, the senior bonus (2027–28), the surtax and 0.9% lines, and the taxable basis each move by their closed form.
  - The Part B and Part D schedules are byte-equal with and without the shift.
  - A rated budget line at "stays the same dollar amount" costs less in real terms by the closed form; a home sale's taxable gain rises by its closed form; a no-COLA pension shrinks at (3% + shift).
  - Social Security, the federal brackets and the wage base are unchanged.
  - A plan with no fixed-dollar reader is refused by name.
- **Verification:** the bar on `retired`, `healthnc`, `homesale` and `dip`; each count against a probe; one seed where the bar lands above Baseline found or ruled out, its words read.

### U7. The page at nine stresses

- **Goal:** every bar, tray row and word holds the fit law and reads right, and Refresh finishes in time.
- **Requirements:** R7, R9, R11, R12, R13.
- **Dependencies:** U2–U6.
- **Files:** `src/ui/screens/retirement/StressTest.tsx`, `src/ui/screens/retirement/stressView.ts`, `src/viz/charts/stressBarsOptions.ts`, `src/ui/copy.ts`, `e2e/rc-screens.spec.ts` (the RC11 arms); tests `src/ui/screens/retirement/__tests__/stressView.test.ts`, `src/viz/charts/__tests__/stressBarsOptions.test.ts`.
- **Approach:**
  1. Before any layout change, measure the frame at 1440×731 and on the phone with every stress on: up to eleven bars where the subsidy stress is offered, against the 11 px of room `dip`'s handle has today. Swap the candidates into the live page first (insights 097, 192). On the phone each of eleven columns gets about 30 px, so horizontal bars there are the first candidate to measure.
  2. Measure Refresh's wall time with all bars on `dip` (16,000 paths each) and `health`. RC11's arm allows 360 s: if a full Refresh does not fit, find out why first and never raise the limit blindly.
  3. Load the four design skills and `dataviz` first (`CLAUDE.md`).
  4. Extend the e2e arms: each new bar's name and count, the audit's label counts, one arm per stress on a seed where its count moves.
- **Test scenarios:**
  - Every bar's name and "X of 10" reach the chart's accessible description.
  - With every stress on, the bars and the tray fit one frame at his window down to the ACTION ITEMS handle, the R13 caveat inside.
  - On the phone, no sideways scroll and the caveat reached.
  - An error run prints its words on its bar.
- **Verification:** the RC11 fit arms green on Windows and CI; a Caddie walk of the page at both viewports before it is called done.

### U8. Docs

- **Goal:** every doc tells the truth about the page and the engine.
- **Requirements:** R12, R15.
- **Dependencies:** U7.
- **Files:** `docs/architecture.md` (§5's presence-key table and a row for each construct; §7 where a contract changes), `docs/roadmap.md`, `docs/plans/rightcapital-map.md` (item 8 built), `docs/backlog.md`, `docs/glossary.md`.
- **Approach:** one row per construct in §5, with what it changes and its absence identity; the map's item 8 closed; the register entry *Only two named futures…* pointed at U3's construct.
- **Test expectation:** none, documentation only; `pnpm verify:doc-stats` holds.
- **Verification:** `pnpm verify:doc-stats` OK.

---

## Verification Contract

| When | Command or check | Proves |
|---|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, the unit files the change reaches (`pnpm vitest run <files>`) | types, layers, engine purity, the unit's scenarios |
| Every engine commit | `pnpm engine:identity` (alone, about 80 minutes), its first line in the commit message | R15: IDENTICAL for every seed and aged plant without the construct |
| U2–U6 | a scratch probe through the app's own calls (`DEV_SEEDS`, `buildTableBase`, `runEngine`) per named seed | each bar's count is the engine's, not a rendering guess |
| U7 | the RC11 arms of `pnpm verify:fit` on Windows (`-g`), then CI's six jobs | R13 at his window and the phone |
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

---

## Sources

- The research dossiers (machine-local, best effort): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-43-engine-stresses-research\` (`repo-research.md`, `trace.md`, `learnings.md`, `spec-flow.md`). The trace carries the figure-by-figure inflation table and the Part B and Part D landmine; `spec-flow.md` grades about 25 flow gaps, and its should-plan and later ones are not yet folded in.
- `docs/plans/rightcapital-map.md`, item 8 and §6's Stress tests row; `docs/plans/6-rightcapital-ui-plan.md`, RC11; `docs/research/rightcapital-ui-reference.md` §2.13.
- Insights 133 (Combined measured, not assumed), 172, 173, 174, 097 and 192 (measure the frame first), 203 (refuse in intake), and DND 012.
