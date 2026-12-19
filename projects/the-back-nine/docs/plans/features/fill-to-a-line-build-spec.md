---
title: Fill to a Line - Plan
type: feat
date: 2026-12-03
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Fill to a Line - Plan

## Goal Capsule

- **Objective.** A household can tell the tool "each year in these years, convert up to this line" (a tax bracket's top, a Medicare surcharge line, or the marketplace discount's income limit) and get each year's true amount in the answer, the ranking and every page, and Tax → Tax Strategies → Calibration shows every year's income against those lines, with and without the conversions. Nothing the tool aims at sits on a Medicare surcharge line unless the page says so (that line is published after the year's conversion); a bracket top and the marketplace limit are filled to the engine's own figure for the year, which U12 and the register's *Tax brackets…* entry keep to the published one.
- **Means.** The amount is sized inside the engine's year loop by a whole-dollar search over the settled year (KTD3, KTD4), carried on the one `conversions` key (KTD1), saved as a second arm of the Roth plan (KTD2), and drawn from the plan's own rows beside one run without conversions (KTD9).
- **Authority.** Requirements win on product behavior and KTDs win on mechanism. Project law outranks both: `CLAUDE.md`, `docs/architecture.md` (§3 the one draw, §5 reduce-to-spine, §7.3 the schema ladder, §8 constants, §12 chart text), `docs/product.md` §4 (D7). On a tax rule, the statute and regulation outrank this plan: 26 U.S.C. 1 and Rev. Proc. 2025-32 (brackets), 26 U.S.C. 36B and 26 CFR 1.36B-1(h) (the marketplace limit), 42 U.S.C. 1395r(i) and 20 CFR 418.1115 (the Medicare surcharge lines). The council U5 convenes outranks this plan on the cushion's shape.
- **Origin.** `docs/plans/5-workbench-plan.md` U19 and U22 (with KTD28, KTD32, and that plan's R11, R12 and R31), re-homed into the RightCapital clone by `docs/plans/6-rightcapital-ui-plan.md` (gap 6's row) and `docs/research/rightcapital-ui-reference.md` §2.17. The register's Tier 0 *The solver fills Roth conversions to the exact forecast Medicare surcharge line…* is folded in (U5).
- **Execution profile.** Commits on main, one per unit except U4 (the bump, then the version floor in its own commit, insight 151); no branches, no pull requests. Every commit that touches `src/engine` or `src/intake/intakeMap.ts` carries `pnpm engine:identity`'s first line in its message. U1 and U3 also carry the solver's identity line (the `bitDigest` recipe, Verification Contract).
- **Who finishes.** The pilot builds every unit. New words ship flagged for Briggsy's read, never held (his 2026-07-11 clearance grant). U5's cushion shape goes to `/council`; a council lean toward withholding a recommendation, or toward a policy call, parks for Briggsy, put to him in plain words with the council's lead as the recommended answer. If it parks, U7 and U8 ship the bracket tops and, once U12 has landed, the marketplace limit (neither is a forecast when the household acts, KTD7); the tray holds back the Medicare lines until his ruling, and Calibration's Medicare chart ships as a view carrying Details' stopgap words (`slots.taxStratIrmaaLineNote`). Nothing else waits on him. The close's "For Briggsy" line also lists the plan's departures from gap 6's row and RightCapital, each with its recommended default: no dollar figure leading Calibration (keep it out, Scope Boundaries), the bracket headroom picture deferred (keep it deferred: the readout's words do its job), Calibration's two tax charts moved to gap 10's row (U10), and the younger spouse's 65th year left to the birth-month register entry (accept: amount plans share it, Risks).
- **The clock.** The ACA re-verify's full pass falls the week of 2026-12-07 (CI reds about 2026-12-12) and is its own job, outside this plan's order. It may land U12; then U12 is done and U1's marketplace helper reads the keyed table. Each `SOLVER_CODE_VERSION` bump and pricing-ledger row takes the next number in the order the units land (U3, U12 and U5), and its tests read that number, never a number fixed here. If the build crosses 2027-01-01, the annual roll (`annualRoll.tripwire.test.ts`) re-sources the guideline table U12 keys, and the first pricing-ledger row of 2027 waits on the seeds' build-year roll in its own commit (`TODO.md`'s Dated table).
- **Stop conditions.** Stop and diagnose when:
  1. a key moves that the unit's prediction called IDENTICAL;
  2. a hand fixture disagrees with the engine (never re-pin to the engine's number);
  3. the predicate property (KTD4) fails anywhere an offered line can sit;
  4. a line-mode test arm runs past the time cap its test file sets on CI, or a line-mode surface does not settle inside the Caddie walk's lockup limit (KTD14);
  5. a reader of conversions turns up that the compiler did not list (KTD1);
  6. a primary source contradicts a KTD (a line's definition, its edge, its publication date).

---

## Product Contract

### Summary

The Roth plan gains a second kind: fill up to a line each year in a window, sized by the engine inside each year so the year's settled income lands at or under the line. The line plan flows through the ranking, the saved shapes, the what-ifs and every page that names a plan. Tax Strategies gains Calibration, the year-by-year picture of income against the bracket tops, the Medicare surcharge lines and the marketplace limit. A Medicare surcharge line, the one line still a forecast when the household acts, gets the shape a council rules.

### Problem Frame

The household's real question about a Roth conversion is rarely "convert $40,000"; it is "convert what still fits under the line that costs me". Today the tool takes only a fixed dollar amount, so a household that wants to stay under the 22% top, the first Medicare surcharge line or the marketplace limit has to guess an amount, and the guess is wrong in every year whose income differs: a Social Security claim, a required withdrawal, the senior deduction ending after 2028, a first death that moves the couple to single brackets. RightCapital offers this ("fill up the bracket", "IRMAA tier") and Briggsy's mandate is RightCapital's features for him (2026-11-22). The yearly yield build (2026-12-03) put each year's interest and dividends into the income those lines read, which was the last thing holding this gap.

Two of the three lines are cliffs: one dollar over the marketplace limit costs the year's whole discount, and one dollar over a surcharge line costs a year of surcharges. The Medicare line for a conversion year is published only after the year ends, so a plan that fills to it exactly is aimed at a forecast. The solver already does this today (register: *The solver fills Roth conversions to the exact forecast Medicare surcharge line…*), and a household-chosen line would do it again on purpose.

### Requirements

**The line plan**

- R1. A household can set its Roth plan to convert, each year of a window, up to one chosen line: the top of the 10, 12, 22, 24 or 32% federal bracket, the first to fourth Medicare surcharge line, or the marketplace discount's income limit (the workbench plan's R31).
- R2. Each year converts the most it can with that year's settled income, after the year's spending draw, at or under the line, and never more than the pre-tax money the year may convert (net of the year's required withdrawal; inherited IRAs are never converted). A year already over the line converts nothing.
- R3. A year whose rules do not have the chosen line converts nothing: the marketplace limit outside a year priced on the marketplace, or under subsidy rules with no limit; a Medicare line in a year whose income no Medicare bill reads. The words that name the plan name the years it converts.
- R4. Each year's line is that year's own: its filing status (single from the year after a first death; the death year files jointly, `mfjToSingleTransition`), the people living, its Medicare schedule as compared for that income year, the bill two years on.
- R5. A plan with no Roth plan, or with an amount plan, gets exactly the answers it gets today, apart from U12's and U5's reprices, which move them by design.

**Through the rest of the tool**

- R6. The household's line plan is ranked with every other strategy, can be crowned and saved, and never runs stacked on another plan's conversions.
- R7. A line plan saves, reopens, is kept as a what-if and is applied like an amount plan. An older copy of the tool refuses it rather than running it as something else.
- R8. Every page that names the plan names its line and the years it converts, never an invented amount. The one sentence that names this year's amount floors it (the workbench plan's R11).
- R9. Health Care's conversion figures price a line plan's conversions truthfully, including one filled to the marketplace limit.

**Lines that are forecasts**

- R10. Where a line is still a forecast on the day the household acts (every Medicare surcharge line: the line a year's income meets is published the November after that year), what the tool aims at, for the household's line and for the solver's and the bracket-fill order's own Medicare rails, does not sit on the forecast edge unless the page says so, in the shape U5's council rules. A bracket top and the marketplace limit are published before the year's conversion, so neither is a forecast when the household acts (KTD7).

**Calibration**

- R11. Tax → Tax Strategies → Calibration shows each year's income against each line, with the plan's conversions and without them, on both routes, before any solve (the workbench plan's R12).
- R12. A year's room under a line is a gap in that line's income, printed rounded down and never offered as an amount to add or convert. A year over a line shows how far over, rounded up. A Medicare room names the year its bill lands.
- R13. Colour is never the only signal: every line carries its name at its right end.

### Acceptance Examples

- AE1. Covers R2. Given a year whose income without any conversion is already over the 22% top, when the plan fills to the 22% top, then that year converts $0 and the next year is sized on its own.
- AE2. Covers R3, R8. Given a plan filling to the marketplace limit from 2026 for six years, where the younger spouse turns 65 in 2029, then it converts in 2026 to 2028 only, and the tray, Settings and the Winner card name 2026 to 2028.
- AE3. Covers R4. Given a first death in 2030 inside a window filling to the 22% top, then 2030's line is the joint 22% top and 2031's is the single filer's.
- AE4. Covers R7. Given a saved line plan opened by a version-12 copy of the tool, then that copy refuses it as saved by a newer version and never runs an amount in its place.
- AE5. Covers R6. Given a solve in which a grid amount beats the household's line plan, then every grid arm ran free of the line, and Apply replaces the line plan with the amount plan.
- AE6. Covers R9. Given a plan filling to the marketplace limit, then Health Care's conversion tile prints no per-dollar figure, names the years the plan fills to the limit, and prices one more dollar in those years as the year's whole discount.
- AE7. Covers R8, R12. Given a line-mode year whose true conversion is $43,612, its sentence prints about $43,000. Given a year $612 over the first Medicare line, it prints about $700 over.

### Scope Boundaries

- The solver does not search line plans; its grid of amounts is unchanged (the workbench plan's KTD28). The household's own line plan is ranked as its own strategy.
- No dollar figure leads Calibration (RightCapital's "$X more tax-adjusted ending assets"): a one-future with-and-without figure would sit beside the solver's many-futures difference on Strategies and disagree with it. Considered, not built; a ruling that the page needs one changes it.
- Calibration draws the plan as applied, never an unapplied tray what-if (a third area would need its own run, and the tray lives on another screen). It says so when the tray holds a Roth change. Considered, not built.
- No cushion under a bracket top: one dollar over a bracket top costs that dollar the next rate's few cents, never a cliff. Considered, not built; a measured overshoot that costs more changes it (U1 step 6 measures the engine's 2027 tops against the published ones).
- State tax brackets are not offered as lines.

#### Deferred to Follow-Up Work

- The solver searching line plans (the workbench plan's deferred list; filed by U10).
- RightCapital's multiple conversion periods and choice of accounts to convert from (filed by U10).
- The bracket headroom picture borrowed from other planners (ref §4 pattern 8): Calibration's chosen-year readout does its job in words (KTD10); the drawn picture is filed by U10.
- Calibration's "Key tax components" and "Capital gains bracket" charts belong with map gap 10 (per-year tax detail), whose row does not name them yet: U10 adds them to gap 10's row in `docs/plans/6-rightcapital-ui-plan.md` and `docs/plans/rightcapital-map.md`.
- The income side of a cliff: a fill aimed at the last dollar under the marketplace limit crosses it when the year's yield comes in above the estimate. It reaches past this gap (the solver's marketplace anchor fills to the limit exactly today), so it gets its own register entry and its own measurement, never a question folded into U5's council (filed by U10).
- Year-keyed published brackets: the register's *Tax brackets and the standard deduction keep their full 2026 value after inflation…* (a bracket top is not a cliff, so its small drift costs a few cents on the dollar). The poverty guidelines are not deferred: U12 builds them before any marketplace-limit fill ships.

### Sources

- Code read at `468c8663`: the year loop (`src/engine/taxOverlay.ts`, `runTaxAwareDecumulation`, the conversion clamp, the bracket-fill rails, the gross-up), `src/engine/magiLandscape.ts`, `src/engine/healthOverlay.ts` (`solveAcaFundedGross`, `irmaaScheduleAsCompared`), the solver (`src/engine/solver/candidates.ts`, `solveAnchor.ts`), `src/shared/model.ts` (`RothConversionPlan`, `LedgerLoopRow`), `src/shared/scenarioCodec.ts`, the tray (`src/ui/screens/retirement/trayView.ts`, `ActionItemsTray.tsx`), Tax Strategies (`src/ui/screens/tax/`), `src/ui/healthSheetChrome.ts`, `src/engine/priceIndex.ts` (the engine's dollars are 2026's).
- Primary sources (read 2026-12-03): Rev. Proc. 2025-32 and 2026-35 (brackets, published October and November of the year before); 26 CFR 1.36B-1(h) and the HHS guidelines of January 2026 (coverage 2027's limit for two is $86,560); 42 U.S.C. 1395r(i), 20 CFR 418.1115 and CMS's November announcements (a Medicare line for a year's income is set from prices through the next August and published that November). The marketplace limit is "does not exceed 400 percent", so income exactly at it keeps the discount; a Medicare line surcharges only income above it (tiers 1 to 4).
- Prior art: RightCapital and Income Lab fill exactly to the chosen line; Holistiplan holds the newest published Medicare table un-inflated, a silent margin of about two years of prices. No vendor documents a fixed-dollar cushion.
- Insights: 013 (a root-finder inherits its table's jumps), 068 (a cliff-removed helper reused past the cliff), 139 (each year in its own frame), 143 (enumerate every reader), 151 (the version floor rises in its own commit), 171 (a rail aimed at a forecast line), 081 (a predicate reads the producer's built params).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One engine key, two entry shapes.** `OverlayParams.conversions` (and `TaxYearInputs.conversions`) holds, per year, either a dollar amount or a line target, compiled by the one expander `expandRothConversion`. The sites that take conversions away today either drop the key (`applyCandidate`, `buildArmParams`) or set chosen years to 0 (Health Care's counter run, which replaces a line entry in its marketplace years with 0 the same way, U2 step 3), so each strip removes the line with no edit to the strip itself. Every reader that compares an entry with a number stops compiling, which makes the compiler insight 143's enumeration: `dateSearch.ts`'s reach walk, `workingYearLedger.ts`'s `conversionLands`, `simulate.ts`'s `validateParams`, the year loop's clamp, `healthSheetChrome.ts`'s counter guard. An amount plan's vector stays a `number[]`, the same bits as today. Rejected: a sibling key, which every strip site would carry through `...overlayRest` unseen, stacking the household's line under each grid arm's amount.
- KTD2. **The saved Roth plan is a union.** The amount arm is unchanged on disk (no discriminant written, so every fixture and saved byte holds); the line arm carries `line`, `startYearOffset` and `years` and no `annualAmountReal`. A version-12 copy refuses a version-13 save at its header as saved by a newer version, and a mislabelled save that reaches its arms fails its own `annualAmountReal` check (§7.3 rule (b)), so no older copy runs an amount in a line's place. Every `.annualAmountReal` reader fails to compile until it learns the line. Line kinds are string ids in a closed vocabulary that holds the full list (the 35% top and the fifth Medicare line included) so a later widening needs no schema step; the tray offers 10/12/22/24/32%, Medicare lines 1 to 4, and the marketplace limit (R1). A Medicare line's index i means "income no higher than the (i+1)th surcharge line". Rejected: an optional `line` beside the amount, which a version-12 copy would ignore and run the amount.
- KTD3. **A side-effect-free settled year.** The part of a year that depends on the conversion (the draw pool, the bracket-fill ceiling, the gross-up context and the solve) is extracted into one pure `settleYear(c)`; everything else in the year (the Medicare charge, the HSA spend, the ACA gate, the working-year floor, the pay check, `fundingNet`, the yield) runs once before it. An amount year calls it once with the clamped amount, a line year calls it per trial, and the tail (the health locals, the IRMAA history write and its probe, `taxPaid`, the allocation, the ledger row) runs once on the result. The trial loop sits strictly between the probes that fire before the solve and the one that fires after it. The refactor keeps every arithmetic expression's order, so amount plans stay byte-identical.
- KTD4. **A whole-dollar search on the line's yes/no question, started where the answer almost is.** A line year converts the largest whole dollar c in [0, cMax] (cMax = pre-tax less the year's RMD) whose settled year answers "at or under the line's aim" (KTD7). The search:
  1. Bounds c above by the committed-frame room to the CHOSEN line: one helper per line that takes its line as an argument, as `acaCliffFillHeadroom` does, built on `largestFillWithin` with no conversion committed. The settled metric is never below the committed one at the same c, so this room is an upper bound. Never `bracketEdgeFillHeadroom` or `irmaaStepFillHeadroom` (`magiLandscape.ts`): both measure to the NEXT line above the year's income (`nextBracketEdgeAbove`, `nextIrmaaStepLine`), so a 22%-top plan in the 12% band would stop at the 12% top.
  2. Converts 0 if the settled year at c = 0 already answers no, and the bound if the settled year at the bound answers yes.
  3. Otherwise keeps a bracket [last yes, first no] and steps by the secant on the line's settled income (KTD5's income; for the marketplace limit, the ACA solve's converged income), deciding every trial by KTD5's predicate. A secant step that falls outside the bracket, or two steps that fail to halve it, become a bisection step, so the search always converges. Every metric is piecewise linear in c, so the secant usually lands in a few trials where bisection alone needs about 17.
  4. Ends on whole dollars: c* answers yes and c* + 1 answers no (or c* is the bound), the discipline of `largestWholeDollarWithin`; it throws if it does not converge and never returns an unchecked side.
  **As built (U2, b9-11):** step 3's fallback rule as written measured about 20 trials per line year on `health` filling to the marketplace limit (a chord through a "no" past the cliff lands far short; on a convex metric the steps close from the "no" side alone, so the bracket never halves). `searchLineFill` (`taxOverlay.ts`) steps instead by the secant through the two latest trials when they answer alike (the local slope; after its neighbour check they sit a dollar apart), falls back to the bracket's chord when that points outside, tries the dollar beside each secant guess, and gives the secant at most 6 steps (2 crawls at the last yes end it sooner) before bisecting, inside a 64-step cap. Measured: 6.4 trials per line year on `health` (max 12), 6.3 to 7.1 on `dip` (max 9). And the property: under `bracket-fill`, a line at the very edge the policy's own rail fills to holds the year's taxable income ON the line across a range of c (each converted dollar replaces a pre-tax spending dollar; tax and end balances identical across it), where the answer flips on about $0.000001 of float dust. That is no jump, so there is nothing to split: the search stays strict, and the property test counts a reading within $0.0001 of the aim as either answer (`fillToLine.pbt.test.ts`'s docblock). On that range c* is one arbitrary point of identical money, which U8's readout inherits (the plan readers' minor list). (Measured 2026-12-08, b9-40: on `health` c* was the range's top every time, and the money is identical only where Roth money pays the displaced spending; where the brokerage account pays it, the sale's gain is taxed. The register's *Calibration's and the tray line row's 2026-12-07 Caddie leftovers…*, its (i).)
  The yes/no answer must turn from yes to no at most once in c, which a property test proves per line, per drawdown policy (the four searched plus `custom`), in marketplace and non-marketplace years, in a clamped working year and with an inherited ledger. The engine's one known downward jump is a marketplace year on the 100%-of-poverty line. Since solver 28 (2026-12-19) such a year funds the full premium, which can carry it over the top of the 10% bracket (one person, a $16,000 premium, $12,000 of spending: $13,241 against the $12,400 top) where a larger c sits under it again; no other offered line is near. The search may then keep the smaller c, which converts less and prices the year truthfully, so it is left unsplit, and both properties leave that one year out by name (`onPovertyLine`). Where the property fails, the search splits at the jump the failure names. This departs from the workbench plan's "segmented at each cliff" and from the request's settled item 2 ("split at every jump the tables carry", insight 013) on purpose: an upward jump cannot turn the answer twice, so the property test stands in for the split, and a split stays the remedy wherever the test fails.
- KTD5. **What each line reads, in the settled year.**
  - The bracket top reads ordinary taxable income as `ordinaryPlusCapitalGainsTax` itself computes it (gains stack above it). In a clamped working year it adds the pay and the entered investment income as ordinary, the highest of that income's three readings, so the year lands under the line in every reading.
  - A Medicare line reads the recorded IRMAA income, through one helper shared with the history write, against that tier's last safe dollar in `irmaaScheduleAsCompared(…, that year)` at that year's filing status.
  - The marketplace limit reads the ACA solve's own over-the-limit flag, never a fresh comparison (insight 012; the ACA solve is the limit's one producer).
- KTD6. **One helper per line, and one rule for when a line exists.** A `lineValueFor` family in `magiLandscape.ts` gives each line's value in a year's own frame, read by the year loop's search, the bracket-fill rails, the solver's anchors and every UI composer, so no page re-types a line (Details' Medicare column moves onto it, retiring its second producer). A Medicare line exists in a year only when that year's income is billed on the path: the bracket-fill rail's own test (a bill year inside the horizon, someone enrolled then), factored out and shared. The marketplace limit exists only in a year priced on the marketplace under rules with a limit, and its value comes from the poverty guidelines for that coverage year (U12). A year without its line converts 0 (R3); the engine adds no throw and `validateParams` refuses no line for its year's rules, because the solve's subsidy-rules probe (`ACA_ENHANCED_PROBE`) re-runs the household's own plan under rules with no limit.
- KTD7. **The aim sits beside the line, never inside it.** A `lineAim` helper gives the dollar a fill aims at: the line's last safe dollar, less U5's cushion on a Medicare line (R10). Only a Medicare line is a forecast when the household acts. A year's bracket tops are published the October or November before it, and coverage year t's marketplace limit reads the poverty guidelines HHS published in January of year t − 1, so both are known before the year's conversion; the engine's projection of a later year's is drift the tool re-sizes once that year's figure is in its tables (U12's re-verify date for the guidelines; the register's *Tax brackets…* entry for the tops), never a cliff aimed at blind (insight 171's own test: is the line published before the decision). The household's line, the bracket-fill order's Medicare rail and the solver's Medicare anchors read it. `lastSafeMagi` never moves, because the step card reads `lastSafeMagi + 1` as the first dollar over the line. U1 builds it at cushion 0; U5 sets the cushion. (U5's council ruled no cushion: the aim is the last safe dollar of the line already published when the year's conversion is made, bill Y + 1's for income year Y; U5's as-ruled note.) A year whose committed income already sits between the aim and the line gets no added income from every search that assumes it starts under its target: an explicit $0 of conversion from the line search and the solver's anchors, and from the bracket-fill order's Medicare rail the forced RMD and no more, because that rail is a pre-tax DRAW ceiling whose first RMD dollars add nothing (`max(f, rmd)`). A $0 draw ceiling there refuses to spend the RMD's own cash and sells the taxable account instead, whose gains lift the year over the line (b9-15: the step (4) aim widened the window from under a dollar to a year's line growth, and `fillToLine.pbt`'s Medicare arm turned back to yes as the conversion grew).
- KTD8. **The solver carries the household's line, and searches none.** The grid is unchanged. The household's plan rides as the user-baseline candidate and can win and be minted into the saved record. The candidate id gains a line token (a `baseline:<policy>:0` id would collide with the no-conversion twin's grammar), `sameDecumulationPlan` and `candidateTieBreak` compare the line, `rankedConversionAmounts` reads a line plan as converting, `enumerateWithheldConversionLevers` carries the line, and `rankingStability` asserts its perturbation pair is a grid amount. `SOLVER_CODE_VERSION` moves at U3 to the next number (19 if U3 lands before U12). The line alone needs no pricing-ledger row (no saved plan could carry it before); U12's reprice and U5's cushion each take their own row and the next bump, in the order they land (the Goal Capsule's clock).
- KTD9. **Calibration draws the plan as it stands.** Its with-conversions rows are the committed answer's own rows (`planRows`), and its without-conversions rows come from one slot run of the bundle `{ roth: none }`, run only while the tab is open and the plan holds a Roth plan. On the date route it reads the committed answer at its crowned stop year, as Cash Flows does, so the working route's Tax Strategies shows Strategies and Calibration. Every room comes from the plan's own rows; the without-run is drawn, never measured from. Rejected: reading the recommendation's runs (they exist only after a full solve, so no CI arm could reach the tab, and the solver never proposes a line plan).
- KTD10. **One figure at a time.** Calibration switches between three charts as Details switches tables (the one-frame law): bracket tops over ordinary taxable income, Medicare lines over Medicare income, and, only where the plan has a year priced on the marketplace under rules with a limit (KTD6), the marketplace limit over marketplace income. The Medicare and marketplace charts span only the years their lines exist by KTD6 (Medicare from the first billed income year to the last; the marketplace chart over its marketplace years), so every line's right end is the plot's right edge. The page reads an income year t as billed when the plan's row for t + 2 prices a Medicare bill (`premiums.medicare > 0`, the read Details already makes, `taxRunsView.ts`): the same fact the engine's billed test reads, on the same path, with no new row field; a chart with no such year is absent, not empty, and the year scrubber spans the shown chart's years. Each chart draws two areas (with conversions solid, without in outline, `pairAreasOptions`' grammar) and each line as a year-by-year series (lines move with filing status, prices and the people living, so they cannot be fixed plot lines), labelled at its right end through an N-label version of `seatEndLabels`. A chart draws the lines that bound its income plus the next one above, so its scale stays readable. Under the chart, a chosen year's readout (the year scrubber of Cash Flows → Maps, `src/ui/screens/retirement/Maps.tsx`, is the precedent) prints each line's income, room or overage, and the Medicare bill year; it does the headroom picture's job in words. Where U5's ruling puts a cushion on a Medicare line, its room is measured from the aim (KTD7), so a year filled to a cushioned line shows no room, and the readout names the cushion and carries U5's words; an overage is still measured from the line itself. Under an exact-line ruling the readout carries the ruled words instead.
- KTD11. **One home for this year's amount.** Ledger cells (Details, Cash Flows, Maps, the drills, Comparison) keep their own grain, so their columns still add up. The one sentence that names a line year's amount is Calibration's chosen-year readout ("In 2027 your plan converts about $43,000, up to the top of the 22% bracket"), floored through `formatActionableDollar`. Income over a line and an overage round up through a new ceiling sibling in `src/ui/money.ts`. The tray, Settings and the Winner card name the line, never an amount, and the years the plan fills to it: one helper reads those years from the committed answer's rows (the line-year field U2 records only where the line exists, U2 step 6), and the shell hands those rows to the three composers (`trayView.ts`, `settingsView.ts`, `recommendationView.ts`; the last two take no rows today).
- KTD12. **A line that vanishes says so.** The engine converts 0 (KTD6). The what-if path refuses a bundle whose own run has no year where its line applies, checked after every lever applies on the copy's own built params (insight 081), and shown as the tray row's wait words. Which lines the tray offers is read the same way, from the committed answer's built params at its crowned offset: every line the run has in any year from the plan's first year on, plus the row's own line (the pending what-if's, else the plan's) even where the run no longer has it, so a pick is never dropped; a window with no year where the picked line applies keeps the pick and shows the wait words. As built (U7): a bundle is refused only where it chose the line plan (a Roth lever) or took the line away (another lever, such as the subsidy rules); a plan whose own run already lacks its line is the plan's state, not the bundle's, so other what-ifs still run and the Roth row says the plan converts nothing. The offers count years from the plan clock's first open year, and on the date route read the run at the what-if's own offset (`planRunOffset`: the band's, or the window top). Where the plan's line is missing from some window years, its words name the years that do convert; where it is missing from all, they say the plan converts nothing under these rules.
- KTD13. **Health Care's tile learns the marketplace line.** On a plan filling to the marketplace limit, the conversion tile prints no per-dollar figure (its slope ignores the limit the plan sits under, insight 068). It names the years the plan fills to the limit and prices one more dollar there as the year's whole discount, from the readout's median discount in those years. The counter run strips a line plan's marketplace years by the same one-key rule (KTD1), so bracket and Medicare line plans that cross the limit keep their block.
- KTD14. **Cost: record what the search spends, and gate on the limits the project already has.** A whole-dollar search needs at least two settled trials per line year (c* and c* + $1), and a marketplace year's trial is a whole ACA solve, so a fixed ratio to today's times would fire on arithmetic, and a fixed trial count has no incident behind it. KTD4's secant start is the design that keeps the count low. Recorded in U2's commit message: settled trials per line year, mean and max, on the line-mode household (Deferred to Implementation) and on `dip` with a line plan; and, timed alternately in one session against the same household's amount plan (`health`), the spine (the retired route's spend solve: many full runs, each carrying the line), one what-if and the final date sweep. Recorded in U3's: one full solve with the line riding as the user baseline. The gate is two limits that already exist, each with an incident behind it: every line-mode test arm runs inside the time cap its test file sets on CI (`18797c25`: three red unit runs from arms past their caps), and every line-mode surface settles inside the Caddie walk's lockup limit (`SOLVE_LOCKUP_MS`, `e2e/caddie-walk.spec.ts`). Over either, read the trials first: a mean far above the secant's few means the start or the bracket is wrong, so diagnose the search; otherwise move the heavy arm into its own test file, as `18797c25` did.
- KTD15. **Proofs sized to what they catch.** Each engine or `intakeMap` commit carries `pnpm engine:identity`. U1 and U3 also run the solver's identity recipe, because the identity tool has no solver arm. New arithmetic gets a hand fixture worked from the forms on an independent path (DND 012), with income that changes year to year (insight 139). No mutation pass: the project's 2026-11-22 test cadence keeps planted faults for a new kind of check, and this plan builds none; the root-find gets its fixture and its property test instead (this departs from the workbench plan's U19 Verification line).

### High-Level Technical Design

One line year, inside the year loop (KTD3, KTD4, KTD6, KTD7):

```mermaid
flowchart TB
  A[Year t opens: RMD, yield, Medicare charge, HSA, ACA gate, floor, pay check, fundingNet] --> B{Line target in year t?}
  B -->|amount| C[settleYear of the clamped amount, once]
  B -->|line| D{Does the line exist this year? KTD6}
  D -->|no| E[c = 0]
  D -->|yes| F{settleYear 0 already over the aim?}
  F -->|yes| E
  F -->|no| G[secant inside a yes/no bracket, from the room to the chosen line, ending on whole dollars: settleYear c at or under lineAim]
  E --> H[settleYear of c]
  G --> H
  C --> I[tail once: health locals, IRMAA history write and probe, taxPaid, allocation, ledger row]
  H --> I
```

What each line reads, and when it exists:

| Line | The income it reads (settled) | Its value in year t | Exists in year t when |
|---|---|---|---|
| Bracket top (rate) | ordinary taxable income; a clamped year adds pay and I as ordinary | `bracketsFor(that year's filing)` | tax is on (every product run) |
| Medicare line (tier) | the recorded IRMAA income for the bill at t + 2 | that tier's last safe dollar in the schedule compared for year t, at that year's filing | the year's income is billed on the path |
| Marketplace limit | ACA income; the predicate is the ACA solve's over-the-limit flag | 400% of the poverty line for the people living | the year is priced on the marketplace under rules with a limit |

Unit order:

```mermaid
flowchart TB
  U1[U1 seam and line helpers] --> U2[U2 engine line mode]
  U2 --> U3[U3 the line plan in the model, solver and readers]
  U3 --> U4[U4 schema 13]
  U1 --> U12[U12 the marketplace limit by coverage year]
  U3 --> U12
  U3 --> U5[U5 forecast cushion]
  U2 --> U6[U6 the row's bracket income]
  U4 --> U7[U7 the tray, the words, Health Care]
  U5 --> U7
  U12 --> U7
  U4 --> U8[U8 Calibration]
  U6 --> U8
  U5 --> U8
  U12 --> U8
  U7 --> U9[U9 Caddie pre-walk]
  U8 --> U9
  U9 --> U10[U10 docs and register]
  U10 --> U11[U11 whole-file review and distill]
```

### Assumptions

Bets made without Briggsy's confirmation (scoping confirmation was off for this run); each is cheap to change before its unit:

- Calibration shows on the date route as well as the retired route (his own plan is still working; KTD9).
- The tray offers the 10, 12, 22, 24 and 32% tops and Medicare lines 1 to 4 (the 35% top and the fifth line sit past the plan's design ceiling of about $15,000 to $20,000 a month of spending).
- A clamped working year's investment income counts as ordinary against a bracket top (KTD5).
- A Medicare line exists only in a billed year (KTD6), so a couple in their 50s filling to one converts nothing until two years before Medicare.

### System-Wide Impact

- **Saved data.** Schema 12 → 13, a one-way door once a real save carries it (none exists; his first is not before 2027-01-01). All three homes of a Roth plan move together: the scenario, the saved recommendation, a kept what-if's Roth lever.
- **The ranking.** `SOLVER_CODE_VERSION` moves at U3, U12 and U5 (when its ruling moves the engine), each to the next number in the order they land; a saved recommendation minted at 18 reads stale, by the existing rule.
- **The engine's answers.** Unchanged for every plan without a line until U12, which moves every 2027-on marketplace year, and U5's cushion, which moves every run whose bracket-fill order or solver anchor binds at a Medicare rail, with its own pricing-ledger row.
- **Cost.** A line year runs a few settled trials per path from KTD4's secant start (about 17 where it falls back to bisection); on the date route every swept stop year carries the line (KTD14).
- **Words.** New strings on the tray, Settings, the Winner card, Strategies' rows, Health Care's tile and Calibration, all flagged for his read.

### Risks

| Risk | Mitigation |
|---|---|
| A strip site keeps a line under a grid arm, stacking two plans in the ranking | KTD1's one key; U3's red test at each strip site |
| The search lands one dollar past a cliff | KTD5's single producers (the ACA solve's flag, the recorded IRMAA income); the hand fixture checks c* and c* + $1 at each line |
| The settled income falls as the conversion grows somewhere an offered line can sit, and bisection misses the largest fill | KTD4's property test; a split at the named jump |
| A line plan goes quiet when its line stops existing | KTD12's refusal and its words |
| The line mode slows the tray, Health Care's second run, the date sweep or the solve | KTD4's secant start; KTD14's readings, the CI caps and the Caddie walk's lockup limit |
| The cushion moves crowns | U5 re-reads every crown and routes a flip by insight 199 (rerun the whole solve) |
| The engine places the younger spouse's whole 65th year on Medicare, so a fill in that year can cross the marketplace limit for its months before the birthday unpriced | Accepted residual: the register's *Ages are whole years from the birth year alone — the birth month isn't asked* owns it; U10 adds this case to that entry |

### Deferred to Implementation

- The exact names of `settleYear`, `lineValueFor`, `lineAim` and the line-target type, and where the billed test lands once factored out.
- The line-mode dev seed's exact numbers. It is one household, decided here: `health`'s couple (61/59, `retiredHealth`) with its Roth plan swapped for a fill to the marketplace limit over a window that runs past the younger spouse's 65th year, so the plan's marketplace years are fewer than its window's (AE2's shape). U2 and U3 run it from a scratch draft (U2 hands `simulate` its params with a line entry in each window year); U7 commits that same draft as the seed, with its seed-gate arm. It serves AE6, KTD14's readings and U9's walk; the tray's what-if on it reaches the other lines, and the 12% top's arithmetic is U2's hand fixture.
- The N-label seating's algorithm, from the chart-text gate's own failures.

---

## Implementation Units

| U-ID | Title | Key files | Depends on |
|---|---|---|---|
| U1 | The settled-year seam and the line helpers | `src/engine/taxOverlay.ts`, `src/engine/magiLandscape.ts`, `src/engine/solver/candidates.ts` | none |
| U2 | The line mode in the engine | `src/engine/taxOverlay.ts`, `src/shared/model.ts`, `src/engine/simulate.ts` | U1 |
| U3 | The line plan in the model, the solver and the readers | `src/shared/model.ts`, `src/engine/solver/`, `src/intake/intakeMap.ts`, `src/ui/` readers | U2 |
| U4 | Schema version 13 | `src/shared/scenarioCodec.ts`, `src/shared/model.ts` | U3 |
| U12 | The marketplace limit by coverage year | `src/engine/constants/health.ts`, `src/engine/healthOverlay.ts`, `src/engine/pricingVersion.ts` | U3 (order only) |
| U5 | The forecast cushion: measure, council, build | `src/engine/magiLandscape.ts`, `src/engine/constants/`, `src/engine/pricingVersion.ts` | U3 |
| U6 | The row's bracket income | `src/engine/taxOverlay.ts`, `src/shared/model.ts`, `src/ui/screens/tax/taxRunsView.ts` | U2 |
| U7 | The tray's line, the words, and Health Care's tile | `src/ui/screens/retirement/`, `src/intake/whatIf.ts`, `src/ui/healthSheetChrome.ts`, `src/ui/copy.ts` | U4, U5, U12 |
| U8 | Calibration | `src/ui/screens/tax/`, `src/viz/charts/`, `src/ui/shell/Shell.tsx` | U4, U5, U6, U12 |
| U9 | The Caddie pre-walk | `docs/caddie/cold-read-log.md`, `e2e/caddie-walk.spec.ts` | U7, U8 |
| U10 | The docs and the register | `docs/` | U9 |
| U11 | The whole-file review and /distill | the changed files, `docs/insights/` | U10 |

### U1. The settled-year seam and the line helpers

- **Goal.** The year loop can size a conversion by trial without side effects, and every line has one producer, with no answer moving.
- **Requirements.** R4, R5; KTD3, KTD5, KTD6, KTD7.
- **Dependencies.** None.
- **Files.** `src/engine/taxOverlay.ts`, `src/engine/magiLandscape.ts`, `src/engine/solver/candidates.ts`, `src/engine/solver/solveAnchor.ts`; tests in `src/engine/__tests__/taxOverlay.test.ts`, `src/engine/__tests__/magiLandscape.test.ts`, `src/engine/solver/__tests__/candidates.test.ts`.
- **Approach.**
  1. Extract `settleYear(c)` (KTD3); the year loop calls it once.
  2. Move the recorded IRMAA income (the override, `irmaaMagi(components)` and the IRMAA-only income) into one helper the history write reads.
  3. Add the `lineValueFor` family, the committed-frame room to a chosen line (one helper per line taking its line, KTD4 step 1), and factor the billed test out of the bracket-fill rail (KTD6).
  4. Add `lineAim` at cushion 0 and point the bracket-fill order's Medicare rail and the solver's Medicare anchors at it (KTD7).
  5. Give `settleYear` a probe hook in the loop's existing `probe?.…` pattern, reporting each trial's c, the three lines' settled incomes and the ACA solve's flag, so U2's property test reads the settled answer by running amount plans at chosen c, never by reaching into the loop.
  6. Measure, no code: the engine's 2027 12% and 22% tops for married filing jointly and for a single filer (2026's tops on the engine's price path, in nominal dollars) against Rev. Proc. 2026-35's published 2027 tops, and the overshoot's cost a year (the gap times the next rate's step). Record both in the register's *Tax brackets and the standard deduction keep their full 2026 value after inflation…* entry, under its Direction's "Unmeasured" (a first year's reading, not that entry's own sensitivity measurement). Scope Boundaries' no-cushion line turns on it.
- **Patterns to follow.** `largestFillWithin` (`magiLandscape.ts`) for a helper's proven bounds; `irmaaTierStepLine` as the last-safe rule's one home.
- **Test scenarios.**
  - The bracket helper gives the 22% top for married filing jointly in 2027 and for a single filer in the year after a death, equal to `bracketsFor`'s edges.
  - The room to a chosen line, from a year in the 12% band, is the 22% top's room, not the 12% top's; from below tier 1, tier 2's room, not tier 1's.
  - The Medicare helper gives tier 1's last safe dollar for income year 2030 in that year's compared schedule, equal to `irmaaTierStepLine`'s figure.
  - The marketplace helper gives 400% of the poverty line for two living, and for one after a death.
  - The billed test is false when the bill year falls past the horizon and when nobody is enrolled in the bill year, and true otherwise.
  - `lineAim` equals the line's last safe dollar at cushion 0.
- **Verification.** `pnpm engine:identity` reads every key IDENTICAL; the solver's identity recipe reads every case identical.

### U2. The line mode in the engine

- **Goal.** A year carrying a line target converts the largest whole dollar that keeps its settled income at or under that line's aim (R2), in its own frame (R4).
- **Requirements.** R1, R2, R3, R4, R5; KTD1, KTD4, KTD5, KTD6, KTD14.
- **Dependencies.** U1.
- **Files.** `src/shared/model.ts` (the line-target type; the `conversions` entry shape; `LedgerLoopRow`'s presence-keyed line-year field), `src/engine/taxOverlay.ts` (the search, the overlay backstop), `src/engine/simulate.ts` (`validateParams`), `src/engine/dateSearch.ts`, `src/engine/workingYearLedger.ts`, `src/ui/healthSheetChrome.ts` (the counter's guard and strip); tests in `src/engine/__tests__/fillToLine.test.ts` (new), `src/engine/__tests__/fillToLine.pbt.test.ts` (new), and the existing tests of each changed reader.
- **Approach.**
  1. Widen the entry shape (KTD1) and follow the compiler to every reader.
  2. The reach walk and the money picture read "a line is present this year" as converting, an over-read on the side those readers may err.
  3. The counter run strips a line entry in the marketplace years exactly as it zeroes an amount.
  4. `validateParams` and the overlay backstop refuse only a malformed entry or a line id outside the closed list. A line its year's rules lack runs and converts $0 (KTD6); the tray and `applyBundle` own the refusal (KTD12).
  5. Build the search (KTD4) on `settleYear` with each line's metric (KTD5). The essentials-floor pass sizes its own conversion against its own lower spending.
  6. The ledger row records the line year's `{ kind, target }`, present only in a year where the line exists (the search ran), so the rows name the years the plan fills to its line (KTD11's one helper reads them).
  7. Record the cost (KTD14) with a scratch harness that hands `simulate` the line-mode household's params (Deferred to Implementation): trials per line year, mean and max, there and on `dip` with a line plan; and the spine's spend solve, one what-if and the final date sweep, timed alternately against `health` in one session. The readings go in the commit message; the gate is the next CI run's caps.
- **Execution note.** Write the hand fixture before the search and let it fail first. Work it from Form 1040's worksheet and Pub 915 applied to the engine's modelled law, never to the published later-year figures: 2026's brackets and standard deduction held flat in real dollars in every year (`bracketsFor` takes no year, `taxCore.ts`), and the Medicare lines on the engine's price path (`irmaaScheduleAsCompared`). Rev. Proc. 2026-35's 2027 figures would disagree with a correct engine and trip stop conditions 2 and 6; their gap is U1 step 6's measurement.
- **Patterns to follow.** `src/engine/__tests__/taxableYield.test.ts` (the form as the oracle, the price level from an independent closed form); `magiLandscape.pbt.test.ts` for the property.
- **Test scenarios.**
  - A hand household whose income changes by year (a Social Security claim in year 2, the senior deduction ending after 2028) filling to the 12% top: each year's c* matches the hand figure, its ordinary taxable income at c* sits at or under the top, and at c* + $1 over it. Never "within one dollar under": in Social Security's 50% and 85% bands a converted dollar adds up to about $1.85 of taxable income, so a correct c* can sit more than $1 under.
  - Covers AE1. A year already over its line converts $0, and the next year is sized on its own.
  - A year whose fill would exceed pre-tax less the RMD converts exactly that, with an inherited ledger present and untouched.
  - The marketplace limit: at c* the ACA solve's flag reads under the limit and at c* + $1 it reads over.
  - A Medicare line in income year 2030 lands at or under that year's compared last safe dollar; a year whose bill lands past the horizon converts $0.
  - Covers AE2. The marketplace limit in a year after the younger spouse turns 65 converts $0.
  - Covers AE3. A first death in 2030 keeps 2030's bracket top joint and moves 2031's to the single filer's.
  - A clamped working year filling to the 22% top counts the pay and the investment income as ordinary.
  - The property: for each line, policy and year kind listed in KTD4, the yes/no answer turns from yes to no at most once in c.
  - A plan with an amount entry gives the same bits as before, and the reach walk, the money picture's savings-tax line and the counter strip each read a line entry as converting.
  - `validateParams` refuses an unknown line id; a marketplace-limit entry under the enhanced subsidy rules, and a Medicare-line entry with healthcare off, each run and convert $0 in every year.
- **Verification.** `pnpm engine:identity` IDENTICAL on every seed (no seed carries a line yet); KTD14's reading recorded in the commit message.

### U3. The line plan in the model, the solver and the readers

- **Goal.** A household's line plan reaches the engine through intake, rides the solve as its own strategy, and every page that names a plan can name it (R6, R8).
- **Requirements.** R6, R8; KTD2, KTD8.
- **Dependencies.** U2.
- **Files.** `src/shared/model.ts` (`RothConversionPlan` becomes the union; `expandRothConversion`'s line arm), `src/intake/intakeMap.ts`, `src/engine/roth.ts`, `src/engine/solver/candidates.ts`, `src/engine/solver/solveAnchor.ts`, `src/engine/solver/planToday.ts`, `src/engine/solver/solveEntry.ts`, `src/engine/validation/oracleToken.ts`, `src/engine/solver/solve.ts`, `src/engine/validation/evaluate.ts`, `src/engine/validation/rankingStability.ts`, `src/engine/solver/solverCodeVersion.ts`; the readers the union reds: `src/ui/recommendationView.ts`, `src/ui/screens/tax/strategiesView.ts`, `src/ui/screens/tax/taxRunsView.ts`, `src/ui/screens/settings/settingsView.ts`, `src/ui/workbench/railChrome.ts`, `src/ui/shell/Shell.tsx`, `src/ui/screens/retirement/trayView.ts`, `src/ui/copy.ts`; tests beside each.
- **Approach.**
  1. Make the plan a union (KTD2) and follow the compiler.
  2. Give every solver reader its line arm (KTD8) and move `SOLVER_CODE_VERSION` to the next number with its dated block (the Goal Capsule's clock).
  3. Give each UI reader the words for a line plan: the line and the years it fills to it, never an amount (KTD11). Settings' and the Winner card's composers take the committed answer's rows as a new input from the shell, read through KTD11's one helper. The Winner card's `scheduleDiffers` treats a line plan and an amount plan as always different. `sameConversion` and `taxBundles` compare the kind and the line.
  4. The tray still offers only "None" and "A set amount" here; U7 adds the line.
- **Test scenarios.**
  - Covers AE5. `applyCandidate`, `buildArmParams`' without arm and the no-conversion arm each run free of a line plan's entries.
  - A line baseline's candidate id differs from the no-conversion twin's, and `isBaselinePlan` still finds only the baseline.
  - `sameDecumulationPlan` calls two line plans with different lines different, and a line plan and an amount plan different.
  - A line baseline that wins is minted into the record whole.
  - `rankedConversionAmounts` reads a line plan as converting.
  - Each reader's words for a line plan: Settings' echo, Strategies' baseline row, the Winner card's "your plan" line, `rothWords`.
  - Covers AE2 (Settings and the Winner card). On a six-year marketplace-limit plan whose rows carry the line in 2026 to 2028 only, Settings' echo and the Winner card each name 2026 to 2028.
  - `SOLVER_CODE_VERSION` reads the bumped number and its pairing pin holds.
  - A solve whose household fills to the marketplace limit completes its subsidy-rules probe (`ACA_ENHANCED_PROBE`) and scores the line baseline without a throw.
- **Verification.** `pnpm engine:identity` IDENTICAL; the solver's identity recipe identical for every amount household; KTD14's full-solve reading on the line-mode household (Deferred to Implementation), recorded in the commit message.
- **As built (b9-11).** The id token is `line=<line id>` (`baseline:proportional:line=marketplace-limit`): never a number, so never the no-conversion twin. Three readings the plan left open: `rankingStability`'s perturbation pair is any AMOUNT plan, not only a grid one (a grid-only rule would turn an amount user baseline's roster into `mint-failed` and move an amount household's answer, against R5), and a line plan there is refused; a line winner's saved record refuses at `checkRothConversionPlanV3` until U4 gives the codec its line arm (nothing live reaches it before U7); and where no committed rows are in hand, or they were run under another Roth plan, the words name the line alone (`lineFillYears` returns null), never another run's years.

### U4. Schema version 13

- **Goal.** A line plan saves and reopens in all three homes, and an older copy refuses it (R7).
- **Requirements.** R7; KTD2.
- **Dependencies.** U3.
- **Files.** `src/shared/model.ts` (`CURRENT_SCHEMA_VERSION = 13`, its docblocks), `src/shared/scenarioCodec.ts` (the line arm's checks, `versionThirteenFieldIn`, the 12 → 13 step, the header ladder), `docs/architecture.md` §7.3 (the version-13 bullet and its ladder diagram); tests: `src/shared/__tests__/scenarioCodec.test.ts`, `src/shared/__tests__/savedRecommendationVocab.test.ts`, the version pins `ef92f44b` moved (`session`, `resultSave`, `reentry`, `recommendationSaveGesture`, `scenarioFromDraft`), then `src/shared/__tests__/schemaVersionFloor.test.ts` in the next commit.
- **Approach.** Copy `ef92f44b` (schema 11, a new shape inside the Roth plan's homes). One check change in `checkRothConversionPlanV3` covers the scenario, the record and a kept what-if. A label from 6 to 12 carrying a line arm is refused as a writer bug, in all three homes (every step since 6 → 7 refuses rather than drops). The new vocabularies join the schema-surface pin. The version floor rises to 13 in its own commit.
- **Test scenarios.**
  - A line plan round-trips in the scenario, the saved recommendation and a kept what-if's Roth lever.
  - Covers AE4. A line plan saves labelled 13 in each home, so a version-12 copy's header check refuses it as saved by a newer version.
  - A label-12 plan carrying a line arm is refused as a writer bug.
  - An unknown line id and a line arm carrying an amount are each refused.
  - An amount plan's bytes are unchanged by the bump.
- **Verification.** The codec suite and the schema pins pass; `pnpm doc:reanchor` then `pnpm verify:doc-stats`.

### U12. The marketplace limit by coverage year

- **Goal.** The marketplace limit, and the contribution table beside it, are the published ones for every coverage year the engine can know, so no fill to the limit lands in the band between the engine's limit and the law's (R2, R4).
- **Requirements.** R2, R4; KTD6, KTD7.
- **Dependencies.** None that blocks it. In this plan's order it lands after U3, so the version numbers follow the order units land; if the ACA re-verify pass of the week of 2026-12-07 lands it first, this unit is done and U1's marketplace helper reads the keyed table.
- **Files.** `src/engine/constants/health.ts` (`federalPovertyGuidelines` and the applicable-percentage table keyed by coverage year; `healthcareVintageStamp`'s `fplGuidelineYear`), `src/engine/healthOverlay.ts` (`fplForHousehold` takes the coverage year; the two cliff compares), every caller of `fplForHousehold` (`src/engine/taxOverlay.ts`'s two, the bracket-fill rail and the ACA solve; `src/engine/solver/solveAnchor.ts`'s marketplace anchor; `src/ui/healthSheetChrome.ts`'s sheet cliff), the hand-derived solver cases `src/engine/reference/solver-cases/caseAcaCliff.ts` and `caseAllInAcaTrap.ts`, `src/engine/magiLandscape.ts` (the marketplace helper), `src/engine/pricingVersion.ts`, `src/engine/solver/solverCodeVersion.ts`, the ACA re-verify record beside `verify:aca`.
- **Approach.**
  1. Build the register entry *The marketplace limit is the 2025 poverty guidelines held flat in 2026 dollars…* by its own prescription. Key the guidelines and the table by coverage year: 2026 reads the 2025 guidelines and the 2026 table, and 2027 reads the 2026 guidelines ($15,960 for one, $21,640 for two) and Rev. Proc. 2026-26's table. Each row is cited and deflated into the engine's dollars by `cumulativePriceIndex`; past the newest row, that row is held flat in real dollars. `fplForHousehold` takes the coverage year, and every caller passes its own.
  2. Compare the cliff raw: `healthOverlay.ts`'s two `Math.ceil(magi) > cliffMagi` tests (the pre-solve check and the root's) become `magi > cliffMagi`. A deflated limit sits off the whole-dollar grid, and rounding income up against it reads a year up to $1 under the limit as over, losing the whole discount (insight 012's 2026-09-26 refinement; `acaCliffFillHeadroom`'s docblock says the same). On today's whole-dollar limits the two compares agree, so the change moves no answer by itself. The marketplace line's last safe dollar is the deflated limit itself (§36B's 400% is inclusive).
  3. The saved stamp `fplGuidelineYear` records the newest row's guideline year, so `staleness.ts`'s `fpl-guideline` clock still fires when the table gains a row.
  4. Re-pin the annual roll's tripwire (`annualRoll.tripwire.test.ts`) to the keyed table: coverage 2026 reads the 2025 guidelines, and the newest row's year is pinned. Never delete it.
  5. Measure the move on the `health` family before landing it: a reprice, so a pricing-ledger row in the `aca` family and the next `SOLVER_CODE_VERSION`. Then re-read every crown and close the register entry.
- **Test scenarios.**
  - The limit for two in coverage year 2027 is $86,560 nominal, deflated by 2027's index; for one it is $63,840.
  - Coverage year 2026 reads exactly today's figures (84,600 for two).
  - A coverage year past the newest row holds that row flat in real dollars.
  - The 2027 contribution table's top band reads 10.22%.
  - A year whose income sits $0.50 under a deflated limit keeps the discount, and $0.50 over loses it.
  - Existing tests that move and are re-pinned, never deleted: the 11 test files that read `fplForHousehold`, `federalPovertyGuidelines` or `acaApplicablePercentage` (grep them; the annual roll's tripwire, `vintageStamps.test.ts`'s `fplGuidelineYear: 2025` and `constants.shape.test.ts` among them), `pricingWitness.test.ts`'s `aca` pin, and the figures the reprice moves in `healthSheetSeedGate.test.ts`'s conversion block on `health`, `healthnc` and `healthgap` (their conversions run through 2027-on marketplace years).
- **Verification.** `pnpm engine:identity`'s MOVED list holds only keys whose runs price a marketplace year from 2027 on, and a per-year diff of `health`'s rows (the seed probe, `TODO.md`'s Driving the app) shows its 2026 row unchanged; every crown re-read and recorded.
- **As built (b9-12, `e3bfdcf7`; ledger v16, solver 20).** MOVED 25 of 88, all inside the prediction written first; every 2026 row bit-identical. Two readings the plan left open: the old entry names stay (coverage 2026) beside year-suffixed rows and keyed lists, so `verify:aca`'s table bind still holds; the solver anchor carries one limit per priced window year (`acaCliffMagiByPricedYear`). Case (iii)'s "just under" amount moved 10,000 → 9,000 (its own premise guard: 10,000 landed over 2027's lower limit), re-derived by hand per frame. The crown re-read: winners hold on `health`, `healthnc` and `healthgap` (`healthgap`'s limit anchors $724 lower; `health`'s tied second and third swap); the register entry is closed with the readings.

### U5. The forecast cushion: measure, council, build

- **Goal.** No fill the tool aims at sits on a Medicare surcharge line, the one line still a forecast when the household acts, unless the page says so (R10), and the register entry closes.
- **Requirements.** R10; KTD7.
- **Dependencies.** U3 (the version numbers follow the order units land).
- **Files.** `src/engine/magiLandscape.ts` (`lineAim`), `src/engine/constants/` (the cushion's sourced, dated entry), `src/engine/pricingVersion.ts` (a new row), `src/engine/solver/solverCodeVersion.ts`, `src/ui/copy.ts` (`slots.taxStratIrmaaLineNote`), `src/ui/money.ts` (`formatActionableDollar`'s docblock), `docs/insights/171-…` (its "Also Applies To"), `docs/backlog.md`; tests: `src/engine/__tests__/magiLandscape.test.ts`, `src/engine/__tests__/pricingVersion.test.ts`, `src/engine/__tests__/pricingWitness.test.ts`, `src/engine/solver/__tests__/solverCodeVersion.test.ts`, `src/engine/solver/__tests__/candidates.test.ts`.
- **Approach.**
  1. Measure, by the register entry's step (1): re-run `surplus` and one more seed whose crown rides a Medicare rail with `cpiNearTermAvg` at 2.5% and 2.0%. Count the years that cross, the cost against the steady run's, and whether the crown moves under a cushion. Put the table in the register entry before the council sits.
  2. Convene `/council` on the shape, with every option the register lists still open: a cushion (a fixed dollar figure, a share of the line, or the line on a slower price path) or the exact line kept and said wherever the line is named. Put in front of it that the exact-line option leaves every run, the ranking and the Winner card crediting a year filled to a Medicare line as surcharge-free in every future (all futures share one price path), so the words would disclose a miss the numbers never price. The marketplace limit and the bracket tops are not on the table (KTD7: published before the year's conversion).
  3. Build the ruling red-first through `lineAim`:
     - **A cushion:** append the pricing-ledger row (families `tax` and `medicare`), bump `SOLVER_CODE_VERSION` to the next number, re-pin `pricingWitness.test.ts` at the new `atVersion`, and re-read every crown, routing a flip by insight 199. Two existing statements break by design and are rewritten, not deleted: `candidates.test.ts`'s "just-under, not merely under" check (its anchor + $2 must cross the line) asserts the aim on a Medicare anchor instead, and `formatActionableDollar`'s docblock ("one dollar more crosses the rail") says the aim.
     - **The exact line kept, with words:** no engine change, so no ledger row, no bump and no crown re-read; the words land where the ruling names them.
  4. Retire or reword the Details stopgap (`taxStratIrmaaLineNote`) by the ruling. Amend insight 171's "Also Applies To" with what this plan found: a bracket top or a marketplace limit is published before the year's conversion, so the engine's projection of a later year's is drift re-sized once the figure is in its tables, while a published figure the engine has not loaded (the 2027 limit, U12) is a vintage gap to load, never a cushion. Close the register entry.
- **Execution note.** The council sits before any Medicare line reaches the tray (U7's Medicare lines depend on this unit; its bracket tops and marketplace limit do not).
- **Test scenarios.**
  - Under a cushion: `lineAim` sits the ruled cushion under a Medicare line's last safe dollar, and `lastSafeMagi` is unchanged.
  - Under a cushion: a committed income between the aim and the line gives $0 from the solver's anchor and the line search, and the forced RMD (no added income) from the bracket-fill rail (KTD7's last sentence), never a negative or a throw.
  - The step card's first dollar over the line is still `lastSafeMagi + 1`.
  - The new pricing row's pairing with `SOLVER_CODE_VERSION` holds.
- **Verification.** The measurement's table in the register entry before the council sits; under a cushion, `pnpm engine:identity`'s MOVED list read against the measured prediction and every crown re-read and recorded.
- **As ruled (b9-12, council `wf_db3f07a5-428`, 7/10, executed).** No cushion: the **published-line aim**. For income year Y the aim is the last safe dollar of bill Y + 1's line, the line CMS publishes the November of Y, before Y's conversion (KTD7's own test, applied to every Medicare rail): the same builder one bill year earlier, deflated by year Y's level, no new constant, branded so no bill or predicate reader takes it. The exact line with words was vetoed. The unit becomes four commits: (1) CMS's 2027 table read at the primary; (2) the register's *The Medicare surcharge lines are compounded from the rounded 2026 line…* (the lines in the statute's form), solver 20 → 21; (3) the aim twinned on the measurement's harness, its table in the register; (4) the aim, solver 21 → 22, every crown re-read, with `railAcrossWindow`'s `firstHolds`, window emission and `:502` self-check reading the aim. The measurement, the ruling's detail and its dissent live on the register entry and the council log's 2026-12-04 row; step 4's first test scenario above reads "the aim sits one bill year's line under" in place of "the ruled cushion".
- **Step (2) as built (b9-13, 2026-12-04; ledger v17 `medicare`, solver 21).** Every Medicare line after bill 2026 is the statute's own: `healthOverlay.irmaaStatuteSingleLine` indexes the tier's statutory amount (`statuteSingleAmount`) by the realized CPI-U windows (`constants/health.ts`'s `cpiUAugustWindows`, BLS; the window ending August 2026 has eleven months, October 2025 never published), the factor carried to four places, rounded after; it reproduces all 32 lines CMS printed for 2020–2027, and it is the builder step (4)'s aim reads one bill year earlier. 43 bill-year cells moved by $1,000, exactly as predicted; `surplus` and `surpluswidest` keep winner, runner-up and grade. The full record is the register entry, closed.
- **Step (3) as measured (b9-14, 2026-12-04; the register entry's step (3) bullet has the tables).** The aim gives up $6,218–$8,000 of a couple's room a year (2026's aim is CMS's printed $224,000). Both crowns hold, with the same strategy, runner-up, grade and survival (`surplus`'s winner is the same window anchor, $7,026 lower: `178695`). It costs about $10,000–$11,000 of mean after-tax bequest on the Trustees' path and gains about $36,000–$44,000 at 2.5 % or 2.0 %, so the council's flip test is not met. In the plan as decided it still crosses at 0 %, by the 2027 line's rounding. Step (4) builds it as ruled.
- **The aim's frame for an aged plant (b9-14, written before step (4)).** `irmaaStatuteSingleLine` prices any bill year from 2019, but the line builder holds the pinned 2026 lines for every bill year up to the schedule's own (`compareIrmaaSchedule`), and an aged plant's MAGI years before 2026 read the clamped price level 1. The aim is that builder one bill year earlier, so it keeps the same rule: for income year Y, a bill Y + 1 at or before 2026 takes the pinned 2026 line over the clamped level, never the statute's own 2025 line (a nominal 2025 figure in a frame where every year up to 2026 is 2026 dollars: insight 139's mixed frame). So an aged plant's income year whose bill Y + 2 is also at or before 2026 aims at its line (no room given up), and the year whose bill Y + 2 is 2027 aims at the pinned 2026 line under the published 2027 one. Step (3)'s twin mints the aim by exactly this rule.
- **Step (4) as built (b9-14 built it, b9-15 traced its red and landed it, 2026-12-04; ledger v18, solver 22).** The aim as ruled: `ComparedIrmaaSchedule.publishedLines` (bill Y + 1's lines over year Y's level, the same nominal builder one bill year earlier), read by `magiLandscape.medicareTierAim` alone; `railAcrossWindow`'s first-year hold, window point and self-check on the aim, its open set and `firstCrossingMagiYear` on the line. **The red it hit, traced:** `fillToLine.pbt`'s Medicare arm failed about once in 800 draws, its answer turning yes, no, yes, no. The window between the aim and the line, under a dollar wide at the exact-line aim, became a year's line growth wide, and there the bracket-fill rail's explicit $0 (U1's KTD7 sentence) refused the RMD's own cash as the draw: the year sold its taxable account (an 80% gain) instead, its Medicare income jumped about $60,000 past medicare-4's aim, and fell back once the conversion carried the income over line 3. The rail now stops at the RMD there, no added income (KTD7's last sentence and its U5 test scenario amended); the case is the property's first example, and both properties ran 15,000 cases a kind clean. The marketplace-limit rail has the same $0 when the RMD alone is over the limit, older than the aim and rare: filed Tier 1, *The bracket-fill order's marketplace-limit rail gives a $0 draw ceiling…*. **Readings.** `engine:identity`: IDENTICAL 88 of 88 keys vs `66da60f` (no dev seed's recorded run reaches a Medicare rail). The crowns at full precision, goal leave-more: with the old $0 planted back the build reproduces the step (3) twin's solves field for field, so the build is the twin's aim; with the fix both crowns keep winner, runner-up, grade, survival and the ranked head, and every bracket-fill plan leaves a little more (`surplus` `178695` $5,071,202 → $5,074,778, its runner-up `148300` $5,062,998 → $5,066,697, first member margin $8,684 ± 200 → $8,397 ± 194; `surpluswidest` `148300` $4,470,504 → $4,475,896, runner-up `90400` $4,349,609 → $4,356,594, $121,766 ± 1,419 → $120,248 ± 1,414; no-action baselines unchanged). **Still owed (done 2026-12-06: the note reworded, insight 171 extended, the register entry closed):** Details' stopgap (`slots.taxStratIrmaaLineNote`) warned that a year right at its line could draw the surcharge if prices rise slowly; under the aim a filled year sits under the line, safe unless prices fall, so the note overstates the risk (gloomy, never rosy) until its words are rewritten; then insight 171 amended and the register entry closed.

### U6. The row's bracket income

- **Goal.** Each year's ledger row carries the income the bracket tops read, the one figure the search used (R11), and Details' Medicare column reads the one line helper.
- **Requirements.** R11; KTD5, KTD6.
- **Dependencies.** U2.
- **Files.** `src/shared/model.ts` (`LedgerLoopRow`), `src/engine/taxOverlay.ts` (`recordLedgerRow`), `src/ui/screens/tax/taxRunsView.ts` (Details' Medicare column onto `lineValueFor`); tests: `src/engine/__tests__/taxOverlay.test.ts`, `src/ui/screens/tax/__tests__/taxRunsView.test.ts`.
- **Approach.** Record the bracket income in every tax-on row from the same settled components the search reads, with pay and I as ordinary in a clamped working year (KTD5). It is observe-only, so the identity proof strips that one key in `scripts/engine-sweep/record.ts`'s digest as a local edit, and the edit is reverted after the proof (the identity tool's landmine).
- **Test scenarios.**
  - On U2's hand household, each row's bracket income equals the fixture's ordinary taxable income.
  - A clamped working year's row counts the pay and I.
  - Details' Medicare line column is unchanged on `surplus` after the move.
- **Verification.** `pnpm engine:identity` IDENTICAL with the new key stripped.

### U7. The tray's line, the words, and Health Care's tile

- **Goal.** A household can choose, try, keep and apply a line on the Action Items tray, every page names it truthfully, and Health Care prices it (R1, R3, R8, R9).
- **Requirements.** R1, R3, R8, R9, R10; KTD11, KTD12, KTD13.
- **Dependencies.** U4; U12 before the picker offers the marketplace limit; U5 before it offers a Medicare line (under a park those wait, the Goal Capsule's Who finishes).
- **Files.** `src/ui/screens/retirement/trayView.ts`, `src/ui/screens/retirement/ActionItemsTray.tsx` (`RothRows`), `src/intake/rothPlan.ts`, `src/intake/whatIf.ts` (the new refusal), `src/intake/intakeMap.ts` (the offered-lines predicate beside `acaPricedForRun`), `src/ui/healthSheetChrome.ts` (the marketplace-line arm), `src/ui/copy.ts`, `src/ui/devSeeds.ts` (the line-mode seed); tests: `src/ui/screens/retirement/__tests__/trayView.test.ts`, `src/intake/__tests__/whatIf.test.ts`, `src/ui/__tests__/healthSheetSeedGate.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts` (the tray's seam arm at 1088 px).
- **Approach.**
  1. The Roth row's select gains "Fill up to a line" and a line picker offering the lines KTD12 names (every line the committed run has from the plan's first year on, plus the row's own line). `rothCommit`, `RothFields`, `ROTH_NEEDS`, `rothFieldsFor`, the re-seed and Back mappings all learn the third mode. Size the picker `w-full` with a max width and measure it at 1088 px.
  2. Words name the line by its effect, never "cliff": "the marketplace discount's income limit", "the first Medicare surcharge line (above it, about $X a month each)", "the top of the 22% bracket". The echo names the years the plan converts, from the committed run's rows. Add the yield-estimate line to the tray's Roth notes where a taxable account runs on the estimate. Carry whatever words U5's ruling puts on a forecast line.
  3. `applyBundle` refuses a bundle whose own run has no year where its line applies (KTD12).
  4. Health Care's tile gets the marketplace-line arm (KTD13).
  5. Add the line-mode dev seed (Deferred to Implementation) and its seed-gate arm.
- **Test scenarios.**
  - The picker offers the marketplace limit only where the committed run prices a marketplace year under rules with a limit, and Medicare lines only where some year from the plan's first year on is billed.
  - A plan whose own line the run no longer has keeps that line in the picker with the row's wait words; a window moved off every year the picked line applies keeps the pick and shows the wait words.
  - Covers AE2. The echo names 2026 to 2028 for a six-year marketplace-limit plan whose spouse turns 65 in 2029.
  - A bundle that turns on the enhanced subsidy rules beside a marketplace-limit plan is refused with the row's wait words.
  - Switching amount → line → amount keeps the window fields and replaces the kind. "Back to the plan" restores the plan's own kind.
  - Covers AE6. On the line-mode seed filling to the marketplace limit, the tile prints no per-dollar figure and prices one more dollar as the year's whole discount.
  - A 12%-top plan whose conversions cross the marketplace limit keeps the block, priced over every marketplace year it converts.
  - Each new copy key has its `copyGuard` sample.
- **Verification.** The tray's `verify:fit` arms that read the changed slots, on Windows, alone, with `-g`; the line-mode seed opens and its tray applies a line.
- **As built (2026-12-06, uncommitted at writing; built in a Linux cloud session, so its fit readings are Linux's).**
  - **The tray.** The Roth row's select gains "Fill up to a line"; a line picker row (`w-full max-w-72`) offers the lines KTD12 names, each worded by its effect (`rothLinePlan.conversionLineChoice`): a bracket top or the marketplace limit by name, a Medicare line with the monthly surcharge each person pays above it on the first bill a fill can reach, in today's dollars (the step card's bill-year frame, `irmaaBillScalesFor`), and the name alone where no such year exists. `RothFields.line`, `rothCommit`'s line arm, `ROTH_NEEDS.line`, `rothFieldsFor`, the re-seed and Back all carry the kind; the window checks are one predicate pair for both kinds (`rothPlan.rothPlanWindowMissingField`). The Roth row's notes add, for a line plan in either column, the estimated accounts' yield lines (`yieldEstimateFlags`, no link) and, for a Medicare line, the published-line words (`copy.trayRothMedicareLineNote`, Details' note's truth).
  - **KTD12.** `applyBundle` refuses `roth-line-absent` after every lever, on the copy's built params at the stop lever's offset, else the plan's run offset; the Roth row announces it in its own alert slot (`TrayRowView.refusal`, never a held choice), and the footer says it only while the row is hidden. A plan whose own line its run lacks keeps the line in the picker and says it converts nothing (`rothPlanEchoLine`'s empty arm).
  - **KTD13.** On a plan filling to the marketplace limit the conversion tile prints no per-dollar figure, names the years from the committed rows (`lineFillYears`) and prices one more dollar as the year's whole discount, only in years the middle future sits at that year's limit (within its last dollar), never a year a marketplace member turns 65; it asks no second run. With the rows not in hand it speaks the figure-free price only where the plan's run has the limit in some year.
  - **The seed.** `?seed=healthline`: `health` filling to the marketplace limit from 2026 for eight years (Sam turns 65 in 2032), line years 2026 to 2031; the tile prices 2026 to 2029 and 2031, about $700 to $9,700.
  - **Departures.** (1) The offered-lines predicate lives in `src/intake/conversionLines.ts`, not `intakeMap.ts` (no cited line moves and the identity-proven file is untouched), and it re-types the engine's per-year existence tests on the built params with nobody dying (a death only removes a member, so it never misses a year a future has) rather than exporting the engine's year-loop decision, which would be an engine change. (2) KTD12's exemption above. (3) KTD13's discount: `HealthReadoutYear` has no median-discount field, so a year's discount is its full premium (the built `enrolledPremium`, the same in every future) less the readout's median net premium, which is the middle future's discount exactly. (4) The tray and Apply read the plan's run offset on the date route, not the crowned lifestyle offset (a floor-crowned band has none).
  - **Review round 1's fixes (an adversary and a plan-fidelity reader).** The tile priced every recorded line year, also years whose fill stopped short far under the limit (fixed: the at-the-limit test); the Medicare labels priced the surcharge at 2026's schedule, before any bill a conversion can reach (fixed: the first reachable bill's price); a member's 65th year read a low discount (left out); the date route's floor-crowned band left the tray with no lines (fixed: `whatIfRun.planRunOffset` for the tray, the reading and Apply); an aged plan was offered a line whose only years had passed (fixed: the plan clock's first open year); the figure-free price spoke under rules with no limit (fixed); the row's refusal lost its announcement (fixed); the Medicare note's condition restored ("if prices barely rise").
  - **Readings.** Tests: `trayView.test.ts` (the U7 describe), `ActionItemsTray.test.tsx` (the switch and Back, Apply end to end, the announced refusal), `whatIf.test.ts` (KTD12), `rothPlan.test.ts`, `healthSheetSeedGate.test.ts` (AE6 against the form and the ledger, the small-IRA and no-limit arms, the 12%-top block), the census pins the new seed moves. Fit: the new seam arm `-g "line picker"` (1088 x 731 at 2 dpr, `healthline`, then the fourth Medicare line) and the RC4b seam arms green on Linux's Chromium; Windows readings owed. Filed for the register: a pending line plan's partial window is not named before Apply; the refusal words do not name the lever that took the line away.

### U8. Calibration

- **Goal.** Tax → Tax Strategies → Calibration shows each year's income against the lines, with and without the plan's conversions, on both routes, with each year's rooms in words (R11, R12, R13).
- **Requirements.** R8, R11, R12, R13; KTD9, KTD10, KTD11.
- **Dependencies.** U4, U6; U12 before the marketplace chart; U5 for the Medicare chart's words (under a park it carries Details' stopgap words).
- **Files.** `src/ui/screens/tax/TaxStrategies.tsx` (the tab after Summary; the working route's tabs), `src/ui/screens/tax/Calibration.tsx` (new), `src/ui/screens/tax/calibrationView.ts` (new composer), `src/viz/charts/stackedAreasOptions.ts` (N-label end seating), `src/viz/charts/calibrationOptions.ts` (new), `src/viz/charts/chartTheme.css`, `src/viz/palette.ts`, `src/ui/money.ts` (the ceiling sibling), `src/ui/shell/Shell.tsx` (`taxPanels`, the `'tax-calibration'` slot), `src/ui/copy.ts`; tests: `src/ui/screens/tax/__tests__/calibrationView.test.ts` (new), `src/viz/__tests__/colorblind.test.tsx`, `src/ui/__tests__/money.test.ts`, `e2e/rc-screens.spec.ts` (the tab pins; a Calibration arm at REAL and PHONE), `e2e/csp.spec.ts` (the shell arm visits Calibration).
- **Approach.**
  1. The tab reads the plan as it stands plus one without-conversions slot (KTD9). The slot is keyed through `whatIfBundleKey` with `balancesAsOf`, and runs only while the tab is open and the plan holds a Roth plan. With no Roth plan, one area alone.
  2. The three charts behind a switcher, the lines as labelled series, and the chosen-year readout (KTD10). The readout's sentence for a line year floors, and income over a line rounds up (KTD11).
  3. Colour: re-measure the "apart" verdict on green beside teal, or give the 12% line another hue. Add each new pairing's row to `colorblind.test.tsx` before it ships. Every line also carries its end label (R13), with or without a dash.
  4. Carry the yield-estimate flags and U5's forecast words. Say so when the tray holds an unapplied Roth change. No dollar key metric (Scope Boundaries).
  5. The frame: Calibration is a tab of a scrolling page, as Maps is. The first frame at REAL (1440×731) holds the title, the folder tabs, the chart switcher, the chart with every end label, the scrubber and the chosen year's readout; the unapplied-change note, the yield-estimate lines and the caveat follow in that order, below it.
  6. Load `back-nine-design`, `dataviz`, `emil-design-eng` and `web-design-guidelines` before the first edit.
- **Test scenarios.**
  - On `health`, the composer's bracket chart carries both areas and the lines that bound the income plus the next one above, each with its end label.
  - Covers AE7. A chosen line year's sentence floors $43,612 to about $43,000, and an overage of $612 prints about $700.
  - The room under a line equals the line minus the plan's own income for that line in that year, on a fixture whose income varies by year; a without-run room is never printed.
  - On `healthss` (Social Security's 85% band), the room's words name it as a gap in that line's income and offer no amount to add.
  - The Medicare readout names the year its bill lands.
  - Under the enhanced subsidy rules the marketplace chart is absent, not empty, and so is the Medicare chart on a run that bills no year.
  - The Medicare chart's last year is two years before the horizon's last year, and every line's end label sits right of the plot.
  - Per U5's ruling: a year filled to a cushioned Medicare line shows no room under it; under an exact-line ruling, the readout carries the ruled words.
  - On `dip`, the working route shows Strategies and Calibration, and Calibration reads the crowned stop year's rows.
  - The ceiling sibling rounds $43,600.01 up and never prints below the true overage.
- **Verification.** The new `rc-screens` arm green at REAL and PHONE (required words, marks, words apart, drawn against printed, one caveat, no sideways scroll, and at REAL the first frame step 5 names); `pnpm verify:csp`'s shell arm visits Calibration with no violation; `pnpm typecheck`.
- **As built (2026-12-07, b9-cloud-17; built in a Linux cloud session, so its fit readings are Linux's).**
  - **The page.** Calibration is the tab after Summary on both routes (the working route: Strategies and Calibration). The plan's rows are the table's steady-future rows (`planRows`); the without run is one slot (`useSlotRun`, bundle `{ roth: none }`, tag `tax-calibration`), asked only while the tab shows and the committed plan holds a Roth plan. The composer `calibrationView.ts`, the chart `calibrationOptions.ts` (`CalibrationAreas` in `YearAreas.tsx`), the panel `Calibration.tsx` with Maps' year scrubber (`YearScrubber`, exported; its years from `mapsView.scrubberYearsOf`, now the one home). `seatEndLabels` seats any number of labels (`stackSeats`; a pair's seats are unchanged).
  - **Departures.** (1) The lines are chosen in each year's own frame: in every year of either run, the line under its income and the line at or over it, plus the plan's own line (insight 139: the first cut took one range across all years and drew all five Medicare lines, up to about $775,000, over incomes under $260,000). The readout names the chosen year's own two. (2) The year's income prints to the dollar, rounded up (`~$84,600`), not on the ceiling sibling's $1,000 ladder: beside lines printed to the dollar, the ladder printed "about $85,000" beside "At the income limit ($84,600)" on `healthline`. Overages ride the ceiling sibling `formatCeilingDollar` (AE7), gaps `formatActionableDollar`, every comparison at the cent, so a fill within float dust of its line reads "At". (3) Colour: the 12% top in deep indigo, where RightCapital's is teal (teal merges with the plan's green area under protanopia, 0.011; deep indigo clears it, 0.281); the 22% top and Medicare line 1 in sand-ink (a new token, `--color-sand-ink`), the 35% top stone-600 dashed; every pairing a row of RC_PAIRS. (4) A Medicare gap counts from the aim, worded "a year’s rise below" the line, never "where a fill stops" (an amount plan fills nothing); U5's words (`trayRothMedicareLineNote`) sit under the Medicare chart. (5) The steady market only, named in the chart's title (no market select). (6) A short chart ticks every year or two.
  - **Readings.** `calibrationView.test.ts` (10 cases on `health`, `healthss`, `healthline` and two line plans on `health`), `money.test.ts` (the ceiling sibling), the N-label seating cases (`groupedBarsOptions.test.ts`), `colorblind.test.tsx` (the new rows; both inks held to their tokens), the Shell tab pin at five. `rc-screens`' "U8 · Calibration" arms (REAL `health` and `healthline`, PHONE `health` and `dip`) green on Linux's Chromium; the right-of-the-plot check planted red once (an end label seated left of its point read −58 px). `verify:csp`: the shell arm visits Calibration, every Chromium arm green (the three WebKit arms need a WebKit binary this container lacks; CI runs them). Windows readings owed. Left for U10: the flat-range sentence (the plan readers' minor list's last bullet): the readout prints the row's conversion, an arbitrary point of a range of identical money under `bracket-fill`.

### U9. The Caddie pre-walk

- **Goal.** The new surfaces are read cold before the review: the tray's line mode, Settings' echo, the Winner card naming a line baseline, Health Care's marketplace-line arm, and Calibration on both routes.
- **Requirements.** R3, R8, R9, R11, R12.
- **Dependencies.** U7, U8.
- **Files.** `e2e/caddie-walk.spec.ts` (Calibration and tray-line targets), `docs/caddie/cold-read-log.md`.
- **Approach.** The `caddie` skill, with the states a click reveals named in the bundle (insight 196). A chaired card ships (the batched-oracle law); its fixes land before U10.
- **Test expectation.** None: a capture and its card, not code.
- **Verification.** The card is filed and every HOLD is fixed or filed.
- **As built (2026-12-07, b9-cloud-18).** The harness gains `calibration:<key>` (each chart the switcher offers, then the Medicare chart three years on) and `healthline`'s SEED_EXTRAS row (Health Care waited past its figure-free card to the priced one, Settings' Methodology, the tray's line row, its picker open, the first Medicare line picked, Calibration with that pick unapplied, KTD12's refusal); `SOLVE_GOAL` reads `healthline` at "Leave more behind"; `CADDIE_SOLVE_MS` widens the solve lockup on a slow box. Walk 1 (`temp/caddie/u9-walk1`) read by seven fresh seats and two on the Winner card; the card (`docs/caddie/cold-read-log.md`, 2026-12-07) is **HARD-FLAG — HELD FOR THE ORACLE** on two Tier 0 candidates (Calibration never says the plan's own conversion takes a year past the marketplace limit; the marketplace fill knows the year's income to the dollar) and one Tier 1 (Health Care quotes 2026's limit for every year). Fixed in its commit: the Medicare readout's three slots (the gap beside its figure, the line last) and the kit's legend-hover fade of printed values (`chartTheme.css`, probed in real Chromium). Filed: a Tier 2 leftovers entry and appends to the two U7 entries and the Winner card's leftovers. Measured, not argued: the picker's Medicare prices hold (the Trustees' V.E4 shape from 2030). Owed: KTD14's timing against `health` on a quiet box (the REAL solve committed in 9.5 m on 4 cores, where `health`'s own did not commit in 300 s; the phone solve ran on a contended box). Read 2026-12-07 (b9-cloud-23): the Definition of Done's "As read" item 5.

### U10. The docs and the register

- **Goal.** Every doc that names the gap says what was built, and every leftover has a home.
- **Requirements.** All, as records.
- **Dependencies.** U9.
- **Files.** `docs/architecture.md` (§5's OFF table: a line entry; the settled frame beside the committed frame's law; §12's Calibration chart), `docs/product.md` (the workbench R31 and R12 status), `docs/roadmap.md` (U19 and U22 rows), `docs/plans/rightcapital-map.md` (gap 6 built), `docs/plans/6-rightcapital-ui-plan.md` (gap 6's row), `docs/plans/5-workbench-plan.md` (U19 and U22 banners), `docs/research/rightcapital-ui-reference.md` (§2.17's "waits" lines), `docs/landmines.md`, `docs/backlog.md`, `README.md` (the test count).
- **Approach.** File the Deferred to Follow-Up Work items (the poverty-guideline entry is filed with this plan's own commit), the income side of a cliff among them. Add Calibration's "Key tax components" and "Capital gains bracket" charts to gap 10's row in `docs/plans/6-rightcapital-ui-plan.md` and `docs/plans/rightcapital-map.md`. Record the over-reads KTD1 accepts (the reach walk, the money picture). `pnpm doc:reanchor`, then `pnpm verify:doc-stats`.
- **Test expectation.** None: documentation.
- **Verification.** `pnpm verify:doc-stats` passes.

### U11. The whole-file review and /distill

- **Goal.** Every file the gap touched is reviewed whole with an adversary, every finding is verified against source, the real ones are fixed, and the lessons are distilled.
- **Requirements.** All.
- **Dependencies.** U10.
- **Files.** The gap's changed files; `docs/insights/`.
- **Approach.** The `ultramode-code-review` skill over every changed file, then `/distill`.
- **Test expectation.** Each fix carries its own test, failing first.
- **Verification.** Fixes landed; lessons distilled; CI's four jobs green on the last code commit.

---

## Verification Contract

| When | Check |
|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, and the unit's test files (`pnpm vitest run <files>`) |
| A commit touching `src/engine` or `src/intake/intakeMap.ts` (U1 to U6, U12, U7's predicate) | `pnpm engine:identity` against its parent, alone on a quiet tree, its first line in the commit message, its MOVED list read against the unit's prediction |
| U1 and U3 | the solver's identity recipe: the `bitDigest` of `solveWithMint`'s payload on F1 to F4 and F6 through `identityRequest`, in a frozen `git archive` copy and in the tree (`docs/landmines.md`, Probes), with `solverCodeVersion` deleted from the payload before its digest, so U3's bump does not read as a move |
| U2 and U3 | KTD14's readings (U2: trials per line year and the run times beside `health`'s; U3: one full solve), each in its commit message; the next CI run's line-mode arms inside their files' caps |
| U12, and U5 under a cushion | the measurement before the change; every crown re-read after it |
| U4 | the codec suite, the schema pins, then the version floor in its own commit |
| U5 | the measurement's table in the register before the council |
| A copy slot added or changed (U3, U5, U7, U8) | its `copyGuard` sample; the `verify:fit` arms that read it, on Windows, alone, with `-g` |
| U8 | the new `rc-screens` arm; `pnpm verify:csp` |
| Any commit that adds tests or moves a cited line | the README and roadmap test counts, `pnpm doc:reanchor`, then `pnpm verify:doc-stats` |
| After each push | CI's four jobs, read by the full sha |

---

## Definition of Done

- Each unit was opened with `/brief <its topic>`.
- AE1 to AE7 each hold in a named test, and the line fixture is worked from the forms with income that changes by year.
- The predicate property passes for every offered line on every policy, and the 100%-of-poverty floor is named where the metric property starts.
- Every engine commit's identity line is in its message with no unexplained moved key, and U1 and U3 carry the solver's.
- KTD14's readings are recorded (U2's trials and times, U3's solve), every line-mode test arm runs inside its file's CI cap, and every line-mode surface settles inside the Caddie walk's lockup limit.
- U12 landed (here or by the ACA re-verify pass), its crowns re-read, and its register entry is closed.
- U5's council ruled, its build landed (and, under a cushion, every crown was re-read), the register entry is closed and insight 171 is amended.
- Calibration's arm is green at REAL and PHONE, and the CSP shell arm visits it.
- U9's card is filed and the whole-file review ran with an adversary.
- Every new or changed string is quoted in its commit message and in the close's "For Briggsy" line.
- Every Deferred to Follow-Up Work item has its register entry, and gap 10's row names Calibration's two tax charts.
- The close's "For Briggsy" line lists the departures the Goal Capsule names, each with its recommended default.
- No code from an abandoned approach is left in the diff.

**As read (2026-12-07, b9-cloud-23), item by item, each against its evidence:**

1. *Each unit opened with `/brief`:* **not provable after the fact.** Every handoff from b9-10 on instructed it, but no commit or close records a unit's `/brief` call, and session transcripts are not in the repository. Filed as a lesson (`TODO.md`'s distill list): a process step a Definition of Done names has to leave a record, or the close cannot read it.
2. *AE1 to AE7 in named tests; the fixture from the forms:* **met.** AE1 and AE3 `fillToLine.test.ts`; AE2 `fillToLine.test.ts`, `trayView.test.ts`, `settingsView.test.ts`, `recommendationView.test.ts`, `rothLinePlan.test.ts`; AE4 `scenarioCodec.test.ts`; AE5's strip half `lineBaseline.test.ts`, its Apply half added at this read (`railChrome.test.ts`: a recommendation whose winner is an amount, applied over `healthline`'s line plan, leaves that amount plan whole and nothing else moved); AE6 `healthSheetSeedGate.test.ts`; AE7 `calibrationView.test.ts`. The hand fixture's header (`fillToLine.test.ts`) works Form 1040, Schedule 1-A and Pub 915 with Social Security claimed in 2028 and the senior deduction ending after it.
3. *The predicate property; the poverty floor named:* **met.** `fillToLine.pbt.test.ts` runs every offered line per year kind on `DRAWDOWN_POLICIES` (the four searched and `custom`), and names the 100%-of-poverty floor in its header and its second property's title.
4. *Identity lines:* **met.** Every commit in the gap's range that touches `src/engine` or `intakeMap` carries its line; the three moves (U12 MOVED 25, U5 step 2 MOVED 75, `adcf31e` MOVED 1 at 1.455e-11) are each explained in the message; U1 and U3 carry the solver's `bitDigest` line.
5. *KTD14:* U2's trials and times and U3's solve are in `90f30b1` and `340701e`, and the line-mode arms run inside their files' caps (CI green). **The lockup half, read 2026-12-07 (b9-cloud-23): met.** `e2e/held/solve-timing.spec.ts` on the production build, "Leave more behind", one solve at a time on this 4-core cloud box (its `google-chrome` is a wrapper over Playwright's Chromium, the same binary for both seeds), two passes in opposite orders: `health` 776.3 s then `healthline` 893.4 s (low-priority checks ran beside the second), then on a quiet box `healthline` 857.8 s then `health` 844.6 s. The quiet pair differs by 1.6 %, the means by 8 %, while `health` alone moved 9 % between its own two runs: the line mode adds nothing above the box's run-to-run spread, as U3's node reading found (925 s and 1,127 s against 996 s and 970 s). Unlock to the settled verdict: `healthline` 9.0 s and 7.4 s against `health`'s 2.4 s and 2.1 s (U2's spend-solve ratio), inside the walk's 150 s page limit. So a line-mode solve settles wherever `health`'s does; the walk's 300 s solve limit is a laptop tripwire short of a single-thread solve, which neither seed meets on 4 cores, and its reading on the laptop stays the laptop's.
6. *U12:* **met** (`e3bfdcf7`; the crown re-read and the closed entry, register 2026-12-04).
7. *U5:* **met** (council `wf_db3f07a5-428`; `6d0de62`, `0c6d588`; the crowns re-read at step 3 and after step 4; the entry closed 2026-12-06 with `4babfd7`; insight 171 extended twice).
8. *Calibration's arms; the CSP visit:* **met** (`e2e/rc-screens.spec.ts`'s REAL and PHONE describes, `e2e/csp.spec.ts`'s shell arm; green on CI, Linux's Chromium; Windows readings still owed, as for every cloud-built arm).
9. *U9's card; the review with an adversary:* **met.** The card is in `docs/caddie/cold-read-log.md` (2026-12-07); its first Tier 0 hold is fixed, its second ruled by council `wf_02dc59f7-de3` (words shipped, the entry open), its Tier 1 open (*Health Care quotes one year's line…*). U11 ran three rounds: three area workflows of 19 lenses with every finding verified, a pin-proof seat that planted a revert of each round-1 fix, and the two-seat harm round.
10. *Every string quoted in its commit and the close's "For Briggsy":* **met at this read.** All are quoted in their commits; U3's (`340701e`), Details' Medicare note (`4babfd7`) and U7's (`758849d`) had no "For Briggsy" line until this close wrote one.
11. *Deferred items in the register; gap 10's row:* **met** (U10, `e67d86a`: three Tier 3 entries, the Tier 0 marketplace-fill entry's reach, the brackets entry standing; gap 10's rows in `docs/plans/6-rightcapital-ui-plan.md` and `docs/plans/rightcapital-map.md` name both charts; the flat-range readout is the register's (i) bullet beside the line-baseline entry).
12. *The departures put to Briggsy:* **met at this read.** No close had put them; this close's "For Briggsy" line does, each with its default.
13. *No abandoned code:* **met.** Each of the 123 exports the gap added has a caller (the single-file ones are used in their own file); no cushion or halving-rule code is left; the abandoned U5 step-4 draft and the two `wip/` branches never reached `main`.

---

## The plan readers' minor findings (2026-12-03)

Three blind readers (builder, rules, owner; `wf_59ed851b-65d`) read this plan cold; every fault was checked against the code. Their `blocks` and `misleads` faults are fixed in the text above. The minor ones are listed here, not folded into the units, each with where it lands:

- **U8's tests:** `src/ui/shell/__tests__/Shell.test.tsx` pins the retired route's Tax Strategies tabs to exactly four (its "four folder tabs" case); Calibration makes five, so that pin moves with the tab.
- **The hand fixture's oracle and the year of death** (rules, builder): fixed in R4, AE3, U1's and U2's tests and U2's execution note.
- **The property test's seam** (builder): fixed as U1 step 5, a probe hook on `settleYear`.
- **Settings' and the Winner card's years** (builder): fixed in KTD11 and U3; the shell hands them the committed rows.
- **Calibration's billed years** (builder): fixed in KTD10; the page reads row t + 2's Medicare bill.
- **The solver identity recipe across U3's bump** (rules): fixed in the Verification Contract; the digest drops `solverCodeVersion`.
- **U12's identity check by year** (builder): fixed in U12's Verification; the identity tool reports keys, never years.
- **R5's "exactly"** (rules): fixed; U12's and U5's reprices move amount plans by design.
- **KTD4 departing from the request's "split at every jump"** (rules): now said in KTD4, with the reason.
- **U7's and U8's dependency lines** (builder, owner): fixed to match the unit table and the order diagram.
- **The park clause** (builder, rules, owner): fixed in Who finishes; the parked question reaches Briggsy with the council's lead.
- **The marketplace predicate under a cushion** (rules): moot; KTD7 now keeps the marketplace limit out of U5.
- **U5's income-spread question** (owner): moved out of U5 to its own register entry (Deferred to Follow-Up Work).
- **The departures and the 65th-year residual put to Briggsy** (owner): the close's "For Briggsy" line (Who finishes).
- **U8's readout on a flat range** (U2's build, b9-11): under `bracket-fill`, a line plan at the edge the policy's own rail fills to converts an arbitrary point of a range whose money is identical (KTD4's as-built note), so "converts about $X" can name a different X for the same year. Money and tax are right; only the split between conversion and pre-tax spending draw is arbitrary there. U8 decides whether its sentence says so or names the range's low end; a register entry if it is left. **Measured 2026-12-08 (b9-40), no change:** the search returns the range's top, and the money is identical only where Roth money pays the displaced spending (the register's *Calibration's and the tray line row's 2026-12-07 Caddie leftovers…*, its (i)).
