/**
 * THE RECORDED SOLVE behind `?vault=recbudgetguardrails` (`src/ui/devSeedsRecordedSolve.ts`, written by
 * `scripts/record-dev-solve.mjs`): it mints through the codec's own validator, its winner is the solver's first by the
 * recorded ranking, and it still describes the plant's household under this build's solver. No solve runs here: the
 * ranking is the recording's, and the two arms that can go stale (the solver version, the household's run) say how to
 * re-record when they red.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { candidateConversionToken } from '@engine/solver/candidates'
import { SOLVER_CODE_VERSION } from '@engine/solver/solverCodeVersion'
import { FIRST_UNAMBIGUOUS_SAVE_DAY } from '@engine/pricingVersion'
import { validateSavedRecommendation } from '@shared/scenarioCodec'
import { AGED_PLANTS, GATE_DAY, GATE_YEAR, seedsBuiltIn, RECORDED_BUDGET_GUARDRAILS_SOLVE, doctorRecordedSolveHolds } from '../devSeeds'
import { scenarioFromDraft } from '../scenarioFromDraft'

const RECORDED = RECORDED_BUDGET_GUARDRAILS_SOLVE
const RE_RECORD = 'Re-record it alone, from the project folder: node scripts/record-dev-solve.mjs'

/** The plant, built as `plantDevVault` builds it: the save of the base seed built in the gate's year, doctored on the gate's day. */
function planted() {
  const plant = AGED_PLANTS.recbudgetguardrails
  if (plant === undefined) throw new Error('[test setup] recbudgetguardrails is not registered')
  const built = scenarioFromDraft(seedsBuiltIn(GATE_YEAR)[plant.base])
  if (!built.ready) throw new Error(`[test setup] ${plant.base} must be save-ready`)
  const save = { ...built.scenario, savedAt: Math.max(built.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY) }
  const scenario = plant.doctor(save, GATE_DAY)
  const record = scenario.savedRecommendation
  if (record === undefined) throw new Error('recbudgetguardrails carries no record')
  return { plant, scenario, record }
}

describe('the recorded solve behind ?vault=recbudgetguardrails', () => {
  it('names the solver’s first-ranked candidate as its winner, and the winner’s levers are the ones its id names', () => {
    expect(RECORDED.rankedIds[0], 'the winner is the ranking’s first').toBe(RECORDED.winner.id)
    expect(new Set(RECORDED.rankedIds).size, 'the ranking names each candidate once').toBe(RECORDED.rankedIds.length)
    const [, policy, conversion] = RECORDED.winner.id.split(':')
    expect(policy, 'the id’s withdrawal order is the winner’s').toBe(RECORDED.winner.policy)
    expect(conversion, 'the id’s conversion is the winner’s').toBe(candidateConversionToken(RECORDED.winner.conversion))
  })

  it('was solved by this build’s solver', () => {
    expect(RECORDED.solverCodeVersion, `the solver version moved since the recording, so its pick may have. ${RE_RECORD}`).toBe(SOLVER_CODE_VERSION)
  })

  it('was solved on the household the browser shows, built in the gate’s year', () => {
    expect(RECORDED.buildYear, `a pricing row of a new year moved the seeds the browser shows, so the solver’s pick may have moved. ${RE_RECORD}`).toBe(GATE_YEAR)
  })

  it('is the run of the plant’s own household: the plant’s fingerprint is the solved run’s', () => {
    const { plant, record } = planted()
    expect(plant.doctor, 'the plant mints the recording').toBe(doctorRecordedSolveHolds)
    expect(plant.base, 'the plant is the recorded household').toBe(RECORDED.household)
    const digest = createHash('sha256').update(record.fingerprint).digest('hex')
    expect(digest, `what ${RECORDED.household} asks the solver moved since the recording, so its pick may have. ${RE_RECORD}`).toBe(RECORDED.fingerprintSha256)
  })

  it('mints through the codec’s validator, and the record carries the recorded goal, levers, grade and flags', () => {
    const { scenario, record } = planted()
    expect(validateSavedRecommendation(record).ok).toBe(true)
    expect(scenario.chosenGoal, 'the plan’s goal is the one the run ranked for').toBe(RECORDED.goal)
    expect(record.goal).toBe(RECORDED.goal)
    expect(record.solverCodeVersion).toBe(RECORDED.solverCodeVersion)
    expect(record.mintedAt, 'minted on the day it is viewed').toBe(GATE_DAY)
    const { winner, grade } = RECORDED
    expect(record.action).toEqual({
      candidateId: winner.id,
      policy: winner.policy,
      ...(winner.drawdownOrder !== undefined ? { drawdownOrder: winner.drawdownOrder } : {}),
      rothConversion: winner.conversion === null ? { kind: 'none' } : { kind: 'plan', plan: winner.conversion },
    })
    expect(record.verdict).toEqual({
      ...(grade !== undefined ? { grade: grade.grade, subTenthCollapse: grade.subTenthCollapse } : {}),
      noChange: RECORDED.noChange,
      surplusRegime: RECORDED.surplusRegime,
      noDollarRegister: RECORDED.noDollarRegister,
    })
  })
})
