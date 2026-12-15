/**
 * KTD6 in letter (U11 round 1, item E3): a defect in the rule's reading AFTER every future's own catch reads the rule
 * UNREAD with the error's message as its reason, never as a failure of the plan's entered answer. Three sites, each with a
 * throw planted through its own seam:
 *  - `simulate`'s return (`ruleSurvivorPlanByYear`, `finishRuleReading`): a mocked `finishRuleReading` that throws;
 *  - `summarize`'s rule summary (`buildRuleSummary` → `reduceRuleFacts`): an impossible input, a reading whose run-out
 *    years hold one future fewer than the entered pass's, which the reducer's own guard refuses;
 *  - the date search's per-offset facts (`reduceRuleFacts`): a mocked reducer that throws at the third candidate.
 * Each asserts the entered answer is the unplanted run's, field for field, with the rule unread and naming the defect.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate, type SimOutput } from '@engine/simulate'
import { summarize } from '@engine/confidence'
import { runDateSearch } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { SpendingRuleRead } from '@shared/model'

const plant: { finish: boolean; reduceAtCall: number | undefined; reduceCalls: number } = { finish: false, reduceAtCall: undefined, reduceCalls: 0 }
vi.mock('@engine/spendingRule', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/spendingRule')>()
  return {
    ...real,
    finishRuleReading: (...args: Parameters<typeof real.finishRuleReading>) => {
      if (plant.finish) throw new Error('a defect planted in finishRuleReading')
      return real.finishRuleReading(...args)
    },
    reduceRuleFacts: (...args: Parameters<typeof real.reduceRuleFacts>) => {
      plant.reduceCalls++
      if (plant.reduceAtCall !== undefined && plant.reduceCalls === plant.reduceAtCall) throw new Error('a defect planted in reduceRuleFacts')
      return real.reduceRuleFacts(...args)
    },
  }
})
afterEach(() => {
  plant.finish = false
  plant.reduceAtCall = undefined
  plant.reduceCalls = 0
})

const resolved = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] the run did not resolve: ${o.reason}`)
  return o
}
const bgParams = () => {
  const p = buildSpineParams(DEV_SEEDS.budgetguardrails)
  if (p === null || p === undefined) throw new Error('[test] budgetguardrails builds no params')
  return { ...p, paths: 200 }
}

describe('KTD6 in letter: a defect after the futures’ own catch reads the rule unread, and the entered answer stands', () => {
  it('simulate’s return: a throw from finishRuleReading', () => {
    const p = bgParams()
    const seed = DEV_SEEDS.budgetguardrails.seed!
    const clean = resolved(simulate(p, seed)).distribution
    expect(clean.rule !== undefined && !('unread' in clean.rule), '[test setup] the clean run reads its rule').toBe(true)
    plant.finish = true
    const planted = resolved(simulate(p, seed)).distribution
    expect(planted.rule).toEqual({ unread: true, style: 'guardrails', reason: 'the rule’s reading failed once every future was in: a defect planted in finishRuleReading' })
    const { rule: _a, ...enteredClean } = clean
    const { rule: _b, ...enteredPlanted } = planted
    expect(enteredPlanted).toEqual(enteredClean)
  })

  it('summarize’s rule summary: the reducer refuses an impossible reading', () => {
    const p = bgParams()
    const seed = DEV_SEEDS.budgetguardrails.seed!
    const out = resolved(simulate(p, seed))
    const clean = summarize(out, p, seed)
    expect(clean.ruleSummary?.kind, '[test setup] the clean summary reads its rule').toBe('read')
    const read = out.distribution.rule as SpendingRuleRead
    const impossible = { ...out, distribution: { ...out.distribution, rule: { ...read, depletionYears: read.depletionYears.slice(1) } } }
    const s = summarize(impossible, p, seed)
    expect(s.ruleSummary?.kind).toBe('unread')
    expect(s.ruleSummary?.kind === 'unread' ? s.ruleSummary.reason : '').toMatch(/^the rule’s facts could not be reduced: .*different numbers of futures/)
    const { ruleSummary: _a, ...enteredClean } = clean
    const { ruleSummary: _b, ...enteredPlanted } = s
    expect(enteredPlanted).toEqual({ ...enteredClean, distribution: impossible.distribution })
  })

  it('the date search’s per-offset facts: a throw from the reducer at the third candidate', async () => {
    const d = DEV_SEEDS.datencguardrails
    const input = buildDateInput(d)
    if (input === null) throw new Error('[test] datencguardrails builds no date input')
    const clean = await runDateSearch(input, d.seed!, { tier: 'provisional' })
    if (clean.kind !== 'dates') throw new Error(`[test setup] the clean search gave ${clean.kind}`)
    expect(clean.rule?.kind, '[test setup] the clean search reads its rule').toBe('read')
    plant.reduceCalls = 0
    plant.reduceAtCall = 3
    const planted = await runDateSearch(input, d.seed!, { tier: 'provisional' })
    if (planted.kind !== 'dates') throw new Error(`the planted search gave ${planted.kind}`)
    expect(planted.rule).toEqual({ kind: 'unread', style: 'guardrails', reason: 'candidate Y=2: the rule’s facts could not be reduced: a defect planted in reduceRuleFacts' })
    const { rule: _a, ...enteredClean } = clean
    const { rule: _b, ...enteredPlanted } = planted
    expect(enteredPlanted).toEqual(enteredClean)
    // Two date searches at the provisional tier's 2,000 futures, eleven candidates each: given its own budget (about 7 s
    // a search here; the suite's 20 s hang guard would sit too close).
  }, 120_000)
})
