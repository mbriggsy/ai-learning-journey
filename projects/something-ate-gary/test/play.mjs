// Whole games against the real server: 3 to 10 practice phones and a TV per room, all sizes at once.
// Phones drop out and come back, the TV is refreshed, the server is killed in the middle of a night.
// Every message to every screen is kept, and searched for anything that screen may not know.
//   pnpm play [port] [tables|machines|clicks]   "tables": only the practice phones. "machines": one or two of them, and computer
//   players in the other chairs. "clicks": only the one game in browser windows.
// GARY_CARD=copycat plays only rounds with the Copycat on the list, at every size that has one.
// To run both at once, or beside pnpm photos: pnpm build, then GARY_BUILT=1 and a port of its own for each.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { beatsFor, shapeOf } from '../src/client/beats.ts'
import { existsSync } from 'node:fs'
import { MACHINES } from '../src/bots/crew.ts'
import { MIXES } from '../src/game/mixes.ts'
import { ROLES as CARDS } from '../src/game/roles.ts'
import { chrome, GameServer, Phone, roomCode, sleep, Tv } from './kit.mjs'

const SIZES = [3, 4, 5, 6, 7, 8, 9, 10]
const ROLES = new Set(CARDS)
/** Every card a player was dealt. One that never was has not been checked for leaks. */
const inHand = new Set()
const CARD = process.env.GARY_CARD
const notYet = () => [...new Set(Object.values(MIXES).flatMap((mixes) => mixes.filter((m) => !CARD || m.cards.includes(CARD)).flatMap((m) => m.cards)))].filter((card) => !inHand.has(card))
const server = new GameServer(Number(process.argv[2] ?? 8790))
let messages = 0
/** Times a phone was asked question 1. */
let asked1 = 0, asked2 = 0
const say = (...words) => console.log(`${(performance.now() / 1000).toFixed(0).padStart(4)}s`, ...words)

// --- What a screen may be told before the result -----------------------------------------------

const PUBLIC = ['code', 'phase', 'phaseNo', 'startedAt', 'endsAt', 'pausedAt', 'talkMinutes', 'players', 'captain', 'mix', 'result', 'claims']
const YOU = ['id', 'seat', 'dealt', 'question', 'pick', 'learned', 'vote', 'done']
/** From the plan's table: what the event's own player may know. `copycat-looks` is missing on purpose: that player hears it as `copied`. */
const FACT = {
  'monsters-meet': (e, seat) => ({ others: e.seats.filter((s) => s !== seat) }),
  'monster-looks': ({ vat, saw }) => ({ vat, saw }),
  'superfan-sees': ({ monsters }) => ({ monsters }),
  'pair-meets': (e, seat) => ({ others: e.seats.filter((s) => s !== seat) }),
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

/** What the night's question tells a card about the others, by the events the board shows at the end. Words from plan 009. */
function metInWords(card, { seats, events }, me, cat) {
  const met = events.find((e) => (card === 'superfan' ? e.type === 'superfan-sees' && e.seat === me
    : e.type === { monster: 'monsters-meet', pair: 'pair-meets' }[card] && e.seats.includes(me)))
  if (!met) return null // the only Monster has a vat to pick
  const names = (met.monsters ?? met.seats).filter((s) => s !== me).map((s) => seats[s].name)
  const list = names.join(', ').replace(/, ([^,]+)$/, ' and $1'), many = names.length > 1
  const one = card === 'pair' ? 'Clone' : 'Monster', too = card === 'superfan' ? '' : ' too'
  if (!names.length) return card === 'superfan' ? 'No player was dealt a Monster.' : cat ? 'No other player was dealt a Clone.' : 'The other Clone was dealt to a vat.'
  if (cat) return `${list} started out as ${many ? `${one}s` : `a ${one}`}${too}.`
  return card === 'pair' ? `${list} was dealt the other Clone.` : `${list} ${many ? 'were dealt Monsters' : 'was dealt a Monster'}${too}.`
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
    const { you, mix, claims, ...shared } = m.view
    const machines = m.view.players.some((p) => p.bot)
    // A screen that hears twice with nothing new was told that somebody just tapped.
    const same = JSON.stringify(m.view)
    assert.notEqual(same, last, `${screen.name ?? 'TV'} was sent the same view twice`)
    last = same
    if (m.view.phase === 'result' || m.view.phase === 'lobby') continue

    assert.deepEqual(Object.keys(m.view).filter((k) => k !== 'you'), PUBLIC)
    assert.equal(m.view.result, null)
    assert.deepEqual(rolesIn(shared), [], 'a card outside the counts')
    assert(!/machine [0-9a-f]{12}/.test(text), 'a machine’s token was sent to a screen')
    if (!machines) assert.deepEqual(claims, [], 'a table of people claims nothing')
    for (const p of m.view.players) assert.deepEqual(Object.keys(p), ['id', 'name', 'badge', 'connected', 'seat', ...(p.bot ? ['bot'] : [])])
    if (screen instanceof Tv) { assert.equal(you, undefined); continue }

    assert.deepEqual(Object.keys(you).filter((k) => k !== 'copied'), YOU)
    if (you.seat === null) { assert.deepEqual(rolesIn(you), []); assert(!('copied' in you)); continue }
    const me = truth.seats[you.seat]
    assert.equal(me.name, screen.name)
    assert.equal(you.dealt, me.dealt)
    gotCard = true
    // What was copied is on one phone only, and not before question 1 is over.
    const look = truth.events.find((e) => e.type === 'copycat-looks')
    if (me.dealt === 'copycat' && !['deal', 'copy'].includes(m.view.phase)) assert.deepEqual([you.copied.seat, you.copied.card, look.seat], [look.target, look.saw, you.seat])
    else assert(!('copied' in you), `${screen.name} was told what the Copycat copied, in ${m.view.phase}`)
    if (m.view.phase === 'copy') { asked1++; assert.match(you.question.text, me.dealt === 'copycat' ? /^Pick a player to copy/ : /^Just for fun: /) }
    if (m.view.phase === 'night') {
      const { text } = you.question, card = look?.seat === you.seat ? look.saw : me.dealt
      const said = metInWords(card, truth, you.seat, m.view.mix.some((c) => c.role === 'copycat'))
      if (said) { asked2++; assert.equal(text.slice(0, said.length + 16), `${said} Fake question: `) }
      else for (const s of truth.seats) assert(!text.includes(s.name), `${screen.name} (${card}) reads a name in the night: ${text}`)
    }
    if (['deal', 'copy', 'night'].includes(m.view.phase)) assert.equal(you.learned, null)
    else {
      const mine = truth.events.filter((e) => e.type !== 'copycat-looks' && (e.seats ? e.seats.includes(you.seat) : e.seat === you.seat))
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
  /** The clock stops for everyone. All of them finish meanwhile, and nothing moves until it runs again. */
  async pauseAtNight() {
    const [, stops, starts] = this.phones // anyone may, and it needn't be the same person
    await Promise.all([stops, starts].map((p) => p.untilPhase('night')))
    stops.tap('pause')
    for (const s of this.everyone) await s.until('the pause', (x) => x.view?.pausedAt, 5000)
    await sleep(21_000) // everyone has answered, and the shortest night is over: 12 seconds, or 20 after question 1
    assert.equal(this.tv.view.phase, 'night', 'the round moved on while paused')
    assert(this.phones.every((p) => p.view.you.seat === null || p.view.you.done), 'a tap during the pause was lost')
    starts.tap('resume')
    await this.tv.untilPhase('talk', 24_000) // the night still owes the rest of its shortest time
    assert.equal(this.tv.view.pausedAt, null)
  }
  async finish(missing = []) {
    await this.tv.untilPhase('result')
    const truth = this.tv.view.result
    const cards = [...truth.seats.map((s) => s.dealt), ...truth.vats.dealt].sort()
    for (const s of truth.seats) inHand.add(s.dealt)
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
    await this.pauseAtNight()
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
    // Two phones doze off over the result. They just played, so they are dealt in anyway.
    const dozers = this.phones.slice(1, 3)
    for (const p of dozers) p.close()
    // The captain must have heard it, because the captain taps next.
    await this.captain.until('two phones asleep', (s) => dozers.every((p) => s.view.players.some((x) => x.name === p.name && !x.connected)))
    if (this.phones.length - dozers.length < 3) dozers.pop().open() // but it takes three awake to start
    await this.captain.until('three awake', (s) => s.view.players.filter((x) => x.connected).length >= 3)
    await this.startRound('next')
    for (const p of dozers) { p.view = null; await p.open().until('a card anyway', (s) => s.view?.you.dealt) }
    for (const p of this.phones) await p.untilPhase('night')
    for (const p of this.phones) if (p.holds) p.auto = false
    await Promise.all(this.phones.filter((p) => !p.holds).map((p) => p.until('a locked pick', (s) => s.view.you.pick)))
    this.before = this.phones.map((p) => p.view.you)
  }
  async nightAfterTheCrash() {
    // The old views were cleared while the server was down (see pulling the plug). Clearing them here would
    // wipe the new view of any phone that is already back, and nothing else is sent until the night ends.
    // Once, phones came back to an old server that a dead run had left on this port. If one is late again, say who and why.
    const back = performance.now()
    await Promise.all(this.phones.map(async (p) => {
      await p.until('its seat back', (s) => s.view?.you)
      if (performance.now() - back > 8000) console.log(`LATE after the crash: ${p.name} of ${this.size}.`, p.diary.slice(-30).join(' | '))
    }))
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

  /** One more, for the cards nobody has held yet. */
  async anotherRound() {
    await this.startRound('next')
    await this.callVote()
    await this.finish()
  }

  /** The lobby again: the captain removes someone, and a second tab takes over a seat. */
  async tidyUp() {
    this.captain.tap('back-to-lobby')
    for (const s of this.everyone) await s.untilPhase('lobby')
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

/** One or two people, and machines in the other chairs. */
class Mixed extends Table {
  constructor(people, players) { super(people); this.players = players }
  async open() {
    await super.open()
    this.captain.tap('fill', { to: this.players })
    this.captain.tap('fill', { to: this.players }) // a second tap of the same button
    for (const s of this.everyone) await s.until('a full table', (x) => x.view?.players.length === this.players)
  }
  get claims() { return this.tv.view.claims }
  bots() { return this.tv.view.players.filter((p) => p.bot).map((p) => p.seat) }
  /** Until the middle of the talk, with a claim from a phone and its answer. */
  async talk() {
    await this.startRound('start')
    await this.tv.untilPhase('talk', 150_000) // two questions, and a person who answers neither
    const phone = this.phones.at(-1)
    await this.tv.until('a machine to speak', (s) => s.view.claims.length > 0)
    assert(this.tv.view.startedAt + 20_000 <= Date.now(), 'somebody spoke in the morning')
    phone.tap('say', { says: [{ is: 'dealt', role: 'monster' }] })
    phone.tap('say', { says: [{ is: 'reply', seat: 0, about: 'card', fits: true, why: null }] }) // only a machine says that
    await this.tv.until('an answer', (s) => s.view.claims.some((c) => c.says.some((x) => x.is === 'reply' && x.seat === phone.view.you.seat)))
    assert.equal(this.claims.filter((c) => c.by === phone.view.you.seat).length, 1)
    this.said = this.claims
  }
  /** The plug was pulled. The same talk goes on, and nobody tells a story twice. */
  async talkOn() {
    await this.tv.until('the same talk', (s) => s.view?.phase === 'talk' && s.view.claims.length > this.said.length)
    assert.deepEqual(this.claims.slice(0, this.said.length), this.said)
    await this.tv.until('every story', (s) => this.bots().every((b) => s.view.claims.some((c) => c.by === b)), 150_000)
    for (const p of this.phones) await p.untilPhase('talk')
    await this.callVote()
    const truth = await this.finish()
    assert.equal(truth.seats.length, this.players)
    assert(truth.seats.every((s) => s.vote !== null), 'everybody voted, machines too')
    assert.equal(truth.seats.filter((s) => s.bot).length, this.players - this.size)
    for (const s of this.everyone) s.close()
  }
}

// --- One game in real browser windows, played only with taps ------------------------------------

async function clicks() {
  const browser = await chromium.launch(chrome())
  try {
    const tv = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage()
    const heard = [] // the board writes each sound to the console, whether or not the clip is there
    tv.on('console', (m) => { if (m.text().startsWith('[sound]')) heard.push(m.text().split(' ')[2]) })
    await tv.goto(`${server.url}/tv`)
    const code = await tv.locator('.code').innerText()
    // Any key lets the sound in. Then the speaker in the corner opens the faders, and M mutes.
    const says = (words) => tv.waitForSelector(`.sound-key[aria-label="Sound is ${words}"]`, { timeout: 5000 })
    await tv.locator('.sound-sign').waitFor()
    // Browsers keep a picture for 12 hours: one that was painted again must come with a new address (vite.config.ts).
    assert.match(await tv.locator('.scene .room').getAttribute('src'), /^\/art\/[0-9a-f]{10}\/scene\//)
    await tv.keyboard.press('m')
    await says('on')
    await tv.click('.sound-key')
    await tv.click('.faders .mute')
    await says('off')
    const voice = tv.getByLabel('Voice')
    await voice.fill('30') // whoever moves a fader wants to hear something
    await says('on')
    await tv.keyboard.press('Escape')
    await tv.locator('.faders').waitFor({ state: 'hidden' })
    await tv.keyboard.press('m')
    await says('off')
    await tv.reload()
    await tv.keyboard.press('m')
    await says('off') // a refresh keeps it muted
    const nextGame = await tv.context().newPage() // and so does the next game, in a new window
    await nextGame.goto(`${server.url}/tv`)
    await nextGame.keyboard.press('m')
    await nextGame.waitForSelector('.sound-key[aria-label="Sound is off"]', { timeout: 5000 })
    assert.equal(await nextGame.getByLabel('Voice', { exact: true }).inputValue(), '30')
    await nextGame.close()
    await tv.keyboard.press('m')
    await says('on')
    await tv.click('.sound-key')
    assert.equal(await voice.inputValue(), '30') // and every fader where it was
    await tv.click('.scene', { position: { x: 900, y: 700 } })
    await tv.locator('.faders').waitFor({ state: 'hidden' })
    assert.equal(new URL(tv.url()).searchParams.get('room'), code)
    assert(!(await tv.locator('.address').innerText()).includes('127.0.0.1'), 'the TV must send phones to the Wi-Fi address')

    const phones = []
    for (const name of ['Ann', 'Bo', 'Cy', 'Di']) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      const page = await context.newPage()
      page.on('pageerror', (e) => { throw e })
      // Two scan the code, two type the letters.
      if (phones.length % 2) await page.goto(`${server.url}/?room=${code}`)
      else {
        await page.goto(server.url)
        await page.fill('#code', code.toLowerCase())
        await page.tap('.go')
      }
      await page.fill('#name', phones.length === 1 ? 'ann' : name)
      await page.tap('.go')
      if (phones.length === 1) { // the name is taken, and the phone says so
        await page.waitForSelector('.problem')
        await page.fill('#name', name)
        await page.tap('.go')
      }
      await page.waitForSelector('.crew-list')
      phones.push(page)
    }
    const [captain] = phones
    const all = (phase) => Promise.all([tv, ...phones].map((p) => p.waitForSelector(`.${phase}`, { timeout: 90_000 })))
    const go = (page) => page.tap('footer .go')
    await captain.tap('.lengths button >> nth=0')
    await go(captain)

    await all('deal')
    const cards = await Promise.all(phones.map((p) => holds(p, '.card-face h2')))
    // Looking the same from across the couch: nothing on the page differs between cards while nobody holds.
    const looks = await Promise.all(phones.map((p) => p.evaluate(() => document.querySelector('.stage').outerHTML + document.querySelector('.hold').outerHTML + document.querySelector('footer').outerHTML)))
    assert.equal(new Set(looks).size, 1, 'phones with different cards look different')
    say(`dealt: ${cards.join(', ')}`) // the taps below depend on it
    await Promise.all(phones.map(go))

    await all('night')
    // A round with the Copycat on its list asks everybody twice. The first page has no vats, and stays as it is once it is locked.
    const twice = await tv.locator('.night.copy').count() > 0
    if (twice) {
      await phones[3].tap('.clock-button')
      await tv.waitForSelector('.paused-sign')
      const asked = []
      for (const [i, page] of phones.entries()) {
        asked.push(await holds(page, '.question p', '.people .choice'))
        assert.equal(await page.locator('.vat').count(), 0)
        await page.tap('.people .choice >> nth=2')
        await go(page)
        await page.waitForSelector('.go[aria-disabled=true]')
        await page.tap('.people .choice >> nth=0') // too late: the tick must not move
        assert.deepEqual(await page.locator('.choice').evaluateAll((all) => all.map((c) => c.getAttribute('aria-pressed'))), ['false', 'false', 'true'])
        assert.equal(/^Pick a player to copy/.test(asked[i]), cards[i] === 'The Copycat')
      }
      say(`question 1: ${asked[cards.findIndex((c) => c !== 'The Copycat')]}`)
      await captain.tap('.clock-button')
    } else assert(!process.env.GARY_CARD, 'the switch dealt a round without the Copycat')
    await all('night:not(.copy)')
    await phones[3].tap('.clock-button') // one pair of hands and four phones, like Briggsy: stop the clock
    await tv.waitForSelector('.paused-sign')
    for (const page of phones) {
      const question = (await holds(page, '.question p', '.vat')).split(': ').at(-1) // what comes before it can say "player" too
      const taps = /two players/.test(question) ? ['.people .choice >> nth=0', '.people .choice >> nth=1']
        : /(one|a) player/.test(question) ? ['.people .choice >> nth=2'] : /two vats/.test(question) ? ['.vat >> nth=0', '.vat >> nth=2'] : ['.vat >> nth=1']
      // Two thumbs: one holds the bar, the other ticks a vat. Then take the tick back.
      if (page === phones[0]) {
        assert.equal(await secondThumb(page, '.vat', '.vat:first-child[aria-pressed=true]'), 1, 'the question must stay up while the first thumb holds')
        await secondThumb(page, '.vat', '.vat:first-child[aria-pressed=false]')
      }
      // First a wrong answer: refused in words, nothing locked. Then the right one.
      await page.tap(/player/.test(question) ? '.vat >> nth=1' : '.people .choice >> nth=1')
      await go(page)
      await page.waitForSelector('.problem')
      for (const t of taps) await page.tap(t)
      if (page === phones[1]) assert.equal(await secondThumb(page, 'footer .go', '.locked'), 0, 'the secret jumped to the full screen')
      else await go(page)
      await page.waitForSelector('.locked')
    }
    await captain.tap('.clock-button')

    await all('talk')
    for (const [i, page] of phones.entries()) assert.equal(await holds(page, '.know-dealt b'), cards[i])
    // A phone is closed and opened again: same seat, same card. The TV is refreshed: same room, same phase.
    const context = phones[2].context()
    await phones[2].close()
    phones[2] = await context.newPage()
    await phones[2].goto(`${server.url}/?room=${code}`)
    await phones[2].waitForSelector('.talk')
    assert.equal(await holds(phones[2], '.know-dealt b'), cards[2])
    await tv.reload()
    await tv.waitForSelector('.talk')
    // Every phone's clock is a button, and stops everyone's. Not the captain's here, because it doesn't have to be.
    const clock = await phones[1].locator('.clock-button').boundingBox()
    const spot = [clock.x + clock.width - 8, clock.y + clock.height / 2]
    await phones[1].touchscreen.tap(...spot)
    await tv.waitForSelector('.paused-sign')
    await captain.waitForSelector('.clock-button[aria-label="Start the clock"]')
    const stopped = await tv.locator('.clock').innerText()
    await sleep(1500)
    assert.equal(await tv.locator('.clock').innerText(), stopped)
    await phones[1].touchscreen.tap(...spot) // the same spot: it must not have moved from under the thumb
    await tv.waitForSelector('.paused-sign', { state: 'detached' })
    await tv.click('.clock-button') // and so is the clock on the main board
    await tv.waitForSelector('.paused-sign')
    await tv.click('.clock-button')
    await tv.waitForSelector('.paused-sign', { state: 'detached' })
    await go(captain)
    await go(captain)

    await all('vote')
    // The last one ticks a name and never locks it. The phone sends it before the clock runs out.
    for (const page of phones) { await page.tap('.people .choice >> nth=0'); if (page !== phones[3]) await go(page) }
    // Nothing shows before its beat: no stamp while votes are landing, and no phone knows the end before the board tells it.
    await tv.waitForSelector('.votes', { timeout: 70_000 })
    assert.equal(await tv.locator('.votes:not(.landed) .leader, .votes:not(.landed) .stamp').count(), 0)
    const early = async () => { for (const page of phones) { await page.waitForSelector('.result'); assert.equal(await page.locator('.verdict').count(), 0) } }
    await early()
    await tv.waitForSelector('.votes.landed') // before that, nobody is said to have stayed silent
    assert(!(await tv.locator('.votes').innerText()).includes('Did not vote'))
    // A second board in the same room, only to read what happened in the night: the film's sounds depend on it.
    const board = new Tv(server.url, code)
    const { startedAt, result } = (await board.open().untilPhase('result')).view
    const { seats, events } = result
    board.close()
    await tv.waitForSelector('.film')
    await tv.click('.sound-key')
    await tv.getByLabel('Music').click({ trial: true, timeout: 5000 }) // a caption of the film once lay over it
    await tv.keyboard.press('Escape')
    await early()
    await tv.waitForSelector('.out:not(.nobody)', { timeout: 120_000 }) // everybody ticked the first name, so somebody goes
    await early()
    await sleep(startedAt + beatsFor(result).ending - 700 - Date.now()) // and right up to the winner
    await early()
    await tv.waitForSelector('.ending', { timeout: 120_000 })
    assert.equal(await tv.locator('.cards li').count(), 4)
    // Every card says in words how it ended, and whoever went out is stamped.
    assert.deepEqual(await tv.locator('.cards li').evaluateAll((all) => all.map((li) => [/Won/.test(li.innerText), /Lost/.test(li.innerText), !!li.querySelector('.stamp')])), seats.map((s) => [s.won, !s.won, s.out]))
    await captain.waitForSelector('.verdict')
    await go(captain) // one tap must not wipe the ending
    await sleep(500)
    assert.equal(await tv.locator('.ending').count(), 1)
    await go(captain)
    await all('deal')
    await sleep(600)
    // Every public moment once and in order, through a refresh, two pauses and a phone that left and came back. Nothing else.
    const said = heard.map((h) => h.replace(/^win-.*/, 'win'))
    assert(seats.some((s) => s.out))
    assert.deepEqual(said, ['join', 'join', 'join', 'join', 'deal', 'night', ...(twice ? ['pause', 'resume', 'deal'] : []), 'pause', 'resume', 'morning', 'pause', 'resume', 'pause', 'resume', 'vote', 'thud', 'thud', 'thud', 'thud',
      'film', ...events.map(shapeOf), 'morning', 'somebody-out', 'win', 'deal'])
  } finally { await browser.close() }
}

/** One person alone, by taps: fills the table, plays a round, and tells the machines something. */
async function solo() {
  const browser = await chromium.launch(chrome())
  try {
    const tv = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const bubbles = []
    tv.on('console', (m) => { if (/^\[sound\] \S+-line-/.test(m.text())) bubbles.push(m.text()) })
    await tv.goto(`${server.url}/tv`)
    const code = await tv.locator('.code').innerText()
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const phone = await context.newPage()
    phone.on('pageerror', (e) => { throw e })
    await phone.goto(`${server.url}/?room=${code}`)
    await phone.fill('#name', 'Vic')
    await phone.tap('.go')
    await phone.tap('text=Add 4 computer players')
    await phone.waitForSelector('.crew-list li >> nth=4')
    await phone.waitForSelector('text=Add a computer player') // the next button, in the same place: the same tap must not reach it
    await sleep(500)
    assert.equal(await phone.locator('.crew-list li').count(), 5, 'one tap filled the table and then added one more')
    await phone.tap('footer .go')
    await phone.waitForSelector('.deal')
    await phone.tap('footer .go')
    await phone.waitForSelector('.night', { timeout: 90_000 })
    const board = new Tv(server.url, code)
    await board.open().untilPhase('talk')
    await phone.waitForSelector('.claim-buttons')
    await phone.tap('text=Say what I was')
    await phone.waitForSelector('.claim-cards')
    await sleep(500)
    assert.equal(await phone.locator('.claim-cards').count(), 1, 'the tap that opened the cards also picked one')
    await phone.tap('.claim-cards .choice >> nth=0')
    await phone.waitForSelector('.about-to')
    const words = await phone.locator('.about-to').innerText()
    await sleep(700) // a tap this soon after the last one doesn't count
    await phone.tap('text=Say it')
    await phone.waitForSelector('.claim-buttons')
    await sleep(700)
    assert.equal(await phone.locator('.go.asked').count(), 0, 'the same tap armed the vote')
    await tv.waitForSelector(`.spoken-line:has-text("${words}")`, { timeout: 90_000 })
    assert.equal(board.view.claims.filter((c) => board.view.players.find((p) => p.seat === c.by).name === 'Vic').length, 1, 'one tap, one claim')
    await board.until('an answer', (s) => s.view.claims.some((c) => c.says.some((x) => x.is === 'reply')))
    // All four have told their story: until then one machine does all the talking, and its noise is the only one heard.
    await board.until('every story', (s) => s.view.players.filter((p) => p.bot).every((p) => s.view.claims.some((c) => c.by === p.seat)))
    await sleep(600)
    const machineLines = board.view.claims.filter((c) => board.view.players.find((p) => p.seat === c.by).bot).length
    assert.equal(bubbles.length, machineLines, 'one sound for each line of a machine, and none for a person’s')
    assert.equal(new Set(bubbles).size, bubbles.length)
    // The board writes down the clip it really took. With the clips in place, each machine is heard with its own.
    const clip = (name) => existsSync(new URL(`../public/sound/effect/${name}.mp3`, import.meta.url))
    if (clip('bubble')) {
      const silent = MACHINES.filter((m) => !clip(`bot-${m.key}`)).map((m) => m.key)
      if (silent.length) console.log('no noise of their own yet, so they pop:', silent.join(', '))
      for (const b of bubbles) {
        const [, id, name] = b.split(' '), { by } = board.view.claims[Number(id.split('-').at(-1))]
        const { bot } = board.view.players.find((p) => p.seat === by)
        assert.equal(name, silent.includes(bot) ? 'bubble' : `bot-${bot}`, 'a machine with the noise of another')
      }
    }
    await phone.tap('footer .go')
    await sleep(700)
    await phone.tap('footer .go')
    await phone.waitForSelector('.vote')
    const next = await phone.locator('.nobody-out b').innerText()
    await phone.tap(`.people .choice:has-text("${next}")`)
    await phone.tap('footer .go')
    await board.untilPhase('result')
    const { seats } = board.view.result, me = seats.findIndex((s) => s.name === 'Vic')
    assert.equal(seats[(me + 1) % 5].name, next)
    assert.equal(seats[me].vote, (me + 1) % 5)
    board.close()
  } finally { await browser.close() }
}

/** Hold the bar with one thumb and tap with the other. A browser makes no click for that, so this once did nothing at all. */
async function secondThumb(page, what, then) {
  const middle = async (sel, id) => { const b = await page.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, id } }
  const hand = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) => hand.send('Input.dispatchTouchEvent', { type, touchPoints })
  const bar = await middle('.hold', 1), other = await middle(what, 2)
  await touch('touchStart', [bar])
  await page.waitForSelector('.secret')
  await touch('touchStart', [bar, other])
  await touch('touchEnd', [other]) // only this finger lifts
  await page.waitForSelector(then, { timeout: 3000 }).catch(() => assert.fail(`a second thumb on ${what} did not lead to ${then}`))
  const stillUp = await page.locator('.secret').count()
  await sleep(400) // longer than a tap
  await touch('touchEnd', [])
  await page.waitForSelector('.secret', { state: 'detached' })
  return stillUp
}

/** Hold the bar: it must hide on release, on cancel, and when the page loses focus. Tap it: it stays, until the next tap. */
async function holds(page, what, stillThere) {
  const bar = await page.locator('.hold').boundingBox()
  const at = { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2 }
  const hidden = () => page.waitForSelector('.secret', { state: 'detached', timeout: 2000 })
  const finger = await page.context().newCDPSession(page)
  const touch = (type, touchPoints = []) => finger.send('Input.dispatchTouchEvent', { type, touchPoints })
  assert.equal(await page.locator('.secret').count(), 0)
  await touch('touchStart', [at])
  const text = await page.locator(what).first().innerText()
  await sleep(700) // long enough for a phone to think you want its menu
  // A question that covers its own answers sends people looking for them (Briggsy's first round).
  if (stillThere) assert(await page.locator(stillThere).first().evaluate((el) => {
    const r = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  }), `${stillThere} is hidden while you hold`)
  assert.equal(await page.locator('.secret').count(), 1)
  await touch('touchEnd')
  await hidden()
  await touch('touchStart', [at])
  await page.waitForSelector('.secret')
  await touch('touchCancel')
  await hidden()
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.waitForSelector('.secret')
  await sleep(400)
  await page.mouse.move(at.x, 5)
  await page.mouse.up()
  await hidden()
  for (const tap of [() => page.touchscreen.tap(at.x, at.y), () => page.mouse.click(at.x, at.y)]) {
    await tap()
    await sleep(600)
    assert.equal(await page.locator('.secret').count(), 1, 'a tap must leave it open')
    await tap()
    await hidden()
  }
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.waitForSelector('.secret')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await hidden()
  await page.mouse.up()
  return text
}

// --- All tables --------------------------------------------------------------------------------

const giveUp = setTimeout(() => { console.error('STUCK: ten minutes is too long'); void server.kill().then(() => process.exit(1)) }, 600_000)
try {
  await server.start()
  const part = process.argv[3]
  if (part === 'tables' || !part) {
    const tables = SIZES.map((n) => new Table(n))
    const all = (what, work) => Promise.all(tables.map(work)).then(() => say(what))
    await all('rooms open, everyone seated', (t) => t.open())
    await all('round 1 played at every size, 3 to 10, with a pause', (t) => t.plainRound())
    await all('round 2 played through drop-outs, a nap and a TV refresh', (t) => t.messyRound())
    await all('round 3: night has fallen, half have locked in', (t) => t.nightBeforeTheCrash())
    await server.kill()
    say('pulled the plug')
    await sleep(1000)
    for (const t of tables) for (const p of t.phones) p.view = null
    await server.start()
    await all('round 3 finished after the restart, same cards, same picks', (t) => t.nightAfterTheCrash())
    for (let more = 0; notYet().length > 0; more++) {
      assert(more < 6, `never dealt to a player: ${notYet()}`)
      const what = `another round, because nobody had held: ${notYet().join(', ')}`
      await all(what, (t) => t.anotherRound())
    }
    say(`cards players held: ${[...inHand].sort().join(', ')}`)
    await all('lobby: a player removed, a second tab took over', (t) => t.tidyUp())
  }
  if (part === 'machines' || !part) {
    const tables = [new Mixed(1, 5), new Mixed(2, 10)]
    const all = (what, work) => Promise.all(tables.map(work)).then(() => say(what))
    await all('one phone with four machines, two with eight', (t) => t.open())
    await all('the machines talk, and answer a phone', (t) => t.talk())
    await server.kill()
    say('pulled the plug in the middle of the talk')
    await sleep(1000)
    for (const t of tables) { t.tv.view = null; for (const p of t.phones) p.view = null }
    await server.start()
    await Promise.all([all('the same talk went on to the result', (t) => t.talkOn()), solo().then(() => say('one person alone with four machines, by taps'))])
  }
  if (part === 'clicks' || !part) {
    await clicks()
    say('one whole game in browser windows, by taps alone')
  }
  if (process.argv[3] !== 'clicks') {
    assert(messages > (part === 'machines' ? 60 : 1000), 'too few messages to have searched anything')
    if (CARD === 'copycat' && part !== 'machines') assert(asked1 > 100, `phones were asked question 1 only ${asked1} times`)
    say(`${messages} messages searched, no leaks. Question 1 was asked ${asked1} times, and ${asked2} times a card was told who else has it.`)
  }
} finally {
  clearTimeout(giveUp)
  await server.kill()
}
process.exit(0)
