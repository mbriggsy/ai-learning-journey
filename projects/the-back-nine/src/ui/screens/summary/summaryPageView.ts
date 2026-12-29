/**
 * src/ui/screens/summary/summaryPageView.ts: Summary, the one page he can print or save as a PDF (lane paper, his build
 * menu's pick). Pure: `SummaryPage.tsx` draws what this returns and decides nothing.
 *
 * IT WRITES NO NEW FIGURE AND NO SECOND WORDING. Each part is what its own page's composer says, so paper and screen can't
 * disagree: Snapshot's ring card (`snapshotView`), Profile's six pages of cards (`profileView.ts`), the plan's withdrawal
 * order and Roth conversions and what B9 assumes (Settings' rows, `settingsRows`), and Cash Flows' year table in its totals
 * form (`cashFlowsView`, `totalsOnly`). `paperWords` takes out what only a screen can carry. A card or a row added to one of
 * those composers prints here by itself.
 *
 * WHAT IS READ FROM WHERE. The odds, the strategy, the assumptions and the years read the ANSWER's own plan. What he
 * entered reads the plan as it stands, since a fact that moves no answer (a home's worth, a balance's date) never works it
 * out again. The two hold the same facts wherever this page draws, because it draws only a finished answer. Where one of a
 * couple has passed, both are the plan for the one left, and what was entered reads the stored plan of two, as Profile does.
 *
 * ONLY A FINISHED ANSWER PRINTS ({@link summaryGate}). Until then the page holds no figure at all, so the browser's own
 * Print can't put a half-worked answer on paper either. And it only ever takes your plan: no what-if reaches this file.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { missingRequiredFacts } from '@intake/intakeMap'
import { answerOwed } from '@intake/missingFacts'
import { newestBalanceDay, oldestBalanceDay } from '@store/balanceDates'
import type { MemoryModelSnapshot, ScenarioDraft } from '@store/memoryModel'
import type { OneYearCost, SpendingStyleKind } from '@shared/model'
import { planClockAnchor } from '../../bandAnnotations'
import { copy, slots, staticDisclosures } from '../../copy'
import { missingFactsView, type MissingFactsView } from '../../missingFactDoors'
import { notePartsText, withoutDoor } from '../../noteParts'
import type { BalancesYear } from '../../resultSave'
import type { CommittedPlanRows } from '../../rothLinePlan'
import { snapshotRuleScope } from '../../ruleScope'
import { currentEpochDay } from '../../scenarioFromDraft'
import type { StaleLine } from '../../shell/staleLines'
import { planRuleName } from '../../spendingStyleName'
import { pinnedPageWords } from '../../workbench/pinnedLines'
import { snapshotView, type SteadyRows } from '../dashboard/snapshotView'
import { formatEpochDay } from '../profile/drawers/balancesFields'
import {
  expensesView,
  familyView,
  goalsView,
  incomeView,
  netWorthView,
  profilePageTitle,
  savingsView,
  type CardsPageView,
  type NetWorthCategoryView,
  type ProfileScreenId,
} from '../profile/profileView'
import { cashFlowsView, leavesOf, type CfLeaf, type CfRow, type RunRows } from '../retirement/cashFlowsView'
import type { RoughYears } from '../retirement/analysisRuns'
import { lineText, settingsRows, SETTINGS_TABS, type SettingsLine, type SettingsRow } from '../settings/settingsView'
import { paperLines, paperWords } from './paperWords'

/** Whether the page may print, and why not. `missing`: the facts still owed, each with its door. */
export type SummaryGate = { readonly ready: true } | { readonly ready: false; readonly words: string; readonly missing?: MissingFactsView }

/** One entered card, or one row of what B9 assumes: a name, its label-and-value rows, and its sentences. */
export interface PaperCard {
  readonly id: string
  readonly name: string
  readonly rows: readonly { readonly label: string; readonly value: string }[]
  /** Values with no label of their own (an assumption's figures). */
  readonly values: readonly string[]
  readonly notes: readonly string[]
}

export interface PaperGroup {
  readonly id: string
  readonly title: string
  readonly cards: readonly PaperCard[]
  readonly lines: readonly string[]
}

export interface SummaryPageView {
  readonly names: string | null
  readonly printed: string
  readonly balances: string | null
  /** The lines the screens stand over an answer: an older plan, balances from an earlier year, a pay figure out of date. */
  readonly standing: readonly string[]
  readonly answer: {
    readonly title: string
    /** Before the count: the date and what it costs. */
    readonly lead: readonly string[]
    readonly ring: { readonly arc: number | undefined; readonly centre: string | undefined; readonly caption: string } | null
    /** After it: what the count is of. */
    readonly notes: readonly string[]
  }
  readonly entered: readonly PaperGroup[]
  readonly strategy: readonly PaperCard[]
  readonly years: {
    readonly above: readonly string[]
    readonly columns: readonly CfLeaf[]
    readonly rows: readonly CfRow[]
    readonly yearNotes: readonly string[]
    readonly footnotes: readonly string[]
  }
  readonly assumes: readonly PaperCard[]
  readonly estimate: readonly string[]
  /** He wrote on Notes, and the page leaves that out: said by the button, never on the paper. */
  readonly notesLeftOut: boolean
  /** His expenses are entered line by line, and the card prints their totals: said there too. */
  readonly linesLeftOut: boolean
}

export interface SummaryPageInput {
  readonly snapshot: MemoryModelSnapshot
  /** The stored plan of two, where `snapshot.draft` is the plan for the one left. */
  readonly typed?: ScenarioDraft
  readonly wallCalendarYear: number
  readonly todayEpochDay: number
  readonly agedBalancesYear: number | undefined
  readonly balancesYear?: BalancesYear
  readonly staleLines: readonly StaleLine[]
  /** Your plan's steady-market rows, as the shell holds them for the shown answer. */
  readonly years: RunRows
  readonly steady: SteadyRows
  readonly committedRows: CommittedPlanRows | null
  readonly roughYears: RoughYears
  readonly startRateNow?: number
  readonly oneTimeNow?: readonly OneYearCost[]
}

/** Whether your plan's answer is finished: every fact in, the final answer on the plan as it stands, and its years worked
 *  out. The words are the ones the other pages say for each state. */
export function summaryGate(snapshot: MemoryModelSnapshot, years: RunRows, wallCalendarYear: number, readOnly: boolean): SummaryGate {
  const { answer } = snapshot
  const no = (words: string): SummaryGate => ({ ready: false, words })
  // A fact owed is named off the plan as it stands, whatever answer is still held.
  if (answerOwed(snapshot.draft)) {
    const missing = missingFactsView(missingRequiredFacts(snapshot.draft), snapshot.draft, readOnly)
    return { ready: false, words: missing.lead, missing }
  }
  if (answer.kind === 'idle' || answer.kind === 'inputs-incomplete') return { ready: false, ...pinnedPageWords(snapshot, wallCalendarYear, readOnly) }
  // An edit made after a failure is being worked out: that comes first, or the page would name an old failure.
  if (snapshot.refiguring) return no(copy.workbenchPinnedRefiguring)
  if (answer.kind === 'compute-error') return no(copy.pageWordsAnswerError)
  if (answer.kind !== 'headline' && answer.kind !== 'date') return no(copy.workbenchPinnedWorking)
  if (answer.tier !== 'final') return no(copy.answerProvisionalTag)
  // Worked out, with nothing to say: no count to print.
  if (answer.kind === 'headline' && answer.result.headline.outcomeState === 'indeterminate') return { ready: false, ...pinnedPageWords(snapshot, wallCalendarYear, readOnly) }
  switch (years.kind) {
    case 'loading':
      return no(copy.workbenchTableLoading)
    case 'error':
      return no(copy.workbenchTableError)
    case 'withheld':
      return no(years.words)
    case 'ready':
      return years.updating ? no(copy.workbenchTableUpdating) : { ready: true }
  }
}

// ── What he entered ─────────────────────────────────────────────────────────────────────────────────────────────

/** Goals' money picture is worked out, not entered: its years are the table's. */
const WORKED_OUT: ReadonlySet<string> = new Set(['money-picture'])

/** Cards that carry a name he typed, which need not say what the thing is: a pension he called by its payer's name. */
const NAMED_BY_HIM = /^(income|one-time|purchase)-/

/** On screen a person's card says "Passed in 2025" on its band, which paper doesn't draw. */
const passedCard = (d: ScenarioDraft): string | null => (d.passed === undefined ? null : `person-${d.passed.personIndex}`)

/** A home sale ahead stands on Income and again on Goals, the same card: paper prints it once, under Income, where every sale and its
 *  note are. */
const ON_INCOME = /^one-time-/

const cardsGroup = (screen: ProfileScreenId, view: CardsPageView, kindToo: string | null = null): PaperGroup => ({
  id: screen,
  title: profilePageTitle(screen),
  cards: view.cards
    .filter((c) => !WORKED_OUT.has(c.id) && !(screen === 'profile-goals' && ON_INCOME.test(c.id)))
    .map((c) => ({ id: c.id, name: c.id === kindToo || (NAMED_BY_HIM.test(c.id) && !c.name.toLowerCase().includes(c.kind.toLowerCase())) ? `${c.name} (${c.kind})` : c.name, rows: c.rows.map(({ label, value }) => ({ label, value })), values: [], notes: paperLines([c.note]) })),
  lines: paperLines(view.lines),
})

const netWorthCard = (c: NetWorthCategoryView): PaperCard => ({
  id: c.id,
  name: c.header,
  rows: c.rows.map((r) => ({ label: paperLines([r.name, r.meta, r.detail, r.entered, r.owed]).map((l) => l.replace(/\.$/, '')).join(' · '), value: r.balance })),
  values: [],
  notes: paperLines([c.empty]),
})

function enteredGroups(draft: ScenarioDraft, input: SummaryPageInput, kinds: ReturnType<typeof snapshotView>['invested']): readonly PaperGroup[] {
  const worth = netWorthView(draft, input.agedBalancesYear, true)
  const byKind: PaperCard = {
    id: 'by-kind',
    name: kinds.title,
    rows: [...kinds.rows, kinds.total].map(({ label, value }) => ({ label, value })),
    values: [],
    notes: paperLines([...kinds.rows.map((r) => r.holds), kinds.owed]),
  }
  return [
    cardsGroup('profile-family', familyView(draft), passedCard(draft)),
    cardsGroup('profile-income', incomeView(draft, true, input.balancesYear)),
    cardsGroup('profile-expenses', expensesView(draft)),
    { id: 'profile-net-worth', title: profilePageTitle('profile-net-worth'), cards: [byKind, netWorthCard(worth.investment), netWorthCard(worth.loans), ...(worth.hasHome ? [netWorthCard(worth.home)] : [])], lines: paperLines(worth.notes) },
    cardsGroup('profile-savings', savingsView(draft, true)),
    cardsGroup('profile-goals', goalsView(draft, true, input.todayEpochDay)),
  ]
}

// ── The strategy, and what B9 assumes ───────────────────────────────────────────────────────────────────────────

/** The rows that say what the plan does with his accounts: printed as the strategy, never twice. */
const STRATEGY_SEATS: ReadonlySet<SettingsRow['seat']> = new Set<SettingsRow['seat']>(['drawdown', 'roth-conversion', 'inherited-pace'])
/** Left out of what B9 assumes: his own answer that "What you entered" prints whole, and the left-over line that the tax on
 *  working years says again. */
const SAID_ELSEWHERE: ReadonlySet<SettingsRow['seat']> = new Set<SettingsRow['seat']>(['working-year-cost', 'working-year-left-over'])

/** A `measured` line compares B9's way with another on B9's own test plans, never on this one. */
const ofThisPlan = (l: SettingsLine): boolean => typeof l === 'string'

/** How B9 reads each spending style: only the plan's own is about this plan. */
const STYLE_SEATS: Readonly<Partial<Record<SettingsRow['seat'], SpendingStyleKind>>> = { 'spending-rule-guardrails': 'guardrails', 'spending-rule-floor-ceiling': 'floor-and-ceiling' }

const rowCard = (r: SettingsRow): PaperCard => ({ id: r.seat, name: r.name, rows: [], values: paperLines(r.values), notes: paperLines(r.lines.filter(ofThisPlan).map(lineText)) })

function assumedRows(rows: Readonly<Record<(typeof SETTINGS_TABS)[number], readonly SettingsRow[]>>, cut: boolean, style: SpendingStyleKind | undefined): readonly SettingsRow[] {
  const all = SETTINGS_TABS.flatMap((tab) => rows[tab]).filter((r) => !STRATEGY_SEATS.has(r.seat) && !SAID_ELSEWHERE.has(r.seat) && (STYLE_SEATS[r.seat] ?? style) === style)
  // First what can move his answer most and is his to read twice: his own Social Security cut, then the rates.
  const first = [...all.filter((r) => cut && r.seat === 'social-security-cut'), ...rows.returns]
  return [...first, ...all.filter((r) => !first.includes(r))]
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The day his balances are from: one day, or the first and the last. Null where no balance carries a day. */
function balancesWords(draft: ScenarioDraft): string | null {
  const from = oldestBalanceDay(draft.enteredAccounts)
  const to = newestBalanceDay(draft.enteredAccounts)
  return from === undefined || to === undefined ? null : slots.paperBalances(formatEpochDay(from), from === to ? null : formatEpochDay(to))
}

const staleText = (l: StaleLine): string => (l.kind === 'standing' ? notePartsText(withoutDoor(l.parts)) : l.text)

/** The printed day, read when it is drawn: a page left open past midnight prints the day it prints on. */
export const printedToday = (): string => slots.paperPrinted(formatEpochDay(currentEpochDay()))

/** The page for a finished answer ({@link summaryGate}); null for any other. */
export function summaryPageView(input: SummaryPageInput): SummaryPageView | null {
  const { snapshot, years, wallCalendarYear, agedBalancesYear } = input
  const { answer, draft } = snapshot
  if ((answer.kind !== 'headline' && answer.kind !== 'date') || years.kind !== 'ready') return null
  const snap = snapshotView({
    snapshot,
    wallCalendarYear,
    readOnly: true,
    onRetry: () => {},
    steady: input.steady,
    timeAxis: 'ages',
    ruleClause: snapshotRuleScope(answer),
    ...(agedBalancesYear !== undefined ? { agedBalancesYear } : {}),
    recommendation: { solve: { kind: 'idle' }, save: { kind: 'none' }, todayEpochDay: input.todayEpochDay },
  })
  // Snapshot's ring card, line for line in its own order (`Snapshot.tsx`).
  const { ring } = snap
  const view = ring.view
  const read = view.kind === 'reading' ? view : null
  const lead = view.kind === 'reading' || view.kind === 'no-reading' ? view.lead : undefined
  const priced = (under: 'ring' | 'date'): string | null => (ring.price?.under === under ? ring.price.words : null)

  const plan = answer.draft
  const anchor = planClockAnchor(plan.startCalendarYear, wallCalendarYear)
  // The plan as it stands, as Settings reads it: a goal or an heirs' bracket chosen later moves no answer.
  const rows = settingsRows(draft, true, anchor, null, input.committedRows, input.startRateNow, input.oneTimeNow)
  const rule = planRuleName(plan)

  const table = cashFlowsView({
    tab: 'summary',
    totalsOnly: true,
    drill: null,
    maps: { t: null, choice: 'flow' },
    readOnly: true,
    accounts: 'end',
    future: 'steady',
    pick: 'plan',
    offers: { working: null, kept: [], recommended: false, paired: null },
    plan: years,
    roughYears: input.roughYears,
    wallCalendarYear,
    // Printed with the count, above.
    stateClause: null,
    cutLine: null,
    planPrice: null,
  })
  if (table.body.kind !== 'table') return null

  const names = (plan.forOne !== undefined ? [plan.forOne.leftName ?? ''] : plan.people.map((p) => (p.name ?? '').trim())).filter((n) => n !== '')
  return {
    names: names.length === 0 ? null : names.join(' and '),
    printed: printedToday(),
    balances: balancesWords(draft),
    standing: paperLines(input.staleLines.map(staleText)),
    answer: {
      title: ring.title,
      lead: paperLines([lead, priced('date'), ...(read?.lines ?? [])]),
      ring: read === null ? null : { arc: read.face.arc, centre: read.face.centre, caption: read.face.caption },
      notes: paperLines([
        read?.face.centre === undefined ? null : copy.paperCount,
        read?.face.note,
        ring.closeToLine,
        ring.basis,
        ring.row,
        priced('ring'),
        ring.unread,
        ring.stateClause,
        ring.cutClause,
        ring.ratesClause,
        ring.ruleClause,
      ]),
    },
    entered: enteredGroups(input.typed ?? draft, input, snap.invested),
    strategy: rows.methodology.filter((r) => STRATEGY_SEATS.has(r.seat)).map(rowCard),
    years: {
      above: paperLines([...table.lines, rule === null ? null : slots.paperTableStyle(rule, years.meta.track), copy.displayTodaysDollarsLine]),
      columns: leavesOf(table.body.columns),
      rows: table.body.rows,
      yearNotes: table.yearNotes.map((n) => paperWords(n) ?? '').filter((n) => n !== ''),
      footnotes: paperLines([...table.tableNotes, ...table.footnotes, ...table.stopgaps]),
    },
    assumes: assumedRows(rows, plan.socialSecurityCutPct !== undefined, draft.spendingStyle?.style).map(rowCard),
    estimate: [copy.paperEstimate, staticDisclosures.honestLimitsScope, staticDisclosures.honestLimitsValidate],
    linesLeftOut: budgetGoverns(draft.budget) || (draft.workingYearCost?.kind === 'entered' && draft.workingYearCost.itemized !== undefined),
    notesLeftOut: (draft.planNotes ?? '').trim() !== '',
  }
}
