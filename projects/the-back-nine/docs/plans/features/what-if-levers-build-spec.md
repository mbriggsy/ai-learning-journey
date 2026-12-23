# What-if tray: a stop year for each of you, a new income, a new account, and loans

Built 2026-12-23 on the `whatif` lane, in two saved-shape steps (24, and 27 for the loans). This is the record; the code's own headers hold the detail. It
cites no line numbers.

## Next (Briggsy's order, 2026-12-23)

1. **A loan that starts later, as its own piece.** It needs a start month on the saved loan and changes the loan's walk
   (`loanSchedule`) and `intakeMap`, so its commit carries an engine-identity line. It also ends the one untrue cost below: today a
   new loan is charged from January of the plan's first year.
2. **Then stress-testing a what-if** (below).

## What he gets

- **A stop year for each of you.** Where both people work, the Action Items tray shows one row for each person. When one stops later
  than the other, the tray asks which job, its yearly pay if it is a smaller one, and whether its health plan covers both. Refresh and
  Apply wait until all of it is answered. With one worker the single stop row stays.
- **A new income.** Edit, then *Add new items*, then *Income*: Profile's own boxes, saved in the what-if alone.
- **A new account.** The same menu, under *Savings*, while someone works. It opens at $0 and takes deposits only.
- **Loans.** Each loan in the plan has two boxes: a higher monthly payment, and an earlier year to pay it all off. *Add new items*,
  then *Loans*, adds a loan that starts today. The money borrowed is spent: B9 adds none of it to savings.
- **Apply** writes them all. It keeps how many more years one person works, never the calendar year, because B9 then finds the date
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
9. The loan levers have a saved-shape step of their own (27). A `loan` lever holds only what changed, so a later edit of the plan's
   balance or rate reaches it. `changeLoan` is the one rule the arm and the boxes both read.
10. Only a higher payment and an earlier end. Equal to the plan's own runs, because a kept what-if holds it after Apply.
11. A higher payment that ends the loan before the plan's own early year takes that year off, and the tray says so.
12. A change that counts money in a year the plan never charges is refused by name, in the box and in the arm: a payoff year before the
    balance's own year or the plan's first year, a higher payment on a balance read before that first year, and an added loan from before
    it. Without it part or all of the loan goes at no cost. A kept what-if meets it when the balance is typed again in a later year, or a
    setup begun in December is picked up in January. The loan that starts later replaces the last two refusals with a run.
13. The tray's loan form asks no statement check, because a loan not yet taken has no statement.
14. A balance still owed at the last death stays in the savings figure (the register's Tier 0 entry). The Loans section says so.
15. No engine and no `intakeMap` change. A plan with none of these levers runs as it did.

## Not built

- **A new goal** (a big purchase) as a what-if: it waits for the big-purchase record.
- **A loan that starts later.** See *Next* at the top.
- **Stress-testing a what-if.** Pick: a plan picker on Stress Test. The bundle is applied first, then the stress, on one copy. The
  run's key gains the bundle's key, the stress facts are read off the what-if's own built inputs, and Baseline becomes the what-if's own
  unstressed run. Never save the stress sizes.
- **A what-if still has no date of its own** (the register's open entry): working longer shows as better odds at the same first stop.
