# Future dollars: the record (2026-12-24)

A switch in the Display drawer, "Show future dollars", shows the pages made of years in the dollars of each year. Off is what the app opens on.
It lasts for the session and is not saved. View only: no engine change, saved shape, ledger row or solver number.

## The rules

- **One level.** A year's figure is its today's-dollars figure times the run's own price level for that calendar year (`cumulativePriceIndex` on the
  run's own frame), so his own inflation is in it. Never a second rate. The plan's first year never moves.
- **A figure drawn at one year turns. A total over years, a range over years, a share, a year picked and every yes/no is read on today's run.**
  Raised sums mix dollars of different worth, and a verdict must never differ with the switch. A raised run carries the run it came from
  (`TableMeta.eachYear`).
- **What he typed stays as typed**, and the Action items tray says its boxes take today's dollars.
- **A page is in today's dollars unless the shell hands it a raised run.** The shell raises at the composer's call, never in the shared results.
- **On Savings and Retirement Details the chart turns and the words beside it stay**, and one line says so.

## What turns

Cash Flows (every tab and its download), Savings, Retirement Details, Tax Estimate and its 1040, and the range of futures on Snapshot and Confidence.
Everything else stays, and one line under the menu says so. A chart that adds up years (the spending comparison) stays inside a page that turns.

## A new page joins in three steps

1. Its row in `DOLLARS_ON` (`src/ui/futureDollars.ts`): typecheck fails until it is there. `stays` needs nothing more. `none` is for a page with
   nothing in today's dollars to state (Past Spending holds what he paid in each month).
2. If it turns: the shell hands its composer `raisedReady(rows, …)`, and the composer prints `futureLines(…)` once.
3. Its sentences that differ go in `EACH_YEARS_WORDS` (`src/ui/futureDollarsWords.ts`), each a new key beside its own.

A new field on a ledger row fails typecheck in the same file until it is sorted as dollars or not. A new sentence that names today's dollars fails nothing:
`futureDollars.test.ts` sweeps Cash Flows' tables for one.

## What is not exact, and which way it leans

- **Balances and growth can look low.** B9's returns are after 3% inflation, and its prices rise about 2.4% a year. The page says so. With his own inflation
  typed in, one rate does both.
- **Income that never rises, or rises by a set percent, looks low** for the same reason. The page says so where the plan has some.
- **A year-end balance is in its own year's prices.** The next year opens on the same money at the next year's prices, so a starting balance is a year of
  prices above the ending balance before it, and the range of futures matches the starting one. Invested assets says so.
- **With his own inflation, health premiums rise with it**, so 2027's Part B can differ from the price Medicare has set. The engine brings printed premiums
  into today's dollars on its own path.
