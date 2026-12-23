/**
 * src/ui/screens/dashboard/CashCushion.tsx: Dashboard → Cash Cushion, the page (RightCapital's Liquidity tab; his build
 * menu's "Cash cushion check"). Draws `cashCushionView.ts`'s view and decides nothing.
 *
 * LAYOUT: the title and intro; one panel. The sentence that says how many months of expenses the cash covers, and under
 * it the gap against the target in dollars, both figures quoted. The target's slider with its value in words. Two bars
 * on one scale from $0, each with its name and its dollars printed beside it: the cash on hand, and the target. Then two
 * short lists side by side (stacked on the phone): one month of expenses, and the cash account by account, each with its
 * total. Being short of the target never rests on colour: the gap's sentence says it, with a mark and heavier words. The
 * bars are a second cue for the printed dollars and are hidden from a screen reader.
 */
import type { Ref } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn, PageFrame, Slider } from '../../kit'
import { copy, slots } from '../../copy'
import { CUSHION_MONTHS, type CashCushionView, type CushionRow } from './cashCushionView'

export interface CashCushionProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: CashCushionView
  /** The target moved, in whole months. */
  readonly onMonths: (months: number) => void
}

function Notes({ notes }: { readonly notes: readonly string[] }) {
  if (notes.length === 0) return null
  return (
    <div className="laptop:columns-2 laptop:gap-x-10" data-cushion-notes="">
      {notes.map((l) => (
        <p key={l} className="mb-1 break-inside-avoid text-label text-stone-600" data-cushion-note="">
          {l}
        </p>
      ))}
    </div>
  )
}

function List({ id, title, rows, total }: { readonly id: string; readonly title: string; readonly rows: readonly CushionRow[]; readonly total: CushionRow }) {
  const titleId = `b9-cushion-${id}`
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-1" data-cushion-list={id}>
      <h2 id={titleId} className="border-b-2 border-plum pb-1.5 text-body font-semibold text-stone-900">
        {title}
      </h2>
      <dl className="flex flex-col">
        {rows.map((r, i) => (
          <div key={`${r.label}-${i}`} className="flex justify-between gap-4 border-b border-stone-300 py-1.5 text-body text-stone-900" data-cushion-row="">
            <dt className="min-w-0 break-words">{r.label}</dt>
            <dd className="shrink-0 tabular-nums">{r.figure}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-1.5 text-body font-semibold text-stone-900" data-cushion-total="">
          <dt className="min-w-0 break-words">{total.label}</dt>
          <dd className="shrink-0 tabular-nums">{total.figure}</dd>
        </div>
      </dl>
    </section>
  )
}

function Cushion({ view, onMonths }: { readonly view: Extract<CashCushionView, { kind: 'cushion' }>; readonly onMonths: (months: number) => void }) {
  return (
    <div className="flex flex-col gap-6 compact:gap-4" data-cushion="">
      <div role="status" className="flex flex-col items-center gap-1 text-center">
        <p className="text-chart-title font-regular text-plum" data-cushion-covers="">
          {view.covers}
        </p>
        <p className={cn('flex items-start gap-1.5 text-body text-stone-900', view.short ? 'font-semibold' : 'font-regular')} data-cushion-gap="" data-cushion-short={view.short ? '' : undefined}>
          {view.short ? <CircleAlert size={16} strokeWidth={2} aria-hidden="true" className="mt-1 shrink-0" /> : null}
          {view.gap}
        </p>
      </div>
      <div className="flex flex-col gap-2 wide:flex-row wide:items-center wide:justify-center wide:gap-4" data-cushion-months={view.months}>
        <span className="text-body font-semibold text-stone-900">{copy.cushionTargetName}</span>
        <Slider
          label={copy.cushionTargetName}
          value={view.months}
          min={CUSHION_MONTHS.min}
          max={CUSHION_MONTHS.max}
          step={1}
          valueText={slots.cushionMonthsValue}
          onValueChange={onMonths}
          className="w-full wide:w-80"
        />
        <span className="text-body text-stone-900 tabular-nums wide:min-w-52" data-cushion-months-words="">
          {view.monthsWords}
        </span>
      </div>
      {/* The two bars: a second cue for the dollars printed beside each name, on one scale from $0. */}
      <div className="flex flex-col gap-3 laptop:mx-auto laptop:w-[44rem]" data-cushion-bars="">
        {view.bars.map((b) => (
          <div key={b.id} className="flex flex-col gap-1" data-cushion-bar={b.id}>
            <p className="flex justify-between gap-4 text-body text-stone-900">
              <span className="min-w-0 break-words">{b.label}</span>
              <span className="shrink-0 font-semibold tabular-nums">{b.figure}</span>
            </p>
            <span aria-hidden="true" className="relative block h-4 rounded-control bg-stone-200">
              <span
                className={cn('absolute inset-y-0 left-0 rounded-control', b.id === 'cash' ? 'bg-blue-ink' : 'border-2 border-stone-900 bg-bg')}
                style={{ width: `${b.bar * 100}%` }}
                data-cushion-fill=""
              />
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 laptop:grid-cols-2 laptop:gap-10">
        <List id="expenses" title={copy.cushionExpensesTitle} rows={view.expenses.rows} total={view.expenses.total} />
        <List id="cash" title={copy.cushionCashTitle} rows={view.cash.rows} total={view.cash.total} />
      </div>
      <Notes notes={view.notes} />
    </div>
  )
}

export function CashCushion({ headingRef, view, onMonths }: CashCushionProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="cash-cushion">
      <PageFrame title={copy.shellPageCashCushion} headingRef={headingRef} intro={copy.cushionIntro}>
        {view.kind === 'words' ? (
          <div className="flex flex-col gap-6 py-12" data-cushion-page="words">
            <div className="flex flex-col gap-2 text-center">
              {view.words.map((w) => (
                <p key={w} className="text-body text-stone-900">
                  {w}
                </p>
              ))}
            </div>
            <Notes notes={view.notes} />
          </div>
        ) : (
          <Cushion view={view} onMonths={onMonths} />
        )}
      </PageFrame>
    </div>
  )
}
