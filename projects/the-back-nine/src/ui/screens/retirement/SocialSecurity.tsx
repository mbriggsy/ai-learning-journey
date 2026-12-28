/**
 * src/ui/screens/retirement/SocialSecurity.tsx: Retirement → Social Security, the page (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC9; ref 2.14). Draws `socialSecurityView.ts`'s views and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the title and intro; the folder tabs Comparison and Summary; on Comparison the chart
 * title (a menu of the two charts) with the two pickers and "vs" at the right and the search's door at the left, the chart on
 * the left with the key metric (a big figure over its sentence) on the right; on Summary the title over one bar per
 * strategy with the key metric beside. A third tab, Every age, is B9's own (RightCapital has two): the search over every
 * starting age needs its press, its progress and its table somewhere, and neither of the two has a line to spare in its
 * frame. It is absent where there is no age to search. One frame at his window per tab. The charts ride
 * Highcharts' lazy chunk.
 */
import { lazy, Suspense, useEffect, useRef, type ReactNode, type Ref } from 'react'
import { Button, ChartTitle, LoadingVeil, PageFrame, PickerPair, Select, Tray, cn, useWide } from '../../kit'
import { copy, slots } from '../../copy'
import { DisplayDoor } from '../settings/DisplayDrawer'
import { formatDeltaDollar } from '../../money'
import { ChartBoundary } from '../ChartBoundary'
import { MissingFactsWords } from '../MissingFactLines'
import type { PageWords } from '../../missingFactDoors'
import type { DrawerTarget } from '../profile/profileView'
import { chartWords } from '../dashboard/snapshotView'
import { compactDollars } from '../tax/summaryView'
import type { AgesTable, AgesView } from './agesView'
import {
  CLAIMS_CHARTS,
  type ClaimsChart,
  type ClaimsComparisonView,
  type ClaimsSettledView,
  type ClaimsSteps,
  type ClaimsSummaryView,
  type StrategyId,
} from './socialSecurityView'
import { StyleTable } from './StyleTable'

const ClaimPair = lazy(() => import('@viz/charts/ClaimCharts').then((m) => ({ default: m.ClaimPair })))
const ClaimSummaryBars = lazy(() => import('@viz/charts/ClaimCharts').then((m) => ({ default: m.ClaimSummaryBars })))

export type ClaimsTab = 'comparison' | 'summary' | 'ages'

/** The charts' heights in CSS px (the one frame at his window, measured on `retired` and `date`). */
export const CLAIMS_PAIR_HEIGHT = 212
export const CLAIMS_SUMMARY_HEIGHT = 240
/** THE TIGHT PAGE, at his window: a plan opened in a later year than its first has the re-entry banner above the page, and one
 *  still working beside one whose Social Security has started has the longest notes. There the notes run on as one paragraph,
 *  and Summary's chart is this much shorter (measured on `?vault=yearrec`, 33.8 px past the frame before, and `datestale`).
 *  Where someone has STARTED, that line and the one on which ages are the same open the paragraph: beside the chart they take
 *  three or four narrow lines each and stand taller than it. With no one started the column has the room, and moving the ages'
 *  line cost `datestale` its frame (737 of 731). */
const CLAIMS_TIGHT_SUMMARY_TRIM = 46
/** The same for Comparison's charts, whose notes can also name a blank birth month (`datestale` stood 6.4 px past the frame). */
const CLAIMS_TIGHT_PAIR_TRIM = 12
/** On the phone (a scrolling page, no one-frame law) the charts stand taller: at his window's height the legend's two
 *  rows and the axis title left the running totals a plot so short its dollar ticks piled on each other. */
export const CLAIMS_PHONE_HEIGHT = 320

const TABS = [
  { id: 'comparison', label: copy.claimsTabComparison },
  { id: 'summary', label: copy.claimsTabSummary },
] as const
const AGES_TAB = { id: 'ages', label: copy.claimsTabAges } as const

export type SocialSecurityPage =
  /** No figure yet (the answer working, withheld or failed), or no one has a benefit. */
  | ({ readonly kind: 'words' } & PageWords)
  /** Everyone with a benefit already claims it. */
  | { readonly kind: 'settled'; readonly view: ClaimsSettledView }
  | { readonly kind: 'choices'; readonly comparison: ClaimsComparisonView; readonly summary: ClaimsSummaryView; readonly steps: ClaimsSteps; /** The search over every age. */ readonly ages: AgesView; /** The page's words need the tight form ({@link CLAIMS_TIGHT_SUMMARY_TRIM}). */ readonly tight: boolean; /** Someone's Social Security has started. */ readonly started: boolean }

export interface SocialSecurityProps {
  /** "Today's dollars" beside the folder tabs opens the Display drawer (RC18); absent, the plain words. */
  readonly onDisplay?: () => void
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly page: SocialSecurityPage
  /** The household's own cut, said over every state of the page while it is on, beside "Today's dollars" so the page keeps
   *  its one frame; null with none. */
  readonly cutLine: string | null
  readonly tab: ClaimsTab
  readonly onTab: (tab: ClaimsTab) => void
  readonly chart: ClaimsChart
  readonly onChart: (chart: ClaimsChart) => void
  readonly onPickA: (id: StrategyId) => void
  readonly onPickB: (id: StrategyId) => void
  /** The search's door on Comparison: opens the tab, and starts the search where none has run. */
  readonly onSearchDoor: () => void
  readonly onSearch: () => void
  readonly onSearchCancel: () => void
  /** Open the ages found as a what-if in the Action items tray; absent where the page can't. */
  readonly onTryAges?: () => void
  readonly trayOpen: boolean
  readonly onTrayOpen: (open: boolean) => void
  /** A still-needed fact's door in the page's words: its drawer, opened over this page. */
  readonly onOpenFact: (door: DrawerTarget) => void
}

const TRAY_ID = 'b9-claims-steps'

/** A point's spoken sentence: the axis's title and number (whose age, or the year), the series' name, its figure. */
const pointWordsFor = (axisTitle: string) => (axisNumber: number, name: string, dollars: number): string => slots.claimsYearPoint(axisTitle, axisNumber, name, formatDeltaDollar(dollars))
const figure = (dollars: number): string => slots.claimsFigure(formatDeltaDollar(dollars))
/** The same figure in the axis's `mm` dialect, three figures: a phone's narrow plot has no room for the full one. */
const compactFigure = (dollars: number): string => slots.claimsFigure(compactDollars(dollars))

function Lines({ lines, hook, className = 'text-label text-stone-600' }: { readonly lines: readonly string[]; readonly hook: string; readonly className?: string }) {
  return (
    <>
      {lines.map((n) => (
        <p key={n} className={className} {...{ [`data-claims-${hook}`]: '' }}>
          {n}
        </p>
      ))}
    </>
  )
}

/** The notes under a chart: a line each, run on as one paragraph at his window, where the page is one frame. */
function Notes({ notes }: { readonly notes: readonly string[] }) {
  const runOn = useWide()
  return (
    <div className={runOn ? undefined : 'mt-3 flex flex-col gap-1'}>
      <Lines lines={runOn ? [notes.join(' ')] : notes} hook="note" />
    </div>
  )
}

function Metric({ hero, line, more, tight }: { readonly tight: boolean; readonly hero: string; readonly line: string; readonly more?: ReactNode }) {
  return (
    <div className={cn('flex flex-col gap-2 text-center', tight ? 'compact:gap-0' : 'compact:gap-1')} data-metrics="">
      <p className="text-[1.75rem] font-semibold text-stone-900 tabular-nums compact:text-[1.5rem]" data-claims-hero="">
        {hero}
      </p>
      {line !== '' ? (
        <p className="text-body text-stone-600" data-claims-hero-line="">
          {line}
        </p>
      ) : null}
      {more}
    </div>
  )
}

/** The search's door, in the words of where it stands. */
function SearchDoor({ ages, onPress }: { readonly ages: AgesView; readonly onPress: () => void }) {
  if (ages.kind === 'none') return <span aria-hidden="true" className="hidden laptop:block" />
  return (
    <div className="flex justify-center laptop:justify-start">
      <Button variant="secondary" size="sm" onClick={onPress} data-claims-search-door={ages.kind}>
        {ages.kind === 'running' ? ages.short : ages.kind === 'result' ? copy.claimsSearchSee : copy.claimsSearchPress}
      </Button>
    </div>
  )
}

function ComparisonBody({ view, tight, started, ages, onSearchDoor, chart, onChart, onPickA, onPickB }: { readonly view: ClaimsComparisonView; readonly tight: boolean; readonly started: boolean; readonly ages: AgesView; readonly onSearchDoor: () => void; readonly chart: ClaimsChart; readonly onChart: (c: ClaimsChart) => void; readonly onPickA: (id: StrategyId) => void; readonly onPickB: (id: StrategyId) => void }) {
  const wide = useWide()
  const fixedBelow = wide && tight && started
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-claims-comparison={view.kind} data-claims-chart={chart}>
      <div className="flex flex-col items-center gap-3 laptop:grid laptop:grid-cols-[1fr_auto_1fr]">
        <SearchDoor ages={ages} onPress={onSearchDoor} />
        <div className="flex justify-center">
          <ChartTitle items={CLAIMS_CHARTS} value={chart} onValueChange={onChart} />
        </div>
        <div className="flex justify-center laptop:justify-end" data-claims-pickers="">
          <PickerPair
            vsLabel={copy.probabilityVs}
            left={<Select label={copy.claimsPickerA} hideLabel items={view.items} value={view.a} onValueChange={onPickA} />}
            right={<Select label={copy.claimsPickerB} hideLabel items={view.items} value={view.b} onValueChange={onPickB} />}
          />
        </div>
      </div>
      {view.kind === 'words' ? (
        <div className="flex flex-col gap-2 py-8 text-center" data-claims-words="">
          <p className="text-body text-stone-900">{view.words}</p>
          <Lines lines={view.side} hook="side" />
        </div>
      ) : (
        <LoadingVeil loading={view.updating} label={copy.claimsRunsWaiting}>
          <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[7fr_3fr] laptop:items-center laptop:gap-10">
            <div role="group" aria-label={view.title} className="min-w-0" data-claims-pair="">
              <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
                <Suspense fallback={<div aria-hidden="true" className="h-53" />}>
                  <ClaimPair
                    chartId={view.chart === 'annual' ? 'claims-annual' : 'claims-cumulative'}
                    kind={view.chart}
                    series={view.series}
                    axisTitle={view.axisTitle}
                    axisOffset={view.axisOffset}
                    lattice={view.lattice}
                    axisDollar={view.axisDollar}
                    figure={wide ? figure : compactFigure}
                    pointWords={pointWordsFor(view.axisTitle)}
                    {...(view.crossing !== undefined ? { crossing: view.crossing } : {})}
                    words={{ ...chartWords(view.title), description: view.description }}
                    height={wide ? CLAIMS_PAIR_HEIGHT - (tight ? CLAIMS_TIGHT_PAIR_TRIM : 0) : CLAIMS_PHONE_HEIGHT}
                  />
                </Suspense>
              </ChartBoundary>
            </div>
            <Metric tight={tight} hero={view.hero} line={view.heroLine} more={<Lines lines={fixedBelow ? [] : view.fixed} hook="side" />} />
          </div>
          <Notes notes={fixedBelow ? [...view.fixed, ...view.notes] : view.notes} />
        </LoadingVeil>
      )}
    </div>
  )
}

function SummaryBody({ view, tight }: { readonly view: ClaimsSummaryView; readonly tight: boolean }) {
  const wide = useWide()
  // On a tight page the column beside the chart sets the height, so all its small lines join the wide notes.
  const linesBelow = wide && tight
  if (view.kind === 'words') {
    return (
      <div className="flex flex-col gap-2 py-12 text-center" data-claims-summary="words">
        <p className="text-body text-stone-900">{view.words}</p>
        <Lines lines={view.side} hook="side" />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-claims-summary="bars">
      <h2 className="text-center text-chart-title font-regular text-plum">{view.title}</h2>
      <LoadingVeil loading={view.updating} label={copy.claimsRunsWaiting}>
        {/* On the phone the costs come before the bars, whose odds they price, as on Stress Test. */}
        {view.table !== undefined && !wide ? <StyleTable table={view.table} wide={false} hook="claims" /> : null}
        <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[7fr_3fr] laptop:items-center laptop:gap-10">
          <div role="group" aria-label={view.title} className="min-w-0" data-claims-bars="">
            <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
              <Suspense fallback={<div aria-hidden="true" className="h-60" />}>
                <ClaimSummaryBars
                  chartId="claims-summary"
                  bars={view.bars.map((b) => ({ id: b.id, name: b.name, total: b.total, figure: wide ? b.figure : b.compactFigure, odds: b.odds, role: b.role, point: b.point }))}
                  names={{ alternative: copy.claimsBarsOther, compared: copy.claimsStrategyPlan }}
                  narrow={!wide}
                  lattice={view.lattice}
                  axisDollar={view.axisDollar}
                  words={{ ...chartWords(view.title), description: view.description }}
                  height={wide ? CLAIMS_SUMMARY_HEIGHT - (tight ? CLAIMS_TIGHT_SUMMARY_TRIM : 0) : CLAIMS_PHONE_HEIGHT}
                />
              </Suspense>
            </ChartBoundary>
          </div>
          <Metric
            tight={tight}
            hero={view.hero}
            line={view.heroLine}
            more={
              <>
                {view.oddsLine !== '' ? (
                  <p className="text-body text-stone-900" data-claims-odds-line="">
                    {view.oddsLine}
                  </p>
                ) : null}
                {linesBelow ? null : <Lines lines={[...view.side, ...view.fixed]} hook="side" />}
              </>
            }
          />
        </div>
        {view.table !== undefined && wide ? <StyleTable table={view.table} wide hook="claims" /> : null}
        <Notes notes={linesBelow ? [...view.side, ...view.fixed, ...view.notes] : view.notes} />
      </LoadingVeil>
    </div>
  )
}

/** The pairs side by side at his window; on the phone one block a pair, since three columns of figures don't fit it. */
function AgesFigures({ table }: { readonly table: AgesTable }) {
  const wide = useWide()
  if (!wide) {
    return (
      <div className="flex flex-col gap-5 text-body text-stone-900 tabular-nums" data-claims-ages-table="">
        {table.heads.map((h, i) => (
          <section key={h.name}>
            <h3 className="font-semibold">{h.name}</h3>
            <p className="text-label text-stone-600">{h.ages}</p>
            <dl className="mt-1">
              {table.rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-4 border-b border-stone-300 py-2">
                  <dt>{r.label}</dt>
                  <dd className="text-right whitespace-nowrap">{r.cells[i]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    )
  }
  const cell = 'border-b border-stone-300 px-2 py-2 text-right align-top first:text-left'
  return (
    <table className="w-full border-collapse text-body text-stone-900 tabular-nums" data-claims-ages-table="">
      <thead>
        <tr>
          <td className={cell} />
          {table.heads.map((h) => (
            <th key={h.name} scope="col" className={cn(cell, 'font-semibold')}>
              {h.name}
              <span className="block text-label font-regular text-stone-600">{h.ages}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r) => (
          <tr key={r.label}>
            {/* Beside three pairs the row names hold one line and the heads give way: with names longer than "Alex" and "Sam" both wrapped. */}
            <th scope="row" className={cn(cell, 'font-regular', table.heads.length > 2 && 'whitespace-nowrap')}>
              {r.label}
            </th>
            {r.cells.map((c, i) => (
              <td key={table.heads[i]!.name} className={cell}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Holds the tab's focus: each of its buttons goes as the search moves on, so a keyboard reader who pressed one is left at the
 *  tab's own top, never at the page's. */
function AgesBody(props: Parameters<typeof AgesState>[0]) {
  const top = useRef<HTMLDivElement>(null)
  const { kind } = props.view
  useEffect(() => {
    if (document.activeElement === null || document.activeElement === document.body) top.current?.focus({ preventScroll: true })
  }, [kind])
  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <AgesState {...props} />
    </div>
  )
}

function AgesState({ view, onSearch, onCancel, onTry }: { readonly view: AgesView; readonly onSearch: () => void; readonly onCancel: () => void; readonly onTry: (() => void) | undefined }) {
  const wide = useWide()
  if (view.kind === 'none') return null
  if (view.kind === 'result') {
    return (
      <div className="flex flex-col gap-4 compact:gap-3" data-claims-ages="result">
        {/* A third pair of ages needs the wider side: at 4 to 6 its row names and the ages in its heads wrap, 48 px more
            (`?vault=yeartwostops`). At 3 to 7 the words' own side wraps instead. */}
        <div className={cn('flex flex-col gap-6 laptop:grid laptop:items-center laptop:gap-10', view.table.heads.length > 2 ? 'laptop:grid-cols-[1fr_2fr]' : 'laptop:grid-cols-[4fr_6fr]')}>
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-[1.75rem] font-semibold text-balance text-stone-900 tabular-nums compact:text-[1.5rem]" data-claims-ages-hero="">
              {view.hero}
            </p>
            <Lines lines={view.lines} hook="ages-line" className="text-body text-stone-600" />
            {view.found !== null && onTry !== undefined ? (
              <Button className="mt-1" onClick={onTry} data-claims-ages-try="">
                {copy.claimsSearchTry}
              </Button>
            ) : null}
          </div>
          <AgesFigures table={view.table} />
        </div>
        {wide ? (
          <div className="flex flex-col gap-1">
            {view.wide.inSight.length > 0 ? <Lines lines={[view.wide.inSight.join(' ')]} hook="note" /> : null}
            <details className="text-label text-stone-900" data-claims-ages-how="">
              <summary className="cursor-pointer text-blue-ink underline-offset-4 hover:underline">{copy.claimsSearchHow}</summary>
              <div className="flex flex-col gap-1 pt-2">
                <Lines lines={view.wide.counted.map((p) => p.join(' '))} hook="note" />
              </div>
            </details>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <Lines lines={[...view.notes, ...view.planNotes]} hook="note" />
          </div>
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center" data-claims-ages={view.kind}>
      {view.kind === 'running' ? (
        <>
          <p className="text-body text-stone-900 tabular-nums" data-claims-ages-progress="">
            {view.line}
          </p>
          <div role="progressbar" aria-label={copy.claimsSearchPress} aria-valuemin={0} aria-valuemax={view.of} aria-valuenow={view.done} className="h-2 w-full max-w-90 overflow-hidden rounded-full bg-stone-200">
            <div className="h-full origin-left bg-blue-ink transition-transform duration-200 ease-settle motion-reduce:transition-none" style={{ transform: `scaleX(${view.done / view.of})` }} />
          </div>
          <Button variant="neutral" onClick={onCancel} data-claims-ages-cancel="">
            {copy.claimsSearchCancel}
          </Button>
        </>
      ) : (
        <>
          <Lines lines={view.lines} hook="ages-line" className="max-w-prose text-body text-stone-900" />
          {view.kind === 'offer' ? (
            <Button onClick={onSearch} data-claims-ages-start="">
              {copy.claimsSearchPress}
            </Button>
          ) : null}
        </>
      )}
    </div>
  )
}

function Steps({ steps }: { readonly steps: ClaimsSteps }) {
  return (
    <div className="flex flex-col gap-4 laptop:col-span-2" data-claims-steps="">
      <h3 className="text-body font-semibold text-stone-900">{steps.heading}</h3>
      <ol className="flex flex-col">
        {steps.steps.map((s, i) => (
          <li key={s} className="border-b border-stone-300 py-3 text-body text-stone-900 tabular-nums" data-claims-step="">
            {`${i + 1}. ${s}`}
          </li>
        ))}
      </ol>
      <p className="text-label text-stone-600">{steps.note}</p>
      {steps.asOf !== undefined ? (
        <p className="text-label text-stone-600" data-claims-as-of="">
          {steps.asOf}
        </p>
      ) : null}
    </div>
  )
}

export function SocialSecurity({ headingRef, page, cutLine, tab, onTab, chart, onChart, onPickA, onPickB, onSearchDoor, onSearch, onSearchCancel, onTryAges, trayOpen, onTrayOpen, onDisplay, onOpenFact }: SocialSecurityProps) {
  const choices = page.kind === 'choices'
  const searchable = page.kind === 'choices' && page.ages.kind !== 'none'
  // A plan edited until no age is left to search drops the tab he was on.
  const shownTab = tab === 'ages' && !searchable ? 'comparison' : tab
  const body =
    page.kind === 'words' ? (
      page.missing !== undefined ? (
        <MissingFactsWords view={page.missing} onOpen={onOpenFact} data-claims-page="words" />
      ) : (
        <p className="py-12 text-center text-body text-stone-900" data-claims-page="words">
          {page.words}
        </p>
      )
    ) : page.kind === 'settled' ? (
      <div className="flex flex-col gap-2 py-8 text-center" data-claims-page="settled">
        {page.view.lines.map((l, i) => (
          <p key={l} className={i === 0 ? 'text-body font-semibold text-stone-900' : 'text-body text-stone-900'} data-claims-settled="">
            {l}
          </p>
        ))}
        <div className="mt-3 flex flex-col gap-1">
          <Lines lines={page.view.notes} hook="note" />
        </div>
      </div>
    ) : shownTab === 'comparison' ? (
      <ComparisonBody view={page.comparison} tight={page.tight} started={page.started} ages={page.ages} onSearchDoor={onSearchDoor} chart={chart} onChart={onChart} onPickA={onPickA} onPickB={onPickB} />
    ) : shownTab === 'ages' ? (
      <AgesBody view={page.ages} onSearch={onSearch} onCancel={onSearchCancel} onTry={onTryAges} />
    ) : (
      <SummaryBody view={page.summary} tight={page.tight} />
    )
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="social-security" data-claims-tab={choices ? shownTab : undefined}>
      <PageFrame
        title={copy.shellPageSocialSecurity}
        headingRef={headingRef}
        intro={copy.claimsIntro}
        valuesNote={
          cutLine === null ? (
            <DisplayDoor onOpen={onDisplay} />
          ) : (
            <span className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <DisplayDoor onOpen={onDisplay} />
              <span data-ss-cut="">{cutLine}</span>
            </span>
          )
        }
        {...(choices ? { tabs: { label: copy.claimsTabsLabel, items: searchable ? [...TABS, AGES_TAB] : TABS, value: shownTab, onValueChange: onTab } } : {})}
        {...(choices
          ? {
              handle: { label: copy.trayHandle, open: trayOpen, onOpenChange: onTrayOpen, controls: TRAY_ID },
              tray: (
                <Tray id={TRAY_ID} open={trayOpen} onOpenChange={onTrayOpen} title={copy.trayHandle} closeLabel={copy.trayClose}>
                  <Steps steps={page.steps} />
                </Tray>
              ),
            }
          : {})}
      >
        {body}
      </PageFrame>
    </div>
  )
}
