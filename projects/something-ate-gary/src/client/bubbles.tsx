// What the machines and the phones say, on the main board: the newest line large, the one before it small above.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { machineOf } from '../bots/crew'
import { JOKES } from '../bots/jokes'
import { nothingToAdd } from '../bots/turns'
import { lastCard, talkIn, type Claim } from '../game/claims'
import { goesUp, lineText, onBoard, readingTime } from '../game/said'
import type { PublicView } from '../server/views'
import { BOT_ART } from './art'
import type { Choose } from './film-words'
import { Badge, SpeechMark } from './parts'
import { bare } from './words'
import './bubbles.css'

/** Everything that has been up on the board by now. A line that waits for its turn is no news yet. */
export const heardSoFar = (view: PublicView, now: number): Claim[] =>
  view.phase === 'talk' ? view.claims.slice(0, onBoard(talkIn(view), (view.pausedAt ?? now) - view.startedAt) + 1) : view.phase === 'vote' ? view.claims : []

/** Whose line is up now, for the helmet on the ledge. */
export const speakingIn = (view: PublicView, said: readonly Claim[], now: number): number | null =>
  view.phase === 'talk' && !view.pausedAt && said.length > 0 && !nothingToAdd(view, now) ? said.at(-1)!.by : null

/** The newest card this seat says it was dealt, for the line under its name. Null when it has claimed none. */
export function claimOf(claims: readonly Claim[], seat: number): ReactNode {
  const card = lastCard(claims, seat)
  if (!card) return null
  const ownedUp = claims.some((c) => c.by === seat && c.says.some((s) => s.is === 'taken'))
  return <><SpeechMark />{ownedUp ? `was ${bare(card)}` : bare(card)}</>
}

/** Where a helmet stands on the ledge, in rem from the left of the board. */
function useSpot(seat: number, count: number): number | null {
  const ref = useRef<number | null>(null)
  const [spot, setSpot] = useState<number | null>(null)
  useLayoutEffect(() => {
    const board = document.querySelector('.tv')?.getBoundingClientRect()
    const helmets = document.querySelectorAll('.crew .badge')
    const mine = helmets[seat]?.getBoundingClientRect()
    if (!board || !mine) return
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
    ref.current = (mine.left + mine.width / 2 - board.left) / rem
    setSpot(ref.current)
  }, [seat, count])
  return spot
}

const LEFT = 1, RIGHT = 66

export function Bubbles({ view, now }: { view: PublicView; now: number }) {
  const talk = talkIn(view), at = onBoard(talk, now - view.startedAt)
  if (at < 0) return null
  const captain = view.players.find((p) => p.id === view.captain)
  return (
    <section className="spoken" aria-live="polite">
      {nothingToAdd(view, now)
        ? <div className="spoken-over panel"><h1>The machines have nothing to add.</h1><p>Talk on until the clock runs out{captain && <>, or {captain.name} can call the vote</>}.</p></div>
        : <>
          {at > 0 && <Spoken key={at - 1} view={view} no={at - 1} now={now} small />}
          <Spoken key={at} view={view} no={at} now={now} />
        </>}
    </section>
  )
}

function Spoken({ view, no, now, small }: { view: PublicView; no: number; now: number; small?: boolean }) {
  // How long it had been up when it was first drawn: by the round's clock, so a refresh or a pause in the middle shows the rest of it.
  const [age] = useState(() => now - view.startedAt - goesUp(talkIn(view))[no]!.from)
  const { by } = view.claims[no]!
  const p = view.players.find((x) => x.seat === by)!
  const { text, joke } = lineText(talkIn(view), no)
  const index = view.players.indexOf(p)
  const spot = useSpot(index, view.players.length)
  const machine = p.bot ? machineOf(p.bot) : undefined
  const kind = p.bot ? machine?.is : 'from the phone'
  return (
    <div className={`spoken-line ${small ? 'small' : age < 1_000 ? 'fresh' : ''}`}>
      {/* A machine's face, the same one whatever it says. The small line above has room for neither. */}
      {machine && !small && <img className="spoken-face" src={BOT_ART[machine.key]} alt="" draggable={false} />}
      <Badge n={p.badge} bot={p.bot} />
      <div className="spoken-who"><b>{p.name}</b><em>{kind}</em></div>
      <p>{text}</p>
      {/* The joke lands after the sentence has been read. */}
      {joke && !small && <p className="spoken-joke" style={{ animationDelay: `${readingTime(text.length) - 900 - age}ms` }}>{joke}</p>}
      {!small && spot !== null && <Tail to={spot} />}
    </div>
  )
}

/** From the bubble's lower edge towards the helmet of whoever speaks. Theirs also stands up from the ledge: see Crew. */
function Tail({ to }: { to: number }) {
  const from = Math.min(Math.max(to, LEFT + 4), RIGHT - 8) - LEFT
  const tip = from + Math.max(-3, Math.min(5.5, to - LEFT - from))
  return (
    <svg className="spoken-tail" viewBox={`0 0 ${RIGHT - LEFT} 3`} aria-hidden="true">
      <path d={`M${from - 1.3} -0.15 Q${from} 1.2 ${tip} 2.3 Q${from + 1.5} 1 ${from + 1.3} -0.15`} />
    </svg>
  )
}

/** What a machine says through the airlock window. It goes by the machine and the round, never by the card it held. */
export function LastWord({ bot, choose }: { bot: string; choose: Choose }) {
  const list = JOKES[bot]?.last
  if (!list) return null
  return (
    <p className="last-word">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 24.5 Q10 14 11 1 Q16 13 20 24.5" /></svg>
      {choose(bot, list)}
    </p>
  )
}
