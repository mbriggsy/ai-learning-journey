/**
 * src/ui/readingCount.ts: a many-futures reading's count, as a number to compare and as words to print. A leaf (it reads
 * the shared words' own producers), so the reading that decides a headline's state (`workbench/whatIfRun.ts`) and the words
 * that print it (`headlineWords.ts`, Probability, the tray) compare and print one count.
 */
import { slots } from './copy'
import { dateOddsText } from './dateOdds'
import { verdictReadingText } from './verdictSentence'
import type { WhatIfReading } from './workbench/whatIfRun'

/** A reading's count on the "X of 10" frame, or null where it gives none (an indeterminate headline). */
export function readingCount(r: WhatIfReading): { readonly n: number; readonly ceiling: boolean } | null {
  if (r.kind === 'headline') {
    const state = r.headline.outcomeState
    if (state === 'indeterminate') return null
    return state === 'over-funded' ? { n: 10, ceiling: true } : { n: r.headline.xOfTen.value, ceiling: false }
  }
  const n = Math.round(r.reading.quantizedLowerBound * 10)
  return n >= 10 ? { n: 10, ceiling: true } : { n, ceiling: false }
}

/** The count alone as its ring prints it ("9 of 10", "better than 9 in 10"), with no hedge and no "odds", or null where it
 *  gives none: what a line beside two rings compares. */
export function countWords(r: WhatIfReading): string | null {
  const c = readingCount(r)
  return c === null ? null : c.ceiling ? slots.xOfTenAtCeiling() : slots.xOfTen(c.n)
}

/** A reading's words: the strip's for a headline ("about 8 of 10"), the date's odds for an offset ("about 8 of 10
 *  odds"), each from its one producer. */
export function readingText(r: WhatIfReading): string | null {
  if (r.kind === 'headline') {
    const state = r.headline.outcomeState
    return state === 'indeterminate' ? null : verdictReadingText(state, r.headline.xOfTen.value)
  }
  return dateOddsText(r.reading.quantizedLowerBound)
}
