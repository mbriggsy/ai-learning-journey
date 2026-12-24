# Your own growth and inflation rates: the record

Built 2026-12-24 (lane `lane-rates`), on Briggsy's menu pick. It closes the register's *The market-moments editor (returns +
inflation)*.

## What the household gets

Settings → Return assumptions opens a drawer with three boxes: what stocks and bonds earn in an average year, and inflation. A
blank box keeps B9's figure. The date, the odds, the yearly tables, the recommendation, Stress Test and every what-if use what he
enters. A plan with no rate of its own builds the run it always built, to the byte.

## How it works

- **One reader:** `src/intake/ownRates.ts`. `marketFor(draft)` is the market of every run. No other file under `src/intake`,
  `src/ui`, `src/budget` or `src/store` imports `productionMarket` (`ownRates.test.ts`).
- **Before inflation in, after it out:** (1 + entered) ÷ (1 + inflation) − 1, to ten decimals. B9's own 8.15% and 4.03%, entered
  beside 3%, give the engine's 0.05 and 0.01 to the last bit. "Average" is the plain average of single years.
- **Growth with inflation blank** takes off 3%, the higher of B9's two figures. **Inflation with growth blank** leaves B9's growth
  after inflation as it is.
- **One inflation box sets both of B9's figures.** The market's own (3%: income with no raise, a stress's returns) and the price
  path (about 2.4%: tax lines fixed in dollars, loans, a home sale's fixed figures). So **entering 3% is not the same as a blank
  box**: the tax lines then lose value at 3%, not 2.4%, which is harsher. The drawer says B9 has two figures.
- **The price path:** `SimulationParams.inflationRate` → `PriceShift.rate`, for every calendar year after the frame's first (the
  plan's first year, or 2026 for an older plan). A stress's points go on top. `priceShiftFor` takes the rate as a required
  argument. **A bare `0` is still a legal frame**, so typecheck can't list a reader that passes one: grep for it.
- **A line that rises at its own rate** keeps that rate under a stress, and is divided by his prices (`withoutPoints`).
- **A page that holds only a run** reads its frame through `priceFrameOfMeta(meta)`, never the live draft.
- **What stays B9's:** the swings, cash's 0.68% after inflation, how much faster than prices health and long-term care costs rise,
  the 2027 marketplace and Part B steps, and the yields that estimate interest and dividends.
- **Which way the health steps lean:** the prices printed for 2027 come into today's dollars at B9's 2.4%, while the 2027 tax lines
  come in at his rate. With his inflation under about 2.4%, health costs sit a little low (the rosy side): at 1.9%, Part B's $209.40
  for 2027 counts as $208.36. Over 2.4% they sit high. The higher-inflation stress has always worked this way.
- **The tax solve** is proven at 1% inflation alone, and at 6% with the 3-point stress and 20% higher taxes on it.

## The limits (`src/engine/reference/rateLimits.ts`)

From the committed 1928-1995 excerpt of Damodaran's file, recounted by `rateLimits.test.ts` from the snapshot.

| Box | Lowest | Highest |
|---|---|---|
| Stocks, after inflation | 2.3% (the worst 20 years: 1962 to 1981) | 12.3% (the best 30: 1932 to 1961) |
| Bonds, after inflation | −1.2% (the worst 30: 1940 to 1969) | 2.6% (the best 30: 1966 to 1995) |
| Inflation | 1.9% (the slowest 30: 1928 to 1957) | 5.4% (the fastest 30: 1966 to 1995) |

- **Growth is judged after inflation.** Before it, 8% on bonds beside 3% inflation would pass: nearly 5% after inflation, which no 30
  years on file came near.
- **Stocks' lowest is the worst 20 years, not the worst 30.** The worst 30 averaged 5.5%, which would refuse B9's own 5% and the 7%
  before inflation that people quote. A low figure is the cautious side.
- **The file stops at 1995, and there is no cash box:** the excerpt holds no Treasury bills, and the build machine could not reach
  the source (its network settings block the host). To add both, extend the excerpt from the same file, `histretSP.xls`.

## Said on the pages

`ownRatesLineOf` names each figure that is his on Snapshot, Confidence, Tax Strategies' recommendation and the Settings row. The
rough, strong and crash markets' captions say his growth moves them too, since each is measured against an average year. The
recommendation's note that some figures are B9's own estimates stays: the swings still are.
