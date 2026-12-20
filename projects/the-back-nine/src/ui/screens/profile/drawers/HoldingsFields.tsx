/**
 * src/ui/screens/profile/drawers/HoldingsFields.tsx: what an account holds, as the account drawer asks it (his sit-down,
 * notes 2, 4 and 6). A line for each fund or stock (its ticker and its dollars), one box for its cash, and what the lines
 * add up to, which is the account's balance (his sit-down's note 9; docs/decisions/portfolio-holdings.md). No box asks it
 * again: the sum is said in words to check against the statement, with the figure it replaces, so a line left out shows.
 * On a brokerage account each line also asks its own cost basis (note 8), and their sum is said in words: nothing for him
 * to add up.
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
import { holdingsTotal, knownFund, lineBlank, linesBasis, newHoldingLine, normalTicker, type HoldingLine, type TickerAnswer, type TickerWhat } from './accountFields'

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
  was,
  brokerage,
  typedBasis,
  answerFor,
  onLines,
  onCash,
  onEdit,
  readOnly,
  error,
}: {
  readonly lines: readonly HoldingLine[]
  readonly cash: number | undefined
  /** The account's balance from these lines, or `undefined` while one still owes its dollars. */
  readonly balance: number | undefined
  /** The balance the account had before these lines: the saved one, or the one typed before the list was opened. */
  readonly was: number | undefined
  /** A brokerage account also has a cost basis: each line's own, and its cash at its dollars. */
  readonly brokerage: boolean
  /** The whole account's cost basis, where the household typed one total: it counts until every line has its own. */
  readonly typedBasis: number | undefined
  /** The plan's own answer for a ticker it already holds elsewhere, or a blank one. */
  readonly answerFor: (ticker: string) => TickerAnswer
  /** Edits the LATEST lines (a blur and a press land in one event, so the rendered list may be one edit behind). */
  readonly onLines: (edit: (lines: readonly HoldingLine[]) => readonly HoldingLine[]) => void
  readonly onCash: (v: number | undefined) => void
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
  const total = formatMoney(holdingsTotal({ lines, cash }))
  // A read-only tab saves nothing, so there nothing is replaced.
  const before = was === undefined || readOnly ? null : formatMoney(was)
  const replaces = before !== null && before !== total
  // Cash alone adds nothing up: its own box is the balance, so it speaks only where it replaces another figure.
  const status =
    balance === undefined
      ? total === '0'
        ? null
        : slots.holdingsSumSoFar(total)
      : lines.length === 0 && !replaces
        ? null
        : [slots.holdingsSum(total), ...(replaces ? [slots.holdingsSumReplaces(before)] : [])].join(' ')
  const basis = brokerage ? linesBasis({ lines, cash }) : undefined
  const typed = typedBasis === undefined ? null : formatMoney(typedBasis)
  const owed = lines.flatMap((l, i) => (lineBlank(l, true) || l.basis !== undefined ? [] : [normalTicker(l.ticker) || slots.holdingNamed(i + 1)]))
  // The account's own box is off the screen while the lines are in use, so a total typed there is always said here.
  // With cash alone there is nothing to say: its box already says its cost basis is its dollars.
  const basisStatus = !brokerage || (lines.length === 0 && typed === null)
    ? null
    : basis !== undefined
      ? [slots.holdingsBasisSum(formatMoney(basis), cash !== undefined && cash > 0), ...(typed !== null && typed !== formatMoney(basis) ? [slots.holdingsBasisReplaces(typed)] : [])].join(' ')
      : typed !== null
        ? slots.holdingsBasisTyped(typed)
        : owed.length > 0
          ? slots.holdingsBasisOwed(owed)
          : null
  return (
    <div className="flex flex-col gap-5 wide:col-span-2" data-profile-holdings="">
      {lines.length === 0 ? null : <p className="text-label text-stone-600">{brokerage ? `${copy.holdingsHelp} ${copy.holdingsBasisHelp}` : copy.holdingsHelp}</p>}
      {lines.length === 0 ? null : (
        <div ref={list} className="flex flex-col gap-5">
          {lines.map((l, i) => {
            const ticker = normalTicker(l.ticker)
            const fund = knownFund(l.ticker)
            return (
              <fieldset key={l.key} className="flex flex-col gap-2" data-holding-line="">
                <legend className="sr-only">{slots.holdingLine(i + 1)}</legend>
                <div
                  className={
                    brokerage
                      ? 'grid grid-cols-2 items-start gap-3 wide:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]'
                      : 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3'
                  }
                >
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
                  {brokerage ? (
                    <MoneyInput
                      label={copy.accountBasisLabel}
                      value={l.basis}
                      invalidMessage={copy.profileInvalidMoney}
                      readOnly={readOnly}
                      onCommit={(own) => {
                        if (own !== l.basis) patch(l.key, { basis: own })
                      }}
                    />
                  ) : null}
                  {readOnly ? null : (
                    <Button
                      type="button"
                      variant="quiet"
                      className="mt-7 justify-self-start"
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
      )}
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
            {lines.length === 0 ? copy.holdingAddFirst : copy.holdingAdd}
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
      {status === null ? null : (
        <p role="status" className="text-label text-stone-900">
          {status}
        </p>
      )}
      {basisStatus === null ? null : (
        <p role="status" className="text-label text-stone-900">
          {basisStatus}
        </p>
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
