/*
 * src/intake/benefitCut.ts: a Social Security cut in the plan itself (`CurrentScenario.socialSecurityCutPct`, schema
 * version 31). Pure. One percent for both people, every year from the plan's first, a benefit already being paid included.
 *
 * WHY ONE FIGURE IS ENOUGH: `pia`, the benefit at full retirement age, is the only entered input to a benefit, and the
 * engine works out the own, spousal and survivor benefits from it (the trace is in `stress.ts`' header). One scale on both
 * people keeps the higher earner the higher earner. What Social Security holds back because of pay is set by the pay, so
 * it does NOT scale: a working year with an early claim falls by a bigger share, and the later credit for it is bigger.
 *
 * ENTERED OR COUNTED: Profile, the drawer, the re-entry gate and the entry checks show what the household entered
 * (`person.pia`). A run, and every page that speaks of what the plan pays, reads {@link countedPia}. B9 never cuts on its
 * own and names no size: absent means the entered figure itself, never rounded, so a blank box is byte for byte no box.
 */
import type { ScenarioDraft } from '@store/memoryModel'

/** A figure with Social Security paying `size`% less, to the cent (the grain the engine reads a benefit at). */
export const cutBenefit = (pia: number, size: number): number => Math.round(pia * ((100 - size) / 100) * 100) / 100

type CutDraft = Pick<ScenarioDraft, 'socialSecurityCutPct'>

/** One person's figure as the plan counts it: `pia` itself with no cut, else cut. */
export const countedPia = (d: CutDraft, pia: number): number => (d.socialSecurityCutPct === undefined ? pia : cutBenefit(pia, d.socialSecurityCutPct))

/** Does person `i` have a Social Security benefit to start: their own as the plan counts it, or, in a couple, a spouse's
 *  through the other person's? The one test of the Social Security page and the Action items tray. */
export function hasBenefitToStart(d: Pick<ScenarioDraft, 'socialSecurityCutPct' | 'people'>, i: number): boolean {
  const counted = (k: number): number => countedPia(d, d.people[k]?.pia ?? 0)
  return counted(i) > 0 || (d.people.length === 2 && counted(1 - i) > 0)
}
