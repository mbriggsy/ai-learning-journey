# Downsizing or moving

**What it does.** One drawer holds a move: the home sale's. Beside the price, the money left to invest and the next home, it takes what each home costs a year. Moving the sale, or leaving it
out of a what-if, takes the costs and the loan's early payoff along. Built from the tower's brief for lane `downsize`, 2026-12-28.

## Housing costs on the sale (built, saved shape 51)

- **Saved** as two ordinary yearly purchases with `saleId` and `saleSide` (`before`, `after`), so every page that reads a purchase reads them. This home's runs from the plan's first year
  through the year of the sale, whose money comes at that year's end. The next one's starts the year after. A side typed as $0 has no record and reopens as 0. One box beside a blank is refused.
- **One helper a change** (`src/intake/saleCosts.ts`), for Profile's Save and Delete, the what-if's arm and Apply.
- **No sale:** the next home's cost goes, and this home's goes on with no last year. It left his expenses when he typed it, so without it the plan would hold no home cost at all.
- **A sale that happened** (closed, or its year is behind the plan): Delete leaves both costs in their years, and every loan alone. A cost that stays keeps its link, so it still reads as a home’s cost.
- **Loans.** A loan whose early payoff year is the sale's year is the sale's. It moves with the sale, waits while another open sale shares that year, loses its early payoff where its own payments
  end it first, and goes back to its own payments with no sale. The drawer, the tray and Delete each say so. A sale answered closed moves no loan: the drawer asks him to delete one it paid off.
- **A cost whose sale is gone** opens in the purchase drawer. The codec never asks whether the sale exists.
- **Snapshot's month of expenses** counts a cost typed on a sale, and any other purchase that comes every year. One paid once is a note with its price.

## The sale pays off the loan (built; solver version 43, no pricing row)

It fixes an answer that was too careful, never too good. Intake only: the yearly loop is untouched.

- **One helper** (`salePaidLoans`) finds, for each open home sale in list order, the loans whose early payoff falls in its year, and takes each from the money kept, up to all of it. The sale closes at its year's end, so that year's own payments are charged as usual and the sale pays what is left after them. The sale's cash
  and the year's loan payments both read it, so a dollar is paid once. A rest under half a cent is 0. What the sale can't cover is charged as before: income first, then savings.
- **Measured** on a made-up retired couple, a $300,000 loan at 6% and $600,000 kept, 2,000 futures: with $420,000 saved, 17.9 in 100 lasted before and all of them after; with $700,000, 96.8 and all.
- **A future that ran out in or before the sale's year** never got the money. Net Worth and Estate hold the loan as not known from then on, never $0 beside a home still owned. The later years'
  loan figures leave that payoff out.
- **Every page that names the payoff reads the helper:** Guardrails' one-year costs, Snapshot, Cash Flows' notes, the money picture, the late-money line, the sale's and the loan's drawers, and the
  tray. "Kept to invest" shows what is left after the loan.

## What the sale can't take along, and a sale the plan has moved past (built)

- **Entered apart from the sale:** a one-off purchase in the sale's year, a loan that starts with it, spending lines and yearly purchases with their own years (`saleLeavesBehind`). Nothing says they
  are the move's, so B9 leaves them alone and says so: the tray names each and which way it leans, and Apply, Delete and a new year in the drawer say they stay.
- **A sale whose year is behind the plan:** its drawer says only its two ways on. Delete's note says where the next home goes and which loan the sale may have paid.
- **A loan whose early payoff year the plan has passed** is charged nothing, so the move asks whether it was paid. The setup that moves by itself, and the sale's drawer, say B9 counts it as paid.

**The four choices, side by side** (2026-12-28; futures of 100 where the money lasts; 2,000 futures). A made-up couple: a $700,000 home sold in 2031, a $400,000 next home, $300,000 owed at 6%,
yearly costs of $24,000, then $14,000. Before, the costs were yearly purchases; now they are typed on the sale. "By hand" enters that life with no sale lever at all.

| Couple | Choice | The build before, and the main before this | Now | By hand |
|---|---|---|---|---|
| Retired, $1,680,000 saved | Sell in 2031 | 78.1 | 81.7 | |
| | Sell in 2034 | 76.6 | 76.9 | 76.9 |
| | Don't sell | 50.8 | 41.9 | 41.9 |
| | Delete the sale | 50.8 | 41.9 | 41.9 |
| Working to 2031, $1,540,000 saved | Sell in 2031 | 66.5 | 68.4 | |
| | Sell in 2034 | 65.3 | 65.1 | 65.1 |
| | Don't sell | 51.0 | 44.6 | 44.6 |
| | Delete the sale | 51.0 | 44.6 | 44.6 |

## Left out, on purpose

A home in another state, a rented or once-second home, partial exclusions, the next home's property tax as a deduction, costs part by part, an own yearly rise on these costs, and a new sale made
in the tray. Two sales in different years: the first one's next-home cost runs on past the second sale, so housing counts twice (too careful, rare). The care card's "Stop your retirement
expenses" does not stop these costs (too careful; its help says purchases go on).
