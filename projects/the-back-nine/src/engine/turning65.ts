/**
 * The year someone turns 65, by the month: the birth month's one home for health cover (`birthMonth.ts` is Social Security's).
 *
 * THE LAW. Medicare starts on the first of the birthday month (42 U.S.C. 426(a), 1395q), so the months before it stay as they
 * were: on the marketplace, or on cover at work ($0 here) while the job lasts. The marketplace discount is a sum over months:
 * each month's is the lesser of that month's premium and that month's benchmark less a twelfth of the percentage times the
 * WHOLE year's income (26 U.S.C. 36B(b)(2)), and a month on Medicare is no coverage month for that person (36B(c)(2)). So a
 * year whose people are covered for different months is priced in STRETCHES, months in which the same people hold cover,
 * never netted whole.
 *
 * WHEN. Only where Medicare starts at 65 itself (cover at work that ends later moves the start, and the year stays whole).
 * In the plan's FIRST year, only where the run says B9 holds what those months cost (`OverlayParams.medicareMidFirstYear`):
 * a year split with no price would charge $0 for them beside fewer months of Medicare. Without it that year stays whole on
 * Medicare. January has no months before it. A birthday on the 1st starts Medicare a month sooner
 * by law; the day is never asked.
 *
 * A BLANK MONTH makes no part year, and every reader then runs its whole-year expression. Every count of people (`count65`,
 * who is living, who is enrolled) stays whole either way: only prices are charged by the month. PURE.
 */
import { marketplaceAgeFactor, type CoverStretch } from '@engine/healthOverlay'
import type { PersonCoverParts } from '@shared/model'

const MONTHS = 12
const MEDICARE_AGE = 65

/** The months of the 65th year that come before Medicare: 0 for January, and for a blank month (the whole year then reads as
 *  Medicare). */
export const monthsBeforeMedicare = (birthMonth: number | undefined): number => (birthMonth === undefined ? 0 : birthMonth - 1)

/** One sim year in which someone goes to Medicare partway through. Months are per person, in the run's people order. */
export interface PartYear {
  /** Months each could hold cover before Medicare, a marketplace policy or another plan: 12 under 65, the months before the
   *  birthday in the 65th year, else 0. */
  readonly marketplaceMonths: readonly number[]
  /** Months each is on Medicare: 12 once it has started, the rest of the year in the 65th. */
  readonly medicareMonths: readonly number[]
  /** The year's marketplace months by who holds a marketplace policy in them, in order; empty where nobody does. */
  readonly stretches: readonly CoverStretch[]
}

/**
 * Every part year of a run, by sim year (`undefined` in a whole one), or undefined where the run has none. Worked out once
 * per run (`simulate.overlayHouseholdFor`), so a year reads it by array index. `onset`: when each one's Medicare starts, as
 * a sim year (`OverlayParams.medicareOnsetSimYear`); absent, at 65. `firstYear`: whose months B9 can price in sim year 0
 * (`OverlayParams.medicareMidFirstYear`); REQUIRED, so no caller can price a first year another leaves out. `cover`: who holds which cover
 * (`OverlayParams.preMedicareCover`); absent, everyone under 65 is on the marketplace. The discount is for whoever is on it
 * alone, so a former employer's plan or COBRA makes no stretch. `deaths`: one future's death years, where one falls before a part year:
 * whoever has died holds no month of it. Absent, everyone is living.
 */
export function partYearsFor(
  people: readonly { readonly currentAge: number; readonly birthMonth?: number }[],
  onset: readonly number[] | undefined,
  firstYear: readonly boolean[] | undefined,
  cover?: readonly PersonCoverParts[],
  deaths?: readonly number[],
): readonly (PartYear | undefined)[] | undefined {
  const starts = people.map((p, i) => onset?.[i] ?? MEDICARE_AGE - p.currentAge)
  const before = people.map((p, i) => (starts[i] === MEDICARE_AGE - p.currentAge && (starts[i]! > 0 || (starts[i] === 0 && firstYear?.[i] === true)) ? monthsBeforeMedicare(p.birthMonth) : 0))
  const years = starts.filter((_, i) => before[i]! > 0)
  if (years.length === 0) return undefined
  const here = (i: number, t: number): boolean => deaths === undefined || t < deaths[i]!
  return Array.from({ length: Math.max(...years) + 1 }, (_, t): PartYear | undefined => {
    if (!years.includes(t)) return undefined
    const turning = people.map((_p, i) => starts[i] === t && before[i]! > 0 && here(i, t))
    if (!turning.includes(true)) return undefined
    const marketplaceMonths = people.map((p, i) => (!here(i, t) ? 0 : turning[i] ? before[i]! : p.currentAge + t < MEDICARE_AGE ? MONTHS : 0))
    return {
      marketplaceMonths,
      medicareMonths: people.map((_p, i) => (turning[i] ? MONTHS - before[i]! : t >= starts[i]! ? MONTHS : 0)),
      stretches:
        cover === undefined
          ? stretchesOf(
              marketplaceMonths,
              people.map((p) => marketplaceAgeFactor(p.currentAge + t)),
            )
          : stretchesOf(
              marketplaceMonths.map((m, i) => (partOf(cover, i, t) > 0 ? m : 0)),
              marketplaceMonths.map((m, i) => (m > 0 ? partOf(cover, i, t) / m : 0)),
            ),
    }
  })
}

/** A person's part of the year's marketplace price, which already holds their own months of it. */
const partOf = (cover: readonly PersonCoverParts[], person: number, t: number): number => cover[person]?.marketplace[t] ?? 0

/** The year's stretches: from January to the first one to leave, from there to the next. `prices`: each person's price for a
 *  month as the age curve has it, the proportion the household's price was built in. Shares add to 1. */
function stretchesOf(months: readonly number[], prices: readonly number[]): readonly CoverStretch[] {
  const whole = months.reduce((sum, m, i) => sum + m * prices[i]!, 0)
  const ends = [...new Set(months.filter((m) => m > 0))].sort((a, b) => a - b)
  return ends.map((end, k) => {
    const length = end - (ends[k - 1] ?? 0)
    const monthly = months.reduce((sum, m, i) => (m >= end ? sum + prices[i]! : sum), 0)
    return { months: length, share: (length * monthly) / whole }
  })
}

/**
 * Does anyone living hold cover before Medicare in the year: someone under 65 at its end, or someone with months left before
 * their Medicare? The ONE test (beside a price above $0) of whether a year charges it: the year loop, the
 * years after a run-out, the withdrawal order's limit and the solver's anchors all read it, so none can price a year another
 * leaves out.
 */
export const someoneOnMarketplace = (
  year: { readonly livingCount: number; readonly count65: number; readonly medicareEnrolledIndices: readonly number[] },
  partYear: PartYear | undefined,
): boolean =>
  year.livingCount - year.count65 > 0 || (partYear !== undefined && year.medicareEnrolledIndices.some((i) => partYear.marketplaceMonths[i]! > 0))
