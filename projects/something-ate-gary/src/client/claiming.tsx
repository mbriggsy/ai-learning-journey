// On the phone: telling the machines what you were and whom you suspect, and the list of what everyone said. Nothing here
// looks at the card this phone holds. The steps follow the card you say, so a claim looks the same whoever makes it.
import { useState, type ReactNode } from 'react'
import { claimOf } from './bubbles'
import { opinion, stories, talkIn, type Said } from '../game/claims'
import { MAX_PLAYERS, VATS, type Role } from '../game/roles'
import { makeRoom, wordsOf } from '../game/said'
import type { FromScreen } from '../server/messages'
import type { Fact, PhoneView, PublicView } from '../server/views'
import { Badge, Face, Name, useTap, VatTank } from './parts'
import { bare, namer, the, vat } from './words'
import './claiming.css'

export { claimOf }
type Send = (m: FromScreen) => void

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
function didText(f: Fact, name: (seat: number) => string): string {
  switch (f.type) {
    case 'pair-meets': return f.others.length ? `The other one is ${f.others.map(name).join(' and ')}.` : 'The other one is in a vat.'
    case 'psychic-player': return `Looked at ${name(f.target)}: ${bare(f.saw)}.`
    case 'psychic-vats': return `${vat(f.vats[0])}: ${bare(f.saw[0])}. ${vat(f.vats[1])}: ${bare(f.saw[1])}.`
    case 'thief-steals': return `Took ${name(f.target)}’s card: ${bare(f.got)}.`
    case 'tech-swaps': return `Swapped ${name(f.targets[0])} and ${name(f.targets[1])}.`
    case 'chief-swaps': return `Swapped with ${vat(f.vat)}.`
    case 'guard-checks': return f.saw === 'guard' ? 'Still that at dawn.' : `At dawn: ${bare(f.saw)}.`
    default: return ''
  }
}

/** One line for each seat: the newest card, what they did, and whom they suspect. No jokes. */
export function WhatTheySaid({ view }: { view: PhoneView }) {
  const name = namer(view), { claims } = view
  return (
    <section className="heard">
      <h2>What everyone said</h2>
      <ul>
        {view.players.filter((p) => p.seat !== null).sort((a, b) => a.seat! - b.seat!).map((p) => {
          const story = stories(claims, p.seat!).at(-1), thinks = opinion(claims, p.seat!)
          const taken = claims.flatMap((c) => (c.by === p.seat ? c.says : [])).find((s) => s.is === 'taken')
          const lines = [
            taken ? `Was dealt ${the('monster')}. ${taken.how === 'stole' ? `${name(taken.seat)} took it.` : `${name(taken.seat)} swapped it away.`}` : story ? `${bare(story.role)}. ${story.facts.map((f) => didText(f, name)).join(' ')}` : '',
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
interface Draft { role?: Role; mate?: number | 'vat'; seats: number[]; vats: number[]; saw: Role[]; bare?: boolean; suspect?: number | 'nobody' }
type Step = 'role' | 'mate' | 'look' | 'victim' | 'two' | 'vat' | 'saw' | 'suspect' | 'say'
const EMPTY: Draft = { seats: [], vats: [], saw: [] }

function stepOf(d: Draft, about: 'card' | 'suspect'): Step {
  if (about === 'suspect') return d.suspect === undefined ? 'suspect' : 'say'
  if (!d.role) return 'role'
  if (d.bare) return 'say'
  const looked = d.seats.length === 1 || d.vats.length === 2
  switch (d.role) {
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
  const role = d.role!, night = (fact: Fact): Said[] => [{ is: 'dealt', role }, { is: 'night', fact }]
  if (d.bare) return [{ is: 'dealt', role }]
  switch (role) {
    case 'pair': return night({ type: 'pair-meets', others: d.mate === 'vat' ? [] : [d.mate!] })
    case 'psychic': return night(d.seats.length ? { type: 'psychic-player', target: d.seats[0]!, saw: d.saw[0]! } : { type: 'psychic-vats', vats: [d.vats[0]!, d.vats[1]!], saw: [d.saw[0]!, d.saw[1]!] })
    case 'thief': return night({ type: 'thief-steals', target: d.seats[0]!, got: d.saw[0]! })
    case 'tech': return night({ type: 'tech-swaps', targets: [d.seats[0]!, d.seats[1]!] })
    case 'chief': return night({ type: 'chief-swaps', vat: d.vats[0]! })
    case 'guard': return night({ type: 'guard-checks', saw: d.saw[0]! })
    default: return [{ is: 'dealt', role }]
  }
}

const toggled = (list: number[], n: number): number[] => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n])

/** Takes the place of the talk page until it is said, or until you go back. */
export function Claiming({ view, about, now, send, close }: { view: PhoneView; about: 'card' | 'suspect'; now: number; send: Send; close: () => void }) {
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
  /** A card can be seen as often as the round has it. Your own counts, but the Night Guard looked at that very one. */
  const left = view.mix!.filter((c) => c.count > (d.role === 'guard' ? 0 : [d.role, ...d.saw].filter((r) => r === c.role).length)).map((c) => c.role)

  const talk = talkIn(view)
  const title = {
    role: 'What do you say you were dealt?', mate: `Who is the other ${bare('pair')}?`, look: 'Where did you look?', victim: 'Whose card did you take?', two: 'Whose cards did you swap?', vat: 'Which vat?',
    saw: d.role === 'guard' ? 'What was your card at dawn?' : d.role === 'thief' ? `What did you get from ${d.seats.length ? name(d.seats[0]!) : ''}?` : d.seats.length ? `What did ${name(d.seats[0]!)} have?` : `What was in ${vat(d.vats[d.saw.length] ?? 0)}?`,
    suspect: 'Who do you think it is?', say: 'You are about to say',
  }[step]
  return (
    <>
      <h1>{title}</h1>
      <main className="claiming">
        {step === 'role' && cards(view.mix!.map((c) => c.role), (role) => go({ role }))}
        {step === 'mate' && <>{seats((mate) => go({ mate }))}<Tap className="choice claim-wide" tap={() => go({ mate: 'vat' })}>It was in a vat</Tap></>}
        {step === 'look' && <><p>One player, or two vats.</p>{vats((v) => tick({ vats: toggled(d.vats, v), seats: [] }), d.vats)}{seats((s) => go({ seats: [s], vats: [] }))}</>}
        {step === 'victim' && seats((s) => go({ seats: [s] }))}
        {step === 'two' && <><p>Two players.</p>{seats((s) => tick({ seats: toggled(d.seats, s) }), d.seats)}</>}
        {step === 'vat' && vats((v) => go({ vats: [v] }))}
        {step === 'saw' && cards(left, (r) => go({ saw: [...d.saw, r] }))}
        {step === 'suspect' && <>{seats((s) => go({ suspect: s }))}<Tap className="choice claim-wide" tap={() => go({ suspect: 'nobody' })}>Nobody. They are all in the vats.</Tap></>}
        {step === 'say' && <><blockquote className="about-to">{wordsOf({ ...talk, claims: makeRoom(talk, view.you.seat!, saysOf(d), (view.pausedAt ?? now) - view.startedAt) }, view.you.seat!, saysOf(d))}</blockquote><p>It doesn’t have to be true. The main board says it out loud.</p></>}
      </main>
      <footer className="claim-foot">
        {step === 'say' ? <Tap className="go" tap={() => { send({ type: 'say', phaseNo: view.phaseNo, says: saysOf(d) }); close() }}>Say it</Tap>
          : d.role && <Tap className="go" tap={() => go({ bare: true })}>Just say that</Tap>}
        <Tap className="plain" tap={back}>Back</Tap>
      </footer>
    </>
  )
}
