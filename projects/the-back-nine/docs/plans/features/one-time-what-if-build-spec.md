---
title: The Action Items Switch for One-Time Money - Plan
type: feat
date: 2026-11-29
deepened: 2026-11-29
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The Action Items Switch for One-Time Money - Plan

## Goal Capsule

- **Objective.** On the Action Items tray, the household can try the plan without an inheritance, gift or home sale, or with it arriving in another year, and read the answer beside the plan's own, without editing the plan. No such try ever counts money (or a sale's tax) that the balances on screen may already hold, or leaves a sale's gain out of tax on an answer the try has made untrue.
- **Means.** One new kind of what-if change (a "lever") that names the item by its id and writes the copy's one-time list, so the plan's own builders compile it (KTD1, KTD3), guarded inside `applyBundle` on the same rules and clock as gap 5's R15 and R17 (KTD4).
- **Authority.** Requirements win on product behavior and KTDs win on mechanism. Project law outranks both: `CLAUDE.md`, `docs/architecture.md` (§7.3 the saved plan's versions, §7.1 one-time money), `docs/product.md` §4 (D7). The one-time money plan (`docs/plans/features/one-time-money-in-build-spec.md`) owns R15 and R17's rules; this plan reads those rules and never restates them. A conflict found at build is fixed toward the owner and recorded here.
- **Execution profile.** Commits on main, one per unit in the order U1, U2, U7, U3, U4, U5, U6, plus the version floor's own commit right after U3's (the project's rule: no branches, no pull requests). No unit touches `src/engine` or `src/intake/intakeMap.ts`, so no commit owes `pnpm engine:identity` (KTD9).
- **Who finishes.** The pilot builds every unit. New words ship flagged for Briggsy's read, never held (his 2026-07-11 clearance grant). Briggsy's yes to building this is the pilot's reading of his words (Key Decisions), so it is his to overrule; nothing in the build waits on him.
- **Stop conditions.** Stop and diagnose when:
  1. a what-if's inputs differ from the plan's inputs with the same item deleted or re-dated by hand (U3's equality tests), on any field;
  2. the tray's left half reads a figure other than U1's measurement for the same choice on the same seed (U5's false-pass hunt);
  3. the version-10 build's own codec, backup and session suites, run on U3's parent before its first edit, fail.

---

## Product Contract

### Summary

The Action Items tray gains a section for one-time money, RightCapital's "Existing asset sales": a row per inheritance, gift or home sale on the plan. Each row offers the plan's own year, "leave it out", or another calendar year inside the plan's years. A what-if runs on a copy of the plan with that item removed or re-dated, so everything the plan derives from the item follows: a sale's tax and its main-home exclusion, a couple's heir rule, every stop the date search tests. A kept what-if saves the choice, and every plan this build saves carries the next schema version. Refused in words: a move into a year whose money may already be in the balances, any move of an item whose money may already be there, any change to a home sale whose closing is in question, a sale's move to an earlier year, and any change to a home sale answered as the main home while another such sale is on the plan.

### Problem Frame

A what-if runs on a copy of the draft, and the copy carries the plan's one-time items exactly as entered (the one-time money plan's R16). So "what if the inheritance never comes, or comes five years later" can't be tried beside the plan; the household has to edit the plan itself, and an edited plan loses the comparison. The register's Tier 1 entry *The Action Items tray can't leave out an inheritance or gift or move its year — a what-if carries the plan's items as they are* (`docs/backlog.md`) holds the prescription, the home sale's bullet and the NEGATIVE: never write the plan's own list from the tray outside its apply step.

Why it matters: U11's Caddie pre-walk measured `?seed=homesale` lasting about 87% of futures without its sale against about 98% with it (before the surtax build moved the with-sale figure; U1 re-measures both). A household planning a downsizing has no way to see what rides on it. The gap reads no wrong answer; it is a what-if the household cannot try (direction: none).

The double-count risk is real here. Gap 5's R15 and R17 exist because an item dated at or before the year the balances are as of may already be in them. A tray that let a household move an inheritance into such a year would count it twice, rosy: calm-but-wrong.

### Requirements

**What the tray offers**

- R1. The tray shows a one-time money section listing, by its own name, each inheritance, gift and home sale on the plan except a sale saved as closed, with the plan's year as the compared value. A plan with no such item shows no section.
- R2. Each row offers three choices: the plan's own year, leave it out, or a different calendar year inside the plan's years. R9, R13 and R14 narrow the choices for some items, and a row left with no choice says in one line why and where on the Income page to change the item.
- R3. A home sale's row, once changed, says what goes with the sale and what does not. Leaving it out leaves out its tax as well as the money kept. Moving it assumes the household lives there as the main home until the new year, works its tax out for that year, and keeps the money kept as the figure given for the plan's year. In both cases the housing costs on Expenses don't follow it: a cost set to change at the sale still changes in the year it was set to.
- R4. No row says a choice helps or costs (the workbench plan's R20); the left half's readings say what it does.

**What a what-if does**

- R5. Leaving an item out runs the what-if as if the item were deleted from the plan; moving it runs the what-if as if the item's year were the new year. Everything the plan derives from its one-time list follows the copy, never the plan.
- R6. A kept what-if keeps the choice by the item's identity and the new calendar year. It may outlive its item: once the item is deleted, the what-if is refused in words naming why, and the plan still opens.
- R7. Apply writes the choice into the plan exactly as the Income page would: leave-out deletes the item, a move changes its year. Nothing withholds it, and while a leave-out is in the what-if, one line beside Apply names the item it would delete with everything told about it.

**What is refused (the double-count and untaxed-gain guards)**

- R8. A move to a year that R15's rule flags for that item, against the year the balances on screen are as of, is refused in words before any run: money arriving then may already be in the balances and count twice. The words say where to plan on it in that year: the Income page, which asks whether it came. One rule and one clock with R15 and R17.
- R9. An item whose money may already be in the balances offers no move. A gift R15's rule flags at its own year may still be left out, and its row says why it can't be moved. A home sale R17 would ask about (dated in or before the balances' year) offers no change at all, and its row says why and that the Income page is where the household says whether it closed. A kept what-if that moves such a gift, or holds any change to such a sale, is refused in words that send the household to the Income page. A sale saved as closed has no row, and a kept change to it is refused in words.
- R10. A year outside the plan's years is refused in words before any run.
- R13. On a plan carrying two or more home sales answered as the main home, none of those sales offers a change: each one's tax answer depends on the other's year. Each such row shows the plan's year with one line saying why and that the Income page is where to change it, and a kept what-if holding any change to such a sale is refused in words naming it and another main-home sale. A sale not answered as the main home is unaffected.
- R14. A home sale moves only to a year after its own, refused in words otherwise; a move to its own year changes nothing. The household's answers about living there and about the money kept after the loan hold for the year they gave and stay true later, never earlier.

**Show how, and the saved plan**

- R11. Cash Flows' paired view of such a what-if shows each year's one-time money in, for the plan and the what-if, beside income tax and the year-end total.
- R12. The saved plan moves to its next version. A plan saved by this build opens in an older build as "saved by a newer version", and every older plan opens here unchanged.

### Key Decisions

- **Build the switch now, as its own build after the home-sale half.** (session-settled: user-approved — chosen over leaving one-time money out of the tray, the one-time money plan's Key Decision "No Action Items lever in this gap": the pilot offered it at that plan's Open Question on 2026-11-28 and Briggsy answered "yeah lets do it", which the pilot read as a yes to this too; his to overrule.) Governs R1, R2.
- **The section sits in the tray's right group, after Strategies,** where RightCapital's "Existing asset sales" sits (`docs/research/rightcapital-ui-reference.md` §2.8). Governs R1.
- **An item whose money may already be in the balances offers no move** (the workbench plan's KTD15: a lever only where the choice is open). Moving a flagged gift past the balances' year would turn off its card's flag and the re-entry gate's line while the money may still sit in the balances. Leaving out a sale whose closing is in question could drop a tax still owed, whatever it keeps. The drawer is where each is settled, beside R15's words and R17's question, and the row says so rather than vanish. Governs R9.
- **A move into the balances' own year is refused, not flagged.** The plan asks R17's question for an item dated in that year; the tray cannot ask it, and a flag the household can read past is the calm-but-wrong path. The drawer remains the way to date an item in that year. Governs R8.
- **A home sale moves only later.** Its main-home answer (2 of the 5 years before the sale) and its money kept after the loan are answers for its own year. Later, the answer stays true if the household stays, and the loan is smaller, so the money kept reads low. Earlier, either can turn false on the rosy side. Both are the household's to change on the Income page, where the questions sit. Governs R14.
- **Two main-home sales on one plan freeze each other in the tray.** Each one's exclusion rests on the other's year (the two-year rule) and on a "lived there" answer given for the plan as entered: leaving one out, or moving one past the other, can free the other's gain on an answer that is no longer true, and a check comparing the copy with the plan depends on the order of a bundle's changes. The plainest rule that never reads rosy is no change to either from the tray. Governs R13.
- **The tray and the run share one clock, the balances' year on screen.** Every save, Keep's included, dates the balances to the year it is made in, so a move offered in a plan last saved in an earlier year can be refused after the next save. The refusal says so in words, and nothing reads rosy meanwhile. Governs R8.
- **Apply writes the item, as the inherited-IRA pace lever does** (the workbench plan's U17). With R8, R9, R13 and R14 refused before any run, an applied move lands in a year R17 does not ask about against the balances on screen; a later save in a later year flags it on the Income page as R15 flags any item. Governs R7.

### Acceptance Examples

- AE1. **Covers R1, R2.** Given `?seed=homesale` (one sale, 2030), the tray's right group shows the section with one row, "Selling the house", compared value 2030, choices "In 2030, as planned", "Leave it out" and "A different year".
- AE2. **Covers R5.** Given `?seed=homesale` with "Leave it out", the what-if's built inputs equal the plan's built inputs with the sale deleted through Profile's Delete, field for field: no sale, no taxed gain in 2030, no kept money.
- AE3. **Covers R5.** Given `?seed=dateinherit` (a $250,000 gift in 2030) moved to 2034, the what-if's built inputs equal the plan's with the item's year set to 2034, and every stop the date search tests credits it at the end of 2034.
- AE4. **Covers R8, R10.** Given a plan whose first year is 2026 and whose balances are as of 2026, and a gift dated 2030, moving it to 2026 is refused in words naming 2026 and the Income page, to 2027 runs, and to 2025 is refused as outside the plan's years.
- AE5. **Covers R6, R8.** Given a kept what-if, saved in 2026, that moves a gift to 2027, when the plan is opened in 2028 and its balances re-entered, running the kept what-if is refused in words, and the plan opens undamaged.
- AE6. **Covers R6.** Given a kept what-if that leaves out "Aunt Jo’s estate", after that item is deleted on Profile, running it is refused in words saying the item is no longer in the plan, and the codec still opens the plan.
- AE7. **Covers R9.** Given a sale saved as closed, and open sales dated 2026 on a plan whose balances are as of 2026 (one keeping money, one keeping $0): the closed sale has no row; each open sale has a row with no choice and a line naming the Income page; a kept what-if naming any of them is refused in words.
- AE8. **Covers R13.** Given two sales answered as the main home, in 2030 and 2032, neither row offers a change, each says why, and a kept leave-out of either is refused in words naming both. Given one main-home sale and one sale not answered as the main home, both keep their full choices.
- AE9. **Covers R7.** Given "Leave it out" applied on a plan with one one-time item, the plan's draft equals the draft Profile's Delete writes: the list's key is gone, never an empty list.
- AE11. **Covers R14.** Given `?seed=homesale` (sale in 2030), its year field offers 2031 onward, and a kept move of the sale to 2028 is refused in words. Given a kept move to 2031 after the sale's own year is set to 2031 on the Income page, the what-if runs as no change.
- AE12. **Covers R9.** Given a gift dated 2026 on a plan whose balances are as of 2026, its row offers "In 2026, as planned" and "Leave it out" only, with a note saying why; leaving it out runs, and a kept move of it to 2030 is refused in words.

### Scope Boundaries

**Deferred to Follow-Up Work** (each gets a register entry or bullet in U6):

- A door from the item's card on the Income page to its tray row. The tray's Edit drawer lists the rows; a door is a nicety with no harm behind it.
- Changing an item's amount, a sale's price or what is kept from the tray. RightCapital's asset-sale rows are a dropdown; amounts stay on the Income page.
- Asking R17's question (has the sale closed?) from the tray, so a sale dated in or before the balances' year could be tried there. Its row points to the Income page instead. Would change: a household who keeps a planned sale dated in its balances' year and wants to try it without settling it first.

**Non-goals, considered and not built:**

- A row for a closed sale. Its money is already in the balances, and leaving it out would drop a tax that still counts (R9). Would change: a ruling that a tray try may drop a tax the plan owes.
- A flag-and-run path for a move into the balances' own year. It needs a question the tray can't ask (R17) and new words that would read as a remedy. Would change: a household for whom "it comes later this year" is the try that matters, which the drawer already serves.
- Moving a home sale earlier. Its main-home answer and its money kept would need asking again for the earlier year; the household changes them on the Income page. Would change: a household for whom selling sooner is the try that matters.
- A codec check that the named item still exists, or that the year passes the balances' rule. A kept what-if may outlive its item (§7.3), and the codec never reads a clock: the hydrate step re-runs it on every open, so a passed year would make a good plan unopenable.
- An engine identity run. Nothing reaches `src/engine` or `src/intake/intakeMap.ts` (KTD9).
- A hold on Keep, or on the plan list's other writes, when the save they make would leave a kept what-if refused. Every save dates the balances to its own year, so a move into a year between the balances' year and today's runs before Keep and is refused after it, in words, with no figure shown. Would change: a household surprised by that refusal at a year's turn.
- A row for a held change whose item no longer draws one (deleted, or saved as closed). The run is refused in words and Reset clears it, as a gone account's change is today. Would change: a household with several changes in one kept what-if who loses them to Reset.
- Changing a main-home sale when another main-home sale is on the plan (R13). Would change: a household with two planned home sales who wants to try them apart; then the build is the full check over both orders, run once after every change has been written to the final copy.
- A frozen version-10 plan minted by the version-10 build in a `git archive` (insight 151's far-side fixture). It guards real version-10 saves, and none exists before Briggsy's first real save; this step tightens no existing check, and the version-4 frozen plans still climb the whole ladder. Would change: a real save made before U3 ships, when the fixture is minted from an archive of U3's parent before it lands.

### Sources

- **The register:** `docs/backlog.md`, Tier 1 *The Action Items tray can't leave out an inheritance or gift or move its year…* (Prescription, the home sale's bullet with Briggsy's yes, the NEGATIVE).
- **Prior plans:** `docs/plans/features/one-time-money-in-build-spec.md` (R4, R15 to R17, KTD1, KTD2, KTD6, KTD10, KTD12, Key Decisions); `docs/plans/5-workbench-plan.md` (R20, R21, KTD15, U14, U15, U17, the inherited-IRA pace lever); `docs/plans/features/spending-line-repeat-and-rate-build-spec.md` (KTD9, U14: the loans take the next free version); `docs/plans/features/early-withdrawal-charge-build-spec.md` (KTD11: also wants 10 → 11).
- **The clone:** `docs/research/rightcapital-ui-reference.md` §2.8 (the tray's right group: Strategies, then Existing asset sales, each row a dropdown about 310 px with the compared choice as text).
- **Code:** `src/intake/whatIf.ts` (`applyBundle`, `ARMS`, `TARGET`, `withKeptWhatIfs`, `withEnhancedSubsidies`); `src/shared/model.ts` (`WHAT_IF_LEVER_KINDS`, `WhatIfLeverFieldsV6`, `OneTimeInflow`, `CURRENT_SCHEMA_VERSION` = 10); `src/shared/scenarioCodec.ts` (`LEVER_ARMS`, `versionSevenFieldIn`, the 9 → 10 step); `src/shared/stableIds.ts` (`LEVER_IDS`, `idsInUse`); `src/store/staleness.ts` (`oneTimeFlagKind`, `oneTimeFlagged`, `balancesSaveYear`); `src/ui/resultSave.ts` (`balancesYearFor`); `src/ui/screens/profile/drawers/oneTimeFields.ts` (`oneTimeSaveYear`, `deleteOneTime`, `FLAG_WORDS`); `src/intake/intakeMap.ts` (`oneTimeYearRange`); `src/intake/oneTimeInflow.ts` (`inOneTimeYearRange`, `asksSaleClosedBySave`, `homeSaleExcludable`); `src/ui/workbench/railChrome.ts` (`paceOffers`, `LEVER_TARGET`, `KIND_COLUMNS`, `PAIRED_COLUMNS`, `REFUSAL_KEYS`, `applyState`); `src/ui/workbench/whatIfRun.ts` (`whatIfRunFor`, `createWhatIfSlot`, `createCopySlot`); `src/ui/workbench/useWhatIf.ts` (`useSlotRun`, `apply`); `src/ui/workbench/tableRun.ts` (`TableMeta.oneTime`, built from the run's own draft); `src/ui/screens/retirement/trayView.ts`, `ActionItemsTray.tsx` (`PaceRows`).
- **Lessons (`docs/insights/`):** 167 (key on stable identity; store the year in the item's own frame); 193 (one risk, one rule, one clock); 180 (a guard belongs in the primitive, and a hand-down reaches every host); 151 (each ladder guard on the far side of the move); 150 (an old build's behavior is proven by its own code); 147 (exhaustive tables by kind); 081 (no second composer).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **A new lever kind, `'one-time-inflow'`, appended to `WHAT_IF_LEVER_KINDS`, carrying the item's id and one of two operations.** Its fields: `itemId`, and `op` from a new vocabulary `['leave-out', 'move']`; `move` carries `year`, a calendar year, and `leave-out` carries no year (the codec refuses one). The names are persisted forever once a real save carries them (§7.3's newer reader's half), so they are fixed here, not at build. The lever keys on the item's stable id (insight 167), never its place in the list, and stores the year in the calendar frame the item itself uses (`OneTimeInflowCommon.year`). Rejected: a list index (an edit or delete re-targets it); a year counted from the plan's first year or the work stop (a second frame, insight 167); an optional `year` whose absence means "leave out" (absence never carries a meaning, DND 009).
- KTD2. **The schema step is 10 → 11, label-only, under §7.3 rule (b).** A version-10 copy checks the lever kind against its own vocabulary (`needVocab` in `checkKeptWhatIfV6`), so it would call a plan holding the new kind "damaged"; `op` is a second new vocabulary under the same rule, and the schema-surface pin catches both. Version 11 adds one optional nested value, so a version-10 plan is a version-11 plan holding none, and the step writes nothing. Before relabeling, the step refuses a plan labeled 6 to 10 that carries the new kind, as a writer bug named by its path (labels 3 to 5 meet the 5 → 6 step's kept-what-if refusal first). Then it relabels to its literal successor, 11.
  - **Why a bump at all.** Any encoding a kept what-if can hold forces one: a new kind trips rule (b), and a new nested key a version-10 codec passes would trip rule (a), since that copy would run the kept what-if without the change under its name. Only a tray-only lever, never keepable, avoids it, and that drops R6 and needs Keep to strip or refuse the lever (`keepEdit` saves `levers` as they are).
  - **Which number.** `CURRENT_SCHEMA_VERSION` is 10 at plan time (the home-sale bump, `878bb291`). Gap 4's loan half ("the next free one when U14 is built"; TODO's START HERE pencils 11) and the early-withdrawal charge (its KTD11: "10 → 11 unless another lands before it") both want the next free version too. This build takes whatever is next when U3 starts, 11 if nothing lands first, and U6 moves the other two plans' notes and TODO's to the number after it.
  - **The guards on the far side (insight 151).** `FLOOR` rises to 11 in its own commit after the bump. What a version-10 build does with a version-11 save is proven by that build's own code (insight 150): U3's parent is a version-10 build, and before U3's first edit its own codec, backup and session suites run on it, whose "newer" arms read `CURRENT_SCHEMA_VERSION + 1`, which there is 11. No archive is needed, because the old build is the tree itself one commit back. The frozen-fixture half is a non-goal until a real save exists (Scope Boundaries).
  - The codec checks shape only (§7.3): never that the item still exists, never a clock.
- KTD3. **The arm writes the copy's one-time list; the plan's own builders compile it.** Leave-out removes the item through one list writer that strips the key when the list empties (`withKeptWhatIfs`' shape, in `src/intake/whatIf.ts`); Profile's Delete (`deleteOneTime`, keeping its index signature) delegates to the same writer, so Apply's leave-out writes exactly what Delete writes. A move puts a new item, `{ ...item, year }`, at the same index with the same id, in a new list: `applyBundle` starts from the plan's own draft object, so mutating the item would write the plan itself (every arm spreads, as `inherited-pace` does). So the two-year rule, the heir rule, the sale's deflator and the date search's stops all re-derive from the copy through code that already reads the list (insight 081). Rejected: an override at the params level in `intakeMap.ts` (a second composer that would have to re-derive the two-year rule and the heir rule); setting the amount to 0 (a sale would still count its tax).
- KTD4. **The guards are gap 5's own rules on R15's clock, inside `applyBundle`, which takes the balances' year as a required argument.** The arm refuses, by name (KTD6), in this order:
  1. a lever on an id no item holds (R6). Then a move to the item's own year changes nothing and applies as no change, before any check below: a kept move whose item has since been re-dated to that year on the Income page is not refused (R14);
  2. any change to a closed sale (read first: `oneTimeFlagKind` calls a closed sale `'sale-tax'`);
  3. any change to a sale R17 would ask about (`asksSaleClosedBySave(year, balancesYear)`, `src/intake/oneTimeInflow.ts`: dated in or before the balances' year, whatever it keeps), and a move of a gift R15's rule flags at its own year (`oneTimeFlagged(oneTimeFlagKind(item), item.year, balancesYear)`, `src/store/staleness.ts`) (R9);
  4. any change to a home sale answered as the main home (`mainHome`) while the plan's own list, the draft `applyBundle` was handed, carries another such sale (R13). Counting on the handed draft, never the copy as earlier changes left it, keeps the result the same in any order of a bundle's changes;
  5. a sale's move to a year before its own (R14);
  6. a year outside the plan's years (R10);
  7. a gift's move to a year R15's rule flags (R8).

  Every caller states the clock:
  - the UI resolves it once through `oneTimeSaveYear(draft, balancesYear)` (`balancesYearFor` underneath, the clock the drawers read), which moves beside `balancesYearFor` in `src/ui/resultSave.ts` so the Shell and the workbench never import a profile drawer module; it is handed down from IntakeApp through the Shell to the tray, every `useSlotRun`, `applyState` and `trayApply` (through `leftOverNoteFor`), Apply and `whatIfRunFor` (insight 180's hand-down rule: every host that calls the primitive);
  - `src/intake/stress.ts` stops calling `applyBundle`: its one lever is the subsidy rules, so it calls that lever's shared writer, `withEnhancedSubsidies`, directly (the writers are "the one write of each lever"; the result is the same draft), and no caller passes a year it never reads.

  **The run's key.** A save moves the balances' year with no change to the draft, and the what-if slot re-asks only when the answer's key, the seed or the bundle's key moves (`useSlotRun`, `src/ui/workbench/useWhatIf.ts`). So one helper gives a run's bundle key: the bundle's identity token, plus the resolved year only when the bundle holds a kind that reads the clock. Which kinds read it is an exhaustive table over `WhatIfLeverKind` (insight 147: every kind `false` until U3 adds the one `true`), so every other slot's key stays byte for byte.
  - The helper stays inside the slot: `whatIfRunFor`'s bundle key, `useSlotRun`'s key, its effect's dependencies and its current-view compare, and Apply's `isCurrent`.
  - The year travels inside the slot's ask payload, since `createCopySlot`'s builder takes `(answer, liveSeed, a)`; Refresh's same-bundle ask carries it too. `copyRunFor`, `createCopySlot`, `stressRun.ts` and `useStress.ts` do not change; only the copy-maker closure in `whatIfRunFor` does.
  - The bundle identity `useWhatIf` exports (`shownKey`), the Shell's Cash Flows share test (`cfKey`) and the tray's `editsKey` stay plain identity: a shared view is current by the slot's own compare, and a year in the exported key would stop Cash Flows from sharing Analysis's run and start a second full run.
  - So after a save, the left half shows the last reading only as updating, for the one render before the re-ask, never as current for a bundle the guard now refuses.

  Rejected: an optional argument (a forgotten host compiles and runs the move unguarded, rosy: the surtax build's KTD2 trapdoor); the guard in the tray alone (a kept what-if and Apply bypass it, insight 180); keying on today's year or the draft's `savedAt` (insight 193's two wrong clocks); R15's flag for a sale's closing (it calls a $0-kept sale dated in the balances' year unflagged, since nothing counts twice there, yet its closing is still in question and its tax may still be owed); comparing each other sale's excludability over the copy with the plan's (the arms run in the bundle's order and `withLever` appends, so leaving out one main-home sale and then moving another can free a gain the reverse order refuses, and a sale moved past another main-home sale's year breaks that sale's "lived there" answer with no excludability flip at all).
- KTD5. **One offer rule on the same clock as the arm.** `oneTimeOffers(draft, balancesYear)` in `src/ui/workbench/railChrome.ts` (`paceOffers`' shape, gap 3's U17) offers what the arm would accept, read through the same predicates, never a re-typed compare:
  - every item except a home sale saved as closed;
  - for each offer: its name, kind and plan year; which choices are open (all three; leave-out only, for a gift R15's rule flags at its own year; or none, for a sale R17 would ask about and for a main-home sale on a plan carrying another, R13), with the reason when one is shut; the balances' year and the plan's first year, so `oneTimeCommit` can tell a year R15's rule flags from one outside the plan's years; and a `firstYear` and `lastYear` for a move (the `PaceOffer` shape);
  - `firstYear` is the first year R15's rule leaves unflagged, found by asking `oneTimeFlagged` year by year from the plan's first year (never by writing B + 1), and for a home sale also after its own year; `lastYear` is the plan's last. A move is open only when `firstYear` is at or before `lastYear` (a sale in the plan's last year has nowhere to move, as `paceOffers` drops an account with no later year).
  - The plan's years are read through the one range rule, `inOneTimeYearRange(year, oneTimeYearRange(draft))` (`src/intake/oneTimeInflow.ts`), which the arm's R10 check and `oneTimeCommit` share. With an age unknown the range has no last year, the plan has no answer, and the tray (which reads the committed answer) shows nothing; the engine refuses a year past its horizon by name regardless.
  - The tray's view calls the offer rule with the year it already holds (U2); `railOffers` keeps its signature, since nothing else it offers reads a clock.
- KTD6. **Seven refusals by name, each carrying what its words need.** `WhatIfRefusal` gains `one-time-gone`, `one-time-year-outside`, `one-time-year-in-balances`, `one-time-unsettled`, `one-time-sale-closed`, `one-time-sale-earlier` and `one-time-main-homes`.
  - Each carries the item's id. Every one but `one-time-gone` also carries the item's name (a kept what-if can name two sales). The year refusals carry the year and the bound they broke. `one-time-unsettled` carries the item's kind, its year and the balances' year, and its words come from an exhaustive `Record<OneTimeInflowKind, …>`: a gift's ask first whether its money came, a sale's whether it closed. `one-time-year-in-balances` fires only for a gift (a sale meets `one-time-sale-earlier` first), so it reads "in or before" the balances' year. `one-time-main-homes` carries the name of another main-home sale on the plan too.
  - `REFUSAL_KEYS` (`railChrome.ts`) would accept a static key for any of them, which would drop the name. So the six worded kinds join its `Exclude<…>` list and each gets its own arm in `refusalWords` (the `stop-year-outside-window` arm's pattern); only `one-time-gone` sits in the table.
  - A refusal that names the balances' year names the one on screen, never the year a save would stamp. Each ends as the existing refusals do, saying the what-if isn't run.
  - No new string says when the balances were entered or saved: `balancesYearFor` (`src/ui/resultSave.ts`) reads the last save's year, or this year once the balances were changed this session and not yet saved, so the words say the balances "are as of" that year, true on both branches. A name goes in quotes after its noun ("The home sale “Selling the house”", "The inheritance or gift “Aunt Jo’s estate”"), and the page is "the Income page", as the gate's strings say (`stalenessOneTimeLine`); each new slot's `copyGuard` sample renders with "Selling the house" (`homeSaleNameHelp`'s suggestion and the `homesale` seed's name).
- KTD7. **The tray row is the pace row's shape, in a section of its own.** `TraySectionView` gains a `one-time` section in the right group after Strategies, one row per offer, with no group row (so `withoutHidden`'s generic target check hides it, and the Edit drawer lists each item by name).
  - The control is a `Select` of the row's open choices; a row with none shows the plan's year as plain text. A choice the held lever needs is shown even when the offer no longer opens it (a kept move on a gift whose own year is now flagged; a kept change to a sale now in question, or to a main-home sale beside another), so the row always shows what the what-if holds, with its way back; picking an open choice or the way back replaces it.
  - A held lever's refusal shows where every lever's does: the footer's one refusal line (`trayView`'s `refusal`, from its own `applyBundle` on the pending bundle, drawn as `[data-tray-refusal]` in `ActionItemsTray.tsx`).
  - "A different year" adds an indented year row (`WholeInput`), holding the choice while the year is blank or refused and showing the words before any run (`oneTimeCommit` returns a lever or words, as `paceCommit` does). In `oneTimeCommit` the plan's own year is no lever, a blank year waits, and a year outside the offer's years is refused in words, never clamped.
  - A row whose choices are narrowed carries one note saying why and, where a change is still possible, that the Income page is where to make it: a flagged gift (R9), a sale in question (R9), a main-home sale beside another (R13). A sale's row carries one note while changed (R3).
  - While the bundle holds a leave-out, one line beside Apply names the item it would delete (R7). `applyState` writes it, the one place holding the draft, the bundle and the item's name; its open state carries a list of notes in place of the one `leftOverNote`, so a bundle holding a spending change that needs the working-year figure confirmed again and a leave-out shows both, and `trayApply` and `useWhatIf.apply` read the list.
  - The control is sized `w-full max-w-*` (`docs/landmines.md`, the tray control bullet).
  - Cash Flows' paired view gains an `other-inflows` column for this kind (`PAIRED_COLUMNS`, after `social-security` with the other money coming in; `COLUMN_READS`; `KIND_COLUMNS`). It reads the row's year total, `oneTimeIn`, never an item's place: each run's `TableMeta.oneTime` follows its own list, and a leave-out shifts the places. Its header and its footnote come from the same producer as the Summary's Other inflows column (`oneTimeWords`, private to `cashFlowsView.ts` today), which moves to `tableRun.ts` beside `oneTimeMixOf`, since `cashFlowsView` already imports `railChrome` and the reverse import would be a cycle.
- KTD8. **`LEVER_IDS` returns the lever's `itemId`, and `idsInUse` counts the plan's one-time item ids.** The compiler forces a row in `LEVER_IDS` (an exhaustive table), but only `[itemId]` is right: `[]` compiles too, and then a drawer could mint a deleted item's id for a new item, and a kept lever would quietly point at the new one. The second moves into the primitive the guard both one-time drawers now add by hand at their call sites (`OneTimeDrawer.tsx`, `HomeSaleDrawer.tsx`), so no Add anywhere mints an id a live item or a kept lever holds (insight 180).
- KTD9. **Nothing reaches the engine, so no identity run.** The plan's own answer never reads a kept what-if, an empty bundle returns the draft itself, and the copy compiles through builders this build does not change. If the build finds it must touch `src/engine` or `src/intake/intakeMap.ts`, the project's identity rule returns for that commit.

### High-Level Technical Design

Where the choice travels, and where each refusal stands:

```mermaid
flowchart TB
  IA[IntakeApp: balancesYearFor] -->|balancesYear| SH[Shell]
  SH -->|balances' year| TR[Tray: oneTimeOffers rows, oneTimeCommit]
  SH -->|balances' year in the ask| WR[whatIfRunFor and useSlotRun: the run's bundle key carries the year]
  SH --> AP[useWhatIf Apply]
  TR -->|pending bundle| AB[applyBundle draft, bundle, balancesYear]
  WR --> AB
  AP --> AB
  KW[Kept what-if from the saved plan] --> WR
  AB --> ARM[one-time-inflow arm]
  ARM -->|item gone| RG[refused: one-time-gone]
  ARM -->|move to its own year| NC[no change]
  ARM -->|closed sale; sale R17 would ask about; move of a flagged gift| RS[refused: sale closed or unsettled]
  ARM -->|main-home sale while the plan carries another| RM[refused: main homes]
  ARM -->|sale moved to a year before its own| RE[refused: sale earlier]
  ARM -->|year outside the plan's years| RO[refused: year outside]
  ARM -->|R15's rule flags the gift's new year| RB[refused: year in balances]
  ARM -->|ok| CL[copy's oneTimeInflows: item removed or re-dated]
  CL --> PB[the plan's own builders: two-year rule, heir rule, deflator, stops]
  PB --> RUN[the copy's run and its TableMeta]
  RUN --> LH[left half's reading; Cash Flows' paired Other inflows]
  CL -->|Apply only| PL[the plan's draft]
```

What each item offers and what the arm refuses, with the balances entered in year B:

| Item | Row | "A different year" | Years a move may take | The arm refuses |
|---|---|---|---|---|
| Gift dated after B | yes | yes | after B, to the plan's last | a move to B or earlier |
| Gift dated B or earlier | yes, with a note | no: leave it out only | — | any move |
| Home sale, open, dated after B | yes | yes, unless it sits in the plan's last year | after its own year, to the plan's last | a move to a year before its own |
| Home sale answered as the main home, beside another such sale | yes, with a note, no choice | no | — | any change |
| Home sale, open, dated B or earlier, whatever it keeps | yes, with a note, no choice | no | — | any change |
| Home sale, closed | no | — | — | any change |

Every move also stays inside the plan's years (R10), and a move to an item's own year changes nothing.

### Assumptions

- The compared value is the plan's year alone, as the stop-year row prints its year; the amount stays on Profile.
- A gift R15 flags at its own year keeps its row for leaving it out: that never counts money twice.
- The dev seeds are unsaved drafts, so their balances' year is their first year (2026, `balancesSaveYear`), equal to today's year at build; U1 records it, and U5's walk reads the refusals in that frame.
- On the date route the what-if reads the odds at the plan's own stop year, as every lever does (`copyRunFor`); whether the date itself moves is the stop-year row's question, tried beside it.
- No Settings row or door: a one-time item is a Profile fact, not an assumption (the fact registry's `nested` record).

### System-Wide Impact

- **The saved plan.** Version 11. An older open tab, a waiting update or a backup restored on an older copy shows "saved by a newer version" (proven in U3 on the version-10 build's own suites). Every older plan opens here unchanged.
- **Every caller of `applyBundle`** gains the clock argument: the tray's view, `whatIfRunFor`'s copy maker, `useWhatIf`'s Apply, `railChrome.leftOverNoteFor` (so `applyState` and `trayApply`), and their tests. `stress.ts` leaves the list (KTD4).
- **Every `useSlotRun` host in the Shell** passes the year in its ask: `useWhatIf`'s own, Probability's right side, Cash Flows' own, the two tax runs and the three claims. The right side's and Cash Flows' keys carry the year when their bundle holds a one-time lever (each can run a kept what-if); the tax and claim slots' keys stay byte for byte. The stress slots run on `useStress` and do not change.
- **No engine, solver, staleness or vintage change.** Saved recommendations, the pricing ledger and `SOLVER_CODE_VERSION` are untouched.
- **CSP.** No new library; the row uses the kit's `Select` and `WholeInput`, already proven under the header by `verify:csp`'s tray arm.
- **Docs.** Line citations move in `whatIf.ts`, `model.ts`, `scenarioCodec.ts` and `railChrome.ts`, and U2, U7, U3 and U4 add tests, which moves the test count in README and the roadmap; each such commit runs `pnpm doc:reanchor` once, then `pnpm verify:doc-stats`.

### Risks

| Risk | Mitigation |
|---|---|
| A host runs a move without the guard. | KTD4's required argument (typecheck names every caller); a test per host (the tray's pending refusal, the run's refusal, Apply's refusal). |
| A kept what-if ages into a double count after the balances are re-entered. | The refusal lives in `applyBundle`, read on every run (AE5); the run's bundle key carries the clock, so a re-save re-asks (KTD4). |
| Apply drops a home sale's tax that may still be owed, or re-dates a flagged gift past its flag. | R9: no row for a closed sale or one R17 would ask about, and no move for a flagged gift; the arm refuses each by name. |
| A moved or left-out sale makes a sale's main-home answer untrue. | R14 for the moved sale itself; R13 freezes every main-home sale on a plan carrying two, so no change can free another's gain. |
| The copy's run names the wrong item after a leave-out (the item list shifts). | `TableMeta.oneTime` is built from the run's own draft (`tableRun.ts`), so the copy's list and its ledger stay aligned; the paired column reads the year's total, never an item's place (KTD7); U4 tests the copy run's meta after leaving out the first of two items. |
| A version-10 copy meets a version-11 plan badly. | KTD2: the version-10 build's own suites, run on U3's parent before its first edit. |
| The schema number collides with gap 4's loan half or the early-withdrawal charge. | The next free number at U3's start; U6 updates both plans and TODO. |
| The new control widens the tray's shared control column and breaks a word at 1088 px. | `w-full max-w-*`; a fit arm at the seam (U4). |

### Deferred to Implementation

- Exact names: the op vocabulary's constant, the offer type, the commit function, the list writer, the bundle-key helper and its table, the copy keys and slots.
- The clock argument's exact shape (a bare year or a one-field context).

---

## Implementation Units

### U1. Measure first: what the tray must read

- **Goal.** Record, before any code, the readings each choice gives on the seeds that carry one-time money, so U5's walk has an oracle and the "why try it" figures are today's.
- **Requirements.** R5; the Problem Frame's figures.
- **Dependencies.** None.
- **Files.** This plan (its "As measured" bullet). The scratch script lives in the session scratchpad and is never committed.
- **Approach.**
  1. A scratch `.mts` run from the project with `pnpm exec tsx --tsconfig tsconfig.json` (TODO's "Driving the app" recipe), through the app's own calls only.
  2. Each reading is taken where the tray takes it: `copyRunFor` itself (`src/ui/workbench/whatIfRun.ts`), handed the plan's committed answer and a copy maker that, before the lever exists, deletes the item through `deleteOneTime` or sets its year. `copyRunFor` builds the copy's table base from the plan's own date outcome and passes no offset of its own unless a stop-year change is held, so a hand-built table base would not be the tray's reading.
  3. `?seed=homesale` (spine): the plan's lasting share and room, and the copy's reading with the sale left out and with it moved to 2034.
  4. `?seed=dateinherit` (date route): the plan's date and lasting share, and the copy's reading with the gift left out and with it moved to 2034.
  5. Record each seed's balances' year (2026 on these unsaved drafts) and which move years the rules refuse there.
- **Test expectation.** None. A measurement; its record is the "As measured" bullet.
- **Verification.** Every figure above is recorded before U2's first edit, with the commit it was taken on.
- **As measured (b9-8, 2026-11-29, on `7fcd6733`).** Built as the store builds them: the spine through `buildSpineParams` → `runEngine(params, seed, { bandFan, survivorConditioned, healthReadout })` → `fromWire`, the date route through `buildDateInput` → `runDateSearchEngine(input, seed, 'final')` → `dateSearchFromWire`, each committed as a final answer; each copy through `copyRunFor` with a copy maker calling `deleteOneTime(d, 0)` or writing the item's year, its `many` request run through `runEngine` and read by `whatIfReading` and Probability's ring words. Both seeds carry the dev seed `0xbada55`. The script: `~/.claude/projects/C--Users-brigg-ai-learning-journey-projects-the-back-nine/b9-onetime-tools/measure.mts` (not committed; run `pnpm exec tsx --tsconfig tsconfig.json <path> homesale --room` or `… dateinherit` from the project; its imports are `file:///` URLs, because a bare `C:/` path fails in Node's ESM loader, and its `oneTimeSaveYear` import moved to `src/ui/resultSave.ts` at U2).
  - **`homesale`** (spine, 2,000 paths): the plan lasts 97.65% ("better than 9 in 10", "More than covered"), median end $1,228,125, room $7,300 a month (the store's spend solve; $7,400 fails). Sale left out: 86.75% ("9 of 10", "On track"), median end $635,454. Moved to 2034: 97.35% ("9 of 10", "On track"), median end $1,095,785. Room is not on the tray's left half (no spend solve runs for a copy), so the copies carry none. Matches U11's pre-walk (86.75%) and the surtax build's U3 (97.65%, $7,300) exactly. A move of 0.3 points drops the ring's words a band: U5 expects it.
  - **`dateinherit`** (date route, 16,000 paths): the plan's date is work-optional in 2026 on both tracks (offset 0); it lasts 95.41% (lower bound 0.95), essentials 97.79%. Gift left out, read at offset 0: 86.69% (0.86), essentials 93.79%. Moved to 2034: 95.875% (0.96), essentials 98.03%. A copy reads at the plan's own offset; no date search runs for it.
  - **The later gift reads higher**, untraced: the couple is 57 and 57 on a priced marketplace plan, and 2034 is their first Medicare year. A guess, never to be quoted: the gift's draws before Medicare lift the income the marketplace discount is figured on. U5's false-pass hunt traces the cause through the engine before any word leans on it; R4 already keeps the row from saying a choice helps.
  - **The clock and the refused years** (KTD4's order through today's predicates): both drafts are unsaved, so the balances are as of 2026 (`balancesYearFor` undefined; `oneTimeSaveYear` = `balancesSaveYear` = the plan's first year). `homesale` (years 2026–2080, one main-home sale, not asked R17): refused 2029 and earlier (R14), 2081 on (R10); 2030 is no change; 2031–2080 open. `dateinherit` (2026–2088, the gift not flagged): refused 2025 and earlier (R10), 2026 (R8), 2089 on (R10); 2030 is no change; 2027–2088 open.
  - Run time: the final-tier date search took 170 s single-threaded in Node; a copy run about 21 s.

### U2. The balances' year reaches every caller of `applyBundle`, and one helper keys a bundle

- **Goal.** `applyBundle` takes the balances' year as a required argument, every caller hands it over, and every slot keys its run through one helper, so U3's guard has its clock in every host and no reading can outlive it. Nothing reads the year yet.
- **Requirements.** R8 (its clock); KTD4.
- **Dependencies.** U1.
- **Files.**
  - `src/intake/whatIf.ts` (the signature); `src/intake/stress.ts` calls `withEnhancedSubsidies` directly in place of `applyBundle` (the same draft; its tests unchanged).
  - `src/ui/resultSave.ts` (`oneTimeSaveYear` moves here beside `balancesYearFor`), `src/ui/screens/profile/drawers/oneTimeFields.ts` and `src/ui/screens/profile/profileView.ts` (their imports of it).
  - `src/ui/workbench/whatIfRun.ts`: the bundle-key helper and its per-kind table (every kind `false`), `whatIfRunFor`, and the slot's ask payload (`WhatIfSlot` asks with the year; `createWhatIfSlot` passes it to the copy maker). `copyRunFor`, `createCopySlot`, `stressRun.ts` and `useStress.ts` do not change; only the copy-maker closure does.
  - `src/ui/workbench/useWhatIf.ts`: `useSlotRun` (its key, its effect's dependencies and its current-view compare read the helper; its two `slot.ask` calls pass the year), `useWhatIf`, Apply's `isCurrent` and its `applyBundle` calls.
  - `src/ui/workbench/railChrome.ts`: `leftOverNoteFor` and `applyState`, which calls it.
  - `src/ui/shell/Shell.tsx`: the year resolved once and handed to the eight `useSlotRun` hosts (`useWhatIf`'s, `right`, `cfOwn`, `taxWinnerRun`, `taxBaselineRun` and `claimRun0` to `claimRun2`), the direct `whatIfRunFor` call for the plan's meta, and the tray. The Cash Flows share test (`cfShares`) and `useWhatIf`'s exported `shownKey` stay plain bundle identity (KTD4).
  - `src/ui/screens/retirement/trayView.ts` (`TrayInput` gains the balances' year; so does `trayApply`'s own input object, which passes it to `applyState`), `src/ui/screens/retirement/ActionItemsTray.tsx` (its `trayView` and `trayApply` calls).
  - The tests that call these: `src/ui/screens/settings/__tests__/settingsView.test.ts` (two `trayView` calls), `src/intake/__tests__/whatIf.test.ts`, `src/ui/workbench/__tests__/railChrome.test.ts`, `src/ui/workbench/__tests__/whatIfRun.test.ts`, `src/ui/screens/retirement/__tests__/trayView.test.ts`, `src/ui/screens/retirement/__tests__/ActionItemsTray.test.tsx`, `src/ui/__tests__/keptWhatIfRoundTrip.test.ts`, `src/ui/screens/dashboard/__tests__/snapshotView.test.ts` and `src/ui/screens/tax/__tests__/taxRunsView.test.ts` (direct `whatIfRunFor` calls), and the retirement and drawer tests that call `applyBundle` directly (`analysisTabs`, `inheritedScreens`, `probabilityView`, `socialSecurityView`, `drawerSave`, `expensesGoalsSave`).
- **Approach.**
  1. The Shell already receives `balancesYear` (`ShellProps`). Resolve the balances' year once through `oneTimeSaveYear(draft, balancesYear)` and hand it to every host listed above.
  2. The year rides inside the slot's ask payload (`createCopySlot`'s builder takes `(answer, liveSeed, a)`), Refresh's same-bundle ask included.
  3. The helper returns exactly `canonicalIdentityToken(bundle)` while no kind in the bundle reads the clock, which is every kind in this unit.
  4. Each test caller passes a named year; a shared test constant keeps the churn mechanical.
  5. The year is unused inside `applyBundle` until U3; its name starts with `_` until then (`argsIgnorePattern: '^_'`).
- **Patterns to follow.** The `balancesYear` hand-down to Profile and the Stepper (`docs/landmines.md`, Persistence and schema: a prop handed to one host must reach every host).
- **Test scenarios.**
  - The helper: a bundle of any existing kind keys exactly as `canonicalIdentityToken(bundle)` under balances' years 2026 and 2027 (`whatIfRun.test.ts`).
- **Verification.** `pnpm typecheck` and `pnpm lint` green; the touched test files green, unchanged in what they assert beyond the helper's one test.
- **As built (b9-8, 2026-11-29).** `applyBundle(draft, bundle, _balancesYear)`, required, read by no arm yet; `stress.ts` calls `withEnhancedSubsidies(draft, false)` directly (the same draft; its dead refusal branch gone). `oneTimeSaveYear` lives in `src/ui/resultSave.ts`, its draft widened to `Pick<CurrentScenario, 'savedAt' | 'startCalendarYear'>`. The helper is `whatIfBundleKey(bundle, balancesYear)` in `src/ui/workbench/whatIfRun.ts` over an exhaustive `READS_BALANCES_YEAR` table (every kind `false`); a what-if slot asks with `WhatIfAsk { bundle, balancesYear }`. The Shell resolves `balancesAsOf = oneTimeSaveYear(draft, balancesYear)` once and hands it to `useWhatIf`, the seven other `useSlotRun` hosts, the plan-meta `whatIfRunFor` (its memo depends on it) and the tray; `cfShares` and `shownKey` stay plain identity. `ActionItemsTray.test.tsx` needed no edit (it renders through the Shell). 14 test files take a named `BALANCES_YEAR = 2026`; the one new test keys a sample bundle of every kind, the empty bundle and the all-kinds bundle as `canonicalIdentityToken` under 2026 and 2027. typecheck 0, lint 0, 17 touched files 481/481; no doc cites a moved file by line.

### U7. Groundwork that changes no saved shape: the list writer and the id rule

- **Goal.** Land what U3 needs that a version-10 build can carry, so U3's commit holds only the new kind and what the compiler forces with it, and reverting U3 leaves this standing.
- **Requirements.** R7 (the writer); KTD3, KTD8.
- **Dependencies.** U2.
- **Files.**
  - `src/intake/whatIf.ts`: the one-time list writer (set the list, or strip the key when it empties).
  - `src/ui/screens/profile/drawers/oneTimeFields.ts`: `deleteOneTime` delegates to it, keeping its index signature.
  - `src/shared/stableIds.ts`: `IdBearingPlan` gains `oneTimeInflows`, and `idsInUse` counts each item's id; `src/ui/screens/profile/drawers/OneTimeDrawer.tsx` and `HomeSaleDrawer.tsx` drop their own unions.
  - Tests: `src/ui/screens/profile/drawers/__tests__/oneTimeFields.test.tsx`, `src/shared/__tests__/stableIds.test.ts`.
- **Approach.** The list writer, `deleteOneTime` onto it, and `idsInUse` (KTD3, KTD8).
- **Patterns to follow.** `withKeptWhatIfs`.
- **Test scenarios.**
  - `deleteOneTime` of a plan's only item writes no `oneTimeInflows` key, and of one of two items leaves the other in place, as before.
  - `idsInUse` holds each one-time item's id.
  - A fresh id minted against `idsInUse` never equals a live one-time item's id (the injectable random bytes forced to collide once).
- **Verification.** The touched suites green; typecheck and lint green.
- **As built (b9-8, 2026-11-29).** The writer is `withOneTimeInflows(d, list)` in `src/intake/whatIf.ts`, beside `withKeptWhatIfs`: it sets the list, or strips the key when it empties. `deleteOneTime(d, index)` keeps its index signature and writes through it. `idsInUse` counts each one-time item's id (`IdBearingPlan.oneTimeInflows`, optional), so both drawers mint with `freshStableId(idsInUse(opened))` and their hand-built unions are gone. Side effect, safe: `withMissingIds` now also steers clear of an id a one-time item holds, which changes a result only where two ids would have collided. `LEVER_IDS` waits for U3 (the kind does not exist yet). Three tests: Delete through the writer (the only item takes the key; one of two leaves the other at either index; the draft handed in unchanged); `idsInUse` holds a gift's and a sale's id; a fresh id never equals a live item's (the random bytes forced to collide once). typecheck 0, lint 0; touched files 358/358; no doc cites a moved file by line.

### U3. The lever: its kind, the version-11 step and the arm with its refusals

- **Goal.** A what-if can leave out or re-date a one-time item, refused by name where R6, R8 to R10, R13 and R14 say, and a kept what-if can save it under version 11.
- **Requirements.** R5, R6, R8, R9, R10, R12, R13, R14; KTD1, KTD2, KTD4, KTD6, KTD8.
- **Dependencies.** U7.
- **Files.**
  - `src/shared/model.ts`: the kind, its row in `WhatIfLeverFieldsV6`, the op vocabulary, `CURRENT_SCHEMA_VERSION` = 11 and the label history.
  - `src/shared/scenarioCodec.ts`: the `LEVER_ARMS` arm, a `versionElevenFieldIn` probe (`versionSevenFieldIn`'s kept-lever scan), the 10 → 11 step, the header ladder.
  - `src/intake/whatIf.ts`: `TARGET`, the arm and the seven refusals; the arm reads the year range through `inOneTimeYearRange`, a sale's closing through `asksSaleClosedBySave`, a gift's flag through `oneTimeFlagKind` and `oneTimeFlagged`, and the main-home count through each sale's `mainHome` on the draft it was handed.
  - `src/shared/stableIds.ts`: `LEVER_IDS` returns `[itemId]`.
  - `src/ui/workbench/whatIfRun.ts`: the new kind's row in the bundle-key table is `true`.
  - `src/ui/workbench/railChrome.ts`: `LEVER_TARGET` (`one-time-inflow:<itemId>`), `KIND_COLUMNS` (an empty set until U4), `REFUSAL_KEYS` (`one-time-gone` only) and `refusalWords`' six slot arms; `src/ui/copy.ts` and `src/ui/copyGuard.ts` for the refusal words (U4's drafts).
  - Tests: `src/intake/__tests__/whatIf.test.ts`, `src/shared/__tests__/scenarioCodec.test.ts`, `src/shared/__tests__/stableIds.test.ts`, `src/store/__tests__/session.test.ts` and `src/ui/__tests__/scenarioFromDraft.test.ts` (the raw-byte version literals), `src/ui/__tests__/draftFromScenario.test.ts`, `src/ui/__tests__/keptWhatIfRoundTrip.test.ts`, `src/ui/workbench/__tests__/whatIfRun.test.ts`, `src/ui/workbench/__tests__/railChrome.test.ts`, `src/ui/__tests__/copyGuard.test.ts`; `src/shared/__tests__/schemaVersionFloor.test.ts` in the later commit.
- **Approach.**
  1. Before any edit: run the version-10 build's own `scenarioCodec`, `backup` and `session` suites on the tree as U7 left it (U3's parent), and record their counts in "As built" (KTD2, insight 150).
  2. The kind, its fields and the op vocabulary (KTD1); the codec arm, the probe and the step (KTD2), on `versionTenFieldIn`'s and the 9 → 10 step's patterns.
  3. Move the pins as the version-10 bump did: the version-10 pin becomes "decodes as current", a new absolute pin at 11, the literal-successor list gains 10, the schema-surface record gains the kind and the op vocabulary.
  4. The arm (KTD3, KTD4, its checks in KTD4's order) and the refusals (KTD6).
  5. Let the compiler name the forced rows (`TARGET`, `ARMS`, `LEVER_ARMS`, `LEVER_IDS`, `LEVER_TARGET`, `KIND_COLUMNS`, the bundle-key table, `REFUSAL_KEYS`), then sweep the per-kind lists it cannot see: every kind has a target and its columns (`railChrome.test.ts`), each kind moves only its own fields in the copy's inputs (`whatIfRun.test.ts`), the every-kind kept list in the codec suite's fixture, and the "never writes the plan's draft" deep-frozen arm in `whatIf.test.ts`, which gains both ops.
  6. Run `pnpm doc:reanchor` once: it rewrites line citations in `src` comments as well as docs (the version-10 bump moved them in `session.ts`, `staleness.ts`, `IntakeApp.tsx`, `draftFromScenario.ts`, `settingsView.ts` and five test files).
  7. In its own later commit: `FLOOR` = 11, with the 10 → 11 sentence in the test's header.
- **Patterns to follow.** The version-10 bump (`878bb291`, floor `4a852e79`); the `inherited-pace` arm and its refusals; `checkKeptWhatIfV6`'s per-kind arm; the `stop-year-outside-window` arm of `refusalWords`.
- **Test scenarios.**
  - Covers AE2. "Leave it out" on `homesale`: `buildSpineParams` over the applied copy deep-equals `buildSpineParams` over `deleteOneTime` of the plan.
  - Covers AE3. A move on `dateinherit` to 2034: the applied copy's built inputs deep-equal the plan's with the item's year set to 2034.
  - Covers AE9. Leave-out of a plan's only item: the copy has no `oneTimeInflows` key, and Profile's Delete writes the same draft.
  - Covers AE4. Balances' year 2026, a gift dated 2030: a move to 2026 refused as `one-time-year-in-balances`, to 2027 applied, to 2025 refused as `one-time-year-outside`.
  - Covers AE5. The same kept move to 2027, run with balances' year 2026 (applies) and 2028 (refused by name).
  - Covers AE6. A lever on an id no item holds: refused as `one-time-gone`.
  - Covers AE7. A closed sale: refused as `one-time-sale-closed`, a leave-out and a move alike. Open sales dated 2026 with balances' year 2026, one keeping money and one keeping $0: each refused as `one-time-unsettled` (kind `homeSale`), a leave-out and a move alike.
  - Covers AE12. A gift dated 2026, balances' year 2026: its leave-out applies; its move to 2030 is refused as `one-time-unsettled` (kind `gift`).
  - Covers AE11. The `homesale` sale (2030): a move to 2028 refused as `one-time-sale-earlier`; to 2030 itself, a no change (the copy is the plan's draft); to 2031 applied. A kept move to 2031, run after the plan's sale is re-dated to 2031, applies as no change, never refused.
  - Covers AE8. Two sales answered as the main home, 2030 and 2032: a leave-out or a move of either refused as `one-time-main-homes`, naming both, in either order within a bundle and beside an unrelated gift lever. One main-home sale (2030) beside a sale not answered as the main home (2032): a leave-out and a later move of each apply.
  - Two one-time levers on one item: refused as a duplicate target. Levers on two items: both apply.
  - The plan's own draft, deep-frozen, is unchanged after a leave-out and after a move.
  - The codec: a version-11 plan with each op decodes; a `leave-out` carrying `year`, a `move` without one, a non-integer year, an unknown op, and a missing `itemId` are each refused; a lever naming an id no item holds decodes (§7.3).
  - The step: on a plan holding no one-time list (its lever names an absent item, which decodes), so that only the 10 → 11 step can refuse, labels 6 to 10 carrying the new kind are refused naming `keptWhatIfs[k].levers[j].kind`; each version-11 twin opens, and a version-10 plan without the kind climbs unchanged. (With a one-time list on the plan, labels 6 to 8 would meet the 8 → 9 step's refusal first.)
  - A plan labeled 12 surfaces "saved by a newer version".
  - The bundle key: the same answer and a bundle holding a one-time lever give two keys under balances' years 2026 and 2027; a bundle without one gives one key under both (`whatIfRun.test.ts`).
  - `LEVER_IDS`: after an item that a kept lever names is deleted, a fresh id minted against `idsInUse` never equals that item's id.
  - Each worded refusal's words name the item in quotes after its noun (`one-time-main-homes` both sales) and say the what-if isn't run; the unsettled words ask a gift whether its money came and a sale whether it closed; `one-time-gone`'s words name no item; no word says when the balances were entered or saved.
  - A kept what-if holding a one-time lever survives save, encode, decode and open field for field.
- **Verification.**
  - The version-10 build's own suites passed on U3's parent before the first edit, their counts recorded.
  - The touched suites green; `pnpm typecheck` and `pnpm lint` green.
  - The floor commit lands after the bump commit, never with it.
- **As built (b9-8, 2026-11-29).** Before the first edit, the version-10 build's own codec, backup and session suites ran on U3's parent `f6b8624b`: 363 passed (insight 150).
  - **The kind** `one-time-inflow`: `{ itemId, op: 'leave-out' }` or `{ itemId, op: 'move', year }` (`WHAT_IF_ONE_TIME_OPS`); `CURRENT_SCHEMA_VERSION` = 11. The codec refuses a leave-out carrying a year and needs an integer year on a move; it never checks the item exists or reads a clock. The 10 → 11 step is label-only: a disk label 6 to 10 carrying the kind is refused as a writer bug naming `keptWhatIfs[k].levers[j].kind` (labels 3 to 5 meet the 5 → 6 refusal first), then it relabels to the literal 11.
  - **The arm** writes the copy's list through `withOneTimeInflows` (a moved item is a new object at the same index, same id). A move to the item's own year is no change, before any check. Then, in KTD4's order: `one-time-gone`; `one-time-sale-closed`; `one-time-unsettled` (any change to a sale R17 asks about; a move of a gift flagged at its own year); `one-time-main-homes` (counted on `Working.plan`, the draft `applyBundle` was handed, so lever order never matters); `one-time-sale-earlier`; `one-time-year-outside` (through `inOneTimeYearRange(oneTimeYearRange(draft))`, its words reading `oneTimeMoveFirstYear`); `one-time-year-in-balances` (R15's rule on the new year). `LEVER_IDS` returns `[itemId]`; the kind's `READS_BALANCES_YEAR` row is `true`; `LEVER_TARGET` is `one-time-inflow:<itemId>`; `KIND_COLUMNS` empty until U4.
  - **Words** (each flagged for Briggsy): one key, `workbenchRailRefusedOneTimeGone`, and eight slots, `workbenchRailRefusedOneTime{Closed, UnsettledGift, UnsettledSale, SaleEarlier, MainHomes, YearOutsideGift, YearOutsideSale, InBalances}`, each with a `SLOT_RENDER` sample naming "Selling the house". Where they differ from U4's drafts: the gone words open "An inheritance, a gift or a home sale…" (copyGuard reads a clause opening on "gift" as an advice verb); the in-balances words keep "which asks whether it came" only when the year IS the balances' year (the drawer asks only then); the year-outside words are composed as "The … “name” can’t move to {year}[ here]. {range words} [the sale sentence] This what-if isn’t run.", with two range branches U4 did not draft: "Pick a year from {first} on." (an age unknown) and "Your plan has no year it can move to." (a sale in the plan's last year).
  - **Tests:** 29 new (whatIf 13, codec 12, railChrome 3, whatIfRun 1, stableIds 1, keptWhatIfRoundTrip 2, less the replaced pins), plus moved pins: the absolute pin at 11, the literal-successor list, the schema-surface record, `WITH_V11` holding both ops, the raw-byte literals at 11, the bundle-key test (two keys across 2026/2027 for a one-time bundle), `draftFromScenario.test.ts`'s kept lever. typecheck 0, lint 0; the touched files 762/762; `src/shared`, `src/store`, `src/intake` and `src/ui/__tests__` 2,860/2,860. The floor (`schemaVersionFloor.test.ts`, FLOOR = 11) lands in the next commit.

### U4. The tray row and the paired column

- **Goal.** The household sees and uses the one-time money section on the tray, and Cash Flows' paired view shows the money moving.
- **Requirements.** R1 to R4, R7 (Apply and its line), R9, R13 and R14 (the offers and their notes), R11; KTD5, KTD7.
- **Dependencies.** U3.
- **Files.**
  - `src/ui/workbench/railChrome.ts`: `oneTimeOffers` beside `paceOffers`; the `other-inflows` paired column (`PAIRED_COLUMNS`, `COLUMN_READS`, `KIND_COLUMNS`); `applyState`'s open state carrying a list of notes, with the leave-out line.
  - `src/ui/workbench/tableRun.ts` and `src/ui/screens/retirement/cashFlowsView.ts`: `oneTimeWords` moves to `tableRun.ts`; the paired footnotes add its note when the `other-inflows` column is kept (the single-run footnotes' rule).
  - `src/ui/workbench/useWhatIf.ts` (Apply reads the notes list) and `src/ui/screens/retirement/trayView.ts` (`trayApply`; the section, its rows, `oneTimeCommit`, the notes).
  - `src/ui/screens/retirement/ActionItemsTray.tsx`: the row's control and its year row.
  - `src/ui/copy.ts`, `src/ui/copyGuard.ts`: the section's name, the three choices, the year row's label, the wait words, the three narrowed-row notes, the sale's two notes, the Apply line.
  - Tests: `src/ui/workbench/__tests__/railChrome.test.ts`, `src/ui/screens/retirement/__tests__/trayView.test.ts`, `src/ui/screens/retirement/__tests__/ActionItemsTray.test.tsx` (its `Room` through `RoutedShell`, which gains a `balancesYear` prop), `src/ui/screens/retirement/__tests__/cashFlowsView.test.ts`, `src/ui/workbench/__tests__/whatIfRun.test.ts` (the copy run's meta), `src/ui/__tests__/copyGuard.test.ts`.
  - `e2e/rc-screens.spec.ts`: one tray arm on `homesale`.
- **Approach.**
  1. The offers and their bounds (KTD5), then the rows (KTD7); every choice maps to a lever or to `null` when it is the plan's own.
  2. The words, drafted here and flagged; the builder may tighten them, never widen them (KTD6's rules: a name in quotes after its noun, "the Income page", the balances "are as of" a year, each refusal ending that the what-if isn't run):
     - section: "One-time money" (Blueprint's own words for the two kinds together);
     - choices: "In {year}, as planned", "Leave it out", "A different year"; the year row: "Year";
     - wait words, a year outside the offer: "Pick a year from {first} to {last}." For a sale the first year is the one after its own, and the words add: "A home sale moves only to a later year here, because what you told us about living there, and what you'd keep after the loan, is for {year}.";
     - wait words, a gift's year R15's rule flags: "Your balances are as of {balancesYear}, so money that came in {year} may already be in them and count twice. To plan on it in {year}, change its year on the Income page, which asks whether it came.";
     - a flagged gift's note: "The inheritance or gift “{name}” is dated {year}, and your balances are as of {balancesYear}, so its money may be in them already: it can be left out here, but not moved.";
     - a sale in question's note: "The home sale “{name}” is dated {year}, and your balances are as of {balancesYear}, so it may have closed already and can't be changed here. Say on the Income page whether it has closed; if not, give it the year you now expect there.";
     - a main-home sale beside another's note: "Another main-home sale, “{other}”, is on your plan, and each one's tax depends on the other's year, so “{name}” can't be changed here. Change either on the Income page.";
     - a sale's note, left out: "Leaving the sale out leaves out its tax as well as the money you keep."; moved: "This assumes you live there as your main home until {newYear}. Its tax is worked out for that year, and the money you keep stays the figure you gave for {year}, likely low for a later sale."; with either: "Your housing costs on Expenses don't follow it: if you set them to change when you sell, they still change in the year you set.";
     - beside Apply, with a leave-out held: "Applying deletes “{name}” from your plan, with what you told us about it.";
     - the refusals (U3): gone, "An inheritance, gift or home sale this what-if changes is no longer in your plan, so it isn’t run."; closed, "The home sale “{name}” has closed, so a what-if can’t leave it out or move it, and this one isn’t run."; unsettled, a gift: "The inheritance or gift “{name}” is dated {year}, and your balances are as of {balancesYear}, so its money may be in them already and this what-if isn’t run. If it has come in, delete it on the Income page; if not, give it the year you now expect there."; unsettled, a sale: "The home sale “{name}” is dated {year}, and your balances are as of {balancesYear}, so this what-if can’t change it and isn’t run. Say on the Income page whether it has closed; if not, give it the year you now expect there."; earlier, "The home sale “{name}” moves only to a year after {year} here, so this what-if isn’t run."; main homes, "The home sale “{name}” can’t be changed here while another main-home sale, “{other}”, is on your plan, because each one’s tax depends on the other’s year, so this what-if isn’t run. Change either on the Income page."; the two year refusals name the item in quotes ahead of the wait words above and end the same way.
  3. Every new or changed string is quoted verbatim in the commit message and in this unit's "As built".
- **Patterns to follow.** `PaceRows` and `paceCommit`; `paceOffers`; the inherited pair columns' header read from the run's own meta; `applyState`'s left-over note.
- **Test scenarios.**
  - Covers AE1. `homesale`'s offers and rows: one row, its name, compared value 2030, the three choices; a plan with no item, or whose only item is a closed sale, has no section and no Edit drawer item for it.
  - A move year field offers only the offer's bounds: on `dateinherit`'s gift (2030, a plan whose first year and balances' year are both 2026), 2027 through the plan's last year; a typed 2026 shows the flagged-year words and holds no lever; a typed 2025 shows the range words; a blank year holds no lever; the field still at 2030 holds no lever (the plan's own year).
  - Covers AE11. On `homesale`, the year field offers 2031 onward; a typed 2028 shows the sale's words and holds no lever, never clamped.
  - A sale dated in the plan's last year offers "as planned" and "Leave it out" only.
  - Covers AE12. A gift dated 2026, balances' year 2026: its row offers "In 2026, as planned" and "Leave it out" only, with the flagged gift's note. Holding a kept move of it to 2030, the row shows "A different year" with 2030, the footer's refusal line (`[data-tray-refusal]`) shows the unsettled words, and picking "Leave it out" replaces the lever.
  - Covers AE7. An open sale dated 2026 with balances' year 2026: its row shows 2026 with no choice and the in-question note; holding a kept leave-out of it, the row shows the held choice with its way back and the footer's refusal line shows the unsettled words.
  - Covers AE8. Two main-home sales: each row shows its year with no choice and the main-home note naming the other; a main-home sale beside a sale not answered as the main home: both rows keep all three choices.
  - Each host refuses on the balances' year it is handed: on a plan whose first year is 2026 and whose balances' year is 2028, a gift dated 2030 moved to 2027 is refused as `one-time-year-in-balances` by the tray's pending refusal and by `whatIfRunFor`'s run; handed the plan's first year instead, each would let it through. Apply stays shut on that bundle, waiting: a refused run is never current (`isCurrent` needs a landed reading), so Apply's own `applyBundle` check on the live draft is a backstop this kind never reaches, and gets no test of its own.
  - Choosing the plan's own year after a change drops the lever; the row's way back does too.
  - A re-dated clock re-asks (`ActionItemsTray.test.tsx`'s `Room`, re-rendered with a new `balancesYear`): with a one-time bundle shown, moving the balances' year from 2026 to 2027 with the answer unchanged makes the slot ask again, and no reading for the old key shows as current meanwhile (the last figure may show only as updating, KTD4).
  - A sale row, changed to "Leave it out", carries the left-out note and the housing line; moved, the moved note naming the new year and the housing line; a gift row carries none of them.
  - A sale R17 would ask about on an aged-frame fixture (balances' year 2030, sale dated 2029, keeping $0) shows no choice and the in-question note, and a closed sale has no row.
  - The Edit drawer hides a one-time row and `withoutHidden` drops its lever.
  - Apply's line names “{name}” while a leave-out is held and is gone for a move; a bundle holding a spending change that needs the working-year figure confirmed again and a leave-out shows both lines.
  - Apply of a leave-out writes the plan's draft without the item (AE9's draft), through the tray.
  - The paired view on `homesale` with "Leave it out": the Other inflows column shows 2030's money in the plan's cell and none in the what-if's, income tax differs in 2030, and the column's footnote shows.
  - After leaving out the first of two items, the copy run's `TableMeta.oneTime` names only the second, and its rows' first per-item figure is the second item's money (`whatIfRun.test.ts`).
  - `copyGuard`: every new key and slot rendered, each slot's sample with "Selling the house".
- **Verification.**
  - The touched suites green; typecheck and lint green.
  - The new fit arm on Windows, alone, with `-g`, at 1440, at the 1088 seam and on the phone: the section's words break inside no word, the year row is reachable, and the compared column keeps its room (`docs/landmines.md`, the tray control bullet).
- **As built (b9-9, 2026-11-29).**
  - **One rule.** The arm's per-item check is now an exported `oneTimeShut(plan, item, balancesYear)` in `src/intake/whatIf.ts` (`sale-closed`; `unsettled`, whose `leaveOut` stays open for a gift R15 flags at its own year; `main-homes`, counted on the handed plan). The arm refuses by it, in KTD4's order, and `oneTimeOffers(draft, balancesYear)` in `railChrome.ts` offers by it, beside `oneTimeMoveFirstYear` and the one range rule. A test sweeps every year from 2020 to 2095 on `dateinherit` and `homesale` under balances' years 2026 and 2028: `oneTimeCommit` lets a year through exactly when `applyBundle` runs it.
  - **The row.** `TrayControl` gains `one-time`: the choices drawn are the offer's open ones plus the held lever's (a kept change on a now-shut row shows with its way back); a row with one choice draws the plan's year as text. `OneTimeRows` in `ActionItemsTray.tsx` takes the pace row's shape: a picker sized `w-full max-w-52` (the pace picker's width), and for "A different year" an indented `WholeInput` year row that opens on the plan's year, which holds no lever. A blank or refused year is the row's held words, so Refresh and Apply stop on it. Notes: the narrowed note (R9, R13), and a sale's changed note only while the arm accepts its held change. A refused kept change says nothing of what it would do; the footer's refusal line says why. While a move is chosen the row's lines ride under the year box, the item's last row (an eye fix at 1440: under the picker, the four-line moved note pushed the box away from it, and a refused year's words sat above the box that held it).
  - **Apply.** `ApplyState.open` gains `deleteNote` beside `leftOverNote` (two named fields, not a list, so every existing open state compares byte for byte). `trayApply` shows both, the left-over note first. `useWhatIf.apply` still carries only the left-over note into its words after the write, since "Applying deletes…" is no longer true once applied: a tightening of KTD7's "both read the list".
  - **Cash Flows.** `PAIRED_COLUMNS` gains `other-inflows` after Social Security (`oneTimeIn`; year 0 prints exact; headed by the plan's run's kinds), `KIND_COLUMNS` gives it to the kind, `oneTimeWords` moved to `tableRun.ts`, and the paired footnotes add its note while the column is kept.
  - **Where the words differ from the drafts above.** A sale not answered as the main home gets a moved note with no "you live there" sentence (the draft assumed every sale was a main home). A sale's blank year waits on the same words as a year outside its range (the sale sentence included). The counts-twice sentence and the sale-later sentence each live once in `copy.ts` (`oneTimeInBalances`, `oneTimeSaleLater`), shared with U3's two year refusals, whose text is unchanged.
  - **New words** (each flagged for Briggsy's read): the section "One-time money"; the choices "In {year}, as planned", "Leave it out", "A different year"; the year row "Year", its box named "{name}: year". Wait words: "Pick a year from {first} to {last}." (U3's range words; "Pick a year from {first} on." while an age is unknown; "Your plan has no year it can move to."); a sale's adds "A home sale moves only to a later year here, because what you told us about living there, and what you’d keep after the loan, is for {year}."; a gift's flagged year "Your balances are as of {balancesYear}, so money that came in {year} may already be in them and count twice. To plan on it in {year}, change its year on the Income page, which asks whether it came." (the last clause only when the year is the balances' own). Notes: "The inheritance or gift “{name}” is dated {year}, and your balances are as of {balancesYear}, so its money may be in them already: it can be left out here, but not moved."; "The home sale “{name}” is dated {year}, and your balances are as of {balancesYear}, so it may have closed already and can’t be changed here. Say on the Income page whether it has closed; if not, give it the year you now expect there."; "Another main-home sale, “{other}”, is on your plan, and each one’s tax depends on the other’s year, so “{name}” can’t be changed here. Change either on the Income page."; a sale left out, "Leaving the sale out leaves out its tax as well as the money you keep. Your housing costs on Expenses don’t follow it: if you set them to change when you sell, they still change in the year you set."; moved, "This assumes you live there as your main home until {newYear}. Its tax is worked out for that year, and the money you keep stays the figure you gave for {year}, likely low for a later sale." (not a main home: "Its tax is worked out for {newYear}, and the money you keep stays the figure you gave for {year}, likely low for a later sale."), then the same housing sentence. Beside Apply: "Applying deletes “{name}” from your plan, with what you told us about it." (two or more: "“A”, “B” and “C” … about them.").
  - **U5's card (b9-10), each flagged for Briggsy's read.** A gift's refused year now leads with the open years, as a sale's does: "Pick a year from 2027 to 2088. Your balances are as of 2026, so money that came in 2026 may already be in them and count twice. To plan on it in 2026, change its year on the Income page, which asks whether it has come in." (U3's refusal shares the clause, so it reads "has come in" there too.) The notes quote the household's dollars: a sale left out, "Leaving the sale out leaves out its tax as well as the $450,000 you keep."; moved, "This assumes you live there as your main home until 2034. If you move out years before the sale, more of its gain can be taxed than shown. Its tax is worked out for 2034, and the $450,000 you keep stays the figure you gave for 2030, in today’s dollars, likely low for a later sale." (not a main home: from "Its tax is worked out for 2034"); a gift, which had no note, left out "This what-if runs without its $250,000." and moved "Its $250,000 stays the same in today’s dollars in 2034. If it’s a set $250,000, by then it would equal about $194,000 in today’s dollars, so this can read better than it should." (the set sum priced through `nominalDeflator`, the one path rate lines take, to the nearest $1,000). The housing sentence shows only on a plan with spending lines (a one-figure plan has nothing to time to the sale) and says which way it leans: "Your spending lines on Expenses don’t follow it: a line you set to end or start in 2030 still does, so if a cost of the house ends then, this what-if can read better than it should." A move gets a line beside Apply: "Applying moves “Selling the house” to 2034 in your plan." The paired view's note drops "so on the Summary it also shows under Planned saving, kept in taxable" (its table has no such column): "…It goes into your taxable savings. In a future where your savings run out first, none of it is counted." A sale's note, single run and paired, now says "none of it pays that year’s bills, not even the tax on the sale" (was "…, the tax on the sale included").
  - **Tests:** 19 new (trayView 14, ActionItemsTray 3, cashFlowsView 1, whatIfRun 1; the suite 6,737 → 6,756), railChrome's U3 pin ("no column of its own yet") rewritten to the Other inflows column, the paired fixture's `oneTimeIn` and its field read, 10 `SLOT_RENDER` samples. The fit arm in `e2e/rc-screens.spec.ts` (homesale: as planned, left out, a refused year, a good one) passed on Windows, alone, with `-g`, at 1440, at the 1088 seam and on the phone, before and after the eye fix; the eye read it at 1440 and on the phone. typecheck 0, lint 0, the touched suites 345/345; `pnpm doc:reanchor HEAD --apply` moved 73 citations, none for hand review.

### U5. The Caddie pre-walk on the tray

- **Goal.** A cold read of the new section, its words and its refusals, with a false-pass hunt on the readings.
- **Requirements.** R1 to R4, R8; Goal Capsule stop condition 2.
- **Dependencies.** U4.
- **Files.** `e2e/caddie-walk.spec.ts`'s `SEED_EXTRAS`, a record keyed by seed: the tray walker extends `homesale`'s existing row (the sale's drawers) and adds a `dateinherit` row; `docs/caddie/cold-read-log.md`.
- **Approach.**
  1. On each seed the walker opens Action Items, picks "Leave it out", refreshes and captures; then "A different year", types a refused year (2028 on `homesale`, the sale's words; 2026 on `dateinherit`, the in-balances words) and then 2034, refreshes and captures; then Cash Flows' paired view of that what-if.
  2. Walk through `/caddie` with `CADDIE_TARGETS` naming those states; each state is proven present in the bundle before any seat reads (the distill list's lesson on states behind an interaction).
  3. The false-pass hunter compares each captured left-half reading with U1's figure for the same choice and seed.
- **Test expectation.** None. A cold-read walk; the chaired card is the record.
- **Verification.** A chaired card is filed; every word it changes ships flagged and is quoted in U4's "As built"; any figure that differs from U1 stops the build (stop condition 2).
- **As built (b9-10, 2026-11-29).** back-nine-design and emil-design-eng loaded first; the row passed both reads (the kit's changed cue, never colour alone; no motion of its own). The walker (`walkOneTimeTray` in `e2e/caddie-walk.spec.ts`, rows for `homesale` and `dateinherit`) captures six states per seed in the plan's order, plus Cash Flows on its Summary tab (the page keeps its last tab, and Maps offers no paired view). `CADDIE_EXTRAS_ONLY=1` walks a seed's extras alone. Two harness faults found on the way, both fixed: the pinned page clock froze the balance bar's redraw at its old height (~$635k drawn as tall as ~$1.2mm; a live browser with motion on drew 57 px against 111 px), so every walk now runs under reduced motion from its first page (switched on mid-page it did nothing: the chart was built with motion on); and at his window the open tray sits below the pinned above-fold frame, so a `crop-tray.png` now ships with each tray state. **Every left-half reading matched U1** (`homesale` left out "9 of 10", "On track", ~$635k; moved ~$1.1mm; `dateinherit` left out "9 of 10", moved "better than 9 in 10"): stop condition 2 did not fire. **The later gift traced** through the engine on the same draws: the 2034 gift rescues 135 paths and loses 61 (+0.46 points), the gap survives with the marketplace cliff off (enhanced subsidies) and with the 2030–2033 conversions off, and at near-zero market risk the 2030 gift ends higher ($3.21M against $3.03M; the middle future at full risk $1.73M against $1.66M). The cause is market timing only: a fixed $250,000 arriving in 2034 can't be shrunk by bad 2030–2033 markets. No word leans on it (R4). **`dateinherit` left out reads "9 of 10 if you stop in 2026" while `dip` (no gift) dates 2031**, consistently: `dip`'s 2026 stop reads 86.69% (0.86), the copy's own figure; its curve sags under the bar at 2028–2030, so the date search crowns 2031 (Act 5's OQ6: a working household's what-if reads one stop year, no date search). The card (`docs/caddie/cold-read-log.md`, 2026-11-29 (b9-10)) changed five sets of words, then a fresh re-read on the re-walk (`temp/caddie/u5-onetime-fix2`) changed five more, all quoted in U4's "As built" under "U5's card"; three register entries took the rest (Tier 0 candidate *An inheritance or gift is asked "in today's dollars"…*, Tier 2 *A tray row holding a refused value looks like a row that took it…*, Tier 3 *The one-time what-if's Caddie leftovers…*). The row's fit arm passed on Windows, alone, at 1440, 1088 and the phone, after each round of words.

### U6. The docs and the register

- **Goal.** Every doc that lists the lever kinds, the tray's sections or the saved plan's versions says what this build added, and every leftover has a home.
- **Requirements.** R12; the Scope Boundaries.
- **Dependencies.** U3 to U5.
- **Files.**
  - `docs/architecture.md`: §7.3's ladder prose, its chart and the version list (the 10 → 11 step's field-by-field older-reader judgment); §7.1's one-time bullet (a what-if may leave out or re-date an item through the copy's list, and nothing in the engine changes).
  - `docs/plans/features/one-time-money-in-build-spec.md`: dated notes on R16 ("a kept what-if carries the plan's items unchanged") and on the Key Decision "No Action Items lever in this gap", pointing here.
  - `docs/plans/features/spending-line-repeat-and-rate-build-spec.md` (KTD9, U14) and `docs/plans/features/early-withdrawal-charge-build-spec.md` (KTD11): the next free version is now 12; `TODO.md`'s START HERE "(schema version 11)" the same.
  - `docs/research/rightcapital-ui-reference.md` §2.8 (the lever kinds table and "Existing asset sales"), `docs/plans/rightcapital-map.md` (row 85's "Left for later: the Action Items switch"), `docs/roadmap.md` (a You-Are-Here row).
  - `docs/backlog.md`: close the tray entry with where each leftover went. File the three deferred items, the non-goals "moving a home sale earlier" and "changing a main-home sale beside another" with their "would change", and one pre-existing gap this build found, judged before filing: re-dating a main-home sale on the Income page past another main-home sale's year flips which of the two the two-year rule frees (`homeSaleExcludable` re-reads the list; only `homeSaleGainInput` reads it, and the problems check re-judges the year alone), while each sale's "lived there" answer, given for the old order, is never asked again, so the freed sale's exclusion can rest on an answer the new order makes false (rosy). Deleting a sale is not this gap: the rule then follows the list as the law would, and the other sale's own answer still stands. Apply's leave-out writes the same draft as Delete, but R13 keeps it from reaching a main-home sale beside another.
  - `docs/landmines.md`: `applyBundle`'s required clock and where it is resolved.
- **Test expectation.** None. Documents only.
- **Verification.** `pnpm verify:doc-stats` exits 0 after `pnpm doc:reanchor` has re-anchored moved citations once.
- **As built (b9-9, 2026-11-29, before U5: U6's docs read nothing the walk produces, and the walk and the review want a fresh window).** `docs/architecture.md`: §7.1's one-time bullet (a what-if leaves an item out or moves it through the copy's list; the guards on the balances' year; nothing in the engine changes), §7.3's ladder (the v11 bump in its list, "today 11", the 10 → 11 label-only step, "reads versions 3 to 10", "writes 11"), its chart (the version-10 node and its refusal) and the version-11 step's older-reader judgment, field by field. Dated notes on the one-time money plan's R16 and its Key Decision "No Action Items lever in this gap". The next free version is 12 in the loan half's KTD9 and U14 and the early-withdrawal plan's KTD11 (TODO already said 12). The clone reference §2.8 names B9's section; the map's row 85 and its gap 5 line; a roadmap row. The register: the tray entry closed with where each leftover went; Tier 3 *The one-time what-if's follow-ups and non-goals…* (the three deferred items and the two non-goals, each with what would change); Tier 0 *Re-dating a main-home sale on the Income page past another main-home sale frees a gain…*, judged against the code first (the drawer keeps `mainHome` through a year change; `homeSaleExcludable` re-reads the list). `docs/landmines.md` (Persistence and schema): `applyBundle`'s required clock and where it is resolved. Any word U5's card changes lands in U4's "As built" and the register as the card says.

### The whole-file review

After U6: a whole-file review of the build's diff with an adversary (the `ultramode-code-review` skill), every finding verified against the code before it is fixed, then `/distill`. The adversary's brief names the paths a calm-but-wrong reading would take: a move that counts money already in the balances, a dropped tax, and a sale's gain left untaxed on an answer the change made untrue.

- **As run (b9-11, 2026-11-29), on `7fcd6733..d89363fd`.** Round 1: seven lenses on opus at xhigh read the build whole: correctness, architecture and the saved plan's shape, testing (faults planted in a scratch copy only), idiom and simplicity, words and screen, and two adversaries, one on money and tax (the brief's three paths) and one on time, state and the callers. None crashed. Every finding acted on was verified by the pilot against the source, each P2 through the app's own calls. Round 2: one reviewer on the fix code alone, with the harm question (can any fix show a reading as current, or read rosier): nothing new, real and material; one stale comment, fixed. A third round was not owed.
  - **What held.** The arm follows KTD4's order; the main-home count reads the handed plan, so lever order never matters; every arm spreads; the codec checks shape only and the 10 → 11 step refuses labels 6 to 10 carrying the kind; one clock reaches every host; the paired column reads the year's total, never an item's place; U5's two rules (the housing sentence only with `draft.budget`; the set sum through `nominalDeflator(startYear, year − startYear)`). A sweep of the tray's offers against the arm (9 item lists, balances' years 2026, 2027, 2028 and 2031, every year 2020 to 2095) found 0 mismatches. The money adversary's attacks on the brief's three paths (a closed main-home sale beside an open one, a mixed bundle, a moved sale's gain, money already in the balances through the left-over credit) all held.
  - **Fixed (P2).** (1) A one-time what-if's reading stayed on screen as current after an Income-page answer the arm reads but the plan's own run does not: a second sale answered as the main home within two years of the first is taxed either way, so the store settles under the same answer key and the slot never re-asked, while the arm now refuses the move (R13). Probed: the stale copy excludes the large gain, the honest one the small one (rosy). `whatIfBundleKey` now carries the committed answer's one-time list for a bundle holding the kind (`READS_BEYOND_ANSWER_KEY`, `src/ui/workbench/whatIfRun.ts`); a tray test, seen red without it. (2) The in-balances words sent the household to the Income page for a year before the balances' year, where the drawer saves with no question and counts twice; that sentence now shows only for the balances' own year.
  - **Fixed (P3).** A kept move to the item's own year (no change in the arm) still showed the moved note and "Applying moves…": one predicate, `oneTimeLeverChanges` (`src/intake/whatIf.ts`), read by the arm, the notes and Apply's line. A moved gift's set sum rounded to $1,000 whatever its size ("a set $10,000 … about $10,000"): the nearest $100 below $100,000, and the sentence dropped when the figure is not below the face amount. A held move on a row whose move is shut drew a year box offering years the arm refuses: the year shows as text. `mapsView.ts` reads `oneTimeWords` in place of its own copy of the rule.
  - **Test gaps closed.** Stop condition 1 against the Income page's own writers (`buildSale`, `buildOneTime`) for a moved sale and a moved gift left to an heir (a moved sale's kept amount ×1.3 had passed all 662 lever tests); the right side's clock (a wrong clock planted there passed 98 tests; the new test caught it); the set sum's offset under balances as of 2028.
  - **New words, each flagged for Briggsy's read.** For a year before the balances' year (balances as of 2028, a gift moved to 2027), the tray: "Pick a year from 2029 to 2088. Your balances are as of 2028, so money that came in 2027 may already be in them and count twice." and the kept what-if's refusal: "The inheritance or gift “Aunt Jo’s estate” can’t move to 2027 here. Your balances are as of 2028, so money that came in 2027 may already be in them and count twice. This what-if isn’t run." (both dropped "To plan on it in 2027, change its year on the Income page."). A small gift moved one year: "Its $1,000 stays the same in today’s dollars in 2027." A kept move to its own year: no line.
  - **Filed.** Tier 2 *The balances' year moves to today on any account edit…* (pre-existing: `balancesYearFor` compares the whole accounts array, so a deposit edit dates the balances as re-entered, a gloomy false flag; with the live-draft clock's refigure window beside it, unmeasured).
  - **Advisory, not built (no figure reads wrong).** `oneTimeKindRefusal`'s if-chain and the kind ternaries (`=== 'homeSale'`) would hand a new shut kind or item kind the permissive branch; `oneTimeShut`'s exhaustive switch is the tripwire today. A one-choice row keeps a held refused year's words with no Back, only after a save or an Income edit while the tray is open (Reset clears it). The housing sentence names a calendar year on a date-route plan. A closed main-home sale freezes an open one under R13's words (the safe side). Two items with one name give two boxes one accessible name. `oneTimeCommit` writes the open interval itself (the same answers today, swept). A kept move to the item's own year still draws its row as changed (Back clears it). Any Income-page edit to the list, a rename included, now re-runs a one-time what-if (the cautious side).

---

## Verification Contract

| When | Check |
|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, and the unit's test files (`pnpm vitest run <files>`) |
| A commit touching `src/engine` or `src/intake/intakeMap.ts` | None planned (KTD9). If one does, `pnpm engine:identity` against its parent, alone on a quiet tree, its first line in the commit message |
| U3, before its first edit | The version-10 build's own `scenarioCodec`, `backup` and `session` suites on U3's parent, their counts recorded |
| U3's later commit | `FLOOR` = 11, in its own commit |
| A copy slot added (U3, U4) | Its `SLOT_RENDER` sample in `copyGuard.test.ts` |
| A new tray row (U4) | The new `verify:fit` arm on Windows, alone, with `-g`, at 1440, 1088 and the phone |
| Any commit that adds tests or edits a cited file (U2, U7, U3, U4, U6) | The test count in README and the roadmap updated, `pnpm doc:reanchor`, then `pnpm verify:doc-stats`, before the push |
| After each push | CI's four jobs, read by the full sha |

---

## Definition of Done

- Each code unit (U2, U7, U3, U4) was opened with `/brief <its topic>`.
- U1's figures were recorded before U2's first edit, and U5's walk read the same figures.
- AE1 to AE9, AE11 and AE12 each hold in a named test.
- The version-10 build's own suites passed on U3's parent, before its first edit.
- U5's card is filed.
- The whole-file review ran with an adversary, and every finding was verified against the code.
- The register's tray entry is closed and every deferred item has its entry.
- Every new or changed string is quoted verbatim in U4's "As built" and in the close's "For Briggsy" line.
- No code from an abandoned approach is left in the diff.
