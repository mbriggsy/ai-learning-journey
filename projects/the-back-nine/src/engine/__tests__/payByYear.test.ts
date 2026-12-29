/**
 * Pay by year — U1 of `docs/plans/features/separate-stops-build-spec.md` (its D3): a person's pay may change once, where a
 * smaller job follows the main one, and every reader asks for the pay of a year.
 *
 * The dollar figures are worked by hand from the primaries (DND 012), on the one-earner fixture of
 * `workingYearCheck.test.ts`: single, 50 in 2026, working three more years. Rev. Proc. 2025-32 for 2026: a $16,100 standard
 * deduction, 10 % to $12,400, 12 % to $50,400. Rev. Proc. 2026-35 for 2027: $16,600, $12,800 and $52,025, each worth
 * 1 ÷ 1.0241 of that in 2026 dollars, then 0.9972 of the year before's value. Payroll is 6.2 % + 1.45 % (26 U.S.C. §3101).
 * W is $35,000.
 *
 *   The main job (years 0 and 1): $40,000 of pay and a $6,000 deferral run $5,960 short in 2026 and $5,944.90 in 2027, that
 *     file's own arithmetic.
 *   The smaller job (year 2, 2028): $20,000 of pay and no deposit.
 *     the deduction is worth 16,600 ÷ 1.0241 × 0.9972 = 16,163.97 and the 10 % bracket 12,463.78, so taxable 3,836.03, tax
 *     383.60; payroll 7.65 % × 20,000 = 1,530; cash = 20,000 − 1,530 − 383.60 − 35,000 = −16,913.60.
 *     The draw is pre-tax, on top of that pay: the 8,627.75 left of the 10 % bracket is filled first and the rest is taxed at
 *     12 %, so gross = 16,913.60 + 862.78 + 0.12 × (gross − 8,627.75), which is (16,913.60 − 0.02 × 8,627.75) ÷ 0.88 =
 *     $19,023.92.
 */
import { describe, expect, it } from 'vitest'
import { payByYearOf, payInYear } from '@engine/benefitYear'
import { earningsTestSchedule } from '@engine/earningsTest'
import { personOffsetsFor, simulate, type SimOutput } from '@engine/simulate'
import type { WorkingYearCashLines, WorkingYearProbe } from '@engine/taxOverlay'
import { validationMarket } from '@engine/reference/methodology'
import type { PersonInputs, SimulationParams } from '@shared/model'

const cents = (x: number): number => Math.round(x * 100)

const EARNER: PersonInputs = {
  sex: 'female', currentAge: 50, birthYear: 1976, retirementAge: 53,
  earnedIncomeReal: 40_000, pia: 0, socialSecurityClaimAge: 67,
}
const SMALLER_JOB: PersonInputs = { ...EARNER, laterPay: { fromAge: 52, payReal: 20_000 } }

const paramsFor = (person: PersonInputs, pretax: readonly number[]): SimulationParams => ({
  initialPortfolio: 500_000,
  annualSpendingReal: 30_000,
  stockWeight: 0.5,
  people: [person],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'pre-tax-first',
  market: validationMarket.value,
  paths: 2,
  maxHorizonYears: 3,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 500_000, roth: 0 },
    filing: 'single',
    healthcareEnabled: true,
    accumulation: { contributionsByPerson: [{ pretax }], workingYearCostReal: 35_000 },
  },
})

const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`unexpected: ${o.reason}`)
  return o.distribution
}
const refusal = (person: PersonInputs, change: (p: SimulationParams) => SimulationParams = (p) => p): string | null => {
  const o = simulate(change(paramsFor(person, [6_000, 6_000, 0])), 7)
  return o.indeterminate ? o.reason : null
}

describe('payInYear', () => {
  it('a plain number is every year’s pay', () => {
    expect([0, 1, 30].map((t) => payInYear(75_000, t))).toEqual([75_000, 75_000, 75_000])
  })

  it('a changed pay starts in its own year: the last main-job year pays the old figure, the next pays the new one', () => {
    const pay = { before: 75_000, from: 2, after: 20_000 }
    expect([0, 1, 2, 3].map((t) => payInYear(pay, t))).toEqual([75_000, 75_000, 20_000, 20_000])
  })

  it('a later job from year 0 never pays the old figure', () => {
    expect(payInYear({ before: 75_000, from: 0, after: 20_000 }, 0)).toBe(20_000)
  })
})

describe('dated changes of pay (the pay-steps build)', () => {
  const steps = [{ fromAge: 51, payReal: 60_000 }, { fromAge: 53, payReal: 30_000 }]
  const read = (p: PersonInputs) => [-1, 0, 1, 2, 3, 9].map((t) => payInYear(payByYearOf(p), t))

  it('each change holds until the next one; a year before the plan reads today’s pay', () => {
    expect(read({ ...EARNER, paySteps: steps })).toEqual([40_000, 40_000, 60_000, 60_000, 30_000, 30_000])
  })

  it('a smaller job takes the place of every change from its first year on', () => {
    expect(read({ ...EARNER, paySteps: steps, laterPay: { fromAge: 52, payReal: 20_000 } })).toEqual([40_000, 40_000, 60_000, 20_000, 20_000, 20_000])
    expect(read({ ...EARNER, paySteps: steps, laterPay: { fromAge: 53, payReal: 20_000 } })).toEqual([40_000, 40_000, 60_000, 60_000, 20_000, 20_000])
  })

  it('no change leaves the figure, and the smaller job’s own form, exactly as they were', () => {
    expect(payByYearOf(EARNER)).toBe(40_000)
    expect(payByYearOf(SMALLER_JOB)).toStrictEqual({ before: 40_000, from: 2, after: 20_000 })
  })

  it('a cut to $20,000 in 2028 is the year worked by hand above, and a change to today’s pay is the flat run', () => {
    const cut = { ...EARNER, paySteps: [{ fromAge: 52, payReal: 20_000 }] }
    expect(dist(simulate(paramsFor(cut, [6_000, 6_000, 0]), 7))).toEqual(dist(simulate(paramsFor(SMALLER_JOB, [6_000, 6_000, 0]), 7)))
    const same = { ...EARNER, paySteps: [{ fromAge: 52, payReal: 40_000 }] }
    expect(dist(simulate(paramsFor(same, [6_000, 6_000, 6_000]), 7))).toEqual(dist(simulate(paramsFor(EARNER, [6_000, 6_000, 6_000]), 7)))
  })

  it.each([
    ['an empty list', [], /at least one change/],
    ['a change this year', [{ fromAge: 50, payReal: 20_000 }], /whole ages after today, in order/],
    ['two changes at one age', [{ fromAge: 51, payReal: 20_000 }, { fromAge: 51, payReal: 30_000 }], /whole ages after today, in order/],
    ['changes out of order', [{ fromAge: 52, payReal: 20_000 }, { fromAge: 51, payReal: 30_000 }], /whole ages after today, in order/],
    ['an age that is not a number', [{ fromAge: Number.NaN, payReal: 20_000 }], /whole ages after today, in order/],
    ['$0, which is a stop', [{ fromAge: 51, payReal: 0 }], /pays above \$0/],
    ['a pay that is not a number', [{ fromAge: 51, payReal: Number.NaN }], /pays above \$0/],
  ])('refuses %s', (_name, paySteps, words) => {
    expect(refusal({ ...EARNER, paySteps })).toMatch(words)
  })

  it('takes a change dated past the stop, which never pays, and refuses one where the working-year rules do not run', () => {
    expect(refusal({ ...EARNER, paySteps: [{ fromAge: 60, payReal: 20_000 }] })).toBeNull()
    const bare = (p: SimulationParams): SimulationParams => {
      const { accumulation: _a, ...overlay } = p.overlay!
      return { ...p, overlay }
    }
    expect(refusal({ ...EARNER, paySteps: [{ fromAge: 51, payReal: 20_000 }] }, bare)).toMatch(/paySteps needs the accumulation construct/)
  })
})

describe('a smaller job after the main one, in the run', () => {
  it('each working year is checked on its own pay: short $5,960 then $5,944.90 in the main job, short $16,913.60 in the smaller one', () => {
    const years = new Map<number, WorkingYearCashLines>()
    const drawn = new Map<number, number>()
    const probe: WorkingYearProbe = {
      checkComposed: (t, _floor, lines) => years.set(t, lines),
      checkDrawn: (t, d) => drawn.set(t, d.grossWithdrawal),
    }
    dist(simulate(paramsFor(SMALLER_JOB, [6_000, 6_000, 0]), 7, { _workingYearProbe: probe }))
    expect([...years.keys()]).toEqual([0, 1, 2])
    for (const t of [0, 1]) {
      expect(years.get(t)!.pay).toBe(40_000)
      expect(cents(years.get(t)!.cash), `year ${t}`).toBe([-596_000, -594_490][t])
    }
    const small = years.get(2)!
    expect(small.pay).toBe(20_000)
    expect(cents(small.payroll.total)).toBe(153_000)
    const in2028 = (printed2027: number): number => (printed2027 / 1.0241) * 0.9972
    const tax = 0.1 * (20_000 - in2028(16_600))
    const short = 35_000 + 1_530 + tax - 20_000
    expect([cents(tax), cents(short)], 'the hand figures').toEqual([38_360, 1_691_360])
    expect(cents(small.taxOnOutsideIncome)).toBe(38_360)
    expect(cents(small.cash)).toBe(-1_691_360)
    const leftAtTenPercent = in2028(12_800) - (20_000 - in2028(16_600))
    expect(drawn.get(2)).toBeCloseTo((short - 0.02 * leftAtTenPercent) / 0.88, 6)
  })

  it('a later job at the same pay is the flat run, figure for figure', () => {
    const flat = dist(simulate(paramsFor(EARNER, [6_000, 6_000, 6_000]), 7))
    const same = dist(simulate(paramsFor({ ...EARNER, laterPay: { fromAge: 52, payReal: 40_000 } }, [6_000, 6_000, 6_000]), 7))
    expect(same).toEqual(flat)
  })

  it('the earnings test reads the year’s own pay: $7,760 held back on $40,000 in 2026 and $7,520 after, nothing on $20,000', () => {
    // 62 in 2026 and claiming now: half of what the pay runs over the $24,480 limit is held back (SSA, 2026), so
    // (40,000 − 24,480) ÷ 2 = 7,760 in the main job; from 2027 the limit is that year's own, $24,958.50 in 2026 dollars:
    // (40,000 − 24,958.50) ÷ 2 → 7,520. $20,000 is under both.
    const claimer = (laterPay?: PersonInputs['laterPay'], paySteps?: PersonInputs['paySteps']): PersonInputs => ({
      sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: 65,
      earnedIncomeReal: 40_000, pia: 24_000, socialSecurityClaimAge: 62,
      ...(laterPay !== undefined ? { laterPay } : {}),
      ...(paySteps !== undefined ? { paySteps } : {}),
    })
    const heldBack = (p: PersonInputs): number[] => {
      const people = [p]
      const { offsets, higherClaimOffset } = personOffsetsFor(people)
      const s = earningsTestSchedule({ people, offsets, deathOffsets: [30], higherClaimOffset, horizonYears: 4, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
      if (!s.tested) throw new Error('the earnings test never ran')
      return [0, 1, 2].map((t) => cents(s.withheld[t]!))
    }
    expect(heldBack(claimer())).toEqual([776_000, 752_000, 752_000])
    expect(heldBack(claimer({ fromAge: 63, payReal: 20_000 }))).toEqual([776_000, 0, 0])
    // A raise to $50,000 in 2027, back to $20,000 in 2028: (50,000 − 24,958.50) ÷ 2 → 12,520, then nothing.
    expect(heldBack(claimer(undefined, [{ fromAge: 63, payReal: 50_000 }, { fromAge: 64, payReal: 20_000 }]))).toEqual([776_000, 1_252_000, 0])
  })
})

describe('what validateParams refuses', () => {
  it('takes the smaller job as built', () => {
    expect(refusal(SMALLER_JOB)).toBeNull()
  })

  it.each([
    ['a start before today', { fromAge: 49, payReal: 20_000 }],
    ['a start in the year of the stop', { fromAge: 53, payReal: 20_000 }],
    ['a start that is not a whole age', { fromAge: 51.5, payReal: 20_000 }],
    ['a start that is not a number', { fromAge: Number.NaN, payReal: 20_000 }],
  ])('refuses %s', (_name, laterPay) => {
    expect(refusal({ ...EARNER, laterPay })).toMatch(/laterPay invalid \(fromAge/)
  })

  it.each([
    ['$0, which is a stop and not a job', 0],
    ['a pay below $0', -1],
    ['a pay that is not a number', Number.NaN],
  ])('refuses %s', (_name, payReal) => {
    expect(refusal({ ...EARNER, laterPay: { fromAge: 52, payReal } })).toMatch(/pays above \$0/)
  })

  it('refuses a later job where the working-year rules do not run', () => {
    const noConstruct = (p: SimulationParams): SimulationParams => {
      const { accumulation: _a, ...overlay } = p.overlay!
      return { ...p, overlay }
    }
    expect(refusal(SMALLER_JOB, noConstruct)).toMatch(/needs the accumulation construct/)
  })
})
