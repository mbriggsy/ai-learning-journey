import { describe, expect, it } from 'vitest'
import { buildDateInput, buildTableBase, carriedWorkingYearLeftOver, missingRequiredFacts } from '@intake/intakeMap'
import { typedStopsFor } from '@intake/laterStop'
import { applyBundle } from '@intake/whatIf'
import type { PlannedStop, WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../devSeeds'
import { atTypedStop, UNSTYLED } from '../../__tests__/styledAnswers'
import { copyBasesFor, whatIfBundleKey } from '../whatIfRun'

/** A what-if on a plan whose stops are entered (docs/plans/features/typed-stop-ages.md, T17): the two stop levers move the stops
 *  themselves, for the copy it runs and for Apply alike. */
const COUPLE = DEV_SEEDS.stopscouple // Alex at 63, in May, five years out; Sam on a smaller job until the January three years later
const ONE = DEV_SEEDS.stopsone // Alex next July, beside Sam, who has stopped
const Y = COUPLE.startCalendarYear
const NOW = 2026

const stopYear = (year: number): WhatIfLeverV6 => ({ kind: 'stop-year', calendarYear: year })
const longer = (personIndex: 0 | 1, years: number, more: { readonly payReal?: number; readonly spendingStarts?: 'first-stop' | 'second-stop' } = {}): WhatIfLeverV6 => ({ kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex, years, coversBoth: true, ...more } } })
const TOGETHER: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'together' } }
const stopAt = (d: ScenarioDraft, i: number, plannedStop: PlannedStop): ScenarioDraft => ({ ...d, people: d.people.map((p: PersonDraft, j) => (j === i ? { ...p, plannedStop } : p)) as unknown as ScenarioDraft['people'] })
const applied = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]) => {
  const out = applyBundle(d, bundle, NOW)
  if (!out.ok) throw new Error(out.refusal.kind)
  return out
}
const stops = (d: ScenarioDraft) => d.people.map((p) => p.plannedStop)
/** The answer a typed plan would have: its stop read at its own first stop. */
const answerOf = (d: ScenarioDraft) => ({ ...atTypedStop(UNSTYLED.working, typedStopsFor(d)!.firstStop), draft: d }) as Extract<ModelAnswer, { kind: 'date' }>

describe('the stops a what-if moves', () => {
  it.each<[string, ScenarioDraft, readonly WhatIfLeverV6[], readonly (PlannedStop | undefined)[]]>([
    ['the first stop two years later: both move, each the way it was entered', COUPLE, [stopYear(Y + 7)], [{ age: 65 }, { year: Y + 10, month: 1 }]],
    ['Sam works one year longer: Alex’s stop is left as it was', COUPLE, [longer(1, 4)], [{ age: 63 }, { year: Y + 9, month: 1 }]],
    ['Alex is the one who works longer', COUPLE, [longer(0, 2)], [{ age: 65 }, { year: Y + 5, month: 1 }]],
    ['both in one year', COUPLE, [TOGETHER], [{ age: 63 }, { year: Y + 5, month: 1 }]],
    ['both levers', COUPLE, [stopYear(Y + 2), longer(0, 4)], [{ age: 64 }, { year: Y + 2, month: 1 }]],
    ['one worker', ONE, [stopYear(Y + 4)], [{ year: Y + 4, month: 7 }, undefined]],
    ['the plan’s own years', COUPLE, [stopYear(Y + 5), longer(1, 3)], [{ age: 63 }, { year: Y + 8, month: 1 }]],
  ])('%s', (_what, d, bundle, want) => {
    for (const order of [bundle, [...bundle].reverse()]) {
      const out = applied(d, order)
      expect(stops(out.draft)).toEqual(want)
      if (out.stopOffsetYears !== undefined) expect(typedStopsFor(out.draft)!.firstStop).toBe(out.stopOffsetYears)
      expect(missingRequiredFacts(out.draft)).toEqual([])
    }
  })

  it('a stop already passed stays passed, with no pay back, unless the what-if moves that person', () => {
    const passed = stopAt(COUPLE, 0, { year: Y - 1, month: 12 })
    const later = applied(passed, [longer(1, 6)]).draft
    expect(stops(later)).toEqual([{ year: Y - 1, month: 12 }, { year: Y + 6, month: 1 }])
    expect(typedStopsFor(later)).toMatchObject({ firstStop: 0, monthsByPerson: [0, 0], passed: [0] })
    expect(stops(applied(passed, [stopYear(Y + 1)]).draft)[0]).toEqual({ year: Y + 1, month: 12 })
  })

  it('“the same year” keeps what is saved about the later job, unread, and two years again take up when Retirement expenses start', () => {
    const same = applied(COUPLE, [TOGETHER]).draft
    expect(same.laterStop).toBe(COUPLE.laterStop)
    expect(same.stopTogether).toBeUndefined()
    expect(applied(same, [longer(1, 2)]).draft.laterStop).toMatchObject({ years: 2, spendingStarts: 'first-stop' })
  })

  it('a passed stop’s month is in the what-if’s key: the plan runs with none of it, and a what-if that moves that person does', () => {
    const passedIn = (month: number) => answerOf(stopAt(COUPLE, 0, { year: Y - 1, month }))
    const key = (month: number) => whatIfBundleKey([stopYear(Y + 1)], NOW, passedIn(month))
    expect(key(12)).not.toBe(key(3))
    expect(buildDateInput(passedIn(12).draft)).toEqual(buildDateInput(passedIn(3).draft))
  })

  it('no stop entered: the levers leave the people alone', () => {
    const blank = DEV_SEEDS.dateborder
    expect(applied(blank, [stopYear(Y + 3)]).draft).toBe(blank)
    expect(applied(blank, [longer(1, 2)]).draft.people).toBe(blank.people)
  })
})

describe('after Apply, the plan runs what the what-if ran', () => {
  const PASSED = stopAt(COUPLE, 0, { year: Y - 1, month: 12 })
  /** What a working year leaves over is saved, so the run counts it: $12,000 a year. */
  const SAVES: ScenarioDraft = { ...COUPLE, workingYearLeftOver: { kind: 'saved', quotedReal: 12_000 } }
  it.each<[string, ScenarioDraft, readonly WhatIfLeverV6[]]>([
    ['the first stop later', COUPLE, [stopYear(Y + 7)]],
    ['the first stop this year', COUPLE, [stopYear(Y)]],
    ['the other one longer', COUPLE, [longer(0, 2, { payReal: 30_000 })]],
    ['the same year', COUPLE, [TOGETHER]],
    ['both levers', COUPLE, [longer(1, 1), stopYear(Y + 2)]],
    ['one worker', ONE, [stopYear(Y + 4)]],
    ['one already passed', PASSED, [longer(1, 6)]],
    ['money left over saved each working year', SAVES, [stopYear(Y + 2)]],
    // No whole working year is left to read it off, so the plan counts none: kept on the copy, 1.5 futures in 100 rosy.
    ['money left over saved, and a stop this year', SAVES, [stopYear(Y)]],
  ])('%s', (_what, d, bundle) => {
    const out = applied(d, bundle)
    const bases = copyBasesFor(answerOf(d), out, true)
    const after = buildTableBase(out.draft, answerOf(out.draft).outcome, 'headline')
    if (bases.kind !== 'bases' || after.kind !== 'run') throw new Error('both run')
    expect(bases.ring.params).toEqual(after.params)
    expect(bases.ring.stopOffsetYears).toBe(after.stopOffsetYears)
  })

  it('the saved left over is counted in those plans, so the two rows above are not empty', () => {
    expect(carriedWorkingYearLeftOver(SAVES)).toBe(12_000)
    expect(copyBasesFor(answerOf(SAVES), applied(SAVES, [stopYear(Y + 2)]), true)).toMatchObject({ ring: { params: { overlay: { accumulation: { workingYearLeftOverSavedReal: 12_000 } } } } })
  })
})
