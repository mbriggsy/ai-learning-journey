// What everybody says they were dealt, did and suspect. One list on the round, oldest first, and every screen gets it.
// Nothing here knows a card. It all comes from what was said, so nothing worked out here can give a secret away.
import type { Fact, PublicView } from '../server/views'
import { CARD, VATS, type Role } from './roles'

/** `seat` is always a place in the round. Kinds may be added. None is renamed or dropped: saved rooms hold them. */
export type Said =
  | { is: 'dealt'; role: Role }
  | { is: 'copied'; seat: number; role: Role }
  | { is: 'night'; fact: Fact }
  | { is: 'suspect'; seat: number; why: Why | null }
  /** Every Monster is in the vats, so nobody should go out. */
  | { is: 'nobody' }
  /** A machine can't hear the room. `seat` is null when it asks everybody. */
  | { is: 'ask'; seat: number | null; about: 'card' | 'suspect' }
  /** Only from a machine that owns up: how the Monster it was dealt went away. */
  | { is: 'taken'; seat: number; how: 'stole' | 'swapped' }
  | { is: 'reply'; seat: number; about: About; fits: boolean; why: Why | null }
export type About = 'card' | 'suspect' | 'nobody'

/** Why somebody is suspected. It holds all its sentence needs: the record may grow, and a line says what was true then. */
export interface Why {
  type: 'two-claims' | 'stories-clash' | 'guard-kept' | 'saw-monster' | 'monster-moved' | 'unbacked'
  /** Whose claims it rests on, whoever put the card there first. Then, in order, whoever moved it. */
  by: number[]
  /** The card `by[0]` puts somewhere. */
  role: Role | null
  /** Where: seats, then vats. Their own seat when it is their own card. Null for a Clone's "in a vat". */
  at: number | null
}

export interface Claim {
  by: number
  /** Milliseconds from the start of the talk, by the round's clock. */
  at: number
  says: Said[]
  joke: string | null
}

/** All that is needed to understand the talk. The server makes it from the round, a screen from its view. */
export interface Talk { claims: readonly Claim[]; names: readonly string[]; cards: readonly Role[] }

/** The same from a screen's view. Nobody can be removed while a round runs, and the result has its own list of seats. */
export function talkIn(view: Pick<PublicView, 'players' | 'mix' | 'claims' | 'result'>): Talk {
  const names: string[] = view.result?.seats.map((s) => s.name) ?? []
  if (!view.result) for (const p of view.players) if (p.seat !== null) names[p.seat] = p.name
  return { claims: view.claims, names, cards: (view.mix ?? []).flatMap((c) => Array<Role>(c.count).fill(c.role)) }
}

export const MOST_CLAIMS = 10

/** What somebody says the Copycat copied: whose card, and which. */
export type Copied = Omit<Extract<Said, { is: 'copied' }>, 'is'>
/** `copied` is null but for a Copycat that says more than its card. `facts` is then the night of the card it copied. */
export interface Story { role: Role; copied: Copied | null; facts: Fact[] }

/**
 * Every different story a seat has told, the newest last. Saying the same again is no second story, and nor is adding
 * what you did to a bare "I was dealt the Psychic", or whom you copied to a bare "I was dealt the Copycat".
 */
export function stories(claims: readonly Claim[], seat: number): Story[] {
  const told: Story[] = []
  for (const { by, says } of claims) {
    if (by !== seat) continue
    const dealt = says.find((s) => s.is === 'dealt')
    if (!dealt) continue
    const copy = says.find((s) => s.is === 'copied')
    const story: Story = { role: dealt.role, copied: copy ? { seat: copy.seat, role: copy.role } : null, facts: says.flatMap((s) => (s.is === 'night' ? [s.fact] : [])) }
    const last = told.at(-1)
    if (last?.role === story.role) {
      const bare = (s: Story) => !s.copied && s.facts.length === 0
      if (bare(story)) continue
      if (bare(last)) told.pop()
      else if (last.copied?.seat === story.copied?.seat && last.copied?.role === story.copied?.role) {
        if (story.facts.length === 0 || sameFacts(last.facts, story.facts)) continue
        if (last.facts.length === 0) told.pop()
      }
    }
    told.push(story)
  }
  return told
}

/** The newest card this seat claims it was dealt, or null. */
export const lastCard = (claims: readonly Claim[], seat: number): Role | null => stories(claims, seat).at(-1)?.role ?? null

/**
 * One card, where somebody says it was dealt. Null: in one of the vats, they can't know which. `met`: a Clone was told who
 * the other one is, and that may be a Copycat that copied one. `looked`: seen in the night, when the Copycat had already swapped.
 */
export interface Placed { by: number; role: Role; at: number | null; met?: true; looked?: true }

/** "I swapped Bo and Di" is the same story as "I swapped Di and Bo": a phone sends them in the order they were tapped. */
function sameFacts(a: readonly Fact[], b: readonly Fact[]): boolean {
  const key = (f: Fact) => (f.type === 'tech-swaps' ? { ...f, targets: [...f.targets].sort() } : f.type === 'psychic-vats' ? { ...f, vats: [], saw: f.vats.map((v, i) => `${v} ${f.saw[i]}`).sort() } : f)
  return JSON.stringify(a.map(key)) === JSON.stringify(b.map(key))
}

/** Where one story puts cards. A Night Guard looked at dawn, after every swap, so that look says nothing about the deal. */
function placedBy(by: number, { role, copied, facts }: Story, seats: number): Placed[] {
  // The Copycat goes first, so what it saw lay where it was dealt.
  const looked = role === 'copycat' ? {} : { looked: true as const }
  return [{ by, role, at: by }, ...(copied ? [{ by, role: copied.role, at: copied.seat }] : []), ...facts.flatMap((f): Placed[] => {
    switch (f.type) {
      case 'pair-meets': return f.others.length ? f.others.map((at) => ({ by, role: 'pair', at, met: true })) : [{ by, role: 'pair', at: null }]
      case 'psychic-player': return [{ by, role: f.saw, at: f.target, ...looked }]
      case 'psychic-vats': return f.vats.map((vat, i) => ({ by, role: f.saw[i]!, at: seats + vat, ...looked }))
      case 'thief-steals': return [{ by, role: f.got, at: f.target, ...looked }]
      default: return []
    }
  })]
}

/** What this seat's newest story puts in this spot, or null. */
export const putsAt = (talk: Talk, seat: number, at: number): Role | null => {
  const story = stories(talk.claims, seat).at(-1)
  return (story && placedBy(seat, story, talk.names.length).find((p) => p.at === at)?.role) ?? null
}

/** Each seat's newest story, in the order of the talk. What somebody took back counts for nothing. */
function newest(talk: Talk): { by: number; story: Story }[] {
  const seen = new Map<number, Story>()
  for (let i = 0; i < talk.claims.length; i++) {
    const { by, says } = talk.claims[i]!
    if (!says.some((s) => s.is === 'dealt')) continue
    const story = stories(talk.claims.slice(0, i + 1), by).at(-1)!
    if (JSON.stringify(seen.get(by)) === JSON.stringify(story)) continue
    seen.delete(by)
    seen.set(by, story)
  }
  return [...seen].map(([by, story]) => ({ by, story }))
}

const countOf = (cards: readonly Role[], role: Role): number => cards.filter((r) => r === role).length

/** In how many different spots these put this card. */
function spots(all: readonly Placed[], role: Role, { names, cards }: Talk): number {
  const mine = all.filter((p) => p.role === role && p.at !== null)
  const at = new Set(mine.map((p) => p.at!))
  // "In a vat" is one more spot, unless somebody saw which vat.
  const unknown = all.some((p) => p.role === role && p.at === null) && ![...at].some((spot) => spot >= names.length)
  // One Clone that others only met may be the Copycat, and then it holds no such card. Unless the Copycat is somebody else.
  const copycat = cards.includes('copycat') && !all.some((p) => p.role === 'copycat') && mine.some((p) => p.met && !mine.some((q) => !q.met && q.at === p.at))
  return at.size + (unknown ? 1 : 0) - (copycat ? 1 : 0)
}

interface Reading {
  placed: Placed[]
  /** What was seen where the Copycat says it had swapped, put back to where it was dealt by that story. It backs somebody up, and is held against nobody. */
  undone: Placed[]
  /** Every Monster somebody put somewhere, a Copycat that says it copied one too: where it is now by everybody's swaps, and who moved it there. */
  monsters: { from: Placed; now: number; movers: number[] }[]
  /** A Night Guard who still had that card at dawn, and the one who says they swapped it away. Unless it was swapped back. */
  kept: { guard: number; role: Role; mover: number }[]
  told: Map<number, Story>
}

function read(talk: Talk): Reading {
  const seats = talk.names.length
  const told = newest(talk), storyOf = new Map(told.map(({ by, story }) => [by, story]))
  const all = told.flatMap(({ by, story }) => placedBy(by, story, seats))
  // The order of the night: the Copycat's swap, whichever card it copied, then the others. Everybody did what the card they were dealt does.
  const swaps = ([true, false] as const).flatMap((first) => (['thief-steals', 'tech-swaps', 'chief-swaps'] as const).flatMap((type) =>
    told.flatMap(({ by, story }) => story.facts.flatMap((f): { by: number; a: number; b: number; first: boolean }[] => {
      if (f.type !== type || (story.role === 'copycat') !== first) return []
      if (f.type === 'thief-steals') return [{ by, a: by, b: f.target, first }]
      if (f.type === 'tech-swaps') return [{ by, a: f.targets[0], b: f.targets[1], first }]
      return f.type === 'chief-swaps' ? [{ by, a: by, b: seats + f.vat, first }] : []
    }))))
  // What was seen where the Copycat says it had swapped is no card that was dealt there. Nor is somebody's own card, seen in another place.
  const moved = (p: Placed): boolean => p.looked === true && (swaps.some((s) => s.first && (s.a === p.at || s.b === p.at))
    || (countOf(talk.cards, p.role) === 1 && storyOf.get(p.by)!.role === p.role))
  /** Whoever met a Clone can't tell it from the Copycat, unless that one says it copied something else. */
  const isCopycat = (p: Placed): boolean => p.met === true && all.some((q) => q.role === 'copycat' && q.at === p.at) && (storyOf.get(p.at!)?.copied?.role ?? 'pair') === 'pair'
  const placed = all.filter((p) => !moved(p) && !isCopycat(p))
  const undone = all.flatMap((p) => {
    if (!p.looked) return []
    const at = swaps.filter((s) => s.first).reduceRight((spot, s) => (spot === s.a ? s.b : spot === s.b ? s.a : spot), p.at!)
    return at === p.at ? [] : [{ ...p, at }]
  })
  const follow = (from: number, looked = false): { now: number; movers: number[] } => {
    let now = from
    const movers: number[] = []
    for (const s of swaps) {
      if ((looked && s.first) || (now !== s.a && now !== s.b)) continue
      now = now === s.a ? s.b : s.a
      movers.push(s.by)
    }
    return { now, movers }
  }
  const copies = told.flatMap(({ by, story }): Placed[] => (story.copied?.role === 'monster' ? [{ by, role: 'monster', at: by }] : []))
  const monsters = [...all, ...copies].flatMap((from) => (from.role !== 'monster' || from.at === null ? [] : [{ from, ...follow(from.at, from.looked) }]))
  const kept = told.flatMap(({ by, story: { role, facts } }) => {
    if (countOf(talk.cards, role) > 1 || !facts.some((f) => f.type === 'guard-checks' && f.saw === role)) return []
    const { now, movers } = follow(by)
    return now === by ? [] : [{ guard: by, role, mover: movers[0]! }]
  })
  return { placed, undone, monsters, kept, told: storyOf }
}

/** A talk only grows, so the same list at the same length says the same. */
const memo = new WeakMap<readonly Claim[], { length: number; reading: Reading }>()
function reading(talk: Talk): Reading {
  const known = memo.get(talk.claims)
  if (known?.length === talk.claims.length) return known.reading
  const fresh = read(talk)
  memo.set(talk.claims, { length: talk.claims.length, reading: fresh })
  return fresh
}

/**
 * A card the stories put in more places than the round has of it: who says they were dealt it, in how many places it is,
 * and the first look that puts it somewhere else. What `about` saw goes first.
 */
export function tooMany(talk: Talk, role: Role, about: number): { claimants: number[]; places: number; seen: Placed | null } {
  const { placed } = reading(talk), all = placed.filter((p) => p.role === role)
  const claimants = all.flatMap((p) => (p.at === p.by ? [p.by] : []))
  const seen = all.filter((p) => p.at === null || !claimants.includes(p.at))
  return { claimants, places: spots(placed, role, talk), seen: seen.find((p) => p.by === about) ?? seen[0] ?? null }
}

/** The three that make a story false. The next two say who holds a Monster now, which is nobody's lie. */
const FALSE: readonly Why['type'][] = ['two-claims', 'stories-clash', 'guard-kept']

/**
 * What speaks against a seat, by what was said alone. In the order to say them: whoever speaks gives the first one, never
 * one it picks by what it knows.
 */
export function reasons(talk: Talk, seat: number): Why[] {
  const seats = talk.names.length
  const { placed, undone, monsters, kept, told } = reading(talk)
  const mine = placed.filter((p) => p.by === seat), theirs = placed.filter((p) => p.by !== seat)
  const out: Why[] = []
  const against = (type: Why['type'], first: Placed, movers: number[] = []) => out.push({ type, by: [first.by, ...movers], role: first.role, at: first.at })

  for (const p of mine) {
    // With two or more of a card, a look at somebody who says the same speaks for them, whoever else says it too.
    if (p.at !== seat && countOf(talk.cards, p.role) > 1 && theirs.some((q) => q.by === p.at && q.at === p.at && q.role === p.role)) continue
    const other = theirs.filter((q) => q.role === p.role && q.at !== p.at)
    // Their own card first: "Toner says Chief too" is easier to follow than what somebody saw.
    const first = other.find((q) => q.at === q.by) ?? other[0]
    if (first && spots(placed, p.role, talk) > countOf(talk.cards, p.role)) { against('two-claims', first); break }
  }
  const clash = mine.flatMap((p) => theirs.filter((q) => q.at !== null && q.at === p.at && q.role !== p.role))[0]
  if (clash) against('stories-clash', clash)
  const swapped = kept.find((k) => k.guard === seat || k.mover === seat)
  if (swapped) out.push({ type: 'guard-kept', by: [swapped.guard === seat ? swapped.mover : swapped.guard], role: swapped.role, at: swapped.guard })

  const here = monsters.filter((m) => m.now === seat)
  const still = here.find((m) => m.movers.length === 0), moved = here.find((m) => m.movers.length > 0)
  if (still) against('saw-monster', still.from)
  else if (told.get(seat)?.facts.some((f) => f.type === 'guard-checks' && f.saw === 'monster')) against('saw-monster', { by: seat, role: 'monster', at: seat })
  if (moved) against('monster-moved', moved.from, moved.movers)

  const story = told.get(seat)
  // Somebody saw their card, or says they were dealt the very one this player saw.
  const isVat = (at: number | null) => at === null || at >= seats
  // A Clone only knows that the other one was in some vat, so a Clone in any vat is the same one.
  const same = (p: Placed, q: Placed) => q.role === p.role && (q.at === p.at ? p.at !== null : p.role === 'pair' && (q.at === null || p.at === null) && isVat(q.at) && isVat(p.at))
  const known = [...placed, ...undone]
  const backed = known.some((p) => p.by === seat && known.some((q) => q.by !== seat && same(p, q)))
  if (out.length === 0 && story && !backed) out.push({ type: 'unbacked', by: [], role: null, at: null })
  return out
}

/**
 * Whether somebody lies for certain, or the Copycat may have swapped what was seen before it was. It hasn't always said so
 * yet. Without it on the card list, a look always is where a card was dealt.
 */
export function isCertain(talk: Talk, why: Why, about: number): boolean {
  if (!talk.cards.includes('copycat') || why.role === null) return true
  const { placed } = reading(talk)
  // Of a card the round has once, these two must both say so for sure. A third one who claims it makes neither of them a liar.
  if (why.type === 'two-claims' && countOf(talk.cards, why.role) === 1) return [why.by[0]!, about].every((by) => placed.some((p) => p.by === by && p.role === why.role && !p.looked && !p.met))
  if (why.type === 'two-claims') return spots(placed.filter((p) => !p.looked && !p.met), why.role, talk) > countOf(talk.cards, why.role)
  return [why.by[0]!, about].every((by) => placed.some((p) => p.by === by && p.at === why.at && !p.looked && !p.met))
}

/** One of the first five, or null. "Nobody can back up your story" is no reason to think anything. */
export const reasonAgainst = (talk: Talk, seat: number): Why | null => reasons(talk, seat).find((w) => w.type !== 'unbacked') ?? null

const isAbout = (says: readonly Said[]): About | null =>
  says.some((s) => s.is === 'dealt') ? 'card' : says.some((s) => s.is === 'suspect') ? 'suspect' : says.some((s) => s.is === 'nobody') ? 'nobody' : null

/** What a person has said since they were last answered, as places in the list. */
export function unanswered(claims: readonly Claim[], seat: number): number[] {
  let from = -1
  claims.forEach((c, i) => { if (c.says.some((s) => s.is === 'reply' && s.seat === seat)) from = i })
  return claims.flatMap((c, i) => (i > from && c.by === seat && isAbout(c.says) ? [i] : []))
}

/** Whom this seat suspected last: a seat, 'nobody', or null when it has said neither. */
export function opinion(claims: readonly Claim[], seat: number): number | 'nobody' | null {
  for (let i = claims.length - 1; i >= 0; i--) {
    if (claims[i]!.by !== seat) continue
    for (const s of claims[i]!.says) if (s.is === 'suspect') return s.seat; else if (s.is === 'nobody') return 'nobody'
  }
  return null
}

/** What anybody would answer to the newest thing this person said, going by the record alone. */
export function replyTo(talk: Talk, seat: number): Extract<Said, { is: 'reply' }> | null {
  const last = unanswered(talk.claims, seat).at(-1)
  if (last === undefined) return null
  const says = talk.claims[last]!.says, about = isAbout(says)!
  if (about === 'card') {
    const all = reasons(talk, seat), lie = all.find((w) => FALSE.includes(w.type))
    return { is: 'reply', seat, about, fits: !lie, why: lie ?? all.find((w) => w.type !== 'unbacked') ?? null }
  }
  if (about === 'suspect') {
    const why = reasonAgainst(talk, says.flatMap((s) => (s.is === 'suspect' ? [s.seat] : []))[0]!)
    return { is: 'reply', seat, about, fits: why !== null, why }
  }
  const seats = talk.names.length
  const { monsters, told } = reading(talk)
  const sayAs = (m: Reading['monsters'][number]): Why => ({ type: m.movers.length ? 'monster-moved' : 'saw-monster', by: [m.from.by, ...m.movers], role: 'monster', at: m.from.at })
  const here = monsters.find((m) => m.now < seats)
  if (here) return { is: 'reply', seat, about, fits: false, why: sayAs(here) }
  const guard = [...told].find(([, s]) => s.facts.some((f) => f.type === 'guard-checks' && f.saw === 'monster'))
  if (guard) return { is: 'reply', seat, about, fits: false, why: { type: 'saw-monster', by: [guard[0]], role: 'monster', at: guard[0] } }
  return { is: 'reply', seat, about, fits: true, why: monsters[0] ? sayAs(monsters[0]) : null }
}

/** What each card's own player can be told in the night. Nobody can claim the night of a Monster or a Superfan. */
const TELLS: Partial<Record<Role, Fact['type'][]>> = {
  pair: ['pair-meets'], psychic: ['psychic-player', 'psychic-vats'], thief: ['thief-steals'], tech: ['tech-swaps'], chief: ['chief-swaps'], guard: ['guard-checks'],
}

const NONSENSE = 'The station can’t follow that. Say it again.'

/** A sentence for a phone whose claim can't be written down, or null when it can. */
export function claimProblem(talk: Talk, by: number, says: readonly Said[]): string | null {
  const seats = talk.names.length
  const [first] = says
  const copied = says[1]?.is === 'copied' ? says[1] : null, second = says[copied ? 2 : 1]
  const isSeat = (s: number) => Number.isInteger(s) && s >= 0 && s < seats
  const isVat = (v: number) => Number.isInteger(v) && v >= 0 && v < VATS
  if (!first || says.length > (copied ? 3 : 2)) return NONSENSE
  if (first.is === 'nobody') return says.length > 1 ? NONSENSE : null
  if (first.is === 'suspect') return says.length > 1 || !isSeat(first.seat) ? NONSENSE : first.seat === by ? 'You can’t pick yourself.' : null
  if (first.is !== 'dealt') return NONSENSE
  const notHere = (role: Role) => (talk.cards.includes(role) ? null : `${CARD[role].name} isn’t in this round.`)
  if (notHere(first.role)) return notHere(first.role)
  if (copied) {
    if (first.role !== 'copycat' || copied.role === 'copycat' || !isSeat(copied.seat)) return NONSENSE
    if (copied.seat === by) return 'You can’t pick yourself.'
    if (notHere(copied.role)) return notHere(copied.role)
  }
  if (!second) return null
  // The Copycat had the night of the card it copied.
  if (second.is !== 'night' || !TELLS[copied?.role ?? first.role]?.includes(second.fact.type)) return NONSENSE
  const f = second.fact
  const who = f.type === 'psychic-player' || f.type === 'thief-steals' ? [f.target] : f.type === 'tech-swaps' ? f.targets : f.type === 'pair-meets' ? f.others : []
  const vats = f.type === 'psychic-vats' ? f.vats : f.type === 'chief-swaps' ? [f.vat] : []
  const cards = f.type === 'psychic-vats' ? f.saw : 'saw' in f ? [f.saw] : f.type === 'thief-steals' ? [f.got] : []
  if (!who.every(isSeat) || !vats.every(isVat) || new Set(who).size < who.length || new Set(vats).size < vats.length) return NONSENSE
  if (who.includes(by)) return 'You can’t pick yourself.'
  for (const card of cards) if (notHere(card)) return notHere(card)
  const puts = placedBy(by, { role: first.role, copied, facts: [f] }, seats)
  const two = puts.find((p) => puts.some((q) => q.at === p.at && q.role !== p.role))
  if (two) return two.at! < seats ? `${talk.names[two.at!]} was dealt one card, not two.` : NONSENSE
  // The Copycat may have moved this player's own card to where they looked, so then the two are counted apart.
  const groups = talk.cards.includes('copycat') ? [puts.filter((p) => !p.looked), puts.filter((p) => p.looked)] : [puts]
  const over = groups.flatMap((g) => g.filter((p) => spots(g, p.role, talk) > countOf(talk.cards, p.role)))[0]
  return over ? `There aren’t that many cards like ${CARD[over.role].name.replace(/^The /, 'the ')} in this round.` : null
}
