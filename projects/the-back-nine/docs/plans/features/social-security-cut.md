# A Social Security cut in the plan itself

Built 2026-12-23 on `lane-ss`, in one saved-shape step (30). This is the record; the code's own headers hold the detail
(`src/intake/benefitCut.ts` first).

## What he gets

- **One box, "Social Security pays this much less", in percent,** in each person's Social Security drawer. It is one figure for both of
  them, and it is blank until he fills it in. Blank is the benefits he entered.
- With a figure in, his date, his odds, the yearly tables, the recommendation, the what-ifs and Stress Test all count the smaller benefits.
- The Income cards, Settings and the screen that opens a saved plan show it beside the figures he entered, which stay as entered.
- Every page that prints Social Security dollars says it is on: Social Security, Cash Flows and its file, Snapshot, Probability's
  line on being on your own, Retirement Details, Calibration's income chart, the tax form's page, and the working years' money picture.

## Decisions that hold

1. **B9 never cuts on its own and names no size and no year.** No default, no example, no hint. The Trustees Report was not read for this
   build, so no sentence says why a cut could come.
2. **Every year, from the plan's first, a benefit already being paid included.** That is RightCapital's setting and it needs no engine change. A
   cut that starts in a chosen year would need a yearly factor in the engine, the earnings test, the solver's anchor and the working years.
   Not built. The drawer says a later cut can make his plan look worse than it is.
3. **One scale on the one entered figure.** The engine works out the own, spousal and survivor benefits from it. What Social Security holds
   back because of pay does not scale: a working year with an early start falls by a bigger share. So no sentence says every payment is
   N% smaller. They speak of the benefits entered.
4. **No direction is promised on tax, Medicare's surcharge or the marketplace discount.** Each follows the smaller benefit, but the savings then
   pay more, and a withdrawal can be taxed more than the benefit was.
5. **A stress on a plan with a cut is a cut on top of a cut.** It starts from what the plan counts, and the tray says so.
6. **A benefit already being paid is said as what B9 counts,** never as what is paid today.
7. **Setup never asks for it,** and it is never a missing fact. One already saved still shows in setup.
8. **No cut is written as absence.** A typed 0 is blank, and the saved plan refuses a 0.

## Proof

- Every dev seed and aged plant, 98 in all, builds the same run inputs as `main` byte for byte with the box blank. One planted dollar moved
  one household.
- A cut of 25 equals both figures typed 25% lower, field for field through every builder: a retired couple, a couple still working, one
  already collecting, a spouse with no benefit of their own (`src/intake/__tests__/benefitCut.test.ts`).
- By hand from SSA's rule: $2,000 a month less 25% is $1,500; started 60 months early it pays 70%, $1,050 a month.
