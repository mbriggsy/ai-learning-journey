/**
 * The spending styles' cited defaults (map gap 9, the reacting-spending plan's KTD12, R1, R2, R4): what each setting of
 * Guardrails and of Floor and Ceiling starts at when the household first picks that style. Read by the Living drawer,
 * the Action Items tray and the dev seeds (U5 step 5, U6), NEVER by the engine: the params carry every setting the plan
 * saved (KTD1), so a default that later moves can never move a saved plan. `STRESS_RANGES` (`src/intake/stress.ts`) is
 * the pattern; the ranges each setting may take live once in `src/shared/spendingBounds.ts`.
 *
 * Every share and size is a FRACTION (0.2 is 20%; insight 188), each WRITTEN AS THE LITERAL `parsePercent` makes from
 * the typed whole percent (`parsePercent('20') === 0.2`), so a default shown in the drawer and typed back saves the
 * same bits. Every value is RightCapital's own default, as `docs/research/rightcapital-spending-strategies.md` restates
 * it; the plan names no default of its own for any setting.
 */
import type { FloorCeilingStyleV15, GuardrailsStyleV15 } from '@shared/model'

/** One cited default: its value and where it comes from. */
export interface CitedDefault<T> {
  readonly value: T
  readonly citation: string
}

const RESEARCH = '`docs/research/rightcapital-spending-strategies.md`'

/** Guardrails' settings, each with its default (R1: "Defaults are RightCapital's"). Keyed by the saved style's own
 *  keys, so a setting the style gains fails the compile here until its default is cited. */
export const GUARDRAILS_DEFAULTS: { readonly [K in Exclude<keyof GuardrailsStyleV15, 'style'>]: CitedDefault<GuardrailsStyleV15[K]> } = {
  cutBeforeAge: {
    value: 80,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the cut: "Before a set age (default 80)"; its settings form: "Before age [80]"); the plan's R1.`,
  },
  raiseBeforeAge: {
    value: 80,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the raise: "Before the same kind of set age (default 80)"); the plan's R1.`,
  },
  cutTriggerShare: {
    value: 0.2,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the cut: "a set share above the starting rate (default 20%)"); the plan's R1, read on the rule's test figure since the fourth rails' council (R5p, KTD4).`,
  },
  raiseTriggerShare: {
    value: 0.2,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the raise: "a set share below the starting rate (default 20%)"); the plan's R1, read on the rule's test figure since the fourth rails' council (R5p, KTD4).`,
  },
  cutSize: {
    value: 0.1,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the cut: "spending is cut by a set share (default 10%)"); the plan's R1.`,
  },
  raiseSize: {
    value: 0.1,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the raise: "spending is raised by a set share (default 10%)"); the plan's R1.`,
  },
  skipInflationAfterLoss: {
    value: true,
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the skipped raise: "A checkbox, on by default"); the plan's R1 ("the skip on").`,
  },
  startingRate: {
    value: 'calculated',
    citation: `RightCapital's default (${RESEARCH}, Guardrails, the starting rate: RightCapital "works out an initial withdrawal rate", and "The advisor may type a rate to use in its place"); the plan's R1 ("the starting rate calculated") and R5r.`,
  },
}

/** Floor and Ceiling's settings, each with its default (R2: "Defaults are RightCapital's: 15% below, 20% above"). */
export const FLOOR_CEILING_DEFAULTS: { readonly [K in Exclude<keyof FloorCeilingStyleV15, 'style'>]: CitedDefault<FloorCeilingStyleV15[K]> } = {
  lowerShare: {
    value: 0.15,
    citation: `RightCapital's default (${RESEARCH}, Floor and Ceiling, the bounds: "the floor a set share below it (default 15%)"); the plan's R2. Read on each year's own planned living spending, so 85% of that year's plan (R5e, confirmed by the council of 2026-12-12, \`docs/decisions/spending-rule-council-r5e-bounds.md\`).`,
  },
  upperShare: {
    value: 0.2,
    citation: `RightCapital's default (${RESEARCH}, Floor and Ceiling, the bounds: "the ceiling a set share above it (default 20%)"); the plan's R2. Read on each year's own planned living spending, so 120% of that year's plan (R5e, confirmed by the council of 2026-12-12).`,
  },
}

/** Guardrails at its defaults, every setting present (the saved style takes every setting; the codec fills none in). */
export function guardrailsAtDefaults(): GuardrailsStyleV15 {
  const d = GUARDRAILS_DEFAULTS
  return {
    style: 'guardrails',
    cutBeforeAge: d.cutBeforeAge.value,
    raiseBeforeAge: d.raiseBeforeAge.value,
    cutTriggerShare: d.cutTriggerShare.value,
    raiseTriggerShare: d.raiseTriggerShare.value,
    cutSize: d.cutSize.value,
    raiseSize: d.raiseSize.value,
    skipInflationAfterLoss: d.skipInflationAfterLoss.value,
    startingRate: d.startingRate.value,
  }
}

/** Floor and Ceiling at its defaults, both settings present. */
export function floorCeilingAtDefaults(): FloorCeilingStyleV15 {
  return { style: 'floor-and-ceiling', lowerShare: FLOOR_CEILING_DEFAULTS.lowerShare.value, upperShare: FLOOR_CEILING_DEFAULTS.upperShare.value }
}
