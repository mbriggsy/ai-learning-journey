/**
 * src/ui/screens/profile/drawers/HoldingsFields.tsx: what an account holds, as the account drawer asks it (his sit-down,
 * notes 2, 4 and 6). A line for each fund or stock (its ticker and its dollars), one box for its cash, and what the lines
 * add up to beside the balance. The balance stays the household's own typed figure (docs/decisions/portfolio-holdings.md):
 * lines that miss it are refused on Save, the gap is said in dollars, and one button sets the balance to their sum.
 *
 * A ticker the fund table doesn't know is asked one thing first, a single stock or a fund ({@link UnknownTicker}, shared
 * with the one-ticker entry). A stock needs nothing more; a fund needs its split, in three boxes ({@link LegsFields}).
 */
import { useEffect, useId, useRef } from 'react'
import { CircleAlert } from 'lucide-react'
import type { Legs } from '@intake/allocation'
import { formatMoney } from '@intake/moneyFormat'
import { Button, MoneyInput, Select, TextInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { holdingsBlank, holdingsTotal, knownFund, newHoldingLine, normalTicker, type HoldingLine, type TickerAnswer, type TickerWhat } from './accountFields'

/** Three legs (stocks, bonds, cash) as typed, the walk's allocation entry's three boxes; a typed split is checked on Save.
 *  A refused split is one line under the three, and each box carries it (`aria-invalid`, `aria-describedby`: the walk's
 *  allocation entry tied its sum error to every leg); the first keystroke in any leg forgives it (`onEdit`, Act 6 · RC14). */
export function LegsFields({
  legs,
  onLegs,
  onEdit,
  readOnly,
  error,
  legend,
  help,
}: {
  readonly legs: Legs
  readonly onLegs: (l: Legs) => void
  readonly onEdit: () => void
  readonly readOnly: boolean
  readonly error?: string
  readonly legend: string
  readonly help?: string
}) {
  const errorId = useId()
  const leg = (k: keyof Legs, label: string) => (
    <TextInput
      label={label}
      value={legs[k] === '' ? undefined : legs[k]}
      readOnly={readOnly}
      invalid={error !== undefined}
      {...(error !== undefined ? { describedByIds: errorId } : {})}
      onEdit={onEdit}
      // A box looked at and left as it was is no edit, so it never clears a refusal.
      onCommit={(v) => {
        if ((v ?? '') !== legs[k]) onLegs({ ...legs, [k]: v ?? '' })
      }}
      className="min-w-0"
    />
  )
  return (
    <fieldset className="flex flex-col gap-2 wide:col-span-2" data-profile-legs="">
      <legend className="mb-2 text-body text-stone-900">{legend}</legend>
      {help !== undefined ? <p className="text-label text-stone-600">{help}</p> : null}
      <div className="grid grid-cols-3 gap-3">
        {leg('stock', copy.classifierStockPct)}
        {leg('bond', copy.classifierBondPct)}
        {leg('cash', copy.classifierCashPct)}
      </div>
      {error !== undefined ? (
        <p id={errorId} role="alert" className="text-label text-stone-900">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}

const WHAT_ITEMS = [
  { value: 'stock', label: copy.tickerWhatStock },
  { value: 'fund', label: copy.tickerWhatFund },
] as const

/** A ticker B9 doesn't know: a single stock (all stocks, and said once) or a fund (its split, from its fact sheet). */
export function UnknownTicker({
  ticker,
  answer,
  onAnswer,
  onEdit,
  readOnly,
  error,
}: {
  readonly ticker: string
  readonly answer: TickerAnswer
  readonly onAnswer: (a: TickerAnswer) => void
  readonly onEdit: () => void
  readonly readOnly: boolean
  readonly error?: string
}) {
  return (
    <div className="flex flex-col gap-4 wide:col-span-2">
      <Select<TickerWhat>
        label={slots.tickerWhat(normalTicker(ticker))}
        items={WHAT_ITEMS}
        value={answer.what ?? null}
        placeholder={copy.profileChoose}
        disabled={readOnly}
        onValueChange={(what) => onAnswer({ what, legs: answer.legs })}
      />
      {answer.what === 'stock' ? <p className="text-label text-stone-600">{copy.tickerStockNote}</p> : null}
      {answer.what === 'fund' ? (
        <LegsFields
          legs={answer.legs}
          onLegs={(legs) => onAnswer({ what: answer.what, legs })}
          onEdit={onEdit}
          readOnly={readOnly}
          legend={copy.profileTickerUnknownLegend}
          help={copy.profileTickerUnknownHelp}
          {...(error !== undefined ? { error } : {})}
        />
      ) : null}
    </div>
  )
}

export function HoldingsFields({
  lines,
  cash,
  balance,
  brokerage,
  answerFor,
  onLines,
  onCash,
  onBalance,
  onEdit,
  readOnly,
  error,
}: {
  readonly lines: readonly HoldingLine[]
  readonly cash: number | undefined
  readonly balance: number | undefined
  /** A brokerage account also has a cost basis, which counts its cash. */
  readonly brokerage: boolean
  /** The plan's own answer for a ticker it already holds elsewhere, or a blank one. */
  readonly answerFor: (ticker: string) => TickerAnswer
  /** Edits the LATEST lines (a blur and a press land in one event, so the rendered list may be one edit behind). */
  readonly onLines: (edit: (lines: readonly HoldingLine[]) => readonly HoldingLine[]) => void
  readonly onCash: (v: number | undefined) => void
  readonly onBalance: (v: number) => void
  readonly onEdit: () => void
  readonly readOnly: boolean
  readonly error?: string
}) {
  const list = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  // Where focus goes once the list has drawn: a line just added takes it; a line removed hands it to the Add button.
  const focusNext = useRef<'new-line' | 'add' | null>(null)
  useEffect(() => {
    const to = focusNext.current
    focusNext.current = null
    if (to === 'add') add.current?.focus()
    if (to === 'new-line') {
      const groups = list.current?.querySelectorAll('[data-holding-line]')
      groups?.[groups.length - 1]?.querySelector('input')?.focus()
    }
  }, [lines.length])
  const patch = (key: string, p: Partial<HoldingLine>) => onLines((was) => was.map((l) => (l.key === key ? { ...l, ...p } : l)))
  const total = holdingsTotal({ lines, cash })
  const gap = balance === undefined ? null : balance - total
  const whole = gap !== null && Math.abs(gap) < 1
  const status =
    balance === undefined || gap === null
      ? slots.holdingsSum(formatMoney(total))
      : whole
        ? slots.holdingsSumWhole(formatMoney(total))
        : slots.holdingsSumGap(formatMoney(total), formatMoney(balance), formatMoney(Math.abs(gap)), gap > 0)
  return (
    <div className="flex flex-col gap-5 wide:col-span-2" data-profile-holdings="">
      <p className="text-label text-stone-600">{copy.holdingsHelp}</p>
      <div ref={list} className="flex flex-col gap-5">
        {lines.map((l, i) => {
          const ticker = normalTicker(l.ticker)
          const fund = knownFund(l.ticker)
          return (
            <fieldset key={l.key} className="flex flex-col gap-2" data-holding-line="">
              <legend className="sr-only">{slots.holdingLine(i + 1)}</legend>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3">
                <TextInput
                  label={copy.profileTickerLabel}
                  value={l.ticker === '' ? undefined : l.ticker}
                  readOnly={readOnly}
                  onEdit={onEdit}
                  onCommit={(t) => {
                    const next = normalTicker(t ?? '')
                    if (next === l.ticker) return
                    // A different ticker brings its own answer: the plan's for it, or blank, never the last one's.
                    patch(l.key, next === ticker ? { ticker: next } : { ticker: next, ...answerFor(next) })
                  }}
                  className="min-w-0"
                />
                <MoneyInput
                  label={copy.holdingDollarsLabel}
                  value={l.valueToday}
                  invalidMessage={copy.profileInvalidMoney}
                  readOnly={readOnly}
                  onCommit={(valueToday) => {
                    if (valueToday !== l.valueToday) patch(l.key, { valueToday })
                  }}
                />
                {readOnly ? null : (
                  <Button
                    type="button"
                    variant="quiet"
                    className="mt-7"
                    aria-label={ticker === '' ? slots.holdingRemoveLine(i + 1) : slots.holdingRemove(ticker)}
                    onClick={() => {
                      focusNext.current = 'add'
                      onLines((was) => was.filter((x) => x.key !== l.key))
                    }}
                  >
                    {copy.holdingRemove}
                  </Button>
                )}
              </div>
              {fund !== undefined ? <p className="text-label text-stone-600">{slots.profileFundKnown(fund.name, fund.stock, fund.bond, fund.cash)}</p> : null}
              {ticker !== '' && fund === undefined ? (
                <UnknownTicker ticker={ticker} answer={l} onAnswer={({ what, legs }) => patch(l.key, { what, legs })} onEdit={onEdit} readOnly={readOnly} />
              ) : null}
            </fieldset>
          )
        })}
      </div>
      {readOnly ? null : (
        <div>
          <Button
            type="button"
            ref={add}
            variant="secondary"
            size="sm"
            onClick={() => {
              focusNext.current = 'new-line'
              onLines((was) => [...was, newHoldingLine(was)])
            }}
          >
            {copy.holdingAdd}
          </Button>
        </div>
      )}
      <MoneyInput
        label={copy.holdingCashLabel}
        description={brokerage ? `${copy.holdingCashHelp} ${copy.holdingCashBasisHelp}` : copy.holdingCashHelp}
        value={cash}
        invalidMessage={copy.profileInvalidMoney}
        readOnly={readOnly}
        onCommit={(v) => {
          if (v !== cash) onCash(v)
        }}
      />
      {holdingsBlank({ lines, cash }) ? null : (
        <div className="flex flex-col items-start gap-2">
          <p role="status" className="text-label text-stone-900">
            {status}
          </p>
          {whole || readOnly || !(total > 0) ? null : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                // The button leaves once the balance matches, so focus goes to the one beside the list.
                add.current?.focus()
                onBalance(total)
              }}
            >
              {slots.holdingsUseSum(formatMoney(total))}
            </Button>
          )}
        </div>
      )}
      {error !== undefined ? (
        // `data-budget-refused`: the drawer frame scrolls a refused Save to it (`ProfileDrawer.tsx`'s `revealRefusal`).
        <p role="alert" className="flex items-start gap-1.5 text-label text-stone-900" data-budget-refused="">
          <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
