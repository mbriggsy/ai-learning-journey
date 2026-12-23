# A loan that starts later

Built 2026-12-23 on the `whatif-loans` lane, in one saved-shape step (28). This is the record; the code's own headers hold the detail.

## What he gets

- **In the what-if tray's new-loan form:** the month and year of the first payment. It opens on next month.
- **On Net Worth:** a new loan asks "Do you have this loan now?" *Yes* is today's form. *Not yet* asks the amount he will borrow and the
  first payment's month and year.
- The plan charges nothing before that month, then the payments that fall in each year. Loan balances is blank until then.
- Net Worth says "Not borrowed yet" and leaves the loan out of the total until a month before its first payment.

## Decisions that hold

1. **One optional flag on `LoanRecord`: `startsThen`.** With it, the record's month and year are the first payment's and its balance is
   the amount borrowed. One date on the record, never two that can disagree.
2. **The walk is unchanged.** It already adds a month's interest and then takes a payment, so the money is borrowed a month before the
   first payment. Only the yearly charges read the flag.
3. **A loan with no flag is charged as before, to the byte:** twelve payments a year from the plan's first year. So a loan he already
   has, or a higher payment on one, still counts from January. It leans cautious.
4. **The flag is never taken off.** Once the loan has started, its schedule is still right. Turning it into a loan "owed now" would
   charge it from the plan's first year, years before it began.
5. **Once borrowed, it counts on Net Worth at the amount borrowed,** too high rather than too low.
6. **The money borrowed is spent, outside the plan.** No account gains it. Both forms say so.
7. **A higher payment on a balance from before the plan's first year is refused, and asks for today's balance.** The brief asked for it
   to run from January. That would have had B9 work out a balance and write it into his plan as his own. An added loan from before that
   year stays refused too.
8. **The working years' picture names the start,** and the next year where it holds more payments: each lowers that year. A year that pays
   the loan off at once has its own words.
9. **On a loan that started before the plan's first year, a new payment or rate is refused** on Net Worth and in the tray. The walk
   counts it from the first payment, so part of the loan would go at no cost. He deletes the loan and adds it with today's balance.

## Not built

A loan that replaces another (a refinance); borrowing that lands in savings; a start tied to an age or to the year he stops working.
