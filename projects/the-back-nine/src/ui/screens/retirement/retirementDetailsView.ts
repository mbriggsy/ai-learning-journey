/**
 * src/ui/screens/retirement/retirementDetailsView.ts: Retirement → Analysis → Retirement Details, the pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC17; ref 2.12; `rc-analysis/retirement-details-tab-…13-47-56-2x.png`,
 * `blog__income-comparison.png`, `blog__retirement-spending.png`). `RetirementDetails.tsx` draws what this returns.
 *
 * THE CHARTS, picked by the chart title's menu (each side's own, "of <its name>", and the two comparisons where a what-if
 * is open beside the plan), all over the RETIRED rows (from the run's first retired year, `analysisRuns.ts`):
 * - income sources: stacked columns per retired year from the bottom: Social Security, other income, then what was
 *   taken from taxable, pre-tax, Roth and the HSA (each its row field: `socialSecurity`, the sum of
 *   `otherIncomeByPerson[].gross`, `draw.taxable`, `draw.pretax`, `draw.roth`, `hsaSpend`).
 * - the withdrawal rate: each retired year's withdrawals toward its need (`draw` × 3 + `hsaSpend`; never a conversion,
 *   never `rmdToTaxable`) over the year's OPENING invested total (`start`), in percent.
 * - spending: the year's spending (`spending`, out-of-pocket medical in it; no premium is in it: the budget has no
 *   medical category and the overlay prices premiums on top, `budgetToSpending.ts`, `taxOverlay.ts`), income tax
 *   (`taxPaid`) and health premiums (`premiums.acaNet + medicare + medicareExtras`; the surcharge is part of `medicare`).
 * - the income comparison: one donut per side, the share of what the retired years live on, by source, with the share
 *   that is not a withdrawal in the hole; and the spending comparison: grouped bars of the three spending parts in all.
 *   Both count ONE window, the retired years both sides share (`sharedRetiredWindow`), named in the sentence, with the
 *   ran-out note where a side's money runs out (A1), and words, never a total, where they share none (O3). Beside the
 *   spending comparison, wherever either side paid in a year before the window, one line says both sides' earlier years
 *   are left out, spending, premiums and income tax, any Roth conversion included (milestone 4's review, X1; round 2,
 *   R2F2), so "spends less in all" never reads as a saving those years paid for; it points at Cash Flows' "Your plan
 *   beside the what-if" only where that form shows these two runs (your plan compared, a what-if beside it).
 *
 * A STYLE-ONLY PAIR (KTD16, gap 9's U7; `AnalysisInput.styleOnly`): no table lane carries a spending rule, so the two
 * sides are one run, and where a comparison's metric would print two equal shares or "spend about the same",
 * `styleOnlyLine` says instead that these charts draw both without it, and where the rule is read.
 *
 * THE YEAR THE MONEY RAN OUT draws no column (its row is what the year asked for): a cross-hatched band over it with
 * "Money ran out this year" and no dollar figure, the rows ending there, both said in the key-metric column.
 *   The income chart runs on instead where the engine says what that year and the years after it paid
 *   (`drawnPastRunOut`): each year's income, with its shortage stacked on top.
 *
 * KEY METRICS: the share of income that is not a withdrawal (Social Security and other income, less the part past the
 * year's spending, premiums and tax that B9 does not keep, `incomeNotKept`, over that plus the withdrawals), and the short years
 * (the year the money runs out, if any). Every one names its market (one path, plan 4.0) and its years.
 *
 * THE RULE'S CHART (map gap 9's U8, R20 to R22): a side whose run carries a spending rule gets one more item after its
 * Spending item ("Guardrails on your plan", "Floor and Ceiling on your plan"), drawn from that side's RULE LANE (its rows
 * on the `'rule'` ledger track, `tableRun.ts`' `RuleLane`), never from the table lanes the other charts read (KTD8:
 * no rule-track row sits beside a plan-as-entered figure). Guardrails is two charts that always ship together, the
 * rule's yearly check and the living spending; Floor and Ceiling is one. `ruleChartView.ts` composes both; a lane whose
 * rule pass failed shows R16's unread words.
 *
 * FUTURE DOLLARS (`raisedAnalysis`): the view is composed on today's dollars, which every word, share, total, count and picked
 * year is read from, and again on the raised rows for a yearly chart's points and axis alone. The rate (a share) and the two
 * comparisons (each adds up years) are the same in both.
 *
 * READ-ONLY: no door here writes; the view carries no write action.
 */
import type { TableView } from '../../workbench/tableRun'
import { ledgerCareShortage, ledgerRowInheritedSpent, ledgerRunOutYearOf, watchedRate } from '@engine/sequencing'
import { buildYTicks, niceLattice, type DollarLattice } from '@viz/bandData'
import type { DonutPart } from '@viz/charts/donutOptions'
import type { GroupedBarSeries } from '@viz/charts/groupedBarsOptions'
import type { YearSource, YearValue } from '@viz/charts/incomeSourcesOptions'
import type { PatternKind } from '@viz/charts/patterns'
import { INHERITED_COLOR_INDEX } from '@viz/palette'
import type { LedgerYearRow } from '@shared/model'
import { copy, slots } from '../../copy'
import { futureLines, wordsIn } from '../../futureDollarsWords'
import { styleName } from '../../spendingStyleName'
import { deltaDollarUnder, formatDeltaDollar, formatMmDollar, mmAxisFormatterFor } from '../../money'
import type { MarketView } from '../../workbench/markets'
import { stopTimesOf, type RuleLaneMeta } from '../../workbench/tableRun'
import { comparisonAxis, type ComparisonAxis } from '../tax/taxRunsView'
import { floorCeilingChart, floorCeilingInFutureDollars, guardrailsChart, guardrailsInFutureDollars, ruleRanOutBeforeDrawn, type FloorCeilingChartView, type GuardrailsChartView, type SideRule } from './ruleChartView'
import {
  agesIn,
  direction,
  endOf,
  firstRetiredT,
  futureCaption,
  futureNotes,
  gateSides,
  holdsDollars,
  isRaisedAnalysis,
  keptIncome,
  laterYearsNotes,
  paidRows,
  pctWords,
  planAloneSplit,
  planRunsTo,
  planStyleSplit,
  premiumsOf,
  pretaxGivingNote,
  pretaxPaid,
  ranOutNote,
  retiredPaidRows,
  scopeLeadOf,
  seriesFrom,
  sharedRetiredWindow,
  shownLaterYears,
  sideMeta,
  startTotal,
  stillHeld,
  styleOnlyLine,
  todaysAnalysis,
  withdrawn,
  yearOf,
  type AnalysisInput,
  type ReadySide,
  type SideId,
} from './analysisRuns'

export type DetailsKind = 'income' | 'rate' | 'spending'
export type RetirementDetailsChart = `${DetailsKind}:${SideId}` | `rule:${SideId}` | 'income-comparison' | 'spending-comparison'

/** One part's look: its colour slot and pattern (`palette.ts`'s RC_PAIRS rows for every pair that can touch). */
interface Look {
  readonly colorIndex: number
  readonly pattern: PatternKind | 'solid'
}

/** The income parts, bottom-up: Social Security deep indigo (it clears the floor beside every withdrawal hue), other
 *  income light green in vertical lines (so it never rests on its colour beside the solid indigo and blue; the cross is
 *  the money-ran-out band's, in the same chart), then the withdrawal stacks' own look (taxable solid blue, pre-tax
 *  hatched orange, Roth dotted green, HSA lined sky, the inherited IRAs zigzagged umber, the Act 5 plan's U13). The
 *  inherited part is what the inherited IRAs paid toward the year (each one's withdrawal less the part moved to taxable,
 *  `analysisRuns.withdrawn`'s own reading), as pre-tax's draw leaves out a required withdrawal moved to taxable. */
/** A stacked part: its look, its words, its row reading; `whenDrawn`, a part drawn only where some year holds it (the
 *  inherited IRAs, which few households hold: no legend entry names a source the plan lacks). */
type Part = Look & { readonly id: string; readonly name: string; readonly read: (r: LedgerYearRow) => number; readonly whenDrawn?: true }

export const INCOME_PARTS: readonly Part[] = [
  { id: 'social-security', name: copy.rdSourceSocialSecurity, colorIndex: 9, pattern: 'solid', read: (r) => r.socialSecurity },
  { id: 'other', name: copy.rdSourceOther, colorIndex: 3, pattern: 'vlines', read: (r) => r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0) },
  { id: 'taxable', name: copy.rdSourceTaxable, colorIndex: 0, pattern: 'solid', read: (r) => r.draw.taxable },
  { id: 'pretax', name: copy.rdSourcePretax, colorIndex: 2, pattern: 'hatch', read: pretaxPaid },
  { id: 'roth', name: copy.rdSourceRoth, colorIndex: 1, pattern: 'dots', read: (r) => r.draw.roth },
  { id: 'hsa', name: copy.rdSourceHsa, colorIndex: 4, pattern: 'lines', read: (r) => r.hsaSpend },
  {
    id: 'inherited',
    name: copy.rdSourceInherited,
    colorIndex: INHERITED_COLOR_INDEX,
    pattern: 'zigzag',
    read: ledgerRowInheritedSpent,
    whenDrawn: true,
  },
]

/** The spending parts, bottom-up: spending solid blue, income tax hatched orange, health premiums dotted green. */
export const SPENDING_PARTS: readonly Part[] = [
  { id: 'spending', name: copy.rdSpendSpending, colorIndex: 0, pattern: 'solid', read: (r) => r.spending ?? 0 },
  { id: 'tax', name: copy.rdSpendTax, colorIndex: 2, pattern: 'hatch', read: (r) => r.taxPaid },
  { id: 'premiums', name: copy.rdSpendPremiums, colorIndex: 1, pattern: 'dots', read: premiumsOf },
]

export interface MenuItem {
  readonly id: RetirementDetailsChart
  readonly label: string
}

interface Menu {
  readonly charts: readonly MenuItem[]
  readonly chart: RetirementDetailsChart
  /** Which future the chart is drawn in, as its notes say it (`futureCaption`): the Market picker is described by it
   *  wherever the notes print it. Absent before the sides are ready. */
  readonly caption?: string
}

export interface DonutView {
  readonly side: SideId
  readonly title: string
  readonly parts: readonly DonutPart[]
  /** The share that is not a withdrawal, printed in the hole. */
  readonly centre: string
}

export type RetirementDetailsView =
  | (Menu & { readonly kind: 'words'; readonly words: string })
  | (Menu &
      ComparisonAxis & {
        readonly kind: 'years'
        readonly title: string
        readonly sources: readonly YearSource[]
        readonly ticks: readonly { readonly value: number; readonly label: string }[]
        readonly percent: boolean
        readonly ranOut?: { readonly year: number; readonly label: string }
        /** The income chart's last year where it draws the run-out year and the years after it. */
        readonly runsOnTo?: number
        readonly metrics: readonly string[]
        readonly notes: readonly string[]
        /** The pair's style line, said before the metrics (`ruleScopeLead`, measured ruling 3's C part). */
        readonly lead?: string
        /** What dollars the words are in, first in the column, where the chart beside them is in future dollars. */
        readonly dollars?: string
        /** The key-metric column at the wider share, where your plan shown alone says its charts are drawn without its
         *  spending rule (`planStyleSplit`, U10's small read, R-H3), its run-out line names the plan's last year, or its
         *  income chart draws the years after the run-out (`planAloneSplit`). */
        readonly split?: 'notes'
        readonly updating: boolean
      })
  | (Menu & {
      readonly kind: 'donuts'
      readonly title: string
      readonly donuts: readonly DonutView[]
      /** The parts in ring order, each named with every side's share. */
      readonly key: readonly { readonly id: string; readonly name: string; readonly colorIndex: number; readonly pattern: PatternKind | 'solid'; readonly shares: readonly string[] }[]
      readonly metric: string
      readonly notes: readonly string[]
      readonly lead?: string
      readonly updating: boolean
    })
  /** A side's rule chart (U8): Guardrails' pair, or Floor and Ceiling's one chart, under the menu's title. */
  | (Menu & GuardrailsChartView & { readonly title: string })
  | (Menu & FloorCeilingChartView & { readonly title: string })
  | (Menu & {
      readonly kind: 'grouped'
      readonly title: string
      readonly groups: readonly string[]
      readonly series: readonly GroupedBarSeries[]
      readonly lattice: DollarLattice
      readonly axisDollar: (dollars: number) => string
      readonly metric: string
      readonly notes: readonly string[]
      readonly lead?: string
      readonly updating: boolean
    })

const KIND_LABEL: Readonly<Record<DetailsKind, (title: string) => string>> = {
  income: slots.rdIncomeSourcesOf,
  rate: slots.rdRateOf,
  spending: slots.rdSpendingOf,
}

/** The menu over the sides shown: each side's three charts ("Income sources of your plan": the side's in-sentence name),
 *  each side's rule chart right after its Spending item where that side holds a style (U8; a side with no style gets
 *  none, each side by its own), and, with two sides, the two comparisons. */
export function detailsMenu(sides: readonly { readonly id: SideId; readonly mid: string; readonly rule?: Pick<SideRule, 'settings'> }[]): MenuItem[] {
  const per = (kind: DetailsKind) => sides.map((s) => ({ id: `${kind}:${s.id}` as const, label: KIND_LABEL[kind](s.mid) }))
  const spending = sides.flatMap((s): MenuItem[] => [
    { id: `spending:${s.id}`, label: KIND_LABEL.spending(s.mid) },
    ...(s.rule === undefined ? [] : [{ id: `rule:${s.id}` as const, label: s.rule.settings.style === 'guardrails' ? slots.rdGuardrailsOf(s.mid) : slots.rdFloorCeilingOf(s.mid) }]),
  ])
  return sides.length > 1
    ? [...per('income'), { id: 'income-comparison', label: copy.rdChartIncomeComparison }, ...per('rate'), ...spending, { id: 'spending-comparison', label: copy.rdChartSpendingComparison }]
    : [...per('income'), ...per('rate'), ...spending]
}

/**
 * Whether a pick of this chart from the menu moves the shared future to the rough market (council G,
 * `docs/decisions/spending-rule-council-u11-read.md` section G, item 1; a departure from RightCapital's Baseline default,
 * for Briggsy's review): a side's rule chart, Guardrails on a starting share worked out for you or Floor and Ceiling on
 * any, where that side's rough market is not refused. On the steady market such a rule never acts, so its chart there
 * cannot show what it does; a typed share can act on a steady market, and only that market shows the run-out a typed
 * share alone can cause, so a typed start never moves it. The Shell's chart handler reads this on the pick alone (no
 * effect, no future for this chart only): a Steady pick afterwards holds until the next pick from the menu.
 */
export function ruleChartOpensRough(input: Pick<AnalysisInput, 'compared' | 'alternative'>, chart: RetirementDetailsChart): boolean {
  if (chart !== 'rule:compared' && chart !== 'rule:alternative') return false
  const rule = (chart === 'rule:compared' ? input.compared : input.alternative)?.rule
  if (rule === undefined || rule.roughRefused) return false
  const s = rule.settings
  return s.style === 'floor-and-ceiling' || (s.style === 'guardrails' && s.startingRate === 'calculated')
}

/** The chart shown: the one asked for where the menu offers it, else that kind on your plan's side, else the first. */
export function shownDetailsChart(asked: RetirementDetailsChart, menu: readonly MenuItem[]): RetirementDetailsChart {
  if (menu.some((m) => m.id === asked)) return asked
  const kind = asked.includes(':') ? asked.split(':')[0] : asked === 'spending-comparison' ? 'spending' : 'income'
  return menu.find((m) => m.id === `${kind}:compared`)?.id ?? menu[0]!.id
}

/** The spending comparison's printed figure: the mm dialect at two decimals ("$1.18mm", trailing zeros dropped: "$1.1mm"),
 *  below $1mm the dialect as it is. */
const groupedFigure = (v: number): string =>
  Math.abs(v) >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}mm` : formatMmDollar(v)

const dollarTicks = (max: number) => {
  const lattice = niceLattice(Math.max(1_000, max))
  return buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)).map((t) => ({ value: t.dollars, label: t.label }))
}

/** The share of what the rows live on that is not a withdrawal, or null with nothing to share. */
function notWithdrawalShare(rows: readonly LedgerYearRow[]): number | null {
  const kept = rows.reduce((s, r) => s + keptIncome(r), 0)
  const drawn = rows.reduce((s, r) => s + withdrawn(r), 0)
  return kept + drawn > 0 ? kept / (kept + drawn) : null
}

/** The year the money ran out, where it falls in retirement (the band goes there), and the short-years metric. On a side
 *  that holds a spending style the metric carries its own scope in both outcomes, how these rows spend by the side's own
 *  track ("with spending as entered"; "on the essentials alone" where the plan's only date is the essentials' one): the
 *  rule's own chart on this tab can end the other way (the cold reads of 2026-12-16). */
function shortYears(side: ReadySide, market: MarketView): { readonly band?: { readonly year: number; readonly label: string }; readonly line: string; readonly runsTo?: true } {
  const e = endOf(side)
  const spends = side.holds !== undefined ? side.meta.track : null
  if (!e.ranOut || e.row === undefined) return { line: slots.rdShortNone(market, spends, side.plan === true || side.id === 'compared' ? null : side.mid) }
  // The band (and the words saying it is drawn) only where the year falls in the retired rows a chart draws; a run whose
  // money runs out before then says so plainly.
  // Either line names the plan's last year where the money runs out before it (U10's small read, R-H1); `runsTo` says so.
  const runsTo = planRunsTo(side.meta, e.year)
  const named = runsTo !== null ? { runsTo: true as const } : {}
  if (e.row.t < firstRetiredT(side.meta) || retiredPaidRows(side).length === 0) return { line: slots.rdRanOutNoneShown({ name: side.mid, year: e.year }, market, runsTo, spends) + stillHeld(e.row), ...named }
  return { band: { year: e.year, label: copy.rdRanOutBand }, line: slots.rdShortRanOut(e.year, agesIn(side.meta, e.row), market, runsTo, spends) + stillHeld(e.row), ...named }
}

/** What the income chart draws from the run-out year on, `parts` in {@link INCOME_PARTS}' order: that year's income and
 *  withdrawals (its row: money that really moved), each later year's income, and every year's shortage
 *  (`LedgerYearPaid.shortBy`). Null, and the chart ends at the run-out year as before, where the money lasts, the engine's
 *  list could not be read, someone works in one of its years (no bill of such a year is priced), or money is still shut
 *  until 59½ ({@link shownLaterYears}). */
function drawnPastRunOut(side: ReadySide): { readonly parts: readonly (readonly YearValue[])[]; readonly shortage: readonly YearValue[]; readonly care: readonly CareShortage[]; readonly through: number } | null {
  const paid = ledgerRunOutYearOf(side.after)
  const row = side.rows.at(-1)
  if (paid === undefined || row === undefined || row.heldAtRunOut !== undefined || row.t < firstRetiredT(side.meta)) return null
  const later = shownLaterYears(side.rows, side.after)
  const retired = later.flatMap((y) => (y.kind === 'retired' ? [y] : []))
  if (retired.length < later.length) return null
  const year = (t: number): number => side.meta.startCalendarYear + t
  const income = (id: string, y: (typeof retired)[number]): number =>
    id === 'social-security' ? y.socialSecurity : id === 'other' ? y.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0) : 0
  // The part of each shortage long-term care brings; the run-out year's care cost is on its row.
  const care = [{ t: paid.t, shortBy: paid.shortBy, careCost: row.careCost }, ...retired].flatMap((y) => {
    const value = ledgerCareShortage(y, y.careCost) ?? 0
    // Beside the shortage it is part of: the two print alike only where care is all of it.
    const shortage = formatDeltaDollar(y.shortBy)
    const fig = y.shortBy - value < 1 ? shortage : deltaDollarUnder(value, Number(shortage.replaceAll(',', '')))
    return formatDeltaDollar(value) === '0' ? [] : [{ year: year(y.t), value, fig }]
  })
  const careIn = new Map(care.map((c) => [c.year, slots.rdCareShortagePart(slots.taxStratValue(c.fig))]))
  return {
    parts: INCOME_PARTS.map((p) => [{ year: year(row.t), value: Math.max(0, p.read(row)) }, ...retired.map((y) => ({ year: year(y.t), value: income(p.id, y) }))]),
    shortage: [paid, ...retired].map((y) => ({ year: year(y.t), value: y.shortBy, ...(careIn.has(year(y.t)) ? { holds: careIn.get(year(y.t))! } : {}) })),
    care,
    through: year(retired.at(-1)?.t ?? row.t),
  }
}

/** The part of one drawn year's shortage long-term care brings, and its figure as printed. */
interface CareShortage {
  readonly year: number
  readonly value: number
  readonly fig: string
}

/** Which drawn years' shortage long-term care adds to, and the most it adds; nothing where it adds to none. `turned`: beside a
 *  chart in future dollars. */
function careShortageNote(care: readonly CareShortage[], turned: boolean): string[] {
  if (care.length === 0) return []
  const most = care.reduce((m, p) => (p.value > m.value ? p : m))
  return [(turned ? slots.rdCareShortageEach : slots.rdCareShortage)(care.map((c) => c.year), { fig: most.fig, year: most.year })]
}

/** The Spending part's note: with a loan charged in a shown year, it says the Spending bars hold the loan payments (the
 *  row's `spending` holds them, KTD8; b9-56). `turned`: beside a chart in future dollars. */
function spendNote(rows: readonly LedgerYearRow[], careStops: boolean, turned: boolean): string {
  const loans = rows.some((r) => (r.loanPayments ?? 0) > 0)
  // A shown year with a plan that isn't marketplace cover: the premiums are not "marketplace premiums after the discount".
  const covers = new Set(rows.flatMap((r) => r.premiumsByPerson.map((p) => p.cover)))
  const otherCover = covers.has('other') || covers.has('other-then-medicare')
  const marketplace = covers.has('marketplace') || covers.has('marketplace-then-medicare')
  const note = otherCover ? (turned ? slots.rdSpendNoteOtherCoverEach : slots.rdSpendNoteOtherCover)(loans, marketplace) : wordsIn(turned, loans ? 'rdSpendNoteLoans' : 'rdSpendNote')
  // Build 1: a care year's bar holds the care cost too (the row's `spending` does), so the note says so.
  const withCare = rows.some((r) => (r.careCost ?? 0) > 0) ? `${note} ${copy.rdSpendNoteCare}${careStops ? ` ${rows[0]!.alive.length === 1 ? copy.careStopsNoteOne : copy.careStopsNote}` : ''}` : note
  return rows.some((r) => (r.purchaseCost ?? 0) > 0) ? `${withCare} ${copy.rdSpendNotePurchases}` : withCare
}

/** A side as its rule lane ran it, for the notes under its rule chart: the lane's own facts in place of the table's. Never
 *  the essentials-only level's note: the lane runs the rule's own pass, not the floor track. Your plan's lane stops at the
 *  year its rings read, the answer's own, so its facts carry no reason it stops elsewhere (`TableMeta.enteredStop`). */
const laneSide = (side: ReadySide, meta: RuleLaneMeta): ReadySide => ({ ...side, meta: { ...meta, track: 'full' } })

/** A side's rule chart (U8), from its rule lane's rows. */
function ruleView(
  asked: AnalysisInput,
  menu: Menu,
  sides: readonly ReadySide[],
  chart: `rule:${SideId}`,
  title: string,
  updating: boolean,
): RetirementDetailsView {
  // The rule's lane runs the steady and the rough market alone, so this chart is drawn in one of the two and every word
  // under it is that one's: a page on any other market reads the steady one here (the Shell's picker says so).
  const future: TableView = asked.future === 'rough' ? 'rough' : 'steady'
  const input = { ...asked, future }
  const side = sides.find((s) => s.id === chart.slice('rule:'.length))
  const rule = side?.rule
  if (side === undefined || rule === undefined) return { ...menu, kind: 'words', words: copy.analysisRunsWaiting }
  const rows = rule.rows
  if (rows.kind === 'loading') return { ...menu, kind: 'words', words: copy.analysisRunsWaiting }
  if (rows.kind === 'error') return { ...menu, kind: 'words', words: copy.analysisRunsError }
  // R16 (KTD6): the rule's pass failed in this lane's run, so it returned no rows: the unread words, never "nothing fired".
  const name = styleName(rule.settings.style)
  if (rows.kind === 'unread') return { ...menu, kind: 'words', words: slots.probabilityRuleUnreadFailed(name) }
  const ran = laneSide(side, rows.meta)
  // A still-working lead names the chart's start year and why (RULE CHARTS): the window's last year the style picked is
  // said there, so no note says it again.
  const leadNamesYear = input.working === true && rows.meta.yearFromStyle && rows.meta.route === 'no-date'
  const ruleInput = {
    settings: rule.settings,
    rows,
    future: input.future,
    axis: comparisonAxis(rows.meta, input.timeAxis),
    self: side.plan === true ? copy.probabilityRuleSelfPlan : copy.probabilityRuleSelfWhatIf,
    tail: futureNotes(input, [ran], false, undefined, false, rule.settings.style === 'guardrails' ? 'charts' : 'chart', !leadNamesYear),
    updating: updating || rows.updating,
    medicalApart: rule.medicalApart === true,
    medicalBlank: rule.medicalBlank,
    working: input.working === true,
    // The reading's reason is your plan's: a what-if's lane never starts at a date of its own (`copyRunFor`).
    enteredWhy: side.plan === true ? input.enteredWhy : null,
    lineEnds: rule.lineEnds ?? [],
    holdsStocks: rule.holdsStocks === true,
    oneTimeYears: rule.oneTimeYears,
    roughYears: input.roughYears,
    // Stress Test reads the side's table run, at its year and on its spending.
    stress: { stop: stopTimesOf(side.meta), track: side.meta.track },
  }
  const view = rule.settings.style === 'guardrails' ? guardrailsChart(ruleInput) : floorCeilingChart(ruleInput)
  // No chart: a rule whose money ran out before its first retired year says so (U11's B3), else the plain words.
  if (view === null) return { ...menu, kind: 'words', words: ruleRanOutBeforeDrawn(ruleInput) ?? slots.rdShareNone(input.future) }
  return { ...menu, ...view, title, caption: futureCaption(input, [ran]) }
}

/** The line for income a share leaves out, where a year has some: `notKept` says B9 doesn't count it as saved, so it never
 *  prints where a year saved its left over (`incomeSaved`), which reads `leftOver`. */
const leftOutOf = (rows: readonly LedgerYearRow[], notKept: string, leftOver: string): readonly string[] =>
  rows.some((r) => (r.incomeSaved ?? 0) > 0) ? [leftOver] : rows.some((r) => r.incomeNotKept > 0) ? [notKept] : []

type DetailsInput = AnalysisInput & { readonly chart: RetirementDetailsChart; readonly cutLine?: string | null }

export function retirementDetailsView(input: DetailsInput): RetirementDetailsView {
  if (!isRaisedAnalysis(input)) return composeDetails(input, false)
  const view = composeDetails(todaysAnalysis(input), true)
  const figuresToday = (words: readonly string[]): readonly string[] => (holdsDollars(words) ? [copy.displayFiguresToday] : [])
  if (view.kind === 'words') return { ...view, words: [view.words, ...figuresToday([view.words])].join(' ') }
  if (view.kind === 'grouped') return { ...view, notes: [copy.displayChartToday, ...view.notes] }
  if (view.kind === 'donuts') return { ...view, notes: [...figuresToday([view.metric, ...view.notes]), ...view.notes] }
  if (view.kind === 'years' && view.percent) return { ...view, notes: [...figuresToday([...view.metrics, ...view.notes]), ...view.notes] }
  const drawn = composeDetails(input, true)
  const id = view.chart.split(':')[1]
  if (view.kind === 'years') {
    const meta = sideMeta(input, id)
    if (drawn.kind !== 'years' || meta === undefined) return view
    const last = Math.max(...view.sources.flatMap((s) => s.points.map((p) => p.year)))
    return {
      ...view,
      sources: seriesFrom(view.sources, drawn.sources),
      ticks: drawn.ticks,
      split: 'notes',
      ...(holdsDollars([...view.metrics, ...view.notes]) ? { dollars: copy.displayWordsToday } : {}),
      notes: [...futureLines(meta, last - meta.startCalendarYear, { balances: false, income: view.chart.startsWith('income:') }), ...view.notes],
    }
  }
  const rule = (input.alternative?.id === id ? input.alternative : input.compared)?.rule?.rows
  if (rule?.kind !== 'ready') return view
  if (view.kind === 'guardrails') return drawn.kind === 'guardrails' ? { ...view, ...guardrailsInFutureDollars(view, drawn, rule.meta) } : view
  return drawn.kind === 'floor-ceiling' ? { ...view, ...floorCeilingInFutureDollars(view, drawn, rule.meta) } : view
}

/** `turned`: a yearly chart these words stand beside is in future dollars. */
function composeDetails(input: DetailsInput, turned: boolean): RetirementDetailsView {
  const declared = input.alternative === null ? [input.compared] : [input.alternative, input.compared]
  const charts = detailsMenu(declared)
  const chart = shownDetailsChart(input.chart, charts)
  const menu: Menu = { charts, chart }
  const gate = gateSides(input)
  if (gate.kind === 'words') return { ...menu, kind: 'words', words: gate.words }
  const sides = gate.sides
  const market = input.future
  const title = charts.find((c) => c.id === chart)!.label
  const tail = [...(input.cutLine != null ? [input.cutLine] : []), ...futureNotes(input, sides)]
  const captioned: Menu = { ...menu, caption: futureCaption(input, sides) }

  if (chart === 'rule:alternative' || chart === 'rule:compared') return ruleView(input, menu, sides, chart, title, gate.updating)

  if (chart === 'income-comparison' || chart === 'spending-comparison') {
    const alt = sides[0]!
    const cmp = sides[1]!
    const window = sharedRetiredWindow(sides)
    if (window === null) {
      // Words alone: the note never says the years shown stop.
      // Each side may have retired years, but none in common (O3): said so, with the ran-out note where one ran out.
      const out = ranOutNote(sides, market, null, false, false, [], true)
      return { ...captioned, kind: 'words', words: [slots.rdShareNoneShared(market), ...(out !== undefined ? [out] : [])].join(' ') }
    }
    const inWindow = (s: ReadySide) => retiredPaidRows(s).filter((r) => yearOf(s.meta, r) >= window.from && yearOf(s.meta, r) <= window.through)
    const windowNote = slots.rdWindowNote(window.from, window.through)
    // A side's money runs out: said, so "spends less" never reads as a saving (A1).
    const out = ranOutNote(sides, market, window.through, true, true, [], true)
    const outNotes = out !== undefined ? [out] : []
    if (chart === 'income-comparison') {
      // Each side's kept income split over Social Security and other income in proportion (the part past spending that
      // the tool does not keep comes off both), then each withdrawal source: the slices and the hole's share add up.
      const sums = sides.map((s) => {
        const rows = inWindow(s)
        const parts = INCOME_PARTS.map((p) => {
          if (p.id !== 'social-security' && p.id !== 'other') return rows.reduce((sum, r) => sum + Math.max(0, p.read(r)), 0)
          return rows.reduce((sum, r) => {
            const gross = r.socialSecurity + r.otherIncomeByPerson.reduce((x, o) => x + o.gross, 0)
            return gross > 0 ? sum + (Math.max(0, p.read(r)) * keptIncome(r)) / gross : sum
          }, 0)
        })
        const total = parts.reduce((a, b) => a + b, 0)
        return { s, parts, total, share: notWithdrawalShare(rows) }
      })
      const donuts: DonutView[] = sums.map(({ s, parts, total, share }) => ({
        side: s.id,
        title: s.title,
        parts: INCOME_PARTS.map((p, i) => ({
          id: p.id,
          share: total > 0 ? parts[i]! / total : 0,
          colorIndex: p.colorIndex,
          pattern: p.pattern,
          point: slots.rdSlicePoint(p.name, pctWords(total > 0 ? parts[i]! / total : 0)),
        })).filter((p) => p.share > 0),
        centre: slots.analysisPercent(pctWords(share ?? 0)),
      }))
      return {
        ...captioned,
        kind: 'donuts',
        title,
        donuts,
        key: INCOME_PARTS.map((p, i) => ({
          id: p.id,
          name: p.name,
          colorIndex: p.colorIndex,
          pattern: p.pattern,
          shares: sums.map((x) => slots.analysisPercent(pctWords(x.total > 0 ? x.parts[i]! / x.total : 0))),
        })).filter((_, i) => sums.some((x) => x.parts[i]! > 0)),
        // A style-only pair whose two shares print alike (KTD16): one run drawn twice, so the line that says so.
        metric:
          styleOnlyLine(input, alt, cmp, pctWords(sums[0]!.share ?? 0) === pctWords(sums[1]!.share ?? 0)) ??
          slots.rdIncomeComparison(alt.mid, pctWords(sums[0]!.share ?? 0), cmp.mid, pctWords(sums[1]!.share ?? 0), window.from, window.through, market),
        // What "Taxable" holds, where the key names it: a source neither side drew from has no row there.
        notes: [
          windowNote,
          ...outNotes,
          ...(sums.some((x) => x.parts[INCOME_PARTS.findIndex((p) => p.id === 'taxable')]! > 0) ? [copy.investBucketTaxableHolds] : []),
          ...pretaxGivingNote(sides.flatMap((s) => inWindow(s))),
          ...leftOutOf(sides.flatMap(inWindow), copy.rdNotKeptShares, copy.rdLeftOverShares),
          ...tail,
        ],
        ...scopeLeadOf(input, sides),
        updating: gate.updating,
      }
    }
    const totals = sides.map((s) => SPENDING_PARTS.map((p) => inWindow(s).reduce((sum, r) => sum + Math.max(0, p.read(r)), 0)))
    const lattice = niceLattice(Math.max(1_000, ...totals.flat()))
    const all = totals.map((t) => t.reduce((a, b) => a + b, 0))
    const d = direction(all[0]!, all[1]!, formatDeltaDollar)
    // Either side paid in a year before the window (working years, or retired years the other side doesn't share): ONE
    // line says both sides' earlier years are left out, conversions included, so "spends less in all" never reads as a
    // saving those years paid for (round 2, R2F2). It points at Cash Flows only where its paired form shows these two.
    const earlier = sides.some((s) => paidRows(s).some((r) => yearOf(s.meta, r) < window.from))
    const paired = cmp.plan === true && alt.plan !== true
    const beforeNotes = earlier ? [slots.rdBeforeWindow(window.from, paired)] : []
    return {
      ...captioned,
      kind: 'grouped',
      title,
      groups: SPENDING_PARTS.map((p) => p.name),
      series: sides.map((s, i) => ({
        id: `rd-${s.id}`,
        name: s.title,
        role: s.id,
        values: totals[i]!,
        // The mm dialect at two decimals ("~$1.18mm"): six full figures over three groups ran into each other at his window
        // (RC17's look), and the axis formatter's three ("~$1.184mm") still met their neighbour ("~$1.1mm") once the notes
        // column widened beside this chart (milestone 4's review, round 2). Never pre-rounded below $1mm: a part under
        // $5,000 printed "~$0" over a bar with height.
        figures: totals[i]!.map((v) => slots.probabilityBarFigure(groupedFigure(v))),
        points: totals[i]!.map((v, g) => slots.taxStratBarPoint(`${s.title}, ${SPENDING_PARTS[g]!.name}`, formatDeltaDollar(v))),
      })),
      lattice,
      axisDollar: mmAxisFormatterFor(lattice.ceiling),
      metric: styleOnlyLine(input, alt, cmp, d.dir === 'same') ?? slots.rdSpendingComparison(alt.mid, d.fig, d.dir, cmp.mid, window.from, window.through, market),
      notes: [windowNote, ...outNotes, spendNote(sides.flatMap(inWindow), sides.some((s) => s.meta.careStops === true), false), ...beforeNotes, ...tail],
      ...scopeLeadOf(input, sides),
      updating: gate.updating,
    }
  }

  const [kind, sideId] = chart.split(':') as [DetailsKind, SideId]
  if (kind !== 'income' && kind !== 'rate' && kind !== 'spending') return { ...captioned, kind: 'words', words: copy.analysisRunsWaiting }
  const side = sides.find((s) => s.id === sideId) ?? sides.at(-1)!
  const rows = retiredPaidRows(side)
  const short = shortYears(side, market)
  const axis = comparisonAxis(side.meta, input.timeAxis)
  const first = rows[0]
  const last = rows.at(-1)
  // The wider key-metric column where your plan alone says its charts leave its rule out, or its run-out line names the
  // plan's last year (the chair's R3b ruling).
  const base = {
    ...captioned,
    ...axis,
    kind: 'years' as const,
    title,
    ...(short.band !== undefined ? { ranOut: short.band } : {}),
    ...scopeLeadOf(input, sides),
    ...planStyleSplit(sides),
    ...planAloneSplit(sides, short.runsTo === true),
    updating: gate.updating,
  }
  const drawn = kind === 'income' ? drawnPastRunOut(side) : null
  // Asked before the words: a run-out in the first retired year has no paid year, and its own year and the later ones show.
  if (drawn !== null) {
    const out = endOf(side)
    const parts = INCOME_PARTS.flatMap((p, k): YearSource[] => {
      const points = [...rows.map((r) => ({ year: yearOf(side.meta, r), value: Math.max(0, p.read(r)) })), ...drawn.parts[k]!]
      // Only the parts drawn: one more item in the key is one row less of plot, and an empty part names nothing here.
      return !points.some((pt) => pt.value > 0) ? [] : [{ id: p.id, name: p.name, colorIndex: p.colorIndex, pattern: p.pattern, points }]
    })
    // Last, so it stacks on top: with the year's income under it, the column stands as high as the year's need.
    const most = drawn.shortage.reduce((m, p) => (p.value > m.value ? p : m))
    // Income can cover what every one of those years needs: then there is no shortage to draw or name.
    const largest = formatDeltaDollar(most.value)
    const all: YearSource[] = [...parts, ...(largest === '0' ? [] : [{ id: 'shortage', name: copy.shortageName, colorIndex: 5, pattern: 'cross' as const, points: drawn.shortage }])]
    const heights = new Map<number, number>()
    for (const src of all) for (const pt of src.points) heights.set(pt.year, (heights.get(pt.year) ?? 0) + pt.value)
    const spends = side.holds !== undefined ? side.meta.track : null
    const share = notWithdrawalShare(rows)
    const ages = agesIn(side.meta, out.row!)
    return {
      ...base,
      // The wide notes column whether or not the run-out line names the plan's last year: this chart's notes are the longest.
      ...planAloneSplit(sides, true),
      ranOut: { year: out.year, label: copy.rdRanOutBand },
      runsOnTo: drawn.through,
      sources: all,
      ticks: dollarTicks(Math.max(0, ...heights.values())),
      percent: false,
      metrics: [
        // The paid years' share: with none of them there is nothing to share, and the run-out line leads.
        ...(first === undefined || last === undefined || share === null ? [] : [slots.rdShare(pctWords(share), yearOf(side.meta, first), yearOf(side.meta, last), market)]),
        largest === '0' ? slots.rdNoneShortDrawn(out.year, ages, market, spends) : (turned ? slots.rdShortDrawnEach : slots.rdShortDrawn)(out.year, ages, market, { fig: largest, year: most.year }, spends),
      ],
      notes: [...careShortageNote(drawn.care, turned), ...laterYearsNotes(side.meta, side.rows, side.after), ...(share !== null ? leftOutOf(rows, slots.rdNotKeptShortNote(pctWords(share)), slots.rdLeftOverShortNote(pctWords(share))) : []), ...(parts.some((p) => p.id === 'taxable') ? [copy.investBucketTaxableHolds] : []), ...pretaxGivingNote(rows), ...tail],
    }
  }
  // No retired year to draw: where the money ran out first, its note alone says why; else the plain words.
  if (first === undefined || last === undefined) return { ...captioned, kind: 'words', words: endOf(side).ranOut ? short.line : slots.rdShareNone(market) }
  const from = yearOf(side.meta, first)
  const through = yearOf(side.meta, last)

  if (kind === 'rate') {
    const pts = rows.flatMap((r) => {
      const open = startTotal(r)
      // The engine's one watched rate (KTD9, R29), the rate a spending rule reads; a year with no savings has no point.
      return open > 0 ? [{ year: yearOf(side.meta, r), value: watchedRate(withdrawn(r), open) * 100 }] : []
    })
    const max = Math.max(0, ...pts.map((p) => p.value))
    // From 1.5: a 0.5 step, whose one-decimal labels print exactly (a 0.25 step printed 0.25 as "0.3%").
    const lattice = niceLattice(Math.max(1.5, max))
    const ticks = buildYTicks(lattice, (n) => slots.analysisPercent(String(Math.round(n * 10) / 10))).map((t) => ({ value: t.dollars, label: t.label }))
    const high = pts.reduce((h, p) => (p.value > h.value ? p : h), pts[0] ?? { year: from, value: 0 })
    return {
      ...base,
      sources: [{ id: 'rate', name: copy.rdRateName, colorIndex: 2, pattern: 'solid', points: pts }],
      ticks,
      percent: true,
      metrics: [slots.rdRate(pctWords((pts[0]?.value ?? 0) / 100), pts[0]?.year ?? from, pctWords(high.value / 100), high.year, market), short.line],
      notes: [copy.rdRateNote, ...tail],
    }
  }

  const parts = kind === 'income' ? INCOME_PARTS : SPENDING_PARTS
  const sources: YearSource[] = parts
    .map((p) => ({
      id: p.id,
      name: p.name,
      colorIndex: p.colorIndex,
      pattern: p.pattern,
      points: rows.map((r) => ({ year: yearOf(side.meta, r), value: Math.max(0, p.read(r)) })),
      whenDrawn: p.whenDrawn === true,
    }))
    .filter((src) => !src.whenDrawn || src.points.some((pt) => pt.value > 0))
    .map(({ whenDrawn: _w, ...src }) => src)
  const tops = rows.map((_, i) => sources.reduce((s, src) => s + src.points[i]!.value, 0))
  if (kind === 'income') {
    const share = notWithdrawalShare(rows)
    return {
      ...base,
      sources,
      ticks: dollarTicks(Math.max(0, ...tops)),
      percent: false,
      metrics: [share === null ? slots.rdShareNone(market) : slots.rdShare(pctWords(share), from, through, market), short.line],
      // The columns draw every dollar paid; the share leaves out income past spending, said only where a year has some, with the
      // metric's own figure. The legend always names "From taxable" here (no `whenDrawn`), so what "Taxable" holds is always said.
      notes: [...(share !== null ? leftOutOf(rows, slots.rdNotKeptNote(pctWords(share)), slots.rdLeftOverNote(pctWords(share))) : []), copy.investBucketTaxableHolds, ...pretaxGivingNote(rows), ...tail],
    }
  }
  const total = tops.reduce((a, b) => a + b, 0)
  return {
    ...base,
    sources,
    ticks: dollarTicks(Math.max(0, ...tops)),
    percent: false,
    metrics: [slots.rdSpending(formatDeltaDollar(total), from, through, market), short.line],
    notes: [spendNote(rows, side.meta.careStops === true, turned), ...tail],
  }
}
