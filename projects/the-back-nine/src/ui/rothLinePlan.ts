/**
 * A Roth plan that fills to a line (gap 6, `docs/plans/features/fill-to-a-line-build-spec.md` KTD2 and KTD11), as the
 * pages name it: the line, and the years the plan fills to it, never an amount (none exists until the engine sizes each
 * year inside its loop).
 *
 * KTD11's ONE HELPER for those years is {@link lineFillYears}: it reads the committed answer's own rows, where the engine
 * records `lineFill` only in a year whose rules have the line (`LedgerLoopRow.lineFill`, gap 6's U2 step 6). The shell
 * hands those rows to every composer that names a plan (Settings, the Winner card, the tray, the rail's recommendation
 * words), so no page works the years out on its own.
 */
import { isRothLinePlan, sameRothConversionPlan, type ConversionLine, type LedgerLoopRow, type RothConversionLinePlan, type RothConversionPlan } from '@shared/model'
import { copy, type CopyKey } from './copy'

/** Each line's name, once (exhaustive, so a line added to the vocabulary fails `tsc` here until it has words: insight 147). */
export const CONVERSION_LINE_NAME_KEY: Readonly<Record<ConversionLine, CopyKey>> = {
  'bracket-10': 'conversionLineBracket10',
  'bracket-12': 'conversionLineBracket12',
  'bracket-22': 'conversionLineBracket22',
  'bracket-24': 'conversionLineBracket24',
  'bracket-32': 'conversionLineBracket32',
  'bracket-35': 'conversionLineBracket35',
  'medicare-1': 'conversionLineMedicare1',
  'medicare-2': 'conversionLineMedicare2',
  'medicare-3': 'conversionLineMedicare3',
  'medicare-4': 'conversionLineMedicare4',
  'medicare-5': 'conversionLineMedicare5',
  'marketplace-limit': 'conversionLineMarketplaceLimit',
}

/** A line's name in running text ("the top of the 22% tax bracket"). */
export const conversionLineName = (line: ConversionLine): string => copy[CONVERSION_LINE_NAME_KEY[line]]

/** The committed answer's rows, as a composer reads a line plan's years from them. */
export interface CommittedPlanRows {
  /** The Roth plan the rows ran under (the committed answer's draft's own), absent when it ran none. */
  readonly plan: RothConversionPlan | undefined
  readonly rows: readonly LedgerLoopRow[]
  /** The plan's build year: row t's calendar year is this plus t. */
  readonly startCalendarYear: number
}

/**
 * The calendar years a line plan fills to its line: every committed row that records the line (`lineFill`), in
 * calendar years. `null` when the years are not known from rows in hand: no rows, or rows run under a different Roth
 * plan than the one being named (a draft edited since the reading, or a what-if's plan), so a page never names years
 * another plan's run produced. An empty list is a real answer: no year of the plan has the line (KTD12).
 */
export function lineFillYears(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined): readonly number[] | null {
  if (committed === null || committed === undefined) return null
  if (committed.plan === undefined || !sameRothConversionPlan(committed.plan, plan)) return null
  return committed.rows.flatMap((r) => (r.lineFill !== undefined && r.lineFill.kind === plan.line ? [committed.startCalendarYear + r.t] : []))
}

/** The line plan held in `plan`, else undefined (a narrowing the composers share). */
export const linePlanOf = (plan: RothConversionPlan | null | undefined): RothConversionLinePlan | undefined =>
  plan !== null && plan !== undefined && isRothLinePlan(plan) ? plan : undefined
