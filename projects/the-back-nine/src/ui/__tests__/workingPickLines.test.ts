/**
 * The lines a recommended strategy owes a couple still working. Every sentence is typed out; the years are counted by hand
 * from the plan's first year, 2026. The store is hand-built: which check stands when is pinned in memoryModel.test.ts.
 */
import { describe, expect, it } from 'vitest'
import type { DatesOutcome, MemoryModelSnapshot, ScenarioDraft, SolveAnswer, WinnerDates } from '@store/memoryModel'
import { spineInheritedHeld, spineMedicarePriced } from '@intake/intakeMap'
import { DEV_SEEDS } from '../devSeeds'
import { solveFactsFor } from '../solveFacts'
import { workingPickLines } from '../workingPickLines'
import { payLessRec, workingRec } from '../screens/tax/__tests__/fixtures'

type Track = DatesOutcome['lifestyle']
const at = (offsetYears: number) => ({ kind: 'confirmed-date', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as Track
const NONE: Track = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const dates = (over: Record<string, unknown>): DatesOutcome =>
  ({ kind: 'dates', tier: 'final', windowTopYears: 10, seed: 1, floor: NONE, lifestyle: NONE, ...over }) as unknown as DatesOutcome
const full = (y: number) => dates({ floor: at(2), lifestyle: at(y), band: { offsetYears: y, track: 'lifestyle' } })

function snapshot(outcome: DatesOutcome, over: Partial<ScenarioDraft> = {}, check?: 'checking' | DatesOutcome): MemoryModelSnapshot {
  const draft: ScenarioDraft = { ...DEV_SEEDS.date, startCalendarYear: 2026, ...over }
  const winnerDates: WinnerDates | undefined =
    check === undefined ? undefined : check === 'checking' ? { planKey: 'k', state: 'checking' } : { planKey: 'k', state: 'checked', outcome: check }
  const solve = { kind: 'committed', payload: workingRec(), fingerprint: 'fp', dateOutcome: outcome, ...(winnerDates !== undefined ? { winnerDates } : {}) } as unknown as SolveAnswer
  return { draft, answer: { kind: 'date', outcome, tier: 'final', draft, inputKey: 'k' }, solve, spend: { kind: 'idle' }, refiguring: false, heldDate: outcome, runningInWorker: true } as unknown as MemoryModelSnapshot
}

describe('workingPickLines', () => {
  it('says the year the figures stop work in, and whose year that is', () => {
    const stop = (o: DatesOutcome) => workingPickLines(snapshot(o))!.stop
    expect(stop(full(6))).toEqual(['In all these figures, you stop working in 2032, which is your date.'])
    expect(stop(dates({}))).toEqual(['B9 found no date for your plan through 2036. So in all these figures, you stop working in 2036, the last year B9 tries.'])
    expect(stop(dates({ floor: at(4), band: { offsetYears: 4, track: 'floor' } }))).toEqual([
      'With your full spending, B9 found no date for your plan through 2036. So all these figures have you stopping work in 2036, the last year B9 tries.',
    ])
  })

  it('with a spending style, the year is the date without it, and never called your answer’s', () => {
    const styled = dates({ floor: at(2), lifestyle: at(6), band: { offsetYears: 6, track: 'lifestyle' }, rule: { kind: 'read', style: 'guardrails', track: at(4), facts: [] } })
    expect(workingPickLines(snapshot(styled, { spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle! }))!.stop).toEqual(['In all these figures, you stop working in 2032, the date without your Guardrails.'])
  })

  it('with a spending style, the pick’s own year names the style it was read with', () => {
    const styled = dates({ floor: at(2), lifestyle: at(9), band: { offsetYears: 9, track: 'lifestyle' }, rule: { kind: 'read', style: 'guardrails', track: at(7), facts: [] } })
    const lines = workingPickLines(snapshot(styled, { spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle! }, styled))!
    expect([lines.dates, lines.stop[0]]).toEqual(['With this strategy and your Guardrails, you still stop working in 2033.', 'In all these figures, you stop working in 2035, the date without your Guardrails.'])
  })

  it('a style added after the pick changes whose year it is, and not the year', () => {
    const plain = dates({ floor: at(2), lifestyle: at(9), band: { offsetYears: 9, track: 'lifestyle' } })
    const now = { ...plain, rule: { kind: 'read', style: 'guardrails', track: at(7), facts: [] } } as unknown as DatesOutcome
    const s = { ...snapshot(plain, { spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle! }), heldDate: now }
    expect(workingPickLines(s)!.stop).toEqual(['In all these figures, you stop working in 2035, the date without your Guardrails.'])
    const essentials = { ...dates({ floor: at(2), band: { offsetYears: 2, track: 'floor' } }), rule: now.rule! } as DatesOutcome
    expect(workingPickLines({ ...s, heldDate: essentials })!.stop).toEqual(['With your full spending and without your Guardrails, B9 found no date for your plan through 2036. So all these figures have you stopping work in 2036, the last year B9 tries.'])
  })

  it('the check of the pick’s own dates, and the Roth years that stay put', () => {
    const said = (check?: 'checking' | DatesOutcome) => workingPickLines(snapshot(full(6), {}, check))!.dates
    expect(said('checking')).toBe('B9 is checking whether this strategy moves the year you stop working.')
    expect(said(full(7))).toBe('With this strategy, you stop working in 2033. In your plan, you stop working in 2032. The Roth conversions keep their years.')
    expect(said()).toContain('B9 hasn’t checked')
  })

  it('the early-withdrawal line: only where someone is under 60 today (a working year can draw too) and no rule holds the accounts shut', () => {
    const people = (age: number) => DEV_SEEDS.date.people.map((p) => ({ ...p, currentAge: age })) as unknown as ScenarioDraft['people']
    const { retirementAccountsHeld: _held, ...open } = { ...DEV_SEEDS.date, people: people(50) }
    const said = (over: Partial<ScenarioDraft>) => workingPickLines(snapshot(full(6), over))!.earlyDraw
    expect(said(open)).toContain('before age 59½')
    expect(said({ ...open, retirementAccountsHeld: true })).toBeUndefined()
    expect(said({ ...open, people: people(56) }), '62 in the year work stops, 56 in this one').toContain('before age 59½')
    expect(said({ ...open, people: people(60) })).toBeUndefined()
  })

  it('nothing with everyone retired', () => {
    const s = snapshot(full(6))
    expect(workingPickLines({ ...s, solve: { kind: 'committed', payload: payLessRec(), fingerprint: 'fp' } as unknown as SolveAnswer })).toBeUndefined()
  })
})

describe('solveFactsFor', () => {
  it('a working couple’s run prices health care, which the retired read would deny; a retired couple’s facts are the spine’s own', () => {
    expect(spineMedicarePriced(DEV_SEEDS.date), '[non-vacuity] the retired read').toBe(false)
    expect(solveFactsFor(DEV_SEEDS.date).healthcarePriced).toBe(true)
    for (const d of Object.values(DEV_SEEDS) as ScenarioDraft[]) {
      if (d.people.some((p) => p.workStatus === 'working')) continue
      expect(solveFactsFor(d)).toMatchObject({ healthcarePriced: spineMedicarePriced(d), inheritedHeld: spineInheritedHeld(d) })
    }
  })
})

describe('a pick on a plan whose stops are typed', () => {
  const typed = { kind: 'at-typed-stop' } as unknown as Track
  const answer = dates({ floor: typed, lifestyle: typed, band: { offsetYears: 3, track: 'lifestyle' } })

  it('says the year as the one they plan, and nothing about a year the strategy could move', () => {
    const lines = workingPickLines(snapshot(answer))!
    expect(lines.stop).toEqual(['In all these figures, you stop working in 2029, as you plan.'])
    expect('dates' in lines).toBe(false)
  })

  it('a stop typed a moment ago, still over the old answer: nothing about a date check either', () => {
    const people = DEV_SEEDS.date.people.map((p) => ({ ...p, plannedStop: { year: 2029, month: 1 } })) as unknown as ScenarioDraft['people']
    expect('dates' in workingPickLines(snapshot(full(6), { people }))!).toBe(false)
  })
})
