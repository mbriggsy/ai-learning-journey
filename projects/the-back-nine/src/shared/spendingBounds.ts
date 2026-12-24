/**
 * Range bounds for a budget line's two schema-version-8 answers (gap 4's plan,
 * `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`, KTD4 and KTD5): how often the line repeats
 * (`everyYears`) and how its dollars change (`growthRate`); at schema version 14, a loan's interest rate (KTD7); and, at
 * schema version 15, each setting of a saved spending style (the reacting-spending plan's KTD12, at the end of this file).
 * Every gate reads them here and never re-types them (insight 020; the `incomeBounds.ts` pattern): the restore codec, the
 * budget validator, the Living drawer and the loan drawer.
 *
 * WHICH SIDE EACH BOUND GUARDS (insights 046 and 050). A rate compiles to a fixed, seedless factor that moves every
 * path the same way, so the confidence fan cannot see a wrong one: the range gate is the only defense. On SPENDING the
 * rosy side is a LOW rate (less spending later), so the floor is the bound that guards the cardinal direction, and it is
 * definitional: a cost that falls in dollars is not offered, so 0 (the same dollar amount every year) is the least a line
 * can say. The ceiling sits on the HARSH side (more spending), so it is a plausibility catch for a gross mis-entry, not a
 * guard against a calm-but-wrong answer. A repeat's rosy side is a LONG repeat (fewer charges), and no bound can tell a
 * typed 50 meant as 5 from a real answer, so the drawer reads the repeat back in the household's own years (U8).
 */

import type { CitedBound } from './incomeBounds'

/** The least yearly rate a line can carry: 0, the same dollar amount every year. Written as the literal so
 *  `parsePercent('0') === 0` exactly. */
export const GROWTH_RATE_MIN: CitedBound = {
  value: 0,
  citation:
    "Gap 4's plan, KTD4 and Assumptions: a cost that falls in dollars is not offered, so a fixed-dollar line (a fixed-rate mortgage payment, a flat subscription) is the floor. Definitional, and it is the bound on the rosy side.",
}

/**
 * The greatest yearly rate a line can carry. WRITTEN AS THE LITERAL `0.15` so `parsePercent('15') === 0.15` exactly
 * (`15/100` is the same IEEE-754 double as the literal), so a typed 15 clears the inclusive `<= 0.15`.
 */
export const GROWTH_RATE_MAX: CitedBound = {
  value: 0.15,
  citation:
    "Gap 4's plan, KTD4 and Assumptions: a plausibility ceiling on the harsh side, several times the price index's own yearly rates (`src/engine/constants/health.ts`) so a real fast-rising cost clears it, low enough to catch a typed whole number meant as a smaller one. It never guards the rosy side; the floor does.",
}

/** The shortest repeat: every 2 years. A repeat of 1 would be a second spelling of "every year", which is written as
 *  the field's absence. */
export const EVERY_YEARS_MIN: CitedBound = {
  value: 2,
  citation: "Gap 4's plan, KTD5: 1 is refused because it would be a second spelling of every year (the field absent).",
}

/** The longest repeat: every 50 years. */
export const EVERY_YEARS_MAX: CitedBound = {
  value: 50,
  citation:
    "Gap 4's plan, KTD5: half a century, longer than any repeating purchase a household plans (a car, a roof, a big trip); it only catches a gross mis-entry. Its rosy side (a long repeat charges less often) is read back in the drawer, not bounded.",
}

/** A line's yearly rate within [GROWTH_RATE_MIN, GROWTH_RATE_MAX], inclusive at both ends. The caller checks finiteness
 *  FIRST (insights 008 and 010: a NaN passes every relational compare). */
export const growthRateInRange = (v: number): boolean => v >= GROWTH_RATE_MIN.value && v <= GROWTH_RATE_MAX.value

/** A line's repeat: a whole number of years within [EVERY_YEARS_MIN, EVERY_YEARS_MAX]. False for a fraction, a NaN or
 *  an infinity (`Number.isInteger` is false for each). */
export const everyYearsInRange = (v: number): boolean =>
  Number.isInteger(v) && v >= EVERY_YEARS_MIN.value && v <= EVERY_YEARS_MAX.value

/** The shortest repeat of a purchase: every year. A budget line refuses 1 because its blank already means every year; a
 *  purchase's blank means once, so 1 is the one way to say it. */
export const PURCHASE_EVERY_YEARS_MIN: CitedBound = {
  value: 1,
  citation: 'The spending-by-year build: a yearly cost with a calendar start and end (rent for a child at college, a travel year).',
}

/** A purchase's repeat: a whole number of years within [PURCHASE_EVERY_YEARS_MIN, EVERY_YEARS_MAX]. */
export const purchaseEveryYearsInRange = (v: number): boolean =>
  Number.isInteger(v) && v >= PURCHASE_EVERY_YEARS_MIN.value && v <= EVERY_YEARS_MAX.value

// ── A loan's interest rate (schema version 14; gap 4's plan, KTD7) ──────────────────────────────────────────────────
// WHICH SIDE EACH BOUND GUARDS. A loan's payment is fixed, so its rate moves only the schedule: a LOWER rate pays the
// balance off sooner, fewer payments, so the rosy side is a low rate. Its floor is definitional (a loan that pays the
// lender less than it borrowed is not offered), and a rate typed too low inside the range (0.06% meant as 6%) is caught
// by the drawer's payoff read-back, which then lands years early (KTD10), never by a bound. The ceiling sits on the
// harsh side: a plausibility catch for a typed whole number stored as one.

/** The least yearly interest rate a loan can carry: 0, an interest-free loan (the schedule's own path, no division by
 *  the rate). Written as the literal so `parsePercent('0') === 0` exactly. */
export const INTEREST_RATE_MIN: CitedBound = {
  value: 0,
  citation:
    "Gap 4's plan, KTD7: an interest-free loan (a family loan, a 0% car promotion) is the floor. Definitional, and it is the bound on the rosy side.",
}

/** The greatest yearly interest rate a loan can carry. WRITTEN AS THE LITERAL `0.3` so `parsePercent('30') === 0.3`
 *  exactly (`30/100` is the same IEEE-754 double as the literal), so a typed 30 clears the inclusive `<= 0.3`. */
export const INTEREST_RATE_MAX: CitedBound = {
  value: 0.3,
  citation:
    "Gap 4's plan, KTD7: a plausibility ceiling on the harsh side (a higher rate stretches a fixed payment over more years), set well above the mortgage and car-loan rates the loan record is built for; it catches a typed whole number stored as one. It never guards the rosy side; the floor and the payoff read-back do.",
}

/** A loan's yearly interest rate within [INTEREST_RATE_MIN, INTEREST_RATE_MAX], inclusive at both ends. The caller
 *  checks finiteness FIRST (insights 008 and 010). */
export const interestRateInRange = (v: number): boolean => v >= INTEREST_RATE_MIN.value && v <= INTEREST_RATE_MAX.value

// ── A saved spending style's settings (schema version 15; the reacting-spending plan's KTD12) ─────────────────────────
// Every share, size and rate is a FRACTION, the unit `parsePercent` makes (insight 188), and each bound is written as the
// literal `parsePercent` makes from the typed end, so a typed 20 clears the inclusive `<= 0.2`. WHICH SIDE EACH BOUND
// GUARDS: none guards a rosy side. They are plausibility limits that catch a slip of the keys; a setting that cuts more
// is what the rule's four facts show (R13), so no bound stands between a household and a harsher rule. The codec and the
// Living drawer read them here; no tray file does, and a lever the tray keeps is checked by the codec.

/** The youngest age a Guardrails cut or raise may be set to fire before. Whole years. */
export const RULE_AGE_MIN: CitedBound = {
  value: 50,
  citation: 'The reacting-spending plan, KTD12: under 50 no household this tool is built for is retired, so a younger age is a slip.',
}

/** The oldest age a Guardrails cut or raise may be set to fire before. Whole years. */
export const RULE_AGE_MAX: CitedBound = {
  value: 120,
  citation: 'The reacting-spending plan, KTD12: past every lifespan the engine draws, so 120 means "always".',
}

/** The least trigger share, a fraction: 1%. Written as the literal `0.01` so `parsePercent('1') === 0.01` exactly. */
export const TRIGGER_SHARE_MIN: CitedBound = {
  value: 0.01,
  citation: 'The reacting-spending plan, KTD12: a trigger of 0% would fire on any move at all, float noise included (the b9-83 review).',
}

/** The greatest trigger share, a fraction: 100%. */
export const TRIGGER_SHARE_MAX: CitedBound = {
  value: 1,
  citation: 'The reacting-spending plan, KTD12: past 100% the lower rail is below zero.',
}

/** The least cut or raise size: 0, which turns that half of the rule off (allowed on purpose). */
export const STEP_SIZE_MIN: CitedBound = {
  value: 0,
  citation: 'The reacting-spending plan, KTD12: a size of 0% turns that half of the rule off, on purpose.',
}

/** The greatest cut or raise size, a fraction: 50%. Written as the literal `0.5` so `parsePercent('50') === 0.5`. */
export const STEP_SIZE_MAX: CitedBound = {
  value: 0.5,
  citation: 'The reacting-spending plan, KTD12: a step past half of living spending is a typed slip.',
}

/** A typed starting rate must be ABOVE this (exclusive): 0 means no rails (R5n), which is not a rate to type. */
export const STARTING_RATE_ABOVE: CitedBound = {
  value: 0,
  citation: 'The reacting-spending plan, KTD12 and R5n: a rate of 0 means no rails, so it is refused, never typed.',
}

/** The greatest typed starting rate, a fraction: 20%. Written as the literal `0.2` so `parsePercent('20') === 0.2`. */
export const STARTING_RATE_MAX: CitedBound = {
  value: 0.2,
  citation: 'The reacting-spending plan, KTD12: past 20% the savings last five years.',
}

/** The greatest Floor and Ceiling lower share, a fraction: 100% below the plan (its least, 0, is never below it). */
export const RULE_LOWER_SHARE_MAX: CitedBound = {
  value: 1,
  citation: 'The reacting-spending plan, KTD12: 100% below the plan leaves only the essentials as the limit; 0% is never below the plan.',
}

/** The greatest Floor and Ceiling upper share, a fraction: 200% above the plan (its least, 0, is never above it). Written
 *  as the literal `2` so `parsePercent('200') === 2`. */
export const RULE_UPPER_SHARE_MAX: CitedBound = {
  value: 2,
  citation: 'The reacting-spending plan, KTD12: past three times the plan is a typed slip; 0% is never above the plan.',
}

/** A Guardrails age: a whole number of years within [RULE_AGE_MIN, RULE_AGE_MAX]. False for a fraction, a NaN or an
 *  infinity. */
export const ruleAgeInRange = (v: number): boolean => Number.isInteger(v) && v >= RULE_AGE_MIN.value && v <= RULE_AGE_MAX.value

/** A trigger share within [TRIGGER_SHARE_MIN, TRIGGER_SHARE_MAX]. The caller checks finiteness FIRST (insights 008, 010). */
export const triggerShareInRange = (v: number): boolean => v >= TRIGGER_SHARE_MIN.value && v <= TRIGGER_SHARE_MAX.value

/** A cut or raise size within [STEP_SIZE_MIN, STEP_SIZE_MAX]. The caller checks finiteness FIRST. */
export const stepSizeInRange = (v: number): boolean => v >= STEP_SIZE_MIN.value && v <= STEP_SIZE_MAX.value

/** A typed starting rate within (STARTING_RATE_ABOVE, STARTING_RATE_MAX]: above 0, at most 0.2. The caller checks
 *  finiteness FIRST. */
export const typedStartingRateInRange = (v: number): boolean => v > STARTING_RATE_ABOVE.value && v <= STARTING_RATE_MAX.value

/** A Floor and Ceiling lower share within [0, RULE_LOWER_SHARE_MAX]. The caller checks finiteness FIRST. */
export const lowerShareInRange = (v: number): boolean => v >= 0 && v <= RULE_LOWER_SHARE_MAX.value

/** A Floor and Ceiling upper share within [0, RULE_UPPER_SHARE_MAX]. The caller checks finiteness FIRST. */
export const upperShareInRange = (v: number): boolean => v >= 0 && v <= RULE_UPPER_SHARE_MAX.value
