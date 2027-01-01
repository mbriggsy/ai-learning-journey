// Photos of every screen, TV and phone, at the sizes in the plan, with real rooms played by practice phones.
// Then the longest things a phone can ever have to say, on the smallest phone. Reports any text that is cut off.
//   pnpm photos [folder] [port] [three,four,five,wide,phone,about,peeks,states,tv,sizes,film,machines,cat,cattv] [word]   the third picks some of them; the word, for "phone", only cards with it in their name; for "film", ten, seven, five, three, cat or still
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { MACHINES } from '../src/bots/crew.ts'
import { beatsFor, shapeOf } from '../src/client/beats.ts'
import { filmOf } from '../src/client/film.ts'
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
/** Ten real names, the longest first, and ten short ones. */
const LONG = ['Grandma Jean', 'Mr. Whiskers', 'Bartholomew', 'Christopher', 'Uncle Joe', 'Maggie', 'Theo', 'Kit', 'Al', 'Dad']
const SHORTEST = ['Toner', 'Peggy', 'Theo', 'Ann', 'Cy', 'Vic', 'Dad', 'Kit', 'Al', 'Bo']
let cut = 0

/** Text that runs off the screen or out of a box that hides it. A list that scrolls may be longer than the screen, but what is in it must still fit its own box: a button in the lobby cut its second line in half, and this said nothing. */
const findCut = () => {
  const bad = []
  const seen = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) {
      let box = { left: 0, top: -Infinity, right: innerWidth, bottom: Infinity }
      let scrolls = false
      for (let el = node.parentElement; el; el = el.parentElement) {
        const { overflowX, overflowY, position } = getComputedStyle(el)
        if (overflowY === 'auto' && el !== document.body) scrolls = true
        if (!scrolls && (overflowX === 'hidden' || el.matches('button, .panel, .note-paper, .cap, .plate, .band, .says p, .last-word') || (el.matches('.place, .wall li') && !node.parentElement.closest('.stamp, .tag, .tape'))) && el !== document.body) {
          const r = el.getBoundingClientRect()
          // A painted screen has a frame, and the note has torn edges. Words belong inside them, and inside any border.
          const frame = (el.matches('.wall-screen') ? 1.1 : el.matches('.note-paper') ? 0.7 : 0) * parseFloat(getComputedStyle(document.documentElement).fontSize)
          const left = r.left + el.clientLeft, top = r.top + el.clientTop
          const b = { left: left + frame, top: top + frame, right: left + el.clientWidth - frame, bottom: top + el.clientHeight - frame }
          box = { left: Math.max(box.left, b.left), top: Math.max(box.top, b.top), right: Math.min(box.right, b.right), bottom: Math.min(box.bottom, b.bottom) }
        }
        if (position === 'fixed' || el.matches('.last-word')) break // nothing outside clips it
      }
      if (!scrolls) box = { ...box, top: Math.max(box.top, 0), bottom: Math.min(box.bottom, innerHeight) }
      seen.push({ r, text: node.textContent.trim(), node })
      if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 3 || r.bottom > box.bottom + 3) { bad.push(node.textContent.trim()); break }
    }
  }
  // Pictures and tags must stay in their box too, and no two pieces of text may print over each other.
  for (const el of document.querySelectorAll('.panel .face, .panel .tag, .panel .side, .panel .badge')) {
    const a = el.getBoundingClientRect(), b = el.closest('.panel').getBoundingClientRect()
    if (a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1) bad.push(`${el.className} sticks out near "${el.closest('li, section')?.innerText.slice(0, 40)}"`)
  }
  // The words of a spoken line stay in their bubble, and a machine's face stays off the line above it.
  for (const el of document.querySelectorAll('.spoken-line .spoken-who > *, .spoken-line > p')) {
    const a = el.getBoundingClientRect(), b = el.closest('.spoken-line').getBoundingClientRect()
    if (a.width && (a.left < b.left || a.right > b.right + 1 || a.top < b.top || a.bottom > b.bottom + 1)) bad.push(`outside its bubble: "${el.textContent.slice(0, 40)}"`)
  }
  const talks = document.querySelector('.spoken-face')?.getBoundingClientRect(), above = document.querySelector('.spoken-line.small')?.getBoundingClientRect()
  if (talks && above && talks.top < above.bottom) bad.push('the face of whoever talks covers the line above')
  if (talks) for (const el of document.querySelectorAll('.spoken-line:not(.small) .spoken-who, .spoken-line:not(.small) > p')) if (el.getBoundingClientRect().left < talks.right - 1) bad.push(`the face covers "${el.textContent.slice(0, 40)}"`)
  const covered = document.querySelector('.secret')
  // In the film, a label waits unseen for its card to land. And "Last night" is one painting in two words.
  const unseen = (el) => el && (getComputedStyle(el).opacity === '0' || el.matches('.last-night') || unseen(el.parentElement))
  const shown = seen.filter(({ node }) => (!covered || covered.contains(node)) && !unseen(node.parentElement))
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
  if (document.querySelector('.tv')) for (const el of document.querySelectorAll('.qr svg, .code, .address, .clock, .crew .badge b, .crew .name, .mix li strong, .votes .count, .votes .badge b, .votes li > .player .name, .out li .name, .out li strong, .out .counts, .out .side, .out .along, .win h1, .cards .name, .cards .badge b, .cards .face, .vat-row .face, .film .cap p, .film .says p, .film .plate .name, .film .plate .badge b, .film .shelf .name, .film .shelf .badge b, .film .raised .front, .wall .front, .wall .player .name, .wall .badge b')) {
    const b = el.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    if (el.matches('.face') && top?.matches('.went .stamp')) continue // "Thrown out" lies across it on purpose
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
    // The size of the letters too: small ones on some cards only would tell a neighbor as much as a bigger box.
    const looks = await page.evaluate(() => {
      const q = document.querySelector('.question p'), b = document.querySelector('.peek-box')
      return q && `${b ? `${b.getBoundingClientRect().height} high` : 'whole'}, letters ${getComputedStyle(q).fontSize}`
    })
    if (looks) box.set(`${size.width}x${size.height}`, looks)
    // A second picture on the note once told the neighbor that this player had looked at their card: the Night Guard.
    const pictures = await page.locator('.know .face, .know .side').count()
    if (await page.locator('.know').count() && pictures !== 1) { cut++; console.log(`THE NOTE HAS ${pictures} PICTURES in ${name}`) }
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
  await last.waitForSelector('.clock-button[aria-label="Start the clock"]')
  await tv.waitForSelector('.paused-sign')
  await shoot(tv, TV, `tv-${label}-4-morning-paused`)
  await shoot(captain, PHONE, `phone-${label}-5-talk-paused-captain`)
  await shoot(last, PHONE, `phone-${label}-5-talk-paused`)
  await captain.click('.clock-button')
  await last.waitForSelector('.clock-button[aria-label="Stop the clock"]')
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
  // Only the film may have opened with a screen that says nobody goes. Then there is no airlock to wait for.
  await tv.waitForSelector('.out:not(.nobody), .ending', { timeout: 90_000 })
  if (await tv.locator('.out').count()) await shoot(tv, TV, `tv-${label}-7-out`)
  await tv.waitForSelector('.ending', { timeout: 90_000 })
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
  const show = async (phase, you, pausedAt = null, names = WIDE, cards = mix) => {
    const now = pausedAt ?? Date.now()
    wire.send(JSON.stringify({ type: 'phone-view', now, view: {
      code: 'WWWW', claims: [], phase, phaseNo: ++phaseNo, startedAt: now, endsAt: now + 45_000, pausedAt, talkMinutes: 5, players: players.map((p, i) => ({ ...p, name: names[i] })), captain: 'p0', mix: cards, result: null,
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
  // A table of short names keeps its big letters, and one of long or wide names gets smaller ones: on every phone.
  const bunk = 'which two should never share a bunk? Pick two players.'
  const heights = new Map()
  for (const [who, text] of [
    ['monster', `${WIDE[0]} and ${WIDE[1]} started out as Monsters too. Fake question: ${bunk}`],
    ['monster-one', `${WIDE[0]} was dealt a Monster too. Fake question: ${bunk}`],
    ['superfan', `${WIDE[0]}, ${WIDE[1]} and ${WIDE[6]} started out as Monsters. Fake question: ${bunk}`],
    ['superfan-none', `No player was dealt a Monster. Fake question: ${bunk}`],
    ['pair', `${WIDE[0]} and ${WIDE[1]} started out as Clones too. Fake question: ${bunk}`],
    ['pair-none', `The other Clone was dealt to a vat. Fake question: ${bunk}`],
    ['leaver', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['dragger', 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.'],
    ['guard', 'You see your card again at dawn. Fake question: what is the creepiest? Pick one player, or two vats.'],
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
  for (const [size, high] of heights) if (high.size > 1) { cut++; console.log(`THE QUESTION BOX OR ITS LETTERS CHANGE SIZE WITH THE CARD at ${size}:`, [...high]) }
  for (const [table, names] of [['long', LONG], ['short', SHORTEST]]) {
    const looks = new Map()
    for (const [who, text] of [
      ['superfan', `${names[0]}, ${names[1]} and ${names[2]} started out as Monsters. Fake question: ${bunk}`],
      ['monster', `${names[0]} and ${names[1]} were dealt Monsters too. Fake question: ${bunk}`],
      ['crew', `You sleep tonight. Play along, so nobody can tell: ${bunk}`],
    ]) {
      if (!who.includes(only)) continue
      await show('night', { dealt: who, question: { text, takes: ['two-players'] } }, null, names)
      for (const [size, look] of await shootHeld(page, `phone-${table}-names-${who}`, NIGHT)) looks.set(size, new Set([...(looks.get(size) ?? []), look]))
    }
    for (const [size, look] of looks) if (look.size > 1) { cut++; console.log(`THE LETTERS CHANGE SIZE WITH THE CARD at a table of ${table} names, ${size}:`, [...look]) }
  }
  // No Superfan on the list, so two names at the most, and these two are the most that keep the full size.
  if ('monster'.includes(only)) {
    await show('night', { dealt: 'monster', question: { text: `Savannah and Nathan started out as Monsters too. Fake question: ${bunk}`, takes: ['two-players'] } }, null,
      ['Savannah', 'Nathan', ...SHORTEST.slice(2)], mix.filter((c) => c.role !== 'superfan'))
    await shootHeld(page, 'phone-two-names', [...NIGHT, { width: 344, height: 770 }])
  }
  // The same question once it is locked, with the answer under it.
  await show('night', { dealt: 'superfan', question: { text: `${WIDE[0]}, ${WIDE[1]} and ${WIDE[6]} started out as Monsters. Fake question: ${bunk}`, takes: ['two-players'] }, pick: { kind: 'seats', seats: [0, 1] }, done: true })
  await shootHeld(page, 'phone-long-night-locked', [...NIGHT, SE])
  await show('night', { dealt: 'crew', question: { text: 'You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.', takes: ['two-players'] }, pick: { kind: 'seats', seats: [0, 1] }, done: true })
  await shootHeld(page, 'phone-long-night', [...NIGHT, SE])
  await page.close()
}

/** What every card says to whoever taps it in the talk, on every phone: all of it in view, and a tap anywhere puts it back. */
async function about(browser) {
  const page = await phonePage(browser, 'about:blank')
  const wire = await wired(page, `${server.url}/?room=${roomCode()}`)
  const now = Date.now(), roles = Object.keys(CARD)
  const players = SHORTEST.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i }))
  const show = (phaseNo, dealt) => wire.send({ type: 'phone-view', now, view: {
    code: 'WWWW', claims: [], phase: 'talk', phaseNo, startedAt: now, endsAt: now + 300_000, pausedAt: now, talkMinutes: 5, players, captain: 'p0', result: null, // or the clock changes the page
    mix: roles.map((role) => ({ role, count: role === 'monster' || role === 'pair' ? 2 : 1 })),
    you: { id: 'p9', seat: 9, dealt, question: null, pick: null, learned: [], vote: null, done: false },
  } })
  show(1, 'crew')
  await page.waitForSelector('.talk .mix')
  const fits = () => page.locator('.about-card').evaluate((el) => {
    const r = el.getBoundingClientRect()
    return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
  })
  for (const size of [...HAND, OLD, SE, { width: 568, height: 232 }]) {
    await page.setViewportSize(size)
    show(1, 'crew') // a wire that stays silent counts as cut
    for (const [i, role] of roles.entries()) {
      await page.tap(`.mix li:nth-child(${i + 1}) button`)
      await page.waitForSelector('.about.open')
      await sleep(260)
      if (await page.locator('.about h2').innerText() !== CARD[role].name) { cut++; console.log(`THE WRONG CARD ANSWERS for ${role}`) }
      if (!await fits()) { cut++; console.log(`THE CARD ${role} DOES NOT FIT at ${size.width}x${size.height}`) }
      // Held sideways, the page behind scrolls, and the photo check would call that cut.
      if (size.height > 300 && ['copycat', 'pair', 'crew', 'monster'].includes(role)) await shoot(page, [size], `phone-about-${role}`)
      // On the monitor itself, beside it, and with a key. Not before a double tap would be over.
      if (size !== HAND[0] || i % 3 === 2) await page.keyboard.press('Escape')
      else { await sleep(200); await page.touchscreen.tap(size.width / 2, i % 3 ? size.height / 2 : 8) }
      await page.waitForSelector('.about:not(.open)', { state: 'attached', timeout: 3000 })
    }
  }
  // Two quick taps: on a card they open it, and on the open card they only shut it, whatever lies under the finger.
  await page.setViewportSize(HAND[0])
  await sleep(400)
  const twice = async (spot) => { const r = await page.locator(spot).first().boundingBox(); for (let i = 0; i < 2; i++) { await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await sleep(90) } }
  for (const under of ['.hold', '.clock-button']) {
    await twice('.mix-card')
    if (!await page.locator('.about.open').count()) { cut++; console.log('A DOUBLE TAP ON A CARD SHUTS IT AGAIN') }
    await sleep(500)
    await twice(under)
    await sleep(100)
    if (await page.locator('.about.open, .secret').count()) { cut++; console.log(`A DOUBLE TAP GOES THROUGH THE CARD to ${under}`) }
    await sleep(400)
  }
  const sent = wire.said.filter((m) => /"type":"(pause|resume|claim|call-vote)"/.test(m))
  if (sent.length) { cut++; console.log('A TAP ON THE CARD REACHED THE GAME:', sent) }
  // It goes by the public list alone: the same page for every card that this phone may have been dealt.
  const pages = new Set()
  for (const [i, dealt] of roles.entries()) {
    show(i + 2, dealt)
    await sleep(120)
    await page.tap('.mix li:nth-child(4) button')
    await page.waitForSelector('.about.open')
    await sleep(260)
    pages.add(await page.locator('.phone').evaluate((el) => el.outerHTML))
  }
  if (pages.size !== 1) { cut++; console.log(`THE ANSWER CHANGES WITH THIS PHONE'S OWN CARD: ${pages.size} pages`) }
  await page.close()
}

/** Made-up rooms on a wire this script holds. `cut` drops it, for good or until the page comes back. */
async function wired(page, address) {
  const held = { wire: null, refuse: false }, said = []
  await page.routeWebSocket(/parties/, (ws) => { if (held.refuse) ws.close(); else ws.onMessage((m) => { held.wire = ws; said.push(String(m)) }) }) // it says hello first
  await page.goto(address)
  while (!held.wire) await sleep(50)
  return { said, send: (m) => held.wire.send(JSON.stringify(m)), cut: (forGood) => { held.refuse = forGood; const w = held.wire; held.wire = { send() {} }; w.close() } }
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
      code: 'WWWW', claims: [], phase, phaseNo: i + 2, startedAt: now, endsAt: now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [{ role: 'guard', count: 1 }, { role: 'crew', count: 5 }], result: null,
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
  const result = (winner, why = 'monster-out') => ({ seats, vats: { dealt: ['monster', 'crew', 'crew'], final: ['crew', 'crew', 'crew'], moved: ['swapped', 'stayed', 'stayed'] }, events: [], winner, why })
  const { film, out, ending } = beatsFor(result('crew'))
  // Every scene of a full night, so that every room, pose and helmet the film needs has to be there already.
  const full = NIGHTS.filter((n) => n.name.startsWith('ten')).map(resultOf)
  for (const [i, [phase, at, end]] of [['lobby', 0], ['deal', 0], ['night', 0], ['talk', 0], ['talk', 60_000], ['vote', 0], ['result', 1_000, 'crew'], ['result', film + 1_000, 'crew'], ['result', out + 1_000, 'crew'], ...['crew', 'monster', 'superfan', 'leaver', 'nobody'].map((winner) => ['result', ending + 1_000, winner])].entries()) {
    const now = Date.now()
    board.send({ type: 'tv-view', now, laptop: null, view: { code: 'WWWW', claims: [], phase, phaseNo: i + 2, startedAt: now - at, endsAt: phase === 'lobby' || phase === 'result' ? null : now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [{ role: 'guard', count: 1 }, { role: 'crew', count: 5 }], result: end ? result(end) : null } })
    await tv.waitForSelector(phase === 'result' ? (at < film ? '.votes' : at < out ? '.film' : at < ending ? '.out' : `.won-by-${end}`) : `.${phase}`)
    await sleep(150)
  }
  for (const [i, { scenes, result: r }] of full.entries()) for (const s of scenes) {
    const now = Date.now()
    board.send({ type: 'tv-view', now, laptop: null, view: { code: 'WWWW', claims: [], phase: 'result', phaseNo: 100 + i * 20 + s.no, startedAt: now - beatsFor(r).film - s.at - 1_000, endsAt: null, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [], result: r } })
    await tv.waitForSelector(s.no === 0 && !r.seats.some((x) => x.out) ? '.nobody' : `.film[data-scene="${s.no}"]`)
    await sleep(100)
  }
  for (const [i, bot] of CREW.entries()) {
    board.send({ type: 'tv-view', now: Date.now(), laptop: null, view: { ...withMachines('talk', ['Vic'], 10, [[i + 1, dealt('crew')]]), phaseNo: 300 + i } })
    await tv.waitForSelector(`.spoken-face[src$="/bot/${bot}.webp"]`)
    await sleep(100)
  }
  // The crew can win without a Monster going out, and then nobody is outside the window: a room of its own.
  board.send({ type: 'tv-view', now: Date.now(), laptop: null, view: { code: 'WWWW', claims: [], phase: 'result', phaseNo: 200, startedAt: Date.now() - ending - 1_000, endsAt: null, pausedAt: null, talkMinutes: 5, players, captain: 'p1', mix: [], result: result('crew', 'no-monster-nobody-out') } })
  await tv.waitForSelector('.won-by-crew')
  await sleep(150)
  const again = asked.filter((path) => path.startsWith('/art/'))
  if (again.length) { cut++; console.log('THE MAIN BOARD FETCHES ITS PICTURES AGAIN:', again) }
  await tv.close()
}

/** What a phone and the TV say when there is no round to show: sitting one out, dropped, given up, taken over. */
async function states(browser) {
  const players = WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i === 9 ? null : i }))
  const room = (phase, now) => ({ code: 'WWWW', claims: [], phase, phaseNo: 3, startedAt: now - 60_000, endsAt: now + 45_000, pausedAt: null, talkMinutes: 5, players, captain: 'p0', mix: [{ role: 'monster', count: 2 }, { role: 'crew', count: 11 }], result: null })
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

// --- A table with machines ----------------------------------------------------------------------

const KINDS = [['monster', 2], ['superfan', 1], ['leaver', 1], ['pair', 2], ['psychic', 1], ['thief', 1], ['tech', 1], ['chief', 1], ['guard', 1], ['dragger', 1], ['crew', 1]]
const CREW = MACHINES.map((m) => m.key)
/** People first, then machines. `said` is [seat, says, joke], ten seconds apart, and the last one is on the board. */
function withMachines(phase, people, count, said = [], more = {}) {
  const now = Date.now()
  const players = [...people.map((name) => ({ name })), ...CREW.slice(0, count - people.length).map((bot) => ({ name: bot[0].toUpperCase() + bot.slice(1), bot }))]
    .map((p, i) => ({ id: `p${i}`, name: p.name, badge: i + 1, connected: true, seat: phase === 'lobby' ? null : i, ...(p.bot ? { bot: p.bot } : {}) }))
  return {
    code: 'WWWW', phase, phaseNo: 4, startedAt: now - 200_000, endsAt: phase === 'lobby' ? null : now + 90_000, pausedAt: null, talkMinutes: 5, players, captain: 'p0',
    mix: phase === 'lobby' ? null : KINDS.map(([role, n]) => ({ role, count: n })), result: null,
    claims: said.map(([by, says, joke = null], i) => ({ by, at: 20_000 + i * 10_000, says, joke })), ...more,
  }
}
const dealt = (role, ...facts) => [{ is: 'dealt', role }, ...facts.map((fact) => ({ is: 'night', fact }))]
/** Every seat's story at a full table, the longest kinds first. Decaf owns up at the end. */
const TEN_SAID = [
  [2, dealt('crew'), 'I have been up since I was built.'], [3, dealt('dragger')], [4, dealt('thief', { type: 'thief-steals', target: 5, got: 'dragger' })], [5, dealt('guard', { type: 'guard-checks', saw: 'guard' })],
  [6, dealt('tech', { type: 'tech-swaps', targets: [0, 1] })], [7, dealt('pair', { type: 'pair-meets', others: [] })], [8, dealt('psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['dragger', 'guard'] })],
  [9, dealt('dragger')], [0, dealt('psychic', { type: 'psychic-player', target: 1, saw: 'monster' })], [1, dealt('chief', { type: 'chief-swaps', vat: 2 })],
  [5, [{ is: 'suspect', seat: 0, why: { type: 'two-claims', by: [8], role: 'psychic', at: 8 } }], 'Nine more minutes will not save you, either.'],
  [2, [{ is: 'dealt', role: 'monster' }, { is: 'taken', seat: 4, how: 'stole' }]],
]
const copied = (seat, role, ...facts) => [{ is: 'dealt', role: 'copycat' }, { is: 'copied', seat, role }, ...facts.map((fact) => ({ is: 'night', fact }))]
/** The same table with the Copycat on its card list, in the place of the Quitter. Its longest story is on the board, or the one before it. */
const WITH_CAT = { mix: [...KINDS.filter(([role]) => role !== 'leaver'), ['copycat', 1]].map(([role, count]) => ({ role, count })) }
const CAT_SAID = [...TEN_SAID.slice(0, 5), [7, dealt('pair', { type: 'pair-meets', others: [0, 1] })], [8, copied(1, 'pair', { type: 'pair-meets', others: [0, 1] })], [9, copied(1, 'psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['dragger', 'guard'] }), 'Nine more minutes will not save you, either.']]
const judge = (seat) => [{ is: 'suspect', seat, why: null }]
/** Two machines who have said it all. */
const ALL_SAID = [[1, dealt('chief', { type: 'chief-swaps', vat: 0 })], [2, dealt('crew')], [1, [{ is: 'ask', seat: 0, about: 'card' }]], [2, judge(1)], [1, judge(2)], [2, judge(1)], [1, [{ is: 'ask', seat: 0, about: 'suspect' }]], [1, judge(2)]]
const LONGEST = [0, [{ is: 'reply', seat: 1, about: 'card', fits: true, why: { type: 'monster-moved', by: [6, 0], role: 'monster', at: 2 } }], 'I weigh my words. I weigh yours too, always.']

/** Both halves, or the one named: board, phone. */
const machines = (browser) => Promise.all([machineBoard, machinePhone].filter((_, i) => !process.argv[5] || ['board', 'phone'][i] === process.argv[5]).map((half) => half(browser)))

async function machineBoard(browser) {
  const tv = await browser.newPage({ viewport: TV[0] })
  const board = await wired(tv, `${server.url}/tv?room=${roomCode()}`)
  let phaseNo = 10
  const onBoard = async (name, view) => {
    board.send({ type: 'tv-view', now: Date.now(), laptop: null, view: { ...view, phaseNo: ++phaseNo } })
    await tv.waitForSelector(`.${view.phase}`)
    await shoot(tv, TV, `tv-machines-${name}`)
  }
  const two = ['Grandma Jean', 'WWWWWWWWWWWW']
  await onBoard('lobby', withMachines('lobby', ['Vic'], 5))
  await onBoard('first', withMachines('talk', ['Vic'], 5, [[1, dealt('chief', { type: 'chief-swaps', vat: 1 }), 'I have been up since I was built.']]))
  await onBoard('five', withMachines('talk', ['Vic'], 5, [[1, dealt('chief', { type: 'chief-swaps', vat: 1 }), 'I have been up since I was built.'], [0, dealt('chief', { type: 'chief-swaps', vat: 0 })], [4, [{ is: 'reply', seat: 0, about: 'card', fits: false, why: { type: 'two-claims', by: [1], role: 'chief', at: 1 } }], 'I keep things. Mostly grudges.']]))
  await onBoard('ten', withMachines('talk', two, 10, TEN_SAID))
  const asleep = withMachines('talk', two, 10, [...TEN_SAID.slice(0, 10), [9, LONGEST[1], LONGEST[2]]])
  asleep.players[0].connected = false
  await onBoard('longest', asleep)
  await onBoard('copycat', withMachines('talk', two, 10, CAT_SAID, WITH_CAT))
  await onBoard('copycat-clones', withMachines('talk', two, 10, CAT_SAID.slice(0, -1), WITH_CAT))
  await onBoard('over', withMachines('talk', ['Vic'], 3, ALL_SAID))
  // Each of the nine says something: its own face, and nobody else's, whatever it says.
  for (const [i, bot] of CREW.entries()) {
    await onBoard(`face-${bot}`, withMachines('talk', ['Vic'], 10, [[0, dealt('crew')], [i + 1, dealt(...[['monster'], ['chief', { type: 'chief-swaps', vat: 1 }], ['crew']][i % 3]), i % 2 ? 'I have been up since I was built.' : null]]))
    const faces = await tv.locator('.spoken-face').evaluateAll((all) => all.map((img) => img.getAttribute('src').replace(/^\/art\/\w{10}\//, '/art/')))
    if (faces.join() !== `/art/bot/${bot}.webp`) { cut++; console.log(`THE WRONG FACE for ${bot}:`, faces) }
  }
  await onBoard('person', withMachines('talk', ['Vic'], 5, [[1, dealt('crew')], [0, dealt('chief', { type: 'chief-swaps', vat: 0 })]]))
  if (await tv.locator('.spoken-face').count()) { cut++; console.log('A PERSON HAS THE FACE OF A MACHINE') }
  await onBoard('vote', withMachines('vote', two, 10, TEN_SAID))
  await onBoard('paused', withMachines('talk', two, 10, TEN_SAID, { pausedAt: Date.now() }))
  await tv.close()
}

async function machinePhone(browser) {
  const two = ['Grandma Jean', 'WWWWWWWWWWWW']
  let phaseNo = 10
  const page = await phonePage(browser, 'about:blank')
  const wire = await wired(page, `${server.url}/?room=${roomCode()}`)
  const SIZES = [PHONE[1], SOLO, ...BIG]
  let last
  const onPhone = async (view, you = {}) => {
    last = { ...view, phaseNo: ++phaseNo, you: { id: 'p0', seat: view.phase === 'lobby' ? null : 0, dealt: view.phase === 'lobby' ? null : 'chief', question: null, pick: null, learned: [], vote: null, done: false, ...you } }
    wire.send({ type: 'phone-view', now: Date.now(), view: last })
    await page.waitForSelector(`.${view.phase}`)
    await sleep(150)
  }
  await onPhone(withMachines('lobby', ['Vic'], 1))
  await shoot(page, SIZES, 'phone-machines-lobby-one')
  await onPhone(withMachines('lobby', two, 9))
  await shoot(page, SIZES, 'phone-machines-lobby-nine')
  await onPhone(withMachines('talk', two, 10, []))
  await shoot(page, SIZES, 'phone-machines-talk-quiet')
  await onPhone(withMachines('talk', two, 10, TEN_SAID))
  await shoot(page, SIZES, 'phone-machines-talk-ten')
  await onPhone(withMachines('talk', two, 10, CAT_SAID, WITH_CAT))
  await shoot(page, SIZES, 'phone-machines-talk-copycat')
  await onPhone(withMachines('talk', ['Vic'], 3, ALL_SAID))
  await shoot(page, SIZES, 'phone-machines-over')
  await onPhone(withMachines('vote', two, 10, TEN_SAID))
  await shoot(page, SIZES, 'phone-machines-vote')
  for (const size of SIZES) {
    await page.setViewportSize(size)
    await sleep(120)
    const { whole, wide } = await page.evaluate(() => {
      const list = document.querySelector('.choices').getBoundingClientRect(), all = [...document.querySelectorAll('.people .choice')]
      return { whole: all.filter((c) => c.getBoundingClientRect().bottom <= list.bottom + 1).length, wide: all.filter((c) => c.scrollWidth > c.clientWidth + 1 || (c.querySelector('.claimed')?.getBoundingClientRect().right ?? 0) > c.getBoundingClientRect().right).length }
    })
    if (whole < 8 || wide) { cut++; console.log(`VOTE WITH CLAIMS at ${size.width}x${size.height}: ${whole} of 9 names whole, ${wide} too wide`) }
  }
  // Every step of a claim. Each list: what to tap, in turn.
  const say = 'text=Say what I was', suspect = 'text=Say who I suspect'
  for (const [name, taps] of [
    ['cards', [say]], ['clone', [say, 'text=Clone']], ['look', [say, 'text=Psychic', '.vat >> nth=0']], ['saw', [say, 'text=Psychic', '.vat >> nth=0', '.vat >> nth=2']],
    ['swap', [say, 'text=Swap Tech']], ['vat', [say, 'text=Chief']], ['dawn', [say, 'text=Night Guard']], ['suspect', [suspect]],
    ['about-to', [say, 'text=Psychic', '.vat >> nth=0', '.vat >> nth=2', 'text=Safety Officer', 'text=Night Guard']],
  ]) {
    await onPhone(withMachines('talk', two, 10, TEN_SAID))
    for (const what of taps) await page.tap(what)
    await shoot(page, SIZES, `phone-machines-claim-${name}`)
  }
  const cat = [say, '.claim-cards >> text=Copycat'], first = '.people .choice >> nth=0'
  for (const [name, taps] of [
    ['copy', cat], ['copied', [...cat, first]], ['copy-clone', [...cat, first, 'text=Clone']], ['copy-look', [...cat, first, 'text=Psychic']], ['copy-same', [...cat, first, 'text=Psychic', first]],
    ['copy-about-to', [...cat, first, 'text=Psychic', '.vat >> nth=0', '.vat >> nth=2', 'text=Safety Officer', 'text=Night Guard']], ['copy-suspect', [suspect]],
  ]) {
    await onPhone(withMachines('talk', two, 10, CAT_SAID, WITH_CAT))
    for (const what of taps) await page.tap(what)
    await shoot(page, SIZES, `phone-machines-claim-${name}`)
  }
  // The same pages, letter for letter, whatever card this phone holds, and a new view in the middle keeps what was tapped.
  const pages = new Map()
  const view = withMachines('talk', two, 10, TEN_SAID)
  for (const [role] of KINDS) {
    await onPhone(view, { dealt: role, learned: role === 'chief' ? [{ type: 'chief-swaps', vat: 1 }] : [] })
    // A name is measured anew once the helmet beside it has loaded. Read before that, its size goes by the clock.
    const read = async () => { await ready(page); await sleep(50); return page.locator('.phone').evaluate((el) => el.outerHTML) }
    const seen = [await read()]
    for (const what of [say, 'text=Psychic', '.people .choice >> nth=3', 'text=Monster']) { await page.tap(what); seen.push(await read()) }
    const all = seen.join('').replaceAll(/<b class="clock"[^]*?<\/b>|\d+:\d\d/g, '')
    pages.set(all, [...(pages.get(all) ?? []), role])
  }
  // A name that measures itself while its button is pressed keeps its size. Once it came out at 60%, and stayed so.
  await onPhone(view)
  await page.tap(say)
  await page.tap('text=Psychic')
  await ready(page)
  const sizes = () => page.evaluate(() => [...document.querySelectorAll('.people .choice .name')].map((el) => el.style.fontSize).join())
  const still = await sizes()
  await page.evaluate(() => { for (const b of document.querySelectorAll('.people .choice')) { b.style.transition = 'none'; b.style.scale = '0.97' } dispatchEvent(new Event('resize')) })
  if (await sizes() !== still) { cut++; console.log(`A PRESSED BUTTON SHRINKS ITS NAME: ${await sizes()}, not ${still}`) }
  if (pages.size !== 1) {
    const [one, two] = [...pages.keys()], at = [...one].findIndex((c, i) => c !== two[i])
    cut++; console.log('A CLAIM LOOKS DIFFERENT for', JSON.stringify([...pages.values()]), 'from', [one, two].map((p) => p.slice(Math.max(0, at - 120), at + 120)))
  }
  await onPhone(view)
  await page.tap(say)
  await page.tap('text=Psychic')
  wire.send({ type: 'phone-view', now: Date.now(), view: { ...last, claims: last.claims.slice(1) } })
  await sleep(200)
  if (!(await page.locator('text=Where did you look?').count())) { cut++; console.log('A NEW VIEW THREW AWAY a half-made claim') }
  await page.context().close()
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
      code: 'WWWW', claims: [], phase, phaseNo: ++phaseNo, startedAt: now - (more.at ?? 0), endsAt: phase === 'result' ? null : now + (more.left ?? 45_000), pausedAt: null, talkMinutes: 5, captain: 'p0', result: more.result ?? null,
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
      seats: names.slice(0, n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: final[i], moved: i < 2 ? 'swapped' : 'stayed', vote: i === 1 ? 0 : 1, out: i === 1, won: i % 2 === 0, takenBy: null })),
      vats: { dealt: ['crew', 'chief', 'crew'], final: ['crew', 'chief', 'crew'], moved: ['stayed', 'stayed', 'stayed'] },
      events: [{ type: 'monster-looks', seat: 0, vat: 1, saw: 'chief' }, { type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'thief' }], winner: ['crew', 'monster', 'nobody', 'superfan'][n % 4], why: 'monster-out',
    }
    send('result', n, 3, { at: 1_100 + (n - 1) * 700, result })
    await page.waitForFunction((k) => document.querySelectorAll('.votes.landed li').length === k, n)
    await shoot(page, TV, `tv-size-votes-${n}`)
    const { ending } = beatsFor(result)
    send('result', n, 3, { at: ending + 1_000, result })
    await page.waitForFunction((k) => document.querySelectorAll('.ending .cards li').length === k, n)
    await shoot(page, TV, `tv-size-ending-${n}`)
    // Nobody goes out: the closing is still up three seconds before the winner, and nothing comes between them. A busy
    // laptop needs more than one second to draw a page.
    if (n === 4) {
      const safe = { ...result, seats: result.seats.map((s, i) => ({ ...s, vote: (i + 1) % n, out: false })), winner: 'monster', why: 'monster-safe' }
      send('result', n, 3, { at: beatsFor(safe).ending - 3_000, result: safe })
      await page.waitForSelector('.film[data-shape=closing]')
      await page.waitForSelector('.film, .out', { state: 'detached', timeout: 8_000 })
      await page.waitForSelector('.won-by-monster')
    }
    // Everyone reads the story while their phones lock. And the crew won without a Monster: nobody is outside the window.
    if (n < 10) continue
    send('result', n, 3, { at: ending + 1_000, asleep: true, result: { ...result, winner: 'crew', why: 'no-monster-nobody-out' } })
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
        code: 'WWWW', claims: [], phase, phaseNo: 5, startedAt: phase === 'talk' && !name.startsWith('morning') ? now - 60_000 : now, endsAt: now + 45_000, pausedAt: name.endsWith('paused') ? now : null, talkMinutes: 5, captain: 'p0', mix: { newest, clones }[name] ?? mix, result: null,
        players: WIDE.map((n, i) => ({ id: `p${i}`, name: n, badge: i + 1, connected: i !== 3, seat: i === 9 ? null : i })),
      } }))
      await page.waitForSelector(`.${phase}`)
      await shoot(page, TV, `tv-long-${phase}-${name}`)
    }
  }
  /** `at` is a time since the start, or a part of the result, one second in. `more` changes the result: `final` cards, `takenBy` for a seat, `winner`, `why`, `events`, and `n` seats instead of ten. */
  let phaseNo = 9
  const show = async (selector, at, vote, isOut, more = {}) => {
    const now = Date.now()
    const result = {
      seats: WIDE.slice(0, more.n).map((name, i) => ({ id: `p${i}`, name, badge: i + 1, dealt: dealt[i], final: (more.final ?? final)[i], moved: i % 3 ? 'swapped' : 'came-back', vote: vote(i), out: isOut(i), won: i % 3 !== 1, takenBy: more.takenBy?.(i) ?? null, ...(more.bots?.[i] ? { bot: more.bots[i] } : {}) })),
      vats: { dealt: ['thief', 'crew', 'guard'], final: ['guard', 'crew', 'crew'], moved: ['swapped', 'stayed', 'swapped'] }, events: more.events ?? events, winner: more.winner ?? 'superfan', why: more.why ?? 'no-monster-crew-out',
    }
    wire.send(JSON.stringify({ type: 'tv-view', now, laptop: null, view: {
      code: 'WWWW', claims: [], phase: 'result', phaseNo: phaseNo++, startedAt: now - (typeof at === 'number' ? at : beatsFor(result)[at] + 1_000), endsAt: null, pausedAt: null, talkMinutes: 5, captain: 'p0', mix: [],
      players: WIDE.map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i })), result,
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
    await show(n ? '.out:not(.nobody)' : '.nobody', n ? 'out' : 'film', () => null, (i) => i < n, { final: Array(10).fill('dragger') }) // the longest name of a card
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-long-out-${n}`)
  }
  // Machines with a last word. Each has two, and the next round has the other one. In the pair, one was taken along.
  const bots = ['decaf', 'ounce', 'lint', 'moldy', 'snooze']
  for (const n of [1, 2, 3, 4, 5]) for (const word of [1, 2]) {
    phaseNo += 5
    await show('.out', 'out', () => null, (i) => i < n, { bots, final: Array(10).fill('dragger'), takenBy: (i) => (i === 1 && word === 2 ? 0 : null) })
    await page.waitForFunction((k) => document.querySelectorAll('.out .last-word').length === k, n)
    await shoot(page, TV, `tv-long-out-${n}-word-${word}`)
  }
  await show('.ending', 'ending', () => null, () => true)
  await shoot(page, TV, 'tv-long-ending')

  // The most that can happen in one night with eight kinds of card: the pair, and everybody who acts but the Night Guard.
  const pairMeets = { type: 'pair-meets', seats: [0, 1] }
  await show('.ending', 'ending', () => null, () => true, { events: [events[0], events[1], pairMeets, ...events.slice(2, 6)] })
  await shoot(page, TV, 'tv-long-ending-pair')

  // Somebody taken along, by whoever sits in the first seat. With the Quitter and the Safety Officer in, three others can act.
  const along = { final: ['dragger', 'leaver', 'crew', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'], takenBy: (i) => (i === 1 ? 0 : null) }
  await show('.votes.landed', 8_100, (i) => (i === 0 ? 1 : i < 6 ? 0 : 7), (i) => i < 2, along) // the tenth vote lands at 7.3 seconds
  await shoot(page, TV, 'tv-long-votes-along')
  if (await page.locator('.votes .leader').count() !== 1 || await page.locator('.votes .stamp').count() !== 1) { cut++; console.log('THE VOTES MARK THE WRONG PEOPLE AS OUT') }
  for (const n of [2, 3, 4, 5]) {
    await show('.out', 'out', () => null, (i) => i < n, along)
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-long-out-${n}-along`)
    if (await page.locator('.out .along').count() !== 1) { cut++; console.log('THE AIRLOCK DOES NOT SAY WHO WENT ALONG') }
  }
  await show('.ending', 'ending', () => null, (i) => i < 2, { ...along, events: events.slice(0, 5) })
  await shoot(page, TV, 'tv-long-ending-along')
  await show('.ending', 'ending', () => null, (i) => i < 2, { ...along, final: [...along.final.slice(0, 9), 'monster'], winner: 'leaver', why: 'leaver-out', events: [pairMeets] })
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
      code: 'WWWW', claims: [], phase, phaseNo: ++phaseNo, startedAt: at - (result ? beatsFor(result).ending + 1_000 : 0), endsAt: result ? null : at + 45_000, pausedAt, talkMinutes: 5, players, captain, mix: CAT_MIX, result,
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
  const nap = 'Fake question: which two should never share a bunk? Pick two players.'
  await sameBox('night-held', [
    ['copied-dragger', 'night', { dealt: 'copycat', copied: copied('dragger'), question: { text: `You sleep tonight. Play along, so nobody can tell: which two should never share a bunk? Pick two players.`, takes: ['two-players'] } }],
    ['copied-thief', 'night', { dealt: 'copycat', copied: copied('thief'), question: { text: 'Pick a player to swap cards with. At dawn, you see the card you got.', takes: ['one-player'] } }],
    ['copied-pair', 'night', { dealt: 'copycat', copied: copied('pair'), question: { text: `${WIDE[0]} and ${WIDE[1]} started out as Clones too. ${nap}`, takes: ['two-players'] } }],
    ['copied-superfan', 'night', { dealt: 'copycat', copied: copied('superfan'), question: { text: `${WIDE[0]}, ${WIDE[1]} and ${WIDE[6]} started out as Monsters. ${nap}`, takes: ['two-players'] } }],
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
      await says(page, '.know', who === 'dragger' ? 'you count as The Safety Officer, on the Crew side' : 'You are The Copycat You count as The Night Guard.')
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
      const picture = (await page.locator('.room-art').getAttribute('src')).replace(/^\/art\/\w{10}\//, '/art/') // won and lost go by what the card counts as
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
  /** `at` is a time since the start, or a part of the result, one second in. */
  const send = (phase, { at = 0, paused = false, n = 10, result = null, names = WIDE, mix = CAT_MIX } = {}) => {
    const now = Date.now()
    wire.send({ type: 'tv-view', now, laptop: null, view: { code: 'WWWW', claims: [], phase, phaseNo: ++phaseNo, startedAt: now - (typeof at === 'number' ? at : beatsFor(result)[at] + 1_000), endsAt: result ? null : now + 45_000, pausedAt: paused ? now : null, talkMinutes: 5, captain: 'p0', mix, result,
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
    send('vote') // or whoever was out in the last photo has drifted off in this one
    await page.waitForSelector('.vote')
    send('result', { at: 'out', result: result(10, as, WIDE, { out: n, takenBy: (i) => (i === 1 ? 0 : null) }) })
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-cat-out-${n}-${as}`)
    if (await page.locator('.out .counts').count() !== 1) { cut++; console.log('THE AIRLOCK DOES NOT SAY WHAT THE COPYCAT COUNTS AS') }
  }
  // The same with machines, who have a last word. The Copycat's card is the one taken along, over the sign: nothing is longer.
  for (const n of [2, 3, 4, 5]) for (const bots of [true, false]) {
    send('vote')
    await page.waitForSelector('.vote')
    const all = result(10, 'dragger', WIDE, { out: n, takenBy: (i) => (i === 1 ? 0 : null), final: ['dragger', 'copycat', 'monster', 'monster', 'superfan', 'thief', 'tech', 'psychic', 'guard', 'crew'] })
    send('result', { at: 'out', result: { ...all, seats: all.seats.map((s, i) => ({ ...s, ...(bots ? { bot: CREW[(i + 8) % CREW.length] } : {}) })) } })
    await page.waitForFunction((k) => document.querySelectorAll('.out li').length === k, n)
    await shoot(page, TV, `tv-cat-out-${n}-along${bots ? '-machines' : ''}`)
    if (!bots) continue
    for (const size of TV) {
      await page.setViewportSize(size)
      const over = await page.evaluate(() => { const sign = document.querySelector('.out .sign').getBoundingClientRect(); return [...document.querySelectorAll('.last-word')].filter((el) => { const b = el.getBoundingClientRect(); return b.bottom > sign.top && b.right > sign.left && b.left < sign.right }).length })
      if (over || await page.locator('.last-word').count() !== n) { cut++; console.log(`THE AIRLOCK with ${n} out at ${size.width}: ${over} last words on the sign`) }
    }
  }
  // The fullest night there is: ten long names, and everybody who can act does.
  const fullest = [
    { type: 'copycat-looks', seat: 0, target: 1, saw: 'tech' }, { type: 'tech-swaps', seat: 0, targets: [1, 9], cards: ['tech', 'dragger'] }, { type: 'monsters-meet', seats: [2, 3] }, { type: 'superfan-sees', seat: 4, monsters: [2, 3] },
    { type: 'thief-steals', seat: 5, target: 0, got: 'copycat', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [2, 3], cards: ['monster', 'monster'] }, { type: 'chief-swaps', seat: 7, vat: 2, got: 'crew', gave: 'chief' }, { type: 'guard-checks', seat: 8, saw: 'guard' },
  ]
  for (const [name, at] of [['full', { events: fullest, final: ['thief', 'crew', 'monster', 'monster', 'superfan', 'copycat', 'tech', 'psychic', 'guard', 'tech'] }], ['kept', {}], ['quitters', { winner: 'superfan', why: 'no-monster-crew-out', out: 2 }], ['as-crew', { final: ['thief', 'crew', 'monster', 'monster', 'superfan', 'copycat', 'tech', 'psychic', 'guard', 'crew'] }]]) {
    send('result', { at: 'ending', result: result(10, { full: 'tech', quitters: 'leaver', 'as-crew': 'crew' }[name] ?? 'dragger', WIDE, at) })
    await page.waitForSelector('.ending')
    await sleep(200)
    await shoot(page, TV, `tv-cat-ending-${name}`)
  }
  // Every card on the paper, at both sizes a card has, with ordinary names.
  for (const n of [4, 5, 10]) for (const as of OTHERS) {
    const moved = n === 5
    const final = moved ? [as, 'copycat', 'monster', 'monster', 'superfan'] : undefined
    send('result', { at: 'ending', n, names: [...FIVE, ...FIVE], result: result(n, as, [...FIVE, ...FIVE], { final }) })
    await page.waitForFunction(([k, src]) => document.querySelectorAll('.ending .cards li').length === k && document.querySelector('.paper')?.src.includes(src), [n, `/${as}.`])
    await shoot(page, [TV[0]], `tv-cat-paper-${n}-${as}`)
  }
  await page.close()
}

/**
 * True nights that between them hold every kind of scene, at three, five and ten players. `out` is who the votes threw
 * out. Where each card ends comes from the film's own last scene, which test/film.test.ts holds against the engine.
 */
const TEN = ['monster', 'monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew']
const NIGHTS = [
  { name: 'ten-a', dealt: TEN, vats: ['crew', 'dragger', 'crew'], out: [7], events: [
    { type: 'monsters-meet', seats: [0, 1, 2] }, { type: 'superfan-sees', seat: 3, monsters: [0, 1, 2] }, { type: 'psychic-player', seat: 4, target: 8, saw: 'guard' },
    { type: 'thief-steals', seat: 5, target: 1, got: 'monster', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [0, 7], cards: ['monster', 'chief'] },
    { type: 'chief-swaps', seat: 7, vat: 1, got: 'dragger', gave: 'monster' }, { type: 'guard-checks', seat: 8, saw: 'guard' }] },
  { name: 'ten-b', dealt: ['pair', 'monster', 'pair', 'superfan', 'monster', 'psychic', 'thief', 'tech', 'guard', 'leaver'], vats: ['crew', 'crew', 'crew'], out: [1, 9], events: [
    { type: 'monsters-meet', seats: [1, 4] }, { type: 'superfan-sees', seat: 3, monsters: [1, 4] }, { type: 'pair-meets', seats: [0, 2] }, { type: 'psychic-vats', seat: 5, vats: [0, 2], saw: ['crew', 'crew'] },
    { type: 'thief-steals', seat: 6, target: 8, got: 'guard', gave: 'thief' }, { type: 'tech-swaps', seat: 7, targets: [8, 9], cards: ['thief', 'leaver'] }, { type: 'guard-checks', seat: 8, saw: 'leaver' }] },
  { name: 'ten-c', dealt: ['pair', 'monster', 'crew', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'crew', 'crew'], vats: ['monster', 'pair', 'crew'], out: [], events: [
    { type: 'monster-looks', seat: 1, vat: 0, saw: 'monster' }, { type: 'superfan-sees', seat: 3, monsters: [1] }, { type: 'pair-meets', seats: [0] }, { type: 'psychic-vats', seat: 4, vats: [1, 2], saw: ['pair', 'crew'] },
    { type: 'thief-steals', seat: 5, target: 2, got: 'crew', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [8, 9], cards: ['crew', 'crew'] }, { type: 'chief-swaps', seat: 7, vat: 2, got: 'crew', gave: 'chief' }] },
  { name: 'five-a', dealt: ['monster', 'thief', 'tech', 'chief', 'guard'], vats: ['superfan', 'crew', 'monster'], out: [3], events: [ // the plan's worked night
    { type: 'monster-looks', seat: 0, vat: 0, saw: 'superfan' }, { type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'thief' }, { type: 'tech-swaps', seat: 2, targets: [1, 3], cards: ['monster', 'chief'] },
    { type: 'chief-swaps', seat: 3, vat: 1, got: 'crew', gave: 'monster' }, { type: 'guard-checks', seat: 4, saw: 'guard' }] },
  { name: 'five-b', dealt: ['monster', 'monster', 'superfan', 'pair', 'pair'], vats: ['crew', 'tech', 'crew'], out: [0], events: [
    { type: 'monsters-meet', seats: [0, 1] }, { type: 'superfan-sees', seat: 2, monsters: [0, 1] }, { type: 'pair-meets', seats: [3, 4] }] },
  { name: 'five-c', dealt: ['crew', 'superfan', 'psychic', 'pair', 'thief'], vats: ['pair', 'monster', 'monster'], out: [0], events: [ // the card of the one who goes was never used
    { type: 'superfan-sees', seat: 1, monsters: [] }, { type: 'pair-meets', seats: [3] }, { type: 'psychic-player', seat: 2, target: 4, saw: 'thief' }, { type: 'thief-steals', seat: 4, target: 3, got: 'pair', gave: 'thief' }], unused: 1 },
  { name: 'seven', dealt: ['dragger', 'monster', 'thief', 'monster', 'tech', 'crew', 'guard'], vats: ['crew', 'chief', 'leaver'], out: [0], along: 1, events: [ // the Safety Officer takes seat 1 along, and nothing says so yet
    { type: 'monsters-meet', seats: [1, 3] }, { type: 'thief-steals', seat: 2, target: 3, got: 'monster', gave: 'thief' }, { type: 'tech-swaps', seat: 4, targets: [2, 3], cards: ['monster', 'thief'] }, { type: 'guard-checks', seat: 6, saw: 'guard' }] },
  { name: 'three-a', dealt: ['monster', 'tech', 'chief'], vats: ['monster', 'crew', 'crew'], out: [0], events: [
    { type: 'monster-looks', seat: 0, vat: 1, saw: 'crew' }, { type: 'tech-swaps', seat: 1, targets: [0, 2], cards: ['monster', 'chief'] }, { type: 'chief-swaps', seat: 2, vat: 1, got: 'crew', gave: 'monster' }] },
  { name: 'three-b', dealt: ['superfan', 'psychic', 'guard'], vats: ['monster', 'monster', 'crew'], out: [1], events: [
    { type: 'superfan-sees', seat: 0, monsters: [] }, { type: 'psychic-vats', seat: 1, vats: [0, 1], saw: ['monster', 'monster'] }, { type: 'guard-checks', seat: 2, saw: 'guard' }] },
  { name: 'three-c', dealt: ['pair', 'pair', 'thief'], vats: ['monster', 'monster', 'crew'], out: [2], events: [
    { type: 'pair-meets', seats: [0, 1] }, { type: 'thief-steals', seat: 2, target: 0, got: 'pair', gave: 'thief' }] },
  // With the Copycat: it meets, is found, acts as each card that acts, and its card changes hands, goes into a vat and comes out of one.
  { name: 'ten-cat-monster', dealt: ['copycat', 'monster', 'pair', 'superfan', 'monster', 'psychic', 'thief', 'tech', 'pair', 'crew'], vats: ['crew', 'crew', 'crew'], out: [9], copied: 'monster', events: [
    { type: 'copycat-looks', seat: 0, target: 1, saw: 'monster' }, { type: 'monsters-meet', seats: [0, 1, 4] }, { type: 'superfan-sees', seat: 3, monsters: [0, 1, 4] }, { type: 'pair-meets', seats: [2, 8] }, { type: 'psychic-player', seat: 5, target: 0, saw: 'copycat' },
    { type: 'thief-steals', seat: 6, target: 0, got: 'copycat', gave: 'thief' }, { type: 'tech-swaps', seat: 7, targets: [6, 9], cards: ['copycat', 'crew'] }] },
  { name: 'ten-cat-clone', dealt: ['pair', 'monster', 'copycat', 'superfan', 'psychic', 'pair', 'thief', 'tech', 'crew', 'crew'], vats: ['monster', 'crew', 'crew'], out: [2], copied: 'pair', events: [
    { type: 'copycat-looks', seat: 2, target: 0, saw: 'pair' }, { type: 'monster-looks', seat: 1, vat: 0, saw: 'monster' }, { type: 'superfan-sees', seat: 3, monsters: [1] }, { type: 'pair-meets', seats: [0, 2, 5] }, { type: 'psychic-player', seat: 4, target: 9, saw: 'crew' },
    { type: 'thief-steals', seat: 6, target: 5, got: 'pair', gave: 'thief' }, { type: 'tech-swaps', seat: 7, targets: [0, 1], cards: ['pair', 'monster'] }] },
  { name: 'ten-cat-fan', dealt: ['superfan', 'copycat', 'monster', 'monster', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew'], vats: ['pair', 'pair', 'crew'], out: [1], copied: 'superfan', events: [
    { type: 'copycat-looks', seat: 1, target: 0, saw: 'superfan' }, { type: 'monsters-meet', seats: [2, 3] }, { type: 'superfan-sees', seat: 0, monsters: [2, 3] }, { type: 'superfan-sees', seat: 1, monsters: [2, 3] }, { type: 'psychic-vats', seat: 4, vats: [0, 1], saw: ['pair', 'pair'] },
    { type: 'thief-steals', seat: 5, target: 1, got: 'copycat', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [1, 5], cards: ['thief', 'copycat'] }] },
  { name: 'ten-cat-thief', dealt: ['monster', 'copycat', 'superfan', 'thief', 'monster', 'psychic', 'tech', 'pair', 'pair', 'crew'], vats: ['crew', 'crew', 'crew'], out: [0], copied: 'thief', events: [ // the Copycat takes a Monster before the Monsters meet
    { type: 'copycat-looks', seat: 1, target: 3, saw: 'thief' }, { type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'copycat' }, { type: 'monsters-meet', seats: [0, 4] }, { type: 'superfan-sees', seat: 2, monsters: [0, 4] }, { type: 'pair-meets', seats: [7, 8] },
    { type: 'psychic-player', seat: 5, target: 1, saw: 'monster' }, { type: 'thief-steals', seat: 3, target: 0, got: 'copycat', gave: 'thief' }, { type: 'tech-swaps', seat: 6, targets: [0, 4], cards: ['thief', 'monster'] }] },
  { name: 'five-cat-tech', dealt: ['copycat', 'tech', 'monster', 'monster', 'guard'], vats: ['chief', 'crew', 'crew'], out: [3], copied: 'tech', events: [
    { type: 'copycat-looks', seat: 0, target: 1, saw: 'tech' }, { type: 'tech-swaps', seat: 0, targets: [3, 4], cards: ['monster', 'guard'] }, { type: 'monsters-meet', seats: [2, 3] }, { type: 'tech-swaps', seat: 1, targets: [0, 3], cards: ['copycat', 'guard'] }, { type: 'guard-checks', seat: 4, saw: 'monster' }] },
  { name: 'five-cat-chief', dealt: ['chief', 'copycat', 'monster', 'dragger', 'crew'], vats: ['monster', 'pair', 'pair'], out: [], copied: 'chief', events: [ // into the vat, and out again with somebody else
    { type: 'copycat-looks', seat: 1, target: 0, saw: 'chief' }, { type: 'chief-swaps', seat: 1, vat: 0, got: 'monster', gave: 'copycat' }, { type: 'monster-looks', seat: 2, vat: 0, saw: 'copycat' }, { type: 'chief-swaps', seat: 0, vat: 0, got: 'copycat', gave: 'chief' }] },
  { name: 'five-cat-psychic', dealt: ['psychic', 'copycat', 'superfan', 'crew', 'thief'], vats: ['monster', 'monster', 'crew'], out: [2], copied: 'psychic', events: [
    { type: 'copycat-looks', seat: 1, target: 0, saw: 'psychic' }, { type: 'psychic-vats', seat: 1, vats: [0, 2], saw: ['monster', 'crew'] }, { type: 'superfan-sees', seat: 2, monsters: [] }, { type: 'psychic-player', seat: 0, target: 1, saw: 'copycat' }, { type: 'thief-steals', seat: 4, target: 3, got: 'crew', gave: 'thief' }] },
  { name: 'five-cat-guard', dealt: ['guard', 'copycat', 'tech', 'monster', 'crew'], vats: ['monster', 'chief', 'crew'], out: [1], copied: 'guard', events: [
    { type: 'copycat-looks', seat: 1, target: 0, saw: 'guard' }, { type: 'monster-looks', seat: 3, vat: 1, saw: 'chief' }, { type: 'tech-swaps', seat: 2, targets: [1, 3], cards: ['copycat', 'monster'] }, { type: 'guard-checks', seat: 0, saw: 'guard' }, { type: 'guard-checks', seat: 1, saw: 'monster' }] },
  { name: 'four-cat-monster', dealt: ['monster', 'copycat', 'thief', 'crew'], vats: ['monster', 'chief', 'crew'], out: [2], copied: 'monster', events: [
    { type: 'copycat-looks', seat: 1, target: 0, saw: 'monster' }, { type: 'monsters-meet', seats: [0, 1] }, { type: 'thief-steals', seat: 2, target: 1, got: 'copycat', gave: 'thief' }] },
  { name: 'four-cat-clone', dealt: ['copycat', 'pair', 'chief', 'crew'], vats: ['pair', 'monster', 'monster'], out: [1], copied: 'pair', events: [
    { type: 'copycat-looks', seat: 0, target: 1, saw: 'pair' }, { type: 'pair-meets', seats: [0, 1] }, { type: 'chief-swaps', seat: 2, vat: 1, got: 'monster', gave: 'chief' }] },
  { name: 'five-cat-vat', dealt: ['chief', 'monster', 'crew', 'monster', 'tech'], vats: ['copycat', 'guard', 'crew'], out: [0], copied: null, events: [ // it copied nobody
    { type: 'monsters-meet', seats: [1, 3] }, { type: 'tech-swaps', seat: 4, targets: [0, 1], cards: ['chief', 'monster'] }, { type: 'chief-swaps', seat: 0, vat: 0, got: 'copycat', gave: 'monster' }] },
  { name: 'four-cat-vat', dealt: ['crew', 'monster', 'thief', 'chief'], vats: ['monster', 'copycat', 'crew'], out: [1], copied: null, events: [ // and it stays in there
    { type: 'monster-looks', seat: 1, vat: 1, saw: 'copycat' }, { type: 'thief-steals', seat: 2, target: 0, got: 'crew', gave: 'thief' }, { type: 'chief-swaps', seat: 3, vat: 0, got: 'monster', gave: 'chief' }] },
  { name: 'six-cat', dealt: ['superfan', 'monster', 'copycat', 'crew', 'chief', 'psychic'], vats: ['monster', 'thief', 'crew'], out: [3], copied: 'monster', events: [ // found with one other, and it stays where it is
    { type: 'copycat-looks', seat: 2, target: 1, saw: 'monster' }, { type: 'monsters-meet', seats: [1, 2] }, { type: 'superfan-sees', seat: 0, monsters: [1, 2] }, { type: 'psychic-vats', seat: 5, vats: [1, 2], saw: ['thief', 'crew'] }, { type: 'chief-swaps', seat: 4, vat: 2, got: 'crew', gave: 'chief' }] },
]
// The same nights with one person and the rest machines, and what each of them last said they were dealt.
const night = (name) => NIGHTS.find((n) => n.name === name)
NIGHTS.push(
  { ...night('ten-a'), name: 'ten-m', bots: true, said: ['crew', 'dragger', 'guard', 'crew', 'psychic', 'dragger', 'dragger', 'chief', 'dragger', 'leaver'] },
  { ...night('ten-b'), name: 'ten-n', bots: true, said: [null, 'dragger', 'pair', 'psychic', 'dragger', 'psychic', 'thief', 'tech', 'guard', 'crew'] },
  { ...night('five-a'), name: 'five-m', bots: true, said: ['dragger', 'thief', 'dragger', 'crew', 'guard'] },
  { ...night('five-c'), name: 'five-n', bots: true, said: ['chief', 'dragger', 'psychic', 'crew', 'superfan'] }, // the first one's card stays face down, so nothing may say that they lied
  { ...night('three-a'), name: 'three-m', bots: true, said: ['chief', 'dragger', 'chief'] },
  // The Copycat owned up to its card and lied about the copy, or somebody else said they were the Copycat. Four and five out: "counts as" and a last word together.
  { ...night('ten-cat-monster'), name: 'ten-cat-m', bots: true, out: [0, 2, 3, 5, 9], said: [['dragger', 1], 'dragger', 'pair', 'copycat', 'copycat', 'psychic', 'thief', 'tech', 'pair', 'crew'] },
  { ...night('ten-cat-fan'), name: 'ten-cat-n', bots: true, out: [1, 2, 4, 5], said: ['copycat', ['dragger', 0], 'guard', 'crew', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew'] },
  { ...night('five-cat-vat'), name: 'five-cat-m', bots: true, said: ['chief', 'copycat', 'crew', 'guard', 'tech'] },
)
const NAMES = [['WWWWWWWWWWWW', 'MMMMMMMMMMMM', 'Grandma Jean', 'Bartholomew', 'WMWMWMWMWMWM', 'Maximilian M', 'Uncle Joe'], ['WWWWWWWWWWWW', 'Bo', 'Christopher', 'Di', 'Ed', 'Maximiliano', 'WMWMWMWMWMWM', 'Theodora', 'Gus', 'MMMMMMMMMMMM'], ['Ann', 'Christopher', 'Cy', 'WWWWWWWWWWWW', 'Grandma Jean'], ['WWWWWWWWWWWW', 'Uncle Joe', 'Bartholomew'], ['Grandma Jean', 'Bo', 'WWWWWWWWWWWW', 'Uncle Joe'], ['Maggie', 'Christopher', 'WWWWWWWWWWWW', 'Ed', 'Bartholomew', 'Theo']]
function resultOf(night) {
  const mixed = NAMES.find((list) => list.length === night.dealt.length)
  const names = night.bots ? [mixed[0], ...CREW.slice(0, mixed.length - 1).map((b) => b[0].toUpperCase() + b.slice(1))] : mixed
  const seats = night.dealt.map((dealt, i) => ({ id: `p${i}`, name: names[i], badge: i + 1, dealt, vote: night.out[0] ?? (i + 1) % names.length, out: night.out.includes(i) || night.along === i, won: false, takenBy: night.along === i ? 0 : null, ...(night.bots && i ? { bot: CREW[i - 1] } : {}) }))
  const claims = (night.said ?? []).flatMap((role, by) => (role ? [{ by, at: 30_000 + by * 5_000, says: typeof role === 'string' ? [{ is: 'dealt', role }] : copied(role[1], role[0]), joke: null }] : []))
  const copies = 'copied' in night ? { copied: night.copied } : {}
  const { scenes, dealt, moved } = filmOf({ seats, vats: { dealt: night.vats }, events: night.events, ...copies })
  const final = scenes.at(-1).after.cards.map((card) => dealt[card]), n = names.length
  return { scenes, claims, result: { seats: seats.map((s, i) => ({ ...s, final: final[i], moved: moved[i] })), vats: { dealt: night.vats, final: final.slice(n), moved: moved.slice(n) }, events: night.events, winner: 'nobody', why: 'no-monster-crew-out', ...copies } }
}
/** The moments worth a photo in each shape of scene, in seconds from its cut. */
const MOMENTS = { title: [3], meet: [3.6], look: [2.6, 3.95], swap: [2.4, 5.6], closing: [3.5] }

/** What the board must say at every place, worked out from the night and not from the screen. `k` is which moment of the scene. */
function truthOf(night, result, s, k) {
  const kinds = [...night.dealt, ...night.vats], n = night.dealt.length
  const name = (place) => (place < n ? result.seats[place].name : `Vat ${place - n + 1}`)
  const bare = (role) => CARD[role].name.replace('The ', ''), short = (card) => bare(kinds[card])
  /** A Copycat at a player's place says what it counts as, and shows it on its paper. In a vat it is only a Copycat. */
  const copied = night.copied ?? 'crew', counts = (card, place) => kinds[card] === 'copycat' && place < n
  const label = (card, place) => [short(card), ...(counts(card, place) ? [`as ${bare(copied)}`, copied] : [null, null])]
  const over = s.shape === 'swap' ? k === 1 : true
  const seen = s.shape === 'swap' && !over ? s.before : s.after
  // A strip for everybody whose last word about their own card was wrong, once that card is face up. The Copycat owned up to its card here, so its last word is about the copy.
  const lie = (seat) => {
    const said = night.said?.[seat], [word, was] = Array.isArray(said) ? [said[0], night.copied] : [said, night.dealt[seat]]
    return word && word !== was && s.after.up[seat] ? CARD[word].name.replace('The ', '') : null
  }
  return {
    plugs: night.bots ? n - 1 : 0, claims: night.dealt.map((_, seat) => [name(seat), lie(seat)]),
    closing: s.shape === 'closing', out: night.out.map(name), paper: copied, says: !s.event ? 0 : s.shape === 'meet' ? 2 : s.shape === 'swap' && !over ? 0 : 1,
    places: seen.cards.map((card, place) => ({ name: name(place), card: !s.after.up[card] ? null : counts(card, place) ? `as ${bare(copied)}` : short(card), label: s.after.up[card] ? label(card, place) : null, from: card === place ? null : `from ${name(card)}`, raised: s.raised.includes(place), lie: place < n ? lie(place) : null })),
    hung: s.shape === 'look' && k === 1 ? [] : [...s.raised].map((place) => ({ label: label(seen.cards[place], place), from: seen.cards[place] === place ? null : `from ${name(seen.cards[place])}` })),
  }
}
/** Reads the board back, place by place: the cards, the tapes, the tags, the stamps and the bubbles. */
const misread = (truth) => {
  const bad = [], text = (el) => (el && getComputedStyle(el).opacity !== '0' ? el.textContent.replaceAll('\u00a0', ' ').trim() : null)
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`) }
  const paper = (el) => (el && getComputedStyle(el).opacity !== '0' ? el.src.match(/face\/(\w+)\./)[1] : null)
  /** A card's name, then what it counts as in words and on its paper. */
  const label = (el) => { const front = el.querySelector('.front'); return front && [text(front.querySelector('.band > .fit')), text(front.querySelector('.as')), paper(front.querySelector('.paper'))] }
  const mid = (el) => { const b = el.getBoundingClientRect(); return b.x + b.width / 2 }
  if (document.querySelector('.nobody')) return bad // that screen stands in for the title
  same('plugs', document.querySelectorAll(':is(.wall, .shelf) .plug').length, truth.plugs)
  if (truth.closing) {
    same('claims', [...document.querySelectorAll('.wall li')].map((li) => text(li.querySelector('.claim-strip'))), truth.places.map((p) => p.lie))
    same('wall', [...document.querySelectorAll('.wall li')].map((li) => [text(li.querySelector('.name')), label(li), text(li.querySelector('.tape')), !!li.querySelector('.stamp')]),
      truth.places.map((p) => [p.name, p.label, p.label && p.from, truth.out.includes(p.name)]))
    return bad
  }
  const places = [...document.querySelectorAll('.shelf .place')]
  const figures = [...document.querySelectorAll('.figure')].map((el) => [text(el.querySelector('.name')), text(el.querySelector('.claim-strip'))])
  for (const [who, strip] of figures) same(`claim of ${who}`, strip, truth.claims.find(([name]) => name === who)?.[1])
  same('shelf', places.map((li) => [text(li.querySelector('.name')), li.querySelector('.slot') ? 'raised' : text(li.querySelector('.what')), !li.querySelector('.slot') && !!li.querySelector('.tag')]),
    truth.places.map((p) => [p.name, p.raised ? 'raised' : p.card, !p.raised && !!p.from]))
  const nearest = (x) => places.reduce((a, b) => (Math.abs(mid(b) - x) < Math.abs(mid(a) - x) ? b : a))
  same('stamps', [...document.querySelectorAll('.stamp.on-shelf')].map((el) => text(nearest(mid(el)).querySelector('.name'))), truth.out)
  if (truth.hung.length) same('in the air', [...document.querySelectorAll('.raised')].sort((a, b) => mid(a) - mid(b)).map((el) => [label(el), text(el.querySelector('.tape'))]), truth.hung.map((h) => [h.label, h.from]))
  else {
    // The cards have landed: nothing of the scene may hang on in the air, and the shelf has their names.
    same('left over', [...document.querySelectorAll('.raised .tape, .raised .band, .beam')].filter((el) => getComputedStyle(el).opacity !== '0').map((el) => el.className.baseVal ?? el.className), [])
    same('landed', places.filter((li) => li.querySelector('.slot')).map((li) => text(li.querySelector('.what.landed'))), truth.places.filter((p) => p.raised).map((p) => p.card))
  }
  for (const el of document.querySelectorAll('.cat .paper')) same('the Copycat’s paper', paper(el), truth.paper)
  same('bubbles', [...document.querySelectorAll('.says p')].filter((el) => getComputedStyle(el).opacity !== '0').length, truth.says)
  return bad
}

/**
 * The film, held still. The page's clock is fixed before it opens, each moment is picked by when the round is said to
 * have begun, and everything that moves is stopped at that moment.
 */
async function film(browser) {
  const only = process.argv[5] ?? ''
  const open = async (options = {}) => {
    const page = await browser.newPage({ viewport: TV[0], ...options })
    const T = Date.now()
    await page.clock.setFixedTime(T)
    const wire = await wired(page, `${server.url}/tv?room=${roomCode()}`)
    let phaseNo = 19 // the jokes go by the round: this one gives the first meeting its longest answer
    /** Puts the board `age` seconds into a scene of a night. `freeze` off leaves the moving parts to the page. */
    const show = async ({ scenes, result, claims }, no, age, freeze = true) => {
      const players = result.seats.map((s, seat) => ({ id: s.id, name: s.name, badge: s.badge, connected: true, seat }))
      const at = beatsFor(result).film + scenes[no].at + age * 1000
      wire.send({ type: 'tv-view', now: T, laptop: null, view: { code: 'WWWW', claims, phase: 'result', phaseNo: phaseNo++, startedAt: T - at, endsAt: null, pausedAt: null, talkMinutes: 5, captain: 'p0', mix: [], players, result } })
      await page.waitForSelector(no === 0 && !result.seats.some((s) => s.out) ? '.nobody' : `.film[data-scene="${no}"]`)
      await page.evaluate(async ({ ms, freeze }) => {
        await document.fonts.ready
        for (const a of document.getAnimations()) { a.pause(); if (freeze) a.currentTime = ms }
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      }, { ms: age * 1000, freeze })
    }
    const snap = async (name) => {
      for (const size of TV) {
        await page.setViewportSize(size)
        await sleep(60)
        await page.screenshot({ path: join(folder, `${name}-${size.width}.png`) })
        const bad = await page.evaluate(findCut)
        if (bad.length) { cut += bad.length; console.log(`CUT OFF in ${name} at ${size.width}:`, bad) }
      }
    }
    return { page, show, snap }
  }
  const nights = only === 'still' ? [] : NIGHTS.filter((n) => n.name.includes(only))
  await Promise.all(nights.map(async (night) => {
    const { page, show, snap } = await open()
    const shown = resultOf(night), { scenes, result } = shown
    for (const s of scenes) for (const [k, age] of MOMENTS[s.shape].entries()) {
      await show(shown, s.no, age)
      await snap(`film-${night.name}-${s.no}-${s.event?.type ?? s.shape}${{ swap: ['-up', '-over'], look: ['', '-down'] }[s.shape]?.[k] ?? ''}`)
      const wrong = await page.evaluate(misread, truthOf(night, result, s, k))
      if (wrong.length) { cut += wrong.length; console.log(`THE BOARD SAYS SOMETHING ELSE in film-${night.name}-${s.no}:`, wrong) }
      if (s.shape !== 'closing') continue
      // Every card is up but the unused one of somebody the votes threw out: the airlock turns that one over.
      const down = await page.locator('.wall li:not(:has(.front))').count(), want = night.unused ?? s.after.up.filter((up) => !up).length
      if (down !== want) { cut++; console.log(`THE CLOSING of ${night.name} keeps ${down} cards face down, not ${want}`) }
    }
    await page.close()
  }))
  if (only && only !== 'still') return
  const worked = resultOf(NIGHTS.find((n) => n.name === 'five-a'))
  const swap = worked.scenes.find((s) => s.event && shapeOf(s.event) === 'swap')
  const where = (page) => page.evaluate(() => [...document.querySelectorAll('.raised')].map((el) => Math.round(el.getBoundingClientRect().x * 96 / innerWidth)))
  // With less motion, a scene is one still picture, and it tells everything.
  const still = await open({ reducedMotion: 'reduce' })
  await still.show(worked, swap.no, 0.1, false)
  await still.snap('film-still-swap')
  const seen = await still.page.evaluate(() => ['.news', '.arrow', '.raised .front', '.raised .band', '.raised .tape'].filter((sel) => { const el = document.querySelector(sel); return !el || getComputedStyle(el).opacity === '0' }))
  if (seen.length) { cut++; console.log('WITH LESS MOTION A SWAP DOES NOT SHOW', seen) }
  const rest = await where(still.page)
  await still.show(worked, worked.scenes.at(-1).no, 0.1, false)
  await still.snap('film-still-closing')
  // A board refreshed four seconds in comes back with the cards already crossed. Here nobody sets the time but the page.
  const late = await open()
  await late.show(worked, swap.no, 4.1, false)
  const crossed = await where(late.page)
  if (String(crossed) !== String(rest)) { cut++; console.log(`A REFRESH IN A SWAP puts the cards at ${crossed}, not ${rest}`) }
  await still.page.close(); await late.page.close()
}

const browser = await chromium.launch({ ...chrome(), args: ['--js-flags=--expose-gc'] })
try {
  await server.start()
  const parts = { three: () => table(browser, 'three', THREE), four: () => table(browser, 'four', SHORT), five: () => table(browser, 'five', FIVE), wide: () => table(browser, 'wide', WIDE), phone: () => longest(browser), about: () => about(browser), peeks: () => peeks(browser), states: () => states(browser), tv: () => longestTv(browser), sizes: () => sizes(browser), film: () => film(browser), machines: () => machines(browser), cat: () => copycatPhone(browser), cattv: () => copycatTv(browser) }
  await Promise.all((process.argv[4]?.split(',') ?? Object.keys(parts)).map((name) => parts[name]()))
  console.log(`Photos in ${folder}. ${cut ? `${cut} pieces of text cut off.` : 'No text cut off.'}`)
} finally {
  await browser.close()
  await server.kill()
}
process.exit(cut ? 1 : 0)
