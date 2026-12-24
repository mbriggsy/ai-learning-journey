/**
 * src/ui/screens/summary/SummaryPage.tsx: Summary, the one page he can print or save as a PDF. Draws
 * `summaryPageView.ts`'s view and decides nothing.
 *
 * LAYOUT: the bar over the sheet (the page's name, the button, what the copy is) is for the screen alone. Under it, the
 * sheet, drawn at Letter paper's width from the start, so nothing changes size as it prints. `theme.css` holds the print
 * rules (the `[data-paper]` block): they hide everything but the sheet and take off its edge.
 *
 * PAPER'S LAWS: no fill carries anything (a browser prints none unless told to), so every mark is a border, a word or SVG;
 * nothing rests on colour; a card, a row and a heading never split from what follows; the table's heading repeats on each
 * sheet.
 *
 * With no finished answer there is no sheet: the button is off, the reason stands beside it, and the browser's own Print
 * has no figure to put on paper.
 */
import { useEffect, useId, useState, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { Printer } from 'lucide-react'
import { Button, cn } from '../../kit'
import { copy } from '../../copy'
import { MissingFactLines } from '../MissingFactLines'
import type { DrawerTarget } from '../profile/profileView'
import { printedToday, type PaperCard, type SummaryGate, type SummaryPageView } from './summaryPageView'

export interface SummaryPageProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly gate: SummaryGate
  readonly view: SummaryPageView | null
  readonly onOpenFact: (door: DrawerTarget) => void
}

function Section({ title, children, name }: { readonly title: string; readonly children: ReactNode; readonly name: string }) {
  return (
    <section className="mt-4 border-t border-stone-300 pt-3" data-paper-section={name}>
      <h2 className="mb-3 break-after-avoid text-chart-title text-plum">{title}</h2>
      {children}
    </section>
  )
}

const Lines = ({ lines, className }: { readonly lines: readonly string[]; readonly className?: string }) =>
  lines.map((l) => (
    <p key={l} className={cn('text-axis text-stone-600', className)}>
      {l}
    </p>
  ))

/** One card: its name, its label and value rows, its sentences. */
function Card({ card, whole = true }: { readonly card: PaperCard; readonly whole?: boolean }) {
  return (
    <div className={cn('mb-3 flex flex-col gap-0.5', whole && 'break-inside-avoid')} data-paper-card={card.id}>
      <h4 className="break-after-avoid break-words text-label font-semibold text-stone-900">{card.name}</h4>
      {card.rows.length > 0 ? (
        <dl className="flex flex-col">
          {card.rows.map((r, i) => (
            <div key={i} className="flex items-baseline justify-between gap-4 text-axis">
              <dt className="min-w-0 break-words text-stone-600">{r.label}</dt>
              <dd className="max-w-3/5 text-right text-stone-900 tabular-nums">{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {card.values.map((v) => (
        <p key={v} className="text-axis text-stone-900 tabular-nums">
          {v}
        </p>
      ))}
      <Lines lines={card.notes} />
    </div>
  )
}

/** The count as a mark: SVG strokes, which print with backgrounds off, in one ink that greyscale keeps. */
function PaperRing({ ring }: { readonly ring: NonNullable<SummaryPageView['answer']['ring']> }) {
  return (
    <div className="flex items-center gap-4" data-paper-ring="">
      <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden="true" focusable="false">
        <circle cx={32} cy={32} r={28} fill="none" strokeWidth={1} className="stroke-stone-400" />
        {ring.arc !== undefined ? <circle cx={32} cy={32} r={28} fill="none" strokeWidth={6} pathLength={10} strokeDasharray={`${ring.arc} 10`} className="stroke-plum" transform="rotate(-90 32 32)" /> : null}
      </svg>
      <p className="flex flex-col">
        {ring.centre !== undefined ? <span className="text-metric font-semibold text-stone-900 tabular-nums">{ring.centre}</span> : null}
        <span className="text-body text-plum">{ring.caption}</span>
      </p>
    </div>
  )
}

function Years({ years, labelledBy }: { readonly years: SummaryPageView['years']; readonly labelledBy: string }) {
  return (
    // On a phone the table is wider than the page, so it scrolls in its own frame; paper has no frame to scroll.
    <div className="my-3 overflow-x-auto print:overflow-visible" tabIndex={0} role="region" aria-labelledby={labelledBy}>
      <table className="w-full border-collapse text-axis text-stone-900 tabular-nums" aria-labelledby={labelledBy}>
        <thead>
          <tr className="border-b-2 border-stone-900 align-bottom">
            {years.columns.map((c) => (
              <th key={c.id} scope="col" className={cn('px-2 py-1 font-semibold', c.numeric ? 'text-right' : 'text-left')}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years.rows.map((r) => (
            <tr key={r.key} className="break-inside-avoid border-b border-stone-300">
              {years.columns.map((c) => {
                const text = r.cells[c.id]?.text ?? ''
                return c.rowHeader === true ? (
                  <th key={c.id} scope="row" className="px-2 py-0.5 text-left font-semibold">
                    {text}
                  </th>
                ) : (
                  <td key={c.id} className={cn('px-2 py-0.5 whitespace-nowrap', c.numeric ? 'text-right' : 'text-left')}>
                    {text}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Sheet({ view, printed }: { readonly view: SummaryPageView; readonly printed: string }) {
  const yearsTitle = useId()
  return (
    <article className="mx-auto w-full max-w-[816px] border border-stone-300 bg-bg px-4 py-8 wide:px-[57.6px]" data-paper="">
      <header className="flex flex-col gap-1">
        <p className="text-label text-stone-600">{copy.appTitle}</p>
        <p className="text-step-title break-words text-plum" data-paper-title="">
          {view.names ?? copy.paperTitle}
        </p>
        <p className="text-label text-stone-900">{[printed, view.balances].filter((l) => l !== null).join(' · ')}</p>
        <Lines lines={view.standing} className="text-stone-900" />
      </header>

      <Section title={view.answer.title} name="answer">
        <div className="flex break-inside-avoid flex-col gap-3">
          {view.answer.lead.map((l, i) => (
            <p key={l} className={i === 0 ? 'text-intro text-stone-900' : 'text-label text-stone-900'}>
              {l}
            </p>
          ))}
          {view.answer.ring !== null ? <PaperRing ring={view.answer.ring} /> : null}
          <div className="flex flex-col gap-1">
            <Lines lines={view.answer.notes} className="text-stone-900" />
          </div>
          {/* Beside the answer, not at the sheet's end: there it often printed alone on a last page. */}
          <div className="flex flex-col gap-1" data-paper-estimate="">
            <Lines lines={view.estimate} className="text-stone-900" />
          </div>
        </div>
      </Section>

      <Section title={copy.paperEnteredTitle} name="entered">
        {view.entered.map((g) => (
          // A short group stays whole: split at a page's foot, its one card would run over into the second column.
          <section key={g.id} className={cn(g.cards.length <= 3 && 'break-inside-avoid')} data-paper-group={g.id}>
            <h3 className="mb-2 break-after-avoid text-body font-semibold text-plum">{g.title}</h3>
            <div className={g.cards.length > 1 ? 'gap-8 wide:columns-2 print:columns-2' : 'wide:w-1/2 print:w-1/2'}>
              {g.cards.map((c) => (
                <Card key={c.id} card={c} whole={c.rows.length <= 12} />
              ))}
            </div>
            <div className="mb-3 flex flex-col gap-0.5">
              <Lines lines={g.lines} />
            </div>
          </section>
        ))}
      </Section>

      <Section title={copy.paperStrategyTitle} name="strategy">
        {view.strategy.map((c) => (
          <Card key={c.id} card={c} />
        ))}
      </Section>

      <section className="mt-4 border-t border-stone-300 pt-3" data-paper-section="years">
        <h2 id={yearsTitle} className="mb-3 break-after-avoid text-chart-title text-plum">
          {copy.paperYearsTitle}
        </h2>
        <div className="flex flex-col gap-1">
          <Lines lines={view.years.above} />
        </div>
        <Years years={view.years} labelledBy={yearsTitle} />
        <div className="flex flex-col gap-1">
          <Lines lines={view.years.footnotes} />
        </div>
        {view.years.yearNotes.length > 0 ? (
          <>
            <h3 className="mt-4 mb-2 break-after-avoid text-body font-semibold text-plum">{copy.paperYearNotesTitle}</h3>
            <div className="gap-8 wide:columns-2 print:columns-2" data-paper-year-notes="">
              <Lines lines={view.years.yearNotes} className="mb-1 break-inside-avoid" />
            </div>
          </>
        ) : null}
      </section>

      <Section title={copy.paperAssumesTitle} name="assumes">
        <div className="gap-8 wide:columns-2 print:columns-2">
          {view.assumes.map((c) => (
            <Card key={c.id} card={c} whole={c.notes.length <= 3} />
          ))}
        </div>
      </Section>
    </article>
  )
}

export function SummaryPage({ headingRef, gate, view, onOpenFact }: SummaryPageProps) {
  const off = useId()
  const ready = gate.ready && view !== null
  // The day is read again as the page prints, so a sheet left open past midnight carries the day it was printed.
  const [printed, setPrinted] = useState(printedToday)
  useEffect(() => {
    const before = () => flushSync(() => setPrinted(printedToday()))
    window.addEventListener('beforeprint', before)
    return () => window.removeEventListener('beforeprint', before)
  }, [])
  // A browser names the PDF after the page's title: ours says what the file is, and holds no figure.
  useEffect(() => {
    const was = document.title
    document.title = copy.paperFileTitle
    return () => {
      document.title = was
    }
  }, [])
  return (
    <div className="rc-root flex w-full flex-1 flex-col gap-6 px-4 py-6 wide:px-10" data-screen="summary">
      <div className="mx-auto flex w-full max-w-[816px] flex-col gap-3" data-paper-bar="">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 ref={headingRef} tabIndex={-1} className="text-page-title text-plum outline-none compact:text-step-title">
            {copy.shellPageSummary}
          </h1>
          <Button
            variant="primary"
            icon={<Printer size={18} strokeWidth={1.5} aria-hidden="true" />}
            aria-disabled={ready ? undefined : true}
            aria-describedby={off}
            onClick={() => {
              if (ready) window.print()
            }}
          >
            {copy.paperPrint}
          </Button>
        </div>
        <div id={off} className="flex flex-col gap-1 text-label text-stone-900">
          {gate.ready ? (
            <p>
              {copy.paperNotLocked}
              {view?.linesLeftOut === true ? ` ${copy.paperLinesOut}` : ''}
              {view?.notesLeftOut === true ? ` ${copy.paperNotesOut}` : ''}
            </p>
          ) : (
            <p role="status" data-paper-off="">
              {copy.paperOff} {gate.missing === undefined ? gate.words : gate.missing.lead}
            </p>
          )}
        </div>
        {!gate.ready && gate.missing !== undefined ? <MissingFactLines view={gate.missing} onOpen={onOpenFact} /> : null}
      </div>
      {ready ? <Sheet view={view} printed={printed} /> : null}
    </div>
  )
}
