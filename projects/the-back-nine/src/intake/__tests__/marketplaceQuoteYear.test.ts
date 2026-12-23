/**
 * A marketplace price typed for an earlier year than the plan's first (`health.marketplaceQuoteYear`, schema version 26): the
 * plan moved to a later year with the price in it (`asOfYear`). Read as it stood, last year's price would be this year's at
 * this year's ages, too low for anyone under 65.
 *
 * THE PROOF: moving a plan changes no year's premium. Each year of the moved plan's price list is the same calendar year of
 * the unmoved plan's, with the price rise between the two first years put in (the engine's real dollars are the first
 * year's). The hand figure beside it is the published step and the federal curve, typed from their sources: KFF's average
 * benchmark, $624 in 2026 and $703 in 2027, and 45 CFR 147.102's factors.
 */
import { describe, expect, it } from 'vitest'
import { cpiGrowth } from '@engine/priceIndex'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams, marketplacePriceByYear } from '../intakeMap'
import { carriedPrices, marketplaceFigures } from '../marketplaceFigures'
import { writeHealthQuote } from '../steps'

/** The federal curve's factors this file needs, typed from 45 CFR 147.102. */
const CURVE: Readonly<Record<number, number>> = { 60: 2.714, 61: 2.81, 62: 2.873, 63: 2.952, 64: 3 }

/** The seed's own household with its birth years moved, so each is a chosen age in 2026. */
const aged = (d: ScenarioDraft, ages: readonly [number, number]): ScenarioDraft => ({
  ...d,
  people: [
    { ...d.people[0], birthYear: 2026 - ages[0], currentAge: ages[0] },
    { ...d.people[1], birthYear: 2026 - ages[1], currentAge: ages[1] },
  ],
})
const RETIRED = aged(DEV_SEEDS.health, [60, 62])
const WORKING = aged(DEV_SEEDS.date, [60, 61])

interface Lists {
  readonly enrolled: readonly number[]
  readonly slcsp: readonly number[]
}
/** The two price lists the engine is handed, whichever route the plan takes. The look-back income a move asks for again is in. */
function listsOf(plan: ScenarioDraft): Lists {
  const d = plan.people.some((p) => p.currentAge! >= 64) ? { ...plan, health: { ...plan.health, irmaaMagiSeed: [80_000, 80_000] as const } } : plan
  const overlay = (d.people.some((p) => p.workStatus === 'working') ? buildDateInput(d)?.params : buildSpineParams(d))?.overlay
  if (overlay?.enrolledPremium === undefined || overlay.slcsp === undefined) throw new Error('[test setup] the run must price the marketplace')
  return { enrolled: overlay.enrolledPremium, slcsp: overlay.slcsp }
}

describe('a plan moved to a later year reads the marketplace prices it already read for that year', () => {
  it.each([
    ['a retired couple of 60 and 62, one year on', RETIRED, 2027],
    ['the same, three years on, past the published step and one of them 65', RETIRED, 2029],
    ['a working couple, one year on', WORKING, 2027],
    ['a retired couple of 64 and 60: the older leaves the price at 65', aged(DEV_SEEDS.health, [64, 60]), 2027],
  ] as const)('%s', (_name, plan, year) => {
    expect(plan.startCalendarYear, '[test setup]').toBe(2026)
    const gap = year - 2026
    const before = listsOf(plan)
    const moved = asOfYear(plan, year)
    expect(moved.health.marketplaceQuoteYear).toBe(2026)
    expect(moved.health.enrolledPremiumMonthlyToday, 'the price he typed is never written over').toBe(plan.health.enrolledPremiumMonthlyToday)
    const after = listsOf(moved)
    const rise = cpiGrowth(2026, year, 0)
    for (const which of ['enrolled', 'slcsp'] as const) {
      expect(after[which].length, which).toBe(before[which].length - gap)
      expect(after[which][0], `[non-vacuity] ${which}: someone is under 65 in ${year}`).toBeGreaterThan(0)
      after[which].forEach((v, t) => {
        const then = before[which][t + gap]! * rise
        // A ratio, so the match is to the last few bits whatever the price; both are 0 once nobody is under 65.
        if (then === 0) expect(v, `${which}, ${year + t}`).toBe(0)
        else expect(v / then, `${which}, ${year + t}`).toBeCloseTo(1, 12)
      })
    }
  })

  it('by hand: $1,600 a month at 60 and 62 in 2026 is the published step times a year on the curve in 2027', () => {
    const moved = asOfYear(RETIRED, 2027)
    const byHand = 1_600 * (703 / 624) * ((CURVE[61]! + CURVE[63]!) / (CURVE[60]! + CURVE[62]!))
    expect(RETIRED.health.enrolledPremiumMonthlyToday, '[test setup]').toBe(1_600)
    expect(marketplaceFigures(moved).enrolled).toBeCloseTo(byHand, 8)
    expect(byHand, 'what the plan read before this: a year’s rise and a birthday lower').toBeGreaterThan(1_600 * 1.15)
    expect(listsOf(moved).enrolled[0]).toBeCloseTo(byHand * 12, 6)
    expect(carriedPrices(moved)).toEqual({ from: 2026, enrolled: Math.round(byHand * 100) / 100, slcsp: Math.round((byHand * 1_400) / 1_600 * 100) / 100 })
  })

  it('moved twice, the price is still worked out from the year he typed it for', () => {
    const twice = asOfYear(asOfYear(RETIRED, 2027), 2028)
    expect(twice.health.marketplaceQuoteYear).toBe(2026)
    expect(marketplaceFigures(twice).enrolled).toBeCloseTo(marketplaceFigures(asOfYear(RETIRED, 2028)).enrolled!, 9)
  })

  it('an age still missing reads the premium step alone, and B9’s own price beside a typed one follows by itself', () => {
    const moved = asOfYear(RETIRED, 2027)
    const [a, b] = moved.people
    expect(marketplaceFigures({ ...moved, people: [{ ...a, currentAge: undefined }, b] }).enrolled).toBeCloseTo(1_600 * (703 / 624), 8)
    const beside = asOfYear({ ...RETIRED, retirementState: 'NC', health: { enrolledPremiumMonthlyToday: 1_600, marketplaceArea: '37119' } }, 2027)
    const figures = marketplaceFigures(beside)
    expect(figures.enrolled).toBeCloseTo(marketplaceFigures(moved).enrolled!, 9)
    expect(figures.slcsp).toBe(figures.b9!.benchmarkMonthly)
    expect(carriedPrices(beside)).toMatchObject({ from: 2026, slcsp: undefined })
  })
})

describe('a plan with no earlier year on its prices reads them as it always did, to the last bit', () => {
  it.each(['health', 'date'] as const)('the %s seed', (key) => {
    const d = DEV_SEEDS[key]
    const { enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } = d.health
    expect(enrolled !== undefined && slcsp !== undefined && d.health.marketplaceQuoteYear === undefined, '[test setup] both typed, no year').toBe(true)
    expect(marketplaceFigures(d)).toStrictEqual({ enrolled, slcsp, b9: null })
    expect(carriedPrices(d)).toBeNull()
    const lists = listsOf(d)
    const ages = d.people.map((p) => p.currentAge!)
    expect(lists.enrolled).toStrictEqual(marketplacePriceByYear(enrolled!, ages, d.startCalendarYear, lists.enrolled.length))
    expect(lists.slcsp).toStrictEqual(marketplacePriceByYear(slcsp!, ages, d.startCalendarYear, lists.slcsp.length))
    // A year that isn't earlier than the plan's own changes nothing either.
    expect(listsOf({ ...d, health: { ...d.health, marketplaceQuoteYear: d.startCalendarYear } })).toStrictEqual(lists)
  })
})

describe('writeHealthQuote: a price entered is for the plan’s own year', () => {
  const moved = asOfYear(RETIRED, 2027)
  const now = carriedPrices(moved)!

  it('drops the earlier year, and the price he left alone stays at what the plan read it as', () => {
    const next = writeHealthQuote(moved, 'slcsp', 2_000).health
    expect('marketplaceQuoteYear' in next).toBe(false)
    expect(next).toMatchObject({ slcspMonthlyToday: 2_000, enrolledPremiumMonthlyToday: now.enrolled })
    expect(now.enrolled!, '[non-vacuity] not the 2026 price').toBeGreaterThan(1_600)
    // The same whichever is entered first, and both entered leave nothing of 2026's.
    const both = writeHealthQuote({ ...moved, health: next }, 'enrolled', 2_100).health
    expect(both).toMatchObject({ slcspMonthlyToday: 2_000, enrolledPremiumMonthlyToday: 2_100 })
  })

  it('a price taken out drops it too', () => {
    const next = writeHealthQuote(moved, 'enrolled', undefined).health
    expect('marketplaceQuoteYear' in next).toBe(false)
    expect(next.enrolledPremiumMonthlyToday).toBeUndefined()
    expect(next.slcspMonthlyToday).toBe(now.slcsp)
  })

  it('on a plan with no earlier year, writes the one price and nothing else', () => {
    expect(writeHealthQuote(RETIRED, 'slcsp', 1_500).health).toStrictEqual({ ...RETIRED.health, slcspMonthlyToday: 1_500 })
  })
})
