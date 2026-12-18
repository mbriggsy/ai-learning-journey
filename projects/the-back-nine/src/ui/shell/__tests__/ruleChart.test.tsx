// @vitest-environment jsdom
/**
 * Gap 9's U8, Retirement Details' rule chart through the real shell over held lanes (the cross-builder test's and the
 * rule announcement's pattern): your plan's RULE LANE is asked once per committed answer, both futures on the rule track,
 * on Retirement Details, and on Snapshot and Health Care only while someone works and the answer reads the style (the
 * headline plan's KTD6); the side's style rides to the chart menu from the Shell before any rule row lands; the landed rows
 * draw the Guardrails pair's words; and a planted throw in the lane's rule pass (the engine's own test-only
 * `_spendingRulePlant`, held to test callers by `spendingRulePass.test.ts`' consumer pin) shows R16's unread words and
 * never the nothing-fired sentence. The engine runs on the test's thread here, on each lane's own request.
 *
 * The lane's rows are tagged with the lane's own facts, so a lane that stops in another year than the table beside it is
 * drawn at its own: the headline year, where the answer reads the style.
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
import { STYLED_ENTERED, STYLED_WORKING, UNSTYLED } from '../../__tests__/styledAnswers'
import { copy, slots } from '../../copy'
import type { Route } from '../routes'

vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
afterEach(() => {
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

type Page = 'probability' | 'retirement-details' | 'snapshot' | 'health-care'
const ROUTE: Readonly<Record<Page, Route>> = {
  probability: { module: 'retirement', page: 'analysis', tab: 'probability' },
  'retirement-details': { module: 'retirement', page: 'analysis', tab: 'retirement-details' },
  snapshot: { module: 'dashboard', page: 'snapshot' },
  'health-care': { module: 'retirement', page: 'health-care' },
}

function Room(props: { readonly table: TableLanes; readonly rule: TableLanes; readonly route: Page; readonly answer: ModelAnswer }) {
  const snap = useSyncExternalStore(appModel.subscribe, appModel.getSnapshot)
  return (
    <RoutedShell
      initialRoute={ROUTE[props.route]}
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

function mount(route: Page, answer: ModelAnswer = spine(PLAN)) {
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

/** The panel's Market select, set to one future. */
async function pickFuture(label: string): Promise<void> {
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: copy.taxStratMarketLabel }))
  await user.click(await screen.findByRole('option', { name: label }))
}

const shownFuture = (): string => screen.getByRole('combobox', { name: copy.taxStratMarketLabel }).textContent ?? ''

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
    // The pick, made while the rows were in flight, opened the shared future on the rough market (council G: a calculated
    // start, its rough market not refused by its request). The pair's one lead paragraph above both charts: the rough
    // market's scope, the explainer naming the check, then the warning; the check's group takes it as its description.
    const leadOf = () => screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true)
    expect(screen.getByRole('combobox', { name: copy.taxStratMarketLabel })).toHaveTextContent(copy.workbenchViewRough)
    expect(leadOf().textContent?.startsWith(`${slots.rdRuleRoughLead(copy.spendStyleGuardrails)} ${copy.rdRuleExplainerLead}`)).toBe(true)
    // A calculated start: the bars rest at 100% (the council of 2026-12-13, wf_94381d87-c55).
    expect(leadOf().textContent?.endsWith(slots.rdRuleBarDoesntShow('100', null))).toBe(true)
    expect(screen.getByRole('group', { name: copy.rdRuleCheckTitle })).toHaveAccessibleDescription(expect.stringContaining(slots.rdRuleBarDoesntShow('100', null)))
    // The steady market, picked: the lead opens on the fact that the rule never acts there (a calculated starting rate),
    // and the group hears it as its description.
    await pickFuture(copy.workbenchViewSteady)
    const steady = slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, copy.spendStyleGuardrails, true)
    await waitFor(() => expect(leadOf().textContent?.startsWith(`${steady} ${copy.rdRuleExplainerLead}`)).toBe(true))
    expect(screen.getByRole('group', { name: copy.rdRuleCheckTitle })).toHaveAccessibleDescription(expect.stringContaining(steady))
    expect(screen.queryByText(copy.rdRuleNothingFired)).toBeNull()
  })

  it('Snapshot and Health Care ask the lane only while someone works and the answer reads the style; every other answer asks what it did', async () => {
    const asked = async (route: Page, answer: ModelAnswer): Promise<number> => {
      const l = mount(route, answer)
      await landTable(l)
      await new Promise((r) => setTimeout(r, 20))
      const n = l.ruleSteady.request.mock.calls.length + l.ruleRough.request.mock.calls.length
      cleanup()
      return n
    }
    for (const route of ['snapshot', 'health-care'] as const) {
      expect(await asked(route, STYLED_WORKING.sooner.answer), `${route}, dateguardrails: both futures, once`).toBe(2)
      expect(await asked(route, UNSTYLED.working as ModelAnswer), `${route}, no style`).toBe(0)
      expect(await asked(route, STYLED_ENTERED.essentials.answer), `${route}, the essentials’ own date: the style is not read`).toBe(0)
      expect(await asked(route, STYLED_ENTERED.dateFailed.answer), `${route}, a style not worked out`).toBe(0)
      expect(await asked(route, spine(PLAN)), `${route}, all retired`).toBe(0)
    }
    expect(await asked('probability', STYLED_WORKING.sooner.answer), 'Probability asks none').toBe(0)
  })

  it('still working, the lane at the headline year: both charts start in 2033, your date with your Guardrails, beside a table that stops in 2035', async () => {
    const l = mount('retirement-details', STYLED_WORKING.sooner.answer)
    await landTable(l)
    expect(l.steady.request.mock.calls[0]![0].params.people.map((p) => p.retirementAge), 'the table stops in 2035, Alex 67 and Sam 68').toEqual([67, 68])
    await waitFor(() => expect(l.ruleSteady.request).toHaveBeenCalled())
    await pickChart(slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase()))
    await act(async () => {
      for (const held of [l.ruleSteady, l.ruleRough]) for (const w of held.waiting.splice(0)) w.resolve(run(w.req))
    })
    expect(l.ruleSteady.request.mock.calls[0]![0].params.people.map((p) => p.retirementAge), 'the lane stops in 2033, Alex 65 and Sam 66').toEqual([65, 66])
    await waitFor(() => expect(screen.getByRole('heading', { name: copy.rdRuleCheckTitle })).toBeInTheDocument())
    expect(screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true)).toHaveTextContent(
      'Both charts start in 2033, your date with your Guardrails. The dashed line is your plan without Guardrails from that same year.',
    )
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

describe('Council G: a rule chart picked from the menu opens on the rough market, through the one shared future', () => {
  const GUARDRAILS_OF = slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase())
  const INCOME_OF = slots.rdIncomeSourcesOf(copy.probabilityPlanTitle.toLowerCase())
  const landRule = async (l: ReturnType<typeof mount>): Promise<void> => {
    await waitFor(() => expect(l.ruleSteady.request).toHaveBeenCalled())
    await act(async () => {
      for (const lane of [l.ruleSteady, l.ruleRough]) for (const w of lane.waiting.splice(0)) w.resolve(run(w.req))
    })
  }

  it('a calculated start, the rows landed: the pick moves the future to Rough; a Steady pick holds until the next pick from the menu, which moves it again', async () => {
    const l = mount('retirement-details')
    await landTable(l)
    await landRule(l)
    expect(shownFuture(), 'the tab opens on the steady market').toContain(copy.workbenchViewSteady)
    await pickChart(GUARDRAILS_OF)
    await waitFor(() => expect(shownFuture()).toContain(copy.workbenchViewRough))
    await pickFuture(copy.workbenchViewSteady)
    await waitFor(() => expect(shownFuture()).toContain(copy.workbenchViewSteady))
    // Nothing moves it back on its own: the rule chart stays on the steady market, its lead the never-acts fact.
    await new Promise((r) => setTimeout(r, 20))
    expect(shownFuture()).toContain(copy.workbenchViewSteady)
    expect(screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true).textContent?.startsWith(slots.rdRuleSteadyNeverActs(copy.probabilityRuleSelfPlan, copy.spendStyleGuardrails, true))).toBe(true)
    // A pick of another chart leaves the future as it is; the next pick of the rule chart moves it again.
    await pickChart(INCOME_OF)
    expect(shownFuture()).toContain(copy.workbenchViewSteady)
    await pickChart(GUARDRAILS_OF)
    await waitFor(() => expect(shownFuture()).toContain(copy.workbenchViewRough))
  })

  it('a typed start never moves the future: its chart opens on the steady market, where only a typed share can act', async () => {
    const typed: ScenarioDraft = { ...PLAN, spendingStyle: { ...PLAN.spendingStyle!, startingRate: 0.08 } as ScenarioDraft['spendingStyle'] }
    const l = mount('retirement-details', spine(typed))
    await landTable(l)
    await landRule(l)
    await pickChart(GUARDRAILS_OF)
    await waitFor(() => expect(screen.getByRole('heading', { name: copy.rdRuleCheckTitle })).toBeInTheDocument())
    expect(shownFuture()).toContain(copy.workbenchViewSteady)
    expect(screen.getByText((_, el) => el?.hasAttribute('data-rd-rule-lead') === true).textContent).not.toContain('never moves spending')
  })
})
