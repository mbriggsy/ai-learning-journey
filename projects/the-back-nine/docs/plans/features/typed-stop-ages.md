# A typed retirement age for each of them: the plan

Briggsy's order, 2027-01-01. Each working person can type when they plan to stop: an age, or a month and year ("lets give a month/year option like Jan
2030", his answer the same day). The whole plan then runs, and is graded, at those stops. Below, "ages" means either one, unless it says otherwise.
B9's own earliest year is not shown while the ages are in: "Let's drop it, I can play w/ ages to see different scenarios/confidence levels".
Left blank, today's search runs, byte for byte.

**Built on** `ready/pay-steps-2` (saved shape 52). Every file and function named here is that branch's, not main's. `<records>` is where `TODO.md` says.
**Size:** 6.5 full-speed days. At 13 it stops, and he gets a cut. The cut that works is the part year (U1 and U2): every stop then counts from
January 1, which reads gloomy. **If U1 alone reaches 3 days, stop there and offer it.** U7 is never cut: without it, a what-if would show the plan's own odds
under another name.

## Why it is worth building

- **He can't keep the answer today.** A what-if can try another stop year, but Apply never saves it, and every other page stays at B9's own year.
- **The part year is real money.** B9 has whole years only, so "stop at 63" would drop all pay from January of that year. In the pay-changes
  record ([pay-steps-build-spec.md](pay-steps-build-spec.md)), a whole extra working year moved two test couples by 1.8 and 5.8 futures in 100. A part year moves less.

**One year by hand.** Alex is the only one working, earns $120,000, has a June birthday, and types the age they reach that year. So Alex works
5 months of it. While Alex works, a year costs $72,000. Retired, it costs $90,000. Alex deposits $24,000 a year before tax, the match is $6,000, and
marketplace cover is $1,000 a month with no discount.

| That year, before income tax | If the stop counted from January 1 | By the month, as this plan builds it |
|---|---|---|
| Pay | $0 | $50,000 |
| Own deposits / match | $0 / $0 | $10,000 / $2,500 |
| Payroll tax (7.65%) | $0 | $3,825 |
| The year's costs | $90,000 | $30,000 + $52,500 = $82,500 |
| Cover before 65 | $12,000 | $7,000 (after U1 alone: $12,000) |
| **Drawn from savings** | **$102,000** | **$53,325** (after U1 alone: $58,325), where what is left over from pay is saved |

The five months of pay leave $6,175 after their own costs. A household that did not say it saves that money spends it, so it draws **$59,500** (the review's
fix, T15). Counting from January 1 is then $42,500 too gloomy on the draw, and $12,500 is never deposited.

## What he sees

1. **One card, "Retirement age", on Profile → Income**, for any plan with someone working. First-run setup shows Income, so it is asked there too. Its
   drawer asks each working person once, and they choose how to answer: **Age**, or **Month and year**. Both people are optional, and each can choose a
   different way.
2. **It takes the place of "If one of you works longer".** With the ages blank, the drawer asks that card's questions as today. With two ages in and two
   different stop years, the ages say who works longer and for how long. The drawer then asks only the rest: which job, whether its health plan covers
   both, and when Retirement expenses start.
3. **The card prints what B9 read, whichever way it was typed:** "Alex stops in May 2031, at 63. April is the last month of pay." For a January stop: "Alex
   stops in January 2030, at 61. December 2029 is the last month of pay." Goals' two retirement cards open the same drawer and show the same stop.
4. **The top of the app:** "If you stop when you plan to, your money lasts in 7 of 10 futures", with the outcome word ("Borderline"). The ring, the range,
   the run-out chart and the health pages are all drawn at those ages, however low the odds.
5. **"Odds by stop year" and the what-ifs stay.** The chart's mark sits on the typed stop.

## Decisions

**The age**

- **T1. Two ways to say one thing.** Either way, the month named is the first one with no pay, so months of pay that year = month − 1.
  - **By age:** work stops at that birthday. Stop year = birth year + age, and the month is the birth month (May → 4 months). With no birth month it is
    0 months, and the card says adding the month counts that year's pay.
  - **By month and year:** the stop is what he typed. Jan 2030 → stop year 2030, 0 months. Dec 2030 → 11 months. It needs no birth month, and a later
    edit of a birth date never moves it. The age printed beside it is the one they are in that month. With no birth month, either way, the card
    says "Alex stops in January 2030, the year Alex turns 62".
  - The engine is the same for both: it reads a stop year and months (U1, U2).
- **T2. Both, or neither.** With two people working, the drawer refuses one stop alone. One by age and the other by month is fine. Searching one person's year while the other's is fixed is new
  engine work nobody asked for. Only living people who work are counted.
- **T3. Limits, refused at the box:** the first stop is at most 10 years out (`DATE_OFFSET_WINDOW_TOP`), the stops are at most 20 years apart
  (`LATER_STOP_YEARS_MAX`), and a stop he types is in the plan's first year or later. All three read the stop year, however it was typed. Past year 10 the chart, the what-ifs and the stress bars have no
  reading. An age already passed that he didn't touch never blocks a Save.
- **T4. Saved as one new optional field for each person, `plannedStop`** (shape 53): `{ age }` or `{ year, month }`, never both and never a part of one. It
  keeps what he typed, so the drawer opens the way he left it. Never `retirementAge`: the codec goes on refusing that on a working person. A move to
  retired clears it. (Shape 53 was built as `plannedStopAge` and is not live, so it is changed in place: no version 54.)

**One reader**

- **T5. One function in `src/intake/laterStop.ts` turns ages into stops and months**, and `laterStopFor` answers from it. The order matters:
  1. Each stop = stop year − the plan's first year. A stop before the plan's first year is held at 0, **with 0 months**.
  2. First stop = the smaller. The gap is taken **after** step 1.
  3. Who works longer, and by how much, come from that gap. It counts whole years, by stop year: March 2030 and October 2030 are one stop year, each
     with its own months. Job, pay, cover and start come from the saved `laterStop`, only where it names that person.

  Example: stops in 2031 and 2034, and the plan moves to 2033. The stops are 0 and 1, so the second is still 2034. A gap taken from the raw ages (3) would
  move it to 2036, and the plan would look better than it is.
- **T6. Outside the drawer, nothing is refused; the plan waits.** A birth-year edit, or a spouse back at work, can leave one age blank, break a limit,
  or leave no cover answer for the one who stops last. Each is then a missing fact (`missingRequiredFacts`) that names the Retirement age card, and no run is
  built. A birth-year edit moves a stop typed by age, and leaves one typed by month where it is. Never a default: "same job" and "covers both" are each the rosy guess.
- **T7. A stop year before the plan's first year, after a move to a new one,** runs as stopped on January 1 of the plan's first year, with no pay. COBRA that year is charged at
  the dearer of it and the marketplace, since its 18 months may be over. A rule in `src/intake/sanity.ts` says so over the pages: mark them retired, or
  enter a later stop. Its words name no birthday and no age, since he may have typed neither.
- **T8. Trying ages never loses an answer.** The drawer writes `laterStop` only when it asked its questions, with the gap the ages give, and
  `stopTogether` then goes (the codec refuses both). Where both stop in one year, the saved answers stay as they are, unread. That can only help the
  plan, so where they hold a smaller job or an early start of Retirement expenses, the card and the drawer say they are not counted: "You both stop in
  2030. B9 counts Alex's main pay until December, not the smaller job." and "Your Retirement expenses start when the last of you stops, in December." When he clears the ages,
  the drawer shows the questions with what is saved, before he saves.

**The answer**

- **T9. The search still runs, years 0 to 10**, with the gap and the months fixed: it draws "Odds by stop year". `DateSearchInput` gains the typed first stop
  and the months, so the answer's key moves with them. Without the first stop in it, moving both ages by one year keeps the old answer on screen.
  **With two ages in, the chart says each bar moves both of them by the same number of years.** Unsaid, a later bar reads better than the plan he thinks it shows.
- **T10. The searched year is not in the answer at all.** With ages typed, each track (full, essentials, the style's) comes back as a fourth kind,
  `at-typed-stop`. It has no `offsetYears` and no `grade` of its own, so a page that reads it as a date fails typecheck. `curve` keeps its name. The range
  (`band`) and the run-out and health readings (`atDate`) are always made at the typed stop, on the full budget.
- **T11. `StopYear.found` becomes a field with a new name and three values:** searched, window's last year, typed. `stopYearsOf` gives the typed stop for
  both `entered` and `headline`. `TableMeta.route` gains `typed`, chosen in a switch that must cover every value.
- **T12. One statistic.** X of 10 and the outcome word both come from the one-sided bound the bars and the what-ifs use (`offsetReading`), never the
  plain share a retired plan rounds. One exported function in `confidence.ts` gives the word from that bound and `atDate`'s run-out years, and the typed
  band's state uses it too. With a spending style, X counts the style, and the count without it stands under it, in the retired plan's words (higher,
  same, lower, ceiling).

**The part year in the engine**

- **T13. `retirementAge` in the run stays the stop year's age. A new run-only `stopYearMonths` (1 to 11) says how much of that year is worked.** One helper
  gives the first year with no pay: the stop year + 1 where there are months. **A pay gate missed reads gloomy. A cost, cover or income gate missed reads
  rosy**, so each of those rows has a line in U1's test.

| Reads the first year with no pay (stop + 1) | Goes on reading the stop year |
|---|---|
| `simulate.ts` offsets (`retire`), and so every `t < o.retire` gate; in `validateParams`, the deposits check and the Medicare-income check | `budgetYearZero` and both of its anchors; in `validateParams`, the check that cover before 65 is priced |
| `dateSearch.ts`: the deposit cuts, and `withPayStepsUntil` (a pay cut dated in the stop year must count) | `dateSearch.ts`: `coverEndsAt`, and so Medicare's start; the smaller job's first year |
| `healthcareStreams.ts`: `retireOffset`, Medicare's working-year income | life cover that ends with work |
| `earningsTest.ts`, `solveAnchor.ts`, `conversionLines.ts`: who works that year | `workingYearLedger.ts`: the money picture ends **before** the stop year |
| `stress.ts`: whether a working year's cost is charged | `stress.ts`: the stop year and the last stop |
| `firstRetiredYear` and `nobodyWorks` on the pages | every printed stop year |

  `retireOffsets` in `dateSearch.ts` feeds both columns today, so it splits in two.
- **T14. In the stop year:** pay, deposits, the match, the employer's HSA money and pre-tax premiums are each months/12 of that year's figure.
  - `payByYearOf` returns the pay, so payroll tax, income tax and Medicare's income follow.
  - With a smaller later job, `laterPay` carries the first stopper's months: the main pay and its deposits run to that month, the smaller pay from there.
  - The Social Security earnings test needs two lines of its own. It holds back only from checks for months before the stop (20 CFR 404.435). In the year
    of full retirement age it takes months before that birthday out of the months **worked**, since the pay is already cut to them.
- **T15. The year's cost is split in each future, not once for the plan.** In a year where every living worker is in the year they stop, the cost = months/12 of
  the working-year cost + the rest of the year's retirement spending, at the latest of their months. Otherwise no split. So where the last stopper has
  died, the other one's stop year is still split. Where he chose to start Retirement expenses at the first stop, that year is split at the first stopper's month.
  A budget line that ends or repeats ("for 10 years", "a car every 8 years") is charged whole that year, never by the month: its years count from
  the stop, so a part first year would lose the rest of it for good, which is rosy (found in U1's build).
  The retired part carries what a retired year carries: medical's growth, and the care-home stop. Never reuse `retirementSpending` for it: it
  charges 100%, and its presence already means "expenses start at the first stop" in four other files.
  **What the worked months leave is spent, unless the run carries a saved left over** (the review's fix, the careful side). It joins that year's cost
  (`spentWhileWorking`, `src/engine/taxOverlay.ts`), so it never pays for the months after the stop. Unfixed, it read 1 to 4 futures in 100 too high.
  On the pages it is "Not counted as saved", as in the whole working years before it, never Spending (`78e25b7e6`).
- **T16. Cover before 65 in the stop year is charged by the month only in the plain case:** everyone living is under 65 all that year, nobody is on
  COBRA or cover of their own, and nobody whose cover sets the date has died by then. U2 scales both price lists to the months left. Any other case
  charges the whole year from January, and so does Medicare.
  - **One exception, in U1:** a spouse on their own marketplace plan who could have joined the plan at work gets the discount only for the months after
    the stop (26 U.S.C. 36B(c)(2)(B)). Charged whole from January, they would get it for the working months too, which is rosy.
  - Two people stopping in one year: cover ends at the **earlier** month, since B9 never asked whose plan it is.
  - In that year, with cover of their own in the household, each person's benchmark is held at that person's own premium. Otherwise the worker's whole-year
    benchmark, over a cheaper plan, pays for the other one's: $772 charged where the law's months come to $3,772.
  - Where the one who could have joined the plan at work also turns 65 in that year, the year has no discount: gloomy, and never under the law.

**The rest**

- **T17. What-ifs write ages.** On a plan with ages typed, the stop-year and later-stop levers turn into stops through one function, for the copy and for
  Apply alike, each person's kept the way they typed it (by age: that year's birthday; by month: the same month of that year): first stop = the lever's year, else the plan's; who and gap = the later-stop lever's, else the plan's; "together" = both at the first stop;
  T3's limits hold. So Apply now saves a stop year on such a plan. On a plan with blank ages, Apply still refuses one.
  **Only someone whose stop year the levers move, against the held stop (T5 step 1), gets a new stop.** Anyone else's is left as typed. So a stop already
  passed stays passed, with 0 months: rewritten as December of the plan's first year, it would hand back 11 months of pay nobody typed.
- **T18. The recommendation solves at the typed first stop**, read off the built input, so an age edit marks the old pick out of date at once. The second
  search that asks "does this strategy move your date?" is not sent, and its words are not shown.
- **T19. No pricing-ledger row and no solver version.** No saved plan holds an age, so no saved answer can move.

## The units, in order

Nothing shows until U5, and nothing reaches him until the promote. Paths are under `src/`.

**U1. The part year in the engine: pay and costs (1.5 days; T13 to T15, and T16's exception).** Nothing writes the months yet.
- **Built: `eff4192b2` on `ready/typed-stops`.** U3 sends the months as `DateSearchInput.stopYearMonthsByPerson` (one entry a person, 0 for none), and only
  beside W: the engine refuses them without `workingYearCostReal`. Every row of T13's table has a line in `stopYearMonths.test.ts`.
- Files: `shared/model.ts`, `engine/` (`benefitYear`, `dateSearch`, `simulate`, `earningsTest`, `healthcareStreams`, `workingYearLedger`, `solver/solveAnchor`),
  `intake/conversionLines.ts`, `intake/stress.ts`, `ui/workbench/tableRun.ts`.
- Shown by: the year by hand, line by line, at $12,000 of cover and $58,325 drawn. The first of two stoppers equals the same plan typed today with a pay change and a
  deposit change that year, stopped a year later. A pay cut dated in the stop year. A first stopper whose pay reaches Medicare's surcharge. The last
  stopper dying before the first stop. Someone collecting who stops in the year of full retirement age. Months absent: the same run.
- Owed: a timing against its parent, since it changes the yearly loop ([insight 228](../../insights/README.md)).

**U2. The part year in the engine: cover by the month (0.5; T16).** **Built: `0bfb1c4be`.**
- Files: `engine/healthcareStreams.ts`, the months on `HealthStreamPerson`.
- Shown by: the year by hand, now at $7,000 and $53,325. A year with a discount is never charged less than the law's month-by-month sum. A 65th birthday that
  year, COBRA, and a worker's death before the stop each charge the whole year.

**U3. Saved, read and sent (1; T4 to T9).** **Built: `bb91943d0` (shape 53), `f575f207d` (the floor), `692981342`.** What the next units need to know:
- `src/intake/laterStop.ts` holds it all: `typedStopsFor` (stops and months), `stopAgesOwed` (T6), `laterStopSaved` (the saved answer with the ages' own
  years: every reader but the drawer asks this, never `d.laterStop`).
- The input's keys: `typedFirstStop` (U4 reads the answer there), `stopYearMonthsByPerson`, `stopsPassed`.
- **The month-and-year stop, and T16's benchmark hold, are built too: `e0a73c0c8`.** `plannedStopYear` in `laterStop.ts` gives the calendar year of a stop typed either way.
- **U5 must:** change `factRegistry.ts`'s `plannedStop` row from `notAFact` to `shown('later-stop')`; map `people.i.plannedStop` to its boxes, and not let a
  stop already passed that he didn't touch block its Save (rule `planned-stop-passed`; `checkEdit` refuses a drawer's own fields even where they were there before).

The pattern was the last shape step: `697a412e6`, then its floor commit `6218fc042`.
1. The field, shape 53, its codec check and climb; the floor in the next commit.
2. `familyFields.ts`: a move to retired clears it.
3. T5's reader, and the nine places that read the draft's `laterStop` raw: `profileView`, `railChrome`, `trayView`, `ActionItemsTray`, `WorkingCostDrawer`,
   `AccountDrawer`, `whatIf`, and two in `laterStop.ts`.
4. `missingRequiredFacts` and `ui/missingFactDoors.ts` (T6); `sanity.ts` (T7).
5. `intakeMap.ts`: the typed first stop and the months on `DateSearchInput`. The money picture ends before the typed first stop. With a stop this year,
   the card says there is no full working year to show.
- Shown by: round trip; a frozen version-52 save opens whole; T5's example; both ages moved one year changes the answer's key; each of T6's cases names the card.

**U4. The answer at the typed stop (1; T10 to T12, T18).** **Built: `e2694716f`.** Shown by the real search (`dateSearch.test.ts`, *at a stop they typed*), by
the lead and its rings drawn at 2, 5 and 9 of 10, ten more pages at 5, and nine pages read in a real browser. What the next units need to know:
- A typed track (`at-typed-stop`) holds `atStop` (its own bar at that stop) and `outcomeState` (its word, off its own run-out years). Ask `readAtTypedStop(outcome)`
  (`stopYears.ts`) whether an answer is typed; `StopYear.basis` and `TableMeta.route` say `typed`.
- With a style, the headline's reading is `working` with `state: 'typed'` and `against` (higher, same, lower, ceiling).
- **The words are in, for every page that reads the answer's shape:** the lead (and its arm for a stop already past), the essentials line, "as you plan" wherever
  a page names the stop year, "Your stop" on the odds chart. U6 keeps them or betters them; `atTypedStop` (`styledAnswers.ts`) makes a typed answer for its tests.
- The tray's two false lines are U7's, below.
- A count of "better than 9 of 10" can stand beside "On track" (0.95 to 0.97): both are true.
- The Home and Tax pages were not waited for at the final tier in the browser; U6's walk does that.

**U5. The card and its drawer (1; T1 to T3, T8).** **Built: `757caa11a`.** Seen in a real browser at the laptop's size and the phone's, in first-run setup too.
What the next units need to know:
- `stopWords(d, i)` (`src/ui/screens/profile/stopWords.ts`) says any stop in words, whichever way it was entered: `sentence`, `row`, `work` and `lastPay`. Ask it
  for any line that names a stop's month; `sameYearNotes(d)` gives T8's two lines.
- The drawer is `RetirementAgeDrawer` (`LaterStopDrawers.tsx`); its door is still `later-stop`. Goals' and Blueprint's tiles for someone working open it, with one
  worker too. Goals no longer says B9 finds the date on a typed plan.
- Save refuses a way whose blank boxes still keep a stop entered the other way, and "Clear both stops" is how both are emptied.
- The month box is named "First month with no pay", so January 2030 can't be read as the last month of work.
- `own` names no box in its Save, so a passed stop nobody touched never blocks (`RUNS_ANYWAY`); the build refuses a changed one.
- The plan asked for the fact row, the box mapping and the stepper's target; setup's Complete still never refuses a passed stop (T7).

- Files: `profileView.ts`, `LaterStopDrawers.tsx`, `laterStopFields.ts`, `stepperView.ts` (`targetForField`, `checkStep`), `factRegistry.ts`, `blueprintView.ts`.
- Tests it changes: `laterStopFields.test.tsx` (16 pin the old card), `profileView.test.ts` (the Income list), `factRegistry.test.tsx`, `walkLaws.test.tsx`.
- The way of answering is a two-way choice per person. On a switch, the other way shows the same stop
  only where it can say it exactly (63 with a May birthday ↔ May 2031). Otherwise its boxes open blank, never on the nearest age: January 2030 has no age for
  a May birthday. Until he types in them, switching back shows what he typed. Nothing is saved until Save.
- `familyFields.ts` (`birthYearMoves`): a birth year or month that moves a stop typed by age adds a line before Save, "With this birth date, Alex stops in May
  2031, not May 2029." No line for a stop typed by month. Where that edit puts the stop before the plan's first year, the Save goes
  through (T6) and nothing on screen says so yet: the same notice says it, in T7's words.
- T8's two lines, where both stop in one year over a saved smaller job or early start.
- Shown by: type, change, clear, each way and switching between them; both in one year and apart again; one worker; each refusal under its box; laptop and phone.

**U6. The pages (1).** **Built: `25a2445f5`.** Every page of two new households, `stopscouple` and `stopsone`, was read at the final answer in a real browser, the
printed one too, and the couple's at the phone's size. What U7 and the review need to know:
- `jobOverFrom(d, i)` (`src/intake/laterStop.ts`) is the first year a person's job pays nothing: a change of pay or deposit dated then or later never happens.
  `changeNeverHappens` and `lastToStop` (`stopWords.ts`) say it, and the last one's month.
- On a plan with stops entered, the cash line and Settings' style rows use the retired plan's words: both are true there.
- **Not seen yet in a browser:** a plan with stops entered and a spending style held. Its words have unit tests. Look at it in the walk.
- **For U7:** `analysisRuns.ts` (`cashFlowsRunStopsDated`, "…, your date.") speaks for a what-if whose last stop moved. No typed plan reaches it until U7 writes stops.

Its rows were section 2 of `<records>/b9-sitdown-36/reports/map-screens.md`; what was left of them is `<records>/b9-sitdown-39/u6-map.md`.
- New strings beside the old ones, never a reworded one: about 30 test files quote "your date".
- The lead has an arm for a stop already past. The chart's line from T9. The strip's line on who works longer names the later stop,
  never a count of years (December 2029 and January 2030 would read "1 more year"): "Alex works at the same job until January 2031." It keeps its pay and
  Retirement expenses words, in both of its strings. Blank plans keep today's line.
- One small code change: a pay or deposit change dated after the typed stop says on its row that it never happens.
- Shown by: two new seeds (a couple with two ages and two stop years; one worker at low odds), each page read once plain, and the rows that change with a
  style or a what-if read with one.

**U7. The what-ifs (0.5; T17).** **Built: `28271fdd7`.** Seen in a real browser on both households, before and after Apply, at the laptop's size and the
phone's. What the review needs to know:
- `withStopsMoved` (`src/intake/laterStop.ts`) is T17's one function. `applyBundle` calls it once, after every lever. The stop-year lever still sets the
  run's offset too, and the two must agree.
- `whatIfStops.test.ts` compares the run after Apply with the what-if's, input for input, in nine cases.
- "The same year" leaves the saved `laterStop` in place, unread (T8). `StopsOffer.saved` hands it to the tray's boxes when the years part again.
- With the first stop in the plan's first year, a saved left over is judged on one whole working year, so the odds bar, the what-if and the plan after Apply
  carry the same figure (the review's fix; it was dropped on two of the three).

**The code review, once over the whole branch: done 2027-01-01. Built: `1c13c71fe`.** Fourteen faults, each proven before it was fixed, and five small ones; no
false alarms. What it settled, for whoever reads this code next:
- `firstRetiredYear` is the first year with NO PAY (`TableMeta.noPayFrom`); `lastStopYear` is the year work stops. Every printed stop year reads the second. T13
  asked for this and U1 to U6 never built it on the pages.
- Once the first of two has stopped, the other is on the smaller job they entered: `runAfterFirstStop` (`src/intake/laterStop.ts`), in the run alone, never in the
  saved plan. Marking the first one retired writes it into the plan, and the drawer says so before Save.
- A stop already passed is said as passed on every page (`StopTimes.passed`), with T7's notice over them.
- Seen in a real browser after the fixes: a plan with its first stop passed, one holding Guardrails (worked out, and not), a last stop in December, and the
  warning when someone is marked retired.
- Files: `intake/whatIf.ts`, `ui/workbench/whatIfRun.ts`, `ui/workbench/railChrome.ts`, `ui/screens/retirement/trayView.ts`, `ActionItemsTray.tsx`.
- The tray's words (section 5 of the same map). `trayStopsNote`, `workbenchRailStopNote` and the Apply notes say Apply never saves the year, and B9 finds the date again.
  Both are false on a typed plan. A year picked there keeps each one's own month (by age: the birthday), and the row says so.
- Shown by: one stop passed and only the other moved, with no pay back on the copy or after Apply; both levers in either order give one result; a what-if kept from before the ages; after Apply, the plan reads the same as the copy did.

Then `/ultramode-code-review` once, `/distill`, CI on all six jobs, the walk with a version-52 plan crossing, the promote.

**Around it:** early deaths and pay that changes go live first, so rebase on main when they have. The marketplace-law pass (January 3) and the weekly identity run
(January 4) stop this work on their day. Every engine or `intakeMap` commit carries its `engine identity: predicts none` line.

- **A branch on top of `ready/january-c` reds its browser gates by date alone**, until the marketplace pass moves `verifiedOn`: row 38's stand-in day is 30 days past it, so the app withholds its recommendation ("no ACTIVE Winner card"). Run its CI on a scratch branch with that day at 2027-01-05, in both places the day is typed.
- **The quick check that no blank plan moved:** `<records>/b9-sitdown-37/tools/` (its README; about 20 seconds). It compares all 80 dev households with the engine before U1. It is not the Monday `engine:identity`.

## What must not happen

- Never a searched year on any page of a plan with ages in. Essentials show their odds at the typed stop, with no year of their own.
- Never edit `earnedIncomeReal` to hold a part year: Medicare's income is re-based on it.
- Never a stop year a page works out itself where it has a run. It reads the run's.
- Never a key on a blank plan's input or run: the identity tool tells an absent key from an undefined one.
- Never a name, age, date or figure of his in the repo. Seeds use made-up people.

## Where it still leans

| What | The plan looks |
|---|---|
| Pay stops at the start of the month named, or of the birthday month | worse, by under a month's pay |
| The essentials odds charge the full budget for the rest of the stop year | worse, on that line only |
| Cover and Medicare outside T16's plain case: the whole year | worse |
| A discount in the stop year: a whole year's share of income comes off part of a year's benchmark | worse; $1,447 and $2,342 on two years worked by hand |
| Life cover from a job pays nothing for a death in the stop year; an HSA pays no medical bills that year | worse |
| Someone already collecting, birth month in, who stops in January of the plan's first year: last December's check is not held back | better, by one Social Security check, once (today's search has it too) |
| A what-if that gives a later year to someone whose stop has passed puts both back on their main jobs; "Odds by stop year" keeps the smaller job | better, by 5 to 6 futures in 100, on that what-if only |
| A purchase in the stop year is not taken off what the worked months leave | worse |
| A spending style starts the year after the stop | either, small |
| Yearly bills inside the working-year cost count as months/12 | either, small |

## The documents it changes

Each in the commit that makes it true.

- `docs/product.md`:
  - **R26:** the search still runs. With ages typed, the answer is the reading at the typed stop, not the earliest year that holds.
  - **R27:** two dates become two odds at one stop, the full budget's and the essentials'.
  - **R28:** unchanged. The typed answer is graded the same way, and re-graded when he changes the strategy.
  - **R29:** a plan with ages in leads with its odds at those ages. A blank one still leads with the date.
  - **R31:** in the stop year, pay, deposits and the match run for the months worked.
  - Its opening promise of a date, and the same one at the top of the project `CLAUDE.md`, gain "or the odds at the ages you type".
- `docs/architecture.md` (the saved-shape judgment, and the part year), `docs/glossary.md`, and the landmine that names the saved shape.
- `docs/app-words.md`: "Retirement age" names the card; its two ways are "Age" and "Month and year". Sentences still say "stop working".
- `.claude/skills/back-nine-design/SKILL.md`'s line that forbids asking for a retirement date, and the title of its test in `walkLaws.test.tsx`.
- `docs/plans/rightcapital-map.md`'s row, which says the box exists.

## His calls, with the answer built unless he says otherwise

1. **How a stop is typed: answered.** An age (that birthday), or a month and year.
2. **Both stops or neither: answered.** "we'll both put stops in".
3. **Ten years at most to the first stop.** Recommended: yes. It is as far as B9 looks.

He answered the first two on 2027-01-01. The third he was told that day, and has not answered yet.

**To tell him when it ships:** every count in B9 is in tenths, the bars of "Odds by stop year" too. So moving an age by one year often leaves the count where it
was, though the odds moved a few futures in 100.

## Not here

A day of the month, a stop past 10 years, one age fixed with the other searched, Apply writing ages onto a plan with blank ones, B9's own year shown beside the typed
ones, and the discount worked out month by month in the stop year.
