// The working-year row's arm, moved out of `assumptionPanel.test.tsx` with its function by Act 6's RC0, unchanged.
import { describe, expect, it } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import { methodologyArmFor } from '../assumptionLines'
import { missingRequiredFacts } from '../intakeMap'
import { confirmedWorkingYearCost } from '../workingYearQuote'

// The pay check's U9: which arm the working-year methodology row renders. The BUILT run decides
// (`workingYearCostForRun`, insight 132); where no run can be built, the arm of the run that WILL show stands in: on the
// date route every run that can show carries W (W is a missing fact there until it carries, council wf_4e81f0de-84e), so
// the pay check's arm, never today's row, whose "this answer looks better than it really is" describes a date answer no
// plan shows any more.
describe('methodologyArmFor — the working-year row’s arm (U9, KTD22)', () => {
  const withW = (d: ScenarioDraft): ScenarioDraft => {
    const w = confirmedWorkingYearCost(d)
    if (w === null) throw new Error('[test setup] the seed quotes $0 — no W to confirm')
    return { ...d, workingYearCost: w }
  }
  /** `date` with no W answer at all — every date seed carries W since U10, so the W-free twin is built here. */
  const { workingYearCost: _seedW, ...dateNoW } = DEV_SEEDS.date

  it('a date-route run carrying W reads the pay check’s arm; the same draft with W owed shows no answer, and reads the arm of the one that will', () => {
    expect(methodologyArmFor(withW(dateNoW))).toBe('workingCost')
    expect(missingRequiredFacts(dateNoW), '[test setup] W is owed').toEqual([{ labelKey: 'profileWorkingCostName' }])
    expect(methodologyArmFor(dateNoW)).toBe('workingCost')
  })

  it('an all-retired draft never reads the pay check’s arm, even holding a stored W (the spine never carries it)', () => {
    const retired = DEV_SEEDS.retired
    expect(methodologyArmFor(retired)).toBe('default')
    expect(methodologyArmFor({ ...retired, workingYearCost: { kind: 'entered', amountReal: 60_000, entryPeriod: 'year', stateTaxReading: 'unpriced' } })).toBe('default')
  })

  it('an unbuildable date-route draft reads the pay check’s arm whatever W holds: absent, a figure, or a typed $0', () => {
    const unbuildable: ScenarioDraft = { ...dateNoW, annualSpendingReal: undefined }
    expect(missingRequiredFacts(unbuildable).length, 'the fixture really is unbuildable').toBeGreaterThan(0)
    expect(methodologyArmFor(unbuildable)).toBe('workingCost')
    expect(
      methodologyArmFor({ ...unbuildable, workingYearCost: { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading: 'unpriced' } }),
    ).toBe('workingCost')
    expect(
      methodologyArmFor({ ...unbuildable, workingYearCost: { kind: 'entered', amountReal: 0, entryPeriod: 'month', stateTaxReading: 'unpriced' } }),
    ).toBe('workingCost')
  })

  it('an unbuildable all-retired draft holding W reads today’s row', () => {
    const retiredUnbuildable: ScenarioDraft = {
      ...DEV_SEEDS.retired,
      annualSpendingReal: undefined,
      budget: undefined,
      workingYearCost: { kind: 'entered', amountReal: 60_000, entryPeriod: 'year', stateTaxReading: 'unpriced' },
    }
    expect(missingRequiredFacts(retiredUnbuildable).length, 'the fixture really is unbuildable').toBeGreaterThan(0)
    expect(methodologyArmFor(retiredUnbuildable)).toBe('default')
  })
})
