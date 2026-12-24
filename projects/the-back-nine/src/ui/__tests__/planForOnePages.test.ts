import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { buildSpineParams } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import { DEV_SEEDS } from '../devSeeds'
import { appModel } from '../appModel'
import { selectElevatedAnswer } from '../answerView'
import { slots } from '../copy'

/** The two pages a run of one broke without a word: the savings range, whose labels took two ages. */
describe('the savings range on a plan for the one left', () => {
  const typed = { ...DEV_SEEDS.retired, passed: { personIndex: 0, year: 2026, started: false } }
  const draft = planForOne(typed)
  it('draws, with one age on every label', () => {
    const params = { ...buildSpineParams(typed)!, paths: 200 }
    const run = fromWire(runEngine(params, DEV_SEEDS.retired.seed!, { bandFan: true }))
    if (!run.ok) throw new Error('[test] the run was refused')
    const { result } = run
    const view = selectElevatedAnswer({ ...appModel.getSnapshot(), draft, answer: { kind: 'headline', result, tier: 'final', draft, inputKey: 'k' } }, () => {})
    const words = JSON.stringify(view)
    expect(words).toContain(slots.bandClockTodayDesc(draft.people[0].currentAge!, Number.NaN))
    expect(words).not.toMatch(/NaN|one of you|ages \d+ and/)
  })
  it('the couple’s words are what they were', () => {
    expect(slots.bandClockAges(66, 65)).toBe('66 / 65')
    expect(slots.bandClockTodayDesc(66, 65)).toBe('Today — ages 66 and 65')
  })
})
