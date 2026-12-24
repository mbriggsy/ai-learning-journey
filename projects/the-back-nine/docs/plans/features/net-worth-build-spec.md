# Net worth over time: the record (built 2026-12-24, lane-networth)

What the two of them own less what they owe, today and at each plan year's end. Display only: no run reads a home's worth.

**Saved (version 40).** `homeKept` (what a home with no sale in the plan is worth, and the day it was entered; $0 is "we own none",
absent is "not answered") and `nextHomeReal` on a dated home sale. Neither sits on a closed sale or on long-term care's sale: the
first's next home is owned today, and nobody buys one after the second. A $0 beside a sale goes back to not answered when that sale
closes or leaves the plan (`askHomesAgain`).

**One reader:** `src/intake/netWorth.ts`. Cash Flows' Net worth tab (`netWorthTab.ts`) and Balance Sheet print it and add nothing up.
- A home with a sale counts at the sale's own price until the year it sells, so no home counts twice.
- The homes and their worth come from the plan, each sale's year from the drawn run. A what-if that leaves a sale out keeps the home.
- The long-term care sale's year is the engine's own `careHomeStart` on the table's lifespans (`careSaleTOf`), never a fact on the
  table's meta, which the weekly identity run records whole.
- A sale in or after the year the money runs out is left out by the run, so the home stays counted and the page says so.
- Two dated main-home sales: the later one is taken as the home the first one bought, unless its next home is $0. The page names it.
- Every part is floored to the printed dollar, then added. A home is flat in today's dollars; a loan is deflated.
- Blank, never $0: a loan before its balance was read; every loan still owed once the run can't make a payment; savings in a
  run-out year that still holds money shut until 59½. A blank part leaves the total blank, and a line names it.
- With no home figure the tab asks for one: savings less a mortgage would read far too poor.

**Kept out:** a growth rate for the home, a lever for its worth, cars, land and a business, any figure on Snapshot (it stands beside
the odds), past net worth. A purchase or a later loan that buys something adds nothing, and the page says so.
