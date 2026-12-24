/**
 * THE ANNUAL-ROLL TRIPWIRE — the `irmaaTopTierReindex.tripwire` idiom applied to the
 * three vintage years the whole constant table hangs from. A dated wall-clock re-verify gate, NOT
 * `reVerifyEveryBuild`: the annual roll is a KNOWN deterministic calendar event, not per-build
 * legislative volatility (the class `verify:aca` guards).
 *
 * THE GAP IT GUARDS — and it was the LAST dated constant with no gate at all. `TAX_YEAR`,
 * `COVERAGE_YEAR` and `CONTRIBUTION_YEAR` (all 2027 since 2026-12-23) date the newest printed brackets, marketplace
 * rows and contribution limits in the canonical table. Every OTHER dated figure here carries something:
 * ACA has a rolling `verify:aca` window, the priced states have `verify:state-tax`, IRMAA's top tier
 * has its own 2028 tripwire. These three had NOTHING. On the January 1 after their year they simply go stale in
 * SILENCE — the build stays green while every household is priced on last year's law. That is the
 * calm-but-wrong shape: not a crash, not a refusal, just a confidently wrong number.
 *
 * WHY A TRIPWIRE AND NOT A LIVE CLOCK: the engine reads no clock (CLAUDE.md engine purity), and it
 * must not — a constant that silently re-keyed itself off `Date` would change a saved household's
 * answer without a vintage bump. Tests ARE exempt from the clock ban, so the honest instrument is a
 * build-time gate that reds in the roll year and forces a human to do the transcription.
 *
 * ⚠️ WHAT IT DOES AND DOES NOT BUY: a red tripwire reds the GitHub check; it does NOT block a Vercel
 * deploy. That is equally true of the three tripwires already shipped, so it is the house posture
 * rather than a gap this file introduces — but do not read green-on-prod as "the roll was handled."
 *
 * TO CLEAR IT (the roll is a transcription job, never a date bump — burned/062, insight 022):
 *  1. Re-source EVERY dated figure for the new year from its primary — IRS Rev. Proc. (brackets,
 *     standard deduction, RMD tables), the IRS COLA notice (contribution limits), CMS (Part B,
 *     IRMAA), HHS (poverty guidelines), SSA (wage base, COLA).
 *  2. Add the new year as a new ROW, keyed by its year: new entries beside the old ones, and one more row in
 *     `federalTaxTablesByYear`, `workingYearsRowsByYear`, `contributionLimitsByYear` and the two marketplace lists.
 *     NEVER retype the old year's figures: a plan built in the old year still reads them for that year. No conversion
 *     is typed either: each row is read in the plan's own first-year dollars (`priceIndex.frameDollarsPer`; a plan
 *     built in 2026 reads 2027's row ÷ 1.0241), so type the printed figure as printed. Then bump `TAX_YEAR` /
 *     `COVERAGE_YEAR` / `CONTRIBUTION_YEAR` / `WORKING_YEARS_YEAR`, and append the ENGINE_PRICING_LEDGER row: the years
 *     already priced on the older row all move.
 *  3. Update the coupled year pins: `src/shared/__tests__/scaffold.smoke.test.ts:10-14` asserts all
 *     four year literals AND `CONSTANTS_VINTAGE`, and `constants.shape.test.ts` carries per-figure pins
 *     (including the FPL guideline year). They red together by design — that is the forcing function.
 *  4. The vintage stamps move, which stales saved vaults on unlock. That is correct: their answers
 *     really were priced on the old year.
 */
import { describe, expect, it } from 'vitest'
import {
  CONSTANTS_VINTAGE,
  COVERAGE_YEAR,
  CONTRIBUTION_YEAR,
  TAX_YEAR,
  WORKING_YEARS_YEAR,
  acaApplicablePercentageByCoverageYear,
  federalPovertyGuidelinesByCoverageYear,
} from '@engine/constants'

describe('the annual-roll tripwire (a re-verify gate, not a unit test)', () => {
  it('the constant table MUST be re-sourced for the new tax year — this arm goes red on the January 1 after TAX_YEAR', () => {
    // The years move together by construction; a split would mean a partial roll shipped, which is
    // its own defect (half the table on the new year, half on the old). WORKING_YEARS_YEAR (the
    // payroll wage base and, with the earnings test, its exempt amounts) joined the set 2026-10-22.
    expect(
      new Set([TAX_YEAR, COVERAGE_YEAR, CONTRIBUTION_YEAR, WORKING_YEARS_YEAR]).size,
      'PARTIAL ROLL: TAX_YEAR / COVERAGE_YEAR / CONTRIBUTION_YEAR / WORKING_YEARS_YEAR disagree, so ' +
        'some figures are on the new year and some on the old. Roll all four together or none.',
    ).toBe(1)
    expect(CONSTANTS_VINTAGE).toEqual({
      taxYear: TAX_YEAR,
      coverageYear: COVERAGE_YEAR,
      contributionYear: CONTRIBUTION_YEAR,
    })

    const wallYear = new Date().getFullYear()
    expect(
      wallYear,
      'TRIPWIRE: the canonical constants are keyed to ' +
        `${TAX_YEAR} and the wall clock has reached ${wallYear} — every bracket, IRMAA/ACA figure ` +
        'and contribution limit in the table is now a year stale, and NOTHING else catches it ' +
        '(these were the last dated constants with no gate). Re-source each figure from its ' +
        'primary — IRS Rev. Proc. + COLA notice, CMS, HHS, SSA — add it as a new row keyed by its year ' +
        '(never a retype of the old one), then bump the four years and the coupled pins in ' +
        'scaffold.smoke.test.ts and constants.shape.test.ts. Do NOT just bump the ' +
        'years: a date bump with stale figures is exactly the silent wrong answer this gate exists ' +
        'to prevent.',
    ).toBeLessThanOrEqual(TAX_YEAR)
  })

  it('the FPL guideline year tracks the coverage year structurally — prior-year FPL, never a re-typed literal', () => {
    // THE ROLL'S EASIEST MISTAKE. ACA deliberately applies the PRIOR year's poverty guidelines to a
    // coverage year (26 CFR 1.36B-1(h); health.ts's guideline rows and their notes), so coverage 2026
    // reads the 2025 guidelines — a gap that looks like staleness and is not. Since gap 6's U12 the
    // guidelines are KEYED by coverage year (`federalPovertyGuidelinesByCoverageYear`), so the
    // relationship is asserted on every row AND on the row the roll year reads. The live risk cuts
    // both ways on the roll: bump COVERAGE_YEAR with no row keyed to it and the year silently reads
    // an older row; "fix" the apparent staleness by keying a year to its own guidelines and the cliff
    // moves against every pre-65 household. Asserting the RELATIONSHIP rather than a literal catches
    // both, and keeps catching them after the roll — a hardcoded year only pins today.
    const rows = federalPovertyGuidelinesByCoverageYear
    for (const row of rows) {
      expect(
        row.entry.value.guidelineYear,
        `FPL/coverage desync: coverage year ${row.coverageYear} must read the ${row.coverageYear - 1} poverty ` +
          'guidelines (prior-year FPL, IRC §36B). Re-source the HHS guidelines for that prior year (base + ' +
          'perAdditionalPerson) rather than editing this number to make the test pass — the 400% cliff dollar ' +
          'is DERIVED from it.',
      ).toBe(row.coverageYear - 1)
    }
    const rollRow = rows.find((r) => r.coverageYear === COVERAGE_YEAR)
    expect(
      rollRow?.entry.value.guidelineYear,
      `coverage year ${COVERAGE_YEAR} has no guideline row of its own: key the ${COVERAGE_YEAR - 1} HHS ` +
        'guidelines to it in health.ts (federalPovertyGuidelinesByCoverageYear).',
    ).toBe(COVERAGE_YEAR - 1)
    // The contribution table is keyed the same way: the roll year must have its own Rev. Proc. row.
    expect(acaApplicablePercentageByCoverageYear.some((r) => r.coverageYear === COVERAGE_YEAR)).toBe(true)
    // The newest guideline row, pinned (the 2026 guidelines, coverage 2027; HHS publishes the next each January —
    // `fplGuidelines.reverify.tripwire.test.ts` is that clock). Moving it is a new row, never an edit here alone.
    expect(rows[rows.length - 1]!.entry.value.guidelineYear).toBe(2026)
    expect(rows.map((r) => r.coverageYear), 'ascending, one row per coverage year').toEqual([2026, 2027])
  })
})
