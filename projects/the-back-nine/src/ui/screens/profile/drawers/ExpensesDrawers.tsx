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
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import { BUDGET_CATEGORIES, type BudgetCategory, type BudgetLineItem, type SpendEntryPeriod } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { validateBudgetItems, type BudgetItemError } from '@budget/budgetModel'
import {
  BUDGET_ERROR_COPY,
  budgetReadout,
  freshLine,
  lineAmountShown,
  lineAmountWords,
  lineChangeOf,
  lineErrorSlot,
  linePeriodOf,
  nextLinePeriod,
  rateReadBack,
  repeatReadBack,
  spendLeaveOutFor,
  withLineAmount,
  withLineChange,
  withLinePeriod,
  withLineRepeat,
  type LineChange,
  type LineErrorSlot,
} from '@intake/budgetForm'
import { CATEGORY_LABEL_KEYS, lineDisplayName } from '@intake/budgetLines'
import { isDateRoute } from '@intake/intakeMap'
import { periodGateTrips } from '@intake/sanity'
import { stateTaxBelongsInW } from '@intake/workingYearQuote'
import { formatMoney, snapPercentToShown } from '@intake/moneyFormat'
import { OOP_MEDICAL_TYPICAL_HOUSEHOLD } from '@intake/referenceData'
import type { ScenarioDraft } from '@store/memoryModel'
import { Button, ChoiceGroup, DrawerFields, MoneyInput, PercentInput, Select, TextInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { ProfileIcon } from '../profileIcons'
import { buildLiving, holdCrossingWords, livingFormFrom, livingSpendingStaged, ownLivingField, shownPeriod, spendingNowFor, stagedMedical, withLivingPeriod, type LivingApproach, type LivingField, type LivingForm } from './expensesFields'
import { openCheck, saveEdit, type SpendPeriodSetup } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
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

const TIER_ITEMS = [
  { value: 'essentials', label: copy.budgetTierEssentials },
  { value: 'discretionary', label: copy.budgetTierDiscretionary },
] as const satisfies readonly { value: BudgetLineItem['tier']; label: string }[]

const CATEGORY_ITEMS: readonly { value: BudgetCategory; label: string }[] = BUDGET_CATEGORIES.map((c) => ({ value: c, label: copy[CATEGORY_LABEL_KEYS[c]] }))

/** How a line's cost changes (gap 4's U8, KTD4): every choice on screen at once, never hidden in a menu, because the
 *  wrong one is a costly misreading (a rate read as "on top of prices" is the rosy side). */
const CHANGE_ITEMS = [
  { value: 'prices', label: copy.budgetChangePrices },
  { value: 'same', label: copy.budgetChangeSame },
  { value: 'rate', label: copy.budgetChangeRate },
] as const satisfies readonly { value: LineChange; label: string }[]

/** A line that leaves any of the four folded defaults (his sit-down's note 28): a first year past year 0 (a blank one is
 *  NaN, so its refusal is never folded away), a last year, a repeat, or a cost that doesn't simply go up with prices. */
export const lineLeavesDefaults = (item: BudgetLineItem): boolean =>
  item.startYear !== 0 || item.endYear !== undefined || item.everyYears !== undefined || item.growthRate !== undefined

/** One worksheet row: its own errors once touched (or after a refused Save), the walk's line words. Gap 4's U8 adds the
 *  line's repeat and how its cost changes, each read back in the household's own numbers. */
function LineRow({
  item,
  n,
  errors,
  attempted,
  readOnly,
  windowHelp,
  yearOf,
  startCalendarYear,
  dateRoute,
  onChange,
  onRemove,
}: {
  readonly item: BudgetLineItem
  readonly n: number
  readonly errors: readonly BudgetItemError[]
  /** A Save the worksheet refused: every line error shows, the rate box's blank one included. */
  readonly attempted: boolean
  readonly readOnly: boolean
  readonly windowHelp: string
  /** The calendar year a count of years lands on, where year 0 has one (the all-retired route: the plan's first year);
   *  null on the date route, whose year 0 is the first retirement year the answer finds. */
  readonly yearOf: ((offset: number) => number) | null
  /** The plan's first year: a rate grows from it on both routes (KTD4), so the rate's read-back names a year after it. */
  readonly startCalendarYear: number
  readonly dateRoute: boolean
  readonly onChange: (next: BudgetLineItem) => void
  readonly onRemove: () => void
}) {
  const errorFor = (slot: LineErrorSlot) => errors.find((e) => lineErrorSlot(e) === slot)
  const amountError = errorFor('amount')
  const windowError = errorFor('window')
  const repeatError = errorFor('repeat')
  const change = lineChangeOf(item)
  const rateId = useId()
  const readBackId = useId()
  const endNoteId = useId()
  // The box's own blank refusal waits for the household to leave the box (or a refused Save): picking "Goes up by" moves
  // focus into the empty box, and words under it before a keystroke would scold a choice just made (silent while typing,
  // checked on leave).
  const [rateLeft, setRateLeft] = useState(false)
  const rateError = errorFor('rate') !== undefined && (rateLeft || attempted) ? errorFor('rate') : undefined
  // The percent this row last held, so "Stays the same" and back keeps what was typed (a figure is never re-asked).
  const lastRate = useRef(change === 'rate' && Number.isFinite(item.growthRate) ? item.growthRate : undefined)
  // The period this row was typed in before it repeated, so a repeat typed and cleared gives it back.
  const periodBeforeRepeat = useRef<SpendEntryPeriod>(linePeriodOf(item))
  const [focusRate, setFocusRate] = useState(false)
  useEffect(() => {
    if (!focusRate) return
    setFocusRate(false)
    document.getElementById(rateId)?.focus()
  }, [focusRate, rateId])
  // Note 28: the four boxes fold behind "More options" while the line keeps every default. One way only: once shown they
  // stay until the drawer closes, since Save moves focus to a box holding text it refused, which a fold could hide.
  const fromId = useId()
  const leaves = lineLeavesDefaults(item)
  const [unfolded, setUnfolded] = useState(leaves)
  useEffect(() => {
    if (leaves && !unfolded) setUnfolded(true)
  }, [leaves, unfolded])
  const [focusFrom, setFocusFrom] = useState(false)
  useEffect(() => {
    if (!focusFrom) return
    setFocusFrom(false)
    document.getElementById(fromId)?.focus()
  }, [focusFrom, fromId])
  const folded = !unfolded && !leaves
  /** "That's 2028." under a From or Through box holding a count (never under a blank one). */
  const yearLine = (offset: number | undefined) =>
    yearOf !== null && offset !== undefined && Number.isFinite(offset) ? { description: slots.budgetWindowYearIs(yearOf(offset)) } : {}
  const repeatWords = repeatReadBack(item, yearOf) ?? (item.everyYears === undefined ? copy.budgetRepeatBlankHelp : undefined)
  const rateWords = rateReadBack(item, startCalendarYear)
  // A fixed or rated line with a last year, on the date route: its years count from each stop tested (KTD1's stopgap).
  const endNote = dateRoute && change !== 'prices' && item.endYear !== undefined
  return (
    // A little less room around and between the columns on a wide drawer, so "Each month" and "Each year" sit side by side.
    <li className="flex flex-col gap-4 rounded-card border border-stone-300 p-4 wide:p-3" data-budget-line={item.id ?? n}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-body font-medium text-stone-900">{slots.profileBudgetLineOf(n)}</p>
        {readOnly ? null : (
          <Button variant="neutral" size="sm" aria-label={slots.budgetRemoveLine(lineDisplayName(item))} onClick={onRemove}>
            {copy.profileBudgetRemove}
          </Button>
        )}
      </div>
      <DrawerFields className="wide:gap-x-4">
        <Select<BudgetCategory>
          label={copy.budgetCatLabel}
          items={CATEGORY_ITEMS}
          value={item.category}
          disabled={readOnly}
          onValueChange={(category) => onChange({ ...item, category })}
        />
        <TextInput label={copy.budgetLineLabelLabel} value={item.label} readOnly={readOnly} onCommit={(label) => onChange({ ...item, label: label ?? '' })} />
        <MoneyInput
          label={item.everyYears !== undefined ? copy.budgetAmountLabelEach : linePeriodOf(item) === 'month' ? copy.budgetAmountLabelMonth : copy.budgetAmountLabel}
          // Always one line, before and after a figure, so committing one on blur never moves what is under it (insight 035).
          description={lineAmountWords(item)}
          value={lineAmountShown(item)}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          {...(amountError !== undefined ? { error: copy[BUDGET_ERROR_COPY[amountError.kind]] } : {})}
          onCommit={(v) => onChange(withLineAmount(item, v))}
        />
        {item.everyYears === undefined ? (
          <ChoiceGroup<SpendEntryPeriod>
            legend={copy.periodLegend}
            name={`budget-period-${item.id ?? n}`}
            items={PERIOD_ITEMS}
            value={linePeriodOf(item)}
            disabled={readOnly}
            onValueChange={(period) => {
              // A press on the choice already checked is reported too (the kit's): it changes nothing.
              if (period !== linePeriodOf(item)) onChange(withLinePeriod(item, period))
            }}
          />
        ) : (
          // A repeat's amount is one occurrence's, so there is no month to pick. The same height as the choice it replaces,
          // so typing a repeat moves nothing below it on the phone's one column (insight 035).
          <div data-budget-each-time="">
            <p className="mb-2 text-body text-stone-900">{copy.periodLegend}</p>
            <p className="flex h-10.5 items-center text-body text-stone-600">{copy.budgetAmountEachTime}</p>
          </div>
        )}
        <ChoiceGroup<BudgetLineItem['tier']>
          className="wide:col-span-2"
          legend={copy.budgetTierLegend}
          name={`budget-tier-${item.id ?? n}`}
          items={TIER_ITEMS}
          value={item.tier}
          disabled={readOnly}
          onValueChange={(tier) => onChange({ ...item, tier })}
        />
        {folded ? (
          <div className="wide:col-span-2">
            <Button
              variant="neutral"
              size="sm"
              aria-label={slots.budgetMoreOptionsFor(lineDisplayName(item))}
              data-budget-more-options=""
              onClick={() => {
                setUnfolded(true)
                setFocusFrom(true)
              }}
            >
              {copy.budgetMoreOptions}
            </Button>
          </div>
        ) : (
          <>
        <WholeInput
          id={fromId}
          label={copy.budgetWindowFromLabel}
          value={Number.isFinite(item.startYear) ? item.startYear : undefined}
          invalidMessage={copy.profileInvalidYearOffset}
          readOnly={readOnly}
          {...yearLine(item.startYear)}
          {...(windowError !== undefined ? { error: copy[BUDGET_ERROR_COPY[windowError.kind]] } : {})}
          onCommit={(start) => onChange({ ...item, startYear: start ?? Number.NaN })}
        />
        <WholeInput
          label={copy.budgetWindowThroughLabel}
          value={item.endYear}
          invalidMessage={copy.profileInvalidYearOffset}
          readOnly={readOnly}
          {...yearLine(item.endYear)}
          onCommit={(end) => {
            // ABSENT (never an undefined-valued key) is the lifelong encoding (DND 009).
            const { endYear: _dropped, ...rest } = item
            onChange(end === undefined ? rest : { ...rest, endYear: end })
          }}
        />
        <WholeInput
          label={copy.budgetRepeatLabel}
          suffix={copy.budgetRepeatUnit}
          value={item.everyYears}
          invalidMessage={copy.profileInvalidYearOffset}
          readOnly={readOnly}
          {...(repeatWords !== undefined ? { description: repeatWords } : {})}
          {...(repeatError !== undefined ? { error: copy[BUDGET_ERROR_COPY[repeatError.kind]] } : {})}
          onCommit={(every) => {
            if (item.everyYears === undefined) periodBeforeRepeat.current = linePeriodOf(item)
            onChange(withLineRepeat(item, every, periodBeforeRepeat.current))
          }}
        />
        <div className="flex min-w-0 flex-col gap-3">
          <ChoiceGroup<LineChange>
            legend={copy.budgetChangeLegend}
            name={`budget-change-${item.id ?? n}`}
            items={CHANGE_ITEMS}
            value={change}
            vertical
            disabled={readOnly}
            {...(rateWords !== null || endNote
              ? { describedByIds: [rateWords !== null ? readBackId : null, endNote ? endNoteId : null].filter(Boolean).join(' ') }
              : {})}
            onValueChange={(next) => {
              if (next === change) return
              if (change === 'rate' && Number.isFinite(item.growthRate)) lastRate.current = item.growthRate
              onChange(withLineChange(item, next, lastRate.current))
              if (next === 'rate') setFocusRate(true)
            }}
          />
          {change === 'rate' ? (
            <div onBlur={() => setRateLeft(true)}>
              <PercentInput
                id={rateId}
                label={copy.budgetRateLabel}
                value={item.growthRate !== undefined && Number.isFinite(item.growthRate) ? item.growthRate : undefined}
                invalidMessage={copy.profileInvalidPercent}
                readOnly={readOnly}
                {...(rateError !== undefined ? { error: copy[BUDGET_ERROR_COPY[rateError.kind]] } : {})}
                // A cleared box is NaN, never "with prices" (insight 059): the line's own rule holds the Save with words. A
                // typed rate is stored at the grain the box shows, so the rule judges the figure on screen (leftover (e));
                // one that shows as 0% is NaN too, never 0, which is "stays the same dollar amount" (`lineChangeOf`).
                onCommit={(rate) => {
                  const shown = rate === undefined ? Number.NaN : snapPercentToShown(rate)
                  onChange({ ...item, growthRate: shown === 0 && rate! > 0 ? Number.NaN : shown })
                }}
              />
            </div>
          ) : null}
        </div>
          </>
        )}
      </DrawerFields>
      {/* The two long sentences run the row's full width, under the grid (two lines, never a narrow column of five). */}
      {rateWords !== null ? (
        <p id={readBackId} className="text-label text-stone-600 tabular-nums" data-budget-rate-readback="">
          {rateWords}
        </p>
      ) : null}
      {endNote ? (
        <p id={endNoteId} className="text-label text-stone-600" data-budget-end-note="">
          {change === 'rate' ? copy.budgetDateRouteEndNoteRate : copy.budgetDateRouteEndNote}
        </p>
      ) : null}
      {folded ? null : <p className="text-label text-stone-600">{windowHelp}</p>}
    </li>
  )
}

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
  const spendYearly = form.entered === undefined ? undefined : month ? form.entered * 12 : form.entered
  const exceeds = !budget && yearly !== undefined && spendYearly !== undefined && yearly > spendYearly
  const typical = month ? OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual / 12 : OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual
  const items = [
    ...(budget ? [copy.oopHelpOnTop] : []),
    copy.oopHelpGrowth,
    ...(draft.enteredAccounts.some((a) => a.kind === 'hsa') ? [copy.oopHelpHsa] : []),
    copy.oopHelpSurvivor,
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
              <p className="text-label text-stone-600">
                {slots.oopHint(formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.annual), formatMoney(OOP_MEDICAL_TYPICAL_HOUSEHOLD.federalAverageApproxAnnual))}
              </p>
              <Button variant="secondary" size="sm" onClick={() => onCommit(typical)}>
                {slots.oopUseTypical(formatMoney(typical), month)}
              </Button>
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
  const periodNow = (approach: LivingApproach): SpendPeriodSetup =>
    setup === null
      ? { periodConfirmed: figureCleared, spendPeriodAnswered: unitTapped || approach === 'budget' }
      : { periodConfirmed: setup.periodConfirmed && figureCleared, spendPeriodAnswered: setup.spendPeriodAnswered || unitTapped || approach === 'budget' }
  const [initial] = useState(() => {
    const atOpen = checkAtOpen === true ? openCheck(draft, ownLivingField, undefined, periodNow(seed.approach)) : undefined
    // A hold figure a later edit elsewhere left above the spending or below the medical (KTD13: that edit is never
    // refused) is said here at open, by its field, in the words this drawer's Save refuses it with.
    const crossed = holdCrossingWords(draft)
    return crossed === undefined ? atOpen : { fields: { ...atOpen?.fields, hold: crossed }, elsewhere: atOpen?.elsewhere ?? [] }
  })
  const edit = useDrawerEdit<LivingForm, LivingField>(seed, open, initial)
  const { form, check, set } = edit
  // A line's errors show once it was edited, or after a Save the worksheet refused (silent while typing, checked on leave).
  const [touchedLines, setTouchedLines] = useState<ReadonlySet<string>>(() => new Set())
  const [attempted, setAttempted] = useState(false)
  const validation = useMemo(() => validateBudgetItems(form.lines), [form.lines])
  // The plan with the medical figure on screen: what the box under the lines and the style section read, so neither quotes a
  // figure the Save is about to replace.
  const medicalNow = stagedMedical(form)
  const staged = useMemo<ScenarioDraft>(() => ({ ...draft, health: { ...draft.health, oopMedicalAnnual: medicalNow } }), [draft, medicalNow])
  const readout = useMemo(() => budgetReadout(staged, form.lines, validation), [staged, form.lines, validation])
  const lineKey = (it: BudgetLineItem, i: number): string => it.id ?? `row-${i}`
  const setLines = (lines: readonly BudgetLineItem[]) => set('lines', { lines })
  const dateRoute = isDateRoute(draft)
  const spendHelpId = useId()
  const now = spendingNowFor(draft, form)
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
  const windowHelp = dateRoute ? copy.budgetWindowHelp : slots.budgetWindowHelpRetired(draft.startCalendarYear)
  // The all-retired route's year 0 is the plan's first year (`blueprintView.ts`'s `stopAnchor` places its lines the same
  // way), so each box can name its calendar year; the date route's year 0 is the retirement year the answer finds.
  const yearOf = dateRoute ? null : (offset: number) => draft.startCalendarYear + offset
  // Back to one figure from lines that repeat or change at their own rate: the figure it keeps, charged every year, said
  // on screen. Harsh for a repeat charged in year 0 or a line that stays the same dollar amount; rosy for a line rising
  // faster than prices or a repeat first charged after year 0, which the kept first-year figure leaves out (the review of
  // gap 4's line half corrected the plan readers' "harsh").
  const seedDeparts = seed.lines.some((l) => l.everyYears !== undefined || l.growthRate !== undefined)
  const backToSingleHint =
    seedDeparts && draft.annualSpendingReal !== undefined
      ? `${copy.budgetBackToSingleHint} ${slots.budgetBackToSingleKeeps(formatMoney(Math.round(draft.annualSpendingReal)))}`
      : copy.budgetBackToSingleHint
  return (
    <ProfileDrawer
      open={open}
      title={copy.profileKindLiving}
      icon={<ProfileIcon icon="living" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildLiving(d, seed, edit.read()), ownLivingField, undefined, periodNow(edit.read().approach))
        if (!res.saved) {
          edit.setCheck(res.check)
          setAttempted(true)
        } else if (unitTapped) setup?.markSpendPeriodAnswered()
        return res.saved
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      {...(section === 'medical' ? { initialFocus: () => medicalHeading.current } : {})}
      errors={check.elsewhere}
    >
      {dateRoute ? <p className="text-body text-stone-900">{copy.livingCoversWorking}</p> : null}
      <ChoiceGroup<LivingApproach>
        legend={copy.profileLivingApproachLegend}
        name="living-approach"
        items={APPROACH_ITEMS}
        value={form.approach}
        disabled={readOnly}
        onValueChange={(approach) => {
          set('lines', { approach })
          // The amount's refusal belongs to the face that drew it: the worksheet never shows "tap Each month…" (milestone
          // 3's review, round 2). The next Save checks again. So does the hold figure's: the question is the one-figure
          // face's alone (R8), so its refusal goes with the face that drew it.
          set('amount', {})
          set('hold', {})
        }}
        {...(seed.approach === 'budget' && form.approach === 'one' ? { description: backToSingleHint } : {})}
      />
      {form.approach === 'one' ? (
        <Fact stamp="annualSpendingReal spendEntryPeriod">
          <DrawerFields>
            <MoneyInput
              label={copy.spendLabel}
              describedByIds={spendHelpId}
              value={form.entered}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              {...(check.fields.amount !== undefined ? { error: check.fields.amount } : {})}
              onCommit={(entered) => set('amount', { entered })}
            />
            <ChoiceGroup<SpendEntryPeriod>
              legend={copy.periodLegend}
              name="living-period"
              items={PERIOD_ITEMS}
              value={form.period ?? null}
              disabled={readOnly}
              onValueChange={(period) => {
                setUnitTapped(true)
                set('amount', withLivingPeriod(seed, edit.read(), period))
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
            <p className="text-label text-stone-600">{copy.spendCount}</p>
            <LeaveOut draft={draft} face="one" />
          </div>
          {medicalQuestion}
        </Fact>
      ) : (
        <Fact stamp="budget annualSpendingReal">
          <section className="flex flex-col gap-4" aria-label={copy.profileLivingBudgetHeading} data-budget-worksheet="">
            <h3 className="text-body font-medium text-stone-900">{copy.profileLivingBudgetHeading}</h3>
            <p className="text-label text-stone-600">{copy.budgetSheetIntro}</p>
            <LeaveOut draft={draft} face="budget" />
            {form.lines.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {form.lines.map((item, i) => {
                  const key = lineKey(item, i)
                  const shown = attempted || touchedLines.has(key) ? validation.errors.filter((e) => e.index === i) : []
                  return (
                    <LineRow
                      key={key}
                      item={item}
                      n={i + 1}
                      errors={shown}
                      attempted={attempted}
                      readOnly={readOnly}
                      windowHelp={windowHelp}
                      yearOf={yearOf}
                      startCalendarYear={draft.startCalendarYear}
                      dateRoute={dateRoute}
                      onChange={(next) => {
                        setTouchedLines((t) => new Set([...t, key]))
                        setLines(form.lines.map((it, j) => (j === i ? next : it)))
                      }}
                      onRemove={() => setLines(form.lines.filter((_, j) => j !== i))}
                    />
                  )
                })}
              </ul>
            ) : seed.approach === 'budget' && seedDeparts ? (
              // Every line removed over a budget whose lines repeat or change at their own rate: the Save goes back to one
              // figure, the same as the switch above, so it says the same (the review of gap 4's line half; insight 180).
              <p className="text-label text-stone-600" data-budget-back-to-single="">
                {backToSingleHint}
              </p>
            ) : null}
            {readOnly ? null : (
              <div>
                <Button
                  variant={form.lines.length === 0 ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    // THE ADD'S STABLE ID (schema version 6): never one the plan or a staged line already holds.
                    const taken = idsInUse(draft)
                    for (const it of form.lines) if (it.id !== undefined) taken.add(it.id)
                    setLines([...form.lines, freshLine(freshStableId(taken), nextLinePeriod(form.lines))])
                  }}
                >
                  {copy.budgetAddLine}
                </Button>
              </div>
            )}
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
        draft={staged}
        form={form}
        fields={check.fields}
        readOnly={readOnly}
        set={set}
        // This year's share is the SAVED spending's: with a spending edit staged it is held back, and the section prints
        // its no-figure forms until the Save's answer lands (U11's H1).
        {...(startRateNow !== undefined && !livingSpendingStaged(seed, form) ? { startRateNow } : {})}
      />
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
    </ProfileDrawer>
  )
}

