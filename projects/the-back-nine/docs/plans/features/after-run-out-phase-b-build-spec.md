---
title: The plan's own years after a run-out - Plan
type: feat
date: 2026-12-16
deepened: 2026-12-16
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
origin: docs/plans/features/after-run-out-build-spec.md
execution: code
---

# The plan's own years after a run-out - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it). Phase A is [after-run-out-build-spec.md](after-run-out-build-spec.md); units here number on from its U11, and "Phase A's KTD2" always names that file. **Parked until after version 1 (2026-12-18, [the finish plan](../finish-plan.md)):** U12 to U14 are built and stay. **Built 2026-12-23:** U15a and U15b's Summary, its Income and Expenses drills and the download, plus the later years on Retirement Details' income chart, which this plan did not ask for. The rest of U15b, and U16 to U18, wait; the register's entry on the years after a run-out lists what is open.

---

## Goal Capsule

- **Objective:** A household looking at one future in which its savings run out can read what it lives on in every year after that, to the plan's last year, in its own dollars, whether or not it has chosen a spending style.
- **Means:** the rule charts draw the later years they already hold (KTD1), the engine writes the plan's own later years beside its year table (KTD6, KTD7), and Cash Flows prints them (KTD9).
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` outrank this plan. The key figure's ruling (`docs/decisions/spending-rule-council-u8-key-figure.md`) and the register's ⚑ NEGATIVEs outrank the R-IDs. The R-IDs win on product behavior, the KTDs on mechanism, and a unit overrides neither.
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; the pilot decides a wording fork.
- **The clock:** the Monday `engine:identity` run (2026-12-21, from `755e40bb2`) comes first when due. It reads U14's prediction line if U14 has landed.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. `ledgerRows`, or any other recorded figure of a run as entered, differs with the new field in place. (Two observe-only tests go red on the added key alone; U14 names both and their edit, and that is not this stop.)
  3. A rule chart of 30 or more years cannot keep its required words unclipped, its run-out label whole, or a change of level after the run-out visible on the phone. The pilot picks another seat; never drop years to fit. Marks in neighbouring years overlap there today (a mark is 12 px, a year 7 to 10) and are not a stop.
  4. Retirement Details' pointer, on its own line under the plot (U16), still pushes a first frame past 731 px. Seat it with the notes below the frame.
  5. The cold read still finds a reader counting a long run of short years as a few, or giving the plan's last year as the level of an earlier year after the run-out. Change the drawing, never only the words.

---

## Product Contract

### Summary

Retirement Details' rule charts draw every year past the rule's own run-out, and the sentences that tried to list those years go. The engine gives each single-future year table the years after its run-out: what came in, the tax and premiums still paid, what was left to spend, and what the year fell short by. Cash Flows' Summary, its paired form and its download print those years, under a row of words that says the savings are gone. Maps, Cash Flows' Accounts and Retirement Details' spending chart say where to find them. Four pages lose a clause the new rows would make false. Every other reader of the year rows stays as it is, and *Each reader, once* says why.

### Problem Frame

A single-future table stops at the year the money runs out. On `date` in the rough market that is 2056, while the plan runs to 2059. Cash Flows' last row there prints the $63,000 the year asked for, under "Spending", beside "Runs out". The year paid $57,493, and the next one pays $20,678. No page says either, and Cash Flows never says the plan goes on.

This is not rare. Over 71 dev seeds in two markets, 57 of 142 tables run out and 54 of those have later years: 1 to 26 of them, 7 in the middle. Those years pay 14% to 44% of the living spending the plan asks for, and none pays it in full. 50 of the 54 have no spending style.

On the rule charts the later years are in hand and told in a paragraph. Three rounds reworded it, and a cold reader still took "2 years leave less for living than 2061 does" as "only 2 bad years", where every year from 2035 fell short of the plan.

### Requirements

**The rule charts**

- R1. Where the rule's money runs out in the drawn future, the spending chart draws both sides to the plan's last year, each at what it paid for living.
- R2. The run-out year shows what it paid, and stays marked as the year the money ran out.
- R3. The key figure keeps its totals, both savings facts and the last year's level, and no longer lists years. The last year never stands as the level of them all: a last year that pays nothing is said, and where an earlier year after the run-out pays less, the lowest figure stands beside it.
- R4. A year that leaves nothing for living says why, once.
- R5. Dropped when the plan was read (*Considered and not built*, the last item). The number is not reused.
- R6. The charts' spoken descriptions name the run-out year and the years after it, and each later year speaks its own figures.

**The engine's later years**

- R7. A single-future year table whose money runs out carries, for each later retired year, the year's income by source, its tax, its four premiums, its loan payments owed and paid, the spending the plan asks for, the spending paid, what the year is short by, how much of that is unpaid tax and premiums, and any income left over.
- R8. The run-out year carries its spending paid, its loan paid, what it is short by, how much of that is unpaid tax and premiums, any income left over, and any HSA money left.
- R9. Every existing figure of the run is unchanged, no market draw is added, and a table whose money lasts carries nothing new.
- R10. The later years follow the track the table records: on an essentials-only table they are the essentials pass's.
- R11. A defect in pricing them leaves every funded row in place and is said in words on Cash Flows. The run-out row then prints Spending and "short by" blank, since only the list holds what that year paid, and the words cover that year too.
- R12. A year from the run-out on in which someone still works prints its income and the words that its costs are not worked out, never a figure that leaves a cost out. A run-out that itself falls in a working year follows the same rule.

**Cash Flows and its neighbours**

- R13. Cash Flows' Summary and its download run to the plan's last year. "Spending" means what was paid in every row that prints one, the run-out row included, and what the year is short by has a column of its own beside it. A row of words, held in view at any sideways scroll, stands between the run-out row and the first later year.
- R14. A year that paid nothing toward spending, or nothing toward a loan it owed, prints 0, never a blank.
- R15. A row says in the year's notes what its figures leave out, carry over or could not pay:
  - one-time money dated in or after the run-out year, which is not in the row;
  - a home sale dated in or after the run-out year, whatever it keeps: after the run-out its money and the tax on its gain are both left out (so a sale that keeps little reads too high); in the run-out year itself the tax is in the row and the money is not;
  - a Social Security claim that comes after the run-out, where the claimant is alive to make it and it raises that year's Social Security in the list above the year before's: the years before it read lower than a household that claimed sooner would live on, and the years from it on higher, since a household with no money left might not have waited for the larger check. Said on both stretches, once each;
  - a Medicare surcharge billed on income from the run-out year or before it;
  - a loan payment, or part of one, that went unpaid, and that the tool does not carry it forward;
  - income tax and premiums the year's income did not cover, and that their columns hold what was billed;
  - a first death, in the words a funded year uses.
- R16. One note under the table says what a year after the run-out counts and what it leaves out: what was paid, the tax and premiums as billed, any income left over, which the tool does not carry into the next year, that no Medicaid or low-income Medicare help is counted, and, where there is some, the money still in a health savings account, which the tool stops counting at the run-out.
- R17. The paired form prints each run's run-out year and later years from that run's own list, with the same words and notes, the run named.
- R18. Maps, Cash Flows' Accounts tables and Retirement Details' spending chart each say that Cash Flows' Summary shows the later years, only where the run's list holds some. Retirement Details names the market and the plan to pick there, and says it on a plan whose first retired year runs out too, where it draws no chart.
- R19. No page says a run's year-by-year rows stop at the run-out, since Cash Flows now prints them past it. A page that stops counting there says so of its own figures. Apart from that clause, and Snapshot's line that no income tax was paid in a first year that runs out, every other reader of the year rows prints what it prints today.

**The close**

- R20. A cold read rules on whether a household now finds what a year after the run-out pays, on a plan with no style and on the rule charts.

### Acceptance Examples

- AE1. **Covers R7, R8, R13.** On `date` in the rough market, Cash Flows' 2056 row reads Spending ~57,493 and short by ~5,506. The 2057 row reads Social Security ~27,999, Spending ~20,678 and short by ~42,322. The rows run to 2059. (The page drops cents, it does not round.)
- AE2. **Covers R14, R15.** On the planted `mkt_claims_ahead` household in the rough market, 2031 has no income, $66,000 of spending asked ($4,000 of it medical) and $16,358 of premiums. Spending reads 0 and "short by" ~82,358. Its notes say whose claim starts in 2032, and that ~$16,358 of what it is short by is premiums it was billed and could not pay.
- AE3. **Covers R1, R3.** On `budgetguardrails` saved with a typed 8% start, in the steady market, the spending chart runs from the first year to 2049 with the hatch on 2043. Guardrails ends at about $12,000 and the spending as entered at $51,500. The paragraph still closes on both totals with both savings facts.
- AE4. **Covers R11.** With a fault planted in the later years' pricing, Cash Flows' rows before 2056 are unchanged to the cell, 2056 prints Spending and "short by" blank, and the page says that what 2056 paid, and the years after it, couldn't be worked out.
- AE5. **Covers R10.** On an essentials-only table that runs out, the later years' "asked" is the essentials spending, and a table whose essentials pass lasts carries nothing even where its full pass runs out.

### Scope Boundaries

- The odds, the dates, the solver's ranking, the run-out years and every many-futures figure do not move.
- Premiums are the engine's own below the poverty line. No Medicaid or Medicare low-income help is priced (ruled 2026-12-16, the Tier 1 *The tool counts no Medicaid…*).
- Two neighbours stay their own Tier 0 entries: *A future that runs out before a planned Social Security claim…* and *One-time money and savings deposits dated after…*. R15's notes stand in until each is built.
- No comparison of two runs is widened past a run-out. Retirement Details' comparisons, Comparisons' income tax and Tax Strategies' totals name the years they count, and a wider window would set dollars paid beside dollars asked for.

#### Deferred to Follow-Up Work

U17 files each in the register, unless an entry already holds it.

- A map for each later year, and the plain spending chart drawing them (*Open Questions* 1 and 2).
- Pricing a later year in which someone still works (*Open Questions* 3).
- What a year falls short by, in dollars, on the rule charts (the Tier 0 entry's b9-111 rider, *What a year falls short by is priced nowhere*). The rule lane's lists hold living paid alone, so R4's sentence keeps "what it falls short by isn't worked out here" until a list of unpaid bills rides that lane.
- Social Security's lifetime total past a run-out, where every claim has started by then. The benefits are known, but the page ranks claim ages, so a total there can crown a strategy that ran out waiting.
- Health Care's lifetime premiums, which stop at the run-out. On the retired route they read the many futures, and closing that means pricing the tail in every future of a plan with no style. The still-working route sums the steady market's rows, and U15b makes its headline name the years it counts; summing the later years too waits with the rest. *(amended 2026-12-17, b9-125: the headline plan's U11):* where the answer reads the style, those rows are the style's lane at the headline year (the headline plan's U9), whose later years are the rule's own lists, which hold living paid and no premiums. Its reach is Open Question 3's couple: out of money in 2033, with well over $100,000 of later premiums left out.

#### Considered and not built

- **A medical column for later years.** A budget plan with no style keeps its medical inside its spending, and a column of its own needs a rule for which bill goes unpaid first. "Spending" and "short by" need neither. It changes if the household's medical is ever carried apart on a plan with no style.
- **Rule charts where the rule runs out in the first drawn year.** The page keeps its words. A rule that never reached a second year has almost nothing of its own to draw, and Cash Flows now prints the plan's years. It changes if a cold read of that state finds the words rosy.
- **A new dev seed for the rule charts.** `mortgage` with a style typed in its drawer reaches the state in a browser (U12), and hand-built households reach the rest. It changes if that route cannot show a clipped label.
- **A sentence saying the rule holds its later years at its last level.** `runOutYearPaid` caps them there, so a plan that had cut can draw $38,000 under $62,000 as entered for 13 years on one income (`late_pension` at 6%). No reader has asked why, the gap makes the rule look worse and never rosier, and at $168,000 to $204,000 a year none of 97 planted plans had one (their gaps were Medicare surcharges). It changes if U17's read of `late_pension` finds a reader asking.

### Open Questions

None blocks the build. The pilot's recommended answers are built as written.

1. **Does Maps draw the later years?** Recommended: no. Its words send the reader to Summary, where the figures are. A map for those years needs a node for unpaid bills and its own scrubber rule.
2. **Does Retirement Details' plain spending chart draw them?** Recommended: no, not in this build. A line under it points to Cash Flows. One figure in that line would repeat the paragraph's fault, since later years differ from each other.
3. **Is a later year with someone still working priced now?** Recommended: no. No shipped seed reaches one, but an ordinary household does: `dateshort`'s couple with $150,000 saved runs out in 2033 (steady) or 2032 (rough) and works through 2035. The row prints its income and says in words that its costs are not worked out (R12), so it holds no false figure. U17's entry carries that household, and section 6 of `engine-tables.md`, which lists each missing cost and where it could come from.

### Sources

- The register's Tier 0 *After a future's money runs out, the plan's own year views show nothing…* (`docs/backlog.md`), its riders and ⚑ NEGATIVEs.
- Insights 111, 141, 148, 169, 175, 176, 181, 186, 195, 208, 212 and 218 (`docs/insights/`).
- Outside the repo, machine-local and best effort (this plan governs any disagreement): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-112-phase-b-plan\research\`. `reach.md` counts what later years hold on every seed, `engine-tables.md` traces the table run, `readers.md` takes each reader in turn, `rule-charts.md` covers the charts, and `learnings.md` the landmines and entries. The planted households are in `b9-111-after-run-out-review\build-C\shapes.ts` and `b9-112-fix-build\v.ts` beside it; a test that uses one copies its fields into the repo. The check's measurements are in `b9-114-phase-b-check\probes\`: `architecture\counts.md` (the second run, the arithmetic, the identity arms), `flows\lines.md` (every line the build makes false), and `design\shots\` (the band, the table and the words row, rendered).

---

## Planning Contract

### Key Technical Decisions

**The rule charts**

- KTD1. **The later years extend the two series that are already drawn, and add no new encoding.** The area and the dashed line run on from the lane's own lists: `ruleLivingFromRunOut` for the rule, and for the plan as entered `enteredLivingPaid` where it runs out, else `enteredLivingFromRuleRunOut`. The hatched band divides the years savings paid from the years income alone paid, which is how the as-entered line already works at its round mark. A sixth legend item would cost the phone a row. The later years are never faked as rows: `livingSums`, the fired sentences, the counts and the run-out line all read drawn rows, and the key figure adds the lists itself, so a faked row counts twice. A missing list throws, as `enteredDrawnOf` does today.
- KTD2. **The axis end and the last funded year become two values.** `lastYear` in `guardrailsChart` is the cut for the cut and raise lines, the test for a line that ends later, and the view's `years.through`, the range both option builders read for the axis. Only `years.through` moves to the plan's last year, and the option builders end the axis there, no longer at the band's year. The key figure's end already comes from the lists. The dollar top reads the later figures both futures DRAW as well as their rows, since the council fixed one top per side across both futures; never the asked list of a plan that is itself out of money, which the chart does not draw. No household found draws a later year above its rows, so the top's test is a lane built by hand.
- KTD3. **The run-out year draws its paid figure, over the hatch.** Highcharts already draws the whole series group after the band, so a point in that year's slot shows with no change of order (rendered at both sizes: the pale fill under a blue edge, the hatch standing above it, and the year still reads as marked). Leave the z-order of `ranOutPlotBand` alone: every plain chart shares it, and lowering it runs the gridlines through the hatch. The figure comes from the list, never from the row, whose `livingTaken` is what the year asked for. The band's label takes the side with room, because an early run-out leaves too little to its left.
- KTD4. **The check chart keeps the shared year range, with a blank slot for each later year.** There are no savings to check against, so the page says that once, in print and aloud, with the existing `no-reading` cause in a "from 2043 on" form. The cut and raise lines, and Floor and Ceiling's two limits, stop at the last funded year.
- KTD5. **The paragraph loses its lists and keeps an honest close.**
  - *Goes:* `laterYears`, `ruleLaterWords` and `ruleUnderWords`, in all three forms that use them.
  - *Stays:* the totals, `rdRuleInAll` with both savings facts, the last year on each side, the one-time money sentence, the blank-medical sentence, and `planNothingTo` with its words, which `ruleNothingYears` forms (so that helper stays, for `rulePlanNothingWords` alone). A dashed line at $0 looks like a shortfall, and only those words say the plan has no spending that year.
  - *Keeps a home:* why a year leaves nothing (R4), once, with no years named.
  - *The close:* the key figure's ruling departed from its own text because "in 2058 that is about $42,000" was read as every later year's (its first departure). So the close still needs what the lists carried, without years or counts: both sides' last-year figure, said in words where it is nothing (today only `ruleLaterWords` says that), and the lowest later figure beside it where that prints under the last one ("about $42,000 in 2058, and as little as $0 in the years before it"). All three forms.
  - *Must change, false once drawn:* `rdRuleRanOut`, `rdRuleLimitsRanOut`, the skip words for a raise that meets the run-out, the undrawn form of `rdRuleSurvivorStep`, the limits clause of `rdRuleEnteredOutNote`, and Floor and Ceiling's two "as entered in every year" lines, `rdRuleFloorCeilingSteady` and `rdFloorCeilingNothingMoved` (their test reads funded years alone; `mortgage` with that style, steady, pays $14,615 of $58,500 in its later years under them). The skip words are one constant that also follows a cut and each mark's spoken point. *(amended 2026-12-18, b9-128: the headline plan's U11, part F2, `44f40195f`, council G):* `rdRuleFloorCeilingSteady` now opens the chart's lead, not its notes, and takes `(ranOut, roughShown)`: "On a steady market Floor and Ceiling never moves spending, for any plan, so spending stays as entered in every year and this view can’t show what it costs." (or "until the money runs out"), then its pointer: "The Rough market view shows it at work, and Probability shows what it costs across many futures.", or the Probability half alone where the side's rough market is refused. Its old last sentence, "Probability shows whether your plan lasts.", is gone from it; that pointer (`rdRuleOddsPointer`) now ends the chart's steady metrics.

**The engine**

- KTD6. **The later years ride in `Distribution.ledgerAfterRunOut`, a sibling of `ledgerRows`, never as more rows.** Two reasons decide it. Readers find the end of the money from the last row or from `!ranOut`: with years appended, Retirement Details printed "No year runs out of money in the rough market" over a plan that runs out in 2056. And the identity tool digests all of `ledgerRows` as one arm, so appended rows would leave every funded row unproven. The field has three states a reader can tell apart: absent (the money lasts), the years, or unread with its reason. It is named apart from the rule reading's `afterRunOut` block. Nothing in the engine reads it.
- KTD7. **They come from a second run of the recorded pass, with the tail's sink, inside a catch of its own.** The run the rows come from is untouched, so R9 holds by construction. The second run uses the same inputs as `runEnteredTail` does, with the recorded track's own withdrawals, and refuses a tail whose run-out year or length differs from the rows'. A throw writes the unread state. Passing the sink on the first run was measured identical on 1,400 runs and rejected: a throw there returns `infeasible` and loses the table. The trigger is the last row's `ranOut`, never `depletionYears[0]`, which is the full pass's on an essentials table. The rule lane writes no such field; it has its own lists.
- KTD8. **One arithmetic covers the run-out year and every later retired year.** With M the year's money (its income, plus what savings really gave in the run-out year), S the spending asked, T its tax and P its premiums:
  - short by = the part of S + T + P above M, at least 0
  - spending paid = S less what the year is short by, at least 0
  - income left = the part of M above S + T + P, at least 0

  So M + short by = S + T + P + income left in every row. "Short by" can exceed the spending: then some tax or premium goes unpaid too, and the figure says so instead of hiding it. The run-out year's short by is the sink's `shortfall` less any income above its spending. S holds the medical and the loans on both plan shapes, so neither needs a term. The loan paid, in the run-out year and every later one, is the lesser of the loan owed and the spending paid (A1). The function sits beside `ledgerYearRow` in `simulate.ts`, and a test holds it equal to `runOutYearPaid` fed the same totals, so the two cannot drift. `ledgerYearRow` itself cannot build a later year: its `incomeNotKept` takes no tax off. Two parts the screens need and may not work out ride the list too: the loan owed beside the loan paid, and the unpaid bills, which are the part of "short by" above S. P is the marketplace premium, the Medicare bill and the extras: the income surcharge is already inside the Medicare bill and is never added. The run-out entry also holds the HSA money left, what the account held that year less what it spent, since the row closes it at zero.

**The screens**

- KTD9. **"Spending" on Cash Flows means paid, in every row that prints it.** Funded years pay in full, so the run-out row is today's only exception, and printing its paid figure gives the column one meaning from top to bottom. The alternative, asked-for spending beside a "paid" column, leaves ~63,000 standing in a year that paid ~20,678, which is the reading four seats of six took from the rule chart's dashed line. "Short by" is its own numeric column directly right of Spending, under Expenses, in the Summary and in the Expenses drill: in the band that holds "Short year" it would sit 443 px from the figure it explains, and the phone shows 162. It prints on the run-out row and each later row. That row's loan payments and Income not kept come from the list too, since its own say money went unkept in a year that could not pay its bills (`near_income`, rough, 2040), and its "more came in than this year's spending" note follows the same figure. A figure from the list is always worked out, so it prints with "~" in year 0 too. It is the dollar the Tier 1 *Cash Flows can't print RightCapital's Total inflows and Total outflows…* asked for; that entry stays open on the employer match.
- KTD10. **A later year is its own kind of row in the view, and every column says what it reads there.** The columns read a `LedgerYearRow`; a later year is not one. Each field names its source on a later year or prints blank, and "Spending" and "short by" print a zero as 0, since `tableFigure` blanks a zero that is not a balance. `holds` counts later years, so a column that fills only after the run-out still appears. Income left over prints under Income not kept. `RunRows` carries the list as a required member, so typecheck names every place that builds one (insight 212).
- KTD11. **The row-note machinery never runs on a later year.** It would print the first-death rollover over $0, the "market is steady" line in a future with no savings, and reasons about pay. Later years have their own notes (R15), each built from the household's entries or from the list; the first death is the one sentence they share (`workbenchRowSurvivor`, never the rollover beside it). *(Amended 2026-12-23: `premiumsNote` is gone; each premium has its own column on the Summary, inside Total spent and saved.)*
- KTD12. **The weekly identity run moves exactly two arms per view that runs out:** `+table.<view>.ledgerAfterRunOut` and `table.<view>.$keys`. U14's prediction line names the keys from a probe run first: measured on a prototype, 68 of the 97 keys and 170 arms. Steady, 10 seeds (`offtracktypical`, `failing`, `failingtypical`, `pafailingtypical`, `failingentered`, `failingwidest`, `paofftrackone`, `pafailingone`, `healthgap`, `mortgage`) and 7 plants (`yearfailing`, `yearofftrack`, `yearpafailing`, `yearfailingentered`, `yearpaofftrackone`, `yearfailingwidest`, `yearpafailingone`). Rough, the 47 seeds `reach.md` lists and 21 plants: those 7, with `stale`, `datestale`, `statestale`, `rec`, `recold`, `wyclock`, `yearpa`, `yearrec`, `recpa`, `yearparec`, `yearpaone`, `yearparecone`, `recbudget` and `recbudgetguardrails`. `table.<view>.ledgerRows` must read IDENTICAL on every key, which is the proof of R9. Every other unit predicts none.
- KTD13. **A row of words divides the later years from the years savings paid for.** On the phone "Short year" sits about 1,000 px right of the held Year and Age, so without it 2057 to 2059 read as ordinary years, and on a wide plan the same holds at 1440. One full-width row after the run-out row says the savings ran out that year and the rows below have only their income, and, where HSA money is left, that the HSA still held some. Its words are held at the frame's left edge as the header groups' names are (`GROUP_NAME_HELD`), and it prints only where a later row follows. The "Short year" words stay on each row, because the download has no such row.

### Each reader, once

Verdicts are from `readers.md`, checked at `9f7b28b68`. "Left alone" means its words stay true and complete beside the new years.

| Reader | Decision | Why |
|---|---|---|
| Rule charts, Retirement Details | Draws the years (U12, U13) | KTD1 to KTD5 |
| Cash Flows: Summary and download | Prints the years (U15a, U15b) | Its last row reads rosier than the year was |
| Cash Flows: the paired form | Prints each run's years, with their words and notes (U16) | A blank beside the other run's figures reads as "nothing happened" |
| Cash Flows: Accounts tables | One sentence (U15b) | Every account closes at $0 (an HSA's leftover too: R16's note says so); the table never names the plan's last year |
| Maps | One sentence (U15a, U15b) | It refuses a map and stops; its scrubber keeps its years |
| Retirement Details: spending chart | One pointer on its own line (U16) | The chart about spending names the missing years and gives no size |
| Retirement Details: income and rate charts, both comparisons | Left alone | No draws and no savings to rate; the comparisons name their window |
| Comparisons (`cmpOneRanOut`, `cmpBothRanOut`, income tax) | Left alone | Balances after are $0, and the tax figure names its years |
| Savings (`analysisRanOut`) | Left alone | It reads working years only |
| Social Security (`claimsRanOut`) | One clause reworded (U15b); the total filed | It refuses a total, but gives "its year-by-year rows stop there" as the reason |
| Health Care (`healthRanOut`) | One clause and one headline reworded (U15b); the lifetime figure filed | The same clause. The still-working headline says "over your lifetimes" of a sum that stops at the run-out. The retired route's words already say the figure reads low. *(amended 2026-12-17, b9-125: the headline plan's U11):* while someone works and the answer reads the style, the page sums the style's lane's steady rows at the headline year, not the table's, so its run-out is the rule's; the lane's later years are on the rule charts as living paid, with no premiums, and never on Cash Flows |
| Tax Strategies (`taxStratRanOut`, `taxStratDetailsRanOut`) | One clause reworded in each (U15b) | The same clause: "its rows stop there", where "its" is the strategy. Its totals name the year they stop |
| Snapshot (`snapshotStatNoTaxRetired`, `snapshotStatNoTaxWorking`) | One clause reworded (U15b) | Where the first year runs out it says "there’s no income tax paid to show", beside a Cash Flows row that shows some ($3,648 on `failing`). Everywhere else its tax total names its last year. *(amended 2026-12-17, b9-125: the headline plan's U11):* while someone works and the answer reads the style, the two dials read the style's lane's steady rows at the headline year, labelled with that year, so the run they say ran out is the rule's, not the table Cash Flows prints; the reworded clause must be true of both |
| Calibration | Left alone | Nothing is left to convert |
| Roth line words, the tray's gates, Stress Test | Left alone | True today, and a list beside the rows cannot reach them |

A what-if, a kept one, Recommended, both tax strategies, every claim strategy and the still-working route all build their rows through `tableRequestsOn`, so each gets the list at once. The solver and the date search ask for no rows.

### High-Level Technical Design

```mermaid
flowchart TB
  R[simulate: the recorded pass] --> L[ledgerRows, unchanged]
  L -->|last row ran out| A[the same pass again, with the tail's sink, in its own catch KTD7]
  A -->|ok| Y[ledgerAfterRunOut: run-out year + later years KTD8]
  A -->|throws| U[ledgerAfterRunOut: unread + reason]
  Y --> W[engineProtocol, engineWire, the row slots]
  U --> W
  W --> C[Cash Flows: Summary, download, paired form]
  C -.->|pointed at by| M[Maps, Accounts, Retirement Details' spending line]
  L --> O[every other reader, untouched]
  RL[rule lane: three lists, already built] --> RC[rule charts KTD1]
```

What one row means after this build:

| Row | Spending | Short by | Source |
|---|---|---|---|
| Funded year | paid in full | blank | the ledger row, as today |
| The run-out year | paid | what it could not pay | the list's run-out entry |
| A later retired year | paid, 0 where nothing was left | what its bills were above its income | the list |
| The run-out year or a later one, someone working | blank, with words | blank | the list's marker and that year's income |
| The run-out year, the list unread | blank, with words | blank | the unread state; no later row prints |

### System-Wide Impact

- **Cost.** One more single-path pass on each table run that runs out, under a millisecond measured. No many-futures run is touched.
- **Wire.** One optional field, plain data by structured clone, in `engineProtocol.ts`, `ResolvedWire` and `fromWire`. The transfer-buffer count stays 31.
- **Saved plans.** Nothing is persisted, so there is no schema change, no `ENGINE_PRICING_LEDGER` row and no `SOLVER_CODE_VERSION` bump.
- **A plan with a style.** The tables stay the plan as entered's (`planAsEntered`), with R23's line as it stands since the headline build: it says which run the page draws, and R16's note under the table says a later year is what was paid. The rule's own later years are on the rule charts alone, and the two are never mixed in one row. *(amended 2026-12-17, b9-125: the headline plan's U11):* while someone works the tables run at the entered stop year and the page names it ("In this table, work stops in 2035, the date without your Guardrails." on `dateguardrails`), while the rule charts, Snapshot's two dials and Health Care read the style's own lane at the headline year (`styleLaneFor(answer, 'headline')`, `src/ui/workbench/tableRun.ts`; the headline plan's U9). That lane is the rule's pass: it carries no `ledgerAfterRunOut` (KTD7), and its later years are its own lists, on the rule charts. So on such a plan Cash Flows' later years and the later years behind those three pages are two runs, at two stop years wherever the style's date and the entered one differ.

### Assumptions

- A1. **Loans are paid before other spending, the medical included.** Phase A's A1 pays loans and medical together ahead of living and ranks neither; a loan column needs an order, so this is a new choice, and it is the one that calls the least loan money unpaid. The loan column prints what was paid, and a year that paid less than it owed says so (R15): `early_claims` with its savings raised 10% and a $300,000 mortgage (5.5%, $2,250 a month), rough, never pays $87,650 of it. Where any year has an unpaid part, the loan note under the table drops "until the loan is paid off". Changes if a council rules the order.
- A2. **A later year's benefit and income are as entered.** A claim still ahead keeps its date, and R15's note says so.
- A3. **`mortgage` with Guardrails at a typed 20% start, in the rough market, still draws an early rule run-out** (measured 2026-12-16: 14 years after the run-out year, with a drop at the first death). It was measured with the amount that has to hold at $46,800, six tenths of the seed's $78,000: the seed has no style and no budget, so the arm first picks Guardrails and answers that question, the steps `walkLowerCount` takes in `e2e/caddie-walk.spec.ts`. U12 confirms it before writing its arm; if it has moved, the arm types the share that shows it.

### Alternatives Considered

- **Append the years to `ledgerRows` with a new flag.** Rejected: KTD6.
- **Have each screen work the years out from the rows and the household's income.** Forbidden by the register's ⚑ NEGATIVE, and `keptIncome` is that figure.
- **Draw the later years on every plain chart of Retirement Details.** Rejected for this build: the smallest set that closes the Tier 0 is the page that prints year rows, plus a pointer from the pages that stop early.

### Risks

| Risk | Mitigation |
|---|---|
| No shipped seed's rule runs out, so a green fit run says nothing of U12 and U13 | U12's arm types a style on `mortgage`; the other shapes run through the real engine in unit tests; U17 reads planted households |
| No seed holds a later year of nothing, late money, a late income or bills above income | `shapes.ts` households in U14's, U15a's and U15b's tests; AE2 |
| A false sentence survives outside the touched slot | U13, U15a, U15b and U16 each grep the old slot's words through `src`, `e2e/`, `scripts/` and `docs/` in the same commit (insight 018) |
| `e2e/` is outside typecheck: the walker's `walkLostFuture` passes the paragraph's `later` argument, RC20 compares Maps' scrubber with Summary's rows, and RC6 reads the file's closing lines | each is named in its unit's Files |
| The second year after a run-out can carry a Medicare bill that looks like a mistake ($22,433 after $7,800 on `failingwidest`) | R15's surcharge note |

### Minor points from the read

Each was found by a blind reader and checked. None changes what a unit builds; the answer is here so nobody guesses.

- **U12, tests.** About 25 pinned tests in `ruleChartView.test.ts` change words or ends across U12 and U13. Five hand the composer a run-out lane with no lists and expect a drawing. A lane that ran out always carries both lists, so KTD1's throw stands and those five gain lists; a lane that says nothing about the plan as entered still draws its rows.
- **U12, the check chart.** Where the plan as entered runs out first, the page already says from that year "the rule makes no check". That sentence covers the later years too, so KTD4's does not print beside it.
- **U13, the reason for nothing.** R4's sentence says what the year falls short by "isn't worked out here". From U15b Cash Flows does work it out for the plan as entered, so where that side is out of money too, U16 ends the sentence by naming Cash Flows' "short by". U17 says the rider stays open for the rule's side. *(amended 2026-12-17, b9-125: the headline plan's U11):* that pointer is true only where the rule charts and Cash Flows draw the same run. While someone works the charts start at the headline year and their dashed line is the plan without the style from that year (the headline plan's U9), while Cash Flows' table stops work at the entered year; where the two years or the two spending tracks differ (`headlineSideFor`'s `ownRun`, `src/ui/workbench/tableRun.ts`), Cash Flows' "short by" is another run's, and R4's sentence keeps "isn't worked out here" with no pointer.
- **U15b, comments.** Beside the three it names, these call the run-out row's figures "asked for", and its tax is real: `comparisonsView.ts`, `retirementDetailsView.ts`, `incomeSourcesOptions.ts`, two in `cashFlowsView.ts`, one in `copy.ts` above the Snapshot lines, and `docs/architecture.md` §5's sink paragraph (U14's).
- **U16, the pointer.** Where no chart is drawn, every chart item on Retirement Details prints the same words. The pointer follows them under the Spending item alone.

### Sequencing

U12 → U13 → U14 → U15a → U15b → U16 → U17 → U18. U12 and U13 need nothing from U14, and go first because the register entry's rider orders it. U14 can land before or after a Monday identity run; its prediction line serves whichever run follows.

---

## Implementation Units

### U12. The rule charts draw every year

- **Goal:** where the rule's money runs out, both charts run to the plan's last year and every sentence about where they end is true.
- **Requirements:** R1, R2, R6; KTD1 to KTD4.
- **Dependencies:** none.
- **Files:** `src/ui/screens/retirement/ruleChartView.ts`, `src/viz/charts/ruleChartsOptions.ts`, `src/viz/charts/incomeSourcesOptions.ts`, `src/ui/copy.ts`, `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, the option builders' own tests, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts`, and `e2e/reviewSurface.ts`, which takes the drawer steps the arm shares with `e2e/caddie-walk.spec.ts` (`openDrawerTypedStart`, `saveLivingDrawer`, and A3's two from `walkLowerCount`), since a spec never imports another.
- **Approach:**
  1. Load `back-nine-design` and `dataviz`.
  2. Split the axis end from the last funded year (KTD2), then extend both series from the lists (KTD1, KTD3).
  3. Give the check its blank slots and their sentence, and stop the lines and limits (KTD4).
  4. Change the "ends there" words on KTD5's *must change* list in the same commit, since they are false the moment the years draw. `rdShortRanOut` stays: the plain charts still end there.
  5. Extend the as-entered round mark, its legend item and its note to the shapes where that run-out used to fall past the chart.
  6. Put the run-out year and the years after it in each chart's spoken description, and give each later point its two figures and who is out of money.
- **Execution note:** two commits, each by a fresh builder: steps 1 to 6 with their unit tests and the look in a browser, then the fit arm with the helpers it moves. Look at the drawn chart before writing the arm: a clipped label and crowded marks show only there. On the arm's own household on the phone the label's room is 2 px on either side, so a font on CI can clip it; shorten the label before moving it.
- **Patterns to follow:** `enteredDrawnOf` with `rdRuleEnteredOutNote` (a line that turns to paid at a mark); `ranOutPlotBand`; insight 169 (pin drawn geometry, not options).
- **Test scenarios:**
  - Through the real engine, one household for each shape: the rule out while the plan as entered lasts (`budgetguardrails` at 8%, steady); both out, rule first (the same, rough); both out, entered first; both in one year (`span`); the rule lasting (unchanged from today, point for point); the run-out in the plan's last year. In each, every drawn year from the run-out on equals the lane's list.
  - The run-out in the first drawn year prints today's words and no chart.
  - `mortgage` with Floor and Ceiling, steady: the "as entered in every year" line keeps to the years before the run-out, in print and in the description.
  - The cut and raise lines and the two limits hold no point after the last funded year, with the other future's run longer.
  - A lane built by hand whose later year draws above every row: the dollar top holds it, and is one value across both futures. On `line_grows`, whose asked figure alone is higher, the top does not move.
  - The band's label sits to the right of an early band and to the left of a late one.
  - The check's later years are blank slots, one sentence covers them, and the same words are in its description.
  - Each description names the run-out year; a later point's words carry both sides' figures.
  - Fit arm, `mortgage` with Guardrails typed at 20%, rough, at his window and on the phone: `hcTextAudit` passes on both charts, the band's label is whole, the two charts' year ticks match, and a point is drawn in the plan's last year.
- **Verification:** the unit tests pass; the new arm passes alone on Windows and was seen red with the label's side forced wrong; the charts are seen in a browser at both sizes on the planted 8% household and on the two long ones stop condition 3 is read on, `span` (33 years, with six legend items showing) and `early_claims` (36), planted as `b9-112-fix-build\look.mjs` did. Each commit says `engine identity: predicts none`.

- **As built** (`58e378d56`, `862cba6e8`, 2026-12-16):
  - The later years are one value, `RuleLater`, read once by `ruleLaterOf` and handed to the chart, the check's blank years and the key figure. U13 starts from it. `rdRuleSurvivorStep` lost its undrawn form: the dashed line reaches the plan's last year in every state that prints it.
  - The skip words read "the money ran out the next year, which shows what it paid": with "that year" the sentence could be read as the year before. A run-out in the plan's last year says "In 2049 the rule makes no check", since "from 2049 on" promises more years.
  - Seven fixtures gained lists, not five. `line_grows` cannot fail the top's test (its rows and its ask land on one $100,000 top), so the hand lane alone holds it.
  - A3 holds typed through the drawer: out in 2038, the plan to 2052. The label's least room is 29 px, on the phone; the arm asks for 8, because "whole" alone passed with the label on the wrong side.
  - For U17's read: where both sides run out in one year the round mark covers most of that year's level on the phone, and on `span` the area stands again at full height after six short years. The pair's two year scales sit up to 8 px apart at one age, as they did before.

### U13. The paragraph stops listing years

- **Goal:** the key figure carries totals and reasons, and the drawing carries the years.
- **Requirements:** R3, R4; KTD5.
- **Dependencies:** U12.
- **Files:** `src/ui/copy.ts`, `src/ui/screens/retirement/ruleChartView.ts`, `src/ui/screens/retirement/__tests__/ruleChartView.test.ts`, `src/ui/__tests__/rdRuleWords.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/caddie-walk.spec.ts`, `docs/decisions/spending-rule-council-u8-key-figure.md` (its "As built").
- **Approach:**
  1. Load `back-nine-design`.
  2. Take out the three helpers, and each side's `RuleLaterYears` from the slots that read them. `medicalBlank` and `planNothing`, which ride the same `later` argument on the form where both sides run out, stay.
  3. Place the reason a year leaves nothing, and write the close KTD5 describes in all three forms.
  4. Let the step-down note cover a budget line that ends, or a first death, after either run-out. This closes notes (1) and (2) of the register entry's small list.
- **Test scenarios:**
  - On `early_claims` and `span`, the paragraph names no list of years, gives the reason once, and keeps both totals.
  - The pinned `budgetguardrails` paragraphs, both markets, keep both totals, both savings facts and their close, less the lists.
  - `span`: the close names $42,000 in 2058 with the lowest figure of the years before it. `held_medical` (2042 to 2047 pay nothing): the close says the last year pays nothing, in each form that can hold one. A household whose later years never pay under the last one: no lowest figure.
  - A later year in which the plan has no living spending keeps `planNothingTo`'s words.
  - A budget line ending after the run-out, and a first death after it, each get their step note.
- **Verification:** the unit tests pass; the rule-chart arms pass on Windows alone; the paragraph is read in a browser on the planted households. Then one fresh reader sees the chart and its paragraph on `span` and answers U17's first two questions, so a miss (stop condition 5) shows here and not four units on.

- **As built** (b9-115, 2026-12-17):
  - Each side that ran out hands its slot three facts, `RuleLaterFacts`, read by `laterFacts` from its own run-out year: the lowest figure before the last year, whether any year left nothing, and since when nothing is left where that run reaches the plan's end.
  - **One year is named after all,** against KTD5's "no years": "From 2042 on nothing is left for living." The cold reader of `held_medical` read the chart right (six years of $0) and took "in 2047 nothing is left" for the one bad year. A run that reaches the plan's end is whole in one start year; a list is not.
  - Beside a year of nothing the plan "calls for" its figure, never "has" it: the same reader took it as money one of them would get.
  - A low on one side alone always says whose it is, and where the rule lasts a last year of nothing is said by the plan as entered's name, since the bare sentence would be false of the rule.
  - `rdRuleBudgetLineEnds` gives one year's figure ("so in 2035 … steps down to $41,600"), on the shipped charts too. The first death has a third form, by the rule's name, where the plan as entered still has money and asks for no less.
  - **The read** (two fresh readers, `span` and `held_medical`, one household each): both gave the fifth year after the run-out and the number of years like it as the engine has them, so stop condition 5 is not met. For U17: both said the legend's "Living spending as entered" contradicts the note under it past the round mark, and both were alarmed that the check's bars stand at 100% up to the run-out.

### U14. The engine writes the table's later years

- **Goal:** every single-future table that runs out carries its later years, priced by the engine, with nothing recorded moved.
- **Requirements:** R7 to R12; KTD6 to KTD8, KTD12.
- **Dependencies:** none (built after U13 by *Sequencing*).
- **Files:** `src/shared/model.ts` (the types, each doc sentence true of every kind of year; and `LedgerLoopRow`'s run-out sentence corrected, since only that row's spending, loans and premiums are asked for, while its withdrawals and tax are real), `src/engine/simulate.ts`, `src/engine/engineProtocol.ts`, `src/engine/engineWire.ts`, `src/engine/__tests__/ledgerAfterRunOut.test.ts` (new), `src/engine/__tests__/worker.test.ts` or the wire test its sibling fields use, `src/engine/__tests__/ledgerRows.test.ts`, `src/engine/__tests__/spendingRuleTrack.test.ts`, `docs/architecture.md` (§5, §7.1 and §7.8, in the same commit).
- **Approach:**
  1. Write the second run and its catch (KTD7) right after the rows are joined, for the full and essentials tracks.
  2. Form the run-out year's figures and each later year's (KTD8). Join each later year to its own `ledgerCash` entry by `t`. Who is alive comes from the run's death years.
  3. A walked working year becomes a marker with that year's income and no cost figure. A run-out that itself falls in a working year gets the marker too, so the screen can leave that row's asked-for spending out (R12).
  4. Carry the field over the wire. Screens read it from U15a on.
  5. Two observe-only tests compare a run that carries the field with one that does not: "leaves every other output byte-identical" in `ledgerRows.test.ts` and "observe-only: every other field of the lane…" in `spendingRuleTrack.test.ts`. Each takes `ledgerAfterRunOut` out of the compared object, as it already does `ledgerRows`, and asserts it is there.
- **Execution note:** write each fixture's figures by hand from the published sources before running the engine on it.
- **Patterns to follow:** `runEnteredTail` and `checkedRunOutTail`; `runOutTail.test.ts` for hand-priced years; `enteredLivingPaid` end to end for the wire; the dime rounding (POMS RS 00615.101) and the constants gate's rule on figures in tests.
- **Test scenarios:**
  - *The hand household:* a couple of 65 and over on a budget, with Social Security, a taxable pension large enough that tax is above $0, held medical, a loan that outlives the run-out, and a first death three or more years after it. Income differs across the two years Medicare looks back over. Worked by hand: the run-out year, the first year after, the first one-person year, and the year the single surcharge thresholds first bill. Income, tax, premiums, loan, asked, paid and short by each match.
  - *Bills above income* (`mkt_claims_ahead`, 2031): spending paid is 0, short by is the whole spending plus the unpaid premiums, and the unpaid bills are those premiums.
  - *An unpaid loan* (A1's household, rough): the run-out year, 2031, and 2032 to 2035 owe a payment and pay 0, and 2036 pays part.
  - *Paid in full* (`late_pension` from 2036, once its pension and both claims are in): short by is 0 and the income left is what remains after tax and premiums. 2035, the pension's first year, is still short.
  - *State tax* (`nc_pension_rent`): a later year's tax is its tail entry's federal and state parts together.
  - *No budget:* the same arithmetic where the one spending figure holds the medical.
  - The balance in KTD8 holds to the cent in the run-out year on every dev seed that runs out in either market, where "short by" comes from the engine's own shortfall. (In a later year it holds by definition; the hand household is the check there.)
  - On the styled seeds, spending paid less medical and loans equals `enteredLivingPaid`, in the years living paid is above 0.
  - Covers AE5. An essentials-track table that runs out carries the essentials' asked figure; one whose full pass alone runs out carries no field.
  - A run-out in the plan's last year: the run-out entry and no later year. A table that lasts: no key at all.
  - A working year after a run-out (`dateshort` at 5% of its balances): the marker, the year's income, no cost figure; the first retired year after it is priced.
  - Covers AE4, engine half. A fault planted in the second run alone: `ledgerRows` unchanged, the unread state with its reason. A second run that ends in another year: the same.
  - The wire round trip carries both states, each copied figure distinct and above 0.
- **Verification:** the tests pass and were seen red first. `reach.md`'s probe, rerun against a frozen copy of the commit before, shows every result equal once the new field is taken out, on all 142 lanes. The commit's prediction line is KTD12's, with its keys; `b9-114-phase-b-check\probes\architecture\identity.mts` counts them over the seeds and the aged plants.

- **As built** (b9-115, 2026-12-17; `87558370e`, and the commit after it):
  - The field is `LedgerAfterRunOut` (`src/shared/model.ts`): `{ years }` or `{ unread: true, reason }`. A year's `kind` is `run-out`, `retired` or `working`. Its tax is `taxBilled`, never "paid"; `unpaidBills` is the part of `shortBy` above the spending; `loanOwed` and `loanPaid` are always there, 0 where no loan is charged.
  - **The run-out entry copies no income, tax or premium:** they are on the last ledger row. A screen that prints the run-out row joins the two.
  - A run-out in a working year is a `working` entry with one thing more, `hsaLeft`, so R16's note and KTD13's words have it to read. A later year carries no such key.
  - A later year with pay that is not held to salary reads unread. The app builds no such run.
  - `_ledgerAfterRunOutPlant` (`'throw'` or `'other-year'`, test only) reaches the second run alone, and `planAsEntered` keeps it, so U15a and U15b can use it for AE4's screen half.
  - Every hand figure agreed with the engine on its first run. The count is KTD12's: 68 of 97 keys, 170 arms.

### U15a. The run-out row says what the year paid

- **Goal:** the list reaches Cash Flows, and the row the money runs out in prints what was paid and what it was short by.
- **Requirements:** R8, R11, R12 for that row, R13's second half, R14; KTD9, KTD10's carrying half.
- **Dependencies:** U14.
- **Files:** `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/workbench/whatIfRun.ts`, `src/ui/workbench/tableRun.ts`, `src/ui/workbench/yearTableChrome.ts`, `src/ui/shell/Shell.tsx`, `src/ui/screens/retirement/mapsView.ts`, `src/ui/copy.ts`, `src/ui/screens/retirement/__tests__/cashFlowsView.test.ts`, `src/ui/screens/retirement/__tests__/mapsView.test.ts`, `src/ui/workbench/__tests__/yearTableChrome.test.ts`, `src/ui/__tests__/copyGuard.test.ts`, and the dozen test files that build a run by hand, which typecheck names.
- **Approach:**
  1. Load `back-nine-design`.
  2. Carry the list from each delivery site to `RunRows` as a required member.
  3. Print the run-out row's four figures from the list, each with "~" in every year: Spending, "short by" in its new column beside it, loan payments and Income not kept. The "more came in than this year's spending" note on that row follows the list's figure, so it does not print at 0. `workbenchApproxNote` says only pay shows as entered where the first year runs out.
  4. Where someone works in that year, or the list is unread, print Spending, "short by", loan payments and Income not kept blank with their words (R11, R12), on the page and in the file, and no note that more came in.
  5. Reword Maps' run-out line in this commit: "That year's figures hold what the year asked for" contradicts a Summary that prints what was paid. It says the year has no map and the Summary shows what it paid; where step 4 leaves that blank, it says only that the year has no map.
- **Patterns to follow:** `tableFigure`'s balance flag for a printed zero.
- **Test scenarios:**
  - Covers AE1's first row. `date` rough through the real engine.
  - `near_income` rough, 2040: short by ~5,842, Income not kept blank, and no note that more came in.
  - `failing`, 2026: Spending reads ~71,546 with its mark, and the note under the table speaks of pay alone.
  - A run-out in a working year (`dateshort` at 5% of its balances): income and the words, Spending and short by blank.
  - Covers AE4, page half. The unread state, as AE4 has it, on the page and in the file.
  - A1's household, rough, 2031: the loan column reads 0 beside a Spending of 0.
  - The existing tests of runs that last pass with no assertion edited beyond the new member.
- **Verification:** the unit tests pass; the page is seen in a browser at both sizes on `date` rough and `failing`. `engine identity: predicts none`.

### U15b. Cash Flows prints the later years

- **Goal:** the Summary and its download run to the plan's last year, and no page says they stop.
- **Requirements:** R7, R12 to R16, R18 for Maps and Accounts, R19; KTD10, KTD11, KTD13.
- **Dependencies:** U15a.
- **Files:** `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/screens/retirement/CashFlows.tsx`, `src/ui/kit/DataTable.tsx` with its test, `src/ui/workbench/tableRun.ts` (the claim and one-time years R15 reads, which `TableMeta` does not carry), `src/ui/screens/retirement/mapsView.ts`, `src/ui/copy.ts`, the `__tests__` files of those and of the reworded pages (`socialSecurityView.test.ts`, `healthCareView.test.ts`, `taxRunsView.test.ts`, the Snapshot view's), `src/ui/screens/retirement/healthCareView.ts`, `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts` (RC6, and RC20's `retired` rough arm, which takes the run-out year from the Summary's last row and must take it from the row marked as running out). Three comments say a run-out row is "asked for, never paid": `snapshotView.ts`, and the headers of `analysisRuns.ts` and `mapsView.ts`.
- **Execution note:** three commits. Step 2 alone, whose words are true before the rows print as well as after; then steps 3 to 6; then step 7.
- **Approach:**
  1. Load `back-nine-design`.
  2. Reword the lines on other pages that say a run's rows stop. No figure or window moves:
     - the clause R19 names in `claimsRanOut`, `healthRanOut`, the three forms of `taxStratRanOut` and `taxStratDetailsRanOut`, so the stop is that page's count;
     - Snapshot's two lines, so they say there is no full year of income tax to add up;
     - Health Care's still-working headline (both forms), so it names the years it counts where the steady market runs out;
     - *(amended 2026-12-17, b9-125: the headline plan's U11):* while someone works and the answer reads the style, Snapshot's dials and Health Care read the style's lane at the headline year, not the table (the headline plan's U9). Each reworded line is true over the lane's rows as well as the table's, and none on those two pages points to Cash Flows for the later years of the run it reads, since Cash Flows prints the plan as entered's at the entered year;
  3. Give each Summary field its later-year source (KTD10), a working year's blanks and words included.
  4. Add the row of words (KTD13).
  5. Word the "Short year" column so it is true of the run-out row, a later row and a working one. These are new slots: `cashFlowsShortYear` is also the end mark of Maps' and Calibration's scrubbers.
  6. Add the pointer to Maps' line and give the Accounts tables theirs, each only where the list holds later years.
  7. Write the notes, each with its page and file form:
     - late one-time money, and the home sale, from the household's own items (`oneTimeYearsOf` drops an item that keeps $0, so it cannot serve here);
     - the claim, on its two stretches;
     - the Medicare surcharge;
     - the unpaid loan, with the loan note's change (A1);
     - the unpaid tax and premiums;
     - the first death;
     - the table note (R16), which adapts `slots.settingsSpendRuleAfterRunOut`, a text only a plan with a style can read today.
- **Patterns to follow:** `workbenchNoteThrough` for a note that holds in a run of years; `roughCaption` and R23's line unchanged, as they stand since the headline build *(amended 2026-12-17, b9-125: the headline plan's U11):* Cash Flows' line leaves the pinned answer out of the figures it speaks of (S23; `cashFlowsRuleScope`, `src/ui/ruleScope.ts`), and while someone works the page names the entered stop year it draws.
- **Test scenarios:**
  - Covers AE1. `date` rough through the real engine: the rows and figures AE1 gives, the row of words between 2056 and 2057, and the last row the plan's last year.
  - Covers AE2. `mkt_claims_ahead`: Spending prints "0", short by holds its figure, and both notes print. A year after both claims carries the claim note's other half.
  - `gift_late`: the year the money is dated says it is left out, and no later cell shows it. The same household with a 2041 home sale that keeps $0: its note prints and says the tax is left out. `homesale` at 27% of its balances with the sale moved to its run-out year, 2032: the note says the tax is in the row and the money is not.
  - A household with HSA money left (`tablewidest` at 30% of its balances): the row of words and the table note both say so.
  - `failingwidest`: 2028 carries the surcharge note and 2029 does not.
  - `healthgap` rough: 26 later rows, a dash for the age of someone who has died, marketplace premiums in the Expenses drill for 2049 and 2050, the first death's sentence once and no rollover line, and no claim note, since the claim still ahead adds nothing to the survivor's check.
  - A1's household: 2032 to 2035 print a loan of 0 with the unpaid note, and the loan note no longer says "until the loan is paid off".
  - `line_ends_after_out`: 2041's income left prints under Income not kept.
  - A later working year (`dateshort` at 5% of its balances) prints income and the words; the first retired row after it prints its figures.
  - `mortgage` rough: the premium line names the same years and amounts as before, its highest limited to the years before the run-out.
  - The last year runs out (`steer` rough): no row of words, no pointer and no table note.
  - The reworded slots print their new clause with the same names, years and totals as before, and Health Care's headline on `dateshort` with $150,000 saved names 2026 through 2033. The suites of Comparisons, Savings, Calibration, the Roth line words and the tray pass with no assertion edited.
  - The download holds exactly the shown cells, without the row of words, and closes on the new note.
  - Fit arm RC6 on `retired` and `tablewidest`, rough: no sideways page scroll, the lead columns held, the row of words in view with the frame unscrolled and at the Spending column, and the last row the plan's last year.
- **Verification:** the unit tests pass; RC6's arms and RC20's changed one pass on Windows alone; the page is seen in a browser at both sizes on `healthgap`, `failing` and `mortgage`, rough. `engine identity: predicts none`.

### U16. The paired form, and Retirement Details' pointer

- **Goal:** two runs read side by side past either's run-out, and Retirement Details says where its missing years are.
- **Requirements:** R17, R18; R11 to R16 and KTD9 on the paired form.
- **Dependencies:** U15b.
- **Files:** `src/ui/workbench/railChrome.ts`, `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/screens/retirement/analysisRuns.ts` (`gateSides` copies a run's fields by name into a `ReadySide`, so the list stops there until it is added), `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/screens/retirement/RetirementDetails.tsx`, `src/ui/copy.ts`, their `__tests__` files (`railChrome.test.ts`, `cashFlowsView.test.ts`, `analysisTabs.test.ts`, `ruleChartView.test.ts`), `src/ui/__tests__/copyGuard.test.ts`, `e2e/rc-screens.spec.ts` (RC6's pair, RC17).
- **Approach:**
  1. Load `back-nine-design`.
  2. Fill each run's run-out year and later years in the pair from its own list. Where either run runs out, the pair gains the Spending and "short by" columns, since without them its later rows could show only tax and a $0 total. *(amended 2026-12-17, b9-125: the headline plan's U11):* while someone works, where the answer reads the style and the what-if holds a stop-year lever, your plan's side of the pair is the headline base's own rows, as entered, wherever the two years or the two spending tracks differ (`headlineSideFor`, `src/ui/workbench/tableRun.ts`; the headline plan's KTD7 and U9's STOP LEVER), and the table's elsewhere. That side's run-out year and later years come from that side's own run's list, never from the table's at the entered year: the two runs stop work in different years and can run out in different years. Its run is built through `tableRequestsOn`, so it carries the list; carry it through `gateSides` with the rest. Test it on a styled plan with a lever whose plan side runs out.
  3. Give the pair the words that make those rows readable: the row of words after each run's run-out year with the run named (one row where both run out in one year), the R15 notes, the R11 and R12 words named by run as `workbenchPairRanOut` is, and R16's note once. The paired branch passes `tableNotes: []` today.
  4. Add the pointer on the spending chart alone, on its own line under the plot, where the list holds later years. It names the market to pick on Cash Flows, which keeps its own choice and opens on steady, and for a what-if the plan to pick. Where the first retired year runs out there is no chart, only `analysisRanOut`'s words: the pointer follows those, added by this page and not inside that shared slot.
- **Test scenarios:**
  - A pair where one run runs out and the other lasts: the first run's run-out row prints what was paid, its later rows print its own list's figures, and the other's are unchanged.
  - A pair with `gift_late` on one side: its note prints with the run named. A pair with one list unread: the words name that run.
  - The existing `railChrome` and paired tests of runs that last pass with no assertion edited.
  - Retirement Details on `date` rough: the spending chart carries the pointer, naming the rough market; the income and rate charts do not. The same on a what-if, naming it. On `failing`, steady, the words in place of the chart carry it. On `steer` rough, which runs out in its last year, and on an unread list, none does.
- **Verification:** the unit tests pass. The spending chart's first frame on `date`, `datesplit`, `dateshort`, `datesavedrisen`, `dateguardrails` and `datefloorceiling`, rough, ends at 731 px or higher up the page on Windows, or takes stop condition 4's seat (a static render put `dateshort` at 720.8 with the line under the plot, and at 740.6 with it beside the plot). *(amended 2026-12-17, b9-125: the headline plan's U11):* that render was taken before the headline build. The 720.8 and 740.6 are `dateshort`'s, a plan with no style, which this build does not change (its R16; the 284 page states read after each of its U8, U13, U9 and U10); but since its U8 the build puts a line under the date on every tab of a still-working plan whose answer reads the style and has a date (the price where S1 owes one, then that year's odds without the style; 24.3 px at his window, `docs/architecture.md` §12), on `dateguardrails` and `datefloorceiling` among these, whose frames no report has read. Read the styled seeds' frames when U16 is built. RC6's and RC17's changed arms pass on Windows alone.

### U17. The cold read, the docs and the register

- **Goal:** a read rules on R20, and every doc that describes these years is true.
- **Requirements:** R20.
- **Dependencies:** U12 to U16.
- **Files:** `e2e/caddie-walk.spec.ts`, `docs/caddie/cold-read-log.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/backlog.md`, `docs/landmines.md`, `docs/glossary.md`, `docs/plans/6-rightcapital-ui-plan.md` (RC20's ran-out bullet), `docs/plans/features/after-run-out-build-spec.md` (its Phase B section).
- **Approach:**
  1. Walk Cash Flows on `date`, `healthgap`, `failing` and `mortgage`, rough, with one download, and the rule charts on the planted 8% household, `late_pension` and `span`. The last two are planted from outside the repo, as `b9-112-fix-build\look.mjs` did.
  2. The question for the readers: what does this household live on in the fifth year after the money is gone, how many years are like it, and are its savings ever back? On `late_pension`, also whether a reader asks why Guardrails' later years pay less on the same income. Score the fifth-year answer on `span` and `late_pension` against the engine's figure for that year.
  3. Close the Tier 0 entry with its NEGATIVEs kept, or name what still holds it. Close the Tier 2 cut-mark entry's spoken half. Strike the short-year half of the totals entry. File the deferred items. Correct the open count.
  4. Sweep the sentences this build made false, from section 4 of `learnings.md`.
- **Test expectation:** none -- docs and a read.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its states and the answers to step 2's questions.

### U18. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U17.
- **Files:** none planned; fixes land where they fall.
- **Approach:** the whole-file review of every file U12 to U16 touched: blind seats with an adversary behind each, every finding checked against the source before it is acted on, then one adversary over the fixes. The briefs to copy are `COMMON.md` and `VERIFY.md` in `b9-111-after-run-out-review\` and `BRIEF.md` in `b9-112-fix-adversary\`, outside the repo. Then `/distill`.
- **Test expectation:** none -- the review's fixes carry their own tests.
- **Verification:** each seat's findings and verdicts are in the record folder; `/distill` leaves its commit.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` | the change and what it reaches |
| With U14 | also the constants gate, `ledgerRows.test.ts`, `pricingWitness.test.ts`, `importCycles.test.ts`, `runOutTail.test.ts`, `spendingRuleTrack.test.ts`, `spendingRuleUnreadSeams.test.ts` | no neighbour of the tail or the wire moved |
| A commit that changes `src/engine` code | its message carries `engine identity: predicts …` (KTD12) | the weekly run has a prediction to read |
| A copy slot added, changed or deleted | its render sample; a grep of `src`, `e2e/` and `scripts/` for the old words; the fit arms that read it (`pnpm verify:fit -g <arm>`, Windows, alone) | the words and their frame |
| A commit that moves a cited line or a doc | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` | citations still resolve |
| After each push | both workflows by full sha; a docs-only push, the quick job | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | U14's arms moved and nothing else did |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

---

## Definition of Done

- Every requirement R1 to R20 (R5 dropped) is met by a unit whose tests pass on CI.
- Every key the Monday identity run moves matches a prediction line, and `table.<view>.ledgerRows` is IDENTICAL on every key.
- Cash Flows' later years, its download, the paired form, the three pointers and the rule charts have been seen working in a real browser at laptop and phone sizes.
- One cold read of the changed states is in the cold-read log, and the Tier 0 entry is closed or names what still holds it.
- Each item under *Deferred to Follow-Up Work* has a register entry.
- No sentence anywhere says a chart or table ends at a run-out where it no longer does.
- No code from an abandoned approach is left in the tree, probe scratch included.
- The whole-file review, with an adversary behind each seat and one over its fixes, and `/distill` have run, each leaving its commit.
