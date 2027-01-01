// What a machine does when its turn comes. It is given what a phone in its seat would show, and dice. Nothing else.
// The rules are Appendix B of plan 008. Five that each looked harmless once cost the crew ten points together, so after
// any change here play every mark again: node sim/crew.mjs
import { lastCard, opinion, reasonAgainst, reasons, replyTo, stories, talkIn, type Said, type Talk } from '../game/claims'
import { shuffle, type Rng } from '../game/engine'
import type { Pick } from '../game/questions'
import { SIDE, VATS, type Role } from '../game/roles'
import { wordsOf } from '../game/said'
import type { Fact, PhoneView } from '../server/views'
import { jokeKind, jokeOf } from './jokes'
import { believe, ownedUp, taleOf, talesOf } from './think'
import type { Turn } from './turns'

export interface Words { says: Said[]; joke: string | null }

const isCrew = (r: Role): boolean => SIDE[r] === 'crew'
const one = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!
/** A little noise, so that two nearly equal choices don't always fall the same way. */
const noise = (rng: Rng, size: number): number => -size * Math.log(-Math.log(rng() + 1e-12) + 1e-12)
const others = (view: PhoneView): number[] => view.players.flatMap((p) => (p.seat !== null && p.seat !== view.you.seat ? [p.seat] : [])).sort((a, b) => a - b)

/** The answer to tonight's question: any legal one. A Psychic looks in two vats one time in three. */
export function choose(view: PhoneView, rng: Rng): Pick {
  const { takes } = view.you.question!
  const seats = takes.filter((t) => t.includes('player')), vats = takes.filter((t) => t.includes('vat'))
  const shape = one(seats.length && vats.length ? (rng() < 2 / 3 ? seats : vats) : takes, rng)
  const many = shape.startsWith('two') ? 2 : 1
  return shape.includes('player')
    ? { kind: 'seats', seats: shuffle(others(view), rng).slice(0, many) }
    : { kind: 'vats', vats: shuffle(Array.from({ length: VATS }, (_, i) => i), rng).slice(0, many).sort() }
}

/** More letters than this can't be read in the time a line stays up, so then the joke goes. */
const READABLE = 150
/** `told`: how many jokes of each list this room has heard. Everybody heard them, so it gives nothing away. */
export function speak(view: PhoneView, turn: Turn, rng: Rng, told: Readonly<Record<string, number>> = {}): Words {
  const talk = talkIn(view), says = saysFor(view, talk, turn, rng)
  const bot = view.players.find((p) => p.seat === turn.seat)?.bot
  const kind = jokeKind(says, turn.does === 'open')
  if (!turn.joke || !bot || !kind) return { says, joke: null }
  const named = says.find((s) => s.is === 'suspect')
  const joke = jokeOf(bot, kind, told, view.code, named && talk.names[named.seat])
  return { says, joke: joke && wordsOf(talk, turn.seat, says).length + joke.length <= READABLE ? joke : null }
}

function saysFor(view: PhoneView, talk: Talk, turn: Turn, rng: Rng): Said[] {
  switch (turn.does) {
    case 'open': return isCrew(view.you.dealt!) ? honest(view, talk, rng) : lie(view, talk, rng)
    case 'reply': return [replyTo(talk, turn.to)!]
    case 'ask': return [{ is: 'ask', seat: turn.to, about: turn.about }]
    case 'judge': {
      const own = ownUp(view, talk, rng)
      if (own) return own
      const seat = whomToThrowOut(view, talk, rng)
      return [seat === null ? { is: 'nobody' } : { is: 'suspect', seat, why: reasons(talk, seat)[0] ?? null }]
    }
  }
}

/** It votes as it last said, unless somebody else has claimed a card since. To throw out nobody, everyone votes for the next seat. */
export function vote(view: PhoneView, rng: Rng): number {
  const talk = talkIn(view), me = view.you.seat!
  const said = view.claims.findLastIndex((c) => c.by === me && c.says.some((s) => s.is === 'suspect' || s.is === 'nobody'))
  const news = view.claims.some((c, i) => i > said && c.by !== me && c.says.some((s) => s.is === 'dealt' || s.is === 'night' || s.is === 'copied'))
  const whom = said >= 0 && !news ? opinion(view.claims, me) : whomToThrowOut(view, talk, rng)
  return typeof whom === 'number' ? whom : (me + 1) % talk.names.length
}

// --- Stories ------------------------------------------------------------------------------------

const tell = (role: Role, fact: Fact | null): Said[] => [{ is: 'dealt', role }, ...(fact ? [{ is: 'night', fact } as const] : [])]

/** The crew tell the truth, but for what would hang them: a bad card taken in the night, or found at dawn. */
function honest(view: PhoneView, talk: Talk, rng: Rng): Said[] {
  const role = view.you.dealt!, fact = view.you.learned?.[0] ?? null
  if (fact?.type === 'thief-steals' && !isCrew(fact.got)) {
    const said = lastCard(talk.claims, fact.target)
    const harmless = talk.cards.filter((r) => isCrew(r) && r !== role)
    return tell(role, { ...fact, got: said && isCrew(said) && said !== role ? said : one(harmless, rng) })
  }
  if (fact?.type === 'guard-checks' && !isCrew(fact.saw)) return tell(role, { ...fact, saw: role })
  return tell(role, fact)
}

/** Ten of a kind are made up, and it takes the one that serves it best, by what somebody who only listened would think. */
const TEN = 10
function lie(view: PhoneView, talk: Talk, rng: Rng): Said[] {
  const me = view.you.seat!, dealt = view.you.dealt!, learned = view.you.learned ?? []
  const monsters = learned.flatMap((f) => (f.type === 'monsters-meet' ? f.others : f.type === 'superfan-sees' ? f.monsters : []))
  const look = learned.find((f) => f.type === 'monster-looks')
  const list = madeUp(talk, me, dealt, monsters, look?.saw ?? null, rng)
  const tales = talesOf(talk)
  const scores = list.map(({ role, fact }) => {
    const pub = believe(talk.cards, tales.map((t, i) => (i === me ? taleOf(role, fact ? [fact] : [], talk.claims.length) : t)), null, rng, 1500)
    const on = (seats: number[]) => seats.reduce((sum, s) => sum + pub.win[s]!, 0)
    if (dealt === 'leaver') return pub.win[me]!
    if (dealt === 'monster') return -pub.win[me]! - 0.5 * on(monsters)
    // The Superfan draws suspicion off the Monsters. With none about, somebody else has to go.
    return monsters.length ? 0.2 * pub.win[me]! - on(monsters) / monsters.length : Math.max(...pub.win.filter((_, i) => i !== me)) - pub.win[me]!
  })
  let best = 0
  if (dealt === 'leaver') {
    // More suspicious than most, but never the worst of the ten, so that it doesn't stand out.
    const byScore = list.map((_, i) => i).sort((a, b) => scores[a]! - scores[b]!)
    best = byScore[6 + Math.floor(rng() * 3)]!
  } else {
    const shaken = scores.map((s) => s + noise(rng, 0.08))
    best = shaken.indexOf(Math.max(...shaken))
  }
  return tell(list[best]!.role, list[best]!.fact)
}

interface Story { role: Role; fact: Fact | null }
/** Two stories are of one kind when they differ only in who and what. */
const kind = ({ role, fact: f }: Story): string => `${role} ${f?.type === 'psychic-vats' ? 'vats' : f?.type === 'psychic-player' ? (f.saw === 'monster' ? 'monster' : 'other') : f?.type === 'guard-checks' ? f.saw === 'guard' : ''}`

/** The kind falls as it would for somebody honest. Choosing that too gave the liars away. */
function madeUp(talk: Talk, me: number, dealt: Role, allies: number[], seen: Role | null, rng: Rng): Story[] {
  const { cards, claims } = talk, N = talk.names.length
  const count = (r: Role) => cards.filter((c) => c === r).length
  const says = talk.names.map((_, i) => (i === me ? null : lastCard(claims, i)))
  const draw = () => crewStory(talk, me, dealt, allies, rng)
  /** A Clone who named the other one leaves no third. After one whose partner is in a vat, another can still say the same. */
  const clones = talk.names.some((_, i) => i !== me && stories(claims, i).at(-1)?.facts.some((f) => f.type === 'pair-meets' && f.others.length > 0))
  const clone = says.includes('pair')
  let first: Story | null = null
  if (seen && isCrew(seen) && !(seen === 'pair' && clones)) {
    // Alone, and it saw a crew card in a vat: nobody else was dealt that one.
    for (let k = 0; k < 4000 && first?.role !== seen; k++) first = draw()
  } else {
    for (let k = 0; k < 200; k++) {
      first = draw()
      const { role } = first
      // Only one Clone can have the other one in a vat. But if no second one ever said so, the first would always be the liar.
      if (role === 'pair' && (clones || rng() > 3 / (N + 2) || (clone && rng() < 1 / 3))) continue
      if (allies.some((a) => says[a] === role) && count(role) < 3) continue
      // The first of two who claim one card would nearly always be the liar.
      if (says.filter((s) => s === role).length >= count(role) && rng() < 1 / 3) continue
      break
    }
  }
  const list = [first!]
  for (let k = 0; k < 400 && list.length < TEN; k++) { const s = draw(); if (kind(s) === kind(first!)) list.push(s) }
  while (list.length < TEN) list.push(first!)
  return list
}

/** One story as an honest crew seat might tell it: a card by its count in the round, a legal night, something it could have seen. */
function crewStory({ cards, claims, names }: Talk, me: number, dealt: Role, allies: number[], rng: Rng): Story {
  const crew = cards.filter(isCrew), role = one(crew, rng)
  const rest = [...cards]
  rest.splice(rest.indexOf(role), 1)
  const someCrew = (): Role => { let r = one(crew, rng); for (let k = 0; r === role && k < 30; k++) r = one(crew, rng); return r }
  const [a, b] = shuffle(names.map((_, i) => i).filter((i) => i !== me), rng) as [number, number]
  /** What that player says it is, if it can be true beside my own story. */
  const said = (seat: number): Role | null => { const r = lastCard(claims, seat); return r && isCrew(r) && r !== role ? r : null }
  switch (role) {
    case 'psychic': {
      if (rng() < 1 / 3) {
        const [v, u] = shuffle([0, 1, 2], rng) as [number, number], [x, y] = shuffle(rest, rng) as [Role, Role]
        return { role, fact: { type: 'psychic-vats', vats: [Math.min(v, u), Math.max(v, u)], saw: [x, y] } }
      }
      // It may have seen the Superfan or the Quitter too, or whoever says so would always be honest. Never at a friend's.
      let saw = one(rest, rng)
      const no = (r: Role) => (allies.includes(a) ? !isCrew(r) : r === 'leaver' && dealt === 'leaver')
      for (let k = 0; no(saw) && k < 30; k++) saw = one(rest, rng)
      if (no(saw)) saw = someCrew()
      // Crew say what they were dealt. So who has spoken was seen with that card, or with a bad one, and never with another crew card.
      if (isCrew(saw) && lastCard(claims, a)) {
        const bad = rest.filter((r) => !isCrew(r) && !no(r))
        saw = said(a) ?? (bad.length ? one(bad, rng) : saw)
      }
      return { role, fact: { type: 'psychic-player', target: a, saw } }
    }
    case 'thief': return { role, fact: { type: 'thief-steals', target: a, got: said(a) ?? someCrew() } }
    case 'tech': return { role, fact: { type: 'tech-swaps', targets: [a, b] } } // in any order, as choose() picks them
    case 'chief': return { role, fact: { type: 'chief-swaps', vat: Math.floor(rng() * VATS) } }
    case 'guard': {
      // Only what can have landed there: the Brain Thief leaves their own card, the Swap Tech any but theirs.
      const thief = cards.includes('thief'), tech = cards.includes('tech')
      let saw: Role = 'guard'
      if (rng() >= 0.85 && (thief || tech)) { saw = thief && (!tech || rng() < 0.5) ? 'thief' : someCrew(); for (let k = 0; saw === 'tech' && k < 30; k++) saw = someCrew() }
      return { role, fact: { type: 'guard-checks', saw } }
    }
    case 'pair': return { role, fact: { type: 'pair-meets', others: [] } }
    default: return { role, fact: null }
  }
}

/** It was dealt a Monster, is fairly sure that somebody took it, and can say who. */
function ownUp(view: PhoneView, talk: Talk, rng: Rng): Said[] | null {
  const me = view.you.seat!, { claims, cards } = talk
  if (view.you.dealt !== 'monster' || ownedUp(claims, me)) return null
  const moved = talk.names.flatMap((_, seat): { seat: number; how: 'stole' | 'swapped' }[] => {
    if (seat === me) return []
    return (stories(claims, seat).at(-1)?.facts ?? []).flatMap((f): { seat: number; how: 'stole' | 'swapped' }[] =>
      f.type === 'thief-steals' && f.target === me ? [{ seat, how: 'stole' }] : f.type === 'tech-swaps' && f.targets.includes(me) ? [{ seat, how: 'swapped' }] : [])
  }).sort((a, b) => Number(b.how === 'stole') - Number(a.how === 'stole'))[0]
  if (!moved || stories(claims, moved.seat).length > 1) return null
  const card = lastCard(claims, moved.seat)!
  if (talk.names.filter((_, i) => lastCard(claims, i) === card).length > cards.filter((c) => c === card).length) return null
  const mind = believe(cards, talesOf(talk), view.you, rng)
  return mind.selfMonster + mind.selfQuitter < 0.4 ? [{ is: 'dealt', role: 'monster' }, { is: 'taken', seat: moved.seat, how: moved.how }] : null
}

// --- Whom to throw out --------------------------------------------------------------------------

/** A seat, or null for nobody. By the side it believes it is on now, which may not be the one it was dealt. */
function whomToThrowOut(view: PhoneView, talk: Talk, rng: Rng): number | null {
  const me = view.you.seat!, N = talk.names.length, tales = talesOf(talk)
  const mind = believe(talk.cards, tales, view.you, rng), table = believe(talk.cards, tales, null, rng)
  const quitter = mind.selfQuitter > 0.5, monster = mind.selfMonster > 0.5
  /** Going by what was said alone, nobody should go. Whoever doesn't say so then is on the other side. */
  const calm = table.nobody > Math.max(...table.win)
  const alone = monster && mind.noMonster > 0.5
  if (calm && (quitter || (monster && !alone))) return null

  const against = talk.names.map((_, i) => reasonAgainst(talk, i) !== null)
  let list = others(view)
  // With no Monster about, somebody has to go, so it never votes the way that keeps everybody in.
  if (alone && N > 2) list = list.filter((i) => i !== (me + 1) % N)
  // Somebody who names a player out of the blue is on the Monster side too often. Half the time it takes one of the accused.
  const accused = list.filter((i) => against[i] && (quitter || (mind.monster[i]! < 0.5 && mind.quitter[i]! < 0.5)))
  if ((quitter || monster) && accused.length && rng() < 0.5) list = accused

  // A Brain Thief knows what they left behind: their own card. One who took something bad would always name the one they
  // robbed, and an honest one hardly ever. Not never, or naming them would clear the speaker. With three players there is
  // only one other to name, and naming that one without a reason gave the Monster away instead.
  const robbed = stories(talk.claims, me).at(-1)?.facts.find((f) => f.type === 'thief-steals')?.target
  if ((quitter || monster) && robbed !== undefined && N > 3 && list.length > 1 && rng() < 0.75 && !['saw-monster', 'monster-moved'].includes(reasonAgainst(talk, robbed)?.type ?? '')) list = list.filter((i) => i !== robbed)

  const heard = talk.names.map((_, i) => talk.names.reduce((sum, _name, j) => {
    if (j === me || opinion(talk.claims, j) !== i) return sum
    return sum + (view.players.find((p) => p.seat === j)?.bot ? 0.25 : 1) / N
  }, 0))
  const score = (i: number): number => {
    const s = quitter ? -table.win[i]!
      : monster ? table.win[i]! + heard[i]! - 3 * mind.monster[i]! - 2 * mind.quitter[i]!
        : (mind.win[i]! + 0.5 * table.win[i]!) / 1.5 + heard[i]!
    return s + (against[i] ? 0.1 : 0) + noise(rng, 0.08)
  }
  const scores = list.map(score), best = Math.max(...scores)
  if (!quitter && !monster && (mind.nobody + 0.5 * table.nobody) / 1.5 + noise(rng, 0.08) > best) return null
  return list[scores.indexOf(best)]!
}
