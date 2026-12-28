/**
 * Health premiums by person: the split (`healthOverlay.premiumsByPerson`), the two sinks that carry it (the ledger's rows and
 * the health readout) and the middles across the futures. The money must be the run's own: in every funded year of every
 * future each person's parts add up to what the year charged, nobody who has died has a cost, and no figure the run already
 * reported moves.
 *
 * Outside figures (DND 012): the age factors below are the federal default age curve as CMS publishes it (the 2018-on table:
 * age 57 2.437, 58 2.548, 59 2.603, 61 2.810, 63 2.952), typed here, never read from the engine's constant. A plan is priced
 * by the age on January 1 (45 CFR 147.102), a year under the age reached that the engine is handed.
 */
import { describe, expect, it } from 'vitest'
import { premiumsByPerson } from '../healthOverlay'
import { foldHealthPerson, healthPersonAgg, buildHealthReadout, simulate, steadyFuture, type SimOutput } from '../simulate'
import { runTaxAwareDecumulation, type HealthYearSink, type TaxOverlayConfig } from '../taxOverlay'
import { fromWire, runEngine } from '../engineProtocol'
import { validationMarket } from '@engine/reference/methodology'
import { marketplacePriceByYear } from '@intake/intakeMap'
import { healthAgeBand, personPremiumTotal, type OverlayParams, type PersonInputs, type PersonPremiums, type SimulationParams } from '@shared/model'

const CURVE = { a57: 2.437, a59: 2.603, a61: 2.81, a63: 2.952 } as const

const person = (over: Partial<PersonInputs>): PersonInputs => ({
  sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70, ...over,
})
const aged = (sex: 'male' | 'female', currentAge: number): PersonInputs => person({ sex, currentAge, birthYear: 2026 - currentAge, retirementAge: currentAge })

/** A retired couple, 62 and 58 unless told, on the marketplace with different premiums beyond Part B once on Medicare. */
function couple(over: Partial<SimulationParams> = {}, overlayOver: Partial<OverlayParams> = {}, ages: readonly [number, number] = [62, 58]): SimulationParams {
  const years = over.maxHorizonYears ?? 40
  return {
    initialPortfolio: 2_000_000, annualSpendingReal: 70_000, stockWeight: 0.5,
    people: [aged('male', ages[0]), aged('female', ages[1])],
    survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional', market: validationMarket.value, paths: 1,
    maxHorizonYears: years, longevityMode: 'sampled',
    overlay: {
      taxEnabled: true, rmdEnabled: true, startCalendarYear: 2026,
      buckets: { taxable: 1_000_000, pretax: 1_000_000, roth: 0 }, initialTaxableBasis: 800_000, filing: 'mfj',
      healthcareEnabled: true,
      enrolledPremium: marketplacePriceByYear(2_100, ages, 2026, years),
      slcsp: marketplacePriceByYear(1_900, ages, 2026, years),
      medicareExtrasMonthly: [100, 260],
      irmaaMagiSeed: [60_000, 60_000],
      ...overlayOver,
    },
    ...over,
  }
}

const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`unexpected refusal: ${o.reason}`)
  return o.distribution
}
const emptySink = (): HealthYearSink => ({ acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [] })
const none: PersonPremiums = { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0, cover: 'none' }

describe('the split of one year', () => {
  const base = { alive: [true, true], medicareEnrolledIndices: [], coverPriced: true, acaNet: 10_000, medicare: 0, irmaaSurcharge: 0, medicareExtrasOf: () => 0 }

  it('shares the marketplace premium after the discount by the federal age factors, as the price is built', () => {
    const parts = premiumsByPerson({ ...base, ages: [62, 58] })
    expect(parts[0]!.acaNet).toBeCloseTo((10_000 * CURVE.a61) / (CURVE.a61 + CURVE.a57), 6)
    expect(parts[1]!.acaNet).toBeCloseTo((10_000 * CURVE.a57) / (CURVE.a61 + CURVE.a57), 6)
    // Two years on the older one’s share has grown: 63 against 59 on January 1.
    expect(premiumsByPerson({ ...base, ages: [64, 60] })[0]!.acaNet).toBeCloseTo((10_000 * CURVE.a63) / (CURVE.a63 + CURVE.a59), 6)
  })

  it('is the price’s own proportion: each person’s share of the household price is what the price holds for them', () => {
    // Priced alone at their own part of today’s quote, each person’s path is their part of the couple’s price.
    const total = marketplacePriceByYear(2_100, [62, 58], 2026, 3)
    const alone = marketplacePriceByYear((2_100 * CURVE.a61) / (CURVE.a61 + CURVE.a57), [62], 2026, 3)
    for (const t of [0, 1, 2]) {
      expect(premiumsByPerson({ ...base, acaNet: total[t]!, ages: [62 + t, 58 + t] })[0]!.acaNet).toBeCloseTo(alone[t]!, 6)
    }
  })

  it('after a death before 65 the one still under 65 carries the whole charge, and the one who died has none', () => {
    const parts = premiumsByPerson({ ...base, ages: [62, 58], alive: [false, true] })
    expect(parts).toEqual([none, { ...none, acaNet: 10_000, cover: 'marketplace' }])
  })

  it('a year on the marketplace whose discount covers the whole premium is still marketplace cover', () => {
    expect(premiumsByPerson({ ...base, acaNet: 0, ages: [62, 58] }).map((p) => p.cover)).toEqual(['marketplace', 'marketplace'])
  })

  it('Medicare: the bill and its surcharge in equal parts, each person’s own premiums beyond Part B, by who the engine enrolled', () => {
    const medicare = { ...base, coverPriced: false, acaNet: 0, medicare: 9_000, irmaaSurcharge: 2_000, medicareExtrasOf: (i: number) => [1_200, 3_120][i]! }
    expect(premiumsByPerson({ ...medicare, ages: [70, 66], medicareEnrolledIndices: [0, 1] })).toEqual([
      { acaNet: 0, medicare: 4_500, irmaaSurcharge: 1_000, medicareExtras: 1_200, cover: 'medicare' },
      { acaNet: 0, medicare: 4_500, irmaaSurcharge: 1_000, medicareExtras: 3_120, cover: 'medicare' },
    ])
    // Both are past 65 and one is still covered at work: the engine enrolled one, so one pays.
    expect(premiumsByPerson({ ...medicare, ages: [70, 66], medicareEnrolledIndices: [1] })[0]).toEqual(none)
    // The surcharge is inside the bill: a person’s total does not add it again.
    expect(personPremiumTotal(premiumsByPerson({ ...medicare, ages: [70, 66], medicareEnrolledIndices: [0, 1] })[0]!)).toBe(5_700)
  })

  it('refuses a charge nobody can carry, rather than dropping it', () => {
    expect(() => premiumsByPerson({ ...base, ages: [66, 67] })).toThrow(/nobody in the household/)
    expect(() => premiumsByPerson({ ...base, coverPriced: false, acaNet: 0, medicare: 100, ages: [66, 67] })).toThrow(/nobody in the household/)
  })
})

describe('the parts are the run’s own money', () => {
  it('in every funded year of every future, the two add up to what the year charged; a person who has died has nothing', () => {
    const seen = { deathInMarketplaceYears: 0, laterDeath: 0, ranOut: 0, years: 0, mixed: 0 }
    for (let seed = 1; seed <= 250; seed++) {
      // One future a run, so every middle IS that future’s own figure. A third of them spend enough to run out.
      // Half of them are 64 and 45, so some lose the elder while the younger still buys marketplace cover.
      const ages = seed % 2 === 0 ? ([64, 45] as const) : ([62, 58] as const)
      const d = dist(simulate(couple(seed % 3 === 0 ? { annualSpendingReal: 190_000 } : {}, {}, ages), seed, { healthReadout: true }))
      const { byYear, byPerson } = d.healthReadout!
      expect(byPerson).toHaveLength(2)
      byYear.forEach((y, t) => {
        const charged = y.acaNetPremiumP50 + y.medicareBaseP50 + y.irmaaSurchargeP50 + y.medicareExtrasP50
        const [a, b] = byPerson!.map((p) => p.years[t]!)
        expect(a!.premiumP50 + b!.premiumP50, `seed ${seed}, year ${t}`).toBeCloseTo(charged, 6)
        for (const p of [a!, b!]) if (p.livingFraction === 0) expect([p.premiumP50, p.payingFraction, p.marketplaceFraction, p.medicareFraction]).toEqual([0, 0, 0, 0])
        seen.years++
        if (a!.medicareFraction === 1 && b!.marketplaceFraction === 1) seen.mixed++
        if (b!.marketplaceFraction === 1 && a!.livingFraction === 0) seen.deathInMarketplaceYears++
        if (a!.livingFraction !== b!.livingFraction && y.medicareEnrolledP50 === 1) seen.laterDeath++
      })
      const ta = d.taxAware!
      const household = ta.lifetimeNetPremiumReal[0]! + ta.lifetimeMedicareCostReal[0]!
      expect(byPerson![0]!.lifetimeP50 + byPerson![1]!.lifetimeP50, `seed ${seed}, lifetime`).toBeCloseTo(household, 4)
      for (const p of byPerson!) expect(p.bands.reduce((sum, b) => sum + b.premiumP50, 0)).toBeCloseTo(p.lifetimeP50, 6)
      if (d.depletionYears[0] !== -1) seen.ranOut++
    }
    for (const [what, count] of Object.entries(seen)) expect(count, `[non-vacuity] ${what}`).toBeGreaterThan(0)
  })

  it('a death before 65, in a price from a direct caller that still holds both, leaves the whole charge with the one still under 65', () => {
    const [owner, spouse] = [{ birthYear: 1964 }, { birthYear: 1968 }]
    const cfg: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'mfj', owner, spouse } }
    const sink: HealthYearSink = { ...emptySink(), people: [] }
    const price = marketplacePriceByYear(2_100, [62, 58], 2026, 2)
    runTaxAwareDecumulation({ taxable: 900_000, pretax: 400_000, roth: 0 }, [0, 0], [0, 0], [50_000, 50_000], 0.5, 'proportional', cfg, {
      initialTaxableBasis: 900_000, healthcareEnabled: true, slcsp: price, enrolledPremium: price,
      householdYears: [{ living: [owner, spouse] }, { living: [spouse] }], healthOut: sink,
    })
    expect(sink.acaNetPremium[1], '[non-vacuity] the year is charged').toBeGreaterThan(0)
    expect(sink.people![1]).toEqual({ alive: [false, true], premiums: [none, { ...none, acaNet: sink.acaNetPremium[1], cover: 'marketplace' }] })
  })

  it('the ledger’s rows carry the same split, year for year', () => {
    const params = couple({ longevityMode: 'fixed-horizon', maxHorizonYears: 25 })
    const d = dist(simulate(params, 7, { healthReadout: true, ledgerRows: true, namedFuture: steadyFuture(params) }))
    const covers = new Set<string>()
    for (const row of d.ledgerRows!) {
      const { acaNet, medicare, irmaaSurcharge, medicareExtras } = row.premiums
      for (const [key, total] of Object.entries({ acaNet, medicare, irmaaSurcharge, medicareExtras })) {
        expect(row.premiumsByPerson.reduce((sum, p) => sum + p[key as 'acaNet'], 0), `year ${row.t} ${key}`).toBeCloseTo(total, 6)
      }
      row.premiumsByPerson.forEach((p, i) => {
        covers.add(p.cover)
        expect(personPremiumTotal(p)).toBeCloseTo(d.healthReadout!.byPerson![i]!.years[row.t]!.premiumP50, 6)
      })
    }
    expect([...covers].sort()).toEqual(['marketplace', 'medicare'])
  })

  it('a person past 65 whose cover at work delays Medicare has no premium until the engine enrolls them', () => {
    const params = couple(
      { people: [aged('male', 66), aged('female', 68)], longevityMode: 'fixed-horizon', maxHorizonYears: 8 },
      { enrolledPremium: undefined, slcsp: undefined, medicareOnsetSimYear: [3, -3] },
    )
    const [first, second] = dist(simulate(params, 7, { healthReadout: true })).healthReadout!.byPerson!
    expect(first!.years.map((y) => y.medicareFraction)).toEqual([0, 0, 0, 1, 1, 1, 1, 1])
    expect(first!.years.slice(0, 3).map((y) => y.premiumP50)).toEqual([0, 0, 0])
    expect(second!.years.every((y) => y.medicareFraction === 1 && y.premiumP50 > 0)).toBe(true)
    // Nobody here is under 65, so that band is behind them both.
    expect(first!.bands.map((b) => b.band)).toEqual(['65-79'])
  })
})

describe('the middles across the futures', () => {
  const paid = (premium: number, cover: PersonPremiums['cover'] = 'medicare') => ({ premiums: [{ ...none, medicare: premium, cover }], alive: [true] })
  const dead = { premiums: [none], alive: [false] }

  it('a year after a death, or after the money runs out, is left out of the middle, never counted as $0', () => {
    // One person, 79 today. Worked by hand, three futures of three years:
    //   A pays 100, 200, 300. B pays 500, then dies (the household goes on). C pays 900 and 700, then the money runs out.
    const agg = healthPersonAgg(79, 3)
    foldHealthPerson(agg, 0, [paid(100), paid(200), paid(300)], 3)
    foldHealthPerson(agg, 0, [paid(500), dead, dead], 1)
    foldHealthPerson(agg, 0, [paid(900), paid(700)], 3)
    const z = () => [[0], [0], [0]]
    const r = buildHealthReadout(
      {
        acaNetPremium: z(), medicareBase: z(), irmaaSurcharge: z(), medicareExtras: z(), medicareEnrolled: z(), acaMagi: z(), irmaaMagi: z(), ssBenefit: z(),
        investmentIncome: z(), agi: z(), taxFreeInterest: z(), taxPaid: z(), conversion: z(), overCliff: [0, 0, 0], acaPriced: [0, 0, 0], cohort: [3, 3, 3],
        copayHelp: { priced: 0, within: 0 }, byPerson: [agg],
      },
      3,
    ).byPerson![0]!
    expect(r.years.map((y) => y.premiumP50)).toEqual([500, 450, 300])
    expect(r.years.map((y) => y.livingFraction)).toEqual([1, 2 / 3, 2 / 3])
    expect(r.years.map((y) => y.payingFraction)).toEqual([1, 2 / 3, 1 / 3])
    // Each future’s own lifetime: 600, 500, 1,600. The middle is 600.
    expect(r.lifetimeP50).toBe(600)
    // At 79: 100, 500, 900. From 80 on, only A (500) and C (700) are there.
    expect(r.bands).toEqual([
      { band: '65-79', premiumP50: 500, reachedFraction: 1, coveredFraction: 1 },
      { band: '80-on', premiumP50: 600, reachedFraction: 2 / 3, coveredFraction: 2 / 3 },
    ])
  })

  it('a band with no premium B9 prices says so', () => {
    const agg = healthPersonAgg(64, 2)
    foldHealthPerson(agg, 0, [paid(0, 'none'), paid(800)], 2)
    expect([agg.bands['before-65'].covered, agg.bands['65-79'].covered]).toEqual([0, 1])
  })

  it('the bands turn at 65 and at 80', () => {
    expect([64, 65, 79, 80].map(healthAgeBand)).toEqual(['before-65', '65-79', '65-79', '80-on'])
  })
})

describe('no figure moves', () => {
  it('asking for the split changes nothing the run already reported', () => {
    const params = couple({ paths: 300 })
    const { healthReadout, ...on } = dist(simulate(params, 11, { healthReadout: true }))
    expect(on).toEqual(dist(simulate(params, 11)))
    expect(healthReadout!.byPerson).toHaveLength(2)
  })

  it('a run that asks for neither sink never splits a year: the figures are the same with the sink’s people and without', () => {
    const cfg: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1964 }, spouse: { birthYear: 1968 } } }
    const run = (healthOut?: HealthYearSink) =>
      runTaxAwareDecumulation({ taxable: 900_000, pretax: 400_000, roth: 0 }, [0, 0], [0, 0], [50_000, 50_000], 0.5, 'proportional', cfg, {
        initialTaxableBasis: 900_000, healthcareEnabled: true, slcsp: [12_000, 12_000], enrolledPremium: [15_000, 15_000], ...(healthOut ? { healthOut } : {}),
      })
    const [bare, people] = [emptySink(), { ...emptySink(), people: [] }]
    expect(run(bare)).toEqual(run())
    expect(run(people)).toEqual(run())
    const { people: split, ...rest } = people
    expect(rest).toEqual(bare)
    expect(split).toHaveLength(2)
  })

  it('crosses the worker whole, on the readout and on the ledger’s rows', () => {
    const params = couple({ longevityMode: 'fixed-horizon', maxHorizonYears: 10 })
    const options = { healthReadout: true, ledgerRows: true, namedFuture: steadyFuture(params) }
    const back = fromWire(structuredClone(runEngine(params, 7, options)))
    if (!back.ok) throw new Error('expected a resolved run')
    const inThread = dist(simulate(params, 7, options))
    expect(back.result.distribution.healthReadout!.byPerson).toEqual(inThread.healthReadout!.byPerson)
    expect(back.result.distribution.ledgerRows!.map((r) => r.premiumsByPerson)).toEqual(inThread.ledgerRows!.map((r) => r.premiumsByPerson))
  })
})
