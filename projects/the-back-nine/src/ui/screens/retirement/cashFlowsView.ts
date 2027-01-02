/*
 * src/ui/screens/retirement/cashFlowsView.ts: Retirement → Cash Flows, composed (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC6; ref 2.16). PURE: the runs' ledger rows and the page's choices in, the page out: the folder tabs, the breadcrumb or
 * the Accounts table switcher, the two selects, the table's columns (RightCapital's grouped headers and drills) and
 * cells, the sentences around it, and the CSV of exactly the cells shown. `CashFlows.tsx` renders what this returns.
 *
 * THE LAWS IT KEEPS (the year table's, U7, re-asserted on RightCapital's grid)
 *  - Every printed figure is ONE field of its run's row, on the table's one grain, through the one figure rule
 *    (`tableFigure`): "~" on a projected figure, year 0's entered pay, other income and spending exact, and the direction
 *    in each column's own words ("drawn", "deposits"), never colour; a short left over in parentheses. Nothing here adds,
 *    nets or re-derives a dollar figure. The Summary's two totals and the employer's part of the deposits
 *    are the engine's readers (`ledgerRowCashIn` and its neighbours in `@engine/sequencing`); RightCapital's summed Income
 *    Inflows / Planned Distribution / Planned Saving cells are not drawn: each is a header over its one-field columns, and
 *    its drill shows every field it holds (the pilot's call, 2026-11-24, b9-6). Every part of a total is on the Summary
 *    itself, never only in a drill. The other named exceptions: the engine's own year-end total
 *    (`ledgerRowEndTotal`, the four buckets plus each inherited IRA, the Act 5 plan's KTD22) in the Accounts
 *    ending-balance Total, said so under the table, and in the paired form's year-end total (U15's `composePaired`);
 *    the Invested assets tab, each figure an engine reader over every account together, said so under the table; the Loan
 *    balances table, each figure intake's own loan schedule (`@intake/loanBalances`), never a row's; and the
 *    Income drill's yield line (`yieldTaxed`, the yearly yield build's R23), the sum of ONE row field's own taxed parts
 *    (`taxableYield`'s ordinary part, qualified dividends and capital-gain distributions; its tax-free part left out, as
 *    its note says), never a figure from two fields.
 *  - A column with nothing in any year of the run is left out, never zero-filled (critique 13), except spending and
 *    income tax (a blank year is a fact), the two totals and Income not kept, each loan, and a bucket's balance where the
 *    household holds that bucket.
 *  - Income tax is `taxPaid` alone and never a drill (its federal, state and payroll split is gap 10); the pay check's
 *    taxes sit in their own columns on working rows, payroll tax never folded into Income tax.
 *  - The Net Worth tab is `netWorthTab.ts`': every figure `@intake/netWorth`'s, never a row's alone.
 *  - Accounts are named from the run's own grouping (`meta.sources`, through `composeYearTable`'s source key).
 *  - A one-future table never stands alone as the odds: the lines above it say which future it is (plan 4.0).
 */
import { historyEndYear, MARKET_ITEMS, marketCaption } from '../../workbench/marketWords'
import type { MarketView } from '../../workbench/markets'
import { claimYearNotes } from '../../birthMonthWords'
import { turning65Notes } from '../../turning65Words'
import { ledgerCareShortage, ledgerRowCashIn, ledgerRowCashOut, ledgerRowDeposits, ledgerRowEmployerDeposits, ledgerIncomeLeft, ledgerLaterIncomeLeft, ledgerLaterCashIn, ledgerLaterCashOut, ledgerRowEndTotal, ledgerRowLeftOverKept, ledgerRowLeftTheRun, ledgerRowMarketGrowth, ledgerRowsAsPaid, ledgerRowStartTotal, ledgerRowWatchedDollars, ledgerRunOutYearOf } from '@engine/sequencing'
import { irmaa } from '@engine/constants/health'
import { loanBalancesReal, type LoanBalances } from '@intake/loanBalances'
import type { LedgerAfterRunOut, LedgerRunOutYear, LedgerYearRow, LoanRecord } from '@shared/model'
import { copy, slots } from '../../copy'
import { inEachYearsDollars, levelAt } from '../../futureDollars'
import { buysToday, futureLines, wordsOn } from '../../futureDollarsWords'
import { styleName } from '../../spendingStyleName'
import { formatDeltaDollar } from '../../money'
import { priceFrameYear } from '@engine/priceIndex'
import { priceFrameOfMeta, answerOnEssentials, coverBeforeMedicareName, enteredStopWords, oneTimeItemName, oneTimeWords, stopTimesOf, stopsAlike, type TableMeta } from '../../workbench/tableRun'
import { composeYearTable, inheritedYearNotes, lifespansLine, movedBySet, payCheckNotes, purchaseNote, tableFigure, type SourceKeyEntry, type TableLine } from '../../workbench/yearTableChrome'
import { composePaired, orderPairedColumns, type PairedColumnId, type PairedFigure } from '../../workbench/railChrome'
import { netWorthTab, type NetWorthChart, type NetWorthColumn, type NetWorthInput } from './netWorthTab'
import type { DrawerTarget } from '../profile/profileView'
import { mapsView, mapsViewSelect, type MapsChoice, type MapsView } from './mapsView'
import { laterYearsNotes, premiumsOf, roughCaption, shownLaterYears, withdrawn, type RoughYears } from './analysisRuns'

/** Maps first, as RightCapital orders them (RC20); the Summary stays the page's first view (the builder's call, RC20). */
export type CashFlowsTab = 'maps' | 'summary' | 'net-worth' | 'invested' | 'accounts'
/** The Summary's drills: RightCapital's underlined headers B9 can break down. Income tax is never one (gap 10). `other`
 *  is Other inflows (gap 5's U5): each inheritance or gift by name. */
export type SummaryDrill = 'income' | 'distribution' | 'other' | 'expenses' | 'saving'
export type AccountsTable = 'end' | 'deposits' | 'withdrawals' | 'rmd' | 'conversions' | 'loans'
/** The plan select: your plan, the working what-if, a kept what-if, the recommendation, or your plan beside the
 *  what-if open on Analysis (U15's paired form). */
export type CashFlowsPick = 'plan' | 'new' | 'recommended' | 'paired' | `kept:${string}`

/** One run's rows as the page may show them. `answerKey` names the committed answer they were asked under. */
export type RunRows =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'withheld'; readonly words: string }
  | {
      readonly kind: 'ready'
      readonly rows: readonly LedgerYearRow[]
      /** What the run-out year paid and the years after it (`Distribution.ledgerAfterRunOut`), or null where the money
       *  lasts. Required, so no host drops it unseen; never joined to `rows`, whose last row is the end of the money. */
      readonly after: LedgerAfterRunOut | null
      readonly meta: TableMeta
      readonly updating: boolean
      readonly answerKey: string
    }

/** A printed cell: its words, and the one row field it prints (null for a word, a lead or a blank). */
export interface CfCell {
  readonly text: string
  readonly value: number | null
  /** Lines under the words below the laptop tier only ({@link withShortage}). Never in the download, whose own column holds them. */
  readonly under?: readonly string[]
}

export interface CfLeaf {
  readonly kind: 'leaf'
  readonly id: string
  readonly header: string
  readonly numeric: boolean
  /** A sticky leading column (Year, Age). */
  readonly lead?: boolean
  /** Held at the table's right edge on a laptop: the Summary's two totals, in view with no scroll however many columns. */
  readonly pin?: boolean
  /** The row's header cell (`th scope="row"`). */
  readonly rowHeader?: boolean
  /** Drawn once per row group, spanning its rows (the paired form's year). */
  readonly spanGroup?: boolean
  /** A header that wraps in a held measure ({@link FieldSpec.wrapHeader}). */
  readonly wrapHeader?: boolean
}

export interface CfGroup {
  readonly kind: 'group'
  readonly id: string
  readonly header: string
  /** The header drills in (drawn underlined). */
  readonly drill?: SummaryDrill
  readonly columns: readonly CfNode[]
}

export type CfNode = CfLeaf | CfGroup

export interface CfRow {
  readonly key: string
  /** The paired form's year: the rows that share it are one group. */
  readonly group?: string
  readonly cells: Readonly<Record<string, CfCell>>
}

export type CfBody =
  | { readonly kind: 'state'; readonly tone: 'status' | 'alert'; readonly words: string; readonly door?: { readonly label: string; readonly target: DrawerTarget } }
  | {
      readonly kind: 'table'
      readonly columns: readonly CfNode[]
      readonly rows: readonly CfRow[]
      /** Rows from before the latest change, kept on screen while the new ones are worked out. */
      readonly busy: boolean
      readonly paired: boolean
    }
  /** Maps (RC20): one year of the shown run, its scrubber and its map (`mapsView.ts`). */
  | { readonly kind: 'maps'; readonly maps: MapsView; readonly busy: boolean }

export interface CfSelect<V extends string> {
  readonly label: string
  readonly items: readonly { readonly value: V; readonly label: string }[]
  readonly value: V
}

export interface CashFlowsView {
  /** Net Worth's chart, over its table; null on every other tab. */
  readonly netWorth: NetWorthChart | null
  readonly tabs: { readonly label: string; readonly items: readonly { readonly id: CashFlowsTab; readonly label: string }[]; readonly value: CashFlowsTab }
  /** The Summary's title: "Summary", or "Summary / Expenses" inside a drill (each crumb but the last goes back). */
  readonly breadcrumb: readonly { readonly label: string; readonly drill: SummaryDrill | null }[] | null
  /** The Accounts tab's title is its table switcher (ref 2.16). */
  readonly accountsSelect: CfSelect<AccountsTable> | null
  /** Maps' title is its view select: the flow or the tiles (ref 2.16's "Waterfall" and "Breakdown"). */
  readonly mapsSelect: CfSelect<MapsChoice> | null
  readonly futureSelect: CfSelect<MarketView>
  readonly planSelect: CfSelect<CashFlowsPick>
  readonly body: CfBody
  /** "Updating: these rows are from before your latest change." while busy. */
  readonly updating: string | null
  /** Above the table: which future, whose lifespans, when work stops, whose age is which. */
  readonly lines: readonly string[]
  /** The first of `lines`, which says which future the table is (`aboutLines`); null with no lines. The market select
   *  is described by it (the council of 2026-12-14's item 3). */
  readonly caption: string | null
  /** Under the table: the stopgaps (the state clause, the missing kinds). */
  readonly stopgaps: readonly string[]
  /** R23's line for the run drawn (gap 9's U9), on the folder tabs' row beside "Today's dollars" as Analysis seats its
   *  own (U10's walk, C-L2: under the table it sat 1,700 to 3,200 px down the page, far past the figures it scopes); null
   *  with no style. */
  readonly ruleScope: string | null
  /** Each year's sentences (R13's flags, the survivor, the steady-from line), "2031: …". */
  readonly yearNotes: readonly string[]
  /** Notes drawn directly under the table, ahead of every other line (the yearly yield build's U6 fix round, M35): a
   *  column whose figures a reader could add to the money coming in says why not where it is read. */
  readonly tableNotes: readonly string[]
  readonly footnotes: readonly string[]
  readonly sourceKey: readonly SourceKeyEntry[]
  /** The CSV of exactly the cells shown, or null with no table, or while the rows shown are from before the latest
   *  change (a file carries no "Updating" line, so it never saves them). */
  readonly csv: string | null
  /** The file's name: the table, the run it shows (the plan select's own label) and the future. */
  readonly csvName: string
}

export interface CashFlowsInput {
  readonly tab: CashFlowsTab
  readonly drill: SummaryDrill | null
  /** Maps' chosen year (sim-year t, null for the first year) and view. */
  readonly maps: { readonly t: number | null; readonly choice: MapsChoice }
  /** A read-only tab (plan 4.0): Maps writes nothing either way; carried to its composer. */
  readonly readOnly: boolean
  readonly accounts: AccountsTable
  /** The drawn run's loans, for the Loan balances table: the plan's, or a picked what-if's own (`loansUnder`), which can
   *  change one or add one. The table is offered only where there is one. */
  readonly loans?: readonly LoanRecord[]
  /** Your plan's own loans, where `loans` are a picked what-if's: a payment above one of these is that what-if's own. */
  readonly planLoans?: readonly LoanRecord[]
  /** What the Net Worth tab reads beside the run; absent with no answer. */
  readonly netWorth?: NetWorthInput
  readonly future: MarketView
  readonly pick: CashFlowsPick
  /** What the plan select can offer. */
  readonly offers: {
    /** The working what-if's name where it holds a change of its own ("New what-if", "Name (changed)"), else null. */
    readonly working: string | null
    readonly kept: readonly { readonly id: string; readonly name: string }[]
    readonly recommended: boolean
    /** The what-if open on Analysis, where there is one to set beside your plan. */
    readonly paired: string | null
  }
  /** Your plan's rows in the shown future. */
  readonly plan: RunRows
  /** The picked run's rows (any pick but your plan), or the what-if's beside your plan's. */
  readonly other?: RunRows
  /** The picked run's name, for its sentences. */
  readonly otherName?: string
  /** The paired form's columns (`pairedColumnsFor` over the what-if's bundle and the answer's draft). */
  readonly pairedColumns?: readonly PairedColumnId[]
  /** The rough window's years (computed once from the committed series): the rough caption is composed from them over
   *  each run shown (`roughCaption`), since where history's years land depends on each run's own stop year. */
  readonly roughYears: RoughYears
  readonly wallCalendarYear: number
  /** The page's one state clause (`composeVerdictStateNote`), or null before an answer. */
  readonly stateClause: string | null
  /** R23's line (gap 9's U9), for the run the page draws (your plan, the picked run, or the pair), where it holds a
   *  spending style: the host's. Null or absent with no style. Rides the folder tabs' row (`CashFlowsView.ruleScope`)
   *  and closes the CSV unless `ruleClauseFile` is given. */
  readonly ruleClause?: string | null
  /** R23's line in the form that closes the CSV (the what-if's names no answer pinned over the page, which a file has no
   *  place for: U11 round 1, D6); absent, the file closes on `ruleClause`. */
  readonly ruleClauseFile?: string | null
  /** What your plan's answer costs with its spending style while someone works, in the full voice, where S1 asks (the
   *  composer's `workingPrice`); null where none is owed or the answer is not read with a style. The page pins that answer
   *  and its price above the table; the downloaded file has no such place, so where your plan's side of a pair names the
   *  style's year (`TableMeta.atHeadline`) its line there ends with this (S22). */
  readonly planPrice: string | null
  /** Recommended is drawn (picked, or beside your plan) and its saved record ranked on "Leave more behind" (U10's second
   *  read, D-H4): a table that shows balances says they count pre-tax money before the heirs' tax. */
  readonly recommendedHeirs?: boolean
  /** The household's own Social Security cut, while it is on: every table here counts it, a what-if's too. */
  readonly cutLine?: string | null
  /** The printed summary's table (`summaryPageView.ts`): of the Summary's columns only each year's two totals and what
   *  explains them, with all savings at year's end beside them. Every note under it follows the columns shown. */
  readonly totalsOnly?: boolean
}

// ---------------------------------------------------------------------------
// The figures
// ---------------------------------------------------------------------------

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
/** The projection mark: a glyph, not a word (R11's "~"). */
const APPROX = '~'
/** A person no longer alive that year. */
const GONE = '–'

/** A figure's words: "~" on a projection, a short year's left over (the one signed field) in parentheses (plan 4.0). Each
 *  column names its own direction in words ("Taxable, drawn", "Roth, deposits"), so no "+" or "−" rides a figure: beside
 *  "~" it read as a minus sign over a positive draw (the pilot's call, 2026-11-24, b9-6). */
const textOf = (f: TableLine | PairedFigure | null): string => {
  if (f === null) return ''
  const core = `${f.approx ? APPROX : ''}${grouped.format(f.dollars)}`
  return 'sign' in f && f.sign === '−' ? `(${core})` : core
}
const cellOf = (f: TableLine | PairedFigure | null): CfCell => ({ text: textOf(f), value: f === null ? null : f.value })

interface FieldSpec {
  readonly id: string
  readonly header: string
  readonly read?: (r: LedgerYearRow) => number | undefined
  /** A word column (the short year): its word, or null. */
  readonly word?: (r: LedgerYearRow) => string | null
  /** Only a field that can fall below zero is signed (a working year's left over). */
  readonly sign?: 'signed'
  readonly entered?: (r: LedgerYearRow) => boolean
  readonly balance?: boolean
  /** Shown even with nothing in any year. */
  readonly always?: boolean
  /** Shown only inside its group's drill. */
  readonly drillOnly?: boolean
  readonly pin?: boolean
  /** The field in a year after the money runs out; absent, the column is blank there. */
  readonly after?: (y: LaterYear) => number | undefined
  readonly afterWord?: (y: LaterYear) => string | null
  /** From the run-out on, a year that paid nothing prints 0: a blank there would read as "not worked out". */
  readonly zeroFromRunOut?: boolean
  /** Its header is far longer than its figures ("…, part of Spending"): it wraps, so the column is no wider than it needs. */
  readonly wrapHeader?: boolean
}

/** A year after the run-out year (`shownLaterYears`). */
type LaterYear = ReturnType<typeof shownLaterYears>[number]
/** A later year the run priced (nobody working). */
const priced = (read: (y: Extract<LaterYear, { kind: 'retired' }>) => number | undefined) => (y: LaterYear): number | undefined => (y.kind === 'retired' ? read(y) : undefined)

interface GroupSpec {
  readonly id: string
  readonly header: string
  readonly drill?: SummaryDrill
  readonly fields: readonly FieldSpec[]
}

interface BandSpec {
  readonly id: string
  readonly header: string
  readonly members: readonly (GroupSpec | FieldSpec)[]
}

const isGroupSpec = (m: GroupSpec | FieldSpec): m is GroupSpec => 'fields' in m

const figureOf = (f: FieldSpec, r: LedgerYearRow): TableLine =>
  f.read === undefined
    ? null
    : tableFigure(f.read(r), { sign: f.sign ?? '', entered: f.entered?.(r) ?? false, ...(f.balance === true || (f.zeroFromRunOut === true && r.ranOut) ? { balance: true } : {}), t: r.t })

const laterFigureOf = (f: FieldSpec, y: LaterYear): TableLine =>
  f.after === undefined ? null : tableFigure(f.after(y), { sign: f.sign ?? '', entered: false, ...(f.balance === true || f.zeroFromRunOut === true ? { balance: true } : {}), t: y.t })

/** A field holds something in some year of the run, the years after its run-out included (a balance column where the
 *  household holds that bucket). */
function holds(f: FieldSpec, rows: readonly LedgerYearRow[], later: readonly LaterYear[] = []): boolean {
  if (f.always === true) return true
  if (f.word !== undefined) return rows.some((r) => f.word!(r) !== null)
  return [...rows.map((r) => figureOf(f, r)), ...later.map((y) => laterFigureOf(f, y))].some((fig) => fig !== null && fig.dollars !== 0)
}

function fieldCell(f: FieldSpec, r: LedgerYearRow): CfCell {
  if (f.word !== undefined) return { text: f.word(r) ?? '', value: null }
  return cellOf(figureOf(f, r))
}

const leaf = (f: FieldSpec): CfLeaf => ({ kind: 'leaf', id: f.id, header: f.header, numeric: f.word === undefined, ...(f.pin === true ? { pin: true } : {}), ...(f.wrapHeader === true ? { wrapHeader: true } : {}) })

/** Gap 5's one-time money (KTD9): the year's total coming in (Other inflows) and the same total going into taxable
 *  (Planned saving's drill), each the engine's one row field. An item's amount is the household's own, so year 0's
 *  prints exact, as entered pay and other income do. Each is named by the kinds the plan holds (U11): a sale's kept money
 *  is never called a gift. */
const oneTimeEntered = () => true
const oneTimeInField = (meta: TableMeta): FieldSpec => ({ id: 'other-inflows', header: oneTimeWords(meta).col, read: (r) => r.oneTimeIn, entered: oneTimeEntered })
const oneTimeKeptField = (meta: TableMeta): FieldSpec => ({ id: 'one-time-kept', header: oneTimeWords(meta).kept, read: (r) => r.oneTimeIn, entered: oneTimeEntered })

/** The year's taxed yield (R23): its ordinary part, qualified dividends and capital-gain distributions, the engine's own
 *  row field (`LedgerLoopRow.taxableYield`); absent where the year carries none. */
const yieldTaxed = (r: LedgerYearRow): number | undefined =>
  r.taxableYield === undefined ? undefined : r.taxableYield.ordinary + r.taxableYield.qualified + r.taxableYield.capitalGainDistributions

/** What the year needed and could not pay (`shortBy`), from the run-out year on: ~0 in a later year its income covered. */
const shortageField = (paid: LedgerRunOutYear | undefined): FieldSpec => ({ id: 'shortage', header: copy.shortageName, read: (r) => (r.ranOut ? paid?.shortBy : undefined), after: priced((y) => y.shortBy), zeroFromRunOut: true })

/** What kind of year each is from the run-out year on. It stands right after Age, so a phone shows it with no scroll: a
 *  later year must never look like an ordinary one. */
const SHORT_YEAR: FieldSpec = {
  id: 'short-year',
  header: copy.cashFlowsColShortYear,
  word: (r) => (r.ranOut ? copy.cashFlowsShortYear : null),
  afterWord: (y) => (y.kind === 'working' ? copy.cashFlowsNotWorkedOut : y.shortBy >= 1 ? copy.shortageName : null),
}

/** The Summary's bands, groups and fields, in RightCapital's reading order. */
function summarySpecs(meta: TableMeta, rows: readonly LedgerYearRow[], paid: LedgerRunOutYear | undefined): BandSpec[] {
  const people = meta.people
  const split = rows[0]?.pretaxDrawByPerson !== undefined
  const enteredYear0 = () => true
  // The run-out year printed as paid: the engine's figure, never the household's own.
  const asPaid = (r: LedgerYearRow): boolean => r.ranOut && paid !== undefined
  const notKept = (r: LedgerYearRow): number | undefined => (asPaid(r) ? ledgerIncomeLeft(paid!) : r.ranOut && r.incomeNotKept < 1 ? undefined : r.incomeNotKept)
  return [
    {
      id: 'in',
      header: copy.cashFlowsBandIn,
      members: [
        {
          id: 'income',
          header: copy.cashFlowsGroupIncome,
          drill: 'income',
          fields: [
            ...people.map((p, i): FieldSpec => ({ id: `pay-${i}`, header: slots.workbenchPairPay(p.label), read: (r) => r.payByPerson[i], entered: enteredYear0, after: (y) => (y.kind === 'working' ? y.payByPerson[i] : undefined) })),
            { id: 'social-security', header: copy.workbenchColSocialSecurity, read: (r) => r.socialSecurity, after: (y) => y.socialSecurity },
            ...people.map((p, i): FieldSpec => ({ id: `other-${i}`, header: slots.cashFlowsOther(p.label), read: (r) => r.otherIncomeByPerson[i]?.gross, entered: enteredYear0, after: (y) => y.otherIncomeByPerson[i]?.gross })),
            ...people.map((p, i): FieldSpec => ({ id: `pay-taxed-${i}`, header: slots.cashFlowsPayTaxed(p.label), read: (r) => r.payTaxableByPerson[i], drillOnly: true })),
            ...people.map((p, i): FieldSpec => ({ id: `other-taxed-${i}`, header: slots.cashFlowsOtherTaxed(p.label), read: (r) => r.otherIncomeByPerson[i]?.taxable, after: (y) => y.otherIncomeByPerson[i]?.taxable, drillOnly: true })),
            // A home sale's federally taxed slice (gap 5's U11, KTD9): income with no money moved, so a taxed-part line here
            // beside the others, never under Income tax (`taxPaid` alone holds its tax) and never on Maps.
            { id: 'home-sale-taxed', header: copy.cashFlowsHomeSaleTaxed, read: (r) => r.homeSaleTaxedGain, drillOnly: true },
            // The year's yield (the yearly yield build's R23, KTD17), on the same pattern: the interest and dividends the
            // taxable money pays, reinvested, so income with no money moved, its tax inside Income tax. Its taxed parts
            // only (tax-free interest is in no tax base the column's tax reads; the note says so). A year with no yield
            // carries no field and reads blank.
            { id: 'yield-taxed', header: copy.cashFlowsYieldTaxed, read: (r) => yieldTaxed(r), drillOnly: true },
          ],
        },
        {
          id: 'distribution',
          header: copy.cashFlowsGroupDistribution,
          drill: 'distribution',
          fields: [
            { id: 'draw-taxable', header: slots.workbenchPairTakenFrom(copy.workbenchSourceTaxable), read: (r) => r.draw.taxable },
            { id: 'draw-pretax', header: slots.workbenchPairTakenFrom(copy.workbenchSourcePretax), read: (r) => r.draw.pretax },
            ...(split
              ? people.map((p, i): FieldSpec => ({
                  id: `draw-pretax-${i}`,
                  header: slots.workbenchPairTakenFrom(slots.workbenchSourcePretaxOf(p.mid)),
                  read: (r) => r.pretaxDrawByPerson?.[i],
                  drillOnly: true,
                }))
              : []),
            { id: 'draw-roth', header: slots.workbenchPairTakenFrom(copy.workbenchSourceRoth), read: (r) => r.draw.roth },
            { id: 'hsa-spend', header: copy.cashFlowsColHsaSpent, read: (r) => r.hsaSpend },
            // Giving sent straight from an IRA: it pays for giving that Spending holds, so it is income here and inside
            // Spending there (its own line in the Expenses drill), and the two totals still meet.
            { id: 'ira-gift', header: copy.cashFlowsColIraGift, read: (r) => r.iraGift?.total },
            // Each inherited IRA's own withdrawal (the Act 5 plan's U13): one column per account, never pooled (KTD22).
            ...meta.inherited.map((inh, k): FieldSpec => ({ id: `draw-inherited-${k}`, header: slots.workbenchPairTakenFrom(inh.label), read: (r) => r.inherited?.[k]?.taken })),
            // Beside an inherited IRA's columns the household's own required column names its source, as Accounts →
            // Required withdrawals does, so it never reads as the year's whole required amount (gap 3's review).
            {
              id: 'rmd',
              header: meta.inherited.length > 0 ? slots.workbenchPairRequiredOf(copy.workbenchSourcePretax) : copy.workbenchPairRequired,
              read: (r) => r.rmd,
              drillOnly: true,
            },
            { id: 'rmd-to-taxable', header: rows.some(movedBySet) ? copy.movedPretaxCol : copy.cashFlowsColRmdMoved, read: (r) => r.rmdToTaxable, drillOnly: true },
            ...meta.inherited.flatMap((inh, k): FieldSpec[] => [
              { id: `inherited-${k}-already-out`, header: slots.cashFlowsInheritedAlreadyOut(inh.label), read: (r) => r.inherited?.[k]?.booked, drillOnly: true },
              { id: `inherited-${k}-moved`, header: slots.cashFlowsInheritedMoved(inh.label), read: (r) => r.inherited?.[k]?.movedToTaxable, drillOnly: true },
            ]),
          ],
        },
        // RightCapital's Other Inflows (gap 5's U5, KTD9): the year's one-time money (`oneTimeIn`, the engine's own
        // total), each item by the household's name in its drill (`oneTimeInByItem`). It lands at the end of its year,
        // so it goes straight back out under Planned saving (`one-time-kept`): the year still balances on single fields.
        {
          id: 'other',
          header: copy.cashFlowsGroupOther,
          drill: 'other',
          fields: [
            oneTimeInField(meta),
            ...(meta.oneTime ?? []).map((item, k): FieldSpec => ({ id: `other-inflows-${k}`, header: oneTimeItemName(item), read: (r) => r.oneTimeInByItem?.[k], entered: enteredYear0, drillOnly: true })),
          ],
        },
        { id: 'total-in', header: copy.cashFlowsColTotalIn, read: (r) => ledgerRowCashIn(r), after: ledgerLaterCashIn, zeroFromRunOut: true, always: true },
      ],
    },
    {
      id: 'out',
      header: copy.cashFlowsBandOut,
      members: [
        {
          id: 'expenses',
          header: copy.cashFlowsGroupExpenses,
          drill: 'expenses',
          fields: [
            // Year 0's spending is the household's own figure on the full pass, and in a working year on either pass (the
            // year table's rule, `yearTableChrome.ts`).
            { id: 'spending', header: copy.workbenchColSpending, read: (r) => r.spending, after: priced((y) => y.spendingPaid), zeroFromRunOut: true, always: true, entered: (r) => !asPaid(r) && (meta.track === 'full' || r.workingYear !== undefined) },
            // Gap 4's U10: the part of Spending that is loan payments, the row's own field (written only in a year a loan is
            // charged, so a plan with none never draws the column: the header's empty-column law). Year 0's is the
            // household's own payments, exact as the Spending that holds it.
            { id: 'loan-payments', header: copy.cashFlowsColLoanPayments, read: (r) => r.loanPayments, after: priced((y) => (y.loanOwed > 0 ? y.loanPaid : undefined)), zeroFromRunOut: true, entered: (r) => !asPaid(r), drillOnly: true, wrapHeader: true },
            // Build 1: the part of Spending that is long-term care, the row's own field (written only in a care year, so a
            // plan with no care cost never draws the column). Grown above prices, so never printed as an entered figure. Blank
            // in a run-out year as paid: the row holds what care cost, and Spending what was paid, which can be less.
            { id: 'care', header: copy.cashFlowsColCare, read: (r) => (asPaid(r) ? undefined : r.careCost), drillOnly: true, wrapHeader: true },
            // The part of Spending that is purchases, on the care's terms (blank in a run-out year as paid). A plan with none
            // never draws the column. Year 0's is the household's own amount, exact as the Spending that holds it.
            { id: 'purchases', header: copy.cashFlowsColPurchases, read: (r) => (asPaid(r) ? undefined : r.purchaseCost), entered: enteredYear0, drillOnly: true, wrapHeader: true },
            // The part of Spending that is giving sent straight from an IRA. Blank in a run-out year as paid, as care is.
            { id: 'ira-gift-spent', header: copy.cashFlowsColIraGift, read: (r) => (asPaid(r) ? undefined : r.iraGift?.total), drillOnly: true, wrapHeader: true },
            { id: 'aca-net', header: coverBeforeMedicareName(meta), read: (r) => r.premiums.acaNet, after: priced((y) => y.premiums.acaNet) },
            { id: 'medicare', header: copy.workbenchLineMedicare, read: (r) => r.premiums.medicare, after: priced((y) => y.premiums.medicare) },
            { id: 'irmaa', header: copy.cashFlowsColIrmaa, read: (r) => r.premiums.irmaaSurcharge, after: priced((y) => y.premiums.irmaaSurcharge), drillOnly: true, wrapHeader: true },
            { id: 'medicare-extras', header: copy.workbenchLineMedicareExtras, read: (r) => r.premiums.medicareExtras, after: priced((y) => y.premiums.medicareExtras) },
          ],
        },
        // `taxPaid` alone, headed "Income tax", never a drill (plan 4.0 and RC6; its split is gap 10).
        { id: 'income-tax', header: copy.workbenchColIncomeTax, read: (r) => r.taxPaid, after: priced((y) => y.taxBilled), always: true },
        {
          id: 'pay-check',
          header: copy.workbenchColPayCheck,
          fields: [
            { id: 'tax-on-pay', header: copy.cashFlowsColPayIncomeTax, read: (r) => r.workingYear?.taxOnOutsideIncome },
            { id: 'payroll', header: copy.workbenchLinePayroll, read: (r) => r.workingYear?.payrollTax },
          ],
        },
        {
          id: 'saving',
          header: copy.cashFlowsGroupSaving,
          drill: 'saving',
          fields: [
            { id: 'put-in-taxable', header: slots.workbenchPairPutIn(copy.workbenchSourceTaxable), read: (r) => r.contribution.taxable },
            { id: 'put-in-pretax', header: slots.workbenchPairPutIn(copy.workbenchSourcePretax), read: (r) => r.contribution.pretax },
            { id: 'put-in-roth', header: slots.workbenchPairPutIn(copy.workbenchSourceRoth), read: (r) => r.contribution.roth },
            { id: 'put-in-hsa', header: slots.workbenchPairPutIn(copy.workbenchSourceHsa), read: (r) => r.contribution.hsa },
            // Inside the put-ins beside it, never on top of them, and in neither total: it never passes through your hands.
            { id: 'employer-part', header: copy.cashFlowsColEmployerPart, read: (r) => ledgerRowEmployerDeposits(r) },
            { id: 'into-savings', header: copy.workbenchLineIntoSavings, read: (r) => r.workingYear?.ownDeposits, drillOnly: true },
            { id: 'left-over', header: copy.workbenchLineLeftOver, read: (r) => r.workingYear?.leftOver, sign: 'signed', drillOnly: true },
            { id: 'kept-in-taxable', header: copy.workbenchLineKeptInTaxable, read: ledgerRowLeftOverKept },
            oneTimeKeptField(meta),
            // An inherited IRA's withdrawal beyond the year's need goes back into savings, as Maps draws it: a part of Total
            // spent and saved, so on the Summary itself (its own column in the distribution drill stays).
            ...meta.inherited.map((inh, k): FieldSpec => ({ id: `inherited-${k}-moved`, header: slots.cashFlowsInheritedMoved(inh.label), read: (r) => r.inherited?.[k]?.movedToTaxable })),
          ],
        },
        { id: 'total-out', header: copy.cashFlowsColTotalOut, read: (r) => ledgerRowCashOut(r, paid), after: ledgerLaterCashOut, zeroFromRunOut: true, always: true, pin: true },
      ],
    },
    {
      id: 'own',
      header: copy.cashFlowsBandOwn,
      members: [
        // What is left of Total inflows after Total spent and saved, under the name Maps gives it. A year whose two totals
        // match prints ~0, so a reader sees that the year adds up.
        // A year from the run-out on prints it only where it did not fall short (`ledgerIncomeLeft`), and a run-out year the
        // engine did not price prints no 0: its shortage is not known.
        { id: 'not-kept', header: copy.cashFlowsColNotKept, read: notKept, after: ledgerLaterIncomeLeft, balance: true, always: true, pin: true },
        shortageField(paid),
        { id: 'conversion', header: copy.workbenchPairToRoth, read: (r) => r.conversion },
      ],
    },
  ]
}

/** The Accounts tab's tables: one column per bucket (the pre-tax one per person where the run keeps them apart), and one
 *  per inherited IRA, never pooled (the Act 5 plan's U13, KTD22); on Required withdrawals each inherited IRA is a group of
 *  its own, its required amount beside what came out and what moved to taxable. */
function accountsFields(table: AccountsTable, meta: TableMeta, rows: readonly LedgerYearRow[], loans: readonly LoanBalances[]): (FieldSpec | GroupSpec)[] {
  const split = rows[0]?.pretaxEndByPerson !== undefined
  const holdsBucket = (b: 'taxable' | 'roth' | 'hsa') => meta.sources[b].length > 0
  const pretaxEnd = split
    ? meta.people.map((p, i): FieldSpec => ({
        id: `pretax-${i}`,
        header: slots.workbenchSourcePretaxOf(p.mid),
        read: (r) => r.pretaxEndByPerson?.[i],
        balance: true,
        always: (meta.sources.pretaxByPerson[i]?.length ?? 0) > 0,
      }))
    : [{ id: 'pretax', header: copy.workbenchSourcePretax, read: (r: LedgerYearRow) => r.end.pretax, balance: true, always: meta.sources.pretax.length > 0 }]
  switch (table) {
    case 'end':
      return [
        { id: 'taxable', header: copy.workbenchSourceTaxable, read: (r) => r.end.taxable, balance: true, always: holdsBucket('taxable') },
        ...pretaxEnd,
        { id: 'roth', header: copy.workbenchSourceRoth, read: (r) => r.end.roth, balance: true, always: holdsBucket('roth') },
        { id: 'hsa', header: copy.workbenchSourceHsa, read: (r) => r.end.hsa, balance: true, always: holdsBucket('hsa') },
        ...meta.inherited.map((inh, k): FieldSpec => ({ id: `inherited-${k}`, header: inh.label, read: (r) => r.inherited?.[k]?.end, balance: true, always: true })),
        // The engine's own year-end total (`ledgerRowEndTotal`: the four buckets plus each inherited IRA, KTD22), said
        // so under the table: the one figure here that is not a single field.
        { id: 'total', header: copy.cashFlowsColTotal, read: (r) => ledgerRowEndTotal(r), balance: true, always: true },
      ]
    case 'deposits':
      return [
        { id: 'taxable', header: copy.workbenchSourceTaxable, read: (r) => r.contribution.taxable },
        // One-time money joins taxable at the end of its year (gap 5's U5): its own line, so the ending balance's jump
        // that year has one.
        { id: 'one-time-taxable', header: oneTimeWords(meta).taxable, read: (r) => r.oneTimeIn, entered: oneTimeEntered },
        { id: 'pretax', header: copy.workbenchSourcePretax, read: (r) => r.contribution.pretax },
        { id: 'roth', header: copy.workbenchSourceRoth, read: (r) => r.contribution.roth },
        { id: 'hsa', header: copy.workbenchSourceHsa, read: (r) => r.contribution.hsa },
      ]
    case 'withdrawals':
      return [
        { id: 'taxable', header: copy.workbenchSourceTaxable, read: (r) => r.draw.taxable },
        ...(split
          ? meta.people.map((p, i): FieldSpec => ({ id: `pretax-${i}`, header: slots.workbenchSourcePretaxOf(p.mid), read: (r) => r.pretaxDrawByPerson?.[i] }))
          : [{ id: 'pretax', header: copy.workbenchSourcePretax, read: (r: LedgerYearRow) => r.draw.pretax }]),
        { id: 'roth', header: copy.workbenchSourceRoth, read: (r) => r.draw.roth },
        { id: 'hsa', header: copy.cashFlowsColHsaSpent, read: (r) => r.hsaSpend },
        { id: 'ira-gift', header: copy.cashFlowsColIraGift, read: (r) => r.iraGift?.total },
        ...meta.inherited.flatMap((inh, k): FieldSpec[] => [
          { id: `inherited-${k}`, header: inh.label, read: (r) => r.inherited?.[k]?.taken },
          { id: `inherited-${k}-already-out`, header: slots.cashFlowsInheritedAlreadyOut(inh.label), read: (r) => r.inherited?.[k]?.booked },
        ]),
      ]
    case 'rmd': {
      const own: FieldSpec[] = [
        { id: 'rmd', header: copy.workbenchPairRequired, read: (r) => r.rmd, always: true },
        { id: 'rmd-given', header: copy.cashFlowsColRmdGiven, read: (r) => r.iraGift?.towardRequired },
        { id: 'rmd-to-taxable', header: rows.some(movedBySet) ? copy.movedPretaxCol : copy.cashFlowsColRmdMoved, read: (r) => r.rmdToTaxable },
      ]
      return [
        // Beside an inherited IRA's group the household's own pair is named too, so no Required column reads as the
        // year's whole required amount (U13's look: "Required withdrawal" blank in 2026, unnamed, beside the ~8,755 the
        // law required from the inherited IRA). Alone, the pair is the table and needs no name.
        ...(meta.inherited.length > 0 ? [{ id: 'pretax', header: copy.workbenchSourcePretax, fields: own }] : own),
        ...meta.inherited.map(
          (inh, k): GroupSpec => ({
            id: `inherited-${k}`,
            header: inh.label,
            fields: [
              { id: `inherited-${k}-required`, header: copy.cashFlowsInheritedRequired, read: (r) => r.inherited?.[k]?.required, always: true },
              { id: `inherited-${k}-taken`, header: copy.cashFlowsInheritedTaken, read: (r) => r.inherited?.[k]?.taken },
              { id: `inherited-${k}-already-out`, header: copy.cashFlowsInheritedBooked, read: (r) => r.inherited?.[k]?.booked },
              { id: `inherited-${k}-moved`, header: copy.cashFlowsInheritedMovedShort, read: (r) => r.inherited?.[k]?.movedToTaxable },
            ],
          }),
        ),
      ]
    }
    // What each loan still owes at the year's end, one column a loan, never taken off the accounts' Total (the register's
    // net-worth negative). A paid-off year prints 0; a year before the balance was entered prints blank.
    case 'loans':
      return loans.map((l, k): FieldSpec => ({ id: `loan-${l.id}`, header: loans.filter((o) => o.name === l.name).length > 1 ? slots.cashFlowsLoanNumbered(l.name, loans.slice(0, k + 1).filter((o) => o.name === l.name).length) : l.name, read: (r) => l.endByT[r.t] ?? undefined, balance: true, always: true }))
    case 'conversions':
      return [{ id: 'conversion', header: copy.workbenchPairToRoth, read: (r) => r.conversion, always: true }]
  }
}

/** The Invested assets tab (the growth-in-dollars build; ref 2.16's Invested Asset): how the year's money went from its
 *  opening balance to its closing one, every account together. Each figure is one row field or one reader of the engine's
 *  (`@engine/sequencing`), never worked out here; in a funded year they add up by the loop's own arithmetic
 *  (`ledgerRowMarketGrowth`'s docblock). */
function investedFields(meta: TableMeta): FieldSpec[] {
  return [
    // The first year opens on the household's own balances, exact as entered.
    { id: 'start-total', header: copy.cashFlowsColStartingBalance, read: (r) => ledgerRowStartTotal(r), balance: true, always: true, entered: () => true },
    { id: 'deposits-all', header: copy.cashFlowsColDepositsAll, read: (r) => ledgerRowDeposits(r) },
    { id: 'left-over-kept', header: copy.cashFlowsColLeftOverKept, read: ledgerRowLeftOverKept },
    { id: 'one-time-taxable', header: oneTimeWords(meta).taxable, read: (r) => r.oneTimeIn, entered: oneTimeEntered },
    { id: 'withdrawals-all', header: copy.cashFlowsColWithdrawalsAll, read: (r) => ledgerRowWatchedDollars(r) },
    { id: 'left-to-others', header: copy.cashFlowsColLeftToOthers, read: (r) => ledgerRowLeftTheRun(r) },
    { id: 'market-growth', header: copy.cashFlowsColMarketGrowth, read: (r) => ledgerRowMarketGrowth(r), sign: 'signed', always: true },
    { id: 'end-total', header: copy.cashFlowsColEndingBalance, read: (r) => ledgerRowEndTotal(r), balance: true, always: true },
  ]
}

/** The Invested assets table's own notes, each only where the rows hold what it explains. */
function investedNotes(meta: TableMeta, rows: readonly LedgerYearRow[]): string[] {
  const moved = (r: LedgerYearRow): boolean => r.conversion > 0 || r.rmdToTaxable > 0 || (r.inherited ?? []).some((e) => e.movedToTaxable > 0)
  const lost = (r: LedgerYearRow): boolean => tableFigure(ledgerRowMarketGrowth(r), { sign: 'signed', entered: false, t: r.t })?.sign === '−'
  return [
    copy.cashFlowsInvestedAccountsNote,
    copy.cashFlowsInvestedOrderNote,
    wordsOn(meta, 'marketGrowthNote'),
    ...(inEachYearsDollars(meta) ? [copy.cashFlowsStartingRaised] : []),
    ...(rows.some(lost) ? [copy.cashFlowsGrowthLossNote] : []),
    ...(rows.some(moved) ? [copy.cashFlowsWithdrawalsMovedNote] : []),
  ]
}

/** Why the year the money runs out does not add up here: it has no growth, and an HSA's money left is no longer counted
 *  (money still shut until 59½ has its own sentence among the year's notes, `stillHeldAtRunOut`). */
const investedRunOutNote = (r: LedgerYearRow): string =>
  r.start.hsa - r.hsaSpend >= 1 ? `${copy.cashFlowsRunOutNoGrowth} ${copy.cashFlowsRunOutHsaLeft}` : copy.cashFlowsRunOutNoGrowth

// ---------------------------------------------------------------------------
// The columns
// ---------------------------------------------------------------------------

const YEAR: CfLeaf = { kind: 'leaf', id: 'year', header: copy.workbenchColYear, numeric: false, lead: true, rowHeader: true }
const AGE: CfLeaf = { kind: 'leaf', id: 'age', header: copy.cashFlowsColAge, numeric: false, lead: true }

/** The Summary's columns at the top or inside one drill, and the fields they print. */
function summaryColumns(meta: TableMeta, rows: readonly LedgerYearRow[], drill: SummaryDrill | null, later: readonly LaterYear[], paid: LedgerRunOutYear | undefined): { columns: CfNode[]; fields: FieldSpec[]; drills: Set<SummaryDrill> } {
  // Only a run whose money runs out has the column; a drill of savings has no later year to mark.
  const marks = holds(SHORT_YEAR, rows, later) && (drill === null || drill === 'income' || drill === 'expenses') ? [SHORT_YEAR] : []
  const fields: FieldSpec[] = [...marks]
  const drills = new Set<SummaryDrill>()
  const columns: CfNode[] = [YEAR, AGE, ...marks.map(leaf)]
  for (const band of summarySpecs(meta, rows, paid)) {
    const members: CfNode[] = []
    for (const m of band.members) {
      if (!isGroupSpec(m)) {
        if (drill === null && holds(m, rows, later)) {
          fields.push(m)
          members.push(leaf(m))
        }
        continue
      }
      const kept = m.fields.filter((f) => holds(f, rows, later))
      if (kept.length === 0) continue
      if (drill !== null) {
        if (m.drill !== drill) continue
        // Spending is cut down to what was paid from the run-out on, so its drill says by how much.
        const shortage = [shortageField(paid)].filter((f) => drill === 'expenses' && holds(f, rows, later))
        fields.push(...kept, ...shortage)
        // Inside a drill the group's header is the table's one band, never a drill of its own (screenshot -06).
        return { columns: [...columns, { kind: 'group', id: m.id, header: m.header, columns: kept.map(leaf) }, ...shortage.map(leaf)], fields, drills }
      }
      // The top shows the group's main fields; where only its drill's fields hold anything, those (it never hides).
      const top = kept.filter((f) => f.drillOnly !== true)
      const shown = top.length > 0 ? top : kept
      const drillable = m.drill !== undefined && kept.length > shown.length
      if (drillable) drills.add(m.drill!)
      fields.push(...shown)
      members.push({ kind: 'group', id: m.id, header: m.header, ...(drillable ? { drill: m.drill! } : {}), columns: shown.map(leaf) })
    }
    if (members.length > 0) columns.push({ kind: 'group', id: band.id, header: band.header, columns: members })
  }
  return { columns, fields, drills }
}

/** The printed summary's columns: the Summary's own totals, the words and figures that explain a run-out, then the savings
 *  left at year's end (the paired table's name for it, since no bucket column stands beside it). */
const TOTALS_ONLY: ReadonlySet<string> = new Set([SHORT_YEAR.id, 'total-in', 'total-out', 'not-kept', 'shortage'])
const END_TOTAL: FieldSpec = { id: 'end-total', header: copy.workbenchPairEndTotal, read: (r) => ledgerRowEndTotal(r), balance: true, always: true }
function totalsColumns(top: readonly FieldSpec[]): { columns: CfNode[]; fields: FieldSpec[] } {
  const fields = [...top.filter((f) => TOTALS_ONLY.has(f.id)), END_TOTAL]
  return { columns: [YEAR, AGE, ...fields.map(leaf)], fields }
}

/** The leaves in reading order. */
export function leavesOf(columns: readonly CfNode[]): CfLeaf[] {
  return columns.flatMap((c) => (c.kind === 'leaf' ? [c] : leavesOf(c.columns)))
}

const yearCell = (year: number): CfCell => ({ text: String(year), value: null })
const ageCell = (meta: TableMeta, r: Pick<LedgerYearRow, 't' | 'alive'>): CfCell => ({
  text: meta.people.map((p, i) => (r.alive[i] === true ? String(p.currentAge + r.t) : GONE)).join('/'),
  value: null,
})

/** A phone shows the run-out word and not the Shortage, whose column stands at the far right, so the word's own cell carries
 *  that column's figure under it. Only where the table holds the column and the year has a shortage. */
function withShortage(cells: Record<string, CfCell>): Record<string, CfCell> {
  const mark = cells[SHORT_YEAR.id]
  const shortage = cells['shortage']
  if (mark === undefined || mark.text === '' || shortage === undefined || (shortage.value ?? 0) < 1) return cells
  return { ...cells, [SHORT_YEAR.id]: { ...mark, under: [...(mark.text === copy.shortageName ? [] : [copy.shortageName]), shortage.text] } }
}

function singleRows(meta: TableMeta, rows: readonly LedgerYearRow[], fields: readonly FieldSpec[]): CfRow[] {
  return rows.map((r) => {
    const cells: Record<string, CfCell> = { year: yearCell(meta.startCalendarYear + r.t), age: ageCell(meta, r) }
    for (const f of fields) cells[f.id] = fieldCell(f, r)
    return { key: String(r.t), cells: withShortage(cells) }
  })
}

/** The years after the run-out, one row each, in the same columns. */
function laterRows(meta: TableMeta, later: readonly LaterYear[], fields: readonly FieldSpec[]): CfRow[] {
  return later.map((y) => {
    const cells: Record<string, CfCell> = { year: yearCell(meta.startCalendarYear + y.t), age: ageCell(meta, y) }
    for (const f of fields) cells[f.id] = f.word !== undefined ? { text: f.afterWord?.(y) ?? '', value: null } : cellOf(laterFigureOf(f, y))
    return { key: String(y.t), cells: withShortage(cells) }
  })
}

/** The sentences of the run-out year and each year after it that the engine's list alone can say: a first death, bills the
 *  year can't pay, a loan it can't pay in full, a working year, how much of a Shortage is long-term care, a surcharge set
 *  before the run-out. One that holds in a run of years is said once (`workbenchNoteThrough`). */
function afterRunOutYearNotes(meta: TableMeta, last: LedgerYearRow, paid: LedgerRunOutYear | undefined, later: readonly LaterYear[], showsSpending: boolean, showsShortage: boolean): string[] {
  const years = [...(paid !== undefined ? [paid] : []), ...later]
  const yearOf = (t: number): number => meta.startCalendarYear + t
  const facts: readonly { readonly note: string; readonly holds: (y: (typeof years)[number]) => boolean }[] = [
    { note: copy.cashFlowsBillsUnpaid, holds: (y) => showsSpending && y.kind !== 'working' && y.unpaidBills >= 1 },
    { note: copy.cashFlowsLoanUnpaid, holds: (y) => showsSpending && y.kind !== 'working' && y.loanOwed - y.loanPaid >= 1 },
    { note: copy.cashFlowsWorkingAfterRunOut, holds: (y) => y.kind === 'working' },
  ]
  // Medicare looks back, so the first later years pay on income from the run-out year or before it.
  const lookback = irmaa.value.magiLookbackYears
  const surcharged = (y: (typeof years)[number]): boolean => showsSpending && y.kind === 'retired' && y.t <= last.t + lookback && y.premiums.irmaaSurcharge >= 1
  const careNote = (y: (typeof years)[number]): string[] => {
    if (!showsShortage || y.kind === 'working') return []
    const care = ledgerCareShortage(y, y.kind === 'run-out' ? last.careCost : y.careCost) ?? 0
    if (care < 1) return []
    // Never a rounded part over the whole it is part of.
    const fig = Math.round(care / 100) * 100 < y.shortBy ? aboutHundred(care) : grouped.format(Math.floor(care))
    return [slots.cashFlowsCareShortage(y.shortBy - care < 1 ? null : fig)]
  }
  return years.flatMap((y, i) => {
    const before = i > 0 ? years[i - 1]!.alive : last.alive
    const survivor = y.alive.filter(Boolean).length === 1 && before.filter(Boolean).length === 2 ? meta.people[y.alive.indexOf(true)] : undefined
    const said = facts.flatMap(({ note, holds: isSo }) => {
      if (!isSo(y) || (i > 0 && isSo(years[i - 1]!))) return []
      let end = i
      while (end + 1 < years.length && isSo(years[end + 1]!)) end++
      return [end > i ? slots.workbenchNoteThrough(note, yearOf(years[end]!.t)) : note]
    })
    return [...(survivor !== undefined ? [slots.workbenchRowSurvivor(survivor.mid, survivor.you)] : []), ...said, ...careNote(y), ...(surcharged(y) ? [slots.afterRunOutSurcharge(yearOf(y.t) - lookback)] : [])].map((n) => slots.cashFlowsYearNote(yearOf(y.t), n))
  })
}

// ---------------------------------------------------------------------------
// The CSV of exactly the cells shown
// ---------------------------------------------------------------------------

const csvField = (s: string): string => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

/** The header rows as drawn: each group's words over its first column, a leaf's on the last header row. */
export function headerRows(columns: readonly CfNode[]): string[][] {
  const depth = (n: CfNode): number => (n.kind === 'leaf' ? 1 : 1 + Math.max(...n.columns.map(depth)))
  const levels = Math.max(...columns.map(depth))
  const out: string[][] = Array.from({ length: levels }, () => [])
  const walk = (n: CfNode, level: number) => {
    if (n.kind === 'leaf') {
      for (let l = level; l < levels - 1; l++) out[l]!.push('')
      out[levels - 1]!.push(n.header)
      return
    }
    // A group sits on its own level from the top (TanStack's header groups); a leaf under a shallower group has blank
    // cells between it and its group.
    const width = leavesOf([n]).length
    out[level]!.push(n.header, ...Array.from({ length: width - 1 }, () => ''))
    for (const child of n.columns) walk(child, level + 1)
  }
  for (const c of columns) walk(c, 0)
  return out
}

/** `first`: the file's first line, where its figures are in each year's own dollars. Absent, the table's header opens it. */
export function cashFlowsCsv(columns: readonly CfNode[], rows: readonly CfRow[], closing: readonly string[] = [], first: readonly string[] = []): string {
  const leaves = leavesOf(columns)
  // A header's no-break spaces hold its words together on the page (`cashFlowsColPayIncomeTax`); a file carries plain ones.
  const heads = headerRows(columns).map((cells) => cells.map((c) => c.replace(/\u00a0/g, ' ').replace(/\u2060/g, '')))
  // The page's own lines close the file (`csvClosing`): one empty row, then each line in the first cell of its own row.
  const lines = [...first.map((l) => [l]), ...heads, ...rows.map((r) => leaves.map((l) => r.cells[l.id]?.text ?? '')), ...(closing.length > 0 ? [[], ...closing.map((l) => [l])] : [])]
  return lines.map((cells) => cells.map(csvField).join(',')).join('\r\n')
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

const DRILL_LABEL: Readonly<Record<SummaryDrill, string>> = {
  income: copy.cashFlowsGroupIncome,
  distribution: copy.cashFlowsGroupDistribution,
  other: copy.cashFlowsGroupOther,
  expenses: copy.cashFlowsGroupExpenses,
  saving: copy.cashFlowsGroupSaving,
}

const ACCOUNTS_ITEMS: readonly { readonly value: AccountsTable; readonly label: string }[] = [
  { value: 'end', label: copy.cashFlowsAccountsEnd },
  { value: 'deposits', label: copy.cashFlowsAccountsDeposits },
  { value: 'withdrawals', label: copy.cashFlowsAccountsWithdrawals },
  { value: 'rmd', label: copy.cashFlowsAccountsRmd },
  { value: 'conversions', label: copy.cashFlowsAccountsConversions },
  { value: 'loans', label: copy.cashFlowsAccountsLoans },
]

/** The plan select's choices, and the pick it shows (a pick no longer offered reads your plan). `single`: Maps draws one
 *  run, so it offers no "Your plan beside the what-if" (a held pair reads your plan there; the builder's call, RC20). */
export function planSelect(offers: CashFlowsInput['offers'], pick: CashFlowsPick, single = false): CfSelect<CashFlowsPick> {
  const items: { value: CashFlowsPick; label: string }[] = [{ value: 'plan', label: copy.workbenchRailPlanLabel }]
  if (offers.working !== null) items.push({ value: 'new', label: offers.working })
  for (const k of offers.kept) items.push({ value: `kept:${k.id}`, label: k.name })
  if (offers.recommended) items.push({ value: 'recommended', label: copy.probabilityPickRecommended })
  if (offers.paired !== null && !single) items.push({ value: 'paired', label: copy.cashFlowsPickPaired })
  return { label: copy.cashFlowsPlanLabel, items, value: items.some((i) => i.value === pick) ? pick : 'plan' }
}

export const stateBody = (rows: Exclude<RunRows, { kind: 'ready' }>): CfBody =>
  rows.kind === 'loading'
    ? { kind: 'state', tone: 'status', words: copy.workbenchTableLoading }
    : rows.kind === 'error'
      ? { kind: 'state', tone: 'alert', words: copy.workbenchTableError }
      : { kind: 'state', tone: 'status', words: rows.words }

/** Where work stops in one run's rows, said by where the year came from (`TableMeta.stopFrom`): the answer's date, the
 *  window's last year, or a what-if's stop-year lever (named for its run, never credited to the answer's date). Where the
 *  plan's spending style puts the answer's date elsewhere (`TableMeta.enteredStop`), the year is said by what it is without
 *  the style. `named`: each run says its own, and whose it is (the paired view, where the two years differ). Read off the
 *  run's own meta, never the plan's, which can still be loading while a picked what-if is ready. */
export function stopLine(meta: TableMeta, run: string, named: 'plan' | 'what-if' | null, maps = false): string {
  const at = stopTimesOf(meta)
  if (at === undefined || meta.route === 'spine') return ''
  if (meta.stopFrom === 'lever') return slots.cashFlowsRunStopsLever(run, at)
  // Your plan's side beside a stop-year lever, at the year its rings read (KTD7): named whatever the other side's year.
  if (meta.atHeadline !== undefined) return slots.cashFlowsRunStopsHeadline(run, at, styleName(meta.atHeadline.style), meta.route === 'dated', 'table')
  const stop = enteredStopWords(meta.enteredStop)
  if (stop !== null) return named !== null ? slots.enteredStopOfRun(run, named === 'plan', at, stop) : slots.enteredStop(maps ? 'figures' : 'table', at, stop)
  if (meta.route === 'typed') return named !== null ? slots.typedStopOfRun(run, at, meta.lastStopMoved) : slots.typedStop(maps ? 'figures' : 'table', at, meta.lastStopMoved)
  if (meta.route === 'dated') return named !== null ? slots.cashFlowsRunStopsDated(run, at) : maps ? slots.mapsStopsIn(at) : slots.workbenchStopsIn(at)
  return named !== null ? slots.cashFlowsRunStopsNoDate(run, at) : maps ? slots.mapsNoDate(at) : slots.workbenchNoDate(at)
}

/** The years one of them works on after the first stop (the separate-stops build's U5): what comes in after taxes and what
 *  savings pay, off the table's own rows, so it is the run's answer for the years it names. Nothing where they stop together,
 *  or where the money ran out before those years began. */
function betweenStopsLine(meta: TableMeta, shown: readonly LedgerYearRow[]): string {
  // A range over years is read in today's dollars: raised, a level income would print as a wide one.
  const rows = meta.eachYear?.rows ?? shown
  const from = meta.stopYear
  const until = meta.lastStop?.year
  if (from === undefined || until === undefined) return ''
  const between = rows.flatMap((r) => {
    const year = meta.startCalendarYear + r.t
    return r.workingYear !== undefined && !r.ranOut && year >= from && year < until ? [{ year, w: r.workingYear, savings: withdrawn(r), premiums: paysPremiums(r) }] : []
  })
  if (between.length === 0) return ''
  const ends = (figures: readonly number[]): readonly [string, string] => [formatDeltaDollar(Math.min(...figures)), formatDeltaDollar(Math.max(...figures))]
  return slots.cashFlowsBetweenStops(
    between[0]!.year,
    between.at(-1)!.year,
    ends(between.map(({ w }) => w.pay + w.socialSecurity + w.otherIncome - w.payrollTax - w.taxOnOutsideIncome)),
    ends(between.map((b) => b.savings)),
    between.some((b) => b.premiums),
    inEachYearsDollars(meta),
  )
}

/** A run the rough caption names (`roughCaption`): its name as the page names it, and its own rows' meta. */
interface RoughRun {
  readonly name: string
  readonly meta: TableMeta
}

/** Which future, whose lifespans, when work stops (`stops`), whose age is which: the words over a table (or, `maps`,
 *  over one year's map, worded for its figures). Over a run that is not your plan, the steady sentence says the pinned
 *  answer reads your plan, not this table's run. */
function aboutLines(
  meta: TableMeta,
  future: MarketView,
  input: CashFlowsInput,
  stops: readonly string[],
  plansOwn: boolean,
  runs: readonly RoughRun[],
  withAges = true,
  maps = false,
): string[] {
  return [
    marketCaption(future, runs, { steady: () => (plansOwn ? copy.workbenchSteadyWhat : copy.cashFlowsSteadyWhatOther), rough: () => roughCaption(runs, input.roughYears, 'page') }),
    lifespansLine(meta.people),
    input.cutLine ?? '',
    ...stops,
    meta.track === 'floor' ? (maps ? slots.mapsFloorTrack(answerOnEssentials(meta)) : slots.workbenchFloorTrack(answerOnEssentials(meta))) : '',
    input.wallCalendarYear > meta.startCalendarYear ? (maps ? slots.mapsAged(meta.startCalendarYear) : slots.workbenchAged(meta.startCalendarYear)) : '',
    meta.people.length > 1 && withAges ? slots.cashFlowsAgesKey(meta.people.map((p) => p.label)) : '',
  ].filter((s) => s !== '')
}

/** The words over the Loan balances table: a schedule, not a future, so no market's line, no stop and no spending. What it
 *  shares with every table: how long the years run, the year an older plan starts in, and whose age is which. */
function loanLines(meta: TableMeta, input: CashFlowsInput): string[] {
  return [
    copy.cashFlowsLoanBalancesWhat,
    lifespansLine(meta.people),
    input.wallCalendarYear > meta.startCalendarYear ? slots.workbenchAged(meta.startCalendarYear) : '',
    meta.people.length > 1 ? slots.cashFlowsAgesKey(meta.people.map((p) => p.label)) : '',
  ].filter((s) => s !== '')
}
/** Some year of the run moved part of its required withdrawal to taxable, at the table's own grain: money a pre-tax draw's
 *  column leaves out. */
const movesRequired = (rows: readonly LedgerYearRow[]): boolean => rows.some((r) => tableFigure(r.rmdToTaxable, { sign: '', entered: false, t: r.t }) !== null)

/** The sim year a run's money ran out in, or null. */
const ranOutTOf = (rows: readonly LedgerYearRow[]): number | null => rows.find((r) => r.ranOut)?.t ?? null

/** The loans a home sale pays, in one future. The engine leaves out a sale from the year the money runs out, and the loan
 *  payments were built before any future, so there the loan is paid by nobody and the note says that. */
function saleLoanNotes(meta: TableMeta, ranOutT: number | null): string[] {
  const all = meta.loansPaidBySale ?? []
  const names = (list: typeof all): string[] => list.map((l) => l.name)
  const paid = all.filter((l) => ranOutT === null || l.t < ranOutT)
  const [whole, part, missed] = [paid.filter((l) => !l.part), paid.filter((l) => l.part), all.filter((l) => !paid.includes(l))]
  return [
    ...(whole.length > 0 ? [slots.cashFlowsSalePaysLoan(names(whole), false)] : []),
    ...(part.length > 0 ? [slots.cashFlowsSalePaysLoan(names(part), true)] : []),
    ...(missed.length > 0 ? [slots.cashFlowsSaleMissesLoan(names(missed))] : []),
  ]
}

/** …under a pair: said once where both sides hold it, else with the side it is true of. */
function pairedSaleLoanNotes(sides: readonly { readonly name: string; readonly run: Extract<RunRows, { kind: 'ready' }> }[]): string[] {
  const said = sides.map(({ name, run }) => ({ name, notes: saleLoanNotes(run.meta, ranOutTOf(run.rows)) }))
  const every = (n: string): boolean => said.every((s) => s.notes.includes(n))
  return [...new Set(said.flatMap((s) => s.notes.map((n) => (every(n) ? n : slots.cashFlowsSideNote(s.name, n)))))]
}

/** The notes under one run's table, each only where the column it explains is shown (the Accounts tables and the drills
 *  show other columns than the year table `composeYearTable` notes for). `pretaxMoved`: a pre-tax draw shows, and some of
 *  the required withdrawal only moved. `requiredMoved`: the latter in the whole run, said beside the totals that leave it out. */
function singleFootnotes(columns: readonly CfNode[], meta: TableMeta, deposits: boolean, showsTotal: boolean, pretaxMoved: boolean, requiredMoved: boolean, firstYearPaid = false, sets = { moved: false, any: false }, inTotals?: readonly CfNode[], ranOutT: number | null = null): string[] {
  const shown = new Set(leavesOf(columns).map((l) => l.id))
  // Money the two totals hold (or leave out) needs its note though the printed totals draw no column for it.
  const behind = inTotals === undefined ? shown : new Set(leavesOf(inTotals).map((l) => l.id))
  const putIn = deposits || [...shown].some((id) => id.startsWith('put-in-'))
  return [
    shown.has('start-total') ? copy.cashFlowsInvestedApproxNote : firstYearPaid ? copy.cashFlowsWorkedOutNote : copy.workbenchApproxNote,
    // One Deposits column has no "each account" to speak of.
    ...(putIn ? [shown.has('deposits-all') ? copy.savMatchNote : copy.workbenchMatchNote] : []),
    ...(behind.has('employer-part') && shown.has('total-out') ? [copy.cashFlowsEmployerPartNote] : []),
    ...(shown.has('total-out') ? [copy.cashFlowsTotalsNote, copy.cashFlowsTotalsRoundingNote] : []),
    ...(shown.has('total-in') && shown.has('total-out') && requiredMoved ? [sets.moved ? copy.movedPretaxTotalsNote : copy.cashFlowsRequiredMovedNote] : []),
    ...(sets.any && [...shown].some((id) => id.startsWith('draw-') || id.startsWith('pretax') || id === 'taxable' || id === 'roth') ? [copy.cashFlowsSetNote] : []),
    ...(shown.has('into-savings') ? [copy.cashFlowsIntoSavingsNote] : []),
    // Either of the pay check's two taxes brings its notes (a year can owe payroll tax and no income tax on pay).
    ...(shown.has('tax-on-pay') || shown.has('payroll') ? payCheckNotes(meta) : []),
    ...(shown.has('rmd') ? [copy.workbenchRequiredNote] : []),
    ...(pretaxMoved ? [copy.cashFlowsPretaxDrawnNote] : []),
    ...([...shown].some((id) => /^inherited-\d+-required$/.test(id)) ? [copy.cashFlowsInheritedRequiredNote] : []),
    ...([...shown].some((id) => /^inherited-\d+-already-out$/.test(id)) ? [copy.cashFlowsInheritedBookedNote] : []),
    // Before the one-time money's note, which says none of what is left pays that year's bills.
    ...(shown.has('loan-payments') || shown.has('total-in') ? saleLoanNotes(meta, ranOutT) : []),
    ...([...behind].some((id) => id === 'one-time-kept' || id === 'one-time-taxable' || /^other-inflows(-\d+)?$/.test(id)) ? [wordsOn(meta, oneTimeWords(meta).note)] : []),
    ...(shown.has('total-in') && (meta.oneTime ?? []).some((i) => i.kind === 'lifeInsurance' && i.neverDue === true) ? [copy.cashFlowsLifeNotHere] : []),
    ...(shown.has('home-sale-taxed') ? [copy.cashFlowsHomeSaleTaxedNote] : []),
    ...(shown.has('care') ? [meta.careStops === true ? `${copy.cashFlowsCareNote} ${meta.people.length === 1 ? copy.careStopsNoteOne : copy.careStopsNote}` : copy.cashFlowsCareNote] : []),
    ...(shown.has('purchases') ? [copy.cashFlowsPurchasesNote] : []),
    ...(shown.has('ira-gift') || shown.has('ira-gift-spent') || shown.has('rmd-given') ? [copy.cashFlowsIraGiftNote] : []),
    ...(shown.has('loan-payments') ? [meta.loanPaidOffEarly === true ? `${wordsOn(meta, 'cashFlowsLoanNote')} ${copy.cashFlowsLoanPaidOffEarlyNote}` : wordsOn(meta, 'cashFlowsLoanNote')] : []),
    ...(showsTotal ? [copy.cashFlowsEndTotalNote] : []),
  ]
}

/** What the run-out changes in the columns shown. Where someone still works in the run-out year, its Spending is what the
 *  year needed, so the first sentence is left off (`paid`; `cashFlowsRunOutAsked` says it). */
function shortageNotes(columns: readonly CfNode[], paid: boolean): string[] {
  const shown = new Set(leavesOf(columns).map((l) => l.id))
  if (!shown.has('shortage')) return []
  const words = [...(paid ? [copy.cashFlowsSpendingPaidNote] : []), copy.cashFlowsShortageNote, ...(shown.has('not-kept') ? [copy.cashFlowsNotKeptBlankNote] : [])]
  return [words.join(' ')]
}

/** Under a pair, the pay check's notes of both sides, each once. Where Retirement expenses start at the first stop on one side
 *  alone, the two hold a state's tax on pay in different years: a note true of one side names it. */
function pairedPayCheckNotes(a: { readonly name: string; readonly meta: TableMeta }, b: { readonly name: string; readonly meta: TableMeta }, where: 'table' | 'pair'): string[] {
  const [notesA, notesB] = [payCheckNotes(a.meta, where), payCheckNotes(b.meta, where)]
  if (a.meta.spendingFrom === b.meta.spendingFrom) return [...new Set([...notesA, ...notesB])]
  const own = (notes: readonly string[], others: readonly string[], name: string) => notes.filter((n) => !others.includes(n)).map((n) => slots.cashFlowsSideNote(name, n))
  return [...notesA.filter((n) => notesB.includes(n)), ...own(notesA, notesB, a.name), ...own(notesB, notesA, b.name)]
}

/** Under a pair with a Spending column: what each run-out year's Spending is. One sentence where both hold what was paid;
 *  where someone works in a run-out year (or the list is unread) its row holds what the year needed, so each is named. */
function pairedSpendingNotes(sides: readonly { readonly name: string; readonly run: Extract<RunRows, { kind: 'ready' }> }[]): string[] {
  const out = sides.flatMap(({ name, run }) => {
    const row = run.rows.find((r) => r.ranOut)
    return row === undefined ? [] : [{ name, year: run.meta.startCalendarYear + row.t, paid: ledgerRunOutYearOf(run.after) !== undefined }]
  })
  if (out.length > 0 && out.every((o) => o.paid)) return [copy.cashFlowsSpendingPaidNote]
  return out.map((o) => slots.cashFlowsPairedRunOutSpending(o.year, o.name, o.paid))
}

/** A name a file can hold: the label's letters and digits, joined by hyphens (accents dropped), at most 48 characters. */
function fileSlug(label: string, fallback: string): string {
  const slug = label
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '')
  return slug === '' ? fallback : slug
}

/** The page's stopgap lines: the state clause. (KTD32's yield line left with the yearly yield build's U4: the engine
 *  charges the yield in every year. The kinds line, "bank accounts aren't in this table yet", left with his sit-down's
 *  note 25: a bank account is entered since note 13, and its cash is in every figure.) */
function stopgapLines(input: CashFlowsInput): string[] {
  return [
    ...(input.stateClause !== null ? [input.stateClause] : []),
    // R23's line left these lines for the folder tabs' row (U10's walk, C-L2): `CashFlowsView.ruleScope`.
  ]
}

/** The lines a page prints around its table, which a file closes on too (`csvClosing`). */
interface PageLines {
  /** The file's first line where it is not the future's: the Loan balances table's own. */
  readonly what?: string
  /** The words over the table after its first line (whose lifespans, when work stops, the aged plan, whose age is which). */
  readonly about: readonly string[]
  /** The notes directly under the table. */
  readonly tableNotes: readonly string[]
  readonly yearNotes: readonly string[]
  readonly sourceKey: readonly SourceKeyEntry[]
  readonly footnotes: readonly string[]
}

/**
 * The lines that close a CSV (U10's walk, D-H3): which future the file is, then every line the page prints around its
 * table (U10's second read, D-W2: the file once kept only the stopgaps, so it lost the lifespans, whose age is which, the
 * year notes, the "~" key and the dollars basis), in the page's order: the words over the table, the dollars basis (on the
 * page a button whose drawer says it, `displayTodaysDollarsLine`), the notes under the table, each year's notes, the
 * sources key as the page prints it, the footnotes and the stopgap lines (the state clause, so a file's "Income tax" never
 * reads as the whole bill where state tax isn't priced, and the kinds line), then R23's line where the run holds a
 * spending style. The steady sentence and a what-if's R23 line are the page's without their pointer at the answer pinned
 * over the page, which a file has no place for.
 */
function csvClosing(input: CashFlowsInput, runs: readonly RoughRun[], page: PageLines): string[] {
  return [
    page.what ?? marketCaption(input.future, runs, { steady: () => copy.workbenchSteadyWhatFile, rough: () => roughCaption(runs, input.roughYears, 'page') }),
    ...page.about,
    ...(runs.some((r) => inEachYearsDollars(r.meta)) ? [] : [copy.displayTodaysDollarsLine]),
    ...page.tableNotes,
    ...page.yearNotes,
    ...page.sourceKey.map((e) => `${e.label}: ${e.accounts}`),
    ...page.footnotes,
    ...stopgapLines(input),
    ...fileRuleClause(input),
  ]
}

/** R23's line as the file closes on it: its file form where the host gave one, else the page's. */
function fileRuleClause(input: CashFlowsInput): string[] {
  const line = input.ruleClauseFile !== undefined ? input.ruleClauseFile : input.ruleClause
  return line != null ? [line] : []
}

/** A premium on a $100 grain, as its sentences quote it ("about"). */
const aboutHundred = (v: number): string => grouped.format(Math.round(v / 100) * 100)
const paysPremiums = (r: LedgerYearRow): boolean => Math.round(premiumsOf(r) / 100) > 0

/** The one still working and the one who has stopped in a year with exactly one of each, by person; null in any other year. */
function whoWorks(meta: TableMeta, r: LedgerYearRow): { readonly worker: number; readonly stopped: number } | null {
  const works = (i: number) => (r.payByPerson[i] ?? 0) > 0
  const workers = meta.people.flatMap((_, i) => (works(i) ? [i] : []))
  const stopped = meta.people.flatMap((_, i) => (r.alive[i] === true && !works(i) ? [i] : []))
  return workers.length === 1 && stopped.length === 1 ? { worker: workers[0]!, stopped: stopped[0]! } : null
}

/** A year where the one who has stopped pays for their own cover before Medicare, and nothing is charged for the one still
 *  working: the plan at work covers that one alone. (A later job with no cover charges the worker too.) */
function ownCoverYear(meta: TableMeta, r: LedgerYearRow): boolean {
  const who = r.premiums.acaNet > 0 ? whoWorks(meta, r) : null
  return who !== null && r.premiumsByPerson[who.worker]?.cover === 'none'
}

/** Who pays for whose premiums while one of a couple still works and the other has stopped, on the first working year of
 *  each kind (U10's second read, D-W8): the stopped one's own cover before Medicare, then their Medicare. Savings pay both.
 *  No Medicare note where its first year doesn't read that way: a year priced on the Marketplace for the worker too, more than
 *  one worker or none stopped, a year the money runs out, a bill pay covered, or a worker charged Medicare too (U6: a later
 *  job with no cover), whose bill is in the same figure. */
function premiumsWhileWorking(meta: TableMeta, rows: readonly LedgerYearRow[]): readonly { readonly t: number; readonly note: string }[] {
  const noteOn = (r: LedgerYearRow, words: typeof slots.cashFlowsRowMedicareWhileWorking) => {
    const who = whoWorks(meta, r)
    if (who === null || r.ranOut || r.workingYear?.paidFromLeftOver !== undefined) return []
    const worker = meta.people[who.worker]!
    return [{ t: r.t, note: words(meta.people[who.stopped]!.possessive, worker.mid, worker.you, aboutHundred(premiumsOf(r))) }]
  }
  const working = rows.filter((r) => r.workingYear !== undefined && paysPremiums(r))
  const own = working.find((r) => ownCoverYear(meta, r))
  const medicare = working.find((r) => !ownCoverYear(meta, r))
  const workerCharged = meta.lastStop?.medicareFrom
  const medicareAlone =
    medicare !== undefined && medicare.premiums.acaNet === 0 && medicare.acaIncome === undefined && !(workerCharged !== undefined && meta.startCalendarYear + medicare.t >= workerCharged)
  return [...(own !== undefined ? noteOn(own, slots.cashFlowsRowCoverWhileWorking) : []), ...(medicareAlone ? noteOn(medicare, slots.cashFlowsRowMedicareWhileWorking) : [])]
}

export function cashFlowsView(input: CashFlowsInput): CashFlowsView {
  const { tab, future } = input
  const plan = planSelect(input.offers, input.pick, tab === 'maps' || tab === 'net-worth')
  const pick = plan.value
  const paired = pick === 'paired'
  const drill = tab === 'summary' && !paired ? input.drill : null
  const runLoans = input.loans ?? []
  // A pick of Loan balances on a run with no loan reads the first table.
  const accounts: AccountsTable = input.accounts === 'loans' && runLoans.length === 0 ? 'end' : input.accounts
  const base = {
    tabs: {
      label: copy.cashFlowsTabsLabel,
      items: [
        { id: 'maps' as const, label: copy.cashFlowsTabMaps },
        { id: 'summary' as const, label: copy.cashFlowsTabSummary },
        { id: 'net-worth' as const, label: copy.cashFlowsTabNetWorth },
        { id: 'invested' as const, label: copy.cashFlowsTabInvested },
        { id: 'accounts' as const, label: copy.cashFlowsTabAccounts },
      ],
      value: tab,
    },
    accountsSelect: tab === 'accounts' && !paired ? { label: copy.cashFlowsAccountsLabel, items: ACCOUNTS_ITEMS.filter((i) => i.value !== 'loans' || runLoans.length > 0), value: accounts } : null,
    mapsSelect: tab === 'maps' ? mapsViewSelect(input.maps.choice) : null,
    futureSelect: {
      label: copy.workbenchViewLegend,
      items: MARKET_ITEMS,
      value: future,
    },
    planSelect: plan,
    ruleScope: input.ruleClause ?? null,
    netWorth: null,
  }
  // The dollars the page shows: each year's own where the shell raised the run it hands over (`futureDollars.ts`).
  const shownRun = paired || pick === 'plan' ? input.plan : input.other
  const each = shownRun?.kind === 'ready' && inEachYearsDollars(shownRun.meta)
  const fileFirst = shownRun?.kind === 'ready' && each ? [slots.futureFile(priceFrameYear(priceFrameOfMeta(shownRun.meta)))] : []
  /** What a table in future dollars says under it, once ({@link futureLines}): the last year with money, where it shows balances. */
  const dollarsNotes = (meta: TableMeta, rows: readonly LedgerYearRow[], lastT: number, ending: boolean, balances: boolean, income: boolean): string[] => {
    const last = rows.findLast((r) => !r.ranOut)
    return futureLines(meta, lastT, { balances, income, large: ending && last !== undefined ? buysToday(meta, last.t, ledgerRowEndTotal(last)) : null })
  }
  // The file's name: the table shown, then its run (a one-run CSV has no run column): the plan select's own label, or, in
  // the paired form, the what-if it sets beside your plan.
  const runSlug = paired
    ? `your-plan-and-${fileSlug(input.otherName ?? copy.workbenchRailWhatIfLabel, 'what-if')}`
    : fileSlug(plan.items.find((i) => i.value === pick)?.label ?? '', pick === 'plan' ? 'plan' : 'what-if')
  const nameFor = (validDrill: boolean): string =>
    `cash-flows-${paired ? 'paired' : tab === 'accounts' ? accounts : validDrill && drill !== null ? drill : tab}-${runSlug}-${future}${each ? '-future-dollars' : ''}.csv`
  const crumbs = (valid: boolean): CashFlowsView['breadcrumb'] =>
    // The paired form is one table on either tab (it has no Accounts tables and no drills): its title names it.
    paired
      ? [{ label: copy.cashFlowsPickPaired, drill: null }]
      : tab === 'net-worth'
      ? [{ label: copy.cashFlowsTabNetWorth, drill: null }]
      : tab === 'invested'
      ? [{ label: copy.cashFlowsTabInvested, drill: null }]
      : tab !== 'summary'
      ? null
      : drill !== null && valid
        ? [
            { label: copy.cashFlowsTabSummary, drill: null },
            { label: DRILL_LABEL[drill], drill },
          ]
        : [{ label: copy.cashFlowsTabSummary, drill: null }]
  const empty = (body: CfBody): CashFlowsView => ({
    ...base,
    breadcrumb: crumbs(false),
    body,
    updating: null,
    lines: [],
    caption: null,
    stopgaps: [],
    yearNotes: [],
    tableNotes: [],
    footnotes: [],
    sourceKey: [],
    csv: null,
    csvName: nameFor(false),
  })

  // ── Your plan beside the what-if (U15's paired form) ──
  if (paired) {
    const other = input.other ?? { kind: 'loading' as const }
    if (input.plan.kind !== 'ready') return empty(stateBody(input.plan))
    if (other.kind !== 'ready') return empty(stateBody(other))
    // Rows pair only on one answer (U14's report, section 5): until both runs are on it, the newer one is worked out.
    if (input.plan.answerKey !== other.answerKey) return empty({ kind: 'state', tone: 'status', words: copy.workbenchTableLoading })
    const whatIfName = input.otherName ?? copy.workbenchRailWhatIfLabel
    // Where either run has a working year, the pay check's two taxes ride the pair (Income tax leaves out a working
    // year's tax on pay, so a working row read beside a retired one would look tax-free): plan 4.0's tax-label law.
    const working = input.plan.rows.some((r) => r.workingYear !== undefined) || other.rows.some((r) => r.workingYear !== undefined)
    const want = new Set<PairedColumnId>([...(input.pairedColumns ?? ['income-tax', 'end-total']), ...(working ? (['tax-on-pay', 'payroll'] as const) : [])])
    const table = composePaired({
      columns: orderPairedColumns(want),
      // The run-out year as paid, as the Summary prints it: one name, one number.
      plan: { rows: ledgerRowsAsPaid(input.plan.rows, input.plan.after), meta: input.plan.meta },
      whatIf: { rows: ledgerRowsAsPaid(other.rows, other.after), meta: other.meta },
      names: { plan: copy.workbenchRailPlanLabel, whatIf: whatIfName },
    })
    const columns: CfNode[] = [
      { ...YEAR, rowHeader: false, spanGroup: true },
      { kind: 'leaf', id: 'run', header: copy.cashFlowsColRun, numeric: false, rowHeader: true },
      ...table.columns.map((c): CfLeaf => ({ kind: 'leaf', id: c.id, header: c.header, numeric: true })),
    ]
    const rows: CfRow[] = table.rows.flatMap((r) =>
      (['plan', 'whatIf'] as const).map((side) => {
        const cells: Record<string, CfCell> = {
          year: yearCell(r.year),
          run: { text: side === 'plan' ? copy.workbenchRailPlanLabel : whatIfName, value: null },
        }
        table.columns.forEach((c, i) => {
          cells[c.id] = cellOf(r.cells[i]![side])
        })
        return { key: `${r.t}-${side}`, group: String(r.year), cells }
      }),
    )
    const busy = input.plan.updating || other.updating
    // One stop line over both runs where they stop alike, the last stop included; each run's, named, where they differ.
    const planMeta = input.plan.meta
    const named = !stopsAlike(planMeta, other.meta)
    const planStop = stopLine(planMeta, copy.workbenchRailPlanLabel, named ? 'plan' : null)
    const stops = named ? [planStop, stopLine(other.meta, whatIfName, 'what-if')] : [planStop]
    // The file has no answer pinned over it, so your plan's own line there, where it names the year the answer gives with
    // its style (drawn at that year, or the date as entered where the two are one: no reason it stops elsewhere), ends with
    // that answer's price (S22). `planPrice` is null wherever the answer is not read with a style.
    const namesStyleYear = named && planMeta.stopFrom !== 'lever' && planMeta.enteredStop === undefined
    const fileStops = namesStyleYear && input.planPrice !== null ? [`${planStop} ${input.planPrice}`, ...stops.slice(1)] : stops
    // The notes ride beside the columns they explain, as under one run's table (`singleFootnotes`).
    const kept = new Set<string>(table.columns.map((c) => c.id))
    // Either of the pay check's two taxes brings its notes (a pair can owe payroll tax and no income tax on pay, and
    // `composePaired` drops a column empty on both runs). A pair with no Spending column says where Spending shows (U10's
    // small read, R-W3: the notes that send a state's tax on pay to Spending pointed at a column the pair lacked).
    const payWhere = kept.has('spending') ? 'table' : 'pair'
    const payCheck =
      kept.has('tax-on-pay') || kept.has('payroll')
        ? pairedPayCheckNotes({ name: copy.workbenchRailPlanLabel, meta: planMeta }, { name: whatIfName, meta: other.meta }, payWhere)
        : []
    const paidFirst = [input.plan, other].some((run) => ledgerRunOutYearOf(run.after)?.t === 0)
    const footnotes = [
      paidFirst ? copy.cashFlowsWorkedOutNote : copy.workbenchApproxNote,
      ...([...kept].some((id) => id.startsWith('put-in-')) ? [copy.workbenchMatchNote] : []),
      // The pair has no "What each account group holds" list, so a "Taxable" column says here what the group holds.
      ...([...kept].some((id) => id === 'taxable' || id.endsWith('-taxable')) ? [copy.investBucketTaxableHolds] : []),
      ...payCheck,
      ...(kept.has('required') ? [copy.workbenchRequiredPairedNote] : []),
      ...(kept.has('taken-pretax') && (movesRequired(input.plan.rows) || movesRequired(other.rows)) ? [copy.cashFlowsPretaxDrawnNote] : []),
      // The pair has no column for giving from an IRA, which meets part of the one and is in neither.
      ...((kept.has('required') || kept.has('taken-pretax')) && [...input.plan.rows, ...other.rows].some((r) => (r.iraGift?.total ?? 0) >= 1) ? [copy.cashFlowsIraGiftNote] : []),
      ...([...kept].some((id) => id.startsWith('inherited-required:')) ? [copy.cashFlowsInheritedRequiredNote] : []),
      // The one-time what-if's Other inflows column (its KTD7): the note under one run's table, named by the plan's kinds,
      // as the column's header is.
      ...(kept.has('other-inflows') ? [...pairedSaleLoanNotes([{ name: copy.workbenchRailPlanLabel, run: input.plan }, { name: whatIfName, run: other }]), wordsOn(planMeta, oneTimeWords(planMeta).pairedNote)] : []),
      // No Shortage column here, so the words under the table say why Spending drops.
      ...(kept.has('spending') ? pairedSpendingNotes([{ name: copy.workbenchRailPlanLabel, run: input.plan }, { name: whatIfName, run: other }]) : []),
      copy.cashFlowsPairedNote,
      ...(input.recommendedHeirs === true && kept.has('end-total') ? [copy.recommendedBeforeHeirsTax] : []),
    ]
    // The rough caption names both runs where they stop in different years (`roughCaption`).
    const runs: RoughRun[] = [
      { name: copy.workbenchRailPlanLabel, meta: planMeta },
      { name: whatIfName, meta: other.meta },
    ]
    const lines = aboutLines(planMeta, future, input, stops, false, runs, false)
    const pairDollars = dollarsNotes(planMeta, input.plan.rows, Math.max(-1, ...table.rows.map((r) => r.t)), false, kept.has('end-total'), kept.has('other-income'))
    const fileLines = aboutLines(planMeta, future, input, fileStops, false, runs, false)
    // Tax and premiums stay as billed in a run-out year, so a side that could not pay them all says so, as the Summary does.
    const unpaidNote = (t: number, year: number): string[] =>
      [{ name: copy.workbenchRailPlanLabel, after: input.plan.kind === 'ready' ? input.plan.after : null }, { name: whatIfName, after: other.after }].flatMap((side) => {
        const out = ledgerRunOutYearOf(side.after)
        return out !== undefined && out.t === t && out.unpaidBills >= 1 ? [slots.cashFlowsPairedYearNote(year, side.name, copy.cashFlowsBillsUnpaid)] : []
      })
    // The purchase behind a jump, as the one run's table says it: once where both sides say the same, else by side.
    const purchaseNotes = (t: number, year: number): string[] => {
      const noteOf = (rows: readonly LedgerYearRow[], meta: TableMeta): string | null => {
        const r = rows.find((x) => x.t === t)
        return r === undefined ? null : purchaseNote(meta, r)
      }
      const mine = input.plan.kind === 'ready' ? noteOf(input.plan.rows, input.plan.meta) : null
      const theirs = noteOf(other.rows, other.meta)
      if (mine !== null && mine === theirs) return [slots.cashFlowsYearNote(year, mine)]
      return [
        ...(mine === null ? [] : [slots.cashFlowsPairedYearNote(year, copy.workbenchRailPlanLabel, mine)]),
        ...(theirs === null ? [] : [slots.cashFlowsPairedYearNote(year, whatIfName, theirs)]),
      ]
    }
    const yearNotes = table.rows.flatMap((r) => [...r.notes.map((n) => slots.cashFlowsYearNote(r.year, n)), ...purchaseNotes(r.t, r.year), ...unpaidNote(r.t, r.year)])
    return {
      ...base,
      breadcrumb: crumbs(false),
      body: { kind: 'table', columns, rows, busy, paired: true },
      updating: busy ? copy.workbenchTableUpdating : null,
      lines,
      caption: lines[0] ?? null,
      stopgaps: stopgapLines(input),
      yearNotes,
      tableNotes: pairDollars,
      footnotes,
      sourceKey: [],
      csv: busy ? null : cashFlowsCsv(columns, rows, csvClosing(input, runs, { about: fileLines.slice(1), tableNotes: pairDollars, yearNotes, sourceKey: [], footnotes }), fileFirst),
      csvName: nameFor(false),
    }
  }

  // ── One run: your plan, or the run the select picked ──
  const run = pick === 'plan' ? input.plan : (input.other ?? { kind: 'loading' as const })
  if (run.kind !== 'ready') return empty(stateBody(run))
  const { meta, after } = run
  // The run-out year as paid, wherever the engine says what it paid; the years after it, on the Summary alone.
  const rows = ledgerRowsAsPaid(run.rows, after)
  const paid = ledgerRunOutYearOf(after)
  const runName = pick === 'plan' ? copy.workbenchRailPlanLabel : (input.otherName ?? copy.workbenchRailWhatIfLabel)
  const stopgaps = stopgapLines(input)
  const runs: RoughRun[] = [{ name: runName, meta }]
  // The rough and the strong market repeat history's years to one, then read steady: the row after it says so.
  const end = historyEndYear(future, input.roughYears.end)
  const endYear = end === undefined ? {} : { historyEndYear: end }

  // ── Maps (RC20): one year of this run. The page's own lines (which future, whose lifespans, when work stops, the
  // aged plan, whose age is which; the stopgaps; what each savings source holds) ride as over the Summary, worded for
  // a map where the Summary's name a table, with the map's notes and the year's own.
  if (tab === 'maps') {
    const maps = mapsView({ rows, meta, future, t: input.maps.t, choice: input.maps.choice, runName, ...endYear, readOnly: input.readOnly })
    const lines = [...aboutLines(meta, future, input, [stopLine(meta, runName, null, true)], pick === 'plan', runs, true, true), ...(maps.runsOut !== null ? [maps.runsOut] : [])]
    return {
      ...base,
      breadcrumb: null,
      body: { kind: 'maps', maps, busy: run.updating },
      updating: run.updating ? copy.mapsUpdating : null,
      lines,
      caption: lines[0] ?? null,
      stopgaps: stopgapLines(input),
      yearNotes: maps.yearNotes,
      tableNotes: [],
      footnotes: maps.notes,
      // The Summary's own key for this run and future: the map's "Taxable, drawn" says what it holds the same way.
      sourceKey: composeYearTable({ rows, meta, view: future }).sourceKey,
      csv: null,
      csvName: nameFor(false),
    }
  }

  // ── Net Worth: what they own less what they owe at each year's end (`netWorthTab.ts`) ──
  if (tab === 'net-worth') {
    const laterYears = shownLaterYears(rows, after)
    const tabView = input.netWorth === undefined ? null : netWorthTab(input.netWorth, { rows, after, meta }, laterYears.map((y) => y.t))
    if (tabView === null) {
      return empty({
        kind: 'state',
        tone: 'status',
        words: input.readOnly ? copy.netWorthAskReadOnly : copy.netWorthAsk,
        ...(input.readOnly ? {} : { door: { label: copy.netWorthAskDoor, target: { kind: 'home-kept' } as const } }),
      })
    }
    const ranOut = rows.some((r) => r.ranOut)
    const colLeaf = (c: NetWorthColumn): CfLeaf => ({ kind: 'leaf', id: c.id, header: c.header, numeric: true, ...(c.side === 'total' ? { pin: true } : { wrapHeader: true }) })
    const side = (id: 'own' | 'owe', header: string): CfNode[] => {
      const cols = tabView.columns.filter((c) => c.side === id)
      return cols.length === 0 ? [] : [{ kind: 'group', id, header, columns: cols.map(colLeaf) }]
    }
    const columns: CfNode[] = [YEAR, AGE, ...(ranOut ? [leaf(SHORT_YEAR)] : []), ...side('own', copy.netWorthOwn), ...side('owe', copy.netWorthOwe), ...tabView.columns.filter((c) => c.side === 'total').map(colLeaf)]
    const tableRows: CfRow[] = tabView.years.map((y, k) => {
      const at = rows[k] ?? laterYears[k - rows.length]!
      const cells: Record<string, CfCell> = { year: yearCell(meta.startCalendarYear + y.t), age: ageCell(meta, at) }
      if (ranOut) cells[SHORT_YEAR.id] = { text: k >= rows.length ? copy.netWorthNoSavings : rows[k]!.ranOut ? copy.cashFlowsShortYear : '', value: null }
      for (const c of tabView.columns) {
        const v = c.at(y)
        const core = v === null ? '' : `${c.entered && levelAt(meta, y.t) === 1 ? '' : APPROX}${grouped.format(Math.abs(v))}`
        cells[c.id] = { text: v !== null && v !== 0 && (c.side === 'owe' || v < 0) ? `(${core})` : core, value: v === null ? null : c.side === 'owe' ? -v + 0 : v }
      }
      // A phone shows that word and none of the figures beside it, so its cell carries net worth under it (`withShortage`'s rule).
      const mark = cells[SHORT_YEAR.id]
      const total = cells['net-worth']!.text
      if (mark !== undefined && mark.text !== '' && total !== '') cells[SHORT_YEAR.id] = { ...mark, under: [copy.netWorthTotal, total] }
      return { key: String(y.t), cells }
    })
    const lines = aboutLines(meta, future, input, [stopLine(meta, runName, null)], pick === 'plan', runs)
    const survivors = new Set(meta.people.map((p) => slots.workbenchRowSurvivor(p.mid, p.you)))
    const yearNotes = composeYearTable({ rows, meta, view: future, ...endYear }).rows.flatMap((r) =>
      r.notes.filter((n) => survivors.has(n) || n.startsWith(copy.workbenchRowRanOut)).map((n) => slots.cashFlowsYearNote(r.year, n)),
    )
    const footnotes = [...tabView.footnotes, ...(input.recommendedHeirs === true ? [copy.recommendedBeforeHeirsTax] : [])]
    return {
      ...base,
      netWorth: tabView.chart,
      breadcrumb: crumbs(false),
      body: { kind: 'table', columns, rows: tableRows, busy: run.updating, paired: false },
      updating: run.updating ? copy.workbenchTableUpdating : null,
      lines,
      caption: lines[0] ?? null,
      stopgaps,
      yearNotes,
      tableNotes: tabView.tableNotes,
      footnotes,
      sourceKey: [],
      csv: run.updating ? null : cashFlowsCsv(columns, tableRows, csvClosing(input, runs, { about: [...(tabView.chart.lead !== null ? [tabView.chart.lead] : []), ...lines.slice(1)], tableNotes: tabView.tableNotes, yearNotes, sourceKey: [], footnotes }), fileFirst),
      csvName: nameFor(false),
    }
  }

  const composed = composeYearTable({ rows, meta, view: future, ...endYear })

  // The balances come off the loans, not the rows, so each takes its own year's level here: the schedule's own dollars again.
  // A payoff the run-out year couldn't make leaves its loan's last balance not known, never the schedule's $0.
  const ranOutYear = after !== null && 'years' in after ? after.years[0] : undefined
  const missedAt = ranOutYear?.payoffsMissed === undefined ? null : ranOutYear.t
  const missedLoans = runLoans.filter((l) => ranOutYear?.payoffsMissed?.includes(l.id) === true)
  const isMissed = (id: string): boolean => missedLoans.some((l) => l.id === id)
  const loans = loanBalancesReal(runLoans, meta.startCalendarYear, (rows.at(-1)?.t ?? -1) + 1, priceFrameOfMeta(meta)).map((b) =>
    inEachYearsDollars(meta) || isMissed(b.id) ? { ...b, endByT: b.endByT.map((v, t) => (v === null || (t === missedAt && isMissed(b.id)) ? null : v * levelAt(meta, t))) } : b,
  )
  const later = tab === 'summary' ? shownLaterYears(rows, after) : []
  let columns: CfNode[]
  let fields: FieldSpec[]
  let validDrill = false
  // The Summary's own columns, where the printed totals stand in for them.
  let behindTotals: readonly CfNode[] | undefined
  if (tab === 'summary') {
    const top = summaryColumns(meta, rows, null, later, paid)
    // A drill this run cannot make (its group holds nothing more than the top shows) reads the Summary.
    validDrill = drill !== null && top.drills.has(drill)
    const shown = input.totalsOnly === true ? totalsColumns(top.fields) : validDrill ? summaryColumns(meta, rows, drill, later, paid) : top
    columns = shown.columns
    fields = shown.fields
    if (input.totalsOnly === true) behindTotals = top.columns
  } else {
    fields = []
    columns = [YEAR, AGE]
    for (const m of tab === 'invested' ? investedFields(meta) : accountsFields(accounts, meta, rows, loans)) {
      if (!isGroupSpec(m)) {
        if (holds(m, rows)) {
          fields.push(m)
          columns.push(leaf(m))
        }
        continue
      }
      const kept = m.fields.filter((f) => holds(f, rows))
      if (kept.length === 0) continue
      fields.push(...kept)
      columns.push({ kind: 'group', id: m.id, header: m.header, columns: kept.map(leaf) })
    }
  }
  // The years after the run-out, where the table has a column that holds any of them (a drill of savings has none).
  const laterShown = later.length > 0 && fields.some((f) => f.after !== undefined) ? later : []
  const tableRows = [...singleRows(meta, rows, fields), ...laterRows(meta, laterShown, fields)]
  const inheritedNotes = inheritedYearNotes(meta, rows)
  const whileWorking = premiumsWhileWorking(meta, rows)
  // The first year pay's left over covers a bill the 59½ hold keeps savings from paying (U7).
  const payCovers = rows.find((r) => r.workingYear?.paidFromLeftOver !== undefined)
  const ranOutBlank = paid === undefined ? rows.find((r) => r.ranOut)?.t : undefined
  const showsLoans = tab === 'accounts' && accounts === 'loans'
  // Beside Loan balances only what the table itself shows: why it ends, and the first death its Age column marks.
  const survivorNotes = new Set(meta.people.map((p) => slots.workbenchRowSurvivor(p.mid, p.you)))
  const loanYearNotes = (r: (typeof composed.rows)[number]): string[] =>
    r.notes.flatMap((n) => (n.startsWith(copy.workbenchRowRanOut) ? [copy.workbenchRowRanOut] : survivorNotes.has(n) ? [n] : [])).map((n) => slots.cashFlowsYearNote(r.year, n))
  const yearNotes = [...composed.rows.flatMap((r) => showsLoans ? loanYearNotes(r) : [
    ...(r.steadyFrom !== undefined ? [slots.cashFlowsYearNote(r.year, r.steadyFrom)] : []),
    ...r.notes.map((n) => slots.cashFlowsYearNote(r.year, n)),
    ...(inheritedNotes.get(r.t) ?? []).map((n) => slots.cashFlowsYearNote(r.year, n)),
    ...whileWorking.filter((w) => w.t === r.t).map((w) => slots.cashFlowsYearNote(r.year, w.note)),
    ...(tab === 'summary' ? rows.filter((row) => row.t === r.t).flatMap((row) => [...claimYearNotes(meta, row, rows), ...turning65Notes(meta, row)]).map((n) => slots.cashFlowsYearNote(r.year, n)) : []),
    ...(payCovers?.t === r.t ? [slots.cashFlowsYearNote(r.year, slots.cashFlowsRowPayCovers(aboutHundred(payCovers.workingYear!.paidFromLeftOver!)))] : []),
    ...(tab === 'summary' && !validDrill && r.t === ranOutBlank ? [slots.cashFlowsYearNote(r.year, input.totalsOnly === true ? copy.cashFlowsRunOutTotalsBlank : `${copy.cashFlowsRunOutTotalsBlank} ${copy.cashFlowsRunOutAsked}`)] : []),
    ...(validDrill && drill === 'expenses' && r.t === ranOutBlank ? [slots.cashFlowsYearNote(r.year, copy.cashFlowsRunOutAsked)] : []),
    ...(tab === 'invested' ? rows.filter((row) => row.t === r.t && row.ranOut).map((row) => slots.cashFlowsYearNote(r.year, investedRunOutNote(row))) : []),
  ]), ...(tab === 'summary' && fields.some((f) => f.after !== undefined) && rows.length > 0 ? afterRunOutYearNotes(meta, rows.at(-1)!, paid, laterShown, fields.some((f) => f.id === 'spending'), fields.some((f) => f.id === 'shortage')) : [])]
  const blankLoans = runLoans.filter((l) => loans.some((b) => b.id === l.id && rows.some((r) => b.endByT[r.t] === null && !(r.t === missedAt && isMissed(l.id)))))
  const raisesALoan = runLoans.some((l) => l.startsThen !== true && input.planLoans?.some((p) => p.id === l.id && l.monthlyPayment > p.monthlyPayment))
  const showsTotal = tab === 'accounts' && accounts === 'end'
  const lines = showsLoans ? loanLines(meta, input) : aboutLines(meta, future, input, [stopLine(meta, runName, null), betweenStopsLine(meta, rows)], pick === 'plan', runs)
  // Loan balances fall, and its own note says which dollars they are.
  const dollars = showsLoans ? [] : dollarsNotes(meta, rows, laterShown.at(-1)?.t ?? rows.at(-1)?.t ?? 0, tab === 'invested' || showsTotal, tab === 'invested' || showsTotal, tab === 'summary')
  const tableNotes = [...dollars, ...(leavesOf(columns).some((l) => l.id === 'yield-taxed') ? [copy.cashFlowsYieldTaxedNote] : tab === 'invested' && future === 'flat' ? [wordsOn(meta, 'cashFlowsFlatGrowth')] : [])]
  const putInShown = (tab === 'accounts' && accounts === 'deposits') || leavesOf(columns).some((l) => l.id === 'deposits-all')
  // Neither Invested assets, Loan balances nor the printed totals have an account's own column, so none prints a key to them.
  const sourceKey = tab === 'invested' || showsLoans || input.totalsOnly === true ? [] : composed.sourceKey
  // The pre-tax draw's columns: the Summary's (and its Withdrawals drill's), and Accounts' Withdrawals table's.
  const pretaxDraw = tab === 'summary' ? 'draw-pretax' : tab === 'accounts' && accounts === 'withdrawals' ? 'pretax' : null
  const pretaxMoved = pretaxDraw !== null && leavesOf(columns).some((l) => l.id.startsWith(pretaxDraw)) && movesRequired(rows)
  const footnotes = [
    ...(showsLoans
      ? [copy.cashFlowsWorkedOutNote, wordsOn(meta, 'cashFlowsLoanBalancesNote'), ...(raisesALoan ? [copy.cashFlowsLoanBalancesRaisedNote] : []), ...(blankLoans.some((l) => l.startsThen !== true) ? [copy.cashFlowsLoanBalancesBlankNote] : []), ...(blankLoans.some((l) => l.startsThen === true) ? [copy.cashFlowsLoanBalancesLaterNote] : []), ...(missedLoans.length > 0 ? [slots.cashFlowsLoanBalancesMissed(missedLoans.map((l) => l.name), meta.startCalendarYear + missedAt!)] : [])]
      : singleFootnotes(columns, meta, putInShown, showsTotal, pretaxMoved, movesRequired(rows), tab === 'summary' && paid?.t === 0, { moved: rows.some(movedBySet), any: rows.some((r) => r.setWithdrawals !== undefined) }, behindTotals, ranOutTOf(rows))),
    ...(behindTotals !== undefined && rows.some((r) => (r.oneTimeIn ?? 0) >= 1) ? [copy.paperOneTimeTotals] : []),
    // Where a retired year keeps nothing, the one place that can change it.
    ...(columns.length > 0 && leavesOf(columns).some((l) => l.id === 'not-kept') && rows.some((r) => r.workingYear === undefined && !r.ranOut && r.incomeNotKept >= 1) ? [copy.cashFlowsNotKeptWhere] : []),
    // The home sale's taxed gain is the gain before past losses: said where they came off one.
    ...(leavesOf(columns).some((l) => l.id === 'home-sale-taxed') && rows.some((r) => (r.homeSaleTaxedGain ?? 0) >= 1 && (r.taxParts?.capitalLoss?.gains ?? 0) >= 1) ? [meta.pastLossesLowerNc ? copy.cashFlowsHomeSalePastLossesNC : copy.cashFlowsHomeSalePastLosses] : []),
    ...(tab === 'invested' ? investedNotes(meta, rows) : []),
    ...(paid !== undefined && fields.some((f) => f.id === 'loan-payments') && [paid, ...laterShown].some((y) => y.kind !== 'working' && y.loanOwed - y.loanPaid >= 1) ? [copy.cashFlowsLoanPaidPartNote] : []),
    // The drill's care column is blank from the run-out on, and care that starts there draws no column at all.
    ...(paid !== undefined && fields.some((f) => f.id === 'spending') && [...rows.filter((r) => r.ranOut), ...laterShown.flatMap((y) => (y.kind === 'retired' ? [y] : []))].some((y) => (y.careCost ?? 0) > 0) ? [copy.cashFlowsCareAfterRunOutNote] : []),
    // The same for a purchase, whose years are known: said only where one falls in a year from the run-out on.
    ...(paid !== undefined && fields.some((f) => f.id === 'spending') && [paid, ...laterShown].some((y) => y.kind !== 'working' && meta.purchaseYears?.includes(y.t) === true) ? [copy.cashFlowsPurchasesAfterRunOutNote] : []),
    ...shortageNotes(columns, paid !== undefined && input.totalsOnly !== true),
    ...(tab === 'summary' && fields.some((f) => f.after !== undefined) ? laterYearsNotes(meta, rows, after) : []),
    ...(input.recommendedHeirs === true && (showsTotal || tab === 'invested') ? [copy.recommendedBeforeHeirsTax] : []),
    ...(input.totalsOnly === true ? [copy.cashFlowsInvestedAccountsNote] : []),
  ]
  return {
    ...base,
    breadcrumb: crumbs(validDrill),
    body: { kind: 'table', columns, rows: tableRows, busy: run.updating, paired: false },
    updating: run.updating ? copy.workbenchTableUpdating : null,
    lines,
    caption: lines[0] ?? null,
    stopgaps,
    yearNotes,
    tableNotes,
    footnotes,
    sourceKey,
    csv: run.updating ? null : cashFlowsCsv(columns, tableRows, csvClosing(input, runs, { ...(showsLoans ? { what: copy.cashFlowsLoanBalancesWhat } : {}), about: lines.slice(1), tableNotes, yearNotes, sourceKey, footnotes }), fileFirst),
    csvName: nameFor(validDrill),
  }
}
