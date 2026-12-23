/**
 * The mix that shifts, intake's half (the shifting mix build): the saved path read year by year, and every params builder
 * carrying it. Expected figures are worked by hand in each comment (DND 012).
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { ledgerRowCashIn, ledgerRowCashOut } from '@engine/sequencing'
import { simulate, steadyFuture, steadyGrowthFactor, validateParams } from '@engine/simulate'
import { steadyGrowthAt } from '@engine/spendingRule'
import type { EnteredAccount, MixPath, SimulationParams, YieldFormV12 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams, buildTableBase, yieldTableReadForRun } from '../intakeMap'
import { liveMixPath, mixIn, mixPathPassed, mixPathShare } from '../mixPath'
import { buildSolveRequest } from '../solveDispatch'
import { applyStress, dropAtStopHasStocks, planFacts, stressBases, stressOffer } from '../stress'
import { yieldChangeBetween, type YieldTable } from '../taxableYield'
import { applyBundle } from '../whatIf'

const exact = (stockPct: number, bondPct: number, cashPct: number) => ({ kind: 'exact', stockPct, bondPct, cashPct }) as const
/** `d` with every account at one hand mix, and a path. */
const at = (d: ScenarioDraft, mix: readonly [number, number, number], mixPath?: MixPath): ScenarioDraft => ({
  ...d,
  enteredAccounts: d.enteredAccounts.map((a) => {
    const { ticker: _t, holdings: _h, yieldForm: _y, ...rest } = a
    return { ...rest, manualBlend: exact(...mix) } as EnteredAccount
  }),
  ...(mixPath !== undefined ? { mixPath } : {}),
})
const Y = DEV_SEEDS.retired.startCalendarYear
const TO_40: MixPath = { stockPct: 40, bondPct: 40, cashPct: 20, byYear: Y + 10 }

describe('the rule', () => {
  it('today’s mix in the first year, equal steps between, the target from the end year on', () => {
    const p = liveMixPath(at(DEV_SEEDS.retired, [80, 20, 0], TO_40))!
    expect(mixIn(p, Y)).toEqual({ stock: 0.8, bond: 0.2, cash: 0 })
    // Halfway: 80 to 40 is 60, 20 to 40 is 30, 0 to 20 is 10.
    const half = mixIn(p, Y + 5)
    expect([half.stock, half.bond, half.cash].map((v) => Math.round(v * 1e9) / 1e9)).toEqual([0.6, 0.3, 0.1])
    expect(mixIn(p, Y + 10)).toEqual({ stock: 0.4, bond: 0.4, cash: 0.2 })
    expect(mixIn(p, Y + 40)).toEqual({ stock: 0.4, bond: 0.4, cash: 0.2 })
  })

  it('a start year is the first that differs from today’s mix; the same year at both ends is one step', () => {
    const later = liveMixPath(at(DEV_SEEDS.retired, [80, 20, 0], { ...TO_40, fromYear: Y + 7 }))!
    expect([0, 6, 7, 10].map((t) => mixPathShare(later, Y + t))).toEqual([0, 0, 0.25, 1])
    const step = liveMixPath(at(DEV_SEEDS.retired, [80, 20, 0], { ...TO_40, fromYear: Y + 10 }))!
    expect([8, 9, 10].map((t) => mixPathShare(step, Y + t))).toEqual([0, 0, 1])
  })

  it('a start before the plan’s first year starts there, and the years are the plan’s, never the clock’s', () => {
    const p = liveMixPath(at(DEV_SEEDS.retired, [80, 20, 0], { ...TO_40, fromYear: Y - 3 }))!
    expect(p.heldTo).toBe(Y)
    expect(mixPathShare(p, Y + 1)).toBeCloseTo(0.1, 12)
  })

  it('a change already over, or nothing to move from, runs nothing', () => {
    for (const byYear of [Y, Y - 5]) {
      const d = at(DEV_SEEDS.retired, [80, 20, 0], { ...TO_40, byYear })
      expect(mixPathPassed(d)).toBe(true)
      expect(liveMixPath(d)).toBeNull()
      expect(buildSpineParams(d)).toEqual(buildSpineParams(at(DEV_SEEDS.retired, [80, 20, 0])))
    }
    expect(liveMixPath({ ...DEV_SEEDS.retired, enteredAccounts: [], mixPath: TO_40 })).toBeNull()
    const zero = { ...DEV_SEEDS.retired, enteredAccounts: DEV_SEEDS.retired.enteredAccounts.map((a) => ({ ...a, valueToday: 0 })), mixPath: TO_40 } as ScenarioDraft
    expect(buildSpineParams(zero)?.stockWeightByYear).toBeUndefined()
  })
})

describe('a target the accounts already hold', () => {
  it('is no change: nothing moves, and the run is the plan’s with none saved', () => {
    const now = { stockPct: 40, bondPct: 40, cashPct: 20 }
    const d = at(DEV_SEEDS.retired, [40, 40, 20], { ...now, byYear: Y + 10 })
    expect(liveMixPath(d)).toBeNull()
    expect(buildSpineParams(d)).toEqual(buildSpineParams(at(DEV_SEEDS.retired, [40, 40, 20])))
    // The stock share alone can stand still while bonds and cash trade places: that still moves the yield.
    expect(liveMixPath(at(DEV_SEEDS.retired, [40, 40, 20], { ...now, bondPct: 50, cashPct: 10, byYear: Y + 10 }))).not.toBeNull()
  })
})

describe('every params builder carries the list', () => {
  const check = (p: SimulationParams, label: string) => {
    expect(p.stockWeightByYear, label).toHaveLength(p.maxHorizonYears)
    expect(p.stockWeightByYear![0], label).toBe(p.stockWeight)
    expect(p.stockWeightByYear![10], label).toBeCloseTo(0.4, 12)
    expect(p.overlay!.taxableYield!.shift!.share.slice(0, 11).map((s) => Math.round(s * 10)), label).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(validateParams(p), label).toBeNull()
  }

  it('a plan with no path writes neither key', () => {
    const p = buildSpineParams(DEV_SEEDS.retired)!
    expect('stockWeightByYear' in p).toBe(false)
    expect('shift' in p.overlay!.taxableYield!).toBe(false)
  })

  it('the retired run, a solve request and a stress copy', () => {
    const d = at(DEV_SEEDS.retired, [80, 20, 0], TO_40)
    const spine = buildSpineParams(d)!
    check(spine, 'spine')
    const solve = buildSolveRequest({ ...d, chosenGoal: 'leave-more' }, 20_790)
    if (typeof solve === 'string') throw new Error(`[test] refused: ${solve}`)
    check(solve.base, 'the solve request')
    const drop = applyStress(d, { id: 'drop-now', size: 20 }, planFacts(spine, undefined))
    if (!drop.ok || drop.editParams === undefined) throw new Error('[test] the drop is refused')
    check(drop.editParams(spine), 'a stress copy')
    expect(simulate({ ...drop.editParams(spine), paths: 20 }, 3).indeterminate).toBe(false)
  })

  it('each date candidate, on the same calendar years at every stop', () => {
    const d = at(DEV_SEEDS.date, [80, 20, 0], { ...TO_40, byYear: DEV_SEEDS.date.startCalendarYear + 10 })
    const input = buildDateInput(d)!
    const at0 = buildCandidateParams(input, 0, 20)
    for (const stop of [0, 4]) check(buildCandidateParams(input, stop, 20), `stop ${stop}`)
    expect(buildCandidateParams(input, 4, 20).stockWeightByYear).toEqual(at0.stockWeightByYear)
  })

  it('a what-if keeps the path, and the mix lever drops it for one mix for life', () => {
    const d = at(DEV_SEEDS.retired, [80, 20, 0], TO_40)
    const run = (levers: Parameters<typeof applyBundle>[1]) => {
      const out = applyBundle(d, levers, Y)
      if (!out.ok) throw new Error('[test] refused')
      const base = buildTableBase(out.draft, undefined, 'entered')
      if (base.kind !== 'run') throw new Error('[test] no run')
      return base.params
    }
    check(run([{ kind: 'withdrawal-order', policy: 'taxable-first' }]), 'another lever')
    const mixed = run([{ kind: 'mix', stockPct: 30, bondPct: 70, cashPct: 0 }])
    expect(mixed.stockWeight).toBeCloseTo(0.3, 12)
    expect('stockWeightByYear' in mixed || 'shift' in mixed.overlay!.taxableYield!).toBe(false)
    expect(d.mixPath, 'the plan itself is untouched').toEqual(TO_40)
  })
})

describe('the brokerage yield moves by the change in the estimate', () => {
  it('by hand on a made-up table, and a typed account’s rates stay under it', () => {
    // Stocks pay 1%, half qualified; bonds 4%, all ordinary; cash 3%, all ordinary. 80/20/0 to 40/40/20:
    // ordinary 0.8 × 0.5% + 0.2 × 4% = 1.2%, then 0.4 × 0.5% + 0.4 × 4% + 0.2 × 3% = 2.4%; qualified 0.4%, then 0.2%.
    const table: YieldTable = {
      stock: { yield: 0.01, qualifiedShare: 0.5, distributionShare: 0 },
      bond: { yield: 0.04, qualifiedShare: 0, distributionShare: 0 },
      cash: { yield: 0.03, qualifiedShare: 0, distributionShare: 0 },
    }
    const c = yieldChangeBetween({ stock: 0.8, bond: 0.2, cash: 0 }, { stock: 0.4, bond: 0.4, cash: 0.2 }, table)
    expect(c.ordinary).toBeCloseTo(0.012, 12)
    expect(c.qualified).toBeCloseTo(-0.002, 12)
    expect(c.taxFree).toBe(0)
  })

  it('a plan whose brokerage accounts are all typed reads the yield table once its mix shifts', () => {
    const form: YieldFormV12 = { taxYear: Y - 1, decemberBalance: 100_000, ordinaryDividends: 1_000, qualifiedDividends: 900, capitalGainDistributions: 0, interest: 0, treasuryInterest: 0, taxFreeInterest: 0, exemptInterestDividends: 0 } as unknown as YieldFormV12
    const base = at(DEV_SEEDS.retired, [80, 20, 0])
    const typed: ScenarioDraft = { ...base, enteredAccounts: [{ ownerIndex: 0, kind: 'brokerage', valueToday: 900_000, basis: 900_000, manualBlend: exact(80, 20, 0), yieldForm: form }] }
    expect(yieldTableReadForRun(typed)).toBe('unpriced')
    expect(yieldTableReadForRun({ ...typed, mixPath: TO_40 })).toBe('priced')
  })
})

describe('Stress Test’s market drops on a mix that shifts', () => {
  const S = DEV_SEEDS.date.startCalendarYear
  const facts = (mix: readonly [number, number, number], path: MixPath, stop: number | undefined) => {
    const d = at(DEV_SEEDS.date, mix, path)
    const p = buildCandidateParams(buildDateInput(d)!, stop ?? 0, 10)
    return { d, p, facts: planFacts(p, stop) }
  }

  it('at retirement falls on the share held as the stop year opens, the year before’s', () => {
    // 80 to 40 over ten years; the year before a stop 5 years out stands 4 tenths along: 80 − 16 = 64%.
    const x = facts([80, 20, 0], { ...TO_40, byYear: S + 10 }, 5)
    expect(x.facts.stockWeightAtStop).toBeCloseTo(0.64, 12)
    expect(stressBases(x.d, x.p, 1_000_000, 5).stockWeightAtStop).toBeCloseTo(0.64, 12)
    expect(planFacts(x.p, 0).stockWeightAtStop, 'a stop in the first year is today’s').toBeUndefined()
  })

  it('no stocks by the stop year, none until later, and none at all each say their own reason', () => {
    const gone = facts([80, 20, 0], { stockPct: 0, bondPct: 100, cashPct: 0, byYear: S + 3 }, 5)
    expect(stressOffer(gone.d, 'drop-now', gone.facts)).toBeNull()
    expect(stressOffer(gone.d, 'drop-at-retirement', gone.facts)).toEqual({ kind: 'no-stocks-at-stop' })
    const later = facts([0, 100, 0], { ...TO_40, byYear: S + 10 }, 5)
    expect(stressOffer(later.d, 'drop-now', later.facts)).toEqual({ kind: 'no-stocks-yet', id: 'drop-now' })
    expect(stressOffer(later.d, 'drop-at-retirement', later.facts)).toBeNull()
    // Stocks only after the stop year: the stop year is the reason, never today.
    const after = facts([0, 100, 0], { ...TO_40, byYear: S + 10, fromYear: S + 8 }, 5)
    expect(stressOffer(after.d, 'drop-at-retirement', after.facts)).toEqual({ kind: 'no-stocks-at-stop' })
    expect([gone, later, after].map((x) => dropAtStopHasStocks(x.facts))).toEqual([false, true, false])
    const never = facts([0, 100, 0], { stockPct: 0, bondPct: 50, cashPct: 50, byYear: S + 10 }, 5)
    for (const id of ['drop-now', 'drop-at-retirement'] as const) expect(stressOffer(never.d, id, never.facts)).toEqual({ kind: 'no-stocks', id })
  })
})

// Long-term care landed on main between this build and its landing: the one test where both keys ride one run.
describe('a mix that shifts beside a long-term care cost', () => {
  it('both reach the run, every year row adds up, and each year grows at its own mix', () => {
    const care: ScenarioDraft['longTermCareByPerson'] = [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }]
    const rowsFor = (d: ScenarioDraft) => {
      const params = { ...buildSpineParams(d)!, paths: 1 }
      expect(validateParams(params)).toBeNull()
      const out = simulate(params, 7, { namedFuture: steadyFuture(params), ledgerRows: true })
      if (out.indeterminate || out.infeasible) throw new Error(`[test] ${out.reason}`)
      return { params, rows: out.distribution.ledgerRows! }
    }
    const { params, rows } = rowsFor({ ...at(DEV_SEEDS.retired, [80, 20, 0], TO_40), longTermCareByPerson: care })
    expect([params.stockWeightByYear?.length, params.longTermCare?.length]).toEqual([params.maxHorizonYears, 2])
    expect(rows.filter((r) => r.careCost !== undefined && !r.ranOut).length, '[non-vacuity] both care years are paid').toBe(2)
    const steady = steadyGrowthFactor(params)
    rows.forEach((r, t) => {
      if (r.ranOut) return
      const g = r.growthScale
      expect(g, `growth, year ${t}`).toBeCloseTo(steadyGrowthAt(steady, t), 12)
      const credit = r.leftOverCredit + (r.oneTimeIn ?? 0)
      expect((r.start.taxable - r.draw.taxable + r.rmdToTaxable) * g + r.contribution.taxable + credit, `taxable, year ${t}`).toBeCloseTo(r.end.taxable, 2)
      expect((r.start.pretax - r.conversion - r.draw.pretax - r.rmdToTaxable) * g + r.contribution.pretax, `pretax, year ${t}`).toBeCloseTo(r.end.pretax, 2)
      expect((r.start.roth + r.conversion - r.draw.roth) * g + r.contribution.roth, `roth, year ${t}`).toBeCloseTo(r.end.roth, 2)
      expect(Math.abs(ledgerRowCashIn(r) - ledgerRowCashOut(r)! - r.incomeNotKept), `cash, year ${t}`).toBeLessThan(2)
      if (rows[t + 1] !== undefined) expect(rows[t + 1]!.start, `year ${t} opens the next`).toEqual(r.end)
    })
    // The mix sets the growth and the care leaves it alone: each year grows as it does on the same path with no care cost.
    const noCare = rowsFor(at(DEV_SEEDS.retired, [80, 20, 0], TO_40)).rows
    const oneMix = rowsFor({ ...at(DEV_SEEDS.retired, [80, 20, 0]), longTermCareByPerson: care }).rows
    for (const t of [0, 5, 12]) expect(rows[t]!.growthScale, `year ${t}`).toBeCloseTo(noCare[t]!.growthScale, 12)
    expect(rows[0]!.growthScale).toBe(oneMix[0]!.growthScale)
    expect(rows[12]!.growthScale).toBeLessThan(oneMix[12]!.growthScale)
    // And the mix leaves the care alone: the same dollars in the same years.
    expect(rows.map((r) => r.careCost)).toEqual(oneMix.map((r) => r.careCost))
  })
})
