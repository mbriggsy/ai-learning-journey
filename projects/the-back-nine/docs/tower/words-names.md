# One name for each thing on the results pages (words lead b9-sitdown-31 since 2:00 PM on 12-24; b9-sitdown-29, b9-sitdown-28, b9-sitdown-25, b9-sitdown-24, b9-sitdown-23, b9-sitdown-20, b9-sitdown-19, b9-sitdown-16, b9-sitdown-15 and b9-sitdown-7 before it, 2026-12-23)

For b9-156 (lane 1), b9-157 (lane 2), b9-158 (lane 3), b9-159 (lane 4). This file adds to `docs/app-words.md`; that list still holds.
Where a name here comes from the finished entry screens, the entry key is named: **entry's keys are off limits, so the results pages
move to them.** Counts are non-comment lines of `src/ui/copy.ts` at `1cbd6b22c` that hold the word, mine, by grep: a size, not a census.

**How to use it.** "Use" is the one name. "Not" never ships in a sentence you touch. A name that is missing, or one that makes a
sentence false or clumsy: message me (`b9-sitdown-31`) in one line with your pick, and keep going. I answer and add the row here.
Read this file again before you send "ready": it grows during the day.

## 1. Who does what

| Use | For | Not | Note |
|---|---|---|---|
| B9 | the app doing anything: counts, adds, assumes, compares, ranks, shows | the tool, this tool (54 lines), we, our, us (38), the plan as the doer ("the plan expects": 10), the engine | "Our projections can overstate…" becomes "B9 can overstate…" |
| your plan | what he built | today's plan, your plan today, the baseline, as it stands | Stress Test's bar label "Baseline" becomes "Your plan" (lane 3) |
| a what-if | a changed copy set beside your plan; "a kept what-if" once kept | scenario, alternative, proposal, option | |
| you / the two of you / a first name | the people | your household (11), spouse, surviving spouse, both of you | "a surviving spouse's Medicare surcharge" becomes "the Medicare surcharge of the one of you on your own" |
| passes / on your own | one of the two dying, and the one left | dies (8), death, widow, survivor (in a sentence), alone, left alone | Lane 1: `probabilityBar*` and `rc-screens.spec.ts:591` change together: "when the second of you passes". Social Security's own term is "survivor benefit": it keeps its real name |
| Choose | picking from options | pick (29), select | "Select all" in a text box stays |

## 2. Working, and the years after

| Use | For | Not |
|---|---|---|
| stop working ("when you stop working", "after you both stop working") | the date work ends | retire, retired, retiring, "work stops", "work has stopped", work-optional |
| the year you stop working; "stop year" only in a chart title or axis with no room | that year as a noun | retirement year, retirement date |
| a working year | a year with pay in it | pre-retirement year |
| the years after you stop working; "your first year with no one working" (entry: `spendStyleStartWorkedOut`) | the years with no pay | the retired years, your first retired year, retirement (as a span of time) |
| your date | the first year you can stop working and stay on track | fuck-off date, work-optional date, retirement date |
| on track = 9 of 10 futures or better (`ON_TRACK_LINE`) | the line the odds are held against | safe, success, confident |

"Retirement" stays only inside proper names and real terms: Retirement expenses, Retirement Details, the Retirement menu,
retirement account, full retirement age.

## 3. The futures and the odds

| Use | For | Not |
|---|---|---|
| futures (166) | the many market-and-lifespan runs of your plan | paths, simulations, scenarios, projections, trials, runs, outcomes |
| N of 10 futures | every count. Also the two ceilings: "better than 9 of 10", "more than 9 of 10" (lane 1 owns `XOFTEN_CEILING*`) | in 10, out of 10 (inside a sentence), percent of futures, a probability |
| odds | how many of 10 futures your money lasts in | probability, chance, likelihood, success rate, confidence (in a sentence) |
| the middle future / the middle of your futures | the median | median, typical, average, expected, most likely. Lane 1: `probabilityRuleFactDriftLabel` says "Typical": if it is the median, it says "middle" |
| the steady market / the rough market (`STEADY_ONE`, lane 2's; `workbenchView*`) | the two single futures the year pages show | steady path, the middle-of-the-road path (11, lane 3: if that run IS the steady market, say so; if not, tell me what it is) |
| your answer | the headline result | result, verdict, headline, reading, read |
| count | one "N of 10" figure | score, number, reading |

"Probability" and "Confidence" stay as page names only.

## 4. Money

| Use | For | Not |
|---|---|---|
| your savings (232) | everything in your accounts together | portfolio, nest egg, assets, invested money, investments (except with "earn", "gain", "lose": "your investments lost money") |
| balance | what one account holds | value, amount |
| your money runs out / your money lasts (entry: `spendStyleNoneRunOut`, `spendStyleSkipOffHelp`, `spendStyleLowerZero`) | savings reaching $0, and the opposite. Past tense in one future's year: "the money ran out in 2051". Short labels: "Money ran out", "Futures that run out" | the savings run out, are used up, is gone, depleted, runs dry, runs short, fails, "your plan covers" |
| comes up short / shortfall | ONLY a working year whose pay does not cover its costs (lane 4's pay-check notices) | never for savings reaching $0 |
| draw (verb): "B9 draws from your Roth", "the share of your savings you draw" (entry: `spendStyleStartOwnLabel`) | taking money out of savings | take out, pull, tap, spend down, draw down |
| withdrawal (noun), in the fixed names: withdrawal order, required withdrawal, withdrawal rate | the noun for the same thing | a draw, drawdown, distribution, RMD |
| show (a chart shows, a bar shows) | what a chart does | draw, drawn (27: "no bars to draw", "the bars are drawn with…"), plot, render. "Draw" is money only |
| Taxable / Pre-tax / Roth / HSA as the short group labels; in a sentence "your brokerage and bank accounts", "your pre-tax accounts", "your Roth accounts" | the account groups. **Changed with lane 2, who read the code:** the taxable group holds brokerage accounts AND bank accounts (`KIND_TO_BUCKET`, `src/intake/intakeMap.ts:103`; `isBankAccount`, `src/intake/accountKinds.ts:24-26`), so "Brokerage" as its label is false for a bank account. A page that shows the label "Taxable" says once what it holds | Brokerage (as the group's label: lane 3's `leverOrderBucketTaxable` and `leverPolicyTaxableFirst*`, lane 4's `reentryBucketTaxable`), taxable savings, taxable account, tax-deferred, tax-free |
| in today's dollars (48); in future dollars (item 61) | figures with inflation taken out; figures in the dollars of the year shown | real, inflation-adjusted, constant dollars; nominal |
| about $N in a sentence; ~$N only where the figure stands as a mark (a chart label, a table cell, an axis, the Tax hero's "~$N more left to your heirs") | a rounded or uncertain figure. **One hedge a figure: never "about ~$N" (48 lines)** | roughly, around, approximately, or so |
| left to your heirs, after taxes | what remains at the end, for the goal and its figures | estate, legacy, bequest, beneficiaries, leave behind (in a sentence; the goal's own name stays) |

## 5. Spending

| Use | For | Not |
|---|---|---|
| your spending | the figure from Retirement expenses, after any cut or raise | living spending (34, lanes 1 and 2), living expenses, living costs, budget (117 with entry's), lifestyle |
| spending as entered, only through `SPENDS` (lane 1 owns; trap 8) | your spending with no cut or raise | the spending you entered, unstyled, without the rule (as a name) |
| your full spending (`oddsSeriesHero`) | all of it, against the essentials alone | your full budget |
| line / your lines | a row of Line by line | budget line, item |
| your Essential lines (Line by line) / the part of your spending that can't be cut (One figure) | what a cut never goes below, in every key that knows which way the plan enters spending. **Changed with lane 1** | the floor, the hold, needs, must-haves, core, minimum, has to hold |
| the essentials (`SPENDS.floor`, `oddsSeriesFloor`) | the same thing, ONLY in a chart label that must fit and in a builder that can't know the plan's way of entering spending. Lane 1 owns both | bare "essentials" in any new sentence whose key knows the plan |
| extras (entry: `spendStyleCutDollars`) | lines not marked Essential | discretionary, wants, flexible spending |
| premiums beyond Part B (entry: `medicareExtrasForkLegend`, "Premiums beyond Part B"; Profile says "Medicare beyond Part B") | Part D, Medigap and Medicare Advantage premiums. **Corrected with lane 3:** my first row said "Medicare extras", which the entry never says and which put two kinds of "extras" on Health Care | Medicare extras (`workbenchLineMedicareExtras`, lane 2), extra coverage, coverage beyond Part B (`healthPartExtras`, lane 3), Medicare extra coverage (`assumptionMedicareExtrasName`, lane 4). "Extras" now means one thing only: lines not marked Essential |

A total that holds more than your spending says what it adds, every time: "your spending, health premiums and income tax".

## 6. The spending style (trap 2: lanes 1 and 2 share every row here)

All from the entry drawer's `spendStyle*` keys.

| Use | For | Not |
|---|---|---|
| spending style | the choice. First mention on a page, and every label | spending rule (9), strategy, policy, method, approach |
| Keeps pace with inflation / Guardrails / Floor and Ceiling | the three styles, capitals as shown. Where the plan's style is known, say its name | no style, no rule, inflation-adjusted, guardrails (small g), floor-and-ceiling |
| the style's own name, or "it" | every later mention. "Guardrails makes no cut." "Your Guardrails" where it matters whose | the rule (57 lines), the spending rule. **Changed with lane 1:** the results pages never say "the rule". Two entry keys still do (`spendStyleStartLegend`, `spendStyleStartOwnHelp`): not today's, and listed for the tower at the end |
| a cut / a raise | the rule's two moves. "A cut lowers your spending by 10%." "A raise lifts your spending by 10%." | trim, reduction, decrease, drop, haircut; boost, increase, bump, step-up |
| the raise for inflation | the yearly step that keeps pace with prices. Never a bare "raise" | cost-of-living raise, COLA, inflation adjustment |
| a skipped raise | a raise for inflation that the rule skipped. "A skipped raise is never made up later." | a freeze, a skip (noun), held back |
| the spending share / the savings share | the two shares the check compares (`spendStyleGuardrailsHelp`) | spending ratio, withdrawal rate (for this check), funded ratio |
| the yearly check; "B9 checks for a cut or a raise" | when the rule looks | test, review, trigger (as the event) |
| trigger | the gap between the two shares that brings a cut or a raise | threshold, guardrail (small g), band, line |
| the lower limit / the upper limit; "the two limits" | Floor and Ceiling's bounds on your spending | floor, ceiling (outside the style's name), cap, bound, minimum, maximum |
| B9 starts the rule again | Guardrails after one of you passes (`spendStyleStartOwnHelp`) | restart (noun), reset, re-anchor |
| a steady market: "a yardstick, not a forecast" (`spendStyleSteady`) | what the savings share is measured against | benchmark, baseline, target path, steady path |

## 7. Tax and health (lane 3 owns; lanes 1, 2 and 4 print some)

| Use | For | Not |
|---|---|---|
| strategy | a withdrawal order plus a Roth conversion choice, on Tax Strategies. Nothing else is a strategy | plan, approach, option |
| the recommended strategy (`recVizWithLabel`) | the one B9 picks | strategy read (lane 3: every `recommend*` line that says it), winner (in a sentence), the pick |
| withdrawal order | which accounts B9 draws from first | sequencing, draw-down plan, withdrawal sequence |
| Roth conversion; convert (verb) | moving pre-tax money to a Roth | conversion approach |
| health premiums; cover; marketplace cover | the word list's three | coverage (14), coverage costs, health-insurance costs |
| medical costs you pay yourself; "your medical costs" after it on the same page | doctor, dentist, prescriptions | out-of-pocket (15), OOP |
| the marketplace discount (26) | what lowers a marketplace premium. Its real name, "premium tax credit", once a page at most (entry: `healthQuoteTaxCredit`) | subsidy (10), credit, help, income-based discount, enhanced subsidies |
| current law / the bigger discount (`probabilityPick*`) | the two sets of discount rules | enhanced, expanded, the old rules |
| the income limit for the discount | where the discount stops | the cliff (2), the line |
| help with copays and deductibles | cost-sharing reductions. A different thing from the discount: keep it apart | cost-sharing, CSR |
| Medicare's income surcharge, then "the surcharge" | the added premium at higher income | IRMAA (0 today: keep it 0), penalty |
| start Social Security; "the age you start" | when benefits begin | claim (80 with keys), claiming age, file, collect, take |
| benefit | what Social Security pays | check, payment, payout |

## 8. Places and buttons (lane 4 owns the names)

- A place is named by its own label, from its key, with the capitals the menu shows. Never a second spelling.
- Say where without a noun for the kind of place: "on Probability", "under Profile → Expenses". Not "the Probability tab", "page", "screen".
- A button is named by its label in the same capitals: Apply, Refresh, Save. Lane 4 tells me any label it changes, and I pass it on.
- "Action items" is the tray where a what-if starts.

## Prefer (not a blocker in my read)

- A chart, ring or bar "shows" or "uses"; it does not "read" (120 lines, 62 of "reading"). "The rings use your plan with Guardrails."
- After a figure: "a year", "a month". Not per year, annually, /yr.
- No em dash joining two sentences (the entry pass cut them): write two sentences.

## Settled during the day (in order; the newest is last, as of 10:14 AM)

- **1. The ceilings (lane 1):** `XOFTEN_CEILING` = "better than 9 of 10", `XOFTEN_CEILING_ADVERSE` = "more than 9 of 10". No count says "in 10".
- **2. "reading with":** `copyGuard.test.ts:3555-3568` needs more than 20 catalog sentences that hold "reading with", and more
  than 5 that hold "is its ring" (and its three other forms). The fact it guards stays: no sentence sends him under a ring for the
  count WITH a style, since the row under a ring gives the count WITHOUT it. The new words are **"the count with Guardrails"**.
  Lane 1 owns most of those lines (`styled*`) and reworks the test to the new words with its styled group. A lane that lands
  first and trips either count lowers that count's floor in the same commit and tells b9-156.

- **3. Lane 3's `NEVER_RANKS_UNDER_A_RULE`** (lane 3 owns its words; its three users sit in lane 1's slots): "B9 leaves the
  spending style out when it ranks strategies. With the style, a strategy could win just by forcing more cuts." Checked by lane 3
  against `src/intake/solveDispatch.ts:128`: the ranking run takes the style off the plan.
- **4. With lane 1:**
  - "**in** a steady market", "in the steady market". Never "on a steady market" (16 places today, some in lane 2's `rd*`).
  - "either side's spending style" (was "…spending rule"). Lane 2's Cash Flows pair prints it too.
  - A median keeps the noun it measures: `probabilityRuleFactDriftLabel` is "Spending late in life, in the middle future", in the
    shape of "Savings left when the second of you passes, in the middle future". The figure is each year's median across the
    futures (`src/engine/spendingRule.ts:1824-1829`).
  - `probabilityRuleEssentialsBudget` ("your essentials") becomes "your Essential lines". It prints on Retirement Details too
    (`ruleChartView.ts:467`): lane 1 changes it after measuring Probability's frame and tells lane 2.

- **5. With lane 2:**
  - Two different years, two different marks. The year from which no one works is "Work ends" on a tick (`mapsWorkStops`, printed
    on Maps and on Tax Strategies → Calibration) and "no one working" in a line (`mapsYear`). Where one of you works longer, the
    FIRST stop is a different year (lane 1's `bandClockWorkStopsLabel`): its words say whose stop it is, never a bare "Work stops".
  - "Money in" / "Money out" for a year's two totals (were "Total inflows" / "Total outflows"). Not inflows, outflows, cash in.
  - "the years B9 tries" for the span of stop years B9 searches; "the last year B9 tries"; "B9 found no date". Where the key knows
    the last year, name it: "B9 found no date through 2036". **Corrected by lane 1: never "the next 10 years" or "within 10
    years".** The years count from the year the plan was built (`dateSearch.ts:80`), so a count of years from today is false on
    any plan opened in a later year. A key that cannot know the year says "in the years B9 tries". Lane 1 builds the helper that
    gives the year and sends its name. Not window, horizon, search range. Lane 1 owns the date's words (`noDateInWindow`,
    `dateWindowEdgeNote`, `essentialsEdge`, the `enteredStop` builder); lanes 2 and 3 print the no-date forms.

- **6. With lane 1:**
  - **"shows" is now a rule, not a preference,** for a side's count: "Your plan shows 7 of 10. New what-if shows 9 of 10."
    "Both show 9 of 10." Not "reads". Lane 4's `workbenchRailEven` prints in the same cell.
  - The short form of the essentials is one form: "the essentials alone", as `SPENDS.floor` has it. Not "the essentials only",
    "just the essentials", "essentials-only".
  - A point on the odds chart is "at or above the line" or "below the line", by the code's own comparison. Not "clears the line".

- **7. Lane 1's shared builders, final** (lanes 2 and 3 print them):
  - `stopsIn`: "you stop working in 2031"; two stops, "the first of you stops working in 2031". `stoppingIn`, only after "has" or
    "with": "you stopping work in 2031" (the one place "stopping work" is allowed, since "stopping working" is clumsy).
    `ENTERED_STOP_PLACES.conversions`: "These conversion years assume you stop working in 2031".
  - So no sentence beside them says "work stops", "work still stops" or "once work stops": "you stop working", "after you stop
    working". (The tick "Work ends" in item 5 is a chart mark, not a sentence.)
- **8. With lane 1:**
  - The five outcome words, as labels and as a lead's first words: "Well on track" (my change from "More than covered"),
    "On track", "Borderline" (was "On the line", false under the 9-of-10 line), "Off track", "Runs out soon" (was "Already
    short"). A Borderline plan's sentence gives its count and the line's; it does not say "close to the line" (the label covers
    65% to 85% of futures, and the line is 9 of 10).
  - "range" is the fan's name: "This range uses your full spending", "B9 has no range to show", "Your plan's range of savings".
    Not band, fan, cone, spread.
  - The early answer's tag: "An early answer: B9 is still checking it". Not provisional, preliminary, draft, and never "with what
    you've entered so far" for it: the cause is B9's first, smaller run of futures, not his entries.

- **9. With lane 3:**
  - The withdrawal order's group is the same taxable group, bank accounts included (lane 3 checked `intakeMap.ts:103-112`,
    `:146-163`, `:946`; `taxOverlay.ts:4408`). `leverOrderBucketTaxable`: "Taxable". `leverPolicyTaxableFirst`: "Taxable first".
    Its help, final: "B9 draws from your brokerage and bank accounts first. Then pre-tax, then Roth. Required withdrawals still
    come out of your pre-tax accounts." (The old "before touching pre-tax" was false once required withdrawals begin:
    `taxOverlay.ts:2397`, `:4715`.) The tray prints the label, so by
    the rule in section 4 the tray says once what "Taxable" holds (lane 4).
  - Income above a line is "over" it, never "past": "One dollar over the income limit for the discount."
  - The options Social Security compares are "choices" ("the choice that pays the most"). "Strategy" stays Tax Strategies' word
    alone. Lane 1's `ENTERED_STOP_PLACES.claims` follows: "In all these figures, you stop working in 2031" / "all these figures
    have you stopping work in 2031".
  - "the year your plan starts" ("Your plan starts in 2026"). Never "the year you built this plan", "built in", "your plan's
    first year": after b9-161's move to a new year, "built" is false. Still says "built": `bandClockBuiltLabel` (lane 1),
    `workbenchAged`, `mapsAged` (lane 2).
  - A saved recommendation with worse odds "has lower odds than your plan" (`savedPickReadsLower`, lane 3; `styledCellPickLower`,
    lane 1). Each owner changes its own key and the tests that type it.

- **10. With lane 1:**
  - Every count of futures says "of", whatever its base: "about 26 of 100 futures", "1 of 400 futures". Never "in 100",
    "in 400". All four lanes.
  - A Borderline plan's sentence is "Your plan is under the on-track line." and nothing more.
  - A count B9 can't give yet: "B9 can't work out the count with Guardrails yet." Lane 2's twin on Comparisons (near
    `copy.ts:11795`) says the same words.
  - A skipped raise comes "after a year with no investment gain" (entry: `spendStyleSkipLabel`; the skip also fires at a gain of
    exactly zero, `spendingRule.ts:667-678`). Not "after a losing year", "after a down year". Medical that sits on top of both
    figures is "plus medical costs", not "not counting medical".

- **11. With lane 3:**
  - "The middle future" is the name for a median even where it is taken year by year across the futures and is not one future
    followed from start to end (`src/engine/simulate.ts:2281`; lane 1's spending label is the same kind). Lane 3's 11
    "middle-of-the-road path" lines say "the middle future": none of them is the steady market.
  - A level of Medicare's income surcharge is a "step": "the next step of the surcharge". Not tier, bracket, level, threshold.

- **12. With lane 2:**
  - Year-table short labels: "Money ran out" as a column head, "Ran out" in a cell. A column's two directions are "deposits" and
    "drawn" ("Roth, deposits", "Roth, drawn").
  - `workbenchLineMedicareExtras` is "Premiums beyond Part B", the long form.
  - One footnote, one key (lane 2 adds and owns it), wherever a table or chart shows "Taxable" with no line saying what it holds:
    "“Taxable” is your brokerage and bank accounts." The key is `investBucketTaxableHolds`; any lane may read it after lane 2's Cash Flows landing.
  - `stressEnteredStop` is lane 3's (it prints on Stress Test); lane 2 took its edit out.

- **13. With lane 1, from its fresh reader:**
  - `verdictHoldClause` prints for two states, so the state goes into the slot. Borderline: "Your plan is under the on-track
    line." An On track plan whose worst 1-of-10 future ends at $0 (`confidence.ts:241-248`): "Your plan is on track, but close to
    the line."
  - A count always carries its noun, and a comparison its order: "about 18 of 100 futures"; "in fewer futures, by up to about 59
    of 100". Never "59 of 100 fewer futures".
  - After a future's money runs out, the figure is what a year **spends**. Not what it "has to live on", "lives on", "has left".

- **14. Lane 1's no-date pass (in its copy; on main with its landing):**
  - The helper that gives the last year: `lastYearTried(startCalendarYear, topYears = DATE_OFFSET_WINDOW_TOP)`, exported from
    `@engine/dateSearch`. A stop sentence whose run found no date does not need it: its own stop year is that year.
  - The words: "B9 found no date through 2036, with what you've entered so far." "2036 is the last year B9 tries, so no later
    year can confirm it." "…So this table has you stopping work in 2036, the last year B9 tries." With no year to hand: "B9 found
    no date in the years it tries."
  - `enteredStopOfRun` (lane 1's, printed on lane 2's pages): "Your plan: without your Guardrails, B9 found no date through
    2036. So you stop working in 2036, the last year B9 tries."
  - The aged date: "Your plan put your date around 2033. That is about now." / "…That year has passed."
  - The fan's marks match Maps' tick: the year from which no one works is "Work ends" on every chart; the first of two stop years
    is "First stop". Not "You stop", "Work stops".

- **15. With lane 2, from its fresh reader:**
  - Over a what-if, a no-date line says whose search it was: "B9 found no date **for your plan** through 2036". A what-if's table
    takes the plan's date outcome, so a bare "B9 found no date" there claims a search B9 never made. Any lane's no-date line on a
    page that can show a what-if follows.
  - `enteredStopOfRun` is lane 2's slot (it sits in lane 2's range and prints on its pages). Its words are lane 2's "for your
    plan" form with lane 1's ending, "the last year B9 tries". Lane 1 takes its own edit of that slot out.

## For the tower at the end (not today's: entry keys and one out-of-pass fault)

- Entry keys that now break a shared name: `spendStyleStartLegend` and `spendStyleStartOwnHelp` say "the rule";
  `oneTimeReadBack` (near `copy.ts:7374`) says "your taxable account".
- More entry keys, from lane 4's read: `coldStartQuestion` says "Can we retire"; `inheritedPaceYearOutside` writes "Action
  Items" (the tray is "Action items"); `assumptionWorkingCostUnanswered` says "Not given yet" (the name is "Not answered yet");
  Settings gives one figure three names ("Expenses while you work", "What a year costs while you're working", "your figure for
  a working year").
- A sentence that needs code, not words: `assumptionWorkingYearCheckEarlyCharge` still prints when the 59½ hold is on, where no
  such draw happens. Moot there, not false; the cure is a flag through `methodologyLines`.
- Long-term care's entry words (b9-160's): `careCostLabel` says "in today's dollars" while B9 fills the box with 2025 prices,
  and `careSurveyHelp` gives the year but only says to change the amount "to fit where you live". The code calls it a known
  lean to the rosy side (`referenceData.ts`, `LONG_TERM_CARE_TYPICAL`). Worth one sentence that says which way it leans.
- The ship lane's door: CONFIRMED by b9-155 against its own code, and fixed in its damaged-plan piece (it tells the tower in
  that "ready"). `newerVersionFailed`: "B9 could not get a newer version. Try again." `coldStartUnread`: "Your entries may
  still be in this browser, but B9 could not read them. Reload the page." Nothing left to do here.
- Three more entry keys, from lane 1's care piece: `spendStyleTriggerTimes` ("draws about N% this year"),
  `spendStyleRaiseTriggerHelp` and `spendStyleStartThisYear` ("The share you draw this year: about N%") print one figure as
  if every future had it. On a plan with a long-term care cost that is the steady market's figure only (a care cost can start
  in year 0 in some futures: `b9-165-words1/care-first-check.md`). The results pages say "in the steady market" since piece 2.
- Pennsylvania only: `workbenchPayCheckNoteFederalState` / `mapsPayCheckNoteFederalState` say "federal and state tax on your pay"
  and the next line says the state's tax on pay isn't in it. Lane 2's second line now calls itself the exception; the clean fix is
  a third key.

- Health Care's three "step" sentences for an income: DONE in `ready/small-words-2b`.

- **16. From my read of lane 1's "ready":**
  - "around" is allowed before a year ("Your date is about 10 years out, around 2036"). "About" stays the word before an amount
    or a count.
  - One seat is excused from two rules because its full words measure about 706 px in 556: the tab row's one-line price ("Less
    spending: typically 85% of plan in 2048. About 17 of 100 fall to your Essential lines."). "Typically" and the count without
    "futures" stay there and nowhere else.
  - A lead has one form with or without a style: "On track: your money lasts in 9 of 10 futures."
  - A count's noun is "futures", never "odds": "Stopping then: your money lasts in about 9 of 10 futures."

- **17. With lane 4: the range spells its share out.** "Eight in ten" and "Eight in ten futures" stay in words on the range's
  labels, legend, tips and spoken points (`snapshotFan*`). The range's share is not the odds, and "8 of 10" under a ring that
  says "9 of 10" would read as the odds falling (`docs/council-log.md:95`; `confidenceView.test.ts:202` pins that no "of 10" count
  shows on Confidence). "N of 10" is for the odds and for counts of futures that run out or last. No lane changes this.

- **18. Lane 4's names for saving and opening a plan** (to go into `docs/app-words.md` at the end, through a lane's landing):
  "in this browser" for where the plan is saved (not "this device", "vault"); "passphrase"; "recovery word" (not "recovery
  passphrase"); "backup file"; "Reload the page" for the browser's reload ("Refresh" is the tray's button); "View only". The
  save button is "Save your plan". The gate's row for the taxable group is "Brokerage and bank accounts", where a row has the
  room.

- **19. For lane 1's next session (b9-156 handed off at its 60% line; rulings on its two open questions):**
  - The four essentials-date lines keep "odds" ("…your plan gave stopping around 2025 about 9 of 10 odds. That year has
    passed."). e2e requires each to hold one line at 1440, and the "futures" form is 12 to 16 characters longer. Those four lines
    only; every other count says "futures".
  - The tab row's one-line price keeps main's short noun: "…About 17 of 100 fall to your essentials." "Your Essential lines"
    made it wider than its 556 px seat, dropped the tabs a row and made Confidence 36 px taller. That seat is already excused
    from "typically" and from the count's noun (item 16); this is its third and last excuse. No question needed: measure that it
    holds one line again.
  - "in 100" is right for a share of YEARS ("about 90 in 100 of those years"): the "of" rule is for counts of futures.

- **20. "Shortage" stands, apart from "shortfall" (for `ready/cashflows-d-1` and its landing task):**
  - **Shortage** = what a year needed and could not pay, from the year your money runs out on. Nothing pays it.
  - **Shortfall / comes up short** = a WORKING year whose pay does not cover its costs. Your savings pay it. Still the only use
    of those two words.
  - Keep them apart in every sentence: a shortage is never "short", "a short year", "falls short" or "a shortfall", and a
    working year never has "a shortage". A sentence that could be read either way names the year's kind ("a working year",
    "a year after your money runs out").
  - The column that holds it is lane 2's, and its head on main is "Money ran out" (item 12), not "Short year". Under that head
    the cells are "Ran out" (the year it ran out; not "Runs out"), "Shortage" and "Not worked out". Keep lane 2's head.
  - Two of the branch's notes use a label lane 2 has renamed: "Income not kept" is now "Not counted as saved" (item 12, and
    `cashFlowsColNotKept`). `cashFlowsNotKeptBlankNote` and `afterRunOutNote` say "Not counted as saved".
  - The rest of its words pass: "your money runs out", "B9 counts no Medicaid", "B9 leaves out…", "Social Security starts at
    the ages you entered".

- **21. "A purchase" (for `ready/lane-e-1`, a purchase in any calendar year; it lands after lane 1, with its second piece):**
  - The one name is "a purchase" / "purchases", and its card is "Purchases". Not "one-off purchase", "one-time purchase",
    "big purchase". ("One-time money" is the other thing: money that comes IN once.)
  - A purchase IS one of the bills. With it, lane 1's list (`ruleBills`) reads "tax, health costs, loan payments, long-term care
    and purchases", and `RULE_NEVER_CHANGES` names it too.
  - The branch reworded about 20 existing sentences on main's OLD words (`probabilityRuleAfterRunOutHead` and its twin,
    `settingsSpendRuleCovered`, `settingsSpendRuleAfterRunOut`, `settingsSpendRuleCheck`, `settingsSpendRuleStartRetired`,
    `RULE_NEVER_CHANGES`, `ruleBills`, the Goals intros and others). At its landing it keeps the WORDS LANES' sentence on every
    key main has by then and adds only the purchase. No sentence goes over 20 words for it: where a list grows, the list gets
    a sentence of its own ("Tax, health premiums, medical costs, loan payments, long-term care and purchases come out first.").
  - A pointer is "under Profile → Goals", not "on Goals". Its old-words edits still say "out-of-pocket medical" and "money is
    gone": those go with the words lanes' sentences.

- **22. A year's bills, from my read of `ready/cashflows-after-2`:**
  - Tax and premiums are what a year **owed**; spending is what a year **needed**; either is set against what it **paid**. "Any tax
    or premium shown here is what the year owed, not what it paid." Not "what is owed", "as billed", "asked for".
  - One cost's part of a Shortage is said as what would change without it: "Without this year's long-term care cost, the Shortage would be about
    $133,400 smaller", or "…there would be no Shortage". Never "comes from" or "part of": two costs in one year can each be large enough to
    cause the whole Shortage. In a label: "Added by long-term care". Never a second amount beside the Shortage. (Changed 2026-12-23, `ready/ltc-boxes-2`.)
  - Years in a sentence go through `eachYearWords`: "in each year from 2041 to 2043". Never "in 2041 to 2043".

- **23. The surcharge's "line" and "step" (replaces item 11's last bullet), from my read of `ready/tax-tidy-1`:**
  - The **surcharge line** is the income where the surcharge starts or goes up: "the first Medicare surcharge line". It is the
    name on Calibration, in the tray's Roth choices and on Tax Strategies. A **step** is the jump in the bill, on Health Care
    only: "The surcharge goes up in steps". Never "a step here is lower" for an income.
- **24. Stress Test, from my read of `ready/whatif-stress-1`:** the page "tests" a plan or a what-if; "stress" is the noun for what
  goes worse. Its picker is "Plan tested" (Cash Flows' is "Plan shown"). Both names are spoken only (`hideLabel`): neither shows on screen. The bar beside the stresses is "Your plan" or "This what-if".

- **25. Lane E's list, from my read of `ready/words2-land2-1`:** `slots.rdRuleOnTop` names what comes on top of spending on the rule charts.
  A purchase joins it with `ruleBills` and `RULE_NEVER_CHANGES` (item 21), if the engine charges it as a bill.
- **26. Cash (`ready/lane-cash-1`):** "grows at its own rate, not as bonds" (was "its own return": Asset Allocation bans the word "return"); the other answer is "with cash grown as bonds, it **would be** 2032",
  never "was": B9 works it out on today's plan. "B9 counts that cash too high" says which way it leans.

- **27. A loan "paid off early in 2036"** is the one name, in the tray, on Profile and in the loan drawer. "Ends early in" is withdrawn: it was
  only for a label column that `ready/small-words-1` widens.

- **28. Restoring a plan (`wt-ship2`):** "your recovery word opens your backup file". Whether B9 keeps the plan saved in the browser turns on the FILE:
  "If your backup file also opens the saved plan". Never "they" there: two plans can share one recovery word, and B9 tries only the file's key
  (b9-167's review; `backup.ts`, `judgeStoredModel`). After the fact, "Your backup file and your recovery word also opened the plan" is true.
  Where B9 keeps one of two plans, it says it can't tell which is newer.
- **29. Income a year with no one working does not spend (`ready/lane-g-2`):** it pays that year's health premiums and taxes first, and B9 doesn't
  count the rest as saved, unless the card "Income you don’t spend" says he saves it: a sentence on every plan says "If B9 doesn’t count that income as saved". The year is "a year with no one working", never "a year no one works". A sentence that says a conversion's tax leans
  against converting also says this income leans the other way. SETTLED: `wt-lane-g-lead` charges that tax to savings, so no such sentence is needed.
- **30. A chart with no year to show (`ready/runout-page-1`):** "This chart shows the years with no one working, until the money runs out. Here there
  are none." Never "fully paid year": income can pay every year after a run-out. "The years shown stop there" only where a year shows.
- **31. How sure B9 is of a ranking (`ready/grade-1`):** the line says so first: "B9 is fairly sure which strategy ranks first", "B9 isn’t sure this
  strategy ranks first", "A close call with the runner-up". A bare "the dollar gap" on Tax Strategies reads as the gap to his plan: say "to the runner-up".
  Never who won on the odds.
- **32. When retirement expenses stop for care (`ready/ltc-boxes-1b`):** "once everyone still living is in a care home", in every sentence. Never "when care
  begins": one of you can be in care while the other is well at home. A care home is assisted living or a nursing home. On Probability: "B9 leaves out
  the futures where care has stopped your spending." The home sale (`ready/ltc-boxes-2`) follows the same words: "your home sells once everyone still living is in a
  care home". In the drawer the section's title says it once, for both boxes. To take a tick off is to **clear** the box, named by its label. A plan can hold
  two home sales on Income, so never "B9 counts one home sale".
- **33. The full list of what comes on top of spending** (`ready/lane-e-3`): tax, premiums, medical costs, loan payments, long-term care and purchases. A
  sentence that sets income against "the bills" names them all in ONE sentence. Never "Purchases count too."
- **34. When Social Security pays less (`ready/lane-ss-1`):** "Your plan counts 20% less than the Social Security benefits you entered." The word is **less**, on every page and in the
  drawer. Never "cut", "lower" or "reduced" for it, and never "full benefits": that is Social Security's own name for what it pays at full retirement age. No sentence gives a
  size, a year or a reason for a real one.
- **35. History (`ready/lane-i-b18-1`):** "what your accounts held", never "net worth". Its Delete takes "past balances" out of the totals. A Change is not a return.

- **36. Health premiums on Stress Test (`ready/lane-stress-1`):** a stressed cost "costs 20% more than B9 counts, every year". Never "rises by 20% in every year": that reads as growth
  each year. Never "than B9 assumes" for a figure he may have typed. All the Medicare bills together are "Part B, any premiums beyond it and Medicare’s income surcharge". The first time
  a page names the benchmark plan, it says what that plan does: "The benchmark plan, which sets the discount". Premiums inside a spending figure name the card, “Expenses while you work” or
  “Retirement expenses”, never "your spending" alone.
- **37. Income a retired year leaves, on a plan that saves it (on main, `85f592e31`):** money is now left over in two kinds of year, so a sentence about a working year says "money left
  over from pay", and one about a year with no one working says "income you don’t spend". "Taxable" has a capital T everywhere, column names too. A page that shows no account group
  says "your brokerage and bank accounts". Savings pay all of what a conversion adds in its own year: "Your savings paid", never "helped pay".
- **38. The five markets (`ready/lane-stress-2`):** the steady, rough, strong, flat and crash market; "in", never "on". A claim about history gives its years first: "From 1926 to 1995, those were
  the best 30 years to live on savings held half in stocks". Never "B9’s history". No sentence says the strong market earns more: "It is strong because of the order its years come in".
- **39. A purchase in a what-if (`ready/lane-goal-b21-1`):** "this what-if’s purchases", never "your purchases", in a half that is not his plan. A purchase he borrows for: "the part you don’t borrow".
- **40. Guardrails' starting share without a purchase:** "The 5.1% leaves out any purchase that does not come every year."
- **41. Birth months (`ready/lane-birth-2-b18-1`):** a blank month is "Not entered", never "Not answered yet": nothing is owed. A sentence on what a blank month costs starts with the condition, "While your
  birth month is blank", since one of two can be in. Social Security "starts to pay in January 2034": the month the first payment comes. B9 "counts" a benefit; only Social Security "pays" it.
- **42. Past losses (`ready/lane-tax-b5-1`):** "past losses" on every results page; the box is "Loss carried into 2026". Only federal tax falls, so a sentence on a page that shows a state tax says "for federal tax"
  first. What is left is "at the end of the year", never "for later years": half goes after one of you passes.
- **43. A year with a purchase in it (small batch 5):** "This year’s costs include about $38,000 for purchases", never "this year’s spending": a purchase comes on top of your spending. The column label "Spending" keeps its own notes.
  Where B9 can't know whether his numbers moved, it says so last: "B9 can’t tell whether your numbers have changed too."
- **44. The search over every starting age (`wt-lane-ages`):** "Ages B9 found", never "best" or "recommended". "Your money lasts in the most futures with this one" always carries "but others can do about as well". Dollars there are
  "lifetime Social Security in the steady market".
- **45. Roth conversions in several stretches (`wt-lane-roth`):** a "stretch" is one run of years that converts one way; not "window", "phase" or "segment". Two of them are "both stretches". In a new sentence a line "applies" in a year, or doesn't; the tray's
  short values keep "in each year that has it".
- **46. Health cover before 65 (`ready/lane-health2-b18-1`):** the group is "Cover before Medicare". Its four kinds: marketplace cover, a former employer’s plan, "COBRA, then marketplace cover", another plan at full
  price. The last three together are "cover outside the marketplace". "The one who has stopped" and "the one still working", never "you" for one of two. A sentence says "discount" only where some year of that plan can
  get one (`marketplaceDiscountApplies`, `discountWhileWorking`): B9 has the test, so use it, and never cover the case with "any discount" alone.
- **47. The year someone turns 65 (`ready/lane-birth-2-b18-2`):** "B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare." A part year's cost is "in 2030" or "your 2030 bills", never "a year". Two people can turn 65 in one year, so
  a sentence after their lines never says "those years". On Medicare both of them match "for the months you both have Medicare", not "when".
- **48. What Guardrails' starting share leaves out (`ready/lane-share-sale-b22-1`):** "one-time costs" is the short name for the bills a home sale brings, a loan paid off early and purchases that don’t come every year. With the cause known, name it. B9 leaves them out;
  never tell him to "count" or work out a share. On a plan already retired the year is "your plan’s first year", never "this year", since it can be opened later.
- **49. Net worth over time (`wt-lane-networth-3`):** "net worth" is what you own less what you owe, on Cash Flows → Net worth and Balance Sheet only. History and the invested total never use it. A new sentence sends him to "Profile → Net Worth", the whole way, since two
  places now have the name. One market’s run-out is "In this future, the money ran out in 2041". A sale is named in “ ”: "the home in “Selling the house”".
- **50. Itemizing and giving (`wt-lane-tax-b5-3c`):** a sentence on which deduction a year uses starts "For federal tax in 2031", since those pages show a state tax too. "Giving from an IRA" is the one name (not QCD, not a charitable distribution). Where B9 leaves out a deduction the law
  allows, it says the tax "can look too high".
- **51. Life insurance (`wt-lane-life-2`):** the money is a "payout", and it comes "at the end of the first year one of you is on your own". Beside a gift or a home sale the column is "One-time money".
- **52. The two ages in a health sentence (`ready/lane-mkt-age-b18-1`):** a marketplace price goes by "the age on January 1, 2026", with the year said; Medicare starts "in the year" someone turns 65. Never "your age that year", "at today’s age" or "their age"
  alone. A price or a quote for one of two people names that person: "That is for Sam". Never "the one of you under 65", since both can be.
- **53. The reasons a saved answer moved (`ready/lane-spousal-b22-1`):** each is a phrase after "B9 changed how it works out". The plain "your…" phrases come first, and "the cost of your marketplace cover" after them, or the next one reads as a cost too. The order is
  `PRICING_FAMILY_ORDER`. "Yet" is only for something B9 will learn to do. Where his own entry stops B9, the sentence says which entry to change, and to what.
- **54. Premiums that leave pay before tax (`ready/lane-pretax-b22-1`):** "health premiums taken from pay before tax"; "your pre-tax health premiums" once they are named. "Section 125" only as what a pay stub can show. A note on an income that counts the whole pay says
  "your whole pay", never one part of it. B9 never tells him what a box of his already holds: it says what that box must hold.
- **55. What the heirs get (`ready/lane-estate-b27-1`):** "Estate" is the menu's word alone; a sentence says "what your heirs get". The figure says which it is where it stands: "before any tax they pay" on Estate → Flowchart, "after taxes" on Tax Strategies.
  "The one left" is whoever lives on. The form an account names its heirs on is its "beneficiary form". The heirs "don’t change your answer", never "your odds".
- **56. Many reasons at once (from b9-sitdown-28’s `words-priced.md`):** where more reasons moved a saved answer than one sentence holds, B9 says "some of its methods" and lists the short names: federal tax, state tax, deposit limits, Social Security, cash growth,
  marketplace cover, the one left’s spending, Medicare.
- **57. What his months cost (`ready/lane-pastspend-b27-1`):** the page is "Past Spending". A row is a "line", never a "category", and a month he has closed is "finished". The other side is "Retirement expenses", never "budget", and where a line is out it is "the part of
  Retirement expenses B9 compares". What he spent leaves out what B9 adds, so never "everything you spent" or "what a month really costs". Two totals stand side by side: say which one.
- **58. The page he prints (`wt-lane-paper-2`):** "Your plan on paper", never "Summary" (a tab on four pages). A door opens it ("Open your plan on paper"); only the button that prints says "Print or save as PDF". No sentence on it tells him to go somewhere or to enter something, and a count says what it counts.
- **59. Set withdrawals (`wt-lane-setdraw-b27-2`):** "a set withdrawal", from "Alex’s pre-tax accounts", "your Roth accounts" or "your brokerage and bank accounts". Beside any withdrawal order, say that B9 draws it first. Its years are never a stretch. Money it moved to Taxable is never "required".
- **60. His own rates (`wt-lane-rates`):** "your own rates" for the three together, "your own figure for inflation" for one. Say before or after inflation beside each. "Prices rise in your plan", never "B9 expects prices to rise". Health and long-term care costs grow "faster than prices"; how much faster is B9’s.
- **61. Future dollars (`wt-lane-future`):** "in future dollars", the dollars of the year shown. Never "these figures rise with prices": a loan’s payment doesn’t. "Future dollars count prices rising about 2.4% a year." A page that keeps today’s dollars says so while the
  switch is on. A sentence beside a chart in future dollars says which dollars its own figures are in. What he typed stays as he typed it.
- **62. Income for Medicare (`wt-lane-medicare-income`):** it "leaves out your pre-tax deposits", and premiums taken before tax. No sentence says it counts the whole pay any more. HSA money still counts as income. A "step" of the surcharge stays Health Care’s word (item 23).
- **63. The plan for the one left (`wt-lane-op-join-4`):** "Sam has passed", "the one who passed", "after a passing". A card is "entered for two people", never "typed". "For one, B9 uses about $57,500 a year." Money that was theirs "counts as yours now". "The survivor benefit" and "your own benefit".
  A sentence for one person says "your age", never "each person". No sympathy.

## Cloud branches: my lists, handed to the owning lane when the tower says "landed <branch>"

A running cloud lane cannot be messaged, so each branch lands with its words as they are (none is false).

- **Tax Estimate (on main since `13d252793`), lane 3 now:** `taxEstimateFloorTrack` becomes "After you stop working, this page
  uses the essentials alone, not your full spending." `taxEstimateHsaNote`: "can read a little high" becomes "can show a little
  high".
- **`wt-whatif-fix` (about 26 `tray*` keys after `trayLineDelete`, slots after `trayLineEvery`), lane 4 at its landing:** the five
  `trayRefused*` lines end "so B9 can't run it", not "so it isn't run". "Apply writes…" becomes "Apply puts in your plan…"
  (`trayStopsNote`, `trayStopsApplyNote`, `trayStopsApplyTogether`). `trayAccountPutIn`: "$N a year in deposits".
  `trayRefusedAccountOwner`: "one of you who has stopped working". `trayStopsNote`: "stops working".
- **`wt-taxyear-join` (`form1040*`, `calibrationPieces*`), lane 3 at its landing:** `form1040PaymentsNote`: "B9 leaves out the
  form's later lines." `form1040CreditsWhy`: "off your health premiums". It edits one slot in `calibration*` (the surcharge
  lines): whoever lands second keeps lane 3's word "step".
- **`ready/mix-1`, its own cloud fix task (or lanes 2 and 4 if none is ordered):** `trayMixNotePath`: "You can try a mix here, but
  you can't apply it. Set each account's own mix under Profile → Net Worth. Set the change over time under Profile → Goals."
  `mixPathSalesHelp`: "health premiums", not "health costs". `assetOneMixLinePath`: "B9 grows all your savings at one mix".
  `mixPathChartDescription`: "shows each year", not "prints". It lands after the words lanes' next pieces and keeps their words.

## Shared builders: ask the owner before you depend on a new wording

Lane 1: `SPENDS`, `spendingOn`, the stop-year phrases, `XOFTEN_CEILING*`, `ESSENTIALS_*`, `styled*`. Lane 2: `STEADY_ONE`,
`STEADY_MARKET_ONE`, the rule-chart helpers. Lane 3: `STRESS_*`, `HEALTH_STEADY_ALONE`, `baselineName`. Lane 4: `oneTime*`, the
typed-below helpers. An owner that rewords one of these tells me the new words in one line, and I tell the other three.

## What I read before a lane lands

Send me "ready" for one screen group at a time, small enough that `copy.ts` merges stay easy. With it:
1. Pictures of every page in the group at 1440x731 (scale 2) and 390x844, made-up figures, and their paths.
2. The list: `key | now | new, or CUT | the fact it held and where it lives now`, with totals (sentences and words before and after).
3. One line: which old words you grepped in `src` and `e2e`, and what your one fresh reader confirmed.

I check a sample against the five rules, every name against this file, and each picture for a clipped or wrapped line and a claim
the screen's own numbers contradict. I send what is wrong once. Then I tell the tower you are ready.
