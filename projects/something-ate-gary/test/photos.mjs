// Photos of every screen, TV and phone, at the sizes in the plan, with real rooms played by practice phones.
// Then the longest things a phone can ever have to say, on the smallest phone. Reports any text that is cut off.
//   pnpm photos [folder] [port] [three,four,five,wide,phone,peeks,states,tv,sizes,cat,cattv] [word]   the third picks some of them; the word, for "phone", only cards with it in their name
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
/** The biggest phones with their bars showing: taller than an ordinary one, and shorter than the same phone without them. */
const BIG = [{ width: 430, height: 739 }, { width: 440, height: 763 }]
/** An iPhone SE with its bars showing. */
const SE = { width: 375, height: 553 }
const NIGHT = [...PHONE, BARS, SOLO, OLD, ...BIG]
const HAND = [...PHONE, BARS, SOLO, ...BIG]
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
        if (!scrolls && (overflowX === 'hidden' || el.matches('.panel, .note-paper')) && el !== document.body) {
          const r = el.getBoundingClientRect()
          // A painted screen has a frame, and the note has torn edges. Words belong inside them, and inside any border.
          const frame = (el.matches('.wall-screen') ? 1.1 : el.matches('.note-paper') ? 0.7 : 0) * parseFloat(getComputedStyle(document.documentElement).fontSize)
          const left = r.left + el.clientLeft, top = r.top + el.clientTop
          const b = { left: left + frame, top: top + frame, right: left + el.clientWidth - frame, bottom: top + el.clientHeight - frame }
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
  // What the room needs to read must be on top: no person, lamp or stamp in front of it.
  if (document.querySelector('.tv')) for (const el of document.querySelectorAll('.qr svg, .code, .address, .clock, .crew .badge b, .crew .name, .mix li strong, .votes .count, .votes .badge b, .votes li > .player .name, .out li .name, .out li strong, .out .counts, .out .side, .out .along, .win h1, .cards .name, .cards .badge b, .cards .face, .vat-row .face')) {
    const b = el.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    if (!top || !(el.contains(top) || top.contains(el)) || top.matches('.tv')) if (!sign) bad.push(`"${el.className?.baseVal ?? el.className} ${el.textContent.slice(0, 20)}" is behind ${top?.className || top?.tagName}`)
  }
  return bad
}

/** Pictures and letters are in. A photo of a half-loaded page proves nothing. */
const ready = (page) => page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.images].every((i) => i.complete && i.naturalWidth)
  // Helmets have landed and votes have settled. What moves for ever, and whoever is drifting off, may go on.
  && document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity || a.effect.target.matches('.drifter')))

async function shoot(page, sizes, name) {
  for (const size of sizes) {
    await page.setViewportSize(size)
    await ready(page)
    await sleep(120)
    await page.screenshot({ path: join(folder, `${name}-${size === OLD ? 'old' : size === BARS ? 'bars' : size === SOLO ? 'solo' : size === SE || BIG.includes(size) ? `${size.width}x${size.height}` : size.width}.png`) })
    const bad = await page.evaluate(findCut)
    if (bad.length) { cut += bad.length; console.log(`CUT OFF in ${name} at ${size.width}:`, bad) }
  }
}

/** Gives back how high the question's box was at each size, while it was held open. */
async function shootHeld(page, name, sizes = PHONE) {
  const box = new Map()
  for (const size of sizes) {
    await page.setViewportSize(size)
    const bar = await page.locator('.hold').boundingBox()
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
    await page.mouse.down()
    await page.waitForSelector('.secret')
    await sleep(400) // longer than a tap, so letting go shuts it
    await shoot(page, [size], name)
    if (await page.locator('.peek-box').count()) box.set(`${size.width}x${size.height}`, (await page.locator('.peek-box').boundingBox()).height)
    await page.mouse.up()
    await page.waitForSelector('.secret', { state: 'detached' })
  }
  return box
}

/** With the bar held: the vats and the first names must be in full view, or people go looking for them. */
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
    }).map((el) => el.innerText.trim()), size === OLD ? 0 : size.height < 660 ? 2 : 4)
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
  await shoot(blank, HAND, `phone-${label}-0-code`)
  await blank.context().close()
  const captain = await phonePage(browser, `${server.url}/?room=${code}`)
  await captain.fill('#name', names[0])
  await shoot(captain, HAND, `phone-${label}-0-name`)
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
    if (name !== 'night') for (const p of others) await p.untilPhase(name)
  }

  await phase('deal')
  await shoot(tv, TV, `tv-${label}-2-deal`)
  await shoot(last, PHONE, `phone-${label}-2-deal`)
  await shootHeld(last, `phone-${label}-2-deal-held`)
  others_do(); await go(captain); await go(last)

  await phase('night')
  if (await tv.locator('.night.copy').count()) { // the Copycat is on this round's list: question 1 first
    others_do()
    for (const page of [captain, last]) { await page.click('.people .choice >> nth=0'); await go(page) }
    await shoot(tv, [TV[0]], `tv-${label}-3-copy`)
    await shoot(last, [PHONE[0]], `phone-${label}-3-copy-locked`)
    for (const page of [tv, captain, last]) await page.waitForSelector('.night:not(.copy)', { timeout: 40_000 })
  }
  for (const p of others) await p.untilPhase('night')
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
  await shoot(last, HAND, `phone-${label}-5-talk`)
  await shoot(captain, PHONE, `phone-${label}-5-talk-captain`)
  await shootHeld(last, `phone-${label}-5-talk-held`, HAND)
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
  await shoot(last, HAND, `phone-${label}-6-vote`)
  await shootHeld(last, `phone-${label}-6-vote-held`, HAND)
  await go(last)
  await captain.click('.people .choice >> nth=-1')
  await go(captain)
  await shoot(last, PHONE, `phone-${label}-6-vote-locked`)
  others_do()

  await phase('result')
  await tv.waitForSelector('.votes.landed')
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
  const show = async (phase, you, pausedAt = null) => {
    const now = pausedAt ?? Date.now()
    wire.send(JSON.stringify({ type: 'phone-view', now, view: {
      code: 'WWWW', phase, phaseNo: ++phaseNo, startedAt: now, endsAt: now + 45_000, pausedAt, talkMinutes: 5, players, captain: 'p0', mix, result: null,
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
    // The vote has a headline the talk drops on a short phone, so the note has less room there.
    for (const phase of ['talk', 'vote']) {
      await show(phase, { dealt, learned: fact ? [fact] : [], question: { text: '', takes: [] }, pick: null })
      await shootHeld(page, `phone-long-know-${phase}-${who}`, [...PHONE, OLD, ...BIG])
    }
  }
  // With the bar shut, the page must be the same, letter for letter, whatever the player was dealt, asked or learned.
  const stopped = Date.now()
  for (const [phase, done] of [['deal', false], ['night', false], ['night', true], ['talk', false], ['vote', false], ['vote', true]]) {
    const pages = new Map()
    for (const [i, [who, fact]] of Object.entries(facts).entries()) {
      const dealt = who.split('-')[0]
      const takes = who === 'chief' || who === 'monster-alone' ? 'one-vat' : who === 'tech' ? 'two-players' : 'one-player'
      const question = { text: `A question only for ${who}.`, takes: [takes] }
      // Once it is locked, every card has answered something else.
      const pick = !done ? null : takes === 'one-vat' ? { kind: 'vats', vats: [i % 3] } : { kind: 'seats', seats: takes === 'two-players' ? [0, 1] : [i % 9] }
      await show(phase, { dealt, question, done, pick, vote: done && phase === 'vote' ? i % 9 : null, learned: phase === 'talk' || phase === 'vote' ? (fact ? [fact] : []) : null }, stopped)
      const page_ = await page.locator('.phone').evaluate((el) => el.outerHTML)
      pages.set(page_, [...(pages.get(page_) ?? []), who])
    }
    if (pages.size !== 1) { cut++; console.log(`A SHUT PHONE GIVES THE CARD AWAY in ${phase}${done ? ', locked' : ''}:`, [...pages.values()]) }
  }
  // The longest question each card can be asked, in a box that is the same size for all of them.
  const heights = new Map()
  for (const [who, text] of [
    ['monster', 'You see the other Monsters at dawn. Play along: which two should never share a bunk? Pick two players.'],
    ['superfan', 'You hear about the Monsters at dawn. Play along: which two should never share a bunk? Pick two players.'],
    ['pair', `You hear about ${CARD.pair.name.replace('The', 'the other')} at dawn. Play along: which two should never share a bunk? Pick two players.`],
    ['leaver', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['dragger', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['guard', 'You see your card again at dawn. Play along: what is the creepiest? Pick one player, or two vats.'],
    ['crew', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['psychic', 'Pick one player, or two vats. At dawn, you see what they have.'],
    ['thief', 'Pick a player to swap cards with. At dawn, you see the card you got.'],
    ['tech', 'Pick two players to swap cards with each other. You don’t get to see the cards.'],
    ['monster-alone', 'You are the only Monster here. Pick a vat to look in. At dawn, you see its card.'],
    ['chief', 'Pick a vat to swap your card with. You don’t get to see the card you got.'],
  ]) {
    if (!who.includes(only)) continue
    await show('night', { dealt: who.split('-')[0], question: { text, takes: ['one-player'] } })
    for (const [size, high] of await shootHeld(page, `phone-long-night-${who}`, NIGHT)) heights.set(size, new Set([...(heights.get(size) ?? []), high]))
  }
  for (const [size, high] of heights) if (high.size > 1) { cut++; console.log(`THE QUESTION BOX CHANGES SIZE WITH THE CARD at ${size}:`, [...high]) }
  await show('night', { dealt: 'crew', question: { text: 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.', takes: ['two-players'] }, pick: { kind: 'seats', seats: [0, 1] }, done: true })
  await shootHeld(page, 'phone-long-night', [...NIGHT, SE])
  await page.close()
}

/** Made-up rooms on a wire this script holds. `cut` drops it, for good or until the page comes back. */
async function wired(page, address) {
  const held = { wire: null, refuse: false }
  await page.routeWebSocket(/parties/, (ws) => { if (held.refuse) ws.close(); else ws.onMessage(() => { held.wire = ws }) }) // it says hello first
  await page.goto(address)
  while (!held.wire) await sleep(50)
  return { send: (m) => held.wire.send(JSON.stringify(m)), cut: (forGood) => { held.refuse = forGood; const w = held.wire; held.wire = { send() {} }; w.close() } }
}
/** Waits between tries pass 40 times faster, so "gave up" takes seconds. */
const hurry = (page) => page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (f, ms, ...a) => wait(f, ms > 300 ? ms / 40 : ms, ...a) })

/** A peek must not ask the laptop for a picture, even after the browser has cleaned up: the name of the file is the card. */
async function peeks(browser) {
  const page = await phonePage(browser, 'about:blank')
  const asked = []
  page.on('request', (r) => asked.push(new URL(r.url()).pathname))
  const wire = await wired(page, `${server.url}/?room=${roomCode()}`)
  await page.waitForLoadState('networkidle')
  const players = THREE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i }))
  for (const [i, phase] of ['deal', 'night', 'talk', 'vote'].entries()) {
    const now = Date.now()
    wire.send({ type: 'phone-view', now, view: {
      code: 'WWWW', phase, phaseNo: i + 2, startedAt: now, endsAt: now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [{ role: 'guard', count: 1 }, { role: 'crew', count: 5 }], result: null,
      you: { id: 'p0', seat: 0, dealt: 'guard', question: { text: 'Pick one player.', takes: ['one-player'] }, pick: null, learned: i > 1 ? [{ type: 'guard-checks', saw: 'thief' }] : null, vote: null, done: false },
    } })
    await page.waitForSelector(`.${phase}`)
    await sleep(300)
    await page.evaluate(async () => { for (let k = 0; k < 5; k++) { globalThis.gc(); await new Promise((r) => setTimeout(r, 100)) } })
    asked.length = 0
    const bar = await page.locator('.hold').boundingBox()
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
    await page.mouse.down()
    await page.waitForSelector('.secret')
    await sleep(500) // longer than a tap, so letting go shuts it
    await page.mouse.up()
    if (asked.length) { cut++; console.log(`A PEEK ASKS THE LAPTOP FOR THE CARD in ${phase}:`, asked) }
  }
  await page.context().close()

  // The main board holds on to its pictures too, or a slow moment opens a screen on a bare wall.
  const tv = await browser.newPage({ viewport: TV[1] })
  tv.on('request', (r) => asked.push(new URL(r.url()).pathname))
  const board = await wired(tv, `${server.url}/tv?room=${roomCode()}`)
  await tv.waitForLoadState('networkidle')
  await tv.evaluate(async () => { for (let k = 0; k < 5; k++) { globalThis.gc(); await new Promise((r) => setTimeout(r, 100)) } })
  asked.length = 0
  const seats = players.map((p, i) => ({ ...p, dealt: 'crew', final: 'monster', moved: 'swapped', vote: (i + 1) % 3, out: i === 0, won: false, takenBy: null }))
  const result = (winner) => ({ seats, vats: { dealt: ['monster', 'crew', 'crew'], final: ['crew', 'crew', 'crew'], moved: ['swapped', 'stayed', 'stayed'] }, events: [], winner, why: 'monster-out' })
  for (const [i, [phase, at, end]] of [['lobby', 0], ['deal', 0], ['night', 0], ['talk', 0], ['talk', 60_000], ['vote', 0], ['result', 1_000, 'crew'], ['result', 8_000, 'crew'], ['result', 60_000, 'crew'], ['result', 60_000, 'monster'], ['result', 60_000, 'superfan'], ['result', 60_000, 'leaver'], ['result', 60_000, 'nobody']].entries()) {
    const now = Date.now()
    board.send({ type: 'tv-view', now, laptop: null, view: { code: 'WWWW', phase, phaseNo: i + 2, startedAt: now - at, endsAt: phase === 'lobby' || phase === 'result' ? null : now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [{ role: 'guard', count: 1 }, { role: 'crew', count: 5 }], result: end ? result(end) : null } })
    await tv.waitForSelector(phase === 'result' ? (at < 2_000 ? '.votes' : at < 9_000 ? '.out' : `.won-by-${end}`) : `.${phase}`)
    await sleep(150)
  }
  const again = asked.filter((path) => path.startsWith('/art/'))
  if (again.length) { cut++; console.log('THE MAIN BOARD FETCHES ITS PICTURES AGAIN:', again) }
  await tv.close()
}

/** What a phone and the TV say when there is no round to show: sitting one out, dropped, given up, taken over. */
async function states(browser) {
  const players = WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i === 9 ? null : i }))
  const room = (phase, now) => ({ code: 'WWWW', phase, phaseNo: 3, startedAt: now - 60_000, endsAt: now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p0', mix: [{ role: 'monster', count: 2 }, { role: 'crew', count: 11 }], result: null })
  for (const end of ['waiting', 'moved', 'lost']) {
    const page = await phonePage(browser, 'about:blank')
    if (end === 'lost') await hurry(page)
    const wire = await wired(page, `${server.url}/?room=${roomCode()}`)
    const now = Date.now()
    wire.send({ type: 'phone-view', now, view: { ...room('night', now), you: { id: 'p9', seat: null, dealt: null, question: null, pick: null, learned: null, vote: null, done: false } } })
    await page.waitForSelector('.waiting, .night')
    if (end === 'waiting') {
      await shoot(page, HAND, 'phone-state-waiting')
      wire.cut(false)
      await page.waitForSelector('.banner')
      await shoot(page, HAND, 'phone-state-finding')
    } else {
      if (end === 'moved') wire.send({ type: 'replaced' }); else wire.cut(true)
      await page.waitForSelector('text=/Your seat moved|Station lost/', { timeout: 60_000 })
      await shoot(page, HAND, `phone-state-${end}`)
    }
    await page.context().close()
  }
  const tv = await browser.newPage({ viewport: TV[0] })
  await hurry(tv)
  const wire = await wired(tv, `${server.url}/tv?room=${roomCode()}`)
  await shoot(tv, TV, 'tv-state-first')
  const now = Date.now()
  wire.send({ type: 'tv-view', now, laptop: null, view: { ...room('talk', now) } })
  await tv.waitForSelector('.talk')
  wire.cut(true)
  await tv.waitForSelector('.banner')
  await shoot(tv, TV, 'tv-state-finding')
  await tv.waitForSelector('.lost button', { timeout: 60_000 })
  await shoot(tv, TV, 'tv-state-lost')
  await tv.close()
}

/** The main board at every table size and with every number of kinds of card: real names, a made-up round. */
async function sizes(browser) {
  const names = ['Dad', 'Grandma', 'Kit', 'Uncle Joe', 'Maggie', 'Theo', 'Aunt Pat', 'Christopher', 'Al', 'Bartholomew']
  const roles = ['monster', 'thief', 'crew', 'superfan', 'psychic', 'tech', 'chief', 'guard']
  const page = await browser.newPage({ viewport: TV[0] })
  const wire = await wired(page, `${server.url}/tv?room=${roomCode()}`)
  let phaseNo = 1
  const send = (phase, n, kinds, more = {}) => {
    const now = Date.now()
    wire.send({ type: 'tv-view', now, laptop: null, view: {
      code: 'WWWW', phase, phaseNo: ++phaseNo, startedAt: now - (more.at ?? 0), endsAt: phase === 'result' ? null : now + (more.left ?? 45_000), pausedAt: null, talkMinutes: 5, captain: 'p0', result: more.result ?? null,
      mix: roles.slice(0, kinds).map((role) => ({ role, count: role === 'crew' || role === 'monster' ? 2 : 1 })), players: names.slice(0, n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: !more.asleep, seat: i })),
    } })
  }
  for (const kinds of [3, 4, 5, 6, 7, 8]) {
    const n = Math.min(10, kinds + 2)
    send('deal', n, kinds)
    await page.waitForFunction((k) => document.querySelectorAll('.deal .mix li').length === k, kinds)
    await shoot(page, TV, `tv-size-deal-${kinds}`)
    send('talk', n, kinds, { at: 60_000 })
    await page.waitForFunction((k) => document.querySelectorAll('.talk .mix li').length === k, kinds)
    await shoot(page, TV, `tv-size-talk-${kinds}`)
  }
  send('talk', 6, 6, { at: 60_000, left: 9_900 })
  await page.waitForSelector('.wake')
  await shoot(page, TV, 'tv-size-talk-wake')
  for (const n of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const dealt = names.slice(0, n).map((_, i) => (i ? roles[i % 8] : 'superfan'))
    const final = dealt.map((_, i) => (i < 2 ? dealt[1 - i] : dealt[i]))
    const result = {
      seats: names.slice(0, n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: final[i], moved: i < 2 ? 'swapped' : 'stayed', vote: i === 1 ? 0 : 1, out: i === 1, won: true, takenBy: null })),
      vats: { dealt: ['crew', 'chief', 'crew'], final: ['crew', 'chief', 'crew'], moved: ['stayed', 'stayed', 'stayed'] },
      events: [{ type: 'monster-looks', seat: 0, vat: 1, saw: 'chief' }, { type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'thief' }], winner: ['crew', 'monster', 'nobody', 'superfan'][n % 4], why: 'monster-out',
    }
    send('result', n, 3, { at: 1_100 + (n - 1) * 700, result })
    await page.waitForFunction((k) => document.querySelectorAll('.votes.landed li').length === k, n)
    await shoot(page, TV, `tv-size-votes-${n}`)
    send('result', n, 3, { at: 60_000, result })
    await page.waitForFunction((k) => document.querySelectorAll('.ending .cards li').length === k, n)
    await shoot(page, TV, `tv-size-ending-${n}`)
    // Everyone reads the story while their phones lock. And the crew won without a Monster: nobody is outside the window.
    if (n < 10) continue
    send('result', n, 3, { at: 60_000, asleep: true, result: { ...result, winner: 'crew', why: 'no-monster-nobody-out' } })
    await page.waitForSelector('.won-by-crew')
    await shoot(page, TV, 'tv-size-ending-asleep')
  }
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
  /** `more` changes the result: `final` cards, `takenBy` for a seat, `winner`, `why`, `events`, and `n` seats instead of ten. */
  const show = async (selector, sinceStart, vote, isOut, more = {}) => {
    const now = Date.now()
    wire.send(JSON.stringify({ type: 'tv-view', now, laptop: null, view: {
      code: 'WWWW', phase: 'result', phaseNo: 9, startedAt: now - sinceStart, endsAt: null, pausedAt: null, talkMinutes: 5, captain: 'p0', mix: [],
      players: WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i })),
      result: {
        seats: WIDE.slice(0, more.n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: (more.final ?? final)[i], moved: i % 3 ? 'swapped' : 'came-back', vote: vote(i), out: isOut(i), won: true, takenBy: more.takenBy?.(i) ?? null })),
        vats: { dealt: ['thief', 'crew', 'guard'], final: ['guard', 'crew', 'crew'], moved: ['swapped', 'stayed', 'swapped'] }, events: more.events ?? events, winner: more.winner ?? 'superfan', why: more.why ?? 'no-monster-crew-out',
      },
    } }))
    await page.waitForSelector(selector)
  }
  await show('.votes.landed', 7_500, (i) => (i === 9 ? null : 9), () => false) // the tenth vote lands at 7.3 seconds
  await shoot(page, TV, 'tv-long-votes-one')
  await show('.votes.landed', 7_500, (i) => (i < 5 ? 0 : i < 8 ? 1 : null), () => false)
  await shoot(page, TV, 'tv-long-votes-silent')
  // Small tables name the voters. Two long names at once, on two people.
  for (const n of [3, 4, 5]) {
    await show('.votes.landed', 1_000 + n * 700, (i) => [1, 0, 1, 0, 3][i], () => true, { n })
    await page.waitForFunction((k) => document.querySelectorAll('.votes.landed li').length === k, n)
    await shoot(page, TV, `tv-long-votes-of-${n}`)
  }
  for (const n of [0, 1, 2, 3, 4, 5]) {
    await show('.out', 11_000, () => null, (i) => i < n, { final: Array(10).fill('dragger') }) // the longest name of a card
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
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
  await show('.votes.landed', 8_100, (i) => (i === 0 ? 1 : i < 6 ? 0 : 7), (i) => i < 2, along) // the tenth vote lands at 7.3 seconds
  await shoot(page, TV, 'tv-long-votes-along')
  if (await page.locator('.votes .leader').count() !== 1 || await page.locator('.votes .stamp').count() !== 1) { cut++; console.log('THE VOTES MARK THE WRONG PEOPLE AS OUT') }
  for (const n of [2, 3, 4, 5]) {
    await show('.out', 11_000, () => null, (i) => i < n, along)
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-long-out-${n}-along`)
    if (await page.locator('.out .along').count() !== 1) { cut++; console.log('THE AIRLOCK DOES NOT SAY WHO WENT ALONG') }
  }
  await show('.ending', 60_000, () => null, (i) => i < 2, { ...along, events: events.slice(0, 5) })
  await shoot(page, TV, 'tv-long-ending-along')
  await show('.ending', 60_000, () => null, (i) => i < 2, { ...along, final: [...along.final.slice(0, 9), 'monster'], winner: 'leaver', why: 'leaver-out', events: [pairMeets] })
  await shoot(page, TV, 'tv-long-ending-leaver')
  await page.close()
}

// --- A round with the Copycat on its list (plan 007) ---
/** Thirteen cards for ten players, with the longest names among them. */
const CAT_MIX = ['monster', 'superfan', 'leaver', 'copycat', 'thief', 'tech', 'guard', 'dragger', 'crew'].map((role) => ({ role, count: role === 'monster' || role === 'crew' ? 3 : 1 }))
const OTHERS = Object.keys(CARD).filter((role) => role !== 'copycat')

/** The few sentences that only the pages write. */
async function says(page, where, words) {
  const text = (await page.locator(where).first().innerText()).replace(/\s+/g, ' ')
  if (!text.includes(words)) { cut++; console.log(`"${words}" IS MISSING from ${where}:`, text) }
}

async function copycatPhone(browser) {
  const players = WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i }))
  const page = await phonePage(browser, 'about:blank')
  const wire = await wired(page, `${server.url}/?room=${roomCode()}`)
  let phaseNo = 1
  const show = async (phase, you, { at = Date.now(), pausedAt = null, result = null, captain = 'p0' } = {}) => {
    wire.send({ type: 'phone-view', now: at, view: {
      code: 'WWWW', phase, phaseNo: ++phaseNo, startedAt: at - (result ? 60_000 : 0), endsAt: result ? null : at + 45_000, pausedAt, talkMinutes: 5, players, captain, mix: CAT_MIX, result,
      you: { id: 'p9', seat: 9, dealt: null, question: null, pick: null, learned: null, vote: null, done: false, ...you },
    } })
    await sleep(150)
    await page.waitForSelector(phase === 'copy' ? '.night.copy' : phase === 'night' ? '.night:not(.copy)' : `.${phase}`)
  }
  const copied = (card, byStation = true) => ({ seat: 0, card, byStation })
  await show('deal', { dealt: 'copycat' })
  await shootHeld(page, 'phone-cat-deal-held', [...PHONE, OLD])

  // Question 1: open, ticked, locked. The box is as high for every card, and stays when the answer is in.
  const mine = { text: 'Pick a player to copy. You see their card next: keep a straight face. The others are asked who never refills the coffee.', takes: ['one-player'] }
  const theirs = { text: 'Just for fun: who never refills the coffee? Pick one player. The main board tells at the end.', takes: ['one-player'] }
  const sameBox = async (name, asks) => {
    const heights = new Map()
    for (const [who, phase, you] of asks) {
      await show(phase, you)
      for (const [size, high] of await shootHeld(page, `phone-cat-${name}-${who}`, NIGHT)) heights.set(size, new Set([...(heights.get(size) ?? []), high]))
    }
    for (const [size, high] of heights) if (high.size > 1) { cut++; console.log(`THE BOX OF ${name} CHANGES SIZE WITH THE CARD at ${size}:`, [...high]) }
  }
  await sameBox('copy-held', [['copycat', 'copy', { dealt: 'copycat', question: mine }], ['dragger', 'copy', { dealt: 'dragger', question: theirs }],
    ['locked', 'copy', { dealt: 'copycat', question: mine, done: true, pick: { kind: 'seats', seats: [1] } }]])
  await show('copy', { dealt: 'copycat', question: mine })
  await answersInView(page, 'phone-cat-copy')
  await shoot(page, NIGHT, 'phone-cat-copy')
  await page.click('.people .choice >> nth=1')
  await shoot(page, NIGHT, 'phone-cat-copy-ticked')
  const look = () => page.evaluate(() => [document.querySelector('.stage').innerHTML, document.querySelector('h1').textContent, getComputedStyle(document.querySelector('.go'), '::before').filter, getComputedStyle(document.querySelector('.go')).color].join('\n'))
  const ticked = await look()
  await show('copy', { dealt: 'copycat', question: mine, done: true, pick: { kind: 'seats', seats: [1] } })
  await shoot(page, NIGHT, 'phone-cat-copy-locked')
  if (await look() !== ticked) { cut++; console.log('A LOCKED QUESTION 1 LOOKS DIFFERENT FROM A TICKED ONE') }
  await page.click('.people .choice >> nth=3')
  if (await look() !== ticked) { cut++; console.log('A TAP CHANGES A LOCKED QUESTION 1') }

  // Question 2: the Copycat reads what it counts as, in the same box as everybody else.
  const nap = 'Play along: which two should never share a bunk? Pick two players.'
  await sameBox('night-held', [
    ['copied-dragger', 'night', { dealt: 'copycat', copied: copied('dragger'), question: { text: `You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.`, takes: ['two-players'] } }],
    ['copied-thief', 'night', { dealt: 'copycat', copied: copied('thief'), question: { text: 'Pick a player to swap cards with. At dawn, you see the card you got.', takes: ['one-player'] } }],
    ['copied-pair', 'night', { dealt: 'copycat', copied: copied('pair'), question: { text: `You hear about the other Clone at dawn. ${nap}`, takes: ['two-players'] } }],
    ['dragger', 'night', { dealt: 'dragger', question: { text: `You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.`, takes: ['two-players'] } }],
  ])
  await shoot(page, NIGHT, 'phone-cat-night')

  // Everything the Copycat can have learned, then whoever finds or takes its card. The first is the fullest there is.
  const know = {
    'thief-superfan': ['copycat', { type: 'thief-steals', target: 1, got: 'superfan' }, copied('thief')],
    'thief-leaver': ['copycat', { type: 'thief-steals', target: 1, got: 'leaver' }, copied('thief')],
    chief: ['copycat', { type: 'chief-swaps', vat: 2 }, copied('chief')],
    tech: ['copycat', { type: 'tech-swaps', targets: [0, 1] }, copied('tech')],
    psychic: ['copycat', { type: 'psychic-vats', vats: [0, 2], saw: ['thief', 'dragger'] }, copied('psychic')],
    monster: ['copycat', { type: 'monsters-meet', others: [0, 1, 6] }, copied('monster')],
    superfan: ['copycat', { type: 'superfan-sees', monsters: [0, 1, 6] }, copied('superfan')],
    'superfan-alone': ['copycat', { type: 'superfan-sees', monsters: [] }, copied('superfan')],
    pair: ['copycat', { type: 'pair-meets', others: [0] }, copied('pair')],
    'guard-kept': ['copycat', { type: 'guard-checks', saw: 'copycat' }, copied('guard')],
    'guard-dragger': ['copycat', { type: 'guard-checks', saw: 'dragger' }, copied('guard')],
    leaver: ['copycat', null, copied('leaver')],
    dragger: ['copycat', null, copied('dragger')],
    'found-by-guard': ['guard', { type: 'guard-checks', saw: 'copycat' }],
    'taken-by-thief': ['thief', { type: 'thief-steals', target: 1, got: 'copycat' }],
    'real-superfan': ['superfan', { type: 'superfan-sees', monsters: [0, 1, 6] }],
    'real-thief': ['thief', { type: 'thief-steals', target: 1, got: 'superfan' }],
  }
  const only = process.argv[5] ?? ''
  for (const [who, [dealt, fact, copy]] of Object.entries(know)) {
    if (!who.includes(only)) continue
    for (const phase of ['talk', 'vote']) {
      await show(phase, { dealt, learned: fact ? [fact] : [], question: { text: '', takes: [] }, ...(copy ? { copied: copy } : {}) })
      await shootHeld(page, `phone-cat-know-${phase}-${who}`, [...PHONE, OLD, ...BIG])
      if (who !== 'dragger' && who !== 'guard-kept') continue
      await page.click('.hold')
      await says(page, '.know', who === 'dragger' ? 'you count as The Safety Officer, on the Crew side' : 'You are The Copycat Crew side You count as The Night Guard.')
    }
  }

  // With the bar shut, every phone is the same, letter for letter: the Copycat's, whatever it copied, and everybody else's.
  const stopped = Date.now()
  for (const [phase, done] of [['deal', false], ['copy', false], ['copy', true], ['night', false], ['night', true], ['talk', false], ['vote', false], ['vote', true]]) {
    const pages = new Map()
    const later = phase !== 'deal' && phase !== 'copy'
    for (const [i, [dealt, as]] of [...OTHERS.map((card) => [card]), ...OTHERS.map((card) => ['copycat', card])].entries()) {
      const question = phase === 'copy' ? (dealt === 'copycat' ? mine : theirs) : { text: `A question only for ${dealt} ${as}.`, takes: ['one-player'] }
      // In question 1 the tick stays in view, so it is the same answer on every phone here. It is no secret: it is theirs.
      const pick = done ? { kind: 'seats', seats: [phase === 'copy' ? 2 : i % 9] } : null
      await show(phase, { dealt, question, done, pick, vote: done && phase === 'vote' ? i % 9 : null, learned: phase === 'talk' || phase === 'vote' ? [] : null, ...(as && later ? { copied: copied(as) } : {}) }, { at: stopped, pausedAt: stopped })
      const html = await page.locator('.phone').evaluate((el) => el.outerHTML)
      pages.set(html, [...(pages.get(html) ?? []), `${dealt} ${as ?? ''}`])
    }
    if (pages.size !== 1) { cut++; console.log(`A SHUT PHONE GIVES THE CARD AWAY in ${phase}${done ? ', locked' : ''}, with the Copycat on the list:`, [...pages.values()]) }
  }

  // The warning about the Copycat is on the page before anybody scrolls.
  for (const captain of ['p0', 'p9']) {
    await show('talk', { dealt: 'crew', learned: [] }, { captain })
    for (const size of [...HAND, OLD, SE]) {
      await shoot(page, [size], `phone-cat-talk${captain === 'p9' ? '-captain' : ''}`)
      const seen = await page.evaluate(() => {
        const p = [...document.querySelectorAll('.talk-body p')].find((el) => /goes first/.test(el.textContent)).getBoundingClientRect(), box = document.querySelector('.talk-body').getBoundingClientRect()
        return p.top >= box.top - 1 && p.bottom <= box.bottom - 8
      })
      if (!seen) { cut++; console.log(`THE WARNING ABOUT THE COPYCAT IS BELOW THE FOLD at ${size.width}x${size.height}`) }
    }
  }

  // The end, for whoever was dealt the card and kept it, and for whoever got it.
  for (const [who, dealt, final, moved, as] of [['kept', 'copycat', 'copycat', 'stayed', 'dragger'], ['got', 'dragger', 'copycat', 'swapped', 'monster'], ['lost', 'copycat', 'superfan', 'swapped', 'thief'], ['from-a-vat', 'chief', 'copycat', 'swapped', null]]) {
    const seats = WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: i === 9 ? dealt : 'crew', final: i === 9 ? final : 'crew', moved, vote: null, out: i === 9, won: i !== 9, takenBy: null }))
    for (const captain of ['p0', 'p9']) {
      await show('result', { dealt, learned: [] }, { captain, result: { seats, vats: { dealt: ['crew', 'crew', 'crew'], final: ['crew', 'crew', 'crew'], moved: ['stayed', 'stayed', 'stayed'] }, events: [], winner: 'crew', why: 'monster-out', copied: as, joke: { about: 'coffee', most: null } } })
      await page.waitForSelector('.then-now')
      const picture = await page.locator('.room-art').getAttribute('src') // won and lost go by what the card counts as
      if (picture !== `/art/scene/end-${as === 'monster' ? 'monster-lost' : who === 'lost' ? 'monster-lost' : 'nobody'}.webp`) { cut++; console.log(`THE WRONG PICTURE AT THE END for ${who}:`, picture) }
      await shoot(page, [...HAND, SE], `phone-cat-ending-${who}${captain === 'p9' ? '-captain' : ''}`)
    }
  }
  await page.close()
}

async function copycatTv(browser) {
  const page = await browser.newPage({ viewport: TV[0] })
  const wire = await wired(page, `${server.url}/tv?room=${roomCode()}`)
  let phaseNo = 1
  const send = (phase, { at = 0, paused = false, n = 10, result = null, names = WIDE, mix = CAT_MIX } = {}) => {
    const now = Date.now()
    wire.send({ type: 'tv-view', now, laptop: null, view: { code: 'WWWW', phase, phaseNo: ++phaseNo, startedAt: now - at, endsAt: result ? null : now + 45_000, pausedAt: paused ? now : null, talkMinutes: 5, captain: 'p0', mix, result,
      players: names.slice(0, n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i })) } })
  }
  for (const [name, phase, more] of [['deal', 'deal'], ['copy', 'copy'], ['copy-paused', 'copy', { paused: true }], ['night', 'night'], ['morning', 'talk'], ['talk', 'talk', { at: 60_000 }], ['vote', 'vote']]) {
    send(phase, more)
    await page.waitForSelector(phase === 'copy' ? '.night.copy' : phase === 'night' ? '.night:not(.copy)' : `.${phase}`)
    await sleep(200)
    await shoot(page, TV, `tv-cat-${name}`)
    const sign = { copy: 'The Copycat is on the list. Tap the bar', night: 'Question 2. Everyone picks again.', talk: 'The Copycat may be one more Monster.', vote: 'No Monster among you? Then throw out nobody' }[name]
    if (sign) await says(page, '.sign', sign)
  }
  const result = (n, as, names, more = {}) => {
    const dealt = ['copycat', as, 'monster', 'monster', 'superfan', 'thief', 'tech', 'psychic', 'guard', 'crew'].slice(0, n)
    const final = more.final ?? dealt
    return {
      seats: names.slice(0, n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: final[i], moved: final[i] === dealt[i] ? 'stayed' : 'swapped', vote: null, out: i < (more.out ?? 1), won: i !== 2, takenBy: more.takenBy?.(i) ?? null })),
      vats: { dealt: ['crew', 'crew', 'crew'], final: ['crew', 'crew', 'crew'], moved: ['stayed', 'stayed', 'stayed'] },
      events: more.events ?? [{ type: 'copycat-looks', seat: 0, target: 1, saw: as }], winner: more.winner ?? 'crew', why: more.why ?? 'monster-out', copied: as, joke: more.joke ?? { about: 'coffee', most: { seat: n - 1, votes: 2 } }, ...(more.result ?? {}),
    }
  }
  // The airlock: a Copycat on its own, and among up to five, with somebody taken along.
  for (const n of [1, 2, 3, 4, 5]) for (const as of ['dragger', 'thief']) {
    send('result', { at: 14_000, result: result(10, as, WIDE, { out: n, takenBy: (i) => (i === 1 ? 0 : null) }) })
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-cat-out-${n}-${as}`)
    if (await page.locator('.out .counts').count() !== 1) { cut++; console.log('THE AIRLOCK DOES NOT SAY WHAT THE COPYCAT COUNTS AS') }
  }
  // The fullest night there is: ten long names, and everybody who can act does.
  const fullest = [
    { type: 'copycat-looks', seat: 0, target: 1, saw: 'tech' }, { type: 'tech-swaps', seat: 0, targets: [1, 9], cards: ['tech', 'dragger'] }, { type: 'monsters-meet', seats: [2, 3] }, { type: 'superfan-sees', seat: 4, monsters: [2, 3] },
    { type: 'thief-steals', seat: 5, target: 0, got: 'copycat', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [2, 3], cards: ['monster', 'monster'] }, { type: 'chief-swaps', seat: 7, vat: 2, got: 'crew', gave: 'chief' }, { type: 'guard-checks', seat: 8, saw: 'guard' },
  ]
  for (const [name, at] of [['full', { events: fullest, final: ['thief', 'crew', 'monster', 'monster', 'superfan', 'copycat', 'tech', 'psychic', 'guard', 'tech'] }], ['kept', {}], ['quitters', { winner: 'superfan', why: 'no-monster-crew-out', out: 2 }]]) {
    send('result', { at: 60_000, result: result(10, name === 'full' ? 'tech' : name === 'quitters' ? 'leaver' : 'dragger', WIDE, at) })
    await page.waitForSelector('.ending')
    await sleep(200)
    await shoot(page, TV, `tv-cat-ending-${name}`)
  }
  // Every card on the paper, at both sizes a card has, with ordinary names.
  for (const n of [4, 5, 10]) for (const as of OTHERS) {
    const moved = n === 5
    const final = moved ? [as, 'copycat', 'monster', 'monster', 'superfan'] : undefined
    send('result', { at: 60_000, n, names: [...FIVE, ...FIVE], result: result(n, as, [...FIVE, ...FIVE], { final }) })
    await page.waitForFunction(([k, src]) => document.querySelectorAll('.ending .cards li').length === k && document.querySelector('.paper')?.src.includes(src), [n, `/${as}.`])
    await shoot(page, [TV[0]], `tv-cat-paper-${n}-${as}`)
  }
  await page.close()
}

const browser = await chromium.launch({ ...chrome(), args: ['--js-flags=--expose-gc'] })
try {
  await server.start()
  const parts = { three: () => table(browser, 'three', THREE), four: () => table(browser, 'four', SHORT), five: () => table(browser, 'five', FIVE), wide: () => table(browser, 'wide', WIDE), phone: () => longest(browser), peeks: () => peeks(browser), states: () => states(browser), tv: () => longestTv(browser), sizes: () => sizes(browser), cat: () => copycatPhone(browser), cattv: () => copycatTv(browser) }
  await Promise.all((process.argv[4]?.split(',') ?? Object.keys(parts)).map((name) => parts[name]()))
  console.log(`Photos in ${folder}. ${cut ? `${cut} pieces of text cut off.` : 'No text cut off.'}`)
} finally {
  await browser.close()
  await server.kill()
}
process.exit(cut ? 1 : 0)
