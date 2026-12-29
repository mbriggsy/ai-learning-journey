/**
 * src/ui/screens/retirement/styleTableView.ts: the table that prices a spending style, for a page that draws several of a
 * plan's counts read with it (Stress Test's bars, Social Security's choices). One row a count: with the style, without it, and
 * what the style takes off spending there, all three off one run. A count with a style never stands without its cost, so the
 * table is always open. PURE; `StyleTable.tsx` draws it.
 */
import type { SpendingStyleKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots, type PriceBase } from '../../copy'
import { styleCost, type PriceFormPick } from '../../headlineWords'
import type { ReadWith } from '../../outcomeStates'
import { ringFace } from '../../ringReading'
import type { RuledPair, StyledHalf, WhatIfReading } from '../../workbench/whatIfRun'

export interface StyleTableView {
  readonly label: string
  readonly heads: { readonly row: string; readonly with: string; readonly without: string; readonly cost: string }
  readonly rows: readonly StyleTableRow[]
  /** What the counts and the cuts can't say on their own, under the rows. */
  readonly notes: readonly string[]
}
export interface StyleCells {
  readonly with: string
  readonly without: string
  /** Empty where the row has no count with the style. */
  readonly cost: string
}
export interface StyleTableRow extends StyleCells {
  readonly id: string
  readonly name: string
  /** Empty where the name says it all. */
  readonly detail: string
}

/** A reading as a bar: its count words and the height it stands to (null where the reading has no number: no column). */
export function barOf(reading: WhatIfReading, startCalendarYear: number, readWith: ReadWith = 'as-entered'): { readonly count: string; readonly height: number | null } {
  const face = ringFace(reading, readWith, startCalendarYear)
  // No number, no count words: the ring's caption ("Not enough to count yet") promises a wait no failed run keeps (R11).
  return face.arc === undefined ? { count: '', height: null } : { count: face.centre ?? face.caption, height: face.arc }
}

/** A counted bar's place on the count's ladder: its height, and half a step more for the ceiling's "better than 9 of 10"
 *  (it stands at 9, as "9 of 10" does, but reads higher). */
export const rankOf = (bar: { readonly count: string; readonly height: number }): number => bar.height + (bar.count === slots.xOfTenAtCeiling() ? 0.5 : 0)

/** The line under a table where the style lowers a row's count: some futures it lost had spent above their plan first, so the
 *  cuts beside the count are not the reason. Said only where that holds of every row it speaks for. */
export function lowerNote(pairs: readonly RuledPair[], rule: string, startCalendarYear: number): readonly string[] {
  const lowered = pairs.filter((pair) => {
    const own = barOf(pair.ruled, startCalendarYear, 'style')
    const without = barOf(pair.entered, startCalendarYear)
    return own.height !== null && without.height !== null && rankOf({ count: own.count, height: own.height }) < rankOf({ count: without.count, height: without.height })
  })
  return lowered.length > 0 && lowered.every((pair) => pair.facts.lostFuturesAbovePlan > 0) ? [slots.stressTableLower(rule)] : []
}

/** A reading's count words, or nothing where it has no number: the ring's caption ("Not enough to count yet") promises a
 *  wait no failed run keeps (R11). */
export function countOf(reading: WhatIfReading, startCalendarYear: number, readWith: ReadWith = 'as-entered'): string {
  return barOf(reading, startCalendarYear, readWith).count
}

/** One row's figures, off its one run: `half`, that run both ways (null: none landed, or none read), and `entered`, its count
 *  without the style. A row with none yet says "Loading…" (`waiting`). `base`: what the cuts are shares of. */
export function styleCells(
  run: { readonly half: StyledHalf | null; readonly entered: WhatIfReading | null; readonly waiting: boolean },
  plan: { readonly draft: ScenarioDraft; readonly style: SpendingStyleKind; readonly base: PriceBase; readonly startCalendarYear: number },
): StyleCells {
  const none = run.waiting ? copy.probabilityLoading : copy.stressTableNone
  const pick: PriceFormPick = plan.style === 'guardrails' ? 'like-for-like' : 'first'
  const without = run.entered === null ? '' : countOf(run.entered, plan.startCalendarYear)
  const pair = run.half?.kind === 'read' ? run.half.pair : null
  const withStyle = pair === null ? '' : countOf(pair.ruled, plan.startCalendarYear, 'style')
  return {
    with: withStyle === '' ? none : withStyle,
    without: without === '' ? none : without,
    cost: pair === null || withStyle === '' ? '' : (styleCost(pair.facts, plan.draft, pick, plan.base) ?? slots.stressTableNoCost(plan.base)),
  }
}

/** Figures that come in pairs, under a fact's sentences on Probability: a column each (while you are both living, once one of
 *  you is on your own), a row a figure. The first head names what the rows are, and the table. */
export interface FactTable {
  readonly id: string
  readonly heads: readonly string[]
  readonly rows: readonly FactTableRow[]
}
export interface FactTableRow {
  readonly id: string
  readonly name: string
  readonly detail?: string
  /** One a column, under every head but the first. */
  readonly cells: readonly string[]
  /** The row the others are read against. */
  readonly strong?: boolean
}
