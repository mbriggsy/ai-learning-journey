/**
 * src/ui/kit/DataTable.tsx: the year-by-year table every Cash Flows view is (plan 3.1; ref 2.0 "Tables";
 * `rc-cashflow-tax/help-retirement-cash-flows-summary-tab-cash-flows-51.png`), on TanStack Table v9: a 2 px plum rule
 * across the top, group-header rows on `--stone-250` over their columns (groups may nest: RightCapital's Cash inflows
 * band over its Income inflows group), the column-header row on `--stone-200` with labels that wrap between words,
 * numbers right-aligned with thousands separators and no `$`, negatives in parentheses (`tableNumber`, or the screen's
 * own words), a very faint zebra, the leading Year and Age columns sticky, a header that drills in drawn underlined (a
 * button; a column or a group can drill), and the download button above at the right.
 *
 * On the phone (and wherever the columns outgrow the panel) the table scrolls sideways inside its own frame, the lead
 * columns staying put, and the page never does (ref 2.21). The frame is a focusable named region, so a keyboard
 * reader can scroll it; the table is named by the heading above it (`labelledBy`), never a `<caption>`, which scrolls
 * with the table and is cut at the frame's edge (landmines, UI and product).
 *
 * Pinned columns (`pin`): from the laptop tier up, a wide table's totals stay at the frame's right edge while the columns
 * between scroll under them, so the figures a year adds up to never need a scroll. Such a table is set tighter.
 *
 * Whole columns (`moreColumns`): where the table outgrows its frame those words say so over it, and the columns in view are
 * widened by the space left over (`fitWholeColumns`), so it opens on whole columns and never on half a header. Its Year
 * and Age are narrower and its cells tighter on the phone, where nothing is held at the right.
 *
 * Held column names (`holdHead`): from the laptop tier up the frame is no taller than the window and scrolls down inside
 * itself, its header rows held at its top. A frame that scrolls sideways is the scroll box for both ways, so a header can
 * hold to the frame alone, never to the window. The browser pages by the whole frame, years under the
 * held names included, so Page Down and Page Up are the frame's own (`pageUnderHead`). Never a scroll padding for it: Tab
 * into a held header then pulled the years back. Every control of the table sits in the header, so it covers no focus; a
 * body cell that ever takes focus needs its own scroll margin.
 *
 * Row headers: a column marked `rowHeader` is each row's `th scope="row"`, so every cell is tied to its year (or, in a
 * row group, to the run it belongs to). `rowGroup` draws each run of rows sharing a key in its own `<tbody>`, and a
 * `spanGroup` column once per group (`th scope="rowgroup"`, spanning its rows): U15's paired form, a year over two runs.
 *
 * Busy (rows from before the latest change, kept while the new ones are worked out): `aria-busy`, the rows dimmed, and
 * a dashed rule down the frame's left edge, so the state never rests on the dimming alone. The rule's width is held in
 * every state (transparent when idle), so going busy moves nothing.
 */
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createColumnHelper, tableFeatures, useTable, type ColumnDef, type RowData } from '@tanstack/react-table'
import { Download } from 'lucide-react'
import { Button } from './Button'
import { cn } from './cn'
import { tableNumber } from './format'

export interface DataColumn<Row> {
  readonly id: string
  readonly header: string
  readonly value: (row: Row) => number | string
  /** Lines under the value below the laptop tier only: another column's figure, where that column is a swipe away. */
  readonly under?: (row: Row) => readonly string[] | undefined
  /** Right-aligned and printed through the table's number format. */
  readonly numeric?: boolean
  /** A leading column (Year, Age): sticky at the left while the rest scrolls. At most two, first in the list. */
  readonly lead?: boolean
  /** Held at the frame's right edge from the laptop tier up. At most two, side by side; other columns may follow them. */
  readonly pin?: boolean
  /** The row's header cell (`th scope="row"`). */
  readonly rowHeader?: boolean
  /** Drawn once per row group, spanning its rows (`th scope="rowgroup"`). Needs `rowGroup`. */
  readonly spanGroup?: boolean
  /** The header drills in (ref 2.0: underlined headers are clickable). */
  readonly onDrill?: () => void
  /** A header far longer than the column's figures: it wraps inside a held measure, so the column takes no more width than
   *  it needs (an unheld one takes its whole one-line width wherever the frame has the room). */
  readonly wrapHeader?: boolean
}

export interface DataColumnGroup<Row> {
  readonly id: string
  readonly header: string
  readonly columns: readonly DataTableColumn<Row>[]
  /** The group's header drills in (RightCapital's underlined Income Inflows over its columns). */
  readonly onDrill?: () => void
}

export type DataTableColumn<Row> = DataColumn<Row> | DataColumnGroup<Row>

export interface DataTableProps<Row> {
  /** The id of the heading that names the table (it sits above the frame, never inside it). */
  readonly labelledBy: string
  readonly columns: readonly DataTableColumn<Row>[]
  readonly rows: readonly Row[]
  readonly rowKey: (row: Row) => string
  /** Rows sharing a key are one group, drawn in their own `<tbody>`. */
  readonly rowGroup?: (row: Row) => string
  /** A numeric cell's text; the kit's whole-dollar, parenthesised-negative format by default. */
  readonly formatNumber?: (n: number) => string
  /** The download button above the table (ref 2.0), its words and its handler. */
  readonly download?: { readonly label: string; readonly onDownload: () => void }
  /** Rows from before the latest change, kept on screen while the new ones are worked out. */
  readonly busy?: boolean
  /** Said over the table where it outgrows its frame; with it the table opens on whole columns. */
  readonly moreColumns?: string
  /** From the laptop tier up: the frame no taller than the window, the header rows held at its top. */
  readonly holdHead?: boolean
  readonly className?: string
}

const features = tableFeatures({})

const isGroup = <Row,>(c: DataTableColumn<Row>): c is DataColumnGroup<Row> => 'columns' in c

/** The first two lead columns' widths and sticky offsets: 5rem each, and in a narrow frame only as wide as a year and two
 *  ages, so the figures get the room. `snug` is a table that opens on whole columns ({@link DataTableProps.moreColumns}): below
 *  the laptop tier 3.5rem for the year, so the first figure beside them is whole. */
const LEAD_PLACE = {
  plain: ['left-0 w-15 min-w-15 @[28rem]:w-20 @[28rem]:min-w-20', 'left-15 w-16 min-w-16 @[28rem]:left-20 @[28rem]:w-20 @[28rem]:min-w-20'],
  snug: ['w-14 min-w-14 left-0 laptop:w-20 laptop:min-w-20', 'w-16 min-w-16 left-14 laptop:left-20 laptop:w-20 laptop:min-w-20'],
} as const

/** A cell's side padding on every other table: tighter in a narrow frame. */
const CELL_PAD = 'px-2 @[28rem]:px-3'

/** A group's name, by how many lead columns are held: it sticks just right of them (and short of the frame's right edge)
 *  while any of its group is in view, and it wraps to the part of the frame the leads leave, so a group scrolled under
 *  the held Year and Age still names its columns (U13's phone look: "Alex's IRA inherited in 2021" read "A inherited
 *  in 2021" under them, its three figures named by nothing). On a snug phone a name is no wider than about half of the
 *  narrowest named group, so it still clears the leads with its group half under them. Inside the cell's own padding; `100cqw` is the frame. */
const GROUP_NAME_HELD = {
  plain: [
    'left-2 max-w-[calc(100cqw_-_1rem)] @[28rem]:left-3 @[28rem]:max-w-[calc(100cqw_-_1.5rem)]',
    'left-17 max-w-[calc(100cqw_-_4.75rem)] @[28rem]:left-[5.75rem] @[28rem]:max-w-[calc(100cqw_-_6.5rem)]',
    'left-33 max-w-[calc(100cqw_-_8.75rem)] @[28rem]:left-[10.75rem] @[28rem]:max-w-[calc(100cqw_-_11.5rem)]',
  ],
  snug: [
    'left-3 max-w-[calc(100cqw_-_1.5rem)]',
    'left-[4.25rem] max-w-[calc(100cqw_-_5rem)] laptop:left-[5.75rem] laptop:max-w-[calc(100cqw_-_6.5rem)]',
    'left-[8.25rem] max-w-24 laptop:left-[10.75rem] laptop:max-w-[calc(100cqw_-_11.5rem)]',
  ],
} as const

/** The pinned columns' right offsets, last first (each is 6.5rem wide: a seven-digit figure and its "~"). */
const PIN_OFFSET = ['laptop:right-0', 'laptop:right-26'] as const
/** Where a group's name stops short of the pinned columns, by how many there are. Both conditions, so it wins over the frame's own `right-3`. */
const GROUP_NAME_PINNED = ['', '@[28rem]:laptop:right-[7.25rem]', '@[28rem]:laptop:right-[13.75rem]'] as const

/** Widen the columns in view so a whole number of them fills the space the held ones leave: the table opens on whole
 *  columns. `outgrows`: the table is wider than its frame. `pinned`: its pinned columns are held (the laptop tier); below
 *  it they are columns like any other. */
function fitWholeColumns(frame: HTMLElement): { readonly outgrows: boolean; readonly pinned: boolean } {
  const heads = [...frame.querySelectorAll<HTMLElement>('thead th[data-col]')]
  for (const th of heads) th.style.removeProperty('min-width')
  if (frame.scrollWidth <= frame.clientWidth) return { outgrows: false, pinned: false }
  const width = (th: HTMLElement) => th.getBoundingClientRect().width
  const isHeld = (th: HTMLElement) => th.dataset.held !== undefined && getComputedStyle(th).position === 'sticky'
  const held = heads.filter(isHeld)
  const room = frame.clientWidth - held.reduce((s, th) => s + width(th), 0)
  const whole: { readonly th: HTMLElement; readonly w: number }[] = []
  let used = 0
  for (const th of heads) {
    if (held.includes(th)) continue
    const w = width(th)
    if (used + w > room) break
    used += w
    whole.push({ th, w })
  }
  const extra = whole.length === 0 ? 0 : (room - used) / whole.length
  for (const { th, w } of whole) th.style.setProperty('min-width', `${w + extra}px`)
  return { outgrows: true, pinned: held.some((th) => th.dataset.held === 'end') }
}

/** Page Down and Page Up under a held header: on by the years that show below it, one kept for the eye. True where it moved;
 *  at either end the key is the page's. */
function pageUnderHead(frame: HTMLElement, key: string): boolean {
  const head = frame.querySelector('thead')
  if (head === null || (key !== 'PageDown' && key !== 'PageUp') || getComputedStyle(head).position !== 'sticky') return false
  const row = frame.querySelector('tbody tr')?.getBoundingClientRect().height ?? 0
  const from = frame.scrollTop
  frame.scrollTop = from + (key === 'PageDown' ? 1 : -1) * Math.max(row, frame.clientHeight - head.offsetHeight - row)
  return frame.scrollTop !== from
}

const DRILL_CLASSES = 'cursor-pointer underline underline-offset-4 hover:text-stone-900'

/** The white gutters between header groups, drawn inside each cell (inset shadows), never as side borders: a collapsed
 *  table's side border runs up through the 2 px plum top rule and cut a white gap in it where each band began. */
const BAND_GUTTERS = 'shadow-[inset_2px_0_0_var(--color-bg),inset_-2px_0_0_var(--color-bg)]'

export function DataTable<Row extends RowData>({
  labelledBy,
  columns,
  rows,
  rowKey,
  rowGroup,
  formatNumber = tableNumber,
  download,
  busy = false,
  moreColumns,
  holdHead = false,
  className,
}: DataTableProps<Row>) {
  const { defs, specs, groups } = useMemo(() => {
    const helper = createColumnHelper<typeof features, Row>()
    const specs = new Map<string, DataColumn<Row>>()
    const groups = new Map<string, DataColumnGroup<Row>>()
    const build = (c: DataTableColumn<Row>): ColumnDef<typeof features, Row, unknown> => {
      if (isGroup(c)) {
        groups.set(c.id, c)
        return helper.group({ id: c.id, header: c.header, columns: c.columns.map(build) }) as ColumnDef<typeof features, Row, unknown>
      }
      specs.set(c.id, c)
      return helper.accessor((row: Row) => c.value(row), { id: c.id, header: c.header }) as ColumnDef<typeof features, Row, unknown>
    }
    const defs = columns.map(build)
    return { defs, specs, groups }
  }, [columns])

  const data = useMemo(() => [...rows], [rows])
  const table = useTable({ features, columns: defs, data, getRowId: (row: Row) => rowKey(row) })

  const leaves = useMemo(() => [...specs.values()], [specs])
  const leadIndex = (id: string): number => {
    let i = 0
    for (const spec of leaves) {
      if (!spec.lead) break
      if (spec.id === id) return i
      i += 1
    }
    return -1
  }
  const pins = leaves.filter((s) => s.pin)
  // A table whose page can say it has more columns opens on whole ones, with tighter leads on the phone.
  const whole = moreColumns !== undefined
  const fit = whole ? 'snug' : 'plain'
  const leadCount = Math.min(LEAD_PLACE[fit].length, leaves.filter((s) => s.lead).length)
  /** `edge`: a line down the last held column's right side on the phone, so a figure half under it never reads as part of the
   *  age beside it. */
  const leadClasses = (id: string, edge = false): string | false => {
    const i = leadIndex(id)
    return (
      i >= 0 &&
      i < LEAD_PLACE[fit].length &&
      cn('sticky z-[1]', LEAD_PLACE[fit][i], edge && outgrows && i === leadCount - 1 && 'shadow-[inset_-1px_0_0_var(--color-stone-600)] laptop:shadow-none')
    )
  }
  const pinClasses = (id: string, edge = false): string | false => {
    const i = [...pins].reverse().findIndex((s) => s.id === id)
    return (
      i >= 0 &&
      i < PIN_OFFSET.length &&
      cn('laptop:sticky laptop:z-[1] laptop:w-26 laptop:min-w-26', PIN_OFFSET[i], edge && pinsHeld && i === pins.length - 1 && 'laptop:shadow-[inset_1px_0_0_var(--color-stone-600)]')
    )
  }
  /** A band's header cells. Where columns are held over a scrolling table, the band breaks at each of them: a held column
   *  keeps its own band's name over it, never the band that scrolls past. What follows a held column shows only beside it,
   *  so its piece carries the name for a screen reader alone. */
  const bandPieces = (ids: readonly string[]): { readonly span: number; readonly pin?: string; readonly named: boolean }[] => {
    if (!pinsHeld) return [{ span: ids.length, named: true }]
    const out: { span: number; pin?: string; named: boolean }[] = []
    for (const id of ids) {
      const last = out.at(-1)
      if (pins.some((p) => p.id === id)) out.push({ span: 1, pin: id, named: true })
      else if (last !== undefined && last.pin === undefined) last.span++
      else out.push({ span: 1, named: last === undefined })
    }
    return out
  }
  const pad = !whole ? CELL_PAD : pins.length > 0 ? 'px-2' : 'px-2 laptop:px-3'

  // Whether the table outgrows its frame, read off the laid-out table: on each new set of figures and each new width.
  const frameRef = useRef<HTMLDivElement>(null)
  const scrolled = useRef(0)
  const [outgrows, setOutgrows] = useState(false)
  const [pinsHeld, setPinsHeld] = useState(false)
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (frame === null || !whole) {
      setOutgrows(false)
      setPinsHeld(false)
      return
    }
    const read = () => {
      const now = fitWholeColumns(frame)
      setOutgrows(now.outgrows)
      setPinsHeld(now.pinned)
      // New rows, and the widths coming off to be read, shrink the table for a moment, which pulls the scroll back: it goes
      // back to where the reader left it (a scroll event comes after this, so `scrolled` still says where).
      if (frame.scrollLeft !== scrolled.current) frame.scrollLeft = scrolled.current
    }
    read()
    if (typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(read)
    seen.observe(frame)
    return () => seen.disconnect()
  }, [whole, columns, rows])

  const headerGroups = table.getHeaderGroups()
  const lastRow = headerGroups.length - 1

  // The body's row groups: each run of rows sharing a key (or each row alone).
  const bodies = useMemo(() => {
    const out: { key: string; rows: Row[] }[] = []
    for (const row of rows) {
      const key = rowGroup === undefined ? rowKey(row) : rowGroup(row)
      const last = out[out.length - 1]
      if (rowGroup !== undefined && last !== undefined && last.key === key) last.rows.push(row)
      else out.push({ key, rows: [row] })
    }
    return out
  }, [rows, rowGroup, rowKey])

  const cellText = (spec: DataColumn<Row>, row: Row): string => {
    const v = spec.value(row)
    return typeof v === 'number' && spec.numeric ? formatNumber(v) : String(v)
  }

  const bodyRow = (row: Row, first: boolean, span: number, zebra: string) => (
    <tr key={rowKey(row)} data-row-key={rowKey(row)} className={zebra}>
      {leaves.map((spec) => {
        if (spec.spanGroup && rowGroup !== undefined && !first) return null
        const classes = cn('bg-inherit py-1.5', pad, spec.numeric ? 'text-right' : 'text-left', leadClasses(spec.id, true), pinClasses(spec.id, true))
        const text = cellText(spec, row)
        if (spec.spanGroup && rowGroup !== undefined) {
          return (
            <th key={spec.id} scope="rowgroup" rowSpan={span} className={cn(classes, 'align-top font-regular whitespace-nowrap')}>
              {text}
            </th>
          )
        }
        if (spec.rowHeader) {
          return (
            <th key={spec.id} scope="row" className={cn(classes, 'font-regular', spec.lead ? 'whitespace-nowrap' : 'min-w-28')}>
              {/* A row header that is not a lead (a run's name) wraps between words inside a held measure. */}
              {spec.lead ? text : <span className="block max-w-48">{text}</span>}
            </th>
          )
        }
        return (
          <td key={spec.id} className={cn(classes, 'whitespace-nowrap')}>
            {text}
            {spec.under?.(row)?.map((line) => (
              <span key={line} className="block laptop:hidden" data-cell-under="">
                {line}
              </span>
            ))}
          </td>
        )
      })}
    </tr>
  )

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {download !== undefined ? (
        <div className="flex justify-end">
          <Button variant="secondary" icon={<Download size={18} strokeWidth={1.5} aria-hidden="true" />} onClick={download.onDownload}>
            {download.label}
          </Button>
        </div>
      ) : null}
      {moreColumns !== undefined && outgrows ? (
        <p className="text-label text-stone-600" data-table-more="">
          {moreColumns}
        </p>
      ) : null}
      <div
        ref={frameRef}
        onScroll={(e) => {
          scrolled.current = e.currentTarget.scrollLeft
        }}
        onKeyDown={(e) => {
          if (!holdHead || e.ctrlKey || e.altKey || e.metaKey) return
          // Space pages too, but on a header's own button it presses.
          const key = e.key === ' ' && e.target === e.currentTarget ? (e.shiftKey ? 'PageUp' : 'PageDown') : e.key
          if (pageUnderHead(e.currentTarget, key)) e.preventDefault()
        }}
        role="region"
        aria-labelledby={labelledBy}
        tabIndex={0}
        data-table-frame=""
        data-busy={busy || undefined}
        className={cn(
          '@container max-w-full overflow-x-auto border-l-2 border-dashed',
          busy ? 'border-l-stone-600' : 'border-l-transparent',
          // The plum rule sits on the frame here: on the table it would scroll away from over the held names.
          holdHead && 'border-t-2 border-t-plum [border-top-style:solid] laptop:max-h-[calc(100dvh_-_2rem)]',
        )}
      >
        <table
          aria-labelledby={labelledBy}
          aria-busy={busy || undefined}
          className={cn('w-full text-body text-stone-900 tabular-nums', !holdHead && 'border-t-2 border-plum')}
        >
          {/* Over the held cells of the rows that pass under it. */}
          <thead className={cn(holdHead && 'laptop:sticky laptop:top-0 laptop:z-[2]')}>
            {headerGroups.map((group, rowIndex) => (
              <tr key={group.id}>
                {group.headers.flatMap((header) => {
                  const id = header.column.id
                  const spec = specs.get(id)
                  const isLeafRow = rowIndex === lastRow
                  if (header.isPlaceholder || (!isLeafRow && spec !== undefined)) {
                    // Inside a group's band the blank carries the band's fill (no white hole under "Cash outflows"); a
                    // column under no group (Year, Age) stays white above its header, as RightCapital draws it.
                    const inBand = header.column.parent !== undefined
                    return (
                      <th
                        key={header.id}
                        colSpan={header.colSpan}
                        aria-hidden="true"
                        className={cn(inBand ? cn(BAND_GUTTERS, 'bg-stone-250') : 'bg-bg', leadClasses(id), pinClasses(id))}
                      />
                    )
                  }
                  if (spec === undefined) {
                    const g = groups.get(id)
                    return bandPieces(header.column.getLeafColumns().map((c) => c.id)).map((piece, i) => (
                      <th
                        key={`${header.id}-${i}`}
                        colSpan={piece.span}
                        scope="colgroup"
                        data-group={id}
                        className={cn(BAND_GUTTERS, 'bg-stone-250 py-2 text-center font-regular text-stone-900', pad, piece.pin !== undefined && pinClasses(piece.pin))}
                      >
                        <span className={cn('sticky right-2 inline-block @[28rem]:right-3', GROUP_NAME_HELD[fit][leadCount], pinsHeld && piece.pin === undefined && GROUP_NAME_PINNED[Math.min(2, pins.length)], !piece.named && 'sr-only')} data-group-name="">
                          {g?.onDrill !== undefined ? (
                            <button type="button" onClick={g.onDrill} className={DRILL_CLASSES}>
                              {g.header}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </span>
                      </th>
                    ))
                  }
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      data-col={spec.id}
                      data-held={spec.lead ? 'start' : spec.pin ? 'end' : undefined}
                      className={cn(
                        'bg-stone-200 py-2 align-bottom font-regular text-stone-600',
                        pad,
                        spec.numeric ? 'text-right' : 'text-left',
                        // A held width: the frame's spare room goes to the other columns.
                        spec.wrapHeader === true && '@[28rem]:w-40',
                        leadClasses(spec.id, true),
                        pinClasses(spec.id, true),
                      )}
                    >
                      {spec.onDrill !== undefined ? (
                        <button type="button" onClick={spec.onDrill} className={cn(DRILL_CLASSES, spec.numeric && 'text-right')}>
                          {spec.header}
                        </button>
                      ) : spec.wrapHeader === true ? (
                        <span className={cn('block max-w-34', spec.numeric && 'ml-auto')}>{spec.header}</span>
                      ) : (
                        spec.header
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          {rowGroup === undefined ? (
            <tbody className={cn(busy && 'opacity-60')}>
              {rows.map((row) => bodyRow(row, true, 1, 'odd:bg-bg even:bg-stone-50'))}
            </tbody>
          ) : (
            bodies.map((b, i) => (
              <Fragment key={b.key}>
                <tbody data-row-group={b.key} className={cn('border-t border-stone-300', busy && 'opacity-60')}>
                  {/* The group's fill sits on each row, never the tbody alone: a sticky lead cell's bg-inherit copies its
                      row's, and a row with no fill of its own let the scrolled figures show through the held year. */}
                  {b.rows.map((row, k) => bodyRow(row, k === 0, b.rows.length, i % 2 === 0 ? 'bg-bg' : 'bg-stone-50'))}
                </tbody>
              </Fragment>
            ))
          )}
        </table>
      </div>
    </div>
  )
}
