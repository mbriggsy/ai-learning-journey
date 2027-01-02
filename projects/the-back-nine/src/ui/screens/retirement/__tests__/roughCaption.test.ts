import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { roughMarketScores, roughWindow, ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import { shillerJointZSeries } from '@engine/validation/blockBootstrap'
import { buildTableBase } from '@intake/intakeMap'
import { marketFor } from '@intake/ownRates'
import type { DateSearchOutcome, OwnRates } from '@shared/model'
import { DEV_SEEDS } from '../../../devSeeds'
import { slots } from '../../../copy'
import { marketCaption } from '../../../workbench/marketWords'
import { tableRequestsOn, type TableMeta } from '../../../workbench/tableRun'
import { firstRetiredT, roughCaption, roughDropStart, roughPlacement, type RoughYears } from '../analysisRuns'

/**
 * The rough market's caption (section R of U10's fix round 2; the council of 2026-12-14, `wf_fda96909-e52`): keyed per
 * run on k = `firstRetiredT(meta)`. k = 0 keeps today's sentence word for word; a run still working when history's first
 * year lands says where that year, history's 1973–74 stock market drop and its stop year fall, never "the worst start
 * for a retiree" (the run reads history from its own first year, working years included). Every expected sentence is
 * typed by hand.
 */

const YEARS: RoughYears = { start: 1966, end: 1995, years: 30, dropStart: 1973 }
const BASE = { people: [{ label: 'Alex' }, { label: 'Sam' }] } as unknown as TableMeta
const spine = (start = 2026): TableMeta => ({ ...BASE, route: 'spine', startCalendarYear: start }) as TableMeta
const dated = (stopYear: number, start = 2026, stopFrom: 'answer' | 'lever' = 'answer'): TableMeta => ({ ...BASE, route: 'dated', startCalendarYear: start, stopYear, stopFrom }) as TableMeta

const TODAY =
  'One future, in a rough market, with middle lifespans. The market repeats history’s 1966 to 1995, scaled to your plan’s returns. Those were the worst 30 years to live on savings held half in stocks. Markets can do worse. After those 30 years the market is steady.'
const HEAD = 'One future, in a rough market, with middle lifespans. From 2026, the market repeats history’s 1966 to 1995, scaled to your plan’s returns.'
const TAIL = 'Markets can do worse. After 2055 the market is steady.'

describe('the rough window’s drop, from the committed series', () => {
  it('the window’s two worst stock years in a row are history’s 1973 and 1974 (the decision record’s “1973–74 fall”), found from the scores, never typed', () => {
    const { startYear } = roughWindow()
    expect(startYear).toBe(1966)
    expect(roughDropStart(startYear, roughMarketScores(ROUGH_WINDOW_YEARS).stockZ)).toBe(1973)
  })

  it('the lowest summed pair wins, ties to the earlier', () => {
    expect(roughDropStart(2000, [0, -1, -1, 0, -1, -1])).toBe(2001)
    expect(roughDropStart(2000, [0, 0, -3, 1, -4, 0])).toBe(2004)
    expect(roughDropStart(2000, [1, -2, 0, -2, 0]), 'three pairs tie at -2: the earliest').toBe(2001)
  })
})

describe('a plan with growth of its own', () => {
  const MOVED = ' B9 measures these years against an average year. So the growth you entered changes this market too.'
  const at = (ownRates: OwnRates): TableMeta => ({ ...spine(), ownMarket: marketFor({ ownRates }) })

  it('says so after the caption, for the rough, strong and crash markets, and never for his inflation alone', () => {
    expect(roughCaption([{ name: 'Your plan', meta: at({ bondPct: 4.5 }) }], YEARS, 'page')).toBe(TODAY + MOVED)
    expect(roughCaption([{ name: 'Your plan', meta: at({ inflationPct: 2 }) }], YEARS, 'page')).toBe(TODAY)
    const had = { steady: () => 'steady', rough: () => 'rough' }
    for (const market of ['strong', 'crash'] as const) {
      const words = (meta: TableMeta) => marketCaption(market, [{ name: 'Your plan', meta }], had)
      expect(words(at({ stockPct: 9 })), market).toMatch(new RegExp(`${MOVED}$`))
      expect(words(spine()), market).not.toContain(MOVED)
    }
  })

  it('a cost alone names the cost, never growth he entered, and the flat market is flat after it', () => {
    const COSTS = ' B9 measures these years against an average year, after your fund and adviser costs.'
    const costing: TableMeta = { ...spine(), ownMarket: marketFor({ investingCostPct: 0.5 }), investingCostPct: 0.5 }
    const both: TableMeta = { ...costing, ownMarket: marketFor({ investingCostPct: 0.5, ownRates: { stockPct: 9 } }) }
    const prices: TableMeta = { ...costing, ownMarket: marketFor({ investingCostPct: 0.5, ownRates: { inflationPct: 2 } }) }
    const rough = (meta: TableMeta) => roughCaption([{ name: 'Your plan', meta }], YEARS, 'page')
    expect(rough(costing)).toBe(TODAY + COSTS)
    expect(rough(prices)).toBe(TODAY + COSTS)
    expect(rough(both)).toBe(TODAY + MOVED + COSTS)
    const flat = (meta: TableMeta) => marketCaption('flat', [{ name: 'Your plan', meta }], { steady: () => '', rough: () => '' })
    expect(flat(costing)).toContain('earn nothing after inflation and your costs, every year.')
    expect(flat(spine())).toContain('earn nothing after inflation, every year.')
  })

  it('a table run on a plan with a cost carries that market and the cost, and on any other plan neither', () => {
    const metaFor = (d: typeof DEV_SEEDS.retired) => {
      const base = buildTableBase(d, undefined, 'entered')
      if (base.kind !== 'run') throw new Error('[test setup] no base')
      return tableRequestsOn(d, base, d).meta
    }
    const held = metaFor({ ...DEV_SEEDS.retired, investingCostPct: 0.5 })
    // 1.05 x 0.995 = 1.04475.
    expect([held.investingCostPct, held.ownMarket?.stock.mean]).toEqual([0.5, 0.04475])
    for (const d of [DEV_SEEDS.retired, { ...DEV_SEEDS.retired, investingCostPct: 0 }]) {
      expect(metaFor(d)).not.toHaveProperty('ownMarket')
      expect(metaFor(d)).not.toHaveProperty('investingCostPct')
    }
  })

  it('the crash’s fall is worked out from his own market: better growth makes it a little smaller', () => {
    const pct = (meta: TableMeta) => Number(/(\d+)%/.exec(marketCaption('crash', [{ name: 'Your plan', meta }], { steady: () => '', rough: () => '' }))![1])
    expect(pct(at({ stockPct: 15 }))).toBeLessThan(pct(spine()))
  })
})

describe('roughCaption, k = 0: today’s sentence word for word', () => {
  it('the all-retired route, a stop this year, and two runs both retired from row one', () => {
    expect(roughCaption([{ name: 'Your plan', meta: spine() }], YEARS, 'tab')).toBe(TODAY)
    expect(roughCaption([{ name: 'Your plan', meta: dated(2026) }], YEARS, 'page')).toBe(TODAY)
    expect(roughCaption([{ name: 'Your plan', meta: spine() }, { name: 'New what-if', meta: spine() }], YEARS, 'tab')).toBe(TODAY)
    expect(TODAY).toBe(slots.workbenchRoughWhat(1966, 1995, 30))
  })
})

describe('roughCaption, a plan still working (k > 0)', () => {
  it('k = 9 (`date` and `dateguardrails` at 2035): history’s 1966 falls in 2026, the drop on 2033 and 2034, the stop year in 1975 after it', () => {
    const p = roughPlacement(dated(2035), YEARS)
    expect(p).toEqual({ k: 9, kMeets: 1975, kVsDrop: 'after', startLandsOn: 2026, dropHistory: [1973, 1974], dropLandsOn: [2033, 2034], windowEndsIn: 2055, stopYear: 2035, lastOfTwo: false, stopMeets: 1975, stopVsDrop: 'after' })
    expect(roughCaption([{ name: 'Your plan', meta: dated(2035) }], YEARS, 'tab')).toBe(
      `${HEAD} The 1973–74 stock market drop lands on 2033 and 2034. You stop working in 2035 (history’s 1975), after the drop. ${TAIL}`,
    )
    // No word names a person: one person's plan reads the same.
    const solo = { ...dated(2035), people: [{ label: 'Alex' }] } as unknown as TableMeta
    expect(roughCaption([{ name: 'Your plan', meta: solo }], YEARS, 'tab')).toBe(roughCaption([{ name: 'Your plan', meta: dated(2035) }], YEARS, 'tab'))
    // Never the retiree's worst start, never "this year".
    expect(roughCaption([{ name: 'Your plan', meta: dated(2035) }], YEARS, 'tab')).not.toMatch(/worst|this year|kinder|harsher/i)
  })

  it('the stop year against the drop: before it, its first year, its second year, after it', () => {
    const stop = (year: number) => roughCaption([{ name: 'Your plan', meta: dated(year) }], YEARS, 'page').split(' You stop working')[1]
    // Before the drop: the drop comes after the stop, said so (U10's small read, R-W2 fork (b)), placement only.
    expect(stop(2030)).toBe(' in 2030 (history’s 1970), and the drop comes after that. Markets can do worse. After 2055 the market is steady.')
    expect(stop(2032)).toBe(' in 2032 (history’s 1972), and the drop comes after that. Markets can do worse. After 2055 the market is steady.')
    // An aged plan: the drop's landing years move with row one.
    expect(roughCaption([{ name: 'Your plan', meta: dated(2028, 2024) }], YEARS, 'page')).toContain('You stop working in 2028 (history’s 1970), and the drop comes after that.')
    expect(stop(2033)).toBe(' in 2033 (history’s 1973), the drop’s first year. Markets can do worse. After 2055 the market is steady.')
    expect(stop(2034)).toBe(' in 2034 (history’s 1974), the drop’s second year. Markets can do worse. After 2055 the market is steady.')
    expect(stop(2036)).toBe(' in 2036 (history’s 1976), after the drop. Markets can do worse. After 2055 the market is steady.')
  })

  it('a stop past the window’s 30 years (no stop reaches it today: the date window tops out at 10 years): the window’s end, before work stops, and no history year met', () => {
    expect(DATE_OFFSET_WINDOW_TOP, '[guard] the date window is shorter than the rough window, so this branch is a guard').toBeLessThan(ROUGH_WINDOW_YEARS)
    const p = roughPlacement(dated(2058), YEARS)
    expect([p.k, p.stopMeets, p.stopVsDrop, p.windowEndsIn]).toEqual([32, null, 'past', 2055])
    expect(roughCaption([{ name: 'Your plan', meta: dated(2058) }], YEARS, 'tab')).toBe(
      `${HEAD} The 1973–74 stock market drop lands on 2033 and 2034. You stop working in 2058, after those 30 years end. ${TAIL}`,
    )
    // The last window year itself still meets history.
    expect(roughPlacement(dated(2055), YEARS)).toMatchObject({ k: 29, stopMeets: 1995, stopVsDrop: 'after' })
    expect(roughPlacement(dated(2056), YEARS)).toMatchObject({ k: 30, stopMeets: null, stopVsDrop: 'past' })
  })

  it('two runs that stop in one year: one stop, no names; in different years: each named, the gap line, the odds pointed at by place', () => {
    const one = roughCaption(
      [
        { name: 'New what-if', meta: dated(2035, 2026, 'lever') },
        { name: 'Your plan', meta: dated(2035) },
      ],
      YEARS,
      'tab',
    )
    expect(one).toBe(roughCaption([{ name: 'Your plan', meta: dated(2035) }], YEARS, 'tab'))
    const apart = [
      { name: 'New what-if', meta: dated(2033, 2026, 'lever') },
      { name: 'Your plan', meta: dated(2035) },
    ]
    expect(roughCaption(apart, YEARS, 'tab')).toBe(
      `${HEAD} The 1973–74 stock market drop lands on 2033 and 2034. New what-if: you stop working in 2033 (history’s 1973), the drop’s first year. Your plan: you stop working in 2035 (history’s 1975), after the drop. These two stop at different points around that drop. That makes part of any gap between them. The odds on Probability compare them across many futures. ${TAIL}`,
    )
    expect(roughCaption(apart, YEARS, 'page')).toContain('. The odds on Retirement → Analysis → Probability compare them across many futures.')
    // One side stopping this year: its stop meets history's first year.
    expect(
      roughCaption(
        [
          { name: 'Your plan', meta: dated(2035) },
          { name: 'Stop now', meta: dated(2026, 2026, 'lever') },
        ],
        YEARS,
        'page',
      ),
    ).toBe(
      `${HEAD} The 1973–74 stock market drop lands on 2033 and 2034. Your plan: you stop working in 2035 (history’s 1975), after the drop. Stop now: you stop working in 2026 (history’s 1966), and the drop comes after that. These two stop at different points around that drop. That makes part of any gap between them. The odds on Retirement → Analysis → Probability compare them across many futures. ${TAIL}`,
    )
  })

  it('an aged plan: history’s first year lands on row one, the plan’s build year, never the wall clock’s', () => {
    expect(roughPlacement(dated(2033, 2024), YEARS)).toMatchObject({ k: 9, startLandsOn: 2024, dropLandsOn: [2031, 2032], stopMeets: 1975 })
  })
})

/** A dated run built the way the shell builds your plan's table: the date seed's own draft, its table base at a band
 *  offset, the table's own rough request (the store's date search itself is minutes long, so its band is set here). */
function datedRun(offsetYears: number) {
  const draft = DEV_SEEDS.date
  const outcome = { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome
  const base = buildTableBase(draft, outcome, 'entered')
  if (base.kind !== 'run') throw new Error(`no table base: ${base.reason}`)
  const { meta, views } = tableRequestsOn(draft, base, draft)
  if (views.rough.kind !== 'run') throw new Error('no rough run')
  return { meta, base, rough: views.rough.request }
}

describe('the placement is the engine’s own: the rough request’s scores, read from t = 0', () => {
  it('on `date` stopping 9 years out: index t of the run’s future holds history’s year 1966 + t, so the stop year’s row and the drop’s rows hold the years the words name', () => {
    const { meta, base, rough } = datedRun(9)
    expect(meta.stopYear).toBe(2035)
    const k = firstRetiredT(meta)
    expect(k, 'the first retired row is the table base’s stop offset').toBe(base.kind === 'run' ? base.stopOffsetYears : -1)
    // The request's future IS `roughMarketScores` over the run's horizon (`roughFuture`); `simulate` makes it the one
    // path's draws (simulate.ts, `named.stockZ`) and reads index t in sim year t from t = 0 (its year loop's `sRow[t]`).
    const future = rough.options?.namedFuture
    if (future === undefined) throw new Error('no named future')
    expect(future.stockZ).toEqual(roughMarketScores(rough.params.maxHorizonYears).stockZ)
    const years: RoughYears = { start: 1966, end: 1995, years: ROUGH_WINDOW_YEARS, dropStart: roughDropStart(1966, roughMarketScores(ROUGH_WINDOW_YEARS).stockZ) }
    const p = roughPlacement(meta, years)
    const joint = new Map(shillerJointZSeries().map((y) => [y.year, y]))
    const at = (calendarYear: number) => future.stockZ[calendarYear - meta.startCalendarYear]
    expect(at(p.startLandsOn), 'row one holds history’s 1966').toBe(joint.get(1966)!.zStock)
    expect(at(p.dropLandsOn[0]), '2033 holds history’s 1973').toBe(joint.get(1973)!.zStock)
    expect(at(p.dropLandsOn[1]), '2034 holds history’s 1974').toBe(joint.get(1974)!.zStock)
    expect(at(p.stopYear), 'the stop year holds history’s 1975').toBe(joint.get(p.stopMeets!)!.zStock)
    expect(p.stopMeets).toBe(1975)
    expect(future.stockZ[ROUGH_WINDOW_YEARS], 'after the window, steady').toBe(0)
    // The table's working rows are the years before the stop: a still-working year 0 is the one history's 1966 lands on.
    expect(rough.params.people.some((person) => person.retirementAge > person.currentAge), 'someone still works in row one').toBe(true)
  })
})
