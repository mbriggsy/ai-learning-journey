/**
 * src/ui/screens/investment/Holdings.tsx: Investment → Holdings, the page (RightCapital's Holdings tab; his build menu's
 * "One table of everything you own"). Draws `holdingsView.ts`'s view and decides nothing.
 *
 * LAYOUT: the title and intro; one panel; one table, a row per holding in the order entered: the holding over what B9
 * reads it as, its account, its balance, its cost basis and its gain or loss, then the total of the balances. A cell with
 * nothing to say is empty. On the phone a row stacks, and never scrolls sideways: the holding beside its balance, the
 * account under it, then the cost basis and the gain or loss, each behind its own name (the column heads are a screen
 * reader's alone there).
 */
import type { Ref } from 'react'
import { cn, PageFrame } from '../../kit'
import { copy } from '../../copy'
import type { HoldingsView } from './holdingsView'

const TITLE_ID = 'b9-holdings-title'

export interface HoldingsProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: HoldingsView
}

/** A laptop row's columns: the holding, its account, its balance, its cost basis, its gain or loss. */
const ROW = 'laptop:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_8rem_9rem_11rem]'
const HEAD = 'text-label text-stone-600'

/** A cell's own name before its figure, on the phone only (the laptop has the column heads). */
function Named({ name, value }: { readonly name: string; readonly value: string }) {
  if (value === '') return null
  return (
    <>
      <span aria-hidden="true" className="text-stone-600 laptop:hidden">
        {name}{' '}
      </span>
      {value}
    </>
  )
}

function Table({ view }: { readonly view: Extract<HoldingsView, { kind: 'table' }> }) {
  return (
    <div className="flex flex-col gap-6 compact:gap-4" data-holdings="">
      <div className="flex flex-col gap-2">
        <h2 id={TITLE_ID} className="text-body font-semibold text-stone-900">
          {copy.holdingsTableTitle}
        </h2>
        <div role="table" aria-labelledby={TITLE_ID} className="flex flex-col" data-holdings-table="">
          <div role="rowgroup">
            <div role="row" className={cn('sr-only laptop:not-sr-only laptop:grid laptop:items-end laptop:gap-x-4 laptop:border-b-2 laptop:border-plum laptop:pb-1.5', ROW)}>
              <span role="columnheader" className={HEAD}>
                {copy.holdingsTableColHolding}
              </span>
              <span role="columnheader" className={HEAD}>
                {copy.holdingsTableColAccount}
              </span>
              <span role="columnheader" className={cn(HEAD, 'laptop:text-right')}>
                {copy.holdingsTableColBalance}
              </span>
              <span role="columnheader" className={cn(HEAD, 'laptop:text-right')}>
                {copy.accountBasisLabel}
              </span>
              <span role="columnheader" className={cn(HEAD, 'laptop:text-right')}>
                {copy.holdingsTableColGain}
              </span>
            </div>
          </div>
          <div role="rowgroup">
            {view.rows.map((r) => (
              <div key={r.key} role="row" className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-0.5 border-b border-stone-300 py-2 laptop:items-center', ROW)} data-holdings-row="">
                <span role="rowheader" className="flex min-w-0 flex-col">
                  <span className="text-body font-semibold break-words text-stone-900">{r.holding}</span>
                  {r.detail === '' ? null : <span className="text-label break-words text-stone-600">{r.detail}</span>}
                </span>
                <span role="cell" className="order-3 col-span-2 min-w-0 text-label break-words text-stone-600 laptop:order-none laptop:col-span-1 laptop:text-body laptop:text-stone-900" data-holdings-account="">
                  {r.account}
                </span>
                <span role="cell" className="order-2 text-right text-body text-stone-900 tabular-nums laptop:order-none" data-holdings-balance="">
                  {r.balance}
                </span>
                <span role="cell" className={cn('order-4 col-span-2 text-body text-stone-900 tabular-nums laptop:order-none laptop:col-span-1 laptop:text-right', r.cost === '' && 'hidden laptop:block')} data-holdings-cost="">
                  <Named name={copy.accountBasisLabel} value={r.cost} />
                </span>
                <span role="cell" className={cn('order-5 col-span-2 text-body text-stone-900 tabular-nums laptop:order-none laptop:col-span-1 laptop:text-right', r.gain === '' && 'hidden laptop:block')} data-holdings-gain="">
                  {r.gain}
                </span>
              </div>
            ))}
          </div>
          <div role="rowgroup">
            <div role="row" className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-2 font-semibold', ROW)} data-holdings-total="">
              <span role="rowheader" className="text-body text-stone-900">
                {copy.holdingsTableTotal}
              </span>
              {/* Kept in the row on the phone too (unseen), so the total's figure stays under the Balance head. */}
              <span role="cell" className="sr-only laptop:not-sr-only" />
              <span role="cell" className="text-right text-body text-stone-900 tabular-nums">
                {view.total}
              </span>
              <span role="cell" className="hidden laptop:block" />
              <span role="cell" className="hidden laptop:block" />
            </div>
          </div>
        </div>
      </div>
      <div className="laptop:columns-2 laptop:gap-x-10" data-holdings-notes="">
        {view.notes.map((l) => (
          <p key={l} className="mb-1 break-inside-avoid text-label text-stone-600" data-holdings-note="">
            {l}
          </p>
        ))}
      </div>
    </div>
  )
}

export function Holdings({ headingRef, view }: HoldingsProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="holdings">
      <PageFrame title={copy.shellPageHoldings} headingRef={headingRef} intro={copy.holdingsTableIntro}>
        {view.kind === 'words' ? (
          <div className="flex flex-col gap-2 py-12 text-center" data-holdings-page="words">
            {view.words.map((w) => (
              <p key={w} className="text-body text-stone-900">
                {w}
              </p>
            ))}
          </div>
        ) : (
          <Table view={view} />
        )}
      </PageFrame>
    </div>
  )
}
