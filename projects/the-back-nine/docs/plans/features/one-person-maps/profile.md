> Working map for Part 2 (read on `b651c5a57`, 2026-12-24, before the build). Line numbers are that commit's. **Delete this folder before the lane's ready.**

# Map: Profile + setup, for a plan where one of two has passed
Paths under `src/ui/screens/profile/` unless they start with `src/`. "pair" = the stored two-person draft; "one" = `planForOne(pair)`; "late" / "left" = the two people. PV = `profileView.ts`, D/ = `drawers/`. **[U]** = my reading or advice, not proven by code or stated in the brief.

## 0. How every card and drawer works
- Page: `ProfilePages.tsx:83-98` picks a pure composer by screen (`familyView`, `incomeView`, `savingsView`, `expensesView`, `goalsView`, `netWorthView`, `blueprintView`), all over the RAW store draft (`src/ui/shell/Shell.tsx:2774-2778`, `draft={draft}`, `model={model}`). Notes page = `Notes.tsx` (text only, no change).
- Card = `CardView` (PV:189-199): id, kind, name, `rows`, ONE `note` string, `target`. `ProfileCard` draws `note` under the name in grey (`src/ui/kit/ProfileCard.tsx:74`). So a quiet card note = join into `note` (PV pattern: `notes.join(' ')`, PV:467, 1033, 1120). Page-level lines = `CardsPageView.lines` (PV:216).
- Drawer: `drawerHost.tsx:67-161` switches on `DrawerTarget.kind` (union at PV:93-162; `cardIdOf` PV:1284, exhaustive). One drawer at a time per host; `open()` bumps `seq` (key), so opening another target REPLACES the open one with no exit and no unsaved ask (`drawerHost.tsx:205-211`). `DrawerBodyProps` (`D/drawerProps.ts`) has NO "open another drawer" callback.
- Save path for all: buffer (`D/useDrawerBuffer.ts`) -> `saveEdit(model, build, own)` (`D/drawerSave.ts:176`) -> `checkEdit` = `validateDraft` on before and after with every field touched (:109-131) -> `commitEdit` (:158-164) -> `model.update(() => after)` + `recomputeAfterEdit`.
- **TRAP: a Save with nothing changed is a no-op.** Builders return `d` itself when form equals seed; `commitEdit:160` returns false when `draftIdentityKey` is equal. "This typed figure is already right for one" can never be recorded unless the builder writes the household record's "saved since" entry even when no box moved. Then `isDirty()` stays false, which is fine: `onSave` still runs (`D/ProfileDrawer.tsx:193-199`).
- **TRAP: `validateDraft` runs on the pair**, so per-person rules (birth year, stop age, claim window, pia ceiling, age-beyond-model `src/intake/sanity.ts:381-424, 492, 598-611`) still judge the late one. Pre-existing trips are "held" and don't block other cards, but `src/ui/planMove.ts` / `asOfYear` keep ageing the late one (`src/store/setupDraft.ts:191`), so new trips appear on a move (`problemsBroughtIn`, `drawerSave.ts:135`, printed by the balances drawer).
- **TRAP: `missingRequiredFacts` (`src/intake/intakeMap.ts:292-`) walks both people**: a late one with no pay, stop age or claim age blocks every answer. Read it on `one`. But its `personIndex` / `accountIndex` / `oneTimeIndex` then index `one`, and `src/ui/missingFactDoors.ts:43-79` turns them straight into Profile targets on the PAIR. **Index map needed.**

### The index trap (largest in this area)
Profile targets are positional on the pair: `person|salary|social-security|work-invest {index:0|1}`, `income {index}`, `account {index}`, `one-time {index}`. `one` has the left at index 0. If the late one is index 0, every door made from `one` opens the wrong person. If `planForOne` drops any stream or inflow, `income-N` / `one-time-N` shift too. Accounts have `accountId` doors (`liveDoor`, `drawerHost.tsx:52-56`), only where the door sets it. Known outside doors with positions:
- `src/ui/missingFactDoors.ts:43,46,47,76,79` and `newAccount` (first `working` index).
- `src/ui/screens/settings/settingsView.ts:446` hard-codes `social-security index: 0` for the cut: opens the LATE one's drawer when person 0 passed. `settingsView.ts:434` loops `[0,1]` over `extrasValue`.
- `src/ui/yieldEstimateFlag.ts:67` (has `accountId` where the account has an id).
Safest [U]: keep streams, accounts and inflows in place and in order in `one` (zeroed rather than removed), and export one function that maps a `one` person index to the pair's.

### Profile rows that are really run reads
Called with the pair today; they must read `one` and map the index back:
- `extrasValue(d,i)` PV:920 -> `medicareExtrasView` builds params and returns a vector by RUN index (`intakeMap.ts:1870`).
- `cardPrices` / `marketplaceFigures(d)` PV:870-871: B9's price is for everyone under 65 on the marketplace.
- `isDateRoute(d)` = anyone `working` (`intakeMap.ts:241`): PV:805, 831, 847, 897, 1158 and `blueprintView.ts:758`. **If only the late one worked, the pair is still a "date" plan while the run is all-retired**: Profile would show "Expenses while you work", the money picture and "once you've both stopped".
- `bothWork` / `laterStopFor` / `anyUnder60` / `spendsFromFirstStop` (`src/intake/laterStop.ts:13-60`).
- `medicalOwed`, `workingYearCostStaleness`, `workingYearLedgerForRun`, `oneTimeYearRange`, `isWorkingOwner`, `chargesMedicareOnceAnswered`.

### Words
- `tablePerson(d,i)` (`src/ui/workbench/tableRun.ts:497-508`): typed name wins; unnamed index 0 = "You" (`you: true`), index 1 = "Your spouse". **An unnamed late person 0 reads "You has passed" and an unnamed left person 1 stays "Your spouse".** The mark needs a name for person 0, or its own words. "You for the one left" needs a rule in `planForOne`, since a typed name always beats "You".
- Card bands: `profileKindClient: 'You'`, `profileKindCoClient: 'Your spouse'` by INDEX (PV:366, copy.ts:5334-5335): wrong way round when person 0 passed.
- Account names come from `ownerIndex` unless `a.name` is set (`enteredAccountName`, `tableRun.ts:516-527`). Re-owning the late one's accounts in `one` renames "Sam's 401(k)" to the left one's. Stamp `name` with the old words BEFORE changing `ownerIndex`. Stamping a name also changes `kindAndTreatment` (PV:1187) and inherited twin numbering (:522).

## 1. Family (add the mark here)
### Tree of the person drawer
`familyView` PV:361-389 -> card `person-0|1` -> target `{kind:'person',index}` -> `drawerHost.tsx:80` -> `PersonDrawer` (`D/FamilyDrawers.tsx:43-153`).
```
ProfileDrawer (title = tablePerson label, icon person, note = birthYearMoves lines, errors = check.elsewhere)
  DrawerFields (2-column grid)
    TextInput name            (Fact person.name, spans 2)
    WholeInput birth year     (Fact person.birthYear; onEdit tracks typed text so the notice shows before Save)
    Select birth month        (Fact person.birthMonth; first item "none" clears the key)
    Select sex                (Fact person.sex)
    Select work status        (Fact person.workStatus)
    WholeInput stop age       (Fact person.retirementAge, only when retired)
```
Nothing sits after `DrawerFields` (closes :150), so the quiet line goes between :150 and `</ProfileDrawer>`.
- Form `PersonForm`, seed `personFormFrom`, builder `buildPerson` (`D/familyFields.ts:49-94`): writes only what changed. `ownPersonField` (:145) maps rule fields. Save at `FamilyDrawers.tsx:62-66`.
- `buildPerson` side effects: a work-status change clears pay, re-asks work investment, clears `couldJoinPlanAtWork` + `stoppedInvestmentIncome`, drops pre-tax premiums, and drops `laterStop`/`stopTogether` when moved to retired (:66-92). **Never implement the mark as "set the late one to retired"**: undo could not give those back. The mark writes ONLY the household record.
- `birthYearMoves` (:116) prints claim-year and stream notices; silence it for a marked late one, or its "would start later" lines are false.
- `useDrawerEdit` is generic: extend `PersonForm` / `PersonField` with the mark's fields, one buffer, one Save.

### Existing patterns to copy
| Need | Copy from |
|---|---|
| Quiet line that opens more in place | `D/YieldFormFields.tsx` folded arm: a `Button secondary sm`, `onUnfold`, then focus to the revealed `h3 tabIndex={-1}`. State `yieldOpened` in `AccountDrawer.tsx:184-188` |
| Link-looking quiet button | `MissingFactLines.tsx:65`, `setup/StillNeeded.tsx:39`: `text-blue-ink underline underline-offset-2`, `min-h-11 wide:min-h-8`. Or `Button variant="quiet"` (`HeirsDrawer.tsx:98`) |
| Section with a rule above | `<section className="flex flex-col gap-3 border-t border-stone-300 pt-6">` + `h3 text-body font-medium` (`ExpensesDrawers.tsx:446`) |
| Year box | `WholeInput` + `copy.profileInvalidYear` (`FamilyDrawers.tsx:89`) |
| Age box | `WholeInput` + `copy.profileInvalidAge` (:139; `IncomeDrawers.tsx:151` with a window line under it) |
| Yes / No | `ChoiceGroup<'yes'|'no'>` with `copy.profileYes/No`, value null = none checked (`TaxDeductionsDrawer.tsx:37-41, 121-129`; `CareDrawer.tsx` tail `yesNo()`) |
| Refusals under a box | `check.fields.X` -> `error`; the builder returns `{ok:false, fields}` (`lifeInsuranceFields.ts` `buildLife`) |
| Help lines | `p.text-label.text-stone-600`; several = `HelpList` |
| Warning before Save | `ProfileDrawer note` (:71, a `role=status` strip that never scrolls away) |
| Two-press action | Delete: `onDelete` + `deleteNote` (`ProfileDrawer.tsx:143, 203-215`), direct `commitEdit` + `onClose` (`AccountDrawer.tsx:282-286`) |
No "undo" control exists in Profile. Options: a toggle in the buffer + Save (fits the drawer contract), or the Delete-style commit.

### Advice for the mark [U]
- In place inside `PersonDrawer`, not a second drawer: a nested open would drop the person drawer's unsaved buffer unasked. If a new target is made anyway: extend `DrawerTarget`, `cardIdOf`, `DrawerFor`, `FactDrawerId`.
- Hide the line when: `readOnly`; `useSetupPeriod() !== null` (`D/setupPeriod.ts`, the stepper shares this drawer); the OTHER person is already marked. On a marked late one show the answers + undo instead.
- Refusals must cover the engine's own (`src/engine/lateSpouse.ts:92-115`), else a saved mark builds no answer with nothing named as needed:
  - passed year whole, after their birth year, not after `startCalendarYear`;
  - "Yes, had started" keeps the typed claim age, but the engine refuses `startedAge > passedYear - birthYear` and ages outside 62-70. Typed claim 70, passed at 66, "Yes" = a contradiction: ask for the age;
  - survivor start age 60 up to the survivor maximum, and not before `passedYear - left.birthYear - 1`;
  - born before 1943 with a start past full retirement age is refused: the page owes that household a reason;
  - needs both birth years and the late one's `pia`: decide what the card says when blank.
- **Moving the plan's year: do NOT call `asOfYear` / `movedToYear` from the mark.** `D/balancesFields.ts:10-27`: a saved plan moves in the balances drawer AND ONLY THERE, with every balance entered (an old balance in a new year is the rosy side). The offer should be a door to `{kind:'balances'}`. It moves to TODAY's year (`movesToYear`, :101), so a passed year after today is simply invalid. A door needs a new callback from the host.
- `fact stamps`: a new top-level key must be added to `DRAFT_FACTS` (`src/ui/workbench/factRegistry.ts`, `Record<keyof ScenarioDraft>`), stamped with `<Fact stamp=...>`, and drawn by the field walk (`factRegistry.test.tsx`, opens every drawer over `factDrafts`). `saved since` entries belong to the same key.
- **Undo "to the byte" vs cards saved since.** After the mark he may re-save Expenses with one-person figures. The brief's record holds only WHICH cards were saved, not the old figures, so undo cannot restore them. Decide and say it: keep replaced figures in the record, or word undo as "the figures you saved since stay".

### Family's other rows
- State drawer (`FamilyDrawers.tsx:155`): `payTaxException` reads `draft.people.some(working)` on the pair (:160): use `one`.
- Heirs card/drawer: `heirsIntro` "when the second of you passes" (copy.ts:5894). `profileFamilyIntro` "The two of you..." (5326). `sexHelp` "each of you" (131), `birthMonthHelp` fine.
- Late card: keep rows; add "Passed in 2026". Its "Work: Still working" row (PV:372) reads wrong.

## 2. Income (PV:474-606)
| Card | Save | Marked |
|---|---|---|
| `salary-i` (PV:476-487) | `buildSalary` `D/incomeFields.ts:41` | drop for the late one |
| `later-stop` (488-507, only `bothWork`) | `buildLaterStop` `D/laterStopFields.ts` | drop. Pair may still say both work: gate on `one`. Stored `laterStop.personIndex` points into the pair |
| `ss-i` (508-527) | `buildSocialSecurity` `incomeFields.ts:69` | late: keep the record card, but "Starts at 67 (2029)" and "Claiming: Yes" are wrong; show what the mark said. The household cut box `socialSecurityCutPct` lives in either drawer |
| `invest-i` (528-539) | `buildWorkInvest` -> `writeWorkingYearInvestment` | drop for the late one. **Trap:** help says a jointly owned sum is entered ONCE, under whoever stops LAST (`workInvestmentJoint`, copy.ts:427): that may be the late one's slot, and then the left one's interest leaves the tax figures (rosy). `writeWorkingYearInvestment` zeroes slots for `retired` only |
| `income-k` (540-556) | `buildOtherIncome` `D/otherIncomeFields.ts:62` | note `survivorNoteFor` ("Pat would keep 50% if Sam passes first") must become past tense for the late one's; for the left one's own, `incomeSurvivorNote` has no meaning |
| `one-time-k`, home sale | `buildOneTime`, `buildSale` `D/oneTimeFields.ts:94, 232` | row "For: Sam / Both of you" (:181-187) |
| `retired-income` | `buildRetiredIncome` | none |
| `tax-deductions` (441-470) | `buildTaxDeductions` `D/taxDeductionsFields.ts:97` | past loss, below |
- **Late one's income arithmetic:** `survivorPct` applies from the owner's death; `startAge`/`endAge` are the OWNER's ages (`src/intake/otherIncome.ts:113-145`). Re-owning a stream to the left one must shift those ages by the birth-year gap, or it starts and ends in the wrong years. Stored `income.survivorPct` box legend: "If this person passes first..." (copy.ts:574).
- **Add income defaults to person 0** (`src/intake/incomeForm.ts:52`): with person 0 passed, a new pension lands on the late one and pays only its survivor share. Owner lists show both people everywhere: `IncomeBoxes.tsx:60-72`, `OneTimeDrawer.tsx:149-164`, `AccountDrawer.tsx:208, 311`, `D/LoanBoxes.tsx:54-68`. New records should default to the left one and offer them alone. `TrayRecordDrawers.tsx` reuses `IncomeBoxes`, `LoanBoxes`, `PurchaseBoxes`.
- **Gift dated later that was the late one's:** the saved item has `heirIndex` + `leftTo` ('other-member' = still comes, 'someone-else' = gone). `oneTimeInflowParams` only passes them when `people.length > 1` (`src/intake/oneTimeInflow.ts:206`), so on `one` a gift left to someone else would be PAID IN FULL: rosy. `planForOne` must drop it. The brief's table doesn't name this.
- Dated home sale: legend "main home of both of you" keys on `opened.people.length >= 2` (`HomeSaleDrawer.tsx:218`); the pair always has 2. Exclusion is $500,000 only through the year after the passing (engine does it; plan doc, 3).
- SS drawer lines: `ssSpousalNote`, `ssStopEarlyNote` read wrong in the late one's drawer.

### Past loss ("opens with the half")
- Stored `lossCarryover {amount, year}`; counted only for the plan's first year (`src/intake/lossCarryover.ts:13-18`). Form seed `taxDeductionsFormFrom` (:32).
- **Trap 1:** seeding the half makes seed = half, so `form.loss === seed.loss` writes nothing (:103). Good for a plain close, but if saving only the property-tax box marks the CARD as "saved since", the stored FULL loss then counts whole: rosy. Either mark per field, or on any Save of this card write the half through.
- **Trap 2:** an older year's loss opens blank (:35) and must stay blank. `taxDeductionsLossPasses` "After one of you passes, B9 assumes half..." (copy.ts:5386, drawn `TaxDeductionsDrawer.tsx:178`) must go. Card row PV:459 prints the full typed figure: needs the note with the half.

## 3. Savings (PV:699-736)
- Shows accounts whose owner is `working` on the pair (:704). The late one's deposits must drop (they stop) even while the pair says working. Same gate in the account drawer: `ownerWorking` (`AccountDrawer.tsx:206-207`) opens deposit boxes; the closed line today is `profileDepositsRetired` "Deposits stop when work stops" (:530-535).
- `premadeAccounts` and `firstWorking` (`AccountDrawer.tsx:633`) can pick the late one.
- Empty words `profileSavingsNoneWorking` "Neither of you works" (PV:725). `profileLimitHsaFamily` "covers only one of you" (copy.ts:5357).
- Limits: `depositLimit` sums one owner's accounts per family (`sanity.ts:237-253`). If `one` re-owns accounts and KEEPS the late one's deposits, both people's deposits hit one limit. Strip deposits, match, HSA employer money and `depositSteps` first.

## 4. Net Worth (PV:1194-1268, `NetWorth.tsx`)
- Rows: name, `kindAndTreatment` + owner label (:1201), mix, owed basis (:1204), balance date. Total stays whole. No row has a note slot: `NetWorthRowView` has `detail`, `owed`, `entered`; page `notes` (:1263) is the place for household lines.
- `balanceSheetView.ts:253` also calls `netWorthView(d)`.
- **Brokerage basis line** (brief: "part of it may reset to the value on the day Sam passed"): best home = `AccountDrawer.tsx:376-387`, under the cost-basis box, `kind === 'brokerage'`, not a bank (`form.bank`), and ALSO in `HoldingsFields` where the account lists what it holds (each line has its own basis, `mixHow === 'lines'`, :451-468). Joint and late-owned alike: B9 holds no joint ownership, so show it on every brokerage account. [U] a second home: the balances drawer's `balancesNoteBasis` (`balancesFields.ts:137`).
- Owner select stays (Profile keeps both). `accountOwnerHelp` "If you own it together..." (:219) goes.
- `otherHasHsa` note (`AccountDrawer.tsx:470-474`, `accountFields.ts:456`): two HSAs are refused for a couple (`kindHsaBothSpouses`, `intakeMap.ts:424-425`). On `one` the block lifts, so hide the note. The mark can therefore turn a blocked plan into an answered one.
- **Inherited IRA in the late one's name (GAP, not in the brief).** Its schedule reads the heir's birth year from `people[ownerIndex]` (`src/intake/inheritedIra.ts:41-52`). Re-owned to the left one it silently runs on the wrong life; `inheritedFactsProblems` may also name it. Law differs too (a successor's ten-year clock). `leftTo` 'someone-else' means it is not hers at all: counting it is rosy. Needs a rule and words.
- Similar: accounts in general carry no "left to", so "all of Sam's count as yours" is an assumption; the brief wants "under the name typed".
- Loans: owner words `loanOwnerWords` (`D/loanFields.ts:65`) "Both of you". Couple test `opened.people.length > 1` (`LoanDrawer.tsx:53`, `LoanBoxes.tsx`) is always true on the pair. No run code reads `owner` (grep of src/engine, src/intake), so whole is automatic. The codec refuses owner != 'first' on a ONE-person saved plan (`src/shared/scenarioCodec.ts:1031`): never encode `one`.

### Under 59½ line
- Card `retirement-hold` shows while `anyUnder60(d)` or already held (PV:1074-1083): on the pair it shows when only the LATE one is under 60. Use the left one's age.
- **Fact:** by default (`retirementAccountsHeld` absent) B9 spends these accounts and charges NO 10% penalty; the card already says so (`retirementHoldRowNo`, `retirementHoldOpenHelp`, copy.ts:5797-5804). With "leave them alone" on, each account opens the year its OWNER turns 60 (`retirementOpensIn`, `laterStop.ts:54`). After pooling, the late one's accounts take the left one's age: a left one of 55 with a late one of 62 has accounts open today that shut on the mark. The line "money left in Sam's name can be taken without the 10% tax, and B9 doesn't count that" is true only when the hold is ON; word it for the hold, or it contradicts the row. `holdShutLines` loops both people (`LaterStopDrawers.tsx:173-185`).

## 5. Expenses (PV:798-848)
### Retirement expenses: `LivingDrawer` (`D/ExpensesDrawers.tsx:161-461`), `buildLiving` (`D/expensesFields.ts:353-399`)
Order on screen: what it covers -> one figure or line by line -> copy offer -> amount + unit (or `BudgetLineList`) -> medical -> totals box -> `SpendStyleSection` -> survivor's share.
- The note goes at the top of the body (:284) or in `ProfileDrawer note` (seen before Save): figure in use + "When you save, every line counts in full".
- **The figure is NOT 75% of the total.** One figure: `m + r*(S - m)` (`budgetlessSurvivorSpending`, `src/engine/simulate.ts:567`). Budget: essential lines in housing, utilities and other, plus medical, stay WHOLE; the rest times r (`isSurvivorSticky`, `src/budget/budgetModel.ts:34-37`; `compileBudget`). `r` = the household's own `survivorSpendingRatio`, not always 75. So "the share for one person (75%), medical whole" understates a budget plan. `planForOne` can scale each non-sticky line's `annualAmountReal` and reconcile `annualSpendingReal` through `commitBudgetPatch` (validateParams refuses a mismatch).
- The hold figure is stepped too (`simulate.ts:936`): step `holdFigureReal` the same way. If `annualSpendingReal` is stepped and the hold isn't, `holdFigureNotes` can say the hold is above the spending.
- Medical row and box: whole, both faces.
- **Any Save in this drawer (a style change, a medical figure) turns every line to 100%.** At a 75% share a scaled line jumps by a third. Never rosy, but surprising. Say it before Save; or mark only when a spending box moved (`livingSpendingStaged`, :407) [U].
- The survivor section (:445-458) and row `profileRowSurvivor` (PV:822): drop once saved for one. While unsaved, it still sets the share in use: if he edits ONLY that box and saves, "saved since" makes the edit pointless. Hide it on a marked plan.
- `startRateNow` (first-year draw share) comes from the run on STEPPED spending; the drawer shows typed figures. `livingSpendingStaged` only holds it back when he edits. Withhold it until the card is saved for one.
- `SpendStyleSection`: `couple = draft.people.length > 1` (:103, 361); Guardrails' ages belong to PERSON 0 (:300-309, labels :385, 415; `spendStyleAgesWhose` :380). If person 0 passed, `one[0]` is the left one: the rule's age clock changes people. Hand this section `one`-based people.
- Help lists: `spendCount` "the two of you" (copy.ts:198); `livingCoversWorking`, `profileLivingWhenWorking` "both stopped" (5706-5708); `spendLeaveOutFor` (`src/intake/budgetForm.ts:348`); `profileExpensesIntro` "What the two of you spend" (5694); `essentials` words have a `couple` arm already (copy.ts:13942).
- **Route flip:** where only the late one worked, budget years change meaning. Date route = counted from the stop; retired route = from the plan's first year (`yearOf`, :252; `windowHelp` :249). A line "from year 3" becomes `startCalendarYear + 3`. Decide and say it.

### Expenses while you work: `WorkingCostDrawer.tsx`, `D/workingCostFields.ts`
- Card only on the date route (PV:831-846): drop when the left one is retired.
- Engine share: `workingYearCostForYear` = `s + r*(W - s)`, s = sticky budget part or medical (`simulate.ts:1370-1375`). s is read from the RETIREMENT budget, not from W's own lines; and if `one`'s budget is already scaled, sticky is unchanged, so order doesn't matter. W INCLUDES premiums (`premiumsReal`), so they shrink to 75% as well.
- `buildWorkingCost` returns `d` when `w` and `leftOver` are unchanged (:266): the "same figure is right" Save writes nothing.
- W's staleness for a kept or confirmed W compares with a quote built from spending (`src/intake/workingYearQuote.ts:331-341`): run on `one`, a stepped quote can make W stale by itself (kind 'confirmed': any move). Work it out on the pair, or step both.
- Pre-tax premium boxes are per working person by pair index (:370-381); `pretaxPremiumsByPerson` must be cut to the left one's, and the late one's part is no longer pre-tax.
- `workingYearLeftOver {kind:'saved', quotedReal}`: the left-over moves (pay gone, W stepped), so it reads "moved" (`saved-moved`). Fine, but the question then asks again.
- Words: `workingCostCovers` "until you've both stopped" (672), `workingCostSpendHelp` (679), `profileWorkingWhen` (5720).
- Copy offers between the two cards (`CopyLinesOffer`, both drawers) copy TYPED (two-person) lines: after one card is saved for one, copying from the other brings figures for two. Say so or withhold until both are saved.

## 6. Goals (PV:1058-1160)
| Card | Save | Marked |
|---|---|---|
| `retirement-i` (1065-1072) | person or later-stop drawer | drop the late one's; target must be `person` for the left one, not `later-stop` when the pair says both work (:1071) |
| `retirement-hold` | `buildHold` | §4 |
| `mix-path` | `D/mixPathFields.ts` | none |
| `health` (1088-1124) | `buildHealth` `D/goalsFields.ts:119` | below |
| `medicare` (1128-1143) | `buildMedicare` :171 | drop the late one's extras row and section (`GoalsDrawers.tsx:486`). Look-back income typed on joint returns: stays as typed; add the 418.1205 line. `profileMedicareIncomeHeading` OK. `irmaa-seed` step = anyone 64+: use the left one's age |
| `long-term-care` `careCard` (999-1016) | `buildCare` `D/careFields.ts:110` | drop late row; below |
| `life-insurance` `lifeCard` (1019-1036) | `buildLife` `D/lifeInsuranceFields.ts:87` | below |
| `purchase-*` | `D/purchaseFields.ts` | none |
| `money-picture` (945) | working-cost drawer | only on `one`'s date route; it runs `workingYearLedgerForRun(d)`: read `one` |

### Health care before Medicare
- Shown while anyone is under 65 (`showsCoverBeforeMedicare`, `intakeMap.ts:239`): pair shows it for a late one of 62 beside a left one of 70. Use `one`.
- Drawer loops `draft.people` for cover (`GoalsDrawers.tsx:224-300`): skip the late one. `form.covers` is a pair written whole by `writePreMedicareCover` (`steps.ts:262`): keep the late slot as stored, or undo is not to the byte.
- **Price typed for two:** `enrolledPremiumMonthlyToday` + `slcspMonthlyToday` are one quote for `quotedPeople` (:95). It was for two exactly when `quotedPeople(pair)` holds both. Then it is owed again on `one`: `planForOne` must drop both prices, so `missingRequiredFacts` names them (`enrolledPremiumLabel`, `slcspLabel` -> health door). If typed for the left one alone, keep it. With `marketplaceArea` set (NC, FL, PA) B9's own price for one fills the gap by itself: nothing is owed, unless he typed over it.
- The drawer must then open those boxes blank with a line saying the old price was for two. The machinery exists: `pickCover` empties and remembers quotes per group (:158-172), but only on a cover change. Saving a new price overwrites the old for-two price (undo again).
- `marketplaceQuoteYear` rides beside prices (`carriedPrices`): drop with them.
- **Cover through the late one's job**, three shapes, none says whose job: (a) `employerPlanCoversRetiredMember === true` with the late one working and the left one retired under 65; (b) `laterStop.coversBoth`; (c) the left one's `preMedicareCoverByPerson` = `cobra` or `former-employer`: may be either person's old job, so ASK. In (a) `one` is all-retired, `missingRequiredFacts` stops asking coverage, and `coverKindOf` reads marketplace: a price is owed only if none is held. Someone still working who was covered by the late one's plan: nothing in the draft says so.
- COBRA length: help says 18 months (copy.ts:380); `cobraIsOver` / `cobraInYear` count from the stop ages of the people (`intakeMap.ts:1371`). On `one` the late one's stop is gone, so cobra from their job is dated from the LEFT one's stop: wrong year, possibly "over". Law allows 36 after a passing.
- Section `asksCoverage` (:82) "While one of you still works": gone on `one`. `couldJoinPlanAtWork`, `stoppedInvestmentIncome`: gone.
- Limit line reads `draft.people.length` for the poverty line and "two people" (:179-181): must read 1 (one person's limit is lower, so two people's reads rosy). `healthQuoteLead` "each of you turns 65" (316-317), `healthQuoteWho*` slots (8919-8965).
- Health Care's Action Items tray prints these same cards (`Shell.tsx:2050`).

### Long-term care
- `careFormFrom` opens a never-answered card on home care for BOTH (`careFields.ts:84-89`); a Save then writes both: the late one gets a saved $ care cost. Harmless if `one` drops it, but it breaks "everything typed stays". Write the late slot back as stored.
- `careBoxesShown(form)` / `careStopsLiving` / `careHomeSaleOf` use `some(inCareHome)` over both (`src/intake/longTermCare.ts:40-45`): **if only the late one had a care home, `stopsLiving` and the care home sale would stay on.** On `one` with the late slot gone they switch off by themselves: check `planForOne` cuts the array, not just the person.
- Care sale: legend and `careSaleMain(joint, single)` name both amounts (CareDrawer tail; copy.ts:5854, 13850); `buildCareSale` passes `couple: true` (`careFields.ts:46`).
- `careIntro` "for each of you" (5811), `careSaleHelp`, `careStopWorking`.

### Life insurance
- Late one's policy never pays. Card note + drawer line: "If it is still to come, add it as an inheritance or gift" (target `{kind:'new-one-time'}`; a door from a drawer needs the host callback, plain words don't). [U] The one-time drawer's year range starts in the plan's first year and asks whether money dated in the save year is already in the balances: a natural fit.
- The left one's own policy "pays nobody here": `neverPaysWhy` has no arm for it, so add one in `lifePolicyNotes` / `lifeCardNotes`. `lifePaysLegend` names the other person. `lifeIntro`, `lifeLands`, `lifeOnePolicy`, `lifeNotCountedSecond`, `lifeCardBefore65*` all speak of two. Hide the entry sections, keep the stored key.
- `buildLife` validates BOTH people's forms: a half-typed hidden section could refuse with nothing on screen. Don't seed the late one's section as editable; write it back as stored.

## 7. Blueprint (`blueprintView.ts`, `Blueprint.tsx`)
- `BOTH` loops: net worth columns :294-314, goals tiles :441-516 (stop, claim, Medicare at 65 for a late one: must go), ages :578-584 ("Alex 63 · Sam 65" for years after the passing), ISE cells :623-627, people :648.
- "Both of you" labels :293, :654, :673.
- `stopAnchor` (:349) uses `isDateRoute(d)` on the pair (:758) but the answer is `one`'s: a pair that "works" with a `headline` answer reads `unknown` forever ("After work stops"). `draftStopTimes(answer.draft, ...)` expects the committed draft: know whether `answer.draft` is pair or `one`.
- Layout is hard two-column: `Blueprint.tsx:151-160` (two connector spans, `grid-cols-2`), :248, :257, `laptop:col-span-2` :284. One column needs its own arm.
- ISE owner via target index (`ownerOf`, :231-251) on the pair.
- Options: a single person column on `one` (index map for targets), or both columns with the late one's holding only their accounts. The brief says "Profile keeps both"; the events and ages can't.

## 8. Setup (`src/ui/screens/setup/`)
- Not for a new plan for one, but a SAVED plan can be re-walked (`Stepper.tsx` `balancesYear`, `stepperView.ts:210-212`), so a marked plan reaches it: `setupPage`, `stepOwesFacts`, `stepFinished`, `openQuestions` (`every retired`, :381), `stepWaitsOnFamily` (:342), `missingBlock` all read the pair. Feed fact lists from `one`, then map doors back.
- `targetForField` (:113) maps rule fields (`people.0.pia`) to doors: these come from `validateDraft` on the pair, so indices are right there. Two index bases in one file: keep them apart.
- `NewPlanDrawer.tsx` uses `d.people[1]`: unaffected if the store draft stays a pair.
- A kept setup in the browser (`setupDraft.ts`) runs version steps on half-typed drafts (landmine `docs/landmines.md:1643`): the shape-49 step and codec must tolerate absence.

## 9. Typecheck will and won't help
- Widening `ScenarioDraft['people']` lists, in this area: `blueprintView.ts` 447-510, `IncomeDrawers.tsx:112`, `WorkingCostDrawer.tsx:371`, `familyFields.ts` 35, 78, 123, `incomeFields.ts` 17-105, `lifeInsuranceFields.ts` 45-72, `profileView.ts` 370-1092, `NewPlanDrawer.tsx:42`, `stepperView.ts:179` (scratchpad `widen.txt`).
- If Profile only ever gets the pair, a separate `PairDraft` type for Profile avoids casts and stops anyone handing it `one` [U].
- It will NOT flag: `d.people[i]?.` (PV:276, 409, 647), every `([0, 1] as const).map` and `BOTH` loop, `people.length > 1` tests that stay true on the pair, by-person arrays (`lifeInsuranceByPerson?.[i]`, `longTermCareByPerson`, `medicareExtrasByPerson`, `preMedicareCoverByPerson`, `workingYearInvestmentByPerson`, `pretaxPremiumsByPerson`), copy strings, and `isDateRoute` on the wrong draft.

## 10. By-person and by-index keys `planForOne` must cut or re-point (seen from Profile)
`people`; `enteredAccounts[].ownerIndex` + `.inherited`; `incomeStreams[].ownerIndex`; `oneTimeInflows[].heirIndex/leftTo`; `loans[].owner`; `laterStop.personIndex`, `stopTogether`; the five by-person arrays above; `health.employerPlanCoversRetiredMember`, `couldJoinPlanAtWork`, `stoppedInvestmentIncome`; `careHomeChanges`; `workingYearCost.pretaxPremiumsByPerson` (and `workingYearCostStarted`'s); `workingYearCost` itself when nobody left works; `lossCarryover`; `holdFigureReal`; `filing`; `setWithdrawals` from a person's pre-tax money (`personIndex`, `src/shared/model.ts:5015`); `keptWhatIfs` levers naming a person or an account (`claim-age.personIndex`, model.ts:5990).
