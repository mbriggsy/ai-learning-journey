import { StrictMode, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CARD, countsAs, MIN_PLAYERS, type Role } from '../game/roles'
import { answers, mostOf, type Pick, type Question } from '../game/questions'
import { nothingToAdd } from '../bots/turns'
import { TALK_MINUTES } from '../game/round'
import { ROOM_CODE, type FromScreen, type ToScreen } from '../server/messages'
import type { PhoneView, RoundResult } from '../server/views'
import { CARD_ART, ENDS, endArt, endOf, FACE_ART } from './art'
import { beatsFor } from './beats'
import { claimOf, ClaimButtons, Claiming, FillTable, hasMachines, nextInLine, WhatTheySaid } from './claiming'
import { Link, type LinkState } from './link'
import { Badge, Clock, Face, isPaused, Name, PlayerTag, SideTag, sideOf, useNow, useTap, VatTank } from './parts'
import { asleepText, cardName, copycatOn, copyOf, countsText, goalText, learnedText, movedText, namer, nowText, questionSize, sideText, vat, whyText, winnerText } from './words'
import './phone.css'

// --- Who this phone is --------------------------------------------------------------------------

/** Kept on the phone, one per room. It is the only thing that gives a seat back, so it is never shown. */
function tokenFor(code: string): string {
  const key = `gary-seat-${code}`
  try {
    const kept = localStorage.getItem(key)
    if (kept) return kept
  } catch { /* private tab: this seat lasts as long as the page */ }
  const token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  try { localStorage.setItem(key, token) } catch { /* same */ }
  return token
}

const codeInAddress = (): string | null => {
  const code = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? ''
  return ROOM_CODE.test(code) ? code : null
}

// --- The app ------------------------------------------------------------------------------------

type Where = 'waiting' | 'no-room' | 'not-joined' | 'in'
type Send = (m: FromScreen) => boolean

function App() {
  const [code, setCode] = useState(codeInAddress)
  const enter = (next: string) => {
    history.replaceState(null, '', `/?room=${next}`)
    setCode(next)
  }
  return code ? <InRoom key={code} code={code} enter={enter} /> : <CodeForm enter={enter} />
}

function InRoom({ code, enter }: { code: string; enter: (code: string) => void }) {
  const [state, setState] = useState<LinkState>('connecting')
  const [where, setWhere] = useState<Where>('waiting')
  const [removed, setRemoved] = useState(false)
  const [view, setView] = useState<PhoneView | null>(null)
  const [offset, setOffset] = useState(0)
  const [problem, setProblem] = useState<{ text: string } | null>(null)
  const [tab, setTab] = useState(0)
  /** A tap is on its way and the answer is taking long enough to notice. */
  const [sent, setSent] = useState(0)
  const [slow, setSlow] = useState(false)
  const link = useRef<Link | null>(null)

  useEffect(() => {
    // A phone that was frozen hears old news late, and late news makes the clock look slow. The highest reading is the
    // truest one, until the next connection.
    let ahead = -Infinity
    const hear = (m: ToScreen) => {
      setSent(0)
      switch (m.type) {
        case 'no-room': setWhere('no-room'); break
        case 'not-joined': setView(null); setRemoved(m.removed); setWhere('not-joined'); break
        case 'problem': setProblem({ text: m.text }); break
        // One message holds everything this phone knows, so an old secret can't sit beside a new phase.
        case 'phone-view':
          ahead = Math.max(ahead, m.now - Date.now())
          setOffset(ahead); setView(m.view); setWhere('in'); break
      }
    }
    setState('connecting')
    const l = new Link(code, { type: 'phone', token: tokenFor(code) }, 20, hear, (s) => {
      if (s !== 'open') ahead = -Infinity
      setState(s)
    })
    link.current = l
    return () => l.close()
  }, [code, tab])

  useEffect(() => {
    if (!problem) return
    const t = setTimeout(() => setProblem(null), 4500)
    return () => clearTimeout(t)
  }, [problem])
  useEffect(() => setProblem(null), [view?.phaseNo])

  useEffect(() => {
    setSlow(false)
    if (!sent || state !== 'open') return
    const t = setTimeout(() => setSlow(true), 400)
    return () => clearTimeout(t)
  }, [sent, state])

  const send: Send = (m) => {
    const gone = link.current?.send(m) ?? false
    // An older problem is over, or whoever waits for an answer would take it for this one's.
    if (gone) { setSent(Date.now()); setProblem(null) } else setProblem({ text: 'Still finding the station. Try that again in a second.' })
    return gone
  }

  if (state === 'stopped') {
    return <Notice title="Your seat moved" text="This seat is open in another tab, so this one has stopped." button="Use this tab" tap={() => setTab(tab + 1)} />
  }
  if (state === 'lost') {
    return <Notice title="Station lost" text="Is this phone on the same Wi-Fi as the laptop? Your seat is being kept." button="Reconnect" tap={() => link.current?.again()} />
  }
  if (where === 'no-room') return <CodeForm enter={(c) => { if (c === code) setTab(tab + 1); else enter(c) }} wrong={code} />
  if (where === 'not-joined') return <NameForm code={code} removed={removed} problem={problem?.text} send={send} />
  if (!view) return <Notice title="One moment" text="Finding the station." />
  return (
    <>
      <Game view={view} offset={offset} send={send} problem={problem?.text} sending={slow} />
      {state === 'connecting' && <p className="banner" role="status">Finding the station again…</p>}
    </>
  )
}

// --- Getting in ---------------------------------------------------------------------------------

/** Outside, looking in at the crew: the station is gone, the round started without you, or the votes are being read. */
function Airlock({ children }: { children: ReactNode }) {
  return <><img className="room-art" src="/art/scene/phone-airlock.webp" alt="" /><main className="watch">{children}</main></>
}

const Title = () => <img className="title-art" src="/art/prop/title.webp" alt="Something Ate Gary" />

function Notice({ title, text, button, tap }: { title: string; text: string; button?: string; tap?: () => void }) {
  const words = <><h1>{title}</h1><p>{text}</p></>
  // Without a button it is only the blink before the door opens, so it is already the door's room.
  if (!button) return <div className="phone painted door"><Title /><main>{words}</main></div>
  return (
    <div className="phone painted outside">
      <Airlock>{words}</Airlock>
      <footer><button className="go" onClick={tap}>{button}</button></footer>
    </div>
  )
}

function CodeForm({ enter, wrong }: { enter: (code: string) => void; wrong?: string }) {
  const [text, setText] = useState('')
  const ok = ROOM_CODE.test(text)
  return (
    <form className="phone painted door" onSubmit={(e: FormEvent) => { e.preventDefault(); if (ok) enter(text) }}>
      <Title />
      <div className="door-body">
        <label htmlFor="code">Four letters on the main board (the TV)</label>
        <input id="code" className="code-input" value={text} maxLength={4} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
          onChange={(e) => setText(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
        {text.length === 4 && !ok ? <p className="problem" role="alert">One of those can’t be right. Codes never use A, E, I, O, U or Y. Check the main board.</p>
          : wrong && <p className="problem" role="alert">No room called {wrong}. Check the main board.</p>}
      </div>
      <footer><button className="go" disabled={!ok}>Find the room</button></footer>
    </form>
  )
}

function NameForm({ code, removed, problem, send }: { code: string; removed: boolean; problem?: string | undefined; send: Send }) {
  const [name, setName] = useState('')
  return (
    <form className="phone painted door" onSubmit={(e: FormEvent) => { e.preventDefault(); if (name.trim()) send({ type: 'join', name }) }}>
      <Title />
      <div className="door-body">
        {removed && <p className="aside">The captain took you off the crew list. You may sign on again.</p>}
        <label htmlFor="name">Your name</label>
        <div className="name-strip"><input id="name" value={name} maxLength={12} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setName(e.target.value)} /></div>
        {problem ? <p className="problem" role="alert">{problem}</p> : <p className="aside">Room {code}. Up to 12 letters.</p>}
      </div>
      <footer><button className="go" disabled={!name.trim()}>Come aboard</button></footer>
    </form>
  )
}

// --- Holding to look ----------------------------------------------------------------------------

/** A press shorter than this is a tap: it opens the secret and leaves it open. */
const QUICK = 350
/** A secret left open shuts by itself, so a phone put down on the couch doesn't show it to everyone. */
const KEPT_FOR = 15_000

/**
 * A quick tap opens the secret, and the next tap shuts it. Holding shows it only while the finger (or mouse button, or
 * space bar) is down. While it is shut it is not on the page at all. The same bar, in the same place, in every phase,
 * for every card. The secret covers what is above the bar. With `box`, it shows in a box of its own at the top, and the
 * rest stays in view.
 */
function Peek({ label, secret, children, wholeArea = false, box, done }: { label: string; secret: () => ReactNode; children: ReactNode; wholeArea?: boolean; box?: ReactNode; done?: boolean }) {
  const [held, setHeld] = useState(false)
  /** Opened with a quick tap, so it stays until the next one. */
  const [kept, setKept] = useState(false)
  /** The finger has been down too long for a tap. Until then the bar doesn't say "let go", or a tap would flash it. */
  const [long, setLong] = useState(false)
  const pointer = useRef<number | null>(null)
  const since = useRef(0)
  const hide = () => { pointer.current = null; setHeld(false); setKept(false); setLong(false) }

  useEffect(() => {
    if (!held) return
    const lift = (e: PointerEvent) => {
      if (e.pointerId !== pointer.current) return
      if (e.type === 'pointercancel' || e.timeStamp - since.current > QUICK) return hide()
      pointer.current = null
      setKept(true)
    }
    const forgotten = kept ? setTimeout(hide, KEPT_FOR) : setTimeout(() => setLong(true), QUICK)
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', lift)
    window.addEventListener('blur', hide)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearTimeout(forgotten)
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', lift)
      window.removeEventListener('blur', hide)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [held, kept])

  // Whoever says "done" puts the phone down, so the secret shuts. And locking the answer takes the box away: don't let the
  // secret jump to the full screen under a thumb that is still down.
  const boxed = Boolean(box)
  useLayoutEffect(hide, [boxed, done])

  const show = (at: number) => { since.current = at; setHeld(true) }
  const hold = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 || pointer.current !== null) return
      if (held) return hide()
      pointer.current = e.pointerId
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* the finger is already gone */ }
      show(e.timeStamp)
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
  return (
    <>
      <div className={`stage ${wholeArea ? 'holdable' : ''}`} {...(wholeArea ? hold : {})}>
        {box && <div className="peek-box holdable" {...hold}>{box}{held && <div className="secret">{secret()}</div>}</div>}
        {children}
        {held && !box && <div className={`secret ${wholeArea ? '' : 'holdable'}`} {...(wholeArea ? {} : hold)}>{secret()}</div>}
      </div>
      <button type="button" className={`hold ${held ? 'held' : ''}`} {...hold}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault()
          if (!e.repeat) { if (held) hide(); else show(e.timeStamp) }
        }}
        onKeyUp={(e) => { if (held && !kept && pointer.current === null) { if (e.timeStamp - since.current > QUICK) hide(); else setKept(true) } }}>
        {kept && <i className="drain" style={{ animationDuration: `${KEPT_FOR}ms` }} />}
        <span>{!held ? label : long && !kept ? 'Let go to hide' : 'Tap to hide'}</span>
      </button>
    </>
  )
}

/** What covers the secret. The same for every card, so a glance tells nobody anything. */
function Cover({ lines }: { lines: string[] }) {
  return (
    <div className="cover" aria-hidden="true">
      {lines.map((line) => <div key={line} className="cover-row"><b>{line}</b><i /><i /></div>)}
    </div>
  )
}

function CardFace({ view }: { view: PhoneView }) {
  const role = view.you.dealt!
  return (
    <div className="card-face">
      {/* The same room, light and frame behind every card, so its glow on a face tells the couch nothing. */}
      <div className="card-photo"><img src={CARD_ART[role]} alt="" draggable={false} /></div>
      <div className="card-plate">
        <h2>{cardName(role)}</h2>
        <SideTag side={sideOf(role)} />
        <p>{CARD[role].power}</p>
        <p><b>To win:</b> {goalText(role, view.mix)}</p>
      </div>
    </div>
  )
}

function WhatIKnow({ view }: { view: PhoneView }) {
  const role = view.you.dealt!
  const now = nowText(role, view.you.learned ?? [], view.mix, view.you.copied?.card)
  return (
    // The same shape and the same letters on every phone: a note with a second face belonged to somebody who had looked at
    // their card at the end of the night, and the neighbor could see that it did.
    <div className={`know note-paper ${copycatOn(view.mix) ? 'longer' : ''}`}>
      <section className="know-dealt"><Face role={role} /><div><h3>You were dealt</h3><b>{cardName(role)}</b></div></section>
      <section><h3>In the night</h3><p>{learnedText(view.you, namer(view), view.mix)}</p></section>
      <section>
        <h3>Your card now</h3>
        <strong>{now.headline}</strong>
        {now.detail && <p>{now.detail}</p>}
        <p>{now.role && `${sideText(now.role, view.you.copied?.card)}To win: `}{now.goal}</p>
      </section>
    </div>
  )
}

// --- The game -----------------------------------------------------------------------------------

interface PhaseProps { view: PhoneView; send: Send; offset: number; sending: boolean; problem?: string | undefined }

function Game({ view, offset, send, problem, sending }: PhaseProps) {
  const me = view.players.find((p) => p.id === view.you.id)
  const now = useNow(offset, view.phase === 'result')
  const watch = view.phase === 'result' ? nowShowing(view.result!, now - view.startedAt) : null
  const waiting = view.you.seat === null && view.phase !== 'lobby' && view.phase !== 'result'
  const props = { view, send, problem, offset, sending }
  return (
    <div className={`phone painted ${waiting ? 'waiting' : view.phase === 'copy' ? 'night copy' : view.phase}`} key={view.phaseNo}>
      <header>
        {me && <PlayerTag p={{ ...me, connected: true }} />}
        <Clock view={view} offset={offset} tap={() => send({ type: isPaused(view) ? 'resume' : 'pause', phaseNo: view.phaseNo })} />
      </header>
      {view.phase === 'lobby' ? <Lobby {...props} />
        : waiting ? <Waiting {...props} />
          : view.phase === 'deal' ? <DealPhase {...props} />
            : view.phase === 'copy' || view.phase === 'night' ? <NightPhase {...props} />
              : view.phase === 'talk' ? <TalkPhase {...props} />
                : view.phase === 'vote' ? <VotePhase {...props} />
                  : watch ? <WatchTv line={watch} /> : <ResultPhase {...props} />}
    </div>
  )
}

/**
 * The big button. Once the server has heard, it says so; nothing on it ever depends on the card.
 * With `bright`, that is all that changes: it keeps its color, so nobody can see from the couch who has finished.
 */
function Go({ children, done, bright, disabled, sure, onClick, problem, sending, note }: {
  children: ReactNode; done?: boolean; bright?: string | undefined; disabled?: boolean; sure?: string; onClick: () => void; problem?: string | undefined; sending: boolean; note?: string | null
}) {
  const words = done ? bright ?? 'Done. Waiting for the rest.' : sending ? 'Sending…' : children
  const press = useTap(onClick)
  return (
    <footer>
      {problem && !done && <p className="problem" role="alert">{problem}</p>}
      {note && <p className="aside">{note}</p>}
      {sure && !disabled ? <Sure className="go" sure={sure} onClick={onClick}>{words}</Sure>
        : <button type="button" className="go" disabled={(done && !bright) || disabled} aria-disabled={done} {...press}>{words}</button>}
    </footer>
  )
}

/** Tap twice, so a stray thumb can't do it. */
function Sure({ children, sure, onClick, className = 'small' }: { children: ReactNode; sure: string; onClick: () => void; className?: string }) {
  const [asked, setAsked] = useState(false)
  useEffect(() => {
    if (!asked) return
    const t = setTimeout(() => setAsked(false), 3000)
    return () => clearTimeout(t)
  }, [asked])
  const press = useTap(() => { if (asked) onClick(); setAsked(!asked) })
  return <button type="button" className={`${className} ${asked ? 'asked' : ''}`} {...press}>{asked ? sure : children}</button>
}

/** Someone who ticked an answer and never locked it meant it. Send it just before the clock runs out, or at once when it is ticked later than that. */
function useLastSecond({ view, offset }: PhaseProps, ticked: unknown, lock: () => void) {
  const latest = useRef(lock)
  latest.current = lock
  const { endsAt } = view
  const paused = isPaused(view)
  useEffect(() => {
    if (endsAt === null || paused) return
    const t = setTimeout(() => latest.current(), Math.max(0, endsAt - (Date.now() + offset) - 1200))
    return () => clearTimeout(t)
  }, [endsAt, offset, paused, ticked])
}

function TalkLength({ view, send }: { view: PhoneView; send: Send }) {
  return (
    <fieldset className="lengths">
      <legend>Minutes to talk</legend>
      {TALK_MINUTES.map((m) => (
        <button key={m} type="button" aria-pressed={m === view.talkMinutes} onClick={() => send({ type: 'talk-length', minutes: m })}>{m}</button>
      ))}
    </fieldset>
  )
}

function CrewList({ view, send, canRemove }: { view: PhoneView; send: Send; canRemove: boolean }) {
  return (
    <ul className="crew-list">
      {view.players.map((p) => (
        <li key={p.id}>
          <PlayerTag p={p} note={p.id === view.captain ? 'captain' : undefined} />
          {canRemove && p.id !== view.you.id && <Sure sure="Really?" onClick={() => send({ type: 'remove', phaseNo: view.phaseNo, id: p.id })}>Remove</Sure>}
        </li>
      ))}
    </ul>
  )
}

const captainName = (view: PhoneView): string => view.players.find((p) => p.id === view.captain)?.name ?? 'the captain'
const here = (view: PhoneView): number => view.players.filter((p) => p.connected).length
const shortOf = (view: PhoneView): string | null => {
  const missing = MIN_PLAYERS - here(view)
  const [one, more] = view.players.some((p) => p.bot) ? ['player', 'players'] : ['person', 'people']
  return missing > 0 ? `${missing} more ${missing === 1 ? one : more} needed` : null
}

function Lobby({ view, send, problem, sending }: PhaseProps) {
  const captain = view.captain === view.you.id
  const short = shortOf(view)
  return (
    <>
      <main>
        <h1>{captain ? 'You are the captain' : 'You are aboard'}</h1>
        <p>{captain ? 'Nobody else applied. Start when everyone is on the list.' : `${captainName(view)} starts the game. Get comfortable.`}</p>
        {captain && <TalkLength view={view} send={send} />}
        <CrewList view={view} send={send} canRemove={captain} />
        {captain && <FillTable view={view} send={send} />}
        <section className="note-paper rules">
          <h2>How this works</h2>
          <ol className="how">
            <li>Everyone gets a secret card. Three spare cards go in the vats. Some cards are Monsters.</li>
            <li>At night, some people may swap cards. Yours may change while you sleep.</li>
            <li>Talk. Lie if it helps.</li>
            <li>Vote. Whoever gets the most votes goes out of the airlock.</li>
            <li>If a Monster goes out, the crew win. Now and then, every Monster is in the vats. Then the crew win by throwing out nobody.</li>
            <li>The card you hold at the end decides your side.</li>
          </ol>
        </section>
      </main>
      {captain && <Go disabled={!!short} problem={problem} sending={sending} note={asleepText(view.players)} onClick={() => send({ type: 'start', phaseNo: view.phaseNo })}>{short ?? 'Start the round'}</Go>}
    </>
  )
}

function Waiting({ view }: PhaseProps) {
  return (
    <Airlock>
      <h1>You are in next round</h1>
      <p>This one started without you. Watch the main board and judge people.</p>
      <p className="aside">{view.players.filter((p) => p.seat !== null).length} {view.players.some((p) => p.bot) ? 'players' : 'people'} are playing now.</p>
    </Airlock>
  )
}

function DealPhase({ view, send, problem, sending }: PhaseProps) {
  return (
    <>
      <h1>Look at your card</h1>
      <Peek label="Tap to see your card" wholeArea done={view.you.done} secret={() => <CardFace view={view} />}>
        <div className="cover back" aria-hidden="true"><img src="/art/prop/planet.webp" alt="" draggable={false} /></div>
      </Peek>
      <Go done={view.you.done} problem={problem} sending={sending} onClick={() => send({ type: 'ready', phaseNo: view.phaseNo })}>I have seen it</Go>
    </>
  )
}

/** An answer to tick. */
function Choice({ chosen, className = '', tap, children }: { chosen: boolean; className?: string; tap: () => void; children: ReactNode }) {
  return <button type="button" className={`choice ${className}`} aria-pressed={chosen} {...useTap(tap)}>{children}</button>
}

/** `claims`: each name carries the card its player claimed last, as on the main board. */
function PlayerButtons({ view, chosen, tap, claims = false }: { view: PhoneView; chosen: number[]; tap: (seat: number) => void; claims?: boolean }) {
  return view.players.filter((p) => p.seat !== null && p.id !== view.you.id).map((p) => (
    <Choice key={p.id} className={claims ? 'with-claim' : ''} chosen={chosen.includes(p.seat!)} tap={() => tap(p.seat!)}><Badge n={p.badge} bot={p.bot} /><Name>{p.name}</Name>{claims && <em className="note claimed">{claimOf(view.claims, p.seat!)}</em>}</Choice>
  ))
}

/** As many as the question can need: past that, a new tap replaces the oldest. Tapping the other kind starts over. */
function toggle(pick: Pick | null, kind: Pick['kind'], n: number, question: Question): Pick | null {
  const old = pick?.kind !== kind ? [] : pick.kind === 'seats' ? pick.seats : pick.vats
  const list = old.includes(n) ? old.filter((x) => x !== n) : [...old, n].slice(-mostOf(question, kind))
  if (list.length === 0) return null
  return kind === 'seats' ? { kind, seats: list } : { kind, vats: list }
}

function pickText(pick: Pick, view: PhoneView): string {
  return pick.kind === 'seats' ? pick.seats.map(namer(view)).join(' and ') : pick.vats.map(vat).join(' and ')
}

/**
 * The night's question. In a round with the Copycat there are two. The first is the phase `copy`: one player, the same tap
 * for everybody. Once it is locked, only the box shuts and the rest of the page stays as it was, until the 20 seconds are
 * over: from across the room, the one phone that isn't locked yet would be the Copycat's.
 */
function NightPhase(props: PhaseProps) {
  const { view, send, problem, sending } = props
  const [ticked, setTicked] = useState<Pick | null>(null)
  const { you } = view
  const first = view.phase === 'copy'
  const two = copycatOn(view.mix)
  const locked = you.done
  const question = you.question!
  /** What the server has, once it is locked: a later tap must not show a choice it never got. */
  const pick = locked ? you.pick : ticked
  const setPick = (next: Pick | null) => { if (!locked) setTicked(next) }
  const lock = () => { if (pick && !locked) send({ type: 'choose', phaseNo: view.phaseNo, pick }) }
  const players = view.players.filter((p) => p.seat !== null).length
  useLastSecond(props, ticked, () => { if (!locked && pick && answers(question, pick, you.seat!, players)) lock() })
  const secret = () => (
    <div className={`question ${first ? '' : questionSize(view)}`}>
      {you.copied ? <span className="question-who"><Face role={you.copied.card} />You count as {cardName(you.copied.card)}</span>
        : <span className="question-who"><Face role={you.dealt!} />You were dealt {cardName(you.dealt!)}</span>}
      <p>{question.text}</p>
      {you.pick && !first && <p className="aside">Your answer: {pickText(you.pick, view)}.</p>}
    </div>
  )
  return (
    <>
      <h1>{first ? 'Question 1 of 2' : locked ? 'Locked in' : two ? 'Question 2 of 2' : 'Night. Everyone picks.'}</h1>
      {/* The number is on the bar and the cover too: phones that aren't tall have no room for the headline. */}
      <Peek label={first ? 'Tap to read question 1' : two ? 'Tap to read question 2' : 'Tap to read your question'} secret={secret} done={locked}
        box={(first || !locked) && <Cover lines={[first ? 'Question 1' : two ? 'Question 2' : 'Your question']} />}>
        {locked && !first ? <div className="locked"><p>Your answer is in. Look sleepy. Look at your phone again at dawn.</p></div> : (
          <div className={`choices ${players > 7 ? 'many' : ''}`}>
            {!first && <>
              <p className="choices-label"><b>The vats.</b> One spare card in each.</p>
              <div className="vats">
                {[0, 1, 2].map((v) => (
                  <Choice key={v} className="vat" chosen={pick?.kind === 'vats' && pick.vats.includes(v)} tap={() => setPick(toggle(pick, 'vats', v, question))}><VatTank /><span>{vat(v)}</span></Choice>
                ))}
              </div>
            </>}
            <p className="choices-label"><b>The players.</b></p>
            <div className="people">
              <PlayerButtons view={view} chosen={pick?.kind === 'seats' ? pick.seats : []} tap={(s) => setPick(toggle(pick, 'seats', s, question))} />
            </div>
          </div>
        )}
      </Peek>
      <Go done={locked} bright={first ? 'Done. Question 2 comes next.' : undefined} disabled={!pick} problem={problem} sending={sending} onClick={lock}>Lock it in</Go>
    </>
  )
}

/** A card on the list, and where on the screen its monitor hangs. */
interface Asked { role: Role; x: number; y: number }

function MixCard({ role, count, ask }: { role: Role; count: number; ask: (asked: Asked) => void }) {
  const el = useRef<HTMLButtonElement>(null)
  const tap = useTap(() => { const r = el.current!.getBoundingClientRect(); ask({ role, x: r.x + r.width / 2, y: r.y + r.height / 2 }) })
  return (
    <li>
      <button ref={el} type="button" className="mix-card" aria-haspopup="dialog" {...tap}>
        <Face role={role} /><span>{cardName(role)}{count > 1 && <b className="count"> ×{count}</b>}</span>
      </button>
    </li>
  )
}

/**
 * What a card on the list does, for whoever asks. Its monitor comes closer, out of its place on the wall. Everything in it
 * is public, and it is a screen and never paper: paper is what only this player knows. A tap anywhere puts it back.
 * It is always on the page, so it can also close, and it goes by the list alone, never by this phone's own card.
 */
function AboutCard({ asked, open, mix, close }: { asked: Asked; open: boolean; mix: PhoneView['mix']; close: () => void }) {
  const { role, x, y } = asked

  const opened = useRef(0)
  useEffect(() => { if (open) opened.current = Date.now() }, [open])
  /** The second half of a double tap on the card doesn't shut it. */
  const tap = useTap(() => { if (Date.now() - opened.current > 400) close() })
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, close])
  return (
    <div className={`about ${open ? 'open' : ''}`} role="dialog" aria-label={cardName(role)}>
      <button type="button" className="about-shut" aria-label="Close" {...tap} />
      <section className="about-card" style={{ transformOrigin: `calc(50% + ${x}px - 50vw) calc(50% + ${y}px - 50dvh)` }}>
        <div className="about-who"><Face role={role} /><div><h2>{cardName(role)}</h2><SideTag side={sideOf(role)} /></div></div>
        <p>{CARD[role].about}</p>
        {/* What is special about the Safety Officer stands right above. */}
        <p><b>To win:</b> {goalText(role === 'dragger' ? 'crew' : role, mix)}</p>
        <svg className="about-x" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
      </section>
    </div>
  )
}

function TalkPhase({ view, send, offset, problem, sending }: PhaseProps) {
  const [about, setAbout] = useState<'card' | 'suspect' | null>(null)
  const [asked, setAsked] = useState<Asked>({ role: view.mix![0]!.role, x: 0, y: 0 })
  const [asking, setAsking] = useState(false)
  const stopAsking = useCallback(() => setAsking(false), [])
  const machines = hasMachines(view), now = useNow(offset, machines)
  if (about) return <Claiming view={view} about={about} now={now} send={send} problem={problem} close={() => setAbout(null)} />
  const over = machines && nothingToAdd(view, now)
  return (
    <>
      <h1>Talk. Find the Monster.</h1>
      <Peek label="Tap to see what you know" secret={() => <WhatIKnow view={view} />}>
        <div className="talk-body">
          {machines && <><ClaimButtons tap={setAbout} /><WhatTheySaid view={view} now={now} /></>}
          <p>Cards may have moved. You win or lose with the card you hold <b>now</b>.</p>
          {copycatOn(view.mix) && <p>{cardName('copycat')} goes first, and counts as the card it copied. That can be one more Monster. If it came from a vat, it is crew.</p>}
          <h2>Cards in this round</h2>
          <p className="aside">Tap one to see what it does.</p>
          <ul className="mix">
            {view.mix!.map((c) => <MixCard key={c.role} role={c.role} count={c.count} ask={(a) => { setAsked(a); setAsking(true) }} />)}
          </ul>
          <p className="aside">Three of these are in the vats. Now and then, that is every Monster.</p>
        </div>
      </Peek>
      {view.captain === view.you.id
        ? <Go sure="Tap again to vote now" problem={problem} sending={sending} note={over ? 'The machines have nothing to add.' : null} onClick={() => send({ type: 'call-vote', phaseNo: view.phaseNo })}>Call the vote</Go>
        : <footer>{problem && <p className="problem" role="alert">{problem}</p>}<p className="aside">Voting opens when the clock runs out, or when {captainName(view)} says so.</p></footer>}
      <AboutCard asked={asked} open={asking} mix={view.mix} close={stopAsking} />
    </>
  )
}

function VotePhase(props: PhaseProps) {
  const { view, send, problem, sending } = props
  const [seat, setSeat] = useState<number | null>(null)
  const { you } = view
  const lock = () => { if (seat !== null) send({ type: 'vote', phaseNo: view.phaseNo, seat }) }
  useLastSecond(props, seat, () => { if (!you.done) lock() })
  return (
    <>
      <h1>{you.done ? 'Vote locked' : 'Who goes out?'}</h1>
      <Peek label="Tap to see what you know" done={you.done} secret={() => <WhatIKnow view={view} />}>
        {you.done ? <div className="locked"><p>Your vote is in. <span>No take-backs.</span></p></div> : (
          <div className="choices">
            {hasMachines(view) && <p className="nobody-out">To throw out nobody, vote for <b>{nextInLine(view)}</b>.</p>}
            <div className="people">
            {/* A second tap takes the tick back: a ticked name counts when the clock runs out, locked or not. */}
            <PlayerButtons view={view} chosen={seat === null ? [] : [seat]} tap={(s) => setSeat(s === seat ? null : s)} claims={hasMachines(view)} />
          </div>{hasMachines(view) && <WhatTheySaid view={view} now={view.startedAt} />}</div>
        )}
      </Peek>
      <Go done={you.done} disabled={seat === null} problem={problem} sending={sending} onClick={lock}>Lock my vote</Go>
    </>
  )
}

/** What the main board is doing, until it has named the winner. */
function nowShowing(r: RoundResult, at: number): string | null {
  const beats = beatsFor(r)
  return at < beats.film ? 'The votes are being read out.' : at < beats.out ? 'The cameras saw everything.' : at < beats.ending ? 'Time for the airlock.' : null
}
function WatchTv({ line }: { line: string }) {
  return <Airlock><h1>Check out the main board</h1><p>{line}</p></Airlock>
}

const CountsAs = ({ card, r }: { card: Role; r: RoundResult }) => { const words = countsText(card, r); return words && <em className="counts">{words}</em> }

function ResultPhase({ view, send, problem, sending }: PhaseProps) {
  const r = view.result!
  const me = r.seats.find((s) => s.id === view.you.id)
  const captain = view.captain === view.you.id
  const short = shortOf(view)
  return (
    <>
      <img className={`room-art ${captain ? 'short' : ''}`} src={endArt(endOf(r.winner, r.why, me, r.copied))} alt="" />
      <main>
        <h1 className="verdict">{me ? (me.won ? 'You win' : 'You lose') : winnerText(r)}</h1>
        <p>{me && <b>{winnerText(r)}. </b>}{whyText(r)}</p>
        {me && (
          <div className="then-now">
            <span className="arrow">{movedText(me.moved, me.dealt, me.final)}</span>
            <figure><figcaption>Dealt</figcaption><Face role={me.dealt} as={copyOf(me.dealt, r)} /><strong>{cardName(me.dealt)}</strong><CountsAs card={me.dealt} r={r} /><SideTag side={sideOf(countsAs(me.dealt, r.copied))} /></figure>
            <figure><figcaption>At the end</figcaption><Face role={me.final} as={copyOf(me.final, r)} /><strong>{cardName(me.final)}</strong><CountsAs card={me.final} r={r} /><SideTag side={sideOf(countsAs(me.final, r.copied))} /></figure>
          </div>
        )}
        {captain ? (
          <>
            <TalkLength view={view} send={send} />
            <CrewList view={view} send={send} canRemove />
            <FillTable view={view} send={send} />
            <Sure className="plain" sure="Tap again to go back" onClick={() => send({ type: 'back-to-lobby', phaseNo: view.phaseNo })}>Back to the lobby</Sure>
          </>
        ) : <p className="aside">{captainName(view)} starts the next round. The main board shows what really happened.</p>}
      </main>
      {captain && <Go disabled={!!short} problem={problem} sending={sending} sure="Tap again to deal" note={asleepText(view.players)} onClick={() => send({ type: 'next', phaseNo: view.phaseNo })}>{short ?? 'Next round'}</Go>}
    </>
  )
}

/**
 * Every card, face, place and thing a phone will need, fetched at the start and kept on the page. A picture nobody holds may
 * be thrown away, and then a peek waits for it, and asks the laptop for that one card by name.
 */
const KEPT = [
  ...Object.values(CARD_ART), ...Object.values(FACE_ART), ...ENDS.map(endArt),
  ...['scene/cardroom', 'scene/deal-phone', 'scene/night-phone', 'scene/phone-mess', 'scene/phone-court', 'scene/phone-airlock', 'prop/note', 'prop/cardback', 'prop/planet', 'prop/bigbutton', 'prop/screen', 'prop/vat', 'prop/monitor', 'prop/clockface', 'prop/scanner', 'scene/phone-suitroom'].map((art) => `/art/${art}.webp`),
]
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
    <div hidden>{KEPT.map((src) => <img key={src} src={src} alt="" />)}</div>
  </StrictMode>,
)
