# Past losses, itemizing and giving from an IRA: build spec (lane tax-b5, 2026-12-24)

Two builds, each landing alone. A plan that leaves the new boxes blank gets today's answer to the byte. The law below was read in opened
primary documents unless marked; the quotes and links are in each constant's citation.

# Build A: a loss carried over from past years

## What he gets
One card on Profile → Income, "Tax deductions", with one box: the loss carried into the plan's first year. The label names that year, because the last
return he filed can be a year older. B9 uses it year by year.

## The law
- §1211(b): a net loss lowers other income by at most $3,000 a year, joint or single. Fixed dollars, no index.
- §1212(b) and the Capital Loss Carryover Worksheet (Schedule D instructions). With D = min($3,000, net loss) and T = the year's signed taxable
  income before D, the amount used up is T held between 0 and D. The rest carries forward with no time limit.
- It is used up whether or not it helped (Publication 550), so a gain taxed at 0% uses it too.
- Qualified dividends are not gains (§1(h)(11)). Capital-gain distributions and the taxed part of a home sale are.
- It lowers adjusted gross income, so it lowers taxed Social Security, the marketplace income, Medicare's income and the senior deduction's income.
- The 3.8% tax: up to $3,000 also lowers other investment income (Reg. §1.1411-4(d)(3)(ii) Example 1; Form 8960 line 5a).
- When one of them passes: the return for that year is joint and uses the whole loss. After it, the share that belonged to the one who passed is
  gone (Publication 550, "Decedent's capital loss"). The one left keeps only the losses that were theirs.
- States: Pennsylvania's own guide and North Carolina's D-401 could not be opened from this machine. Rule from the brief: unread means no help there.
  Neither state's tax moves. Florida has no income tax.

## Decisions
- A1. One combined box, treated as long-term. Exact unless the plan has short-term gains; B9 models none.
- A2. After the first of them passes, HALF of what is left stays. That is B9's guess, not the law: it does not ask whose loss it is. The card says "B9
  assumes half". Goes in the ready report as a pick.
- A3. Only the loss he enters counts. A loss B9's own sales would make stays at zero (the brief's pick).
- A4. It is used up in a working year too. Where the plan carries the pay check, the lower tax on pay reaches the year's left over. Where it does not,
  B9 charges no tax on pay, so the loss is used up and helps nothing.
- A5. The worksheet, not the statute's add-back of §151 deductions, decides the amount used (what people file; at most $3,000 a year apart, to 2028).
- A6. Saved as `lossCarryover: { amount, year }`. `year` is the plan's first year when he typed it, the year the loss is carried into. A
  plan whose first year is not `year` counts nothing and the card asks for the figure again (a December setup finished in January).
  Absent = blank. A typed 0 is saved and builds the same run as blank.

## Engine
1. `constants/tax.ts`: `capitalLossLimit = 3_000`, cited; joins `taxConstants` and `consumedConstants`.
2. New pure module `src/engine/capitalLoss.ts` (imports `priceIndex` and the constant):
   - `capitalLossLimitReal(calendarYear, priceShift)` = 3,000 over `cumulativePriceIndex`.
   - `splitCapitalLoss(balance, limit, gains)` → `{ gain: min(balance, gains), other: min(limit, balance − gain) }`.
   - `capitalLossUsed(split, signedTaxableAfter)` = `gain + min(other, max(0, signedTaxableAfter + other))`.
   With G = the year's lossable gains, income moves by h(G) = max(G − L, −limit): never falling, slope 0 or 1.
3. `OverlayParams.capitalLossCarryover?: number` (finite, above 0; absent is the one OFF shape), refused without tax by `validateParams` and by the
   overlay. `TaxYearInputs` carries it, spread by presence beside `taxableYield`.
4. `solveGrossWithdrawal`: `GrossUpContext.capitalLoss?: { balance, limit, otherGains }`, year-constant, where `otherGains` = the home sale's
   taxed slice + capital-gain distributions. Each pass: G = the draw's gain + `otherGains`; split; the gain every federal read takes falls by
   `gain` (floored at 0); `portfolioOrdinaryIncome` takes `other` as one more, last, subtracted term; investment income falls by `other`, floored at 0.
   The state channels never see it. `MagiComponents.capitalLoss?` returns the split, so the marketplace route keeps it.
5. Pass cap: in the band where a gain dollar uses up the $3,000, that dollar is taxed as ordinary income, and the slope reached 0.981 at the higher-taxes
   stress (0.818 without). A year that carries a loss gets 2,048 passes; every other year keeps 768.
6. A clamped working year: `prepareWorkingYearFloor` takes `lossOffset` = `min(limit, balance)`. Every reading's base, and T(0, ss), take it off ordinary
   income (and off investment income, floored at 0 after the portfolio's part joins). The portfolio's ordinary part is then `nonSSordinary + lossOffset`, where
   `nonSSordinary` already has `other` off: at least 0, never falling with G, so no increment turns negative. The state half is unchanged.
7. The fill's rails: `CommittedYearIncome.committedLossOffset?` (the `other` of the committed gains) comes off ordinary income in every reader
   (`ongoingWithYield`, `portfolioOrdinaryIncome`), and `committedGain` is net of the loss. Each bisection's upper bound adds it. `settleOnRails` returns
   early only if the settled `other` equals the committed one too: a draw's gain can eat the $3,000 with the net gain still 0.
8. The balance: declared beside `basis`, tax on only. Read by every trial, moved ONCE, on the kept year:
   `(balance − used) / framePriceStep`, beside the basis's own step and outside the knife-edge branch. At the top of the first year fewer people live, it is
   multiplied by living over last year's living. A bridge year with no pay on record (`bridgeYearMask` with no outside income) uses the whole `other`: its
   taxable income is not knowable there, and using less would read rosy.
9. After a run-out: `priceRunOutTail` takes the balance as the run-out year left it and rolls it the same way.
10. The solver's frames and the money picture (`workingYearLedger`) read one steady roll, `capitalLossSteady`: everyone living, no draw gain, year 0's
    distributions and the dated home sales, the whole limit used each year. Year 0 is exact.
11. `LedgerTaxParts.capitalLoss?: { gains, other, left }`: what came off gains, what came off other income, what goes on (in the year's dollars). `gain` and `agi`
    are after the loss.

## Screens
- The card and drawer: one money box and three facts (used on gains first, then up to $3,000 a year of other income; half is lost after one passes;
  North Carolina and Pennsylvania give no help in B9). In setup's Income step the card shows too; Blueprint shows a tile only when answered.
- Form 1040: line 7a prints the net figure, which can be −$3,000, and the lines still add up to AGI. Tax Estimate and Calibration: a line "Past
  losses" whenever `other` is above 0. No screen works out a figure the engine did not give.
- `trayStockLoss` stays true: a sale at a loss still counts nothing.

## Proof
Hand fixtures from the worksheet: a loss used over three years; a year with only qualified dividends; a loss spent before he stops; a year whose taxable
income is under zero; the year after one passes. Crossed with the marketplace limit, the surtax line and the convergence sweep's slope arm. Every seed and
aged plant identical to main with a $1 plant as control. The loop timed against main.

# Build B: itemizing, and gifts straight from an IRA

## What he gets
The same card gains: property tax a year; giving to charity a year; whether both are already in his expenses; which loans bought, built or
improved his home; whether his giving comes straight from an IRA once each is 70½. B9 takes the larger deduction each year.

## The law
- SALT cap (§164(b)(6), (7)): $40,400 in 2026, 1% more a year through 2029, $10,000 from 2030. The same for joint and single. Less 30% of income over $505,000 (1%
  more a year), never under $10,000. Property tax and state income tax share it.
- Mortgage interest (§163(h)(3)(F)): on debt used to buy, build or improve the home, up to $750,000 of balance. Permanent.
- Charity (§170): cash gifts to 60% of income; from 2026 only the part over 0.5% of income. Not itemizing: up to $2,000 joint, $1,000 single, cash (§170(p)).
- Medical (§213): over 7.5% of income, less what the HSA paid. Medicare premiums, supplements, Part D, long-term care services count.
- §68: itemized deductions fall by 2/37 of the smaller of themselves and taxable income plus them over the start of the 37% bracket.
- Itemizing loses the standard deduction, its age-65 addition and §170(p). The senior deduction stays.
- Gifts from an IRA (§408(d)(8)): from 70½; $111,000 a person in 2026, $114,000 in 2027; IRAs, not 401(k)s; counts toward the required withdrawal; never income,
  never also a deduction.

## Decisions
- B1. Property tax and giving hold their value with prices. Giving falls by the survivor's spending share after one passes; property tax does not.
- B2. "Are these in your expenses?" Yes: B9 counts the deductions. No: B9 counts nothing for them and the card says to add them to Expenses first. A
  deduction for money the plan never spends would read rosy. B9 never adds the giving to spending, so it is never charged twice.
- B3. The $750,000 limit for every home loan (an older loan's $1,000,000 is not asked): interest × min(1, 750,000 / the year's average balance).
- B4. Medical in years no one works: Medicare's bill, premiums beyond Part B, medical costs he pays himself and long-term care, less the HSA's spend. Marketplace
  premiums are left out (their size depends on the income they would lower). In a working year medical is left out: B9 does not know its split. Both cautious.
- B5. State income tax is B9's own figure for the year. Pennsylvania's tax on pay sits in the household's own cost, so it is left out there.
- B6. Giving over 60% of income is not carried forward. Cautious.
- B7. State returns keep today's deduction. The card says so.
- B8. IRA gifts start the year a person is 71 all year long, use each person's own pre-tax money, required withdrawals first, never more than the giving, the yearly
  limit, or what the year needs. Only in years no one works. The card says workplace money must be moved to an IRA first. The rest of the giving stays
  a cash gift, for the deduction.
- B9. The larger deduction wins, also where the minimum tax would argue otherwise (B9 does not charge it).
- B10. Saved as `taxDeductions: { propertyTax?, giving?, inExpenses?, homeLoanIds?, givingFromIra? }`.

## Engine
1. Constants by year, each cited: the SALT cap, its threshold, rate and floor; the home debt limit; the charity floor and 60%; §170(p); the 7.5%; §68's 2/37; the IRA gift
   limit. Dollar figures the law fixes are divided by `cumulativePriceIndex`; the 37% start is the year's own top band edge.
2. New pure module `src/engine/itemized.ts`: `itemizedDeduction(items, magi, filing, …)` → its parts and total. `ItemizedYear` = `{ propertyTax, stateTax, mortgageInterest,
   charity, medical }`, all real dollars.
3. `deductionStack(…, items: ItemizedYear | undefined)`: REQUIRED on every function of `taxCore.ts`, so typecheck names every caller. Undefined = today's
   expression. Otherwise `max(standard + age 65 + §170(p), itemized) + senior deduction`.
4. The gross-up works out the state's tax BEFORE the federal one in a pass, and hands it in as `items.stateTax`. In a working year each reading's base takes the
   state floor's tax on the outside income, and the full reading takes the whole of it.
5. The rails: `CommittedYearIncome.items?` carries the year's items with `stateTax: 0`, so a fill stops a little short, never over. The bisections' bound reads
   `deductionCeiling` (the most the stack can be at any income), since a 60% limit makes the deduction rise with income.
6. `loanSchedule` returns `interestByYear` and `averageBalanceByYear`; `loanPaymentsRealFor`'s twin sums the home loans' limited interest.
7. IRA gifts follow the HSA's spend: sized once a year before the gross-up; off the funding need, that person's required withdrawal, pre-tax ledger and bucket, and in the
   year's outflow. The row gains `iraGift`.
8. `LedgerTaxParts.itemized?`: the parts and total, present in a year itemizing wins; `iraGift` on the row.
9. The slope bound and the pass cap: an itemizing year gets the 2,048 cap; the sweep gains a medical, a phase-down and a §68 arm.

## Screens
- Form 1040: 12e says "Itemized deductions" or "Standard deduction" and why, with the parts; 12f prints §170(p); line 4a holds the IRA gift, 4b does not.
- Tax Estimate and Calibration name the deduction used. Cash Flows shows the IRA gift on both sides. The care drawer's "not counted" line about the
  deduction shows only while the card is blank.

## Proof
Hand fixtures: a year each side of the cap; the phase-down; a care year over the 7.5% floor; a gift that covers the whole required withdrawal; the 2030 drop. Each crossed
with a loss. Blank card byte for byte.
