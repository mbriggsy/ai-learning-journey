# What-if tray: a stop year for each of you, a new income, a new account

Built 2026-12-23 on the `whatif` lane, in one saved-shape step (24). This is the record; the code's own headers hold the detail. It
cites no line numbers.

## Next: the loan levers (Briggsy, 2026-12-23: go with the pick)

1. **First, the loan levers.** Two kinds, in one saved-shape step of their own (main's number plus one):
   - `loan`: one of your plan's loans, by its id, with an earlier payoff year or a higher monthly payment, written on the copy's loan.
   - `new-loan`: a whole loan with its id, shaped like `new-income`. It starts today, as every loan does now. The form says so.
   Write the list with `withLoans` and check it with `loanProblems`, the drawer's own rule. Follow `new-income` through every home a
   kind has: typecheck names most of them, and the hand-written tests of a kind are in `applyState` and `withoutHidden`. Borrowed
   money is spent, never added to savings, and the new-loan form must say that.
2. **Then a loan that starts later, as its own piece.** It needs a start month on the saved loan and changes the loan's walk
   (`loanSchedule`) and `intakeMap`, so its commit carries an engine-identity line.
3. **Then stress-testing a what-if** (below). Yearly loan balances were not asked for.

## What he gets

- **A stop year for each of you.** Where both people work, the Action Items tray shows one row for each person. When one stops later
  than the other, the tray asks which job, its yearly pay if it is a smaller one, and whether its health plan covers both. Refresh and
  Apply wait until all of it is answered. With one worker the single stop row stays.
- **A new income.** Edit, then *Add new items*, then *Income*: Profile's own boxes, saved in the what-if alone.
- **A new account.** The same menu, under *Savings*, while someone works. It opens at $0 and takes deposits only.
- **Apply** writes all three. It keeps how many more years one person works, never the calendar year, because B9 then finds the date
  again. A moved first stop is still never applied.

## Decisions that hold

1. Three lever kinds, one for each record: `later-stop`, `new-income`, `new-account`. `stop-year` stays the first stop.
2. The later stop is kept as years past the first stop, the plan's own frame (insight 167).
3. The job and the cover have no default: full pay and cover for both are each the rosy guess. When the two people's years cross, both
   are asked again, and one person's job never passes to the other.
4. An income's `id` rides every edit, on Profile too. Without it an applied what-if would pay the same pension twice.
5. New accounts are applied before every other lever, so a mix lever gives one answer whatever the order.
6. No annuity in the tray's income form: its price would have to come out of savings, and B9 can't do that yet.
7. All three re-run on any edit of the plan (`READS_BEYOND_ANSWER_KEY`, `'draft'`): no id reaches the built inputs, so the answer's key
   can't see one.
8. `ruleScope.ts` and the Shell's `holdsLever` test `stop-year` alone on purpose: a later stop does not move the first stop.
9. No engine and no `intakeMap` change. A plan with none of these levers runs as it did.

## Not built

- **A new goal** (a big purchase) as a what-if: it waits for the big-purchase record.
- **Loan changes and new loans.** See *Next* at the top.
- **Stress-testing a what-if.** Pick: a plan picker on Stress Test. The bundle is applied first, then the stress, on one copy. The
  run's key gains the bundle's key, the stress facts are read off the what-if's own built inputs, and Baseline becomes the what-if's own
  unstressed run. Never save the stress sizes.
- **A what-if still has no date of its own** (the register's open entry): working longer shows as better odds at the same first stop.
