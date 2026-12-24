/**
 * The federal tax constants, 2026 and 2027 (findings §Strand 5; the 2027 figures 2026-12-23). A new year is a new ROW of
 * {@link federalTaxTablesByYear}, never a retype of the last one. Each figure is `Sourced` with its
 * citation + directional marker; figures the research names but does not value
 * are `Unsourced` sentinels (read → throw, burned/062).
 *
 * NOTE: the validated MC spine reads NOTHING from this module (the spine is
 * tax-free); only the tax overlay (U2) consumes it — so a constants change can
 * never perturb a Trinity/Bengen golden case (the reduce-to-spine invariant).
 *
 * STATE TAX (2026-07-15): the `stateIncomeTax` entry below is now a SCOPE SENTINEL, not an
 * OUT marker — state income tax is PRICED for the roster {NC, PA, FL} (their dated figures
 * live in the sibling `stateTax.ts` / `stateTaxConstants` table, consumed by the state
 * overlay) and stays OUT-but-disclosed for every OTHER state. See `stateIncomeTax` +
 * `inOutRule` below.
 */
import {
  sourced,
  type CapitalGainsBreakpoints,
  type ConstantEntry,
  type JointLifeLastSurvivorTable,
  type OrdinaryBracket,
  type RmdAgeBand,
  type SingleLifeTable,
  type Sourced,
  type UniformLifetimeDivisor,
} from './types'
import { jointLifeLastSurvivorData } from './jointLifeLastSurvivor.data'
import { singleLifeTableData } from './singleLifeTable.data'
import type { TaxVintageV3 } from '@shared/model'

/** The newest printed tax year: the last row of {@link federalTaxTablesByYear}. */
export const TAX_YEAR = 2027

/** How much slower than prices the law raises the figures it indexes by the CHAINED price index: the ordinary brackets, the
 *  standard deduction, its age-65 addition and the capital-gains lines. In the engine's after-inflation dollars each of
 *  them keeps a little less of its printed value every year after its own table's (`taxCore.chainedIndexShare`, the one reader). It is
 *  one ratio on the one price path, never a second price index (`priceIndex.ts`' header). */
export const chainedIndexGap = sourced(
  { realShrinkPerYear: 0.0028 },
  {
    citation:
      'Read 2026-12-19. The figure: CBO, February 2026 economic projections (github.com/US-CBO/cbo-data, data/economic/economic_projections/calendar_2026-02.csv): chained CPI-U 183.112 in 2026 to 223.479 in 2036, CPI-U 331.807 to 416.542, so the chained index loses 0.282% a year against prices (0.279% over the last five). The law: 26 U.S.C. §1(f)(3) and (6) define the chained adjustment; §1(j)(3)(B) applies it to the brackets, §63(c)(7)(B)(ii) to the standard deduction, §63(c)(4) to the age-65 addition, §1(j)(5)(C) to the capital-gains lines (law.cornell.edu)',
    directionalUntilPinned: false,
    pinTo: 'CBO’s next economic projections (chained CPI-U against CPI-U)',
    note: 'DERIVATION CHOICES: CBO forecasts the chained index against CPI-U, and the engine’s price path is CPI-W; no adjustment is made, since the two grew 2.56% and 2.55% a year from November 2000 to November 2026 (BLS). The measured gap to CPI-W over those years is 0.24 points a year, and 0.29 since 2015, so the forecast is the cautious end. CBO’s forecast stops in 2036 and the rate is held after it. The law also rounds each line down to a multiple of $50, which is not modeled (rosy, under $50 a line). A higher-inflation stress leaves the gap where it is. A change to this figure ships with an ENGINE_PRICING_LEDGER row on `tax` (no vintage stamp dates it).',
  },
)

/** Legal-basis stamp — OBBBA made the TCJA rate structure PERMANENT, so 2026 is
 *  NOT a sunset reversion. Stamped so a future statutory change reads as a vintage
 *  bump, not silent inflation drift. */
export const legalBasis = sourced('OBBBA — One Big Beautiful Bill Act, signed 2025-07-04', {
  citation: 'IRS Rev. Proc. 2025-32 §1 (Public Law 119-21, 139 Stat. 72 (July 4, 2025), "commonly known as the One, Big, Beautiful Bill Act") + §2.01 (§70101 makes the seven §1(j) rates permanent) + §2.08 (§70102 makes the §63(c)(7) standard deduction permanent), rp-25-32.pdf read 2026-09-30',
  directionalUntilPinned: false,
  legalBasis: 'OBBBA P.L. 119-21 / H.R.1',
  note: 'Made TCJA brackets (10/12/22/24/32/35/37) + the elevated standard deduction permanent.',
})

/** 2026 ordinary-income brackets — MFJ (taxable income). */
export const ordinaryBracketsMFJ = sourced<readonly OrdinaryBracket[]>(
  [
    { rate: 0.1, upTo: 24_800 },
    { rate: 0.12, upTo: 100_800 },
    { rate: 0.22, upTo: 211_400 },
    { rate: 0.24, upTo: 403_550 },
    { rate: 0.32, upTo: 512_450 },
    { rate: 0.35, upTo: 768_700 },
    { rate: 0.37, upTo: null },
  ],
  {
    citation: 'IRS Rev. Proc. 2025-32 §4.01 Table 1 (§1(j)(2)(A), MFJ + surviving spouses), rp-25-32.pdf read 2026-09-30 — all six edges match, and every "The Tax Is" base re-derives from them ($2,480 / $11,600 / $35,932 / $82,048 / $116,896 / $206,583.50), ruling out a column-misaligned parse',
    directionalUntilPinned: false,
    pinTo: 'IRS Revenue Procedure (2026 inflation adjustments)',
  },
)

/** 2026 ordinary-income brackets — SINGLE (taxable income). Load-bearing for the
 *  MFJ→single widow(er) penalty (the survivor's same real dollars fall into these
 *  ~half-width brackets). LANDMINE: edges 1–5 are EXACTLY half of the MFJ table, but
 *  the 37% edge ($640,600) is NOT half of MFJ's $768,700 — the 35% single bracket is
 *  much wider than "half of MFJ". Every edge is typed literally; never derive single
 *  by halving MFJ. (MFS shares these lower edges but its 37% edge is $384,350 — also
 *  not this table.) */
export const ordinaryBracketsSingle = sourced<readonly OrdinaryBracket[]>(
  [
    { rate: 0.1, upTo: 12_400 },
    { rate: 0.12, upTo: 50_400 },
    { rate: 0.22, upTo: 105_700 },
    { rate: 0.24, upTo: 201_775 },
    { rate: 0.32, upTo: 256_225 },
    { rate: 0.35, upTo: 640_600 },
    { rate: 0.37, upTo: null },
  ],
  {
    citation:
      'IRS Rev. Proc. 2025-32 Table 3 (§1(j)(2)(C)), grounded + adversarially verified against the parsed rp-25-32.pdf + Tax Foundation 2026',
    directionalUntilPinned: false,
    pinTo: 'IRS Revenue Procedure 2025-32 (2026 inflation adjustments) — Table 3, single filers',
    legalBasis: 'OBBBA P.L. 119-21 / H.R.1',
    note: '37% edge $640,600 is NOT ½ of MFJ $768,700 (edges 1–5 are ½); type literally, never halve MFJ.',
  },
)

/** 2027 ordinary-income brackets, MFJ (taxable income). */
export const ordinaryBracketsMFJ2027 = sourced<readonly OrdinaryBracket[]>(
  [
    { rate: 0.1, upTo: 25_600 },
    { rate: 0.12, upTo: 104_050 },
    { rate: 0.22, upTo: 218_250 },
    { rate: 0.24, upTo: 416_650 },
    { rate: 0.32, upTo: 529_100 },
    { rate: 0.35, upTo: 793_650 },
    { rate: 0.37, upTo: null },
  ],
  {
    citation:
      'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.01 Table 1. Second paths: Publication 15-T (2027) p. 12, whose annual table prints the same six edges $20,300 higher and the same cumulative tax ($2,560 / $11,974 / $37,098 / $84,714 / $120,698 / $213,290.50, which re-derive from these edges); Form W-4 (2027) line 9 for the top edge; the statute’s formula worked by hand from BLS’s chained CPI-U, all six',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2026-35 §3.01 Table 1',
    legalBasis: 'OBBBA P.L. 119-21 / H.R.1',
  },
)

/** 2027 ordinary-income brackets, SINGLE (taxable income). The 2026 table's landmine holds: the 37% edge, $661,375, is
 *  not half of the joint $793,650. */
export const ordinaryBracketsSingle2027 = sourced<readonly OrdinaryBracket[]>(
  [
    { rate: 0.1, upTo: 12_800 },
    { rate: 0.12, upTo: 52_025 },
    { rate: 0.22, upTo: 109_125 },
    { rate: 0.24, upTo: 208_325 },
    { rate: 0.32, upTo: 264_550 },
    { rate: 0.35, upTo: 661_375 },
    { rate: 0.37, upTo: null },
  ],
  {
    citation:
      'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.01 Table 3. Second paths: Publication 15-T (2027) p. 12, the same six edges $8,000 higher and the same cumulative tax ($1,280 / $5,987 / $18,549 / $42,357 / $60,349 / $199,237.75, which re-derive from these edges); Form W-4 (2027) line 9 for the top edge; the statute’s formula worked by hand from BLS’s chained CPI-U, all six',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2026-35 §3.01 Table 3',
    legalBasis: 'OBBBA P.L. 119-21 / H.R.1',
  },
)

/** Standard deduction (2026). */
export const standardDeductionMFJ = sourced(32_200, {
  citation: 'IRS Rev. Proc. 2025-32 §4.14(1) (§63(c)(2), MFJ + surviving spouses), rp-25-32.pdf read 2026-09-30; §2.08 of the same Rev. Proc. confirms the 2025 base was $31,500 (exactly 2× single)',
  directionalUntilPinned: false,
  pinTo: 'IRS Revenue Procedure (2026)',
})

export const standardDeductionSingle = sourced(16_100, {
  citation:
    'IRS Rev. Proc. 2025-32 §4.14(1) (§63(c)(2)), grounded + adversarially verified against the parsed rp-25-32.pdf + Tax Foundation 2026; re-read 2026-09-30, which corrected the section number (the earlier "§.16(1)" named §4.16, the transportation-fringe section)',
  directionalUntilPinned: false,
  pinTo: 'IRS Revenue Procedure 2025-32 (2026) — §4.14(1)',
  note: 'Confirmed exact $16,100 (= ½ MFJ $32,200; 2025 was $15,750). Basic deduction only — the age-65 addition and the senior bonus stack separately.',
})

/** Standard deduction (2027). */
export const standardDeductionMFJ2027 = sourced(33_200, {
  citation: 'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.15(1). Second paths: Form W-4 (2027) deductions worksheet line 11; the statute’s formula worked by hand from BLS’s chained CPI-U (twice the single amount)',
  directionalUntilPinned: false,
  pinTo: 'IRS Rev. Proc. 2026-35 §3.15(1)',
})

export const standardDeductionSingle2027 = sourced(16_600, {
  citation: 'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.15(1). Second paths: Form W-4 (2027) deductions worksheet line 11; the statute’s formula worked by hand from BLS’s chained CPI-U ($15,750 base, up $850)',
  directionalUntilPinned: false,
  pinTo: 'IRS Rev. Proc. 2026-35 §3.15(1)',
})

/** Age-65+ additional standard deduction, per spouse, MFJ (2026). */
export const age65AdditionMFJ = sourced(1_650, {
  citation: 'IRS Rev. Proc. 2025-32 §4.14(3) (§63(f): "the additional standard deduction amount ... for the aged or the blind is $1,650", increased to $2,050 only if unmarried and not a surviving spouse), rp-25-32.pdf read 2026-09-30',
  directionalUntilPinned: false,
  pinTo: 'IRS Revenue Procedure (2026)',
})

/** 2026 age-65+ additional standard deduction — SINGLE / Head-of-Household (IRC §63(f)).
 *  Applies in the survivor (single-filing) years. LANDMINE: this is the long-standing
 *  §63(f) age/blindness addition — SEPARATE from and STACKABLE with the OBBBA $6,000
 *  senior bonus (`seniorBonus`); never fold them together. The single figure ($2,050)
 *  is LARGER than the MFJ per-spouse figure ($1,650) — not a 2×/½ relationship, type
 *  both literally. Per-box: a single filer who is 65+ AND blind claims 2 × $2,050. */
export const age65AdditionSingle = sourced(2_050, {
  citation:
    'IRS Rev. Proc. 2025-32 §4.14(3) (IRC §63(f)), grounded + adversarially verified against the parsed rp-25-32.pdf + Tax Foundation 2026; re-read 2026-09-30, which corrected the section number (the earlier "§.16(3)" named §4.16, the transportation-fringe section)',
  directionalUntilPinned: false,
  pinTo: 'IRS Revenue Procedure 2025-32 (2026) — §4.14(3) / IRC §63(f)',
  note: 'Distinct from the OBBBA $6,000 senior bonus (they stack). Single $2,050 > MFJ per-spouse $1,650. Inflation-indexed (2025 was $2,000).',
})

/** Age-65+ additional standard deduction, per spouse, MFJ (2027). */
export const age65AdditionMFJ2027 = sourced(1_700, {
  citation: 'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.15(3). Second paths: Form W-4P (2027) line 12 ($3,400 where both are 65 or older); the statute’s formula worked by hand from BLS’s chained CPI-U',
  directionalUntilPinned: false,
  pinTo: 'IRS Rev. Proc. 2026-35 §3.15(3)',
})

/** Age-65+ additional standard deduction, SINGLE (2027). */
export const age65AdditionSingle2027 = sourced(2_100, {
  citation: 'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.15(3) (“increased to $2,100 if the individual is also unmarried and not a surviving spouse”). Second paths: Form W-4P (2027) line 12; the statute’s formula worked by hand from BLS’s chained CPI-U',
  directionalUntilPinned: false,
  pinTo: 'IRS Rev. Proc. 2026-35 §3.15(3)',
})

/**
 * Temporary Senior Bonus Deduction (OBBBA): $6,000 per person age 65+ ($12,000
 * MFJ), on top of the standard deduction, with a MAGI phase-out and a 2028 sunset.
 * THE PHASE-OUT IS PER PERSON (IRS Schedule 1-A Part V, lines 32–37, read 2026-09-25; IRC
 * §151(d)(5)(C)(iii) reduces "the $6,000 amount" — the per-individual figure): ONE reduced
 * amount, $6,000 less 6 % of MAGI over the start, entered once for EACH qualifying spouse. So
 * the "fully gone" ceiling does NOT depend on how many spouses are 65+ — MFJ is gone at $250k
 * with one OR both. LANDMINE (the inverted one this replaces): the research strand read a
 * pooled $12,000 reduced once, gone at $350k for a both-65+ couple — that over-granted up to
 * $6,000 of deduction in the $150k–$350k band (rosy), and the engine priced it until 2026-09-25.
 * NOT inflation-indexed (P.L. 119-21 carries no COLA clause; §151(d)(4) excludes paragraph (5);
 * Rev. Proc. 2025-32 lists no §151 figure): the $6,000 AND both starts are frozen nominal, so the
 * consumer (`taxCore.seniorBonusFor`) deflates them by the one price index inside the window.
 */
export const seniorBonus = sourced(
  {
    perPerson65Plus: 6_000,
    phaseOutStart: { single: 75_000, mfj: 150_000 },
    phaseOutRatePerDollar: 0.06,
    // DERIVED from the three figures above (start + perPerson / rate), never consumed by the
    // engine (the linear per-person form is authoritative) — a shape test pins the identity.
    fullyGoneAbove: { single: 175_000, mfj: 250_000 },
  },
  {
    citation:
      'IRC §151(d)(5)(C) as added by P.L. 119-21 §70103 (enrolled text, read 2026-09-25) · IRS Schedule 1-A (Form 1040) Part V lines 32–37 (the per-person phase-out) · IRS FS-2025-03 · findings §Strand 5 (whose "$350k when both are 65+" is REFUTED by the form)',
    directionalUntilPinned: false,
    pinTo: 'IRS FS-2025-03 / OBBBA H.R.1',
    legalBasis: 'OBBBA P.L. 119-21 / H.R.1',
    // BOTH window ends are CONSUMED by the engine (taxCore.seniorBonusFor prices the bonus
    // ONLY in calendar years [effectiveFrom .. sunsetAfter] — the sunset unit, council
    // 2026-07-09): priced figures now, not narration (insight 074's inverse). Symmetrically
    // pinned in constants.shape.test.ts; never re-typed at the consumer.
    effectiveFrom: 2025,
    sunsetAfter: 2028,
    note: 'Available tax years 2025–2028 only. The phase-out is PER qualifying individual (Schedule 1-A: line 35 entered on 36a AND 36b), so MFJ is fully gone at $250k whether one or both spouses are 65+; single at $175k. Frozen nominal (no COLA) — the consumer deflates the $6,000 and the starts per sim year; the 6 % rate is a rate.',
  },
)

/**
 * RMD start age (the applicable age), keyed by birth date (SECURE 2.0; 26 CFR 1.401(a)(9)-2(b)(2)). Never a flat 73.
 *
 * The 70½ band (U11, 2026-11-27) is drawn by DATE, "born before July 1, 1949" (-2(b)(2)(ii)), so it ends at the first
 * half of 1949 (`bornThroughFirstHalf`) and the next band takes 1949's second half. Its age, 70.5, is reached six
 * calendar months after the 70th birthday (-6(g)(1)(iv)). A dead owner's required beginning date reads it through
 * `requiredBeginningYear` (`src/engine/rmd.ts`), with a birth half; no living member can reach it (anyone born before
 * 1950 is 77 or older in every plan year from 2026, past both 70½ and 72).
 *
 * LANDMINE: the 1959 row's 73 is NOT the final regulation's. (b)(2)(v) is [Reserved]; 73 rests on the 2024 proposed
 * rule (89 FR 58644) and the IRS's own reading. The citation says so, so the gate-honesty tripwire still trips and its
 * named exemption (`constants.shape.test.ts`, narrowed to the 1959 row) stays live. Never re-cite it to pass the
 * tripwire while 1959 rests on the proposed rule (the register's ⚑ NEGATIVE on the `tax.rmdStartAge` entry).
 */
export const rmdStartAge = sourced<readonly RmdAgeBand[]>(
  [
    { bornThrough: 1949, bornThroughFirstHalf: true, age: 70.5 },
    { bornThrough: 1950, age: 72 },
    { bornThrough: 1959, age: 73 },
    { bornThrough: null, age: 75, effectiveFrom: 2033 },
  ],
  {
    citation:
      '26 CFR 1.401(a)(9)-2(b)(2)(ii)–(vi), eCFR read 2026-11-27 (current 2026-11-24): born before 1949-07-01 → 70½ ' +
      '(reached six calendar months after the 70th birthday, -6(g)(1)(iv)), 1949-07-01 through 1950 → 72, 1951–1958 → 73, ' +
      '1960 on → 75. The 1959 row is not primary: (b)(2)(v) is [Reserved], and its 73 is the 2024 proposed rule, 89 FR 58644',
    directionalUntilPinned: false,
    legalBasis: 'SECURE 2.0',
    note: 'The 1959 drafting glitch resolves to 73 (the proposed rule; the final reg reserves it). First RMD due by April 1 of the year after reaching RMD age. The age-75 step is effective 2033.',
  },
)

/**
 * The IRS Single Life Table (26 CFR 1.401(a)(9)-9(b); Pub 590-B Appendix B Table I, "For Use by Beneficiaries"): one
 * person's life expectancy at each age, the divisor an inherited IRA's yearly minimum reads (the heir's age in the year
 * after the death, less one each year after, -5(d)(3)). Read through `singleLifeExpectancy` (`src/engine/rmd.ts`).
 *
 * PROVENANCE lives in the data module's header ({@link ./singleLifeTable.data}): parsed from the eCFR's XML keyed by age,
 * diffed against Pub 590-B read with `pdftotext -raw`, 121 of 121 cells equal (insight 009's method). STABLE: mortality,
 * not inflation (T.D. 9930's table, effective 2022-01-01), so no staleness clock. PINNED from birth: every `tax.*` entry
 * counts as consumed by every tax-on run (`consumedConstantEntries`), so a directional table would withhold every
 * household's token. The last row is the source's "120+"; older ages clamp to it, never extrapolate.
 */
export const singleLifeTable = sourced<SingleLifeTable>(singleLifeTableData, {
  citation:
    'eCFR 26 CFR 1.401(a)(9)-9(b), read 2026-11-27 (GPO XML, current 2026-11-24), verified against the parsed IRS Pub 590-B (2025) Table I: 121 of 121 cells equal',
  directionalUntilPinned: false,
  pinTo: 'IRS Pub 590-B Appendix B Table I (Single Life Expectancy)',
  legalBasis: 'T.D. 9930 (effective 2022-01-01)',
  note: 'Post-2022 table, STABLE (not inflation-indexed). Ages 0 to 119 and "120+"; clamp any older age to the last row.',
})

/**
 * IRS Uniform Lifetime Table (Pub 590-B Table III / Treas. Reg. §1.401(a)(9)-9(c)) —
 * the CURRENT post-2022 table (T.D. 9930, effective for distributions on/after
 * 2022-01-01; the longer-life-expectancy revision). `divisor` is the distribution
 * period: RMD = prior-year-end pre-tax balance ÷ divisor[age in the distribution year].
 *
 * STABLE — mortality-based, NOT inflation-indexed, so 2026 uses the identical table;
 * vintage-stamped to the reg, not a tax year (no annual staleness clock). RMD is
 * NON-CONVERTIBLE: it must be distributed as ordinary income first and cannot be
 * satisfied or reduced by a Roth conversion (a hard legality constraint for U2/U10/U15).
 *
 * LANDMINES: (1) NOT the pre-2022 table (which started at age 70 and had 72 = 25.6) —
 * a ~7% RMD error if confused. (2) Table starts at 72; the 73-start (born 1951–1959)
 * and 75-start (born 1960+, from 2033) cohorts simply never use the earlier rows.
 * (3) Age 120 is the published "120 and over" terminal bucket — clamp any age ≥ 120 to
 * 2.0, never extrapolate. (4) The tail is irregular (113 = 3.1 skips 3.2; 118 = 2.5
 * skips 2.6; 119 = 2.3 skips 2.4) — transcribed exactly, never smoothed.
 */
export const uniformLifetimeTableDivisors = sourced<readonly UniformLifetimeDivisor[]>(
  [
    { age: 72, divisor: 27.4 },
    { age: 73, divisor: 26.5 },
    { age: 74, divisor: 25.5 },
    { age: 75, divisor: 24.6 },
    { age: 76, divisor: 23.7 },
    { age: 77, divisor: 22.9 },
    { age: 78, divisor: 22.0 },
    { age: 79, divisor: 21.1 },
    { age: 80, divisor: 20.2 },
    { age: 81, divisor: 19.4 },
    { age: 82, divisor: 18.5 },
    { age: 83, divisor: 17.7 },
    { age: 84, divisor: 16.8 },
    { age: 85, divisor: 16.0 },
    { age: 86, divisor: 15.2 },
    { age: 87, divisor: 14.4 },
    { age: 88, divisor: 13.7 },
    { age: 89, divisor: 12.9 },
    { age: 90, divisor: 12.2 },
    { age: 91, divisor: 11.5 },
    { age: 92, divisor: 10.8 },
    { age: 93, divisor: 10.1 },
    { age: 94, divisor: 9.5 },
    { age: 95, divisor: 8.9 },
    { age: 96, divisor: 8.4 },
    { age: 97, divisor: 7.8 },
    { age: 98, divisor: 7.3 },
    { age: 99, divisor: 6.8 },
    { age: 100, divisor: 6.4 },
    { age: 101, divisor: 6.0 },
    { age: 102, divisor: 5.6 },
    { age: 103, divisor: 5.2 },
    { age: 104, divisor: 4.9 },
    { age: 105, divisor: 4.6 },
    { age: 106, divisor: 4.3 },
    { age: 107, divisor: 4.1 },
    { age: 108, divisor: 3.9 },
    { age: 109, divisor: 3.7 },
    { age: 110, divisor: 3.5 },
    { age: 111, divisor: 3.4 },
    { age: 112, divisor: 3.3 },
    { age: 113, divisor: 3.1 },
    { age: 114, divisor: 3.0 },
    { age: 115, divisor: 2.9 },
    { age: 116, divisor: 2.8 },
    { age: 117, divisor: 2.7 },
    { age: 118, divisor: 2.5 },
    { age: 119, divisor: 2.3 },
    { age: 120, divisor: 2.0 },
  ],
  {
    citation:
      'IRS Pub 590-B Table III / Treas. Reg. §1.401(a)(9)-9(c), grounded + adversarially verified verbatim against the parsed eCFR 26 CFR 1.401(a)(9)-9(c)',
    directionalUntilPinned: false,
    pinTo: 'IRS Pub 590-B Appendix B Table III (Uniform Lifetime)',
    legalBasis: 'T.D. 9930 (effective 2022-01-01)',
    note: 'Post-2022 table, STABLE (not inflation-indexed). Clamp age ≥ 120 → 2.0. RMD is non-convertible.',
  },
)

/** The Joint Life & Last Survivor Table (Pub 590-B Table II / Treas. Reg.
 *  §1.401(a)(9)-9(d)) — SOURCED (M6b). Used for an owner's lifetime RMD ONLY when the
 *  spouse is the SOLE beneficiary the ENTIRE year AND is MORE THAN 10 years younger
 *  (gap ≥ 11; exactly-10-younger stays on the Uniform Lifetime Table, which already
 *  bakes in a hypothetical 10-yr-younger beneficiary). The grid is SYMMETRIC (cell(a,b)
 *  = cell(b,a)) and RE-ENTERED by both ages every year for the owner's lifetime RMD (NOT
 *  the inherited "subtract-one" method). A LARGER divisor → a SMALLER RMD: using the
 *  Uniform Lifetime Table for a >10yr-younger sole spouse OVERSTATES forced income and
 *  can INVERT a sequencing/conversion ranking (a disclosed-omission flip).
 *
 *  PROVENANCE + VERIFICATION live in the data module header
 *  ({@link ./jointLifeLastSurvivor.data}): transcribed verbatim from the authoritative
 *  eCFR §1.401(a)(9)-9(d) XML (DND/012 — never computed from the engine's own actuarial
 *  formula), cross-verified vs IRS Pub 590-B Table II (2,626/2,627 cells; the lone
 *  (90,76) disagreement resolved to the reg's 14.7), with full symmetry + the
 *  JLLS(age,age-10)==Uniform-Lifetime(age) identity + the documented anchors
 *  (75/64=25.3, 76/60=28.2) all asserted as a golden in `taxOverlay.test.ts`. The
 *  reachable owner-72..120 × younger-spouse rectangle only; ages ≥ 120 clamp (DND/009).
 *  PINNED (`directionalUntilPinned: false`) at the 2026-06-11 P1-exit pin pass with the other
 *  formerly-unsourced tax gaps — a blind double-read against the eCFR/IRS primaries. */
export const jointLifeLastSurvivorTable = sourced<JointLifeLastSurvivorTable>(jointLifeLastSurvivorData, {
  citation:
    'eCFR 26 CFR 1.401(a)(9)-9(d) (authoritative reg, machine-readable GPO XML), cross-verified verbatim vs IRS Pub 590-B Table II',
  directionalUntilPinned: false,
  pinTo: 'IRS Pub 590-B Appendix B Table II (Joint Life & Last Survivor)',
  legalBasis: 'T.D. 9930 (effective 2022-01-01)',
  note: 'Post-2022 table, STABLE (not inflation-indexed). Owner×younger-spouse rectangle (gap ≥ 11). Clamp age ≥ 120. RMD is non-convertible.',
})

/**
 * Social Security provisional-income taxation thresholds. FROZEN since 1983/1993 —
 * NOT inflation-indexed, so NO staleness clock (a frozen constant cannot go stale).
 * These are the statute's NOMINAL dollars, and the engine's income is REAL: the ONE
 * consumer (`taxableSocialSecurity`, taxCore.ts) divides them by the engine's cumulative
 * price index for the sim year's calendar (priceIndex.ts) — a frozen nominal line falls in
 * real terms every year, which is exactly why the law catches more retirees each year.
 * Holding the real line flat (the pre-2026-09-24 engine) had indexed what Congress froze.
 * Provisional income = AGI excluding SS + tax-exempt interest + 50% of SS benefits.
 * Resolve taxable-SS as a per-year bounded FIXED-POINT (provisional → taxable-SS →
 * tax → gross-up → re-converge); reads zero random draws (CRN-safe).
 */
export const ssProvisionalThresholds = sourced(
  {
    mfj: { fiftyPctOver: 32_000, eightyFivePctOver: 44_000 },
    single: { fiftyPctOver: 25_000, eightyFivePctOver: 34_000 },
  },
  {
    citation: 'IRC §86(c)(1) base amount $25,000 / $32,000 joint + §86(c)(2) adjusted base amount $34,000 / $44,000 joint, no indexing clause (uscode.house.gov granule currentthrough 119-111, read 2026-09-30); the inclusion worksheet is IRS Pub 915',
    directionalUntilPinned: false,
    note: 'Thresholds firm-frozen in NOMINAL dollars — the constant stays the statute’s figure; the consumer deflates it per calendar year by the engine’s one price index (priceIndex.ts), never here. Exact inclusion follows the Pub 915 worksheet (not a flat bracket multiply) — that worksheet is directional until pinned.',
  },
)

/** 2026 long-term capital-gains / qualified-dividend rate breakpoints (§1(h)) — the
 *  preferential 0/15/20% schedule, by filing status. Thresholds are TOTAL taxable
 *  income; the gain STACKS on top of ordinary income (fill the ordinary brackets first,
 *  then the gain sits on top), so a couple with large RMDs + SS + conversions can blow
 *  past the 0% ceiling even on a small gain — compute the gain's rate from total taxable
 *  income, never the gain alone. 20% applies above `fifteenRateUpTo`.
 *
 *  LANDMINES: (1) do NOT derive single from MFJ by halving — the 0% single top ($49,450)
 *  IS half MFJ, but the 15% single top ($545,500) is NOT half MFJ ($613,700). (2) On the
 *  first death the survivor flips MFJ→single and the 0% ceiling drops $98,900 → $49,450
 *  (a real lever effect). (3) NIIT (3.8%) is a separate surtax (`niit`, priced on its own
 *  line inside `taxCore.ordinaryPlusCapitalGainsTax`), not part of these edges. (MFS, out of scope, is exactly half MFJ: $49,450 / $306,850.) */
export const capitalGainsBreakpoints = sourced<CapitalGainsBreakpoints>(
  {
    single: { zeroRateUpTo: 49_450, fifteenRateUpTo: 545_500 },
    mfj: { zeroRateUpTo: 98_900, fifteenRateUpTo: 613_700 },
  },
  {
    citation:
      'IRS Rev. Proc. 2025-32 §4.03 (§1(h) maximum capital-gains rate), grounded + adversarially verified against the parsed rp-25-32.pdf + Tax Foundation 2026 Table 6',
    directionalUntilPinned: false,
    pinTo: 'IRS Revenue Procedure 2025-32 (2026) — §4.03 (§1(h))',
    note: 'Total-taxable-income thresholds; gain stacks on ordinary income. Single 15%-top is NOT ½ MFJ. Survivor MFJ→single drops the 0% ceiling $98,900→$49,450.',
  },
)

/** 2027 long-term capital-gains rate breakpoints. The joint 0% top ($102,100) is not the 12% bracket's top ($104,050): the
 *  2025 law gave only the 10% and 12% tops the earlier base year. */
export const capitalGainsBreakpoints2027 = sourced<CapitalGainsBreakpoints>(
  {
    single: { zeroRateUpTo: 51_050, fifteenRateUpTo: 563_200 },
    mfj: { zeroRateUpTo: 102_100, fifteenRateUpTo: 633_600 },
  },
  {
    citation:
      'IRS Rev. Proc. 2026-35 (I.R.B. 2026-48, 2026-11-23, p. 988; advance PDF irs.gov/pub/irs-drop/rp-26-35.pdf, read 2026-12-23) §3.03. Second path: the statute’s formula worked by hand from BLS’s chained CPI-U, all four (no other 2027 IRS print carries them yet)',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2026-35 §3.03 (§1(h))',
  },
)

/** One tax year's printed federal figures: the entries themselves, so each keeps its own citation. */
export interface FederalTaxTableYear {
  readonly taxYear: number
  readonly brackets: { readonly mfj: Sourced<readonly OrdinaryBracket[]>; readonly single: Sourced<readonly OrdinaryBracket[]> }
  readonly standardDeduction: { readonly mfj: Sourced<number>; readonly single: Sourced<number> }
  readonly age65Addition: { readonly mfj: Sourced<number>; readonly single: Sourced<number> }
  readonly gains: Sourced<CapitalGainsBreakpoints>
}

/** The printed federal tables by tax year, oldest first. A calendar year reads the newest row at or before it, brought
 *  into the plan's own dollars and shrunk from the row's own year (`taxCore`'s `buildFederalYear`, the one reader). */
export const federalTaxTablesByYear: readonly FederalTaxTableYear[] = [
  {
    taxYear: 2026,
    brackets: { mfj: ordinaryBracketsMFJ, single: ordinaryBracketsSingle },
    standardDeduction: { mfj: standardDeductionMFJ, single: standardDeductionSingle },
    age65Addition: { mfj: age65AdditionMFJ, single: age65AdditionSingle },
    gains: capitalGainsBreakpoints,
  },
  {
    taxYear: 2027,
    brackets: { mfj: ordinaryBracketsMFJ2027, single: ordinaryBracketsSingle2027 },
    standardDeduction: { mfj: standardDeductionMFJ2027, single: standardDeductionSingle2027 },
    age65Addition: { mfj: age65AdditionMFJ2027, single: age65AdditionSingle2027 },
    gains: capitalGainsBreakpoints2027,
  },
]

/** MFJ → single filing transition at the first death (no QSS grace for the
 *  empty-nest couple this tool models). Same boundary as the joint→survivor
 *  two-regime split the spine already models — NOT a new boundary. */
export const mfjToSingleTransition = sourced(
  { deathYearFilesMFJ: true, yearAfterFilesSingle: true, qssGraceWithoutDependentChild: false },
  {
    citation: 'IRC §6013(a)(2)-(3) + (d)(1)(B) (a joint return for the death year; marital status fixed at the death) · IRC §2(a)(1)(B) + §2(b)(1) (surviving-spouse rates need a dependent child in the home; head of household needs a qualifying person in the home or a dependent parent’s household — the empty-nest survivor modeled here has neither, so single) — uscode.house.gov granules currentthrough 119-111, read 2026-09-30; IRS Pub 501',
    directionalUntilPinned: false,
    note: "QSS MFJ-equivalent rates need a dependent child in the home — the empty-nest couple almost never has one. Survivor's same real dollars fall into ~half-width single brackets with ~half the standard deduction.",
  },
)

/** The main-home sale exclusion (§121; gap 5's plan, `docs/plans/features/one-time-money-in-build-spec.md`, KTD5):
 *  the gain a sale of the main home may leave out of income, $250,000, or $500,000 on a joint return. FROZEN in
 *  NOMINAL dollars since 1997: the constant stays the statute's figure, and its one consumer (`homeSaleTaxableGain` in
 *  `src/engine/homeSale.ts`) divides it by the sale year's deflator beside the price paid, never here (insight 135:
 *  left flat in a real-dollar engine it would be indexed, the rosy way). */
export const homeSaleExclusion = sourced(
  { single: 250_000, joint: 500_000 },
  {
    citation:
      'IRC §121(b)(1) ($250,000) and §121(b)(2)(A) ($500,000 on a joint return where either spouse meets the ownership test, both meet the use test and neither is barred by a sale in the 2 years before), §121(b)(4) (a surviving spouse keeps $500,000 for a sale not later than 2 years after the date of death); no indexing clause, and absent from IRS Rev. Proc. 2025-32 (the 2026 inflation adjustments); IRS Publication 523 (2025), the gain and exclusion worksheets — the primary reads of the one-time money plan, read 2026-11-28',
    directionalUntilPinned: false,
    pinTo: 'IRC §121(b) and IRS Publication 523',
    note: 'Nominal and unindexed: the consumer deflates it per sale year by the household-figure deflator intake hands it (KTD4). A path counts the joint figure while two people are living and in the first year after a death (the engine counts a person through the year they die), and the single figure after that or for a one-person household (KTD6). The late spouse’s half reset to its value at the death (Pub 523; §1014) is not modeled, and leaving it out leans either way: it overstates a survivor’s taxed gain where the home rose above the price paid by the death (a step-up), and understates it where the home was worth less than the price paid at the death (a step-down).',
  },
)

/** The most a net capital loss may take off income other than capital gains in one year (IRC §1211(b)(1); lane tax-b5's
 *  Build A). FROZEN in nominal dollars: the consumer (`capitalLoss.capitalLossLimitReal`) divides it by the year's price
 *  level. The $1,500 half is for a married person's separate return, which the engine never files, so it is not carried. */
export const capitalLossLimit = sourced(
  3_000,
  {
    citation:
      'IRC §1211(b)(1) ("$3,000 ($1,500 in the case of a married individual filing a separate return)"), read 2026-12-24 at uscode.house.gov, release 119-162; second path Schedule D (Form 1040) 2026, line 21 ("($3,000), or if married filing separately, ($1,500)"), https://www.irs.gov/pub/irs-pdf/f1040sd.pdf; no indexing clause, and absent from Rev. Proc. 2025-32 and 2026-35',
    directionalUntilPinned: false,
    pinTo: 'IRC §1211(b)(1)',
    note: 'The carryforward itself has no time limit (§1212(b)(1)). The amount a year uses up is the worksheet’s (Schedule D instructions, Capital Loss Carryover Worksheet), in capitalLoss.ts.',
  },
)

/** The state and local tax deduction's yearly cap (IRC §164(b)(6) and (7)): one figure for a joint and a single return. It
 *  rises 1% a year from 2026 through 2029 and is $10,000 after, and until then falls by 30% of income over a line that
 *  rises 1% a year too, never under $10,000. NOMINAL dollars: `itemized.saltCapReal` divides by the year's price level.
 *  The half figures are for a married person's separate return, which the engine never files. */
export const saltCap = sourced(
  { firstYear: 2026, cap: 40_400, incomeLine: 505_000, yearlyRise: 0.01, lastRisingYear: 2029, incomeRate: 0.3, floor: 10_000, capAfter: 10_000 },
  {
    citation:
      'IRC §164(b)(7)(A) ("(ii) in the case of any taxable year beginning in calendar year 2026, $40,400, (iii) in the case of any taxable year beginning after calendar year 2026 and before 2030, 101 percent of the dollar amount in effect … in the preceding calendar year, and (iv) in the case of any taxable year beginning after calendar year 2029, $10,000"), (b)(7)(B) ("reduced by 30 percent of the excess (if any) of the taxpayer\'s modified adjusted gross income over the threshold amount"; "$505,000"; "101 percent"; "shall not result in the applicable limitation amount being less than $10,000"), read 2026-12-24 at uscode.house.gov, release 119-162; second path for 2027 Form W-4 (2027), page 7, line 6b ("less than $510,050", "up to $40,804"), https://www.irs.gov/pub/irs-pdf/fw4.pdf; for 2026 the Schedule A instructions (draft of Dec 8, 2026), the line 5e worksheet',
    directionalUntilPinned: false,
    pinTo: 'IRC §164(b)(6) and (7); the final Schedule A (Form 1040) instructions',
    note: 'Real estate tax and state income tax share the one cap. The law gives no rounding rule for 2028 and 2029, so none is applied. The income is AGI: nobody here has the foreign income the law adds back.',
  },
)

/** The home-loan balance whose interest may be deducted (IRC §163(h)(3)(F)(i)(II)): one figure, joint or single. FROZEN in
 *  nominal dollars, so its one reader (`itemized.homeInterestAllowed`) takes the loans' own dollars. */
export const homeLoanInterestLimit = sourced(
  750_000,
  {
    citation:
      'IRC §163(h)(3)(F)(i)(II) ("Subparagraph (B)(ii) shall be applied by substituting "$750,000 ($375,000" for "$1,000,000 ($500,000""), read 2026-12-24 at uscode.house.gov, release 119-162; permanent since Pub. L. 119-21 §70108; second path IRS Publication 936 (2026 draft), Table 1 (interest times the limit over the average balance)',
    directionalUntilPinned: false,
    pinTo: 'IRC §163(h)(3)(F); IRS Publication 936',
    note: 'Only debt used to buy, build or substantially improve the home that secures it. Loans from on or before December 15, 2017 keep $1,000,000, which B9 does not ask about: cautious.',
  },
)

/** Cash gifts to charity (IRC §170): for a return that itemizes, up to 60% of AGI, less the first 0.5% of AGI; for one that
 *  does not, up to $1,000, or $2,000 joint, beside the standard deduction. The dollars are FROZEN: the consumer
 *  (`itemized.nonItemizerGiving`) divides them by the year's price level. */
export const charitableGiving = sourced(
  { cashShareOfIncome: 0.6, floorShareOfIncome: 0.005, nonItemizerMfj: 2_000, nonItemizerSingle: 1_000 },
  {
    citation:
      'IRC §170(b)(1)(G)(i) ("60 percent of the taxpayer\'s contribution base"), (b)(1)(I) ("allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer\'s contribution base"), (p) ("not in excess of $1,000 ($2,000 in the case of a joint return)"), read 2026-12-24 at uscode.house.gov, release 119-162; the 0.5% and (p) apply from tax year 2026 (Pub. L. 119-21 §§70424, 70425); second path Form 1040 (2026) line 12f and Form W-4 (2027), page 7, lines 6d and 12',
    directionalUntilPinned: false,
    pinTo: 'IRC §170(b) and (p)',
    note: 'The 60% limit is taken first, then the 0.5% floor ("otherwise allowable"). A gift past 60% carries forward five years in law (§170(d)); B9 drops it: cautious.',
  },
)

/** Medical costs count above this share of AGI (IRC §213(a)). */
export const medicalDeductionFloor = sourced(
  0.075,
  {
    citation:
      'IRC §213(a) ("to the extent that such expenses exceed 7.5 percent of adjusted gross income"), read 2026-12-24 at uscode.house.gov, release 119-162; second path Schedule A (Form 1040) 2026 (draft), line 3',
    directionalUntilPinned: false,
    pinTo: 'IRC §213(a)',
    note: 'What an HSA paid is out (§223(f)(6)). Medicare premiums, their income surcharges, Medigap, Part D and long-term care services count (§213(d); IRS Publication 502).',
  },
)

/** The cut in itemized deductions for a return in the 37% bracket (IRC §68): this share of the smaller of the deductions and
 *  taxable income before them over the bracket's start. */
export const itemizedDeductionCut = sourced(
  { numerator: 2, denominator: 37 },
  {
    citation:
      'IRC §68(a) ("reduced by 2/37 of the lesser of (1) such amount of itemized deductions, or (2) so much of the taxable income of the taxpayer … increased by such amount of itemized deductions … as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins"), (b) (after every other limit), read 2026-12-24 at uscode.house.gov, release 119-162; from tax year 2026 (Pub. L. 119-21 §70111)',
    directionalUntilPinned: false,
    pinTo: 'IRC §68',
    note: 'The Schedule A instructions round the share to 5.4%; the law\'s fraction is used. The senior deduction is not an itemized deduction, so it is neither cut nor in the income tested.',
  },
)

/** A gift sent straight from an IRA to a charity (a qualified charitable distribution, IRC §408(d)(8)): the age it starts at
 *  and the most one person may give a year. The law raises the limit with prices and prints it each autumn; the consumer
 *  (`itemized.iraGiftLimitReal`) carries the last printed year on by the chained index. */
export const iraGiftToCharity = sourced(
  { attainedAge: 70.5, limits: [{ taxYear: 2026, limit: 111_000 }, { taxYear: 2027, limit: 114_000 }] },
  {
    citation:
      'IRC §408(d)(8)(B)(ii) ("made on or after the date that the individual … has attained age 70½"), (A) ("shall not be includible in gross income"), (E) ("shall not be taken into account in determining the deduction under section 170"), (G) (the yearly increase), read 2026-12-24 at uscode.house.gov, release 119-162; $111,000 for 2026: IRS Notice 2025-67, https://www.irs.gov/pub/irs-drop/n-25-67.pdf; $114,000 for 2027: IRS Notice 2026-66, https://www.irs.gov/pub/irs-drop/n-26-66.pdf',
    directionalUntilPinned: false,
    pinTo: 'IRC §408(d)(8) and each year\'s IRS cost-of-living notice',
    note: 'IRAs only, never a 401(k). It counts toward the required withdrawal (IRS Notice 2007-7, A-42). The law rounds the limit to the nearest $1,000; a later year is not rounded here.',
  },
)

/** The net-investment-income tax (NIIT, IRC §1411; the surtax build, `docs/plans/features/niit-surtax-build-spec.md`,
 *  KTD1): 3.8% of the SMALLER of the year's net investment income and its MAGI over the filing's line (Form 8960 lines
 *  12 to 17), never below 0. PRICED since the surtax build's U3, inside `taxCore.ordinaryPlusCapitalGainsTax` through
 *  its one pricer (`taxCore.netInvestmentIncomeTax`), so every reader of the year's federal tax carries it.
 *
 *  What counts as investment income (R1, R2): a taxable draw's realized gain, a home sale's taxed part, a rental's, an
 *  `other` stream's and an after-tax annuity's taxable part, and a working year's entered investment income on the
 *  readings that tax it. Retirement-account money (IRA and 401(k) draws, required withdrawals, an inherited IRA's
 *  withdrawals, a Roth conversion), pay, pensions, alimony and Social Security are never investment income, but each
 *  raises MAGI where it is taxable — so a conversion or an IRA draw MOVES the surtax whenever the MAGI side is the
 *  smaller one (the old "neither sequencing nor conversion moves it" was false at the primary).
 *
 *  The two lines are FROZEN in nominal dollars (§1411(b) has no indexing clause): the constant stays the statute's
 *  figure, and the pricer divides it by the engine's one price index for the calendar year (`priceIndex.ts`), the
 *  frame of the MAGI it is compared with — never here (insight 135; `additionalMedicareTax`'s shape). The 3.8% is a
 *  rate, never deflated. The engine has no married-filing-separately status, so the $125,000 line is not carried. */
export const niit = sourced(
  { rate: 0.038, thresholdMfj: 250_000, thresholdSingle: 200_000 },
  {
    citation:
      '26 U.S.C. §1411(a)(1) ("a tax equal to 3.8 percent of the lesser of" net investment income or modified adjusted gross income over the threshold amount) and §1411(b) ("in the case of a taxpayer making a joint return under section 6013 or a surviving spouse … $250,000", "in any other case, $200,000"; no indexing clause), law.cornell.edu, read 2026-11-28 (the surtax plan) and again 2026-11-29 (U3) · IRS Form 8960 (2025) lines 12 to 17 and the Instructions for Form 8960 dated Feb 4, 2026 (the line 14 threshold table), irs.gov f8960.pdf and i8960.pdf, read 2026-11-28',
    directionalUntilPinned: false,
    pinTo: '26 U.S.C. §1411; IRS Form 8960 and its instructions',
    legalBasis: '26 U.S.C. §1411 (P.L. 111-152 §1402, in force since tax year 2013)',
    note: 'Per RETURN: a joint return (both spouses living, and the year of a death) uses $250,000; a single return (a survivor from the year after the death, or a one-person household) uses $200,000. The engine files no surviving-spouse status (a widow(er) with a dependent child keeps $250,000 for two years under §2(a); gloomy, not modeled). The lines are FROZEN in nominal dollars; the consumer deflates each by the price index for its calendar year, never here. Form 8960 Part II (lines 9a to 11, allocable deductions) is not modeled (it can only lower the tax: gloomy).',
  },
)

/**
 * State income tax — the SCOPE SENTINEL (reconciled 2026-07-15, the state-tax unit). Now
 * PRICED for the roster {NC, PA, FL} (dated figures in the sibling `stateTaxConstants`),
 * OUT-but-disclosed for every OTHER state. The old note ("neither sequencing nor conversion
 * moves it") was FALSE for the roster: NC taxes IRA withdrawals AND Roth conversions at its
 * flat rate, which DOES move the conversion-lever ranking (the D6 rule reclassifies state IN
 * for priced states; the reason the 50-state broad brush was rejected). Everything outside
 * the built roster keeps today's disclosed-out posture VERBATIM.
 */
export const stateIncomeTax = sourced(
  { status: 'IN-for-roster; OUT-but-disclosed-elsewhere' as const, pricedRoster: 'NC, PA, FL' },
  {
    citation: 'findings §Strand 5; state-tax unit (council wf_d04148cb-1e5, 2026-07-15)',
    directionalUntilPinned: false,
    note:
      'PRICED for {NC, PA, FL} via stateTaxConstants — sequencing/conversion MOVE it (NC taxes conversions + withdrawals at the flat rate), so it is IN by the D6 rule. For every state OUTSIDE the built roster the posture is UNCHANGED: OUT-but-disclosed — configurable context the tool does not price. A state-only rate change is clocked by StateTaxVintageV3 (the persistence unit), NOT the federal tax stamp.',
  },
)

/** The falsifiable IN/OUT rule that governs the whole module's scope. */
export const inOutRule = sourced(
  'A tax/health effect is IN iff withdrawal sequencing or a Roth conversion can move it.',
  {
    citation: 'findings §Strand 5 banner',
    directionalUntilPinned: false,
    note: 'IN: ordinary brackets, standard deduction, RMDs, SS-taxation, MFJ→single, ACA-PTC (pre-65), IRMAA (post-65), cap-gains/QD stacking, the lever-sensitive §1014/IRD heir-tax adjustment (leave-more), the 3.8% NIIT (since the surtax build’s U3: a conversion or an IRA draw raises the MAGI it is measured against, so sequencing/conversion move it; see `niit`), AND state income tax FOR THE PRICED ROSTER {NC, PA, FL} (NC taxes conversions — sequencing/conversion move it; see stateTaxConstants). OUT-but-disclosed: state income tax for every state OUTSIDE the built roster.',
  },
)

/** The CURRENT build's tax vintage stamp (P3·U13 — the controls-surface clock; the
 *  healthcareVintageStamp mirror). Keyed on the two things a real statutory/table change
 *  moves: the table year and the legal-basis sentence VERBATIM (any wording change is a
 *  vintage bump — the `acaStatus` precedent). The save path writes it fresh
 *  (`scenarioFromDraft`); U13's staleness comparator diffs a persisted stamp against THIS
 *  at unlock. RMD-age rule + senior-bonus sunset are deliberately NOT here — they are
 *  birth-year/calendar-DERIVED communication notes against the live constants (already
 *  deterministic inside the engine), never stamp-compares. */
export function taxVintageStamp(): TaxVintageV3 {
  return {
    taxYear: TAX_YEAR,
    legalBasis: legalBasis.value,
  }
}

/** The full tax table — also the iteration surface for the shape test. */
export const taxConstants = {
  chainedIndexGap,
  legalBasis,
  ordinaryBracketsMFJ,
  ordinaryBracketsSingle,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle2027,
  standardDeductionMFJ,
  standardDeductionSingle,
  standardDeductionMFJ2027,
  standardDeductionSingle2027,
  age65AdditionMFJ,
  age65AdditionSingle,
  age65AdditionMFJ2027,
  age65AdditionSingle2027,
  seniorBonus,
  rmdStartAge,
  uniformLifetimeTableDivisors,
  jointLifeLastSurvivorTable,
  singleLifeTable,
  ssProvisionalThresholds,
  capitalGainsBreakpoints,
  capitalGainsBreakpoints2027,
  mfjToSingleTransition,
  homeSaleExclusion,
  capitalLossLimit,
  saltCap,
  homeLoanInterestLimit,
  charitableGiving,
  medicalDeductionFloor,
  itemizedDeductionCut,
  iraGiftToCharity,
  niit,
  stateIncomeTax,
  inOutRule,
} satisfies Record<string, ConstantEntry>
