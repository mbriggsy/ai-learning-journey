/**
 * src/ui/screens/investment/SingleStocks.tsx: Investment → Single Stocks, the page (RightCapital's Concentration tab;
 * his build menu's "Big single-holding warnings"). Draws `singleStocksView.ts`'s view and decides nothing.
 *
 * LAYOUT: the title and intro; one panel. The sentence that counts the stocks at or above the limit; the limit's slider
 * with its value in words; then one row per stock, largest first: its ticker over the accounts that hold it, a bar of its
 * share of the savings on one scale from 0 with the limit's line across it, the share, the dollars, and where it stands
 * against the limit in words. The standing never rests on colour: a stock at or above the limit carries a mark, heavier
 * words and the words themselves. The bars are a second cue for the printed shares and are hidden from a screen reader,
 * which reads the rows as a table. On the phone a row stacks: the name beside the dollars, the bar, then the share and
 * the standing.
 */
import { Fragment, type Ref } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn, PageFrame, Slider } from '../../kit'
import { copy, slots } from '../../copy'
import { STOCK_LIMIT, type SingleStocksView } from './singleStocksView'

const TITLE_ID = 'b9-stocks-title'

export interface SingleStocksProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: SingleStocksView
  /** The limit moved, in whole percents. */
  readonly onLimit: (limit: number) => void
}

function Notes({ notes }: { readonly notes: readonly string[] }) {
  if (notes.length === 0) return null
  return (
    <div className="laptop:columns-2 laptop:gap-x-10" data-stocks-notes="">
      {notes.map((l) => (
        <p key={l} className="mb-1 break-inside-avoid text-label text-stone-600" data-stocks-note="">
          {l}
        </p>
      ))}
    </div>
  )
}

/** A laptop row's columns: the stock, its bar, its share, its dollars, its standing. */
const ROW = 'laptop:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_4.5rem_7.5rem_12.5rem]'

function Stocks({ view, onLimit }: { readonly view: Extract<SingleStocksView, { kind: 'stocks' }>; readonly onLimit: (limit: number) => void }) {
  return (
    <div className="flex flex-col gap-6 compact:gap-4" data-stocks="">
      <p role="status" className="text-center text-chart-title font-regular text-plum" data-stocks-count="">
        {view.count}
      </p>
      <div className="flex flex-col gap-2 wide:flex-row wide:items-center wide:justify-center wide:gap-4" data-stocks-limit={view.limit}>
        <span className="text-body font-semibold text-stone-900">
          {copy.singleStocksLimitLabel}
        </span>
        <Slider
          label={copy.singleStocksLimitLabel}
          value={view.limit}
          min={STOCK_LIMIT.min}
          max={STOCK_LIMIT.max}
          step={1}
          valueText={slots.singleStocksLimitValue}
          onValueChange={onLimit}
          className="w-full wide:w-80"
        />
        <span className="text-body text-stone-900 tabular-nums wide:min-w-44" data-stocks-limit-words="">
          {view.limitWords}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <h2 id={TITLE_ID} className="text-body font-semibold text-stone-900">
          {copy.singleStocksListTitle}
        </h2>
        <div role="table" aria-labelledby={TITLE_ID} className="flex flex-col" data-stocks-table="">
          <div role="rowgroup">
            <div role="row" className={cn('sr-only laptop:not-sr-only laptop:grid laptop:items-end laptop:gap-x-4 laptop:border-b-2 laptop:border-plum laptop:pb-1.5', ROW)}>
              <span role="columnheader" className="text-label text-stone-600">
                {copy.singleStocksColStock}
              </span>
              {/* The bars are a picture of the next column's shares: neither this head nor its cells is a screen reader's. */}
              <span aria-hidden="true" className="text-label text-stone-600">
                {copy.singleStocksColBar}
              </span>
              <span role="columnheader" className="text-label text-stone-600 laptop:text-right">
                {copy.singleStocksColShare}
              </span>
              <span role="columnheader" className="text-label text-stone-600 laptop:text-right">
                {copy.singleStocksColBalance}
              </span>
              <span role="columnheader" className="text-label text-stone-600">
                {copy.singleStocksColStanding}
              </span>
            </div>
          </div>
          <div role="rowgroup">
            {view.rows.map((r) => (
              <div
                key={r.ticker}
                role="row"
                className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-b border-stone-300 py-2.5 laptop:gap-y-0', ROW)}
                data-stocks-row={r.ticker}
                data-stocks-over={r.over ? '' : undefined}
              >
                <span role="rowheader" className="flex min-w-0 flex-col">
                  <span className="text-body font-semibold break-words text-stone-900">{r.ticker}</span>
                  <span className="text-label break-words text-stone-600" data-stocks-accounts="">
                    {/* A name moves to the next line whole, so no "IRA" is left alone on one; a name wider than the column splits into even lines. */}
                    {r.accounts.map((name, i) => (
                      <Fragment key={`${i}-${name}`}>
                        {i > 0 ? ' ' : null}
                        <span className="inline-block max-w-full text-balance">{i < r.accounts.length - 1 ? `${name},` : name}</span>
                      </Fragment>
                    ))}
                  </span>
                </span>
                {/* The bar: a second cue for the printed share, on one scale from 0, the limit's line across it. */}
                <span aria-hidden="true" className="order-3 col-span-2 laptop:order-none laptop:col-span-1">
                  <span className="relative my-1 block h-3 rounded-control bg-stone-200" data-stocks-bar="">
                    <span className="absolute inset-y-0 left-0 rounded-control bg-blue-ink" style={{ width: `${r.bar * 100}%` }} data-stocks-fill="" />
                    <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-stone-900 ring-1 ring-bg" style={{ left: `${view.limitAt * 100}%` }} data-stocks-mark="" />
                  </span>
                </span>
                <span role="cell" className="order-4 text-body text-stone-900 tabular-nums laptop:order-none laptop:text-right" data-stocks-share="">
                  {r.share}
                </span>
                <span role="cell" className="order-2 text-right text-body text-stone-900 tabular-nums laptop:order-none" data-stocks-figure="">
                  {r.figure}
                </span>
                <span
                  role="cell"
                  className={cn('order-5 flex items-start justify-end gap-1.5 text-body laptop:order-none laptop:justify-start', r.over ? 'font-semibold text-stone-900' : 'font-regular text-stone-600')}
                  data-stocks-standing=""
                >
                  {r.over ? <CircleAlert size={16} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" /> : null}
                  {r.standing}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Notes notes={view.notes} />
    </div>
  )
}

export function SingleStocks({ headingRef, view, onLimit }: SingleStocksProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="single-stocks">
      <PageFrame title={copy.shellPageSingleStocks} headingRef={headingRef} intro={copy.singleStocksIntro}>
        {view.kind === 'words' ? (
          <div className="flex flex-col gap-6 py-12" data-stocks-page="words">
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
          <Stocks view={view} onLimit={onLimit} />
        )}
      </PageFrame>
    </div>
  )
}
