// A second rules engine, written only from docs/rules.md, to check the real one against.
// It shares no code with src/ on purpose. If the two disagree, docs/rules.md decides which is wrong.
// "L14" and so on are line numbers in docs/rules.md, kept where the wording needed a reading.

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
    // L14: "no other Monster among the players" means as dealt; nothing has moved yet.
    for (let other = 0; other < seats.length; other++) {
      if (other !== seat && seats[other] === 'monster') return 'none'
    }
    return 'look-vat'
  }
  // The Quitter and the Safety Officer sleep (L16, L23). The Clone looks, but has nothing to choose (L17).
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

  // L31: the caller picks for anyone who ran out of time, so a wrong choice here is a mistake.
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
    // L15: with no Monsters among the players, the Superfan learns that there are none.
    if (monsters.length > 0) learned.push({ seat: seat, what: 'sees monsters ' + monsters.join(',') })
    else learned.push({ seat: seat, what: 'sees no monsters' })
  }

  // Clones. L17: "were dealt a Clone" goes by the deal. Nothing has moved yet at this point anyway.
  for (let seat = 0; seat < dealt.length; seat++) {
    if (dealt[seat] !== 'pair') continue
    const others: number[] = []
    for (let other = 0; other < dealt.length; other++) {
      if (other !== seat && dealt[other] === 'pair') others.push(other)
    }
    if (others.length > 0) learned.push({ seat: seat, what: 'sees pair ' + others.join(',') })
    else learned.push({ seat: seat, what: 'sees no pair' })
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
      // L18: two different vats.
      if (first === second) wrong(seat)
      learned.push({ seat: seat, what: 'sees vat ' + first + ' = ' + inVats[first] })
      learned.push({ seat: seat, what: 'sees vat ' + second + ' = ' + inVats[second] })
    } else {
      wrong(seat)
    }
  }

  // Brain Thief. L29: "their card" (L19) is whatever they hold by then.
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

  // Chief. L29: "their own card" (L21) is whatever they hold by then.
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
): {
  out: number[]
  taken: { seat: number; by: number }[]
  winners: number[]
  winner: 'crew' | 'monster' | 'superfan' | 'leaver' | 'nobody'
} {
  // Keep only the votes that count. L34: a vote for yourself doesn't, and a player may fail to vote.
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
  // L36: "more than one vote" is read as more than one vote that counts.
  const order: number[] = []
  if (most > 1) {
    for (let seat = 0; seat < counts.length; seat++) {
      if (counts[seat] === most) order.push(seat)
    }
  }

  // The Safety Officers, by the card held at the end (L37), in the order they go out (L38).
  // L37's "it happens again" is read with L38's order: a player taken along joins the back of the line,
  // so everyone out by the votes has their turn first. The list grows while this loop runs.
  const taken: { seat: number; by: number }[] = []
  for (let i = 0; i < order.length; i++) {
    const officer = order[i]!
    if (finalSeats[officer] !== 'dragger') continue
    const target = counted[officer] as number | null
    if (target === null) continue
    // L38: somebody already going out isn't taken along.
    if (order.includes(target)) continue
    order.push(target)
    taken.push({ seat: target, by: officer })
  }

  const out: number[] = []
  for (let seat = 0; seat < finalSeats.length; seat++) {
    if (order.includes(seat)) out.push(seat)
  }

  // L42: from here on, only the card held at the end matters.
  let monsterPlaying = false
  let superfanPlaying = false
  for (let seat = 0; seat < finalSeats.length; seat++) {
    if (finalSeats[seat] === 'monster') monsterPlaying = true
    if (finalSeats[seat] === 'superfan') superfanPlaying = true
  }

  // L39: "went out" means by the votes or taken along.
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
    // L46.
    crewWin = true
  } else if (monsterPlaying) {
    // L48 and L49: the monster side wins, Superfans too, unless a Quitter went out.
    if (!quitterOut) {
      monstersWin = true
      superfansWin = true
    }
  } else if (someoneButSuperfanOut) {
    // L53: a Quitter counts as "anybody else". It doesn't matter whether a Superfan went out too.
    // "The Superfan wins" is read as every player who holds one.
    if (superfanPlaying) superfansWin = true
  } else {
    // L51 and L52: nobody went out, or only Superfans did.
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
      // L44: each Quitter wins by going out themselves. Another Quitter going out doesn't help them.
      if (out.includes(seat)) winners.push(seat)
    } else {
      if (crewWin) winners.push(seat)
    }
  }

  // L55. "The crew when they win" is read as the crew's side winning by L46, L51 or L52,
  // even if no player holds a crew card and so nobody is on that side.
  let winner: 'crew' | 'monster' | 'superfan' | 'leaver' | 'nobody' = 'nobody'
  if (crewWin) winner = 'crew'
  else if (monstersWin) winner = 'monster'
  else if (superfansWin) winner = 'superfan'
  else if (quitterOut) winner = 'leaver'

  return { out: out, taken: taken, winners: winners, winner: winner }
}
