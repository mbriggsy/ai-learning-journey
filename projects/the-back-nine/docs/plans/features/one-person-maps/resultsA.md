> Working map for Part 2 (read on `b651c5a57`, 2026-12-24, before the build). Line numbers are that commit's. **Delete this folder before the lane's ready.**

# Results pages A: what a ONE-person draft does to them (frozen at b651c5a57; paths under src/)
R = ui/screens/retirement, D = ui/screens/dashboard, W = ui/workbench. "ONE" = the draft planForOne returns (`people.length === 1`).
"Has a form" = the code already branches on the head count. Checked by reading, no run. UNSURE is marked.

## 0. Structure: read first
1. **Two drafts are in play.** Most results pages read `snapshot.answer.draft` (the run's own). If the answer's draft is ONE, they get it free. These read the LIVE stored draft `snapshot.draft` and would still see two people, so each needs `planForOne(...)` or the answer's draft:
   - D/snapshotView.ts:494 `solveFactsFor`, 538 `savedRecordCopyFor`, 546 `rankedLine`, 590 `missingRequiredFacts`/`missingFactsView`, 607 `isDateRoute(shown?.draft ?? snapshot.draft)`, 608 `investedView`
   - W/pinnedLines.ts:105, 118 (missing facts: must not ask for the late one's facts)
   - W/useWhatIf.ts:220 (`people:` handed to `leversAsOfYear`), 301-304 (Apply), 342 (kept)
   - R/probabilityView.ts:2324 (missing facts), 2350 (`keptWhatIfs`), 2409 (`oneTimeSaveYear`), 2258 (year only, safe)
   - ui/shell/Shell.tsx:765 `const { draft } = snapshot` feeds balanceSheetView 2170, cashCushionView 2196, pastSpendingView 2203; also 922 (`railOffers` deposits), 1432 (`pickDateWords`, which reads `laterStopFor`), 1600 and 1636 (fallbacks only)
   - ui/recompute.ts:18 `isDateRoute(draft)`. If the late one was "working" and the one left is retired, the stored draft is the DATE route and ONE is the spine. Same at store/memoryModel.ts:491, 736, 1084.
2. **Crash.** ui/answerView.ts:118-119 (spineBand) and 184-185 (dateBand) read `draft.people[1].currentAge` with no guard: TypeError on ONE. Every host of `selectElevatedAnswer` dies (Snapshot, Confidence, others). The tuple type (store/memoryModel.ts:286) hides it; the widened type will flag it.
3. **Silent blanks.** D/snapshotView.ts:465, R/confidenceView.ts:226 and 256 test `ageB === undefined` and fall to `copy.snapshotFanNone`: no fan, no run-out chart, no error. Typecheck does NOT flag these (`people[1]?.`).
4. **`bothWork` is true for one worker.** intake/laterStop.ts:13 is `people.every(working)`. On ONE still working with a saved `laterStop`, `laterStopFor` (18) returns it. `spendsFromFirstStop`, `yearsToSpending`, `draftStopTimes` (W/tableRun.ts:103), `lastStopperOf` (ui/ringReading.ts:58), `stopWords`, `applyState` then say "the first of you" / "Your spouse will stop in ...", and a later-stop lever is ACCEPTED by `applyBundle` (intake/whatIf.ts:678; its refusal `later-stop-one-works` never fires). Fix both: `bothWork` needs `people.length === 2`, and planForOne drops `laterStop` and `stopTogether` (`withoutLaterStop`, laterStop.ts:46). With that done, EVERY "first of you / last of you" key below stops by itself (section 9).
5. **Index 0 is a different person in the two drafts.** Where person 0 passed, the one left is index 0 in ONE and index 1 in the stored draft. All of these carry an index:
   - `claim-age` lever `personIndex` (W/railChrome.ts:328-335 offer, intake/whatIf.ts:591-601 write). Apply (W/useWhatIf.ts:301-304) writes to the STORED draft, so it would move the LATE one's claim age.
   - `new-account`, `new-income` `ownerIndex`; `later-stop.personIndex`; `set-withdrawals` pre-tax `personIndex`.
   - A kept what-if's `claim-age:0`, made for person A, does not refuse on ONE: it silently moves the one left. `person-gone` fires only for index 1. So "made for two doesn't run" needs its own test (a stamp, or kept before the mark), never `applyBundle`'s refusals.
6. **Apply would step spending down twice.** On ONE the tray offers the stepped figures: the budget lines, or the one total (W/railChrome.ts:301-309). Apply writes the one-person amount into the stored draft of two, which planForOne multiplies by the share again. Apply must write through the "card saved for one" flag, with EVERY line restated at its one-person figure in the same write, not only the moved line. Same care for `new-purchase`/`add line`.
7. **planForOne must remap or drop** (each is read by these pages):
   - `enteredAccounts[].ownerIndex` → 0. Else W/yearTableChrome.ts:150 prints a blank owner, `isWorkingOwner` drops the deposit row, and the pre-tax money falls outside `pretaxByPerson`.
   - Unnamed accounts are named from the owner at render (`enteredAccountName`, W/tableRun.ts:516): "Sam's 401(k)" becomes "Alex's 401(k)", often twice. To keep "under the name typed", planForOne can freeze `name: enteredAccountName(two, a)` on the late one's unnamed accounts. Inherited IRAs are named by owner and year too (519-526).
   - `longTermCareByPerson` → the one left's entry at index 0 (`careSaleTOf`, W/tableRun.ts:566-571, pairs it by index with `meta.people`).
   - `lifeInsurance` dropped. If any policy reaches ONE, `payoutName` (W/tableRun.ts:580-583) picks person 1, because a missing person reads as last year 0: "Your spouse's life insurance".
   - `setWithdrawals` pre-tax `personIndex` → 0; two of them can then collide (one source each per person today).
   - `health` per-person cover arrays, `incomeStreams.ownerIndex` (section 11 of the brief's table: other mappers).
8. **`lateSpouse` is on the params, not the draft.** Everything that asks the DRAFT "is there a benefit" sees only the one left's own PIA:
   - intake/benefitCut.ts:26-28 `hasBenefitToStart`: `length === 2 &&` gates the other's record, so a one left with no PIA has "no benefit".
   - intake/stress.ts:489 `no-benefit` refusal ("no benefit entered") though a survivor benefit pays; 324 `statementFigures` misses it; 583-585 the cut edits `people[].pia` and REMOVES `socialSecurityCutPct`. If ONE carries the late record as draft data, that arm must cut its `pia` too, else the stress skips the survivor benefit (and undoes the plan's own cut on it).
   - R/probabilityView.ts:2591 `noBenefit` (survivor row only, gone on ONE).
9. **Name.** The brief says "You" for the one left. Today's one-person forms print the TYPED name (`tablePerson` W/tableRun.ts:497, `driftNamesOf` ui/ruleFigures.ts:81, fan axis title D/snapshotView.ts:424): "when Alex is 85", "Alex's age". They print "you/your" only where the name is blank AND the index is 0. Cheapest route: planForOne gives the person a blank name, so every page says "you" with no page change (names are not in the params; UNSURE whether any consumer compares names, and `scenarioFromDraft.ts:88` must never see it).
10. W/factRegistry.ts is keyed on every `ScenarioDraft` field (80 `people: nested`, 90 `survivorSpendingRatio`): the new record needs an entry.
11. **Two forms already in place:** `meta.people` comes from `params.people` (W/tableRun.ts:772), so every ledger column, map leaf, age cell and lifespan line is one person's with no edit.

## 1. Snapshot (D/snapshotView.ts)
| Line | Now | For one |
|---|---|---|
| 412-440 `fanLabels(draft, ageA, ageB…)` | `agesAt` = `slots.bandClockAgesDesc(a,b)` "Ages 62 and 60"; cache key `${ageA}/${ageB}` | ages as a list, `ageB` optional: "Age 62" (`slots.analysisAges` gives "age 62" already) |
| 462-465 | words where `ageB` is undefined | draw on `ageA` alone |
| 607 `isDateRoute(shown?.draft ?? …)` | live draft on no answer | ONE |
| 608 `investedView(snapshot.draft)` | sums by kind | totals the same either way; `balancesOwed`, `homeStopgap` name accounts: ONE for one set of names |
| 303-313 dial labels via `stopTimesOf(meta)` | "the first of you" only with `lastStop` | fine after 0.4 |
Rec card: keys clean of two-person words (scan). A record saved for two must read out of date (brief): `record.status.current` decides; also gates `tryIt` (485).
Ring: `slots.snapshotRingStopIn` / `snapshotRingStoppedIn` (copy 11153, 11177) say "one of you stops" only with `last`: fine after 0.4. `composeVerdictStateNote(…, spendsFromFirstStop)` same.
Spine ring for one: `survivorReading` absent, so `verdictRoomSurvivorShort` (copy 9256, ui/verdictSentence.ts:182) can't print (engine/spendSolve.ts:138).

## 2. The fan's markers (ui/bandAnnotations.ts, ui/answerView.ts, viz/charts/fanOptions.ts)
fanOptions.ts holds no people: it takes `labels.agesAt` and each marker's `ages`/`description`. No change but the header comment (16).
Everything here takes `(ageA, ageB)` as two numbers: `deriveBandAgesAt` 39, `yearZeroMarker` 178, `wallTodayMarker` 201, `deriveDecadeAgeTicks` 237 (also other charts), `deriveSpineBandAnnotations` 267, `deriveDateBandAnnotations` 324, `endMarker` 398. Make B optional through all.
| Key (copy.ts) | Now | One |
|---|---|---|
| bandClockAges 7834 | `62 / 60` | `62` |
| bandClockTodayDesc 7837 | "Today — ages 62 and 60" | "Today — age 62" |
| bandClockCutDesc 7839 | "The range ends at ages A and B, the last age at which at least half of the futures still have one of you living; …" | "The range ends at age A, the last age at which you are still living in at least half of the futures; the plan runs on past it" |
| bandClockBuiltDesc 7851 | "Plan start, Y: ages A and B" | "Plan start, Y: age A" |
| bandClockHorizonDesc 7854 | "The last year of your plan: ages A and B" | "…: age A" |
| bandClockWorkStopsDesc 7858 / SplitDesc 7863 | "Work ends, at ages A and B" / "Essentials date: ages A and B" | "Work ends, at age A" / "Essentials date: age A" |
| bandClockFirstStopDesc 7860 | "The first of you stops…" | never (worksOn = `laterStopFor`, 0.4) |
| bandClockAgesDesc 7990 | "Ages A and B" | "Age A" |
Fan note (ui/fanNotes.ts:62, 78): `bandCountsWorkingYearsNote` 7919 and `…WithLevels` 7932 say "each year you both work" only on `spendsFromFirst` (0.4); their `last` means "the last figure you entered", not a person.

## 3. Dashboard: Balance Sheet, Cash Cushion, Past Spending, Blueprint
- **Balance Sheet** (D/balanceSheetView.ts): no two-person words. 303 sorts by `ownerIndex`; rows come from Net Worth's `worth.investment.rows`. It is fed the STORED draft: either is right in dollars. Its accounts door edits stored accounts by index/id: hand ONE only for display.
- **Cash Cushion** (D/cashCushionView.ts): reads `workingYearCostFigure(d.workingYearCost)` / `d.annualSpendingReal` (155). Fed the stored draft it measures the cash against TWO people's month. Must get ONE. 107: `people.some(not working)` → `cushionWorkingMedicareOut`, `ownCoverPerson` (intakeMap:272): clean on ONE; on the stored draft the late one retired prints a spouse's Medicare line. `isDateRoute(d)` 127: route trap 0.1. No two-person key.
- **Past Spending** (D/pastSpendingView.ts over `comparePast(d)`): no two-person words. But `r.budget` is the entered line: stored draft compares his months with two people's budget; ONE compares months from before the passing (two people's spending) with one person's. Neither is wrong to the cent, so say it in one line under `notes` (217-223) until twelve months after the passing exist. 133 matches lines by object identity (`r.line === line`), so call planForOne once, outside the view. The Retirement-expenses door opens the stored card.
- **Blueprint** is not in dashboard: ui/screens/profile/blueprintView.ts (Profile keeps both). It reads the committed ANSWER for stop years (190, 343-345) and maps `BOTH.map` over the draft (648), so if `answer.draft` is ONE it must take people from the stored draft and drop the late one's stop tile (442-456), Medicare and claim tiles. Handled with Profile; named here for the collision.

## 4. Analysis → Probability (R/probabilityView.ts)
**Has a form already** through `ctx.couple = people.length > 1` (666) and `secondName` null (678): 
promise lines 1089, 1145, 1213; `probabilityRuleDeepest` 11370, `…DeepestTie` 11379, `…PairWorst` 11482 (`base` null); `probabilityRulePinned` 11401 (`twoPeople` false); `…DriftPair` 11499, `…FactDrift` 11685, `…DriftRanOut` 11693, `…DriftNone` 11698, `…FactCuts` 11717 ("This count leaves out the first four years one of you is on your own"), `…Stops` 11515, `…NeverAsksFigure` 11635, `…NeverAsksRange` 11642, `…PromiseAfter` 11663, `…LowerAbove` 11669, `…AfterRunOut` 11751; fact 4 whole (`if (ctx.couple)` 1796, 1942): `probabilityRuleFactSurvivorCutsLabel` 3489, `…SurvivorLabel` 3490, `…SurvivorCuts/Steady/Drift/RanOut/None/Limit/Share` 11833-11865; `probabilityRuleFactsBelowSingle` 3458, `…DateFactsUnderSingle` 3524. The reserves (hidden widest forms) branch on the same flag.
The engine agrees: with one person `firstDeathYear` is undefined, so every year counts in the `couple` base (engine/spendingRule.ts:1707, 1739, 1781) and `drift.person` is 0 (786-797). Read `coupleEssentials` as "everyone living".
**Survivor row** ("On your own: …", 11289; notes `verdictSurvivorSpendBasis` 9398, `verdictSurvivorStepDown` 9380, `probabilitySurvivorEssentials` 3422): prints only where the run holds `survivorReading` / `survivorByOffset` (2167, 2225). A one-person run emits neither (engine/simulate.ts:3014 `isSurvivorPhasePath` is false under two deaths; its docblock: "a people-of-one run emits nothing").
**No form for one: must change**
| Key | Printed at | Condition | One |
|---|---|---|---|
| probabilityBarLabel 3423 | 3166, 3170 | any side with a bar (spine) | "Savings left when you pass, in the middle future" |
| probabilityBarTitle 3428 | 3159 | a side holds a style | "Savings left when you pass, in the middle future, with spending as entered" |
| probabilityBarDescription 3440 | 3171 | same as label | "Each side's savings when you pass, in the middle future, in today's dollars. Or at the plan's last year, if that comes first." |
| probabilityBarNone 3438 | 3380 | headline, no bar | "In the middle future, your money runs out before you pass. So there is no balance to show." |
| verdictMedicarePriced 1815 | ui/answerNotes.ts:209 → Probability, Confidence, others; R/healthCareView.ts:407 | Medicare priced | drop ", for the two of you" |
Four flat keys: pass the head count (`answer.draft.people.length`) once and pick key or `…One` twin.
Drift words: `driftWhen` "when Alex is 85" uses the typed name (0.9). `ui/headlineWords.ts:224, 552-553` read `draft.people` through `driftNamesOf`: form exists (`secondName !== null`).

## 5. Analysis → Confidence (R/confidenceView.ts)
| Key | Line | Condition | One |
|---|---|---|---|
| confidenceRunOutWhole 13698 | 176 | charts reach the plan's end; not where `both` (styled) | "Over the whole plan, X run out of money while you are still living." |
| confidenceRunOutBy 13696 | 178 | cohort cut | "By age A, X have run out of money." |
| confidenceRunOutWholePast 14177 | 179 | cohort cut | "The charts stop at age A. Past it, you are still living in fewer than half of the futures. …" |
| confidenceCutNote 7844 | 189 | cut, one line or none | "The chart stops at age A. Past it, you are still living in fewer than half of the futures. Your plan goes past it." |
`confidenceRunOutTip/Point` take `labels.agesAt(x)`: fixed by section 1. `retiredRunOut`, `cutNote` take `ageB: number` (134, 187): make optional.

## 6. Comparisons, the runs frame, Savings, Net worth tab
- R/analysisRuns.ts:265-275, 443-449 (`agesIn`, `survivorIn`, `planRunsTo`): form exists ("age 91", bare).
- R/analysisRuns.ts:478-497 `laterYearsNotes`: the survivor benefit starting after a run-out (named start age) trips `claims` → `afterRunOutClaimNote` 4262 "Social Security starts at the ages you entered": true for one, reads well enough.
- R/comparisonsView.ts:560 `cmpSteadyLow` 14390: takes `couple`; form exists ("you living in"). 303 `onChart` never fires for one.
- 396 `cmpTaxWorkingNoteLast` 3579: only `meta.lastStop` (0.4).
- `both` in `cmpBothRanOut`, `cmpAtRetirementSame`, `cmpTodaySame`, `workbenchRailEven`, `analysisStyleBoth`, `careOddsSame…`, `stressReadsAt(both)` means both SIDES or BARS, not people. The no-two-people test must match "both of you / you both / the two of you / one of you / each of you / either of you / first of you / second of you / last of you / other of you", never a bare "both" (or "one of your", as in `cashFlowsWithdrawalsMovedNote` 4225).
- Savings (R/savingsView.ts), netWorthTab.ts, planListView.ts, careOddsView.ts: no people words. `careSaleTOf(draft, meta)` at netWorthTab:120 needs the remapped care list (0.7). `slots.analysisStylePlan` 12194 "you both stop" only with `stop.last`.

## 7. Retirement Details and the rule charts (R/retirementDetailsView.ts, R/ruleChartView.ts)
Form exists, keyed on the run's meta: `onOwnIn` 604 (`length === 2`), `enteredSteps` 877-880, `enteredFigure.alone`, `oneOfYou` 813 null. So `rdRuleSurvivorStep` 15146 and the "for one of you" half of `rdRuleTotal` 14883 never print.
`rdRuleRestart` 14686, `rdRuleLineEnds(…, afterRestart)` 14591, `restartScope`: need `RULE_EVENT.reset`, the first death's: none for one ("Guardrails has no second start", as the brief wants).
`rdRuleStartYear` 14644, `rdRuleStopSavings` 14666, `rdRuleStressStopgap` 14682: `stop.last` only.
`rdRuleCareStep` 15174 "In Y everyone still living is in a care home, so spending as entered stops." and `careStopsNote` 5997 "once everyone still living is in a care home": need a form for one: "In Y you are in a care home, so …" / "Your retirement expenses stop once you are in a care home. …". Readers of careStopsNote: cashFlowsView (care column note), fanNotes, survivorLines, others.
`copy.cashFlowsLifeNotHere`, `afterRunOutLifeNote`: life insurance only.

## 8. Cash Flows and Maps (R/cashFlowsView.ts, R/mapsView.ts, W/yearTableChrome.ts, W/tableRun.ts)
Form exists: ages cell 693, age key 903 and 914 (`length > 1`), lifespans line W/yearTableChrome.ts:650-659 → `workbenchLivesOne` 10439 ("In each of B9's markets, you live to 95. About half of people of your age and sex reach 95."), survivor and rolled-over notes (yearTableChrome 377-388, cashFlowsView 748 need two alive before), `whoWorks` 1053 (needs a stopped one beside a worker), `firstDeathHalfway` (two only), Maps `mapsYearSpoken` 10811 (alive.length === people.length).
`survivors` sets at 1364 and 1431 are built from words, harmless.
`workbenchRowNotKeptAfterDeath` 10656 "After one of you passes": yearTableChrome 418 prints where a WORKING row has a dead person: not reachable for one.
Life insurance words (all only where the run's `oneTime` holds `lifeInsurance`, i.e. never once planForOne drops it): `cashFlowsOneTimeNoteLife` 4141, `…LifeBeside` 4146, `…PairedLife` 4148, `…PairedLifeBeside` 4150, their `…Each` twins 3383-3389 (ui/futureDollarsWords.ts:25-28), `cashFlowsLifeNotHere` 4153 ("pays either of you").
Paired table: W/railChrome.ts:714 drops `pay-1` where `draft.people.length < 2`: form exists (the fallback header "Your spouse's pay" at 759 never shows).
`payCheckNotes` "Until the first of you stops" (`workbenchPayCheckStatePayInWFirst` 3958, `…StateInWFirst` 3960): only with `meta.spendingFrom` (0.4).
**Two gaps, not words:**
- `claimsAhead(params.people…)` (W/tableRun.ts:120, 774) never sees `lateSpouse`: the start of the survivor benefit has no note in any year's row, and `fillsUp` (analysisRuns 476) can't know its part year.
- ui/birthMonthWords.ts:27-29 suppresses "Alex's Social Security starts to pay in May" for a survivor by `r.alive.every(Boolean)`. On ONE that is always true, so someone already paid a survivor benefit reads that Social Security STARTS when their own claim begins. Needs: nothing said, or "Your own benefit can start in …", where the late record already pays.
- The first plan year with a passing in it pays nothing on the late record (one-person-engine.md): Cash Flows' year-0 Social Security can look like a missing figure. One line there, or on the card.

## 9. The Action Items tray and its drawers (R/trayView.ts, ActionItemsTray.tsx, TrayRecordDrawers.tsx, W/railChrome.ts)
| Where | Now | One |
|---|---|---|
| trayView 524 `each = bothWork(draft) && stop.working.length >= 2` | the two-person stop rows | safe already: one plain stop row, `workbenchRailStopLabel`, `workbenchRailStopNote` |
| railChrome 881-885 `stopWords` | `workbenchRailStopBoth` 11068 / `…First` 11069 at 2 workers | safe: `workbenchRailStopOne(mid, you, year)` |
| ActionItemsTray 1342-1470 (`trayStopsRow` 3791, `trayStopsNote` 3792, `trayStopsCoversNeeded` 3796, `laterStop*` 5758-5773, `laterStopCoversNoNote` 14165, `trayStopsWindow` 10931) | only under `control.kind === 'stops'` | never |
| ActionItemsTray 1863-1864 `budgetWindowHelpFirst` 256 | `triedLater.spendingStarts === 'first-stop' && bothWork` | 0.4 |
| railChrome 461, 486, 499 `trayStopsApply*` 3798-3802 | a later-stop lever in the bundle | never made; a kept one must be stopped before (0.5) |
| railChrome 935, 938, 939 `trayRefusedLaterStop` 3813, `…AccountOwner` 3816, `…SecondHsa` 3817 | refusals | AccountOwner is reachable on ONE (a kept new account, the one left since retired): "This what-if adds an account, but you have stopped working. …". SecondHsa only with a wrong ownerIndex |
| railChrome 927 `workbenchRailRefusedPersonGone` 4465 | "someone no longer in your plan" | true, but prefer the brief's own sentence for a what-if made for two |
| trayView 1019 `trayLoanOwed` 3822 | any loan lever pending: "If you still owe on a loan when the second of you passes, …" | "If you still owe on a loan when you pass, B9 doesn't take it off your savings." |
| TrayRecordDrawers 418 `purchaseKept` 5977 | ALWAYS in the purchase drawer (Profile's too): "It stays the same when one of you is on your own." | drop that last sentence |
| ActionItemsTray claim rows (trayView 702-722) | group row "Social Security" + one row per person by `tablePerson(...).label` | works with one indented row; index trap 0.5 |
| TrayRecordDrawers 170 `[0,1].filter(working)`; 223 owner select at > 1 worker | hidden for one | type only |
| trayView 859 → `trayRothLineDetailMedicare` 10905 | `who` null and `enrolled.length` 1 (blank name) → "for each of you on Medicare" | **bites**: `names[0] ?? null` is null for an unnamed one left. Needs `people.length === 1` → no "for …" at all. If planForOne sets `name: ''`, it prints "for ." instead |
| `trayIncome` drawer (`IncomeBoxes`) | owner and survivor share boxes from Profile's fields | hide owner and "share kept" on ONE (Profile mapper) |
| ui/setWithdrawalWords.ts:35 `setWithdrawalEnds` | "It ends if you pass." | fine |
| ui/rothLinePlan.ts:190, 197 → `lineAbsentSentence` copy 7455-7458 | "the last of you lives through" by `couple` | form exists ("you live through") |
| `trayOneTimeMainHomesNote` 11027 | "the other's year" = the other SALE | fine |
| ui/pickDates.ts:46 `pickDatesSame` 10632 | "first of you" with `last` | 0.4 (Shell 1432 passes the live draft) |
Copay help (trayView 381-392) counts `r.alive`: one. W/whatIfRun.ts:362 compares head counts of plan and copy: equal on ONE.
Kept list (planListView.ts) and pickers (probabilityView 2350, Cash Flows `planSelect`): a what-if for two must show its refusal and Delete, and not break `writes`. Undo must bring it back running, so refuse it, never rewrite it.
W/useWhatIf.ts:210-218: an open, unkept what-if (`own`, `pending`) survives the marking. Its bundle was made for two: clear it on mark and undo (`reset`), as a plan move does its own handling at 219-227.
W/useWhatIf Apply also calls `askHomesAgain(d, …)` on the stored draft: fine.

## 10. Stress Test (R/stressView.ts, intake/stress.ts, W/stressRun.ts, W/useStress.ts)
| Key | Line | Condition | One |
|---|---|---|---|
| stressTrayLongerLife 5080 | 117 | the row, always | "You live longer than B9 estimates" (now "Everyone in your plan lives longer…") |
| stressAboveCoupleYears 13357 | 117, printed 493 | longer-life bar above Baseline | stress.ts:111-113 says only a couple's can rise; still give `above: null` on ONE, since a noise tie would print "When you both live longer… two Social Security benefits, joint tax brackets" |
| stressTrayDropAtFirstStop 5079, stressRefusedStopsFirstYearWhatIf 13394, stressTaxesPennsylvaniaPayFirst 5096 | 725, 149, 536 | `lastStopOffsetYears` / `spendsFromFirst` | 0.4 |
| stressBaseSs 13306, …OnCut 13315 | 636-637 | figures from `statementFigures` | one figure form exists, but the late record is missing: "Every benefit B9 works out from it is 20% smaller" is FALSE unless lateSpouse is cut too. Add that the survivor benefit is cut as well |
| no-benefit refusal `stressRefusedNoBenefit` | stress.ts:489 | own PIA 0 | must count the late record |
STRESS_WORDS is a module const with no plan in hand: the longer-life row needs the head count passed into `stressTrayView`/`stressNotes`.
Order: stress edits the DRAFT it is handed (`applyStress(draft…)`, stressRun.ts:153). It must be ONE, after planForOne; planForOne run on a stressed stored draft would read a pia already cut.

## 11. Best ages (R/agesSearch.ts, agesView.ts, useAgesSearch.ts) and Social Security, Health Care in brief
- Ruled: not offered for one. Today it IS: `agePairs` (89) returns pairs for one chooser, wording "starting ages" (`claimsSearchOffer(n, false)`). Gate at the top of `agePairs`: ONE with a late record → `{ kind: 'none' }`; SocialSecurity.tsx:143 then draws an empty span and 335 returns null. `searchAges` 263 refuses on non-pairs.
- `onYourOwn` 228 and `claimsSearchAloneNote` 4859, `claimsSearchRowAlone` 13146: length 2 only. `spouseStartsFirst` 79 length guard. `people[1 - i]` at agesView 68, 122 only under those.
- R/socialSecurityView.ts: `claimPeople` 133-172 takes the OWN benefit from `householdBenefits`: "Alex already receives about $X a year" (`claimsFixed`, `claimsReceives` 666) and "has no benefit" (`claimsNoBenefit`) are wrong where the survivor benefit is larger or is all there is; the chart beside it (row `socialSecurity`) holds the right total. 152-157 `facts[1 - i] ?? null` is safe; `payHoldsBack(1 - i)` 168 is guarded by excess > 0. The spousal-pending lines need `other`.
- R/HealthCare.tsx:53, 357 "Each of you" tab (`healthTabPeople` 4987) shows whenever `view.people` exists: give `people: undefined` for one (healthCareView 590-612, 712). That removes 4988-5006 (`healthPeopleOwnMiddle`, `…SteadyAdds`, `…OwnMedical` print unconditionally there).
- R/healthCareView.ts: `healthChartTitle` 4919 (604, 700) "for the two of you together"; `controlHealthSurvivorNote` 1793, `healthSurvivorNoteEnhanced` 4954, `…Medicare` 4956 (411, always one of the three: drop for one); `healthOmissionsNote…` 4960, 4962, `controlHealthOmissionsNote…` 1759, 1765 ("After one of you stops working or passes": "After you stop working, or after a spouse passes"); `careHealthNote` 389-398 reads `[0, 1]` and names "your spouse" as having no cost; `withMonth` 492 rebuilds a TUPLE of two (`[{…people[0]}, people[1]]` puts `undefined` in the list: crash risk); `healthMedicareOneLeft` 13239 needs `medicareOneLeftYear` (two enrolled first).

## 12. Tests that pin the couple's words (keep byte-equal; add one-person cases beside them)
ui/__tests__/bandAnnotations, answerView, copyGuard (every slot gets an example call; `isMortalityKey` ui/copyGuard.ts:92 lists death words by key, so new "when you pass" twins must join it), styledHeadline, birthMonthWords, stateTaxDisclosure; R/__tests__/probabilityView, confidenceView, stressView, trayView, trayRecords, ruleChartView, analysisTabs, agesSearch, agesView; W/__tests__/tableRun, railChrome, factRegistry, whatIfRun; e2e/rc-screens.spec.ts ("second of you passes").
