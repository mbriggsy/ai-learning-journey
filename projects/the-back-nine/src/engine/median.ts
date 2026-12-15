/**
 * The confidence and facts median, in a leaf module (it imports nothing), so `confidence.ts` and the spending rule's
 * reducer (`spendingRule.ts`, which `confidence.ts` imports) both read it with no import cycle (KTD13's pin,
 * `__tests__/importCycles.test.ts`). `confidence.ts` re-exports it for the readers that took it from there. The rule's
 * per-year medians are NOT read here: `finishRuleReading` takes the fan's `bandPercentile` at 0.5 from its caller, and
 * the two agree to a float step.
 */

/** Median on an ASCENDING-sorted sample (even n averages the two middles); empty ⇒ 0. EXPORTED as
 *  the ONE nearest-rank convention home (U16 §Q6 source-bind): the solver's skew disclosure
 *  (`objective.ts`) reads THIS rather than a re-typed mirror, so the "typical" figure U16 shows lines
 *  up with the band's own p50 byte-for-byte (the displayTenth/xOfTenClamp single-source precedent). */
export function median(sorted: readonly number[]): number {
  const n = sorted.length
  if (n === 0) return 0
  const mid = Math.floor(n / 2)
  if (n % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}
