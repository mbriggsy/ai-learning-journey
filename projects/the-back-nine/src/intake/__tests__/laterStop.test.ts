/**
 * The separate-stops build's U4 (`docs/plans/features/separate-stops-build-spec.md`): the two saved answers, as the runs read
 * them. `dip` is a couple who both work (Alex $75,000, Sam $35,000); its measured rows are in the plan's *Measured first*.
 */
import { describe, expect, it } from 'vitest'
import { DATE_SEARCH_PATHS, buildCandidateParams, offsetReading } from '@engine/dateSearch'
import { runEngine } from '@engine/engineProtocol'
import type { LaterStop, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { buildDateInput, buildSpineParams, missingRequiredFacts } from '../intakeMap'
import { anyUnder60, laterStopFor, spendsFromFirstStop, spendsFromFirstStopUnder, withoutLaterStop } from '../laterStop'
import { applyBundle } from '../whatIf'

const dip = DEV_SEEDS.dip
const SMALLER: LaterStop = { personIndex: 0, years: 3, payReal: 15_000, coversBoth: true }
const oneRetired: ScenarioDraft = { ...dip, people: [dip.people[0], { ...dip.people[1], workStatus: 'retired', retirementAge: 60, earnedIncomeReal: 0 }] }

describe('who keeps working after the first stop', () => {
  it('rides the date input as saved; with no answer the input has no such key (D8)', () => {
    expect(buildDateInput({ ...dip, laterStop: SMALLER })!.laterStop).toEqual(SMALLER)
    expect('laterStop' in buildDateInput(dip)!).toBe(false)
    const { laterStop: _later, ...rest } = buildDateInput({ ...dip, laterStop: SMALLER })!
    expect(rest, 'and it moves nothing else intake builds').toEqual(buildDateInput(dip))
  })

  it('never runs on a household with one worker, whatever was saved', () => {
    expect(laterStopFor({ ...dip, laterStop: SMALLER })).toEqual(SMALLER)
    expect(laterStopFor({ ...oneRetired, laterStop: SMALLER })).toBeUndefined()
  })

  // Schema version 23: how the pay is shown, and "neither of us works longer", are the card's alone.
  it('the run never sees how the pay is shown, and "neither of us works longer" runs as no answer does', () => {
    expect(laterStopFor({ ...dip, laterStop: { ...SMALLER, payPeriod: 'month' } })).toStrictEqual(SMALLER)
    expect(buildDateInput({ ...dip, laterStop: { ...SMALLER, payPeriod: 'month' } })).toEqual(buildDateInput({ ...dip, laterStop: SMALLER }))
    expect(buildDateInput({ ...dip, stopTogether: true })).toEqual(buildDateInput(dip))
    const shown: ScenarioDraft = { ...dip, people: [{ ...dip.people[0], payPeriod: 'month', workInvestPeriod: 'month' }, dip.people[1]] }
    expect(buildDateInput(shown)).toEqual(buildDateInput(dip))
  })

  // The spending-by-year build: when Retirement expenses start.
  it('Retirement expenses from the second stop runs as no answer does; from the first, the run says so and carries the premiums entered apart', () => {
    expect(laterStopFor({ ...dip, laterStop: { ...SMALLER, spendingStarts: 'second-stop' } })).toStrictEqual(SMALLER)
    const priced: ScenarioDraft = { ...dip, workingYearCost: { kind: 'entered', amountReal: 60_000, entryPeriod: 'year', premiumsReal: 4_800, stateTaxReading: 'unpriced' } }
    const at = (spendingStarts?: 'first-stop' | 'second-stop') => buildDateInput({ ...priced, laterStop: { ...SMALLER, ...(spendingStarts ? { spendingStarts } : {}) } })!
    expect(at('second-stop').params).toBeDefined()
    expect(at('second-stop')).toStrictEqual(at())
    const { workingYearPremiumsReal, laterStop, ...rest } = at('first-stop')
    const { laterStop: _later, ...plain } = at()
    expect([workingYearPremiumsReal, laterStop]).toEqual([4_800, { ...SMALLER, spendingStarts: 'first-stop' }])
    expect(rest, 'and nothing else moves').toEqual(plain)
  })

  it('a job whose plan doesn’t cover both owes nothing more, and its years buy marketplace cover from the first stop (U6)', () => {
    const uncovered: ScenarioDraft = { ...dip, laterStop: { ...SMALLER, coversBoth: false } }
    expect(missingRequiredFacts(uncovered)).toEqual([])
    const premiumYears = (d: ScenarioDraft) => buildCandidateParams(buildDateInput(d)!, 2, 50).overlay!.enrolledPremium!.map((x, t) => (x > 0 ? t : -1)).filter((t) => t >= 0)
    expect(premiumYears(uncovered).slice(0, 4)).toEqual([2, 3, 4, 5])
    expect(premiumYears({ ...dip, laterStop: SMALLER })[0]).toBe(5)
  })

  it('cleared, the key is gone and the rest of the plan is the same object’s fields', () => {
    expect(withoutLaterStop({ ...dip, laterStop: SMALLER })).toEqual(dip)
    expect(withoutLaterStop({ ...dip, stopTogether: true })).toEqual(dip)
    expect(withoutLaterStop(dip)).toBe(dip)
  })

  // The year on each side of each date, at the final tier: the whole search is eleven such years twice, over CI's 240 seconds.
  it('Alex’s smaller job moves the first stop from 5 years out to 3 (the plan’s table)', () => {
    const clears = (d: ScenarioDraft, offset: number): boolean => {
      const run = runEngine(buildCandidateParams(buildDateInput(d)!, offset, DATE_SEARCH_PATHS.final), d.seed!)
      if (run.kind !== 'resolved') throw new Error(run.kind)
      return offsetReading({ offsetYears: offset, survivalFraction: run.survivalFraction }, DATE_SEARCH_PATHS.final).clears
    }
    expect([clears(dip, 4), clears(dip, 5)]).toEqual([false, true])
    expect([clears({ ...dip, laterStop: SMALLER }, 2), clears({ ...dip, laterStop: SMALLER }, 3)]).toEqual([false, true])
  }, 240_000)
})

describe('when Retirement expenses start, under a what-if', () => {
  const later = (spendingStarts?: LaterStop['spendingStarts']): WhatIfLeverV6 => ({ kind: 'later-stop', choice: { kind: 'later', laterStop: { ...SMALLER, ...(spendingStarts !== undefined ? { spendingStarts } : {}) } } })
  const together: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'together' } }

  it('reads what the what-if’s own copy holds: its answer, the plan’s where it gives none, never the plan’s once they stop together', () => {
    const first: ScenarioDraft = { ...dip, laterStop: { ...SMALLER, spendingStarts: 'first-stop' } }
    const cases: readonly (readonly [ScenarioDraft, readonly WhatIfLeverV6[], boolean])[] = [
      [dip, [], false],
      [dip, [later('first-stop')], true],
      [dip, [later()], false],
      [first, [], true],
      [first, [later()], true],
      [first, [later('second-stop')], false],
      [first, [together], false],
    ]
    for (const [d, levers, reads] of cases) {
      expect(spendsFromFirstStopUnder(d, levers), JSON.stringify(levers)).toBe(reads)
      const applied = applyBundle(d, levers, d.startCalendarYear)
      if (!applied.ok) throw new Error('the what-if was refused')
      expect(spendsFromFirstStop(applied.draft), 'the copy the run is built from').toBe(reads)
    }
  })
})

describe('nothing from a retirement account before 59½', () => {
  const held = (d: ScenarioDraft): ScenarioDraft => ({ ...d, retirementAccountsHeld: true })

  it('rides every date candidate and names who has a Roth account; with no rule the run has no such key (D8)', () => {
    const roths = dip.people.map((_, i) => dip.enteredAccounts.some((a) => a.ownerIndex === i && (a.kind === 'roth-ira' || a.kind === 'roth-401k')))
    const input = buildDateInput(held(dip))!
    expect(input.params.overlay!.retirementHold).toEqual({ rothOwners: roths })
    expect(buildCandidateParams(input, 2, 50).overlay!.retirementHold).toEqual({ rothOwners: roths })
    expect('retirementHold' in buildDateInput(dip)!.params.overlay!).toBe(false)
  })

  it('tells the two owners apart', () => {
    const roth = (ownerIndex: 0 | 1): ScenarioDraft => ({
      ...held(dip),
      enteredAccounts: [...dip.enteredAccounts.filter((a) => a.kind !== 'roth-ira' && a.kind !== 'roth-401k'), { ...dip.enteredAccounts[0]!, id: 'acct-test-roth', kind: 'roth-ira', ownerIndex, valueToday: 10_000 }],
    })
    expect(buildDateInput(roth(0))!.params.overlay!.retirementHold).toEqual({ rothOwners: [true, false] })
    expect(buildDateInput(roth(1))!.params.overlay!.retirementHold).toEqual({ rothOwners: [false, true] })
  })

  it('rides the all-retired route too', () => {
    expect(buildSpineParams(held(DEV_SEEDS.retired))!.overlay!.retirementHold).toBeDefined()
    expect('retirementHold' in buildSpineParams(DEV_SEEDS.retired)!.overlay!).toBe(false)
  })

  it('is asked while either of them is under 60, or an age is not known yet', () => {
    const aged = (a: number | undefined, b: number | undefined) => anyUnder60({ people: [{ ...dip.people[0], currentAge: a }, { ...dip.people[1], currentAge: b }] })
    expect([aged(60, 61), aged(59, 61), aged(60, 59), aged(undefined, 70)]).toEqual([false, true, true, true])
  })
})
