// Pieces both screens use.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Winner } from '../game/engine'
import { SIDE, type Role, type Side } from '../game/roles'
import type { PublicPlayer, PublicView } from '../server/views'

/** Ticks a few times a second while there is a clock to show. */
export function useNow(offset: number, on = true): number {
  const [now, setNow] = useState(() => Date.now() + offset)
  useEffect(() => {
    setNow(Date.now() + offset)
    if (!on) return
    const t = setInterval(() => setNow(Date.now() + offset), 250)
    return () => clearInterval(t)
  }, [offset, on])
  return now
}

export const secondsLeft = (endsAt: number, now: number): number => Math.max(0, Math.ceil((endsAt - now) / 1000))

/**
 * A tap by any finger. People hold the bar with one thumb and tap with the other, and a browser makes a click only for
 * a finger that is alone on the screen. So a finger counts when it lifts where it landed. The click that may follow
 * counts only if the finger didn't: that leaves mice, pens and keyboards as they always were.
 */
export function useTap(tap: () => void) {
  const landed = useRef(new Map<number, { x: number; y: number }>())
  const counted = useRef(-Infinity)
  return {
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === 'touch') landed.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) },
    onPointerCancel: (e: React.PointerEvent) => { landed.current.delete(e.pointerId) },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      const from = landed.current.get(e.pointerId)
      landed.current.delete(e.pointerId)
      // A finger that moved was dragging the list, not choosing.
      if (!from || e.currentTarget.disabled || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return
      counted.current = e.timeStamp
      tap()
    },
    onClick: (e: React.MouseEvent) => { if (e.timeStamp - counted.current > 600) tap() },
  }
}

type Timed = Pick<PublicView, 'endsAt' | 'pausedAt'>
export const isPaused = (view: Timed): boolean => view.pausedAt != null

/** The time by the round's clock, which stands still while it is paused. */
export function useRoundNow(view: Timed, offset: number): number {
  const now = useNow(offset, view.endsAt !== null && !isPaused(view))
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

/** A number on a colored disc. The number does the telling apart; the color only helps. */
export function Badge({ n }: { n: number }) {
  return <span className={`badge badge-${n}`}>{n}</span>
}

/** Shrinks to keep each word whole, down to 62% of its size. Only a word too long even then breaks. */
export function Name({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const words = document.createRange()
    // Compared in fractions: a word too long by a hair rounds to "fits", then loses its last letter.
    const tooWide = () => {
      words.selectNodeContents(el)
      return words.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.05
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
    return () => { on = false; window.removeEventListener('resize', fit) }
  }, [children])
  return <span ref={ref} className="name">{children}</span>
}

export function PlayerTag({ p, note }: { p: PublicPlayer; note?: ReactNode }) {
  return (
    <span className={`player ${p.connected ? '' : 'asleep'}`}>
      <Badge n={p.badge} />
      <Name>{p.name}</Name>
      {!p.connected ? <em className="note">phone asleep</em> : note ? <em className="note">{note}</em> : null}
    </span>
  )
}

/** A picture, or a drawing made here until there is one. */
const PORTRAITS: Record<Role, string | (() => ReactNode)> = {
  monster: '/art/monster.webp', superfan: '/art/superfan.webp', thief: '/art/thief.webp',
  tech: '/art/tech.webp', chief: '/art/chief.webp', guard: '/art/guard.webp',
  psychic: PsychicEye, leaver: LeaverBox, pair: PairInVat, dragger: DraggerHat, crew: CrewPatch,
}
/** Fetched by every phone at the start, so a peek never waits and never shows up on the network. */
export const preload = (): void => { for (const src of Object.values(PORTRAITS)) if (typeof src === 'string') new Image().src = src }

export function Face({ role }: { role: Role }) {
  const face = PORTRAITS[role]
  return <span className="face">{typeof face === 'string' ? <img src={face} alt="" draggable={false} /> : face()}</span>
}

/** The picture for each ending. The `leaver` borrows one until theirs is drawn. */
export const WIN_ART: Record<Winner, string> = {
  crew: '/art/win-crew.webp', monster: '/art/win-monster.webp', superfan: '/art/win-superfan.webp',
  leaver: '/art/win-nobody.webp', nobody: '/art/win-nobody.webp',
}

/** Stand-in: a desk packed into a box, with the plant on top. */
function LeaverBox() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#5fc795" />
      <g stroke="#1a1029" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M38 50V26" fill="none" />
        <path d="M38 34C22 34 18 20 20 12 34 12 40 22 38 34ZM38 28C40 14 50 8 60 10 60 22 50 30 38 28Z" fill="#b8d94a" />
        <rect x="60" y="30" width="17" height="24" rx="3" fill="#ff5fa2" />
        <path d="M77 36c10 0 10 13 0 13" fill="none" />
        <path d="M12 50h76l-6 42H18Z" fill="#c9940f" />
        <path d="M8 48h84v11H8Z" fill="#e9b01e" />
        <rect x="40" y="69" width="20" height="8" rx="4" fill="#1a1029" stroke="none" />
      </g>
    </svg>
  )
}

/** Stand-in: one face, twice, in one tank. */
function PairInVat() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#211633" />
      <g stroke="#1a1029" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="8" y="16" width="84" height="68" rx="8" fill="#5fc795" />
        <rect x="4" y="6" width="92" height="13" rx="4" fill="#e9b01e" />
        <rect x="2" y="81" width="96" height="14" rx="4" fill="#a3176f" />
        {[31, 69].map((x) => (
          <g key={x} transform={`translate(${x} 52)`}>
            <path d="M-15-4C-15-24 15-24 15-4V8C15 26-15 26-15 8Z" fill="#fff3d6" />
            <path d="M0-19c-2-6 3-9 6-7" fill="none" strokeWidth="4" />
            <path d="M-7-3v3M7-3v3M-6 11c4 3 8 3 12 0" fill="none" strokeWidth="4.500" />
          </g>
        ))}
      </g>
      <g fill="#fff3d6"><circle cx="50" cy="32" r="3" /><circle cx="50" cy="70" r="2.500" /><circle cx="17" cy="73" r="2.500" /><circle cx="84" cy="30" r="2.500" /></g>
    </svg>
  )
}

/** Stand-in: a hard hat, and the strap that clips you to somebody. */
function DraggerHat() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#a3176f" />
      <g stroke="#1a1029" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M18 50C18 14 82 14 82 50Z" fill="#e9b01e" />
        <path d="M41 23C41 14 59 14 59 23V48H41Z" fill="#fff3d6" />
        <rect x="8" y="47" width="84" height="12" rx="6" fill="#e9b01e" />
        <path d="M4 82C16 70 24 94 36 80" fill="none" strokeWidth="13" />
        <path d="M4 82C16 70 24 94 36 80" fill="none" stroke="#ff5fa2" strokeWidth="5" />
        <rect x="38" y="68" width="38" height="22" rx="11" fill="none" strokeWidth="13" />
        <rect x="38" y="68" width="38" height="22" rx="11" fill="none" stroke="#b4e3c8" strokeWidth="5" />
      </g>
    </svg>
  )
}

/** Drawn here until the psychic is redrawn: one very awake eye, with a small planet in it. */
function PsychicEye() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#a3176f" />
      <g stroke="#1a1029" strokeWidth="5" strokeLinecap="round">
        <path d="M22 30 14 18M39 21 35 8M61 21l4-13M78 30l8-12" />
        <path d="M6 54C22 28 78 28 94 54 78 80 22 80 6 54Z" fill="#fff3d6" strokeLinejoin="round" />
        <circle cx="50" cy="53" r="19" fill="#b4e3c8" />
        <circle cx="50" cy="53" r="8.5" fill="#1a1029" />
        <path d="M25 62C33 66 67 50 75 43" fill="none" strokeWidth="4" />
        <path d="M30 88c9 5 31 5 40 0" fill="none" />
      </g>
      <circle cx="57" cy="46" r="4" fill="#fff3d6" />
    </svg>
  )
}

/** Regular Crew has no face yet, only the patch off a jumpsuit. */
function CrewPatch() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#c9940f" />
      <path d="M50-4V20M0 28 22 14M100 28 78 14" stroke="#1a1029" strokeWidth="5" fill="none" />
      <g stroke="#1a1029" strokeWidth="5" strokeLinejoin="round">
        <circle cx="50" cy="45" r="27" fill="#211633" />
        <circle cx="50" cy="45" r="13" fill="#ff5fa2" />
        <ellipse cx="50" cy="45" rx="35" ry="8" fill="none" stroke="#fff3d6" transform="rotate(-18 50 45)" />
        <rect x="17" y="77" width="66" height="17" rx="3" fill="#fff3d6" />
      </g>
      <path d="M26 86h34M66 86h8" stroke="#1a1029" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 5" />
    </svg>
  )
}

/** The back of every card: the station's planet, with a bite out of it. */
export function CardBack() {
  return (
    <svg className="card-back" viewBox="0 0 200 280" aria-hidden="true">
      <rect width="200" height="280" fill="#211633" />
      <rect x="12" y="12" width="176" height="256" rx="12" fill="none" stroke="#e9b01e" strokeWidth="5" />
      <clipPath id="planet"><circle cx="98" cy="142" r="62" /></clipPath>
      <circle cx="98" cy="142" r="62" fill="#e9b01e" stroke="#1a1029" strokeWidth="14" />
      <g clipPath="url(#planet)">
        <rect width="200" height="280" fill="#e9b01e" />
        <circle cx="66" cy="112" r="9" fill="#c9940f" /><circle cx="84" cy="180" r="12" fill="#c9940f" />
        <g fill="#a3176f" stroke="#a3176f" strokeWidth="11" strokeLinecap="round">
          <circle cx="152" cy="94" r="30" /><circle cx="128" cy="82" r="18" /><circle cx="164" cy="122" r="20" />
          <path d="M118 96v20M131 112v40M145 124v20M157 136v34" />
        </g>
      </g>
      <g fill="#211633"><circle cx="152" cy="94" r="30" /><circle cx="128" cy="82" r="18" /><circle cx="164" cy="122" r="20" /></g>
      <g fill="none" strokeLinecap="round" transform="rotate(-16 98 142)">
        <path d="M22 133C4 140 8 160 98 160S192 140 174 133" stroke="#1a1029" strokeWidth="17" />
        <path d="M22 133C4 140 8 160 98 160S192 140 174 133" stroke="#fff3d6" strokeWidth="7" />
      </g>
      <g fill="#fff3d6"><circle cx="38" cy="46" r="3" /><circle cx="160" cy="52" r="4" /><circle cx="106" cy="36" r="2" /><circle cx="44" cy="232" r="4" /><circle cx="150" cy="238" r="3" /><circle cx="98" cy="246" r="2" /></g>
    </svg>
  )
}

/** A tank with a spare card adrift in it. The three are drawn alike: nothing about a vat says what it holds. */
export function VatTank() {
  return (
    <svg className="tank" viewBox="0 0 100 92" aria-hidden="true">
      <g stroke="#1a1029" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="16" y="14" width="68" height="64" rx="7" fill="#fff3d6" />
        <path d="M18.500 27c8-5 14 4 22 0s13-4 21 0 13 3 20 0v43c0 3-2 5.500-5 5.500H23.500c-3 0-5-2.500-5-5.500Z" fill="#5fc795" stroke="none" />
        <g transform="rotate(-14 50 50)">
          <rect x="37" y="33" width="26" height="35" rx="3.500" fill="#211633" strokeWidth="4" />
          <circle cx="50" cy="50.500" r="6.500" fill="#e9b01e" stroke="none" />
          <path d="M40.500 53c5 3 14 2.500 19-4.500" fill="none" stroke="#fff3d6" strokeWidth="2.500" />
        </g>
        <rect x="16" y="14" width="68" height="64" rx="7" fill="none" />
        <rect x="10" y="4" width="80" height="13" rx="4" fill="#e9b01e" />
        <rect x="7" y="75" width="86" height="14" rx="4" fill="#a3176f" />
      </g>
      <g fill="#fff3d6"><circle cx="27" cy="60" r="3" /><circle cx="31" cy="45" r="2" /><circle cx="72" cy="66" r="2.500" /><circle cx="75" cy="40" r="3" /></g>
    </svg>
  )
}

const SIDES: Record<Side, { word: string; shape: string }> = {
  crew: { word: 'Crew side', shape: 'M12 2 3 5v7c0 5 4 8.500 9 10 5-1.500 9-5 9-10V5Z' },
  monster: { word: 'Monster side', shape: 'M1 5h22v6l-3.700 6-3.600-6L12 19l-3.700-8-3.600 6L1 11Z' },
  nobody: { word: 'Nobody’s side', shape: 'M3 2h11v5h-3V5H6v14h5v-2h3v5H3ZM14 7l8 5-8 5v-3.500H9v-3h5Z' },
}
/** Shield for crew, teeth for the monster side, a way out for nobody's. Always with the word. */
export function SideTag({ side }: { side: Side }) {
  return (
    <span className={`side side-${side}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SIDES[side].shape} fill="currentColor" /></svg>
      {SIDES[side].word}
    </span>
  )
}
export const sideOf = (role: Role): Side => SIDE[role]

/** Slime running down from an edge, like the letters in the title. */
export function Drip() {
  return (
    <svg className="drip" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H1200V22C1185 22 1180 34 1168 34 1150 34 1152 18 1130 18 1108 18 1112 62 1090 62 1070 62 1076 20 1050 20 1010 20 1012 30 985 30 960 30 964 84 940 84 918 84 922 26 890 26 850 26 846 16 800 16 762 16 768 48 744 48 722 48 728 20 690 20 640 20 640 28 600 28 566 28 572 70 548 70 526 70 532 22 496 22 440 22 442 14 390 14 356 14 360 40 338 40 316 40 322 20 288 20 246 20 252 78 228 78 206 78 212 24 176 24 130 24 128 16 92 16 62 16 66 52 42 52 20 52 26 20 0 20Z" />
    </svg>
  )
}
