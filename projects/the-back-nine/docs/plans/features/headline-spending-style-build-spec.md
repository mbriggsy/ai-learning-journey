---
title: The headline follows the spending style - Plan
type: feat
date: 2026-12-17
deepened: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
origin: docs/decisions/spending-rule-council-headline.md
execution: code
---

# The headline follows the spending style - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it). "The ruling" is `docs/decisions/spending-rule-council-headline.md`; its numbered merged rulings are cited as M1 to M10, its settled words as S1 to S27, and the councils' word lists by name (A: PRICE, LEAD, SNAPSHOT, RECOMMENDED, CELL, Q6, DATES; B: A to D, HEALTH CARE, RULE CHARTS, FAN, RIVAL STYLE, STOP LEVER, BASELINE).

Words used here: **the style** is Guardrails or Floor and Ceiling. **Ruled** means read with the style. **As entered** means read without it. **The headline year** and **the entered year** are the two stop years of a still-working plan (KTD4).

---

## Goal Capsule

- **Objective:** A household that chose how it will spend sees its own odds, or its own date, as the main answer, with what that choice costs and what the answer would be without it in the same place.
- **Means:** one composer writes the lead, its price and the ring's line for every host (KTD1, KTD2), from a headline reading that stands beside the plan as entered (KTD1), at a stop year of its own (KTD4).
- **Authority:** Briggsy's rulings of 2026-12-16 and the project `CLAUDE.md` outrank everything here. The ruling outranks this plan on words and on which year a page is drawn at. The R-IDs win on product behavior, the KTDs on mechanism, and a unit overrides neither.
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*, each pushed when it is built. A route that is half turned over between U5 and U6, or from U8 to U9, is expected; the next unit closes it. A unit that outgrows one builder's window may split, but these steps stay in one commit, so no ruled count ever lands without its price: U2's 2, 3 and 4; U5's 1, 2, 3 and 5; U6's 1, 2, 3 and 6; U8's 1 to 4. In U9 the dials go with S13's line, and Health Care with its own line and price. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the cold read, the whole-file review and `/distill`. Nothing waits on Briggsy; the pilot decides a wording fork.
- **The clock:** the Monday `engine:identity` run comes first when due. U1 changes the recorder it uses (KTD13).
- **Stop conditions:**
  1. A host would print a higher, even or sooner ruled reading without its price. That is the Honesty Hawk's veto, back. Stop and fix the composer's gate, never the host.
  2. An expected string on a plan with no style has to change. The build has moved something it may not.
     **Except the U11 fix round's ruled moves (a note of 2026-12-18, U12 round 1).** These reach plans with no style on purpose, each built as its ruling says, as U12 round 1's chair lists them (from its composer seat's [2] and its probability seat's [2], `b9-128-u12\chair-merged.md`, part E1, in the session folders). Rows are the U11 cold read's, ruled by its chair (`b9-126-u11\chair-merged.md`).
     - Part A (`ca5a2fdff`; W7 and D10): on Odds by stop year a ceiling year's bar, printed "better than 9 in 10", stops at 9, level with a "9 of 10" bar, its words unchanged (`oddsBarLength`).
     - Part C (`26860d1db`), W5 and D8: the on-track line's label reads "on track: 9 of 10 or better" where it read "on track" (`copy.ladderBarLabel`).
     - Part C, W14, D18 and B28: Snapshot's dial labels say "in the steady market" where they said "in the steady future" ("Withdrawal rate in your first retired year, in the steady market", "Being worked out in the steady market…", "The steady market’s figures couldn’t be worked out, so these wait."), and all retired the rate dial reads "Withdrawal rate this year, in the steady market", or, once the plan has aged, "Withdrawal rate in" the plan's first year, "in the steady market" (`slots.snapshotStatRateRetiredLabel`). Cash Flows' steady sentence opens "One future, in a steady market, with stocks and bonds each at their own middle return every year." where it opened "One future, in a steady market: stocks and bonds each earn the same return every year." (`STEADY_MARKET_ONE`).
     - Part C, B26: the survivor row's step-down gives both ends, "If one of you is on your own later, the household’s monthly income steps down from about $X to about $Y — as one Social Security benefit ends.", where it gave the drop alone, "steps down about ~$Z" (`slots.verdictSurvivorStepDown`).
     - Part D (`f1c4432b3`), D22: five stopgaps on a plan with someone still working say the build is missing, Probability's survivor row among them, "The survivor reading isn’t built yet for a plan with someone still working." where it said "The survivor reading shows once everyone has stopped working." (`copy.probabilitySurvivorStopgap`; the other four are `copy.confidenceRunOutStopgapYear`, `copy.confidenceRunOutStopgap`, `copy.taxStratWorkingRoute` and `copy.healthWorkingStopgap`).
     - Part D, D21: the premiums note says "Health premiums are paid on top of Spending: ~$…" with no "about" before "~$". *(Added 2026-12-18, when the proof showed them: part D, B10, Comparisons says "Of the futures with at least one of you still living in 2052, at least 1 in 10 have nothing left invested." where it said "At least 1 in 10 of your plan’s many futures have nothing left invested in 2052."; part C, B28, Snapshot prints the steady market’s own line, "One future: a steady market, … and middle lifespans."; part B (`0477df95e`), D16, a screen reader hears the first quick answer as provisional, then the settled one even where its words match.)*
     - Part D, B35: Stress Test's spoken description (`slots.stressDescription`) says where a bar at 0 has none drawn ("at" its count "with no bar drawn"), and names no cross-hatched bar where the chart has no Combined bar.
     - Part F1b (`f713074a0`; council E's Q2, as council E2 amended it): the essentials-alone line reads "If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds." where it read "The essentials alone are covered about N years out — around 2033 — …", with its arrived and window-edge arms (U11's "As built", part F1b).
     - Council P's Q3 (`fab85558c`): every Odds by stop year chart's tooltip appears with no animation and stays open on contact (`animation: false`, `stickOnContact: true`; its test says "styled or not"), and a focused bar draws the 2 px blue-ink ring (`.b9-odds .highcharts-focus-border`).
     The proof, owed once parts B to D of U12's fix round land: U1's `compare.mjs` against the one no-style baseline (`b9-118-u1\`). Every diff it names must be one of these moves; any other is a finding.
  3. A caveat passes 731 px at 1440 by 731 after the fixes KTD11 names. It goes back to the council; no words are cut.
  4. An engine figure moves.
  5. The cold read trips one of the ruling's flips. Apply the ruling's own fallback words.

---

## Product Contract

### Summary

Once a household picks a spending style, the ring, the headline sentence and the still-working date read that style, with their own grade. The count or date without it stands beside them, and so does the price in spending cuts. Every what-if ring reads its own side's style. Pages that still draw the plan as entered say so and name the year they stop work at. A plan with no style does not change.

### Problem Frame

Today the main answer ignores the style the household picked. The walked couple picks Guardrails and the ring still says 7 of 10, while a row below says 9 of 10 with it. Still working, the headline says 2035 and a block further down says 2033. In every cold read so far somebody asked which number is theirs.

Moving the number alone would do harm. A style raises the odds by cutting spending. On one household the count goes from 3 of 10 to better than 9 in 10 while every future is cut and the typical one lives on 61% of its plan. A sooner date has the same catch.

### Requirements

**The headline**

- R1. With a style read, Snapshot's ring and your plan's ring on Probability show the ruled count and its own grade.
- R2. The shared lead gives the ruled count or date first and the one without the style second, in one sentence, on every host that prints it.
- R3. The count without the style stands on the same surface as each ruled ring, named.
- R4. A ruled count that is the same or higher, or a date that is sooner or found only with the style, never prints on any host without its price (S1).
- R5. No ruled reading says "More than covered"; its top grade reads "Well on track" (M4).
- R6. Where the style's reading is missing, the headline stays as entered and says the style isn't worked out.
- R7. Speech says what the page's lead and price say, once per answer.

**Still working**

- R8. The headline's date is the ruled date. Where the style finds none, the ring reads the window's last year with the style, never the date as entered.
- R9. Every page that draws one stop year says which year it is, and only the headline's year is ever called "your date".
- R10. The rings, what-if rings, rule charts, Snapshot's dials, Health Care, Goals and the tray's stop row use the headline year. Everything else stays at the entered year. With no date, Goals keeps today's form: the sentence, and no year.
- R11. Where only the essentials have a date and the style finds none, the ring, its year and every figure stay as today. The lead says there is no date with the style or without it, and the pages name the essentials as their basis (S14, S15).
- R12. Earlier stop years that clear with the style are named, with their cost, wherever there are any (S8).

**What-ifs and Recommended**

- R13. Each ring on Probability reads its own side's style, at the headline year or at its own stop-year lever.
- R14. Recommended shows the style on its display run. Its ranking stays as entered and says so, and where it reads lower than your plan with the style, the page says that beside Apply too.

**What stays true**

- R15. No solver run carries the style, and no engine figure moves.
- R16. A plan with no style reads as today, word for word and pixel for pixel. *(2026-12-18, U12 round 1: except the U11 fix round's ruled moves, listed with their rulings under stop condition 2.)*
- R17. No sentence anywhere calls an as-entered figure your plan's answer, or says "every figure" under a ruled headline without first leaving that headline out (S23).
- R18. The odds chart draws both curves, the ruled one leading, or the as-entered bars alone with no mark for the style.

### Acceptance Examples

- AE1. **Covers R1 to R4.** `budgetguardrails`: the ring reads 9 of 10, On track. Beside it stand "Without it, in 7 of 10" and "typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years".
- AE2. **Covers R2, R4, R8, R9.** `dateguardrails`: the headline says 2033 with Guardrails and around 2035 without it, with the price and 2033's odds without Guardrails directly under it. Cash Flows says its table stops work in 2035.
- AE3. **Covers R4.** `dateshort` on either default: no date either way, the ring reads the window's last year, and its higher count carries a price.
- AE4. **Covers R8, R11.** `datemixed`: on the defaults its screens keep the essentials' 2033. At a typed 4% start the headline says 2034, on the full budget, and the essentials-only note leaves the ring.
- AE5. **Covers R5.** `offtracktypical` at a typed 4% start: better than 9 in 10 reads "Well on track", beside "Without it, in 3 of 10" and its price.
- AE6. **Covers R12.** `dateborder` at a typed 6% start: no date with Guardrails, and the years from 2029 to 2034 that read 9 of 10 are named.
- AE7. **Covers R13, R17.** `dateguardrails` with both claims moved to 62: both rings read 9 of 10, and the rows under them read 8 of 10 and 7 of 10, so the harm of claiming early shows.
- AE8. **Covers R16.** `retired` and `date`: every page prints today's words. *(2026-12-18, U12 round 1: except the U11 fix round's ruled moves, listed with their rulings under stop condition 2.)*

### Scope Boundaries

**Not in this build, each with its own register entry**

- The style's own fan; Cash Flows, its file, Maps and the Analysis charts on the style's own years; Stress Test and claim ages with the style; Calibration; the style's years after its run-out; a what-if's own date search.
- The survivor count, and the hold, room and trim clauses with their dollar figure, read with the style. They stay as entered and named (Q6 in the ruling).

**Considered and not built**

- A branded type to stop a host dropping the price. A brand guards who makes a value, and the risk here is who reads it. One test over every host does the job (KTD3). A second host added without its row in that test would change the call.
- A new dev seed for "later", "only with" or "none with". Each state is a unit fixture built from a recorded search, and the Caddie walk types a starting share to reach it.
- A migration for kept what-ifs. A kept stop year is a calendar year; its run is the same run, and no real save exists.
- Moving a rival what-if's tables when the other side holds a stop-year lever. Both years are named. Evidence that a household misreads the pair would change it; filed by U11.

### Open Questions

None blocks the build. One is the cold read's to answer: whether the two ruled words it questions ("Well on track", "Date as entered") hold. The ruling carries the fallback for each. *(Answered by U11, 2026-12-18: "Well on track" holds, since its flip fired on no household. "Date as entered" did not: 5 of 5 personas read it first as a year they typed, so council N named the crown "Date without Guardrails" or "Date without Floor and Ceiling", built in F1, `02554d89f`; U11's "As built".)*

### Sources

- The ruling, with both councils' verdicts and attacks. Briggsy's two rulings are in `docs/backlog.md`, the Tier 3 entry on whether the headline, the date and the solver's ranking move.
- The plan this build amends: `docs/plans/features/reacting-spending-build-spec.md` (R10, R11, R12, R13, R23, KTD10, KTD16). The build that follows it: `docs/plans/features/after-run-out-phase-b-build-spec.md`.
- Insights under `docs/insights/`: 056 and 088 (name the run behind every field), 101 (a ruled sentence is checked on the households where its parts come apart), 160 (read the whole state after one line moves), 162 (a reader nets a pair), 170 (a deletion's list comes from the code), 192 (plant before building), 208 (a correction stands at the figure's own level), 210 (test speech as events), 212 (a required argument makes typecheck the worklist), 219 (say "your").
- The research behind this plan is outside the repo, in the session folder `b9-117-headline-plan\`: `research\composer.md`, `research\stop-years.md`, `research\learnings.md`, `flows\report.md` (every state and every sentence), `tests\report.md` (every test to move), `browser\report.md` (the frame and the browser's times). The measurements are in `b9-116-headline-rule\`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **A headline reading beside the plan's own.** `headlineReadingFor(answer)` goes in `src/ui/workbench/whatIfRun.ts` beside `planReadingFor`, which does not change (Stress Test's Baseline and Social Security's odds read it). It is pure, holds no words, and returns one of four arms: `today` (no style, and nothing else), `entered` (the style unread or not built, with its cause, or the essentials' date alone; it carries the as-entered reading), `retired` (both headlines and the style's facts), or `working` (the state, the headline year, both readings at that year and that year's facts). It is deliberately not a `WhatIfReading`, so handing it to a bare ring or a stress bar fails to compile. The state is decided here once; today's `ruleDateWords` and `planRuleDateKind` stop deciding it. Grades and counts are the engine's own, never worked out in the UI.

- KTD2. **One composer, a leaf file.** `src/ui/headlineWords.ts` takes the reading, the host's context and the host's own words of today, and returns `today` (those words, by identity), `entered` (the states table's lead and spoken string, no price, the ring left alone) or `ruled` (the lead, the price or null, the ring's line, and one spoken string). It imports no screen and no stylesheet; `probabilityView.ts`, `pinnedLines.ts`, `ringReading.ts`, `ruleScope.ts`, `snapshotView.ts` and `blueprintView.ts` import it. Hosts differ today (Analysis says "futures your plan covers", Cash Flows does not), so a single string for all of them would break R16. The helpers both prices need (`runOutShare`, the tie test in `offLimitWords`, `shareOfPlan`, `settingShare`, `futuresOf`, `driftShares`, `yearsLimitOf`, `unreadSentences`, `unbuiltCauseOf`) move to leaf files so the short price and the caption can never disagree.

- KTD3. **The compiler catches the forgotten price, one test catches the dropped one.** The host's words of today are a required argument, and the `ruled` arm has no field named `lead`. So a host written as today's fails to compile. A host that takes the ruled lead and leaves the price compiles. The sweep U5 creates and U8 extends composes every host from one answer, checks each against the price its fixture is owed, and reds it.

- KTD4. **Two stop years in one leaf.** `src/intake/stopYears.ts` takes the date answer and returns, for `entered` and for `headline`, the offset, the spending track and whether a date was found. `buildTableBase(draft, outcome, which, whatIf?)` takes `which` as its third, required argument and throws when it is missing, because Vitest does not typecheck. The headline year is the first that applies:
  1. No style, or the style unread: the entered year.
  2. The style has a date: that date, on the full budget.
  3. The style has none, and as entered only the essentials have one: the entered year, on the essentials.
  4. The style has none otherwise: the window's last year, on the full budget.
  
  The track moves with the year. On `datemixed` at a typed 4% start, moving the year alone would draw essentials-only spending in 2034, a plan neither date means. A stop-year lever takes the headline's track with its own year wherever the caller keeps the style, for the ring and the tables alike; otherwise a lever on that same plan would set full spending beside essentials only. The leaf reads no clock, so a passed date changes words and never a run.

- KTD5. **A what-if runs at two years, with one many-futures run.** Still working, its ring runs at the headline year with its own style, and its tables at the entered year as entered; a stop-year lever wins on both. `copyRunFor` compiles both bases from one applied copy, so the two can't refuse differently. `keepRule` already splits callers exactly as the two years do, so it carries the year and no second argument is added. Running everything at the headline year was rejected by council B: the tables would draw an early stop with none of the cuts that make it possible. The one run returns both counts.
  - The ruled count comes from `offsetReading` over the style's survival at the final path count. `ruleSummary.headline` is the retired route's grammar and must not print here.
  - The slot hands back the ruled reading and its facts only. Handing back all of `headlineExtras` would light a balance bar on one half.
  - The run key needs nothing new: the answer and the changes in it already fix both years. `answerKey` gains nothing, or the Analysis tabs would wait forever. Unstyled keys stay as they are.
  - The health line compares one stop year. Its plan side (`planHealth`) and the offset handed to `applyBundle` both use the headline base wherever the style is kept. Left alone, trying the subsidy rules on `dateguardrails` would set premiums from 2033 beside premiums from 2035 and blame the rules.
  - The two bases are one exported function that `copyRunFor` calls. The gate that strips the style on the date route stays until U8 deletes it, since the callers already ask to keep it.
  - Where the headline is the essentials' date, the copy is read as today (S20).

- KTD6. **The style's year lane runs on the headline base and carries its own facts.** `tableRunFor` builds it from `buildTableBase(…, 'headline')`, and the lane carries the whole meta `tableRequestsOn` returns for that base (stop year, route, spending track, the reason a Roth line is missing), with its line end years and one-time years. `Shell.tsx`, `whatIfRun.ts` and `retirementDetailsView.ts` tag the lane's rows with that meta, never the table's: on `datemixed` at a typed 4% start the table's would call full-budget figures essentials only. The lane is asked for on Retirement Details as today, and on Snapshot and Health Care on the still-working route where the headline is ruled. Until it lands those two show today's waiting words, never the entered year's figures: the withdrawal rate would flash 3.0% where the answer is 7.0%. New facts are written in `tableRunFor` and `copyRunFor`, not in `tableRequestsOn`, whose output the identity recorder reads.

- KTD7. **A stop-year lever moves the plan's side of the pair.** That side is the headline base's own as-entered rows, asked for only where the two years or the two tracks differ and a lever is shown. `steadyBesideMiddle` then checks the stop year as well as the answer and prints nothing where the rows and the fan stop in different years.

- KTD8. **True-both-ways words land first, then each route turns over at once.** The ruling's order (composer with the retired route, the date, the what-ifs, the sentences, the odds chart) leaves the app contradicting itself between commits: your plan's ring at 9 beside Recommended's 7, or a ring stopping in 2033 beside a what-if stopping in 2035. So U3 rewrites every sentence that can be true both before and after, and U4 gives Recommended its style. Each route then flips in consecutive commits, its rings right behind its headline. The order of work changes and no ruled word does.

- KTD9. **One gate and one function for the price.** S1 is the gate and S3 the forms. The function takes the facts and a voice (S2). `priceFigure`, `spendingPrice` and the long caption stay where they are and are not shortened into it. `priceShowsLess` goes: its test is why 12 recorded sooner dates print no spending price. *(Since F3, `fab85558c`, council P: the function also takes a pick, `PriceFormPick` in `src/ui/headlineWords.ts`. "first" is S3's first form that applies, as before. "like-for-like" is used on the working rival pair's Guardrails half and on every Guardrails bar of Odds by stop year: "about B in 100 have a year below your plan, N of them fall to your essentials, typically for M years", and where no count at the essentials prints, below-low, then below. Floor and Ceiling's form is the same under both picks.)*

- KTD10. **The hidden reserve comes from the composer.** `headlineReserve` returns the same type at the state's own widest figures, and the host draws it through the same element. It covers the lead, and the price only where the price is a line of its own (under the date, in Cash Flows' box, and under a ring, where it joins the row's own reserve in `Probability.tsx` so the caption holds still when a what-if lands). In the tabs' row the price is drawn with no hidden copy: that row's height is the tabs' own, and a held widest form would wrap them. Today's reserve is a typed-in guess (`leadReserveAsEntered`).

- KTD11. **The frame, fixed by state and never by measured room.** Measured in the running app at his window with the ruled words planted (Windows only):
  - *The tabs' row* holds the strip voice. On the phone the price is drawn right after the lead.
  - *The re-figuring line* sits in the title row on a styled plan, on all five tabs.
  - *Probability, still working and ruled:* the key column drops "Stopping in … without …" and the rule's date line, since the lead and the price line carry both, and keeps its caption. Its price sentence goes too, for the same reason.
  - *The notes under the date* (the edge or earlier-years line, then the essentials line) become one paragraph.
  - *Snapshot's ring card*, still working and ruled, uses 12 px gaps for its 16 px ones.
  - *`datencguardrails`' Medicare notes:* the last one goes back to the key column. This amends the date-seat ruling's item 2 for a ruled plan, whose price line takes the height those notes had.
  - *`datefloorceiling`'s Probability* passes his window by 24.8 px today with no test on it. Dropping the key column's repeated lines brings it inside, and U13 adds its arm.
  - The alternative was one seat that moves when the words don't fit; the date-seat ruling bars it, since a seat picked by room changes between households. If ubuntu reads a seat over with all of these in place, it goes to the council. Words are never cut.
  - *The fan's words on Confidence and Snapshot* open the fan's own note under the chart, as one paragraph. Under the title they would end `dateguardrails` at 737.7 px once the price line lands. The working route's basis line in Confidence's key column goes with them in U3, since that paragraph says it.
  - *What binds:* the caveat, the rings, their rows and their prices stay inside 731. Where only the Action Items handle passes on a ruled still-working plan, or only the Medicare notes pass once a styled what-if has landed, they follow by scroll, and `docs/architecture.md` 12 says so.

- KTD12. **Recommended's style chart draws.** Keeping the style on its display run also builds its year lane, so Retirement Details offers a chart for that side. Hiding it would need a gate that protects nobody. The test that forbids it today is re-pointed.
  
  **Still working, a what-if's own rule chart is not offered, as today.** Its tables' base is as entered (KTD5), so `tableRequestsOn` builds no rule lane from it, and U8 must not hand it the ring's base. Offered, the chart would open "2033, your date with your Floor and Ceiling" on a plan whose 2033 is Guardrails' date. It needs a lead that says whose year it starts in, for a rival style, a lever and no date; U11 files it.

- KTD13. **The weekly recorder calls both shapes.** `scripts/engine-sweep/record.ts` is copied over a frozen older tree, where `buildTableBase` has no `which` and would read `'entered'` as the what-if. The recorder checks the function's declared argument count and calls the old shape without it. The check is deleted at the first checkpoint that contains U1.

- KTD14. **One speech.** The Shell speaks when the composer's spoken string changes, not when the lead's text does. `ruleSpoken` keeps the what-if sides and loses your plan, so one answer is never spoken twice.

- KTD15. **The top word comes from the reading.** One function maps a state and whether the reading was taken with a style to its word; `ringFace` and the verdict sentence take that second argument as required. Stress Test and Social Security pass "no style".

- KTD16. **Fixtures whose two counts differ.** Every still-working test today gives the style the plan's own odds curve, so a ring that read the wrong one would pass. `src/ui/__tests__/styledAnswers.ts` holds one draft and answer per state, its curves typed from the recorded searches, with the expected count, year and price owed typed by hand.

- KTD17. **The wait.** A still-working what-if with a style takes about 3.7 s from press to landing in the browser, against 2.4 s without, under the same fade and "Loading…" as today. That is accepted. No second run is added anywhere; two what-ifs side by side share one worker and land one after the other.

### The states, once

Words by pointer to the ruling. "Row" is the line under the ring that gives the count without the style. H is the headline year and E the entered year.

**Retired.** The ring reads the style in every row but the last.

| State | Lead | Price | Row | Reached |
|---|---|---|---|---|
| Higher, the rise to better than 9 in 10 included | LEAD, higher | S3 | without: its count | at defaults |
| Same count, shares print alike | LEAD, same | S3 | same | at defaults |
| Same count, shares differ | LEAD, same, "fewer" or "more" (S6) | S3 | same | at defaults |
| Lower | LEAD, lower | none; the row's pointer | same; today's lower caption | typed start |
| Better than 9 in 10 down to 9 | LEAD, ceiling | none; the pointer | same | typed start |
| 0 of 10 both ways | LEAD, same | none: nobody is below plan; the pointer, as on a lower count | same | at defaults |
| Unread or not built (the `entered` arm) | LEAD, unread; ring as entered, today's grade | none; in the tabs' row, "Why is on the Probability tab." | today's "not worked out" | no savings, or a failed run |

**Still working.** The other pages stay at E and say so in the words of the last column.

| State | Ring reads | Lead | Under the date | Other pages |
|---|---|---|---|---|
| Sooner | the style at H | DATES, sooner | S3, then that year's odds without | B, A |
| Same date | the style at H | DATES, same | S3, then that year's odds, or with even counts the run-out difference (S6) | B, D |
| Only with the style | the style at H | DATES, only with | as sooner | B, B |
| Later | the style at H | DATES, later | price only where S1 asks; then S8, else today's "odds take longer to get as good" | B, A |
| None with the style | the style at the window's last year | DATES, none with | S8 | B, A |
| Neither | the style at the window's last year | DATES, neither | S8 where there are such years, else nothing. The lead gives no count, so the price, where S1 asks, stands with the count: in Snapshot's ring card and under your plan's ring on Probability | B, D |
| Neither, the essentials dated | the essentials, as today | DATES, neither, then today's essentials line | nothing | today's |
| The essentials dated, and the style finds a date | the style at H, full budget | DATES, only with, then the essentials line after the price | as sooner | B, C with S14 |
| Unread or not built | as today | today's lead, then DATES, unread | nothing | today's |

Rules that cross the rows: S8 prints after the price on every row whose style has earlier clearing years, its cause only on later, none with and neither. The edge note reads the style's own track. A half that is not your plan's own carries its price as S27 says. The first, provisional answer uses the same composer and keeps its "Provisional" tag. Snapshot's ring card also prints the row on later, none with and neither, where the lead gives no odds, and on the same date where S6's run-out difference takes the place of that year's odds: 13 of the 58 default readings, where nothing else on the page would give the count without the style. "Today" and passed dates are `heroLead`'s own forms, with S12.

### High-Level Technical Design

Which run feeds what, on a still-working plan with a style:

```mermaid
flowchart TB
  A[Date answer: both tracks, the style's facts at every stop year] --> S[stopYears]
  S -->|headline| H[Headline base]
  S -->|entered| E[Entered base]
  A --> R[headlineReadingFor]
  S --> R
  R --> W[headlineWords: lead, price, ring line, spoken]
  W --> HO[Snapshot, Analysis strip, Cash Flows' pinned answer, Goals, failure page, speech]
  R --> RI[Your plan's rings]
  H --> RL[Style's year lane] --> P1[Rule charts, Snapshot's dials, Health Care]
  H --> PS[Plan side of a pair with a stop lever]
  H --> WR[What-if rings]
  E --> T[Cash Flows, Maps, plain charts, Savings, Social Security, Stress Test]
  E --> WT[What-if tables]
  A --> PR[planReadingFor] --> B[Stress Test's Baseline, Social Security's odds]
```

How the headline year is picked (KTD4):

```mermaid
flowchart TB
  Q1{Style read?} -->|no| E1[Entered year, as today]
  Q1 -->|yes| Q2{Style has a date?}
  Q2 -->|yes| H1[That date, full budget]
  Q2 -->|no| Q3{Only the essentials dated as entered?}
  Q3 -->|yes| E2[Entered year, essentials, as today]
  Q3 -->|no| H2[Window's last year, full budget]
```

### System-Wide Impact

- **The answer itself** changes meaning on a styled plan. `docs/product.md` (D1's row and note, R21, and the carried rule that the objective and the headline are one number), `docs/glossary.md` and `docs/architecture.md` 7.8 all say otherwise today. Each is amended by the unit that makes it false (*Documents each unit amends*).
- **The solver** still ranks the plan as entered, so a recommendation can read lower than your plan with the style. R14 is the answer to that.
- **Phase B** comes next, and U15b and U16 there assume one stop year and today's scope line. U11 amends them.
- **A plan with no style** takes the `today` arm everywhere.

### Risks

| Risk | Answer |
|---|---|
| The frames were measured with words planted in the page, on Windows | U2 measures every composed form's width on ubuntu before a seat is built; U5, U6, U8 and U13 read the real frames on CI. S8 grew after the plants, so U13 plants it first on none-with, with Snapshot's card |
| A sentence no list holds turns false | U6 and U9 each end with a read of every page on both routes, styled and not, through U1's crawler |
| A test keeps passing because its plan has no style | *Tests that would pass silently*, in the Verification Contract |
| A ruled word fails its cold read | The ruling's flips name the fallback words |

### Minor points from the read

Each was found by a blind reader and checked. None changes what a unit builds; the answer is here so nobody guesses.

- **S8 on `dip`.** At the defaults the same two years dip without the style too, and health costs before Medicare are the reason. S8 gives none there: council A barred that cause on the ruled curve. The only other default household with such years (`dateloan` on Floor and Ceiling) has no shared reason to give.
- **S3's form 5.** "69 in 100 have a year below your plan; 43 in 100 take a cut" makes a reader ask how a year gets below plan with no cut (a skipped raise does it). Both stay: the cut count is what Briggsy's condition asks for. The cold read asks it.
- **One fact, two names for its year.** The tabs' row says "in 2055" and the caption "when Alex is 90", both true of one year. One cold reader gets a page that shows both.
- **Later and none-with are typed states.** No default reaches them (14 of 145 searches, all at a typed 6 or 8%). Their words are fixed here; they get unit fixtures and one cold household, and no more.

### Sequencing

The order is U1, U2, U3, U4, U5, U6, U7, U8, U13, U9, U10, U11, U12. U1, U2 and U7 change nothing a household sees. U3 and U4 land words that are already true today. U5 and U6 turn the retired route over; U8, U13 and U9 the still-working one. U10 adds the second curve.

---

## Implementation Units

| Unit | Title | Main files | Depends on |
|---|---|---|---|
| U1 | Two stop years, everyone on today's | `src/intake/stopYears.ts`, `src/intake/intakeMap.ts`, `scripts/engine-sweep/record.ts` | none |
| U2 | The reading, the composer and the fixtures, unwired | `src/ui/headlineWords.ts`, `src/ui/workbench/whatIfRun.ts`, `src/ui/copy.ts` | U1 |
| U3 | Sentences true before and after | `src/ui/copy.ts`, the page views | U1 |
| U4 | Recommended carries the style | `src/ui/workbench/useWhatIf.ts`, `src/ui/shell/Shell.tsx` | U2 |
| U5 | Retired: every host of the headline | `pinnedLines.ts`, `snapshotView.ts`, `probabilityView.ts`, `ruleScope.ts` | U2, U3 |
| U6 | Retired: the rings, the cell and the run-out lines | `probabilityView.ts`, `confidenceView.ts`, `comparisonsView.ts` | U4, U5 |
| U7 | The style's year lane and the what-if's two bases, unwired | `tableRun.ts`, `whatIfRun.ts` | U1, U2 |
| U8 | Still working: the headline and every ring | `probabilityView.ts`, `snapshotView.ts`, `pinnedLines.ts`, `whatIfRun.ts` | U6, U7 |
| U13 | Still working: Probability's column and the frame | `probabilityView.ts`, `snapshotView.ts`, `confidenceView.ts` | U8 |
| U9 | Still working: the pages that follow the date | `snapshotView.ts`, `healthCareView.ts`, `ruleChartView.ts`, `blueprintView.ts`, `trayView.ts` | U13 |
| U10 | Both curves on Odds by stop year | `probabilityView.ts`, `src/viz/charts/` | U9 |
| U11 | The cold read, the docs and the register | `docs/` | U10 |
| U12 | The whole-file review and `/distill` | none of its own | U11 |

Every screen unit loads `back-nine-design`; U10 also loads `dataviz`. Each unit opens with `/brief`. Before its first edit a unit takes its rows from three tables in the Verification Contract (*Arms each unit turns red*, *Tests that would pass silently*, *Documents each unit amends*) and adds those files to its list; `tests\report.md` sections 3 and 4 give each arm's new claim, by line at `4e990a76e`.

### U1. Two stop years, everyone on today's

- **Goal:** every caller says which stop year it wants, and all of them say the one they use now.
- **Requirements:** R10, R15, R16.
- **Dependencies:** none.
- **Files:** `src/intake/stopYears.ts` (new); `src/intake/intakeMap.ts`; `src/ui/workbench/tableRun.ts`, `whatIfRun.ts`, `stressRun.ts`; `scripts/engine-sweep/record.ts`; `e2e/held/whatIfTimingHarness.ts`; tests `src/intake/__tests__/stopYears.test.ts` (new), `src/intake/__tests__/tableBase.test.ts`, and every test file typecheck names.
- **Approach:** the build's one baseline is taken already, from a frozen copy of `61ebc851d` (b9-118): every page of all 67 unstyled seeds, its words and a full-page picture, with each date seed's answer saved, and a landed what-if on a few. It lives in the session folder `b9-118-u1\`: `baseline.mjs` reads a tree (`--root`, `--seeds`; its header has the rest), `compare.mjs` names every state that differs, and two reads of one tree came out identical. The same crawler reads a styled seed when a unit's check says to read every page. Then KTD4 and KTD13. Every caller passes `'entered'`. Typecheck does not read `e2e/`, so the held harness is edited by hand. The commit's message carries `engine identity: predicts none`.
- **Patterns to follow:** `keepRule` on `copyRunFor` as the required argument (insight 212).
- **Test scenarios:**
  - One row per state of KTD4, on hand-built tracks: sooner, same, later, only with, none with, neither, unread, the essentials alone with and without a ruled date. Each gives both years, both tracks and whether a date was found.
  - An outcome with no style gives the same year and track for both.
  - A missing band withholds both, as today.
  - `buildTableBase` with the argument missing throws.
  - A stop-year lever wins on both.
  - The recorder, run before the commit with `--base=HEAD` on `retired`, `datesplit` and `dateguardrails`, prints IDENTICAL. That base still has the old shape, so one run proves both calls. Never against the Monday checkpoint: engine commits since it moved most date seeds on purpose.
- **Verification:** no page differs, and the recorder runs on both sides.

### U2. The reading, the composer and the fixtures, unwired

- **Goal:** every ruled sentence exists once, is tested in every state and is measured on ubuntu, before any page prints it.
- **Requirements:** R2 to R8, R11, R12, R16.
- **Dependencies:** U1.
- **Files:** `src/ui/headlineWords.ts` (new), a leaf for the moved helpers (new), `src/ui/workbench/whatIfRun.ts`, `src/ui/copy.ts`, `src/ui/ringReading.ts`, `src/ui/verdictSentence.ts`; tests `src/ui/__tests__/styledAnswers.ts` (new, fixtures), `src/ui/__tests__/headlineWords.test.ts` (new), `src/ui/__tests__/copyGuard.test.ts`; `e2e/rc-screens.spec.ts`.
- **Approach:**
  1. Move the shared helpers to leaves with no change of behavior.
  2. Add `headlineReadingFor` (KTD1), the composer (KTD2), its reserve (KTD10), the price (KTD9, S1 to S8, S27) and the top word's function (KTD15).
  3. Build the fixtures (KTD16) from the recorded rows named in `tests\report.md`. The present helper that puts a date at a stop year reading 8 of 10 is an impossible date; don't copy it.
  4. Give each new slot its copyGuard sample, one per branch that matters. No price slot may be named `workbench…` (that family bans "typically"), and the "B9 ranked this" line keeps a name like `savedRecordRankedAsEntered`, since a `recommend…` key may hold no digit.
  5. Add one browser arm that sets every composed lead and strip price in the app's own lead and row elements on one loaded page, and reads each width against its box.
- **Test scenarios:**
  - One row per state of *The states, once*, with the lead, the price and the spoken string typed by hand: AE1 to AE6 among them.
  - Each form of S3, with a Floor and Ceiling row whose limit is the essentials, one that met both, "every future", and a typical share that half the futures had run out of.
  - Ties: a difference under 1 in 100 reads as the same count; the same date with 1 in 100 fewer.
  - The measured count in place of "about 10 in 100": `retired` at a typed 5% start with the skipped raise off, where 36 in 100 share the low year.
  - More futures take a cut than fall below plan (`healthline` at 8%): the cut count does not print.
  - S7: a date of today whose two counts differ (`date65` on Guardrails) puts the odds after the style's name.
  - S8: one run of years, years with a gap, its price at the first year named, and a sooner date, which prints no cause.
  - The `entered` arm, for each unread cause and for the essentials' date alone: its own lead, no price.
  - The `today` arm returns the host's words by identity.
  - A ruled reading at the top grade says "Well on track", and the same grade with no style says today's word.
  - The width arm passes at 1440 by 731 and prints each width, on CI as well as Windows, "over 99 in 100" and the measured-count forms among them.
- **Verification:** the width arm's ubuntu numbers are in hand. A strip form within 4 px of its box is reworded through S2 before U5 starts.

**As built (b9-118).** Unwired: no expected string in an older test moved, and six unstyled plans read word for word against the baseline. Its report, with every sentence each fixture prints and every width, is `b9-118-u2\report.txt` in the session folders; the words it had to settle are in the ruling, after S27.

- **The reading** (`headlineReadingFor`, `whatIfRun.ts`): as KTD1, and each arm carries the answered draft. `working` also holds the stop year, the edge, S8's years with the first one read both ways, whether the cause may be said, and the essentials' own date. `ruled` and `entered` are ordinary readings, so a host hands `reading.ruled` to a ring.
- **The composer** (`headlineWords.ts`): `headlineWords(reading, { host, planClockYears }, today)` and `headlineReserve`, same arguments. `host` is `tabs` (Probability or another tab, with your plan on a half or not), `snapshot` or `ringless`; it settles voice, ring and page at once. The `ruled` arm's parts, in print order: `ruledLead`, `price`, `edge`, `earlier`, `essentials`; beside the tabs `price ?? pointer`; under the ring `ring.row` and `ring.price`.
- **`price` while working is one string**, the price and that year's odds without the style, so no host can take half.
- **A what-if's half** (U6, U8): `stylePrice({ ruled, entered, facts, dateGained: false }, its own copy of the plan, 'full')`, and `stylePriceReserve` before its run lands. Your plan's half beside a what-if passes `dateGained` true on sooner and only-with.
- **The reserve widens the reading's own price form**, not the longest there is: that one held a blank second line under every date.
- **Three leaves, not one:** `ruleFigures.ts`, `runOutShare.ts`, `readingCount.ts`. `priceShowsLess` stays until U13 deletes its last caller, the key column's caption.
- **The top word:** `outcomeWord(state, 'style' | 'as-entered')` in `outcomeStates.ts`; `ringFace` and the verdict sentence require it. Every caller passes `'as-entered'` until its route turns over.
- **U5, Snapshot:** unread, print `why` alone (the ring gives the count the lead repeats). A lower count's closing sentence is S23's, U5's own.
- **Widths, Windows:** every lead, row and date line inside its box; the least spare is 10.8 px, on a row no recorded household prints. Ubuntu's have more room (run 50030097268): the least spare is 13 px on a row, 58 on a date line, 61 on a lead. No form needs rewording before U5.

### U3. Sentences true before and after

- **Goal:** every page names its own year and its own basis, in words that hold today and after the flips.
- **Requirements:** R9, R16, R17.
- **Dependencies:** U1.
- **Files:** `src/ui/copy.ts`, `src/intake/stopYears.ts`, `src/ui/workbench/tableRun.ts`, `whatIfRun.ts`, `src/ui/shell/Shell.tsx`, `src/ui/screens/retirement/cashFlowsView.ts`, `confidenceView.ts`, `comparisonsView.ts`, `stressView.ts`, `socialSecurityView.ts`, `healthCareView.ts`, `mapsView.ts`, `analysisRuns.ts`, `src/ui/answerView.ts`, `src/ui/fanNotes.ts`, and their tests; `e2e/rc-screens.spec.ts`.
- **Approach:** the stop lines of B's A to D with S14; the fan's words with S17, in the seat KTD11 names; S15; the names S16 gives the older figures; Savings and the plain charts name their year (the reason they print none today, "the page's intro already names the answer's date", goes). The fact that picks the sentence (which of B's A to D the run's year takes) is new. `stopYears.ts` works it out once; `tableRunFor` and `copyRunFor` write it on the run's own meta, since a plan's rows can still be loading, and never `tableRequestsOn`, whose meta the identity recorder reads (KTD6). Stress Test takes it from `Shell.tsx`, beside the `noDate` it is handed today. On this commit the headline still says 2035, and "the date without your Guardrails" is already true of it. No figure read with the style is added here: Confidence's and Comparisons' second share is one, and it waits for U6, when the priced lead stands above it.
- **Test scenarios:**
  - For `datesplit`, `date65` at 8%, `datesavedrisen`, `dateborder` at 6% and `datemixed` at both settings: each page's line names the entered year, its reason and its spending track, and no line names the ruled year.
  - The downloaded file closes with the same line.
  - Stress Test adds that no bar tests the ruled date only where there is one that differs.
  - Baseline reads "your plan without Guardrails", and "the essentials alone" on `datemixed`.
  - Confidence's and Comparisons' run-out lines name the figure as without the style, and print no share with it.
  - An unstyled plan prints today's words on each.
- **Verification:** each changed page read in the browser on a styled and an unstyled plan, both routes.

**As built (b9-119).** Six unstyled plans read word for word and picture for picture against the baseline. Every sentence before and after, every frame and the pictures are in `b9-119-u3\report.txt` in the session folders; the words it had to settle are in the ruling, after U2's.

- **The fact:** `enteredStopOf` in `stopYears.ts` gives null (council B's D) or `without` (A), `only-with` (B), `essentials` (C), and whether the style's date is another year. `withEnteredStop` (`tableRun.ts`) puts it on a run's meta with the PLAN's style, for `tableRunFor` and `copyRunFor`; a stop-year lever carries none.
- **The words:** one table, `ENTERED_STOP_PLACES` in `copy.ts`. A place gives only its frame ("In this table"), and `slots.enteredStop` writes the sentence. A new page is a new place.
- **Also touched:** `savingsView.ts`, `retirementDetailsView.ts`, `snapshotView.ts`, `StressTest.tsx` and Stress Test's bar chart (on the phone Baseline's longer name takes a wider column).
- **For U6:** Confidence on `budgetguardrails` ends at 730.3 of 731, so Q6's second share does not fit the column as it stands. Measure it first. The basis line can give way there, because by then each run-out line and the chart's title say it; the fan still needs saying once.
- **For U7 and U8:** a run built on the headline base must not pass through `withEnteredStop`, or it calls your date "the date without your Guardrails". That is the style's lane, the ring's base, and the pair's plan side under a lever. On C, a what-if with a stop-year lever still prints "your answer's date is figured on that level": true until U8, false after it unless KTD4's full budget removes the line (a copy that drops the style stays on the essentials and needs the short form, `answerOnEssentials`).
- **For U9:** `ruleView` in `retirementDetailsView.ts` blanks the fact on A and C because the chart's lead was still to change. That goes with RULE CHARTS' lead. Health Care's stop line still credits the answer's date.
- **Frames, Windows:** no caveat newly passes 731. The Action Items handle does on nine still-working states (the report lists them), the caveat inside on each.

### U4. Recommended carries the style

- **Goal:** Recommended's display run reads the household's style, so its half can be compared with your plan's once the rings move.
- **Requirements:** R14, R15.
- **Dependencies:** U2.
- **Files:** `src/ui/workbench/useWhatIf.ts`, `src/ui/shell/Shell.tsx`, `src/ui/screens/retirement/probabilityView.ts`, `trayView.ts`, `ActionItemsTray.tsx`, `src/ui/ruleScope.ts`, `src/ui/copy.ts`; tests `src/ui/__tests__/spendingRuleRuns.test.tsx`, `ActionItemsTray.test.tsx`, `probabilityView.test.ts`.
- **Approach:** the tray's slot, Apply's key and the compare slot all keep the style; missing the second leaves Apply on "waiting" forever with no test to say so. Until U6 the half prints what a kept what-if prints today: its ring as entered and its "With Guardrails" row. Its line becomes "B9 ranked this without Guardrails." The solve request is untouched (KTD12 covers the chart that appears).
- **Test scenarios:**
  - On `recbudgetguardrails`, the display run carries the rule and the solve request does not.
  - Apply on Recommended, on a styled plan, changes the plan once the run lands and never says it is waiting.
  - Plan 8 of 10, pick 7 with the style: "this reads lower than your plan" prints beside Apply.
  - An unstyled plan's slot keys are unchanged.
- **Verification:** Apply pressed in the browser on `recbudgetguardrails`. Then one reading outside the repo: the solver's own pick on `budgetguardrails`, `floorceiling`, and `healthgap` with Guardrails at the default and at a typed 6%, its count with the style beside your plan's. The evidence so far is hand-built mixes, so nobody knows whether "reads lower than your plan" is rare or usual. The answer goes in the register and in that session's close, with the one line that tells Briggsy his law "objective and headline are one number" now has this exception.

**As built (b9-119).** The tray's slot, Apply's key and the compare slot each turn tests red when stripped alone; the built solve request holds nothing of the style, in the tests and on four real solves. Apply was pressed on `recbudgetguardrails` and on `healthgap` at 6%: it opened once the run landed and changed the plan. Every sentence before and after is in `b9-119-u4\report.txt`; the words that had no ruling are in the ruling, after U3's.

- **The reading:** the solver's pick reads lower than the plan with the style on one household of four, `healthgap` at a typed 6% (7 of 10 against 8; 65.0% against 76.0%). On `budgetguardrails`, `floorceiling` and `healthgap` at the default start the printed counts are equal. All on "Leave more behind"; the register's Tier 3 entry holds the table.
- **Also touched:** `analysisRuns.ts`, whose pair line named only the sides a rule was read on.
- **For U5:** `ruleScopeRecommended` still opens "Every figure on this page" under a pinned answer that reads your plan; S23 cures it.
- **For U6:** `pickReadsLower` (`trayView.ts`) is ready for the cell. Recommended's half already runs past his window below the caveat (its last row at 741.6 with Guardrails, 802.5 with Floor and Ceiling; the caveat at 417.6), so plant S27's price on that half first.
- **For the cold read:** its caption says "what this what-if spends" under a picker that says "Recommended".

### U5. Retired: every host of the headline

- **Goal:** Snapshot, the Analysis strip, Cash Flows' pinned answer, the failure page and speech give the ruled answer with its price.
- **Requirements:** R1 to R7, R16, R17.
- **Dependencies:** U2, U3.
- **Files:** `src/ui/workbench/pinnedLines.ts`, `src/ui/ringReading.ts`, `src/ui/ruleScope.ts`, `src/ui/screens/dashboard/snapshotView.ts` and its component, `src/ui/screens/retirement/Analysis.tsx`, `probabilityView.ts`, `CashFlows.tsx`, `src/ui/shell/Shell.tsx`, `ShellSlot.tsx`, `src/ui/copy.ts`; tests `src/ui/__tests__/styledHeadline.test.ts` (new, the sweep), `pinnedLines.test.ts`, `snapshotView.test.ts`, `ruleScope.test.ts`, `ruleAnnounce.test.tsx`, `analysisWhere.test.tsx`.
- **Approach:**
  1. Wire each host to the composer; delete `leadAsEntered`, `leadReserveAsEntered`, `planRuleLower` and their slots, listing each slot's readers at the base commit first (insight 170).
  2. On a styled plan the re-figuring line moves to the title row on all five tabs (KTD11); where it sits today it hides the price for the length of a run. The tabs' row prints the price; the pointer on a lower count and where nobody is below plan; or, unread, "Why is on the Probability tab." All the "where" clauses go on a read style.
  3. Snapshot: basis sentence, price, state tax, scope line, caveat. The price joins the ring's description for a screen reader. The hold clause goes there, and stays where the style is unread.
  4. The page openings of S23; Settings and the Living drawer, retired words (S24).
  5. KTD14's one speech, retired side.
- **Test scenarios:**
  - The sweep, over every retired fixture and every host: the ring, lead, pinned lead and spoken string give the typed count; Baseline and Social Security give the typed count without the style; a priced state carries the price on every host; "More than covered" appears on no ruled host and "every figure on this page" under no ruled ring. The file keeps its plain opening.
  - Covers AE1, AE5, AE8.
  - A new answer is spoken once, lead then price, and a second landing of the same words is not.
  - Two planted faults red the sweep: the ring handed `planReadingFor`, and the pinned lead without its price.
- **Execution note:** widen the failed-run speech test's pattern first. It looks for "With Guardrails", and the new words are "with your Guardrails" and "Without Guardrails", so it would pass on anything.
- **Verification:** the retired seats of KTD11 read in the browser at his window and on the phone, and on CI.

**As built (b9-120).** Every retired host reads the composer, and 270 states of six plans with no style match the baseline in words and pictures. Both planted faults redded the sweep. Every sentence before and after, the inventory of each deleted slot's conditions, and every frame are in `b9-120-u5\report.txt` in the session folders; the words it had to settle are in the ruling, after U4's.

- **One route test:** `hostReadingFor` (`whatIfRun.ts`) is `headlineReadingFor` all retired and `today` while anyone works. Every host asks it.
- **The pinned words** (`pinnedLines.ts`) carry `price` and `spoken` as required fields; speech is keyed on `spoken`. The composer's `planHalf` says which half reads your plan.
- **Two tests over the hosts:** `styledHeadline.test.ts` reads every view from one answer; `styledAnswerHosts.test.tsx` draws Snapshot, each Analysis tab, Cash Flows and the failure page through the real shell.
- **Also touched:** `headlineWords.ts`, `whatIfRun.ts`, `kit/PageFrame.tsx` (one optional slot beside the title), `ProfilePages.tsx`.
- **Frames, Windows:** Snapshot's caveat ends at 644.3 of 731 at the most; Confidence on `budgetguardrails` is still 730.3. Cash Flows' table starts 24.3 px lower where a price stands.
- **For U6:** your plan's rings still read `planReadingFor` as entered, under a lead that already reads the style. `ruleSpoken` holds what-ifs only. The halves' rows join the sweep.
- **For U8:** `pinnedLines` returns on a date before it composes, takes no `edge`, `earlier` or `essentials`, and passes `planClockYears` 0. `Analysis.tsx` draws the price on the tabs' row; the still-working price is a line under the date and needs a seat of its own. Snapshot reads `basis` and `price`, not `ring.row` or `ring.price`. The title seat is already in place on both routes.
- **For U9:** `styleShownWords`' working words, and the `today` arm of `snapshotRuleScope`, which is the still-working line.
- **Not looked at in a browser:** a style not worked out, and your plan on the left half (unit tests, and the width arm for the second).

### U6. Retired: the rings, the cell and the run-out lines

- **Goal:** each half of Probability reads its own style, with the count without it as its first row, and the page stops describing the other count.
- **Requirements:** R1, R3, R5, R13, R14, R17.
- **Dependencies:** U4, U5.
- **Files:** `probabilityView.ts`, `src/ui/verdictSentence.ts`, `src/ui/screens/retirement/confidenceView.ts`, `comparisonsView.ts`, `retirementDetailsView.ts`, `analysisRuns.ts`, `src/ui/ruleScope.ts`, `src/ui/copy.ts`; tests `probabilityView.test.ts`, `analysisTabs.test.ts` (Comparisons' arms are there), `confidenceView.test.ts`, `ruleScope.test.ts`, `styledHeadline.test.ts`; `e2e/rc-screens.spec.ts`, `e2e/csp.spec.ts`.
- **Approach:**
  1. Each half's ring comes from its own side's reading, through one function. The first row becomes "Without Guardrails: 7 of 10"; its caption stays. Keep the row's `data-` attributes and the compared row's id, which about twenty browser locators and the CSP arm wait on.
  2. S27's price under the row of a half that is not your plan's own, where its caption names no cut (it opens on the run-outs, or says at least 9 in 10 futures never spend below the plan), the caption following it. Everywhere else on this route the caption already names the cost. (This step first said "every half", wider than S27. Measured in the running app: on Recommended's half the price would say the caption's "85%" a second time and end the rows at 804.5; on a pair of two styles it would put a caption at 785 of 731.)
  3. CELL's forms with S18 and S19. The style-only line keys on the two bundles, not on even counts.
  4. Q6's clauses: "room" goes where the ruled count is lower, with its reserved line.
  5. Q6's pair of whole-plan shares on Confidence and Comparisons, the style's first, wherever either side runs out.
  6. S21's pointers on the retired route, the Analysis tabs' lines and Cash Flows' what-if and side-by-side lines alike.
  7. The e2e helper that waits for "With Guardrails: " changes first, or each arm waits out its limit.
- **Test scenarios:**
  - Your plan, an empty left half and a held left half all show the ruled count.
  - A rival style, the style off, a style on an unstyled plan, a kept what-if and Recommended: each ring, row and cell, with even and uneven counts.
  - `healthgap` with no style, Guardrails tried: the what-if's ring reads 9 of 10 and its half carries the price, over a caption that opens on the run-outs. These halves join U5's sweep.
  - One side unread: today's as-entered pair.
  - No line on any page sends a reader to "the first row under its ring" for the reading with the style.
  - The survivor row's "without it" follows a row that names the style.
  - Both whole-plan shares print on `budgetguardrails`, and on `healthss` at 8%, where nobody runs out without the style.
  - On the browser's styled seeds: the ring reads 9 of 10 while Stress Test's Baseline reads 7 of 10 (`budgetguardrails`), and Social Security's odds read as entered (`floorceiling`).
- **Verification:** AE1 and AE5 seen in the browser; the halves' frame read with the price in it, under the longer style name; every page read on both routes, styled and not, with U1's crawler; the retired seeds match U1's baseline.

**As built (b9-121).** Every ring on Probability reads its own side's style, on one function. The six plans with no style read word for word against the baseline, bar one hidden copy of the spending-room line that HEAD prints too. Both planted faults redded the sweep. Every sentence before and after, the inventory of each deleted slot's conditions, and every frame are in `b9-121-u6\report.txt` in the session folders; the words it had to settle are in the ruling, after U5's.

- **One function per question** (`probabilityView.ts`): `halfReading` says what a ring reads, `halfPrice` whether a price stands under it, `styledCell` (`copy.ts`) what the comparison says. All retired only.
- **The price on a what-if's half** prints where the caption under it names no cut: it opens on the run-outs, or it says at least 9 in 10 futures never spend below the plan. S27 named the first alone.
- **Speech** was not in this plan and had to change: it spoke the row, which now gives the count without the style. It says the ring's count, then the count without it, then the cost.
- **Also touched:** `headlineWords.ts`, `snapshotView.ts`, `Shell.tsx`, `trayView.ts`, `useWhatIf.ts`, `Probability.tsx`.
- **Frames, Windows:** Confidence on `budgetguardrails` still ends at 730.3 of 731 with both shares in it and the basis line kept; the widest true forms were planted and take the same three lines. The lowest caption is 722.2. No half grew for a price.
- **For U8:** `planRule` and `sideRule` return null while anyone works, so `halfReading`, `halfPrice` and `styledCell` never run there: that is the gate to open. `workingForms`, `dateStyleOnlyLine`, the `probabilityRuleDate*` slots and every "while you're still working" line are untouched. `halfPrice` takes its base from the bundle the reading RAN on (`LandedFigure.bundle`, required now), so a reading held in flight keeps its own words.
- **Not looked at in a browser:** a style that isn't worked out (unit tests only).
- **For U12, both the same before this unit:** `healthgap` with its hold figure planted, trying Floor and Ceiling, ends its caption box at 742.5 of 731; and a kept what-if picked from the list drops its rows 26.3 px while its "working" line shows, so they rise when it lands (the tray's Refresh holds still).

### U7. The style's year lane and the what-if's two bases, unwired

- **Goal:** the code can draw the style's own years and run a what-if at two years, before any screen asks for either.
- **Requirements:** R10, R15, R16.
- **Dependencies:** U1, U2.
- **Files:** `src/ui/workbench/tableRun.ts`, `whatIfRun.ts`, `src/ui/shell/Shell.tsx`, `src/ui/screens/retirement/retirementDetailsView.ts`; tests `tableRun.test.ts`, `whatIfRun.test.ts`, `ruleChart.test.tsx`.
- **Approach:**
  1. KTD6's lane carries its own meta, and its readers take that meta. It is still built on the entered base, so the charts draw what they draw today.
  2. KTD5's two bases as their own exported function, tested directly. The date-route gate in `copyRunFor` stays.
- **Test scenarios:**
  - The lane built on the headline base of `dateguardrails` starts in 2033 with its own line end years; the table's starts in 2035.
  - `datemixed` at a typed 4% start: the lane's meta says full budget and a date found, the table's says essentials.
  - The two-base function on `dateguardrails`: the ring's run is at offset 7 (2033) and the tables' at 9 (2035); with a lever at 2034, both at 8; with a lever on `datemixed` at 4%, both on the full budget.
  - The subsidy what-if's plan-side health run is at the ring's offset.
  - The slot returns both counts from one run, and no balance figure.
  - An unstyled copy's requests and keys equal today's.
- **Verification:** no page differs.

**As built (b9-121).** Nothing moved: 3,278 built runs (every dev seed and fixture, eight bundles, the style kept and not) equal the last commit's, and 555 page states match in words and pictures, the rule charts opened in both markets. The numbers each test types, every reader of the lane's facts and the exact lines U8 and U9 change are in `b9-121-u7\report.txt` in the session folders.

- **The lane:** `styleLaneFor(answer, which)` (`tableRun.ts`); `tableRunFor` asks for `'entered'`. `RuleLane.meta` is a type of its own (`RuleLaneMeta`), so a reader that takes the table's does not compile. `tableRequestsOn` returns the lane without it, so the recorder's record is what it was.
- **The what-if:** `copyBasesFor` gives `ring` and `tables` from one applied copy; `planBaseBeside` gives the plan's own run at the ring's year, which the plan's reading, the health line, the offset handed to `applyBundle` and the futures check all read. The slot hands back `ruled`, the reading with the style and its facts, and no balance.
- **For U8, the gate:** delete `&& answer.kind !== 'date'` in `copyRunFor`, move `planRunOffset` to `planBaseBeside(answer, true)` in the same commit, and read `pair.ruled` where the retired route reads `extras.rule` (`probabilityView.ts` twice, `useWhatIf.ts`, `trayView.ts`). One test retypes 67 and 68 to 65 and 66.
- **For U8, a trap:** Cash Flows' own slot asks without keeping the style (`Shell.tsx`). With the gate gone, a stop-year what-if on `datemixed` at a typed 4% start draws the full budget from Probability's slot and the essentials from Cash Flows', so one what-if shows two tables. KTD4 gives a lever the headline's track wherever it is drawn: settle it there, so the lever's track never depends on which page asked.
- **For U9:** the lane's one word in `tableRunFor`, and `wantsRule` on Snapshot and Health Care. The charts' lead (`rdRuleStillWorking`) and `rdRuleStressStopgap` turn false in that commit, so they change in it.

### U8. Still working: the headline and every ring

- **Goal:** the still-working headline gives the style's date, its price and the date without it, and every ring stops in the headline year.
- **Requirements:** R1 to R8, R11 to R13.
- **Dependencies:** U6, U7.
- **Files:** `probabilityView.ts`, `src/ui/workbench/pinnedLines.ts`, `whatIfRun.ts`, `railChrome.ts`, `src/ui/ringReading.ts`, `src/ui/dateHero.ts`, `snapshotView.ts`, `src/viz/charts/oddsByStopYearOptions.ts`, `src/ui/copy.ts` and the components that draw them; tests `probabilityView.test.ts`, `pinnedLines.test.ts`, `ringReading.test.ts`, `ruleAnnounce.test.tsx`, `whatIfRun.test.ts`, `styledHeadline.test.ts`; `e2e/rc-screens.spec.ts`.
- **Approach:** steps 1 to 4 are one commit.
  1. Wire the date hosts. The lead, the price and that year's odds without the style are one element, directly under the date; S8 follows it.
  2. Rings at the headline year. Delete the date-route gate in `copyRunFor`, so still-working what-ifs keep their style; no caller is edited. Their tables stay as entered and carry no rule lane (KTD12): in `spendingRuleRuns.test.tsx` the arm on the many-futures run flips and the arm that forbids the lane stays. `planRunOffset` moves to the headline year in the same commit, because Apply must judge the year the ring ran at.
  3. CELL, with RIVAL STYLE in its forms (S18, S22); S27's price, on your plan's half too while a what-if stands beside it, so neither side looks free.
  4. The crown on the odds chart becomes "Date as entered". Its words need a wider label column on a styled plan: 16 rem for today's 13, or "better than 9 in 10" is cut off. *(Since F1, `02554d89f`, council N: the crown is "Date without Guardrails" or "Date without Floor and Ceiling" (`slots.ladderCrownWithout`; on a narrow chart "Date without" over the style's name, whole on its own line). The label column is the plan's style's own: 19 rem wide and 7.5 narrow, narrow below 43 rem, for Guardrails; 22, 8 and 46 for Floor and Ceiling (`ODDS_GUTTER_STYLED`, `probabilityView.ts`). A plan with no style keeps 13, 7.5 and 40.)*
  5. Keep the mark the date arms wait on for the final answer. They wait for it to be gone, so renaming it makes them measure the first, quick answer.
  6. This unit lands one frame red on purpose: the price line pushes `datencguardrails`' Medicare notes past the window, and U13 moves them. Leave that arm to U13; it is not stop condition 3.
- **Test scenarios:**
  - The sweep over every still-working fixture: each host that shows a ruled count or date carries the price its fixture is owed, or none where none is owed. The hosts are the lead, the pinned answer, speech, the failure page, Snapshot's ring card, your plan's ring and each styled what-if's ring; U9 adds Goals' tile, Health Care and the paired Cash Flows file when it turns them over. `dateshort` (neither) and `tablewidest` at 8% (later, even counts) are among the fixtures.
  - Covers AE2, AE3, AE4, AE6, AE7.
  - Never "health costs before Medicare" for the style's own dips.
  - `date` with no style, Floor and Ceiling tried: both rings 9 of 10, the what-if's price, and the line that the date with that style isn't worked out.
  - `dateshort` on one style, the other tried: the no-date form of that line. A kept what-if on the plan's own style with other settings: S18's settings form, never "The date with Guardrails isn't worked out" under a Guardrails date.
  - A same date with even counts (`dip` on Guardrails): Snapshot's card gives the count without the style.
  - A subsidy what-if on `dateguardrails` compares two costs from 2033.
  - A what-if on `datemixed` at defaults is read on the essentials, like your plan's ring.
  - The provisional answer prints the same forms with its tag.
  - The odds chart of `datefixed` with Guardrails: the crown's words are whole.
- **Verification:** AE2 seen on Snapshot, Analysis, Cash Flows and in speech.

**As built (b9-122).** The still-working headline is the style's date on every host, and every ring stops in that year. 284 states of six plans with no style or all retired read word for word and picture for picture as before. Both planted faults redded the sweep. Every sentence before and after, the inventory of each deleted slot's conditions and every frame are in `b9-122-u8\report.txt` in the session folders; the words it had to settle are in the ruling, after U6's.

- **One gate:** `hostReadingFor` is `headlineReadingFor` on both routes, and `copyRunFor` no longer strips a still-working copy. `planRunOffset` is the headline year, so Apply, the tray's line offers and the ring judge one run.
- **One what-if, one table:** a stop-year lever takes the headline's spending track whoever asks (`copyBasesFor`), so Cash Flows' own slot and Probability's draw the same rows.
- **One notes helper:** `notesUnderDate` (`headlineWords.ts`) orders the notes under the date for every host, and keeps the essentials line on a split budget, which the composer does not hand over.
- **The seat of the price:** `intro.priceSeat` is `lead` while working, a line under the date at every width, and `tabs` all retired.
- **Also touched:** `readingCount.ts`, `analysisRuns.ts`, `trayView.ts`, and `RetirementDetails.tsx`: the price line pushed Floor and Ceiling's working chart to 746.8 in the rough market, so it is 244 px high (268 before) and ends at 722.8.
- **Red on purpose:** `datencguardrails`' moved notes, 762.6. U13 moves the last one back.
- **For U13, past 731 today:** Probability's caveat on `datefloorceiling`, 780.0; and with a what-if landed on `dateguardrails`: the style off 743.2, Floor and Ceiling tried 767.2, Guardrails at 6% kept on the right 791.2, the other subsidy rules 847.2; `datefloorceiling` trying Guardrails 828.0. The frame law holds the caveat inside on a landed what-if, so measure each again once the column is trimmed. Planted with S8 at its full length (`b9-122-u8\plant.txt`): Probability 735.5 with the notes joined and the column untrimmed, Confidence's last line 729.7 (1.3 to spare). What to delete, by line: the report's section 8.
- **For U9:** what is false since this unit and still printed, by line: the report's section 9. Snapshot on `date65` at a typed 8% ends at 770.9 until its scope line goes (about 730 after, so U13's smaller gaps are wanted too). If the rule charts' new lead is a line shorter, give Floor and Ceiling's working chart its height back.
- **Not looked at in a browser:** a style not worked out, and Cash Flows' two tables side by side.

### U13. Still working: Probability's column and the frame

- **Goal:** the still-working screens say each fact once and hold his window.
- **Requirements:** R9, R12, R17.
- **Dependencies:** U8.
- **Files:** `probabilityView.ts`, `snapshotView.ts`, `confidenceView.ts` and their components and styles, `src/ui/copy.ts`; tests `probabilityView.test.ts`, `snapshotView.test.ts`, `confidenceView.test.ts`; `e2e/rc-screens.spec.ts`.
- **Approach:**
  1. Plant S8's full form first, on none-with, in Snapshot's card and on Probability and Confidence, with KTD11's fixes in place. Nothing was measured at its present length. If Probability does not hold, S8's cause goes before anything reaches the council: it explains, and is no caveat.
  2. The key column as KTD11 says, with S9, S10 and S11.
  3. The joined notes, Snapshot's gaps and the Medicare note.
- **Test scenarios:**
  - Frames at his window: `dateguardrails`, `datencguardrails` and `datefloorceiling` on Probability, with and without a landed styled what-if; Confidence and Comparisons on the split budget; Retirement Details' spending chart on `dateguardrails` in both markets.
  - The one caption left in the key column names the run-outs and no price twice.
  - "The nearest any year came" never prints on none-with, and names the side without the style elsewhere.
  - The phone's reading order: lead, price, then the rest.
- **Verification:** the seats above on Windows and on CI.

**As built (b9-123).** Probability's key-metric column says each fact once, and nothing on that page passes his window with or without a landed what-if. 284 states of six plans with no style or all retired read word for word and picture for picture as before, and `budgetguardrails` 43 of 43. The before and after of every sentence and frame is in `b9-123-u13\report.txt` in the session folders.

- **One reading:** the block, the four facts and the comparing tabs' "where" line all read `headlineReadingFor`. `ruleDateWords` and its own state machine are gone, with every line and caption it wrote; `planRuleDateKind` and `planRuleDateApart` read the headline's state and give the same answers as before over every fixture.
- **The block's caption** opens on the stop year, the style and your plan, then the run-out clause, the style by name and the pointer to the facts, in every working state. A what-if beside it can hold the same style in the same year, so a count with no owner could be read as either side's. The steady-market half closes fact 3.
- **The facts with no date** are read at the window's last year, headed as S11 says. So `snapshotRuleScope` and `planPlace` no longer treat a missing date as "no facts".
- **No "Not final yet." on the block:** the page's provisional line beside its title says it for everything. The mark `data-rule-date-provisional` stays for the waits.
- **The Medicare note:** with the date read with the style, the last moved note is the column's footnote again.
- **Frames at his window, HEAD to now:** Probability's caveat 719.2 to 568.3 (`dateguardrails`), 780.0 to 568.3 (`datefloorceiling`), and with a what-if landed on `dateguardrails` 847.2 to 696.3 at the worst (the other subsidy rules); `datencguardrails`' moved notes 762.6 to 720.0, the one seat under 12 px to spare. Snapshot's ring card 681.7 to 653.7.
- **For U9, past 731 on Snapshot:** `dateborder~G6` 742.9 (the costs pointer of `ruleScopeSnapshot`'s 'unpriced' form now prints with no date) and `date65~G8` 742.9 (770.9 before). Both sit under Snapshot's page line, which S13 drops while working.

### U9. Still working: the pages that follow the date

- **Goal:** the rule charts, Snapshot's dials, Health Care, Goals and the tray describe the headline's year, and no page still denies the style.
- **Requirements:** R9, R10, R16, R17.
- **Dependencies:** U13.
- **Files:** `snapshotView.ts`, `healthCareView.ts`, `ruleChartView.ts`, `retirementDetailsView.ts`, `src/ui/workbench/tableRun.ts`, `src/ui/screens/profile/blueprintView.ts`, `trayView.ts`, `railChrome.ts`, `ruleScope.ts`, `cashFlowsView.ts`, `comparisonsView.ts`, `analysisRuns.ts`, `src/ui/shell/Shell.tsx`, `src/ui/copy.ts`; their tests, `settingsView.test.ts` and `livingSpendStyle.test.tsx`.
- **Approach:**
  1. The style's lane moves to the headline base (KTD6).
  2. The rule charts take B's RULE CHARTS words (S15 for the dashed line); `planRuleDateApart` goes; the lead gains an arm for no date, which today's `route === 'dated'` check would drop.
  3. The rule charts' stop-year savings and the rough market's caption are re-read at the new year: at 2033 that market's big drop lands in the year work stops.
  4. Snapshot's dials read the lane's steady rows, labelled with their year, with S13 in the same commit.
  5. Health Care reads the same rows, with HEALTH CARE's words and, where S1 asks, the price in the full voice.
  6. Goals' tile prints the composer's lead with the date's odds and, once per stop year, the price in regular weight. Its budget lines start from the headline year. With no date it keeps today's form: the lead, no year, and undated lines.
  7. The tray's stop row reads the headline year, as its line offers do since U8. Its filled Roth years keep the entered year, beside rows drawn there.
  8. KTD7's plan side for a stop-year lever, with STOP LEVER's words and S22. The downloaded file of that pair has no pinned answer above it, so its plan-side line ends with the price in the full voice wherever S1 asks.
  9. S21's lines that say no what-if is read with a rule, the working openings of S23 and the working words of S24. Grep `copy.ts` for every sentence that says no what-if is read with a rule while working; the list in `flows\report.md` is the start, not the end.
- **Test scenarios:**
  - `dateguardrails`: the withdrawal rate reads 7.0% and is labelled 2033; before the lane lands it says it is being worked out, and never 3.0%.
  - A typed 6% start: the tax dial differs from the as-entered one, so it is the style's own.
  - The sweep gains three hosts: Goals' tile, Health Care and the paired file. `dateguardrails` with a lever at 2034: the file names 2033 with its price.
  - Goals: one price where both stop in the same year; no price on an unstyled plan; on `dateshort`, the sentence with no year and no dated line.
  - The rule charts on `dateguardrails` start in 2033, through the real shell; on `datencguardrails` nothing reads as two years; with no date they start in the window's last year and say why.
  - `datemixed` at a typed 4% start: the dials and Health Care carry no essentials-only note, and a lever at 2035 puts both sides of the pair on the full budget.
  - A lever at 2034 on `dateguardrails`: the plan side reads 2033, the what-if 2034, each labelled, and the savings line beside the fan prints nothing.
  - No ruled date: the tray's note and the pair name the window's last year.
- **Verification:** every page read on `dateguardrails`, `datencguardrails` and an unstyled date seed, with U1's crawler; the date seeds match U1's baseline; the Tier 0 hold on the still-working charts (the rider under *A household that chose a spending rule reads Stress Test…*) is met and struck in the same commit.

**As built (b9-124).** The rule charts, Snapshot's dials, Health Care, Goals' stop tile, the tray's stop row and the plan side of a stop-year pair read the headline year, and no page still says a what-if is never read with a spending rule. 284 states of six plans with no style or all retired read word for word and picture for picture as before, and `budgetguardrails` 43 of 43. Every sentence before and after, the inventory and every frame are in `b9-124-u9\report.txt` in the session folders; the words it had to settle are in the ruling, after U13's.

- **One lane, one year:** `tableRunFor` builds the lane with `styleLaneFor(answer, 'headline')`. The Shell asks for it on Retirement Details as before, and on Snapshot and Health Care only where the answer reads the style while someone works. The weekly recorder reads `tableRequestsOn` at the entered base, so nothing it records moved.
- **Each page reads its own run:** the dials and Health Care read the lane's steady rows under the lane's own meta, labelled with their year, and print the waiting words until those rows land. Goals' tile reads the composer over `hostReadingFor`. The pair's plan side is the headline base's own rows only where the two years or tracks differ (`headlineSideFor`), else the table's.
- **Retired with the rule charts' lead:** `planRuleDateApart`, `planRuleDateKind`, `ruleDateElsewhere`, `slots.probabilityRuleDateWhere`, `rdRuleStillWorking`, and every still-working "no what-if is read with a spending rule" line.
- **The lead where the answer is not read with the style** carries why (`enteredWhyOf`, the reading's own `why`). The old second sentence, "The Probability tab reads your date with Guardrails", named a date that does not exist on the essentials' own date or with the style not worked out.
- **The two deciders of a read style agree on every real answer.** `headlineReadingFor` reads a style unread where the engine has no facts at its year, which `stopYears` does not test; but the date search pushes each candidate's curve point and its facts together, and one unread candidate voids the whole rule outcome (`src/engine/dateSearch.ts`), so that branch is defensive.
- **Frames, Windows:** every Snapshot caveat is inside 731; `dateborder~G6` and `date65~G8` went from 742.9 to 670.0. Health Care's price ends at 946.6 and Goals' at 741.6, each in its date's own footnote or tile on a page that scrolls. KTD11 binds the caveat, the rings, their rows and their prices, so neither is a stop. Floor and Ceiling's working chart keeps 244 px: 268 would leave 4.5 px to spare.
- **For U10:** nothing of the odds chart moved; the U9 `dateguardrails` arm in `rc-screens.spec.ts` still holds the odds half.
- **For U11's cold read:** S22 in the tray, "Its spending here is without Guardrails.", under a ring that reads Guardrails in 2036; the rule charts' two new forms where the answer is not read with the style.
- **For U12:** `composeReadings` and `slots.workbenchRailStopsPlan` (`src/ui/workbench/railChrome.ts`) have had only a test reader since before this build.
- **Not looked at in a browser:** a style not worked out; Recommended or a kept what-if with a lever on the right.

### U10. Both curves on Odds by stop year

- **Goal:** the chart shows why the date is where it is, with the style's curve leading.
- **Requirements:** R4, R18.
- **Dependencies:** U9.
- **Files:** `probabilityView.ts`, the odds chart's options under `src/viz/charts/`, `src/ui/copy.ts`, the pair table `back-nine-design` names; `probabilityView.test.ts`, `e2e/rc-screens.spec.ts`.
- **Approach:** M8 and S25. The style's bars are solid with "Your date"; the as-entered ones take the compared plan's hatch with "Date as entered"; the essentials need a third pattern. The price stands in each ruled bar's words; the line under the lead counts as the price above the plot, and one is printed there only where the lead carries none. The style's dips carry S8's line. *(Since U11: the hatched crown reads "Date without Guardrails" or "Date without Floor and Ceiling" (F1, `02554d89f`, council N), and each Guardrails bar's price is the like-for-like form, worked out once per bar (F3, `fab85558c`, council P); U10's "As built" below carries both notes.)*
- **Test scenarios:**
  - Exactly one bar says "your date", at the headline year; none does where the style has no date.
  - `dateguardrails` audits clean for text and marks with all three series.
  - Each ruled bar's spoken words hold its count and a price.
  - No style: the chart's options are unchanged.
- **Verification:** the page scrolls as today's two-series chart does, so height is not a fail. It fails if the text or marks audit reds at his window or on the phone, or if a grayscale look cannot tell the three patterns apart. Then ship the as-entered bars alone with no mark for the style, which U8 already left true, and file the second curve.

**As built (b9-124).** Built whole; the fallback was not needed. Where the answer reads the style while someone works, the style's curve leads in solid bars with "Your date" on the headline year alone, the curve without it is hatched with "Date as entered", and the essentials are dotted; everything else draws as before. The chart's options and words for 104 unstyled and unread plan variants are byte-equal to HEAD's; 284 states of six plans with no style or all retired read word for word and picture for picture as before, and `budgetguardrails` 43 of 43. Every sentence before and after, the measurement and the frames are in `b9-124-u10\report.txt` in the session folders; the words it had to settle are in the ruling, after U9's. *(Since F1, `02554d89f`, council N: the hatched crown reads "Date without Guardrails · 9 of 10" or "Date without Floor and Ceiling · 9 of 10" ("· better than 9 in 10" at the ceiling), on a label column of 19 rem for Guardrails and 22 for Floor and Ceiling at his window; U8's step 4 carries the numbers. Since part A, `ca5a2fdff`, a ceiling year's bar stops at 9, level with a "9 of 10" bar.)*

- **One colour, three patterns:** all three series wear the one series blue, so the pattern and the legend's words tell them apart. Measured on the drawn pixels in grayscale: solid against either pattern by mean luminance and flatness, hatch against dots by the direction of their lines (104 against 1.0). A permanent arm plants the dots as hatch and reds.
- **Each ruled bar's own year:** `headlineReadingFor` carries the style's whole curve with each year's facts (`curve`), and each style bar speaks S25's words with that year's own price through S1's gate per bar. The headline year's bar repeats the price under the lead word for word. A plant handing every bar the headline's facts redded 23 tests. *(Since F3, `fab85558c`, council P amending U10 by name: every Guardrails bar's price is the like-for-like form, worked out once per bar as `OddsColumn.price` ("Stopping in 2033 comes with less spending: about 83 in 100 have a year below plan, 26 of them fall to your essentials, typically for 11 years." on `dateguardrails`), and its spoken sentence, its tooltip and an always-open list under the chart (`data-odds-prices`, named "What each stop year costs with your Guardrails") all read that one value. The date's bar reads the lead's own facts in that form, so it no longer repeats the lead's line word for word; the facts guard stays.)*
- **The price above the plot** prints only where the lead carries none (no date with the style), named by its year. *(Since F3: it is the stop year's own bar price, word for word; where every style bar prints the same odds and the two ends' prices differ, the soonest and the last years' prices both, soonest first (`priceAbovePlot`, `probabilityView.ts`).)*
- **Tooltips break into lines** (64 characters at his window, 38 on a narrow chart): in styled mode the box is as wide as the chart, and the long words ran 360 px past its edge. `docs/landmines.md` holds it.
- **A reading with any year lacking its facts is unread,** as the headline year's already was; the date search pushes every year with its facts or voids the whole outcome, so no real answer moves.
- **Frames:** the chart grows from 919 to 1322 px at his window and from 1451 to 2101 on the phone, and the page scrolls as before. The text and marks audits pass at both sizes with all three series.
- **For U11's cold read:** whether the note naming the patterns reads as one line too many beside the legend; the price over the plot names no style (the lead above it does); a style bar's tooltip runs about 4 lines at his window and 7 on the phone; bars below the line carry a price where S1 asks; "Odds on the essentials alone" for the old "Odds on just the essentials". *(The note's question answered in U11's part A, `ca5a2fdff`: the note says only what the legend cannot, "Dotted bars are the essentials alone, without Guardrails. Paler bars are below the line or don’t hold." (two series: the second sentence alone), and on a narrow chart it sits with the legend above the plot. Since F3 the tooltip opens with no animation and stays open when the pointer moves onto it.)*
- **Not looked at in a browser:** a reader's 20 px font, an aged or provisional styled chart, Floor and Ceiling's own dips, motion on.

### U11. The cold read, the docs and the register

- **Goal:** readers who know nothing of the build answer the ruling's questions right, and every document says what the app does.
- **Requirements:** R9, R17.
- **Dependencies:** U10.
- **Files:** `e2e/caddie-walk.spec.ts`, `docs/caddie/`, `docs/backlog.md`, `docs/roadmap.md`, `docs/plans/rightcapital-map.md`, `docs/plans/6-rightcapital-ui-plan.md`, `docs/plans/features/after-run-out-phase-b-build-spec.md`, `TODO.md`.
- **Approach:**
  1. Walk the ruling's households, one panel run each for `budgetguardrails` and `dateguardrails`, and the short read for the rest, reached by extending the walk's `lower:` target to dates, with or without a typed share (`datesavedrisen` needs none). One reader gets the spoken string alone.
  2. Judge the flips. A fallback word is built in the same unit.
  3. Register: close the Tier 3 entry, the Tier 0 *Still working, a chosen spending rule that moves the date later…* and *A what-if on a plan that is still working shows no rule reading…*. Rewrite the two NEGATIVEs that bar a higher count outside Probability, which this build's price answers. File what *Scope Boundaries* names, the still-working what-if's own rule chart (KTD12), and Social Security on `datemixed` with Guardrails, whose caveat passed his window before this build and still does (772.0 on Comparison, 814.3 on Summary, U3's measure; no arm holds it).
  4. Phase B's plan: U15b's "R23's line unchanged", its Health Care and Snapshot words over runs that now read the style's lane, U16's pair under a lever, its two frame readings and R4's sentence.
- **Test expectation:** none of its own; a fallback word re-points its unit's tests.
- **Verification:** the card is in the cold-read log with each question's answer per household.

**As built (b9-125 to b9-128).** Two cold reads, the chair's ruled list, a fix round in parts A to F3 and five councils are on main, and the card is PILOT-CLEARED. Every reader's report, the four clerk tables, the chair's list, each builder's report (the words before and after, what was not built and why, every frame) and each council's seats are in `b9-125-u11\`, `b9-126-u11\` and `b9-128-council-E2\` in the session folders. The councils' verdicts and red teams are whole in `docs/decisions/spending-rule-council-u11-read.md`, whose own "As built" gives each council's build, departures and filings; the words parts B to D settled are in the ruling, after U10's.

- **The reads.** b9-125's short read: four retired households (`nc`, `offtracktypical` at 4%, `healthgap` at 6%, `surplus` at 5%; rows R1 to R24) and seven still working (`dateshort`, `dateborder` at 6%, `datesavedrisen`, `dateloan` at 4%, `datemixed`, `datencguardrails`, `tablewidest`; rows W1 to W35). b9-126's two full panels, seven seats each: `budgetguardrails` with its saved recommendation (rows B1 to B39) and `dateguardrails` (rows D1 to D34). Part E then gave one spouse seat the saved recommendation on the solver's own pick.
- **The chair's list** (`b9-126-u11\chair-merged.md`, 132 rows): 31 items to BUILD; 8 forks to COUNCIL (C1 to C9, C6 having become BUILD 31 once the engine settled it), sat as four councils; to FILE, two new entries by title, a third only if BUILD 1 waited (it did not), one entry per council fork with none, and riders on 15 open entries; 61 rows LEFT, each with the clerk's reason. The ruling's two flips fired on no household, and `dateguardrails`' own test passed (4 of 4 named 2033 as theirs; 2 of 2 who reached the table named 2035 as its year). Six HOLDS rows held the card: B2, W7 with D10, W11, W16, R4 and D7.
- **Part A (`ca5a2fdff`).** A ceiling year's bar on Odds by stop year stops at 9, level with a "9 of 10" bar, its words unchanged (`oddsBarLength`; its register entry closed). The chart's key says only what the legend cannot: "Dotted bars are the essentials alone, without Guardrails. Paler bars are below the line or don’t hold." (the second sentence alone on two series), above the plot on the phone. Departure: the chair's "Paler bars are below the line." was false on a bar that clears the line but doesn't hold, which is paler too. Summary, Comparison and Details beside a saved strategy say "Your saved strategy’s figures fill in here once the Strategies tab works it out again.", since the record keeps no figures to draw. Not built: the crown without the style did not fit whole in the label column, 244 px at his window (the 16 rem gutter) and 108 on the phone ("Date without Guardrails · better than 9 in 10" needs 282, "Date without Floor and Ceiling · 9 of 10" 251, "Date without Guardrails" on one phone line 152), so it went to council N.
- **Part B (`0477df95e`).** D7: beside your plan, a what-if that moves only the stop year on the same style gives the run-out difference by S6's printed shares, "Both read 9 of 10 with Guardrails; stopping in 2034, about 4 in 100 fewer run out.", and none where the printed shares tie. W11: S8's cause reads "With a later stop, …" where the working years deposit nothing. W16: the tray's lost-discount line names its year, "In these figures, work stops in 2031, the date without your Guardrails.", in place of "already counted in your plan's answer". R4 and W12, Retirement Details' half: "…, over the cut line: a cut is due whatever the market does." Speech: the full price wherever S1 owes one (B5), an unstyled what-if's landing in the cell's words (B6), a working what-if's landing with its stop year (D17), the provisional tag before a provisional answer (D16). The odds key follows the chart's own narrow flag: from 768 to 785 px it had sat under about 2,000 px of bars. Not built: the same swallow beside other levers (a rider on *The TwoFutures even line swallows a lever's harm…*).
- **Part C (`26860d1db`).** R4 all retired: Probability says "At the starting share you typed, it has a cut due in 2026 whatever the market does, and it can’t repair a plan that runs out on a steady market." in place of "It reacts to the markets", after a proof that all retired the start year's check reads one value in every future (16,000 paths on ten households). B4: "…of what Recommended spends…". W5 and D8: "on track: 9 of 10 or better" on the chart, and S9 names the line. W10: S8 opens "A date needs its year and every later one to read 9 of 10 or better." R8 and B16: the survivor spending line ends "…on your own, without Guardrails". W13: the tray says "In the year tables, its spending is without Guardrails." W14, D18 and B28: Snapshot's dials name the style and "the steady market", with a one-line definition under them, and Cash Flows says "One future, in a steady market, with stocks and bonds each at their own middle return every year." B26: the step-down gives both ends ("steps down from about $3,460 to about $2,050") from two new engine keys whose identity line predicts no existing value moves. Stopped on their measures and filed: R4 while working (the futures split: 258 cut, 36 between, 6 raise of 300 on `dateguardrails` at 4%), D13 (the chair's ring caption does not fit inside the ring), B25 (naming the medical takes the handle to 733.7 of 731) and the hold clause's "the line" (no line is drawn all retired; a rider on *Copy forks in his words…*); S9's unstyled twin, outside the item, was filed too.
- **Part D (`f1c4432b3`).** D2: "With spending as entered and work stopping in 2035, your plan holds ~$960,000…" on Comparisons. B10: "Of the futures with at least one of you still living in 2049, at least 1 in 4 have nothing left invested." (departure: the app's own "at least one of you", since the chair's "with one of you still living then" reads as a survivor alone). W26: "Medicare’s extra coverage is a typical figure…" where the note stands apart. W35: `datemixed`'s two notes on the plain charts are one line. B27: "None of the 10% tax bracket is used (its top is $24,800)." on a $0 year. B35: Stress Test's description says where a bar is at 0 of 10 with none drawn, in words (the chair's second choice: a hairline could not carry the cross-hatch that names Combined, so it would mark the bar by colour alone). D21: no "about ~$" in the premiums note. D22: five stopgaps say the build is missing ("The survivor reading isn’t built yet for a plan with someone still working."). Where "No bar here tests stopping at your date with your Guardrails." prints on Stress Test, and on Goals, the page ends on "Every figure on this page uses spending as entered, without Guardrails." with nothing after it.
- **Part E (`94c10e466`).** `?vault=recbudgetguardrails` mints one real full-precision solve of `budgetguardrails` on "Leave more behind" (`grid:bracket-fill:0`, "Low-tax room first", no conversion; solver 27), recorded through the app's own solve path by `scripts/record-dev-solve.mjs` into `src/ui/devSeedsRecordedSolve.ts`, which keeps the fields a saved record keeps, the ranking's ids and a digest of the run's fingerprint, and no dollars, odds or scores; its test reds with the re-record command when the solver version or the household's run moves. The spouse seat's Q5: "I can't tell, and the pages pull me in opposite directions", right against the pages (its rows filed in `a0ac0eb00`).
- **Part F1 (`02554d89f`): council N, and council E's first question.** The crown is "Date without Guardrails" or "Date without Floor and Ceiling", spoken "Stopping in 2035, the date without your Guardrails: about 9 of 10 odds, the first year the odds clear the line and stay above it for every later year.", on the style's own label column (U8's step 4 has the numbers); two fit arms draw the ceiling crown on both styles at REAL and PHONE. On a retired pair whose rings read "Well on track" beside "More than covered", the cell adds "Your plan says “Well on track”, not “More than covered”, because a reading with Guardrails isn’t held to the spending you entered." Probability's figure and range forms of the promise end "After that, once one of you is on your own, a year typically spends about $11,400 on living." (`budgetguardrails`). Council E's second question stopped: its widest past arm wrapped on the Analysis lead and put `datemixed`'s Probability handle 11.6 px past 731, so it went to council E2.
- **Part F2 (`44f40195f`): council G.** Picking a rule chart on Retirement Details (Guardrails from a calculated start, Floor and Ceiling from any) sets the shared future to Rough where that side's rough rows are not refused; a typed start stays Steady. Every rule chart in the rough future opens on "This rough market is one history, not a forecast, and markets can do worse. Probability shows what Guardrails costs across many futures." On a steady market from a calculated start the lead opens on the rule never moving spending there and "this view can’t show what it costs", and the key metrics fold where the lane's facts make the fold true; Floor and Ceiling's steady sentence leads its lead. The Cut and Raise triangles wear an edge in a darker step of their own hue (3.68 and 3.59 to 1), and a stacked Cut and Skipped raise stand apart.
- **Part F1b (`f713074a0`): council E's second question, as council E2 amended it.** "If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds."; arrived, "…your plan penciled stopping around 2026 at about 9 of 10 odds. By the calendar, that’s about now." or "That year has already come and gone."; at the window's edge, "That year, never confirmed, has come and gone." and "That year, never confirmed, is about now.". Built under the pilot's ruling that Snapshot's bound reads the frame: council E's own ahead arm takes `datemixed`'s Snapshot from one line to two (caveat 653.4 to 673.7, inside 731), in frame and not an overflow.
- **Part F3 (`bab4ef73f`, then `fab85558c`): council P.** The probe held its gate on 14 households; the engine adds `yearAbovePlanFutures` and `yearsAbovePlanMedian` to the rule facts. After fact 1, "With your Guardrails, about 17 in 100 futures have a year that spends more than your plan, typically for 10 years." (`budgetguardrails`). The working rival pair's Guardrails half and every Guardrails odds bar take the like-for-like form (KTD9's note), so the pair reads 83 in 100 against Floor and Ceiling's 84 where the cold read took 26 against 84; each bar's price is one `OddsColumn.price` that its tooltip, its spoken sentence and an always-open list under the chart read (U10's "As built" has the words). The tooltip opens with no animation and stays open on contact; the chart's focus ring draws. *(2026-12-18, U12 round 1: the gate does not hold on every plan. Its flatter seat found five households with a typed start where the sentence reads "every future has a year that spends more than your plan" beside a typical share under 100% (`budgetguardrails~G6`, `~G7`, `~G8`, `healthgap~G8`, `borderline~G8`); `8ce3f09ce` holds the sentence there until a council rules, the register's* Fact 1's above-plan sentence where the typical share is under 100%*.)*
- **Moves on plans with no style** (2026-12-18, U12 round 1). Parts A, C, D, F1b and F3 moved words or pictures on plans with no style, each as its ruling says. The list, with each move's ruling, is under stop condition 2, and R16, AE8 and the Definition of Done point to it.
- **Departures from a ruling.** F1 gates council N's clause, as the ruling gates its reserve, on all retired with exactly one side styled: the only other way the words part is outside the styled cell's path and would grow past the reserve. F2 reads "only where that side's rough rows exist" from the lane's rough request, so the opening never depends on timing, and leaves Floor and Ceiling's steady totals unfolded (the ruling asks only its lead). F3 reads "where that form does not apply" as no future at the essentials, or under 1 in 100 there, then gives below-low, then below; and on a plan with no date the line over the plot says its own bar's like-for-like words, the builder's call, flagged. Parts A and D's departures are in their lines above.
- **The councils** (each 7 of 10, executes, no abstentions). P on C1, C3 and C5, E on C2 and C7, N on C4 and C9, G on C8 (b9-127; the Honesty Hawk's veto fired in all four, and each verdict ships none of the shapes it named), and E2 on council E's own overflow clause (b9-128; no veto). P's dissent cannot fire by its letter: F3's probe found the 101% gate beside 34 in 100 below on `dateborder~G6`. G's did not fire on its fit half. Ubuntu, from CI on each push's head: F1 at `92afe360f` (the crown arms left 5 and 12 px at his window, 20 and 7 on the phone), F2 at `15b1a5b53`, F1b at `ae180e527` (the essentials arm one line, handle 722.3) the engine field at `806b5e652` and F3 at `eececb792` (run 50290252469, its crown and essentials readings unchanged), all green; no CI arm logs the open list's height.
- **Filed, not built.** *A Guardrails cut landing in the unfunded run-out year is tallied as a cut…* (P, Tier 4); *On the working rival pair, Guardrails' price says its futures "fall to your essentials" with no level…* (P, Tier 1); *On `nc` with Guardrails the promise never says the rule's own raises cause most of its run-outs — 54 of 60* (E); *On a plan aged past its window, the no-date hero still says "within the next 10 years"…* (E2); *`datemixed`'s Comparisons ACTION ITEMS handle sits at 733.2…*; *Retirement Details opens on Income sources in the steady future…* (G); *Floor and Ceiling's steady view prints its equal totals twice…*; *On the phone a Cut triangle on Retirement Details' check chart reads as touching its bar's tip…*; from parts B to D, *While someone works, a typed starting share can put most futures' first check over the cut line…*, *The date route's ring caption and spoken odds never say what the count counts…*, *The survivor spending line's figure counts the household's out-of-pocket medical…*, *On an unstyled plan with no date, Probability's nearest year says "short of holding all the way through"…* and *Three still-working frames pass his 1440×731 window…*; from the chair, *On a style-only pair, Probability's balance bars are drawn without the style on both halves…* and *Three older charts lean on shade alone…*. Councils P, E and N's own entries are closed as records; G's closed at F2.
- **Owed to the next cold read**, carried on those closed entries: whether the essentials-alone line's year reads as a second stop date, and whether `healthgap~G6` still reads fact 2's colon as the bottom (E); E's dissent's spoken chain; the planted past and now forms beside the aged band (E2's dissent); `surplus`'s style-off pair, which since P's close also carries Snapshot's "cost" framing, and `tablewidest`'s two crowns (N); rough read as a floor or a forecast, now on Comparisons and Savings too (G). Built for his review, as the councils flagged: the 22 rem Floor and Ceiling column (about 96 px of the plot at his window), and the open list over a per-fact table with the exact words of the line over the plot.
- **The card** (`docs/caddie/cold-read-log.md`, `e83d659ec`): PILOT-CLEARED, its six HOLDS rows built (B2 and W7/D10 in part A; W11, W16 and D7 in part B; R4 all retired in part C, its still-working half filed); gap 9's U10 card released with it.
- **Approach items 3 and 4** (checked against the register and Phase B's plan): both done, by `1dd399884` (b9-125). Item 3: closed, kept as records, *Whether the headline, the date and the solver's ranking move to the rule once a household chooses a spending rule*, *Still working, a chosen spending rule that moves the date later says only that it "is later"…* and *A what-if on a plan that is still working shows no rule reading for its own side*; the two NEGATIVEs that barred a count with the style outside Probability rewritten; filed *Still working, a what-if's own spending style gets no rule chart on Retirement Details…*, *A what-if has no date of its own…*, *The survivor count and the hold, room and trim clauses are worked out without the household's spending style…*, *Social Security on `datemixed` with Guardrails put the R13 caveat past the 1440×731 window at U3…* and *Beside a what-if with a stop-year lever, a kept what-if keeps its tables at your plan's entered stop year…*, with riders on the Stress Test and Cash Flows year-view entries. Item 4: Phase B's plan carries dated notes on R23's line, its Health Care and Snapshot words over the style's lane, U16's pair under a lever, R4's pointer and its two frame readings, owed again; since F2 its note on `rdRuleFloorCeilingSteady` says where that sentence now sits. Nothing of either is still owed.

### U12. The whole-file review and `/distill`

- **Goal:** nothing false survives where the pieces meet, and the lessons are kept.
- **Requirements:** all.
- **Dependencies:** U11.
- **Files:** what the review finds.
- **Cut short (2026-12-18, [the finish plan](../finish-plan.md)):** round 1 and its fix round are the whole review. Rounds 2 and 3, the council on fact 1's above-plan sentence (its hold, `8ce3f09ce`, stands as the answer) and a separate `/distill` pass are not run. Round 1's fixes are `7964400f8`, `8ce3f09ce`, `38948020e`, `a2008d254`, `71e8979b4` and the tests `eef04ab22`. The no-style check read 74 plans, 3,472 page views, against the build’s baseline: every changed word is a ruled move (three were missing from stop condition 2’s list and are added there). Seven pages differ in picture alone, words identical, all of it the browser’s rounding: three matched the baseline again on a second read, and the other four, compared pixel by pixel with the old code, differ in 11 to 17 pixels by one step of 255. Results: `finish-plan-step1\` in the session folders. **Approach as planned:** `ultramode-code-review` over every file U1 to U10 touched, an adversary behind each seat and one over its fixes, with the last build's briefs as the pattern. Give one seat the single question "which screen flatters this household?". Then `/distill` over this build's candidates and the ones `TODO.md` holds.
- **Test expectation:** each confirmed finding lands with the test that would have caught it, or a line saying why none would.
- **Verification:** the review's list is closed or filed, and the distill commit exists.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` | the change and what it reaches |
| A copy slot added, changed or deleted | its copyGuard sample; a grep of `src`, `e2e/` and `scripts/` for the old words and names | no reader left behind, since typecheck skips `e2e/` |
| U1 | its message carries `engine identity: predicts none`; the recorder run on three seeds against its own parent | Monday's run still works |
| U5, U6, U8, U13, U9, U10 | the fit arms that read the moved slots (`pnpm verify:fit -g <arm>`, Windows, alone), then the same on CI | the frames |
| After U6 (retired seeds) and U9 (date seeds) | `baseline.mjs` on the tree, then `compare.mjs` against the one baseline (U1) | R16, words and pictures |
| After U10 | `pnpm build`, then `pnpm verify:csp` | the shell under the header |
| A commit that moves a cited line or a doc | `pnpm doc:reanchor` once, last, then `pnpm verify:doc-stats` | citations still resolve |
| After each push | both workflows by full sha | the one full check |

No unit runs `engine:identity` in full, retypes a test count, or runs the whole fit harness.

**Arms each unit turns red.** Found by the readers in the test files and `e2e/rc-screens.spec.ts` (RCS); a unit re-points its own in its own commit, so CI is never the first to say so.

| Unit | Unit tests | Browser arms |
|---|---|---|
| U3 | `confidenceView`, `analysisTabs` (Comparisons), `answerView`, `snapshotView` (the fan's words), `stressView`, `socialSecurityView` | RCS's two Confidence arms that want the basis line once (`datencguardrails`, `dateguardrails`) |
| U4 | `spendingRuleRuns` (Recommended's rows), `probabilityView` (its Recommended row) | RCS's `recbudgetguardrails` row |
| U5 | `probabilityView` (eight retired arms: lead, reserve, "where" clauses, spoken words), `pinnedLines`, `ruleScope`, `ruleAnnounce`, `analysisWhere`, `settingsView`, `livingSpendStyle` | RCS's re-figuring arm on `floorceiling`, which wants the clause hidden while a run is in flight; the two-seed arm on Snapshot's and Cash Flows' page lines |
| U6 | `probabilityView` (rings, rows, reserves, the cell, the hold clause), `analysisTabs`, `analysisWhere`, `confidenceView` | every arm that waits through `awaitLeftRuleLanded`; the difference cell's |
| U8 | `probabilityView`'s date block, `pinnedLines`, `ruleAnnounce`, `whatIfRun`, `spendingRuleRuns` (one arm of two) | `enteredStopYear` (it reads the ring's year as the date as entered: split it in two), the still-working rule-block arms |
| U13 | `probabilityView`, `snapshotView`, `confidenceView` | the frames of *Approach*, the Medicare notes' included |
| U9 | `ruleChartView`, `rdRuleWords`, `blueprintView`, `trayView`, `healthCareView`, `ruleScope`, `cashFlowsView`, `analysisTabs`, `settingsView`, `livingSpendStyle` | the rule charts' lead (two seeds, two sizes); the `dateguardrails` arm on Snapshot's, the odds chart's and Goals' lines |
| U10 | `probabilityView`'s odds arms | the odds half of that `dateguardrails` arm *(since U11: the "U10 · both curves" arms read the key's place at both sizes and, at his window, the ceiling bars level with a 9 (part A, `ca5a2fdff`); they read the crown without the style (F1, `02554d89f`); and the arm at his window reads each style bar's like-for-like price in the open list (F3, `fab85558c`); the odds words are now pinned in `oddsByStopYearOptions.test.ts` and `headlineWords.test.ts` too, and the ceiling crown is read by the "Council N's Q2" arms on `atceiling` at REAL and PHONE)* |

**Tests that would pass silently.** Each reads a plan with no style, or a style whose odds equal the plan's, and must gain a styled case in the unit named:

| Test | Unit |
|---|---|
| `tableBase.test.ts`, `tableRun.test.ts` (no style in any date outcome) | U1, U7 |
| `whatIfRun.test.ts`'s date-route arms, once the gate goes | U8 |
| The stop-line arms of `cashFlowsView`, `mapsView`, `healthCareView`, `socialSecurityView`, `stressView`, `trayView` and `Shell.test.tsx` | U3, U9 |
| `snapshotView.test.ts`'s ring arm and `stressRun.test.ts`'s plan side, which equal `planReadingFor` | U5 |
| `ruleAnnounce.test.tsx`'s failed-run pattern | U5 |
| The browser arm proving `retired` prints nothing of a style: add the style names and "Well on track" | U6 |
| `probabilityView.test.ts`'s date block (one curve for both tracks), and its ban on "That earlier date", a phrase that goes | U8 |
| `planAsEnteredStrips.test.ts`'s subsidy arm, which asks without keeping the style: the plan's health run stops in the ring's year | U7 |
| `Shell.test.tsx`'s Goals tile | U9 |

**Documents each unit amends, in the commit that makes them false.** Where the text is Briggsy's, a dated note, never an edit of his words.

| Unit | Document |
|---|---|
| U3 | `docs/glossary.md`, Stress (Baseline's name) |
| U4 | the spending-style plan's KTD10 (Recommended's display run) |
| U5 | `docs/product.md`: "The recommendation never contradicts the spine answer" in section 2, D1's row and note, R21, and the carried rule that objective and headline are one number; `docs/glossary.md`: both styles, the lexicographic objective, survival vs the floor; the opening of `docs/architecture.md` 7.8; the spending-style plan's R10, R11, R23 and stop condition 4; a dated note heading the lower-count ruling; the comments in `src/ui/ruleScope.ts` and on `planReadingFor` |
| U6 | the spending-style plan's KTD16; a dated note heading the U7-seat ruling |
| U8 | the spending-style plan's R12 and the date half of R10; "on the date route it strips whatever is asked" in `docs/architecture.md` 7.8; section 12's line that a landed what-if's half reads as entered; a dated note heading the U7-date-seat ruling |
| U13 | `docs/architecture.md` 12 (what may pass by scroll), the U7-date-seat ruling's item 2 |
| U9 | R23 again, for the dials, Health Care and Goals; `docs/architecture.md` 7.8's rule lane, its year |

Two existing tests forbid ruled words and are re-pointed, not deleted: the 83-character cap on the tabs' row (U5; the width arm measures it in pixels instead) and the ban on "less spending: about" (U8; it was there to keep a run-out count out of that seat, so it bans that).

---

## Definition of Done

- R1 to R18 are met by units whose tests pass on CI.
- No host prints a ruled reading S1 covers without its price: the sweep is green over every fixture, and both planted faults redded it.
- The frames hold at 1440 by 731 on Windows and ubuntu, and the phone's reading order is checked, for each seat KTD11 names.
- A plan with no style composes the same pages as before the build. *(2026-12-18, U12 round 1: except the U11 fix round's ruled moves, listed with their rulings under stop condition 2.)*
- The cold read is in the log, and each of the ruling's flips is answered.
- Every row of *Documents each unit amends* was amended in its unit's own commit.
- The register entries U9 and U11 name are closed or re-scoped, and each item left out has its entry.
- Phase B's plan agrees with the app.
- No code from an abandoned approach is left in the tree.
- The whole-file review, with an adversary behind each seat and one over its fixes, and `/distill` have run, each leaving its commit.

---

## Appendix

### Each sentence, once

What becomes of every place the surfaces map marks as moving, turning round or unsure. "Stays" rows are listed only where a reader might expect a change.

**Retired**

| Place | Becomes | Unit |
|---|---|---|
| Snapshot's ring and caption | the ruled count and grade | U5 |
| Snapshot's hold clause | goes on a read style; stays where it is unread | U5 |
| Snapshot's page line, every form | SNAPSHOT: basis, price, scope; lower, S23 | U5 |
| Snapshot's dials and fan | stay as entered, covered by the scope line | none |
| The lead, its three forms | LEAD | U5 |
| The lead's hidden reserve | the composer's (KTD10) | U5 |
| The six "where" clauses beside the tabs | the price, or the pointer on a lower count | U5 |
| Your plan's ring; an empty or held left half | its own ruled reading | U6 |
| A what-if's ring; Recommended's ring | its own side's style | U6 |
| Recommended's line | "B9 ranked this without Guardrails." | U4 |
| The rule row, its pending form | "Without Guardrails: …" | U6 |
| The rule row unread, its caption | stay: that ring is as entered | none |
| Captions, both forms | stay; a half that is not your plan's own gets S27's price above a caption that names no cut | U6 |
| Survivor row | stays; its noun is back | none |
| Essentials row | Q6's words; its gate stays, since it is compared with the row above it | U6 |
| Room, hold and trim clauses, the sized trim | Q6 | U6 |
| The clause at 0 of 10 | stays, true both ways | none |
| The difference, even and style-only lines, their reserve | CELL, S18 | U6 |
| The bars, the facts block, the pair's run-outs | stay | none |
| Speech when a style's reading lands | what-ifs keep it; your plan's goes (KTD14) | U5 |
| Confidence's run-out lines and chart title; Comparisons' bold lines | S16 named first, then Q6's pair | U3, U6 |
| Confidence's run-out chart | stays as entered, beside a fan with no twin | none |
| Pointers to "the first row under its ring" or "under its ring", Cash Flows' included | "its ring" (S21) | U6 |
| Cash Flows' pinned answer and its reserve; speech; the failure page | the composer's | U5 |
| Page lines of Cash Flows and Maps, for each pick | S23 | U5 |
| The downloaded file's line | keeps its plain opening | none |
| Social Security's odds and note; Baseline, its tooltip, speech and same-count lines | S15 | U3 |
| Page lines of Stress Test, Social Security, Health Care, Calibration, Tax Strategies | stay, true | none |
| Settings' row and the Living drawer | S24 | U5 |

**Still working**

| Place | Becomes | Unit |
|---|---|---|
| The date sentence on Snapshot, Analysis, Cash Flows, the failure page, speech | DATES | U8 |
| The rings and their captions | the headline year, the ruled count | U8 |
| The ring's essentials note | stays where the headline is the essentials' date, else goes | U8 |
| Snapshot's page line | goes; stays where no ring reads the style (S13) | U9 |
| The two dials | the style's steady rows at the headline year | U9 |
| The fan's mark, notes and empty words | FAN, S14, S17 | U3 |
| The edge note, the dip note | the style's own track; S8, with its price | U8 |
| The note that the essentials land later | stays, on the as-entered pair | none |
| The "where" clauses | go; the unread one stays | U8 |
| A what-if's ring and its line | the headline year or its lever; its row and price, or S20 | U8 |
| The odds line, the "year sooner" line, "the nearest any year came" | goes; goes (S10); S9 | U13 |
| The rule's date block | its line and price go, its caption stays | U13 |
| The facts' heading | stays; S11 with no date | U13 |
| The style-only and difference lines | CELL, RIVAL STYLE | U8 |
| The crown on the odds chart | "Date as entered", then both curves *(since U11's F1, `02554d89f`: "Date without Guardrails" or "Date without Floor and Ceiling")* | U8, U10, U11 |
| Stop lines of Cash Flows, the pair, Maps, the file, Social Security, Stress Test | B's A to D | U3 |
| Savings and the plain charts | name their year; S14 | U3 |
| Essentials-only notes on five pages | stay on the defaults; with a ruled date they lose "your answer's date is figured on that level" | U3 |
| Health Care's stop line, page line and note | HEALTH CARE; its page line goes | U9 |
| The rule charts' lead and stop-year savings | RULE CHARTS | U9 |
| Cash Flows' page line | S23 | U9 |
| The tray's stop row and note | the headline year; S22 | U9 |
| Goals' tile, its calendar years, its page line | the composer's; the headline year, or with no date today's form with no year; goes | U9 |
| Every "no what-if is read with a spending rule" line | S21 | U9, Probability's own in U8 |
| Settings' row and the Living drawer | S24 | U9 |
| "At retirement: the stop year your plan's answer uses…" on Stress Test | names the page's own year where the two differ | U3 |
