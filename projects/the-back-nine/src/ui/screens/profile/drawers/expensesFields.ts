/**
 * src/ui/screens/profile/drawers/expensesFields.ts: Expenses' Retirement expenses and Out-of-pocket medical drawers, their
 * pure half (Act 6 · RC13b). Each is a form seeded from the draft at open, a builder that writes the draft the way the
 * walk writes it (the spend step's two faces and its budget builder, `steps.ts`' writers and `budgetForm.ts`'s Apply; the
 * out-of-pocket step's re-reconciling write), and the map from a sanity rule's field to the drawer's own field. A builder
 * writes only what the form changed from its seed (`familyFields.ts`'s header), so a Save with nothing changed moves
 * nothing. The W drawer's half is `workingCostFields.ts`.
 *
 * The Living drawer's spending style (the reacting-spending plan's U6): the style, each rule's staged settings and the
 * hold figure ride the same form. Their refusals are this drawer's own (`styleRecordFrom`, `withStyle`), never a
 * `validateDraft` rule (KTD13, insight 203), and they ride WITH the built draft so the walk's checks still run on the
 * rest of the edit (`saveEdit`).
 */
import type { FieldPath } from '@intake/sanity'
import { stillForTwo } from '@intake/applyForOne'
import { budgetApplyFor } from '@intake/budgetForm'
import { annualOf, shownIn } from '@intake/entryPeriod'
import { isDateRoute } from '@intake/intakeMap'
import { isWorkingYearCostStale, roundCents, workingYearSpendingPart } from '@intake/workingYearQuote'
import { formatMoney, formatPercent, snapPercentToShown } from '@intake/moneyFormat'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { holdFigureAnswered, holdFigureNotes } from '@intake/spendingStyle'
import { writeOopMedical, writeSpendEntered, writeSpendPeriod } from '@intake/steps'
import { bufferMoved } from '@intake/unsavedBuffer'
import { withBudgetItems, withoutBudget } from '@intake/whatIf'
import { budgetGoverns, validateBudgetItems } from '@budget/budgetModel'
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import type { BudgetLineItem, FloorCeilingStyleV15, GuardrailsStyleV15, SpendEntryPeriod, SpendingStyleKind, SpendingStyleV15 } from '@shared/model'
import {
  lowerShareInRange,
  RULE_AGE_MAX,
  RULE_AGE_MIN,
  RULE_LOWER_SHARE_MAX,
  RULE_UPPER_SHARE_MAX,
  ruleAgeInRange,
  STARTING_RATE_ABOVE,
  STARTING_RATE_MAX,
  STEP_SIZE_MAX,
  STEP_SIZE_MIN,
  stepSizeInRange,
  TRIGGER_SHARE_MAX,
  TRIGGER_SHARE_MIN,
  triggerShareInRange,
  typedStartingRateInRange,
  upperShareInRange,
} from '@shared/spendingBounds'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { styleName } from '../../../spendingStyleName'
import type { FieldErrors } from './drawerSave'

/** A builder's outcome: the edited draft (with refusals of its own beside it where some field refused but the walk's
 *  checks should still read the rest, `saveEdit`), or refusals alone. */
type Built<K extends string> =
  | { readonly ok: true; readonly draft: ScenarioDraft; readonly fields?: FieldErrors<K> }
  | { readonly ok: false; readonly fields: FieldErrors<K> }

// ── Retirement expenses: one figure (the spend step's raw face) or a budget line by line (its builder), and the survivor's
//    share (the panel's survivor row; the plan puts it with the spending, RC13) ───────────────────────────────────────

export type LivingApproach = 'one' | 'budget'

export interface LivingForm {
  readonly approach: LivingApproach
  /** The figure in the unit on screen (the stored yearly figure ÷ 12 by the month). */
  readonly entered: number | undefined
  /** The unit on screen; absent where the plan never stored one. */
  readonly period: SpendEntryPeriod | undefined
  /** The worksheet's lines, staged (each carries its stable id). */
  readonly lines: readonly BudgetLineItem[]
  /** The survivor's share, a fraction (0.75 is 75%). */
  readonly survivor: number | undefined
  /** The spending style on screen (the reacting-spending plan's U6, R17): `none` is "keeps pace with inflation", the
   *  plan with no `spendingStyle` key (R3). */
  readonly style: StyleChoice
  /** Guardrails' settings as staged. Kept while another style is on screen, so switching styles in an open drawer
   *  keeps these edits until the drawer closes (the plan's U6). */
  readonly guardrails: GuardrailsEdit
  /** Floor and Ceiling's settings as staged, kept the same way. */
  readonly floorCeiling: FloorCeilingEdit
  /** The hold figure IN THE UNIT ON SCREEN, the spending figure's own (KTD13: the stored yearly figure ÷ 12 by the
   *  month); `undefined` is blank, which is NOT ANSWERED, never $0 (KTD14). */
  readonly hold: number | undefined
  /** Medical costs they pay themselves, in the spending figure's unit as the hold figure is; `undefined` is not answered. */
  readonly oop: number | undefined
}

/** The style choice on screen: none (keeps pace with inflation) or one of the two rules. */
export type StyleChoice = 'none' | SpendingStyleKind

/** Guardrails as the drawer stages it: every share and size a FRACTION, the unit the kit's percent box commits (a typed
 *  20 is 0.2; insight 188), NaN for a box left blank (refused by its own field, never a silent default). The starting
 *  rate is a choice of two, and the typed rate is kept apart from it so a press on "worked out" and back keeps it. */
export interface GuardrailsEdit {
  readonly cutBeforeAge: number
  readonly raiseBeforeAge: number
  readonly cutTriggerShare: number
  readonly raiseTriggerShare: number
  readonly cutSize: number
  readonly raiseSize: number
  readonly skipInflationAfterLoss: boolean
  readonly start: 'calculated' | 'typed'
  /** The household's own starting rate, a fraction; NaN while blank (blank until chosen, the plan's U6). */
  readonly typedRate: number
}

/** Floor and Ceiling as the drawer stages it: fractions, NaN for a blank box. */
export interface FloorCeilingEdit {
  readonly lowerShare: number
  readonly upperShare: number
}

/** Guardrails' settings fields, each its own refusal slot. */
export type GuardrailsField = 'cutBeforeAge' | 'raiseBeforeAge' | 'cutTriggerShare' | 'raiseTriggerShare' | 'cutSize' | 'raiseSize' | 'typedRate'
export type FloorCeilingField = 'lowerShare' | 'upperShare'

export type LivingField = 'amount' | 'oop' | 'lines' | 'survivor' | 'style' | GuardrailsField | FloorCeilingField | 'hold'

function guardrailsEditFrom(saved: GuardrailsStyleV15): GuardrailsEdit {
  return {
    cutBeforeAge: saved.cutBeforeAge,
    raiseBeforeAge: saved.raiseBeforeAge,
    cutTriggerShare: saved.cutTriggerShare,
    raiseTriggerShare: saved.raiseTriggerShare,
    cutSize: saved.cutSize,
    raiseSize: saved.raiseSize,
    skipInflationAfterLoss: saved.skipInflationAfterLoss,
    start: saved.startingRate === 'calculated' ? 'calculated' : 'typed',
    typedRate: saved.startingRate === 'calculated' ? Number.NaN : saved.startingRate,
  }
}

const floorCeilingEditFrom = (saved: FloorCeilingStyleV15): FloorCeilingEdit => ({ lowerShare: saved.lowerShare, upperShare: saved.upperShare })

/** The unit the spending figure is typed in, which the hold figure is typed in too (KTD13). A plan that never stored one
 *  shows its figure as yearly (`livingFormFrom`'s `entered`), so the hold figure reads the same way. */
export const shownPeriod = (period: SpendEntryPeriod | undefined): SpendEntryPeriod => (period === 'month' ? 'month' : 'year')

/** The medical figure on screen as the yearly dollars the plan stores. */
export const stagedMedical = (form: Pick<LivingForm, 'oop' | 'period'>): number | undefined =>
  form.oop === undefined ? undefined : shownPeriod(form.period) === 'month' ? form.oop * 12 : form.oop

/** The medical figure on screen as the plan's own, to the cent. */
const medicalCents = (form: Pick<LivingForm, 'oop' | 'period'>): number | undefined => {
  const yearly = stagedMedical(form)
  return yearly === undefined ? undefined : roundCents(yearly)
}

/** Whether the medical figure was edited: what it comes to a year. */
const medicalMoved = (seed: LivingForm, form: LivingForm): boolean => medicalCents(form) !== medicalCents(seed)

/** The spending's unit changed. Its own digits stay and what they mean moves. The medical and the hold figure are typed in
 *  the same unit, but further down the drawer: digits typed here move with it, while a figure still worth what the plan
 *  holds keeps its money, so a saved $500 a month is never turned into $500 a year by a tap on another box. */
export function withLivingPeriod(seed: LivingForm, form: LivingForm, period: SpendEntryPeriod): Partial<LivingForm> {
  const from = shownPeriod(form.period)
  const carry = (now: number | undefined, held: number | undefined): number | undefined =>
    now !== undefined && held !== undefined && roundCents(annualOf(now, from)) === roundCents(annualOf(held, shownPeriod(seed.period)))
      ? shownIn(annualOf(now, from), period)
      : now
  return { period, oop: carry(form.oop, seed.oop), hold: carry(form.hold, seed.hold) }
}

export function livingFormFrom(d: ScenarioDraft): LivingForm {
  const annual = d.annualSpendingReal
  const saved = d.spendingStyle
  const hold = d.holdFigureReal
  const oop = d.health.oopMedicalAnnual
  return {
    approach: budgetGoverns(d.budget) ? 'budget' : 'one',
    entered: annual === undefined ? undefined : d.spendEntryPeriod === 'month' ? annual / 12 : annual,
    period: d.spendEntryPeriod,
    lines: d.budget ?? [],
    survivor: d.survivorSpendingRatio,
    style: saved?.style ?? 'none',
    // Each style starts at the plan's own settings where the plan holds it, else at RightCapital's defaults (KTD12: the
    // one cited record, never a literal here).
    guardrails: guardrailsEditFrom(saved?.style === 'guardrails' ? saved : guardrailsAtDefaults()),
    floorCeiling: floorCeilingEditFrom(saved?.style === 'floor-and-ceiling' ? saved : floorCeilingAtDefaults()),
    hold: holdFigureAnswered(hold) ? (shownPeriod(d.spendEntryPeriod) === 'month' ? hold / 12 : hold) : undefined,
    oop: oop === undefined ? undefined : shownPeriod(d.spendEntryPeriod) === 'month' ? oop / 12 : oop,
  }
}

/** What the working-years card says they spend now, for this drawer's "Use the same amount" (his sit-down's note 20), or
 *  null where nothing can be offered: only an answer in two parts says it apart from the premiums, and only while it still
 *  stands. In the unit it was typed in, or this drawer's own once the medical or the hold figure is typed here: those share
 *  the unit, so the offer must never change what their digits mean. Nothing while that card still holds what two people
 *  spent and one of them has passed. */
export function spendingNowFor(d: ScenarioDraft, form: Pick<LivingForm, 'oop' | 'hold' | 'period'>): { readonly entered: number; readonly period: SpendEntryPeriod } | null {
  const w = d.workingYearCost
  if (!isDateRoute(d) || w?.kind !== 'entered' || w.premiumsReal === undefined || isWorkingYearCostStale(d) || stillForTwo(d, 'working')) return null
  const period = form.oop === undefined && form.hold === undefined ? w.entryPeriod : shownPeriod(form.period)
  return { entered: shownIn(workingYearSpendingPart(w), period), period }
}

/** The one figure the lines on screen become, in the unit on screen: what they and the medical costs come to in the first
 *  year, never what they came to when they were saved (the working card's `listedSpending`, note 30's twin). `undefined`
 *  while a line is unfinished or the medical is blank. Where nothing moved it is the saved figure's own digits. */
export function oneFigureFromLines(seed: LivingForm, form: LivingForm): number | undefined {
  const medical = stagedMedical(form)
  // With every line deleted, the saved ones: what a Save on the list keeps too (`buildLiving`'s escape).
  const lines = form.lines.length > 0 ? form.lines : seed.lines
  if (lines.length === 0 || medical === undefined || validateBudgetItems(lines).errors.length > 0) return undefined
  const listed = budgetYearZeroFullTotal(lines, medical)
  const period = shownPeriod(form.period)
  const asSaved = seed.entered !== undefined && shownPeriod(seed.period) === period && roundCents(annualOf(seed.entered, period)) === roundCents(listed)
  return asSaved ? seed.entered : shownIn(listed, period)
}

/** A percent box's commit, staged at the grain the box shows (gap 4's leftover (e)): a figure the box can show saves as
 *  shown, and a positive figure under the grain is NaN, never 0. A 0 here is a choice of its own (a step size of 0 turns
 *  that half of the rule off; a lower or upper share of 0 pins the limit to the plan), so a typed 0.001% must never land
 *  on it unseen (insight 188's extension). A blank box is NaN too: its field's own words refuse it. */
export function stagedShare(fraction: number | undefined): number {
  if (fraction === undefined) return Number.NaN
  const shown = snapPercentToShown(fraction)
  return shown === 0 && fraction > 0 ? Number.NaN : shown
}

/** An age box's commit: the whole number typed, NaN while blank. */
export const stagedAge = (age: number | undefined): number => age ?? Number.NaN

const pct = (fraction: number): string => formatPercent(fraction)
const shareWords = (min: number, max: number): string => slots.errSpendStyleShare(pct(min), pct(max))

/**
 * THE STYLE'S RECORD, OR ITS REFUSALS BY FIELD (R4, KTD12). Every range is the one in `src/shared/spendingBounds.ts`; a
 * blank box (NaN) fails the finiteness check first and is refused by the same words. Only the chosen style's fields are
 * read: the other style's staged edits are kept for a switch back and never refuse a Save. These refusals live here, at
 * the drawer, and never in `validateDraft` (insight 203, KTD13: a rule there would refuse every drawer's Save).
 */
export function styleRecordFrom(form: Pick<LivingForm, 'style' | 'guardrails' | 'floorCeiling'>):
  | { readonly ok: true; readonly style: SpendingStyleV15 | undefined }
  | { readonly ok: false; readonly fields: FieldErrors<GuardrailsField | FloorCeilingField> } {
  if (form.style === 'none') return { ok: true, style: undefined }
  const fields: Partial<Record<GuardrailsField | FloorCeilingField, string>> = {}
  const within = (v: number, inRange: (x: number) => boolean) => Number.isFinite(v) && inRange(v)
  if (form.style === 'floor-and-ceiling') {
    const f = form.floorCeiling
    if (!within(f.lowerShare, lowerShareInRange)) fields.lowerShare = shareWords(0, RULE_LOWER_SHARE_MAX.value)
    if (!within(f.upperShare, upperShareInRange)) fields.upperShare = shareWords(0, RULE_UPPER_SHARE_MAX.value)
    if (Object.keys(fields).length > 0) return { ok: false, fields }
    return { ok: true, style: { style: 'floor-and-ceiling', lowerShare: f.lowerShare, upperShare: f.upperShare } }
  }
  const g = form.guardrails
  const ageWords = slots.errSpendStyleAge(RULE_AGE_MIN.value, RULE_AGE_MAX.value)
  if (!within(g.cutBeforeAge, ruleAgeInRange)) fields.cutBeforeAge = ageWords
  if (!within(g.raiseBeforeAge, ruleAgeInRange)) fields.raiseBeforeAge = ageWords
  const triggerWords = shareWords(TRIGGER_SHARE_MIN.value, TRIGGER_SHARE_MAX.value)
  if (!within(g.cutTriggerShare, triggerShareInRange)) fields.cutTriggerShare = triggerWords
  if (!within(g.raiseTriggerShare, triggerShareInRange)) fields.raiseTriggerShare = triggerWords
  const sizeWords = shareWords(STEP_SIZE_MIN.value, STEP_SIZE_MAX.value)
  if (!within(g.cutSize, stepSizeInRange)) fields.cutSize = sizeWords
  if (!within(g.raiseSize, stepSizeInRange)) fields.raiseSize = sizeWords
  // A typed rate of 0 means no rails (R5n), so it is refused here, where the household chooses (R28, insight 203).
  if (g.start === 'typed' && !within(g.typedRate, typedStartingRateInRange)) {
    fields.typedRate = slots.errSpendStyleStartRate(pct(STARTING_RATE_ABOVE.value), pct(STARTING_RATE_MAX.value))
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  return {
    ok: true,
    style: {
      style: 'guardrails',
      cutBeforeAge: g.cutBeforeAge,
      raiseBeforeAge: g.raiseBeforeAge,
      cutTriggerShare: g.cutTriggerShare,
      raiseTriggerShare: g.raiseTriggerShare,
      cutSize: g.cutSize,
      raiseSize: g.raiseSize,
      skipInflationAfterLoss: g.skipInflationAfterLoss,
      startingRate: g.start === 'calculated' ? 'calculated' : g.typedRate,
    },
  }
}

/** Whether the hold question shows (R8): only on a plan with no budget (the face on screen), and only once a style is
 *  picked. With a budget the essential lines are the figure, so the question never appears. */
export const holdAsked = (form: Pick<LivingForm, 'approach' | 'style'>): boolean => form.approach === 'one' && form.style !== 'none'

/**
 * The words for a hold figure that sits above the spending or below the entered out-of-pocket medical on `d`, in the
 * period the spending is typed in, or undefined where it crosses neither line. The lines are `holdFigureNotes`' (KTD13).
 * Two callers, one set of words: the drawer's Save, on the plan as the edit would leave it, and the drawer at open, on
 * the plan as saved, where a later edit elsewhere (the Medical drawer, a tray lever) crossed a line this drawer would
 * have refused. That edit was never refused (KTD13), so this is where the household first sees it, by the field.
 */
export function holdCrossingWords(d: ScenarioDraft): string | undefined {
  const [note] = holdFigureNotes(d)
  if (note === undefined) return undefined
  const period = shownPeriod(d.spendEntryPeriod)
  return note.kind === 'above-spending'
    ? slots.errSpendStyleHoldAbove(formatMoney(period === 'month' ? note.spendingReal / 12 : note.spendingReal), period)
    : slots.errSpendStyleHoldBelow(formatMoney(note.medicalReal), period === 'month' ? formatMoney(note.medicalReal / 12) : null)
}

/**
 * The style's and the hold figure's writes, after the spending figure's (`next` already carries the spending as it will
 * be saved, so both hold refusals compare against the figure on screen, in yearly dollars, the one unit: insight 188).
 *  - A plan that TAKES a budget in this drawer keeps its style and loses its hold figure (KTD11: under a budget the
 *    essential lines are the figure).
 *  - Keeps pace with inflation removes the style and KEEPS the hold figure (a fact of the plan, KTD11).
 *  - A style on a plan with no budget needs its hold figure answered, no higher than the spending and no lower than the
 *    entered out-of-pocket medical, each refused by the field (KTD13, KTD14), strictly, as `holdFigureNotes` reads.
 */
function withStyle(next: ScenarioDraft, seed: LivingForm, form: LivingForm): { readonly draft: ScenarioDraft; readonly fields: FieldErrors<LivingField> } {
  let d = next
  if (form.approach === 'budget' && seed.approach === 'one' && d.holdFigureReal !== undefined) {
    const { holdFigureReal: _dropped, ...rest } = d
    d = rest
  }
  const record = styleRecordFrom(form)
  const fields: Partial<Record<LivingField, string>> = record.ok ? {} : { ...record.fields }
  let yearlyHold: number | undefined
  const holdMoved = form.hold !== seed.hold || form.period !== seed.period
  if (holdAsked(form)) {
    const period = shownPeriod(d.spendEntryPeriod)
    if (form.hold === undefined) fields.hold = copy.errSpendStyleHoldBlank
    else {
      // The boxes show whole dollars, so a figure that shows the same as the spending, or as the medical, IS that figure:
      // $5,467 beside a spending of $5,466.67 is all of it, never "more than" it.
      const typed = annualOf(form.hold, period)
      const shows = (v: number): string => formatMoney(shownIn(v, period))
      const sameAs = [d.annualSpendingReal, d.health.oopMedicalAnnual].find((v) => v !== undefined && shows(v) === shows(typed))
      yearlyHold = holdMoved || !holdFigureAnswered(d.holdFigureReal) ? (sameAs ?? typed) : d.holdFigureReal
      // The two lines are `holdFigureNotes`' own (the one reader of "above the spending" and "below the medical"), read
      // on the plan as this Save would leave it. Only a style's presence matters to that reader, so a style whose own
      // settings refused stands in at its defaults: the hold figure's refusal shows beside theirs.
      const styled = record.ok && record.style !== undefined ? record.style : guardrailsAtDefaults()
      const crossed = holdCrossingWords({ ...d, spendingStyle: styled, holdFigureReal: yearlyHold })
      if (crossed !== undefined) fields.hold = crossed
    }
  }
  // Refused: the draft as the rest of the edit leaves it (the spending, the budget), so the walk's checks still read it.
  if (!record.ok || Object.keys(fields).length > 0) return { draft: d, fields }
  if (record.style === undefined) {
    if (d.spendingStyle !== undefined) {
      const { spendingStyle: _dropped, ...rest } = d
      d = rest
    }
  } else if (form.style !== seed.style || bufferMoved(form.style === 'guardrails' ? form.guardrails : form.floorCeiling, form.style === 'guardrails' ? seed.guardrails : seed.floorCeiling)) {
    // Only the chosen style's settings count: an edit staged on the other style, then left, writes nothing.
    d = { ...d, spendingStyle: record.style }
  }
  if (yearlyHold !== undefined && yearlyHold !== d.holdFigureReal) d = { ...d, holdFigureReal: yearlyHold }
  return { draft: d, fields: {} }
}

/** The worksheet's Apply (`budgetApplyFor`: nothing staged over no budget says so; nothing staged over a governing budget
 *  is the escape to one figure; a line in error blocks) or the one-figure face's writes, then the survivor's share. The
 *  medical figure is written FIRST: a budget's total and the hold figure's check both read it off the draft being written. A
 *  budget let go for one figure goes before it, or the medical would move a total that is no longer the plan's. A
 *  blank medical figure saves and the answer waits for it (note 34), except where deleted lines leave one figure behind:
 *  that figure would hold no medical, and the card would then ask how much of it is. */
export function buildLiving(d: ScenarioDraft, seed: LivingForm, form: LivingForm): Built<LivingField> {
  const base = form.approach === 'one' && seed.approach === 'budget' ? withoutBudget(d) : d
  let next = medicalMoved(seed, form) ? writeOopMedical(base, stagedMedical(form)) : base
  // A blank medical figure saves (his sit-down's note 34): the answer waits for it (`medicalOwed`), and the still-needed
  // list names it.
  // One figure over saved lines, its box blank: a Save would delete the list and leave no figure in its place.
  if (form.approach === 'one' && seed.approach === 'budget' && form.entered === undefined) {
    return { ok: false, fields: { amount: copy.errSpendBlankOverLines } }
  }
  if (form.approach === 'budget') {
    if (form.approach !== seed.approach || bufferMoved(form.lines, seed.lines)) {
      const outcome = budgetApplyFor(form.lines, budgetGoverns(d.budget), validateBudgetItems(form.lines).errors.length > 0)
      if (outcome === 'empty') return { ok: false, fields: { lines: copy.budgetApplyEmpty } }
      if (outcome === 'blocked') return { ok: false, fields: { lines: copy.budgetApplyBlocked } }
      // The escape over a plan keeping a style (U11's A1): one figure with a style needs its hold figure (KTD14), and the
      // worksheet face asks none (`holdAsked` reads the face on screen), so it is refused here, under the lines, never
      // saved as a style with no budget and no hold.
      // The lines' total goes in as the one figure with the medical inside it, so a blank there would leave it out for good
      // (the review of note 34).
      if (outcome === 'escape' && next.health.oopMedicalAnnual === undefined) return { ok: false, fields: { oop: copy.errOopBlank } }
      if (outcome === 'escape' && form.style !== 'none' && !holdFigureAnswered(next.holdFigureReal)) {
        return { ok: false, fields: { lines: slots.errSpendStyleEscapeNoHold(styleName(form.style)) } }
      }
      // The atomic reconciliation patch (the OOP figure read from the draft being written, insight 036), or back to one
      // figure with the total kept (build-gate 2: never `budget: []`). The escape's figure is the worksheet's yearly
      // total, so it lands under "Each year", the unit it came in: left under an untapped default month, the next open
      // read it as the period gate's receipt and saved a figure typed there 12 times over, unasked (milestone 3's review,
      // round 3; `periodGateTrips`).
      next = outcome === 'escape' ? { ...withoutBudget(next), spendEntryPeriod: 'year' } : withBudgetItems(next, form.lines)
    }
  } else {
    // Back to a single number from a governing budget: the lines are let go (above), the total keeps its last reconciled value.
    // The unit first (it re-bases the stored figure to the same digits), then the digits typed in it: the walk's own
    // order of writes leaves the same draft whichever came first.
    if (form.period !== undefined && form.period !== seed.period) next = writeSpendPeriod(next, form.period)
    if (form.entered !== seed.entered) next = writeSpendEntered(next, form.entered)
  }
  const styled = withStyle(next, seed, form)
  next = styled.draft
  if (form.survivor !== seed.survivor) {
    if (form.survivor === undefined) return { ok: false, fields: { ...styled.fields, survivor: copy.errSurvivorRatioBlank } }
    next = { ...next, survivorSpendingRatio: form.survivor }
  }
  // The style's and the hold figure's refusals ride WITH the draft, so the walk's checks still run on the rest of the
  // edit (the spending figure's unit, say) and every refusal shows at once (`saveEdit`); such a Save never commits.
  return Object.keys(styled.fields).length > 0 ? { ok: true, draft: next, fields: styled.fields } : { ok: true, draft: next }
}

/**
 * Whether the drawer holds a spending edit `buildLiving` would write: its own tests, in its order (the approach switched,
 * the worksheet's lines moved, the figure's unit or digits typed). The drawer reads it to hand the style section this
 * year's share only while the spending on screen is the saved plan's (U11's H1): the share is the engine's first-year
 * draw on the SAVED spending, and a view never works it out again for a staged one (architecture invariant 12).
 */
export function livingSpendingStaged(seed: LivingForm, form: LivingForm): boolean {
  if (form.approach !== seed.approach || medicalMoved(seed, form)) return true
  if (form.approach === 'budget') return bufferMoved(form.lines, seed.lines)
  return (form.period !== undefined && form.period !== seed.period) || form.entered !== seed.entered
}

/** The rules this drawer owns: the spending figure's (a $0 spend, an unconfirmed period) and the survivor's share. */
export const ownLivingField = (field: FieldPath): LivingField | null =>
  field === 'annualSpendingReal' || field === 'spendEntryPeriod' ? 'amount' : field === 'health.oopMedicalAnnual' ? 'oop' : field === 'survivorSpendingRatio' ? 'survivor' : null

