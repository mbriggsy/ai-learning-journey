# Cash earns a cash return: the record

Built 2026-12-23 on branch `wt-lane-cash`, on Briggsy's ruling the same day: "let's do A" (the plan he has switches by itself, and
B9 shows his date before and after). Closes the register's *Money the household says is in cash is grown and swung like bonds*.

## What the household gets

Money in cash grows about 0.7% a year after inflation, the same in every year and every future. It was grown and swung as bonds: 1%
a year on average, with swings of about 6%. Stocks and bonds are as they were. A plan with no cash keeps its answer to the byte.

Investment → Asset Allocation shows the answer with cash grown as bonds beside the one now: two dates while someone works, two
counts once everyone is retired. One line above Snapshot points there.

## The figure

`cashRealReturn` (`src/engine/reference/methodology.ts`), 0.68%, `methodology-substrate`. The source: the 2027 federal budget,
Analytical Perspectives, Table 1-2, which prints 91-day Treasury bills beside CPI-U for three forecasters. Last printed year:

| Forecaster | Bills | Prices | After inflation |
|---|---|---|---|
| CBO, 2035 | 3.0% | 2.3% | 0.68% |
| Blue Chip, 2036 | 3.0% | 2.2% | 0.78% |
| The Administration, 2036 | 3.1% | 2.2% | 0.88% |

The lowest is used, rounded down. Two limits. CBO's figures for 2029 to 2035 are from its January 2025 report. And the low end rests
on one rounding step: CBO's prices print 2.2% in every year from 2027 to 2034.

## The engine

- `SimulationParams.cash`, presence-keyed: the return, the share today, and the share by year exactly where the stock share has one.
  `intakeMap.cashInRun` writes it off `blendedMix`, so a fund's own cash counts, as the page shows it.
- `simulate.withCash` blends it into the return of everything that is not stocks, after the draw, where each year's bond return is
  formed and in the steady market. Every reader downstream (both yearly loops, the styles, an inherited IRA) is unchanged.
- Lower returns and higher inflation on Stress Test move cash by the bonds' own formulas. A market drop leaves it alone.
- What it leaves out: a year when prices jump, and a bank that pays less than Treasury bills. The page says both.

## The before and after (`src/ui/workbench/cashBefore.ts`)

- "Before" is the committed answer's own run with the `cash` key taken off: same seed, same futures, never saved.
- Shown where the run holds 1% or more in cash in some year. Read off the run, not the ring: a mix that shifts into cash later
  counts, and a target-date fund's own half a percent does not.
- Someone working: `memoryModel.searchDateBeside`, a full date search on the epoch in use, so it never stops the plan's own search
  and any recompute stops it. It is asked for only while the page is open, and kept for the session.
- The count is the one the home page shows: with the spending style, where the plan has one.
- The Snapshot line (`staleLines.cashLine`) is its own commit. Take it out once he has seen both dates.

## Forks taken

- The page's "Grows like" column went: each part now grows as itself, so it repeated the column beside it.
- A saved recommendation says B9 can't tell whether the numbers changed too, where the method did (main's own `inputs-unknown` cause). The
  record holds one opaque fingerprint.
- Settings' measured spending-style figures ("about 0.4% a year at 60% stocks") stay. By hand, a tenth of the savings moved from
  bonds to cash changes that gap by less than 0.01 points.

## Proof

Measured on the same futures: 2,000 retired, 16,000 at each stop year while someone works. The whole table is the commit on
`ready/lane-cash-measure`.

Measured again on 2026-12-24 on the code that ships it (ledger 33, solver 38; the age on January 1 and the spousal part are in both
sides). Made-up couples at 55% stocks, the cash taken out of the bonds, 16,000 futures, odds in 100:

| Plan | Cash grown as bonds | 0% | 7% | 20% | 40% |
|---|---|---|---|---|---|
| Retired, on track or nearly | 85.41 | 85.41 | 85.46 | 85.49 | 85.22 |
| Retired, off the line | 66.14 | 66.14 | 66.06 | 65.89 | 65.34 |
| Retired, off the line, line by line | 67.67 | 67.67 | 67.59 | 67.29 | 66.84 |
| Working: the date, years from the plan's first | 9 | 9 | 9 | 9 | 9 |
| Working: stopping at once | 28.9 | 28.9 | 28.4 | 27.9 | 27.0 |
| Working: stopping at the date | 85.6 | 85.6 | 85.7 | 85.8 | 85.4 |
| Working, a second couple: the date | 8 | 8 | 8 | 8 | 8 |
| The second couple: stopping at once | 11.0 | 11.0 | 10.8 | 10.5 | 10.0 |
| The second couple: stopping at the date | 86.2 | 86.2 | 86.3 | 86.5 | 86.1 |

The lines below were measured before the 2027 figures.

- 37 retired seeds, 7% to 20% in cash: the odds move by 0.4 points or less, either way, and no "N of 10" count changes.
- Working seeds with 5% in cash: at most 0.24 points at any stop year. `dateguardrails` and `datefloorceiling` sit on the line, and
  their date as entered comes a year earlier; with their style it holds.
- Made-up couples: at 30% in cash the date holds. At 60% it comes a year earlier (7th year to 6th from the plan's first), and the odds
  of stopping at once fall (41.3 to 37.1 in 100). The missing swing brings the date in; the lower return pulls the other way.
- A target-date fund's own cash: 0.03 points or less at any stop year, and no date moves.
- The before-and-after search: 87 seconds alone on a 4-core cloud machine.
- `simulate()` against its parent, six runs a side in turn, medians: 1.33 s and 1.22 s (retired), 2.33 s and 2.31 s (someone working). Flat.
- The math tests are years worked by hand in three parts (`cashShare.test.ts`).
- Two tests tuned to one figure were measured again: `solvePayloadIdentity.health` moved from 96 to 144 futures, and
  `allInWitnessHl50` pins each seed's own crown, because its second seed no longer ties at any nearby spending.
