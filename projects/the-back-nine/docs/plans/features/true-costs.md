# True costs: what investing costs, and two deposits taxed too kindly

Three open Tier 0 entries of `docs/backlog.md`, each of which reads too good: *Fund fees and adviser fees are never taken out of the
growth*, *The working-year base subtracts every traditional-IRA contribution…*, *The 2026 Roth-only catch-up rides the entered account
kind…*. One saved-shape step, 50, holds two optional answers. A plan that holds neither gets today's answer to the byte.

## Unit 1: the yearly cost comes off growth

**Saved:** `investingCostPct?: number` on the plan, a percent a year. Top level beside `ownRates`, never inside it: that record's limits, its
Clear and its "your own figures, not B9's" sentence are about growth and inflation.

**Math** (`src/intake/ownRates.ts`)
1. `RatesDraft` becomes a Pick of `ownRates` and `investingCostPct`. Callers with a narrower Pick are widened where they read growth.
2. `marketBeforeCosts(d)` is today's `marketFor` body. `marketFor(d)` = that, with each of the stock and bond means turned into
   `(1 + mean) x (1 - pct/100) - 1`, rounded to ten decimals. Blank or 0 returns `marketBeforeCosts(d)` itself, the same object.
3. Swings, inflation, correlation and cash stay. Every run reads the market at one line (`intakeMap.ts`, `market: marketFor(d)`), so spine,
   date search, what-ifs, strategies and stresses follow. No engine edit.
4. `holdsOwnRates` keeps meaning "a rate of his own". A new `costOf(d)` returns the percent, or 0.

**Readers that need a change**
- `tableRun.ts` `ownMarket`: present with a rate of his own or a cost above 0. The table's meta also carries `investingCostPct` above 0.
- `ownGrowthNote` (`analysisRuns.ts`): the growth sentence only where the market differs from B9's own market at the same cost; a cost gets
  its own sentence.
- Flat market: scored at 0% after inflation whatever the average, so the cost cancels. Its caption says "after inflation and your costs"
  on such a plan. The engine stays.
- `ownRatesLineOf` (every page's one line): adds "B9 takes your fund and adviser costs off your growth every year." No percent in it.
- Stress Test's "down from X": X is the run's own average, so after costs. Its words say so where a cost is held.
- `settingsView.ts`: the stock and bond lines show the average after inflation, then after costs. One new line on every plan: the cost
  entered, or that none is taken off. The door reads "Change your own rates" with a cost alone.
- `cashBefore.ts`: right as it is, after costs.

**Where he meets it**
- `OwnRatesDrawer.tsx`: a section under the three rates and their Clear, one percent box, 0 to 3, two decimals. Above 3 it is refused in
  words that name the limit. Under it: where to find each figure, one worked example, and that cash pays no cost here.
- Profile → Net Worth, where the accounts are listed: one quiet line with a link that opens the drawer, only while the cost is blank, there is
  an account, and the page can be edited. Never in the setup stepper (the drawer is never in setup). A typed 0 is an answer: it is kept, and the
  line goes.
- The growth boxes' own words say "before inflation and costs".

**Known and left, said in the record and the report:** cash pays no cost, so an adviser's percentage on cash is missed (too good; the drawer
says so). In the market drop stress stocks are set to a return of 0 for that year, so they pay no cost in it (slightly too good).

## Unit 2: a traditional IRA deposit he does not deduct

**Saved:** `depositDeducted?: boolean` on an account, legal only on `traditional-ira`. One answer covers its dated changes. Blank = today's math.

**Math**
1. `PersonContributionStreams.pretaxNotDeducted?: readonly number[]`: the part of `pretax[t]` that stays in taxed pay. Absent when it is all $0.
2. `contributionChannelsFor` (`intakeMap.ts`) adds the same product it adds to `pretax`, for an account answered "No".
3. `deductedDepositsOf(streams, t)` beside `taxablePayOf` (`pretaxPremium.ts`), read by both callers: `simulate.ts` `cashTermsForYear` and
   `solveAnchor.ts` `committedIncomeForYear`. Federal tax, the surtax, North Carolina, the marketplace income and Medicare's income follow.
   Pennsylvania never read the subtraction, so it moves $0. Payroll tax, the earnings test and the deposit itself do not move.
4. `truncateStreams` (`dateSearch.ts`) rebuilds streams by name: it cuts the new one too.
5. `validateParams`: finite, at least 0, never above that year's `pretax`.
6. `depositChangeEvents` (`intakeMap.ts`) reads the deducted part, or moving a "No" deposit would name a tax rise that did not happen.

**Asked** in the account drawer's Deposits section, for a working owner's traditional IRA with a deposit now or in a dated change: "Do you deduct
this deposit on your tax return?" Yes / No, nothing chosen until he does. Blank says what B9 assumes. "No" says B9 taxes the pay behind it,
and that B9 taxes the money again when it comes out (gloomy; *After-tax money put into a traditional IRA is taxed a second time…*, left alone).
The Savings card carries the same in one note.

**Words that stop being true:** `assumptionWorkingYearCheckIraDeduction` shows only while such a deposit is unanswered. Seven sentences that say IRA
deposits come off pay say "IRA deposits you deduct".

**Left:** no phase-out by income. A spouse with no pay still gets no deduction for a deposit (gloomy; the entry's other half stays open).

## Unit 3: the catch-up that must be Roth (words only)

1. `EmployerPlanLimits.rothCatchUpPayOver`: 150,000 in the 2026 row (Notice 2025-67), 155,000 in 2027's (Notice 2026-66), read in both notices
   2026-12-28. It is last year's Social Security wages with that employer; the rule bites on pay OVER the line.
2. `rothCatchUpOwed(draft, owner, year)` (`sanity.ts`): null unless the owner works, is 50 or over by the year's end, has pay less pre-tax
   health premiums over the line, and has pre-tax 401(k) and 403(b) deposits (all accounts summed, no match) over the base limit. Else the
   part over the limit. The pay line for a later year is brought to the plan's dollars by the year before it, the year the pay is from.
3. One line in the drawer, on the deposit as typed, and as a note on the Savings card. It names the part, the rule, and how to enter it, in the
   order the limits allow: lower this deposit first, then add a Roth 401(k) with a balance of 0 under Profile → Net Worth. It says B9 reads
   the pay he entered as last year's. A dated change gets the same line for its own year.
4. A test proves a Roth 401(k) with a $0 balance and only a deposit can be entered there and leaves nothing still needed.
5. Settings' sentence on it (`assumptionWorkingYearCheckRothCatchUp`) stays: nothing moves a deposit, so a household that ignores the line still
   reads too good. The entry is narrowed, not closed.

## The shape

- 49 → 50 in `model.ts`, `scenarioCodec.ts` (check, refusal of either field under an older label, the step, the kept what-if's account refuses
  `depositDeducted`), `memoryModel.ts`'s draft Pick, the registries, `docs/architecture.md`. The floor rises to 50 in its own commit.
- By-name rebuilders that would drop the IRA answer: `accountForm.ts` (never inside its `deposits` object, whose key count decides another field),
  `accountFields.ts` (seed, Undo's `depositsAsStored`, `NO_DEPOSITS`), `planForOne.ts` `withoutDeposits`, `resultSave.ts` `balancesToken`.
- Codec bounds for the cost are wider than the card's: 0 to 10.
- No ledger row and no solver version: no saved plan holds either answer. `pricingWitness.test.ts` passes with no re-pin.

## Tests, by hand figures

- Cost: stocks 5% at 0.30% is 1.05 x 0.997 - 1 = 4.685%; bonds 1.01 x 0.997 - 1 = 0.697%. Own rate 7% beside 2.5% inflation at 1%.
  A steady-market fixture worked on paper through a run. Blank and 0 give the very object. A saved strategy goes stale.
- IRA: one plan three ways. Blank equals Yes to the byte. "No" raises taxed pay by the deposit, leaves the ledger, the deposit, payroll tax alone;
  year 0's tax rises by the bracket times the deposit; NC by its rate; PA by $0; Medicare's income two years on through `buildCandidateParams`.
- Roth: at the line, one dollar over, 49 and 50, premiums taking pay under, two accounts summed, a 2027 plan at 155,000.

## Order

Unit 1's math and shape, its screens, unit 2, unit 3, docs, one fresh reader, pictures at 1440x731 and 390x844, the whole suite in shards.

## Measured before the build (the after-cost averages put into the run)

| Seed | none | 0.10% | 0.30% | 1.00% |
|---|---|---|---|---|
| `retired`, odds | 86.35% | 85.6% | 83.85% | 76.85% |
| `borderline`, odds | 68.15% | 67.0% | 64.95% | 56.2% |

`date` (quick search) goes from 2036 at the edge of the window to no date at 0.30%.

## What the three blind readers fixed (each checked against the code; these lines win over the ones above)

1. Both optional keys go into step 50 up front, so units 1 and 2 are one ready. If unit 1 ever ships alone, the IRA answer needs its own number.
2. The IRA answer leaves with the kind, with the deposits, or with an owner who stops. `withoutDeposits` and `balancesToken` KEEP a key they don't
   name, so it is added to what they strip.
3. The save rule is in `ownRatesFields.ts`: a cost typed beside three blank rates must be saved.
4. If he deducts part of the deposit, the help says to choose No (the cautious side). The seven "pre-tax IRA deposits" sentences stay: a deposit he
   does not deduct is not pre-tax, so they are true in all three states. Settings' sentence speaks of the unanswered deposits, not of every one.
5. The Roth line is conditional: an employee, and pay from this same job last year (never self-employment). It speaks of the plan's first year alone; a
   dated change gets no line of its own. With a Roth 401(k) already in the plan it says to raise that deposit; else to add one, with a balance
   of 0 and a mix.
6. The Savings card's notes are one short sentence each, with no place named, because the card is also drawn in setup, on Blueprint and on paper.
7. Net Worth's line is its own field of the view, blank in setup; `own-rates` dims no row. Settings' after-cost figures show two decimals, and its line on a
   plan with no cost says which way the answer leans.
8. The working seed is `daterising`, which has a confirmed date.
