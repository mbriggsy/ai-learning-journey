---
title: The tests a change reaches are the ones a search finds, not the ones you remember — a hand-picked "reached files" run went green twice while CI went red
date: 2026-11-23
phase: The RightCapital mandate, gap 1 (the workbench's year-by-year table, U7)
modules: [src/ui/workbench/, src/ui/devSeeds.ts, src/ui/__tests__/, scripts/__tests__/breakpoint-mirrors.test.ts]
tags: [test-cadence, reached-tests, partial-run, ci-red, grep-the-tests, sweep-tests, hand-pinned-list, guard-tests, breakpoint-mirrors, dev-seeds, source-bind, readFileSync, moved-code, regex-pin, slot-change, e2e-outside-tsconfig, coordinate-tap-arm, parallel-lanes, grep-by-field, import-search, path-reading-test, moved-surface, deleted-surface, e2e-selectors, live-copy-key, derive-from-registry, navModules, route-table, phone-menu, rc-screens, stale-expected-list, vacuous-guard, touched-files, changed-export, return-value-change, vitest-related, import-graph, startTotal, inheritedRowTotals, transitive-consumer, by-name-pin, component-host, tab-label, copy-key, grep-src, screen-read, YieldEstimateLines, U8, changed-files, hand-built-answer, partial-shape, whole-tree-scan, constants-gate, distinctive-value, new-literal, new-file, 415c, tree-as-text, csv-shape, e2e-reader, outside-typecheck, real-run-timeout, hang-guard, own-budget, import-cycle, tree-wide-pin, importCycles, KTD13, builder-brief, landmine-reach, brief-template, builder-check-list, census-test, acaProbeInertness, directory-walker, reads-source-as-text, accountKindHomes, package-json, ci-gate-completeness, home-promote, phone-twin, sentence-choice, close-call, ci-job-name, handoff, field-value-rule, who-reads-the-field, frozen-fixture, saved-plan-fixture, missing-fact, blank-medical, oopMedicalAnnual, promote-waits]
---

## Problem

The project's cadence is "before a push: typecheck, lint, and the unit test files the change reaches" — never the whole
suite (CLAUDE.md, *Test cadence*). U7 slice 2 (b9-10) ran its own five test files plus IntakeApp and Result, 169 green,
and CI's unit job then failed three tests in two files nobody had named: U6's room test
(`src/ui/__tests__/workbenchRoom.test.tsx`, nearly the same name as the slice's own `WorkbenchRoom.test.tsx`; the
table's error state had drawn a second "Back to your answer") and the breakpoint guard
(`scripts/__tests__/breakpoint-mirrors.test.ts`: the stylesheet had added three new width seams where the project
allows one). The next session (b9-1) added one dev seed, ran the seed file and found its three hand-typed counts red,
then searched for every test that sweeps the seed registry: fourteen more files, one of which
(`stalenessExposure.test.ts`) pins the buildable date seeds by hand and went red on the new key.

## Root Cause

"The files the change reaches" was answered from memory, and memory lists the files that test the CHANGED module.
The tests that actually read a change are wider: tests that sweep a registry (`Object.keys(DEV_SEEDS)` and its kin),
tests that pin a hand-typed list or count of what a registry holds, guards that scan every file of a type (a
stylesheet's width seams, tokens, the two-pane floor), and a second test of the same component written by an earlier
unit under a near-identical name. None of them imports the changed file by a name you would think of.

## Fix

Before a push, find the reached tests by search, not by recall:
- grep the tests for each changed module's name AND for the registry or symbol it adds to (b9-1: grep
  `Object.keys(DEV_SEEDS)|Object.entries(DEV_SEEDS)|keyof typeof DEV_SEEDS` found the fourteen sweeps);
- add every guard that scans the touched file type (a `.css` change: `breakpoint-mirrors`, the token and two-pane
  guards; a copy change: `copyGuard`);
- run them in one background batch and read the log's own exit line (an `echo` after the command reports 0
  whatever the run returned).

## Key Insight

A partial run is only as good as the list it runs, and a list written from memory names the tests that test the
change, never the tests that READ it. The ones that read it (registry sweeps, hand-pinned counts, file-type guards,
an older twin test) are found by searching for what the change adds, not for what it is called.

## Also Applies To

- A new copy key: copyGuard's sample tables and any test that enumerates `copy` or `slots`.
- A new engine field on a shared row type: every fixture builder that constructs that type literally.
- A new route or phase: every test that enumerates phases or history states.
- The doc gates: a test count or a moved line is read by `verify:doc-stats`, which no unit file names.

## Extended (2026-11-23): a source-bind test reads a file by NAME, so a moved call reds it, and a moved derivation can leave it green on the wrong file

Some tests pin code by reading a source file and matching a regex (`readFileSync` of the caller). U13's first pass ran
only the touched suites and missed `src/ui/__tests__/stalenessExposure.test.ts` failing: it pins IntakeApp's
`deriveStaleness(...)` call shape by regex (insight 108: green-when-filtered is not green). U8 (b9-2) hit the other
direction: the Roth lever's live Medicare derivation moved from `Result.tsx` into `src/ui/editorSheets.tsx`, and
`resultControlDoors.test.tsx`'s pin still read `Result.tsx`, which kept other `spineMedicarePriced(` lines, so reverting
the moved line to the old age predicate stayed green (U8's review, lens A). Before changing a call's shape or moving
code, grep the tests for `readFileSync` of the file it lives in and for the function's name inside a regex; when code
moves, move its pin with it and keep the pin's negative arm over both files.

## Extended (2026-11-23): a changed slot reds e2e arms no unit run reaches, and a lane sees only its own files

Three more ways the reached tests were wider than the list that was run.

- **A slot that changes what it says fails the arms that read it.** R1 (`3000a04c`) let the typed-below line take the
  Result's standing slot. The coordinate-tap fit arm (`?seed=date`, $72,000 typed under $84,000) still expected the
  line it displaced. Eight unlock arms ran green locally, and CI's full `verify:fit` failed that arm at both sizes
  (`9e9fec73` fixed it). Commit 2 of walk 7's round did it again: it changed the seat's figure and moved lines on
  typed-below drafts, the unit suite passed, and the same arm failed on both viewports in CI. The e2e specs sit outside
  the tsconfig, so neither typecheck nor a unit run sees them. Grep `e2e/` for every slot a change touches, whether
  removed, retyped or with new output, and run each arm whose draft reaches the new condition. (`docs/landmines.md`,
  the fit gate's slot bullet, carries the practice.)
- **Parallel lanes that each run their own files miss a test that reads the shape they changed.** In the walk-8 form
  spec's U2 (b9-3, `81f42077`, the typed-below line's year-paired ranges), three lanes went green on their own files. Only the full suite caught
  `src/engine/__tests__/typedBelowTaxRider.test.ts`, which asserted the near-line household's single 2029–2032 span,
  a span the new pairing split now cuts in two. Brief each lane with every consumer of the shape it changes, found by
  grepping the field (`.spans`), not the file name. Run the whole suite once before calling a composer change green.

## Extended (2026-11-24, Act 6's RC3 and RC4a): an import search misses the tests that read a file by path, and a moved surface is still driven by specs nobody opened

Two more misses, each by a builder whose own list was found by search, just not a wide enough one.

- **A source-bind test reads its file by PATH, so an import search never finds it** (b9-4, RC3, `2266e758`). The
  builder ran the 31 test files that import what it changed and missed `recSaveNoAutoWrite.test.tsx`, which reads
  `IntakeApp.tsx` with `readFileSync` and counted exactly one caller of the save gesture; Snapshot's Keep was a second.
  The orchestrator's run caught it. RC3 had 23 such path-reading tests. Find the reached tests by import AND by a
  `readFileSync` or path mention of each changed file's name.
- **A moved surface is still driven by e2e specs nobody opened** (b9-5, RC4a, `7f56682e`). RC4a deleted the old answer
  page, but `e2e/intake-fold.spec.ts` still pressed its `copy.assumptionDoorCta` door and `e2e/chart-text-rv.spec.ts`
  still waited for its invite. Both went red on CI (run 45441772275) while every run the builder and the orchestrator
  chose was green. Typecheck never sees `e2e/`, and the copy key still existed, so even the retired-key grep of
  [[086]] had nothing to find. When a surface moves or goes, grep `e2e/` for each of its copy keys and selectors, not
  only for keys being deleted.

## Extended (2026-11-25, Act 6's RC11 and RC12): when an e2e arm's claim is "matches the registry", derive the expected list from the registry, so there is no hand copy to find

Every fix above widens the search. This case is a hand-typed list that two builders missed while editing the file it
sat in, and the fix removes the list instead of searching harder for it.

- **What went red.** RC2's phone-menu arm in `e2e/rc-screens.spec.ts` asserted "the menu holds every page, in the
  nav's order" against seven hand-typed copy keys (`copy.shellPageSnapshot` through `copy.workbenchPageFacts`). RC11
  (`912caf66`) added Stress Test to the route table and RC12 (`c2ff8488`) added Asset Allocation and Tax Allocation.
  Each updated the route table's unit lists in `src/ui/shell/__tests__/routes.test.ts`, and each changed hundreds of
  lines of that same spec file for its own arms, but neither touched the menu list. CI run 45619245873, on RC11's
  commit, failed only `verify-fit` (the unit and RV chart-text jobs passed). The orchestrator's sweep missed it too, and
  RC12 landed before the fix, so the list was three pages short. Typecheck never sees `e2e/`.
- **The fix** (`897d4ac2`, b9-11). The phone menu is drawn from `navModules()` (`Shell.tsx` passes it through
  `TopBar` to `PhoneMenu`), so the arm now reads its expected labels from the same table:
  `navModules().flatMap((m) => m.pages.map((p) => p.label))`. The order stays pinned once, module by module, in
  `routes.test.ts`. A setup guard (more than 5 pages) stops the arm passing on an empty table. RC13 to RC20 each add a
  route, and none of them can red this arm with a stale list.
- **The lesson.** A hand copy of a registry inside a test is a second registry, and every new entry has to update it
  too. In `e2e/`, nothing flags a missed update before CI. When the claim is "the screen matches the registry", derive
  the expected list from the registry and pin the registry's contents in one place, its own unit test. Keep a hand list
  only where the content itself is the claim (these pages, by these names): a derived list there would agree with
  whatever the registry says, wrong or not. Give a derived list a non-empty guard, so it cannot pass on nothing.

## Extended (2026-11-26, Act 6's RC19): deleting reds a sweep too, and a push of several commits runs CI only on the tip

- **A deletion is a change the sweeps read.** RC19 deleted `Disclaimer.tsx` and, with it, `app.css`'s 68rem rules for
  the old footer. `scripts/__tests__/breakpoint-mirrors.test.ts` sweeps every stylesheet and REQUIRES a mirror of the
  seam in each file it names; `app.css` was named and now had none, so it went red. The builder had run the test files
  that import what changed, and a deleted rule imports nothing. Fix `c4ef15d7`: `app.css` left the required list, and
  theme.css's compact variant took its place.
- **The red landed under the wrong commit.** RC19 and its review fix were pushed together, and a push runs the
  workflow once, on the head commit. The red showed up under the fix's run, two commits after the commit that caused
  it, so it read at first as the fix's fault.

**What it adds.** A unit that deletes files, CSS rules or copy keys runs the sweeping guards (breakpoint-mirrors,
tokens, `copyGuard`, the harness partition) or the full suite, because an import search finds nothing that reads a
deletion. And when several commits go up in one push, a red belongs to the whole range, not to the tip: bisect it
locally, or push a unit and its fix separately when the unit's own run matters.

## Extended (2026-11-27, gap 3's review round 3): "every touched unit file green" is the narrowest list there is; the tests that read a changed function are found from its name

- **What went red.** Gap 3's review rounds 2 and 3 (`7927693f`, b9-11, 59 files) changed what `startTotal`
  (`src/ui/screens/retirement/analysisRuns.ts`) returns: it now leaves out an inherited IRA's balance that leaves the
  run at the year's top (an account left to someone else, the year after its heir's death), so that year's withdrawal
  rate no longer reads low. The close's gate line said "every touched unit file green locally".
  `src/ui/__tests__/inheritedRowTotals.test.ts`, which the commit never touched, calls `startTotal` directly and again
  through Snapshot's `steadyStats` (`src/ui/screens/dashboard/snapshotView.ts` imports it too). Its fixture carried
  exactly that ledger and still expected the old opening total (530,000, not 500,000) and the old rate. CI's unit job
  failed 2 of 6266 (run 46047529193). The code was the right side; `8bd108b1` (b9-12) moved the two expectations to it
  and pinned that the engine's own `ledgerRowStartTotal` still keeps the balance for the reconciliation.
- **Why the list missed it.** The test files a commit edits are the ones its author already thought of. A change to
  what an exported function returns reaches every test that calls it, directly or through another module that does,
  and none of those needs an edit to go red.
- **The search that finds them.** Before the push, grep each changed export's name across `src/`, not only the
  `__tests__` folders, so a consumer like `snapshotView.ts` shows up, and run the tests of every hit. Or hand the
  changed sources to `pnpm vitest related <files>`, which walks the import graph out from them (static imports only,
  per Vitest's docs): round 2 of gap 4's line half (`3598bae0f`, b9-18) ran it on its eight changed sources, 114 test
  files. It cannot see a test that reads a file by path (the RC3 case above) or an `e2e/` spec (Vitest excludes
  `e2e/**`), so those two searches stay.

**What it adds.** The files a commit touched are not the reached set, even for a plain change to one function's
result. The reached set starts from each changed export's name and runs through every module that calls it.

## Extended (2026-12-07, gap 6's U8): a pin that reads the source or the screen by name is never reached by an import walk

U8 (`c4c11ed`, b9-cloud-17) added a `<YieldEstimateLines>` host on Calibration and a second working-route tab
(Strategies and Calibration). Its pre-push run took the test files its change reached through imports, and both pins
it broke find their target by name: `yieldEstimateFlag.test.tsx` greps `src/` for the files that draw
`<YieldEstimateLines>`, and rc-screens' RC8 arm reads `dip`'s working-route tabs off the screen. Both went red only on
CI (run 47726914272, the unit and fit-1 jobs; fixed in `5a9d0fa`, b9-cloud-18). What it adds: when a change ADDS a
name (a component host, a tab label, a copy key), grep the tests and `e2e/` for that name before the push. An import
walk cannot reach a test that finds its target by name.

## Extended (2026-12-08, b9-37's CI red): the search runs on the files the change touched, and a hand-built test answer's partial shape is one production must survive

`84a58d4` changed `Shell.tsx` while building a line on Comparisons. The pre-push run covered the views and their tests,
the components the work named, but not `Shell.test.tsx`, whose hand-built date answers carry a band with no fan, so
`band?.fan.byYear` threw in CI (run 48048859991; fixed in `ab5aa34`: a band with no fan reads as absent). b9-38 ran the
same search before its push (every test file under the screens, Calibration, the Shell and App the changed files reach)
and it caught nothing only because it was run. **What it adds:** choose the reached tests by grepping for every file
that imports a changed file, never by the feature's name; and when a test builds an answer by hand, read its missing
parts as a shape the production code meets too, not as a fixture to patch.

## Extended (2026-12-11, gap 9's U1, b9-76): a commit that adds a file or a literal reaches every test that reads the source tree as text

U1's hand fixtures (`42a47ad26`) typed `72_000`, the dollars left after one 10% cut of $80,000. The constants gate
(`src/engine/constants/__tests__/constants.shape.test.ts`, "no distinctive value appears in any src file outside the
constants module") holds that figure as the 2026 section 415(c) ceiling and reads every file under `src`, tests
included. The pre-commit run was the test files the change reaches, and a new file's own literals are reached by no
import, so CI's unit job went red an hour later. The fix (`7de7d0a1b`) kept the gate whole: the figure is written as
`80_000 - 8_000`, the arithmetic it is.

What it adds: the tests a change reaches include every test that reads the tree as text: the constants gate,
`copyGuard`, the import-cycle and partition tests. When a commit adds a file or a new number, run those as well as the
files its imports reach.

## Extended (2026-12-15, b9-101, CI reds on `0aa5329a7` and `6a59bf48f`): a change to what a file holds reds the browser arm that reads the file, and a real-run test needs its own time budget

Part D closed the Cash Flows download with the page's own caveat lines, re-pinned the unit test, and left
`e2e/rc-screens.spec.ts`'s "the CSV holds exactly the shown cells" arm comparing the whole file with the table. `e2e/`
is outside `tsconfig.json`'s include and the unit suite, so nothing local saw it, and CI's fit job went red one push
later (`6a59bf48f` fixed the arm). The next push went red on a 16,000-future unit test with no timeout of its own: 21 s
against the suite's 20 s hang guard (`565107643` gave it 120 s, as its real-run neighbours carry).

What it adds: when a change alters the shape of a thing (a file, a payload, a row), grep `e2e/` for every reader of it
as well as `src/`. And a test that does a real run names its own time budget, since the shared guard is sized for
ordinary tests.

## Extended (2026-12-15, gap 9's U10 fix round, `73f5bce12` then `68325b34b`): a tree-wide pin is reached by no "tests the change reaches" list

The engine builder made `spendingRule.ts` import `median` from `confidence.ts`, which already imports
`spendingRule.ts`. It saw the cycle and judged it harmless (ES modules resolve it, and `pnpm build` bundles it with no
warning). `src/engine/__tests__/importCycles.test.ts` (build 2's KTD13) scans the whole folder and pins it to no
cycle, so no file-level pick names it, and CI's suite went red on its three tests (run 49215632425). `68325b34b` moved
`median` to a leaf, `src/engine/median.ts`.

What it adds: a builder's brief for `src/engine` names the tree-wide pins by file: the import cycles test, the
constants shape test, the purity lint.

## Extended (2026-12-15, b9-94 to b9-106, `514ea6cdc` and `6b5c826e7`): a landmine in a doc does not reach a builder, and a brief written without its line drops it again

The constants gate's trap (a fixture that types one of its figures; a bare `72_000` is the 2026 §415(c) ceiling) has
been in `docs/landmines.md` since b9-76. It red CI's unit job through `e987eba1f`'s fold fixtures (fixed in
`514ea6cdc`), was caught on the laptop in pass 3b, and red the unit job again after part 2P typed a bare `72_000`
twice: on `378f44483` itself (run 49466641324), on `2c33fa647` (run 49467356814) and on `d662931be` (run
49470464522), each green but for that one test, until `6b5c826e7`. The landmine says to name the gate in every
builder's check list; that round's builder brief did not carry the line until after the red, and the lead's own
pre-commit list ran "the unit files the change reaches", which never includes a gate that reads every file. The brief
(`b9-105-u11\BUILD.md`, outside the repo) now names `src/engine/constants/__tests__/constants.shape.test.ts`.

What it adds: a landmine reaches a builder only through the brief it reads. Put the tree-wide gates in the brief
template every round copies, not in each brief from memory.

## Extended (2026-12-16, the year after a run-out's U10, `b53c2b35a` then `f6b21206d`): a census test pins every read of a table, so a new read reds it from a file the brief never names

U10's builder ran the 14 test files its brief listed, all green. `acaProbeInertness.test.ts` reads `taxOverlay.ts` as text
and pins every place it reads the ACA table's contents, and the new tail's read was a third site where the census held
two. CI's unit job went red (run 49526580645). U4's brief then asked for every test that reads a changed source file as
text (search for `readFileSync` beside the file's name), and its builder found six such files: one that reads `model.ts`
by name and five that walk the source folders.

What it adds: a list in a brief names the tests of the change. Put the search itself in the brief, so the builder finds
the readers for the files it really touched. A census red on a new read is a question to answer (is this read behind the
same gate?) before the count is raised.

## Extended (2026-12-19, b9-139 to b9-147): four more reds on main, each from a test the search was not aimed at

- **A test that reads the source as text** (`1aa682685`, fixed in `c03cd77a8`). The cost-basis build moved a
  `kind === 'brokerage'` check from `AccountDrawer.tsx` into `accountFields.ts`.
  `src/shared/__tests__/accountKindHomes.test.ts` lists every such check by file, so it went red. An import search cannot
  find a test that imports nothing from the file.
- **A test that reads `package.json`** (`28c936034`, fixed in `ee4cc2de9`). The new `home:promote` script had no line in
  `scripts/__tests__/ci-gate-completeness.test.ts`, which wants every script run in CI or excused by name. A new script is
  a code change with a test: run `scripts/__tests__/` after touching `package.json`.
- **The same claim at the other size** (`db896f83f`, fixed in `03f76dba1`). Opening Tax Strategies to a couple still
  working updated the laptop arm that pinned it shut. The phone's arm still expected two tabs. Grep `e2e/` for the old
  shape's own words, and expect a twin per size.
- **A sentence that changed, not a figure** (`1f4a08130`, fixed in `0cc2910e7`). The corrected price rate left
  `tablewidest`'s recommended plan alone and changed its nearest rival. So the card printed the long form of its
  close-call line, three lines for two, and ended 8 px past the first screen. The browser arms run before the push were
  picked by the figures they type, and this one types none. When an engine figure moves, also run the arms whose page
  CHOOSES a sentence from it.

What it adds: run the tests that scan the tree on every change, with no search at all. They are few and quick, and no
search by name finds them.

**And point at a CI red by its arm.** The handoff on these builds said six red browser arms were in `verify-fit-2`. In
run 50520965006 they were in `verify-fit-3`; `fit-2`'s one red was another arm. On the next run `fit-2` came back green
first, which nearly closed all six. Write the spec and line (`rc-screens.spec.ts:7324`), or the job's id, never the
job's name from memory.

## Extended (2027-01-02): a rule about a saved field reaches every test whose plan holds that field, and most of them never name it

`78e4a0a0b` made a blank medical figure a fact the plan still owes. The test files were picked by searching for the field's
name, and they were green. CI went red on 6 tests in four files (run 50998864919, on `44ec74b21`; fixed in `7c591ab74`).
Three of the four never name the field. `session.test.ts` and `scenarioFromDraft.test.ts` load saved plans kept as files,
which hold it blank. `stressRun.test.ts` runs a dev seed, whose blank the same build had changed to an answer of $0. The
fourth, `devSeeds.test.ts`, took 14 minutes of that run and is left to CI.

What it adds: for a rule about a field's value, search by who reads it. List the seeds and the saved-plan fixtures that hold
the value the rule now treats differently, and run the tests that load those. A file left to CI is a result still owed, so
wait for that job before the build goes to the app's own address.
