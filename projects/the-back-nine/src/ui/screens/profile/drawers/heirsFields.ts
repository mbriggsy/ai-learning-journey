/**
 * src/ui/screens/profile/drawers/heirsFields.ts: the pure half of `HeirsDrawer.tsx`, and what an heir is called everywhere
 * (`heirName`). A share is a fraction in its box and a percent to two decimals in the plan. B9 never changes a share by itself:
 * a sum that is not exactly 100% is refused with the sum in the words.
 */
import { snapPercentToShown } from '@intake/moneyFormat'
import { ALL_SHARES, shareHundredths } from '@shared/heirs'
import type { Heir } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

export interface HeirRow {
  readonly id: string
  readonly name: string | undefined
  /** A fraction (0.6 is 60%), as a percent box holds it; blank is an equal share. */
  readonly share: number | undefined
}
export interface HeirsForm {
  readonly rows: readonly HeirRow[]
}
export type HeirsField = 'shares'

/** The entered name, else its place in the list ("Heir 1"). */
export const heirName = (h: { readonly name?: string | undefined }, i: number): string => {
  const name = h.name?.trim() ?? ''
  return name === '' ? slots.heirNumbered(i + 1) : name
}

/** A percent in words, to two decimals at most: "33.33%". */
export const percentWords = (hundredths: number): string => `${hundredths / 100}%`

export const heirsFormFrom = (d: Pick<ScenarioDraft, 'heirs'>): HeirsForm => ({
  rows: (d.heirs ?? []).map((h) => ({ id: h.id, name: h.name, share: h.sharePercent === undefined ? undefined : h.sharePercent / 100 })),
})

/** A box's share in hundredths of a percent, as the box shows it. */
const hundredthsOf = (share: number): number => Math.round(snapPercentToShown(share) * 10_000)

/** What the typed shares add to, in hundredths of a percent; null where none is typed. */
export function typedSum(rows: readonly HeirRow[]): number | null {
  const typed = rows.flatMap((r) => (r.share === undefined ? [] : [hundredthsOf(r.share)]))
  return typed.length === 0 ? null : typed.reduce((s, h) => s + h, 0)
}

function sharesError(rows: readonly HeirRow[]): string | null {
  const sum = typedSum(rows)
  if (sum === null) return null
  if (rows.some((r) => r.share === undefined)) return copy.errHeirShareBlank
  if (rows.some((r) => hundredthsOf(r.share!) === 0)) return copy.errHeirShareZero
  return sum === ALL_SHARES ? null : slots.errHeirShares(percentWords(sum))
}

/** Save. No row left is "not answered": the field goes. The same list is the same draft. */
export function buildHeirs(d: ScenarioDraft, form: HeirsForm): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<HeirsField> } {
  const refused = sharesError(form.rows)
  if (refused !== null) return { ok: false, fields: { shares: refused } }
  const { heirs: was, ...rest } = d
  if (form.rows.length === 0) return { ok: true, draft: was === undefined ? d : rest }
  const heirs = form.rows.map((r): Heir => {
    const name = r.name?.trim() ?? ''
    return { id: r.id, ...(name !== '' ? { name } : {}), ...(r.share !== undefined ? { sharePercent: hundredthsOf(r.share) / 100 } : {}) }
  })
  return { ok: true, draft: JSON.stringify(heirs) === JSON.stringify(was) ? d : { ...rest, heirs } }
}

/** An heir's saved share in words: "60%", or an equal one. */
export const shareWords = (h: Pick<Heir, 'sharePercent'>, count: number): string =>
  h.sharePercent !== undefined ? percentWords(shareHundredths(h.sharePercent)!) : count === 1 ? percentWords(ALL_SHARES) : copy.heirShareEqual
