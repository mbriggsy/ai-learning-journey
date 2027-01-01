// What a machine does when its turn comes. It is given what a phone in its seat would show, and dice. Nothing else.
// The rules are Appendix B of plan 008. Five that each looked harmless once cost the crew ten points together, so after
// any change here play every mark again: node sim/crew.mjs
import { lastCard, opinion, reasonAgainst, reasons, replyTo, stories, talkIn, type Copied, type Said, type Talk } from '../game/claims'
import { shuffle, type Rng } from '../game/engine'
import type { Pick } from '../game/questions'
import { SIDE, VATS, type Role } from '../game/roles'
import { wordsOf } from '../game/said'
import type { Fact, PhoneView } from '../server/views'
import { jokeKind, jokeOf } from './jokes'
import { believe, ownedUp, taleOf, talesOf } from './think'
import type { Turn } from './turns'

export interface Words { says: Said[]; joke: string | null }

/** Safe to say. The Copycat's card is: only whoever was dealt it knows what it counts as, and whoever holds it later isn't told. */
const isCrew = (r: Role): boolean => r === 'copycat' || SIDE[r] === 'crew'
/** The card it played in the night: its own, or the one the Copycat copied. */
const played = (view: PhoneView): Role => view.you.copied?.card ?? view.you.dealt!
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
    case 'open': return isCrew(played(view)) ? honest(view, talk, rng) : lie(view, talk, rng)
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

interface Story { role: Role; copied: Copied | null; fact: Fact | null }
const tell = ({ role, copied, fact }: Story): Said[] => [{ is: 'dealt', role }, ...(copied ? [{ is: 'copied', ...copied } as const] : []), ...(fact ? [{ is: 'night', fact } as const] : [])]
/** What its own phone says it copied. */
const copiedBy = ({ you }: PhoneView): Copied | null => (you.copied ? { seat: you.copied.seat, role: you.copied.card } : null)

/** The crew tell the truth, but for what would hang them: a bad card taken in the night, or found at dawn. */
function honest(view: PhoneView, talk: Talk, rng: Rng): Said[] {
  const role = view.you.dealt!, copied = copiedBy(view), fact = view.you.learned?.[0] ?? null
  if (fact?.type === 'thief-steals' && !isCrew(fact.got)) {
    const mine = (r: Role) => r === role || r === copied?.role
    const said = lastCard(talk.claims, fact.target)
    const harmless = talk.cards.filter((r) => isCrew(r) && !mine(r))
    return tell({ role, copied, fact: { ...fact, got: said && isCrew(said) && !mine(said) ? said : one(harmless, rng) } })
  }
  if (fact?.type === 'guard-checks' && !isCrew(fact.saw)) return tell({ role, copied, fact: { ...fact, saw: role } })
  // Whoever the Copycat copied is the other Clone. That is said already.
  if (fact?.type === 'pair-meets' && copied && fact.others.length === 1) return tell({ role, copied, fact: null })
  return tell({ role, copied, fact })
}

/** Ten of a kind are made up, and it takes the one that serves it best, by what somebody who only listened would think. */
const TEN = 10
function lie(view: PhoneView, talk: Talk, rng: Rng): Said[] {
  const me = view.you.seat!, part = played(view), learned = view.you.learned ?? []
  const monsters = learned.flatMap((f) => (f.type === 'monsters-meet' ? f.others : f.type === 'superfan-sees' ? f.monsters : []))
  const look = learned.find((f) => f.type === 'monster-looks')
  // Somebody says that they are the Copycat and copied this card from me. Somebody honest would say that card too, so two
  // different ones would give us both away. Only after a machine, or somebody I met as a Monster: a person who wasn't at that
  // meeting never copied a Monster, and would learn who lies by naming any card. The Superfan sees it and isn't there.
  const met = part === 'monster' ? monsters : []
  const named = talk.names.map((_, i) => (i !== me && (met.includes(i) || view.players.some((p) => p.seat === i && p.bot)) ? stories(talk.claims, i).at(-1)?.copied : null))
    .find((c) => c?.seat === me && isCrew(c.role))?.role ?? null
  const list = madeUp(talk, me, part, monsters, look?.saw ?? null, copiedBy(view), named, rng)
  const tales = talesOf(talk)
  const scores = list.map(({ role, copied, fact }) => {
    const pub = believe(talk.cards, tales.map((t, i) => (i === me ? taleOf({ role, copied, facts: fact ? [fact] : [] }, talk.claims.length) : t)), null, rng, 1500)
    const on = (seats: number[]) => seats.reduce((sum, s) => sum + pub.win[s]!, 0)
    if (part === 'leaver') return pub.win[me]!
    if (part === 'monster') return -pub.win[me]! - 0.5 * on(monsters)
    // The Superfan draws suspicion off the Monsters. With none about, somebody else has to go.
    return monsters.length ? 0.2 * pub.win[me]! - on(monsters) / monsters.length : Math.max(...pub.win.filter((_, i) => i !== me)) - pub.win[me]!
  })
  let best = 0
  if (part === 'leaver') {
    // More suspicious than most, but never the worst of the ten, so that it doesn't stand out.
    const byScore = list.map((_, i) => i).sort((a, b) => scores[a]! - scores[b]!)
    best = byScore[6 + Math.floor(rng() * 3)]!
  } else {
    const shaken = scores.map((s) => s + noise(rng, 0.08))
    best = shaken.indexOf(Math.max(...shaken))
  }
  return tell(list[best]!)
}

/** Two stories are of one kind when they differ only in who and what. Copying somebody who hasn't said what they were is another kind. */
const kind = ({ claims }: Talk, { role, copied, fact: f }: Story): string => `${role} ${copied ? `${copied.role} ${lastCard(claims, copied.seat) === null}` : ''} ${f?.type === 'psychic-vats' ? 'vats' : f?.type === 'psychic-player' ? (f.saw === 'monster' ? 'monster' : 'other') : f?.type === 'guard-checks' ? f.saw === role : ''}`

/** The kind falls as it would for somebody honest. Choosing that too gave the liars away. `copied`: what the Copycat really copied, when it is the one that lies. `named`: what another one says it copied from me. */
function madeUp(talk: Talk, me: number, part: Role, allies: number[], seen: Role | null, copied: Copied | null, named: Role | null, rng: Rng): Story[] {
  const { cards, claims } = talk, N = talk.names.length
  const count = (r: Role) => cards.filter((c) => c === r).length
  const says = talk.names.map((_, i) => (i === me ? null : lastCard(claims, i)))
  /** Who may be named as the one it copied before they have spoken: they will say the same, as somebody honest would. */
  const friends = copied ? [copied.seat, ...allies] : allies
  /** The Copycat says that it is the Copycat, and lies about the copy. */
  let must: Role | null = copied ? 'copycat' : null
  if (!copied && named && (says.filter((s) => s === named).length < count(named) || rng() >= 1 / 3)) must = named
  const draw = () => crewStory(talk, me, part, allies, friends, must, rng)
  /** A Clone who named the other one leaves no third. After one whose partner is in a vat, another can still say the same. */
  const clones = talk.names.some((_, i) => i !== me && stories(claims, i).at(-1)?.facts.some((f) => f.type === 'pair-meets' && f.others.length > 0))
  const clone = says.includes('pair')
  let first: Story | null = null
  if (must) first = draw()
  else if (seen && isCrew(seen) && !(seen === 'pair' && clones) && !(seen === 'copycat' && says.includes(seen))) {
    // Alone, and it saw a crew card in a vat: nobody else was dealt that one.
    for (let k = 0; k < 4000 && first?.role !== seen; k++) first = draw()
  } else {
    for (let k = 0; k < 200; k++) {
      first = draw()
      const { role } = first
      // Much less often than another card: the real Copycat says so whatever it copied, so the bad side has its share of these already.
      if (role === 'copycat' && rng() < 7 / 8) continue
      // Only one Clone can have the other one in a vat. But if no second one ever said so, the first would always be the liar.
      if (role === 'pair' && (clones || rng() > 3 / (N + 2) || (clone && rng() < 1 / 3))) continue
      if (allies.some((a) => says[a] === role) && count(role) < 3) continue
      // The first of two who claim one card would nearly always be the liar.
      if (says.filter((s) => s === role).length >= count(role) && rng() < 1 / 3) continue
      break
    }
  }
  const list = [first!]
  for (let k = 0; k < 400 && list.length < TEN; k++) { const s = draw(); if (kind(talk, s) === kind(talk, first!)) list.push(s) }
  while (list.length < TEN) list.push(first!)
  return list
}

/** One story as an honest crew seat might tell it: a card by its count in the round, a legal night, something it could have seen. */
function crewStory({ cards, claims, names }: Talk, me: number, part: Role, allies: number[], friends: number[], must: Role | null, rng: Rng): Story {
  const crew = cards.filter(isCrew), role = must ?? one(crew, rng)
  const rest = [...cards]
  rest.splice(rest.indexOf(role), 1)
  const copied = role === 'copycat' ? copyStory({ cards, claims, names }, me, friends, rng) : null
  if (copied) rest.splice(rest.indexOf(copied.role), 1)
  const mine = (r: Role): boolean => r === role || r === copied?.role
  const someCrew = (): Role => { let r = one(crew, rng); for (let k = 0; mine(r) && k < 30; k++) r = one(crew, rng); return r }
  const [a, b] = shuffle(names.map((_, i) => i).filter((i) => i !== me), rng) as [number, number]
  /** What that player says it is, if it can be true beside my own story. */
  const said = (seat: number): Role | null => { const r = lastCard(claims, seat); return r && isCrew(r) && !mine(r) ? r : null }
  const story = (fact: Fact | null): Story => ({ role, copied, fact })
  // The Copycat had the night of the card it copied. Whoever it copied had that card, also when it looked there again.
  switch (copied?.role ?? role) {
    case 'psychic': {
      if (rng() < 1 / 3) {
        const [v, u] = shuffle([0, 1, 2], rng) as [number, number], [x, y] = shuffle(rest, rng) as [Role, Role]
        return story({ type: 'psychic-vats', vats: [Math.min(v, u), Math.max(v, u)], saw: [x, y] })
      }
      if (a === copied?.seat) return story({ type: 'psychic-player', target: a, saw: copied.role })
      // It may have seen the Superfan or the Quitter too, or whoever says so would always be honest. Never at a friend's.
      let saw = one(rest, rng)
      const no = (r: Role) => (allies.includes(a) ? !isCrew(r) : r === 'leaver' && part === 'leaver')
      for (let k = 0; no(saw) && k < 30; k++) saw = one(rest, rng)
      if (no(saw)) saw = someCrew()
      // Crew say what they were dealt. So who has spoken was seen with that card, or with a bad one, and never with another crew card.
      if (isCrew(saw) && lastCard(claims, a)) {
        const bad = rest.filter((r) => !isCrew(r) && !no(r))
        saw = said(a) ?? (bad.length ? one(bad, rng) : saw)
      }
      return story({ type: 'psychic-player', target: a, saw })
    }
    case 'thief': return story({ type: 'thief-steals', target: a, got: a === copied?.seat ? copied.role : said(a) ?? someCrew() })
    case 'tech': return story({ type: 'tech-swaps', targets: [a, b] }) // in any order, as choose() picks them
    case 'chief': return story({ type: 'chief-swaps', vat: Math.floor(rng() * VATS) })
    case 'guard': {
      // Only what can have landed there: the Brain Thief leaves their own card, the Swap Tech any but theirs, and the Copycat any. Whoever says they are the Copycat has no other one to do that.
      const thief = cards.includes('thief'), tech = cards.includes('tech')
      let saw: Role = role
      if (rng() >= 0.85 && (thief || tech)) { saw = thief && (!tech || rng() < 0.5) ? 'thief' : someCrew(); for (let k = 0; saw === 'tech' && (copied || !cards.includes('copycat')) && k < 30; k++) saw = someCrew() }
      return story({ type: 'guard-checks', saw })
    }
    // A friend who says that they copied this Clone would have met it. Anybody else who says so knows that it is false.
    case 'pair': return story({ type: 'pair-meets', others: part !== 'monster' ? [] : allies.filter((i) => { const c = stories(claims, i).at(-1)?.copied; return c?.seat === me && c.role === 'pair' }) })
    default: return story(null)
  }
}

/**
 * Whom a made-up Copycat copied: anybody, and the card they say they were dealt. Of those who haven't spoken a friend, if
 * there is one, and then a card by its count. Never a Clone: the two would have met, and the other one would say so.
 */
function copyStory({ cards, claims, names }: Talk, me: number, friends: number[], rng: Rng): Copied {
  const all = shuffle(names.map((_, i) => i).filter((i) => i !== me), rng), silent = (i: number) => lastCard(claims, i) === null
  const fits = all.filter((i) => { const r = lastCard(claims, i); return r === null || (isCrew(r) && r !== 'copycat' && r !== 'pair') })
  const any = fits[0] ?? all[0]!, seat = silent(any) ? fits.find((i) => silent(i) && friends.includes(i)) ?? any : any
  const said = fits.length ? lastCard(claims, seat) : null
  // A card somebody else has claimed already: the real Copycat's is one now and then, so a made-up one may be, but seldom.
  const count = (list: readonly (Role | null)[], r: Role) => list.filter((x) => x === r).length, told = names.map((_, i) => lastCard(claims, i))
  const could = cards.filter((r) => isCrew(r) && r !== 'copycat' && r !== 'pair')
  let role = one(could, rng)
  for (let k = 0; count(told, role) >= count(cards, role) && rng() < 5 / 6 && k < 30; k++) role = one(could, rng)
  return { seat, role: said ?? role }
}

/** It was dealt a Monster, or copied one, is fairly sure that somebody took it, and can say who. */
function ownUp(view: PhoneView, talk: Talk, rng: Rng): Said[] | null {
  const me = view.you.seat!, { claims, cards } = talk
  if (played(view) !== 'monster' || ownedUp(claims, me)) return null
  /** The Copycat went before everybody. Somebody else who says they are it, when I am, is no such thing. */
  const first = (seat: number) => Number(view.you.dealt !== 'copycat' && lastCard(claims, seat) === 'copycat')
  const moved = talk.names.flatMap((_, seat): { seat: number; how: 'stole' | 'swapped' }[] => {
    if (seat === me) return []
    return (stories(claims, seat).at(-1)?.facts ?? []).flatMap((f): { seat: number; how: 'stole' | 'swapped' }[] =>
      f.type === 'thief-steals' && f.target === me ? [{ seat, how: 'stole' }] : f.type === 'tech-swaps' && f.targets.includes(me) ? [{ seat, how: 'swapped' }] : [])
  }).sort((a, b) => first(b.seat) - first(a.seat) || Number(b.how === 'stole') - Number(a.how === 'stole'))[0] // the one that moved it first
  if (!moved || stories(claims, moved.seat).length > 1) return null
  const card = lastCard(claims, moved.seat)!
  if (talk.names.filter((_, i) => lastCard(claims, i) === card).length > cards.filter((c) => c === card).length) return null
  const mind = believe(cards, talesOf(talk), view.you, rng)
  return mind.selfMonster + mind.selfQuitter < 0.4 ? [...tell({ role: view.you.dealt!, copied: copiedBy(view), fact: null }), { is: 'taken', seat: moved.seat, how: moved.how }] : null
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
  // With the Copycat about, the crew hardly ever pass over a reason. Then it does so more often, and turns on a friend when
  // nobody else stands accused.
  const copycat = talk.cards.includes('copycat')
  // A Copycat has just spoken up for whoever it says it copied, when that one says the same. To turn on them is what only the
  // bad ones did. Unless somebody says they moved that card since.
  const told = talk.names.map((_, i) => stories(talk.claims, i).at(-1)), copy = told[me]?.copied
  const moved = (seat: number) => told.some((s, i) => s?.facts.some((f) => (f.type === 'thief-steals' ? f.target === seat || i === seat : f.type === 'tech-swaps' ? f.targets.includes(seat) : f.type === 'chief-swaps' && i === seat)))
  if ((quitter || monster) && copy && told[copy.seat]?.role === copy.role && !moved(copy.seat) && list.length > 1 && rng() < 0.9) list = list.filter((i) => i !== copy.seat)
  const blamed = list.filter((i) => against[i])
  const strangers = blamed.filter((i) => quitter || (mind.monster[i]! < 0.5 && mind.quitter[i]! < 0.5))
  const accused = strangers.length || !copycat ? strangers : blamed
  if ((quitter || monster) && accused.length && rng() < (!copycat ? 0.5 : N === 4 ? 0.9 : 0.75)) list = accused

  // A Brain Thief knows what they left behind: their own card. One who took something bad would always name the one they
  // robbed, and an honest one hardly ever. Not never, or naming them would clear the speaker. With three players there is
  // only one other to name, and naming that one without a reason gave the Monster away instead.
  const robbed = stories(talk.claims, me).at(-1)?.facts.find((f) => f.type === 'thief-steals')?.target
  if ((quitter || monster) && robbed !== undefined && N > 3 && list.length > 1 && rng() < 0.75 && !['saw-monster', 'monster-moved'].includes(reasonAgainst(talk, robbed)?.type ?? '')) list = list.filter((i) => i !== robbed)

  const heard = talk.names.map((_, i) => talk.names.reduce((sum, _name, j) => {
    if (j === me || opinion(talk.claims, j) !== i) return sum
    return sum + (view.players.find((p) => p.seat === j)?.bot ? 0.25 : 1) / N
  }, 0))
  // With the Copycat about, its story and the one it copied back each other up, and at a small table whoever has said nothing
  // stood out. They may only not have found the button. Not at bigger ones, or saying nothing would be the best way to hide.
  const silent = (i: number) => copycat && N <= 5 && !told[i] && !view.players.find((p) => p.seat === i)?.bot
  const score = (i: number): number => {
    const s = quitter ? -table.win[i]!
      : monster ? table.win[i]! + heard[i]! - 3 * mind.monster[i]! - 2 * mind.quitter[i]!
        : (mind.win[i]! + 0.5 * table.win[i]!) / 1.5 + heard[i]!
    return s + (against[i] ? 0.1 : 0) - (silent(i) ? 0.1 : 0) + noise(rng, 0.08)
  }
  const scores = list.map(score), best = Math.max(...scores)
  if (!quitter && !monster && (mind.nobody + 0.5 * table.nobody) / 1.5 + noise(rng, 0.08) > best) return null
  return list[scores.indexOf(best)]!
}
