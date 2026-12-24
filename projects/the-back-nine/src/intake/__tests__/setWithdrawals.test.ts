/** Set withdrawals, the intake half: which years B9 takes one, what the run carries, the what-if's refusals, and that every
 *  strategy keeps them. Made-up figures; the years are worked by hand. */
import { describe, expect, it } from 'vitest'
import { applyBundle } from '@intake/whatIf'
import { buildDateInput, buildSpineParams, isDateRoute } from '@intake/intakeMap'
import { setWithdrawalLeftOut, setWithdrawalNever, setWithdrawalOpens, setWithdrawalsParams, sharedSetYear, withSetWithdrawals } from '@intake/setWithdrawals'
import { applyCandidate } from '@engine/solver/candidates'
import { committedIncomeForYear, enumerateSolveCandidates } from '@engine/solver/solveAnchor'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import { twoPartWorkingYearCost } from '@intake/workingYearQuote'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { LedgerYearRow, SetWithdrawal, SimulationParams, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

const RETIRED = DEV_SEEDS.retired
const Y = RETIRED.startCalendarYear
const aged = (d: ScenarioDraft, a: number, b: number): ScenarioDraft => ({ ...d, people: [{ ...d.people[0], currentAge: a }, { ...d.people[1], currentAge: b }] })
const pre = (personIndex: number, firstYear: number, years: number, amountReal = 20_000): SetWithdrawal => ({ pot: 'pretax', personIndex, amountReal, firstYear, years })
const roth = (firstYear: number, years: number): SetWithdrawal => ({ pot: 'roth', amountReal: 9_000, firstYear, years })

describe('the years B9 takes one', () => {
  it('pre-tax opens the year its own person turns 60, Roth the year the last owner does, Taxable at once', () => {
    const d: ScenarioDraft = { ...aged(RETIRED, 58, 55), enteredAccounts: RETIRED.enteredAccounts.filter((a) => a.kind !== 'roth-ira' && a.kind !== 'roth-401k') }
    expect(setWithdrawalOpens(d, { pot: 'pretax', personIndex: 0 })).toEqual({ year: Y + 2, personIndex: 0 })
    expect(setWithdrawalOpens(d, { pot: 'roth' }), 'no Roth account: both people').toEqual({ year: Y + 5, personIndex: 1 })
    expect(setWithdrawalOpens({ ...d, enteredAccounts: [{ ...RETIRED.enteredAccounts[0]!, kind: 'roth-ira', ownerIndex: 0 }] }, { pot: 'roth' })).toEqual({ year: Y + 2, personIndex: 0 })
    // A conversion moves the other one's pre-tax money into the Roth pot, so the figure waits for them too.
    const converts: ScenarioDraft = { ...d, enteredAccounts: [{ ...RETIRED.enteredAccounts[0]!, kind: 'roth-ira', ownerIndex: 0 }, { ...RETIRED.enteredAccounts[0]!, kind: '401k', ownerIndex: 1 }], rothConversion: { annualAmountReal: 9_000, startYearOffset: 0, years: 5 } }
    expect(setWithdrawalOpens(converts, { pot: 'roth' })).toEqual({ year: Y + 5, personIndex: 1 })
    expect(setWithdrawalOpens({ ...converts, rothConversion: undefined }, { pot: 'roth' })).toEqual({ year: Y + 2, personIndex: 0 })
    expect(setWithdrawalOpens(d, { pot: 'taxable' })).toBeNull()
    expect(setWithdrawalOpens(aged(d, 60, 70), { pot: 'pretax', personIndex: 0 })).toBeNull()
  })

  it('the run carries each figure in its own years, less the years before 60 and outside the plan; two of different years add none twice', () => {
    const d = { ...aged(RETIRED, 58, 70), setWithdrawals: [pre(0, Y, 4), pre(1, Y - 2, 3, 5_000), roth(Y + 3, 40)] }
    const p = setWithdrawalsParams(d, 5)!
    expect(p.pretaxByPerson).toEqual([[0, 0, 20_000, 20_000, 0], [5_000, 0, 0, 0, 0]])
    expect(p.roth).toEqual([0, 0, 0, 9_000, 9_000])
    expect(p.taxable).toEqual([0, 0, 0, 0, 0])
    expect(setWithdrawalLeftOut(d, pre(0, Y, 4))).toEqual({ years: [Y, Y + 1], personIndex: 0 })
    expect(setWithdrawalLeftOut(d, pre(0, Y + 2, 4))).toBeNull()
    // None in a year the run can take: the run of a plan with none.
    expect(setWithdrawalsParams({ ...d, setWithdrawals: [pre(0, Y, 2)] }, 5)).toBeUndefined()
    expect(setWithdrawalsParams({ ...d, setWithdrawals: [pre(1, Y - 5, 5)] }, 5)).toBeUndefined()
  })

  it('never, and shared years', () => {
    const d = aged(RETIRED, 58, 70)
    expect(setWithdrawalNever(d, pre(1, Y - 5, 5), Y + 30)).toBe('ended')
    expect(setWithdrawalNever(d, pre(1, Y + 31, 5), Y + 30)).toBe('after-plan')
    expect(setWithdrawalNever(d, pre(0, Y, 2), Y + 30)).toBe('under-60')
    expect(setWithdrawalNever(d, pre(0, Y, 3), Y + 30)).toBeNull()
    expect(sharedSetYear([pre(0, Y, 5), pre(1, Y, 5), pre(0, Y + 5, 2)])).toBeNull()
    expect(sharedSetYear([pre(0, Y, 5), roth(Y, 5), pre(0, Y + 4, 2)])).toBe(Y + 4)
  })
})

describe('the plan’s run and the strategies', () => {
  it('a plan with none, and one with none left to take, build the run of today; a real one passes every check', () => {
    const plain = buildSpineParams(RETIRED)!
    expect('setWithdrawals' in plain.overlay!).toBe(false)
    expect(buildSpineParams({ ...RETIRED, setWithdrawals: [pre(0, Y - 9, 3)] })).toEqual(plain)
    const set = buildSpineParams({ ...RETIRED, setWithdrawals: [pre(0, Y, 8)] })!
    expect(validateParams(set)).toBeNull()
    expect(set.overlay!.setWithdrawals!.pretaxByPerson[0]!.slice(0, 9)).toEqual([...Array.from({ length: 8 }, () => 20_000), 0])
  })

  it('every strategy keeps them, the one that converts nothing too, and the room left to convert counts them', () => {
    const plain = buildSpineParams(RETIRED)!
    const set = buildSpineParams({ ...RETIRED, setWithdrawals: [pre(0, Y, 30)] })!
    const candidates = enumerateSolveCandidates(set)!.candidates
    expect(candidates.length).toBeGreaterThan(10)
    for (const c of candidates) expect(applyCandidate(set, c).overlay!.setWithdrawals).toBe(set.overlay!.setWithdrawals)
    for (const t of [0, 1]) {
      const [was, is] = [committedIncomeForYear(plain, t).rmd, committedIncomeForYear(set, t).rmd]
      expect(is, `t=${t}`).toBeCloseTo(Math.max(20_000, was), 6)
    }
  })

  it('a stop-date search keeps the calendar years at every date it tries', () => {
    const d = DEV_SEEDS.date
    expect(isDateRoute(d)).toBe(true)
    const first = d.startCalendarYear + 20
    const input = buildDateInput({ ...d, setWithdrawals: [pre(0, first, 2)] })!
    for (const y of [0, 4, 10]) {
      const track = buildCandidateParams(input, y, 1).overlay!.setWithdrawals!.pretaxByPerson[0]!
      expect(track.flatMap((v, t) => (v > 0 ? [t] : []))).toEqual([20, 21])
    }
  })
})

describe('the what-if', () => {
  const lever = (list: readonly SetWithdrawal[]): WhatIfLeverV6 => ({ kind: 'set-withdrawals', choice: list.length === 0 ? { kind: 'none' } : { kind: 'list', list } })
  it('writes the whole list, or strips the key', () => {
    const list = [pre(0, Y, 3)]
    const on = applyBundle(RETIRED, [lever(list)], Y)
    expect(on.ok && on.draft).toEqual({ ...RETIRED, setWithdrawals: list })
    const off = applyBundle(withSetWithdrawals(RETIRED, list), [lever([])], Y)
    expect(off.ok && off.draft).toEqual(RETIRED)
  })
  it('refuses, by name, one no year of the plan can take; one already running keeps the years it has left, after a move too', () => {
    const d = aged(RETIRED, 58, 70)
    const refusal = (plan: ScenarioDraft, w: SetWithdrawal) => {
      const out = applyBundle(plan, [lever([w])], Y)
      return out.ok ? null : out.refusal
    }
    expect(refusal(d, pre(1, Y - 3, 3))).toEqual({ kind: 'set-withdrawal-never', why: 'ended' })
    expect(refusal(d, pre(1, Y + 90, 3))).toEqual({ kind: 'set-withdrawal-never', why: 'after-plan' })
    expect(refusal(d, pre(0, Y, 2))).toMatchObject({ kind: 'set-withdrawal-under-60', personIndex: 0, opens: Y + 2 })
    expect(refusal({ ...d, setWithdrawals: [pre(0, Y, 2)] }, pre(0, Y, 2)), 'the plan’s own state is not the what-if’s').toBeNull()
    const moved = asOfYear({ ...RETIRED, setWithdrawals: [pre(0, Y, 6)] }, Y + 1)
    expect(moved.setWithdrawals).toEqual([pre(0, Y, 6)])
    expect(refusal(moved, pre(0, Y, 6, 25_000))).toBeNull()
  })
})

describe('beside what came to B9 with it', () => {
  const rowsOf = (p: SimulationParams) => {
    expect(validateParams(p)).toBeNull()
    const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
    if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
    return o.distribution.ledgerRows!
  }

  it('two stretches of Roth conversions: each converts in full beside the figure, and the years between draw the figure alone', () => {
    // Alex 66 and Sam 65 live on $40,000 of rent and Roth money; the IRA pays only what is set, $20,000 a year for four years.
    // Conversions: $50,000 in 2026, none in 2027 and 2028, $30,000 in 2029.
    //   2026's return: 40,000 + 20,000 + 50,000 = $110,000, less $32,200 + 2 x $1,650 + 2 x $6,000 = $62,500 taxable.
    //   10% of $24,800 + 12% of $37,700 = $7,004.
    const rent = { ownerIndex: 0, type: 'rental', annualRealToday: 40_000, startAge: 50, colaMode: 'real-flat', survivorPct: 1 } as const
    const [ira] = RETIRED.enteredAccounts
    const d: ScenarioDraft = {
      ...RETIRED,
      people: [{ ...RETIRED.people[0], pia: 0 }, { ...RETIRED.people[1]!, pia: 0 }],
      enteredAccounts: [{ ...ira!, id: 'ira', valueToday: 500_000 }, { ...ira!, id: 'roth', kind: 'roth-ira', valueToday: 900_000 }],
      incomeStreams: [rent],
      drawdownPolicy: 'custom',
      drawdownOrder: ['roth', 'taxable', 'pretax'],
      rothConversion: { stretches: [{ annualAmountReal: 50_000, startYearOffset: 0, years: 1 }, { annualAmountReal: 30_000, startYearOffset: 3, years: 1 }] },
      setWithdrawals: [pre(0, Y, 4)],
    } as ScenarioDraft
    const rows = rowsOf(buildSpineParams(d)!).slice(0, 5)
    expect(rows.map((r) => Math.round(r.conversion))).toEqual([50_000, 0, 0, 30_000, 0])
    expect(rows.map((r) => Math.round(r.draw.pretax + r.rmdToTaxable))).toEqual([20_000, 20_000, 20_000, 20_000, 0])
    rows.forEach((r, t) => expect(r.end.pretax / r.growthScale, `t=${t}`).toBeCloseTo(r.start.pretax - r.conversion - (t < 4 ? 20_000 : 0), 4))
    expect(rows[0]!.taxPaid).toBeCloseTo(7_004, 4)
  })

  it('while Alex works: his deposits stop, his premium comes out before tax, and the figure is taxed on top of what is left', () => {
    // $150,000 of pay, $20,000 a year into a 401(k) that stops after 2026, $6,000 of premiums before tax; $8,000 a year is set from
    // Sam's IRA. The rest of the plan's tax is in the working year's cost, so the row's tax is the figure's own, and from 2027 the tax on
    // what the kept money pays in interest (22%) and in dividends (15%).
    //   2026: 150,000 - 20,000 - 6,000 - 32,200 = $91,800 taxable, and $99,800 with the figure: all under $100,800, so 12%: $960.
    //     The premium after tax instead: $97,800, so $3,000 at 12% and $5,000 at 22%: $1,460.
    //   2027: no deposit. 144,000 less 33,200 / 1.0241 is $111,581, over 104,050 / 1.0241 = $101,601: all at 22%: $1,760.
    const at = (pretaxPremium: number): ScenarioDraft => {
      const date = DEV_SEEDS.date
      const [k401, roth401] = date.enteredAccounts
      const plan = {
        ...date,
        health: { ...date.health, workingYearInvestmentByPerson: [0, 0] },
        enteredAccounts: [
          { ...k401!, depositSteps: [{ fromYear: Y + 1, annualContribution: 0 }] },
          roth401!,
          { id: 'sam-ira', ownerIndex: 1, kind: 'traditional-ira', ticker: 'VTI', valueToday: 100_000 },
        ],
        setWithdrawals: [pre(1, Y, 2, 8_000)],
      } as unknown as ScenarioDraft
      return { ...plan, workingYearCost: { ...twoPartWorkingYearCost(plan, 66_000, 6_000, 'year'), ...(pretaxPremium > 0 ? { pretaxPremiumsByPerson: [pretaxPremium, 0] } : {}) } } as ScenarioDraft
    }
    const [before, after] = [6_000, 0].map((x) => rowsOf(buildCandidateParams(buildDateInput(at(x))!, 5, 1)))
    const onYield = (r: LedgerYearRow) => 0.22 * (r.taxableYield?.ordinary ?? 0) + 0.15 * ((r.taxableYield?.qualified ?? 0) + (r.taxableYield?.capitalGainDistributions ?? 0))
    expect(before!.slice(0, 2).map((r) => Math.round((r.taxPaid - onYield(r)) * 100) / 100)).toEqual([960, 1_760])
    expect(before![2]!.setWithdrawals).toBeUndefined()
    // Medicare's surcharge reads the same income two years on: 150,000 - 20,000 - 6,000 + 8,000 = $132,000, and $138,000 with the premium
    // paid after tax. In 2027, with no deposit, $152,000 and what the kept money pays.
    expect([before![0]!.irmaaIncome, after![0]!.irmaaIncome].map((x) => Math.round(x!))).toEqual([132_000, 138_000])
    expect(before![1]!.irmaaIncome! - 152_000 - (before![1]!.taxableYield?.ordinary ?? 0) - (before![1]!.taxableYield?.qualified ?? 0) - (before![1]!.taxableYield?.capitalGainDistributions ?? 0)).toBeCloseTo(0, 4)
    expect(onYield(before![1]!)).toBeLessThan(20)
    expect(after![0]!.taxPaid).toBeCloseTo(1_460, 4)
    expect(before!.slice(0, 2).map((r) => r.contribution.pretax), 'his deposit and the match, then none').toEqual([expect.any(Number), 0])
    // What its tax leaves is kept in Taxable.
    for (const r of before!.slice(0, 2)) expect(r.rmdToTaxable).toBeCloseTo(8_000 - r.taxPaid, 4)
  })
})
