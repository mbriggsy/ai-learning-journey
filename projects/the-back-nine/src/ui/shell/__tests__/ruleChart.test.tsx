// @vitest-environment jsdom
/**
 * Gap 9's U8, Retirement Details' rule chart through the real shell over held lanes (the cross-builder test's and the
 * rule announcement's pattern): your plan's RULE LANE is asked only on Retirement Details, once per committed answer,
 * both futures on the rule track; the side's style rides to the chart menu from the Shell before any rule row lands; the
 * landed rows draw the Guardrails pair's words; and a planted throw in the lane's rule pass (the engine's own test-only
 * `_spendingRulePlant`, held to test callers by `spendingRulePass.test.ts`' consumer pin) shows R16's unread words and
 * never the nothing-fired sentence. The engine runs on the test's thread here, on each lane's own request.
 *
 * The lane's rows are tagged with the lane's own facts, so a lane that stops in another year than the table beside it is
 * drawn at its own. The table's run asks for its lane at the entered year; `lane.which` has it asked at the headline year.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import userEvent from '@testing-library/user-event'
import { simulate } from '@engine/simulate'
import type { EngineRunRequest, LaneResult } from '@store/runLanes'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { SimulationResult } from '@shared/model'
import type { TableLanes } from '../Shell'
import { RoutedShell } from './routedShell'
import { appModel } from '../../appModel'
import { DEV_SEEDS } from '../../devSeeds'
import { STYLED_WORKING } from '../../__tests__/styledAnswers'
import { copy, slots } from '../../copy'

const lane = vi.hoisted(() => ({ which: 'entered' as 'entered' | 'headline' }))
vi.mock('../../workbench/tableRun', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../workbench/tableRun')>()
  const tableRunFor: typeof real.tableRunFor = (answer) => {
    const run = real.tableRunFor(answer)
    const rule = answer.kind === 'date' && lane.which === 'headline' ? real.styleLaneFor(answer, 'headline') : undefined
    return run.kind === 'run' && rule !== undefined ? { ...run, rule } : run
  }
  return { ...real, tableRunFor }
})

vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
afterEach(() => {
  lane.which = 'entered'
  cleanup()
})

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
/** A held request answered by the engine itself (the plant, where asked, on its own params). */
const run = (req: EngineRunRequest, plant = false): LaneResult<SimulationResult> => ({
  kind: 'ok',
  value: simulate(plant ? { ...req.params, _spendingRulePlant: { pathIndex: 0, fault: 'throw' } } : req.params, req.seed, req.options) as unknown as SimulationResult,
})

const PLAN: ScenarioDraft = { ...DEV_SEEDS.budgetguardrails, seed: SEED }
const spine = (draft: ScenarioDraft): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 's1',
    result: { headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 }, seed: SEED, distribution: { terminalValuesReal: [] } },
  }) as unknown as ModelAnswer

function Room(props: { readonly table: TableLanes; readonly rule: TableLanes; readonly route: 'probability' | 'retirement-details'; readonly answer: ModelAnswer }) {
  const snap = useSyncExternalStore(appModel.subscribe, appModel.getSnapshot)
  return (
    <RoutedShell
      initialRoute={{ module: 'retirement', page: 'analysis', tab: props.route }}
      save={{ kind: 'clean' }}
      snapshot={{ ...snap, answer: props.answer }}
      model={appModel}
      lanes={props.table}
      ruleLanes={props.rule}
      wallCalendarYear={snap.draft.startCalendarYear}
    />
  )
}

const draftOf = (answer: ModelAnswer): ScenarioDraft => {
  if (answer.kind !== 'headline' && answer.kind !== 'date') throw new Error('[test setup] a final answer')
  return answer.draft
}

function mount(route: 'probability' | 'retirement-details', answer: ModelAnswer = spine(PLAN)) {
  act(() => appModel.update(() => draftOf(answer)))
  const steady = heldLane()
  const rough = heldLane()
  const ruleSteady = heldLane()
  const ruleRough = heldLane()
  render(<Room table={{ steady: steady.lane, rough: rough.lane }} rule={{ steady: ruleSteady.lane, rough: ruleRough.lane }} route={route} answer={answer} />)
  return { steady, rough, ruleSteady, ruleRough }
}

/** The table's two plan-as-entered lanes answered by the engine. */
async function landTable(l: ReturnType<typeof mount>): Promise<void> {
  await waitFor(() => expect(l.steady.request).toHaveBeenCalled())
  await act(async () => {
    for (const lane of [l.steady, l.rough]) for (const w of lane.waiting.splice(0)) w.resolve(run(w.req))
  })
}

async function pickChart(label: string): Promise<void> {
  const user = userEvent.setup()
  const panel = document.querySelector('[data-analysis-panel="retirement-details"]')!
  await user.click(panel.querySelector('h2 button')!)
  await user.click(await screen.findByRole('menuitemradio', { name: label }))
}

describe('Gap 9’s U8: your plan’s rule lane and its chart, through the real shell', () => {
  it('the rule lane is asked only on Retirement Details, once, both futures on the rule track keeping the plan’s rule', async () => {
    const l = mount('probability')
    await landTable(l)
    await new Promise((r) => setTimeout(r, 20))
    expect(l.ruleSteady.request, 'Probability asks no rule lane').not.toHaveBeenCalled()
    cleanup()
    const r = mount('retirement-details')
    await landTable(r)
    await waitFor(() => expect(r.ruleSteady.request).toHaveBeenCalledTimes(1))
    expect(r.ruleRough.request).toHaveBeenCalledTimes(1)
    for (const lane of [r.ruleSteady, r.ruleRough]) {
      const req = lane.request.mock.calls[0]![0]
      expect(req.options?.ledgerTrack).toBe('rule')
      expect(req.params.spendingRule?.style).toBe('guardrails')
    }
  })

  it('the menu offers "Guardrails on your plan" before any rule row lands; the landed rows draw the pair’s headings and words', async () => {
    const l = mount('retirement-details')
    await landTable(l)
    await waitFor(() => expect(l.ruleSteady.request).toHaveBeenCalled())
    await pickChart(slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase()))
    // Still in flight: the waiting words, no chart.
    expect(screen.getByText(copy.analysisRunsWaiting)).toBeInTheDocument()
    await act(async () => {
      for (const lane of [l.ruleSteady, l.ruleRough]) for (const w of lane.waiting.splice(0)) w.resolve(run(w.req))
    })
    await waitFor(() => expect(screen.getByRole('heading', { name: copy.rdRuleCheckTitle })).toBeInTheDocument())
    expect(screen.getByRole('group', { name: copy.rdRuleCheckTitle })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: copy.rdRuleTakenGuardrails })).toBeInTheDocument()
    // The pair's one lead paragraph above both charts: the explainer naming the check, then the warning; the check's group
    // takes it as its description.
    const lead = screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true)
    expect(lead.textContent?.startsWith(copy.rdRuleExplainerLead)).toBe(true)
    // A calculated start: the bars rest at 100% (the council of 2026-12-13, wf_94381d87-c55).
    expect(lead.textContent?.endsWith(slots.rdRuleBarDoesntShow('100', null))).toBe(true)
    expect(screen.getByRole('group', { name: copy.rdRuleCheckTitle })).toHaveAccessibleDescription(expect.stringContaining(slots.rdRuleBarDoesntShow('100', null)))
    // The steady future: the rule never acts on a steady market (a calculated starting rate).
    expect(screen.getByText(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan))).toBeInTheDocument()
    expect(screen.queryByText(copy.rdRuleNothingFired)).toBeNull()
  })

  it.each([
    ['entered', 2035],
    ['headline', 2033],
  ] as const)('still working, the lane at the %s year: both charts start in %i, beside a table that stops in 2035', async (which, starts) => {
    lane.which = which
    const l = mount('retirement-details', STYLED_WORKING.sooner.answer)
    await landTable(l)
    expect(l.steady.request.mock.calls[0]![0].params.people.map((p) => p.retirementAge), 'the table stops in 2035, Alex 67 and Sam 68').toEqual([67, 68])
    await waitFor(() => expect(l.ruleSteady.request).toHaveBeenCalled())
    await pickChart(slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase()))
    await act(async () => {
      for (const held of [l.ruleSteady, l.ruleRough]) for (const w of held.waiting.splice(0)) w.resolve(run(w.req))
    })
    await waitFor(() => expect(screen.getByRole('heading', { name: copy.rdRuleCheckTitle })).toBeInTheDocument())
    expect(screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true)).toHaveTextContent(`Both charts start in ${starts},`)
  })

  it('a planted throw in the lane’s rule pass shows R16’s unread words, never "nothing fired"', async () => {
    const l = mount('retirement-details')
    await landTable(l)
    await waitFor(() => expect(l.ruleSteady.request).toHaveBeenCalled())
    await pickChart(slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase()))
    await act(async () => {
      for (const w of l.ruleSteady.waiting.splice(0)) w.resolve(run(w.req))
      for (const w of l.ruleRough.waiting.splice(0)) w.resolve(run(w.req, true))
    })
    await waitFor(() => expect(screen.getByText(slots.probabilityRuleUnreadFailed(copy.spendStyleGuardrails))).toBeInTheDocument())
    expect(screen.queryByText(copy.rdRuleNothingFired)).toBeNull()
    expect(screen.queryByRole('heading', { name: copy.rdRuleCheckTitle })).toBeNull()
  })
})
