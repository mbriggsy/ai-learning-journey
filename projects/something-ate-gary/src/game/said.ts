// What was said, in words, and how long it stays on the main board. The server needs the length too, to know when the next
// line is due, so this is no screen's business. Everything comes from the public record: see claims.ts.
import type { Fact } from '../server/views'
import { lastCard, putsAt, type Claim, type Said, type Talk, type Why } from './claims'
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

/** What speaks against `about`. */
function evidence(b: Between, why: Why, about: number): string {
  const { talk } = b
  const [by, ...movers] = why.by
  if (why.type === 'unbacked' || by === undefined) return 'Nobody can back up your story.'
  const role = why.role!, own = why.at === by
  switch (why.type) {
    case 'two-claims': {
      const count = talk.cards.filter((r) => r === role).length
      if (count > 1) return `We can’t all be ${the(role)}. There are ${WORDS[count] ?? count}.`
      if (!own) return `${cap(by === b.me ? `I know ${spot(b, role, why.at)}` : `${says(b, by)} ${spot(b, role, why.at)}`)}, and there is one.`
      const both = lastCard(talk.claims, about) === role
      if (both && by === b.me) return `We both say ${bare(role)}, and there is one.`
      return `${cap(says(b, by))} ${bare(role)}${both ? ' too' : ''}, and there is one.`
    }
    case 'stories-clash':
      if (own) {
        // Both halves, or the table has to remember what the accused said about that player.
        const theirs = putsAt(talk, about, by)
        return `${by === b.me ? `I was dealt ${the(role)}` : `${cap(says(b, by))} ${bare(role)}`}${theirs ? `, and ${says(b, about)} ${bare(theirs)}` : ''}.`
      }
      return cap(by === b.me ? `I know ${spot(b, role, why.at)}.` : `${says(b, by)} ${spot(b, role, why.at)}.`)
    case 'saw-monster':
      if (by === about) return about === b.you ? 'You said so yourself.' : `${cap(who(b, by))} said so.`
      return `${cap(who(b, by))} saw the Monster there.`
    case 'monster-moved': {
      const at = why.at!, seats = talk.names.length
      if (by === about && movers.every((m) => m === about)) return about === b.you ? 'You said so yourself.' : `${cap(who(b, by))} said so.`
      const first = own ? `${was(b, by)} dealt the Monster` : `${who(b, by)} saw the Monster ${at < seats ? `at ${whom(b, at)}` : `in ${vat(at - seats)}`}`
      const by2 = [...new Set(movers)]
      const then = by2.length > 1 ? `it was swapped to ${whom(b, about)}` : by2[0] === about ? `${who(b, about)} took it` : `${who(b, by2[0]!)} swapped it to ${whom(b, about)}`
      return `${cap(first)}, and ${then}.`
    }
  }
}

function factText(f: Fact, name: (seat: number) => string): string {
  switch (f.type) {
    case 'pair-meets': return f.others.length ? `The other one is ${f.others.map(name).join(' and ')}.` : 'The other one is in a vat.'
    case 'psychic-player': return `I looked at ${name(f.target)}’s card: ${the(f.saw)}.`
    case 'psychic-vats': return `I looked in ${vat(f.vats[0])} and ${vat(f.vats[1])}: ${the(f.saw[0])} and ${the(f.saw[1])}.`
    case 'thief-steals': return `I took ${name(f.target)}’s card: ${the(f.got)}.`
    case 'tech-swaps': return `I swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s.`
    case 'chief-swaps': return `I swapped my card with ${vat(f.vat)}.`
    case 'guard-checks': return f.saw === 'guard' ? `At dawn I was still ${the(f.saw)}.` : `At dawn my card was ${the(f.saw)}.`
    default: return '' // the nights nobody can claim
  }
}

function reply(b: Between, s: Extract<Said, { is: 'reply' }>, before: Talk): string {
  const { talk } = b, { why, fits } = s, name = talk.names[s.seat]!
  const because = (about: number) => evidence(b, why!, about)
  if (s.about === 'card') {
    if (fits) return why ? `${name}, that fits. But ${because(s.seat).replace(/^You /, 'you ')}` : `${name}, that fits so far.`
    const first = why!.by[0]!
    if (why!.type === 'two-claims' && talk.cards.filter((r) => r === why!.role).length > 1) return `${name}, somebody is lying. ${because(s.seat)}`
    return `${name}, that can’t be true${first === b.me ? '' : ` if ${talk.names[first]} is right`}. ${because(s.seat)}`
  }
  if (s.about === 'suspect') {
    const named = before.claims.flatMap((c) => (c.by === s.seat ? c.says.flatMap((x) => (x.is === 'suspect' ? [x.seat] : [])) : [])).at(-1)!
    if (named === b.me) return why ? `${name}, I know. ${because(named)}` : `${name}, nobody has said a thing against me.`
    return why ? `${name}, could be. ${because(named)}` : `${name}, I have nothing on ${talk.names[named]}.`
  }
  if (!why) return `${name}, could be. Nobody has seen one.`
  const at = why.at!, by = why.by[0]!, moved = why.type === 'monster-moved'
  const seen = at === by ? `${was(b, by)} dealt one` : `${who(b, by)} saw one ${at < talk.names.length ? `at ${whom(b, at)}` : `in ${vat(at - talk.names.length)}`}`
  if (fits) return `${name}, could be. ${cap(seen)}${moved ? ', but it is in a vat now' : ''}.`
  return `${name}, ${seen}${moved ? ', and it is still at this table' : ''}.`
}

/** One thing said. `before` is the talk up to this line: what was true when it was said. */
function sentence(s: Said, me: number, before: Talk): string {
  const name = (seat: number): string => before.names[seat]!
  const b = (you: number | null): Between => ({ talk: before, me, you })
  switch (s.is) {
    case 'dealt': {
      const last = lastCard(before.claims, me)
      return `${last && last !== s.role ? 'I lied before. ' : ''}I was dealt ${the(s.role)}.`
    }
    case 'copied': return `I copied ${name(s.seat)}’s card: ${the(s.role)}.`
    case 'night': return factText(s.fact, name)
    case 'suspect': {
      // The same again is said shorter, and with its reason only when that is a new one.
      const last = before.claims.filter((c) => c.by === me).flatMap((c) => c.says).filter((x) => x.is === 'suspect' || x.is === 'nobody').at(-1)
      const again = last?.is === 'suspect' && last.seat === s.seat ? last : null
      if (!s.why) return again ? `I still think it’s ${name(s.seat)}.` : `I think it’s ${name(s.seat)}.`
      if (again && JSON.stringify(again.why) === JSON.stringify(s.why)) return `${name(s.seat)}, I still think it’s you.`
      return `${name(s.seat)}, I ${again ? 'still ' : ''}think it’s you. ${evidence(b(s.seat), s.why, s.seat)}`
    }
    case 'nobody': return 'I think every Monster is in the vats. Nobody should go.'
    case 'ask': {
      if (s.about === 'suspect') return `${s.seat === null ? 'Whom do you all suspect?' : `${name(s.seat)}, whom do you suspect?`} Tap “Say who I suspect” on your phone.`
      return `${s.seat === null ? 'I can’t hear any of you.' : `${name(s.seat)}, I can’t hear you.`} Tap “Say what I was” on your phone. It doesn’t have to be true.`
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
export const wordsOf = (before: Talk, by: number, says: readonly Said[]): string => says.map((s) => sentence(s, by, before)).join(' ')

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
