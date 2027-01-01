/**
 * src/intake/conversionLines.ts: the lines a run has (gap 6's U7; `docs/plans/features/fill-to-a-line-build-spec.md`, KTD6
 * and KTD12), for the Action Items tray's line picker (`offeredConversionLines`) and the what-if's line refusal
 * (`applyBundle`'s `roth-line-absent`, through `linePlanHasLineYear`). It reads the run's BUILT params (insight 081), the
 * builder `acaPricedForRun` reads (`buildControlPreviewParams`, at the crowned offset on the date route), with the
 * engine's own tests for when a line exists. Its own module beside `intakeMap.ts` rather than inside it (the plan put it
 * there): a reader that moves no run, kept out of the file every engine-identity proof covers.
 */
import {
  CONVERSION_LINES,
  isBracketTopLine,
  isMedicareLine,
  type ConversionLine,
  type RothConversionLinePlan,
  type SimulationParams,
} from '@shared/model'
import { discountRulesInYear } from '@engine/acaRegime'
import { firstYearWithNoPay } from '@engine/benefitYear'
import { irmaa } from '@engine/constants/health'
import { acaTableForCoverageYear, fplForHousehold, irmaaBillScalesFor, irmaaScheduleAsCompared, irmaaTierSurchargeMonthly, slidingScalePtc, slidingScalePtcByStretch } from '@engine/healthOverlay'
import { bracketTopLineValue, marketplaceLimitLineValue, medicareLineValue } from '@engine/magiLandscape'
import { overlayHouseholdFor, priceShiftOfRun } from '@engine/simulate'
import { medicareBillsIncomeYear, overlayYearContext } from '@engine/taxOverlay'
import { monthsBeforeMedicare } from '@engine/turning65'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildControlPreviewParams } from './intakeMap'

/**
 * The sim years in which a run built from `params` has `line` (gap 6's KTD6 and KTD12; the plan's U7): the years a fill to
 * it can convert anything. The engine decides it inside each year (`taxOverlay.ts`'s line search): a bracket top whenever
 * tax is on; a Medicare line where the year's income is billed on the path (`medicareBillsIncomeYear`, the engine's own
 * test); the marketplace limit in a year priced on the marketplace (a finite positive enrolled premium: the built stream
 * already holds only the years someone is under 65) where someone can get the discount (`discountRulesInYear`: another plan's
 * premium has no limit to stay under) under rules with a limit (`marketplaceLimitLineValue`, null under the enhanced rules). Read here on the built params with every person living (the static household), so a year is counted
 * if it has the line on the path where nobody dies: a death can only take a marketplace member or a Medicare enrollee
 * away while the list is charged, so it may count a year a shorter path lacks (there the engine converts $0). One year it leaves out: a
 * worker's early death opens marketplace cover for the one left before the planned stop, on that path alone
 * (`OverlayParams.coverByFuture`), and a plan's years are the ones it has when nobody passes. `[]` with no params or no overlay (no tax, so no line).
 */
export function lineYearsInRun(params: SimulationParams | null, line: ConversionLine): readonly number[] {
  return lineYearAbsences(params, line).flatMap((a, t) => (a === null ? [t] : []))
}

/**
 * Why a sim year of the run has no `line` ({@link lineYearAbsences}; the register's Tier 2 *A line plan the tray holds
 * doesn't say which years of its window it fills until it is applied*, its applied-window half: where a plan's window
 * runs past its line's years, the pages say why in the household's terms). Each arm is one branch of the engine's own
 * test for the line, on the static household (everyone living), never a re-derivation from the draft's ages (insight 132):
 *  - `off`: no year of the run has the line at all (no tax, no health pricing, no marketplace quote, or nobody's income is
 *    ever billed): the plan's own "no year of this plan has that line" says it, with nothing more to add;
 *  - `working`: the marketplace limit, in a year nobody is priced on the marketplace, someone is not yet on Medicare and
 *    someone still works: the household's working window (`buildHealthcareStreams` zeroes the marketplace premium until
 *    the last cover from work ends; a member past 65 still working is not enrolled, `medicareOnsetForPerson`). Per person,
 *    `working` (each to their own stop, `retirementAge − currentAge`, the offset the run prices their pay and the window
 *    on) and `onMedicare` (the engine's own enrolment that year), so the words can say who is covered how;
 *  - `unpriced`: the marketplace limit, in a year nobody works, someone is under 65 and the marketplace still prices
 *    nothing (a quote of $0): no reason the household would recognise, so the pages add nothing;
 *  - `all-medicare`: the marketplace limit, in a year everyone is on Medicare (the engine's own enrolment,
 *    `overlayYearContext` over the run's onsets); `turning65` names the people whose Medicare starts that year at 65
 *    (their onset is their 65th year) and whose months before the birthday B9 still counts as Medicare: their birth month
 *    is blank, or the year is the plan's first and B9 can't price them. A known month prices those months (the year then has the line), and January
 *    has none;
 *  - `no-discount`: the marketplace limit, in a year that charges cover before Medicare but where nobody can get the discount
 *    (COBRA, a former employer's plan, another plan at full price, or someone who could join the plan at work);
 *  - `no-limit-rules`: the marketplace limit, in a year priced on the marketplace under rules with no limit (the bigger
 *    discount's);
 *  - `before-first-bill`: a Medicare line, in a year before `firstIncomeSimYear`, the first year whose income a Medicare
 *    bill reads (each bill reads the income `lookback` years before it);
 *  - `after-last-bill`: a Medicare line, in a year whose bill would fall past the run's last year;
 *  - `no-bill`: a Medicare line, in a later year no bill reads (none on the static household, whose enrolment never ends:
 *    kept so the classification is total).
 */
export type LineAbsence =
  | { readonly kind: 'off' }
  | { readonly kind: 'working'; readonly working: readonly boolean[]; readonly onMedicare: readonly boolean[] }
  | { readonly kind: 'unpriced' }
  | { readonly kind: 'all-medicare'; readonly turning65: readonly number[] }
  | { readonly kind: 'no-discount' }
  | { readonly kind: 'no-limit-rules' }
  | { readonly kind: 'before-first-bill'; readonly firstIncomeSimYear: number; readonly lookback: number }
  | { readonly kind: 'after-last-bill'; readonly lookback: number }
  | { readonly kind: 'no-bill' }

/**
 * Each sim year of the run built from `params`, `null` where it has `line` and otherwise why not ({@link LineAbsence}):
 * the ONE per-year reading {@link lineYearsInRun} takes its years from, so a year's reason can never disagree with whether
 * the run has the line there. `[]` with no params.
 */
export function lineYearAbsences(params: SimulationParams | null, line: ConversionLine): readonly (LineAbsence | null)[] {
  if (params === null) return []
  const horizon = params.maxHorizonYears
  const overlay = params.overlay
  const every = (a: LineAbsence | null): (LineAbsence | null)[] => new Array<LineAbsence | null>(horizon).fill(a)
  const off: LineAbsence = { kind: 'off' }
  if (overlay === undefined || !overlay.taxEnabled) return every(off)
  if (isBracketTopLine(line)) return every(null)
  const config = overlayHouseholdFor(params).config
  if (!('household' in config)) return every(off)
  const household = config.household
  if (isMedicareLine(line)) {
    const lookback = irmaa.value.magiLookbackYears
    const billed = Array.from({ length: horizon }, (_, t) =>
      medicareBillsIncomeYear({
        healthcareOn: overlay.healthcareEnabled === true,
        household,
        householdYears: [],
        medicareOnsetSimYear: overlay.medicareOnsetSimYear,
        t,
        lookback,
        horizon,
      }),
    )
    const first = billed.indexOf(true)
    if (first < 0) return every(off)
    return billed.map((b, t): LineAbsence | null =>
      b
        ? null
        : t + lookback >= horizon
          ? { kind: 'after-last-bill', lookback }
          : t < first
            ? { kind: 'before-first-bill', firstIncomeSimYear: first, lookback }
            : { kind: 'no-bill' },
    )
  }
  const enrolled = overlay.enrolledPremium
  // The months before a 65th birthday are marketplace cover only for someone who had it the year before.
  const cover = overlay.preMedicareCover
  const hadMarketplace = (i: number, t: number): boolean => cover === undefined || t === 0 || (cover[i]?.marketplace[t - 1] ?? 0) > 0
  if (overlay.healthcareEnabled !== true || enrolled === undefined) return every(off)
  return Array.from({ length: horizon }, (_, t): LineAbsence | null => {
    const e = enrolled[t]
    const year = overlay.startCalendarYear + t
    if (e !== undefined && Number.isFinite(e) && e > 0) {
      if (!discountRulesInYear(e, overlay.slcsp?.[t], overlay.preMedicareCover)) return { kind: 'no-discount' }
      return marketplaceLimitLineValue(acaTableForCoverageYear(overlay.enhancedSubsidies === true, year), params.people.length, year, priceShiftOfRun(params)) !== null
        ? null
        : { kind: 'no-limit-rules' }
    }
    const year0 = overlayYearContext(household, [], t, priceShiftOfRun(params), overlay.medicareOnsetSimYear)
    if (year0.medicareEnrolledCount >= year0.livingCount) {
      // Whose Medicare starts this year at 65 (the onset is their 65th sim year, not a later stop from work), counted whole.
      const turning65 = params.people.flatMap((p, i) =>
        65 - p.currentAge === t && (overlay.medicareOnsetSimYear?.[i] ?? t) === t && hadMarketplace(i, t) && (p.birthMonth === undefined || (t === 0 && monthsBeforeMedicare(p.birthMonth) > 0 && overlay.medicareMidFirstYear?.[i] !== true))
          ? [i]
          : [],
      )
      return { kind: 'all-medicare', turning65 }
    }
    const working = params.people.map((p) => t < firstYearWithNoPay(p))
    if (!working.some(Boolean)) return { kind: 'unpriced' }
    return { kind: 'working', working, onMedicare: params.people.map((_, i) => year0.medicareEnrolledIndices.includes(i)) }
  })
}

/** The first sim year from `fromSimYear` on in which the run built from `params` has `line`, or `undefined` where it has
 *  none ({@link lineYearsInRun}). */
export function firstLineYear(params: SimulationParams | null, line: ConversionLine, fromSimYear: number): number | undefined {
  return lineYearsInRun(params, line).find((t) => t >= fromSimYear)
}

/** A line the Action Items tray offers, with the first sim year a plan can still fill to it (`undefined` for the row's own
 *  line where the run no longer has it). */
export interface OfferedConversionLine {
  readonly line: ConversionLine
  readonly firstYear: number | undefined
  /** Where the line sits and what crossing it costs in that first year ({@link linePlace}); absent with no first year. */
  readonly place?: LinePlace
}

/** A line's place and price in one sim year, as the tray's picker lists them under its name (the fill-to-a-line plan's
 *  U9 card, (f): no line's place in dollars, the marketplace limit alone with no price). Every figure in today's
 *  dollars, read in the year's own frame with nobody's death assumed (the run's people as the year starts). */
export interface LinePlace {
  /** The calendar year it is read in. */
  readonly year: number
  /** The line's value in its own income: taxable income for a bracket top, income for Medicare for a Medicare line, income
   *  for the marketplace for the limit. */
  readonly value: number
  /** A Medicare line: what each person on Medicare pays a month above it (Part B's and Part D's surcharges together), on
   *  the bill this income year sets, and who is on Medicare for that bill (indices into the run's people). */
  readonly medicare?: { readonly monthly: number; readonly billYear: number; readonly enrolled: readonly number[] }
  /** The marketplace limit: the year's discount at the limit, which one dollar over it ends (the run's own benchmark and
   *  enrolled premium, the year loop's own sum: `min(enrolled, slidingScalePtc(limit, …))`, by the month in the year someone
   *  turns 65). */
  readonly discount?: number
}

/** {@link LinePlace} for `line` in sim year `t` of the run built from `params`, a year the run has the line in
 *  ({@link firstLineYear}); undefined where the run has no overlay to read it in. */
export function linePlace(params: SimulationParams | null, line: ConversionLine, t: number): LinePlace | undefined {
  const overlay = params?.overlay
  if (params === null || overlay === undefined) return undefined
  const config = overlayHouseholdFor(params).config
  if (!('household' in config)) return undefined
  const household = config.household
  const year = overlay.startCalendarYear + t
  // The run's own price shift (the engine-stresses plan's KTD6; absent on every plan's own run), so a line reads as the
  // run built from these params prices it.
  const priceShift = priceShiftOfRun(params)
  const ctx = overlayYearContext(household, [], t, priceShift, overlay.medicareOnsetSimYear)
  if (isBracketTopLine(line)) return { year, value: bracketTopLineValue(line, ctx.filing, year, priceShift) }
  if (isMedicareLine(line)) {
    const schedule = irmaaScheduleAsCompared(irmaa.value, year, priceShift)
    const value = medicareLineValue(line, schedule, ctx.filing)
    const monthly = irmaaTierSurchargeMonthly(value + 1, ctx.filing, schedule, irmaaBillScalesFor(schedule))
    const bill = overlayYearContext(household, [], t + schedule.magiLookbackYears, priceShift, overlay.medicareOnsetSimYear)
    return {
      year,
      value,
      medicare: { monthly, billYear: year + schedule.magiLookbackYears, enrolled: bill.medicareEnrolledIndices },
    }
  }
  const table = acaTableForCoverageYear(overlay.enhancedSubsidies === true, year)
  const limit = marketplaceLimitLineValue(table, ctx.livingCount, year, priceShift)
  const enrolled = overlay.enrolledPremium?.[t]
  const slcsp = overlay.slcsp?.[t]
  if (limit === null || enrolled === undefined || slcsp === undefined || !discountRulesInYear(enrolled, slcsp, overlay.preMedicareCover)) return undefined
  const fplDollar = fplForHousehold(ctx.livingCount, year, priceShift)
  const stretches = household.partYears?.[t]?.stretches
  const discount =
    stretches === undefined ? Math.min(enrolled, slidingScalePtc(limit, slcsp, fplDollar, table)) : slidingScalePtcByStretch(limit, slcsp, enrolled, fplDollar, table, stretches)
  return { year, value: limit, discount }
}

/** The lines the Action Items tray offers a Roth plan (KTD12, KTD2): of the offered lines (the 10 to 32% tops, the first to
 *  fourth Medicare surcharge lines, the marketplace limit), every one the run the tray compares against
 *  (`buildControlPreviewParams` at `runOffsetYears`, the offset the what-if's own run and Apply read on the date route)
 *  has in some year a plan can still start in (`fromSimYear`: the plan clock's first year not yet passed, so an aged plan
 *  is never offered a line whose only years are gone), in the vocabulary's order, plus `own` (the row's own lines: the
 *  pending what-if's, else the plan's) even where the run no longer has it, so a pick is never dropped. */
export function offeredConversionLines(
  d: ScenarioDraft,
  runOffsetYears: number | undefined,
  own: readonly ConversionLine[],
  fromSimYear: number,
): readonly OfferedConversionLine[] {
  // No offset on the date route (no run there yet): null, so only the row's own line.
  const params = buildControlPreviewParams(d, runOffsetYears)
  return CONVERSION_LINES.flatMap((line) => {
    const firstYear = TRAY_OFFERED_LINES.has(line) || own.includes(line) ? firstLineYear(params, line, fromSimYear) : undefined
    const place = firstYear === undefined ? undefined : linePlace(params, line, firstYear)
    return firstYear !== undefined || own.includes(line) ? [{ line, firstYear, ...(place !== undefined ? { place } : {}) }] : []
  })
}

/** The lines the tray offers by kind (KTD2): the 35% top and the fifth Medicare line sit past the plan's design ceiling. */
const TRAY_OFFERED_LINES: ReadonlySet<ConversionLine> = new Set<ConversionLine>([
  'bracket-10',
  'bracket-12',
  'bracket-22',
  'bracket-24',
  'bracket-32',
  'medicare-1',
  'medicare-2',
  'medicare-3',
  'medicare-4',
  'marketplace-limit',
])

/** Does a line plan convert in any year of its own window on the run built from `params` (KTD12)? The window's sim years
 *  are `startYearOffset` to `startYearOffset + years − 1`, cut at the horizon as `expandRothConversion` cuts them. */
export function linePlanHasLineYear(params: SimulationParams | null, plan: RothConversionLinePlan): boolean {
  const end = plan.startYearOffset + plan.years
  return lineYearsInRun(params, plan.line).some((t) => t >= plan.startYearOffset && t < end)
}
