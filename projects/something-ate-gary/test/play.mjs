// Whole games against the real server: 3 to 10 practice phones and a TV per room, all sizes at once.
// Phones drop out and come back, the TV is refreshed, the server is killed in the middle of a night.
// Every message to every screen is kept, and searched for anything that screen may not know.
//   pnpm play [port]
import assert from 'node:assert/strict'
import { GameServer, Phone, roomCode, sleep, Tv } from './kit.mjs'

const SIZES = [3, 4, 5, 6, 7, 8, 9, 10]
const ROLES = new Set(['monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'])
const server = new GameServer(Number(process.argv[2] ?? 8790))
let messages = 0
const say = (...words) => console.log(`${(performance.now() / 1000).toFixed(0).padStart(4)}s`, ...words)

// --- What a screen may be told before the result -----------------------------------------------

const PUBLIC = ['code', 'phase', 'phaseNo', 'startedAt', 'endsAt', 'talkMinutes', 'players', 'captain', 'mix', 'result']
const YOU = ['id', 'seat', 'dealt', 'question', 'pick', 'learned', 'vote', 'done']
/** From the plan's table: what the event's own player may know. */
const FACT = {
  'monsters-meet': (e, seat) => ({ others: e.seats.filter((s) => s !== seat) }),
  'monster-looks': ({ vat, saw }) => ({ vat, saw }),
  'superfan-sees': ({ monsters }) => ({ monsters }),
  'psychic-player': ({ target, saw }) => ({ target, saw }),
  'psychic-vats': ({ vats, saw }) => ({ vats, saw }),
  'thief-steals': ({ target, got }) => ({ target, got }),
  'tech-swaps': ({ targets }) => ({ targets }),
  'chief-swaps': ({ vat }) => ({ vat }),
  'guard-checks': ({ saw }) => ({ saw }),
}

function rolesIn(value, found = []) {
  JSON.stringify(value, (_, v) => { if (ROLES.has(v)) found.push(v); return v })
  return found
}

/** Read back everything a screen was sent since `from`, now that we know the truth. */
function checkScreen(screen, from, truth, tokens) {
  let last = null
  let gotCard = false, gotNews = false
  for (const m of screen.log.slice(from)) {
    messages++
    const text = JSON.stringify(m)
    for (const token of tokens) assert(!text.includes(token), 'a token was sent to a screen')
    if (m.type === '(opened)') { last = null; continue }
    if (!m.view) { assert.deepEqual(rolesIn(m), []); continue }
    const { you, mix, ...shared } = m.view
    // A screen that hears twice with nothing new was told that somebody just tapped.
    const same = JSON.stringify(m.view)
    assert.notEqual(same, last, `${screen.name ?? 'TV'} was sent the same view twice`)
    last = same
    if (m.view.phase === 'result' || m.view.phase === 'lobby') continue

    assert.deepEqual(Object.keys(m.view).filter((k) => k !== 'you'), PUBLIC)
    assert.equal(m.view.result, null)
    assert.deepEqual(rolesIn(shared), [], 'a card outside the counts')
    for (const p of m.view.players) assert.deepEqual(Object.keys(p), ['id', 'name', 'badge', 'connected', 'seat'])
    if (screen instanceof Tv) { assert.equal(you, undefined); continue }

    assert.deepEqual(Object.keys(you), YOU)
    if (you.seat === null) { assert.deepEqual(rolesIn(you), []); continue }
    const me = truth.seats[you.seat]
    assert.equal(me.name, screen.name)
    assert.equal(you.dealt, me.dealt)
    gotCard = true
    if (['deal', 'night'].includes(m.view.phase)) assert.equal(you.learned, null)
    else {
      const mine = truth.events.filter((e) => (e.type === 'monsters-meet' ? e.seats.includes(you.seat) : e.seat === you.seat))
      assert.deepEqual(you.learned, mine.map((e) => ({ type: e.type, ...FACT[e.type](e, you.seat) })))
      gotNews = true
    }
    if (you.vote !== null) assert.equal(you.vote, me.vote)
  }
  return { gotCard, gotNews }
}

// --- One table ---------------------------------------------------------------------------------

class Table {
  constructor(size) {
    this.size = size
    this.code = roomCode()
    this.tv = new Tv(server.url, this.code)
    this.phones = Array.from({ length: size }, (_, i) => new Phone(server.url, this.code, `Phone ${i + 1}`))
    this.everyone = [this.tv, ...this.phones]
  }
  async open() {
    // A phone can't make a room.
    const early = new Phone(server.url, this.code, 'Early').open()
    await early.until('no-room', (s) => s.log.some((m) => m.type === 'no-room'))
    early.close()
    await this.tv.open().until('the lobby', (s) => s.view)
    for (const p of this.phones) await p.open().until('a seat', (s) => s.view?.you)
    if (this.size === 10) {
      const extra = new Phone(server.url, this.code, 'Eleventh').open()
      await extra.until('a no', (s) => s.log.some((m) => m.type === 'problem' && /full/.test(m.text)))
      extra.close()
    }
  }
  get captain() { return this.phones.find((p) => p.view.captain === p.view.you.id) }
  async startRound(how) {
    this.marks = new Map(this.everyone.map((s) => [s, s.log.length]))
    this.captain.tap(how)
    await this.tv.untilPhase('deal')
  }
  async callVote() {
    await this.tv.untilPhase('talk')
    await sleep(500)
    this.captain.tap('call-vote')
    await this.tv.untilPhase('vote')
  }
  async finish(missing = []) {
    await this.tv.untilPhase('result')
    const truth = this.tv.view.result
    const cards = [...truth.seats.map((s) => s.dealt), ...truth.vats.dealt].sort()
    assert.deepEqual([...truth.seats.map((s) => s.final), ...truth.vats.final].sort(), cards, 'cards went missing')
    assert.deepEqual(this.tv.view.mix.flatMap((c) => Array(c.count).fill(c.role)).sort(), cards)
    const tokens = this.phones.map((p) => p.token)
    for (const screen of this.everyone) {
      if (!missing.includes(screen)) await screen.untilPhase('result')
      const got = checkScreen(screen, this.marks.get(screen) ?? 0, truth, tokens)
      if (screen !== this.tv && truth.seats.some((s) => s.name === screen.name)) {
        assert(got.gotCard, `${screen.name} never saw their card`)
        if (!missing.includes(screen)) assert(got.gotNews, `${screen.name} was never told about the night`)
      }
    }
    return truth
  }

  /** Round 1: everyone plays. Someone new turns up in the middle of the night. */
  async plainRound() {
    await this.startRound('start')
    await this.tv.untilPhase('night')
    if (this.size < 10) {
      const late = new Phone(server.url, this.code, 'Late')
      this.phones.push(late)
      this.everyone.push(late)
      await late.open().until('a place to wait', (s) => s.view?.you)
      assert.equal(late.view.you.seat, null)
    }
    await this.callVote()
    const truth = await this.finish()
    assert.equal(truth.seats.length, this.size)
    assert(truth.seats.every((s) => s.vote !== null))
  }

  /** Round 2: one phone leaves for good, one naps through the talk, the captain's phone blinks, the TV is refreshed. */
  async messyRound() {
    await this.startRound('next')
    const [captain, napper, quitter] = this.phones
    await this.tv.untilPhase('night')
    quitter.auto = false
    quitter.close()
    const before = this.tv.view.players.length
    this.tv.close()
    this.tv.view = null
    await sleep(300)
    await this.tv.open().until('the night again', (s) => s.view?.phase === 'night' && s.view.players.length === before)
    await this.tv.untilPhase('talk')
    napper.close()
    captain.close()
    await this.tv.until('a new captain', (s) => s.view.captain !== captain.view.you.id && !s.view.players[0].connected)
    captain.open()
    await this.tv.until('the old captain back', (s) => s.view.captain === captain.view.you.id)
    await this.callVote()
    await sleep(4000)
    napper.open()
    const truth = await this.finish([quitter])
    assert.notEqual(truth.seats.find((s) => s.name === napper.name).vote, null, 'the phone that dozed off lost its vote')
    assert.equal(truth.seats.find((s) => s.name === quitter.name).vote, null)
    quitter.auto = true
    await quitter.open().untilPhase('result')
  }

  /** Round 3, first half: some have locked in, some have not, when the plug is pulled. */
  async nightBeforeTheCrash() {
    this.phones.forEach((p, i) => { p.holds = i % 2 === 1 })
    await this.startRound('next')
    for (const p of this.phones) await p.untilPhase('night')
    for (const p of this.phones) if (p.holds) p.auto = false
    await Promise.all(this.phones.filter((p) => !p.holds).map((p) => p.until('a locked pick', (s) => s.view.you.pick)))
    this.before = this.phones.map((p) => p.view.you)
  }
  async nightAfterTheCrash() {
    for (const p of this.phones) p.view = null
    for (const p of this.phones) await p.until('its seat back', (s) => s.view?.you)
    this.phones.forEach((p, i) => {
      assert.equal(p.view.phase, 'night')
      const { dealt, question, pick, seat } = p.view.you
      assert.deepEqual({ dealt, question, pick, seat }, (({ dealt, question, pick, seat }) => ({ dealt, question, pick, seat }))(this.before[i]))
      if (p.holds) { p.auto = true; p.act() }
    })
    await this.callVote()
    const truth = await this.finish()
    this.before.forEach((you, i) => assert.equal(truth.seats[you.seat].name, this.phones[i].name))
  }

  /** The lobby again: the captain removes someone, and a second tab takes over a seat. */
  async tidyUp() {
    this.captain.tap('back-to-lobby')
    await this.tv.untilPhase('lobby')
    const last = this.phones.at(-1)
    this.captain.tap('remove', { id: last.view.you.id })
    await last.until('the bad news', (s) => s.log.some((m) => m.type === 'not-joined' && m.removed))
    const first = this.phones[0]
    const twin = new Phone(server.url, this.code, first.name)
    twin.token = first.token
    await twin.open().until('the seat', (s) => s.view?.you.id === first.view.you.id)
    await first.until('being replaced', (s) => s.log.some((m) => m.type === 'replaced'))
    first.close()
    twin.close()
    for (const s of this.everyone) s.close()
  }
}

// --- All tables --------------------------------------------------------------------------------

const giveUp = setTimeout(() => { console.error('STUCK: ten minutes is too long'); void server.kill().then(() => process.exit(1)) }, 600_000)
try {
  await server.start()
  const tables = SIZES.map((n) => new Table(n))
  const all = (what, work) => Promise.all(tables.map(work)).then(() => say(what))
  await all('rooms open, everyone seated', (t) => t.open())
  await all('round 1 played at every size, 3 to 10', (t) => t.plainRound())
  await all('round 2 played through drop-outs, a nap and a TV refresh', (t) => t.messyRound())
  await all('round 3: night has fallen, half have locked in', (t) => t.nightBeforeTheCrash())
  await server.kill()
  say('pulled the plug')
  await sleep(1000)
  await server.start()
  await all('round 3 finished after the restart, same cards, same picks', (t) => t.nightAfterTheCrash())
  await all('lobby: a player removed, a second tab took over', (t) => t.tidyUp())
  assert(messages > 1000)
  say(`${messages} messages searched, no leaks`)
} finally {
  clearTimeout(giveUp)
  await server.kill()
}
process.exit(0)
