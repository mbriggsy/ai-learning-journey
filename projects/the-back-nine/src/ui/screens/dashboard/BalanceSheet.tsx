/**
 * src/ui/screens/dashboard/BalanceSheet.tsx: Dashboard → Balance Sheet, the page (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC16; ref 2.2; `rc-shell/balsheet-01.png`, `balsheet-02.png`, `balsheet-03.png`). Draws `balanceSheetView.ts`'s view
 * and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the title and intro; the folder tabs Current, Details and History on the panel's top right.
 * Current: the headline centred with the balances' premise beside it (RightCapital's "as of"), the columns under it (one
 * per kind, each named on the axis, its balance printed above it), the stopgap lines, the R13 caveat, and the DETAILS
 * handle on the panel's bottom edge, which opens the kinds' breakdown under the panel (on the phone, a sheet). Details:
 * each kind with accounts, its total, then its accounts. A plan holding a loan lists a Loans group after them (and in
 * the breakdown, and on the empty page): each loan with whose it is and its read month under its name, its balance and
 * the group's total in parentheses (gap 4's U13). No liabilities bar. Net worth today stands under Current's chart as rows, once the plan holds a home's figure. The one
 * door, to Profile → Net Worth, sits at the head's right on a tab that can write. History: the line, the table under it, its
 * notes, then the accounts he deleted, each with a Delete that asks in its row. The chart rides Highcharts' lazy chunk.
 */
import { lazy, Suspense, useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Button, PageFrame, Tray, useWide } from '../../kit'
import { copy, slots } from '../../copy'
import { ChartBoundary } from '../ChartBoundary'
import { chartWords } from './snapshotView'
import type { BalanceHistoryView, BalanceLoans, BalanceNetWorth, BalanceSheetView, BalanceTab } from './balanceSheetView'

const KindBars = lazy(() => import('@viz/charts/KindBars').then((m) => ({ default: m.KindBars })))

const HistoryLine = lazy(() => import('@viz/charts/HistoryLine').then((m) => ({ default: m.HistoryLine })))

/** The chart's height in CSS px at his window (the headline, the chart, its notes and the caveat hold the first frame) and
 *  on the phone (a scrolling page: the columns stand taller). */
export const BALANCE_CHART_HEIGHT = 260
export const BALANCE_PHONE_HEIGHT = 300

const TRAY_ID = 'b9-balance-details'

const TABS = [
  { id: 'current', label: copy.balanceSheetTabCurrent },
  { id: 'details', label: copy.balanceSheetTabDetails },
  { id: 'history', label: copy.balanceSheetTabHistory },
] as const
/** With no account to list, History is still in reach: what a deleted account held. */
const EMPTY_TABS = TABS.filter((t) => t.id !== 'details')

export interface BalanceSheetProps {
  readonly headingRef: RefObject<HTMLHeadingElement | null>
  readonly view: BalanceSheetView
  readonly tab: BalanceTab
  readonly onTab: (tab: BalanceTab) => void
  readonly detailsOpen: boolean
  readonly onDetailsOpen: (open: boolean) => void
  /** Profile → Net Worth; drawn only where the view offers its door (a tab that can write). */
  readonly accounts: { readonly href: string; readonly onOpen: () => void }
  /** History's Delete, by the account's place in the saved list. */
  readonly onForget: (index: number) => void
}

function Notes({ lines }: { readonly lines: readonly string[] }) {
  return (
    <div className="laptop:columns-2 laptop:gap-x-10" data-balance-notes="">
      {lines.map((l) => (
        <p key={l} className="mb-1 break-inside-avoid text-label text-stone-600" data-balance-note="">
          {l}
        </p>
      ))}
    </div>
  )
}

function Door({ label, accounts }: { readonly label: string; readonly accounts: BalanceSheetProps['accounts'] }) {
  return (
    <a
      href={accounts.href}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        accounts.onOpen()
      }}
      className="inline-flex shrink-0 items-center gap-1 text-label text-blue-ink underline-offset-2 hover:underline"
      data-balance-door=""
    >
      {label}
      <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
    </a>
  )
}

/** The Loans group (gap 4's U13): a kind group's shape, each loan's whose-and-when line under its name. `at` keeps its
 *  heading's id unique to the place it is drawn. */
function Loans({ loans, at }: { readonly loans: BalanceLoans; readonly at: string }) {
  const id = `b9-balance-loans-${at}`
  return (
    <section aria-labelledby={id} data-balance-group="loans">
      <h3 id={id} className="flex justify-between gap-4 border-b border-stone-300 pb-2 text-body font-semibold text-stone-900">
        <span>{loans.title}</span>
        <span className="tabular-nums">{loans.total}</span>
      </h3>
      <ul className="flex flex-col">
        {loans.rows.map((r) => (
          <li key={r.id} className="flex justify-between gap-4 border-b border-stone-300 py-2 text-body text-stone-900" data-balance-loan="">
            <span className="flex min-w-0 flex-col">
              <span className="break-words">{r.name}</span>
              <span className="text-label break-words text-stone-600">{r.meta}</span>
            </span>
            <span className="shrink-0 tabular-nums">{r.balance}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Net worth today: the parts, then the total under a rule. */
function NetWorthToday({ worth }: { readonly worth: BalanceNetWorth }) {
  const row = 'flex justify-between gap-4 py-1.5 text-body text-stone-900'
  return (
    <section aria-labelledby="b9-balance-net-worth" className="flex flex-col gap-3 laptop:mx-auto laptop:w-full laptop:max-w-[56rem]" data-balance-net-worth="">
      <h3 id="b9-balance-net-worth" className="border-b border-stone-300 pb-2 text-body font-semibold text-stone-900">
        {worth.title}
      </h3>
      <dl className="flex flex-col">
        {worth.rows.map((r, i) => (
          <div key={`${i}-${r.label}`} className={row}>
            <dt className="min-w-0 break-words">{r.label}</dt>
            <dd className="shrink-0 tabular-nums">{r.value}</dd>
          </div>
        ))}
        {worth.total !== null ? (
          <div className={`${row} border-t-2 border-stone-900 font-semibold`} data-balance-net-worth-total="">
            <dt>{worth.total.label}</dt>
            <dd className="shrink-0 tabular-nums">{worth.total.value}</dd>
          </div>
        ) : null}
      </dl>
      <Notes lines={worth.notes} />
    </section>
  )
}

type KindsView = Extract<BalanceSheetView, { kind: 'kinds' }>

function Current({ view }: { readonly view: KindsView }) {
  const wide = useWide()
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-balance-tab="current">
      <h2 className="flex flex-wrap items-baseline justify-center gap-x-2 text-center text-chart-title font-regular text-plum" data-balance-headline="">
        <span className="tabular-nums">{view.headline}</span>
        <span className="text-label text-stone-600" data-balance-as-entered="">
          {view.asEntered}
        </span>
      </h2>
      {view.chart === null ? (
        <p className="py-8 text-center text-body text-stone-900" data-balance-zero="">
          {view.zeroWords}
        </p>
      ) : (
        <div role="group" aria-label={view.chart.title} className="min-w-0 laptop:mx-auto laptop:w-[56rem]" data-balance-chart="">
          <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
            <Suspense fallback={<div aria-hidden="true" className={wide ? 'h-65' : 'h-75'} />}>
              <KindBars
                chartId="balance-kinds"
                bars={view.chart.bars}
                ticks={view.chart.ticks}
                words={{ ...chartWords(view.chart.title), description: view.chart.description }}
                height={wide ? BALANCE_CHART_HEIGHT : BALANCE_PHONE_HEIGHT}
              />
            </Suspense>
          </ChartBoundary>
        </div>
      )}
      <Notes lines={view.notes} />
      {view.netWorth !== null ? <NetWorthToday worth={view.netWorth} /> : null}
    </div>
  )
}

function Details({ view }: { readonly view: KindsView }) {
  return (
    <div className="flex flex-col gap-6" data-balance-tab="details">
      <h2 className="text-center text-chart-title font-regular text-plum">{view.details.title}</h2>
      <div className="grid gap-x-12 gap-y-8 laptop:grid-cols-2" data-balance-groups="">
        {view.details.groups.map((g) => (
          <section key={g.id} aria-labelledby={`b9-balance-group-${g.id}`} data-balance-group={g.id}>
            <h3 id={`b9-balance-group-${g.id}`} className="flex justify-between gap-4 border-b border-stone-300 pb-2 text-body font-semibold text-stone-900">
              <span>{g.name}</span>
              <span className="tabular-nums">{g.total}</span>
            </h3>
            <ul className="flex flex-col">
              {g.accounts.map((a) => (
                <li key={a.id} className="flex justify-between gap-4 border-b border-stone-300 py-2 text-body text-stone-900" data-balance-account="">
                  <span className="min-w-0 break-words">{a.name}</span>
                  <span className="shrink-0 tabular-nums">{a.balance}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {view.details.loans !== null ? <Loans loans={view.details.loans} at="details" /> : null}
      </div>
      <Notes lines={[view.asEntered, ...view.notes]} />
    </div>
  )
}

/** A deleted account's row. Its Delete asks first, in the row, with the safe choice focused. */
function DeletedAccountRow({ name, meta, onForget }: { readonly name: string; readonly meta: string; readonly onForget: (() => void) | null }) {
  const [asking, setAsking] = useState(false)
  const stay = useRef<HTMLButtonElement>(null)
  const ask = useRef<HTMLButtonElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (asking) stay.current?.focus()
    else if (asked.current) ask.current?.focus()
    asked.current = asking
  }, [asking])
  if (asking && onForget !== null) {
    return (
      <li className="flex flex-col gap-2 border-b border-stone-300 py-3" data-history-deleted="">
        <div role="alert" className="flex flex-col gap-2">
          <p className="text-body break-words text-stone-900">{slots.balanceHistoryForgetAsk(name)}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="neutral" ref={stay} onClick={() => setAsking(false)}>
              {copy.planListDeleteStay}
            </Button>
            <Button variant="destructive" onClick={onForget}>
              {copy.planListDeleteGo}
            </Button>
          </div>
        </div>
      </li>
    )
  }
  return (
    <li className="flex items-center justify-between gap-4 border-b border-stone-300 py-2" data-history-deleted="">
      <span className="flex min-w-0 flex-col">
        <span className="text-body break-words text-stone-900">{name}</span>
        <span className="text-label break-words text-stone-600">{meta}</span>
      </span>
      {onForget !== null ? (
        <Button variant="neutral" ref={ask} aria-label={slots.balanceHistoryForget(name)} onClick={() => setAsking(true)}>
          {copy.planListDelete}
        </Button>
      ) : null}
    </li>
  )
}

function History({ view, title, onForget }: { readonly view: BalanceHistoryView; readonly title: RefObject<HTMLHeadingElement | null>; readonly onForget: (index: number) => void }) {
  const wide = useWide()
  if (view.kind === 'none') {
    return (
      <p className="py-12 text-center text-body text-stone-900" data-balance-tab="history">
        {view.words}
      </p>
    )
  }
  const cell = 'px-1 py-1.5 text-right align-top wide:px-2'
  return (
    <div className="flex flex-col gap-6 compact:gap-4" data-balance-tab="history">
      <h2 ref={title} tabIndex={-1} className="text-center text-chart-title font-regular text-plum outline-none">
        {view.title}
      </h2>
      {view.only !== null ? (
        <p className="py-4 text-center text-body text-stone-900" data-history-only="">
          {view.only}
        </p>
      ) : null}
      {view.chart !== null ? (
        <div role="group" aria-label={view.title} className="min-w-0 laptop:mx-auto laptop:w-[56rem]" data-history-chart="">
          <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
            <Suspense fallback={<div aria-hidden="true" className={wide ? 'h-65' : 'h-75'} />}>
              <HistoryLine
                chartId="balance-history"
                points={view.chart.points}
                ticks={view.chart.ticks}
                words={{ ...chartWords(view.title), description: view.chart.description }}
                height={wide ? BALANCE_CHART_HEIGHT : BALANCE_PHONE_HEIGHT}
                monthGap={wide ? 0.12 : 0.35}
              />
            </Suspense>
          </ChartBoundary>
        </div>
      ) : null}
      {view.rows.length > 0 ? (
        <table aria-label={copy.balanceHistoryTableTitle} className="w-full border-collapse tabular-nums laptop:mx-auto laptop:w-[56rem]" data-history-table="">
          <thead>
            <tr className="h-11 border-b-2 border-stone-300 bg-stone-200 text-label text-stone-900">
              <th scope="col" className="px-1 text-left font-semibold wide:px-2">
                {copy.balanceHistoryColDay}
              </th>
              <th scope="col" className="px-1 text-right font-semibold wide:px-2">
                {copy.balanceHistoryColTotal}
              </th>
              <th scope="col" className="px-1 text-right font-semibold wide:px-2">
                {copy.balanceHistoryColChange}
              </th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((r) => (
              <tr key={r.id} className="border-b border-stone-300 text-body text-stone-900" data-history-row="">
                <th scope="row" className="px-1 py-1.5 text-left align-top font-regular wide:px-2">
                  {r.day}
                  {r.notes.map((n, i) => (
                    <span key={i} className="block text-label break-words text-stone-600" data-history-note="">
                      {n}
                    </span>
                  ))}
                </th>
                <td className={cell}>{r.total}</td>
                <td className={cell}>{r.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <div className="laptop:mx-auto laptop:w-[56rem]">
        <Notes lines={view.notes} />
      </div>
      {view.deleted.length > 0 ? (
        <section aria-labelledby="b9-history-deleted" className="laptop:mx-auto laptop:w-[56rem]">
          <h3 id="b9-history-deleted" className="text-body font-semibold text-stone-900">
            {copy.balanceHistoryDeletedTitle}
          </h3>
          <p className="border-b border-stone-300 pb-2 text-label text-stone-600">{copy.balanceHistoryDeletedHelp}</p>
          <ul className="flex flex-col">
            {view.deleted.map((a) => (
              <DeletedAccountRow
                // The list's length is in the key: after a Delete no row inherits another's open ask.
                key={`${view.deleted.length}-${a.index}`}
                name={a.name}
                meta={a.meta}
                onForget={
                  view.canDelete
                    ? () => onForget(a.index)
                    : null
                }
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function Breakdown({ view }: { readonly view: KindsView }) {
  return (
    <section aria-labelledby="b9-balance-breakdown" data-balance-breakdown="">
      <h3 id="b9-balance-breakdown" className="border-b border-stone-300 pb-3 text-body font-semibold text-stone-900">
        {view.breakdown.title}
      </h3>
      <dl className="flex flex-col">
        {view.breakdown.rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4 border-b border-stone-300 py-3 text-body text-stone-900">
            <dt>{r.label}</dt>
            <dd className="tabular-nums">{r.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-b border-stone-300 py-3 text-body font-semibold text-stone-900">
          <dt>{view.breakdown.total.label}</dt>
          <dd className="tabular-nums">{view.breakdown.total.value}</dd>
        </div>
      </dl>
      {view.breakdown.loans !== null ? (
        <div className="mt-6">
          <Loans loans={view.breakdown.loans} at="breakdown" />
        </div>
      ) : null}
      {/* The premise and the stopgap lines, as Snapshot's Invested accounts card prints them inside its card: on the phone
          this list is a full-screen sheet, so its figures never stand without the words that qualify them. */}
      <div className="mt-3 flex flex-col gap-1" data-balance-breakdown-notes="">
        {view.breakdown.notes.map((l) => (
          <p key={l} className="text-label text-stone-600" data-balance-note="">
            {l}
          </p>
        ))}
      </div>
    </section>
  )
}

export function BalanceSheet({ headingRef, view, tab, onTab, detailsOpen, onDetailsOpen, accounts, onForget: forget }: BalanceSheetProps) {
  // After History's Delete the pressed row is gone: focus goes to the tab's title, or to the page's where the last deleted
  // account took the whole tab with it.
  const historyTitle = useRef<HTMLHeadingElement>(null)
  const forgot = useRef(false)
  const onForget = (index: number) => {
    forgot.current = true
    forget(index)
  }
  useEffect(() => {
    if (!forgot.current) return
    forgot.current = false
    ;(historyTitle.current ?? headingRef.current)?.focus()
  }, [view, headingRef])
  const door = view.door === null ? undefined : <Door label={view.door.label} accounts={accounts} />
  if (view.kind === 'empty') {
    const tabbed = view.history.kind === 'points'
    const past = tabbed && tab === 'history'
    return (
      <div className="flex w-full flex-1 flex-col bg-bg" data-screen="balance-sheet">
        <PageFrame title={copy.shellPageBalanceSheet} headingRef={headingRef} intro={view.intro} headAction={door} {...(tabbed ? { tabs: { label: copy.balanceSheetTabsLabel, items: EMPTY_TABS, value: past ? 'history' : 'current', onValueChange: onTab } } : {})}>
          {past ? (
            <History view={view.history} title={historyTitle} onForget={onForget} />
          ) : (
          <div className="flex flex-col gap-3 py-12 text-center" data-balance-page="empty">
            <p className="text-body text-stone-900">{view.words}</p>
            {view.loans !== null ? (
              <div className="mx-auto w-full max-w-[36rem] text-left">
                <Loans loans={view.loans} at="empty" />
              </div>
            ) : null}
            {view.netWorth !== null ? (
              <div className="mx-auto w-full max-w-[36rem] text-left">
                <NetWorthToday worth={view.netWorth} />
              </div>
            ) : null}
            {view.notes.map((l) => (
              <p key={l} className="text-label text-stone-600" data-balance-note="">
                {l}
              </p>
            ))}
          </div>
          )}
        </PageFrame>
      </div>
    )
  }
  const current = tab === 'current'
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="balance-sheet">
      <PageFrame
        title={copy.shellPageBalanceSheet}
        headingRef={headingRef}
        intro={view.intro}
        headAction={door}
        tabs={{ label: copy.balanceSheetTabsLabel, items: TABS, value: tab, onValueChange: onTab }}
        {...(current
          ? {
              handle: { label: copy.balanceSheetHandle, open: detailsOpen, onOpenChange: onDetailsOpen, controls: TRAY_ID },
              tray: (
                <Tray id={TRAY_ID} open={detailsOpen} onOpenChange={onDetailsOpen} title={copy.balanceSheetHandle} closeLabel={copy.profileDrawerClose}>
                  <Breakdown view={view} />
                </Tray>
              ),
            }
          : {})}
      >
        {current ? <Current view={view} /> : tab === 'details' ? <Details view={view} /> : <History view={view.history} title={historyTitle} onForget={onForget} />}
      </PageFrame>
    </div>
  )
}
