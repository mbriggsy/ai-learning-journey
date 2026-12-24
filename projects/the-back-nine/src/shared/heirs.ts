/**
 * src/shared/heirs.ts: the household's heirs (schema version 44): what a list may hold, and a share in whole hundredths of a
 * percent. The codec, the drawer and the Estate page all read shares here, so "adds to 100" means one thing.
 */
import type { Heir } from './model'

/** 100%, in hundredths of a percent. */
export const ALL_SHARES = 10_000

/** A share in whole hundredths of a percent, or null where it is not one: not above 0, over 100, or with a third decimal. */
export function shareHundredths(percent: number): number | null {
  const h = Math.round(percent * 100)
  return Number.isFinite(percent) && h > 0 && h <= ALL_SHARES && Math.abs(percent * 100 - h) < 1e-6 ? h : null
}

/** Each heir's weight: the typed shares, or 1 each where none is typed (equal, so three heirs get true thirds). */
export const heirWeights = (heirs: readonly Pick<Heir, 'sharePercent'>[]): readonly number[] =>
  heirs.map((h) => (h.sharePercent === undefined ? 1 : shareHundredths(h.sharePercent)!))
