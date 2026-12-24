/**
 * Goals' Long-term care drawer, the pure half (Build 1): what a blank drawer opens with, what a kind fills in, and what
 * Save writes or refuses.
 */
import { describe, it, expect } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import { homeSaleFormFrom } from '@intake/oneTimeInflow'
import { copy } from '../../../../copy'
import { buildSale, oneTimeContext } from '../oneTimeFields'
import { buildCare, careFormFrom, typicalCareCost, withCareKind, type CareForm, type CarePersonForm } from '../careFields'

const blank: ScenarioDraft = DEV_SEEDS.retired
const HOME: CarePersonForm = { kind: 'home', yearlyCost: 82_900, years: 2 }
const NO_SALE = { soldForReal: undefined, amountReal: undefined, paidDollars: undefined, mainHome: undefined, rentedOrDepreciated: undefined }
const NONE: CarePersonForm = { kind: 'none', yearlyCost: undefined, years: 2 }

describe('what the drawer opens with', () => {
  it('a plan nobody has answered opens with home care for two years for each person (RightCapital’s default), and saves nothing by itself', () => {
    expect('longTermCareByPerson' in blank).toBe(false)
    expect(careFormFrom(blank)).toEqual({ people: [HOME, HOME], stopsLiving: false, sellsHome: false, sale: NO_SALE })
  })

  it('a saved answer opens as saved: a person with no cost reads none, never the default', () => {
    const saved: ScenarioDraft = { ...blank, longTermCareByPerson: [{ kind: 'none' }, { kind: 'nursing-home', yearlyCost: 150_000, years: 4 }] }
    expect(careFormFrom(saved)).toEqual({ people: [NONE, { kind: 'nursing-home', yearlyCost: 150_000, years: 4 }], stopsLiving: false, sellsHome: false, sale: NO_SALE })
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
  const built = (form: Pick<CareForm, 'people'> & Partial<CareForm>, from: ScenarioDraft = blank) => buildCare(from, { stopsLiving: false, sellsHome: false, sale: NO_SALE, ...form })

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
      if (res.ok) expect(careFormFrom(res.draft)).toEqual({ people: [NONE, NONE], stopsLiving: false, sellsHome: false, sale: NO_SALE })
    }
  })

  it('a view-only tab has no Save, so a plan nobody has answered opens on no cost, never the default', () => {
    expect(careFormFrom(blank, true)).toEqual({ people: [NONE, NONE], stopsLiving: false, sellsHome: false, sale: NO_SALE })
  })

  it('a kind with no cost, or a cost of $0, is refused at that person’s cost box', () => {
    const noCost = built({ people: [{ kind: 'own', yearlyCost: undefined, years: 2 }, NONE] })
    expect(noCost.ok ? null : Object.keys(noCost.fields)).toEqual(['cost0'])
    const zero = built({ people: [HOME, { kind: 'home', yearlyCost: 0, years: 2 }] })
    expect(zero.ok ? null : Object.keys(zero.fields)).toEqual(['cost1'])
  })

  it('the box is saved where someone’s care is in a care home, and dropped with the last such care', () => {
    const NURSING: CarePersonForm = { kind: 'nursing-home', yearlyCost: 134_200, years: 3 }
    const res = built({ people: [NURSING, HOME], stopsLiving: true })
    if (!res.ok) throw new Error('[test] refused')
    expect(res.draft.careHomeChanges).toEqual({ stopsLiving: true })
    expect(careFormFrom(res.draft).stopsLiving).toBe(true)
    const OWN: CarePersonForm = { kind: 'own', yearlyCost: 50_000, years: 2 }
    for (const people of [[HOME, OWN], [NONE, NONE]] as const) {
      const after = built({ people, stopsLiving: true }, res.draft)
      expect(after.ok && 'careHomeChanges' in after.draft).toBe(false)
    }
    const off = built({ people: [NURSING, HOME], stopsLiving: false }, res.draft)
    expect(off.ok && 'careHomeChanges' in off.draft, 'a box taken off leaves no field').toBe(false)
  })

  it('the box that sells the home saves a dated sale’s answers less its year, and refuses what that sale refuses', () => {
    const NURSING: CarePersonForm = { kind: 'nursing-home', yearlyCost: 134_200, years: 3 }
    const people = [NURSING, HOME] as const
    const sale = { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true, rentedOrDepreciated: false }
    const res = built({ people, sellsHome: true, sale })
    if (!res.ok) throw new Error('[test] refused')
    expect(res.draft.careHomeChanges).toEqual({ homeSale: { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true } })
    expect(careFormFrom(res.draft)).toMatchObject({ stopsLiving: false, sellsHome: true, sale })
    const blankSale = built({ people, sellsHome: true })
    expect(blankSale.ok ? null : Object.keys(blankSale.fields).sort()).toEqual(['amountReal', 'mainHome', 'paidDollars', 'rentedOrDepreciated', 'soldForReal'])
    const refusals: readonly [Partial<typeof sale>, string][] = [[{ amountReal: 700_000 }, 'amountReal'], [{ soldForReal: 0 }, 'soldForReal'], [{ rentedOrDepreciated: true }, 'rentedOrDepreciated']]
    for (const [edit, field] of refusals) {
      const out = built({ people, sellsHome: true, sale: { ...sale, ...edit } })
      expect(out.ok ? null : Object.keys(out.fields)).toEqual([field])
    }
    // No home is sold twice, both ways.
    const dated: ScenarioDraft = { ...blank, oneTimeInflows: DEV_SEEDS.homesale!.oneTimeInflows! }
    const beside = built({ people, sellsHome: true, sale }, dated)
    expect([beside.ok, beside.ok && 'careHomeChanges' in beside.draft]).toEqual([true, false])
    const second = buildSale(res.draft, 'new', homeSaleFormFrom(undefined), oneTimeContext(res.draft, undefined as never), 'x')
    expect(second.ok ? null : second.fields).toEqual({ name: copy.errSaleBesideCare })
  })
})
