/**
 * The one of a couple who is left, planning on (`SimulationParams.lateSpouse`): a run of one person with the other's Social
 * Security record beside it.
 *
 * THE FIGURES are worked by hand in each comment from the law, never from the engine (DND 012): 42 U.S.C. §§402, 403, 415
 * and 1395r(i), 20 CFR 404 and 418, 26 U.S.C. §§86 and 121, Rev. Proc. 2025-32, SSA's and CMS's 2026 notices, IRS Pub. 590-B.
 * THE TAIL holds a one-person run to the later years of the couple's own run, which has priced a first death all along.
 */
import { describe, it, expect } from 'vitest'
import { cashTermsForYear, homeSaleCommittedGainAllLiving, personOffsetsFor, simulate, validateParams, type SimOutput } from '@engine/simulate'
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import { earningsTestSchedule, type EarningsTestSchedule } from '@engine/earningsTest'
import { committedIncomeForYear } from '@engine/solver/solveAnchor'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { consumedConstantEntries } from '@engine/validation/consumedConstants'
import { buildCandidateParams } from '@engine/dateSearch'
import { workingYearLedger } from '@engine/workingYearLedger'
import type { PretaxPremiumTerms } from '@engine/pretaxPremium'
import { cumulativePriceIndex, priceShiftFor } from '@engine/priceIndex'
import { survivalToYear } from '@engine/longevity'
import { validationMarket } from '@engine/reference/methodology'
import type { LateSpouseParams, LedgerYearRow, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

const START = 2026
const H = 30
const month = (x: number): number => Math.round((x / 12) * 100) / 100

const left = (over: Partial<PersonInputs> = {}): PersonInputs => {
  const currentAge = over.currentAge ?? 70
  return { sex: 'female', currentAge, birthYear: START - currentAge, retirementAge: Math.min(60, currentAge), earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70, ...over }
}
/** $2,400 a month at full retirement age, born 1960 (67), started at 62, passed the year before the plan. */
const LATE: LateSpouseParams = { pia: 28_800, startedAge: 62, birthYear: 1960, passedYear: 2025 }
const { startedAge: _sixtyTwo, ...NEVER_STARTED } = LATE

const overlayOf = (over: Partial<OverlayParams> = {}): OverlayParams => ({
  taxEnabled: true,
  rmdEnabled: true,
  startCalendarYear: START,
  buckets: { taxable: 0, pretax: 800_000, roth: 0 },
  pretaxByPerson: [800_000],
  filing: 'single',
  ...over,
})
const planOf = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 800_000,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [left()],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'pre-tax-first',
  market: validationMarket.value,
  paths: 1,
  maxHorizonYears: H,
  longevityMode: 'sampled',
  lateSpouse: LATE,
  overlay: overlayOf(),
  ...over,
})
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}
/** One steady future in which person i is first gone in year `deaths[i]`. */
const run = (p: SimulationParams, deaths: readonly number[]) => {
  const zeros = new Array<number>(p.maxHorizonYears).fill(0)
  return dist(simulate(p, 7, { namedFuture: { stockZ: zeros, bondZ: zeros, longevityU: p.people.map((x, i) => survivalToYear(x, deaths[i]!)) }, ledgerRows: true }))
}
const rowsOf = (p: SimulationParams): readonly LedgerYearRow[] => run(p, [H]).ledgerRows!
const pairOf = (p: SimulationParams) => withLateSpouse(p, { people: p.people, offsets: personOffsetsFor(p.people).offsets, deathOffsets: [p.maxHorizonYears] })
/** The year's Social Security, nothing held back, a month. */
const monthly = (late: LateSpouseParams, t: number, who: PersonInputs): number => month(lateSpouseYear(t, pairOf(planOf({ people: [who], lateSpouse: late }))).paid)

describe('the survivor benefit, by hand', () => {
  // The one left is born in 1962 or later where the case says 67: survivor full retirement age, 84 months past 60.
  const at = (currentAge: number) => left({ currentAge, birthYear: START - currentAge })

  it('a record started at 62: $1,716 from 60, $1,911.40 from 62, and the limit of $1,980 from 67', () => {
    // At 60 the cut is 28.5% of $2,400 = $684. At 62 it is $684 × 60/84 = $488.57, raised to $488.60. The limit is the larger
    // of 82.5% of $2,400 = $1,980 and their own $1,680, so 67 pays $1,980.
    expect(monthly(LATE, 0, at(60))).toBe(1716)
    expect(monthly({ ...LATE, survivorStartAge: 62 }, 2, at(60))).toBe(1911.4)
    expect(monthly({ ...LATE, survivorStartAge: 67 }, 7, at(60))).toBe(1980)
  })

  it('passed at 58 and never started: no limit, so $1,716 from 60 and the whole $2,400 from 67', () => {
    const late = { ...NEVER_STARTED, birthYear: 1967 }
    expect(monthly(late, 0, at(60))).toBe(1716)
    expect(monthly({ ...late, survivorStartAge: 67 }, 7, at(60))).toBe(2400)
  })

  it('passed at 69 and never started: the credits up to the whole age reached by that January', () => {
    // Born 1957 (full age 66 and 6 months), 68 by January 2026: 18 months at 2/3 of 1% = 12%, $2,688. Passed in the plan's first
    // year, so it is paid from the next.
    const late = { ...NEVER_STARTED, birthYear: 1957, passedYear: 2026 }
    expect(monthly(late, 1, at(70))).toBe(2688)
    // Born 1950 (full age 66), passed at 75: the credits stop at 70, 48 months at 2/3 of 1% = 32%, $3,168.
    expect(monthly({ ...late, birthYear: 1950, passedYear: 2025 }, 0, at(70))).toBe(3168)
  })

  it('a named start pays nothing on their record before it, and its cut never moves after', () => {
    const late = { ...LATE, survivorStartAge: 63 }
    expect([0, 1, 2, 3, 20].map((t) => monthly(late, t, at(60)))).toEqual([0, 0, 0, 1980, 1980])
    const never = { ...NEVER_STARTED, survivorStartAge: 63 }
    // 48 months early: $684 × 48/84 = $390.86, raised to $390.90.
    expect([2, 3, 10].map((t) => monthly(never, t, at(60)))).toEqual([0, 2009.1, 2009.1])
  })

  it('the one left at 58 waits for 60, and the cut is the one at 60', () => {
    expect([0, 1, 2, 9].map((t) => monthly(LATE, t, at(58)))).toEqual([0, 0, 1716, 1716])
  })

  it('left blank, it starts the first year alone, whatever the plan’s own first year', () => {
    // Passed in 2023 at the end of a year they turned 60 in; 61 in the first year alone, 72 months early: $684 × 72/84 = $586.29,
    // raised to $586.30.
    const late = { ...NEVER_STARTED, passedYear: 2023 }
    expect(monthly(late, 0, at(63))).toBe(1813.7)
    expect(monthly({ ...late, survivorStartAge: 61 }, 0, at(63))).toBe(1813.7)
  })

  it('their own benefit is paid where it is the larger one', () => {
    // $3,000 a month at 67 of their own: $2,100 at 62 beats $1,716; before 62 the survivor benefit is all there is.
    const own = left({ currentAge: 60, birthYear: 1966, pia: 36_000, socialSecurityClaimAge: 62 })
    expect([0, 1, 2, 5].map((t) => monthly(LATE, t, own))).toEqual([1716, 1716, 2100, 2100])
  })

  it('a passing in the plan’s own first year pays nothing on their record that year', () => {
    const own = left({ currentAge: 66, birthYear: 1960, pia: 12_000, socialSecurityClaimAge: 66 })
    const late = { ...NEVER_STARTED, passedYear: 2026 }
    // Their own $1,000 at 66 is 12 months early: 12 × 5/9 of 1% = 6.67% off, $933.30.
    expect(monthly(late, 0, own)).toBe(933.3)
    expect(monthly(late, 1, own)).toBe(2400)
    expect(monthly({ ...late, survivorStartAge: 66 }, 0, own)).toBe(933.3)
  })

  it('with a birth month in, a named start comes at the birthday, a check later', () => {
    // Turning 67 in June 2026: owed from June, so July to December's six checks of $2,400, then twelve.
    const june = left({ currentAge: 67, birthYear: 1959, birthMonth: 6 })
    const late = { ...NEVER_STARTED, survivorStartAge: 67 }
    expect([0, 1].map((t) => lateSpouseYear(t, pairOf(planOf({ people: [june], lateSpouse: late }))).paid)).toEqual([6 * 2400, 12 * 2400])
  })

  it('a named start after their own benefit’s: that year opens on their own', () => {
    // Born June 1962, $1,000 a month at 67 of their own, claimed at 62 and a month: 59 months early, 20% + 23 × 5/12 of 1% off,
    // $704.10. Turning 67 in 2029: six checks of it, then six of $2,400.
    const own = left({ currentAge: 64, birthYear: 1962, birthMonth: 6, pia: 12_000, socialSecurityClaimAge: 62 })
    const paid = (late: LateSpouseParams) => [2, 3, 4].map((t) => lateSpouseYear(t, pairOf(planOf({ people: [own], lateSpouse: late }))).paid)
    expect(paid({ ...NEVER_STARTED, survivorStartAge: 67 })).toEqual([8_449.2, 18_624.6, 28_800])
    // Their own the larger one: the named start changes nothing.
    expect(paid({ ...NEVER_STARTED, pia: 6_000, survivorStartAge: 67 })).toEqual([8_449.2, 8_449.2, 8_449.2])
  })
})

describe('the year’s tax, Medicare, withdrawals and home sale, by hand (2026)', () => {
  it('one person’s federal tax: $40,000 from an IRA and $30,000 of survivor benefit is $4,336', () => {
    // §86 single: 85% × (55,000 − 34,000) + 4,500 = 22,350 taxable. Income 62,350, less 16,100 + 2,050 + 6,000 = 38,200.
    // 10% × 12,400 + 12% × 25,800 = 4,336. Spending 70,000 − 4,336 leaves a draw of exactly 40,000.
    const [row] = rowsOf(planOf({ people: [left({ currentAge: 72, birthYear: 1954 })], annualSpendingReal: 65_664, lateSpouse: { ...LATE, pia: 30_000, startedAge: 66, birthYear: 1950, passedYear: 2020 } }))
    expect(row!.socialSecurity).toBe(30_000)
    expect(row!.draw.pretax).toBeCloseTo(40_000, 1)
    expect(row!.taxPaid).toBeCloseTo(4_336, 1)
    expect(row!.filing).toBe('single')
  })

  const health = (seed: readonly number[]) =>
    overlayOf({ healthcareEnabled: true, slcsp: [], enrolledPremium: [], irmaaMagiSeed: seed })
  const surcharges = (passedYear: number, seed: readonly number[]) =>
    rowsOf(planOf({ lateSpouse: { ...LATE, birthYear: 1950, passedYear }, overlay: health(seed) })).slice(0, 2).map((r) => Math.round(r.premiums.irmaaSurcharge * 100) / 100)

  it('Medicare reads a year before the plan on the return filed for it', () => {
    // $150,000 is under the couple's first line ($218,000). For one person it is over $137,000: ($202.90 + $37.50) × 12.
    const both = [150_000, 150_000]
    expect(surcharges(2025, both)[0]).toBe(0)
    expect(surcharges(2024, both)[0]).toBe(0) // 2024's own return, filed jointly
    expect(surcharges(2023, both)[0]).toBe(2_884.8)
    // The second year's bill reads 2025's return: joint only for a passing in 2025 or later.
    expect(surcharges(2025, both)[1]).toBe(0)
    expect(surcharges(2024, both)[1]).toBeGreaterThan(2_500)
  })

  it('either side of one person’s first Medicare line', () => {
    // The line is $109,000. A dollar under it pays none, and a dollar over pays ($81.20 + $14.50) × 12.
    expect(surcharges(2020, [108_999, 0])[0]).toBe(0)
    expect(surcharges(2020, [109_001, 0])[0]).toBe(1_148.4)
  })

  it('one required withdrawal on both accounts together, by the living one’s age', () => {
    // Age 75, Uniform Lifetime Table 24.6: 800,000 ÷ 24.6.
    const [row] = rowsOf(planOf({ people: [left({ currentAge: 75, birthYear: 1951 })] }))
    expect(row!.rmd).toBeCloseTo(32_520.33, 2)
  })

  it('a home sold by the year after the passing leaves out $500,000, and later $250,000', () => {
    // A $600,000 gain: $100,000 taxed at the couple's figure, $350,000 at one person's.
    const taxed = (passedYear: number, saleYear: number): number => {
      const sale = { year: saleYear, cashReal: 900_000, homeSale: { soldForReal: 900_000, paidDollars: 300_000, deflator: 1, excludable: true } }
      const p = planOf({ lateSpouse: { ...LATE, passedYear }, overlay: overlayOf({ oneTimeInflows: [sale] }) })
      const row = rowsOf(p)[saleYear - START]!
      expect(homeSaleCommittedGainAllLiving(p, saleYear - START)).toBe(row.homeSaleTaxedGain)
      return row.homeSaleTaxedGain!
    }
    expect([taxed(2026, 2026), taxed(2026, 2027), taxed(2026, 2028)]).toEqual([100_000, 100_000, 350_000])
    expect([taxed(2025, 2026), taxed(2025, 2027), taxed(2024, 2026)]).toEqual([100_000, 350_000, 350_000])
  })
})

/** The schedule a one-person run builds. */
const testOf = (p: SimulationParams, pretaxPremium?: PretaxPremiumTerms): EarningsTestSchedule => {
  const { offsets, higherClaimOffset } = personOffsetsFor(p.people)
  return earningsTestSchedule(
    withLateSpouse(p, { people: p.people, offsets, deathOffsets: [p.maxHorizonYears], higherClaimOffset, horizonYears: 12, priceShift: 0, startCalendarYear: START, pretaxPremium }),
  )
}

describe('the pay test', () => {
  const worker = (over: Partial<PersonInputs> = {}) => left({ currentAge: 61, birthYear: 1965, retirementAge: 65, earnedIncomeReal: 60_000, ...over })

  it('at 61 with $60,000 of pay in 2026: $17,760 of the $20,592 is held back', () => {
    // (60,000 − 24,480) ÷ 2 = 17,760. Passed in 2024, at 59: the benefit began at 60, in 2025.
    const s = testOf(planOf({ people: [worker()], lateSpouse: { ...LATE, passedYear: 2024 } }))
    if (!s.tested) throw new Error('[test] the pay test never ran')
    expect([s.withheld[0], s.paid[0]]).toEqual([17_760, 2_832])
  })

  it('a premium taken from pay before tax is out of the test whole: the passing is behind the plan, so no year shrinks it', () => {
    // $6,000 of premiums: (60,000 − 6,000 − 24,480) ÷ 2 = 14,760 held back, and 20,592 − 14,760 = 5,832 paid. A couple's year after a
    // death charges three quarters of the working year's cost, the premium with it; one person's cost was never a couple's.
    const premium = { byPerson: [Array.from({ length: 12 }, () => 6_000)], survivorShare: 0.75, wholeFrom: Infinity }
    const s = testOf(planOf({ people: [worker()], lateSpouse: { ...LATE, passedYear: 2024 } }), premium)
    if (!s.tested) throw new Error('[test] the pay test never ran')
    expect([s.withheld[0], s.paid[0]]).toEqual([14_760, 5_832])
  })

  it('at 58 nothing is owed and nothing is held until 60', () => {
    const s = testOf(planOf({ people: [worker({ currentAge: 58, birthYear: 1968 })] }))
    if (!s.tested) throw new Error('[test] the pay test never ran')
    expect([...s.paid.slice(0, 2), ...s.withheld.slice(0, 2)]).toEqual([0, 0, 0, 0])
    expect(s.withheld[2]).toBeGreaterThan(17_000)
  })

  it('a named start in a year pay holds every check back: $0, never less', () => {
    // Born June 1963, own claimed at 62, the survivor benefit named at 64 in 2027. $150,000 of pay reaches past both.
    const s = testOf(planOf({ people: [worker({ currentAge: 63, birthYear: 1963, birthMonth: 6, retirementAge: 67, earnedIncomeReal: 150_000, pia: 12_000, socialSecurityClaimAge: 62 })], lateSpouse: { ...NEVER_STARTED, survivorStartAge: 64 } }))
    if (!s.tested) throw new Error('[test] the pay test never ran')
    expect([s.paid[0], s.paid[1], s.paid[2]]).toEqual([0, 0, 0])
    // A January birthday, and a passing in the plan's own first year: 64 is still reached a year later, with no check before it.
    const january = testOf(planOf({ people: [worker({ currentAge: 63, birthYear: 1963, birthMonth: 1, retirementAge: 67, earnedIncomeReal: 150_000 })], lateSpouse: { ...NEVER_STARTED, passedYear: 2026, survivorStartAge: 64 } }))
    if (!january.tested) throw new Error('[test] the pay test never ran')
    expect([january.paid[0], january.paid[1], january.paid[2]]).toEqual([0, 0, 0])
  })

  it('pays what a couple’s run pays from the same year on, blank months and typed, the December before the plan included', () => {
    // A couple from 2023, the late one gone from 2026 (last living year 2025). The one left never had a benefit before it, so no
    // month held back earlier is out of the one-person run's sight.
    for (const birthMonth of [undefined, 1, 5, 12]) {
      for (const [age, claim] of [[61, 67], [63, 70], [65, 67], [66, 67]] as const) {
        for (const lateMonth of [undefined, 9]) {
          const who = worker({ currentAge: age, birthYear: START - age, retirementAge: age + 3, pia: 20_000, socialSecurityClaimAge: claim, ...(birthMonth === undefined ? {} : { birthMonth }) })
          const lm = lateMonth === undefined ? {} : { birthMonth: lateMonth }
          const couple = [
            { ...who, currentAge: age - 3 },
            { ...left({ currentAge: 63, birthYear: 1960, retirementAge: 60, pia: 28_800, socialSecurityClaimAge: 62 }), ...lm },
          ]
          const both = personOffsetsFor(couple)
          const theirs = earningsTestSchedule({ people: couple, ...both, deathOffsets: [40, 3], horizonYears: 12, priceShift: 0, startCalendarYear: 2023, pretaxPremium: undefined })
          const mine = testOf(planOf({ people: [who], lateSpouse: { ...LATE, ...lm } }))
          if (!theirs.tested || !mine.tested) throw new Error('[test] the pay test never ran')
          expect(Array.from(mine.paid.slice(0, 9)), `${age} ${birthMonth} ${lateMonth}`).toEqual(Array.from(theirs.paid.slice(3, 12)))
          expect(Array.from(mine.withheld.slice(0, 9))).toEqual(Array.from(theirs.withheld.slice(3, 12)))
        }
      }
    }
  })
})

/** A couple in their 70s, the second gone from year `d`, and the one left alone from that year. */
function tail(coupleStart: number, d: number) {
  const S = coupleStart + d
  const N = 26
  const A = left({ currentAge: 71, birthYear: coupleStart - 71, pia: 9_600, socialSecurityClaimAge: 66 })
  const B: PersonInputs = { ...left({ currentAge: 73, birthYear: coupleStart - 73, pia: 36_000, socialSecurityClaimAge: 64 }), sex: 'male' }
  const accounts = { taxable: 500_000, pretax: 1_400_000, roth: 150_000, hsa: 30_000 }
  const couple = planOf({
    initialPortfolio: 2_080_000,
    annualSpendingReal: 135_000, // enough income for the look-back's lines to matter
    people: [A, B],
    maxHorizonYears: N,
    drawdownPolicy: 'proportional',
    overlay: overlayOf({
      startCalendarYear: coupleStart, filing: 'mfj', buckets: accounts, pretaxByPerson: [600_000, 800_000], initialTaxableBasis: 260_000, hsaOwnerIndex: 1,
      oopMedical: new Array<number>(N).fill(3_000), healthcareEnabled: true, slcsp: [], enrolledPremium: [], irmaaMagiSeed: [120_000, 120_000],
    }),
  })
  const { lateSpouse: _none, ...both } = couple
  const theirs = run(both, [d + 14, d]).ledgerRows!
  const before = run({ ...both, maxHorizonYears: d }, [d + 14, d + 13])
  const frame = priceShiftFor(undefined, coupleStart, undefined)
  const k = cumulativePriceIndex(S, frame)
  const from = theirs[d]!.start
  const open = { taxable: from.taxable * k, pretax: from.pretax * k, roth: from.roth * k, hsa: from.hsa * k }
  const seed = [d - 2, d - 1].map((t) => theirs[t]!.irmaaIncome! * cumulativePriceIndex(coupleStart + t, frame))
  const alone: SimulationParams = {
    ...couple,
    initialPortfolio: open.taxable + open.pretax + open.roth + open.hsa,
    annualSpendingReal: 135_000 * 0.75 * k,
    people: [{ ...A, currentAge: 71 + d, pia: 9_600 * k }],
    maxHorizonYears: N - d,
    lateSpouse: { pia: 36_000 * k, startedAge: 64, birthYear: coupleStart - 73, passedYear: S - 1 },
    overlay: overlayOf({
      startCalendarYear: S, buckets: open, pretaxByPerson: [open.pretax], initialTaxableBasis: before.taxAware!.terminalTaxableBasisReal[0]! * k, hsaOwnerIndex: 0,
      oopMedical: new Array<number>(N - d).fill(3_000 * k), healthcareEnabled: true, slcsp: [], enrolledPremium: [], irmaaMagiSeed: seed,
    }),
  }
  return { k, theirs: theirs.slice(d), alone, mine: (p: SimulationParams) => run(p, [14]).ledgerRows! }
}
const FIGURES: readonly [string, (r: LedgerYearRow) => number][] = [
  ['Social Security', (r) => r.socialSecurity],
  ['tax', (r) => r.taxPaid],
  ['Medicare', (r) => r.premiums.medicare],
  ['the surcharge', (r) => r.premiums.irmaaSurcharge],
  ['the required withdrawal', (r) => r.rmd],
  ['the income Medicare reads', (r) => r.irmaaIncome!],
  ['taxable', (r) => r.end.taxable],
  ['pre-tax', (r) => r.end.pretax],
  ['Roth', (r) => r.end.roth],
  ['HSA', (r) => r.end.hsa],
]

describe('the tail: a one-person run is the couple’s own run from the first year alone', () => {
  it('to float dust where both plans count in 2026 dollars', () => {
    const { k, theirs, alone, mine } = tail(2022, 4)
    expect(k).toBe(1)
    const rows = mine(alone)
    expect(rows).toHaveLength(14)
    expect(theirs).toHaveLength(14)
    rows.forEach((r, t) => {
      expect(r.filing).toBe(theirs[t]!.filing)
      for (const [name, of] of FIGURES) expect(Math.abs(of(r) - of(theirs[t]!)), `${name}, year ${t}`).toBeLessThan(1e-5)
    })
    // Not vacuous: the late one's record is most of the benefit, and without it the rows part.
    expect(rows[0]!.socialSecurity).toBeGreaterThan(25_000)
    const { lateSpouse: _none, ...bare } = alone
    expect(mine(bare)[0]!.socialSecurity).toBeLessThan(10_000)
    // Nor is Medicare's look-back: a passing two years earlier puts the same two returns on one person's lines.
    const earlier = mine({ ...alone, lateSpouse: { ...alone.lateSpouse!, passedYear: 2023 } })
    for (const t of [0, 1]) expect(earlier[t]!.premiums.irmaaSurcharge).toBeGreaterThan(rows[t]!.premiums.irmaaSurcharge + 1_000)
  })

  it('scaled by the run’s own price path where the first year alone is after 2026', () => {
    // Social Security is paid in whole dimes a month, and a scaled benefit rounds again: up to $2.40 a year apart. Every other
    // figure follows that one, so each is held to $60 over fourteen years of balances near $2 million.
    const { k, theirs, alone, mine } = tail(2026, 6)
    expect(k).toBeGreaterThan(1.1)
    mine(alone).forEach((r, t) => {
      expect(Math.abs(r.socialSecurity - theirs[t]!.socialSecurity * k)).toBeLessThan(2.4)
      for (const [name, of] of FIGURES) expect(Math.abs(of(r) - of(theirs[t]!) * k), `${name}, year ${t}`).toBeLessThan(60)
    })
  })
})

describe('the runs around it', () => {
  it('the solver’s frame counts the year’s Social Security the run pays', () => {
    const p = planOf({ people: [left({ currentAge: 60, birthYear: 1966 })], lateSpouse: { ...LATE, survivorStartAge: 63 }, overlay: overlayOf({ rmdEnabled: false }) })
    const rows = rowsOf(p)
    for (const t of [0, 2, 3, 4]) expect(committedIncomeForYear(p, t).ssBenefit).toBe(rows[t]!.socialSecurity)
    expect(committedIncomeForYear(p, 3).ssBenefit).toBe(12 * 1980)
    expect(committedIncomeForYear(p, 3).filing).toBe('single')
  })

  it('takes no survivor share of the spending', () => {
    const p = planOf()
    const { offsets, higherClaimOffset } = personOffsetsFor(p.people)
    expect(cashTermsForYear(0, p, offsets, [H], higherClaimOffset).spendingReal).toBe(40_000)
  })

  it('draws nothing: lifespans and markets are the ones a run without the key draws', () => {
    // A record worth $0 moves no figure, so every future must come back the same.
    const p = planOf({ paths: 200, lateSpouse: { ...NEVER_STARTED, pia: 0, passedYear: 2010 } })
    const { lateSpouse: _none, ...bare } = p
    expect(dist(simulate(p, 7))).toEqual(dist(simulate(bare, 7)))
  })

  it('every field moves the solver’s fingerprint', () => {
    const of = (late: LateSpouseParams | undefined) => {
      const { lateSpouse: _none, ...bare } = planOf()
      return solverRunFingerprint(late === undefined ? bare : { ...bare, lateSpouse: late }, [], { goal: 'pay-less-tax' }, { seedA: 1, tieTolerance: 0 })
    }
    const all = [undefined, LATE, NEVER_STARTED, { ...LATE, pia: 28_801 }, { ...LATE, startedAge: 63 }, { ...LATE, birthYear: 1959 }, { ...LATE, birthMonth: 4 }, { ...LATE, passedYear: 2024 }, { ...LATE, survivorStartAge: 70 }].map(of)
    expect(new Set(all).size).toBe(all.length)
  })

  it('lists the Social Security constants where only the late one has a record', () => {
    const { lateSpouse: _none, ...bare } = planOf()
    const lists = (p: SimulationParams) => consumedConstantEntries(p).some((c) => c.key.startsWith('socialSecurity.'))
    expect([lists(planOf()), lists(bare)]).toEqual([true, false])
  })
})

describe('one person still at work', () => {
  const candidate = (late: LateSpouseParams, over: Partial<PersonInputs> = {}): SimulationParams =>
    buildCandidateParams(
      {
        params: planOf({
          people: [left({ currentAge: 58, birthYear: 1968, retirementAge: 59, earnedIncomeReal: 20_000, ...over })],
          lateSpouse: late,
          maxHorizonYears: 12,
          overlay: overlayOf({ healthcareEnabled: true, slcsp: new Array<number>(12).fill(0), enrolledPremium: new Array<number>(12).fill(0), irmaaMagiSeed: [0, 0] }),
        }),
        contributionsByPerson: [{}],
        workingYearIrmaaMagiByPerson: [20_000],
        workingYearCostReal: 30_000,
      } as Parameters<typeof buildCandidateParams>[0],
      6,
      1,
    )

  it('the date search keeps the key, and the money picture names the year the survivor benefit starts', () => {
    const p = candidate({ ...LATE, passedYear: 2024 })
    expect(p.lateSpouse).toEqual({ ...LATE, passedYear: 2024 })
    expect(validateParams(p)).toBeNull()
    const events = (x: SimulationParams) => workingYearLedger({ params: x, draftEvents: [] }).laterYears.flatMap((y) => y.events.filter((e) => ['claim', 'claimFullYear', 'survivorStart', 'survivorFullYear', 'earningsTestStep'].includes(e.code)).map((e) => `${y.calendarYear} ${e.code}`))
    // $20,000 of pay is under the limit, so the test holds nothing: 60 in 2028 is a start, never the test's step.
    expect(events(p)).toEqual(['2028 survivorStart'])
    // Turning 60 in June 2028: six checks that year, twelve the next.
    expect(events(candidate({ ...LATE, passedYear: 2024 }, { birthMonth: 6 }))).toEqual(['2028 survivorStart', '2029 survivorFullYear'])
    // A January birthday's eleven checks fill up the next year too.
    expect(events(candidate({ ...LATE, passedYear: 2024 }, { birthMonth: 1 }))).toEqual(['2028 survivorStart', '2029 survivorFullYear'])
    // Their own filing at 62 names nothing where the survivor benefit already pays more, and names the year where it pays more.
    const alsoOwn = (pia: number) => events(candidate({ ...LATE, passedYear: 2024 }, { pia, socialSecurityClaimAge: 62, retirementAge: 60 }))
    expect(alsoOwn(6_000)).toEqual(['2028 survivorStart'])
    expect(alsoOwn(48_000)).toEqual(['2028 survivorStart', '2030 claim'])
    // A December birthday's first check comes in January.
    expect(events(candidate({ ...LATE, passedYear: 2024 }, { birthMonth: 12 }))).toEqual(['2029 survivorStart'])
  })
})

describe('what it refuses', () => {
  it('names the reason, and never throws', () => {
    expect(validateParams(planOf())).toBeNull()
    const { overlay: _overlay, ...spine } = planOf()
    const cases: readonly [string, SimulationParams, RegExp][] = [
      ['two people', planOf({ people: [left(), left()], overlay: overlayOf({ filing: 'mfj', pretaxByPerson: [400_000, 400_000] }) }), /one person only/],
      ['no calendar', spine, /needs the tax overlay/],
      ['a joint filing', planOf({ overlay: overlayOf({ filing: 'mfj' }) }), /filing single/],
      ...([
        ['pia', { ...LATE, pia: Number.NaN }],
        ['pia', { ...LATE, pia: -1 }],
        ['birthYear', { ...LATE, birthYear: 1960.5 }],
        ['birthMonth', { ...LATE, birthMonth: 13 }],
        ['passedYear', { ...LATE, passedYear: 2027 }],
        ['passedYear', { ...LATE, passedYear: Number.NaN }],
        ['startedAge', { ...LATE, startedAge: 61 }],
        ['startedAge', { ...LATE, startedAge: 66 }], // they were 65 in the year they passed
        ['survivorStartAge', { ...LATE, survivorStartAge: 59 }],
        ['survivorStartAge', { ...LATE, survivorStartAge: 67 }], // the one left was 69 in 2025
      ] as const).map(([field, late]): [string, SimulationParams, RegExp] => [field, planOf({ lateSpouse: late }), new RegExp(`lateSpouse.${field} invalid`)]),
      ['a credit for waiting B9 does not hold', planOf({ lateSpouse: { ...NEVER_STARTED, birthYear: 1938, passedYear: 2010 } }), /births from 1943/],
    ]
    for (const [name, p, reason] of cases) {
      expect(validateParams(p), name).toMatch(reason)
      expect(simulate(p, 7).indeterminate, name).toBe(true)
    }
  })
})
