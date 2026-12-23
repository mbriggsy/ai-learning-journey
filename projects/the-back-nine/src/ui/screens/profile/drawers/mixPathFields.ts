/**
 * src/ui/screens/profile/drawers/mixPathFields.ts: the pure half of "A mix that shifts with age" (the shifting mix build).
 * A half-entered or impossible change is refused on Save, field by field, so a saved one is always whole: three parts that
 * add up to 100, an end inside the plan's years, and a start at or before it.
 */
import type { MixPath } from '@shared/model'
import { oneTimeYearRange } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

export interface MixPathForm {
  readonly moves: boolean
  readonly stock: number | undefined
  readonly bond: number | undefined
  readonly cash: number | undefined
  readonly byYear: number | undefined
  /** The first year that differs from today's mix. Blank: the plan's second year. */
  readonly fromYear: number | undefined
}
export type MixPathField = 'moves' | 'mix' | 'byYear' | 'fromYear'

export function mixPathFormFrom(d: ScenarioDraft): MixPathForm {
  const p = d.mixPath
  return { moves: p !== undefined, stock: p?.stockPct, bond: p?.bondPct, cash: p?.cashPct, byYear: p?.byYear, fromYear: p?.fromYear }
}

/** The years a change can end in: the plan's second year through its last (none known while an age is missing). */
export function mixPathYears(d: ScenarioDraft): { readonly first: number; readonly last: number } {
  const range = oneTimeYearRange(d)
  return { first: range.first + 1, last: Math.max(range.first + 1, range.last ?? range.first + 60) }
}

export function buildMixPath(
  d: ScenarioDraft,
  seed: MixPathForm,
  form: MixPathForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<MixPathField> } {
  if ((Object.keys(form) as (keyof MixPathForm)[]).every((k) => form[k] === seed[k])) return { ok: true, draft: d }
  if (!form.moves) {
    const { mixPath: _gone, ...rest } = d
    return { ok: true, draft: rest }
  }
  const { stock, bond, cash, byYear, fromYear } = form
  const fields: Partial<Record<MixPathField, string>> = {}
  if (stock === undefined || bond === undefined || cash === undefined) fields.mix = copy.workbenchRailMixNeedsAll
  else if ([stock, bond, cash].some((v) => v > 100)) fields.mix = copy.workbenchRailMixPartRange
  else if (stock + bond + cash !== 100) fields.mix = slots.workbenchRailMixSum(String(stock + bond + cash))
  const years = mixPathYears(d)
  const byOk = byYear !== undefined && byYear >= years.first && byYear <= years.last
  if (!byOk) fields.byYear = slots.mixPathByRange(years.first, years.last)
  if (fromYear !== undefined && (fromYear < years.first || fromYear > (byOk ? byYear : years.last))) {
    fields.fromYear = slots.mixPathFromRange(years.first, byOk ? byYear : years.last)
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const mixPath: MixPath = { stockPct: stock!, bondPct: bond!, cashPct: cash!, byYear: byYear!, ...(fromYear !== undefined ? { fromYear } : {}) }
  return { ok: true, draft: { ...d, mixPath } }
}
