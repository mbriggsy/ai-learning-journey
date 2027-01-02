/**
 * src/ui/screens/retirement/careOddsView.ts: Health Care's two bars, the plan with its long-term care cost beside the plan
 * without it (long-term care's extras, A; RightCapital draws the pair on its card). PURE: the plan's bar is its own reading
 * (no run), the other the copy's (`useCareOdds`), both as entered and at one stop year, on Stress Test's chart. Where
 * both print one count a line says the cost can still change the odds (insight 174: one count covers a range). A care cost
 * nearly always lowers the count; the draws that pay it can lift a low income into the marketplace discount and raise it,
 * and a line says that where the plan's bar is the higher one. A third says why "9 of 10" and the top count stand at one
 * height. None of the three prints while either count is an older answer's.
 */
import type { CareHomeSale } from '@shared/model'
import type { StressChartBar } from '@viz/charts/stressBarsOptions'
import { copy, slots, type BaselinePlan, type EnteredStopWords } from '../../copy'
import { ringFace, type LastStopper } from '../../ringReading'
import type { WhatIfReading } from '../../workbench/whatIfRun'
import type { StressBarRun } from '../../workbench/useStress'
import { barOf } from './styleTableView'

export interface CareOddsInput {
  readonly plan: WhatIfReading | null
  readonly without: StressBarRun | null
  readonly startCalendarYear: number
  readonly planClockYears?: number
  /** As Stress Test's (`StressInput.passedStop`). */
  readonly passedStop?: number
  readonly last?: LastStopper
  readonly noDate: boolean
  readonly enteredStop: EnteredStopWords | null
  /** The plan's spending style by name, or null: both bars leave it out. */
  readonly rule: string | null
  /** A box is on beside the care cost: the plan's bar counts it and the other does not. */
  readonly box: boolean
  /** …and the box that sells the home. */
  readonly sale: CareHomeSale | undefined
  /** The plan is for one person: a care home is theirs alone. */
  readonly forOne?: boolean
  readonly refiguring: boolean
}

export interface CareOddsView {
  readonly bars: readonly StressChartBar[]
  readonly lines: readonly string[]
  readonly loading: boolean
  readonly styled: boolean
}

export function careOddsView(input: CareOddsInput): CareOddsView | null {
  const { plan, without, rule } = input
  if (plan === null || without === null) return null
  const withCare = barOf(plan, input.startCalendarYear)
  if (withCare.height === null) return null
  const named: BaselinePlan = rule === null ? null : { rule, track: plan.kind === 'offset' && plan.track === 'floor' ? 'floor' : 'full' }
  const landed = without.kind === 'ready' ? barOf(without.reading, input.startCalendarYear) : null
  const other = landed ?? { count: '', height: null }
  const waiting = without.kind === 'loading'
  const failed = !waiting && other.height === null
  const lines: string[] = []
  if (plan.kind === 'offset') {
    const { caption, note } = ringFace(plan, 'as-entered', input.startCalendarYear, input.planClockYears, input.last, input.passedStop)
    // "Both" only once both are drawn: a run in flight or failed leaves one bar.
    const both = other.height !== null
    lines.push(input.enteredStop !== null ? slots.stressEnteredStop(caption, input.enteredStop, false, both) : input.noDate ? slots.stressReadsAtNoDate(caption, both) : slots.stressReadsAt(caption, both, input.passedStop !== undefined && plan.reading.offsetYears === 0))
    if (note !== undefined) lines.push(note)
  }
  const loading = input.refiguring || waiting || (without.kind === 'ready' && without.updating)
  if (failed) lines.push(copy.careOddsFailed)
  else if (loading) {
    // The two counts can be two answers': nothing is said of them together.
  } else if (other.count === withCare.count) lines.push(withCare.height > 0 ? slots.careOddsSame(withCare.count) : slots.careOddsSameAtFloor(withCare.count))
  else if (other.height !== null && other.height === withCare.height) lines.push(copy.careOddsTopCount)
  else if (!input.box && input.sale === undefined && other.height !== null && withCare.height > other.height) lines.push(copy.careOddsHigher)
  const one = input.forOne === true
  const sells = input.sale !== undefined
  const change = input.box && sells ? (one ? copy.careOddsBothOne : copy.careOddsBoth) : input.box ? (one ? copy.careOddsBoxOne : copy.careOddsBox) : sells ? (one ? copy.careOddsSaleOne : copy.careOddsSale) : null
  // With $0 kept the sale brings only its tax, which can't lift the bar.
  if (change !== null && !failed) lines.push(input.box || (input.sale?.amountReal ?? 0) > 0 ? `${change} ${copy.careOddsSaleHigher}` : change)
  if (named !== null && named.track === 'full') lines.push(slots.careOddsStyle(named.rule))
  const detail = slots.careOddsPlan(named)
  return {
    bars: [
      { id: 'with-care', name: copy.careOddsWith, detail, ...withCare, role: 'baseline', colorIndex: 0, point: slots.stressBarPoint(copy.careOddsWith, detail, withCare.count) },
      { id: 'without-care', name: copy.careOddsWithout, detail: copy.careOddsWithoutDetail, ...other, role: 'stress', colorIndex: 1, point: slots.stressBarPoint(copy.careOddsWithout, copy.careOddsWithoutDetail, waiting ? copy.stressRunsWaiting : failed ? copy.careOddsFailed : other.count) },
    ],
    lines,
    loading,
    styled: named !== null && named.track === 'full',
  }
}
