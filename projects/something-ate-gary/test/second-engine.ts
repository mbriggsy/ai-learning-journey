// A second rules engine, written only from docs/rules.md, to check the real one against.
// It shares no code with src/ on purpose. If the two disagree, docs/rules.md decides which is wrong.
// "L12" and so on are line numbers in docs/rules.md, kept where the wording needed a reading.

export type Role = 'monster' | 'superfan' | 'psychic' | 'thief' | 'tech' | 'chief' | 'guard' | 'crew'

export type Choice =
  | { kind: 'none' }
  | { kind: 'player'; seat: number }
  | { kind: 'vats'; vats: [number, number] }
  | { kind: 'vat'; vat: number }
  | { kind: 'pair'; seats: [number, number] }

// What each player must choose, going by the card they were dealt.
export function secondNeeds(
  seats: Role[],
  seat: number,
): 'none' | 'psychic' | 'steal' | 'swap-two' | 'look-vat' | 'swap-vat' {
  const card = seats[seat]
  if (card === 'psychic') return 'psychic'
  if (card === 'thief') return 'steal'
  if (card === 'tech') return 'swap-two'
  if (card === 'chief') return 'swap-vat'
  if (card === 'monster') {
    // L12: "no other Monster among the players" means as dealt; nothing has moved yet.
    for (let other = 0; other < seats.length; other++) {
      if (other !== seat && seats[other] === 'monster') return 'none'
    }
    return 'look-vat'
  }
  return 'none'
}

export function secondNight(
  seats: Role[],
  vats: Role[],
  choices: Choice[],
): { seats: Role[]; vats: Role[]; learned: { seat: number; what: string }[] } {
  const dealt = seats.slice()
  const held = seats.slice()
  const inVats = vats.slice()
  const learned: { seat: number; what: string }[] = []

  // L25: the caller picks for anyone who ran out of time, so a wrong choice here is a mistake.
  function wrong(seat: number): never {
    throw new Error('Seat ' + seat + ' (' + dealt[seat] + ') has a choice that does not fit the card')
  }
  function checkOtherPlayer(seat: number, target: number) {
    if (target === seat || target < 0 || target >= dealt.length) wrong(seat)
  }
  function checkVat(seat: number, vat: number) {
    if (vat < 0 || vat >= inVats.length) wrong(seat)
  }

  // Monsters.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'monster') continue
    const others: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (other !== seat && dealt[other] === 'monster') others.push(other)
    }
    if (others.length > 0) {
      learned.push({ seat: seat, what: 'sees monsters ' + others.join(',') })
    } else {
      const choice = choices[seat]!
      if (choice.kind !== 'vat') wrong(seat)
      checkVat(seat, choice.vat)
      learned.push({ seat: seat, what: 'sees vat ' + choice.vat + ' = ' + inVats[choice.vat] })
    }
  }

  // Superfan.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'superfan') continue
    const monsters: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (dealt[other] === 'monster') monsters.push(other)
    }
    // L13 does not say what happens with no Monsters among the players.
    // Read as: the Superfan learns that there are none.
    if (monsters.length > 0) learned.push({ seat: seat, what: 'sees monsters ' + monsters.join(',') })
    else learned.push({ seat: seat, what: 'sees no monsters' })
  }

  // Psychic.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'psychic') continue
    const choice = choices[seat]!
    if (choice.kind === 'player') {
      checkOtherPlayer(seat, choice.seat)
      learned.push({ seat: seat, what: 'sees player ' + choice.seat + ' = ' + held[choice.seat] })
    } else if (choice.kind === 'vats') {
      const first = choice.vats[0]
      const second = choice.vats[1]
      checkVat(seat, first)
      checkVat(seat, second)
      // L14: "two vats" means two different vats.
      if (first === second) wrong(seat)
      learned.push({ seat: seat, what: 'sees vat ' + first + ' = ' + inVats[first] })
      learned.push({ seat: seat, what: 'sees vat ' + second + ' = ' + inVats[second] })
    } else {
      wrong(seat)
    }
  }

  // Brain Thief.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'thief') continue
    const choice = choices[seat]!
    if (choice.kind !== 'player') wrong(seat)
    checkOtherPlayer(seat, choice.seat)
    const mine = held[seat]!
    const theirs = held[choice.seat]!
    held[seat] = theirs
    held[choice.seat] = mine
    learned.push({ seat: seat, what: 'took from ' + choice.seat + ' = ' + theirs })
  }

  // Swap Tech.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'tech') continue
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

  // Chief. L17: "their own card" is whatever lies in front of them by then (L22).
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'chief') continue
    const choice = choices[seat]!
    if (choice.kind !== 'vat') wrong(seat)
    checkVat(seat, choice.vat)
    const mine = held[seat]!
    held[seat] = inVats[choice.vat]!
    inVats[choice.vat] = mine
  }

  // Night Guard.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'guard') continue
    learned.push({ seat: seat, what: 'is ' + held[seat] })
  }

  return { seats: held, vats: inVats, learned: learned }
}

export function secondVerdict(
  finalSeats: Role[],
  votes: (number | null)[],
): { out: number[]; winners: number[]; winner: 'crew' | 'monster' | 'superfan' | 'nobody' } {
  // Count the votes. A missing vote counts for nobody.
  const counts: number[] = []
  for (let seat = 0; seat < finalSeats.length; seat++) counts.push(0)
  for (let voter = 0; voter < votes.length; voter++) {
    const target = votes[voter] as number | null
    if (target !== null) counts[target] = counts[target]! + 1
  }

  let most = 0
  for (let seat = 0; seat < counts.length; seat++) {
    if (counts[seat]! > most) most = counts[seat]!
  }

  const out: number[] = []
  if (most > 1) {
    for (let seat = 0; seat < counts.length; seat++) {
      if (counts[seat] === most) out.push(seat)
    }
  }

  // Sort the players by the card they hold at the end.
  const crew: number[] = []
  const monsterSide: number[] = []
  const superfans: number[] = []
  let monstersPlaying = false
  for (let seat = 0; seat < finalSeats.length; seat++) {
    const card = finalSeats[seat]
    if (card === 'monster') {
      monstersPlaying = true
      monsterSide.push(seat)
    } else if (card === 'superfan') {
      superfans.push(seat)
      monsterSide.push(seat)
    } else {
      crew.push(seat)
    }
  }

  let monsterOut = false
  let someoneButSuperfanOut = false
  for (let i = 0; i < out.length; i++) {
    if (finalSeats[out[i]!] === 'monster') monsterOut = true
    if (finalSeats[out[i]!] !== 'superfan') someoneButSuperfanOut = true
  }

  if (monsterOut) return { out: out, winners: crew, winner: 'crew' }
  if (monstersPlaying) return { out: out, winners: monsterSide, winner: 'monster' }

  // From here no player holds a Monster.
  if (out.length === 0) return { out: out, winners: crew, winner: 'crew' }
  if (someoneButSuperfanOut) {
    // L40: this also covers the Superfan going out in a tie with someone else.
    if (superfans.length > 0) return { out: out, winners: superfans, winner: 'superfan' }
    return { out: out, winners: [], winner: 'nobody' }
  }
  return { out: out, winners: crew, winner: 'crew' }
}
