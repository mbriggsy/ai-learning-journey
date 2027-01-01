import { describe, expect, it } from 'vitest'
import {
  accountSources,
  buildDateInput,
  buildSpineParams,
  buildTableBase,
  sourceBalance,
} from '../intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS } from '@engine/dateSearch'
import type { DateBand, DateSearchOutcome, DateTrackOutcome, EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/**
 * The year-by-year table's data path, before any UI (workbench plan U7, KTD6, KTD9): the ONE account grouping the
 * engine's ledger balances are summed from, and the base builder that picks the run the table shows.
 */

const account = (kind: EnteredAccount['kind'], ownerIndex: number, valueToday: number, basis?: number): EnteredAccount =>
  ({ ...DEV_SEEDS.retired.enteredAccounts[0]!, kind, ownerIndex, valueToday, ...(basis !== undefined ? { basis } : {}) }) as EnteredAccount

/** AE1's household: two Roth IRAs with different owners, a traditional IRA each, a brokerage account and an HSA —
 *  every balance distinct, so a swapped or mis-bucketed account moves a sum. */
const AE1: ScenarioDraft = {
  ...DEV_SEEDS.retired,
  enteredAccounts: [
    account('roth-ira', 0, 101_000),
    account('traditional-ira', 0, 302_000),
    account('roth-ira', 1, 47_000),
    account('traditional-ira', 1, 113_000),
    account('brokerage', 0, 250_000, 180_000),
    account('hsa', 1, 9_000),
  ],
}

describe('accountSources — the one grouping', () => {
  it('AE1: one Roth source naming both Roth IRAs, a pre-tax source per person, each in the draft’s order', () => {
    const s = accountSources(AE1)
    expect(s.roth.map((a) => [a.index, a.ownerIndex])).toEqual([
      [0, 0],
      [2, 1],
    ])
    expect(s.pretaxByPerson.map((p) => p.map((a) => a.index))).toEqual([[1], [3]])
    expect(s.pretax.map((a) => a.index)).toEqual([1, 3])
    expect(s.taxable.map((a) => a.index)).toEqual([4])
    expect(s.hsa.map((a) => a.index)).toEqual([5])
  })

  it('each source opens the engine’s ledger at its accounts’ sum: the built overlay reads the same grouping', () => {
    const s = accountSources(AE1)
    const overlay = buildSpineParams(AE1)?.overlay
    expect(overlay).toBeDefined()
    expect(overlay!.buckets).toMatchObject({
      roth: sourceBalance(s.roth),
      pretax: sourceBalance(s.pretax),
      taxable: sourceBalance(s.taxable),
      hsa: sourceBalance(s.hsa),
    })
    expect(overlay!.pretaxByPerson).toEqual(s.pretaxByPerson.map(sourceBalance))
    // The figures themselves, so a grouping that agreed with itself but not with the household fails too.
    expect([sourceBalance(s.roth), ...s.pretaxByPerson.map(sourceBalance)]).toEqual([148_000, 302_000, 113_000])
  })
})

// --- the base builder, one arm each ---

const dated = (offsetYears: number): DateTrackOutcome =>
  ({ kind: 'confirmed-date', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as DateTrackOutcome
const noDate: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const outcomeOf = (floor: DateTrackOutcome, lifestyle: DateTrackOutcome, band?: Partial<DateBand>): DateSearchOutcome =>
  ({
    kind: 'dates',
    floor,
    lifestyle,
    tier: 'final',
    windowTopYears: DATE_OFFSET_WINDOW_TOP,
    seed: 1,
    ...(band ? { band } : {}),
  }) as DateSearchOutcome

const WORKING = DEV_SEEDS.date
const input = buildDateInput(WORKING)!

describe('buildTableBase — the run the table shows (KTD9)', () => {
  it('all retired: the spine, the full pass', () => {
    const base = buildTableBase(DEV_SEEDS.retired, undefined, 'entered')
    expect(base).toMatchObject({ kind: 'run', route: 'spine', track: 'full' })
    expect(base.kind === 'run' && base.params).toEqual(buildSpineParams(DEV_SEEDS.retired))
  })

  it('a lifestyle date: the candidate at the BAND’s offset, the full pass', () => {
    const base = buildTableBase(WORKING, outcomeOf(dated(2), dated(4), { offsetYears: 4, track: 'lifestyle' }), 'entered')
    expect(base).toMatchObject({ kind: 'run', route: 'dated', track: 'full', stopOffsetYears: 4 })
    expect(base.kind === 'run' && base.params).toEqual(buildCandidateParams(input, 4, DATE_SEARCH_PATHS.final))
  })

  it('a floor-only date: the band’s floor offset and the essentials pass (the band’s own track, never re-derived)', () => {
    const base = buildTableBase(WORKING, outcomeOf(dated(6), noDate, { offsetYears: 6, track: 'floor' }), 'entered')
    expect(base).toMatchObject({ kind: 'run', route: 'dated', track: 'floor' })
    expect(base.kind === 'run' && base.params).toEqual(buildCandidateParams(input, 6, DATE_SEARCH_PATHS.final))
  })

  it('no date on either track: the window top, the full pass', () => {
    const base = buildTableBase(WORKING, outcomeOf(noDate, noDate), 'entered')
    expect(base).toMatchObject({ kind: 'run', route: 'no-date', track: 'full', stopOffsetYears: DATE_OFFSET_WINDOW_TOP })
    expect(base.kind === 'run' && base.params).toEqual(
      buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS.final),
    )
  })

  it('a track dated but no band: withheld, never a guessed offset', () => {
    expect(buildTableBase(WORKING, outcomeOf(noDate, dated(3)), 'entered')).toEqual({ kind: 'withheld', reason: 'band-missing' })
    expect(buildTableBase(WORKING, outcomeOf(dated(3), noDate), 'entered')).toEqual({ kind: 'withheld', reason: 'band-missing' })
  })

  it('the date route with no committed date search, or a failed one: withheld', () => {
    expect(buildTableBase(WORKING, undefined, 'entered')).toEqual({ kind: 'withheld', reason: 'no-date-answer' })
    expect(buildTableBase(WORKING, { kind: 'input-failure', reason: 'x' }, 'entered')).toEqual({
      kind: 'withheld',
      reason: 'no-date-answer',
    })
  })

  // The headline plan's KTD4: the style finds 2 years sooner, on a plan whose own date is the essentials' alone, so a
  // builder that moved the year without its spending track fails here too.
  const ruled = (): DateSearchOutcome =>
    ({ ...outcomeOf(dated(9), noDate, { offsetYears: 9, track: 'floor' }), rule: { kind: 'read', style: 'guardrails', track: dated(7), facts: [] } }) as DateSearchOutcome

  it('each stop year builds its own run: the style’s date on the full pass, the date as entered on its own', () => {
    const headline = buildTableBase(WORKING, ruled(), 'headline')
    expect(headline).toMatchObject({ kind: 'run', route: 'dated', track: 'full', stopOffsetYears: 7, stopFrom: 'answer' })
    expect(headline.kind === 'run' && headline.params).toEqual(buildCandidateParams(input, 7, DATE_SEARCH_PATHS.final))
    const entered = buildTableBase(WORKING, ruled(), 'entered')
    expect(entered).toMatchObject({ kind: 'run', route: 'dated', track: 'floor', stopOffsetYears: 9, stopFrom: 'answer' })
    expect(entered.kind === 'run' && entered.params).toEqual(buildCandidateParams(input, 9, DATE_SEARCH_PATHS.final))
  })

  it('a stop-year lever wins on both, each on its own spending track', () => {
    const lever = { offsetYears: 8, leftOver: { fromPlan: undefined } }
    for (const [which, track] of [['headline', 'full'], ['entered', 'floor']] as const) {
      const base = buildTableBase(WORKING, ruled(), which, lever)
      expect(base, which).toMatchObject({ kind: 'run', route: 'dated', track, stopOffsetYears: 8, stopFrom: 'lever' })
      expect(base.kind === 'run' && base.params, which).toEqual(buildCandidateParams(input, 8, DATE_SEARCH_PATHS.final))
    }
  })

  it('a plan that holds a style keeps it on both runs, each at its own year’s ages', () => {
    const outcome = { ...outcomeOf(dated(2), dated(9), { offsetYears: 9, track: 'lifestyle' }), rule: { kind: 'read', style: 'guardrails', track: dated(7), facts: [] } } as DateSearchOutcome
    const at = (which: 'headline' | 'entered') => {
      const base = buildTableBase(DEV_SEEDS.dateguardrails, outcome, which)
      if (base.kind !== 'run') throw new Error(`[test setup] ${base.reason}`)
      return { stop: base.stopOffsetYears, ages: base.params.people.map((p) => p.retirementAge), style: base.params.spendingRule?.style }
    }
    // Alex is 58 and Sam 59 in 2026.
    expect(at('headline')).toEqual({ stop: 7, ages: [65, 66], style: 'guardrails' })
    expect(at('entered')).toEqual({ stop: 9, ages: [67, 68], style: 'guardrails' })
  })

  it('a call that names no stop year throws, the old shape with the what-if in its place included', () => {
    const untyped = buildTableBase as unknown as (...args: readonly unknown[]) => unknown
    expect(() => untyped(DEV_SEEDS.retired, undefined)).toThrow('say which stop year')
    expect(() => untyped(WORKING, outcomeOf(noDate, noDate), { leftOver: { fromPlan: undefined } })).toThrow('say which stop year')
  })

  it('the sources ride with the run they were grouped for', () => {
    const base = buildTableBase(AE1, undefined, 'entered')
    expect(base.kind === 'run' && base.sources).toEqual(accountSources(AE1))
  })
})

describe('buildTableBase at a stop they typed', () => {
  const typed = { kind: 'at-typed-stop' } as unknown as DateTrackOutcome

  it('the candidate at that stop, on the full budget, whichever year is asked for', () => {
    for (const which of ['entered', 'headline'] as const) {
      const base = buildTableBase(WORKING, outcomeOf(typed, typed, { offsetYears: 3, track: 'lifestyle' }), which)
      expect(base).toMatchObject({ kind: 'run', route: 'typed', track: 'full', stopOffsetYears: 3, stopFrom: 'answer' })
      expect(base.kind === 'run' && base.params).toEqual(buildCandidateParams(input, 3, DATE_SEARCH_PATHS.final))
    }
  })

  it('a missing band is withheld, never the window’s last year', () => {
    expect(buildTableBase(WORKING, outcomeOf(typed, typed), 'entered')).toEqual({ kind: 'withheld', reason: 'band-missing' })
  })
})
