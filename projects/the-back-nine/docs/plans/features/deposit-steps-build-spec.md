# Deposits that step up or stop: the record (lane savesteps, built 2026-12-24)

On an account's deposits he can say "from 2030, $X a year": more, less, or $0, several times. His date, his odds and the yearly tables follow. It amends R31.
RightCapital gives each savings item a start and an end. In B9 an account and its deposits are one record, so the dated changes sit on the account.

## How it works
- **Saved** (shape 45, label only): `EnteredAccount.depositSteps`, each change with its calendar year and its whole figures in today's dollars, never an amount added.
  An employer figure left out of a change means none from that year, never "as before".
- **One reader**, `src/shared/depositSteps.ts`. Every place that needs one year's deposit asks it, so a change equal to today's figures builds the same run to the bit, and a blank plan the run it always did.
- **The engine is untouched in its yearly loop.** It already took deposits year by year; intake fills the lists. The tax on pay, the marketplace discount, the pay check, the cut at the stop and the
  saved left over all follow.
- **The legal limit is judged in each change's own year,** at that year's age, over all of that person's accounts of the kind, with the run's own limits. They are in today's dollars, so an IRA's
  later limit is under today's print ($8,600 reads $8,398): the drawer prints the year's limit under the row, before he types.
- **The plan's move to a later year** makes the last change reached today's deposit, and the balances drawer names the account. A kept what-if whose own deposit held only until that change loses it, and the balances drawer names the what-if.
- **The money picture** names a year by the way that person's own deposits move. Up can make a year short, down can't. Money moved out of pre-tax at no higher total is a third reason, said only where
  the tax it adds is more than the deposits it saves: without it, B9 blamed such a year on prices. An HSA counts with the rest there, since B9 takes no HSA deposit off pay.

## Picks
- **The match on a lower deposit is asked, never carried.** On a rise its box opens with the figure before.
- **A rise the pay can't cover is taken, not refused.** Savings pay what is missing. The drawer says which working years come up short, the worst of them, and that savings pay. It reads the
  money picture's own years, and says nothing where the picture is not known. The picture ends at the first stop, so where one of them works on the drawer says so.
- **Freed money counts as spent,** unless it covers a short year or the plan saves its left over from pay, and the drawer says so. A saved-or-spent answer is its own build (the register's *A deposits what-if counts the money no longer deposited as spent…*).
- **The tray's deposit changes the years before the first change.** The plan's changes stay, since dropping a planned stop would be the rosy side. No lever for the changes themselves.

## Not here
Pay that changes (built 2026-12-29, [its record](pay-steps-build-spec.md): deposits don't follow it), a yearly escalation, "% of pay", "Max".

## Proof
`src/intake/__tests__/depositSteps.test.ts` (by hand, from the printed limits and tax table), `src/ui/screens/retirement/__tests__/depositStepRuns.test.ts` (the yearly rows), the drawer's in `accountFields.test.tsx`,
the move in `setupDraft.test.ts`, the shape in `scenarioCodec.test.ts`.
