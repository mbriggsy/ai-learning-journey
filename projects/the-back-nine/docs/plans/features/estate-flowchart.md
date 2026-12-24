# Estate → Flowchart: who gets what when each of them passes

Status: planned 2026-12-24 (lane-estate). A view and one saved field. No engine, no ledger row, no solver number.
Every run stays as it is: `engine identity: predicts none`.

## What he gets
A page, Estate → Flowchart, read top to bottom. **Step 1:** the first of them passes, and what the one left then has.
**Step 2:** the one left passes, and what each heir gets by their share. He enters the heirs on one card, "Your heirs", under
Profile → Family. No run reads them, so no answer moves and no answer goes stale.

## The figures (one pure composer, `src/ui/screens/estate/estateView.ts`)
Inputs: your plan's own rows in the steady market (the default) or the rough one (a pick on the page), the committed answer's
draft for homes and loans, and the live draft's heirs. It calls `planHomes` and `netWorthYears` (`src/intake/netWorth.ts`) and
works out no balance of its own.
1. **Which year.** Each person's step is the end of the last year they are alive: the last row, or year after the run-out,
   where `alive[i]` is true; where the run priced no years after its run-out, the run's own `lastAge`. The figures are that
   year's `netWorthYears` entry.
2. **Savings by kind.** Taxable; pre-tax (at step 1 two lines, "Alex’s, now Sam’s" and "already Sam’s", from
   `pretaxEndByPerson`); Roth; HSA; each inherited IRA. The total is Cash Flows' whole-dollar savings. Each kind is floored and
   the leftover dollars go to the largest kind, so a box's lines add to its total.
3. **An inherited IRA marked "someone else"** is taken out of the total into a box of its own: at step 1 if the first to pass
   holds it, at step 2 if the last to pass does. Its label says who held it. It never counts in what the one left or the heirs get.
4. **Homes and loans** are `homesTotal` and `loansTotal`. A loan comes off only where the plan holds a home figure
   (`holdsHomeFigure`). Without one the page counts savings only, asks for the home (`netWorthAsk`, its door), and says in
   dollars what is still owed.
5. **Life insurance** pays at the end of the year after the first death. Step 1 adds it from that next row
   (`oneTimeInByItem` at the `lifeInsurance` item), on a line with its year. It is inside step 1's total, and inside step 2's
   savings by then. If the money ran out by that year the run leaves it out, and the page says so.
6. **Heirs.** Below $0 the heirs' total is $0 (they inherit no debt). Whole dollars are split by share in hundredths of a
   percent, leftover dollars one each in list order. Each heir's line "of it, $X from pre-tax accounts and HSAs" splits
   min(pre-tax + inherited IRA + HSA, the total) the same way, never above that heir's own total. Where loans are taken off, a
   note says B9 takes them from the other money first.
7. **Blank, never $0.** Where savings or loans are null in that year's entry, the line and the total say "Not known", with the
   reason (`netWorthHeldBlank`, `netWorthLoanBlank`, `netWorthLoansUnpaid`).

## The page
- **No arrow joins step 1's total to step 2's.** Between them one line: "Sam lives on this money from 2051 to 2058, and the
  market moves it." An arrow runs only from a person to what their own passing leaves.
- **The cases:** both pass in one year, or a one-person plan: step 2 alone. Money runs out: the lead says the year first
  (`netWorthRanOut`). No final answer: Cash Flows' own waiting words. No heirs: step 2's total, then a door to the card.
- **Above the chart:** the market picked (`marketCaption`, the "file" form of the steady line, since no odds sit on this page),
  `lifespansLine`, the stop line, the essentials-track, aged-plan and benefit-cut lines, and the spending style's scope line.
  Never the odds, and never beside Probability's bar.
- **What each kind means,** once, under step 2: pre-tax accounts and HSAs, heirs pay income tax on it; Roth, none; Taxable, none
  on its growth before the second of you passes. No year limit is said. Nothing is said about growth at the first death, and
  nothing is called "after taxes".
- **Always, under the chart:** B9 leaves out estate tax, inheritance tax and trusts. Each account goes to whoever its own form
  names, whatever is entered here. At step 1: B9 takes it that everything goes to the one left.
- **Look:** Blueprint's person heads, tiles and arrows. Up to four heirs side by side at 1440, more as rows in one box, the
  phone stacks. Every box names its kind in words.
- **Menu:** a word of its own, Estate, between Tax and Profile. If the bar wraps at 1440, the page goes last under Retirement.

## The saved field (main's next saved shape)
`heirs?: { id, name?, sharePercent? }[]` on the plan. Absent: not answered. The codec refuses an empty list, a blank name, a
repeated id, a share on some heirs and not others, a share not above 0 or with more than two decimals, and shares that don't add
to exactly 10,000 hundredths. No share means equal shares. The version floor rises in its own commit. A move to a new year keeps
the heirs as they are. A what-if never holds them.
- **No run, no stale mark:** `heirs` comes off wherever `withoutHomeWorth` is used to key a run; `historyAndNotesInert.test.ts`
  gets the field.
- **The drawer:** rows of a name (blank shows "Heir 1") and a share, add and remove. It opens on equal shares, "Make them equal"
  clears typed ones. Save refuses a part-typed list and a bad sum: "These add up to 90%. They must add up to 100%." It never
  changes a share by itself. Removing every heir saves the field as absent.
- The card is never "still needed".

## Proof
- By hand (Alex and Sam, made-up rows). 2050: Taxable 300,000; pre-tax 500,000 (Alex) and 200,000 (Sam); Roth 150,000; HSA
  20,000; home 400,000; loan 30,000; a 100,000 payout in 2051. Step 1 is 1,640,000. 2058: 120,000; 410,000; 180,000; 5,000; the
  same home; no loan. Step 2 is 1,115,000. Riley at 60% gets 669,000, 249,000 of it pre-tax or HSA; Jordan at 40% gets 446,000,
  166,000 of it. Three equal heirs get 371,667, 371,667 and 371,666.
- Every couple seed, both markets: each box's lines add to its total, the heirs add to theirs, and savings, homes and loans are
  Cash Flows' figures for that year.
- A plan with no heirs saves and runs as main does, to the byte; one planted dollar in an account is the control.
- Save, reopen, move to a new year: heirs come back whole. The codec refusals above.
- Pictures at 1440x731 and 390x844, and once in greyscale: two heirs, seven, none, no home, money run out, the drawer refused.

## Build order
1. The saved field, its codec, the inert strips, tests, the shape number. 2. The version floor, alone. 3. The card and drawer.
4. The composer and its tests. 5. The page, route, menu and Shell wiring. 6. Docs: the map's section 8 and the reference's 1.2
and 2.22 (his pick replaces "out" for the flowchart alone), and one line in the Pennsylvania entry saying where heirs are saved.
