// Photos of every screen, TV and phone, at the sizes in the plan, with real rooms played by practice phones.
// Then the longest things a phone can ever have to say, on the smallest phone. Reports any text that is cut off.
//   pnpm photos [folder] [port] [three,four,five,wide,phone,tv] [word]   the third picks some of them; the word, for "phone", only cards with it in their name
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { CARD } from '../src/game/roles.ts'
import { chrome, GameServer, Phone, roomCode, sleep } from './kit.mjs'

const folder = resolve(process.argv[2] ?? 'dist-photos')
mkdirSync(folder, { recursive: true })
const server = new GameServer(Number(process.argv[3] ?? 8789))
const TV = [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]
const PHONE = [{ width: 390, height: 844 }, { width: 320, height: 568 }]
const SHORT = ['Aunt Pat', 'Theo', 'Maggie', 'Uncle Joe']
const THREE = ['Dad', 'Grandma', 'Kit']
const FIVE = ['Grandma Jean', 'Christopher', 'Bartholomew', 'Uncle Joe', 'Maggie']
/** An old phone with the browser's bars showing. Checked only for held cards, where nothing can scroll. */
const OLD = { width: 320, height: 454 }
/** What Safari leaves of a normal iPhone with its bars showing. */
const BARS = { width: 390, height: 664 }
/** One phone on the every-seat page (scripts/solo.html). */
const SOLO = { width: 360, height: 600 }
const NIGHT = [...PHONE, BARS, SOLO, OLD]
const WIDE = ['WWWWWWWWWWWW', 'MMMMMMMMMMMM', 'Grandma Jean', 'Bartholomew', 'Mr. Whiskers', 'Al', 'WMWMWMWMWMWM', 'Maximilian M', 'Annabelle Wu', 'Christopher']
let cut = 0

/** Text that runs off the screen or out of a box that hides it. Lists that scroll are allowed to be long. */
const findCut = () => {
  const bad = []
  const seen = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) {
      let box = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      let scrolls = false
      for (let el = node.parentElement; el; el = el.parentElement) {
        const { overflowX, overflowY, position } = getComputedStyle(el)
        if (overflowY === 'auto' && el !== document.body) scrolls = true
        if (!scrolls && (overflowX === 'hidden' || el.matches('.panel')) && el !== document.body) {
          const b = el.getBoundingClientRect()
          box = { left: Math.max(box.left, b.left), top: Math.max(box.top, b.top), right: Math.min(box.right, b.right), bottom: Math.min(box.bottom, b.bottom) }
        }
        if (position === 'fixed') break // nothing outside clips it
      }
      seen.push({ r, text: node.textContent.trim(), node })
      if (r.left < box.left - 1 || r.right > box.right + 1 || (!scrolls && (r.top < box.top - 3 || r.bottom > box.bottom + 3))) { bad.push(node.textContent.trim()); break }
    }
  }
  // Pictures and tags must stay in their box too, and no two pieces of text may print over each other.
  for (const el of document.querySelectorAll('.panel .face, .panel .tag, .panel .side, .panel .badge')) {
    const a = el.getBoundingClientRect(), b = el.closest('.panel').getBoundingClientRect()
    if (a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1) bad.push(`${el.className} sticks out near "${el.closest('li, section')?.innerText.slice(0, 40)}"`)
  }
  const covered = document.querySelector('.secret')
  const shown = seen.filter(({ node }) => !covered || covered.contains(node))
  // The paused sign hangs over the picture on purpose, at a tilt. The clock and everyone's name must stay in view.
  const sign = document.querySelector('.paused-sign')
  if (sign) for (const li of document.querySelectorAll('.crew li, .clock, .mix li')) {
    const b = li.getBoundingClientRect(), s = sign.getBoundingClientRect()
    if (b.top < s.bottom - 4 && b.bottom > s.top && b.left < s.right && b.right > s.left) bad.push(`the paused sign covers ${li.innerText}`)
  }
  else if (innerWidth > 1000) shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => {
    const wide = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), tall = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
    if (a.node !== b.node && wide > 2 && tall > 8) bad.push(`"${a.text}" prints over "${b.text}"`)
  }))
  return bad
}

async function shoot(page, sizes, name) {
  for (const size of sizes) {
    await page.setViewportSize(size)
    await sleep(120)
    await page.screenshot({ path: join(folder, `${name}-${size === OLD ? 'old' : size === BARS ? 'bars' : size === SOLO ? 'solo' : size.width}.png`) })
    const bad = await page.evaluate(findCut)
    if (bad.length) { cut += bad.length; console.log(`CUT OFF in ${name} at ${size.width}:`, bad) }
  }
}

async function shootHeld(page, name, sizes = PHONE) {
  for (const size of sizes) {
    await page.setViewportSize(size)
    const bar = await page.locator('.hold').boundingBox()
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
    await page.mouse.down()
    await page.waitForSelector('.secret')
    await sleep(400) // longer than a tap, so letting go shuts it
    await shoot(page, [size], name)
    await page.mouse.up()
    await page.waitForSelector('.secret', { state: 'detached' })
  }
}

/** With the bar held: the vats and the first row of names must be in full view, or people go looking for them. */
async function answersInView(page, name) {
  for (const size of NIGHT) {
    await page.setViewportSize(size)
    const bar = await page.locator('.hold').boundingBox()
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
    await page.mouse.down()
    await page.waitForSelector('.secret')
    const hidden = await page.evaluate((names) => [...document.querySelectorAll('.vat'), ...[...document.querySelectorAll('.people .choice')].slice(0, names)].filter((el) => {
      const r = el.getBoundingClientRect(), list = document.querySelector('.choices').getBoundingClientRect()
      return r.bottom > list.bottom + 1 || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 6))
    }).map((el) => el.innerText.trim()), size === OLD ? 0 : 2)
    await sleep(400)
    await page.mouse.up()
    if (hidden.length) { cut += hidden.length; console.log(`NOT IN VIEW in ${name} at ${size.width}x${size.height}:`, hidden) }
  }
}

async function phonePage(browser, address) {
  const context = await browser.newContext({ viewport: PHONE[0], hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await page.goto(address)
  return page
}

async function table(browser, label, names) {
  const code = roomCode()
  const tv = await browser.newPage({ viewport: TV[0] })
  await tv.goto(`${server.url}/tv?room=${code}`)
  await tv.waitForSelector('.lobby')
  await shoot(tv, TV, `tv-${label}-1-lobby-empty`)

  const blank = await phonePage(browser, server.url)
  await shoot(blank, PHONE, `phone-${label}-0-code`)
  await blank.context().close()
  const captain = await phonePage(browser, `${server.url}/?room=${code}`)
  await captain.fill('#name', names[0])
  await shoot(captain, PHONE, `phone-${label}-0-name`)
  await captain.click('.go')
  await captain.waitForSelector('.crew-list')
  const others = []
  for (const name of names.slice(1, -1)) {
    const p = new Phone(server.url, code, name)
    p.auto = false
    others.push(await p.open().until('a seat', (s) => s.view?.you))
  }
  const last = await phonePage(browser, `${server.url}/?room=${code}`)
  await last.fill('#name', names.at(-1))
  await last.click('.go')
  await last.waitForSelector('.crew-list')
  await tv.waitForFunction((n) => document.querySelectorAll('.crew li').length === n, names.length)
  await shoot(tv, TV, `tv-${label}-1-lobby`)
  await shoot(captain, PHONE, `phone-${label}-1-lobby-captain`)
  await shoot(last, PHONE, `phone-${label}-1-lobby`)

  await captain.click('footer .go')
  const others_do = () => others.forEach((p) => p.act())
  const go = (page) => page.click('footer .go')
  const phase = async (name) => {
    for (const page of [tv, captain, last]) await page.waitForSelector(page === tv && name === 'result' ? '.votes' : `.${name}`, { timeout: 90_000 })
    for (const p of others) await p.untilPhase(name)
  }

  await phase('deal')
  await shoot(tv, TV, `tv-${label}-2-deal`)
  await shoot(last, PHONE, `phone-${label}-2-deal`)
  await shootHeld(last, `phone-${label}-2-deal-held`)
  others_do(); await go(captain); await go(last)

  await phase('night')
  if (label === 'wide') { others[0].close(); await tv.waitForSelector('.asleep') }
  await shoot(tv, TV, `tv-${label}-3-night`)
  await shoot(last, NIGHT, `phone-${label}-3-night`)
  await shootHeld(last, `phone-${label}-3-night-held`, NIGHT)
  await answersInView(last, `phone-${label}-3-night`)
  for (const page of [captain, last]) {
    await page.click('.vat >> nth=1')
    if (page === last) await shoot(last, PHONE, `phone-${label}-3-night-picked`)
    // Try the shapes until one answers the question, the way a person who can't read would.
    for (const taps of [['.vat >> nth=1'], ['.vat >> nth=0', '.vat >> nth=1'], ['.people .choice >> nth=0'], ['.people .choice >> nth=0', '.people .choice >> nth=1']]) {
      if (await page.locator('.locked').count()) break
      for (const b of await page.locator('.choice[aria-pressed=true]').all()) await b.click().catch(() => {})
      for (const t of taps) await page.click(t)
      await page.waitForSelector('.problem', { state: 'detached' }) // the last refusal has gone, so the next one is new
      await go(page)
      await page.waitForSelector('.locked, .problem')
      if (page === last && await page.locator('.problem').count()) await shoot(last, PHONE, `phone-${label}-3-night-wrong`)
    }
  }
  await shoot(last, PHONE, `phone-${label}-3-night-locked`)
  if (label === 'wide') await others[0].open().until('the night', (s) => s.view)
  others_do()

  await phase('talk')
  await shoot(tv, TV, `tv-${label}-4-morning`)
  await shoot(last, PHONE, `phone-${label}-5-talk`)
  await shoot(captain, PHONE, `phone-${label}-5-talk-captain`)
  await shootHeld(last, `phone-${label}-5-talk-held`)
  await captain.click('.clock-button')
  await last.waitForSelector('.paused-tag')
  await tv.waitForSelector('.paused-sign')
  await shoot(tv, TV, `tv-${label}-4-morning-paused`)
  await shoot(captain, PHONE, `phone-${label}-5-talk-paused-captain`)
  await shoot(last, PHONE, `phone-${label}-5-talk-paused`)
  await captain.click('.clock-button')
  await last.waitForSelector('.paused-tag', { state: 'detached' })
  await go(captain); await go(captain)

  await phase('vote')
  await shoot(tv, TV, `tv-${label}-6-vote`)
  await last.click('.people .choice >> nth=0')
  await shoot(last, PHONE, `phone-${label}-6-vote`)
  await go(last)
  await captain.click('.people .choice >> nth=-1')
  await go(captain)
  await shoot(last, PHONE, `phone-${label}-6-vote-locked`)
  others_do()

  await phase('result')
  await tv.waitForSelector('.votes')
  await shoot(tv, TV, `tv-${label}-7-votes`)
  await shoot(last, PHONE, `phone-${label}-7-watch`)
  await tv.waitForSelector('.out')
  await shoot(tv, TV, `tv-${label}-7-out`)
  await tv.waitForSelector('.ending')
  await shoot(tv, TV, `tv-${label}-8-ending`)
  await captain.waitForSelector('.verdict')
  await last.waitForSelector('.verdict')
  await shoot(captain, PHONE, `phone-${label}-8-ending-captain`)
  await shoot(last, PHONE, `phone-${label}-8-ending`)
  for (const p of others) p.close()
  for (const page of [tv, captain, last]) await page.close()
}

/** Every fact a phone can hold, with ten long names. The room is made up here, so nothing rare is left to luck. */
async function longest(browser) {
  const players = WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i }))
  const mix = ['monster', 'superfan', 'leaver', 'thief', 'tech', 'guard', 'dragger', 'crew'].map((role) => ({ role, count: role === 'monster' ? 3 : role === 'crew' ? 4 : 1 }))
  const facts = {
    monster: { type: 'monsters-meet', others: [0, 1] },
    'monster-alone': { type: 'monster-looks', vat: 2, saw: 'thief' },
    superfan: { type: 'superfan-sees', monsters: [0, 1, 6] },
    'superfan-alone': { type: 'superfan-sees', monsters: [] },
    psychic: { type: 'psychic-vats', vats: [0, 2], saw: ['thief', 'guard'] },
    'psychic-player': { type: 'psychic-player', target: 0, saw: 'thief' },
    pair: { type: 'pair-meets', others: [0] },
    'pair-alone': { type: 'pair-meets', others: [] },
    leaver: null,
    dragger: null,
    thief: { type: 'thief-steals', target: 0, got: 'superfan' },
    'thief-leaver': { type: 'thief-steals', target: 0, got: 'leaver' },
    'thief-dragger': { type: 'thief-steals', target: 0, got: 'dragger' },
    tech: { type: 'tech-swaps', targets: [0, 1] },
    chief: { type: 'chief-swaps', vat: 2 },
    guard: { type: 'guard-checks', saw: 'thief' },
    'guard-dragger': { type: 'guard-checks', saw: 'dragger' },
    crew: null,
  }
  const page = await phonePage(browser, 'about:blank')
  let wire
  await page.routeWebSocket(/parties/, (ws) => ws.onMessage(() => { wire = ws })) // it says hello first
  await page.goto(`${server.url}/?room=${roomCode()}`)
  while (!wire) await sleep(50)
  let phaseNo = 1
  const show = async (phase, you) => {
    const now = Date.now()
    wire.send(JSON.stringify({ type: 'phone-view', now, view: {
      code: 'WWWW', phase, phaseNo: ++phaseNo, startedAt: now, endsAt: now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p0', mix, result: null,
      you: { id: 'p9', seat: 9, dealt: null, question: null, pick: null, learned: null, vote: null, done: false, ...you },
    } }))
    await sleep(150) // the same phase twice looks alike, and a press on the old page is lost
    await page.waitForSelector(`.${phase}`)
  }
  const only = process.argv[5] ?? ''
  for (const [who, fact] of Object.entries(facts)) {
    if (!who.includes(only)) continue
    const dealt = who.split('-')[0]
    await show('deal', { dealt })
    await shootHeld(page, `phone-long-deal-${who}`, [...PHONE, OLD])
    await show('talk', { dealt, learned: fact ? [fact] : [], question: { text: '', takes: [] }, pick: null })
    await shootHeld(page, `phone-long-know-${who}`, [...PHONE, OLD])
  }
  // The longest question each card can be asked, in a box that is the same size for all of them.
  const heights = new Set()
  for (const [who, text] of [
    ['monster', 'You see the other Monsters at dawn. Play along: which two should never share a bunk? Pick two players.'],
    ['superfan', 'You hear about the Monsters at dawn. Play along: which two should never share a bunk? Pick two players.'],
    ['pair', `You hear about ${CARD.pair.name.replace('The', 'the other')} at dawn. Play along: which two should never share a bunk? Pick two players.`],
    ['guard', 'You see your card again at dawn. Play along: what is the creepiest? Pick one player, or two vats.'],
    ['leaver', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['dragger', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['crew', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['psychic', 'Pick one player, or two vats. At dawn, you see what they have.'],
    ['thief', 'Pick a player to swap cards with. At dawn, you see the card you got.'],
    ['tech', 'Pick two players to swap cards with each other. You don’t get to see the cards.'],
    ['monster-alone', 'You are the only Monster here. Pick a vat to look in. At dawn, you see its card.'],
    ['chief', 'Pick a vat to swap your card with. You don’t get to see the card you got.'],
  ]) {
    if (!who.includes(only)) continue
    await show('night', { dealt: who.split('-')[0], question: { text, takes: ['one-player'] } })
    await shootHeld(page, `phone-long-night-${who}`, NIGHT)
    heights.add((await page.locator('.peek-box').boundingBox()).height)
  }
  if (heights.size > 1) { cut++; console.log('THE QUESTION BOX CHANGES SIZE WITH THE CARD:', [...heights]) }
  await show('night', { dealt: 'crew', question: { text: 'You sleep tonight. Play along, so nobody can tell: who never read the safety manual? Pick one player.', takes: ['one-player'] }, pick: { kind: 'seats', seats: [0] }, done: true })
  await shootHeld(page, 'phone-long-night')
  await page.close()
}

/** The same for the TV: every card acts, everyone's card moves, everyone votes for one person, or half the table is thrown out. */
async function longestTv(browser) {
  const dealt = ['monster', 'monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew']
  const final = [...dealt.slice(1), dealt[0]]
  const events = [
    { type: 'monsters-meet', seats: [0, 1, 2] }, { type: 'superfan-sees', seat: 3, monsters: [0, 1, 6] },
    { type: 'psychic-vats', seat: 4, vats: [0, 2], saw: ['thief', 'guard'] }, { type: 'thief-steals', seat: 0, target: 1, got: 'superfan', gave: 'thief' },
    { type: 'tech-swaps', seat: 6, targets: [0, 1], cards: ['thief', 'guard'] }, { type: 'chief-swaps', seat: 1, vat: 2, got: 'crew', gave: 'guard' },
    { type: 'guard-checks', seat: 6, saw: 'thief' },
  ]
  const page = await browser.newPage({ viewport: TV[0] })
  let wire
  await page.routeWebSocket(/parties/, (ws) => ws.onMessage(() => { wire = ws }))
  await page.goto(`${server.url}/tv?room=${roomCode()}`)
  while (!wire) await sleep(50)
  const mix = ['monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'].map((role) => ({ role, count: role === 'crew' ? 5 : role === 'monster' ? 2 : 1 }))
  const newest = ['monster', 'superfan', 'leaver', 'thief', 'tech', 'chief', 'dragger', 'crew'].map((role) => ({ role, count: role === 'crew' ? 5 : role === 'monster' ? 2 : 1 }))
  const clones = ['monster', 'superfan', 'leaver', 'pair', 'psychic', 'thief', 'tech', 'crew'].map((role) => ({ role, count: role === 'crew' ? 4 : role === 'monster' || role === 'pair' ? 2 : 1 }))
  for (const phase of ['deal', 'night', 'talk', 'vote']) {
    const now = Date.now()
    // The talk opens with the morning, so it is shot twice.
    for (const name of [...(phase === 'talk' ? ['morning', 'morning-paused'] : []), 'all', 'paused', 'newest', 'clones']) {
      wire.send(JSON.stringify({ type: 'tv-view', now, laptop: null, view: {
        code: 'WWWW', phase, phaseNo: 5, startedAt: phase === 'talk' && !name.startsWith('morning') ? now - 60_000 : now, endsAt: now + 45_000, pausedAt: name.endsWith('paused') ? now : null, talkMinutes: 5, captain: 'p0', mix: { newest, clones }[name] ?? mix, result: null,
        players: WIDE.map((n, i) => ({ id: `p${i}`, name: n, badge: i + 1, connected: i !== 3, seat: i === 9 ? null : i })),
      } }))
      await page.waitForSelector(`.${phase}`)
      await shoot(page, TV, `tv-long-${phase}-${name}`)
    }
  }
  /** `more` changes the result: `final` cards, `takenBy` for a seat, `winner`, `why`, `events`. */
  const show = async (selector, sinceStart, vote, isOut, more = {}) => {
    const now = Date.now()
    wire.send(JSON.stringify({ type: 'tv-view', now, laptop: null, view: {
      code: 'WWWW', phase: 'result', phaseNo: 9, startedAt: now - sinceStart, endsAt: null, pausedAt: null, talkMinutes: 5, captain: 'p0', mix: [],
      players: WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i })),
      result: {
        seats: WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: (more.final ?? final)[i], moved: i % 3 ? 'swapped' : 'came-back', vote: vote(i), out: isOut(i), won: true, takenBy: more.takenBy?.(i) ?? null })),
        vats: { dealt: ['thief', 'crew', 'guard'], final: ['guard', 'crew', 'crew'], moved: ['swapped', 'stayed', 'swapped'] }, events: more.events ?? events, winner: more.winner ?? 'superfan', why: more.why ?? 'no-monster-crew-out',
      },
    } }))
    await page.waitForSelector(selector)
  }
  await show('.votes', 0, (i) => (i === 9 ? null : 9), () => false)
  await shoot(page, TV, 'tv-long-votes-one')
  await show('.votes', 0, (i) => (i < 5 ? 0 : i < 8 ? 1 : null), () => false)
  await shoot(page, TV, 'tv-long-votes-silent')
  for (const n of [0, 2, 5]) {
    await show('.out', 8000, () => null, (i) => i < n)
    await sleep(300)
    await shoot(page, TV, `tv-long-out-${n}`)
  }
  await show('.ending', 60_000, () => null, () => true)
  await shoot(page, TV, 'tv-long-ending')

  // The most that can happen in one night with eight kinds of card: the pair, and everybody who acts but the Night Guard.
  const pairMeets = { type: 'pair-meets', seats: [0, 1] }
  await show('.ending', 60_000, () => null, () => true, { events: [events[0], events[1], pairMeets, ...events.slice(2, 6)] })
  await shoot(page, TV, 'tv-long-ending-pair')

  // Somebody taken along, by whoever sits in the first seat. With the Quitter and the Safety Officer in, three others can act.
  const along = { final: ['dragger', 'leaver', 'crew', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'], takenBy: (i) => (i === 1 ? 0 : null) }
  await show('.votes', 0, (i) => (i === 0 ? 1 : i < 6 ? 0 : 7), (i) => i < 2, along)
  await shoot(page, TV, 'tv-long-votes-along')
  if (await page.locator('.votes .leader').count() !== 1) { cut++; console.log('THE VOTES MARK THE WRONG PEOPLE AS OUT') }
  for (const n of [2, 5]) {
    await show('.out', 8000, () => null, (i) => i < n, along)
    await sleep(300)
    await shoot(page, TV, `tv-long-out-${n}-along`)
    if (await page.locator('.out .along').count() !== 1) { cut++; console.log('THE AIRLOCK DOES NOT SAY WHO WENT ALONG') }
  }
  await show('.ending', 60_000, () => null, (i) => i < 2, { ...along, events: events.slice(0, 5) })
  await shoot(page, TV, 'tv-long-ending-along')
  await show('.ending', 60_000, () => null, (i) => i < 2, { ...along, final: [...along.final.slice(0, 9), 'monster'], winner: 'leaver', why: 'leaver-out', events: [pairMeets] })
  await shoot(page, TV, 'tv-long-ending-leaver')
  await page.close()
}

const browser = await chromium.launch(chrome())
try {
  await server.start()
  const parts = { three: () => table(browser, 'three', THREE), four: () => table(browser, 'four', SHORT), five: () => table(browser, 'five', FIVE), wide: () => table(browser, 'wide', WIDE), phone: () => longest(browser), tv: () => longestTv(browser) }
  await Promise.all((process.argv[4]?.split(',') ?? Object.keys(parts)).map((name) => parts[name]()))
  console.log(`Photos in ${folder}. ${cut ? `${cut} pieces of text cut off.` : 'No text cut off.'}`)
} finally {
  await browser.close()
  await server.kill()
}
process.exit(cut ? 1 : 0)
