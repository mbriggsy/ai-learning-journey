/**
 * src/ui/screens/tax/chartSpan.ts: holds where the tax pages' year chart draws its first and last year, so the slider
 * under it can put each year's mark under that year's column (`@viz/charts/axisSpan`).
 */
import { useState } from 'react'
import type { AxisSpan, AxisSpanAsk } from '@viz/charts/axisSpan'
import type { MapsScrubber } from '../retirement/mapsView'

export function useChartSpan(scrubber: MapsScrubber): { readonly ask: AxisSpanAsk; readonly span: AxisSpan | undefined } {
  const [span, setSpan] = useState<AxisSpan>()
  return {
    ask: {
      from: scrubber.years[0]!.year,
      through: scrubber.years.at(-1)!.year,
      report: (next) => setSpan((held) => (held?.left === next.left && held.right === next.right ? held : next)),
    },
    span,
  }
}
