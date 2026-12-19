/**
 * src/ui/runOutShare.ts: how many futures in every 100, in words. A leaf: it reads `copy.ts` and nothing else, so a screen,
 * the spending style's prices (`ruleFigures.ts`, `headlineWords.ts`) and the shell all say a share of futures one way.
 *
 * The words are "about N in 100 futures" from a WHOLE-COUNT rounding of count × 100 ÷ paths (integer arithmetic first, so a
 * share that sits on .5 rounds the same on every engine), with the edges worded apart: fewer than 1 in 100 (rounds below 1,
 * none included: a sample's zero is a bound, never "no future", the false certainty the 10-of-10 clamp refuses; never
 * "0 in 100"), more than 99 in 100 (rounds to 100 while some future holds), every future. Never a percent, never the
 * X-of-10 slots (a 3% share would round to a false "0 of 10").
 *
 * The futures that LAST are the same share turned round ({@link lastingPer100}), never a second rounding.
 */
import { copy, slots } from './copy'

/** The share's words, one kind per edge (exhaustive, insight 147): fewer than 1 (none included), about N, more than 99,
 *  every future. */
export type RunOutShareKind = 'fewer' | 'about' | 'more' | 'every'

export interface RunOutShare {
  readonly kind: RunOutShareKind
  /** The whole count in every 100 (1 to 99) on `about`. */
  readonly n?: number
  /** The share in words ("about 6 in 100 futures"). */
  readonly words: string
  /** Whether the words take a plural verb ("futures have", "every future has"). */
  readonly plural: boolean
}

const SHARE_WORDS: Readonly<Record<RunOutShareKind, (n: number) => { readonly words: string; readonly plural: boolean }>> = {
  fewer: () => ({ words: slots.confidenceShareFewer(), plural: true }),
  about: (n) => ({ words: slots.confidenceShareAbout(n), plural: true }),
  more: () => ({ words: slots.confidenceShareMore(), plural: true }),
  every: () => ({ words: copy.confidenceShareEvery, plural: false }),
}

/** `count` of `paths` futures, in words. Throws on a count outside the paths (a producer bug: no honest share). */
export function runOutShare(count: number, paths: number): RunOutShare {
  if (!(Number.isInteger(count) && Number.isInteger(paths) && paths > 0 && count >= 0 && count <= paths)) {
    throw new RangeError(`runOutShare: ${count} of ${paths} futures is not a share`)
  }
  // Integer arithmetic first: count × 100 is exact, so a share on the .5 line rounds alike on every engine.
  const n = Math.round((count * 100) / paths)
  // A count of none is a bound on the sample (fewer than 1 in 100 of the futures the plan ran), never "no future".
  const kind: RunOutShareKind = count === paths ? 'every' : n < 1 ? 'fewer' : n > 99 ? 'more' : 'about'
  return { kind, ...(kind === 'about' ? { n } : {}), ...SHARE_WORDS[kind](n) }
}

/** How many of every 100 futures LAST: 100 less the run-outs' printed share, so the two always add to 100. The ends are
 *  bounds: 100 is "more than 99" (none run out, or under 1 in 100), 0 is "fewer than 1" (over 99 run out, or all).
 *  Takes the futures that RUN OUT: {@link runOutShare} of the ones that last would call a sample with no run-outs "every
 *  future". */
export function lastingPer100(runOuts: number, futures: number): number {
  const out = runOutShare(runOuts, futures)
  return out.n !== undefined ? 100 - out.n : out.kind === 'fewer' ? 100 : 0
}
