/**
 * THE POVERTY GUIDELINES' YEARLY TRIPWIRE (gap 6's U12; the register's *The marketplace limit is the 2025 poverty
 * guidelines held flat in 2026 dollars…*, its Prescription (2)) — the `yieldTable.reverify` idiom applied to the newest
 * guideline row. The marketplace limit for coverage year t reads the HHS poverty guidelines published in January of
 * t − 1 (26 CFR 1.36B-1(h)), and a coverage year past the newest row holds that row flat in real dollars
 * (`healthOverlay.fplForHousehold`). That hold is a projection the tool must re-size once the next guidelines are out:
 * HHS publishes them each January, so from February the newest row is a year behind the law for every marketplace year
 * after it.
 *
 * WHY A DATED TEST AND NOT THE ACA RECORD: `aca-last-verified.json` (the `verify:aca` gate) carries no guideline date —
 * it attests the legislative regime and the contribution tables, on a 30-day clock. The guidelines move on a calendar,
 * not a vote, so the honest instrument is a build-time gate that reds when the next publication is due (the
 * `spousalRate.reverify` header's point 3: a script would buy nothing a test does not, and this arm runs in `pnpm test`,
 * which CI runs). It forces a HUMAN transcription; it detects nothing.
 *
 * Two arms: the pure due-check at pinned clocks (so the rule is proved whatever today is), and the live arm against the
 * wall clock, which is the tripwire. A deliberate wall-clock read: tests are exempt from the engine-purity clock ban
 * (CLAUDE.md); this is a build-time re-verify gate, not engine code.
 */
import { describe, expect, it } from 'vitest'
import { federalPovertyGuidelinesByCoverageYear } from '@engine/constants'

/** The newest row: the guidelines HHS published in January of `guidelineYear`, for coverage year `guidelineYear + 1`. */
const newest = federalPovertyGuidelinesByCoverageYear[federalPovertyGuidelinesByCoverageYear.length - 1]!

/** The instant the next guidelines are due in the table: February 1 of the year after the newest row's guideline year
 *  (HHS publishes in mid-January; two weeks of slack for the Federal Register), at UTC midnight. */
function dueAt(guidelineYear: number): number {
  return Date.UTC(guidelineYear + 1, 1, 1)
}

/** The pure due-check: is the next guideline row due at `nowMs`? */
const isDue = (guidelineYear: number, nowMs: number): boolean => nowMs >= dueAt(guidelineYear)

const NEXT = newest.entry.value.guidelineYear + 1
const MESSAGE =
  `TRIPWIRE: the newest poverty-guideline row is HHS's ${newest.entry.value.guidelineYear} guidelines (coverage year ` +
  `${newest.coverageYear}), and the ${NEXT} guidelines (coverage year ${NEXT + 1}) are due. Every marketplace year from ` +
  `${NEXT + 1} on is priced on the ${newest.entry.value.guidelineYear} row held flat in today's dollars, so the limit ` +
  'can sit above the law’s and a fill to it can lose the year’s whole discount. To load them: open the Federal ' +
  `Register's "Annual Update of the HHS Poverty Guidelines" for ${NEXT} (federalregister.gov; ASPE's poverty-guidelines ` +
  'page links it), read the 48-states-and-DC table, check that base + (N − 1) × increment reconstructs every row, and add ' +
  `a sourced entry \`federalPovertyGuidelines${NEXT}\` to src/engine/constants/health.ts (its citation names the document, ` +
  `its publication date and the day you read it), keyed to coverage year ${NEXT + 1} in ` +
  'federalPovertyGuidelinesByCoverageYear, with the Rev. Proc. table for that coverage year once the IRS has published it. ' +
  'It moves the healthcare vintage stamp (fplGuidelineYear) and re-prices every 2028-on marketplace year: a pricing-ledger ' +
  'row in the `aca` family and a SOLVER_CODE_VERSION bump, the annual-roll tripwire’s newest-row pin, the shape test, and ' +
  'the hand figures in healthOverlay.test.ts. Never just bump a date.'

describe('the poverty guidelines’ yearly tripwire (a re-verify gate, not a unit test)', () => {
  it('the due-check: green the instant before February 1 of the next year, red from that instant on (pinned clocks)', () => {
    // Worked by hand for the shipped row: the 2026 guidelines ⇒ the 2027 guidelines are due 2027-02-01, UTC midnight.
    expect(newest.entry.value.guidelineYear).toBe(2026)
    expect(newest.coverageYear).toBe(2027)
    expect(dueAt(2026)).toBe(Date.UTC(2027, 1, 1))
    expect(isDue(2026, Date.UTC(2027, 0, 31, 23, 59, 59, 999)), 'the last instant of January').toBe(false)
    expect(isDue(2026, Date.UTC(2027, 1, 1)), 'February 1').toBe(true)
    expect(isDue(2026, Date.UTC(2026, 0, 15)), 'the day HHS published the newest row').toBe(false)
  })

  it('LIVE: the next guidelines MUST be loaded once HHS has published them — this arm goes red on 2027-02-01', () => {
    expect(isDue(newest.entry.value.guidelineYear, Date.now()), MESSAGE).toBe(false)
  })
})
