/**
 * src/ui/screens/retirement/StressTest.tsx: Retirement → Stress Test, the page (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11; ref 2.13; `rc-analysis/FRAME_stress-test-full-page-hover-tooltip.png`,
 * `stress-test-action-items__cleanshot-2024-08-06-at-10-48-54-2x.png`, `FRAME_stress-test-loading-after-refresh.png`).
 * Draws `stressView.ts`'s views and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the title and intro; one panel with no folder tabs; the chart's title centred, the
 * re-figuring line under it while the answer is worked out again and the stop year line on a working plan, then the
 * bars across the panel, the R13 caveat directly under them, and the notes after it. The caveat sits before the notes,
 * as Health Care's does, so it holds the first frame at his window however many notes a plan draws: a bar above
 * Baseline adds a line for each reason, and five notes put the caveat at 704 of 731 and the handle at 747 when the
 * notes came first (measured 2026-12-10 by planting notes into the live page). The notes and the handle may then run
 * past the first frame; no note is ever cut to hold it. The ACTION ITEMS handle opens the tray and brings it into view (the kit's
 * `bringTrayIntoView`): first why each stress the plan refuses draws no bar, then a sentence, a slider and its size per stress
 * (RightCapital's two columns), Edit (which stresses run) and Refresh. Nothing runs until Refresh; a run fades the chart
 * under "Loading…" with its counts kept. The chart rides Highcharts' lazy chunk.
 */
import { lazy, Suspense, useState, type Ref } from 'react'
import { Undo2 } from 'lucide-react'
import type { SizedStressId, StressId } from '@intake/stress'
import { Button, Checkbox, Drawer, DrawerFields, LoadingVeil, PageFrame, Select, Slider, Tray, TrayRefresh, useWide } from '../../kit'
import { cn } from '../../kit/cn'
import { copy } from '../../copy'
import { ChartBoundary } from '../ChartBoundary'
import { MissingFactsWords } from '../MissingFactLines'
import type { DrawerTarget } from '../profile/profileView'
import { chartWords } from '../dashboard/snapshotView'
import type { StressSettings } from '../../workbench/useStress'
import type { CashFlowsPick, CfSelect } from './cashFlowsView'
import type { StressPageView, StressTable, StressTrayView } from './stressView'

const StressBars = lazy(() => import('@viz/charts/StressBars').then((m) => ({ default: m.StressBars })))

/** The chart's height in CSS px at his window (the chart and the caveat hold the first frame, and on every seed its
 *  notes and the handle too). On the phone
 *  (a scrolling page) the bars lie across, a row each, and the chart is as tall as its rows (`stressPhoneHeight`). */
export const STRESS_CHART_HEIGHT = 218
/** The phone's chart height for `bars` bars: a row each (a name and a size over at most three lines, or a two-line
 *  count), the value axis under the rows, and the credit under the axis's title. */
const stressPhoneHeight = (bars: number): number => 76 + 54 * bars

const TRAY_ID = 'b9-stress-items'

export interface StressTestProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: StressPageView
  /** The tray's view; absent where the page has no bars (no handle then). */
  readonly tray?: StressTrayView
  /** The plan the bars stress: your plan or a what-if. Absent where there is no what-if to pick. */
  readonly plans?: CfSelect<CashFlowsPick>
  readonly onPlan: (pick: CashFlowsPick) => void
  readonly pending: StressSettings
  readonly onPending: (next: StressSettings) => void
  readonly onRefresh: () => void
  readonly onReset: () => void
  readonly trayOpen: boolean
  readonly onTrayOpen: (open: boolean) => void
  /** A still-needed fact's door in the page's words: its drawer, opened over this page. */
  readonly onOpenFact: (door: DrawerTarget) => void
}

/** Each bar's count with the plan's spending style, without it, and what the style takes off spending there: always open, so no
 *  count with a style stands without its cost. A table at his window; on the phone a block a bar, each figure named. */
function StyleTable({ table, wide }: { readonly table: StressTable; readonly wide: boolean }) {
  const { heads } = table
  const notes = table.notes.map((l) => (
    <p key={l} className="text-label text-stone-600" data-stress-table-note="">
      {l}
    </p>
  ))
  if (!wide) {
    return (
      <section aria-label={table.label} className="mb-3 flex flex-col gap-2" data-stress-table="">
        {table.rows.map((r) => (
          <div key={r.id} className="border-b border-stone-300 pb-2 text-label text-stone-900 tabular-nums" data-stress-row={r.id}>
            <h3 className="font-semibold">
              {r.name} <span className="font-regular text-stone-600">{r.detail}</span>
            </h3>
            <dl className="flex flex-wrap gap-x-4">
              <div>
                <dt className="inline text-stone-600">{heads.with}</dt> <dd className="inline font-semibold">{r.with}</dd>
              </div>
              <div>
                <dt className="inline text-stone-600">{heads.without}</dt> <dd className="inline font-semibold">{r.without}</dd>
              </div>
              {r.cost !== '' ? (
                <div className="w-full">
                  <dt className="inline text-stone-600">{`${heads.cost}:`}</dt> <dd className="inline">{r.cost}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        ))}
        {notes}
      </section>
    )
  }
  const cell = 'border-b border-stone-300 px-2 py-1 text-left align-top'
  return (
    <div className="mt-2 flex flex-col gap-1" data-stress-table="">
      <table aria-label={table.label} className="w-full border-collapse text-label text-stone-900 tabular-nums">
        <thead>
          <tr>
            {[heads.stress, heads.with, heads.without, heads.cost].map((h) => (
              <th key={h} scope="col" className={cn(cell, 'font-semibold whitespace-nowrap')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.id} data-stress-row={r.id}>
              <th scope="row" className={cn(cell, 'font-regular whitespace-nowrap')}>
                {r.name} <span className="text-stone-600">{r.detail}</span>
              </th>
              <td className={cn(cell, 'whitespace-nowrap')}>{r.with}</td>
              <td className={cn(cell, 'whitespace-nowrap')}>{r.without}</td>
              <td className={cell}>{r.cost}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {notes}
    </div>
  )
}

/** `besidePicker`: the plan picker stands at the title's right on a laptop, so no line under the title runs beneath it. */
function Bars({ view, besidePicker }: { readonly view: Extract<StressPageView, { kind: 'bars' }>; readonly besidePicker: boolean }) {
  const wide = useWide()
  // On the phone the lines that read the counts together lead the chart (`StressPageView.lead`): the bars lie a row each
  // there, so the first screen held only the single bars, and the line that qualifies them sat two screens down. At his
  // window the chart, the caveat and every note share one frame, so the notes stay together under the caveat. R23's line
  // rides with them above the chart on the phone (`StressPageView.phone`, U10's walk D-W2).
  const lead = wide ? [] : view.phone.lead
  const under = wide ? view.notes : view.phone.under
  const head = (
    <div className={cn('flex flex-col items-center gap-0.5', besidePicker && 'laptop:px-60')}>
      <h2 className="text-center text-chart-title font-regular text-plum">{view.title}</h2>
      {view.tag !== undefined ? (
        <p className="text-center text-label font-semibold text-stone-900" data-stress-tag="">
          {view.tag}
        </p>
      ) : null}
      {/* A Refresh lands here on the phone, where the veil's own word sits two screens down: the table stands over the bars
          under it. For the eye alone, since the veil's status speaks it. */}
      {!wide && view.loading && view.table !== undefined ? (
        <p aria-hidden="true" className="text-center text-label font-semibold text-stone-900" data-stress-working="">
          {copy.probabilityLoading}
        </p>
      ) : null}
      {view.readsAt.map((l) => (
        <p key={l} className="text-center text-label text-stone-600" data-stress-reads-at="">
          {l}
        </p>
      ))}
    </div>
  )
  return (
    <div className="flex flex-col gap-3 compact:gap-2" data-stress="">
      {head}
      {lead.length > 0 ? (
        <div data-stress-lead="">
          {lead.map((l) => (
            <p key={l} className="mb-1 text-label text-stone-600" data-stress-note="">
              {l}
            </p>
          ))}
        </div>
      ) : null}
      <LoadingVeil loading={view.loading} label={copy.probabilityLoading}>
        {/* On the phone the costs come before the bars, whose counts they price: under the chart they sat two screens down. */}
        {view.table !== undefined && !wide ? <StyleTable table={view.table} wide={false} /> : null}
        <div role="group" aria-label={view.title} className="min-w-0" data-stress-chart="">
          <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
            {/* The placeholder holds the chart's own height, so the page never jumps when the chart lands (a CSSOM write). */}
            <Suspense fallback={<div aria-hidden="true" style={{ height: wide ? STRESS_CHART_HEIGHT : stressPhoneHeight(view.bars.length) }} />}>
              <StressBars
                chartId="stress"
                bars={view.bars}
                axisTitle={view.axisTitle}
                words={{ ...chartWords(view.title), description: view.description }}
                height={wide ? STRESS_CHART_HEIGHT : stressPhoneHeight(view.bars.length)}
                narrow={!wide}
                styledBaseline={view.styledBaseline}
              />
            </Suspense>
          </ChartBoundary>
        </div>
        {view.table !== undefined && wide ? <StyleTable table={view.table} wide /> : null}
      </LoadingVeil>
      {/* Three columns at his window (a note never splits), a step below the caveat so the two read apart. */}
      <div className="mt-2 laptop:columns-3 laptop:gap-x-8" data-stress-notes="">
        {under.map((l) => (
          <p key={l} className="mb-1 break-inside-avoid text-label text-stone-600" data-stress-note="">
            {l}
          </p>
        ))}
      </div>
    </div>
  )
}

function EditDrawer({ open, onOpenChange, tray, pending, onSave }: { readonly open: boolean; readonly onOpenChange: (open: boolean) => void; readonly tray: StressTrayView; readonly pending: StressSettings; readonly onSave: (on: StressSettings['on']) => void }) {
  const [draft, setDraft] = useState<StressSettings['on']>(pending.on)
  // Each opening starts from the stresses on now.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setDraft(pending.on)
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={copy.stressEditTitle} closeLabel={copy.profileDrawerClose} cancelLabel={copy.trayCancel} saveLabel={copy.traySave} onSave={() => onSave(draft)}>
      <div className="flex flex-col gap-6" data-stress-edit="">
        <DrawerFields>
          <fieldset className="flex flex-col gap-2">
            <legend className="pb-2 text-body font-semibold text-stone-900">{copy.stressEditSection}</legend>
            {tray.edit.map((item) => (
              <Checkbox key={item.id} label={item.label} checked={draft[item.id]} onCheckedChange={(c) => setDraft({ ...draft, [item.id]: c })} />
            ))}
          </fieldset>
        </DrawerFields>
        <p className="text-label text-stone-600">{copy.stressEditNote}</p>
      </div>
    </Drawer>
  )
}

/** A sized row's slider is described by the line under it and by its limit lines. */
function describedBy(row: Extract<StressTrayView['rows'][number], { slider: unknown }>): { readonly describedBy?: string } {
  const ids = [...(row.base !== undefined ? [`${TRAY_ID}-base-${row.id}`] : []), ...(row.limits ?? []).map((_, i) => `${TRAY_ID}-limit-${row.id}-${i}`)]
  return ids.length > 0 ? { describedBy: ids.join(' ') } : {}
}

/** Each row's size cell is one fixed width (8rem: the widest size a range can print, "10 years longer" at 111 px, with
 *  room; measured 2026-12-08, the engine-stresses plan's U9), so every
 *  slider's track starts and ends at the same place, whatever its size reads (the orchestrator's RC11 look). */
function TrayBody({ tray, pending, onPending }: { readonly tray: StressTrayView; readonly pending: StressSettings; readonly onPending: (next: StressSettings) => void }) {
  const setSize = (id: SizedStressId, size: number) => onPending({ ...pending, size: { ...pending.size, [id]: size } })
  return (
    <>
      {/* Why each stress the plan does not offer draws no bar, first: the page's "Not tested" line sends the
          reader here for these, and at his window the tray stands taller than the frame, so at its foot they sat a
          scroll past the landing (the 2026-12-09 Caddie leftovers, (c); insight 206: land on what the words promised). */}
      {tray.refusals.length > 0 ? (
        <div className="flex flex-col gap-1 laptop:col-span-2" data-stress-refusals="">
          {tray.refusals.map((l) => (
            <p key={l} className="text-label text-stone-600" data-stress-refusal="">
              {l}
            </p>
          ))}
        </div>
      ) : null}
      {tray.rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,1fr)_8rem] content-start items-center gap-x-4 gap-y-2 border-b border-stone-300 py-3 wide:grid-cols-[minmax(0,1fr)_9rem_8rem]"
          data-tray-row={row.id}
        >
          <span className="col-span-full min-w-0 break-words text-body text-stone-900 wide:col-span-1">{row.label}</span>
          {/* What the size is a share of, in the plan's own figures (`sizeBase`), on a line of its own across the row:
              straight under the sentence on the phone, under the sentence, slider and size past it, so no slider's
              track or size cell moves. It is the slider's description, never part of its name (insight 209). */}
          {'base' in row && row.base !== undefined ? (
            <span id={`${TRAY_ID}-base-${row.id}`} className="col-span-full min-w-0 break-words text-label text-stone-600 tabular-nums wide:order-last" data-stress-base="">
              {row.base}
            </span>
          ) : null}
          {/* What the stress can't reach on this plan, straight under its own row's line (the 2026-12-10 Caddie walk: at
              the tray's foot it stood a screen below "Every tax you pay rises"). */}
          {'limits' in row && row.limits !== undefined
            ? row.limits.map((l, i) => (
                <span key={l} id={`${TRAY_ID}-limit-${row.id}-${i}`} className="col-span-full min-w-0 break-words text-label text-stone-600 wide:order-last" data-stress-limit="">
                  {l}
                </span>
              ))
            : null}
          {'slider' in row ? (
            <Slider
              label={row.label}
              value={row.slider.value}
              min={row.slider.min}
              max={row.slider.max}
              step={row.slider.step}
              valueText={row.words}
              {...describedBy(row)}
              onValueChange={(v) => setSize(row.id, v)}
              className="w-full"
            />
          ) : (
            <span aria-hidden="true" />
          )}
          <span className="text-right text-body text-stone-900 tabular-nums" data-stress-size="">
            {row.value}
          </span>
        </div>
      ))}
      <div className="laptop:col-span-2" data-stress-tray-notes="">
        <p className="text-label text-stone-600">{tray.note}</p>
      </div>
    </>
  )
}

export function StressTest({ headingRef, view, tray, plans, onPlan, pending, onPending, onRefresh, onReset, trayOpen, onTrayOpen, onOpenFact }: StressTestProps) {
  const [editOpen, setEditOpen] = useState(false)
  const bars = view.kind === 'bars'
  const footer =
    tray !== undefined ? (
      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className="min-w-0 flex-1 basis-64 text-label text-stone-600" data-tray-words="">
          {tray.pendingDiffers ? copy.trayPending : ''}
        </p>
        <Button variant="quiet" icon={<Undo2 size={18} strokeWidth={1.5} aria-hidden="true" />} onClick={onReset}>
          {copy.trayReset}
        </Button>
        <Button variant="secondary" onClick={() => setEditOpen(true)}>
          {copy.trayEdit}
        </Button>
        <TrayRefresh onRefresh={onRefresh}>{copy.trayRefresh}</TrayRefresh>
      </div>
    ) : undefined
  const body =
    view.kind === 'bars' ? (
      <Bars view={view} besidePicker={plans !== undefined} />
    ) : view.missing !== undefined ? (
      <MissingFactsWords view={view.missing} onOpen={onOpenFact} data-stress-page="words" />
    ) : (
      <p {...(plans !== undefined ? { role: 'status' } : {})} className="py-12 text-center text-body text-stone-900" data-stress-page="words">
        {view.words}
      </p>
    )
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="stress-test">
      <PageFrame
        title={copy.shellPageStressTest}
        headingRef={headingRef}
        intro={view.intro ?? copy.stressIntro}
        {...(bars && tray !== undefined
          ? {
              handle: { label: copy.trayHandle, open: trayOpen, onOpenChange: onTrayOpen, controls: TRAY_ID },
              tray: (
                <Tray id={TRAY_ID} open={trayOpen} onOpenChange={onTrayOpen} title={copy.trayHandle} closeLabel={copy.trayClose} footer={footer}>
                  <TrayBody tray={tray} pending={pending} onPending={onPending} />
                </Tray>
              ),
            }
          : {})}
      >
        {plans === undefined ? (
          body
        ) : (
          // The picker keeps one place in the tree whatever the page draws, so a pick keeps the keyboard's focus while the
          // page goes from bars to its waiting words and back.
          <div className="laptop:relative">
            <div className="mb-3 laptop:absolute laptop:top-0 laptop:right-0 laptop:z-10 laptop:mb-0 laptop:w-60" data-stress-plan="">
              <Select label={plans.label} hideLabel items={plans.items} value={plans.value} onValueChange={onPlan} className="w-full" />
            </div>
            {body}
          </div>
        )}
      </PageFrame>
      {tray !== undefined ? (
        <EditDrawer
          open={editOpen}
          onOpenChange={setEditOpen}
          tray={tray}
          pending={pending}
          onSave={(on: Readonly<Record<StressId, boolean>>) => onPending({ ...pending, on })}
        />
      ) : null}
    </div>
  )
}
