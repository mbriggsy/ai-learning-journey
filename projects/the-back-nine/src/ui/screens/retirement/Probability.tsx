/**
 * src/ui/screens/retirement/Probability.tsx: the Probability tab's panel (plan docs/plans/6-rightcapital-ui-plan.md, RC4;
 * ref 2.7; `rc-analysis/probability-tab-retirement-analysis__…png`, `FRAME_plan-picker-dropdown-above-gauge.png`,
 * `FRAME_probability-refresh-loading-state.png`). Draws `probabilityView.ts`'s view and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: two equal halves, each with its picker (or its name) above its ring, the ring beside
 * its balance bar on the retired route; the alternative on the LEFT (green, solid: plan 4.0's colour roles), the plan it
 * is compared against on the RIGHT (blue, hatched). B9 adds the key-metric column beside the halves (the page's answer
 * in words: the spend clause, the difference line, the state clause), which stacks under them below the 68rem seam.
 * The chart title's menu switches to "Odds by stop year" on the working route. A run in flight fades its half under
 * "Loading…" and keeps its numbers (`LoadingVeil`, no spinner, no skeleton).
 *
 * The balance bar and the odds chart ride Highcharts' lazy chunk (Snapshot's rule): jsdom and the shell's other pages
 * never evaluate it.
 */
import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowUpRight, SquarePen } from 'lucide-react'
import { Button, ChartTitle, LoadingVeil, Ring, Select } from '../../kit'
import { verdictDescribedBy } from '../../disclaimerId'
import { copy, slots } from '../../copy'
import { MissingFactLines } from '../MissingFactLines'
import type { DrawerTarget } from '../profile/profileView'
import type { BarsView, HalfView, LeftPick, ProbabilityChart, ProbabilityView, ReadingRow, RightPick, RuleDateView, RuleFactsGroup } from './probabilityView'
import { ChartBoundary } from '../ChartBoundary'

const BalanceBar = lazy(() => import('@viz/charts/BalanceBar').then((m) => ({ default: m.BalanceBar })))
const OddsByStopYear = lazy(() => import('@viz/charts/OddsByStopYear').then((m) => ({ default: m.OddsByStopYear })))

const BAR_HEIGHT = 160

export type ReadingView = Extract<ProbabilityView, { kind: 'reading' }>

export interface ProbabilityPanelProps {
  readonly view: ReadingView
  readonly onPick: (pick: LeftPick) => void
  /** The right picker (RC5's two-up). */
  readonly onPickCompared: (pick: RightPick) => void
  /** The pencil beside the right picker: the plan list drawer. */
  readonly onOpenPlanList: () => void
  readonly onChart: (chart: ProbabilityChart) => void
  /** The door the record note's words name (the Tax Strategies page). */
  readonly strategies: { readonly href: string; readonly onOpen: () => void }
  /** The page's one R13 caveat, handed in where it closes the key-metric column (`view.caveatSeat === 'metrics'`, gap 9's
   *  U7); absent, it sits at the panel's foot (`Analysis.tsx`). */
  readonly caveat?: ReactNode
}

/** The bars' one visible title (measured ruling 5, b9-100; the chair's rounds 2 and 3): one line over both halves, where
 *  a side shown holds a spending style, in the scoped words (true of a side that keeps pace too). Hidden from assistive
 *  tech: each chart's own accessible title and description already speak these words. */
function BarsTitle({ bars }: { readonly bars: BarsView | undefined }) {
  if (bars?.title === undefined) return null
  return (
    // The bars' own size (12 px, the axis's), and in compact mode half the column's gap under it: the frame's whitespace
    // rung (the style-only landing's captions sat 3.3 px past his window without it).
    <p aria-hidden="true" className="text-center text-axis text-stone-600 compact:-mb-1" data-bar-title="">
      {bars.title}
    </p>
  )
}

function Bar({ bars, half }: { readonly bars: BarsView | undefined; readonly half: HalfView }) {
  if (bars === undefined) return null
  const figure = bars.figures[half.side]
  // This side's scale: the one both share (the default), or its own (the Display drawer's "same scale" off).
  const scale = bars.scales[half.side]
  if (figure === undefined || half.barMedian === undefined) {
    // The bar's seat stays reserved while its side has no figure, so the landing moves nothing beside it.
    return <div aria-hidden="true" className="w-36 shrink-0" data-bar-seat="" />
  }
  return (
    <div className="w-36 shrink-0" data-bar={half.side}>
      <ChartBoundary fallback={<p className="text-label text-stone-600">{copy.chartLoadFailed}</p>}>
      <Suspense fallback={<div aria-hidden="true" className="h-50" />}>
        <BalanceBar
          role={half.side}
          median={half.barMedian}
          lattice={scale.lattice}
          figure={figure}
          axisDollar={scale.axisDollar}
          sideName={half.title}
          point={slots.probabilityBarPoint(half.title, figure)}
          description={bars.description}
          words={{ title: bars.label, credits: copy.chartCredits, end: copy.chartEnd, legend: copy.chartLegend, legendItem: copy.chartLegendItem }}
          height={BAR_HEIGHT}
        />
      </Suspense>
      </ChartBoundary>
    </div>
  )
}

/** A line that holds its widest forms hidden in the same cell, so a new form (a count landing, a caption changing
 *  state) never moves what sits below it. `row`: one of a half's one-line rows, whose forms are held past the phone tier
 *  only, as the facts' are: on the phone "Without Floor and Ceiling: better than 9 in 10" takes two lines, a blank one under
 *  every shorter count. */
function Reserved({ text, reserve, className, id, row = false, ...rest }: { readonly text: string; readonly reserve: readonly string[]; readonly className: string; readonly id?: string; readonly row?: boolean } & Record<`data-${string}`, string>) {
  return (
    <p className={`grid ${className}`} {...(id !== undefined ? { id } : {})} {...rest}>
      <span className="col-start-1 row-start-1">{text}</span>
      {reserve.map((r) => (
        <span key={r} aria-hidden="true" className={`invisible col-start-1 row-start-1 ${row ? 'hidden wide:block' : ''}`}>
          {r}
        </span>
      ))}
    </p>
  )
}

/** The rule's caption and, where one prints, what the style costs on the line above it. The widest forms stand hidden in the
 *  same cell: each caption form alone, and the price with each caption it can stand over. So a landing moves
 *  nothing below, and a half that prints no price holds no line for it (no gap between the two either: the caption alone is
 *  as tall, so the two halves' rows stay level). The price's form is held past the phone tier only, as the facts' is: in a
 *  narrow half it is a line taller than any caption, a blank line under every half that prints none. The caption fills what
 *  its forms hold, so its box ends where the stack does whichever form shows. Still working no caption stands here, so the
 *  price is alone, or there is nothing to draw. */
function RuleCaption({ caption, rule }: { readonly caption: string; readonly rule: NonNullable<ReadingRow['rule']> }) {
  if (caption === '' && rule.price === null && rule.captionReserve.length === 0 && rule.priceReserve.length === 0) return null
  return (
    <div className="grid">
      <div className="col-start-1 row-start-1 flex flex-col">
        {rule.price !== null ? (
          <p className="text-label text-stone-900" data-half-price="">
            {rule.price}
          </p>
        ) : null}
        {caption !== '' || rule.captionReserve.length > 0 ? (
          <p className="grow text-label text-stone-600" data-rule-caption="">
            <span>{caption}</span>
          </p>
        ) : null}
      </div>
      {rule.captionReserve.map((r) => (
        <p key={r} aria-hidden="true" className="invisible col-start-1 row-start-1 text-label">
          {r}
        </p>
      ))}
      {rule.priceReserve.map((r) => (
        <div key={`${r.price} ${r.caption}`} aria-hidden="true" className="invisible col-start-1 row-start-1 hidden flex-col text-label wide:flex" data-half-price-reserve="">
          <p>{r.price}</p>
          {r.caption !== '' ? <p>{r.caption}</p> : null}
        </div>
      ))}
    </div>
  )
}

/** One row of the half's block. Rows are keyed by their kind (gap 9's U7), never by their text: a count change must not
 *  remount the row. The rule's row carries its id (the ring is described by it, its price and caption included) and holds
 *  its reserve. */
function Row({ row, captionShared }: { readonly row: ReadingRow; readonly captionShared: boolean }) {
  // One quiet line about a half whose copy holds a style (`ReadingRowKind`): what its ring, or its ranking, leaves out.
  if (row.kind === 'rule-scope') {
    return (
      <p className="text-label text-stone-600" data-reading-row="" data-row-kind="rule-scope" data-rule-scope="">
        {row.text}
      </p>
    )
  }
  if (row.rule === undefined) {
    return (
      <div className="flex flex-col gap-0.5" data-reading-row="" data-row-kind={row.kind}>
        {/* A row whose words can change at a landing (the survivor and essentials rows under a rule row) holds its widest forms. */}
        {row.textReserve !== undefined ? <Reserved row text={row.text} reserve={row.textReserve} className="text-body text-stone-900" /> : <p className="text-body text-stone-900">{row.text}</p>}
        {row.notes.map((n) => (
          <p key={n} className="text-label text-stone-600">
            {n}
          </p>
        ))}
      </div>
    )
  }
  return (
    <div id={row.rule.id} className="flex flex-col gap-0.5" data-reading-row="" data-row-kind="rule" data-rule-row={row.rule.state}>
      <Reserved row text={row.text} reserve={row.rule.textReserve} className="text-body text-stone-900" />
      {captionShared ? null : <RuleCaption caption={row.notes[0] ?? ''} rule={row.rule} />}
    </div>
  )
}

/** One side's four facts (gap 9's U7): a section headed by the side, the rule and the count, the facts as a description
 *  list, fading with the row while its run is in flight, its widest forms held hidden under it. */
function FactsGroup({ group }: { readonly group: RuleFactsGroup }) {
  const id = `probability-rule-facts-${group.side}`
  const place = group.side === 'both' ? 'wide:col-span-2' : group.side === 'alternative' ? 'wide:col-start-1' : 'wide:col-start-2'
  return (
    <section
      aria-labelledby={id}
      {...(group.loading ? { 'aria-busy': true } : {})}
      className={`grid text-left transition-opacity duration-200 ease-settle ${place} ${group.loading ? 'opacity-40' : ''}`}
      data-rule-facts-group={group.side}
    >
      <div className="col-start-1 row-start-1 flex flex-col gap-2">
        {/* An h2: the retired route's panel draws no other heading under the page's h1. */}
        <h2 id={id} className="text-body font-semibold text-stone-900">
          {group.heading}
        </h2>
        {/* The side's own Guardrails settings, which move the heading's count (U10's walk, C-W9). */}
        {group.settings !== undefined ? (
          <p className="text-label text-stone-600" data-rule-facts-settings="">
            {group.settings}
          </p>
        ) : null}
        {group.intro !== undefined ? <p className="text-label text-stone-600">{group.intro}</p> : null}
        {group.words !== undefined ? <p className="text-label text-stone-600">{group.words}</p> : null}
        {group.facts.length > 0 ? (
          <dl className="flex flex-col gap-2">
            {group.facts.map((f) => (
              <div key={f.label} className="flex flex-col gap-0.5" data-rule-fact="">
                <dt className="text-label font-semibold text-stone-900">{f.label}</dt>
                <dd className="text-label text-stone-600">{f.text}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {/* The reserve holds the group's height through a landing past the phone tier only. Once the halves stack (below
          `wide`) the tray's sheet shuts on Refresh and the reader is at the rings, so nothing they watch moves when a facts
          group grows; held room there was about 100 px of white after each group (the U7 walk's phone crop). */}
      {group.reserve.map((r) => (
        <div key={r.heading} aria-hidden="true" className="invisible col-start-1 row-start-1 hidden flex-col gap-2 wide:flex" data-rule-facts-reserve="">
          <p className="text-body font-semibold">{r.heading}</p>
          {r.settings !== undefined ? <p className="text-label">{r.settings}</p> : null}
          <p className="text-label">{r.intro}</p>
          {r.facts.map((f) => (
            <div key={f.label} className="flex flex-col gap-0.5">
              <p className="text-label font-semibold">{f.label}</p>
              <p className="text-label">{f.text}</p>
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}

/** Still working, what your plan's style does (`RuleDateView`): its caption, and over it, where the style was not worked out,
 *  the line that says so. Described by the R13 caveat, as the plan ring is. Nothing is held hidden: its words change only when
 *  the plan's own answer does, never at a what-if's landing. */
function RuleDateBlock({ rule }: { readonly rule: RuleDateView }) {
  return (
    <div
      id={rule.id}
      role="group"
      aria-label={rule.label}
      aria-describedby={verdictDescribedBy()}
      className="flex flex-col gap-0.5 text-left"
      data-rule-date={rule.state}
      {...(rule.provisional ? { 'data-rule-date-provisional': '' } : {})}
    >
      {rule.line !== null ? (
        <p className="text-body text-stone-900" data-rule-date-line="">
          {rule.line}
        </p>
      ) : null}
      <p className="text-label text-stone-600" data-rule-date-caption="">
        {rule.caption}
      </p>
    </div>
  )
}

/** The four facts block (the left column's last block on the rings view; after the notes on Odds by stop year). */
function FactsBlock({ groups }: { readonly groups: readonly RuleFactsGroup[] }) {
  return (
    <div className="grid grid-cols-1 gap-8 wide:grid-cols-2" data-rule-facts="">
      {groups.map((g) => (
        <FactsGroup key={g.side} group={g} />
      ))}
    </div>
  )
}

function Half({
  half,
  bars,
  header,
  sharedCaptionId,
  ruleDateId,
}: {
  readonly half: HalfView
  readonly bars: BarsView | undefined
  readonly header: React.ReactNode
  readonly sharedCaptionId: string | undefined
  /** The date route: your plan's style block (`RuleDateBlock`), which describes the compared ring where that ring is your plan's, after
   *  the row under it. */
  readonly ruleDateId?: string
}) {
  const ring = half.ring
  // The rule rows' caption, or still working the one price, stands once under both halves.
  const captionShared = sharedCaptionId !== undefined
  // The rule's row joins what the half's count is described by (R11): the count without the style, its price where one
  // prints and its caption, or what is said once under both halves; then, still working, your plan's style block; on your
  // plan's side, before the caveat.
  const rowId = half.rows.find((r) => r.kind === 'rule')?.rule?.id
  const ids = [rowId, rowId !== undefined ? sharedCaptionId : undefined, half.side === 'compared' ? ruleDateId : undefined].filter((id) => id !== undefined)
  const ruleIds = ids.length === 0 ? undefined : ids.join(' ')
  const describedBy = half.side === 'compared' ? verdictDescribedBy(ruleIds) : ruleIds
  return (
    // Compact mode's gaps a step tighter (the frame's whitespace rung, U10's fix round 2: 2 px a gap, so a styled pair's
    // rule captions close inside his window with the bars' title over the halves).
    <section className="flex min-w-0 flex-col items-center gap-3 text-center compact:gap-1.5" data-half={half.side} aria-label={half.title}>
      <div className="flex min-h-12 w-full items-end justify-center compact:min-h-10">{header}</div>
      <LoadingVeil loading={half.loading} label={copy.probabilityLoading}>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <div
            role="group"
            aria-label={half.title}
            {...(describedBy !== undefined ? { 'aria-describedby': describedBy } : {})}
            className="flex flex-col items-center gap-2"
            data-ring-half={half.side}
          >
            {ring.kind === 'face' ? (
              <Ring value={ring.face.arc} {...(ring.face.centre !== undefined ? { centre: ring.face.centre } : {})} caption={ring.face.caption} />
            ) : (
              <Ring value={undefined} caption={ring.caption} />
            )}
            {ring.kind === 'face' && ring.face.note !== undefined ? (
              <p className="text-label text-stone-600" data-ring-note="">
                {ring.face.note}
              </p>
            ) : null}
          </div>
          <Bar bars={bars} half={half} />
        </div>
      </LoadingVeil>
      {half.status !== undefined ? (
        <p className="text-label text-stone-600" data-half-status="">
          {half.status}
        </p>
      ) : null}
      {half.rows.length > 0 ? (
        // The rows as one block: their headlines read as one list (a split household's two rows, a gap apart, ran the
        // R13 caveat past his window).
        // A run in flight fades them with the ring (ref 2.7's refresh state): the numbers stay put until the new reading.
        <div className={half.loading ? 'flex flex-col gap-1 opacity-40 transition-opacity duration-200 ease-settle' : 'flex flex-col gap-1 transition-opacity duration-200 ease-settle'}>
          {half.rows.map((row) => (
            <Row key={row.kind} row={row} captionShared={captionShared} />
          ))}
        </div>
      ) : null}
      {half.stopgap !== undefined ? (
        <p className="text-label text-stone-600" data-survivor-stopgap="">
          {half.stopgap}
        </p>
      ) : null}
    </section>
  )
}

type CaptionSeat = 'halves' | 'metrics'

/**
 * Where the bars' caption sits at the laptop's two columns: under the halves it labels, unless the key-metric column has
 * the room and the halves' column does not (RC4b's landed fit: a landed what-if whose survivor line differs from the
 * plan's keeps a line in each half at half width, and `budget`'s halves then ran its handle 35 px past his window, while
 * `patypical`'s long state clause leaves the key-metric column the taller one). Measured before paint, so the page is
 * never drawn with the caption in the wrong seat; below the laptop seam the columns stack and it stays with the halves.
 * Layout only: the words, and their place in the reading order straight after the halves, never change.
 */
function useCaptionSeat(
  grid: RefObject<HTMLDivElement | null>,
  left: RefObject<HTMLDivElement | null>,
  right: RefObject<HTMLDivElement | null>,
  caption: RefObject<HTMLParagraphElement | null>,
  pinned: boolean,
): CaptionSeat {
  const [seat, setSeat] = useState<CaptionSeat>('halves')
  useLayoutEffect(() => {
    // A styled plan or side (gap 9's U7, measured by plant): the caption stays under the halves. In the key-metric
    // column it draws after the caveat that closes the column there, and ran the column past his window. The facts
    // block sits outside the measured left column, so it never enters this arithmetic.
    if (pinned) {
      if (seat !== 'halves') setSeat('halves')
      return
    }
    const g = grid.current
    const l = left.current
    const r = right.current
    const c = caption.current
    if (g === null || l === null || r === null || c === null) return
    if (getComputedStyle(g).display !== 'grid') {
      if (seat !== 'halves') setSeat('halves')
      return
    }
    const gap = 8
    const capH = c.offsetHeight + gap
    // The caption's height in the other seat: its lines scale with the width it is given there.
    const otherW = seat === 'halves' ? r.clientWidth : l.clientWidth
    const capOther = otherW > 0 ? Math.ceil((capH * c.offsetWidth) / otherW) : capH
    const leftBare = l.offsetHeight - (seat === 'halves' ? capH : 0)
    const rightBare = r.offsetHeight - (seat === 'metrics' ? capH : 0)
    const underHalves = Math.max(leftBare + (seat === 'halves' ? capH : capOther), rightBare)
    const inMetrics = Math.max(leftBare, rightBare + (seat === 'metrics' ? capH : capOther))
    // A margin either way, so two estimates a pixel apart never trade the seat back and forth.
    const next: CaptionSeat = seat === 'halves' ? (inMetrics + 8 < underHalves ? 'metrics' : 'halves') : underHalves + 8 < inMetrics ? 'halves' : 'metrics'
    if (next !== seat) setSeat(next)
  })
  return seat
}

function BarsCaption({ view, captionRef, className }: { readonly view: ReadingView; readonly captionRef: RefObject<HTMLParagraphElement | null>; readonly className: string }) {
  if (view.bars !== undefined) {
    return (
      <p ref={captionRef} className={className} data-bar-label="">
        {view.bars.caption}
        {/* Two bars on two scales: said with what the bars hold, so their heights are never read against each other. */}
        {view.bars.ownScales !== undefined ? <span data-bar-own-scales="">{` ${view.bars.ownScales}`}</span> : null}
      </p>
    )
  }
  if (view.barsNone !== undefined) {
    return (
      <p ref={captionRef} className={className} data-bar-label="" data-bar-none="">
        {view.barsNone}
      </p>
    )
  }
  return null
}

function Metrics({
  view,
  seat,
  captionRef,
  metricsRef,
  caveat,
}: {
  readonly view: ReadingView
  readonly seat: CaptionSeat
  readonly captionRef: RefObject<HTMLParagraphElement | null>
  readonly metricsRef: RefObject<HTMLDivElement | null>
  readonly caveat?: ReactNode
}) {
  const m = view.metrics
  // The first line is the answer's own (the spend clause, the date's odds, the nearest any year came), drawn in the column's
  // ink, unless none stands.
  const [first, ...rest] = m.noClause === true ? [undefined, ...m.lines] : m.lines
  return (
    <div ref={metricsRef} className="flex flex-col gap-3 text-left compact:gap-2" data-metrics="">
      {/* What the bars hold, when the halves keep lines of their own (`barsCaptionSeat`): first in the reading order,
          straight after the halves it labels on the phone, drawn last in the laptop's column. */}
      {seat === 'metrics' ? <BarsCaption view={view} captionRef={captionRef} className="text-left text-label text-stone-600 laptop:order-last" /> : null}
      {first !== undefined ? (
        // While its figure is pending the clause says so to assistive tech (aria-busy); the Shell speaks the figure once
        // it lands (the register's *Probability's spend figure lands with no word to a screen reader…*).
        m.clauseReserve === undefined ? (
          <p className="text-body text-stone-900" data-spend={m.spend} aria-busy={m.spend === 'pending' ? true : undefined}>
            {first}
          </p>
        ) : (
          <p className="grid text-body text-stone-900" data-spend={m.spend} aria-busy={m.spend === 'pending' ? true : undefined}>
            <span className="col-start-1 row-start-1">{first}</span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {m.clauseReserve}
            </span>
          </p>
        )
      ) : null}
      {/* Still working on a plan that holds a style: what it does, under the column's first line, or first where none stands. */}
      {view.ruleDate !== undefined ? <RuleDateBlock rule={view.ruleDate} /> : null}
      {/* The difference line's cell holds its longest form hidden, so a reading landing moves nothing below it. */}
      <p className="grid text-body font-semibold text-stone-900" data-difference="">
        <span className="col-start-1 row-start-1">{m.difference ?? ''}</span>
        <span aria-hidden="true" className="invisible col-start-1 row-start-1">
          {m.differenceReserve}
        </span>
      </p>
      {/* The subsidy-rules what-if's health line, its cell held at its widest from the first frame of that what-if. */}
      {m.health !== undefined ? (
        <p className="grid text-body text-stone-900" data-health="">
          <span className="col-start-1 row-start-1">{m.health.line ?? ''}</span>
          <span aria-hidden="true" className="invisible col-start-1 row-start-1">
            {m.health.reserve}
          </span>
        </p>
      ) : null}
      {rest.map((line) => (
        <p key={line} className="text-label text-stone-600">
          {line}
        </p>
      ))}
      {/* The footnote row (the Medicare residual and its extras appendix) closes the column: at his window the column has
          the room the panel's foot does not, and below the seam it stacks under the halves with the rest. */}
      {view.footnotes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-footnote="">
          {n}
        </p>
      ))}
      {/* A styled plan or side (gap 9's U7, the ruled seat): the R13 caveat closes the column, as on Confidence, inside
          the first frame at his window, where the panel's foot under the open facts is not. */}
      {caveat !== undefined ? <div className="mt-3 compact:mt-1">{caveat}</div> : null}
    </div>
  )
}

function OpenLink({ door, words }: { readonly door: { readonly href: string; readonly onOpen: () => void }; readonly words: string }) {
  return (
    <a
      href={door.href}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        door.onOpen()
      }}
      className="inline-flex items-center gap-1 text-label text-blue-ink underline-offset-2 hover:underline"
    >
      {words}
      <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
    </a>
  )
}

/** The panel's body for a reading. */
export function ProbabilityPanel({ view, onPick, onPickCompared, onOpenPlanList, onChart, strategies, caveat }: ProbabilityPanelProps) {
  const { alternative, compared } = view.halves
  // Odds by stop year's own measure of its width (null until it has one): its legend sits above the plot exactly where the
  // chart is narrow, and the key line goes with it. The viewport's tier and the chart's width part between about 768 and
  // 786 px, where the legend sat above the plot and the key line under about 2,000 px of bars (U11's part B look).
  const [oddsNarrow, setOddsNarrow] = useState<boolean | null>(null)
  const keyAbove = oddsNarrow === null ? 'wide:hidden' : oddsNarrow ? '' : 'hidden'
  const keyAmong = oddsNarrow === null ? 'hidden wide:block' : oddsNarrow ? 'hidden' : ''
  const picker = (
    <Select<LeftPick>
      label={view.picker.label}
      hideLabel
      items={view.picker.items}
      value={view.picker.value}
      onValueChange={onPick}
      className="w-56"
    />
  )
  // The right half's picker and, beside it, the pencil that opens the plan list (ref 2.7, `FRAME_plan-picker-dropdown-
  // above-gauge.png`): an icon with its word (never an icon alone), its full name for a screen reader.
  const comparedPicker = (
    <div className="flex flex-wrap items-end justify-center gap-2">
      <Select<RightPick>
        label={view.comparedPicker.label}
        hideLabel
        items={view.comparedPicker.items}
        value={view.comparedPicker.value}
        onValueChange={onPickCompared}
        className="w-56"
      />
      <Button
        variant="quiet"
        icon={<SquarePen size={18} strokeWidth={1.5} aria-hidden="true" />}
        aria-label={copy.planListOpenLabel}
        onClick={onOpenPlanList}
        data-plan-list-open=""
      >
        {copy.planListOpenWord}
      </Button>
    </div>
  )
  const gridRef = useRef<HTMLDivElement>(null)
  const leftRef = useRef<HTMLDivElement>(null)
  const metricsRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLParagraphElement>(null)
  const seat = useCaptionSeat(gridRef, leftRef, metricsRef, captionRef, view.caveatSeat === 'metrics')
  const sharedId = view.sharedRule?.id ?? view.sharedPrice?.id
  return (
    <div className="flex flex-col gap-4 compact:gap-3" data-probability={view.route}>
      {view.charts.length > 1 ? (
        <div className="flex justify-center">
          <ChartTitle items={view.charts} value={view.chart} onValueChange={onChart} />
        </div>
      ) : null}
      {view.chart === 'odds' && view.odds !== undefined ? (
        <div className="flex flex-col gap-3" data-odds-chart="">
          {view.odds.tag !== undefined ? <p className="text-label font-semibold text-stone-900">{view.odds.tag}</p> : null}
          {/* What the style costs, over the plot, where the lead above gives no date for the price to stand with. */}
          {view.odds.price !== undefined ? (
            <p className="text-label text-stone-900" data-odds-price="">
              {view.odds.price}
            </p>
          ) : null}
          {/* The chart's key line, where the style's curve is drawn: above the plot wherever the chart is narrow, beside the
              legend that sits there too, since the bars run to about 2,000 px; elsewhere it keeps its place among the notes.
              Before the chart has measured itself, the phone's tier stands in for its width. */}
          {view.odds.key !== undefined ? (
            <p className={`text-label text-stone-600 ${keyAbove}`} data-odds-key="">
              {view.odds.key}
            </p>
          ) : null}
          {/* Years down the side, so every stop year and every label reads whole at the phone's width too: no sideways
              scroll inside the chart (`oddsByStopYearOptions.ts` has the layout's reasons). */}
          {/* The chart is this view's answer, so it names the R13 caveat as its description (the plan's 4.0 R13 rule), as
              the rings view's plan ring does. */}
          <div role="group" aria-label={view.odds.labels.words.title} aria-describedby={verdictDescribedBy()} data-odds-frame="">
            <ChartBoundary fallback={<p className="text-body text-stone-600">{copy.chartLoadFailed}</p>}>
              <Suspense fallback={<div aria-hidden="true" className="h-85" />}>
                <OddsByStopYear series={view.odds.series} barRung={view.odds.barRung} labels={view.odds.labels} onNarrow={setOddsNarrow} />
              </Suspense>
            </ChartBoundary>
          </div>
          {/* Every style bar's price, always open (council P's Q3(c)): the words its tooltip says, so no reader has to hover,
              and a phone, which has no hover, shows them too. */}
          {view.odds.prices !== undefined ? (
            <ol aria-label={view.odds.prices.label} className="flex flex-col gap-2 text-label text-stone-900 tabular-nums" data-odds-prices="">
              {view.odds.prices.items.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          ) : null}
          {/* What your plan's style does: this view has no key-metric column, so the block sits under the chart, before its
              notes (the date-seat council's item 4). */}
          {view.ruleDate !== undefined ? <RuleDateBlock rule={view.ruleDate} /> : null}
          {view.odds.notes.map((n) => (
            <p key={n} className={n === view.odds?.key ? `text-label text-stone-600 ${keyAmong}` : 'text-label text-stone-600'}>
              {n}
            </p>
          ))}
        </div>
      ) : (
        <div ref={gridRef} className="flex flex-col gap-8 laptop:grid laptop:grid-cols-[3fr_2fr] laptop:items-start">
          <div className="flex flex-col gap-6 compact:gap-4">
            <div ref={leftRef} className="flex flex-col gap-3 compact:gap-2">
              <BarsTitle bars={view.bars} />
              <div className="grid grid-cols-1 gap-8 wide:grid-cols-2">
                <Half half={alternative} bars={view.bars} header={picker} sharedCaptionId={sharedId} />
                <Half
                  half={compared}
                  bars={view.bars}
                  header={comparedPicker}
                  sharedCaptionId={sharedId}
                  {...(view.ruleDate?.describesCompared === true ? { ruleDateId: view.ruleDate.id } : {})}
                />
              </div>
              {view.sharedNotes !== undefined || view.sharedTrim !== undefined || sharedId !== undefined || view.movedNotes !== undefined ? (
                <div className="flex flex-col gap-0.5 text-center" data-shared-notes="">
                  {/* The Essentials row's qualifier, first, right under the row it qualifies (U10's second read, B-L2). */}
                  {view.sharedTrim !== undefined ? (
                    <p className="text-label text-stone-600" data-shared-trim="">
                      {view.sharedTrim}
                    </p>
                  ) : null}
                  {/* The rule rows' caption, said once where both halves print the same one, first under them. */}
                  {view.sharedRule !== undefined ? (
                    <Reserved id={view.sharedRule.id} text={view.sharedRule.caption} reserve={view.sharedRule.reserve} className="text-label text-stone-600" data-rule-caption="" />
                  ) : null}
                  {/* Still working with no date: what the style costs, under the two rings whose count it buys. */}
                  {view.sharedPrice !== undefined ? (
                    <p id={view.sharedPrice.id} className="text-label text-stone-900" data-half-price="">
                      {view.sharedPrice.words}
                    </p>
                  ) : null}
                  {(view.sharedNotes ?? []).map((n) => (
                    <p key={n} className="text-label text-stone-600">
                      {n}
                    </p>
                  ))}
                  {/* A styled date plan's Medicare notes (the date-seat council's item 2): the affirmation, then the residual
                      and its extras appendix, both halves' household facts, after the notes the halves share. */}
                  {(view.movedNotes ?? []).map((n) => (
                    <p key={n} className="text-left text-label text-stone-600" data-moved-note="">
                      {n}
                    </p>
                  ))}
                </div>
              ) : null}
              {/* What the bars hold, under the halves they label (while every second line is said once there). */}
              {seat === 'halves' ? <BarsCaption view={view} captionRef={captionRef} className="text-center text-label text-stone-600" /> : null}
            </div>
            {/* The rule's four facts, open, the left column's last block (gap 9's U7): outside the measured column, so the
                bars' caption seat never counts them; on the phone they read after the caption and before the metrics. */}
            {view.facts !== undefined ? <FactsBlock groups={view.facts} /> : null}
          </div>
          <Metrics view={view} seat={seat} captionRef={captionRef} metricsRef={metricsRef} {...(caveat !== undefined ? { caveat } : {})} />
        </div>
      )}
      {view.recordNote !== undefined ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-stone-600" data-record-note="">
          <span>{view.recordNote.words}</span>
          <OpenLink door={strategies} words={copy.probabilityOpenStrategies} />
        </p>
      ) : null}
      {/* Odds by stop year has no key-metric column: the answer's notes (the Medicare-priced affirmation, the state clause)
          open its footnote row, the affirmation just above the residual it qualifies. */}
      {view.chart === 'odds'
        ? [...view.noteLines, ...view.footnotes].map((n) => (
            <p key={n} className="text-label text-stone-600" data-footnote="">
              {n}
            </p>
          ))
        : null}
      {/* The rule's four facts on Odds by stop year (gap 9's U7): after the notes, so the block's "facts below" holds. */}
      {view.chart === 'odds' && view.facts !== undefined ? <FactsBlock groups={view.facts} /> : null}
    </div>
  )
}

/** The panel's body while the answer is not a reading: the computing frame, the retry, the missing facts. */
export function ProbabilityWaiting({ view, onOpenFact }: { readonly view: Exclude<ProbabilityView, { kind: 'reading' }>; readonly onOpenFact: (door: DrawerTarget) => void }) {
  switch (view.kind) {
    case 'pending':
      return (
        <div className="flex flex-col items-center gap-4 py-8" data-probability="pending">
          <Ring value={undefined} caption={view.words} />
        </div>
      )
    case 'compute-error':
      return (
        <div className="flex flex-col items-center gap-4 py-8" data-probability="error">
          <p className="text-body text-stone-900">{view.words}</p>
          <Button variant="secondary" onClick={view.onRetry}>
            {view.retry}
          </Button>
        </div>
      )
    case 'fallback':
      return (
        <div className="flex flex-col gap-2 py-8" data-probability="fallback">
          <p className="text-body font-semibold text-stone-900">{view.missing.lead}</p>
          <MissingFactLines view={view.missing} onOpen={onOpenFact} />
        </div>
      )
  }
}
