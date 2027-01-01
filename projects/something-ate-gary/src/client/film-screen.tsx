// Last night's film on the main board: a painting, whoever acts in front of it, and a shelf along the bottom with the
// card that lies at every place. It is given one scene and the moment that scene began, and plays it from there. How
// long a scene lasts is in beats.ts, when words come is in WHEN below, and every other time is in film.css, in seconds
// from the cut. Every size is in rem, on the board's grid of 96 by 54.
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { Claim } from '../game/claims'
import type { NightEvent } from '../game/engine'
import { MAX_PLAYERS, type Counted, type Role } from '../game/roles'
import type { RoundResult } from '../server/views'
import { CARD_ART, FACE_ART } from './art'
import { catLast, type Film, type Room, type Scene } from './film'
import { bubblesOf, captionOf, closingOf, falseClaim, type Choose } from './film-words'
import { Badge, Name, Plug, SpeechMark } from './parts'
import { bare, copyOf, smallName, vat } from './words'
import './film.css'

// --- Where things are -----------------------------------------------------------------------------

const PAINTING: Record<Room, string> = {
  bunk: '/art/film/bunk.webp', vats: '/art/film/vats.webp', machine: '/art/film/machine.webp',
  corridor: '/art/scene/corridor.webp', talk: '/art/scene/talk.webp',
}
const PILLOW = '/art/film/pillow.webp', BLANKET = '/art/film/blanket.webp'
const GOO = '/art/scene/corridor-goo.webp', SPACESUIT = '/art/scene/suitroom-goo.webp', LEVER = '/art/scene/airlock-tech.webp'
const BACK = '/art/prop/cardback.webp', TANK = '/art/prop/vat.webp'
const pose = (who: string): string => `/art/film/${who}.webp`
/** The same ten helmets, sharp enough for a head in a chair. */
const bigHelmet = (n: number): string => `/art/film/helmet-${n}.webp`
/** Everything only the film shows, for the board to fetch while people are still joining. */
export const FILM_ART = [PAINTING.bunk, PAINTING.vats, PAINTING.machine, PILLOW, BLANKET, BACK, TANK, ...['monster', 'chief', 'thief', 'psychic', 'guard'].map(pose), ...Array.from({ length: MAX_PLAYERS }, (_, i) => bigHelmet(i + 1))]

interface Spot { x: number; y: number }
/** The shelf's top edge. Whoever is drawn deeper than their legs go stands behind it. */
const LEDGE = 42.5
/** A raised card. */
const WIDE = 12, HIGH = 18

/** Where the shelf has the card of a place. The moving cards start and land here, so nothing jumps at a cut. */
function onShelf(place: number, places: number): Spot & { step: number; left: number; card: number; id: number } {
  const step = Math.min(12, 94 / places)
  const card = places > 10 ? 4.5 : 5, id = places > 10 ? 2.7 : 3.5
  const left = 48 + (place - places / 2) * step
  return { x: left + (step - id - 0.1 - card) / 2 + id + 0.1, y: LEDGE + 0.55, step, left, card, id }
}

/** The middle of each painted tank. */
const tank = (i: number): number => 52.6 + i * 16.3
/** Where a place's card hangs once it has risen: in the machine by its chair, over its own tank, or beside the bunk. */
function raisedAt(film: Film, scene: Scene, place: number): Spot {
  if (scene.room === 'machine') return { x: place === scene.raised[0] ? 67.8 : 82.6, y: 17 }
  if (scene.room === 'vats') return place < film.players ? { x: 29.8, y: 19.5 } : { x: tank(place - film.players) - WIDE / 2, y: 10.1 }
  return { x: scene.actors.includes(place) ? 28.3 : 44.3, y: 19.5 }
}

/** Somebody on their feet. `sunk` is how much of them the shelf hides. */
interface Figure { src: string; x: number; high: number; sunk?: number; flip?: boolean; plate?: number }
const MEETING: readonly Figure[][] = [
  [{ src: GOO, x: 12, high: 40, sunk: 9, flip: true }, { src: GOO, x: 49, high: 40, sunk: 9 }],
  [{ src: GOO, x: 4, high: 36, sunk: 8, flip: true, plate: 17 }, { src: SPACESUIT, x: 34, high: 27.5, plate: 17 }, { src: GOO, x: 62, high: 36, sunk: 8, plate: 17 }],
]
/** The Superfan spies from behind the door frame at the left, on one, two or three who never look. */
const SPYING: readonly Figure[][] = [
  [{ src: CARD_ART.superfan, x: 0, high: 34 }, { src: GOO, x: 49, high: 40, sunk: 9 }],
  [{ src: CARD_ART.superfan, x: 0, high: 34 }, { src: SPACESUIT, x: 34, high: 27.5 }, { src: GOO, x: 66, high: 38, sunk: 9 }],
  [{ src: CARD_ART.superfan, x: -1, high: 33, plate: 17 }, { src: GOO, x: 25, high: 33, sunk: 8, flip: true, plate: 17 }, { src: SPACESUIT, x: 48, high: 24.5, plate: 17 }, { src: GOO, x: 71.5, high: 33, sunk: 8, plate: 17 }],
]
const CLONES: readonly Figure[] = [{ src: CARD_ART.pair, x: 2, high: 34 }, { src: CARD_ART.pair, x: 32, high: 34, flip: true }, { src: CARD_ART.pair, x: 62, high: 34 }]
/** Where the Copycat stands when it meets others, by how many they are with it. It is always the last of them. */
const cat = (x: number, high = 34, plate?: number): Figure => ({ src: CARD_ART.copycat, x, high, ...(plate && { plate }) })
const CAT: Record<'meeting' | 'spied' | 'clones', Record<number, Figure>> = {
  meeting: { 2: cat(56), 3: cat(66, 31, 17) }, spied: { 2: cat(66), 3: cat(72, 30, 17) }, clones: { 2: cat(33), 3: cat(62) },
}
/** What somebody does with their hands. Everybody else is their portrait. */
const POSE: Partial<Record<Role, Figure>> = {
  tech: { src: LEVER, x: -3.5, high: 33 }, monster: { src: pose('monster'), x: -0.5, high: 38, sunk: 5 }, chief: { src: pose('chief'), x: 0, high: 34 },
  thief: { src: pose('thief'), x: 0, high: 34 }, psychic: { src: pose('psychic'), x: 0, high: 34 }, guard: { src: pose('guard'), x: 0, high: 34 },
}

/** Who stands where. The game's mixes never bring more than three Monsters together. */
function castOf(film: Film, { event: e, actors }: Scene): (Figure & { seat: number })[] {
  if (!e) return []
  const isCat = (seat: number) => film.dealt[seat] === 'copycat'
  const line = (seats: readonly number[], figures: readonly Figure[], among?: Figure) => figures.slice(0, seats.length).map((f, i) => ({ ...(among && isCat(seats[i]!) ? among : f), seat: seats[i]! }))
  if (e.type === 'monsters-meet') return line(actors, MEETING[Math.min(actors.length, 3) - 2]!, CAT.meeting[actors.length])
  if (e.type === 'superfan-sees' && e.monsters.length > 0) {
    const [spy, ...rest] = line([e.seat, ...catLast(film.dealt, e.monsters)], SPYING[Math.min(e.monsters.length, 3) - 1]!, CAT.spied[e.monsters.length])
    return [isCat(e.seat) ? { ...cat(0), seat: e.seat } : spy!, ...rest] // it copied the Superfan, so it spies too
  }
  if (e.type === 'pair-meets' && actors.length > 1) return line(actors, CLONES, CAT.clones[actors.length])
  const role = film.dealt[actors[0]!]!
  // The chairs leave less room on the left.
  if (role === 'copycat' && e.type === 'tech-swaps') return line(actors, [cat(-2, 32)])
  return line(actors, [POSE[role] ?? { src: CARD_ART[role], x: 0, high: 34 }])
}

/** Who lies in the bunk: whoever has a card looked at or taken, or on the title somebody the votes threw out. */
const sleeperOf = (film: Film, s: Scene): number | undefined =>
  s.shape === 'title' ? film.stamped[0] : s.room === 'bunk' ? s.raised.find((p) => !s.actors.includes(p)) : undefined

/**
 * When words come, in seconds: line 2 with the light, once the card has turned, or once the cards have crossed, and each
 * bubble after that. The film's last picture of a scene still holds them all.
 */
const WHEN: Record<NightEvent['type'], { news: number; says: readonly number[] }> = {
  'copycat-looks': { news: 1.3, says: [2] },
  'monsters-meet': { news: 1, says: [1.8, 3] }, 'pair-meets': { news: 1, says: [1, 2.2] }, 'superfan-sees': { news: 1.3, says: [2] },
  'monster-looks': { news: 1.3, says: [1.3] }, 'psychic-player': { news: 1.3, says: [1.3] }, 'psychic-vats': { news: 1.3, says: [1.3] }, 'guard-checks': { news: 1.3, says: [1.8] },
  'thief-steals': { news: 4, says: [5] }, 'tech-swaps': { news: 4, says: [5] }, 'chief-swaps': { news: 4, says: [5] },
}
/** One Clone alone meets nobody: that is a look. */
const whenIn = ({ shape }: Scene, e: NightEvent) => (e.type === 'pair-meets' && shape === 'look' ? { news: 1.3, says: [2] } : WHEN[e.type])

/** Where a bubble hangs, how wide it may get, and where its mouth is: down to the left, down to the right, or above. */
interface Hang extends Spot { most: number; mouth: 'left' | 'right' | 'above' }
function hangsAt(film: Film, scene: Scene, place: number, no: number): Hang {
  const left = (x: number, y: number, most: number): Hang => ({ x, y, most, mouth: 'left' })
  const right = (x: number, y: number, most: number): Hang => ({ x: x - most, y, most, mouth: 'right' }) // x is its right edge
  const e = scene.event!
  // Out of the grille of the helmet in the first chair, and from the bunk.
  if (e.type === 'tech-swaps') return place === e.seat ? left(18.4, 8.3, 20) : { x: 24, y: 36.2, most: 22, mouth: 'above' }
  if (e.type === 'thief-steals' && place !== e.seat) return right(64.5, 8.8, 22)
  if (e.type === 'monsters-meet') return e.seats.length > 2 ? left(no ? 54 : 23, 8.6, 14) : no ? right(60, 8.6, 14) : left(29, 8.6, 14)
  if (e.type === 'pair-meets' && e.seats.length > 1) return left(no ? 51 : 21, 9.5, 13)
  if (e.type === 'monster-looks') return left(32.2, 11, 14)
  return left(film.dealt[place] === 'copycat' ? 21.5 : 26, 8.8, scene.room === 'vats' ? 19.5 : 30) // a narrower head
}

// --- Small parts ----------------------------------------------------------------------------------

const box = (x: number, y: number, w?: number, h?: number): CSSProperties =>
  ({ left: `${x}rem`, top: `${y}rem`, ...(w !== undefined && { width: `${w}rem` }), ...(h !== undefined && { height: `${h}rem` }) })
/** Seconds and lengths a style sheet can count with. */
const vars = (o: Record<`--${string}`, string | number>): CSSProperties => o as CSSProperties

/** One line that gets smaller until it fits. It asks for the width before any turn or scaling, so it may sit on something that moves. */
function Fit({ size, wide, children }: { size: number; wide: number; children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    let on = true
    const fit = () => {
      if (!on) return
      el.style.fontSize = `${size}rem`
      const room = wide * parseFloat(getComputedStyle(document.documentElement).fontSize)
      if (el.offsetWidth > room) el.style.fontSize = `${Math.floor((size * room / el.offsetWidth) * 98) / 100}rem`
    }
    fit()
    void document.fonts.ready.then(fit)
    return () => { on = false }
  }, [children, size, wide])
  return <span ref={ref} className="fit" style={{ fontSize: `${size}rem` }}>{children}</span>
}

/**
 * The back and the front lie on top of each other, and each does its own half of the turn: an edge-on face has no area, so
 * the two can never show at once. A card nobody has seen has no front here at all.
 *
 * `as` is for the Copycat at a player's place: the face of what it counts as on its paper, and "as Monster" under its
 * name. In a vat it is only itself, so on a card in the air both come or go with `when`, like the tape.
 */
function Card({ role, as, when = '', film, wide, up, turns = false, pad = 0 }: { role: Role; as?: Counted | undefined; when?: string; film: Film; wide: number; up: boolean; turns?: boolean; pad?: number }) {
  return (
    <span className={`film-card ${turns ? 'turns' : ''}`} style={vars({ '--w': `${wide}rem` })}>
      {(!up || turns) && <img className="back" src={BACK} alt="" />}
      {up && (
        <span className="front">
          <img src={CARD_ART[role]} alt="" />
          {as && <img className={`paper ${when}`} src={FACE_ART[as]} alt="" />}
          <b className={`band ${as ? 'two' : ''}`} style={{ paddingLeft: `${pad}rem` }}>
            <Fit size={wide / 5} wide={wide * 0.92 - pad}>{bare(role)}</Fit>
            {as && <span className={`as ${when}`}><Fit size={wide / 7.5} wide={wide * 0.92 - pad}>{smallName(role, film)}</Fit></span>}
          </b>
        </span>
      )}
    </span>
  )
}

/** A name where there is one line to write on: "Uncle Joe" shrinks before it breaks. */
const OneLine = ({ children }: { children: string }) => <Name>{children.replaceAll(' ', '\u00a0')}</Name>

const Tape = ({ children, size, wide, when = '' }: { children: string; size: number; wide: number; when?: string }) =>
  <b className={`tape ${when}`}><Fit size={size} wide={wide - size}>{children}</Fit></b>

/** A helmet with somebody in it. */
const Head = ({ n, bot }: { n: number; bot?: string | undefined }) => <span className="badge"><img src={bigHelmet(n)} alt="" /><b>{n}</b>{bot && <Plug />}</span>

/** What somebody said they were, when they weren't. */
const Lie = ({ card, wide, style }: { card: Role; wide: number; style?: CSSProperties }) =>
  <b className="claim-strip" style={style}><SpeechMark /><Fit size={1.6} wide={wide - 4}>{bare(card)}</Fit></b>

/** A player's helmet, then the name on tape. */
function Plate({ seat, seats, style }: { seat: number; seats: Seats; style?: CSSProperties }) {
  return <span className="plate player" style={style}><Badge n={seats[seat]!.badge} bot={seats[seat]!.bot} /><OneLine>{seats[seat]!.name}</OneLine></span>
}
type Seats = RoundResult['seats']

/** Two arrows, one each way. */
const Arrow = ({ at }: { at: Spot }) => (
  <svg className="arrow" style={box(at.x, at.y)} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M4 9h20V2l13 11-13 11v-7H4Z" /><path d="M36 27H16v-7L3 31l13 11v-7h20Z" />
  </svg>
)

/** What somebody says. A bubble may take two lines. */
const Bubble = ({ at, when, whisper, children }: { at: Hang; when: number; whisper: boolean; children: string }) => (
  <div className={`says mouth-${at.mouth} ${whisper ? 'whisper' : ''}`} style={{ ...box(at.x, at.y, at.most), ...vars({ '--at': `${when}s` }) }}>
    <p>{children}<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M2 0 L-12 27 L22 0" /></svg></p>
  </div>
)

/** The third eye shines on whatever it looks at. The Copycat's is only on paper, and shines all the same. */
const EYE: Spot = { x: 13, y: 13.4 }, PAPER_EYE: Spot = { x: 12.6, y: 16.1 }
const Beam = ({ from, on }: { from: Spot; on: readonly Spot[] }) => (
  <svg className="beam" viewBox="0 0 96 54" aria-hidden="true">{on.map((at) => <path key={at.x} d={`M${from.x} ${from.y} L${at.x + 1} ${at.y} V${at.y + HIGH} Z`} />)}</svg>
)

// --- The shelf and the cards ------------------------------------------------------------------------

function Shelf({ film, scene, seats }: { film: Film; scene: Scene; seats: Seats }) {
  const places = film.dealt.length
  return (
    <ul className={`shelf ${places > 10 ? 'many' : ''}`}>
      {film.dealt.map((_, place) => {
        const at = onShelf(place, places)
        const card = scene.before.cards[place]!, next = scene.after.cards[place]!
        const raised = scene.raised.includes(place)
        const wasUp = scene.before.up[card]!, isUp = scene.after.up[next]!
        const seated = place < film.players
        // What a player's Copycat counts as matters more than its name, and there is room for one of them.
        const label = (c: number, when: string) => <span className={`what ${when}`}><Fit size={places > 10 ? 1.12 : 1.45} wide={at.step - 0.3}>{seated ? smallName(film.dealt[c]!, film) : bare(film.dealt[c]!)}</Fit></span>
        return (
          <li key={place} className="place" style={box(at.left, 0, at.step)}>
            <span className="id" style={box(at.x - at.left - at.id - 0.1, 0.55, at.id, at.card * 1.5)}>
              {seated ? <Badge n={seats[place]!.badge} bot={seats[place]!.bot} /> : <img src={TANK} alt="" />}
            </span>
            <span className={raised ? 'slot' : 'lies'} style={box(at.x - at.left, 0.55, at.card, at.card * 1.5)}>
              {!raised && <Card role={film.dealt[card]!} as={seated ? copyOf(film.dealt[card]!, film) : undefined} film={film} wide={at.card} up={isUp} turns={isUp && !wasUp} />}
              {!raised && card !== place && <b className="tag swapped">Swapped</b>}
              {raised && next !== place && <b className="tag swapped landed">Swapped</b>}
            </span>
            {raised ? <>{wasUp && label(card, 'leaves')}{label(next, 'landed')}</> : isUp && label(card, wasUp ? '' : 'turned')}
            <OneLine>{seated ? seats[place]!.name : vat(place - film.players)}</OneLine>
          </li>
        )
      })}
    </ul>
  )
}

/** On top of everything, or a card that lands would slide over its stamp. */
const Stamps = ({ film }: { film: Film }) => film.stamped.map((place) => {
  const { x, y } = onShelf(place, film.dealt.length)
  return <b key={place} className={`stamp on-shelf ${film.dealt.length > 10 ? 'small' : ''}`} style={box(x, y)}>Out</b>
})

/** A card on its way: up from its place on the shelf, across if it is swapped, and down again. At rest it hangs where it ends up. */
function Raised({ film, scene, place, name }: { film: Film; scene: Scene; place: number; name: (place: number) => string }) {
  const card = scene.before.cards[place]!
  const to = scene.swap ? scene.raised.find((p) => p !== place)! : place
  const here = raisedAt(film, scene, to), from = raisedAt(film, scene, place)
  const start = onShelf(place, film.dealt.length), end = onShelf(to, film.dealt.length)
  // From Ann, wherever it hangs, unless it hangs at Ann's.
  const taped = (card !== place ? 'before ' : '') + (card !== to ? 'after' : '')
  // Over a vat, a Copycat is only a Copycat.
  const counts = (place < film.players ? 'before ' : '') + (to < film.players ? 'after' : '')
  return (
    <div className={`raised ${scene.swap ? 'swaps' : ''} ${place === scene.raised[0] ? 'first' : ''}`} style={{
      ...box(here.x, here.y, WIDE, HIGH),
      ...vars({
        '--from-x': `${start.x - here.x}rem`, '--from-y': `${start.y - here.y}rem`, '--small': start.card / WIDE,
        '--over-x': `${from.x - here.x}rem`, '--over-y': `${from.y - here.y}rem`,
        '--to-x': `${end.x - here.x}rem`, '--to-y': `${end.y - here.y}rem`,
      }),
    }}>
      <Card role={film.dealt[card]!} as={counts ? copyOf(film.dealt[card]!, film) : undefined} when={counts.trim()} film={film} wide={WIDE} up turns={!scene.before.up[card]} />
      {taped && <Tape size={1.95} wide={13} when={taped.trim()}>{`from ${name(card)}`}</Tape>}
    </div>
  )
}

// --- The scenes -------------------------------------------------------------------------------------

/** Every card at once, big, in two rows: who ended with what is all this scene is for. */
function Wall({ film, scene, seats, name, lie }: { film: Film; scene: Scene; seats: Seats; name: (place: number) => string; lie: (seat: number) => Role | null }) {
  const places = film.dealt.map((_, place) => place)
  const top = film.players > 7 ? Math.ceil(places.length / 2) : film.players, step = Math.min(17, 92.5 / top)
  return (
    <div className="wall">
      {[places.slice(0, top), places.slice(top)].map((row, i) => (
        <ul key={i} style={vars({ '--step': `${step}rem` })}>
          {row.map((place) => {
            const card = scene.after.cards[place]!, said = place < film.players ? lie(place) : null
            return (
              <li key={place} style={vars({ '--turn': `${(0.3 + place * 0.06).toFixed(2)}s` })}>
                <span className="hangs">
                  <Card role={film.dealt[card]!} as={place < film.players ? copyOf(film.dealt[card]!, film) : undefined} film={film} wide={10.5} pad={1.6} up={scene.after.up[card]!} turns={scene.after.up[card]! && !scene.before.up[card]!} />
                  <span className="id">{place < film.players ? <Badge n={seats[place]!.badge} bot={seats[place]!.bot} /> : <img src={TANK} alt="" />}</span>
                  {film.stamped.includes(place) && <b className="stamp">Out</b>}
                  {card !== place && scene.after.up[card] && <Tape size={1.7} wide={9.9}>{`from ${name(card)}`}</Tape>}
                </span>
                <span className="player"><OneLine>{name(place)}</OneLine></span>
                {said && <Lie card={said} wide={step} />}
              </li>
            )
          })}
        </ul>
      ))}
    </div>
  )
}

/**
 * Sets everything that moves to the scene's true age: when it opens, and again when the page is looked at after a while.
 * A scene that opens on a hidden page would otherwise count from the moment somebody looks.
 */
function usePlayedFrom(began: number) {
  const root = useRef<HTMLDivElement>(null)
  const start = useRef(began)
  start.current = began
  useLayoutEffect(() => {
    const seek = () => { for (const a of root.current!.getAnimations({ subtree: true })) a.currentTime = Date.now() - start.current }
    seek()
    document.addEventListener('visibilitychange', seek)
    return () => document.removeEventListener('visibilitychange', seek)
  }, [])
  return root
}

const Whole = ({ src, className = '' }: { src: string; className?: string }) => <img className={`whole ${className}`} src={src} alt="" />

/**
 * Give it a key for each scene, so that every scene starts anew and a new message changes nothing. `began` is when it
 * started on this page's own clock. Never call anything in here `out`, `ending`, `cards` or `vat-row`: those are other
 * screens, with styles of their own.
 */
export function FilmScreen({ film, scene, seats, claims, choose, began }: { film: Film; scene: Scene; seats: Seats; claims: readonly Claim[]; choose: Choose; began: number }) {
  const root = usePlayedFrom(began)
  const name = (place: number) => (place < film.players ? seats[place]!.name : vat(place - film.players))
  const lie = (seat: number) => falseClaim(film, scene, claims, seat)
  const closing = scene.shape === 'closing'
  const [line1, line2] = closing ? closingOf(film, seats, name, choose) : captionOf(film, scene, name)
  const sleeper = sleeperOf(film, scene)
  const chairs = scene.room === 'machine' ? scene.raised : []
  const e = scene.event
  const when = e && whenIn(scene, e)
  const hung = scene.raised.map((place) => ({ place, at: raisedAt(film, scene, place) }))
  return (
    <div ref={root} className={`tv painted film is-${scene.shape}`} data-scene={scene.no} data-shape={scene.shape} style={vars({ '--long': `${scene.ms / 1000}s` })}>
      <Whole src={PAINTING[scene.room]} />
      {sleeper !== undefined && <><Whole src={PILLOW} /><span className="sleeper"><Head n={seats[sleeper]!.badge} bot={seats[sleeper]!.bot} /></span><Whole src={BLANKET} className="blanket" /></>}
      {chairs.map((place, i) => <span key={place} className="strapped" style={box([18.7, 46.6][i]!, 10)}><Head n={seats[place]!.badge} bot={seats[place]!.bot} /></span>)}
      {scene.room === 'vats' && [0, 1, 2].map((i) => <b key={i} className="tank-name" style={box(tank(i) - 2.4, 40, 4.8)}>{vat(i)}</b>)}
      {scene.shape === 'title' && <><b className="last-night">Last<br />night</b><b className="stamp big">Out</b></>}
      {castOf(film, scene).map(({ seat, src, x, high, sunk = 0, flip, plate = 19 }) => (
        <div key={seat} className={`figure is-${film.dealt[seat]}`} style={{ left: `${x}rem`, top: `${LEDGE - high + sunk}rem`, height: `${high}rem`, ...vars({ '--in': x < 40 ? '-5rem' : '5rem', '--beat': `${-seat * 0.7}s` }) }}>
          {src === CARD_ART.copycat ? <span className="cat"><img src={src} alt="" /><img className={`paper ${e?.type === 'copycat-looks' ? 'drawn' : ''}`} src={FACE_ART[copyOf('copycat', film)!]} alt="" /></span>
            : <img className={flip ? 'flip' : ''} src={src} alt="" />}
          <Plate seat={seat} seats={seats} style={{ width: `${plate}rem`, bottom: `${sunk + 0.1}rem` }} />
          {lie(seat) && <Lie card={lie(seat)!} wide={16} style={{ bottom: `${sunk + 4}rem` }} />}
        </div>
      ))}
      {hung.map(({ place, at }) => place < film.players && <Plate key={place} seat={place} seats={seats} style={{ ...box(at.x + WIDE / 2 - (chairs.length ? 6.8 : 7.8), at.y + HIGH + 0.15, chairs.length ? 13.6 : 15.6) }} />)}
      {(e?.type === 'psychic-player' || e?.type === 'psychic-vats') && <Beam from={film.dealt[e.seat] === 'copycat' ? PAPER_EYE : EYE} on={hung.map((h) => h.at)} />}
      {scene.room === 'machine' && <i className="sparks" />}
      {e?.type === 'monsters-meet' ? <i className="dark" /> : !closing && <i className="flicker" />}
      {closing ? <Wall film={film} scene={scene} seats={seats} name={name} lie={lie} /> : <Shelf film={film} scene={scene} seats={seats} />}
      {scene.swap && <Arrow at={{ x: (hung[0]!.at.x + hung[1]!.at.x + WIDE) / 2 - 1.9, y: (hung[0]!.at.y + hung[1]!.at.y) / 2 + HIGH / 2 - 1.9 }} />}
      {scene.raised.map((place) => <Raised key={place} film={film} scene={scene} place={place} name={name} />)}
      {!closing && <Stamps film={film} />}
      {bubblesOf(film, scene, choose).map(({ place, text }, no) => <Bubble key={no} at={hangsAt(film, scene, place, no)} when={when!.says[no]!} whisper={e?.type === 'superfan-sees' && e.monsters.length > 0}>{text}</Bubble>)}
      <section className="cap">
        <p><Fit size={2.7} wide={86}>{line1}</Fit></p>
        {line2 && <p className="news" style={vars({ '--at': `${when?.news ?? 1.6}s` })}><Fit size={2.7} wide={86}>{line2}</Fit></p>}
      </section>
    </div>
  )
}
