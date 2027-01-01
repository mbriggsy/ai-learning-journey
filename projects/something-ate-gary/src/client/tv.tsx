import { StrictMode, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { QRCodeSVG } from 'qrcode.react'
import { CARD, countsAs, MAX_PLAYERS, MIN_PLAYERS, type Role } from '../game/roles'
import { ROOM_CODE, type FromScreen } from '../server/messages'
import type { PublicView, RoundResult } from '../server/views'
import { BOT_ART, CARD_ART, FACE_ART, helmet } from './art'
import { Bubbles, claimOf, heardSoFar, LastWord, speakingIn } from './bubbles'
import { CROWD } from './crowd'
import { beatsFor, roundNo, voteLands } from './beats'
import { filmOf, votedOut } from './film'
import { FILM_ART, FilmScreen } from './film-screen'
import { chooser, type Choose } from './film-words'
import { Link, type LinkState } from './link'
import { Sound, type Fader, type Heard } from './sound'
import { Badge, Clock, Face, isPaused, Name, PauseMark, PlayerTag, secondsLeft, SideMark, SideTag, sideOf, useNow, useRoundNow } from './parts'
import { alongText, asleepText, bare, both, cardName, copycatOn, copyOf, countsText, namer, smallName, storyOf, vat, whyText, winnerText } from './words'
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
  const [sound, setSound] = useState<Sound | null>(null)
  const [heard, setHeard] = useState<Heard>('blocked')

  useEffect(() => {
    const s = new Sound(setHeard)
    setSound(s)
    setHeard(s.heard)
    return () => s.close()
  }, [])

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
      <>
        <div className="tv painted lost">
          <Scene of="corridor" />
          <section className="sign wall-screen panel">
            <h1>The station went quiet</h1>
            <p>Is the game still running on the laptop? The round is being kept.</p>
            <button onClick={() => link.current?.again()}>Reconnect</button>
          </section>
        </div>
        {/* The music plays on. */}
        {sound && <SoundBox sound={sound} heard={heard} />}
      </>
    )
  }
  if (!view) return <div className="tv painted lost"><Scene of="corridor" /><section className="sign wall-screen panel"><h1>One moment</h1><p>Waking the station.</p></section></div>
  return (
    <>
      <Screen view={view} offset={offset} origin={phoneOrigin(laptop)} />
      {isPaused(view) && <PausedSign view={view} />}
      {sound && <Listen view={view} offset={offset} sound={sound} />}
      {sound && (heard === 'blocked' && view.phase === 'lobby' ? <SoundSign /> : <SoundBox sound={sound} heard={heard} />)}
      {view.endsAt !== null && <PauseButton view={view} send={(m) => link.current?.send(m)} />}
      {state === 'connecting' && <p className="banner" role="status">Finding the station again…</p>}
    </>
  )
}

interface Props { view: PublicView; offset: number }

/**
 * Every picture the board can show, fetched while people are still joining and kept on the page, so no screen opens on a
 * bare wall. A picture nobody holds may be thrown away.
 */
const KEPT = [
  ...Object.entries(CROWD).flatMap(([scene, who]) => [scene, ...Object.keys(who).map((w) => `${scene}-${w}`)]).map((name) => `/art/scene/${name}.webp`),
  ...['screen', 'clock', 'monitor', 'window', 'title', 'bigbutton'].map((name) => `/art/prop/${name}.webp`), '/art/scene/win-crew-safe.webp',
  ...FILM_ART, ...Object.values(CARD_ART), ...Object.values(FACE_ART), ...Object.values(BOT_ART), ...Array.from({ length: MAX_PLAYERS }, (_, i) => helmet(i + 1)),
]

function Screen({ view, offset, origin }: Props & { origin: string }) {
  switch (view.phase) {
    case 'lobby': return <Lobby view={view} origin={origin} />
    case 'deal': return <DealScreen view={view} offset={offset} />
    case 'copy':
    case 'night': return <NightScreen view={view} offset={offset} />
    case 'talk': return <TalkScreen view={view} offset={offset} />
    case 'vote': return <VoteScreen view={view} offset={offset} />
    case 'result': return <ResultScreen view={view} offset={offset} />
  }
}

/** Holds the sound to what the board shows: every new view, and every tick of the round's clock. */
function Listen({ view, offset, sound }: Props & { sound: Sound }) {
  const now = useNow(offset, view.phase !== 'lobby')
  useEffect(() => sound.look({ view, now: view.pausedAt ?? now }), [view, now, sound])
  return null
}

/** Browsers keep a page silent until somebody touches it, and nobody touches the laptop once a game is on. */
const Speaker = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9h4l5-4.500v15L7 15H3Z" fill="currentColor" />
    <path d={on ? 'M15.300 9.200a4 4 0 0 1 0 5.600m2.700-8.300a7.800 7.800 0 0 1 0 11' : 'm15.500 9.500 5.500 5.500m0-5.500-5.500 5.500'} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
  </svg>
)

const SoundSign = () => <p className="sound-sign" role="status"><Speaker on={false} />Press any key on the laptop for sound</p>

const FADERS: readonly (readonly [Fader, string])[] = [['music', 'Music'], ['voice', 'Voice'], ['effects', 'Effects']]

/** In the corner of every screen of the board: how loud the music, the voice and the effects are. M on the laptop mutes. */
function SoundBox({ sound, heard }: { sound: Sound; heard: Heard }) {
  const [open, setOpen] = useState(false)
  const [levels, setLevels] = useState({ ...sound.levels })
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div ref={box} className="sound-box">
      <button type="button" className="sound-key" aria-label={heard === 'on' ? 'Sound is on' : 'Sound is off'} title="Sound" aria-expanded={open} onClick={() => setOpen(!open)}><Speaker on={heard === 'on'} /></button>
      {/* Always here, so that it can fade out as well. Closed, nothing in it can be reached. */}
      <section className="faders" aria-label="Sound" inert={!open}>
        {FADERS.map(([fader, name]) => (
          <label key={fader}>
            <span>{name}</span>
            <input type="range" min={0} max={100} step={5} value={levels[fader]} style={{ '--level': `${levels[fader]}%` } as CSSProperties}
              onChange={(e) => { const level = Number(e.target.value); sound.setLevel(fader, level); setLevels({ ...sound.levels }) }}
              onPointerUp={() => sound.sample(fader)} onKeyUp={(e) => { if (e.key.startsWith('Arrow')) sound.sample(fader) }} />
          </label>
        ))}
        <button type="button" className="mute" onClick={() => sound.mute(heard === 'on')}>{heard === 'on' ? 'Mute' : 'Sound on'}</button>
      </section>
    </div>
  )
}

/** Under the speaker, as long as a clock runs. It does what the clock on every phone does. */
function PauseButton({ view, send }: { view: PublicView; send: (m: FromScreen) => void }) {
  const paused = isPaused(view)
  return (
    <button type="button" className="pause-key" aria-label={paused ? 'Start the clock' : 'Stop the clock'} title={paused ? 'Go on' : 'Pause'}
      onClick={() => send({ type: paused ? 'resume' : 'pause', phaseNo: view.phaseNo })}><PauseMark play={paused} /></button>
  )
}

/** Hung over the painting. The clock, the names and the list of cards stay readable around it. */
function PausedSign({ view }: { view: PublicView }) {
  return (
    <section className={`paused-sign panel on-${view.phase === 'copy' ? 'night' : view.phase}`} role="status">
      <h1><PauseMark />Paused</h1>
      <p>Nobody eats anybody.</p>
      <p className="how">You can still look and answer on your phone. Anyone can tap their clock to start it again.</p>
    </section>
  )
}

/** Everyone's helmet on the ledge, in join order. Says who is asleep or waiting; never who has finished. */
/** In the talk and the vote each carries the newest card they claimed, once the board has said it. */
function Crew({ view, offset = 0 }: { view: PublicView; offset?: number }) {
  const now = useRoundNow(view, offset)
  const said = heardSoFar(view, now), speaking = speakingIn(view, said, now)
  return (
    <ul className="crew">
      {view.players.map((p) => (
        <li key={p.id} className={speaking !== null && p.seat === speaking ? 'speaking' : undefined}><PlayerTag p={p} note={view.phase !== 'lobby' && p.seat === null ? 'next round' : p.id === view.captain ? 'captain' : undefined} claim={p.seat === null ? null : claimOf(said, p.seat)} /></li>
      ))}
    </ul>
  )
}

/** One painting, filling the board: the room, then everyone in it, each on their own so that they can move. */
/** `room` is another painting of the same room, for the same people to stand in. */
function Scene({ of, room = of, children }: { of: keyof typeof CROWD; room?: string; children?: ReactNode }) {
  return (
    <div className="scene" aria-hidden="true">
      <img className="room" src={`/art/scene/${room}.webp`} alt="" />
      {children}
      {Object.entries(CROWD[of]).map(([who, [x, y, w, h]]) => (
        <img key={who} className={`who ${of}-${who}`} src={`/art/scene/${of}-${who}.webp`} alt="" style={{ left: `${x / 20}rem`, top: `${y / 20}rem`, width: `${w / 20}rem`, height: `${h / 20}rem` }} />
      ))}
    </div>
  )
}

const HangingClock = ({ view, offset }: Props) => <div className="hanging-clock"><Clock view={view} offset={offset} /></div>

function MixList({ view }: { view: PublicView }) {
  const mix = view.mix!
  return (
    <section className="mix wall-screen panel">
      <h2>The {mix.reduce((n, c) => n + c.count, 0)} cards in this round</h2>
      <ul style={{ '--rows': mix.length } as CSSProperties}>
        {mix.map((c) => (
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
    <div className="tv painted lobby">
      <Scene of="suitroom" />
      <img className="title-art" src="/art/prop/title.webp" alt="Something Ate Gary" />
      <section className="aboard wall-screen panel">
        {n === 0 ? <><h2>Nobody is aboard</h2><p>The station is patient.</p></>
          : <><h2>{n} aboard</h2>{n < MIN_PLAYERS ? <p>{MIN_PLAYERS - n} more needed.</p> : captain && <p><Name>{captain.name}</Name> can start the game.</p>}</>}
      </section>
      <section className="join wall-screen panel">
        <h2>Point your phone here</h2>
        <div className="qr"><QRCodeSVG value={`${origin}/?room=${view.code}`} marginSize={2} size={512} bgColor="#fff3d6" fgColor="#1a1029" /></div>
        <p>or open <b className="address">{origin}</b> and type</p>
        <strong className="code">{view.code}</strong>
      </section>
      {view.players.length > 0 ? <Crew view={view} />
        : <p className="on-ledge">Up to {MAX_PLAYERS} people. Something on this ship ate Gary, and now it looks like one of you.</p>}
    </div>
  )
}

function DealScreen({ view, offset }: Props) {
  return (
    <div className="tv painted deal">
      <Scene of="gary-locker" />
      <section className="sign wall-screen panel">
        <h1>Look at your card</h1>
        <p>It is on your phone. Tap the bar to see it. Tap again to hide it.</p>
        <p>Don’t show anyone. Not even the person you came with.</p>
      </section>
      <HangingClock view={view} offset={offset} />
      <MixList view={view} />
      <Crew view={view} />
    </div>
  )
}

function NightScreen({ view, offset }: Props) {
  const first = view.phase === 'copy'
  return (
    <div className={`tv painted night ${first ? 'copy' : ''}`}>
      <Scene of="corridor"><i className="lamp" /><i className="fog" /></Scene>
      <HangingClock view={view} offset={offset} />
      <section className="sign wall-screen panel">
        <h1>{first ? 'Night. Everyone picks twice.' : copycatOn(view.mix) ? 'Question 2. Everyone picks again.' : 'Night. Everyone picks at once.'}</h1>
        <p>{first ? `${cardName('copycat')} is on the list. Tap the bar on your phone to read question 1, and lock in your answer. No talking until dawn.`
          : 'Tap the bar on your phone to read your question. Then tap your answer and lock it in. No talking until dawn.'}</p>
      </section>
      <Crew view={view} />
    </div>
  )
}

/** How long the talk opens with the morning. It asks everyone to look at once, so nobody's peek stands out. */
const MORNING = 20_000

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
      {morning ? <Scene of="morning"><i className="spark" /></Scene> : <Scene of="talk"><i className="lamp" /></Scene>}
      <HangingClock view={view} offset={offset} />
      <section className={`sign wall-screen panel ${copycatOn(view.mix) ? 'two-lines' : ''}`}>
        {wake ? <><h1>Wake your phones</h1><p>The vote is about to open.</p></>
          : morning ? <><h1>Morning, everyone</h1><p>You may be someone else now. Check your phones.</p></>
          : <><h1>Find the Monster</h1><p>What were you dealt? What did you do? {copycatOn(view.mix) ? <><br />{cardName('copycat')} may be one more Monster.</> : 'Who went quiet?'}</p></>}
      </section>
      <Monitors view={view} />
      {!morning && !isPaused(view) && <Bubbles view={view} now={now} />}
      <Crew view={view} offset={offset} />
    </div>
  )
}

function VoteScreen({ view, offset }: Props) {
  return (
    <div className="tv painted vote">
      <Scene of="court" />
      <HangingClock view={view} offset={offset} />
      <section className="sign wall-screen panel">
        <h1>Vote. Who goes out of the airlock?</h1>
        <p><b>Wake your phones.</b> You can’t pick yourself.</p>
        <p>Most votes goes out. So does everyone tied. If nobody gets two votes, nobody goes.{view.mix!.some((c) => c.role === 'dragger') && <> <b>{bare('dragger')} out?</b> So is whoever they voted for.</>}</p>
        <p><b>{copycatOn(view.mix) ? 'No Monster among you?' : 'Every Monster in the vats?'}</b> Then throw out nobody: {view.players.some((p) => p.seat !== null && p.bot) ? 'your phone says who to vote for.' : 'everyone votes to their left.'}</p>
      </section>
      <Crew view={view} />
    </div>
  )
}

// --- The result: the votes, last night's film, the airlock, the winner --------------------------

/**
 * How long the phase has run, in ms. It ticks, and looks at the clock once more at the very start of the next part, or a
 * cut would come up to a quarter second late. That timer only looks: it never moves the film on by itself.
 */
function useCuts(startedAt: number, offset: number, starts: readonly number[]): number {
  const [now, setNow] = useState(() => Date.now() + offset)
  const next = starts.find((s) => startedAt + s > now)
  useEffect(() => {
    const look = () => setNow(Date.now() + offset)
    look()
    const t = setInterval(look, 250)
    return () => clearInterval(t)
  }, [offset])
  useEffect(() => {
    if (next === undefined) return
    const t = setTimeout(() => setNow(Date.now() + offset), startedAt + next - offset - Date.now())
    return () => clearTimeout(t)
  }, [now, next, startedAt, offset])
  return now - startedAt
}

function ResultScreen({ view, offset }: Props) {
  const r = view.result!
  const beats = beatsFor(r)
  const film = filmOf(r)
  const choose = chooser(view.code, roundNo(view.phaseNo))
  const at = useCuts(view.startedAt, offset, [...film.scenes.map((s) => beats.film + s.at), beats.out, beats.ending])
  if (at < beats.film) return <Votes r={r} at={at} />
  if (at >= beats.ending) return <Ending view={view} r={r} />
  if (at >= beats.out) return <Out r={r} choose={choose} />
  const scene = film.scenes.findLast((s) => beats.film + s.at <= at)!
  if (scene.shape === 'title' && film.stamped.length === 0) return <Nobody />
  return (
    <FilmScreen key={`${view.phaseNo}-${scene.no}`} film={film} scene={scene} seats={r.seats} claims={view.claims} choose={choose}
      began={view.startedAt + beats.film + scene.at - offset} />
  )
}

type SeatResult = RoundResult['seats'][number]
const Who = ({ s }: { s: SeatResult }) => <span className="player"><Badge n={s.badge} bot={s.bot} /><Name>{s.name}</Name></span>

/** The votes land one at a time, in seat order. Who goes out, and who never voted, shows once the last one is down. */
function Votes({ r, at }: { r: RoundResult; at: number }) {
  const voters = r.seats.filter((s) => s.vote !== null)
  const landed = at >= voteLands(voters.length - 1)
  const down = voters.filter((_, i) => at >= voteLands(i))
  const silent = landed ? r.seats.filter((s) => s.vote === null).map((s) => s.name) : []
  const got = r.seats.map((s, seat) => ({ s, from: down.filter((v) => v.vote === seat) }))
  const many = r.seats.length > 5
  return (
    <div className={`tv painted vote votes bang-${down.length % 2} ${landed ? 'landed' : ''}`}>
      <Scene of="court" />
      <h1>The votes</h1>
      <ul className={many ? 'many' : ''} style={{ '--rows': many ? Math.ceil(r.seats.length / 2) : r.seats.length } as CSSProperties}>
        {got.map(({ s, from }) => (
          <li key={s.id} className={`panel ${landed && votedOut(s) ? 'leader' : ''}`}>
            <Who s={s} />
            {/* Three or more get numbers only: every number is beside its name on this screen. */}
            <span className="voters" style={{ '--n': from.length } as CSSProperties}>{from.map((v) => <span key={v.id} className="voter"><Badge n={v.badge} bot={v.bot} />{!many && from.length < 3 && <Name>{v.name}</Name>}</span>)}</span>
            <span className="tally"><strong key={from.length} className="count">{from.length}</strong>{landed && votedOut(s) && <b className="stamp">Out</b>}</span>
          </li>
        ))}
      </ul>
      {silent.length > 0 && <p className="on-ledge">Did not vote: {both(silent)}.</p>}
    </div>
  )
}

/** Opens the film when nobody goes out. */
function Nobody() {
  return (
    <div className="tv painted out nobody">
      <Scene of="nobody" />
      <section className="sign wall-screen panel"><h1>Nobody goes out</h1><p>Nobody got two votes. The airlock is disappointed. Here is last night.</p></section>
    </div>
  )
}

/** Everyone thrown out, at a window of their own, on the wrong side of it. Then space takes them. A machine gets a last word. */
function Out({ r, choose }: { r: RoundResult; choose: Choose }) {
  const out = r.seats.filter((s) => s.out)
  return (
    <div className="tv painted out">
      <Scene of="airlock" />
      <ul className={`of-${out.length}`}>
        {out.map((s) => (
          <li key={s.id} className="panel">
            <span className="window" aria-hidden="true"><img className="drifter" src={CARD_ART[s.final]} alt="" /><img className="frame" src="/art/prop/window.webp" alt="" /></span>
            <Who s={s} />
            <span className="was"><i>was</i><strong>{cardName(s.final)}</strong></span>
            {countsText(s.final, r) && <span className="counts">{countsText(s.final, r)}</span>}
            <SideTag side={sideOf(countsAs(s.final, r.copied))} />
            {s.takenBy !== null && <b className="along">{alongText(r.seats[s.takenBy]!.name)}</b>}
            {s.bot && <LastWord bot={s.bot} choose={choose} />}
          </li>
        ))}
      </ul>
      <section className="sign wall-screen panel"><h1>Out of the airlock</h1><p>Wake your phones.</p></section>
    </div>
  )
}

function Ending({ view, r }: { view: PublicView; r: RoundResult }) {
  const name = (seat: number) => r.seats[seat]?.name ?? namer(view)(seat)
  const captain = view.players.find((p) => p.id === view.captain)
  const many = r.seats.length > 5
  const story = storyOf(r, name)
  const length = story.join('').length
  const awake = view.players.filter((p) => p.connected).length
  const short = MIN_PLAYERS - awake
  const why = whyText(r)
  return (
    <div className={`tv painted ending won-by-${r.winner} ${many ? 'many' : ''}`}>
      {/* With no Monster thrown out, nobody drifts past the window. */}
      <Scene of={`win-${r.winner}`} room={r.winner === 'crew' && r.why !== 'monster-out' ? 'win-crew-safe' : undefined} />
      <section className={`win panel ${why.length > 110 ? 'long' : ''}`}><h1>{winnerText(r)}</h1><p>{why}</p></section>
      <section className="story wall-screen panel">
        <h2>What really happened in the night</h2>
        {story.length ? <ol className={length > 580 ? 'longest most' : length > 480 ? 'longest' : length > 330 ? 'long' : length < 200 ? 'short' : ''}>{story.map((line, i) => <li key={i}>{line}</li>)}</ol> : <p>Nothing. Everyone slept.</p>}
      </section>
      <ul className="cards" style={{ '--cols': many ? Math.ceil(r.seats.length / 2) : r.seats.length } as CSSProperties}>
        {r.seats.map((s) => (
          <li key={s.id} className={`panel ${s.won ? 'won' : ''}`}>
            <Who s={s} />
            {/* The stamp lies across the card, or under the tags when two cards leave it no room. */}
            {s.moved === 'stayed' ? <Still card={s.final} r={r} out={s.out} /> : <Swap from={s.dealt} to={s.final} r={r} out={s.out && !many} />}
            {/* In words for everybody: a card that only lacked the gold and the star said nothing (Briggsy, 2027-01-01). */}
            <span className="tags">
              {s.won ? <b className="tag star">★ Won</b> : <b className="tag lost">✕ Lost</b>}
              {s.moved !== 'stayed' && <b className={`tag swapped ${s.moved === 'swapped' ? '' : 'back'}`}>{s.moved === 'swapped' ? 'Swapped' : 'Came back'}</b>}
              {s.out && many && s.moved !== 'stayed' && <Thrown />}
            </span>
          </li>
        ))}
      </ul>
      <section className="vat-row panel">
        {r.vats.dealt.map((c, i) => (
          <div key={i}>
            <b>{vat(i)}{r.vats.moved[i] === 'swapped' && <span className="tag swapped">Swapped</span>}</b>
            {r.vats.moved[i] === 'swapped' ? <Swap from={c} to={r.vats.final[i]!} /> : <Still card={c} />}
          </div>
        ))}
      </section>
      <p className="next">
        {short > 0 ? `${short} more needed for another round.` : captain ? `${captain.name} can start the next round.` : ''} {asleepText(view.players)}
      </p>
    </div>
  )
}

const Thrown = () => <b className="stamp">Thrown out</b>

/** With `r`, a player holds this card, so a Copycat shows what it counts as. In a vat it is only itself: nobody wins from there. */
const Small = ({ card, r, out }: { card: Role; r?: RoundResult | undefined; out?: boolean | undefined }) => (
  <><span className="went"><Face role={card} as={r && copyOf(card, r)} />{out && <Thrown />}</span><i>{r && copyOf(card, r) ? <small>{smallName(card, r)}</small> : bare(card)}</i></>
)
const Still = ({ card, r, out }: { card: Role; r?: RoundResult; out?: boolean }) => <span className="still"><Small card={card} r={r} out={out} /></span>

/** `out`: whoever held it went out of the airlock, with the card they held by then. */
function Swap({ from, to, r, out }: { from: Role; to: Role; r?: RoundResult; out?: boolean }) {
  return (
    <span className="swap">
      <span><Small card={from} r={r} /></span>
      <span className="to" aria-label="then">▶</span>
      <span><Small card={to} r={r} out={out} /></span>
    </span>
  )
}

createRoot(document.getElementById('app')!).render(<StrictMode><App /><div hidden>{KEPT.map((src) => <img key={src} src={src} alt="" />)}</div></StrictMode>)
