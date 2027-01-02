---
title: "RightCapital against The Back Nine: the feature map"
doc-type: plan
status: ruled 2026-11-22 (the flow and the order); gaps 1 to 11 built, and gap 12 but for the alternative minimum tax (left out on his word, 2026-12-25); what comes first is finish-plan.md, since 2026-12-18
created: 2026-11-22
---

# RightCapital against The Back Nine: the feature map

**The mandate (Briggsy, 2026-11-22):** "I want to replicate RightCapital. Period. For me. Just me. All of their features,
their flow. I'm not selling it. I'm not sharing it. I just want to get confidence on my financial plan."

This map lists what RightCapital does, what B9 does today, and the gap between them. The yardstick for every row: does
RightCapital do it, and does his plan need it. He orders the gaps; each one is then built in his order. Same jobs, our own
code, screens and words: nothing is copied from RightCapital's screens, names or text. ⚑ *Superseded for the screens on
2026-11-24 (Briggsy's turnaround ruling): the UI is now a RightCapital clone, its screens, layout, navigation, flow and
chart types copied on purpose; their logo, name, artwork and text are still never lifted, and the code and words stay
ours. The build is Act 6, [6-rightcapital-ui-plan.md](6-rightcapital-ui-plan.md); this map's gaps still land in its
order, each as its RightCapital screen.*

**Sources.** RightCapital: its help center and product pages, read through search on 2026-11-22 (help.rightcapital.com's
data-entry, retirement analysis, cash flow, tax strategies, Social Security, health care and stress test articles). Those
are second-hand summaries of public docs. If his RightCapital access comes back, a ten-minute click-through confirms the flow.
B9: read in the code the same day, never from the requirements ledger. **This repo is public:** the household's own
facts stay out of this file.

This map widens [5-workbench.md](5-workbench.md) and [5-workbench-plan.md](5-workbench-plan.md). Those two scoped a
workbench room beside B9. The mandate makes RightCapital's whole feature set and flow the target. Their units remain the
build pieces for the rows they cover (named below). What is built is marked in the tables and in the order below.

## How each one flows

**RightCapital.**
1. **Profile, in six steps:** family, income, savings, net worth (accounts, property, debts, insurance), expenses, goals.
2. **A workspace of tabs** over that profile: retirement analysis, cash flows, stress test, Social Security, health care,
   tax strategies, tax estimate, investments, insurance, estate.
3. **The what-if mechanic.** The current plan is the profile as entered. A proposed plan copies it and changes "action
   items" (retirement age, claim age, spending, savings, Roth conversions, withdrawal order, allocation). The two sit side
   by side, and the odds recompute when an item changes.
4. **Blueprint:** one visual page of the whole household, editable in place.

**B9 on 2026-11-22, before any of this was built.** A one-question-at-a-time setup, then one calm answer (the work-optional
date for a working household, the odds for a retired one), then one recommendation (withdrawal order plus Roth conversions).
There was no workspace and no year-by-year view. How B9 flows now is [product.md](../product.md) §3, *The flow as built*.

## The flow (ruled 2026-11-22)

RightCapital's flow is a workspace. B9's is a calm answer with a recommendation under it. `docs/product.md` ruled the
second ("one answer, then one recommendation — not a dashboard") and the mandate asks for the first.

**Briggsy picked the workspace home (2026-11-22), as recommended:** keep B9's setup as the profile entry. It asks the same things RightCapital's six steps ask, one
question at a time. After setup, the home becomes a RightCapital-style workspace: a facts page, the analysis (current vs
proposed with action items), the year-by-year table, then tax, Social Security, health and stress tabs. B9's calm answer
and its recommendation become the analysis tab's headline. Nothing B9 computes today is lost.

## The map

**Have** = B9 does it. **Ahead** = B9 does more than RightCapital. **Gap** = to build. **Out** = his 2026-11-09 ruling.
Sizes are rough: S is about a session, M a few, L a week of sessions.

### 1. Setting up the household (RightCapital's profile)

| RightCapital | B9 today | Status |
|---|---|---|
| Family: names, birthdays, a planning age at death, home state | Two people, birth years, sex, and birth months where he enters them (2026-12-24, [record](features/birth-month-build-spec.md)). Each lifespan is drawn per future from mortality tables, so the survivor years are priced, not assumed. Once one of the two has passed, a mark on Family plans for the one who is left (2026-12-24, [record](features/one-person-pages.md)). Someone who was always single can't start a plan | Ahead |
| State income tax for every state | Priced for NC, PA and FL. Any other state runs with zero state tax (register *Unpriced states — a confident winner computed with zero state income tax*) | Gap only for an unpriced state: M per state |
| Salary with start and end dates and a yearly raise | One flat pay figure per person until the stop date, and since 2026-12-18 a smaller job after the first stop, at its own pay ([its plan](features/separate-stops-build-spec.md)). Since 2026-12-29 pay from a later year on, several changes a person, until the main job ends ([its record](features/pay-steps-build-spec.md)) | Have: dated whole figures, never a yearly raise percent |
| Social Security: estimate, statement value or earnings history; claim age | Statement figure and claim age per person. Spousal, survivor and earnings-test amounts are computed (`socialSecurityBenefit.ts`, `earningsTest.ts`) | Have |
| Pension, annuity, rental, other income | Start and end age, raise rule, taxable share, survivor share (R40) | Have |
| Self-employment income | None | Out unless the household has it |
| Savings: yearly deposits per account, employer match | Per-account deposits, match, HSA, the legal limits by age, all stopping at the work-stop date (R30, R31). Since 2026-12-24 an account's deposits can change or stop from a later year on ([the record](features/deposit-steps-build-spec.md)); not RightCapital's yearly escalation, "% of pay" or "Max" | Have |
| Accounts: bank, brokerage, IRA/401k, Roth, HSA, inherited IRA | Taxable, pre-tax, Roth and HSA per person, one stock/bond/cash mix per account. A bank account is a brokerage account that holds only cash (2026-12-20, `src/intake/accountKinds.ts`), and cash earns its own return ([record](features/cash-return.md)). An inherited traditional IRA from a non-spouse with a death in 2020 or later has its own kind and forced-withdrawal schedule; every other inherited case is refused in words (register *Version 1 of the inherited IRA refuses fourteen cases in words…*) | Have. Inherited IRA built 2026-11-27 (gap 3); each refused case is its own build |
| Holdings: ticker or CUSIP, quantity, cost basis per position | Each account's list of funds, stocks and cash with their dollars (2026-12-19, [decisions/portfolio-holdings.md](../decisions/portfolio-holdings.md)). A brokerage account's lines each carry their own cost basis. No quantity or CUSIP | Have, less those two (U20's rest) |
| Home and other property: value, growth, property tax | A home's worth, for net worth alone (2026-12-24): one box on Profile → Net Worth for a home with no sale in the plan, and what a dated sale's next home is worth. Cash Flows' Net worth tab and Balance Sheet read both; no run does. It grows with prices, no faster. Property tax or upkeep can be a budget line, or one of the two yearly costs typed on a home sale (2026-12-28) | Have, for a planned sale (see one-time money): gap 5's home-sale half asks a sale's own figures (U7 to U12 of [its plan](features/one-time-money-in-build-spec.md), built 2026-11-28); cars, land and a business stay out |
| Debts: mortgage balance, rate, term | A loan on Profile → Net Worth → Loans (gap 4's loan half, built 2026-12-09, schema version 14): its balance with the month it was read, rate, monthly payment and an optional early payoff year, paid month by month until the balance runs out (`src/intake/loanSchedule.ts`), charged in working and retired years alike. A loan can start later, the tray raises a payment, pays a loan off early or adds one, and Cash Flows → Accounts shows each loan's balance by year (2026-12-23, [record](features/loan-starts-later-build-spec.md)). Its fixed payment shrinks in today's dollars; Balance Sheet and Blueprint list it in parentheses, never netted out of the accounts' total (net worth, which counts the homes too, has its own rows on Balance Sheet) | Have. Left for later: a loan that replaces another (a refinance), and borrowed money that lands in savings (the register's *Loans stop at today's record…*) |
| Insurance policies (life, disability, LTC) | A life insurance policy on each person, paid at the first death (built 2026-12-24, Goals) | How much cover to buy, disability and LTC policies stay out (no insurance-needs work) |
| Living expenses, one figure or by category, extra expenses with start and end | One figure, or an itemized budget: categories, essentials vs discretionary, start and end years (`BudgetLineItem`) | Have |
| A goal that repeats (a new car every five years) | A budget line repeats every N years (gap 4's U3, 2026-11-27). A purchase on Goals takes any calendar year, once or repeating, on top of either way of entering spending (2026-12-23). One paid with a loan is two entries: the part not borrowed, and the loan | Have |
| A different inflation rate per expense | A budget line goes up with prices, stays the same dollar amount, or goes up by its own percent (gap 4's U4, 2026-11-27) | Have |
| Retirement age per person | Yes, as an age or a month and year (Profile → Income, [features/typed-stop-ages.md](features/typed-stop-ages.md)). Left blank, B9 searches the stop date itself (the work-optional date, R26–R28) | Ahead |
| Retirement health costs: pre-Medicare, Original Medicare, Medigap, Advantage, IRMAA | Marketplace premium with the subsidy and its cliff, Part B with IRMAA on the two-year lookback, the extras premium (Part D, Medigap or Advantage), out-of-pocket costs, HSA (R24). Since 2026-12-24 each person's own cover before 65: the marketplace, a former employer's plan, COBRA, or another plan at full price ([record](features/health-cover-before-65.md)) | Have |
| Long-term care cost for a stretch at the end of life | Built 2026-12-23 (the build menu's Build 1): Goals' Long-term care card, a kind, a yearly cost and 1 to 10 years for each person, charged in the last years of each life in every future. Its with/without bars are built (the odds, on Health Care), and so are its two boxes, one that stops retirement expenses and one that sells the home ([the record](features/care-extras-build-spec.md)) | Built, less care policies, which stay out |
| Charitable giving, QCDs from an IRA | Profile → Income → Tax deductions: giving a year, and whether it comes straight from an IRA (2026-12-24) | Built ([the record](features/tax-losses-and-deductions-build-spec.md)) |
| One-time money in: an inheritance, a home sale | An inheritance or gift since gap 5's gift half (2026-11-28): one amount and its calendar year on Profile → Income, added to the taxable account at the end of that year at full basis and taxed nothing, shown in Cash Flows' Other inflows column and on Maps. A home sale since gap 5's home-sale half (2026-11-28): what it sells for, what was paid, what is kept and whether it was the main home; the kept money credited the same way, the gain above the main-home amount taxed as a long-term gain in its year, federal and state | Have: an inheritance or gift (gap 5's gift half, U1 to U6 of [its plan](features/one-time-money-in-build-spec.md)) and a home sale (U7 to U12). RightCapital's sale is a Goals relocation card that also prices the next home; B9 asks what is kept, what the next home is worth and, since 2026-12-28, what each home costs a year ([record](features/downsizing.md)); the sale pays off its loan. The Action Items switch (RightCapital's "Existing asset sales") since 2026-11-29: leave an item out, or move it, in the tray's "One-time money" section ([its plan](features/one-time-what-if-build-spec.md), U3 and U4). Left for later: a home in another state and a survivor's reset half (the register) |
| Spending styles: steady, the "smile", go-go/slow-go stages, guardrails, floor and ceiling | Stages can be built from budget windows. Guardrails and Floor and Ceiling since gap 9: the household picks a style in the Living expenses drawer, every setting its own, or tries one in the Action Items tray, and the rule moves living spending in each future, as its own pass on the plan's own futures. A rule never scales loans, the entered medical, premiums or tax: it moves living spending only, though the tax and premiums the year's draw causes still follow the draw, and on a plan with no budget a premium or a tax folded into the one spending figure cannot be told apart from it, so a raise raises it too (R6). A cut never asks for less than the essentials: the lines marked essential, or the amount the household says has to hold, each lower once one of you is on your own, the way the rest of the spending steps down. Since the headline build (2026-12-17, [its plan](features/headline-spending-style-build-spec.md)) the ring and the headline read the household's style, with what it costs and the answer without it beside them, and while someone works the headline is the style's own date; the solver's ranking stays on the plan as entered. The rule's four facts sit under the rings on Retirement → Analysis → Probability, and its chart is on Retirement Details | Have (gap 9). Where B9 differs from RightCapital on purpose: both rules read the year's savings against where a steady market would have left the plan as entered, where RightCapital reads them against the first year's rate and savings, so where income pays more than the loans, medical, premiums and tax take, B9's Guardrails cuts more often and deeper, and where those take more than income pays, and above the plan, it runs the other way: B9 cuts less often, raises again, or leaves a cut untaken, where RightCapital's would not (the plan's R1 and R5p); Floor and Ceiling's limits are shares of each year's own planned spending (85% and 120% at the defaults), where RightCapital's are level from the first year (R5e); and the solver's ranking is never read with the rule (R10; the headline count and the date are, since the headline build, as RightCapital's one probability of success reads the plan with the strategy on). Left for later: the plan's *Deferred to Follow-Up Work* |

### 2. The answer (RightCapital's retirement analysis)

| RightCapital | B9 today | Status |
|---|---|---|
| Probability of success over 1,000 trials | "X of 10 futures" over 2,000 futures while entering and 16,000 for the final answer; the survivor case read separately; essentials and the full plan read separately (R2, R27) | Ahead |
| A chart of the range of balances over time | The range of savings on Snapshot and Confidence (`src/viz/charts/FanChart.tsx`) | Have |
| Current vs proposed side by side; action items for any input | Your plan beside a what-if on Retirement → Analysis. The Action Items tray changes stop years, income, accounts and deposits, spending and its style, loans, purchases, starting ages, withdrawal order, set withdrawals, Roth conversions, the mix, one-time money and one stock's fall; the plan list keeps what-ifs by name ([record](features/what-if-levers-build-spec.md)) | Have |
| Savings over the working years | Retirement → Analysis → Savings, year by year. The working-year money picture (`workingYearLedger.ts`) is in the “Expenses while you work” drawer | Have |
| Income sources, withdrawal rate and spending, year by year | Retirement → Analysis → Retirement Details, and Cash Flows | Have |
| A recommended strategy | The solver searches withdrawal order and Roth conversions, grades its own confidence and shows the runner-up (R9–R23) | Ahead |
| How much the plan could spend | The spend solve (`spendSolve.ts`) | Have |

### 3. Year by year (RightCapital's cash flows)

| RightCapital | B9 today | Status |
|---|---|---|
| A table per year: income, expenses, taxes, savings, net flow; balances and withdrawals by account; RMDs; net worth | Retirement → Cash Flows: Summary, Net worth, Invested assets and Accounts, in any of five markets, with drills and a download | Have |
| A picture of one year's money in and out (waterfall) | Cash Flows → Maps, one year's flow with a year scrubber | Have |

### 4. Taxes

| RightCapital | B9 today | Status |
|---|---|---|
| Withdrawal order: six fixed orders | Five policies: pro-rata, taxable first, pre-tax first, bracket-fill and any custom order; the solver picks | Have |
| Roth conversions: a fixed amount, or "fill up to" a tax bracket, a capital-gains bracket or an IRMAA tier, with start and end years | A fixed amount, or since gap 6 (2026-12-07) "fill up to" a line each year: the top of the 10, 12, 22, 24 or 32% bracket, the first to fourth Medicare surcharge line, or the marketplace discount's income limit, sized inside the engine's year loop (`searchLineFill`, `src/engine/taxOverlay.ts`); a start year and a number of years; since 2026-12-24 several such stretches in one plan. The solver searches amounts and ranks the household's own line plan beside them | Have (gap 6, U19). Left: a capital-gains bracket line and the accounts to convert from (register Tier 3 *A Roth conversion comes from every pre-tax account by a set split…*); the solver proposing a line plan (register Tier 3 *The solver never proposes a line plan…*) |
| Income (MAGI) against the IRMAA and other lines, year by year | Tax → Tax Strategies → Calibration (gap 6, 2026-12-07): each year's income against the bracket tops, the Medicare surcharge lines and the marketplace limit, with and without the plan's conversions, on both routes, and a chosen year's room or overage under each line in words (`src/ui/screens/tax/calibrationView.ts`) | Have (gap 6, U22). Left: the drawn bracket-headroom picture (register Tier 3 *Calibration draws no bracket-headroom picture…*); Calibration's "Key tax components" and "Capital gains bracket" charts ride gap 10 |
| RMDs | SECURE 2.0 ages, per person, the younger-spouse table | Have |
| ACA premium credit | With the 400% cliff | Ahead (not found in RightCapital's docs) |
| Per-year tax: effective rate (federal, state, payroll), top bracket, capital-gains bracket | Tax → Tax Estimate → Estimate, and Calibration's two charts ("What makes up your income", "Long-term gains rates") | Built 2026-12-23 ([tax by year](features/tax-by-year-build-spec.md)) |
| A projected 1040 with schedules for any year | Tax → Tax Estimate → Details: the 1040's lines for any year | Built 2026-12-23, without the schedules (gap 10) |
| Read an uploaded past return | None | Out (every figure is typed; the app makes no network calls) |
| NIIT, AMT, itemized deductions | NIIT is charged inside every year's federal tax (since 2026-11-29); each year takes the larger of the standard and itemized deductions (since 2026-12-24); no AMT | NIIT: built ([the surtax plan](features/niit-surtax-build-spec.md), `095e5d70`). Itemized deductions: built ([the record](features/tax-losses-and-deductions-build-spec.md)). AMT: not charged. Measured the same day (`scripts/measure-amt.ts`): no dev seed and no itemizing couple owes it; one year with a very large gain can |

### 5. Social Security

| RightCapital | B9 today | Status |
|---|---|---|
| Compare claim ages (62, full retirement age, 70, the best one), lifetime totals, a break-even chart | The comparison (RC9) and, since 2026-12-23, a search over every pair of starting ages on a press ([features/best-claim-ages.md](features/best-claim-ages.md)) | Built |

### 6. Stress tests

| RightCapital | B9 today | Status |
|---|---|---|
| A market drop now or at retirement, lower returns, higher inflation, higher taxes, a Social Security cut, a longer life; one at a time and combined, odds re-run | Every one, on Retirement → Stress Test, beside out-of-pocket medical, the marketplace discount and, since 2026-12-24, health premiums (RC11, then the engine-stresses plan, built 2026-12-09) | Built (item 8). A percent off both Social Security benefits is also a setting of the plan itself since 2026-12-23 ([record](features/social-security-cut.md)). The constraints that follow, kept as the record, are each honoured in that plan's KTDs. For gap 8's `/brief` (2026-11-23): a fixed shock in year k applied to every path, such as a drop at retirement, uses no draw, since [architecture.md](../architecture.md) §3 allows a fixed tilt on the one shared draw; the workbench plan's KTD30 ("a fall in a later year would need a draw of its own") holds only for a fall in a random year. Higher inflation must also move the deflator of every line priced through the index (gap 4's rated lines, `src/intake/priceFrame.ts`, and its loans), or a fixed payment reads unchanged under the test (gap 4's plan, Deferred to Follow-Up Work). As built, a line at the same dollar amount and every loan take the stress's price shift, and a line at its own rate keeps its unstressed factors (the engine-stresses plan's KTD6.3; `ratedLineFactors` and `loanPaymentsRealFor` in `src/intake/intakeMap.ts`). The same holds for gap 5's home sale: its price paid and the §121 exclusion are fixed dollars divided by the sale year's deflator (`homeSaleTaxableGain`, `src/engine/homeSale.ts`), so a stress that leaves that deflator unmoved leaves out too much of the gain in today's dollars and taxes too little: rosy (gap 5's plan, Scope Boundaries) |

### 7. Investments

| RightCapital | B9 today | Status |
|---|---|---|
| Current vs target mix, the mix over time | One mix per account, blended into one household mix; held for life, or moving to a new mix by a year he enters (Investment → Allocation Path, 2026-12-23) | Have. RightCapital's own steps by years to retirement, several of them, are not built |
| Risk questionnaire | None | Out |
| Different mixes in different accounts | Barred by the one-shared-market-draw rule ([architecture.md](../architecture.md) §3) | Out unless that rule is reopened |

### 8. Out of scope (his rulings, 2026-11-09)

The advisor back office (client portal, document vault, tasks, workflows, reports, branding, integrations, the AI
assistant); account linking and price feeds (R36); transaction tracking (the Budget tab came back 2026-12-24 as typed months, Dashboard → Past Spending: no bank links, no import, no single purchases); college savings and student loans;
business planning; stock plans; insurance-needs analysis; trusts, estate tax and a form per account; the debt-payoff tool. B9's
"leave more" goal already reads what heirs keep after tax. The estate flowchart came back in on 2026-12-23, by his pick from the menu
of RightCapital features, for that page alone: Estate → Flowchart ([its record](features/estate-flowchart.md)). So did one
report, the page he prints: Your plan on paper (2026-12-24).

## The order (ruled 2026-11-22: this one, as recommended)

1. **The year-by-year table** (U2–U7). It is "the amount you need to pull from each source", and every later row shows on it.
2. **The workspace, with what-ifs on every input, kept by name** (U14–U16), and the flow question answered. Since the plan's 2026-11-23 amendment: U9 (a slim schema version 6), then U14–U16, then U25 (the workspace home). *Built 2026-11-23 to 2026-11-24: U9, U14 and U15 (`5953cca9`, `00d8192a`, `7f8fccba`); U16 as Act 6's RC5 (the plan list and kept what-ifs); U25 superseded by the shell (RC2 and RC4: the home is Dashboard → Snapshot), per [the Act 6 plan](6-rightcapital-ui-plan.md).*
3. **The inherited-IRA account kind** (U11–U13). *Built 2026-11-27 (U10 to U13 and U17): the kind, its ledger and producer, its screens, the Net Worth drawer and the tray's pace lever; its whole-file review done (`7927693f`). The cases version 1 refuses are each a build (register *Version 1 of the inherited IRA refuses fourteen cases in words…*).*
4. **Repeating expenses, a per-line inflation rate, a fixed payment that ends** (U18 plus the register's mortgage entry). *Built 2026-11-27 as its own plan, [spending-line-repeat-and-rate-build-spec.md](features/spending-line-repeat-and-rate-build-spec.md): the line half (the repeat and the rate) whole; the loan half (a loan on Net Worth, on Briggsy's yes of 2026-12-09) built 2026-12-09, U14, U5, U6, U12, U7, U10 and U13 (`86c96e0b` to `aff31b50`), with its docs (U11); its whole-file review (`62edd3de`, `578190ed`) and `/distill` (`783d11ef`) are done.*
5. **One-time money in** (inheritance, home sale). *Built 2026-11-28 as its own plan, [one-time-money-in-build-spec.md](features/one-time-money-in-build-spec.md): an inheritance or gift, U1 to U6 (`4b59f034` to `1aa38f28`; reviewed in three rounds and distilled); a home sale, U7 to U12 (`878bb291` to `d4faa717`, on Briggsy's answer to the plan's Open Question), its whole-file review run 2026-11-29 (`23a97c8b`) and the gap's `/distill` after it. The Action Items switch to try an item with and without (his yes, 2026-11-28) is built as its own plan, [one-time-what-if-build-spec.md](features/one-time-what-if-build-spec.md) (U1 to U7, 2026-11-29: its Caddie pre-walk `d89363fd`, its whole-file review `bd3586c0`).*
6. **Fill-to-a-line conversions and the yearly income-against-the-lines view** (U19, U22). Built 2026-12-03 to 2026-12-07 as its own plan, [fill-to-a-line-build-spec.md](features/fill-to-a-line-build-spec.md): the line plan in the engine, the solver, the saved plan (schema 13), the tray, Settings, the Winner card and Health Care's tile (U1 to U7, U12, and U5's published-line Medicare aim), and Tax Strategies → Calibration (U8). Its review rounds and `/distill` were done 2026-12-07; one Tier 0 entry stays open (the register's *A fill to the marketplace limit is sized to the dollar…*). Several stretches of conversions in one plan were built 2026-12-24 ([record](features/roth-stretches-build-spec.md)). Left for later: the register's Tier 3 entries on the solver proposing a line plan, a capital-gains line, the accounts to convert from, and the headroom picture.
7. **Social Security claim comparison**, on the what-if runner. *Built 2026-11-25 as Act 6's RC9 (`7072fecd`): Retirement →
   Social Security's Comparison and Summary tabs over the runner's claim-age bundles. The search over every
   starting age was built apart, 2026-12-23 ([features/best-claim-ages.md](features/best-claim-ages.md)).*
8. **Stress tests.** *Built. Half on 2026-11-25 as Act 6's RC11 (`912caf66`): the stresses that are edits to the plan's
   inputs (Social Security pays less, out-of-pocket medical costs run higher, the ACA subsidy rules switch), Baseline and
   Combined. The rest 2026-12-08 to 2026-12-09 as its own plan, [engine-stresses-build-spec.md](features/engine-stresses-build-spec.md)
   (U1 to U9: a market drop now or at retirement, lower returns, higher inflation, higher taxes and a longer life, each a
   presence-keyed construct or market edit on the stress copy, run on the plan's own futures; the stopgap line is gone).
   Its whole-file review (`2a4fcc10`) and `/distill` (`f5fa89f0`) are done. Stressing a what-if was built 2026-12-23
   ([record](features/what-if-levers-build-spec.md)), and a health premiums stress 2026-12-24
   ([record](features/stress-premiums-and-markets-build-spec.md)). Left for later: the age a longer life reaches (the register's
   *Stress Test's longer life never says the age it reaches…*).*
9. **Spending that reacts to the markets** (guardrails, floor and ceiling). *Built 2026-12-10 to 2026-12-13 as its own
   plan, [reacting-spending-build-spec.md](features/reacting-spending-build-spec.md): U12 and U1 to U9 (`7c56c00c` to
   `588443c1`). A plan can hold a spending style (schema version 15), chosen in the Living expenses drawer or tried in
   the Action Items tray's Retirement spending row; the rule runs as its own pass on the plan's own futures, and the solver's ranking stays on the plan as entered
   (the headline and the date read the style since the headline build, below). Its reading is the ring and the headline, with the count without it in the row under each ring, four
   facts below the rings (how far spending drifts by a late age, how deep the cuts go, how many futures run out (with the futures the rule loses and saves), and what happens
   once one of you is on your own), and each rule's chart on Retirement Details; every
   other page that shows a run and does not read the style says its figures use spending as entered, without the rule, and Settings → Methodology
   says how B9 reads each rule. U10 (the Caddie pre-walk) and U11 (the whole-file review in three rounds, and `/distill`) are
   built (2026-12-13 to 2026-12-15). **The headline on the style** (Briggsy's rulings of 2026-12-16; [its plan](features/headline-spending-style-build-spec.md),
   U1 to U10 and U13 built 2026-12-17, `5dc33380e` to `13b339923`): the ring, the headline and the still-working date read the
   household's style, with its price and the answer without it, and while someone works the rule charts, Snapshot's dials,
   Health Care and Goals follow the style's own stop year; its cold read (U11) and its review (U12, one round) are done (2026-12-18), so gap 9 is finished.
   Left for later: the plan's *Deferred to Follow-Up Work* and the headline plan's *Scope Boundaries* (among them the rule
   under each Stress Test bar, the year views on the rule's own track, and an Income Lab style if/then card).*
10. **Built 2026-12-23** ([tax by year](features/tax-by-year-build-spec.md), which lists what stays open: the 1040's schedules, the *Tax details* table, Snapshot's effective rate, a drill into Cash Flows' tax column). **Per-year tax detail**, then a 1040-style year, and Tax Strategies → Calibration's "Key tax components" and "Capital gains bracket" charts (gap 6 left them here). *The 3.8% surtax (built under item 12) rides inside federal tax and has its own figure on Tax Estimate. The yearly yield
    (charged since 2026-12-02) is one more part to split out: its tax sits inside the year's federal and state figures today, and only
    Cash Flows' Income drill shows each year's dollars (the yield plan's Scope Boundaries).*
11. **Positions and bank accounts** (U20, U10). *Built: an account's list of funds, stocks and cash 2026-12-19
    ([portfolio-holdings.md](../decisions/portfolio-holdings.md)), a bank account 2026-12-20. A quantity or a CUSIP per position stays out.*
12. **Pay that changes** (raises, part-time years), **long-term care cost**, then QCD, NIIT, AMT and itemized deductions, each
    only where it moves his numbers. *Built: a smaller job after the first stop 2026-12-18 ([its plan](features/separate-stops-build-spec.md));
    long-term care 2026-12-23, its boxes 2026-12-24 ([record](features/care-extras-build-spec.md)); giving straight from an IRA and itemized
    deductions 2026-12-24 ([record](features/tax-losses-and-deductions-build-spec.md)). Pay that changes built 2026-12-29
    ([record](features/pay-steps-build-spec.md)). Not built: AMT (measured 2026-12-24 with `scripts/measure-amt.ts`; his yes or no is owed). NIIT built 2026-11-29, ahead of this order, as its own plan,
    [niit-surtax-build-spec.md](features/niit-surtax-build-spec.md): U1 to U6 (`400288e2` to `2278adc7`; the surtax
    charged at U3, `095e5d70`), because leaving it out was a Tier 0 rosy error in features already shipped (the working-year
    check and the home sale). It was measured first (U1), as this item asks. Its whole-file review ran 2026-11-29
    (seven lenses, one fault-planted test gap and one wording error fixed); its lessons were distilled with gap 5's on
    2026-11-29 (b9-12).*

## After the ruling

- Done 2026-11-22: the flow ruling sits in `docs/product.md` (the flag under its opening, the calm test, §5, the scope
  boundaries), the design skill's tone law and the project `CLAUDE.md`. A grep for the old premise's words ("not a
  dashboard", "one answer, then one recommendation", "second room") found the rest in dated records (built act plans,
  closed register entries, the cold-read log), which stay as written.
- `docs/roadmap.md` gains the mandate's act, and its You-Are-Here table gains rows as units land.
- Each gap is built in his order, opened with `/brief <that gap>`. Where a workbench unit covers it, that unit's plan is the
  starting point. Re-check the unit against this map first (insight 041: a plan step written before a decision is a guess).
- The yearly yield build (workbench U23) has no gap of its own in the order above. It must land before gap 6, because U22
  depends on it and the workbench plan's KTD32 holds U19's ACA and IRMAA lines until it lands (the pilot's call, b9-3,
  2026-11-23). *Built 2026-11-29 to 2026-12-03 as its own plan, [yearly-yield-build-spec.md](features/yearly-yield-build-spec.md):
  a brokerage account's yearly interest and dividends are counted and taxed every year, from its own 1099s or a dated
  estimate, and its cost basis loses value with prices (commit A `ff89aba1`, commit B `e1ac4109`). Gap 6 is unblocked:
  U19 can offer all three lines from its first commit, and U22 can start. Cash Flows' Income drill shows each year's
  yield as income with no money moved.* *Gap 6 itself built 2026-12-03 to 2026-12-07 (item 6 of the order).*
