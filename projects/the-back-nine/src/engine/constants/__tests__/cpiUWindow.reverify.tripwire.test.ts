/**
 * THE CPI-U WINDOW'S YEARLY TRIPWIRE (gap 6's U5 step (2); the register's *The Medicare surcharge lines are compounded
 * from the rounded 2026 line…*) — the `fplGuidelines.reverify` idiom applied to the newest realized CPI-U window. Every
 * Medicare surcharge line after bill 2026 is the statute's amount indexed by the 12-month CPI-U average ending August of
 * the year before the bill (42 U.S.C. 1395r(i)(5)), and a window past the newest realized one is projected on the
 * Trustees' path (`healthOverlay.cpiUAugustAverage`). That projection is a forecast the tool must replace once the window
 * is published: BLS releases August's CPI in mid-September, so from October the newest window is a year behind, and
 * every line from the next bill year on stands on a forecast where the realized figure exists.
 *
 * WHY A DATED TEST: the windows move on a calendar, not a vote (the `fplGuidelines.reverify` header's reasoning). It
 * forces a HUMAN load; it detects nothing. Two arms: the pure due-check at pinned clocks, and the live arm against the
 * wall clock, which is the tripwire. A deliberate wall-clock read: tests are exempt from the engine-purity clock ban
 * (CLAUDE.md); this is a build-time re-verify gate, not engine code.
 */
import { describe, expect, it } from 'vitest'
import { cpiUAugustWindows } from '@engine/constants'

const newest = cpiUAugustWindows.value[cpiUAugustWindows.value.length - 1]!

/** The instant the next window is due in the table: October 1 of the year after the newest window's August (BLS
 *  publishes August's CPI in mid-September; two weeks of slack), at UTC midnight. */
function dueAt(augustYear: number): number {
  return Date.UTC(augustYear + 1, 9, 1)
}

/** The pure due-check: is the next window due at `nowMs`? */
const isDue = (augustYear: number, nowMs: number): boolean => nowMs >= dueAt(augustYear)

const NEXT = newest.augustYear + 1
const MESSAGE =
  `TRIPWIRE: the newest CPI-U window ends August ${newest.augustYear}, and the window ending August ${NEXT} is due. Every ` +
  `Medicare surcharge line from bill year ${NEXT + 1} on stands on the Trustees' forecast for that August where BLS has ` +
  'published the real figure. To load it: fetch BLS series CUUR0000SA0 (the Public Data API, or the CPI tables), ' +
  `September ${NEXT - 1} through August ${NEXT}, GENERATE the window from the response (never hand-type it; null for a ` +
  `month BLS footnotes as unavailable) and append it to cpiUAugustWindows in src/engine/constants/health.ts, its citation ` +
  `naming the fetch date and the response's hash. When CMS prints the bill-${NEXT + 1} table (its November fact sheet), ` +
  'add it to CMS_PRINTED in healthOverlay.test.ts: the statute form must reproduce it to the dollar, or CMS changed its ' +
  'arithmetic (stop and read why). It moves every projected line: a pricing-ledger row in the `medicare` family, a ' +
  'SOLVER_CODE_VERSION bump, the pricing witness re-pinned, and the shape test. Never just bump a date.'

describe('the CPI-U window’s yearly tripwire (a re-verify gate, not a unit test)', () => {
  it('the due-check: green the instant before October 1 of the next year, red from that instant on (pinned clocks)', () => {
    // Worked by hand for the shipped table: the window ending August 2026 ⇒ August 2027's is due 2027-10-01, UTC midnight.
    expect(newest.augustYear).toBe(2026)
    expect(dueAt(2026)).toBe(Date.UTC(2027, 9, 1))
    expect(isDue(2026, Date.UTC(2027, 8, 30, 23, 59, 59, 999)), 'the last instant of September').toBe(false)
    expect(isDue(2026, Date.UTC(2027, 9, 1)), 'October 1').toBe(true)
    expect(isDue(2026, Date.UTC(2026, 11, 4)), 'the day the newest window was loaded').toBe(false)
  })

  it('LIVE: the next window MUST be loaded once BLS has published it — this arm goes red on 2027-10-01', () => {
    expect(isDue(newest.augustYear, Date.now()), MESSAGE).toBe(false)
  })
})
