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
import { copy, slots } from '../../copy'
import { STYLED_RETIRED, STYLED_WORKING } from '../../__tests__/styledAnswers'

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
    // 24 of its 170 run-outs came by the drift's year among the 1,200 read then (2%), as `budgetguardrails` reads it.
    drift: { person: 0, age: 90, year: 22, ratio: 0.85, living: 1200, ranOutBy: 24 },
    cutFutures: 500,
    // Every future with a cut, the after-death window included (pass 3): the pair caption's count.
    anyCutFutures: 540,
    yearOnLimitFutures: 0,
    yearBelowPlanFutures: 1800,
    yearAbovePlanFutures: 340,
    yearsAbovePlanMedian: 10,
    limitsMet: undefined,
    // Every one of the 200 with a year below the plan: its run-outs each went below it first, as `budgetguardrails`' do.
    deepest: { ratio: 0.73, year: 27, ruleLiving: 43_000, planLiving: 60_000, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 200, atLimit: 'none', alone: false, limit: undefined },
    runOuts: 170,
    runOutsPastCutAge: 170,
    afterDeathCutFutures: 50,
    survivorDrift: undefined,
    lostFutures: 0,
    lostFuturesAbovePlan: 0,
    savedFutures: 0,
    savedBelowPlan: 0,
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
    // 7 of its 40 run-outs came by the drift's year among the 1,300 read then (0.5%), as `floorceiling` reads it.
    drift: { person: 0, age: 90, year: 24, ratio: 1, living: 1300, ranOutBy: 7 },
    cutFutures: 1100,
    anyCutFutures: undefined,
    yearOnLimitFutures: 1125,
    yearBelowPlanFutures: 1702,
    yearAbovePlanFutures: 1461,
    yearsAbovePlanMedian: 8,
    limitsMet: 'lower',
    deepest: {
      ratio: 0.85,
      year: 4,
      ruleLiving: 66_300,
      planLiving: 78_000,
      futuresAtOrBelow: 1125,
      // Each with a year below the plan: its run-outs each went below it first, as `floorceiling`'s do.
      futuresAtOrBelowBelowPlan: 1125,
      atLimit: 'lower',
      alone: undefined,
      limit: {
        couple: { kind: 'lower', limitLow: 66_300, limitHigh: 66_300, planLow: 78_000, planHigh: 78_000, lower: { low: 66_300, high: 66_300 }, essentials: undefined },
        alone: { kind: 'lower', limitLow: 49_725, limitHigh: 49_725, planLow: 58_500, planHigh: 58_500, lower: { low: 49_725, high: 49_725 }, essentials: undefined },
        lowerRatio: 0.85,
      },
    },
    runOuts: 40,
    runOutsPastCutAge: undefined,
    afterDeathCutFutures: undefined,
    survivorDrift: undefined,
    lostFutures: 0,
    lostFuturesAbovePlan: 0,
    savedFutures: 0,
    savedBelowPlan: 0,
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
async function openKeptOnRight(plan: ScenarioDraft = PLAN, answer: ModelAnswer = spine(plan)) {
  act(() => appModel.update(() => plan))
  const left = { many: heldLane(), steady: heldLane(), rough: heldLane() }
  const right = { many: heldLane(), steady: heldLane(), rough: heldLane() }
  const table = heldLane()
  const lanesOf = (s: typeof left): WhatIfSlotLanes => ({ many: s.many.lane, steady: s.steady.lane, rough: s.rough.lane })
  const element = <Room answer={answer} left={lanesOf(left)} right={lanesOf(right)} table={{ steady: table.lane, rough: table.lane }} />
  const view = render(element)
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: copy.probabilityComparedLabel }))
  await user.click(await screen.findByRole('option', { name: KEPT.name }))
  await waitFor(() => expect(right.many.request, '[test setup] the kept what-if asked its run').toHaveBeenCalled())
  return { view, element, right }
}

/** Any spoken words that name a style, in any of its forms ("With Guardrails", "with your Guardrails", "Without it" after
 *  either). */
const isRuleWords = (s: string) => /Guardrails|Floor and Ceiling/.test(s)

describe('Gap 9’s U7: the rule reading’s one announcement', () => {
  it('a side’s rule reading landing is spoken once (both its counts and its price figure), from the Shell’s polite region; only that side; a re-render speaks nothing', async () => {
    const { view, element, right } = await openKeptOnRight()
    // In flight: the row holds its seat, saying it is loading, and nothing is spoken.
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('Without Guardrails: Loading…')
    // The recorder is armed BEFORE the landing.
    const rec = armRecorder()
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) w.resolve(landedWithRule(w.req))
      for (const l of [right.steady, right.rough]) for (const w of l.waiting.splice(0)) w.resolve(noRows())
    })
    // The kept what-if's own words: its side, its ring's count with the style, the count without it, then what the style
    // costs in the full voice (B5 of the U11 cold read: wherever S1 owes a price it is spoken, though two styles side by
    // side print none under the ring, where each caption opens on its own count of cuts).
    const words =
      'With rails: 9 of 10 with Guardrails. Without it, 7 of 10. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 10 of 100 futures have a year at 73% or less.'
    await waitFor(() => expect(rec.spoken, `spoken: ${JSON.stringify(rec.spoken)}`).toContain(words))
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('Without Guardrails: 7 of 10')
    expect(document.querySelector('[data-half="compared"] [data-ring-centre]')).toHaveTextContent('9 of 10')
    expect(document.querySelector('[data-half-price]'), 'two styles side by side: no price line').toBeNull()
    // A re-render over the same reading speaks nothing more.
    view.rerender(element)
    act(() => appModel.update((d) => ({ ...d })))
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords), `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([words])
    expect(rec.spoken.join(' '), 'your plan’s unchanged reading is never re-spoken').not.toContain('Your plan:')
    expect(document.querySelector('main > [role="status"][aria-live="polite"]'), 'the Shell’s status region').not.toBeNull()
  })

  it('where a price stands under the what-if’s ring, the price is spoken after the two counts, in the caption’s place', async () => {
    // A plan that holds no style, so one style shows: its 1-in-10 future ran out (260 of 2,000 do), and its caption opens on
    // the run-outs, which name no cut.
    const { spendingStyle: _style, ...unstyled } = PLAN
    const base = spine(unstyled as ScenarioDraft) as Extract<ModelAnswer, { kind: 'headline' }>
    const { ruleSummary: _rule, ...result } = base.result
    const { right } = await openKeptOnRight(unstyled as ScenarioDraft, { ...base, result })
    const rec = armRecorder()
    const ran: SpendingRuleSummary = { ...RULE, facts: { ...RULE.facts, deepest: { ranOut: true, limit: undefined }, runOuts: 260, runOutsPastCutAge: 260 } }
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) {
        const landed = landedWithRule(w.req)
        if (landed.kind !== 'ok') throw new Error('[test setup]')
        w.resolve({ ...landed, value: { ...landed.value, ruleSummary: ran } })
      }
      for (const l of [right.steady, right.rough]) for (const w of l.waiting.splice(0)) w.resolve(noRows())
    })
    const PRICE = 'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 90 of 100 futures have a year below your plan.'
    await waitFor(() => expect(document.querySelector('[data-half="compared"] [data-half-price]')).toHaveTextContent(PRICE))
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords), `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([`With rails: 9 of 10 with Guardrails. Without it, 7 of 10. ${PRICE}`])
    expect(document.querySelector('#probability-rule-compared [data-rule-caption] > span'), 'the caption stays under the price').toHaveTextContent(/^About 13 of 100 futures run out of money with Guardrails\./)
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

/**
 * Still working, your plan's date with its style is the main answer, so the Shell speaks it as it speaks every other: the lead,
 * the price and the date without it, in one write, when those words change. The rule date's own block under the rings stands on
 * Probability too and adds nothing.
 */
describe('still working on a plan that holds a style: the date is spoken once, whole', () => {
  const DATE_PLAN: ScenarioDraft = { ...DEV_SEEDS.datencguardrails, seed: SEED }
  const curve = Array.from({ length: 11 }, (_, y) => ({ offsetYears: y, survivalFraction: 0.95, quantizedLowerBound: 0.95, clears: true }))
  const confirmedAt = (k: number) => ({ kind: 'confirmed-date', offsetYears: k, grade: { quantizedLowerBound: 0.95, survivalFraction: 0.95, marginAboveBar: 0.1 }, nonMonotoneOffsets: [], curve })
  const facts = Array.from({ length: 11 }, () => ({ ...RULE.facts }))
  const dated = (k: number, tier: 'provisional' | 'final'): ModelAnswer =>
    ({
      kind: 'date',
      tier,
      draft: DATE_PLAN,
      inputKey: `d-${tier}`,
      outcome: {
        kind: 'dates',
        tier,
        floor: confirmedAt(k),
        lifestyle: confirmedAt(k),
        windowTopYears: 10,
        seed: SEED,
        band: { offsetYears: k, track: 'lifestyle', fan: { byYear: [] }, outcomeState: 'on-track' },
        rule: { kind: 'read', style: 'guardrails', track: confirmedAt(k), facts },
      },
    }) as unknown as ModelAnswer

  it('the final answer’s new words are spoken once, and a second landing of the same words is silent', async () => {
    act(() => appModel.update(() => DATE_PLAN))
    const lanes = { many: heldLane(), steady: heldLane(), rough: heldLane() }
    const lanesOf = (s: typeof lanes): WhatIfSlotLanes => ({ many: s.many.lane, steady: s.steady.lane, rough: s.rough.lane })
    const table = heldLane()
    const element = (answer: ModelAnswer) => <Room answer={answer} left={lanesOf(lanes)} right={lanesOf(lanes)} table={{ steady: table.lane, rough: table.lane }} />
    const view = render(element(dated(1, 'provisional')))
    await waitFor(() => expect(document.querySelector('[data-rule-date]')).not.toBeNull())
    expect(document.querySelector('[data-rule-date-provisional]'), 'the provisional tier is tagged').not.toBeNull()
    const rec = armRecorder()
    // The final lands at a different date than the provisional pass read: the lead changes in the same commit.
    view.rerender(element(dated(0, 'final')))
    await waitFor(() => expect(document.querySelector('[data-rule-date-provisional]')).toBeNull())
    await new Promise((r) => setTimeout(r, 50))
    const words =
      'Your date is today, by B9’s math, with your Guardrails (better than 9 of 10 futures) or without it. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 10 of 100 futures have a year at 73% or less. Stopping in 2026 without Guardrails: better than 9 of 10 futures.'
    expect(rec.spoken, `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([words])
    view.rerender(element({ ...dated(0, 'final'), inputKey: 'again' } as ModelAnswer))
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken, `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([words])
  })

  // D16 of the U11 cold read: on `dateguardrails` a screen reader heard "Without it, around 2036" and then, word for word
  // otherwise, "around 2035", with nothing to say the first was provisional.
  it('a provisional answer is said as one, the box’s tag first; the final after it is said without it, even in the same words', async () => {
    act(() => appModel.update(() => DATE_PLAN))
    const lanes = { many: heldLane(), steady: heldLane(), rough: heldLane() }
    const lanesOf = (s: typeof lanes): WhatIfSlotLanes => ({ many: s.many.lane, steady: s.steady.lane, rough: s.rough.lane })
    const table = heldLane()
    const element = (answer: ModelAnswer) => <Room answer={answer} left={lanesOf(lanes)} right={lanesOf(lanes)} table={{ steady: table.lane, rough: table.lane }} />
    const view = render(element(dated(1, 'provisional')))
    await waitFor(() => expect(document.querySelector('[data-rule-date]')).not.toBeNull())
    const rec = armRecorder()
    view.rerender(element(dated(0, 'provisional')))
    await new Promise((r) => setTimeout(r, 50))
    view.rerender(element(dated(0, 'final')))
    await waitFor(() => expect(document.querySelector('[data-rule-date-provisional]')).toBeNull())
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    const words =
      'Your date is today, by B9’s math, with your Guardrails (better than 9 of 10 futures) or without it. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 10 of 100 futures have a year at 73% or less. Stopping in 2026 without Guardrails: better than 9 of 10 futures.'
    expect(rec.spoken, `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([`An early answer: B9 is still checking it. ${words}`, words])
    expect(slots.answerSpokenProvisional(words)).toBe(`${copy.answerProvisionalTag}. ${words}`)
  })

  it('a what-if’s landing on this route speaks its ring’s count, the one without the style and the price, and never your plan’s date again', async () => {
    const { answer } = STYLED_WORKING.sooner
    if (answer.kind !== 'date') throw new Error('[test setup]')
    // A what-if that keeps your plan's Guardrails, on the seed the recorded search ran on.
    const plan: ScenarioDraft = { ...answer.draft, seed: 1, keptWhatIfs: [{ ...KEPT, levers: [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }] }] }
    const { right } = await openKeptOnRight(plan, { ...answer, draft: plan })
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('Without Guardrails: Loading…')
    const rec = armRecorder()
    const run = (w: Held): LaneResult<SimulationResult> => ({
      kind: 'ok',
      value: {
        headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 },
        seed: w.req.seed,
        distribution: { survivalFraction: 0.7462, terminalValuesReal: [], depletionYears: [], rule: { survivalFraction: 0.8548 } },
        // The all-retired statistic of the same run, which no still-working page may print.
        ruleSummary: { ...RULE, headline: { ...RULE.headline, xOfTen: { value: 3, marginToEdge: 0.1 } } },
      } as unknown as SimulationResult,
    })
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) w.resolve(run(w))
      for (const l of [right.steady, right.rough]) for (const w of l.waiting.splice(0)) w.resolve(noRows())
    })
    await waitFor(() => expect(document.querySelector('[data-half="compared"] [data-ring-centre]')).toHaveTextContent('9 of 10'))
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords), `spoken: ${JSON.stringify(rec.spoken)}`).toEqual([
      'With rails, if you stop in 2033: 9 of 10 with Guardrails. Without it, 7 of 10. The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 10 of 100 futures have a year at 73% or less.',
    ])
    expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('Without Guardrails: 7 of 10')
    expect(document.querySelectorAll('[data-rule-caption]'), 'no caption under a ring on this route, nor an empty line for one').toHaveLength(0)
    // Your plan on the left carries its price too, so neither side looks free.
    expect([...document.querySelectorAll('[data-half-price]')].map((e) => e.closest('[data-half]')!.getAttribute('data-half')).sort()).toEqual(['alternative', 'compared'])
  })
})

/**
 * All retired on a plan that holds a style, the main answer IS the reading with it, and the Shell speaks it whole: the lead
 * with both counts, then what the style costs. Read as the whole sequence of writes into the region, on Probability, where
 * your plan's own rule row stands too and must add nothing. Recorded households, every word typed by hand.
 */
describe('the main answer on a plan that holds a style is spoken once, the lead and then the price', () => {
  const { answer: HIGHER } = STYLED_RETIRED.higher
  if (HIGHER.kind !== 'headline' || HIGHER.result.ruleSummary?.kind !== 'read') throw new Error('[test setup]')
  const { draft, result } = HIGHER
  const summary = HIGHER.result.ruleSummary
  const LEAD = 'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.'
  const PRICE = 'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.'
  /** The household's answer with its style's reading changed, as a later run of an edited plan lands it. */
  const answerWith = (inputKey: string, rule: Partial<typeof summary> = {}): ModelAnswer => ({ ...HIGHER, inputKey, result: { ...result, ruleSummary: { ...summary, ...rule } } })
  const BEFORE = answerWith('before', { headline: { ...summary.headline, xOfTen: { value: 8, marginToEdge: 0.1 }, outcomeState: 'borderline' } })

  /** Probability over `first`, then each of `then` landed in turn under one recorder: every word spoken. */
  async function spokenOver(first: ModelAnswer, ...then: readonly ModelAnswer[]): Promise<readonly string[]> {
    act(() => appModel.update(() => draft))
    const lanes = { many: heldLane(), steady: heldLane(), rough: heldLane() }
    const lanesOf = (s: typeof lanes): WhatIfSlotLanes => ({ many: s.many.lane, steady: s.steady.lane, rough: s.rough.lane })
    const table = heldLane()
    const element = (answer: ModelAnswer) => <Room answer={answer} left={lanesOf(lanes)} right={lanesOf(lanes)} table={{ steady: table.lane, rough: table.lane }} />
    const view = render(element(first))
    await waitFor(() => expect(document.querySelector('#probability-rule-compared'), '[test setup] your plan’s rule row is on the page').not.toBeNull())
    const rec = armRecorder()
    for (const answer of then) {
      view.rerender(element(answer))
      await new Promise((r) => setTimeout(r, 50))
    }
    rec.stop()
    return rec.spoken
  }

  it('a new answer: the lead, then the price, once, and your plan’s own reading never a second time', async () => {
    expect(await spokenOver(BEFORE, HIGHER)).toEqual([`${LEAD} ${PRICE}`])
  })

  it('a second landing of the same words is silent', async () => {
    expect(await spokenOver(HIGHER, answerWith('again'))).toEqual([])
  })

  it('an answer whose price alone changed is a new answer', async () => {
    const dearer = answerWith('dearer', { facts: { ...summary.facts, drift: { ...summary.facts.drift!, ratio: 0.8 } } })
    expect(await spokenOver(HIGHER, dearer)).toEqual([`${LEAD} ${PRICE.replace('85%', '80%')}`])
  })

  it('a lower count, which owes no price: the lead alone', async () => {
    const lower = answerWith('lower', { headline: { ...summary.headline, xOfTen: { value: 4, marginToEdge: 0.1 }, outcomeState: 'off-track' } })
    expect(await spokenOver(HIGHER, lower)).toEqual(['Off track with your Guardrails: your money lasts in 4 of 10 futures. Without it, 7 of 10.'])
  })

  it('with your plan on the LEFT half, beside a kept what-if, a new answer is still spoken once', async () => {
    const { view, right } = await openKeptOnRight()
    await act(async () => {
      for (const w of right.many.waiting.splice(0)) w.resolve(landedWithRule(w.req))
    })
    await waitFor(() => expect(document.querySelector('#probability-rule-compared > p > span')).toHaveTextContent('Without Guardrails: 7 of 10'))
    expect(document.querySelector('#probability-rule-alternative > p > span'), '[test setup] the left half reads your plan').toHaveTextContent('Without Floor and Ceiling: 7 of 10')
    // The kept what-if's landing has been spoken and the region has cleared itself, so what follows is the new answer's.
    await new Promise((r) => setTimeout(r, 1_100))
    const rec = armRecorder()
    const base = spine(PLAN) as Extract<ModelAnswer, { kind: 'headline' }>
    const next = { ...base, inputKey: 's2', result: { ...base.result, headline: { xOfTen: { value: 8, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 } } } as ModelAnswer
    const idle = { request: () => new Promise<never>(() => {}) }
    const held: WhatIfSlotLanes = { many: idle, steady: idle, rough: idle }
    view.rerender(<Room answer={next} left={held} right={held} table={{ steady: idle, rough: idle }} />)
    await new Promise((r) => setTimeout(r, 50))
    rec.stop()
    expect(rec.spoken.filter(isRuleWords)).toEqual([
      'On track with your Floor and Ceiling: your money lasts in 9 of 10 futures. Without it, 8 of 10. The cost is less spending: about 85 of 100 futures take a cut, 56 of them to 85% of your plan, the middle one for one year.',
    ])
  })
})
