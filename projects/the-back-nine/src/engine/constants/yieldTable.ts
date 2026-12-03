/**
 * The estimate's yield table (the yearly yield build, `docs/plans/features/yearly-yield-build-spec.md`, KTD3; R6): for
 * each sleeve of the household's mix (stocks, bonds, cash), what one broad fund paid in its trailing twelve months, and
 * what share of that payout was qualified dividends and capital-gain distributions. A taxable account with no typed
 * 1099 (and every dollar the run itself moves into taxable money) reads its yearly yield from this table times the
 * household's own stock, bond and cash shares (`src/intake/taxableYield.ts`, the one producer).
 *
 * A MARKET SNAPSHOT, NOT LAW. It sits outside `tax.*` on purpose (the council, `wf_e918a1c7-bf0`): the tax tables' values
 * feed the tax vintage digest, and a fund's payout is no statute. Each entry is `directionalUntilPinned: true` with
 * `directionalKind: 'methodology-substrate'`: no dated event will ever "pin" a market snapshot, so it ships disclosed and
 * never blocks a household's oracle token (`types.ts`). Flipping the flag to clear a gate is laundering.
 *
 * HOW EACH FIGURE IS MEASURED (KTD3), the way a 1099 measures it: the fund's own distribution history over the trailing
 * twelve months by RECORD date (12/02/2025 to 12/01/2026, ending on the price date), summed per share, over the fund's
 * own price on the window's last day (12/01/2026). Every row in every window is type "Dividend"; the same feed labels
 * "ST Cap Gain" and "LT Cap Gain" apart, and none fell in any window, so each distribution share is 0. Each yield is
 * stored as the document's own quotient (`sum / price`), so the figure re-derives from what the fund printed.
 *  - stocks: Vanguard Total Stock Market ETF (VTI; its page now names it "Vanguard Morningstar Total Stock Market ETF"):
 *    0.9508 (12/22/2025) + 0.9982 (03/27/2026) + 1.0437 (06/26/2026) + 0.9555 (09/28/2026) = 3.9482, over the market
 *    price $364.42.
 *  - bonds: Vanguard Total Bond Market ETF (BND): twelve monthly dividends, 0.246638 (12/18/2025), 0.245470 (02/02/2026),
 *    0.227824, 0.250016, 0.241713, 0.247259, 0.244470, 0.251550, 0.252886, 0.248502, 0.256802 and 0.254339 (12/01/2026)
 *    = 2.967469, over the market price $70.67.
 *  - cash: Vanguard Federal Money Market Fund (VMFXX): twelve monthly dividends, record 12/31/2025 to 11/30/2026,
 *    0.0031876080, 0.0030930630, 0.0027580300, 0.0030414080, 0.0029367270, 0.0030157830, 0.0029352770, 0.0030430290,
 *    0.0030735400, 0.0030370030, 0.0032562660 and 0.0032162890 = 0.036594023, over its $1.00 NAV.
 *
 * THE SHARES are fractions of the sleeve's WHOLE yield (R6). A fund publishes its qualified percentage as a share of its
 * income dividends (1099-DIV box 1b over 1a), so it is multiplied by (1 − the distribution share) before it is stored.
 *  - stocks: VTI's tax-year 2025 qualified-dividend figure for income dividends, 93.58% (Vanguard's QDI year-end data,
 *    fund 0970, `"qdiFiguresForDividends":"93.5800000000"`, effective 2025-12-31; its short-term-gain column 0.00%, and
 *    no short-term gains were paid) × (1 − 0) = 0.9358.
 *  - bonds and cash: 0. Vanguard's 2025 entries for BND (0928) and VMFXX (0033) are blank, and its QDI page says "money
 *    market and bond funds won't distribute QDI". The 2026 figures are not yet published (the endpoint returns `{}` for
 *    2026), so tax year 2025's is the latest.
 *
 * THE READINGS REJECTED (recorded so nobody re-derives them):
 *  - each fund's 30-day SEC yield (VTI 1.02%, BND 5.03%, VMFXX 3.95%): a yield-to-maturity figure, not the income paid
 *    and taxed; for a bond fund holding discount bonds it runs above the payout (KTD3);
 *  - each fund's one-month annualized "distribution yield": one month's payout, not the year's;
 *  - VTI's yield over its last reinvest price ($375.82, 1.051%) instead of the window-end price: the window ends on the
 *    price date, so the quotient's two figures share one moment.
 *
 * WHAT THIS TABLE MEANS FOR THE `health` FAMILY (the plan's U3, step 1, worked 2026-12-02). The estimate reads the
 * HOUSEHOLD blend (KTD4), and all four seeds hold the same three accounts: the $900,000 brokerage at 60/35/5, a $900,000
 * traditional IRA at 60/30/10 and a $150,000 Roth IRA at 70/25/5. By dollars that is 1,185/1,950 stocks, 622.5/1,950
 * bonds and 142.5/1,950 cash (60.769% / 31.923% / 7.308%), so the run's estimate is 1.65015% ordinary + 0.61612%
 * qualified = 2.26627% a year, $20,396 on the $900,000. (At the brokerage account's own 60/35/5, the per-account mix
 * Briggsy parked, it would be 2.30269%, $20,724.) Against each seed's room under the marketplace cliff: `health` $19,475
 * (over by $921), `healthnc` and `healthgap` $18,568 (over by $1,828), `healthss` $11,118 (over by $9,278). Every seed
 * lands over, and `health`, `healthnc` and `healthgap` are each within $2,000 of the line: near it. That is U4's prediction for each seed's Health
 * Care page and its seed-gate pins. The gross-up's own moves, or a re-verify that moves this table, can carry them back
 * across; the reads that crossing moves are the conversion-tile pins in `healthSheetSeedGate.test.ts` and the Health Care
 * fit arms for `health`, `healthnc` and `healthgap`, each re-derived by hand in that commit (their pins are exact cents,
 * so a crossing reds them; it never passes unseen).
 * Measured at U4 (2026-12-02, the yield charged): `health`, `healthnc` and `healthgap` landed over (anchor ACA-MAGI 90,875
 * and 92,261); `healthss` was re-tuned back under it ($38,000 of spending, about $600 of room: near the line). Since
 * 5fc7b189 (2026-12-03) none of the four shows a per-dollar tile: each plan's own conversions take a marketplace year past
 * the line, so each conversion tile is the block that prices every marketplace year the plan converts in (about $54,900
 * for `health`'s four, $58,300 for `healthnc`'s, $57,600 for `healthgap`'s, and about $29,100 for `healthss`'s three
 * years, its 2028 conversion crossing), pinned in `healthSheetSeedGate.test.ts`. U4's 12¢ and 16¢ per-dollar readings stay
 * there only as the derivation's witness.
 *
 * THE YEARLY RE-VERIFY: `__tests__/yieldTable.reverify.tripwire.test.ts` reds a year after {@link YIELD_TABLE_VERIFIED_ON}.
 * Re-read each fund's documents (the `pinTo` URLs) over the new trailing twelve months, re-type each quotient and share,
 * set {@link YIELD_TABLE_VERIFIED_ON} to the day the documents were opened, and move {@link YIELD_TABLE_AS_OF} (the saved
 * plans' stamp, `dateVintageStamp`) only when a figure changed: a re-verify that confirms every figure leaves it.
 */
import { sourced } from './types'

/** One sleeve's row: its yearly yield (a fraction of the year's opening balance: 0.0108 means 1.08% a year), and the
 *  shares of that whole yield that are qualified dividends and capital-gain distributions (each a fraction of 1). */
export interface SleeveYield {
  readonly yield: number
  readonly qualifiedShare: number
  readonly distributionShare: number
}

/** The day the funds' documents were last opened and every figure re-read (the tripwire's clock, ISO). */
export const YIELD_TABLE_VERIFIED_ON = '2026-12-02'

/** The date the table's figures describe (the window's last day and the price date, ISO): the saved plans' stamp
 *  (`DateVintageV3.yieldTableAsOf`). Moves only when a figure changes. */
export const YIELD_TABLE_AS_OF = '2026-12-01'

const WINDOW = 'the trailing twelve months by record date, 12/02/2025 to 12/01/2026, over the price on 12/01/2026'

/** Stocks: Vanguard Total Stock Market ETF (VTI). */
export const yieldTableStocks = sourced<SleeveYield>(
  {
    yield: 3.9482 / 364.42,
    qualifiedShare: 0.9358 * (1 - 0),
    distributionShare: 0,
  },
  {
    citation:
      `Vanguard Total Stock Market ETF (VTI; its page now "Vanguard Morningstar Total Stock Market ETF"), Vanguard's own distribution history and price, read 2026-12-02: ${WINDOW}; dividends 0.9508 (12/22/2025), 0.9982 (03/27/2026), 1.0437 (06/26/2026), 0.9555 (09/28/2026) = 3.9482 over the market price $364.42; no capital-gain distribution in the window. Qualified share: Vanguard's QDI year-end data, tax year 2025, fund 0970, 93.58% of income dividends (short-term gains 0.00%), × (1 − 0).`,
    directionalUntilPinned: true,
    directionalKind: 'methodology-substrate',
    pinTo:
      'https://investor.vanguard.com/investment-products/etfs/profile/vti and https://investor.vanguard.com/investor-resources-education/taxes/qdi-yearend-qualified-dividend-income (tax year 2025)',
    note: 'A market snapshot (no pin event): re-verified yearly by the tripwire. US stocks only, so an untyped account holding international stocks reads its yield low (R21).',
  },
)

/** Bonds: Vanguard Total Bond Market ETF (BND). */
export const yieldTableBonds = sourced<SleeveYield>(
  {
    yield: 2.967469 / 70.67,
    qualifiedShare: 0,
    distributionShare: 0,
  },
  {
    citation:
      `Vanguard Total Bond Market ETF (BND), Vanguard's own distribution history and price, read 2026-12-02: ${WINDOW}; twelve monthly dividends 0.246638 (12/18/2025), 0.245470, 0.227824, 0.250016, 0.241713, 0.247259, 0.244470, 0.251550, 0.252886, 0.248502, 0.256802, 0.254339 (12/01/2026) = 2.967469 over the market price $70.67; no capital-gain distribution in the window. Qualified share 0: Vanguard's 2025 QDI entry for fund 0928 is blank ("money market and bond funds won't distribute QDI"). The 30-day SEC yield (5.03%) is rejected: a yield to maturity, not the income paid.`,
    directionalUntilPinned: true,
    directionalKind: 'methodology-substrate',
    pinTo:
      'https://investor.vanguard.com/investment-products/etfs/profile/bnd and https://investor.vanguard.com/investor-resources-education/taxes/qdi-yearend-qualified-dividend-income (tax year 2025)',
    note: 'A market snapshot (no pin event): re-verified yearly by the tripwire.',
  },
)

/** Cash: Vanguard Federal Money Market Fund (VMFXX). */
export const yieldTableCash = sourced<SleeveYield>(
  {
    yield: 0.036594023 / 1.0,
    qualifiedShare: 0,
    distributionShare: 0,
  },
  {
    citation:
      `Vanguard Federal Money Market Fund (VMFXX), Vanguard's own distribution history, read 2026-12-02: twelve monthly dividends, record 12/31/2025 to 11/30/2026 (0.0031876080, 0.0030930630, 0.0027580300, 0.0030414080, 0.0029367270, 0.0030157830, 0.0029352770, 0.0030430290, 0.0030735400, 0.0030370030, 0.0032562660, 0.0032162890) = 0.036594023 over its $1.00 NAV; no capital-gain distribution. Qualified share 0: Vanguard's 2025 QDI entry for fund 0033 is blank ("money market and bond funds won't distribute QDI").`,
    directionalUntilPinned: true,
    directionalKind: 'methodology-substrate',
    pinTo:
      'https://investor.vanguard.com/investment-products/mutual-funds/profile/vmfxx and https://investor.vanguard.com/investor-resources-education/taxes/qdi-yearend-qualified-dividend-income (tax year 2025)',
    note: 'A market snapshot (no pin event): re-verified yearly by the tripwire.',
  },
)

/** The table, one entry per sleeve (registered in `ALL_CONSTANTS` as `yieldTable.*`). */
export const yieldTableConstants = {
  stocks: yieldTableStocks,
  bonds: yieldTableBonds,
  cash: yieldTableCash,
} as const
