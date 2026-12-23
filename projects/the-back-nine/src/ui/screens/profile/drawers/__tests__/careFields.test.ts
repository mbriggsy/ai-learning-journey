/**
 * Goals' Long-term care drawer, the pure half (Build 1): what a blank drawer opens with, what a kind fills in, and what
 * Save writes or refuses.
 */
import { describe, it, expect } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildCare, careFormFrom, typicalCareCost, withCareKind, type CareForm, type CarePersonForm } from '../careFields'

const blank: ScenarioDraft = DEV_SEEDS.retired
const HOME: CarePersonForm = { kind: 'home', yearlyCost: 82_900, years: 2 }
const NONE: CarePersonForm = { kind: 'none', yearlyCost: undefined, years: 2 }

describe('what the drawer opens with', () => {
  it('a plan nobody has answered opens with home care for two years for each person (RightCapital’s default), and saves nothing by itself', () => {
    expect('longTermCareByPerson' in blank).toBe(false)
    expect(careFormFrom(blank)).toEqual({ people: [HOME, HOME] })
  })

  it('a saved answer opens as saved: a person with no cost reads none, never the default', () => {
    const saved: ScenarioDraft = { ...blank, longTermCareByPerson: [{ kind: 'none' }, { kind: 'nursing-home', yearlyCost: 150_000, years: 4 }] }
    expect(careFormFrom(saved)).toEqual({ people: [NONE, { kind: 'nursing-home', yearlyCost: 150_000, years: 4 }] })
    // A figure saved in an earlier year is his: a later first year never steps it.
    expect(careFormFrom({ ...saved, startCalendarYear: 2027 }).people[1].yearlyCost).toBe(150_000)
  })
})

describe('a kind fills in its national cost', () => {
  // By hand: the survey's 2025 figure, times 1.0241 (prices) and 1.0114 (care above prices) for each year after it, to the
  // nearest $100. Home care in 2027: 80,080 × 1.0241 × 1.0241 × 1.0114 × 1.0114 = 85,912.
  it.each([
    [2020, 80_080, 74_400, 129_575],
    [2024, 80_080, 74_400, 129_575],
    [2025, 80_080, 74_400, 129_575],
    [2026, 82_900, 77_100, 134_200],
    [2027, 85_900, 79_800, 139_000],
  ])('a plan that starts in %i: the survey’s figures in that year’s prices; his own amount and none carry no figure', (year, home, assisted, nursing) => {
    expect((['home', 'assisted-living', 'nursing-home', 'own', 'none'] as const).map((kind) => typicalCareCost(kind, year))).toEqual([home, assisted, nursing, undefined, undefined])
  })

  it('choosing a kind replaces the figure; his own amount keeps what is in the box; none clears it', () => {
    const typed: CarePersonForm = { kind: 'home', yearlyCost: 95_000, years: 3 }
    expect(withCareKind(typed, 'nursing-home', 2027)).toEqual({ kind: 'nursing-home', yearlyCost: 139_000, years: 3 })
    expect(withCareKind(typed, 'own', 2027)).toEqual({ kind: 'own', yearlyCost: 95_000, years: 3 })
    expect(withCareKind(typed, 'none', 2027)).toEqual({ kind: 'none', yearlyCost: undefined, years: 3 })
  })
})

describe('what Save writes', () => {
  const built = (form: CareForm, from: ScenarioDraft = blank) => buildCare(from, form)

  it('the default, saved as it opened: both people at home care for two years', () => {
    const res = built(careFormFrom(blank))
    expect(res.ok && res.draft.longTermCareByPerson).toEqual([
      { kind: 'home', yearlyCost: 82_900, years: 2 },
      { kind: 'home', yearlyCost: 82_900, years: 2 },
    ])
  })

  it('one person with a cost and one with none', () => {
    const res = built({ people: [NONE, { kind: 'own', yearlyCost: 50_000, years: 10 }] })
    expect(res.ok && res.draft.longTermCareByPerson).toEqual([{ kind: 'none' }, { kind: 'own', yearlyCost: 50_000, years: 10 }])
  })

  it('"no care cost" for both is saved as their answer, and the drawer reopens on it, never on the default', () => {
    const saved: ScenarioDraft = { ...blank, longTermCareByPerson: [{ kind: 'home', yearlyCost: 80_080, years: 2 }, { kind: 'none' }] }
    for (const from of [blank, saved]) {
      const res = built({ people: [NONE, NONE] }, from)
      expect(res.ok && res.draft.longTermCareByPerson).toEqual([{ kind: 'none' }, { kind: 'none' }])
      if (res.ok) expect(careFormFrom(res.draft)).toEqual({ people: [NONE, NONE] })
    }
  })

  it('a view-only tab has no Save, so a plan nobody has answered opens on no cost, never the default', () => {
    expect(careFormFrom(blank, true)).toEqual({ people: [NONE, NONE] })
  })

  it('a kind with no cost, or a cost of $0, is refused at that person’s cost box', () => {
    const noCost = built({ people: [{ kind: 'own', yearlyCost: undefined, years: 2 }, NONE] })
    expect(noCost.ok ? null : Object.keys(noCost.fields)).toEqual(['cost0'])
    const zero = built({ people: [HOME, { kind: 'home', yearlyCost: 0, years: 2 }] })
    expect(zero.ok ? null : Object.keys(zero.fields)).toEqual(['cost1'])
  })
})
