// @vitest-environment jsdom
/**
 * Gap 9's U7, the S9 ruling (the pilot's): past the phone tier the "where the rule's own reading is" clause and the
 * re-figuring line share ONE seat on the values-note row beside the folder tabs. While a re-figure runs the clause is not
 * drawn at the wide tier (`wide:hidden`) and the re-figuring line takes its place (`hidden wide:inline`); settled, the
 * clause returns. Below the phone tier the clause stays on its row and the re-figuring line sits above the lead
 * (`wide:hidden`). jsdom applies no media query, so the tiers are read by class, as the tier classes ARE the decision; the
 * fit arm reads the row's height in a real browser (`e2e/rc-screens.spec.ts`, Gap 9's U7, the values-note row).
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

function viewOf(refiguring: boolean): ProbabilityView {
  const answer = { kind: 'headline', tier: 'final', draft: DRAFT, inputKey: 'k1', result: RESULT } as unknown as ModelAnswer
  const snapshot: MemoryModelSnapshot = { draft: DRAFT, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring, runningInWorker: false }
  const wallCalendarYear = DRAFT.startCalendarYear
  return probabilityView({
    snapshot,
    wallCalendarYear,
    readOnly: false,
    onRetry: () => {},
    notes: composeAnswerNotes(snapshot, { readOnly: false, stalenessNote: false, leftOverClauseHost: false, wallCalendarYear }),
    whatIf: { pick: 'new', bundle: [], view: null },
    chart: 'rings',
    sameScale: true,
    balancesYear: DRAFT.startCalendarYear,
  })
}

const noop = () => {}
function renderAnalysis(view: ProbabilityView, tab: 'probability' | 'retirement-details' = 'probability', planRuleChartOpen = false) {
  return render(
    <Analysis
      view={view}
      headingRef={createRef<HTMLHeadingElement>()}
      tab={tab}
      planRuleChartOpen={planRuleChartOpen}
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

describe('Gap 9’s U7, S9: the where clause and the re-figuring line share one seat past the phone tier', () => {
  it('[setup] a styled plan’s view carries a where clause, and a re-figure carries the re-figuring line', () => {
    const settled = viewOf(false)
    const refiguring = viewOf(true)
    if (settled.kind !== 'reading' || refiguring.kind !== 'reading') throw new Error('[test setup] no reading')
    expect(settled.intro.where?.here).toBe('Your plan’s reading with Floor and Ceiling is the first row under your plan’s ring.')
    expect(settled.intro.eyebrow).toBeUndefined()
    expect(refiguring.intro.eyebrow).toBe(copy.answerRefiguringVerdict)
    expect(refiguring.intro.where).toEqual(settled.intro.where)
  })

  it('while a re-figure runs: at the wide tier the clause is hidden and the re-figuring line takes its seat; on the phone the clause stays and the line sits above the lead', () => {
    const { container } = renderAnalysis(viewOf(true))
    const where = container.querySelector('[data-intro-where]')
    expect(where).toHaveTextContent('Your plan’s reading with Floor and Ceiling is the first row under your plan’s ring.')
    expect(classesOf(where), 'the clause yields at the wide tier').toContain('wide:hidden')
    expect(classesOf(where), 'and is drawn below it').not.toContain('hidden')
    const eyebrows = [...container.querySelectorAll('[data-intro-eyebrow]')]
    expect(eyebrows).toHaveLength(2)
    // The row's copy: hidden on the phone, drawn at the wide tier, in the clause's own row (the same flex span).
    const onRow = eyebrows.find((e) => e.tagName === 'SPAN')!
    expect(onRow).toHaveTextContent(copy.answerRefiguringVerdict)
    expect(classesOf(onRow)).toEqual(expect.arrayContaining(['hidden', 'wide:inline']))
    expect(onRow.parentElement, 'one seat: the clause and the line share the row’s span').toBe(where!.parentElement)
    // The intro's copy: drawn on the phone above the lead, hidden at the wide tier.
    const aboveLead = eyebrows.find((e) => e.tagName === 'P')!
    expect(classesOf(aboveLead)).toContain('wide:hidden')
  })

  it('settled: the clause is drawn at every tier and no re-figuring line shows', () => {
    const { container } = renderAnalysis(viewOf(false))
    const where = container.querySelector('[data-intro-where]')
    expect(where).toHaveTextContent('Your plan’s reading with Floor and Ceiling is the first row under your plan’s ring.')
    expect(classesOf(where)).not.toContain('wide:hidden')
    expect(classesOf(where)).not.toContain('hidden')
    expect(container.querySelectorAll('[data-intro-eyebrow]')).toHaveLength(0)
  })
})

describe('U10’s second read, B-W4: on Retirement Details the clause points at the tab’s menu only while another chart is shown', () => {
  it('another chart shown: both clauses; your plan’s rule chart shown: the first clause alone', () => {
    const v = viewOf(false)
    const other = renderAnalysis(v, 'retirement-details', false)
    expect(other.container.querySelector('[data-intro-where]')).toHaveTextContent('Your plan’s reading with Floor and Ceiling is on Probability; its chart is in this tab’s menu.')
    cleanup()
    const open = renderAnalysis(v, 'retirement-details', true)
    expect(open.container.querySelector('[data-intro-where]')?.textContent).toBe('Your plan’s reading with Floor and Ceiling is on Probability.')
  })
})
