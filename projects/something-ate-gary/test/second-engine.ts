// A second rules engine, written only from docs/rules.md, to check the real one against.
// It shares no code with src/ on purpose. If the two disagree, docs/rules.md decides which is wrong.
// "L15" and so on are line numbers in docs/rules.md, kept where the wording needed a reading.

// 'leaver' is the Quitter, 'dragger' is the Safety Officer, 'pair' is the Clone.
export type Role =
  | 'monster'
  | 'superfan'
  | 'leaver'
  | 'copycat'
  | 'pair'
  | 'psychic'
  | 'thief'
  | 'tech'
  | 'chief'
  | 'guard'
  | 'dragger'
  | 'crew'

// The kind 'pair' is the Swap Tech's two players. It has nothing to do with the Clone.
export type Choice =
  | { kind: 'none' }
  | { kind: 'player'; seat: number }
  | { kind: 'vats'; vats: [number, number] }
  | { kind: 'vat'; vat: number }
  | { kind: 'pair'; seats: [number, number] }

// The seat that was dealt the Copycat, or -1 if none was. L9: there is never more than one.
function findCopycat(seats: Role[]): number {
  for (let seat = 0; seat < seats.length; seat++) {
    if (seats[seat] === 'copycat') return seat
  }
  return -1
}

// The card each player goes by in the night: the one they were dealt, or the one they copied (L44).
// L29: the copied card is the one that player was dealt. L41: a Copycat dealt to a vat copied nobody.
function cardsToActOn(seats: Role[], copied: number | null): Role[] {
  const acts = seats.slice()
  const copycat = findCopycat(seats)
  if (copycat === -1) {
    if (copied !== null) throw new Error('No player was dealt the Copycat, so nobody can copy seat ' + copied)
    return acts
  }
  // L29: they must look, and at another player. L48: the caller picks if they ran out of time.
  if (copied === null || copied === copycat || seats[copied] === undefined) {
    throw new Error('Seat ' + copycat + ' (copycat) must copy another player, not ' + copied)
  }
  acts[copycat] = seats[copied]!
  return acts
}

// What each player must choose, going by the card they were dealt or copied.
export function secondNeeds(
  seats: Role[],
  seat: number,
  copied: number | null,
): 'none' | 'psychic' | 'steal' | 'swap-two' | 'look-vat' | 'swap-vat' {
  const acts = cardsToActOn(seats, copied)
  const card = acts[seat]
  if (card === 'psychic') return 'psychic'
  if (card === 'thief') return 'steal'
  if (card === 'tech') return 'swap-two'
  if (card === 'chief') return 'swap-vat'
  if (card === 'monster') {
    // L15: a Monster looks at a vat only if no other player was dealt or copied one. So a Monster who was
    // copied never looks at a vat, and neither does the Copycat who copied one: they have each other.
    for (let other = 0; other < acts.length; other++) {
      if (other !== seat && acts[other] === 'monster') return 'none'
    }
    return 'look-vat'
  }
  // The Quitter and the Safety Officer sleep (L17, L25), also when they were copied (L39).
  // The Superfan, the Clone and the Night Guard look, but have nothing to choose (L16, L19, L24).
  return 'none'
}

export function secondNight(
  seats: Role[],
  vats: Role[],
  choices: Choice[],
  copied: number | null,
): {
  seats: Role[]
  vats: Role[]
  learned: { seat: number; what: string }[]
  countsAs: { seats: Role[]; vats: Role[] }
} {
  const dealt = seats.slice()
  const held = seats.slice()
  const inVats = vats.slice()
  const learned: { seat: number; what: string }[] = []

  // Everybody's card for the night, and where the Copycat was dealt (-1 if to no player).
  const acts = cardsToActOn(seats, copied)
  const copycat = findCopycat(seats)

  // L48: the caller picks for anyone who ran out of time, so a wrong choice here is a mistake.
  function wrong(seat: number): never {
    throw new Error(
      'Seat ' + seat + ' (' + dealt[seat] + ', acts as ' + acts[seat] + ') has a choice that does not fit the card',
    )
  }
  function checkOtherPlayer(seat: number, target: number) {
    if (target === seat || target < 0 || target >= dealt.length) wrong(seat)
  }
  function checkVat(seat: number, vat: number) {
    if (vat < 0 || vat >= inVats.length) wrong(seat)
  }

  // The four powers that the Copycat uses early (L36). Everybody else uses them in the card's own turn.
  // L31: "held" and "inVats" keep the Copycat as 'copycat', so whoever looks at it or takes it sees that.
  function usePsychic(seat: number) {
    const choice = choices[seat]!
    if (choice.kind === 'player') {
      checkOtherPlayer(seat, choice.seat)
      learned.push({ seat: seat, what: 'sees player ' + choice.seat + ' = ' + held[choice.seat] })
    } else if (choice.kind === 'vats') {
      const first = choice.vats[0]
      const second = choice.vats[1]
      checkVat(seat, first)
      checkVat(seat, second)
      // L20: two different vats.
      if (first === second) wrong(seat)
      learned.push({ seat: seat, what: 'sees vat ' + first + ' = ' + inVats[first] })
      learned.push({ seat: seat, what: 'sees vat ' + second + ' = ' + inVats[second] })
    } else {
      wrong(seat)
    }
  }
  // L46: "their card" (L21) is whatever they hold by then.
  function useThief(seat: number) {
    const choice = choices[seat]!
    if (choice.kind !== 'player') wrong(seat)
    checkOtherPlayer(seat, choice.seat)
    const mine = held[seat]!
    const theirs = held[choice.seat]!
    held[seat] = theirs
    held[choice.seat] = mine
    learned.push({ seat: seat, what: 'took from ' + choice.seat + ' = ' + theirs })
  }
  function useTech(seat: number) {
    const choice = choices[seat]!
    if (choice.kind !== 'pair') wrong(seat)
    const a = choice.seats[0]
    const b = choice.seats[1]
    checkOtherPlayer(seat, a)
    checkOtherPlayer(seat, b)
    if (a === b) wrong(seat)
    const cardA = held[a]!
    const cardB = held[b]!
    held[a] = cardB
    held[b] = cardA
  }
  // L46: "their own card" (L23) is whatever they hold by then.
  function useChief(seat: number) {
    const choice = choices[seat]!
    if (choice.kind !== 'vat') wrong(seat)
    checkVat(seat, choice.vat)
    const mine = held[seat]!
    held[seat] = inVats[choice.vat]!
    inVats[choice.vat] = mine
  }

  // Copycat. L36: a copied power is used right after looking, before anybody else acts.
  // The power may be aimed at any player its card allows, the one who was copied too: no line forbids it.
  if (copycat !== -1) {
    learned.push({ seat: copycat, what: 'copied ' + copied + ' = ' + acts[copycat] })
    if (acts[copycat] === 'psychic') usePsychic(copycat)
    if (acts[copycat] === 'thief') useThief(copycat)
    if (acts[copycat] === 'tech') useTech(copycat)
    if (acts[copycat] === 'chief') useChief(copycat)
  }

  // Monsters. L37: a Copycat who copied one acts among them, in seat order. They see each other's seats,
  // and nothing here tells them which of them is the Copycat.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (acts[seat] !== 'monster') continue
    const others: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (other !== seat && acts[other] === 'monster') others.push(other)
    }
    if (others.length > 0) {
      learned.push({ seat: seat, what: 'sees monsters ' + others.join(',') })
    } else {
      // L46: the Copycat may have swapped a vat already, so this is the vat as it lies now.
      const choice = choices[seat]!
      if (choice.kind !== 'vat') wrong(seat)
      checkVat(seat, choice.vat)
      learned.push({ seat: seat, what: 'sees vat ' + choice.vat + ' = ' + inVats[choice.vat] })
    }
  }

  // Superfan. L37: a Copycat who copied one acts here too, and the other Superfan isn't told.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (acts[seat] !== 'superfan') continue
    const monsters: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (acts[other] === 'monster') monsters.push(other)
    }
    // L16: with no Monsters among the players, the Superfan learns that there are none.
    if (monsters.length > 0) learned.push({ seat: seat, what: 'sees monsters ' + monsters.join(',') })
    else learned.push({ seat: seat, what: 'sees no monsters' })
  }

  // Clones. L44: who is a Clone goes by the card dealt or copied, even if the Copycat has moved it by now.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (acts[seat] !== 'pair') continue
    const others: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (other !== seat && acts[other] === 'pair') others.push(other)
    }
    if (others.length > 0) learned.push({ seat: seat, what: 'sees pair ' + others.join(',') })
    else learned.push({ seat: seat, what: 'sees no pair' })
  }

  // Psychic, Brain Thief, Swap Tech, Chief. These go by the deal: the Copycat had its turn already (L36).
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] === 'psychic') usePsychic(seat)
  }
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] === 'thief') useThief(seat)
  }
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] === 'tech') useTech(seat)
  }
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] === 'chief') useChief(seat)
  }

  // Night Guard. L38: a Copycat who copied one looks after all of them, whatever its seat.
  // L31: a player who still holds the Copycat, or was given it, sees the Copycat and not what it counts as.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] === 'guard') learned.push({ seat: seat, what: 'is ' + held[seat] })
  }
  if (copycat !== -1 && acts[copycat] === 'guard') {
    learned.push({ seat: copycat, what: 'is ' + held[copycat] })
  }

  // L30: the Copycat counts as the copied card wherever it lies now, in a vat too.
  // L41: one that was dealt to a vat counts as Regular Crew, also when a player holds it now.
  let copycatIs: Role = 'crew'
  if (copycat !== -1) copycatIs = acts[copycat]!
  const seatsCount: Role[] = []
  for (let seat = 0; seat < held.length; seat++) {
    if (held[seat] === 'copycat') seatsCount.push(copycatIs)
    else seatsCount.push(held[seat]!)
  }
  const vatsCount: Role[] = []
  for (let vat = 0; vat < inVats.length; vat++) {
    if (inVats[vat] === 'copycat') vatsCount.push(copycatIs)
    else vatsCount.push(inVats[vat]!)
  }

  return { seats: held, vats: inVats, learned: learned, countsAs: { seats: seatsCount, vats: vatsCount } }
}

// L51: here a card is what it counts as, so the caller passes countsAs.seats, never the printed cards.
export function secondVerdict(
  finalSeats: Role[],
  votes: (number | null)[],
): {
  out: number[]
  taken: { seat: number; by: number }[]
  winners: number[]
  winner: 'crew' | 'monster' | 'superfan' | 'leaver' | 'nobody'
} {
  if (findCopycat(finalSeats) !== -1) throw new Error('The verdict needs what the Copycat counts as')

  // Keep only the votes that count. L52: a vote for yourself doesn't, and a player may fail to vote.
  const counted: (number | null)[] = []
  for (let voter = 0; voter < finalSeats.length; voter++) {
    const target = votes[voter]
    if (target === undefined || target === null || target === voter) counted.push(null)
    else counted.push(target)
  }

  const counts: number[] = []
  for (let seat = 0; seat < finalSeats.length; seat++) counts.push(0)
  for (let voter = 0; voter < counted.length; voter++) {
    const target = counted[voter] as number | null
    if (target !== null) counts[target] = counts[target]! + 1
  }

  let most = 0
  for (let seat = 0; seat < counts.length; seat++) {
    if (counts[seat]! > most) most = counts[seat]!
  }

  // Everyone who goes out, in the order they go: first those out by the votes, in seat order.
  // L54: "more than one vote" is read as more than one vote that counts.
  const order: number[] = []
  if (most > 1) {
    for (let seat = 0; seat < counts.length; seat++) {
      if (counts[seat] === most) order.push(seat)
    }
  }

  // The Safety Officers, by the card held at the end (L55), in the order they go out (L56).
  // L55's "it happens again" is read with L56's order: a player taken along joins the back of the line,
  // so everyone out by the votes has their turn first. The list grows while this loop runs.
  // With the Copycat there can be two Safety Officers in a real round, in spite of L8.
  const taken: { seat: number; by: number }[] = []
  for (let i = 0; i < order.length; i++) {
    const officer = order[i]!
    if (finalSeats[officer] !== 'dragger') continue
    const target = counted[officer] as number | null
    if (target === null) continue
    // L56: somebody already going out isn't taken along.
    if (order.includes(target)) continue
    order.push(target)
    taken.push({ seat: target, by: officer })
  }

  const out: number[] = []
  for (let seat = 0; seat < finalSeats.length; seat++) {
    if (order.includes(seat)) out.push(seat)
  }

  // L60: from here on, only the card held at the end matters.
  let monsterPlaying = false
  let superfanPlaying = false
  for (let seat = 0; seat < finalSeats.length; seat++) {
    if (finalSeats[seat] === 'monster') monsterPlaying = true
    if (finalSeats[seat] === 'superfan') superfanPlaying = true
  }

  // L57: "went out" means by the votes or taken along.
  let monsterOut = false
  let quitterOut = false
  let someoneButSuperfanOut = false
  for (let i = 0; i < out.length; i++) {
    const card = finalSeats[out[i]!]
    if (card === 'monster') monsterOut = true
    if (card === 'leaver') quitterOut = true
    if (card !== 'superfan') someoneButSuperfanOut = true
  }

  let crewWin = false
  let monstersWin = false
  let superfansWin = false
  if (monsterOut) {
    // L64.
    crewWin = true
  } else if (monsterPlaying) {
    // L66 and L67: the monster side wins, Superfans too, unless a Quitter went out.
    if (!quitterOut) {
      monstersWin = true
      superfansWin = true
    }
  } else if (someoneButSuperfanOut) {
    // L71: a Quitter counts as "anybody else". It doesn't matter whether a Superfan went out too.
    if (superfanPlaying) superfansWin = true
  } else {
    // L69 and L70: nobody went out, or only Superfans did.
    crewWin = true
  }

  const winners: number[] = []
  for (let seat = 0; seat < finalSeats.length; seat++) {
    const card = finalSeats[seat]
    if (card === 'monster') {
      if (monstersWin) winners.push(seat)
    } else if (card === 'superfan') {
      if (superfansWin) winners.push(seat)
    } else if (card === 'leaver') {
      // L62: each Quitter wins by going out themselves. Another Quitter going out doesn't help them,
      // so L67's "only the Quitter wins" is read as every Quitter who went out.
      if (out.includes(seat)) winners.push(seat)
    } else {
      if (crewWin) winners.push(seat)
    }
  }

  // L73. The crew can win by L64, L69 or L70 with no crew card among the players: it is still named after them.
  let winner: 'crew' | 'monster' | 'superfan' | 'leaver' | 'nobody' = 'nobody'
  if (crewWin) winner = 'crew'
  else if (monstersWin) winner = 'monster'
  else if (superfansWin) winner = 'superfan'
  else if (quitterOut) winner = 'leaver'

  return { out: out, taken: taken, winners: winners, winner: winner }
}
