# An early payoff nobody could make: the loan is still owed (lane `unpaid-loan`)

**The fault.** A loan's yearly charges (`SimulationParams.loanPaymentsReal`) are worked out before any future is run. After the early payoff
year they are $0 in every future, paid or not. So in a future whose money ran out before that year, nobody paid the loan and its payments
stop anyway: the living left later reads too good. With no home sale the payoff year itself reads too low, since the whole balance is charged
to a year that can't pay it.

## The rule, in the engine's terms

Let D be the year a pass runs out of money, and P a loan's early payoff year. Every pass has its own D (as entered, essentials, the style's).

1. **P before D, or a pass that never runs out:** nothing changes, to the byte.
2. **P after D, no home sale pays the loan.** The payoff counts as made only if the year's own income pays the year's loans whole, the balance
   included. The test is the table's own arithmetic, `paidFromRunOutOn`: tax and premiums first, then the loans, and `loanPaid` reaches
   `loanOwed`. If it was made, nothing changes. If not, the year is charged the loan's own usual payments in place of the balance, and so is
   each later year, on the loan's own schedule, to its last payment or the plan's end.
3. **P is D, no home sale pays the loan.** Year D stays as the run has it: it is the year the savings went to the loan. The payoff was made
   only if the year paid its loans whole (the same arithmetic). If not, the usual payments go on from the year after, until the rest is paid:
   what the year paid above every loan's usual payments comes off the balance, with the interest it saves. Where someone still works in D, the spending in that arithmetic is what the working year costs, with its loans, care and purchases.
4. **A home sale pays the loan in P, and P is D or later.** The engine drops a sale from the run-out year on, so its money reaches nobody and
   pays nothing. The loan always goes back to its usual payments: from P on where P is after D, from the year after where P is D. A part the
   savings paid in D comes off it as in 3.
5. **A working year after D** is priced by nobody. A payoff in one counts as not made.
6. **Payoffs are taken in year order,** each against a year that already holds the payments of any missed before it. In one year, the
   sale's loans go first; the others are then one question: all made, or none.

**A payoff paid in part.** After D it is never paid in part: a plan with no savings pays the usual payment and lives on the rest. In D itself the
part is real money, and it comes off the loan. This spec first said a part paid counts as nothing, as the careful side. The measurement ruled it
out: a large payoff often empties the savings itself (938 of 1,000 futures in one made-up plan), with most of the balance paid, and B9 would
have charged 19 more years of payments on a loan with 5 left. The sum is exact but for the loan's
last year, which reads low by the interest on the months it stops early: under half a month's payment up to about 10% interest, and about 1.5
payments at 30%, the highest rate B9 takes.

**What can't move:** the run-out year of any pass, so the odds, the date and every ranking. The new code runs after a pass has ended and
changes only what the years after D are charged when they are READ.

**Two known limits.** On the careful side: the tax of those later years still leaves out the home-loan interest of a loan that goes on, for a
plan that itemizes. Their tax can read a little high. On the other side, as today for every loan: a usual payment a later year can't make is
dropped, never added to the next year, so the loan still ends on its own schedule. The app says that already (`afterRunOutUnpaidNote`).

## The build

1. `src/shared/model.ts`: `SimulationParams.loansPaidEarly?: readonly EarlyPayoff[]`, `EarlyPayoff = { loanId, at, chargedReal, usualReal, owedReal,
   creditReal, bySale? }`.
   `at` is the sim year of the payoff; `chargedReal` is what `loanPaymentsReal[at]` holds for this loan; `usualReal[t]` is what the loan
   charges in year `t` with no early payoff, 0 before `at`; `owedReal[t]` is what it then owes at the year's end, and `creditReal[t]` what
   $1 more paid in `at` takes off that. Presence-keyed: no early payoff inside the run, no key.
   `LedgerYearAfterRunOut` gains `payoffsMissed?`, the ids of the loans whose payoff was missed, on the payoff's year alone.
2. `src/intake/intakeMap.ts`: `loansPaidEarlyFor(draft, horizonYears, priceShift)` builds the list from `loanSchedule`. `buildParams` writes it
   beside any spending style, and `planAsEntered` takes it off: the solver's fingerprint reads every key, so a plan with no style must not gain
   one. `tableRequestsOn` (`src/ui/workbench/tableRun.ts`) puts it back on the as-entered table's params, in the frame those params were
   built in (`priceShiftOfRun`), so a what-if with higher inflation holds.
3. `src/engine/simulate.ts`: one helper, `loansStillOwed`. It reads each year's loans, income and spending (kept in the yearly loop only where
   the key is there) and the pass's run-out tail. It returns the dollars to add to each year after D (below 0 in P where the balance comes
   off) and the years of the missed payoffs, or nothing. Its three users: the terms handed to `foldRuleFuture` and to the lane's `runOutYearPaid` reads; the as-entered pass's own
   `enteredLivingPaid`; the table's `ledgerYearsAfterRunOut`. `validateParams` checks the list.
4. Words and readers, below.

## Who reads the figures that move

| Where | Figure | After |
|---|---|---|
| Probability, "Futures that run out" | the middle living, one base for two and one for one; the years and futures that leave nothing | moves |
| Probability, "never asks" line's last sentence | the same middle living | moves |
| Probability, "Spending late in life" and "Once one of you is on your own" | each year's middle share, futures that ran out included | moves |
| Retirement Details, the style chart and its totals | living paid after the run-out, with the style and as entered | moves |
| Retirement Details, the income chart; Cash Flows, later rows and CSV | Spending, Loan payments, Shortage, the total spent and what is not counted as saved, each later year | moves, the same figure |
| Cash Flows -> Net worth; Estate -> Flowchart | a loan blank from the first year a payment is missed (`loansUnpaidFrom`) | must also go blank from a missed payoff: the year can now cover its usual payment, and the schedule would read $0 owed |
| Cash Flows -> Accounts -> Loan balances | the last row is the run-out year | where that year missed the payoff, its cell goes blank, not $0 |
| The price sentence beside the answer (Snapshot, Analysis, Blueprint, the style table) | "the middle future spends N% of what your plan spends" late in life | can move: it is the middle share above |

**Sentences.** New, under Cash Flows' later rows and the income chart (`afterRunOutPayoffMissed`): "In this future, your money runs out before the
early loan payoff in 2046 is made. So the loan’s usual payments go on until it is paid." It never says the money could not cover it: a sale's
payoff, or one in a working year, is not weighed against income. Where the run-out year itself missed one, `afterRunOutUnpaidOtherNote` stands in
for `afterRunOutUnpaidNote`, since the rest of that payoff is carried. New, under Loan balances (`cashFlowsLoanBalancesMissed`): "In 2046, your
money runs out before the early payoff of “Mortgage” is made. So B9 can’t tell what you still owe on it." Changed: `cashFlowsSaleMissesLoan` ends
"So you still owe it."; `netWorthLoansUnpaid` and `estateLoansUnpaid` say "every loan payment or early payoff".

**Versions:** no saved shape. No pricing row: the ledger's families are tax, state tax, Medicare, marketplace, deposits, spending as entered,
Social Security and cash, and none names a loan or a reading after a run-out (its header lists such changes; this joins them). No solver
number: nothing ranked reads a year after a run-out.

## Tests (figures by hand from the loan's schedule)

Engine (`src/engine/__tests__/unpaidLoan.test.ts`): a no-return, no-tax household whose income, spending and savings make each year a sum on
paper. P before, in and after D; paid whole by income; a sale; a working year; two loans in one year; one of the two gone; the style's lane and
the many-futures reading; the essentials table; the run-out year and the count that lasts unmoved. Intake
(`src/intake/__tests__/loanPaymentsReal.test.ts`): the usual payments against the published schedule, the price frame, the key's absence. UI:
the sentences, Net worth's and Loan balances' blanks. No dev seed holds an early payoff, so the weekly identity run can't see this change.
