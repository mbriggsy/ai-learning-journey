# Income a retired year does not spend: the plan (lane G, 2026-12-23)

The fault, measured (`datetwostops`, a new income from age 65, real-flat, fully taxable, 16,000 futures, stop year held):

| New income a year | Before | Income pays its own bills first |
|---|---|---|
| none | 86.6 of 100 | 86.6 |
| $12,000 | 91.9 | 95.6 |
| $60,000 | 88.5 | 99.3 |
| $144,000 | 67.2 | 99.4 |
| $144,000, survivor keeps all | 62.4 | 100.0 |

**Cause.** `cashTermsForYear` stops the year's need at 0 and drops the rest, and the tax overlay then draws that income's tax and
the year's premiums from savings. In 2036 of the $144,000 case, $176,198 comes in, $36,000 is spent, $140,198 is dropped, and savings
still pay $39,752 ($25,281 tax, $7,080 Medicare, $7,391 premiums beyond Part B; $5,458 of that tax is on the draw itself).

## Part 1: the repair (`ready/lane-g-1`). No new question.

**The rule.** In a year nobody works, income above the year's spending pays that year's health premiums, then its income tax. Savings
pay only the rest. What is still left is not kept, as today.

**A Roth conversion pays its own way (2026-12-24).** The income pays the bills the year would have with no conversion. Savings pay the tax
and premium the conversion adds that year, where an open account can. Its Medicare surcharge, two years on, is one of that later
year's own bills, so the income pays it. Without this the ranking saw that tax as free and leaned toward converting.

1. `simulate.ts` `cashTermsForYear` returns `incomeAbove` and `incomeAboveFloor` (each track's own spending): `max(0, −(spending −
   incomes))`, and 0 whenever a living person still works, clamped or not. `net` and `netFloor` keep their expressions.
2. `simulate` keeps each track's array only when a year on that path has any, and hands it to that track's own overlay call as
   `TaxYearInputs.incomeAboveSpending`. Never inside the shared `taxInputs`: the two tracks differ. `runAgainWithTail` takes the track's
   own array beside its nets.
3. `taxOverlay.ts`: `incomeAbove` is read once, after `net`. Tax off reads 0. It is refused if it is not finite, is under 0, or sits in a
   year with a net above 0 or a working-year floor.
   - The HSA's funding need is `max(0, premiums − incomeAbove)`: the HSA is savings.
   - `fundingNet` falls by it, so it may go under 0. `solveGrossWithdrawal` accepts a net under 0: gross is `max(0, net + tax)` inside the
     fixed point, and `incomeLeft` is `max(0, −(net + tax))`. `solveAcaFundedGross` accepts a base under 0 and compares needs, not
     grosses, at its last root check. The required withdrawal, conversion and rails read the settled gross as they do now.
   - Tax paid is `gross − incomeLeft − fundingNet − premium`.
4. The ledger row gains `incomeLeft`, present only in a year with income above spending. `ledgerYearRow`'s `incomeNotKept` reads it.
5. **Never taken off twice.** The run-out year's shortfall now already counts that income. `ledgerYearAfterRunOut` and `runOutYearPaid`
   stop subtracting it. If a balance leaving the run takes the last dollar while income is left, the run-out entry carries `incomeLeft`
   and both read that. Years after the run-out are priced as before.
6. **Guardrails (R5n, R5s, R5t): all three stay, as a choice.** The rule's pass takes its income above spending from the
   spending it RECORDS (`ruleIncomeAboveSpending`, from `tally.delta`; from the rule's own terms, so it needs no array). The
   give-back says a covered year's cut was spent, so that money can't also pay a bill. This is one money figure that now reads the
   record, which the give-back was built never to do. Measured on `budgetguardrails` with income added (2,000 futures): letting the
   cut pay the bills instead saves 0 to 23 futures and loses none. The kept way is the cautious one.
   - **The check.** A year income pays in full draws nothing, so it has no check ("the spending you entered takes nothing from
     savings then"), and a first year like that leaves a worked-out starting share of 0, so no raise comes until a first death.
     Those rules are older than this repair; it only makes such years common. Not changed here.
   - **Floor and Ceiling takes no give-back.** Its cut in a covered year now frees income that pays the bills.
7. Words changed: `rdNotKeptNote`, `rdNotKeptShares`, `workbenchRowNotKeptRetired`, `rdRuleHeldWhy`'s last sentence,
   `settingsSpendRuleCovered` and `settingsSpendRuleCoveredM`. `cashFlowsTotalsNote` and the column "Not counted as saved" were already
   true. `stepDownLine` compares income before and after a death, and reads none of this. No sentence says which way it moves the odds.
8. Pricing-ledger row 29 and solver 34 (28 and 33 went to the required-withdrawal fix).

**Who moves (the sweep, every dev seed and future):** `surpluswidest`, `surpluswidestrelief`, `datefixed`, `failingwidest` (essentials
only), and the plants on them, `yearsurpluswidest` and `yearfailingwidest`. No other seed has such a year.

**What must not move:** a run with no such year (byte for byte), working years, years between two stops, the tax-off spine.

**Tests.** `incomeAboveSpending.test.ts`: one retired year by hand from the IRS tables (an income-tax year with a hand bill, income above
all bills, between the premiums and all bills, and exactly 0 above); a marketplace year; an HSA year; the run-out year not counted twice, table
and rule; Guardrails and Floor and Ceiling; the five incomes in order; cash in equals cash out on every row. Falls that the law itself makes (a Medicare
step, the marketplace limit) are named with their line.

## Part 2: the question (`ready/lane-g-2`)

**"In years no one works, what happens to income you don't spend?"** Two choices: *We spend it* and *We save it*. Optional, on the Income
page. Blank is spent, and gives Part 1's answer to the byte.

1. Saved shape: main's plus one. `retiredIncomeLeft?: 'saved' | 'spent'`, a household fact. The version floor rises in its own commit.
2. `intakeMap` sets `overlay.retiredIncomeSaved: true` only for `'saved'`. Blank and `'spent'` build the same params.
3. The overlay adds `incomeLeft` to `yearEndTaxableCash`, the one year-end credit, at full basis: once, at the year's end, after the
   bills. A year the money runs out saves nothing. It holds after a death. The essentials reading saves its own, larger left over.
   The entered pass records it in `credits`, so Guardrails' steady path holds it. The row says `incomeSaved`; `incomeNotKept` is then 0.
4. With tax off (`decumulation.ts`, a plan with no accounts, premium or income) no app run can carry it, and `validateParams` refuses it.
5. Guardrails with "saved": the give-back still records a covered year's cut as spent, so nothing is spent and saved at once.
6. Screens: Cash Flows counts saved income inside "Total spent and saved". The what-if tray's new-income row takes the plan's answer and says it in one
   plain sentence. A changed answer puts a saved recommendation out of date.
7. **The cut, if Part 2 doubles its size:** only the tray's sentence ships.

**Tests.** The five incomes with "saved"; blank equals spent to the byte; the credit against a hand ledger; a run-out year; a year after a death; the
codec's old and new versions; the question's save, clear and reopen; money in less money out on every row.
