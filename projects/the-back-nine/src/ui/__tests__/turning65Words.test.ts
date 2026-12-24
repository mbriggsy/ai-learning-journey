/**
 * The year someone turns 65 on the screens, where their birth month splits it (`src/engine/turning65.ts`): no page prints
 * its part-year premiums as a yearly price, says one of them is on Medicare all of it, or files its marketplace dollars under
 * Medicare. The seeds: `health` (Alex 61, Sam 59, all retired, every month blank) and `birthmonthhealth`, the same plan with
 * June and October in, so Alex splits 2030 (5 months, then 7) and Sam 2032 (9, then 3).
 */
import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture } from '@engine/simulate'
import { lineYearAbsences } from '@intake/conversionLines'
import { buildSpineParams } from '@intake/intakeMap'
import type { HealthReadout, LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { acaAnchor, composeHealthSheet, marketplaceLineFillFor, medicareAnchor, medicareEraYear, mixedYears } from '../healthSheetChrome'
import { peopleFromReadout, peopleFromRows } from '../screens/retirement/healthPeopleView'
import { turning65Line, turning65Notes } from '../turning65Words'
import { tablePerson, type TableMeta } from '../workbench/tableRun'

const START = 2026
const run = (d: ScenarioDraft): { readonly readout: HealthReadout; readonly rows: readonly LedgerYearRow[] } => {
  const params = buildSpineParams(d)!
  const one = { ...params, paths: 1 }
  const many = simulate({ ...params, paths: 60 }, 7, { healthReadout: true })
  const steady = simulate(one, 7, { ledgerRows: true, namedFuture: steadyFuture(one) })
  if (many.indeterminate || many.infeasible || steady.indeterminate || steady.infeasible) throw new Error('unexpected refusal')
  return { readout: many.distribution.healthReadout!, rows: steady.distribution.ledgerRows! }
}
const seed = (key: 'health' | 'healthline' | 'birthmonthhealth'): ScenarioDraft => {
  const d = DEV_SEEDS[key] as ScenarioDraft
  expect(d.startCalendarYear, '[non-vacuity] the years below are read off this start').toBe(START)
  return d
}
const withMonths = (d: ScenarioDraft, months: readonly (number | undefined)[]): ScenarioDraft =>
  ({ ...d, people: d.people.map((p, i) => ({ ...p, ...(months[i] === undefined ? {} : { birthMonth: months[i] }) })) }) as unknown as ScenarioDraft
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

  it('“one of you is on Medicare and the other still buys marketplace cover” is said of whole years alone', () => {
    const years = (r: HealthReadout) => mixedYears(r, false, START).map((m) => m.calendarYear)
    expect(years(blank.readout)).toEqual([2030, 2031])
    expect(years(known.readout)).toEqual([2031])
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
      expect(alex!.years.find((y) => y.year === 2030)!.point).toContain('Marketplace cover after the discount, then Medicare and the premiums beyond Part B')
      expect(sam!.years.find((y) => y.year === 2030)!.point).toContain('Marketplace cover, after the discount')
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

  it('Cash Flows’ and Maps’ notes by year read the row’s own cover', () => {
    const meta = { people: ([0, 1] as const).map((i) => tablePerson(seed('birthmonthhealth'), i, [61, 59][i]!, 95)), startCalendarYear: START } as unknown as TableMeta
    expect(known.rows.flatMap((r) => turning65Notes(meta, r).map((n) => slots.cashFlowsYearNote(START + r.t, n)))).toEqual([
      '2030: B9 counts 5 months of marketplace cover for Alex, then 7 months of Medicare.',
      '2032: B9 counts 9 months of marketplace cover for Sam, then 3 months of Medicare.',
    ])
    expect(copy.healthTurning65BarsMany).toBe('Those years’ bars show those months, not a full year’s price.')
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
