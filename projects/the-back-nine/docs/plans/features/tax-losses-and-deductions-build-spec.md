# Past losses, itemizing and giving from an IRA (lane tax-b5, 2026-12-24)

Build A is built: its half of this page is its record. Build B is the plan its branch builds from.

Two builds, each landing alone. A plan that leaves the new boxes blank gets today's answer to the byte. The law below was read in opened
primary documents unless marked; the quotes and links are in each constant's citation.

# Build A: a loss carried over from past years (built, saved shape 37)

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
- B1. Property tax and giving hold their value with prices. Giving falls to the survivor's spending share after one passes; property tax does not. Property tax and
  home-loan interest stop after the year the main home is sold, where the plan holds that sale.
- B2. Each of the two figures is asked beside it: "Is this in your expenses?" Yes: it counts. No, or not answered: it counts for nothing, and the card says to
  add it to Expenses first. B9 never adds either to spending, so nothing is charged twice, and never deducts money the plan does not spend.
- B3. Giving counts only as far as a pass spends it. The essentials-only pass counts no giving. Under a spending style it falls with the year's cut (the year's net need
  over the entered one, never above 1).
- B4. Medical is its own switch, "Count your medical costs and premiums", off when blank, so a typed 0 elsewhere moves nothing. In years no one works it
  counts Medicare's bill, premiums beyond Part B and medical costs he pays himself, less the HSA's spend. Marketplace premiums (their size depends on the
  income they would lower) and working-year medical (B9 does not know its split) are left out: cautious. Long-term care counts only with a second yes: the
  person needs help with daily living or constant watching, and a doctor or nurse writes the plan of care (§7702B(c)).
- B5. ONE $750,000 limit over all the home loans together: their summed interest × min(1, 750,000 / their summed average balance). Older loans' $1,000,000 is
  not asked. Insurance premiums on the loan are left out. Both cautious.
- B6. State income tax is B9's own figure for the year. Pennsylvania's tax on pay sits in the household's own cost, so it is left out there. A sales tax
  choice (Florida) is not asked. Cautious.
- B7. Giving over 60% of income is not carried forward. Cautious.
- B8. State returns keep today's deduction, and an IRA gift still counts as income there. North Carolina's rule could not be opened from this machine. The card says so.
- B9. IRA gifts start the year a person turns 71 (70½ is then passed by June 30 at the latest). They come from that person's own pre-tax money, at most the share of
  it that sits in IRAs today; the same share of the required withdrawal is met by them. Never more than the giving, the yearly limit a person, or what is left
  of the year's need after the HSA's spend (0 when income covers the need). Only in years no one works. The rest of the giving stays a cash gift.
- B10. After a run-out the plan gives nothing: the standard deduction, no gift.
- B11. The larger deduction wins, compared with the standard deduction plus §170(p). B9 does not charge the minimum tax; `scripts/measure-amt.ts` is run
  again on itemized rows before the ready.
- B12. Saved as `taxDeductions: { propertyTax?: { amount, inExpenses? }, giving?: { amount, inExpenses?, fromIra? }, homeLoanIds?: string[], medical?: true, care?: true }`.

## The run's own field (engine and intake meet here)
`OverlayParams.itemized?: ItemizedParams`, refused without tax; ABSENT when nothing in it is above 0 (one OFF shape):
`{ propertyTaxReal: number[]; homeInterestReal: number[]; givingReal: number; medical?: true; careCounts?: true; iraGiftShareByPerson?: number[] }`.
The two lists span the horizon, in real dollars, the interest already after the $750,000 limit (`itemized.homeInterestAllowed(interest, averageBalance)`,
both in the year's own dollars, before the price level comes off). Refused, not ignored: `careCounts` without `medical`, and an `iraGiftShareByPerson` whose shares are
all 0, that rides with no giving, or without `pretaxByPerson`. A first year before 2026 is refused too: the law's figures start there. `iraGiftShareByPerson` is each person's IRA dollars over their pre-tax dollars today, present only when he gives
from an IRA. The survivor share is `survivorSpendingRatio`.

## Engine (unit B-1)
1. Constants, each cited to law-opened documents and pinned by year where the law does: the SALT cap (2026 to 2029, then $10,000), its threshold, 30% and floor;
   $750,000; 0.5% and 60%; §170(p); 7.5%; 2/37; the IRA gift limit (2026, 2027, then 2027's with the chained index). Dollar figures the law freezes are divided by
   `cumulativePriceIndex`. The 37% start is the year's own last closed band edge.
2. New pure module `src/engine/itemized.ts`. `ItemizedYear = { propertyTax, stateTax, homeInterest, giving, medical }`, real dollars, medical before its floor.
   `itemizedDeduction(items, agi, seniorBonus, topBracketStart, calendarYear, priceShift)` returns `{ stateAndLocal, homeInterest, giving, medical, cut, total }`.
   §68's income is AGI less the senior deduction; `taxCore` hands it the 37% start, the one thing in it that depends on the filing (the bracket table lives there).
3. `taxCore.ts`: `deductionStack`, `ordinaryPlusCapitalGainsTax`, `federalTaxParts`, `ordinaryTaxableIncome` take `items: ItemizedYear | undefined`, REQUIRED, before
   `rateFactor`. Undefined runs today's literal expression. Every test call gains the argument.
4. The gross-up: with items present, the year's whole state tax is worked out first (the taxable benefit comes from its own call, before either tax) and rides in
   `items.stateTax`. In a working year each base takes the state tax on the outside income alone, and each full reading the whole state tax; Pennsylvania's
   part on pay is never in either. Absent items keep today's order.
5. The rails, the solver's frames and the money picture read ONE steady builder, `itemizedYearSteady(params, t)`, with `stateTax: 0` for the fill's frames, so a
   fill stops a little short, never over. Bisection bounds read `deductionCeiling` (the most the stack can be at any income).
   In a frame's year no one works, Medicare's own bill and care are left out, and with an HSA the out-of-pocket costs too: each only lowers the frame's deduction.
6. IRA gifts follow the HSA's spend: sized once a year before the gross-up; off the funding need, that person's required withdrawal, pre-tax ledger and bucket; in the
   year's outflow. The state's own `pretaxDistribution` still holds them (B8).
7. The passes: the map from gross to need plus tax rises with the gross, so iterating from below reaches its lowest fixed point whatever the slope on the way; a steep band only costs
   passes. Measure the slope of each arm (medical floor, SALT phase-down, §68) alone and with a loss, then set the itemizing year's cap from the most passes
   seen, with room. Measured: 0.56 at most with a benefit up to $150,000 (0.67 stressed), 70 passes; the cap is 16,384.
8. Rows: `LedgerTaxParts.itemized?` (the parts and total) in a year itemizing wins; `LedgerTaxParts.nonItemizerGiving?` in a year it does not; `iraGift?` on the row.
   `turns65` is not an event in a year itemizing wins, except while the senior deduction still starts at 65 (to 2028). The health sink carries the year's items, so the conversion rate reads the same deduction.

## Intake and screens (unit B-2)
- `loanSchedule` returns `interestByYear` and `averageBalanceByYear`; the saved shape step; the drawer's questions; the presence rule above.
- Form 1040: 12e says "Itemized deductions" or "Standard deduction" and why, with the parts; 12f prints §170(p); line 4a holds the IRA gift, 4b does not.
- Tax Estimate and Calibration name the deduction used. Cash Flows shows the IRA gift on both sides, so in still equals out. The care drawer's "not counted" line
  shows unless care counts.

## Proof
Hand fixtures: a year each side of the cap; the phase-down; a care year over the 7.5% floor; a gift that covers the whole required withdrawal; the 2030 drop; §68. Each
crossed with a loss. Blank card byte for byte, by `engine:identity`. What it is worth on one made-up household, in the ready report.
