/**
 * src/ui/kit/Drawer.tsx: the right drawer every editor opens in (plan 3.1; ref 2.0 "The right drawer";
 * `rc-shell/vimeo-income_add-a-salary.jpg`), on Base UI's Dialog (shadcn's Base UI `sheet`, restyled): docked right
 * at about 45% of the window over a light scrim, full height; a plum header band with a white icon, the title, the
 * previous/next chevrons a record editor steps with, a thin divider and the X; a scrolling body (`DrawerFields` lays
 * out the two columns of label-over-field rows); a `--stone-200` footer with Delete at the left and Cancel and Save at
 * the right. On the phone it is a full-screen sheet.
 *
 * Read-only (plan 4.0): a drawer with no `onSave` shows no Save, and one with no `onDelete` shows no Delete, so a
 * view-only tab passes neither. Every word is a prop (plan 2.1 decision 10). Save and Delete close the drawer unless their
 * handler returns `false` (a refused figure, a delete waiting for its second press, keeps it open).
 *
 * SAVE NEVER RUNS PAST A REFUSED BOX (milestone 3's review, X1): Save first blurs the focused element when it sits inside
 * the drawer (a figure typed and not yet blurred commits, the kit's fields commit on blur), then, while any box in the
 * drawer holds text its parser refused (the kit's number inputs mark it `data-typed-refused` in the blur's own task,
 * `NumberInputs.tsx`), it calls no `onSave`, moves focus to that box, and the drawer stays open: that text never reached
 * the caller, so a save would keep the old figure, or none, under a refusal on screen (the tray's line drawer staged a lifelong line from a
 * Through year typed "2.5"). Every drawer on the kit gets this, whatever its caller checks.
 *
 * Since Act 6 · RC13a (the Profile drawers): `notice` is a slot between the band and the scrolling body that never scrolls
 * away (a drawer's "these changes aren't saved" ask); `focusTitle` moves focus to the title on open (it names the drawer
 * and pops no phone keyboard), and `finalFocus` names where focus goes on close when the opener may be gone (a card the
 * drawer just added or deleted).
 *
 * Since Act 6 · RC19 (the save and backup drawers): `footer` replaces the stone footer's Delete / Cancel / Save with the
 * caller's own row, or with nothing (`null`: a stepped ceremony draws its own Back and Continue under each step);
 * `dismissible={false}` takes the X away for a stretch the caller will not let close (the save's commit and its
 * mandatory backup), and the caller's `onOpenChange` refuses the Escape and the scrim there (the open state is the
 * caller's); `initialFocus` names the element focus lands on when the drawer opens (a step's own heading).
 *
 * Motion (plan 2.1 decision 8): Base UI's CSS transitions, the panel sliding in from the right in 300 ms on the drawer
 * curve and out in 200 ms, the scrim fading; under reduced motion both only fade. Focus moves into the drawer on open
 * and returns to the element that opened it on close (Base UI's focus manager; the real-browser check is in
 * `e2e/csp.spec.ts`'s kit arm, insight 071).
 */
import { useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { Button, buttonClasses } from './Button'
import { cn } from './cn'

export interface DrawerStep {
  readonly label: string
  readonly onSelect: () => void
}

export interface DrawerProps {
  /** Controlled open state; leave both out to let `trigger` own it. */
  readonly open?: boolean
  readonly onOpenChange?: (open: boolean) => void
  /** After a close's exit has run (the caller may unmount the drawer's body then). */
  readonly onClosed?: () => void
  /** The element that opens the drawer (focus returns to it on close). */
  readonly trigger?: ReactElement
  readonly title: string
  /** A lucide icon at 1.5 px, drawn white on the band before the title. */
  readonly icon?: ReactNode
  readonly closeLabel: string
  /** A record editor's step to the previous / next record without closing (ref 2.0, Loan). */
  readonly previous?: DrawerStep
  readonly next?: DrawerStep
  readonly cancelLabel: string
  /** Called on every close that is not Save or Delete: Cancel, the X, Escape and the scrim. */
  readonly onCancel?: () => void
  readonly saveLabel?: string
  /** Absent in a read-only drawer. Return `false` to keep the drawer open. */
  readonly onSave?: () => boolean | void
  readonly saveDisabled?: boolean
  readonly deleteLabel?: string
  /** Absent in a read-only drawer, and on a record that cannot be deleted. Return `false` to keep the drawer open. */
  readonly onDelete?: () => boolean | void
  /** Drawn between the band and the body, outside its scroll. */
  readonly notice?: ReactNode
  /** Focus the title on open (it names the drawer), instead of the first control. */
  readonly focusTitle?: boolean
  /** Where focus goes on close; Base UI's default (the opener) when absent or when it returns null. */
  readonly finalFocus?: () => HTMLElement | null
  /** Where focus lands on open; Base UI's default (the first control) when absent or when it returns null. */
  readonly initialFocus?: () => HTMLElement | null
  /** The footer's own row in place of Delete / Cancel / Save; `null` draws no footer. */
  readonly footer?: ReactNode
  /** False hides the X (the caller's `onOpenChange` refuses every close while so). */
  readonly dismissible?: boolean
  readonly children: ReactNode
}

const bandButton =
  'flex size-9 cursor-pointer items-center justify-center rounded-control text-bg hover:bg-bg/15 focus-visible:outline-bg'

export function Drawer({
  open,
  onOpenChange,
  onClosed,
  trigger,
  title,
  icon,
  closeLabel,
  previous,
  next,
  cancelLabel,
  onCancel,
  saveLabel,
  onSave,
  saveDisabled = false,
  deleteLabel,
  onDelete,
  notice,
  focusTitle = false,
  finalFocus,
  initialFocus,
  footer,
  dismissible = true,
  children,
}: DrawerProps) {
  const [ownOpen, setOwnOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const isOpen = open ?? ownOpen
  const setOpen = (next: boolean) => {
    if (open === undefined) setOwnOpen(next)
    onOpenChange?.(next)
  }

  return (
    // Base UI reports its own closes here (Cancel, the X, Escape, the scrim); Save and Delete close through `setOpen`.
    <Dialog.Root
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onCancel?.()
        setOpen(next)
      }}
      {...(onClosed !== undefined ? { onOpenChangeComplete: (o: boolean) => { if (!o) onClosed() } } : {})}
    >
      {trigger !== undefined ? <Dialog.Trigger render={trigger} /> : null}
      <Dialog.Portal className="rc-root">
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-40 bg-stone-900/35 transition-opacity duration-300 ease-settle',
            'data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-200',
          )}
        />
        <Dialog.Popup
          ref={popupRef}
          {...(focusTitle ? { initialFocus: titleRef } : initialFocus !== undefined ? { initialFocus: () => initialFocus() ?? true } : {})}
          {...(finalFocus !== undefined ? { finalFocus: () => finalFocus() ?? true } : {})}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col bg-bg shadow-drawer outline-none',
            'wide:w-[max(45vw,34rem)] wide:max-w-full',
            'transition-[translate,opacity] duration-300 ease-drawer data-ending-style:duration-200',
            'motion-safe:data-starting-style:translate-x-full motion-safe:data-ending-style:translate-x-full',
            'motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0',
          )}
        >
          <header className="flex min-h-14 shrink-0 items-center gap-3 bg-plum py-2 pr-3 pl-6 text-bg">
            {icon !== undefined ? <span className="flex shrink-0 [&_svg]:size-6">{icon}</span> : null}
            <Dialog.Title
              ref={titleRef}
              {...(focusTitle ? { tabIndex: -1 } : {})}
              className="min-w-0 flex-1 break-words text-intro font-regular outline-none"
            >
              {title}
            </Dialog.Title>
            {previous !== undefined ? (
              <button type="button" className={bandButton} aria-label={previous.label} onClick={previous.onSelect}>
                <ChevronUp size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : null}
            {next !== undefined ? (
              <button type="button" className={bandButton} aria-label={next.label} onClick={next.onSelect}>
                <ChevronDown size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : null}
            {dismissible ? (
              <>
                <span aria-hidden="true" className="h-6 w-px bg-bg/40" />
                <Dialog.Close className={bandButton} aria-label={closeLabel}>
                  <X size={20} strokeWidth={1.5} aria-hidden="true" />
                </Dialog.Close>
              </>
            ) : null}
          </header>
          {notice !== undefined && notice !== null ? <div className="shrink-0 border-b border-stone-300 bg-stone-100 px-6 py-4">{notice}</div> : null}
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 text-body text-stone-900">{children}</div>
          {footer !== undefined ? (
            footer === null ? null : <footer className="flex shrink-0 flex-wrap items-center gap-3 bg-stone-200 px-6 py-4">{footer}</footer>
          ) : (
          <footer className="flex shrink-0 flex-wrap items-center gap-3 bg-stone-200 px-6 py-4">
            {onDelete !== undefined && deleteLabel !== undefined ? (
              <Button
                variant="destructive"
                onClick={() => {
                  if (onDelete() !== false) setOpen(false)
                }}
              >
                {deleteLabel}
              </Button>
            ) : null}
            <div className="ml-auto flex items-center gap-3">
              <Dialog.Close className={buttonClasses('neutral')}>
                {cancelLabel}
              </Dialog.Close>
              {onSave !== undefined && saveLabel !== undefined ? (
                <Button
                  variant="primary"
                  disabled={saveDisabled}
                  onClick={(e) => {
                    // The header's law: commit the focused field (never Save itself: a click focuses it, and blurring it
                    // drops focus to the page), then never past a box holding text it could not read: focus moves to
                    // that box (it scrolls into view, and keeps its mark and its words).
                    const popup = popupRef.current
                    const active = document.activeElement
                    if (popup !== null && active instanceof HTMLElement && active !== e.currentTarget && popup.contains(active)) active.blur()
                    const refused = popup?.querySelector<HTMLElement>('[data-typed-refused]')
                    if (refused != null) {
                      refused.focus()
                      return
                    }
                    if (onSave() !== false) setOpen(false)
                  }}
                >
                  {saveLabel}
                </Button>
              ) : null}
            </div>
          </footer>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The drawer body's two columns of label-over-field rows (one column on the phone), 24 px apart (ref 3.6).
 *  `rowAligned`: every field inside takes three subgrid rows (the number boxes' `rowAligned`), so the two boxes of a row
 *  sit level however their labels wrap; the rows carry no gap of their own (each field's third row closes with the 24 px),
 *  and anything else inside spans its own row and brings its own bottom space. */
export function DrawerFields({ children, className, rowAligned = false }: { readonly children: ReactNode; readonly className?: string; readonly rowAligned?: boolean }) {
  return <div className={cn('grid grid-cols-1 gap-x-6 wide:grid-cols-2', rowAligned ? 'gap-y-0' : 'gap-y-6', className)}>{children}</div>
}
