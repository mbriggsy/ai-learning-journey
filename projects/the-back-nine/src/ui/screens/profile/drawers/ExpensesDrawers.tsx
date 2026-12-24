/**
 * src/ui/screens/profile/drawers/ExpensesDrawers.tsx: Expenses' Retirement expenses drawer, medical included (Act 6 ·
 * RC13b; ref 2.4; `rc-shell/form-retexp-02.png`, RightCapital's Retirement Expense drawer with its "Expense approach"). The
 * fields, words and writes are the walk's (the spend step's two faces and budget builder, the out-of-pocket step;
 * `expensesFields.ts`); the frame is `ProfileDrawer.tsx`. Every field the engine reads, and no other (D7).
 *
 * LIVING EXPENSES: "How you give your spending" picks one figure (with its unit: a monthly figure read as yearly is the
 * 12x misentry) or a budget line by line (the worksheet: category, name, dollars a month or a year, essential or extra,
 * from and through which year; add and remove rows). Gap 4's U8 gives each line how often it repeats (its years read back) and how
 * its cost changes: with prices, the same dollar amount, or up by a percent the household types (a blank or out-of-range
 * box holds the Save with words, never saved as "with prices"), with a later year's cost read back in today's dollars and,
 * on the date route, a note under a fixed or rated line with a Through year, whose last year moves with each stop tested
 * (under "Stays the same dollar amount" it also says to add a fixed payment as a loan on Net Worth; under "Goes up by"
 * only that the last year moves, since a loan's payment never rises). The switch back to one figure
 * says the first year's figure becomes every year's. The reconciliation readout sits BELOW the lines and the Add button, so a
 * figure committed on blur never moves a control above the one being pressed (insight 035); its box is the walk's.
 * With a loan entered on Net Worth, both faces name it and say to leave its payments out (gap 4's U13, R12, KTD10):
 * under the one figure's help, and under the worksheet's intro. The worksheet also lists what to leave out of its lines,
 * the same facts as the one figure's help (`spendLeaveOutFor`: a line for a cost the run adds on top counts it twice).
 * Under the spending, the spending style (the reacting-spending plan's U6, `SpendStyleSection.tsx`): keeps pace with
 * inflation, Guardrails or Floor and Ceiling, the chosen rule's settings, and on a plan with no budget the hold question.
 * The survivor's share closes the drawer. Removing a line a kept what-if names leaves that what-if refusing by name
 * (`applyBundle`'s `line-gone`, never re-aimed at another line, R21).
 *
 * MEDICAL THEY PAY THEMSELVES is one question under the spending (his sit-down's note 18; a card of its own read as a third
 * cost): a part of the one figure, or on top of a budget's lines. A Save with a spending figure and no answer is refused.
 */
import { savingForOne, stillForTwo } from '@intake/applyForOne'
import { runsOn, speaksToOne } from '../forOne'
import { passedNotes } from '../passedNotes'
import { useId, useMemo, useRef, useState, type RefObject } from 'react'
import type { BudgetLineItem, SpendEntryPeriod } from '@shared/model'
import { idsInUse } from '@shared/stableIds'
import { isRampedBudget, validateBudgetItems } from '@budget/budgetModel'
import { spendsFromFirstStop } from '@intake/laterStop'
import { budgetReadout, spendLeaveOutFor } from '@intake/budgetForm'
import { priceFrameOf } from '@intake/ownRates'
import { workLinesForRetirement } from '@intake/copyLines'
import { annualOf, periodWords, shownIn } from '@intake/entryPeriod'
import { isDateRoute } from '@intake/intakeMap'
import { periodGateTrips } from '@intake/sanity'
import { startedWorkingCost } from '@intake/workingCostStarted'
import { stateTaxBelongsInW, stateTaxCountedIn } from '@intake/workingYearQuote'
import { formatMoney } from '@intake/moneyFormat'
import { OOP_MEDICAL_TYPICAL_HOUSEHOLD } from '@intake/referenceData'
import type { ScenarioDraft } from '@store/memoryModel'
import { Button, ChoiceGroup, DrawerFields, MoneyInput, PercentInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { ProfileIcon } from '../profileIcons'
import { buildLiving, holdCrossingWords, livingFormFrom, livingSpendingStaged, oneFigureFromLines, ownLivingField, shownPeriod, spendingNowFor, stagedMedical, withLivingPeriod, type LivingApproach, type LivingField, type LivingForm } from './expensesFields'
import { openCheck, saveEdit, type SpendPeriodSetup } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { BudgetLineList, lineIdsOf } from './BudgetLines'
import { copiedWords, CopyLinesOffer, idMinter, medicalCopiedWords } from './CopyLines'
import { useSetupPeriod } from './setupPeriod'
import { Fact } from './Fact'
import { HelpList } from './HelpList'
import { ProfileDrawer } from './ProfileDrawer'
import { SpendStyleSection } from './SpendStyleSection'
import { useDrawerEdit } from './useDrawerBuffer'

const APPROACH_ITEMS = [
  { value: 'one', label: copy.profileLivingApproachOne },
  { value: 'budget', label: copy.profileLivingApproachBudget },
] as const satisfies readonly { value: LivingApproach; label: string }[]

const PERIOD_ITEMS = [
  { value: 'month', label: copy.periodMonth },
  { value: 'year', label: copy.periodYear },
] as const satisfies readonly { value: SpendEntryPeriod; label: string }[]

/** What to leave out of the spending, and what to count after all: one list for both faces (`spendLeaveOutFor`). */
function LeaveOut({ draft, face }: { readonly draft: ScenarioDraft; readonly face: 'one' | 'budget' }) {
  const { lead, items, countHere } = spendLeaveOutFor(draft, face)
  return (
    <div className="flex flex-col gap-2" data-spend-leave-out={face}>
      <HelpList lead={lead} items={items} />
      {countHere.map((line) => (
        <p key={line} className="text-label text-stone-600">
          {line}
        </p>
      ))}
    </div>
  )
}

/** The one figure on screen, by the year. */
const stagedSpendYearly = (form: LivingForm): number | undefined => (form.entered === undefined ? undefined : annualOf(form.entered, shownPeriod(form.period)))

/** The medical costs they pay themselves, under the spending (his sit-down's note 18): a part of the one figure, or on top
 *  of a budget's lines. In the spending figure's unit, with the other unit said under the box. The typical figure fills the
 *  box on a press; it is never assumed. */
function MedicalQuestion({
  draft,
  form,
  error,
  readOnly,
  headingRef,
  onCommit,
}: {
  readonly draft: ScenarioDraft
  readonly form: LivingForm
  readonly error: string | undefined
  readonly readOnly: boolean
  readonly headingRef: RefObject<HTMLHeadingElement | null>
  readonly onCommit: (oop: number | undefined) => void
}) {
  const helpId = useId()
  const budget = form.approach === 'budget'
  const month = shownPeriod(form.period) === 'month'
  const yearly = stagedMedical(form)
  const spendYearly = stagedSpendYearly(form)
  const exceeds = !budget && yearly !== undefined && spendYearly !== undefined && yearly > spendYearly
  const typical = month ? OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual / 12 : OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual
  const items = [
    ...(budget ? [copy.oopHelpOnTop] : []),
    copy.oopHelpGrowth,
    ...(draft.enteredAccounts.some((a) => a.kind === 'hsa') ? [copy.oopHelpHsa] : []),
  ]
  return (
    <Fact stamp="health.oopMedicalAnnual">
      <section className="flex flex-col gap-3" data-profile-section="medical">
        <h3 ref={headingRef} tabIndex={-1} className="text-body font-medium text-stone-900">
          {budget ? copy.oopAskOnTop : copy.oopAskInside}
        </h3>
        <DrawerFields>
          <MoneyInput
            label={month ? copy.oopLabelMonth : copy.oopLabelYear}
            describedByIds={helpId}
            description={
              yearly === undefined
                ? copy.oopBlankHelp
                : month
                  ? slots.budgetAmountIsYearly(formatMoney(yearly))
                  : slots.budgetAmountIsMonthly(formatMoney(yearly / 12))
            }
            value={form.oop}
            invalidMessage={copy.profileInvalidMoney}
            readOnly={readOnly}
            {...(error !== undefined ? { error } : {})}
            onCommit={onCommit}
          />
          {/* A grounded, below-average anchor (`referenceData.ts`), only while the box is empty. */}
          {form.oop === undefined && !readOnly ? (
            <div className="flex flex-col items-start gap-2">
              {speaksToOne(draft) ? (
                // The typical figure is a couple's, so one person is not offered it.
                <p className="text-label text-stone-600">{slots.oopHintOne(formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.federalAverageApproxAnnual))}</p>
              ) : (
                <>
                  <p className="text-label text-stone-600">
                    {slots.oopHint(formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual), formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.federalAverageApproxAnnual))}
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => onCommit(typical)}>
                    {slots.oopUseTypical(formatMoney(typical), month)}
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </DrawerFields>
        <div id={helpId}>
          <HelpList lead={copy.oopHelpLead} items={items} />
        </div>
        {exceeds ? <p className="text-label text-stone-600">{slots.oopExceedsSpend(formatMoney(yearly), formatMoney(spendYearly))}</p> : null}
      </section>
    </Fact>
  )
}

export function LivingDrawer({
  model,
  open,
  readOnly,
  leaveAsk,
  onClose,
  onClosed,
  finalFocus,
  checkAtOpen,
  startRateNow,
  oneTimeNow,
  section,
}: DrawerBodyProps & {
  /** The section a door opens at: focus lands on the medical question's heading. */
  readonly section?: 'medical'
}) {
  const draft = model.getSnapshot().draft
  const medicalHeading = useRef<HTMLHeadingElement>(null)
  const [seed] = useState<LivingForm>(() => livingFormFrom(draft))
  // Act 6 · RC14: inside the first-run stepper the spending period's provenance is the stepper's, and its unit counts as
  // answered only once tapped (`drawerSave.ts`'s header); after setup there is none (null) and the constant stands.
  const setup = useSetupPeriod()
  // A tap on the unit, already-checked month included (the kit's ChoiceGroup reports it): the walk's explicit answer.
  const [unitTapped, setUnitTapped] = useState(false)
  // THE RECEIPT IS THE PLAN AT OPEN (milestone 3's review, X2 and round 2; `drawerSave.ts`'s header): a one-figure amount
  // with no budget governing it whose draft TRIPS the period gate under the bare probe (`periodGateTrips`) can only have
  // passed that gate, so its unit counts as answered. A figure under the floor in its shown unit was never asked (6,500
  // under the untapped month saved unasked), a plan with no figure, or one a budget governs, holds no receipt, whatever
  // setup's Complete said: its next figure past the floor asks for the unit until it is tapped (96,000 under the
  // pre-checked month was $1,152,000 a year, unasked).
  const [figureCleared] = useState(() => seed.approach === 'one' && periodGateTrips(draft))
  // The figure B9 put in the box when the lines became one figure, by the year; and whether he has typed his own there. B9
  // worked it out in the unit on screen, so while it stands the unit is answered; one he types over it asks again.
  const [filled, setFilled] = useState<number | undefined>()
  const spendTyped = useRef(false)
  const fillStands = (f: LivingForm): boolean => filled !== undefined && f.approach === 'one' && f.entered !== undefined && Math.round(stagedSpendYearly(f)! * 100) === Math.round(filled * 100)
  const periodNow = (f: LivingForm): SpendPeriodSetup => {
    const answered = unitTapped || fillStands(f) || f.approach === 'budget'
    return setup === null
      ? { periodConfirmed: figureCleared, spendPeriodAnswered: answered }
      : { periodConfirmed: setup.periodConfirmed && figureCleared, spendPeriodAnswered: setup.spendPeriodAnswered || answered }
  }
  const [initial] = useState(() => {
    const atOpen = checkAtOpen === true ? openCheck(draft, ownLivingField, undefined, periodNow(seed)) : undefined
    // A hold figure a later edit elsewhere left above the spending or below the medical (KTD13: that edit is never
    // refused) is said here at open, by its field, in the words this drawer's Save refuses it with.
    const crossed = holdCrossingWords(draft)
    return crossed === undefined ? atOpen : { fields: { ...atOpen?.fields, hold: crossed }, elsewhere: atOpen?.elsewhere ?? [] }
  })
  const edit = useDrawerEdit<LivingForm, LivingField>(seed, open, initial)
  const { form, check, set } = edit
  const [attempted, setAttempted] = useState<ReadonlySet<string>>(() => new Set())
  const validation = useMemo(() => validateBudgetItems(form.lines), [form.lines])
  // The plan with the medical figure on screen: what the box under the lines and the style section read, so neither quotes a
  // figure the Save is about to replace.
  const medicalNow = stagedMedical(form)
  const staged = useMemo<ScenarioDraft>(() => ({ ...draft, health: { ...draft.health, oopMedicalAnnual: medicalNow } }), [draft, medicalNow])
  // One of the two has passed: the plan the runs read, for who is asked and what is left out, and whether this card's figures
  // are still the couple's. The figure in use until a Save is then the run's own, one person's share.
  const one = speaksToOne(draft)
  const run = runsOn(draft)
  const forTwo = stillForTwo(draft, 'retirement')
  const readout = useMemo(() => budgetReadout(forTwo ? { ...staged, annualSpendingReal: run.annualSpendingReal } : staged, form.lines, validation), [forTwo, run, staged, form.lines, validation])
  /** THE ADD'S AND THE COPY'S STABLE IDS (schema version 6): never one the plan or a staged line already holds. */
  const mintFor = (lines: readonly BudgetLineItem[]) => idMinter(new Set([...idsInUse(draft), ...lines.flatMap((it) => (it.id !== undefined ? [it.id] : []))]))
  const setLines = (lines: readonly BudgetLineItem[]) => set('lines', { lines })
  const dateRoute = isDateRoute(draft)
  const spendHelpId = useId()
  const now = spendingNowFor(draft, form)
  // The working-years card's own list, offered here on either face (his sit-down's note 30): his card may hold one figure.
  // Not while they are lines for two and this card is being made one person's.
  const half = startedWorkingCost(draft)
  const working = !dateRoute || stillForTwo(draft, 'working')
    ? undefined
    : draft.workingYearCost?.kind === 'entered'
      ? draft.workingYearCost.itemized
      : half?.lines !== undefined
        ? { lines: half.lines, medicalReal: half.medicalReal }
        : undefined
  const medicalQuestion = (
    <MedicalQuestion
      draft={draft}
      form={form}
      error={check.fields.oop}
      readOnly={readOnly}
      headingRef={medicalHeading}
      onCommit={(oop) => {
        set('oop', { oop })
        // The hold figure's refusal compares against this figure, so a new one clears it until the next Save.
        set('hold', {})
      }}
    />
  )
  const fromFirst = spendsFromFirstStop(draft)
  const windowHelp = dateRoute ? (fromFirst ? copy.budgetWindowHelpFirst : copy.budgetWindowHelp) : slots.budgetWindowHelpRetired(draft.startCalendarYear)
  // The all-retired route's year 0 is the plan's first year (`blueprintView.ts`'s `stopAnchor` places its lines the same
  // way), so each box can name its calendar year; the date route's year 0 is the retirement year the answer finds.
  const yearOf = dateRoute ? null : (offset: number) => draft.startCalendarYear + offset
  // Back to one figure from lines that repeat or change at their own rate: the figure it keeps, charged every year, said
  // on screen. Harsh for a repeat charged in year 0 or a line that stays the same dollar amount; rosy for a line rising
  // faster than prices or a repeat first charged after year 0, which the kept first-year figure leaves out (the review of
  // gap 4's line half corrected the plan readers' "harsh").
  const seedDeparts = isRampedBudget(seed.lines)
  const backToSingle = (keeps: number | undefined) =>
    keeps === undefined ? copy.budgetBackToSingleHint : `${copy.budgetBackToSingleHint} ${slots.budgetBackToSingleKeeps(formatMoney(Math.round(keeps)))}`
  // Switched to one figure: the hint names the figure in the box while it is the one B9 put there, never one he typed.
  const switchedHint = backToSingle(isRampedBudget(form.lines.length > 0 ? form.lines : seed.lines) && fillStands(form) ? filled : undefined)
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileKindLiving}
      icon={<ProfileIcon icon="living" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, savingForOne('retirement', (d) => buildLiving(d, seed, edit.read())), ownLivingField, undefined, periodNow(edit.read()))
        if (!res.saved) {
          edit.setCheck(res.check)
          setAttempted(lineIdsOf(edit.read().lines))
        } else if (unitTapped) setup?.markSpendPeriodAnswered()
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      {...(section === 'medical' ? { initialFocus: () => medicalHeading.current } : {})}
      // With nothing to save, what a Save does goes unsaid.
      note={passedNotes(draft, 'retirement').slice(0, readOnly ? 1 : undefined)}
      errors={check.elsewhere}
    >
      {dateRoute ? <p className="text-body text-stone-900">{one ? copy.livingCoversWorkingOne : fromFirst ? copy.livingCoversFirst : copy.livingCoversWorking}</p> : null}
      <ChoiceGroup<LivingApproach>
        legend={copy.profileLivingApproachLegend}
        name="living-approach"
        items={APPROACH_ITEMS}
        value={form.approach}
        disabled={readOnly}
        onValueChange={(approach) => {
          const held = edit.read()
          if (approach === 'one' && held.approach === 'budget' && seed.approach === 'budget' && !spendTyped.current) {
            // What the lines come to now, or a blank box while a line is unfinished.
            const entered = oneFigureFromLines(seed, held)
            setFilled(entered === undefined ? undefined : annualOf(entered, shownPeriod(held.period)))
            set('lines', { approach, entered })
          } else set('lines', { approach })
          // The amount's refusal belongs to the face that drew it: the worksheet never shows "tap Each month…" (milestone
          // 3's review, round 2). The next Save checks again. So does the hold figure's: the question is the one-figure
          // face's alone (R8), so its refusal goes with the face that drew it.
          set('amount', {})
          set('hold', {})
        }}
        {...(seed.approach === 'budget' && form.approach === 'one' ? { description: switchedHint } : {})}
      />
      {working !== undefined && !readOnly ? (
        <CopyLinesOffer
          label={copy.livingCopyFromWorking}
          held={form.lines.length}
          listed={form.approach === 'budget'}
          onCopy={() => {
            const held = edit.read()
            const lines = workLinesForRetirement(working, mintFor(held.lines))
            const said = {
              lines: copiedWords(lines.length, [], [
                ...(seed.approach === 'one' && held.entered !== undefined ? [copy.livingCopyReplacesFigure] : []),
                copy.livingCopiedAllEssential,
                // Under the state they were given in, or today's: a move since then leaves the old tax in the lines.
                ...((draft.workingYearCost !== undefined && stateTaxCountedIn(draft.workingYearCost)) || stateTaxBelongsInW(draft) ? [copy.livingSpendNowTax] : []),
              ]),
              // Both choices show the medical box, so this stays with it.
              always: working.medicalReal === undefined ? [] : [medicalCopiedWords(working.medicalReal, stagedMedical(held))],
            }
            set('lines', { approach: 'budget', lines })
            // Box to box, in this card's own unit; the other refusals go with the face or the figure they were about.
            if (working.medicalReal !== undefined) set('oop', { oop: shownIn(working.medicalReal, shownPeriod(held.period)) })
            set('amount', {})
            set('hold', {})
            return said
          }}
        />
      ) : null}
      {form.approach === 'one' ? (
        <Fact stamp="annualSpendingReal spendEntryPeriod">
          <DrawerFields>
            <MoneyInput
              label={copy.spendLabel}
              describedByIds={spendHelpId}
              description={periodWords(stagedSpendYearly(form), shownPeriod(form.period))}
              value={form.entered}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              {...(check.fields.amount !== undefined ? { error: check.fields.amount } : {})}
              onCommit={(entered) => {
                spendTyped.current = true
                set('amount', { entered })
              }}
            />
            <ChoiceGroup<SpendEntryPeriod>
              legend={copy.periodLegend}
              name="living-period"
              items={PERIOD_ITEMS}
              value={form.period ?? null}
              disabled={readOnly}
              onValueChange={(period) => {
                setUnitTapped(true)
                const held = edit.read()
                const moved = withLivingPeriod(seed, held, period)
                // Nobody typed B9's own figure, so its money stays and its digits move.
                set('amount', filled !== undefined && fillStands(held) ? { ...moved, entered: shownIn(filled, period) } : moved)
              }}
            />
          </DrawerFields>
          {/* What they spend now, from the working-years card, offered here (his sit-down's note 20). Always drawn where it
              can be read, so filling the box by hand moves nothing under the press that commits it (insight 035). */}
          {now !== null ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-living-now="">
              <p className="text-body text-stone-900 tabular-nums">{slots.livingSpendNow(formatMoney(now.entered), now.period === 'month')}</p>
              {readOnly ? null : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    spendTyped.current = true
                    // The offer names its unit, so it answers the unit's question too.
                    setUnitTapped(true)
                    set('amount', now)
                  }}
                >
                  {copy.livingSameAsNow}
                </Button>
              )}
              {stateTaxBelongsInW(draft) ? <p className="basis-full text-label text-stone-600">{copy.livingSpendNowTax}</p> : null}
            </div>
          ) : null}
          {/* Under both boxes and across the drawer, never inside the box's own column (his sit-down's note 15). */}
          <div id={spendHelpId} className="flex flex-col gap-3">
            <p className="text-label text-stone-600">{one ? copy.spendCountOne : copy.spendCount}</p>
            <LeaveOut draft={run} face="one" />
          </div>
          {medicalQuestion}
        </Fact>
      ) : (
        <Fact stamp="budget annualSpendingReal">
          <section className="flex flex-col gap-4" aria-label={copy.profileLivingBudgetHeading} data-budget-worksheet="">
            <h3 className="text-body font-medium text-stone-900">{copy.profileLivingBudgetHeading}</h3>
            <p className="text-label text-stone-600">{copy.budgetSheetIntro}</p>
            <LeaveOut draft={run} face="budget" />
            {form.lines.length === 0 && seed.approach === 'budget' && seedDeparts ? (
              // Every line removed over a budget whose lines repeat or change at their own rate: the Save goes back to one
              // figure, the same as the switch above, so it says the same (the review of gap 4's line half; insight 180).
              <p className="text-label text-stone-600" data-budget-back-to-single="">
                {backToSingle(draft.annualSpendingReal)}
              </p>
            ) : null}
            <BudgetLineList
              lines={form.lines}
              validation={validation}
              attempted={attempted}
              readOnly={readOnly}
              years={{ windowHelp, yearOf, startCalendarYear: draft.startCalendarYear, frame: priceFrameOf(draft), dateRoute }}
              mintId={mintFor(form.lines)}
              onChange={setLines}
            />
            {medicalQuestion}
            {/* The amount box is not drawn on this face, so a refusal on the spending figure (a $0 year-0 total) shows here,
                beside the worksheet's own (milestone 3's review, X10): never a refused Save with nothing on screen. */}
            {(check.fields.lines ?? check.fields.amount) !== undefined ? (
              <p role="alert" className="text-label text-stone-900" data-budget-refused="">
                {check.fields.lines ?? check.fields.amount}
              </p>
            ) : null}
            <div role="status" className="flex flex-col gap-1 rounded-card bg-stone-100 p-4" data-budget-readout="">
              {readout.map((line, i) => (
                <p key={i} className={line.muted ? 'text-label text-stone-600' : 'text-body text-stone-900 tabular-nums'}>
                  {line.text}
                </p>
              ))}
            </div>
          </section>
        </Fact>
      )}
      <SpendStyleSection
        draft={runsOn(staged)}
        form={form}
        fields={check.fields}
        readOnly={readOnly}
        set={set}
        // This year's share is the SAVED spending's: with a spending edit staged it is held back, and the section prints
        // its no-figure forms until the Save's answer lands (U11's H1). So is one worked out on one person's share of the
        // couple's figures on screen.
        {...(startRateNow !== undefined && !forTwo && !livingSpendingStaged(seed, form) ? { startRateNow } : {})}
        {...(oneTimeNow !== undefined ? { oneTimeNow } : {})}
      />
      {/* One person has no share to step down to. The one saved stays: until this card is saved again the run uses it. */}
      {one ? null : (
        <Fact stamp="survivorSpendingRatio">
          <section className="flex flex-col gap-2 border-t border-stone-300 pt-6">
            <h3 className="text-body font-medium text-stone-900">{copy.profileLivingSurvivorHeading}</h3>
            <PercentInput
              label={copy.assumptionSurvivorRatioLabel}
              description={copy.assumptionSurvivorRatioHelp}
              value={form.survivor}
              invalidMessage={copy.profileInvalidPercent}
              readOnly={readOnly}
              {...(check.fields.survivor !== undefined ? { error: check.fields.survivor } : {})}
              onCommit={(survivor) => set('survivor', { survivor })}
            />
          </section>
        </Fact>
      )}
    </ProfileDrawer>
  )
}

