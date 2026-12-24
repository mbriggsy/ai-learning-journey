/**
 * The purchases from the draft (the spending-by-year build): which calendar years each one charges, the real dollars the
 * engine gets, the money picture, and the saved left over in a year with a car.
 *
 * ORACLES ARE EXTERNALLY DERIVED (DND 012): years are counted by hand, and prices' growth is (1 + cpi)^n by `Math.pow` on the
 * constants' own rates, never the producer's product of yearly steps.
 */
import { describe, expect, it } from 'vitest'
import { medicareCostTrend } from '@engine/constants'
import { buildCandidateParams } from '@engine/dateSearch'
import type { PriceShift } from '@engine/priceIndex'
import { simulate, steadyFuture } from '@engine/simulate'
import type { PurchaseRecord } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { copy, slots } from '@ui/copy'
import { spendLeaveOutFor } from '../budgetForm'
import { leaveOutItems } from '../workingCostFace'
import { buildDateInput, buildSpineParams, priceFramedSpendingForRun, workingYearLedgerForRun, workingYearLeftOverLive, workingYearLeftOverShownState } from '../intakeMap'
import { purchasesParams, purchaseYears } from '../purchases'
import { ledgerPicture } from '../workingYearLedgerRows'
import { laterLines } from '../workingYearLines'

const CAR: PurchaseRecord = { id: 'car', name: 'New car', year: 2031, amount: 40_000 }
const { cpiNearTermAvg, cpiUltimate } = medicareCostTrend.value
/** Prices' growth from 2026 to a year no later than 2035. */
const prices = (year: number): number => Math.pow(1 + cpiNearTermAvg, year - 2026)

describe('the calendar years a purchase charges', () => {
  it('once, every year with a last year, and every N years, one begun before the plan included', () => {
    expect(purchaseYears(CAR, 2026, 2060)).toEqual([2031])
    expect(purchaseYears({ ...CAR, year: 2025 }, 2026, 2060)).toEqual([])
    expect(purchaseYears({ ...CAR, year: 2061 }, 2026, 2060)).toEqual([])
    expect(purchaseYears({ ...CAR, year: 2028, everyYears: 1, throughYear: 2031 }, 2026, 2060)).toEqual([2028, 2029, 2030, 2031])
    // Every 8 years since 2020: 2028, 2036, 2044; the 2020 one is behind the plan.
    expect(purchaseYears({ ...CAR, year: 2020, everyYears: 8, throughYear: 2050 }, 2026, 2060)).toEqual([2028, 2036, 2044])
    expect(purchaseYears({ ...CAR, year: 2026, everyYears: 20 }, 2026, 2060)).toEqual([2026, 2046])
  })
})

describe('the engine’s series', () => {
  const FASTER: PriceShift = { points: 0.02, after: 2026 }
  const at = (p: PurchaseRecord, shift: PriceShift = 0) => purchasesParams([p], 2026, 40, shift).purchasesReal
  it('with no change of its own it is the figure as entered, and higher inflation leaves it alone', () => {
    expect(at(CAR)!.flatMap((x, t) => (x > 0 ? [[t, x]] : []))).toEqual([[5, 40_000]])
    expect(at(CAR, FASTER)).toEqual(at(CAR))
  })
  it('a percent of its own grows today’s price from the plan’s first year; the same dollars every year shrink with prices, faster under higher inflation', () => {
    expect(at({ ...CAR, growthRate: 0.05 })![5]! / ((40_000 * 1.05 ** 5) / prices(2031))).toBeCloseTo(1, 12)
    expect(at({ ...CAR, growthRate: 0 })![5]! / (40_000 / prices(2031))).toBeCloseTo(1, 12)
    expect(at({ ...CAR, growthRate: 0 }, FASTER)![5]!).toBeLessThan(at({ ...CAR, growthRate: 0 })![5]!)
    expect(cpiUltimate).toBeGreaterThan(0)
  })
  it('two purchases in one year add up; none charged writes no key', () => {
    expect(purchasesParams([CAR, { ...CAR, id: 'b', amount: 5_000 }], 2026, 40, 0).purchasesReal![5]).toBe(45_000)
    for (const list of [undefined, [], [{ ...CAR, year: 2020 }], [{ ...CAR, year: 2090 }]]) expect(purchasesParams(list, 2026, 40, 0)).toEqual({})
  })
})

describe('the runs', () => {
  it('a plan with none builds the same params, key for key; one adds the one key and moves no other', () => {
    const plain = buildSpineParams(DEV_SEEDS.retired)!
    expect('purchasesReal' in plain).toBe(false)
    expect(buildSpineParams({ ...DEV_SEEDS.retired, purchases: [{ ...CAR, year: 2020 }] })).toEqual(plain)
    const { purchasesReal, oneOffPurchasesReal, ...rest } = buildSpineParams({ ...DEV_SEEDS.retired, purchases: [CAR] })!
    expect(rest).toEqual(plain)
    expect(purchasesReal![2031 - DEV_SEEDS.retired.startCalendarYear]).toBe(40_000)
    expect(oneOffPurchasesReal).toEqual(purchasesReal)
    // Every year is no one-off; every other year is one each time; one of each keeps the one-off's part alone.
    expect('oneOffPurchasesReal' in purchasesParams([{ ...CAR, everyYears: 1 }], 2026, 40, 0)).toBe(false)
    const both = purchasesParams([{ ...CAR, year: 2030, everyYears: 1 }, { ...CAR, amount: 5_000, everyYears: 2 }], 2026, 40, 0)
    expect([both.purchasesReal!.slice(4, 8), both.oneOffPurchasesReal!.slice(4, 8)]).toEqual([[40_000, 45_000, 40_000, 45_000], [0, 5_000, 0, 5_000]])
  })

  it('in a year nobody works a purchase comes out of the income before that income pays the bills: 40,000 less is left, and savings pay nothing either way', () => {
    const start = DEV_SEEDS.retired.startCalendarYear
    const base: ScenarioDraft = {
      ...DEV_SEEDS.retired,
      incomeStreams: [{ type: 'other', ownerIndex: 0, annualRealToday: 300_000, startAge: DEV_SEEDS.retired.people[0].currentAge!, colaMode: 'real-flat', survivorPct: 1, taxableFraction: 1 }],
    }
    const row = (d: ScenarioDraft) => {
      const params = { ...buildSpineParams(d)!, paths: 1 }
      const out = simulate(params, d.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
      if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
      return out.distribution.ledgerRows!.find((r) => r.t === 2031 - start)!
    }
    const [plain, car] = [row(base), row({ ...base, purchases: [CAR] })]
    expect(plain.incomeNotKept, '[non-vacuity] more than the car is left').toBeGreaterThan(40_000)
    expect(plain.incomeNotKept - car.incomeNotKept).toBeCloseTo(40_000, 0)
    expect(car.taxPaid).toBeCloseTo(plain.taxPaid, 0)
  })

  it('no tested stop moves its calendar year', () => {
    const input = buildDateInput({ ...DEV_SEEDS.date, purchases: [CAR] })!
    const [s0, s7] = [0, 7].map((y) => buildCandidateParams(input, y, 1).purchasesReal!)
    expect(s0![2031 - DEV_SEEDS.date.startCalendarYear]).toBe(40_000)
    expect(s7).toEqual(s0)
  })

  it('money in less money out still balances in a working and a later year that each hold a purchase, a loan and a care cost', () => {
    // The loan seed's household: the car loan runs in every working year here, and each person's care years are the last of their life.
    const d: ScenarioDraft = {
      ...DEV_SEEDS.dateloan,
      purchases: [{ ...CAR, year: DEV_SEEDS.dateloan.startCalendarYear, everyYears: 1 }],
      longTermCareByPerson: [{ kind: 'own', yearlyCost: 9_000, years: 10 }, { kind: 'own', yearlyCost: 7_000, years: 10 }],
    }
    const params = { ...buildCandidateParams(buildDateInput(d)!, 3, 1), paths: 1 }
    const out = simulate(params, d.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    const rows = out.distribution.ledgerRows!
    for (const r of rows.filter((x) => !x.ranOut)) expect(r.purchaseCost, `t ${r.t}`).toBe(40_000)
    const working = rows.filter((r) => r.workingYear !== undefined)
    expect(working.map((r) => r.t)).toEqual([0, 1, 2])
    for (const r of working) {
      const wy = r.workingYear!
      expect(r.spending, `t ${r.t}`).toBe(wy.workingYearCost + wy.loanPayments! + 40_000)
      const cash = wy.pay + wy.socialSecurity + wy.otherIncome - wy.payrollTax - wy.taxOnOutsideIncome - wy.ownDeposits - r.spending!
      expect(wy.leftOver, `t ${r.t}`).toBeCloseTo(cash, 6)
    }
  })

  it('only a purchase with a yearly change of its own reads the price path', () => {
    const reads = (p: PurchaseRecord) => priceFramedSpendingForRun({ ...DEV_SEEDS.retired, purchases: [p] })
    expect([reads(CAR), reads({ ...CAR, growthRate: 0 }), reads({ ...CAR, growthRate: 0.04 }), reads({ ...CAR, growthRate: 0.04, year: 2020 })]).toEqual([false, true, true, false])
  })
})

describe('the working-year money picture', () => {
  const SEED = DEV_SEEDS.datesaved
  const start = SEED.startCalendarYear
  const pictureOf = (d: ScenarioDraft) => {
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] the seed draws a picture')
    return ledger
  }
  const withCar = (year: number, over: Partial<PurchaseRecord> = {}): ScenarioDraft => ({ ...SEED, purchases: [{ ...CAR, year, amount: 60_000, ...over }] })

  it('a first-year car is its own line, and the lines still sum to the bottom line', () => {
    const plain = pictureOf(SEED).year0
    const y0 = pictureOf(withCar(start)).year0
    expect(y0.goingOut.purchaseCost!.dollars).toBe(60_000)
    expect(y0.bottomLine).toBe(plain.bottomLine - 60_000)
    const sum = (o: object) => Object.values(o).reduce((s: number, x) => s + (x as { dollars: number }).dollars, 0)
    expect(sum(y0.comingIn) - sum(y0.goingOut)).toBe(y0.bottomLine)
    const row = ledgerPicture(pictureOf(withCar(start)), withCar(start), false).goingOut.rows.at(-1)!
    expect([row.label, row.details]).toEqual([copy.workingLedgerPurchases, [slots.workingLedgerPurchaseOn(['New car'])]])
  })

  it('a first-year car leaves the saved left over standing: the question’s figure and every later year’s credit are the plan’s without it, and the first year credits none', () => {
    const live = workingYearLeftOverLive(SEED)!
    expect(live, '[test setup] the seed saves what is left over').toBeGreaterThan(0)
    expect(live).toBeLessThan(60_000)
    const d = withCar(start)
    expect([workingYearLeftOverLive(d), workingYearLeftOverShownState(d)]).toEqual([live, 'saved'])
    const creditsOf = (x: ScenarioDraft) => {
      const params = { ...buildCandidateParams(buildDateInput(x)!, 4, 1), paths: 1 }
      const credits: number[] = []
      simulate(params, x.seed!, { namedFuture: steadyFuture(params), _workingYearProbe: { creditComposed: (t: number, c: number | undefined) => { credits[t] = c ?? 0 } } } as never)
      return credits.slice(0, 4)
    }
    const plain = creditsOf(SEED)
    expect(plain.every((c) => c > 0)).toBe(true)
    expect(creditsOf(d)).toEqual([0, ...plain.slice(1)])
  })

  it('a later year names the purchase, and the years after it never do', () => {
    const later = pictureOf(withCar(start + 2)).laterYears
    expect(later.filter((y) => y.events.some((e) => e.code === 'purchase')).map((y) => y.yearsIn)).toEqual([2])
    const two = later.find((y) => y.yearsIn === 2)!
    expect(two.bottomLine).toBeLessThan(0)
    expect(two.events, 'short because of the car alone').toEqual([{ code: 'purchase', purchase: 0 }])
    // Every year, large enough to make each one short: named in its first year, and every short year is still listed.
    const costly = pictureOf(withCar(start + 2, { everyYears: 1, throughYear: start + 5 }))
    expect(costly.workingYears.filter((y) => y.bottomLine < 0).map((y) => y.yearsIn)).toEqual([2, 3, 4, 5])
    expect(costly.laterYears.filter((y) => y.bottomLine < 0).map((y) => y.yearsIn)).toEqual([2, 3, 4, 5])
    const run = laterLines(costly.laterYears).find((l) => l.kind === 'run')!
    expect(run.kind === 'run' && [run.anchor!.yearsIn, run.anchor!.events]).toEqual([2, [{ code: 'purchase', purchase: 0, everyYear: true }]])
    // From the first year, it is in the left over the question asks about.
    expect(workingYearLeftOverLive(withCar(start, { everyYears: 1, amount: 5_000 }))).toBe(workingYearLeftOverLive(SEED)! - 5_000)
    // Every year: named in its first year alone.
    const yearly = pictureOf(withCar(start + 1, { everyYears: 1, amount: 100 })).laterYears
    expect(yearly.filter((y) => y.events.some((e) => e.code === 'purchase')).map((y) => y.yearsIn)).toEqual([1])
  })
})

describe('the expense cards say to leave a purchase out, once there is one', () => {
  it('both cards, both ways', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.date, purchases: [CAR] }
    expect(spendLeaveOutFor(d, 'one').items).toContain(copy.spendLeaveOutPurchases)
    expect(leaveOutItems(d, false)).toContain(copy.spendLeaveOutPurchases)
    expect(spendLeaveOutFor(DEV_SEEDS.date, 'one').items).not.toContain(copy.spendLeaveOutPurchases)
    expect(leaveOutItems(DEV_SEEDS.date, false)).not.toContain(copy.spendLeaveOutPurchases)
  })
})
