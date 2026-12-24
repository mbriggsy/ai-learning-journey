/**
 * Set withdrawals (`setWithdrawals.ts`, `sequencing.allocateYearDraw`): a yearly figure from one kind of account.
 *
 * THE ORACLE (DND 012) is Form 1040 worked by hand in each test's comment, with the printed 2026 tables (Rev. Proc. 2025-32):
 * joint 10% to $24,800, 12% to $100,800 ($11,600 of tax at that top), 22% to $211,400. Standard deduction $32,200, $1,650 more a
 * person of 65, and the $6,000 a person of 65 (less 6% of income over $150,000). Required withdrawal: Pub. 590-B Table III, 23.7 at
 * 76. A gift straight from an IRA: 26 U.S.C. §408(d)(8), out of income and counted toward the required withdrawal.
 */
import { describe, expect, it } from 'vitest'
import { allocateWithdrawal, allocateYearDraw, type AccountBuckets, type GeneralBucketKey } from '@engine/sequencing'
import { setWithdrawalsRefusal } from '@engine/setWithdrawals'
import { runTaxAwareDecumulation, type Household, type TaxYearInputs } from '@engine/taxOverlay'
import { MARKETPLACE_LIMIT_LINE, type DrawdownPolicy, type LedgerLoopRow, type SetWithdrawalParams } from '@shared/model'

const elders: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1950 }, spouse: { birthYear: 1960 } }
/** The owner's $237,000 owes $10,000 at 76; the spouse, 66, owes none. */
const pots: AccountBuckets = { taxable: 100_000, pretax: 337_000, roth: 900_000 }
const SPLIT = { initialPretaxByPerson: [237_000, 100_000] }

const flat = (years: number, x: number): number[] => Array.from({ length: years }, () => x)
const setOf = (years: number, s: { owner?: number; spouse?: number; taxable?: number; roth?: number }): SetWithdrawalParams => ({
  pretaxByPerson: [flat(years, s.owner ?? 0), flat(years, s.spouse ?? 0)],
  taxable: flat(years, s.taxable ?? 0),
  roth: flat(years, s.roth ?? 0),
})
interface How {
  readonly household?: Household
  readonly buckets?: AccountBuckets
  readonly policy?: DrawdownPolicy
  readonly order?: readonly GeneralBucketKey[]
}
const run = (net: readonly number[], inputs: TaxYearInputs, how: How = {}) => {
  const rows: LedgerLoopRow[] = []
  const buckets = how.buckets ?? pots
  const zero = net.map(() => 0)
  const policy = how.policy ?? 'custom'
  const result = runTaxAwareDecumulation(buckets, zero, zero, net, 0.6, policy, { taxEnabled: true, rmdEnabled: true, household: how.household ?? elders }, {
    initialTaxableBasis: buckets.taxable, ...SPLIT, ...inputs, ledgerOut: rows,
  }, policy === 'custom' ? (how.order ?? ['roth', 'taxable', 'pretax']) : undefined)
  return { rows, result }
}
/** Every dollar once, in each account and each person, on a run with no market. */
const closes = (rows: readonly LedgerLoopRow[]): void => {
  for (const r of rows) {
    if (r.ranOut) continue
    expect(r.start.pretax - (r.iraGift?.total ?? 0) - r.conversion - r.draw.pretax - r.rmdToTaxable, `pre-tax t=${r.t}`).toBeCloseTo(r.end.pretax, 4)
    expect(r.start.taxable - r.draw.taxable + r.rmdToTaxable, `taxable t=${r.t}`).toBeCloseTo(r.end.taxable, 4)
    expect(r.start.roth + r.conversion - r.draw.roth, `Roth t=${r.t}`).toBeCloseTo(r.end.roth, 4)
    expect(r.pretaxEndByPerson!.reduce((a, b) => a + b, 0), `split t=${r.t}`).toBeCloseTo(r.end.pretax, 4)
    // What the year takes from pre-tax for the household is what its return shows.
    expect(r.draw.pretax + r.rmdToTaxable, `taxed t=${r.t}`).toBeCloseTo(r.taxParts!.pretaxTaxed, 4)
  }
}

describe('a set withdrawal, a gift from an IRA and a required withdrawal in one year', () => {
  const giving = {
    itemized: {
      entered: { propertyTaxReal: [0], homeInterestReal: [0], givingReal: 4_000, iraGiftShareByPerson: [1, 1] },
      propertyTax: [0], homeInterest: [0], giving: [4_000], care: [0], nobodyWorks: [true],
    },
  }
  it('required $10,000, gift $4,000, set $25,000: $29,000 leaves, $25,000 is income, and each dollar meets the law once', () => {
    const { rows } = run([60_000], { ongoingTaxableGrossUp: [50_000], ...giving, setWithdrawals: setOf(1, { owner: 25_000 }) })
    const r = rows[0]!
    // The gift meets $4,000 of the $10,000. He then takes the larger of the $6,000 left and his $25,000.
    expect(r.rmd).toBeCloseTo(10_000, 9)
    expect(r.iraGift).toEqual({ total: 4_000, byPerson: [4_000, 0], towardRequired: 4_000 })
    expect(r.pretaxStartByPerson![0]! - r.pretaxEndByPerson![0]!).toBeCloseTo(29_000, 4)
    // Form 1040: $25,000 on line 4b + $50,000 of rent = $75,000. Less $32,200 + 2 × $1,650 + 2 × $6,000 = $27,500 taxable.
    // $2,480 + 12% × $2,700 = $2,804.
    expect(r.taxParts!.agi).toBeCloseTo(75_000, 4)
    expect(r.taxPaid).toBeCloseTo(2_804, 4)
    // The year needs $60,000 − $4,000 + $2,804 = $58,804. The $19,000 his figure adds pays first, Roth the other $39,804. The
    // $6,000 the law still asked for goes where it goes without him: his order names pre-tax last, so it is kept in Taxable.
    expect(r.draw).toEqual({ taxable: 0, pretax: expect.closeTo(19_000, 4), roth: expect.closeTo(39_804, 4) })
    expect(r.rmdToTaxable).toBeCloseTo(6_000, 4)
    expect(r.setWithdrawals).toEqual([{ pot: 'pretax', personIndex: 0, asked: 25_000, taken: 25_000 }])
    closes(rows)
  })
  it('a figure under what the gift left adds nothing', () => {
    const at = (more: TaxYearInputs) => run([60_000], { ongoingTaxableGrossUp: [50_000], ...giving, ...more }).rows[0]!
    const { setWithdrawals, setAboveRequired, ...rest } = at({ setWithdrawals: setOf(1, { owner: 5_000 }) })
    expect(setWithdrawals).toEqual([{ pot: 'pretax', personIndex: 0, asked: 5_000, taken: 5_000 }])
    expect(setAboveRequired).toBe(0)
    expect(rest).toEqual(at({}))
  })
})

describe('from pre-tax money', () => {
  it('a figure equal to each year’s required withdrawal gives the run without it, in every order', () => {
    for (const policy of ['taxable-first', 'pre-tax-first', 'proportional', 'bracket-fill', 'custom'] as const) {
      const inputs = { ongoingTaxableGrossUp: flat(8, 30_000), conversions: flat(8, 7_000) }
      const plain = run(flat(8, 55_000), inputs, { policy })
      // Each person's own required withdrawal, worked from the balance each year opened with (Table III, 76 to 83; 73 for the
      // spouse in 2033).
      const divisors = [23.7, 22.9, 22, 21.1, 20.2, 19.4, 18.5, 17.7]
      const owner = plain.rows.map((r, t) => r.pretaxStartByPerson![0]! / divisors[t]!)
      const twin = run(flat(8, 55_000), { ...inputs, setWithdrawals: { pretaxByPerson: [owner, flat(8, 0)], taxable: flat(8, 0), roth: flat(8, 0) } }, { policy })
      twin.rows.forEach((r, t) => {
        const { setWithdrawals, setAboveRequired: _none, ...rest } = r
        expect(setWithdrawals?.[0]?.asked ?? 0).toBe(owner[t])
        expect(rest, `${policy} t=${t}`).toEqual(plain.rows[t])
      })
      expect(twin.result.terminalReal).toBe(plain.result.terminalReal)
    }
  })

  it('a working year: taxed on top of the pay, its own tax paid from it, the rest kept in Taxable at full basis', () => {
    // Both 62, $90,000 of pay. $90,000 − $32,200 = $57,800 taxable; $50,000 more reaches $107,800: 12% × $43,000 + 22% × $7,000 =
    // $6,700.
    const both: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1964 }, spouse: { birthYear: 1964 } }
    const { rows } = run([0], {
      contributions: [], bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: 90_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      setWithdrawals: setOf(1, { owner: 50_000, taxable: 8_000 }),
    }, { household: both })
    const r = rows[0]!
    expect(r.taxPaid).toBeCloseTo(6_700, 4)
    expect(r.draw).toEqual({ taxable: 0, pretax: expect.closeTo(6_700, 4), roth: 0 })
    expect(r.rmdToTaxable).toBeCloseTo(43_300, 4)
    // The pre-tax figure covered the year, so Taxable had nothing left to pay.
    expect(r.setWithdrawals![1]).toEqual({ pot: 'taxable', asked: 8_000, taken: 0, short: 'need' })
    expect(r.end.pretax).toBeCloseTo(287_000, 4)
  })

  it('over a Medicare line: $240,000 of income, and the bill two years on reads the same income as pay-out from any source', () => {
    const both: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1957 }, spouse: { birthYear: 1957 } }
    const medicare = { healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000] }
    const at = (owner: number, rent: number) =>
      run(flat(3, 40_000), { ...medicare, ongoingTaxableGrossUp: [rent, 60_000, 60_000], ...(owner > 0 ? { setWithdrawals: { ...setOf(3, {}), pretaxByPerson: [[owner, 0, 0], [0, 0, 0]] } } : {}) }, { household: both }).rows
    const over = at(90_000, 150_000)
    // $240,000 − $32,200 − $3,300 − 2 × ($6,000 − 6% × $90,000) = $203,300. $11,600 + 22% × $102,500 = $34,150.
    expect(over[0]!.taxPaid).toBeCloseTo(34_150, 4)
    expect(over[0]!.irmaaIncome).toBeCloseTo(240_000, 4)
    expect(over[2]!.premiums.irmaaSurcharge).toBeGreaterThan(0)
    expect(over[2]!.premiums.irmaaSurcharge).toBeCloseTo(at(0, 240_000)[2]!.premiums.irmaaSurcharge, 6)
    expect(at(50_000, 150_000)[2]!.premiums.irmaaSurcharge).toBe(0)
    closes(over)
  })

  it('never more than the person holds, never the other person’s, and it ends when they pass', () => {
    const r = run([50_000], { setWithdrawals: setOf(1, { spouse: 130_000 }) }).rows[0]!
    expect(r.setWithdrawals).toEqual([{ pot: 'pretax', personIndex: 1, asked: 130_000, taken: 100_000, short: 'balance' }])
    expect(r.pretaxEndByPerson![1]).toBeCloseTo(0, 6)
    expect(r.pretaxEndByPerson![0]).toBeCloseTo(227_000, 4)
    closes([r])
    const [first, second] = run([20_000, 20_000], {
      setWithdrawals: setOf(2, { owner: 30_000 }),
      householdYears: [{ filing: 'mfj', living: [elders.owner, elders.spouse!] }, { filing: 'single', living: [elders.spouse!] }] as never,
    }).rows
    expect(first!.setWithdrawals).toHaveLength(1)
    expect(second!.setWithdrawals).toBeUndefined()
  })

  it('a conversion takes only what the set withdrawal left', () => {
    const r = run([50_000], { conversions: [400_000], setWithdrawals: setOf(1, { owner: 60_000, spouse: 20_000 }) }).rows[0]!
    expect(r.conversion).toBeCloseTo(257_000, 4)
    expect(r.end.pretax).toBeCloseTo(0, 4)
    closes([r])
  })

  it('two people who both owe one, a figure on one: the row holds what a conversion could take, to the cent', () => {
    // Both 78 (divisor 22): $60,000 and $40,000 owe $2,727.27 and $1,818.18. A $30,000 figure on the first: $31,818.18 comes out.
    const both: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1948 }, spouse: { birthYear: 1948 } }
    const r = run([20_000], { initialPretaxByPerson: [60_000, 40_000], conversions: [500_000], setWithdrawals: setOf(1, { owner: 30_000 }) }, { household: both, buckets: { ...pots, pretax: 100_000 } }).rows[0]!
    expect(r.rmd).toBeCloseTo(100_000 / 22, 6)
    expect(r.setAboveRequired).toBeCloseTo(30_000 - 60_000 / 22, 6)
    expect(r.conversion).toBeCloseTo(100_000 - 30_000 - 40_000 / 22, 6)
    expect(r.start.pretax - r.rmd - r.setAboveRequired!).toBeCloseTo(r.conversion, 6)
    closes([r])
  })

  it('a market drop first: the figure is held to what the drop left', () => {
    const r = run([50_000], { stockShocks: [{ year: 0, drop: 0.5 }], setWithdrawals: setOf(1, { spouse: 90_000 }) }).rows[0]
    // 60% in stocks, down half: $100,000 is $70,000.
    expect(r!.setWithdrawals![0]).toEqual({ pot: 'pretax', personIndex: 1, asked: 90_000, taken: expect.closeTo(70_000, 4), short: 'balance' })
    expect(r!.pretaxEndByPerson![1]).toBeCloseTo(0, 4)
  })
})

describe('a year with income above its spending', () => {
  // Both 66 in 2026, a $100,000 pension, $20,000 of spending: $80,000 above it. No one owes a required withdrawal.
  const both: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1960 }, spouse: { birthYear: 1960 } }
  const at = (more: TaxYearInputs) => run([0], { ongoingTaxableGrossUp: [100_000], incomeAboveSpending: [80_000], ...more }, { household: both }).rows[0]!
  it('savings pay the tax a set withdrawal adds: income the plan counts nowhere never makes it look free', () => {
    // $100,000 − $47,500 = $52,500 taxable: $2,480 + 12% × $27,700 = $5,804. With $30,000 more, $82,500: $9,404. $3,600 more.
    const plain = at({})
    expect(plain.taxPaid).toBeCloseTo(5_804, 4)
    expect(plain.incomeLeft).toBeCloseTo(74_196, 4)
    const r = at({ setWithdrawals: setOf(1, { owner: 30_000 }) })
    expect(r.taxPaid).toBeCloseTo(9_404, 4)
    expect(r.incomeLeft).toBeCloseTo(74_196, 4)
    // His own figure pays it, and Taxable gains the rest.
    expect(r.draw).toEqual({ taxable: 0, pretax: expect.closeTo(3_600, 4), roth: 0 })
    expect(r.rmdToTaxable).toBeCloseTo(26_400, 4)
    closes([r])
  })
  it('beside a conversion, the same baseline: neither one’s tax is free', () => {
    // $30,000 and $10,000 on top: $92,500 taxable, $10,604, so $4,800 more than with neither.
    const r = at({ setWithdrawals: setOf(1, { owner: 30_000 }), conversions: [10_000] })
    expect(r.incomeLeft).toBeCloseTo(74_196, 4)
    expect(r.draw.pretax).toBeCloseTo(4_800, 4)
    closes([r])
  })
})

describe('a conversion that fills to the marketplace limit', () => {
  // Both 62 and on marketplace cover. The limit for two in 2026 is $84,600 (400% of $21,150).
  const both: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1964 }, spouse: { birthYear: 1964 } }
  const at = (policy: DrawdownPolicy, owner: number, more: TaxYearInputs = {}, taxable = 0) =>
    run([50_000], {
      conversions: [{ line: MARKETPLACE_LIMIT_LINE }], healthcareEnabled: true, enrolledPremium: [24_000], slcsp: [24_000], irmaaMagiSeed: [60_000, 60_000],
      ...(owner + taxable > 0 ? { setWithdrawals: setOf(1, { owner, taxable }) } : {}), ...more,
    }, { household: both, policy, buckets: { ...pots, taxable: 60_000 } }).rows[0]!
  it('settles in every order, a dollar set is a dollar less converted, and the year stays at the limit', () => {
    for (const policy of ['custom', 'taxable-first', 'bracket-fill'] as const) {
      const [none, set] = [at(policy, 0), at(policy, 30_000, { initialTaxableBasis: 30_000 }, 5_000)]
      for (const r of [none, set]) {
        expect(r.acaIncome!, policy).toBeLessThanOrEqual(84_600)
        expect(r.acaIncome!, policy).toBeGreaterThan(84_590)
      }
      expect(set.conversion + 30_000, policy).toBeLessThanOrEqual(84_600)
      closes([none, set])
    }
    expect(at('custom', 30_000).conversion).toBeCloseTo(at('custom', 0).conversion - 30_000, -1)
  })
})

describe('from Taxable and Roth', () => {
  it('nothing where the required withdrawal already covers the year', () => {
    const r = run([8_000], { setWithdrawals: setOf(1, { roth: 5_000, taxable: 5_000 }) }, { order: ['pretax', 'taxable', 'roth'] }).rows[0]!
    expect(r.draw).toEqual({ taxable: 0, pretax: 8_000, roth: 0 })
    expect(r.setWithdrawals!.map((x) => x.short)).toEqual(['need', 'need'])
  })

  it('at most what the year needs, before the order, and the order pays the rest', () => {
    // No income tax: the required $10,000 sits under the standard deduction. The order alone would take all $50,000 from Roth.
    const r = run([50_000], { setWithdrawals: setOf(1, { taxable: 30_000 }) }).rows[0]!
    expect(r.draw).toEqual({ taxable: 30_000, pretax: 0, roth: 20_000 })
    const both = run([50_000], { setWithdrawals: setOf(1, { taxable: 30_000, roth: 45_000 }) }, { order: ['pretax', 'taxable', 'roth'] }).rows[0]!
    // The required $10,000 comes out anyway, so the year needs $40,000 past it: $30,000 and then $10,000 of the Roth figure.
    expect(both.draw).toEqual({ taxable: 30_000, pretax: 10_000, roth: 10_000 })
    expect(both.setWithdrawals).toEqual([
      { pot: 'taxable', asked: 30_000, taken: 30_000 },
      { pot: 'roth', asked: 45_000, taken: 10_000, short: 'need' },
    ])
    const most = run([150_000], { setWithdrawals: setOf(1, { taxable: 120_000 }) }).rows[0]!
    expect(most.setWithdrawals![0]).toMatchObject({ taken: 100_000, short: 'balance' })
    closes([r, both, most])
  })

  it('a Roth figure takes nothing while the 59½ hold keeps the Roth money shut', () => {
    const young: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1964 }, spouse: { birthYear: 1970 } }
    const r = run([30_000], { retirementHold: { rothOwners: [true, true] } as never, setWithdrawals: setOf(1, { roth: 10_000 }) }, { household: young }).rows[0]!
    expect(r.setWithdrawals).toEqual([{ pot: 'roth', asked: 10_000, taken: 0, short: 'age' }])
    expect(r.draw.roth).toBe(0)
  })
})

describe('allocateYearDraw', () => {
  it('draws the same total as the order alone, for any figures, orders and ceilings', () => {
    const b = { taxable: 40, pretax: 70, roth: 25 }
    for (const policy of ['taxable-first', 'pre-tax-first', 'proportional', 'bracket-fill'] as const)
      for (const need of [-5, 0, 10, 60, 135, 400])
        for (const ceiling of [0, 30, Infinity])
          for (const first of [{ pretax: 0, taxable: 0, roth: 0, forcedPretax: 0 }, { pretax: 20, taxable: 5, roth: 9, forcedPretax: 25 }, { pretax: 500, taxable: 500, roth: 500, forcedPretax: 500 }]) {
            const got = allocateYearDraw(b, need, policy, ceiling, undefined, first)
            const plain = allocateWithdrawal(b, need, policy, ceiling)
            expect(got.taxable + got.pretax + got.roth).toBeCloseTo(plain.taxable + plain.pretax + plain.roth, 9)
            for (const k of ['taxable', 'pretax', 'roth'] as const) expect(got[k]).toBeLessThanOrEqual(b[k] + 1e-9)
            if (first.pretax === 0) expect(got).toEqual(plain)
          }
  })
  it('the bracket-fill ceiling is on the whole pre-tax draw', () => {
    expect(allocateYearDraw({ taxable: 100, pretax: 100, roth: 0 }, 80, 'bracket-fill', 30, undefined, { pretax: 20, taxable: 0, roth: 0, forcedPretax: 20 })).toEqual({ taxable: 50, pretax: 30, roth: 0 })
  })
})

it('refuses what cannot be read', () => {
  const plan = { years: 2, people: 2, taxOn: true, pretaxByPerson: true, ageAt: (i: number, t: number) => [59, 70][i]! + t }
  const ok = { pretaxByPerson: [[0, 5], [5, 5]], taxable: [0, 0], roth: [0, 0] }
  expect(setWithdrawalsRefusal(ok, plan)).toBeNull()
  expect(setWithdrawalsRefusal({ ...ok, pretaxByPerson: [[5, 5], [5, 5]] }, plan)).toMatch(/turns 60/)
  expect(setWithdrawalsRefusal({ pretaxByPerson: [[0, 0], [0, 0]], taxable: [0, 0], roth: [0, 0] }, plan)).toMatch(/one OFF shape/)
  expect(setWithdrawalsRefusal({ ...ok, roth: [0] }, plan)).toMatch(/one figure a year/)
  expect(setWithdrawalsRefusal({ ...ok, taxable: [0, Number.NaN] }, plan)).toMatch(/finite/)
  expect(setWithdrawalsRefusal({ ...ok, pretaxByPerson: [[0, 0]] }, plan)).toMatch(/a person/)
  expect(setWithdrawalsRefusal(ok, { ...plan, taxOn: false })).toMatch(/tax on/)
  expect(setWithdrawalsRefusal(ok, { ...plan, pretaxByPerson: false })).toMatch(/split/)
})
