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
 * ONE FIGURE OR LINE BY LINE (note 30), the retirement card's own choice. Line by line, the spending box gives way to a list
 * and a medical box, each line in its own unit, and the answer keeps the parts beside their sum. Both sides are held until
 * Save, so a switch and back loses nothing. The unit belongs to the boxes on screen: a tap changes what THEIR digits mean,
 * and the box on the other side keeps its money.
 *
 * HALF FILLED, IT SAVES (note 34), while the plan holds no finished answer: what is typed is kept apart
 * (`workingYearCostStarted`), `w` stays absent, so no answer runs, and the card names the boxes still owed. A wrong line or a
 * $0 is still refused, and over a finished answer so is a blank: a good answer is never swapped for a half.
 *
 * SAVE IS THE W STEP'S CONTINUE: its gate (`working-cost-unanswered`: W absent or stale on the date route) is touched, so an
 * unanswered or stale W never saves silently, and the unit's own question is skipped only where the unit on screen is
 * answered (ruling 38; `TouchedAdjust`).
 */
import { copy } from '@ui/copy'
import { validateBudgetItems } from '@budget/budgetModel'
import { plainLine, savedWorkingLine } from '@intake/copyLines'
import { annualOf, shownIn } from '@intake/entryPeriod'
import { WORKING_COST_ANSWER_FIELD, WORKING_COST_FIELD, WORKING_COST_PERIOD_FIELD, showsAsZero, type FieldPath } from '@intake/sanity'
import { pretaxOver } from '@shared/workingCostParts'
import {
  heldYesBelowQuote,
  isWorkingYearCostStale,
  itemizedWorkingYearCost,
  pretaxPart,
  twoPartWorkingYearCost,
  workingYearQuote,
  workingYearSpendingPart,
  writeKeptWorkingYearCost,
} from '@intake/workingYearQuote'
import { bufferMoved } from '@intake/unsavedBuffer'
import { startedByLine, startedWorkingCost } from '@intake/workingCostStarted'
import type { BudgetLineItem, SpendEntryPeriod, WorkingYearCostStartedV23 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { FieldErrors, TouchedAdjust } from './drawerSave'

export interface WorkingCostForm {
  readonly w: ScenarioDraft['workingYearCost']
  readonly leftOver: ScenarioDraft['workingYearLeftOver']
  readonly approach: WorkingCostApproach
  /** The boxes' digits, in `period`'s unit: one figure's spending, the lines' medical, and the premiums both share. */
  readonly spending: number | undefined
  readonly medical: number | undefined
  readonly premiums: number | undefined
  /** How much of the premiums comes out of each one's pay before tax, in the same unit; a blank is never owed. */
  readonly pretax: readonly [number | undefined, number | undefined]
  readonly period: SpendEntryPeriod
  /** The list as staged, each line in its own unit (`plainLine`: the kind and the years it carries are never saved). */
  readonly lines: readonly BudgetLineItem[]
}
export type WorkingCostApproach = 'one' | 'lines'
/** `answer`: the gate's refusal, which the face puts at the box still to answer. */
export type WorkingCostField = 'answer' | 'spending' | 'lines' | 'medical' | 'premiums' | 'pretax'
export type WorkingCostBoxes = Pick<WorkingCostForm, 'approach' | 'spending' | 'medical' | 'premiums' | 'pretax' | 'period' | 'lines'>

/** The saved parts as the boxes show them; a saved 0 is the other one's blank. */
const pretaxIn = (parts: readonly number[] | undefined, period: SpendEntryPeriod): WorkingCostForm['pretax'] => {
  const box = (i: number) => ((parts?.[i] ?? 0) > 0 ? shownIn(parts![i]!, period) : undefined)
  return [box(0), box(1)]
}

/** The boxes a held answer opens with, and their unit: the one it was typed in; a fresh yes's, the quote's own; a stale
 *  yes's, a year, the unit its note names it in. A blank card starts by the month. */
function boxesFrom(d: ScenarioDraft): WorkingCostBoxes {
  const w = d.workingYearCost
  const none = { approach: 'one', medical: undefined, lines: [], pretax: [undefined, undefined] } as const
  const half = startedWorkingCost(d)
  if (half !== undefined) {
    const shown = (v: number | undefined) => (v === undefined ? undefined : shownIn(v, half.entryPeriod))
    return {
      approach: startedByLine(half) ? 'lines' : 'one',
      spending: shown(half.spendingReal),
      medical: shown(half.medicalReal),
      premiums: shown(half.premiumsReal),
      pretax: pretaxIn(half.pretaxPremiumsByPerson, half.entryPeriod),
      period: half.entryPeriod,
      lines: (half.lines ?? []).map((l, i) => plainLine(l, `work-line-${i + 1}`)),
    }
  }
  if (w === undefined || heldYesBelowQuote(d)) return { ...none, spending: undefined, premiums: undefined, period: 'month' }
  const period = w.kind === 'entered' ? w.entryPeriod : isWorkingYearCostStale(d) ? 'year' : workingYearQuote(d).period
  const itemized = w.kind === 'entered' ? w.itemized : undefined
  return {
    ...none,
    // Beside a list, what one figure would hold: the lines and the medical costs together.
    spending: shownIn(workingYearSpendingPart(w), period),
    premiums: w.kind === 'entered' && w.premiumsReal !== undefined ? shownIn(w.premiumsReal, period) : undefined,
    pretax: w.kind === 'entered' ? pretaxIn(w.pretaxPremiumsByPerson, period) : none.pretax,
    period,
    ...(itemized !== undefined
      ? { approach: 'lines', medical: shownIn(itemized.medicalReal, period), lines: itemized.lines.map((l, i) => plainLine(l, `work-line-${i + 1}`)) }
      : {}),
  }
}

export const workingCostFormFrom = (d: ScenarioDraft): WorkingCostForm => ({ w: d.workingYearCost, leftOver: d.workingYearLeftOver, ...boxesFrom(d) })

/** `d` with the form's W and left-over answer (an absent one stripped, never an undefined-valued key: DND 009). THE one
 *  write that lands a finished answer in the store, so it drops a half beside it (note 34). */
export function withWorkingCostForm(d: ScenarioDraft, form: Pick<WorkingCostForm, 'w' | 'leftOver'>): ScenarioDraft {
  if (d.workingYearCost === form.w && d.workingYearLeftOver === form.leftOver) return d
  const { workingYearCost: _w, workingYearLeftOver: _l, workingYearCostStarted: half, ...rest } = d
  return {
    ...rest,
    ...(form.w !== undefined ? { workingYearCost: form.w } : half !== undefined ? { workingYearCostStarted: half } : {}),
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
export function withBoxes(d: ScenarioDraft, seed: WorkingCostForm, form: WorkingCostForm, change: Partial<WorkingCostBoxes>): WorkingCostForm {
  const moved = { ...form, ...change }
  if (!BOX_KEYS.some((k) => moved[k] !== form[k])) return form
  // The unit moved: the box that isn't on screen keeps its money, since nobody saw its digits change what they mean.
  const next: WorkingCostForm =
    moved.approach === 'one' ? { ...moved, medical: moneyIn(moved.medical, form.period, moved.period) } : { ...moved, spending: moneyIn(moved.spending, form.period, moved.period) }
  return { ...next, w: sameFace(next, seed) ? seed.w : answerFrom(d, next) }
}

const BOX_KEYS = ['approach', 'spending', 'medical', 'premiums', 'pretax', 'period', 'lines'] as const satisfies readonly (keyof WorkingCostBoxes)[]

/** The same money in the other unit's digits. */
const moneyIn = (v: number | undefined, from: SpendEntryPeriod, to: SpendEntryPeriod): number | undefined =>
  v === undefined || from === to ? v : shownIn(annualOf(v, from), to)

/** Whether the face on screen shows what the drawer opened with (the other side's boxes don't count). */
const sameFace = (form: WorkingCostForm, seed: WorkingCostForm): boolean =>
  form.approach === seed.approach &&
  form.premiums === seed.premiums &&
  form.pretax.every((x, i) => x === seed.pretax[i]) &&
  form.period === seed.period &&
  (form.approach === 'one' ? form.spending === seed.spending : form.medical === seed.medical && !bufferMoved(form.lines, seed.lines))

/** What the lines and the medical box come to, a year; undefined while a part is blank or a line is in error. */
export function listedSpending(form: Pick<WorkingCostForm, 'lines' | 'medical' | 'period'>): number | undefined {
  if (form.lines.length === 0 || form.medical === undefined || validateBudgetItems(form.lines).errors.length > 0) return undefined
  return form.lines.reduce((sum, l) => sum + l.annualAmountReal, 0) + annualOf(form.medical, form.period)
}

const pretaxYears = (form: WorkingCostForm) => form.pretax.map((x) => (x === undefined ? undefined : annualOf(x, form.period)))
const overPremiums = (form: WorkingCostForm): boolean => form.premiums !== undefined && pretaxOver(pretaxYears(form), annualOf(form.premiums, form.period))

/** A part of the premiums with the premiums themselves cleared: a half can't keep it, so a Save asks for them. */
const pretaxAlone = (form: WorkingCostForm): boolean => form.premiums === undefined && form.pretax.some((x) => (x ?? 0) > 0)

/** The parts typed wrong on the face on screen: a line in error, spending that shows as $0, or premiums taken before tax that
 *  the premiums don't hold. Never saved, half or whole. */
function wrongParts(form: WorkingCostForm): FieldErrors<WorkingCostField> {
  return { ...wrongSpending(form), ...(overPremiums(form) ? { pretax: copy.errWorkingCostPretaxOver } : {}), ...(pretaxAlone(form) ? { premiums: copy.errWorkingCostPremiumsRequired } : {}) }
}
function wrongSpending(form: WorkingCostForm): FieldErrors<WorkingCostField> {
  if (form.approach === 'one') return form.spending !== undefined && showsAsZero(form.spending) ? { spending: copy.errWorkingCostZero } : {}
  if (form.lines.length === 0) return {}
  if (validateBudgetItems(form.lines).errors.length > 0) return { lines: copy.errWorkingCostLine }
  const listed = listedSpending(form)
  return listed !== undefined && showsAsZero(listed) ? { lines: copy.errWorkingCostZero } : {}
}

/** The parts of the face on screen still blank, each in its own words. */
const blankParts = (form: WorkingCostForm): FieldErrors<WorkingCostField> => ({
  ...(form.approach === 'one'
    ? form.spending === undefined
      ? { spending: copy.errWorkingCostSpendRequired }
      : {}
    : { ...(form.lines.length === 0 ? { lines: copy.errWorkingCostNoLines } : {}), ...(form.medical === undefined ? { medical: copy.errOopBlank } : {}) }),
  ...(form.premiums === undefined ? { premiums: copy.errWorkingCostPremiumsRequired } : {}),
})

/** The answer the face on screen makes, or undefined until every part of it is in. */
function answerFrom(d: ScenarioDraft, form: WorkingCostForm): WorkingCostForm['w'] {
  const { premiums, period } = form
  // Over the premiums they are part of, there is no answer yet: a Save says so at the box.
  if (premiums === undefined || overPremiums(form)) return undefined
  const pretax = pretaxPart(pretaxYears(form))
  if (form.approach === 'lines') {
    const listed = listedSpending(form)
    if (listed === undefined || showsAsZero(listed)) return undefined
    return { ...itemizedWorkingYearCost(d, { lines: form.lines.map(savedWorkingLine), medicalReal: annualOf(form.medical!, period) }, annualOf(premiums, period), period), ...pretax }
  }
  const { spending } = form
  return spending !== undefined && !showsAsZero(spending) ? { ...twoPartWorkingYearCost(d, annualOf(spending, period), annualOf(premiums, period), period), ...pretax } : undefined
}

/** What the boxes on screen come to, for the total line. A part before tax that is over the premiums makes no answer, but it
 *  never changes the sum it is inside, so the line still says it. */
export const shownWorkingCost = (d: ScenarioDraft, form: WorkingCostForm): WorkingCostForm['w'] =>
  form.w ?? (overPremiums(form) ? answerFrom(d, { ...form, pretax: [undefined, undefined] }) : undefined)

/** The stale note's Keep: the answer it names, as it stands, under today's state reading, and its boxes again. A list
 *  staged beside a kept figure stays staged. */
export function keptForm(d: ScenarioDraft, form: WorkingCostForm, named: ScenarioDraft['workingYearCost']): WorkingCostForm {
  const kept = workingCostFormFrom(writeKeptWorkingYearCost(withWorkingCostForm(d, { w: named, leftOver: form.leftOver })))
  return {
    ...kept,
    ...(kept.approach === 'one' ? { lines: form.lines, medical: moneyIn(form.medical, form.period, kept.period) } : {}),
    leftOver: form.leftOver,
  }
}

/** What the face on screen holds so far, or undefined with nothing typed. The other face's boxes are never saved. */
function startedFrom(form: WorkingCostForm): WorkingYearCostStartedV23 | undefined {
  const year = (v: number | undefined) => (v === undefined ? undefined : annualOf(v, form.period))
  const [spendingReal, medicalReal, premiumsReal] = form.approach === 'one' ? [year(form.spending), undefined, year(form.premiums)] : [undefined, year(form.medical), year(form.premiums)]
  const lines = form.approach === 'lines' && form.lines.length > 0 ? form.lines.map(savedWorkingLine) : undefined
  if (spendingReal === undefined && medicalReal === undefined && premiumsReal === undefined && lines === undefined) return undefined
  return {
    entryPeriod: form.period,
    ...(spendingReal !== undefined ? { spendingReal } : {}),
    ...(lines !== undefined ? { lines } : {}),
    ...(medicalReal !== undefined ? { medicalReal } : {}),
    ...(premiumsReal !== undefined ? { premiumsReal, ...pretaxPart(pretaxYears(form)) } : {}),
  }
}

/** Whether a Save here keeps a half, or clears the one it opened with: neither is an answer, so the card's own gate, which
 *  asks for one, has nothing to refuse. */
export const savesHalf = (seed: WorkingCostForm, form: WorkingCostForm): boolean =>
  form.w === undefined && seed.w === undefined && (startedFrom(form) !== undefined || startedFrom(seed) !== undefined)

export function buildWorkingCost(
  d: ScenarioDraft,
  seed: WorkingCostForm,
  form: WorkingCostForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<WorkingCostField> } {
  // Not finished. A card nobody touched is the gate's to refuse.
  if (form.w === undefined && (seed.w !== undefined || savesHalf(seed, form) || form.approach === 'lines')) {
    const wrong = wrongParts(form)
    // Over a finished answer each box still owed says so too: a good answer is never swapped for a half.
    if (seed.w !== undefined) return { ok: false, fields: { ...blankParts(form), ...wrong } }
    if (Object.keys(wrong).length > 0) return { ok: false, fields: wrong }
    // Only the face on screen is kept, so a blank one never takes the place of what the other side holds (the review of note 34).
    if (form.approach === 'one' && form.spending === undefined && (form.lines.length > 0 || form.medical !== undefined)) {
      return { ok: false, fields: { spending: copy.errWorkingCostBlankOverLines } }
    }
    if (form.approach === 'lines' && form.lines.length === 0 && form.spending !== undefined) return { ok: false, fields: { lines: copy.errWorkingCostNoLines } }
    if (savesHalf(seed, form)) {
      // Boxes as they opened: the half stays as it is, never worked out again from a month's share of it.
      if (sameFace(form, seed)) return { ok: true, draft: withWorkingCostForm(d, form) }
      const half = startedFrom(form)
      const { workingYearCostStarted: _was, ...rest } = withWorkingCostForm(d, form)
      return { ok: true, draft: half === undefined ? rest : { ...rest, workingYearCostStarted: half } }
    }
    return { ok: false, fields: blankParts(form) }
  }
  if (form.w === seed.w && form.leftOver === seed.leftOver) return { ok: true, draft: d }
  return { ok: true, draft: withWorkingCostForm(d, form) }
}

export const ownWorkingCostField = (field: FieldPath): WorkingCostField | null =>
  field === WORKING_COST_ANSWER_FIELD ? 'answer' : field === WORKING_COST_FIELD ? 'spending' : null

/** The W step's touches (see the header): its gate, except over a card saved half filled (`savesHalf`), and the unit's
 *  question skipped only where the unit is answered. */
export const workingCostTouches =
  (periodAnswered: boolean, half = false): TouchedAdjust =>
  (touched) => {
    if (half) touched.delete(WORKING_COST_ANSWER_FIELD)
    else touched.add(WORKING_COST_ANSWER_FIELD)
    if (!periodAnswered) touched.delete(WORKING_COST_PERIOD_FIELD)
  }
