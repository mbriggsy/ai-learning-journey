/**
 * src/ui/spendingStyleName.ts: the one home of a spending style's name and of "does this hold a style" (gap 9's U9, R23).
 * A plan's style is `draft.spendingStyle?.style`; a what-if bundle's is its style lever's choice, else the plan's (its
 * copy inherits the plan's style until a lever changes it). Every page that names the rule, or asks whether the run it
 * draws holds one, reads it here, so the name and the test can never part between pages.
 */
import { copy } from './copy'
import type { ScenarioDraft } from '@store/memoryModel'
import type { SpendingStyleKind, WhatIfLeverV6 } from '@shared/model'

/** Each rule's name, the Living drawer's own choice words. */
const STYLE_NAME: Readonly<Record<SpendingStyleKind, string>> = {
  guardrails: copy.spendStyleGuardrails,
  'floor-and-ceiling': copy.spendStyleFloorCeiling,
}

/** A spending style's name ("Guardrails", "Floor and Ceiling"). */
export const styleName = (style: SpendingStyleKind): string => STYLE_NAME[style]

/** The style a plan holds, or undefined where it keeps pace with inflation. */
export const planStyleOf = (draft: Pick<ScenarioDraft, 'spendingStyle'>): SpendingStyleKind | undefined => draft.spendingStyle?.style

/** The name of the rule a plan holds, or null where it holds none. */
export function planRuleName(draft: Pick<ScenarioDraft, 'spendingStyle'>): string | null {
  const s = planStyleOf(draft)
  return s === undefined ? null : STYLE_NAME[s]
}

/** The style a bundle's copy holds: its style lever's choice, else the plan's (known before its run lands). */
export function styleOfBundle(bundle: readonly WhatIfLeverV6[], planStyle: SpendingStyleKind | undefined): SpendingStyleKind | undefined {
  const lever = bundle.find((l) => l.kind === 'spending-style')
  if (lever === undefined || lever.kind !== 'spending-style') return planStyle
  return lever.choice.kind === 'rule' ? lever.choice.rule.style : undefined
}

/** The name of the rule a bundle's copy holds, or null where it holds none. */
export function bundleRuleName(bundle: readonly WhatIfLeverV6[], planStyle: SpendingStyleKind | undefined): string | null {
  const s = styleOfBundle(bundle, planStyle)
  return s === undefined ? null : STYLE_NAME[s]
}
