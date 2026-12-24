# Estate → Flowchart: who gets what when each of them passes

Built 2026-12-24 (lane-estate), from his 2026-12-23 pick of RightCapital's Estate → Flow. A view and one saved field: no engine,
no ledger row, no solver number, and no answer moves.

## What it is
Top to bottom: the first of them passes, and what the one left then has; the one left passes, and what each heir gets by their
share. `src/ui/screens/estate/estateView.ts` composes it and `Flowchart.tsx` draws it. The heirs are one card and drawer on
Profile → Family (`drawers/heirsFields.ts`), saved as `heirs` at schema version 44.

## The rules it keeps
- **One future, never a median:** your plan's own rows in the steady market, or the rough one by a pick. One future's parts add
  up. The page never prints odds and never says "after taxes".
- **The year** is the end of the last year each of them is alive. Savings, homes and loans are `netWorthYears`' for that year.
  Each kind of account is rounded down and the dollars left over go to the largest, so a box's lines add to its total. The heirs'
  split gives its left over dollars out in list order.
- **No arrow from one total to the next:** a sentence between the steps says what those years do.
- **"Not known", never a false $0:** money still shut until 59½ when the rest ran out blanks every later year here
  (`netWorthYears` writes $0 from the next year on); a loan nobody can know blanks the total.
- **A loan comes off only where every home is counted.** With no home entered, or a home sold and its next one not answered, it
  is said in dollars. Below $0 the heirs get $0.
- **An inherited IRA marked "someone else"** has a box of its own at its holder's step, out of the total; where both pass in one
  year, either one's does.
- **Life insurance** pays at the end of the year after the first death: step one adds it from that next row, with its year. It
  pays nothing at the second.
- **The tax lines** (read against IRS Publications 590-B and 969): a person pays income tax on pre-tax and HSA money and a
  charity pays none (B9 asks for no after-tax money in an IRA, so it says "takes it that"); Roth, none once it is five years old; Taxable, none on growth before the second death. No year
  limit on withdrawals is stated, because it differs by heir.
- **Shares** are whole hundredths of a percent (`src/shared/heirs.ts`): every heir has one and they add to exactly 100, or none has
  and they are equal. B9 never changes a share by itself.
- **No run, no stale mark:** the page reads the live plan's heirs, and `withoutUnread` (`src/intake/heirs.ts`) takes them off the
  two run keys that hash a whole draft. The card is never "still needed" and first-run setup leaves it out.

## Not built
Trusts, estate and inheritance tax, a form per account, the other order of deaths, what each heir is to him (the register's
Pennsylvania entry).
