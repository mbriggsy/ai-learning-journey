import { StrictMode, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CARD, MIN_PLAYERS } from '../game/roles'
import type { Pick } from '../game/questions'
import { TALK_MINUTES } from '../game/round'
import { ROOM_CODE, type FromScreen, type ToScreen } from '../server/messages'
import type { PhoneView } from '../server/views'
import { BEATS } from './beats'
import { Link, type LinkState } from './link'
import { Badge, CardBack, Clock, Drip, Face, Name, PlayerTag, preload, SideTag, sideOf, useNow } from './parts'
import { cardName, cardNow, learnedText, namer, vat, WINNER, whyText } from './words'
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
type Send = (m: FromScreen) => void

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
  const link = useRef<Link | null>(null)

  useEffect(() => {
    const hear = (m: ToScreen) => {
      switch (m.type) {
        case 'no-room': setWhere('no-room'); break
        case 'not-joined': setView(null); setRemoved(m.removed); setWhere('not-joined'); break
        case 'problem': setProblem({ text: m.text }); break
        // One message holds everything this phone knows, so an old secret can't sit beside a new phase.
        case 'phone-view': setOffset(m.now - Date.now()); setView(m.view); setWhere('in'); break
      }
    }
    setState('connecting')
    const l = new Link(code, { type: 'phone', token: tokenFor(code) }, 20, hear, setState)
    link.current = l
    return () => l.close()
  }, [code, tab])

  useEffect(() => {
    if (!problem) return
    const t = setTimeout(() => setProblem(null), 4500)
    return () => clearTimeout(t)
  }, [problem])
  useEffect(() => setProblem(null), [view?.phaseNo])

  const send: Send = (m) => { if (!link.current?.send(m)) setProblem({ text: 'Still finding the station. Try that again in a second.' }) }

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
      <Game view={view} offset={offset} send={send} problem={problem?.text} />
      {state === 'connecting' && <p className="banner" role="status">Finding the station again…</p>}
    </>
  )
}

// --- Getting in ---------------------------------------------------------------------------------

function Notice({ title, text, button, tap }: { title: string; text: string; button?: string; tap?: () => void }) {
  return (
    <div className="phone lobby door">
      <div className="door-body notice"><img src="/art/win-nobody.webp" alt="" /><h1>{title}</h1><p>{text}</p></div>
      {button && <footer><button className="go" onClick={tap}>{button}</button></footer>}
    </div>
  )
}

function CodeForm({ enter, wrong }: { enter: (code: string) => void; wrong?: string }) {
  const [text, setText] = useState('')
  const ok = ROOM_CODE.test(text)
  return (
    <form className="phone lobby door" onSubmit={(e: FormEvent) => { e.preventDefault(); if (ok) enter(text) }}>
      <img className="title-art" src="/art/title.webp" alt="Something Ate Gary" />
      <div className="door-body">
        <label htmlFor="code">Four letters on the TV</label>
        <input id="code" className="code-input" value={text} maxLength={4} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
          onChange={(e) => setText(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
        {wrong && <p className="problem" role="alert">No room called {wrong}. Check the TV.</p>}
      </div>
      <footer><button className="go" disabled={!ok}>Find the room</button></footer>
    </form>
  )
}

function NameForm({ code, removed, problem, send }: { code: string; removed: boolean; problem?: string | undefined; send: Send }) {
  const [name, setName] = useState('')
  return (
    <form className="phone lobby door" onSubmit={(e: FormEvent) => { e.preventDefault(); if (name.trim()) send({ type: 'join', name }) }}>
      <img className="title-art" src="/art/title.webp" alt="Something Ate Gary" />
      <div className="door-body">
        {removed && <p className="aside">The captain took you off the crew list. You may sign on again.</p>}
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={12} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setName(e.target.value)} />
        {problem ? <p className="problem" role="alert">{problem}</p> : <p className="aside">Room {code}. Up to 12 letters.</p>}
      </div>
      <footer><button className="go" disabled={!name.trim()}>Come aboard</button></footer>
    </form>
  )
}

// --- Holding to look ----------------------------------------------------------------------------

/**
 * Secrets show only while a finger (or mouse button, or the space bar) is down, and are not on the page otherwise.
 * The same bar, in the same place, in every phase, for every card.
 */
function Peek({ label, secret, children, wholeArea = false }: { label: string; secret: () => ReactNode; children: ReactNode; wholeArea?: boolean }) {
  const [held, setHeld] = useState(false)
  const pointer = useRef<number | null>(null)

  useEffect(() => {
    if (!held) return
    const hide = () => { pointer.current = null; setHeld(false) }
    const lift = (e: PointerEvent) => { if (pointer.current === null || e.pointerId === pointer.current) hide() }
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', lift)
    window.addEventListener('blur', hide)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', lift)
      window.removeEventListener('blur', hide)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [held])

  const hold = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 || pointer.current !== null) return
      pointer.current = e.pointerId
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* the finger is already gone */ }
      setHeld(true)
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
  return (
    <>
      <div className={`stage ${wholeArea ? 'holdable' : ''}`} {...(wholeArea ? hold : {})}>
        {children}
        {held && <div className="secret">{secret()}</div>}
      </div>
      <button type="button" className={`hold ${held ? 'held' : ''}`} {...hold}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setHeld(true) } }}
        onKeyUp={() => { if (pointer.current === null) setHeld(false) }}>
        <Thumb />{held ? 'Let go to hide' : label}
      </button>
    </>
  )
}

function Thumb() {
  return (
    <svg className="thumb" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 9a7.500 7.500 0 0 1 14 0c.7 2 .6 5 .3 7M8 20.500C7 17 6.800 14 7.300 11.500a4.800 4.800 0 0 1 9.400 0c.5 3 .3 6-.5 9M12 11.500c.4 3.500.2 7-.6 10M4 14c0 1.500.2 3 .6 4.500" />
    </svg>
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
      <Face role={role} />
      <h2>{cardName(role)}</h2>
      <SideTag side={sideOf(role)} />
      <p>{CARD[role].power}</p>
      <p><b>To win:</b> {CARD[role].goal}</p>
    </div>
  )
}

const WHAT_I_KNOW = ['You were dealt', 'In the night', 'Your card now']
function WhatIKnow({ view }: { view: PhoneView }) {
  const role = view.you.dealt!
  const now = cardNow(view.mix, view.you)
  return (
    <div className="know">
      <section className="know-card">
        <Face role={role} />
        <div><h3>{WHAT_I_KNOW[0]}</h3><strong>{cardName(role)}</strong><SideTag side={sideOf(role)} /></div>
      </section>
      <section><h3>{WHAT_I_KNOW[1]}</h3><p>{learnedText(view.you, namer(view))}</p></section>
      <section><h3>{WHAT_I_KNOW[2]}</h3><strong>{now.headline}</strong><p>{now.detail}</p></section>
    </div>
  )
}

// --- The game -----------------------------------------------------------------------------------

interface PhaseProps { view: PhoneView; send: Send; problem?: string | undefined }

function Game({ view, offset, send, problem }: PhaseProps & { offset: number }) {
  const me = view.players.find((p) => p.id === view.you.id)
  const now = useNow(offset, view.phase === 'result')
  const watchTv = view.phase === 'result' && now < view.startedAt + BEATS.ending
  const props = { view, send, problem }
  return (
    <div className={`phone ${view.phase}`} key={view.phaseNo}>
      <header>
        {me && <PlayerTag p={{ ...me, connected: true }} />}
        <Clock endsAt={view.endsAt} offset={offset} />
        <span className="room">{view.code}</span>
      </header>
      {view.phase === 'lobby' ? <Lobby {...props} />
        : view.you.seat === null && view.phase !== 'result' ? <Waiting {...props} />
          : view.phase === 'deal' ? <DealPhase {...props} />
            : view.phase === 'night' ? <NightPhase {...props} />
              : view.phase === 'dawn' ? <DawnPhase {...props} />
                : view.phase === 'talk' ? <TalkPhase {...props} />
                  : view.phase === 'vote' ? <VotePhase {...props} />
                    : watchTv ? <WatchTv /> : <ResultPhase {...props} />}
    </div>
  )
}

/** The big button. Once the server has heard, it says so; nothing on it ever depends on the card. */
function Go({ children, done, disabled, onClick, problem }: { children: ReactNode; done?: boolean; disabled?: boolean; onClick: () => void; problem?: string | undefined }) {
  return (
    <footer>
      {problem && !done && <p className="problem" role="alert">{problem}</p>}
      <button type="button" className="go" disabled={done || disabled} onClick={onClick}>{done ? 'Done. Waiting for the rest.' : children}</button>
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
  return <button type="button" className={`${className} ${asked ? 'asked' : ''}`} onClick={() => { if (asked) onClick(); setAsked(!asked) }}>{asked ? sure : children}</button>
}

function TalkLength({ view, send }: PhaseProps) {
  return (
    <fieldset className="lengths">
      <legend>Minutes to talk</legend>
      {TALK_MINUTES.map((m) => (
        <button key={m} type="button" aria-pressed={m === view.talkMinutes} onClick={() => send({ type: 'talk-length', minutes: m })}>{m}</button>
      ))}
    </fieldset>
  )
}

function CrewList({ view, send, canRemove }: PhaseProps & { canRemove: boolean }) {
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
  return missing > 0 ? `${missing} more ${missing === 1 ? 'person' : 'people'} needed` : null
}

function Lobby({ view, send, problem }: PhaseProps) {
  const captain = view.captain === view.you.id
  const short = shortOf(view)
  return (
    <>
      <main>
        <h1>{captain ? 'You are the captain' : 'You are aboard'}</h1>
        <p>{captain ? 'Nobody else applied. Start when everyone is on the list.' : `${captainName(view)} starts the game. Get comfortable.`}</p>
        {captain && <TalkLength view={view} send={send} />}
        <CrewList view={view} send={send} canRemove={captain} />
        <h2>How this works</h2>
        <ol className="how">
          <li>Everyone gets a secret card. Some are Monsters.</li>
          <li>At night, some people swap cards. Yours may change while you sleep.</li>
          <li>Talk. Lie if it helps.</li>
          <li>Vote someone out of the airlock. Your card at the end decides your side.</li>
        </ol>
      </main>
      {captain && <Go disabled={!!short} problem={problem} onClick={() => send({ type: 'start', phaseNo: view.phaseNo })}>{short ?? 'Start the round'}</Go>}
    </>
  )
}

function Waiting({ view }: PhaseProps) {
  return (
    <main className="middle">
      <img src="/art/win-nobody.webp" alt="" />
      <h1>You are in next round</h1>
      <p>This one started without you. Watch the TV and judge people.</p>
      <p className="aside">{view.players.filter((p) => p.seat !== null).length} people are playing now.</p>
    </main>
  )
}

function DealPhase({ view, send, problem }: PhaseProps) {
  return (
    <>
      <h1>Look at your card</h1>
      <Peek label="Hold to see your card" wholeArea secret={() => <CardFace view={view} />}>
        <div className="cover back"><CardBack /></div>
      </Peek>
      <Go done={view.you.done} problem={problem} onClick={() => send({ type: 'ready', phaseNo: view.phaseNo })}>I have seen it</Go>
    </>
  )
}

function PlayerButtons({ view, chosen, tap }: { view: PhoneView; chosen: number[]; tap: (seat: number) => void }) {
  return view.players.filter((p) => p.seat !== null && p.id !== view.you.id).map((p) => (
    <button key={p.id} type="button" className="choice" aria-pressed={chosen.includes(p.seat!)} onClick={() => tap(p.seat!)}>
      <Badge n={p.badge} /><Name>{p.name}</Name>
    </button>
  ))
}

/** Up to two of a kind. Tapping the other kind starts over. The same for every card, whatever it was asked. */
function toggle(pick: Pick | null, kind: Pick['kind'], n: number): Pick | null {
  const old = pick?.kind !== kind ? [] : pick.kind === 'seats' ? pick.seats : pick.vats
  const list = old.includes(n) ? old.filter((x) => x !== n) : [...old, n].slice(-2)
  if (list.length === 0) return null
  return kind === 'seats' ? { kind, seats: list } : { kind, vats: list }
}

function pickText(pick: Pick, view: PhoneView): string {
  return pick.kind === 'seats' ? pick.seats.map(namer(view)).join(' and ') : pick.vats.map(vat).join(' and ')
}

function Locked({ art, children }: { art: string; children: ReactNode }) {
  return <div className="locked"><img src={`/art/${art}.webp`} alt="" /><p>{children}</p></div>
}

function NightPhase({ view, send, problem }: PhaseProps) {
  const [pick, setPick] = useState<Pick | null>(null)
  const { you } = view
  const locked = you.done
  const secret = () => (
    <div className="question">
      <span className="question-who"><Face role={you.dealt!} />You were dealt {cardName(you.dealt!)}</span>
      <p>{you.question!.text}</p>
      {you.pick && <p className="aside">Your answer: {pickText(you.pick, view)}.</p>}
    </div>
  )
  return (
    <>
      <h1>{locked ? 'Locked in' : 'Night. Everyone picks.'}</h1>
      <Peek label="Hold to read your question" secret={secret}>
        {locked ? <Locked art="night">Your answer is in. Look sleepy.</Locked> : (
          <div className="choices">
            <p className="choices-label">Read your question, then tap your answer.</p>
            <div className="vats">
              {[0, 1, 2].map((v) => (
                <button key={v} type="button" className="choice vat" aria-pressed={pick?.kind === 'vats' && pick.vats.includes(v)} onClick={() => setPick(toggle(pick, 'vats', v))}>{vat(v)}</button>
              ))}
            </div>
            <div className="people">
              <PlayerButtons view={view} chosen={pick?.kind === 'seats' ? pick.seats : []} tap={(s) => setPick(toggle(pick, 'seats', s))} />
            </div>
          </div>
        )}
      </Peek>
      <Go done={locked} disabled={!pick} problem={problem} onClick={() => pick && send({ type: 'choose', phaseNo: view.phaseNo, pick })}>Lock it in</Go>
    </>
  )
}

function DawnPhase({ view, send, problem }: PhaseProps) {
  return (
    <>
      <h1>You may have changed</h1>
      <Peek label="Hold to see what you know" wholeArea secret={() => <WhatIKnow view={view} />}>
        <Cover lines={WHAT_I_KNOW} />
      </Peek>
      <Go done={view.you.done} problem={problem} onClick={() => send({ type: 'got-it', phaseNo: view.phaseNo })}>Got it</Go>
    </>
  )
}

function TalkPhase({ view, send }: PhaseProps) {
  return (
    <>
      <h1>Talk. Find the Monster.</h1>
      <Peek label="Hold to see what you know" secret={() => <WhatIKnow view={view} />}>
        <div className="talk-body">
          <p>You win or lose with the card you hold <b>now</b>, not the one you were dealt.</p>
          <h2>Cards in this round</h2>
          <ul className="mix">
            {view.mix!.map((c) => <li key={c.role}><Face role={c.role} /><span>{cardName(c.role)}{c.count > 1 && <b> ×{c.count}</b>}</span></li>)}
          </ul>
          <p className="aside">Three of these are in the vats.</p>
        </div>
      </Peek>
      <footer>
        {view.captain === view.you.id
          ? <Sure className="go" sure="Tap again to vote now" onClick={() => send({ type: 'call-vote', phaseNo: view.phaseNo })}>Call the vote</Sure>
          : <p className="aside">Voting opens when the clock runs out, or when {captainName(view)} says so.</p>}
      </footer>
    </>
  )
}

function VotePhase({ view, send, problem }: PhaseProps) {
  const [seat, setSeat] = useState<number | null>(null)
  const { you } = view
  return (
    <>
      <h1>{you.done ? 'Vote locked' : 'Who goes out?'}</h1>
      <Peek label="Hold to see what you know" secret={() => <WhatIKnow view={view} />}>
        {you.done ? <Locked art="vote">Your vote is in. No take-backs.</Locked> : (
          <div className="choices"><div className="people">
            <PlayerButtons view={view} chosen={seat === null ? [] : [seat]} tap={setSeat} />
          </div></div>
        )}
      </Peek>
      <Go done={you.done} disabled={seat === null} problem={problem} onClick={() => seat !== null && send({ type: 'vote', phaseNo: view.phaseNo, seat })}>Lock my vote</Go>
    </>
  )
}

function WatchTv() {
  return <main className="middle"><img src="/art/talk.webp" alt="" /><h1>Look at the TV</h1><p>The votes are being read out.</p></main>
}

function ResultPhase({ view, send, problem }: PhaseProps) {
  const r = view.result!
  const me = r.seats.find((s) => s.id === view.you.id)
  const captain = view.captain === view.you.id
  const short = shortOf(view)
  return (
    <>
      <main>
        {!captain && <img className="win-art" src={`/art/win-${r.winner}.webp`} alt="" />}
        <h1 className="verdict">{me ? (me.won ? 'You win' : 'You lose') : WINNER[r.winner]}</h1>
        <p>{me && <b>{WINNER[r.winner]}. </b>}{whyText(r)}</p>
        {me && (
          <div className="then-now">
            <span className="arrow">{me.dealt === me.final ? 'Your card never moved' : 'Your card was swapped'}</span>
            <figure><figcaption>Dealt</figcaption><Face role={me.dealt} /><strong>{cardName(me.dealt)}</strong><SideTag side={sideOf(me.dealt)} /></figure>
            <figure><figcaption>At the end</figcaption><Face role={me.final} /><strong>{cardName(me.final)}</strong><SideTag side={sideOf(me.final)} /></figure>
          </div>
        )}
        {captain ? (
          <>
            <TalkLength view={view} send={send} />
            <CrewList view={view} send={send} canRemove />
            <Sure className="plain" sure="Tap again to go back" onClick={() => send({ type: 'back-to-lobby', phaseNo: view.phaseNo })}>Back to the lobby</Sure>
          </>
        ) : <p className="aside">{captainName(view)} starts the next round. The TV shows what really happened.</p>}
      </main>
      {captain && <Go disabled={!!short} problem={problem} onClick={() => send({ type: 'next', phaseNo: view.phaseNo })}>{short ?? 'Next round'}</Go>}
    </>
  )
}

preload()
new Image().src = '/art/win-nobody.webp' // for the screen that says the connection is gone
createRoot(document.getElementById('app')!).render(<StrictMode><App /><div className="slime-top"><Drip /></div></StrictMode>)
