/**
 * src/ui/screens/investment/allocationPathView.ts: Investment → Allocation Path (the shifting mix build; RightCapital's
 * page of the same name). PURE: the live draft in, the page's view out, every word through `copy.ts`.
 *
 * THE MIX IS THE RUN'S: each year is `mixPath.ts`'s own, the one the engine's by-year stock share is built from, printed by
 * Asset Allocation's one rounding rule (`mixPercents`), so every row and every year of the chart adds up to 100%. The words
 * a plan without a readable mix gets are Asset Allocation's own (no accounts, one with no mix, a balance still owed).
 *
 * THE YEARS DRAWN run from the plan's first to the year the younger of them reaches {@link DRAWN_TO_AGE}, or five years past
 * the change where that is later, inside the plan's own last year. The table prints the years the mix moves and folds the
 * years it holds.
 */
import { oneTimeYearRange } from '@intake/intakeMap'
import { liveMixPath, mixIn, mixPathPassed } from '@intake/mixPath'
import { MIX_PARTS, blendedMix } from '@intake/householdMix'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { offsetFromYear, type TimeAxis } from '../../displaySettings'
import { tablePerson } from '../../workbench/tableRun'
import { PART_LOOK, assetAllocationView, cashNotes, mixPercents, type MixPart, type SwatchPattern } from './investmentView'

export const DRAWN_TO_AGE = 95

export interface PathPartView {
  readonly id: MixPart
  readonly name: string
  readonly colorIndex: number
  readonly pattern: SwatchPattern
  /** `value`: the drawn height, unrounded, so a steady change draws straight; `pct`: the printed whole percent. */
  readonly points: readonly { readonly year: number; readonly value: number; readonly pct: number }[]
}

export interface PathRow {
  readonly id: number
  /** "2031", "2026 to 2030" (held), or "2041 on". */
  readonly years: string
  /** Each person's age as the row's first year ends its birthday: blank where it is not known. */
  readonly ages: readonly string[]
  readonly pcts: Readonly<Record<MixPart, string>>
}

export type AllocationPathView =
  | { readonly kind: 'words'; readonly words: readonly string[] }
  | {
      readonly kind: 'path'
      /** What the plan does with the mix: holds it, moves it, or has already moved it. */
      readonly lead: string
      readonly door: string
      readonly parts: readonly PathPartView[]
      readonly rows: readonly PathRow[]
      readonly ageHeads: readonly string[]
      readonly axisTitle: string
      readonly axisOffset: number
      readonly pointWords: (at: number, part: string, pct: number) => string
      readonly notes: readonly string[]
    }

const PART_NAME: Readonly<Record<MixPart, string>> = { stock: copy.assetStocks, bond: copy.assetBonds, cash: copy.assetCash }
const cap = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

export function allocationPathView(d: ScenarioDraft, timeAxis: TimeAxis): AllocationPathView {
  const asset = assetAllocationView({ draft: d, scope: 'all', whatIf: { name: '', levers: [] } })
  if (asset.kind === 'words') return asset
  const today = blendedMix(d.enteredAccounts, d.tickerClassifications)!.mix
  const path = liveMixPath(d)
  const start = d.startCalendarYear
  const mixOf = (year: number) => (path === null ? today : mixIn(path, year))
  const pctsIn = (year: number) => mixPercents(mixOf(year))
  const ages = d.people.map((p) => p.currentAge)
  const known = ages.filter((a): a is number => a !== undefined)
  const toAge = known.length === 0 ? start + 30 : start + DRAWN_TO_AGE - Math.min(...known)
  const last = Math.min(Math.max(toAge, start + 5, path === null ? 0 : path.byYear + 5), oneTimeYearRange(d).last ?? Infinity)
  const years = Array.from({ length: last - start + 1 }, (_, t) => start + t)
  const row = (year: number, words: string): PathRow => {
    const p = pctsIn(year)
    return {
      id: year,
      years: words,
      ages: ages.map((a) => (a === undefined ? '' : String(a + year - start))),
      pcts: { stock: slots.assetPct(p.stock), bond: slots.assetPct(p.bond), cash: slots.assetPct(p.cash) },
    }
  }
  const rows: PathRow[] = []
  if (path !== null) {
    rows.push(row(start, path.heldTo > start ? slots.mixPathHeldYears(start, path.heldTo) : String(start)))
    for (let year = path.heldTo + 1; year < path.byYear; year++) rows.push(row(year, String(year)))
  }
  rows.push(row(path?.byYear ?? start, slots.mixPathAndAfter(path?.byYear ?? start)))
  const heads = d.people.map((_, i) => slots.claimsAgeAxis(cap(tablePerson(d, i, 0, 0).possessive)))
  // The ages axis is the first person's, as every year chart's is; it needs that age.
  const first = ages[0]
  const onAges = timeAxis === 'ages' && first !== undefined
  const axisTitle = onAges ? heads[0]! : copy.chartAxisYear
  return {
    kind: 'path',
    lead:
      path !== null
        ? path.byYear - path.heldTo === 1
          ? slots.mixPathMovesOnce(path.byYear)
          : slots.mixPathMoves(path.heldTo + 1, path.byYear)
        : mixPathPassed(d)
          ? slots.mixPathPassed(d.mixPath!.byYear, start)
          : copy.mixPathHeld,
    door: d.mixPath === undefined ? copy.mixPathEnter : copy.mixPathChange,
    parts: MIX_PARTS.map((id) => ({ id, name: PART_NAME[id], ...PART_LOOK[id], points: years.map((year) => ({ year, value: mixOf(year)[id] * 100, pct: pctsIn(year)[id] })) })),
    rows,
    ageHeads: heads,
    axisTitle,
    axisOffset: onAges ? offsetFromYear(timeAxis, { startYear: start, startAge: first }) : 0,
    pointWords: (at, part, pct) => slots.mixPathPoint(`${axisTitle} ${at}`, part, pct),
    notes: [copy.mixPathChartOrder, ...cashNotes(d), ...(path !== null ? [copy.mixPathSalesHelp] : []), copy.mixPathFundHelp],
  }
}
