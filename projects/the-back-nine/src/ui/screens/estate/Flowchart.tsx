/**
 * src/ui/screens/estate/Flowchart.tsx: Estate → Flowchart, the page (RightCapital's Estate → Flow). Draws `estateView.ts`'s view
 * and decides nothing.
 *
 * LAYOUT, top to bottom: the market select beside the line that says which future this is; a run-out's year and the ask for a
 * home, where there is one; then the chart. Each step is who passes (Blueprint's person mark), an arrow, and one box whose lines
 * add to its total. Between the two steps stands a plain sentence and no arrow, since the years between spend and grow the money.
 * Up to four heirs sit side by side at his window; more are rows in one box. The phone stacks. Every box says its kind in words:
 * the coloured edge is never the only signal.
 */
import type { ReactNode, Ref } from 'react'
import { ArrowDown, CircleAlert, UserRound } from 'lucide-react'
import { Button, cn, PageFrame, Select } from '../../kit'
import { copy } from '../../copy'
import type { TableView } from '../../workbench/tableRun'
import type { DrawerTarget } from '../profile/profileView'
import type { EstateDoor, EstateHeir, EstateLine, EstateStep, EstateView } from './estateView'

export interface FlowchartProps {
  /** The plan is for the one left of a couple: one step, theirs. */
  readonly forOne?: boolean
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: EstateView
  readonly onMarket: (market: TableView) => void
  readonly onOpen: (door: DrawerTarget) => void
  /** Change the heirs from here; absent on a read-only tab. */
  readonly onHeirs?: () => void
}

const Down = () => <ArrowDown size={24} strokeWidth={2} aria-hidden="true" className="mx-auto text-plum" />

function Line({ line, strong = false }: { readonly line: EstateLine; readonly strong?: boolean }) {
  return (
    <div className={cn('flex justify-between gap-4 py-1.5 text-body text-stone-900', strong ? 'border-t-2 border-plum font-semibold' : 'border-b border-stone-300 last:border-b-0')} data-estate-line={line.id}>
      <dt className="min-w-0 break-words">{line.label}</dt>
      <dd className="shrink-0 tabular-nums">{line.figure}</dd>
    </div>
  )
}

function Box({ id, title, lines, total, tone }: { readonly id: string; readonly title: string; readonly lines: readonly EstateLine[]; readonly total?: EstateLine; readonly tone: string }) {
  return (
    <section className={cn('w-full border-l-4 px-5 py-3', tone)} data-estate-box={id}>
      <h3 className="text-body font-semibold text-stone-900">{title}</h3>
      <dl className="mt-1 flex flex-col">
        {lines.map((l) => (
          <Line key={l.id} line={l} />
        ))}
        {total !== undefined ? <Line line={total} strong /> : null}
      </dl>
    </section>
  )
}

function Step({ step }: { readonly step: EstateStep }) {
  const away = step.elsewhere.length > 0
  return (
    <section className="flex flex-col gap-3" data-estate-step={step.id}>
      <div aria-hidden="true" className="flex justify-center gap-12">
        {step.who.map((name) => (
          <UserRound key={name} size={44} strokeWidth={1.5} className="text-plum" />
        ))}
      </div>
      <h2 className="text-center text-chart-title font-regular text-plum">{step.heading}</h2>
      <Down />
      <div className={cn('mx-auto grid w-full grid-cols-1 items-start gap-6', away ? 'laptop:max-w-[64rem] laptop:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'laptop:max-w-[38rem]')}>
        <Box id={step.id} title={step.box.title} lines={step.box.lines} total={step.box.total} tone={step.id === 'first' ? 'border-green bg-mint' : 'border-blue bg-blue-tint'} />
        {away ? <Box id={`${step.id}-elsewhere`} title={copy.estateElsewhereTitle} lines={step.elsewhere} tone="border-umber bg-stone-100" /> : null}
      </div>
    </section>
  )
}

/** One heir's column count at his window: side by side up to four. */
const SIDE: Readonly<Record<number, string>> = {
  1: 'laptop:max-w-[20rem] laptop:grid-cols-1',
  2: 'laptop:max-w-[42rem] laptop:grid-cols-2',
  3: 'laptop:max-w-[64rem] laptop:grid-cols-3',
  4: 'laptop:grid-cols-4',
}

function Heirs({ heirs }: { readonly heirs: readonly EstateHeir[] }) {
  if (heirs.length > 4) {
    return (
      <section className="mx-auto w-full border-l-4 border-blue bg-blue-tint px-5 py-3 laptop:max-w-[64rem]" data-estate-heirs="rows">
        <h3 className="text-body font-semibold text-stone-900">{copy.heirsTitle}</h3>
        <ul className="mt-1 flex flex-col">
          {heirs.map((h) => (
            <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-stone-300 py-2 text-body text-stone-900 last:border-b-0 laptop:grid-cols-[minmax(0,1fr)_9rem_8rem_minmax(0,1.4fr)]" data-estate-heir={h.id}>
              {/* The phone: the name and what they get, then the share, then the taxed part, each on its own line. */}
              <span className="min-w-0 font-semibold break-words">{h.name}</span>
              <span className="order-2 col-span-2 text-label laptop:order-none laptop:col-span-1 laptop:text-body">{h.share}</span>
              <span className="order-1 text-right font-semibold tabular-nums laptop:order-none">{h.total}</span>
              {h.taxed !== null ? <span className="order-3 col-span-2 text-label text-stone-600 tabular-nums laptop:order-none laptop:col-span-1 laptop:self-center laptop:text-right">{h.taxed}</span> : null}
            </li>
          ))}
        </ul>
      </section>
    )
  }
  return (
    <ul className={cn('mx-auto grid w-full grid-cols-1 gap-4', SIDE[heirs.length])} data-estate-heirs="side">
      {heirs.map((h) => (
        <li key={h.id} className="flex flex-col items-center gap-1 border-l-4 border-blue bg-blue-tint px-5 py-3 text-center text-body text-stone-900" data-estate-heir={h.id}>
          <span className="max-w-full font-semibold break-words">{h.name}</span>
          <span>{h.share}</span>
          <span className="text-chart-title tabular-nums">{h.total}</span>
          {h.taxed !== null ? <span className="text-label text-balance text-stone-600 tabular-nums">{h.taxed}</span> : null}
        </li>
      ))}
    </ul>
  )
}

/** A sentence with a door to the card that answers it. */
function Ask({ id, words, door, onOpen }: { readonly id: string; readonly words: string; readonly door: EstateDoor | null; readonly onOpen: (door: DrawerTarget) => void }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center" data-estate-ask={id}>
      <p className="text-body text-stone-900">{words}</p>
      {door !== null ? (
        <Button type="button" variant="secondary" size="sm" onClick={() => onOpen(door.target)}>
          {door.label}
        </Button>
      ) : null}
    </div>
  )
}

const Marked = ({ children }: { readonly children: ReactNode }) => (
  <p className="flex items-start gap-1.5 text-body font-semibold text-stone-900">
    <CircleAlert size={18} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
    <span>{children}</span>
  </p>
)

export function Flowchart({ headingRef, view, forOne = false, onMarket, onOpen, onHeirs }: FlowchartProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="estate-flowchart">
      <PageFrame title={copy.shellPageEstateFlowchart} headingRef={headingRef} intro={forOne ? copy.estateIntroOne : copy.estateIntro}>
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3 laptop:flex-row laptop:items-start laptop:justify-between laptop:gap-10">
            <div className="flex max-w-[60rem] flex-col gap-1">
              {view.kind === 'flow'
                ? view.lines.map((l) => (
                    <p key={l} className="text-label text-stone-600">
                      {l}
                    </p>
                  ))
                : null}
            </div>
            <Select label={view.market.label} hideLabel items={view.market.items} value={view.market.value} onValueChange={onMarket} className="w-44 shrink-0" />
          </div>
          {view.kind === 'words' ? (
            <p role={view.tone} className="py-12 text-center text-body text-stone-900" data-estate-words="">
              {view.words}
            </p>
          ) : (
            <>
              {view.updating !== null ? (
                <p role="status" className="text-label font-semibold text-stone-900" data-estate-updating="">
                  {view.updating}
                </p>
              ) : null}
              {view.ranOut !== null ? <Marked>{view.ranOut}</Marked> : null}
              {view.homeAsk !== null ? <Ask id="home" {...view.homeAsk} onOpen={onOpen} /> : null}
              <div className="flex flex-col gap-6" data-estate-chart="" aria-busy={view.updating !== null || undefined}>
                {view.first !== null ? <Step step={view.first} /> : null}
                {view.between !== null ? (
                  <p className="mx-auto max-w-[38rem] border-y border-dashed border-stone-400 px-6 py-3 text-center text-body text-stone-900" data-estate-between="">
                    {view.between}
                  </p>
                ) : null}
                <Step step={view.second} />
                {view.noHeirs !== null ? (
                  <Ask id="heirs" {...view.noHeirs} onOpen={onOpen} />
                ) : (
                  <div className="flex flex-col gap-3">
                    <Down />
                    <Heirs heirs={view.heirs} />
                    {onHeirs !== undefined ? (
                      <Button type="button" variant="secondary" size="sm" className="self-center" onClick={onHeirs}>
                        {copy.estateHeirsDoor}
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
              {view.why.length > 0 ? (
                <div className="flex flex-col gap-2" data-estate-why="">
                  {view.why.map((w) => (
                    <Marked key={w}>{w}</Marked>
                  ))}
                </div>
              ) : null}
              <div className="grid grid-cols-1 gap-8 laptop:grid-cols-2 laptop:gap-10">
                {view.kinds.length > 0 ? (
                  <section className="flex flex-col gap-2" data-estate-kinds="">
                    <h2 className="border-b-2 border-plum pb-1.5 text-body font-semibold text-stone-900">{copy.estateKindsTitle}</h2>
                    <dl className="flex flex-col gap-2 text-body text-stone-900">
                      {view.kinds.map((k) => (
                        <div key={k.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
                          <dt className="font-semibold">{k.label}</dt>
                          <dd>{k.words}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ) : null}
                <section className="flex flex-col gap-2" data-estate-notes="">
                  <h2 className="border-b-2 border-plum pb-1.5 text-body font-semibold text-stone-900">{copy.estateNotesTitle}</h2>
                  {view.notes.map((n) => (
                    <p key={n} className="text-label text-stone-600">
                      {n}
                    </p>
                  ))}
                </section>
              </div>
            </>
          )}
        </div>
      </PageFrame>
    </div>
  )
}
