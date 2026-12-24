# Planning on, for the one of a couple who is left: Part 2, the mark, the pages, the words

Lane `lane-oneperson-2`, on `wt-stack-b30` (`b651c5a57`). Part 1 is [`one-person-engine.md`](one-person-engine.md); the engine there is built. In this plan **left** is the one who is left, **late** is the one who passed, **typed** is the stored plan of two people, **plan for one** is what every run and results page reads.


> **STATE (2026-12-24, lane `lane-oneperson-2`, first session, FULL).** The core is built and pushed on `wt-lane-oneperson-2`. The pages' words are not. Sections 1 to 10 are the design; read 10 with 2.
>
> **Built:** shape 49 and its floor · `src/shared/passed.ts` (who is living, `undoPassed`) · `src/intake/planForOne.ts` (`planForOne`, `storedPerson`, `runnableWhatIfs`, `withPlanOf`) · `src/intake/applyForOne.ts` (`applyToStored`, `savedForOne`, `savingForOne`, `cardOpenedForOne`) · the store's `planOf`, IntakeApp's `planSnapshot`, the shell's `typedDraft` · the missing-fact doors · the Social Security stress · kept what-ifs of the other head count · the mark on a person's drawer (`PassedSection.tsx`, `passedFields.ts`) · the four cards that step down, with their notes (`passedNotes.ts`) · Family's cards · the savings range (`secondAge`) · Estate's one step.
>
> **LEFT, in order.** The tables of sentences are in `one-person-maps/` (delete that folder before the ready).
> 1. **Wrong figures or false words first** (`resultsB.md`, `resultsA.md`): `irmaaStepPrice` prints double for one person (`healthSheetChrome.ts`, `bothEnrolled` needs a third state) · Social Security says "no benefit" where only the late one's record pays, and shows the left one's own figure where the survivor benefit is larger (`socialSecurityView.ts` S1, S2; `hasBenefitToStart`) · `careHealthNote` names a spouse with no cost · `homeSaleReadBack` and Settings' sale line say $250,000 where the run leaves out $500,000 through the year after the passing · `settingsView.ts` `medicare-extras` loops `[0, 1]`, and its Social Security door opens index 0 of the stored plan (use `storedPerson`) · ~~`rothLinePlan.ts` "for each of you on Medicare"~~ (lane-op-a) · `spendRuleRows.ts` `agePast` · Snapshot's `isDateRoute` reads are already right (it plans for one inside).
> 2. **The words, page by page:** ~~Analysis, Cash Flows, Stress Test, tray (`resultsA.md` 4 to 10)~~ (lane-op-a) · Tax, Social Security, Health Care, Settings, re-entry, SaveFlow (~~`resultsB.md` 1 to 8~~ done, `lane-op-b`). Give a sentence its twin and choose by `draft.forOne !== undefined`, or by head count where the page has only the run. Drop Health Care's "Each of you" tab for one.
> 3. ~~**New lines:** the first year's single rates on Tax Estimate, 1040 and Calibration, where the year is `forOne.year` · the survivor benefit's start on Social Security, and that it starts the January after a passing in the plan's first year · Social Security's newer-income line on Health Care.~~ Done, `lane-op-b`.
> 4. **Profile** (`profile.md`): the late one's Social Security card (its "Starts at" rows read wrong), care, Medicare and life insurance rows and sections; new owners default to the left one; the lines on cost basis, the 59½ rule (only where it is on), life insurance, and an account or gift that goes to someone else; Expenses' "share if one of you is on your own" box; Blueprint's two columns; the page intros. The Working cost, Living and Health drawers still ask about two people inside.
> 5. **The seed `passed`** and its costs (`tests.md` 1), the page crawl (`tests.md` 5) with an arm for a passing in the plan's first year and one for person 0, one year worked by hand, `one-person-engine.md`'s first lines, `architecture.md` 7.3 (step 49 and the chart), `app-words.md`, the register's half.
> 6. **Looked at in a browser once** (device scale 1, `?seed=retired`, Sam passed in 2026): the mark's card at both sizes, Family after the Save, and Snapshot, which showed one person's odds and range. Family still says “age 65” of the one who passed. No fit arm was run: `-g "RC13a"` measures that drawer, which now has a line more at its foot.
> 7. One fresh reader, the rebase, the printed page, the ready as `ready/lane-oneperson-b30-2`.

## 1. What is saved (shape 49)
One optional top-level key on the plan, `passed` (`PassedRecordV49`, `src/shared/model.ts`). Absent: every plan is what it was, to the byte.

| Field | Meaning |
|---|---|
| `personIndex` 0 or 1 | who passed |
| `year` | the calendar year, not after the plan's first |
| `started` | had they started Social Security (yes: the typed start age holds) |
| `survivorStartAge?` | when the left one starts the survivor benefit, 60 or later; absent: the earliest |
| `savedSince?` | the cards saved since the mark. One optional entry a card: `retirement`, `working`, `deductions`, `health`. Each entry HOLDS the couple's figures that card's Save replaced, so Undo can put them back |

`KeptWhatIfV6` gets an optional `madeForOne: true`: a what-if runs only on a plan of the head count it was made for, both ways.

The codec checks the record's own values (person, `year` ≤ the plan's first year, whole ages, closed names) and never against a birth year, a benefit or a start age: another card can change those, and a refusal there takes the Save button away. The step 48 to 49 is label only. The floor rises in its own commit.

**Marking writes this key and nothing else.** Undo removes it, and puts back what `savedSince` holds. With no card saved since, the plan's bytes are the couple's again.

## 2. One function: `planForOne` (`src/intake/planForOne.ts`)
- No mark, or already one person: returns the same object. Marked: memoised by draft object (WeakMap), so two calls give one object.
- `ScenarioDraft.people` becomes two people OR one. A run-only key `forOne` (never saved; `scenarioFromDraft` refuses a draft that has it) carries: the late one's name as the pages say it, their typed index, the late Social Security record, the year, which typed account, income and one-time entry each kept entry came from, and which figures B9 still steps down.
- **It is applied twice on purpose.** (a) INSIDE the exported builders and predicates of `intakeMap.ts` that take a draft (`isDateRoute`, `missingRequiredFacts`, `buildSpineParams`, `buildDateInput`, `buildTableBase`, `workingYearLedgerForRun`, and the like): about 25 test loops, the identity recorder and Profile's own cards hand them the typed plan. (b) At the store (`ParamsBuilders.planOf`, injected, since `src/store` may not import intake): `answer.draft` is the plan for one, so every what-if, stress, claims, table and tax run follows. And at `IntakeApp`, which hands the shell the plan for one as `snapshot.draft` and the stored plan as `typedDraft`. `typedDraft` goes to Profile, the plan list drawer and Health Care's tray cards; drawers already read the model.

What it does, field by field:

| Field | For one |
|---|---|
| `people` | the left one, at index 0, with no `name`, so every page says "you" |
| `filing` | `single`; `rothDoorOpen` also opens for one person |
| `enteredAccounts` | all kept, in order, owner 0. The late one's unnamed accounts first take the name the page showed. The late one's deposits, match, employer HSA money and deposit steps go. An inherited IRA of the late one keeps running on the late one's birth year (a new optional engine field, `heirBirthYear`, on `InheritedLedgerParams`; absent, today's read). One he answered goes "to someone else" leaves the plan |
| `incomeStreams` | the late one's: amount × `survivorPct`, ages moved by the gap between the two ages, dropped at 0 |
| `oneTimeInflows` | a gift to the late one that goes "to someone else" is dropped; the rest arrive |
| `loans`, `purchases`, homes, mix, state, heirs, Past Spending | whole; a loan's owner becomes `first` |
| `lifeInsuranceByPerson` | dropped (the engine refuses it for one); `forOne` says whether the left one has a policy, for Estate's line |
| `longTermCareByPerson`, `medicareExtrasByPerson`, `health.preMedicareCoverByPerson` | the left one's entry alone |
| `laterStop`, `stopTogether`, `employerPlanCoversRetiredMember`, `couldJoinPlanAtWork`, `stoppedInvestmentIncome` | dropped; `bothWork` needs two people |
| `health.workingYearInvestmentByPerson` | both added together: the money is all the left one's now, and leaving the late one's out would show too little tax |
| `setWithdrawals` | the late one's own pre-tax ones dropped (the engine ends them at a death); the left one's at index 0 |
| `annualSpendingReal`, `budget`, `holdFigureReal` | until `savedSince.retirement`: `budgetlessSurvivorSpending` with no lines; with lines, each line that is not survivor-sticky × the share, and the total from `budgetDraftPatch` |
| `workingYearCost` | until `savedSince.working`: the total by `workingYearCostForYear`, medical whole, the lines and premiums scaled so the parts still add up |
| `lossCarryover`, `taxDeductions.giving` | until `savedSince.deductions`: half the loss (IRS Pub. 550); giving × the share, as a couple's run does |
| marketplace prices, `marketplaceQuoteYear` | until `savedSince.health`: taken off when the late one was among those the price was for, so it is owed again, or B9's own price for one fills it where a county is chosen |
| cover through the late one's job | until `savedSince.health`: where the left one had stopped and the late one still worked, a COBRA or former-employer answer goes, so cover before 65 is owed again |
| `keptWhatIfs` | only those `madeForOne` |
| the late record | `pia` cut by the plan's Social Security cut; a "yes" start age clamped to the age they reached; before 1943, no credit past full retirement age (the cautious side, never a refusal) |

`missingRequiredFacts` adds the late one's birth year, benefit and, if started, start age. Its person, account and one-time indexes are always the TYPED plan's, so a door opens the right card.
`linesCountFromFirstYear` (`setupDraft.ts`) is judged on who is living, so a move to January keeps dated lines in their years.

## 3. Writing back
- **Apply** (`useWhatIf.ts`): `applyForOne(typed, bundle)` maps person and owner indexes to the typed plan, puts the late one's set withdrawals back, and, where a lever moves spending, first writes the plan for one's spending as a `savedSince.retirement` save. The late one's accounts are never offered for deposits. One test: for every lever, `planForOne(applyForOne(typed, b))` builds what `applyBundle(planForOne(typed), b)` builds, with the late one first and second.
- An open what-if is dropped when the head count changes; `answerBeforeMove` also holds a page back while the shown answer has another head count.
- **Card saves.** One wrapper, `savedForOne(draft, card, before)`, in the four drawers' Save. It counts even when no box moved. No mark: returns its input.

## 4. The mark on Family
At the foot of each person's drawer, one quiet line, "Sam has passed". It opens the three questions in place, in the drawer's own buffer; the drawer's Save saves them. Hidden in first-run setup, when read only, and on the other person once one is marked. A year after the plan's first offers the balances drawer, the one place a saved plan moves (every balance is entered there). Marked, the section shows the answers and "Undo", and the card on Family shows "Passed in 2026".

## 5. Profile's other cards
The late one's salary, starting-age, retirement-goal, Medicare and care rows go; their Social Security card stays as the record the survivor benefit rests on. New owners default to the left one and offer them alone. Notes, each one line: expenses at one person's share with the figure and what Save does (both cards); the past loss (its box opens with the half, and Save writes what the box shows); giving the same way; a price typed for two; COBRA; an account's cost basis; money under 59½; life insurance.

## 6. Results pages
Every sentence that says two people gets a form for one (the four maps' tables hold them by key), chosen by `people.length === 1`. New things said once each: the first year's single rates, on Tax Estimate, 1040 and Calibration, where the year is the one Sam passed in; the survivor benefit on Social Security, its figure from the engine's own year; Social Security's newer-income line on Health Care. Not offered: best ages. Estate's Flowchart shows its last step alone. Guardrails already has no second start.

## 7. Units
1. Shape 49, `planForOne`, the engine's `heirBirthYear`, the store and shell seams, the seed `passed` (made-up, both retired, late one second, passed 2025). Tests: section 8.
2. The mark on Family, the card saves, Profile's cards.
3. Apply, kept what-ifs, doors.
4. Analysis, Snapshot, Cash Flows, Maps, Stress Test, tray.
5. Tax, Social Security, Health Care, Estate, Settings, re-entry, SaveFlow.
6. The page crawl, pictures at 1440x731 and 390x844, the floor, docs (`architecture.md` §7.3 and its chart, `app-words.md`, the register's half, this file cut to a record).

## 8. Proof
- Unmarked: `planForOne(d) === d`; the parent's params, saved bytes and page text for `retired`, `date` and `budget` are the tree's, with a planted dollar that moves them.
- Mark then undo: the same bytes. With a card saved since, the couple's figures back.
- Late one first or second, one couple: one set of params, on five households (both retired; left working; late working; under 60; with every per-person field filled).
- Every typed dollar is in the run, but an account that "goes to someone else".
- The plan for one's year-0 spending equals the couple's run's own survivor year, to a cent.
- One marked plan's first year worked by hand from the statutes: Social Security, federal tax, spending, ending savings.
- The crawl: every page and drawer of a marked plan, retired and working, fails on "both / one / each / either / neither of you", "the two of you", "you both", "your spouse". The unmarked twin must trip it.

`engine identity: predicts none`, plus one new key, `passed`.

## 9. Forks taken
1. Figures a Save replaced are kept in the record, so Undo is true to the couple's plan. The brief named only the list of cards.
2. An inherited IRA or gift he answered goes "to someone else" is not counted.
3. The late one's outside interest and dividends count as the left one's.
4. COBRA counts 18 months from the year of the passing; the law allows 36, and the Health card says so.

## 10. After the three readers (39 faults, all "after fixes"; the ones checked and taken)
- **Social Security stress:** it cuts the draft's people and drops the plan's own cut, so it cuts `forOne.record` too, counts it in "no benefit" and in the figures it prints. One test.
- **"Yes, started" with a start age above the age they reached** is a plan, not a fact. The card asks the age it started (62 to the age reached), saved as `passed.startedAge`. If another card later breaks it, the run takes 62, the lowest. Under 62 at the passing: never started.
- **A survivor start age before the passing** is refused on the card and held at the passing in the run.
- **Indexes:** a plan for one says 0 for the left one and 1 for the late one; `storedPerson` and the `…From` lists turn them back at the doors. The stored plan gets stored places.
- **Cover:** any COBRA or former-employer answer of a left one who had stopped is asked again (B9 never knew whose job it was), but not one entered as cover of their own. COBRA chosen after the mark counts from the year of the passing, or from their own stop where that is later.
- **Boxes that open on a derived figure** (half the loss, giving at the share, blank prices): Save writes what the box shows, so a Save never turns the couple's figure into one person's.
- **`savedSince` moves with the plan** (its budget lines, and the year its prices are for).
- **Dated budget lines** count from the plan's first year where only the late one still worked: the Expenses card says so.
- **What-ifs made for one** are left out on a plan for two, at the pickers (`runnableWhatIfs`), as well as the other way.
- **The late one's outside income** is counted where it was typed as the stopped one's, too.
- **Names:** an unnamed late one is "your spouse" in either seat, an unnamed left one "you". The typed name of the left one stays on the top bar and the printed page.
- **An account or gift that goes to someone else** says on its own card that B9 leaves it out. The fork goes in the report as a question.
- **A home sold for care:** where the late one's care home lasted four years or more, the sale leaves out the single amount (one optional engine field).
- **The 59½ line** shows only where he told B9 to leave the accounts alone. **Undo** says which cards go back. **A passing after this year** is refused.
- **A passing in the plan's own first year** is the household worked by hand, and has its own arm in the crawl and the pictures. Social Security says that its survivor benefit starts the January after.
- **The printed page** is on `origin/main` alone: it gets its form for one after the rebase, or the report says it is left.
- **Existing tests this moves:** the survivor census, Estate's every-seed test, the codec's pins at 48, the three literals in `session` and `scenarioFromDraft`, copyGuard's sample rows, the field walk.
