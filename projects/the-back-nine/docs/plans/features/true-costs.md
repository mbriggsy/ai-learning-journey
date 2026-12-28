# True costs: the record

Built 2026-12-28 on branch `wt-true-costs`, on the tower's brief. Three Tier 0 entries of the register, each of which read too good. Saved shape 50
holds two optional answers. A plan that gives neither keeps its answer to the byte.

## 1. What investing costs comes off growth

One figure for the household: what the funds and any adviser cost, a percent of what is invested a year (`investingCostPct`, 0 to 3, two decimals).

- **One reader:** `marketFor` (`src/intake/ownRates.ts`), the market of every run. Each growth average, his or B9's, becomes
  (1 + average after inflation) x (1 - cost) - 1. Blank and 0 return the very market object there was. The swings, inflation and cash stay.
- **Before or after costs?** A run, and any words about a run, read the averages after costs. The limits on what he types, and "B9's own figure", are before
  them (`marketBeforeCosts`): the history behind them paid none.
- **Asked** in Settings → Return Assumptions' drawer, under the three rates. Profile → Net Worth asks for it in one line under the accounts while it is
  blank, never in setup. A typed 0 is an answer: it is kept, and the line goes.
- **Said:** Settings shows each average before and after, and on a blank that the answer can look better than it is. Every page that names his own
  rates says the cost comes off, with no percent beside the odds. The rough, strong, crash and flat markets and Stress Test's two market
  stresses say their averages are after it.

Measured (odds; `daterising`: years to the full-plan date, quick search):

| Seed | none | 0.10% | 0.30% | 1.00% |
|---|---|---|---|---|
| `retired` | 86.35% | 85.60% | 83.85% | 76.85% |
| `borderline` | 68.15% | 67.00% | 64.95% | 56.20% |
| `daterising` | 7 | 8 | 8 | 9 |

**What it leaves out.**
- **An adviser's percentage on cash** (too good; the drawer says so). A money fund's yield is quoted after its cost, so cash pays none here. At 20% cash and
  a 1% adviser that is about 0.2% of savings a year.
- **The year of a stress's market drop:** stocks are set to a return of 0 before inflation that year, so they pay no cost in it (slightly too good, on the stress alone).
- **The flat market** is flat after costs by its own definition, so its table does not move. Its caption says so.
- **A cost for each account.** One figure stands for all of them; B9 has one market draw.

## 2. A traditional IRA deposit he does not deduct

`depositDeducted` on the account, asked in its Deposits section once a worker's traditional IRA takes a deposit, today or from a later year. "No" keeps the deposit
and stops the subtraction from taxed pay. A part is "No", the cautious side.

- **The engine:** `PersonContributionStreams.pretaxNotDeducted`, the part of `pretax` that stays in taxed pay, inside it and never beside it. One reader,
  `deductedDepositsOf` (`src/engine/pretaxPremium.ts`), for the year's tax and the solver's year frame. Federal tax, the 3.8% tax, North Carolina, the marketplace
  discount's income and Medicare's income all follow. Pennsylvania never let the deposit off, so it moves $0. Payroll tax and the deposit do not move.
- **Unanswered** is read as deducted. The drawer, the Savings card and Settings' working-year tax row each say so, and only while one is unanswered.
- **By hand:** $7,000 at 12% is $840 a year; in North Carolina, $279.30 more.

**What it leaves out.** A household's own answer stands in for the law's phase-out by income. A worker whose pay is less than the deposit still gets no deduction
against the other one's pay (gloomy). And money put in after tax is taxed again when it comes out (gloomy; the register's *After-tax money put into a traditional IRA is
taxed a second time…*): the answer "No" says so.

## 3. The catch-up that must be Roth

Words alone: no run reads it, and B9 moves no deposit.

- **The law:** from 2026, someone whose Social Security wages from the employer were over a line last year makes every catch-up deposit as Roth. The line is $150,000 for
  2026 (IRS Notice 2025-67) and $155,000 for 2027 (Notice 2026-66), in the limits table with their quotes.
- **`rothCatchUpOf`** (`src/intake/rothCatchUp.ts`): a first year B9 has the law's own figures for (2026 and 2027), 50 or over by its end, pay less premiums taken
  before tax over the line, and pre-tax deposits at work, all accounts together, past the base limit. The part past it must be Roth, up to the catch-up at that age and
  less the Roth already in it. What is past the whole limit can't go in at all.
- **Said** under the deposit as it is typed, in the order the limit allows: lower the pre-tax deposits to the base limit, then add a Roth 401(k) with a $0 balance on Net
  Worth, or raise the one he has. B9 asks neither last year's pay nor the employer, so the line says "if", names both years and speaks of "an employee". The Savings
  card has a short note.
- **The second step is said again** only once the deposit comes down to where the first one puts it, and with an "if". Any other cut is a cut, and orders nothing.
- **The law alone, with no steps,** beside a dated change to a deposit at work (a new Roth deposit would run on past it, over that year's limit or over what he means to
  save) and on a saved plan the calendar has passed (Save takes no new balance there until it moves). A dated change gets no line of its own.

A household that leaves the deposit where it is still reads too good, so Settings' sentence on it stays.

## The shape

Step 50, label only, refused under any older label. No pricing-ledger row and no solver version: `pricingVersion.ts` owes a row where a saved household's
recompute moves, and no saved plan holds either answer. `pricingWitness.test.ts` passes with no figure re-pinned.
