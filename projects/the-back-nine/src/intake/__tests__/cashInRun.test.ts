/**
 * The cash share every run carries (`intakeMap.cashInRun`): off the household's own mix, on each builder's params. The
 * expected shares are worked by hand in each comment (DND 012).
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { cashRealReturn } from '@engine/reference/methodology'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { EnteredAccount, MixPath, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { blendedMix } from '../householdMix'
import { buildDateInput, buildSpineParams, buildTableBase } from '../intakeMap'
import { buildSolveRequest } from '../solveDispatch'
import { applyStress, planFacts } from '../stress'
import { applyBundle } from '../whatIf'

/** `d` with each account at a hand mix of its own (the last mix repeats), and a path. */
const at = (d: ScenarioDraft, mixes: readonly (readonly [number, number, number])[], mixPath?: MixPath): ScenarioDraft => ({
  ...d,
  enteredAccounts: d.enteredAccounts.map((a, i) => {
    const { ticker: _t, holdings: _h, yieldForm: _y, ...rest } = a
    const [stockPct, bondPct, cashPct] = mixes[Math.min(i, mixes.length - 1)]!
    return { ...rest, manualBlend: { kind: 'exact', stockPct, bondPct, cashPct } } as EnteredAccount
  }),
  ...(mixPath !== undefined ? { mixPath } : {}),
})
const R = DEV_SEEDS.retired
const Y = R.startCalendarYear

describe('the share', () => {
  it('no cash in any account writes no key at all', () => {
    expect('cash' in buildSpineParams(at(R, [[60, 40, 0]]))!).toBe(false)
  })

  it('is of all the savings, by balance, at the sourced return', () => {
    const [first] = R.enteredAccounts
    const two = { ...R, enteredAccounts: [{ ...first!, id: 'a', valueToday: 300_000 }, { ...first!, id: 'b', valueToday: 100_000 }] }
    // 300,000 × 10% + 100,000 × 90% = 120,000 of 400,000: 30%.
    const cash = buildSpineParams(at(two, [[60, 30, 10], [0, 10, 90]]))!.cash!
    expect(cash.weight).toBeCloseTo(0.3, 12)
    expect(cash.realReturn).toBe(cashRealReturn.value)
    expect('weightByYear' in cash).toBe(false)
  })

  it('a fund’s own cash counts: the run’s share is the one Asset Allocation shows', () => {
    const d = DEV_SEEDS.date
    const shown = blendedMix(d.enteredAccounts, d.tickerClassifications)!.mix.cash
    expect(shown).toBeGreaterThan(0)
    expect(buildDateInput(d)!.params.cash!.weight).toBe(shown)
  })
})

describe('a mix that shifts', () => {
  // 80/20/0 to 40/40/20 over ten years: cash is 0, 2%, 4% … 20%, then 20% for good.
  const INTO: MixPath = { stockPct: 40, bondPct: 40, cashPct: 20, byYear: Y + 10 }
  const check = (p: SimulationParams, label: string): void => {
    expect(p.cash!.weight, label).toBe(0)
    expect(p.cash!.weightByYear!.slice(0, 12).map((w) => Math.round(w * 1e9) / 1e9), label).toEqual([0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2, 0.2])
    expect(validateParams(p), label).toBeNull()
  }

  it('into cash, from none: every builder’s run carries each year’s share', () => {
    const d = at(R, [[80, 20, 0]], INTO)
    const spine = buildSpineParams(d)!
    check(spine, 'spine')
    const solve = buildSolveRequest({ ...d, chosenGoal: 'leave-more' }, 20_790)
    if (typeof solve === 'string') throw new Error(`[test] refused: ${solve}`)
    check(solve.base, 'a solve request')
    const input = buildDateInput(at(DEV_SEEDS.date, [[80, 20, 0]], { ...INTO, byYear: DEV_SEEDS.date.startCalendarYear + 10 }))!
    for (let stop = 0; stop <= 10; stop++) check(buildCandidateParams(input, stop, 20), `stop ${stop}`)
  })

  it('out of cash: the key stays, and the later years hold none', () => {
    const cash = buildSpineParams(at(R, [[60, 20, 20]], { stockPct: 60, bondPct: 40, cashPct: 0, byYear: Y + 2 }))!.cash!
    expect(cash.weight).toBe(0.2)
    expect(cash.weightByYear!.slice(0, 4).map((w) => Math.round(w * 1e9) / 1e9)).toEqual([0.2, 0.1, 0, 0])
  })

  it('a path that never touches cash writes no key', () => {
    expect('cash' in buildSpineParams(at(R, [[80, 20, 0]], { stockPct: 40, bondPct: 60, cashPct: 0, byYear: Y + 10 }))!).toBe(false)
  })
})

describe('beside giving sent straight from an IRA, in North Carolina', () => {
  it('two years of an IRA all in cash: the gift leaves first and counts toward the required withdrawal, and what stays earns cash’s return', () => {
    // Alex, 76, has a $1,000,000 IRA all in cash and gives $12,000 from it; they spend $60,000 and have $40,000 of rent.
    //   2026: 1,000,000 ÷ 23.7 = 42,194.09 must leave: 12,000 as the gift, 30,194.09 taxed. 957,805.91 × 1.0068 = 964,318.99 stays.
    //   North Carolina: 40,000 + 30,194.09 − 25,500 = 44,694.09, at 3.99% $1,783.29. The gift is in no part of it.
    //   2027: 964,318.99 ÷ 22.9 = 42,109.99 must leave, and 922,209.00 × 1.0068 = 928,480.02 stays.
    const [alex, sam] = DEV_SEEDS.ncloss.people
    const rent = { ownerIndex: 0, type: 'rental', annualRealToday: 40_000, startAge: 50, colaMode: 'real-flat', survivorPct: 1 } as const
    const { lossCarryover: _loss, oneTimeInflows: _sale, rothConversion: _roth, ...plan } = DEV_SEEDS.ncloss as ScenarioDraft
    const d = {
      ...plan,
      people: [{ ...alex, pia: 0 }, { ...sam!, pia: 0 }],
      retirementState: 'NC',
      enteredAccounts: [{ id: 'ira', ownerIndex: 0, kind: 'traditional-ira', valueToday: 1_000_000, manualBlend: { kind: 'exact', stockPct: 0, bondPct: 0, cashPct: 100 } }],
      incomeStreams: [rent],
      annualSpendingReal: 60_000,
      taxDeductions: { giving: { amount: 12_000, inExpenses: true, fromIra: true } },
    } as unknown as ScenarioDraft
    const p = buildSpineParams(d)!
    expect(p.cash!.weight).toBe(1)
    const o = simulate({ ...p, paths: 1 }, 7, { ledgerRows: true, namedFuture: steadyFuture(p) })
    if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
    const [first, second] = o.distribution.ledgerRows!
    expect(first!.taxParts!.pretaxTaxed).toBeCloseTo(30_194.09, 2)
    expect(first!.end.pretax).toBeCloseTo(964_318.99, 2)
    expect(first!.taxParts!.stateTax).toBeCloseTo(1_783.29, 2)
    expect(second!.end.pretax).toBeCloseTo(928_480.02, 1)
  })
})

describe('the copies', () => {
  const run = (levers: Parameters<typeof applyBundle>[1]): SimulationParams => {
    const out = applyBundle(R, levers, Y)
    if (!out.ok) throw new Error('[test] refused')
    const base = buildTableBase(out.draft, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('[test] no run')
    return base.params
  }

  it('a what-if’s mix is the what-if’s cash', () => {
    expect(run([{ kind: 'mix', stockPct: 30, bondPct: 25, cashPct: 45 }]).cash!.weight).toBeCloseTo(0.45, 12)
    expect('cash' in run([{ kind: 'mix', stockPct: 30, bondPct: 70, cashPct: 0 }])).toBe(false)
  })

  it('lower returns and higher inflation reach cash by the bonds’ own two formulas, and a drop leaves it alone', () => {
    const p = buildSpineParams(R)!
    const c = p.cash!
    const edit = (choice: Parameters<typeof applyStress>[1]): SimulationParams => {
      const r = applyStress(R, choice, planFacts(p, undefined))
      if (!r.ok || r.editParams === undefined) throw new Error('[test] refused')
      return r.editParams(p)
    }
    // Two points off 0.68% is 1.32% lost a year.
    expect(edit({ id: 'lower-returns', size: 2 }).cash).toEqual({ ...c, realReturn: expect.closeTo(-0.0132, 12) })
    // The same dollars on prices rising 5% a year, not 3%: 1.0068 × 1.03 / 1.05 − 1 = −1.2377%.
    expect(edit({ id: 'higher-inflation', size: 2 }).cash!.realReturn).toBeCloseTo(-0.0123771, 7)
    expect(edit({ id: 'drop-now', size: 20 }).cash).toEqual(c)
    expect(c.realReturn, 'the plan itself is untouched').toBe(cashRealReturn.value)
  })
})
