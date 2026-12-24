/**
 * src/ui/screens/profile/drawers/BudgetLines.tsx: a list of spending lines, shared by both expense cards (his sit-down's
 * notes 30 and 34): Retirement expenses' budget and Expenses while you work's own list. One row, one list, one Add button,
 * so a basic one card has can't go missing on its twin (the entry-screens audit, 2026-12-21).
 *
 * A FILLED LINE IS ONE ROW (note 34: ten open lines were nine laptop screens): its name, its amount, Edit and Delete. Open:
 * a line just added, one being edited, and any line in error, so a refusal is never folded away. Adding a line closes the
 * finished ones and puts focus in its first box. A box holding text it could not read (`data-typed-refused`) keeps its row
 * open, since Save moves focus to that box.
 *
 * THE LINES' OWN TOTAL sits right under "Add a line" and is always one line, so a figure committed on blur moves nothing
 * under the press that caused it (insight 035).
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BUDGET_CATEGORIES, type BudgetCategory, type BudgetLineItem, type SpendEntryPeriod } from '@shared/model'
import { WINDOW_YEARS_MAX, type BudgetItemError, type BudgetValidation } from '@budget/budgetModel'
import {
  foldedLineAmount,
  foldedLineNotes,
  freshLine,
  lineAmountShown,
  lineAmountWords,
  lineChangeOf,
  lineErrorSlot,
  lineErrorWords,
  linePeriodOf,
  linesTotalWords,
  nextLinePeriod,
  rateReadBack,
  repeatReadBack,
  withLineAmount,
  withLineChange,
  withLinePeriod,
  withLineRepeat,
  type LineChange,
  type LineErrorSlot,
} from '@intake/budgetForm'
import type { PriceShift } from '@engine/priceIndex'
import { CATEGORY_LABEL_KEYS, lineDisplayName } from '@intake/budgetLines'
import { snapPercentToShown } from '@intake/moneyFormat'
import { Button, ChoiceGroup, DrawerFields, MoneyInput, PercentInput, Select, TextInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'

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

/** One row: its own errors once touched (or after a refused Save), the walk's line words. Gap 4's U8 adds the line's repeat
 *  and how its cost changes, each read back in the household's own numbers. `plain` (the working-years card, note 30) leaves
 *  out the kind and the four boxes: the engine charges every working year the same total, so neither would do anything (D7).
 *  Closed (note 34), it is one line: the name, the amount in its unit, Edit and Delete. */
function LineRow({
  item,
  n,
  errors,
  attempted,
  readOnly,
  plain,
  open,
  onOpen,
  onDone,
  windowHelp,
  yearOf,
  startCalendarYear,
  frame,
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
  readonly plain: boolean
  readonly open: boolean
  readonly onOpen: () => void
  /** "Done": the row closes unless a box in it still holds text it could not read, or the line is in error. */
  readonly onDone: () => void
  readonly windowHelp: string
  /** The calendar year a count of years lands on, where year 0 has one (the all-retired route: the plan's first year);
   *  null on the date route, whose year 0 is the first retirement year the answer finds. */
  readonly yearOf: ((offset: number) => number) | null
  /** The plan's first year: a rate grows from it on both routes (KTD4), so the rate's read-back names a year after it. */
  readonly startCalendarYear: number
  /** The plan's own price frame, for the rate's read-back. */
  readonly frame: PriceShift
  readonly dateRoute: boolean
  readonly onChange: (next: BudgetLineItem) => void
  readonly onRemove: () => void
}) {
  const errorFor = (slot: LineErrorSlot) => errors.find((e) => lineErrorSlot(e) === slot)
  const amountError = errorFor('amount')
  const windowError = errorFor('window')
  const endError = errorFor('windowEnd')
  const words = (e: BudgetItemError) => lineErrorWords(e.kind, yearOf?.(0) ?? null)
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
    yearOf !== null && offset !== undefined && Number.isFinite(offset) && offset <= WINDOW_YEARS_MAX ? { description: slots.budgetWindowYearIs(yearOf(offset)) } : {}
  const repeatWords = repeatReadBack(item, yearOf) ?? (item.everyYears === undefined ? copy.budgetRepeatBlankHelp : undefined)
  const rateWords = rateReadBack(item, startCalendarYear, frame)
  // A fixed or rated line with a last year, on the date route: its years count from each stop tested (KTD1's stopgap).
  const endNote = dateRoute && change !== 'prices' && item.endYear !== undefined
  const name = lineDisplayName(item)
  if (!open) {
    const later = plain ? [] : foldedLineNotes(item, yearOf)
    return (
      <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border border-stone-300 px-4 py-2 wide:px-3" data-budget-line={item.id ?? n} data-line-folded="">
        <div className="min-w-0 flex-1 basis-48">
          {/* The amounts stand in one column, so the list checks against a spreadsheet. */}
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-body text-stone-900">
            <span className="font-medium">{name}</span>
            <span className="flex items-baseline gap-x-3 tabular-nums">
              {foldedLineAmount(item)}
              {/* Beside the amount, in a column of its own: which ones they'd cut in a bad year reads down the list. */}
              {plain ? null : (
                <span className="min-w-16 text-label text-stone-600" data-line-kind="">
                  {item.tier === 'essentials' ? copy.budgetTierEssentials : copy.budgetTierDiscretionary}
                </span>
              )}
            </span>
          </p>
          {later.length > 0 ? <p className="text-label text-stone-600 tabular-nums">{later.join(' ')}</p> : null}
        </div>
        <div className="flex gap-2">
          <Button variant="neutral" size="sm" aria-label={slots.budgetEditLine(name)} data-line-edit="" onClick={onOpen}>
            {copy.budgetLineEdit}
          </Button>
          <Button variant="neutral" size="sm" aria-label={slots.budgetRemoveLine(name)} onClick={onRemove}>
            {copy.profileBudgetRemove}
          </Button>
        </div>
      </li>
    )
  }
  return (
    // A little less room around and between the columns on a wide drawer, so "Each month" and "Each year" sit side by side.
    <li className="flex flex-col gap-4 rounded-card border border-stone-300 p-4 wide:p-3" data-budget-line={item.id ?? n}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-body font-medium text-stone-900">{slots.profileBudgetLineOf(n)}</p>
        {readOnly ? null : (
          <div className="flex gap-2">
            <Button variant="neutral" size="sm" aria-label={slots.budgetDoneWithLine(name)} data-line-done="" onClick={onDone}>
              {copy.budgetLineDone}
            </Button>
            <Button variant="neutral" size="sm" aria-label={slots.budgetRemoveLine(name)} onClick={onRemove}>
              {copy.profileBudgetRemove}
            </Button>
          </div>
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
          {...(amountError !== undefined ? { error: words(amountError) } : {})}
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
        {plain ? null : (
          <>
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
          {...(windowError !== undefined ? { error: words(windowError) } : {})}
          onCommit={(start) => onChange({ ...item, startYear: start ?? Number.NaN })}
        />
        <WholeInput
          label={copy.budgetWindowThroughLabel}
          value={item.endYear}
          invalidMessage={copy.profileInvalidYearOffset}
          readOnly={readOnly}
          {...yearLine(item.endYear)}
          {...(endError !== undefined ? { error: words(endError) } : {})}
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
          {...(repeatError !== undefined ? { error: words(repeatError) } : {})}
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
                {...(rateError !== undefined ? { error: words(rateError) } : {})}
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
      {folded || plain ? null : <p className="text-label text-stone-600">{windowHelp}</p>}
    </li>
  )
}

const lineKey = (it: BudgetLineItem, i: number): string => it.id ?? `row-${i}`

/** The lines a refused Save found, by the ids their rows go by. */
export const lineIdsOf = (lines: readonly BudgetLineItem[]): ReadonlySet<string> => new Set(lines.map(lineKey))

/** Where a budget line's years land and how its cost moves: the retirement card's alone (a plain list has neither). */
export interface LineYears {
  readonly windowHelp: string
  readonly yearOf: ((offset: number) => number) | null
  readonly startCalendarYear: number
  readonly frame: PriceShift
  readonly dateRoute: boolean
}
const NO_YEARS: LineYears = { windowHelp: '', yearOf: null, startCalendarYear: 0, frame: 0, dateRoute: false }

/** The rows, "Add a line", and the lines' own total. `years` absent: the working-years card's plain list. */
export function BudgetLineList({
  lines,
  validation,
  attempted,
  readOnly,
  years,
  mintId,
  onChange,
}: {
  readonly lines: readonly BudgetLineItem[]
  readonly validation: BudgetValidation
  /** The lines that were there at a refused Save: their errors show. One added since says nothing until it is edited. */
  readonly attempted: ReadonlySet<string>
  readonly readOnly: boolean
  readonly years?: LineYears
  /** A fresh line's id, never one the plan or a staged line already holds. */
  readonly mintId: () => string
  readonly onChange: (lines: readonly BudgetLineItem[]) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(() => new Set())
  // A line's errors show once it was edited, or after a Save the list refused (silent while typing, checked on leave).
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const inError = useMemo(() => new Set(validation.errors.map((e) => e.index)), [validation])
  // Focus follows the press: into a line opened or added, onto a closed line's Edit, and onto Add after a delete, never to
  // the page. A layout effect, so it lands in the commit that drew the row.
  const [focusAt, setFocusAt] = useState<{ readonly key: string; readonly on: 'fields' | 'edit' } | 'add' | null>(null)
  useLayoutEffect(() => {
    if (focusAt === null) return
    setFocusAt(null)
    if (focusAt === 'add') return void root.current?.querySelector<HTMLElement>('[data-line-add]')?.focus()
    const row = Array.from(root.current?.querySelectorAll('[data-budget-line]') ?? []).find((li) => li.getAttribute('data-budget-line') === focusAt.key)
    row?.querySelector<HTMLElement>(focusAt.on === 'edit' ? '[data-line-edit]' : '[role="combobox"], input')?.focus()
  }, [focusAt])
  /** The rows holding text a box could not read: never closed, or the refusal would go with them. */
  const heldRows = (): string[] =>
    Array.from(root.current?.querySelectorAll('[data-budget-line]') ?? [])
      .filter((li) => li.querySelector('[data-typed-refused]') !== null)
      .map((li) => li.getAttribute('data-budget-line')!)
  const opened = (key: string) => setOpenKeys((o) => new Set([...o, key]))
  return (
    <div ref={root} className="flex flex-col gap-4">
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {lines.map((item, i) => {
            const key = lineKey(item, i)
            return (
              <LineRow
                key={key}
                item={item}
                n={i + 1}
                errors={attempted.has(key) || touched.has(key) ? validation.errors.filter((e) => e.index === i) : []}
                attempted={attempted.has(key)}
                readOnly={readOnly}
                plain={years === undefined}
                open={readOnly || openKeys.has(key) || inError.has(i)}
                onOpen={() => {
                  opened(key)
                  setFocusAt({ key, on: 'fields' })
                }}
                onDone={() => {
                  setTouched((t) => new Set([...t, key]))
                  if (inError.has(i) || heldRows().includes(key)) return
                  setOpenKeys((o) => new Set([...o].filter((k) => k !== key)))
                  setFocusAt({ key, on: 'edit' })
                }}
                {...(years ?? NO_YEARS)}
                onChange={(next) => {
                  setTouched((t) => new Set([...t, key]))
                  // A line opened by its error stays open once the error is fixed, under the hand fixing it.
                  opened(key)
                  onChange(lines.map((it, j) => (j === i ? next : it)))
                }}
                onRemove={() => {
                  onChange(lines.filter((_, j) => j !== i))
                  setFocusAt('add')
                }}
              />
            )
          })}
        </ul>
      ) : null}
      {readOnly ? null : (
        <div>
          <Button
            variant={lines.length === 0 ? 'primary' : 'secondary'}
            size="sm"
            data-line-add=""
            onClick={() => {
              const id = mintId()
              setOpenKeys(new Set([...heldRows(), id]))
              onChange([...lines, freshLine(id, nextLinePeriod(lines))])
              setFocusAt({ key: id, on: 'fields' })
            }}
          >
            {copy.budgetAddLine}
          </Button>
        </div>
      )}
      {lines.length > 0 ? (
        <p role="status" className="text-body font-medium text-stone-900 tabular-nums" data-lines-total="">
          {linesTotalWords(lines)}
        </p>
      ) : null}
    </div>
  )
}
