# Gap 9: the ring, the headline and the still-working date follow the chosen spending style (2026-12-17)

> From two councils that sat side by side, both full, no abstentions, both council-decided and executed: **A**, `wf_97e6555d-2d7`
> (19 agents, 7 of 10), what the ring, the lead, the halves and the date SAY; **B**, `wf_91eec2c8-e74` (15 agents, 8 of 10), which stop
> year each still-working page is drawn at. They carry out Briggsy's three rulings of 2026-12-16 (`docs/backlog.md`, Tier 3, *Whether the
> headline, the date and the solver's ranking move to the rule once a household chooses a spending rule*), which are not open. **This file
> is the builder's source**: the two rulings merged, what the pilot settled between them, then each verdict and attack whole. "The rule" is
> the household's style (Guardrails, or Floor and Ceiling); "as entered" is the plan without it. Measured at `4044c0ea4`.

## The rulings merged, as the builder reads them

1. **One composer, every host.** The lead, the price, the ring's line and the spoken string come from one place, read by Snapshot, the five
   Analysis tabs, the pinned answer on Cash Flows, Goals' stop tile, the failure page and speech. `planReadingFor` stays the plan as entered
   (it also feeds Stress Test's Baseline and Social Security's odds), so the headline gets its own reading beside it. The solver and
   `src/engine` are untouched. A plan with no style reads as it does today.
2. **The ring and the lead read the rule's count and grade, and the count without it stands beside them.** One grade per lead, the rule's.
3. **The price always travels with the count or the date, and it is two facts, not one.** The typical share alone is the mildest figure
   there is (38 of 118 higher readings have a 1-in-10 low year at least 20 points worse). The forms are in A's `split`. No sooner or rule-only
   date prints on any host without it.
4. **The top grade reads "Well on track" on any reading taken with a style, never "More than covered".** No threshold, no new engine fact.
   In 86 of 333 readings the old word would have stood over a typical future living on under 95% of the plan.
5. **Every half on Probability reads its own side's style**, still-working what-ifs included (`whatIfRun.ts`, the `keep` line), and its first
   row is the count without it ("Without Guardrails: 7 of 10"). Recommended's display run carries the household's style; its ranking does not,
   and says so; where it reads lower than your plan that way, a sentence says that beside Apply too.
6. **Still working, two stop years, kept apart in code.** The HEADLINE year is the rule's date; where the rule was read and has no date, the
   window's last year with the rule's count, never the date as entered (in 3 of 10 such cases the ring would read 9 of 10 under "no date").
   The ENTERED year is today's. `buildTableBase` takes which one as a REQUIRED argument. No style, the rule unread, or only the essentials
   dated: everything as today.
   - Headline year, with the rule: the rings, what-if rings, the rule charts, Snapshot's two dials, Health Care's still-working view, Goals,
     the tray's stop row.
   - Entered year, named: Cash Flows and its file, Maps, the plain Analysis charts, Savings, the fan, Stress Test, Social Security, Calibration.
   - The sentence names ONE year: "In this table, work stops in 2035, the date without your Guardrails." Only the headline's year is ever "your date".
7. **A what-if's ring** runs at the headline year with its own style; with a stop-year lever on, at its own year, and the pair's plan side
   in the tables moves to the headline year, as entered and labelled. A rival style adds whose year it is (B's RIVAL STYLE line).
8. **Odds by stop year** draws the rule's curve solid with "Your date", the entered one hatched with "Date as entered". Built last, as its own
   commit; if it fails fit or the grayscale look, the as-entered bars alone with no mark for the rule. *(Since 2026-12-18, council N, built in
   U11's part F1, `02554d89f`: the hatched crown reads "Date without Guardrails" or "Date without Floor and Ceiling";
   `docs/decisions/spending-rule-council-u11-read.md`, section N.)*
9. **Figures with no twin under the rule** stay and are named: the balance bars, the fan, the survivor row, the essentials row, the trim and
   hold clauses (hold on Probability only). "Room to spend more" is dropped where the rule's count is lower. Comparisons and Confidence print both run-out
   shares on the retired route.
10. **Plant before building** (his window, the phone, ubuntu): the title row, Snapshot's card, Confidence, the long rule name. A caveat past
    731 px comes back to the council.

## What the pilot settled between the two (2026-12-17)

- **B's "both counts without the style, in the frame with the rings" is met by A's first row under each ring**, on both routes; the
  comparison cell then says the own-style counts (A's CELL), so no count prints three times.
- **"Later" and "none with the rule" get a true sentence.** A kept today's "your plan's odds take longer to get as good" and "don't get as
  good". Measured over 145 date searches, an earlier stop year clears the line with the rule in 13 of the 14 cases (every one Guardrails at a
  typed 6 or 8%): `dateborder` at 6% clears in 2029 to 2034 (2033 at 98%) and misses in 2035 and 2036. Both sentences are false there, and
  the app prints them today. Where the rule's track holds earlier clearing years (`nonMonotoneOffsets`), the line names both sets instead:
  "Stopping in 2029 to 2034 clears the line with your Guardrails, but stopping in 2035 or 2036 doesn't: after more years of saving, Guardrails
  raises spending above your plan in more futures, and more of them run out." The years that miss are every one after the first that clears and
  before the date holds (the window's end where it never does), so on `date65` at 8% it is 2026 and 2027 against 2028 to 2031. The cause clause prints only where the run's own
  `lostFuturesAbovePlan` is higher at the first year that misses than at the year before it. Years are listed as they fall ("2031, 2032 and 2034"). With no earlier clearing year, today's
  sentences stand. The same line serves "neither" (3 of 26 plans). The date rule itself (the first year that clears AND keeps clearing) does not move.
- **The dip note's "health costs before Medicare are the usual reason" never prints for the rule's curve** (A said so; the measurement agrees).
- **The Tier 0 hold on the still-working rule charts closes with this build** (B, Q3).
- **Built in this order:** the composer with the retired route; the still-working headline with the two stop years; the what-if sides; the page
  sentences; the Odds chart last.

## What the plan step settled (2026-12-17, b9-117)

Six research passes over the code, the 478 recorded readings and the running app found states the two councils gave no words, and ruled words that are false for some household. Each is settled here by the rulings' own logic, so this file stays the one home for every word. The plan (`docs/plans/features/headline-spending-style-build-spec.md`) cites these as S1 to S27. Where one of these and an older line of this file differ, this section wins. Six reviewers then checked it against all 478 recorded readings and the code, and their corrections are folded in; three blind readers' are too (b9-118). None of it has been cold-read; the questions at the end of the next section cover it.

**The price**

- **S1. One gate.** A price prints wherever a ring or lead shows a style's reading whose printed count is the same as or higher than the count without it, or whose date is sooner or found only with the style, and at least one future has a year below the plan. It stands with the count: under the lead where the lead gives one, under the ring where the lead has no date to give. That is the Hawk's condition with no list of states to forget. It adds two cases A left bare: "neither" at the window's last year (at default settings, 4 of 58 readings print 8 of 10 over 7 there, and 2 more an even count) and a later date with an even count.
- **S2. Two voices, one set of facts.** The full voice (Snapshot, the pinned answer, Goals, speech, the failure page, Health Care, the paired Cash Flows file, under a ring) says "your plan when Alex is 90", naming whose age it is. The strip voice (the Analysis tabs' row, and the line under the date there) gives that year instead, "of plan in 2055", and says "below plan". "At 90" beside "85%" reads as 90%, and on a couple 21 years apart a bare age names nobody. Measured in Figtree, every row form is 537 px or less of about 555, but for the two S3 shortens.
- **S3. The forms, first that applies.** "Typically" is usable when the share rounds to 99% or less and fewer than half of those futures had run out by that age. "Reach the limit" counts futures with a year at the essentials.
  1. Guardrails, typically usable, the 1-in-10 low year off a limit: "typically 85% of your plan when Alex is 90; about 10 in 100 have a year at 61% or less" (in the row, "about 10 in 100 fall to 61% or less"). Where many futures share that low year, so the app's own tie test fires (`futuresAtOrBelow` in `offLimitWords`), the measured count takes its place: "about 36 in 100". Never "1 in 10": right after "lasts in 9 of 10 futures" a reader subtracts and takes the tenth for the futures that fail, when nearly all of them last because their spending was cut, and a cold reader has already made that slip (`confidence` copy, b9-42).
  2. Guardrails, typically usable, that year at a limit or run out, 10 in 100 or more reach the limit: "…; about 33 in 100 fall to your essentials" (no budget: "to what has to hold"), and outside the tabs' row ", typically for 17 years". It REPLACES the low-year words; both together need 758 px.
  3. The same, fewer than 10 in 100: "…; about 83 in 100 have a year below your plan." Never "below it", which reads as below the typical share.
  4. Guardrails, typically not usable, the low year off a limit: "about 71 in 100 have a year below your plan, 10 of them at 70% or less.", with form 1's measured count. After a count that is not an "about N", the second stands whole: "every future has a year below your plan, about 10 in 100 at 70% or less."
  5. Guardrails, typically not usable, that year at a limit or run out: "about 71 in 100 have a year below your plan; about 58 in 100 take a cut." The cut count prints only where it is no larger than the first: a cut from spending already raised leaves the year above the plan. Where it is larger, the second half is form 2's essentials count if 10 in 100 or more reach them, else form 6 stands alone; in the row, form 6 alone.
  6. Guardrails, the 1-in-10 future never below the plan: "about 8 in 100 have a year below your plan."
  7. Floor and Ceiling leads with every future cut, then the limit: "about 85 in 100 are cut, 56 of them to 85% of your plan, typically for 9 years." The limit by what its futures met: "to your essentials", or "to your lower limit or your essentials" (in the row, "to your lower limit or essentials"). The row drops the years. Where the first count is not an "about N", the second stands whole: "every future is cut, about 56 in 100 to 85% of your plan". Council A's form named the limit's count alone; a cold read had already taken that count to mean the rest are never cut, and at the defaults it is 13 to 32 in 100 short. Nobody at a limit: form 6.
  - *(Amended 2026-12-18 by council P, built in U11's part F3, `fab85558c`; `docs/decisions/spending-rule-council-u11-read.md`, section P.)* On the working rival pair's Guardrails half and on every Guardrails bar of Odds by stop year, Guardrails' price takes one like-for-like form, which counts what form 7 counts: "about 83 in 100 have a year below your plan, 25 of them fall to your essentials, typically for 11 years", with no typical share and no cut count ("1 of them falls" where the part is one; after "every future has…" the part stands whole). Where no count at the essentials prints (none, or under 1 in 100), the form that applies is below-low, then below. Every other host keeps the first form that applies, as above, and the retired pair keeps U7 item 7. Floor and Ceiling's form 7 is the same under both.
- **S4. Counts in words** are the app's own (`runOutShare`'s family): "every future", "more than 99 in 100", "about N in 100", "fewer than 1 in 100". Never "about 100 in 100" or "about 0 in 100". The strip voice says "over 99 in 100", which keeps the row inside.
- **S5. "About 10 in 100 have a year at 61% or less" drops "run out of money or" on purpose,** in the short price only. `spending-rule-council-run-outs.md`, ruling 1, item 3 asks for those words because a future that ran out counts in that tenth. Over all 267 bases checked, the typical run-out year pays less than the level printed, so the short form is true. The caption under the ring keeps the longer words.

**Counts, ties and the date**

- **S6. "N in 100 more" or "fewer" is the difference of the two printed shares,** so it always agrees with Comparisons and Confidence; "fewer than 1 in 100" counts as 0 and "more than 99 in 100" as 100. Where it is 0: retired, "the same count as without it."; the same date with equal counts, the odds sentence ("Stopping in 2031 without Guardrails: about 9 of 10 odds."). The same date can also run the other way at defaults: "Without Guardrails, about 1 in 100 fewer run out." Wherever that difference takes the place of the year's odds, Snapshot's ring card prints the row too ("Without Guardrails: 9 of 10"), or the page would never give the count without the style.
- **S7. The date's odds with the style** stand in the lead on every host that has no ring of its own: Cash Flows' pinned answer, speech, the failure page and Goals' tile. They follow the style's name, never the year: "… around 2033, with your Guardrails (about 9 of 10 odds). Without it, around 2035." and "… is today, by this math, with your Guardrails (better than 9 in 10 odds) or without it." After the year they would give one count to both halves, which is false on 6 of the 58 default readings. Without them the only odds heard there are the ones without the style.
- **S8. Earlier years that clear** have one line for every plan whose style has them, in place of today's dip note and of the pilot's line above, in up to three sentences:
  1. "Stopping in 2029 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 or 2036 doesn't." The years that miss are every year after the first that clears and before the date (the window's end where there is none) that does not clear. "The line" was explained nowhere on those pages.
  2. The price at the first year named, by S1 and S3 read there, and that year's odds without the style: "Stopping in 2029 comes with less spending: typically 81% of your plan when Alex is 90; about 21 in 100 fall to what has to hold, typically for 5 years. Without Guardrails it reads 4 of 10." These are higher counts in sooner years, so the veto reaches them.
  3. The cause, only on later, none-with and neither, only by the gate above, and on Probability alone: "With more years of saving, more futures run out after Guardrails raises their spending above your plan." The pilot's "in more futures" was false on two of the three later plans.
- **S9. "The nearest any year came"** speaks only for the side without the style, on only-with and neither alike: "Without Guardrails, the nearest any year came was about 8 of 10, short of holding all the way through." The style's own count stands in the ring or the facts' heading, beside its cost. Never on none-with.
- **S10. "About a year sooner"** goes under a ruled headline. Read without the style it is about a third year nobody asked for; read with it, it is a higher count in a sooner year with no price. The odds chart on the same page shows every year.
- **S11. The facts with no date with the style:** "Stopping in 2036 with Guardrails, the window's last year: about 8 of 10 odds".
- **S12. A date with the style that has passed** puts the style on the date, not on the passing: "Your fuck-off date with your Guardrails was around 2025, and that year has already come and gone." In the year it arrives: "Your fuck-off date with your Guardrails is around 2033, and by the calendar that's about now."

**Two bases on one page**

- **S13. While still working, Snapshot prints no scope line.** "Every other figure on this page uses spending as entered" is false there once the dials read the style. The fan names itself (B's FAN words). Health Care and Goals lose their page lines too. Where no ring reads the style (unread, or the essentials alone), today's lines stay.
- **S14. "With spending as entered" is said of a run only on the full budget.** Where the only date as entered is the essentials', the fan says "On the essentials alone, without Guardrails, work stopping in 2033. …" and the plain charts "This chart draws your plan on the essentials alone, without Guardrails, with work stopping in 2033."
- **S15. The baseline is "your plan without Guardrails",** not "your plan as entered": five cold readers already took "as entered" to include the style, since the household entered it. On the essentials' date: "the essentials alone". Social Security's odds note ends "…, without Guardrails, read across its many futures." The same holds wherever a line beside the style's own year names your plan's spending: STOP LEVER and S22 end "Its spending here is without Guardrails.", and RULE CHARTS' dashed line is "your plan without Guardrails from that same year".
- **S16. Confidence and Comparisons name the older figures.** "Without Guardrails, by ages 92 and 94, about 19 in 100 futures have run out of money."; the run-out chart's title ends ", without Guardrails". Comparisons' bold lines open "With spending as entered, …". The pair of whole-plan shares prints wherever anyone runs out with the style or without it.
- **S17. A plan with no budget:** the fan's note ends "…prices your full budget, without Guardrails." on every plan with a style.

**What-ifs, Recommended and the pages**

- **S18. The cell's missing forms.** Even, one side styled: "Both read 9 of 10, your plan with Guardrails and new what-if without it." Your plan the side without: "New what-if reads 9 of 10 with Guardrails; your plan reads 7 of 10 without it." Two styles: "Your plan reads 9 of 10 with Guardrails; new what-if reads 8 of 10 with Floor and Ceiling." A plan with no style that tries one while still working also gets RIVAL STYLE's line, since at defaults the style would bring the date sooner on 18 of 58 plans and find one on 10 more: "2035 is your date. The date with Guardrails isn't worked out.", or "Your plan has no date in its window. The date with Guardrails isn't worked out." One style on two settings (a kept what-if can hold them; the test is the settings, never the name): "2033 is your date with your Guardrails settings. The date with this what-if's own settings isn't worked out.", and even counts read "Both read 9 of 10, each with its own Guardrails settings."
- **S19. "This reads lower than your plan"** sits in the difference cell and beside Apply, never under Recommended's ring (56 px past his window with Floor and Ceiling).
- **S20. Where the headline is the essentials' own date, a what-if is read on the essentials too,** as entered: "Read on the essentials alone, without Guardrails, like your plan's ring."
- **S21. Every line saying no what-if is read with a spending rule while still working goes.** Pointers to "the first row under its ring", and Cash Flows' "under its ring", become "its ring".
- **S22. A stop year tried while the headline has no date:** "Your plan: work stops in 2036, the window's last year. Its spending here is without Guardrails." In the downloaded file, which has no answer pinned above it, a plan-side line that names the style's year ends with the price (S1, full voice). The tray's note takes the same form. RIVAL STYLE with no date: "Your plan has no date with your Guardrails, so both are read in 2036, the window's last year. The date with Floor and Ceiling isn't worked out."
- **S23. Cash Flows and Maps** open "Apart from the answer pinned at the top, every figure…" and point "What Guardrails does to your spending is on Retirement → Analysis, under Probability." On Probability itself an unread style says "Why is under your plan's ring."; with neither half your plan, today's pointer to the right side stays. Snapshot's lower count keeps today's closing sentence about where the costs are.
- **S24. Settings and the Living drawer** say the rule, never a list of pages, which each later build would make false. Retired: "With Guardrails, the rings and the answer at the top of the page read your plan with Guardrails, with the count without it beside them. Probability gives what it costs, and Retirement Details draws its years. Every page that reads your plan without Guardrails says so, and so does the answer where Guardrails isn't worked out." Working: "With Guardrails, the rings and the answer at the top of the page read your plan with Guardrails: its date, what it costs, and the date without it beside it. Retirement Details draws its years. Every page that reads your plan without Guardrails says so, and so does the answer where Guardrails isn't worked out or your plan's only date is for the essentials alone." The words know only the style's name and whether anyone works, so the condition is said, not computed.
- **S25. Odds by stop year, spoken and in the tooltip.** "Stopping in 2033 with Guardrails: about 9 of 10 odds, your date, the first year…" then the price; "Stopping in 2035 without Guardrails: about 9 of 10 odds, the date as entered, the first year…". *(Since 2026-12-18, council N, built in U11's part F1, `02554d89f`: the crowned year without the style says "Stopping in 2035, the date without your Guardrails: about 9 of 10 odds, the first year the odds clear the line and stay above it for every later year."; since part F3, `fab85558c`, each Guardrails bar's price after it is the like-for-like form, S3's amendment above.)*
- **S26. Left as ruled, for the cold read to judge:** "Well on track" belongs to the reading, so a what-if with the style off can read "More than covered" beside it at one count; "Date as entered" on the Odds chart, after S15; the typical share standing in the row, the caption and the facts. *(Judged by U11's cold read, 2026-12-18: "Well on track" held, its flip firing on no household, and since council N's part F1 (`02554d89f`) a retired style-off pair whose words part at one count adds "Your plan says “Well on track”, not “More than covered”, because a reading with Guardrails isn’t held to the spending you entered."; "Date as entered" did not hold (5 of 5 personas read it first as a year they typed) and is "Date without Guardrails" or "Date without Floor and Ceiling" since the same commit.)*
- **S27. A what-if's price.** Every half that is not your plan's own reading carries the price in the full voice under its row: on the still-working route always, where your plan's half carries its own too while a what-if stands beside it (else the pair shows a cost on one side and none on the other), and on the retired route wherever its caption opens on the run-outs, which is where the caption names no cut (11 of the 45 higher readings at defaults).

**What the composer's build settled (U2, 2026-12-17)**

Every one of the 478 recorded readings went through the composer. Where a word above was false or had no form, this is what prints; the words live in `src/ui/copy.ts` under `styled*`.

- **S3, form 4.** "10 of them" is false where run-outs fill the tenth (`healthss` at a 7% start: 1 in 100 below the plan, 10 in 100 at or under the low year). Then form 6 stands alone; so too where the level would print "just under 100%".
- **S3, form 7, both limits met, no budget, in the row:** "to your lowest spending", since "to your lower limit or what has to hold" is 31 px too long. A typical single year reads "typically for one year". A second count that is no "about N" stands whole, as the first does.
- **S8 where the first year owes no price:** "Stopping in 2029 without Guardrails reads better than 9 in 10."; "it" would name nothing.
- **S12 for one date both ways:** "Your fuck-off date, with your Guardrails or without it, was around 2031, and that year has already come and gone.", and the same shape for "about now".
- **S23 while still working:** an unread style's reason stands in Probability's key column, so that tab says "Why is on this tab."
- **S27 keeps S1's gate.** A half whose count is lower with its style prints no price on either route; "always" means wherever S1 asks.
- **A later date with no earlier clearing year** says only "With Guardrails, your plan's odds take longer to get as good.", on every host.
- **Speech** gives the lead, the price and the essentials' date, never S8, the window-edge note or "odds take longer".

**What the page sentences' build settled (U3, 2026-12-17)**

The words live in `src/ui/copy.ts`: one table gives each page its frame, and one function writes B's A to C.

- **The fan's words stand on every still-working plan with a style,** the same date, an unread style and the essentials' own date included: the range is never drawn with the style, whatever the date is. B's D ("today's words") governs the stop lines alone.
- **A fan's note that names a working-year figure** ends "…once you've both stopped working, without Guardrails." (S17's other form).
- **Where a chart has nothing to draw,** its stop line says "In these figures, …", never "In this chart". Guardrails' own pair says "these charts have".
- **B, of a what-if named beside another run:** "Claim at 70: without your Guardrails, your plan has no date in its window, so work stops in 2036, the window's last year." "Its window" would be the what-if's, which nobody searched.
- **Comparisons opens on the basis beside a what-if too,** wherever no line above the figures has said it (S16). "With spending as entered, Recommended has…" keeps its capital: "recommended has" reads as a verb.
- **Social Security's Summary:** "Without Guardrails, your plan's odds with those ages: 9 of 10. With its own ages: 9 of 10.", and each bar's spoken point says "without Guardrails" before its count.
- **Stress Test:** every line that speaks of Baseline's count takes S15's name, the intro and the spoken description among them ("your plan as it stands" holds the style).
- **For the cold read:** whether "keeps your plan without Guardrails at 7 of 10" reads as keeping it away from Guardrails, and whether two notes that both say the essentials read as one fact too many (`datemixed`, the plain charts).

**What Recommended's build settled (U4, 2026-12-17)**

Recommended's half now has a reading with the style, so a line that gave the ranking as the reason it had none is false.

- **Every line about Recommended says where its reading is, in a kept what-if's own words, and closes on the ranking:** "…without Guardrails. Each side's reading with Guardrails is the first row under its ring on the Probability tab. B9 never ranks strategies with a spending rule: under one, a strategy could win just by forcing more cuts." Straight after "without Guardrails" that last sentence read as the reason.
- **Cash Flows on Recommended** gives the table's own reason, as a what-if's line does (each year's spending and savings have to come from one run).
- **At the top of the scale** the sentence beside Apply reads "9 of 10 against better than 9 in 10".

**What the retired hosts' build settled (U5, 2026-12-17)**

- **Your plan on the left half.** With a kept what-if on the right and the left side empty, the left half reads your plan under a picker that says "New what-if". There the row says "What Guardrails does to spending is under the ring that reads your plan." and "Why is under the ring that reads your plan."
- **Neither half your plan, on Probability itself:** "What Guardrails does to spending shows with Your plan picked on the right." The other tabs keep "…is on Probability, with Your plan on the right."
- **Snapshot with the style not worked out:** the reason, then "Every figure on this page uses spending as entered, without Guardrails." and nothing after it. The old "because a reading with Guardrails needs its costs beside it" gave a second, false reason under the real one.
- **Snapshot where no price is owed** (a lower count, the fall to 9 of 10, nobody below the plan) closes on today's sentence about where the costs are (S23).
- **Cash Flows on Recommended** opens as a what-if's line does, in every state: "Apart from the answer pinned at the top, which reads your plan, every figure on this page is the Recommended strategy…". The pinned answer never reads the pick.
- **The re-figuring line** stands beside the page title on every plan with a style, both routes, past the phone tier. The still-working provisional tag shares its slot and moves with it.
- **"Its chart is in this tab's menu"** (Retirement Details) has no new home: the price takes that row. The tab's own menu lists the chart.

**What the retired rings' build settled (U6, 2026-12-17)**

- **S27's retired half, widened to its own reason.** The price stands under the row wherever the caption names no cut: where it opens on the run-outs, as S27 says, and where it says "at least 9 in 10 futures never spend below what this what-if spends", which S27 did not name. Nowhere else: the caption there gives the cost already (on Recommended's half the price said the same 85% twice).
- **What the price is a share of.** Under a what-if that changes the spending it says "of this what-if's spending"; under any other, "of your plan".
- **CELL, one style on two settings, the counts apart:** "With Guardrails, each on its own settings, your plan reads 9 of 10 and Guardrails at 8% reads 4 of 10."
- **CELL, Recommended lower (S19):** "With your Guardrails, Recommended reads lower than your plan: 7 of 10 against 8 of 10." It leaves out "B9 ranked it…": the row under that ring says so. Recommended keeps its capital in every new form.
- **Your plan comes first in the cell,** whichever half it is on; where only one side holds a style, the side with it comes first, so "without it" has a noun.
- **A style-only pair with one side not worked out** names that side: "These differ only in how spending reacts to the markets. The reading with Guardrails under new what-if is not worked out; its row says why."
- **Speech, when a what-if's reading lands:** "New what-if: 9 of 10 with Guardrails. Without it, 6 of 10." then the price, or the caption's first sentence where no price prints.
- **Two run-out shares that print alike** are said once: "Over the whole plan, every future runs out of money with your Guardrails or without it."
- **S21 where one side is named:** "is the ring under new what-if", "is the ring that reads your plan", and on Cash Flows whose ring it is ("is your plan's ring").
- **For the cold read:** "Essentials only, without it" under a row that names the style, and whether "its ring" is a place a reader finds.

**What the still-working headline's build settled (U8, 2026-12-17)**

- **The essentials line on a split budget.** The composer names the essentials' date only where it is the one date as entered. Where both dates are found (`dateguardrails`) today's line stays after the price: "The essentials alone are covered about 2 years out — around 2028 — about 9 of 10 odds." *(Since 2026-12-18, council E's Q2 as council E2 amended it, built in U11's part F1b, `f713074a0`: the line goes condition first, "If you cut your spending to the essentials alone for good, stopping around 2028 would have about 9 of 10 odds."; `docs/decisions/spending-rule-council-u11-read.md`, sections E and E2.)*
- **Snapshot's line until U9 (S13).** The dials still read the plan as entered, so on a read style it says "Every other figure on this page uses spending as entered, without Guardrails." With the style not worked out it gives no second reason under the real one. Where the style had no date it pointed at no facts, which had no stop year to be read at; since U13 they are read at the window's last year, so it points at them as on any other date.
- **RIVAL STYLE's missing forms.** With a stop-year lever on, "so both are read in 2036, the window's last year" goes. With your plan's own style not worked out: "2035 is your date without Guardrails." or "Your plan has no date in its window without Guardrails." Two what-ifs on two other styles: "Neither the date with Guardrails nor the one with Floor and Ceiling is worked out." A year already past: "2033 was your date…".
- **A pair that differs in its style alone, on the essentials' own date:** "These differ only in how spending reacts to the markets. Both rings read the essentials alone, without either side's spending rule, so no difference shows here."
- **A price said once.** With no date the lead gives no count, so the price stands under the ring; with your plan on both halves it stands once, under both.
- **Under a ring there is no caption on this route,** so a what-if's landing speaks its count, the count without the style, then the price, or nothing more where none is owed.
- **The notes under the Odds chart** describe the bars, so they say whose date the bars mark: "Without Guardrails, 2036 is as far out as the window reaches…" and "Without Guardrails, an earlier year or two can look like it clears… before 2031 finally holds…".
- **For the cold read:** whether "2033 is your date with your Guardrails. The date with Floor and Ceiling isn't worked out." tells a reader why the what-if stops in 2033, and whether the price under your plan's ring, said a second time beside a what-if, reads as a second cost.

**What the column's build settled (U13, 2026-12-17)**

Probability's key-metric column repeated the lead's date, its price and the date without the style, in older words. Each is now said once, at the top of the page.

- **The block's one caption, in every working state:** "Stopping in 2033 with Guardrails, about 14 in 100 of your plan's futures run out of money. Once a future's money is gone, it spends only what's left of your income. Guardrails reacts to the markets. Four facts under the rings, one for when one of you is on your own." It opens on the year, the style and your plan, since a what-if beside it can hold the same style in the same year, and a count with no owner could be either side's. The style is named in the third sentence, since "it" there would point at a future. "Can't repair a plan that runs out on a steady market" closes fact 3 in every state.
- **On the essentials' own date** the block says only "Guardrails reacts to the markets, and it can't repair a plan that runs out on a steady market."; the facts block says once that the four facts need a stop year.
- **S9 at the top of the scale:** "Without Guardrails, the nearest any year came was better than 9 in 10, short of holding all the way through.", never "about better than". It prints wherever the plan holds a style and the full budget has no date as entered, the essentials' own date and an unread style included, in the column and under the Odds chart.
- **"Not final yet." leaves the block.** The page's provisional line beside its title says it for everything on the page.
- **For the cold read:** whether "Extra coverage here is a typical figure…" reads as part of the answer when it stands alone at the column's foot, its affirmation under the halves (`datencguardrails`).

**What the pages' build settled (U9, 2026-12-17)**

The rule charts, Snapshot's dials, Health Care, Goals' stop tile, the tray and the plan side of a stop-year pair now follow the style's year.

- **The dials name their year** wherever they read the style's rows: "Withdrawal rate in your first retired year if you stop in 2033, in the steady future", and the tax dial the same.
- **Goals' price stands once per stop year,** in the first tile of that year, in regular weight, then that year's odds without the style: "Stopping in 2033 without Guardrails: about 8 of 10 odds."
- **The rule charts where the answer is not read with the style,** which RULE CHARTS gave no words. On the essentials' own date: "Both charts start in 2033, your date on the essentials alone: with your Guardrails, your plan has no date in its window." With the style not worked out: "Both charts start in 2035, your date with spending as entered: your date with your Guardrails isn’t worked out, and the Probability tab says why."
- **Under a stop-year lever the plan side takes STOP LEVER's words wherever the answer reads the style,** its rows the table's own where the years and tracks match; with no date, "…work stops in 2036, the window’s last year. Its spending here is without Guardrails." The downloaded file's price stands wherever its plan-side line names the answer's own year, and never after "the date without your Guardrails".
- **A lever on a plan dated on the essentials alone as entered, whose style finds a date** (`datemixed` at a typed 4% start), puts both sides on the full budget, and the pair's line says so.
- **S21's pointers:** "Its reading with Guardrails is its ring on the Probability tab." and "Each side’s reading with its rule is its ring on the Probability tab."; on Cash Flows' pair, "…on Retirement → Analysis → Probability."
- **The tray's filled Roth years** stay at the entered year and say so: "These conversion years are read with work stopping in 2035, the date without your Guardrails."
- **Stress Test's stopgap on the rule charts names its own year:** "Stress Test’s “Market drop at retirement” tests a fall in 2035, the year work stops there, on your plan as entered, without Guardrails; no page yet shows that test with Guardrails."
- **For the cold read:** whether S22's "Its spending here is without Guardrails." in the tray reads against the ring above it, which reads Guardrails; whether the essentials' own date's chart lead says why the charts start where they do.

**What the odds chart's build settled (U10, 2026-12-17)**

Odds by stop year draws both curves where the answer reads the style while someone works: the style's solid with "Your date", the curve without it hatched with "Date as entered", the essentials dotted. *(Since 2026-12-18, council N, built in U11's part F1, `02554d89f`: the hatched crown reads "Date without Guardrails · 9 of 10" or "Date without Floor and Ceiling · 9 of 10", on a label column of 19rem for Guardrails and 22rem for Floor and Ceiling at his window, and on a narrow chart "Date without" over the style's name.)*

- **The legend names each series:** "Odds with your Guardrails", "Odds without Guardrails", "Odds on the essentials alone" (S15's name, for the old "Odds on just the essentials"). A note under the chart said it once in words: "Solid bars are your plan with your Guardrails; hatched bars are your plan without Guardrails; dotted bars are the essentials alone, without Guardrails." **Since U11's cold read (b9-126):** the note says only what the legend cannot, "Dotted bars are the essentials alone, without Guardrails." where the essentials are drawn, then "Paler bars are below the line or don’t hold."; on the phone it sits with the legend above the plot. The ceiling year's bar stops at 9, as the ring's does.
- **A ruled bar's words, S25 finished for every bar:** "Stopping in 2033 with Guardrails: about 9 of 10 odds, your date, the first year the odds clear the line and stay above it for every later year." then that year's own price in the strip voice the line under the lead uses ("…typically 86% of plan in 2058; …"), so the date's bar repeats that line word for word. A bar below the line: "…about 7 of 10 odds — below the line." then its price where S1 asks. *(Since 2026-12-18, council P amending U10 by name, built in U11's part F3, `fab85558c`: every Guardrails bar's price is S3's like-for-like form, worked out once per bar and read by its spoken sentence, its tooltip and an always-open list under the chart: "Stopping in 2033 comes with less spending: about 83 in 100 have a year below plan, 26 of them fall to your essentials, typically for 11 years." on `dateguardrails`. The date's bar reads the lead's own facts in that form, so it no longer repeats the lead's line word for word.)*
- **The curve without the style:** "Stopping in 2035 without Guardrails: about 9 of 10 odds, the date as entered, the first year…"; others "…without Guardrails: about 8 of 10 odds — below the line." *(Since 2026-12-18, council N, built in U11's part F1, `02554d89f`: its crowned year says "Stopping in 2035, the date without your Guardrails: about 9 of 10 odds, the first year…".)*
- **The style's dips** print "9 of 10 · doesn't hold" and say "— clears the line, but doesn't hold." then S8's first sentence; never the health costs before Medicare.
- **The price above the plot,** only where the lead carries none: "Stopping in 2036 comes with less spending: typically 82% of plan in 2053; about 84 in 100 have a year below plan." *(Since 2026-12-18, council P, built in U11's part F3, `fab85558c`: it is the stop year's own bar price, word for word, in the like-for-like form; where every style bar prints the same odds and the two ends' prices differ, the soonest and the last years' prices both, soonest first: "Stopping in 2026 comes with less spending: about 86 in 100 have a year below plan, 26 of them fall to what has to hold, typically for 11 years. Stopping in 2036 comes with less spending: about 84 in 100 have a year below plan, 7 of them fall to what has to hold, typically for 8 years." on `dateshort` with Guardrails, a recorded fixture.)*
- **For the cold read:** whether the note naming the patterns is one line too many beside the legend; whether a price on a bar below the line reads as a lot for a year nobody would pick.

**What U11's fix round settled (2026-12-18, b9-127; part B, `0477df95e`; part C, `26860d1db`; part D, `f1c4432b3`)**

The cold read's chair (`b9-126-u11\chair-merged.md` in the session folders) ruled its BUILD list from the four clerk tables; part B built the rows that held the card and four speech rows. Where these and an older line of this file differ, these win. The four councils on the forks the chair could not settle are `docs/decisions/spending-rule-council-u11-read.md`: it amends S3 for the rival pair and U10's bars (council P), the crown's name and the label column (council N), the promise and the essentials-alone line (council E), and the rule charts' opening future (council G).

- **S6 in the comparison cell, a stop-year what-if (D7).** Beside your plan, a what-if that moves only the stop year, on the same style and settings, says how many more or fewer futures run out, by the two printed run-out shares: "Both read 9 of 10 with Guardrails; stopping in 2034, about 4 in 100 fewer run out." (an earlier year: "…about 2 in 100 more run out."). Where the shares print alike, no difference. Every other lever on one style gets each side's share that lasts instead, where the two print apart (his go, 2026-12-19): "Both read 9 of 10 with Guardrails. Out of 100 futures, your plan lasts in about 86, and new what-if in about 90."
- **S8's cause has two forms (W11):** "With more years of saving, more futures run out after Guardrails raises their spending above your plan." where the working years put money into the accounts; "With a later stop, more futures run out…" where they put in none (`dateborder`).
- **The tray's lost-discount line (W16):** where the answer reads the style at another year than the table its figures come from, it names that year ("In these figures, work stops in 2031, the date without your Guardrails.") in place of "already counted in your plan's answer".
- **Retirement Details' typed-start note (R4 and W12, its Details half):** it says where the start year's check put the bar: "…so the bars start at 270%, not at 100%, over the cut line: a cut is due whatever the market does." (under the raise line, a raise). Never "only the markets fire a cut". All retired, Probability says it too, in place of "It reacts to the markets": "At the starting share you typed, it has a cut due in 2026 whatever the market does, and it can't repair a plan that runs out on a steady market." (part C; the start year's check reads one value in every future all retired). While someone works the futures split, so the date block keeps "Guardrails reacts to the markets." (the register's *While someone works, a typed starting share can put most futures' first check over the cut line…*).
- **Speech, when a what-if's reading lands** (amends the U6 and U8 lines above): the count, the count without the style, then the price in the full voice wherever S1 owes one, printed or not, else the caption's first sentence (B5). While someone works the side names its year in the ring's caption: "New what-if, if you stop in 2034: 9 of 10 with Guardrails. …" (D17). A what-if with no style beside a side with one speaks the cell's words as it lands (B6). A provisional answer is said with the pinned box's tag first, and the final after it again, untagged (D16).
- **The odds chart's key** sits where the legend sits, by the chart's own width, not the viewport's tier: above the plot on a narrow chart.

- **The line is named (part C; amends U10's "on track" word and S9):** the odds chart's on-track label reads "on track: 9 of 10 or better", and S9 "…was about 7 of 10, short of the 9 of 10 or better a date needs." (at 9 or the top: "…was about 9 of 10, but a later year falls back under 9 of 10."). The hold clause and the chip "On the line" stay as they are (the register's *Copy forks in his words…*, its 2026-12-18 rider).
- **S8 opens on the date rule (part C):** "A date needs its year and every later one to read 9 of 10 or better. Stopping in 2029 to 2034 reads …"; the dip bar's words take the same sentence.
- **Recommended names itself (part C):** "…85% of what Recommended spends when Alex is 90." Other what-ifs keep "this what-if".
- **Snapshot's dials (part C; amends U9's dial words):** "…if you stop in 2033 with your Guardrails, in the steady market"; all retired "Withdrawal rate this year, in the steady market"; a one-line definition of the steady market under the dials. Cash Flows' steady sentence: "One future, in a steady market, with stocks and bonds each at their own middle return every year."
- **The survivor spending line and step-down (part C):** "…a month of spending on your own, without Guardrails (today: …)", once per page; the step-down gives both ends, "…steps down from about $3,460 to about $2,050 — as one…", from the run.
- **The tray on a plan with no date (part C):** "In the year tables, its spending is without Guardrails."

- **S16's bold line names its year (part D):** where every side's run stops work in one year, the year follows the basis: "With spending as entered and work stopping in 2035, your plan holds ~$960,000…"; on the essentials' track "On the essentials alone, with work stopping in 2033, your plan holds…". Its at-least share names its denominator: "Of the futures with at least one of you still living in 2049, at least 1 in 4 have nothing left invested."
- **S14's floor note on the plain charts (part D):** one line where a style rides the essentials' track: "This chart draws your plan without Guardrails, on the essentials alone once work stops: the level your answer’s date is figured on." (with a full-budget date, "…once work stops in 2033.").
- **The scope line with a real reason above it (part D):** on Stress Test, where "No bar here tests stopping at your date with your Guardrails." prints, and on Goals, the page ends "Every figure on this page uses spending as entered, without Guardrails." and nothing after it, as on Snapshot.

## The cold read owed before it is called done

A's five questions, with one reader given the spoken string alone: which number is yours, what do you give up for it, could you spend more than
planned, what if you never cut, is Recommended better or worse. Households: `budgetguardrails`, `offtracktypical` at a typed 4%, `tablewidest`,
a tie, `healthgap` at 6%, `dateguardrails` (a reader must name 2033 as theirs and 2035 as the table's). Added by the plan step: `dateborder` at 6%
(does "no date" beside years that read 9 of 10 make sense), `dateshort` (neither), `datesavedrisen` on Guardrails as shipped (only with: whose life does the 2036 table show), what "in 2055" and "about 10 in 100" count, how a year gets below the plan with no cut, whether "the cost is less spending" reads false over a typical future that spends all of its plan or more (`dateloan` at 4%, `surplus` at 5%), whether "Date as entered"
still reads as without the style, and whether "More than covered" beside "Well on track" makes dropping the style look better. *(Read by U11,
2026-12-17 and 18; its card is in `docs/caddie/cold-read-log.md`. "Date as entered" did not read as without the style and is "Date without
Guardrails" or "Date without Floor and Ceiling" since council N's part F1, `02554d89f`; the style-off pair's two words gained council N's clause in
the same commit.)* **Flips:** "Well on track" taken as
"covered" or "room to spend more" becomes "On track" on every such reading; an only-with reader who takes the last-year table as their own
life moves Cash Flows' rule view up, never the table's year.

## Council A: the verdict whole

### Recommendation (A)

BUILD IT as one UI composer (lead, price, ring line, spoken string) that every host reads. `planReadingFor`, the solver and src/engine stay untouched. Final words for every state are in `split`.

Q1. Snapshot, under the ring: basis sentence, price, state tax, scope line, caveat. The hold clause leaves. In Probability's halves the first row becomes "Without Guardrails: 7 of 10"; today's caption stays.

Q2. The engine's tag stands. On any reading taken with a style, the top tag prints "Well on track", never "More than covered". No threshold.

Q3. The lead carries one grade, the rule's. The price takes the values-note row on all five tabs, stone-900. On a styled plan the re-figuring line moves to the title row so it never hides the price.

Q4. Every half reads its own side's style, still-working what-ifs included (whatIfRun.ts:781). Recommended: (a), three edits (useWhatIf.ts line 219 and line 272 and Shell.tsx line 759 at 1a4a7fa39; built in U4). No solve carries the rule, so the NEGATIVE holds.

Q5. Own-style sentences; the style-only line keys on the two bundles, not on even counts.

Q6. Keep and name: bars, fan, survivor, essentials, trim, hold (Probability only). Drop "room" where the rule's count is lower. Comparisons and Confidence, retired, print both run-out shares.

Q7. The price sits directly under the date, one element, on every host, and ends on that year's odds without the style.

PHONE: same words and order, price right after the lead, wrapping, nothing cut.

PLANT FIRST: title row, Snapshot, Confidence, long names, phone, ubuntu. A caveat past 731 px returns here.

AMENDS: R10, R11, R12, R23, KTD10, KTD16, D1's note, architecture 7.8, the lower-count ruling (order, pointer, ceiling words), U7-seat items 1 and 2, U7-date-seat item 1, and the run-out-leads rule for the short price only.

FILE: survivor count, hold, room and trim read with the rule.

### The words and the split (A)

COUNCIL-DECIDED: structure, seats, price rule, Q4 to Q7. YOURS TO REVIEW, ships now: "Well on track" and the "less spending" label.

PRICE. Opens "The cost is less spending: "; in the tabs' row, "Less spending: ".
- Guardrails, typical share under 100%: "typically 85% of your plan at 90; 1 in 10 have a year at 61% or less." If that low year is at a limit or ran out: "; about 33 in 100 fall to your essentials" (no budget: "to what has to hold"), plus ", typically for 17 years" outside the row. If under 10 in 100 reach them: "; about 83 in 100 have a year below it."
- Guardrails otherwise: "about 71 in 100 have a year below your plan; 1 in 10, at 70% or less." or "; about 58 in 100 take a cut."
- Floor and Ceiling: "about 56 in 100 are cut to 85% of your plan, typically for 9 years."
- Snapshot and speech say "when Alex is 90".
- Rule lower, or nobody below plan: no price. Row: "What Guardrails does to spending is on the Probability tab." (there: "is under your plan's ring.")

LEAD, RETIRED
- Higher or lower: "On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10."
- Same: "…9 of 10 futures, the same count as without it." Run-outs differ: "…, as without it, but about 10 in 100 fewer run out." ("more" if worse)
- Ceiling to 9: "…9 of 10 futures. About 14 in 100 more run out of money than without it." Few: "A few more run out of money than without it, fewer than 1 in 100."
- Unread or unbuilt: ring as entered; "On the line: 7 of 10 futures your plan covers with spending as entered. Guardrails isn't worked out." Row: "Why is on the Probability tab." Snapshot prints the reason.

SNAPSHOT: "With your Guardrails, the money lasts in 9 of 10 futures. Without it, in 7 of 10." Scope: "Every other figure on this page uses spending as entered, without Guardrails."

RECOMMENDED: "B9 ranked this without Guardrails." If lower, also beside Apply: "With your Guardrails, this reads lower than your plan: 7 of 10 against 8 of 10. B9 ranked it without Guardrails."

CELL: "With Guardrails, your plan reads 9 of 10 and new what-if reads 8 of 10." / "Both read 9 of 10 with Guardrails." / "Your plan reads 9 of 10 with Guardrails; new what-if reads 7 of 10 without it." / two styles, even: "Both read 9 of 10, each with its own spending style." Style-only, in front: "These differ only in how spending reacts to the markets." One side unread: today's as-entered pair.

Q6: hold opens "Without Guardrails, your plan sits close to the line"; trim ends "it would read on track without Guardrails."; "Essentials only, without it: …"; "Over the whole plan, about 9 in 100 futures run out of money with your Guardrails, and about 30 in 100 without it."

DATES
- Sooner or later: "Your fuck-off date is about 7 years out — around 2033, with your Guardrails. Without it, around 2035."
- Same: "…, with your Guardrails or without it."
- Only with: "… Without it, none within the next 10 years."
- None with: "No fuck-off date within the next 10 years with your Guardrails. Without it, around 2036."
- Neither: "No fuck-off date within the next 10 years, with your Guardrails or without it."
- Unread: today's lead and ring, then "Your date with Guardrails isn't worked out."
Line under it, for sooner, same and only-with: price, then "Stopping in 2033 without Guardrails: about 8 of 10 odds." Same date with equal counts ends instead: "Without Guardrails, about 7 in 100 more run out." Later and none: today's "odds take longer to get as good" / "don't get as good" sentences, and Snapshot's ring adds "Without Guardrails: 9 of 10". Neither: no line. Caption stays "if you stop in 2033". Edge and dip notes read the rule's track, without the Medicare cause.

COLD READ: Which number is yours? What do you give up for it? Could you spend more than planned? What if you never cut? Is Recommended better or worse? One reader gets the spoken string only.

### Rationale (A)

The Hawk vetoed the pilot's lean, not the direction. All four of his lifting conditions are built in: the price travels with the count on every host, it has a second fact, rule dates print that year's odds without the style, and "More than covered" never prints on a ruled reading.

The red team's hits held and changed the words. One typical share is the mildest figure: 38 higher readings have a 1-in-10 low year at least 20 points worse. 70 of 156 ties hide different run-out shares. In 29 of 70 sooner or rule-only dates the year reads 0.65 or less without the rule.

My checks (Figtree, Windows; the probe reproduced the 1,034.9 px control):
- "The cost: typically 85% of your plan" can read as a price equal to 85% of the plan. So the label is "less spending".
- Ties print the difference, not two shares. nc at default lasts in 0.97 of futures yet prints 9 of 10, so "about 3 in 100 run out" would fight the count.
- Every retired reading where the rule is higher, and every sooner, same or rule-only date, has a price from facts already held. The 12 sooner Guardrails dates with typical spending at 100% use the below-plan and cut counts; this meets council B's gate.
- Leads run at most 1,093 px of 1,152, except the rare "few" ceiling drop (1,108). Rows run at most 551 of about 555. The date price line is 1,110.

Q2: the as-entered gate still prints "More than covered" on inherited at 4%, where typical spending is 76% of plan. A word keyed on the pass has no such hole.

Q4: unlike bases side by side mislead on every styled plan. The inversion is rarer (healthgap at 6%, in hand-built mixes) and can be said in words.

The oracle had already settled that grades may not touch bare counts, and that a same count with another grade occurs only at 0 of 10; one grade per lead removes both problems. No seat abstained.

### Confidence (A)

7 of 10 (medium). All eight seats converged after rebuttal on the structure, the two-fact price, the no-style odds on dates and Recommended (a), and the red team could not break the structure. I measured the final forms and tallied price coverage over all 333 retired and 145 still-working runs. It is not higher because these exact words have not been rendered in the app, on the phone or on ubuntu, 'Well on track' and 'Less spending' have had no cold read, the row has only about 4 px spare at its widest, and Recommended was tested on hand-built mixes, not solved records.

### The veto (A)

Fired: yes. That the spending style raises the odds, or brings the quit date forward, at no cost to how the household lives, and that the spending it typed is 'more than covered'. Fired on the pilot's lean. This verdict does not ship that lean; it adopts all four of the Hawk's lifting conditions, so no live veto remains. If any one is dropped in the build, the veto is back.

### Dissent (A)

**Who:** Minimalist, joined by the Architect, Advocate and A11y Auditor after rebuttal (half the elders); the added point is the Red Team's

**Position:** "'More than covered' prints under a style only if the plan as entered earns it too; otherwise 'On track'. This ... adds no word. 'Well on track' and 'Covered by...' are new words nobody has read cold." The red team adds: no proposed word does the guarding, so treat the word as taste and make the price carry the honesty.

**What would flip it:** A cold reader of offtracktypical at a typed 4% (typical spending 61.5% of plan) takes 'Well on track' to mean the planned spending is covered or that there is room to spend more. Then print 'On track' on every ruled top reading. Do not use the as-entered gate: it still prints 'More than covered' on inherited at 4%, which the veto bars.

### The red team's attacks (A)

- **Q4(a), near-unanimous: run Recommended with the household's style, because 'like for like the pair is 9 and 9'** (high). Inverted winner. The 9-and-9 pair is one hand-built bundle on one seed. A strategy that beats the plan as entered can read worse than doing nothing under the style, the exact harm (a) was chosen to remove. The proposed 'B9 ranked this with spending as entered' never says so, and an as-entered difference cell (6 and 6) hides it. Needs its own sentence for this state. *Evidence:* I ran 12 hand-built order/Roth mixes (not solver picks) on six seeds. healthgap, Guardrails 6%: plan 0.5815 entered, 0.7595 ruled (8). The best mix as entered, 0.6215, reads 0.651 (7); bracket-fill alone, 0.6105, reads 0.6115 (6). At shipped defaults, proportional plus $80k conversions: 0.591 entered, 8 against the plan's 9. Scratchpad recflip.jsonl.
- **Q3 same-count form ('the same count as without it', 'with your Guardrails or without it') followed by 'The cost: ...'** (high). The pair nets to 'you give up 11% and get nothing', so the household drops a style that is working. The printed tie hides the gain. It also hides a loss: only the Hawk covers a tie where run-outs double. Where the two run-out shares differ, the same-count line must print both. The same-date form has this fault too. *Evidence:* part1.jsonl: 102 of 156 same-count readings would print a cost. In 31, run-outs fall 3 or more in 100. nc at default Guardrails: both 9 of 10, run-outs 13 to 3 in 100, price '89%'. Reverse: healthline at 8%, run-outs 5 to 10 in 100. Same date: date65 default 0.923 to 0.996. Insight 162 (readers net a pair).
- **The shared first price form: 'The cost: the typical future spends N% of your plan when Alex is 90', standing alone on Snapshot, the lead, speech and Cash Flows** (high). Labelled 'The cost:', one median at one age reads as the whole price. It is mildest where the bad years are deep. In the caption four facts follow it; on these hosts nothing does. Only the Fiduciary adds a second fact (lean years). Add it wherever the low year sits far below the typical share. *Evidence:* part1.jsonl: of 118 higher readings using this form, 38 have a 1-in-10 lowest year 20 or more points below it. healthnc at 6% would print 98%, while that low year is 61% of plan ($33,848 against $55,500) and 78 in 100 futures fall below plan. healthline at default prints 93%; its low year is 59%. Insight 208.
- **Q7: a sooner or rule-only date is honest once the typical-at-90 price sits under it** (high). Quitting can't be undone; making the cuts is optional. Most seats leave out of the lead what that year reads if the cuts are never made, so Goals, speech and Cash Flows omit it. The short price also drops the run-out count a standing ruling puts first. Put 'Without Guardrails, stopping then reads N of 10' in the same element on every host. *Evidence:* part2.jsonl, 145 runs: 70 sooner or rule-only dates. In 66 the worst 1 in 10 runs out. In 29 the year reads 0.65 or less without the rule. tablewidest at default, 2032 to 2027: price 82%, 0.60 without it, 33 in 100 futures at their lowest limit, typically 17 years. date at 6%, 2035 to 2028: 0.48.
- **The fallback price bodies: 'have a year cut, by up to 15%', 'at least one year below your plan's spending'** (medium). 'A year' reads as one lean year. For Floor and Ceiling it is typically most of a decade at the lowest limit. The count says how many futures, not how long, and the composer drops the years figure the engine already holds and the long caption prints. Add 'typically N years' at the limit. *Evidence:* part1.jsonl: in the 33 higher Floor and Ceiling readings, 48 to 81 in 100 futures spend at the lowest limit, for a median of 6 to 18 years. Dossier on still-working dates: 60 to 73 in 100, typically 8 to 14 years. The figure is yearsOnLimitMedian, src/shared/model.ts.
- **Q2: a changed top word (a gate on the as-entered tag, or 'Well on track' for any ruled reading) fixes 'More than covered'** (medium). No proposed word does the guarding. The gate still prints 'More than covered' over deep cuts when the plan also earned it as entered. 'Well on track' still sits over a 61.5% life. Neither touches the grade below. Treat the word as taste and make the price carry the honesty; do not let a new word excuse a weaker price. *Evidence:* part1.jsonl: inherited at 4% is over-funded both ways, so the gate passes it, with the typical future at 76% of plan, a 1-in-10 low year of 62% and all 2,000 futures below plan. offtracktypical at 5% goes 3 of 10 to 9 of 10, plain 'On track', typical 69%, 66 in 100 futures at the essentials.

## Council B: the verdict whole

### Recommendation (B)

OPTION C, with two stop years kept apart in code (`buildTableBase` takes a required 'headline' or 'entered').

HEADLINE YEAR: the rule's date. If the rule was read and has no date, use the window's last year with the rule's count, never the date as entered. Keep everything as today if there is no style, the rule is unread, or only the essentials have a date and the rule finds none.
ENTERED YEAR: today's pick, unchanged.

Q1. Headline year, with the rule: rings, what-if rings, rule charts, Snapshot's dials, working-route Health Care, Goals, tray. Everything else stays at the entered year, named.

Q2. Each ring runs at the headline year with its own style and price; style off reads as entered there; a typed stop year uses its own. Whenever either side holds a style, print both as-entered counts at each ring's stop, in the same frame (`probabilityDifferenceAsEntered`). What-if tables stay at the entered year. With a stop-year lever on, the pair's plan side moves to the headline year, as entered and labelled. The health line compares one stop year.

Q3. Rule charts move now, on their own meta. Plain charts name their year.

Q4. Dials read the rule lane's own steady rows, using the existing "if you stop in 2033" labels. The fan stays as entered, with its year under the title.

Q5. Odds: the rule's curve leads, solid, crowned "Your date". As entered is hatched, its date marked "Date as entered" *(since 2026-12-18, council N's "Date without Guardrails" or "Date without Floor and Ceiling", U11's part F1, `02554d89f`)*. The essentials keep a third pattern. The price sits above the plot and in each rule bar's tooltip and speech. If fit or grayscale fails, draw as-entered bars with no rule mark. Build this last, as its own commit. Goals and tray follow the headline; Goals' tile carries the price. Stress Test and Social Security stay as entered; split `planReadingFor` in two.

Q6. Words are in `split`.

Q7. OUT, registered in this order: Cash Flows' rule view (with its file, Maps and Analysis charts), Stress Test with the rule (council first), the rule's fan, Calibration, claim ages, the rule's later-years list, any date search for a what-if.

GATE: no sooner year prints until council A prices Guardrails where typical spending is 100%. Use `anyCutFutures`.

### The words and the split (B)

COUNCIL-DECIDED: the two bases, fallbacks, what-if rule, dials, Health Care, baselines. YOURS TO REVIEW, ships now: the one-year sentence and the two-curve Odds chart.

Q6 FINAL WORDS ("Guardrails" = the style held)

A) Dates differ, or the rule finds none. Ending: "the date without your Guardrails."
- Cash Flows and file: "In this table, work stops in 2035, …"
- Pair: "Your plan: work stops in 2035, …"
- Maps: "In these figures, work stops in 2035, …"
- Social Security: "Each strategy here has work stopping in 2035, …"
- Stress Test: "Every bar reads your odds if you stop in 2035, …" If the rule has a date, add: "No bar here tests stopping at your date with your Guardrails."
- Savings: "In this chart, work stops in 2035, …"
- Plain charts: "This chart draws your plan with spending as entered, without Guardrails, with work stopping in 2035."

B) Only the rule finds a date: "Without your Guardrails, your plan has no date in its window, so this table has work stopping in 2036, the window's last year." Swap in "these figures have", "each strategy here has", "this chart has", "every bar reads your odds if you stop in 2036". Pair: "Your plan: without your Guardrails there is no date in its window, so work stops in 2036, the window's last year."

C) As entered only the essentials have a date, and the rule finds one: A's lines ending "the date for the essentials alone, without your Guardrails." Note: "Once work stops, this table shows essentials-only spending."

D) Same date, neither, unread, no style: today's words.

HEALTH CARE: "On this page, work stops in 2033, your date with your Guardrails." Add A's price if sooner or only-with. No rule date: "With your Guardrails, your plan has no date in its window, so this page has work stopping in 2036, the window's last year."

RULE CHARTS: "Both charts start in 2033, your date with your Guardrails. The dashed line is spending as entered from that same year." No date: "Both charts start in 2036, the window's last year: with your Guardrails, your plan has no date in it."

FAN: "With spending as entered, work stopping in 2035. The range with your Guardrails isn't built yet." Only-with: "Without your Guardrails, your plan has no date in its window, so there's no range to draw. The range with your Guardrails isn't built yet."

RIVAL STYLE: "2033 is your date with your Guardrails. The date with Floor and Ceiling isn't worked out."

STOP LEVER, plan side: "Your plan: work stops in 2033, the year your answer's date gives. Its spending here is as entered."

BASELINE: "your plan as entered".

Any page printing a sooner year with no priced headline above it prints A's price.

### Rationale (B)

All six seats ended on C. B draws 8 of 10 under a 9 of 10 ring. A leaves the rule charts at 1 cut when the rule's own 2033 run makes 3 cuts and holds 21 years at the essentials.

The red team broke two parts of the first consensus, and every seat accepted the repairs.

1. Fallback. I re-tallied part2.jsonl at 134 rows. Guardrails finds no date on 10 rows where the plan as entered has one. On 3 of them (datecoststale 0.88, datesaved 0.86, datesavedmoved 0.86) the rule still clears at the date as entered, so that ring would read 9 of 10 under "no date". All 10 fail at the window's last year, and `decideTrack` guarantees it: a date exists only if the last year clears.

2. What-if rings. Claiming at 62 reads 9 beside 9 with Guardrails while the as-entered count drops from 8 to 7. Both as-entered counts therefore go in the frame. A rival style also gets a line saying whose year it is.

Price gap, confirmed: 10 sooner Guardrails rows show typical spending at 100%, so `priceShowsLess` finds no spending drop to name. The cut count is already in the facts.

Dials and Health Care move because their working route reads only steady rows, which the rule lane already writes (3.0% against 7.0%; $288,258 against $312,321). Naming a rosy figure is not enough when the true one is nearly free (D7).

Only-with tables stay at the window's last year. Moving them is B for those households: datesavedrisen at 6% reads 48% as entered at its rule date.

The Q6 lines name one year. The lean's "with your Guardrails it is 2033" prints a sooner date unpriced on the download, Social Security and Stress Test, against his condition. I rejected "your date is sooner, because it cuts spending in some futures": it gives no size, and it is false where all 16,000 futures are cut.

The rule's odds curve needs no run, and nothing else shows why a date comes later: in 3 of 4 "later" cases the rule clears at the earlier date, then dips.

No abstentions. The veto is honored: nothing it bars ships.

### Confidence (B)

8 of 10 (high). Six seats reached C independently, the red team could not revive A or B, and its two high-severity hits were conceded and repaired by every seat. I confirmed the fallback and the price gap in the raw rows and source. It is not a 9 because the repaired Q2 was not attacked again, the claim-at-62 probe covered four households, nothing was rendered or measured for fit, browser time for a styled what-if is unknown (about 6.5 s against 4.0 s in node), and nobody has cold-read a page at a second stop year.

### The veto (B)

Fired: yes. Fired against options this verdict does not ship, so it is honored and not live. (1) Option B, including only-with pages at the rule's date: "if we stop in 2033, these are our years", when the page draws an early stop with no spending cuts, a plan they don't have. (2) The lean's unpriced "with your Guardrails it is 2033": that the sooner date costs nothing. (3) A styled what-if ring without its as-entered count at the same stop: "claiming early costs us nothing." The Hawk endorsed option C with these repairs, and that is what ships.

### Dissent (B)

**Who:** Fiduciary Advisor (only-with tables); Minimalist (Odds bars)

**Position:** Where only the rule finds a date, as-entered tables should stop at the rule's date, not the window's last year. "`dateshort` at a typed 4% has its date today, so the last year would show ten extra working years nobody plans. `datesavedrisen` at 6% is 2029 against 2036." Second dissent, on the Odds chart: the rule's bars should wait, because leaving them out makes nothing false once the as-entered crown is renamed and nothing marks 2033, and they add up to 11 counts that each owe a price.

**What would flip it:** Tables: a cold reader of an only-with household takes the 2036 table as their own life even with its sentence, and Cash Flows' rule view is not landing next. Even then the fix is that rule view; the veto bars as-entered spending at the rule's date. Odds: the second curve fails the chart-text gate or the grayscale look, or a cold reader cannot say which bars are theirs. Then ship the as-entered bars with no rule mark.

### The red team's attacks (B)

- **Q2: every what-if ring runs at the headline year with its own style (all six elders)** (high). A harmful lever looks free, because the rule absorbs it as cuts. Claim ages are then compared under the rule on Probability, which R23 and the veto bar, while Social Security shows the same choice as entered. Fix: with a style held, print BOTH halves' as-entered counts at the same stop, in the same frame as the rings. Do not leave it to the price figure. *Evidence:* My probe, 16,000 futures, dateguardrails at 2033. Claims 67 then 62: as entered 77.81% then 74.62% (8 then 7 of 10); with Guardrails 85.59% then 85.48%, both 9 of 10. Rings also tie on date and datesaved, not tablewidest (9 then 8). Shell.tsx, claims slots: "ranking claim ages under a rule rewards the one that forces more cuts".
- **Q2, style changed: "the new style at that year" (all six)** (high). The comparison is rigged. The headline year is the earliest year the plan's own style holds the line, so a rival style is tested where it has not yet cleared. Guardrails beats Floor and Ceiling by construction, and nothing says the rival's date is often a year later with far smaller typical cuts. Fix: say the year was chosen by your Guardrails and that the other style's own date isn't worked out. *Evidence:* part2.jsonl. Walked household (datesplit) at 2033: Guardrails 0.856, "9 of 10", typical spending 86%; Floor and Ceiling 0.847, "8 of 10", 100%, its own date 2034. tablewidest at 2027: 9 against 7 of 10, yet Floor and Ceiling clears in 2030 at 100% spending against 82%. Where Guardrails moves the date, the rival misses the bar in 15 of 16.
- **Fallback when the rule finds no date: use the date as entered (Hawk, Architect, Minimalist, Fiduciary)** (high). The ring can read 9 of 10, at or above the bar, under a headline saying there is no date with Guardrails. The dossier's premise that the rule always reads below the bar there is out of date. The window's last year cannot contradict the headline, since decideTrack finds no date exactly when that year fails. Craftsman and Advocate are right; the majority is wrong. *Evidence:* part2.jsonl at 98 rows: 10 none-with cases. In 3 the rule clears at the date as entered: datecoststale 0.88, datesaved 0.86, datesavedmoved 0.86, all 2033 at a typed 8%. At the last year all 10 fail (0.58 to 0.84). Mechanism: dateSearch.ts, decideTrack, the clearing suffix exists only if the top clears.
- **"A sooner date carries council A's price" (Goals tile, Q6 sentences, what-if rings)** (high). For some sooner dates the app has no spending price to print. The typical future spends 100% of the plan at 90, so the existing price function returns nothing and only the run-out line prints. The sooner date would appear without its cost in cuts, breaking Briggsy's condition. Fix: council A must supply a cut-count price for this state before any surface names the year. *Evidence:* part2.jsonl: 8 "sooner" rows print no "comes with less spending": dip, dateloan, daterepeat, daterising at typed 6% and 8%. On dip at 8% the date is today against 2031, yet 9,354 of 16,000 futures are cut at least once. Code: priceShowsLess, probabilityView.ts:1081-1085.
- **Two bases in copyRunFor: the what-if ring at the headline year, its tables at the date as entered** (medium). A stop-year what-if between the two dates flips sign. It works longer than the plan on Probability and shorter on Comparisons and Cash Flows. Trying the as-entered year moves the ring and changes nothing in the tables. Only the Hawk saw it, and naming both years does not fix a printed difference. Fix: while a stop lever is on, draw the pair's plan side at the headline year, as entered. *Evidence:* whatIfRun.ts:729-749: the lever's year drives both ring and tables. dateguardrails, stop 2034: the rule's odds rise from 0.856 to 0.898, while the tables lose a working year against 2035. tablewidest (2027 against 2032) inverts for 2028 to 2031. Comparisons prints a difference figure (comparisonsView.ts:314).
- **C's shared rationale ("no page draws a plan nobody has") and leaving Health Care at 2035** (medium). The rationale is false. Once the headline is 2033 with Guardrails, a 2035 page without it is also a plan nobody has, wrong in year and in spending. Five elders move the dials because 3.0% is rosy and cheap to fix, then leave Health Care rosy on the same steady rows. Move it on the same lane, and rank Cash Flows' rule view next. *Evidence:* Stop-year report, section 1 items 3-4: on all three styled working seeds at default settings, the rule's steady rows equal the as-entered rows at the same stop. Premiums $288,258 at 2035 against $312,321 at 2033. healthCareView.ts:607-613: the working route reads only steady rows. Shell.tsx:694: Cash Flows opens on the steady view.
