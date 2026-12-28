# Lane `stress-style`: your spending style in the stress tests

> **Where the rules file is out of date (it was written 2026-12-23):** the tower is now session `b9-sitdown-33`. Main is at saved shape 49,
> pricing ledger 37, solver 42. Two promotes at most are planned before New Year, the last on the evening of Wednesday 2026-12-30 (Eastern).
> `docs/app-words.md` and `git show origin/tower/rules:projects/the-back-nine/docs/tower/words-names.md` still hold for every sentence.
> Commit and push every 20 minutes. Keep commands quick: split a long run into parts that do not depend on each other and run them side by
> side, as far as the machine's 4 cores and 15 GB allow; never skip a check to save time.
>
> **Lane orders.** Branch `wt-stress-style`, cut from `origin/main`. Started by the tower on 2026-12-28, under the owner's go to keep building
> while he is away (`docs/plans/finish-plan.md` still lists it as "no pick": your last docs commit moves it). The forks in section 7 are decided
> as picked; build on them.
> - Before unit 1, the three blind plan readers on this brief plus your own plan for units 1 and 2 (`playbook/plan-readers.workflow.js`).
> - Push `ready/stress-style-1` when units 1 and 2 are done together (never unit 2 without unit 1), then `-2`, `-3`, `-4` for units 3, 4, 5.
> - Before each `ready/`, run the whole unit suite once on your branch, in shards side by side, and the browser arms that read a page you changed.
> - No saved shape, ledger row or solver version moves. If you find one must, stop that unit and say so in the report.
> - `ready/stress-style-1` is wanted by Wednesday 2026-12-30, noon Eastern, so that it can go live that evening. If it cannot be right by then,
>   it lands after January 2: never cut a check to make the time.
> - The report gives, for the five styled seeds, each stress bar's count before and after, as a table.


Project: `projects/the-back-nine`. Lines are at HEAD `49c99b1f3` and were read in the code, not run. "Style" is Guardrails or Floor and Ceiling (`spendingRule` in the code). "As entered" is the same plan without it. Read `CLAUDE.md`, `docs/app-words.md`, `docs/architecture.md` §7.8, and the register entry at `docs/backlog.md:107`.

## 1. What the couple gets

- **Retirement → Stress Test.** Every bar, "Your plan" included, counts futures with their style on. Under the chart, each bar also gives the count without the style and what the style costs there ("The cost is less spending: ..."). Still working, every bar stops in the year their headline names, which today no bar tests.
- **Retirement → Social Security, Summary.** The odds under each claim choice are read with the style, with the count without it and the cost. The lifetime dollars do not change, and no choice is ranked under a style.
- **Tax → Tax Strategies, Winner card.** One added line: how many of 10 futures last with the style, with this strategy and with their plan. The ranking and dollars stay as entered.
- **RightCapital:** `docs/research/rightcapital-spending-strategies.md:97` says its headline stays one probability of success and that no page says how often or how deep spending was cut. No repo doc says whether its stress test runs with the strategy on. The cost lines are B9's own rule.

## 2. What exists

**The engine already does nearly all of it.** One `simulate` call whose params hold `spendingRule` returns both readings on the same futures: as entered (`Distribution.survivalFraction`) and with the style (`Distribution.rule`, `ruleSummary` = headline + facts, `src/shared/model.ts:2426`). The headline, the date search and Probability's what-if rings already use it.

| Place | Now | Needs |
|---|---|---|
| Stress bars, `src/ui/workbench/stressRun.ts:161-181` | `copyRunFor(..., false, false)`: the last `false` strips the style | the existing run asked for |
| Your plan's bar, `Shell.tsx:2121` | `planReadingFor` = as entered | no run: `hostReadingFor(answer)` (`whatIfRun.ts:553`) holds `ruled`, `entered` and `facts` |
| `barRun`, `useStress.ts:157-168` | keeps `m.value.whatIf` only | also carry `extras.rule` (retired) or `ruled` (working); the slot already delivers both (`whatIfRun.ts:974-986`) |
| Claim choices, `Shell.tsx:1976-1979`, `2005` | `keepRule: false`; reads `.whatIf` | the existing run asked for |
| Winner card, `Shell.tsx:1756`, `strategiesView.ts` | its display run is stripped, and runs only on Comparison and Details (`:1748`) | one more run, style kept, while the card shows |
| Winner card's dollars | solver means, as entered | not possible: `SpendingRuleRead` (`model.ts:1996` on) holds no ending balance or tax. Leave out |

**Two real gaps:**
1. **Out-of-pocket stress, no budget** (`src/intake/stress.ts:593-611`): spending rises, but `holdFigureReal` (what a cut never goes below) does not, so the style could cut the medical rise away. Raise it by the same `rise`, only when the draft holds a style, no budget governs and the figure is answered. With a budget it already works: `heldMedicalReal` is read off the raised figure (`src/intake/spendingStyle.ts:70-72`).
2. **A market drop in the style's first year is invisible to the style. This one is engine work.** The drop lands first (`taxOverlay.ts:4268`, `decumulation.ts:210`); then `openRuleYear` takes the balance *after* the drop as its on-track line (`spendingRule.ts:352-359`). "Market drop now" on a retired plan and "Market drop when you stop" both land in that year (where two people stop in different years, the second lands before the style starts). So neither style counts that drop as falling behind: Guardrails at most skips one raise, and Floor and Ceiling does not cut for it. The bar would understate the cuts a crash brings. R5h ("The drop counts as that year's return", `reacting-spending-build-spec.md:68`) is pinned only for a drop in a *later* year (`spendingRulePass.test.ts:1144`, `1228`, `1360`: all year 2).

## 3. What changes with it

**Flip these together, or the offers, the drop's year and the bars use different stop years:** `stressRunFor` (`stressRun.ts:161`), `whatIfCopy` (`:126`), `stressSubject` (`:144`), `stressPlan` (`:100`, `'entered'` → `'headline'`). `stopYearSavings` (`:110`) returns nothing when the fan was drawn at another year; the tray's size line then falls back, which is right. `Shell.tsx:2129-2131` takes `noDate` and `enteredStop` from the *table's* run, which stays at the entered year; with the style read, take the year from `hostReadingFor(answer).stop`.

**On-screen words that become false** (`src/ui/copy.ts`):
- `stressNoBarAtDate` 13699 and `stressEnteredStop` 11015 when the style is read; `stressRuleScopeWhatIf` 13693.
- `ruleScopePlan` / `ruleScopePlanAlone` 12333/12342 on Stress Test (`Shell.tsx:2134`) and Social Security (`:1990`).
- Baseline's name "without Guardrails": `baselineName` 6759, `stressBaselinePlan` 13701, `stressIntroWithout`, `stressDescription`.
- `rdRuleStressStopgap` 15057 ("No page shows that test with Guardrails yet."), printed by `ruleChartView.ts:983`: delete it with the bars.
- `claimsOddsNoteWithout` 13342/13431, `claimsSummaryOdds*` 13352-13434, `claimsBarPoint*`.
- `ruleScopeStrategies` 12358 ("Every figure on this page...") once the Winner card has its line.

Keep every one of them for a style that was **not read** (`hostReadingFor` kind `entered`): those pages stay as today.

**The "better odds than your plan" lines** (`STRESS_WORDS.above`, `stressView.ts:112-123`; `countNotes`, `:489-498`) give fixed causes (smaller required withdrawals and so on). With a style, a bar can also stand higher because spending was cut, and two stresses marked `above: null` ("can only lower a count") may rise too. Print the old cause only where the as-entered pair also rises; else one new sentence naming the cuts.

**"Roughly worst first"** (`oddsOf`, `stressView.ts:210`) needs a survival fraction. `ruleSummary` has none, so on a retired plan the order would silently vanish. Carry `distribution.rule.survivalFraction` through the slot.

**Tests that pin today:** `src/ui/__tests__/planAsEnteredStrips.test.ts:201`; `spendingRuleRuns.test.tsx:493-515`; `workbench/__tests__/stressRun.test.ts:137`; `stressView.test.ts:596-700` and `:1238`; `socialSecurityView.test.ts:566` and `:588`; `ruleScope.test.ts:88`, `:239`; `styledStopPages.test.ts`; `ruleChartView.test.ts:1079-1122`, `:1332`; `rdRuleWords.test.ts:82`; `copyGuard.test.ts:2730`, `:3189-3197`; `src/intake/__tests__/stress.test.ts`. In e2e: `rc-screens.spec.ts:11322-11430` (Stress Test's Baseline equals the count *without*; Social Security's odds line) and `caddie-walk.spec.ts:2262`. Add Stress Test and Social Security as hosts in `styledHeadline.test.ts`.

**Not in this build, still as entered and still saying so:** Health Care's two care bars (`useCareOdds.ts:18`), Calibration, Cash Flows, Maps, the plain Analysis charts (register, `docs/backlog.md:128`).

## 4. What moves

- **No style: nothing, to the byte.** By reading: with no `spendingRule` key, `planAsEntered` returns the same object (`model.ts:2808`), `stopYearsOf` gives one year for both, and the slot key gains no `|rule`. Pin it: for each stress on one retired and one working seed, the request and key with the style kept equal those with it dropped.
- **Saved shape:** none. **Solver version and pricing ledger:** no change. The solve strips the style (`solveDispatch.ts:128`), and no saved plan carries a stock drop. Unit 1's message says `engine identity: predicts none`.
- **Time:** no added search and no added run for the bars; each run does one more pass, about 1.5 times a budget plan's run and twice one without a budget (`reacting-spending-build-spec.md:355`). A still-working what-if went from 2.4 s to 3.7 s (`headline-spending-style-build-spec.md:190`). The bars share one engine worker, so expect that ratio on the whole page. The Winner card adds one run.

## 5. Units, each able to land alone

1. **The two gaps, no screen change.** (a) The hold figure. (b) In the style's first year only, open the steady path (and Floor and Ceiling's start savings) on the balance *before* the drop, in both loops. The start-year multiplier stays 1. With a *typed* starting share, take that year's own rate on the before-drop balance too, or the drop counts twice (`spendingRule.ts:523-533`). Work the tests by hand: each style, both loops, a drop in year 0 and in a later start year, and a typed share. Update §7.8.
2. **Stress Test, your plan, both routes.** The flips in section 3, the bars with the style, the table under the chart, the words. Delete `rdRuleStressStopgap`.
3. **Stress Test on a what-if:** the what-if's own style, at your plan's headline year or the year it sets.
4. **Social Security Summary's odds,** retired first, then working. Pass `keepRule: true` and read the styled count. `agesSearch.ts` stays as entered. Working: the lifetime dollars come from rows at the *entered* year while the odds move to the *headline* year (`copyBasesFor`, `whatIfRun.ts:729-749`), so the odds note must name its year.
5. **The Winner card's line,** through `pickBelowPlan`'s reading (`trayView.ts:1729`), so it can never disagree with Probability.

**Cut line:** units 1 and 2 are the feature. Past double its size, drop 5, then 4's working half, then 4, then 3; what is dropped keeps today's note, which stays true.

## 6. Traps, quoted

- `docs/backlog.md:122`: "never rank claim ages or strategies under a rule without a council"; "never drop R23's line from a page before that page's own build lands"; a count with the style that is the same or higher "prints on no host without its price wherever some future has a year below the plan (S1's one gate, `priceOwed`...)"; and "a new host needs its row there". Use `stylePrice` (`headlineWords.ts:229`); never write a second gate.
- `docs/backlog.md:122` and `:115` also ask for a council first. That step is retired: "An older line that says a council or a Caddie read is owed means the session decides now" (`CLAUDE.md`, *The finish plan*). Section 7 is that decision.
- `docs/backlog.md:7927`: "never let a solver run carry the rule (R10)". `docs/backlog.md:138`: "never mix the two passes in one row or one chart series". That is about year rows and dollars; two counts side by side, each named, are what Probability already prints. The ruling, item 9: figures with no twin with the style "stay and are named" (`docs/decisions/spending-rule-council-headline.md`).
- `docs/backlog.md:121` is a trap for stresses drawn on the rule charts. This build draws none there.
- Give `ringFace` the mode `'style'`: `barOf` passes `'as-entered'` (`stressView.ts:191`), and the top grade's word differs.
- `docs/landmines.md:805`: Stress Test "stands 41 px taller than his 1440×731 window". Put the table below the handle's frame or measure it. `:515`: on the phone the count lines sit *above* the chart, so the cost must too, or follow each bar.
- `docs/landmines.md:513`: e2e is outside typecheck; grep `e2e/` for every copy key you delete. `:497`: a working styled seed's answer can take about 167 s on CI; use `enterStyledDateProbability`'s wait, never `gotoSeedFinal`. `:344`: run the whole suite once on the branch before landing.
- Seeds: retired `budgetguardrails`, `floorceiling`; working `dateguardrails`, `datefloorceiling`, `datencguardrails`. `budgetguardrails` has no claim choice left; use `floorceiling` for Social Security.

## 7. Forks, with the pick

1. **What a bar shows.** *Pick:* the bar is the count with the style; a small table straight under the chart, always open, gives each bar's count with, count without, and cost. A cost behind a press or a hover would break the price rule. Rejected: paired bars (22 in one frame).
2. **The first-year drop.** *Pick:* fix it (unit 1). Run both ways once on the five seeds and put the table in the commit.
3. **Lower returns and higher inflation.** The style's on-track line is built from the stressed market (`steadyGrowthFactor`, `simulate.ts:278`), so it treats the worse returns as expected and cuts less. *Pick:* leave it (fewer cuts should mean the lower, more cautious count; reasoned, not measured, so check it on the five seeds) and say in one tray line that the style expects the lower returns too.
4. **Style not read, or only the essentials have a date.** *Pick:* today's page, today's words.
5. **Claim choices.** *Pick:* show with the style, choose as entered, and say so in one sentence, as Recommended already does.
