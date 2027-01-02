/**
 * src/ui/screens/retirement/comparisonsView.ts: Retirement → Analysis → Comparisons, the pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC17; ref 2.10; `rc-analysis/comparisons-tab-retirement-analysis__…10-46-33.png`,
 * `FRAME_comparisons-assets-at-retirement-bars.png`, `FRAME_comparisons-taxes-overlap-area.png`). `Comparisons.tsx` draws
 * what this returns and decides nothing.
 *
 * THREE CHARTS, picked by the chart title's menu, each over the two sides' rows in one named future (`analysisRuns.ts`):
 * - invested assets over time: each row's year-end total (the engine's own `ledgerRowEndTotal`, the buckets plus each inherited IRA), the two sides as
 *   overlapping areas (the alternative solid green, the compared plan an outline with a dashed top line, each line ending
 *   in its figure). A run whose money ran out ends at its zero close, labelled "Money ran out in <year>", never "~$0".
 *   The metric compares the two at the last year BOTH rows reach (a ran-out run's close there is zero: the money gone),
 *   naming that year and the ages in it (insight 175). In the steady market your plan's many-futures middle in the year
 *   its steady line ends is named too, computed and only where the two print apart (`steadyBesideMiddle`): in the steady
 *   caption where the one path runs low, in the metric where it runs high. This is the one chart that prints the steady
 *   path's end figure, so the one place its gap from Snapshot's fan and Probability's bar can be read.
 * - income tax each year: `taxPaid`, headed "Income tax", the page's one state clause in its notes (plan 4.0). In a
 *   working year `taxPaid` is only what savings' own income adds ON TOP OF PAY (the tax on pay rides the pay check, and
 *   a state's tax on pay sits inside W); in a retired year it is the tax on the year's Social Security, other income,
 *   withdrawals and any Roth conversion together. So two sides' years compare (`taxYears`, milestone 4's review, X1 and
 *   round 2's R2F1) where both are retired (each figure `taxPaid`), or both work: each figure is
 *   `taxPaid + workingYear.taxOnOutsideIncome`, what the run itself charges as income tax (a claim age or a deposit moves
 *   its own tax into the pay check's part). Every date answer's run carries W (council wf_4e81f0de-84e retired the no-W
 *   arms: a total on taxPaid alone over the same pay check, and words where the pay checks differed). A year where work
 *   has stopped in one side but not the other can't be compared. The total and both
 *   lines run over ONE unbroken window of the same per-year figure, the comparable years after the last year that can't
 *   be (a gap in the window would draw a line across years it never counted); the window is named, and a note says which
 *   years before it can't be compared and why. A Roth conversion before the window prints no total at all (a total
 *   would leave the conversion's tax out), unless it falls in a comparable year whose figures match; no window prints
 *   words, never a total. Your plan alone keeps its years after work stops, with a note naming any income tax its savings
 *   add while it still works. A money-ran-out row's tax is what the year asked for, so it draws no point and counts in no
 *   total. Where the tax on pay is spoken of, its pointer is gated on Cash Flows' own test for drawing the "Pay check's
 *   income tax" column (A4).
 * - invested assets as retirement begins: two bars, each side's OPENING total in its own first retired year (its stop
 *   year, which a what-if can move; row one on the all-retired route), each named with its year and its ages, drawn on
 *   ONE scale (insight 169: `KindBars` keys its chart on the picture). Equal bars say nothing moved (insight 174). On
 *   the all-retired route row one's opening is the balance the household entered: the chart is "Your savings today",
 *   its figures exact with no "~" and no market (X4). A side whose money runs out says so in the notes (O2).
 *
 * A STYLE-ONLY PAIR (KTD16, gap 9's U7): the two sides differ only in their spending style (`AnalysisInput.styleOnly`,
 * Probability's own pair test). No table lane carries a spending rule, so both lines are one run, and wherever a metric
 * would say the two hold or pay about the same, `styleOnlyLine` says instead that these charts draw both with spending as
 * entered, and where the rule is read. On the third chart the reason is its own: a spending rule changes nothing before
 * work stops, so both begin with the one figure. A comparison that does differ keeps its own sentence.
 *
 * A PLAN THAT HOLDS A SPENDING STYLE: the assets chart's bold sentence opens on how its lines spend ("With spending as
 * entered, …"; `opensOnBasis`), before its first dollar or year, and its run-out share gives the count with the style and
 * the one without it (`slots.styledRunOutsWhole`), or, the style not worked out, says it is the count without it: read
 * after a figure, the basis comes too late, the figure already taken for the plan with its style. A pair whose
 * lead, or whose style-only line, has said it first adds nothing.
 *
 * WITH NO WHAT-IF OPEN beside your plan there is one side: your plan alone, and a line saying how to set something
 * beside it (never a second line copied from the first). The net worth chart is left out: no what-if changes a
 * home's worth, and Cash Flows' Net worth tab shows either side (the loans are listed on Net Worth and Balance Sheet, gap
 * 4's U13; their payments are inside each side's spending).
 *
 * READ-ONLY: the view carries no write action on any tab (it has no door at all).
 */
import { buildYTicks, niceLattice, type DollarLattice } from '@viz/bandData'
import { COHORT_FADE } from '@viz/cohort'
import type { KindBar } from '@viz/charts/kindBarsOptions'
import type { PairSeries, YearPoint } from '@viz/charts/stackedAreasOptions'
import { isDepleted, type LedgerYearRow, type WorkingYearStateTaxReading } from '@shared/model'
import { copy, slots } from '../../copy'
import { formatDeltaDollar, formatEnteredDollar, mmAxisFormatterFor, subtractableDollarBlock } from '../../money'
import { stopTimesOf, stopsAlike } from '../../workbench/tableRun'
import { tableFigure } from '../../workbench/yearTableChrome'
import { comparisonAxis, type ComparisonAxis } from '../tax/taxRunsView'
import {
  agesIn,
  direction,
  endOf,
  endTotal,
  firstRetiredT,
  futureCaption,
  futureNotes,
  gateSides,
  lastSharedYear,
  paidRows,
  planAloneSplit,
  planRunsTo,
  planStyleSplit,
  ranOutNote,
  retiredPaidRows,
  ruleScopeLead,
  startTotal,
  scopeLeadOf,
  styleOnlyLine,
  survivorIn,
  workingPaidRows,
  yearOf,
  type AnalysisInput,
  type PlanFan,
  type ReadySide,
} from './analysisRuns'
import { runOutShare } from '../../runOutShare'

export type ComparisonsChart = 'assets' | 'tax' | 'at-retirement'

export const COMPARISONS_CHARTS: readonly { readonly id: ComparisonsChart; readonly label: string }[] = [
  { id: 'assets', label: copy.cmpChartAssets },
  { id: 'tax', label: copy.cmpChartTax },
  { id: 'at-retirement', label: copy.cmpChartAtRetirement },
]

/** The menu on the all-retired route: the third chart is what each side holds today (X4). */
const spineCharts = (aged: number | undefined): typeof COMPARISONS_CHARTS =>
  COMPARISONS_CHARTS.map((c) => (c.id === 'at-retirement' ? { ...c, label: aged === undefined ? copy.cmpChartToday : copy.cmpChartStart } : c))

interface Menu {
  readonly charts: typeof COMPARISONS_CHARTS
  readonly chart: ComparisonsChart
  /** The notes column takes the wider share (`AnalysisRunsFrame`'s own escape for notes that outrun the chart): where
   *  the heirs' note prints (U10's second read, D-H4), measured at his window on `recbudgetguardrails`, the ACTION ITEMS
   *  handle went from 706.6 to 753.2 with the narrow column; and where your plan shown alone says its charts are drawn
   *  without its spending rule (`planStyleSplit`, U10's small read, R-H3), or its income tax chart carries the run-out
   *  note (`planAloneSplit`, the chair's R3b ruling). */
  readonly split?: 'notes'
  /** Which future the chart is drawn in, as its notes say it (`futureCaption`): the Market picker is described by it
   *  wherever the notes print it. Absent before the sides are ready. */
  readonly caption?: string
}

export type ComparisonsView =
  | (Menu & { readonly kind: 'words'; readonly words: string })
  | (Menu &
      ComparisonAxis & {
        readonly kind: 'pair'
        readonly title: string
        readonly series: readonly [PairSeries, PairSeries] | readonly [PairSeries]
        readonly lattice: DollarLattice
        readonly axisDollar: (dollars: number) => string
        /** A value as the end labels and the tooltip print it: `cmpFigure`, or, where the metric quotes the two sides'
         *  difference, the block's one grain (U10's second read, D-W5). */
        readonly figure: (dollars: number) => string
        readonly metric: string
        readonly notes: readonly string[]
        /** The pair's style line, said before the metric (`ruleScopeLead`, measured ruling 3's C part). */
        readonly lead?: string
        readonly updating: boolean
      })
  | (Menu & {
      readonly kind: 'bars'
      readonly title: string
      readonly bars: readonly KindBar[]
      readonly ticks: readonly { readonly dollars: number; readonly label: string }[]
      readonly metric: string
      readonly notes: readonly string[]
      readonly updating: boolean
    })

/** A printed dollar figure (`~$1,230,000`). */
export const cmpFigure = (dollars: number): string => slots.taxStratValue(formatDeltaDollar(dollars))

/** The savings charts' line where a Recommended side ranked on Leave more behind shows (U10's second read, D-H4). */
const heirsNote = (input: Pick<AnalysisInput, 'recommendedHeirs'>): string[] => (input.recommendedHeirs === true ? [copy.recommendedBeforeHeirsTax] : [])
const heirsSplit = (input: Pick<AnalysisInput, 'recommendedHeirs'>): { readonly split?: 'notes' } => (input.recommendedHeirs === true ? { split: 'notes' } : {})

const PAIR_ID: Readonly<Record<ReadySide['id'], string>> = { alternative: 'cmp-alternative', compared: 'cmp-compared' }

const points = (side: ReadySide, rows: readonly LedgerYearRow[], read: (r: LedgerYearRow) => number): YearPoint[] =>
  rows.map((r) => ({ year: yearOf(side.meta, r), value: Math.max(0, read(r)) }))

/** A side's line. `named`: two sides are drawn, so each end label names its side (U10's walk, C-L3). */
const pairOf = (side: ReadySide, pts: readonly YearPoint[], endWord?: readonly string[], named = false, endAt?: string): PairSeries => ({
  id: PAIR_ID[side.id],
  name: side.title,
  role: side.id,
  points: pts,
  ...(endWord !== undefined ? { endWord } : {}),
  ...(named ? { endName: side.title } : {}),
  ...(endAt !== undefined ? { endAt } : {}),
})

/** Whether the assets chart's bold sentence says how its lines spend (the header): your plan holds a spending style, so does a
 *  side shown, and nothing read before the sentence has said it. The line under the chart that names a side's basis
 *  (`ruleScopeNotes`) comes after the figures, so it does not count. */
const opensOnBasis = (input: AnalysisInput, sides: readonly ReadySide[]): boolean =>
  input.planRule !== undefined && sides.some((s) => s.holds !== undefined) && input.styleOnly === null && ruleScopeLead(input, sides) === undefined && new Set(sides.map((s) => s.meta.track)).size === 1

/** `aged`: the first year of a plan opened in a later one, whose opening balances are that year's, never today's. */
export function comparisonsView(input: AnalysisInput & { readonly chart: ComparisonsChart; readonly aged?: number }): ComparisonsView {
  // The all-retired route is the answer's, so every side shares it: read off your plan's rows where they stand.
  const spine = input.compared.rows.kind === 'ready' && input.compared.rows.meta.route === 'spine'
  const menu: Menu = { charts: spine ? spineCharts(input.aged) : COMPARISONS_CHARTS, chart: input.chart }
  const gate = gateSides(input)
  if (gate.kind === 'words') return { ...menu, kind: 'words', words: gate.words }
  const sides = gate.sides
  const captioned: Menu = { ...menu, caption: futureCaption(input, sides) }
  const market = input.future
  const [first, second] = sides
  const alt = second === undefined ? undefined : first
  const cmp = second ?? first!
  const single = alt === undefined
  const title = menu.charts.find((c) => c.id === input.chart)!.label
  const lead = single ? [copy.cmpNoWhatIf] : []
  const tail = futureNotes(input, sides)

  if (input.chart === 'at-retirement') {
    const opening = (side: ReadySide): { readonly row: LedgerYearRow | undefined; readonly value: number } => {
      const row = side.rows.find((r) => r.t === firstRetiredT(side.meta))
      return { row, value: row === undefined ? 0 : Math.max(0, startTotal(row)) }
    }
    const shown = sides.map((s) => ({ s, o: opening(s) }))
    const lattice = niceLattice(Math.max(1_000, ...shown.map((x) => x.o.value)))
    const axisDollar = mmAxisFormatterFor(lattice.ceiling)
    const bars: KindBar[] = shown.map(({ s, o }) => {
      const year = s.meta.startCalendarYear + firstRetiredT(s.meta)
      // On the all-retired route row one's opening is the balance as entered: exact, never "~" (X4).
      const entered = s.meta.route === 'spine'
      const word = o.row === undefined ? slots.analysisEndWord(endOf(s).year) : null
      const figure = word ?? (entered ? slots.cmpEnteredFigure(formatEnteredDollar(o.value)) : cmpFigure(o.value))
      const name = o.row === undefined ? s.title : slots.cmpBarName(s.title, year, agesIn(s.meta, o.row))
      return {
        id: s.id,
        name,
        value: o.value,
        figure,
        colorIndex: s.id === 'alternative' ? 1 : 0,
        pattern: s.id === 'alternative' ? 'solid' : 'hatch',
        // A side with no opening to show speaks its bar's words, never "~$0" (A7).
        point:
          word !== null
            ? slots.cmpBarWordPoint(name, word)
            : entered
              ? slots.cmpEnteredPoint(name, formatEnteredDollar(o.value))
              : slots.taxStratBarPoint(name, formatDeltaDollar(o.value)),
      }
    })
    const gone = shown.find((x) => x.o.row === undefined)
    const metric = (() => {
      if (gone !== undefined) {
        // A style-only pair, both gone in one year: KTD16's line. A spending rule does nothing before work stops (R5a), so
        // both run out then with the rule too, and the line says that, never that these charts leave the rule out.
        const bothGone = shown.every((x) => x.o.row === undefined && endOf(x.s).year === endOf(gone.s).year)
        return styleOnlyLine(input, alt, cmp, bothGone, { kind: 'gone', year: endOf(gone.s).year, market }) ?? slots.cmpAtRetirementGone(gone.s.title, endOf(gone.s).year, market)
      }
      if (spine) {
        if (single) return slots.cmpTodayOne(cmp.title, formatEnteredDollar(shown[0]!.o.value), input.aged)
        const d = direction(shown[0]!.o.value, shown[1]!.o.value, formatEnteredDollar)
        return d.dir === 'same'
          ? (styleOnlyLine(input, alt, cmp, true, { kind: 'today', fig: formatEnteredDollar(shown[1]!.o.value), ...(input.aged !== undefined ? { aged: input.aged } : {}) }) ?? slots.cmpTodaySame(formatEnteredDollar(shown[1]!.o.value), input.aged))
          : slots.cmpTodayMore(alt!.title, d.fig, d.dir, cmp.mid, input.aged)
      }
      if (single) return slots.cmpAtRetirementOne(cmp.title, formatDeltaDollar(shown[0]!.o.value), market)
      const a = shown[0]!.o.value
      const b = shown[1]!.o.value
      const d = direction(a, b, formatDeltaDollar)
      return d.dir === 'same'
        ? // The bars are each side's opening as retirement begins, which a spending rule cannot have moved: the line's
          // reason here is that, with the figure, never "these charts show both with spending as entered" (false here).
          (styleOnlyLine(input, alt, cmp, true, { kind: 'begin', fig: formatDeltaDollar(b), market }) ?? slots.cmpAtRetirementSame(formatDeltaDollar(b), market))
        : // Recommended keeps its capital: "recommended has" reads as a verb.
          slots.cmpAtRetirement(alt!.holds?.recommended === true ? alt!.title : alt!.mid, d.fig, d.dir, cmp.mid, market)
    })()
    // A side whose money runs out says so (O2): its bar is real money, so the bar stays, and the note says the rest. The
    // bars draw one day, not years, so the note stops at the run-out (never "the years shown stop there").
    const out = ranOutNote(sides, market, null, false)
    return {
      ...captioned,
      kind: 'bars',
      title,
      bars,
      ticks: buildYTicks(lattice, axisDollar),
      metric,
      // Each bar already names its side's stop year, so no stop-year lever line repeats it (`stopNotes`).
      notes: [...lead, spine ? (input.aged === undefined ? copy.cmpTodayNote : slots.cmpStartNote(input.aged)) : copy.cmpAtRetirementNote, ...heirsNote(input), ...(out !== undefined ? [out] : []), ...futureNotes(input, sides, true, undefined, false)],
      ...heirsSplit(input),
      updating: gate.updating,
    }
  }

  const axis = comparisonAxis(cmp.meta, input.timeAxis)
  if (input.chart === 'assets') {
    // A side whose line runs past the last year both reach carries its end's year (U10's second read, C-W3): the metric
    // below names the shared year, and an end figure a year later read as the same year's. A run that ran out already
    // says its year.
    const shared = lastSharedYear(sides)
    const series = sides.map((s) => {
      const e = endOf(s)
      return pairOf(s, points(s, s.rows, endTotal), e.ranOut ? slots.analysisEndWordLines(e.year) : undefined, !single, !single && !e.ranOut && e.year > shared ? slots.analysisEndAt(e.year) : undefined)
    })
    const top = Math.max(0, ...series.flatMap((p) => p.points.map((x) => x.value)))
    // Nothing invested in any year shown (a run whose money runs out in its first year): the words, never a $0 picture.
    if (top <= 0) return { ...captioned, kind: 'words', words: ranOutNote(sides, market, null) ?? copy.analysisRunsError }
    const lattice = niceLattice(Math.max(1_000, top))
    // The last year both rows reach; a ran-out run's close there is zero, its money gone (said in the note).
    const year = lastSharedYear(sides)
    const at = (s: ReadySide) => {
      const row = s.rows.find((r) => yearOf(s.meta, r) === year)
      return row === undefined ? 0 : Math.max(0, endTotal(row))
    }
    const cmpRow = cmp.rows.find((r) => yearOf(cmp.meta, r) === year) ?? cmp.rows.at(-1)!
    const ages = agesIn(cmp.meta, cmpRow)
    // A survivor's age on the age axis, which counts the first person's: the year's place on the chart is said too, its
    // last year where every line reaches it, else the axis's own age there, so the reader never works out one age from the
    // other (the register's *The rules line's door lands on the comparison…* (e)). The years axis prints the year itself.
    const chartEnd = Math.max(...sides.map((s) => endOf(s).year))
    const onChart =
      input.timeAxis === 'years' || survivorIn(cmp.meta, cmpRow) === undefined
        ? null
        : year === chartEnd
          ? ({ kind: 'end' } as const)
          : ({ kind: 'axis', age: slots.analysisAgeOf(cmp.meta.people[0]!.possessive, year + axis.axisOffset) } as const)
    // Your plan alone, run out: the year its money runs out is the chart's last year on either axis, and the metric says
    // both. The ran-out note would say the same two facts again ("runs out in 2045 … the years shown stop there"), and its
    // two lines put the ACTION ITEMS handle under his window on `paofftrackone` and `healthgap`, so this chart leaves it
    // out (the register's *Comparisons' ACTION ITEMS handle sits below his 1440×731 window on nine spine seeds…*). Two
    // sides keep the note: it names which run ran out and the years the figures count.
    const aloneRanOut = single && endOf(cmp).ranOut
    // Your plan alone, run out before the plan's last year (U10's small read, R-H1): the sentence says the chart stops
    // there and names that last year, so the chart's last year never reads as the plan's end; the bracket keeps the year.
    const runsTo = aloneRanOut ? planRunsTo(cmp.meta, year) : null
    const when = slots.cmpWhen(year, runsTo !== null ? null : aloneRanOut ? { kind: 'end' } : onChart)
    // Two sides: the difference the metric quotes and the end labels it is read against print on ONE grain, fine enough
    // that the printed difference is the printed figures' own (U10's second read, D-W5: "~$24,000 less" beside end labels
    // of ~$160,000 and ~$140,000 failed the reader's own subtraction; Health Care's block, M19).
    const block = single ? null : subtractableDollarBlock(at(alt!), at(cmp))
    // On a styled plan the sentence opens on how its lines spend, so a side's name sits inside it; Recommended keeps its
    // picker's capital there, since "recommended has" reads as a verb.
    const basis = opensOnBasis(input, sides)
    const opened = (s: ReadySide): string => (basis && s.holds?.recommended !== true ? s.mid : s.title)
    // The stop year beside the basis, where every side's run stops in the one year the plan's style moved off the answer's
    // date (a stop-year lever's side carries no `enteredStop`, so a pair with one names no year here: its notes name each).
    const stops = new Set(sides.map((s) => (s.meta.enteredStop === undefined ? undefined : s.meta.stopYear)))
    const stop = stops.size === 1 && !stops.has(undefined) && sides.every((s) => stopsAlike(s.meta, sides[0]!.meta)) ? (stopTimesOf(sides[0]!.meta) ?? null) : null
    const based = (sentence: string): string => (basis ? slots.cmpSpending(cmp.meta.track, sentence, stop) : sentence)
    // Your plan alone, run out at its last year: its close there is no balance, so the sentence says the money ran out,
    // never "holds ~$0" (as its line's end says).
    const metric = single
      ? based(
          aloneRanOut
            ? slots.cmpOneRanOut(opened(cmp), ages, when, market, runsTo)
            : slots.cmpOneAt(opened(cmp), formatDeltaDollar(at(cmp)), ages, when, market),
        )
      : (() => {
          // Both run out by that year: neither holds anything, so never "about the same savings".
          const bothOut = endOf(alt!).ranOut && endOf(cmp).ranOut && endOf(alt!).year === year && endOf(cmp).year === year
          const d = direction(at(alt!), at(cmp), block!)
          // A style-only pair (KTD16): the lines are one run drawn twice, so never "about the same" (nor "both run out":
          // the ran-out note below names both), but why nothing differs here and where the rule is read.
          const styled = styleOnlyLine(input, alt, cmp, bothOut || d.dir === 'same')
          if (styled !== null) return styled
          return based(bothOut ? slots.cmpBothRanOut(opened(alt!), cmp.mid, ages, when, market) : slots.cmpMoreAt(opened(alt!), d.fig, d.dir, ages, when, cmp.mid, market))
        })()
    // A line whose end label prints a later year than the one the comparing sentence counts to (C-W3's `endAt`) is said to
    // run on, with that year (U10's small read, O-W4), in the run-out note that names the year counted to.
    const runsOn = series.flatMap((p, i) => (p.endAt === undefined ? [] : [{ title: sides[i]!.title, year: endOf(sides[i]!).year }]))
    const out = aloneRanOut ? undefined : ranOutNote(sides, market, year, true, false, runsOn)
    // The steady path beside the many futures, here alone: the one chart that prints the steady path's end figure. Its
    // cautious arm (the one path runs low) closes the steady caption; its rosy arm (the one path runs high) joins the metric
    // that leads with that figure, so the correction is read at the figure's own level (b9-37's Caddie card).
    // Its run-out share is your plan's, without your plan's own style, named where the sentence opens on its basis.
    const middle = market === 'steady' ? steadyBesideMiddle(input.planFan, sides, basis ? (input.planRule ?? null) : null) : undefined
    // The steady caption with the middle line inside it: the caption the notes print, so the picker's description too.
    const beside = middle?.dir === 'more' ? slots.analysisSteadyBesideMiddle(middle.line, middle.notFloor) : undefined
    return {
      ...captioned,
      ...axis,
      kind: 'pair',
      title,
      series: series as unknown as readonly [PairSeries, PairSeries] | readonly [PairSeries],
      lattice,
      axisDollar: mmAxisFormatterFor(lattice.ceiling),
      figure: block === null ? cmpFigure : (v: number) => slots.taxStratValue(block(v)),
      metric: middle?.dir === 'less' ? `${metric} ${middle.line}` : middle?.low !== undefined ? `${metric} ${middle.low}` : metric,
      notes: [...lead, copy.cmpAssetsNote, ...heirsNote(input), ...(out !== undefined ? [out] : []), ...(middle?.dir === 'more' ? futureNotes(input, sides, false, beside) : tail)],
      ...heirsSplit(input),
      ...planStyleSplit(sides),
      ...(beside !== undefined ? { caption: beside } : {}),
      ...scopeLeadOf(input, sides),
      updating: gate.updating,
    }
  }

  // Income tax. Where the tax on pay is spoken of, the pointer Cash Flows can back (A4).
  const pointer = payTaxPointer(sides)
  const sum = (rows: readonly LedgerYearRow[]): number => rows.reduce((s, r) => s + Math.max(0, r.taxPaid), 0)

  if (single) {
    // Your plan alone: its years after work stops (a working year's `taxPaid` is only what its savings add on top of pay).
    const rows = retiredPaidRows(cmp)
    // No retired year paid (its money ran out before or in its first retired year): the words, never an empty picture.
    if (rows.length === 0) return { ...captioned, kind: 'words', words: ranOutNote(sides, market, null) ?? slots.rdShareNone(market) }
    const series = [pairOf(cmp, points(cmp, rows, (r) => r.taxPaid))]
    const lattice = niceLattice(Math.max(1_000, ...series[0]!.points.map((x) => x.value)))
    const from = yearOf(cmp.meta, rows[0]!)
    const through = yearOf(cmp.meta, rows.at(-1)!)
    // Its working years: the chart starts when work stops, said with where the tax on pay shows; and what its savings add
    // in tax while it still works (a Roth conversion, say), named, since this total leaves it out (X1, rule 5).
    const working = workingPaidRows(cmp)
    const savingsFig = formatDeltaDollar(sum(working))
    const savingsYears = working.filter((r) => r.taxPaid >= 0.5).map((r) => yearOf(cmp.meta, r))
    const workingNotes =
      firstRetiredT(cmp.meta) > 0
        ? [
            cmp.meta.noPayFrom !== undefined ? copy.cmpTaxWorkingNoteNoPay : cmp.meta.lastStop === undefined ? copy.cmpTaxWorkingNote : copy.cmpTaxWorkingNoteLast,
            pointer,
            ...(savingsFig !== '0' && savingsYears.length > 0 ? [slots.cmpTaxOneWorkingSavings(cmp.mid, savingsFig, slots.analysisYears(savingsYears), market)] : []),
          ]
        : []
    const out = ranOutNote(sides, market, null)
    return {
      ...captioned,
      ...axis,
      kind: 'pair',
      title,
      series: series as unknown as readonly [PairSeries],
      lattice,
      axisDollar: mmAxisFormatterFor(lattice.ceiling),
      figure: cmpFigure,
      metric: slots.cmpTaxOne(cmp.mid, formatDeltaDollar(sum(rows)), from, through, market),
      notes: [...lead, ...(out !== undefined ? [out] : []), ...workingNotes, ...tail],
      ...planStyleSplit(sides),
      // The run-out note in its notes: the same wider column (the chair's R3b ruling).
      ...planAloneSplit(sides, out !== undefined),
      updating: gate.updating,
    }
  }

  // Two sides: the years whose income tax compares (`taxYears`), as one unbroken window after the last year that doesn't.
  const years = taxYears(alt!, cmp)
  let lastLeft = -1
  years.forEach((y, i) => {
    if (y.left !== undefined) lastLeft = i
  })
  const counted = years.slice(lastLeft + 1)
  const left = years.filter((y) => y.left !== undefined)
  const before = years.slice(0, lastLeft + 1)
  // The years that can't be compared, each run named by which side still works (R2F3), in calendar order.
  const leftOutOf = (ys: readonly TaxYear[]): string =>
    slots.cmpTaxLeftOut(
      (['a', 'b'] as const)
        .map((works) => ({ works, ys: ys.filter((y) => y.left === works).map((y) => y.year) }))
        .filter((g) => g.ys.length > 0)
        .sort((p, q) => p.ys[0]! - q.ys[0]!)
        .map((g) => ({ years: slots.analysisYears(g.ys), stopped: g.works === 'a' ? cmp.mid : alt!.mid, working: g.works === 'a' ? alt!.mid : cmp.mid })),
    )
  const leftOut = leftOutOf(left)
  if (counted.length === 0) {
    // No window: words, never a total (and the ran-out note, where a side's money ran out). Where years before the last
    // left-out one do compare, the words say from when the two never compare again, never that no year compares (R2F4).
    const out = ranOutNote(sides, market, null)
    const lastComparable = years.findLastIndex((y) => y.left === undefined)
    const after = years.slice(lastComparable + 1)
    const words =
      years.length === 0 ? slots.cmpTaxNoShared(market) : lastComparable < 0 ? slots.cmpTaxNoShared(market, leftOut) : slots.cmpTaxNoShared(market, leftOutOf(after), after[0]!.year)
    return { ...captioned, kind: 'words', words: [words, ...(out !== undefined ? [out] : [])].join(' ') }
  }
  const from = counted[0]!.year
  const through = counted.at(-1)!.year
  // A Roth conversion before the window, on either side: a total over the window would leave its tax out, so none (X1,
  // rule 2). `before` holds every shared year ahead of the window: a year that can't be compared counts with a
  // conversion on either side; a comparable year cut off by them only where the two figures differ in it (the same
  // conversion on the same pay check pays the same tax on both, so leaving it out hides no difference).
  const converts = (y: TaxYear) => y.a.conversion > 0.5 || y.b.conversion > 0.5
  if (before.some((y) => converts(y) && (y.left !== undefined || Math.abs(y.fa - y.fb) > 0.5))) {
    return { ...captioned, kind: 'words', words: slots.cmpTaxConversionBefore(from, leftOut, market) }
  }
  // The lines draw exactly the per-year figure the total counts.
  const series = [pairOf(alt!, counted.map((y) => ({ year: y.year, value: y.fa })), undefined, true), pairOf(cmp, counted.map((y) => ({ year: y.year, value: y.fb })), undefined, true)]
  const lattice = niceLattice(Math.max(1_000, ...series.flatMap((p) => p.points.map((x) => x.value))))
  const d = direction(
    counted.reduce((s, y) => s + y.fa, 0),
    counted.reduce((s, y) => s + y.fb, 0),
    formatDeltaDollar,
  )
  const countedWorking = counted.filter((y) => y.working)
  // Where the pay check's income tax leaves the state's tax on pay out, the line says so (both sides carry the plan's
  // state; were they ever to differ, the reading that leaves more out speaks).
  const stateOnPay = (['in-w', 'maybe-in-w', 'counted'] as const).find((s) => sides.some((x) => STATE_ON_PAY[x.meta.stateTaxReading] === s))!
  // Where a side's Retirement expenses start at the first of two stops, a year with pay from then on holds the priced tax.
  const fromFirst = stateOnPay !== 'counted' && sides.some((x) => x.meta.spendingFrom !== undefined)
  // The ran-out note names the window's last year.
  const out = ranOutNote(sides, market, through)
  return {
    ...captioned,
    ...axis,
    kind: 'pair',
    title,
    series: series as unknown as readonly [PairSeries, PairSeries],
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    figure: cmpFigure,
    metric: styleOnlyLine(input, alt, cmp, d.dir === 'same') ?? slots.cmpTaxMore(alt!.mid, d.fig, d.dir, from, through, cmp.mid, market),
    notes: [
      ...(out !== undefined ? [out] : []),
      ...(left.length > 0 ? [slots.cmpTaxStartsAfter(from, leftOut)] : []),
      ...(countedWorking.length > 0 ? [slots.cmpTaxWorkingCounted(slots.analysisYears(countedWorking.map((y) => y.year)), fromFirst ? `${stateOnPay}-first` : stateOnPay), pointer] : []),
      ...tail,
    ],
    ...scopeLeadOf(input, sides),
    updating: gate.updating,
  }
}

/**
 * THE STEADY PATH BESIDE THE MANY FUTURES (the register's *Three "middle" end balances for one plan, about $360,000 apart,
 * with no line saying why…*): the steady market is one future, each part at its middle return every year, and it is not
 * the middle of the many futures. On `healthnc` its line ends at ~$1,190,000 in 2058 while the fan's middle that year is
 * ~$1,470,000, and both read as "the middle". So where your plan's steady line ends, this reads your plan's fan in the
 * same year and says which way it falls, with the figure. A COMPUTED claim, never a blanket sentence: a one-asset plan
 * has no gain from the mix, and its middle can sit below.
 *
 * - Your plan's own rows only (a side with `plan`), and its fan only where it rode the same answer (`answerKey`) and stops
 *   work in the same year (`PlanFan.stopYear`): a what-if's steady path beside your plan's fan would compare two plans, and
 *   so would your plan's side of a pair drawn at another stop year than the fan's.
 * - The same year on both: row t is the end of sim-year t, and the fan's `yearsFromNow` k is the end of sim-year k − 1,
 *   so row t meets k = t + 1 (insight 129: read the integer grid at the producer seam).
 * - The same people: the fan's year is read only where the drawn fan reaches it (`COHORT_FADE.full`, the cut Snapshot's
 *   fan stops at, `truncateFanAtThinCohort`), so the figure is one the household can find there. Measured on every
 *   retired dev seed (b9-37), the steady line's last year IS the drawn fan's last year.
 * - A money-ran-out row closes at zero: its end is $0, said as the line's own words do.
 * - Nothing where the two print alike on the metric's own grain (`formatDeltaDollar`): there is no gap to explain.
 * - Its direction rides with it: the caller places a `less` line (the one path's figure runs high, the rosy side) in
 *   the metric beside that figure, a `more` line in the steady caption.
 * - The `more` arm's low end (`low`, the metric's) is followed by the whole plan's run-out share where the fan's
 *   run-out years (`PlanFan.depletionYears`, the all-retired route's) hold a real one, in the Confidence tab's words
 *   (`runOutShare`). Where your plan's spending style was read (`PlanFan.styled`) and anyone runs out either way, the share
 *   with the style stands beside it, in Confidence's own sentence. Else `rule`: the style your plan holds, which that count
 *   leaves out, where the share has to say so.
 */
export function steadyBesideMiddle(
  fan: PlanFan | null,
  sides: readonly ReadySide[],
  rule: string | null = null,
): { readonly line: string; readonly dir: 'more' | 'less'; readonly notFloor: boolean; readonly low?: string } | undefined {
  const plan = sides.find((s) => s.plan === true)
  // The same answer and the same stop year: your plan's side beside a stop-year lever stops at the year its rings read
  // (KTD7), where the fan, the date answer's band, stops at the date as entered.
  if (fan === null || plan === undefined || plan.answerKey !== fan.answerKey || plan.meta.stopYear !== fan.stopYear) return undefined
  const last = plan.rows.at(-1)
  if (last === undefined) return undefined
  const at = fan.byYear.find((y) => y.yearsFromNow === last.t + 1)
  if (at === undefined || !(at.cohortFraction >= COHORT_FADE.full) || !Number.isFinite(at.p50)) return undefined
  const own = last.ranOut === true ? 0 : Math.max(0, endTotal(last))
  const middle = Math.max(0, at.p50)
  const fig = formatDeltaDollar(middle)
  if (fig === formatDeltaDollar(own)) return undefined
  const dir = middle > own ? 'more' : 'less'
  // Not a floor: at least 1 in 10 of the same futures end that year under the steady path's end (b9-42's cold read).
  const notFloor = Number.isFinite(at.p10) && at.p10 < own
  const year = yearOf(plan.meta, last)
  // Where the steady figure runs under the middle it reads as the cautious case, so its low end rides beside it: the fan's
  // tenth of futures that year, on the metric's grain, never printed as "less than ~$0" (a tenth with a few thousand
  // dollars left reads "less than ~$10,000"; one with nothing, "nothing left invested"). Where any of the run's futures
  // runs out, the sentence after it gives the whole plan's share, the Confidence tab's own count and words (every real
  // run-out year over every future the run made, `runOutShare`): the header's rounded "9 of 10" read as 1 in 10 run
  // out, beside a tenth that "still has $190k" (b9-42's fresh read). The whole plan's, never the count by this year:
  // that one read as the household's odds and ran rosy (`slots.cmpSteadyLow`'s history).
  const wholeCount = fan.depletionYears === undefined ? 0 : fan.depletionYears.filter(isDepleted).length
  const ranOut = fan.depletionYears === undefined || wholeCount === 0 ? null : runOutShare(wholeCount, fan.depletionYears.length)
  const { styled } = fan
  const both =
    fan.depletionYears === undefined || fan.depletionYears.length === 0 || styled === undefined || (wholeCount === 0 && styled.runOuts === 0)
      ? null
      : slots.styledRunOutsWhole(styled.rule, runOutShare(styled.runOuts, styled.futures), runOutShare(wholeCount, fan.depletionYears.length))
  // Where the tenth is $0, the highest of the fan's percentiles at $0 that year (U10's second read, D-H3): "at least 1 in
  // 10" understated a year whose 25th was $0 too.
  const atZero = at.p50 <= 0 ? 'half' : at.p25 <= 0 ? '1 in 4' : '1 in 10'
  const low = dir === 'more' && notFloor ? slots.cmpSteadyLow(year, plan.meta.people.length > 1, at.p10 <= 0 ? null : formatDeltaDollar(Math.max(at.p10, 10_000)), ranOut, atZero, rule, both) : undefined
  return { line: slots.cmpSteadyMiddle(year, fig, dir), dir, notFloor, ...(low !== undefined ? { low } : {}) }
}

/** One calendar year both sides paid: each side's row and the figure its line draws and the total counts (`fa`, `fb`),
 *  whether both still work, and why the year can't be counted, where it can't. */
export interface TaxYear {
  readonly year: number
  readonly a: LedgerYearRow
  readonly b: LedgerYearRow
  readonly fa: number
  readonly fb: number
  /** Both work: the figure holds the pay check's income tax. */
  readonly working: boolean
  /** Work has stopped in one side but not the other: left out, and which side (`a` or `b`) still works. */
  readonly left?: 'a' | 'b'
}

/** Whether a working year's line holds the state's tax on pay, by the run's state reading (the same reading
 *  Cash Flows' pay-check notes key on, `yearTableChrome.ts`'s `PAY_CHECK_NOTES`): NC's is in `taxOnOutsideIncome`, a
 *  state with no income tax has none, PA's sits in W (`taxOverlay.ts`'s `stateTaxOnOutsideIncome` prices PA on the
 *  income other than pay only), and an unpriced state's, if it taxes pay, belongs in W too. Exhaustive (insight 147). */
const STATE_ON_PAY: Readonly<Record<WorkingYearStateTaxReading, 'counted' | 'in-w' | 'maybe-in-w'>> = {
  'agi-derived': 'counted',
  none: 'counted',
  'class-based': 'in-w',
  unpriced: 'maybe-in-w',
}

/** Every calendar year both sides paid (never a money-ran-out row), in order, each with its figure (milestone 4's review,
 *  X1; round 2, R2F1). A retired year's `taxPaid` is the tax on all the year's income. A working year's `taxPaid` is only
 *  what savings add on top of pay; the pay check's own income tax rides `workingYear.taxOnOutsideIncome`. So:
 *  - both retired: the figure is `taxPaid`;
 *  - both work: `taxPaid + taxOnOutsideIncome`, what the run itself charges as income tax that year (a claim age or a
 *    deposit moves its own tax into the pay check's part, so leaving that part out flipped the direction). Every date
 *    answer's run carries W, so a working row carries its pay check; one without it is a year no worker is alive in
 *    (`simulate.ts`'s clamp needs a living worker), unclamped, so its `taxPaid` is already the year's whole income tax and
 *    its pay check's part is $0 (council wf_4e81f0de-84e retired the no-W arms here);
 *  - work stopped in one only: left out (a working year's figure beside a retired one's measures different things).
 *  A Roth conversion never moves the pay check: its tax is in `taxPaid`, so it never sets a year apart. */
export function taxYears(a: ReadySide, b: ReadySide): TaxYear[] {
  const bAt = new Map(paidRows(b).map((r) => [yearOf(b.meta, r), r] as const))
  const paid = (r: LedgerYearRow) => Math.max(0, r.taxPaid)
  const out: TaxYear[] = []
  for (const ra of paidRows(a)) {
    const year = yearOf(a.meta, ra)
    const rb = bAt.get(year)
    if (rb === undefined) continue
    const aWorks = ra.t < firstRetiredT(a.meta)
    const bWorks = rb.t < firstRetiredT(b.meta)
    const onPay = (r: LedgerYearRow) => Math.max(0, r.workingYear?.taxOnOutsideIncome ?? 0)
    if (aWorks !== bWorks) out.push({ year, a: ra, b: rb, fa: 0, fb: 0, working: false, left: aWorks ? 'a' : 'b' })
    else if (!aWorks) out.push({ year, a: ra, b: rb, fa: paid(ra), fb: paid(rb), working: false })
    else out.push({ year, a: ra, b: rb, fa: paid(ra) + onPay(ra), fb: paid(rb) + onPay(rb), working: true })
  }
  return out
}

/** Where the tax on pay shows, by Cash Flows' own test for drawing its "Pay check's income tax" column (a row whose
 *  `workingYear.taxOnOutsideIncome` prints as a figure, `tableFigure`): shown there, else none (A4). (Its "once you give
 *  what a working year costs" arm left with council wf_4e81f0de-84e: every date answer's run carries W.) */
function payTaxPointer(sides: readonly ReadySide[]): string {
  const rows = sides.flatMap((s) => s.rows)
  return rows.some((r) => tableFigure(r.workingYear?.taxOnOutsideIncome, { sign: '', entered: false, t: r.t }) !== null) ? copy.cmpPayTaxShown : copy.cmpPayTaxNone
}
