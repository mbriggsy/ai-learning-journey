/**
 * src/ui/screens/retirement/HealthCare.tsx: Retirement → Health Care, the page (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC10; ref 2.15 corrected by critique 9). Draws `healthCareView.ts`'s views and decides nothing.
 *
 * TWO FOLDER TABS: Cost Analysis, and Each of you (the same premiums by person, `healthPeopleView.ts`). Medicare Options and
 * Preferences are left out: their tick-and-cross matrix needs answers B9 does not ask. Which tab is open is this page's own
 * state, never saved. Each of you gives each person a column, in the plan's order: their name and lifetime figure, their
 * age-band bars, then their year by year; the notes under them, then the page's own footnotes.
 *
 * COST ANALYSIS' LAYOUT, as RightCapital draws its summary: the title and intro; inside the panel the chart's
 * title, then the four small charts in a two-by-two grid on the left (each part's name and its legend's one item over
 * it) with the key-metric column on the right. The first frame at his window holds those (plan 4.0:
 * the caveat inside the REAL frame on every figured page). Under them the sheet's own words for each part and the page's
 * notes, ported whole (insight 170), which run past the frame; the ACTION ITEMS handle closes the panel and opens B9's
 * health inputs under it. On the phone the same order: charts, column, caveat, notes, handle. The charts ride Highcharts'
 * lazy chunk.
 */
import { lazy, Suspense, useState, type ReactNode, type Ref } from 'react'
import { Button, cn, LoadingVeil, PageFrame, Tray, useWide } from '../../kit'
import { copy, slots } from '../../copy'
import { DisplayDoor } from '../settings/DisplayDrawer'
import type { HealthFact } from '../../healthSheetChrome'
import type { DrawerTarget } from '../profile/profileView'
import type { WhatIfLeverKind } from '@shared/model'
import { ChartBoundary } from '../ChartBoundary'
import { MissingFactsWords } from '../MissingFactLines'
import { YieldEstimateLines } from '../YieldEstimateLines'
import { chartWords } from '../dashboard/snapshotView'
import type { HealthChartsView, HealthCareView, HealthTrayView } from './healthCareView'
import { CareOdds } from './CareOdds'
import type { CareOddsView } from './careOddsView'
import type { HealthPeopleView, HealthPersonColumn } from './healthPeopleView'

const HealthPartChart = lazy(() => import('@viz/charts/HealthCharts').then((m) => ({ default: m.HealthPartChart })))
const HealthBandChart = lazy(() => import('@viz/charts/HealthCharts').then((m) => ({ default: m.HealthBandChart })))

/** Each small chart's height in CSS px at his window (the four, the column and the R13 caveat under them hold the first
 *  frame: 146 left the caveat's bottom 9 to 42 px past 731 on the four fit seeds, healthgap's cliff key the tallest, so
 *  each of the two rows gave up 26 px), and on the phone (a scrolling page: the charts stand taller so their ages and
 *  dollars stay apart). Both lost 22 px more on 2026-12-02, when the cliff's counts left the room above the plot
 *  (`HEALTH_SPACING_TOP` 38 → 16) for the caption under the chart: every plot keeps its height, and each row gives the
 *  caption's longer list its room. */
export const HEALTH_PART_HEIGHT = 98
export const HEALTH_PHONE_HEIGHT = 158

/** The age-band chart’s height: its figures print over the bars, so it stands a little taller. At 132 the year charts under it
 *  ran 6 px past his window under the two-stop plan’s banner. */
export const HEALTH_BAND_HEIGHT = 116
export const HEALTH_BAND_PHONE_HEIGHT = 180

type HealthTab = 'cost' | 'people'
const COST_TAB = { id: 'cost', label: copy.healthTabCost } as const
const TABS: readonly { readonly id: HealthTab; readonly label: string }[] = [COST_TAB, { id: 'people', label: copy.healthTabPeople }]
const TRAY_ID = 'b9-health-inputs'

export interface HealthCareProps {
  /** "Today's dollars" beside the folder tabs opens the Display drawer (RC18); absent, the plain words. */
  readonly onDisplay?: () => void
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: HealthCareView
  /** The odds with and without the care cost, on a plan that counts one. */
  readonly careOdds?: CareOddsView
  /** The Action Items tray's view; absent where the page has no figure (no handle then). */
  readonly tray?: HealthTrayView
  readonly trayOpen: boolean
  readonly onTrayOpen: (open: boolean) => void
  /** The subsidy rules row: open Analysis with the tray at that lever's row (the what-if is tried there). */
  readonly onTryLever: (lever: WhatIfLeverKind) => void
  /** A fact row's door: its Profile drawer (the tray's facts, and the estimate line's "Add them" under a readout). */
  readonly onOpenFact: (door: DrawerTarget) => void
}

function Fact({ fact, onOpenFact }: { readonly fact: HealthFact; readonly onOpenFact: (door: DrawerTarget) => void }) {
  return (
    <section aria-label={fact.eyebrow} className="flex flex-col gap-1" data-health-fact-card={fact.id}>
      <p className="text-label text-stone-900">
        <span className="font-semibold">{fact.eyebrow}</span>
        {fact.figure !== undefined ? (
          <span aria-hidden="true" className="tabular-nums">
            {` · ${fact.figure}`}
          </span>
        ) : null}
      </p>
      {fact.lines.map((l) => (
        <p key={l} className="text-label text-stone-600">
          {l}
        </p>
      ))}
      {fact.estimate !== undefined ? <YieldEstimateLines flags={fact.estimate} onOpen={onOpenFact} /> : null}
    </section>
  )
}

function Footnotes({ lines }: { readonly lines: readonly string[] }) {
  return (
    <div className="mt-5 flex flex-col gap-1" data-health-footnotes="">
      {lines.map((l) => (
        <p key={l} className="text-label text-stone-600" data-health-footnote="">
          {l}
        </p>
      ))}
    </div>
  )
}

/** One of a person's two charts: what it shows, the legend's one item, and the chart. */
function PersonChart({ title, legend, children, wide }: { readonly title: string; readonly legend: string; readonly children: ReactNode; readonly wide: boolean }) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h4 className="text-label font-semibold text-stone-900">{title}</h4>
        <span className="flex shrink-0 items-center gap-1.5 text-axis text-stone-600" data-health-legend="">
          <span aria-hidden="true" className="inline-block size-2.5 rounded-[2px] bg-blue" />
          {legend}
        </span>
      </div>
      <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
        <Suspense fallback={<div aria-hidden="true" className={wide ? 'h-30' : 'h-45'} />}>{children}</Suspense>
      </ChartBoundary>
    </div>
  )
}

function PersonColumn({ person, view, wide }: { readonly person: HealthPersonColumn; readonly view: HealthPeopleView; readonly wide: boolean }) {
  const words = (title: string, description: string) => ({ ...chartWords(`${person.name}: ${title}`), description })
  return (
    <section aria-label={person.name} className="flex min-w-0 flex-col gap-3 compact:gap-2" data-health-person={person.id}>
      <div className="flex flex-col items-center text-center">
        <h3 className="text-body font-semibold text-stone-900">{person.name}</h3>
        {person.lifetime !== undefined ? (
          <>
            <p className="text-[1.75rem] font-semibold text-stone-900 tabular-nums compact:text-[1.5rem]" data-health-person-lifetime="">
              {person.lifetime.figure}
            </p>
            <p className="text-label text-stone-600">{person.lifetime.line}</p>
          </>
        ) : null}
      </div>
      {person.bands.length > 0 ? (
        <PersonChart title={copy.healthPeopleBands} legend={view.legend} wide={wide}>
          <HealthBandChart
            chartId={`health-${person.id}-bands`}
            id={`${person.id}-bands`}
            name={copy.healthPeopleBands}
            bars={person.bands}
            lattice={view.bandLattice}
            axisDollar={view.bandDollar}
            words={words(copy.healthPeopleBands, view.bandsDescription)}
            height={wide ? HEALTH_BAND_HEIGHT : HEALTH_BAND_PHONE_HEIGHT}
          />
        </PersonChart>
      ) : null}
      {person.years.length > 0 ? (
        <PersonChart title={person.yearsTitle} legend={view.legend} wide={wide}>
          <HealthPartChart
            chartId={`health-${person.id}-years`}
            id={`${person.id}-years`}
            name={person.yearsTitle}
            bars={person.years}
            cliff={[]}
            ages={person.ages}
            axisOffset={person.axisOffset}
            axisTitle={person.axisTitle}
            lattice={view.yearLattice}
            axisDollar={view.yearDollar}
            words={words(person.yearsTitle, view.yearsDescription)}
            height={wide ? HEALTH_PART_HEIGHT : HEALTH_PHONE_HEIGHT}
          />
        </PersonChart>
      ) : null}
      {person.lines.map((l) => (
        <p key={l} className="text-label text-stone-600" data-health-person-line="">
          {l}
        </p>
      ))}
    </section>
  )
}

/** Each of you: a column a person, then how to read them, then the page's own footnotes. */
function People({ view, people }: { readonly view: HealthChartsView; readonly people: HealthPeopleView }) {
  const wide = useWide()
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-health-route={view.route} data-health-people="">
      <h2 className="text-center text-chart-title font-regular text-plum">{people.title}</h2>
      <LoadingVeil loading={view.updating} label={view.updatingLabel}>
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 laptop:grid-cols-2">
          {people.people.map((p) => (
            <PersonColumn key={p.id} person={p} view={people} wide={wide} />
          ))}
        </div>
      </LoadingVeil>
      <div aria-busy={view.updating || undefined} className={cn('transition-opacity duration-200 ease-settle', view.updating && 'opacity-40')}>
        <section aria-label={copy.healthPeopleNotes} className="mt-4 flex flex-col gap-1" data-health-people-notes="">
          <h3 className="text-body font-semibold text-stone-900">{copy.healthPeopleNotes}</h3>
          {people.lines.map((l) => (
            <p key={l} className="text-label text-stone-600">
              {l}
            </p>
          ))}
        </section>
        <Footnotes lines={view.footnotes.filter((l) => !people.lines.includes(l))} />
      </div>
    </div>
  )
}

function Charts({ view, careOdds, onOpenFact }: { readonly view: HealthChartsView; readonly careOdds?: CareOddsView; readonly onOpenFact: (door: DrawerTarget) => void }) {
  const wide = useWide()
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-health-route={view.route}>
      <div className="flex flex-col items-center gap-0.5">
        <h2 className="text-center text-chart-title font-regular text-plum">{view.title}</h2>
        {/* One age axis for all four (small multiples): whose age it is, said once. */}
        <p className="text-center text-label text-stone-600" data-health-axis="">
          {slots.healthAxisNote(view.axisTitle)}
        </p>
      </div>
      <LoadingVeil loading={view.updating} label={view.updatingLabel}>
        <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[7fr_3fr] laptop:items-center laptop:gap-10">
          <div role="group" aria-label={view.title} className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-2 laptop:grid-cols-2" data-health-charts="">
            {view.parts.map((part) => (
              <div key={part.id} className="flex min-w-0 flex-col" data-health-part={part.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="text-label font-semibold text-stone-900">{part.title}</h3>
                  {/* The legend's one item, a chip and its words (colour carries nothing: the title names the part). */}
                  <span className="flex shrink-0 items-center gap-1.5 text-axis text-stone-600" data-health-legend="">
                    <span aria-hidden="true" className="inline-block size-2.5 rounded-[2px] bg-blue" />
                    {part.legend}
                  </span>
                </div>
                <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
                  <Suspense fallback={<div aria-hidden="true" className={wide ? 'h-30' : 'h-45'} />}>
                    <HealthPartChart
                      chartId={`health-${part.id}`}
                      id={part.id}
                      name={part.title}
                      bars={part.bars}
                      cliff={part.cliff}
                      ages={view.ages}
                      axisOffset={view.axisOffset}
                      axisTitle={view.axisTitle}
                      lattice={view.lattice}
                      axisDollar={view.axisDollar}
                      words={{ ...chartWords(part.title), description: view.description }}
                      height={wide ? HEALTH_PART_HEIGHT : HEALTH_PHONE_HEIGHT}
                    />
                  </Suspense>
                </ChartBoundary>
                {/* The cliff's counts, every stretch in order, in the chart's own box whenever a bracket draws. */}
                {part.cliffKey !== undefined ? (
                  <p className="text-axis text-stone-600" data-health-cliff-key="">
                    {part.cliffKey}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 text-center compact:gap-1" data-metrics="">
            {view.hero !== '' ? (
              <p className="text-[1.75rem] font-semibold text-stone-900 tabular-nums compact:text-[1.5rem]" data-health-hero="">
                {view.hero}
              </p>
            ) : null}
            {view.heroLine !== '' ? <p className="text-body text-stone-600">{view.heroLine}</p> : null}
            {view.metricLines.map((l) => (
              <p key={l} className="text-label text-stone-900 tabular-nums" data-health-metric="">
                {l}
              </p>
            ))}
          </div>
        </div>
      </LoadingVeil>
      {careOdds !== undefined ? <CareOdds view={careOdds} /> : null}
      {/* Under the veil's fade too while the answer is figured again (their figures are the old answer's); the veil's one
          spoken status line rides the charts above. */}
      <div aria-busy={view.updating || undefined} className={cn('transition-opacity duration-200 ease-settle', view.updating && 'opacity-40')}>
        {/* The groups flow in two columns at his window (a group never splits), so a long group leaves no hole beside it. */}
        <div className="mt-6 laptop:columns-2 laptop:gap-x-10" data-health-notes="">
          {view.notes.map((g) => (
            <section key={g.id} aria-label={g.title} className="mb-5 flex break-inside-avoid flex-col gap-3" data-health-note-group={g.id}>
              <h3 className="text-body font-semibold text-stone-900">{g.title}</h3>
              {g.facts.map((f) => (
                <Fact key={f.id} fact={f} onOpenFact={onOpenFact} />
              ))}
              {g.lines.map((l) => (
                <p key={l} className="text-label text-stone-600" data-health-note="">
                  {l}
                </p>
              ))}
            </section>
          ))}
        </div>
        <Footnotes lines={view.footnotes} />
      </div>
    </div>
  )
}

function TrayBody({ tray, onTryLever, onOpenFact }: { readonly tray: HealthTrayView; readonly onTryLever: (lever: WhatIfLeverKind) => void; readonly onOpenFact: (door: DrawerTarget) => void }) {
  return (
    <div className="flex flex-col gap-6 laptop:col-span-2" data-health-tray="">
      {tray.aca !== undefined ? (
        <section className="flex flex-col gap-2" aria-label={copy.healthTrayTry}>
          <h3 className="text-body font-semibold text-stone-900">{copy.healthTrayTry}</h3>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-300 py-3" data-health-tray-aca="">
            <p className="text-body text-stone-900">
              <span className="font-semibold">{tray.aca.label}</span>
              {`: ${tray.aca.value}`}
            </p>
            <Button variant="secondary" size="sm" onClick={() => onTryLever(tray.aca!.lever)}>
              {copy.healthTrayTryAca}
            </Button>
            <p className="w-full text-label text-stone-600">{tray.aca.help}</p>
          </div>
        </section>
      ) : null}
      {tray.facts.length > 0 ? (
        <section className="flex flex-col gap-2" aria-label={copy.healthTrayFacts}>
          <h3 className="text-body font-semibold text-stone-900">{copy.healthTrayFacts}</h3>
          <p className="text-label text-stone-600">{tray.factsNote}</p>
          {tray.facts.map((f) => (
            <div key={f.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-300 py-3" data-health-tray-fact={f.id}>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-body font-semibold text-stone-900">{f.title}</p>
                {f.rows.map((r, i) => (
                  <p key={`${r.heading ?? ''}${r.label}${i}`} className="text-label text-stone-600 tabular-nums">
                    {r.heading !== undefined ? `${r.heading}: ` : ''}
                    {`${r.label}${r.words === true ? ':' : ''} ${r.value}`}
                  </p>
                ))}
              </div>
              {f.door !== null ? (
                <Button variant="secondary" size="sm" aria-label={slots.workbenchFactsEditName(f.title)} data-fact-open={f.id} onClick={() => onOpenFact(f.door!)}>
                  {copy.workbenchFactsEdit}
                </Button>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}
    </div>
  )
}

export function HealthCare({ headingRef, view, careOdds, tray, trayOpen, onTrayOpen, onTryLever, onOpenFact, onDisplay }: HealthCareProps) {
  const charts = view.kind === 'charts'
  const [tab, setTab] = useState<HealthTab>('cost')
  const people = charts ? view.people : undefined
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="health-care">
      <PageFrame
        title={copy.shellPageHealthCare}
        headingRef={headingRef}
        intro={charts && view.intro !== undefined ? view.intro : copy.healthIntro}
        valuesNote={<DisplayDoor onOpen={onDisplay} />}
        tabs={{ label: copy.healthTabsLabel, items: people !== undefined ? TABS : [COST_TAB], value: people !== undefined ? tab : 'cost', onValueChange: setTab }}
        {...(charts && tray !== undefined
          ? {
              handle: { label: copy.trayHandle, open: trayOpen, onOpenChange: onTrayOpen, controls: TRAY_ID },
              tray: (
                <Tray id={TRAY_ID} open={trayOpen} onOpenChange={onTrayOpen} title={copy.trayHandle} closeLabel={copy.trayClose}>
                  <TrayBody tray={tray} onTryLever={onTryLever} onOpenFact={onOpenFact} />
                </Tray>
              ),
            }
          : {})}
      >
        {view.kind === 'words' ? (
          view.missing !== undefined ? (
            <MissingFactsWords view={view.missing} onOpen={onOpenFact} data-health-page="words" />
          ) : (
            <>
              <p className="py-12 text-center text-body text-stone-900" data-health-page="words">
                {view.words}
              </p>
              {careOdds !== undefined ? <CareOdds view={careOdds} /> : null}
            </>
          )
        ) : people !== undefined && tab === 'people' ? (
          <People view={view} people={people} />
        ) : (
          <Charts view={view} {...(careOdds !== undefined ? { careOdds } : {})} onOpenFact={onOpenFact} />
        )}
      </PageFrame>
    </div>
  )
}
