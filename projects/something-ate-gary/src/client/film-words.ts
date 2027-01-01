// Every word of the film, on the main board. True on any night: names come from the round's seats, and "the Chief" from
// the card that was dealt, never from the kind of event: the Copycat acts in other cards' events. Only the news goes by
// who acts in the scene. Who had or has a Monster goes by what a card counts as.
import { stories, type Claim } from '../game/claims'
import { countsAs, type Counted, type Role } from '../game/roles'
import type { NightEvent } from '../game/engine'
import type { RoundResult } from '../server/views'
import { catLast, type Film, type Scene } from './film'
import { bare, both, cardName, the, vat } from './words'

/** Line 1 says what happens. Line 2 is news or a punch line, and often there is none. */
export type Caption = readonly [line1: string, line2: string | null]
type Name = (seat: number) => string

/** Whoever says it: a place on the shelf. */
export interface Bubble { place: number; text: string }

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** Every mix has two or three Monsters, two Clones, and one of each of the others but the crew. */
const some = (r: Role): string => (r === 'monster' || r === 'pair' ? `a ${bare(r)}` : r === 'crew' ? `a ${bare(r)} card` : the(r))
/** "went to bed as ..." */
const as = (r: Role): string => (r === 'crew' ? bare(r) : some(r))
const them = (n: number): string => (n === 2 ? 'Both of them.' : n === 3 || n === 4 ? `All ${COUNT[n]} of them.` : 'All of them.')

const cardAt = (film: Film, board: Scene['before'], place: number): Role => film.dealt[board.cards[place]!]!
/** What a card counts as, wherever it lies: itself, but for the Copycat. */
const counted = (film: Film, card: Role): Counted => countsAs(card, film.copied)
const isSeat = (film: Film, place: number): boolean => place < film.players
/** The card they were dealt lies somewhere else by now. */
const moved = (s: Scene, seat: number): boolean => s.before.cards[seat] !== seat
/** They act on the card they were dealt, and by now another one lies at their place. */
const stillActs = (s: Scene): boolean => s.actors.length === 1 && moved(s, s.actors[0]!)

export function captionOf(film: Film, s: Scene, name: Name): Caption {
  if (s.shape === 'title') return [titleOf(film.stamped.map(name)), null]
  const e = s.event
  if (!e) return ['', null]
  const who = both(s.actors.map(name))
  const role = film.dealt[s.actors[0]!]!
  /**
   * "Di, the Chief, swaps ..." or "Di was dealt the Chief, so Di still swaps ...". The Copycat is none of these: it does
   * what it copied, at once ("So Ann swaps ...") or when that card's turn comes ("Ann copied the Night Guard, so Ann ...").
   */
  const does = (what: string, again = what, too = what) => {
    if (role !== 'copycat') return stillActs(s) ? `${who} was dealt ${some(role)}, so ${who} still ${again}.` : `${who}, ${the(role)}, ${what}.`
    if (film.scenes[s.no - 1]!.event?.type === 'copycat-looks') return `So ${who} ${what}.`
    return `${who} copied ${the(counted(film, role))}, so ${who} ${stillActs(s) ? `still ${again}` : too}.`
  }
  // The Copycat may have moved a card before anybody else woke up. Then one of these may hold something else by now, and
  // line 2 would be wrong. A Copycat that meets anybody here has copied a card that moves nothing.
  const lost = (seats: readonly number[]) => seats.some((seat) => moved(s, seat))
  switch (e.type) {
    case 'copycat-looks': return [`${who}, ${the(role)}, copies ${name(e.target)}’s card.`, `${cardName(role)} counts as ${as(e.saw)} now.`]
    case 'monsters-meet': return lost(e.seats) ? [`${who} were dealt Monsters, so they still meet in the dark.`, null] : [`${who} meet in the dark.`, `Monsters. ${them(e.seats.length)}`]
    case 'pair-meets':
      if (e.seats.length > 1) return lost(e.seats) ? [`${who} were dealt Clones, so they still bump into each other.`, null] : [`${who} bump into each other.`, `Clones. ${them(e.seats.length)}`]
      return [does('looks for the other one'), film.dealt.slice(film.players).includes('pair') ? 'The other one was dealt to a vat.' : 'And finds nobody.']
    case 'monster-looks': {
      // A Copycat that copied the Chief may have brought a Monster up a moment ago, and it lies there for all to see.
      const another = film.dealt.some((_, p) => isSeat(film, p) && p !== e.seat && counted(film, cardAt(film, s.before, p)) === 'monster')
      return [stillActs(s) ? does(`opens ${vat(e.vat)}`) : `${who}, the only ${another ? 'one of you dealt a Monster' : 'Monster awake'}, opens ${vat(e.vat)}.`, null]
    }
    case 'superfan-sees': {
      if (e.monsters.length === 0) return [does('looks for the Monsters'), 'None of you was dealt one. Sad.']
      const found = both(catLast(film.dealt, e.monsters).map(name)), gone = lost(e.monsters)
      return e.monsters.length === 1 ? [does(gone ? `finds out that ${found} was dealt a Monster` : `finds a Monster: ${found}`), `${found} never noticed.`]
        : [does(gone ? `finds out that ${found} were dealt Monsters` : `finds the Monsters: ${found}`), 'They never noticed.']
    }
    case 'psychic-player': return [does(`looks at ${name(e.target)}’s card`), null]
    case 'psychic-vats': return [does(`looks in ${vat(e.vats[0])} and ${vat(e.vats[1])}`), null]
    case 'thief-steals': return [does(`swaps cards with ${name(e.target)}`), newsOf(film, s, e, name)]
    case 'tech-swaps': return [does(`swaps ${name(e.targets[0])}’s card with ${name(e.targets[1])}’s`), newsOf(film, s, e, name)]
    case 'chief-swaps': return [does(`swaps cards with ${vat(e.vat)}`, `swaps with ${vat(e.vat)}`), newsOf(film, s, e, name)]
    case 'guard-checks': return [does('checks their own card', 'checks', 'checks too'), stillActs(s) ? `${who} has ${some(e.saw)} now. ${who} looked.` : null]
  }
}

function titleOf(out: string[]): string {
  if (out.length === 1) return `You voted ${out[0]} out. But who is ${out[0]} now?`
  return `You voted ${out.length > 3 ? `${COUNT[out.length]} people` : both(out)} out. But who are they now?`
}

/** What a swap changed that somebody at the table wants to hear. */
function newsOf(film: Film, s: Scene, e: Extract<NightEvent, { type: 'thief-steals' | 'tech-swaps' | 'chief-swaps' }>, name: Name): string | null {
  const [a, b] = s.raised as [number, number]
  const now = (place: number) => cardAt(film, s.after, place)
  if (now(a) === now(b)) return `Two ${bare(now(a))} cards. Nobody will ever know.`
  for (const role of ['monster', 'leaver', 'superfan', 'dragger'] as const) {
    const place = s.raised.find((p) => counted(film, now(p)) === role)
    if (place === undefined) continue
    const actor = name(e.seat), card = now(place)
    // Whoever looks at a Copycat sees a Copycat, so who looked is not the news. What it counts as is.
    const cat = card === 'copycat' ? `It counts as ${as(role)}.` : null
    if (!isSeat(film, place)) return `${actor} put ${some(card)} in ${vat(place - film.players)}. ${cat ?? `${actor} didn’t look.`}`
    // Dealt one, lost it earlier in the night, and now one lands there again.
    if (place !== e.seat && film.dealt[place] === card) return `${name(place)} has ${some(card)} again. ${name(place)} never knew it was gone.`
    const knows = place !== e.seat ? `Nobody told ${name(place)}.` : e.type === 'thief-steals' ? `${actor} looked.` : `${actor} didn’t look.`
    return `${name(place)} has ${some(card)} now. ${cat ?? knows}`
  }
  return null
}

/** The film's last line for a night nothing else fits. */
const STOCK: Caption[] = [
  ['Somebody has some explaining to do.', null], ['You know what you did.', null], ['It seemed like a good idea at the time.', null],
  ['You all looked so innocent this morning.', null], ['And then you had breakfast together.', null], ['Everybody acted very normal about it.', null],
]
/** `bed` is the card they were dealt. `now` is what the card they ended with counts as. */
const WOKE: ((who: string, bed: Role, now: string) => Caption)[] = [
  (who, bed, now) => [`${who} went to bed as ${as(bed)}.`, `${who} woke up with ${now}.`],
  (who, bed) => [`Last night ${who} was ${as(bed)}.`, 'Those were the days.'],
  (who, bed) => [`${who}’s card said ${bare(bed)} at bedtime.`, `Read it again, ${who}.`],
  (who, bed) => [`At bedtime ${who} was ${as(bed)}.`, 'It was a long night.'],
]

/** The first of these that is true. None may name, or let anybody work out, a card that still lies face down. */
export function closingOf(film: Film, seats: readonly Pick<RoundResult['seats'][number], 'vote' | 'out'>[], name: Name, choose: Choose): Caption {
  const end = film.scenes.at(-1)!.after
  const places = seats.map((_, seat) => seat)
  const first = (seat: number) => counted(film, film.dealt[seat]!)
  const last = (seat: number) => counted(film, cardAt(film, end, seat))
  const held = (seat: number) => film.scenes.some((s) => counted(film, cardAt(film, s.after, seat)) === 'monster')
  const took = (seat: number) => film.scenes.some(({ event: e }) => e?.type === 'thief-steals' && e.seat === seat && counted(film, e.got) === 'monster')
  const allUp = end.up.every(Boolean)

  const visited = places.find((seat) => held(seat) && first(seat) !== 'monster' && last(seat) !== 'monster' && !took(seat))
  if (visited !== undefined) return [`${name(visited)} had a Monster for a while.`, `${name(visited)} never knew.`]
  if (places.every((seat) => end.cards[seat] !== seat)) return ['Not one of you kept your own card.', null]
  if (!film.scenes.some((s) => s.swap)) return ['Not one card moved.', 'The rest was all you.']
  const right = places.filter((seat) => { const v = seats[seat]!.vote; return v !== null && v !== seat && last(v) === 'monster' })
  if (allUp && right.length === 1 && !places.some((seat) => seats[seat]!.out && last(seat) === 'monster')) return [`Only ${name(right[0]!)} voted for a Monster.`, 'Nobody listened.']
  if (allUp && !places.some(held)) return ['Every Monster spent the night in a vat.', 'Fast asleep.']
  const changed = places.find((seat) => last(seat) !== first(seat) && ['monster', 'leaver', 'superfan'].includes(last(seat)))
  if (changed !== undefined) {
    // A Copycat is one more of a card that somebody else may hold, so it is "a Superfan" and not "the Superfan".
    const now = cardAt(film, end, changed) === 'copycat' ? `a ${bare(last(changed))}` : some(last(changed))
    return choose('woke', WOKE)(name(changed), film.dealt[changed]!, now)
  }
  return choose('stock', STOCK)
}

// --- Bubbles ------------------------------------------------------------------------------------

/** One mouth, or two one after the other. A `them` line is said by whoever it happens to. */
type Joke = string | readonly [string, string] | { them: string }
const JOKES: Record<NightEvent['type'], readonly Joke[]> = {
  'copycat-looks': ['Meow. I mean, hello.', 'I am a human person.', 'I pay taxes.', 'Where is the tuna?', 'This is my real face.', 'Hire me.'],
  'monsters-meet': [['Nice hair.', 'It was Gary’s.'], ['You too?', 'Me too!'], ['Same wig.', 'Awkward.'], ['I’m full.', 'Liar.'], ['Did you save me some?', 'No.'], ['Shh.', 'You shh.']],
  'pair-meets': [['You’re the copy.', 'No, you are.'], ['Nice face.', 'It’s mine.'], ['Stop copying me.', 'Stop copying me.'], ['I was first.', 'Prove it.'], ['You drip.', 'You drip.'], ['You got my good ear.', 'Too late.']],
  'monster-looks': ['Needs salt.', 'Is this soup?', 'Smells like Gary.', 'Just a snack.', 'Do you deliver?', 'So lonely. So hungry.'],
  'superfan-sees': ['Best night ever!', 'I knitted them a scarf!', 'We’re basically related!', 'I can smell them from here!', 'Don’t faint. Don’t faint.', 'I want that hair.'],
  'psychic-player': ['I knew that.', 'My third eye itches.', 'I also see lunch.', 'The spirits say: yikes.', 'I see a card.', 'That will be ten dollars.'],
  'psychic-vats': ['I see green.', 'The future is wet.', 'This counts as work.', 'Two for one.', 'The spirits can’t swim.', 'I see bubbles.'],
  'thief-steals': ['Ooh. Roomy.', 'Barely used.', 'Finders keepers.', { them: 'Five more minutes.' }, { them: 'Not the good brain.' }, { them: 'Is it Tuesday?' }],
  'tech-swaps': ['What does this do?', 'Not my problem.', 'Did it work? Don’t care.', { them: 'Who turned me around?' }, { them: 'I feel taller.' }, { them: 'That tickles.' }],
  'chief-swaps': ['Don’t tell me.', 'I don’t look. I manage.', 'Fine. Surprise me.', 'It’s slippery.', 'I’ll blame Gary.', 'Something licked my hand.'],
  'guard-checks': ['Still me. I checked twice.', 'Same old me.', 'Still me. Is that good?', 'Nobody wants to be me.', 'I counted my teeth, too.', 'Nothing happened. I think.'],
}
/** These stand in for the others when they fit. */
const ALONE: readonly Joke[] = ['Hello? Me?', 'Lazy.', 'I’ll wait.', 'Which one is me?', 'Save me a towel.', 'Typical.']
const COMPANY: readonly Joke[] = ['There you are.', 'Hello, handsome.', 'Room for one more?']
const NO_IDOLS: readonly Joke[] = ['But I baked a cake.', 'I’ll wait up.', 'I even combed my doll.']
const IT_BITES: readonly Joke[] = ['Oh no. It bites.', 'It growled.', 'Can I return this?']
const NOT_ME: readonly Joke[] = ['That is not my card.', 'Who is this?', 'This photo is not me.']

function jokesFor(s: Scene, e: NightEvent): readonly Joke[] {
  switch (e.type) {
    case 'pair-meets': return e.seats.length > 1 ? JOKES[e.type] : ALONE
    case 'monster-looks': return e.saw === 'monster' ? COMPANY : JOKES[e.type]
    case 'superfan-sees': return e.monsters.length > 0 ? JOKES[e.type] : NO_IDOLS
    case 'thief-steals': return e.got === 'monster' ? IT_BITES : JOKES[e.type]
    case 'guard-checks': return stillActs(s) ? NOT_ME : JOKES[e.type]
    default: return JOKES[e.type]
  }
}

/** What is said in a scene, in the order it is said. Whoever does the same again later in the night has the next joke. */
export function bubblesOf(film: Film, s: Scene, choose: Choose): Bubble[] {
  const e = s.event
  if (!e) return []
  const again = film.scenes.filter((o) => o.no < s.no && o.event?.type === e.type).length
  const jokes = jokesFor(s, e)
  const joke = choose(e.type, jokes.map((_, i) => jokes[(i + again) % jokes.length]!))
  const actor = s.actors[0]!
  if (typeof joke === 'string') return [{ place: actor, text: joke }]
  if ('them' in joke) return [{ place: s.raised.find((p) => p !== actor)!, text: joke.them }]
  return [{ place: actor, text: joke[0] }, { place: s.actors[1]!, text: joke[1] }]
}

/**
 * The card a player last said they were dealt, when it was another one. The Copycat may own up to that card and lie about
 * the copy: then it is the card it said it copied, or it would look honest here. Not while their own card is still face down in this
 * scene: whoever remembers the talk would know the card from the strip, or from there being none.
 */
export function falseClaim(film: Film, scene: Scene, claims: readonly Claim[], seat: number): Role | null {
  const said = scene.after.up[seat] ? stories(claims, seat).at(-1) : undefined
  if (!said) return null
  if (said.role !== film.dealt[seat]) return said.role
  return said.copied && said.copied.role !== film.copied ? said.copied.role : null
}

/** One of a list. A refresh gives the same one, and the next round the next. */
export type Choose = <T>(what: string, list: readonly T[]) => T
export const chooser = (code: string, round: number): Choose => (what, list) => {
  const start = [...(code + what)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)
  return list[(start + round) % list.length]!
}
