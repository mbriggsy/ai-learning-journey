> Working map for Part 2 (read on `b651c5a57`, 2026-12-24, before the build). Line numbers are that commit's. **Delete this folder before the lane's ready.**

# Map: results pages B (Tax, Social Security, Health Care, Estate, Settings, re-entry, future dollars, SaveFlow)

Read on the frozen copy. Paths under `src/ui/` unless said. `copy.ts` lines are key lines. "ONE" = a draft from `planForOne`. Late one = "Sam". UNSURE marks what I did not prove.
Not in this map (seen, others own it): `answerView.ts:119,185` read `draft.people[1].currentAge` with no guard: a ONE draft throws there.

## 0. The seam: which draft each page reads
- `shell/Shell.tsx`. Results pages read the COMMITTED answer's own draft (`committedAnswer.draft`, `cfAnswer.draft`, `claimsAnswer.draft`) and `TableMeta`. If the answer carries the ONE draft, Tax, Social Security, Health Care's charts and Estate's rows follow with no edit in the shell.
- These read the LIVE draft (`snapshot.draft` / `draft`), so each needs `planForOne(draft)` at the call:

| Shell line | What | Why it matters |
|---|---|---|
| 2320 `settingsView({ draft, … })` | every Settings row | else two people's words and figures |
| 2054 `healthTrayView([...goalsView(draft), ...expensesView(draft)])` | Health Care's Action items | prints Profile's cards: Sam's Medicare extras and the couple's figure beside one-person bars. Must be the figures the run uses |
| 2183-2184 `estateView({ draft: cfAnswer?.draft ?? draft, heirs: draft.heirs })` | Estate | heirs stay live (the run never reads them); the fallback draft is never read |
| 2375 `names = draft.people…` → `TopBar` | both names in the top bar | brief is silent. RECOMMEND only the one left |
| 1719, 1892 (`chosenGoal`, start year), 1962 onward | solve/claims slot runs take `snapshot` | runs go through the store's/what-if's own seam (other maps) |
| `screens/tax/strategiesView.ts:372,380,395,397,429,480,488` | `input.snapshot.draft` (record words, `isDateRoute`, inherited test) | `isDateRoute` on the two-person draft is TRUE where only Sam worked: "working" words and gating on an all-retired ONE plan |
| `screens/tax/summaryView.ts:88,94` | `solveFactsFor(snapshot.draft)`, care, first stop | same: care and state facts of two |
| `IntakeApp.tsx:1029-1073` | re-entry | section 7 |
- **INDEX TRAP.** ONE's person 0 can be Profile's person 1. Every index that leaves a results page for the store or a drawer needs mapping back: claim-age levers `{personIndex}` (`socialSecurityView.ts:202`), Settings' Social Security door `{kind:'social-security', index: 0}` (`settingsView.ts:446`), set-withdrawal `personIndex`, account `ownerIndex` (Estate reads `accounts[k].ownerIndex`, `estateView.ts:240`).
- **"You".** `workbench/tableRun.ts:497` `tablePerson(draft, i, …)`: a typed name prints as the name (`you: false`); blank at i=0 is "you", blank at i=1 "your spouse". So for ONE: a blank name becomes "you" by itself, but a typed name still prints "Alex lives to 92", "Alex's age", "Alex: about $…". The brief says "You" for the one left. One place to do it: return the `you` form where `draft.people.length === 1` (all of label, mid, possessive, pronoun, you). Account names made from the owner and `medicareExtrasDisclosureView`'s `who` (`src/intake/intakeMap.ts:1903`, own fallback, not `tablePerson`) do not pass through it. Existing one-person tests expect the name (`settingsView.test.ts:757`, "before Alex turns 80"): those have no mark, so key on the mark or change the test.
- `lifespansLine` (`workbench/yearTableChrome.ts:650`) already has a one form (`slots.workbenchLivesOne` 10439). Good on every page here.

## 1. Tax → Tax Estimate and 1040 (`screens/tax/taxEstimateView.ts`, `form1040View.ts`)
**By year today:** every rate reads the row's own `r.filing` (`topRate` 151, gains 165/171, band tables 417-418). Words by the row:
- `taxEstimateView.ts:419` → `slots.taxEstimateFilingJoint` (12729) / `taxEstimateFilingSingle` (12730, "The rates for 2026, for one person filing alone."). Drawn at `TaxEstimate.tsx:217` over the two band tables.
- `form1040View.ts:195` → `copy.form1040Joint` (4550) / `form1040Single` (4551, "Single."). Drawn at `Form1040.tsx:72`.
A ONE run has `filing: 'single'` from row 0, so both print the single form with no edit. TRUE as arithmetic; it needs the reason in the passing's year.

**Where the first-year line goes.** One new slot, said only where `year === passedYear` (the plan's first year; the mark refuses a later one):
- Best single home: `yearTaxNotes(row, stateReading, spendingFrom)`, `taxEstimateView.ts:297-303`. Both tabs call it (`:421` as `yearNotes`, drawn `TaxEstimate.tsx:207` beside the year's figures; `form1040View.ts:205` in `notes`, under the form). It takes no calendar year and no mark: add an argument, or put the fact on `TableMeta` (made at `tableRun.ts:772`, beside `people`), e.g. `meta.passed?: { name, year }`, read off the draft. `meta` is the right carrier: Calibration, taxRuns and Estate need the same fact.
- On the Estimate tab the filing sentence sits away from `yearNotes` (tables are below). Consider printing it right after `filingWords`; on the 1040, right after "Single." is first-frame. UNSURE which fits his one frame at 1440x731; the notes lists are safe.
- Say it with both halves: "Sam passed in 2026, so for that year the law lets you file jointly. B9 doesn't hold what Sam was paid, so it uses one person's rates. Your real tax can be lower." Check the lean with the brief: joint without Sam's pay would show too little; single with Sam's pay unheld is not proven always high, so prefer "can differ" unless proven. FLAG.
- It must show when that year is picked, not on every year. Default year is the plan's first (`chosenYear` 269), so it is in sight on open.
- Future dollars: not a dollar sentence, no key in `EACH_YEARS_WORDS` needed.

Other text: `taxEstimateFloorTrack` 4537 neutral. `form1040Senior` 4598 "for people 65 and over" is the form's words, keep. `taxYearAxisPast` 12732 (age axis past the FIRST person's last year) cannot fire for one. `yearTaxNotes`' Pennsylvania line neutral.
`copy.taxYearWorking` 4541 neutral.

## 2. Tax → Calibration (`calibrationView.ts`)
- Lines per year by the row's own filing and `alive` (`:281-291`). Right for ONE.
- The two-people notes come from the rows, so they are silent: `alone = rows.findIndex(living 1 after living 2)` (`:799`) is -1 → no `slots.calibrationOnTheirOwn` (12991 "are on your own… one person's. They are lower than a couple's") and no `calibrationOnTheirOwnMiddle` (13010 "One of you usually passes sooner"). `meta.firstDeathHalfway` needs two (`tableRun.ts:490`).
- NEW for ONE: the brackets, gains and marketplace charts open at one person's lines with no reason. Add the first-year line to `chartNotes` (`:823`) where `shown[0]` is the passing's year (chart 'brackets' and 'gains').
- Medicare chart: a line drawn for income year t is t's own filing: one person's from year 0. Agrees with the engine (`jointReturnThrough` covers only years up to the passing's; the plan doc, "Left on the cautious side"). UNSURE: a passing BEFORE the plan leaves the bills of plan years 0 and 1 judged on joint lines; no chart here shows those lines, but the SURCHARGE column of Details (section 3) does show their result.
- `marketplaceCrossing.ts` has no couple key.

## 3. Tax Strategies (`strategiesView`, `summaryView`, `taxRunsView`, saved record)
| Where | Key | Today | ONE |
|---|---|---|---|
| `strategiesView.ts:377` (record superseded) | `copy.recommendRecordSuperseded` 2616 | "It may no longer fit the two of you." always | "It may no longer fit your plan." One line at his window is gated (comment 2601-2615, `e2e/rc-screens.spec.ts` `?vault=rec`) |
| `savedRecordCopy.ts` cause `inputs-changed` | `recommendRecordSupersededInputs(+Working)` | "Your numbers have changed since then." | true enough; a mark-only change typed no number. Consider "Your plan has changed since then." `savedRecordCopyFor(draft)` picks the Working map by `isDateRoute`: hand it ONE |
| `recommendationView.ts:99` (`ss-claim-fixed`, on EVERY recommendation) | `copy.recDiscSsClaimFixed` 2961 | "B9 assumes you each start Social Security at the age you entered." no condition | "B9 assumes you start Social Security at the age you entered" plus the survivor start. Builder gets no people count: `DISCLOSURE_BUILDERS` signature (`:94`) needs a param; `summaryView.ts:119` prints the same disclosures |
| `taxRunsView.ts:542` Details → Medicare | `slots.taxStratIrmaaLineNote` 13065 | "the line is $X for a couple and $Y for one person" always | "the line is $Y for one person." |
| `taxRunsView.ts:411` | `ageText` | ages joined "/" with "–" | one age, fine |
| `taxRunsView.ts:237,252` | axis off `people[0]` | | fine |
| `taxRunsView.ts:459` | `taxStratDetailsInheritedLeft` 10564 "goes to someone outside your plan" | an inherited IRA `leftTo: 'someone-else'` at its owner's death | see Estate trap E4 |
| `rothLinePlan.ts:69` | `slots.trayRothLineDetailMedicare` 10905 | "for {name}" one enrolled; "for each of you" two; "for each of you on Medicare" none named | one enrolled with a BLANK name gives `who = null`, `both = false` → "for each of you on Medicare". Must be "for you" |
| `rothLinePlan.ts:229,275` → `lineAbsentSentence` (`copy.ts:7452`) | reasons | `couple = alive.length >= 2`; forms for one exist (`who:'one'`, `living:'one'`, "you live longer") | `case 'no-discount'` has NO one form: "neither of you can get the marketplace discount" → "you can't get the marketplace discount" |
| `recommendationView.ts:673` `rothPlanReplacesStretches` | "both stretches" | not people | keep |
- Saved recommendation: status is by fingerprint of the solve's inputs (`src/store/savedRecommendation.ts:138`). It reads out of date ONLY if the fresh fingerprint is made from ONE's params. If the dispatch's fingerprint were taken off the raw draft and the mark left out of it, a couple's strategy would still read "holds". Test: mark a plan with a saved one → `superseded`; undo → `holds` again.
- `deriveSavedRecommendationStatus` also gets `exposure` (`exposureForDraft`): give it ONE.
- `taxRunsGate`, `metricWords`, `heroWords`, `strategies` nameplates: no couple words found.
- Heir bracket row and drawer: neutral.

## 4. Social Security page (`screens/retirement/socialSecurityView.ts`, `SocialSecurity.tsx`)
The page knows only each person's OWN benefit and a living spouse's part. It has no idea of a survivor benefit.
- `claimPeople` :132. `facts[1 - i] ?? null` and `people[1 - p.index]` (:152,:227,:700) are safe with one. `householdBenefits` takes one (`src/engine/socialSecurityBenefit.ts:238`). No crash.
- **S1. False "none".** `hasBenefitToStart` (`src/intake/benefitCut.ts:26`) is own pia > 0, or two people and the other's > 0. One left with no own record → `kind: 'none'` → `copy.claimsNone` 4877 "No one in your plan has a Social Security benefit" (`Shell.tsx:1971`), while the run pays the survivor benefit for life. Needs its own words and figure.
- **S2. Wrong figure.** `claimsReceives` (13082) / `claimsFixed` (13075): "You have … a benefit of about $X a year" is `benefits[i]` (:166), own record only. Once the survivor benefit runs, the engine pays the larger. A low earner reads the small one. Take it from the engine's year (`lateSpouseYear`, `src/engine/lateSpouse.ts`) or from the steady row's `socialSecurity`; do not re-derive.
- **S3. Settled.** `kind: 'all-claimed'` → `copy.claimsNoChoiceLeft` "Everyone in your plan has already started Social Security, so there is no starting age left to choose." → "You have already started your own Social Security, so…". The survivor start can still be ahead.
- **S4. Choices still make sense for one:** strategies move the OWN claim age; rows already hold the survivor benefit, so lifetime totals and break-even are right (`yearly` reads `r.socialSecurity`). But `claimsPhrase…`/labels say "starting at 70" of all Social Security: with a survivor benefit running, name it "your own benefit" or add one line: "The survivor benefit on Sam's record starts in 2027 in every choice."
- **S5. The survivor benefit needs one line** on this page (record's name, start age or "the earliest", and that the year Sam passed pays nothing on it until January: engine rule, `lateSpouse.ts` `lateDeathOffset`). Best carriers: `choices.fixed` (:232, printed beside the metric) and `claimsSettledView` lines (:669). `claimsSteps` (:693) should add a step: "You apply for the survivor benefit at 62, in 2028." How to apply for it was not checked: say no more than the age and year.
- **S6. "Every age" must be off** (`agePairs`, `agesSearch.ts:89`). Today a ONE draft with a choosable age gives `{kind:'pairs'}` with one-age lists: the tab is OFFERED (`Shell.tsx:2004`, `SocialSecurity.tsx:424`). Return `{ kind: 'none' }` for a marked plan at the top. `useAgesSearch` reads the same function. `spouseStartsFirst` is guarded (:79 `people.length !== 2`), `alone` rows too (:229), so nothing crashes; it is simply the search the brief says not to offer. After that `claimsSearch*` keys never print (`claimsSearchAloneNote` 4859 "the one left", `claimsSearchBlocked`, `claimsSearchLeftOut`, `claimsSearchRowAlone`).

Keys with plural lives and no one form (all unconditional):
| Line | Key | Text now | ONE |
|---|---|---|---|
| :517 | `slots.claimsMoreLine` 13094 | "over your lifetimes in the steady market" | "over your lifetime" |
| :516 | `slots.claimsSameLine` | same | same |
| :673 | `slots.claimsLifetimeTotal` 13084 | "Over the rest of your lifetimes, that comes to…" | "Over the rest of your life" |
| Shell 1971 | `copy.claimsNone` | "No one in your plan…" | "You have no Social Security benefit in your plan, so…" only where neither record pays |
| Shell 1971 | `copy.claimsNoneCut` | neutral, but its test is `people.some(pia > 0)`: must also ask the late record | |
| :222 | `claimsCoincideOne` 13069 | one form exists; "For Alex, … both mean 70" ("both" = choices) | "For you" |
| :229,:701 | `claimsFixedSpousalPending`, `claimsStepSpousalPending` | need a second person | silent |
| :228,:667,:702 | `claimsNoBenefit` 13081 | "You have no Social Security benefit in your plan." | false beside a survivor benefit: "no benefit of your own" |
| :372 | `claimsWhileWorking` 4893 | "hold back … your benefit while you work" | fine; also true of the survivor benefit |
| :350 | `birthMonthBlank` | one form exists by list length | fine |
- Cut: `countedPia` cuts the own figure. The late record must be cut too (plan doc). `cutLine` over the page (`SocialSecurity.tsx:466`) must stay true of both.
- `tight` (Shell 2006) counts `people.some(working)`: ONE only.

## 5. Health Care (`healthCareView.ts`, `healthPeopleView.ts`, `HealthCare.tsx`, `../healthSheetChrome.ts`, `turning65Words.ts`)
### Crashes and wrong builds
- **H1. `withMonth` (`healthCareView.ts:492`)** returns `[{...people[0]}, people[1]]`: for ONE that is `[p, undefined]`, length 2, handed to `buildControlPreviewParams` (:506). Runs only for someone 65 now with a blank birth month: a page crash there or a two-person build. Use `people.map`.
- **H2. `careHealthNote` (:389)** loops `[0, 1]`: ONE with a care cost → `slots.careHealthNotePartial` 13921 "a long-term care cost for you, and none for your spouse". Must be `copy.careHealthNoteEntered` 5992. No cost → `careHealthNoteBlank` is fine.
- `composeHealthSheet` reads `draft.filing` (`healthSheetChrome.ts:847,888,1164`), never the row's: `planForOne` MUST set `filing: 'single'`, or the step card and the conversion tile price at a couple's lines while the bars are one person's.
- `health.preMedicareCoverByPerson`, `medicareExtrasByPerson`, `longTermCareByPerson`, `lifeInsuranceByPerson` are index-aligned: the one left's entry must move to index 0.

### Conditions that go quiet by themselves
`medicareOneLeftYear` (:208, needs a count of 2) → `healthMedicareOneLeft` 13239 silent. `medicareEraYear(readout, 1)` equals the anchor, so the Medicare card takes the one-person arm (`healthSheetChrome.ts:1054-1066`: `healthFactMedicare`, `irmaaStepNowSurcharged`/`irmaaStepNowBase`), written and never shipped ("never minted by the intake"): read its words once. It prints "In your Medicare years, premiums could run about $X a year" (9879), undated, and X is the first and cheapest year: the couple's twin was dated and given `irmaaStepTrendNoteOne` 1713 for that very reason (comment 1034-1041). Give ONE the same: `oneFigureTrend` (:1018) is already built there, reworded "your Part B premium". Its test: `healthSheetChrome.test.ts:813`. All "while you're both on it" keys (`irmaaStepEraStart`, `…OnRampSpan`, `…OnRampOpen`, `…SurchargeBoth/OnRampOnly/EraOnly`, `…ExtrasAdd(Both|EraOnly)`, `irmaaStepNoEraYear`, `healthFactMedicareBoth/One`) sit in arms ONE never takes.
A birth month that splits the 65th year is safe: `medicareAnchor` (:90) and `medicareEraYear` (:100) both skip part years, so they stay the same row.

### Unconditional couple words on ONE's page
| Line | Key | Now | ONE |
|---|---|---|---|
| `healthCareView.ts:604,700` | `copy.healthChartTitle` 4919 | "Health premiums each year, for the two of you together" (steady: + ", in the steady market") | "Health premiums each year" |
| :613 | `healthHeroLine` 4937 | "in health premiums over your lifetimes in the middle future…" | "over your lifetime" |
| :709 | `healthHeroLineSteady` 4938, `…SteadyEssentials` 4940 | same | same |
| :407 | `verdictMedicarePriced` 1815 | "…on top of your spending, for the two of you." | drop the clause. Also `answerNotes.ts:209` (Snapshot/Analysis) |
| :411 | `controlHealthSurvivorNote` 1793, `healthSurvivorNoteEnhanced` 4954, `healthSurvivorNoteMedicare` 4956 | "If one of you is on your own later…" (one of three always prints) | drop the line |
| :414 | `healthOmissionsNoteMedicare` 4962, `healthOmissionsNoteOtherCover` 4960, and `stateTaxDisclosure.ts:249` `controlHealthOmissionsNoteStatePriced` 1765 / `controlHealthOmissionsNote` 1759 | "After one of you stops working or passes, you can ask Medicare to set the surcharge from newer income." | THIS is the brief's 20 CFR 418.1205(a) line: "After your spouse passes, or after you stop working, you can ask Social Security to use a newer year's income for the surcharge." Put it in the omissions keys' one form, not as a second sentence |
| :425 | `medicareExtrasSheetLead` 1771 | "B9 adds each person's premiums beyond Part B…" | "your premiums beyond Part B" |
| `healthSheetChrome.ts:1027` | `medicareExtrasPointerOne` 1777 | "…the amount for each of you." (entry under ~$4 a month) | "The line below gives the amount." |
| `healthSheetChrome.ts:1252` | `slots.healthFigStepAddEach` 10147 | "+~$1,100 a year each" | `healthFigStepAdd(addEach)` |
| :1224,1237,1238 → `irmaaStepPrice` `copy.ts:6883` | `bothEnrolled` false arm | "about $1,100 a year for each of you on Medicare. While you're both on it, that's about $2,200 a year." | **ALWAYS taken by ONE, and prints double the real cost.** "about $1,100 a year." `bothEnrolled` is a boolean from `medicareEnrolledP50 >= 2`; needs a third state from `draft.people.length` |
| :1224 | `irmaaStepNextLimitFirst` 10022 | "at least one of you still buys marketplace cover" | "you still buy marketplace cover" |
| :1237 | `irmaaStepNextDiscountShrinks` 10050 | same | same |
| :544,558 part arms | `acaCostMixedRoomPart` 9869 / `…PastPart` 9872 via `stillBuysCover` 6871 | "at least one of you still buys marketplace cover" (the year they turn 65, month in) | "you still buy marketplace cover for part of it" |
| :528 | `healthFactMixedPart` 1675 | "While you move to Medicare" | fine |
| :528,544,558 non-part | `healthFactMixed` 1672, `acaCostMixedRoom` 9851, `acaCostMixedPast` 9862 | "one of you is on Medicare and the other still buys" | ONE cannot reach it (a whole mixed year needs two people); assert, don't word |
| :809 | `acaCostNetFull` 9684 family | "Each person's price rises every year" | "The price" |
| `turning65Words.ts:35` | `healthTurning65BlankBoth` | needs two blanks | silent; `healthTurning65Blank/Both/Medicare/Whole` take `mid`, fine |

### "Each of you" tab
`HealthCare.tsx:53` label `copy.healthTabPeople` "Each of you"; tab shows iff `view.people !== undefined` (:349,:357). For ONE leave `people` out at both producers (`healthCareView.ts:590` and `:712`): the page already draws a single Cost tab in that case. Otherwise ALL of these print: `healthPeopleTitle`, `healthPeopleBandsDescription`, `healthPeopleYearsDescription` ("the chart for the other of you"), `healthPeopleOwnMiddle`, `healthPeopleSteadyAdds`, `healthPeopleOwnMedical` ("one figure for the two of you"). `healthPeopleMarketplaceSplit`/`MedicareSplit` need two (`both()` :231). COST: the age-range bars (before 65, 65 to 79, 80 on) go with the tab; a fair loss.
- `personPremiumTotal`/`premiumsByPerson[0]` align once params hold one.

### Before the passing
Pre-plan incomes for Medicare (`health.irmaaMagiSeed`) are the couple's joint ones: keep whole. `irmaaStepCrossedLater` credits them as "you entered", fine.
Printed on the page nowhere: that a plan-year-0/1 surcharge was judged on joint lines. Not needed.

## 6. Estate → Flowchart (`screens/estate/estateView.ts`, `Flowchart.tsx`)
**CRASH today for ONE:** `:200` casts `meta.people` to a pair; `lastYear(b)` (:201) reads `undefined.lastAge`. No one-person form exists. The view is built only when the page is open, so nothing else breaks.
- The minimal cut: `const solo = meta.people.length === 1`; `t2 = lastYear(a)`, `left = 0`, `first = null`, `between = null`, `payout = null` (:277), exactly the shape of `together`. The page component already draws `first === null` / `between === null` (`Flowchart.tsx:165-170`).
- `step('second')`: `who` (:261) `[survivor.label]`; heading (:263) today "Then Sam passes at the end of 2058" via `estateThen` 13854, or `estateHeadingBoth` 13856 "You both pass" → use `slots.estateHeading(passes(you), year)`: "You pass at the end of 2050". Title keeps `estateHeirsGet`.
- `savingsKinds` (:158) with `split === null` prints one "Pre-tax" line: right; `pretaxEndByPerson` is not read.
- `:369` `estateAllToOne` is already gated by `one === null`.

| Where | Key | Now | ONE |
|---|---|---|---|
| `Flowchart.tsx:137` | `copy.estateIntro` 5910 | "What the one left has when the first of you passes, and what your heirs get after that." | "What your heirs get when you pass." STATIC in the component, also over the waiting words: needs a prop or an `intro` on BOTH arms of `EstateView` |
| `:344` | `estateTaxTaxable` 5931 | "No income tax on its growth before the second of you passes." | "…before you pass." |
| `:375` | `estateLifeFirstOnly` 5939 | "B9 counts a life insurance policy only when it pays the one left. If a policy pays your heirs, they can get more than this." | "B9 doesn't count your life insurance here. If a policy pays your heirs, they can get more than this." |
| `:335` | `estatePayoutLeftOut` | needs a payout | silent |
| `:366` | `estateOwnForms`, `estateLeavesOut`, `estateBeforeTax`, rest | neutral | keep |
- **E1.** `policies` (:347) reads `draft.lifeInsuranceByPerson`. If `planForOne` drops the policy so it never pays, this line vanishes and the heirs' figure reads as all of it. The own policy must stay readable, or carry a flag.
- **E2.** `careSaleTOf(draft, meta)` (:211) reads care by index and `meta.people`: after re-indexing it is right for one ("once nobody is left at home" in `careHomeStart` becomes the one).
- **E3.** Late one's accounts under the typed name: Estate groups by kind, no name printed. Fine. An inherited IRA's label comes from `accountSources` with its owner ("Sam's IRA inherited in 2019"): the holder is now the one left. Brief: Sam's name stays where a thing was Sam's.
- **E4.** `goesAway` (:232), `leftTo === 'someone-else'` on an inherited IRA SAM held: it already left at Sam's passing. Merged as "yours", it would be counted for life and go away at the second step (:270). Brief says "all of Sam's count as yours"; the user's own answer says otherwise. OPEN CALL; also its yearly withdrawal pace is by the old owner.
- Docs to touch: `estate-flowchart.md`. Tests: `estateView.test.ts` runs every seed in both markets (`requestsOf`); a marked seed gets the net-worth cross-check free.

## 7. Re-entry gate, staleness, save flow
- `reentryChrome.ts:243 composeReentry(scenario, …)` takes the RAW saved scenario (two people), `IntakeApp.tsx:1073`.
  - `allRetired` (:255) `every(retired)`: Sam still marked working gives `reentryIntro` 2253 "Markets and pay change" for a retired one left. Read the one left only.
  - `benefits` (:277) prints both rows (blank second name → `copy.personSpouse` "Your spouse") under `reentryBenefitsLegend` 2272 "Social Security at full retirement age, as you entered it". Keep Sam's row by name (it is still in the run); a blank-named one-left at index 1 reads "Your spouse": WRONG, must be "You", and the late one "Your spouse".
  - Balances: both people's, summed by kind. Right.
  - `stalenessAppDefault` 2290 "how much one of you spends on your own" (:298, a share value compare): suppress for a marked plan whose expenses card was saved since; else the 75% IS in use, so word it for one.
  - `PRICING_FAMILY_PHRASE.spending` → `stalenessPricingSpending` 2456 "your spending if one of you is on your own", `stalenessMethodSpending` 2467 "the one left's spending". Exposure (`stalenessExposure.ts:201`, `survivorMedicalLeanForRun`) is off ONE's built params, so I expect false; pass ONE at `IntakeApp.tsx:1029`. The other `hydrated.draft` reads there (:1027 to :1073: left-over moved, cost stale, typed below, `missingRequiredFacts`) need ONE too, or the gate asks facts of Sam.
- `answerNotes.ts:209`: section 5's `verdictMedicarePriced`. `medicareExtrasTypicalNote` takes ONE's view: `medicareExtrasTypicalOne`, `who` = name or "You".
- `shell/staleLines.ts:111` `staleLaterStop(+Spending)` "when the first of you stops working": needs both working (`laterStopFor`), silent.
- `stateTaxDisclosure.ts:62,110,131` `verdictResidualStatePAFirst` "once the first of you stops": by `spendsFromFirstStop`, silent for one (`laterStop.ts:18` `bothWork`). Trap: called with the RAW draft it prints.
- `SaveFlow.tsx:94` `solo = scenario.people.length === 1` → `recoveryIntroSolo` 1333 exists ("Choose something you will remember…") against `recoveryIntro` 1331 "Choose something you will both remember." A marked plan SAVES two people, so `solo` stays false: test the mark too.
- `SetRecoveryWord`, `ExportConfirm`, `RecoveryFlow`, `RestoreFlow`, unlock: no couple words ("After you pass, someone you trust…").

## 8. Settings (`screens/settings/settingsView.ts`, `spendRuleRows.ts`, `assumptionRegistry.ts`)
Feed ONE at `Shell.tsx:2320` (`trayDraft` is already the answer's). Then:
| Line | Seat / key | Now | ONE |
|---|---|---|---|
| :255-261 | `survivor-ratio`: `assumptionSurvivorRatioLabel` 1974 "Spending for one of you, as a share of spending for two", `…Help` 1981 | always | Only while the 75% rule is still in use for a card not saved since; then drop the row |
| :434 | `medicare-extras` | `([0, 1] as const).map(…)` → a second line "Your spouse's Medicare beyond Part B: …" from `extrasValue(d, 1)` | map `d.people`. `profileExtrasOf(personName)` ok |
| :417 | `medicareExtrasTypicalBoth` | needs two typicals | One form exists |
| :442 | `assumptionLongevityValue` 2023 | "B9 gives each of you a lifespan" | "gives you a lifespan" |
| :448 | `survivor-ss`: `assumptionSurvivorSsName` 2027 "Social Security if one of you is on your own", `…Value` 2028 | always | "Social Security on Sam's record"; the value sentence stands, plus the start used |
| :449 | `outlive-order`: `assumptionOutliveName` 2030, `…Value` 2031 "One of you lives longer in some futures" | always | drop the row |
| :292 | `settingsOneTimeSaleLine` 9135 | "drops to $250,000 after the first year one of you is on your own. The law can give someone on their own $500,000 for 2 years… B9 doesn't count that" | For ONE the engine DOES give $500,000 through the year after the passing (`engine/homeSale.ts` `homeSaleDeathOffsets`): "up to $500,000 for a sale by 2027, then $250,000." A late one in care: `singleOnly` (plan doc) |
| :294 | `settingsOneTimeHeirLine` 3307 | "comes to one of you… the other would still get it" where `heirIndex` set | drop; `planForOne` must decide Sam's own gifts |
| :385 | `assumptionInvestmentTaxLine` 9143 | "over $250,000 together, or $200,000 on your own" | "over $200,000" |
| :399 | `working-year-tax` name 2094 "Tax while either of you is still working"; value 2095 "Neither of you works now" | always | "Tax while you still work"; "You don't work now" |
| :374,:367 | state rows | neutral | |
Registry `assumptionRegistry.ts:414-461`, the working arm, `methodologyLines` (:329) filters by flags, none of them the head count:
- `…CheckSurvivorYear` 2142 "B9 can't know the month one of you passes…": drop. (Its own first-year fact is now the reverse: the year Sam passed pays nothing on his record.)
- `…CheckSpouseMedicare` 2243 "One of you may be on the other's health plan": drop.
- `…CheckLeftOverSaved` 2224 "while you're both living": say "while you work".
- `…TaxOmissions` 2101 "for whoever still works": ok, or "while you work".
- `…CheckFirstStop`, `NoLaterPremiums`, `StatePayFirst`, `StateTaxFirst`: by `spendsFirst`, silent.
- The completeness test (`settingsView.test.ts:44`, `requiredSeats()`) walks couples, so a row dropped for ONE passes; `requiredSeats` must keep the seats.

`spendRuleRows.ts` already splits on `couple = d.people.length > 1` (:57), tested for one (`settingsView.test.ts:757`, helper `onePerson`). Its one gap:
- **:98-101 `agePast`** has no couple test: past the move's age it prints `slots.spendStyleAgePast` 13964 "If your spouse is later alone, B9 uses your spouse's age." (`second` = `tablePerson(d, 1)`, blank). ONE: "You are already 82, so this cut never comes."
- Measured "of 100" lines (`settingsSpendRuleRestartM` and kin) are already couple-only.
- A style's age tests read person 0: for a one left who was Profile's second person the age changes from Sam's to theirs. Right by the engine's own restart rule, but the box in Retirement expenses was typed for person 0.
Settings' intro/footnote/Display drawer: neutral. Display's time axis is "the first person's age" → ONE's person 0.

## 9. Future dollars (`futureDollars.ts`, `futureDollarsWords.ts`)
- `raise()` walks the value's own keys; per-person fields are lists of any length. One-element lists are safe. A NEW field on a ledger row, on the after-run-out years or on the fan fails typecheck in `ROW`/`LATER` until sorted, and at run time throws. A field on `TableMeta` does not (meta is spread, `:247`).
- `DOLLARS_ON` (:294) needs a row only for a new page. The mark's card is a drawer on Family ('none').
- Couple words only in `EACH_YEARS_WORDS`' four life-insurance notes (`copy.ts:3383-3389`, "the first year one of you is on your own"), picked by the plan's one-time mix: silent once no payout item exists.
- The survivor benefit rises with prices like any benefit: no `futureIncomeLow` note owed.
- A test sentence here names today's dollars in a new Cash Flows table only.

## 10. Medicare elsewhere on these pages
- `taxRunsView.ts:505-528` the Medicare table: 'irmaa-line' = first line at the row's own filing for the bill two years on. For ONE single from row 0. The 'surcharge' column of plan years 0 and 1 (income from before the plan, joint lines) can look low beside the single line two columns over; one clause where the passing is within two years: "Bills for 2026 and 2027 use the joint returns before Sam passed." UNSURE it earns its place.
- `calibrationView` Medicare chart: same reading.

## 11. A test that catches the rest
Sweep every view named above on a marked plan for: `/\b(both|each|one|either|neither|first|second|last|other|two) of you\b|you('|’)re both|you both|your lifetimes|your spouse|on (your|their) own|for two\b|a couple/i`, with "both" alone allowlisted (choices, lines, dollars). The brief's four phrases miss: `either of you`, `neither of you`, `the first/second of you`, `you both`, `lifetimes`, `on your own`, `a couple`, "each person", "for each of you" in `aria`/chart descriptions, and the static intro in `Flowchart.tsx`. Run the plan in both name states (typed, blank), as either person, retired and still working, with a style, a care cost, an inherited IRA, 65 with no month.
