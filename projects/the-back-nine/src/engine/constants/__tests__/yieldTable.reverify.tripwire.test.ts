/**
 * THE YIELD TABLE'S YEARLY RE-VERIFY TRIPWIRE (the yearly yield build's KTD3; `docs/plans/features/
 * yearly-yield-build-spec.md`) — the `spousalRate.reverify` / `medicareTrend.reverify` idiom applied to a market
 * snapshot. The table (`../yieldTable.ts`) prices the yearly yield of every untyped brokerage account and of every
 * dollar the run moves into taxable money, so a table a year stale reads a payout the funds no longer pay.
 *
 * WHY A DATED TEST AND NOT A `verify:*` SCRIPT (the pilot's call, 2026-11-29, in place of the council's "a yearly
 * nextDue record on verify:state-tax's pattern"; recorded on the council's log row): the repo ruled this exact case in
 * `spousalRate.reverify.tripwire.test.ts`'s header, point 3. No runtime clause withholds an answer on this table (each
 * row is a methodology substrate: disclosed, never blocking), so a script would buy nothing a test does not, and this
 * arm runs in `pnpm test`, which CI already runs. It forces a HUMAN re-verify at least yearly; it detects nothing.
 *
 * Two arms: the pure due-check at two pinned clocks (just before and just after `YIELD_TABLE_VERIFIED_ON` plus twelve
 * months), so the rule is proved whatever today is; and the live arm against the wall clock, which is the tripwire.
 * A deliberate wall-clock read: tests are exempt from the engine-purity clock ban (CLAUDE.md); this is a build-time
 * re-verify gate, not engine code.
 */
import { describe, expect, it } from 'vitest'
import { YIELD_TABLE_AS_OF, YIELD_TABLE_VERIFIED_ON, yieldTableConstants } from '@engine/constants'

/** A market snapshot moves every year; a yearly human pass is the cadence (KTD3). */
const REVERIFY_WINDOW_MONTHS = 12

/** The instant the table falls due: `verifiedOn` (an ISO day, read at UTC midnight) plus the window. */
function dueAt(verifiedOn: string): number {
  const [y, m, d] = verifiedOn.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1 + REVERIFY_WINDOW_MONTHS, d)
}

/** The pure due-check: is a table verified on `verifiedOn` due again at `nowMs`? */
const isDue = (verifiedOn: string, nowMs: number): boolean => nowMs >= dueAt(verifiedOn)

const MESSAGE =
  `TRIPWIRE: the estimate's yield table (src/engine/constants/yieldTable.ts) was last re-verified ${YIELD_TABLE_VERIFIED_ON}, ` +
  'over a year ago. Re-read each fund’s own documents over the new trailing twelve months by record date, ending on the ' +
  'price date: VTI (https://investor.vanguard.com/investment-products/etfs/profile/vti), BND ' +
  '(https://investor.vanguard.com/investment-products/etfs/profile/bnd), VMFXX ' +
  '(https://investor.vanguard.com/investment-products/mutual-funds/profile/vmfxx), and the newest tax year’s qualified-' +
  'dividend figures (https://investor.vanguard.com/investor-resources-education/taxes/qdi-yearend-qualified-dividend-income). ' +
  'Re-type each yield as the document’s own quotient (sum ÷ price) and each share, set YIELD_TABLE_VERIFIED_ON to the ' +
  'day you opened them, and move YIELD_TABLE_AS_OF only if a figure changed. A re-verify that moves the table can carry ' +
  'the `health` family across its marketplace cliff (at the 2026-12-01 table, on the household blend, the $900,000 ' +
  'brokerage account pays $20,396 a year: $921 over `health`’s $19,475 of room, $1,828 over `healthnc`’s and ' +
  '`healthgap`’s $18,568; see the table module’s header); the reads that crossing moves are the conversion-tile pins in ' +
  'healthSheetSeedGate.test.ts and the Health Care fit arms for `health`, `healthnc` and `healthgap`, each re-derived ' +
  'by hand in the re-verify’s commit. Never just bump the date.'

describe('the yield table’s yearly re-verify tripwire (a re-verify gate, not a unit test)', () => {
  it('the due-check: green the instant before verifiedOn + 12 months, red from that instant on (pinned clocks)', () => {
    expect(YIELD_TABLE_VERIFIED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // Worked by hand for the shipped date: 2026-12-02 + 12 months is 2027-12-02, at UTC midnight.
    expect(dueAt(YIELD_TABLE_VERIFIED_ON)).toBe(Date.UTC(2027, 11, 2))
    expect(isDue(YIELD_TABLE_VERIFIED_ON, Date.UTC(2027, 11, 1, 23, 59, 59, 999)), 'the last instant before the year is up').toBe(false)
    expect(isDue(YIELD_TABLE_VERIFIED_ON, Date.UTC(2027, 11, 2)), 'the year is up').toBe(true)
    expect(isDue(YIELD_TABLE_VERIFIED_ON, Date.UTC(2026, 11, 2)), 'the day it was verified').toBe(false)
  })

  it('the table carries both of its dates, and the data’s date is never after the day it was read', () => {
    expect(YIELD_TABLE_AS_OF).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(YIELD_TABLE_AS_OF <= YIELD_TABLE_VERIFIED_ON).toBe(true)
    // Every row names the day its documents were opened, so a re-verify that forgets a row's citation reds here.
    for (const [sleeve, entry] of Object.entries(yieldTableConstants)) {
      expect(entry.citation, `${sleeve} names its read date`).toContain(`read ${YIELD_TABLE_VERIFIED_ON}`)
    }
  })

  it('LIVE: the table MUST be re-verified within a year of its last read — this arm goes red on 2027-12-02', () => {
    expect(isDue(YIELD_TABLE_VERIFIED_ON, Date.now()), MESSAGE).toBe(false)
  })
})
