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
import { irmaa } from '@engine/constants/health'
import { acaTableForCoverageYear } from '@engine/healthOverlay'
import { marketplaceLimitLineValue } from '@engine/magiLandscape'
import { overlayHouseholdFor } from '@engine/simulate'
import { medicareBillsIncomeYear } from '@engine/taxOverlay'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildControlPreviewParams } from './intakeMap'

/**
 * The sim years in which a run built from `params` has `line` (gap 6's KTD6 and KTD12; the plan's U7): the years a fill to
 * it can convert anything. The engine decides it inside each year (`taxOverlay.ts`'s line search): a bracket top whenever
 * tax is on; a Medicare line where the year's income is billed on the path (`medicareBillsIncomeYear`, the engine's own
 * test); the marketplace limit in a year priced on the marketplace (a finite positive enrolled premium: the built stream
 * already holds only the years someone is under 65) under rules with a limit (`marketplaceLimitLineValue`, null under the
 * enhanced rules). Read here on the built params with every person living (the static household), so a year is counted
 * if it has the line on the path where nobody dies: a death can only take a marketplace member or a Medicare enrollee
 * away, so this never misses a year some path has, and it may count a year a shorter path lacks (there the engine
 * converts $0). `[]` with no params or no overlay (no tax, so no line).
 */
export function lineYearsInRun(params: SimulationParams | null, line: ConversionLine): readonly number[] {
  const overlay = params?.overlay
  if (params === null || overlay === undefined || !overlay.taxEnabled) return []
  const horizon = params.maxHorizonYears
  const all = Array.from({ length: horizon }, (_, t) => t)
  if (isBracketTopLine(line)) return all
  if (isMedicareLine(line)) {
    const config = overlayHouseholdFor(params).config
    if (!('household' in config)) return []
    return all.filter((t) =>
      medicareBillsIncomeYear({
        healthcareOn: overlay.healthcareEnabled === true,
        household: config.household,
        householdYears: [],
        medicareOnsetSimYear: overlay.medicareOnsetSimYear,
        t,
        lookback: irmaa.value.magiLookbackYears,
        horizon,
      }),
    )
  }
  if (overlay.healthcareEnabled !== true) return []
  const enrolled = overlay.enrolledPremium ?? []
  return all.filter((t) => {
    const e = enrolled[t]
    if (e === undefined || !Number.isFinite(e) || !(e > 0)) return false
    const year = overlay.startCalendarYear + t
    return marketplaceLimitLineValue(acaTableForCoverageYear(overlay.enhancedSubsidies === true, year), params.people.length, year) !== null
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
}

/** The lines the Action Items tray offers a Roth plan (KTD12, KTD2): of the offered lines (the 10 to 32% tops, the first to
 *  fourth Medicare surcharge lines, the marketplace limit), every one the run the tray compares against
 *  (`buildControlPreviewParams` at `runOffsetYears`, the offset the what-if's own run and Apply read on the date route)
 *  has in some year a plan can still start in (`fromSimYear`: the plan clock's first year not yet passed, so an aged plan
 *  is never offered a line whose only years are gone), in the vocabulary's order, plus `own` (the row's own line: the
 *  pending what-if's, else the plan's) even where the run no longer has it, so a pick is never dropped. */
export function offeredConversionLines(
  d: ScenarioDraft,
  runOffsetYears: number | undefined,
  own: ConversionLine | undefined,
  fromSimYear: number,
): readonly OfferedConversionLine[] {
  // No offset on the date route (no run there yet): null, so only the row's own line.
  const params = buildControlPreviewParams(d, runOffsetYears)
  return CONVERSION_LINES.flatMap((line) => {
    const firstYear = TRAY_OFFERED_LINES.has(line) || line === own ? firstLineYear(params, line, fromSimYear) : undefined
    return firstYear !== undefined || line === own ? [{ line, firstYear }] : []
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
