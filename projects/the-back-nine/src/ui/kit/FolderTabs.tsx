/**
 * src/ui/kit/FolderTabs.tsx: the folder tabs on the panel's top right edge, and the panel they open (plan 3.1; ref
 * 2.0 "The folder-tab panel"), on Base UI's Tabs (shadcn's Base UI `tabs`, restyled). Inactive tabs are filled
 * `--stone-200`; the active one is white with a border on three sides that opens into the panel below. The open edge,
 * the white fill and `aria-selected` carry which tab is open (never colour alone). On the phone the tabs are a strip
 * that scrolls sideways inside itself (ref 2.21). Past the phone tier, a note and tabs too wide for one line wrap the tabs
 * to a line of their own under the note, never squeezing them: the tabs start at the list's left and an auto margin, not
 * `justify-end`, puts them at the right, because end-justified tabs wider than their box overflow the START edge, which a
 * scroll box cannot reach (Analysis's first tab sat clipped under the provisional note at 900 to 1088 px; 2026-11-27).
 * While tabs lie past the strip's right edge, a fade and a chevron pinned there say it scrolls (U10's walk, A-L3), and while
 * tabs lie before its left edge, their twin pinned there says so (U10's fix round, section D: a strip scrolled to its last
 * tab cut "Comparisons" to "parisons" at the left with no cue). The open tab is always inside the strip: Base UI's list
 * brings it there when the strip is first drawn, and `useOpenTabInView` does when the open tab changes with no press on
 * it (Back, Forward or an address, on a strip already drawn: b9-101's walk showed the strip at its start with the open tab
 * off its right edge, so no tab read as open). A tab the arrow keys move focus to clears the cues too: the strip's scroll
 * padding is their width (`scroll-px-12`), which Base UI's own scroll on a key and the browser's focus scroll both read
 * (U11 round 1, D8: the tab landed flush under the end cue, its last 48 px and its focus ring's edge covered).
 *
 * The panel is the white box with the 1 px `--stone-300` edge, square corners, no shadow; its padding is 48 px (32 in
 * compact mode, 16 on the phone). Only the active tab's content is passed in, so one panel is drawn.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { Tabs } from '@base-ui/react/tabs'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from './cn'

export interface FolderTab<Id extends string> {
  readonly id: Id
  readonly label: string
}

export interface FolderTabsProps<Id extends string> {
  /** The tab list's name ("Analysis views"). */
  readonly label: string
  readonly items: readonly FolderTab<Id>[]
  readonly value: Id
  readonly onValueChange: (id: Id) => void
  /** The open tab's content (the panel's body). */
  readonly children: ReactNode
  /** A line under the tabs, left of them, on value screens ("Values in today's dollars, rounded"). */
  readonly note?: ReactNode
  readonly panelClassName?: string
}

/** The panel box alone, for a page with no folder tabs. */
export const PANEL_CLASSES =
  'relative border border-stone-300 bg-bg p-4 wide:p-8 laptop:p-panel compact:p-8'

/**
 * Whether the strip holds tabs past its right edge (U10's walk, A-L3: on the phone Settings' strip ended in a bare "T",
 * a tab cut with nothing saying the strip scrolls), and before its left edge (`less`: scrolled to its end, the first tab
 * still showing cut it at the left). Measured on the list itself, again on its scroll and on any resize.
 */
function useStripEdges(): { readonly ref: (el: HTMLDivElement | null) => void; readonly el: HTMLDivElement | null; readonly more: boolean; readonly less: boolean } {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [more, setMore] = useState(false)
  const [less, setLess] = useState(false)
  useEffect(() => {
    if (el === null) return
    const measure = () => {
      setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 1)
      setLess(el.scrollLeft > 1)
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(el)
    return () => {
      el.removeEventListener('scroll', measure)
      ro?.disconnect()
    }
  }, [el])
  return { ref: setEl, el, more, less }
}

/** The room a cue takes at a strip's edge (`w-12`), kept clear of the open tab so a cue never covers its label. */
const CUE_PX = 48

/**
 * Brings the open tab inside the strip, sideways only, whenever the open tab changes. Base UI's list does this itself
 * when the strip is first drawn (`scrollIntoViewIfNeeded` on its item map) and never again, so a tab opened with no press
 * on it, by Back, Forward or an address, stayed where the strip last stood. The strip's own `scrollLeft` is set (never
 * `scrollIntoView`, which can also move the page), and a tab that already shows whole is left where it is, so a strip
 * that fits, and a press on a tab in view, move nothing. `e2e/rc-screens.spec.ts` reads it on the phone, forward and back.
 */
function useOpenTabInView(el: HTMLDivElement | null, value: string): void {
  useEffect(() => {
    if (el === null) return
    let live = true
    const reveal = () => {
      if (!live) return
      const tab = el.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      if (tab === null) return
      const tabs = el.querySelectorAll('[role="tab"]')
      const left = tab.offsetLeft
      const right = left + tab.offsetWidth
      const lead = tab === tabs[0] ? 0 : CUE_PX
      const trail = tab === tabs[tabs.length - 1] ? 0 : CUE_PX
      if (left - lead < el.scrollLeft) el.scrollLeft = Math.max(0, left - lead)
      else if (right + trail > el.scrollLeft + el.clientWidth) el.scrollLeft = right + trail - el.clientWidth
    }
    reveal()
    // The tabs' widths settle when the page's face has loaded; a strip measured before that can leave the open tab cut.
    void document.fonts?.ready.then(reveal)
    return () => {
      live = false
    }
  }, [el, value])
}

export function FolderTabs<Id extends string>({ label, items, value, onValueChange, children, note, panelClassName }: FolderTabsProps<Id>) {
  const strip = useStripEdges()
  useOpenTabInView(strip.el, value)
  return (
    <Tabs.Root value={value} onValueChange={(next) => onValueChange(next as Id)} className="flex flex-col">
      <div className="flex flex-col items-stretch gap-2 wide:flex-row wide:flex-wrap wide:items-end wide:justify-between">
        {note !== undefined ? <p className="pb-2 text-label text-stone-600">{note}</p> : <span aria-hidden="true" />}
        <Tabs.List
          ref={strip.ref}
          aria-label={label}
          className="relative z-10 -mb-px flex max-w-full scroll-px-12 gap-1 overflow-x-auto overflow-y-hidden wide:ml-auto"
          data-folder-tabs-more={strip.more ? '' : undefined}
          data-folder-tabs-less={strip.less ? '' : undefined}
        >
          {/* The start edge's twin of the cue below: first in the list, pinned to the strip's left edge while tabs lie
              before it, taking no room (its margin cancels its width and the gap). */}
          {strip.less ? (
            <span
              aria-hidden="true"
              data-folder-tabs-cue="start"
              className="pointer-events-none sticky left-0 -mr-13 mb-px flex w-12 shrink-0 items-center justify-start self-stretch bg-linear-to-l from-transparent via-bg/90 to-bg text-stone-600"
            >
              <ChevronLeft size={18} strokeWidth={1.5} />
            </span>
          ) : null}
          {items.map((tab) => (
            <Tabs.Tab
              key={tab.id}
              value={tab.id}
              className={(state) =>
                cn(
                  'shrink-0 cursor-pointer border px-5 py-2.5 text-body whitespace-nowrap',
                  state.active
                    ? 'border-stone-300 border-b-bg bg-bg text-stone-900'
                    : 'border-transparent border-b-stone-300 bg-stone-200 text-stone-600 hover:text-stone-900',
                )
              }
            >
              {tab.label}
            </Tabs.Tab>
          ))}
          {/* The scroll cue (A-L3): while tabs lie past the strip's right edge, a fade and a chevron pinned to that edge say
              the strip goes on. It takes no room (its margin cancels its width and the gap) and no pointer, and leaves
              the tabs' bottom line showing; a screen reader reaches every tab by the list, so it is hidden from it. */}
          {strip.more ? (
            <span
              aria-hidden="true"
              data-folder-tabs-cue="end"
              className="pointer-events-none sticky right-0 -ml-13 mb-px flex w-12 shrink-0 items-center justify-end self-stretch bg-linear-to-r from-transparent via-bg/90 to-bg text-stone-600"
            >
              <ChevronRight size={18} strokeWidth={1.5} />
            </span>
          ) : null}
        </Tabs.List>
      </div>
      <Tabs.Panel value={value} className={cn(PANEL_CLASSES, panelClassName)}>
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  )
}
