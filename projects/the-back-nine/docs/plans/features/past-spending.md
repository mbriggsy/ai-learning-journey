# Past Spending: what you spent, month by month, beside Retirement expenses (the plan)

Lane `lane-pastspend`. The brief is `docs/tower/lane-pastspend.md` on the branch `origin/tower/lane-pastspend`; read it first. This plan says
how each part is built and settles what the brief left open. Saved shape 42 to 43 (main's number plus one). No engine, `intakeMap`, ledger
or solver change. No run reads the record.

## 1. The record (`src/shared/model.ts`, codec, draft)

```ts
export interface PastCategory {
  readonly n: number            // 1 up; a new one is the highest ever kept plus one
  readonly name: string         // the name it had at its last Save
  readonly lineId?: string      // the Retirement expenses line it belongs to
  readonly medical?: true       // "Medical costs you pay yourself"; never beside lineId
  readonly hidden?: true        // off the list for new months; its past stays
}
export interface PastMonth {
  readonly month: string                                  // '2026-11'
  readonly finished?: true
  readonly spent: readonly (readonly [number, number])[]  // [n, whole dollars]
}
export interface PastSpending { readonly categories: readonly PastCategory[]; readonly months: readonly PastMonth[] }
```

`pastSpending?: PastSpending` on the plan and the draft. Absent when there is no month and no category of his own.

1. Codec: `n` a whole number from 1, unique; the name not blank, at most 200 characters; `medical` on one category at most and never beside
   `lineId`; each month `YYYY-MM` from 1900 to 2199, once; each `n` once a month and in `categories`; dollars whole, 0 to 1e9; at most 200
   categories and 1,200 months. The limits live in `src/shared/nameBounds.ts` ("may only rise"). A `lineId` that no line has is fine.
   The writer refuses, in words, everything the codec would refuse (a long line name is cut): the codec's refusal alone would hide the plan's Save.
2. `idsInUse` counts each `lineId`. `withoutHomeWorth` takes the field off (the stress and what-if keys). Registry rows: `profile` in the
   assumption registry, `elsewhere('past-spending', …)` in the fact registry.
3. Every other place is the step list of `ec16af82c` (41 to 42) and shape 32's tests. The floor rises in its own commit.

## 2. The category list (`src/intake/pastSpending.ts`, pure)

`categoriesNow(draft)` gives the list in one order, every month:

1. each Retirement expenses line charged every year from the start (`startYear === 0`, no `everyYears`), in the card's order;
2. while anyone works (`isDateRoute`), each line of a finished Expenses while you work whose name no box in 1 has (one box a name);
3. Medical costs you pay yourself;
4. each line due now that comes back every few years (`startYear === 0` with `everyYears`): the car he may buy this month;
5. every other saved category, by `n`: his own, one whose line is gone, one whose line now starts later. So no figure ever loses its box.

A saved category with a working line's name IS that line's box (they have no id), and keeps its place.

**Which line a saved category belongs to** (`matchLines`): first by id. Then a category whose line is gone takes a line by name
(trimmed, any case) where exactly one line AND exactly one such category has the name. A category that never had a line takes one by name
only if that line is charged every year: matched to one that starts later, what he pays now would leave the total. A later Save writes the
new id. A category on a line that starts later, whose name is also under Expenses while you work, stays in the total: he pays it now. A line-list name shown twice carries its amount ("Other, $200 a month").
A line's box that has never held a figure is not saved: it comes from the line again.
Hide is offered on 2 and 5 only; the others follow the cards. A hidden box is saved even with no figure. A category of his own with no figure in any month has Delete in place of Hide.
Adding a name a hidden one has brings that one back. Adding a name already on the list is refused.

## 3. The month drawer (`drawers/PastMonthDrawer.tsx`, fields in `pastMonthFields.ts`)

- `ProfileDrawer`, `useDrawerEdit`, one `MoneyInput` a category, two columns on a laptop and one on the phone. Kind `past-month`.
- **Save is `model.update` alone**, never `saveEdit`, which asks for a run. No write where nothing moved. Figures are rounded to whole dollars
  when the box commits. Over $1,000,000,000 is refused under the box.
- Under a box: "$812 in October 2026" where that month has a figure for it. Never filled in.
- A month also shows a hidden category that holds a figure in it. Add, Hide and Delete sit after the boxes they touch and wait for Save.
- At the top: what to leave out and what to count, the list Retirement expenses shows (`spendLeaveOutFor(draft, 'one')`), while anyone works pay's taxes and deposits to savings too, and that a yearly
  bill goes in the month he paid it.
- "This is everything we spent in November 2026" (one person: the plan always has two people, so "we"). Not offered until the month is over;
  before that a sentence says from when. A press writes $0 in each blank box. While it is ticked, a box he clears or adds becomes $0. A press that takes the tick off clears the $0s that tick wrote. A box for a category
  added later, in an old finished month, stays blank until he types in it.
- A finished month whose figures are all $0 is refused: nobody spends nothing.
- Every box blank and no tick: the month goes.
- View only: the boxes are locked and there is no Save.

## 4. The comparison (`src/ui/screens/dashboard/pastSpendingView.ts`, pure; today is an argument)

**The year.** The newest month `m` where `m` and the 11 before it are all finished.

**With a year:**
- A row for each line charged every year from the start, then medical (its unit is the card's own, `spendEntryPeriod`). Spent, Retirement expenses, difference. A line typed by the month shows
  all three a month (the year's sum over 12), with the year's figures under each in small text, so the column adds up. A line typed by the
  year shows the year's.
- A line with a figure in fewer than 12 of the months shows its sum, its budget and NO difference. A sentence says why: the earlier costs
  may sit on another line, and its whole year's budget is in the total, in dollars.
- A line with a figure in NONE of the 12 was added after them: its budget is in neither total, and it is named there. Otherwise a line that
  starts in 2027 joins the budget when the plan moves to 2027, and hides $6,000 of overspending in 2026.
- "Not in Retirement expenses": his own categories and those whose line is gone, with their sum.
- "Only under Expenses while you work": with its sum. It stays in the total, and a sentence under the total names it.
- The total: spent, Retirement expenses, difference, a year. Spent is every figure of the 12 months but those on a line in neither total.
- Under it, each line that starts later or repeats: its spending in the 12 months and what the card holds. In neither total.
- The dollars are rounded row by row, and the totals are sums of the printed rows. "$1,040 more", "$600 less", "the same".
- Sentences: the first and last month; the later months not in it; "this year ended more than a year ago" where it did; prices have gone up since;
  the lines that have a last year (their budget ends).
- **Medical not answered:** its row says Not answered yet, and there is no total difference.

**With no year:** the 12 months that end at the newest finished one.
- No difference, no total against the budget, nothing scaled up. A line by the month: its average over the finished months that hold a figure
  for it, beside its budget. A line by the year, and every category with no line: the sum so far, "in 3 months".
- One sentence: how many months of the 12 are finished, and how many are missing. Where 3 or fewer are missing, it names them.
- With no finished month: a sentence says what to do. No row.

**One figure:** one plain list of what was spent, with neither heading and no budget beside it. Medical need not be answered. With a year, the total alone is compared (medical is inside the figure).
**No Retirement expenses yet:** no comparison; the sentence says so.

## 5. The page (`PastSpending.tsx`)

Dashboard, after Cash Cushion. The comparison on the left, the months on the right (under it on the phone): the current month, then the last
12 full ones, each with its total or "Not typed yet", and "not finished" where it has figures and no tick. "Show 12 earlier months", up to 50 years.
A month opens its drawer. "Change Retirement expenses" opens that drawer; not on a View only tab.

## 6. Words, docs, proof

- `docs/app-words.md`: Past Spending, a finished month. A category is a "line" in the app: "Category" is already a box on the expense cards. The
  four no-tracking lines change, and the same line in `5-workbench.md`, `5-workbench-plan.md`, `6-rightcapital-ui-plan.md` and the UI reference.
- Tests: the brief's *Proof* list, by hand, in `pastSpendingView.test.ts`; the list rules in `pastSpending.test.ts`; the drawer's Save, tick and
  refusals in `pastMonthDrawer.test.tsx`; the codec's; `historyAndNotesInert.test.ts`; the route lists; one arm in `e2e/rc-screens.spec.ts`.
- 30 years of 25 categories: time the Save, the open and one typed month. Over 100 ms for any of them, find out why before the ready.

## 7. Not built
Charts, year against year, a copy of last month's figures, renaming a category, a door that carries an average into the budget, bank links, imports, single purchases.

## 8. Calls this plan made (for the ready report)
A box for a line that comes back every few years and is due now. A category of his own takes a line of its name. Delete in place of Hide where
nothing was ever typed. A finished month of $0 is refused. No total difference while medical is not answered, and none on a line with months
missing. A line added after the 12 months is in neither total. The word "line", not "category", in the app.
