# Life insurance at the first death (built 2026-12-24)

One card on Profile → Goals, beside Long-term care: a policy on each of the two of you. In every future where that person passes first
with the policy still running, the money joins savings. The odds, the "on your own" count, the date, the what-ifs, Stress Test and the yearly
tables count it. Closes the register's *Life insurance paid at the first death is never asked about…*

## The rules

- **No random draw.** Arithmetic on the two death years each future already has. Only the first death pays; both in one year pays nothing.
- **It lands at the end of the first year alone,** at full cost basis in Taxable, as every one-time item does. A future whose money runs out in
  that very year does not get it.
- **Fixed dollars.** A policy pays the amount printed on it, so it is divided by that year's price level, the divisor a loan's payment
  takes. Higher inflation on Stress Test makes it worth less.
- **When it ends.** It pays where the last year the person lived was one it covered. Three answers: never; at an age of theirs; when they stop
  working. The last is that person's own stop in each tested year, or the end of the main job where a smaller one follows.
- **No death before 65.** The life tables start there, so a policy that ends at 65 or before never pays. The card says so, in the shared words ("passes", never "death"). For cover from a job the
  end depends on the date B9 finds, so the card says it with an "if". It also asks for what the job plan pays from 65 on: many pay less from then.
- **No tax.** 26 U.S.C. §101(a)(1) (read at uscode.house.gov, through Public Law 119-162): gross income does not include amounts received under a
  life insurance contract by reason of the insured's death. Publication 525 says the same, and that interest an insurer adds is taxable; B9 leaves that
  interest out. North Carolina starts from federal adjusted gross income (G.S. 105-153.4). Pennsylvania's guide lists life insurance proceeds as not
  taxable, and taxes only a contract's money that federal law taxes (Act 40 of 2005). Both states' sites were read through a search index only.
- **Money to someone else** is saved as the answer and never reaches the run. **No premium** is charged: the drawer says to count it in the expenses.

## Measured

`retired`, $500,000 on each person that never ends, 4,000 futures, one seed:

| His savings | Money lasts, no policy | With the policies | Paid a year sooner | Futures the timing costs |
|---|---|---|---|---|
| as seeded | 84.7 in 100 | 94.2 | 94.9 | 35 of 4,000 |
| 70% of it | 49.5 | 74.2 | 75.9 | 88 of 4,000 |
| 50% of it | 15.1 | 42.4 | 45.3 | 133 of 4,000 |

No future that lasted without the policies ran out with them. On two working couples no tested stop's odds fell.

## Not built

A payout to heirs at the second death; a policy's cash value; how much cover to buy; a what-if in the tray; a second policy on one person (the
drawer says which one to enter, and that the answer can then look worse than it is).
