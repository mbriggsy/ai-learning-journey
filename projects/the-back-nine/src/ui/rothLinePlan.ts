/**
 * A Roth plan that fills to a line (gap 6, `docs/plans/features/fill-to-a-line-build-spec.md` KTD2 and KTD11), as the
 * pages name it: the line, and the years the plan fills to it, never an amount (none exists until the engine sizes each
 * year inside its loop).
 *
 * KTD11's ONE HELPER for those years is {@link lineYears}: it reads the committed answer's own rows, where the engine
 * records `lineFill` only in a year whose rules have the line (`LedgerLoopRow.lineFill`, gap 6's U2 step 6), and splits
 * them by whether the year converts anything. The shell
 * hands those rows to every composer that names a plan (Settings, the Winner card, the tray, the rail's recommendation
 * words), so no page works the years out on its own.
 */
import {
  isMedicareLine,
  isRothLinePlan,
  MEDICARE_LINE_NUMBER,
  sameRothConversionPlan,
  type ConversionLine,
  type FilingStatus,
  type LedgerLoopRow,
  type RothConversionLinePlan,
  type RothConversionPlan,
} from '@shared/model'
import { irmaa } from '@engine/constants/health'
import { irmaaBillScalesFor, irmaaScheduleAsCompared, irmaaTierSurchargeMonthly } from '@engine/healthOverlay'
import { irmaaTierStepLine } from '@engine/magiLandscape'
import { copy, slots, type CopyKey } from './copy'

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

/** A line as the tray's picker offers it (gap 6's U7, step 2): its name, and for a Medicare surcharge line what crossing it
 *  costs, by its effect: the monthly surcharge each enrolled person pays on income above it (Part B's and Part D's
 *  together, the ONE tier lookup `irmaaTierSurchargeMonthly`), on the first bill a fill can reach. `firstIncomeYear` is
 *  the first calendar year the plan can fill to the line (the tray's `offeredConversionLines`); its line is the one
 *  compared for that year and the price is that bill's (income year + the look-back), at the scales the engine bills it
 *  at (`irmaaBillScalesFor`, the step card's frame: the register's closed Tier 0 *The Medicare step card prices crossing
 *  the next surcharge step at 2026 prices...*), in today's dollars. With no such year (the row's own line, which its run no
 *  longer has) the name alone: no figure is better than one priced in the wrong year. */
export function conversionLineChoice(line: ConversionLine, firstIncomeYear?: number, filing?: FilingStatus): string {
  if (!isMedicareLine(line) || firstIncomeYear === undefined || filing === undefined) return slots.trayRothLineChoice(conversionLineName(line))
  const schedule = irmaaScheduleAsCompared(irmaa.value, firstIncomeYear)
  const lastSafe = irmaaTierStepLine(schedule, MEDICARE_LINE_NUMBER[line] - 1, filing).lastSafeMagi
  const monthly = irmaaTierSurchargeMonthly(lastSafe + 1, filing, schedule, irmaaBillScalesFor(schedule))
  return slots.trayRothMedicareLineChoice(conversionLineName(line), Math.round(monthly).toLocaleString('en-US'), firstIncomeYear + schedule.magiLookbackYears)
}

/** The committed answer's rows, as a composer reads a line plan's years from them. */
export interface CommittedPlanRows {
  /** The Roth plan the rows ran under (the committed answer's draft's own), absent when it ran none. */
  readonly plan: RothConversionPlan | undefined
  readonly rows: readonly LedgerLoopRow[]
  /** The plan's build year: row t's calendar year is this plus t. */
  readonly startCalendarYear: number
}

/** A line plan's years as its committed rows give them (KTD11), in calendar years: `fills`, the years whose row records
 *  the line (`lineFill`) and converts a dollar or more; `none`, the years whose row records the line and converts
 *  nothing (the year's income is already over the line, or no pre-tax money is left to convert). The engine records
 *  `lineFill` wherever the line EXISTS (KTD6), whatever the search found, so a page that named every such year would say
 *  the plan converts in years it converts $0 (the U11 review: `surplus` filling to the 12% top for fifteen years converts
 *  nothing from 2035, where its required withdrawals alone are over the top). */
export interface LineYears {
  readonly fills: readonly number[]
  readonly none: readonly number[]
}

/**
 * KTD11's ONE reading of a line plan's years from the committed rows ({@link LineYears}). `null` when the years are not
 * known from rows in hand: no rows, or rows run under a different Roth plan than the one being named (a draft edited
 * since the reading, or a what-if's plan), so a page never names years another plan's run produced. Both lists empty is
 * a real answer: no year of the plan has the line (KTD12).
 */
export function lineYears(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined): LineYears | null {
  if (committed === null || committed === undefined) return null
  if (committed.plan === undefined || !sameRothConversionPlan(committed.plan, plan)) return null
  const fills: number[] = []
  const none: number[] = []
  for (const r of committed.rows) {
    if (r.lineFill === undefined || r.lineFill.kind !== plan.line) continue
    ;(r.conversion >= 1 ? fills : none).push(committed.startCalendarYear + r.t)
  }
  return { fills, none }
}

/** A line plan's echo, wherever a page names the plan as it stands (Settings, the Winner card, Health Care's tile): the
 *  line, the years it converts in and the years it converts nothing ({@link lineYears}). */
export function lineEchoWords(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined): string {
  const ly = lineYears(plan, committed)
  return slots.rothPlanEchoLine(conversionLineName(plan.line), ly?.fills ?? null, ly?.none)
}

/** The calendar years a line plan converts in, filling to its line ({@link lineYears}' `fills`); `null` as there. */
export function lineFillYears(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined): readonly number[] | null {
  return lineYears(plan, committed)?.fills ?? null
}

/** The line plan held in `plan`, else undefined (a narrowing the composers share). */
export const linePlanOf = (plan: RothConversionPlan | null | undefined): RothConversionLinePlan | undefined =>
  plan !== null && plan !== undefined && isRothLinePlan(plan) ? plan : undefined
