# A mix that shifts with age: build spec and handoff

**Status: parked mid-build on 2026-12-23, on branch `wt-mix`.** A local session started this lane and was parked when the
laptop ran out of memory. This file is the whole handoff: a successor needs nothing but this repo.
Code was read at main `d4fd6598c`. Line numbers are from that commit and will drift.

**This file is a working handoff, not a standing doc.** Before the branch lands, delete it or turn it into the feature's
record, and run `pnpm verify:doc-stats` (its citation arm reads line-numbered citations in live docs).

## 1. What the household gets

The household says its mix of stocks, bonds and cash moves to a new mix by a year. The plan runs each year on that
year's mix. A page shows the mix year by year. A plan with no path keeps today's answer to the byte.

This closes two register entries (`docs/backlog.md`): *The investment mix is frozen at today's blend for life…* (near
line 5241) and *Allocation Path — a mix that changes over time — has no engine construct* (near line 5790). Close both
in the landing commit.

**Not in this build: "Cash that acts like cash".** Cash is folded into bonds today (`stockWeightForBlend`,
`src/engine/reference/tickerBlend.ts:1603-1624`). Changing that would move plans already entered, and that question is
open with the product owner. Build the mix so cash can follow later (section 4, "Cash later").

## 2. The lane's five lines, as agreed with the session that hands out lanes

1. **He gets:** section 1.
2. **Files this lane owns:** `src/engine/decumulation.ts`; the stock weight at every reader (`simulate.ts`,
   `taxOverlay.ts`, `spendingRule.ts`, `src/intake/stress.ts`, `stressView.ts`, `tableRun.ts`); the weight block in
   `intakeMap.ts`; one optional field in `model.ts` and its codec step; the question's drawer; this lane's own keys in
   `copy.ts`. It adds one tab to the investment pages.
3. **Engine: yes, the yearly loop.** Presence-keyed, so every engine commit says `engine identity: predicts none`.
   **Saved shape: one step.** **Shared copy:** new keys, plus the sentences in section 7.
4. **Size:** medium to large, about six units. If it reaches twelve, stop and bring a cut.
5. **Owed:** a timing against the parent commit (section 9), and the saved-shape number rule (section 6).

**Forks already taken (accepted):**
- The what-if tray's existing mix lever keeps meaning "one mix for life". On a plan with a path, a what-if that uses
  the lever drops the path. **Condition: the tray says so in plain words.** A silent switch would read as calm but wrong.
- The path is keyed to calendar years, not to "when we stop work" (section 3).

**Neighbours (other lanes open the same day; check `git log main` for what landed):**
- Single-holding warnings and "one table of everything you own" add to `investmentView.ts`, `householdMix.ts`,
  `screens/investment/`. This lane adds a tab there: rebase carefully.
- A words lane has the investment pages' existing sentences, and another has the tray's. Tell them which row changes.
- The what-if tray lane adds levers in `whatIf.ts`, `whatIfRun.ts`, `trayView.ts`, `ActionItemsTray.tsx`.
- Long-term care, fresh balances and other lanes pass through `simulate.ts` and may each carry a saved-shape step.
- Shared files (`copy.ts`, `profileView.ts`, `copyGuard.test.ts`, `model.ts`, `intakeMap.ts`, the yearly loop): change
  only this lane's keys and blocks, never reorder or reformat.

## 3. Requirements

### What the household enters (one household-level card, never per account)
1. **The mix it moves to:** stocks, bonds and cash, three percentages that add up to 100 (the what-if mix lever's rule,
   `scenarioCodec.ts` near line 1212).
2. **The year the mix gets there:** a calendar year after this one.
3. **The year the shift starts:** optional; blank means now. A start one year before the end is a one-step change.

Why calendar years: the stop year is B9's answer for a household still working, not an entry. A calendar year needs no
"whose age" for two people. A stored offset would need a shift each January (`asOfYear`, `src/store/setupDraft.ts:74`,
lists its fields by hand; insight 167). The date search shares one set of inputs across every stop year it tests, and
a calendar path does not depend on the stop year. **"Reached when we stop work" is out of this build**: it needs
per-candidate code in `dateSearch.ts`.

### The rule (one pure helper on the intake side, built once per run)
- Sim year 0 is today's mix exactly (the blend of the accounts). It is never the target.
- `f(year) = clamp((year - start) / (end - start), 0, 1)`, where `start = max(the start entered or this year, this year)`.
- The year's mix = today's mix x (1 - f) + the target x f, for each of the three parts. At f = 1 return the target
  itself, do not compute it.
- **A path whose end year is this year or earlier is done:** no key reaches the engine, and the card says so.
- A plan with no resolved mix today (no accounts, an unresolved mix, a $0 total) writes no path key. Do not copy the
  `stockWeight ?? 0` fallback (register, near line 6515: *A plan whose accounts all hold $0 today is run all in bonds…*).
- Refuse a bad entry where it is entered, not in the engine (insight 203).

### Readers that must follow the path
- The steady growth factor (the spending rule's centre and the inherited-IRA steady walk).
- The brokerage yield estimate.
- Stress Test's "drop at retirement": its offer gate and its dollar line.
- The what-if mix lever (the fork above).
- The sentences in section 7.

### The page
Investment gets a tab that draws the mix by year: a 100% stacked area of the three parts, colour plus pattern
(`PART_LOOK`, `investmentView.ts:118`), with both ages on the year axis. It holds the card and its door. With no path it
shows today's mix held and the door to enter one. Load the `back-nine-design` and `dataviz` skills first.

### Said on the card, not built
B9 counts no tax on the sales that shift a mix. It counts none on a yearly rebalance today either. In a brokerage
account that leans rosy. Say it in one plain sentence on the card, and file one register entry (it can change the
answer of a household that enters a path).

## 4. How the engine works today, and the seam

**Two assets, two lognormal draws, real returns.** Arrays are built once per path before the loop, and blended in the loop.
- Draws: `buildDraws`, `src/engine/simulate.ts:132-159`: `stockZ[path][year]`, `bondZ[path][year]`, then lifespan
  uniforms. Pure in `(seed, paths, maxHorizon, peopleCount)`. Stateless Box-Muller: `src/engine/rng.ts:47-51`.
- Per path, `simulate.ts:2894-2912`: `realStock` and `realBond`, one entry per year. Moments and correlation are
  computed once per run (`2679-2682`).
- The blend: `stepYear`, `src/engine/decumulation.ts:74-100`. Order: withdraw, re-split the total at the weight, grow
  each leg, credit deposits. Next year reads only the total, except a stock-drop year (`droppedState`), which drops the
  stocks actually held, that is last year's weight after drift.
- The tax loop never re-blends: it scales every bucket by `step.growthOnlyTotal / afterWithdrawal`
  (`taxOverlay.ts`, near 4680). Buckets follow a by-year weight for free.
- Constants: `productionMarket`, `src/engine/reference/methodology.ts:59-80`.

**So a by-year weight is one indexed read per year. No new draw, and the draw schedule does not change.**

### Rules that must hold (`docs/architecture.md`)
- One shared `(stock, bond)` return pair per path-year drives the whole portfolio. **Per-bucket draws are forbidden.**
  The register adds: never a per-bucket or second return draw; the path is one household path, never one per account
  (the CLOSED entry *Each account's stock/bond mix is averaged into one household mix…* keeps the household blend).
- Presence, not value, owns byte-identity (§5). Follow `stockShocks`: absent means no new arithmetic; one OFF shape.
- One per-year update function (`stepYear`); history runs through it too. Change what is passed in, never its math.
- Add to the architecture doc: a by-year weight is post-draw arithmetic (near the draw-schedule list, lines 82-88), a
  row in §5's table, and §7.3's paragraph for the new saved version.

### The engine param
`SimulationParams.stockWeightByYear?: readonly number[]` in `src/shared/model.ts`, beside `stockWeight` (line 2118) and
documented like `stockShocks` (line 2154). One weight per sim year, length exactly `maxHorizonYears`.
`stockWeight` stays required and must equal entry 0, so the opening state and a drop in year 0 stay right.

### Cash later
The intake helper returns three parts per year. The cash build then adds `cashWeightByYear` and a third leg in
`stepYear`, with a sourced cash return, and needs no second saved-shape step. The register's rules for that build:
never a second random draw for cash; the cash share stays household-level; never a typed-in default return.

## 5. Every reader of the stock weight

| Site | What it does now | Change |
|---|---|---|
| `decumulation.ts` `stepYear` | the split and the deposit split | none (takes the year's weight) |
| `decumulation.ts` `runDecumulation` | spine loop | **done on this branch** |
| `taxOverlay.ts` `runTaxAwareDecumulation` | tax loop; opening state near 3414 | **loop done on this branch**; opening state keeps the scalar |
| `simulate.ts:203-207` `steadyGrowthFactor` | one growth factor for life, at market score 0 | by year (below) |
| ↳ `simulate.ts:216-221` → `taxOverlay.ts` `inheritedCommittedIncome` (`growth: number`, near 5177-5202) | the inherited-IRA steady walk; read by `solveAnchor.ts:179`, `workingYearLedger.ts:379` | take the year's factor at `advanceInheritedLedgers` |
| ↳ `simulate.ts` `ruleRunFor` (near 3758) → `RulePass.steadyGrowth` → `spendingRule.ts` `rulePassSettle` (near 1236) → `settleRuleYear` (566) | the spending rule's steady centre | take the year's factor |
| `simulate.ts:1449-1450` `validateParams` | range check on the scalar | add the list's rules |
| `simulate.ts:3115, 3131, 3158, 3276` | four tax-loop calls; all spread `taxInputs` | add one spread to `taxInputs` (near 3069) |
| `simulate.ts:3315, 3330, 3351` | three spine calls | pass the list as the last argument |
| `simulate.ts:3307-3308` | spine's opening state | keep the scalar |
| `spendingRule.ts:1193-1203` `ruleYearReturn` | the year's blended return for the rule's skip | none (callers pass the year's weight; **done**) |
| `historical.ts`, `reference/roughSequence.ts`, `reference/solver-cases/*`, `validation/nearTieInversion.ts` | backtests and fixtures at their own fixed 50% | leave alone |
| `src/intake/intakeMap.ts:500-512` `householdStockWeight`; `buildParams` near 1004-1019 | derives and writes the scalar | write the list when a live path exists |
| `src/intake/taxableYield.ts:61-103` | brokerage yield estimated from today's mix | section 5a |
| `src/intake/stress.ts:132-145, 235, 357-372` | stress facts, `stockDropDollars`, "no stocks" gates | section 5b |
| `src/ui/screens/retirement/stressView.ts:528-547` | drop lines' dollars | section 5b |
| `src/ui/workbench/tableRun.ts:618` | `holdsStocks: stockWeight > 0` gates the drop at retirement | match the stress gate |
| `src/ui/workbench/railChrome.ts:311` → `trayView.ts:732-737` | prints "About X% stocks" | true of today only: section 7 |
| `src/intake/whatIf.ts:492-502` | the mix lever writes one mix to every account on a copy | also drop the path on that copy |
| `src/intake/householdMix.ts`, `investmentView.ts` | the three-part twin of the share, for display | the by-year helper lives beside it |
| `e2e/rc-screens.spec.ts` near 4755 | reads the share; typecheck does not cover `e2e/` | check by hand |
| `scripts/measure-one-future.ts:76`, `scripts/measure-spending-rule.ts:612, 1191, 1214` | recompute the blend by hand | not gates; wrong for a path |

**No direct read, and nothing to change:** the date search (`buildCandidateParams` spreads params, `dateSearch.ts:332`),
`spendSolve.ts:129`, `planAsEntered` (`model.ts:2292`), the solver's ranking, confidence bands, health pricing.
**Keys and hashes serialize whole params,** so a new param joins by itself: `solverRunFingerprint.ts`, the store's
`runKey` (`memoryModel.ts:602`), `fitEngineCache.ts`. A path left on the draft and not in the params would not be
covered (insight 096). **Pricing ledger:** a row is owed only when a saved plan's recompute moves. No saved plan holds a
path, so no row and no solver version bump, provided the absent case is byte-identical.

### 5a. The yield
`estimateRates` is linear in the mix. Year t's rates = today's x (1 - f) + the rates at the target x f, with the same
`f` as the path, read where the tax loop reads the profile (`taxOverlay.ts` near 3639; the running re-weight near 4753
stays). f is 0 in year 0, so year-0 readers (`solveAnchor.ts:202`, `workingYearLedger.ts:388`) do not move.
Why it matters: at the shipped table a move from 80/20 to 40/60 takes ordinary income from about 0.90% to 2.55% of a
brokerage balance a year (arithmetic from the table, not a measurement). Left alone, the tax reads low.
If it does not fit this build, the Settings sentence must say B9 keeps today's yields, and a register entry is owed.
The solver's skeleton holds year 0's yield on later window frames; that approximation exists today and grows here.

### 5b. Stress Test
- Drop now: year 0's weight. No change.
- Drop at retirement, stop year `s`: the stocks hit are those held when year `s` opens, about `w[s-1]` of savings
  (`w[0]` when `s` is 0). Use it for the gate, the dollar line and `holdsStocks`.
- `stressRefusedNoStocks` is false for a plan whose path adds stocks later.

## 6. The saved shape

**Field:** top-level and optional on `CurrentScenario` (`model.ts` near 4166): `mixPath?: { stockPct, bondPct, cashPct,
byYear, fromYear? }`. Absent = the mix is held. Top-level, because the disposition records gate only top-level keys
(`assumptionRegistry.ts:80-113`).

**It needs a version step** (an older build would ignore the path and answer differently: `architecture.md` §7.3 rule (a)).
**The number rule that day:** main was 23. Several lanes had a step open. Build this one as "main's number plus one";
the first lane to land keeps its number and every other lane renumbers when it rebases. Keep the number in as few
places as possible and **list every place it is typed** at the bottom of this file. Name the literal, never
`CURRENT_SCHEMA_VERSION` (insight 151).

**Precedents:** `5d89d3fcb` (15 → 16, a new top-level optional field: the cleanest), `bc3d105a4` (22 → 23) with its
floor commit `17fcc1c23`, `bcccff464` (21 → 22) with `7c229cd10`.

| File | Change |
|---|---|
| `src/shared/model.ts` | the type and field; `CURRENT_SCHEMA_VERSION` (near 4155) and its step list; `SCENARIO_V3_FIELDS` (near 5154) |
| `src/shared/scenarioCodec.ts` | the ladder header; the field check (near 1872); a "this version's field in an older label" refusal (pattern near 2164); the label-only step (after 2506) |
| `src/store/memoryModel.ts` | the optional-key list (near 210-222) |
| `src/ui/assumptionRegistry.ts` | a `DRAFT_DISPOSITIONS` entry (typecheck forces it) |
| `src/ui/workbench/factRegistry.ts` | the fact and its drawer (typecheck forces it; the walk test needs a `data-fact` stamp) |
| `src/ui/screens/profile/profileView.ts`, `drawerHost.tsx`, a `*Fields.ts`, a drawer | the door |
| `docs/architecture.md` §7.3 | the older-reader paragraph and the ladder diagram |
| `src/shared/__tests__/scenarioCodec.test.ts` | a fixture with the field, the absolute pin, the refusal of an older label carrying it, the `laterFields` lists (near 681, 687) |
| `session.test.ts`, `scenarioFromDraft.test.ts` | the typed literal |
| `src/store/__tests__/setupDraft.test.ts` | a half-typed setup at the old version still opens |
| `copyGuard.test.ts` | a render sample for each new slot |
| **next commit, alone** | `schemaVersionFloor.test.ts`, the floor |

`setupDraft.ts` needs no change: it climbs with the codec's own steps. **A kept half-typed setup holds real entries:
nothing may clear it.** Prove the step on a record at the old version.

## 7. Words

Read `docs/app-words.md` first. One idea per sentence, 20 words at most, B9 as the subject, "Enter" and "Choose".
`copyGuard.test.ts` rules: no false certainty, no advice verbs, never suggest a path is wise, every slot needs a
render sample, curly apostrophes.

Sentences in `src/ui/copy.ts` that turn wrong with a path:
| Key (line at `d4fd6598c`) | Says today |
|---|---|
| `assumptionYieldLine` (7483) | B9 holds the funds' yields **and your mix** where they are today for the whole plan |
| `assetOneMixLine` (11274) | the plan grows all savings at one mix, about X% stocks |
| `workbenchRailMixNote` (3773) | the plan runs on the accounts' blend |
| `trayMixPlan` (9016), `workbenchRailMixPlan` (9116) | "About X% stocks": true of today only |
| `stressBaseDropAtRetirementMiddle` (11080) | a figure: today's share times the stop year's savings |
| `stressRefusedNoStocks` (11148) | the plan holds no stocks |

Still true, no edit: `accountYieldEstimate`, `assetCashLine`, `STEADY_ONE`, `accountDepositWhole`, `cmpSteadyMiddle`.
New: the card's question and fields, the tab, the tray's line for the fork, the "no tax on these sales" line, the
"your year has passed" line.

## 8. How RightCapital does it (read 2026-12-23 from its public help centre)

Pages: `help.rightcapital.com/knowledge-base/client-portal/settings/methodology/allocation-method`,
`.../knowledge-base/advisor-portal/models/glide/glide-path`,
`.../knowledge-base/advisor-portal/models/glide/grading-schedule-for-glide-paths`,
`help.rightcapital.com/module-overview/client-portal/investment/allocation-path`.

- **One plan-wide setting, "Allocation method", four choices:** same allocation for all years (the default); pre- and
  post-retirement allocation (one model portfolio after retirement: a step); glide path with a grading schedule of 1 to
  40 years; no blending across account types.
- **Household level.** Each account's holdings only feed the blended starting mix.
- **The trigger is retirement,** never a calendar year or a typed age. Glide rows are "years to retirement".
- **How a glide blends in,** in its words: "If the grading schedule is 10 years, in year 2 of the projection, the
  allocation will be 9/10 of their selected allocation and 1/10 of the glide path allocation; after 10 years the
  allocation will be 100% glide path allocation."
- **Default glide path, equity %:** 90 until 30 years before retirement, 70 at 10, 50 at retirement, 20 from 20 years
  after. Fixed income and cash fill the rest (cash 0 early, 10 at retirement, 25 late).
- **Where it shows:** Investment > Allocation Path, a stacked area "Asset allocation over time" by the first client's age.
- **What-ifs:** Action Items has dropdowns that match the method.
- **Not stated there:** whose retirement counts for a couple; how often the plan rebalances.

B9's first build differs on purpose in one place: calendar years in place of "years to retirement" (section 3).
B9's blank start is the glide; a start one year before the end is the pre- and post-retirement step.

## 9. Proof owed

1. **No path: byte-identical.** Every existing engine test still passes untouched. The weekly `engine:identity` run
   is the full check; the commit lines say `predicts none`.
2. **A flat path equal to the scalar gives the same bytes as no path.**
3. **Outside figures (an expected number must come from outside the engine's own formula).**
   Early Retirement Now, Safe Withdrawal Rate Series Part 20
   (`earlyretirementnow.com/2017/09/20/the-ultimate-guide-to-safe-withdrawal-rates-part-20-more-thoughts-on-equity-glidepaths/`),
   two printed ten-year tables. Rules: $1,000,000 start; $35,000 taken at the start of year 0, growing 2% a year;
   re-split to that year's share right after the withdrawal; then the year's returns. That is `stepYear`'s own order.
   - Stock share, years 0 to 9: 70, 72, 74, 76, 78, 80, 82, 84, 86, 88%. The control holds 80%.
   - "Bear first": stocks -30, -5, +20, +15, then +10 six times; bonds +8, +5, -1, +1, then +2 six times.
     "Bear last" is the same two lists reversed.
   - Printed totals after each year (compare with `balancesOut`, rounded to the dollar):

   | After year | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
   |---|---|---|---|---|---|---|---|---|---|---|
   | Path, bear first | 785,510 | 733,314 | 798,229 | 849,678 | 878,684 | 910,605 | 945,763 | 984,524 | 1,027,300 | 1,074,558 |
   | Fixed 80%, bear first | 748,840 | 691,746 | 758,874 | 809,783 | 836,738 | 865,135 | 895,079 | 926,685 | 960,074 | 995,378 |
   | Path, bear last | 1,038,340 | 1,080,445 | 1,126,718 | 1,177,614 | 1,233,642 | 1,295,379 | 1,412,708 | 1,600,888 | 1,503,725 | 1,089,990 |
   | Fixed 80%, bear last | 1,046,060 | 1,095,230 | 1,147,757 | 1,203,906 | 1,263,967 | 1,328,251 | 1,446,073 | 1,627,997 | 1,539,379 | 1,162,099 |

   The research helper recomputed all 40 by hand and each matched. The share changes every year, so a schedule that is
   off by one year fails. Put the case in `src/engine/__tests__/decumulation.test.ts` and run the path rows through the
   tax loop too. A second source if wanted: Damodaran's yearly S&P 500 and 10-year Treasury table
   (`pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html`); it prints no blended result, so it is weaker.
4. **The spending rule's steady centre:** `spendingRuleTrack.test.ts` near line 483 (F8) holds the rule's steady
   savings equal to the loop's opening savings on a steady market. Run it on a path household: it goes red if the
   steady factor stays one number.
5. **The tax loop with a path equals the spine with a path,** overlay off (the reduce-to-spine tests in
   `simulate.test.ts` near 654-679 and 1451 are the pattern). Compare per-bucket and tax vectors, not only a sum
   (insight 093).
6. **Every params builder carries the list:** the plan's own run, each date candidate, a what-if, the solve request
   (`taxableYield.test.ts` has the pattern; a presence-keyed field dropped by one builder reads calm).
7. **The saved shape** (section 6).
8. **Edges:** 0% and 100% stocks, a path that reaches 0, a path that adds stocks to a plan with none (insight 197).
9. **The timing against the parent commit.** A change in the yearly loop can be right and a third slower (insight 228,
   `docs/landmines.md` near 1570). Read a year's figure by its place in a flat array, never a keyed map or a new object
   per year. Time `simulate` at this branch and at its parent on the same seeds (`dip`, `date`, `dateloan`,
   `dateinherit`; stops 0, 5 and 10; 600 futures; five rounds, sides in turn, on a quiet machine) and write both
   readings in the commit. The old bench scripts lived outside the repo; a small script that imports `simulate` and the
   dev seeds does the same job.
10. **Measured once, for the report:** the headline with and without a plausible path on one retired seed and one date
    seed (the register's own first step). Direction is unknown: a shift to bonds lowers both growth and swings.

Test cadence: before each commit `pnpm typecheck`, `pnpm lint`, and only the test files the change reaches
(`pnpm vitest run <files> --maxWorkers=2`). Never all of `src/ui`. `pnpm typecheck` does not read `e2e/`.
One fresh reader reviews the finished feature; fix what it confirms; no second round.
Look at every changed page at 1440x731 (scale 2) and 390x844 with made-up figures.

## 10. Where the branch is, and the steps left

**On the branch (commit `b61409d53`, NOT typechecked, NOT tested: no heavy run was allowed at the park):**
- `runDecumulation` takes a last optional `stockWeightByYear`; the tax loop takes it through `TaxYearInputs`.
- Each year reads `weights === undefined ? stockWeight : weights[t]` once, for `stepYear` and `ruleYearReturn`.
- `checkStockWeightByYear` (`decumulation.ts`) refuses a list shorter than the horizon, once, before the loop.
- Nothing passes a list yet. The comments name `SimulationParams.stockWeightByYear` and `validateParams` ahead of
  their code. **First thing: `pnpm typecheck`, then `pnpm vitest run src/engine/__tests__/decumulation.test.ts --maxWorkers=2`.**

**Step 1, finish the engine (one commit, `engine identity: predicts none`):**
1. `model.ts`: add `stockWeightByYear` to `SimulationParams` with its doc (presence-keyed; entry 0 is `stockWeight`).
2. `validateParams` (after `simulate.ts:1450`): a real array (`Array.isArray`), length exactly `maxHorizonYears`, no
   holes, each entry finite and in [0, 1] (check finite before range), entry 0 equal to `stockWeight`. Each refusal is
   the calm indeterminate, like `stockShocks`'.
3. `simulate.ts` near 3069: `...(params.stockWeightByYear !== undefined ? { stockWeightByYear: params.stockWeightByYear } : {})`
   inside `taxInputs`, so all four tax calls and the essentials pass carry it. Pass it as the last argument at the
   three `runDecumulation` calls (3310, 3325, 3351; the rule's call needs `{ pass }` then the list).
4. The steady factor. Make the type change do the finding (insight 212: an optional extra is silent at a reader that
   forgets it). `steadyGrowthFactor` returns `number | readonly number[]`: the one number without a path (the same
   expression as today), one factor per sim year with one. Give that union a name and one reader,
   `steadyGrowthAt(growth, t)`, in `spendingRule.ts` (both loops and `taxOverlay.ts` already import from it; it must
   not import `decumulation.ts`). Then `RuleRun.steadyGrowth`, `RulePass.steadyGrowth` and
   `inheritedCommittedIncome`'s `growth` take the union; `rulePassSettle` hands `settleRuleYear` the year's number;
   the inherited walk reads year `t`'s factor at `advanceInheritedLedgers`, and its finite check covers each entry.
5. Tests: section 9's items 1 to 5 and 8. Then the timing, item 9.

**Step 2, intake, behind no screen (one commit):** the by-year helper beside `blendedMix` in
`src/intake/householdMix.ts` (three parts per year, section 3's rule); `buildParams` writes the list for a live
path; the yield (5a); stress (5b); the mix lever drops the path on its copy and
`READS_BEYOND_ANSWER_KEY.mix` (`whatIfRun.ts` near 240-262) stays `false`; section 9's item 6.
This step needs the saved field's type, so it can ride with step 3 if that is simpler.

**Step 3, the saved shape (one commit), then the floor (its own commit):** section 6.

**Step 4, the card, the tab, the words (one commit):** sections 3 and 7; a `ScreenId` and row in `routes.ts` (near 43,
87-88), a `Shell.tsx` branch, `routes.test.ts`; `stackedAreasOptions.ts` and `YearAreas.tsx` exist (not yet checked for
100% stacks). Pictures at both sizes.

**Step 5, close out:** the two register entries closed, the new "no tax on a shift's sales" entry filed, the
architecture lines, item 10's measurement in the report, this file deleted or rewritten as the record.

**If the work reaches double its size (twelve units), stop and bring a cut.** The natural cuts, in order: the start
year (ship the glide alone); the yield following the path (with its sentence and entry); the chart (a table of the mix
by year in its place).

## 11. Known traps, in one place

- An optional input every reader must take is silent where forgotten: use the compiler (insight 212), then grep the
  bare-number readers in section 5, `e2e/` included.
- Store a value in the frame of the thing it describes (insight 167): calendar years, never offsets from today.
- A version ladder can blind the tests that guard it (insight 151): typed literals, an absolute pin, the floor alone.
- A market drop hits the prior year's mix (`droppedState` runs before `stepYear` re-splits).
- Pages read the built params' weights, never re-derive them from the draft (insights 132, 081).
- A byte-identity check on a sum passes any reallocation (insight 093).
- The confidence fan cannot show an error in an input that is not random (insight 050): range checks are the defence.
- No tax on rebalancing exists in the engine. Say it; do not hide it.

## 12. Places the saved-shape number is typed

(Fill in at step 3. Renumber every one of them if another lane's step lands first.)
