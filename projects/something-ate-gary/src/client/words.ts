// Every sentence that depends on the game. The voice: the station's computer. Polite. Unimpressed.
import type { NightEvent } from '../game/engine'
import { both, JOKES, metText } from '../game/questions'
import { bare, CARD, countsAs, SIDE, type Counted, type Role, type Side } from '../game/roles'
import type { Fact, Moved, PublicPlayer, PublicView, RoundResult, You } from '../server/views'

export const cardName = (r: Role): string => CARD[r].name
export const vat = (i: number): string => `Vat ${i + 1}`
export { bare, both }

/** Name of whoever sits at a seat, from the player list everyone has. */
export const namer = (view: PublicView) => (seat: number): string =>
  view.players.find((p) => p.seat === seat)?.name ?? view.result?.seats[seat]?.name ?? 'Someone'

/** In the middle of a sentence: "the Quitter". */
export const the = (r: Role): string => CARD[r].name.replace(/^The /, 'the ')

const has = (cards: PublicView['mix'], role: Role): boolean => cards?.some((c) => c.role === role) ?? false
/**
 * Is the Copycat on the round's public card list? Then some sentences have a second wording, because there may be one more
 * of a card, and a Monster among the players whose card is in a vat. It goes by the list and never by what happened, so
 * the wording itself tells nobody anything (plan 007, R13). It is also how both screens know that the night has two questions.
 */
export const copycatOn = (cards: PublicView['mix']): boolean => has(cards, 'copycat')

/**
 * How big the letters of the night's question are, as a class: full size, `long` or `longest`. It is the same on every phone
 * at the table. Only cards that are told names can have a long sentence, so if a phone's own sentence decided, small
 * letters would mark the Monster side. The public list of cards says how many names one card can be told, and the widest
 * names how much room they take. A W or an M takes the room of two letters. At full size the box holds four lines, with
 * room for 14 letters of names.
 */
export function questionSize(view: PublicView): '' | 'long' | 'longest' {
  const count = (role: Role) => view.mix?.find((c) => c.role === role)?.count ?? 0
  const most = Math.max(0, count('monster') + count('copycat') - (count('superfan') ? 0 : 1))
  const widths = view.players.filter((p) => p.seat !== null).map((p) => p.name.length + (p.name.match(/[WM]/gi)?.length ?? 0))
  const letters = widths.sort((a, b) => b - a).slice(0, most).reduce((sum, n) => sum + n, 0)
  return letters > 46 ? 'longest' : letters > 14 ? 'long' : ''
}

const NO_VATS = 'Get a Monster thrown out, or nobody if none is among you.'
/** How a card wins. In a round with the Quitter the Monster side has one more thing to prevent; the list of cards is public. */
export function goalText(role: Role, cards: PublicView['mix']): string {
  const cat = copycatOn(cards)
  const quitter = cat ? 'a Quitter' : the('leaver')
  if (has(cards, 'leaver') && role === 'monster') return `Don’t let a Monster go out of the airlock, or ${quitter}.`
  if (has(cards, 'leaver') && role === 'superfan') return `${CARD.superfan.goal} Don’t let ${quitter} go out.`
  if (cat && role === 'dragger') return `${NO_VATS} If this card goes out, so does whoever you voted for.`
  if (cat && role !== 'copycat' && SIDE[role] === 'crew') return NO_VATS
  return CARD[role].goal
}

/** Which of these a player tapped for. The others come with the card. */
const CHOSEN: Record<Fact['type'], boolean> = {
  'monsters-meet': false, 'superfan-sees': false, 'pair-meets': false, 'guard-checks': false,
  'monster-looks': true, 'psychic-player': true, 'psychic-vats': true, 'thief-steals': true, 'tech-swaps': true, 'chief-swaps': true,
}

/** What one player found out, told to that player. */
export function learnedText(you: You, name: (seat: number) => string, cards: PublicView['mix']): string {
  const lines = (you.learned ?? []).map((f) => (copycatOn(cards) ? copycatFactText(f, name) : factText(f, name)))
  const { copied } = you
  if (copied) lines.unshift(`${copied.byStation ? 'The station had you copy' : 'You copied'} ${name(copied.seat)}’s card: ${cardName(copied.card)}.`)
  if (lines.length === 0) return 'You slept through it. You learned nothing.'
  // An answer that mattered, and never came.
  const chose = you.learned!.some((f) => CHOSEN[f.type])
  if (chose && !you.pick) lines.push(copied ? 'The station chose for you.' : 'You ran out of time, so the station chose for you.')
  return lines.join(' ')
}

/** With the Copycat on the list: somebody may have copied a card without being dealt it, and moved one before anybody looked. */
function copycatFactText(f: Fact, name: (seat: number) => string): string {
  switch (f.type) {
    case 'monsters-meet': return metText('monster', f.others, name, true)
    case 'superfan-sees': return metText('superfan', f.monsters, name, true)
    case 'pair-meets': return metText('pair', f.others, name, true)
    case 'psychic-player': return `When you looked, ${name(f.target)} had ${cardName(f.saw)}.`
    case 'psychic-vats': return `When you looked, ${vat(f.vats[0])} held ${cardName(f.saw[0])} and ${vat(f.vats[1])} held ${cardName(f.saw[1])}.`
    // Not "You didn't see them": a Copycat may swap the very card it saw when it copied it.
    case 'tech-swaps': return `You swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s, without looking.`
    default: return factText(f, name)
  }
}

function factText(f: Fact, name: (seat: number) => string): string {
  switch (f.type) {
    case 'monsters-meet': return metText('monster', f.others, name, false)
    case 'monster-looks': return `No other player was dealt a Monster. You looked in ${vat(f.vat)}: ${cardName(f.saw)}.`
    case 'superfan-sees': return `${metText('superfan', f.monsters, name, false)}${f.monsters.length === 0 ? ' They were all in the vats when you looked.' : ''}`
    case 'pair-meets': return metText('pair', f.others, name, false)
    case 'psychic-player': return `Before any swaps, ${name(f.target)} had ${cardName(f.saw)}.`
    case 'psychic-vats': return `Before any swaps, ${vat(f.vats[0])} held ${cardName(f.saw[0])} and ${vat(f.vats[1])} held ${cardName(f.saw[1])}.`
    case 'thief-steals': return `You swapped cards with ${name(f.target)}. You got ${cardName(f.got)}.`
    case 'tech-swaps': return `You swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s. You didn’t see them.`
    case 'chief-swaps': return `You swapped your card with ${vat(f.vat)}. You didn’t see it.`
    case 'guard-checks': return `You checked your card just before dawn: ${cardName(f.saw)}.`
  }
}

const ON_SIDE: Record<Exclude<Side, 'any'>, string> = { crew: 'the Crew side', monster: 'the Monster side', nobody: 'nobody’s side' }

/** `detail` is empty when the headline says it all. */
export interface Now { role: Role | null; headline: string; detail: string; goal: string }

/**
 * What a phone says about the card its player holds now. You only see your card if you're allowed: the Night Guard looked
 * last, so the Guard is told. Everyone else gets the same doubt in every round, even when this round's cards rule a swap
 * out. Working that out is the game, so nothing here may look at the round's cards, but for how the card wins and the
 * second wording of a round with the Copycat.
 *
 * `copied` is only there on the phone that was dealt the Copycat. Whoever finds that card, or takes it, is told to find out.
 */
export function nowText(dealt: Role, learned: readonly Fact[], cards: PublicView['mix'], copied?: Counted): Now {
  const fact = learned[0]
  const cat = copycatOn(cards)
  const goal = (r: Role): string => {
    if (fact?.type === 'superfan-sees' && fact.monsters.length === 0) {
      return cat ? `If no Monster turns up, get somebody thrown out who isn’t a ${bare('superfan')}.` : 'If no Monster turns up, get someone else thrown out. Not you.'
    }
    // Picked up in the night, so nobody told them whether there is a Monster to protect.
    if (r === 'superfan' && (fact?.type === 'guard-checks' || fact?.type === 'thief-steals')) {
      if (cat) {
        return has(cards, 'leaver')
          ? `Keep Monsters and ${bare('leaver')}s in. No Monster? Get out anybody but a ${bare('superfan')}.`
          : `Protect the Monsters. If none is among you, get somebody thrown out who isn’t a ${bare('superfan')}.`
      }
      return has(cards, 'leaver')
        ? `Keep the Monsters and ${the('leaver')} in. If every Monster is in the vats, get someone else out. Not you.`
        : 'Protect the Monsters. If they are all in the vats, get someone else thrown out. Not you.'
    }
    // Shorter than on the card: this panel is the fullest there is on a small phone.
    if (r === 'dragger') return `${cat ? NO_VATS : 'Get a Monster thrown out, or nobody if all are in the vats.'} If you go out, so does whoever you vote for.`
    return goalText(r, cards)
  }
  const askAround = 'the way the card it copied wins. Find out which, before you say you have it.'
  if (fact?.type === 'guard-checks') {
    const now = { role: fact.saw, headline: `You are ${cardName(fact.saw)}`, detail: cat ? 'Nothing moved after you looked.' : 'You looked last. Nothing moved after that.' }
    if (fact.saw !== 'copycat') return { ...now, goal: goal(fact.saw) }
    // Its own card, still there. Or a Night Guard's, who holds somebody else's Copycat now.
    return copied ? { ...now, detail: `You count as ${cardName(copied)}. ${now.detail}`, goal: goal(copied) } : { ...now, goal: askAround }
  }
  if (fact?.type === 'chief-swaps') {
    const detail = copied
      ? `You took what was in ${vat(fact.vat)} before anybody else moved. It may have been swapped since.`
      : `You hold what was in ${vat(fact.vat)}. Someone may have looked in there.`
    return { role: null, headline: 'You don’t know', detail, goal: 'Could be crew. Could be the thing that ate Gary. Good luck.' }
  }
  const last = fact?.type === 'thief-steals' ? fact.got : dealt
  /** What that card counts as, or null when this phone may not say. */
  const as = last === 'copycat' ? copied ?? null : last
  const still = `If it is still ${cardName(last)}, you`
  /** "you count as The Chief, on" for the Copycat, "you are on" for any other card. */
  const are = last === 'copycat' && as ? `count as ${cardName(as)}, on` : 'are on'
  const leaving = 'win only by going out of the airlock. If it was swapped away, going out may lose you the round.'
  return {
    role: null,
    headline: fact?.type === 'thief-steals' ? `${cardName(last)}, maybe` : 'It may have been swapped',
    detail: fact?.type === 'thief-steals' ? 'It may have been swapped since.' : '',
    goal: !as ? `${still} win ${askAround}`
      // The one card whose goal is the worst thing to do once it has moved.
      : as === 'leaver' ? `${still} ${are} ${ON_SIDE.nobody}${last === 'copycat' ? ',' : ''} and ${leaving}`
        : `${still} ${are} ${ON_SIDE[SIDE[as]]}. ${goal(as)}`,
  }
}

/** For whoever knows what they hold. In words, like everybody else's note, so that no badge or picture marks the one who looked. */
export function sideText(role: Role, copied: Counted | undefined): string {
  const side = SIDE[copied ? countsAs(role, copied) : role]
  return side === 'any' ? '' : `You are on ${ON_SIDE[side]}. `
}

/** What became of the card a player was dealt. */
export function movedText(moved: Moved, dealt: Role, final: Role): string {
  if (moved === 'stayed') return 'Your card never moved'
  if (moved === 'came-back') return 'Your card was swapped, then swapped back'
  return dealt === final ? `Your card was swapped for another ${bare(final)}` : 'Your card was swapped'
}

export const asleepText = (players: PublicPlayer[]): string | null => {
  const names = players.filter((p) => !p.connected).map((p) => p.name)
  // Ten long names would push the line up over the cards.
  const said = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names
  return names.length ? `Asleep: ${both(said)}. Wake ${names.length === 1 ? 'that phone' : 'those phones'} first.` : null
}

/** What a result says of a round with the Copycat on its list. Without it, neither field is there. */
type Copied = Pick<RoundResult, 'copied'>
const withCopycat = (r: Copied): boolean => r.copied !== undefined

/** What a Copycat that a player holds counts as. Undefined for any other card: that is only ever itself. */
export const copyOf = (card: Role, r: Copied): Counted | undefined => (card === 'copycat' ? countsAs(card, r.copied) : undefined)
/** "counts as The Monster", under a Copycat that a player holds at the end. Null for any other card. */
export const countsText = (card: Role, r: Copied): string | null => { const as = copyOf(card, r); return as ? `counts as ${cardName(as)}` : null }
/** "Monster", under a small picture of a card. "as Monster" for the Copycat a player holds: that is what matters now. */
export const smallName = (card: Role, r: Copied): string => { const as = copyOf(card, r); return as ? `as ${bare(as)}` : bare(card) }

/** The whole story of the night, line by line: what the Copycat copied first, what the table said to question 1 last. */
export function storyOf(r: RoundResult, name: (seat: number) => string): string[] {
  const lines = r.events.map((e) => eventText(e, name, r))
  const inVat = r.vats.dealt.indexOf('copycat')
  if (withCopycat(r) && inVat >= 0) lines.unshift(`${cardName('copycat')} was in ${vat(inVat)}. It copied nobody.`)
  if (r.joke) {
    const { about, most } = r.joke
    lines.push(most ? `And ${most.votes} of you say ${name(most.seat)} ${JOKES[about]}.` : `The table can’t agree on who ${JOKES[about]}.`)
  }
  return lines
}

/** The night as it really was, one line per event. Only shown once the round is over. */
export function eventText(e: NightEvent, name: (seat: number) => string, r: Copied & { seats: readonly { dealt: Role }[] } = { seats: [] }): string {
  const cat = withCopycat(r)
  /** "P2, the Psychic,". The Copycat's first line said what it copied, so after that it is only its name: it isn't the Psychic. */
  const who = (seat: number, role: Role) => (r.seats[seat]?.dealt === 'copycat' ? name(seat) : `${name(seat)}, ${the(role)},`)
  /** "P2" when the card they give away says who they were. "P2, the Chief," when somebody had swapped it before them. */
  const swapper = (by: { seat: number; gave: Role }, dealt: Role) => (by.gave === dealt ? name(by.seat) : who(by.seat, dealt))
  const started = (seats: number[], role: Role) => `${both(seats.map(name))} saw that they ${seats.length === 2 ? 'both' : 'all'} started out as ${bare(role)}s.`
  switch (e.type) {
    case 'copycat-looks': return `${name(e.seat)}, ${the('copycat')}, copied ${name(e.target)}’s card: ${the(e.saw)}.`
    case 'monsters-meet': return cat ? started(e.seats, 'monster') : `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} Monsters.`
    case 'monster-looks': return e.saw === 'monster'
      ? `${name(e.seat)}, the only player dealt a Monster, found another one in ${vat(e.vat)}.`
      : `${name(e.seat)}, the only player dealt a Monster, looked in ${vat(e.vat)}: ${bare(e.saw)}.`
    case 'superfan-sees': return e.monsters.length === 0
      ? `${who(e.seat, 'superfan')} looked for Monsters. ${cat ? 'No player was dealt one' : 'There were none'}. Sad.`
      : `${who(e.seat, 'superfan')} saw that ${both(e.monsters.map(name))} ${cat ? 'started out as' : e.monsters.length === 1 ? 'was' : 'were'} ${e.monsters.length === 1 ? 'a Monster' : 'Monsters'}.`
    case 'pair-meets': return e.seats.length === 1
      ? `${who(e.seats[0]!, 'pair')} looked for the other one${cat ? ' and found nobody.' : '. It was still in a vat.'}`
      : cat ? started(e.seats, 'pair') : `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} dealt ${the('pair')}.`
    case 'psychic-player': return `${who(e.seat, 'psychic')} looked at ${name(e.target)}’s card: ${bare(e.saw)}.`
    case 'psychic-vats': return `${who(e.seat, 'psychic')} looked in ${vat(e.vats[0])}: ${bare(e.saw[0])}, and ${vat(e.vats[1])}: ${bare(e.saw[1])}.`
    case 'thief-steals': return `${swapper(e, 'thief')} swapped their ${bare(e.gave)} card with ${name(e.target)}’s ${bare(e.got)} card.`
    case 'tech-swaps': return `${who(e.seat, 'tech')} swapped ${name(e.targets[0])}’s ${bare(e.cards[0])} card with ${name(e.targets[1])}’s ${bare(e.cards[1])} card.`
    case 'chief-swaps': return `${swapper(e, 'chief')} swapped their ${bare(e.gave)} card with the ${bare(e.got)} card in ${vat(e.vat)}.`
    case 'guard-checks': return `${who(e.seat, 'guard')} checked their own card: ${bare(e.saw)}.`
  }
}

export const WINNER: Record<RoundResult['winner'], string> = {
  crew: 'The crew win', monster: 'The Monster side wins', superfan: `${CARD.superfan.name} wins`, leaver: `${CARD.leaver.name} wins`, nobody: 'Nobody wins',
}

/** The headline. With the Copycat there can be two Quitters or two Superfans, and only one of them may have won. */
export const winnerText = (r: Copied & Pick<RoundResult, 'winner'>): string =>
  withCopycat(r) && (r.winner === 'leaver' || r.winner === 'superfan') ? `A ${bare(r.winner)} wins` : WINNER[r.winner]

/** Why it ended this way, then anything about who went out that the board's headline leaves open. */
export function whyText(r: RoundResult): string {
  const lines = [endingText(r)]
  if (r.winner !== 'leaver' && r.seats.some((s) => countsAs(s.final, r.copied) === 'leaver' && s.out)) {
    lines.push(withCopycat(r) ? `Every ${bare('leaver')} who went out wins too.` : `${CARD.leaver.name} went out, and wins too.`)
  }
  for (const s of r.seats) if (s.takenBy !== null) lines.push(`${s.name} ${alongText(r.seats[s.takenBy]!.name)}.`)
  return lines.join(' ')
}
export const alongText = (by: string): string => `went along with ${by}`

function endingText(r: RoundResult): string {
  // The Chief may have put the last Monster in a vat. Then somebody here remembers being one.
  const cat = withCopycat(r)
  /** The players' cards as they count: a Copycat that copied a Monster is one. */
  const is = (s: RoundResult['seats'][number], role: Counted) => countsAs(s.final, r.copied) === role
  const none = cat ? 'By morning, there was no Monster among you'
    : r.seats.some((s) => s.dealt === 'monster') ? 'By morning, no Monster was left among you' : 'There was no Monster among you'
  switch (r.why) {
    case 'monster-out': return 'A Monster went out of the airlock. Gary would have liked that.'
    case 'monster-safe': return r.seats.some((s) => s.out)
      ? `No Monster went out. ${r.seats.filter((s) => is(s, 'monster')).length > 1 ? 'They are' : 'One is'} still aboard, and hungry.`
      : 'Nobody went out. A Monster is still aboard, and hungry.'
    case 'leaver-out': return `${cat ? `A ${bare('leaver')}` : CARD.leaver.name} got out, meaning to or not. ${r.seats.some((s) => is(s, 'monster')) ? 'No Monster went out, but that doesn’t count now.' : `${none}.`}`
    case 'no-monster-nobody-out': return `${none}, and you threw nobody out. Remarkable.`
    case 'no-monster-only-superfan-out': return `${none}. You ${cat ? `lost nobody but ${bare('superfan')}s` : `only lost ${the('superfan')}`}. Acceptable.`
    case 'no-monster-crew-out': return `${none}. You threw out ${r.seats.filter((s) => s.out && !is(s, 'superfan')).length > 1 ? 'innocent people' : 'an innocent person'}. It is on record.`
  }
}
