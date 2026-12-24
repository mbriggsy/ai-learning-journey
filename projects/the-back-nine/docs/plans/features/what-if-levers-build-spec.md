# What-if tray: a stop year for each of you, a new income, a new account, loans, and a purchase

Built 2026-12-23 on the `whatif` lane, in two saved-shape steps (24, and 27 for the loans); the purchase has its own (35). This is the record; the code's own headers hold the detail. It
cites no line numbers.

## What he gets

- **A stop year for each of you.** Where both people work, the Action Items tray shows one row for each person. When one stops later
  than the other, the tray asks which job, its yearly pay if it is a smaller one, and whether its health plan covers both. Refresh and
  Apply wait until all of it is answered. With one worker the single stop row stays.
- **A new income.** Edit, then *Add a row*, then *Income*: Profile's own boxes, saved in the what-if alone.
- **A new account.** The same menu, under *Savings*, while someone works. It opens at $0 and takes deposits only.
- **Loans.** Each loan in the plan has two boxes: a higher monthly payment, and an earlier year to pay it all off. *Add a row*,
  then *Loans*, adds a loan, its first payment next month or later ([its own record](loan-starts-later-build-spec.md)). The money borrowed is spent: B9 adds none of it to savings.
- **A purchase.** *Add a row*, then *Financial goals*, adds a car or a trip in its own calendar year, once or repeating, on Goals' own boxes.
  It shows as other odds at the same stop year, never as a new date.
- **Stress Test on a what-if.** Where the plan has a what-if, Stress Test shows a picker: your plan, the what-if open in the tray, each
  kept one, or Recommended. The what-if's own bars run, first the what-if with no stress, then each stress on top of it.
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
    setup begun in December is picked up in January. Both ask for today's balance.
13. The tray's loan form asks no statement check, because a loan not yet taken has no statement.
14. A balance still owed at the last death stays in the savings figure (the register's Tier 0 entry). The Loans section says so.
15. No engine and no `intakeMap` change. A plan with none of these levers runs as it did.
16. **A stressed what-if is one copy:** the bundle first, then the stress. The offers, the facts and what each size is a share of come off
    the what-if's own built inputs, so a what-if with no stocks offers no market drop, and a drop at retirement falls in the year it sets.
17. Its first bar is the what-if's own run with no stress, named "This what-if", never "Your plan".
18. The page leaves the spending style out for a what-if, as for your plan, and says so.
19. Two of the tray's lines fall back on a what-if, because the figures they use are your plan's: higher taxes gives its $1,000 example, and
    a drop at retirement is sized on the stocks the what-if starts with.
20. A purchase the what-if adds keeps its calendar year when the plan moves to a new one. A first year before the plan's, or after its
    last, is refused by name, for a repeat too: he has not made this purchase, so charging nothing, or only the later ones, would show
    better odds and say nothing. Goals allows both, because there a passed year is a fact.
21. The plan may hold a purchase by the same name. Both are charged, and the form and the row say so. It is never refused or merged by name.
22. Borrowing: the tray offers a loan and a purchase side by side, and one car entered whole as both costs twice, so the form says what
    goes where. A purchase paid with a loan is still two records.
23. The picker never keeps a count of another plan on screen. The stress sizes stay for the session and are never saved.

## Not built

- **A change to a purchase the plan already holds**: that is made under Profile → Goals.
- **A what-if still has no date of its own** (the register's open entry): working longer, or a purchase, shows as other odds at the same first stop.
