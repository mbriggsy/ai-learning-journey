/**
 * The contribution-limit constants, 2026 and 2027 (Track C1 — the accumulation data foundation). A new year is a new ROW
 * of `contributionLimitsByYear`, never a retype of the last one.
 *
 * These are INTAKE SANITY CEILINGS (R19) + the per-runway-year expansion rule —
 * NEVER a per-year engine formula: the user enters per-account contribution
 * amounts, each in the account it goes into (§603's Roth catch-up is a line beside the deposit, `rothCatchUp.ts`); the engine adds
 * the employer match (→ pretax). D1's `intakeMap` expansion applies the age-band
 * ceiling PER RUNWAY YEAR (the §109 60–63 super catch-up EXPIRES at 64 — a flat
 * projection of a today-legal super amount would compound legally-impossible
 * contributions through 64+ → overstated balance → falsely-early date, the
 * calm-but-wrong-optimistic sin). The step-down is encoded IN the band data.
 *
 * Every 2026 figure read VERBATIM from its primary (IRS Notice 2025-67 / Rev. Proc.
 * 2025-19 / IRC §223(b)(3)(B)) and cross-verified against ≥2 independently-written
 * professional publishers (2026-06-10, the C1 research pass) — PINNED 2026-06-11
 * at the P1-exit pass (blind double-read vs the primaries; the 11,250 and 1,100
 * traps held). The spine reads NOTHING from here.
 */
import {
  sourced,
  type CatchUpBand,
  type ConstantEntry,
  type EmployerPlanLimits,
  type IraLimits,
  type Sourced,
} from './types'

/** The newest printed year of limits: the last row of {@link contributionLimitsByYear}. */
export const CONTRIBUTION_YEAR = 2027

/** The 2026 age-50 regular catch-up (IRC §414(v)(2)(B)(i)) — ONE transcription site
 *  (burned/061): both the 50–59 band and the 64+ step-down band ARE this tier (the
 *  §109 super band expiring returns the contributor to the regular tier — a
 *  structural fact, not a numeric coincidence; a COLA bump edits one literal). */
const regularCatchUp2026 = 8_000

/** 2026 employer-plan (401(k)/403(b)) elective-deferral limit + age-banded catch-ups.
 *  Catch-up eligibility keys on the age ATTAINED AS OF DEC 31 of the year (attain 60
 *  mid-year ⇒ the super band applies that whole year; attain 64 mid-year ⇒ INELIGIBLE
 *  for the super band that whole year — back to the age-50 tier; the publishers flag
 *  the turn-64 year as an excess-deferral trap). The 60–63 band REPLACES the age-50
 *  band (in lieu of, never additive: 60–63 total = 24,500 + 11,250, NOT + 8,000 too)
 *  and is an OPTIONAL plan feature — these bands are the MAXIMUM legal ceiling; a
 *  user whose plan lacks the super tier simply enters less (a ceiling, not a default). */
export const employerPlan2026 = sourced<EmployerPlanLimits>(
  {
    electiveDeferral: 24_500,
    rothCatchUpPayOver: 150_000,
    catchUpBands: [
      { fromAge: 50, toAge: 59, amount: regularCatchUp2026 },
      {
        fromAge: 60,
        toAge: 63,
        amount: 11_250,
        legalBasis: 'SECURE 2.0 §109; IRC §414(v)(2)(E)',
      },
      { fromAge: 64, toAge: null, amount: regularCatchUp2026 },
    ],
  },
  {
    citation:
      'IRS Notice 2025-67 (n-25-67.pdf, read verbatim: deferral "increased from $23,500 to $24,500"; age-50 catch-up "increased from $7,500 to $8,000"; 60–63 catch-up "remains $11,250"; read again 2026-12-28: "The Roth catch-up wage threshold for 2025, which under section 414(v)(7)(A) is used to determine whether an individual’s catch-up contributions … for 2026 must be designated as Roth contributions, is increased from $145,000 to $150,000") + cross-verified vs Mercer / Milliman / Journal of Accountancy — zero disagreement',
    directionalUntilPinned: false,
    pinTo: 'IRS Notice 2025-67 (irs.gov/pub/irs-drop/n-25-67.pdf)',
    legalBasis: 'IRC §402(g)(1) / §414(v)(2)(B)(i) / §414(v)(2)(E) (SECURE 2.0 §109) / §414(v)(7)(A) (SECURE 2.0 §603)',
    note: 'The same $24,500 applies to governmental 457(b) (§457(e)(15)). The $11,250 super amount is its OWN COLA-indexed figure — NEVER derive it as 150% × the current-year catch-up (150% × $8,000 = $12,000 is WRONG for 2026; the statutory base is 150% × the 2024 $7,500, indexed thereafter, and 2026 rounding left it flat). SECURE 2.0 §603: from 2026, last year’s FICA wages from that employer over `rothCatchUpPayOver` force ALL catch-up dollars to Roth. No run moves a deposit for it: a line beside the deposit says which part (`src/intake/rothCatchUp.ts`).',
  },
)

/** 2026 IRA contribution limit + the age-50 catch-up (traditional + Roth combined).
 *  The catch-up is INDEXED under SECURE 2.0 §108 — 2026 is its FIRST-EVER move off
 *  $1,000 ($1,100); any source still showing $1,000 is pre-2026 stale. */
export const ira2026 = sourced<IraLimits>(
  {
    contributionLimit: 7_500,
    catchUpBands: [
      { fromAge: 50, toAge: null, amount: 1_100, legalBasis: 'SECURE 2.0 §108; IRC §219(b)(5)(B)(ii)' },
    ],
  },
  {
    citation:
      'IRS Notice 2025-67 (n-25-67.pdf, read verbatim: limit "increased from $7,000 to $7,500"; catch-up "increased from $1,000 to $1,100") + cross-verified vs Mercer / Milliman / Journal of Accountancy / Fidelity — zero disagreement',
    directionalUntilPinned: false,
    pinTo: 'IRS Notice 2025-67 (irs.gov/pub/irs-drop/n-25-67.pdf)',
    legalBasis: 'IRC §219(b)(5); SECURE 2.0 §108 (catch-up indexing, effective 2024)',
    note: 'Limit is traditional + Roth COMBINED, per person. 50+ total = $8,600.',
  },
)

/** 2026 §415(c) defined-contribution annual-additions ceiling (employee + employer,
 *  lesser of 100% of compensation or this figure). Catch-up contributions are
 *  EXCLUDED from annual additions — they sit ON TOP, so the effective per-account
 *  employee+employer ceiling for a catch-up-eligible person is this figure PLUS
 *  their applicable band amount (D1’s contribution+match sanity ceiling must add
 *  the band, never cap at the bare $72,000). */
export const annualAdditions415c2026 = sourced(72_000, {
  citation:
    'IRS Notice 2025-67 (n-25-67.pdf, read verbatim: "increased in 2026 from $70,000 to $72,000") + cross-verified vs Mercer / Milliman / Journal of Accountancy — zero disagreement',
  directionalUntilPinned: false,
  pinTo: 'IRS Notice 2025-67 (irs.gov/pub/irs-drop/n-25-67.pdf)',
  legalBasis: 'IRC §415(c)(1)(A)',
})

/** HSA contribution limits + HDHP qualification thresholds (2026). MOVED here from
 *  `health.ts` at C1 (it is a CONTRIBUTION-limit figure family; health keeps the
 *  spend-side HSA rules) — values unchanged, re-verified verbatim 2026-06-10.
 *  PROVENANCE SPLIT: the COLA figures cite Rev. Proc. 2025-19 §2.01; the age-55
 *  catch-up is NOT a Rev. Proc. figure at all — it is statutorily FIXED at $1,000
 *  by IRC §223(b)(3)(B) ("2009 and thereafter: $1,000", no §223(g) COLA
 *  cross-reference) and can only change by act of Congress. */
export const hsa2026 = sourced(
  {
    contributionSelfOnly: 4_400,
    contributionFamily: 8_750,
    hdhpMinDeductible: { selfOnly: 1_700, family: 3_400 },
    maxOutOfPocket: { selfOnly: 8_500, family: 17_000 },
    catchUp55Plus: 1_000,
  },
  {
    citation:
      'IRS Rev. Proc. 2025-19 §2.01 (rp-25-19.pdf, read verbatim: $4,400 / $8,750 / $1,700 / $3,400 / $8,500 / $17,000) + IRC §223(b)(3)(B) statutory table for the fixed $1,000 catch-up (uscode.house.gov — the catch-up appears NOWHERE in the Rev. Proc.) + cross-verified vs SHRM / Mercer / Fidelity / Thomson Reuters — zero disagreement',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2025-19 (rp-25-19.pdf) + IRC §223(b)(3)(B)',
    note: 'Catch-up (55+) is +$1,000 in EACH spouse’s OWN HSA (cannot stack in one account — Pub 969 verbatim). The §223 HDHP out-of-pocket cap is DISTINCT from the (higher) ACA §1302 MOOP — never conflate. Medicare ENROLLMENT (not mere eligibility) zeroes contribution eligibility, prorated monthly; retroactive Part A (up to 6 months, claiming SS past 65) backdates the cutoff — the retro trap is disclosed at intake (D1), not modeled (plan §6/C2).',
  },
)

/** The 2027 age-50 regular catch-up: one transcription site, as {@link regularCatchUp2026}. */
const regularCatchUp2027 = 8_500

/** 2027 employer-plan elective-deferral limit + age-banded catch-ups. The bands work as {@link employerPlan2026}'s do. */
export const employerPlan2027 = sourced<EmployerPlanLimits>(
  {
    electiveDeferral: 25_500,
    rothCatchUpPayOver: 155_000,
    catchUpBands: [
      { fromAge: 50, toAge: 59, amount: regularCatchUp2027 },
      { fromAge: 60, toAge: 63, amount: 11_750, legalBasis: 'SECURE 2.0 §109; IRC §414(v)(2)(E)' },
      { fromAge: 64, toAge: null, amount: regularCatchUp2027 },
    ],
  },
  {
    citation:
      'IRS Notice 2026-66 (I.R.B. 2026-48, 2026-11-23, p. 984; irs.gov/pub/irs-drop/n-26-66.pdf, read 2026-12-23: deferral "is increased from $24,500 to $25,500"; age-50 catch-up "increased from $8,000 to $8,500"; ages 60 to 63 "increases from $11,250 to $11,750"; read 2026-12-28: "The Roth catch-up wage threshold for 2026 … for 2027 … is increased from $150,000 to $155,000"). Second path: §415(d) by hand from BLS’s CPI-U, third quarter 2026: $15,000 × 335.2793 / 196.8667 = $25,546, $5,000 the same way = $8,515, $11,250 × 335.2793 / 314.8790 = $11,979, each increase rounded down to $500',
    directionalUntilPinned: false,
    pinTo: 'IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf)',
    legalBasis: 'IRC §402(g)(1) / §414(v)(2)(B)(i) / §414(v)(2)(E) (SECURE 2.0 §109) / §414(v)(7)(A) (SECURE 2.0 §603)',
    note: 'The $11,750 is its OWN indexed figure from an $11,250 base, never 150% of the year’s regular catch-up (150% × $8,500 = $12,750 is WRONG for 2027). The Roth catch-up rule reads 2026’s FICA wages for 2027’s deposits, in words alone, as in 2026.',
  },
)

/** 2027 IRA contribution limit + the age-50 catch-up: both UNCHANGED from 2026. */
export const ira2027 = sourced<IraLimits>(
  {
    contributionLimit: 7_500,
    catchUpBands: [
      { fromAge: 50, toAge: null, amount: 1_100, legalBasis: 'SECURE 2.0 §108; IRC §219(b)(5)(B)(ii)' },
    ],
  },
  {
    citation:
      'IRS Notice 2026-66 (I.R.B. 2026-48, 2026-11-23, p. 984; irs.gov/pub/irs-drop/n-26-66.pdf, read 2026-12-23: the limit "remains $7,500"; the catch-up "remains $1,100"). Second path: §219(b)(5) by hand from the chained CPI-U, about $7,830 rounded down to $500 and $1,143 rounded down to $100',
    directionalUntilPinned: false,
    pinTo: 'IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf)',
    legalBasis: 'IRC §219(b)(5); SECURE 2.0 §108 (catch-up indexing, effective 2024)',
    note: 'Unchanged in print, so worth one price rise less in real dollars than 2026’s. Limit is traditional + Roth COMBINED, per person.',
  },
)

/** 2027 §415(c) defined-contribution annual-additions ceiling. Catch-ups sit ON TOP, as in 2026. */
export const annualAdditions415c2027 = sourced(75_000, {
  citation:
    'IRS Notice 2026-66 (I.R.B. 2026-48, 2026-11-23, p. 984; irs.gov/pub/irs-drop/n-26-66.pdf, read 2026-12-23: "is increased in 2027 from $72,000 to $75,000"). Second path: §415(d) by hand from BLS’s CPI-U, $40,000 × 335.2793 / 177.7667 = $75,443, the increase rounded down to $1,000',
  directionalUntilPinned: false,
  pinTo: 'IRS Notice 2026-66 (irs.gov/pub/irs-drop/n-26-66.pdf)',
  legalBasis: 'IRC §415(c)(1)(A)',
})

/** HSA contribution limits + HDHP qualification thresholds (2027). The age-55 catch-up stays the statute's $1,000. */
export const hsa2027 = sourced(
  {
    contributionSelfOnly: 4_500,
    contributionFamily: 9_000,
    hdhpMinDeductible: { selfOnly: 1_750, family: 3_500 },
    maxOutOfPocket: { selfOnly: 8_700, family: 17_400 },
    catchUp55Plus: 1_000,
  },
  {
    citation:
      'IRS Rev. Proc. 2026-24 §3.01 (I.R.B. 2026-25, 2026-06-15, p. 1582; irs.gov/pub/irs-drop/rp-26-24.pdf, read 2026-12-23: $4,500 / $9,000 / $1,750 / $3,500 / $8,700 / $17,400) + IRC §223(b)(3)(B) for the fixed $1,000 catch-up. Second path: HealthCare.gov’s 2027 table, all six',
    directionalUntilPinned: false,
    pinTo: 'IRS Rev. Proc. 2026-24 (rp-26-24.pdf) + IRC §223(b)(3)(B)',
    note: 'Read as `hsa2026` says.',
  },
)

/** One year's printed deposit limits: the entries themselves, so each keeps its own citation. */
export interface ContributionLimitsYear {
  readonly year: number
  readonly employerPlan: Sourced<EmployerPlanLimits>
  readonly ira: Sourced<IraLimits>
  readonly annualAdditions415c: Sourced<number>
  readonly hsa: Sourced<{ readonly contributionFamily: number; readonly catchUp55Plus: number }>
}

/** The deposit limits by year, oldest first. */
export const contributionLimitsByYear: readonly ContributionLimitsYear[] = [
  { year: 2026, employerPlan: employerPlan2026, ira: ira2026, annualAdditions415c: annualAdditions415c2026, hsa: hsa2026 },
  { year: 2027, employerPlan: employerPlan2027, ira: ira2027, annualAdditions415c: annualAdditions415c2027, hsa: hsa2027 },
]

/** The limits `calendarYear` reads: the newest row at or before it; the oldest for an earlier year. */
export function contributionLimitsFor(calendarYear: number): ContributionLimitsYear {
  if (!Number.isInteger(calendarYear)) {
    throw new Error(`[constants] contributionLimitsFor: calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  let row = contributionLimitsByYear[0]!
  for (const candidate of contributionLimitsByYear) if (candidate.year <= calendarYear) row = candidate
  return row
}

/** The account kinds whose catch-up bands differ. */
export type CatchUpAccountKind = 'employerPlan' | 'ira' | 'hsa'

/** The HSA catch-up as a band, DERIVED from the year's own HSA entry (burned/061 — derive at
 *  execution, never re-type): age 55+, open-ended, statutorily fixed. */
const hsaCatchUpBands = (limits: ContributionLimitsYear): readonly CatchUpBand[] => [
  { fromAge: 55, toAge: null, amount: limits.hsa.value.catchUp55Plus, legalBasis: 'IRC §223(b)(3)(B) (fixed, not indexed)' },
]

/**
 * The age-band catch-up lookup (C1): the catch-up amount for a contributor’s
 * YEAR-END ATTAINED age + account kind, in one year's printed `limits`. Returns 0 below the first band. This is the
 * primitive D1’s per-runway-year ceiling expansion reads — the 60–63 super band
 * expiring at 64 is IN the band data, so a runway crossing 64 steps down
 * automatically (never a flat projection of a today-legal amount).
 *
 * The guard gates on the PROPERTY the band lookup needs (insight 020): a year-end
 * attained age is a finite INTEGER in the human range. Finiteness FIRST (insight
 * 010 — a NaN passes every relational guard); integrality next (the bands are
 * integer-contiguous, so a fractional 59.5 would match NO band and `?? 0` would
 * return a silent plausible default — the exact class burned/062 bans); the 120 cap
 * mirrors the ULT/JLLS "120 and over" terminal-bucket precedent and catches the
 * birth-year-passed-as-age units bug (1975 would otherwise resolve to the 64+ tier).
 */
export const catchUpForAge = (age: number, kind: CatchUpAccountKind, limits: ContributionLimitsYear): number => {
  if (!Number.isFinite(age) || !Number.isInteger(age) || age < 0 || age > 120) {
    throw new Error(
      `[constants] catchUpForAge: age must be a finite INTEGER year-end attained age in [0, 120] (got ${age}) — insights 010/020, no silent default (burned/062)`,
    )
  }
  let bands: readonly CatchUpBand[]
  switch (kind) {
    case 'employerPlan':
      bands = limits.employerPlan.value.catchUpBands
      break
    case 'ira':
      bands = limits.ira.value.catchUpBands
      break
    case 'hsa':
      bands = hsaCatchUpBands(limits)
      break
    default: {
      // Compile-time exhaustiveness + runtime fail-loud (the sequencing.ts pattern):
      // a future CatchUpAccountKind member fails typecheck HERE, and a runtime stray
      // kind (untyped persisted data / a cast) throws instead of silently pricing as
      // the last branch (burned/062).
      const exhaustive: never = kind
      throw new Error(`[constants] catchUpForAge: unknown account kind ${String(exhaustive)} — no default bands (burned/062)`)
    }
  }
  const band = bands.find((b) => age >= b.fromAge && (b.toAge === null || age <= b.toAge))
  return band?.amount ?? 0
}

/** The full contribution table — also the iteration surface for the shape test. */
export const contributionConstants = {
  employerPlan2026,
  ira2026,
  annualAdditions415c2026,
  hsa2026,
  employerPlan2027,
  ira2027,
  annualAdditions415c2027,
  hsa2027,
} satisfies Record<string, ConstantEntry>
