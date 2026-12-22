/**
 * Marketplace health plan prices B9 carries, so nobody has to look one up (note 26b, Briggsy's pick 2026-12-21): the
 * benchmark silver plan for each county HealthCare.gov serves, and a state average for the states that run their own
 * marketplace. How each source was read, and what was checked: `docs/research/marketplace-prices.md`.
 *
 * Every price here is for `coverageYear`, in that year's dollars. A plan built in an earlier year converts it first
 * (`healthOverlay.quoteInPlanYear`), or the engine would grow it a second time.
 */
import { acaAgeRatingCurve } from './health'
import { marketplaceCountyPricesData } from './marketplacePrices.data'
import { sourced, type ConstantEntry, type MarketplaceCountyPrices, type MarketplaceStateAverages } from './types'

/** The benchmark by county. The benchmark is the plan the discount is worked out from: the second-lowest-cost silver plan. */
export const marketplaceCountyPrices = sourced<MarketplaceCountyPrices>(marketplaceCountyPricesData, {
  citation:
    'CMS, QHP Landscape and Service Area public use files, plan year 2027, individual market medical (data.healthcare.gov; the data file names each URL and checksum), read 2026-12-21: plans “current as of November 24, 2026”. The benchmark as 26 CFR 1.36B-3(f) and (j) define it',
  directionalUntilPinned: false,
  pinTo: 'CMS’s next plan year files (each fall): node scripts/build-marketplace-prices.ts <year>',
  note: 'The 29 states on HealthCare.gov. Alaska’s prices are for each county’s most populous rating area (the file’s own note).',
})

/** The day the next year's prices are due in B9: December 1 of the year these cover. CMS first posted this year's list on
 *  2026-11-24, and no first posting its catalogue still shows came later than November 27 (`docs/research/marketplace-prices.md`). */
export const MARKETPLACE_PRICES_DUE_ON = `${marketplaceCountyPrices.value.coverageYear}-12-01`

/** The average benchmark at age 40 by state, for a state the county list leaves out. */
export const marketplaceStateAverages = sourced<MarketplaceStateAverages>(
  {
    coverageYear: 2027,
    monthlyAtAge40: {
      AL: 712, AK: 1284, AZ: 609, AR: 757, CA: 633, CO: 615, CT: 1005, DE: 876, DC: 678,
      FL: 738, GA: 733, HI: 592, ID: 553, IL: 707, IN: 537, IA: 528, KS: 748, KY: 667,
      LA: 730, ME: 804, MD: 491, MA: 551, MI: 595, MN: 525, MS: 814, MO: 675, MT: 889,
      NE: 780, NV: 565, NH: 486, NJ: 665, NM: 725, NY: 1041, NC: 660, ND: 610, OH: 603,
      OK: 686, OR: 656, PA: 648, RI: 629, SC: 702, SD: 704, TN: 796, TX: 737, UT: 716,
      VT: 1313, VA: 549, WA: 768, WV: 1185, WI: 720, WY: 1190,
    },
  },
  {
    citation:
      'KFF State Health Facts, “Average Monthly Marketplace Premiums by Metal Tier”, 2027, the “Average Benchmark Premium” column (https://www.kff.org/affordable-care-act/state-indicator/average-marketplace-premiums-by-metal-tier/), as corrected 2026-11-06, read 2026-12-21: the second-lowest-cost silver premium for a 40-year-old in each county, weighted by county plan selections',
    directionalUntilPinned: true,
    directionalKind: 'methodology-substrate',
    pinTo: 'KFF’s next yearly table, or the state’s own marketplace for one county',
    note: 'An average standing in for a county, so it can miss either way; no event pins it. The full price, extras included (KFF: “may include premiums for non-essential health benefits”). KFF is not a government source.',
  },
)

/** The places whose prices rise with age on their own scale, ages 21 to 64. Every other state's adults follow the federal
 *  curve (`acaAgeRatingCurve`). New York and Vermont charge every adult the same. */
export const marketplaceStateAgeCurves = sourced<Readonly<Record<string, readonly number[] | 'same-at-every-age'>>>(
  {
    NY: 'same-at-every-age',
    VT: 'same-at-every-age',
    DC: [
        0.727, 0.727, 0.727, 0.727, 0.727, 0.727, 0.727, 0.744, 0.760, 0.779, 0.799,
        0.817, 0.836, 0.856, 0.876, 0.896, 0.916, 0.927, 0.938, 0.975, 1.013, 1.053,
        1.094, 1.137, 1.181, 1.227, 1.275, 1.325, 1.377, 1.431, 1.487, 1.545, 1.605,
        1.668, 1.733, 1.801, 1.871, 1.944, 2.020, 2.099, 2.181, 2.181, 2.181, 2.181,
    ],
    MA: [
        1.183, 1.183, 1.183, 1.183, 1.183, 1.183, 1.220, 1.250, 1.275, 1.287, 1.305,
        1.323, 1.334, 1.346, 1.352, 1.358, 1.363, 1.369, 1.381, 1.393, 1.410, 1.427,
        1.450, 1.478, 1.511, 1.550, 1.593, 1.641, 1.688, 1.741, 1.792, 1.847, 1.902,
        1.961, 2.019, 2.080, 2.142, 2.206, 2.280, 2.365, 2.365, 2.365, 2.365, 2.365,
    ],
    UT: [
        1.000, 1.050, 1.113, 1.191, 1.298, 1.363, 1.390, 1.390, 1.390, 1.390, 1.390,
        1.390, 1.390, 1.390, 1.390, 1.390, 1.404, 1.425, 1.450, 1.479, 1.516, 1.562,
        1.616, 1.681, 1.748, 1.818, 1.891, 1.966, 2.045, 2.127, 2.212, 2.300, 2.392,
        2.488, 2.588, 2.691, 2.799, 2.911, 3.000, 3.000, 3.000, 3.000, 3.000, 3.000,
    ],
  },
  {
    citation:
      'CMS/CCIIO, “State Specific Age Curve Variations” (StateSpecAgeCrv053117.pdf, sha256 08b09f2824b04626b93cdcb5964a6ea068fcba5bce5e38a0f0ea9f92c7f28720), and “State Specific Rating Variations” (cms.gov, Market Rating Reforms; New York and Vermont 1:1), both read 2026-12-21',
    directionalUntilPinned: false,
    pinTo: 'CMS “State Specific Rating Variations”: confirm each fall',
    note: 'Utah’s curve matches the 2027 file at every adult age it prints. DC’s and Massachusetts’s are CMS’s newest posted and could not be checked against a 2027 price. Alabama, Minnesota, Mississippi and Oregon differ from the federal curve only under 21.',
  },
)

export const marketplaceConstants = {
  marketplaceCountyPrices,
  marketplaceStateAverages,
  marketplaceStateAgeCurves,
} satisfies Record<string, ConstantEntry>

const FIRST_AGE = 21
const cents = (n: number): number => Math.round(n * 100) / 100

function factorAt(state: string, age: number): number {
  if (!Number.isInteger(age) || age < FIRST_AGE || age > 64) {
    throw new Error(`[marketplacePrices] prices cover ages ${FIRST_AGE} to 64 (got ${age})`)
  }
  const own = marketplaceStateAgeCurves.value[state]
  if (own === 'same-at-every-age') return 1
  const factor = own !== undefined ? own[age - FIRST_AGE] : acaAgeRatingCurve.value.factors.find((f) => f.age === age)?.factor
  if (factor === undefined) throw new Error(`[marketplacePrices] no age factor for ${state} at ${age}`)
  return factor
}

export interface MarketplaceCounty {
  readonly fips: string
  readonly name: string
}

/** The counties B9 has prices for in a state (its two-letter code), by name. Empty for a state that runs its own marketplace. */
export function marketplaceCounties(state: string): readonly MarketplaceCounty[] {
  return (marketplaceCountyPrices.value.states[state] ?? [])
    .map(([fips, name]) => ({ fips, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export interface MarketplaceQuote {
  /** The year these prices are for. */
  readonly coverageYear: number
  /** What the discount is worked out from, a month, for everyone together. */
  readonly benchmarkMonthly: number
  /** The benchmark plan's full price a month, for everyone together, before any discount. */
  readonly planMonthly: number
  /** True where the benchmark depends on the ZIP code, so the county's figure may not be his. */
  readonly variesByZip: boolean
}

/** The county's benchmark for adults of these ages (each 21 to 64: leave out anyone on Medicare), or null for a county
 *  not on the list. */
export function countyMarketplaceQuote(fips: string, ages: readonly number[]): MarketplaceQuote | null {
  const { coverageYear, splitCounties, states } = marketplaceCountyPrices.value
  for (const [state, counties] of Object.entries(states)) {
    const row = counties.find((c) => c[0] === fips)
    if (row === undefined) continue
    const [, , benchmarkAt21, planAt21] = row
    const at21 = factorAt(state, FIRST_AGE)
    const total = (price: number): number => cents(ages.reduce((sum, age) => sum + cents((price * factorAt(state, age)) / at21), 0))
    return {
      coverageYear,
      benchmarkMonthly: total(benchmarkAt21),
      planMonthly: total(planAt21),
      variesByZip: splitCounties.includes(fips),
    }
  }
  return null
}

/** The state's average benchmark for adults of these ages, or null for a place KFF does not list. */
export function stateAverageMarketplaceQuote(state: string, ages: readonly number[]): MarketplaceQuote | null {
  const { coverageYear, monthlyAtAge40 } = marketplaceStateAverages.value
  const at40 = monthlyAtAge40[state]
  if (at40 === undefined) return null
  const monthly = cents(ages.reduce((sum, age) => sum + (at40 * factorAt(state, age)) / factorAt(state, 40), 0))
  return { coverageYear, benchmarkMonthly: monthly, planMonthly: monthly, variesByZip: true }
}
