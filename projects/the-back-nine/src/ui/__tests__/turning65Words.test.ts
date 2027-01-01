/**
 * The year someone turns 65 on the screens, where their birth month splits it (`src/engine/turning65.ts`): no page prints
 * its part-year premiums as a yearly price, says one of them is on Medicare all of it, files its marketplace dollars under
 * Medicare, or leaves its income limit out. The seeds: `health` (Alex 61, Sam 59, all retired, every month blank) and `birthmonthhealth`, the same plan with
 * June and October in, so Alex splits 2030 (5 months, then 7) and Sam 2032 (9, then 3).
 */
import { irmaa } from '@engine/constants'
import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture } from '@engine/simulate'
import { lineYearAbsences } from '@intake/conversionLines'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import type { HealthReadout, LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { acaAnchor, composeHealthSheet, marketplaceLineFillFor, medicareAnchor, medicareEraYear, mixedYears } from '../healthSheetChrome'
import { healthCareView, type HealthCareView } from '../screens/retirement/healthCareView'
import { peopleFromReadout, peopleFromRows } from '../screens/retirement/healthPeopleView'
import { firstYear65Line, turning65Blank, turning65BlankLine, turning65Line, turning65Notes } from '../turning65Words'
import { tablePerson, type TableMeta } from '../workbench/tableRun'

const START = 2026
const run = (d: ScenarioDraft, paths = 60): { readonly readout: HealthReadout; readonly rows: readonly LedgerYearRow[] } => {
  const params = buildSpineParams(d)!
  const one = { ...params, paths: 1 }
  const many = simulate({ ...params, paths }, 7, { healthReadout: true })
  const steady = simulate(one, 7, { ledgerRows: true, namedFuture: steadyFuture(one) })
  if (many.indeterminate || many.infeasible || steady.indeterminate || steady.infeasible) throw new Error('unexpected refusal')
  return { readout: many.distribution.healthReadout!, rows: steady.distribution.ledgerRows! }
}
const seed = (key: 'health' | 'healthline' | 'birthmonthhealth' | 'healthcobra'): ScenarioDraft => {
  const d = DEV_SEEDS[key] as ScenarioDraft
  expect(d.startCalendarYear, '[non-vacuity] the years below are read off this start').toBe(START)
  return d
}
const withMonths = (d: ScenarioDraft, months: readonly (number | undefined)[]): ScenarioDraft =>
  ({ ...d, people: d.people.map((p, i) => ({ ...p, ...(months[i] === undefined ? {} : { birthMonth: months[i] }) })) }) as unknown as ScenarioDraft
/** `health` without its Roth plan. */
const unconverted = (): ScenarioDraft => {
  const { rothConversion: _roth, ...plan } = seed('health')
  return plan as ScenarioDraft
}
const yearOf = (y: { readonly yearsFromNow: number } | null): number | null => (y === null ? null : START + y.yearsFromNow - 1)

const known = run(seed('birthmonthhealth'))
const blank = run(seed('health'))

describe('Health Care’s cards', () => {
  it('quote a year’s price from a whole year, and say when Medicare starts by the year it does', () => {
    expect(known.readout.byYear.filter((y) => y.partYear === true).map(yearOf)).toEqual([2030, 2032])
    expect([yearOf(medicareAnchor(blank.readout)), yearOf(medicareEraYear(blank.readout, 2))]).toEqual([2030, 2032])
    expect([yearOf(medicareAnchor(known.readout)), yearOf(medicareEraYear(known.readout, 2))]).toEqual([2031, 2033])
    const lines = composeHealthSheet(known.readout, seed('birthmonthhealth'), 0, undefined).facts.find((f) => f.id === 'medicare')!.lines.join(' ')
    expect(lines).toContain('around 2032, you’re both on Medicare')
    expect(lines).toContain('Before that, for about two years, only one of you is on Medicare. Those years start about four years from now, around 2030.')
  })

  it('a marketplace price is never read off a part year, even where it is the only marketplace year', () => {
    const only = known.readout.byYear.filter((y) => y.partYear === true || y.acaPricedFraction === 0)
    expect(only.some((y) => y.acaPricedFraction >= 0.5), '[non-vacuity]').toBe(true)
    expect(acaAnchor({ ...known.readout, byYear: only })).toBeNull()
  })

  it('a split year is a year the discount’s income limit applies in, and the words are then true of every year named', () => {
    const years = (r: HealthReadout) => mixedYears(r, false, START, 0).map((m) => m.calendarYear)
    expect(years(blank.readout)).toEqual([2030, 2031])
    expect(years(known.readout)).toEqual([2030, 2031, 2032])
    // `health` with no conversions and $75,000 of spending: the least room is in 2032, Sam's split year, not in 2031.
    // Deaths before 65 (2026-12-29) take the middle income about $200 lower: some futures hold one person by then.
    // The income was $76,416 before them; $76,442 while cash grew as bonds (the missing swing adds $39, the lower return takes $64; 2026-12-24).
    const card = (months: readonly (number | undefined)[]) => {
      const d = withMonths({ ...unconverted(), annualSpendingReal: 75_000 }, months)
      return composeHealthSheet(run(d, 300).readout, d, 0, undefined).facts.find((f) => f.id === 'mixed')!
    }
    const split = card([6, 10])
    expect(split.eyebrow).toBe('While you move to Medicare')
    expect(split.figure).toBe('~$8,300 of room in 2032')
    expect(split.lines.slice(0, 2)).toEqual([
      'From 2030 to 2032, at least one of you still buys marketplace cover. So the income limit for the discount still applies, and it counts the whole year’s income. ' +
        'The least room is in 2032: B9 expects about $76,200 of income, and the limit is about $84,500. That leaves about $8,300 of room. Over the limit, you lose that year’s whole discount.',
      'In about 3 of 10 futures, 2032’s income goes over that limit, and that year’s whole discount is lost.',
    ])
    // With the months blank, the sentences there were, to the letter.
    const whole = card([undefined, undefined])
    expect(whole.eyebrow).toBe('When only one of you is on Medicare')
    expect(whole.lines[0]).toContain('In 2030 and 2031, one of you is on Medicare and the other still buys marketplace cover. So the income limit for the discount still applies. The least room is in 2031: B9 expects about ')
  })

  it('most futures over the limit in a split year: the past words count it too', () => {
    const over = known.readout.byYear.map((y) => (yearOf(y) === 2032 ? { ...y, overCliffFraction: 0.6 } : y))
    const fact = composeHealthSheet({ ...known.readout, byYear: over }, seed('birthmonthhealth'), 0, undefined).facts.find((f) => f.id === 'mixed')!
    expect([fact.eyebrow, fact.figure]).toEqual(['While you move to Medicare', undefined])
    expect(fact.lines).toEqual([
      'From 2030 to 2032, at least one of you still buys marketplace cover. So the income limit for the discount still applies, and it counts the whole year’s income. ' +
        'The limit is about $84,500. In 1 of those 3 years, income is over the limit in more than half of futures. Those futures lose that year’s whole discount.',
    ])
  })

  // The first surcharge line on 2028's bill, by hand from the 2026 figures and the Trustees' tables: Part B's $81.20 on $202.90 is
  // the same share of 2028's $224.50, so $89.84; Part D's is $16.30. $106.14 a month in 2028's dollars, over two years of 2.41%
  // prices, is $101.21 a month in today's.
  it.each([
    // Twelve months for the one of 69 and one for the one born in December: 13 x 101.21 = $1,315.70, never $2,400 "a year".
    { ages: [67, 63], months: [undefined, 12], conversion: 170_000, billed: 13, dollars: 1_315.7, printed: '1,300', beforeFirstBill: false },
    // June and October. The first bill is 2027's, a part year, on 2025's income, so the first income the plan can change is
    // 2026's; it sets 2028's bill, 12 + 3 months: 15 x 101.21 = $1,518.11.
    { ages: [64, 63], months: [6, 10], conversion: 190_000, billed: 15, dollars: 1_518.11, printed: '1,500', beforeFirstBill: true },
  ])('the next step at ages $ages: priced on that part year’s own $billed months, as that year’s bill', (c) => {
    const base = unconverted()
    const people = withMonths(base, c.months).people.map((p, i) => ({ ...p, currentAge: c.ages[i]!, birthYear: START - c.ages[i]!, retirementAge: 58 }))
    const d = { ...base, people, health: { ...base.health, irmaaMagiSeed: [100_000, 100_000] } } as unknown as ScenarioDraft
    const { readout } = run(d, 300)
    expect(readout.byYear.find((y) => yearOf(y) === 2028)!.medicareMonthsP50).toBe(c.billed)
    const step = composeHealthSheet(readout, d, 0, undefined).facts.find((f) => f.id === 'step')!
    const words = step.lines[0]!
    expect(step.figure).toBe(`+~$${c.printed} in 2028`)
    expect(words.startsWith('In 2026, at least one of you still buys marketplace cover')).toBe(true)
    expect(words.includes('Medicare’s premium bill in 2028 looks back to 2026’s income.')).toBe(c.beforeFirstBill)
    expect(words.endsWith(`Crossing it could add about $${c.printed} to your 2028 bills. In them, B9 counts ${c.billed} months of Medicare for the two of you together.`)).toBe(true)
    // The engine's own bill, once a 2026 conversion takes 2026's income past the first line and not the second.
    const rowsWith = (converted: number): readonly LedgerYearRow[] => {
      const params = buildSpineParams(d)!
      const one = { ...params, paths: 1, overlay: { ...params.overlay!, conversions: [converted] } }
      const o = simulate(one, 7, { ledgerRows: true, namedFuture: steadyFuture(one) })
      if (o.indeterminate || o.infeasible) throw new Error('unexpected refusal')
      return o.distribution.ledgerRows!
    }
    const crossed = rowsWith(c.conversion)
    expect(crossed[0]!.irmaaIncome, '[non-vacuity] past the first line').toBeGreaterThan(230_000)
    expect(crossed[0]!.irmaaIncome, '[non-vacuity] under the second').toBeLessThan(irmaa.value.tiers[1]!.mfjMagiThreshold)
    expect(crossed[2]!.premiums.irmaaSurcharge - rowsWith(0)[2]!.premiums.irmaaSurcharge).toBeCloseTo(c.dollars, 1)
  })

  it('the first bill with one on Medicare for seven months of it: that year’s bills, in the one’s own words', () => {
    const step = composeHealthSheet(known.readout, seed('birthmonthhealth'), 0, undefined).facts.find((f) => f.id === 'step')!
    expect(step.figure).toBe('+~$1,000 in 2030')
    expect(step.lines[0]).toContain('Medicare’s premium bill in 2030 looks back to 2028’s income.')
    expect(step.lines[0]!.endsWith('Crossing it could add about $1,000 to your 2030 bills. In them, B9 counts 7 months of Medicare.')).toBe(true)
  })

  it('a surcharge billed in the part year before the first whole one is still named', () => {
    const at = (year: number, surcharge: number) => known.readout.byYear.map((y) => (yearOf(y) === year ? { ...y, irmaaSurchargeP50: surcharge } : y))
    const step = composeHealthSheet({ ...known.readout, byYear: at(2030, 900) }, seed('birthmonthhealth'), 0, undefined).facts.find((f) => f.id === 'step')!
    expect(step.lines.join(' ')).toContain('so your 2030 bills carry a surcharge of about $900.')
  })
})

describe('each of you', () => {
  const people = ([0, 1] as const).map((i) => tablePerson(seed('birthmonthhealth'), i, [61, 59][i]!, 95))
  const ctx = { people, startCalendarYear: START, calendarAxis: false }

  it('one bar holds both, named as both, with its months under the chart; its marketplace dollars sit before 65', () => {
    for (const [view, steady] of [[peopleFromReadout(known.readout.byPerson, ctx, false)!, false], [peopleFromRows(known.rows, ctx, false), true]] as const) {
      const [alex, sam] = view.people
      expect(alex!.years.find((y) => y.year === 2030)!.point).toContain('Marketplace cover after any discount, then Medicare and the premiums beyond Part B')
      expect(sam!.years.find((y) => y.year === 2030)!.point).toContain('Marketplace cover, after any discount')
      expect(alex!.lines).toEqual(['In 2030, B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.'])
      expect(sam!.lines).toEqual(['In 2032, B9 counts 9 months of marketplace cover for Sam, then 3 months of Medicare.'])
      if (steady) {
        const before = known.rows.filter((r) => r.t <= 4).reduce((sum, r) => sum + r.premiumsByPerson[0]!.acaNet, 0)
        expect(known.rows[4]!.premiumsByPerson[0]!.acaNet, '[non-vacuity] 2030 holds marketplace dollars').toBeGreaterThan(0)
        expect(alex!.bands[0]!.value).toBeCloseTo(before, 6)
      }
    }
  })

  it('with the months blank the same page says nothing of it', () => {
    const view = peopleFromReadout(blank.readout.byPerson, { ...ctx, people: people.map(({ birthMonth: _m, ...p }) => p) }, false)!
    expect(view.people.flatMap((p) => p.lines)).toEqual([])
    expect(view.people[0]!.years.find((y) => y.year === 2030)!.point).toContain('Medicare and the premiums beyond Part B')
  })
})

describe('the months in words', () => {
  const sam = { mid: 'Sam', currentAge: 59, birthMonth: 2 }

  it('says them in the year they turn 65 alone, and never for a year the run keeps whole', () => {
    expect(turning65Line(sam, 6, 'marketplace-then-medicare', 2032)).toBe('In 2032, B9 counts 1 month of marketplace cover for Sam, then 11 months of Medicare.')
    expect(turning65Line(sam, 5, 'marketplace', 2031)).toBeNull()
    // Covered at work until then: only the Medicare is B9's.
    expect(turning65Line({ ...sam, birthMonth: 12 }, 6, 'medicare', null)).toBe('B9 counts 1 month of Medicare for Sam.')
    // Still covered at work, a January birthday, a blank month, and 65 as the plan starts: a whole year.
    expect(turning65Line(sam, 6, 'none', 2032)).toBeNull()
    expect(turning65Line({ ...sam, birthMonth: 1 }, 6, 'medicare', 2032)).toBeNull()
    expect(turning65Line({ mid: 'Sam', currentAge: 59 }, 6, 'medicare', 2032)).toBeNull()
    expect(turning65Line({ ...sam, currentAge: 65 }, 0, 'medicare', 2026)).toBeNull()
  })

  it('in the plan’s first year, says the months only where the run split it, and otherwise what a whole year can miss', () => {
    const alex = { mid: 'Alex', possessive: 'Alex’s', currentAge: 65, birthMonth: 10 }
    const { birthMonth: _m, ...blankAlex } = alex
    expect(turning65Line({ ...alex, splitsFirstYear: true }, 0, 'marketplace-then-medicare', 2027)).toBe('In 2027, B9 counts 9 months of marketplace cover for Alex, then 3 months of Medicare.')
    expect(turning65Line({ ...alex, splitsFirstYear: true }, 0, 'medicare', 2027)).toBe('In 2027, B9 counts 3 months of Medicare for Alex.')
    const whole = 'B9 counts Alex on Medicare for all of 2027. The months before the birthday can cost more or less than that.'
    expect(firstYear65Line(alex, 0, 'medicare', 2027, false)).toBe(whole)
    // A blank month: the blank months' own line says to add it, where it alone would split the year; else it would change nothing.
    expect(firstYear65Line(blankAlex, 0, 'medicare', 2027, true)).toBeNull()
    expect(turning65Blank(blankAlex, 0, 'medicare', true)).toBe(true)
    expect(turning65Blank(blankAlex, 0, 'medicare', false)).toBe(false)
    expect(turning65BlankLine([{ person: blankAlex, year: 2027 }])).toBe(slots.healthTurning65Blank('Alex’s', 'Alex', 2027))
    expect(firstYear65Line(blankAlex, 0, 'medicare', 2027, false)).toBe(whole)
    // Split, January, still on cover at work, another year, another age: nothing to say.
    expect(firstYear65Line({ ...alex, splitsFirstYear: true }, 0, 'medicare', 2027, true)).toBeNull()
    expect(firstYear65Line({ ...alex, birthMonth: 1 }, 0, 'medicare', 2027, false)).toBeNull()
    expect(firstYear65Line(alex, 0, 'none', 2027, false)).toBeNull()
    expect(firstYear65Line({ ...alex, currentAge: 64 }, 1, 'medicare', 2028, false)).toBeNull()
    expect(firstYear65Line({ ...alex, currentAge: 66 }, 0, 'medicare', 2027, false)).toBeNull()
  })

  it('Cash Flows’ and Maps’ notes by year read the row’s own cover', () => {
    const meta = { people: ([0, 1] as const).map((i) => tablePerson(seed('birthmonthhealth'), i, [61, 59][i]!, 95)), startCalendarYear: START } as unknown as TableMeta
    expect(known.rows.flatMap((r) => turning65Notes(meta, r).map((n) => slots.cashFlowsYearNote(START + r.t, n)))).toEqual([
      '2030: B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.',
      '2032: B9 counts 9 months of marketplace cover for Sam, then 3 months of Medicare.',
    ])
  })
})

describe('Health Care’s Medicare notes', () => {
  const BARS = 'In a year like that, the bars show those months, not a full year’s price for the person named.'
  const blankLine = (whose: string, mid: string, year: number): string =>
    `While ${whose} birth month is blank, B9 counts ${mid} on Medicare for all of ${year}. The months before the birthday can cost more or less than that. Add the month under Profile → Family.`
  const bothBlank = (counted: string): string =>
    `Both birth months are blank. So B9 counts ${counted}. The months before those birthdays can cost more or less than that. Add both birth months under Profile → Family.`
  const ALEX_THEN_SAM = bothBlank('Alex on Medicare for all of 2030, and Sam for all of 2032')
  /** The lines about the year someone turns 65, in the page's order. */
  const about65 = (v: HealthCareView): readonly string[] => {
    if (v.kind !== 'charts') throw new Error(`expected charts, got: ${v.words}`)
    return v.notes.find((g) => g.id === 'medicare')!.lines.filter((l) => l === BARS || /^While .* birth month is blank|^Both birth months are blank|^In \d{4}, B9 counts \d+ months? of/.test(l))
  }
  const page = { estimate: [], conversionCounter: { kind: 'none' as const }, steady: { kind: 'loading' as const }, todayEpochDay: 20_800, sincePlanBuilt: 0, refiguring: false, timeAxis: 'ages' as const }
  const retired = (d: ScenarioDraft): readonly string[] =>
    about65(healthCareView({ ...page, answer: { kind: 'headline', draft: d as never, readout: run(d).readout, taxAware: undefined, depletionYears: [-1] } }))
  const agedIn2026 = (ages: readonly [number, number]): ScenarioDraft =>
    ({ ...seed('health'), health: { ...seed('health').health, irmaaMagiSeed: [90_000, 90_000] }, people: seed('health').people.map((p, i) => ({ ...p, currentAge: ages[i]!, birthYear: START - ages[i]! })) }) as unknown as ScenarioDraft

  it('both turning 65 in one year: a line for each, and once what the bars hold', () => {
    expect(retired(withMonths(agedIn2026([61, 61]), [6, 10]))).toEqual([
      'In 2030, B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.',
      'In 2030, B9 counts 9 months of marketplace cover for Sam, then 3 months of Medicare.',
      BARS,
    ])
  })

  it('a blank month says B9 counts that whole year on Medicare, for whoever’s it is, and one line for the two', () => {
    expect(retired(seed('health'))).toEqual([ALEX_THEN_SAM])
    expect(retired(agedIn2026([61, 61]))).toEqual([bothBlank('the two of you on Medicare for all of 2030')])
    expect(retired(withMonths(seed('health'), [6, undefined]))).toEqual([
      'In 2030, B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.', BARS, blankLine('Sam’s', 'Sam', 2032),
    ])
    // January has no months before it, and nobody asked for a price for someone 65 in the plan's first year.
    expect(retired(withMonths(seed('health'), [1, 1]))).toEqual([])
    expect(retired(agedIn2026([65, 59]))).toEqual([blankLine('Sam’s', 'Sam', 2032)])
    // A plan moved into the year Alex turns 65 holds a price for those months, so Alex's month is asked for in the same one line.
    const moved = DEV_SEEDS.moved65 as ScenarioDraft
    const blank = moved.people.map(({ birthMonth: _month, ...p }) => p)
    expect(retired({ ...moved, people: blank } as unknown as ScenarioDraft)).toEqual([bothBlank('Alex on Medicare for all of 2027, and Sam for all of 2031')])
  })

  it('COBRA then the marketplace, and a former employer’s plan until Medicare: the same line, and those months are never called marketplace cover', () => {
    expect(retired(seed('healthcobra'))).toEqual([ALEX_THEN_SAM])
    expect(retired(withMonths(seed('healthcobra'), [6, 10]))).toEqual([
      'In 2030, B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.',
      'In 2032, B9 counts 9 months of cover before Medicare for Sam, then 3 months of Medicare.',
      BARS,
    ])
    // Nobody on the marketplace, so no marketplace price at all: the line still speaks.
    const { enrolledPremiumMonthlyToday: _plan, slcspMonthlyToday: _benchmark, ...health } = seed('healthcobra').health
    const former = { kind: 'former-employer', premiumMonthlyToday: 420 } as const
    expect(retired({ ...seed('healthcobra'), health: { ...health, preMedicareCoverByPerson: [former, former] } })).toEqual([ALEX_THEN_SAM])
  })

  it('with someone working, only where bought cover would have filled those months', () => {
    // Sam turns 65 in 2027, the year after the main jobs end; Alex, 60, goes on for four years. Alex's plan covers both of them to
    // 2030, or neither, and then marketplace cover starts in 2027.
    const lines = (coversBoth: boolean): readonly string[] => {
      const plan = DEV_SEEDS.datetwostops as ScenarioDraft
      const people = plan.people.map((p, i) => ({ ...p, currentAge: [60, 64][i]!, birthYear: START - [60, 64][i]! }))
      const d = { ...plan, people, laterStop: { personIndex: 0, years: 4, payReal: 15_000, coversBoth }, health: { ...plan.health, irmaaMagiSeed: [90_000, 90_000] } } as unknown as ScenarioDraft
      const at = simulate(buildCandidateParams(buildDateInput(d)!, 1, 60), 7, { healthReadout: true })
      if (at.indeterminate || at.infeasible) throw new Error(at.reason)
      const readout = at.distribution.healthReadout!
      expect(readout.byPerson![1]!.years[1]!.medicareFraction, '[non-vacuity] Sam is on Medicare in 2027').toBeGreaterThan(0)
      const atDate = { offsetYears: 1, track: 'lifestyle' as const, depletionYears: [-1], health: { readout, lifetimeNetPremiumReal: [0], lifetimeMedicareCostReal: [0] } }
      return about65(healthCareView({ ...page, answer: { kind: 'date', draft: d as never, atDate, typed: false, provisional: false } }))
    }
    expect(lines(false)).toEqual([bothBlank('Sam on Medicare for all of 2027, and Alex for all of 2031')])
    expect(lines(true)).toEqual([blankLine('Alex’s', 'Alex', 2031)])
  })
})

describe('a plan that fills to the marketplace limit', () => {
  const absent = (d: ScenarioDraft) => lineYearAbsences(buildSpineParams(d), 'marketplace-limit')[6]

  it('“B9 counts that whole year on Medicare” is for a blank month; a known month has the limit, and January has nothing to lose', () => {
    // 2032, the year Sam turns 65 and nobody is under 65 after it.
    expect(absent(seed('healthline'))).toEqual({ kind: 'all-medicare', turning65: [1] })
    expect(absent(withMonths(seed('healthline'), [undefined, 10]))).toBeNull()
    expect(absent(withMonths(seed('healthline'), [undefined, 1]))).toEqual({ kind: 'all-medicare', turning65: [] })
  })

  it('the tile leaves out a year someone turns 65 only while their month is blank', () => {
    const years = (d: ScenarioDraft) => marketplaceLineFillFor(d, null)!.turning65Years
    expect(years(seed('healthline'))).toEqual([2030, 2032])
    expect(years(withMonths(seed('healthline'), [6, undefined]))).toEqual([2032])
  })
})
