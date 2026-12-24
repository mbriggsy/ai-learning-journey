// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import userEvent from '@testing-library/user-event'
import { simulate } from '@engine/simulate'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { kindLabel } from '@intake/accountKinds'
import { workingYearLeftOverShownState } from '@intake/intakeMap'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { EngineRunRequest, LaneResult } from '@store/runLanes'
import { engineClient } from '@store/engineClient'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { DateOffsetReading, DateSearchOutcome, Headline, SavedRecommendationV3, SimulationResult } from '@shared/model'
import type { TableLanes } from '../../../shell/Shell'
import { PAGES, RoutedShell, showPage, shownScreen } from '../../../shell/__tests__/routedShell'
import type { RailRecommendation } from '../../../workbench/useWhatIf'
import type { WhatIfSlotLanes } from '../../../workbench/whatIfRun'
import type { BalancesYear } from '../../../resultSave'
import { appModel } from '../../../appModel'
import { movedToYear } from '../../../planMove'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { composeRothOmissionsNote } from '../../../stateTaxDisclosure'
import { runOutShare } from '../../../runOutShare'
import { verdictReadingText } from '../../../verdictSentence'
import { STYLED_RETIRED } from '../../../__tests__/styledAnswers'

/**
 * Probability's Action Items tray, through the real shell over the app's real store (plan 6, RC4, "The Action Items
 * tray"; U15's What if page tests, ported to the tray): edits are pending until Refresh, and Refresh commits the whole
 * bundle once and starts one run; a press reads the figure its own blur committed (insights 036, 149); a Refresh of an
 * unchanged bundle still asks (insight 159); a run in flight keeps the left half's numbers under "Loading…"; Reset
 * returns the plan's own reading; Apply reads the store at the press, writes through the writers and starts no solve, and
 * is withheld with its reasons; the recommendation runs its own action only while current; a facts-page link and the
 * assumption panel's rows open the tray at their row. The store's engine calls are spied away; every lane is held until
 * the test settles it.
 */

const recompute = vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
const dispatchSolve = vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)

afterEach(cleanup)
beforeEach(() => {
  recompute.mockClear()
  dispatchSolve.mockClear()
})

/** One person's own stop box, by its words. */
const stopLabel = (d: ScenarioDraft, i: number): string => {
  const p = tablePerson(d, i, 0, 0)
  return slots.trayStopPerson(p.label, p.you)
}
const SEED = 0xbada55

interface Held {
  readonly req: EngineRunRequest
  readonly resolve: (r: LaneResult<SimulationResult>) => void
}

function heldLane() {
  const waiting: Held[] = []
  const request = vi.fn((req: EngineRunRequest) => new Promise<LaneResult<SimulationResult>>((resolve) => waiting.push({ req, resolve })))
  return { lane: { request }, request, waiting }
}

const rowsResult = (req: EngineRunRequest): LaneResult<SimulationResult> => {
  const out = simulate(req.params, req.seed, req.options)
  if (out.indeterminate || out.infeasible) throw new Error('[test setup] a row run failed')
  return { kind: 'ok', value: { distribution: out.distribution } as unknown as SimulationResult }
}

/** A many-futures result whose count names the request: on the spine the spending figure's ten-thousands digit
 *  (60,000 → 6). */
const manyResult = (req: EngineRunRequest): LaneResult<SimulationResult> => ({
  kind: 'ok',
  value: {
    headline: { xOfTen: { value: Math.round(req.params.annualSpendingReal / 10_000) % 10, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 },
    seed: req.seed,
    distribution: { survivalFraction: 0.97, floor: { survivalFraction: 0.99 } },
  } as unknown as SimulationResult,
})

function lanesFor() {
  const table = heldLane()
  const many = heldLane()
  const steady = heldLane()
  const rough = heldLane()
  const tableLanes: TableLanes = { steady: table.lane, rough: table.lane }
  const whatIfLanes: WhatIfSlotLanes = { many: many.lane, steady: steady.lane, rough: rough.lane }
  const settle = async (which: readonly { waiting: Held[] }[], how: (req: EngineRunRequest) => LaneResult<SimulationResult>) => {
    await act(async () => {
      for (const l of which) for (const w of l.waiting.splice(0)) w.resolve(how(w.req))
    })
  }
  const settleWhatIf = async () => {
    await settle([many], manyResult)
    await settle([steady, rough], rowsResult)
  }
  return { tableLanes, whatIfLanes, table, many, steady, rough, settle, settleWhatIf, settleTable: () => settle([table], rowsResult) }
}

const spine = (draft: ScenarioDraft, inputKey = 's1'): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey,
    result: { headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 }, seed: SEED, distribution: { terminalValuesReal: [] } },
  }) as unknown as ModelAnswer

const curveOf = (start: number): DateOffsetReading[] =>
  Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) => offsetReading({ offsetYears: y, survivalFraction: Math.min(1, start + y * 0.01) }, DATE_SEARCH_PATHS.final))

function dated(draft: ScenarioDraft, offset: number, inputKey = 'k1'): ModelAnswer {
  const trackOf = (curve: DateOffsetReading[]) => ({
    kind: 'confirmed-date',
    offsetYears: offset,
    grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 },
    nonMonotoneOffsets: [],
    curve,
  })
  const outcome = {
    kind: 'dates',
    tier: 'final',
    windowTopYears: DATE_OFFSET_WINDOW_TOP,
    seed: SEED,
    lifestyle: trackOf(curveOf(0.8)),
    floor: trackOf(curveOf(0.9)),
    band: { offsetYears: offset, track: 'lifestyle', fan: { byYear: [] } },
  } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey } as ModelAnswer
}

function Room(props: {
  readonly answer: ModelAnswer
  readonly tableLanes: TableLanes
  readonly whatIfLanes: WhatIfSlotLanes
  readonly recommendation?: RailRecommendation
  readonly readOnly?: boolean
  readonly initialRoute?: (typeof PAGES)[keyof typeof PAGES]
  /** IntakeApp's `balancesYearFor` (absent: the draft's own reading, its first year on an unsaved draft). */
  readonly balancesYear?: BalancesYear
  /** The store as the app's worker builds it (absent: jsdom's main-thread fallback, as `appModel` reads it here). The
   *  copay count is asked only in the worker, so a test reading it says so; its runs still go through the fallback. */
  readonly inWorker?: boolean
}) {
  const snap = useSyncExternalStore(appModel.subscribe, appModel.getSnapshot)
  return (
    <RoutedShell
      initialRoute={props.initialRoute ?? PAGES.probability}
      {...(props.balancesYear !== undefined ? { balancesYear: props.balancesYear } : {})}
      save={{ kind: 'none' }}
      snapshot={{ ...snap, answer: props.answer, ...(props.inWorker === true ? { runningInWorker: true } : {}) }}
      model={appModel}
      lanes={props.tableLanes}
      whatIfLanes={props.whatIfLanes}
      readOnly={props.readOnly ?? false}
      wallCalendarYear={snap.draft.startCalendarYear}
      {...(props.recommendation !== undefined ? { recommendation: props.recommendation, recordCard: { record: props.recommendation.record, status: { current: props.recommendation.current } as never } } : {})}
    />
  )
}

/** Probability over a planted committed answer, the tray opened by its handle. */
function openTray(draft: ScenarioDraft, opts: { readonly answer?: ModelAnswer; readonly recommendation?: RailRecommendation; readonly readOnly?: boolean; readonly open?: boolean; readonly initialRoute?: (typeof PAGES)[keyof typeof PAGES]; readonly inWorker?: boolean } = {}) {
  act(() => appModel.update(() => ({ ...draft, seed: SEED })))
  const l = lanesFor()
  const answer = opts.answer ?? spine({ ...draft, seed: SEED })
  const view = render(
    <Room
      answer={answer}
      tableLanes={l.tableLanes}
      whatIfLanes={l.whatIfLanes}
      {...(opts.recommendation !== undefined ? { recommendation: opts.recommendation } : {})}
      {...(opts.readOnly !== undefined ? { readOnly: opts.readOnly } : {})}
      {...(opts.initialRoute !== undefined ? { initialRoute: opts.initialRoute } : {})}
      {...(opts.inWorker !== undefined ? { inWorker: opts.inWorker } : {})}
    />,
  )
  if (opts.open !== false) fireEvent.click(handle())
  return { ...l, view, answer }
}

const handle = () => screen.getByRole('button', { name: copy.trayHandle })
const tray = () => document.getElementById('b9-action-items') as HTMLElement
const refresh = () => within(tray()).getByRole('button', { name: copy.trayRefresh })
const applyButton = () => within(tray()).getByRole('button', { name: copy.workbenchRailApply })
const draftNow = () => appModel.getSnapshot().draft
/** The left half's ring centre (its printed count). */
const leftCount = () => document.querySelector('[data-half="alternative"] [data-ring-centre]')?.textContent ?? null
const leftBusy = () => document.querySelector('[data-half="alternative"] [aria-busy="true"]') !== null

/** Type a figure into a tray box and commit it with a blur (the box's own commit). */
function typeIn(label: string, text: string) {
  // The box, never the slider's own range input that shares the row's name.
  const field = within(tray())
    .getAllByLabelText(label)
    .find((el) => el instanceof HTMLInputElement && el.type === 'text')!
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
  return field
}

describe('explicit Refresh: edits are pending, Refresh commits the bundle once and starts one run', () => {
  it('typing changes no figure and asks no run; Refresh asks once and the left half reads the new count', async () => {
    const l = openTray(DEV_SEEDS.retired)
    expect(leftCount(), '[test setup] the empty what-if reads the plan’s own count').toBe(verdictReadingText('borderline', 7))
    // Refresh leads only while an edit waits for it (the rules line group's (d)).
    expect(refresh(), 'nothing waits: Refresh is outlined').toHaveAttribute('data-variant', 'secondary')
    const field = typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    expect(refresh(), 'an edit waits: Refresh leads').toHaveAttribute('data-variant', 'primary')
    expect(l.many.request, 'a pending edit runs nothing').not.toHaveBeenCalled()
    expect(leftCount(), 'and moves no figure').toBe(verdictReadingText('borderline', 7))
    expect(within(tray()).getByText(copy.trayPending)).toBeInTheDocument()
    // The changed value's three cues sit on its box: the mark, medium weight, the 2 px left bar (never colour alone).
    const box = field.closest('[data-changed]') as HTMLElement
    expect(box).not.toBeNull()
    expect(box.className).toMatch(/font-medium/)
    expect(box.className).toMatch(/border-l-2/)
    expect(box.className).toMatch(/text-blue-ink/)
    // The pulled row's own way back is live.
    expect(within(tray()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailSpendTitle) })).not.toHaveAttribute('inert')
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.steady.request).toHaveBeenCalledTimes(1)
    expect(l.rough.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.annualSpendingReal).toBe(60_000)
    await l.settleWhatIf()
    expect(leftCount()).toBe(verdictReadingText('borderline', 6))
    expect(refresh(), 'the run landed, nothing waits: Refresh steps back').toHaveAttribute('data-variant', 'secondary')
  })

  it('a figure typed and Refresh pressed in one task sends the figure the press’s own blur committed (insights 036, 149)', async () => {
    const l = openTray(DEV_SEEDS.retired)
    const field = within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel)
    act(() => field.focus())
    fireEvent.change(field, { target: { value: '50,000' } })
    // The blur and the press share one task: no render between them, so the press's render holds no edit at all.
    act(() => {
      field.blur()
      refresh().click()
    })
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.annualSpendingReal).toBe(50_000)
  })

  it('text a box could not read stops Refresh and Apply, the box saying why: no what-if runs on a figure it is not showing (RC14)', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(l.many.request).toHaveBeenCalledTimes(1)
    const spendBefore = draftNow().annualSpendingReal
    const field = within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel)
    act(() => field.focus())
    fireEvent.change(field, { target: { value: '55,0x0' } })
    // The press's own blur refuses the text in the same task; the press then finds the mark and stops.
    act(() => {
      field.blur()
      refresh().click()
    })
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAttribute('data-typed-refused')
    expect(l.many.request, 'no run on the last good 60,000 under a box showing 55,0x0').toHaveBeenCalledTimes(1)
    fireEvent.click(applyButton())
    expect(draftNow().annualSpendingReal, 'Apply writes nothing while the box holds refused text').toBe(spendBefore)
    // Mended, the box clears its mark and Refresh runs the figure it shows.
    typeIn(copy.workbenchRailSpendTotalLabel, '55,000')
    expect(field).not.toHaveAttribute('data-typed-refused')
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(2)
    expect(l.many.request.mock.calls[1]![0].params.annualSpendingReal).toBe(55_000)
  })

  it('a Refresh of an unchanged bundle still asks once: a skip on "looks the same" is never taken (insight 159)', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(2)
    expect(l.many.request.mock.calls.map((c) => c[0].params.annualSpendingReal)).toEqual([60_000, 60_000])
  })

  it('while a run is in flight the left half keeps its numbers, faded under "Loading…"', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    // The first run: the plan's own count, held, faded.
    expect(leftCount()).toBe(verdictReadingText('borderline', 7))
    expect(leftBusy()).toBe(true)
    expect(within(document.querySelector('[data-half="alternative"]') as HTMLElement).getByText(copy.probabilityLoading)).toBeInTheDocument()
    await l.settleWhatIf()
    expect(leftBusy()).toBe(false)
    typeIn(copy.workbenchRailSpendTotalLabel, '80,000')
    fireEvent.click(refresh())
    // The second: the first what-if's count stays put until the new one lands.
    expect(leftCount()).toBe(verdictReadingText('borderline', 6))
    expect(leftBusy()).toBe(true)
    await l.settleWhatIf()
    expect(leftCount()).toBe(verdictReadingText('borderline', 8))
  })

  it('Reset drops every lever, pending and committed: the plan’s own reading, and no run', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    typeIn(copy.workbenchRailSpendTotalLabel, '40,000')
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayReset }))
    expect(leftCount()).toBe(verdictReadingText('borderline', 7))
    expect(screen.getByText(copy.probabilityNoChanges)).toBeInTheDocument()
    expect(within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel)).toHaveValue(DEV_SEEDS.retired.annualSpendingReal!.toLocaleString('en-US'))
    expect(l.many.request).toHaveBeenCalledTimes(1)
  })

  it('the one-key rule: a run left behind by a newer Refresh never shows (insights 094, 159)', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    typeIn(copy.workbenchRailSpendTotalLabel, '80,000')
    fireEvent.click(refresh())
    const [first, second] = l.many.waiting.splice(0)
    await act(async () => first!.resolve(manyResult(first!.req)))
    expect(leftCount(), 'the left-behind 60,000 run never renders').not.toBe(verdictReadingText('borderline', 6))
    await act(async () => second!.resolve(manyResult(second!.req)))
    expect(leftCount()).toBe(verdictReadingText('borderline', 8))
  })
})

describe('Apply — the one write (R16, R22; insight 158)', () => {
  it('writes through the writers, recomputes, starts no solve, and the tray goes back to the plan', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(applyButton())
    expect(draftNow().annualSpendingReal).toBe(60_000)
    expect(recompute.mock.calls).toEqual([['final']])
    expect(dispatchSolve).not.toHaveBeenCalled()
    expect(within(tray()).getByText(copy.workbenchRailApplyDone)).toBeInTheDocument()
  })

  it('"Applied" is said once: a later what-if Reset back to the plan never brings it back', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect(within(tray()).getByText(copy.workbenchRailApplyDone)).toBeInTheDocument()
    typeIn(copy.workbenchRailSpendTotalLabel, '50,000')
    // An edit typed after Apply is not in the plan: "Your plan now holds these changes" goes, and the line says the edit
    // waits for Refresh (round 3 of the milestone-1 review).
    expect(within(tray()).queryByText(copy.workbenchRailApplyDone)).toBeNull()
    expect(tray().querySelector('[data-tray-words]')).toHaveTextContent(copy.trayPending)
    fireEvent.click(refresh())
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayReset }))
    expect(within(tray()).queryByText(copy.workbenchRailApplyDone)).toBeNull()
  })

  it('a figure typed and Apply pressed in one task reads the edit the blur committed: not yet run, so it writes nothing', async () => {
    const l = openTray(DEV_SEEDS.retired)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    const field = within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel)
    act(() => field.focus())
    fireEvent.change(field, { target: { value: '50,000' } })
    // Read from the press's render, Apply would write 60,000, a what-if the household just left.
    act(() => {
      field.blur()
      applyButton().click()
    })
    expect(draftNow().annualSpendingReal).toBe(DEV_SEEDS.retired.annualSpendingReal)
    expect(recompute).not.toHaveBeenCalled()
    expect(within(tray()).getByText(copy.trayApplyRefreshFirst)).toBeInTheDocument()
  })

  it('a refusal Apply said goes when its state moves on: pressed mid-run it goes when the run lands; "waits for Refresh" goes when Back undoes the edit', async () => {
    const l = openTray(DEV_SEEDS.retired)
    const words = () => tray().querySelector('[data-tray-words]')!.textContent
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    // An aria-disabled Apply still takes a press.
    fireEvent.click(applyButton())
    expect(words()).toBe(copy.workbenchRailApplyWaiting)
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    expect(words(), 'the run landed: Apply is open, and no longer said to wait').toBe('')
    typeIn(copy.workbenchRailSpendTotalLabel, '50,000')
    fireEvent.click(applyButton())
    expect(within(tray()).getByText(copy.trayApplyRefreshFirst)).toBeInTheDocument()
    fireEvent.click(within(tray()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailSpendTitle) }))
    expect(within(tray()).queryByText(copy.trayApplyRefreshFirst), 'Back undid the edit Apply waited on').toBeNull()
    expect(draftNow().annualSpendingReal).toBe(DEV_SEEDS.retired.annualSpendingReal)
  })

  it('leaving without Apply changes nothing: Reset, or another page and away', async () => {
    const l = openTray(DEV_SEEDS.retired)
    const before = draftNow()
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    showPage('table')
    l.view.unmount()
    expect(draftNow()).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('Apply moves the inputs the saved recommendation was found on, so the store’s own rule marks it stale; no solve starts', async () => {
    const goaled: ScenarioDraft = { ...DEV_SEEDS.retired, chosenGoal: 'leave-more' }
    const l = openTray(goaled)
    const fingerprint = appModel.currentDraftFingerprint()
    expect(fingerprint, '[test setup] the plan can build a solve').not.toBeNull()
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect(appModel.currentDraftFingerprint()).not.toBe(fingerprint)
    expect(dispatchSolve).not.toHaveBeenCalled()
  })

  it('a read-only tab can try a change, Refresh still runs, and there is no Apply', async () => {
    const l = openTray(DEV_SEEDS.retired, { readOnly: true })
    expect(within(tray()).queryByRole('button', { name: copy.workbenchRailApply })).toBeNull()
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(within(tray()).queryByRole('button', { name: copy.workbenchRailApply })).toBeNull()
    expect(within(tray()).getByText(copy.workbenchRailApplyReadOnly)).toBeInTheDocument()
  })

  it('a stop-year what-if withholds Apply with its reason, and a press writes nothing; the left ring names its own year', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    // Both of them two years later: the first alone would ask about the second one's job, and hold Refresh.
    for (const i of [0, 1]) typeIn(stopLabel(draft, i), String(draft.startCalendarYear + 7))
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    await l.settleWhatIf()
    const words = within(tray()).getByText(copy.workbenchRailApplyWithheldStop)
    expect(applyButton()).toHaveAttribute('aria-disabled', 'true')
    expect(applyButton()).toHaveAttribute('aria-describedby', words.id)
    const before = draftNow()
    fireEvent.click(applyButton())
    expect(draftNow()).toBe(before)
    expect(document.querySelector('[data-half="alternative"]')!.textContent).toContain(String(draft.startCalendarYear + 7))
  })

  it('on a plan with a confirmed working-year figure, a spending Apply says it needs confirming again and leaves the plan waiting on it', async () => {
    const draft = DEV_SEEDS.datesaved
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    if (draft.budget !== undefined) {
      const line = draft.budget.find((x) => x.id !== undefined)!
      typeIn(slots.workbenchRailLineAmount(line.label === '' ? copy.budgetCatOther : line.label), String(line.annualAmountReal - 6_000))
    } else {
      typeIn(copy.workbenchRailSpendTotalLabel, String((draft.annualSpendingReal ?? 0) - 6_000))
    }
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(within(tray()).getByText(copy.workbenchRailApplyLeftOver)).toBeInTheDocument()
    fireEvent.click(applyButton())
    expect(workingYearLeftOverShownState(draftNow())).toBe('waiting-on-w')
    expect(draftNow().workingYearCost).toEqual(draft.workingYearCost)
  })
})

describe('deposits — the employer’s figure at a lower deposit (D7)', () => {
  const depositField = () => within(tray()).getByLabelText(/^Into .*401\(k\), dollars a year$/)

  it('lowering the own deposit asks for the employer’s figure, and Refresh runs nothing for it until the figure is given', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    expect(within(tray()).queryByLabelText(copy.workbenchRailEmployerLabel)).toBeNull()
    const own = depositField()
    act(() => own.focus())
    fireEvent.change(own, { target: { value: '6,000' } })
    act(() => own.blur())
    const employer = within(tray()).getByLabelText(copy.workbenchRailEmployerLabel)
    expect(employer).toHaveValue('')
    expect(within(tray()).getByText(copy.workbenchRailEmployerWaiting)).toBeInTheDocument()
    fireEvent.click(refresh())
    expect(l.many.request, 'no deposits lever without the employer’s figure').not.toHaveBeenCalled()
    act(() => employer.focus())
    fireEvent.change(employer, { target: { value: '3,000' } })
    act(() => employer.blur())
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(within(tray()).queryByText(copy.workbenchRailEmployerWaiting)).toBeNull()
  })

  it('with another edit beside it, Refresh and Apply stop on the wait: neither runs nor writes the rest without the lowered deposit (gap 3’s review, round 2)', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    const before = draftNow()
    const own = depositField()
    act(() => own.focus())
    fireEvent.change(own, { target: { value: '6,000' } })
    act(() => own.blur())
    // Another edit beside it: the year each of them stops, both one later.
    for (const i of [0, 1]) typeIn(stopLabel(draft, i), String(draft.startCalendarYear + 6))
    expect(within(tray()).getByText(copy.workbenchRailEmployerWaiting)).toHaveAttribute('role', 'alert')
    fireEvent.click(refresh())
    expect(l.many.request, 'no run of the stop-year edit without the lowered deposit').not.toHaveBeenCalled()
    fireEvent.click(applyButton())
    expect(draftNow(), 'Apply writes nothing while the deposit waits').toEqual(before)
  })

  it('a plan edit that removes the account takes its wait with it: nothing still says it waits for the employer', async () => {
    const draft = DEV_SEEDS.dip
    openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    const own = depositField()
    act(() => own.focus())
    fireEvent.change(own, { target: { value: '6,000' } })
    act(() => own.blur())
    expect(within(tray()).getByText(copy.workbenchRailEmployerWaiting)).toBeInTheDocument()
    // The account leaves the plan (a facts-page edit); the answer shown is still the one figured before it.
    act(() => appModel.update((d) => ({ ...d, enteredAccounts: d.enteredAccounts.filter((a) => a.kind !== '401k') })))
    expect(within(tray()).queryByText(copy.workbenchRailEmployerWaiting)).toBeNull()
  })

  it('raising it asks nothing: the plan’s employer figure stands', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    const own = depositField()
    act(() => own.focus())
    fireEvent.change(own, { target: { value: '30,000' } })
    act(() => own.blur())
    expect(within(tray()).queryByLabelText(copy.workbenchRailEmployerLabel)).toBeNull()
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
  })
})

describe('the Recommended side (R22)', () => {
  const plan = { annualAmountReal: 30_000, startYearOffset: 1, years: 4 }
  const record = (rothConversion?: SavedRecommendationV3['action']['rothConversion']) =>
    ({ action: { candidateId: 'opaque', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'], ...(rothConversion !== undefined ? { rothConversion } : {}) } }) as unknown as SavedRecommendationV3

  it('runs the record’s own order and Roth plan on landing, and the tray offers no editable control while it shows', async () => {
    const draft = DEV_SEEDS.retired
    expect(draft.drawdownPolicy, '[test setup] the plan’s order differs').not.toBe('custom')
    const l = openTray(draft, { recommendation: { record: record({ kind: 'plan', plan }), current: true } })
    await waitFor(() => expect(l.many.request).toHaveBeenCalledTimes(1))
    const params = l.many.request.mock.calls[0]![0].params
    expect(params.drawdownPolicy).toBe('custom')
    expect(params.drawdownOrder).toEqual(['roth', 'taxable', 'pretax'])
    expect(params.overlay?.conversions?.[1]).toBe(30_000)
    expect(tray().querySelectorAll('input, [role="combobox"]')).toHaveLength(0)
    expect(within(tray()).getByText(copy.workbenchRailRecShowing)).toBeInTheDocument()
    // Back to the household's own: the rows come back.
    fireEvent.click(within(tray()).getByRole('button', { name: copy.workbenchRailRecLeave }))
    expect(within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel)).toBeInTheDocument()
  })

  it('a record that goes stale while it is shown: the household’s own what-if returns, and its same-bundle Refresh still asks (insight 159)', async () => {
    const rec = record({ kind: 'plan', plan })
    const l = openTray(DEV_SEEDS.retired, { recommendation: { record: rec, current: true } })
    await waitFor(() => expect(l.many.request, '[test setup] the record ran on landing').toHaveBeenCalledTimes(1))
    l.view.rerender(<Room answer={l.answer} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} recommendation={{ record: rec, current: false }} />)
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(2)
    fireEvent.click(refresh())
    expect(l.many.request, 'the same bundle again: one more ask').toHaveBeenCalledTimes(3)
  })

  it('Apply on the Recommended pick keeps the household’s own what-if: it comes back on its side, and the words name the recommended strategy (round 3 of the milestone-1 review)', async () => {
    const user = userEvent.setup()
    const l = openTray(DEV_SEEDS.retired, { recommendation: { record: record({ kind: 'plan', plan }), current: true } })
    await waitFor(() => expect(l.many.request, '[test setup] the record ran on landing').toHaveBeenCalledTimes(1))
    fireEvent.click(within(tray()).getByRole('button', { name: copy.workbenchRailRecLeave }))
    typeIn(copy.workbenchRailSpendTotalLabel, '60,000')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    await user.click(screen.getByRole('combobox', { name: copy.probabilityPickerLabel }))
    await user.click(await screen.findByRole('option', { name: copy.probabilityPickRecommended }))
    await l.settleWhatIf()
    expect(within(tray()).getByText(copy.workbenchRailRecShowing), '[test setup] the recommendation shows').toBeInTheDocument()
    fireEvent.click(applyButton())
    expect(draftNow().drawdownPolicy, 'the recommendation’s order is in the plan').toBe('custom')
    expect(draftNow().annualSpendingReal, 'and the household’s own what-if is not').not.toBe(60_000)
    expect(tray().querySelector('[data-tray-words]')!.textContent).toContain(`${copy.workbenchRailApplyDoneRec} ${copy.workbenchRailApplyOwnStays}`)
    expect(within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel), 'the own what-if is back on its side').toHaveValue('60,000')
  })

  describe('on a plan that holds a spending style (the walked couple on Guardrails, all retired)', () => {
    const fixture = STYLED_RETIRED.higher.answer
    if (fixture.kind !== 'headline' || fixture.result.ruleSummary?.kind !== 'read') throw new Error('[test setup] the fixture reads its style')
    const read = fixture.result.ruleSummary
    const result = fixture.result
    const count = (n: number): Headline => ({ xOfTen: { value: n, marginToEdge: 0.1 }, outcomeState: n === 9 ? 'on-track' : 'borderline', stateMarginToEdge: 0.1 })
    /** One run: 7 of 10 as entered, and `n` of 10 with Guardrails. */
    const reads = (n: number): SimulationResult => ({ ...result, seed: SEED, ruleSummary: { ...read, headline: count(n) } })
    const words = () => tray().querySelector('[data-tray-words]')!.textContent
    /** The shell landed on Recommended, its own run still in flight; your plan reads 8 of 10 with Guardrails. */
    const onRecommended = async () => {
      const l = openTray(fixture.draft, { answer: { ...fixture, draft: { ...fixture.draft, seed: SEED }, result: reads(8) }, recommendation: { record: record({ kind: 'none' }), current: true } })
      await waitFor(() => expect(l.many.request, '[test setup] the record ran on landing').toHaveBeenCalledTimes(1))
      return l
    }

    it('Apply waits only while the run is in flight; once it lands a press puts the pick in the plan, whose style stays', async () => {
      const l = await onRecommended()
      expect(applyButton()).toHaveAttribute('aria-disabled', 'true')
      expect(words()).toBe('Apply waits until B9 works out this what-if on your latest answer.')
      await l.settle([l.many], () => ({ kind: 'ok', value: reads(8) }))
      expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
      expect(words(), 'equal counts: nothing beside Apply').toBe('')
      fireEvent.click(applyButton())
      expect(words()).toBe('Applied. Your plan now uses the recommended strategy. Save your plan to keep it.')
      expect(draftNow().drawdownPolicy).toBe('custom')
      expect(draftNow().drawdownOrder).toEqual(['roth', 'taxable', 'pretax'])
      expect(draftNow().spendingStyle).toEqual(DEV_SEEDS.budgetguardrails.spendingStyle)
      expect(recompute).toHaveBeenCalledTimes(1)
      expect(dispatchSolve).not.toHaveBeenCalled()
    })

    it('a pick that reads lower than your plan with Guardrails says so beside Apply and in the comparison cell, on the two counts the rings print, and Apply stays open', async () => {
      const l = await onRecommended()
      await l.settle([l.many], () => ({ kind: 'ok', value: reads(7) }))
      expect(words()).toBe('With your Guardrails, this strategy has lower odds than your plan: 7 of 10 futures against 8 of 10. B9 ranked it without Guardrails.')
      expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
      expect(applyButton(), 'and the button carries it').toHaveAccessibleDescription('With your Guardrails, this strategy has lower odds than your plan: 7 of 10 futures against 8 of 10. B9 ranked it without Guardrails.')
      const ring = (side: string) => document.querySelector(`[data-half="${side}"] [data-ring-centre]`)!.textContent
      expect([ring('alternative'), ring('compared')]).toEqual(['7 of 10', '8 of 10'])
      expect(document.querySelector('[data-difference] > span')!.textContent).toBe('With your Guardrails, Recommended has lower odds than your plan: 7 of 10 against 8 of 10.')
      // Back on the household's own what-if, nothing of it stays.
      fireEvent.click(within(tray()).getByRole('button', { name: copy.workbenchRailRecLeave }))
      expect(words()).toBe('')
    })
  })

  it('a record the store no longer reads as current, or one saved before version 6, runs nothing', async () => {
    for (const rec of [
      { record: record({ kind: 'plan', plan }), current: false },
      { record: record(undefined), current: true },
    ] as const) {
      const l = openTray(DEV_SEEDS.retired, { recommendation: rec })
      expect(l.many.request).not.toHaveBeenCalled()
      expect(within(tray()).getByLabelText(copy.workbenchRailSpendTotalLabel), 'the household’s own what-if stands').toBeInTheDocument()
      cleanup()
    }
  })
})

describe('the Edit drawer and an added spending line', () => {
  const budgeted = Object.values(DEV_SEEDS).find((d) => !d.people.some((p) => p.workStatus === 'working') && (d.budget ?? []).some((l) => l.id !== undefined))!

  it('hiding a row takes it out of the tray and drops its pending edit; Show all brings it back', async () => {
    openTray(DEV_SEEDS.retired)
    const order = within(tray()).getByRole('combobox', { name: copy.workbenchRailOrderTitle })
    expect(order).toBeInTheDocument()
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayEdit }))
    const drawer = await screen.findByRole('dialog', { name: copy.trayEditTitle })
    fireEvent.click(within(drawer).getByRole('checkbox', { name: copy.workbenchRailOrderTitle }))
    fireEvent.click(within(drawer).getByRole('button', { name: copy.traySave }))
    await waitFor(() => expect(within(tray()).queryByRole('combobox', { name: copy.workbenchRailOrderTitle })).toBeNull())
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayEdit }))
    const again = await screen.findByRole('dialog', { name: copy.trayEditTitle })
    fireEvent.click(within(again).getByRole('checkbox', { name: copy.trayEditSelectAll }))
    fireEvent.click(within(again).getByRole('button', { name: copy.traySave }))
    await waitFor(() => expect(within(tray()).getByRole('combobox', { name: copy.workbenchRailOrderTitle })).toBeInTheDocument())
  })

  it('"Add a row" opens the spending line drawer; the saved line sits in Expenses with the green "+" dot, its words and its name as a link back to its drawer', async () => {
    expect(budgeted, '[test setup] a retired seed with a budget').toBeDefined()
    openTray(budgeted)
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayEdit }))
    const drawer = await screen.findByRole('dialog', { name: copy.trayEditTitle })
    fireEvent.click(within(drawer).getByRole('button', { name: copy.trayEditAddNew }))
    fireEvent.click(await screen.findByRole('menuitem', { name: copy.traySectionExpenses }))
    fireEvent.click(await screen.findByRole('menuitem', { name: copy.trayEditAddLine }))
    const line = await screen.findByRole('dialog', { name: copy.trayLineTitle })
    fireEvent.change(within(line).getByLabelText(copy.budgetLineLabelLabel), { target: { value: 'Boat' } })
    const amount = within(line).getByLabelText(copy.budgetAmountLabel)
    act(() => amount.focus())
    fireEvent.change(amount, { target: { value: '9,000' } })
    act(() => amount.blur())
    fireEvent.click(within(line).getByRole('button', { name: copy.traySave }))
    const link = await within(tray()).findByRole('button', { name: 'Boat' })
    const row = link.closest('[data-tray-row]') as HTMLElement
    expect(within(row).getByText(copy.workbenchRailLineNew)).toBeInTheDocument()
    fireEvent.click(link)
    expect(await screen.findByRole('dialog', { name: copy.trayLineTitle })).toBeInTheDocument()
  })

  /** Open the line drawer on the budgeted seed, its name and amount filled (the amount blurred). */
  const CALENDAR_YEAR = budgeted.people.some((q) => q.workStatus === 'working') ? copy.errBudgetWindowCalendarYear : slots.errBudgetWindowCalendarYearFrom(budgeted.startCalendarYear)
  async function openLineDrawer() {
    openTray(budgeted)
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayEdit }))
    const drawer = await screen.findByRole('dialog', { name: copy.trayEditTitle })
    fireEvent.click(within(drawer).getByRole('button', { name: copy.trayEditAddNew }))
    fireEvent.click(await screen.findByRole('menuitem', { name: copy.traySectionExpenses }))
    fireEvent.click(await screen.findByRole('menuitem', { name: copy.trayEditAddLine }))
    const line = await screen.findByRole('dialog', { name: copy.trayLineTitle })
    fireEvent.change(within(line).getByLabelText(copy.budgetLineLabelLabel), { target: { value: 'Boat' } })
    return line
  }

  // Milestone 3's review, X1: the kit drawer's Save blurs the focused box, then stops on a box holding text it refused.
  it.each([
    ['Through year "2.5", typed and not blurred', copy.budgetWindowThroughLabel, '2.5', copy.profileInvalidYearOffset],
    ['From year "1.5", typed and not blurred', copy.budgetWindowFromLabel, '1.5', copy.profileInvalidYearOffset],
    // His sit-down's note 32: a calendar year in either box.
    ['a first year of 2035', copy.budgetWindowFromLabel, '2035', CALENDAR_YEAR],
    ['a last year of 2035', copy.budgetWindowThroughLabel, '2035', CALENDAR_YEAR],
    // The edited-amount arm: 9,000 already held, then "9,000x" typed over it; without the kit's stop Save staged 9,000.
    ['an amount "9,000x" typed over a held 9,000, not blurred', copy.budgetAmountLabel, '9,000x', copy.errBudgetAmountNonFinite],
  ])('Save stages nothing past a refused box: %s', async (_name, label, text, words) => {
    const line = await openLineDrawer()
    const amount = within(line).getByLabelText(copy.budgetAmountLabel)
    act(() => amount.focus())
    fireEvent.change(amount, { target: { value: '9,000' } })
    act(() => amount.blur())
    const box = within(line).getByLabelText(label)
    act(() => box.focus())
    fireEvent.change(box, { target: { value: text } })
    fireEvent.click(within(line).getByRole('button', { name: copy.traySave }))
    expect(screen.getByRole('dialog', { name: copy.trayLineTitle })).toBeInTheDocument()
    expect(within(line).getByText(words)).toBeInTheDocument()
    expect(within(tray()).queryByRole('button', { name: 'Boat' })).toBeNull()
  })

  it('an amount typed and not blurred is the one Save stages (the blur commits inside the press)', async () => {
    const line = await openLineDrawer()
    const amount = within(line).getByLabelText(copy.budgetAmountLabel)
    act(() => amount.focus())
    fireEvent.change(amount, { target: { value: '9,000' } })
    fireEvent.click(within(line).getByRole('button', { name: copy.traySave }))
    expect(await within(tray()).findByRole('button', { name: 'Boat' })).toBeInTheDocument()
  })
})

describe('the Roth row carries the Roth sheet’s honesty lines while it holds a plan (plan 5.2’s port)', () => {
  it('None shows no Roth lines; a set amount each year, typed whole, shows the funding and omissions notes; None again takes them away', async () => {
    const user = userEvent.setup()
    openTray(DEV_SEEDS.retired)
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    expect(within(row()).queryByText(copy.rothFundingNote), 'None: no plan in either column').toBeNull()
    await user.click(within(row()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothAmount }))
    await within(tray()).findByLabelText(copy.leverRothAmountLabel)
    typeIn(copy.leverRothAmountLabel, '20,000')
    await waitFor(() => expect(within(row()).getByText(copy.rothFundingNote)).toBeInTheDocument())
    const omissions = [copy.rothOmissionsNote, copy.rothOmissionsNoteStatePriced, copy.rothOmissionsNoteAll65, copy.rothOmissionsNoteAcaPriced, copy.rothOmissionsNoteStatePricedAcaPriced]
    expect(omissions.some((o) => within(row()).queryByText(o) !== null), 'one of the omissions note’s arms').toBe(true)
    await user.click(within(row()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothNone }))
    await waitFor(() => expect(within(row()).queryByText(copy.rothFundingNote)).toBeNull())
  })

  it('Add another stretch, fill it, and the what-if holds both; the years between are named; deleting one brings today’s row back', async () => {
    const user = userEvent.setup()
    openTray(DEV_SEEDS.retired)
    const start = DEV_SEEDS.retired.startCalendarYear
    const row = (id = 'roth') => tray().querySelector(`[data-tray-row="${id}"]`) as HTMLElement
    const add = () => within(tray()).queryByRole('button', { name: copy.trayRothAddStretch })
    expect(add(), 'None: nothing to add to').toBeNull()
    await user.click(within(row()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothAmount }))
    typeIn(copy.leverRothAmountLabel, '20,000')
    typeIn(copy.leverRothYearsLabel, '2')
    await user.click(add()!)
    const second = (label: string) => `${slots.trayRothStretch(2)}, ${label}`
    expect(within(row()).getByText(slots.trayRothStretchNeeds(2, copy.trayRothNeedsAmount))).toBeInTheDocument()
    expect(within(row()).getByRole('combobox')).toHaveTextContent(slots.trayRothInStretches(2))
    typeIn(second(copy.leverRothAmountLabel), '9,000')
    typeIn(second(copy.leverRothStartLabel), String(start + 4))
    await waitFor(() => expect(within(row()).getByText(slots.trayRothGapYears([start + 2, start + 3]))).toBeInTheDocument())
    typeIn(second(copy.leverRothStartLabel), String(start + 1))
    expect(within(row()).getByText(slots.trayRothShareYear(start + 1))).toBeInTheDocument()
    await user.click(within(tray()).getByRole('button', { name: slots.trayRothDeleteStretch(1) }))
    await waitFor(() => expect(within(row()).getByRole('combobox')).toHaveTextContent(copy.workbenchRailRothAmount))
    expect(within(tray()).getByLabelText(copy.leverRothAmountLabel), 'the second’s figures stay its own').toHaveValue('9,000')
    expect(row('roth:2')).toBeNull()
  })

  it('None and back opens on the plan as an Apply left it, never the figures the row first showed', async () => {
    const user = userEvent.setup()
    const plan = (annualAmountReal: number, years: number) => ({ ...DEV_SEEDS.retired, rothConversion: { annualAmountReal, startYearOffset: 0, years } })
    const { view, tableLanes, whatIfLanes } = openTray(plan(20_000, 4))
    const box = () => within(tray().querySelector('[data-tray-row="roth"]') as HTMLElement).getByRole('combobox')
    const next = { ...plan(30_000, 7), seed: SEED }
    act(() => appModel.update(() => next))
    view.rerender(<Room answer={spine(next)} tableLanes={tableLanes} whatIfLanes={whatIfLanes} />)
    await waitFor(() => expect(within(tray()).getByLabelText(copy.leverRothAmountLabel)).toHaveValue('30,000'))
    await user.click(box())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothNone }))
    await user.click(box())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothAmount }))
    expect([within(tray()).getByLabelText(copy.leverRothAmountLabel), within(tray()).getByLabelText(copy.leverRothYearsLabel)].map((el) => (el as HTMLInputElement).value)).toEqual(['30,000', '7'])
  })

  it('Use this brings a plan of several stretches back whole from another choice', async () => {
    const user = userEvent.setup()
    openTray({ ...DEV_SEEDS.retired, rothConversion: { stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 2 }, { annualAmountReal: 9_000, startYearOffset: 4, years: 2 }] } })
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    const box = () => within(row()).getByRole('combobox')
    expect(box()).toHaveTextContent(slots.trayRothInStretches(2))
    await user.click(box())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothNone }))
    await user.click(box())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothAmount }))
    await user.click(within(row()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailRothTitle) }))
    await waitFor(() => expect(box()).toHaveTextContent(slots.trayRothInStretches(2)))
    expect(tray().querySelector('[data-tray-row="roth:2"]')).not.toBeNull()
  })
})

// The copay clause's D7 gate (the register's *The 2026-10-06 pre-land read's other pre-existing findings…*): the Shell
// asks the plan without its conversion in the two named futures (rows only, on lanes of its own) and hands the tray
// `copayHelpReach`'s reading. `healthnc` holds a conversion, and without it every marketplace year sits above where the
// help ends in both futures (`trayView.test.ts` measures it), so what the tool knows joins the clause once those rows land.
describe('the Roth row’s copay clause reads the runs without a conversion (its D7 gate)', () => {
  /** healthnc's count in the app's share words: 26 of its 2,000 futures without the conversion (re-measured 2026-12-23). */
  const COUNTED_HEALTHNC = { kind: 'above', share: runOutShare(26, 2_000).words } as const
  it('healthnc: the clause stands while the rows are in flight, and what the tool knows joins it after them, the clause never leaving', async () => {
    openTray(DEV_SEEDS.healthnc!, { inWorker: true })
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    expect(within(row()).getByText(composeRothOmissionsNote(true, false, true)!), 'as shipped until the rows land').toBeInTheDocument()
    await waitFor(() => expect(row().textContent).toContain(copy.rothCopayHelpTooHigh), { timeout: 30_000 })
    expect(row().textContent, 'the clause stays').toContain('which a conversion’s extra income can cost you')
    // Its D7 depth (b9-40): the plan's own 2,000 futures without the conversion, counted through the health readout (26 of
    // them on healthnc, 2026-12-23), join after it once that many-futures run lands: "about 1 of 100 futures".
    await waitFor(() => expect(within(row()).getByText(composeRothOmissionsNote(true, false, true, 'current', COUNTED_HEALTHNC)!)).toBeInTheDocument(), {
      timeout: 30_000,
    })
  }, 60_000)

  // The discount line (the register's Tier 2 *The Roth row says a conversion "can shrink or end"…*): the same runs, read
  // for the years the plan's own conversions take past the discount's limit (`trayView.test.ts` measures the figures).
  it('healthnc: once the runs land, the row says its own conversions end the discount, after the note that says they can', async () => {
    const { settleTable } = openTray(DEV_SEEDS.healthnc!, { inWorker: true })
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    const lead = /^The marketplace discount on your premium ends once your income goes over a limit/
    expect(within(row()).queryByText(lead), 'nothing while the plan’s own rows are in flight').toBeNull()
    // The plan's own rows in the two named futures (the table's runs); the runs without the conversion ride lanes of their own.
    await settleTable()
    const line = await waitFor(() => within(row()).getByText(lead), { timeout: 30_000 })
    expect(line.textContent).toContain('In the steady market, your plan’s conversions take your income over the discount’s limit from 2026 to 2029.')
    expect(line.textContent).toContain('In the steady market, from 2026 to 2029, your plan’s conversions would lose about $50,000 of discount in all.')
    expect(line.textContent).toContain('Your answer already counts the lost discount and the income tax.')
    const note = await waitFor(() => within(row()).getByText(composeRothOmissionsNote(true, false, true, 'current', COUNTED_HEALTHNC)!), { timeout: 30_000 })
    expect(note.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING, 'after the omissions note').toBeTruthy()
  }, 60_000)

  // The count's many-futures run is the spend lane's kind (nothing pressed asks it), so the main-thread fallback never
  // asks it: on a date household it is 16,000 futures, about 10 seconds of a frozen page (2026-12-08, `dip`; it timed
  // this file's last test out on CI). The sentence stands without its count there; the rows' gate still reads.
  it('healthnc on the main-thread fallback: what the tool knows joins the clause, and the count’s run is never asked', async () => {
    const run = vi.spyOn(engineClient.engine, 'run')
    try {
      openTray(DEV_SEEDS.healthnc!)
      const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
      await waitFor(() => expect(within(row()).getByText(composeRothOmissionsNote(true, false, true, 'current', 'above')!)).toBeInTheDocument(), { timeout: 30_000 })
      await act(async () => {})
      expect(run.mock.calls.length, 'the two rows ran').toBeGreaterThan(0)
      expect(run.mock.calls.filter(([, , options]) => options?.healthReadout === true), 'no many-futures count').toHaveLength(0)
    } finally {
      run.mockRestore()
    }
  }, 60_000)
})

// Gap 6's U7: the Roth row's third choice, a fill to a line, and its picker (`trayView`'s offers, `rothCommit`'s line arm).
describe('the Roth row’s fill to a line (gap 6, U7)', () => {
  it('amount → line waits for a pick, keeps the window, then holds the line; amount again keeps the typed amount; Back restores the plan’s own kind', async () => {
    const user = userEvent.setup()
    openTray({ ...DEV_SEEDS.retired, rothConversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 4 } })
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    const mode = () => within(row()).getByRole('combobox')
    expect(mode()).toHaveTextContent(copy.workbenchRailRothAmount)
    await user.click(mode())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothFill }))
    // The picker row, nothing chosen: the row waits for a line in words, and the window stays as typed.
    const picker = await within(tray()).findByRole('combobox', { name: copy.trayRothLineLabel })
    expect(picker).toHaveTextContent(copy.profileChoose)
    await waitFor(() => expect(within(row()).getByText(copy.trayRothNeedsLine)).toBeInTheDocument())
    expect(within(tray()).getByLabelText(copy.leverRothStartLabel)).toHaveValue('2026')
    expect(within(tray()).getByLabelText(copy.leverRothYearsLabel)).toHaveValue('4')
    await user.click(picker)
    await user.click(await screen.findByRole('option', { name: slots.trayRothLineChoice(copy.conversionLineBracket12) }))
    await waitFor(() => expect(within(row()).queryByText(copy.trayRothNeedsLine)).toBeNull())
    expect(within(tray()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailRothTitle) }), 'a lever held').not.toHaveAttribute('inert')
    // Back to a set amount: the amount the plan holds is still in the box, so it is the plan's own (no lever).
    await user.click(mode())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothAmount }))
    expect(await within(tray()).findByLabelText(copy.leverRothAmountLabel)).toHaveValue('20,000')
    await waitFor(() => expect(within(tray()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailRothTitle) })).toHaveAttribute('inert'))
    // The line again (its pick kept), then Back: the plan's own kind and amount.
    await user.click(mode())
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothFill }))
    expect(await within(tray()).findByRole('combobox', { name: copy.trayRothLineLabel })).toHaveTextContent(slots.trayRothLineChoice(copy.conversionLineBracket12))
    await user.click(within(tray()).getByRole('button', { name: slots.workbenchRailBackName(copy.workbenchRailRothTitle) }))
    await waitFor(() => expect(mode()).toHaveTextContent(copy.workbenchRailRothAmount))
    expect(within(tray()).getByLabelText(copy.leverRothAmountLabel)).toHaveValue('20,000')
    expect(within(tray()).queryByRole('combobox', { name: copy.trayRothLineLabel })).toBeNull()
  })
})

// The review of "Fresh balances" (2026-12-23), finding 3: the balances drawer moves the plan with the tray open. The bundles
// move in `useWhatIf` (`useWhatIfMove.test.tsx`) as the plan does; the tray reads the answer's plan, which follows later.
describe('the plan moves to the next year under the tray', () => {
  const plan: ScenarioDraft = { ...DEV_SEEDS.retired, rothConversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 5 } }
  const boxes = () => [copy.leverRothStartLabel, copy.leverRothYearsLabel].map((label) => (within(tray()).getByLabelText(label) as HTMLInputElement).value)

  it.each([
    ['a what-if from 2028 for 6 years', true, ['2028', '6']],
    ['the plan’s own conversions, 5 years from 2026: the years it has left', false, ['2027', '4']],
  ] as const)('no tray on the answer from before the move; on the moved plan’s, its row says %s', async (_why, tried, after) => {
    const { view, tableLanes, whatIfLanes } = openTray(plan)
    if (tried) {
      typeIn(copy.leverRothStartLabel, '2028')
      typeIn(copy.leverRothYearsLabel, '6')
    }
    expect(boxes(), '[test setup] before the move').toEqual(tried ? ['2028', '6'] : ['2026', '5'])
    act(() =>
      appModel.update((d) => {
        const moved = movedToYear(d, 2027, 'drawer')
        return { ...moved, health: { ...moved.health, irmaaMagiSeed: [80_000, 75_000] as const } }
      }),
    )
    expect(document.getElementById('b9-action-items'), 'never the moved years on the plan as it was').toBeNull()
    view.rerender(<Room answer={spine(draftNow(), 's2')} tableLanes={tableLanes} whatIfLanes={whatIfLanes} />)
    await waitFor(() => expect(boxes()).toEqual(after))
  })
})

describe('the Roth row’s fill to a line: Apply and the announced refusal (gap 6, U7; review round 1)', () => {
  it('a line picked, Refreshed and Applied: the run carries the line in its window years and the plan now fills to it (U7’s Verification)', async () => {
    const user = userEvent.setup()
    const l = openTray(DEV_SEEDS.retired)
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    await user.click(within(row()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.workbenchRailRothFill }))
    await user.click(await within(tray()).findByRole('combobox', { name: copy.trayRothLineLabel }))
    await user.click(await screen.findByRole('option', { name: slots.trayRothLineChoice(copy.conversionLineBracket12) }))
    await waitFor(() => expect(within(row()).queryByText(copy.trayRothNeedsLine)).toBeNull())
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.overlay!.conversions!.slice(0, 5), 'the what-if runs the line in its five years').toEqual(
      Array.from({ length: 5 }, () => ({ line: 'bracket-12' })),
    )
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(applyButton())
    expect(draftNow().rothConversion).toEqual({ line: 'bracket-12', startYearOffset: 0, years: 5 })
    expect(within(tray()).getByText(copy.workbenchRailApplyDone)).toBeInTheDocument()
  })

  it('the enhanced subsidy rules beside a plan that fills to the marketplace limit: the Roth row announces the refusal, and the footer does not repeat it', async () => {
    const user = userEvent.setup()
    openTray(DEV_SEEDS.healthline)
    const aca = () => tray().querySelector('[data-tray-row="aca-subsidy"]') as HTMLElement
    await user.click(within(aca()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.leverHealthRegimeEnhanced }))
    const words = slots.workbenchRailRefusedRothLine(copy.conversionLineMarketplaceLimit, 2026, 2033)
    const row = () => tray().querySelector('[data-tray-row="roth"]') as HTMLElement
    const alert = await within(row()).findByRole('alert')
    expect(alert).toHaveTextContent(words)
    // Announced, never a held choice: no waiting mark for Refresh to stop on.
    expect(alert).not.toHaveAttribute('data-tray-waiting')
    expect(tray().querySelector('[data-tray-refusal]'), 'said once').toBeNull()
  })
})

describe('the spending style row (map gap 9, the reacting-spending plan’s U6; R18, KTD14)', () => {
  const styleRow = () => tray().querySelector('[data-tray-row="spending-style"]') as HTMLElement
  const picker = () => within(tray()).getByRole('combobox', { name: copy.trayStyleTitle })

  it('budget: Guardrails picked runs the what-if on the rule at its defaults, and Apply writes it to the plan', async () => {
    const user = userEvent.setup()
    expect(DEV_SEEDS.budget.spendingStyle, 'the premise: the plan keeps pace').toBeUndefined()
    const l = openTray(DEV_SEEDS.budget)
    expect(picker()).toHaveTextContent(copy.spendStyleNone)
    await user.click(picker())
    // Each choice found by its style's name alone; a rule's settings line is its description, never its name (insight 209).
    expect(await screen.findByRole('option', { name: copy.spendStyleNone })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: copy.spendStyleFloorCeiling })).toHaveAccessibleDescription(copy.trayStyleUsualSettings)
    await user.click(screen.getByRole('option', { name: copy.spendStyleGuardrails }))
    await waitFor(() => expect(picker()).toHaveAttribute('data-changed'))
    expect(picker()).toHaveTextContent(copy.spendStyleGuardrails)
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.spendingRule, 'the tray’s what-if keeps the rule (KTD10)').toMatchObject(guardrailsAtDefaults())
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(applyButton())
    expect(draftNow().spendingStyle).toEqual(guardrailsAtDefaults())
    expect(within(tray()).getByText(copy.workbenchRailApplyDone)).toBeInTheDocument()
  })

  it('budgetguardrails: keeps pace with inflation runs the copy with no rule, and Apply takes the style off the plan', async () => {
    const user = userEvent.setup()
    const l = openTray(DEV_SEEDS.budgetguardrails)
    expect(picker()).toHaveTextContent(copy.spendStyleGuardrails)
    await user.click(picker())
    expect(await screen.findByRole('option', { name: copy.spendStyleGuardrails })).toHaveAccessibleDescription(copy.trayStylePlanSettings)
    await user.click(screen.getByRole('option', { name: copy.spendStyleNone }))
    await waitFor(() => expect(picker()).toHaveAttribute('data-changed'))
    fireEvent.click(refresh())
    expect('spendingRule' in l.many.request.mock.calls[0]![0].params, 'the none choice builds no rule').toBe(false)
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect('spendingStyle' in draftNow(), 'Apply strips the key (R3)').toBe(false)
  })

  it('retired (no budget, no hold figure): only keeps pace with inflation is offered, and the row says where the figure is asked', async () => {
    const user = userEvent.setup()
    openTray(DEV_SEEDS.retired)
    expect(within(styleRow()).getByText(copy.trayStyleNeedsHold)).toBeInTheDocument()
    await user.click(picker())
    expect(await screen.findByRole('option', { name: copy.spendStyleNone })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(1)
  })
})

describe('doors into a lever open the tray at its row, and no sheet', () => {
  it('with a current saved recommendation, a door’s first trip to Probability shows the household’s own what-if at the row it asked for, never Recommended', async () => {
    const record = { action: { candidateId: 'opaque', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'], rothConversion: { kind: 'none' } } } as unknown as SavedRecommendationV3
    // A Profile page first: Probability has not shown yet this session, so its landing pick (Recommended) is still owed.
    // The door is Settings' withdrawal-order row (RC18; the assumption panel's row before it).
    openTray(DEV_SEEDS.retired, { open: false, initialRoute: PAGES.expenses, recommendation: { record, current: true } })
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    const row = await waitFor(() => document.querySelector<HTMLElement>('[data-assumption-seat="drawdown"]')!)
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(`^(${copy.leverSequencingCta}|${copy.leverSequencingEditCta})$`) }))
    expect(shownScreen()).toBe('probability')
    expect(handle()).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(tray().querySelector('[data-tray-group="withdrawal-order"]')!.contains(document.activeElement)).toBe(true), { timeout: 5_000 })
    expect(within(tray()).queryByText(copy.workbenchRailRecShowing), 'the record’s words are not what the tray shows').toBeNull()
    expect(document.querySelector('[data-half="alternative"]')!.getAttribute('aria-label')).toBe(copy.probabilityPickNew)
  })

  it('Settings’ withdrawal-order row opens the tray at its row (RC18)', async () => {
    openTray(DEV_SEEDS.retired, { open: false })
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    const row = await waitFor(() => document.querySelector<HTMLElement>('[data-assumption-seat="drawdown"]')!)
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(`^(${copy.leverSequencingCta}|${copy.leverSequencingEditCta})$`) }))
    await waitFor(() => expect(handle()).toHaveAttribute('aria-expanded', 'true'), { timeout: 5_000 })
    expect(shownScreen()).toBe('probability')
    await waitFor(() => expect(tray().querySelector('[data-tray-group="withdrawal-order"]')!.contains(document.activeElement)).toBe(true), { timeout: 5_000 })
  })
})

describe('the inherited-IRA pace (U17)', () => {
  const A = 'acct-0-inherited-ira-2023'
  const paceRow = () => tray().querySelector(`[data-tray-row="inherited-pace:${A}"]`) as HTMLElement

  it('Settings’ pace row opens the tray at the first account’s rule: the group’s own row holds no control, so focus lands on the row under it', async () => {
    openTray(DEV_SEEDS.inherited, { open: false })
    fireEvent.click(screen.getByRole('button', { name: copy.shellGearLabel }))
    const row = await waitFor(() => document.querySelector<HTMLElement>('[data-assumption-seat="inherited-pace"]')!)
    fireEvent.click(within(row).getByRole('button', { name: copy.settingsPaceDoor }))
    await waitFor(() => expect(handle()).toHaveAttribute('aria-expanded', 'true'), { timeout: 5_000 })
    await waitFor(() => expect(paceRow().contains(document.activeElement)).toBe(true), { timeout: 5_000 })
  })

  it('"through a year you choose" opens a year box that waits for a year, refuses one past the law’s last in words, and takes one inside', async () => {
    const user = userEvent.setup()
    openTray(DEV_SEEDS.inherited)
    await user.click(within(paceRow()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.trayPaceChosen }))
    const first = DEV_SEEDS.inherited.startCalendarYear
    await waitFor(() => expect(within(paceRow()).getByRole('alert')).toHaveTextContent(slots.trayPaceNeedsYear(first, 2033)))
    const label = slots.trayPaceYearOf('Alex’s IRA inherited in 2023')
    await within(tray()).findByLabelText(label)
    typeIn(label, '2040')
    await waitFor(() => expect(within(paceRow()).getByRole('alert')).toHaveTextContent(slots.trayPaceYearRange(first, 2033)))
    typeIn(label, '2029')
    await waitFor(() => expect(within(paceRow()).queryByRole('alert')).toBeNull())
    // The row is pulled now (its own way back shows), and the other account's row is not.
    expect(within(paceRow()).getByRole('button', { name: slots.workbenchRailBackName('Alex’s IRA inherited in 2023') })).not.toHaveAttribute('inert')
  })

  it('a rule waiting on its year, or a refused year after a good one, stops Refresh and Apply: neither runs nor writes the row’s earlier lever', async () => {
    const user = userEvent.setup()
    const l = openTray(DEV_SEEDS.inherited)
    const label = slots.trayPaceYearOf('Alex’s IRA inherited in 2023')
    const paceOf = () => draftNow().enteredAccounts.find((a) => a.id === A)?.inherited?.pace
    const before = paceOf()
    // "Even amounts" is a lever; then "through a year you choose" with the year blank waits.
    await user.click(within(paceRow()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: slots.trayPaceEven(2033) }))
    await user.click(within(paceRow()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.trayPaceChosen }))
    await within(tray()).findByLabelText(label)
    fireEvent.click(refresh())
    expect(l.many.request, 'no run on "even amounts" under a picker showing the chosen-year rule').not.toHaveBeenCalled()
    fireEvent.click(applyButton())
    expect(paceOf(), 'Apply writes nothing while the row waits').toEqual(before)
    // A good year, then a refused one: the box still parses, so only the row's words mark it.
    typeIn(label, '2029')
    await waitFor(() => expect(within(paceRow()).queryByRole('alert')).toBeNull())
    typeIn(label, '2040')
    await waitFor(() => expect(within(paceRow()).getByRole('alert')).toBeInTheDocument())
    fireEvent.click(refresh())
    expect(l.many.request, 'no run on 2029 under a box showing 2040').not.toHaveBeenCalled()
  })

  it('a year refused by the press’s own blur, in one task (WebKit: the click never focuses the button), still stops Refresh and Apply (insight 149; gap 3’s review, round 2)', async () => {
    const user = userEvent.setup()
    const l = openTray(DEV_SEEDS.inherited)
    const label = slots.trayPaceYearOf('Alex’s IRA inherited in 2023')
    const paceOf = () => draftNow().enteredAccounts.find((a) => a.id === A)?.inherited?.pace
    const before = paceOf()
    await user.click(within(paceRow()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: copy.trayPaceChosen }))
    await within(tray()).findByLabelText(label)
    typeIn(label, '2029')
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    await l.settleWhatIf()
    // 2040 typed, then the blur and the press in one task: no render lands between them.
    const box = within(tray()).getByLabelText(label)
    for (const press of [refresh, applyButton]) {
      act(() => box.focus())
      fireEvent.change(box, { target: { value: '2040' } })
      act(() => {
        box.blur()
        press().click()
      })
    }
    expect(l.many.request, 'no second run on 2029 under a box showing 2040').toHaveBeenCalledTimes(1)
    expect(paceOf(), 'Apply writes nothing under a box showing 2040').toEqual(before)
  })
})

describe('one-time money (the one-time what-if plan’s U4)', () => {
  const homesale = DEV_SEEDS.homesale
  const saleRow = () => tray().querySelector('[data-tray-row="one-time-inflow:sale-home"]') as HTMLElement
  const yearLabel = slots.trayOneTimeYearOf('Selling the house')
  const pick = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(within(saleRow()).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name }))
  }
  const words = () => tray().querySelector('[data-tray-words]')!.textContent

  it('“Leave it out”: Refresh runs the copy with no sale, the row says what goes with it, Apply names the sale, then deletes it as the Income page does (AE9)', async () => {
    const user = userEvent.setup()
    const l = openTray(homesale)
    expect(within(saleRow()).getByText('2030')).toBeInTheDocument()
    await pick(user, copy.trayOneTimeOut)
    await waitFor(() => expect(saleRow()).toHaveTextContent(slots.trayOneTimeSaleLeftOut('$450,000')))
    expect(l.many.request, 'a pending pick runs nothing').not.toHaveBeenCalled()
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.overlay?.oneTimeInflows, 'the copy carries no sale').toBeUndefined()
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    expect(words()).toBe(slots.trayOneTimeApplyDeletes(['Selling the house']))
    fireEvent.click(applyButton())
    expect('oneTimeInflows' in draftNow(), 'the key is gone, never an empty list').toBe(false)
    expect(within(tray()).getByText(copy.workbenchRailApplyDone)).toBeInTheDocument()
  })

  it('“A different year” opens a year box: 2028 is refused in the sale’s words and Refresh runs nothing; 2034 is the move Refresh sends', async () => {
    const user = userEvent.setup()
    const l = openTray(homesale)
    await pick(user, copy.trayOneTimeOther)
    const box = await within(tray()).findByLabelText(yearLabel)
    expect(box, 'the box opens on the plan’s year, which holds no lever').toHaveValue('2030')
    typeIn(yearLabel, '2028')
    // While a move is chosen the row's lines ride under the year box, the item's last row.
    const yearRow = () => tray().querySelector('[data-tray-row="one-time-inflow:sale-home:year"]') as HTMLElement
    await waitFor(() => expect(within(yearRow()).getByRole('alert')).toHaveTextContent(slots.trayOneTimeSaleYearRange(2031, 2080, 2030)))
    expect(within(saleRow()).queryByRole('alert')).toBeNull()
    fireEvent.click(refresh())
    expect(l.many.request, 'no run while the row waits').not.toHaveBeenCalled()
    typeIn(yearLabel, '2034')
    await waitFor(() => expect(within(yearRow()).queryByRole('alert')).toBeNull())
    expect(yearRow()).toHaveTextContent(slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000'))
    expect(saleRow()).not.toHaveTextContent(slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000'))
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(l.many.request.mock.calls[0]![0].params.overlay?.oneTimeInflows?.[0]?.year).toBe(2034)
    // Back to the plan: the row's own way back drops the lever and closes the box.
    fireEvent.click(within(saleRow()).getByRole('button', { name: slots.workbenchRailBackName('Selling the house') }))
    await waitFor(() => expect(within(tray()).queryByLabelText(yearLabel)).toBeNull())
    expect(tray().querySelector('[data-tray-words]')).toHaveTextContent(copy.trayPending)
  })

  it('a re-dated clock re-asks: with a move shown, the balances’ year moving from 2026 to 2027 asks the run again, and the old reading shows only as updating', async () => {
    const user = userEvent.setup()
    const l = openTray(homesale)
    await pick(user, copy.trayOneTimeOther)
    await within(tray()).findByLabelText(yearLabel)
    typeIn(yearLabel, '2034')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(l.many.request).toHaveBeenCalledTimes(1)
    expect(leftBusy()).toBe(false)
    l.view.rerender(<Room answer={l.answer} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} balancesYear={{ year: 2027, enteredNow: false }} />)
    await waitFor(() => expect(l.many.request).toHaveBeenCalledTimes(2))
    expect(leftBusy(), 'the 2026 reading is never shown as current for the 2027 key').toBe(true)
    await l.settleWhatIf()
    expect(leftBusy()).toBe(false)
  })

  it('an Income-page answer under the same answer key re-asks: a second main-home sale settled in under the shown move turns the reading into R13’s refusal (the review’s round 1)', async () => {
    const user = userEvent.setup()
    const l = openTray(homesale)
    await pick(user, copy.trayOneTimeOther)
    await within(tray()).findByLabelText(yearLabel)
    typeIn(yearLabel, '2034')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(leftCount(), '[test setup] the move’s reading is shown').not.toBeNull()
    // The store's same-input settle: the plan's built inputs did not move (a second main-home sale within two years of
    // the first is taxed either way), so the answer keeps its key and only its draft changes.
    const condo = { id: 'sale-condo', kind: 'homeSale', name: 'The condo', year: 2031, amountReal: 50_000, soldForReal: 300_000, paidDollars: 250_000, mainHome: true } as const
    const settled = { ...(l.answer as object), draft: { ...(l.answer as { draft: ScenarioDraft }).draft, oneTimeInflows: [...homesale.oneTimeInflows!, condo] } } as unknown as ModelAnswer
    l.view.rerender(<Room answer={settled} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} />)
    const alt = () => document.querySelector('[data-half="alternative"]') as HTMLElement
    await waitFor(() => expect(alt()).toHaveTextContent(slots.workbenchRailRefusedOneTimeMainHomes('Selling the house', 'The condo')))
    expect(leftCount(), 'the old reading never stays on screen for a move the arm now refuses').toBeNull()
    expect(l.many.request, 'refused before any run').toHaveBeenCalledTimes(1)
  })
})

describe('who works longer, an income, an account, the loans and a purchase in the tray (schema versions 24, 27 and 35)', () => {
  const pick = async (label: string, option: string) => {
    fireEvent.click(within(tray()).getByRole('combobox', { name: label }))
    fireEvent.click(await screen.findByRole('option', { name: option }))
  }

  it('one of them later holds Refresh until the job and its cover are chosen, then runs, and Apply writes the plan’s own field', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    typeIn(stopLabel(draft, 1), String(draft.startCalendarYear + 8))
    expect(within(tray()).getByText(copy.laterStopJobNeeded)).toHaveAttribute('role', 'alert')
    fireEvent.click(refresh())
    expect(l.many.request, 'no run of half an answer').not.toHaveBeenCalled()
    await pick(copy.laterStopJobLegend, copy.laterStopJobSame)
    expect(within(tray()).getByText(copy.trayStopsCoversNeeded)).toHaveAttribute('role', 'alert')
    await pick(copy.laterStopRowCovers, copy.laterStopCoversYes)
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    await l.settleWhatIf()
    expect(within(tray()).getByText(copy.trayStopsApplyNote)).toBeInTheDocument()
    fireEvent.click(applyButton())
    expect(draftNow().laterStop).toEqual({ personIndex: 1, years: 3, coversBoth: true })
  })

  /** The tray's Edit menu, down to one of its forms. */
  const addNew = async (section: string, item: string, title: string) => {
    fireEvent.click(within(tray()).getByRole('button', { name: copy.trayEdit }))
    fireEvent.click(await screen.findByRole('button', { name: copy.trayEditAddNew }))
    fireEvent.click(await screen.findByRole('menuitem', { name: section }))
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
    await screen.findByRole('dialog', { name: title })
  }
  const form = () => within(screen.getByRole('dialog'))
  const save = () => fireEvent.click(form().getByRole('button', { name: copy.traySave }))
  const fill = (label: string, text: string) => {
    const box = form().getByLabelText(label)
    act(() => box.focus())
    fireEvent.change(box, { target: { value: text } })
    act(() => box.blur())
  }
  const choose = async (label: string, option: string) => {
    const user = userEvent.setup()
    await user.click(form().getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: option }))
  }
  const rowOf = (name: string) => within(tray()).getByRole('button', { name }).closest('[data-tray-row]') as HTMLElement

  it('the smaller job’s pay says what stops with the main job, and its way back is your plan’s pay', () => {
    const draft = DEV_SEEDS.datetwostops
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    const row = () => tray().querySelector('[data-tray-row="stop-year:pay"]') as HTMLElement
    const back = () => row().querySelector(`[aria-label="${slots.workbenchRailBackName(copy.laterStopPayLabel)}"]`) as HTMLElement
    expect(within(row()).getByLabelText(copy.laterStopPayLabel)).toHaveAccessibleDescription(copy.trayStopsPayHelp)
    expect(back(), 'your plan’s own pay: nothing to go back from').toHaveAttribute('inert')
    typeIn(copy.laterStopPayLabel, '20,000')
    expect(back()).not.toHaveAttribute('inert')
    fireEvent.click(back())
    expect(within(row()).getByLabelText(copy.laterStopPayLabel)).toHaveValue('15,000')
    fireEvent.click(refresh())
    expect(l.many.request, 'back at your plan, no lever is left to run').not.toHaveBeenCalled()
  })

  it('a first stop your plan’s date has since reached can be taken off beside a later stop, and Apply opens', async () => {
    const draft = DEV_SEEDS.dip
    const Y = draft.startCalendarYear
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    typeIn(stopLabel(draft, 1), String(Y + 8))
    await pick(copy.laterStopJobLegend, copy.laterStopJobSame)
    await pick(copy.laterStopRowCovers, copy.laterStopCoversYes)
    typeIn(stopLabel(draft, 0), String(Y + 6))
    fireEvent.click(refresh())
    await l.settleWhatIf()
    // The plan's own date moves to the year tried: the first stop now says nothing new.
    l.view.rerender(<Room answer={dated({ ...draft, seed: SEED }, 6, 'k2')} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} />)
    await l.settleWhatIf()
    const back = (i: number) => tray().querySelector(`[data-tray-row="stop-year:${i}"] [aria-label="${slots.workbenchRailBackName(stopLabel(draft, i))}"]`) as HTMLElement
    expect(applyButton(), '[test setup] the stale first stop holds Apply').toHaveAttribute('aria-disabled', 'true')
    expect(back(0)).not.toHaveAttribute('inert')
    fireEvent.click(back(0))
    expect(back(0)).toHaveAttribute('inert')
    fireEvent.click(refresh())
    await l.settleWhatIf()
    expect(applyButton()).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(applyButton())
    expect(draftNow().laterStop, 'the later stop is kept: two more years').toEqual({ personIndex: 1, years: 2, coversBoth: true })
  })

  it('the same where your plan has the other one work longer: the way back keeps the what-if’s own later stop', async () => {
    // Your plan has Alex work 3 more years; the what-if has Sam work 2 more, and its first stop is the year the plan's date then reaches.
    const draft = DEV_SEEDS.datetwostops
    const Y = draft.startCalendarYear
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    typeIn(stopLabel(draft, 1), String(Y + 8))
    typeIn(stopLabel(draft, 0), String(Y + 6))
    await pick(copy.laterStopJobLegend, copy.laterStopJobSame)
    await pick(copy.laterStopRowCovers, copy.laterStopCoversYes)
    fireEvent.click(refresh())
    await l.settleWhatIf()
    l.view.rerender(<Room answer={dated({ ...draft, seed: SEED }, 6, 'k2')} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} />)
    await l.settleWhatIf()
    fireEvent.click(tray().querySelector(`[data-tray-row="stop-year:0"] [aria-label="${slots.workbenchRailBackName(stopLabel(draft, 0))}"]`)!)
    fireEvent.click(refresh())
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect(draftNow().laterStop).toEqual({ personIndex: 1, years: 2, coversBoth: true })
  })

  it('Edit adds an income: the form refuses each blank by name, then the row stands with its words, and its name opens it again', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    await addNew(copy.traySectionIncome, copy.trayAddIncome, copy.trayIncomeTitle)
    expect(form().getByText(copy.trayIncomeNoAnnuity)).toBeInTheDocument()
    save()
    for (const words of [copy.errIncomeAmountRequired, copy.errIncomeTimingRequired, copy.errIncomeColaModeRequired, copy.errIncomeSurvivorRequired]) expect(await form().findByText(words)).toBeInTheDocument()
    fill(copy.accountNameLabel, 'Harbor pension')
    fireEvent.click(form().getByRole('radio', { name: copy.periodYear }))
    fill(copy.incomeAmountLabel, '30,000')
    await choose(copy.incomeTimingLegend, copy.incomeTimingLater)
    fill(copy.incomeStartAgeLabel, '62')
    fill(copy.incomeEndAgeLabel, '65')
    await choose(copy.incomeColaLegend, copy.incomeColaReal)
    fill(copy.incomeSurvivorLabel, '0')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(rowOf('Harbor pension')).toHaveTextContent('$30,000 a year, from age 62 through 65')
    expect(rowOf('Harbor pension'), 'marked as added, in words').toHaveTextContent(copy.workbenchRailLineNew)
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    fireEvent.click(within(tray()).getByRole('button', { name: 'Harbor pension' }))
    await screen.findByRole('dialog', { name: copy.trayIncomeTitle })
    expect(form().getByLabelText(copy.incomeAmountLabel)).toHaveValue('30,000')
    expect(form().getByLabelText(copy.incomeEndAgeLabel)).toHaveValue('65')
  })

  it('Edit adds an account: its kind, deposit and mix saved, the row says what goes in, Refresh runs it once, and its name opens it again', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    await addNew(copy.traySectionSavings, copy.trayAddAccount, copy.trayAccountTitle)
    await choose(copy.profileKindLabel, kindLabel('brokerage'))
    fill(copy.accountNameLabel, 'Harbor brokerage')
    fill(copy.accountContributionLabel, '6,000')
    fill(copy.classifierStockPct, '60')
    fill(copy.classifierBondPct, '40')
    fill(copy.classifierCashPct, '0')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(rowOf('Harbor brokerage')).toHaveTextContent(slots.trayAccountPutIn('6,000'))
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    fireEvent.click(within(tray()).getByRole('button', { name: 'Harbor brokerage' }))
    await screen.findByRole('dialog', { name: copy.trayAccountTitle })
    expect(form().getByLabelText(copy.accountContributionLabel)).toHaveValue('6,000')
  })

  it('a loan: a lower payment holds Refresh in words, a higher one runs, its way back is your plan’s, and Apply writes the plan’s own loan', async () => {
    const draft = DEV_SEEDS.mortgage
    const l = openTray(draft)
    const payment = slots.trayLoanPaymentOf('Mortgage')
    const year = slots.trayLoanYearOf('Mortgage')
    typeIn(payment, '1,700')
    expect(within(tray()).getByText(slots.trayLoanPaymentLow('1,798.65'))).toHaveAttribute('role', 'alert')
    fireEvent.click(refresh())
    expect(l.many.request, 'no run of a payment the lender would not take').not.toHaveBeenCalled()
    typeIn(payment, '2,300')
    typeIn(year, '2036')
    expect(within(tray()).getByText(slots.loanLumpReadBack(2036, '168,897'))).toBeInTheDocument()
    fireEvent.click(tray().querySelector(`[aria-label="${slots.workbenchRailBackName(year)}"]`)!)
    expect(within(tray()).getByText(slots.trayLoanEnds('2,300', 'January 2026', 'August 2043'))).toBeInTheDocument()
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect(draftNow().loans).toEqual([{ ...draft.loans![0]!, monthlyPayment: 2_300 }])
  })

  it('a kept change the plan already holds in part: one way back leaves no box marked changed with nothing behind it', () => {
    const base = DEV_SEEDS.mortgage
    const l = openTray(base)
    const payment = slots.trayLoanPaymentOf('Mortgage')
    const year = slots.trayLoanYearOf('Mortgage')
    const back = (name: string) => tray().querySelector(`[aria-label="${slots.workbenchRailBackName(name)}"]`) as HTMLElement
    typeIn(payment, '2,300')
    typeIn(year, '2036')
    // The plan comes to hold the year itself.
    const held = { ...base, seed: SEED, loans: [{ ...base.loans![0]!, payoffYear: 2036 }] }
    l.view.rerender(<Room answer={spine(held, 's2')} tableLanes={l.tableLanes} whatIfLanes={l.whatIfLanes} />)
    expect(back(year)).not.toHaveAttribute('inert')
    fireEvent.click(back(payment))
    expect(back(payment)).toHaveAttribute('inert')
    expect(back(year)).toHaveAttribute('inert')
  })

  it('Edit adds a loan: the form names each blank in its own words, opens on a first payment next month, says that the money is spent, then saves, runs and reopens', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    await addNew(copy.profileNetWorthLoans, copy.trayAddLoan, copy.trayLoanTitle)
    const now = new Date()
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const month = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(next)
    expect(form().getByRole('combobox', { name: copy.loanStartMonth })).toHaveTextContent(month)
    expect(form().getByLabelText(copy.loanStartYear)).toHaveValue(String(next.getFullYear()))
    expect(form().getByText(copy.trayLoanSpent)).toBeInTheDocument()
    save()
    for (const words of [copy.errLoanName, copy.errLoanOwner, copy.trayLoanBorrowNeeded, copy.errLoanPayment]) expect(await form().findByText(words)).toBeInTheDocument()
    fill(copy.loanNameLabel, 'Boat')
    fireEvent.click(form().getByRole('radio', { name: copy.blueprintBothOfYou }))
    fill(copy.trayLoanBorrow, '25,000')
    fill(copy.loanRateLabel, '6')
    fill(copy.loanPaymentLabel, '125.10')
    save()
    expect(await form().findByText(copy.trayLoanTooLong), 'never “check your statement”').toBeInTheDocument()
    fill(copy.loanPaymentLabel, '483.32')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(rowOf('Boat')).toHaveTextContent(`$483.32 a month from ${month} ${next.getFullYear()}, last payment in `)
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    fireEvent.click(within(tray()).getByRole('button', { name: 'Boat' }))
    await screen.findByRole('dialog', { name: copy.trayLoanTitle })
    expect(form().getByLabelText(copy.trayLoanBorrow)).toHaveValue('25,000')
  })

  it('Edit adds a purchase for a retired couple: the form says what goes where and names the plan’s own by that name; two run once, the row opens it again, and Apply writes both', async () => {
    const own = { id: 'own', name: 'Boat', year: 2030, amount: 25_000 }
    const draft = { ...DEV_SEEDS.retired, purchases: [own] }
    const l = openTray(draft)
    expect(within(tray()).queryByText(copy.traySectionGoals), 'no such section before the row').toBeNull()
    await addNew(copy.traySectionGoals, copy.trayAddPurchase, copy.trayPurchaseTitle)
    expect(form().getByText(copy.trayPurchaseBorrow)).toBeInTheDocument()
    save()
    for (const words of [copy.errPurchaseName, copy.errPurchaseAmount, copy.errPurchaseYear]) expect(await form().findByText(words)).toBeInTheDocument()
    expect(form().queryByRole('status')).toBeNull()
    fill(copy.purchaseNameLabel, 'boat')
    expect(form().getByRole('status')).toHaveTextContent('Your plan already has “Boat”: $25,000 once, in 2030. This what-if adds another one.')
    fill(copy.purchaseAmountLabel, '40,000')
    fill(copy.purchaseYearLabel, '2031')
    fill(copy.budgetRepeatLabel, '5')
    expect(form().queryByText(copy.purchaseYearHelpRepeat), 'false here: a what-if’s repeat starts in the plan').toBeNull()
    fill(copy.purchaseYearLabelRepeat, '2024')
    expect(form().getByText(/^Enter a year from 2026 to \d{4}\.$/), 'read back before Save, never the later turns as charged').toBeInTheDocument()
    expect(form().queryByText(/^Charged in/)).toBeNull()
    fill(copy.purchaseYearLabelRepeat, '2031')
    fill(copy.budgetRepeatLabel, '')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(within(tray()).getByText(copy.traySectionGoals)).toBeInTheDocument()
    expect(rowOf('boat')).toHaveTextContent('$40,000 once, in 2031')
    expect(rowOf('boat'), 'marked as added, in words').toHaveTextContent(copy.workbenchRailLineNew)
    expect(rowOf('boat'), 'a kept one opened again says it with no form open').toHaveTextContent('This what-if adds another one.')
    await addNew(copy.traySectionGoals, copy.trayAddPurchase, copy.trayPurchaseTitle)
    fill(copy.purchaseNameLabel, 'Trip')
    fill(copy.purchaseAmountLabel, '9,000')
    fill(copy.purchaseYearLabel, '2031')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(refresh())
    expect(l.many.request).toHaveBeenCalledTimes(1)
    const asked = (l.many.request.mock.calls[0] as unknown as [{ params: { purchasesReal: number[] } }])[0].params.purchasesReal
    expect([asked[2030 - draft.startCalendarYear], asked[2031 - draft.startCalendarYear]]).toEqual([25_000, 49_000])
    fireEvent.click(within(tray()).getByRole('button', { name: 'boat' }))
    await screen.findByRole('dialog', { name: copy.trayPurchaseTitle })
    expect(form().getByLabelText(copy.purchaseYearLabel)).toHaveValue('2031')
    fireEvent.click(form().getByRole('button', { name: copy.trayCancel }))
    await l.settleWhatIf()
    fireEvent.click(applyButton())
    expect(draftNow().purchases).toMatchObject([own, { name: 'boat', year: 2031, amount: 40_000 }, { name: 'Trip', year: 2031, amount: 9_000 }])
  })

  it('Delete in an added purchase’s form takes its row, and its section, away', async () => {
    openTray(DEV_SEEDS.retired)
    await addNew(copy.traySectionGoals, copy.trayAddPurchase, copy.trayPurchaseTitle)
    fill(copy.purchaseNameLabel, 'Trip')
    fill(copy.purchaseAmountLabel, '9,000')
    fill(copy.purchaseYearLabel, '2031')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(within(tray()).getByRole('button', { name: 'Trip' }))
    await screen.findByRole('dialog', { name: copy.trayPurchaseTitle })
    fireEvent.click(form().getByRole('button', { name: copy.trayLineDelete }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(within(tray()).queryByRole('button', { name: 'Trip' })).toBeNull()
    expect(within(tray()).queryByText(copy.traySectionGoals)).toBeNull()
  })
})

describe('the stop row’s refusal goes with its value (gap 3’s review, round 2)', () => {
  it('a refused stop year, then the box cleared (or Back), leaves no refusal to hold Refresh and Apply', async () => {
    const draft = DEV_SEEDS.dip
    const l = openTray(draft, { answer: dated({ ...draft, seed: SEED }, 5) })
    const stopRow = () => within(tray()).getAllByLabelText(stopLabel(draft, 0))[0]!.closest('[data-tray-row]') as HTMLElement
    typeIn(stopLabel(draft, 0), '2226')
    await waitFor(() => expect(within(stopRow()).getByRole('alert')).toBeInTheDocument())
    typeIn(stopLabel(draft, 0), '')
    await waitFor(() => expect(within(stopRow()).queryByRole('alert')).toBeNull())
    // Another edit (a raised deposit asks nothing), then Refresh runs it.
    const own = within(tray()).getByLabelText(/^Into .*401\(k\), dollars a year$/)
    act(() => own.focus())
    fireEvent.change(own, { target: { value: '20,000' } })
    act(() => own.blur())
    fireEvent.click(refresh())
    expect(l.many.request, 'the deposit edit runs: no stale refusal holds the tray').toHaveBeenCalledTimes(1)
  })
})
