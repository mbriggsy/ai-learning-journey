// Pieces both screens use.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { SIDE, type Counted, type Role, type Side } from '../game/roles'
import { machineOf } from '../bots/crew'
import type { PublicPlayer, PublicView } from '../server/views'
import { FACE_ART, helmet } from './art'

/** Ticks a few times a second while there is a clock to show. */
export function useNow(offset: number, on = true): number {
  // The time of this very drawing, or a new view would first be drawn with a time from before it came.
  const [, draw] = useState(0)
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => draw((n) => n + 1), 250)
    return () => clearInterval(t)
  }, [on])
  return Date.now() + offset
}

export const secondsLeft = (endsAt: number, now: number): number => Math.max(0, Math.ceil((endsAt - now) / 1000))

/**
 * The last finger that counted. The click a browser makes of it lands on whatever is under the finger by then, often a
 * button that has just taken the place of the first. So the whole page drops that click, whichever button it reaches.
 */
let counted = { at: -Infinity, x: 0, y: 0 }
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    if (e.timeStamp - counted.at > 600 || Math.hypot(e.clientX - counted.x, e.clientY - counted.y) > 12) return
    e.stopPropagation()
    e.preventDefault()
  }, true)
}

/**
 * A tap by any finger. People hold the bar with one thumb and tap with the other, and a browser makes a click only for
 * a finger that is alone on the screen. So a finger counts when it lifts where it landed. The click that may follow
 * counts only if the finger didn't: that leaves mice, pens and keyboards as they always were.
 */
export function useTap(tap: () => void) {
  const landed = useRef(new Map<number, { x: number; y: number }>())
  return {
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === 'touch') landed.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) },
    onPointerCancel: (e: React.PointerEvent) => { landed.current.delete(e.pointerId) },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      const from = landed.current.get(e.pointerId)
      landed.current.delete(e.pointerId)
      // A finger that moved was dragging the list, not choosing.
      if (!from || e.currentTarget.disabled || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return
      counted = { at: e.timeStamp, x: e.clientX, y: e.clientY }
      tap()
    },
    onClick: tap,
  }
}

type Timed = Pick<PublicView, 'endsAt' | 'pausedAt'>
export const isPaused = (view: Timed): boolean => view.pausedAt != null

/** The time by the round's clock, which stands still while it is paused. */
export function useRoundNow(view: Timed, offset: number): number {
  // It ticks on in a pause, though nothing shows it: or the first thing drawn after one is the moment it began.
  const now = useNow(offset, view.endsAt !== null)
  return view.pausedAt ?? now
}

export function Clock({ view, offset, tap }: { view: Timed; offset: number; tap?: () => void }) {
  const now = useRoundNow(view, offset)
  const press = useTap(() => tap?.())
  if (view.endsAt === null) return null
  const s = secondsLeft(view.endsAt, now)
  const time = <span className="clock" role="timer">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>
  if (!tap) return time
  return <button type="button" className="clock-button" aria-label={isPaused(view) ? 'Start the clock' : 'Stop the clock'} {...press}><PauseMark play={isPaused(view)} />{time}</button>
}

export function PauseMark({ play = false }: { play?: boolean }) {
  return (
    <svg className="pause-mark" viewBox="0 0 24 24" aria-hidden="true">
      {play ? <path d="M6 3.500v17L20 12Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        : <path d="M5 4h5v16H5ZM14 4h5v16h-5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round" />}
    </svg>
  )
}

/** On a machine's helmet. */
export const Plug = () => <i className="plug"><svg viewBox="0 0 24 24" aria-label="computer player"><path d="M7 2h3v5h4V2h3v5h2v5a7 7 0 0 1-5.500 6.800V23h-3v-4.200A7 7 0 0 1 5 12V7h2Z" fill="currentColor" /></svg></i>

/** A player's helmet, with the number in the visor. A machine's has a plug on it. */
export function Badge({ n, bot }: { n: number; bot?: string | undefined }) {
  return (
    <span className="badge">
      <img src={helmet(n)} alt="" draggable={false} /><b>{n}</b>
      {bot && <Plug />}
    </span>
  )
}

/** Somebody said it. That doesn't make it true. */
export const SpeechMark = () => <svg className="speech-mark" viewBox="0 0 24 24" aria-label="says"><path d="M4 2h16a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-6 6v-6H4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill="currentColor" /></svg>

/** Shrinks to keep each word whole, down to 62% of its size. Only a word too long even then breaks. */
export function Name({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const words = document.createRange()
    // Compared in fractions: a word too long by a hair rounds to "fits", then loses its last letter.
    const tooWide = () => {
      words.selectNodeContents(el)
      const { width, paddingLeft, paddingRight } = getComputedStyle(el) // on a strip of tape, the torn ends hold no letters
      const box = el.getBoundingClientRect().width
      // A button under a finger is drawn a little smaller. The box and its words are measured as drawn, the padding isn't.
      const drawn = box / parseFloat(width) || 1
      return words.getBoundingClientRect().width > box - (parseFloat(paddingLeft) + parseFloat(paddingRight)) * drawn + 0.05
    }
    const fit = () => {
      el.style.fontSize = ''
      el.style.overflowWrap = 'normal'
      for (let size = 100; tooWide() && size > 62; size -= 4) el.style.fontSize = `${size - 4}%`
      el.style.overflowWrap = ''
    }
    fit()
    let on = true
    void document.fonts.ready.then(() => { if (on) fit() })
    window.addEventListener('resize', fit)
    // The strip gets narrower when somebody joins, and a name gets taller when its real letters arrive late (Safari says
    // the fonts are ready before they are). Measured in the next frame: Safari calls it an error inside this one.
    const box = new ResizeObserver(() => requestAnimationFrame(() => { if (on) fit() }))
    box.observe(el)
    box.observe(el.parentElement!)
    return () => { on = false; window.removeEventListener('resize', fit); box.disconnect() }
  }, [children])
  return <span ref={ref} className="name">{children}</span>
}

/** One line under the name: what they claim, or else that the phone is asleep, what a machine is, or `note`. */
export function PlayerTag({ p, note, claim }: { p: PublicPlayer; note?: ReactNode; claim?: ReactNode }) {
  const is = p.bot && machineOf(p.bot)?.is
  return (
    <span className={`player ${p.connected ? '' : 'asleep'}`}>
      <Badge n={p.badge} bot={p.bot} />
      <Name>{p.name}</Name>
      {claim ? <em className="note claimed">{claim}</em> : !p.connected ? <em className="note">phone asleep</em> : is ?? note ? <em className="note">{is ?? note}</em> : null}
    </span>
  )
}

/** `as` is for the Copycat on the two endings: the face of what it counts as, on the paper it holds over its own. */
export function Face({ role, as }: { role: Role; as?: Counted | undefined }) {
  return <span className="face"><img src={FACE_ART[role]} alt="" draggable={false} />{as && <img className="paper" src={FACE_ART[as]} alt="" draggable={false} />}</span>
}

/** A tank with a spare card adrift in it. The three are drawn alike: nothing about a vat says what it holds. */
export function VatTank() {
  return <span className="tank" aria-hidden="true"><img src="/art/prop/vat.webp" alt="" draggable={false} /><img className="adrift" src="/art/prop/cardback.webp" alt="" draggable={false} /></span>
}

const SIDES: Record<Side, { word: string; shape: string }> = {
  crew: { word: 'Crew side', shape: 'M12 2 3 5v7c0 5 4 8.500 9 10 5-1.500 9-5 9-10V5Z' },
  monster: { word: 'Monster side', shape: 'M1 5h22v6l-3.700 6-3.600-6L12 19l-3.700-8-3.600 6L1 11Z' },
  any: { word: 'Any side', shape: 'M3 2h11v3H6v12H3ZM8 7h13v15H8Z' },
  nobody: { word: 'Nobody’s side', shape: 'M3 2h11v5h-3V5H6v14h5v-2h3v5H3ZM14 7l8 5-8 5v-3.500H9v-3h5Z' },
}
/** Shield for crew, teeth for the monster side, a way out for nobody's, two cards for any. Always with the word. */
export function SideTag({ side }: { side: Side }) {
  return <span className="side"><SideMark side={side} />{SIDES[side].word}</span>
}
export const SideMark = ({ side }: { side: Side }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SIDES[side].shape} fill="currentColor" /></svg>
export const sideOf = (role: Role): Side => SIDE[role]
