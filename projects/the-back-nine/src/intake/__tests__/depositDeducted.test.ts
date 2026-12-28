/**
 * A TRADITIONAL IRA DEPOSIT HE DOES NOT DEDUCT (schema version 50, lane true-costs).
 *
 * BY HAND (DND 012). `date`'s Alex earns $150,000 and puts $20,000 into a 401(k) before tax; Sam has stopped; no investment income.
 * With $7,000 into a traditional IRA, the couple's 2026 taxable income is 150,000 − 20,000 − 7,000 − 32,200 = $90,800 where it is
 * deducted (26 U.S.C. §62(a)(7)) and $97,800 where it is not (§219(g)), both in the 12% bracket, $24,800 to $100,800 (Rev. Proc.
 * 2025-32). So "No" costs 12% x 7,000 = $840 a year more. North Carolina taxes the same income at 3.99% in 2026 (G.S. 105-153.7):
 * $279.30. Pennsylvania never lets an IRA deposit off (72 P.S. §7303), so $0. Payroll tax reads the whole pay either way.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import { committedIncomeForYear } from '@engine/solver/solveAnchor'
import type { DepositStep, EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { accountFormFrom, buildAccount, owesDeductedAnswer } from '../accountForm'
import { buildDateInput, workingYearLedgerForRun } from '../intakeMap'
import { planForOne } from '../planForOne'

const SEED = DEV_SEEDS.date!
const PLAN: ScenarioDraft = { ...SEED, health: { ...SEED.health, workingYearInvestmentByPerson: [0, 0] } }
type Answer = boolean | undefined
const ira = (depositDeducted: Answer, more: Partial<EnteredAccount> = {}): EnteredAccount => ({
  id: 'ira',
  ownerIndex: 0,
  kind: 'traditional-ira',
  ticker: 'VTI',
  valueToday: 0,
  annualContribution: 7_000,
  ...(depositDeducted === undefined ? {} : { depositDeducted }),
  ...more,
})
const plan = (answer: Answer, more: Partial<ScenarioDraft> = {}, account: Partial<EnteredAccount> = {}): ScenarioDraft => ({ ...PLAN, ...more, enteredAccounts: [...PLAN.enteredAccounts, ira(answer, account)] })
const picture = (d: ScenarioDraft) => {
  const l = workingYearLedgerForRun(d)
  if (l === 'unknown') throw new Error('no picture')
  return l
}
const cash = (d: ScenarioDraft, year = 2026) => picture(d).workingYears.find((y) => y.calendarYear === year)!.cash
/** The run with Alex stopping three years out, on the steady future. */
const run = (d: ScenarioDraft) => {
  const params = buildCandidateParams(buildDateInput(d)!, 3, 1)
  expect(validateParams(params)).toBeNull()
  const income: number[] = []
  const o = simulate(params, 1, { namedFuture: steadyFuture(params), healthReadout: true, ledgerRows: true, _workingYearProbe: { irmaaMagiRecorded: (t: number, m: number) => (income[t] = m) } })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return { params, income, rows: o.distribution.ledgerRows! }
}

describe('blank and Yes are today’s run to the byte', () => {
  it('no new key on the run, and the same run', () => {
    const blank = buildDateInput(plan(undefined))
    expect(buildDateInput(plan(true))).toStrictEqual(blank)
    expect(JSON.stringify(blank)).not.toContain('pretaxNotDeducted')
    expect(JSON.stringify(buildDateInput(plan(false)))).toContain('pretaxNotDeducted')
  })
})

describe('No keeps the deposit and stops the subtraction', () => {
  it('federal tax: $840 a year more', () => {
    expect(cash(plan(undefined)) - cash(plan(false))).toBeCloseTo(840, 6)
  })

  it('the state’s tax: North Carolina $279.30 more, Pennsylvania nothing', () => {
    for (const [retirementState, more] of [['NC', 279.3], ['PA', 0]] as const) {
      expect(cash(plan(undefined, { retirementState })) - cash(plan(false, { retirementState })), retirementState).toBeCloseTo(840 + more, 6)
    }
  })

  it('Medicare’s income counts it in every working year; the account, the deposit and payroll tax are the same', () => {
    const [yes, no] = [run(plan(true)), run(plan(false))]
    for (const t of [0, 1, 2]) {
      expect(no.income[t]! - yes.income[t]!, `year ${t}`).toBeCloseTo(7_000, 4)
      expect(no.rows[t]!.contribution).toEqual(yes.rows[t]!.contribution)
    }
    expect(no.rows[0]!.contribution.pretax).toBe(35_000)
    expect(committedIncomeForYear(no.params, 1).ongoingTaxable - committedIncomeForYear(yes.params, 1).ongoingTaxable).toBe(7_000)
  })

  it('beside a deposit that is deducted, only its own dollars are taxed', () => {
    const both = (answer: Answer) => ({ ...plan(true, {}, { annualContribution: 3_000 }), enteredAccounts: [...plan(true, {}, { annualContribution: 3_000 }).enteredAccounts, { ...ira(answer, { annualContribution: 4_000 }), id: 'ira-2' }] })
    expect(cash(both(true)) - cash(both(false))).toBeCloseTo(480, 6)
  })

  it('one answer covers a dated change: $1,000 from 2028 is taxed there, $7,000 before it', () => {
    const depositSteps: readonly DepositStep[] = [{ fromYear: 2028, annualContribution: 1_000 }]
    const [yes, no] = [plan(true, {}, { depositSteps }), plan(false, {}, { depositSteps })]
    expect(cash(yes, 2027) - cash(no, 2027)).toBeCloseTo(840, 6)
    expect(cash(yes, 2028) - cash(no, 2028)).toBeCloseTo(120, 6)
  })

  it('moving it into a Roth names no tax rise, because none happens', () => {
    const moves = (answer: Answer): ScenarioDraft => {
      const d = plan(answer, {}, { depositSteps: [{ fromYear: 2028, annualContribution: 0 }] })
      return { ...d, enteredAccounts: [...d.enteredAccounts, { id: 'r', ownerIndex: 0, kind: 'roth-ira', ticker: 'VTI', valueToday: 0, depositSteps: [{ fromYear: 2028, annualContribution: 7_000 }] }] }
    }
    const codes = (d: ScenarioDraft) => (picture(d).laterYears.find((y) => y.calendarYear === 2028)?.events ?? []).map((e) => e.code)
    expect(codes(moves(true))).toContain('depositsLessPretax')
    expect(codes(moves(false))).not.toContain('depositsLessPretax')
    expect(cash(moves(false), 2028)).toBeCloseTo(cash(plan(false), 2028), 6)
    expect(cash(plan(true), 2028) - cash(moves(true), 2028)).toBeCloseTo(840, 6)
  })
})

describe('the engine’s own check', () => {
  it('refuses a part above that year’s deposit, and a figure that is not one', () => {
    const { params } = run(plan(false))
    const withPart = (pretaxNotDeducted: readonly number[]) => {
      const accumulation = params.overlay!.accumulation!
      return { ...params, overlay: { ...params.overlay!, accumulation: { ...accumulation, contributionsByPerson: accumulation.contributionsByPerson.map((c, i) => (i === 0 ? { ...c, pretaxNotDeducted } : c)) } } }
    }
    expect(validateParams(withPart([27_000]))).toBeNull()
    expect(validateParams(withPart([27_001]))).toContain('pretaxNotDeducted')
    expect(validateParams(withPart([Number.NaN]))).toContain('invalid')
  })
})

describe('the answer stays with the deposit it is about', () => {
  const rebuilt = (edit: Partial<ReturnType<typeof accountFormFrom>>, d: ScenarioDraft = plan(false)) => {
    const at = d.enteredAccounts.at(-1)!
    const res = buildAccount({ ...accountFormFrom(at), ...edit }, d, at)
    if (!res.ok) throw new Error('refused')
    return res.account
  }
  it('an edit of another box keeps it; another kind, no deposit left, or an owner who has stopped drops it', () => {
    expect(rebuilt({ valueToday: 5 }).depositDeducted).toBe(false)
    expect(rebuilt({ annualContribution: 0, depositSteps: [{ fromYear: 2030, annualContribution: 500 }] }).depositDeducted).toBe(false)
    for (const edit of [{ kind: 'roth-ira' }, { kind: '401k' }, { annualContribution: undefined }, { annualContribution: 0 }, { ownerIndex: 1 }] as const) {
      expect(rebuilt(edit), JSON.stringify(edit)).not.toHaveProperty('depositDeducted')
    }
  })

  it('once its owner has passed, the plan for one holds neither the deposit nor the answer', () => {
    const one = planForOne({ ...plan(false), passed: { personIndex: 0, year: 2026 } } as ScenarioDraft)
    const held = one.enteredAccounts.find((a) => a.id === 'ira')!
    expect(held).toBeDefined()
    expect([held.annualContribution, held.depositDeducted]).toEqual([undefined, undefined])
  })

  it('is owed only by a worker’s traditional IRA with a deposit', () => {
    expect([ira(undefined), ira(true), ira(false), ira(undefined, { annualContribution: 0 }), ira(undefined, { kind: '401k' })].map((a) => owesDeductedAnswer(a, true))).toEqual([true, false, false, false, false])
    expect(owesDeductedAnswer(ira(undefined), false)).toBe(false)
  })
})
