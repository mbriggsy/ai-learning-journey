/**
 * Gap 6's KTD11: the ONE helper that reads a line plan's years from the committed answer's rows, and the lines' names.
 */
import { describe, expect, it } from 'vitest'
import { CONVERSION_LINES, type LedgerLoopRow, type RothConversionLinePlan } from '@shared/model'
import { simulate } from '@engine/simulate'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { tableRunFor } from '../workbench/tableRun'
import { CONVERSION_LINE_NAME_KEY, conversionLineName, heldLineWindow, lineAbsentRuns, lineEchoWords, lineFillYears, lineYears, lineStretchesOf, rothGapYears, type CommittedPlanRows } from '../rothLinePlan'
import { linePlace, lineYearAbsences, lineYearsInRun, type LineAbsence } from '@intake/conversionLines'
import { buildSpineParams } from '@intake/intakeMap'
import type { DateSearchOutcome } from '@shared/model'

const LIMIT: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
const row = (t: number, kind?: RothConversionLinePlan['line'], conversion = 18_000): LedgerLoopRow =>
  ({ t, conversion, ...(kind !== undefined ? { lineFill: { kind, target: 86_000 } } : {}) }) as unknown as LedgerLoopRow

/** A seed's committed rows under a line plan, through the page's own request (`tableRunFor`, the steady future), with the
 *  run's own reading of why a year has no line (`meta.lineAbsences`, as the shell carries it). `offsetYears` answers the
 *  date route at that stop offset. */
function committedOf(draft: ScenarioDraft, offsetYears?: number): CommittedPlanRows {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run') throw new Error(`no run: ${run.kind}`)
  const ask = run.views.steady
  if (ask.kind !== 'run') throw new Error('the steady future was refused')
  const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { plan: draft.rothConversion, rows, startCalendarYear: run.meta.startCalendarYear, ...(run.meta.lineAbsences !== undefined ? { lineAbsences: run.meta.lineAbsences } : {}) }
}

describe('lineFillYears — the years a line plan fills to its line, from the committed rows', () => {
  const rows = [row(0, 'marketplace-limit'), row(1, 'marketplace-limit'), row(2, 'marketplace-limit'), row(3), row(4), row(5)]
  const committed: CommittedPlanRows = { plan: LIMIT, rows, startCalendarYear: 2026 }

  it('names the calendar years whose rows record the line (AE2: 2026 to 2028 of a six-year window)', () => {
    expect(lineFillYears(LIMIT, committed)).toEqual([2026, 2027, 2028])
  })

  it('a row that records another line is not this plan’s year', () => {
    expect(lineFillYears(LIMIT, { ...committed, plan: LIMIT, rows: [row(0, 'bracket-22'), row(1, 'marketplace-limit')] })).toEqual([2027])
  })

  it('no row records the line: an empty list (the plan converts nothing), never null', () => {
    expect(lineFillYears(LIMIT, { ...committed, rows: [row(0), row(1)] })).toEqual([])
  })

  it('a year with the line that converts under a dollar is not a fill year: lineYears names it apart (U11)', () => {
    const mixed = { ...committed, rows: [row(0, 'marketplace-limit', 0), row(1, 'marketplace-limit', 0.4), row(2, 'marketplace-limit', 1), row(3)] }
    expect(lineYears(LIMIT, mixed)).toEqual({ fills: [2028], none: [2026, 2027] })
    expect(lineFillYears(LIMIT, mixed)).toEqual([2028])
    expect(lineYears(LIMIT, { ...committed, rows: [row(0), row(1)] })).toEqual({ fills: [], none: [] })
    expect(lineYears(LIMIT, null)).toBeNull()
  })

  it('null when the rows are not in hand, or were run under another plan (never another run’s years)', () => {
    expect(lineFillYears(LIMIT, null)).toBeNull()
    expect(lineFillYears(LIMIT, undefined)).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: undefined })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { ...LIMIT, years: 5 } })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { annualAmountReal: 1, startYearOffset: 0, years: 6 } })).toBeNull()
  })
})

describe('the line plan’s echo on real seed rows: never a year it converts $0 named as converting (U11)', () => {
  it('surplus filling to the 12% top for fifteen years: its required withdrawals alone are over the top from 2035, so those years are named as converting nothing', () => {
    const draft: ScenarioDraft = { ...DEV_SEEDS.surplus, rothConversion: { line: 'bracket-12', startYearOffset: 0, years: 15 } }
    const committed = committedOf(draft)
    const ly = lineYears(draft.rothConversion as RothConversionLinePlan, committed)!
    expect(ly.fills).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034])
    expect(ly.none).toEqual([2035, 2036, 2037, 2038, 2039, 2040])
    // Independently of the helper: every none year's row converts nothing, every fill year's converts.
    for (const r of committed.rows) {
      const year = committed.startCalendarYear + r.t
      if (ly.none.includes(year)) expect(r.conversion).toBeLessThan(1)
      if (ly.fills.includes(year)) expect(r.conversion).toBeGreaterThanOrEqual(1)
    }
    expect(lineEchoWords(draft.rothConversion as RothConversionLinePlan, committed)).toBe(
      'Your plan converts as much as can fit under the top of the 12% tax bracket each year from 2026 to 2034. From 2035 to 2040 it converts nothing in the steady market.',
    )
  })

  it('retired filling to the 10% top over 2026 and 2027, whose income is already over it: converts nothing in any year, and says so', () => {
    const draft: ScenarioDraft = { ...DEV_SEEDS.retired, rothConversion: { line: 'bracket-10', startYearOffset: 0, years: 2 } }
    const committed = committedOf(draft)
    expect(lineYears(draft.rothConversion as RothConversionLinePlan, committed)).toEqual({ fills: [], none: [2026, 2027] })
    expect(lineEchoWords(draft.rothConversion as RothConversionLinePlan, committed)).toBe(
      slots.rothPlanEchoLine(copy.conversionLineBracket10, [], [2026, 2027]),
    )
    expect(slots.rothPlanEchoLine(copy.conversionLineBracket10, [], [2026, 2027])).toBe(
      'Your plan is set to convert as much as can fit under the top of the 10% tax bracket. In the steady market, it converts nothing in any year.',
    )
  })
})

// The register's Tier 2 *A line plan the tray holds doesn't say which years of its window it fills until it is applied*,
// its applied-window half (the U9 Caddie card, all seven seats): the window runs to 2033, the line ends with 2031, and no
// page said why. Each arm reads the run the page describes (the steady future's rows and the run's own reading), and checks
// the reason against the rows' own facts, never the helper's.
describe('why a line plan’s window runs past its line’s years (the applied window)', () => {
  const rowAt = (c: CommittedPlanRows, year: number) => c.rows.find((r) => c.startCalendarYear + r.t === year)!

  it('health filling to the marketplace limit from 2026 for eight years: 2032 is Sam’s 65th, counted whole on Medicare, and in 2033 both are on Medicare (the register’s case)', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 8 }
    const draft: ScenarioDraft = { ...DEV_SEEDS.health, rothConversion: plan }
    const c = committedOf(draft)
    expect(lineYears(plan, c)).toEqual({ fills: [2026, 2027, 2028, 2029, 2030, 2031], none: [] })
    expect(lineAbsentRuns(plan, c)).toEqual([
      { years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } },
      { years: [2033], reason: { kind: 'on-medicare', living: 'both' } },
    ])
    // The rows' own facts: both living, Medicare billed, no marketplace year priced, and Sam is 65 in 2032 (test setup).
    for (const year of [2032, 2033]) {
      const r = rowAt(c, year)
      expect(r.alive).toEqual([true, true])
      expect(r.premiums.medicare).toBeGreaterThan(0)
      expect(r.acaIncome).toBeUndefined()
      expect(r.lineFill).toBeUndefined()
    }
    expect(draft.people[1]!.currentAge! + (2032 - draft.startCalendarYear)).toBe(65)
    expect(lineEchoWords(plan, c)).toBe(
      'Your plan converts as much as can fit under the income limit for the marketplace discount each year from 2026 to 2031. In 2032 one of you turns 65. B9 counts that whole year on Medicare, so there’s no limit to fill up to then. But the months before the birthday are still marketplace cover. The real limit still applies to 2032’s income. In 2033 you’re both on Medicare, so there’s no marketplace limit to fill up to.',
    )
    // A couple who turn 65 the same year (`healthss`, both 62): "you both turn 65".
    const ss = committedOf({ ...DEV_SEEDS.healthss, rothConversion: { ...plan, years: 5 } })
    expect(lineAbsentRuns({ ...plan, years: 5 }, ss)).toEqual([
      { years: [2029], reason: { kind: 'turning-65', who: 'both' } },
      { years: [2030], reason: { kind: 'on-medicare', living: 'both' } },
    ])
  })

  it('health filling to the first Medicare line from 2026 for five years: no bill reads 2026’s or 2027’s income (the first, in 2030, reads 2028’s)', () => {
    const plan: RothConversionLinePlan = { line: 'medicare-1', startYearOffset: 0, years: 5 }
    const c = committedOf({ ...DEV_SEEDS.health, rothConversion: plan })
    expect(lineYears(plan, c)).toEqual({ fills: [2028, 2029, 2030], none: [] })
    expect(lineAbsentRuns(plan, c)).toEqual([{ years: [2026, 2027], reason: { kind: 'before-first-bill', billYear: 2030, incomeYear: 2028 } }])
    // The rows' own bills: none from 2026 to 2029, the first in 2030.
    expect([2026, 2027, 2028, 2029].map((y) => rowAt(c, y).premiums.medicare)).toEqual([0, 0, 0, 0])
    expect(rowAt(c, 2030).premiums.medicare).toBeGreaterThan(0)
    expect(lineEchoWords(plan, c)).toBe(
      'Your plan converts as much as can fit under the first Medicare surcharge line each year from 2028 to 2030. Medicare sets your first bill, in 2030, from 2028’s income. So 2026 and 2027 have no surcharge line to fill up to.',
    )
  })

  it('the date route (`date` stopping in 2029): working years first, in calendar order with the years it converts nothing', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 10 }
    const draft: ScenarioDraft = { ...DEV_SEEDS.date, rothConversion: plan }
    const c = committedOf(draft, 3)
    expect(lineAbsentRuns(plan, c)).toEqual([
      { years: [2026, 2027, 2028], reason: { kind: 'working', who: 'one-of-two' } },
      { years: [2033], reason: { kind: 'turning-65', who: 'one-of-two' } },
      { years: [2034, 2035], reason: { kind: 'on-medicare', living: 'both' } },
    ])
    // Test setup: Sam is already retired and Alex works to the stop; no marketplace year is priced while Alex works.
    expect(draft.people.map((p) => p.workStatus === 'retired')).toEqual([false, true])
    for (const year of [2026, 2027, 2028]) expect(rowAt(c, year).acaIncome).toBeUndefined()
    expect(lineEchoWords(plan, c)).toBe(
      'Your plan converts as much as can fit under the income limit for the marketplace discount each year from 2029 to 2030. From 2026 to 2028 one of you is still working. Your health cover comes through work, so there’s no marketplace limit to fill up to. From 2031 to 2032 it converts nothing in the steady market. In 2033 one of you turns 65. B9 counts that whole year on Medicare, so there’s no limit to fill up to then. But the months before the birthday are still marketplace cover. The real limit still applies to 2033’s income. From 2034 to 2035 you’re both on Medicare, so there’s no marketplace limit to fill up to.',
    )
    // Stopping in 2032 instead: Sam turns 65 in 2031 while Alex still works, so 2031 is never "cover through work" for
    // Sam (the review's finding; the row bills Sam's Medicare).
    const late = committedOf(draft, 6)
    expect(lineAbsentRuns(plan, late).slice(0, 2)).toEqual([
      { years: [2026, 2027, 2028, 2029, 2030], reason: { kind: 'working', who: 'one-of-two' } },
      { years: [2031], reason: { kind: 'working', who: 'one-other-on-medicare' } },
    ])
    expect(rowAt(late, 2031).premiums.medicare).toBeGreaterThan(0)
    expect(rowAt(late, 2030).premiums.medicare).toBe(0)
    // `dateshort` stopping in 2027: Sam is 66 and on Medicare from the start.
    const short = committedOf({ ...DEV_SEEDS.dateshort, rothConversion: { ...plan, years: 3 } }, 1)
    expect(lineAbsentRuns({ ...plan, years: 3 }, short)[0]).toEqual({ years: [2026], reason: { kind: 'working', who: 'one-other-on-medicare' } })
    expect(slots.linePlanWindowWhy([lineAbsentRuns({ ...plan, years: 3 }, short)[0]!])).toBe(
      'In 2026 one of you is still working and the other is on Medicare. Neither of you is on the marketplace, so there’s no marketplace limit to fill up to.',
    )
    // `dip` stopping in 2029: both still work, and the words say so.
    const dip = committedOf({ ...DEV_SEEDS.dip, rothConversion: plan }, 3)
    expect(lineAbsentRuns(plan, dip)[0]).toEqual({ years: [2026, 2027, 2028], reason: { kind: 'working', who: 'both' } })
  })

  it('healthgap late in the plan: once the older spouse has died in the steady market, the younger turns 65 and is on Medicare alone', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 20, years: 8 }
    const c = committedOf({ ...DEV_SEEDS.healthgap, rothConversion: plan })
    expect(lineAbsentRuns(plan, c)).toEqual([
      { years: [2051], reason: { kind: 'turning-65', who: 'one-of-two' } },
      { years: [2052, 2053], reason: { kind: 'on-medicare', living: 'one-of-two' } },
    ])
    for (const year of [2051, 2052, 2053]) expect(rowAt(c, year).alive.filter(Boolean)).toHaveLength(1)
    expect(slots.linePlanWindowWhy(lineAbsentRuns(plan, c).slice(1))).toBe(
      'From 2052 to 2053, in the steady market, one of you is on your own and on Medicare. So there’s no marketplace limit to fill up to.',
    )
  })

  it('a quote of $0 leaves no year on the marketplace and nobody working: no "still working" words (the review’s finding)', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
    const zero: ScenarioDraft = { ...DEV_SEEDS.health, health: { ...DEV_SEEDS.health.health, enrolledPremiumMonthlyToday: 0 }, rothConversion: plan }
    const c = committedOf(zero)
    expect(lineAbsentRuns(plan, c)).toEqual([])
    expect(lineEchoWords(plan, c)).toBe(slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [], []))
  })

  it('a window past the steady market’s last year names its middle lifespans, never the plan’s end (the review’s finding)', () => {
    const plan: RothConversionLinePlan = { line: 'bracket-22', startYearOffset: 20, years: 30 }
    const c = committedOf({ ...DEV_SEEDS.retired, rothConversion: plan })
    const last = c.startCalendarYear + Math.max(...c.rows.map((r) => r.t))
    // The rows stop short of the run's own last year: the steady future's lifespans ended them.
    expect(last - c.startCalendarYear + 1).toBeLessThan(c.lineAbsences!.years.length)
    const runs = lineAbsentRuns(plan, c)
    expect(runs).toHaveLength(1)
    expect(runs[0]!.reason).toEqual({ kind: 'outlived', lastYear: last, couple: true })
    expect(runs[0]!.years[0]).toBe(last + 1)
    expect(runs[0]!.years[runs[0]!.years.length - 1]).toBe(c.startCalendarYear + 20 + 30 - 1)
    expect(lineEchoWords(plan, c)).not.toMatch(/your plan runs through/)
    // A Medicare line that runs into those years says both halves in one sentence.
    const m2: RothConversionLinePlan = { line: 'medicare-2', startYearOffset: 0, years: 40 }
    const h = committedOf({ ...DEV_SEEDS.health, rothConversion: m2 })
    expect(slots.linePlanWindowWhy(lineAbsentRuns(m2, h).slice(-1))).toBe(
      'In the steady market, with its middle lifespans, the last of you lives through 2057. No Medicare bill there uses the income of 2056 and 2057. The years 2058 to 2065 aren’t in that future. They stay in your plan for a future where either of you lives longer.',
    )
  })

  // Constructed rows for the arms no seed reaches: each reason read off the rows' own fields.
  const LOOKBACK = 2
  const crow = (t: number, f: { line?: RothConversionLinePlan['line']; medicare?: number; aca?: number; alive?: boolean[]; ranOut?: boolean } = {}): LedgerLoopRow =>
    ({
      t,
      conversion: 10_000,
      premiums: { acaNet: 0, medicare: f.medicare ?? 0, irmaaSurcharge: 0, medicareExtras: 0 },
      alive: f.alive ?? [true, true],
      ranOut: f.ranOut ?? false,
      ...(f.aca !== undefined ? { acaIncome: f.aca } : {}),
      ...(f.line !== undefined ? { lineFill: { kind: f.line, target: 1 } } : {}),
    }) as unknown as LedgerLoopRow
  const meta = (line: RothConversionLinePlan['line'], years: readonly (LineAbsence | null)[]) => ({ line, years })

  it('a Medicare line after the last bill, and a year a death leaves unbilled, each say so; the money running out says so', () => {
    const plan: RothConversionLinePlan = { line: 'medicare-1', startYearOffset: 0, years: 8 }
    // Billed 0 to 3, nobody 4 and 5 (a death, the survivor not yet enrolled), billed 6 and 7; the rows end with 7.
    const billed = [1, 1, 1, 1, 0, 0, 1, 1]
    const rows = billed.map((b, t) => crow(t, { medicare: b * 3_000, ...(t + LOOKBACK < 8 && billed[t + LOOKBACK] === 1 ? { line: 'medicare-1' } : {}) }))
    const c: CommittedPlanRows = { plan, rows, startCalendarYear: 2040, lineAbsences: meta('medicare-1', billed.map(() => null)) }
    expect(lineAbsentRuns(plan, c)).toEqual([
      { years: [2042, 2043], reason: { kind: 'this-future' } },
      { years: [2046, 2047], reason: { kind: 'after-last-bill', billYear: 2047, incomeYear: 2045 } },
    ])
    expect(slots.linePlanWindowWhy(lineAbsentRuns(plan, c))).toBe(
      'In the steady market, that line doesn’t apply in 2042 and 2043, so there’s nothing to fill up to. Medicare sets the last bill in your plan, in 2047, from 2045’s income. So 2046 and 2047 have no surcharge line to fill up to.',
    )
    // The money runs out in 2043: the window's later years say so.
    const bracket: RothConversionLinePlan = { line: 'bracket-12', startYearOffset: 0, years: 6 }
    const ranOut: CommittedPlanRows = {
      plan: bracket,
      rows: [crow(0, { line: 'bracket-12' }), crow(1, { line: 'bracket-12' }), crow(2, { line: 'bracket-12' }), crow(3, { line: 'bracket-12', ranOut: true })],
      startCalendarYear: 2040,
      lineAbsences: meta('bracket-12', new Array(30).fill(null)),
    }
    expect(lineAbsentRuns(bracket, ranOut)).toEqual([{ years: [2044, 2045], reason: { kind: 'ran-out', year: 2043 } }])
  })

  it('a marketplace year priced under rules with no limit names those rules; a run with no such line anywhere adds nothing', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 2 }
    const rows = [crow(0, { aca: 90_000 }), crow(1, { aca: 90_000 })]
    const c: CommittedPlanRows = { plan, rows, startCalendarYear: 2026, lineAbsences: meta('marketplace-limit', [{ kind: 'no-limit-rules' }, { kind: 'no-limit-rules' }]) }
    expect(lineAbsentRuns(plan, c)).toEqual([{ years: [2026, 2027], reason: { kind: 'no-limit-rules' } }])
    expect(lineEchoWords(plan, c)).toBe(
      'Your plan is set to convert as much as can fit under the income limit for the marketplace discount. But it applies in no year, so your plan converts nothing. From 2026 to 2027 your plan uses the bigger discount. It has no income limit, so there’s nothing to fill up to.',
    )
    // Tax or health pricing off: the run has no such line in any year, so the plan's own words stand alone.
    const off: CommittedPlanRows = { ...c, rows: [crow(0), crow(1)], lineAbsences: meta('marketplace-limit', [{ kind: 'off' }, { kind: 'off' }]) }
    expect(lineAbsentRuns(plan, off)).toEqual([])
  })

  it('`healthcobra` filling to the marketplace limit from 2026: the COBRA years have no discount, so no limit, and both readers say why', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 4 }
    const draft: ScenarioDraft = { ...DEV_SEEDS.healthcobra, rothConversion: plan }
    const params = buildSpineParams(draft)!
    expect(lineYearsInRun(params, 'marketplace-limit'), 'Alex alone on the marketplace, 2028 and 2029').toEqual([2, 3])
    expect(lineYearAbsences(params, 'marketplace-limit').slice(0, 2)).toEqual([{ kind: 'no-discount' }, { kind: 'no-discount' }])
    // Sam's last years on a former employer's plan, once Alex is on Medicare: the same reason.
    expect(lineYearAbsences(params, 'marketplace-limit').slice(4, 6)).toEqual([{ kind: 'no-discount' }, { kind: 'no-discount' }])
    expect(linePlace(params, 'marketplace-limit', 0), 'never a $0 discount for such a year').toBeUndefined()
    expect(linePlace(params, 'marketplace-limit', 2)!.discount!).toBeGreaterThan(0)
    const why = [{ years: [2026, 2027], reason: { kind: 'no-discount' } }]
    expect(lineAbsentRuns(plan, committedOf(draft))).toEqual(why)
    expect(heldLineWindow(plan, params, 2026)).toEqual({ lineYears: [2028, 2029], absent: why })
    expect(lineEchoWords(plan, committedOf(draft))).toContain('From 2026 to 2027 neither of you can get the marketplace discount, so there’s no marketplace limit to fill up to.')
  })

  it('nothing is named without the run’s own reading for this plan’s line, or from another plan’s rows', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 2 }
    const rows = [crow(0), crow(1)]
    const reading = meta('marketplace-limit', [{ kind: 'all-medicare', turning65: [] }, { kind: 'all-medicare', turning65: [] }])
    expect(lineAbsentRuns(plan, { plan, rows, startCalendarYear: 2026, lineAbsences: reading })).toHaveLength(1)
    expect(lineAbsentRuns(plan, { plan, rows, startCalendarYear: 2026 }), 'no reading').toEqual([])
    expect(lineAbsentRuns(plan, { plan, rows, startCalendarYear: 2026, lineAbsences: { ...reading, line: 'medicare-1' } }), 'another line’s reading').toEqual([])
    expect(lineAbsentRuns(plan, { plan: { ...plan, years: 3 }, rows, startCalendarYear: 2026, lineAbsences: reading }), 'another plan’s rows').toEqual([])
    expect(lineAbsentRuns(plan, null)).toEqual([])
  })

  it('the run’s reading is the one lineYearsInRun takes its years from: a year has the line exactly where its reason is null', () => {
    for (const seed of [DEV_SEEDS.health, DEV_SEEDS.healthgap, DEV_SEEDS.retired, { ...DEV_SEEDS.health, enhancedSubsidies: true }] as ScenarioDraft[]) {
      const params = buildSpineParams(seed)
      for (const line of CONVERSION_LINES) {
        const reasons = lineYearAbsences(params, line)
        expect(lineYearsInRun(params, line)).toEqual(reasons.flatMap((r, t) => (r === null ? [t] : [])))
      }
    }
    // The health run's own reasons: the limit to 2031, everyone on Medicare from 2032; a Medicare line from 2028's income.
    const health = buildSpineParams(DEV_SEEDS.health)
    const limit = lineYearAbsences(health, 'marketplace-limit')
    expect(limit.slice(0, 8)).toEqual([null, null, null, null, null, null, { kind: 'all-medicare', turning65: [1] }, { kind: 'all-medicare', turning65: [] }])
    const medicare = lineYearAbsences(health, 'medicare-1')
    expect(medicare.slice(0, 3)).toEqual([{ kind: 'before-first-bill', firstIncomeSimYear: 2, lookback: 2 }, { kind: 'before-first-bill', firstIncomeSimYear: 2, lookback: 2 }, null])
    expect(medicare.slice(-2)).toEqual([{ kind: 'after-last-bill', lookback: 2 }, { kind: 'after-last-bill', lookback: 2 }])
    // Under the bigger discount's rules the marketplace years have no limit, and the later years are everyone on Medicare.
    const enhanced = lineYearAbsences(buildSpineParams({ ...DEV_SEEDS.health, enhancedSubsidies: true }), 'marketplace-limit')
    expect(enhanced.slice(0, 7)).toEqual([...new Array(6).fill({ kind: 'no-limit-rules' }), { kind: 'all-medicare', turning65: [1] }])
    expect(lineYearAbsences(null, 'marketplace-limit'), 'no run').toEqual([])
  })
})

describe('the lines’ names', () => {
  it('every line in the closed vocabulary has its own name (an exhaustive record, each name distinct)', () => {
    const names = CONVERSION_LINES.map(conversionLineName)
    expect(new Set(names).size).toBe(CONVERSION_LINES.length)
    expect(Object.keys(CONVERSION_LINE_NAME_KEY).sort()).toEqual([...CONVERSION_LINES].sort())
    expect(conversionLineName('bracket-22')).toBe(copy.conversionLineBracket22)
  })

  it('lineStretchesOf gives the stretches that fill to a line, of any plan', () => {
    const amount = { annualAmountReal: 1, startYearOffset: 6, years: 1 }
    expect(lineStretchesOf(LIMIT)).toEqual([LIMIT])
    expect(lineStretchesOf({ stretches: [LIMIT, amount] })).toEqual([LIMIT])
    expect(lineStretchesOf(amount)).toEqual([])
    expect(lineStretchesOf(null)).toEqual([])
    expect(lineStretchesOf(undefined)).toEqual([])
  })
})

describe('a plan of several stretches', () => {
  const row = (t: number, kind?: RothConversionLinePlan['line'], conversion = 18_000): LedgerLoopRow =>
    ({ t, conversion, ...(kind !== undefined ? { lineFill: { kind, target: 86_000 } } : {}) }) as unknown as LedgerLoopRow
  const early: RothConversionLinePlan = { line: 'bracket-22', startYearOffset: 0, years: 2 }
  const late: RothConversionLinePlan = { line: 'bracket-22', startYearOffset: 5, years: 2 }
  const plan = { stretches: [early, { annualAmountReal: 20_000, startYearOffset: 2, years: 1 }, late] }
  const committed: CommittedPlanRows = { plan, rows: [row(0, 'bracket-22'), row(1, 'bracket-22', 0), row(2), row(3, undefined, 0), row(4, undefined, 0), row(5, 'bracket-22', 0), row(6, 'bracket-22', 0)], startCalendarYear: 2026 }

  it('each stretch reads its own years alone, and only from rows its whole plan ran', () => {
    expect(lineYears(early, committed, plan)).toEqual({ fills: [2026], none: [2027] })
    expect(lineYears(late, committed, plan)).toEqual({ fills: [], none: [2031, 2032] })
    expect(lineYears(early, committed), 'asked as a plan of its own').toBeNull()
    expect(lineYears(early, { ...committed, plan: early }, plan), 'rows of another plan').toBeNull()
  })

  it('a stretch that converts nothing says so of its own years, never of the plan', () => {
    const words = lineEchoWords(late, committed, { plan, startCalendarYear: 2026 })
    expect(words).toBe(slots.rothStretchEchoLine(copy.conversionLineBracket22, 2031, 2032, [], [2031, 2032]))
    expect(words).not.toContain('any year')
    expect(lineEchoWords(early, null, { plan, startCalendarYear: 2026 })).toBe(slots.rothStretchEchoLine(copy.conversionLineBracket22, 2026, 2027, null))
  })

  it('names the years between stretches, and none for one stretch or two that touch', () => {
    expect(rothGapYears(plan, 2026)).toEqual([2029, 2030])
    expect(rothGapYears(early, 2026)).toEqual([])
  })

  it('the run carries why a year has no line for every line its stretches fill to, and one stretch’s run is as it was', () => {
    const d = DEV_SEEDS.healthline
    const two = { stretches: [{ line: 'marketplace-limit' as const, startYearOffset: 0, years: 3 }, { line: 'medicare-1' as const, startYearOffset: 4, years: 3 }] }
    const run = tableRunFor({ kind: 'headline', tier: 'final', draft: { ...d, rothConversion: two }, inputKey: 'k' } as unknown as ModelAnswer)
    const one = tableRunFor({ kind: 'headline', tier: 'final', draft: d, inputKey: 'k' } as unknown as ModelAnswer)
    if (run.kind !== 'run' || one.kind !== 'run') throw new Error('no run')
    expect([run.meta.lineAbsences?.line, run.meta.moreLineAbsences?.map((a) => a.line)]).toEqual(['marketplace-limit', ['medicare-1']])
    expect('moreLineAbsences' in one.meta).toBe(false)
  })

  it('through the app’s own calls: each stretch converts in its own years, a line year stays under its line, the years between convert nothing', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.health, rothConversion: { stretches: [{ annualAmountReal: 12_000, startYearOffset: 0, years: 2 }, { line: 'marketplace-limit', startYearOffset: 3, years: 2 }] } }
    const c = committedOf(d)
    const conv = c.rows.slice(0, 6).map((r) => Math.round(r.conversion))
    expect([conv[0], conv[1], conv[2], conv[5]]).toEqual([12_000, 12_000, 0, 0])
    for (const t of [3, 4]) {
      expect(conv[t]).toBeGreaterThan(0)
      expect(c.rows[t]!.acaIncome!).toBeLessThanOrEqual(c.rows[t]!.lineFill!.target)
    }
  })
})
