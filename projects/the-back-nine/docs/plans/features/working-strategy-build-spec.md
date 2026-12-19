---
title: "The withdrawal strategy for a working couple (the finish plan's step 7)"
doc-type: plan
status: building (Briggsy's go, 2026-12-18)
created: 2026-12-18
---

# The withdrawal strategy for a working couple

Step 7 of [the finish plan](../finish-plan.md). His goals: 60 to 65, keep taxable income low enough to get help with health
insurance; 65 to 75, get ahead of required withdrawals if they would be a problem; throughout, the least tax overall.

## What he gets

On Tax → Tax Strategies, with someone still working, the Find button works. It answers three things:

1. **Which accounts to draw from**, in which order.
2. **When to move money to a Roth, and how much a year.** Nothing while everyone still works. It starts either when the first of
   them stops, or once both are 65, and ends when required withdrawals begin.
3. **What that does:** the odds before and after, the taxes and health premiums over their lifetimes, what is left after
   the heirs' tax, and whether the stop date moves.

The pick shows on Snapshot and as "Recommended" on Probability, and Apply writes it to the plan, as for a retired couple.

## What was measured (2026-12-18)

Six made-up couples with someone still working, about 310 plans each at 4,000 futures, then the best of each kind again at
16,000. Figures are the middle future's, in today's dollars. "Simple" is the design above.

| Couple (pre-tax / brokerage / spending a year) | Odds: today → simple | Taxes and premiums saved | More left after heirs' tax | Health premiums |
|---|---|---|---|---|
| $1.5M / $0.7M / $120,000 | 85.2 → 87.5 | $77,000 | $229,000 | $216,000 → $143,000 |
| $1.7M / $1.0M / $96,000 | 95.1 → 95.3 | $115,000 | $220,000 | $156,000 → $83,000 |
| $3.0M / $1.0M / $110,000 | 95.8 → 96.1 | $181,000 | $327,000 | $169,000 → $70,000 |
| $3.1M / $1.1M / $228,000 | 85.1 → 85.9 | $155,000 | $142,000 | no change |
| $3.3M / $0.9M / $160,000 | 86.1 → 86.6 | $14,000 | $60,000 | $216,000 → $201,000 |
| $0.9M / $0.06M / $105,000 | 53.1 → 53.6 | $18,000 | $24,000 | no change |

The last couple has no date in its window. This table stopped its work in year 5. The app uses the window's last year, 2036:
there the pick's odds go from 78.6 to 78.8 and it saves about $10,000 (the app's own search, 2026-12-19).

**A date for the essentials alone counts as no date here** (2026-12-19, the fresh reader's find). The strategy spends the full
budget, so it is worked out at the window's last year. Worked out at the essentials' date, one couple's pick gained 0.9 points
in a year the full budget can't reach and lost 1.7 points in the last one it might.

Three answers came out of it:

- **One Roth window is enough.** A plan that changes its Roth rule and its withdrawal order at 65 saved at most $21,000 more on
  five of the six, and $83,000 on the couple spending $228,000 a year, with slightly lower odds. His 60-to-65 and 65-to-75 ideas
  fit in one window that waits until both are 65, and on three couples that window won.
- **The stop date does not move.** The full date search ran on each couple's plan as entered and on its best picks, and each
  couple's answer stayed the same (one has no date in the window either way). So the search runs at the date he already has, and
  the dates run once more to check the winner.
- **Odds and tax pull apart only slightly.** Ranking on odds alone gives up real money for almost nothing (next section).

## The rule for "best" (ruled by Briggsy, 2026-12-18)

Today's rule, for retired couples, never trades any odds for money. For a working couple: **take the
cheapest plan whose odds are within a quarter of a point of the best.** That is at most 1 future in 400.

- Against the odds-only rule on the same plans, it saved between $1,000 and $102,000 in taxes and premiums on five couples, and
  changed nothing on the sixth.
- It left about as much or more after the heirs' tax on every couple (from $8,000 less to $65,000 more).
- Every pick still had better odds than the plan as entered.
- Past half a point it turns bad: on the $3.3M couple the cheapest plan within a point saved $249,000 in tax and left less.

The page prints both counts and never says a cheaper plan is just as safe.

## The build, in order

Nothing here changes the save file or the engine's year-by-year math.

| Unit | What | Where |
|---|---|---|
| U1 | The search's request takes a stop year, read off the answer; "is this result still current" reads it too. Dark. | `src/intake/solveDispatch.ts` (`buildSolveRequest`), `src/store/memoryModel.ts` (`dispatchSolve`), the run fingerprint |
| U2 | The plans it tries for a working couple: Roth windows that start at the first stop or once both are 65, with amounts sized on those years. The yearly income it sizes on counts pay, and Medicare from when cover through work ends. | `src/engine/solver/solveAnchor.ts`, `candidates.ts` |
| U3 | The rule above, on this route alone, with the engine's existing tolerance setting. Hand-worked checks on a working couple. The solver's version moves. | `solveDispatch.ts`, `src/engine/solver/` |
| U4 | The winner's dates run once more. If the date moves, the page says so before Apply. | `memoryModel.ts`, `src/engine/dateSearch.ts` |
| U5 | The screens: Find and the Winner card on Tax Strategies, Snapshot's card, Probability's Recommended. `taxStratWorkingRoute` goes in this commit. | `strategiesView.ts`, `snapshotView.ts`, `probabilityView.ts` |
| U6 | Apply and the saved pick, with the stop year in what makes it out of date. | `IntakeApp.tsx`, `recommendationView.ts` |
| U7 | How long Find takes on his laptop, then one fresh reader. | |

**Built so far (2026-12-19, nothing on screen yet):** U1 (`27e52e712`), U2 (`e2b4699af`), the poverty-line premium
(`cc42b5282`), and U3, the rule (`d53bd39a0`). The units are landing as nine commits; the order and every settled call are in the record folder
`b9-137-step7/maps/build-order.md`.

**Size:** seven units, like step 5. Step 5 was guessed at 3 to 6 days and took about four and a half hours of session time. At double
that, it stops and goes to him with a cut.

## Traps

- **The marketplace floor.** At 100% of the poverty line the premium solve could return a wrong figure (the register's *The ACA solve
  finds no root at the 100 %-FPL line…*), and a low-income plan steers that way. Fixed and closed 2026-12-19 (solver 28): such a
  year pays the full premium and funds it.
- **Draws before 59½ carry no 10% charge in the engine** (*the early-withdrawal charge*, after version 1). His "leave retirement
  accounts alone" answer rides the search and covers it. Without that answer the pick can favour an early draw, so U5 says so.
- **Two stops:** the search never looks for a second stop year. The window starts at the first stop.
- **A spending style:** the search ranks the plan as entered, as it does for retired couples, and the page says so.
- **Print the middle future, never the average.** The richest futures pull the average up: lifetime taxes and premiums average
  $3.2M on the $3.3M couple, and the middle is $1.9M. The search ranks on the middle too (2026-12-19). As first built it ranked
  on the average, and on the couple with no date its pick cost $9,000 more than the plan today in the middle future and lost to
  its own runner-up on both figures. Ranked on the middle, the pick there costs $10,000 less than today.

## Left out of version 1

- A Roth rule and a withdrawal order that change with age (at most $83,000, above; a new save version and a change inside the
  engine's year loop).
- Filling to a line each year as a pick (it beat a fixed amount by $21,000 at most; he can still enter one himself).
- Searching every stop year against every strategy.

The probes and every result are in the record folder `b9-137-step7`.
