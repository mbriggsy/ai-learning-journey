/**
 * src/ui/screens/retirement/Analysis.tsx: Retirement → Analysis, the page (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC4, RC7 and RC17; ref 2.7 to 2.12). The title, the intro line (the page's answer in a plain sentence: the confidence
 * statement on the retired route, the two-dates sentence on the working route), the re-figuring line or the provisional
 * tag (its seats are below), the folder tabs (Probability, Confidence, Comparisons, Savings, Retirement Details in
 * RightCapital's order: each a route, `#/retirement/analysis/<tab>`),
 * "Today’s dollars" beside them, the panel with its R13 caveat (last in the panel; on Confidence closing its key-metric
 * column, on RC17's tabs under the chart), named by the answer (`verdictDescribedBy`), and on
 * Probability the ACTION ITEMS handle centred on the panel's bottom edge, which opens the tray under the panel (RC4b,
 * `ActionItemsTray.tsx`). The handle and the tray show only over a reading (before one there is nothing to change), and
 * on every tab but Confidence (Confidence reads your plan alone: `Confidence.tsx`; RC17's three tabs read the two sides
 * Probability shows, so the tray that changes the left side rides them too, as RightCapital's handle sits on every
 * Analysis tab). The intro, the states and the caveat are one page's: every tab reads them from `probabilityView.ts`;
 * RC17's tabs hand their panel in as `runs`, drawn over a reading.
 */
import type { ReactNode, Ref } from 'react'
import { Caveat, PageFrame, type PageFrameHandle } from '../../kit'
import { copy } from '../../copy'
import type { DrawerTarget } from '../profile/profileView'
import { DisplayDoor } from '../settings/DisplayDrawer'
import { ConfidencePanel } from './Confidence'
import type { ConfidenceView } from './confidenceView'
import { ProbabilityPanel, ProbabilityWaiting, type ProbabilityPanelProps } from './Probability'
import type { ProbabilityView } from './probabilityView'

export type AnalysisTab = 'probability' | 'confidence' | 'comparisons' | 'analysis-savings' | 'retirement-details'

export interface AnalysisProps extends Omit<ProbabilityPanelProps, 'view' | 'caveat'> {
  /** "Today's dollars" beside the folder tabs opens the Display drawer (RC18); absent, the plain words. */
  readonly onDisplay?: () => void
  readonly view: ProbabilityView
  readonly headingRef: Ref<HTMLHeadingElement>
  /** The folder tab on show, and the move to another (a route: the shell navigates). */
  readonly tab: AnalysisTab
  readonly onTab: (tab: AnalysisTab) => void
  /** Confidence's view (on its tab). */
  readonly confidence?: ConfidenceView
  /** The guided re-walk behind Confidence's aged-fan premise door (present only where the tab can write). */
  readonly onReconfirm?: () => void
  /** The ACTION ITEMS handle and the tray it opens (over a reading only). */
  readonly handle?: PageFrameHandle
  readonly tray?: ReactNode
  /** RC17's tabs: the panel the shell composes (Comparisons, Savings or Retirement Details), drawn over a reading. It
   *  takes the page's one R13 caveat and carries it beside its chart (`AnalysisRunsFrame`), as Confidence's panel does. */
  readonly runs?: (caveat: ReactNode) => ReactNode
  /** A still-needed fact's door (the page with no answer names each fact it waits for): its drawer, opened over this page. */
  readonly onOpenFact: (door: DrawerTarget) => void
}

const TABS = [
  { id: 'probability', label: copy.probabilityTab },
  { id: 'confidence', label: copy.confidenceTab },
  { id: 'comparisons', label: copy.comparisonsTab },
  { id: 'analysis-savings', label: copy.analysisSavingsTab },
  { id: 'retirement-details', label: copy.retirementDetailsTab },
] as const

export function Analysis({ view, headingRef, tab, onTab, confidence, onReconfirm, handle, tray, onDisplay, runs, onOpenFact, ...panel }: AnalysisProps) {
  const intro =
    view.kind === 'reading' ? (
      <div className="flex flex-col gap-1" data-analysis-intro="">
        {/* The re-figuring line, below the laptop's two-column head: in the flow above the answer it qualifies. */}
        {view.intro.eyebrow !== undefined ? (
          <p className="text-label font-semibold text-stone-900 wide:hidden" data-intro-eyebrow="">
            {view.intro.eyebrow}
          </p>
        ) : null}
        {view.intro.leadReserve !== undefined ? (
          // A count or a date read with the household's spending style: the lead at its widest figures held hidden in its
          // cell, so a new answer in the same state never moves the page.
          <p className="grid text-intro text-stone-900" data-intro-lead="">
            <span className="col-start-1 row-start-1">{view.intro.lead}</span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {view.intro.leadReserve}
            </span>
          </p>
        ) : (
          <p className="text-intro text-stone-900" data-intro-lead="">
            {view.intro.lead}
          </p>
        )}
        {/* What the style costs. Still working, one line under the date it buys, at every width, its widest figures held
            hidden in its cell past the phone tier. All retired, here on the phone alone, right after the lead whose count it
            buys (past the phone tier it stands beside the folder tabs: one of the two is drawn at any width). */}
        {view.intro.price === null ? null : view.intro.priceSeat === 'lead' ? (
          <p className="grid text-label text-stone-900" data-intro-price="">
            <span className="col-start-1 row-start-1">{view.intro.price}</span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1 hidden wide:block">
              {view.intro.priceReserve}
            </span>
          </p>
        ) : (
          <p className="text-label text-stone-900 wide:hidden" data-intro-price="">
            {view.intro.price}
          </p>
        )}
        {(tab === 'probability' ? view.intro.lines.here : view.intro.lines.elsewhere).map((line) => (
          <p key={line} className="text-label text-stone-600">
            {line}
          </p>
        ))}
      </div>
    ) : undefined
  const handled = view.kind === 'reading' && tab !== 'confidence'
  const caveat = <Caveat lines={view.caveat} />
  // On Confidence the caveat closes the key-metric column (`Confidence.tsx`), and on RC17's tabs it sits under the chart
  // (`AnalysisRunsFrame`), each inside the frame; on Probability with a styled plan or side it closes Probability's
  // key-metric column (gap 9's U7, the ruled seat); everywhere else the panel's foot.
  const onConfidence = view.kind === 'reading' && tab === 'confidence' && confidence !== undefined
  const onRuns = view.kind === 'reading' && !onConfidence && runs !== undefined && tab !== 'probability' && tab !== 'confidence'
  const inProbabilityMetrics = view.kind === 'reading' && !onConfidence && !onRuns && view.caveatSeat === 'metrics'
  // ON THE FOLDER TABS' ROW, beside "Today's dollars", an all-retired plan that holds a spending style gives what it costs, the
  // same on all five tabs (still working the price is under the date, above); where no price is owed, where to read what the
  // style does, or why it was not worked out. The row's height is the tabs' own, so nothing is held hidden here.
  const price =
    view.kind === 'reading' && view.intro.price !== null && view.intro.priceSeat === 'tabs' ? (
      <span className="hidden text-stone-900 wide:inline" data-intro-price="">
        {view.intro.price}
      </span>
    ) : null
  const where =
    view.kind === 'reading' && view.intro.where !== undefined ? (
      <span className="text-stone-600" data-intro-where="">
        {tab === 'probability' ? view.intro.where.here : view.intro.where.elsewhere}
      </span>
    ) : null
  // THE RE-FIGURING LINE (else the provisional tag) past the phone tier: where it comes and goes, nothing may move and
  // nothing may hide. On a plan with no style that is the folder tabs' row, which holds no other words. On one that holds a
  // style that row can carry the price or a pointer, so the line stands beside the page's title, in the title's own height.
  const eyebrow = view.kind === 'reading' ? view.intro.eyebrow : undefined
  const onRow = view.kind === 'reading' && view.intro.eyebrowSeat === 'tabs' ? eyebrow : undefined
  const byTitle = view.kind === 'reading' && view.intro.eyebrowSeat === 'title' ? eyebrow : undefined
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="analysis" data-analysis-tab={tab}>
      <PageFrame
        title={copy.analysisTitle}
        headingRef={headingRef}
        {...(byTitle !== undefined
          ? {
              titleNote: (
                <p className="text-label font-semibold text-stone-900" data-intro-eyebrow="">
                  {byTitle}
                </p>
              ),
            }
          : {})}
        {...(intro !== undefined ? { intro } : {})}
        tabs={{ label: copy.analysisTabsLabel, items: TABS, value: tab, onValueChange: onTab }}
        valuesNote={
          onRow !== undefined || price !== null || where !== null ? (
            <span className="flex flex-wrap items-baseline gap-x-4">
              <span>
                <DisplayDoor onOpen={onDisplay} />
              </span>
              {price}
              {where}
              {onRow !== undefined ? (
                <span className="hidden font-semibold text-stone-900 wide:inline" data-intro-eyebrow="">
                  {onRow}
                </span>
              ) : null}
            </span>
          ) : (
            <DisplayDoor onOpen={onDisplay} />
          )
        }
        {...(onConfidence || onRuns || inProbabilityMetrics ? {} : { caveat })}
        {...(handled && handle !== undefined ? { handle } : {})}
        {...(handled && tray !== undefined ? { tray } : {})}
      >
        {view.kind !== 'reading' ? (
          <ProbabilityWaiting view={view} onOpenFact={onOpenFact} />
        ) : onConfidence ? (
          <ConfidencePanel view={confidence} caveat={caveat} onReconfirm={onReconfirm} />
        ) : onRuns ? (
          runs!(caveat)
        ) : (
          <ProbabilityPanel view={view} {...panel} {...(inProbabilityMetrics ? { caveat } : {})} />
        )}
      </PageFrame>
    </div>
  )
}
