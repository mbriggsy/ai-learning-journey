/**
 * THE SEEDS AS A FUNCTION OF THEIR BUILD YEAR (`seedsBuiltIn`, `src/ui/devSeeds.ts`). Three laws, for every seed:
 *   1. a page is only ever viewed in a year its seed was built in (the gate's calendar);
 *   2. 2026's household, the one the unit tests' hand-worked figures belong to, never moves;
 *   3. a later year's is the same household: the same people at the same ages, each dated fact as many years ahead, but for the
 *      balances re-tuned for it, listed here by seed.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { SEED_DAY } from './pinSeedClock'
import { FIRST_UNAMBIGUOUS_SAVE_DAY } from '@engine/pricingVersion'
import { missingRequiredFacts } from '@intake/intakeMap'
import { AGED_PLANTS, DEV_SEEDS, GATE_DAY, GATE_YEAR, RETURN_DAY, SEED_BUILD_YEAR, resolveDevSeed, seedsBuiltIn, type DevSeedKey } from '../devSeeds'

const KEYS = Object.keys(DEV_SEEDS) as DevSeedKey[]
const yearOf = (epochDay: number): number => new Date(epochDay * 86_400_000).getUTCFullYear()
const isoOf = (epochDay: number): string => new Date(epochDay * 86_400_000).toISOString().slice(0, 10)
/** The year a seed's plan begins, `buildYear` but for `moved65`: `health` after its move to the next year. */
const beginsIn = (key: DevSeedKey, buildYear: number): number => buildYear + (key === 'moved65' ? 1 : 0)

/** The figures the app works out from the rest of a seed as it is built (`withConfirmedW`, `withSavedLeftOver`,
 *  `typedCost`): they follow each year's tax tables and each pricing change, so they are no part of the household here. */
function household(seed: object): Record<string, unknown> {
  const { workingYearCost: _w, workingYearLeftOver: _l, ...rest } = seed as Record<string, unknown>
  return rest
}

describe("the gate's calendar: a page is viewed in the year its seed was built in", () => {
  // The year is read off the ENGINE-PRICING LEDGER here, never off `GATE_YEAR`, whose definition could move with it. That the
  // app's own routes ask for that year is the browser's to show: `gotoSeedFinal` reads the page's plan (`reviewSurface.ts`).
  const viewed = yearOf(FIRST_UNAMBIGUOUS_SAVE_DAY)

  it('the browser’s seeds are built in the calendar year of the day after the newest pricing row', () => {
    expect(GATE_DAY, 'the gate’s day is the first unambiguous save day, read, never typed').toBe(FIRST_UNAMBIGUOUS_SAVE_DAY)
    expect(GATE_YEAR, 'the gate’s year is its day’s').toBe(viewed)
    for (const key of KEYS) expect(resolveDevSeed(key, GATE_YEAR)!.startCalendarYear, `?seed=${key}, viewed on ${isoOf(GATE_DAY)}`).toBe(beginsIn(key, viewed))
  })

  it('every plant is viewed in its plan’s first year, or the year after where it says so', () => {
    for (const [key, plant] of Object.entries(AGED_PLANTS)) {
      const built = seedsBuiltIn(GATE_YEAR)[plant!.base].startCalendarYear
      expect(yearOf(plant!.viewDay ?? GATE_DAY), `?vault=${key}`).toBe(built + (plant!.viewDay === undefined ? 0 : 1))
    }
  })

  it('the yearly return is the same calendar date one year after the gate’s day', () => {
    // An independent route to the same day: the ISO date with its year bumped (29 February excepted: the doctor's docblock
    // rolls it to 1 March, and the gate's day is not one).
    const [y, md] = [isoOf(GATE_DAY).slice(0, 4), isoOf(GATE_DAY).slice(4)]
    expect(md, 'the gate’s day is a 29 February: this route cannot say which day follows').not.toBe('-02-29')
    expect(isoOf(RETURN_DAY)).toBe(`${Number(y) + 1}${md}`)
  })

  it('the unit tests’ clock stands in their own seeds’ year', () => {
    expect(SEED_BUILD_YEAR, 'the year the unit tests’ figures are worked by hand on').toBe(2026)
    expect(yearOf(SEED_DAY)).toBe(SEED_BUILD_YEAR)
    expect(DEV_SEEDS).toBe(seedsBuiltIn(SEED_BUILD_YEAR))
  })
})

describe('2026’s households never move', () => {
  // One digest a seed, recorded on 2026-12-29 from the seeds as they were before they took a build year. A seed re-tuned on
  // purpose reds its own line: read the change, then `pnpm vitest run src/ui/__tests__/devSeedsBuildYear.test.ts -u`.
  it.each(KEYS)('%s', (key) => {
    expect(createHash('sha256').update(JSON.stringify(household(DEV_SEEDS[key]))).digest('hex').slice(0, 16)).toMatchSnapshot()
  })
})

/** The calendar years a seed holds, by field name. Every other number in it (an age, a balance, a rate) stays put. */
const YEAR_FIELDS: ReadonlySet<string> = new Set([
  'startCalendarYear', 'fromYear', 'birthYear', 'year', 'balanceYear', 'askedYear', 'ownerBirthYear', 'ownerDeathYear', 'marketplaceQuoteYear', 'calendarYear',
])
function movedBy(value: unknown, years: number): unknown {
  if (Array.isArray(value)) return value.map((v) => movedBy(v, years))
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, YEAR_FIELDS.has(k) && typeof v === 'number' ? v + years : movedBy(v, years)]))
}

/** The first account of each seed re-tuned from 2027 on, so it still shows its state (`devSeeds.ts` says why): 2026's, then 2027's. */
const RETUNED: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries([
  ...['retired', 'offtracktypical', 'paofftrackone', 'paone', 'nc', 'pa', 'patypical', 'fl', 'elsewhere', 'retiredkept', 'homesale', 'ncloss', 'mortgage', 'passed']
    .map((k) => [k, [1_120_000, 1_135_000]] as const),
  ...['datesplit', 'dateguardrails', 'datefloorceiling'].map((k) => [k, [1_130_000, 1_140_000]] as const),
  ['datemixed', [800_000, 820_000]] as const,
])
function retuned(key: string, seed: Record<string, unknown>): Record<string, unknown> {
  // The one seed whose benefit moves, not its savings: Sam's, so three pairs of ages still differ.
  if (key === 'datetwostops') {
    const [alex, sam] = seed.people as readonly { readonly pia: number }[]
    expect(sam!.pia, `${key}: 2026's benefit`).toBe(20_000)
    return { ...seed, people: [alex, { ...sam!, pia: 23_000 }] }
  }
  const move = RETUNED[key]
  if (move === undefined) return seed
  const [first, ...rest] = seed.enteredAccounts as readonly { readonly valueToday: number }[]
  expect(first!.valueToday, `${key}: 2026's balance`).toBe(move[0])
  return { ...seed, enteredAccounts: [{ ...first!, valueToday: move[1] }, ...rest] }
}

describe('a later build year holds the same household', () => {
  it.each([1, 2])('%i year(s) on: every calendar year moves, and nothing else but a re-tuned figure', (years) => {
    const later = seedsBuiltIn(SEED_BUILD_YEAR + years)
    for (const key of KEYS) {
      expect(household(later[key]), key).toEqual(movedBy(retuned(key, household(DEV_SEEDS[key])), years))
      for (const p of later[key].people) expect(later[key].startCalendarYear - p.birthYear!, `${key}: the age is the start year less the birth year`).toBe(p.currentAge)
      expect(missingRequiredFacts(later[key]), `${key}: no fact is owed`).toEqual(missingRequiredFacts(DEV_SEEDS[key]))
    }
  })

  it('no number that looks like a year is left behind in a field the list above does not name', () => {
    const left: string[] = []
    const walk = (v: unknown, path: string, field: string): void => {
      if (path.includes('workingYearInvestmentByPerson')) return // dollars: two seeds hold $2,000
      if (typeof v === 'number' && Number.isInteger(v) && v >= 1900 && v <= 2100 && !YEAR_FIELDS.has(field)) left.push(`${path} = ${v}`)
      else if (typeof v === 'object' && v !== null) for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, k)
    }
    for (const key of KEYS) walk(household(DEV_SEEDS[key]), key, '')
    expect(left).toEqual([])
  })
})
