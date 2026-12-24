/** src/ui/screens/profile/drawers/homeKeptFields.ts: the pure half of `HomeKeptDrawer.tsx`. */
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '../../../copy'
import type { FieldErrors } from './drawerSave'

export interface HomeKeptForm {
  readonly worthReal: number | undefined
}
export type HomeKeptField = 'worthReal'

/** Save: $0 is an answer ("we own no home"). A blank over a saved figure is Delete's to say; over none, nothing is saved. */
export function buildHomeKept(
  d: ScenarioDraft,
  form: HomeKeptForm,
  today: number,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<HomeKeptField> } {
  const { worthReal } = form
  if (worthReal === undefined) return d.homeKept === undefined ? { ok: true, draft: d } : { ok: false, fields: { worthReal: copy.errHomeKeptBlank } }
  if (d.homeKept?.worthReal === worthReal) return { ok: true, draft: d }
  return { ok: true, draft: { ...d, homeKept: { worthReal, asOf: today } } }
}

export function deleteHomeKept(d: ScenarioDraft): ScenarioDraft {
  const { homeKept: _gone, ...rest } = d
  return rest
}
