/**
 * src/ui/screens/profile/drawers/WorkingCostDrawer.tsx: Expenses → The working-years drawer (RightCapital's Pre-retirement
 * Living Expenses card): what a year costs while either of them works, then the money picture of the first working year,
 * then build 2's left-over question. It is the W step's one home and the money-picture step's, opened from its card, from
 * the money picture card on Goals, and from the StaleBanner's standing line on every figured page (the shell's drawer
 * host). Its pure half is `workingCostFields.ts`.
 *
 * THE FACE (his sit-down's notes 19 and 20): what they spend now and their health premiums, in the one unit picked beside
 * them and said in each label, and B9 adds the two. No quote and no yes or no: what they spend today is the number they know.
 *  - The stale note (KTD21: `role="note"`, there before any tap) stands until the answer is given again, with a one-tap
 *    Keep, its condition above it, only over an answer in two parts (`workingYearCostKeepable`).
 *  - One figure or line by line, the retirement card's own choice, rows and Add button (his note 30: `BudgetLines.tsx`), and
 *    its lines copied in on a press. Line by line, the medical costs get a box of their own beside the premiums.
 *  - Each box's help sits under its own row, across the drawer and tied to its box for a screen reader (his notes 15 and
 *    33); last, always one line with the sum in both units.
 *  - RULING 38, THE UNIT'S ANSWERED STATE HAS ONE HOME, THIS DRAWER: a figure the plan opened with has its unit answered, and
 *    a tap answers it until the drawer closes. A first box cleared with no tap and no premium beside it drops it, back to
 *    the untapped month. Save reads it (`workingCostTouches`): a figure at or above the floor typed in the month view and
 *    never tapped asks its unit.
 *  - THE GESTURE HOLD (insight 149; `src/intake/gestureHold.ts`, imported as it is, never re-written): a press that blurs
 *    a typed figure commits it (the kit's box commits on blur) and that can un-stale W. The stale note is drawn from the W
 *    the PRESS saw until one task after that gesture's click, released in the BUBBLE phase, never capture; the Keep door
 *    keeps the figure it NAMES. Below the face, the money picture and the left-over seat are drawn from the whole buffered
 *    draft the press saw, ONE hold over the face and the seat (build 2's KTD8), so a commit from either never moves the
 *    other's controls mid-gesture.
 *  - ONE OF THE TWO HAS PASSED: the boxes hold the stored plan's figures and ask the one left alone; everything B9 works out
 *    beside them (the notes, the picture, the left over) reads the plan for one as a Save here would leave it
 *    (`pictureDraft`), so no figure on the drawer mixes the couple's with one person's.
 *  - Focus never falls to the page: a keep that takes the note (and its door) away lands focus on the checked unit, never a
 *    money box (it would pop the phone's keyboard).
 */
import { savingForOne, stillForTwo } from '@intake/applyForOne'
import { livingIn, runsOn, speaksToOne, spoken } from '../forOne'
import { passedNotes } from '../passedNotes'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { CircleAlert } from 'lucide-react'
import type { SpendEntryPeriod, WorkingYearLeftOverKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { epochDayToCalendarYear } from '@store/staleness'
import { useGestureHold } from '@intake/gestureHold'
import { laterStopFor, spendsFromFirstStop } from '@intake/laterStop'
import { periodWords, shownIn, annualOf } from '@intake/entryPeriod'
import { budgetGoverns, validateBudgetItems } from '@budget/budgetModel'
import { retirementLinesForWork } from '@intake/copyLines'
import { leaveOutItems, premiumHelpLines, spendAlsoLines, withWorkingYearCost } from '@intake/workingCostFace'
import {
  workingCostBelowMedical,
  workingYearCostKeepable,
  workingYearCostKeepLabel,
  workingYearCostStaleness,
  workingYearCostTypedBelowQuote,
  workingYearSpendingPart,
} from '@intake/workingYearQuote'
import {
  workingYearCostKeepCondition,
  workingYearCostStaleNote,
  workingYearCostTypedBelowNote,
  workingYearLeftOverAtQuoteLine,
  workingYearLeftOverMoved,
  workingYearLeftOverTypedBelow,
  workingYearLeftOverWaitingSeat,
  writeWorkingYearLeftOver,
} from '@intake/workingYearLeftOver'
import { LEFT_OVER_FACE } from '@intake/workingYearLeftOverState'
import { LEFT_OVER_LINE, LEFT_OVER_OPTIONS, leftOverCheck, leftOverFigureLine, movedWords } from '@intake/leftOverFace'
import { oneOffsInYear } from '@intake/purchases'
import { ledgerPicture, ledgerUnknownLines, type LedgerGroup } from '@intake/workingYearLedgerRows'
import {
  carriesWorkingYearCost,
  ownCoverPerson,
  workingYearCostFigure,
  workingYearLeftOverDepositsLive,
  workingYearLeftOverLive,
  workingYearLeftOverShownState,
  workingYearLedgerForRun,
} from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { NotePartsBlock } from '../../../NotePartsBlock'
import { isPlainNote } from '../../../noteParts'
import { planClockAnchor } from '../../../bandAnnotations'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { Button, ChoiceGroup, DrawerFields, MoneyInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { ProfileIcon } from '../profileIcons'
import { openCheck, saveEdit, type FieldErrors } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { BudgetLineList, lineIdsOf } from './BudgetLines'
import { copiedWords, CopyLinesOffer, idMinter, medicalCopiedWords, type CopySaid } from './CopyLines'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'
import {
  buildPictureForOne,
  buildWorkingCost,
  keptForm,
  listedSpending,
  ownWorkingCostField,
  pictureDraft,
  withBoxes,
  withLeftOverWrite,
  workingCostFormFrom,
  workingCostOpened,
  savesHalf,
  shownWorkingCost,
  workingCostTouches,
  type WorkingCostApproach,
  type WorkingCostBoxes,
  type WorkingCostField,
  type WorkingCostForm,
} from './workingCostFields'

const PERIOD_ITEMS = [
  { value: 'month', label: copy.periodMonth },
  { value: 'year', label: copy.periodYear },
] as const satisfies readonly { value: SpendEntryPeriod; label: string }[]

/** The retirement card's own choice, its own words (his sit-down's note 30). */
const APPROACH_ITEMS = [
  { value: 'one', label: copy.profileLivingApproachOne },
  { value: 'lines', label: copy.profileLivingApproachBudget },
] as const satisfies readonly { value: WorkingCostApproach; label: string }[]

const LEFT_OVER_ITEMS = LEFT_OVER_OPTIONS.map((o) => ({ value: o.value, label: copy[o.labelKey] }))

/** The walk's note mark, drawn beside a calm note (never an alert). */
function NoteMark() {
  return <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
}

interface FaceProps {
  /** The buffered draft: the plan with the answer the two boxes make. For the one left, the plan for one. */
  readonly draft: ScenarioDraft
  /** It asks one person: the other has passed. */
  readonly one: boolean
  /** Whose premiums it asks for: each one still working, by their place in the stored plan. */
  readonly workers: readonly { readonly index: 0 | 1; readonly label: string }[]
  readonly seed: WorkingCostForm
  readonly form: WorkingCostForm
  readonly rootRef: RefObject<HTMLDivElement | null>
  readonly readOnly: boolean
  readonly errors: FieldErrors<WorkingCostField>
  /** The lines a refused Save found: their errors show. */
  readonly attempted: ReadonlySet<string>
  readonly onApproach: (a: WorkingCostApproach) => void
  readonly onSpending: (v: number | undefined) => void
  readonly onLines: (lines: WorkingCostForm['lines']) => void
  readonly onMedical: (v: number | undefined) => void
  readonly onPremiums: (v: number | undefined) => void
  readonly onPretax: (i: 0 | 1, v: number | undefined) => void
  /** Copies the retirement card's lines in, and hands back what to say; absent where that card has none to copy. */
  readonly onCopy: (() => CopySaid) | undefined
  readonly onPeriod: (p: SpendEntryPeriod) => void
  /** The stale note's Keep, for the answer it names. */
  readonly onKeep: (named: ScenarioDraft['workingYearCost']) => void
}

/** The W question over the buffered draft (the header). */
function WorkingCostFace({ draft, one, workers, seed, form, rootRef, readOnly, errors, attempted, onApproach, onSpending, onLines, onMedical, onPremiums, onPretax, onCopy, onPeriod, onKeep }: FaceProps) {
  const id = useId()
  const staleId = `${id}-stale`
  const keepConditionId = `${id}-keep-condition`
  const spendHelpId = `${id}-spend`
  const premiumHelpId = `${id}-premiums`
  const pretaxHelpId = `${id}-pretax`
  const leaveOutId = `${id}-leave-out`
  const medicalHelpId = `${id}-medical`
  const keepTapped = useRef(false)

  // THE NOTE IS DRAWN FROM THE W THE PRESS SAW (the header; only W is held: the quote and the reading stay live). Between
  // the first box and the second there is no answer yet, so the note keeps naming the one the plan holds.
  const noteW = useGestureHold(rootRef, form.w ?? seed.w)
  const noteDraft = useMemo(() => withWorkingYearCost(draft, noteW), [draft, noteW])
  const noteText = workingYearCostStaleNote(noteDraft)
  const noteShown = noteW !== undefined && noteText !== null

  // FOCUS NEVER FALLS TO THE PAGE (the header), keyed to the keep itself and to the note on screen.
  const wasShown = useRef(noteShown)
  // A layout effect: it runs in the commit that removes the door, before the drawer's focus trap reacts to its focused
  // control going (a microtask that would park focus on the drawer itself, measured in Chromium with a mouse press).
  useLayoutEffect(() => {
    // Lost: anywhere outside this face once the door it was on is gone. The drawer's focus trap catches a focus whose
    // control unmounted and parks it elsewhere in the drawer (its close button), never on the page; the keep itself
    // (`keepTapped`) is what scopes this to the door's own press.
    const active = document.activeElement
    const lostFocus = !(active instanceof Node) || rootRef.current?.contains(active) !== true
    if (wasShown.current && !noteShown && keepTapped.current && lostFocus) {
      rootRef.current?.querySelector<HTMLInputElement>('[data-choice-group="working-cost-period"] input[type="radio"]:checked')?.focus()
    }
    keepTapped.current = false
    wasShown.current = noteShown
  }, [noteShown, rootRef])

  const w = form.w
  const medical = draft.health.oopMedicalAnnual
  const keepable = workingYearCostKeepable(noteDraft)
  const keepCondition = keepable ? workingYearCostKeepCondition(noteDraft) : null
  const typedBelow = one ? workingYearCostTypedBelowQuote(noteDraft) : null
  // Not beside B9's share of Retirement expenses, which nobody entered. The couple's sentence for lines that come to no one
  // year's total says “you both stop”.
  const typedBelowNote =
    draft.forOne?.forTwo.retirement === true
      ? null
      : typedBelow?.source === 'budget' && typedBelow.averaged
        ? slots.workingCostBelowBudgetOne(typedBelow.typed, typedBelow.quote)
        : workingYearCostTypedBelowNote(noteDraft)
  const listed = form.approach === 'lines'
  const validation = useMemo(() => validateBudgetItems(form.lines), [form.lines])
  /** `blank`: under an empty box where 0 is an answer. */
  const box = (v: number | undefined, blank?: string) => ({
    value: v,
    description: v === undefined && blank !== undefined ? blank : periodWords(v === undefined ? undefined : annualOf(v, form.period), form.period),
    invalidMessage: copy.profileInvalidMoney,
    readOnly,
  })
  // An answer from before the premiums were asked apart: its line already asks him to take them out of the first box.
  const premiumsNotAsked = !listed && seed.w !== undefined && seed.spending !== undefined && seed.premiums === undefined
  // The gate's message sits at the box still to answer: the premiums, once the spending is in.
  const premiumOwed = form.spending !== undefined && form.premiums === undefined
  const spendError = errors.spending ?? (premiumOwed || listed ? undefined : errors.answer)
  const linesError = errors.lines ?? (premiumOwed ? undefined : errors.answer)
  const premiumError = errors.premiums ?? (premiumOwed ? errors.answer : undefined)
  // Held through a press: the section opening on the premiums box's blur would move the left-over choices under it (insight 035).
  const pretaxShown = useGestureHold(rootRef, (form.premiums ?? 0) > 0 || form.pretax.some((x) => x !== undefined))
  // The premiums' own commit opens the section, so the Tab that made it has already gone past: hand it the first new box. After
  // the browser's own focus move, which follows the blur.
  const tabbedOut = useRef(false)
  const pretaxRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!pretaxShown || !tabbedOut.current) return
    tabbedOut.current = false
    const later = setTimeout(() => pretaxRef.current?.querySelector('input')?.focus(), 0)
    return () => clearTimeout(later)
  }, [pretaxShown])
  // A smaller later job, or one whose plan doesn't cover them both, takes none (`dateSearch.buildCandidateParams`).
  const laterJob = laterStopFor(draft)
  const pretaxStops = laterJob !== undefined && (laterJob.payReal !== undefined || !laterJob.coversBoth)
  // Two boxes that come to too much are one refusal: said once, at the last one filled.
  const lastPretax = form.pretax[1] !== undefined ? 1 : 0
  const summed = shownWorkingCost(draft, form)
  const figure = summed === undefined ? undefined : workingYearCostFigure(summed)
  // The same three parts on either face: the unit, what else to count, and the one list of what to leave out.
  const unit = (
    <ChoiceGroup<SpendEntryPeriod>
      legend={one ? copy.periodLegendBothOne : copy.periodLegendBoth}
      name="working-cost-period"
      items={PERIOD_ITEMS}
      value={form.period}
      disabled={readOnly}
      onValueChange={onPeriod}
    />
  )
  const also = spendAlsoLines(draft).map((line) => (
    <p key={line} className="text-label text-stone-600">
      {line}
    </p>
  ))
  const leaveOut = (
    <div id={leaveOutId}>
      <HelpList lead={copy.workingCostLeaveOutLead} items={leaveOutItems(draft, listed)} />
    </div>
  )

  return (
    <div className="flex flex-col gap-4" ref={rootRef} data-working-cost-face="">
      <p className="text-body text-stone-900">{one ? copy.workingCostCoversOne : spendsFromFirstStop(draft) ? copy.workingCostCoversFirst : copy.workingCostCovers}</p>
      {noteW !== undefined && noteText !== null ? (
        <div role="note" className="flex flex-col gap-3 rounded-card border border-stone-300 bg-stone-100 p-4" data-working-cost-note="">
          <p className="flex items-start gap-2 text-body text-stone-900">
            <NoteMark />
            <span id={staleId}>{noteText}</span>
          </p>
          {keepCondition !== null ? (
            <p className="text-label text-stone-600" id={keepConditionId}>
              {keepCondition}
            </p>
          ) : null}
          {keepable && !readOnly ? (
            <div>
              <Button
                variant="secondary"
                size="sm"
                aria-describedby={keepConditionId}
                onClick={() => {
                  keepTapped.current = true
                  // The door keeps the figure it NAMES (held from its own press), under the reading the draft holds now.
                  onKeep(noteW)
                }}
              >
                {workingYearCostKeepLabel(noteW)}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      <ChoiceGroup<WorkingCostApproach>
        legend={copy.profileLivingApproachLegend}
        name="working-cost-approach"
        items={APPROACH_ITEMS}
        value={form.approach}
        disabled={readOnly}
        onValueChange={(approach) => {
          // A press on the choice already checked is reported too (the kit's): it changes nothing.
          if (approach !== form.approach) onApproach(approach)
        }}
        {...(seed.approach === 'lines' && !listed ? { description: copy.workingCostOneReplacesLines } : {})}
      />
      {onCopy !== undefined && !readOnly ? <CopyLinesOffer label={copy.workingCostCopyFromRetirement} held={form.lines.length} listed={listed} onCopy={onCopy} /> : null}
      {listed ? (
        <section className="flex flex-col gap-4" aria-label={copy.profileLivingApproachBudget} data-working-cost-lines="">
          <div className="flex flex-col gap-2">
            <p className="text-body text-stone-900">{copy.workingCostLinesIntro}</p>
            {also}
          </div>
          {leaveOut}
          <BudgetLineList
            lines={form.lines}
            validation={validation}
            attempted={attempted}
            readOnly={readOnly}
            mintId={idMinter(new Set(form.lines.map((l) => l.id!)))}
            onChange={onLines}
          />
          {linesError !== undefined ? (
            <p role="alert" className="flex items-start gap-1.5 text-label text-stone-900" data-working-lines-refused="">
              <NoteMark />
              <span>{linesError}</span>
            </p>
          ) : null}
          <h3 className="text-body font-medium text-stone-900">{copy.oopAskOnTop}</h3>
          <DrawerFields>
            <MoneyInput
              label={form.period === 'month' ? copy.oopLabelMonth : copy.oopLabelYear}
              describedByIds={medicalHelpId}
              {...box(form.medical, copy.oopBlankHelp)}
              {...(errors.medical !== undefined ? { error: errors.medical } : {})}
              onCommit={onMedical}
            />
            {unit}
          </DrawerFields>
          <p id={medicalHelpId} className="text-label text-stone-600">
            {copy.oopHelpLead}
          </p>
        </section>
      ) : (
        <>
          <DrawerFields>
            <MoneyInput
              label={form.period === 'month' ? copy.workingCostSpendLabelMonth : copy.workingCostSpendLabel}
              describedByIds={[...(noteShown ? [staleId] : []), spendHelpId, leaveOutId].join(' ')}
              {...box(form.spending)}
              {...(spendError !== undefined ? { error: spendError } : {})}
              onCommit={onSpending}
            />
            {unit}
          </DrawerFields>
          <div id={spendHelpId} className="flex flex-col gap-2">
            <p className="text-label text-stone-600">{one ? copy.spendCountOne : copy.workingCostSpendHelp}</p>
            {also}
          </div>
          {leaveOut}
        </>
      )}
      <div onFocus={() => (tabbedOut.current = false)} onKeyDown={(e) => (tabbedOut.current = e.key === 'Tab' && !e.shiftKey)}>
        <DrawerFields>
          <MoneyInput
            label={form.period === 'month' ? copy.workingCostPremiumsLabelMonth : copy.workingCostPremiumsLabel}
            describedByIds={premiumHelpId}
            {...box(form.premiums, copy.oopBlankHelp)}
            {...(premiumError !== undefined ? { error: premiumError } : {})}
            onCommit={onPremiums}
          />
        </DrawerFields>
      </div>
      <div id={premiumHelpId} className="flex flex-col gap-2" data-working-cost-premium-help="">
        {/* Keyed to the answer the drawer opened on, so it never leaves under a press; it names the one-figure face's two boxes. */}
        {premiumsNotAsked ? (
          <p className="text-label text-stone-900">{ownCoverPerson(draft) === null ? copy.workingCostPremiumsNotAsked : copy.workingCostPremiumsNotAskedOwn}</p>
        ) : null}
        {premiumHelpLines(draft, seed.w !== undefined && !premiumsNotAsked).map((l) => (one && l === copy.workingCostPremiumsHelp ? copy.workingCostPremiumsHelpOne : l)).map((line) => (
          <p key={line} className="text-label text-stone-600 tabular-nums">
            {line}
          </p>
        ))}
      </div>
      {/* Part of the premiums above, so asked once those are in; one box a worker. */}
      {pretaxShown ? (
        <section ref={pretaxRef} className="flex flex-col gap-3" data-working-cost-pretax="">
          <h3 className="text-body font-medium text-stone-900">{copy.workingCostPretaxHeading}</h3>
          <DrawerFields>
            {workers.map(({ index, label }) => (
              <MoneyInput
                key={index}
                label={slots.workingCostPretaxLabel(label, form.period === 'month')}
                describedByIds={pretaxHelpId}
                {...box(form.pretax[index])}
                {...(errors.pretax !== undefined && index === lastPretax ? { error: errors.pretax } : {})}
                onCommit={(v) => onPretax(index, v)}
              />
            ))}
          </DrawerFields>
          <div id={pretaxHelpId} className="flex flex-col gap-2">
            <p className="text-label text-stone-600">{copy.workingCostPretaxHelp}</p>
            {pretaxStops ? <p className="text-label text-stone-600">{copy.workingCostPretaxStops}</p> : null}
          </div>
        </section>
      ) : null}
      {/* Always one line, so the sum arriving on a blur moves nothing under the press that caused it (insight 035). */}
      <p role="status" className="rounded-card bg-stone-100 p-4 text-body text-stone-900 tabular-nums" data-working-cost-total="">
        {figure === undefined
          ? listed
            ? copy.workingCostLinesTotalWaiting
            : copy.workingCostTotalWaiting
          : slots.workingCostTotal(formatMoney(shownIn(figure, 'month')), formatMoney(figure))}
      </p>
      {/* One figure's alone: line by line, the medical costs have a box of their own. */}
      {!listed && w !== undefined && medical !== undefined && workingCostBelowMedical(draft) ? (
        <p className="text-label text-stone-600">{slots.workingCostBelowMedical(formatMoney(workingYearSpendingPart(w)), formatMoney(medical))}</p>
      ) : null}
      {typedBelowNote !== null ? <p className="text-label text-stone-600">{typedBelowNote}</p> : null}
    </div>
  )
}

function PictureGroup({ group }: { readonly group: LedgerGroup }) {
  if (group.rows.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-label font-medium text-stone-900">{group.legend}</h4>
      <dl className="flex flex-col gap-2">
        {group.rows.map((r, i) => (
          <div key={i} className={r.emphasis === true ? 'flex flex-col gap-0.5 border-t border-stone-300 pt-2 font-medium' : 'flex flex-col gap-0.5'} data-ledger-row="">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <dt className="text-body text-stone-900">{r.label}</dt>
              <dd className="text-body text-stone-900 tabular-nums" data-ledger-value="">{r.value}</dd>
            </div>
            {(r.details ?? []).map((d, j) => (
              <dd key={j} className="text-label text-stone-600" data-ledger-detail="">
                {d}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  )
}

/** The picture's own face over a composed picture (`ledgerPicture`): its lead, then each group, the savings-tax line
 *  under the savings group. Exported for its unit test, which draws hand-built pictures (Act 6 · RC14 moved the walk's
 *  picture arms here with the walk's `WorkingYearLedger.tsx`). */
export function LedgerPicture({ picture }: { readonly picture: ReturnType<typeof ledgerPicture> }) {
  return (
    <>
      <p className="text-label text-stone-600">{picture.lead}</p>
      <PictureGroup group={picture.comingIn} />
      <PictureGroup group={picture.goingOut} />
      <PictureGroup group={picture.bottom} />
      <PictureGroup group={picture.savings} />
      {picture.savingsTax !== null ? <p className="text-label text-stone-600">{picture.savingsTax}</p> : null}
      <PictureGroup group={picture.later} />
    </>
  )
}

/** The money picture of the shown draft: its groups, the one calm line where none can be drawn, nothing while W does not
 *  carry (absent or a typed $0: on the date route that W is still a missing fact, which the picture's calm line would
 *  only echo back at the question above it) or is stale (the panel's own rule: the picture reads a W the household
 *  stands by). The carriage rule is `buildDateInput`'s own (`carriesWorkingYearCost`). `onSave`: it counts a figure the run
 *  takes whole only after a Save, so it says so. */
function MoneyPicture({ shown, aged, onSave }: { readonly shown: ScenarioDraft; readonly aged: boolean; readonly onSave: boolean }) {
  const carries = useMemo(() => carriesWorkingYearCost(shown), [shown])
  const stale = useMemo(() => workingYearCostStaleness(shown) !== null, [shown])
  const ledger = useMemo(() => (carries && !stale ? workingYearLedgerForRun(shown) : null), [shown, carries, stale])
  const picture = useMemo(() => (ledger !== null && ledger !== 'unknown' ? ledgerPicture(ledger, shown, aged) : null), [ledger, shown, aged])
  if (ledger === null) return null
  // The picture ends at the first stop (`workingYearLedger.ts`); the years one of them works on are on Cash Flows.
  const later = laterStopFor(shown)
  return (
    <section className="flex flex-col gap-4 border-t border-stone-300 pt-6 first:border-t-0 first:pt-0" data-money-picture="">
      <h3 className="text-body font-medium text-stone-900">{copy.profileWorkingPictureHeading}</h3>
      {onSave && picture !== null ? <p className="text-label text-stone-600">{copy.workingPictureOnSaveOne}</p> : null}
      {picture === null ? (
        ledgerUnknownLines(shown).map((line) => (
          <p key={line} className="text-label text-stone-600">
            {line}
          </p>
        ))
      ) : (
        <LedgerPicture picture={picture} />
      )}
      {picture !== null && later !== undefined ? (
        <p className="text-label text-stone-600" data-money-picture-ends="">
          {slots.moneyPictureEnds(tablePerson(shown, later.personIndex, 0, 0).label)}
        </p>
      ) : null}
    </section>
  )
}

/** Build 2's left-over question over the shown draft (the walk's face, ported): nothing where it is not asked, the calm
 *  waiting line while W is stale, else the figure, the check sentence, the three replies (nothing pre-checked) and the
 *  line below them, then the typed-below runs. "All of it" stores the figure this face shows. */
function LeftOverSeat({ shown, seatRef, readOnly, onWrite }: { readonly shown: ScenarioDraft; readonly seatRef: RefObject<HTMLElement | null>; readonly readOnly: boolean; readonly onWrite: (write: (d: ScenarioDraft) => ScenarioDraft) => void }) {
  const figureId = useId()
  const checkId = useId()
  const state = useMemo(() => workingYearLeftOverShownState(shown), [shown])
  const live = useMemo(() => workingYearLeftOverLive(shown), [shown])
  const deposits = useMemo(() => workingYearLeftOverDepositsLive(shown), [shown])
  const moved = useMemo(() => workingYearLeftOverMoved(shown), [shown])
  const typedBelow = useMemo(() => workingYearLeftOverTypedBelow(shown), [shown])
  // The W face above carries the lean, as the panel's W row does: the sheet's host.
  const atQuote = useMemo(() => workingYearLeftOverAtQuoteLine(shown), [shown])
  const face = LEFT_OVER_FACE[state]
  const line = LEFT_OVER_LINE[state]
  if (face === 'none' || live === null) return <div ref={(el) => { seatRef.current = el }} />
  return (
    <section ref={seatRef} className="flex flex-col gap-3 border-t border-stone-300 pt-6" data-left-over-seat="">
      <h3 className="text-body font-medium text-stone-900">{copy.profileWorkingLeftOverHeading}</h3>
      {face === 'waiting' ? (
        <p role="note" className="flex items-start gap-2 text-body text-stone-900">
          <NoteMark />
          <span>{workingYearLeftOverWaitingSeat(shown)}</span>
        </p>
      ) : (
        <>
          <p className="text-body font-medium text-stone-900 tabular-nums" id={figureId} data-left-over-figure="">
            {leftOverFigureLine(formatMoney(live), typedBelow, oneOffsInYear(shown, shown.startCalendarYear).map((p) => p.name))}
          </p>
          <p className="text-label text-stone-600" id={checkId}>
            {leftOverCheck(live, deposits)}
          </p>
          <ChoiceGroup<WorkingYearLeftOverKind>
            legend={copy.workingLedgerLeftOverLegend}
            name="working-year-left-over"
            vertical
            items={LEFT_OVER_ITEMS}
            value={shown.workingYearLeftOver?.kind}
            disabled={readOnly}
            describedByIds={`${figureId} ${checkId}`}
            onValueChange={(kind) => onWrite((d) => writeWorkingYearLeftOver(d, kind, live))}
          />
          {line !== null ? (
            <p className="text-label text-stone-600" data-left-over-line="">
              {line(formatMoney(live), movedWords(moved))}
            </p>
          ) : null}
          {atQuote !== null ? (
            isPlainNote(atQuote) ? (
              <p className="text-label text-stone-600" data-left-over-at-quote="">
                {atQuote.opening}
              </p>
            ) : (
              <NotePartsBlock parts={atQuote} className="text-label text-stone-600" />
            )
          ) : null}
        </>
      )}
    </section>
  )
}

export function WorkingCostDrawer({
  model,
  open,
  readOnly,
  leaveAsk,
  onClose,
  onClosed,
  finalFocus,
  checkAtOpen,
  costOnly = false,
  pictureOnly = false,
}: DrawerBodyProps & {
  /** Act 6 · RC14: the W question alone, the walk's W step (the first-run stepper's Expenses card). The money picture and
   *  the left-over question read Goals' answers too (the coverage and the quote), so in setup they come last, from the
   *  Goals step's money picture card, which opens the whole drawer (the walk put its picture after every input). */
  readonly costOnly?: boolean
  /** The picture and the left-over question without W's own (Goals' money card, his sit-down's note 21). */
  readonly pictureOnly?: boolean
}) {
  const storeDraft = model.getSnapshot().draft
  const one = speaksToOne(storeDraft)
  // The card opened on what two people spend, and one of them has passed. `share`: with no box to save, the picture counts the
  // run's share of it.
  const [forTwo] = useState(() => stillForTwo(storeDraft, 'working'))
  const share = forTwo && (pictureOnly || readOnly)
  const [seed] = useState<WorkingCostForm>(() => workingCostFormFrom(workingCostOpened(storeDraft)))
  // Ruling 38's mark (the header), never part of the buffer: answering a unit changes no fact. A figure the drawer opened
  // with has its unit answered; a list never asked it, so one figure typed after a list is asked, and neither did a card
  // saved half filled.
  const periodAnswered = useRef(seed.w !== undefined && seed.spending !== undefined && seed.approach === 'one')
  const periodTapped = useRef(false)
  const spendTyped = useRef(false)
  // Opened at the gate (the stepper's Next): the gate's refusal. The plan's own answer had its unit answered.
  const [initial] = useState(() =>
    checkAtOpen === true ? openCheck(workingCostOpened(storeDraft), ownWorkingCostField, workingCostTouches(true)) : undefined,
  )
  const edit = useDrawerEdit<WorkingCostForm, WorkingCostField>(seed, open, initial)
  const { form, check, set } = edit
  const [attempted, setAttempted] = useState<ReadonlySet<string>>(() => new Set())
  const buffered = useMemo(() => pictureDraft(storeDraft, seed, form, share), [storeDraft, seed, form, share])
  const workers = useMemo(() => {
    const named = spoken(storeDraft)
    return livingIn(storeDraft)
      .filter((i) => storeDraft.people[i]!.workStatus === 'working')
      .map((index) => ({ index, label: tablePerson(named, index, 0, 0).label }))
  }, [storeDraft])
  const faceRef = useRef<HTMLDivElement | null>(null)
  const seatRef = useRef<HTMLElement | null>(null)
  // THE ONE HOLD over the face and the seat (KTD8): the picture and the seat draw the buffered draft the press saw.
  const shown = useGestureHold(faceRef, buffered, seatRef)
  const [aged] = useState(() => planClockAnchor(storeDraft.startCalendarYear, epochDayToCalendarYear(currentEpochDay())).yearsSincePlanBuilt > 0)
  // What the boxes go back to: the answer the drawer opened with, or the one Keep confirmed since (the build's review).
  const base = useRef(seed)
  const live = () => model.getSnapshot().draft
  /** The left-over question's reply. For the one left it is given on the plan its figure was worked out on. */
  const leftOverWritten = (write: (d: ScenarioDraft) => ScenarioDraft): WorkingCostForm => {
    const now = edit.read()
    return one ? { ...now, leftOver: write(pictureDraft(live(), seed, now, share)).workingYearLeftOver } : withLeftOverWrite(live(), now, write)
  }
  /** A box, a line or the unit changed: its own refusal and the gate's are forgiven until the next Save. */
  const boxes = (field: Exclude<WorkingCostField, 'answer'>, change: Partial<WorkingCostBoxes>) => {
    set(field, withBoxes(live(), base.current, edit.read(), change))
    set('answer', {})
  }
  // The retirement card's saved lines, offered here on either face (his sit-down's note 30), where a working year can carry
  // any of them. Not while they are lines for two and this card is being made one person's.
  const retirement = budgetGoverns(storeDraft.budget) && !stillForTwo(storeDraft, 'retirement') ? storeDraft.budget! : []
  const copies = retirementLinesForWork(retirement, () => '').lines.length > 0
  const copyIn = (): CopySaid => {
    const held = edit.read()
    const { lines, leftOut } = retirementLinesForWork(retirement, idMinter(new Set(held.lines.map((l) => l.id!))))
    // Box to box, never as a line: that is what stops a double count. Not answered there stays not answered here.
    const medical = storeDraft.health.oopMedicalAnnual
    const was = held.approach === 'lines' && held.medical !== undefined ? annualOf(held.medical, held.period) : undefined
    boxes('lines', { approach: 'lines', lines, ...(medical !== undefined ? { medical: shownIn(medical, held.period) } : {}) })
    set('medical', {})
    set('spending', {})
    return {
      lines: copiedWords(lines.length, leftOut, [
        ...(seed.approach === 'one' && held.spending !== undefined ? [copy.livingCopyReplacesFigure] : []),
        ...(medical !== undefined ? [medicalCopiedWords(medical, was)] : []),
      ]),
    }
  }
  const shared = share ? runsOn(storeDraft).workingYearCost : undefined
  const asks = share && !readOnly && LEFT_OVER_FACE[workingYearLeftOverShownState(shown)] === 'question'
  const pictureNote = shared?.kind === 'entered' ? [slots.passedPictureNow(slots.workbenchFactDollars(formatMoney(Math.round(shared.amountReal))), asks)] : []
  const cardNote = passedNotes(storeDraft, 'working')
  return (
    <ProfileDrawer
      open={open}
      title={pictureOnly ? copy.profileMoneyPictureName : copy.profileWorkingCostName}
      icon={<ProfileIcon icon={pictureOnly ? 'money-picture' : 'working-cost'} />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        // The unit is asked of a figure typed here alone: the answer the plan already holds was asked before it was stored.
        const unitAnswered = periodAnswered.current || edit.read().w === seed.w
        // The picture alone, over a cost card still for two, has only the left-over answer to save.
        const build = share ? (d: ScenarioDraft) => buildPictureForOne(d, seed, edit.read()) : savingForOne('working', (d) => buildWorkingCost(d, seed, edit.read()))
        const res = saveEdit(model, build, ownWorkingCostField, workingCostTouches(unitAnswered, share || savesHalf(seed, edit.read())))
        if (!res.saved) {
          edit.setCheck(res.check)
          setAttempted(lineIdsOf(edit.read().lines))
        }
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      // With nothing to save, what a Save does goes unsaid.
      note={pictureOnly ? pictureNote : readOnly ? cardNote.slice(0, 1) : cardNote}
      errors={check.elsewhere}
    >
      {pictureOnly ? null : (
        <Fact stamp="workingYearCost workingYearCostStarted">
          <WorkingCostFace
            draft={buffered}
            one={one}
            workers={workers}
            seed={seed}
            form={form}
            rootRef={faceRef}
            readOnly={readOnly}
            errors={check.fields}
            attempted={attempted}
            onCopy={copies ? copyIn : undefined}
            onApproach={(approach) => {
              // Over saved lines, the box he never typed in holds what the lines come to now, never what they came to when
              // they were saved (the build's review: raised lines went back to the old, lower figure); blank while a line is
              // unfinished.
              const now = edit.read()
              const fromLines = approach === 'one' && seed.approach === 'lines' && !spendTyped.current
              const listed = fromLines ? listedSpending(now) : undefined
              boxes('spending', { approach, ...(fromLines ? { spending: listed === undefined ? undefined : shownIn(listed, now.period) } : {}) })
              // Each face's refusals go with the face that drew them.
              set('lines', {})
              set('medical', {})
            }}
            onLines={(lines) => boxes('lines', { lines })}
            onMedical={(medical) => boxes('medical', { medical })}
            onSpending={(spending) => {
              spendTyped.current = true
              // Cleared, with nothing else on the card answering the unit: back to the untapped month.
              const reset = spending === undefined && !periodTapped.current && edit.read().premiums === undefined
              if (reset) periodAnswered.current = false
              boxes('spending', reset ? { spending, period: 'month' } : { spending })
            }}
            onPremiums={(premiums) => {
              boxes('premiums', { premiums })
              set('pretax', {})
            }}
            onPretax={(i, v) => {
              const was = edit.read().pretax
              boxes('pretax', { pretax: i === 0 ? [v, was[1]] : [was[0], v] })
              // A Save that asked for premiums under these may no longer need them.
              set('premiums', {})
            }}
            onPeriod={(period) => {
              // A tap on the unit, the one already checked included (the kit reports it), answers it.
              periodTapped.current = true
              periodAnswered.current = true
              boxes('spending', { period })
            }}
            onKeep={(named) => {
              periodAnswered.current = true
              base.current = keptForm(live(), edit.read(), named)
              set('answer', base.current)
            }}
          />
        </Fact>
      )}
      {costOnly ? null : (
        <>
          <MoneyPicture shown={shown} aged={aged} onSave={forTwo && !share} />
          <Fact stamp="workingYearLeftOver">
            <LeftOverSeat shown={shown} seatRef={seatRef} readOnly={readOnly} onWrite={(write) => edit.patch(leftOverWritten(write))} />
          </Fact>
        </>
      )}
    </ProfileDrawer>
  )
}
