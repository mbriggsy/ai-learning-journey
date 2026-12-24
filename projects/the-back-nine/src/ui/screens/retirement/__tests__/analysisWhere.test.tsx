// @vitest-environment jsdom
/**
 * The re-figuring line over the five Analysis tabs, and what it must never hide. On a plan that holds a spending style the
 * folder tabs' row carries what the style costs, or where to read it, so past the phone tier the line stands beside the
 * page's title, outside the heading's own text; on a plan with none that row holds nothing else, and the line stands there.
 * On the phone it is above the lead either way. The provisional tag is the same line. jsdom applies no media query, so the
 * tiers are read by class, as the tier classes ARE the decision; the fit arm reads the row's height, the line's and the
 * panel's place in a real browser (`e2e/rc-screens.spec.ts`).
 */
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render } from '@testing-library/react'
import { createRef } from 'react'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { buildSpineParams } from '@intake/intakeMap'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { SimulationResult } from '@shared/model'
import { composeAnswerNotes } from '../../../answerNotes'
import { copy } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from '../../../__tests__/styledAnswers'
import { Analysis } from '../Analysis'
import { probabilityView, type ProbabilityView } from '../probabilityView'

afterEach(cleanup)

const DRAFT: ScenarioDraft = DEV_SEEDS.floorceiling

function realRun(draft: ScenarioDraft): SimulationResult {
  const params = buildSpineParams(draft)
  if (params === null) throw new Error('no spine params')
  const decoded = fromWire(runEngine(params, draft.seed!, { bandFan: true, survivorConditioned: true }))
  if (!decoded.ok) throw new Error(decoded.reason)
  return decoded.result
}
const RESULT = realRun(DRAFT)

const FC_ANSWER = { kind: 'headline', tier: 'final', draft: DRAFT, inputKey: 'k1', result: RESULT } as unknown as ModelAnswer

function viewOf(refiguring: boolean, given: ModelAnswer = FC_ANSWER): ProbabilityView {
  const answer = given as Extract<ModelAnswer, { kind: 'headline' | 'date' }>
  const { draft } = answer
  const snapshot: MemoryModelSnapshot = { draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring, runningInWorker: false }
  const wallCalendarYear = draft.startCalendarYear
  return probabilityView({
    planRuleSteady: null,
    snapshot,
    wallCalendarYear,
    readOnly: false,
    onRetry: () => {},
    notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }),
    whatIf: { pick: 'new', bundle: [], view: null },
    chart: 'rings',
    sameScale: true,
    balancesYear: draft.startCalendarYear,
  })
}

const noop = () => {}
function renderAnalysis(view: ProbabilityView) {
  return render(
    <Analysis
      view={view}
      headingRef={createRef<HTMLHeadingElement>()}
      tab="probability"
      onTab={noop}
      onOpenFact={noop}
      onPick={noop}
      onPickCompared={noop}
      onOpenPlanList={noop}
      onChart={noop}
      strategies={{ href: '#', onOpen: noop }}
    />,
  )
}

const classesOf = (el: Element | null): string[] => (el?.getAttribute('class') ?? '').split(/\s+/)

/** The line's two copies: the phone's above the lead, and the wide tier's, wherever it stands. */
function eyebrows(container: HTMLElement) {
  const all = [...container.querySelectorAll('[data-intro-eyebrow]')]
  const aboveLead = all.find((e) => e.closest('[data-analysis-intro]') !== null)
  const wide = all.find((e) => e !== aboveLead)
  return { count: all.length, aboveLead, wide }
}
const rowOf = (container: HTMLElement) => container.querySelector('[role="tablist"]')!.parentElement!

describe('the re-figuring line’s seat past the phone tier', () => {
  it.each([
    ['all retired, a price on the row', FC_ANSWER, '[data-intro-price].hidden', 'Less spending: about 85 of 100 take a cut, 56 of them to 85% of plan.', copy.answerRefiguringVerdict],
    ['all retired, no price owed', STYLED_RETIRED.lower.answer, '[data-intro-where]', 'What Guardrails does to spending is under your plan’s ring.', copy.answerRefiguringVerdict],
    ['all retired, not worked out', STYLED_ENTERED.failed.answer, '[data-intro-where]', 'Why is under your plan’s ring.', copy.answerRefiguringVerdict],
    ['still working, not worked out', STYLED_ENTERED.dateFailed.answer, '[data-intro-where]', 'See why below.', copy.answerRefiguringDate],
  ] as const)('a plan that holds a style (%s): the line stands beside the title, and the row’s words are never hidden by it', (_state, answer, onRow, words, line) => {
    const { container } = renderAnalysis(viewOf(true, answer))
    const said = rowOf(container).querySelector(onRow)
    expect(said).toHaveTextContent(words)
    expect(classesOf(said), 'a run in flight takes no word off the row').not.toContain('wide:hidden')
    const { count, aboveLead, wide } = eyebrows(container)
    expect(count).toBe(2)
    expect(aboveLead).toHaveTextContent(line)
    expect(classesOf(aboveLead!)).toContain('wide:hidden')
    expect(wide).toHaveTextContent(line)
    expect(rowOf(container).contains(wide!), 'not on the row').toBe(false)
    const heading = container.querySelector('h1')!
    expect(heading.textContent, 'outside the heading’s own text').toBe('Retirement Analysis')
    expect(heading.nextElementSibling!.contains(wide!), 'beside it').toBe(true)
    expect(classesOf(heading.nextElementSibling)).toEqual(expect.arrayContaining(['hidden', 'wide:block']))
  })

  it('still working, the price is a line of its own right under the date at every width, its widest figures held hidden past the phone tier; the row holds neither price nor pointer', () => {
    const { container } = renderAnalysis(viewOf(true, STYLED_WORKING.sooner.answer))
    const seats = [...container.querySelectorAll('[data-intro-price]')]
    expect(seats).toHaveLength(1)
    const [price] = seats
    expect(price!.previousElementSibling, 'right after the lead').toBe(container.querySelector('[data-intro-lead]'))
    expect(classesOf(price!)).not.toEqual(expect.arrayContaining(['wide:hidden']))
    const [shown, held] = [...price!.children]
    expect(shown!.textContent).toBe(
      'The cost is less spending: typically 86% of plan in 2058. About 26 of 100 fall to your Essential lines, typically for 11 years. Stopping in 2033 without Guardrails: about 8 of 10 futures.',
    )
    expect(held!.getAttribute('aria-hidden')).toBe('true')
    expect(classesOf(held!)).toEqual(expect.arrayContaining(['invisible', 'hidden', 'wide:block']))
    expect(held!.textContent!.length).toBeGreaterThanOrEqual(shown!.textContent!.length)
    expect(price!.nextElementSibling?.textContent, 'then the essentials’ line').toBe('If you cut your spending to the essentials alone for good, stopping around 2028 would have about 9 of 10 odds.')
    expect(rowOf(container).querySelector('[data-intro-price], [data-intro-where]')).toBeNull()
  })

  it('the provisional tag is the same line: on a still-working plan that holds a style it stands beside the title too', () => {
    const a = STYLED_WORKING.sooner.answer
    if (a.kind !== 'date') throw new Error('[test setup]')
    const { container } = renderAnalysis(viewOf(false, { ...a, tier: 'provisional' } as ModelAnswer))
    const { wide } = eyebrows(container)
    expect(wide).toHaveTextContent(copy.answerProvisionalTag)
    expect(rowOf(container).contains(wide!)).toBe(false)
  })

  it('a plan with no style: the line stands on the folder tabs’ row, and the page head is the one it always was', () => {
    const bare = { ...DEV_SEEDS.retired }
    const { container } = renderAnalysis(viewOf(true, { ...FC_ANSWER, draft: bare, result: realRun(bare) } as ModelAnswer))
    const { count, wide } = eyebrows(container)
    expect(count).toBe(2)
    expect(rowOf(container).contains(wide!)).toBe(true)
    expect(classesOf(wide!)).toEqual(expect.arrayContaining(['hidden', 'wide:inline']))
    expect(container.querySelector('h1')!.nextElementSibling!.querySelector('[data-analysis-intro]'), 'nothing between the title and the answer').not.toBeNull()
    expect(container.querySelectorAll('[data-intro-price], [data-intro-where]')).toHaveLength(0)
  })

  it('the line coming and going leaves the title itself in place, so a heading that holds focus keeps it', () => {
    const { container, rerender } = renderAnalysis(viewOf(false))
    const heading = container.querySelector('h1')!
    heading.focus()
    const analysis = (view: ProbabilityView) => (
      <Analysis view={view} headingRef={createRef<HTMLHeadingElement>()} tab="probability" onTab={noop} onOpenFact={noop} onPick={noop} onPickCompared={noop} onOpenPlanList={noop} onChart={noop} strategies={{ href: '#', onOpen: noop }} />
    )
    const settled = heading.parentElement!.className
    expect(eyebrows(container).count, 'settled: no line').toBe(0)
    rerender(analysis(viewOf(true)))
    expect(eyebrows(container).count).toBe(2)
    expect(document.activeElement).toBe(heading)
    rerender(analysis(viewOf(false)))
    expect([document.activeElement === heading, heading.parentElement!.className]).toEqual([true, settled])
  })
})
