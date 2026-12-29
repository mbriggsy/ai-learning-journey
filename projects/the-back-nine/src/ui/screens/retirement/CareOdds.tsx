/** src/ui/screens/retirement/CareOdds.tsx: draws `careOddsView.ts`'s two bars on Health Care, and decides nothing. */
import { lazy, Suspense } from 'react'
import { LoadingVeil, useWide } from '../../kit'
import { copy } from '../../copy'
import { ChartBoundary } from '../ChartBoundary'
import { chartWords } from '../dashboard/snapshotView'
import type { CareOddsView } from './careOddsView'

const StressBars = lazy(() => import('@viz/charts/StressBars').then((m) => ({ default: m.StressBars })))

const HEIGHT = 218
/** Two rows lying across, as Stress Test's phone chart stands them, with the same band under them for the credit. */
const PHONE_HEIGHT = 184

export function CareOdds({ view }: { readonly view: CareOddsView }) {
  const wide = useWide()
  const height = wide ? HEIGHT : PHONE_HEIGHT
  return (
    <section aria-label={copy.careOddsTitle} className="mx-auto mt-6 flex w-full max-w-[40rem] flex-col gap-2" data-care-odds="">
      {/* A chart of the page's, so an h3: the notes under it stay the page's own, not this chart's. */}
      <h3 className="text-center text-chart-title font-regular text-plum">{copy.careOddsTitle}</h3>
      <LoadingVeil loading={view.loading} label={copy.probabilityLoading}>
        <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
          <Suspense fallback={<div aria-hidden="true" style={{ height }} />}>
            <StressBars chartId="care-odds" bars={view.bars} axisTitle={copy.stressAxisTitle} words={{ ...chartWords(copy.careOddsTitle), description: copy.careOddsDescription }} height={height} narrow={!wide} styledBaseline={view.styled} />
          </Suspense>
        </ChartBoundary>
      </LoadingVeil>
      {view.lines.map((l) => (
        <p key={l} className="text-label text-stone-600" data-care-odds-line="">
          {l}
        </p>
      ))}
    </section>
  )
}
