/**
 * src/ui/screens/dashboard/PastSpending.tsx: Dashboard → Past Spending, the page. Draws `pastSpendingView.ts`'s view and
 * decides nothing.
 *
 * LAYOUT: the title and intro; one panel. The answer in words first. Then the comparison on the left and the months on the
 * right (under it on the phone). The comparison is a table: each line's spending, its Retirement expenses and the
 * difference, a line kept by the month showing the year under the month; then what is in no line, the total, and what the
 * total holds or leaves out. On the phone a line's name stands over its figures once a difference shows. A month opens its drawer. "More" and "less" are words; a line he overspent is also heavier,
 * never a colour. The one door opens Retirement expenses' own drawer.
 */
import type { Ref } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { Button, cn, PageFrame } from '../../kit'
import { copy } from '../../copy'
import type { PastFigure, PastMonthRow, PastSpendingView, PastTable, PastTableRow } from './pastSpendingView'

export interface PastSpendingProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: PastSpendingView
  /** Null on a View only tab. */
  readonly onRetirement: (() => void) | null
  readonly onMonth: (month: string) => void
  /** A View only tab opens a month that holds figures, and no other. */
  readonly readOnly: boolean
  readonly onEarlier: () => void
}

/** A figure keeps its word ("$186 more"), and its unit is never split. On the phone the unit goes under the figure where
 *  the column is narrow ("$4,560" over "a year"), so six figures in every column fit; on the laptop it never does. */
const whole = (figure: string): string => figure.replace(/ (more|less)\b/, '\u00a0$1').replace(/ a (year|month)$/, ' a\u00a0$1')

function Figure({ value, strong = false }: { readonly value: PastFigure; readonly strong?: boolean }) {
  return (
    <>
      <span className={cn('block laptop:whitespace-nowrap', strong && 'font-semibold')}>{whole(value.figure)}</span>
      {value.under !== undefined ? <span className="block text-label font-regular text-stone-600 laptop:whitespace-nowrap">{whole(value.under)}</span> : null}
    </>
  )
}

const CELL = 'py-1.5 pl-2 text-right align-top wide:pl-4'

/** On the phone, four columns with a difference among them are wider than the page: each line's name takes a row of its own
 *  over its three figures. The grid drops the table's own roles, so each part names its role. */
const STACKED_ROW = 'max-wide:grid max-wide:grid-cols-[1fr_1fr_1.5fr]'
const STACKED_NAME = 'max-wide:col-span-full max-wide:pb-0'

function Row({ row, table, total = false }: { readonly row: PastTableRow; readonly table: PastTable; readonly total?: boolean }) {
  return (
    <tr role="row" className={cn('text-body text-stone-900', table.differences && STACKED_ROW, total ? 'border-t-2 border-stone-900 font-semibold' : 'border-b border-stone-300')} data-past-row={row.key}>
      <th scope="row" role="rowheader" className={cn('py-1.5 text-left align-top break-words', table.differences && STACKED_NAME, !total && 'font-regular')}>
        {row.name}
        {row.note !== undefined ? <span className="block text-label text-stone-600">{row.note}</span> : null}
      </th>
      <td role="cell" className={CELL} data-past-spent="">
        <Figure value={row.spent} />
      </td>
      {table.budgets ? (
        <td role="cell" className={CELL} data-past-budget="">
          {row.budget !== null ? <Figure value={row.budget} /> : null}
        </td>
      ) : null}
      {table.differences ? (
        <td role="cell" className={CELL} data-past-difference={row.difference?.way ?? ''}>
          {row.difference !== null ? <Figure value={row.difference} strong={row.difference.way === 'more'} /> : null}
        </td>
      ) : null}
    </tr>
  )
}

function Comparison({ table }: { readonly table: PastTable }) {
  const head = 'py-2 pl-2 text-right align-bottom font-semibold wide:pl-4'
  const stacked = table.differences
  const columns = 2 + (table.budgets ? 1 : 0) + (table.differences ? 1 : 0)
  return (
    <div className="flex min-w-0 flex-col gap-3" data-past-compare="">
      <table role="table" aria-label={copy.pastSpendTableName} className={cn('w-full border-collapse tabular-nums', stacked && 'max-wide:block')}>
        <thead role="rowgroup" className={cn(stacked && 'max-wide:block')}>
          <tr role="row" className={cn('border-b-2 border-plum text-label text-stone-900', stacked && STACKED_ROW, stacked && 'max-wide:items-end')}>
            <th scope="col" role="columnheader" className={cn('py-2 text-left align-bottom font-semibold', stacked && 'max-wide:sr-only')}>
              {copy.pastSpendColLine}
            </th>
            <th scope="col" role="columnheader" className={head}>
              {copy.pastSpendColSpent}
            </th>
            {table.budgets ? (
              <th scope="col" role="columnheader" className={head}>
                {copy.profileKindLiving}
              </th>
            ) : null}
            {table.differences ? (
              <th scope="col" role="columnheader" className={head}>
                {copy.pastSpendColDifference}
              </th>
            ) : null}
          </tr>
        </thead>
          {table.sections.map((s) => (
            <tbody key={s.id} role="rowgroup" className={cn(stacked && 'max-wide:block')}>
              {s.title !== null ? (
                <tr role="row" className={cn('border-b border-stone-300 text-body font-semibold text-stone-900', stacked && STACKED_ROW)} data-past-section={s.id}>
                  <th scope="rowgroup" role="rowheader" className={cn('pt-4 pb-1.5 text-left align-top font-semibold', stacked && STACKED_NAME)}>
                    {s.title}
                  </th>
                  <td role="cell" className={cn('pt-4 pb-1.5 pl-2 text-right align-top wide:pl-4', stacked && 'max-wide:pt-1.5')}>{s.sum !== null ? <Figure value={s.sum} /> : null}</td>
                  {columns > 2 ? <td role="cell" colSpan={columns - 2} /> : null}
                </tr>
              ) : null}
              {s.rows.map((r) => (
                <Row key={r.key} row={r} table={table} />
              ))}
            </tbody>
          ))}
          {table.total !== null ? (
            <tbody role="rowgroup" className={cn(stacked && 'max-wide:block')}>
              <Row row={table.total} table={table} total />
            </tbody>
          ) : null}
      </table>
      {table.under.map((l, i) => (
        <p key={i} className="text-label text-stone-900" data-past-under="">
          {l}
        </p>
      ))}
    </div>
  )
}

function MonthLine({ row }: { readonly row: PastMonthRow }) {
  return (
    <>
      <span className="min-w-0 flex-1">{row.name}</span>
      <span className="flex shrink-0 flex-col items-end">
        <span className={cn('tabular-nums', !row.entered && 'text-stone-600')}>{row.total}</span>
        {row.state !== null ? (
          <span className="flex items-center gap-1 text-label text-stone-600">
            {row.finished ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : null}
            {row.state}
          </span>
        ) : null}
      </span>
    </>
  )
}

function Months({ view, readOnly, onMonth, onEarlier }: Pick<PastSpendingProps, 'view' | 'readOnly' | 'onMonth' | 'onEarlier'>) {
  const line = 'flex min-h-11 w-full items-center justify-between gap-4 py-1.5 text-left text-body text-stone-900'
  return (
    <section aria-labelledby="b9-past-months" className="flex min-w-0 flex-col" data-past-months="">
      <h2 id="b9-past-months" className="border-b-2 border-plum py-2 text-label font-semibold text-stone-900">
        {copy.pastSpendMonthsTitle}
      </h2>
      <ul className="flex flex-col">
        {view.months.map((m) => (
          <li key={m.month} className="border-b border-stone-300" data-past-month={m.month}>
            {readOnly && !m.entered ? (
              <div className={line}>
                <MonthLine row={m} />
              </div>
            ) : (
              <button type="button" onClick={() => onMonth(m.month)} className={cn(line, 'cursor-pointer hover:bg-stone-100')}>
                <MonthLine row={m} />
                <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-blue-ink" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {view.more ? (
        <div className="pt-4">
          <Button variant="secondary" size="sm" onClick={onEarlier} data-past-earlier="">
            {copy.pastSpendEarlier}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

export function PastSpending({ headingRef, view, onRetirement, onMonth, readOnly, onEarlier }: PastSpendingProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="past-spending">
      <PageFrame
        title={copy.shellPagePastSpending}
        headingRef={headingRef}
        intro={copy.pastSpendIntro}
        {...(onRetirement !== null
          ? {
              headAction: (
                <Button variant="secondary" onClick={onRetirement} data-past-door="">
                  {copy.pastSpendDoor}
                </Button>
              ),
            }
          : {})}
      >
        <div className="flex flex-col gap-6 compact:gap-4">
          <div role="status" className="flex flex-col items-center gap-1 text-center" data-past-answer="">
            <p className="text-chart-title font-regular text-plum">{view.lead}</p>
            {view.answer.map((l, i) => (
              <p key={l} className={cn('text-body text-stone-900', i === 0 && 'font-semibold')}>
                {l}
              </p>
            ))}
          </div>
          <div className={cn('grid grid-cols-1 gap-8', view.table !== null ? 'laptop:grid-cols-[2fr_1fr] laptop:gap-12' : 'laptop:mx-auto laptop:w-[44rem]')}>
            {view.table !== null ? (
              <div className="flex min-w-0 flex-col gap-4">
                <Comparison table={view.table} />
                <Notes notes={view.notes} />
              </div>
            ) : (
              <Notes notes={view.notes} />
            )}
            <Months view={view} readOnly={readOnly} onMonth={onMonth} onEarlier={onEarlier} />
          </div>
        </div>
      </PageFrame>
    </div>
  )
}

function Notes({ notes }: { readonly notes: readonly string[] }) {
  if (notes.length === 0) return null
  return (
    <div className="flex flex-col gap-1" data-past-notes="">
      {notes.map((l) => (
        <p key={l} className="text-label text-stone-600">
          {l}
        </p>
      ))}
    </div>
  )
}
