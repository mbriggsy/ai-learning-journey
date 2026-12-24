/** Set withdrawals, the intake half: which years B9 takes one, what the run carries, the what-if's refusals, and that every
 *  strategy keeps them. Made-up figures; the years are worked by hand. */
import { describe, expect, it } from 'vitest'
import { applyBundle } from '@intake/whatIf'
import { buildDateInput, buildSpineParams, isDateRoute } from '@intake/intakeMap'
import { setWithdrawalLeftOut, setWithdrawalNever, setWithdrawalOpens, setWithdrawalsParams, sharedSetYear, withSetWithdrawals } from '@intake/setWithdrawals'
import { applyCandidate } from '@engine/solver/candidates'
import { committedIncomeForYear, enumerateSolveCandidates } from '@engine/solver/solveAnchor'
import { buildCandidateParams } from '@engine/dateSearch'
import { validateParams } from '@engine/simulate'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { SetWithdrawal, WhatIfLeverV6 } from '@shared/model'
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
