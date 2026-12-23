/**
 * src/ui/readingCount.ts: a many-futures reading's count, as a number to compare and as words to print. A leaf (it reads
 * the shared words' own producers), so the reading that decides a headline's state (`workbench/whatIfRun.ts`) and the words
 * that print it (`headlineWords.ts`, Probability, the tray) compare and print one count.
 */
import { BANDS, quantizeSurvival, xOfTenClamp } from '@engine/confidence'
import { slots } from './copy'
import { dateOddsText } from './dateOdds'
import { verdictReadingText } from './verdictSentence'
import type { WhatIfReading } from './workbench/whatIfRun'

interface Count {
  readonly n: number
  readonly ceiling: boolean
}
const CEILING: Count = { n: 10, ceiling: true }

/** Still working: a share of futures (0 to 1) as the ring rounds it. */
function workingCount(share: number): Count {
  const n = Math.round(share * 10)
  return n >= 10 ? CEILING : { n, ceiling: false }
}

/** All retired: the same, by the headline's own clamp and ceiling (`confidence.ts`' `buildHeadline`). */
function retiredCount(share: number): Count {
  const quantized = quantizeSurvival(share)
  return quantized >= BANDS.overFunded ? CEILING : { n: xOfTenClamp(quantized), ceiling: false }
}

/** A reading's count on the "X of 10" frame, or null where it gives none (an indeterminate headline). */
export function readingCount(r: WhatIfReading): Count | null {
  if (r.kind === 'headline') {
    const state = r.headline.outcomeState
    if (state === 'indeterminate') return null
    return state === 'over-funded' ? CEILING : { n: r.headline.xOfTen.value, ceiling: false }
  }
  return workingCount(r.reading.quantizedLowerBound)
}

/** Does a share in 100 belong under the count `r`'s ring prints, by that ring's own rule, give or take one in 100? One,
 *  because the two round apart: still working the ring rounds a lower bound, and all retired a share can sit right on a
 *  tenth's edge, so "about 85" can stand under "8 of 10". Further off, the figure is another run's, and it isn't said. (Held
 *  to the exact count, this hid the widest gaps of all: 64 against 54 read "Both read 6 of 10." and nothing more.) */
export function agreesWithCount(r: WhatIfReading, per100: number): boolean {
  const printed = readingCount(r)
  if (printed === null) return false
  const countOf = r.kind === 'headline' ? retiredCount : workingCount
  return [per100 - 1, per100, per100 + 1].some((share) => {
    const own = countOf(share / 100)
    return own.n === printed.n && own.ceiling === printed.ceiling
  })
}

/** The count alone as its ring prints it ("9 of 10", "better than 9 of 10"), with no hedge and no noun, or null where it
 *  gives none: what a line beside two rings compares. */
export function countWords(r: WhatIfReading): string | null {
  const c = readingCount(r)
  return c === null ? null : c.ceiling ? slots.xOfTenAtCeiling() : slots.xOfTen(c.n)
}

/** A reading's words: the strip's for a headline ("about 8 of 10"), the date's odds for an offset ("about 8 of 10
 *  futures"), each from its one producer. */
export function readingText(r: WhatIfReading): string | null {
  if (r.kind === 'headline') {
    const state = r.headline.outcomeState
    return state === 'indeterminate' ? null : verdictReadingText(state, r.headline.xOfTen.value)
  }
  return dateOddsText(r.reading.quantizedLowerBound)
}
