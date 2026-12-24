> Working map for Part 2 (read on `b651c5a57`, 2026-12-24, before the build). Line numbers are that commit's. **Delete this folder before the lane's ready.**

# Map: tests, seeds, copy rules, fit arms, the printed page (lane-oneperson-2)

Read in the frozen copy at `wt-stack-b30` (`b651c5a57`). The printed page was read at `origin/main` (`f41d96a9a`). Nothing was run
except one `playwright --list`. "RAW" = reads `DEV_SEEDS[key]` or the draft itself, not through a params builder.
Paths: `T/` = `src/ui/__tests__/`, `S/` = `src/ui/screens/`, `W/` = `src/ui/workbench/`.

## 0. The one design choice the tests force

**`planForOne` must run INSIDE the builders** (`buildSpineParams` intakeMap.ts:1318, `buildDateInput` :2045, `buildTableBase` :2003,
`workingYearLedgerForRun` :2321, `buildControlPreviewParams` :1916, `buildSolveRequest`, `missingRequiredFacts` :292) and in the predicates read
beside them (`isDateRoute` :241, `spineMedicarePriced` :1437, `pricedStateForRun` :1481, `survivorMedicalLeanForRun` :1660, `exposureForDraft`).
Not only at `src/ui/appModel.ts:16-17`, where the builders are injected.
- About 25 test loops, `scripts/engine-sweep/record.ts`, `scripts/measure-*.ts`, `e2e/caddie-walk.spec.ts` and `e2e/rc-screens.spec.ts` pass
  `DEV_SEEDS[key]` straight to those functions. Applied only at the store, a marked seed is a COUPLE in all of them, and all stay green.
- Make it idempotent, and return THE SAME REFERENCE for an unmarked draft. `draftToken` in stressRun.ts:67 / whatIfRun.ts:284 and
  React memos key on identity. Its output carries no mark, so a second call is a no-op.
- Unmarked params must not gain a key, not even `undefined`: the recorder's digest walks own keys in order and tells `undefined` from absent
  (record.ts, the digest's comment and `walk`). Spread conditionally.
- `src/intake/` is the right home: it may import `@store`/`@shared` types, and eslint has no import ban block for intake. `src/store` may not import intake
  (eslint.config.js, "src/store"), `src/shared` imports nothing.

## 1. devSeeds.ts

- A seed is a `ScenarioDraft` const plus one row in `DEV_SEEDS` (:2392-2502, `satisfies Record<string, ScenarioDraft>`). `DevSeedKey` = its keys (:2504).
  `resolveDevSeed` (:2510) is what `?seed=` reads. No other registration.
- Needs literal ids on every account and budget line (T/devSeeds.test.ts:3220), `seed: DEV_CRN_SEED`, `startCalendarYear: SEED_BUILD_YEAR` (2026, :88),
  and `health.oopMedicalAnnual` answered (`ANSWERED_NO_OOP`), or `buildSpineParams` returns null (landmines.md:340).
- `GATE_DAY` = the newest pricing-ledger ship day + 1 (pricingVersion.ts:502; now 2026-12-25). The plan's first year is 2026, so "passed in the
  plan's first year" is 2026, and 2025 is the ordinary case. `irmaaMagiSeed` is two years of JOINT income.
- `AGED_PLANTS` (:3323-3429): `{ base, doctor, viewDay? }`, reached by `?vault=`. Not needed unless you want a saved marked plan in a browser:
  `?vault=<seed key>` works for any plain seed (`runPlantDevVault`, ~:3431). Then `scenarioFromDraft` must be ready for the marked draft.
- **Pick the seed so RAW and planned routes agree: both people `workStatus: 'retired'`.** record.ts, ledgerAfterRunOut.test, workingPickLines.test and the
  walk decide "is anyone working" RAW. A late spouse still marked `working` on a retired plan sends the recorder down the date arm (`people.some(working)`).
  Cover "one still working / one retired" in unit tests by spreading a seed, not with a second registered seed.
- Name it plainly (`passed`), not "widowed" or "survivor". The late one at index 1: memoryModel.test.ts:2148 reads `answer.draft.people[0].name`.
- Suggested: `{ ...retiredOnTrack, <mark: person 1, 2025, not started, no start age> }`. Its raw twin `retired` is the unmarked control.

### What ONE new RETIRED marked seed costs

| Where | What it does | Cost |
|---|---|---|
| T/devSeeds.test.ts:520 | every seed: `missingRequiredFacts` empty, params accepted by `validateParams` | free; proves the builder |
| T/devSeeds.test.ts:3221 | ids unique, and survive save + open | free |
| T/draftFromScenario.test.ts:45,62 | every save-ready seed round-trips equal | free; proves the mark survives |
| T/scenarioFromDraft.test.ts:22 | saveable, at the current version | free |
| **T/survivorSpendingBasisSeedGate.test.tsx:280-284** | census: `spineSeeds` toHaveLength(**41**) and `ROWS` equals it; each row runs the engine and THROWS on no survivor reading (:276) | **RED**. A run of one has no survivor card: leave runs of one out by `buildSpineParams(d)!.people.length`, and keep 41 |
| **S/estate/__tests__/estateView.test.ts:236-285** | every seed RAW with TWO policies added; destructures two last ages; reads `rows.alive[1]`, `v.first`, `v.second` | **RED** for one person: skip, or give it a branch for one |
| **T/survivorMedicalWiring.test.ts:207-214** | EXACT list of seeds whose `survivorMedicalLeanForRun` is true; also `missingRequiredFacts` list = `['datehsas']` | red if the seed has M > 0 and the predicate reads RAW |
| T/solveDispatch.test.ts:203, workingPickLines:85, stalenessExposure:89,418,545,613 | predicates equal the producers, every seed | green only if predicate AND builder both plan for one |
| T/historyAndNotesInert.test.ts:30-84 | every seed: run / solve / tables JSON, $1 plant | free. If a mark field reaches no run ("saved since" flags do not count), see `withoutUnread` |
| T/futureDollars.test.ts:190 | every seed: Cash Flows notes with the switch on | free; your new year notes must move with it |
| src/engine/__tests__/ledgerAfterRunOut.test.ts:848,897; roughSequence.test.ts:115 | each seed's table lanes | free |
| T/watchedRateScreens.test.ts:46; S/retirement/__tests__/trayView.test.ts:832,1214; stressView.test.ts:147,1077; S/settings/…/settingsView.test.ts:231; S/setup/…/stepperView.test.ts:33 | words and rows per seed | free, but they compose from the RAW draft: a composer that indexes `people[1]` on a planned draft throws here first |
| src/store/__tests__/memoryModel.test.ts:2148 | a name / goal / heirs edit re-runs nothing | free |
| src/intake/__tests__: spendingStyle:46, taxableYield:212,249, intakeMap:1326,1972, workingYearQuote:286 | builders per seed | free, retired and unstyled |
| engine:identity (record.ts:322) | all seeds + plants | listed "1 new, not compared" (compare.mjs); message: `engine identity: predicts none`, plus the new key by name |
| **origin/main S/summary/__tests__/summaryPageView.test.ts, "on every dev household"** | no sentence on paper may point or tell | after the rebase: **red** for new sentences that point (section 6) |

- **A WORKING marked seed costs more:** `withConfirmedW(...)`; the typed key list T/devSeeds.test.ts:2537; `swept` toBe(37) twice (:2672, :2742);
  `W_KEYED` in T/stalenessExposure.test.ts:513-523; and intakeMap.test.ts:1326 asserts `override.length === d.people.length` RAW, red for a run of one.
  `atceiling`-size date finals cost 60 to 160 s each in the fit gate. Avoid it.
- **An AGED plant costs:** the typed key list at devSeeds.test.ts:2555, and, over a spine base, a row in `PLANTS` of the survivor census (:62-86).
- devSeeds.test.ts is about 20 minutes whole. Run it alone, or `-t "'passed'"` (landmines.md:463). It is in the vitest `late` project.
- Nothing gates the seed count in docs. The test count is retyped on Mondays only.

## 2. engine:identity

- `scripts/engine-sweep/run.mjs` copies the TREE's `record.ts` over the base's, so both sides run one recorder.
  **Never import `planForOne` in record.ts:** the base has no such file, and the run fails loudly. This is the second reason for section 0.
- Unmarked proof: `pnpm engine:identity --base=<sha>` must print `IDENTICAL n of n … (1 new, not compared: passed)`. The dollar: `--plant=retired`
  moves exactly one key. Part 1's last run read 104 keys. Alone on the machine, about 25 minutes. Quick look: `--keys=retired,date,budget`.
- It covers the engine's inputs and outputs only, not pages and not the saved file. Those need their own unmarked checks (sections 4, 5).

## 3. Copy rules (`T/copyGuard.test.ts`, `src/ui/copyGuard.ts`, eslint)

**Declaring.** Flat sentence: a key in `copy` (src/ui/copy.ts). With arguments: a function in `slots`. A new SLOT also needs a sample in `SLOT_RENDER`
(copyGuard.test.ts ~:760-3230): a compile error, and a red at :3255, without it. Join every branch in that one sample. Flat keys need nothing.
`entryCopy.ts` is only for modules the entry chunk loads (`scripts/entryChunkGuard.ts`): Profile, Shell and results are lazy, so use `copy.ts`.
eslint bans inline text in `.tsx` (JSXText, and literals in aria-label / placeholder / alt / title). It does not see text in `.ts` view files.

**Gates.**
| Gate | Reaches | Would bite here |
|---|---|---|
| false-certainty | every key and slot | "guarantee", "for sure", "is/are safe/locked", "always covered", "locks in", "count on this/your", "promise", "no matter what", "won't run out" |
| advice-verb | every key and slot | "you should / must / need to / have to / ought to"; "makes sense"; "better off"; "pays off"; a CLAUSE that starts with convert, withdraw, delay, **claim**, consider, sell, buy, **spend**, draw, fund, defer, roll, gift… (clauses split at . ? ! ; : , and dashes; a leading so/then/and/but/or is stripped) |
| survival-claim | every key and slot | "same odds", "safer", "as likely to last" |
| superlative + free digits | `isVerdictKey`: prefix outcome / answer / **date** / recommend / confidence / strategy, or any key holding verdict / readout / headline | a key named `date…` or `…Headline` may hold no digit. "B9" is exempt |
| catastrophe (widow, dies, died, death, deceased, penalty…) | slots and flat keys whose name holds `survivor`, plus five named keys | **your new keys are not swept unless named so** |
| require-hedge | prefix roth / sequencing / twoFutures / control / shadowRate / irmaaStep / acaCost / subsidyRegime / recDelta… | a one-person form of an `irmaaStep*` or `acaCost*` key needs "about" / "could" |
| one-future ban | `workbench*` | typical, average, expected, median |
| a slot with no digit in its template | named slot lists only | new slots are not in them |

Checked against the brief's words: "Skip", "Enter", "Add", "Choose", "Leave", "Set" may lead a clause (`FIELD_OP_ALLOWLIST`). "ask the broker and enter the
new figure", "add it as an inheritance or gift", "can be taken without the 10% tax", "You can undo this" pass by reading; not run.
**Recommended:** give new keys one prefix (`passed…`), and add ONE arm that sweeps those keys and slot samples with `CATASTROPHE_LEXICON` and
`/\bsurvivor\b(?! benefit)/i`, so the brief's word list ("Passed", never dead / deceased / widow / survivor) is enforced and not only read.
New forms for one of existing slots: add the one-person arguments to that slot's own sample.

## 4. What goes red when you add…

**A saved field on the draft** (precedent: heirs, commit `0ebf747a1`, its whole file list is the checklist):
- compile: `ScenarioDraft`'s Pick list in src/store/memoryModel.ts (~:260); `DRAFT_DISPOSITIONS` in src/ui/assumptionRegistry.ts; `DRAFT_FACTS` in W/factRegistry.ts:~80.
  A record with fields of its own is `{kind:'nested'}` and needs its own flat record plus a `FactStamp` arm (as `LOAN_FACTS` has).
- typed 48s to move to 49 (in the floor's own commit): T/scenarioFromDraft.test.ts:36-41; src/store/__tests__/session.test.ts (two `toBe(48)`-type
  lines); setupDraft.test.ts (a half-typed setup per version); src/shared/__tests__/scenarioCodec.test.ts (`laterFields` lists :866, :872, and more).
- `W/__tests__/factDrafts.ts` `FULL` must hold the field, so the walk sees it stamped.
- run keys: `draftIdentityKey` (memoryModel.ts:644) takes the WHOLE draft, so the mark re-runs the answer: right. The "cards saved since" flags also
  change figures, so they belong in the key. Never put the mark in `withoutUnread` (src/intake/heirs.ts:8).

**A drawer.** New `DrawerTarget` kind (S/profile/profileView.ts:93): compile stops at `DrawerFor` (drawerHost.tsx:67) and the card-id switch
(profileView.ts ~:1300-1340). Then W/__tests__/factRegistry.test.tsx: `ALL_DRAWERS` (:27) must EQUAL the kinds the pages offer
(`drawerTargets`, from cards, Add menus and Net Worth rows). **A card reached only by a line inside the person drawer is not offered by any page**, so a new
kind goes red there both ways. Two ways out:
 - (plainest) no new kind: the short card lives inside `PersonDrawer`. Stamp its fields `<Fact stamp="…">`, registry `shown('person')`. A closed section draws no
   stamp, so the marked state must draw them open, and a MARKED draft must join `[FULL, GOVERNED, BOTH_WORK, OWN_COVER]` (:92, :98);
 - or a new kind, and the page also offers it (the marked person's card opens it).
- S/profile/__tests__/profileView.test.ts:33 pins Family's card ids `['person-0','person-1','state','heirs']` (unmarked: keep).
- S/setup/stepperView.ts builds the Family step from the same view (:218 filters heirs): decide whether the quiet line shows in setup, and pin it.
- Drawer tests: `profileStore(draft)` (S/profile/__tests__/profileStore.ts) + `<DrawerFor target model open readOnly={false} …/>`; heirsDrawer.test.tsx is the shape.
  First import `'@ui/__tests__/pinSeedClock'` in any file that saves a balance or reads "this year".

**A src file.** Scans over all of `src/`:
- src/engine/constants/__tests__/constants.shape.test.ts:1147-1210: these digits typed ANYWHERE in src, tests and comments included, are red: 109000, 137000, 171000, 205000,
  218000, 274000, 342000, 410000, 750000, 15650, 202.9, 640600, 768700, 184500, 192300, 24480, 65160, 25560, 67920, 12750, 0.0399, 0.0307, 24500, 11250, 11750, 72000 and more.
  Underscores do not hide them. Part 1 lost a run to 109000 in a test. Hand-worked Medicare lines must be read from `irmaa.value.tiers`.
- src/intake/__tests__/ownRates.test.ts:215-245: only `intake/ownRates.ts` may import `productionMarket`; no caller may pass a bare 0 as a price frame.
- src/intake/__tests__/spendingStyle.test.ts:234: no `holdFigureReal ??` or `||` anywhere.
- T/inheritedRowTotals.test.ts:86 (no hand-summed row totals in src/ui); T/recommendationView.test.ts:480 (`selectionScoreA`); T/tokens.test.ts:68 (no hex in css);
  T/yieldEstimateFlag.test.tsx:257 (typed list of files that draw the yield lines).
- engine files only: importCycles.test.ts; acaProbeInertness.test.ts:183 (typed list of files that SAY `enhancedSubsidies`, comments included);
  validation/consumedConstants.test.ts; the import list in workingYearLedger.test.ts.
- source text of IntakeApp.tsx is matched by regex in T/stalenessExposure:633, draftFromScenario:668, recSaveNoAutoWrite:454, recommendationSaveGesture:923.
  `exposureForDraft(draft)` must be handed over UNMODIFIED there: plan for one inside it, not at the call.
- T/draftFromScenario.test.ts "REFUSES a non-two-person shape": keep it. The saved file keeps two people, so a one-person file is still refused.
- Doc citations with line numbers drift when copy.ts or devSeeds.ts grow: `pnpm doc:reanchor`, then `pnpm verify:doc-stats`.

**A ledger row field** (say, a mark on a survivor-benefit year): compile red in src/ui/futureDollars.ts's `ROW` until sorted 'dollars' or 'keep'.

**A page:** `ROUTE_ROWS`, `DOLLARS_ON` (futureDollars.ts:294), routes.test.ts, Shell.test.tsx's phone menu list. **Rebase trap:** main added `ScreenId 'summary'`; the stack added
`DOLLARS_ON: Record<ScreenId, …>`. Joined, typecheck wants `summary:` ('stays'; the printed page is today's dollars) and T/futureDollars.test.ts (last describe) must agree.

## 5. Mounting pages in tests

- **No unit test today renders every screen.** `ROUTE_ROWS` is walked only by routes.test.ts, futureDollars.test.ts (names) and the on-demand Caddie walk.
- `RoutedShell` (src/ui/shell/__tests__/routedShell.tsx) mounts the real `Shell` on any `initialRoute`. Planted answers: `finalAnswer()` with `distribution: {}`
  (Shell.test.tsx:47), recorded styled answers (T/styledAnswers.ts: `STYLED_RETIRED`, `STYLED_WORKING`, `UNSTYLED`), a hand date (`dated()`,
  historyAndNotesInert.test.ts). Lanes: `heldLanes()` (Shell.test.tsx:60, settled by one-path `simulate`), or never-resolving. Set `appModel.update(() => draft)` first and pass
  `model={appModel}` where a page reads the model.
- `shellRouting.test.tsx` mounts `IntakeApp` with `appModel.getSnapshot` wrapped and `recompute` spied: only a compute-error or provisional answer.
- A thin planted answer makes pages say "waiting" words, so it hides most sentences. The word test needs a REAL answer.
- jsdom has no Worker: `engineClient` (engineClient.ts:434) falls back to the engine on the test's own thread, and every un-injected `engineRunLane()` (Shell.tsx:446, 500, 679, 714,
  1144, 1357, and useStress) really runs. All retired: 2,000 futures a run (intakeMap.ts:1213). A date plan: 16,000 (dateSearch.ts:96), which has timed files out (landmines.md:440-462).
- With no `matchMedia` / `ResizeObserver` the kit reads the wide laptop layout, uncompact. Phone-only seats are in the DOM too (hidden by class).
- vitest swallows console.log; a file's own `{ timeout }` is needed past 20 s.

### Recommended: ONE test, `src/ui/shell/__tests__/passedWords.test.tsx`

1. `import '@ui/__tests__/pinSeedClock'` first, `// @vitest-environment jsdom`, `{ timeout: 240_000 }`.
2. A real answer through the real store: `appModel.update(() => DEV_SEEDS.passed); await appModel.recompute('final')`, then `snapshot = appModel.getSnapshot()`.
   This goes through the shipped builders, so it also proves the wiring. Assert `answer.kind === 'headline'` and that the run had one person.
3. `for (const row of ROUTE_ROWS)`: render `RoutedShell` at `routeOf(row)`; `waitFor` no loading words (`copy.workbenchTableLoading`, `copy.claimsWaiting`,
   `copy.stressWaiting`…) and no `aria-busy="true"`. A page added later joins by itself (the printed page has a row on main, module `summary`).
4. In each page open what is closed, reading after each press: every `[role="tab"]` (Cash Flows, Health Care's "Each of you" tab, Social Security, Tax Strategies, Balance
   Sheet, Blueprint and Settings keep tabs in page state, NOT in routes), every `button[aria-expanded="false"]` in `main` (the tray is one), the steady/rough select once.
5. Then every drawer: `drawerTargets(d)` from factRegistry.test.tsx (move it to a helper file) through `DrawerFor`. Profile keeps both people, but its words must still not say "both of you".
6. Collect per page: text nodes joined by a space AND `textContent` (a phrase may straddle elements), plus `aria-label`, `aria-description`, `title`, `alt`,
   `placeholder`; and `cashFlowsView(...).csv`. Leave out `[aria-hidden="true"].invisible` (reserve copies held for height: Analysis.tsx:75,90; Snapshot.tsx:116): they print a widest form nobody
   reads. If one trips, still look: its reserve is too tall for one.
7. Pattern, case-blind (labels start with a capital: "Both of you", "Each of you"): `/\b(both|one|each|either|neither) of you\b|\btwo of you\b|\byou both\b/i`. The brief names four;
   "either / neither of you" (25 lines) and "you both" (28) say the same thing. Report `page › tab: sentence`, all at once, never the first.
8. **Non-vacuity:** the unmarked twin (`retired`) must trip it on many pages (assert a floor), and every page's text must be longer than its heading.
9. Second arm, cheap: the same crawl on a WORKING couple with one marked, spread from `DEV_SEEDS.dip`, by `recompute('provisional')` (2,000 futures × 11 years) and
   `{ ...answer, tier: 'final' }`. The date pages have their own words. Third: person 0 passed, for the name and "you" order.
- **What it can't see** (say so in the file): Highcharts' own SVG words in jsdom (unsure whether they draw; sweep the option builders or read them in the browser arm),
  the re-entry gate, stale lines and kept what-ifs unless planted, words on states this household is not in. For those, a static list helps: 214 lines of copy.ts match a wider pattern; most by key
  prefix: probability* 30, health* 21, irmaaStep* 11, assumption* 10, settings* 10, cashFlows* 10, profile* 9, tray* 8, life* 7, rd* 5, workingCost* 4, verdict* 4, laterStop* 4, care* 4, setup* 4.
- Unconditional today, so they WILL trip: `profileFamilyIntro` "The two of you, …" (copy.ts:5326), `profileExpensesIntro` (:5694), `profileSavingsNoneWorking` "Neither of you works" (:5361),
  `profileRowSurvivor` (:5713), `careIntro` "for each of you" (:5811), `lifeCardBefore65*` (:5944), `assumptionSurvivorRatioLabel` (:1974), `assumptionLongevityValue` (:2023),
  `assumptionSurvivorSsName` (:2027), `assumptionOutliveValue` (:2031), `settingsOneTimeHeirLine` (:3307), Blueprint's `blueprintBothOfYou`, HealthCare's tab, SocialSecurity's chart note.
- **Unmarked pages stay main's to the byte:** the same crawler over `retired`, `date` and `budget`, its text hashed on the base commit and on the tree, compared once by hand and put in the report.
  Not a kept test: it would pin every later word change.

## 6. The printed page (origin/main `S/summary/`: summaryPageView.ts, paperWords.ts, SummaryPage.tsx)

- It writes no wording of its own: each part is its own page's composer, then `paperWords` drops or plains sentences that point at a screen.
- **Two drafts.** `answer.draft` (the run's plan): names, ring, years, `planRuleName`. `snapshot.draft` (the plan as it stands): all of "What you entered", balances, Settings rows, notes.
  For a marked plan decide per part. If `answer.draft` stays the couple's draft, `names` prints "Alex and Sam" (`plan.people…join(' and ')`): it must print the one left.
- `summaryGate` calls `answerOwed(snapshot.draft)`, i.e. `missingRequiredFacts` RAW: a fact only Sam owes would block the print, unless that function plans for one. The figures "owed again"
  (marketplace price, cover through Sam's job) then block it, with their doors: right.
- **What it prints, in order** (`enteredGroups`): Family `familyView(draft)` = `person-0`, `person-1`, `state`, `heirs` (every card, automatically); Income (a Salary for each worker, a Social Security card for each,
  other income, tax deductions, retired income); Expenses (`profileRowSurvivor` row, "Spending if one of you is on your own"); Net Worth (by kind, accounts, loans, home); Savings; Goals
  (retirement × 2, health, medicare extras × 2, long-term care × 2, life insurance × 2, mix, purchases). `profileView.ts:277` `BOTH = [0, 1]` drives all of them.
- Then the strategy (withdrawal order, Roth, inherited pace), the year table (`cashFlowsView` totals; its ages column and `cashFlowsAgesKey` already have a form for one, `meta.people.length > 1`),
  and "Choices and assumptions": `settingsRows(...)` with every survivor row, incl. `medicare-extras` over `[0, 1]` (settingsView.ts:434).
- **Two-person words printed today:** all from Settings' rows and the cards above (`assumptionSurvivor*`, `assumptionLongevityValue`, `assumptionOutliveValue`, `careIntro`-type notes, `lifeCard*`, the survivor-spending row).
  The page's own fourteen-odd `paper*` keys hold none. Page intros (`profileFamilyIntro`…) are NOT printed (only cards and `view.lines`).
- **Form for one:** (1) names = the one left; (2) Family prints the left one's card, one card or row for Sam ("Passed in 2025", Social Security started or not, the start age), state, heirs; (3) Income
  keeps Sam's benefit as the record the survivor benefit rests on, and drops Sam's salary card or says it stopped; (4) no "once one of you is on your own" rows in the assumptions; (5) life insurance: Sam's
  policy "never pays in the run"; (6) the one-line tax note where Sam passed in the plan's first year. Fix the composers and (2) to (5) print by themselves; only (1) is in this folder.
- **Its sentence tests bite new words** (summaryPageView.test.ts, "no sentence on paper points at a screen", over every dev seed): red for " → ", "this/the card|row|drawer|box|button|tab", "press", "open it", and
  for a sentence STARTING Enter / Add / Choose / Change / Open / See / Answer / Confirm / Update / Delete / Go to. The brief's "If it is still to come, add it as an inheritance or gift" passes the start rule
  only because "add" is mid-sentence; "so ask the broker and enter the new figure" likewise. "You can undo this" is a screen act: add it to `POINTS` or `PLAIN` in paperWords.ts.
- Its tests build an answer from `STYLED_RETIRED` / `UNSTYLED` and real one-path rows (`yearsOf`). For a marked seed, `{ ...PLAIN, draft }` + `yearsOf` works if the table builder plans for one.
- Shell on main also prints it only from the plan's steady rows (`summaryYears = planRows(...)`), so the crawl in section 5 covers it once the lane lands.

## 7. Fit arms and pictures (`playwright.fit.config.ts`, `e2e/rc-screens.spec.ts`, `e2e/reviewSurface.ts`)

- One arm: `pnpm exec playwright test --config playwright.fit.config.ts -g "<regex>"`. The title is `describe › test`, matched as a REGEX: escape `?`, `(`, `)`, `.`. Add `--list` first (4 s, no
  browser). Checked: `-g "Estate → Flowchart" --list` prints 2 arms. `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` is set here and holds chromium-1243; the revision match was not checked.
- It starts its own dev server on port 4190 (`reuseExistingServer: false`): a second run at once is refused. Never edit the tree while it runs (landmines.md, "The fit gate and e2e").
- Nothing lists arms by name. New arms go in `rc-screens.spec.ts` (`testMatch` takes that and chart-text.spec.ts only); scripts/__tests__/playwright-harness-partition.test.ts reds a new spec file no config claims, or one
  that takes `test` from `@playwright/test` and not from `./reviewSurface` (which pins the clock to GATE_DAY).
- Sizes: `REAL` 1440×731 @ `REAL_DPR` 2 (his window), `PHONE` 390×844 @ `PHONE_DPR` 3 (`PHONE_LS` 844×390), `TIER` 1280×800 @1, `FLOOR` 1088×800, `LENOVO_FULL` 1440×900 @2, `SHOWCASE` 1871×917 @1.
  `RC12_SIZES` (rc-screens.spec.ts:6105) = both the lane needs; loop over it.
- Drive: `gotoSeedFinal(page, 'passed')` (waits `SETTLED_RESULT`), then `page.evaluate(h => { location.hash = h }, '#/profile/family')`, or `toProfile(page, PROFILE.family, size.phone)` (:6342).
  Drawer fit: open the card, then `assertDrawerFits(page, who, size.phone)` (:6365); `noSidewaysScroll`. Budget: `test.setTimeout(FINAL_TIER_MS + 60_000)`.
- Arms to add (few): (a) Family: the person drawer with the card open, then the marked state, at both sizes; (b) one arm over the changed pages of `?seed=passed` at both sizes: no sideways scroll, and the
  section 5 pattern on `main.result` and on Highcharts' `text` nodes, which jsdom may not draw. It also covers the marking gesture: mark on `retired`, undo, the lead's words come back.
- **Arms at risk from a new line in the person drawer or on Family:** "RC13a · the Profile pages …" (`PROFILE_SEEDS` budget, date, retired, tablewidest, :6341) opens Family's FIRST card's drawer at both sizes and asserts the
  first frame. "RC13a · a Profile drawer's Save and Back". `-g "RC13a"`.
- A new line under a lead can break first frames: 8 of 21 retired seeds have under 24 px spare on Probability (landmines.md:785). Put the marked plan's one-liners at the foot of a page.
- `e2e/csp.spec.ts` walks the real drawers against `dist/` (`pnpm build` first, landmines.md); it reads words through `copy`, so only a moved control breaks it. e2e is outside `pnpm typecheck`.
- A picture is `page.screenshot()` in a throwaway spec, or the Caddie walk (`playwright.caddie.config.ts`, port 4195), which takes any seed key. Chart words are checked by `e2e/hcTextAudit.ts`.

## 8. Unsure

- Whether Highcharts draws text in jsdom for every page (no existing test proves it).
- The time of the whole crawl: about 32 pages, each a fresh Shell with one-path runs, plus Stress Test's 2,000-future bars. Estimated, not timed.
- Whether every page mounts in jsdom with a full real answer: today's tests mount Cash Flows, Snapshot, Analysis's five tabs, Health Care, Social Security, Stress Test, Tax Strategies, Tax Estimate, Net Worth and Blueprint, mostly thin.
- `P0 passed` order traps in charts keyed on `people[1]` (S/dashboard/snapshotView.ts:463 returns "none" words when `people[1]` is undefined: the fan would VANISH for one person, and no word test would see it).
