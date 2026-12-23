/**
 * The mix that shifts (the shifting mix build, `docs/plans/features/shifting-mix.md`): the household's saved path
 * (`MixPath`), read year by year. ONE home: the run's by-year stock share and its yield (`intakeMap.ts`), Investment →
 * Allocation Path, the Goals card, the tray's words and Stress Test all read these, never the saved fields.
 *
 * THE RULE. Year 0 is the plan's own first year (`startCalendarYear`, the engine's sim year 0), never the clock: a plan
 * built in 2026 and reopened in 2031 still runs from 2026, until he moves it (`src/ui/planMove.ts`). That year holds today's mix exactly, the blend of the accounts.
 * From the first year it changes (the one entered, else the plan's second year) each part moves by the same amount a year,
 * and from the end year on it is the target itself. The same year in both is one change, all at once. An end year at or before the first year is a change already made: nothing of it runs, and the
 * card says so.
 *
 * THREE PARTS, though the run reads one (stocks against the rest, `stockWeightForBlend`): the yield reads all three, the
 * page draws all three, and a build that gives cash its own return needs only a second share off the same mix.
 */
import type { MixPath } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { MIX_PARTS, blendedMix, type Mix, type MixPart } from './householdMix'

type PathDraft = Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications' | 'startCalendarYear' | 'mixPath'>

/** A path the run follows: today's mix, the target as shares of 1, and the calendar years it moves between. */
export interface LiveMixPath {
  readonly today: Mix
  readonly target: Mix
  /** The last year that holds today's mix. */
  readonly heldTo: number
  /** The first year that holds the target. */
  readonly byYear: number
}

/** The saved target as shares of 1, over its own sum (it can miss 100 by a hair, as any mix entered by hand). */
export function targetMix(path: Pick<MixPath, 'stockPct' | 'bondPct' | 'cashPct'>): Mix {
  const sum = path.stockPct + path.bondPct + path.cashPct
  return { stock: path.stockPct / sum, bond: path.bondPct / sum, cash: path.cashPct / sum }
}

/** Has the saved change already ended by the plan's first year? */
export const mixPathPassed = (d: Pick<ScenarioDraft, 'startCalendarYear' | 'mixPath'>): boolean => d.mixPath !== undefined && d.mixPath.byYear <= d.startCalendarYear

/** The path the run follows, or null: none saved, one already ended, no mix today to move from (no accounts, one with no
 *  mix, or a $0 total), or a target the accounts already hold, so no page says a mix moves when it doesn't. */
export function liveMixPath(d: PathDraft): LiveMixPath | null {
  const path = d.mixPath
  if (path === undefined || mixPathPassed(d)) return null
  const today = blendedMix(d.enteredAccounts, d.tickerClassifications)?.mix
  if (today === undefined) return null
  const target = targetMix(path)
  if (MIX_PARTS.every((p) => Math.abs(target[p] - today[p]) < 1e-9)) return null
  return { today, target, heldTo: Math.max((path.fromYear ?? d.startCalendarYear + 1) - 1, d.startCalendarYear), byYear: path.byYear }
}

/** How far along the path a calendar year stands: 0 through the start, 1 from the end. */
export function mixPathShare(path: LiveMixPath, year: number): number {
  if (year <= path.heldTo) return 0
  if (year >= path.byYear) return 1
  return (year - path.heldTo) / (path.byYear - path.heldTo)
}

/** One part in a calendar year. Today's figure and the target's come back as they are; between them, today's plus its
 *  share of the difference, so a part the path never moves keeps its bits. */
export function mixPartIn(path: LiveMixPath, part: MixPart, year: number): number {
  const share = mixPathShare(path, year)
  const today = path.today[part]
  if (share === 0) return today
  if (share === 1) return path.target[part]
  return Math.min(1, Math.max(0, today + (path.target[part] - today) * share))
}

/** The whole mix in a calendar year. */
export function mixIn(path: LiveMixPath, year: number): Mix {
  const [stock, bond, cash] = MIX_PARTS.map((p) => mixPartIn(path, p, year))
  return { stock: stock!, bond: bond!, cash: cash! }
}
