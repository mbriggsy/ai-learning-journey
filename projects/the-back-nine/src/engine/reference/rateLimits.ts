/**
 * The most and the least the household may enter as its own average yearly growth and inflation (Settings → Return
 * assumptions): what the committed history holds. Source: Aswath Damodaran, "Historical Returns on Stocks, Bonds and Bills"
 * (histretSP.xls, NYU Stern), the committed 1928-1995 excerpt (`damodaranSeries.ts`, its header holds the file's hash):
 * S&P 500 with dividends, the 10-year US Treasury, and consumer prices.
 *
 * HOW EACH IS WORKED OUT: every run of consecutive years on file, the plain average of its single years (the engine's mean is
 * that average, never the compound one), then the highest and the lowest of them. `rateLimits.test.ts` works each one out
 * again from the committed snapshot. Rounded INTO the range at a tenth of a percent, so a limit never passes what the file
 * does not hold.
 *
 * GROWTH IS JUDGED AFTER INFLATION, year by year ((1 + return) / (1 + inflation) - 1): that is the figure that moves an
 * answer. Before inflation, bonds' best 30 years (8%, beside prices rising 5.4%) would let 8% pass beside prices rising 3%:
 * nearly 5% after inflation, which no 30 years on file came near.
 *
 * STOCKS' LOWEST IS THE WORST 20 YEARS, not the worst 30. The worst 30 averaged 5.5% after inflation, above B9's own 5%
 * (`productionMarket`) and above the 7% before inflation people quote. A low figure is the cautious side, so it gets the
 * room.
 *
 * The file stops at 1995. No cash limits: the excerpt holds no Treasury bills.
 */
export interface RateLimit {
  /** The limit, a fraction a year: `averaged`, rounded into the range. */
  readonly rate: number
  /** What those years averaged, a fraction to four decimals: the figure a refusal quotes as history's. */
  readonly averaged: number
  /** The first and last of the years it averages. */
  readonly from: number
  readonly to: number
}
export interface RateLimits {
  readonly lowest: RateLimit
  readonly highest: RateLimit
}

export const RATE_LIMITS: Readonly<Record<'stock' | 'bond' | 'inflation', RateLimits>> = {
  /** After inflation. */
  stock: { lowest: { rate: 0.023, averaged: 0.0221, from: 1962, to: 1981 }, highest: { rate: 0.123, averaged: 0.1232, from: 1932, to: 1961 } },
  /** After inflation. */
  bond: { lowest: { rate: -0.012, averaged: -0.0127, from: 1940, to: 1969 }, highest: { rate: 0.026, averaged: 0.0268, from: 1966, to: 1995 } },
  inflation: { lowest: { rate: 0.019, averaged: 0.0181, from: 1928, to: 1957 }, highest: { rate: 0.054, averaged: 0.0543, from: 1966, to: 1995 } },
}
