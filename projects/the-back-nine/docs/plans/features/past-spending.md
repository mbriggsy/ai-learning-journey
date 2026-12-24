# Past Spending: what past months cost, beside Retirement expenses: the record

Built 2026-12-24 on branch `wt-lane-pastspend`, from the tower's brief. RightCapital's page is Dashboard → Budget. His menu pick brings back
typed months alone. Still out: bank links, an import, a list of single purchases.

## What he gets

- **Dashboard → Past Spending.** He enters what a month cost, one line at a time, and ticks "There is nothing more to enter for November 2026".
- Once 12 months in a row are finished, B9 sets that year beside Retirement expenses: each line, what is in no line, and the total. On the
  phone each line's name then stands over its three figures, so six-figure amounts fit with no sideways scroll.

## The rules that keep a low budget from looking right (`comparePast`, `src/intake/pastSpending.ts`)

- **Only 12 finished months in a row are compared**, the newest such run. With fewer there is no difference and no total, and nothing is
  scaled up to a year: a line kept by the month shows its average so far, a line kept by the year its sum so far.
- **A month with no tick is in no total.** The tick is not offered until the month is over. It writes $0 in each blank box, in sight.
- **No figure is never $0.** A line with a figure in fewer than 12 of the months shows no difference, and its budget stays out of the total
  until it has all twelve. What he spent on it stays in. Without that rule a line that starts in 2027 would join the budget when the plan
  moves to 2027, and its $6,000 would hide what 2026 overspent.
- **While someone works, a line with a budget and $0 in all 12 months, and in every finished one before them, is in neither total** (2026-12-24): they pay for it only
  after they stop. It is named under the answer with its budget. Its $12,000 used to turn $720 overspent into thousands less. One
  finished month with a cost for it brings its whole budget in, and it stays in. A couple who both stopped is different: their $0 is
  a saving, and the total shows it. With no line left to compare, there is no difference.
- A line that merely costs less until they stop is still compared, so it can hide another. A sentence says so where a compared line cost
  less than its budget, and always with One figure.
- Lines that start later or come back every few years are in neither total, and are named with both figures. What he spent on one is also said beside the page's first sentence.
- What he pays now under Expenses while you work alone stays in the total, under its own heading.
- Medical costs not answered: no total is compared. One figure: the total alone, since B9 can't know what it holds.
- Dollars are as he paid them, never restated. The page says prices have gone up since.

## The list of lines (`pastBoxes`)

- The same order every month: each line charged every year from the start; lines only under Expenses while you work; medical costs; a repeat due
  now; then every other saved one. So no saved figure ever loses its box.
- A saved line follows its Retirement expenses line by id. If the id is gone it is matched by name, only where one line and one saved line have
  it. A line of his own joins a card line of its name only if that line is charged every year.
- A line's box is saved once it holds a figure, or once it is hidden.

## The saved record (`pastSpending`, saved shape 46)

- Categories with a small number each, and months of `[number, whole dollars]` pairs. Thirty years of 25 lines is 105 KB. Measured then: at
  most 20 ms for a Save, an open, or one typed month.
- No run reads it. The drawer writes with `model.update` alone, and `withoutHomeWorth` keeps it off the two side-run keys.
  `historyAndNotesInert.test.ts` proves it on every seed.
- The codec and the drawer read the same limits (`src/shared/nameBounds.ts`), which may only rise.
- To renumber the shape, change what `ec16af82c` (41 to 42) changed, plus `factRegistry.test.tsx`'s list.

## Not built

Charts, year against year, a copy of last month's figures, renaming a line of his own, and a door that carries an average into Retirement
expenses: that drawer's Save holds the total, the spending style's limits and the what-ifs, and a second writer would skip them.
