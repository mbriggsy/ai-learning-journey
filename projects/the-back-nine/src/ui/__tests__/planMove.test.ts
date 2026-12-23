// First: the clock is a day in the seeds' own year before any module that reads it loads.
import { pinDay, pinSeedDay } from './pinSeedClock'
import { describe, expect, it } from 'vitest'
import { cpiGrowth } from '@engine/priceIndex'
import { validateParams } from '@engine/simulate'
import { buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import { CURRENT_SCHEMA_VERSION, type BudgetLineItem, type LoanRecord } from '@shared/model'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import type { ScenarioDraft } from '@store/memoryModel'
import { decodeSetupRecord } from '@store/setupDraft'
import { DEV_SEEDS } from '../devSeeds'
import { draftFromScenario } from '../draftFromScenario'
import { figuresToCheck, movedToYear, type PlanMover } from '../planMove'
import { agedBalancesYearFor, oldBalancesOf } from '../resultSave'
import { scenarioFromDraft } from '../scenarioFromDraft'

/**
 * A plan moved to a later year (`planMove.ts`), by each of its two movers. The review of "Fresh balances" (2026-12-23)
 * found a moved budget the engine refuses, because its total had stayed the old year's, and a kept setup whose balances
 * were dated the day of the first Save. The engine's own check (`validateParams`) and the real save and open are asked
 * here, never a second plan written by hand with the same fault in it.
 */
const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000
const MOVERS: readonly PlanMover[] = ['drawer', 'pick-up']

const line = (over: Partial<BudgetLineItem> & Pick<BudgetLineItem, 'id' | 'annualAmountReal'>): BudgetLineItem => ({ category: 'other', label: over.id, tier: 'essentials', startYear: 0, ...over }) as BudgetLineItem
const LIVING = line({ id: 'living', annualAmountReal: 60_000 })

/** A retired couple of 2026 with medical costs of $6,000 a year and `lines`; `total` is 2026's, worked out by hand. */
const couple = (lines: readonly BudgetLineItem[], total: number): ScenarioDraft => ({
  ...DEV_SEEDS.retired,
  budget: lines,
  annualSpendingReal: total,
  health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 6_000 },
})
/** The look-back income as he enters it after a move: with it in, nothing is owed and the plan can run. */
const withLookBack = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, irmaaMagiSeed: [80_000, 75_000] } })
/** What the engine says of the plan's run: null where it takes it. */
const engineSays = (d: ScenarioDraft): string | null => {
  const params = buildSpineParams(d)
  if (params === null) throw new Error(`[test setup] still owed: ${JSON.stringify(missingRequiredFacts(d))}`)
  return validateParams(params)
}

describe('a moved budget’s total is its new first year’s, so the engine still takes the plan', () => {
  it.each([
    // $60,000 + $6,000 in 2026. The trip starts in 2027, so 2027 costs $9,000 more.
    ['a line that starts within the gap', [LIVING, line({ id: 'trip', annualAmountReal: 9_000, startYear: 1 })], 66_000, 75_000],
    // The car is due in 2026, then 2034: 2027 costs $30,000 less.
    ['a repeating line due in the old first year and not in the new one', [LIVING, line({ id: 'car', annualAmountReal: 30_000, everyYears: 8 })], 96_000, 66_000],
    // Its years have passed: kept, and still counted in 2027.
    ['a line that has ended', [LIVING, line({ id: 'roof', annualAmountReal: 20_000, endYear: 0 })], 86_000, 86_000],
  ] as const)('%s', (_why, lines, before, after) => {
    const plan = couple(lines, before)
    expect(engineSays(plan), '[test setup] the plan runs before the move').toBeNull()
    for (const by of MOVERS) {
      const moved = movedToYear(plan, 2027, by)
      expect(moved.annualSpendingReal, by).toBe(after)
      expect(engineSays(withLookBack(moved)), by).toBeNull()
    }
  })

  it('a couple with one of them working: their lines count from the stop, so the lines and the total stay', () => {
    const { budget, annualSpendingReal } = DEV_SEEDS.datesplit
    expect(budget!.length, '[non-vacuity] the seed holds a budget').toBeGreaterThan(1)
    const moved = movedToYear(DEV_SEEDS.datesplit, 2027, 'drawer')
    expect([moved.startCalendarYear, moved.budget, moved.annualSpendingReal]).toEqual([2027, budget, annualSpendingReal])
  })

  it('one figure for spending stays as he entered it', () => {
    expect(movedToYear(DEV_SEEDS.retired, 2027, 'drawer')).toMatchObject({ startCalendarYear: 2027, annualSpendingReal: DEV_SEEDS.retired.annualSpendingReal })
  })
})

describe('what turns on who moves it', () => {
  it('the look-back income: a setup keeps the half it has, a saved plan is asked for both; in its own year neither moves', () => {
    const plan: ScenarioDraft = { ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, irmaaMagiSeed: [80_000, 85_000] } }
    expect(movedToYear(plan, 2027, 'pick-up').health.irmaaMagiSeed).toEqual([85_000, undefined])
    expect('irmaaMagiSeed' in movedToYear(plan, 2027, 'drawer').health).toBe(false)
    for (const by of MOVERS) expect(movedToYear(plan, 2026, by)).toBe(plan)
  })

  it('the drawer dates nothing: each balance there was entered, and dated, before the move', () => {
    expect(movedToYear(DEV_SEEDS.retired, 2027, 'drawer').enteredAccounts).toBe(DEV_SEEDS.retired.enteredAccounts)
  })
})

describe('what a move tells him to check: only the figures the plan holds', () => {
  const { enteredAccounts, people } = DEV_SEEDS.date
  const { annualSpendingReal: _spend, budget: _lines, workingYearCost: _cost, ...noSpending } = DEV_SEEDS.date
  const unpaid = people.map(({ earnedIncomeReal: _pay, ...p }) => p) as unknown as ScenarioDraft['people']
  const noDeposits = enteredAccounts.map(({ annualContribution: _own, employerMatchAnnual: _match, hsaEmployerAnnual: _hsa, ...a }) => a)
  /** Family alone filled in, as a setup half typed holds it. */
  const family: ScenarioDraft = { ...noSpending, people: unpaid, enteredAccounts: [] }

  it('a working couple with every figure in; the balances only where the caller has them to name', () => {
    expect(figuresToCheck(DEV_SEEDS.date, true)).toEqual(['balances', 'pay', 'spending', 'deposits'])
    expect(figuresToCheck(DEV_SEEDS.date, false)).toEqual(['pay', 'spending', 'deposits'])
  })

  it('a setup with Family alone in has none; each figure joins as the plan holds it', () => {
    expect(family.people.some((p) => p.workStatus === 'working'), '[non-vacuity] someone works').toBe(true)
    expect(figuresToCheck(family, true)).toEqual([])
    expect(figuresToCheck({ ...family, enteredAccounts: noDeposits }, true)).toEqual(['balances'])
    expect(figuresToCheck({ ...family, people }, true)).toEqual(['pay'])
    expect(figuresToCheck({ ...family, annualSpendingReal: 60_000 }, true)).toEqual(['spending'])
    // A new account on Savings holds its deposit before its balance is entered on Net Worth.
    expect(figuresToCheck({ ...family, enteredAccounts: enteredAccounts.map(({ valueToday: _owed, ...a }) => a) }, true)).toEqual(['deposits'])
  })

  it('a long-term care cost is a year of care at the old year’s prices, so it is named; “no care cost” is not', () => {
    expect(figuresToCheck({ ...family, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }, false)).toEqual(['long-term care cost'])
    expect(figuresToCheck({ ...family, longTermCareByPerson: [{ kind: 'none' }, { kind: 'none' }] }, false)).toEqual([])
  })

  it('a retired couple: spending and balances, by one figure or by lines', () => {
    expect(figuresToCheck(DEV_SEEDS.retired, true)).toEqual(['balances', 'spending'])
    const { annualSpendingReal: _total, ...lines } = DEV_SEEDS.budget
    expect(figuresToCheck(lines, false)).toEqual(['spending'])
  })
})

describe('a loan keeps its own months through a move', () => {
  const loan = (over: Partial<LoanRecord> & Pick<LoanRecord, 'id'>): LoanRecord => ({ name: over.id, owner: 'both', balance: 30_000, balanceYear: 2026, balanceMonth: 3, interestRate: 0.06, monthlyPayment: 600, ...over })
  const LATER = loan({ id: 'next-car', startsThen: true, balanceYear: 2027, balanceMonth: 9 })
  /** What the run is charged for its loans, by calendar year, in the dollars of `inYear`. */
  const charged = (d: ScenarioDraft, inYear: number): ReadonlyMap<number, number> => {
    const real = buildSpineParams(d)?.loanPaymentsReal
    if (real === undefined) throw new Error('[test setup] the run must charge the loans')
    return new Map(real.map((x, t) => [d.startCalendarYear + t, x * cpiGrowth(d.startCalendarYear, inYear, 0)]))
  }

  it.each([
    ['one owed already', [loan({ id: 'car' })]],
    ['one that starts later, in the year the plan moves to', [LATER]],
    ['one that starts later, paid off early', [{ ...LATER, payoffYear: 2030 }]],
  ] as const)('%s: each year is charged what the plan charged it before, one year on and three', (_why, loans) => {
    const plan: ScenarioDraft = { ...couple([LIVING], 66_000), loans }
    for (const year of [2027, 2029]) {
      const before = charged(plan, year)
      const moved = withLookBack(movedToYear(plan, year, 'drawer'))
      expect(moved.loans, 'the record is his, untouched').toBe(plan.loans)
      const after = charged(moved, year)
      expect(after.get(year), `[non-vacuity] ${year} is charged`).toBeGreaterThan(0)
      for (const [y, x] of after) expect(x, String(y)).toBeCloseTo(before.get(y)!, 6)
    }
  })

  it('a kept what-if that adds one runs while it starts in the plan’s years, and says why once it starts before them', () => {
    const plan: ScenarioDraft = { ...couple([LIVING], 66_000), keptWhatIfs: [{ id: 'k', name: 'Car', levers: [{ kind: 'new-loan', loan: LATER }] }] }
    const run = (year: number) => {
      const d = movedToYear(plan, year, 'drawer')
      expect(d.keptWhatIfs, 'the lever is kept as he made it').toEqual(plan.keptWhatIfs)
      return applyBundle(d, d.keptWhatIfs![0]!.levers, year)
    }
    expect(run(2027).ok).toBe(true)
    expect(run(2028)).toMatchObject({ ok: false, refusal: { kind: 'new-loan-before-plan', loanId: LATER.id } })
  })
})

describe('a setup kept from before balances had days, picked up after New Year', () => {
  const [ira] = DEV_SEEDS.retired.enteredAccounts
  const { valueToday: _owed, ...owing } = ira!
  /** Kept in December 2026 at version 28, as the browser holds it. */
  const kept = (accounts: ScenarioDraft['enteredAccounts']): ScenarioDraft => {
    const read = decodeSetupRecord({ schemaVersion: 28, token: 't', step: 'family', completed: true, draft: { ...DEV_SEEDS.retired, enteredAccounts: accounts } })
    if (read.kind !== 'kept') throw new Error('[test setup] the kept setup must open')
    return read.kept.draft
  }
  const DECEMBER = day(2026, 12, 31)
  const NEW_YEAR = day(2027, 1, 5)

  it('each balance is dated in the year it was entered, so the old-balance line names it; one still owed has none', () => {
    const moved = movedToYear(kept([ira!, { ...owing, id: 'owed' }]), 2027, 'pick-up')
    expect(moved.enteredAccounts.map((a) => a.balanceAsOf)).toEqual([DECEMBER, undefined])
    expect(agedBalancesYearFor(moved, NEW_YEAR)).toBe(2026)
    expect(oldBalancesOf(moved, NEW_YEAR)).toEqual([{ index: 0, year: 2026 }])
  })

  it('a day already there is kept', () => {
    const plan = kept([ira!, { ...ira!, id: 'second' }])
    const oneDated: ScenarioDraft = { ...plan, enteredAccounts: [{ ...plan.enteredAccounts[0]!, balanceAsOf: day(2026, 3, 2) }, plan.enteredAccounts[1]!] }
    expect(movedToYear(oneDated, 2027, 'pick-up').enteredAccounts.map((a) => a.balanceAsOf)).toEqual([day(2026, 3, 2), DECEMBER])
  })

  it('picked up in its own year it stays undated: no day is made up', () => {
    expect(movedToYear(kept([ira!]), 2026, 'pick-up').enteredAccounts.every((a) => !('balanceAsOf' in a))).toBe(true)
  })

  it('saved on January 5 and opened again, the balances are still December’s, never the day of the Save', () => {
    pinDay(NEW_YEAR)
    try {
      const ready = scenarioFromDraft(withLookBack(movedToYear(kept([ira!]), 2027, 'pick-up')))
      if (!ready.ready) throw new Error(`[test setup] ${ready.detail}`)
      expect(ready.scenario.savedAt, '[non-vacuity] saved on January 5').toBe(NEW_YEAR)
      const disk = decodeScenario(encodeScenario(ready.scenario))
      if (!disk.ok || disk.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('[test setup] the plan must read back')
      const open = draftFromScenario(disk.scenario)
      if (!open.ok) throw new Error(open.detail)
      expect(open.draft.enteredAccounts.map((a) => a.balanceAsOf)).toEqual([DECEMBER])
      expect(agedBalancesYearFor(open.draft, NEW_YEAR), 'and the line still speaks').toBe(2026)
    } finally {
      pinSeedDay()
    }
  })
})
