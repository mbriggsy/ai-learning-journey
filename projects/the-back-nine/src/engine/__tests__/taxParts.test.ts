/**
 * The year's tax by kind (`LedgerTaxParts`, tax by year). Two claims: the parts add up to the tax the run charged, in
 * every kind of year; and each part is the form's own figure, worked here from IRS worksheets and the printed 2026
 * tables, never from the engine's formula (DND 012).
 */
import { describe, expect, it } from 'vitest'
import type { LedgerYearRow, RetirementState, SimulationParams } from '@shared/model'
import { simulate, steadyFuture } from '@engine/simulate'
import { priceShiftFor } from '@engine/priceIndex'
import { capitalGainsBandsFor, federalTaxParts, ordinaryPlusCapitalGainsTax } from '@engine/taxCore'
import { capitalGainsBreakpoints, capitalGainsBreakpoints2027 } from '@engine/constants'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

type Seed = keyof typeof DEV_SEEDS

const rows = (params: SimulationParams): readonly LedgerYearRow[] => {
  const one = { ...params, paths: 1 }
  const out = simulate(one, 11, { namedFuture: steadyFuture(one), ledgerRows: true })
  if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
  return out.distribution.ledgerRows!
}
const spine = (key: Seed): SimulationParams => buildSpineParams(DEV_SEEDS[key])!
const dated = (key: Seed, offset: number): SimulationParams => buildCandidateParams(buildDateInput(DEV_SEEDS[key])!, offset, 1)

const incomeTax = (r: LedgerYearRow): number => {
  const p = r.taxParts!
  return p.ordinaryTax + p.gainsTax + p.surtax + p.stateTax + p.unknownKindTax
}
const charged = (r: LedgerYearRow): number => r.taxPaid + (r.workingYear?.taxOnOutsideIncome ?? 0)

/** Every row's parts add up to what the run charged, and its income lines add up to its AGI and its taxable income. A loss
 *  carried over takes its part off the income and off no line of it, so it is the one signed term; the AGI it leaves is the
 *  one part that can be under $0. */
const addsUp = (all: readonly LedgerYearRow[]): void => {
  expect(all.length).toBeGreaterThan(0)
  for (const r of all) {
    const p = r.taxParts!
    expect(incomeTax(r), `tax t=${r.t}`).toBeCloseTo(charged(r), 1)
    expect(Math.abs(incomeTax(r) - charged(r)), `tax to the cent t=${r.t}`).toBeLessThan(0.0101)
    const pay = r.payTaxableByPerson.reduce((a, b) => a + b, 0)
    const other = r.otherIncomeByPerson.reduce((a, b) => a + b.taxable, 0)
    expect(pay + other + p.enteredInvestment + p.pretaxTaxed + r.conversion + p.inheritedTaxed + p.interest + p.gain + p.socialSecurityTaxed - (p.capitalLoss?.other ?? 0), `AGI t=${r.t}`).toBeCloseTo(p.agi, 2)
    expect(Math.max(0, p.agi - p.deduction), `taxable t=${r.t}`).toBeCloseTo(p.ordinaryTaxable + p.gainTaxable, 2)
    // Two readers of one figure, held together: `federalTaxParts` and `ordinaryTaxableIncome`. The hand-worked cases below
    // are what prove the figure.
    expect(p.ordinaryTaxable, `bracket income t=${r.t}`).toBeCloseTo(r.bracketIncome, 2)
    const { capitalLoss, agi, ...parts } = p
    for (const [k, v] of Object.entries({ ...parts, ...capitalLoss, ...(capitalLoss === undefined ? { agi } : {}) })) expect(v, `${k} t=${r.t}`).toBeGreaterThanOrEqual(0)
  }
}

describe('the parts add up to the tax charged', () => {
  it.each<[Seed, (all: readonly LedgerYearRow[]) => boolean]>([
    ['retired', (a) => a.some((r) => r.filing === 'single' && r.taxParts!.ordinaryTax > 0)],
    ['health', (a) => a.some((r) => r.premiums.acaNet > 0 && r.conversion > 0) && a.some((r) => r.taxParts!.qualifiedDividends > 0)],
    ['healthnc', (a) => a.some((r) => r.taxParts!.stateTax > 0)],
    // Pennsylvania taxes no withdrawal this couple makes, so its tax here is on their yield alone.
    ['pa', (a) => a.some((r) => r.taxParts!.stateTax > 0)],
    ['homesale', (a) => a.some((r) => (r.homeSaleTaxedGain ?? 0) > 0 && r.taxParts!.surtax > 0 && r.taxParts!.gainsTax > 0)],
    ['inherited', (a) => a.some((r) => r.taxParts!.inheritedTaxed > 0)],
    ['failing', (a) => a.at(-1)!.ranOut],
  ])('%s: nobody works', (key, witness) => {
    const all = rows(spine(key))
    addsUp(all)
    expect(witness(all), 'the case the seed is here for').toBe(true)
  })

  it.each<[Seed]>([['dip'], ['datenc'], ['tablewidest'], ['datesavedtypedpension']])('%s: while someone works, the whole household’s tax', (key) => {
    const all = rows(dated(key, 4))
    addsUp(all.filter((r) => r.taxParts !== undefined))
    const working = all.filter((r) => r.workingYear !== undefined)
    expect(working.length).toBeGreaterThan(0)
    expect(working.every((r) => r.taxParts !== undefined && charged(r) > r.taxPaid)).toBe(true)
  })

  it('the Additional Medicare Tax (Form 8959): 0.9% of a joint couple’s pay over $250,000, inside the payroll tax', () => {
    const first = rows(dated('tablewidest', 4))[0]!
    // $262,000 and $188,000 of pay, $200,000 over the joint line in 2026.
    expect(first.payByPerson).toEqual([262_000, 188_000])
    expect(first.taxParts!.additionalMedicare).toBeCloseTo(1_800, 6)
    expect(first.workingYear!.payrollTax).toBeGreaterThan(first.taxParts!.additionalMedicare)
    expect(rows(spine('retired'))[0]!.taxParts!.additionalMedicare).toBe(0)
  })

  it('a loss carried over, used up over the years: off the gains, then $3,000 of other income, and the parts still add up', () => {
    const p = spine('healthnc')
    const all = rows({ ...p, overlay: { ...p.overlay!, capitalLossCarryover: 40_000 } })
    addsUp(all)
    const used = all.filter((r) => r.taxParts!.capitalLoss !== undefined)
    expect(used.length, 'more than one year holds some of it').toBeGreaterThan(1)
    expect(used.some((r) => r.taxParts!.capitalLoss!.gains > 0), 'some of it comes off gains').toBe(true)
    expect(used[0]!.taxParts!.capitalLoss!.other, 'the first year, before prices move the limit').toBeCloseTo(3_000, 6)
    // The last dollars run out, and every later year carries no such part.
    expect(used.at(-1)!.taxParts!.capitalLoss!.left).toBeCloseTo(0, 6)
    expect(all.at(-1)!.taxParts).not.toHaveProperty('capitalLoss')
  })

  it('early withdrawals in Pennsylvania: the state taxes a pre-tax draw before 59½, and the parts still add up', () => {
    const p = spine('health')
    const all = rows({ ...p, overlay: { ...p.overlay!, retirementState: 'PA' } })
    addsUp(all)
    expect(all.some((r) => r.taxParts!.stateTax > 1_000)).toBe(true)
  })

  it('a working year that runs out: the whole tax on pay stays, and only the savings there were are drawn', () => {
    const p = dated('datenc', 4)
    const accumulation = p.overlay!.accumulation!
    const all = rows({ ...p, overlay: { ...p.overlay!, accumulation: { ...accumulation, workingYearCostReal: 5_000_000 } } })
    const last = all.at(-1)!
    expect([last.ranOut, last.workingYear !== undefined]).toEqual([true, true])
    addsUp(all)
    expect(last.workingYear!.taxOnOutsideIncome).toBeGreaterThan(1_000)
    expect(last.taxParts!.pretaxTaxed).toBeLessThanOrEqual(last.start.pretax)
  })

  // The steady market: a stock drop that leaves an account below its own required withdrawal is the known exception.
  it.each<[string, SimulationParams]>([['surplus', spine('surplus')], ['healthgap', spine('healthgap')]])('%s, a couple of different ages: the taxed pre-tax money is what the year drew and what only moved, in every year', (key, params) => {
    const all = rows(params)
    for (const r of all) expect(r.taxParts!.pretaxTaxed, `t=${r.t}`).toBeCloseTo(r.draw.pretax + r.rmdToTaxable, 2)
    if (key !== 'surplus') return
    // The case it is here for: one of them past the required age, the other not yet, and money that only moved.
    const [first, second] = DEV_SEEDS.surplus.people
    const at2035 = 2035 - DEV_SEEDS.surplus.startCalendarYear
    // Required withdrawals start at 75 for anyone born in 1960 or later (SECURE 2.0 section 107), at 73 before that.
    const started = (p: typeof first): boolean => p!.currentAge! + at2035 >= (p!.birthYear! >= 1960 ? 75 : 73)
    expect([started(first), started(second)].filter(Boolean)).toHaveLength(1)
    expect(all.find((r) => r.t === at2035)!.rmdToTaxable).toBeGreaterThan(50_000)
  })

  it('higher taxes: every part takes the stress copy’s multiple', () => {
    const base = spine('healthnc')
    addsUp(rows({ ...base, taxRateFactor: 1.2 }))
  })
})

describe('a working year with investment income of no known kind', () => {
  // `dip` earns $110,000 between two people and converts $34,000 in 2030 to 2033. The $20,000 below is entered as one figure.
  const withInvestment = (each: readonly number[], state?: RetirementState): SimulationParams => {
    const p = dated('dip', 8)
    const overlay = p.overlay!
    return { ...p, overlay: { ...overlay, ...(state !== undefined ? { retirementState: state } : {}), accumulation: { ...overlay.accumulation!, workingYearInvestmentByPerson: each } } }
  }

  it.each<[RetirementState | undefined]>([[undefined], ['NC'], ['PA']])('state %s: the parts still add up, and the extra charge has its own part', (state) => {
    const all = rows(withInvestment([20_000, 0], state))
    addsUp(all)
    const working = all.filter((r) => r.workingYear !== undefined)
    expect(working[0]!.taxParts!.enteredInvestment).toBe(20_000)
    expect(working.some((r) => r.conversion > 0 && r.taxParts!.unknownKindTax > 100), 'a conversion year where the two readings part').toBe(true)
    expect(working.some((r) => r.taxParts!.unknownKindTax < 0.01), 'and a year where they agree').toBe(true)
    if (state !== undefined) expect(working[0]!.taxParts!.stateTax).toBeGreaterThan(400)
  })

  it('with none entered the extra part is 0 in every year', () => {
    for (const r of rows(withInvestment([0, 0]))) expect(r.taxParts!.unknownKindTax).toBe(0)
  })

  it('a working year with no priced cost carries no parts: nothing charged the tax on that pay', () => {
    const p = withInvestment([0, 0])
    const { workingYearCostReal: _w, employerHsaByPerson: _h, workingYearLeftOverSavedReal: _s, ...accumulation } = p.overlay!.accumulation! as unknown as Record<string, unknown>
    const all = rows({ ...p, overlay: { ...p.overlay!, accumulation: accumulation as never } })
    expect(all[0]!.payByPerson.some((x) => x > 0)).toBe(true)
    expect(all[0]).not.toHaveProperty('taxParts')
    expect(all.at(-1)).toHaveProperty('taxParts')
  })
})

describe('each part, worked by hand from the 2026 tables (Rev. Proc. 2025-32) and the forms', () => {
  it('a joint return under 65: $45,500 of ordinary income and a $100,000 gain', () => {
    const p = federalTaxParts(45_500, 100_000, 100_000, 'mfj', 0, 2026, 0, undefined, undefined)
    // $45,500 less the $32,200 deduction is $13,300, all in the 10% bracket.
    expect(p.ordinaryTaxable).toBeCloseTo(13_300, 6)
    expect(p.ordinaryTax).toBeCloseTo(1_330, 6)
    // Qualified Dividends and Capital Gain Tax Worksheet: 0% up to $98,900 of taxable income takes $85,600 of the gain;
    // the other $14,400 is taxed at 15%.
    expect(p.gainTaxable).toBeCloseTo(100_000, 6)
    expect(p.gainsTax).toBeCloseTo(2_160, 6)
    expect(p.surtax).toBe(0) // $145,500 is under Form 8960's $250,000
  })

  it('a single return at the top: $600,000 of ordinary income, a $100,000 gain, the surtax', () => {
    const p = federalTaxParts(600_000, 100_000, 100_000, 'single', 0, 2026, 0, undefined, undefined)
    expect(p.ordinaryTaxable).toBeCloseTo(583_900, 6) // less $16,100
    // Table 3: $1,240 + $4,560 + $12,166 + $23,058 + $17,424, then 35% of the $327,675 over $256,225.
    expect(p.ordinaryTax).toBeCloseTo(173_134.25, 6)
    expect(p.gainsTax).toBeCloseTo(20_000, 6) // the gain sits wholly over the 15% rate’s top
    expect(p.surtax).toBeCloseTo(3_800, 6) // Form 8960: 3.8% of $100,000, the smaller of it and $500,000
  })

  it('a joint return, both 65: the senior bonus is its own figure (Schedule 1-A, Part V)', () => {
    const p = federalTaxParts(200_000, 0, 0, 'mfj', 2, 2026, 0, undefined, undefined)
    // Each $6,000 less 6% of the $50,000 over $150,000 leaves $3,000.
    expect(p.seniorBonus).toBeCloseTo(6_000, 6)
    expect(p.deduction).toBeCloseTo(32_200 + 2 * 1_650 + 6_000, 6)
    expect(federalTaxParts(200_000, 0, 0, 'mfj', 2, 2029, 0, undefined, undefined).seniorBonus).toBe(0) // the bonus ends after 2028
  })

  it('ordinary income under the deduction: what is left of it shelters the gain first', () => {
    const p = federalTaxParts(20_000, 150_000, 150_000, 'mfj', 0, 2026, 0, undefined, undefined)
    expect(p.ordinaryTaxable).toBe(0)
    expect(p.gainTaxable).toBeCloseTo(150_000 - 12_200, 6)
    expect(p.gainsTax).toBeCloseTo(0.15 * (137_800 - 98_900), 6)
  })

  it('the three taxes are the sum the simulation charges, stressed and not, for a plan built in 2026 and one built in 2030', () => {
    for (const filing of ['mfj', 'single'] as const)
      for (const ordinary of [0, 30_000, 180_000, 900_000])
        for (const gain of [0, 60_000, 700_000])
          for (const factor of [undefined, 1.2])
            for (const frame of [priceShiftFor(undefined, 2026, undefined), priceShiftFor(undefined, 2030, undefined)]) {
              const p = federalTaxParts(ordinary, gain, gain + 5_000, filing, 1, 2034, frame, undefined, factor)
              expect(p.ordinaryTax + p.gainsTax + p.surtax).toBeCloseTo(ordinaryPlusCapitalGainsTax(ordinary, gain, gain + 5_000, filing, 1, 2034, frame, undefined, factor), 6)
            }
  })

  it('the gain lines: the 2026 table’s figures, then the 2027 table’s in 2026 dollars, a little lower each year after 2027', () => {
    const tops = (filing: 'mfj' | 'single', year: number) => capitalGainsBandsFor(filing, year, 0).map((b) => b.upTo)
    const { mfj, single } = capitalGainsBreakpoints.value
    expect(capitalGainsBandsFor('mfj', 2026, 0)).toEqual([{ rate: 0, upTo: mfj.zeroRateUpTo }, { rate: 0.15, upTo: mfj.fifteenRateUpTo }, { rate: 0.2, upTo: null }])
    expect(tops('single', 2026)).toEqual([single.zeroRateUpTo, single.fifteenRateUpTo, null])
    // 2027's printed lines come back one year of prices (2.41%): $102,100 is $99,697.30 in 2026 dollars, over 2026's
    // $98,900. The chained index then gives up 0.28% a year (CBO, February 2026): in 2036 it is $97,212.88.
    const printed2027 = capitalGainsBreakpoints2027.value.mfj
    const in2036 = 0.9972 ** 9 / 1.0241
    expect(tops('mfj', 2027)[0]).toBeCloseTo(99_697.3, 2)
    expect(tops('mfj', 2036)[0]).toBeCloseTo(97_212.88, 2)
    expect(tops('mfj', 2036)[0]).toBeCloseTo(printed2027.zeroRateUpTo * in2036, 6)
    expect(tops('mfj', 2036)[1]).toBeCloseTo(printed2027.fifteenRateUpTo * in2036, 6)
  })
})
