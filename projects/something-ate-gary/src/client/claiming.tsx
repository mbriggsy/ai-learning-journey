// On the phone: telling the machines what you were and whom you suspect, and the list of what everyone said. Nothing here
// looks at the card this phone holds. The steps follow the card you say, so a claim looks the same whoever makes it.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { claimOf, heardSoFar } from './bubbles'
import { opinion, stories, talkIn, type Said } from '../game/claims'
import { MAX_PLAYERS, VATS, type Role } from '../game/roles'
import { makeRoom, wordsOf } from '../game/said'
import type { FromScreen } from '../server/messages'
import type { Fact, PhoneView, PublicView } from '../server/views'
import { Badge, Face, Name, useTap, VatTank } from './parts'
import { bare, namer, the, vat } from './words'
import './claiming.css'

export { claimOf }
/** False when it couldn't be sent. */
type Send = (m: FromScreen) => boolean

export const hasMachines = (view: PublicView): boolean => view.players.some((p) => p.bot && (p.seat !== null || view.phase === 'lobby' || view.phase === 'result'))

/** If everyone votes for the next player in the round's order, nobody has two votes. */
export function nextInLine(view: PhoneView): string {
  const count = view.players.filter((p) => p.seat !== null).length
  return namer(view)((view.you.seat! + 1) % count)
}

function Tap({ className, tap, children, chosen }: { className: string; tap: () => void; children: ReactNode; chosen?: boolean }) {
  return <button type="button" className={className} {...(chosen === undefined ? {} : { 'aria-pressed': chosen })} {...useTap(tap)}>{children}</button>
}

/** The captain's button for the empty chairs. It says the number it will come to, so a second tap adds nobody. */
export function FillTable({ view, send }: { view: PhoneView; send: Send }) {
  const n = view.players.length
  if (n >= MAX_PLAYERS) return null
  const to = n < 5 ? 5 : n + 1
  return <Tap className="plain" tap={() => send({ type: 'fill', phaseNo: view.phaseNo, to })}>{n < 5 ? 'Fill the table to 5 with computer players' : 'Add a computer player'}</Tap>
}

export function ClaimButtons({ tap }: { tap: (about: 'card' | 'suspect') => void }) {
  return (
    <div className="claim-buttons">
      <p>The machines can’t hear you. Tell them here.</p>
      <Tap className="go" tap={() => tap('card')}>Say what I was</Tap>
      <Tap className="go" tap={() => tap('suspect')}>Say who I suspect</Tap>
    </div>
  )
}

// --- The list -----------------------------------------------------------------------------------

/** What somebody says they did, told by somebody else. */
function didText(f: Fact, card: Role, name: (seat: number) => string): string {
  switch (f.type) {
    case 'pair-meets': return f.others.length ? `The other ${f.others.length > 1 ? 'ones are' : 'one is'} ${f.others.map(name).join(' and ')}.` : 'The other one is in a vat.'
    case 'psychic-player': return `Looked at ${name(f.target)}: ${bare(f.saw)}.`
    case 'psychic-vats': return `${vat(f.vats[0])}: ${bare(f.saw[0])}. ${vat(f.vats[1])}: ${bare(f.saw[1])}.`
    case 'thief-steals': return `Took ${name(f.target)}’s card: ${bare(f.got)}.`
    case 'tech-swaps': return `Swapped ${name(f.targets[0])} and ${name(f.targets[1])}.`
    case 'chief-swaps': return `Swapped with ${vat(f.vat)}.`
    case 'guard-checks': return f.saw === card ? (card === 'copycat' ? `Still ${the(card)} at dawn.` : 'Still that at dawn.') : `At dawn: ${bare(f.saw)}.`
    default: return ''
  }
}

/** One line for each seat: the newest card, what they did, and whom they suspect. No jokes. */
export function WhatTheySaid({ view, now }: { view: PhoneView; now: number }) {
  const name = namer(view), heard = heardSoFar(view, now).length
  // Nobody reads a line here before the main board has said it: until then it can still be taken back. Your own shows at once.
  const claims = view.claims.filter((c, i) => i < heard || c.by === view.you.seat)
  return (
    <section className="heard">
      <h2>What everyone said</h2>
      <ul>
        {view.players.filter((p) => p.seat !== null).sort((a, b) => a.seat! - b.seat!).map((p) => {
          const story = stories(claims, p.seat!).at(-1), thinks = opinion(claims, p.seat!)
          const taken = claims.flatMap((c) => (c.by === p.seat ? c.says : [])).find((s) => s.is === 'taken')
          const lines = [
            taken ? `${story?.role === 'copycat' ? 'Copied' : 'Was dealt'} ${the('monster')}. ${taken.how === 'stole' ? `${name(taken.seat)} took it.` : `${name(taken.seat)} swapped it away.`}` : story ? [`${bare(story.role)}.`, ...(story.copied ? [`Copied ${name(story.copied.seat)}: ${bare(story.copied.role)}.`] : []), ...story.facts.map((f) => didText(f, story.role, name))].join(' ') : '',
            thinks === 'nobody' ? 'Says it was nobody.' : thinks !== null ? `Suspects ${name(thinks)}.` : '',
          ]
          return <li key={p.id}><Badge n={p.badge} bot={p.bot} /><p><b>{p.name}</b> {lines.join(' ')}</p></li>
        })}
      </ul>
    </section>
  )
}

// --- The steps ----------------------------------------------------------------------------------

/** What has been tapped so far. `bare`: only the card, and nothing about the night. */
interface Draft { role?: Role; copy?: number; copied?: Role; mate?: number | 'vat'; seats: number[]; vats: number[]; saw: Role[]; bare?: boolean; suspect?: number | 'nobody' }
type Step = 'role' | 'copy' | 'copied' | 'mate' | 'look' | 'victim' | 'two' | 'vat' | 'saw' | 'suspect' | 'say'
const EMPTY: Draft = { seats: [], vats: [], saw: [] }
/** The card whose night it was: the Copycat had that of the card it copied. */
const actedAs = (d: Draft): Role | undefined => d.copied ?? d.role

function stepOf(d: Draft, about: 'card' | 'suspect'): Step {
  if (about === 'suspect') return d.suspect === undefined ? 'suspect' : 'say'
  if (!d.role) return 'role'
  if (d.bare) return 'say'
  if (d.role === 'copycat') {
    if (d.copy === undefined) return 'copy'
    if (!d.copied) return 'copied'
    // Whoever it copied is the other Clone. That is said already.
    if (d.copied === 'pair') return 'say'
  }
  const looked = d.seats.length === 1 || d.vats.length === 2
  switch (actedAs(d)) {
    case 'pair': return d.mate === undefined ? 'mate' : 'say'
    case 'psychic': return !looked ? 'look' : d.saw.length < (d.seats.length || 2) ? 'saw' : 'say'
    case 'thief': return d.seats.length < 1 ? 'victim' : d.saw.length < 1 ? 'saw' : 'say'
    case 'tech': return d.seats.length < 2 ? 'two' : 'say'
    case 'chief': return d.vats.length < 1 ? 'vat' : 'say'
    case 'guard': return d.saw.length < 1 ? 'saw' : 'say'
    default: return 'say'
  }
}

function saysOf(d: Draft): Said[] {
  if (d.suspect !== undefined) return [d.suspect === 'nobody' ? { is: 'nobody' } : { is: 'suspect', seat: d.suspect, why: null }]
  const card: Said[] = [{ is: 'dealt', role: d.role! }, ...(d.copied ? [{ is: 'copied', seat: d.copy!, role: d.copied } as const] : [])]
  const night = (fact: Fact): Said[] => [...card, { is: 'night', fact }]
  if (d.bare || d.copied === 'pair') return card
  switch (actedAs(d)) {
    case 'pair': return night({ type: 'pair-meets', others: d.mate === 'vat' ? [] : [d.mate!] })
    case 'psychic': return night(d.seats.length ? { type: 'psychic-player', target: d.seats[0]!, saw: d.saw[0]! } : { type: 'psychic-vats', vats: [d.vats[0]!, d.vats[1]!], saw: [d.saw[0]!, d.saw[1]!] })
    case 'thief': return night({ type: 'thief-steals', target: d.seats[0]!, got: d.saw[0]! })
    case 'tech': return night({ type: 'tech-swaps', targets: [d.seats[0]!, d.seats[1]!] })
    case 'chief': return night({ type: 'chief-swaps', vat: d.vats[0]! })
    case 'guard': return night({ type: 'guard-checks', saw: d.saw[0]! })
    default: return card
  }
}

const toggled = (list: number[], n: number): number[] => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n])

/** A second tap meant for the button that stood here before doesn't count. */
const TOO_SOON = 500
/** After this long without an answer, "Say it" can be tapped again. By then the link has been made anew. */
const NO_WORD = 4_000

/** Takes the place of the talk page until the station has it, or until you go back. */
export function Claiming({ view, about, now, send, problem, close }: { view: PhoneView; about: 'card' | 'suspect'; now: number; send: Send; problem?: string | undefined; close: () => void }) {
  /** Every step so far, the newest last, so each can be taken back. */
  const [past, setPast] = useState<Draft[]>([EMPTY])
  const d = past.at(-1)!, step = stepOf(d, about), name = namer(view)
  const go = (change: Partial<Draft>) => setPast([...past, { ...d, ...change }])
  /** A tick that isn't a step yet: the first of two. */
  const tick = (change: Partial<Draft>) => {
    const next = { ...d, ...change }
    setPast(stepOf(next, about) === step ? [...past.slice(0, -1), next] : [...past.slice(0, -1), d, next])
  }
  const back = () => {
    if (past.length === 1) return close()
    // Without the first tick of two, or the second one would be there already.
    const last = past.at(-2)!
    setPast([...past.slice(0, -2), step === 'say' || stepOf(last, about) !== 'two' && stepOf(last, about) !== 'look' ? last : { ...last, seats: [], vats: [] }])
  }

  // It is said once the record has it. A tap that went nowhere leaves every step where it was.
  const mine = view.claims.filter((c) => c.by === view.you.seat), newest = `${mine.length} ${JSON.stringify(mine.at(-1))}`
  const [before, setBefore] = useState<string | null>(null)
  /** No answer for a while: it may be said again. If the first one got there after all, the page still shuts. */
  const [again, setAgain] = useState(false)
  const waiting = before !== null && !again
  const shown = useRef(0)
  useEffect(() => { shown.current = Date.now() }, [step])
  // The talk page says why, when the station won't have it.
  useEffect(() => { if (before !== null && (newest !== before || problem)) close() })
  useEffect(() => {
    if (!waiting) return
    const t = setTimeout(() => setAgain(true), NO_WORD)
    return () => clearTimeout(t)
  }, [waiting])
  const say = () => {
    if (waiting || Date.now() - shown.current < TOO_SOON) return
    if (!send({ type: 'say', phaseNo: view.phaseNo, says: saysOf(d) })) return
    setBefore(newest)
    setAgain(false)
  }

  const people = view.players.filter((p) => p.seat !== null && p.seat !== view.you.seat).sort((a, b) => a.seat! - b.seat!)
  const seats = (pick: (seat: number) => void, chosen?: number[]) => (
    <div className="people">{people.map((p) => <Tap key={p.id} className="choice" chosen={chosen?.includes(p.seat!) ?? false} tap={() => pick(p.seat!)}><Badge n={p.badge} bot={p.bot} /><Name>{p.name}</Name></Tap>)}</div>
  )
  const vats = (pick: (v: number) => void, chosen?: number[]) => (
    <div className="vats">{Array.from({ length: VATS }, (_, v) => <Tap key={v} className="choice vat" chosen={chosen?.includes(v) ?? false} tap={() => pick(v)}><VatTank /><span>{vat(v)}</span></Tap>)}</div>
  )
  const cards = (list: Role[], pick: (r: Role) => void) => (
    <ul className="mix claim-cards">{list.map((r) => <li key={r}><Tap className="choice" tap={() => pick(r)}><Face role={r} /><span>{bare(r)}</span></Tap></li>)}</ul>
  )
  /**
   * A card can be seen as often as the round has it. Your own counts and the one you copied, but the Night Guard looked at
   * that very one, and the Copycat may have moved your own to where you looked.
   */
  const own = d.role !== 'copycat' && view.mix!.some((c) => c.role === 'copycat') ? undefined : d.role
  const left = view.mix!.filter((c) => c.count > (actedAs(d) === 'guard' ? 0 : [own, d.copied, ...d.saw].filter((r) => r === c.role).length)).map((c) => c.role)
  /** Whoever the Copycat copied had that card, also when it looks there again. */
  const seen = d.copied && d.seats.length === 1 && d.seats[0] === d.copy ? [d.copied] : left

  const talk = talkIn(view)
  const title = {
    role: 'What do you say you were dealt?', copy: 'Whose card did you copy?', copied: `What did ${d.copy !== undefined ? name(d.copy) : ''} have?`, mate: `Who is the other ${bare('pair')}?`, look: 'Where did you look?', victim: 'Whose card did you take?', two: 'Whose cards did you swap?', vat: 'Which vat?',
    saw: actedAs(d) === 'guard' ? 'What was your card at dawn?' : actedAs(d) === 'thief' ? `What did you get from ${d.seats.length ? name(d.seats[0]!) : ''}?` : d.seats.length ? `What did ${name(d.seats[0]!)} have?` : `What was in ${vat(d.vats[d.saw.length] ?? 0)}?`,
    suspect: 'Who do you think it is?', say: 'You are about to say',
  }[step]
  return (
    <>
      <h1>{title}</h1>
      <main className="claiming">
        {step === 'role' && cards(view.mix!.map((c) => c.role), (role) => go({ role }))}
        {step === 'copy' && seats((copy) => go({ copy }))}
        {step === 'copied' && cards(left, (copied) => go({ copied }))}
        {step === 'mate' && <>{seats((mate) => go({ mate }))}<Tap className="choice claim-wide" tap={() => go({ mate: 'vat' })}>It was in a vat</Tap></>}
        {step === 'look' && <><p>One player, or two vats.</p>{vats((v) => tick({ vats: toggled(d.vats, v), seats: [] }), d.vats)}{seats((s) => go({ seats: [s], vats: [] }))}</>}
        {step === 'victim' && seats((s) => go({ seats: [s] }))}
        {step === 'two' && <><p>Two players.</p>{seats((s) => tick({ seats: toggled(d.seats, s) }), d.seats)}</>}
        {step === 'vat' && vats((v) => go({ vats: [v] }))}
        {step === 'saw' && cards(seen, (r) => go({ saw: [...d.saw, r] }))}
        {step === 'suspect' && <>{seats((s) => go({ suspect: s }))}<Tap className="choice claim-wide" tap={() => go({ suspect: 'nobody' })}>{talk.cards.includes('copycat') ? 'Nobody. No Monster is here.' : 'Nobody. They are all in the vats.'}</Tap></>}
        {step === 'say' && <><blockquote className="about-to">{wordsOf({ ...talk, claims: makeRoom(talk, view.you.seat!, saysOf(d), (view.pausedAt ?? now) - view.startedAt) }, view.you.seat!, saysOf(d))}</blockquote><p>It doesn’t have to be true. The main board says it out loud.</p></>}
      </main>
      <footer className="claim-foot">
        {problem && !waiting && <p className="problem" role="alert">{problem}</p>}
        {step === 'say' ? <Tap className="go" tap={say}>{waiting ? 'Saying it' : 'Say it'}</Tap>
          : d.role && <Tap className="go" tap={() => go({ bare: true })}>Just say that</Tap>}
        <Tap className="plain" tap={back}>Back</Tap>
      </footer>
    </>
  )
}
