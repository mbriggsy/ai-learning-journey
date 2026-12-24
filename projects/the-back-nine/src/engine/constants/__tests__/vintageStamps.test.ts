/**
 * P3·U13 — the vintage-stamp producers (source-bind: every stamp field reads its OWN
 * canonical constant, never a re-typed literal — the healthcareVintageStamp discipline,
 * insight 022). A drifted producer here is a staleness clock that can never fire.
 */
import { describe, expect, it } from 'vitest'
import { taxVintageStamp, TAX_YEAR, legalBasis, taxConstants } from '../tax'
import { dateVintageStamp, CONTRIBUTION_YEAR } from '../index'
import {
  healthcareVintageStamp,
  COVERAGE_YEAR,
  acaEnhancedSubsidyStatus,
  federalPovertyGuidelines2026,
  irmaa,
  partB2026,
  medicareExtrasTypical,
  medicareCostTrend,
  healthConstants,
} from '../health'
import { stateTaxVintageStamp, STATE_TAX_PROFILES, ncRateSchedule } from '../stateTax'
import { WORKING_YEARS_VINTAGE, workingYearsConstants } from '../workingYears'
import { YIELD_TABLE_AS_OF, yieldTableConstants } from '../yieldTable'
import { BLEND_SNAPSHOT_AS_OF, TICKER_BLEND_ROWS } from '../../reference/tickerBlend'

describe('taxVintageStamp — the controls-surface clock producer', () => {
  it('source-binds both fields to the canonical entries (taxYear = TAX_YEAR; legalBasis = the display sentence VERBATIM)', () => {
    expect(taxVintageStamp()).toEqual({ taxYear: TAX_YEAR, legalBasis: legalBasis.value })
  })

  it('is deterministic within a build (two calls, one stamp — the dirty-compare depends on it)', () => {
    expect(taxVintageStamp()).toEqual(taxVintageStamp())
  })

  /**
   * THE STAMP↔CONTENT BINDING (U13 ultramode, the review's weakest-clock finding): the tax
   * clock keys ONLY on (taxYear, legalBasis) — a within-year value correction (a bracket
   * threshold transcription fix, a mid-year re-adjustment) leaves the stamp unchanged, so
   * every saved vault recomputes with the new number and NO "assumptions updated" note
   * (a Q1 silent change; tax has no verify:aca-class compensating gate). This pin makes
   * that edit IMPOSSIBLE TO MAKE SILENTLY: any change to the table CONTENT under an
   * unchanged (taxYear, legalBasis) pair fails here, and the failure message carries the
   * maintenance contract at the exact moment of the edit.
   */
  it('the table CONTENT is bound to the stamp pair — a value edit must move TAX_YEAR or legalBasis (or consciously re-pin here)', () => {
    const fingerprint = JSON.stringify(
      Object.fromEntries(
        Object.entries(taxConstants).map(([k, entry]) => [k, (entry as { value?: unknown }).value ?? null]),
      ),
    )
    // A cheap stable digest (djb2) — the pin is the pair↔digest BINDING, not the bytes.
    let h = 5381
    for (let i = 0; i < fingerprint.length; i++) h = ((h * 33) ^ fingerprint.charCodeAt(i)) >>> 0
    expect(
      { taxYear: TAX_YEAR, legalBasis: legalBasis.value, contentDigest: h },
      'The tax-table CONTENT changed under an unchanged vintage stamp. If a real figure moved ' +
        '(statute, table correction, inflation adjustment), bump TAX_YEAR or the legalBasis sentence so ' +
        'every saved vault’s staleness clock fires (Q1: never silently changed) — THEN update this pin. ' +
        'Only re-pin without a vintage bump for a non-value refactor (comment/citation-only edits).',
    ).toEqual({
      taxYear: 2027,
      legalBasis: 'OBBBA — One Big Beautiful Bill Act, signed 2025-07-04',
      // Re-pinned 2026-07-15 (state-tax unit S0): the `stateIncomeTax` SCOPE SENTINEL's status
      // value was reclassified OUT-but-disclosed → priced-for-roster {NC,PA,FL}. NO federal
      // vintage bump — the state's DATED figures live in the separate `stateTaxConstants` table
      // (its own StateTaxVintageV3 clock), so no saved vault recomputes a federal figure from
      // this edit; the sentinel is documentation. A conscious re-pin, not a silent value drift.
      // Re-pinned 2026-09-25 (the per-person senior-bonus phase-out): `seniorBonus.fullyGoneAbove`
      // lost its count-keyed `mfjBothSpouses65: 350_000` (Schedule 1-A: MFJ is gone at $250k with one
      // OR both spouses 65+). NO vintage bump — that field is DERIVED and consumed by nothing that
      // prices (a shape test pins the identity); the pricing change lives in ENGINE code
      // (`taxCore.seniorBonusFor`), the engine-domain class `src/store/staleness.ts` names as having
      // no clock (installed base ~zero; the drift is conservative — answers only drop). The statute's
      // figures ($6,000 / $75k / $150k / 6 %) are unchanged. A conscious re-pin, not silent drift.
      // [⚑ 2026-09-27: no longer clockless — the ENGINE-PRICING LEDGER
      // (`src/engine/pricingVersion.ts`, row version 6, commit `e04823a4`) now discloses this
      // re-pricing, via `anyStale` only (a method change is never "the rules changed"), to every vault
      // saved before its 2026-09-25 ship day; see `src/store/staleness.ts:66-76`.]
      // Re-pinned 2026-11-27 (gap 3's U11): `rmdStartAge` gained the 70½ band (born before July 1, 1949) and
      // `singleLifeTable` joined the table (the inherited IRA's divisor). NO vintage bump: no living member can reach
      // the band (77 or older in every plan year from 2026, past both 70½ and 72), nothing prices the Single Life Table
      // until U12, and `pnpm engine:identity` read every seed and plant byte-identical (82 of 82). A bump would fire every
      // saved vault's "the rules changed" note on an identical answer, which is alarm-when-fine. A conscious re-pin.
      // Re-pinned 2026-11-28 (gap 5's U8): `homeSaleExclusion` joined the table (§121(b)'s $250,000 / $500,000, frozen
      // since 1997). NO vintage bump: it prices only a home sale, which no saved plan can hold before schema version 10
      // (landed the same day, with no writer until gap 5's U10 and U11), and the year loop reads it from U9. A bump would
      // fire every saved vault's note on an identical answer. A conscious re-pin.
      // Re-pinned 2026-11-29 (the surtax build's U3): `niit.value` became { rate, thresholdMfj, thresholdSingle } (the
      // §1411 lines, $250,000 / $200,000, frozen since 2013) and lost its `status` field, because the engine now prices
      // the 3.8% surtax. NO vintage bump: no statute moved (§1411 is unchanged since 2013), so this is a METHOD change,
      // which ENGINE_PRICING_LEDGER row v13 discloses (with SOLVER_CODE_VERSION 15); a TAX_YEAR or legalBasis bump would
      // tell every vault "the rules changed", a double disclosure (pricingVersion.ts: "do not double-disclose").
      // Re-pinned 2026-12-19 (the finish plan's step 8, item 3): `chainedIndexGap` joined the table (how much slower than
      // prices the law raises the brackets, the deduction and the gains lines). NO vintage bump: no statute and no 2026
      // figure moved, so this is a METHOD change, which ENGINE_PRICING_LEDGER row v27 discloses.
      // Re-pinned 2026-12-23 WITH its stamp (TAX_YEAR 2026 → 2027): the 2027 brackets, standard deduction, age-65 additions
      // and gains lines (Rev. Proc. 2026-35) joined the table as rows of their own; no 2026 figure moved. The digest was
      // worked outside the module: the old content plus the seven new entries typed by hand from the Rev. Proc.
      // Re-pinned 2026-12-24 (lane tax-b5's Build A): `capitalLossLimit` joined the table (§1211(b)(1)'s $3,000, never
      // indexed). NO vintage bump: it prices only a loss carried over from past years, which no saved plan can hold before
      // schema version 37 (the same lane), so a bump would fire every saved vault's note on an identical answer. A
      // conscious re-pin.
      // Re-pinned 2026-12-24 (the same lane's Build B): the itemizing figures and the gift from an IRA joined (`saltCap`,
      // `homeLoanInterestLimit`, `charitableGiving`, `medicalDeductionFloor`, `itemizedDeductionCut`, `iraGiftToCharity`). NO
      // vintage bump: no figure an existing plan reads moved, and each new one prices only a plan that enters it.
      contentDigest: 2_555_084_567,
    })
  })
})

describe('stateTaxVintageStamp — the state-tax clock producer', () => {
  it('source-binds each field to the serialized per-state profile (STATE_TAX_PROFILES[state])', () => {
    expect(stateTaxVintageStamp()).toEqual({
      ncProfile: JSON.stringify(STATE_TAX_PROFILES.NC),
      paProfile: JSON.stringify(STATE_TAX_PROFILES.PA),
      flProfile: JSON.stringify(STATE_TAX_PROFILES.FL),
    })
  })

  it('is deterministic within a build (two calls, one stamp — the dirty-compare / round-trip guard depend on it)', () => {
    expect(stateTaxVintageStamp()).toEqual(stateTaxVintageStamp())
  })

  /**
   * THE WHOLE-SCHEDULE BINDING (074's law: a stamp nothing reads prices nothing): the NC rate is
   * HELD FORWARD (the hawk veto), so a FUTURE pinned step (the expected 3.49% self-correction)
   * changes an out-year the household prices while leaving the current-year rate untouched. The
   * profile is the WHOLE schedule, so such a step MOVES the fingerprint — a current-year scalar
   * would miss it and the saved vault would silently recompute with the new out-year rate.
   */
  it('a future rate step added to a held-forward schedule MOVES the NC fingerprint (the out-year step a scalar would miss)', () => {
    const before = stateTaxVintageStamp().ncProfile
    // Simulate a pinned 2030 step-down landing (the S6 self-correction path) WITHOUT mutating the
    // shipped constant: the fingerprint is over STATE_TAX_PROFILES.NC, whose rateSchedule IS
    // ncRateSchedule.value — a new step there changes the serialized profile.
    const withFutureStep = JSON.stringify({
      ...STATE_TAX_PROFILES.NC,
      rateSchedule: { steps: [...ncRateSchedule.value.steps, { fromYear: 2030, rate: 0.0349 }] },
    })
    expect(withFutureStep).not.toBe(before) // the clock WOULD fire on the real edit
  })
})

describe('dateVintageStamp — the fuck-off-date clock producer', () => {
  it('source-binds contributionYear to CONTRIBUTION_YEAR, blendSnapshotAsOf to the table aggregate, workingYearsVintage to the working-years stamp, and yieldTableAsOf to the yield table’s as-of date', () => {
    // Edited by the pay check's U13 (R18 names this assertion): the third field is the
    // working-years table's own stamp, read from its canonical export — never a re-typed literal.
    // The yearly yield build's U3 (KTD12): the fourth is the yield table's as-of date, read from its own export.
    expect(dateVintageStamp()).toEqual({
      contributionYear: CONTRIBUTION_YEAR,
      blendSnapshotAsOf: BLEND_SNAPSHOT_AS_OF,
      workingYearsVintage: WORKING_YEARS_VINTAGE,
      yieldTableAsOf: YIELD_TABLE_AS_OF,
    })
  })

  /**
   * THE STAMP↔CONTENT BINDING for the YIELD TABLE (the yearly yield build's KTD12 and R18): the as-of date moves when a
   * figure changes and only then, so a saved plan's re-entry hears that the estimate's figures were updated. Any change
   * to a row under an unchanged date fails here. The rows are typed by hand from the funds' documents (the module's
   * header has every distribution), never read back off the module (DND 012).
   */
  it('the table CONTENT is bound to YIELD_TABLE_AS_OF — a figure edit must move the as-of date (or consciously re-pin here)', () => {
    const content = Object.fromEntries(Object.entries(yieldTableConstants).map(([k, entry]) => [k, entry.value]))
    expect(
      { asOf: YIELD_TABLE_AS_OF, content },
      'The yield table’s figures changed under an unchanged YIELD_TABLE_AS_OF. If a figure moved (a re-verify over a new ' +
        'window), move the as-of date to the new window’s last day so every saved plan that reads the estimate hears it ' +
        '(R18) — THEN update this pin. A re-verify that confirms every figure moves neither.',
    ).toEqual({
      asOf: '2026-12-01',
      content: {
        // VTI: 0.9508 + 0.9982 + 1.0437 + 0.9555 = 3.9482 per share over $364.42; QDI 93.58% of income dividends × (1 − 0).
        stocks: { yield: 3.9482 / 364.42, qualifiedShare: 0.9358, distributionShare: 0 },
        // BND: twelve monthly dividends, 2.967469 per share, over $70.67.
        bonds: { yield: 2.967469 / 70.67, qualifiedShare: 0, distributionShare: 0 },
        // VMFXX: twelve monthly dividends, 0.036594023 per share, over its $1.00 NAV.
        cash: { yield: 0.036594023, qualifiedShare: 0, distributionShare: 0 },
      },
    })
  })

  it('each stored per-share total is the sum of the distributions the fund printed (typed by hand from its history)', () => {
    const sum = (xs: readonly number[]): number => xs.reduce((t, x) => t + x, 0)
    expect(sum([0.9508, 0.9982, 1.0437, 0.9555])).toBeCloseTo(3.9482, 12)
    expect(
      sum([0.246638, 0.24547, 0.227824, 0.250016, 0.241713, 0.247259, 0.24447, 0.25155, 0.252886, 0.248502, 0.256802, 0.254339]),
    ).toBeCloseTo(2.967469, 12)
    expect(
      sum([
        0.003187608, 0.003093063, 0.00275803, 0.003041408, 0.002936727, 0.003015783, 0.002935277, 0.003043029, 0.00307354,
        0.003037003, 0.003256266, 0.003216289,
      ]),
    ).toBeCloseTo(0.036594023, 14)
  })

  /**
   * THE STAMP↔CONTENT BINDING for the WORKING-YEARS table (the pay check's U13 / R20; the tax and
   * health twins above). The stamp is a bumpable string, not the table year, because the roll
   * tripwire holds `WORKING_YEARS_YEAR` equal to its siblings — so an in-year correction (a wage
   * base, an exempt amount) can only reach a saved plan's clock through a stamp bump, and this pin
   * makes forgetting that bump impossible: any change to the table's values under an unchanged
   * stamp fails here, with the maintenance contract in the message. The pinned digest was computed
   * from the values typed by hand from their primaries, not read back off the module (DND 012).
   */
  it('the table CONTENT is bound to WORKING_YEARS_VINTAGE — a value edit must bump the stamp (or consciously re-pin here)', () => {
    const fingerprint = JSON.stringify(
      Object.fromEntries(
        Object.entries(workingYearsConstants).map(([k, entry]) => [k, (entry as { value?: unknown }).value ?? null]),
      ),
    )
    // A cheap stable digest (djb2) — the pin is the stamp↔digest BINDING, not the bytes.
    let h = 5381
    for (let i = 0; i < fingerprint.length; i++) h = ((h * 33) ^ fingerprint.charCodeAt(i)) >>> 0
    expect(
      { stamp: WORKING_YEARS_VINTAGE, contentDigest: h },
      'The working-years table CONTENT (payroll tax, the earnings test) changed under an unchanged ' +
        'WORKING_YEARS_VINTAGE. If a real figure moved (a new year, an in-year correction), bump the stamp’s ' +
        'suffix letter (working-years-2026a → 2026b; a new year restarts at a) so every saved W-present plan’s ' +
        'clock fires (R20: never re-priced silently) — THEN update this pin. Only re-pin alone for a non-value edit.',
    ).toEqual({
      stamp: 'working-years-2027a',
      // Pinned 2026-10-30 (the pay check's Phase B): oasdiRate 0.062, oasdiWageBase 184,500, hiRate
      // 0.0145, additionalMedicareTax {0.009, 250,000, 200,000}, the exempt amounts {24,480, 65,160}
      // and the withholding rates {1 per 2, 1 per 3}.
      // Re-pinned 2026-12-23 WITH its stamp (2026a → 2027a): the 2027 wage base, 192,300, and exempt amounts {25,560, 67,920}
      // (91 FR 67380) joined as entries of their own, typed by hand into the digest; no 2026 figure moved.
      contentDigest: 313_782_555,
    })
  })
})

describe('healthcareVintageStamp — the healthcare clock producer (the trend unit closed the missing source-bind — the ultramode fold, 2026-07-19)', () => {
  it('source-binds EVERY field to its own canonical entry (a re-typed literal in the stamp = a clock that can never fire)', () => {
    // The one unanimous-material finding of the trend unit's review: this stamp had NO
    // source-bind block (the round-trip tests compared the stamp to its own output — the
    // insight-081 tautology), so a maintainer re-typing any field's literal here would
    // silently kill that field's staleness clock. Each expectation reads the CANONICAL
    // entry directly — per-figure provenance (insight 022), the taxVintageStamp idiom above.
    expect(healthcareVintageStamp()).toEqual({
      coverageYear: COVERAGE_YEAR,
      acaStatus: acaEnhancedSubsidyStatus.value.regime2026,
      acaVerifiedOn: acaEnhancedSubsidyStatus.value.verifiedOn,
      // The NEWEST guideline row's year (gap 6's U12): the coverage-2027 row, read from its own entry.
      fplGuidelineYear: federalPovertyGuidelines2026.value.guidelineYear,
      irmaaTopTierFrozenThrough: irmaa.value.topTierFrozenThrough,
      partBStandardMonthly: partB2026.value.standardPremiumMonthly,
      medicareExtrasTypicalVintage: medicareExtrasTypical.value.vintage,
      partBTrendVintage: medicareCostTrend.value.vintage,
    })
  })

  it('is deterministic within a build (two calls, one stamp — the dirty-compare / staleness reader depend on it)', () => {
    expect(healthcareVintageStamp()).toEqual(healthcareVintageStamp())
  })

  /**
   * THE STAMP↔CONTENT BINDING for the HEALTH table (the engine-domain council, 2026-09-27 — the
   * register's G1.2: the IRMAA commits changed pricing FIELDS — `billYear`, `lowerBoundInclusive`,
   * `lineIndexing` — with nothing red and no vintage move, because the health stamp keys on eight
   * fields and `constants.shape`'s `toMatchObject` admits extra ones). The tax table's twin above.
   * EXCLUDED on purpose: the ACA record's `verifiedOn` / `pendingExtension` — provenance that moves on
   * every monthly re-verify while the regime holds (its clock is deliberately quiet — staleness.ts).
   * A CONSTANTS-side tripwire only: an engine-CODE pricing change moves nothing here — that is the
   * engine-pricing ledger's gate (`src/engine/__tests__/pricingWitness.test.ts`).
   */
  it('the table CONTENT is bound to the stamp — a value edit must move a stamp field (or append an engine-pricing row, or consciously re-pin here)', () => {
    const fingerprint = JSON.stringify(
      Object.fromEntries(
        Object.entries(healthConstants).map(([k, entry]) => {
          const value = (entry as { value?: unknown }).value ?? null
          if (k !== 'acaEnhancedSubsidyStatus') return [k, value]
          const { verifiedOn: _v, pendingExtension: _p, ...rest } = value as Record<string, unknown>
          return [k, rest]
        }),
      ),
    )
    let h = 5381
    for (let i = 0; i < fingerprint.length; i++) h = ((h * 33) ^ fingerprint.charCodeAt(i)) >>> 0
    const { acaVerifiedOn: _provenance, ...stamp } = healthcareVintageStamp()
    expect(
      { stamp, contentDigest: h },
      'The health-table CONTENT changed under an unchanged vintage stamp. If a real figure moved, move the ' +
        'stamp field that dates it (COVERAGE_YEAR, a vintage string, the IRMAA freeze marker…) so every saved ' +
        'vault’s staleness clock fires — THEN update this pin. If the change is how the ENGINE prices a figure ' +
        '(a new field its code reads), append an ENGINE_PRICING_LEDGER row. Only re-pin alone for a non-value edit.',
    ).toEqual({
      stamp: {
        coverageYear: 2027,
        acaStatus: 'reverted to pre-ARPA (400% FPL cliff back; higher contribution %s)',
        fplGuidelineYear: 2026,
        irmaaTopTierFrozenThrough: 2027,
        partBStandardMonthly: 202.9,
        medicareExtrasTypicalVintage: 'extras-2026b',
        partBTrendVintage: 'medicare-trend-2026b',
      },
      // Pinned 2026-09-27 (the baseline, at ENGINE_PRICING_VERSION 10). Re-pinned 2026-12-04 (gap 6's U12): the 2026
      // poverty guidelines and Rev. Proc. 2026-26's table joined the table, and `fplGuidelineYear` moved 2025 → 2026.
      // Re-pinned 2026-12-04 (gap 6's U5 step (2)): the IRMAA tiers gained `statuteSingleAmount`, the schedule
      // `lineCpiBaseAugust`, and the realized CPI-U windows joined the table — fields the engine's new line method reads,
      // so ENGINE_PRICING_LEDGER row v17 (`medicare`) carries it; no published figure moved, so no stamp field does.
      // Re-pinned alone 2026-12-08 (b9-35, the copay clause's D7 gate): `costSharingReductionCeiling` joined the table, a
      // figure no run prices (`NOT_RUN_CONSUMED`; the tray's Roth notes read it), so no saved answer goes stale and no
      // stamp field moves.
      // Re-pinned 2026-12-19 with its stamp (`medicare-trend-2026b`): the near-term price rate went from 3.2% to 2.41% a year.
      // Re-pinned 2026-12-19: `marketplaceCostTrend` joined the table (how premiums and the required share grow);
      // ENGINE_PRICING_LEDGER row v25 (`aca`) discloses it, so no stamp field moves.
      // Re-pinned the same day: `personalMedicalTrend` joined it (row v26).
      // Re-pinned alone 2026-12-21 (his sit-down's note 26): `acaPtc`'s flag `slcspIsUserInput` is `slcspIsInput`, since B9
      // may fill the benchmark in. A name no code reads; no figure moved.
      // Re-pinned alone 2026-12-23 (b9-160, the build menu's Build 1): `longTermCareTrend` joined the table, the growth of a
      // long-term care cost above prices. Only a run that carries a care cost reads it, and no saved plan held one, so no
      // saved answer goes stale: no stamp field and no ENGINE_PRICING_LEDGER row (a later change to the figure ships one).
      // Re-pinned 2026-12-23 with `coverageYear` (2026 → 2027): the 2027 Part B premium is CMS's final $209.40, not the
      // Trustees' $209.50 (91 FR 74570). `partBTrendVintage` stays on purpose: it also dates the price path, which did not
      // move, and a bump would tell every saved plan that B9's inflation changed. ENGINE_PRICING_LEDGER row v30 (`medicare`)
      // discloses the 10 cents.
      contentDigest: 3_371_952_087,
    })
  })
})

describe('BLEND_SNAPSHOT_AS_OF — the derived table aggregate', () => {
  it('equals the MAX per-row asOf (derived, never hand-typed — a refresh pass that re-dates any row moves it with zero re-typing)', () => {
    const dates = TICKER_BLEND_ROWS.flatMap((r) => (r.asOf !== undefined ? [r.asOf] : []))
    expect(dates.length).toBeGreaterThan(0) // the fail-loud module guard is not vacuous
    expect(BLEND_SNAPSHOT_AS_OF).toBe([...dates].sort().at(-1))
  })

  it('is a plausible ISO date (the lexicographic max is only meaningful on ISO strings)', () => {
    expect(BLEND_SNAPSHOT_AS_OF).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
