// What was said, in words, and how long it stays on the main board. The server needs the length too, to know when the next
// line is due, so this is no screen's business. Everything comes from the public record: see claims.ts.
import type { Fact } from '../server/views'
import { isCertain, lastCard, opinion, putsAt, stories, tooMany, type Claim, type Said, type Talk, type Why } from './claims'
import { CARD, type Role } from './roles'

const S = 1000
/** How long a line stays, by its letters and spaces. And nothing is shown before the morning is over. */
export const READING = { from: 20 * S, base: 1.5 * S, letter: 55, most: 9 * S } as const

const the = (r: Role): string => CARD[r].name.replace(/^The /, 'the ')
const bare = (r: Role): string => CARD[r].name.replace(/^The /, '')
const vat = (i: number): string => `Vat ${i + 1}`
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1)
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six']

/** Who speaks, and to whom. That one is "you", and the speaker is "I". */
interface Between { talk: Talk; me: number; you: number | null }

/** As the one who does something: "I", "you" or a name. */
const who = ({ talk, me, you }: Between, seat: number): string => (seat === me ? 'I' : seat === you ? 'you' : talk.names[seat]!)
/** As the one something is done to. */
const whom = ({ talk, me, you }: Between, seat: number): string => (seat === me ? 'me' : seat === you ? 'you' : talk.names[seat]!)
const was = (b: Between, seat: number): string => `${who(b, seat)} ${seat === b.you ? 'were' : 'was'}`
const says = (b: Between, seat: number): string => `${who(b, seat)} ${seat === b.me || seat === b.you ? 'say' : 'says'}`

/** Where `by[0]` puts a card: "Vic was the Chief", "the Chief was in Vat 2". */
function spot(b: Between, role: Role, at: number | null): string {
  if (at === null) return `the other ${bare(role)} was in a vat`
  return at < b.talk.names.length ? `${was(b, at)} ${the(role)}` : `${the(role)} was in ${vat(at - b.talk.names.length)}`
}

/**
 * What somebody knows about a card they weren't dealt: "I know Vic was the Chief", "Di says Vic was the Chief". With the
 * Copycat on the list, a look only tells what lay there by then, and a Clone only whom they met.
 */
function knows(b: Between, by: number, role: Role, at: number | null): string {
  const { cards, names, claims } = b.talk, card = lastCard(claims, by)
  if (!cards.includes('copycat') || at === null || card === 'copycat') return `${by === b.me ? 'I know' : says(b, by)} ${spot(b, role, at)}`
  if (card === 'pair') return `${who(b, by)} met ${whom(b, at)}`
  return `${who(b, by)} saw ${the(role)} ${at < names.length ? `at ${whom(b, at)}` : `in ${vat(at - names.length)}`}`
}

/** What speaks against `about`. */
function evidence(b: Between, why: Why, about: number): string {
  const { talk } = b
  const [by, ...movers] = why.by
  if (why.type === 'unbacked' || by === undefined) return 'Nobody can back up your story.'
  const role = why.role!, own = why.at === by
  switch (why.type) {
    case 'two-claims': {
      const count = talk.cards.filter((r) => r === role).length
      if (count > 1) {
        const { claimants, places, seen } = tooMany(talk, role, about), number = (n: number) => WORDS[n] ?? String(n)
        if (claimants.length > count && claimants.includes(about)) return `${cap(number(claimants.length))} of ${claimants.includes(b.me) ? 'us' : 'you'} say ${bare(role)}, and there are ${number(count)}.`
        // No more say it than there are. Then what somebody saw makes one too many.
        if (seen) return `${cap(knows(b, seen.by, role, seen.at))}. That makes ${number(places)}${isCertain(talk, why, about) ? ', and there' : ', or the Copycat moved one. There'} are ${number(count)}.`
      }
      if (!own) return `${cap(knows(b, by, role, why.at))}, and there is one.`
      const both = lastCard(talk.claims, about) === role
      if (both && by === b.me) return `${about === b.you ? 'We' : `${who(b, about)} and I`} both say ${bare(role)}, and there is one.`
      return `${cap(says(b, by))} ${bare(role)}${both ? ' too' : ''}, and there is one.`
    }
    case 'stories-clash':
      if (own) {
        // Both halves, or the table has to remember what the accused said about that player.
        const theirs = putsAt(talk, about, by)
        return `${by === b.me ? `I was dealt ${the(role)}` : `${cap(says(b, by))} ${bare(role)}`}${theirs ? `, and ${isCertain(talk, why, about) ? `${says(b, about)} ${was(b, by)} ${the(theirs)}` : knows(b, about, theirs, by)}` : ''}.`
      }
      return `${cap(knows(b, by, role, why.at))}.`
    case 'guard-kept':
      return why.at === about ? `${cap(who(b, by))} swapped ${about === b.you ? 'your' : about === b.me ? 'my' : `${who(b, about)}’s`} card, and ${says(b, about)} it was still there at dawn.`
        : `${cap(who(b, by))} still had ${the(role)} at dawn, and ${says(b, about)} ${who(b, about)} swapped it.`
    case 'saw-monster':
      if (by === about) return about === b.you ? 'You said so yourself.' : `${cap(who(b, by))} said so.`
      return `${cap(who(b, by))} saw the Monster there.`
    case 'monster-moved': {
      const at = why.at!, seats = talk.names.length
      if (by === about && movers.every((m) => m === about)) return about === b.you ? 'You said so yourself.' : `${cap(who(b, by))} said so.`
      const first = own ? (lastCard(talk.claims, by) === 'copycat' ? `${who(b, by)} copied the Monster` : `${was(b, by)} dealt the Monster`) : `${who(b, by)} saw the Monster ${at < seats ? `at ${whom(b, at)}` : `in ${vat(at - seats)}`}`
      const by2 = [...new Set(movers)]
      const then = at === about ? `it came back to ${whom(b, about)}` : by2.length > 1 ? `it was swapped to ${whom(b, about)}` : by2[0] === about ? `${who(b, about)} took it` : `${who(b, by2[0]!)} swapped it to ${whom(b, about)}`
      return `${cap(first)}, and ${then}.`
    }
  }
}

/** `card`: what the speaker says they were dealt. A Night Guard and a Copycat can both find it still there. */
function factText(f: Fact, card: Role | undefined, name: (seat: number) => string): string {
  switch (f.type) {
    // Two, when the Copycat copied a Clone as well.
    case 'pair-meets': return f.others.length ? `The other ${f.others.length > 1 ? 'ones are' : 'one is'} ${f.others.map(name).join(' and ')}.` : 'The other one is in a vat.'
    case 'psychic-player': return `I looked at ${name(f.target)}’s card: ${the(f.saw)}.`
    case 'psychic-vats': return `I looked in ${vat(f.vats[0])} and ${vat(f.vats[1])}: ${the(f.saw[0])} and ${the(f.saw[1])}.`
    case 'thief-steals': return `I took ${name(f.target)}’s card: ${the(f.got)}.`
    case 'tech-swaps': return `I swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s.`
    case 'chief-swaps': return `I swapped my card with ${vat(f.vat)}.`
    case 'guard-checks': return f.saw === card ? `At dawn I was still ${the(f.saw)}.` : `At dawn my card was ${the(f.saw)}.`
    default: return '' // the nights nobody can claim
  }
}

/** How somebody came by a Monster that nobody else put there. */
function ownMonster(b: Between, by: number): string {
  const story = stories(b.talk.claims, by).at(-1)
  // A Night Guard who found one was dealt the Night Guard.
  return story?.role === 'monster' ? `${was(b, by)} dealt one` : story?.copied?.role === 'monster' ? `${who(b, by)} copied one` : `${who(b, by)} had one at dawn`
}

function reply(b: Between, s: Extract<Said, { is: 'reply' }>, before: Talk): string {
  const { talk } = b, { why, fits } = s, name = talk.names[s.seat]!
  const because = (about: number) => evidence(b, why!, about)
  if (s.about === 'card') {
    // It fits, and nobody but this player says where the Monster is.
    if (fits && why && (why.type === 'saw-monster' || why.by.every((seat) => seat === s.seat))) return `${name}, that fits. Then the Monster is you.`
    if (fits) return why ? `${name}, that fits. But ${because(s.seat).replace(/^You /, 'you ')}` : `${name}, that fits so far.`
    const first = why!.by[0]!
    // Both can be honest: somebody may have swapped it back, or the Copycat away, and not have said so yet.
    if (why!.type === 'guard-kept' || !isCertain(talk, why!, s.seat)) return `${name}, that doesn’t add up. ${because(s.seat)}`
    if (why!.type === 'two-claims' && talk.cards.filter((r) => r === why!.role).length > 1) return `${name}, somebody is lying. ${because(s.seat)}`
    return `${name}, that can’t be true${first === b.me ? '' : ` if ${talk.names[first]} is right`}. ${because(s.seat)}`
  }
  if (s.about === 'suspect') {
    const named = before.claims.flatMap((c) => (c.by === s.seat ? c.says.flatMap((x) => (x.is === 'suspect' ? [x.seat] : [])) : [])).at(-1)!
    if (named === b.me) return why ? `${name}, I know. ${because(named)}` : `${name}, no story puts a Monster on me now.`
    if (opinion(talk.claims, b.me) === named) return `${name}, I think so too.${why ? ` ${because(named)}` : ''}`
    return why ? `${name}, could be. ${because(named)}` : `${name}, no story puts a Monster on ${talk.names[named]} now.`
  }
  if (!why) return `${name}, could be. Nobody has seen one.`
  const at = why.at!, by = why.by[0]!, moved = why.type === 'monster-moved'
  const seen = at === by ? ownMonster(b, by) : `${who(b, by)} saw one ${at < talk.names.length ? `at ${whom(b, at)}` : `in ${vat(at - talk.names.length)}`}`
  if (fits) return `${name}, could be. ${cap(seen)}${moved ? ', but it is in a vat now' : ''}.`
  return `${name}, ${seen}${!moved ? '' : at < talk.names.length ? ', and it is still at this table' : ', and it is at this table now'}.`
}

/** One thing said. `line` is all that is said with it, and `before` the talk up to there: what was true when it was said. */
function sentence(s: Said, line: readonly Said[], me: number, before: Talk): string {
  const name = (seat: number): string => before.names[seat]!
  const b = (you: number | null): Between => ({ talk: before, me, you })
  switch (s.is) {
    case 'dealt': {
      const last = stories(before.claims, me).at(-1), copy = line.find((x) => x.is === 'copied')
      const other = last && (last.role !== s.role || (last.copied && copy && (last.copied.seat !== copy.seat || last.copied.role !== copy.role)))
      return `${other ? 'I lied before. ' : ''}I was dealt ${the(s.role)}.`
    }
    case 'copied': return `I copied ${name(s.seat)}’s card: ${the(s.role)}.`
    case 'night': return factText(s.fact, line.find((x) => x.is === 'dealt')?.role, name)
    case 'suspect': {
      // The same again is said shorter, and with its reason only when that is a new one.
      const last = before.claims.filter((c) => c.by === me).flatMap((c) => c.says).filter((x) => x.is === 'suspect' || x.is === 'nobody').at(-1)
      const again = last?.is === 'suspect' && last.seat === s.seat ? last : null
      if (!s.why) return again ? `I still think it’s ${name(s.seat)}.` : `I think it’s ${name(s.seat)}.`
      if (again && JSON.stringify(again.why) === JSON.stringify(s.why)) return `${name(s.seat)}, I still think it’s you.`
      return `${name(s.seat)}, I ${again ? 'still ' : ''}think it’s you. ${evidence(b(s.seat), s.why, s.seat)}`
    }
    // By the card list alone: a Copycat may count as a Monster while every Monster card is in a vat.
    case 'nobody': return `${before.cards.includes('copycat') ? 'I think nobody here is a Monster.' : 'I think every Monster is in the vats.'} Nobody should go.`
    case 'ask': {
      if (s.about === 'suspect') return `${s.seat === null ? 'Whom do you all suspect?' : `${name(s.seat)}, whom do you suspect?`} Tap “Say who I suspect” on your phone.`
      // Whoever has had an answer knows that we hear.
      const heard = before.claims.some((c) => c.says.some((x) => x.is === 'reply' && (s.seat === null || x.seat === s.seat)))
      const cant = s.seat === null ? `I can’t hear ${heard ? 'all' : 'any'} of you.` : heard ? `${name(s.seat)}, you haven’t said what you were.` : `${name(s.seat)}, I can’t hear you.`
      return `${cant} Tap “Say what I was” on your phone. It doesn’t have to be true.`
    }
    case 'taken': return s.how === 'stole' ? `${name(s.seat)} took my card.` : `${name(s.seat)} swapped my card away.`
    case 'reply': return reply(b(s.seat), s, before)
  }
}

/** A line of the talk, in words. The joke comes after it, as a second beat. Either may be empty. */
export function lineText(talk: Talk, i: number): { text: string; joke: string } {
  const { by, says, joke } = talk.claims[i]!
  return { text: wordsOf({ ...talk, claims: talk.claims.slice(0, i) }, by, says), joke: joke ?? '' }
}
/** What `by` would be heard to say now. The phone shows it before you say it. */
export const wordsOf = (before: Talk, by: number, says: readonly Said[]): string => says.map((s) => sentence(s, says, by, before)).join(' ')

export const readingTime = (letters: number): number => Math.min(READING.most, READING.base + READING.letter * letters)

/** When each line goes up, from the start of the talk. One waits until the line before it has had its time. */
export function goesUp(talk: Talk): { from: number; until: number }[] {
  let free: number = READING.from
  return talk.claims.map((c, i) => {
    const { text, joke } = lineText(talk, i)
    const from = Math.max(free, c.at)
    free = from + readingTime(text.length + joke.length)
    return { from, until: free }
  })
}

/**
 * The record without what this claim would take the place of: the same player's older one from the same button, if it is
 * still waiting to go up. Changing your mind before anybody has read it is no second story.
 */
export function makeRoom(talk: Talk, seat: number, says: readonly Said[], now: number): Claim[] {
  const isCard = (s: readonly Said[]) => s[0]?.is === 'dealt'
  const up = goesUp(talk)
  return talk.claims.filter((c, i) => c.by !== seat || up[i]!.from <= now || isCard(c.says) !== isCard(says))
}

/** The newest line on the board at this moment of the talk, or -1 before the first. It stays until the next goes up. */
export const onBoard = (talk: Talk, now: number): number => goesUp(talk).findLastIndex((l) => l.from <= now)
