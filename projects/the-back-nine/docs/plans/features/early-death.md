# Deaths before 65: the record

Built 2026-12-28 and 29 on `wt-early-death` and `wt-early-death-b`, on the tower's brief. B9's life curve started at 65, so nobody could die before it.
Now a death can fall in any year from the one after today's age, from the same Social Security tables.

## What it does to an answer
Most plans rise a little. A couple with about 7 or more years still to go on one pay falls. One stopped at 56, one working at 60 on $150,000,
$1,360,000 saved, $96,000 a year to spend, 16,000 futures, three seeds of random numbers:

| Stop in | Before | After |
|---|---|---|
| 7 years | 80.1, 80.4, 80.7 | 80.4, 80.3, 80.7 |
| 8 years | 84.9, 84.8, 84.9 | 84.5, 84.1, 84.5 |
| 9 years | 88.2, 88.4, 88.6 | 87.5, 87.4, 87.6 |
| 10 years | 90.5, 90.5, 90.5 | 89.6, 89.3, 89.5 |

Again on the tree it lands on (solver 43 before, 44 after). The first couple's accounts and benefits were not written down, so this one is: one stopped at
56, one working at 60 on $150,000; $1,160,000 in a 401(k) with $22,500 and a $7,500 match going in, $200,000 in a Roth; Social Security $42,000 and $18,000
at 67; `date`'s health plan; $96,000 a year, 75% alone; plan built in 2026.

| Stop in | Before | After |
|---|---|---|
| now | 32.7, 32.3, 33.2 | 35.7, 35.4, 36.0 |
| 2 years | 52.5, 51.4, 52.1 | 54.7, 54.0, 54.6 |
| 4 years | 67.5, 67.8, 67.8 | 69.1, 69.4, 69.3 |
| 6 years | 79.1, 79.3, 79.6 | 79.7, 79.8, 80.1 |
| 7 years | 83.6, 83.7, 83.7 | 83.8, 83.9, 83.8 |
| 8 years | 86.1, 86.6, 86.3 | 86.1, 86.3, 86.2 |
| 9 years | 88.4, 88.7, 88.6 | 88.3, 88.3, 88.1 |
| 10 years | 90.1, 90.3, 90.3 | 89.7, 89.7, 89.7 |

Two people of 65 or older who no longer work keep their answer to the byte. With one still at work it can move: a late worker's pay leaves Medicare's
income, and a budget's years start at the worker's death. The first is small. The second is not where a cost comes every few years: made up, 70 and 67,
a $40,000 car every 8 years, 92.7 to 96.1 of 100.

## How it works
- **One uniform a person, the same draw order.** `COHORT_SURVIVAL` holds ages 0 to 64 too, as a share of the age-65 figure, so above 1.
- **A future's own cover** (`healthcareStreams.streamsForFuture`, `OverlayParams.coverByFuture`; `docs/architecture.md` has the contract). From a death: that
  person is out of every price; their job and its cover end; the one left buys their own; one who could have joined that plan gets the discount; the late pay
  leaves Medicare's income. A future whose deaths change no list reads the run's own lists, the same objects.
- **The 59½ hold.** Money the late one left owes no 10% tax (26 U.S.C. §72(t)(2)(A)(ii)), so it is open while it stays in their name, and rolls over once the one
  left is 60. What the one left converts from it is their own Roth money, and waits.
- **A budget's years** start at the last living worker's death where that comes before the planned stop. A plan's figure for one person
  is read on a made-up death, never before that stop (`simulate.madeUpDeath`).
- **The words.** Settings says someone can pass before 65 only where someone living is under 65. No page says who passes when.

## What it leaves out
- A pension not yet started keeps its survivor share (too good; the income drawer says so), and the survivor benefit reads the figure entered, whatever
  age the other one died (either way). Both are in the register.
- COBRA lasts 18 months for the one left too. After a worker's death the law gives 36 (29 U.S.C. §1162(2)(A)(iv)). Not measured.
- Under the hold, a late owner past 73 whose survivor is under 60 has no required withdrawal until the survivor is 60. It takes an age gap of about 14 years.
- Long-term care is charged beside pay in the last years of an early death, as its drawer says.

## The price of it
Ledger row 38, family `lifespans`, solver version 43. A saved plan with someone under 65 hears "your lifespans"; a couple of 65 or older with one at work gets
the nameless line. The row's day is a stand-in, 2026-12-30: the promote's own day replaces it, in one push with the seeds' build-year roll.
