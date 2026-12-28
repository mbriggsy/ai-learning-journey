// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import '@ui/__tests__/pinSeedClock'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { TableLanes } from '../Shell'
import { RoutedShell, showPage } from './routedShell'
import { profileStore } from '../../screens/profile/__tests__/profileStore'
import { tableRunFor } from '../../workbench/tableRun'
import { pinnedLines } from '../../workbench/pinnedLines'
import { formatTableDollars, tableDollars } from '../../workbench/yearTableChrome'
import userEvent from '@testing-library/user-event'
import { simulate } from '@engine/simulate'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, runDateSearch } from '@engine/dateSearch'
import { buildDateInput } from '@intake/intakeMap'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../devSeeds'
import { STYLED_ENTERED, STYLED_WORKING, UNSTYLED } from '../../__tests__/styledAnswers'
import { workingPrice } from '../../headlineWords'
import { hostReadingFor } from '../../workbench/whatIfRun'
import type { Route } from '../routes'
import { cashReturnWords } from '../../cashReturn'
import { copy, slots } from '../../copy'
import { movedToYear } from '../../planMove'
import type { EngineRunRequest, LaneResult } from '@store/runLanes'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { DateSearchOutcome, DateTrackOutcome, KeptWhatIfV6, SimulationResult } from '@shared/model'

/**
 * The shell's Retirement → Cash Flows page (Act 6 · RC6, over the workbench plan U7's runs): its three named states
 * (first load, updating, error), the withheld words, the steady/rough select, and the words around the table, with the lanes faked so each state is held; and the settle hook every harness waits on (`main.result`).
 */

afterEach(cleanup)

const DRAFT = DEV_SEEDS.retired
const BUILD_YEAR = DRAFT.startCalendarYear

const snapshotWith = (answer: ModelAnswer, refiguring = false): MemoryModelSnapshot => ({
  draft: DRAFT,
  answer,
  solve: { kind: 'idle' },
  spend: { kind: 'idle' },
  refiguring,
  runningInWorker: false,
})

const finalAnswer = (inputKey = 'k1'): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft: DRAFT,
    inputKey,
    // `distribution` is read by the room's lever sheets (the health readout, `editorSheets.tsx`), as on every real answer.
    result: { headline: { outcomeState: 'on-track', xOfTen: { value: 8, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 }, distribution: {} },
  }) as unknown as ModelAnswer

/** Lanes that hold each request until the test settles it: with the engine's own run, or a calm error. */
function heldLanes() {
  const waiting: { req: EngineRunRequest; resolve: (r: LaneResult<SimulationResult>) => void }[] = []
  const lane = { request: vi.fn((req: EngineRunRequest) => new Promise<LaneResult<SimulationResult>>((resolve) => waiting.push({ req, resolve }))) }
  const lanes: TableLanes = { steady: lane, rough: lane }
  const settleAll = async (how: 'run' | 'error') => {
    await act(async () => {
      for (const w of waiting.splice(0)) {
        if (how === 'error') {
          w.resolve({ kind: 'error', reason: 'the worker died' })
          continue
        }
        const out = simulate(w.req.params, w.req.seed, w.req.options)
        if (out.indeterminate || out.infeasible) throw new Error('the seed’s table run failed')
        w.resolve({ kind: 'ok', value: { distribution: out.distribution } as unknown as SimulationResult })
      }
    })
  }
  return { lanes, lane, settleAll }
}

const renderRoom = (snapshot: MemoryModelSnapshot, lanes: TableLanes, wallCalendarYear = BUILD_YEAR) =>
  render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshot} lanes={lanes} wallCalendarYear={wallCalendarYear} />)
/** The same shell, re-rendered over a new snapshot (the route held in its host). */
const shellOver = (snapshot: MemoryModelSnapshot, lanes: TableLanes) => (
  <RoutedShell save={{ kind: 'none' }} snapshot={snapshot} lanes={lanes} wallCalendarYear={BUILD_YEAR} />
)

describe('Shell — a page left open past midnight', () => {
  it('Past Spending’s “This month” is the day’s own month on the next draw, never the one the page loaded in', () => {
    const at = new Date()
    try {
      vi.setSystemTime(new Date(BUILD_YEAR, 11, 31, 23, 59))
      const route: Route = { module: 'dashboard', page: 'past-spending' }
      const shell = () => <RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={heldLanes().lanes} initialRoute={route} />
      const { container, rerender } = render(shell())
      const now = () => [...container.querySelectorAll('main li, main tr, main button')].map((e) => e.textContent ?? '').find((t) => t.includes(copy.pastSpendMonthNow))
      expect(now()).toContain(`December ${BUILD_YEAR}`)
      vi.setSystemTime(new Date(BUILD_YEAR + 1, 0, 1, 0, 1))
      rerender(shell())
      expect(now()).toContain(`January ${BUILD_YEAR + 1}`)
    } finally {
      vi.setSystemTime(at)
    }
  })
})

describe('Shell — the table’s three states', () => {
  it('first load: a reserved frame with words; then the table lands with its heading, both views asked at once', async () => {
    const { lanes, lane, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    expect(screen.getByText(copy.workbenchTableLoading)).toBeInTheDocument()
    expect(lane.request).toHaveBeenCalledTimes(2)
    await settleAll('run')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText(copy.workbenchSteadyWhat)).toBeInTheDocument()
    expect(screen.queryByText(/bank accounts aren/i), 'no line says bank accounts are left out (note 25)').toBeNull()
    expect(screen.queryByText(/surtax/i), 'no stopgap says the surtax isn’t counted (the surtax build’s U5)').toBeNull()
    expect(screen.queryByText(copy.workbenchTableLoading)).toBeNull()
    expect(screen.getByRole('rowheader', { name: new RegExp(`^${BUILD_YEAR}`) })).toBeInTheDocument()
  })

  it('the future select shows the rough market’s words and rows with no new run', async () => {
    const user = userEvent.setup()
    const { lanes, lane, settleAll } = heldLanes()
    const { container } = renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    const lastRow = () => [...container.querySelectorAll('table tbody tr')].at(-1)?.textContent ?? ''
    const steadyRow = lastRow()
    await user.click(screen.getByRole('combobox', { name: copy.workbenchViewLegend }))
    await user.click(await screen.findByRole('option', { name: copy.workbenchViewRough }))
    expect(screen.getByText(/One future, in a rough market, with middle lifespans. The market repeats history’s 1966 to 1995/)).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(lane.request).toHaveBeenCalledTimes(2)
    // The rows are the rough run's own, not the steady rows under the rough words (the U7 review's T1): the last
    // year's figures move with the market, and each one-field figure the Summary shows from the rough run's own last
    // funded row is on screen; its money runs out, so the years after it follow, falling short.
    expect(lastRow()).not.toBe(steadyRow)
    expect(lastRow()).toContain(copy.shortageName)
    const run = tableRunFor(finalAnswer())
    if (run.kind !== 'run' || run.views.rough.kind !== 'run') throw new Error('[test setup] no rough run')
    const ask = run.views.rough.request
    const out = simulate(ask.params, ask.seed, ask.options)
    const own = (out.indeterminate || out.infeasible ? [] : (out.distribution.ledgerRows ?? [])).filter((r) => !r.ranOut).at(-1)!
    const roughRow = container.querySelector(`table tbody tr[data-row-key="${own.t}"]`)?.textContent ?? ''
    const printed = [own.spending ?? 0, own.taxPaid, own.socialSecurity, own.draw.taxable, own.draw.pretax, own.draw.roth]
      .filter((v) => tableDollars(v) !== 0)
      .map(formatTableDollars)
    expect(printed.length).toBeGreaterThan(0)
    for (const figure of printed) expect(roughRow).toContain(figure)
  })

  it('updating: a newer answer keeps the prior rows on screen, marked in words and busy, until its rows land', async () => {
    const { lanes, settleAll } = heldLanes()
    const view = renderRoom(snapshotWith(finalAnswer('k1')), lanes)
    await settleAll('run')
    view.rerender(
      shellOver(snapshotWith(finalAnswer('k2')), lanes),
    )
    expect(screen.getByText(copy.workbenchTableUpdating, { selector: '[data-cash-flows-updating]' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    await settleAll('run')
    expect(screen.queryByText(copy.workbenchTableUpdating, { selector: '[data-cash-flows-updating]' })).toBeNull()
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy')
  })

  it('updating while the answer is re-figured: the rows stay, marked', async () => {
    const { lanes, settleAll } = heldLanes()
    const view = renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    view.rerender(
      shellOver(snapshotWith(finalAnswer(), true), lanes),
    )
    expect(screen.getByText(copy.workbenchTableUpdating, { selector: '[data-cash-flows-updating]' })).toBeInTheDocument()
    // The pinned box's label line says the answer is being worked out again.
    expect(screen.getByText(copy.workbenchPinnedRefiguring, { selector: '[data-pinned-status]' })).toBeInTheDocument()
  })

  it('error: one calm sentence, no rows, no retry; the wordmark is the way back', async () => {
    const { lanes, settleAll } = heldLanes()
    const onHome = vi.fn()
    render(<RoutedShell save={{ kind: 'none' }} onHome={onHome} snapshot={snapshotWith(finalAnswer())} lanes={lanes} wallCalendarYear={BUILD_YEAR} />)
    await settleAll('error')
    expect(screen.getByRole('alert')).toHaveTextContent(copy.workbenchTableError)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: copy.exportRetry })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: copy.shellHomeLabel }))
    expect(onHome).toHaveBeenCalled()
  })
})

describe('Shell — the answer the table waits on', () => {
  it('a provisional answer asks no run; the table waits in its first-load frame', () => {
    const { lanes, lane } = heldLanes()
    renderRoom(snapshotWith({ ...(finalAnswer() as object), tier: 'provisional' } as ModelAnswer), lanes)
    expect(lane.request).not.toHaveBeenCalled()
    expect(screen.getByText(copy.workbenchTableLoading)).toBeInTheDocument()
  })

  it('an answer missing facts holds the table back and says why', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith({ kind: 'inputs-incomplete' }), lanes)
    expect(screen.getByText(copy.workbenchWithheldNoRun)).toBeInTheDocument()
  })

  it('a failed answer: the intro says B9 hit a problem and the table never claims the answer is untouched; the retry is named where it lives', () => {
    const { lanes, lane } = heldLanes()
    renderRoom(snapshotWith({ kind: 'compute-error' } as unknown as ModelAnswer), lanes)
    expect(lane.request).not.toHaveBeenCalled()
    // The intro's lead (its hidden reserve copy draws it again, so the shown one is read off the intro's first cell).
    expect(document.querySelector('[data-cash-flows-intro] > div:first-child')).toHaveTextContent(copy.answerError)
    expect(screen.getByText(copy.workbenchTableAnswerError)).toBeInTheDocument()
    expect(screen.queryByText(copy.workbenchTableError)).toBeNull()
  })

  it('a plan opened a year after it was built names row one’s year (R10, AE2)', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes, BUILD_YEAR + 1)
    await settleAll('run')
    expect(screen.getByText(slots.workbenchAged(BUILD_YEAR))).toBeInTheDocument()
  })

  it('…and Savings names that year too: its deposits are never "this year’s"', async () => {
    const at = async (tab: string, wallCalendarYear: number): Promise<string> => {
      const { lanes, settleAll } = heldLanes()
      render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={lanes} wallCalendarYear={wallCalendarYear} initialRoute={{ module: 'retirement', page: 'analysis', tab }} />)
      await settleAll('run')
      const text = document.querySelector('[data-analysis-panel]')?.textContent ?? ''
      cleanup()
      return text
    }
    expect(await at('savings', BUILD_YEAR), '[control] in its own year').toContain('Deposits this year')
    const savings = await at('savings', BUILD_YEAR + 1)
    expect(savings).toContain(`Deposits in ${BUILD_YEAR}`)
    expect(savings).not.toMatch(/this year/i)
  })

  it('where the run prices no state income tax the heading says so, in the hero’s words; a priced state drops the line (W6)', async () => {
    const unpriced = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), unpriced.lanes)
    await unpriced.settleAll('run')
    expect(screen.getByText(`${copy.verdictStateUnpricedNote} ${copy.careVerdictNone}`)).toBeInTheDocument()
    cleanup()
    const priced = heldLanes()
    const nc = DEV_SEEDS.nc
    renderRoom(
      { ...snapshotWith(finalAnswer()), draft: nc, answer: { ...(finalAnswer() as object), draft: nc } as ModelAnswer },
      priced.lanes,
    )
    await priced.settleAll('run')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.queryByText(copy.verdictStateUnpricedNote, { exact: false })).toBeNull()
  })
})

// --- the date route: the heading's stop words and the run the table is built on ---

const WORKING = DEV_SEEDS.date
const noDate: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const dateAnswer = (
  draft: ScenarioDraft,
  band: { readonly offsetYears: number; readonly track: 'lifestyle' | 'floor' } | undefined,
  tier: 'final' | 'provisional' = 'final',
  inputKey = 'k1',
): ModelAnswer =>
  ({
    kind: 'date',
    tier,
    draft,
    inputKey,
    outcome: {
      kind: 'dates',
      tier,
      floor: noDate,
      lifestyle: noDate,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      ...(band !== undefined ? { band } : {}),
    } as unknown as DateSearchOutcome,
  }) as unknown as ModelAnswer
const dateSnapshot = (draft: ScenarioDraft, answer: ModelAnswer, refiguring = false): MemoryModelSnapshot => ({
  ...snapshotWith(answer, refiguring),
  draft,
})

describe('Shell — the date route', () => {
  it('a working household whose search crowned no date: the window top’s year, and the heading says no date was found (T4)', async () => {
    const { lanes, lane, settleAll } = heldLanes()
    renderRoom(dateSnapshot(WORKING, dateAnswer(WORKING, undefined)), lanes)
    expect(lane.request.mock.calls[0]![0].params).toEqual({
      ...buildCandidateParams(buildDateInput(WORKING)!, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS.final),
      paths: 1,
    })
    await settleAll('run')
    const topYear = WORKING.startCalendarYear + DATE_OFFSET_WINDOW_TOP
    expect(screen.getByText(slots.workbenchNoDate({ year: topYear }))).toBeInTheDocument()
    expect(screen.queryByText(slots.workbenchStopsIn({ year: topYear }))).toBeNull()
  })

  it('its dated twin names the band’s year as the answer’s date, and never says no date was found (T4)', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(dateSnapshot(WORKING, dateAnswer(WORKING, { offsetYears: 4, track: 'lifestyle' })), lanes)
    await settleAll('run')
    const year = WORKING.startCalendarYear + 4
    expect(screen.getByText(slots.workbenchStopsIn({ year: year }))).toBeInTheDocument()
    expect(screen.queryByText(slots.workbenchNoDate({ year: year }))).toBeNull()
    expect(screen.queryByText(slots.workbenchFloorTrack(true))).toBeNull()
  })

  it('a floor-only date: both views record the essentials pass and the heading says so (T3)', async () => {
    const draft = DEV_SEEDS.datemixed
    const { lanes, lane, settleAll } = heldLanes()
    renderRoom(dateSnapshot(draft, dateAnswer(draft, { offsetYears: 7, track: 'floor' })), lanes)
    expect(lane.request.mock.calls.map(([req]) => req.options?.ledgerTrack)).toEqual(['floor', 'floor'])
    await settleAll('run')
    expect(screen.getByText(slots.workbenchFloorTrack(true))).toBeInTheDocument()
  })

  it('an edit during a pending date search never shows new facts at the old date’s offset (T5)', async () => {
    // The store keeps the last committed answer (on draft A, its band at offset 4) while the edit (draft B) is
    // re-figured: the table is built from the answer's own draft, never the live one.
    const edited: ScenarioDraft = { ...WORKING, annualSpendingReal: WORKING.annualSpendingReal! + 12_000 }
    const committed = dateAnswer(WORKING, { offsetYears: 4, track: 'lifestyle' })
    const { lanes, lane, settleAll } = heldLanes()
    const view = renderRoom(dateSnapshot(edited, committed, true), lanes)
    const atOffset = (d: ScenarioDraft) => ({ ...buildCandidateParams(buildDateInput(d)!, 4, DATE_SEARCH_PATHS.final), paths: 1 })
    expect(atOffset(edited), '[test setup] the edit moves the run').not.toEqual(atOffset(WORKING))
    for (const [req] of lane.request.mock.calls) expect(req.params).toEqual(atOffset(WORKING))
    await settleAll('run')
    // The edit's provisional answer lands: no run is asked for it, and the rows on screen stay, marked as updating.
    view.rerender(
      shellOver(dateSnapshot(edited, dateAnswer(edited, { offsetYears: 5, track: 'lifestyle' }, 'provisional', 'k2')), lanes),
    )
    expect(lane.request).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText(copy.workbenchTableUpdating, { selector: '[data-cash-flows-updating]' })).toBeInTheDocument()
  })
})

describe('Shell — an account renamed (the account build’s review)', () => {
  it('the rows stand and the names beside them change: the same answer key asks no new run', async () => {
    const { lanes, lane, settleAll } = heldLanes()
    const view = renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    const heading = screen.getByRole('heading', { name: copy.workbenchSourcesHeading })
    const asked = lane.request.mock.calls.length
    expect(screen.queryByText(/Rainy day money/)).toBeNull()
    const renamed: ScenarioDraft = { ...DRAFT, enteredAccounts: DRAFT.enteredAccounts.map((a, i) => (i === 0 ? { ...a, name: 'Rainy day money' } : a)) }
    view.rerender(shellOver({ ...snapshotWith(finalAnswer()), draft: renamed, answer: { ...(finalAnswer() as object), draft: renamed } as ModelAnswer }, lanes))
    expect(heading).toBeInTheDocument()
    expect(screen.getAllByText(/Rainy day money/).length).toBeGreaterThan(0)
    expect(lane.request, 'a name is no engine input').toHaveBeenCalledTimes(asked)
  })
})

describe('Shell — the shell’s one live region speaks the new answer (U8 review: C12)', () => {
  it('when the pinned answer’s words change and nothing is being worked out again, the region says them', () => {
    const { lanes } = heldLanes()
    const view = renderRoom(snapshotWith(finalAnswer('k1')), lanes)
    const region = view.container.querySelector('main > [role="status"][aria-live="polite"]')!
    expect(region.textContent, 'the first answer is the shell’s own arrival, not news').toBe('')
    const borderline = {
      ...(finalAnswer('k2') as object),
      result: { headline: { outcomeState: 'borderline', xOfTen: { value: 5, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 }, distribution: {} },
    } as unknown as ModelAnswer
    view.rerender(
      shellOver(snapshotWith(borderline), lanes),
    )
    expect(region.textContent).toBe(pinnedLines(snapshotWith(borderline), BUILD_YEAR).lead)
    expect(region.textContent).toMatch(new RegExp(`^${copy.outcomeBorderline}:`))
  })
})

describe('Shell — the settle hook every harness waits on (plan 3.1)', () => {
  it('one `main.result` on every page, mirroring the store’s tier and refiguring flag through a provisional, a final and an edit’s re-figuring', () => {
    const { lanes } = heldLanes()
    const mains = () => document.querySelectorAll('main.result')
    const view = renderRoom(snapshotWith({ kind: 'pending' }), lanes)
    expect(mains()).toHaveLength(1)
    expect(mains()[0], 'nothing has committed: no tier').not.toHaveAttribute('data-answer-tier')
    view.rerender(shellOver(snapshotWith({ ...(finalAnswer() as object), tier: 'provisional' } as ModelAnswer), lanes))
    expect(mains()[0]).toHaveAttribute('data-answer-tier', 'provisional')
    expect(mains()[0]).not.toHaveAttribute('data-answer-refiguring')
    view.rerender(shellOver(snapshotWith(finalAnswer()), lanes))
    expect(mains()[0]).toHaveAttribute('data-answer-tier', 'final')
    expect(mains()[0]).not.toHaveAttribute('data-answer-refiguring')
    view.rerender(shellOver(snapshotWith(finalAnswer(), true), lanes))
    expect(mains()[0]).toHaveAttribute('data-answer-tier', 'final')
    expect(mains()[0]).toHaveAttribute('data-answer-refiguring')
    for (const page of ['probability', 'table', 'expenses'] as const) {
      showPage(page)
      expect(mains(), `${page}: exactly one main.result`).toHaveLength(1)
      expect(mains()[0]).toHaveAttribute('data-answer-refiguring')
    }
    // A Profile page prints no figure, so it carries no in-frame caveat: App's trailing disclaimer stays its one mount.
    // The legacy answer frame's layout class is the old page's alone.
    expect(mains()[0]).not.toHaveClass('result-page')
  })
})

describe('Shell — RC6: Retirement → Cash Flows', () => {
  it('a figured page: no interim banner, one in-frame R13 caveat (the trailing mount hidden), Summary and Accounts tabs', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'cash-flows')
    expect(screen.getByRole('heading', { level: 1, name: copy.shellPageCashFlows })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: copy.cashFlowsTabSummary })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: copy.cashFlowsTabAccounts })).toBeInTheDocument()
    // Income tax is a plain header, never a drill.
    expect(screen.queryByRole('button', { name: copy.workbenchColIncomeTax })).toBeNull()
    expect(screen.getByRole('columnheader', { name: copy.workbenchColIncomeTax })).toBeInTheDocument()
  })

  it('a drill and its breadcrumb round-trip: the underlined header opens its columns under "Summary / Planned distribution", and Summary goes back', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    const title = () => document.querySelector('[data-cash-flows-title]')!
    expect(title().textContent).toBe(copy.cashFlowsTabSummary)
    const before = screen.getAllByRole('columnheader').map((h) => h.textContent)
    // Every premium is on the Summary itself, so this couple's Expenses has nothing more to open.
    expect(screen.getByRole('columnheader', { name: copy.workbenchLineMedicare })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.cashFlowsGroupExpenses })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.cashFlowsGroupDistribution }))
    expect(title().textContent).toBe(`${copy.cashFlowsTabSummary}/${copy.cashFlowsGroupDistribution}`)
    expect(title()).toHaveFocus()
    expect(screen.getByRole('columnheader', { name: copy.workbenchPairRequired })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: copy.workbenchColIncomeTax })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.cashFlowsTabSummary }))
    expect(title().textContent).toBe(copy.cashFlowsTabSummary)
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(before)
  })

  it('the StaleBanner rides Cash Flows too, aged line included, beside the table’s row-one line, which names the build year and claims nothing about the balances (round 3 of the milestone-1 review)', async () => {
    for (const saved of [BUILD_YEAR, BUILD_YEAR + 1]) {
      const { lanes, settleAll } = heldLanes()
      render(
        <RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={lanes} wallCalendarYear={BUILD_YEAR + 2} stalenessNote agedBalancesYear={saved} />,
      )
      expect(screen.getByText(slots.staleAgedBalances(saved)), `saved ${saved}: no table yet, the banner says it`).toBeInTheDocument()
      await settleAll('run')
      expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'cash-flows')
      expect(screen.getByText(copy.stalenessHeroNote)).toBeInTheDocument()
      expect(screen.getByText(slots.workbenchAged(BUILD_YEAR))).toBeInTheDocument()
      expect(screen.getByText(slots.staleAgedBalances(saved)), `saved ${saved}: the banner keeps the balances’ own year`).toBeInTheDocument()
      expect(slots.workbenchAged(BUILD_YEAR), 'row one claims no balance date (a re-saver entered them later)').not.toMatch(/balance/i)
      cleanup()
    }
  })

  it('Download is off with no rows to save, yet keeps its place in the keyboard order (focus never drops to the page when the table goes busy)', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    const download = () => screen.getByRole('button', { name: copy.cashFlowsDownloadLabel })
    expect(download()).toHaveAttribute('aria-disabled', 'true')
    expect(download(), 'focusable while off').not.toHaveAttribute('disabled')
    await settleAll('run')
    expect(download()).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('the download hands the browser a CSV of the shown cells, built in the page (no request)', async () => {
    const { lanes, settleAll } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    await settleAll('run')
    const blobs: Blob[] = []
    const create = vi.fn((b: Blob) => {
      blobs.push(b)
      return 'blob:cash-flows'
    })
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: copy.cashFlowsDownloadLabel }))
    expect(click).toHaveBeenCalledTimes(1)
    const text = await blobs[0]!.text()
    const firstRow = [...document.querySelectorAll('table tbody tr')][0]!
    const cells = [...firstRow.querySelectorAll('th, td')].map((c) => c.textContent ?? '')
    // `Blob.text()` decodes with the mark stripped, so the mark is read off the bytes.
    expect([...new Uint8Array(await blobs[0]!.arrayBuffer()).slice(0, 3)], 'a byte-order mark first').toEqual([0xef, 0xbb, 0xbf])
    const csvRow = text.split('\r\n').find((l) => l.startsWith(cells[0]!))!
    // Split on the commas outside quotes (a figure's grouping commas sit inside them).
    const fields: string[] = ['']
    let quoted = false
    for (const ch of csvRow) {
      if (ch === '"') quoted = !quoted
      else if (ch === ',' && !quoted) fields.push('')
      else fields[fields.length - 1] += ch
    }
    expect(fields).toEqual(cells)
    click.mockRestore()
  })
})

describe('Shell — the phone menu (plan 3.1, "The phone shape")', () => {
  it('a tab left open over the turn of the year: Past Spending’s “This month” is the new one at the next press, with no reload', () => {
    const { lanes } = heldLanes()
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 23, 58) })
    try {
      render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'dashboard', page: 'past-spending' }} />)
      const now = () => document.querySelector('[data-past-month]')?.getAttribute('data-past-month')
      expect(now()).toBe('2026-12')
      vi.setSystemTime(new Date(2027, 0, 1, 0, 2))
      fireEvent.click(screen.getByRole('link', { name: copy.shellPageCashCushion }))
      fireEvent.click(screen.getByRole('link', { name: copy.shellPagePastSpending }))
      expect(now()).toBe('2027-01')
    } finally {
      vi.useRealTimers()
    }
  })

  it('opens every module and its pages, closes on a choice and moves the page', async () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    const button = screen.getByRole('button', { name: copy.shellMenuOpen })
    fireEvent.click(button)
    const sheet = await screen.findByRole('dialog', { name: copy.shellMenuTitle })
    const links = within(sheet).getAllByRole('link').map((a) => a.textContent)
    expect(links).toEqual([
      copy.shellPageSnapshot,
      copy.shellPageBalanceSheet,
      copy.shellPageCashCushion,
      copy.shellPagePastSpending,
      copy.shellPageAssetAllocation,
      copy.shellPageSingleStocks,
      copy.shellPageTaxAllocation,
      copy.shellPageAllocationPath,
      copy.shellPageHoldings,
      copy.shellPageAnalysis,
      copy.shellPageStressTest,
      copy.shellPageSocialSecurity,
      copy.shellPageHealthCare,
      copy.shellPageCashFlows,
      copy.shellPageTaxStrategies,
      copy.shellPageTaxEstimate,
      copy.shellPageEstateFlowchart,
      copy.shellPageNetWorth,
      copy.shellPageGoals,
      copy.shellPageIncome,
      copy.shellPageSavings,
      copy.shellPageExpenses,
      copy.shellPageFamily,
      copy.shellPageBlueprint,
      copy.shellPageNotes,
    ])
    expect(within(sheet).getByRole('heading', { name: copy.shellModuleDashboard })).toBeInTheDocument()
    expect(within(sheet).getByRole('heading', { name: copy.shellModuleRetirement })).toBeInTheDocument()
    expect(within(sheet).getByRole('heading', { name: copy.shellModuleProfile })).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: copy.shellPageCashFlows })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(within(sheet).getByRole('link', { name: copy.shellPageExpenses }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: copy.shellMenuTitle })).toBeNull())
    expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'profile-expenses')
    // Focus back on the button is read in a real browser (`e2e/rc-screens.spec.ts`'s phone arm): Base UI hands it back
    // after the sheet's exit, whose timing jsdom (no layout, no animations) does not keep, so a read here flakes
    // (insight 071: a real browser's teardown order is the authority).
  })
})

describe('Shell — RC4: the home’s new pages and the gear', () => {
  it('Retirement → Analysis → Probability: the page, its folder tabs, and its R13 caveat in frame (the trailing mount hidden)', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    showPage('probability')
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'probability')
    expect(screen.getByRole('heading', { level: 1, name: copy.analysisTitle })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: copy.probabilityTab })).toHaveAttribute('aria-selected', 'true')
    // The two halves: the alternative on the left, the plan on the right, each named.
    expect(main.querySelector('[data-half="alternative"]')).not.toBeNull()
    expect(main.querySelector('[data-half="compared"]')).not.toBeNull()
  })
  it('RC7: the Confidence tab is a route of the same page: its title over the fan, one R13 caveat, and no ACTION ITEMS handle', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    showPage('probability')
    fireEvent.click(screen.getByRole('tab', { name: copy.confidenceTab }))
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'confidence')
    expect(screen.getByRole('heading', { level: 1, name: copy.analysisTitle })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: copy.confidenceTab })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { level: 2, name: copy.confidenceChartTitle })).toBeInTheDocument()
    // The caveat closes the key-metric column, after the charts.
    expect(screen.queryByRole('button', { name: copy.trayHandle })).toBeNull()
    // And back: Probability's tab returns the halves.
    fireEvent.click(screen.getByRole('tab', { name: copy.probabilityTab }))
    expect(main).toHaveAttribute('data-shell-screen', 'probability')
    expect(main.querySelector('[data-half="compared"]')).not.toBeNull()
  })

  it('Retirement → Health Care (RC10): its own page with the in-frame caveat and no interim banner; Cost Analysis alone where the run carries no person’s figures', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    showPage('health')
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'health-care')
    expect(document.querySelectorAll('main')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: copy.shellPageHealthCare })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([copy.healthTabCost])
  })

  it('Investment (RC12): Asset Allocation with its two folder tabs, the cash line and the in-frame caveat; Tax Allocation lists a picked part’s accounts', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    const modules = screen.getAllByRole('navigation', { name: copy.shellModulesLabel })[0]!
    fireEvent.click(within(modules).getByRole('link', { name: copy.shellModuleInvestment }))
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'asset-allocation')
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([copy.assetTabSummary, copy.assetTabDetail])
    expect(main.querySelectorAll('[data-asset-row]')).toHaveLength(3)
    expect(screen.getByText(slots.cashGrows(cashReturnWords()))).toBeInTheDocument()
    // No what-if open: the words and the door, never a second donut.
    expect(screen.getByText(copy.assetNoWhatIfOpen)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: copy.assetTryMix })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: copy.assetTabDetail }))
    expect(main.querySelectorAll('[data-asset-detail-row]')).toHaveLength(3)
    expect(screen.getByText(slots.cashGrows(cashReturnWords()))).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('navigation', { name: copy.shellPagesLabel })).getByRole('link', { name: copy.shellPageTaxAllocation }))
    expect(main).toHaveAttribute('data-shell-screen', 'tax-allocation')
    const part = main.querySelector<HTMLButtonElement>('[data-taxalloc-part="pretax"]')!
    expect(part).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(part)
    expect(part).toHaveAttribute('aria-pressed', 'true')
    expect(main.querySelectorAll('[data-taxalloc-account]')).toHaveLength(1)
  })

  it('Tax → Tax Strategies (RC8): its own page with the in-frame caveat and no interim banner; five folder tabs on the retired route (gap 6’s U8 added Calibration after Summary), the empty state with Find', () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    showPage('strategies')
    const main = document.querySelector('main.result')!
    expect(main).toHaveAttribute('data-shell-screen', 'tax-strategies')
    expect(document.querySelectorAll('main')).toHaveLength(1)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([copy.taxStratTabStrategies, copy.taxStratTabSummary, copy.taxStratTabCalibration, copy.taxStratTabComparison, copy.taxStratTabDetails])
    expect(screen.getByRole('button', { name: copy.taxStratFind })).toBeInTheDocument()
    expect(document.querySelector('main.result .result-page')).toBeNull()
  })

  it('the gear opens Settings (RC18; the assumption panel before it), with no sub-nav of a module beneath it', async () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    expect(await screen.findByRole('heading', { name: copy.settingsTitle, level: 1 })).toBeInTheDocument()
    expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'settings')
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([copy.settingsTabMethodology, copy.settingsTabReturns, copy.settingsTabTax, copy.settingsTabHealth, copy.settingsTabOther])
  })

  it('Settings prints this year’s share only while the answer shown is current: while it refigures after a Save, the share is the answer before it, so the no-figure words stand (U11’s H1)', async () => {
    const { lanes, settleAll } = heldLanes()
    const styled: ScenarioDraft = { ...DRAFT, spendingStyle: guardrailsAtDefaults() }
    const view = renderRoom({ ...snapshotWith(finalAnswer()), draft: styled }, lanes)
    await settleAll('run')
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    await screen.findByRole('heading', { name: copy.settingsTitle, level: 1 })
    const ruleText = () => document.querySelector<HTMLElement>('[data-assumption-seat="spending-rule"]')!.textContent!
    expect(ruleText(), '[test setup] the steady rows landed: the share prints').toMatch(/This year your plan draws about \d+\.\d%\./)
    view.rerender(shellOver({ ...snapshotWith(finalAnswer(), true), draft: styled }, lanes))
    expect(ruleText()).not.toContain('This year your plan draws')
    expect(ruleText()).toContain('Guardrails starts from the share of your savings you draw in your plan’s first year.')
    // The new answer lands (no longer refiguring) on the same rows: the share prints again.
    view.rerender(shellOver({ ...snapshotWith(finalAnswer()), draft: styled }, lanes))
    expect(ruleText()).toMatch(/This year your plan draws about \d+\.\d%\./)
  })

  it.each([
    ['a home sale that owes tax', { soldForReal: 1_000_000 }, false],
    ['a home sale whose gain is all left out', { soldForReal: 600_000 }, true],
  ] as const)('this year’s share, in a year with %s: printed only where it is the share Guardrails starts from', async (_name, over, prints) => {
    const { lanes, settleAll } = heldLanes()
    const home = { id: 'home', kind: 'homeSale', name: 'Home', year: DRAFT.startCalendarYear, amountReal: 200_000, paidDollars: 200_000, mainHome: true, ...over } as const
    const styled: ScenarioDraft = { ...DRAFT, oneTimeInflows: [home], spendingStyle: guardrailsAtDefaults() }
    renderRoom({ ...snapshotWith({ ...finalAnswer(), draft: styled } as ModelAnswer), draft: styled }, lanes)
    await settleAll('run')
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    await screen.findByRole('heading', { name: copy.settingsTitle, level: 1 })
    const text = document.querySelector<HTMLElement>('[data-assumption-seat="spending-rule"]')!.textContent!
    expect(/This year your plan draws about \d+\.\d%\./.test(text)).toBe(prints)
    expect(text.includes('It leaves out what your home’s sale does to that year’s bills.')).toBe(!prints)
  })

  it('Settings’ W row opens the working-years drawer over Settings, and the survivor’s share opens Retirement expenses (RC18)', async () => {
    const { lanes } = heldLanes()
    renderRoom({ ...snapshotWith(finalAnswer()), draft: DEV_SEEDS.datecoststale }, lanes)
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    await screen.findByRole('heading', { name: copy.settingsTitle, level: 1 })
    const wRow = document.querySelector<HTMLElement>('[data-assumption-seat="working-year-cost"]')!
    fireEvent.click(within(wRow).getByRole('button', { name: copy.settingsWorkingCostDoor }))
    const w = await screen.findByRole('dialog', { name: copy.profileWorkingCostName })
    expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'settings')
    fireEvent.click(within(w).getByRole('button', { name: copy.profileDrawerCancel }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const survivor = document.querySelector<HTMLElement>('[data-assumption-seat="survivor-ratio"]')!
    fireEvent.click(within(survivor).getByRole('button', { name: copy.settingsSurvivorRatioDoor }))
    expect(await screen.findByRole('dialog', { name: copy.profileKindLiving })).toBeInTheDocument()
    expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'settings')
  })

  it('“Today’s dollars” on Analysis opens the Display drawer; a Save holds its choices for the session, Cancel drops them (RC18)', async () => {
    const { lanes } = heldLanes()
    renderRoom(snapshotWith(finalAnswer()), lanes)
    showPage('probability')
    const openIt = async () => {
      fireEvent.click(screen.getByRole('button', { name: copy.displayDoorLabel }))
      return screen.findByRole('dialog', { name: copy.displayTitle })
    }
    let drawer = await openIt()
    fireEvent.click(within(drawer).getByRole('switch', { name: copy.displayYears }))
    fireEvent.click(within(drawer).getByRole('button', { name: copy.profileDrawerSave }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // A page move keeps it: the shell holds the choices, not the page.
    showPage('table')
    drawer = await openIt()
    expect(within(drawer).getByRole('switch', { name: copy.displayYears })).toBeChecked()
    fireEvent.click(within(drawer).getByRole('switch', { name: copy.displayYears }))
    fireEvent.click(within(drawer).getByRole('button', { name: copy.profileDrawerCancel }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    drawer = await openIt()
    expect(within(drawer).getByRole('switch', { name: copy.displayYears }), 'Cancel dropped the moved switch').toBeChecked()
  })
})

describe('Shell — a working plan whose spending style puts its date elsewhere: the shell hands each page the year and the style', () => {
  const styledRoom = (answer: ModelAnswer, route: Route) => {
    if (answer.kind !== 'date') throw new Error('[test setup] a date answer')
    const held = heldLanes()
    const { container } = render(<RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(answer.draft, answer)} lanes={held.lanes} wallCalendarYear={BUILD_YEAR} initialRoute={route} />)
    return { ...held, text: () => container.textContent ?? '' }
  }

  it('Cash Flows and Comparisons, off the plan’s own run', async () => {
    const table = styledRoom(STYLED_WORKING.sooner.answer, { module: 'retirement', page: 'cash-flows' })
    await table.settleAll('run')
    expect(table.text()).toContain('In this table, you stop working in 2035, the date without your Guardrails.')
    cleanup()
    const cmp = styledRoom(STYLED_WORKING.sooner.answer, { module: 'retirement', page: 'analysis', tab: 'comparisons' })
    await cmp.settleAll('run')
    // The bold figure names its stop year beside its basis (the U11 cold read, D2).
    expect(cmp.text()).toContain('These figures are with spending as entered and you stopping work in 2035. Your plan holds about $')
    expect(cmp.text()).toContain('This chart shows your plan with spending as entered, without Guardrails, with you stopping work in 2035.')
  })

  it('Stress Test, read with the style: the answer’s own stop year, the table under the chart, and the drops offered by that year', async () => {
    const STRESS = { module: 'retirement', page: 'stress-test' } as const
    const sooner = styledRoom(STYLED_WORKING.sooner.answer, STRESS)
    expect(sooner.text()).toContain('Every bar shows your odds if you stop in 2033, the year your answer uses.')
    expect(sooner.text()).toContain('so you can compare each one with your plan. Every bar uses your Guardrails.')
    expect(sooner.text()).not.toMatch(/2035|No bar here|without your Guardrails|Every figure on this page/)
    const row = () => [...document.querySelectorAll('[data-stress-row="baseline"] td, [data-stress-row="baseline"] dd')].map((c) => c.textContent)
    expect(row()).toEqual(['9 of 10', '8 of 10', 'About 83 of 100 futures have a year below your plan. 26 of them fall to your Essential lines, the middle one for 11 years.'])
    cleanup()
    // `date65` at an 8% start: 2026 as entered, the plan's first year, and 2032 with the style, so the drop at the stop has a year.
    const later = styledRoom(STYLED_WORKING.later.answer, STRESS)
    expect(later.text()).toContain('Every bar shows your odds if you stop in 2032, the year your answer uses.')
    fireEvent.click(screen.getByRole('button', { name: copy.trayHandle }))
    expect(later.text()).not.toContain('puts that in the year your plan starts')
    cleanup()
    // The style not read: the page stays as entered and says so.
    const unread = styledRoom(STYLED_ENTERED.dateFailed.answer, STRESS)
    expect(unread.text()).toContain('without Guardrails')
    expect(document.querySelector('[data-stress-table]')).toBeNull()
    cleanup()
    const plain = styledRoom(UNSTYLED.working, STRESS)
    expect(plain.text()).toContain('Every bar shows your odds if you stop in 2035, the year your answer uses.')
    expect(plain.text()).toContain('so you can compare each one with your plan.')
  })

  it('Snapshot’s dials, Health Care and Goals’ stop tile, where the answer reads the style: the style’s own rows and words at 2033, with its price, never the date as entered', async () => {
    const answer = STYLED_WORKING.sooner.answer
    if (answer.kind !== 'date') throw new Error('[test setup] a date answer')
    const PRICE = 'The cost is less spending: the middle future spends 86% of your plan when Alex is 90. About 26 of 100 futures fall to your Essential lines, the middle one for 11 years.'
    const room = (route: Route) => {
      const table = heldLanes()
      const rule = heldLanes()
      const { container } = render(
        <RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(answer.draft, answer)} lanes={table.lanes} ruleLanes={rule.lanes} wallCalendarYear={BUILD_YEAR} initialRoute={route} />,
      )
      return { table, rule, text: () => container.textContent ?? '' }
    }
    // Snapshot: before the style's rows land, the dials wait; then the withdrawal rate is the style's 6.1%, named for 2033.
    const snap = room({ module: 'dashboard', page: 'snapshot' })
    await snap.table.settleAll('run')
    expect(snap.text()).toContain(copy.snapshotStatWaiting)
    expect(snap.text(), 'never the table’s 2.8% at 2035').not.toContain('~2.8%')
    await snap.rule.settleAll('run')
    expect(snap.text()).toContain('~6.1%')
    expect(snap.text()).toContain(slots.snapshotStatRateYearLabel({ year: 2033 }, 'Guardrails'))
    expect(snap.text()).toContain(slots.snapshotStatTaxYearLabel({ year: 2033 }, 'Guardrails'))
    expect(snap.text(), 'S13: no line on the page’s figures').not.toContain('Every other figure on this page')
    cleanup()
    // Health Care: the style's rows, its own stop line with the price, and no page line.
    const health = room({ module: 'retirement', page: 'health-care' })
    await health.table.settleAll('run')
    await health.rule.settleAll('run')
    expect(health.text()).toContain(`On this page, you stop working in 2033, which is your date with Guardrails. ${PRICE}`)
    expect(health.text()).not.toContain('which is your date.')
    expect(health.text()).not.toContain('Every figure on this page')
    cleanup()
    // Goals: the tile at 2033 with the style's odds after its name, then its price once, and no page line.
    const goals = room({ module: 'profile', page: 'blueprint' })
    fireEvent.click(screen.getByRole('tab', { name: copy.shellPageGoals }))
    const tiles = [...document.querySelectorAll('[data-profile-card^="retirement-"]')].map((t) => t.textContent ?? '')
    expect(tiles.filter((t) => t.includes('around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2035.'))).toHaveLength(2)
    expect(tiles.filter((t) => t.includes(PRICE))).toHaveLength(1)
    expect(goals.text()).not.toContain('Every figure on this page')
  })

  /** Health Care's stop line, off the style's lane: the year the lane's rows stop at and the words beside it. */
  const healthStop = (rule: string, year: number, price: string | null) => {
    const line = slots.healthStopsStyle({ year: year }, rule)
    return price === null ? line : `${line} ${price}`
  }

  it(
    'Health Care, while an edit’s provisional answer is worked out to its final: the faded rows the last answer left keep that answer’s year AND its price, never the new answer’s price beside the old year',
    async () => {
      // `dateguardrails` final: the style's lane stops in 2033.
      const before = STYLED_WORKING.sooner.answer
      if (before.kind !== 'date') throw new Error('[test setup] a date answer')
      const priceBefore = workingPrice(hostReadingFor(before))
      expect(priceBefore, '[test setup] 2033 owes a price').not.toBeNull()
      // Then Travel from $14,000 to $22,000, and that edit's real provisional search (the store commits it with nothing
      // being figured again: its inputs are the newest).
      const travel = before.draft.budget!.find((l) => l.category === 'travel')!
      expect(travel.annualAmountReal, '[test setup] the shipped Travel line').toBe(14_000)
      const edited: ScenarioDraft = {
        ...before.draft,
        annualSpendingReal: before.draft.annualSpendingReal! + 22_000 - travel.annualAmountReal,
        budget: before.draft.budget!.map((l) => (l === travel ? { ...l, annualAmountReal: 22_000 } : l)),
      }
      const outcome = await runDateSearch(buildDateInput(edited)!, edited.seed!, { tier: 'provisional' })
      const after = { kind: 'date', tier: 'provisional', draft: edited, inputKey: 'k2', outcome } as ModelAnswer
      const reading = hostReadingFor(after)
      if (reading.kind !== 'working') throw new Error('[test setup] the edit’s answer reads the style')
      expect(BUILD_YEAR + reading.stop.offsetYears, '[test setup] its date moves to 2035').toBe(2035)
      const priceAfter = workingPrice(reading)
      expect(priceAfter, '[test setup] its price is not 2033’s').not.toBe(priceBefore)

      const table = heldLanes()
      const rule = heldLanes()
      const health = (answer: ModelAnswer) => (
        <RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(answer.kind === 'date' ? answer.draft : DRAFT, answer)} lanes={table.lanes} ruleLanes={rule.lanes} wallCalendarYear={BUILD_YEAR} />
      )
      const view = render(health(before))
      showPage('health')
      await table.settleAll('run')
      await rule.settleAll('run')
      // The page's own body, never the pinned answer above it (which says the new answer's date and price, as it should).
      const text = () => document.querySelector('[data-health-route]')?.textContent ?? ''
      expect(text()).toContain(healthStop('Guardrails', 2033, priceBefore))
      // The provisional answer lands: no lane is asked for it (no run until the final), and 2033's rows stay, faded, with
      // 2033's own words.
      view.rerender(health(after))
      expect(document.querySelector('[data-health-charts]'), 'the rows stay').not.toBeNull()
      expect(text()).toContain(healthStop('Guardrails', 2033, priceBefore))
      expect(text()).not.toContain(priceAfter!)
    },
    240_000,
  )

  it('Health Care over a lane asked under an answer not read with the style (unread, or on the essentials): it waits for the new answer’s own lane, and never calls that lane’s year your date with its price', async () => {
    const DETAILS = { module: 'retirement', page: 'analysis', tab: 'retirement-details' } as const
    for (const f of [STYLED_ENTERED.dateFailed, STYLED_ENTERED.essentials]) {
      const asked = f.answer
      if (asked.kind !== 'date') throw new Error('[test setup] a date answer')
      expect(hostReadingFor(asked).kind, `${f.name}: [test setup] not read with the style`).toBe('entered')
      // The read answer, committed after it (its own key), its lane asked and not yet landed.
      const read = { ...STYLED_WORKING.sooner.answer, inputKey: 'k2' } as ModelAnswer
      if (read.kind !== 'date') throw new Error('[test setup] a date answer')
      const table = heldLanes()
      const rule = heldLanes()
      const room = (answer: ModelAnswer, draft: ScenarioDraft) => (
        <RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(draft, answer)} lanes={table.lanes} ruleLanes={rule.lanes} wallCalendarYear={BUILD_YEAR} initialRoute={DETAILS} />
      )
      // Retirement Details asks the lane on any answer: here at the year the answer stops at without the style.
      const view = render(room(asked, asked.draft))
      expect(rule.lane.request, `${f.name}: [test setup] Retirement Details asked the lane`).toHaveBeenCalled()
      await table.settleAll('run')
      await rule.settleAll('run')
      view.rerender(room(read, read.draft))
      showPage('health')
      await table.settleAll('run')
      expect(document.querySelector('[data-health-page="words"]'), `${f.name}: the waiting words`).toHaveTextContent(copy.healthRowsWaiting)
      expect(document.querySelector('[data-health-route]'), `${f.name}: no rows, and no stop line`).toBeNull()
      // Its own lane lands: its own year and its own words.
      await rule.settleAll('run')
      expect(document.querySelector('[data-health-route]')?.textContent, f.name).toContain(healthStop('Guardrails', 2033, workingPrice(hostReadingFor(read))))
      cleanup()
    }
  })

  it('the downloaded file beside a stop-year what-if: your plan’s line names 2033 and ends with the price the pinned answer carries (S22)', async () => {
    const recorded = STYLED_WORKING.sooner.answer
    if (recorded.kind !== 'date' || recorded.outcome.kind !== 'dates') throw new Error('[test setup] a date answer')
    // On the live draft's seed, as every committed answer is (a what-if on other futures is refused by name).
    const answer = { ...recorded, outcome: { ...recorded.outcome, seed: recorded.draft.seed! } }
    const price = workingPrice(hostReadingFor(answer))
    expect(price, '[test setup] 2033 owes a price').not.toBeNull()
    const KEPT: KeptWhatIfV6 = { id: 'kept-2034', name: 'Stop in 2034', levers: [{ kind: 'stop-year', calendarYear: 2034 }] }
    const table = heldLanes()
    const pair = heldLanes()
    const slot = heldLanes()
    // The what-if's count (its ring), which the file never reads: answered at once.
    const many = {
      request: vi.fn(async (req: EngineRunRequest): Promise<LaneResult<SimulationResult>> => ({
        kind: 'ok',
        value: { headline: { outcomeState: 'on-track', xOfTen: { value: 9, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 }, seed: req.seed, distribution: { survivalFraction: 0.9 } } as unknown as SimulationResult,
      })),
    }
    render(
      <RoutedShell
        save={{ kind: 'none' }}
        snapshot={dateSnapshot({ ...answer.draft, keptWhatIfs: [KEPT] }, answer)}
        lanes={table.lanes}
        pairLanes={pair.lanes}
        ruleLanes={heldLanes().lanes}
        whatIfLanes={{ many, steady: slot.lane, rough: slot.lane }}
        resumeKept={KEPT.id}
        wallCalendarYear={BUILD_YEAR}
      />,
    )
    await table.settleAll('run')
    const user = userEvent.setup()
    await user.click(screen.getByRole('combobox', { name: copy.cashFlowsPlanLabel }))
    await user.click(await screen.findByRole('option', { name: copy.cashFlowsPickPaired }))
    await slot.settleAll('run')
    await pair.settleAll('run')
    const download = () => screen.getByRole('button', { name: copy.cashFlowsDownloadLabel })
    await waitFor(() => expect(download()).not.toHaveAttribute('aria-disabled', 'true'))
    const blobs: Blob[] = []
    Object.assign(URL, { createObjectURL: vi.fn((b: Blob) => (blobs.push(b), 'blob:cash-flows')), revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    fireEvent.click(download())
    const lines = (await blobs[0]!.text()).split('\r\n').map((l) => l.replace(/^"|"$/g, ''))
    click.mockRestore()
    const plan = lines.filter((l) => l.startsWith(`${copy.workbenchRailPlanLabel}: you stop working in`))
    expect(plan, 'one line for your plan, at the year its rings read').toHaveLength(1)
    expect(plan[0]).toContain('you stop working in 2033')
    expect(plan[0]!.endsWith(` ${price}`), `the plan’s line: ${plan[0]}`).toBe(true)
    expect(lines.some((l) => l.includes('you stop working in 2034, the year this what-if sets')), 'the what-if’s own line').toBe(true)
  })
})

describe('Shell — the pages with no table speak their own words (milestone 2’s fix round)', () => {
  const SS = { module: 'retirement', page: 'social-security' } as const
  const STRESS = { module: 'retirement', page: 'stress-test' } as const
  const pageWords = (screenId: string) => document.querySelector(screenId === 'social-security' ? '[data-claims-page="words"]' : '[data-stress-page="words"]')

  it('a plan missing a fact: Social Security, Stress Test, Health Care and Calibration name what is missing (the pinned answer words), each name a door to its drawer; a read-only tab keeps plain words', async () => {
    const draft = { ...DRAFT, people: [{ ...DRAFT.people[0]!, currentAge: undefined }, DRAFT.people[1]!] } as unknown as ScenarioDraft
    const snap: MemoryModelSnapshot = { ...snapshotWith({ kind: 'inputs-incomplete' }), draft }
    const pinned = pinnedLines(snap, BUILD_YEAR)
    expect(pinned.second, 'the fixture names a missing fact').toBeDefined()
    const user = userEvent.setup()
    for (const [route, hook, tab] of [
      [SS, '[data-claims-page="words"]'],
      [STRESS, '[data-stress-page="words"]'],
      [{ module: 'retirement', page: 'health-care' }, '[data-health-page="words"]'],
      [{ module: 'tax', page: 'strategies' }, '[data-calibration-words]', copy.taxStratTabCalibration],
      [{ module: 'tax', page: 'estimate' }, '[data-tax-estimate-words]'],
    ] as const) {
      for (const readOnly of [false, true]) {
        render(<RoutedShell save={{ kind: 'none' }} snapshot={snap} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={route} readOnly={readOnly} />)
        if (tab !== undefined) await user.click(screen.getByRole('tab', { name: tab }))
        const words = document.querySelector<HTMLElement>(hook)!
        // The plain line's own sentence, the lead in its own paragraph.
        expect(words.textContent, hook).toBe(`${pinned.lead}${pinned.second!}`)
        expect(words.textContent ?? '').not.toMatch(/table/i)
        const doors = within(words).queryAllByRole('button')
        if (readOnly) {
          expect(doors, `${hook}: a read-only tab opens no drawer`).toHaveLength(0)
        } else {
          expect(doors[0], hook).toHaveAccessibleName(copy.birthYearLabel)
          await user.click(doors[0]!)
          expect(await screen.findByRole('dialog'), `${hook}: the fact's drawer opens over the page`).toBeInTheDocument()
        }
        cleanup()
      }
    }
  })

  it('Tax Strategies’ held Find on a plan missing a fact: the name under Find opens its drawer over the page (the shell’s wiring)', async () => {
    const draft = { ...DRAFT, people: [{ ...DRAFT.people[0]!, currentAge: undefined }, DRAFT.people[1]!] } as unknown as ScenarioDraft
    const snap: MemoryModelSnapshot = { ...snapshotWith({ kind: 'inputs-incomplete' }), draft }
    const user = userEvent.setup()
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snap} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'tax', page: 'strategies' }} />)
    await user.click(screen.getByRole('radio', { name: new RegExp(copy.goalPayLessTaxLabel) }))
    const held = document.querySelector<HTMLElement>('[data-find-held="answer"]')!
    await user.click(within(held).getByRole('button', { name: copy.birthYearLabel }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('Tax Strategies → Calibration with no committed answer (U11): a failed answer points to Try again, nothing figured yet never says "Working out"', async () => {
    const TAX = { module: 'tax', page: 'strategies' } as const
    const user = userEvent.setup()
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith({ kind: 'compute-error' } as unknown as ModelAnswer)} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={TAX} />)
    await user.click(screen.getByRole('tab', { name: copy.taxStratTabCalibration }))
    expect(document.querySelector('[data-calibration-words]')).toHaveTextContent(copy.pageWordsAnswerError)
    cleanup()
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith({ kind: 'idle' })} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={TAX} />)
    await user.click(screen.getByRole('tab', { name: copy.taxStratTabCalibration }))
    expect(document.querySelector('[data-calibration-words]')?.textContent).not.toBe(copy.calibrationWaiting)
  })

  it('a failed answer: the page points to Analysis’s Try again with no table named; nothing being worked out never says the page fills in', () => {
    const { lanes } = heldLanes()
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith({ kind: 'compute-error' } as unknown as ModelAnswer)} lanes={lanes} wallCalendarYear={BUILD_YEAR} initialRoute={STRESS} />)
    expect(pageWords('stress-test')).toHaveTextContent(copy.pageWordsAnswerError)
    expect(copy.pageWordsAnswerError).not.toMatch(/table/i)
    cleanup()
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith({ kind: 'idle' })} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={SS} />)
    expect(pageWords('social-security')?.textContent).not.toBe(copy.claimsWaiting)
  })

  it('Health Care on a committed date answer whose run is withheld (an input failure): the pinned words, never Cash Flows’ table words', () => {
    const answer = { ...(dateAnswer(WORKING, undefined) as object), outcome: { kind: 'input-failure' } } as unknown as ModelAnswer
    const snap = dateSnapshot(WORKING, answer)
    expect(tableRunFor(answer), '[test setup] the run is withheld').toMatchObject({ kind: 'withheld' })
    const pinned = pinnedLines(snap, BUILD_YEAR)
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snap} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'retirement', page: 'health-care' }} />)
    const words = document.querySelector('[data-health-page="words"]')
    expect(words).toHaveTextContent(pinned.second !== undefined ? `${pinned.lead} ${pinned.second}` : pinned.lead)
    expect(words?.textContent ?? '').not.toMatch(/table/i)
  })

  it('Health Care on a date with its own health readings: that date’s futures draw at once, before any steady row lands (the finish plan’s step 6)', () => {
    const years = Array.from({ length: 6 }, (_, i) => ({
      yearsFromNow: i + 1, acaNetPremiumP50: 0, medicareBaseP50: i < 3 ? 0 : 5_000, irmaaSurchargeP50: 0, medicareExtrasP50: 0, medicareEnrolledP50: i < 3 ? 0 : 2, acaMagiP50: 0,
      irmaaMagiP50: 0, ssBenefitP50: 0, taxPaidP50: 0, conversionP50: 0, overCliffFraction: 0, acaPricedFraction: 0, cohortFraction: 1,
    }))
    const base = dateAnswer(WORKING, { offsetYears: 3, track: 'lifestyle' }) as Extract<ModelAnswer, { kind: 'date' }>
    const atDate = { offsetYears: 3, track: 'lifestyle', depletionYears: [-1, -1], health: { readout: { byYear: years }, lifetimeNetPremiumReal: [0, 0], lifetimeMedicareCostReal: [90_000, 90_000] } }
    const answer = { ...base, outcome: { ...base.outcome, atDate } } as unknown as ModelAnswer
    render(<RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(WORKING, answer)} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'retirement', page: 'health-care' }} />)
    expect(document.querySelector('[data-health-route="date"]')).not.toBeNull()
    expect(document.querySelector('[data-health-hero]')).toHaveTextContent(slots.healthFigure('90,000'))
    expect(document.querySelector('[data-health-footnote]')).toHaveTextContent(slots.healthStopsIn({ year: WORKING.startCalendarYear + 3 }))
    expect(screen.queryByText(copy.answerProvisionalTag), 'the final answer carries no tag').toBeNull()
    cleanup()
    // The same answer at the provisional tier: the final one can move the date, so the page says it is not settled.
    render(<RoutedShell save={{ kind: 'none' }} snapshot={dateSnapshot(WORKING, { ...answer, tier: 'provisional' } as ModelAnswer)} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'retirement', page: 'health-care' }} />)
    expect(document.querySelector('[data-health-route="date"] [role="status"]')).toHaveTextContent(copy.answerProvisionalTag)
  })

  it('Health Care on an indeterminate answer: the ring’s "not enough to count yet", never "your plan prices no health premiums"', () => {
    const answer = { ...(finalAnswer() as object), result: { headline: { outcomeState: 'indeterminate', xOfTen: { value: 0, marginToEdge: 0 }, stateMarginToEdge: 0 }, distribution: {} } } as unknown as ModelAnswer
    render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(answer)} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'retirement', page: 'health-care' }} />)
    expect(document.querySelector('[data-health-page="words"]')).toHaveTextContent(copy.snapshotRingNoReading)
    expect(screen.queryByText(copy.healthNone)).toBeNull()
  })

  it('Stress Test on a retired plan with no yearly ledger (Social Security alone): the page says why, never a stress that "couldn’t run on the same futures"', () => {
    const ssOnly: ScenarioDraft = { ...DRAFT, enteredAccounts: [], incomeStreams: [] }
    const answer = { ...(finalAnswer() as object), draft: ssOnly } as unknown as ModelAnswer
    expect(tableRunFor(answer), '[test setup] no ledger').toEqual({ kind: 'withheld', reason: 'no-ledger' })
    render(<RoutedShell save={{ kind: 'none' }} snapshot={{ ...snapshotWith(answer), draft: ssOnly }} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={STRESS} />)
    expect(pageWords('stress-test')).toHaveTextContent(copy.pageWordsWithheldNoLedger)
  })

  // The balances drawer moves the plan and its kept what-ifs at once; the answer follows a few seconds later (as the tray's
  // own arm, `ActionItemsTray.test.tsx`).
  it('Stress Test on a kept what-if, the plan just moved to a later year: it waits for the moved plan’s answer, never the moved levers on last year’s plan', async () => {
    const user = userEvent.setup()
    const kept: KeptWhatIfV6 = { id: 'k', name: 'Convert', levers: [{ kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 2, years: 3 } } }] }
    const plan: ScenarioDraft = { ...DRAFT, keptWhatIfs: [kept] }
    const moved = movedToYear(plan, BUILD_YEAR + 1, 'drawer')
    const shell = (draft: ScenarioDraft, inputKey: string) => (
      <RoutedShell
        save={{ kind: 'none' }}
        snapshot={{ ...snapshotWith({ ...(finalAnswer(inputKey) as object), draft } as unknown as ModelAnswer), draft: moved }}
        lanes={heldLanes().lanes}
        wallCalendarYear={BUILD_YEAR + 1}
        initialRoute={STRESS}
      />
    )
    const view = render(shell(plan, 'before'))
    await user.click(screen.getByRole('combobox', { name: copy.stressPlanLabel }))
    await user.click(await screen.findByRole('option', { name: 'Convert' }))
    expect(pageWords('stress-test')).toHaveTextContent(copy.stressWaiting)
    view.rerender(shell(moved, 'after'))
    expect(document.querySelector('[data-stress-page]'), '[non-vacuity] the page is still drawn').not.toBeNull()
    expect(pageWords('stress-test')?.textContent ?? '', 'the moved plan’s answer: the what-if runs').not.toContain(copy.stressWaiting)
  })

  it('the StaleBanner rides Social Security, Stress Test, Tax Strategies and Health Care, which print figures run from the saved balances; one in-frame R13 caveat still', () => {
    // Tax Strategies and Health Care since milestone 2's review, round 3: an aged plan's Find printed its strategies, and
    // Health Care its lifetime costs, with no aged line there.
    const TAX_STRATEGIES = { module: 'tax', page: 'strategies' } as const
    const HEALTH = { module: 'retirement', page: 'health-care' } as const
    for (const route of [SS, STRESS, TAX_STRATEGIES, { module: 'tax', page: 'estimate' } as const, HEALTH]) {
      const { lanes } = heldLanes()
      render(<RoutedShell save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={lanes} wallCalendarYear={BUILD_YEAR + 2} stalenessNote agedBalancesYear={BUILD_YEAR} initialRoute={route} />)
      expect(screen.getByText(copy.stalenessHeroNote)).toBeInTheDocument()
      expect(screen.getByText(slots.staleAgedBalances(BUILD_YEAR))).toBeInTheDocument()
      cleanup()
    }
  })

  it('the aged line’s door opens the balances drawer over the page, and so does the shell asked to open it as it mounts (the gate’s Update), once', async () => {
    const { model } = profileStore(DEV_SEEDS.retired)
    render(<RoutedShell model={model} save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR + 2} agedBalancesYear={BUILD_YEAR} initialRoute={SS} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.bandPremiseReconfirmCta }))
    expect(within(screen.getByRole('dialog')).getAllByLabelText(copy.balancesBoxBalance).length).toBeGreaterThan(0)
    cleanup()
    // A read-only tab states the line with no door.
    render(<RoutedShell model={model} save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR + 2} agedBalancesYear={BUILD_YEAR} initialRoute={SS} readOnly />)
    expect(screen.getByText(slots.staleAgedBalances(BUILD_YEAR))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.bandPremiseReconfirmCta })).toBeNull()
    cleanup()
    const onBalancesOpened = vi.fn()
    render(
      <RoutedShell model={model} save={{ kind: 'none' }} snapshot={snapshotWith(finalAnswer())} lanes={heldLanes().lanes} wallCalendarYear={BUILD_YEAR} initialRoute={{ module: 'profile', page: 'net-worth' }} balancesOpen onBalancesOpened={onBalancesOpened} />,
    )
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getAllByLabelText(copy.balancesBoxBalance).length).toBeGreaterThan(0)
    expect(document.querySelector('main.result')).toHaveAttribute('data-shell-screen', 'profile-net-worth')
    expect(onBalancesOpened).toHaveBeenCalledTimes(1)
    // Closed, focus lands on the page's heading: the gate's button went with the gate.
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerCancel }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
  })

  it('Blueprint’s Goals tab prints the crowned date with the StaleBanner’s lines; its Net Worth tab, which prints no answer, carries none (the review’s E3)', () => {
    const working = DEV_SEEDS.date
    const track = { kind: 'confirmed-date', offsetYears: 4, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.92, marginAboveBar: 0.05 }, nonMonotoneOffsets: [], curve: [] }
    const answer = {
      kind: 'date',
      tier: 'final',
      draft: working,
      inputKey: 'k',
      outcome: { kind: 'dates', tier: 'final', floor: track, lifestyle: track, windowTopYears: 15, seed: 1 },
    } as unknown as ModelAnswer
    const BLUEPRINT = { module: 'profile', page: 'blueprint' } as const
    render(
      <RoutedShell
        save={{ kind: 'none' }}
        snapshot={{ ...snapshotWith(answer), draft: working }}
        lanes={heldLanes().lanes}
        wallCalendarYear={BUILD_YEAR + 2}
        stalenessNote
        agedBalancesYear={BUILD_YEAR}
        initialRoute={BLUEPRINT}
      />,
    )
    expect(document.querySelector('[data-blueprint-tab]')).toHaveAttribute('data-blueprint-tab', 'net-worth')
    expect(screen.queryByText(copy.stalenessHeroNote), 'no answer on Net Worth: no banner').toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: copy.shellPageGoals }))
    expect(document.querySelector('[data-blueprint-tab]')).toHaveAttribute('data-blueprint-tab', 'goals')
    expect(document.querySelector('[data-bp-tile] svg.lucide-crown'), '[test setup] the crown renders').not.toBeNull()
    expect(screen.getByText(copy.stalenessHeroNote)).toBeInTheDocument()
    expect(screen.getByText(slots.staleAgedBalances(BUILD_YEAR))).toBeInTheDocument()
    // Milestone 3's review, round 2: inside the panel, below the folder tabs, so a tab switch never moves the tabs.
    const banner = document.querySelector('[data-stale-banner]')!
    const tabs = screen.getByRole('tablist', { name: copy.blueprintTabsLabel })
    expect(document.querySelector('[data-screen="profile-blueprint"]')!.contains(banner)).toBe(true)
    expect(tabs.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING, 'the banner follows the tabs').toBeTruthy()
    expect(banner).not.toHaveClass('pt-4')
  })
})
