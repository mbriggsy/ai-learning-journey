/**
 * Health cover before 65 that is not the plain marketplace answer (2026-12-24): COBRA, a former employer's plan, and the one
 * who stopped buying their own cover while the other works.
 *
 * THE EXPECTED FIGURES ARE BY HAND (DND 012), from the law and from Form 8962's instructions, never from the engine:
 *  - 26 U.S.C. §36B(b)(2), (b)(3), (d); 26 CFR §1.36B-3(b)(6), (f): the credit is the lesser of the marketplace premium and the
 *    benchmark for the people on the marketplace less the applicable share of BOTH people's income.
 *  - Rev. Proc. 2025-25 (2026): the share is 9.96% from 300% to 400% of the poverty line. The 2025 guidelines (coverage year
 *    2026) put a couple's line at $21,150, so 400% is $84,600.
 *  - 26 CFR §1.36B-2(c)(3)(iv): a former employer's plan or COBRA gets no credit while enrolled.
 *  - 29 U.S.C. §1162(2)(A)(i): COBRA lasts 18 months after a job ends.
 */
import { describe, expect, it } from 'vitest'
import { cobraInYear, composeCover, type HealthStreamPerson, type PersonCoverInput } from '@engine/healthcareStreams'
import { acaTableForCoverageYear, fplForHousehold, solveAcaFundedGross } from '@engine/healthOverlay'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { SimulationParams } from '@shared/model'
import { buildDateInput, buildSpineParams, cobraIsOver, marketplaceDiscountApplies } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const YEARS = 12
const flat = (n: number, until = YEARS) => Array.from({ length: YEARS }, (_, t) => (t < until ? n : 0))
const person = (currentAge: number, coverOffset: number): HealthStreamPerson => ({ currentAge, retireOffset: coverOffset, coverOffset })
const market = (premium: number, benchmark: number, over: Partial<PersonCoverInput> = {}): PersonCoverInput => ({
  marketplacePremium: flat(premium),
  marketplaceBenchmark: flat(benchmark),
  ...over,
})

const rowsOf = (p: SimulationParams) => {
  const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution.ledgerRows!
}

describe('one year by hand, 2026, a couple with one of them on the marketplace', () => {
  // Income $80,000 is 378% of $21,150. The share is 9.96%: $7,968. Benchmark for that person $13,200, their plan $14,400.
  const fpl = fplForHousehold(2, 2026, 0)
  const at = (income: number, benchmark: number) =>
    solveAcaFundedGross(0, benchmark, 14_400, fpl, acaTableForCoverageYear(false, 2026), (net) => ({
      gross: net,
      components: { nonSSordinary: 0, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: 0 },
    }), income)

  it('with the discount: 13,200 − 7,968 = 5,232 off, so they pay $9,168', () => {
    expect(fpl).toBe(21_150)
    expect(at(80_000, 13_200).netPremium).toBeCloseTo(9_168, 2)
  })
  it('could join the plan at work: full price, $14,400', () => {
    expect(at(80_000, 0).netPremium).toBe(14_400)
  })
  it('the interest of the one who stopped counts: $5,000 more takes the income over $84,600, and the discount goes', () => {
    expect(at(85_000, 13_200).netPremium).toBe(14_400)
  })
})

describe('COBRA by year', () => {
  it('a job that ends at the start of year s: that year whole, the next at the dearer price, then the marketplace', () => {
    for (let s = 0; s <= DATE_OFFSET_WINDOW_TOP; s++) {
      expect([s - 1, s, s + 1, s + 2, s + 3].map((t) => cobraInYear(s, t, true)), `stop ${s}`).toEqual([null, 'cobra', 'dearer', null, null])
    }
  })
  it('a stop in the past: every year it could still reach is a part year; four years back it is over', () => {
    expect([-1, -2, -3, -4].map((s) => [0, 1, 2].map((t) => cobraInYear(s, t, false)))).toEqual([
      ['dearer', 'dearer', null],
      ['dearer', null, null],
      ['dearer', null, null],
      [null, null, null],
    ])
  })
  it('the year’s price: COBRA $9,600 then the dearer $12,000, no benchmark in either; the marketplace’s own from the third', () => {
    const c = composeCover([person(60, 2)], [market(12_000, 11_000, { other: { kind: 'cobra', premium: flat(9_600) } })], true)
    expect(c.enrolledPremium.slice(0, 6)).toEqual([0, 0, 9_600, 12_000, 12_000, 0])
    expect(c.slcsp.slice(0, 6)).toEqual([0, 0, 0, 0, 11_000, 0])
    expect(c.preMedicareCover[0]!.other.slice(0, 6)).toEqual([0, 0, 9_600, 12_000, 0, 0])
  })
})

describe('the discount never pays for a plan that is not on the marketplace', () => {
  it('one on each: the benchmark is held at the marketplace plan’s own price', () => {
    const c = composeCover([person(58, 0), person(60, 0)], [market(6_000, 12_000), market(0, 0, { other: { kind: 'whole', premium: flat(9_600) } })], true)
    expect(c.enrolledPremium[0]).toBe(15_600)
    expect(c.slcsp[0]).toBe(6_000)
    // Once the other one is 65 the benchmark is the marketplace person's own again.
    expect([c.enrolledPremium[5], c.slcsp[5]]).toEqual([6_000, 12_000])
    // At every income the couple pays at least the other plan's $9,600.
    for (let income = 0; income <= 120_000; income += 2_500) {
      const s = solveAcaFundedGross(0, c.slcsp[0]!, c.enrolledPremium[0]!, 21_150, acaTableForCoverageYear(false, 2026), (net) => ({
        gross: net,
        components: { nonSSordinary: 0, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: 0 },
      }), income)
      expect(s.netPremium, `income ${income}`).toBeGreaterThanOrEqual(9_600)
    }
  })

  it('a couple on another plan each pays full price in every year of a run, and no row carries an income for the discount', () => {
    const d = DEV_SEEDS.healthcobra
    const both = { ...d, health: { ...d.health, preMedicareCoverByPerson: [{ kind: 'former-employer' as const, premiumMonthlyToday: 800 }, { kind: 'full-price' as const, premiumMonthlyToday: 420 }] } }
    for (const annualSpendingReal of [30_000, 60_000, 90_000]) {
      const p = buildSpineParams({ ...both, annualSpendingReal })!
      expect(validateParams(p)).toBeNull()
      for (const r of rowsOf(p)) {
        if (r.ranOut) break
        expect(r.premiums.acaNet, `year ${r.t}`).toBeCloseTo(p.overlay!.enrolledPremium![r.t] ?? 0, 6)
        expect(r.acaIncome).toBeUndefined()
        const shared = r.premiumsByPerson.reduce((a, x) => a + x.acaNet, 0)
        expect(shared).toBeCloseTo(r.premiums.acaNet, 6)
      }
    }
  })
})

describe('the one who stopped has cover of their own while the other works', () => {
  const people = [person(58, 4), person(60, -2)]
  const own = (discount: boolean) => composeCover(people, [market(8_000, 7_000), market(9_000, 8_500, { own: { discount } })], true)

  it('their own part alone until the other stops; then both; the benchmark is theirs alone, or nothing where they could join', () => {
    expect(own(true).enrolledPremium.slice(0, 6)).toEqual([9_000, 9_000, 9_000, 9_000, 17_000, 8_000])
    expect(own(true).slcsp.slice(0, 6)).toEqual([8_500, 8_500, 8_500, 8_500, 15_500, 7_000])
    expect(own(false).slcsp.slice(0, 6)).toEqual([0, 0, 0, 0, 15_500, 7_000])
    expect(own(true).preMedicareCover[0]!.marketplace.slice(0, 5)).toEqual([0, 0, 0, 0, 8_000])
  })

  it('`datesolo`: every tested date validates; in the working years Sam alone is charged; the pay and Sam’s interest are in the discount’s income', () => {
    const input = buildDateInput(DEV_SEEDS.datesolo)!
    const without = buildDateInput({ ...DEV_SEEDS.datesolo, health: { ...DEV_SEEDS.datesolo.health, stoppedInvestmentIncome: 0 } })!
    for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) expect(validateParams(buildCandidateParams(input, y, 10)), `stop ${y}`).toBeNull()
    const rows = rowsOf(buildCandidateParams(input, 4, 1))
    const bare = rowsOf(buildCandidateParams(without, 4, 1))
    for (const t of [0, 1, 2, 3]) {
      const r = rows[t]!
      expect(r.premiumsByPerson.map((x) => x.cover)).toEqual(['none', 'marketplace'])
      expect(r.premiums.acaNet).toBeGreaterThan(0)
      expect(r.acaIncome! - bare[t]!.acaIncome!, `year ${t}`).toBeCloseTo(4_000, 6)
      // In the discount's income alone: the year's tax never moves on it.
      expect(r.taxPaid).toBe(bare[t]!.taxPaid)
    }
    expect(rows[4]!.premiumsByPerson.map((x) => x.cover)).toEqual(['marketplace', 'marketplace'])
  })

  it('a plan at work that covers them both still adds nothing until it ends (`date`)', () => {
    const rows = rowsOf(buildCandidateParams(buildDateInput(DEV_SEEDS.date)!, 4, 1))
    expect(rows.slice(0, 4).map((r) => r.premiums.acaNet)).toEqual([0, 0, 0, 0])
  })
})

describe('at every tested date COBRA is charged alone for one year at most, and never past the year after it', () => {
  it('both workers on COBRA after a tested stop', () => {
    const d = DEV_SEEDS.date
    const cobra = { kind: 'cobra' as const, premiumMonthlyToday: 5_000 }
    const input = buildDateInput({ ...d, health: { ...d.health, preMedicareCoverByPerson: [cobra, cobra] } })!
    for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
      const parts = buildCandidateParams(input, y, 10).overlay!.preMedicareCover!
      for (const p of parts) p.other.forEach((o, t) => expect(o > 0 && (t < y || t > y + 1), `stop ${y}, year ${t}`).toBe(false))
    }
  })
})

describe('what the screens are told about the discount and COBRA', () => {
  const d = DEV_SEEDS.healthcobra
  const at = (birth: number, stop: number) => ({ ...d, people: [{ ...d.people[0], birthYear: birth, currentAge: 2026 - birth, retirementAge: stop }, d.people[1]] as unknown as typeof d.people })

  it('COBRA that lasts until Medicare never reaches the discount; with a marketplace year after it, it does', () => {
    expect(marketplaceDiscountApplies(d)).toBe(true)
    expect(marketplaceDiscountApplies(at(1962, 64))).toBe(false)
  })
  it('a job that ended four years back has no COBRA left, and the plan is told so', () => {
    const old = { ...at(1965, 57), people: [{ ...at(1965, 57).people[0] }, { ...d.people[1], retirementAge: 55 }] as unknown as typeof d.people }
    expect([cobraIsOver(d, 0), cobraIsOver(d, 1), cobraIsOver(old, 0)]).toEqual([false, false, true])
    expect(buildSpineParams(old)!.overlay!.preMedicareCover![0]!.other.every((x) => x === 0)).toBe(true)
  })
})

describe('a run whose two price lists are both raised by one percent (a health premiums stress leaves who holds what as it was)', () => {
  it('still validates and adds up by person: the plan off the marketplace costs exactly that percent more, and the rest is the marketplace’s', () => {
    const p = buildSpineParams(DEV_SEEDS.healthcobra)!
    const o = p.overlay!
    const dearer = (xs: readonly number[]) => xs.map((x) => x * 1.2)
    const raised: SimulationParams = { ...p, overlay: { ...o, enrolledPremium: dearer(o.enrolledPremium!), slcsp: dearer(o.slcsp!) } }
    expect(validateParams(raised)).toBeNull()
    const sam = o.preMedicareCover![1]!.other // a former employer's plan until 65
    const kinds = new Set<string>()
    for (const r of rowsOf(raised)) {
      if (r.ranOut) break
      const [alexPays, samPays] = r.premiumsByPerson
      kinds.add(alexPays!.cover)
      if (sam[r.t]! > 0) expect(samPays, `year ${r.t}`).toMatchObject({ cover: 'other', acaNet: expect.closeTo(sam[r.t]! * 1.2, 6) })
      expect(alexPays!.acaNet + samPays!.acaNet, `year ${r.t}`).toBeCloseTo(r.premiums.acaNet, 6)
    }
    expect([...kinds], '[non-vacuity] Alex goes from COBRA to the marketplace to Medicare, then passes').toEqual(['other', 'marketplace', 'medicare', 'none'])
  })
})
