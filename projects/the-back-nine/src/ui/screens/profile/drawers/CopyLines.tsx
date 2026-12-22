/**
 * src/ui/screens/profile/drawers/CopyLines.tsx: "Copy my retirement lines" and "Copy my working lines", one part for both
 * expense cards (his sit-down's note 30). Drawn only where the other card's saved plan holds lines. Nothing is copied
 * without a press; over lines already here it says how many it replaces and asks in place, never in a browser dialog. What
 * was copied, and each line left behind, is said right under the button. The rules are `src/intake/copyLines.ts`'s.
 */
import { useLayoutEffect, useRef, useState } from 'react'
import { freshStableId } from '@shared/stableIds'
import { formatMoney } from '@intake/moneyFormat'
import type { LeftOutLine } from '@intake/copyLines'
import { Button } from '../../../kit'
import { copy, slots } from '../../../copy'

/** Fresh ids for a list, never one already taken (nor one it has just made). */
export function idMinter(taken: Set<string>): () => string {
  return () => {
    const id = freshStableId(taken)
    taken.add(id)
    return id
  }
}

/** What a copy says once it is done: how many lines, then each line left behind, then whatever the card adds. */
export const copiedWords = (n: number, leftOut: readonly LeftOutLine[], more: readonly string[]): readonly string[] => [
  slots.linesCopied(n),
  ...leftOut.map((l) => (l.why === 'starts' ? slots.lineNotCopiedStarts(l.name) : slots.lineNotCopiedRepeats(l.name, l.everyYears))),
  ...more,
]

/** The medical box's own sentence: it goes box to box, and a figure it takes the place of is named. Yearly dollars. */
export const medicalCopiedWords = (now: number, was: number | undefined): string =>
  slots.linesCopiedMedical(formatMoney(now), was === undefined || Math.round(was) === Math.round(now) ? null : formatMoney(was))

/** What to say after a copy: about the lines, drawn while the list is on screen; and about a box both choices show (the
 *  retirement card's medical), which stays true whichever is picked. */
export interface CopySaid {
  readonly lines: readonly string[]
  readonly always?: readonly string[]
}

export function CopyLinesOffer({
  label,
  held,
  listed,
  onCopy,
}: {
  readonly label: string
  /** The lines this card already has, on screen or kept behind "One figure": a copy replaces them, so it asks first. */
  readonly held: number
  /** Whether the list is on screen. */
  readonly listed: boolean
  /** Copies, and hands back what to say about it. */
  readonly onCopy: () => CopySaid
}) {
  const [pressedOver, setAsking] = useState(false)
  // With no line left to replace there is nothing to ask.
  const asking = pressedOver && held > 0
  const [last, setSaid] = useState<CopySaid>({ lines: [] })
  const said = [...(listed ? last.lines : []), ...(last.always ?? [])]
  const root = useRef<HTMLDivElement>(null)
  const pressed = useRef(false)
  // The button pressed leaves the page, so focus goes to the one that took its place, never to the page.
  useLayoutEffect(() => {
    // The question opens on the answer that loses nothing, so a second Enter can't replace a list.
    if (pressed.current) root.current?.querySelector<HTMLElement>('[data-copy-keep], button:only-of-type')?.focus()
    pressed.current = false
  }, [asking])
  const run = () => setSaid(onCopy())
  const answer = (replace: boolean) => {
    pressed.current = true
    setAsking(false)
    if (replace) run()
  }
  return (
    <div ref={root} className="flex flex-col gap-2" data-copy-lines="">
      {asking ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2" role="group" aria-label={label}>
          <p className="text-body text-stone-900 tabular-nums">{slots.linesReplaceAsk(held)}</p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => answer(true)}>
              {copy.linesReplaceYes}
            </Button>
            <Button variant="neutral" size="sm" data-copy-keep="" onClick={() => answer(false)}>
              {copy.linesReplaceNo}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (held === 0) return run()
              pressed.current = true
              setSaid({ lines: [] })
              setAsking(true)
            }}
          >
            {label}
          </Button>
        </div>
      )}
      <div role="status" className="flex flex-col gap-1">
        {said.map((line) => (
          <p key={line} className="text-label text-stone-900 tabular-nums">
            {line}
          </p>
        ))}
      </div>
    </div>
  )
}
