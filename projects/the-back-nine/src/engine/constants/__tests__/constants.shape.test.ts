import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import {
  ALL_CONSTANTS,
  taxConstants,
  stateTaxConstants,
  healthConstants,
  contributionConstants,
  socialSecurityConstants,
  solverConstants,
  catchUpForAge,
  fraMonthsForBirthYear,
  PRICED_STATES,
  isPricedState,
  stateRateForYear,
  stateStandardDeductionFor,
  STATE_TAX_PROFILES,
  medicareCostTrend,
  partB2026,
  workingYearsConstants,
  WORKING_YEARS_YEAR,
  oasdiRate,
  oasdiWageBase,
  hiRate,
  additionalMedicareTax,
  earningsTestExemptAmounts,
  earningsTestWithholdingRates,
  niit,
  oasdiWageBase2027,
  earningsTestExemptAmounts2027,
  workingYearsRowsByYear,
  workingYearsRowFor,
  TAX_YEAR,
  federalTaxTablesByYear,
  CONTRIBUTION_YEAR,
  contributionLimitsByYear,
  contributionLimitsFor,
  irmaa,
  capitalLossLimit,
  charitableGiving,
  homeLoanInterestLimit,
  iraGiftToCharity,
  itemizedDeductionCut,
  medicalDeductionFloor,
  saltCap,
  yieldTableConstants,
  marketplaceConstants,
  YIELD_TABLE_VERIFIED_ON,
  federalPovertyGuidelinesByCoverageYear,
  acaApplicablePercentageByCoverageYear,
} from '../index'
import { isUnsourced, sourced, type OrdinaryBracket } from '../types'

const SRC = join(process.cwd(), 'src')

function walkTs(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      out.push(...walkTs(full))
    } else if (/\.tsx?$/.test(name)) {
      out.push(full)
    }
  }
  return out
}

describe('canonical constants — shape & provenance (contract #6)', () => {
  it('every entry carries a citation and a directional marker', () => {
    for (const [key, entry] of Object.entries(ALL_CONSTANTS)) {
      expect(typeof entry.citation, `${key}.citation`).toBe('string')
      expect(entry.citation.length, `${key}.citation non-empty`).toBeGreaterThan(0)
      expect(typeof entry.directionalUntilPinned, `${key}.directionalUntilPinned`).toBe('boolean')
    }
  })

  it('sourced figures read; unsourced gap sentinels THROW on read (burned/062)', () => {
    for (const [key, entry] of Object.entries(ALL_CONSTANTS)) {
      if (isUnsourced(entry)) {
        expect(() => entry.value, `${key} (gap) must throw on read`).toThrow(/not yet sourced/)
        expect(entry.pinTo.length, `${key}.pinTo`).toBeGreaterThan(0)
      } else {
        expect(() => entry.value, `${key} must not throw`).not.toThrow()
        expect(entry.value, `${key}.value defined`).toBeDefined()
      }
    }
  })

  it('every still-directional entry carries a directionalKind — the U14 mint predicate never guesses (S0, supersession item 5)', () => {
    // certification-pinnable → BLOCKS the consuming household's oracle token until the dated
    // event pins it; methodology-substrate → ships-disclosed, never blocks. An unclassified
    // directional entry would force the mint predicate to guess a household's honesty posture.
    for (const [key, entry] of Object.entries(ALL_CONSTANTS)) {
      if (entry.directionalUntilPinned) {
        expect(
          entry.directionalKind,
          `${key} is directional and MUST declare its kind (certification-pinnable | methodology-substrate)`,
        ).toMatch(/^(certification-pinnable|methodology-substrate)$/)
      }
    }
  })

  it('the Medicare-cost-trend entry is SOURCED (the trend sourcing unit, 2026-07-19) — the full premium vector pinned VERBATIM: CMS’s final 2027 premium, then Table V.E2 (insight 021)', () => {
    const entry = ALL_CONSTANTS['health.medicareCostTrend']
    expect(entry, 'health.medicareCostTrend registered').toBeDefined()
    expect(isUnsourced(entry!), 'the former gap sentinel is now a sourced table').toBe(false)
    const trend = medicareCostTrend.value
    // THE FULL-VECTOR PIN (insight 021 — anchors + structural invariants admit smooth
    // corruptions): every literal below is transcribed from docs/research/medicare-cost-trend.md
    // (Table V.E2 p.207, primary-verified byte-for-byte) — NEVER from the committed module, so
    // this test stays an independent transcription axis (DND-012). 2033 is $313.60 in the
    // primary; secondary press printing $313.65 loses (the packet's named discrepancy). 2027 alone is not V.E2's: it is
    // CMS's final premium (91 FR 74570, read 2026-12-23: "$209.40"; V.E2 projected $209.50), which is half of the $418.70
    // aged actuarial rate, $209.35, to the nearest 10 cents.
    expect(trend.premiums).toEqual([
      { calendarYear: 2027, nominalMonthly: 209.4 },
      { calendarYear: 2028, nominalMonthly: 224.5 },
      { calendarYear: 2029, nominalMonthly: 238.5 },
      { calendarYear: 2030, nominalMonthly: 255.5 },
      { calendarYear: 2031, nominalMonthly: 272.1 },
      { calendarYear: 2032, nominalMonthly: 290.2 },
      { calendarYear: 2033, nominalMonthly: 313.6 },
      { calendarYear: 2034, nominalMonthly: 338.5 },
      { calendarYear: 2035, nominalMonthly: 360.6 },
    ])
    // The CROSS-CONSTANT IDENTITY (insight 009's cross-table axis): V.E2's finalized 2026 row
    // ($202.90) IS partB2026.standardPremiumMonthly — the anchor is NOT re-typed in the trend
    // table (one home per figure, burned/057); the resolver binds it from partB2026.
    expect(trend.anchorYear).toBe(2026)
    expect(partB2026.value.standardPremiumMonthly).toBe(202.9)
    expect(trend.premiums.some((r) => r.calendarYear === 2026), 'the anchor row must NOT be re-typed here').toBe(false)
    // The macro assumptions, transcribed from the packet (the SSA index / III.B12 / §III.D):
    expect(trend.cpiNearTermAvg, '(123.87 / 100)^(1/9) − 1, the Social Security Trustees’ index 2026 to 2035').toBeCloseTo(1.2387 ** (1 / 9) - 1, 4)
    expect(trend.cpiNearTermAvg).toBe(0.0241)
    expect(trend.cpiUltimate).toBe(0.024)
    expect(trend.ultimateNominalGrowth).toBe(0.038)
    expect(trend.reportEdition).toBe(2026)
    // Unmoved by the 2027 premium on purpose: this stamp also dates the price path, which did not move (a bump would tell
    // every saved plan that B9's inflation changed). ENGINE_PRICING_LEDGER row v30 discloses the 10 cents.
    expect(trend.vintage).toBe('medicare-trend-2026b')
    // The surcharge lines are printed for bill 2026 and stay there: COVERAGE_YEAR moving to 2027 never re-dates them.
    expect(irmaa.value.billYear).toBe(2026)
    // THE V.E4 FULL-VECTOR PIN (the Part D sourcing pass, 2026-07-19 — insight 021 again):
    // transcribed from the primary PDF (Table V.E4 p.211–212) by the research pass, never from
    // the committed module. THE 2030 JUMP IS DATA (IRA §11201's 6% cap lapses; the 20%-of-bid
    // formula governs 2030+) — a smoothed or base-premium-derived table CANNOT reproduce it.
    expect(trend.partDIrmaa).toEqual([
      { calendarYear: 2027, addOnsMonthly: [15.4, 39.7, 64.0, 88.3, 96.4] },
      { calendarYear: 2028, addOnsMonthly: [16.3, 42.1, 67.9, 93.6, 102.2] },
      { calendarYear: 2029, addOnsMonthly: [17.3, 44.6, 71.9, 99.3, 108.4] },
      { calendarYear: 2030, addOnsMonthly: [51.7, 103.4, 155.1, 206.8, 224.0] },
      { calendarYear: 2031, addOnsMonthly: [53.5, 106.9, 160.4, 213.8, 231.6] },
      { calendarYear: 2032, addOnsMonthly: [53.7, 107.4, 161.1, 214.8, 232.7] },
      { calendarYear: 2033, addOnsMonthly: [55.5, 111.0, 166.5, 222.0, 240.5] },
      { calendarYear: 2034, addOnsMonthly: [56.6, 113.2, 169.8, 226.4, 245.3] },
      { calendarYear: 2035, addOnsMonthly: [58.4, 116.7, 175.1, 233.4, 252.9] },
    ])
    // The CROSS-CONSTANT IDENTITY for Part D (the 009 axis again): V.E4's 2026 row equals the
    // pinned irmaa.tiers Part D surcharges TO THE CENT (the researcher's (d) check) — the anchor
    // row is NOT re-typed in the trend table (one home per figure).
    expect(trend.partDIrmaa.some((r) => r.calendarYear === 2026), 'the Part D anchor row must NOT be re-typed here').toBe(false)
    // Provenance: pinned (the packet verified the primary byte-for-byte), derivations NAMED in
    // the note (022 — the uniform near-term average + the consumer-derived ultimate real growth).
    expect(medicareCostTrend.directionalUntilPinned).toBe(false)
    expect(medicareCostTrend.note).toMatch(/DERIVATION CHOICES/)
    expect(medicareCostTrend.citation).toMatch(/Table V\.E2/)
  })

  it('the formerly-unsourced tax gaps are now ALL SOURCED + pinned (U2 closed; the 2026-06-11 P1-exit pin pass)', () => {
    for (const key of [
      'ordinaryBracketsSingle',
      'age65AdditionSingle',
      'capitalGainsBreakpoints',
      'uniformLifetimeTableDivisors',
      'jointLifeLastSurvivorTable', // the last gap — closed in M6b
    ] as const) {
      const entry = taxConstants[key]
      expect(isUnsourced(entry), `${key} is sourced (not a throw-on-read gap)`).toBe(false)
      expect(() => entry.value, `${key} reads without throwing`).not.toThrow()
      expect(entry.directionalUntilPinned, `${key} pinned at the 2026-06-11 P1-exit pass (blind double-read vs the IRS/eCFR primaries)`).toBe(false)
    }
  })

  it('the Joint Life & Last Survivor grid (Table II) matches its independent oracle + the reg structure (M6b, DND/012)', () => {
    const entry = taxConstants.jointLifeLastSurvivorTable
    expect(isUnsourced(entry), 'JLLS is sourced (the last tax gap, closed in M6b)').toBe(false)
    if (isUnsourced(entry)) return // narrow the type
    const t = entry.value
    // Domain: owner 72..120, spouse 1..(owner-11); 49 owner rows, each the right width.
    expect([t.minOwnerAge, t.maxAge, t.minSpouseAge]).toEqual([72, 120, 1])
    expect(Object.keys(t.byOwnerThenSpouse)).toHaveLength(49)
    const cell = (owner: number, spouse: number) => t.byOwnerThenSpouse[owner]?.[spouse - t.minSpouseAge]
    // Independently-documented anchor cells (known BEFORE transcription — DND/012).
    expect(cell(75, 64), 'anchor owner75/spouse64').toBe(25.3)
    expect(cell(76, 60), 'anchor owner76/spouse60').toBe(28.2)
    // The eCFR-vs-Pub-590-B discrepancy resolution, pinned as a regression guard: the
    // authoritative reg prints (90,76) twice as 14.7; Pub 590-B's lone 14.8 was rejected.
    expect(cell(90, 76), 'eCFR (90,76) resolved over Pub 590-B 14.8').toBe(14.7)
    const ult = new Map(taxConstants.uniformLifetimeTableDivisors.value.map((r) => [r.age, r.divisor]))
    for (let owner = t.minOwnerAge; owner <= t.maxAge; owner++) {
      const row = t.byOwnerThenSpouse[owner]
      expect(row, `owner ${owner} row present`).toBeDefined()
      if (!row) continue
      expect(row.length, `owner ${owner} covers spouse 1..${owner - 11}`).toBe(owner - 11)
      // Relief-vs-ULT: the smallest stored gap (spouse = owner-11) yields a divisor ≥ ULT
      // (which bakes in a 10-yr-younger beneficiary), strictly larger below the terminal
      // convergence — so a >10yr-younger sole spouse is forced to distribute LESS, never more.
      const gap11 = row[row.length - 1] ?? 0
      const u = ult.get(owner) ?? 0
      expect(gap11 >= u, `JLLS(${owner},${owner - 11}) ≥ ULT(${owner})`).toBe(true)
      if (owner <= 110) expect(gap11 > u, `JLLS(${owner},${owner - 11}) > ULT(${owner})`).toBe(true)
      // Monotone non-increasing as the spouse ages; finite 1-decimals > 0 (DND/009).
      for (let i = 0; i < row.length; i++) {
        const v = row[i] ?? NaN
        expect(Number.isFinite(v) && v > 0 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9).toBe(true)
        if (i > 0) expect((row[i] ?? 0) <= (row[i - 1] ?? 0), `owner ${owner} monotone at spouse ${i + 1}`).toBe(true)
      }
    }
  })

  it('the sourced tax gaps carry their landmine-guarding shapes (a "half of MFJ" regression fails loud)', () => {
    const single = taxConstants.ordinaryBracketsSingle.value
    expect(single).toHaveLength(7)
    expect(single[6]?.upTo, 'top bracket never capped (no Infinity/NaN)').toBeNull()
    // 35% single edge is $640,600 — NOT ½ of MFJ's $768,700 (the documented landmine).
    expect(single[5]?.upTo).toBe(640_600)
    // The most a loss takes off other income in a year (§1211(b)(1)): $3,000 joint or single, never the $1,500 of a married
    // person's separate return, which the engine never files.
    expect(taxConstants.capitalLossLimit.value).toBe(3_000)
    expect(taxConstants.capitalLossLimit.directionalUntilPinned).toBe(false)
    // single age-65 addition is $2,050 — not the MFJ $1,650, not the $6k senior bonus.
    expect(taxConstants.age65AdditionSingle.value).toBe(2_050)

    const cg = taxConstants.capitalGainsBreakpoints.value
    expect(cg.single.fifteenRateUpTo, 'single 15%-top is NOT ½ of MFJ 613,700').toBe(545_500)
    expect(cg.mfj.zeroRateUpTo).toBe(98_900)

    const ult = taxConstants.uniformLifetimeTableDivisors.value
    expect(ult).toHaveLength(49)
    expect(ult.find((r) => r.age === 75)?.divisor, 'Pub 590-B worked-example anchor').toBe(24.6)
    expect(ult.find((r) => r.age === 72)?.divisor, 'post-2022 table (pre-2022 was 25.6)').toBe(27.4)
    expect(ult[ult.length - 1], 'terminal "120 and over" clamp bucket').toEqual({ age: 120, divisor: 2.0 })
  })

  it('the 2027 federal figures are Rev. Proc. 2026-35’s own, and every bracket edge gives back its printed “tax is” base (DND 012)', () => {
    // Typed from the Rev. Proc. (I.R.B. 2026-48, §3.01 Tables 1 and 3, §3.03, §3.15; read 2026-12-23), never from the module.
    const joint = taxConstants.ordinaryBracketsMFJ2027.value
    const single = taxConstants.ordinaryBracketsSingle2027.value
    const rates = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]
    const typed = (tops: readonly number[]) => rates.map((rate, i) => ({ rate, upTo: tops[i] ?? null }))
    expect(joint).toEqual(typed([25_600, 104_050, 218_250, 416_650, 529_100, 793_650]))
    expect(single).toEqual(typed([12_800, 52_025, 109_125, 208_325, 264_550, 661_375]))
    // The second axis: the tax below each edge, worked from the edges and rates here, is the dollar figure the same tables
    // print beside it ("$11,974.00 plus 22% of the excess over $104,050"). One mistyped edge reds the figures after it.
    const taxAtEdges = (bands: readonly OrdinaryBracket[]): number[] => {
      let from = 0
      let tax = 0
      return bands.flatMap((b) => {
        if (b.upTo === null) return []
        tax += (b.upTo - from) * b.rate
        from = b.upTo
        return [Math.round(tax * 100) / 100]
      })
    }
    expect(taxAtEdges(joint)).toEqual([2_560, 11_974, 37_098, 84_714, 120_698, 213_290.5])
    expect(taxAtEdges(single)).toEqual([1_280, 5_987, 18_549, 42_357, 60_349, 199_237.75])
    // The landmine holds in 2027: the single 35% edge is not half of the joint one ($396,825 is the separate filer's).
    expect(single[5]!.upTo).not.toBe(joint[5]!.upTo! / 2)

    expect(taxConstants.standardDeductionMFJ2027.value).toBe(33_200)
    expect(taxConstants.standardDeductionSingle2027.value).toBe(16_600)
    expect(taxConstants.age65AdditionMFJ2027.value).toBe(1_700)
    expect(taxConstants.age65AdditionSingle2027.value).toBe(2_100)
    const gains = taxConstants.capitalGainsBreakpoints2027.value
    expect(gains).toEqual({
      single: { zeroRateUpTo: 51_050, fifteenRateUpTo: 563_200 },
      mfj: { zeroRateUpTo: 102_100, fifteenRateUpTo: 633_600 },
    })
    // The trap: the joint 0% gains top is NOT the 12% bracket's top (the 2025 law gave only the 10% and 12% tops the earlier base).
    expect(gains.mfj.zeroRateUpTo).not.toBe(joint[1]!.upTo)

    for (const [key, entry] of Object.entries(taxConstants)) {
      if (!key.endsWith('2027')) continue
      expect(entry.directionalUntilPinned, `${key} is primary-read`).toBe(false)
      expect(entry.citation, `${key} carries its dated primary read`).toMatch(/Rev\. Proc\. 2026-35.*read 2026-12-23/)
    }
  })

  it('every table keyed by year holds the registry’s own entries, oldest first, and ends at its own year constant', () => {
    // A bumped year with no row, or a row pointing at last year's entry, prices the new year on the old figures in silence.
    expect(federalTaxTablesByYear.map((r) => r.taxYear)).toEqual([2026, 2027])
    expect(federalTaxTablesByYear.at(-1)!.taxYear).toBe(TAX_YEAR)
    const t = taxConstants
    const [t26, t27] = [federalTaxTablesByYear[0]!, federalTaxTablesByYear[1]!]
    for (const [held, entry] of [
      [t26.brackets.mfj, t.ordinaryBracketsMFJ], [t26.brackets.single, t.ordinaryBracketsSingle],
      [t26.standardDeduction.mfj, t.standardDeductionMFJ], [t26.standardDeduction.single, t.standardDeductionSingle],
      [t26.age65Addition.mfj, t.age65AdditionMFJ], [t26.age65Addition.single, t.age65AdditionSingle],
      [t26.gains, t.capitalGainsBreakpoints],
      [t27.brackets.mfj, t.ordinaryBracketsMFJ2027], [t27.brackets.single, t.ordinaryBracketsSingle2027],
      [t27.standardDeduction.mfj, t.standardDeductionMFJ2027], [t27.standardDeduction.single, t.standardDeductionSingle2027],
      [t27.age65Addition.mfj, t.age65AdditionMFJ2027], [t27.age65Addition.single, t.age65AdditionSingle2027],
      [t27.gains, t.capitalGainsBreakpoints2027],
    ] as const) {
      expect(held).toBe(entry)
    }

    expect(workingYearsRowsByYear.map((r) => r.calendarYear)).toEqual([2026, 2027])
    expect(workingYearsRowsByYear.at(-1)!.calendarYear).toBe(WORKING_YEARS_YEAR)
    expect(workingYearsRowsByYear.map((r) => r.wageBase)).toEqual([oasdiWageBase, oasdiWageBase2027])
    expect(workingYearsRowsByYear.map((r) => r.exemptAmounts)).toEqual([earningsTestExemptAmounts, earningsTestExemptAmounts2027])

    const c = contributionConstants
    expect(contributionLimitsByYear.map((r) => r.year)).toEqual([2026, 2027])
    expect(contributionLimitsByYear.at(-1)!.year).toBe(CONTRIBUTION_YEAR)
    expect(contributionLimitsByYear.map((r) => [r.employerPlan, r.ira, r.annualAdditions415c, r.hsa])).toEqual([
      [c.employerPlan2026, c.ira2026, c.annualAdditions415c2026, c.hsa2026],
      [c.employerPlan2027, c.ira2027, c.annualAdditions415c2027, c.hsa2027],
    ])

    // The pickers: the newest row at or before the year, the oldest for an earlier one, and never a quiet answer to a bad year.
    for (const [asked, read] of [[2020, 2026], [2026, 2026], [2027, 2027], [2028, 2027], [2060, 2027]] as const) {
      expect(workingYearsRowFor(asked).calendarYear, `working years ${asked}`).toBe(read)
      expect(contributionLimitsFor(asked).year, `deposit limits ${asked}`).toBe(read)
    }
    for (const bad of [Number.NaN, 2027.5]) {
      expect(() => workingYearsRowFor(bad)).toThrow(/integer/)
      expect(() => contributionLimitsFor(bad)).toThrow(/integer/)
    }
  })

  it('the ACA legislative entry carries reVerifyEveryBuild (the CI gate hooks this)', () => {
    expect(healthConstants.acaEnhancedSubsidyStatus.reVerifyEveryBuild).toBe(true)
  })

  it('the ACA applicable-% table is contiguous, monotone, and matches its Rev. Proc. 2025-25 anchors (U3·M1, DND/012)', () => {
    const entry = healthConstants.acaApplicablePercentage
    expect(entry.directionalUntilPinned, 'pinned at the 2026-06-11 P1-exit pass').toBe(false)
    expect(entry.reVerifyEveryBuild, 'legislatively gated (the cliff can flip)').toBe(true)
    const t = entry.value
    expect(t.cliffFplFraction, '400% cliff (2026 reverted regime)').toBe(4.0)
    expect(t.eligibilityFloorFplFraction, '100% FPL PTC floor').toBe(1.0)
    expect(t.bands).toHaveLength(6)
    // Pin BOTH endpoints of EVERY band (externally-derived from Rev. Proc. 2025-25 — DND/012),
    // so an in-order single-digit corruption of an interior bound fails loud (M1 review). The
    // contiguity/monotonicity checks below are an independent cross-axis, not the only guard.
    expect(t.bands.map((b) => b.applicablePctLow)).toEqual([2.1, 3.14, 4.19, 6.6, 8.44, 9.96])
    expect(t.bands.map((b) => b.applicablePctHigh)).toEqual([2.1, 4.19, 6.6, 8.44, 9.96, 9.96])
    expect(t.bands[1]?.applicablePctLow, 'the one value this milestone had to fetch (133% lower bound)').toBe(3.14)
    t.bands.forEach((b, i) => {
      expect(Number.isFinite(b.fplFractionLow) && Number.isFinite(b.fplFractionHigh)).toBe(true)
      expect(b.fplFractionHigh !== null && b.fplFractionHigh > b.fplFractionLow, `band ${i} width > 0`).toBe(true)
      expect(b.applicablePctHigh >= b.applicablePctLow, `band ${i} non-decreasing within`).toBe(true)
      expect(b.applicablePctLow >= 0 && b.applicablePctHigh <= 100, `band ${i} a valid %`).toBe(true)
      const prev = t.bands[i - 1]
      if (prev) {
        expect(prev.fplFractionHigh, `band ${i} contiguous with prev`).toBe(b.fplFractionLow)
        expect(b.applicablePctLow >= prev.applicablePctHigh, `band ${i} non-decreasing across`).toBe(true)
      }
    })
    expect(t.bands[t.bands.length - 1]?.fplFractionHigh, 'top band ends at the cliff').toBe(t.cliffFplFraction)
  })

  it('the ENHANCED ACA applicable-% table (ARPA/IRA, the toggle regime) has NO cliff + a flat-8.5% open top band, verbatim from §36B(b)(3)(A)(iii) (U3·E, DND/012)', () => {
    const entry = healthConstants.acaApplicablePercentageEnhanced
    expect(entry.directionalUntilPinned, 'pinned 2026-06-11 (verbatim §36B(b)(3)(A)(iii); reVerifyEveryBuild still gates the live regime)').toBe(false)
    expect(entry.reVerifyEveryBuild, 'legislatively gated (the 2026 extension is pending/retroactive)').toBe(true)
    const t = entry.value
    // The defining structural facts: NO cliff (null), and the 100%-FPL Medicaid floor still applies.
    expect(t.cliffFplFraction, 'enhanced regime has NO 400% cliff').toBeNull()
    expect(t.eligibilityFloorFplFraction, '100% FPL PTC floor (Medicaid below)').toBe(1.0)
    expect(t.bands).toHaveLength(6)
    // Pin EVERY band value, externally-derived from the statute (DND/012) — an in-order single-digit
    // corruption of any interior bound fails loud.
    expect(t.bands.map((b) => b.fplFractionLow)).toEqual([0, 1.5, 2.0, 2.5, 3.0, 4.0])
    expect(t.bands.map((b) => b.fplFractionHigh)).toEqual([1.5, 2.0, 2.5, 3.0, 4.0, null])
    expect(t.bands.map((b) => b.applicablePctLow)).toEqual([0, 0, 2.0, 4.0, 6.0, 8.5])
    expect(t.bands.map((b) => b.applicablePctHigh)).toEqual([0, 2.0, 4.0, 6.0, 8.5, 8.5])
    // The open top band: "400% and higher" is FLAT 8.5% (fplFractionHigh null, low === high).
    const top = t.bands[t.bands.length - 1]
    expect(top?.fplFractionHigh, 'open top band').toBeNull()
    expect(top?.applicablePctLow === top?.applicablePctHigh, 'top band is flat (8.5%)').toBe(true)
    // The invariant generalizes (cf. the reverted table line above): the top band ends exactly
    // where the cliff begins — here both are null (no cliff, open band).
    expect(top?.fplFractionHigh, 'top band high === cliffFplFraction (null === null)').toBe(t.cliffFplFraction)
    t.bands.forEach((b, i) => {
      const prev = t.bands[i - 1]
      if (prev) {
        expect(prev.fplFractionHigh, `band ${i} contiguous`).toBe(b.fplFractionLow)
        // Internal continuity (insight 009 self-check): each band's initial % === the prior band's
        // final %, so the sliding scale is continuous (0,0,2,4,6,8.5) — no transcription jump.
        expect(b.applicablePctLow, `band ${i} continuous % (initial === prior final)`).toBe(prev.applicablePctHigh)
      }
      // DND/009 finiteness: every % finite; fplFractionHigh finite OR the open-band null.
      expect(Number.isFinite(b.applicablePctLow) && Number.isFinite(b.applicablePctHigh)).toBe(true)
      expect(b.fplFractionHigh === null || Number.isFinite(b.fplFractionHigh)).toBe(true)
    })
    // Cross-table identity: the enhanced regime is strictly MORE generous than the 2026 reverted
    // table at a shared FPL edge (at 200% FPL: enhanced 2.0% vs reverted 6.6% required contribution).
    const reverted = healthConstants.acaApplicablePercentage.value
    const enhAt200 = t.bands.find((b) => b.fplFractionHigh === 2.0)?.applicablePctHigh
    const revAt200 = reverted.bands.find((b) => b.fplFractionHigh === 2.0)?.applicablePctHigh
    expect(enhAt200 !== undefined && revAt200 !== undefined && enhAt200 < revAt200, 'enhanced more generous at 200% FPL').toBe(true)
  })

  it('the 2025 HHS FPL guidelines reconstruct household sizes + derive the 400% cliff exactly (U3·M1)', () => {
    const entry = healthConstants.federalPovertyGuidelines
    expect(entry.directionalUntilPinned).toBe(false)
    const t = entry.value
    expect(t.guidelineYear, '2025 guidelines drive 2026 coverage').toBe(2025)
    expect(t.base, 'household-of-1 base').toBe(15_650)
    expect(t.perAdditionalPerson, 'per-additional-person increment').toBe(5_500)
    const fpl = (n: number) => t.base + (n - 1) * t.perAdditionalPerson
    expect(fpl(2), 'household-of-2').toBe(21_150)
    // Cross-table identity (insight 009): the 400% cliff dollar is DERIVED, not stored —
    // 4.0 × FPL(2) = 84,600 (the figure the old rounded constant hard-coded). The reverted regime
    // always carries a NUMERIC cliff (only the enhanced regime's cliffFplFraction is null).
    const revertedCliff = healthConstants.acaApplicablePercentage.value.cliffFplFraction
    expect(revertedCliff, 'reverted regime carries a numeric 400% cliff').toBe(4.0)
    expect(fpl(2) * (revertedCliff ?? 0)).toBe(84_600)
    expect(Number.isFinite(t.base) && t.base > 0).toBe(true)
    expect(Number.isFinite(t.perAdditionalPerson) && t.perAdditionalPerson > 0).toBe(true)
  })

  it('the drug plan, the supplement and out-of-pocket growth, typed from docs/research/health-cost-growth.md (DND 012)', () => {
    const t = healthConstants.personalMedicalTrend.value
    // Table V.E2 p.207, verbatim, 2027 to 2035.
    expect(t.partDBase.map((r) => [r.calendarYear, r.nominalMonthly])).toEqual([
      [2027, 41.33], [2028, 43.81], [2029, 46.44], [2030, 68.93], [2031, 71.27], [2032, 71.59], [2033, 74.01], [2034, 75.48], [2035, 77.81],
    ])
    expect(t.partDAfter).toBeCloseTo(1.041 / 1.024 - 1, 3)
    // Figure II.F2, 2025 dollars a month: 295.0 (2026), 344.5 (2035), 485.6 (2050), 636.0 (2070).
    expect(t.costSharing.map((r) => r.throughYear)).toEqual([2035, 2050, null])
    const published = [(344.5 / 295) ** (1 / 9), (485.6 / 344.5) ** (1 / 15), (636 / 485.6) ** (1 / 20)]
    t.costSharing.forEach((r, i) => expect(r.overPrices).toBeCloseTo(published[i]! - 1, 3))
    // CMS, out-of-pocket per person, $1,826 (2026) to $2,512 (2034), over its 2.41% CPI-U.
    expect(t.outOfPocketBefore65).toBeCloseTo((2_512 / 1_826) ** (1 / 8) / 1.0241 - 1, 3)
  })

  it('the chained index’s gap to prices, worked from CBO’s February 2026 index levels (DND 012)', () => {
    const t = taxConstants.chainedIndexGap
    expect(t.directionalUntilPinned).toBe(false)
    // Chained CPI-U 183.112 (2026) to 223.479 (2036); CPI-U 331.807 to 416.542.
    const keptADecade = 223.479 / 183.112 / (416.542 / 331.807)
    expect(t.value.realShrinkPerYear).toBeCloseTo(1 - keptADecade ** (1 / 10), 4)
  })

  it('marketplace growth, typed from docs/research/health-cost-growth.md (DND 012): the published step and the three pins', () => {
    const t = healthConstants.marketplaceCostTrend
    expect(t.directionalUntilPinned).toBe(false)
    expect(t.value.publishedSteps).toEqual([{ calendarYear: 2027, monthlyBefore: 624, monthly: 703 }])
    expect(t.value.pins.map((p) => [p.calendarYear, p.premiumOverPrices, p.premiumOverIncome])).toEqual([
      [2036, 0.022, 0.0094],
      [2050, 0.019, 0.007],
      [2100, 0.017, 0.004],
    ])
    // CBO's benchmark at age 21, $5,950 (2027) to $8,850 (2036), over its CPI-U of 2.27% a year.
    expect((8_850 / 5_950) ** (1 / 9) / 1.0227 - 1).toBeCloseTo(0.022, 3)
    // The Trustees' health sector: 4.3% in 2050 and 4.1% in 2100, over 2.4% prices.
    expect(1.043 / 1.024 - 1).toBeCloseTo(0.019, 3)
    expect(1.041 / 1.024 - 1).toBeCloseTo(0.017, 3)
  })

  it('gap 6’s U12: the 2026 HHS guidelines (coverage 2027) and Rev. Proc. 2026-26’s table, keyed by coverage year, typed from the primaries (DND/012)', () => {
    // HHS, 91 FR 1797 (2026-01-15), 48 states + DC: 1 → 15,960 … 8 → 55,720, +5,680 per person.
    const g = healthConstants.federalPovertyGuidelines2026
    expect(g.directionalUntilPinned).toBe(false)
    expect(g.value).toEqual({ guidelineYear: 2026, base: 15_960, perAdditionalPerson: 5_680 })
    const published = [15_960, 21_640, 27_320, 33_000, 38_680, 44_360, 50_040, 55_720]
    published.forEach((dollars, i) => expect(g.value.base + i * g.value.perAdditionalPerson, `household of ${i + 1}`).toBe(dollars))
    // Rev. Proc. 2026-26 §3.01, every band's both endpoints (initial / final).
    const t = healthConstants.acaApplicablePercentage2027
    expect(t.directionalUntilPinned).toBe(false)
    expect(t.reVerifyEveryBuild, 'legislatively gated, as its 2026 sibling').toBe(true)
    expect(t.value.bands.map((b) => b.applicablePctLow)).toEqual([2.15, 3.23, 4.3, 6.78, 8.66, 10.22])
    expect(t.value.bands.map((b) => b.applicablePctHigh)).toEqual([2.15, 4.3, 6.78, 8.66, 10.22, 10.22])
    // Same edges, cliff and floor as the 2026 row: a re-index moves percentages, never the bands' poverty-line edges.
    const r2026 = healthConstants.acaApplicablePercentage.value
    expect(t.value.bands.map((b) => [b.fplFractionLow, b.fplFractionHigh])).toEqual(r2026.bands.map((b) => [b.fplFractionLow, b.fplFractionHigh]))
    expect(t.value.cliffFplFraction).toBe(4.0)
    expect(t.value.eligibilityFloorFplFraction).toBe(1.0)
    // The keyed lists: ascending coverage years, each guideline row read the January before its coverage year.
    expect(federalPovertyGuidelinesByCoverageYear.map((r) => [r.coverageYear, r.entry.value.guidelineYear])).toEqual([
      [2026, 2025],
      [2027, 2026],
    ])
    expect(acaApplicablePercentageByCoverageYear.map((r) => r.coverageYear)).toEqual([2026, 2027])
    expect(acaApplicablePercentageByCoverageYear[0]!.entry).toBe(healthConstants.acaApplicablePercentage)
    expect(acaApplicablePercentageByCoverageYear[1]!.entry).toBe(t)
  })

  it('the IRMAA schedule is monotone, MFJ=2×single for tiers 1–4 (frozen top breaks it), ties to partB2026 (U3·M1, DND/012)', () => {
    const entry = healthConstants.irmaa
    expect(entry.directionalUntilPinned).toBe(false)
    const t = entry.value
    expect(t.magiLookbackYears, '2026 IRMAA ← 2024 MAGI').toBe(2)
    expect(t.perPerson).toBe(true)
    expect(t.topTierFrozenThrough).toBe(2027)
    expect(t.rothConversionIsSsa44LifeChangingEvent, 'a conversion cannot be appealed away').toBe(false)
    expect(t.tiers).toHaveLength(5)
    // Pin EVERY tier's four values (externally-derived from CMS — DND/012), so an in-order
    // single-digit corruption of an INTERIOR tier fails loud (M1 review). The cost-share +
    // MFJ=2× identities below are independent cross-axes, not the only guard.
    expect(t.tiers[0]).toMatchObject({ singleMagiThreshold: 109_000, mfjMagiThreshold: 218_000, partBSurchargeMonthly: 81.2, partDSurchargeMonthly: 14.5 })
    expect(t.tiers[4]).toMatchObject({ singleMagiThreshold: 500_000, mfjMagiThreshold: 750_000, partBSurchargeMonthly: 487.0, partDSurchargeMonthly: 91.0 })
    expect(t.tiers.map((x) => x.singleMagiThreshold)).toEqual([109_000, 137_000, 171_000, 205_000, 500_000])
    expect(t.tiers.map((x) => x.mfjMagiThreshold)).toEqual([218_000, 274_000, 342_000, 410_000, 750_000])
    expect(t.tiers.map((x) => x.partBSurchargeMonthly)).toEqual([81.2, 202.9, 324.6, 446.3, 487.0])
    expect(t.tiers.map((x) => x.partDSurchargeMonthly)).toEqual([14.5, 37.5, 60.4, 83.3, 91.0])
    const base = healthConstants.partB2026.value.standardPremiumMonthly
    const fullCost = base / 0.25 // the implied 100% Part B cost ($811.60)
    const expectedPct = [0.35, 0.5, 0.65, 0.8, 0.85]
    t.tiers.forEach((tier, i) => {
      expect(Number.isFinite(tier.singleMagiThreshold) && tier.singleMagiThreshold > 0).toBe(true)
      expect(Number.isFinite(tier.partBSurchargeMonthly) && tier.partBSurchargeMonthly > 0).toBe(true)
      expect(Number.isFinite(tier.partDSurchargeMonthly) && tier.partDSurchargeMonthly > 0).toBe(true)
      const prev = t.tiers[i - 1]
      if (prev) {
        expect(tier.singleMagiThreshold > prev.singleMagiThreshold, `tier ${i} single ascending`).toBe(true)
        expect(tier.mfjMagiThreshold > prev.mfjMagiThreshold, `tier ${i} mfj ascending`).toBe(true)
        expect(tier.partBSurchargeMonthly > prev.partBSurchargeMonthly, `tier ${i} Part B ascending`).toBe(true)
        expect(tier.partDSurchargeMonthly > prev.partDSurchargeMonthly, `tier ${i} Part D ascending`).toBe(true)
      }
      // Internal cost-share identity (insight 009): base + surcharge ≈ published % × full cost.
      const pct = expectedPct[i] ?? 0
      expect(base + tier.partBSurchargeMonthly, `tier ${i} Part B total ties to ${pct * 100}%`).toBeCloseTo(pct * fullCost, 0)
    })
    // MFJ = 2× single for tiers 1–4; the frozen top tier deliberately breaks it (750k ≠ 2×500k).
    for (let i = 0; i < 4; i++) {
      const tier = t.tiers[i]
      if (tier) expect(tier.mfjMagiThreshold, `tier ${i} MFJ = 2× single`).toBe(2 * tier.singleMagiThreshold)
    }
    const top = t.tiers[4]
    if (top) expect(top.mfjMagiThreshold, 'frozen top tier breaks 2×').toBeLessThan(2 * top.singleMagiThreshold)
  })

  it('the statute’s own amounts and base August (42 U.S.C. 1395r(i)(2)(A), (3)(C)(i)(III), (5)(A); gap 6’s U5 step (2)): $85,000 / $107,000 / $133,500 / $160,000 / $500,000, indexed from August 2018; the realized CPI-U windows run August 2018 to August 2026, twelve months each, October 2025 the one month BLS never published', () => {
    const t = healthConstants.irmaa.value
    expect(t.tiers.map((x) => x.statuteSingleAmount)).toEqual([85_000, 107_000, 133_500, 160_000, 500_000])
    expect(t.tiers.map((x) => x.lineIndexing)).toEqual(['cpi-lagged', 'cpi-lagged', 'cpi-lagged', 'cpi-lagged', 'frozen-then-cpi'])
    expect(t.lineCpiBaseAugust).toBe(2018)
    const w = healthConstants.cpiUAugustWindows
    expect(w.directionalUntilPinned).toBe(false)
    expect(w.value.map((x) => x.augustYear)).toEqual([2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026])
    for (const x of w.value) {
      expect(x.septemberToAugust, `August ${x.augustYear}`).toHaveLength(12)
      for (const v of x.septemberToAugust) if (v !== null) expect(v > 200 && v < 400, `August ${x.augustYear}: ${v}`).toBe(true)
    }
    const missing = w.value.flatMap((x) => x.septemberToAugust.flatMap((v, i) => (v === null ? [`${x.augustYear}:${i}`] : [])))
    expect(missing, 'only October 2025 (the August-2026 window, index 1)').toEqual(['2026:1'])
    // Spot pins at the window edges (BLS CUUR0000SA0): September 2017 and August 2018 open and close the base window,
    // August 2026 closes the newest — a transposed or shifted window reds here before it can move a line.
    expect([w.value[0]!.septemberToAugust[0], w.value[0]!.septemberToAugust[11], w.value[8]!.septemberToAugust[11]]).toEqual([246.819, 252.146, 334.98])
  })

  it('the senior-bonus phase-out is PER PERSON — the fully-gone ceilings are start + $6,000 ÷ 6 %, one per filing status, never a both-65 $350k (Schedule 1-A lines 32–37)', () => {
    const sb = taxConstants.seniorBonus.value
    expect(sb.fullyGoneAbove.mfj).toBe(250_000)
    expect(sb.fullyGoneAbove.single).toBe(175_000)
    // The derived identity: each ceiling is where ONE person's line 35 reaches zero.
    expect(sb.phaseOutStart.mfj + sb.perPerson65Plus / sb.phaseOutRatePerDollar).toBeCloseTo(sb.fullyGoneAbove.mfj, 6)
    expect(sb.phaseOutStart.single + sb.perPerson65Plus / sb.phaseOutRatePerDollar).toBeCloseTo(sb.fullyGoneAbove.single, 6)
    expect(Object.keys(sb.fullyGoneAbove).sort(), 'no count-keyed ceiling survives').toEqual(['mfj', 'single'])
  })

  it('the senior-bonus availability window is SYMMETRICALLY pinned — the engine consumes BOTH ends (the sunset unit, council 2026-07-09)', () => {
    // taxCore.seniorBonusFor prices the bonus only in [effectiveFrom .. sunsetAfter]; these
    // are priced figures (insight 074's inverse), so both ends get the dated-figure pin —
    // stripping either one fails the consumer's fail-loud guard AND this pin.
    expect(taxConstants.seniorBonus.effectiveFrom).toBe(2025)
    expect(taxConstants.seniorBonus.sunsetAfter).toBe(2028)
  })

  it('ALL_CONSTANTS is DERIVED from the tables, never hand-listed (burned/061)', () => {
    const expected =
      Object.keys(taxConstants).length +
      Object.keys(stateTaxConstants).length +
      Object.keys(healthConstants).length +
      Object.keys(contributionConstants).length +
      Object.keys(socialSecurityConstants).length +
      Object.keys(solverConstants).length +
      Object.keys(workingYearsConstants).length +
      Object.keys(yieldTableConstants).length +
      Object.keys(marketplaceConstants).length
    expect(Object.keys(ALL_CONSTANTS).length).toBe(expected)
  })

  it('the yield table is a market snapshot outside tax.* (the yearly yield build’s KTD3): three sleeves, each disclosed-never-blocking, each read from its fund’s own documents', () => {
    expect(Object.keys(yieldTableConstants)).toEqual(['stocks', 'bonds', 'cash'])
    expect(Object.keys(ALL_CONSTANTS).filter((k) => k.startsWith('yieldTable.'))).toEqual(['yieldTable.stocks', 'yieldTable.bonds', 'yieldTable.cash'])
    // Never a tax.* entry: the tax tables' values feed the tax vintage digest, and a fund's payout is no statute.
    expect(Object.keys(taxConstants).some((k) => /yield/i.test(k))).toBe(false)
    const funds = { stocks: '/etfs/profile/vti', bonds: '/etfs/profile/bnd', cash: '/mutual-funds/profile/vmfxx' } as const
    for (const [sleeve, entry] of Object.entries(yieldTableConstants)) {
      // A market snapshot has no pin event: directional, the substrate kind (flipping the flag to clear a gate is laundering).
      expect(entry.directionalUntilPinned, sleeve).toBe(true)
      expect(entry.directionalKind, sleeve).toBe('methodology-substrate')
      expect(entry.pinTo, `${sleeve} names its fund's page`).toContain(funds[sleeve as keyof typeof funds])
      expect(entry.pinTo, `${sleeve} names the qualified-dividend data`).toContain('qdi-yearend-qualified-dividend-income')
      expect(entry.citation, `${sleeve} names its read date`).toContain(`read ${YIELD_TABLE_VERIFIED_ON}`)
      expect(entry.citation, `${sleeve} names its window`).toMatch(/twelve/)
      const { yield: rate, qualifiedShare, distributionShare } = entry.value
      // Each a fraction: the yield of the opening balance, the two shares of that whole yield (R6), never above it together.
      expect(rate > 0 && rate < 0.2, `${sleeve} yield ${rate}`).toBe(true)
      expect(qualifiedShare >= 0 && distributionShare >= 0 && qualifiedShare + distributionShare <= 1, sleeve).toBe(true)
    }
    // Bond and money-market funds pay no qualified dividends (Vanguard's 2025 QDI entries are blank).
    expect(yieldTableConstants.bonds.value.qualifiedShare).toBe(0)
    expect(yieldTableConstants.cash.value.qualifiedShare).toBe(0)
  })

  it('the working-years payroll figures are the primaries’ own, each from a dated read (§3101; FR Doc 2025-19763 and, for 2027, 2026-21796; the Form 8959 instructions)', () => {
    // Typed from the primaries (DND 012), never from the module: 26 U.S.C. §3101(a) "6.2 percent",
    // §3101(b)(1) "1.45 percent", §3101(b)(2) "0.9 percent … (A) … joint return, $250,000, … (C) in
    // any other case, $200,000"; FR Doc 2025-19763 "The OASDI contribution and benefit base is
    // $184,500 for remuneration paid in 2026"; FR Doc. 2026-21796 "the OASDI contribution and benefit base is $192,300 for 2027".
    expect(WORKING_YEARS_YEAR).toBe(2027)
    expect(oasdiRate.value).toBe(0.062)
    expect(oasdiWageBase.value).toBe(184_500)
    expect(oasdiWageBase2027.value).toBe(192_300)
    // §430(b) by hand: the 1994 base times the wage index of 2025 over 1992's, to the nearest $300.
    expect(Math.round((60_600 * 72_800.33) / 22_935.42 / 300) * 300).toBe(oasdiWageBase2027.value)
    expect(hiRate.value).toBe(0.0145)
    expect(additionalMedicareTax.value).toEqual({ rate: 0.009, thresholdMfj: 250_000, thresholdSingle: 200_000 })
    for (const [key, entry] of Object.entries(workingYearsConstants)) {
      expect(entry.directionalUntilPinned, `${key} is primary-read`).toBe(false)
      expect(entry.citation, `${key} carries its dated primary read`).toMatch(key.endsWith('2027') ? /read 2026-12-23/ : /read 2026-10-21/)
      expect(entry.pinTo, `${key} names its primary`).toBeDefined()
    }
    // The frozen lines say so (the consumer deflates them); the wage base says it is wage-indexed.
    expect(additionalMedicareTax.note).toMatch(/FROZEN in nominal dollars/)
    expect(oasdiWageBase.note).toMatch(/WAGE-INDEXED/)
    expect(oasdiWageBase2027.note).toMatch(/held flat in real dollars from 2027 on/i)
  })

  it('the 3.8% surtax’s figures are §1411’s own, pinned WHOLE (the surtax build’s U3: the value carries no status field, and a primary read keeps it flag-false)', () => {
    // Typed from the primary (DND 012), never from the module: 26 U.S.C. §1411(a)(1) "3.8 percent of the lesser of",
    // §1411(b) "a joint return … $250,000", "in any other case, $200,000" (no indexing clause). Pinned whole, so a stray
    // field (the old `status`) or a re-typed line reds here.
    expect(niit.value).toEqual({ rate: 0.038, thresholdMfj: 250_000, thresholdSingle: 200_000 })
    // Flag-false with a dated primary read: the consumed-constants walk counts every `tax.*` entry in every tax-on run,
    // so a directional flag would withhold every tax-on household's oracle token (the plan's System-Wide Impact).
    expect(niit.directionalUntilPinned).toBe(false)
    expect(niit.citation).toMatch(/§1411\(a\)\(1\)/)
    expect(niit.citation).toMatch(/read 2026-11-28/)
    expect(niit.pinTo).toBeDefined()
    expect(niit.note).toMatch(/FROZEN in nominal dollars/)
  })

  it('the loss, itemizing and IRA gift figures are the law’s own, pinned whole, each read 2026-12-24', () => {
    // Typed from the primaries (DND 012), quoted in each citation: IRC §1211(b), §164(b)(7), §163(h)(3)(F), §170(b) and (p),
    // §213(a), §68(a), §408(d)(8), and the IRS notices that print the gift limit.
    expect(capitalLossLimit.value).toBe(3_000)
    expect(saltCap.value).toEqual({ firstYear: 2026, cap: 40_400, incomeLine: 505_000, yearlyRise: 0.01, lastRisingYear: 2029, incomeRate: 0.3, floor: 10_000, capAfter: 10_000 })
    expect(homeLoanInterestLimit.value).toBe(750_000)
    expect(charitableGiving.value).toEqual({ cashShareOfIncome: 0.6, floorShareOfIncome: 0.005, nonItemizerMfj: 2_000, nonItemizerSingle: 1_000 })
    expect(medicalDeductionFloor.value).toBe(0.075)
    expect(itemizedDeductionCut.value).toEqual({ numerator: 2, denominator: 37 })
    expect(iraGiftToCharity.value).toEqual({ attainedAge: 70.5, limits: [{ taxYear: 2026, limit: 111_000 }, { taxYear: 2027, limit: 114_000 }] })
    for (const entry of [capitalLossLimit, saltCap, homeLoanInterestLimit, charitableGiving, medicalDeductionFloor, itemizedDeductionCut, iraGiftToCharity]) {
      expect(entry.directionalUntilPinned).toBe(false)
      expect(entry.citation).toMatch(/read 2026-12-24/)
      expect(entry.pinTo).toBeDefined()
    }
  })

  it('the earnings-test figures are the primaries’ own, each from a dated read (FR Doc 2025-19763 and, for 2027, 2026-21796; 42 U.S.C. §403(f)(3))', () => {
    // Typed from the primaries (DND 012): FR Doc 2025-19763 "The lower annual exempt amount is $24,480"
    // and "The higher annual exempt amount is $65,160" (each exactly 12 × the monthly $2,040 / $5,430);
    // §403(f)(3) "33⅓ percent" in the FRA year, "50 percent" otherwise — $1 for $3, $1 for $2.
    expect(earningsTestExemptAmounts.value).toEqual({ lowerAnnual: 12 * 2_040, higherAnnual: 12 * 5_430 })
    // 2027: FR Doc. 2026-21796 "The lower annual exempt amount is $25,560", "The higher annual exempt amount is $67,920",
    // and §403(f)(8)(B) by hand: the 1994 and 2002 monthly amounts on the wage index, to the nearest $10, times 12.
    expect(earningsTestExemptAmounts2027.value).toEqual({ lowerAnnual: 25_560, higherAnnual: 67_920 })
    const monthly = (base: number, indexThen: number): number => Math.round((base * 72_800.33) / indexThen / 10) * 10
    expect(earningsTestExemptAmounts2027.value).toEqual({ lowerAnnual: 12 * monthly(670, 22_935.42), higherAnnual: 12 * monthly(2_500, 32_154.82) })
    expect(earningsTestWithholdingRates.value).toEqual({ beforeFraYear: { withheld: 1, per: 2 }, fraYear: { withheld: 1, per: 3 } })
    // The exempt amounts say they are wage-indexed and held flat real (the consumer never inflates them), and the newest
    // row says no later figure is quoted before its notice is read.
    expect(earningsTestExemptAmounts.note).toMatch(/WAGE-INDEXED/)
    expect(earningsTestExemptAmounts2027.note).toMatch(/Never quote a 2028 figure before/)
  })

  describe('state income tax — the v1 priced roster {NC, PA, FL} (the state-tax unit, DND/012)', () => {
    it('PRICED_STATES is exactly {NC, PA, FL}; membership is a type guard, not a truthy check', () => {
      expect(PRICED_STATES).toEqual(['NC', 'PA', 'FL'])
      expect(isPricedState('NC') && isPricedState('PA') && isPricedState('FL')).toBe(true)
      // 'elsewhere', absent, and every unbuilt state are NOT priced (byte-identical-OFF branch).
      expect(isPricedState('elsewhere')).toBe(false)
      expect(isPricedState('SC') || isPricedState('GA') || isPricedState('DE')).toBe(false)
    })

    it('every state entry is sourced (never a throw-on-read gap) + carries its split statute/DOR citation', () => {
      for (const [key, entry] of Object.entries(stateTaxConstants)) {
        expect(isUnsourced(entry), `${key} is sourced`).toBe(false)
        expect(() => entry.value, `${key} reads without throwing`).not.toThrow()
        expect(entry.citation.length, `${key} carries a citation`).toBeGreaterThan(0)
      }
    })

    it('the roster is FULLY PINNED — ncRateSchedule was the last directional entry and pinned 2026-08-02 (S.L. 2026-41)', () => {
      // Transcribed from the primaries 2026-07-15; pinned at the U14 S0 pass on the primary
      // fetches + the verify:state-tax attestation records. `ncRateSchedule` was the ONE
      // holdout — its 2027+ out-years waited on the FY2025-26 revenue certification, so it was
      // certification-pinnable and BLOCKED an NC household's token. S.L. 2026-41 § 44.1(a)
      // enacted the schedule outright and struck the trigger rows the certification fed, so the
      // entry pinned to primary session law on 2026-08-02 and NO state entry is directional now.
      //
      // ⚠️ THE LAUNDERING REJECT STILL BINDS. This flag may flip to false ONLY against a named
      // primary — never to clear a red gate. The 2026-07-15 hawk veto refused this exact flip
      // when the schedule was merely *reported*; what changed is the session law, not the bar.
      for (const [key, entry] of Object.entries(stateTaxConstants)) {
        expect(entry.directionalUntilPinned, `${key} must be pinned to a primary`).toBe(false)
      }
      // Non-vacuity: the loop must actually have walked the NC rate entry (a renamed or dropped
      // key would make the sweep pass over nothing and read as a clean bill of health).
      expect(Object.keys(stateTaxConstants)).toContain('ncRateSchedule')
      expect(stateTaxConstants.ncRateSchedule.directionalKind, 'a pinned entry declares no kind').toBeUndefined()
    })

    it('the NC rate schedule KEEPS reVerifyEveryBuild past the pin — the budget-act flip watch (the ACA/spousalRate precedent)', () => {
      // DELIBERATELY RETAINED after the 2026-08-02 pin. NC just demonstrated that a BUDGET ACT
      // (S.L. 2026-41) can rewrite the rate table mid-session with no trigger and no notice —
      // and this table ran four weeks stale before anyone looked. A fully-enacted schedule is
      // still a live-flip risk in the ACA sense, so verify:state-tax keeps hooking NC's record
      // every build. Dropping this flag because "the schedule is settled now" is the mistake.
      expect(stateTaxConstants.ncRateSchedule.reVerifyEveryBuild).toBe(true)
      // PA (flat 3.07% since 2004) and FL (constitutional $0) have NO live-flip risk — their
      // records re-verify ANNUALLY for drift, but the every-build flip flag is NC-only.
      expect(stateTaxConstants.paRateSchedule.reVerifyEveryBuild, 'PA is stable — not a flip watch').toBeUndefined()
      expect(stateTaxConstants.flIncomeTax.reVerifyEveryBuild, 'FL is constitutional — not a flip watch').toBeUndefined()
    })

    /**
     * THE ENACTED NC SCHEDULE, transcribed cell-for-cell from S.L. 2026-41 (SB 257) § 44.1(a),
     * which rewrote G.S. 105-153.7(a) — struck "After 2025 — 3.99%" and substituted dated rows.
     * Signed 2026-07-07, effective on becoming law.
     *
     * THIS TEST REPLACES THE HAWK-VETO TRAP (wf_d04148cb-1e5 §V), and the trap now points the
     * OTHER WAY. The veto correctly refused 3.49%/2027 while the schedule was merely *reported*;
     * once it was enacted, holding 3.99% forward became the wrong number — overstating every NC
     * household's out-year tax and, worse, keeping their whole recommendation withheld. So the
     * stale held-forward value is what must fail here (the spirit of insight 022's trap tests:
     * pin the boundary a plausible-but-wrong derivation would land on).
     */
    it('NC rate steps on the ENACTED S.L. 2026-41 schedule — 2026 3.99 / 2027-29 3.49 / 2030-32 3.24 / 2033+ 2.99', () => {
      expect(stateRateForYear('NC', 2026)).toBe(0.0399)
      expect(stateRateForYear('NC', 2027)).toBe(0.0349)
      expect(stateRateForYear('NC', 2029), 'the 3.49% band runs through 2029').toBe(0.0349)
      expect(stateRateForYear('NC', 2030)).toBe(0.0324)
      expect(stateRateForYear('NC', 2032), 'the 3.24% band runs through 2032').toBe(0.0324)
      expect(stateRateForYear('NC', 2033)).toBe(0.0299)
      expect(stateRateForYear('NC', 2050), '2.99% holds forward — only a future trigger can cut it').toBe(0.0299)
      // THE TRAP, inverted: the pre-2026-08-02 held-forward value must never come back. Both the
      // NCDOR rate page and the codified G.S. page still showed the struck 3.99% row at pin date,
      // so a future "correction" against either of them would land exactly here.
      expect(stateRateForYear('NC', 2027), 'never the stale held-forward 3.99%').not.toBe(0.0399)
      expect(stateRateForYear('NC', 2033), 'never the stale held-forward 3.99%').not.toBe(0.0399)
      // The band EDGES, both sides — an off-by-one in a step's fromYear is the live failure mode.
      expect(stateRateForYear('NC', 2028)).toBe(0.0349)
      expect(stateRateForYear('NC', 2031)).toBe(0.0324)
      // A query BEFORE the earliest step is fail-loud (never a silent 0 — burned/062);
      // a non-integer tax year is fail-loud (insight 020).
      expect(() => stateRateForYear('NC', 2025)).toThrow(/no rate step/)
      expect(() => stateRateForYear('NC', 2026.5)).toThrow(/integer/)
    })

    it('NC — fixed standard deduction $25,500 MFJ / $12,750 single (no 65+ add-on) + all-ordinary treatments', () => {
      // $25,500 MFJ is pinned HERE by assertion (not the copyGuard substring gate — it collides
      // with the unrelated 0.85×30,000 SS-taxable figure in healthOverlay.test.ts).
      expect(stateTaxConstants.ncStandardDeduction.value).toEqual({ mfj: 25_500, single: 12_750 })
      expect(stateStandardDeductionFor('NC', 'mfj')).toBe(25_500)
      expect(stateStandardDeductionFor('NC', 'single'), 'survivor SD halves to the single figure (insight 014)').toBe(12_750)
      expect(stateTaxConstants.ncBaseSystem.value).toBe('federal-agi-derived')
      expect(stateTaxConstants.ncSocialSecurity.value, 'SS 100% exempt → state term rides without the ×1.85 torpedo').toBe('exempt')
      expect(stateTaxConstants.ncConversionTreatment.value, 'NC taxes conversions — the ranking-relevant term').toBe('taxed-ordinary')
      expect(stateTaxConstants.ncRetirementIncome.value).toBe('taxed-ordinary')
      expect(stateTaxConstants.ncCapitalGains.value, 'no LTCG preference — gains ordinary').toBe('taxed-ordinary')
    })

    it('PA — flat 3.07% all years, NO standard deduction, class-based, 59½ retirement/conversion gate', () => {
      expect(stateRateForYear('PA', 2026)).toBe(0.0307)
      expect(stateRateForYear('PA', 2099), 'flat since 2004, held forward, no scheduled step-down').toBe(0.0307)
      expect(stateTaxConstants.paStandardDeduction.value, 'No provision — $0 both statuses').toEqual({ mfj: 0, single: 0 })
      expect(stateStandardDeductionFor('PA', 'mfj')).toBe(0)
      expect(stateTaxConstants.paBaseSystem.value, 'eight-class system, NOT federal-AGI-derived').toBe('class-based')
      expect(stateTaxConstants.paQualifiedAge.value, 'the 59½ exemption gate').toBe(59.5)
      expect(stateTaxConstants.paSocialSecurity.value).toBe('exempt')
      // The conservative arm: exempt at/after 59½, TAXED below it (the under-59½ conversion
      // exemption could not be pinned at primary; the date route can reach those ages).
      expect(stateTaxConstants.paConversionTreatment.value).toBe('taxed-if-under-qualified-age')
      expect(stateTaxConstants.paRetirementIncome.value).toBe('taxed-if-under-qualified-age')
      expect(stateTaxConstants.paCapitalGains.value, 'brokerage income at 3.07%, no LTCG preference').toBe('taxed-ordinary')
    })

    it('FL — a sourced constitutional $0 (never a silent default); the no-income-tax profile', () => {
      expect(stateTaxConstants.flIncomeTax.value, 'a pinned constitutional $0, not an absent default').toBe(0)
      expect(stateTaxConstants.flIncomeTax.citation, 'Art. VII §5(a)').toMatch(/Art\. VII/)
      expect(stateRateForYear('FL', 2026), 'no income tax → $0 rate').toBe(0)
      expect(stateRateForYear('FL', 2099)).toBe(0)
      expect(stateStandardDeductionFor('FL', 'mfj')).toBe(0)
      const fl = STATE_TAX_PROFILES.FL
      expect(fl.baseSystem).toBe('no-income-tax')
      expect([fl.ssTreatment, fl.retirementIncomeTreatment, fl.conversionTreatment, fl.capGainsTreatment])
        .toEqual(['none', 'none', 'none', 'none'])
      expect([fl.rateSchedule, fl.standardDeduction, fl.qualifiedAge]).toEqual([null, null, null])
    })

    it('the engine profiles read the sourced entries (no re-typed figure) for every priced state', () => {
      expect(STATE_TAX_PROFILES.NC.rateSchedule).toBe(stateTaxConstants.ncRateSchedule.value)
      expect(STATE_TAX_PROFILES.NC.standardDeduction).toBe(stateTaxConstants.ncStandardDeduction.value)
      expect(STATE_TAX_PROFILES.PA.qualifiedAge).toBe(stateTaxConstants.paQualifiedAge.value)
      expect(Object.keys(STATE_TAX_PROFILES)).toEqual([...PRICED_STATES])
    })
  })

  describe('C1 contribution limits — tiers, identities, provenance (Notice 2025-67 / Rev. Proc. 2025-19, verbatim-read 2026-06-10; Notice 2026-66 / Rev. Proc. 2026-24, read 2026-12-23)', () => {
    const L26 = contributionLimitsFor(2026)
    const L27 = contributionLimitsFor(2027)
    it('the age-band catch-up lookup resolves by YEAR-END attained age + account kind, including the 64 step-down', () => {
      // employer plan: below 50 → 0; 50–59 → regular; 60–63 → §109 super; 64+ steps DOWN to regular
      expect(catchUpForAge(35, 'employerPlan', L26)).toBe(0)
      expect(catchUpForAge(50, 'employerPlan', L26)).toBe(8_000)
      expect(catchUpForAge(59, 'employerPlan', L26)).toBe(8_000)
      expect(catchUpForAge(60, 'employerPlan', L26)).toBe(11_250)
      expect(catchUpForAge(63, 'employerPlan', L26)).toBe(11_250)
      // THE per-runway-year fact (C1 unit): the super band EXPIRES — a 64-yo is back on the regular tier
      expect(catchUpForAge(64, 'employerPlan', L26)).toBe(8_000)
      expect(catchUpForAge(75, 'employerPlan', L26)).toBe(8_000)
      // IRA: the §108-INDEXED catch-up — 2026 is its first-ever move off $1,000 (a $1,000 here is stale)
      expect(catchUpForAge(49, 'ira', L26)).toBe(0)
      expect(catchUpForAge(50, 'ira', L26)).toBe(1_100)
      expect(catchUpForAge(70, 'ira', L26)).toBe(1_100)
      // HSA: 55+, statutorily FIXED $1,000 (derived from hsa2026, never re-typed — burned/061)
      expect(catchUpForAge(54, 'hsa', L26)).toBe(0)
      expect(catchUpForAge(55, 'hsa', L26)).toBe(1_000)
      expect(catchUpForAge(64, 'hsa', L26)).toBe(1_000)
    })

    it('the 2027 limits are Notice 2026-66’s and Rev. Proc. 2026-24’s own, by age and in the same bands (typed from the primaries, DND 012)', () => {
      // Notice 2026-66: the deferral "is increased from $24,500 to $25,500"; the 50-plus catch-up "from $8,000 to $8,500"; at
      // 60, 61, 62 or 63 "from $11,250 to $11,750"; the IRA limit "remains $7,500", its catch-up "remains $1,100"; §415(c)
      // "is increased in 2027 from $72,000 to $75,000". Rev. Proc. 2026-24 §3.01 for the HSA; the $1,000 is the statute's.
      const c = contributionConstants
      expect(c.employerPlan2027.value.electiveDeferral).toBe(25_500)
      expect(c.ira2027.value.contributionLimit).toBe(7_500)
      expect(c.annualAdditions415c2027.value).toBe(75_000)
      expect(c.hsa2027.value).toEqual({
        contributionSelfOnly: 4_500,
        contributionFamily: 9_000,
        hdhpMinDeductible: { selfOnly: 1_750, family: 3_500 },
        maxOutOfPocket: { selfOnly: 8_700, family: 17_400 },
        catchUp55Plus: 1_000,
      })
      for (const [age, plan, ira, hsa] of [
        [49, 0, 0, 0], [50, 8_500, 1_100, 0], [55, 8_500, 1_100, 1_000], [59, 8_500, 1_100, 1_000],
        [60, 11_750, 1_100, 1_000], [63, 11_750, 1_100, 1_000], [64, 8_500, 1_100, 1_000], [75, 8_500, 1_100, 1_000],
      ] as const) {
        expect([catchUpForAge(age, 'employerPlan', L27), catchUpForAge(age, 'ira', L27), catchUpForAge(age, 'hsa', L27)], `age ${age}`).toEqual([plan, ira, hsa])
      }
      // Its own indexed figure, never 150% of the year's regular catch-up ($12,750 is the plausible wrong 2027 answer).
      expect(catchUpForAge(60, 'employerPlan', L27)).not.toBe(1.5 * catchUpForAge(50, 'employerPlan', L27))
      // IR-2026-136 prints the 50-plus total: "generally can contribute up to $34,000 each year, starting in 2027".
      expect(c.employerPlan2027.value.electiveDeferral + catchUpForAge(50, 'employerPlan', L27)).toBe(34_000)
      for (const [key, entry] of Object.entries(c)) {
        if (!key.endsWith('2027')) continue
        expect(entry.directionalUntilPinned, `${key} is primary-read`).toBe(false)
        expect(entry.citation, `${key} carries its dated primary read`).toMatch(/read 2026-12-23/)
      }
    })

    it('a NaN/Infinity/negative age throws BEFORE any band comparison (insights 008/010)', () => {
      expect(() => catchUpForAge(Number.NaN, 'employerPlan', L26)).toThrow(/finite/)
      expect(() => catchUpForAge(Number.POSITIVE_INFINITY, 'ira', L26)).toThrow(/finite/)
      expect(() => catchUpForAge(-1, 'hsa', L26)).toThrow(/finite/)
    })

    it('a FRACTIONAL age throws — the integer-band seams (59,60)/(63,64) must never return a silent $0 (insight 020; burned/062; review fold)', () => {
      // Year-end attained age is an integer by definition; 59.5 matches NO band and
      // `?? 0` would return a plausible default indistinguishable from below-50.
      expect(() => catchUpForAge(59.5, 'employerPlan', L26)).toThrow(/INTEGER/)
      expect(() => catchUpForAge(63.5, 'employerPlan', L26)).toThrow(/INTEGER/)
      expect(() => catchUpForAge(54.5, 'hsa', L26)).toThrow(/INTEGER/)
    })

    it('an out-of-human-range age throws — the birth-year-passed-as-age units bug (the 120 terminal-bucket precedent; review fold)', () => {
      // 1975 would otherwise silently resolve to the 64+ tier ($8,000) — wrong but plausible.
      expect(() => catchUpForAge(1_975, 'employerPlan', L26)).toThrow(/120/)
      expect(() => catchUpForAge(121, 'ira', L26)).toThrow(/120/)
      expect(catchUpForAge(120, 'employerPlan', L26), 'the 120 boundary itself is valid').toBe(8_000)
    })

    it('a runtime stray account kind throws — never silently priced as the last branch (the sequencing.ts exhaustive-switch pattern; review fold)', () => {
      // Simulates untyped persisted/imported data arriving through a cast (the U4 surface).
      expect(() => catchUpForAge(60, 'employer_plan' as unknown as Parameters<typeof catchUpForAge>[1], L26)).toThrow(/unknown account kind/)
    })

    it('the 64+ step-down band IS the regular age-50 tier — a structural identity, not a numeric coincidence (burned/061; review fold)', () => {
      for (const { year, employerPlan } of contributionLimitsByYear) {
        const bands = employerPlan.value.catchUpBands
        expect(bands[bands.length - 1]?.amount, `${year}, §414(v)(2)(B)(i): the super band expiring reverts to the regular tier`).toBe(bands[0]?.amount)
      }
    })

    it('the IRA limit is pinned + its own note’s cross-axis identity (Notice 2025-67 verbatim; review fold — this was the ONE unpinned C1 figure)', () => {
      const ira = contributionConstants.ira2026.value
      expect(ira.contributionLimit, 'Notice 2025-67: "increased from $7,000 to $7,500" — a stale $7,000 must fail').toBe(7_500)
      expect(
        ira.contributionLimit + (ira.catchUpBands[0]?.amount ?? Number.NaN),
        'the entry’s own note: 50+ total = $8,600 (insight 009 internal cross-axis)',
      ).toBe(8_600)
    })

    it('the §109 super amount is its OWN COLA figure — NEVER 150% × the current-year regular catch-up (the wrong-derivation guard)', () => {
      const plan = contributionConstants.employerPlan2026.value
      const superBand = plan.catchUpBands.find((b) => b.fromAge === 60)
      const regular = plan.catchUpBands.find((b) => b.fromAge === 50)
      expect(superBand?.amount, 'Notice 2025-67: "remains $11,250"').toBe(11_250)
      // 150% × the 2026 regular ($8,000) = $12,000 — the plausible wrong derivation a
      // future maintainer would reach for; the statutory base is 150% × the 2024 $7,500.
      expect(superBand?.amount).not.toBe(1.5 * (regular?.amount ?? 0))
      expect(superBand?.toAge, 'the super band ends at 63 (attain 64 ⇒ regular tier, whole year)').toBe(63)
      expect(superBand?.legalBasis, '§109 provenance carried on the band').toMatch(/SECURE 2\.0 §109/)
    })

    it('employer-plan catch-up bands are contiguous from 50 with an open-ended tail (the step-down is IN the data)', () => {
      for (const { year, employerPlan } of contributionLimitsByYear) {
        const bands = employerPlan.value.catchUpBands
        expect(bands[0]?.fromAge, `${year}`).toBe(50)
        expect(bands[bands.length - 1]?.toAge, `${year}: last band open-ended`).toBeNull()
        for (let i = 1; i < bands.length; i++) {
          const prev = bands[i - 1]
          const cur = bands[i]
          expect(prev?.toAge, `${year}: band ${i - 1} is closed before a successor`).not.toBeNull()
          expect(cur?.fromAge, `${year}: band ${i} contiguous with band ${i - 1}`).toBe((prev?.toAge ?? Number.NaN) + 1)
          expect(Number.isFinite(cur?.amount ?? Number.NaN) && (cur?.amount ?? 0) > 0).toBe(true)
        }
      }
    })

    it('the §415(c) ceiling exceeds deferral + the largest catch-up (internal cross-axis; catch-ups sit ON TOP of 415c — insight 009)', () => {
      const deferral = contributionConstants.employerPlan2026.value.electiveDeferral
      const maxCatchUp = Math.max(
        ...contributionConstants.employerPlan2026.value.catchUpBands.map((b) => b.amount),
      )
      expect(deferral).toBe(24_500)
      expect(contributionConstants.annualAdditions415c2026.value).toBe(72_000)
      expect(
        contributionConstants.annualAdditions415c2026.value,
        '415c leaves employer room above the full employee deferral + catch-up',
      ).toBeGreaterThan(deferral + maxCatchUp)
    })

    it('hsa2026 MOVED from health to contributions intact (one canonical home, burned/057; catch-up cites the STATUTE, not the Rev. Proc.)', () => {
      expect('contributions.hsa2026' in ALL_CONSTANTS).toBe(true)
      expect('health.hsa2026' in ALL_CONSTANTS, 'the old health-table key is gone').toBe(false)
      expect(contributionConstants.hsa2026.value).toEqual({
        contributionSelfOnly: 4_400,
        contributionFamily: 8_750,
        hdhpMinDeductible: { selfOnly: 1_700, family: 3_400 },
        maxOutOfPocket: { selfOnly: 8_500, family: 17_000 },
        catchUp55Plus: 1_000,
      })
      // The $1,000 catch-up appears NOWHERE in Rev. Proc. 2025-19 — it is IRC §223(b)(3)(B),
      // statutorily fixed since 2009. The provenance must say so or the pin pass will look
      // for a COLA figure that does not exist.
      expect(contributionConstants.hsa2026.citation).toMatch(/223\(b\)\(3\)\(B\)/)
    })
  })

  describe('C1 — the federal default age-rating curve (45 CFR 147.102, CMS Appendix I)', () => {
    it('anchors, the 3:1 cap, monotone non-decreasing, contiguous 15..64 (externally-derived, DND/012)', () => {
      const entry = healthConstants.acaAgeRatingCurve
      expect(entry.directionalUntilPinned, 'pinned at the 2026-06-11 P1-exit pass').toBe(false)
      const t = entry.value
      expect(t.childFactorThrough14, 'the post-2018 child band').toBe(0.765)
      expect(t.factors, 'one row per single year of age, 15..64').toHaveLength(50)
      const at = (age: number) => t.factors.find((f) => f.age === age)?.factor
      // Independently-documented anchors (known BEFORE transcription — DND/012):
      expect(at(21), 'the reference age').toBe(1.0)
      expect(at(24), 'ages 21–24 all 1.000').toBe(1.0)
      expect(at(64), 'the terminal adult age').toBe(3.0)
      expect((at(64) ?? 0) / (at(21) ?? Number.NaN), 'EXACTLY the 3:1 statutory cap').toBe(3.0)
      expect(at(50), 'interior anchor (CMS Appendix I)').toBe(1.786)
      expect(at(60), 'interior anchor (CMS Appendix I)').toBe(2.714)
      // Pin the FULL 50-cell vector (the sibling-table pattern — IRMAA tiers + ACA bands
      // pin every interior value for exactly this reason): with only 5 anchors +
      // monotonicity, 45 cells were mutable without any red — e.g. a monotone-but-wrong
      // linear ramp over ages 25–49 (+17% at age 35) passed the suite (the review's
      // adversary-data catch). Transcribed from the research artifact (CMS Appendix I,
      // cross-verified vs the independently-typeset secondary) — NOT from health.ts,
      // keeping the axis independent (DND/012).
      expect(t.factors.map((f) => f.factor)).toEqual([
        0.833, 0.859, 0.885, 0.913, 0.941, 0.970, 1.000, 1.000, 1.000, 1.000,
        1.004, 1.024, 1.048, 1.087, 1.119, 1.135, 1.159, 1.183, 1.198, 1.214,
        1.222, 1.230, 1.238, 1.246, 1.262, 1.278, 1.302, 1.325, 1.357, 1.397,
        1.444, 1.500, 1.563, 1.635, 1.706, 1.786, 1.865, 1.952, 2.040, 2.135,
        2.230, 2.333, 2.437, 2.548, 2.603, 2.714, 2.810, 2.873, 2.952, 3.000,
      ])
      t.factors.forEach((f, i) => {
        expect(Number.isFinite(f.factor) && f.factor > 0, `age ${f.age} finite > 0 (DND/009)`).toBe(true)
        expect(f.age, 'contiguous single-year ages from 15').toBe(15 + i)
        const prev = t.factors[i - 1]
        if (prev) expect(f.factor >= prev.factor, `age ${f.age} monotone non-decreasing`).toBe(true)
      })
      expect(
        t.childFactorThrough14 < (t.factors[0]?.factor ?? 0),
        'the child factor sits below the age-15 factor',
      ).toBe(true)
    })
  })

  describe('Social Security benefit constants — statutory factors (the PIA-driven sub-engine; verify sweep 2026-06-14, POMS primary-confirmed)', () => {
    it('FRA-by-birth-year resolves in MONTHS for both schedules; both cohorts (1969/1972) → 804 (67y0m)', () => {
      // retirement FRA
      expect(fraMonthsForBirthYear(1969, 'retirement')).toBe(804)
      expect(fraMonthsForBirthYear(1972, 'retirement')).toBe(804)
      expect(fraMonthsForBirthYear(1960, 'retirement')).toBe(804)
      expect(fraMonthsForBirthYear(1959, 'retirement'), '66y10m').toBe(802)
      expect(fraMonthsForBirthYear(1955, 'retirement'), '66y2m').toBe(794)
      expect(fraMonthsForBirthYear(1954, 'retirement'), '66y0m').toBe(792)
      expect(fraMonthsForBirthYear(1937, 'retirement'), '65y0m').toBe(780)
      // survivor FRA — a SEPARATE schedule, but coincides at 804 for our 1962+ cohorts
      expect(fraMonthsForBirthYear(1969, 'survivor')).toBe(804)
      expect(fraMonthsForBirthYear(1962, 'survivor')).toBe(804)
      expect(fraMonthsForBirthYear(1961, 'survivor'), 'survivor 66y10m').toBe(802)
      expect(fraMonthsForBirthYear(1957, 'survivor'), 'survivor 66y2m').toBe(794)
      expect(fraMonthsForBirthYear(1956, 'survivor'), 'survivor 66y0m').toBe(792)
      // the schedules genuinely DIFFER in the 1957–1961 band (the do-not-alias landmine)
      expect(fraMonthsForBirthYear(1957, 'survivor')).not.toBe(fraMonthsForBirthYear(1957, 'retirement'))
    })

    it('the FRA lookup fails loud on a non-finite / fractional / out-of-range birth year (insights 008/010/020; burned/062)', () => {
      expect(() => fraMonthsForBirthYear(Number.NaN, 'retirement')).toThrow(/finite/)
      expect(() => fraMonthsForBirthYear(Number.POSITIVE_INFINITY, 'survivor')).toThrow(/finite/)
      expect(() => fraMonthsForBirthYear(1969.5, 'retirement')).toThrow(/INTEGER/)
      expect(() => fraMonthsForBirthYear(1800, 'retirement')).toThrow(/\[1900, 2200\]/)
      expect(() => fraMonthsForBirthYear(69, 'retirement'), 'a two-digit age passed as a year').toThrow(/1900/)
    })

    it('worker + spouse reduction schedules carry the EXACT POMS fractions, differing in segment 1 (5/9 vs 25/36), converging at 5/12', () => {
      const w = socialSecurityConstants.workerReduction.value
      const s = socialSecurityConstants.spouseReduction.value
      expect(w.firstMonths).toBe(36)
      expect(w.firstRate).toEqual({ numerator: 5, denominator: 9 })
      expect(w.laterRate).toEqual({ numerator: 5, denominator: 12 })
      expect(s.firstMonths).toBe(36)
      expect(s.firstRate).toEqual({ numerator: 25, denominator: 36 })
      expect(s.laterRate).toEqual({ numerator: 5, denominator: 12 })
      // DIFFER in segment 1, CONVERGE beyond it (the do-not-blend landmine).
      expect(w.firstRate).not.toEqual(s.firstRate)
      expect(w.laterRate).toEqual(s.laterRate)
      // Internal cross-axis (insight 009): the 36-month first-segment total = the SSA-documented
      // 20% (worker) / 25% (spouse) — a transcription swap fails here.
      const total = (r: { numerator: number; denominator: number }, months: number) =>
        (r.numerator / r.denominator / 100) * months
      expect(total(w.firstRate, w.firstMonths), 'worker 36-mo total = 20%').toBeCloseTo(0.2, 10)
      expect(total(s.firstRate, s.firstMonths), 'spouse 36-mo total = 25%').toBeCloseTo(0.25, 10)
    })

    it('the DRC schedule is 2/3 of 1%/mo (8%/yr), FRA→70, for births 1943+ (+24% at 70/FRA67)', () => {
      const d = socialSecurityConstants.delayedRetirementCredit.value
      expect(d.ratePerMonth).toEqual({ numerator: 2, denominator: 3 })
      expect(d.throughAge).toBe(70)
      expect(d.bornFromYear, 'the flat-8% cohort floor — pre-1943 must fail loud, never default').toBe(1943)
      // the derived month cap = 70×12 − FRA-months = 36 at FRA 67.
      expect(d.throughAge * 12 - fraMonthsForBirthYear(1969, 'retirement'), 'derived DRC month cap at FRA67').toBe(36)
      expect((d.ratePerMonth.numerator / d.ratePerMonth.denominator / 100) * 36, '+24% at 70/FRA67').toBeCloseTo(0.24, 10)
    })

    it('the survivor reduction holds 28.5% (→ .715 floor) from age 60 (50 disabled)', () => {
      const sr = socialSecurityConstants.survivorReduction.value
      expect(sr.earliestAge).toBe(60)
      expect(sr.disabledEarliestAge).toBe(50)
      expect(sr.maxReductionPct, '28.5% max → 71.5% floor').toBe(0.285)
      expect(1 - sr.maxReductionPct).toBeCloseTo(0.715, 10)
    })

    it('RIB-LIM is the 82.5%-of-death-PIA floor; the POMS example reproduces ($374.90 → $309.29 raw)', () => {
      const r = socialSecurityConstants.ribLim.value
      expect(r.floorPctOfDeathPia).toBe(0.825)
      expect(r.floorPctOfDeathPia * 374.9, 'POMS RS 00615.320 example, pre-dime-round').toBeCloseTo(309.2925, 4)
    })

    it('the spousal rate is 50% of PIA and carries the reVerifyEveryBuild watch (the 50→33% proposal)', () => {
      expect(socialSecurityConstants.spousalRate.value).toBe(0.5)
      // This arm pins that the WATCH is DECLARED. What ENFORCES it is
      // `spousalRate.reverify.tripwire.test.ts`, which reds one year after its recorded
      // re-verify date and whose premise is this very flag (flip the flag and that arm reds,
      // so a removal has to be conscious). Neither arm can detect an enactment — they force a
      // human re-verify. Do not reword either into a claim that they catch it at build time.
      // ⚠️ The gate is deliberately CI-only: a runtime withhold would silence the
      // recommendation for essentially every household on a lapsed calendar (consumedConstants
      // pulls this family whenever any person has pia > 0) while the statute sat unchanged.
      expect(
        socialSecurityConstants.spousalRate.reVerifyEveryBuild,
        'the unenacted 50→33% phase-down keeps this figure on the re-verify watch list',
      ).toBe(true)
    })

    it('the deemed-filing cutoff is DOB ≥ Jan 2, 1954 (both cohorts fully subject)', () => {
      expect(socialSecurityConstants.deemedFilingDobCutoff.value).toEqual({ year: 1954, month: 1, day: 2 })
    })

    it('provenance: POMS byte-pulled factors AND both FRA tables are PINNED (the U14 S0 browser pull)', () => {
      for (const key of [
        'workerReduction',
        'spouseReduction',
        'delayedRetirementCredit',
        'survivorReduction',
        'ribLim',
        'spousalRate',
        'deemedFilingDobCutoff',
      ] as const) {
        expect(socialSecurityConstants[key].directionalUntilPinned, `${key} POMS-pinned`).toBe(false)
      }
      // BOTH FRA tables byte-pinned at the U14 S0 pass (2026-07-18): the retirement table
      // against the live nra.html page verbatim; the survivor table against SSA's own
      // Survivor-FRA calculator at every graduated edge (1944/1945/1956/1957–1961/1962 + an
      // interior spot). The citations carry the pull record.
      expect(socialSecurityConstants.fullRetirementAge.directionalUntilPinned, 'FRA byte-pinned vs live nra.html').toBe(false)
      expect(socialSecurityConstants.survivorFullRetirementAge.directionalUntilPinned, 'survivor-FRA byte-pinned vs the live calculator').toBe(false)
    })

    it('the citation LANDMINE corrections are baked in (RS .101 live + .102-is-dead flagged; deemed filing GN 00204.035)', () => {
      expect(socialSecurityConstants.workerReduction.citation, 'cite the live .101').toMatch(/00615\.101/)
      expect(socialSecurityConstants.workerReduction.citation, 'flag .102 as the dead 404').toMatch(/00615\.102 is a DEAD 404/)
      expect(socialSecurityConstants.deemedFilingDobCutoff.citation, 'the RULE is GN 00204.035').toMatch(/GN 00204\.035/)
    })
  })

  // burned/063 single-source gate + burned/027 presence companion: distinctive
  // figures must live in the constants module and NOWHERE else in src/.
  describe('single-source: no overlay number is inlined outside the constants module', () => {
    const DISTINCTIVE = [
      '768700', '512450', '218000', '202.9',
      // the newly-sourced single-bracket + cap-gains edges (distinctive 6-digit figures)
      '640600', '545500', '613700',
      // U3 healthcare: the FPL base + the IRMAA middle/top MAGI thresholds (single-sourced in
      // health.ts). The 400% cliff dollar ($84,600) is now DERIVED (4 × FPL) and the per-tier
      // Part B TOTALS (e.g. $689.90) are derived (base + surcharge) — neither is a stored literal.
      '109000', '15650', '137000', '171000', '205000', '274000', '342000', '410000', '750000',
      // C1 contribution limits (single-sourced in contributions.ts): the 2026 deferral,
      // the §109 super catch-up, the §415(c) ceiling. (Smaller figures like 8,000/1,100
      // are too collision-prone for a substring gate — the shape tests pin them instead.)
      '24500', '11250', '72000',
      // State tax (single-sourced in stateTax.ts): NC single standard deduction, and the
      // NC + PA flat rates. NC MFJ $25,500 is DELIBERATELY NOT here — it collides with an
      // unrelated 0.85×30,000 SS-taxable figure in healthOverlay.test.ts (the exact
      // collision the comment above names); the state-shape test pins it by assertion instead.
      '12750', '0.0399', '0.0307',
      // The working-years table (single-sourced in workingYears.ts): the 2026 OASDI wage base and the
      // earnings test's two 2026 exempt amounts. (Its $250,000 / $200,000 Additional Medicare lines and
      // the rates are too collision-prone.)
      '184500', '24480', '65160',
      // The 2027 rows (2026-12-23): the joint and single bracket and gains tops, the 60–63 catch-up, the wage base and the
      // two exempt amounts. Left out for collisions: 104,050 and the other round tops, 25,500 (NC's deduction, above) and
      // 75,000 (the senior bonus's own line); the 2027 pins above hold them.
      '793650', '529100', '661375', '633600', '563200', '11750', '192300', '25560', '67920',
      // The yield table (single-sourced in yieldTable.ts, the yearly yield build's KTD3): each fund's window-end price and
      // the money-market fund's per-share total. A test reads the table's rows, never re-types them.
      '364.42', '70.67', '0.036594023',
    ]
    // Underscore-insensitive so 768_700 and 768700 both match.
    const norm = (s: string) => s.replace(/_/g, '')

    const allTs = walkTs(SRC)
    const rel = (f: string) => relative(SRC, f).split(sep).join('/')
    const inConstants = (f: string) => rel(f).startsWith('engine/constants/')
    // Presence reads only the constants SOURCE — excluding tests, so this file's own
    // DISTINCTIVE array can't make the companion pass vacuously (burned/027).
    const inConstantsSrc = (f: string) => inConstants(f) && !rel(f).includes('__tests__')

    it('presence companion — every distinctive value exists in the constants module', () => {
      const constantsBlob = norm(
        allTs.filter(inConstantsSrc).map((f) => readFileSync(f, 'utf-8')).join('\n'),
      )
      for (const v of DISTINCTIVE) {
        expect(constantsBlob.includes(v), `${v} present in constants module`).toBe(true)
      }
    })

    it('the gate — no distinctive value appears in any src file outside the constants module', () => {
      // DIGIT-BOUNDARY matching, not bare substring (2026-07-10): "11250" firing inside an
      // unrelated 1_125_000 (a band-axis quarter tick) is exactly the collision class the
      // DISTINCTIVE comment already warns about for small figures — a proper sub-number is
      // a false positive, while a standalone re-typed figure still fires. `norm` strips
      // underscores first, so the boundary is checked on the digits as compiled.
      const offenders: string[] = []
      for (const f of allTs) {
        if (inConstants(f)) continue
        const blob = norm(readFileSync(f, 'utf-8'))
        for (const v of DISTINCTIVE) {
          const boundary = new RegExp(`(?<![\\d.])${v.replace('.', '\\.')}(?![\\d.])`)
          if (boundary.test(blob)) offenders.push(`${relative(SRC, f)} inlines ${v}`)
        }
      }
      expect(offenders, 'inlined constants found (read them from @engine/constants instead)').toEqual([])
    })

    // The SECOND C1 table (engine/reference/tickerBlend.ts) gets its own scoped gate —
    // the C1 spec groups it into the same burned/063 assertion, and the main gate's
    // allowlist (engine/constants/ only) cannot recognize the blend module as a
    // canonical home (review fold). Multi-decimal allocation values are the
    // distinctive markers (VBIAX bond 37.67 · VTINX bond 67.79 · VWELX stock 66.62).
    const DISTINCTIVE_BLEND = ['37.67', '67.79', '66.62']
    const inBlendHome = (f: string) => rel(f) === 'engine/reference/tickerBlend.ts'
    // This file carries the marker array itself — the main gate skips it implicitly
    // (it lives inside the allowlisted constants dir); the blend gate must skip it
    // explicitly or the gate flags its own DISTINCTIVE_BLEND literals.
    const isThisGateFile = (f: string) => rel(f) === 'engine/constants/__tests__/constants.shape.test.ts'

    // 2,019 county prices, generated from CMS's file: a price such as 537.67 holds a marker's digits by chance.
    const isCountyPrices = (f: string) => rel(f) === 'engine/constants/marketplacePrices.data.ts'

    it('presence companion — every distinctive blend value exists in tickerBlend.ts (burned/027)', () => {
      const blob = norm(allTs.filter(inBlendHome).map((f) => readFileSync(f, 'utf-8')).join('\n'))
      for (const v of DISTINCTIVE_BLEND) {
        expect(blob.includes(v), `${v} present in tickerBlend.ts`).toBe(true)
      }
    })

    it('the blend gate — no distinctive blend value appears in any src file outside its home (burned/063)', () => {
      const offenders: string[] = []
      for (const f of allTs) {
        if (inBlendHome(f) || isThisGateFile(f) || isCountyPrices(f)) continue
        const blob = norm(readFileSync(f, 'utf-8'))
        for (const v of DISTINCTIVE_BLEND) {
          if (blob.includes(v)) offenders.push(`${relative(SRC, f)} inlines ${v}`)
        }
      }
      expect(offenders, 'inlined blend values found (read them from the tickerBlend module instead)').toEqual([])
    })
  })
})

/**
 * GATE HONESTY (2026-09-30 — the method-plumbing audit's mirror #2). `oracleToken.ts`'s pinning
 * walk SKIPS every consumed entry whose `directionalUntilPinned` is false: a false flag is trusted
 * as "confirmed against the named primary" (types.ts). So a citation that describes ITSELF as not
 * primary can never sit on a false flag — the 2026 MFJ brackets did exactly that on a Tax
 * Foundation strand read, where they could never have withheld the token. This is a
 * self-description CONSISTENCY tripwire, not proof that a read happened: it reds the mislabel
 * class the audit found, and it makes the next one a conscious, named act.
 */
describe('constants — a flag-false entry never self-describes as non-primary (gate honesty)', () => {
  /** Outright disclaimers: the citation says no primary was read. No attestation rescues these. */
  const DISCLAIMS_PRIMARY = /not primary|not read verbatim|statute not read|advisory sources|grounded summary|pin exact|≈/i
  /** Research-strand / secondary-publisher forms — allowed on a flag-false entry ONLY beside a
   *  primary-read attestation in the same citation. */
  const RESEARCH_OR_SECONDARY = /findings §|\bStrand \d|pre65-healthcare doc|Tax Foundation|gemini-grounding|\bgrounded\b/i
  /** The registry's primary-read attestation forms: a dated or verbatim read of a named primary. */
  const PRIMARY_READ =
    /\bread (?:verbatim|\d{4}-\d{2}-\d{2})|verbatim-verified|verified (?:verbatim |byte-for-byte )?against the (?:parsed|primary)|byte-pulled|BYTE-PINNED/i
  const trips = (e: { readonly citation: string }): boolean =>
    DISCLAIMS_PRIMARY.test(e.citation) ||
    (RESEARCH_OR_SECONDARY.test(e.citation) && !PRIMARY_READ.test(e.citation))

  /**
   * NAMED exemptions, each with its reason — never a bucket to park a red in:
   *  - `design ruling` — the value IS the product's own scope ruling; no external primary exists,
   *    so the entry names no `pinTo` (asserted below: a ruling that gains a pinTo reds here).
   *  - `unverified — pending register entry` — a RUN-CONSUMED figure the primary read did NOT
   *    clear. Flipping it would withhold every tax-on household's token (the walk is family-level),
   *    so the pilot files it and decides; it is never re-cited to pass.
   * Every exemption must still be flag-false AND still trip the rule, so the list can only shrink.
   */
  const EXEMPT: Readonly<Record<string, string>> = {
    'tax.inOutRule': "design ruling — the product's own IN/OUT scope rule (the findings §Strand 5 banner)",
    'tax.stateIncomeTax':
      'design ruling — the priced-roster scope sentinel (council wf_d04148cb-1e5); the priced figures pin in state.*',
    // Narrowed 2026-11-27 (U11, gap 3): the 70½ band is built and re-cited to the eCFR read, so only the 1959 row is left.
    'tax.rmdStartAge':
      'unverified — pending register entry: the 2026-11-27 eCFR read of 26 CFR 1.401(a)(9)-2(b)(2) clears every row but 1959, which is [Reserved] in the final reg (its 73 rests only on the 2024 proposed rule, 89 FR 58644)',
  }

  /** The pinning walk's whole universe: the registry plus the methodology substrate it also walks. */
  const walkUniverse = async (): Promise<Record<string, { readonly citation: string; readonly directionalUntilPinned: boolean }>> => {
    const { cashRealReturn, productionMarket, survivorSpendingRatio } = await import('../../reference/methodology')
    return {
      ...ALL_CONSTANTS,
      'methodology.productionMarket': productionMarket,
      'methodology.cashRealReturn': cashRealReturn,
      'methodology.survivorSpendingRatio': survivorSpendingRatio,
    }
  }

  it('no flag-false entry carries a non-primary self-description — re-cite against the primary, or flip WITH its kind', async () => {
    const universe = await walkUniverse()
    // Non-vacuity: the sweep must actually walk the entry whose mislabel founded this rule.
    expect(Object.keys(universe)).toContain('tax.ordinaryBracketsMFJ')
    const offenders = Object.entries(universe)
      .filter(([key, e]) => !e.directionalUntilPinned && !(key in EXEMPT) && trips(e))
      .map(([key, e]) => `${key}: "${e.citation}"`)
    expect(
      offenders,
      'flag-false yet self-described non-primary — never flip false to clear a gate (types.ts: laundering)',
    ).toEqual([])
  })

  it('every exemption is live — still flag-false AND still tripping — so the list can only shrink', () => {
    for (const [key, reason] of Object.entries(EXEMPT)) {
      const e = ALL_CONSTANTS[key]
      expect(e, `${key} is a registry entry`).toBeDefined()
      if (e === undefined) continue
      expect(e.directionalUntilPinned, `${key} is directional now — delete its exemption`).toBe(false)
      expect(trips(e), `${key} no longer trips (re-cited to a primary?) — delete its exemption`).toBe(true)
      if (reason.startsWith('design ruling')) {
        expect(e.pinTo, `${key}: a design ruling names no external primary`).toBeUndefined()
      } else {
        expect(reason, `${key}: the only other reason is the unverified-pending one`).toMatch(/^unverified — pending register entry/)
      }
    }
  })

  it('the rule is not vacuous — it reds every self-description class it exists for, and passes a primary read', () => {
    const entry = (citation: string) => sourced(1, { citation, directionalUntilPinned: false })
    // The four mislabels the audit found, verbatim (MFJ brackets, age-65 MFJ, partA2026, magiDefinitions).
    expect(trips(entry('findings §Strand 5 (Tax Foundation 2026 tables)'))).toBe(true)
    expect(trips(entry('findings §Strand 5 ("≈ $1,650/spouse MFJ, pin exact")'))).toBe(true)
    expect(trips(entry('pre65-healthcare doc (grounded summary, not primary)'))).toBe(true)
    expect(trips(entry('pre65-healthcare doc'))).toBe(true)
    // A disclaimer is never rescued by an attestation elsewhere in the same citation.
    expect(trips(entry('CMS fact sheet, read 2026-09-30 (advisory sources; statute not read)'))).toBe(true)
    // A primary read passes — alone, or beside a secondary cross-check.
    expect(trips(entry('IRS Rev. Proc. 2025-32 §4.01 Table 1, rp-25-32.pdf read 2026-09-30'))).toBe(false)
    expect(
      trips(entry('IRS Rev. Proc. 2025-32 Table 3, grounded + adversarially verified against the parsed rp-25-32.pdf + Tax Foundation 2026')),
    ).toBe(false)
  })
})
