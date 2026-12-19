/**
 * src/ui/kit/useCompact.ts: whether the window is on the short laptop tier (theme.css's `compact` variant, his 1440 by 731
 * window), the sibling of `useLaptop.ts`. CSS decides every layout by itself; this hook exists only for a chart, whose
 * height is a number it is drawn at. The query is the variant's own (scripts/__tests__/breakpoint-mirrors.test.ts). With no
 * `matchMedia` (jsdom) it reads not compact, the taller drawing.
 */
import { useSyncExternalStore } from 'react'

export const COMPACT_QUERY = '(min-width: 68rem) and (max-height: 840px)'

function mediaList(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(COMPACT_QUERY) : null
}

function subscribe(onChange: () => void): () => void {
  const list = mediaList()
  if (list === null) return () => {}
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}

const read = (): boolean => mediaList()?.matches ?? false

export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, read, () => false)
}
