/**
 * src/ui/screens/settings/Settings.tsx: the gear's page (Act 6 · RC18; ref 2.20, `rc-shell/plansettings-02.png`), drawn
 * from `settingsView.ts` and deciding nothing. Folder tabs across the panel's top; under the tab's heading, a two-column
 * grid (one column on the phone) of rows: the setting's name, its value in a bordered box (RightCapital's dropdown, read
 * as a value here: a change is made where the setting lives), the plain lines under it, and the door to that place (under
 * the box where the view asks, `doorFirst`); rows the view groups (the spending style's three) share one cell, so they
 * read down one column at every width (U10's second read, A-L1). The
 * box takes the kit's read-only fill (`--stone-200`, ref 2.0's locked field), so it never reads as a field to type in.
 * A read-only tab draws the same rows with no door (the view carries none). Under the Methodology grid, beside the line
 * naming where the household's facts live, the guided re-walk ("Walk through everything again"), the old panel's door
 * into the walk-through, kept here while the walk exists: RC14 replaces the walk with the stepper.
 *
 * Fit decision (plan 4.0): a scrolling page of rows; its first frame holds the title, the intro and the first row.
 */
import { useState, type ReactNode, type Ref } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button, PageFrame } from '../../kit'
import { copy } from '../../copy'
import { lineText, type SettingsDoor, type SettingsLine, type SettingsRow, type SettingsTab, type SettingsView } from './settingsView'

export interface SettingsProps {
  readonly view: SettingsView
  readonly headingRef?: Ref<HTMLHeadingElement>
  readonly onTab: (tab: SettingsTab) => void
  /** A row's door: the shell opens the drawer over this page, the tray on Probability, or Tax Strategies. */
  readonly onDoor: (door: SettingsDoor) => void
  /** The guided re-walk, while the walk-through exists (RC14 replaces it with the stepper): absent on a read-only tab. */
  readonly onReview?: () => void
}

/** One plain line: a measured line (gap 9's U9, part B) in the page's quieter line style, the footnote's. */
function Line({ line }: { readonly line: SettingsLine }) {
  const measured = typeof line !== 'string'
  return (
    <p className={measured ? 'text-label text-stone-600' : 'text-body text-stone-600'} data-settings-line="" {...(measured ? { 'data-settings-measured': '' } : {})}>
      {lineText(line)}
    </p>
  )
}

/** A row folded under its name (gap 9's U9, part B): the app's one disclosure pattern, Tax Strategies' native <details>
 *  (Enter and Space toggle it; the page's focus ring is global). The name is the summary. A closed row's note ("open this
 *  if…") hides while the row is open (U10's walk, A-L2: open, it sat under the opened lines and asked to open what was
 *  open). The open state is tracked from the element's own toggle, and the summary carries it as `aria-expanded` too
 *  (A-O3: a screen reader hears "expanded" or "collapsed" with the name). The name inside it is an h3 (U11's A8). */
function FoldRow({ row, fold, lines, nameId }: { readonly row: SettingsRow; readonly fold: NonNullable<SettingsRow['fold']>; readonly lines: ReactNode; readonly nameId: string }) {
  const [open, setOpen] = useState(fold.open)
  return (
    <section className="flex min-w-0 flex-col gap-2" data-assumption-seat={row.seat} aria-labelledby={nameId}>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} data-settings-fold={open ? 'open' : 'closed'}>
        <summary id={nameId} aria-expanded={open} className="min-h-11 cursor-pointer py-2 text-intro font-regular text-stone-900" data-settings-summary="">
          {/* The name is a level-3 heading as every other row's is (U11's A8, design-law [7]): Chromium's tree keeps it a
              heading inside the summary, so moving by headings reaches the folded rows too. Inline, so the open marker
              stays on its line. */}
          <h3 className="inline">{row.name}</h3>
        </summary>
        <div className="flex flex-col gap-2 pt-2">{lines}</div>
      </details>
      {fold.note !== undefined && !open ? (
        <p className="text-body text-stone-600" data-settings-fold-note="">
          {fold.note}
        </p>
      ) : null}
    </section>
  )
}

function Row({ row, onDoor }: { readonly row: SettingsRow; readonly onDoor: (door: SettingsDoor) => void }) {
  const nameId = `settings-${row.seat}`
  // Keyed by place and text, as the values are: two lines can read alike, and a shared key left a stale copy behind on
  // each re-render while the page stays mounted under the Living drawer's Saves (U11 round 2, S1).
  const lines = row.lines.map((l, i) => <Line key={`${i}:${lineText(l)}`} line={l} />)
  if (row.fold !== undefined) return <FoldRow row={row} fold={row.fold} lines={lines} nameId={nameId} />
  const door =
    row.door !== undefined ? (
      <div>
        {/* A door names its card in full, and a long name wraps: on one line it ran the phone's page sideways. */}
        <Button variant="secondary" size="sm" className="h-auto min-h-8 py-1 text-left whitespace-normal" onClick={() => onDoor(row.door!)} data-settings-door={row.door.kind}>
          {row.door.label}
          <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
        </Button>
      </div>
    ) : null

  return (
    <section className="flex min-w-0 flex-col gap-2" data-assumption-seat={row.seat} aria-labelledby={nameId}>
      <h3 id={nameId} className="text-intro font-regular text-stone-900">
        {row.name}
      </h3>
      {row.values.length > 0 ? (
        <div className="flex flex-col gap-1 border border-stone-300 bg-stone-200 px-3 py-2.5 text-body text-stone-900" data-settings-value="">
          {/* Keyed by place and text: two values can read alike (two gifts with one name, amount and year). */}
          {row.values.map((v, i) => (
            <p key={`${i}:${v}`} className="tabular-nums">
              {v}
            </p>
          ))}
        </div>
      ) : null}
      {row.doorFirst === true ? door : null}
      {lines}
      {row.doorFirst === true ? null : door}
    </section>
  )
}

/** The grid's cells: a row of its own, or a block of consecutive rows sharing a `group`, kept in one cell so the block
 *  reads down ONE column at every width (U10's second read, A-L1). */
function cellsOf(rows: readonly SettingsRow[]): readonly (readonly SettingsRow[])[] {
  const cells: SettingsRow[][] = []
  for (const row of rows) {
    const last = cells[cells.length - 1]
    if (row.group !== undefined && last !== undefined && last[0]!.group === row.group) last.push(row)
    else cells.push([row])
  }
  return cells
}

export function Settings({ view, headingRef, onTab, onDoor, onReview }: SettingsProps) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="settings" data-settings-tab={view.tab}>
      <PageFrame
        title={view.title}
        headingRef={headingRef}
        intro={view.intro}
        tabs={{ label: view.tabsLabel, items: view.tabs, value: view.tab, onValueChange: onTab }}
      >
        <div className="flex flex-col gap-8">
          <h2 className="text-chart-title font-regular text-stone-900 wide:text-step-title">{view.heading}</h2>
          <div className="grid grid-cols-1 gap-x-16 gap-y-8 wide:grid-cols-2">
            {cellsOf(view.rows).map((cell) =>
              cell.length === 1 ? (
                <Row key={cell[0]!.seat} row={cell[0]!} onDoor={onDoor} />
              ) : (
                <div key={cell[0]!.seat} className="flex min-w-0 flex-col gap-y-8" data-settings-block={cell[0]!.group}>
                  {cell.map((row) => (
                    <Row key={row.seat} row={row} onDoor={onDoor} />
                  ))}
                </div>
              ),
            )}
          </div>
          {view.footnote !== undefined ? <p className="text-label text-stone-600">{view.footnote}</p> : null}
          {view.about !== undefined ? <p className="text-label text-stone-600">{view.about}</p> : null}
          {view.footnote !== undefined && onReview !== undefined ? (
            <div>
              <Button variant="secondary" size="sm" onClick={onReview} data-settings-rewalk="">
                {copy.assumptionRewalkCta}
              </Button>
            </div>
          ) : null}
        </div>
      </PageFrame>
    </div>
  )
}
