/**
 * Sourced reference figures shown as calm INTAKE HINTS — NOT engine inputs.
 *
 * The engine reads NOTHING from here (these never reach `validateParams` or any
 * overlay); they only seed optional-field guidance so a user who genuinely
 * doesn't know a figure gets a grounded reference instead of guessing blind.
 * Each carries its citation + a `directionalUntilPinned` marker, mirroring the
 * `@engine/constants` discipline (burned/062: a SOURCED figure, never a plausible
 * in-range default). This lives in the intake layer — not the engine constants
 * registry — precisely because it is display-only and engine-inert.
 */

/**
 * A calm reference for the OPTIONAL out-of-pocket-medical field. HOUSEHOLD/year,
 * EXCLUDING premiums (the field's own semantics — premiums are added on top by the
 * tool). The field does two jobs: it sizes the HSA qualified cap, and it is held whole
 * in a couple's survivor years (a budget's injected sticky floor; for a budgetless
 * couple, the 2026-10-08 survivor-medical lean — `SimulationParams.survivorOopMedicalReal`).
 * The hint figure itself stays engine-inert: it is SHOWN, never written into the field.
 *
 * Deliberately set just BELOW the federal average, for two reasons:
 *  1. honesty — the distribution is right-skewed, so the average overstates the
 *     typical household (no median-by-age is separately published);
 *  2. direction — a higher OOP entry sizes a LARGER HSA tax-free cap, which nudges an
 *     HSA household's survival answer OPTIMISTIC; the cardinal rule is never
 *     calm-but-optimistic, so the hint must not anchor high.
 *
 * ⚑ THE DIRECTION PREMISE IS NO LONGER ONE-SIDED (2026-10-08). For a budgetless couple
 * WITHOUT an HSA, the same higher entry is now the CAUTIOUS direction — the survivor lean
 * holds more spend whole (+m·(1 − r) a survivor year, m = min(M, S)) and the cap is inert.
 * The below-average anchor is kept for reason 1 (honesty about a right-skewed distribution)
 * and for the HSA class, NOT because a low anchor is safe for everyone: it is not, and no
 * copy may say so.
 * Re-anchoring it is a copy decision (his), never a silent figure change here.
 */
export const OOP_MEDICAL_TYPICAL_HOUSEHOLD = {
  /** The round household anchor ($/yr, real), set just BELOW the federal average — for honesty
   *  (a right-skewed distribution) and for the HSA class, NOT because a low anchor is safe for
   *  every household (the ⚑ above: it is not, and no copy may say so). */
  annual: 3_000,
  /** The federal-average figure the anchor sits "a bit under" — SHOWN to the user (the cold-read:
   *  "a bit under the average" is hollow without the number). The BLS 55–64 out-of-pocket figure
   *  (≈ $3,397, the pre-Medicare couple's reference) rounded to a calm "about $3,400"; carries the
   *  same `directionalUntilPinned` caveat as `annual` (grounded-search-sourced, not primary-table
   *  confirmed). Single-sourced here so the hint copy reads it and never re-types a dated figure. */
  federalAverageApproxAnnual: 3_400,
  citation:
    'BLS Consumer Expenditure Survey 2023 (released 2024-09-25), per consumer unit — out-of-pocket EXCLUDING premiums = medical services + drugs + medical supplies ≈ $3,397 (ages 55–64) / $3,807 (65–74). $3,000 anchors just below that average (the distribution is right-skewed); no median-by-age is separately published.',
  directionalUntilPinned: true,
  pinTo:
    'BLS CE 2023 "Age of reference person" table — verify the medical-services + drugs + medical-supplies cells before pinning (figures currently grounded-search-sourced, not primary-table-confirmed).',
} as const

/**
 * What a year of long-term care costs, by kind: the figures the Long-term care drawer FILLS IN when he chooses a kind (the
 * build menu's Build 1, 2026-12-23). A hint, never an engine input: the household's saved figure is the dollars in the box,
 * which he can change, so a later survey never moves a saved answer. The same three figures RightCapital offers.
 *
 * These are the survey's own 2025 prices. The box holds the dollars of the plan's first year, so the drawer fills in
 * `typicalCareCostFor` (`src/intake/longTermCare.ts`), which brings a figure to that year, and never one of these raw.
 */
export const LONG_TERM_CARE_TYPICAL = {
  /** National yearly medians ($/yr). Home care is 44 hours a week, not round the clock; the nursing home is a private room. */
  yearly: { home: 80_080, 'assisted-living': 74_400, 'nursing-home': 129_575 },
  surveyYear: 2025,
  /** What a blank drawer opens with, RightCapital's own default: home care, for the last two years. */
  defaultKind: 'home',
  defaultYears: 2,
  citation:
    'CareScout Cost of Care Survey 2025, national annual medians (carescout.com/cost-of-care and its Median Cost Data Tables, 2026-03-02; fieldwork July through November 2025; read 2026-12-23): non-medical caregiver $80,080 ($35 an hour × 44 hours × 52 weeks), assisted living $74,400 ($6,200 a month × 12), nursing home private room $129,575 ($355 a day × 365). RightCapital’s default and choices: help.rightcapital.com/data-entry/goals/long-term-care-costs, read 2026-12-23.',
  directionalUntilPinned: false,
  pinTo: 'the next CareScout Cost of Care Survey (about March 2027)',
} as const
