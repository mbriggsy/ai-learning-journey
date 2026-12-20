/**
 * src/ui/screens/profile/drawers/workingCostFields.ts: the working-years drawer's pure half (RightCapital's Pre-retirement
 * Living Expenses card): the pay check's W and build 2's left-over answer, buffered like every Profile drawer.
 *
 * TWO BOXES, ONE STORED FIGURE (his sit-down's notes 19 and 20). The card asks what they spend now and their health premiums
 * in one unit, and stores the sum, with the premium beside it. The buffer holds both boxes AS TYPED, beside the answer they
 * make (`w`), since the money picture and the left-over question below read the buffered answer:
 *  - Untouched, `w` is the one the plan holds. An answer from before the premiums were asked apart opens with its whole
 *    figure in the first box and the second one blank, and a Save that changes nothing never asks for it.
 *  - Once a box or the unit changes, `w` is undefined until both are answered: a total without its premiums would read
 *    rosy in the picture, and "All of it" would store it.
 *  - A held yes or kept figure the spending has passed (`heldYesBelowQuote`) opens BLANK: one tap on the premium box must
 *    never land the year below what they plan to spend (ruling 34).
 *
 * SAVE IS THE W STEP'S CONTINUE: its gate (`working-cost-unanswered`: W absent or stale on the date route) is touched, so an
 * unanswered or stale W never saves silently, and the unit's own question is skipped only where the unit on screen is
 * answered (ruling 38; `TouchedAdjust`).
 */
import { copy } from '@ui/copy'
import { annualOf, shownIn } from '@intake/entryPeriod'
import { WORKING_COST_ANSWER_FIELD, WORKING_COST_FIELD, WORKING_COST_PERIOD_FIELD, showsAsZero, type FieldPath } from '@intake/sanity'
import {
  heldYesBelowQuote,
  isWorkingYearCostStale,
  twoPartWorkingYearCost,
  workingYearQuote,
  workingYearSpendingPart,
  writeKeptWorkingYearCost,
} from '@intake/workingYearQuote'
import type { SpendEntryPeriod } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { FieldErrors, TouchedAdjust } from './drawerSave'

export interface WorkingCostForm {
  readonly w: ScenarioDraft['workingYearCost']
  readonly leftOver: ScenarioDraft['workingYearLeftOver']
  /** The two boxes' digits, in `period`'s unit. */
  readonly spending: number | undefined
  readonly premiums: number | undefined
  readonly period: SpendEntryPeriod
}
/** `answer`: the gate's refusal, which the face puts at the box still to answer. */
export type WorkingCostField = 'answer' | 'spending' | 'premiums'
type Boxes = Pick<WorkingCostForm, 'spending' | 'premiums' | 'period'>

/** The boxes a held answer opens with, and their unit: the one it was typed in; a fresh yes's, the quote's own; a stale
 *  yes's, a year, the unit its note names it in. A blank card starts by the month. */
function boxesFrom(d: ScenarioDraft): Boxes {
  const w = d.workingYearCost
  if (w === undefined || heldYesBelowQuote(d)) return { spending: undefined, premiums: undefined, period: 'month' }
  const period = w.kind === 'entered' ? w.entryPeriod : isWorkingYearCostStale(d) ? 'year' : workingYearQuote(d).period
  return {
    spending: shownIn(workingYearSpendingPart(w), period),
    premiums: w.kind === 'entered' && w.premiumsReal !== undefined ? shownIn(w.premiumsReal, period) : undefined,
    period,
  }
}

export const workingCostFormFrom = (d: ScenarioDraft): WorkingCostForm => ({ w: d.workingYearCost, leftOver: d.workingYearLeftOver, ...boxesFrom(d) })

/** `d` with the form's W and left-over answer (an absent one stripped, never an undefined-valued key: DND 009). */
export function withWorkingCostForm(d: ScenarioDraft, form: Pick<WorkingCostForm, 'w' | 'leftOver'>): ScenarioDraft {
  if (d.workingYearCost === form.w && d.workingYearLeftOver === form.leftOver) return d
  const { workingYearCost: _w, workingYearLeftOver: _l, ...rest } = d
  return {
    ...rest,
    ...(form.w !== undefined ? { workingYearCost: form.w } : {}),
    ...(form.leftOver !== undefined ? { workingYearLeftOver: form.leftOver } : {}),
  }
}

/** The left-over question's write over the buffered draft, read back into the form. */
export const withLeftOverWrite = (d: ScenarioDraft, form: WorkingCostForm, write: (d: ScenarioDraft) => ScenarioDraft): WorkingCostForm => ({
  ...form,
  leftOver: write(withWorkingCostForm(d, form)).workingYearLeftOver,
})

/** A box or the unit changed. The unit keeps the digits in both boxes and changes what they mean, as a budget line's does.
 *  Boxes back to what the drawer opened with are the plan's own answer again: an old one is never asked for its premiums,
 *  and a stale one stays stale, since a unit tapped there and back answers nothing (Keep confirms it). */
export function withBoxes(d: ScenarioDraft, seed: WorkingCostForm, form: WorkingCostForm, change: Partial<Boxes>): WorkingCostForm {
  const next = { ...form, ...change }
  if (next.spending === form.spending && next.premiums === form.premiums && next.period === form.period) return form
  const { spending, premiums, period } = next
  if (spending === seed.spending && premiums === seed.premiums && period === seed.period) return { ...next, w: seed.w }
  if (spending !== undefined && !showsAsZero(spending) && premiums !== undefined) {
    return { ...next, w: twoPartWorkingYearCost(d, annualOf(spending, period), annualOf(premiums, period), period) }
  }
  return { ...next, w: undefined }
}

/** The stale note's Keep: the answer it names, as it stands, under today's state reading, and its boxes again. */
export const keptForm = (d: ScenarioDraft, form: WorkingCostForm, named: ScenarioDraft['workingYearCost']): WorkingCostForm => ({
  ...workingCostFormFrom(writeKeptWorkingYearCost(withWorkingCostForm(d, { w: named, leftOver: form.leftOver }))),
  leftOver: form.leftOver,
})

export function buildWorkingCost(
  d: ScenarioDraft,
  seed: WorkingCostForm,
  form: WorkingCostForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<WorkingCostField> } {
  // Changed and not finished: each box that still owes a figure says so. A card nobody touched is the gate's to refuse.
  if (form.w === undefined && (seed.w !== undefined || form.spending !== undefined || form.premiums !== undefined)) {
    return {
      ok: false,
      fields: {
        ...(form.spending === undefined
          ? { spending: copy.errWorkingCostSpendRequired }
          : showsAsZero(form.spending)
            ? { spending: copy.errWorkingCostZero }
            : {}),
        ...(form.premiums === undefined ? { premiums: copy.errWorkingCostPremiumsRequired } : {}),
      },
    }
  }
  if (form.w === seed.w && form.leftOver === seed.leftOver) return { ok: true, draft: d }
  return { ok: true, draft: withWorkingCostForm(d, form) }
}

export const ownWorkingCostField = (field: FieldPath): WorkingCostField | null =>
  field === WORKING_COST_ANSWER_FIELD ? 'answer' : field === WORKING_COST_FIELD ? 'spending' : null

/** The W step's touches (see the header): its gate, and the unit's question skipped only where the unit is answered. */
export const workingCostTouches =
  (periodAnswered: boolean): TouchedAdjust =>
  (touched) => {
    touched.add(WORKING_COST_ANSWER_FIELD)
    if (!periodAnswered) touched.delete(WORKING_COST_PERIOD_FIELD)
  }
