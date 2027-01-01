/**
 * The answer with cash grown as bonds, beside the one now (`cashBefore.ts`): which run is asked for, who sees it, and every
 * state's sentence. The states' years are typed by hand; no run is made here but the retired one's.
 */
import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import type { DateBand, DateTrackOutcome, SimulationResult } from '@shared/model'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import type { DatesOutcome, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { DEV_SEEDS } from '../../devSeeds'
import { cashBeforeAsk, cashBeforeView, showsCashBefore, type CashBeforeGot } from '../cashBefore'

const RETIRED: ScenarioDraft = DEV_SEEDS.retired
const WORKING: ScenarioDraft = DEV_SEEDS.dateborder
const Y = WORKING.startCalendarYear

const at = (offsetYears: number | null): DateTrackOutcome =>
  (offsetYears === null ? { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] } : { kind: 'confirmed-date', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as DateTrackOutcome
const dates = (essentials: number | null, full: number | null): DatesOutcome => {
  const on = full ?? essentials
  return { kind: 'dates', floor: at(essentials), lifestyle: at(full), tier: 'final', windowTopYears: 10, seed: 7, ...(on !== null ? { band: { offsetYears: on, track: full !== null ? 'lifestyle' : 'floor' } as DateBand } : {}) } as DatesOutcome
}
const dateAnswer = (outcome: DatesOutcome, tier: 'final' | 'provisional' = 'final'): ModelAnswer => ({ kind: 'date', outcome, tier, draft: WORKING, inputKey: 'k' })
const words = (before: DatesOutcome, now: DatesOutcome) => cashBeforeView(WORKING, dateAnswer(now), true, { key: 'k', kind: 'date', outcome: before })

describe('the run asked for', () => {
  it('someone still working: the plan’s own date search on its own seed, with the cash taken off and nothing else', () => {
    const ask = cashBeforeAsk(dateAnswer(dates(3, 4)))
    const plan = buildDateInput(WORKING)!
    expect(plan.params.cash, 'premise: the plan holds cash').toBeDefined()
    if (ask?.kind !== 'date') throw new Error('[test] no search')
    expect([ask.key, ask.seed]).toEqual(['k', 7])
    expect('cash' in ask.input.params).toBe(false)
    expect({ ...ask.input, params: { ...ask.input.params, cash: plan.params.cash } }).toEqual(plan)
  })

  it('nothing beside a provisional answer', () => {
    expect(cashBeforeAsk(dateAnswer(dates(3, 4), 'provisional'))).toBeNull()
  })
})

describe('who sees it', () => {
  const mixOf = (d: ScenarioDraft, stockPct: number, bondPct: number, cashPct: number): ScenarioDraft => ({ ...d, enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, manualBlend: { kind: 'exact', stockPct, bondPct, cashPct } as const })) })

  it('a plan with cash; not one with none, nor one with only a fund’s own fraction of a percent', () => {
    expect(showsCashBefore(RETIRED)).toBe(true)
    expect(showsCashBefore(mixOf(RETIRED, 60, 40, 0))).toBe(false)
    expect(buildDateInput(DEV_SEEDS.date)!.params.cash!.weight, 'premise: the fund holds some').toBeGreaterThan(0)
    expect(showsCashBefore(DEV_SEEDS.date)).toBe(false)
  })

  it('a plan with none today whose mix shifts into some', () => {
    expect(showsCashBefore({ ...mixOf(RETIRED, 80, 20, 0), mixPath: { stockPct: 40, bondPct: 40, cashPct: 20, byYear: RETIRED.startCalendarYear + 10 } })).toBe(true)
  })
})

describe('the words, someone still working', () => {
  it('the same date, a sooner one with why, and a later one', () => {
    expect(words(dates(3, 4), dates(3, 4))!.words).toEqual([slots.cashBeforeSame({ year: Y + 4 })])
    expect(words(dates(3, 5), dates(3, 4))!.words).toEqual([slots.cashBeforeMoved({ year: Y + 4 }, { year: Y + 5 }), copy.cashBeforeSooner])
    expect(words(dates(3, 4), dates(3, 5))!.words).toEqual([slots.cashBeforeMoved({ year: Y + 5 }, { year: Y + 4 }), copy.cashBeforeLater])
  })

  it('no date before, no date now, and none either way', () => {
    expect(words(dates(3, null), dates(3, 9))!.words).toEqual([slots.cashBeforeGained({ year: Y + 9 })])
    expect(words(dates(3, 9), dates(3, null))!.words).toEqual([slots.cashBeforeLost({ year: Y + 9 })])
    expect(words(dates(null, null), dates(null, null))!.words).toEqual([copy.cashBeforeNone])
  })

  it('the essentials’ date: named alone where it is the only one, moved or not, and under a full date that stood still', () => {
    expect(words(dates(6, null), dates(6, null))!.words).toEqual([slots.cashBeforeUnder('essentials', Y + 6, Y + 6)])
    expect(words(dates(6, null), dates(5, null))!.words).toEqual([slots.cashBeforeUnder('essentials', Y + 6, Y + 5)])
    expect(words(dates(3, 4), dates(2, 4))!.words).toEqual([slots.cashBeforeSame({ year: Y + 4 }), slots.cashBeforeUnder('essentials', Y + 3, Y + 2)])
  })

  it('with a spending style read, the full date without it is never named: only the dates the home page shows', () => {
    const styled = (o: DatesOutcome, y: number | null): DatesOutcome => ({ ...o, rule: { kind: 'read', style: 'guardrails', track: at(y), facts: [] } }) as unknown as DatesOutcome
    expect(words(styled(dates(3, 8), 9), styled(dates(3, 7), 9))!.words).toEqual([slots.cashBeforeSame({ year: Y + 9 })])
    expect(words(styled(dates(3, 8), null), styled(dates(3, 8), null))!.words).toEqual([slots.cashBeforeUnder('essentials', Y + 3, Y + 3)])
  })

  it('waits for the plan, then for the search; a result for an older answer is no answer; a failure says so', () => {
    const now = dateAnswer(dates(3, 4))
    const old: CashBeforeGot = { key: 'older', kind: 'date', outcome: dates(3, 5) }
    expect(cashBeforeView(WORKING, now, false, null)).toEqual({ kind: 'waiting', words: [copy.cashBeforeWaitingAnswer] })
    for (const got of [null, old]) expect(cashBeforeView(WORKING, now, true, got)).toEqual({ kind: 'waiting', words: [copy.cashBeforeWaitingDate] })
    expect(cashBeforeView(WORKING, now, true, { key: 'k', kind: 'failed' })).toEqual({ kind: 'failed', words: [copy.cashBeforeFailedDate] })
  })
})

describe('the words, everyone retired', () => {
  const run = (draft: ScenarioDraft, cash: boolean): SimulationResult => {
    const { cash: held, ...bare } = buildSpineParams(draft)!
    const wire = fromWire(runEngine({ ...bare, ...(cash ? { cash: held! } : {}), paths: 400 }, 11, {}))
    if (!wire.ok) throw new Error(`[test] ${wire.reason}`)
    return wire.result
  }
  const answer = (draft: ScenarioDraft, result: SimulationResult): ModelAnswer => ({ kind: 'headline', result, tier: 'final', draft, inputKey: 'k' })
  const said = (draft: ScenarioDraft, now: SimulationResult, before: SimulationResult) => cashBeforeView(draft, answer(draft, now), true, { key: 'k', kind: 'odds', result: before })!.words
  const withCount = (r: SimulationResult, value: number): SimulationResult => ({ ...r, headline: { ...r.headline, xOfTen: { ...r.headline.xOfTen, value } } })

  it('one count said once where both runs print the same, both where they part', () => {
    const r = run(RETIRED, true)
    expect(said(RETIRED, withCount(r, 8), withCount(r, 8))).toEqual([slots.cashBeforeOddsSame(slots.xOfTen(8))])
    expect(said(RETIRED, withCount(r, 8), withCount(r, 7))).toEqual([slots.cashBeforeOddsMoved(slots.xOfTen(8), slots.xOfTen(7))])
  })

  it('a plan with a spending style reads the count with the style, the one its home page shows', () => {
    const d = DEV_SEEDS.budgetguardrails
    const now = run(d, true)
    if (now.ruleSummary?.kind !== 'read') throw new Error('[test] the style was not read')
    const styled = now.ruleSummary.headline.xOfTen.value
    expect(styled, 'premise: the style moves the count').not.toBe(now.headline.xOfTen.value)
    expect(said(d, now, now)).toEqual([slots.cashBeforeOddsSame(slots.xOfTen(styled))])
  })
})

describe('the words where they typed when they stop', () => {
  const typedAnswer = (without: readonly number[], style?: readonly number[]): DatesOutcome => {
    const track = (bounds: readonly number[]): DateTrackOutcome => {
      const curve = bounds.map((b, offsetYears) => ({ offsetYears, survivalFraction: b, quantizedLowerBound: b, clears: b >= 0.85 }))
      return { kind: 'at-typed-stop', atStop: curve[1]!, outcomeState: 'borderline', curve }
    }
    const facts = without.map(() => ({ style: 'guardrails', futures: 100, yearBelowPlanFutures: 0 }))
    return {
      ...dates(null, null),
      floor: track(without),
      lifestyle: track(without),
      band: { offsetYears: 1, track: 'lifestyle' } as unknown as DateBand,
      ...(style === undefined ? {} : { rule: { kind: 'read', style: 'guardrails', track: track(style), facts } as unknown as DatesOutcome['rule'] }),
    } as DatesOutcome
  }

  it('the count at that stop both ways, and never a date', () => {
    expect(words(typedAnswer([0.5, 0.6]), typedAnswer([0.5, 0.7]))!.words).toEqual(['Your money lasts in 7 of 10 futures. With cash grown as bonds, it would last in 6 of 10 futures.'])
    expect(words(typedAnswer([0.5, 0.7]), typedAnswer([0.5, 0.7]))!.words).toEqual(['Your money lasts in 7 of 10 futures. With cash grown as bonds, the count would be the same.'])
  })

  it('with a style, the style’s count: the one the page above leads with', () => {
    const styled: ScenarioDraft = { ...WORKING, spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle! }
    const now = typedAnswer([0.5, 0.6], [0.6, 0.8])
    const view = cashBeforeView(styled, { kind: 'date', outcome: now, tier: 'final', draft: styled, inputKey: 'k' }, true, { key: 'k', kind: 'date', outcome: typedAnswer([0.5, 0.6], [0.6, 0.7]) })
    expect(view!.words).toEqual(['Your money lasts in 8 of 10 futures. With cash grown as bonds, it would last in 7 of 10 futures.'])
  })

  it('while it is worked out', () => {
    expect(cashBeforeView(WORKING, dateAnswer(typedAnswer([0.5, 0.7])), true, null)!.words).toEqual(['B9 is working out your odds with cash grown as bonds. It can take a few minutes.'])
  })
})
