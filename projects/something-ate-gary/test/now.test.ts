// "Your card now": you only see your card if you're allowed.
import { describe, expect, it } from 'vitest'
import { countsText, eventText, goalText, learnedText, movedText, nowText, questionSize, sideText, smallName, storyOf, whyText, WINNER, winnerText } from '../src/client/words'
import { acting, deal, randomChoice, resolveNight, type Deal, type NightChoice } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { CARD, ROLES, type Counted, type Role } from '../src/game/roles'
import { learned, type Fact, type PhoneView, type RoundResult, type You } from '../src/server/views'
import { copycatMixes } from './helpers'
import { mulberry } from './rng'

const listOf = (cards: readonly Role[]) => ROLES.map((role) => ({ role, count: cards.filter((c) => c === role).length })).filter((c) => c.count)

describe('the side, in words, for whoever knows what they hold', () => {
  it('is the copied card’s for the Copycat, and says nothing when this phone may not know', () => {
    expect([sideText('thief', undefined), sideText('monster', undefined), sideText('leaver', undefined)]).toEqual(['You are on the Crew side. ', 'You are on the Monster side. ', 'You are on nobody’s side. '])
    expect(sideText('copycat', 'superfan')).toBe('You are on the Monster side. ')
    expect(sideText('copycat', undefined)).toBe('')
  })
})

describe('how big the night’s question is written', () => {
  const at = (names: string[], cards: Role[], you: Partial<You> = {}) => questionSize({
    players: names.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i })), mix: listOf(cards), you,
  } as unknown as PhoneView)
  const two: Role[] = ['monster', 'monster', 'crew'], three: Role[] = [...two, 'superfan', 'copycat']
  it('goes by the widest names that one card could be told', () => {
    expect(at(['Toner', 'Bo', 'Di', 'Grandma'], two)).toBe('') // one other Monster: 8
    expect(at(['Toner', 'Bo', 'Di', 'Grandma'], three)).toBe('long') // Grandma, Toner and a third: 15
    expect(at(['Toner', 'Peggy', 'Theo', 'Bo'], three)).toBe('') // 14
    expect(at(['WWWWWWWWWWWW', 'MMMMMMMMMMMM', 'Al'], three)).toBe('longest') // 24, 24 and 2
  })
  it('is the same whatever this phone was dealt or told', () => {
    for (const dealt of ROLES) expect(at(['Grandma', 'Toner', 'Bo'], three, { dealt, question: { text: 'x'.repeat(200), takes: ['one-vat'] } })).toBe('long')
  })
})

describe('what a phone says about the card you hold now', () => {
  it.each([['the mixes we deal', MIXES], ['mixes with the Copycat', copycatMixes]])('tells only the Night Guard, or a Copycat that copied it, who looked last, and is right: %s', (_, decks) => {
    const rng = mulberry(2026)
    let told = 0, foundIt = 0
    for (let round = 0; round < 8_000; round++) {
      const n = 3 + (round % 8)
      const { cards } = decks[n]![Math.floor(rng() * decks[n]!.length)]!
      const dealt = deal(cards, n, rng)
      const cat = dealt.seats.indexOf('copycat')
      const copied = cat < 0 ? null : (cat + 1 + Math.floor(rng() * (n - 1))) % n
      const roles = acting(dealt, copied)
      const night = resolveNight(dealt, dealt.seats.map((_, s) => randomChoice(roles, s, rng)), copied)
      dealt.seats.forEach((role, seat) => {
        const now = nowText(role, learned(night.events, seat), listOf(cards), seat === cat ? dealt.seats[copied!] as Counted : undefined)
        expect(now.role).toBe(roles.seats[seat] === 'guard' ? night.final.seats[seat] : null)
        if (now.role) { told++; expect(now.headline).toBe(`You are ${CARD[now.role].name}`) }
        // Only the one who was dealt the Copycat is ever told what it counts as.
        const all = Object.values(now).join(' ')
        if (seat !== cat) expect(all).not.toMatch(/count as/)
        if (seat !== cat && now.role === 'copycat') { foundIt++; expect(all).toContain('Find out which') }
      })
    }
    expect(told).toBeGreaterThan(1_000)
    if (decks === copycatMixes) expect(foundIt).toBeGreaterThan(10)
  })

  it('never says who could have moved it, or that nobody could', () => {
    for (const role of ROLES.filter((r) => r !== 'guard')) {
      const { headline, detail } = nowText(role, [], [{ role: 'monster', count: 2 }, { role: 'crew', count: 4 }])
      const { goal: _, ...busy } = nowText(role, [], [{ role: 'thief', count: 1 }, { role: 'tech', count: 1 }, { role: 'chief', count: 1 }])
      expect({ role: null, headline, detail }, 'the same doubt, whatever cards are in the round').toEqual(busy)
      for (const mover of ['thief', 'tech', 'chief'] as const) expect(`${headline} ${detail}`).not.toContain(CARD[mover].name.replace('The ', ''))
      expect(`${headline} ${detail}`).not.toMatch(/nobody|no one/i)
    }
  })
})

describe('how a card wins', () => {
  const quitter = [{ role: 'leaver' as const, count: 1 }], none = [{ role: 'crew' as const, count: 6 }]
  it('puts the Quitter on nobody’s side, dealt or stolen, and warns that the card may be gone', () => {
    for (const { goal } of [nowText('leaver', [], quitter), nowText('thief', [{ type: 'thief-steals', target: 1, got: 'leaver' }], quitter)]) {
      expect(goal).toContain('nobody’s side')
      expect(goal).toContain('If it was swapped away')
    }
    expect(nowText('monster', [], none).goal).toContain('the Monster side')
    expect(nowText('pair', [], none).goal).toContain('the Crew side')
  })
  it('tells the Monster side about the Quitter only when that card is in the round', () => {
    for (const role of ['monster', 'superfan'] as const) {
      expect(goalText(role, quitter)).toContain(CARD.leaver.name.replace('The ', ''))
      expect(goalText(role, none)).toBe(CARD[role].goal)
      expect(nowText(role, [], quitter).goal).toContain(goalText(role, quitter))
    }
    expect(goalText('crew', quitter)).toBe(CARD.crew.goal)
  })
})

describe('what a phone says about the night', () => {
  const facts: [Fact, boolean][] = [
    [{ type: 'monsters-meet', others: [1] }, false], [{ type: 'superfan-sees', monsters: [] }, false], [{ type: 'guard-checks', saw: 'crew' }, false],
    [{ type: 'pair-meets', others: [1] }, false], [{ type: 'pair-meets', others: [] }, false],
    [{ type: 'monster-looks', vat: 0, saw: 'crew' }, true], [{ type: 'psychic-player', target: 1, saw: 'crew' }, true], [{ type: 'psychic-vats', vats: [0, 1], saw: ['crew', 'crew'] }, true],
    [{ type: 'thief-steals', target: 1, got: 'crew' }, true], [{ type: 'tech-swaps', targets: [1, 2] }, true], [{ type: 'chief-swaps', vat: 0 }, true],
  ]
  it.each(facts)('says the station chose for a player who never tapped, only if there was a choice: %o', (fact, choice) => {
    const you: You = { id: 'p0', seat: 0, dealt: null, question: null, pick: null, learned: [fact], vote: null, done: false }
    expect(learnedText(you, (seat) => `P${seat + 1}`, null).includes('station chose')).toBe(choice)
  })
})

describe('the facts in the sentences', () => {
  const P = (seat: number) => `P${seat + 1}`
  const told = (fact: Fact) => learnedText({ id: '', seat: 0, dealt: null, question: null, pick: { kind: 'vats', vats: [0] }, learned: [fact], vote: null, done: true }, P, null)
  it.each<[Fact, RegExp]>([
    [{ type: 'monsters-meet', others: [1] }, /^P2 was dealt a Monster/], [{ type: 'monster-looks', vat: 2, saw: 'chief' }, /Vat 3: The Chief/],
    [{ type: 'superfan-sees', monsters: [] }, /^No player was dealt a Monster/], [{ type: 'superfan-sees', monsters: [1, 3] }, /^P2 and P4 were dealt Monsters/],
    [{ type: 'psychic-player', target: 1, saw: 'chief' }, /P2 had The Chief/], [{ type: 'psychic-vats', vats: [0, 2], saw: ['chief', 'guard'] }, /Vat 1 held The Chief and Vat 3 held The Night Guard/],
    [{ type: 'thief-steals', target: 1, got: 'chief' }, /with P2. You got The Chief/], [{ type: 'tech-swaps', targets: [1, 3] }, /P2’s card with P4’s/],
    [{ type: 'chief-swaps', vat: 2 }, /with Vat 3/], [{ type: 'guard-checks', saw: 'chief' }, /The Chief/],
  ])('on the phone: %o', (fact, words) => { expect(told(fact)).toMatch(words) })
  it('on the main board, and which way each card went', () => {
    expect(eventText({ type: 'thief-steals', seat: 0, target: 1, got: 'chief', gave: 'thief' }, P)).toMatch(/^P1 swapped their Brain Thief card with P2’s Chief card/)
    expect(eventText({ type: 'tech-swaps', seat: 0, targets: [1, 3], cards: ['chief', 'guard'] }, P)).toMatch(/P2’s Chief card with P4’s Night Guard card/)
    expect(eventText({ type: 'chief-swaps', seat: 0, vat: 2, got: 'guard', gave: 'chief' }, P)).toMatch(/^P1 swapped their Chief card with the Night Guard card in Vat 3/)
    expect([WINNER.crew, WINNER.monster]).toEqual(['The crew win', 'The Monster side wins'])
    expect(movedText('came-back', 'crew', 'crew')).toContain('swapped back')
    expect(nowText('chief', [{ type: 'chief-swaps', vat: 2 }], null).detail).toContain('Vat 3')
  })
})

describe('what the main board says at the end', () => {
  const P = (seat: number) => `P${seat + 1}`
  /** P1 is a Safety Officer who went out by the votes, and took P2 along. */
  const ended = (final: Role[], winner: RoundResult['winner'], why: RoundResult['why'], along = true) => whyText({
    seats: final.map((f, i) => ({ id: P(i), name: P(i), badge: i + 1, dealt: f, final: f, moved: 'stayed', vote: null, out: i < 2, won: false, takenBy: along && i === 1 ? 0 : null })),
    vats: { dealt: [], final: [], moved: [] }, events: [], winner, why,
  })
  const quitter = CARD.leaver.name
  it('says who went along with whom, also when the first seat took them', () => {
    expect(ended(['dragger', 'monster', 'crew'], 'crew', 'monster-out')).toContain('P2 went along with P1.')
    expect(ended(['crew', 'monster', 'crew'], 'crew', 'monster-out', false)).not.toContain('went along')
  })
  it('says that a Quitter who went out wins too, and only then', () => {
    expect(ended(['superfan', 'leaver', 'crew'], 'superfan', 'no-monster-crew-out')).toContain(`${quitter} went out, and wins too.`)
    expect(ended(['monster', 'crew', 'leaver'], 'crew', 'monster-out')).not.toContain(quitter)
    expect(ended(['crew', 'leaver', 'crew'], 'leaver', 'leaver-out')).not.toContain('wins too')
  })
  it('says whether a Monster was aboard when only the Quitter wins', () => {
    expect(WINNER.leaver).toBe(`${quitter} wins`)
    expect(ended(['crew', 'leaver', 'monster'], 'leaver', 'leaver-out')).toContain('No Monster went out')
    expect(ended(['crew', 'leaver', 'crew'], 'leaver', 'leaver-out')).toContain('no Monster among you')
  })
  it('says what the pair found, on the board and on the phone', () => {
    const phone = (others: number[]) => learnedText({ id: '', seat: 0, dealt: 'pair', question: null, pick: null, learned: [{ type: 'pair-meets', others }], vote: null, done: false }, P, null)
    expect(phone([2])).toContain('P3 was dealt')
    expect(phone([])).toBe('The other Clone was dealt to a vat.')
    expect(eventText({ type: 'pair-meets', seats: [0, 2] }, P)).toMatch(/^P1 and P3 saw/)
    expect(eventText({ type: 'pair-meets', seats: [0] }, P)).toContain('in a vat')
  })
  it('tells the Safety Officer about both the vats and the vote', () => {
    expect(nowText('dragger', [], null).goal).toMatch(/nobody if all are in the vats.*whoever you vote for/)
  })
})

// Plan 007, "The words". A second wording goes by the public card list alone, so it never says what happened.
describe('in a round with the Copycat on the list', () => {
  const P = (seat: number) => `P${seat + 1}`
  const cat = listOf(['copycat', 'monster', 'monster', 'superfan', 'crew', 'crew', 'crew'])
  const catAndQuitter = [...cat, { role: 'leaver' as const, count: 1 }]
  const usual = listOf(['monster', 'monster', 'superfan', 'crew', 'crew', 'crew', 'crew'])
  const usualAndQuitter = [...usual, { role: 'leaver' as const, count: 1 }]
  const phone = (learned: Fact[], cards: typeof cat, more: Partial<You> = {}) =>
    learnedText({ id: '', seat: 0, dealt: null, question: null, pick: { kind: 'vats', vats: [0] }, learned, vote: null, done: true, ...more }, P, cards)
  const NONE = 'Get a Monster thrown out, or nobody if none is among you.'

  it.each<[Fact, string]>([
    [{ type: 'monsters-meet', others: [3] }, 'P4 started out as a Monster too.'],
    [{ type: 'monsters-meet', others: [3, 4] }, 'P4 and P5 started out as Monsters too.'],
    [{ type: 'superfan-sees', monsters: [0] }, 'P1 started out as a Monster.'],
    [{ type: 'superfan-sees', monsters: [0, 3] }, 'P1 and P4 started out as Monsters.'],
    [{ type: 'superfan-sees', monsters: [] }, 'No player was dealt a Monster.'],
    [{ type: 'pair-meets', others: [1] }, 'P2 started out as a Clone too.'],
    [{ type: 'pair-meets', others: [1, 3] }, 'P2 and P4 started out as Clones too.'],
    [{ type: 'pair-meets', others: [] }, 'No other player was dealt a Clone.'],
    [{ type: 'tech-swaps', targets: [1, 3] }, 'You swapped P2’s card with P4’s, without looking.'],
    [{ type: 'psychic-player', target: 1, saw: 'copycat' }, 'When you looked, P2 had The Copycat.'],
    [{ type: 'psychic-vats', vats: [0, 1], saw: ['chief', 'crew'] }, 'When you looked, Vat 1 held The Chief and Vat 2 held Regular Crew.'],
  ])('says what was learned so that it holds whatever the Copycat did: %o', (fact, words) => {
    expect(phone([fact], cat)).toBe(words)
    expect(phone([fact], usual)).not.toBe(words)
  })
  it('says how each card wins, with room for one more of it', () => {
    for (const role of ['pair', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'] as const) expect(goalText(role, cat)).toBe(NONE)
    expect(goalText('dragger', cat)).toBe(`${NONE} If this card goes out, so does whoever you voted for.`)
    expect(nowText('dragger', [], cat).goal).toBe(`If it is still The Safety Officer, you are on the Crew side. ${NONE} If you go out, so does whoever you vote for.`)
    expect(goalText('monster', catAndQuitter)).toBe('Don’t let a Monster go out of the airlock, or a Quitter.')
    expect(goalText('superfan', catAndQuitter)).toBe(`${CARD.superfan.goal} Don’t let a Quitter go out.`)
    expect(goalText('copycat', catAndQuitter)).toBe('Win the way the copied card wins.')
    expect(nowText('superfan', [{ type: 'superfan-sees', monsters: [] }], cat).goal).toContain('If no Monster turns up, get somebody thrown out who isn’t a Superfan.')
    for (const fact of [{ type: 'thief-steals', target: 1, got: 'superfan' }, { type: 'guard-checks', saw: 'superfan' }] as const) {
      expect(nowText('guard', [fact], cat).goal).toContain('Protect the Monsters. If none is among you, get somebody thrown out who isn’t a Superfan.')
      expect(nowText('guard', [fact], catAndQuitter).goal).toContain('Keep Monsters and Quitters in. No Monster? Get out anybody but a Superfan.')
    }
    expect(nowText('guard', [{ type: 'guard-checks', saw: 'crew' }], cat).detail).toBe('Nothing moved after you looked.')
  })
  it('keeps today’s words, letter for letter, in every other round', () => {
    for (const role of ROLES) if (role !== 'monster' && role !== 'superfan') expect(goalText(role, usualAndQuitter)).toBe(CARD[role].goal)
    expect(goalText('monster', usualAndQuitter)).toBe('Don’t let a Monster go out of the airlock, or the Quitter.')
    expect(nowText('dragger', [], usual).goal).toContain('or nobody if all are in the vats. If you go out')
    expect(nowText('superfan', [{ type: 'superfan-sees', monsters: [] }], usual).goal).toContain('get someone else thrown out. Not you.')
    expect(nowText('guard', [{ type: 'guard-checks', saw: 'crew' }], usual).detail).toBe('You looked last. Nothing moved after that.')
  })

  describe('the one who was dealt the Copycat', () => {
    const copied = (card: Counted, byStation = false) => ({ copied: { seat: 1, card, byStation } })
    it.each<[string, Fact[], Partial<You>, string]>([
      ['neither missed', [{ type: 'chief-swaps', vat: 1 }], copied('chief'), 'You copied P2’s card: The Chief. You swapped your card with Vat 2. You didn’t see it.'],
      ['question 1 missed', [{ type: 'chief-swaps', vat: 1 }], copied('chief', true), 'The station had you copy P2’s card: The Chief. You swapped your card with Vat 2. You didn’t see it.'],
      ['question 2 missed', [{ type: 'chief-swaps', vat: 1 }], { ...copied('chief'), pick: null }, 'You copied P2’s card: The Chief. You swapped your card with Vat 2. You didn’t see it. The station chose for you.'],
      ['both missed', [{ type: 'chief-swaps', vat: 1 }], { ...copied('chief', true), pick: null }, 'The station had you copy P2’s card: The Chief. You swapped your card with Vat 2. You didn’t see it. The station chose for you.'],
      ['nothing to choose, and nothing chosen', [], { ...copied('crew'), pick: null }, 'You copied P2’s card: Regular Crew.'],
      ['a Monster it copied is no choice', [{ type: 'monsters-meet', others: [1] }], { ...copied('monster'), pick: null }, 'You copied P2’s card: The Monster. P2 started out as a Monster too.'],
    ])('hears what it did, and what the station did: %s', (_, learned, more, words) => { expect(phone(learned, cat, more)).toBe(words) })

    it('is told what it counts as, as long as nobody swapped the card', () => {
      expect(nowText('copycat', [], cat, 'dragger')).toEqual({ role: null, headline: 'It may have been swapped', detail: '',
        goal: `If it is still The Copycat, you count as The Safety Officer, on the Crew side. ${NONE} If you go out, so does whoever you vote for.` })
      expect(nowText('copycat', [], catAndQuitter, 'leaver').goal).toBe('If it is still The Copycat, you count as The Quitter, on nobody’s side, and win only by going out of the airlock. If it was swapped away, going out may lose you the round.')
      expect(nowText('copycat', [{ type: 'monsters-meet', others: [1] }], cat, 'monster').goal).toBe('If it is still The Copycat, you count as The Monster, on the Monster side. Don’t let a Monster go out of the airlock.')
    })
    it('reads what the Brain Thief reads when it copied that', () => {
      const facts: Fact[] = [{ type: 'thief-steals', target: 2, got: 'monster' }]
      expect(nowText('copycat', facts, cat, 'thief')).toEqual(nowText('thief', facts, cat))
    })
    it('says nothing false when it copied the Chief and somebody took the card after', () => {
      // P1 copies the Chief and brings up a Monster. The Brain Thief takes it.
      const dealt: Deal = { seats: ['copycat', 'chief', 'thief', 'crew'], vats: ['crew', 'monster', 'crew'] }
      const choices: NightChoice[] = [{ kind: 'vat', vat: 1 }, { kind: 'vat', vat: 0 }, { kind: 'player', seat: 0 }, { kind: 'none' }]
      const night = resolveNight(dealt, choices, 1)
      expect(night.final.seats).toEqual(['thief', 'crew', 'monster', 'crew'])
      const now = nowText('copycat', learned(night.events, 0), cat, 'chief')
      expect(now).toMatchObject({ role: null, headline: 'You don’t know', detail: 'You took what was in Vat 2 before anybody else moved. It may have been swapped since.' })
      // The real Chief moves last, so for that phone today's words still hold.
      expect(nowText('chief', learned(night.events, 1), cat).detail).toBe('You hold what was in Vat 1. Someone may have looked in there.')
    })
    it('knows for sure when it copied the Night Guard', () => {
      expect(nowText('copycat', [{ type: 'guard-checks', saw: 'copycat' }], cat, 'guard')).toEqual({ role: 'copycat', headline: 'You are The Copycat', detail: 'You count as The Night Guard. Nothing moved after you looked.', goal: NONE })
      expect(nowText('copycat', [{ type: 'guard-checks', saw: 'thief' }], cat, 'guard')).toEqual({ role: 'thief', headline: 'You are The Brain Thief', detail: 'Nothing moved after you looked.', goal: NONE })
    })
  })

  it('never tells whoever takes or finds the card what it counts as', () => {
    expect(nowText('thief', [{ type: 'thief-steals', target: 0, got: 'copycat' }], cat)).toEqual({ role: null, headline: 'The Copycat, maybe', detail: 'It may have been swapped since.',
      goal: 'If it is still The Copycat, you win the way the card it copied wins. Find out which, before you say you have it.' })
    // Also not the Night Guard whose own card it copied. The screen puts "To win:" in front.
    expect(nowText('guard', [{ type: 'guard-checks', saw: 'copycat' }], cat)).toEqual({ role: 'copycat', headline: 'You are The Copycat', detail: 'Nothing moved after you looked.',
      goal: 'the way the card it copied wins. Find out which, before you say you have it.' })
  })
})

describe('the end of a round with the Copycat on the list', () => {
  const P = (seat: number) => `P${seat + 1}`
  /** A whole night, told. Everybody still holds what they were dealt unless `final` says so. */
  const result = (dealt: Deal, choices: NightChoice[], copied: number | null, more: Partial<RoundResult> = {}, out: number[] = []): RoundResult => {
    const night = resolveNight(dealt, choices, copied)
    return {
      seats: dealt.seats.map((card, i) => ({ id: P(i), name: P(i), badge: i + 1, dealt: card, final: night.final.seats[i]!, moved: 'stayed', vote: null, out: out.includes(i), won: false, takenBy: null })),
      vats: { dealt: dealt.vats, final: night.final.vats, moved: [] }, events: night.events, winner: 'crew', why: 'monster-out',
      copied: copied === null ? null : dealt.seats[copied] as Counted, joke: { about: 'money', most: { seat: 2, votes: 4 } }, ...more,
    }
  }
  const sleep: NightChoice = { kind: 'none' }
  const vats: Role[] = ['crew', 'pair', 'crew']

  it.each<[Counted, NightChoice, string | null]>([
    ['psychic', { kind: 'player', seat: 2 }, 'P1 looked at P3’s card: Regular Crew.'],
    ['superfan', sleep, 'P1 looked for Monsters. No player was dealt one. Sad.'],
    ['tech', { kind: 'pair', seats: [1, 2] }, 'P1 swapped P2’s Swap Tech card with P3’s Regular Crew card.'],
    ['guard', sleep, 'P1 checked their own card: Copycat.'],
    ['thief', { kind: 'player', seat: 2 }, 'P1 swapped their Copycat card with P3’s Regular Crew card.'],
    ['chief', { kind: 'vat', vat: 1 }, 'P1 swapped their Copycat card with the Clone card in Vat 2.'],
    ['crew', sleep, null],
  ])('says once what it copied, and then only its name: %s', (card, choice, line) => {
    const story = storyOf(result({ seats: ['copycat', card, 'crew'], vats }, [choice, choice.kind === 'none' ? sleep : choice.kind === 'vat' ? choice : choice.kind === 'pair' ? { kind: 'pair', seats: [0, 2] } : choice, sleep], 1), P)
    expect(story[0]).toBe(`P1, the Copycat, copied P2’s card: ${CARD[card].name.replace('The', 'the')}.`)
    if (line) expect(story).toContain(line)
    for (const l of story.slice(1)) expect(l).not.toMatch(/P1, the/)
    expect(story.at(-1)).toBe('And 4 of you say P3 still owes Gary money.')
  })
  it('says where the Copycat was when it copied nobody, and that the table can’t agree', () => {
    const story = storyOf(result({ seats: ['superfan', 'crew', 'pair'], vats: ['crew', 'copycat', 'monster'] }, [sleep, sleep, sleep], null, { joke: { about: 'cake', most: null } }), P)
    expect(story).toEqual([
      'The Copycat was in Vat 2. It copied nobody.',
      'P1, the Superfan, looked for Monsters. No player was dealt one. Sad.',
      'P3, the Clone, looked for the other one and found nobody.',
      'The table can’t agree on who ate the emergency cake.',
    ])
  })
  it('says so too when the Copycat put its own card in a vat', () => {
    const story = storyOf(result({ seats: ['copycat', 'chief', 'crew'], vats }, [{ kind: 'vat', vat: 0 }, { kind: 'vat', vat: 2 }, sleep], 1), P)
    expect(story[0]).toBe('P1, the Copycat, copied P2’s card: the Chief.')
    expect(story.join(' ')).not.toContain('copied nobody')
  })
  it('says how Monsters and Clones started out, copied or dealt', () => {
    const three = storyOf(result({ seats: ['copycat', 'monster', 'superfan', 'monster'], vats }, [sleep, sleep, sleep, sleep], 1), P)
    expect(three).toContain('P1, P2 and P4 saw that they all started out as Monsters.')
    expect(three).toContain('P3, the Superfan, saw that P1, P2 and P4 started out as Monsters.')
    expect(storyOf(result({ seats: ['copycat', 'pair', 'crew'], vats }, [sleep, sleep, sleep], 1), P)).toContain('P1 and P2 saw that they both started out as Clones.')
    expect(storyOf(result({ seats: ['copycat', 'crew', 'superfan', 'monster'], vats }, [sleep, sleep, sleep, { kind: 'vat', vat: 0 }], 1), P)).toContain('P3, the Superfan, saw that P4 started out as a Monster.')
  })

  const table: Deal = { seats: ['copycat', 'monster', 'crew', 'crew'], vats }
  const asleep = [sleep, sleep, sleep, sleep]
  it('counts a Copycat as what it copied, in every sentence about who is left or went', () => {
    expect(whyText(result(table, asleep, 1, { winner: 'monster', why: 'monster-safe' }, [2]))).toContain('They are still aboard')
    const quitter: Deal = { seats: ['copycat', 'leaver', 'crew', 'crew'], vats: ['monster', 'crew', 'crew'] }
    const alone = result(quitter, asleep, 1, { winner: 'leaver', why: 'leaver-out' }, [0])
    expect(winnerText(alone)).toBe('A Quitter wins')
    expect(whyText(alone)).toBe('A Quitter got out, meaning to or not. By morning, there was no Monster among you.')
    const beside: Deal = { seats: ['copycat', 'leaver', 'monster', 'crew'], vats }
    expect(whyText(result(beside, [sleep, sleep, { kind: 'vat', vat: 0 }, sleep], 1, { why: 'monster-out' }, [0, 2]))).toContain('Every Quitter who went out wins too.')
    expect(whyText(result(beside, [sleep, sleep, { kind: 'vat', vat: 0 }, sleep], 1, { winner: 'leaver', why: 'leaver-out' }, [1]))).toContain('No Monster went out, but that doesn’t count now.')
    // AE5: every Monster card is in a vat, and the Copycat still counts as one.
    const five: Deal = { seats: ['copycat', 'tech', 'monster', 'chief', 'leaver'], vats: ['crew', 'crew', 'superfan'] }
    const away = result(five, [sleep, { kind: 'pair', seats: [2, 3] }, sleep, { kind: 'vat', vat: 0 }, sleep], 2, { winner: 'leaver', why: 'leaver-out' }, [4])
    expect(away.seats.some((s) => s.final === 'monster')).toBe(false)
    expect(whyText(away)).toBe('A Quitter got out, meaning to or not. No Monster went out, but that doesn’t count now.')
    const fans: Deal = { seats: ['copycat', 'superfan', 'crew', 'crew'], vats: ['monster', 'monster', 'crew'] }
    expect(whyText(result(fans, asleep, 1, { why: 'no-monster-only-superfan-out' }, [0]))).toBe('By morning, there was no Monster among you. You lost nobody but Superfans. Acceptable.')
    expect(whyText(result(fans, asleep, 1, { winner: 'superfan', why: 'no-monster-crew-out' }, [0, 2]))).toContain('You threw out an innocent person.')
    expect(winnerText(result(fans, asleep, 1, { winner: 'superfan', why: 'no-monster-crew-out' }, [2]))).toBe('A Superfan wins')
    expect(winnerText(result(fans, asleep, 1))).toBe(WINNER.crew)
  })
  it('says under the card what it counts as, and nothing under any other', () => {
    const r = result(table, asleep, 1)
    expect([countsText('copycat', r), smallName('copycat', r)]).toEqual(['counts as The Monster', 'as Monster'])
    expect([countsText('chief', r), smallName('chief', r)]).toEqual([null, 'Chief'])
    // The Chief took it out of a vat.
    expect([countsText('copycat', { copied: null }), smallName('copycat', { copied: null })]).toEqual(['counts as Regular Crew', 'as Regular Crew'])
  })
  it('leaves the end of every other round as it was', () => {
    const { copied: _, joke: __, ...r } = result({ seats: ['superfan', 'leaver', 'crew'], vats: ['monster', 'crew', 'crew'] }, [sleep, sleep, sleep], null, { winner: 'superfan', why: 'no-monster-crew-out' }, [1])
    expect([winnerText(r), whyText(r), ...storyOf(r, P)]).toEqual([
      'The Superfan wins', 'There was no Monster among you. You threw out an innocent person. It is on record. The Quitter went out, and wins too.',
      'P1, the Superfan, looked for Monsters. There were none. Sad.',
    ])
  })
})
