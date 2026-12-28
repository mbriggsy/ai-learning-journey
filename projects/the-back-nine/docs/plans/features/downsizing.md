# Downsizing or moving

> **WHAT IS LEFT (cloud session, 2026-12-28; delete this block when done).** `ready/downsize-1` landed. `ready/downsize-2` holds the housing costs. The loan half below is built on branch `wt-downsize-u3`,
> on top of it, with its own tests passing. Before `ready/downsize-3`:
> 1. Rebase on main once `ready/downsize-2` has landed. Solver 43 and the saved shape are numbered against main as it was: renumber if either is taken.
> 2. `node scripts/record-dev-solve.mjs`, alone; a good diff is the date and `solverCodeVersion`.
> 3. One fresh reader of the loan half. Ask it for: a dollar paid twice or never, a page that still says savings pay the loan, and a what-if that moves the sale and changes the loan.
> 4. The unit files it reaches, the whole suite in shards, lint, the e2e typecheck, build, the fit arms `-g homesale` and `-g mortgage`, `pnpm doc:reanchor <main> --apply` and `pnpm verify:doc-stats`.
> 5. Pictures at 1440x731@2 and 390x844 on `?seed=homesale` with a mortgage added and its early payoff in the sale's year: the sale's drawer, the loan's drawer, Cash Flows, Net Worth in a future that
>    runs out first.
> 6. Squash the `wip` commits. Every `intakeMap` commit says `engine identity: predicts none`: no seed holds a sale and a payoff in one year.

**What it does.** One drawer holds a move: the home sale's. Beside the price, the money left to invest and the next home, it takes what each home costs a year. Moving the sale, or leaving it
out of a what-if, takes the costs and the loan's early payoff along. Built from the tower's brief for lane `downsize`, 2026-12-28.

## Housing costs on the sale (built, saved shape 50)

- **Saved** as two ordinary yearly purchases with `saleId` and `saleSide` (`before`, `after`), so every page that reads a purchase reads them. This home's runs from the plan's first year
  through the year of the sale, whose money comes at that year's end. The next one's starts the year after. A side typed as $0 has no record and reopens as 0. One box beside a blank is refused.
- **One helper a change** (`src/intake/saleCosts.ts`), for Profile's Save and Delete, the what-if's arm and Apply.
- **No sale:** the next home's cost goes, and this home's goes on with no last year. It left his expenses when he typed it, so without it the plan would hold no home cost at all.
- **A sale that happened** (closed, or its year is behind the plan): Delete leaves both costs in their years, and every loan alone. A cost that stays keeps its link, so it still reads as a home’s cost.
- **Loans.** A loan whose early payoff year is the sale's year is the sale's. It moves with the sale, waits while another open sale shares that year, loses its early payoff where its own payments
  end it first, and goes back to its own payments with no sale. The drawer, the tray and Delete each say so. A sale answered closed moves no loan: the drawer asks him to delete one it paid off.
- **A cost whose sale is gone** opens in the purchase drawer. The codec never asks whether the sale exists.
- **Snapshot's month of expenses** counts a cost typed on a sale. Any other purchase stays a note.

## The sale pays off the loan (built; solver version 43, no pricing row)

It fixes an answer that was too careful, never too good. Intake only: the yearly loop is untouched.

- **One helper** (`salePaidLoans`) finds, for each open home sale in list order, the loans whose early payoff falls in its year, and takes each from the money kept, up to all of it. The sale's cash
  and the year's loan payments both read it, so a dollar is paid once. A rest under half a cent is 0. What the sale can't cover is charged as before: income first, then savings.
- **Measured** on a made-up retired couple, a $300,000 loan at 6% and $600,000 kept, 2,000 futures: with $420,000 saved, 17.9 in 100 lasted before and all of them after; with $700,000, 96.8 and all.
- **A future that ran out in or before the sale's year** never got the money. Net Worth and Estate hold the loan as not known from then on, never $0 beside a home still owned. The later years'
  loan figures leave that payoff out.
- **Every page that names the payoff reads the helper:** Guardrails' one-year costs, Snapshot, Cash Flows' notes, the money picture, the late-money line, the sale's and the loan's drawers, and the
  tray. "Kept to invest" shows what is left after the loan.

## Left out, on purpose

A home in another state, a rented or once-second home, partial exclusions, the next home's property tax as a deduction, costs part by part, an own yearly rise on these costs, and a new sale made
in the tray. Two sales in different years: the first one's next-home cost runs on past the second sale, so housing counts twice (too careful, rare). The care card's "Stop your retirement
expenses" does not stop these costs (too careful; its help says purchases go on).
