/**
 * src/ui/screens/tax/TaxStrategies.tsx: Tax → Tax Strategies, the page (plan docs/plans/6-rightcapital-ui-plan.md, RC8;
 * ref 2.17). The title, the folder tabs (Strategies, Summary, Calibration, Comparison, Details: the page's own state,
 * held by the shell, never routes), the one panel with the R13 caveat last inside it, named by the page's answer
 * (`verdictDescribedBy`). Calibration (gap 6's U8) reads the plan as it stands, not a solve.
 */
import type { ReactNode, Ref } from 'react'
import { PageFrame } from '../../kit'
import { copy } from '../../copy'
import { DisplayDoor } from '../settings/DisplayDrawer'
import { StrategiesPanel, type StrategiesPanelProps } from './Strategies'
import type { StrategiesView } from './strategiesView'

export type TaxTab = 'strategies' | 'summary' | 'calibration' | 'comparison' | 'details'

const ALL_TABS = [
  { id: 'strategies', label: copy.taxStratTabStrategies },
  { id: 'summary', label: copy.taxStratTabSummary },
  { id: 'calibration', label: copy.taxStratTabCalibration },
  { id: 'comparison', label: copy.taxStratTabComparison },
  { id: 'details', label: copy.taxStratTabDetails },
] as const

export interface TaxStrategiesProps extends Omit<StrategiesPanelProps, 'view'> {
  /** "Today's dollars" beside the folder tabs opens the Display drawer (RC18); absent, the plain words. */
  readonly onDisplay?: () => void
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly strategies: StrategiesView
  readonly tab: TaxTab
  readonly onTab: (tab: TaxTab) => void
  /** The other tabs' panels, drawn by the shell (each reads its own composer). */
  readonly summary: ReactNode
  readonly calibration: ReactNode
  readonly comparison: ReactNode
  readonly details: ReactNode
}

export function TaxStrategies({ headingRef, strategies, tab, onTab, summary, calibration, comparison, details, onDisplay, ...panel }: TaxStrategiesProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="tax-strategies" data-tax-tab={tab}>
      <PageFrame
        title={copy.shellPageTaxStrategies}
        headingRef={headingRef}
        tabs={{ label: copy.taxStratTabsLabel, items: ALL_TABS, value: tab, onValueChange: onTab }}
        valuesNote={<DisplayDoor onOpen={onDisplay} />}
      >
        {tab === 'calibration' ? (
          calibration
        ) : tab === 'strategies' ? (
          <StrategiesPanel view={strategies} {...panel} />
        ) : tab === 'summary' ? (
          summary
        ) : tab === 'comparison' ? (
          comparison
        ) : (
          details
        )}
      </PageFrame>
    </div>
  )
}
