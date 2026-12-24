/**
 * The saved-recommendation record card's copy (`savedRecordCardView` takes its strings as a parameter: its own header
 * says why), assembled ONCE from the swept catalog and read by every card that shows the record: the answer page's
 * strategy slot (`Result.tsx`) and Snapshot's Recommendations card (Act 6 · RC3). Moved out of `Result.tsx` so the two
 * can never word one record differently.
 *
 * The cause map is typed `Record<SavedRecommendationSupersededCause, string>`, EXHAUSTIVE: the day the store adds
 * another supersession cause THIS literal fails to compile (TS2741) instead of a card silently missing a clause.
 */
import { isDateRoute } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from './copy'
import type { SavedRecordCopy } from './recommendationSaveView'
import { planRuleName } from './spendingStyleName'

const SAVED_RECORD_COPY: SavedRecordCopy = {
  heading: copy.recommendRecordHeading,
  stillHolds: copy.recommendRecordHolds,
  causes: {
    'goal-changed': copy.recommendRecordSupersededGoal,
    'inputs-changed': copy.recommendRecordSupersededInputs,
    'inputs-unavailable': copy.recommendRecordSupersededUnavailable,
    'solver-changed': copy.recommendRecordSupersededSolver,
    'rules-changed': copy.recommendRecordSupersededRules,
    'fund-figures-changed': copy.recommendRecordSupersededFundFigures,
    'inputs-unknown': copy.recommendRecordSupersededUnknown,
  },
  savedIn: slots.recommendRecordSavedIn,
  reopenLabel: copy.recommendRecordReopenCta,
  reopenCostLine: copy.recommendRecordReopenCost,
}

const SAVED_RECORD_COPY_WORKING: SavedRecordCopy = {
  ...SAVED_RECORD_COPY,
  causes: {
    ...SAVED_RECORD_COPY.causes,
    'inputs-changed': copy.recommendRecordSupersededInputsWorking,
    'inputs-unknown': copy.recommendRecordSupersededUnknownWorking,
  },
}

/** The card's words for this plan: with someone still working, the year work stops can move with no number changed. */
export const savedRecordCopyFor = (draft: ScenarioDraft): SavedRecordCopy => (isDateRoute(draft) ? SAVED_RECORD_COPY_WORKING : SAVED_RECORD_COPY)

/** The record's ranking leaves the plan's spending rule out (KTD10: the solver ranks on `planAsEntered`, which strips
 *  `spendingRule`), and its tick checks the entered numbers alone, so on a plan that holds a style the card says it
 *  (U10's second read, D-W4 fork (a); one line at his window, measured on `recbudgetguardrails`). */
export function rankedLine(draft: Pick<ScenarioDraft, 'spendingStyle'>): { readonly ranked?: string } {
  const rule = planRuleName(draft)
  return rule === null ? {} : { ranked: slots.savedRecordRankedAsEntered(rule) }
}
