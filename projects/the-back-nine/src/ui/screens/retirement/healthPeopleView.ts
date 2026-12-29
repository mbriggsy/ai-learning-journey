/**
 * src/ui/screens/retirement/healthPeopleView.ts: Retirement → Health Care → Each of you, the pure composer. RightCapital's
 * Cost Analysis summary (ref 2.15): one bar chart a person on one shared dollar scale, by age band, with that person's
 * lifetime total; B9 adds each person's year by year under it.
 *
 * EVERY SPLIT IS THE ENGINE'S (`healthOverlay.premiumsByPerson`). This page divides no dollar and reads no one's cover off
 * an age: cover at work can delay Medicare. A year where the engine priced no premium for a person draws no bar, never a $0.
 * The year someone turns 65 with their birth month in holds both kinds of cover: one bar, named as both, with its months
 * said under the chart; its marketplace dollars stand in the bar before 65.
 *
 * TWO SHAPES. Across the futures ({@link peopleFromReadout}) every figure is a middle of futures' own figures: a year's, over
 * the futures where that person is alive and the year was paid; an age band's, each future's own sum, over the futures that
 * reach it; a lifetime's, each future's own sum, over all of them. So the two people need not add up to the household, and a
 * person's bars need not add up to their lifetime: the page says both. In the steady market ({@link peopleFromRows}) there is
 * one future, so everything adds up.
 *
 * THE TWO GATES, per person (`healthCareView.ts` has the household's): a year or a band draws only while at least half of ALL
 * futures (`COHORT_FADE.full`) have that person alive and the money paying.
 */
import { HEALTH_AGE_BANDS, personPremiumTotal, premiumsByAgeBand, type HealthAgeBand, type HealthPersonReadout, type HealthPersonYear, type LedgerYearRow, type PremiumCover } from '@shared/model'
import { niceLattice, type DollarLattice } from '@viz/bandData'
import { COHORT_FADE } from '@viz/cohort'
import { copy, slots } from '../../copy'
import { deltaDollarBlock, formatDeltaDollar, mmAxisFormatterFor } from '../../money'
import { turning65Line } from '../../turning65Words'
import type { TablePerson } from '../../workbench/tableRun'

export interface HealthPeopleBar {
  readonly age: number
  readonly year: number
  readonly value: number
  readonly point: string
}

export interface HealthBandBar {
  readonly id: HealthAgeBand
  readonly name: string
  readonly value: number
  /** The figure printed on the bar. */
  readonly mark: string
  readonly point: string
}

export interface HealthPersonColumn {
  readonly id: string
  readonly name: string
  /** Absent where B9 priced no premium for this person in any year (the lines say which years). */
  readonly lifetime?: { readonly figure: string; readonly line: string }
  readonly bands: readonly HealthBandBar[]
  readonly yearsTitle: string
  readonly years: readonly HealthPeopleBar[]
  /** This person's ages over the span both people's year charts share, and what to add to reach the axis's number. */
  readonly ages: { readonly first: number; readonly last: number }
  readonly axisTitle: string
  readonly axisOffset: number
  /** What this column leaves out, and why. */
  readonly lines: readonly string[]
}

export interface HealthPeopleView {
  readonly title: string
  /** What a screen reader hears of an age-band chart, and of a year chart. */
  readonly bandsDescription: string
  readonly yearsDescription: string
  readonly legend: string
  readonly people: readonly HealthPersonColumn[]
  /** One scale for the two age-band charts, and one for the two year charts. */
  readonly bandLattice: DollarLattice
  readonly bandDollar: (dollars: number) => string
  readonly yearLattice: DollarLattice
  readonly yearDollar: (dollars: number) => string
  readonly lines: readonly string[]
}

export interface HealthPeopleContext {
  readonly people: readonly TablePerson[]
  readonly startCalendarYear: number
  /** The year axis: the calendar year, or each person's own age. */
  readonly calendarAxis: boolean
  /** The calendar year from which nobody works; undefined where nobody does today. */
  readonly workEnds?: number
  /** Retirement expenses start at the first of two stops: a covered year's premiums can sit in either figure. */
  readonly spendsFromFirst?: boolean
}

interface PersonYear {
  readonly t: number
  readonly value: number
  readonly cover: PremiumCover
}
interface PersonBand {
  readonly id: HealthAgeBand
  readonly value: number
}
interface PersonFigures {
  readonly lifetime: number
  readonly years: readonly PersonYear[]
  readonly bands: readonly PersonBand[]
  /** Bands some futures reach, but too few to draw. */
  readonly thin: readonly HealthAgeBand[]
}

const BAND_NAME: Readonly<Record<HealthAgeBand, string>> = {
  'before-65': copy.healthBandBefore65,
  '65-79': copy.healthBand65To79,
  '80-on': copy.healthBand80On,
}
const BAND_STARTS: Readonly<Record<HealthAgeBand, number>> = { 'before-65': 0, '65-79': 65, '80-on': 80 }

/** A year's cover across the futures. Most of the futures that pay for it have to buy the cover, or its middle is a $0 nobody
 *  was charged. Medicare beside another kind in one year is the year they turn 65, where most of them buy both: a few can buy cover then only because
 *  the other one passed while still working. */
export function coverOf(y: HealthPersonYear): PremiumCover {
  const other = y.otherFraction ?? 0
  const before = other > y.marketplaceFraction ? 'other' : 'marketplace'
  const both = (y.marketplaceFraction + other) * 2 >= y.payingFraction && y.medicareFraction > 0
  if ((both ? y.medicareFraction : y.marketplaceFraction + other + y.medicareFraction) * 2 < y.payingFraction) return 'none'
  return both ? `${before}-then-medicare` : y.medicareFraction > Math.max(y.marketplaceFraction, other) ? 'medicare' : before
}

/** Each person across the futures. Undefined where the readout carries no person's figures. */
export function peopleFromReadout(byPerson: readonly HealthPersonReadout[] | undefined, ctx: HealthPeopleContext, someRunOut: boolean): HealthPeopleView | undefined {
  if (byPerson === undefined || byPerson.length !== ctx.people.length) return undefined
  const figures = byPerson.map((p): PersonFigures => {
    const drawn = p.years.filter((y) => y.livingFraction >= COHORT_FADE.full && y.payingFraction >= COHORT_FADE.full)
    const priced = p.bands.filter((b) => b.coveredFraction * 2 >= b.reachedFraction)
    return {
      lifetime: p.lifetimeP50,
      years: drawn.map((y) => ({
        // Readout row k is sim-year k − 1.
        t: y.yearsFromNow - 1,
        value: y.premiumP50,
        cover: coverOf(y),
      })),
      bands: priced.filter((b) => b.reachedFraction >= COHORT_FADE.full).map((b) => ({ id: b.band, value: b.premiumP50 })),
      thin: priced.filter((b) => b.reachedFraction < COHORT_FADE.full).map((b) => b.band),
    }
  })
  return compose(figures, ctx, 'middle', [copy.healthPeopleOwnMiddle, copy.healthPeopleBandsOwn, copy.healthPeopleHalf, ...(someRunOut ? [copy.healthLifetimeStopsAtRunOut] : [])])
}

/** Each person in the steady market: the one future's own rows (already cut at its last year), each person through their own
 *  last year alive. */
export function peopleFromRows(rows: readonly LedgerYearRow[], ctx: HealthPeopleContext, essentials: boolean): HealthPeopleView {
  const figures = ctx.people.map((person, i): PersonFigures => {
    const years = rows
      .filter((r) => r.alive[i] === true)
      .map((r): PersonYear => {
        const part = r.premiumsByPerson[i]!
        return { t: r.t, value: personPremiumTotal(part), cover: part.cover }
      })
    const banded = rows.flatMap((r) =>
      r.alive[i] === true ? premiumsByAgeBand(person.currentAge + r.t, r.premiumsByPerson[i]!).map((b) => ({ ...b, cover: r.premiumsByPerson[i]!.cover })) : [],
    )
    const sum = (of: readonly PersonYear[]): number => of.reduce((a, y) => a + y.value, 0)
    const bands = HEALTH_AGE_BANDS.flatMap((id): PersonBand[] => {
      const inBand = banded.filter((y) => y.id === id)
      return inBand.some((y) => y.cover !== 'none') ? [{ id, value: inBand.reduce((a, y) => a + y.dollars, 0) }] : []
    })
    return { lifetime: sum(years), years, bands, thin: [] }
  })
  return compose(figures, ctx, essentials ? 'essentials' : 'steady', [copy.healthPeopleSteadyAdds])
}

/** Runs of consecutive years, as "2026" or "2026 to 2028". */
function spans(years: readonly number[]): string[] {
  const runs: [number, number][] = []
  for (const y of years) {
    const last = runs.at(-1)
    if (last !== undefined && last[1] === y - 1) last[1] = y
    else runs.push([y, y])
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a} to ${b}`))
}

const capitalize = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

function compose(figures: readonly PersonFigures[], ctx: HealthPeopleContext, basis: 'middle' | 'steady' | 'essentials', reading: readonly string[]): HealthPeopleView {
  const steady = basis !== 'middle'
  // In one future a person's bars add up to their lifetime: every figure prints on one grain, and the lifetime is the sum of
  // the bars as printed, so the reader's own addition holds without a finer figure than "about" can carry.
  // A $0 has no size of its own, so it sets no grain.
  const grain = deltaDollarBlock(...figures.flatMap((f) => [f.lifetime, ...f.bands.map((b) => b.value)]).filter((v) => v > 0))
  const printed = (v: number): number => Number(grain(v).replaceAll(',', ''))
  const fig = steady ? grain : formatDeltaDollar
  const lifetimeOf = (f: PersonFigures): string => (steady ? grain(f.bands.reduce((a, b) => a + printed(b.value), 0)) : formatDeltaDollar(f.lifetime))
  const bars = figures.map((f) => f.years.filter((y) => y.cover !== 'none'))
  const lastT = Math.max(0, ...bars.flatMap((b) => b.map((y) => y.t)))
  const people = figures.map((f, i): HealthPersonColumn => {
    const person = ctx.people[i]!
    const ageTitle = slots.claimsAgeAxis(capitalize(person.possessive))
    const start = ctx.startCalendarYear
    const unpriced = spans(f.years.filter((y) => y.cover === 'none').map((y) => start + y.t))
    return {
      id: `person-${i}`,
      name: person.label,
      // A person B9 priced nothing for has no lifetime figure: a $0 there would read as free cover for life.
      ...(f.lifetime > 0 || bars[i]!.length > 0 || f.bands.length > 0
        ? { lifetime: { figure: slots.healthFigure(lifetimeOf(f)), line: slots.healthPersonLifetime(person.possessive, basis) } }
        : {}),
      bands: f.bands.map((b) => ({
        id: b.id,
        name: BAND_NAME[b.id],
        value: b.value,
        mark: slots.healthFigure(fig(b.value)),
        point: slots.healthPersonBandPoint(person.label, BAND_NAME[b.id], fig(b.value), steady),
      })),
      yearsTitle: slots.healthPersonYears(ctx.calendarAxis ? undefined : slots.claimsAgeAxis(person.possessive)),
      years: bars[i]!.flatMap((y) =>
        y.cover === 'none'
          ? []
          : [{
              age: person.currentAge + y.t,
              year: start + y.t,
              value: y.value,
              point: slots.healthPersonYearPoint(ageTitle, person.currentAge + y.t, start + y.t, y.cover, formatDeltaDollar(y.value), steady),
            }],
      ),
      ages: { first: person.currentAge, last: person.currentAge + lastT },
      axisTitle: ctx.calendarAxis ? copy.chartAxisYear : ageTitle,
      axisOffset: ctx.calendarAxis ? start - person.currentAge : 0,
      lines: [
        ...f.years.flatMap((y) => turning65Line(person, y.t, y.cover, start + y.t) ?? []),
        ...unpriced.map((span) => slots.healthPersonNoPremium(person.mid, span, basis === 'middle')),
        ...f.thin.map((id) => slots.healthPersonBandThin(person.mid, BAND_STARTS[id])),
      ],
    }
  })
  const bandLattice = niceLattice(Math.max(1, ...figures.flatMap((f) => f.bands.map((b) => b.value))))
  const yearLattice = niceLattice(Math.max(1, ...bars.flatMap((b) => b.map((y) => y.value))))
  const some = (t: (y: PersonYear) => boolean): boolean => figures.some((f) => f.years.some(t))
  const both = (...covers: readonly PremiumCover[]): boolean => {
    const [a, b] = bars
    return a !== undefined && b !== undefined && a.some((y) => covers.includes(y.cover) && b.some((z) => z.t === y.t && covers.includes(z.cover)))
  }
  return {
    title: copy.healthPeopleTitle,
    bandsDescription: copy.healthPeopleBandsDescription,
    yearsDescription: copy.healthPeopleYearsDescription,
    legend: steady ? copy.healthPeopleLegendSteady : copy.healthPeopleLegendMiddle,
    people,
    bandLattice,
    bandDollar: mmAxisFormatterFor(bandLattice.ceiling),
    yearLattice,
    yearDollar: mmAxisFormatterFor(yearLattice.ceiling),
    lines: [
      ...reading,
      ...(some((y) => y.cover === 'other' || y.cover === 'other-then-medicare') ? [copy.healthPeopleOtherCover] : []),
      ...(both('marketplace', 'marketplace-then-medicare') ? [copy.healthPeopleMarketplaceSplit, copy.healthPeopleMarketplaceStates] : []),
      ...(both('medicare') ? [copy.healthPeopleMedicareSplit] : []),
      ...(ctx.workEnds !== undefined && some((y) => y.cover === 'none' && ctx.startCalendarYear + y.t < ctx.workEnds!) ? [ctx.spendsFromFirst === true ? copy.healthCoverThroughWorkFirst : copy.healthCoverThroughWork] : []),
      copy.healthPeopleOwnMedical,
    ],
  }
}
