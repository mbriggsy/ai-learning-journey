/**
 * src/ui/kit/Tray.tsx: the Action Items tray (plan 3.1; ref 2.8; `rc-analysis/action-items__cleanshot-2024-10-28-at-
 * 15-44-44-copy.png`): opened by the panel's handle, it grows the page downward on `--stone-100` with column groups side
 * by side (`TrayColumn`, each headed by the two plans' names over a thin rule), sections in semibold (`TraySection`),
 * and rows (`TrayRow`): the name (cut with an ellipsis), the control (a slider and a box, or a picker), and the
 * compared plan's value as plain text at the right. Its footer (the screen's own node: Reset, Edit and `TrayRefresh`)
 * sits at the right.
 *
 * The footer stays in view while the tray is open (the register's *Stress Test's whole-file review leftovers…*, item
 * (i)'s (3); measured 2026-12-10 on `health`: at 1440×731 the tray stood 919 px tall and Edit and Refresh opened 168 px
 * under the window, and on a 390×844 phone 1,085 px under the sheet's fold, while the page's own words send the reader
 * to "Action items → Edit"). On a wide window it holds to the window's bottom edge for as long as the tray runs past it
 * (`sticky`, so the panel clips with `overflow: clip`, which makes no scroll box); in the phone's sheet it is the
 * sheet's foot, outside the rows' scroll.
 *
 * A Refresh that ran lands on the page's answer (`TrayRefresh`; the same entry's (2); insight 206: land on the result,
 * never on the control): the page goes to its top with focus on its heading, as an arrival does, and on the phone the
 * sheet shuts first, since it covers the whole page and the run it asked for draws behind it.
 *
 * The changed value's mark lives on the control (`MoneyInput`/`Select` `changed`: blue-ink words on a pale blue box,
 * medium weight and a 2 px left bar), and the compared value beside it is a second cue that needs no colour. A row
 * added only in this what-if gets a green dot with a "+" in it AND words a screen reader reads (`added`).
 *
 * On the phone the tray is a full-height bottom sheet instead (ref 2.21), on Base UI's Dialog: the same content under a
 * header with its name and an X. Motion: on a wide window the tray opens by Base UI's Collapsible height transition
 * (300 ms on the drawer curve); the sheet slides up; both are instant (the tray) or a fade (the sheet) under reduced
 * motion.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Collapsible } from '@base-ui/react/collapsible'
import { Dialog } from '@base-ui/react/dialog'
import { Plus, X } from 'lucide-react'
import { Button, type ButtonVariant } from './Button'
import { cn } from './cn'
import { useWide } from './useWide'

export interface TrayProps {
  /** The id the panel's handle names in `aria-controls`. */
  readonly id: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  /** The sheet's title on the phone (the handle's words). */
  readonly title: string
  /** The phone sheet's X. */
  readonly closeLabel: string
  readonly children: ReactNode
  readonly footer?: ReactNode
}

/** What a Refresh that ran does to the view: set by the `Tray` around its footer, read by `TrayRefresh`. */
const AfterRefresh = createContext<(() => void) | null>(null)

/** The heading of the page a tray belongs to (its handle's own frame). */
function pageHeading(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`)?.closest('.rc-root')?.querySelector<HTMLElement>('h1') ?? null
}

function pageToTop(): void {
  if (typeof window.scrollTo === 'function' && !navigator.userAgent.includes('jsdom')) window.scrollTo({ top: 0, behavior: 'instant' })
}

export function Tray({ id, open, onOpenChange, title, closeLabel, children, footer }: TrayProps) {
  const wide = useWide()
  // The sheet was shut by a Refresh: focus goes to the page's heading, not back to the handle under the page's foot.
  // It stands until the tray is open again: Base UI asks where focus goes only when the sheet has left the page, after
  // it reports the close complete. Every other close passes no `finalFocus` at all: a function there counts as an
  // explicit ask, and Base UI then pulls focus back even when it has already moved somewhere outside the sheet.
  const [landing, setLanding] = useState(false)
  if (open && landing) setLanding(false)
  const rows = <div className="flex flex-col gap-8 laptop:grid laptop:grid-cols-2 laptop:gap-8">{children}</div>
  if (wide) {
    const land = (): void => {
      pageHeading(id)?.focus({ preventScroll: true })
      pageToTop()
    }
    return (
      <Collapsible.Root open={open} onOpenChange={onOpenChange}>
        <Collapsible.Panel
          id={id}
          data-tray=""
          className={cn(
            // `clip`, never `hidden`: a hidden overflow makes the panel a scroll box, and the footer would hold to it.
            'h-(--collapsible-panel-height) overflow-clip bg-stone-100',
            'transition-[height] duration-300 ease-drawer data-ending-style:duration-200',
            'data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none',
          )}
        >
          <div className={cn('px-8 pt-8 laptop:px-10', footer === undefined ? 'pb-8' : '-mb-16')}>{rows}</div>
          {footer !== undefined ? (
            <AfterRefresh.Provider value={land}>
              <WideFoot>{footer}</WideFoot>
            </AfterRefresh.Provider>
          ) : null}
        </Collapsible.Panel>
      </Collapsible.Root>
    )
  }
  const shutAndLand = (): void => {
    setLanding(true)
    onOpenChange(false)
    pageToTop()
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      onOpenChangeComplete={(o) => {
        // Again once the sheet has gone: the modal's scroll lock notes where the page stood when it opened, and can put
        // that back as it lets go.
        if (!o && landing) pageToTop()
      }}
    >
      <Dialog.Portal className="rc-root">
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-stone-900/35 transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <Dialog.Popup
          id={id}
          data-tray=""
          {...(landing ? { finalFocus: () => pageHeading(id) ?? true } : {})}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex h-dvh flex-col bg-stone-100 outline-none',
            'transition-[translate,opacity] duration-300 ease-drawer data-ending-style:duration-200',
            'motion-safe:data-starting-style:translate-y-full motion-safe:data-ending-style:translate-y-full',
            'motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0',
          )}
        >
          <header className="flex min-h-14 shrink-0 items-center gap-3 border-b border-stone-300 bg-stone-200 py-2 pr-2 pl-4">
            <Dialog.Title className="min-w-0 flex-1 break-words text-body font-semibold tracking-nav text-stone-900 uppercase">
              {title}
            </Dialog.Title>
            <Dialog.Close aria-label={closeLabel} className="flex size-10 cursor-pointer items-center justify-center rounded-control text-stone-900">
              <X size={20} strokeWidth={1.5} aria-hidden="true" />
            </Dialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">{rows}</div>
          {footer !== undefined ? (
            // The sheet's foot, outside the rows' scroll. Its own words can run long (why Apply is shut, a refusal), so
            // it never takes more than two fifths of the sheet: past that it scrolls and the rows keep their room.
            <div className="max-h-[40dvh] shrink-0 overflow-y-auto border-t border-stone-300 bg-stone-100 px-4 py-3" data-tray-foot="">
              <AfterRefresh.Provider value={shutAndLand}>{footer}</AfterRefresh.Provider>
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * The wide tray's footer: it holds to the window's bottom edge while the tray runs past it. A control the keyboard
 * reaches under it would be hidden by it (the browser counts a control inside the window as in view), so for as long as
 * the footer stands the document's scroll padding is the footer's own height: a focus move or a scroll-into-view then
 * brings its target clear of it.
 */
function WideFoot({ children }: { readonly children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el === null || typeof ResizeObserver !== 'function') return
    const root = document.documentElement
    const set = (): void => {
      root.style.scrollPaddingBottom = `${Math.ceil(el.getBoundingClientRect().height) + TRAY_VIEW_GAP}px`
    }
    const seen = new ResizeObserver(set)
    seen.observe(el)
    set()
    return () => {
      seen.disconnect()
      root.style.scrollPaddingBottom = ''
    }
  }, [])
  return (
    // The margin is the footer's reach: a sticky box keeps its own margin inside its container, so the footer never
    // rises nearer the tray's top than these 96 px (the rows give 64 of them back, so 32 stand between the two at rest).
    // With 32, Probability at his window, its page at the top and its tray open, showed a sliver of the buttons at the
    // window's bottom edge while a run was in flight. Above the rows' own layers (`z-10`): a focused slider's thumb
    // carries Base UI's `z-index: 1`, and with none here it drew over the footer and took a press meant for a button.
    <div ref={ref} className="sticky bottom-0 z-10 mt-24 border-t border-stone-300 bg-stone-100 px-8 py-4 laptop:px-10" data-tray-foot="">
      {children}
    </div>
  )
}

export interface TrayRefreshProps {
  /** Runs the refresh. Return `false` when the press was stopped at something the reader must mend in the tray (a box
   *  holding text it could not read): they then stay there, where the reason is said. */
  readonly onRefresh: () => boolean | void
  readonly variant?: ButtonVariant
  readonly children: ReactNode
}

/** The tray's Refresh. A press that ran lands on the page's answer: see the file's header. */
export function TrayRefresh({ onRefresh, variant = 'primary', children }: TrayRefreshProps) {
  const after = useContext(AfterRefresh)
  return (
    <Button
      variant={variant}
      data-tray-refresh=""
      onClick={() => {
        if (onRefresh() !== false) after?.()
      }}
    >
      {children}
    </Button>
  )
}

/** The room kept above the handle, and under a tray that fits the window whole. */
const TRAY_VIEW_GAP = 8

/**
 * Bring a tray the handle has just opened into view (the register's *Stress Test's 2026-12-09 Caddie leftovers…* (c)):
 * a page holds one frame down to its handle, so the tray opened wholly below the window and the press looked dead (on
 * `health` at 1440×731, 19 px of an 883 px tray). The DOCUMENT scrolls down just far enough to show the whole tray, and
 * never so far that the handle leaves the top of the window: a tray taller than the window lands with the handle at
 * the top and its first lines under it. It follows the panel's own height as it opens (one position per frame, so the
 * page rises on the tray's curve; one jump under reduced motion), never scrolls up, and stops for good the moment
 * anything else moves the page (the reader's wheel, a focus ask's own scroll). The phone's sheet covers the window and
 * needs none. It notes where the page stood at the press, for {@link returnFromTray}.
 */
export function bringTrayIntoView(id: string): void {
  if (typeof window.scrollTo !== 'function' || typeof requestAnimationFrame !== 'function' || navigator.userAgent.includes('jsdom')) return
  pressedAt.set(id, window.scrollY)
  let waited = 0
  let followed = 0
  let last: number | null = null
  const step = (): void => {
    const panel = document.getElementById(id)
    const handle = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`)
    // The panel mounts on open, a frame or two after the press (and holds nothing to measure until it does).
    if (panel === null || handle === null || panel.scrollHeight === 0) {
      if (++waited < 30) requestAnimationFrame(step)
      return
    }
    if (getComputedStyle(panel).position === 'fixed') return
    if (last !== null && Math.abs(window.scrollY - last) > 1) return
    const handleTop = handle.getBoundingClientRect().top + window.scrollY
    const trayBottom = panel.getBoundingClientRect().top + window.scrollY + panel.scrollHeight
    const want = Math.min(handleTop - TRAY_VIEW_GAP, trayBottom + TRAY_VIEW_GAP - window.innerHeight)
    if (want <= window.scrollY + 0.5) return
    // The page is only as tall as the panel has opened so far.
    const reach = document.documentElement.scrollHeight - window.innerHeight
    if (reach > window.scrollY) window.scrollTo({ top: Math.min(want, reach), behavior: 'instant' })
    last = window.scrollY
    if (++followed < 90) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

/** Where the page stood when each tray's handle was pressed open (by tray id). */
const pressedAt = new Map<string, number>()

/**
 * The handle pressed shut: once the tray has gone, the page returns to where the opening press found it. The shortening
 * page brings the window most of the way by itself, but a page a little taller than the window (Stress Test stands 41 px
 * past his) was left that far down, its title cut, a frame the reader never chose. It only ever moves up, and only
 * after a press that {@link bringTrayIntoView} moved the page for.
 */
export function returnFromTray(id: string): void {
  const start = pressedAt.get(id)
  pressedAt.delete(id)
  if (start === undefined || typeof window.scrollTo !== 'function' || typeof requestAnimationFrame !== 'function') return
  let frames = 0
  const step = (): void => {
    const panel = document.getElementById(id)
    // Gone, or shut: the panel unmounts when its closing transition ends.
    if (panel === null || panel.clientHeight === 0) {
      if (window.scrollY > start) window.scrollTo({ top: start, behavior: 'instant' })
      return
    }
    if (getComputedStyle(panel).position === 'fixed') return
    if (++frames < 60) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export interface TrayColumnProps {
  /** The edited side's name ("This what-if") and the compared side's ("Your plan"). */
  readonly editedLabel: string
  readonly comparedLabel: string
  readonly children: ReactNode
}

/** The compared side's name, for the rows under it: a screen reader reads each compared figure with the plan it is. */
const ComparedName = createContext<string | null>(null)

/** One column group: the two plans' names over a thin rule, then its sections. Rows line up on a shared grid. Below
 *  `wide` the compared column is capped (`fit-content(10rem)`: its widest value wraps there), so the control column
 *  keeps the room a select needs (`min-w-40`): grown to one long value (a Roth plan's words, ~313 px on a 390 px phone)
 *  it left the controls 21 px, and every control in the sheet ran under the compared cell's box, which took the tap.
 *  From `wide` no column is sized below what it holds: the names' column is never narrower than its longest word
 *  (`min-content`; on a fixed 6rem floor it broke "Withdrawal" and "conversions" inside the word at 1088 px, where the
 *  two column groups first sit side by side), and the control column never narrower than its widest control (the row's
 *  control cell); the compared column, whose words wrap, gives up the room. */
export function TrayColumn({ editedLabel, comparedLabel, children }: TrayColumnProps) {
  return (
    <ComparedName.Provider value={comparedLabel}>
      <div className="grid grid-cols-[minmax(0,1fr)_fit-content(10rem)] content-start gap-x-6 wide:grid-cols-[minmax(min-content,1fr)_auto_minmax(5rem,11rem)] wide:gap-x-4">
        <div className="col-span-full grid grid-cols-subgrid border-b border-stone-300 pb-3 text-body text-stone-900">
          <span aria-hidden="true" className="hidden wide:block" />
          <span className="text-center">{editedLabel}</span>
          <span className="text-right">{comparedLabel}</span>
        </div>
        {children}
      </div>
    </ComparedName.Provider>
  )
}

export function TraySection({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="col-span-full grid grid-cols-subgrid border-b border-stone-300 py-4">
      <h3 className="col-span-full pb-2 text-body font-semibold text-stone-900">{title}</h3>
      {children}
    </section>
  )
}

export interface TrayRowProps {
  /** The row's name (a link, on a row added only in this what-if). */
  readonly label: ReactNode
  /** The edited side's control: a slider and a box, or a picker. */
  readonly control: ReactNode
  /** The compared plan's value, as plain text. */
  readonly compared: ReactNode
  /** Set on a row added only in this what-if: the words a screen reader reads for its green "+" dot. */
  readonly added?: string
  /** A sub-row (indented a step further). */
  readonly indent?: boolean
  /** The row's id and its group, stamped as `data-tray-row` and `data-tray-group` (a screen's hooks for focus and
   *  tests). */
  readonly rowId?: string
  readonly group?: string
  /** Lines under the row, at the full width of its control and compared value. */
  readonly notes?: ReactNode
  /** The row's own way back to the compared plan's value, drawn under that value (a pulled row's undo), so the control
   *  cell keeps its width for the controls. */
  readonly back?: ReactNode
}

export function TrayRow({ label, control, compared, added, indent = false, rowId, group, notes, back }: TrayRowProps) {
  // The column's head names the compared plan for the eye; a screen reader, reading row by row, hears it before the figure.
  const comparedName = useContext(ComparedName)
  const value =
    comparedName !== null && compared !== '' && compared !== null && compared !== undefined ? (
      <>
        <span className="sr-only">{comparedName} </span>
        {compared}
      </>
    ) : (
      compared
    )
  return (
    <div className="col-span-full grid min-h-11 grid-cols-subgrid items-center gap-y-1 py-1.5" data-tray-row={rowId} data-tray-group={group}>
      <span className={cn('col-span-full flex min-w-0 items-center gap-2 text-body text-stone-900 wide:col-span-1', indent ? 'pl-4 wide:pl-8' : 'pl-0 wide:pl-4')}>
        {added !== undefined ? (
          <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-green text-stone-900">
            <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
            <span className="sr-only">{added}</span>
          </span>
        ) : null}
        {/* Wraps, never truncates: a cut label hides content (the content-over-looks law). */}
        <span className="min-w-0 break-words">{label}</span>
      </span>
      {/* From `wide` the control column is never narrower than its widest control (a picker's 160 px floor): with
          `min-w-0` it shrank to 134 px at 1088 px and every picker ran past it into the compared column. */}
      <div className="flex min-w-0 flex-wrap items-center gap-3 wide:min-w-auto">{control}</div>
      {back === undefined ? (
        <span className="text-right text-body text-stone-900 tabular-nums">{value}</span>
      ) : (
        <span className="flex flex-col items-end text-right text-body text-stone-900 tabular-nums">
          {value}
          {back}
        </span>
      )}
      {notes !== undefined ? <div className={cn('col-span-full flex flex-col gap-1 text-label text-stone-600', indent ? 'pl-4 wide:pl-8' : 'wide:pl-4')}>{notes}</div> : null}
    </div>
  )
}
