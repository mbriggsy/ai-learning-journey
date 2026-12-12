// @vitest-environment jsdom
/**
 * Gap 9's U7, the spending rule's one announcement (`docs/plans/features/reacting-spending-build-spec.md`, U7's step 6,
 * R11): when a side's rule reading lands on Probability, the Shell's one polite status region (outside the busy veil)
 * speaks the rule row's words once, and never again on a re-render. Proved as an event log (insight 210): a recorder
 * is armed on every live region BEFORE the landing, keyed per region on a change of that region's own text, so both
 * silence and a repeat after a clear would show; the count is asserted, and the log is printed in the failure message.
 *
 * Through the real shell over held lanes (the plan list's and the cross-builder test's pattern): a styled plan (Floor and
 * Ceiling with a hold figure), and a kept style-only what-if (Guardrails) opened on the right, whose run is held until the
 * test lands it with a rule reading.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import userEvent from '@testing-library/user-event'
import type { EngineRunRequest, LaneResult } from '@store/runLanes'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { KeptWhatIfV6, SimulationResult, SpendingRuleSummary } from '@shared/model'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { TableLanes } from '../Shell'
import { PAGES, RoutedShell } from './routedShell'
import type { WhatIfSlotLanes } from '../../workbench/whatIfRun'
import { appModel } from '../../appModel'
import { DEV_SEEDS } from '../../devSeeds'
import { copy } from '../../copy'

vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
afterEach(cleanup)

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

const RULE: SpendingRuleSummary = {
  kind: 'read',
  style: 'guardrails',
  headline: { xOfTen: { value: 9, marginToEdge: 0.1 }, outcomeState: 'on-track', stateMarginToEdge: 0.1 },
  facts: {
    style: 'guardrails',
    futures: 2000,
    drift: { age: 90, year: 22, ratio: 0.85, living: 1200 },
    cutFutures: 500,
    atLowerBoundFutures: undefined,
    atEssentialsFutures: undefined,
    deepest: { ratio: 0.73, year: 27, ruleLiving: 43_000, planLiving: 60_000 },
    runOuts: 170,
    afterDeathCutFutures: 50,
    survivorDrift: undefined,
    lostFutures: 0,
    lostFuturesAbovePlan: 0,
  },
}
/** The side's run: the plan as entered reads 7 of 10, and its rule reading 9 of 10. */
const landedWithRule = (req: EngineRunRequest): LaneResult<SimulationResult> => ({
  kind: 'ok',
  value: {
    headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 },
    seed: req.seed,
    distribution: { survivalFraction: 0.75, floor: { survivalFraction: 0.9 } },
    ruleSummary: RULE,
  } as unknown as SimulationResult,
})
const noRows = (): LaneResult<SimulationResult> => ({ kind: 'ok', value: { distribution: { ledgerRows: [] } } as unknown as SimulationResult })

const KEPT: KeptWhatIfV6 = { id: 'kept-rails', name: 'With rails', levers: [{ kind: 'spending-style', choice: { kind: 'rule', rule: guardrailsAtDefaults() } }] }
const PLAN: ScenarioDraft = {
  ...DEV_SEEDS.retired,
  spendingStyle: floorCeilingAtDefaults(),
  holdFigureReal: 0.6 * DEV_SEEDS.retired.annualSpendingReal!,
  seed: SEED,
  keptWhatIfs: [KEPT],
}
/** Your plan's own run, as production makes it: the headline AND its rule's reading (Floor and Ceiling, read). */
const PLAN_RULE: SpendingRuleSummary = {
  kind: 'read',
  style: 'floor-and-ceiling',
  headline: { xOfTen: { value: 9, marginToEdge: 0.1 }, outcomeState: 'on-track', stateMarginToEdge: 0.1 },
  facts: {
    style: 'floor-and-ceiling',
    futures: 2000,
    drift: { age: 90, year: 24, ratio: 1, living: 1300 },
    cutFutures: 1100,
    atLowerBoundFutures: 1100,
    atEssentialsFutures: 0,
    deepest: { ratio: 0.85, year: 4, ruleLiving: 66_300, planLiving: 78_000 },
    runOuts: 40,
    afterDeathCutFutures: undefined,
    survivorDrift: undefined,
    lostFutures: 0,
    lostFuturesAbovePlan: 0,
  },
}
const spine = (draft: ScenarioDraft): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 's1',
    result: {
      headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 },
      seed: SEED,
      distribution: { terminalValuesReal: [] },
      ruleSummary: PLAN_RULE,
    },
  }) as unknown as ModelAnswer

function Room(props: { readonly answer: ModelAnswer; readonly left: WhatIfSlotLanes; readonly right: WhatIfSlotLanes; readonly table: TableLanes }) {
  const snap = useSyncExternalStore(appModel.subscribe, appModel.getSnapshot)
  return (
    <RoutedShell
      initialRoute={PAGES.probability}
      save={{ kind: 'clean' }}
      snapshot={{ ...snap, answer: props.answer }}
      model={appModel}
      lanes={props.table}
      whatIfLanes={props.left}
      compareLanes={props.right}
      wallCalendarYear={snap.draft.startCalendarYear}
    />
  )
}

/** Every word each live region speaks (insight 210): one entry per WRITE into a region (the announcer sets its text, so
 *  each write adds a text node), never per change of text, so the same words written twice before the region clears
 *  count twice. */
function armRecorder(): { readonly spoken: string[]; readonly stop: () => void } {
  const spoken: string[] = []
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      const host = r.target instanceof Element ? r.target : r.target.parentElement
      const region = host?.closest('[aria-live]')
      if (region === null || region === undefined) continue
      const wrote = r.type === 'characterData' || [...r.addedNodes].some((n) => (n.textContent ?? '').trim() !== '')
      const text = (region.textContent ?? '').trim()
      if (wrote && text !== '') spoken.push(text)
    }
  })
  observer.observe(document.body, { subtree: true, childList: true, characterData: true })
  return { spoken, stop: () => observer.disconnect() }
}

/** The shell over held lanes, the kept what-if opened on the right, its run asked and held. */
async function openKeptOnRight() {
  act(() => appModel.update(() => PLAN))
  const left = { many: heldLane(), steady: heldLane(), rough: heldLane() }
  const right = { many: heldLane(), steady: heldLane(), rough: heldLane() }
  const table = heldLane()
  const lanesOf = (s: typeof left): WhatIfSlotLanes => ({ many: s.many.lane, steady: s.steady.lane, rough: s.rough.lane })
  const element = <Room answer={spine(PLAN)} left={lanesOf(left)} right={lanesOf(right)} table={{ steady: table.lane, rough: table.lane }} />
  const view = render(element)
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: copy.probabilityComparedLabel }))
  await user.click(await screen.findByRole('option', { name: KEPT.name }))
  await waitFor(() => expect(right.many.request, '[test setup] the kept what-if asked its run').toHaveBeenCalled())
  return { view, element, right }
}

const isRuleWords = (s: string) => /With (Guardrails|Floor and Ceiling)/.test(s)

describe('Gap 9’s U7: the rule reading’s one announcement', () => {
  it('a side’s rule reading landing is spoken once (its row and its price figure), from the Shell’s polite region; only that side; a re-render speaks nothing', async () => {
    const { view, element, right } = await openKeptOnRight()
    // In flight: the row holds its seat, saying it is loading, and nothing is spoken.
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('With Guardrails: Loading…')
    // The recorder is armed BEFORE the landing.
    const rec = armRecorder()
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) w.resolve(landedWithRule(w.req))
      for (const l of [right.steady, right.rough]) for (const w of l.waiting.splice(0)) w.resolve(noRows())
    })
    // The kept what-if's own words: its side, its row, then its caption's first sentence (its price figure, naming its
    // own side, never "your plan").
    const words = 'With rails: With Guardrails: 9 of 10. With Guardrails, the typical future spends 85% of what this what-if spends when Alex is 90.'
    await waitFor(() => expect(rec.spoken, `spoken: ${JSON.stringify(rec.spoken)}`).toContain(words))
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('With Guardrails: 9 of 10')
    // A re-render over the same reading speaks nothing more.
    view.rerender(element)
    act(() => appModel.update((d) => ({ ...d })))
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords), `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([words])
    expect(rec.spoken.join(' '), 'your plan’s unchanged reading is never re-spoken').not.toContain('Your plan:')
    expect(document.querySelector('main > [role="status"][aria-live="polite"]'), 'the Shell’s status region').not.toBeNull()
  })

  it('a what-if run that errors over a styled plan speaks no rule reading at all', async () => {
    const { right } = await openKeptOnRight()
    const rec = armRecorder()
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) w.resolve({ kind: 'error', reason: '[test] the worker died' })
      for (const l of [right.steady, right.rough]) for (const w of l.waiting.splice(0)) w.resolve(noRows())
    })
    await waitFor(() => expect(screen.getByText(copy.workbenchRailError)).toBeInTheDocument())
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords), `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([])
  })
})
