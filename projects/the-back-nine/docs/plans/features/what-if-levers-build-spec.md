# What-if tray: new levers (build spec and handoff)

Written 2026-12-23 by the session that started this lane, for the session that finishes it. It stands alone: read it, then
build. Branch `wt-whatif`; the lane's first commit is `0544438ee` on top of main's `d4fd6598c`.

**State: PARKED HALF-BUILT. The branch does not typecheck.** The model and the bundle writer know three new lever kinds.
The codec, `stableIds.ts`, the runner, the rail tables and the tray do not. Section 4 lists the steps left, in order.

Every `file:line` in section 6 (the map) was read at `d4fd6598c`. Commit `0544438ee` then moved lines in
`src/shared/model.ts` (about +40 below line 3912) and `src/intake/whatIf.ts` (about +50 below line 225). Before this branch
lands, re-anchor or drop this file's line citations (`pnpm doc:reanchor`, after the rebase), or delete this file once the
build is done: it is a handoff, and the roadmap is the shipped record.

## 1. What the household gets

From the build menu, in this order. The first two land together in one saved-shape step.

1. **A separate stop year for each of you.** In the Action Items tray, where both people work, one of them can work past
   the first stop: who, how many more years, at the same pay or a smaller job's pay, and whether that job's health plan
   covers both. Or "stop together" on a plan that has a later stop. The tray shows each person's stop as a year.
2. **A new income or account.** A what-if can add a pension or other income, or a new account, without changing the plan.
   The "goal" half (a big purchase) waits for another lane's big-purchase record: it becomes its own lever kind later.
3. **Loan changes and new loans** (after 1 and 2): a tray lever, then a later start month on `LoanRecord`.
4. **Stress-testing a what-if** (last): feed a kept what-if into the stress copy.

No engine change and no `intakeMap` change for 1 and 2. Each lever writes a COPY of the draft through fields the plan
already has (`laterStop` / `stopTogether`, `incomeStreams`, `enteredAccounts`), and the plan's own builders compile the
copy. A plan with no such what-if runs byte for byte as before. Every engine or `intakeMap` commit message carries
`engine identity: predicts none` (or the keys it means to move).

## 2. Decisions already taken (do not reopen)

1. **Three new lever kinds: `later-stop`, `new-income`, `new-account`.** One kind per record type, so typecheck names
   every home a kind must be added to. `stop-year` keeps its meaning: the FIRST stop, as a calendar year.
2. **The later stop is saved in the plan's own frame**: `LaterStopV23` (who, whole years past the first stop, optional
   yearly pay, `coversBoth`), or the explicit `together`. Never a second calendar year. Insight 167 is the reason: a kept
   edit stored in another frame than the thing it edits was refused every time the date answer moved. The tray SHOWS each
   person's stop as a year; one pure composer turns (year A, year B, pay, cover) into the two levers.
3. **An income gets an optional `id`** (`IncomeStream.id`, new at this shape step). Without it a kept what-if that was
   applied to the plan and then run again would pay the pension twice, the rosy side. The lever's stream carries a
   required id; the arm refuses a stream the copy already holds.
4. **A new account opens at $0 and takes deposits only.** An opening balance would be money the household does not have.
   It carries its mix as entered (`manualBlend`), never a ticker, lines, 1099 figures or inherited facts. It is offered
   only where its owner works (a retired owner's deposits compile to nothing). A second owner's HSA is refused by name
   (the run holds one HSA owner).
5. **New accounts apply before every other lever**, whatever the bundle's order (`applyBundle` now sorts them first): a
   `mix` lever rewrites every account on the copy, so the two orders would otherwise run two different what-ifs.
6. **`coversBoth` has no safe default.** On a plan with no later stop the tray asks it and holds the row (Refresh and
   Apply wait) until it is answered. Never assume yes.
7. **A later stop alone can be applied to the plan** (it is a fact, unlike the date). The plan's date then moves, so say
   beside Apply that B9 finds the date again. Beside a `stop-year` lever Apply stays withheld, as today. A new income and
   a new account apply as the spending "add" line does: the record lands in the plan under the id it was kept with.
8. **A what-if never runs a date search.** "Works three more years" answers with better odds at the same first stop,
   never with an earlier date. That is an open register entry (*A what-if has no date of its own…*), not this build.

## 3. Rules that bind this build

- **The saved shape moves one step at a time.** Main is at 23. Build the step as main's number plus one (24 while main is
  23). Other lanes also have a step open (long-term care, the new year, the shifting mix). The first lane to land keeps
  the number; every other lane renumbers when it rebases over it. So keep the literal in as few places as the step's
  pattern allows and write down every place it is typed. **Typed so far:** `src/shared/model.ts`:
  `CURRENT_SCHEMA_VERSION = 24`; the step list in the comment above it ("22 → 23 and 23 → 24"); the history comment on
  `CurrentScenario` ("at 24"); the type names `WhatIfLaterStopV24`, `WhatIfIncomeStreamV24`, `WhatIfAccountV24`; "schema
  version 24" in the comments on `IncomeStream.id`, the lever kinds list, the three new types and the three rows of the
  lever table's comment. `src/intake/whatIf.ts`: "schema version 24" in the header's three new bullets and the three arm
  comments. Add each new place to this list.
- **Insight 151 (a version ladder blinds the tests that guard it).** The 23 → 24 step names the LITERAL successor, never
  `CURRENT_SCHEMA_VERSION`. The version-23 absolute pin is a `toEqual` on the whole decoded plan. The step refuses a plan
  labelled 23 or lower that carries a field only 24 writes (copy `versionNineteenFieldIn`, the last bump that added a
  lever kind). `FLOOR` in `schemaVersionFloor.test.ts` rises in its OWN commit after the step.
- **A half-typed setup must cross the step.** `climbSetupDraft` shares the ladder, so the new step also runs on setups
  kept in the browser: every read tolerates blanks, and a throw there makes a kept setup unreadable. Prove it on a record
  kept by the version-23 build (`src/store/__tests__/setupDraft.test.ts` has the version cases). `workingYearCostStarted`
  was added inside version 23 with no bump: never put it in the refusal list.
- **Insight 167, the year roll.** `asOfYear` (`src/store/setupDraft.ts`) re-dates only the `roth` lever inside kept
  what-ifs. The new levers hold ages, years-past-the-stop and a yearly figure, none counted from the plan's first year, so
  none needs it. Check that again if a field's frame changes.
- **Insight 096 (a run's key is only as closed as its argument list).** Each new kind needs a row in
  `READS_BEYOND_ANSWER_KEY` (`src/ui/workbench/whatIfRun.ts`). `false` compiles too: decide it. All three arms read only
  what the answer's key carries (who works, the ids on the lists), so `false` is the pick; write why in each row.
- **Insight 203 (a "not offered" rule enforced as an engine refusal).** Refusals belong in `applyBundle` and the tray's
  offers. `laterStopRefusal` (`src/engine/dateSearch.ts`) throws on a smaller job at $0 or less: the codec and the tray
  must stop that before any run.
- **Insight 188 (a stored rate's unit).** `colaPct` is a fraction; `annualRealToday` and `LaterStop.payReal` are a YEAR's
  figure even where a box shows them by the month. Test from the typed text through to the engine's figure.
- **Insights 193, 201, 046, 180, 150** also bite: a money-counted-twice guard keys on when balances were entered; never
  fall back from a missing id to a list position; a codec that checks finiteness but not range lets a bad figure through
  (the new arms reuse the plan's own checks so the ranges come with them); a guard put in one host misses its siblings
  (the tray's forms need the same refused-text guard the Profile drawers have); what an old build does with a new save
  is proven only by running that build.
- **Stress-testing a what-if: never save the stress sizes** (the register's *Stress Test runs on the plan as it stands
  only…*). Its owner tag asks for a scope call before the build.
- **The register is frozen.** File an entry only if it can change the household's own answer or a screen in use.
- **Shared files** (`copy.ts`, `model.ts`, `copyGuard.test.ts`): change only this lane's own keys and blocks, never
  reorder. Another lane is rewording the tray's EXISTING words: leave every `tray*` and `workbenchRail*` key alone, put
  new keys in a block of their own, and tell that lane which rows were added. A key that starts `roth`, `sequencing` or
  `control` must carry a hedge or the copy guard fails.
- **The mix lane** will change the tray's existing `mix` lever row (its words will say a what-if holds one mix for life
  in place of a saved path). Expect a small conflict there at rebase: keep both.
- **App words** follow `docs/app-words.md`: Enter, Choose, Add / Delete / Save; "stop working", never retire; "deposit";
  "balance"; B9, never "the tool". The later-stop card is "If one of you works longer" and its job "a smaller job": reuse
  the `laterStop*` keys.
- **Tests:** vitest by named file with `--maxWorkers=2`, never all of `src/ui`. `pnpm typecheck` never reads `e2e/`.
  One fresh reader reviews the feature once; fix what it confirms; no second round.
- **Look at every changed page** at 1440x731 (scale 2) and 390x844, with made-up figures.

## 4. Steps left, in order

**Done in `0544438ee`:** `model.ts` (the kinds, their fields, the income id, version 24) and `whatIf.ts` (`TARGET`, the
three `ARMS`, five new refusals, new accounts first). New refusal kinds: `later-stop-one-works`, `income-already-there`,
`account-already-there`, `new-account-owner-not-working`, `new-account-second-hsa`.

1. **`src/shared/scenarioCodec.ts`**: three `LEVER_ARMS`.
   - `later-stop`: `choice.kind` in `WHAT_IF_LATER_STOP_KINDS`; `later` checks `choice.laterStop` with the plan's own
     later-stop check; `together` refuses a `laterStop` field. Target `household`.
   - `new-income`: the plan's own stream check, a required `id`, owner inside the people. Target `income:<id>`.
   - `new-account`: the plan's own account check, a required `id`, `valueToday` exactly 0, `manualBlend` present, kind
     not `inherited-ira`, and `ticker` / `holdings` / `yieldForm` / `inherited` refused. Target `account:<id>`.
   - The plan's streams accept the optional `id` (never blank) and refuse two streams with one id.
   - `versionTwentyFourFieldIn` (a stream's `id`, or a kept lever of a new kind; every access guarded) and the 23 → 24
     step after the 22 → 23 one. Update the header's ladder comment.
2. **`src/shared/stableIds.ts`**: `LEVER_IDS` (`later-stop` none; `new-income` the stream's id; `new-account` the
   account's id, never `[]`). `IdBearingPlan` and `idsInUse` count each stream's id.
3. **`src/ui/workbench/whatIfRun.ts`**: `READS_BEYOND_ANSWER_KEY`, three rows, `false`, each with its reason.
4. **`src/ui/workbench/railChrome.ts`**: `LEVER_TARGET` (`later-stop`, `new-income:<id>`, `new-account:<id>`);
   `KIND_COLUMNS` (`later-stop`: `pay-0`, `pay-1`, `marketplace`; `new-account`: its `PUT_IN` column by kind;
   `new-income`: none today, since `other-inflows` is one-time money); the five refusals' words (`REFUSAL_KEYS` or
   `WordedRefusal`); `applyState` (decision 7: a later stop applies with a note; a new income or account applies);
   `railOffers` gains what the new rows need (who works, the plan's later stop, whether a new account is offered).
5. **The later-stop rows** (`trayView.ts`, `ActionItemsTray.tsx`): where both work, one row per person with a year, and
   sub-rows for the one who stops later (which job, its pay, cover for both). The composer returns null where the result
   equals the plan's own. When the two cross (A now stops after B) drop the pay and ask cover again; never carry B's job
   to A. Bounds: first stop inside the date window, the gap inside `LATER_STOP_YEARS_MIN..MAX`; refuse in words, never
   clamp. Hand `stopWords` the COPY, not the plan's draft. With one worker the single stop row stays as it is.
6. **The readers typecheck will not find** (each tests a lever kind by hand; section 6A lists them): `applyState`,
   `withoutHidden`, `probabilityView.ts` (the plan's last stopper printed under the what-if's ring), `stopNotes` in
   `analysisRuns.ts` (two different last stops merged into one line), `ruleScope.ts`, `holdsLever` in `Shell.tsx`.
7. **New income**: split `OtherIncomeDrawer.tsx`'s field body into a shared component; the tray wraps it in the kit
   `Drawer`, saves through `buildIncomeStream` and runs `validateDraft` on the copy. An edit must carry the id by hand
   (`buildIncomeStream` rebuilds the record from its fields). A new left section "Income"; the row copies the "added"
   spending row, whose name reopens the form. An annuity's form says B9 takes no price out of savings.
8. **New account**: a small tray form over `buildAccount` (name, owner, kind, deposits, the hand mix). Row under Savings.
   The Edit drawer's `AddMenu` gains Income and Savings groups; gate each item, not the whole menu (it is hidden today
   without a budget).
9. **Copy keys**, in one new block in `copy.ts`, each with its `copyGuard.test.ts` example.
10. **Tests** (section 6E): the codec's fixtures, pins and refusals; `whatIf.test.ts` for each arm and refusal and the
    order rule; `railChrome.test.ts`; `trayView.test.ts`; `stableIds.test.ts`; `setupDraft.test.ts`;
    `keptWhatIfRoundTrip.test.ts`. No test holds `laterStop` in a what-if today: seeds `dip` (both work, stop together)
    and `datetwostops` are the starting points.
11. **`docs/architecture.md` §7.3**: the version-24 judgment, field by field, in the style of version 19's, and the
    mermaid ladder.
12. **Review, pictures at both sizes, land.** Then the floor commit. Then items 3 and 4 (section 6F).

## 5. What the code and RightCapital evidence said

- The real plan can hold separate stop years and a smaller job. A what-if has one stop-year control for the household and
  none for the second person's later stop or the smaller job's pay.
- A what-if can add only a new spending line, and only for a household with an itemized budget. A pension, an annuity or
  a new account has to go into the real plan first. RightCapital's tray shows one retirement-age box per spouse and has
  an Income section (`docs/research/rightcapital-ui-reference.md`).
- A loan is entered once, starts today, and may carry an early payoff year. A what-if cannot change it, no loan can start
  later, and its yearly balance is not shown.
- Stress Test runs only on the real plan. To stress a what-if it has to be applied first.
- RightCapital's tray can also turn savings into an annuity; B9's new-income lever adds the income only and takes no
  price out of savings. That purchase is a separate unbuilt item.
- No register entry exists for per-person stops or for a new income or account in a what-if.

## 6. The map (read at `d4fd6598c`; nothing was run)

Paths are under `src/` unless named. `AT` = `ui/screens/retirement/ActionItemsTray.tsx`, `TV` = `.../trayView.ts`, `RC` = `ui/workbench/railChrome.ts`, `WR` = `ui/workbench/whatIfRun.ts`, `WI` = `intake/whatIf.ts`, `SC` = `shared/scenarioCodec.ts`, `PV` = `.../probabilityView.ts`.

**Bottom line.** Items 1 and 2 need no engine change: a lever edits a COPY OF THE DRAFT and `intakeMap` rebuilds the run from it, and the draft already holds `laterStop`, `incomeStreams` and `enteredAccounts`. Five traps to design for: (1) Probability prints the PLAN's last stopper under the what-if's ring; (2) an income has no id, so a kept what-if applied once and run again would count the pension twice (rosy); (3) a new account's opening balance is money from nowhere (rosy); (4) an "add account" lever and a `mix` lever give different answers by order; (5) Profile's drawers save to the store, so the tray can't mount them as they are.

### A. How a lever works today

1. **Type.** `WHAT_IF_LEVER_KINDS` (12) `shared/model.ts:4830-4844`; fields table `WhatIfLeverFieldsV6` `:4906-4929`; `stop-year` = `{calendarYear}` `:4907`; spending add = `{op:'add', line}` `:4909`; spending ops `:4848`; `KeptWhatIfV6` `:4945`.
2. **Offer.** `railOffers(draft, planStop)` `RC:264`: `stop` = years `start..start+10`, `planYear`, `working[]` (`:266-274`). The Shell builds it from the COMMITTED answer's draft (`ui/shell/Shell.tsx:1270-1276`).
3. **Row.** `trayView` `TV:467`; the stop row `:478-499` (one row; label `workbenchRailStopLabel`; notes `stopWords` + `workbenchRailStopNote`; control `{kind:'stop', value, min, max}`). Added spending lines: their own rows from `pending` `TV:575-587` (`added` = the green dot). Control union ends `TV:111`; section ids `TV:144` (no `income` yet); left column order `TV:852-855`.
4. **Edit.** `AT:473-501`: slider + whole-number box; outside the window it is refused in words and holds Refresh and Apply (`useHeldWords` `AT:172`, `refusedBoxHeld` `AT:264`); `stopCommit` `TV:961` returns null at the plan's year. A new line: Edit drawer's `AddMenu` (`AT:1281-1285`) opens `LineDrawer` (`AT:1301`), which mints an id with `freshStableId(idsInUse(draft) + pending line ids)` (`AT:1360`) and calls `setLever` (`AT:411`). `canAddLine` is true for an itemized budget only (`TV:858`).
5. **Bundle.** One lever per target: `withLever` `RC:351`. `pending` (tray) against `own` (committed by Refresh): `ui/workbench/useWhatIf.ts:223-243`.
6. **Apply to the copy.** `applyBundle` `WI:610` runs each arm (`ARMS` `WI:418`) in BUNDLE ORDER on a draft copy. `stop-year` writes nothing to the draft: it returns `stopOffsetYears` (`WI:419-427`), refused if all are retired or outside 0..10. Spending add pushes the line, refused if its id is already there (`WI:442-445`); all lines commit once at the end (`:630`).
7. **Run.** `whatIfRunFor` `WR:656` > `copyRunFor` `WR:734` > `copyBasesFor` `WR:704` > `buildTableBase(copy, plan's outcome, which, {offsetYears})` `intake/intakeMap.ts:1660` > `buildCandidateParams`. It never runs a date search (section B).
8. **Save.** `keptWhatIfs` on the plan. Codec: `LEVER_ARMS` `SC:1184`, `checkKeptWhatIfV6` `SC:1289` (known kinds, one per target). It never checks that the target still exists (`SC:1179-1181`).
9. **A gone target** is refused by name in the arm (R21, `WI:54`), worded by `refusalWords` `RC:871` / `REFUSAL_KEYS` `RC:833`, shown in the footer (`AT:290`) and on Probability.
10. **Apply to the plan.** `applyState` `RC:412`: a bundle holding `stop-year`, `mix` or a stock fall is withheld (`:414-422`). Otherwise the copy's draft is written (`useWhatIf.ts:274-280`) and the plan recomputes.

**Every home a new kind must be added to.** Typecheck finds these: `model.ts:4830` and `:4906`; `SC:1184`; `shared/stableIds.ts:35`; `WI:264` (`TARGET`) and `WI:418` (`ARMS`); `WR:240` (`READS_BEYOND_ANSWER_KEY`); `RC:328` (`LEVER_TARGET`) and `RC:610` (`KIND_COLUMNS`); a new refusal kind needs `RC:833` or the `WordedRefusal` list `RC:821`; a new control kind needs a `case` in `AT:472`.
**Typecheck does NOT find these** (they test one kind by hand): `applyState` `RC:414`; `withoutHidden` `TV:1230` (grouped rows); `PV:2836` and `PV:2885`; `ui/ruleScope.ts:151`; `Shell.tsx:1064` (`holdsLever`); `floorUnread` `RC:543` (already right: any other kind returns false).

### B. Separate stops

**Real plan.** `ScenarioDraft.laterStop?: LaterStopV23` (`model.ts:4423`): `{personIndex, years, payReal?, coversBoth, payPeriod?}` (`model.ts:125-141`). `years` counts from the FIRST stop, whole, 1 to 20 (`shared/incomeBounds.ts:34-49`). `payReal` absent = the same job. `coversBoth` is required. "Neither" = `stopTogether: true`, never beside `laterStop` (`SC:1872-1874`). The first stop is not saved: it is the answer's date.
- **Read by** `laterStopFor` (`intake/laterStop.ts:15`), only while BOTH work, > `DateSearchInput.laterStop` (`intakeMap.ts:1771-1774`) > `buildCandidateParams` (`engine/dateSearch.ts:235-257`): that person stops at Y + years; a smaller job ends their deposits and match at Y; no cover for both ends their cover at Y. `intake/laterStop.ts` is two reads; the engine half is in `dateSearch.ts`, there is no `engine/laterStop.ts`.
- **Validation:** `buildLaterStop` `ui/screens/profile/drawers/laterStopFields.ts:34` (who, years, job, pay above $0, covers; each blank refused); codec `checkLaterStopV16` `SC:841`; engine `laterStopRefusal` `dateSearch.ts:134`. One worker, or one already retired: never asked, never run; a move to retired clears it (`familyFields.ts:11`).
- **Today's `stop-year` lever on a plan with separate stops** moves the FIRST stop; the later one keeps its gap (Y + years). So "moves everyone" is right only where they stop together. The row's note says "the first of you" (`RC:807`).

**Date search.** A what-if runs one fixed year, 16,000 futures (`WR:6-11`), at the lever's year or else the plan's own year. The result card is the what-if's odds at that year beside the plan's odds read off the committed curve (`WR:350-360`). It gives no date for the what-if. Register, open: *A what-if has no date of its own…* (`docs/backlog.md:3512`; measure the search's cost first). So "Sam works 3 more years" answers with better odds, never with an earlier date.

**Smallest design (my pick).** Keep `stop-year` as the first stop. Add ONE household-wide kind, `later-stop`: `{choice: {kind:'together'} | {kind:'later', laterStop: LaterStopV23}}`, in the plan's own frame (years after the first stop: insight 167).
- **Arm:** refuse unless `bothWork`; write the copy as the drawer does (`withoutLaterStop`, then `laterStop`, or `stopTogether: true`). Codec arm: reuse `checkLaterStopV16`. No engine or `intakeMap` change: `dateInputFor` reads the copy (`intakeMap.ts:1598-1603`).
- **Tray:** where both work, one row per person with a calendar year, plus sub-rows for the one who stops later: which job, its yearly pay, cover for both. One pure composer turns (year A, year B, pay, cover) into the two levers: first = the earlier year, a `stop-year` lever only if it differs from the plan's year; gap > 0 = `later`, gap 0 = `together`; null where it equals the plan's own. Two `setLever` calls are safe (it reads a ref, `useWhatIf.ts:223`). One worker: today's single row unchanged.
- **RightCapital** also shows one retirement-age box per spouse (`docs/research/rightcapital-ui-reference.md:314`).

**Traps.**
1. **Wrong name under the ring:** `PV:2289` reads `lastStopperOf(answer.draft)`, the plan's, and hands it to the what-if's ring too (`PV:2589`, `:2606`). Read each side's own copy (`copyOf`, `PV:2363`).
2. **"One year" lines:** `stopNotes` (`ui/screens/retirement/analysisRuns.ts:463-472`) prints one line from `sides[0]` where the FIRST stops match, so two different last stops read as one. Compare `lastStop` too. `docs/landmines.md:1775`: `stopYear` is the first stop; use `firstRetiredYear` / `stopTimesOf` (`ui/workbench/tableRun.ts:71-82`), which read the run's own people and are right.
3. **The stop row's words** read the plan's draft (`TV:493`): hand `stopWords` the copy.
4. **When the two cross** (A now stops after B), `personIndex` flips: drop the pay and ask cover again, never carry B's job to A.
5. **`coversBoth` has no safe default:** on a plan with no later stop, hold the row until it is answered (`useHeldWords`).
6. **Bounds:** first stop 0..10 (`DATE_OFFSET_WINDOW_TOP`, `dateSearch.ts:80`); gap up to 20. Refuse in words; never clamp.
7. **Apply:** `later-stop` alone can be applied (it is a fact, unlike the date), but the plan's date then moves about a year earlier per extra year (`docs/plans/features/separate-stops-build-spec.md`, *Measured first*), so the plan afterwards is not the pair compared. Say so beside Apply. With a `stop-year` lever it stays withheld, as now.
8. `payPeriod` is display only: carry the plan's, and ignore it when comparing to the plan.
9. `KIND_COLUMNS`: `pay-0`, `pay-1`, `marketplace` (cover can end early). `READS_BEYOND_ANSWER_KEY`: `false`.

### C. A new income, a new account

**Income.** `IncomeStream` (`model.ts:3912`): owner, yearly amount, start and end age, `colaMode`/`colaPct`, `survivorPct`, name, `amountPeriod`, and the tax arm (pension, rental, alimony, annuity, other). **It has no id**, and `IdBearingPlan` leaves it out (`stableIds.ts:25`). Form and validation are pure and reusable: `incomeFormFrom`, `buildIncomeStream` (`intake/incomeForm.ts:51`, `:102`; names every blank at once). Codec `checkIncomeStreamV3` `SC:962`. Social Security is not an income type (its lever is `claim-age`).
**Account.** `EnteredAccount` (`model.ts:3569`) has an id, minted in `buildAccount` (`intake/accountForm.ts:89`, id at `:167`). Drawer rule: `buildAccountEdit` (`accountFields.ts:587`); the Savings face asks name, owner, kind and deposits only (`FACET_FIELDS` `:203`). It also writes `tickerClassifications` (`:682`). Codec `checkEnteredAccount` `SC:541`.
**Does a lever add a record today?** Only spending `add`: the whole line, with a required id (`WhatIfBudgetLineV6`), so Apply writes it unchanged and a second run is refused by name.

**Pick: two kinds, `new-income {stream}` and `new-account {account}`**, each holding the whole record with a required id. Target `income:<id>` / `account:<id>`; `LEVER_IDS` returns the id; refusals `income-already-there` / `account-already-there`; owner checked against people in the codec.
- **Give `IncomeStream` an optional `id` in the same shape step.** Then: `idsInUse` counts it; `buildIncomeStream` rebuilds the record from its fields (`incomeForm.ts:182`), so an edit must carry the id by hand, as `buildAccount` does (`accountForm.ts:161-170`). Plan incomes without an id stay fine.
- **The tray can't mount the Profile drawers as they are:** they save through `saveEdit(model, …)` (`OtherIncomeDrawer.tsx:81`). Split its `DrawerFields` body (`:104-311`) into a shared component; the tray wraps it in the kit `Drawer`, saves with `buildIncomeStream`, and also runs `validateDraft` on the copy (insights 158, 180). `AccountDrawer.tsx` is far bigger: write a small tray form over `buildAccount` instead.
- **Account, the rosy trap:** an opening balance adds money the household doesn't have. Pick: opens at $0, takes deposits only (`valueToday: 0`, brokerage `basis: 0`). Deposits come out of pay in the working-year check (`docs/architecture.md:129`), so that is honest. Offer it only where someone works: a retired owner's deposits do nothing (`intakeMap.ts:596`).
- **Account, must-haves:** a mix, or the copy owes a fact and builds no run (`intakeMap.ts:332`); at $0 it has no weight in the household mix (`:500-511`). Push its index onto `depositIndices` so the deposit limits run (`WI:651`). Refuse a second person's HSA by name: the run can't hold two owners (`intakeMap.ts:377`), and the generic words would tell him to look at an answer that names nothing missing (`copy.ts:3580`). No inherited IRA. No ticker (classifications live outside the account).
- **Order:** `mix` rewrites every account on the copy (`WI:492-500`), so run the add kinds first in `applyBundle`, or [mix, add] and [add, mix] differ. `stock-fall` finds accounts by plan index: append only.
- **Annuity:** the lever adds the income and takes no price out of savings. Buying one is a separate unbuilt item (a separate menu item). Say it on that form.
- **Columns:** `new-account` uses `PUT_IN` by kind (`RC:602`). `new-income`: `PAIRED_COLUMNS` (`RC:561`) has no other-income column (`other-inflows` is one-time money): return `[]` or add a column.
- **Tray:** a new left section "Income" (RightCapital has one, reference `:396`); a new account sits under Savings; both rows copy the `added` row, whose name reopens the form. The `AddMenu` gains Income and Savings groups; it is now hidden without a budget (`AT:1281`), so gate each item, not the menu.
- **Goal, later:** its own kind (`new-goal`) in the same homes (section A), one more `AddMenu` group and the `goals` section (`TV:476`). It waits for the purchase record's type and id.

### D. The saved-shape step

Shape 22 = `bcccff464`; shape 23 = `bc3d105a4` (2026-12-22), floor `17fcc1c23`. **The closest worked example is `c03cd77a8` (18 to 19): it added a lever kind.** Most other files in those commits only had line citations re-anchored (checked on `bcccff464`: `staleness.ts`, `IntakeApp.tsx`, `draftFromScenario.ts` and five tests); `pnpm doc:reanchor` does that.

| File | Change |
|---|---|
| `shared/model.ts` | `CURRENT_SCHEMA_VERSION` `:4155`; the step list `:4144` and history `:4158-4168`; the kinds, their fields, the "twelve" comment `:4825` |
| `shared/scenarioCodec.ts` | header ladder `:99-104`; new lever arms; `versionTwentyFourFieldIn` (kept levers AND `incomeStreams[].id`; copy `versionNineteenFieldIn` `:2125`); the step after `:2506`, to the LITERAL next number |
| `shared/stableIds.ts` | `LEVER_IDS`; incomes in `IdBearingPlan` and `idsInUse` |
| `shared/__tests__/scenarioCodec.test.ts` | next `WITH_V..` fixture (`:474`); absolute pin (copy `:965`); writer-bug refusal (`:978`); step list (`…21, 22`); recorded vocabulary `:1587`; every kind held `:3748` |
| `store/__tests__/session.test.ts` | the raw literal, `:807` and `:838` |
| `ui/__tests__/scenarioFromDraft.test.ts` | "THE MINT AT 23" `:32-36` |
| `store/__tests__/setupDraft.test.ts` | a half-typed setup kept at 23 opens as typed; the new fields open only under the new number (copy `:304`). `climbSetupDraft` (`SC:2513`) shares the ladder, so nothing clears it |
| `docs/architecture.md` | §7.3 judgment (model: the version-19 one, `:276`: an older reader calls the unknown kind damaged) and the mermaid ladder (`:351`) |
| `shared/__tests__/schemaVersionFloor.test.ts` | `FLOOR` `:26`, in its OWN commit after |

No frozen fixture changes: `fixtures/scenario-v15-maximal.json` stays as minted. Insights that bite: 147 (exhaustive records), 150, 151 and 152 (ladders and pins), 153 (grep for the tests a change reaches), 167 (frame).

### E. Tests

- **Fastest set for the logic:** `intake/__tests__/whatIf.test.ts`, `ui/workbench/__tests__/railChrome.test.ts` (Apply `:207`, stop words `:448`, refusal words `:454`, columns `:527`, targets `:635`), `ui/screens/retirement/__tests__/trayView.test.ts`, `shared/__tests__/stableIds.test.ts`, `shared/__tests__/scenarioCodec.test.ts`, `store/__tests__/setupDraft.test.ts`.
- **Then:** `ui/workbench/__tests__/whatIfRun.test.ts`, `ui/__tests__/keptWhatIfRoundTrip.test.ts`, `ui/__tests__/copyGuard.test.ts` (each new slot needs an example, model `:1433`), `.../ActionItemsTray.test.tsx` (slow: it renders the real Shell with runs on the test's thread, `docs/landmines.md:362`, `:453`), `probabilityView.test.ts` and `analysisTabs.test.ts` (traps B1, B2), `ui/__tests__/styledStopPages.test.ts`, `ruleScope.test.ts`. If a drawer body is split: `otherIncomeFields.test.tsx`, `incomePeriods.test.tsx`. A new account-kind compare reds `shared/__tests__/accountKindHomes.test.ts`.
- **Not covered today:** I found no test under `whatIf`, `whatIfRun` or `trayView` that holds `laterStop` (grep); `railChrome.test.ts:450` is the one stop-row case. Seeds: `dip` (both work, stop together), `datetwostops` (`ui/devSeeds.ts:2330`).
- **e2e (CI):** `e2e/csp.spec.ts` (the tray), `e2e/rc-screens.spec.ts` (tray frames; `datetwostops` `:4540`), `e2e/vault.spec.ts:148` (kept what-ifs round trip), `e2e/caddie-walk.spec.ts`. `docs/landmines.md:785`: Probability's first frame has under one spare line on many seeds, so a new line there breaks frames.

**Words** (`docs/app-words.md:40-62`): Enter, Choose, Add / Delete / Save; "you", "the two of you" or a first name; **B9**, not "the tool"; "your plan"; **stop working**, not retire; **balance**; **deposit**; Each month / Each year; health premiums, cover. The later-stop card is "If one of you works longer" and its job "a smaller job" (`copy.ts:4604-4627`): reuse those `laterStop*` keys. The list has NO name for a what-if, the tray, a pension or other income; the app says "what-if", "Action Items", and the income drawer's own labels. **Leave alone (b9-159):** every `tray*` and `workbenchRail*` key: `copy.ts:3340-3425`, `3742-3885`, `8832`, `8982-9170`. Put new keys in a block of their own; a key starting `roth`, `sequencing` or `control` must carry a hedge (`landmines.md:1063`).

### F. Items 3 and 4

**3. Loans.** Register `docs/backlog.md:5214` *Loans stop at today's record…* . Prescription, in order: (1) a tray lever (an extra amount a month, or an early payoff year) on the copy's loan; (2) balances by year; (3) a later start month and year on `LoanRecord`. No NEGATIVE is filed there. Plugs in: `LoanRecord` has an id and `payoffYear` (`model.ts:4046-4069`); write the list with `withLoans` and check with `loanProblems` (`loanFields.ts:129`, `intake/loanSchedule.ts:166`). An early payoff needs no walk change (`loanSchedule.ts:113`). An extra amount can be a higher `monthlyPayment` on the copy. A later start changes the walk and `loanPaymentsRealFor` (`intakeMap.ts:1092`). Each saved part is a further shape step unless (1) rides in this one. Nearby, open: *A loan paid off by a home sale is drawn from savings before the sale's money arrives…* (`:5222`).

**4. Stress a what-if.** Register `docs/backlog.md:8307` *Stress Test runs on the plan as it stands only…*, owner tag "**briggsy** (scope) then pilot". NEGATIVE: never save the stress sizes. Plugs in at `stressRunFor` (`ui/workbench/stressRun.ts:96-109`): apply the bundle, then the stress, inside `makeCopy`, and carry `stopOffsetYears` through. Three catches: `stressKey` (`:57`) must gain the bundle's key; the stress facts are read off the PLAN's built params (`:101-104`), so sizes and offers would describe the plan, not the what-if; `copyRunFor` returns the plan's reading as the pair's plan side, so Baseline must become the what-if's own unstressed run. Bars run with no spending style (`:106`).

**Other register entries on this ground:** `:5206` a line's repeat or rate in the tray; `:3796` lowered deposits count as spent; `:7546` no claim row for a spouse whose own benefit is $0; `:7630` a refused tray value looks accepted (new rows inherit it; NEGATIVE: never make a lever from a held value, never clear held words early); `:3630` no line names what a what-if changed; `:8351` a kept what-if beside a stop-year one (build only on evidence). I found no entry for per-person stops or for a new income or account in a what-if.

### G. Open forks, with my pick

1. One new `later-stop` kind beside `stop-year`, or per-person calendar years in `stop-year`? **The new kind:** no old lever changes meaning, and Apply can write it.
2. Does `later-stop` alone apply? **Yes**, with a line that the date will move.
3. Cover for both, on a plan with no later stop: **ask, and hold the row.** Never assume yes.
4. New account's balance: **fixed at $0, deposits only.** Moving savings between accounts is another build.
5. New account's mix: **ask the hand split** (stocks, bonds, cash), so Apply writes a true record.
6. Income identity: **an optional `id` on `IncomeStream`** in this step.
7. One `add-record` kind or one per record: **one per record**, so typecheck names every home.
8. New income for a retired couple: **offer it.** New account: **only where someone works.**
9. Put the loan lever's shape in this step to save one? **Only if its fields are settled the same day;** otherwise leave it out.
