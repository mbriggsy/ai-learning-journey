/**
 * THE MARKETPLACE PRICE LIST'S YEARLY TRIPWIRE (note 26b, piece 6). Briggsy's requirement, 2026-12-21: B9 never runs on
 * out-of-date numbers without saying so, and nobody has to remember the yearly updates. A dated test, not a `verify:*`
 * script, for the reason in `spousalRate.reverify.tripwire.test.ts`'s header, point 3. It forces a load; it detects nothing.
 *
 * A refresh moves three tables that each carry a year, so the second arm reds when only some of them moved.
 */
import { describe, expect, it } from 'vitest'
import {
  MARKETPLACE_PRICES_DUE_ON,
  marketplaceCostTrend,
  marketplaceCountyPrices,
  marketplaceStateAverages,
} from '@engine/constants'

const year = marketplaceCountyPrices.value.coverageYear
const NEXT = year + 1

/** Due from the first instant of the day, UTC. */
const isDue = (dueOn: string, nowMs: number): boolean => nowMs >= Date.parse(dueOn)

const MESSAGE =
  `TRIPWIRE: B9's marketplace prices are for ${year}, and the ${NEXT} prices are due. To load them, in one commit: ` +
  `(1) run "node scripts/build-marketplace-prices.ts ${NEXT}", which rebuilds the county list from CMS's files. ` +
  `(2) Retype marketplaceStateAverages (marketplacePrices.ts) from KFF's ${NEXT} table, "Average Monthly Marketplace ` +
  'Premiums by Metal Tier", the "Average Benchmark Premium" column. ' +
  `(3) Add the ${NEXT} row to marketplaceCostTrend.publishedSteps (health.ts): the average benchmark at age 40 in ${year} ` +
  `and in ${NEXT}, both from the same KFF table. It re-prices every marketplace year from ${NEXT} on, so it owes a ` +
  'pricing-ledger row and a SOLVER_CODE_VERSION bump. ' +
  '(4) Open CMS\'s "State Specific Rating Variations" page and confirm marketplaceStateAgeCurves still matches it. ' +
  '(5) Retype the expected prices in marketplacePrices.test.ts from the published files, never from B9. ' +
  'docs/research/marketplace-prices.md has every URL and trap. Never just bump a year.'

describe('the marketplace price list’s yearly tripwire (a re-verify gate, not a unit test)', () => {
  it('is due on December 1 of the year it covers, and not an instant before (pinned clocks)', () => {
    expect(year).toBe(2027)
    expect(MARKETPLACE_PRICES_DUE_ON).toBe('2027-12-01')
    expect(isDue(MARKETPLACE_PRICES_DUE_ON, Date.UTC(2027, 10, 30, 23, 59, 59, 999)), 'the last instant of November').toBe(false)
    expect(isDue(MARKETPLACE_PRICES_DUE_ON, Date.UTC(2027, 11, 1)), 'December 1').toBe(true)
  })

  it('carries one year in all three tables, so a refresh cannot stop halfway', () => {
    expect(marketplaceStateAverages.value.coverageYear, 'KFF’s state averages').toBe(year)
    expect(marketplaceCostTrend.value.publishedSteps.at(-1)?.calendarYear, 'the newest published price step').toBe(year)
  })

  it('LIVE: the next year’s prices MUST be loaded once CMS has posted them — this arm goes red on 2027-12-01', () => {
    expect(isDue(MARKETPLACE_PRICES_DUE_ON, Date.now()), MESSAGE).toBe(false)
  })
})
