/**
 * Health premiums taken from pay before tax (2026-12-24).
 *
 * BY HAND (DND 012), from IRS Publication 15 (2026): Social Security 6.2% of wages up to $184,500, Medicare 1.45% of all of
 * them; and 26 U.S.C. §§106, 125 and 3121(a)(5)(G): a premium paid through the plan at work is out of both, and out of income
 * tax. It comes off BEFORE the wage base caps the wages.
 *   $90,000 pay, $6,000 of premiums: 5,580 + 1,305 = 6,885 without; 84,000 × 7.65% = 6,426 with. $459 less.
 *   $187,000 pay, $6,000: 11,439 + 2,711.50 = 14,150.50 without; 181,000: 11,222 + 2,624.50 = 13,846.50 with.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { validateParams, simulate, steadyFuture } from '@engine/simulate'
import { payrollTaxForYear } from '@engine/payrollTax'
import type { SimulationParams } from '@shared/model'
import { buildDateInput, workingYearLedgerForRun } from '@intake/intakeMap'
import { twoPartWorkingYearCost } from '@intake/workingYearQuote'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'

const plan = (pay: number, pretax: number | undefined): ScenarioDraft => {
  const d = DEV_SEEDS.date
  const paid = { ...d, people: [{ ...d.people[0], earnedIncomeReal: pay }, d.people[1]] } as ScenarioDraft
  return {
    ...paid,
    workingYearCost: { ...twoPartWorkingYearCost(paid, 70_000, 9_000, 'year'), ...(pretax !== undefined ? { pretaxPremiumsByPerson: [pretax, 0] } : {}) },
  }
}
const rowsOf = (p: SimulationParams) => {
  const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution.ledgerRows!
}
const pictureOf = (d: ScenarioDraft) => {
  const l = workingYearLedgerForRun(d)
  if (l === 'unknown') throw new Error('[test] no picture')
  return l
}

describe('the pay stub by hand', () => {
  it('the producer’s own arithmetic on the two wages', () => {
    const tax = (w: number) => payrollTaxForYear([w], 'mfj', 2026, 0).total
    expect([tax(90_000), tax(84_000), tax(187_000), tax(181_000)].map((x) => Math.round(x * 100) / 100)).toEqual([6_885, 6_426, 14_150.5, 13_846.5])
  })

  it.each([
    [90_000, 6_885, 6_426],
    [187_000, 14_150.5, 13_846.5],
  ])('pay $%d: the money picture’s payroll tax falls by the hand figure, and pay in stays gross', (pay, without, withIt) => {
    const a = pictureOf(plan(pay, undefined)).year0
    const b = pictureOf(plan(pay, 6_000)).year0
    expect(a.goingOut.payrollTax.dollars).toBe(Math.round(without))
    expect(b.goingOut.payrollTax.dollars).toBe(Math.round(withIt))
    expect(b.comingIn).toEqual(a.comingIn)
    expect(b.goingOut.workingYearCost).toEqual(a.goingOut.workingYearCost)
    // Income tax falls too, and nothing else moves: the year ends better by the two together.
    const less = a.goingOut.payrollTax.dollars - b.goingOut.payrollTax.dollars + a.goingOut.taxOnOutsideIncome.dollars - b.goingOut.taxOnOutsideIncome.dollars
    expect(Math.abs(b.bottomLine - a.bottomLine - less)).toBeLessThanOrEqual(1)
    expect(a.goingOut.taxOnOutsideIncome.dollars).toBeGreaterThan(b.goingOut.taxOnOutsideIncome.dollars)
  })
})

describe('Social Security’s limit on pay, through the run', () => {
  it('`dateshort`: the worker earns $30,000 against a $24,480 limit; less $6,000 the pay is under it, and the $2,760 is not held back', () => {
    // By hand: (30,000 − 24,480) ÷ 2 = 2,760 (42 U.S.C. §403(f)(3)); 24,000 is under the limit.
    const at = (pretax: readonly number[]): ScenarioDraft => {
      const d = DEV_SEEDS.dateshort
      return { ...d, workingYearCost: { ...twoPartWorkingYearCost(d, 64_000, 6_000, 'year'), ...(pretax.length > 0 ? { pretaxPremiumsByPerson: pretax } : {}) } }
    }
    expect([[], [6_000, 0]].map((x) => pictureOf(at(x)).year0.socialSecurityHeldBack.dollars)).toEqual([2_760, 0])
    // The run itself, not the picture alone.
    const paid = [[], [6_000, 0]].map((x) => rowsOf(buildCandidateParams(buildDateInput(at(x))!, 3, 1))[0]!.socialSecurity)
    expect(paid[1]! - paid[0]!).toBeCloseTo(2_760, 6)
  })

  it('a worker of 63 on a spousal part: the limit reads the pay without the premium, and the months it holds are fewer', () => {
    // Alex: $800 a month at full retirement age (67), from 62: 60 months early, 30% off, $560. Sam: $3,000, from 66, this year:
    // 12 months early, 6.6667% off, $2,800. Alex's spousal part, $1,500 less $800, starts with Sam's checks, at 63: 48 months early,
    // 25% + 12 × 5/12% = 30% off $700, $490. Alex's checks: $1,050 a month; the couple's year $46,200. One year of work, $30,000.
    //   No premium: (30,000 − 24,480) ÷ 2 = 2,760: January, February and $660 of March. Three months held on both benefits.
    //   $3,520: 26,480 counts, (26,480 − 24,480) ÷ 2 = 1,000: January alone. One month.
    //   $6,000: 24,000 is under the limit. None.
    // From 2031, the year after Alex turns 67, each benefit is paid without its held months:
    //   three: own 57 early, 28.75% off $800, $570.00; the part 45 early, 28.75% off $700, $498.75, paid $498.70.
    //   one: own 59 early, 29.5833% off, $563.33, paid $563.30; the part 47 early, 29.5833% off, $492.92, paid $492.90.
    const at = (pretax: number): ScenarioDraft => {
      const d = DEV_SEEDS.dateshort
      const couple = {
        ...d,
        people: [
          { ...d.people[0], pia: 9_600 },
          { ...d.people[1], pia: 36_000, socialSecurityClaimAge: 66 },
        ],
      } as ScenarioDraft
      return { ...couple, workingYearCost: { ...twoPartWorkingYearCost(couple, 64_000, 6_000, 'year'), ...(pretax > 0 ? { pretaxPremiumsByPerson: [pretax, 0] } : {}) } }
    }
    const cents = (x: number) => Math.round(x * 100) / 100
    const read = (pretax: number) => {
      const rows = rowsOf(buildCandidateParams(buildDateInput(at(pretax))!, 1, 1))
      return [pictureOf(at(pretax)).year0.socialSecurityHeldBack.dollars, cents(rows[0]!.socialSecurity), cents(rows[5]!.socialSecurity)]
    }
    expect(read(0)).toEqual([2_760, 43_440, 46_424.4])
    expect(read(3_520)).toEqual([1_000, 45_200, 46_274.4])
    expect(read(6_000)).toEqual([0, 46_200, 46_200])
  })
})

describe('a premium taken before tax is never an itemized medical cost too (26 U.S.C. §213(a); IRS Publication 502, "Employer-Sponsored Health Insurance Plan")', () => {
  it('one couple by hand: property tax and giving itemized, medical costs counted, $18,000 of premiums before tax', () => {
    // Pay 150,000 − 20,000 of 401(k) deposits + 30,000 of investment income = 160,000 of income; less 18,000 is 142,000.
    // Schedule A, 2026: property tax 20,000 (under the state and local limit) + giving 16,000 less 0.5% of income.
    //   Without: 160,000 − (20,000 + 15,200) = 124,800 taxable: 11,600 + 22% × 24,000 = 16,880.
    //   With: 142,000 − (20,000 + 15,290) = 106,710 taxable: 11,600 + 22% × 5,910 = 12,900.20.
    //   Counted as medical too, 18,000 − 7.5% × 142,000 = 7,350 more would come off, and the tax would read 11,427.20.
    const at = (pretax: readonly number[] | undefined): ScenarioDraft => {
      const d = DEV_SEEDS.date
      return {
        ...d,
        workingYearCost: { ...twoPartWorkingYearCost(d, 66_000, 18_000, 'year'), ...(pretax !== undefined ? { pretaxPremiumsByPerson: pretax } : {}) },
        taxDeductions: { propertyTax: { amount: 20_000, inExpenses: true }, giving: { amount: 16_000, inExpenses: true }, medical: true },
      }
    }
    expect([undefined, [18_000, 0]].map((x) => Math.round(pictureOf(at(x)).year0.goingOut.taxOnOutsideIncome.exact * 100) / 100)).toEqual([16_880, 12_900.2])
    const row = rowsOf(buildCandidateParams(buildDateInput(at([18_000, 0]))!, 3, 1))[0]!
    expect(row.payTaxableByPerson[0]).toBeCloseTo(112_000, 6)
  })

  it('the same couple in North Carolina: the state starts from the pay the premium left, and its own list holds no premium either', () => {
    // The state's list: $20,000 of property tax and the same giving, over its $25,500. 3.99% in 2026.
    //   Without: 160,000 − 35,200 = 124,800: $4,979.52. Federal, that tax itemized too: 160,000 − 40,179.52 = 119,820.48:
    //     11,600 + 22% × 19,020.48 = 15,784.51. In all $20,764.03.
    //   With: 142,000 − 35,290 = 106,710: $4,257.73. Federal: 142,000 − 39,547.73 = 102,452.27: 11,600 + 22% × 1,652.27 = 11,963.50.
    //     In all $16,221.23. Counted as medical on the state's list too, $7,350 more would come off: $293.27 less.
    const at = (pretax: readonly number[] | undefined): ScenarioDraft => {
      const d = DEV_SEEDS.date
      return {
        ...d,
        retirementState: 'NC',
        workingYearCost: { ...twoPartWorkingYearCost(d, 66_000, 18_000, 'year'), ...(pretax !== undefined ? { pretaxPremiumsByPerson: pretax } : {}) },
        taxDeductions: { propertyTax: { amount: 20_000, inExpenses: true }, giving: { amount: 16_000, inExpenses: true }, medical: true },
      }
    }
    expect([undefined, [18_000, 0]].map((x) => Math.round(pictureOf(at(x)).year0.goingOut.taxOnOutsideIncome.exact * 100) / 100)).toEqual([20_764.03, 16_221.23])
  })
})

describe('where it goes in the run', () => {
  it('a blank and a 0 are the plan it always was; the run and the picture read one taxable pay', () => {
    const bare = buildDateInput(plan(90_000, undefined))
    expect(buildDateInput(plan(90_000, 0))).toEqual(bare)
    const p = buildCandidateParams(buildDateInput(plan(90_000, 6_000))!, 3, 1)
    const was = buildCandidateParams(bare!, 3, 1)
    expect(validateParams(p)).toBeNull()
    const [a, b] = [rowsOf(was), rowsOf(p)]
    for (const t of [0, 1, 2]) {
      expect(a[t]!.payTaxableByPerson[0]! - b[t]!.payTaxableByPerson[0]!, `year ${t}`).toBeCloseTo(6_000, 6)
      expect(b[t]!.payByPerson).toEqual(a[t]!.payByPerson)
      expect([a[t]!.pretaxPremium, b[t]!.pretaxPremium]).toEqual([undefined, 6_000])
    }
    expect(rowsOf(p)[3]!.pretaxPremium, 'no job, no premium').toBeUndefined()
    // The entered list stays on whole pay; the run takes the premium off it (`medicareWorkingIncome.test.ts`), as the tax does.
    expect(p.overlay!.irmaaMagiOverride).toEqual(was.overlay!.irmaaMagiOverride)
  })

  it('it ends with the main job; the same job kept on keeps it while its cover lasts', () => {
    const both = DEV_SEEDS.datetwostops
    const w = { ...both, workingYearCost: { ...twoPartWorkingYearCost(both, 70_000, 9_000, 'year'), pretaxPremiumsByPerson: [3_000, 3_000] } }
    const input = buildDateInput(w)!
    const later = input.laterStop!
    const years = (laterStop: typeof later) => buildCandidateParams({ ...input, laterStop }, 2, 1).overlay!.accumulation!.pretaxPremiumByPerson!.map((s) => s.length)
    const { payReal: _pay, ...sameJob } = later
    const kept = later.personIndex
    const expected = (n: number) => [0, 1].map((i) => (i === kept ? n : 2))
    expect(years({ ...sameJob, coversBoth: true })).toEqual(expected(2 + later.years))
    expect(years({ ...sameJob, coversBoth: false })).toEqual([2, 2])
    expect(years({ ...sameJob, payReal: 30_000, coversBoth: true })).toEqual([2, 2])
  })

  it('refuses a stream without the cost, a hole and a negative', () => {
    const p = buildCandidateParams(buildDateInput(plan(90_000, 6_000))!, 3, 1)
    const over = (pretaxPremiumByPerson: readonly (readonly number[])[]) => validateParams({ ...p, overlay: { ...p.overlay!, accumulation: { ...p.overlay!.accumulation!, pretaxPremiumByPerson } } })
    expect(over([[6_000]])).toMatch(/length must match people/)
    expect(over([[-1], []])).toMatch(/invalid/)
    const { workingYearCostReal: _w, employerHsaByPerson: _h, ...bare } = p.overlay!.accumulation!
    expect(validateParams({ ...p, overlay: { ...p.overlay!, accumulation: bare } })).toMatch(/rides only with workingYearCostReal/)
  })
})
