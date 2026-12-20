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
 *  - Under the boxes, always one line with the sum in both units; then the help, across the drawer and tied to its box for
 *    a screen reader (his note 15).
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
 *  - Focus never falls to the page: a keep that takes the note (and its door) away lands focus on the checked unit, never a
 *    money box (it would pop the phone's keyboard).
 */
import { useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { CircleAlert } from 'lucide-react'
import type { SpendEntryPeriod, WorkingYearLeftOverKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { epochDayToCalendarYear } from '@store/staleness'
import { useGestureHold } from '@intake/gestureHold'
import { laterStopFor } from '@intake/laterStop'
import { periodWords, shownIn, annualOf } from '@intake/entryPeriod'
import { leaveOutLines, premiumHelpLines, spendAlsoItems, withWorkingYearCost } from '@intake/workingCostFace'
import {
  workingCostBelowMedical,
  workingYearCostKeepable,
  workingYearCostKeepLabel,
  workingYearCostStaleness,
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
import { ledgerPicture, ledgerUnknownLines, type LedgerGroup } from '@intake/workingYearLedgerRows'
import {
  carriesWorkingYearCost,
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
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'
import {
  buildWorkingCost,
  keptForm,
  ownWorkingCostField,
  withBoxes,
  withLeftOverWrite,
  withWorkingCostForm,
  workingCostFormFrom,
  workingCostTouches,
  type WorkingCostField,
  type WorkingCostForm,
} from './workingCostFields'

const PERIOD_ITEMS = [
  { value: 'month', label: copy.periodMonth },
  { value: 'year', label: copy.periodYear },
] as const satisfies readonly { value: SpendEntryPeriod; label: string }[]

const LEFT_OVER_ITEMS = LEFT_OVER_OPTIONS.map((o) => ({ value: o.value, label: copy[o.labelKey] }))

/** The walk's note mark, drawn beside a calm note (never an alert). */
function NoteMark() {
  return <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
}

interface FaceProps {
  /** The buffered draft: the plan with the answer the two boxes make. */
  readonly draft: ScenarioDraft
  readonly seed: WorkingCostForm
  readonly form: WorkingCostForm
  readonly rootRef: RefObject<HTMLDivElement | null>
  readonly readOnly: boolean
  readonly errors: FieldErrors<WorkingCostField>
  readonly onSpending: (v: number | undefined) => void
  readonly onPremiums: (v: number | undefined) => void
  readonly onPeriod: (p: SpendEntryPeriod) => void
  /** The stale note's Keep, for the answer it names. */
  readonly onKeep: (named: ScenarioDraft['workingYearCost']) => void
}

/** The W question over the buffered draft (the header). */
function WorkingCostFace({ draft, seed, form, rootRef, readOnly, errors, onSpending, onPremiums, onPeriod, onKeep }: FaceProps) {
  const id = useId()
  const staleId = `${id}-stale`
  const keepConditionId = `${id}-keep-condition`
  const spendHelpId = `${id}-spend`
  const premiumHelpId = `${id}-premiums`
  const leaveOutId = `${id}-leave-out`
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
      rootRef.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus()
    }
    keepTapped.current = false
    wasShown.current = noteShown
  }, [noteShown, rootRef])

  const w = form.w
  const medical = draft.health.oopMedicalAnnual
  const keepable = workingYearCostKeepable(noteDraft)
  const keepCondition = keepable ? workingYearCostKeepCondition(noteDraft) : null
  const typedBelowNote = workingYearCostTypedBelowNote(withWorkingYearCost(draft, noteW))
  const box = (v: number | undefined) => ({
    value: v,
    description: periodWords(v === undefined ? undefined : annualOf(v, form.period), form.period),
    invalidMessage: copy.profileInvalidMoney,
    readOnly,
  })
  // The gate's message sits at the box still to answer: the premiums, once the spending is in.
  const premiumOwed = form.spending !== undefined && form.premiums === undefined
  const spendError = errors.spending ?? (premiumOwed ? undefined : errors.answer)
  const premiumError = errors.premiums ?? (premiumOwed ? errors.answer : undefined)
  const figure = w === undefined ? undefined : workingYearCostFigure(w)

  return (
    <div className="flex flex-col gap-4" ref={rootRef} data-working-cost-face="">
      <p className="text-body text-stone-900">{copy.workingCostCovers}</p>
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
      <DrawerFields>
        <MoneyInput
          label={form.period === 'month' ? copy.workingCostSpendLabelMonth : copy.workingCostSpendLabel}
          describedByIds={[...(noteShown ? [staleId] : []), spendHelpId, leaveOutId].join(' ')}
          {...box(form.spending)}
          {...(spendError !== undefined ? { error: spendError } : {})}
          onCommit={onSpending}
        />
        <ChoiceGroup<SpendEntryPeriod>
          legend={copy.periodLegendBoth}
          name="working-cost-period"
          items={PERIOD_ITEMS}
          value={form.period}
          disabled={readOnly}
          onValueChange={onPeriod}
        />
        <MoneyInput
          label={form.period === 'month' ? copy.workingCostPremiumsLabelMonth : copy.workingCostPremiumsLabel}
          describedByIds={premiumHelpId}
          {...box(form.premiums)}
          {...(premiumError !== undefined ? { error: premiumError } : {})}
          onCommit={onPremiums}
        />
      </DrawerFields>
      {/* Always one line, so the sum arriving on a blur moves nothing under the press that caused it (insight 035). */}
      <p role="status" className="rounded-card bg-stone-100 p-4 text-body text-stone-900 tabular-nums" data-working-cost-total="">
        {figure === undefined ? copy.workingCostTotalWaiting : slots.workingCostTotal(formatMoney(shownIn(figure, 'month')), formatMoney(figure))}
      </p>
      <div id={spendHelpId} className="flex flex-col gap-2">
        <p className="text-label text-stone-600">{copy.workingCostSpendHelp}</p>
        <HelpList lead={copy.workingCostSpendAlso} items={spendAlsoItems(draft)} />
      </div>
      <div id={premiumHelpId} className="flex flex-col gap-2" data-working-cost-premium-help="">
        {/* Keyed to the answer the drawer opened on, so it never leaves under a press. */}
        {seed.spending !== undefined && seed.premiums === undefined ? (
          <p className="text-label text-stone-900">{copy.workingCostPremiumsNotAsked}</p>
        ) : null}
        {premiumHelpLines(draft).map((line) => (
          <p key={line} className="text-label text-stone-600 tabular-nums">
            {line}
          </p>
        ))}
      </div>
      <div id={leaveOutId} className="flex flex-col gap-2">
        {leaveOutLines(draft).map((line) => (
          <p key={line} className="text-label text-stone-600">
            {line}
          </p>
        ))}
      </div>
      {w !== undefined && medical !== undefined && workingCostBelowMedical(draft) ? (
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
 *  stands by). The carriage rule is `buildDateInput`'s own (`carriesWorkingYearCost`). */
function MoneyPicture({ shown, aged }: { readonly shown: ScenarioDraft; readonly aged: boolean }) {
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
            {leftOverFigureLine(formatMoney(live), typedBelow)}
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
  const [seed] = useState<WorkingCostForm>(() => workingCostFormFrom(storeDraft))
  // Ruling 38's mark (the header), never part of the buffer: answering a unit changes no fact. A figure the drawer opened
  // with has its unit answered.
  const periodAnswered = useRef(seed.spending !== undefined)
  const periodTapped = useRef(false)
  // Opened at the gate (the stepper's Next): the gate's refusal. The plan's own answer had its unit answered.
  const [initial] = useState(() =>
    checkAtOpen === true ? openCheck(storeDraft, ownWorkingCostField, workingCostTouches(true)) : undefined,
  )
  const edit = useDrawerEdit<WorkingCostForm, WorkingCostField>(seed, open, initial)
  const { form, check, set } = edit
  const buffered = useMemo(() => withWorkingCostForm(storeDraft, form), [storeDraft, form])
  const faceRef = useRef<HTMLDivElement | null>(null)
  const seatRef = useRef<HTMLElement | null>(null)
  // THE ONE HOLD over the face and the seat (KTD8): the picture and the seat draw the buffered draft the press saw.
  const shown = useGestureHold(faceRef, buffered, seatRef)
  const [aged] = useState(() => planClockAnchor(storeDraft.startCalendarYear, epochDayToCalendarYear(currentEpochDay())).yearsSincePlanBuilt > 0)
  const live = () => model.getSnapshot().draft
  /** A box or the unit changed: its own refusal and the gate's are forgiven until the next Save. */
  const boxes = (field: 'spending' | 'premiums', change: Partial<Pick<WorkingCostForm, 'spending' | 'premiums' | 'period'>>) => {
    set(field, withBoxes(live(), seed, edit.read(), change))
    set('answer', {})
  }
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
        const res = saveEdit(model, (d) => buildWorkingCost(d, seed, edit.read()), ownWorkingCostField, workingCostTouches(unitAnswered))
        if (!res.saved) edit.setCheck(res.check)
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      {pictureOnly ? null : (
        <Fact stamp="workingYearCost">
          <WorkingCostFace
            draft={buffered}
            seed={seed}
            form={form}
            rootRef={faceRef}
            readOnly={readOnly}
            errors={check.fields}
            onSpending={(spending) => {
              // Cleared, with nothing else on the card answering the unit: back to the untapped month.
              const reset = spending === undefined && !periodTapped.current && edit.read().premiums === undefined
              if (reset) periodAnswered.current = false
              boxes('spending', reset ? { spending, period: 'month' } : { spending })
            }}
            onPremiums={(premiums) => boxes('premiums', { premiums })}
            onPeriod={(period) => {
              // A tap on the unit, the one already checked included (the kit reports it), answers it.
              periodTapped.current = true
              periodAnswered.current = true
              boxes('spending', { period })
            }}
            onKeep={(named) => {
              periodAnswered.current = true
              set('answer', keptForm(live(), edit.read(), named))
            }}
          />
        </Fact>
      )}
      {costOnly ? null : (
        <>
          <MoneyPicture shown={shown} aged={aged} />
          <Fact stamp="workingYearLeftOver">
            <LeftOverSeat shown={shown} seatRef={seatRef} readOnly={readOnly} onWrite={(write) => edit.patch(withLeftOverWrite(live(), edit.read(), write))} />
          </Fact>
        </>
      )}
    </ProfileDrawer>
  )
}
