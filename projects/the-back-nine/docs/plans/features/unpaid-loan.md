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
   only if the year paid its loans whole (the same arithmetic). If not, the usual payments go on from the year after.
4. **A home sale pays the loan in P, and P is D or later.** The engine drops a sale from the run-out year on, so its money reaches nobody and
   pays nothing. The loan always goes back to its usual payments: from P on where P is after D, from the year after where P is D.
5. **A working year after D** is priced by nobody. A payoff in one counts as not made.
6. **Two payoffs in one year** are one question: both made, or neither.

**Paid in part counts as not paid.** The part ends the loan no sooner in B9's count. Why: it is the careful side (the later living reads lower,
never higher), it needs no second loan schedule for each future, and a lender keeps the monthly payment the same after a part payment. What it
gives up: a real loan would end some years sooner. The report says how often it happens.

**What can't move:** the run-out year of any pass, so the odds, the date and every ranking. The new code runs after a pass has ended and
changes only what the years after D are charged when they are READ.

**One known limit, on the careful side:** the tax of those later years still leaves out the home-loan interest of a loan that goes on, for a
plan that itemizes. Their tax can read a little high.

## The build

1. `src/shared/model.ts`: `SimulationParams.loansPaidEarly?: readonly EarlyPayoff[]`, `EarlyPayoff = { at, chargedReal, usualReal, bySale? }`.
   `at` is the sim year of the payoff; `chargedReal` is what `loanPaymentsReal[at]` holds for this loan; `usualReal[t]` is what the loan
   charges in year `t` with no early payoff, 0 before `at`. Presence-keyed: no early payoff inside the run, no key.
   `LedgerYearAfterRunOut` gains `payoffMissed?: true`, on the payoff's year alone.
2. `src/intake/intakeMap.ts`: `earlyPayoffsFor(draft, horizonYears, priceShift)` builds the list from `loanSchedule`. `buildParams` writes it
   only beside a spending style, as `loanPayoffsReal` is, and `planAsEntered` takes it off: the solver's fingerprint reads every key, so a
   plan with no style must not gain one. `tableRequestsOn` (`src/ui/workbench/tableRun.ts`) puts it back on the as-entered table's params.
3. `src/engine/simulate.ts`: one helper, `loansStillOwed`, returns the dollars to add to each year after D (below 0 in P where the balance comes
   off), or nothing. Its three users: the terms handed to `foldRuleFuture` and to the lane's `runOutYearPaid` reads; the as-entered pass's own
   `enteredLivingPaid`; the table's `ledgerYearsAfterRunOut`. `validateParams` checks the list.
4. Words and readers, below.

## Who reads the figures that move

| Where | Figure | After |
|---|---|---|
| Probability, "Futures that run out" | the middle living, one base for two and one for one; the years and futures that leave nothing | moves |
| Probability, "never asks" line's last sentence | the same middle living | moves |
| Probability, "Spending late in life" and "Once one of you is on your own" | each year's middle share, futures that ran out included | moves |
| Retirement Details, the style chart and its totals | living paid after the run-out, with the style and as entered | moves |
| Retirement Details, the income chart; Cash Flows, later rows and CSV | Spending, Loan payments, Shortage of each later year | moves, the same figure |
| Cash Flows -> Net worth; Estate -> Flowchart | a loan blank from the first year a payment is missed (`loansUnpaidFrom`) | must also go blank from a missed payoff: the year can now cover its usual payment, and the schedule would read $0 owed |
| Cash Flows -> Accounts -> Loan balances | the table ends at the run-out | no change |

**Sentences:** `cashFlowsSaleMissesLoan` says B9 leaves the loan out and Shortage can look too small: no longer true, so it changes.
`cashFlowsLoanPaidOffEarlyNote` says the payoff year shows the balance paid at once: not where the payoff was missed. One new sentence, under
Cash Flows' later rows and the income chart, says a payoff was missed and the usual payments go on.

**Versions:** no saved shape. No pricing row: the ledger's families are tax, state tax, Medicare, marketplace, deposits, spending as entered,
Social Security and cash, and none names a loan or a reading after a run-out (its header lists such changes; this joins them). No solver
number: nothing ranked reads a year after a run-out.

## Tests (figures by hand from the loan's schedule)

Engine (`src/engine/__tests__/unpaidLoan.test.ts`): a no-return, no-tax household whose income, spending and savings make each year a sum on
paper. P before, in and after D; paid whole by income; a sale; a working year; two loans in one year; one of the two gone; the style's lane and
the many-futures reading; the essentials table; the run-out year and the count that lasts unmoved. Intake: the usual payments against an
outside amortization table, both routes, the key's absence. UI: the sentences and Net worth's blank.
