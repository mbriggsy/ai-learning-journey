/**
 * KTD6 in letter (U11 round 1, item E3): a defect in the rule's reading AFTER every future's own catch reads the rule
 * UNREAD with the error's message as its reason, never as a failure of the plan's entered answer. Three sites, each with a
 * throw planted through its own seam:
 *  - `simulate`'s return (`ruleSurvivorPlanByYear`, `finishRuleReading`): a mocked `finishRuleReading` that throws;
 *  - `summarize`'s rule summary (`buildRuleSummary` → `reduceRuleFacts`): an impossible input, a reading whose run-out
 *    years hold one future fewer than the entered pass's, which the reducer's own guard refuses;
 *  - the date search's per-offset facts (`reduceRuleFacts`): a mocked reducer that throws at the third candidate.
 * Each asserts the entered answer is the unplanted run's, field for field, with the rule unread and naming the defect.
 *
 * The year after a run-out, U3 (`docs/plans/features/after-run-out-build-spec.md`, KTD5, KTD8, R6; insights 020, 165):
 * the rule pass's run-out tail, planted at both ends. At the PRODUCER, a pass-through around `runTaxAwareDecumulation`
 * calls the real loop and then drops the last entry of the tail sink it was handed (no new `_spendingRulePlant` kind);
 * at the CONSUMER, the lane's write, a `runOutYearPaid` that throws. And the result gate: a lost future's
 * `ruleLivingFromRunOut` is written inside the future's catch, so a reading that fails after every future is in must
 * still take it off the result, beside its twin.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate, type SimOutput } from '@engine/simulate'
import { summarize } from '@engine/confidence'
import { runDateSearch } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import { NEVER_DEPLETED, type Distribution, type PersonInputs, type SimulationParams, type SpendingRuleRead } from '@shared/model'

const plant: { finish: boolean; reduceAtCall: number | undefined; reduceCalls: number; dropTail: boolean; markWorking: boolean; paidThrow: boolean; otherYear: boolean } = {
  finish: false,
  reduceAtCall: undefined,
  reduceCalls: 0,
  dropTail: false,
  markWorking: false,
  paidThrow: false,
  otherYear: false,
}
vi.mock('@engine/taxOverlay', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/taxOverlay')>()
  return {
    ...real,
    // The producer: the real loop, then the tail it wrote one entry short (only a sink the rule's pass handed it).
    runTaxAwareDecumulation: (...args: Parameters<typeof real.runTaxAwareDecumulation>) => {
      const out = real.runTaxAwareDecumulation(...args)
      const sink = args[7]?.runOutTailOut
      if (plant.dropTail && sink !== undefined && sink.length > 0) sink.pop()
      // Or its last entry marked a working year (a retired year after the rule's start, where no one works).
      if (plant.markWorking && sink !== undefined && sink.length > 1) sink[sink.length - 1] = { t: sink[sink.length - 1]!.t, kind: 'working' }
      // Or the plan as entered, run again for its later years (a tail sink with no rule's pass), out of money a year apart.
      if (plant.otherYear && sink !== undefined && args[7]?.spendingRule === undefined) return { ...out, depletionYear: out.depletionYear + 1 }
      return out
    },
  }
})
vi.mock('@engine/spendingRule', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/spendingRule')>()
  return {
    ...real,
    // The consumer: the one helper every reader of the tail calls.
    runOutYearPaid: (...args: Parameters<typeof real.runOutYearPaid>) => {
      if (plant.paidThrow) throw new Error('a defect planted in runOutYearPaid')
      return real.runOutYearPaid(...args)
    },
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
  plant.dropTail = false
  plant.markWorking = false
  plant.paidThrow = false
  plant.otherYear = false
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

describe('the year after a run-out (U3): a defect in the rule pass’s tail reads the rule unread, at the producer and at the consumer, and the result gate takes the lane’s figure off', () => {
  /** The entered answer: the distribution with the rule's reading and everything that rides beside it taken off. */
  const enteredOf = (d: Distribution) => {
    const { rule: _r, ledgerRows: _l, enteredLivingFromRuleRunOut: _e, ruleLivingFromRunOut: _p, enteredLivingPaid: _i, ...entered } = d
    return entered
  }
  /**
   * The lost future b9-106 worked by hand (`spendingRuleTrack.test.ts`, "a lost future’s later years as entered…"): one
   * person, 70, all in Roth, $80,000 a year from $800,000 on a steady market, a 12-year window; Guardrails at a typed 20%
   * start raises until the rule runs out in year 9, while as entered the plan lasts all 12 years.
   */
  const H = 12
  const person: PersonInputs = { sex: 'male', currentAge: 70, birthYear: 1956, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }
  const lost: SimulationParams = {
    initialPortfolio: 800_000,
    annualSpendingReal: 80_000,
    stockWeight: 1,
    people: [person],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0.05, stdDev: 0.16 }, bond: { mean: 0.02, stdDev: 0.06 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: 800_000 }, filing: 'single' },
    spendingRule: { style: 'guardrails', cutBeforeAge: 90, raiseBeforeAge: 90, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: false, startingRate: 0.2, holdFigureReal: 40_000 },
  }
  const steady = { stockZ: new Array<number>(H).fill(0), bondZ: new Array<number>(H).fill(0), longevityU: [0.5] }
  const lane = () => resolved(simulate(lost, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' })).distribution
  /** The clean lane, D first: the rule's track ends on its run-out row in year 9, the plan as entered lasts, and both
   *  later-years figures ride. */
  const cleanLane = () => {
    const d = lane()
    expect([d.ledgerRows?.at(-1)?.t, d.ledgerRows?.at(-1)?.ranOut, d.depletionYears[0]], '[test setup] the rule runs out in year 9; as entered the plan lasts').toEqual([9, true, NEVER_DEPLETED])
    expect(d.ruleLivingFromRunOut?.fromT, '[test setup] the clean lane carries what the rule’s later years paid').toBe(9)
    expect(d.enteredLivingFromRuleRunOut?.fromT).toBe(9)
    return d
  }
  const expectLaneUnread = (planted: Distribution, clean: Distribution, reason: RegExp) => {
    expect(planted.rule !== undefined && 'unread' in planted.rule ? planted.rule.reason : '').toMatch(reason)
    expect(['ledgerRows' in planted, 'enteredLivingFromRuleRunOut' in planted, 'ruleLivingFromRunOut' in planted]).toEqual([false, false, false])
    expect(enteredOf(planted)).toEqual(enteredOf(clean))
  }

  it('the producer, over many futures: a tail one entry short reads the rule unread with its reason, the entered answer standing', () => {
    const p = bgParams()
    const seed = DEV_SEEDS.budgetguardrails.seed!
    const clean = resolved(simulate(p, seed)).distribution
    const read = clean.rule as SpendingRuleRead
    expect('unread' in read, '[test setup] the clean run reads its rule').toBe(false)
    expect(read.depletionYears.some((y) => y !== NEVER_DEPLETED), '[test setup] the rule runs out on some future, so a tail was priced').toBe(true)
    plant.dropTail = true
    const planted = resolved(simulate(p, seed)).distribution
    expect(planted.rule !== undefined && 'unread' in planted.rule ? planted.rule.reason : '').toMatch(/^the rule’s pass failed in future \d+: \[simulate\] the run-out tail holds \d+ years where the future has \d+ from its run-out year \d+/)
    expect(enteredOf(planted)).toEqual(enteredOf(clean))
  })

  it('the producer, on the rule lane: a short tail handed to the lane’s write reads the rule unread, and the rows and both later-years figures go with it', () => {
    const clean = cleanLane()
    plant.dropTail = true
    expectLaneUnread(lane(), clean, /^the rule’s pass failed in future 0: \[simulate\] the run-out tail holds 2 years where the future has 3 from its run-out year 9/)
  })

  it('the producer, on the rule lane: a year after the rule’s start marked a working year reads the rule unread', () => {
    const clean = cleanLane()
    plant.markWorking = true
    expectLaneUnread(lane(), clean, /^the rule’s pass failed in future 0: \[simulate\] the run-out tail marks year 11 a working year, at or after the rule's start year 0/)
  })

  it('the consumer, the lane’s write: a throw from the helper reads the rule unread on the lane; over many futures nothing reads the tail, so the reading stands', () => {
    const clean = cleanLane()
    plant.paidThrow = true
    expectLaneUnread(lane(), clean, /^the rule’s pass failed in future 0: a defect planted in runOutYearPaid$/)
    // KTD9: nothing on the many-futures path reads the tail yet (the fold is U4's), so the same plant leaves that reading
    // as it was, field for field.
    const p = bgParams()
    const seed = DEV_SEEDS.budgetguardrails.seed!
    plant.paidThrow = false
    const many = resolved(simulate(p, seed)).distribution
    plant.paidThrow = true
    expect(resolved(simulate(p, seed)).distribution).toEqual(many)
  })

  it('the plan as entered’s own later years (the key figure’s council, 2026-12-16): a defect in their tail, their year or their pricing reads the RULE unread, and the entered answer stands', () => {
    // $700,000 runs out as entered in year 10 (`spendingRuleTrack.test.ts`); Guardrails at a typed 5% start cuts and lasts,
    // so the only run-out tail on this lane is the plan as entered's, from its second run.
    const p: SimulationParams = { ...lost, initialPortfolio: 700_000, overlay: { ...lost.overlay!, buckets: { taxable: 0, pretax: 0, roth: 700_000 } }, spendingRule: { ...lost.spendingRule!, startingRate: 0.05 } as NonNullable<SimulationParams['spendingRule']> }
    const own = () => resolved(simulate(p, 1, { namedFuture: steady, ledgerRows: true, ledgerTrack: 'rule' })).distribution
    const clean = own()
    expect([clean.ledgerRows?.at(-1)?.ranOut, clean.depletionYears[0], clean.enteredLivingPaid?.living.length], '[test setup] the rule lasts; as entered the money runs out in year 10').toEqual([false, 10, 12])
    const unreadBy = (reason: RegExp) => {
      const planted = own()
      expect(planted.rule !== undefined && 'unread' in planted.rule ? planted.rule.reason : '').toMatch(reason)
      expect(['ledgerRows' in planted, 'enteredLivingPaid' in planted]).toEqual([false, false])
      expect(enteredOf(planted)).toEqual(enteredOf(clean))
    }
    plant.dropTail = true
    unreadBy(/^the rule’s pass failed in future 0: \[simulate\] the run-out tail holds 1 years where the future has 2 from its run-out year 10/)
    plant.dropTail = false
    plant.otherYear = true
    unreadBy(/^the rule’s pass failed in future 0: \[simulate\] the plan as entered ran out in year 10, and in year 11 when run again/)
    plant.otherYear = false
    plant.paidThrow = true
    unreadBy(/^the rule’s pass failed in future 0: a defect planted in runOutYearPaid$/)
    plant.paidThrow = false
    // The result gate: a reading that fails once every future is in takes it off too.
    plant.finish = true
    unreadBy(/^the rule’s reading failed once every future was in: a defect planted in finishRuleReading$/)
  })

  it('the result gate (insight 020): a reading that fails once every future is in takes the lane’s figure off, beside its twin and the rows', () => {
    const clean = cleanLane()
    plant.finish = true
    const planted = lane()
    expect(planted.rule).toEqual({ unread: true, style: 'guardrails', reason: 'the rule’s reading failed once every future was in: a defect planted in finishRuleReading' })
    expect(['ledgerRows' in planted, 'enteredLivingFromRuleRunOut' in planted, 'ruleLivingFromRunOut' in planted]).toEqual([false, false, false])
    expect(enteredOf(planted)).toEqual(enteredOf(clean))
  })
})
