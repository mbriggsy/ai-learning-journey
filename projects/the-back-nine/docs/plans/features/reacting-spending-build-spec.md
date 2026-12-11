---
title: Spending that reacts to the markets - Plan
type: feat
date: 2026-12-10
deepened: 2026-12-10
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Spending that reacts to the markets - Plan

**Target repo:** `projects/the-back-nine` (every path below is relative to it).

---

## Goal Capsule

- **Objective:** A household can choose a spending rule that reacts to the markets (Guardrails, or Floor and Ceiling) and see, beside its unchanged headline answer, what that rule does to its odds and to its spending: how far spending drifts, how deep the cuts go, and how many futures still run out.
- **Means:** a presence-keyed `spendingRule` on the run's params that runs as its own pass on the same futures, so the plan as entered and the rule's reading come from one call (KTD1, KTD2, KTD6).
- **Authority:** the project `CLAUDE.md` and `docs/architecture.md` (engine law) outrank this plan. The council's two rulings (`docs/council-log.md`, the 2026-12-10 rows: the construct, `wf_1ab54062-e39`, and the rails, `wf_f98b61fa-4b1`) outrank the R-IDs where they disagree, the later one first. The R-IDs outrank the KTDs on product behavior, and the KTDs outrank a unit on mechanism.
- **Origin:** map gap 9 (`docs/plans/rightcapital-map.md`, *The order*, item 9); RightCapital's own rules (`docs/research/rightcapital-spending-strategies.md`); the register's *The "just the essentials" odds assume living on essentials from today…*, prescription (1).
- **Execution profile:** commits on `main`, one or more per unit, in the order of *Sequencing*. This repo ships no pull requests and nothing deploys from `main`.
- **Who finishes:** the pilot builds every unit, runs the whole-file review and `/distill`. Nothing waits on Briggsy; his one call (a re-key of the headline to the rule) is filed, not asked.
- **The one planned council has ruled** (the rails' council, `wf_f98b61fa-4b1`, 7.5 of 10, executed): each rule is centred on the future's own plan as entered on a steady market, so no plan event fires it, and a raise must also pass RightCapital's level test (R5p, R5r, KTD4). U1 builds that. Its four reopen results are stop condition 6. The rails were ruled twice more on 2026-12-11, on U4's measurement and then on the second ruling's own stand lines (Open Questions has both). It departs from two of RightCapital's formulas on purpose; that departure is flagged for Briggsy in the council log and is built now.
- **The clock:** the ACA cliff partial (on or after 2026-12-12) and the Monday `engine:identity` run (2026-12-14, with the one-run strip `TODO.md`'s *Dated* row names) fall inside this build and come first when due.
- **Stop conditions:**
  1. A hand fixture disagrees with the engine. Fix the engine or the derivation; never re-pin to the engine's number.
  2. A run with no style chosen moves any existing key (a failing byte-identity test, or the weekly identity run moving a key no commit predicted).
  3. U4 flips a reading that is the pilot's own (R5's Source column) and the rule's "of 10" count changes on any dev seed. Take that reading to `/council` before U5's rule seeds and U6. A reading the council or RightCapital's own words settled is never reopened: its push is recorded and named in the methodology seat (R24). A higher count bought with cuts is not in itself the sin; the four facts are its account.
  4. A unit would change the relief line's words or count, the headline's key, the date's key or the solver's ranking.
  5. U7's seat measurement finds no seat that keeps the rule's count and its facts in the first frame at 1440×731, on either route. Take the seat to `/council`.
  6. U4 finds one of the rails' ruling's four reopen results (U4, step 4). Take the ruling back to `/council` with the measurement, before U5's rule seeds and U6. RightCapital's rule to the letter is never the fallback by itself: a result that favours it returns to council as a named conflict with R5p, with both of its costs measured (the second rails' council, 2026-12-11; the third rejected the letter on those costs, `docs/decisions/spending-rule-council-third.md`). Never a reset on a list of plan events. From the third ruling on, what reopens the rails is its harm lines H1 to H5 (Open Questions).

---

## Product Contract

### Summary

Build RightCapital's two market-reacting spending strategies, Guardrails and Floor and Ceiling, as a spending style the household chooses in the Living expenses drawer or tries in the Action Items tray. The plan as entered stays the headline, the date and the solver's ranking. The rule's reading sits beside it as its own labelled row, with four measured facts about what the rule costs, and Retirement Details gains each rule's chart.

### Problem Frame

Every B9 future spends the plan exactly as entered, whatever the markets do (the map's *Spending styles* row). RightCapital lets a plan cut spending after bad years and raise it after good ones, and its probability of success rises when it does. That rise is bought with spending cuts, and RightCapital's pages never say how often or how deep they run. The council's red team showed how far that can mislead: on B9's market a 50/50 portfolio's return is zero or less in about one year in four (a back-of-envelope from `src/engine/reference/methodology.ts`, unmeasured), so Guardrails' default skipped inflation raise would fire in nearly every future and wear the typical future's spending down by about 20% over a long retirement. A higher count with no account of that is calm-but-wrong.

The register's relief-line entry asked for the same construct from the other side: the "just the essentials" count assumes cutting from today, and the household was told extras are what could give if it ever came to that. This build makes the construct. It does not touch the relief line.

### Requirements

**The two rules**

- R1. **Guardrails** follows RightCapital's definition as restated in `docs/research/rightcapital-spending-strategies.md` (*Guardrails*): a starting withdrawal rate, a cut when the year's rate runs a set share above it, a raise when it runs a set share below, each only before its own set age, and an optional skipped inflation raise after a year whose return was zero or negative. Defaults are RightCapital's: before age 80, 20% above cuts 10%; before age 80, 20% below raises 10%; the skip on; the starting rate calculated. Amended by the rails' council (R5p, KTD4): "above" and "below" are measured from the year's centre, the rate this future's plan as entered runs on a steady market, and a raise must also sit below RightCapital's level line. On a plan whose steady-market rate stays level, that is RightCapital's rule.
- R2. **Floor and Ceiling** follows the same document (*Floor and Ceiling*): the starting year's living spending over that year's opening savings is held as a rate, each later year's living spending is that rate times the year's opening savings, and it is held between a lower and an upper bound set from the plan's own spending (R5e says which year's). Defaults are RightCapital's: 15% below, 20% above. On a plan with level spending, RightCapital's worked example holds to the dollar ($70,000 on $2,000,000; openings of $2,100,000, $1,650,000 and $2,500,000 give $73,500, $59,500 and $84,000). Amended by the rails' council (R5p, KTD4): the year's savings are read against the savings a steady market would have left this future, so a planned drawdown does not cut, and savings ahead of that path raise spending only as far as RightCapital's own formula would. The worked example is the case where the steady-market savings stay level.
- R3. A style is off unless the household chooses one. A plan with no style runs exactly as it does today, byte for byte.
- R4. Every setting is the household's to edit: Guardrails' two ages (the cut's and the raise's, as RightCapital's form has them), both trigger shares, both step sizes, the skip box, and the starting rate (calculated or typed); Floor and Ceiling's two shares. Each setting has one allowed range, named once (KTD12).
- R5. Where RightCapital's pages are silent, B9 reads the rule as below. Each row is recorded as B9's reading in the methodology seat (R24). U12 measures what the plan as entered can show about each, U4 measures the rest through the rule, and no fixture pins a row before its measurement (KTD15).

| ID | The question RightCapital leaves open | B9's reading | Source |
|---|---|---|---|
| R5a | When does a rule start? | In each future, the first year no living person is still working (year 0 for a household already retired). Before it the rule does nothing | council |
| R5b | Is the calculated starting rate one figure for the plan, or one per future? | One per future, from that future's own start year | council |
| R5c | Is a skipped raise ever made up? | Never | council |
| R5d | What does the watched rate count? | Dollars leaving savings to fund the year (spending, tax and health premiums, after income) over the year's opening savings (KTD9). A conversion's amount and a required withdrawal moved to the brokerage account never count. The tax a conversion causes does | council; premiums and a conversion's tax counted are the pilot's |
| R5e | How does the rule meet a plan whose spending changes by year? | As a multiplier on that same year's living spending as entered, so budget windows survive. Floor and Ceiling's bounds are therefore 85% and 120% of that year's living spending as entered, where RightCapital's are level from the first year. On a level plan the two are the same | council; the bounds' consequence is named by the pilot |
| R5f | What happens to Guardrails at the first death? | The rule starts again from the survivor's first year: the starting rate, typed or calculated, is set to that year's watched rate under the rule's own spending, and the steady-market savings (KTD4) to that year's opening savings under the rule, so the year sits on its centre. That year fires no cut and no raise; the skip still can. The multiplier carries through the death unchanged, so earlier cuts, raises and skips are never undone | council (both), the carry included (confirmed 2026-12-11: it is the rails' council's own text, and setting it back to 1 would be a death moving spending) |
| R5g | Whose age is "age 80"? | The first person's, for both ages, while the first person lives; from the first death on, if the first person is the one who died, the second person's (the council's flip of 2026-12-11; `docs/decisions/spending-rule-council-reopen.md`, Q5). The flip is provisional until the third ruling's line H2 reads: the cuts, raises and restores the death itself causes, counted against a restart that keeps the savings cushion, each under 1 in 100 survivor futures in every year (`docs/decisions/spending-rule-council-third.md`). One-person plans and a second person's death change nothing. RightCapital's settings form says "We will use the client's age for reference" (`docs/research/rightcapital-spending-strategies.md`, *Guardrails*, Settings), and the client is its first person. Each test reads the age in the year the rate was watched | RightCapital's form; the living person's age after a death is the council's, 2026-12-11 |
| R5h | What is "the previous year's return" in a stress year with a market drop? | The drop counts as that year's return. No screen reaches this in this build (Stress Test runs without the rule, R23); it is pinned at the engine only | council |
| R5i | Zero or negative in which dollars? | Before inflation, as RightCapital's form means it. In B9's today's-dollar engine that is a real return at or below `1/(1 + i) − 1`, where `i` is the inflation the market's returns are measured against. The size of a skip is that year's rate on the engine's price index, the figure that already turns a fixed dollar amount into today's dollars (KTD5) | the council (the frame rule 2026-12-10; the two figures confirmed 2026-12-11) |
| R5j | What if a skip lands in the same year as a cut or a raise? | With a raise, both apply, and the skip is tested by R5n's gate at the raised multiplier. With a cut, each is taken only if it still lowers the landing year's draw with the other in place: the smaller of the two alone, else the larger alone, else both (R5n's last sentences). The branch where the cut is the smaller move needs a year's inflation of a ninth (11.11%) or more, which no dev seed reaches, so a unit fixture pins it | the pilot's reading in the build of the second ruling, ratified by the third rails' council, 2026-12-11 |
| R5k | Does Floor and Ceiling change at a death? | No reset. The death year moves nothing by itself, and a survivor who draws more does not lower spending either: the larger draw is in the steady-market savings too (R5p, KTD4), so only markets that leave savings behind that path do. U4 measures the survivor years | pilot; the consequence is the rails' council's |
| R5l | After a year is stopped at essentials (R7), by a cut, a skip or both, does the rule keep counting down? | No. The multiplier never goes below the spending actually taken, so a later raise starts from the essentials level | council (its architect seat: "state = spend taken") |
| R5m | Do cuts and raises repeat? | Yes. Every year the rate sits past a rail fires again, so cuts compound and raises have no cap, as RightCapital's rule reads. It rests on R5n's gate: with it, every repeat cut lowers a real draw | the council, 2026-12-11, on the Q1 gate |
| R5n | What if a year draws nothing from savings (income covers it)? | Two tests, on two passes. **As entered:** a year whose entered dollars are zero has no rails: no cut and no raise fires (KTD4's no-rails years; its skip is decided by the gate below). A later year that draws has its rails again. A future whose own start-year rate is zero never raises until a death sets a positive rate (a raise must sit below the level line, R5p), and a typed rate there stays level (R5r). A zero rate set at the death does the same: no raise from then on, and the centre is the survivor's entered dollars over the steady-market savings. A typed rate of 0 is refused in the drawer. **And (the council, 2026-12-11):** a year whose living spending income covers, on the rule's own pass, in the watched year or in the landing year, fires no cut and no skip. Its raise rail stays. The entered-dollars no-rails causes stay as built. The watched year is read at the year's own multiplier; the landing year at the multiplier it would open with without the cut or skip being tested, a raise fired this year included, so a skip after a raise is taken when the raised year draws. **With a cut and a skip both due (the pilot, b9-78, where the ruling's one test and its stand line 1 part):** each is taken only if it still lowers the landing year's draw with the other in place: the smaller of the two alone if that already brings the draw to nothing, else the larger alone if that does, else both. On `surplus` at 1,000 futures the ruling's one test took a cut that bought $0 in 7 and a skip that bought $0 in 47, and held back a skip that would have lowered a draw in 10 (the build's review). The third rails' council ratified this reading (2026-12-11) | pilot; the per-year form is the rails' council's; the covered-year gate is the council's, 2026-12-11; the both-due reading is the pilot's, ratified by the third council |
| R5o | What happens once savings are gone? | The rule stops reacting. The future has run out and is counted so (R13, fact 3) | pilot |
| R5p | The rate also moves for reasons that are not the markets: a Social Security claim starting, a budget window ending, a repeat line charged, a loan's last payment, a conversion's tax, premiums changing at 65, required withdrawals starting, income above spending. Floor and Ceiling's savings fall the same way under a planned drawdown. Do those move the rule? | No. Each rule is centred on the future's own plan as entered on a steady market (KTD4): the dollars it draws as entered, over the savings a steady market would have left it. A planned step, the planned drawdown and a death move the rate and its centre together, so none of them fires a cut or a raise. A planned step can hold back a raise, or release one the level cap held back. Its neutrality is exact only while the rule has not moved spending (the multiplier at 1 and no restart scale), until the third ruling's line H1 reads (the council, 2026-12-11, Q4, and the third council the same day). No ratio of one kind of year against another clears it: every such kind is a step that persists, so the years beside it carry the same shifted test. H1 takes the plan event's own dollars out of the year's entered and rule dollars and tests the rails again, and the cuts (and the raises from at or above the plan that are not level-cap releases) that those dollars alone fire must stay under 1 in 100 futures in every year. Only markets that carry savings away from that steady path fire a rule. **H1 read on 2026-12-11 and fails** (`docs/decisions/spending-rule-measure.md`, its last section; counts reproduced by an independent verifier): once the rule has moved spending, a plan event that adds or removes dollars the rule cannot move changes how large the rule's own move reads, and tips a cut or a raise in 1 in 100 futures or more in some year on 16 to 18 of the 20 seeds. So the neutrality in this row holds only while the two passes are identical, and the row goes back to the rails' council. This is B9's reading, named in the methodology seat (R24); it amends R1's tests and R2's formula | the rails' council (`wf_f98b61fa-4b1`) |
| R5r | How is the calculated starting rate worked out? | Each future's own start-year watched rate, so a future starts on its centre. The year's whole outflow before income is not built (U12: it raises in the start year itself in every future of a plan with income that year). A typed rate sets the level and follows the same shape: the centre is scaled by the typed rate over the future's own start-year rate, and where that own rate is 0 the typed rate stays level | the rails' council |
| R5q | What happens to a typed starting rate when the plan is edited? | It stays as typed until the household changes it | pilot |
| R5s | What if a raise would land in a year that income already covers? | The raise stops at the plan. Where the landing year is covered at the full raised multiplier, a raise from under the plan goes up to the plan at most, and a raise from at or above the plan does not happen; the multiplier is never pulled down. A skip in the same year is tested at that multiplier. The reason: such a raise is spending above the plan paid for by income the tool drops, the mirror of a cut that buys nothing. Measured before it was built: it held back 2,074 raises on `surpluswidestrelief` and 4,118 on `datefixed`, trimmed none, and moved no "of 10" count | the third rails' council, 2026-12-11 (the second ruling's pre-registered remedy for its line 5) |

**Which dollars move**

- R6. A rule moves living spending only. Loan payments, entered out-of-pocket medical, health premiums and tax are never moved by a cut or a raise. One exception is said plainly wherever the rule is described (R8's question, R24): on a plan with no budget, a premium or a tax the household folded into its one spending figure cannot be told apart from living spending, so a raise raises it too; the hold figure keeps a cut off it.
- R7. A rule never asks for less than the household's essentials. With a budget, those are the lines marked essential. A cut that would go below them stops at them.
- R8. A plan with no budget is asked one question, how much has to hold, shown only once a style is picked. The question says what the figure must cover: whatever of the spending figure is not the household's to cut (its out-of-pocket medical, and any premium or tax that figure already holds). It is asked in the period the spending figure is entered in (a month or a year), and its label names that period. A blank means not answered, never $0 and never the spending figure. The drawer saves no rule without an answer, and a missing answer never withholds the plan-as-entered answer.
- R9. The words say the rule never asks the household to spend below its essentials. No string promises spending cannot fall below them: a future that runs out still runs out.

**The answer**

- R10. The headline count, the date route's date and the solver's ranking stay on the plan as entered. No solver run carries the rule.
- R11. When a style is chosen, the rule's reading is its own labelled row on Retirement → Analysis → Probability, the first row of the headline's row block: the rule named from the reading's own recorded style, its own count, its own caption. It fades with the headline while a run is in flight, and its seat is reserved while the chosen style or the last-read style is a rule. Whenever the plan holds a style, the lead sentence that heads all five Analysis tabs names its count as the plan as entered, without the rule (R23).
- R12. On the date route the rule's date shows inside Probability's own panel, under the entered date and never in the lead shared by the five tabs, each date named, with R13's facts read at the rule's date. Each state has words: the rule's date earlier, the same (said, never collapsed into one date), later, not found in the window while the entered date is, found while the entered date is not, neither found, and provisional. A what-if's side shows no rule count on this route (it runs at one stop, not a sweep).
- R13. The rule's row carries four facts from the same run, kept apart, each naming the futures it counts. Every figure is living spending under the rule against that year's living spending as entered; loans, medical, premiums and tax are in neither side, so they cannot thin a cut. The words are written only after U4 has measured each fact on the dev seeds.
  1. **The drift.** The typical future's living spending under the rule against the plan, at one named late age: the median over the futures with someone living that year. A future that has run out stays in it at what the rule was asking when the money ran out, so the futures cut deepest are not dropped. The age is the latest of the first person's 80, 85 and 90 at which at least half the futures still have someone living (insight 176), and the row names it and whose it is.
  2. **The cuts.** Guardrails: how many futures had their spending cut at least once, at the plan's own cut size, outside fact 4's window; a cut the essentials stopped whole changed no spending and is not counted here. Floor and Ceiling: how many futures spent at the rule's limit in some year, which is the lower bound, or the essentials where they stop the cut before the bound is reached; the row says which limit it was. Both: the 1-in-10 deepest year, as the rule's spending against that same year's plan, over all futures, both dollar figures shown. Depth is what the rule asks for, read up to the year a future runs out.
  3. **The run-outs.** How many futures still run out, counted on their own.
  4. **After a death.** Guardrails: cuts that land in the first-death year or the three years after it (the council, 2026-12-11: a cut landing in the death year was fired the year before and shrinks the restart's scale), counted apart and never inside fact 2's count. Floor and Ceiling has no cut event: its fact is the survivor years' spending against the plan.
- R14. Copy never says "safer" and never prints "about 0 of 10" (a count of none uses the wording the run-out share already uses). Where the rule's count is lower than the plan's, the row says so. It adds that the raises cost odds only when this run's own lost futures spent above the plan (a Guardrails raise, or a Floor and Ceiling year above the plan); otherwise it names no cause. A lost future is one that runs out under the rule and lasts as entered, read by pairing the two passes' run-out years. This narrows the council's words ("if the rule's odds are lower, say the raises cost odds") on purpose, and wins over them here: a cut can also lower the count by moving a tax or a premium line, and the row must not name a cause that is not the run's own.
- R15. The relief line, its words and its count are untouched, and the essentials pass never runs under a rule.
- R16. A rule that cannot be read leaves the plan-as-entered answer standing and shows the rule's reading as unread, with its reason. Two causes: a failure inside the rule's pass, and a chosen style the run could not build (a what-if copy with no budget and no hold figure). A rule chart whose one-future run failed shows the same unread words, never "the rule did not fire".

**Choosing a style**

- R17. The Living expenses drawer offers the style (keeps pace with inflation, Guardrails, Floor and Ceiling), the chosen style's settings as a fieldset with a legend and labelled inputs, and R8's question. The Expenses page's Living card names the chosen style. First-run setup opens the same drawer and shows the same section, with keeps pace with inflation chosen.
- R18. The Action Items tray gains a Retirement Spending select: keeps pace with inflation and the two rules, each rule at its defaults unless the plan already holds that rule's settings. A what-if that changes the style shows each side's rule reading (a side with no rule shows none), and a style-only change never reads as the two sides being the same, on any tab that compares them (KTD16). Apply replaces the plan's style with the what-if's.
- R19. The chosen style and its settings are saved with the plan and with a kept what-if. The hold figure is a fact of the plan, saved beside the spending figure.

**The charts**

- R20. With Guardrails chosen, Retirement Details offers a Guardrails chart: each year's watched rate as bars with the upper and lower rails, beside the year's living spending with the plan as entered drawn over it.
- R21. With Floor and Ceiling chosen, Retirement Details offers a Floor and Ceiling chart: each year's living spending with the lower and upper bounds drawn over it, and the total living spending over the plan. No line is labelled with the bare word "floor", which in B9 means the essentials.
- R22. Every line has its own dash pattern and a worded label. A cut year and a raise year each carry a triangle, and a skip year carries its own different mark (the skip is the rule's commonest event, and a future with only skips must not look like one where nothing happened). The chart's text description names the cut, raise and skip years, and a future in which the rule never fired says so in words. Colour is never the only signal.

**The other screens**

- R23. Every surface that shows a figure from a run, other than the rule's own row and charts, stays on the plan as entered. When the plan, or a side the surface draws, holds a style, it says so in one line that names the rule, says its figures are the plan as entered without it, and says where the rule's own reading is. It claims no direction, with one exception on the two surfaces the headline's own run feeds (the ring card and the shared Analysis lead): where that run reads the rule's count lower than the plan's, the line says the rule's reading is lower.
  - The surfaces, at the least: the lead sentence shared by the five Analysis tabs (which covers Confidence, Comparisons, Savings and Retirement Details' other charts); the Odds by stop year chart's notes; the Snapshot's ring card; Stress Test; the Social Security comparison; Tax Strategies; Cash Flows (the year table and Maps); Health Care's lifetime cost; and Probability's Recommended half (KTD10). U9 finds the rest from the code: every reader of the headline's result or of a table lane.
  - Why each stays: ranking claim ages or strategies under a rule rewards the one that forces more cuts (the Honesty Hawk's veto reaches the solver's pick wherever it shows); a count under a rule may not show without its four facts, which do not fit under each Stress Test bar or on the ring card; and a table may not pair the rule's spending with the plan's balances (insight 056).
- R24. The methodology screen gains a seat for the spending rules, shown when the plan holds a style: what each rule does, and each of R5's readings named as B9's.

**Engine honesty**

- R25. The rule's pass runs on the plan's own futures: the same market draws, the same lifespans, no draw added.
- R26. Every new input and output is absent when no style is chosen, so the weekly identity run reads IDENTICAL on every existing key.
- R27. Every expected value in a rule test is derived by an independent path: RightCapital's own worked figures, or arithmetic worked by hand in the test's comment.
- R28. The engine refuses only a rule it cannot compute (a setting that is not a finite number, a negative share, a skip with inflation at or below −100% or on a run with no tax overlay to give the year's price rate, a plan with no budget and no hold figure), with a named error, each arm seen red once. What a household may choose (each setting's range, a hold figure no higher than the spending) is refused where it chooses, never in the engine: a what-if may lower the spending under a saved hold figure, and that run must still read (KTD3).
- R29. The watched rate has one definition, shared by the rule and by every screen that shows a withdrawal rate.

### Key Decisions

- **Both rules, to RightCapital's definitions and defaults, every setting editable** (council `wf_1ab54062-e39`, chosen over one rule first and over read-only defaults: the skip box decides whether Guardrails is a slow drift or a step cut, so it must be the household's to see and uncheck). Governs R1, R2, R4.
- **The rule moves living spending but never asks for less than essentials** (council, chosen over RightCapital's whole-figure parity and over extras-only: parity would cut a Part A premium and an unpriced state's tax; extras-only leaves a plan with no budget nothing to react with). Governs R6, R7, R8.
- **The headline, the date and the solver stay on the plan as entered** (council; the Honesty Hawk's veto on the pilot's lean: ranked under a rule, a strategy with heavier required withdrawals would trip more cuts and win by them). Governs R10, R11, R12, R23.
- **Four facts kept apart, measured before any words** (council, chosen over one "futures with a cut" count, which would read "more than 9 in 10" on every plan and hide the drift). Governs R13, R14.
- **The relief line is not this build's** (the register's ⚑ NEGATIVE; its words and its count are Briggsy's). Governs R15.
- **A rule fires on the markets, never on the plan's own events** (the rails' council `wf_f98b61fa-4b1`, on U12's record). Chosen over RightCapital's rule to the letter (on the retired seed 99.5% of first raises cross on a steady market too and run to about 146% of the plan; the Honesty Hawk and the fiduciary seat both vetoed it, and words do not cure it), over a reset on a list of plan events (no source gives a size test, and it misses the slow drift behind a third of first cuts), and over one plan-wide steady path (a widow's centre would keep stepping on a dead spouse's claim and Medicare, and cut her year after year under the markets' name). A raise must also pass RightCapital's level test, so B9 never raises where RightCapital would not. Recorded dissent: the letter's rule cuts a plan that drains on a steady market, and this one does not; U4's reopen results watch it. Governs R1, R2, R5f, R5k, R5n, R5p, R5r, KTD4.

### Scope Boundaries

- No named strategy library, no copy-and-rename of strategies, no advisor Models page (the map's section 8: the advisor back office is out). The settings live in the drawer.
- The Spending Smile and Spending Stages are not built as styles: a spending line at its own rate and budget windows already reach them (the map's *Spending styles* row).
- No change to how the essentials pass, the relief line or the date route's essentials date work.
- No per-future inflation is added to the engine. The skip uses the run's expected inflation (KTD5).
- The Snapshot's ring card shows no rule count (R23).
- Considered and not built: a rule-pass retry or recovery mode beyond R16's unread reading. Evidence that would change it: a rule pass failing on a dev seed.
- Considered and not built: a cheaper rule pass that runs only near the entered date, or in a second narrower sweep. The date route's own law says an offset that was not run voids "earliest", so the rule's date would stop being the true first stop on the rule's curve.
- Considered and not built: the rule as a run option beside the params, so each caller opts in. One owner of "the plan as entered" (KTD10) does the same job with one test.
- Considered and not built: stripping the rule from any what-if that holds a claim-age, conversion or withdrawal-order lever. A household's own what-if shows each side's rule row with its four facts, so a side that wins by more cuts shows those cuts; and such a strip would hide the rule on a what-if that also changes the style. Only the solver's own pick is stripped (KTD10).
- Considered and not built: a browser timing protocol and a stop condition on the rule pass's run time. The app has no time limit, a slow pass is never a wrong answer, and the one hard limit (the fit gate's wait) is read by CI on the rule seed itself.

#### Deferred to Follow-Up Work

Each is filed in `docs/backlog.md` by U10.

- The Income Lab style if/then card (`docs/research/rightcapital-ui-reference.md` section 4, item 3).
- A count of the futures a rule rescues and the futures it loses against the plan as entered.
- The rule's reading under each Stress Test bar, in the Social Security comparison and on the Winner card. With it: Stress Test's out-of-pocket stress raising the hold figure by the dollars it raises the spending, and R5h reached from a screen.
- A re-key of the headline, the date and the solver's ranking to the rule. This is Briggsy's D1 call; the council row's dissent says what would flip it.
- A one-person dev seed: every seed is a couple today, so no rule seed can show a single household.
- The year-by-year views on the rule's track for a side that holds a style: Cash Flows' year table and the Analysis tabs' charts. The rule-track rows carry the rule pass's own balances (KTD8), so nothing would pair the rule's spending with the plan's balances; until it is built, R23's line on those screens is a stopgap (D7).
- A what-if side's rule reading on the date route (R12).

### Sources

- The council's verdict on the construct: `docs/council-log.md`, the 2026-12-10 row (`wf_1ab54062-e39`).
- The rails' council's verdict: `docs/council-log.md`, the 2026-12-10 rails row (`wf_f98b61fa-4b1`), ruled on U12's record, `docs/decisions/spending-rule-measure.md`.
- RightCapital's rules, defaults, screens and charts: `docs/research/rightcapital-spending-strategies.md`.
- The register: `docs/backlog.md`, *The "just the essentials" odds assume living on essentials from today…* and the CLOSED *The relief line's trim note reads as trimming when needed…* (the measurements and both ⚑ NEGATIVE blocks).
- The closest built precedents: `docs/plans/features/engine-stresses-build-spec.md` (presence-keyed constructs through one helper both loops call) and the `FloorTrack` pass (`src/shared/model.ts`, `src/engine/simulate.ts`).
- Insights this plan leans on (`docs/insights/`): 014, 056, 093, 121, 141, 150, 151, 163, 164, 167, 173, 176, 192, 196, 203, 205, 211, 212.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **`spendingRule` is a presence-keyed key on `SimulationParams`, and the params carry every number.** Intake writes no key at all when no style is chosen (never `undefined`, never a neutral object: `scripts/engine-sweep/record.ts` digests a present key). The engine reads no default: the saved style holds every setting, so a default that later moves cannot move a saved plan, and the codec never fills a missing setting from the defaults. The key also carries the two figures the engine cannot find elsewhere, each present only when it applies: the hold figure (a plan with no budget) and the held out-of-pocket medical (a plan with a budget, KTD3). Rejected: defaults read at run time, which would need a staleness exposure the day one changes.
- KTD2. **One module, `src/engine/spendingRule.ts`, owns the rule, and each loop calls it at two points.** Each loop keeps its literal read of `netWithdrawals[t]`, which is also its end-of-data guard and sits before the year's market drop. The rule's net for the year is formed after the drop and before the first reader of the net (`stepYear` in `runDecumulation`, `src/engine/decumulation.ts`; the funding need in `runTaxAwareDecumulation`, `src/engine/taxOverlay.ts`, which reads the net in three places), as a choice whose no-rule arm is the literal value untouched (the pattern `simulate` already uses where the essentials vector is chosen). After the year settles, each loop hands the module the year's watched rate and return, which set next year's state. The helper pattern is `stockDropAt` / `droppedState`. New arguments are appended after `stockShocks`, never inserted.
- KTD3. **The rule's year is the as-entered year plus a delta, and the engine clamps where a household could not have been refused.** `cashTermsForYear` (`src/engine/simulate.ts`) runs before the loops, so the rule's pass gets per-year vectors from it, added as extra locals beside the untouched expressions: the net before its clamp at 0, the year's living spending `L`, and the dollars a cut may take `X`.
  - `L` is the year's spending captured before the loan is added, less the held medical: `min(M, S)` in every year a medical figure `M` is entered. Under a budget the compiled budget folds medical into its fixed part and has no field for it, so intake writes the figure onto the rule (a test holds it equal to what the budget folds in). Rejected: a medical field on the compiled budget, which would move every budget seed's inputs digest.
  - `X` under a budget is the year's extras, rated extras included. Without one it is the spending less the larger of the held figure and the medical. The held figure is the hold figure stepped down in a survivor year the way the spending is (`budgetlessSurvivorSpending`, the medical held whole), and only then clamped to the year's spending; clamping first would step it twice. `X` is floored at 0 and never above `L`. The engine never refuses a hold figure above the spending (R28); the precedent is the medical figure above the spending, which the composition clamps.
  - With multiplier `m`, the rule's spending is the entered spending plus `max(−X, (m − 1) × L)`, and the rule's net is the pre-clamp net plus that delta, clamped at 0. A multiplier of exactly 1 adds an exact 0.
  - Rejected: scaling the assembled withdrawal vector, which is already netted against income and clamped.
- KTD4. **Both rules are a multiplier `m` on `L` with per-future state, centred on the future's own steady-market replay** (the rails' council, `wf_f98b61fa-4b1`).
  - The module's opening facts for a future: its start year (R5a), its first death, the first person's age by year and, when the first person is the one who died first, the second person's (R5g: the rails read the living person's age from the death year on), the start year's opening savings, and the year the future runs out as entered (none when it lasts).
  - **The steady-market savings, `Smid`,** are both rules' reference: what this future would hold had every return since the rule's start been the steady one, on the dollars it draws as entered. `Smid` starts at the start year's opening savings. Each settled year: `Smid ← (Smid − D) × G + C`.
    - `D` is the ENTERED pass's watched dollars in this future and year (KTD9's function over that pass's own locals), and `C` is that pass's year-end credits (deposits, a left-over credit, one-time money). The entered pass writes both to a per-future array that exists only when a rule is present, and never reads it back (KTD6), so the replay follows this future's own deaths, claims and filing.
    - `G` is the steady future's one growth factor, `steadyGrowthFactor(params)`, read through that function and handed to the module as an argument, never re-derived. It blends each asset's own middle return, which runs a little under the typical future of the mix (about 0.4% a year at 60/40, the council's closed form); U4 measures that tilt by name, and the words say "a steady market", never "the typical future".
    - `D` must be the entered pass's dollars, never the rule pass's own. On the rule's own dollars a cut cancels out of the test (rate over centre becomes `Smid` over savings), so cuts would repeat every year down to the essentials. On entered dollars, rate over centre is the rule's dollars over the entered dollars, times `Smid` over the rule's savings, so a cut brings the rate back between the rails.
    - An inherited balance that leaves the run (an account left to someone else, the year after its heir's death) leaves `Smid` too, at that year's opening, by the amount the entered pass records: the opening savings already exclude it (KTD9), and a reference that kept it would read the loss as the markets' (U2's review found Floor and Ceiling cutting 15% on a steady market in exactly that year; the ruling's formula did not name it).
    - **The covered-year gate (the council, 2026-12-11; `docs/decisions/spending-rule-council-reopen.md`, Q1):** a year is covered when its pre-clamp net plus the rule's delta at the settle's multiplier is 0 or less, on the rule's own pass. A Guardrails cut or a skip fires only when neither the watched year nor the landing year is covered; otherwise it is withheld and flagged on the year. The landing year is read at the multiplier it would open with without the event being tested (a raise this year included), and with both due each must still lower the landing year's draw with the other in place (R5n's last sentences). Raises stay live, the steady-market savings step as built, and Floor and Ceiling is untouched. The reason the centre reads the entered dollars ("a cut brings the rate back") holds only where a cut can lower the draw, and the gate is what makes that true.
    - No new key carries any of this: the centre is worked out inside the engine call, on every date candidate, and is never stored on the params or computed in the UI.
  - **Guardrails' centre** in a year is `c = A × D ÷ Smid`. `A` is 1 for a calculated starting rate. For a typed rate it is the typed rate over the future's own start-year rate; where that own rate is 0 the centre is the typed rate itself, level. `s`, the starting rate, is the own start-year rate, or the typed one (R5r).
  - **Guardrails:** `m` starts at 1 in the start year. Each settle runs in this order.
    1. If the settled year was stopped at essentials for any cause, `m` is set to that year's taken multiplier, `1 − X/L` (R5l).
    2. In a year that has rails: a rate more than `(1 + the upper share) × c`, in a year whose age is under the cut's age, multiplies `m` by one minus the cut. A rate less than `(1 − the lower share) × min(c, s)`, under the raise's age, multiplies it by one plus the raise. Both are strict, and each fires every year again (R5m). The raise's `min(c, s)` keeps RightCapital's level test as a cap, so B9 never raises where RightCapital would not. A raise whose landing year is covered at the full raised multiplier stops at 1 (R5s): `m ← max(m, min(m × (1 + the raise), 1))`.
    3. A skip multiplies it (KTD5).
  - **Registered by the third rails' council and NOT built** (`docs/decisions/spending-rule-council-third.md`; each is measured as an arm first and built only on the lines that ruling names): the restore (at the close of a Guardrails year that is not the first-death year, a covered watched year with the multiplier under 1 and `S ≥ Smid × max(1, 1/A)` sets `m ← max(m, 1)`), and the cushion-keeping restart (at the first death `Smid` is not reset and `A` moves by the death year's change in the rule's dollars over the entered dollars).
  - **A year has no rails** (no cut and no raise; the skip still can) when `D ≤ 0`, `Smid ≤ 0`, `c` is 0 or not finite, or the future has run out as entered. Each is finite, named and counted (R5n, R5o).
  - **At the first death** (R5f): `Smid` is set to that year's opening savings under the rule, `s` to that year's watched rate under the rule's own spending, and `A` so that `c` equals `s` that year (the rule's dollars over the entered dollars; 1 where the entered dollars are 0). That year fires no cut and no raise, and `m` carries through.
  - **Floor and Ceiling:** `m = min(S ÷ Smid, max(1, S ÷ S_start))`, held between one minus the lower share and one plus the upper share, with `S` the year's opening savings under the rule and `S_start` the start year's. Savings behind the steady path lower spending; savings ahead of it raise spending only as far as RightCapital's own formula (`S ÷ S_start`) would. The start year's `m` is exactly 1. Where `Smid ≤ 0`, `m` holds its last value, and it holds too in every year after the future has run out as entered: the entered pass draws nothing from then on, so the reference is gone, as Guardrails' rails are (the pilot's reading; U4 measures it). There is no reset at a death (R5k). On a plan whose steady-market savings stay level this is RightCapital's rate times savings.
  - "Opening savings" is KTD9's one figure.
  - No division may make a not-a-number, which would void the whole reading (KTD6). A year whose `L` is 0 has nothing to move: its delta is 0, its ratio counts as 1, and `m` is left as it was. A future whose start-year opening savings are 0 has no rule: Floor and Ceiling's `m` stays 1 and Guardrails has no rails.
- KTD5. **The skip reads a nominal return in a real-dollar engine, through the two inflation figures the engine already holds, each where the engine already uses it.** The engine's returns are real and it holds no per-future inflation.
  - The year's return: neither loop keeps the year's blended return today, so the rule's pass derives it from the year's stock and bond returns and the target weight, on the rule's path only. In a `stockShocks` year it is the year's total after the drop and the year's growth, over the total before the drop, less 1 (the drop compounded with the growth, R5h); a total of 0 before the drop gives no return and no skip.
  - The trigger: the skip fires when that real return is at or below `1/(1 + i) − 1`, with `i` the run's `market.inflation.mean` plus any `inflationShift`, read through `shockYearStockReturn` and never re-derived. That is the figure the market's real returns are measured against, and a shock year's stock return is set to exactly this line.
  - The size: a skip multiplies `m` by one over one plus that year's rate on the price index (`src/engine/priceIndex.ts`), the figure that already turns a loan's fixed dollars into today's dollars. A year's spending held flat in dollars is the same kind of thing. The two figures differ (3% against about 3.2% falling to 2.4%), and U12 prints the drift under each.
  - Rejected: triggering on a real return at or below zero, which would fire whenever the nominal return is under about 3%, far more often than RightCapital's rule; U12 measures the size of that difference.
- KTD6. **The rule's run is one more pass on the same futures, and only the rule's reading can fail with it.** `simulate` runs it after the full pass and the essentials pass, sharing their draws, deaths and tax inputs. The rule's own inputs are spread into its own call, never into the shared `taxInputs` object (which would make the entered pass react), and it does not carry the working-year probe. With a budget it is a third pass. One thing flows the other way (KTD4): when a rule is present, the entered pass writes each year's watched dollars and year-end credits to an array of its own for the rule's pass to read. It is an observation: the entered pass never reads it, and with no rule it is not allocated.
  - A throw or a non-finite value inside it is caught on its own, with its own finite check placed after the existing passes' check and after the seams that mark a run infeasible.
  - The first failure in any future voids the whole rule reading, never a part of it, and the rule's pass stops for the remaining futures.
  - The result carries the rule as unread with a reason, in a shape that crosses the wire, and the entered answer stands (R16).
  - On the date route an unread candidate voids only the rule's date.
  - The rule lane's one-future run (KTD8) fails the same way: it returns no rule-track rows, and the chart shows R16's unread words. "The rule did not fire" prints only from rule-track rows that are present, and never from `events === 0` (U3's review): Guardrails fired in a year only when the row carries the cut, raise or skip bit (`RULE_FIRED` in `src/engine/spendingRule.ts`; the reset at a death, a no-rails year and a hold at the essentials are observations, and every couple's quiet future carries the reset bit), and Floor and Ceiling has no firing event at all, so whether it moved a year reads from the row's living spending taken against entered, at a cent's tolerance.
  - Rejected: the `FloorTrack` failure shape, where one catch makes the whole candidate infeasible.
- KTD7. **The result is `Distribution.rule`, appended after `floor` and absent without a rule.** It carries:
  - the rule pass's survival fraction and per-future depletion years;
  - every ratio and dollar figure on living spending: the rule's living spending (`L` plus the year's delta) over that year's `L` (R13);
  - one set of numbers per future: the lowest ratio with its year and that year's two dollar figures, and counts of cuts that changed spending, cuts stopped whole at essentials, raises, skips, years held at essentials, years at each bound, years spent above the plan, and cuts that land inside the after-death window;
  - per year, the median ratio over the futures with someone living, and that count, and the same pair over the futures in a survivor year (Floor and Ceiling's fact 4), each reduced inside the engine the way the fan's bands are. A future that has run out keeps the ratio the rule was asking when it ran out. The result holds no per-future-per-year array.
  - "No value" is a numeric sentinel, never `NaN` or `Infinity`.
  - One pure function in `src/engine/spendingRule.ts` reduces this to R13's facts. Probability's row and the date sweep both call it, so each date candidate keeps the rule's survival and its reduced facts, and the rule's date reads its own candidate's facts (R12).
  - U4 may trim or add a field before any screen reads one. The wire (`src/engine/engineProtocol.ts`, `engineWire.ts`) enumerates each field by hand. The `horizon <= 0` branch fills the rule's arrays as it fills the floor's.
- KTD8. **The ledger gains a `'rule'` track whose rows carry what the rule did.** `ledgerTrack` becomes `'full' | 'floor' | 'rule'`. A rule-track row carries, as keys present only on that track: the living spending taken, the living spending as entered, the watched rate, the year's bounds (the two rails, or the two bounds in dollars) and the year's events. Today a row's spending, and its income-not-kept figure, are joined after the loop from the as-entered cash terms; on the rule track both read the rule's spending. The table lanes (`src/ui/workbench/tableRun.ts`) gain a rule lane read only by R20 and R21's charts, so no surface pairs rule rows with plan-as-entered figures (insight 056). The ledger refuses a market-drop run today; the rule lane inherits that.
  - As built (U3): the keys sit under one optional key, `ruleYear` (`LedgerRuleYear` in `src/shared/model.ts`, whose docs are the contract U8 reads). Its `events` are the year's settle flags, so a cut, raise or skip flagged in year t moves year t+1's spending. Its rails are present only in a year whose rate met its rails, and are not gated by the two ages. In the run-out year the rate is the capped draws over the opening savings, not the rate the year needed.
- KTD9. **The watched rate and the opening savings are each one function over plain numbers, beside `ledgerRowStartTotal` in `src/engine/sequencing.ts`.** That file is already imported by the screens, so the layer rule holds.
  - Opening savings: the year's total after any market drop, less an inherited balance that leaves the run that year, the HSA included. Today the chart subtracts the leaving balance and the loop's own total does not; one figure serves both rules, both loops and every chart.
  - The watched rate: the dollars drawn from the three account kinds, the HSA's spending and an inherited IRA's spent part, over the opening savings. On the overlay-free spine it is the year's net withdrawal over the opening savings.
  - The loops call the functions with their own locals and the row readers call them with the row's fields, in the same order of arithmetic, so a test can hold every rule-track row's rate exactly equal to the function over that row (R29).
  - Three screens read a withdrawal rate today (`src/ui/screens/retirement/analysisRuns.ts`, `retirementDetailsView.ts`, `src/ui/screens/dashboard/snapshotView.ts`); all three move to the shared functions. Their figures do not change: the ledger refuses a market-drop run, so "after any drop" is "before" for every chart.
- KTD10. **One function owns "the plan as entered", and a run carries the rule only where its reading is shown.** The function lives in `src/shared`, beside `SimulationParams`, because the engine's `solveSpend` must call it and the engine may import only the shared layer.
  - Carried: the headline run, every date candidate, the tray's what-if, a kept what-if shown on either side of Probability, and a carried side's rule lane.
  - Stripped: the solve (`buildSolveRequest`, `src/intake/solveDispatch.ts`, whose base every fingerprint is built from, so `solverRunFingerprint` and `SOLVER_CODE_VERSION` do not move and choosing a style never marks a saved recommendation out of date); the spend solve, stripped inside `solveSpend` (`src/engine/spendSolve.ts`) because the identity recorder calls it directly; Stress Test's copies; the Social Security comparison; Tax Strategies' what-if slots; calibration's without-conversions run; the copay count; the conversion counter; the health line's plan run; the date sweep's band re-run; every table lane but the rule's; and Probability's Recommended half, which is the solver's own pick (R23's reason; it shows R23's line in place of a rule row). `copyRunFor` (`src/ui/workbench/whatIfRun.ts`) and the conversion counter's request strip by default; the tray's what-if slot, and the compare slot while it shows a kept what-if, ask to keep the rule.
  - The wiring has one home, in U5: every slot reaches `copyRunFor` through `useSlotRun` and `createWhatIfSlot` (`src/ui/workbench/useWhatIf.ts`, `whatIfRun.ts`), so the ask to keep the rule is threaded through those two, `src/ui/shell/Shell.tsx` makes the compare slot's choice (keep for a kept what-if, strip for the Recommended pick), and `src/ui/workbench/tableRun.ts` strips every lane but the rule's.
  - The plan list runs nothing of its own: it names kept what-ifs and opens one on Probability, where it is a kept what-if like any other.
  - The Roth two-arm preview has no caller in the app today and is not touched.
  - One cross-builder test lists each run and whether it carries the rule (the yield profile's test in `src/intake/__tests__/taxableYield.test.ts` is the pattern).
  - Date candidates keep the key, so each candidate's one call yields the rule's survival beside the entered one, and the rule's date is the stop that clears the same bar on the rule's curve. `passesPerCandidate` (`src/engine/dateSearchProfile.ts`) becomes `1 | 2 | 3`; nothing but two test pins reads it.
- KTD11. **The saved plan takes one schema step for the style, the hold figure and the tray lever together.** `draft` gains the style (its tag and every setting) and, apart from it, the hold figure as a fact of the plan (R19); the what-if lever kind lands in the same step, from the current version to the next (14 to 15 if this lands before the early-withdrawal plan, which words its own step the same way).
  - The loans step `86c96e0bf` is the template; the floor is raised in its own later commit, and the old-copy refusal is proven on the step's parent (insights 150, 151).
  - The lever carries the whole style record with a none choice, the Roth lever's shape (insight 167). It never carries the hold figure.
  - The style stores two ages (the cut's and the raise's), never a calendar year.
  - The hold figure is kept when the style returns to keeps pace with inflation, and dropped by the drawer when the plan takes a budget. The codec checks its own range only and never refuses it against the spending or beside a budget: a legal edit elsewhere must never make a plan unsaveable. Intake ignores it under a budget.
- KTD12. **The defaults and the allowed ranges each live once, outside the engine's constants.** The defaults are a cited record in `src/intake/spendingRuleDefaults.ts`, read by the drawer, the tray and the dev seeds and never by the engine; `STRESS_RANGES` in `src/intake/stress.ts` is the pattern, and a test pins each value to its key and its citation. The ranges are appended to `src/shared/spendingBounds.ts`, which already holds the loans' and the lines' bounds. This departs from the council's words ("the constants table") and keeps their purpose, one cited home never retyped: `docs/architecture.md` §8 already sends figures the household sees outside the constants module, and a key inside it must be consumed by a run, which a prefill never is.
  - The ranges, each cited to this KTD in the bounds file. They are plausibility limits that catch a slip of the keys; none guards a rosy side, because a setting that cuts more is what the four facts show. A step size of 0 is allowed on purpose: it turns that half of the rule off.

    | Setting | Range | Why these ends |
    |---|---|---|
    | The cut's age, the raise's age | whole years, 50 to 120 | under 50 no household here is retired; 120 is past every lifespan the engine draws, so it means "always" |
    | Each trigger share | 1% to 100% | 0% would fire on any move at all; past 100% the lower rail is below zero |
    | The cut's size, the raise's size | 0% to 50% | 0% turns that half off; a step past half of living spending is a typed slip |
    | A typed starting rate | more than 0% to 20% | 0 means no rails (R5n), which is not a rate to type; past 20% the savings last five years |
    | Floor and Ceiling's lower share | 0% to 100% | 0% is never below the plan; 100% leaves only the essentials as the limit |
    | Floor and Ceiling's upper share | 0% to 200% | 0% is never above the plan; past three times the plan is a typed slip |
- KTD13. **The hold figure is asked in the spending figure's own frame.** It includes out-of-pocket medical and excludes loans, as the spending figure does. It is typed and shown in the period the spending figure is typed in, with that period in its label, and stored as a yearly figure as the spending is; a monthly figure read as yearly would hold a twelfth of what the household meant, and both refusals compare in the one unit. The Living drawer's Save refuses a figure above the spending or below the entered medical, by the field. A later edit elsewhere that crosses either line (the Medical drawer, a tray lever) is not refused: the engine clamps (KTD3) and `validateDraft` (`src/intake/sanity.ts`) carries a note, never a block, as it does today for medical above spending.
- KTD14. **A missing hold figure is refused where the household chooses, never as a missing fact.** It never joins `missingRequiredFacts` (which would withhold the entered answer, R8). One predicate, in the style of `budgetOopOwed`, is the only reader of "is the hold figure answered"; no code reads it as `?? 0` or `?? spending` (insight 212).
  - The drawer's Save refuses a style without it.
  - On a plan with no budget and no hold figure the tray's select offers no rule and its notes line points at the Living expenses drawer (the withdrawal-order row's `offered` list is the pattern; the kit has no disabled option).
  - A copy that holds a style but cannot build one (a what-if that removed the budget from a plan with no hold figure) runs with no rule, and its row shows R16's unread state with that reason.
- KTD15. **Measure what the plan as entered can show first, build the engine second, measure the rule third, and write the readings' fixtures and every word last.**
  - U12 opens the build and changes no behaviour: it reads each future's year rows from the entered run, which already runs the tax loop. Until a future's first rule event the rule's pass equals the entered pass, and a skip is itself a rule event that fires in most futures before any rail is crossed. So two things are exact today: what reads only the year's return (the skip's frequency, the drift from skips alone, R5i's size), and each future's first rail crossing with the skip off (with R5d's and R5p's sizes on it). Crossings with the skip on are U4's.
  - U12 ends with the one planned council (Open Questions): how Guardrails' rails are centred and whether the plan's own events may fire it. What is already known makes the question certain to come up, so it is asked once, with U12's record as its evidence, before any engine code depends on the answer.
  - U1 to U3 build the construct with no caller a household can reach. They write only fixtures that pin RightCapital's own words or plain arithmetic.
  - U4 measures what needs the rule's feedback (the rule's count, the depth, every crossing at the defaults, each reading's push on the odds), then writes the fixtures that pin a row of R5, and judges stop condition 3 last, on a measurement taken with those fixtures passing.
  - Every string, seat and chart waits on U4.
  - This replaces the draft's order (engine first, one measurement after), which contradicted the request and the council: both asked for a measurement that changes no behaviour before any fixture.
- KTD16. **A style-only what-if replaces the "both read" line.** Where two rings print the same count and their styles differ, the difference line in `src/ui/screens/retirement/probabilityView.ts` gives way to a line pointing at the rule rows that exist (one when a side has no rule), the `floorUnread` precedent in `src/ui/workbench/railChrome.ts`. The same holds on every tab that compares the two sides from table lanes, which carry no rule: where the sides differ only in style, the sentences that say they hold about the same (`cmpMoreAt` and `cmpAtRetirementSame` in `src/ui/copy.ts`) give way to a line saying the sides differ only in a spending rule these charts do not run, pointing at Probability's rule rows and the rule's chart. On the date route, where a what-if side shows no rule count (R12), the line says the rule is read for the plan's own date above.

### High-Level Technical Design

One future's year on the rule's pass, and where the two calls into the rule's module sit:

```mermaid
flowchart TB
  A[before the loops, cashTermsForYear gives each year: entered spending, pre-clamp net, living L, cuttable X] --> A2[the future's opening facts: start year, first death, age by year]
  A2 --> B{rule pass, and the rule has started?}
  B -->|no| C[net = netWithdrawals t, the literal read]
  B -->|yes| O[opening savings, after any market drop]
  O --> D{which rule?}
  D -->|Guardrails| D1[call 1: m carried from last year's settle]
  D -->|Floor and Ceiling| D2[call 1: m = opening savings over the start year's, held between the bounds]
  D1 --> E[delta = max of -X and m-1 times L]
  D2 --> E
  E --> F[net = max of 0 and pre-clamp net + delta]
  C --> G[the loop's year: tax, premiums, draws, growth]
  F --> G
  G --> H[call 2: the year's watched rate and return, and the entered pass's dollars and credits for the year]
  H --> H2[Guardrails: if the year was stopped at essentials, m = the taken multiplier first]
  H2 --> R{first death this year?}
  R -->|yes| R1[starting rate and steady-market savings set again, m kept, no cut or raise]
  R -->|no| I{the year has rails, and the rate is past one, under that rail's age?}
  I -->|above the upper rail, measured from the year's centre| J[next m times 1 - cut]
  I -->|below the lower rail, measured from the lower of the centre and the starting rate| K[next m times 1 + raise]
  H --> S2[the steady-market savings step: less the entered dollars, grown at the steady factor, plus the credits]
  I -->|neither| L{skip on, nominal return at or below zero?}
  R1 --> L
  J --> L
  K --> L
  L -->|yes| M[next m times 1 over 1 + i]
  H --> N[ledger row and per-future observations]
```

The passes of one `simulate` call, all on one set of draws and deaths:

```mermaid
flowchart TB
  S[one set of market draws and lifespans] --> P1[full pass: the plan as entered]
  S --> P2[essentials pass: only with a budget]
  S --> P3[rule pass: only with a style]
  P1 --> O1[headline, date key, solver's Tier 1]
  P2 --> O2[the relief line, the essentials date]
  P3 --> O3[Distribution.rule: the rule row, the rule's date, the charts]
  P3 -. the first failure in any future .-> U[the whole rule reading unread, with its reason]
```

### Assumptions

These are the pilot's bets, not confirmed by Briggsy or ruled by the council. Each is small, reversible, and named where it lands.

- The pilot's rows of R5 (R5d's premiums and conversion tax, R5e's bounds, R5j, R5k, R5l, R5o, R5q, and in R5n the entered-dollars no-rails years and the cut-and-skip-in-one-year reading). R5p and R5r are the rails' council's; R5f's carry, R5g's age after a death, R5i's two inflation figures, R5m and R5n's covered-year gate are the second rails' council's (2026-12-11).
- The pilot's reading of four places the rails' ruling leaves unsaid: at a death in a year the entered plan draws nothing, `A` is 1 (KTD4); a `stockShocks` year leaves the steady-market savings on the steady factor, so a market drop reads as the markets' (R5h); an inherited balance leaving the run leaves the steady-market savings too; and Floor and Ceiling holds its multiplier after the future has run out as entered (both KTD4, from U2's review).
- The settings' ranges (KTD12's table) are the pilot's; RightCapital's form shows none.
- The rule's row lives on Probability only, and the Snapshot's ring card carries R23's line (the council's row sits "under the hero", which is Probability's).
- Stress Test, the Social Security comparison and Tax Strategies stay on the plan as entered (R23): the council did not rule on those screens, and the reasons are R23's.
- A household's own what-if carries the rule whatever levers it holds, and only the solver's Recommended pick is stripped (KTD10; the Scope Boundaries say why).
- A cut is counted in the year it lands, so fact 4's window is four spending years: the death year (a cut fired the year before) and the three after it.
- The hold figure is a fact of the plan, not part of the style (KTD11), so the tray can offer a rule on a plan with no budget once the figure is answered.
- The defaults live in intake, not in the engine's constants (KTD12).
- Fact 4's window is the first-death year and the three years after it, which reaches the Medicare surcharge's two-year look-back; U4 reports cuts by years since the death so the window is checked.
- The Cash Flows year table stays on the plan as entered, and Retirement Details' two charts are the only year-by-year view of a rule (KTD8).
- New rule seeds are added to the dev seeds, and the one-frame law is not assumed to hold on them until measured (insight 192; U7).

### Risks

| Risk | Mitigation |
|---|---|
| A new argument or local changes the bytes of a run with no rule | KTD2 and KTD3's absent-path rules; U2's tests compare the entered and essentials passes with a rule present against the same passes without one, vector by vector; stop condition 2 |
| The rule row and four facts do not fit Probability's first frame, which has less than one line to spare on its tightest seed (about 22 px against a 24 px line). The tallest state is the household's own landing: the Recommended pick beside the plan | U7 opens by measuring candidate seats in three states on each route at 1440×731, on Windows and on CI, before any words; stop condition 5 |
| The date route has no row block, so the rule's date and its facts need a new seat inside Probability's panel | U7 measures Probability's frame on the date seeds with the rule's date and facts planted; the lead shared by the five tabs gains no line; stop condition 5 |
| The rule's pass is one more full run of the year loop for every future: about 1.5 times a budget plan's run and about twice a plan without one, on the headline, every date candidate and every what-if that carries it. The app has no time limit; the fit gate waits 150 s for a final answer, and its slowest date seed takes about 104 s on CI today | Accepted: a slow pass is never a wrong answer. U4's script records one styled and one unstyled 16,000-future candidate's time and their ratio, on a budget date seed and the no-budget date seed; a ratio well past 1.6 with a budget or 2.1 without means the pass costs more than a pass, and that is looked at before U5's seeds. The still-working rule seed is built on the cheapest date seed's household, and its own first CI fit run judges the wait; if it is too slow it takes its own wait (insight 121), never a longer wait for every arm |
| Plan events that are not the markets would move RightCapital's rule to the letter: on the retired seed 98.0% of futures raise first, 99.5% of those on a steady market too, running to about 146% of the plan (U12). Floor and Ceiling to the letter would hold any plan that draws its savings down at its lower limit 2 to 9 years in | Ruled by the rails' council: both rules are centred on the future's own steady-market replay (R5p, KTD4), so no plan event fires either. No fact's label says the markets caused a cut unless U4 measured it |
| What the ruled centre fires is unmeasured until U4, and its steady path grows a little slower than the typical future of the mix, a tilt toward raises (the calm direction) | The raise's level cap keeps B9's raises inside RightCapital's (KTD4). U4 measures cuts and raises apart on every event, the tilt by name, and the plan-event and survivor years; four named results reopen the ruling (stop condition 6) |
| A plan that drains on a steady market gets no cut from the drawdown itself, so a future can run out without ever taking a cut (the council's recorded dissent: the letter's rule cuts there) | The headline owns the drain. The rule's row says the rule reacts to the markets and does not repair a plan that runs out on a steady market (and, from the third rails' council, never that every cut is the markets': after a first death with spending above the plan, the rule can cut on a steady market), fact 3 counts the run-outs, and U4 counts the run-outs that took no cut first (reopen result iv) |
| Fact 2's count reads nearly the same on every plan | U4 records, per seed, the year the steady future reaches Floor and Ceiling's limit (under the ruling it should not); if fact 2's count reads 9 or more in 10 on every seed, for either rule, the row gives that fact as how many cuts or limit years the typical future takes (from the same per-future counts), and the drift and the depth carry the rest |
| The skipped raise erodes spending in the typical future far more than a reader expects | U12 measures it from the entered run; R13's first fact exists to show it; the drawer's skip box is the household's to uncheck (R4) |
| A cut lowers income enough to change a marketplace discount or a Medicare surcharge, so a rule future fails that the entered one survives | No law says the rule's count is the higher one (R14); U4 lists every seed where it is lower, and whether its lost futures took a raise |
| A steady future fires no rule, so a chart shows nothing happening | R22's words say so; U12 records which futures fire |
| The early-withdrawal plan takes the same schema number | KTD11 words the step as the current version plus one, and U5's schema commit corrects that plan's two mentions of the number |

### Sequencing

U12 (the first measurement, no code changed), then U1, U2, U3 (the engine, no caller a household can reach), then U4 (the rule's measurement and the readings' fixtures). U5 (the saved plan and intake) may start beside U4, but its rule seeds wait for U4's judgment of stop condition 3, and it writes no string that cites a measured figure. U6, then U7; U8 and U9 wait on U4 and U5. U10 and U11 close. Unit numbers are identities, not the order.

---

## Implementation Units

| Unit | Title | Key files | Depends on |
|---|---|---|---|
| U12 | The first measurement: what the plan as entered shows | `scripts/measure-spending-rule.ts`, `docs/decisions/spending-rule-measure.md` | none |
| U1 | The rule's module and the year's new observations | `src/engine/spendingRule.ts`, `src/engine/simulate.ts`, `src/engine/sequencing.ts` | U12 |
| U2 | The rule's pass through both loops, and its result | `src/engine/decumulation.ts`, `src/engine/taxOverlay.ts`, `src/engine/simulate.ts`, `src/shared/model.ts` | U1 |
| U3 | The rule's ledger track, the date route's third curve, and the plan as entered's owner | `src/engine/simulate.ts`, `src/engine/dateSearch.ts`, `src/intake/solveDispatch.ts`, `src/ui/workbench/whatIfRun.ts` | U2 |
| U4 | The rule's measurement, and the readings' fixtures | `scripts/measure-spending-rule.ts`, `docs/decisions/spending-rule-measure.md`, `src/engine/__tests__/spendingRule.test.ts` | U3 |
| U5 | The saved style, the hold figure, the defaults and the params | `src/shared/model.ts`, `src/shared/scenarioCodec.ts`, `src/intake/intakeMap.ts` | U3 |
| U6 | Choosing a style: the drawer, the Living card and the tray | `src/ui/screens/profile/drawers/ExpensesDrawers.tsx`, `src/ui/screens/retirement/ActionItemsTray.tsx` | U4, U5 |
| U7 | The rule's row, its facts and the rule's date | `src/ui/screens/retirement/probabilityView.ts`, `src/ui/workbench/whatIfRun.ts` | U4, U5, U6 |
| U8 | Retirement Details' two charts | `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/workbench/tableRun.ts` | U4, U5 |
| U9 | The other screens' lines and the methodology seat | `src/ui/copy.ts`, `src/ui/assumptionRegistry.ts` | U4, U5 |
| U10 | The Caddie pre-walk, the docs and the register | `docs/` | U6 to U9 |
| U11 | The whole-file review and `/distill` | none | U10 |

### U12. The first measurement: what the plan as entered shows

- **Goal:** everything about the rules that can be read from the plan as entered is measured on the dev seeds and committed, before any engine code or fixture exists.
- **Requirements:** R5, R13, R14 (KTD15).
- **Dependencies:** none.
- **Files:** `scripts/measure-spending-rule.ts` (new, committed, writes nothing), `docs/decisions/spending-rule-measure.md` (new: the tables and what each decides). No file under `src` changes.
- **Approach:**
  1. The script builds each dev seed's params through the app's own calls and reads each future's year rows from the entered run: one future at a time, through `simulate` with that future's own draws named and ledger rows asked for (`buildDraws` is exported from `src/engine/simulate.ts`). Its first step proves the method: each seed's count of futures that run out, taken from the rows, equals the seed's own survival.
  2. It covers the budget seeds and the no-budget seeds, retired and still working, and the seeds with a budget window, a delayed Social Security claim, a conversion and pre-65 premiums.
  3. It prints, per seed:
     - how often the year's nominal return is zero or less, per future (the skip's frequency), and the same test on the real return (KTD5's rejected reading, with its size);
     - the typical future's spending against the plan at ages 80, 85 and 90 from skips alone, with a skip sized by the price index's rate and by the market's inflation figure (KTD5);
     - whether the steady future and each rough future would fire a skip or cross a rail;
     - with the skip off (where the entered run is exact): each future's first rail crossing at the defaults, by direction and by cause, under each starting rate of R5r (the start year's own watched rate; the start year's whole outflow over savings, before income), and the same with premiums left out of the rate and with RightCapital's literal rate, a required withdrawal moved to the brokerage account and a conversion's amount counted (R5d);
     - for the futures whose first crossing is a raise that a plan event caused: how many years running the rate stays under the lower rail as entered (how long a run of raises it would start);
     - with the skip on: only each future's first rule event of either kind, and the share of futures where it is a skip;
     - the share of futures whose starting rate is zero (R5n).
  4. A crossing's cause is assigned by one rule, from two tests on the crossing year. Does the plan alone cross: the year's own dollars over the savings a middle market would have left (that future's own savings replayed from the rule's start: its own withdrawn dollars out each year, the rest grown at the steady future's rate, its own year-end credits in)? Does the market alone cross: last year's dollars over the year's real savings? Market alone: the markets. Neither alone: both were needed, and the record names the plan change that is enough with the market. Both: either would have done it. Plan alone: split by what tipped it on the middle market (one event that year, several small changes, a crossing delayed from an earlier year, or the plan's own savings path). A plan change is named by its own dollar effect in the crossing's direction: a claim starting, other income stepping, the spending stepping (a window ending, a repeat line, a loan ending), a conversion's tax, required withdrawals starting, the year's tax stepping, premiums changing.
     - This replaces the rule as first written (the market-alone test by itself, then the first change the row shows in a fixed order). U12's verifier showed it called a planned drawdown the markets (on `budget`, 479 of 1,251 "markets" cuts cross on a middle market too) and named events that moved the dollars by nothing or the wrong way. The record prints the first rule's "markets" count beside the new one's.
  5. The record is committed. Then `/council` on the rails' question (Open Questions), with the record as its evidence. Its ruling is written into R5p, R5r, KTD4 and U4's fixtures in this plan, in the same commit as its row in `docs/council-log.md`, before U1 starts. (Done: `wf_f98b61fa-4b1`, the commit that wrote this sentence.)
- **Patterns to follow:** `scripts/measure-one-future.ts` and its record `docs/decisions/workbench-one-future.md`.
- **Test scenarios:** Test expectation: none -- the script changes no behavior; its record is the deliverable.
- **Verification:** the record holds each table with the commit it was run at and the method's proof for every seed; the council's row is in the log and its ruling is in this plan; `pnpm verify:doc-stats` passes. The commits carry no identity line (no `src` change).

### U1. The rule's module and the year's new observations

- **Goal:** the rule exists as pure arithmetic with hand-derived fixtures, a path-year exposes the pieces a rule needs, and the watched rate has its one home, with no caller yet.
- **Requirements:** R1, R2, R5a to R5r (R5p and R5r as the rails' council ruled them), R6, R7, R27, R29.
- **Dependencies:** U12.
- **Files:** `src/engine/spendingRule.ts` (new), `src/engine/simulate.ts` (`cashTermsForYear`), `src/shared/model.ts` (the rule's types and `SimulationParams.spendingRule`, with the hold figure and the held medical), `src/engine/sequencing.ts` (the opening-savings and watched-rate functions, KTD9), `src/engine/__tests__/spendingRule.test.ts` (new: the module), `src/engine/__tests__/spendingRuleYearTerms.test.ts` (new: the year's observations and KTD9's functions). Kept green, none of which pins the shape of what `cashTermsForYear` returns: `budgetTwoTrack.test.ts`, `loanPayments.test.ts`, `ratedBudgetLine.test.ts`, `survivorMedicalLean.test.ts`, `survivorSpendingBasis.test.ts` and the `simulate` tests under `src/engine/__tests__/`.
- **Approach:**
  1. Type the rule on the shared model: a style tag, Guardrails' settings (two ages, two trigger shares, two step sizes, the skip flag, the starting rate as calculated or a number), Floor and Ceiling's two shares, and the two figures of KTD1. Shares are stored as fractions (insight 188).
  2. Write the module as a state machine per future: the opening facts, the multiplier for a year, the settle step with the steady-market savings and the year's centre, and the reduction to R13's facts (KTD4, KTD5, KTD7). The settle takes the entered pass's dollars and credits and the steady growth factor as plain arguments. It reads no clock and no entropy.
  3. Add KTD3's observation vectors to `cashTermsForYear`'s return, as extra locals beside the untouched expressions, with `L` captured before the loan is added.
  4. Add KTD9's two functions over plain numbers.
- **Execution note:** write the hand fixtures first; each test's comment carries its arithmetic. A fixture that pins one of the pilot's rows of R5 is not written here: it waits for U4 (KTD15). The centre's arithmetic is the rails' council's, and the module cannot be built without it, so it is pinned here at the module; the council's own fixtures (F1 to F9 and its two more) run through the loops in U4.
- **Patterns to follow:** `stockDropAt` and `droppedState` in `src/engine/decumulation.ts` (a small pure helper both loops call); `src/engine/__tests__/marketShock.test.ts` for hand-worked fixtures; `ledgerRowStartTotal` and `ledgerRowInheritedSpent` in `src/engine/sequencing.ts`.
- **Test scenarios:**
  - RightCapital's worked Floor and Ceiling example, on a plan whose steady-market savings stay at $2,000,000: a starting $70,000 on $2,000,000; openings of $2,100,000, $1,650,000 and $2,500,000 give $73,500, $59,500 and $84,000 (RightCapital's own figures), and the start year's multiplier is exactly 1. The fixture gives the essentials room for the $10,500 cut (a hold figure of $50,000), or the floor case would stop above $59,500.
  - Floor and Ceiling against the steady path: savings equal to the steady-market savings give exactly 1 however far both sit under the start year's (a planned drawdown does not cut); savings 10% under that path give 0.9; savings 10% over it but under the start year's give 1 (no raise RightCapital would not make); steady-market savings of 0 hold the last multiplier.
  - Guardrails, a hand sequence with the skip off and the first person under both ages, on a plan whose centre stays level: $80,000 on $2,000,000 is a starting rate of 4%; each year draws $80,000 as entered and credits $80,000 at a growth factor of 1, so the steady-market savings stay at $2,000,000, the centre at 4% and the rails at 4.8% and 3.2%. A year at 5.0% makes the next year $72,000. A later year at 3.0% makes the next year $79,200.
  - The centre moves with the plan: from $80,000 on $2,000,000 with no credits and a growth factor of 1, the steady-market savings open the next year at $1,920,000; the entered dollars fall to $40,000 (a claim started), so the centre is 2.08%, and a rate of 2.08% fires nothing, where a level lower rail at 3.2% would have raised.
  - The raise's cap: a starting rate of 5% ($50,000 on $1,000,000); in a later year the entered dollars are $50,000 over steady-market savings of $645,000 (a centre of 7.75%) and the rule's rate is 6.17% ($50,000 on $810,000). The rate is under 0.8 × 7.75% = 6.20%, and still no raise fires, because it is not under 0.8 × 5% = 4%; and no cut, being under 1.2 × 7.75% = 9.30%.
  - A typed rate scales the centre: an own start-year rate of 4% under a typed 6% gives a centre of 6% in the start year, so that year's 4% is under the 4.8% rail and raises; with an own start-year rate of 0 the typed 6% stays level and nothing is not-a-number.
  - The first death: the year fires nothing whatever its rate, the multiplier is the same on both sides of it, and the next year's centre is the entered dollars over the reset steady-market savings times the rule's dollars over the entered dollars of the death year.
  - The no-rails years of KTD4 (entered dollars of 0, steady-market savings of 0 or less, a centre that is 0, a future run out as entered) each fire no cut and no raise, still take a skip, and are counted; with the zero cases (a year with no living spending, a future whose start-year savings are 0) every figure is finite.
  - A rate of exactly 4.8% on a 4% centre fires nothing (strictly more than).
  - Essentials hold: living spending of $80,000 with $5,000 of extras under a 10% cut asks for $75,000, and the year's event says it was held at essentials.
  - A raise leaves fixed dollars alone: with $12,000 of loans and $4,000 of medical beside $80,000 of living spending, a 10% raise adds $8,000, on a budget fixture (the medical from the rule's own figure) and on a no-budget fixture.
  - A hold figure above the year's spending: the cuttable dollars are 0, a cut changes nothing, a raise still adds, and nothing is refused.
  - A no-budget survivor year: spending $100,000, hold figure $80,000, medical $10,000, survivor ratio 0.6. The spending steps to $64,000 and the hold figure to $52,000 (each is the medical plus 0.6 of the rest), so $12,000 can be cut; stepping after the clamp would wrongly give $21,600.
  - A multiplier of exactly 1 gives a delta that is exactly 0, with the cuttable dollars at 0 and above 0.
  - The opening savings in a year an inherited balance leaves the run excludes that balance, and the watched rate over plain numbers equals the existing row functions on a hand row.
  - The reduction to R13's facts against a small hand-built result. Both rules: the median ratio by year with a run-out future kept in it, the deepest year's two figures, the run-outs, and whether the lost futures spent above the plan (R14). Guardrails: the count of futures whose spending was cut outside the window, and the after-death count. Floor and Ceiling: the count of futures at the lower bound, and the survivor years' ratio.
  - Every ratio is on living spending: with a $24,000 loan and $10,000 of medical beside $80,000 of living spending, a 20% cut reads 0.80, not 0.86.
  - The new observation vectors on a budget fixture and a no-budget fixture, each in a both-alive year and a survivor year, against hand values; every field `cashTermsForYear` returned before is unchanged.
- **Verification:** the new test file passes; typecheck and lint pass; the commit says `engine identity: predicts none`.

### U2. The rule's pass through both loops, and its result

- **Goal:** `simulate` runs the rule's pass on the same futures and returns `Distribution.rule`, and a run with no rule is unchanged.
- **Requirements:** R3, R15, R16, R25, R26, R27, R28.
- **Dependencies:** U1.
- **Files:** `src/engine/decumulation.ts`, `src/engine/taxOverlay.ts` (the loop and its year inputs), `src/engine/simulate.ts` (the path loop, `validateParams`, the `horizon <= 0` branch), `src/shared/model.ts` (`Distribution.rule`), `src/engine/engineProtocol.ts` (the transfer list), `src/engine/engineWire.ts`, `src/engine/__tests__/spendingRulePass.test.ts` (new). Kept green: `marketShock.test.ts`, `budgetTwoTrack.test.ts`, the `decumulation`, `taxOverlay` and worker tests. `src/engine/engine.worker.ts` does not change.
- **Approach:**
  1. Thread the rule into each loop as KTD2 says: the rule's net formed after the drop and before the first reader, and the settle call after the year's growth, the rate from KTD9's function over the loop's own locals. With a rule present the entered pass writes each year's watched dollars and year-end credits to its own per-future array (KTD4, KTD6), and the rule pass's settle reads them with `steadyGrowthFactor(params)`.
  2. Add the third pass to `simulate` (KTD6), with its own catch and finite check, its own sink for KTD7's observations, and the rule's inputs spread into its own call only.
  3. Add `validateParams` arms for R28's uncomputable rules only.
  4. Carry `Distribution.rule`, its unread shape included, over the wire field by field.
- **Execution note:** write the byte-identity tests and the degenerate golden before the wiring.
- **Patterns to follow:** the essentials pass in `simulate` (how a second pass shares draws and inputs); `stockShocks` (declared on the params, validated, threaded to both loops, appended last); `decisionSurfaceIdentical` in `src/engine/validation/rankingStability.ts` for comparing passes vector by vector (it does not compare `floor`, so the test compares that itself); the wire round trip in `budgetTwoTrack.test.ts`.
- **Test scenarios:**
  - The degenerate golden: Guardrails with a cut of 0, a raise of 0 and the skip off (the triggers fire and `m` stays exactly 1), and Floor and Ceiling with both shares at 0, each give a rule pass equal to the entered pass on every vector, byte for byte.
  - With a rule present, the entered pass and the essentials pass equal the same run's passes without the rule, on every vector the decision reads and on `floor`.
  - RightCapital's worked example through `runDecumulation`, with fixed returns chosen by hand so the openings land on $2,100,000, $1,650,000 and $2,500,000.
  - The same hand sequence through `runTaxAwareDecumulation` on an all-Roth household with no Medicare, which runs the spine's arithmetic: both loops agree to the dollar.
  - U1's Guardrails rail sequence through both loops: the cut year, the raise year and the quiet fields in each (insight 014).
  - No draw is consumed: the draws after a run with a rule equal the draws after the same run without.
  - The entered pass's dollars and credits reach the rule pass from the entered pass, never from the rule's own: on a fixture where a cut fires, the centre the settle sees in the next year is the entered dollars over the steady-market savings (a centre built on the rule's own dollars is seen red once).
  - A planted throw in one future's rule pass leaves the entered result intact, marks the whole rule reading unread with its reason, and the candidate is not infeasible; a planted non-finite value does the same.
  - Each `validateParams` arm, seen red once; a hold figure above the spending is not one of them.
  - `horizon <= 0` with a rule fills the rule's arrays.
  - The wire round trip keeps every `rule` field and the unread shape, and a result without a rule has no `rule` key.
- **Verification:** the tests pass; typecheck and lint pass; the commit says `engine identity: predicts none`.

### U3. The rule's ledger track, the date route's third curve, and the plan as entered's owner

- **Goal:** a year-by-year row can show what the rule did, the date route yields the rule's date with its facts, and no run that must stay as entered carries the rule.
- **Requirements:** R10, R12, R23, R26, R29.
- **Dependencies:** U2.
- **Files:** `src/engine/simulate.ts` and `src/engine/taxOverlay.ts` (the ledger's rows), `src/shared/model.ts` (the row's rule-track keys), `src/engine/engineProtocol.ts`, `src/engine/dateSearch.ts`, `src/engine/dateSearchProfile.ts`, `src/engine/spendSolve.ts`, `src/intake/solveDispatch.ts`, the as-entered function in `src/shared` (KTD10), `src/ui/workbench/whatIfRun.ts` (`copyRunFor`), `src/ui/workbench/stressRun.ts`, `src/ui/healthSheetChrome.ts` (the conversion counter's request), `src/ui/screens/retirement/analysisRuns.ts`, `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/screens/dashboard/snapshotView.ts`. Tests: `ledgerRows`, `dateSearch`, `budgetTwoTrack` and `worker` (the two `passesPerCandidate` pins keep their values), `src/ui/__tests__/solveDispatch.test.ts`, `spendSolveSeedGate`, `analysisTabs`, `inheritedRowTotals`, `inheritedScreens`, `snapshotView`, `stressRun`. `src/intake/stress.ts` does not change.
- **Approach:**
  1. Add the `'rule'` ledger track and its keys (KTD8).
  2. Point the three screens that read a withdrawal rate at U1's functions (KTD9).
  3. Give each date candidate the rule's survival and its reduced facts, and the date outcome the rule's date, present only with a rule; an unread candidate voids only the rule's date (KTD6, KTD7, KTD10).
  4. Write the one function that returns the plan as entered's params, and strip through it in every run KTD10 lists. No draft can hold a style until U5, so here the strips are proven on hand-built params; the tests of each draft-built run are U5's.
- **Patterns to follow:** `ledgerTrack: 'floor'` end to end (`simulate`, `engineProtocol.ts`, `tableRun.ts`); the essentials date on the date route.
- **Test scenarios:**
  - On a rule-track run every row's `watchedRate` equals the shared function over that row's own fields exactly, on a budget fixture, a no-budget fixture, one with an HSA and one where an inherited balance leaves the run mid-plan.
  - A rule-track row's spending taken, and its income-not-kept figure, equal the loop's figure in a cut year, a raise year and a held year.
  - A full-track or floor-track row has none of the rule-track keys, and the three screens' rates are unchanged on every existing fixture.
  - The entered date and every entered candidate figure are unchanged with a rule present.
  - The rule's date is the stop whose rule curve clears the bar: on a hand fixture where the rule's cuts rescue one more stop, the rule's date is one year earlier than the entered date, and its facts are that candidate's.
  - A candidate whose rule reading is unread leaves the entered date standing and the rule's date unread.
  - `passesPerCandidate` reads 1 with no budget and no rule, 2 with one of them, 3 with both.
  - The as-entered function on hand-built params with a rule returns params with no `spendingRule` key and every other key untouched, and returns params without one as they came.
  - `solveSpend` given params with a rule and a hold figure above its lowest probe returns the answer it returns without the rule.
  - The date sweep's band re-run carries no rule when its candidates do.
- **Verification:** the tests pass; typecheck and lint pass; the commit says `engine identity: predicts none`, and names any call it changes in `scripts/engine-sweep/record.ts`.

### U4. The rule's measurement, and the readings' fixtures

- **Goal:** every figure that needs the rule's feedback is measured through the real engine and committed, and each of B9's readings is then pinned by a hand fixture.
- **Requirements:** R5, R13, R14, R27.
- **Dependencies:** U3.
- **Files:** `scripts/measure-spending-rule.ts` (U12's script, extended), `docs/decisions/spending-rule-measure.md`, `src/engine/__tests__/spendingRule.test.ts`, `src/engine/__tests__/spendingRulePass.test.ts`.
- **Approach:**
  1. The script adds a rule to each dev seed's params and runs `simulate`, at each rule's defaults, and prints:
     - each seed's entered count beside the rule's, every seed where the rule's is lower listed with whether its lost futures took a raise (R14);
     - how often a cut and a raise fire per future, and how often a cut is stopped at essentials;
     - what the rails' council asked for (R5p), with the skip on and off, cuts and raises apart, every event and not only a future's first:
       - the steady lane's events on every seed (any is a bug to fix, not a reopen);
       - the tilt, by name: the share of futures whose savings sit above the steady-market savings at years 10, 20 and 30 with the rule off, and the same counts of cuts and raises with the steady-market savings grown at the blend's own middle growth in place of `steadyGrowthFactor` (worked from the run's own market figures, no new constant; a planted edit like the flips below);
       - events in plan-event years (a claim starting, 65, the first required withdrawal, a death) and in survivor years, against an ordinary year's rate;
       - cuts that fire with the multiplier at or under 1 while savings sit at or above the steady-market savings, and raises that fire with it at or over 1 while savings sit at or below;
       - the run-outs that took no cut first, on each seed whose steady future lasts;
       - the no-rails years by cause, and Floor and Ceiling's years at each bound;
     - the typical future's spending against the plan by year, with the skip on and off, beside U12's skips-alone figures;
     - the deepest year's two dollar figures at the 1-in-10 future, over all futures and over the futures that last;
     - Guardrails' cuts by years since the first death, and Floor and Ceiling's survivor-year spending against the plan (R5k, fact 4's window);
     - which way each reading pushes the rule's count, one flip at a time. R5b needs no edit: the script types the steady future's start-year rate as every future's starting rate. The rest are planted edits on the working tree, never committed: R5c, R5f, R5j, R5l and R5m in `src/engine/spendingRule.ts`; R5d where each loop hands the settle its rate (RightCapital's literal rate; and, apart, premiums and a conversion's tax left out); R5e in `cashTermsForYear`'s `L` and `X` (the start year's spending in place of that year's, on a seed with a budget window); R5g in the opening facts `simulate` hands the module (the second person's age); R5i's size (the market's figure in place of the price index's). Each plant: copy the file aside, edit, see the matching fixture or a probe value move so the plant is known to have landed, measure, restore from the copy, and prove the restore with an empty `git diff`. Never undo a plant with `git checkout` (`docs/landmines.md`).
  2. One timing line: a styled and an unstyled 16,000-future candidate's time and their ratio, on a budget date seed and on the no-budget date seed (the Risks table's cost row).
  3. The fixtures that pin a row of R5, each worked by hand in its comment:
     - the skip's size and frame: with the market's inflation and the price index's rate both at 3%, a year whose nominal return is exactly zero makes the next year's $80,000 into $77,669.90, and a year a hair above zero does not; with the market's figure at 3% and the index's at 2.4%, the same year gives $78,125.00 (the trigger reads the first, the size the second);
     - a skip and a cut in one year multiply ($80,000 × 0.9 / 1.03), and a skip and a raise;
     - a skip followed by a good year leaves the raise unmade (R5c);
     - the ages: with the cut's age at 80 and the raise's at 75, in the year the first person turns 75 a rate past the upper rail fires a cut and a rate under the lower rail fires nothing; at 80 neither fires, and the skip still does;
     - before the start year the rule is inert, and a worker who dies before retiring makes the start year and the reset year the same year;
     - the starting rate is each future's own;
     - what the rate counts: a conversion's amount and a required withdrawal moved to the brokerage account stay outside it, and the conversion's tax inside (R5d);
     - a budget-window year: the multiplier, and Floor and Ceiling's two bounds, follow that year's living spending as entered (R5e);
     - two years running past the upper rail compound: $80,000, then $72,000, then $64,800 (R5m);
     - R5p and R5r as the rails' council ruled them, its own fixtures, each worked by hand and never read from `steadyFuture` or `steadyGrowthFactor`:
       - F1: a planned claim step on a steady market fires nothing, and the comment shows RightCapital's level rail crossing in that year;
       - F2: a market drop sized by hand to take savings just past the steady-market savings over 1.2 cuts in the crossing year, and one just short of it does not (insight 014);
       - F3: the year after a cut, the rule's rate is back between its rails (a cut brings the rate back, the reason the centre reads the entered dollars);
       - F4: premiums growing $173 a year on a plan that draws its savings down fire nothing;
       - F5: a death year fires nothing, and the steady year after it fires nothing either;
       - F6: a typed rate above or below the future's own start-year rate sits off its centre by exactly typed over own, and an own rate of 0 gives level rails and no not-a-number;
       - F7: Floor and Ceiling gives RightCapital's $73,500, $59,500 and $84,000 on a level plan whose steady-market savings stay at $2,000,000, and a plan that draws its savings down on a steady market holds a multiplier of 1;
       - F8: on the steady named future, the steady-market savings equal the loop's own opening savings to 1e-9 in every year before the first death;
       - F9: a future run out as entered, a centre of 0 and steady-market savings of 0 or less each give finite figures and no event;
       - a widow whose spouse dies before their own claim and before 65 fires nothing for ten steady years;
       - a future whose savings are 25.6% ahead of a draining steady path ($810,000 against $645,000, from $1,000,000 at 5%) does not raise;
     - the first death: with `d` the engine's first-death year (the survivor's first year), the starting rate, typed and calculated, is set again from year `d`'s rate under the rule's own spending and the steady-market savings from year `d`'s opening savings under the rule, the multiplier's value is the same on both sides of that year, year `d`'s settle fires nothing, and a cut that lands in years `d + 1` to `d + 3` is counted in the after-death window;
     - Floor and Ceiling at a death: no reset;
     - a year stopped at essentials, by a cut and by skips alone, leaves the multiplier at the taken level, and a raise or a skip in the next settle starts there;
     - a year that draws nothing as entered fires no cut and no raise, and a later year that draws has its rails again; a future whose own start-year rate is zero never raises until a death sets a positive one; opening savings of zero settle nothing (R5n);
     - a `stockShocks` year fires the skip in the following year, through `simulate` directly;
     - through both loops: the age year and a death year, with the quiet fields in each (insight 014).
  4. Last, with those fixtures passing, the record judges stop condition 3 on a measurement taken at that commit, gives each reading's push for the methodology seat, and records the year each seed's steady future reaches Floor and Ceiling's limit. It then judges the rails' ruling's four reopen results, each by name (stop condition 6):
     - (i) in any year, on any seed, more than 1 in 100 futures cut with the multiplier at or under 1 while their savings sit at or above the steady-market savings, or raise with it at or over 1 while their savings sit at or below;
     - (ii) plan-event years or survivor years carry more than twice an ordinary year's event rate;
     - (iii) the arm at the blend's own middle growth moves cuts or raises by more than 1 in 10 futures on any seed;
     - (iv) on a seed whose steady future lasts, more than 1 in 10 run-outs took no cut first.
- **Execution note:** a fixture that disagrees with the engine is stop condition 1; if the engine was wrong, the measurement is run again before its figures are used or judged.
- **Patterns to follow:** `scripts/measure-one-future.ts` and its record; `docs/plans/5-workbench-plan.md`'s what-if timing method.
- **Test scenarios:** the fixtures of step 3.
- **Verification:** the record holds every table with the commit it was run at; each of R13's four facts has a measured example on at least one budget seed and one no-budget seed, for each rule; stop condition 3 and each of the four reopen results are judged in the record; the new fixtures pass; the commit that changes engine code says `engine identity: predicts none`.

### U5. The saved style, the hold figure, the defaults and the params

- **Goal:** a plan can hold a style and a hold figure, and intake turns them into the engine's rule, with nothing written for a plan that has none.
- **Requirements:** R3, R4, R8, R16, R19, R26, R28.
- **Dependencies:** U3.
- **Files:** `src/shared/model.ts`, `src/shared/scenarioCodec.ts`, `src/shared/stableIds.ts` (the lever's id row), `src/shared/spendingBounds.ts` (the ranges, appended), `src/intake/spendingRuleDefaults.ts` (new), `src/intake/intakeMap.ts`, `src/intake/whatIf.ts` (the lever and its writer, beside the Roth lever's), `src/intake/sanity.ts`, `src/store/memoryModel.ts`, `src/ui/workbench/railChrome.ts` (the lever kind's target, its columns and its refusal words), `src/ui/workbench/whatIfRun.ts` (the lever kind's place in what a what-if reads beyond its answer key, and the ask to keep the rule), `src/ui/workbench/useWhatIf.ts`, `src/ui/shell/Shell.tsx` (the compare slot's choice), `src/ui/workbench/tableRun.ts` (the lanes' strip), `src/ui/copy.ts` (the lever's refusal words only), `src/ui/assumptionRegistry.ts`, `src/ui/workbench/factRegistry.ts`, `src/ui/devSeeds.ts`, their test files, the cross-builder test of KTD10. In the schema commit itself: `docs/architecture.md` §7.3 and the early-withdrawal plan's two mentions of the version number.
- **Approach:**
  1. The schema step (KTD11): the two fields, the lever kind and every exhaustive switch over lever kinds, the codec's arms and ranges, the refusal of an older label that carries a new field, the pin at the new version. The floor is raised in its own commit after.
  2. The defaults record and its test (KTD12).
  3. `intakeMap` spreads `spendingRule` only when a style is chosen and, on a plan with no budget, only when the hold figure is answered; under a budget it writes the held medical onto the rule (KTD1, KTD3, KTD14). A style that cannot build carries its reason to the row (R16).
  4. The hold figure's predicate and `validateDraft`'s two notes (KTD13, KTD14).
  5. Rule seeds for the dev list, after U4's judgment: a retired budget couple on Guardrails, built on the household of the seed that is tightest on Probability's first frame today and holding a saved recommendation as the seeds that land on the Recommended pick do (U7 measures that landing); a retired couple with no budget on Floor and Ceiling with a hold figure; and a still-working budget couple on Guardrails, built on the cheapest date seed's household (the Risks table's cost row).
  6. The keep-the-rule wiring (KTD10): the ask threaded through `useSlotRun` and `createWhatIfSlot`, the compare slot's choice in the Shell, and the table lanes' strip.
  7. The cross-builder test's rows, for a plan that holds a style (KTD10): each draft-built run, and whether it carries the rule.
- **Patterns to follow:** the loans step `86c96e0bf` and its floor commit `1dd1b5b7d`; `STRESS_RANGES` in `src/intake/stress.ts`; the line plan's presence-keyed spread in `intakeMap.ts`; `budgetOopOwed` in `src/budget/budgetToSpending.ts`; the Roth lever in `src/intake/whatIf.ts` and `src/shared/model.ts`.
- **Test scenarios:**
  - A plan with no style builds params with no `spendingRule` key, and every existing seed's params are unchanged key for key.
  - Each style builds the rule with every saved setting; a setting the household changed reaches the engine.
  - Under a budget the rule's held medical equals what the compiled budget folds into its fixed part.
  - A no-budget plan with a style and a blank hold figure builds params with no rule and no missing fact, the predicate reads not answered, and the reason reaches the row.
  - A hold figure saved beside a budget is ignored by intake and not refused by the codec.
  - The codec round-trips each style and the hold figure; a setting outside its range is refused; a hold figure above the spending is not.
  - The old-copy proof, run on the step's parent: a copy at the old version refuses a save that carries a new field.
  - The tray lever applies a style to a copy and a none choice removes it; a kept what-if round-trips it; a spending lever that puts a copy's spending under the hold figure still builds a rule.
  - The cross-builder test: present on the headline, date candidates, the tray's what-if and a kept what-if in the compare slot; absent on `buildSolveRequest`'s request (whose fingerprint equals the same plan's without the style), the stress copy, the Social Security comparison's copies, the conversion counter's request, the Recommended pick's run and every other run KTD10 strips. (The rule lane's row is U8's.)
  - A typed starting rate survives an edit to the spending figure (R5q).
  - The defaults' test pins each value to its key and its citation.
- **Verification:** the tests pass; typecheck and lint pass. The schema commit and the floor commit carry no identity line unless they change `intakeMap` code; the `intakeMap` commit says `engine identity: predicts none; the three rule seeds are new keys, not compared`.

### U6. Choosing a style: the drawer, the Living card and the tray

- **Goal:** the household can choose, edit and try a style.
- **Requirements:** R4, R8, R9, R17, R18.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/screens/profile/drawers/ExpensesDrawers.tsx`, `src/ui/screens/profile/drawers/expensesFields.ts`, `src/ui/screens/profile/profileView.ts` (the Expenses page's Living card), `src/ui/screens/retirement/ActionItemsTray.tsx`, `src/ui/screens/retirement/trayView.ts`, `src/ui/workbench/railChrome.ts` (the select's offers), `src/ui/copy.ts`, their test files, `e2e/rc-screens.spec.ts` (the arms that read the Living drawer, the setup step that opens it, and the tray's rows), `e2e/csp.spec.ts`.
- **Approach:**
  1. Load `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  2. The drawer: a choice group for the style under the spending fields; the chosen style's fieldset, its legend the rule's sentence and each input labelled with its whole clause, each age clause naming the person and reading back when that person is already past the age; the hold question for a plan with no budget, in the spending figure's period (KTD13). The starting rate is a choice of two: worked out in each future from its first year with no one working, or the household's own rate, whose box is blank until chosen and whose help line says the rate is set again when one of you is on your own (R5f). For a household already retired, the first choice quotes the rate from this year's own figures. Fields revealed by a choice follow the drawer's existing reveal (the approach choice's), focus included. Switching styles in an open drawer keeps the other style's edits until the drawer closes.
  3. The Living card's value names the style.
  4. The tray's select (R18), with KTD14's offers and notes line.
- **Patterns to follow:** the `form.approach` choice group and its conditional fields in `ExpensesDrawers.tsx`; the withdrawal-order row's `offered` list and notes line in `trayView.ts`; the kit's fieldset, number and percent inputs.
- **Test scenarios:**
  - Choosing Guardrails shows its fieldset with RightCapital's defaults; changing a value and saving writes it to the draft.
  - On a plan with no budget, Save with a blank hold figure, one above the spending or one below the entered medical is refused with the reason by the field; with a budget the question does not appear.
  - A hold figure typed beside a monthly spending figure is saved as twelve times it, and one typed beside a yearly figure as typed; the label names the period.
  - A typed starting rate of 0, and each setting outside its range, is refused by its field.
  - Choosing keeps pace with inflation removes the style from the draft and keeps the hold figure; a plan that takes a budget in this drawer keeps its style and loses its hold figure.
  - Each input has an accessible name that reads as its clause, and the fieldset's legend is announced.
  - The setup step that opens the drawer shows the style section with keeps pace with inflation chosen.
  - The tray's select applies a style to the what-if at that rule's defaults, or at the plan's own settings for the rule it already holds; on a no-budget plan with no hold figure it offers no rule and the notes line points at the drawer; Apply replaces the plan's style.
  - The CSP arm opens the drawer with a style chosen and the tray's select, with no violation.
- **Verification:** the tests pass; the fit arms that read the drawer, the setup step and the tray pass on Windows (`-g`, alone); the drawer and the tray are seen working in a real browser at laptop and phone sizes.

### U7. The rule's row, its facts and the rule's date

- **Goal:** the rule's reading sits beside the headline with its measured facts, on both routes.
- **Requirements:** R9, R11, R12, R13, R14, R16, R18.
- **Dependencies:** U4, U5, U6.
- **Files:** `src/ui/screens/retirement/probabilityView.ts`, `src/ui/screens/retirement/Probability.tsx`, `src/ui/workbench/whatIfRun.ts` (`HeadlineExtras`, which carries the rule's reading to the page), `src/ui/ringReading.ts`, `src/ui/workbench/pinnedLines.ts`, `src/ui/workbench/railChrome.ts`, the date route's intro (`src/ui/dateHero.ts`, `src/ui/dateSplit.ts`, `src/ui/answerView.ts`), `src/ui/shell/Shell.tsx` (the announcer), `src/ui/screens/retirement/comparisonsView.ts` and `retirementDetailsView.ts` (KTD16's line where the two sides differ only in style), `src/ui/copy.ts`, `src/ui/__tests__/copyGuard.test.ts`, their test files, `e2e/rc-screens.spec.ts`.
- **Approach:**
  0. Load `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  1. Measure the seat first, before any words: plant the widest plausible row and facts and read the first frame at 1440×731 on Windows and on CI, in three states on each route: the rule seed that lands on the Recommended pick beside the plan (the Recommended half carrying R23's line, the plan's half the row); a landed style-only what-if (one side's row, and both sides' rows on two different rules); and the tightest existing seed with a style planted. On the retired route the candidates are the facts inside the row block, in the shared notes under both halves, or in the key-figure column. The date route has no row block today, so its candidates are a new seat inside Probability's own panel, under the entered date. Record the readings and the choice in `docs/decisions/spending-rule-measure.md`.
  2. The facts come from U1's reduction; each fact's label names the futures it counts (insights 141, 176).
  3. On the retired route the row is the first of the headline's row block, so it fades with it. The two halves' rows are paired by their kind (the rule's, the survivor's, the essentials'), not by their position, so a rule row on one side only does not unpair the notes the halves share today; and the rule's four facts move under both halves only as one unit, when both sides print all four alike.
  4. The lead sentence shared by the five Analysis tabs names its count as the plan as entered whenever the plan holds a style (R11); the ring's own caption stays as it is.
  5. On the date route the rule's date and its candidate's facts take the measured seat, with R12's states. The essentials date line's text has three callers today (`probabilityView.ts`, `ringReading.ts`, `pinnedLines.ts`, the last feeding Cash Flows, the failure page and five pages' fallback words); the rule's date joins none of them, since the first builds the shared lead.
  6. One polite announcement when the rule's reading lands, from the Shell's status region, which sits outside the busy veil. The row's id joins what the headline is described by.
  7. The unread state, both causes (R16), and the style-only what-if's line with each side's rows, on Probability and on each tab that compares the two sides (KTD16, R18).
  8. The words, from U12's and U4's figures: R13's four facts per rule, R14's rules, and "on your own by" for a cut that follows a death, never the word death in a survivor key (`docs/landmines.md`, the survivor keys' lexicon). From the rails' council: the reference is "a steady market", never "the typical future"; and the row says the rule reacts to the markets and does not repair a plan that runs out on a steady market. From the third rails' council: the row never says every cut is the markets'. After a first death with spending above the plan, the rule can cut on a steady market, and the row states it (the seat's "does not react to Social Security starting" is likewise untrue once the rule has moved spending, R5p).
- **Patterns to follow:** the essentials relief line end to end (`src/ui/twoTier.ts`, its caption, its gates); `floorUnread` in `railChrome.ts`; the spend figure's one announcement in `Shell.tsx`.
- **Test scenarios:**
  - The row renders each fact from a small hand-built reading, for each rule, and its name comes from the reading's own style.
  - A rule whose count is lower than the plan's says so; it adds the raises-cost-odds sentence only when the reading's lost futures spent above the plan; and no template prints "safer" or a count of zero as "about 0".
  - A rule row on one side only leaves the survivor and essentials rows' shared notes paired as they are today; two sides on different rules keep each side's four facts under its own count.
  - With a style chosen the shared lead names the plan as entered on each of the five tabs, and reads as today without one.
  - The row is in the faded block while a run is in flight, its seat holds while a style is chosen and no reading has landed, and it holds while the last-read style is a rule and a new run is in flight.
  - A plan with no style renders no row, reserves nothing, and the headline's caption is today's.
  - Each unread cause renders its reason and leaves the headline as it was.
  - A style-only what-if with equal counts shows KTD16's line, never "both read"; none to a rule, a rule to none and one rule to the other each show the rows that exist; and no tab that compares the two sides prints that they hold about the same.
  - The date route prints both dates, each named, with the rule's facts, in each of R12's states, inside Probability's panel and on no other tab; a what-if side there shows no rule count and KTD16's date-route line; a plan with no style prints none.
  - One announcement on landing, none on a re-render.
  - `copyGuard` samples for every new slot.
- **Verification:** the tests pass; the fit arms that read Probability and the date route's intro pass on Windows (`-g`, alone) and on CI, the fade arm on the retired rule seed (an arm that watches the engine work computes every time); each rule seed's row is seen in a real browser at laptop and phone sizes.

### U8. Retirement Details' two charts

- **Goal:** each rule's chart shows, year by year in one chosen future, what the rule did.
- **Requirements:** R20, R21, R22, R29.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/workbench/tableRun.ts` (the rule lane), `src/ui/workbench/whatIfRun.ts` and `src/ui/shell/Shell.tsx` (the lane's run, and the side's style carried to the chart menu), `src/ui/screens/retirement/retirementDetailsView.ts`, `src/ui/screens/retirement/RetirementDetails.tsx`, `src/ui/screens/retirement/Comparisons.tsx` (the chart seat's loading box), `src/ui/screens/retirement/analysisRuns.ts`, `src/viz/charts/` (two options builders), `src/viz/palette.ts` (`RC_PAIRS`), `src/viz/__tests__/colorblind.test.tsx`, `src/ui/copy.ts`, their test files, `e2e/rc-screens.spec.ts` (Retirement Details' chart arms, laptop and phone), `e2e/csp.spec.ts`.
- **Approach:**
  1. Load `dataviz`, `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  2. The rule lane runs the chosen future on the `'rule'` ledger track. The chart menu is built before the rows land and a side carries no style today, so the side's style rides with it from the Shell; the menu offers a rule's chart only when that side's style is that rule.
  3. Guardrails: the watched-rate bars with the two rails from the row's own fields, beside the living spending as an area. The rails are stepped by year from the shown future's own centre (KTD4), the lower one at the lower of the centre and the starting rate; no ratio axis and no centre line is added (the rails' council's taste call, flagged for Briggsy in the council log, built now). The dashed plan-as-entered line over it is B9's addition to RightCapital's chart (the council's call); it takes its own hue, since spending is already the solid one. Floor and Ceiling: the living spending with the two bounds, labelled as living spending's bounds in today's dollars, and the total at the right.
  4. The rails stop at the age, mid-plot: follow the chart whose lines stop mid-plot with no end label, and seat each rail's worded label where the marks audit passes.
  5. A cut and a raise year each carry a triangle, and a skip year its own different mark, each named in the legend with its own `RC_PAIRS` row. The chart's text description names the cut, raise and skip years, and a future in which nothing fired says so, read only from rule-track rows that are present, by KTD6's test (no row with a `RULE_FIRED` bit under Guardrails; every row's living spending taken within a cent of entered under Floor and Ceiling; never `events === 0`). A mark sits on the year its flag is on, and the spending it moved is the next year's (KTD8); a lane whose rule pass failed shows R16's unread words (KTD6).
  6. The plan-as-entered line, the rails and the bounds are drawn with animation off, so a change of future never moves the reference the drift is read against; the rule's own series follow the menu's other charts.
  7. The chart's seat reserves the chart's real height while its code loads (its fallback is a fixed, shorter box today), so a cold load does not push the key figures down.
- **Patterns to follow:** `yearBarsOptions` in `src/viz/charts/incomeSourcesOptions.ts` (the existing rate chart, which takes no line today); `src/viz/charts/healthPartsOptions.ts` (columns with lines that stop mid-plot); the `RC_PAIRS` rows and the colour-blind probe; Retirement Details' chart arms in `e2e/rc-screens.spec.ts`.
- **Test scenarios:**
  - On a rule-lane fixture with a cut, a raise and a held year, the view model's series equal the rows' own fields (no figure re-derived in the UI).
  - The rails end at the age; the bounds run every year.
  - A future with no event yields the nothing-fired sentence and no marks; the description names each cut, raise and skip year; a future with only skips shows its skip marks.
  - A planted throw in the lane's rule pass shows the unread words and never the nothing-fired sentence.
  - The chart menu lists a rule's chart only with that style chosen, on each side of a two-sided view by that side's own style.
  - The cross-builder test gains the rule lane's row: present on a carried side's rule lane, absent on every other lane.
  - The chart arms at phone and at his window: every required word present, visible and unclipped, every mark inside the frame, no label over a mark.
  - Each new pairing has its row in `RC_PAIRS` and passes the colour-blind probe.
- **Verification:** the tests pass; Retirement Details' chart arms pass on Windows (`-g`, alone) and on CI; both charts are seen in a real browser at laptop and phone sizes on a rule seed, in a steady and a rough future. Anything added to the table requests' meta is absent with no style (R26), so no existing key's `table.meta` moves and the commit says `engine identity: predicts none`; a change that cannot stay absent is stop condition 2.

### U9. The other screens' lines and the methodology seat

- **Goal:** every screen that stays on the plan as entered says so when a style is chosen, and the method is written down.
- **Requirements:** R23, R24.
- **Dependencies:** U4, U5.
- **Files:** `src/ui/screens/dashboard/snapshotView.ts`, `src/ui/screens/retirement/stressView.ts`, `src/ui/screens/retirement/socialSecurityView.ts`, `src/ui/screens/tax/strategiesView.ts`, `src/ui/screens/retirement/cashFlowsView.ts`, `src/ui/screens/retirement/healthCareView.ts`, `src/ui/screens/retirement/probabilityView.ts` (the Recommended half and the Odds by stop year chart's notes; the shared lead is U7's), `src/ui/screens/settings/settingsView.ts`, `src/ui/assumptionRegistry.ts` (the seat and its disclosures), `src/ui/copy.ts`, their test files.
- **Approach:**
  0. Load `back-nine-design`, `emil-design-eng` and `web-design-guidelines` first.
  1. List every reader of the headline's result and of a table lane; each is the rule's own row or chart, is covered by the shared lead, or carries R23's line.
  2. One line per surface, shown when the plan or a side the surface draws holds a style, in the notes slot each already has, saying what R23 lists.
  3. The methodology seat, shown only when the plan holds a style, states both rules, names each of R5's readings as B9's, and says R6's exception. It names R5p's departure from RightCapital in plain words: B9 measures both rules against the household's own plan on a steady market, where RightCapital measures against the first year's rate and savings, so B9's rule does not react to Social Security starting, Medicare, a planned drawdown or a death.
- **Patterns to follow:** each screen's existing state clause in its notes slot; the one-time-money methodology seat, shown only when the plan holds an item.
- **Test scenarios:**
  - Each surface of R23's list shows its line with a style chosen and nothing without; each line names the rule and where its reading is.
  - No line claims a direction, except the ring card's when the rule's count is lower than the plan's (the shared lead's is U7's).
  - The methodology seat lists every R5 row with the way U4 measured it pushing, and is absent on a plan with no style.
- **Verification:** the tests pass; the fit arms that read each changed slot pass on Windows (`-g`, alone); each changed screen is seen in a real browser at laptop and phone sizes on a rule seed.

### U10. The Caddie pre-walk, the docs and the register

- **Goal:** the changed surfaces are cold-read, and every doc that describes them is true.
- **Requirements:** all (the record of them).
- **Dependencies:** U6 to U9.
- **Files:** `docs/caddie/cold-read-log.md`, `docs/plans/rightcapital-map.md`, `docs/roadmap.md`, `docs/architecture.md`, `docs/backlog.md`, `docs/plans/features/README.md`, `docs/plans/6-rightcapital-ui-plan.md`, `docs/research/rightcapital-ui-reference.md`, `docs/glossary.md`, `e2e/caddie-walk.spec.ts` (a `SEED_EXTRAS` row per rule seed).
- **Approach:**
  1. The Caddie pre-walk of every surface the build changed: the drawer with each style chosen, the tray's select, the rule row on both routes, both charts, the shared lead and KTD16's lines on the comparing tabs, each of R23's lines, and the methodology seat. The same walk does the reads `TODO.md` says the next tray and Stress Test walks owe (the tray's footer and Refresh's landing, the Apply notes, the "your plan keeps none" reason, the Stress Test card's one hold). The harness visits addresses, so each state behind a choice is named in its seed's extras and proven present in the bundle (insight 196). The chaired card ships.
  2. The map's item 9 note and its *Spending styles* row; the roadmap's You-Are-Here row; `docs/architecture.md`'s overlay contract for the rule's pass, its row in §2's list of constructs that keep the shared draw and its row in §5's off-condition table; the features index row; the Act 6 plan's gap row; the UI reference's four gap 9 notes (its item on cut facts is discharged by R13); glossary entries for the two rules and the watched rate.
  3. The register: file each item under *Deferred to Follow-Up Work*; add a rider to *The "just the essentials" odds…* that its prescription (1) is discharged by a construct the household must choose, that the relief line still counts cutting from today on every plan, and that its prescription (2) stays Briggsy's; correct the header's open count.
- **Test scenarios:** Test expectation: none -- docs and a walk.
- **Verification:** `pnpm verify:doc-stats` passes; the card is in the cold-read log with its bundle's states listed.

### U11. The whole-file review and `/distill`

- **Goal:** the build is reviewed as a whole and its lessons are kept.
- **Requirements:** none (the close).
- **Dependencies:** U10.
- **Files:** none planned.
- **Approach:** the `ultramode-code-review` skill over every file the build touched, an adversary among the seats and every finding verified against source before it is acted on; then `/distill`.
- **Test scenarios:** Test expectation: none -- review.
- **Verification:** the review's commit names its seats and its findings; the distill commit names the insights it wrote.

---

## Verification Contract

| When | Command | Proves |
|---|---|---|
| Once before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest run <the unit's test files>` | the change and what it reaches |
| A commit that changes `src/engine` or `intakeMap` code | its message carries `engine identity: predicts …` | the weekly run has a prediction to read against |
| A doc or a cited line moved | `pnpm doc:reanchor`, then `pnpm verify:doc-stats` | citations still resolve |
| A copy slot added or moved | its `copyGuard` sample, and the fit arms that read the slot (`pnpm verify:fit -g <arm>`, on Windows, alone) | the slot's words and its frame |
| A chart added or changed | Retirement Details' chart arms for that chart (`-g`, alone) | the chart-text contract (`docs/architecture.md` §12) |
| After each push | the CI runs for the full sha, both workflows | the one full check |
| Monday | `pnpm engine:identity --base=<the checkpoint>` | every existing key IDENTICAL; the rule seeds new, not compared |

No unit runs `engine:identity` per commit, retypes a test count, or runs the whole fit harness.

## Definition of Done

- Every requirement R1 to R29 is met by a unit whose tests pass on CI.
- A plan with no style is byte-identical to today: the Monday identity run after U5 reads IDENTICAL on every existing key.
- `docs/decisions/spending-rule-measure.md` holds U12's and U4's tables, stop condition 3's judgments, the rails' ruling's four reopen results each judged by name, the recorded time ratios and U7's seat readings, and every figure in a string traces to it.
- Every row of R5 is pinned by a hand fixture written after its measurement.
- Each of the drawer, the tray's select, the rule row on both routes and both charts has been seen working in a real browser at laptop and phone sizes.
- The Caddie card for the changed surfaces is in the cold-read log.
- The docs U10 names are true, and the register holds the seven deferred items and the rider.
- No code from an abandoned approach is left in the tree, the scratch copy of U4's flips included.
- The whole-file review and `/distill` have run, each leaving its commit.

## Open Questions

- **OPEN since 2026-12-11 (b9-80): the third ruling's harm lines were measured, verified and judged, and the rails go back to council a fourth time.** The record is `docs/decisions/spending-rule-measure.md`; its last section ("H1 to H3: the verifier's findings, the lines judged, and what goes to the next council") is the council's evidence and its question list.
  - **What read.** H1 fails for Social Security, Medicare at 65 and required withdrawals (R5p). H2 fails as worded and on a sound lower reading; the cushion-keeping restart fails its own condition (`healthgap` falls from 9 to 8 of 10) and is not built, so R5g's flip stays provisional. H3 fails on one seed and setting by the method written before the run (`healthss`, 5 of 461 restores) and reads 0 with the restore year's own return steady too; its cause is the restore reading opening savings in a year whose loss has not landed. H4 and H5 hold on the restore. The restore is not built. None of the dissent's three flip conditions is met.
  - **Before that council:** measure the second ruling's living-ratio arm on the tree with R5s under H1 (and, with the restore, under H3), since it is the one remedy on file and no ruling here has survived a case it never ran. Then `/council` on the record's five questions.
  - **Until it rules:** U4's step 3 fixtures and every later unit wait. R5s stays built. No household can reach the rule.
- **RULED 2026-12-11 by the third rails' council (`wf_34779c0b-22a`, 7 of 10, executed, the Honesty Hawk's veto honoured; the ruling whole is `docs/decisions/spending-rule-council-third.md`, its row in `docs/council-log.md`).** The second ruling was built and measured again, six of its own stand lines failed as worded and its dissent's line was met (`docs/decisions/spending-rule-rerun-reading.md`), so its own terms sent it back.
  - **The answers.** (1) A raise whose landing year stays covered stops at the plan (R5s), built now. The restore for futures stuck under the plan is registered in a new form and measured as an arm before it is built (KTD4). (2) The rule's shape stands: RightCapital's letter, a rail that fires once per crossing and any cap on raises are rejected on their measured costs. The row's fact is corrected: after a first death with spending above the plan, the rule can cut on a steady market. R5g's flip is provisional until H2 reads. (3) A ratio of one kind of year against another is a reported table and clears nothing; the 47 single-kind rows stay open until H1 reads (R5p). (4) The build's both-due reading is ratified (R5j, R5n). (5) The stand lines are three build checks (line 1, B2, B3) and five harm lines (H1 to H5), each read inside every combination of the rule's events.
  - **The order from here.** Build R5s in the rule's module with hand fixtures and the fixture for the branch where the cut is the smaller move (`engine identity: predicts none`). Then extend `scripts/measure-spending-rule.ts`: the restore and the cushion-keeping restart as planted arms, H1's step-removal count (its method written in the record before it runs), H2, H3, H4 and H5, on all 20 seeds with the skip on and off; H1 first on `surplus`'s first required withdrawal and `date65`'s claim start. Then an independent verifier attacks the method and the labels. Then judge each line: the restore is built if its lines hold; the cushion-keeping restart is built only if H2 fails and its four conditions hold. Only then U4's step 3 fixtures and step 4's judgments.
  - **The dissent, kept:** bar the restore outright while any restart scale other than 1 is in force (five seats). The record says what flips it.
  - **Flagged for Briggsy, not blocking:** R5p is kept over RightCapital's letter though the letter met the second ruling's run-out line, and the restore, if built, makes up skips and restores past 80, where RightCapital does neither.
- **RULED 2026-12-11 by the second rails' council (`wf_0d0cd43e-d31`, 7 of 10, executed; the ruling whole is `docs/decisions/spending-rule-council-reopen.md`, its row in `docs/council-log.md`), built 2026-12-11 (b9-78), measured again and sent back by its own stand lines (the block above).** What U4's measurement reopened (stop conditions 6 and 3) is answered; the five questions as they were put follow this summary.
  - **The answers.** (1) A Guardrails cut or skip fires only where neither the watched year nor the landing year is covered by income on the rule's own pass; raises stay live (R5n, KTD4). (2) No bound on the first-death restart's scale now. (3) Not shown either way: a scratch arm at RightCapital's letter decides on run-out age, and a win for the dissent goes back to council. (4) A single kind of plan-event year counts; it is judged again on the re-run, split by the multiplier at the year's start, with a living-ratio arm measured as the pre-registered remedy (R5p amended). (5) R5m, the multiplier's carry and R5i's two figures are confirmed; R5g flips to the living person's age after the first death, standing on the re-run. Also: fact 4's window counts a cut landing in the death year.
  - **The order from here.** First build the ruling in the rule's module and its pass (the covered-year gate with its two counted flags, the next year's terms handed to the settle, the terms joined to the non-finite throw, R5g's flip, fact 4's window), with hand fixtures from the ruling's worked examples and U1 to U3's tests kept true; every such commit says `engine identity: predicts none`. Then extend `scripts/measure-spending-rule.ts` with the ruling's five arms and its stand lines (its last section, "The re-run, in one list") and run it on all 20 seeds, the skip on and off. Then judge each stand line: a failed line reopens only what the ruling says it reopens, with the pre-registered remedy's numbers already measured. Only then U4's step 3 fixtures and step 4's judgments.
  - **The dissent, kept:** gate on the watched year only (four seats). It ships in place of the both-years gate if the re-run shows the landing-year half withholding cuts in under 1 in 1,000 futures in every year on every seed, or a landing-half withholding distorting a restart scale.
  - **Flagged for Briggsy, not blocking:** two more departures from RightCapital's letter, the skip held back in covered years and the age after a death (where RightCapital is silent).
- **The five questions as they were put (2026-12-11), answered above:** U4's steps 1 and 2 are done and checked by an independent verifier (`docs/decisions/spending-rule-measure.md` §6 to §13; the pilot's first reading is §13). U1 to U3 stand as built and no household can reach the rule. The council's questions, each with its evidence:
  1. **A cut that cannot lower the draw** (reopen result (i); the record's §7 finding 9). Where income covers living spending the year's draw is only premiums and tax, a cut lowers spending and not the draw, the rate stays past the rail and a cut fires every year (R5m) down toward the essentials, while the cut dollars become income the tool does not keep. Under the verifier's stricter test it is 88.3% of the landed cuts on `surpluswidestrelief` (41.9% of its futures), 85.4% on `healthss` (21.5%) and 50.2% on `surplus` (11.7%), and near none elsewhere. KTD4's reason for reading the entered dollars ("a cut brings the rate back") does not hold here. Choices to put: no cut (and no rails) in a year the rule's spending is already covered by income; a rate that counts only the dollars that fund living spending (R5d's pilot part flipped; its flip moved no "of 10" count); or RightCapital's rule to the letter with the row's words carrying it. The pilot leans to the first: a cut is for a draw it can lower.
  2. **The restart's scale at the first death** (the same result; R5f, KTD4). The centre is scaled by the rule's dollars over the entered dollars in the death year. Where income covers most of the spending a small cut removes most of the draw, so that scale collapses (0.04 in the worked future; under one half in 37.3% of `surpluswidestrelief`'s restarts, 4.4% or fewer elsewhere), and an ordinary plan event (the first required withdrawal) then fires a cut every year with savings 25% to 170% ahead of the steady path. All 202 cuts of result (i)'s kind on that seed follow such a restart. Question 1's answer may remove most of it; the council says whether the scale also needs a bound of its own.
  3. **Run-outs that took no cut first** (reopen result (iv)): `retired` 18 of 19, `borderline` 149 of 201, `budget` 139 of 211, past the 1-in-10 line as worded. On those seeds no rail was crossed before the cut's age (80, RightCapital's own setting) and no cut can fire after it; the run-outs come between 87 and 110. The council says whether that is the dissent's case (a drain the rule ignores) or the age setting doing what it says, and what the row must say.
  4. **Single kinds of plan-event year** (reopen result (ii)): under twice an ordinary year's rate taken together (1.72 times at most), over it singly (the first required withdrawal's cuts 3.03 times on `surplus`; a claim year's raises 3.15 times on `healthline`). Does a single kind count?
  5. **Four readings that are the pilot's own move an "of 10" count when flipped** (stop condition 3; the record's §9): R5m (a rail fires every year, on three seeds), the multiplier carrying through a death (`budget` 9 to 8), "living or not" in R5g and R5i's two figures (each `healthgap` 8 to 9; that seed sits 1.7 points under the line and moves on seven flips). Each is confirmed or flipped.
  - Result (iii) is under its line (6.80 points at most) and is not a question.
- **RULED 2026-12-10 by the rails' council (`wf_f98b61fa-4b1`, 7.5 of 10, executed; `docs/council-log.md`): how Guardrails' rails are centred, and whether the plan's own events may fire the rule.** The answer is in R5p, R5r and KTD4, and its fixtures and reopen results are in U4.
  - What was asked: (a) RightCapital's rule to the letter with the row's words carrying it, (b) the starting rate set again at each planned step, or (c) rails centred on the plan's own steady future. The evidence was U12's record (`docs/decisions/spending-rule-measure.md`).
  - What was ruled: (c), built per future as a replay of each future's entered dollars on a steady market, for both rules, with RightCapital's level test kept as a cap on raises. (a), (b) and one plan-wide steady path were each vetoed or broken in the debate (Key Decisions has why).
  - What reopens it: U4's four named results (U4, step 4; stop condition 6). The fallback is (a), never (b).
  - Flagged for Briggsy in the council log, not blocking: the ruling departs from two of RightCapital's own formulas (Guardrails' level starting rate, Floor and Ceiling's savings ratio), and U8 draws the rails stepped by year.
- His to overrule, not blocking: should the headline, the date and the solver's ranking move to the rule once a household chooses one? Default: no, as the council ruled; filed for him in U10 with what would flip it.

## Minor faults the three readers found

Listed for the builder of the unit each touches, not folded into the units (the fixes that change a decision are in the text above).

- **U5.** The still-working rule seed carries the working-year cost, so it joins the named list of date seeds in `src/ui/__tests__/devSeeds.test.ts`; every new seed also runs through the every-seed sweeps. The schema step reaches the files the loans step touched beyond U5's list (`git show --stat 86c96e0bf`), and six test files pin version 14 today. The register's *dateinherit* entry also names the next version; correct it with the early-withdrawal plan's two mentions.
- **U4, from U2's review.** Four things U2's tests do not pin, each for U4's fixtures or its measurement: (a) the skip's frame as `simulate` builds it (the price rate's year, and the trigger line under an inflation shift), which the fixture "the skip's size and frame" pins; (b) a `stockShocks` year with the skip on through both loops, which the fixture "a `stockShocks` year fires the skip in the following year" pins; (c) the degenerate rule on the dev seeds is compared on survival, run-out years and ratios only, never on the rule pass's own terminal and tax dollars, so the measurement's first step compares those too (through the loop's own result, on a seed with an HSA, one with premiums and one with an inherited IRA); (d) "the rule's pass stops for the remaining futures" is built and has no test, since nothing reads it.
- **U4, from U3's build and review.** Three more for U4's fixtures: (a) after a Guardrails year held at the essentials, `m` is `1 − X/L`, and whether each later year with the same `L` and `X` also reads "held" is decided by float rounding in `(m − 1) × L < −X` (with $80,000 and $4,000 every later year reads held, though spending sits exactly at the essentials and the exact test is false). It inflates Guardrails' years-at-essentials count and the hold flag on rule-track rows; no fact reads that count for Guardrails today. Settle what "held" means there (spending at the essentials, with a tolerance, or the rule asking for less than them) and pin it. (b) The fixture "a worker who dies before retiring makes the start year and the reset year the same year" must run with a typed starting rate too: the module anchors before it checks the death, so with a typed rate that year keeps the typed level and can fire, where R5f read to the letter replaces the typed rate and fires nothing. The code's reading (a death in or before the start year is the start itself) is the pilot's; write whichever reading the fixture pins into R5f and the Assumptions. (c) The date route's entered-identity test runs on a no-budget fixture; the floor track's identity under a rule rests on U2's pass-level tests.
- **U4, from the review of the ruling's build (b9-78, `03967452b`; an independent reviewer's probe over `simulate` at 1,000 futures). All four predate that build, and none is fixed: the fixtures step fixes the first with (a) above, since both come from the same float step.** (d) A cut taken while the multiplier sits at the essentials floor (`m = 1 − X/L` from the held reset) lowers nothing, yet `rulePassNet`'s exact test `delta !== ruleDelta(without, terms)` can differ in the last bit (−13,500 against −13,499.999999999998 on `budget`), so the cut is counted in `cuts`, not `cutsStoppedWhole`, and fact 2 counts a future that was never really cut: 4 of 145 counted cuts on `budget` with the skip on, 8 of 617 with it off, none on `retired`, `surplus`, `healthss` or `borderline`. Compare at a cent, as `LedgerRuleYear.events`' doc already says for Floor and Ceiling. (e) A skip taken at that floor moves nothing and is still counted in `skips` (291 of 6,884 on `budget`); skips have no "stopped whole" count, and no fact reads `skips`, so say so where the measurement reports skips. Likewise the settle's comment "each is taken only if it still lowers the landing year's draw with the other in place" is true of the covered test only: at the floor both can be taken and lower nothing. (f) A skip factor of exactly 1 (an aged plan's years before the price frame starts carry a price rate of 0) is a skip that moves nothing; with a cut due it is flagged held back when the cut alone covers and taken when it does not. Harmless to the multiplier; pick one flag. (g) `validateParams` checks Guardrails' four shares only for 0 or more, so a cut size above 1 is accepted and gives a negative multiplier for one year (the next year's held reset brings it back to the floor, so spending is never wrong). U5's drawer bounds what a household can type; say in U5 whether the engine also refuses a size above 1.
- **U4, from the review of R5s's build (b9-79; an independent reviewer, 20,000 random settles against the ruling's formula, no defect found).** (h) With a raise size of 0 (allowed, and meant to turn raises off) a crossing under the lower rail is flagged and counted as a raise though it moves nothing, except where R5s stops it (the landing year covered), where it is not flagged: the same no-op counted in one case and not the other. Predates R5s for the flagged case. The fix: no raise flag whenever the raised multiplier equals the multiplier, with (f)'s skip that moves nothing. (i) No fixture can tell "a skip tested at the multiplier R5s leaves" from "tested at the multiplier before the raise": wherever R5s acts, the landing year is covered at every multiplier up to the raised one, so the skip is held back either way. Not a fault; do not write a fixture that claims to pin it.
- **U5, from U3's build.** `copyRunFor` strips every copy today, with no way to keep the rule; U5 adds the one ask to keep it (KTD10's wiring). When it does, re-read `copyRunFor`'s `futuresDiffer` and its keys: they compare the plan's base, which will hold the rule, with a copy's base that may not. The plan's own table lanes (`tableRunFor`) are not stripped yet. Each draft-built run's strip test is U5's; U3's are on hand-built params through wrapped builders (`src/ui/__tests__/planAsEnteredStrips.test.ts`).
- **U7, from U3's build.** The date outcome's `rule` (`DateRuleOutcome`) carries the rule's curve decided as a track and every candidate's facts as an array by offset, so the rule's date reads `facts[its offset]`; once any candidate's rule pass is unread the whole rule date is unread, naming the first.
- **U5, from U2's review.** The engine refuses the skip on a run with no tax overlay, by name: the skip's size reads the price index by calendar year, and only the overlay carries the plan's build year. Intake builds no overlay for a plan with no accounts, no premium, no income and no one-time money, so intake must hand such a run no rule (it has no savings for a rule to act on), and the row shows R16's unread state with that reason. A refused run would withhold the plan-as-entered answer (R8, R16).
- **U2, U8.** The planted throw and the planted non-finite value need a way in. Use a test-only hook on the params in the style of the engine's existing underscore hooks, held to test callers by the same kind of pin.
- **U6, U7.** Between U6 and U7 a style-only what-if still prints "Both read". Nothing deploys from `main`, so it harms no one; land U7 next.
- **U7.** Every share the row prints passes the headline's quantizer before it is worded, and dollar figures are rounded as the app's other dollar figures are, so one future flipping across a threshold on another browser cannot change a printed figure (`docs/architecture.md`, the cross-engine guard).
- **U8.** RightCapital's Guardrails rate chart has a second series for a year the money ran short. Draw it as the existing withdrawal-rate chart marks such a year, or the rate chart shows no run-out year.
- **U8.** The chart seat is one shared component on Comparisons and Retirement Details, so its loading box takes the real height for every chart it seats, from the height those charts already use at each size.
- **Verification Contract.** After `pnpm doc:reanchor` writes, follow its entries in `docs/landmines.md`: restore the frozen and the dated files, and list the bare continuations it leaves unmoved.
