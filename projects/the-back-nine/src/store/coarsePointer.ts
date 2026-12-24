/**
 * src/store/coarsePointer.ts: whether a finger is the main pointer, so a phone or a tablet. It is the one sign of a small
 * machine every browser gives: Safari and Firefox don't say how much memory there is, and Safari's count of cores is 4 or 8
 * whatever the phone has (MDN, 2026-12-24). With no `matchMedia` it reads as a computer.
 */
export const coarsePointer = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
