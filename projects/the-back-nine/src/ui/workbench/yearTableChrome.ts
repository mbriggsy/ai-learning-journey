/*
 * src/ui/workbench/yearTableChrome.ts — the year-by-year table's composer (workbench plan U7, R4–R6, R10, R11, R13).
 *
 * PURE: the engine's ledger rows (U3's sink) and the run's own meta in, the table's columns, cells and sentences out.
 * The component only renders what this returns.
 *
 * THE LAWS IT KEEPS
 *  - Every figure is ONE field of the row (R5, KTD5). The composer never adds, nets or re-derives a dollar figure:
 *    where the engine keeps a figure per person or per premium, the table shows each one on its own line. A test
 *    collects every number the row carries and fails on any figure that is not one of them.
 *  - The grain (R11, insight 146): every figure prints in whole dollars from the engine's own money grain
 *    (`workingYearBottomLine`: the cent snap, a half-cent tie toward −∞, then the whole dollar toward −∞), unsigned.
 *    Every field here is read as it is signed on the row, so a positive flow, balance or cost prints rounded DOWN, as
 *    the plan's U7 brief directs (R11's direction, `formatActionableDollar`): a cost can read up to 99¢ under its
 *    field; only a signed short year's left over rounds away from zero, the gloomy side. A projected figure wears "~";
 *    year 0's entered facts (each person's pay and other income, and the spending the household gave for that year)
 *    print exactly.
 *  - The row's clock (KTD5, insight 134): row t is calendar year `startCalendarYear + t`; its flows are that year's
 *    and its balances that year's close.
 *  - Accounts are named from `meta.sources`, the grouping captured with the run, never from the live draft (insights
 *    081, 132); after a first death the survivor's pre-tax column also names the accounts rolled in, keyed to the
 *    row's own `rolledOver`.
 *
 * THE SHAPE: the widest household (two people's pre-tax, Roth, taxable and an HSA, pay, premiums both sides of 65)
 * holds about thirty figures a year: one figure per column would not fit a laptop. So a column's box holds up to three
 * lines, each line one field, named in the column's header (a person's pay and other income; an account's put in,
 * taken out and left). A column or a line with nothing in any year of this future is left out.
 */
import { repeatsHistory, type MarketView } from './markets'
import { workingYearBottomLine } from '@engine/moneyGrain'
import { ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import { ledgerRowWatchedDollars } from '@engine/sequencing'
import type { LedgerYearRow, AccountKind, WorkingYearLeftOverKind, WorkingYearStateTaxReading } from '@shared/model'
import type { SourceAccount } from '@intake/intakeMap'
import type { LeftOverShownState } from '@intake/workingYearLeftOverState'
import { WORKING_YEAR_DRIFT_DOLLARS } from '@intake/workingYearLeftOver'
import { kindLabel } from '@intake/accountKinds'
import { copy, slots, type CopyKey } from '../copy'
import { formatEnteredDollar } from '../money'
import { setSourceWords } from '../setWithdrawalWords'
import { levelAt } from '../futureDollars'
import { coverBeforeMedicareName, spendingAsEntered, type TableMeta, type TablePerson } from './tableRun'

/** One printed figure: the field's own value, and how it prints. */
export interface TableFigure {
  /** The row field's value, exactly (the test reads it back against the row). */
  readonly value: number
  /** The whole dollars it prints, on the engine's grain, unsigned. */
  readonly dollars: number
  /** False only for year 0's entered facts. */
  readonly approx: boolean
  /** The non-color direction mark: put in (+), taken out (−), a short year (−), or none. */
  readonly sign: '+' | '−' | ''
}

/** A line in a box: its figure, or null where nothing moved that year. */
export type TableLine = TableFigure | null

export type TableGroup = 'in' | 'out' | 'savings'

export interface TableColumn {
  readonly id: string
  readonly group: TableGroup
  readonly header: string
  /** What each of the box's lines holds, in order (empty for a one-figure column). */
  readonly lineLabels: readonly string[]
}

export interface TableRowView {
  readonly t: number
  readonly year: number
  /** Each person's age this year, or null once they have died. */
  readonly ages: readonly (number | null)[]
  /** One box per column, in column order; each box one line per label. */
  readonly cells: readonly (readonly TableLine[])[]
  /** The row's sentences: R13's flags and the plan's known omissions. */
  readonly notes: readonly string[]
  /** The rough view's first steady year: a divider says the market is steady from here (§5.4). */
  readonly steadyFrom?: string
}

export interface SourceKeyEntry {
  readonly label: string
  readonly accounts: string
}

export interface ComposedTable {
  readonly columns: readonly TableColumn[]
  readonly rows: readonly TableRowView[]
  /** Sentences under the table that hold for this future's columns. */
  readonly notes: readonly string[]
  /** What each savings column holds (R6). */
  readonly sourceKey: readonly SourceKeyEntry[]
  /** Whose age is which in the year column, in the people's order (a box reads "61 / 59"). */
  readonly ageLabels: readonly string[]
}

/** How a line reads its field. `undefined` = the row has no such field this year. */
interface LineSpec {
  readonly label: string
  readonly read: (r: LedgerYearRow) => number | undefined
  readonly sign: '+' | '−' | 'signed' | ''
  /** Year 0's value is a fact the household entered: it prints exactly. A predicate where that depends on the row. */
  readonly enteredInYear0?: boolean | ((r: LedgerYearRow) => boolean)
  /** A balance: a zero prints, and the line stays when every year holds zero. */
  readonly balance?: boolean
}

interface ColumnSpec {
  readonly id: string
  readonly group: TableGroup
  readonly header: string
  readonly lines: readonly LineSpec[]
  /** Shown even when every year holds nothing (spending and income tax: a blank year is a fact). */
  readonly always?: boolean
}

/** A figure on the table's one grain (insight 146): the engine's money grain, whole dollars. */
export function tableDollars(value: number): number {
  return Math.abs(workingYearBottomLine(value))
}

/** The grain's printed digits, grouped. */
const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export function formatTableDollars(value: number): string {
  return grouped.format(tableDollars(value))
}

const nonZero = (x: number | undefined): x is number => x !== undefined && tableDollars(x) !== 0

/** How one field of one row prints (the table's grain, "~" and the direction mark), or null where nothing moved. The
 *  one figure rule every view of the rows shares: this table's boxes and Cash Flows' columns (Act 6 · RC6). */
export function tableFigure(
  value: number | undefined,
  how: { readonly sign: '+' | '−' | 'signed' | ''; readonly entered: boolean; readonly balance?: boolean; readonly t: number },
): TableLine {
  if (value === undefined) return null
  const dollars = tableDollars(value)
  if (dollars === 0 && how.balance !== true) return null
  const sign = how.sign === 'signed' ? (workingYearBottomLine(value) < 0 ? '−' : '') : how.sign
  return { value, dollars, approx: !(how.t === 0 && how.entered), sign }
}

function figureOf(spec: LineSpec, r: LedgerYearRow): TableLine {
  const entered = typeof spec.enteredInYear0 === 'function' ? spec.enteredInYear0(r) : spec.enteredInYear0 === true
  return tableFigure(spec.read(r), { sign: spec.sign, entered, ...(spec.balance === true ? { balance: true } : {}), t: r.t })
}

const accountName = (meta: TableMeta, a: SourceAccount): string =>
  a.name ?? slots.workbenchAccountOf((a.late === true ? meta.passed?.possessive : meta.people[a.ownerIndex]?.possessive) ?? '', kindLabel(a.kind as AccountKind))

const listOf = (meta: TableMeta, accounts: readonly SourceAccount[]): string => accounts.map((a) => accountName(meta, a)).join(', ')

/** Every column this household's table could hold, in reading order: what comes in, what goes out, then savings. */
function columnSpecs(meta: TableMeta, rows: readonly LedgerYearRow[]): ColumnSpec[] {
  const specs: ColumnSpec[] = []
  meta.people.forEach((p, i) => {
    specs.push({
      id: `person-${i}`,
      group: 'in',
      header: p.label,
      lines: [
        { label: copy.workbenchLinePay, read: (r) => r.payByPerson[i], sign: '', enteredInYear0: true },
        { label: copy.workbenchLineOther, read: (r) => r.otherIncomeByPerson[i]?.gross, sign: '', enteredInYear0: true },
      ],
    })
  })
  specs.push({ id: 'social-security', group: 'in', header: copy.workbenchColSocialSecurity, lines: [{ label: '', read: (r) => r.socialSecurity, sign: '' }] })
  specs.push({
    id: 'spending',
    group: 'out',
    header: copy.workbenchColSpending,
    always: true,
    lines: [{ label: '', read: (r) => r.spending, sign: '', enteredInYear0: (r) => spendingAsEntered(meta, r) }],
  })
  specs.push({ id: 'income-tax', group: 'out', header: copy.workbenchColIncomeTax, always: true, lines: [{ label: '', read: (r) => r.taxPaid, sign: '' }] })
  specs.push({
    id: 'pay-check',
    group: 'out',
    header: copy.workbenchColPayCheck,
    lines: [
      { label: copy.workbenchLinePayIncomeTax, read: (r) => r.workingYear?.taxOnOutsideIncome, sign: '' },
      { label: copy.workbenchLinePayroll, read: (r) => r.workingYear?.payrollTax, sign: '' },
    ],
  })
  specs.push({
    id: 'from-pay',
    group: 'out',
    header: copy.workbenchColFromPay,
    lines: [
      { label: copy.workbenchLineIntoSavings, read: (r) => r.workingYear?.ownDeposits, sign: '' },
      { label: copy.workbenchLineLeftOver, read: (r) => r.workingYear?.leftOver, sign: 'signed' },
      { label: copy.workbenchLineKeptInTaxable, read: (r) => r.leftOverCredit, sign: '' },
    ],
  })
  specs.push({
    id: 'health',
    group: 'out',
    header: copy.workbenchColHealth,
    lines: [
      { label: coverBeforeMedicareName(meta), read: (r) => r.premiums.acaNet, sign: '' },
      { label: copy.workbenchLineMedicare, read: (r) => r.premiums.medicare, sign: '' },
      { label: copy.workbenchLineMedicareExtras, read: (r) => r.premiums.medicareExtras, sign: '' },
    ],
  })
  specs.push({
    id: 'pretax-moves',
    group: 'savings',
    header: copy.workbenchColPretaxMoves,
    lines: [
      { label: copy.workbenchLinePutIn, read: (r) => r.contribution.pretax, sign: '+' },
      { label: copy.workbenchLineRequired, read: (r) => r.rmd, sign: '' },
      { label: copy.workbenchLineToRoth, read: (r) => r.conversion, sign: '' },
    ],
  })
  specs.push({
    id: 'taxable',
    group: 'savings',
    header: copy.workbenchSourceTaxable,
    always: meta.sources.taxable.length > 0,
    lines: [
      { label: copy.workbenchLinePutIn, read: (r) => r.contribution.taxable, sign: '+' },
      { label: copy.workbenchLineTakenOut, read: (r) => r.draw.taxable, sign: '−' },
      { label: copy.workbenchLineLeft, read: (r) => r.end.taxable, sign: '', balance: true },
    ],
  })
  const split = rows[0]?.pretaxEndByPerson !== undefined
  if (split) {
    meta.people.forEach((p, i) => {
      specs.push({
        id: `pretax-${i}`,
        group: 'savings',
        header: slots.workbenchSourcePretaxOf(p.mid),
        always: (meta.sources.pretaxByPerson[i]?.length ?? 0) > 0,
        lines: [
          { label: copy.workbenchLineTakenOut, read: (r) => r.pretaxDrawByPerson?.[i], sign: '−' },
          { label: copy.workbenchLineGiven, read: (r) => r.iraGift?.byPerson[i], sign: '−' },
          { label: copy.workbenchLineLeft, read: (r) => r.pretaxEndByPerson?.[i], sign: '', balance: true },
        ],
      })
    })
  } else {
    specs.push({
      id: 'pretax',
      group: 'savings',
      header: copy.workbenchSourcePretax,
      always: meta.sources.pretax.length > 0,
      lines: [
        { label: copy.workbenchLineTakenOut, read: (r) => r.draw.pretax, sign: '−' },
        { label: copy.workbenchLineGiven, read: (r) => r.iraGift?.total, sign: '−' },
        { label: copy.workbenchLineLeft, read: (r) => r.end.pretax, sign: '', balance: true },
      ],
    })
  }
  specs.push({
    id: 'roth',
    group: 'savings',
    header: copy.workbenchSourceRoth,
    always: meta.sources.roth.length > 0,
    lines: [
      { label: copy.workbenchLinePutIn, read: (r) => r.contribution.roth, sign: '+' },
      { label: copy.workbenchLineTakenOut, read: (r) => r.draw.roth, sign: '−' },
      { label: copy.workbenchLineLeft, read: (r) => r.end.roth, sign: '', balance: true },
    ],
  })
  specs.push({
    id: 'hsa',
    group: 'savings',
    header: copy.workbenchSourceHsa,
    always: meta.sources.hsa.length > 0,
    lines: [
      { label: copy.workbenchLinePutIn, read: (r) => r.contribution.hsa, sign: '+' },
      { label: copy.workbenchLineSpent, read: (r) => r.hsaSpend, sign: '−' },
      { label: copy.workbenchLineLeft, read: (r) => r.end.hsa, sign: '', balance: true },
    ],
  })
  return specs
}

/** Keep a line that holds a figure in some year (a balance line stays whenever its column does). */
function keptLines(spec: ColumnSpec, rows: readonly LedgerYearRow[]): LineSpec[] {
  const moving = spec.lines.filter((l) => l.balance !== true && rows.some((r) => nonZero(l.read(r))))
  const balances = spec.lines.filter((l) => l.balance === true)
  const anyBalance = balances.some((l) => rows.some((r) => nonZero(l.read(r))))
  if (moving.length === 0 && !anyBalance && spec.always !== true) return []
  if (moving.length === 0 && balances.length === 0) return spec.always === true ? spec.lines.slice(0, 1) : []
  return spec.lines.filter((l) => moving.includes(l) || balances.includes(l))
}

type NoCreditReason = (amount: string) => string
type StoredReply = WorkingYearLeftOverKind | 'unanswered'

/** "Waiting on W" is decided before the stored answer is read (R3's order, which feeds the carriage, the face and the
 *  write's gate and so is never reordered), so it is the one shown state that hides the answer: the reason reads it
 *  here. A "Spent" or "Not sure" household is told its answer is the cause, never a wait that updating W would not end
 *  (build 2's whole-file review, round 1, A3). Exhaustive over the reply, so a fourth reply fails to compile here. */
const WAITING_NO_CREDIT: Readonly<Record<StoredReply, NoCreditReason>> = {
  unanswered: slots.workbenchRowNotKeptUnsaid,
  spent: slots.workbenchRowNotKeptNoCredit,
  'not-sure': slots.workbenchRowNotKeptNoCredit,
  saved: slots.workbenchRowNotKeptWaiting,
}

/** Under a carried answer a zero credit does NOT always mean this path's first working year had no left over: a year
 *  the money runs out composes a credit and then forfeits it (`taxOverlay.ts`'s run-out breaks write
 *  `leftOverCredit: 0`; round 1, correctness #1). */
const carriedNoCredit = (r: LedgerYearRow, meta: TableMeta): NoCreditReason => (r.ranOut ? slots.workbenchRowNotKeptRanOut : aboveFirstYear(meta))

/** The first working year's amount leaves out that year's purchases that do not come every year, and says so there. */
const aboveFirstYear = (meta: TableMeta): NoCreditReason =>
  meta.oneOffInFirstYear === true ? slots.workbenchRowNotKeptAboveFirstYearPurchase : slots.workbenchRowNotKeptAboveFirstYear

/** The caps' reasons where the rows stand in each year's own dollars: a cap held level in today's dollars rises there. */
const REASON_EACH_YEAR: ReadonlyMap<NoCreditReason, NoCreditReason> = new Map([
  [slots.workbenchRowNotKeptAboveCap, slots.workbenchRowNotKeptAboveCapEach],
  [slots.workbenchRowNotKeptAboveFirstYear, slots.workbenchRowNotKeptAboveFirstYearEach],
  [slots.workbenchRowNotKeptAboveFirstYearPurchase, slots.workbenchRowNotKeptAboveFirstYearPurchaseEach],
])

/** Why a working year's left over, everyone alive, is credited nothing, by build 2's shown state for the draft whose
 *  credit the run carries (exhaustive, insight 147: an eighth state fails to compile here, as R3 asks). Every state but
 *  "waiting on W" already fixes the stored answer (`leftOverShownState`), and "not asked" ignores it on purpose, so only
 *  that one arm reads the reply. Round 1 wrote this as an ordered chain with a last return for pairs no producer emits;
 *  round 2 put the Record back, so there is no such line and a mismatched hand-built pair reads its state's arm. */
const NO_CREDIT: Readonly<Record<LeftOverShownState, (stored: StoredReply, r: LedgerYearRow, meta: TableMeta) => NoCreditReason>> = {
  'not-asked': () => slots.workbenchRowNotKeptUnsaid,
  'waiting-on-w': (stored) => WAITING_NO_CREDIT[stored],
  // The question is on the drawer's face and unanswered: the table names it and its place once (`composeYearTable`),
  // Maps on its one year (`rowNotesAt`; U10's second read, D-W11).
  absent: () => slots.workbenchRowNotKeptUnsaid,
  spent: () => slots.workbenchRowNotKeptNoCredit,
  'not-sure': () => slots.workbenchRowNotKeptNoCredit,
  saved: (_stored, r, meta) => carriedNoCredit(r, meta),
  'saved-moved': (_stored, r, meta) => carriedNoCredit(r, meta),
}

/** The reason for a zero-credit working year. A what-if whose own draft reads another state than the plan's, on a
 *  stored "All of it" the plan does not carry, says the plan keeps none: the state's own reason would state a fact
 *  about the plan's draft that this table's rows contradict (`TableMeta.leftOverPlanKeepsNone`, round 2). */
function noCreditReason(meta: TableMeta, r: LedgerYearRow): NoCreditReason {
  if (meta.leftOverPlanKeepsNone === true) return slots.workbenchRowNotKeptPlanKeepsNone
  return NO_CREDIT[meta.leftOverState](meta.leftOverAnswer ?? 'unanswered', r, meta)
}

/** A row's sentence. `leftOver`: it states a working year's left over, whose dollars the tax drift moves a little each
 *  year ({@link WORKING_YEAR_DRIFT_DOLLARS}), and `reason` is its wording, so two years' notes compare by both. */
interface RowNote {
  readonly text: string
  /** The sentence in today's dollars, which says whether two years' notes are one ({@link collapseRuns}). `text` itself where
   *  the rows stand in them. */
  readonly today: string
  readonly leftOver?: { readonly dollars: number; readonly reason: NoCreditReason }
}

/** Why a year's spending jumps: a purchase that does not come every year. Null in a working year that charges none (its row
 *  has no `purchaseCost`), and in a retired run-out year, whose Spending may be as paid (`ledgerRowsAsPaid`). `level`: the
 *  year's price level over a row in today's dollars, for a page that shows its own; a raised row and meta take none. */
export function purchaseNote(meta: TableMeta, r: LedgerYearRow, level = 1): string | null {
  const oneOff = meta.oneOffPurchases?.[r.t]
  if (r.purchaseCost === undefined || oneOff === undefined || !nonZero(oneOff) || (r.ranOut && r.workingYear === undefined)) return null
  return slots.workbenchRowPurchases(formatTableDollars(oneOff * level), formatTableDollars(r.purchaseCost) !== formatTableDollars(oneOff))
}

/** Money moved to Taxable in a year a set withdrawal took more from pre-tax than the law required: not all of it is "required". */
export const movedBySet = (r: Pick<LedgerYearRow, 'setAboveRequired' | 'rmdToTaxable'>): boolean => (r.setAboveRequired ?? 0) >= 0.5 && r.rmdToTaxable >= 0.5

/** A row's sentences, in reading order. `meta` and the rows are the run in today's dollars, so which sentence is said never
 *  differs with the dollars shown; `level` is the year's price level where the page shows its own dollars (1 otherwise), and
 *  only the figures printed take it. */
function rowNotes(meta: TableMeta, r: LedgerYearRow, prev: LedgerYearRow | undefined, level: number, each: boolean): RowNote[] {
  const notes: RowNote[] = []
  const say = (text: string): number => notes.push({ text, today: text })
  const sayFigure = (words: (amount: string) => string, dollars: number): number =>
    notes.push({ text: words(formatTableDollars(dollars * level)), today: words(formatTableDollars(dollars)) })
  const twoPeople = meta.people.length === 2
  const aliveNow = r.alive.filter(Boolean).length
  const alivePrev = prev === undefined ? meta.people.length : prev.alive.filter(Boolean).length
  if (twoPeople && aliveNow === 1 && alivePrev === 2) {
    const s = r.alive.indexOf(true)
    const d = 1 - s
    const survivor = meta.people[s]!
    say(slots.workbenchRowSurvivor(survivor.mid, survivor.you))
    if (r.rolledOver && (meta.sources.pretaxByPerson[d]?.length ?? 0) > 0) {
      say(slots.workbenchRowRolledOver(meta.people[d]!.possessive, survivor.pronoun))
    }
  }
  const bought = purchaseNote(meta, r)
  if (bought !== null) notes.push({ text: purchaseNote(meta, r, level) ?? bought, today: bought })
  if (nonZero(r.rmdToTaxable)) sayFigure(movedBySet(r) ? slots.movedPretaxRow : slots.workbenchRowRmdMoved, r.rmdToTaxable)
  // A set withdrawal that took less than its figure, and why. Never the year the money runs out: that year has its own words.
  for (const w of r.ranOut ? [] : (r.setWithdrawals ?? [])) {
    if (w.short === undefined || !nonZero(w.asked - w.taken)) continue
    const source = setSourceWords(w.pot, w.personIndex === undefined ? undefined : meta.people[w.personIndex]?.possessive)
    const [asked, taken] = [formatEnteredDollar(w.asked), nonZero(w.taken) ? formatTableDollars(w.taken) : null]
    const said = w.short === 'age' ? slots.setShortAge(asked, source) : (w.short === 'need' ? slots.setShortNeed : slots.setShortBalance)(asked, source, taken)
    // The figure he set stays as he typed it, so among future dollars the note names its own.
    say(each ? `${said} ${w.short === 'age' || taken === null ? copy.setShortFigureToday : copy.setShortFiguresToday}` : said)
  }
  // In a year with a conversion that savings helped pay for, the income left is not income less every bill, saved or not.
  // The same where a set withdrawal took more than the law required: savings pay the tax it adds too (`settleAt`).
  const [converts, sets] = [nonZero(r.conversion), nonZero(r.setAboveRequired ?? 0)]
  const savingsHelped = (converts || sets) && nonZero(ledgerRowWatchedDollars(r))
  if (r.incomeSaved !== undefined && nonZero(r.incomeSaved)) {
    sayFigure(savingsHelped ? (a) => slots.workbenchRowIncomeSavedConverting(a, converts, sets) : slots.workbenchRowIncomeSaved, r.incomeSaved)
  }
  // A retired run-out year says nothing here: its figure may be as paid (`ledgerRowsAsPaid`: after tax and premiums), and
  // its own column carries it.
  if (nonZero(r.incomeNotKept) && !(r.ranOut && r.workingYear === undefined)) {
    const beforeStop = nonZero(r.workingYear?.spentWhileWorking ?? 0)
    const sayLeftOver = (reason: NoCreditReason): number =>
      notes.push({
        text: ((each ? REASON_EACH_YEAR.get(reason) : undefined) ?? reason)(formatTableDollars(r.incomeNotKept * level)),
        today: reason(formatTableDollars(r.incomeNotKept)),
        leftOver: { dollars: r.incomeNotKept, reason },
      })
    if (r.workingYear === undefined) sayFigure(savingsHelped ? (a) => slots.workbenchRowNotKeptConverting(a, converts, sets) : slots.workbenchRowNotKeptRetired, r.incomeNotKept)
    else if (r.alive.some((a) => !a)) sayLeftOver(slots.workbenchRowNotKeptAfterDeath)
    // Part is credited, so the credit's cap binds (`workingYearCredit`, moneyGrain.ts): the smaller of the figure the
    // household said and the first working year's left over on this path. Both are whole dollars, so a credit equal
    // to the carried figure is that figure binding (a tie names it too: it is what they said).
    else if (nonZero(r.leftOverCredit) || (beforeStop && meta.leftOverSaved !== undefined)) {
      // In a year split at a stop the worked months keep up to the saved figure, whatever the year as a whole then leaves to credit.
      sayLeftOver(beforeStop || r.leftOverCredit === meta.leftOverSaved ? slots.workbenchRowNotKeptAboveCap : aboveFirstYear(meta))
    } else sayLeftOver(noCreditReason(meta, r))
    if (beforeStop) say(copy.workbenchRowNotKeptBeforeStop)
  }
  if (r.earlyPretaxDraw) say(copy.workbenchRowEarlyDraw)
  if (r.ranOut) {
    if (r.heldAtRunOut === undefined) say(copy.workbenchRowRanOut)
    else sayFigure((held) => `${copy.workbenchRowRanOut} ${slots.stillHeldAtRunOut(held)}`, r.heldAtRunOut)
  }
  return notes
}

/** A sentence that holds word for word in a run of years is said once, on the run's first year, with the run's last
 *  year ("The same each year through 2034."): nine identical lines under nine working years read as noise. A working
 *  year's left over that stays within the tax drift of the run's first year is the same run, said as that close ("The
 *  amount stays within $600 of that each year through 2034."). Any other sentence whose figure moves is a new one, so it starts its own run.
 *  Runs are found in today's dollars whatever the page shows; `each`: it shows each year's own, where a level amount rises
 *  with prices, so the closing words say that. */
function collapseRuns(perRow: readonly (readonly RowNote[])[], years: readonly number[], each: boolean): string[][] {
  const out: string[][] = perRow.map(() => [])
  const said = new Set<RowNote>()
  const continues = (first: RowNote, next: RowNote): boolean =>
    next.today === first.today ||
    (first.leftOver !== undefined &&
      next.leftOver !== undefined &&
      next.leftOver.reason === first.leftOver.reason &&
      Math.abs(next.leftOver.dollars - first.leftOver.dollars) <= WORKING_YEAR_DRIFT_DOLLARS)
  perRow.forEach((notes, k) => {
    for (const note of notes) {
      if (said.has(note)) continue
      let last = k
      let level = true
      let rises = false
      while (last + 1 < perRow.length) {
        const next = perRow[last + 1]!.find((n) => continues(note, n))
        if (next === undefined) break
        said.add(next)
        level &&= next.today === note.today
        rises ||= next.text !== note.text
        last++
      }
      out[k]!.push(
        last === k
          ? note.text
          : each && rises
            ? slots.workbenchNoteThroughRising(note.text, years[last]!, level ? null : formatTableDollars(WORKING_YEAR_DRIFT_DOLLARS), formatTableDollars(note.leftOver?.dollars ?? 0))
            : slots.workbenchNoteThrough(note.text, years[last]!, level ? null : formatTableDollars(WORKING_YEAR_DRIFT_DOLLARS)),
      )
    }
  })
  return out
}

/** What each savings column holds, named from the run's own grouping (R6, AE1). */
function sourceKey(meta: TableMeta, columns: readonly TableColumn[], rows: readonly LedgerYearRow[]): SourceKeyEntry[] {
  const accountsOr = (accounts: readonly SourceAccount[]): string =>
    accounts.length > 0 ? listOf(meta, accounts) : copy.workbenchSourceNoAccount
  const rolled = rows.find((r) => r.rolledOver)
  const converts = rows.some((r) => nonZero(r.conversion))
  const entries: SourceKeyEntry[] = []
  for (const c of columns) {
    if (c.group !== 'savings' || c.id === 'pretax-moves') continue
    if (c.id === 'taxable') {
      const own = meta.sources.taxable
      entries.push({ label: c.header, accounts: own.length > 0 ? slots.workbenchSourceTaxableOf(listOf(meta, own)) : copy.workbenchSourceTaxableNone })
    }
    else if (c.id === 'pretax') entries.push({ label: c.header, accounts: accountsOr(meta.sources.pretax) })
    else if (c.id === 'roth') {
      const accounts = accountsOr(meta.sources.roth)
      entries.push({ label: c.header, accounts: converts && meta.sources.roth.length > 0 ? slots.workbenchSourceRothOf(accounts) : accounts })
    }
    else if (c.id === 'hsa') entries.push({ label: c.header, accounts: accountsOr(meta.sources.hsa) })
    else if (c.id.startsWith('pretax-')) {
      const i = Number(c.id.slice('pretax-'.length))
      const own = meta.sources.pretaxByPerson[i] ?? []
      const d = 1 - i
      const theirs = meta.sources.pretaxByPerson[d] ?? []
      // After a first death the survivor's ledger holds the deceased's pre-tax money too: name it, from its year.
      const inherits = rolled !== undefined && rolled.alive[i] === true && rolled.alive[d] === false && theirs.length > 0
      const base = own.length > 0 ? listOf(meta, own) : inherits ? '' : copy.workbenchSourceNoAccount
      const roll = inherits ? slots.workbenchRolledIn(meta.startCalendarYear + rolled.t, listOf(meta, theirs), own.length > 0) : ''
      entries.push({ label: c.header, accounts: [base, roll].filter((s) => s !== '').join('; ') })
    }
  }
  return entries
}

/** Each inherited IRA's year sentences, by row (the Act 5 plan's U13): what of its withdrawal the year didn't need and
 *  moved to taxable (the required withdrawal's own sentence, `workbenchRowRmdMoved`, beside it); the law's last year for
 *  it, when everything left in it comes out (named in words, never by colour); and a year its balance left the plan
 *  because the heir died and it went to someone outside it. Read off the sink's own `movedToTaxable`, `last` and
 *  `leftTheRun`, never re-derived from a death year. */
export function inheritedYearNotes(meta: TableMeta, rows: readonly LedgerYearRow[]): ReadonlyMap<number, readonly string[]> {
  const out = new Map<number, string[]>()
  for (const r of rows) {
    const notes = (r.inherited ?? []).flatMap((e, k) => {
      const name = meta.inherited[k]?.name
      if (name === undefined) return []
      const moved = formatTableDollars(e.movedToTaxable)
      // Read at the table's own grain, so a note never names money the table prints as 0 (gap 3's review): the law's
      // last year speaks only while the account still holds money then (a pace ending sooner has emptied it), and the
      // year an account is emptied sooner (its chosen last year, or its last money spent as the year's last source)
      // gets its own note.
      const holds = formatTableDollars(e.start) !== '0'
      const emptiedSooner = holds && !e.last && e.leftTheRun === 0 && formatTableDollars(e.end) === '0'
      return [
        ...(moved !== '0' ? [slots.cashFlowsInheritedMovedNote(moved, name)] : []),
        ...(e.leftTheRun > 0 ? [slots.cashFlowsInheritedLeftNote(name)] : []),
        ...(e.last && e.leftTheRun === 0 && holds ? [slots.cashFlowsInheritedLastNote(name)] : []),
        ...(emptiedSooner ? [slots.cashFlowsInheritedEmptiedNote(name)] : []),
      ]
    })
    if (notes.length > 0) out.set(r.t, notes)
  }
  return out
}

/** What the pay check's income tax line holds, by the W step's state reading (the money picture reads the same one,
 *  `WorkingYearLedger.tsx`'s tax line): the federal tax on what comes in outside savings, plus the state's where the
 *  run charges one (NC on all of it; PA on all but pay), and, where the W step asked the household to add its state's
 *  tax on pay to W (an unpriced state, or PA), where that tax sits instead. Exhaustive (insight 147). */
const PAY_CHECK_NOTES: Readonly<Record<WorkingYearStateTaxReading, readonly CopyKey[]>> = {
  'agi-derived': ['workbenchPayCheckNoteFederalState'],
  'class-based': ['workbenchPayCheckNoteFederalState', 'workbenchPayCheckStatePayInW'],
  none: ['workbenchPayCheckNoteFederal'],
  unpriced: ['workbenchPayCheckNoteFederal', 'workbenchPayCheckStateInW'],
}

/** The pay check's notes for a run's state reading: every table that shows the pay check's income tax carries them
 *  (the year table's, and Cash Flows' one-run and paired forms); Maps (`'map'`) names the Income tax figure, not a
 *  column; Cash Flows' paired form with no Spending column (`'pair'`, U10's small read, R-W3) says Spending shows when
 *  one plan is. */
export function payCheckNotes(meta: Pick<TableMeta, 'stateTaxReading' | 'spendingFrom'>, where: 'table' | 'map' | 'pair' = 'table'): string[] {
  const keys = PAY_CHECK_NOTES[meta.stateTaxReading].flatMap((k): readonly CopyKey[] => {
    const first = meta.spendingFrom === undefined ? undefined : FIRST_STOP_PAY_CHECK_NOTE[k]
    // Spending from the plan's first year: no year leaves Pennsylvania's tax on pay to the household's figure.
    if (first === 'workbenchPayCheckStatePayInWFirst' && meta.spendingFrom === 0) return []
    return [first ?? k]
  })
  return keys.map((k) => copy[where === 'map' ? (MAP_PAY_CHECK_NOTE[k] ?? k) : where === 'pair' ? (PAIR_PAY_CHECK_NOTE[k] ?? k) : k])
}

/** The two notes that send a state's tax on pay to the working-year figure, where that figure covers only the years before the
 *  first of two stops (`TableMeta.spendingFrom`). They name no column, so every table prints one form. */
const FIRST_STOP_PAY_CHECK_NOTE: Partial<Record<CopyKey, CopyKey>> = {
  workbenchPayCheckStateInW: 'workbenchPayCheckStateInWFirst',
  workbenchPayCheckStatePayInW: 'workbenchPayCheckStatePayInWFirst',
}

/** The pair's wording of the two notes that send a state's tax on pay to Spending. */
const PAIR_PAY_CHECK_NOTE: Partial<Record<CopyKey, CopyKey>> = {
  workbenchPayCheckStateInW: 'workbenchPayCheckStateInWPaired',
  workbenchPayCheckStatePayInW: 'workbenchPayCheckStatePayInWPaired',
}

/** Maps' wording of the two notes that name "the income tax column". */
const MAP_PAY_CHECK_NOTE: Partial<Record<CopyKey, CopyKey>> = {
  workbenchPayCheckNoteFederal: 'mapsPayCheckNoteFederal',
  workbenchPayCheckNoteFederalState: 'mapsPayCheckNoteFederalState',
}

/** The run a page's notes are decided on, in today's dollars: the one a raised run came from, or the run itself. */
const notesRun = (meta: TableMeta, rows: readonly LedgerYearRow[]): { readonly meta: TableMeta; readonly rows: readonly LedgerYearRow[]; readonly each: boolean } =>
  meta.eachYear === undefined ? { meta, rows, each: false } : { meta: meta.eachYear.meta, rows: meta.eachYear.rows, each: true }

/** The table for one future's rows. */
export function composeYearTable(input: {
  readonly rows: readonly LedgerYearRow[]
  readonly meta: TableMeta
  readonly view: MarketView
  /** The last history year the market repeats (`historyEndYear`), on the rough and the strong market alone: row t = 30 opens the steady years. */
  readonly historyEndYear?: number
}): ComposedTable {
  const { rows, meta, view } = input
  const kept = columnSpecs(meta, rows)
    .map((spec) => ({ spec, lines: keptLines(spec, rows) }))
    .filter((c) => c.lines.length > 0)
  const columns: TableColumn[] = kept.map(({ spec, lines }) => ({
    id: spec.id,
    group: spec.group,
    header: spec.header,
    lineLabels: lines.length > 1 || lines[0]?.label !== '' ? lines.map((l) => l.label) : [],
  }))
  const today = notesRun(meta, rows)
  const notes = collapseRuns(
    today.rows.map((r, k) => rowNotes(today.meta, r, today.rows[k - 1], levelAt(meta, r.t), today.each)),
    rows.map((r) => meta.startCalendarYear + r.t),
    today.each,
  )
  // The unanswered left over (U10's second read, D-W11): where the question is asked, said once, after the first note
  // that keeps none for want of an answer (and its run's "The same each year"), never on every run of years.
  if (asksWhere(meta)) {
    for (let k = 0; k < rows.length; k++) {
      const r = rows[k]!
      if (!nonZero(r.incomeNotKept)) continue
      const unsaid = slots.workbenchRowNotKeptUnsaid(formatTableDollars(r.incomeNotKept))
      const i = notes[k]!.findIndex((n) => n.startsWith(unsaid))
      if (i < 0) continue
      notes[k]![i] = `${notes[k]![i]} ${slots.workbenchRowNotKeptAskedWhere()}`
      break
    }
  }
  const tableRows: TableRowView[] = rows.map((r, k) => ({
    t: r.t,
    year: meta.startCalendarYear + r.t,
    ages: meta.people.map((p, i) => (r.alive[i] === true ? p.currentAge + r.t : null)),
    cells: kept.map(({ lines }) => lines.map((l) => figureOf(l, r))),
    notes: notes[k]!,
    ...(repeatsHistory(view) && input.historyEndYear !== undefined && r.t === ROUGH_WINDOW_YEARS
      ? { steadyFrom: slots.workbenchRoughSteadyFrom(input.historyEndYear) }
      : {}),
  }))
  const has = (id: string) => columns.some((c) => c.id === id)
  const anyPutIn = columns.some((c) => c.group === 'savings' && c.lineLabels.includes(copy.workbenchLinePutIn))
  const requiredShows = columns.some((c) => c.id === 'pretax-moves' && c.lineLabels.includes(copy.workbenchLineRequired))
  const footNotes = [
    copy.workbenchApproxNote,
    ...(anyPutIn ? [copy.workbenchMatchNote] : []),
    ...(has('pay-check') ? payCheckNotes(meta) : []),
    ...(requiredShows ? [copy.workbenchRequiredNote] : []),
  ]
  return { columns, rows: tableRows, notes: footNotes, sourceKey: sourceKey(meta, columns, rows), ageLabels: meta.people.map((p) => p.label) }
}

/** The heading's lifespans sentence (KTD4: the first death at that person's own middle year, the survivor to the
 *  couple's middle last year). Both views share the lifespans. `bothMarkets`: the page offers both markets (Cash Flows,
 *  Maps), so the line names them (U10's second read, D-W13: "In both markets" read wrong over one market's table); a page
 *  of the steady future alone (Social Security, Health Care) names none. */
export function lifespansLine(people: readonly TablePerson[], bothMarkets = true): string {
  const [a, b] = people
  if (a === undefined) return ''
  if (b === undefined) return slots.workbenchLivesOne(a.mid, a.you, a.possessive, a.lastAge, bothMarkets)
  // The survivor is the one alive longer (a tie goes to the first person, as the engine rules it).
  const firstDies = b.lastAge - b.currentAge < a.lastAge - a.currentAge ? b : a.lastAge - a.currentAge < b.lastAge - b.currentAge ? a : b
  const survivor = firstDies === a ? b : a
  return slots.workbenchLivesTwo(firstDies.mid, firstDies.you, firstDies.possessive, firstDies.lastAge, survivor.mid, survivor.lastAge, bothMarkets)
}

/** One row's own sentences, never collapsed into a run (Act 6 · RC20: Maps shows one year, so a sentence said once on
 *  its run's first year in the table must still show on every year of the run). */
export function rowNotesAt(meta: TableMeta, rows: readonly LedgerYearRow[], k: number): string[] {
  const r = rows[k]
  if (r === undefined) return []
  const today = notesRun(meta, rows)
  const notes = rowNotes(today.meta, today.rows[k]!, today.rows[k - 1], levelAt(meta, r.t), today.each).map((n) => n.text)
  // One year shown: its unanswered left over names where the question is (D-W11).
  if (!asksWhere(meta) || !nonZero(r.incomeNotKept)) return notes
  const unsaid = slots.workbenchRowNotKeptUnsaid(formatTableDollars(r.incomeNotKept))
  return notes.map((n) => (n === unsaid ? slots.workbenchRowNotKeptUnanswered(formatTableDollars(r.incomeNotKept)) : n))
}

/** The plan's left-over question is on its drawer's face and unanswered (the shown state `absent`), and the table is the
 *  plan's own reason's (a what-if whose plan keeps none says so instead, `noCreditReason`). */
const asksWhere = (meta: TableMeta): boolean => meta.leftOverState === 'absent' && meta.leftOverPlanKeepsNone !== true
