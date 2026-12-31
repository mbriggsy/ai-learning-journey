import { StrictMode, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { QRCodeSVG } from 'qrcode.react'
import { CARD, MAX_PLAYERS, MIN_PLAYERS } from '../game/roles'
import { ROOM_CODE } from '../server/messages'
import type { PublicView, RoundResult } from '../server/views'
import { CARD_ART } from './art'
import { beatsFor, voteLands } from './beats'
import { Link, type LinkState } from './link'
import { Badge, CardBack, Clock, Drip, Face, isPaused, Name, PauseMark, PlayerTag, secondsLeft, SideMark, SideTag, sideOf, useNow, useRoundNow } from './parts'
import { asleepText, bare, both, cardName, eventText, namer, vat, WINNER, whyText } from './words'
import './tv.css'

/** The TV makes the room, and keeps its code in the address, so a refresh comes back to the same one. */
function roomCode(): string {
  const url = new URL(location.href)
  const old = url.searchParams.get('room')?.toUpperCase() ?? ''
  if (ROOM_CODE.test(old)) return old
  // No vowels, so it can't spell anything.
  const code = [...crypto.getRandomValues(new Uint32Array(4))].map((n) => 'BCDFGHJKLMNPQRSTVWXZ'[n % 20]).join('')
  url.searchParams.set('room', code)
  history.replaceState(null, '', url)
  return code
}
const code = roomCode()

/** Opened as "localhost", the TV page must still send phones to the laptop's Wi-Fi address. */
function phoneOrigin(laptop: string | null): string {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  return local && laptop ? `http://${laptop}${location.port ? `:${location.port}` : ''}` : location.origin
}

/** Nobody touches the laptop during a game, so it would doze off. Browsers only allow this on localhost or https. */
function useStayAwake() {
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null
    const ask = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      navigator.wakeLock.request('screen').then((l) => { lock = l }, () => { /* low battery, or not allowed: the README covers it */ })
    }
    ask()
    document.addEventListener('visibilitychange', ask) // the browser drops it whenever the page is hidden
    return () => { document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}) }
  }, [])
}

function App() {
  useStayAwake()
  const [state, setState] = useState<LinkState>('connecting')
  const [view, setView] = useState<PublicView | null>(null)
  const [laptop, setLaptop] = useState<string | null>(null)
  const [offset, setOffset] = useState(0)
  const link = useRef<Link | null>(null)

  useEffect(() => {
    const l = new Link(code, { type: 'tv' }, 40, (m) => {
      if (m.type !== 'tv-view') return
      setOffset(m.now - Date.now())
      setLaptop(m.laptop)
      setView(m.view)
    }, setState)
    link.current = l
    return () => l.close()
  }, [])

  if (state === 'lost') {
    return (
      <div className="tv lost">
        <h1>The station went quiet</h1>
        <p>Is the game still running on the laptop? The round is being kept.</p>
        <button onClick={() => link.current?.again()}>Reconnect</button>
      </div>
    )
  }
  if (!view) return <div className="tv lost"><h1>One moment</h1><p>Waking the station.</p></div>
  return (
    <>
      <Screen view={view} offset={offset} origin={phoneOrigin(laptop)} />
      {isPaused(view) && <PausedSign view={view} />}
      {state === 'connecting' && <p className="banner" role="status">Finding the station again…</p>}
    </>
  )
}

interface Props { view: PublicView; offset: number }

function Screen({ view, offset, origin }: Props & { origin: string }) {
  switch (view.phase) {
    case 'lobby': return <Lobby view={view} origin={origin} />
    case 'deal': return <DealScreen view={view} offset={offset} />
    case 'night': return <NightScreen view={view} offset={offset} />
    case 'talk': return <TalkScreen view={view} offset={offset} />
    case 'vote': return <VoteScreen view={view} offset={offset} />
    case 'result': return <ResultScreen view={view} offset={offset} />
  }
}

/** Hung over the picture or the headline. The clock, the names and the list of cards stay readable around it. */
function PausedSign({ view }: { view: PublicView }) {
  return (
    <section className={`paused-sign panel on-${view.phase}`} role="status">
      <h1><PauseMark />Paused</h1>
      <p>Nobody eats anybody.</p>
      <p className="how">You can still look and answer on your phone. Anyone can tap their clock to start it again.</p>
    </section>
  )
}

/** Everyone, in join order. Says who is asleep or waiting; never who has finished. */
function Crew({ view }: { view: PublicView }) {
  return (
    <ul className={`crew ${view.players.length > 4 ? 'many' : ''}`}>
      {view.players.map((p) => (
        <li key={p.id}><PlayerTag p={p} note={view.phase !== 'lobby' && p.seat === null ? 'next round' : p.id === view.captain ? 'captain' : undefined} /></li>
      ))}
    </ul>
  )
}

function MixList({ view }: { view: PublicView }) {
  const total = view.mix!.reduce((n, c) => n + c.count, 0)
  return (
    <section className="mix panel">
      <h2>The {total} cards in this round</h2>
      <ul>
        {view.mix!.map((c) => (
          <li key={c.role}>
            <Face role={c.role} />
            <div>
              <span className="mix-name"><strong>{cardName(c.role)}{c.count > 1 && <span className="times"> ×{c.count}</span>}</strong><SideTag side={sideOf(c.role)} /></span>
              <p>{CARD[c.role].power}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mix-foot">Everyone was dealt one of these, face down. The three left over are in the vats. Now and then, that is every Monster.</p>
    </section>
  )
}

function Lobby({ view, origin }: { view: PublicView; origin: string }) {
  const n = view.players.filter((p) => p.connected).length
  const captain = view.players.find((p) => p.id === view.captain)
  return (
    <div className="tv lobby">
      <img className="title-art panel" src="/art/title.webp" alt="Something Ate Gary" />
      <section className="join panel">
        <h2>Point your phone here</h2>
        <div className="qr"><QRCodeSVG value={`${origin}/?room=${view.code}`} marginSize={2} size={512} bgColor="#fff3d6" fgColor="#1a1029" /></div>
        <p>or open <b className="address">{origin}</b> and type</p>
        <strong className="code">{view.code}</strong>
      </section>
      <section className="aboard">
        <h2>
          {n === 0 ? 'Nobody is aboard. The station is patient.'
            : n < MIN_PLAYERS ? `${n} aboard. ${MIN_PLAYERS - n} more needed.`
              : `${n} aboard. ${captain ? `${captain.name} can start the game.` : ''}`}
        </h2>
        {view.players.length > 0 ? <Crew view={view} /> : <p>{MIN_PLAYERS} to {MAX_PLAYERS} people. Something on this ship ate Gary, and now it looks like one of you.</p>}
      </section>
    </div>
  )
}

function DealScreen({ view, offset }: Props) {
  return (
    <div className="tv deal split">
      <div className="lead">
        <Clock view={view} offset={offset} />
        <h1>Look at your card</h1>
        <p>It is on your phone. Tap the bar to see it. Tap again to hide it.</p>
        <p>Don’t show anyone. Not even the person you came with.</p>
        {view.players.length <= 8 && <div className="fan" aria-hidden="true"><CardBack /><CardBack /><CardBack /></div>}
        <Crew view={view} />
      </div>
      <MixList view={view} />
    </div>
  )
}

function NightScreen({ view, offset }: Props) {
  return (
    <div className="tv night">
      <img className="scene" src="/art/night.webp" alt="" />
      <Clock view={view} offset={offset} />
      <div className="caption">
        <h1>Night. Everyone picks at once.</h1>
        <p>Tap the bar on your phone to read your question. Then tap your answer and lock it in.</p>
        <Crew view={view} />
      </div>
    </div>
  )
}

/** How long the talk opens with the morning. It asks everyone to look at once, so nobody's peek stands out. */
const MORNING = 20_000

/** The argument, in five groups that shove and point on their own. Left, top, width and height in a 1920 by 1080 picture. */
const SHOUTING = { pair: [183, 263, 302, 517], goo: [581, 223, 422, 502], fan: [440, 282, 291, 460], right: [906, 295, 368, 608], chief: [15, 322, 411, 569] } as const

/** One monitor for each kind of card in the round. What each card does was on the board when they were dealt. */
function Monitors({ view }: { view: PublicView }) {
  const mix = view.mix!
  return (
    <section className="mix panel">
      <h2>The {mix.reduce((n, c) => n + c.count, 0)} cards in this round</h2>
      <ul style={{ '--rows': Math.ceil(mix.length / 2) } as CSSProperties}>
        {mix.map((c) => (
          <li key={c.role} className={`on-${sideOf(c.role)}`}>
            <span className="glass"><img src={CARD_ART[c.role]} alt="" /></span>
            <i className="mark"><SideMark side={sideOf(c.role)} /></i>
            {c.count > 1 && <b className="times">×{c.count}</b>}
            <strong className="tape">{bare(c.role)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

function TalkScreen({ view, offset }: Props) {
  const now = useRoundNow(view, offset)
  const wake = secondsLeft(view.endsAt!, now) <= 10
  const morning = !wake && now - view.startedAt < MORNING
  return (
    <div className={`tv talk painted ${wake ? 'wake' : ''} ${morning ? 'morning' : ''}`}>
      <div className="scene" aria-hidden="true">
        {morning ? <><img className="room" src="/art/scene/morning.webp" alt="" /><i className="spark" /></> : (
          <>
            <img className="room" src="/art/scene/talk-room.webp" alt="" />
            <i className="lamp" />
            {Object.entries(SHOUTING).map(([who, [x, y, w, h]]) => (
              <img key={who} className={`who who-${who}`} src={`/art/scene/talk-${who}.webp`} alt="" style={{ left: `${x / 20}rem`, top: `${y / 20}rem`, width: `${w / 20}rem`, height: `${h / 20}rem` }} />
            ))}
          </>
        )}
      </div>
      <div className="hanging-clock"><Clock view={view} offset={offset} /></div>
      <section className="sign panel">
        {wake ? <><h1>Wake your phones</h1><p>The vote is about to open.</p></>
          : morning ? <><h1>Morning, everyone</h1><p>You may be someone else now. Check your phones.</p></>
          : <><h1>Find the Monster</h1><p>What were you dealt? What did you do? Who went quiet?</p></>}
      </section>
      <Monitors view={view} />
      <Crew view={view} />
    </div>
  )
}

function VoteScreen({ view, offset }: Props) {
  return (
    <div className="tv vote split">
      <div className="lead">
        <Clock view={view} offset={offset} />
        <h1>Vote. Who goes out of the airlock?</h1>
        <p><b>Wake your phones.</b> You can’t pick yourself.</p>
        <p>Most votes goes out. So does everyone tied. If nobody gets two votes, nobody goes.</p>
        <p><b>Every Monster in the vats?</b> Then throw out nobody: everyone votes to their left.</p>
        <Crew view={view} />
      </div>
      <img className="panel side-art" src="/art/vote.webp" alt="" />
    </div>
  )
}

// --- The result, in three beats -----------------------------------------------------------------

function ResultScreen({ view, offset }: Props) {
  const now = useNow(offset)
  const at = now - view.startedAt
  const r = view.result!
  const beats = beatsFor(r.seats.length)
  return at < beats.out ? <Votes r={r} at={at} /> : at < beats.ending ? <Out r={r} /> : <Ending view={view} r={r} />
}

type SeatResult = RoundResult['seats'][number]
/** Columns that fill the row, whether there are three of you or ten. */
const columns = (n: number, oneRow: number) => ({ '--cols': n <= oneRow ? n : Math.ceil(n / 2) }) as CSSProperties
const Who = ({ s }: { s: SeatResult }) => <span className="player"><Badge n={s.badge} /><Name>{s.name}</Name></span>

/** The votes land one at a time, in seat order. Who goes out, and who never voted, shows once the last one is down. */
function Votes({ r, at }: { r: RoundResult; at: number }) {
  const voters = r.seats.filter((s) => s.vote !== null)
  const landed = at >= voteLands(voters.length - 1)
  const down = voters.filter((_, i) => at >= voteLands(i))
  const silent = landed ? r.seats.filter((s) => s.vote === null).map((s) => s.name) : []
  const got = r.seats.map((s, seat) => ({ s, from: down.filter((v) => v.vote === seat) }))
  return (
    <div className={`tv vote votes ${landed ? 'landed' : ''}`}>
      <div className="judge"><img className="panel" src="/art/vote.webp" alt="" /><h1>The votes</h1></div>
      <ul className={r.seats.length > 6 ? 'many' : ''} style={columns(r.seats.length, 3)}>
        {got.map(({ s, from }) => (
          <li key={s.id} className={`panel ${landed && s.out ? 'leader' : ''}`}>
            <Who s={s} />
            <span className="count-line"><strong className="count">{from.length}</strong>{landed && s.out && <b className="tag">Out</b>}</span>
            {/* A pile-on gets numbers only: every number is beside its name on this screen. */}
            <span className="voters">{from.map((v) => <span key={v.id} className="voter"><Badge n={v.badge} />{from.length < (r.seats.length > 6 ? 3 : 4) && <Name>{v.name}</Name>}</span>)}</span>
          </li>
        ))}
      </ul>
      {silent.length > 0 && <p>Did not vote: {both(silent)}.</p>}
    </div>
  )
}

function Out({ r }: { r: RoundResult }) {
  const out = r.seats.filter((s) => s.out)
  return (
    <div className="tv out">
      <h1>{out.length ? 'Out of the airlock' : 'Nobody goes out'}</h1>
      {out.length === 0 ? <><img className="panel" src="/art/win-nobody.webp" alt="" /><p>Nobody got two votes. The airlock is disappointed.</p></> : (
        <ul className={out.length > 2 ? 'many' : ''}>
          {out.map((s) => (
            <li key={s.id} className="panel">
              <Face role={s.final} />
              <div><Who s={s} /><p>was</p><strong>{cardName(s.final)}</strong><SideTag side={sideOf(s.final)} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Ending({ view, r }: { view: PublicView; r: RoundResult }) {
  const name = (seat: number) => r.seats[seat]?.name ?? namer(view)(seat)
  const captain = view.players.find((p) => p.id === view.captain)
  const many = r.seats.length > 4
  const story = r.events.map((e) => eventText(e, name))
  const length = story.join('').length
  const awake = view.players.filter((p) => p.connected).length
  const short = MIN_PLAYERS - awake
  return (
    <div className={`tv ending ${many ? 'many' : ''}`}>
      <section className="win panel">
        <img src={`/art/win-${r.winner}.webp`} alt="" />
        <div><h1>{WINNER[r.winner]}</h1><p>{whyText(r)}</p></div>
      </section>
      <section className="story panel">
        <h2>What really happened in the night</h2>
        {story.length ? <ol className={length > 480 ? 'longest' : length > 330 ? 'long' : length < 200 ? 'short' : ''}>{story.map((line, i) => <li key={i}>{line}</li>)}</ol> : <p>Nothing. Everyone slept.</p>}
      </section>
      <ul className="cards" style={columns(r.seats.length, 4)}>
        {r.seats.map((s) => (
          <li key={s.id} className={`panel ${s.won ? 'won' : ''}`}>
            <Who s={s} />
            <Swap from={s.dealt} to={s.final} />
            <span className="tags">
              {s.moved !== 'stayed' && <b className="tag swapped">{s.moved === 'swapped' ? 'Swapped' : 'Swapped ×2'}</b>}
              {s.out && <b className="tag">Out</b>}
              {s.won && <b className="tag star">★ Won</b>}
            </span>
          </li>
        ))}
      </ul>
      <section className="vat-row panel">
        {r.vats.dealt.map((c, i) => (
          <div key={i}>
            <b>{vat(i)}{r.vats.moved[i] === 'swapped' && <span className="tag swapped">Swapped</span>}</b>
            {r.vats.moved[i] === 'swapped' ? <Swap from={c} to={r.vats.final[i]!} /> : <span className="still"><Face role={c} /><i>{bare(c)}</i></span>}
          </div>
        ))}
      </section>
      <p className="next">
        {short > 0 ? `${short} more needed for another round.` : captain ? `${captain.name} can start the next round.` : ''} {asleepText(view.players)}
      </p>
    </div>
  )
}

function Swap({ from, to }: { from: SeatResult['dealt']; to: SeatResult['final'] }) {
  return (
    <span className="swap">
      <span><Face role={from} /><i>{bare(from)}</i></span>
      <span className="to" aria-label="then">▶</span>
      <span><Face role={to} /><i>{bare(to)}</i></span>
    </span>
  )
}

createRoot(document.getElementById('app')!).render(<StrictMode><App /><div className="slime-top"><Drip /></div></StrictMode>)
