// @vitest-environment jsdom
/**
 * THE CROSS-BUILDER TEST (map gap 9, `docs/plans/features/reacting-spending-build-spec.md`, KTD10, R10, R23; U5 step 7):
 * for a plan that HOLDS a spending style, each run the app builds from the draft, and whether it carries the rule. A run
 * carries it only where its reading is shown: the headline, every date candidate, and on the retired route both sides of
 * Probability, whatever they show: the tray's what-if, a kept what-if, and Recommended (on the date route a what-if side
 * shows no rule reading, R12, so its run is stripped whatever its caller asks). Every other run is the plan as entered: the
 * solve (nothing of the style anywhere in its request, and a fingerprint that must EQUAL the same plan's without the style,
 * so choosing a style never marks a saved recommendation out of date), Stress Test's copies,
 * the Social Security comparison, Tax Strategies' slots, Cash Flows' own slot, the rows-only reader (the copay gate,
 * calibration's run without conversions), the copay count, the conversion counter, the health line's plan run and every
 * table lane (the plan's own and a kept copy's alike). And since U8 the RULE LANE (KTD8): present, keeping the side's own
 * rule, on a carried side (the plan, the tray's what-if, a kept what-if, Recommended), and absent on every other run.
 *
 * Each run is read THROUGH ITS OWN CALLER where a test can reach it (insight 093: a test of the shared strip proves
 * nothing about a caller that forgot to call it): the store's two runs through `createMemoryModel` over the app's own
 * builders and a recording engine client; Probability's two sides through the real shell over held lanes; the solve,
 * the stresses, the counter, the tables and the date candidates through their own builders. The Shell's remaining slots
 * and builds (Tax Strategies, the claims, Cash Flows' own slot, the rows-only, copay and plan-meta builds) make their own
 * default lanes, which in jsdom would run the engine on the test's thread (insight 207), so their stated choice is read
 * off the Shell's source and the builder is read with that choice.
 *
 * The engine's own two strips (the spend solve's probes, the date sweep's band re-run) sit inside the engine and are
 * proven in `src/engine/__tests__/spendingRuleTrack.test.ts`; this file proves the draft-built request each starts from
 * carries the rule (the headline's params, every candidate), which is what makes those strips load-bearing.
 *
 * The styled drafts are built here from existing seeds, so this file does not depend on the rule seeds of U5 step 5.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import userEvent from '@testing-library/user-event'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { buildSolveRequest } from '@intake/solveDispatch'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { StressChoice } from '@intake/stress'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { acaEnhancedSubsidyStatus } from '@engine/constants'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { createMemoryModel } from '@store/memoryModel'
import type { EngineClient } from '@store/engineClient'
import type { EngineRunRequest, LaneResult } from '@store/runLanes'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type {
  DateOffsetReading,
  DateSearchOutcome,
  HealthReadout,
  HealthReadoutYear,
  KeptWhatIfV6,
  SavedRecommendationV3,
  SimulationParams,
  SimulationResult,
  SpendingRule,
  WhatIfLeverV6,
} from '@shared/model'
import type { TableLanes } from '../shell/Shell'
import { PAGES, RoutedShell } from '../shell/__tests__/routedShell'
import type { RailRecommendation } from '../workbench/useWhatIf'
import { recommendationBundle } from '../workbench/railChrome'
import { whatIfRunFor, type CopyRun, type WhatIfSlotLanes } from '../workbench/whatIfRun'
import { stressRunFor } from '../workbench/stressRun'
import { tableRunFor } from '../workbench/tableRun'
import { conversionCounterRequest } from '../healthSheetChrome'
import { claimStrategies } from '../screens/retirement/socialSecurityView'
import { appModel } from '../appModel'
import { DEV_SEEDS } from '../devSeeds'
import { STYLED_WORKING } from './styledAnswers'
import { copy } from '../copy'

const SEED = 0xbada55
const BALANCES_YEAR = 2026
const hasRule = (p: SimulationParams): boolean => 'spendingRule' in p

// ── The styled plans, each from an existing seed's own figures ──────────────────────────────────────────────────────
/** A retired couple with a budget, on Guardrails at the defaults: the rule holds the entered medical (KTD3). */
const RETIRED_BUDGET: ScenarioDraft = { ...DEV_SEEDS.budget, spendingStyle: guardrailsAtDefaults() }
/** A retired couple with no budget, on Floor and Ceiling with a hold figure of 60% of the spending (U4's own figure,
 *  `scripts/measure-spending-rule.ts`' `HOLD_SHARE`). */
const HOLD = 0.6 * DEV_SEEDS.retired.annualSpendingReal!
const RETIRED_HOLD: ScenarioDraft = { ...DEV_SEEDS.retired, spendingStyle: floorCeilingAtDefaults(), holdFigureReal: HOLD }
/** A working couple with a budget, on Guardrails. */
const WORKING_BUDGET: ScenarioDraft = { ...DEV_SEEDS.dip, spendingStyle: guardrailsAtDefaults() }
/** `health` (the conversion counter's household) with a style and a hold figure. */
const HEALTH_HOLD: ScenarioDraft = { ...DEV_SEEDS.health, spendingStyle: floorCeilingAtDefaults(), holdFigureReal: 0.6 * DEV_SEEDS.health.annualSpendingReal! }

/** The rule each styled plan builds, from the spec (KTD1, KTD3), never from the builder. */
const RULE_OF = (d: ScenarioDraft): SpendingRule =>
  d.budget !== undefined
    ? { ...d.spendingStyle!, ...(d.health.oopMedicalAnnual !== undefined ? { heldMedicalReal: d.health.oopMedicalAnnual } : {}) }
    : { ...d.spendingStyle!, holdFigureReal: d.holdFigureReal! }

it('[setup] each styled plan builds the rule on its own run, so every "carries none" below has a rule to strip', () => {
  for (const d of [RETIRED_BUDGET, RETIRED_HOLD, HEALTH_HOLD]) expect(buildSpineParams(d)?.spendingRule).toEqual(RULE_OF(d))
  expect(buildDateInput(WORKING_BUDGET)?.params.spendingRule).toEqual(RULE_OF(WORKING_BUDGET))
})

// ── Answers the shell and the builders read (the what-if tests' hand-built shapes) ─────────────────────────────────
const spine = (draft: ScenarioDraft): ModelAnswer =>
  ({
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 's1',
    result: { headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 }, seed: SEED, distribution: { terminalValuesReal: [] } },
  }) as unknown as ModelAnswer
function dated(draft: ScenarioDraft, offset: number): ModelAnswer {
  const curve: DateOffsetReading[] = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) =>
    offsetReading({ offsetYears: y, survivalFraction: Math.min(1, 0.8 + y * 0.01) }, DATE_SEARCH_PATHS.final),
  )
  const track = { kind: 'confirmed-date', offsetYears: offset, grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 }, nonMonotoneOffsets: [], curve }
  const outcome = { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: SEED, lifestyle: track, floor: track, band: { offsetYears: offset, track: 'lifestyle' } } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey: 'k1' } as ModelAnswer
}
type RunArm = Extract<CopyRun<{ readonly kind: string }>, { kind: 'run' }>
function runOf<R extends { readonly kind: string }>(run: CopyRun<R>): RunArm {
  if (run.kind !== 'run') throw new Error(`[test setup] not a run: ${JSON.stringify(run)}`)
  return run
}
const lanesOf = (run: RunArm): SimulationParams[] => (['steady', 'rough'] as const).flatMap((v) => (run.views[v].kind === 'run' ? [run.views[v].request.params] : []))

// ── The store's two runs, through the app's own builders and a recording client ────────────────────────────────────
/** What the store sends the engine for a draft: the spine run's params, or the date search's input params. */
async function storeRequest(draft: ScenarioDraft): Promise<SimulationParams> {
  const sent: SimulationParams[] = []
  const calm = { kind: 'calm-error', reason: '[test] recorded' } as const
  const client: EngineClient = {
    runningInWorker: true,
    reset: () => {},
    engine: {
      ping: async () => 'pong' as const,
      run: async (params) => {
        sent.push(params)
        return calm
      },
      setLatestEpoch: async () => {},
      runDateSearch: async (input) => {
        sent.push(input.params)
        return calm
      },
      runTwoArm: async () => calm,
      runSpendSolve: async () => calm,
      setLatestSpendEpoch: async () => {},
      runSolve: async () => calm,
    },
  }
  const model = createMemoryModel({ client, builders: { buildSpineParams, buildDateInput, buildSolveDispatch: () => 'spine-unready' } })
  model.update(() => draft)
  await model.recompute('final')
  expect(sent, '[test setup] the store sent one run').toHaveLength(1)
  return sent[0]!
}

// ── Probability's two sides, through the real shell over held lanes ─────────────────────────────────────────────────
vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
afterEach(cleanup)

interface Held {
  readonly req: EngineRunRequest
  readonly resolve: (r: LaneResult<SimulationResult>) => void
}
function heldLane() {
  const waiting: Held[] = []
  const request = vi.fn((req: EngineRunRequest) => new Promise<LaneResult<SimulationResult>>((resolve) => waiting.push({ req, resolve })))
  return { lane: { request }, request }
}
function slotLanes() {
  const many = heldLane()
  const steady = heldLane()
  const rough = heldLane()
  const ruleSteady = heldLane()
  const ruleRough = heldLane()
  const lanes: WhatIfSlotLanes = { many: many.lane, steady: steady.lane, rough: rough.lane, ruleSteady: ruleSteady.lane, ruleRough: ruleRough.lane }
  return { lanes, many, steady, rough, ruleSteady, ruleRough }
}

const KEPT: KeptWhatIfV6 = { id: 'kept-less', name: 'Spend less', levers: [{ kind: 'spending', op: 'total', annualSpendingReal: RETIRED_HOLD.annualSpendingReal! - 6_000 }] }
const RECORD = {
  action: { candidateId: 'opaque', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'], rothConversion: { kind: 'none' } },
} as unknown as SavedRecommendationV3

function Room(props: { readonly answer: ModelAnswer; readonly left: WhatIfSlotLanes; readonly right: WhatIfSlotLanes; readonly table: TableLanes; readonly recommendation?: RailRecommendation }) {
  const snap = useSyncExternalStore(appModel.subscribe, appModel.getSnapshot)
  return (
    <RoutedShell
      initialRoute={PAGES.probability}
      save={{ kind: 'none' }}
      snapshot={{ ...snap, answer: props.answer }}
      model={appModel}
      lanes={props.table}
      whatIfLanes={props.left}
      compareLanes={props.right}
      wallCalendarYear={snap.draft.startCalendarYear}
      {...(props.recommendation !== undefined ? { recommendation: props.recommendation, recordCard: { record: props.recommendation.record, status: { current: props.recommendation.current } as never } } : {})}
    />
  )
}
function mountShell(recommendation?: RailRecommendation) {
  const draft: ScenarioDraft = { ...RETIRED_HOLD, seed: SEED, keptWhatIfs: [KEPT] }
  act(() => appModel.update(() => draft))
  const left = slotLanes()
  const right = slotLanes()
  const table = heldLane()
  render(<Room answer={spine(draft)} left={left.lanes} right={right.lanes} table={{ steady: table.lane, rough: table.lane }} {...(recommendation !== undefined ? { recommendation } : {})} />)
  return { left, right, table }
}
async function pick(label: string, option: string): Promise<void> {
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: option }))
}
/** Every request a side's slot sent: its many-futures run, its two table lanes and its rule lane's two futures (U8). */
const sideRequests = (side: ReturnType<typeof slotLanes>) => ({
  many: side.many.request.mock.calls.map((c) => c[0].params),
  lanes: [...side.steady.request.mock.calls, ...side.rough.request.mock.calls].map((c) => c[0].params),
  rule: [...side.ruleSteady.request.mock.calls, ...side.ruleRough.request.mock.calls].map((c) => c[0]),
})
/** A run's rule lane's requests (its two futures), or none. */
const ruleLaneOf = (run: { readonly kind: string; readonly rule?: { readonly views: Readonly<Record<'steady' | 'rough', { readonly kind: string; readonly request?: EngineRunRequest }>> } }): EngineRunRequest[] =>
  run.rule === undefined ? [] : (['steady', 'rough'] as const).flatMap((v) => (run.rule!.views[v].request !== undefined ? [run.rule!.views[v].request!] : []))

/** The tray's what-if: a spending total typed under the hold figure (the U5 scenario: such a copy still builds a rule)
 *  and refreshed. */
async function trayWhatIf(): Promise<ReturnType<typeof slotLanes>> {
  const { left } = mountShell()
  fireEvent.click(screen.getByRole('button', { name: copy.trayHandle }))
  const tray = document.getElementById('b9-action-items') as HTMLElement
  const box = within(tray)
    .getAllByLabelText(copy.workbenchRailSpendTotalLabel)
    .find((el) => el instanceof HTMLInputElement && el.type === 'text')!
  act(() => box.focus())
  fireEvent.change(box, { target: { value: String(HOLD - 6_000) } })
  act(() => box.blur())
  fireEvent.click(within(tray).getByRole('button', { name: copy.trayRefresh }))
  await waitFor(() => expect(left.many.request, '[test setup] the tray asked its run').toHaveBeenCalled())
  return left
}

// ── The Shell's stated choices for the slots and builds whose lanes a test cannot hold ─────────────────────────────
const SHELL = readFileSync(resolve(__dirname, '../shell/Shell.tsx'), 'utf8')
/** Each `useSlotRun({...})` call's tag and its `keepRule` argument, as written. */
const slotChoices = (): Record<string, string> =>
  Object.fromEntries(
    [...SHELL.matchAll(/useSlotRun\(\{([^\n]*)\}\)/g)].map((m) => {
      const tag = /tag: ([^,]+),/.exec(m[1]!)?.[1] ?? '?'
      const keep = /keepRule: ([^,}]+?)\s*$/.exec(m[1]!)?.[1] ?? '(none)'
      return [tag, keep]
    }),
  )

// ── The rows ─────────────────────────────────────────────────────────────────────────────────────────────────────────
interface Row {
  readonly run: string
  readonly carries: boolean
  /** The requests the run sends; with `carries`, the rule each must carry. */
  readonly requests: () => Promise<readonly SimulationParams[]>
  readonly rule?: SpendingRule
}
const STRESS_LOWER: StressChoice = { id: 'lower-returns', size: 1 }
const STRESS_SS: StressChoice = { id: 'social-security', size: 20 }
const ACA: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
/** Within the ACA freshness window so a clean household builds (solveDispatch.test.ts' convention). */
const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5
/** `health`'s four marketplace years, each converting $20,000 past the line (planAsEnteredStrips.test.ts' readout). */
const COUNTER_READOUT: HealthReadout = {
  byYear: [0, 1, 2, 3].map(
    (t): HealthReadoutYear => ({
      yearsFromNow: t + 1,
      acaNetPremiumP50: 20_000,
      medicareBaseP50: 0,
      irmaaSurchargeP50: 0,
      medicareExtrasP50: 0,
      medicareEnrolledP50: 0,
      acaMagiP50: 90_000,
      irmaaMagiP50: 85_000,
      ssBenefitP50: 0,
      taxPaidP50: 5_400,
      conversionP50: 20_000,
      overCliffFraction: 1,
      acaPricedFraction: 1,
      cohortFraction: 1,
    }),
  ),
} as HealthReadout

const ROWS: readonly Row[] = [
  // ── Carried ──
  { run: 'the headline (the store’s spine run)', carries: true, rule: RULE_OF(RETIRED_BUDGET), requests: async () => [await storeRequest(RETIRED_BUDGET)] },
  { run: 'the date search’s input (the store’s date run)', carries: true, rule: RULE_OF(WORKING_BUDGET), requests: async () => [await storeRequest(WORKING_BUDGET)] },
  {
    run: 'every date candidate, at each offset of the window',
    carries: true,
    rule: RULE_OF(WORKING_BUDGET),
    requests: async () => {
      const input = buildDateInput(WORKING_BUDGET)!
      return Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) => buildCandidateParams(input, y, DATE_SEARCH_PATHS.final))
    },
  },
  { run: 'the tray’s what-if (the left side, the household’s own; spending typed under the hold figure)', carries: true, rule: RULE_OF(RETIRED_HOLD), requests: async () => sideRequests(await trayWhatIf()).many },
  // ── U8's rule lane, on a carried side: the same two named futures, on the rule track, keeping the side's own rule ──
  {
    run: 'the plan’s own rule lane (U8), both futures on the rule track',
    carries: true,
    rule: RULE_OF(RETIRED_BUDGET),
    requests: async () => {
      const lane = ruleLaneOf(tableRunFor(spine(RETIRED_BUDGET)))
      expect(lane.map((r) => r.options?.ledgerTrack), 'on the rule track').toEqual(['rule', 'rule'])
      return lane.map((r) => r.params)
    },
  },
  {
    run: 'the tray’s what-if’s rule lane (U8), through the slot’s own lanes',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => {
      const tray = await trayWhatIf()
      await waitFor(() => expect(tray.ruleSteady.request, '[test setup] the tray asked its rule lane').toHaveBeenCalled())
      const rule = sideRequests(tray).rule
      expect(rule.map((r) => r.options?.ledgerTrack), 'on the rule track').toEqual(['rule', 'rule'])
      return rule.map((r) => r.params)
    },
  },
  {
    run: 'a kept what-if’s rule lane (U8), its own copy’s rule',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => ruleLaneOf(runOf(whatIfRunFor(spine(RETIRED_HOLD), SEED, KEPT.levers, BALANCES_YEAR, true))).map((r) => r.params),
  },
  {
    run: 'a kept what-if on the compare side',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => {
      const { right } = mountShell()
      await pick(copy.probabilityComparedLabel, KEPT.name)
      return sideRequests(right).many
    },
  },
  {
    run: 'the Recommended pick on the left, as Probability lands on it',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => {
      const { left } = mountShell({ record: RECORD, current: true })
      await waitFor(() => expect(left.many.request, '[test setup] the record ran on landing').toHaveBeenCalled())
      expect(left.many.request.mock.calls[0]![0].params.drawdownPolicy, '[test setup] the run is the record’s').toBe('custom')
      return sideRequests(left).many
    },
  },
  {
    run: 'the Recommended pick on the compare side',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => {
      const { right } = mountShell({ record: RECORD, current: true })
      // The left lands on the Recommended pick; take it back to a new what-if, so the right picker offers it.
      await pick(copy.probabilityPickerLabel, copy.probabilityPickNew)
      await pick(copy.probabilityComparedLabel, copy.probabilityPickRecommended)
      await waitFor(() => expect(right.many.request, '[test setup] the right side ran the record').toHaveBeenCalled())
      expect(right.many.request.mock.calls.at(-1)![0].params.drawdownPolicy, '[test setup] the run is the record’s').toBe('custom')
      return sideRequests(right).many
    },
  },
  {
    // Retirement Details offers the rule's chart on this side from it.
    run: 'the Recommended pick’s rule lane, both futures on the rule track',
    carries: true,
    rule: RULE_OF(RETIRED_HOLD),
    requests: async () => {
      const { left } = mountShell({ record: RECORD, current: true })
      await waitFor(() => expect(left.ruleRough.request, '[test setup] the record asked its rule lane').toHaveBeenCalled())
      const rule = sideRequests(left).rule
      expect(rule.map((r) => r.options?.ledgerTrack), 'on the rule track').toEqual(['rule', 'rule'])
      expect(rule.map((r) => r.params.drawdownPolicy), '[test setup] the runs are the record’s').toEqual(['custom', 'custom'])
      return rule.map((r) => r.params)
    },
  },
  {
    run: 'a what-if’s many-futures run on the date route, asked to keep the rule (the tray’s builder)',
    carries: true,
    rule: RULE_OF(WORKING_BUDGET),
    requests: async () => [runOf(whatIfRunFor(dated(WORKING_BUDGET, 5), SEED, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, true)).many.params],
  },
  // ── The plan as entered ──
  {
    run: 'that what-if’s rows, its two table lanes',
    carries: false,
    requests: async () => lanesOf(runOf(whatIfRunFor(dated(WORKING_BUDGET, 5), SEED, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, true))),
  },
  {
    run: 'the solve (buildSolveRequest): its whole request, and a fingerprint equal to the same plan’s without the style',
    carries: false,
    requests: async () => {
      const styled = buildSolveRequest({ ...RETIRED_BUDGET, chosenGoal: 'leave-more' }, TODAY)
      const plain = buildSolveRequest({ ...DEV_SEEDS.budget, chosenGoal: 'leave-more' }, TODAY)
      if (typeof styled === 'string' || typeof plain === 'string') throw new Error(`[test setup] the budget seed builds a solve request: ${String(styled)}`)
      // Nowhere in the request, under any name the style goes by: the draft's, the run's, or its hold figure's.
      expect(JSON.stringify(styled), 'nothing of the style').not.toMatch(/spendingRule|spendingStyle|guardrails|floor-and-ceiling|holdFigure|heldMedical/i)
      const fingerprint = (r: typeof plain) => solverRunFingerprint(r.base, r.candidates, r.ranking, { seedA: r.seedA, tieTolerance: r.tieTolerance })
      expect(fingerprint(styled), 'the fingerprint is the unstyled plan’s').toBe(fingerprint(plain))
      return [styled.base]
    },
  },
  {
    run: 'the solve with someone still working, at the year the plan as entered stops, its fingerprint too',
    carries: false,
    requests: async () => {
      const answer = dated(WORKING_BUDGET, 5)
      if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup] a date answer')
      const styled = buildSolveRequest({ ...WORKING_BUDGET, chosenGoal: 'leave-more', seed: SEED }, TODAY, answer.outcome)
      const plain = buildSolveRequest({ ...DEV_SEEDS.dip, chosenGoal: 'leave-more', seed: SEED }, TODAY, answer.outcome)
      if (typeof styled === 'string' || typeof plain === 'string') throw new Error(`[test setup] the dip seed builds a solve request: ${String(styled)}`)
      expect(JSON.stringify(styled), 'nothing of the style').not.toMatch(/spendingRule|spendingStyle|guardrails|floor-and-ceiling|holdFigure|heldMedical/i)
      const fingerprint = (r: typeof plain) => solverRunFingerprint(r.base, r.candidates, r.ranking, { seedA: r.seedA, tieTolerance: r.tieTolerance })
      expect(fingerprint(styled), 'the fingerprint is the unstyled plan’s').toBe(fingerprint(plain))
      return [styled.base]
    },
  },
  {
    run: 'Stress Test’s copies where the answer does not read the style (one stress and combined, both routes)',
    carries: false,
    requests: async () =>
      [spine(RETIRED_BUDGET), dated(WORKING_BUDGET, 5)].flatMap((answer) =>
        [{ kind: 'one', choice: STRESS_LOWER } as const, { kind: 'combined', choices: [STRESS_SS, STRESS_LOWER] } as const].flatMap((ask) => {
          const run = runOf(stressRunFor(answer, SEED, ask))
          return [run.many.params, ...lanesOf(run)]
        }),
      ),
  },
  {
    run: 'every table lane: the plan’s own, and the tray’s and a kept what-if’s even where their many-futures run keeps the rule',
    carries: false,
    requests: async () => {
      const plan = tableRunFor(spine(RETIRED_BUDGET))
      if (plan.kind !== 'run') throw new Error('[test setup] the plan’s table builds')
      const own = (['steady', 'rough'] as const).flatMap((v) => (plan.views[v].kind === 'run' ? [plan.views[v].request.params] : []))
      const kept = runOf(whatIfRunFor(spine(RETIRED_HOLD), SEED, KEPT.levers, BALANCES_YEAR, true))
      expect(hasRule(kept.many.params), '[test setup] the kept copy’s many-futures run keeps the rule').toBe(true)
      const tray = await trayWhatIf()
      await waitFor(() => expect(tray.steady.request, '[test setup] the tray asked its rows').toHaveBeenCalled())
      return [...own, ...lanesOf(kept), ...sideRequests(tray).lanes]
    },
  },
  {
    run: 'the health line’s plan run (the subsidy-rules what-if on the date route, kept)',
    carries: false,
    requests: async () => {
      const run = runOf(whatIfRunFor(dated(WORKING_BUDGET, 5), SEED, [ACA], BALANCES_YEAR, true))
      if (run.health?.kind !== 'run') throw new Error('[test setup] a working household’s health line asks for the plan’s own run')
      return [run.health.planRun.params]
    },
  },
  {
    run: 'the conversion counter (conversionCounterRequest)',
    carries: false,
    requests: async () => {
      const req = conversionCounterRequest(HEALTH_HOLD, COUNTER_READOUT, SEED)
      if (req === null) throw new Error('[test setup] the counter run is owed on this readout')
      return [req.params]
    },
  },
  {
    run: 'the Shell’s slots that cannot be held here (Tax Strategies, Cash Flows’ own) and its rows-only, copay and plan-meta builds: each states the strip, and the builder strips',
    carries: false,
    requests: async () => {
      expect(slotChoices()).toEqual({
        'rightPick': 'true',
        "'cash-flows'": 'false',
        "'tax-winner'": 'false',
        "'tax-winner-styled'": 'true',
        "'tax-baseline'": 'false',
        "'claims-0'": 'true',
        "'claims-1'": 'true',
        "'claims-2'": 'true',
        "'claims-3'": 'true',
      })
      const builds = [...SHELL.matchAll(/whatIfRunFor\(([^()\n]*)\)/g)].map((m) => m[1]!.split(',').at(-1)!.trim())
      expect(builds, 'the rows-only, copay and plan-meta builds').toEqual(['false', 'false', 'false'])
      // The builder with the choice to strip, on the claims' own bundles, a Tax Strategies-shaped order, and both routes.
      const choices = claimStrategies(RETIRED_HOLD)
      if (choices.kind !== 'choices') throw new Error('[test setup] the retired couple, not yet claiming, has claim choices')
      const bundles: (readonly WhatIfLeverV6[])[] = [...choices.strategies.filter((s) => s.id !== 'plan').map((s) => s.bundle), [{ kind: 'withdrawal-order', policy: 'taxable-first' }]]
      return [spine(RETIRED_HOLD), dated(WORKING_BUDGET, 5)].flatMap((answer) => bundles.flatMap((b) => {
        const run = whatIfRunFor(answer, SEED, b, BALANCES_YEAR, false)
        return run.kind === 'run' ? [run.many.params, ...lanesOf(run)] : []
      }))
    },
  },
]

describe('for a plan that holds a style, each draft-built run, and whether it carries the rule (KTD10)', () => {
  it.each(ROWS.map((r) => [r.run, r] as const))('%s', async (_name, row) => {
    const requests = await row.requests()
    expect(requests.length, '[test setup] the run sent requests').toBeGreaterThan(0)
    for (const [i, p] of requests.entries()) {
      expect(hasRule(p), `${row.run}, request ${i + 1} of ${requests.length}: ${row.carries ? 'carries the rule' : 'is the plan as entered'}`).toBe(row.carries)
      if (row.carries) expect(p.spendingRule, `${row.run}, request ${i + 1}: the plan’s own rule`).toEqual(row.rule)
    }
  })
})

describe('Social Security’s choices: the odds keep the plan’s style, the dollars never do', () => {
  it('each choice’s many futures carry the style; its year rows are the ones a stripped run asks for; with no style, the whole run is one either way', () => {
    const choices = claimStrategies(RETIRED_HOLD)
    if (choices.kind !== 'choices') throw new Error('[test setup]')
    const bundles = choices.strategies.filter((s) => s.id !== 'plan').map((s) => s.bundle)
    expect(bundles.length, '[test setup]').toBeGreaterThan(1)
    for (const b of bundles) {
      const [kept, stripped] = [true, false].map((keep) => runOf(whatIfRunFor(spine(RETIRED_HOLD), SEED, b, BALANCES_YEAR, keep)))
      expect(hasRule(kept!.many.params)).toBe(true)
      expect(kept!.views).toEqual(stripped!.views)
      expect([kept!.meta.stopYear, kept!.meta.track]).toEqual([stripped!.meta.stopYear, stripped!.meta.track])
      for (const plain of [spine(DEV_SEEDS.retired), dated(DEV_SEEDS.dip, 5)]) expect(whatIfRunFor(plain, SEED, b, BALANCES_YEAR, true)).toEqual(whatIfRunFor(plain, SEED, b, BALANCES_YEAR, false))
    }
    // Still working: the odds move to the headline's year, the rows stay at the entered one.
    const working = STYLED_WORKING.sooner.answer
    const age: readonly WhatIfLeverV6[] = [{ kind: 'claim-age', personIndex: 0, claimAge: 70 }]
    const [kept, stripped] = [true, false].map((keep) => runOf(whatIfRunFor(working, 1, age, BALANCES_YEAR, keep)))
    expect([kept!.offsetYears, stripped!.offsetYears]).toEqual([7, 9])
    expect(kept!.views).toEqual(stripped!.views)
  })
})

describe('the rule lane is absent on every run that does not carry the rule (U8, KTD10)', () => {
  it('a stripped copy (Tax Strategies’, Cash Flows’ own, the rows-only builds), a stress copy, and a what-if on the date route build none', () => {
    const stripped = [
      ...[spine(RETIRED_HOLD), dated(WORKING_BUDGET, 5)].map((a) => whatIfRunFor(a, SEED, [{ kind: 'withdrawal-order', policy: 'taxable-first' }], BALANCES_YEAR, false)),
      whatIfRunFor(dated(WORKING_BUDGET, 5), SEED, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, true),
      ...[spine(RETIRED_BUDGET), dated(WORKING_BUDGET, 5)].map((a) => stressRunFor(a, SEED, { kind: 'one', choice: STRESS_LOWER })),
    ]
    for (const [i, run] of stripped.entries()) {
      expect(run.kind, `[test setup] run ${i + 1} builds`).toBe('run')
      expect('rule' in run, `run ${i + 1}: no rule lane`).toBe(false)
    }
  })

  it('on a plan with no style, Recommended’s whole run, its key included, is one run whether or not it asks to keep the rule', () => {
    const bundle = recommendationBundle(RECORD)!
    const run = whatIfRunFor(spine(DEV_SEEDS.retired), SEED, bundle, BALANCES_YEAR, true)
    expect(run).toEqual(whatIfRunFor(spine(DEV_SEEDS.retired), SEED, bundle, BALANCES_YEAR, false))
    expect(run.key).not.toContain('|rule')
    expect('rule' in run, 'no rule lane').toBe(false)
  })
})

describe('the tray’s style lever on a copy (U5’s test scenarios), through the tray’s builder', () => {
  const style: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: floorCeilingAtDefaults() } }
  const none: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }
  it('a style lever on a plan that keeps pace (its hold figure kept) gives the copy the rule; a none lever on a styled plan removes it', () => {
    const { spendingStyle: _s, ...keepsPace } = RETIRED_HOLD
    expect(hasRule(buildSpineParams(keepsPace as ScenarioDraft)!), '[test setup] the plan itself builds no rule').toBe(false)
    const styled = runOf(whatIfRunFor(spine(keepsPace as ScenarioDraft), SEED, [style], BALANCES_YEAR, true))
    expect(styled.many.params.spendingRule).toEqual({ ...floorCeilingAtDefaults(), holdFigureReal: HOLD })
    const removed = runOf(whatIfRunFor(spine(RETIRED_HOLD), SEED, [none], BALANCES_YEAR, true))
    expect(hasRule(removed.many.params)).toBe(false)
  })
})
