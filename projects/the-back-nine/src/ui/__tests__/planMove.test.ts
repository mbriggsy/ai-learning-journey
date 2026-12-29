// First: the clock is a day in the seeds' own year before any module that reads it loads.
import { pinDay, pinSeedDay } from './pinSeedClock'
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { cpiGrowth } from '@engine/priceIndex'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import { buildDateInput, buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { countedLoss } from '@intake/lossCarryover'
import { missingFactLines } from '@intake/missingFacts'
import { writeIrmaaSeed } from '@intake/steps'
import { withSaleCosts, withSaleMoved } from '@intake/saleCosts'
import { applyBundle } from '@intake/whatIf'
import { CURRENT_SCHEMA_VERSION, type BudgetLineItem, type LoanRecord, type OneTimeHomeSale, type PurchaseRecord } from '@shared/model'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import type { ScenarioDraft } from '@store/memoryModel'
import { decodeSetupRecord } from '@store/setupDraft'
import { copy, slots } from '../copy'
import { planForOne } from '@intake/planForOne'
import { DEV_SEEDS } from '../devSeeds'
import { draftFromScenario } from '../draftFromScenario'
import { figuresToCheck, movedChanges, movedToYear, type PlanMover } from '../planMove'
import { buildLoan, loanFormFrom } from '../screens/profile/drawers/loanFields'
import { deleteOneTime } from '../screens/profile/drawers/oneTimeFields'
import { agedBalancesYearFor, oldBalancesOf } from '../resultSave'
import { scenarioFromDraft } from '../scenarioFromDraft'
import { refusalWords } from '../workbench/railChrome'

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
  it('in its own year neither moves a plan', () => {
    for (const by of MOVERS) expect(movedToYear(DEV_SEEDS.retired, 2026, by)).toBe(DEV_SEEDS.retired)
  })

  it('the drawer dates nothing: each balance there was entered, and dated, before the move', () => {
    expect(movedToYear(DEV_SEEDS.retired, 2027, 'drawer').enteredAccounts).toBe(DEV_SEEDS.retired.enteredAccounts)
  })
})

describe('the look-back income through a move: the year he typed stays, and only the new one is asked', () => {
  /** What a save writes and the next open reads. */
  const reopened = (d: ScenarioDraft): ScenarioDraft => {
    const saved = scenarioFromDraft(d)
    if (!saved.ready) throw new Error(saved.detail)
    const read = decodeScenario(encodeScenario(saved.scenario))
    if (!read.ok || read.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('the save opens')
    const opened = draftFromScenario(read.scenario)
    if (!opened.ok) throw new Error('the plan opens')
    return opened.draft
  }
  /** The retired couple at these ages in 2026. */
  const aged = (ages: readonly [number, number], seed?: readonly number[]): ScenarioDraft => {
    const { irmaaMagiSeed: _own, ...health } = DEV_SEEDS.health.health
    const at = (i: 0 | 1) => ({ ...DEV_SEEDS.health.people[i], currentAge: ages[i], birthYear: 2026 - ages[i] })
    return { ...DEV_SEEDS.health, people: [at(0), at(1)], health: { ...health, ...(seed !== undefined ? { irmaaMagiSeed: seed } : {}) } }
  }
  const ONLY_2026 = [{ labelKey: 'qIrmaaSeedHeading', year: 2026 }]

  it.each(MOVERS)('66 and 58, saved, moved by the %s, saved again and opened: 2025’s figure is there, 2026’s is owed by name, and the run takes the two', (by) => {
    const plan = reopened(aged([66, 58], [80_000, 85_000]))
    expect(missingRequiredFacts(plan), '[test setup] nothing is owed before the move').toEqual([])
    const moved = reopened(movedToYear(plan, 2027, by))
    expect(moved.health.irmaaMagiSeed).toStrictEqual([85_000])
    expect(missingRequiredFacts(moved)).toEqual(ONLY_2026)
    expect(missingFactLines(missingRequiredFacts(moved)).stillNeeded).toBe(`${copy.answerStillNeeded} Income in 2026`)
    expect(buildSpineParams(moved), 'no answer runs on the blank year').toBeNull()
    const filled = reopened(writeIrmaaSeed(moved, 1, 90_000))
    expect(missingRequiredFacts(filled)).toEqual([])
    expect(buildSpineParams(filled)!.overlay!.irmaaMagiSeed).toEqual([85_000, 90_000])
  })

  it('one who turns 64 in the new year: nothing was asked before it, and both years are now', () => {
    const plan = aged([63, 58])
    expect(missingRequiredFacts(plan), '[test setup] not asked at 63').toEqual([])
    for (const by of MOVERS) expect(missingRequiredFacts(reopened(movedToYear(plan, 2027, by)))).toEqual([{ labelKey: 'qIrmaaSeedHeading' }])
  })

  it('a second box left blank is never stored as a hole; both blank, no list', () => {
    const none = aged([66, 58])
    const one = writeIrmaaSeed(none, 0, 85_000)
    expect(one.health.irmaaMagiSeed).toStrictEqual([85_000])
    const both = writeIrmaaSeed(one, 1, 90_000)
    expect(both.health.irmaaMagiSeed).toStrictEqual([85_000, 90_000])
    expect(writeIrmaaSeed(both, 1, undefined).health.irmaaMagiSeed).toStrictEqual([85_000])
    expect('irmaaMagiSeed' in writeIrmaaSeed(one, 0, undefined).health).toBe(false)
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

  it('the home sold once everyone is in a care home: its price and the money kept are named, and only while someone has care in a care home', () => {
    const homeSale = { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true }
    const sold = (kind: 'nursing-home' | 'home'): ScenarioDraft => ({ ...family, longTermCareByPerson: [{ kind, yearlyCost: 60_000, years: 2 }, { kind: 'none' }], careHomeChanges: { homeSale } })
    expect(figuresToCheck(sold('nursing-home'), false)).toEqual(['long-term care cost', 'home sale figures'])
    expect(figuresToCheck(sold('home'), false)).toEqual(['long-term care cost'])
    // A sale with a year of its own, on Income, is named the same way; one that has closed is not.
    const dated = { id: 'sale-1', kind: 'homeSale' as const, name: 'The house', year: family.startCalendarYear + 5, ...homeSale }
    expect(figuresToCheck({ ...family, oneTimeInflows: [dated] }, false)).toEqual(['home sale figures'])
    // A home he keeps, and its day, cross the move as entered; $0 (no home) is nothing to check.
    const home = { ...family, homeKept: { worthReal: 350_000, asOf: 20_810 } }
    expect(figuresToCheck(home, false)).toEqual(['home’s worth'])
    expect(figuresToCheck({ ...family, homeKept: { worthReal: 0, asOf: 20_810 } }, false)).toEqual([])
    expect(movedToYear(home, family.startCalendarYear + 1, 'drawer').homeKept).toEqual(home.homeKept)
    expect(figuresToCheck({ ...family, oneTimeInflows: [{ ...dated, closed: true }] }, false)).toEqual([])
    // The move leaves its dollars as he entered them, as it does a dated sale's.
    expect(movedToYear(sold('nursing-home'), family.startCalendarYear + 1, 'drawer').careHomeChanges).toEqual({ homeSale })
    expect(slots.balancesMoveCheck(2027, figuresToCheck(sold('nursing-home'), false))).toBe('Each dollar figure stays as you entered it. Check your long-term care cost and home sale figures for 2027.')
  })

  it('a purchase’s cost is a dollar figure too', () => {
    expect(figuresToCheck({ ...family, purchases: [{ id: 'car', name: 'New car', year: 2031, amount: 40_000 }] }, false)).toEqual(['purchases'])
    expect(figuresToCheck({ ...family, purchases: [] }, false)).toEqual([])
    // Paid for the year before this first year: a pick-up has no other line for it, the balances drawer asked about it.
    const passed: ScenarioDraft = { ...family, purchases: [{ id: 'car', name: 'New car', year: family.startCalendarYear - 1, amount: 40_000 }] }
    expect(figuresToCheck(passed, true)).toEqual(['purchases'])
    expect(figuresToCheck(passed, false)).toEqual([])
  })

  it('past losses entered for the old first year count for nothing in the new one, so they are named; a $0 is not', () => {
    const loss = (amount: number): ScenarioDraft => ({ ...family, lossCarryover: { amount, year: family.startCalendarYear } })
    expect(figuresToCheck(loss(24_000), false)).toEqual(['past losses'])
    expect(figuresToCheck(loss(0), false)).toEqual([])
    // Asked of the plan once it has moved too: the line over the pages reads that one.
    for (const by of MOVERS) {
      const moved = movedToYear(loss(24_000), family.startCalendarYear + 1, by)
      expect(countedLoss(moved), `${by}: the premise, none of it counts`).toBeUndefined()
      expect(figuresToCheck(moved, false), by).toEqual(['past losses'])
    }
  })

  it('property tax and giving are a year’s dollars too, so either is named; a $0 and the yes-or-no answers are not', () => {
    const said = (taxDeductions: ScenarioDraft['taxDeductions']) => figuresToCheck({ ...family, taxDeductions: taxDeductions! }, false)
    expect(said({ propertyTax: { amount: 9_000 } })).toEqual(['tax deductions'])
    expect(said({ giving: { amount: 6_000, inExpenses: true } })).toEqual(['tax deductions'])
    expect(said({ propertyTax: { amount: 0 }, medical: true, homeLoanIds: ['a'] })).toEqual([])
  })

  it('a retired couple: spending and balances, by one figure or by lines', () => {
    expect(figuresToCheck(DEV_SEEDS.retired, true)).toEqual(['balances', 'spending'])
    const { annualSpendingReal: _total, ...lines } = DEV_SEEDS.budget
    expect(figuresToCheck(lines, false)).toEqual(['spending'])
  })
})

describe('a purchase keeps its calendar year through a move', () => {
  const car = (over: Partial<PurchaseRecord>): PurchaseRecord => ({ id: 'car', name: 'New car', year: 2031, amount: 40_000, ...over })
  /** What the plan's run charges in each calendar year it charges anything. */
  const charged = (d: ScenarioDraft): readonly (readonly [number, number])[] =>
    (buildSpineParams(d)!.purchasesReal ?? []).flatMap((x, t) => (x > 0 ? [[d.startCalendarYear + t, x] as const] : []))

  it('one in 2031 stays in 2031; one in 2026 was the old plan’s and is not charged again; every 5 years from 2026 keeps its turns', () => {
    const plan = couple([LIVING], 66_000)
    for (const by of MOVERS) {
      const after = (p: PurchaseRecord): ScenarioDraft => withLookBack(movedToYear({ ...plan, purchases: [p] }, 2027, by))
      expect(charged({ ...plan, purchases: [car({})] }), '[non-vacuity] before the move').toEqual([[2031, 40_000]])
      expect(charged(after(car({}))), by).toEqual([[2031, 40_000]])
      expect(charged({ ...plan, purchases: [car({ year: 2026 })] }), '[non-vacuity] the old plan charges it').toEqual([[2026, 40_000]])
      expect(charged(after(car({ year: 2026 }))), by).toEqual([])
      expect(after(car({ year: 2026 })).purchases, `${by}: it stays on his list`).toEqual([car({ year: 2026 })])
      expect(charged(after(car({ year: 2026, everyYears: 5, throughYear: 2036 }))), by).toEqual([[2031, 40_000], [2036, 40_000]])
      expect(engineSays(after(car({})))).toBeNull()
    }
  })

  it('the moved plan saves and opens with the purchase as it was', () => {
    const moved = withLookBack(movedToYear({ ...couple([LIVING], 66_000), purchases: [car({}), car({ id: 'old', year: 2026 })] }, 2027, 'drawer'))
    const saved = scenarioFromDraft(moved)
    if (!saved.ready) throw new Error(`[test setup] ${saved.detail}`)
    const read = decodeScenario(encodeScenario(saved.scenario))
    if (!read.ok || read.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('[test setup] the save opens')
    const opened = draftFromScenario(read.scenario)
    expect(opened.ok && opened.draft.purchases).toEqual(moved.purchases)
  })

  it('a kept what-if that adds one still charges it in 2031; one in 2026, once or every 5 years, is refused by name, never run at no cost', () => {
    const run = (p: PurchaseRecord) => {
      const plan: ScenarioDraft = { ...couple([LIVING], 66_000), keptWhatIfs: [{ id: 'k', name: 'Car', levers: [{ kind: 'new-purchase', purchase: p }] }] }
      expect(applyBundle(plan, plan.keptWhatIfs![0]!.levers, 2026).ok, '[non-vacuity] it runs before the move').toBe(true)
      return MOVERS.map((by) => {
        const d = withLookBack(movedToYear(plan, 2027, by))
        expect(d.keptWhatIfs, `${by}: kept as he made it`).toEqual(plan.keptWhatIfs)
        const out = applyBundle(d, d.keptWhatIfs![0]!.levers, 2027)
        return out.ok ? charged(out.draft) : refusalWords(out.refusal, 2027)
      })
    }
    for (const got of run(car({}))) expect(got).toEqual([[2031, 40_000]])
    for (const got of run(car({ year: 2026 }))) expect(got).toBe(slots.trayRefusedPurchaseBefore('New car', 2026, false))
    for (const got of run(car({ year: 2026, everyYears: 5 }))) expect(got).toBe(slots.trayRefusedPurchaseBefore('New car', 2026, true))
  })

  it('beside long-term care’s box, a kept what-if’s purchase and the box both come through the move, the save and the next run', () => {
    const plan: ScenarioDraft = {
      ...couple([LIVING], 66_000),
      longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }],
      careHomeChanges: { stopsLiving: true },
      keptWhatIfs: [{ id: 'k', name: 'Car', levers: [{ kind: 'new-purchase', purchase: car({}) }] }],
    }
    for (const by of MOVERS) {
      const saved = scenarioFromDraft(withLookBack(movedToYear(plan, 2027, by)))
      if (!saved.ready) throw new Error(`[test setup] ${saved.detail}`)
      const read = decodeScenario(encodeScenario(saved.scenario))
      if (!read.ok || read.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('[test setup] the save opens')
      const opened = draftFromScenario(read.scenario)
      if (!opened.ok) throw new Error('[test setup] the plan opens')
      const out = applyBundle(opened.draft, opened.draft.keptWhatIfs![0]!.levers, 2027)
      if (!out.ok) throw new Error(out.refusal.kind)
      expect(charged(out.draft), by).toEqual([[2031, 40_000]])
      expect(buildSpineParams(out.draft)!.careHome, `${by}: the box still reaches the run`).toMatchObject({ inCareHome: [true, false], stopLiving: {} })
    }
  })
})

describe('when Retirement expenses start, through a move', () => {
  // Alex works 3 more years at a smaller job. Retirement expenses: $50,000 a year, and $20,000 more in their first two years.
  const plan: ScenarioDraft = {
    ...DEV_SEEDS.datetwostops,
    budget: [line({ id: 'living', annualAmountReal: 50_000 }), line({ id: 'early', annualAmountReal: 20_000, endYear: 1 })],
    annualSpendingReal: 70_000,
    health: { ...DEV_SEEDS.datetwostops.health, oopMedicalAnnual: 0 },
    laterStop: { ...DEV_SEEDS.datetwostops.laterStop!, spendingStarts: 'first-stop' },
    purchases: [{ id: 'car', name: 'New car', year: 2028, amount: 40_000 }],
    keptWhatIfs: [{ id: 'k1', name: 'From the last stop', levers: [{ kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 0, years: 3, payReal: 15_000, coversBoth: true, spendingStarts: 'second-stop' } } }] }],
  }
  /** Each calendar year's spending where the first of them stops in `stopYear`. */
  const spending = (d: ScenarioDraft, stopYear: number): Readonly<Record<number, number>> => {
    const params = { ...buildCandidateParams(buildDateInput(d)!, stopYear - d.startCalendarYear, 1), paths: 1 }
    const out = simulate(params, d.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    return Object.fromEntries(out.distribution.ledgerRows!.slice(0, 7).map((r) => [d.startCalendarYear + r.t, Math.round(r.spending!)]))
  }

  it('the first of them stops in 2027, the moved plan’s own first year: the same calendar years cost the same, the car once', () => {
    // 2027 and 2028: 50,000 + 20,000. The car is 40,000 on top in 2028. From 2029 on, 50,000, through the last stop in 2030.
    const years = { 2027: 70_000, 2028: 110_000, 2029: 50_000, 2030: 50_000, 2031: 50_000, 2032: 50_000 }
    expect(spending(plan, 2027)).toMatchObject(years)
    for (const by of MOVERS) {
      const moved = movedToYear(plan, 2027, by)
      expect(moved.laterStop, by).toEqual(plan.laterStop)
      expect(moved.keptWhatIfs, `${by}: a kept what-if’s own answer too`).toEqual(plan.keptWhatIfs)
      expect(spending(moved, 2027), by).toMatchObject(years)
    }
  })

  it('[non-vacuity] from the last stop, those years cost what a working year does, $36,000', () => {
    const last = spending({ ...plan, laterStop: { ...plan.laterStop!, spendingStarts: 'second-stop' } }, 2027)
    expect([last[2027], last[2028]]).toEqual([36_000, 76_000])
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

/** The line over the pages is all a kept setup's owner sees: the balances drawer, which says these before a saved plan moves,
 *  never opens for it. Each goes once he has acted on it. */
describe('what a kept setup’s move does that no figure of his shows', () => {
  const move = (d: ScenarioDraft) => movedToYear(d, 2027, 'pick-up')

  it('a loan he was to pay off early in 2026: the moved plan never charges it, so he is asked, until he gives it a new year', () => {
    const [loan] = DEV_SEEDS.mortgage.loans!
    const d: ScenarioDraft = { ...DEV_SEEDS.mortgage, loans: [{ ...loan!, payoffYear: 2026 }] }
    const now = move(d)
    const ask = 'Did you pay off “Mortgage” in 2026? B9 counts it as paid. If you still owe it, enter a new year to pay it off early on Net Worth.'
    expect(movedChanges(d, now)).toContain(ask)
    // What it says to do works, on the balance he read in 2026.
    const january = { year: 2027, month: 1 }
    const held = now.loans![0]!
    const seed = loanFormFrom(held)
    const built = buildLoan(now, held, held.id, seed, { ...seed, payoffYear: 2027 }, january)
    expect(built.ok, JSON.stringify(built)).toBe(true)
    if (built.ok) expect(movedChanges(d, built.draft)).not.toContain(ask)
    // One that ran out by itself, and one he pays off later, ask nothing.
    for (const quiet of [{ ...loan!, balance: 3_000 }, { ...loan!, balance: 3_000, payoffYear: 2026, monthlyPayment: 3_100 }, { ...loan!, payoffYear: 2027 }]) {
      const e: ScenarioDraft = { ...d, loans: [quiet] }
      expect(movedChanges(e, move(e)).filter((l) => l.includes('Mortgage')), JSON.stringify(quiet)).toEqual([])
    }
  })

  it('a purchase of a year the move passes is asked about, however many years on, until he moves it', () => {
    const car: PurchaseRecord = { id: 'car', name: 'New car', year: 2026, amount: 40_000 }
    const d: ScenarioDraft = { ...DEV_SEEDS.retired, purchases: [car] }
    const ask = 'Did you pay for “New car” in 2026? B9 does not charge it. If you have not paid yet, change its year on Goals.'
    for (const year of [2027, 2028]) expect(movedChanges(d, movedToYear(d, year, 'pick-up')), String(year)).toEqual([ask])
    expect(movedChanges(d, { ...move(d), purchases: [{ ...car, year: 2027 }] })).toEqual([])
    expect(movedChanges({ ...d, purchases: [{ ...car, year: 2027 }] }, move({ ...d, purchases: [{ ...car, year: 2027 }] }))).toEqual([])
  })

  // Housing costs of $24,000 and $14,000 a year on the sale, and the mortgage it pays off.
  const SELLING = (saleYear: number): ScenarioDraft => {
    const sale = { id: 'sale-1', kind: 'homeSale', name: 'Selling the house', year: saleYear, amountReal: 400_000, soldForReal: 1_100_000, paidDollars: 250_000, mainHome: true } as const
    const plan: ScenarioDraft = { ...DEV_SEEDS.mortgage, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: saleYear }], oneTimeInflows: [sale] }
    return withSaleCosts(plan, sale, { before: 24_000, after: 14_000 }, { before: 'This home', after: 'The next home' })
  }
  const known = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, irmaaMagiSeed: [80_000, 80_000] } })
  const charged = (d: ScenarioDraft) => {
    const p = buildSpineParams(known(d))
    if (p === null) throw new Error('[test setup] the plan must run')
    return { housing: p.purchasesReal!.slice(0, 3), loanPaid: p.loanPaymentsReal!.slice(0, 3).map((x) => x > 0), sale: p.overlay?.oneTimeInflows?.map((i) => i.year) ?? [] }
  }

  it('a home sale in 2027 with its housing costs and its loan: the moved plan charges each year once, by either mover, and asks nothing', () => {
    const d = SELLING(2027)
    expect(charged(d)).toEqual({ housing: [24_000, 24_000, 14_000], loanPaid: [true, true, false], sale: [2027] })
    for (const by of MOVERS) {
      const now = movedToYear(d, 2027, by)
      expect(charged(now), by).toEqual({ housing: [24_000, 14_000, 14_000], loanPaid: [true, false, false], sale: [2027] })
      expect(movedChanges(d, now).filter((l) => /Mortgage|home/.test(l)), by).toEqual([])
    }
  })

  it('a home sale in 2026 the move passes: the plan waits for a new year or a delete; its loan is asked about once, its yearly housing costs never', () => {
    const d = SELLING(2026)
    const now = move(d)
    const ask = 'Did you pay off “Mortgage” in 2026? B9 counts it as paid. If you still owe it, enter a new year to pay it off early on Net Worth.'
    expect(missingRequiredFacts(known(now))).toEqual([{ labelKey: 'oneTimeSaleYearLabel', kind: 'absent', oneTimeIndex: 0 }])
    expect(movedChanges(d, now).filter((l) => /Mortgage|home/.test(l))).toEqual([ask])
    // It hasn't closed: a new year takes its loan and its costs along, and the question goes.
    const later = withSaleMoved(now, now.oneTimeInflows![0]! as OneTimeHomeSale, 2028)
    const redated: ScenarioDraft = { ...later, oneTimeInflows: [{ ...now.oneTimeInflows![0]!, year: 2028 }] }
    expect(charged(redated)).toEqual({ housing: [24_000, 24_000, 14_000], loanPaid: [true, true, false], sale: [2028] })
    expect(movedChanges(d, redated)).not.toContain(ask)
    // It has: deleted, the next home's cost goes on and the loan stays paid.
    expect(charged(deleteOneTime(now, 0))).toEqual({ housing: [14_000, 14_000, 14_000], loanPaid: [false, false, false], sale: [] })
  })

  it('two loans of one name say it once', () => {
    const loan = { ...DEV_SEEDS.mortgage.loans![0]!, name: 'Car loan', payoffYear: 2026 }
    const d: ScenarioDraft = { ...DEV_SEEDS.mortgage, loans: [loan, { ...loan, id: 'loan-2' }] }
    expect(movedChanges(d, move(d)).filter((l) => l.includes('Car loan'))).toHaveLength(1)
  })

  it('a deposit change now reached is not said of someone who has stopped working', () => {
    const [first, ...rest] = DEV_SEEDS.date.enteredAccounts
    const d: ScenarioDraft = { ...DEV_SEEDS.date, enteredAccounts: [{ ...first!, depositSteps: [{ fromYear: 2027, annualContribution: 25_000 }] }, ...rest] }
    const now = move(d)
    const said = (x: ScenarioDraft) => movedChanges(d, x).filter((l) => l.startsWith('A change you entered'))
    expect(said(now)).toHaveLength(1)
    expect(said({ ...now, people: now.people.map((p, k) => (k === first!.ownerIndex ? { ...p, workStatus: 'retired', earnedIncomeReal: 0 } : p)) as unknown as ScenarioDraft['people'] })).toEqual([])
  })

  it('a change of pay now reached is said of whoever still works, until that pay is typed again', () => {
    const [alex, sam] = DEV_SEEDS.dip.people
    const steps = (payReal: number) => [{ fromYear: 2027, payReal }]
    const d: ScenarioDraft = { ...DEV_SEEDS.dip, people: [{ ...alex, paySteps: steps(60_000) }, { ...sam!, paySteps: steps(40_000) }] }
    const now = move(d)
    const said = (x: ScenarioDraft, from: ScenarioDraft = d) => movedChanges(from, x).filter((l) => l.includes(' pay '))
    expect(now.people.map((p) => p.earnedIncomeReal)).toEqual([60_000, 40_000])
    expect(said(now)).toEqual(['Changes you entered in Alex’s and Sam’s pay have started. From 2027, B9 uses them.'])
    const edit = (patch: object): ScenarioDraft => ({ ...now, people: [now.people[0], { ...now.people[1]!, ...patch }] })
    for (const x of [edit({ workStatus: 'retired', earnedIncomeReal: 0 }), edit({ earnedIncomeReal: 41_000 })]) expect(said(x)).toEqual(['A change you entered in Alex’s pay has started. From 2027, B9 uses that pay.'])
  })

  it('…and with one of them passed, of the one left alone, whichever of the two that is', () => {
    const both = DEV_SEEDS.dip
    for (const late of [0, 1] as const) {
      const d: ScenarioDraft = {
        ...both,
        people: [{ ...both.people[0], paySteps: [{ fromYear: 2027, payReal: 60_000 }] }, { ...both.people[1]!, paySteps: [{ fromYear: 2027, payReal: 40_000 }] }],
        passed: { personIndex: late, year: 2026, started: false },
      }
      const now = move(d)
      expect(now.people.map((p) => p.earnedIncomeReal), 'Undo gives both back as moved').toEqual([60_000, 40_000])
      expect(movedChanges(planForOne(d), now).filter((l) => l.includes(' pay '))).toEqual(['A change you entered in your pay has started. From 2027, B9 uses that pay.'])
    }
  })

  it('health prices he entered for 2026: B9 runs its own for 2027, worked out from them', () => {
    for (const [seed, what] of [['health', 'marketplace'], ['healthcobra', 'health plan']] as const) {
      const d = DEV_SEEDS[seed]
      expect(movedChanges(d, move(d)), seed).toContain(`You entered your ${what} prices for 2026. B9 works out 2027’s from them. You can enter new ones on Goals.`)
    }
    expect(movedChanges(DEV_SEEDS.retired, move(DEV_SEEDS.retired))).toEqual([])
  })

  it('a change of mix that ends by 2027 is over; one still to come is not', () => {
    const until = (byYear: number): ScenarioDraft => ({ ...DEV_SEEDS.retired, mixPath: { stockPct: 40, bondPct: 50, cashPct: 10, byYear } })
    expect(movedChanges(until(2027), move(until(2027)))).toEqual([`Check your mix. ${slots.mixPathPassed(2027, 2027)}`])
    expect(movedChanges(until(2028), move(until(2028)))).toEqual([])
  })

  it('a deposit the new age puts over its limit is named with its account, and goes once it is lowered', () => {
    const base = DEV_SEEDS.date
    const i = base.enteredAccounts.findIndex((a) => a.kind === '401k')
    const owner = base.enteredAccounts[i]!.ownerIndex
    const d: ScenarioDraft = {
      ...base,
      people: base.people.map((p, k) => (k === owner ? { ...p, birthYear: 1963, currentAge: 63 } : p)) as unknown as ScenarioDraft['people'],
      enteredAccounts: base.enteredAccounts.map((a, k) => (k === i ? { ...a, annualContribution: 35_750, employerMatchAnnual: 0 } : a)),
    }
    const now = move(d)
    const over = (x: ScenarioDraft) => movedChanges(d, x).filter((l) => l.includes('$34,000'))
    expect(over(now)).toHaveLength(1)
    expect(over(now)[0]).toMatch(/^Check .*401\(k\)\./)
    expect(over({ ...now, enteredAccounts: now.enteredAccounts.map((a, k) => (k === i ? { ...a, annualContribution: 34_000 } : a)) })).toEqual([])
  })
})
