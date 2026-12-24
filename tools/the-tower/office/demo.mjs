// A made-up crew, so the page can be looked at, tested and pictured without showing a real session. It touches no page
// when it is imported, so Node reads it too: office-check.mjs --serve sends the crowded day as its feed.
//
//   crowd(now, { n, clouds, line })     one snapshot, shaped exactly like the feed's. With no counts it is the crowded
//                                       day: 14 sessions (11 with a room, 3 in the break room), 18 clouds, 2 in line.
//   start({ apply, sent, lost }, query) runs what the address asks for:
//       ?demo                 the crowded day, then every scene of SCENES, over and over
//       ?demo&scene=ask       that scene alone, once. &at=2 is when `turnback` answers, in seconds
//       ?demo=still           the crowded day, and nothing happens
//       ?demo=full            20 sessions and 40 clouds, and a message now and then
//       &n=6 &clouds=0 &line=3   any other crowd, with a message now and then; &mail=30 sends one every 30 seconds

const MIN = 60000
const uuid = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')

function crowdedDay(now) {
  const s = (n, name, status, mins, more) => ({ id: uuid(n), name, status, since: now - mins * MIN - 5000, started: now - (mins + 95) * MIN, wrote: now - MIN, said: 4 + (n % 5), folder: 'the-project', ready: false, talked: true, ...more })
  const ready = { said: undefined, ready: true, talked: false, wrote: undefined }
  const flow = (...working) => ({ helpers: [], flows: [{ name: 'review', working, done: 1 }] })
  return [
    s(1, 'lead-1', 'idle', 2, { pct: 48, said: 21 }),
    s(2, 'build-1', 'busy', 4, { pct: 48.2, crew: flow('review:bugs', 'review:speed', 'verify:bugs') }),
    s(3, 'build-2', 'busy', 11, { pct: 55, crew: { helpers: ['Map the files'], flows: [] }, asking: [{ of: 'lead-1', at: now - 7 * MIN - 5000 }] }),
    s(4, 'build-3', 'waiting', 6, { pct: 31, waitingFor: 'it asked a question', asked: true }),
    s(5, 'build-4', 'waiting', 1, { pct: 24, waitingFor: 'permission prompt' }),
    s(6, 'build-5', 'busy', 1, { pct: 61, unread: 1 }),
    s(7, 'lead-2', 'idle', 12, { pct: 38 }),
    s(8, 'build-6', 'busy', 22, { pct: 19 }),
    s(9, 'build-7', 'busy', 0, { pct: 12, crew: flow('map:one', 'map:two', 'map:three', 'map:four', 'map:five', 'map:six') }),
    s(10, 'build-8', 'idle', 48, { pct: 72 }),
    s(11, 'build-9', 'idle', 25, { pct: 44, asking: [{ of: 'build-1', at: now - 9 * MIN - 5000 }] }),
    s(12, 'notes-1', 'idle', 180, { pct: 8, said: undefined, talked: false }),
    s(13, 'build-10', 'idle', 9, ready),
    s(14, 'build-11', 'idle', 3, ready),
  ]
}
// The day's messages, the newest first: minutes ago, from, to, the sender's summary. The two questions are the ones that
// build-2 and build-9 still wait on above, and one summary is as long as they get.
const TALK = [
  [2, 'lead-1', 'build-5', 'Wrap up, your window is nearly full', { read: false }],
  [7, 'build-2', 'lead-1', 'Which of the two layouts do I build?', { asks: 'open' }],
  [9, 'build-9', 'build-1', 'Are you done with the settings file?', { asks: 'open' }],
  [14, 'lead-1', 'build-7', 'Map the six import folders'],
  [20, 'lead-1', 'cloud-3', 'Go ahead with the wording fixes'],
  [26, 'build-6', 'lead-1', 'Two of the six import checks failed. I fix them first, then push'],
  [33, 'lead-1', 'build-3', 'The export page is yours next'],
  [41, 'build-1', 'lead-1', 'The search page is ready for review'],
  [48, 'build-8', 'lead-1', 'Done, pushed, nothing waiting'],
  [56, 'lead-2', 'lead-1', 'Pictures are in the record folder'],
  [64, 'build-4', 'lead-2', 'Note 30 is built and live'],
  [75, 'lead-1', 'build-9', 'Start with the slow query'],
]
const byName = (list) => list.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))

export function crowd(now, { n = 14, clouds = 18, line = null } = {}) {
  const day = crowdedDay(now), sessions = []
  for (let i = 0; i < n; i++) sessions.push(i < 14 ? day[i] : { ...day[i % 11], id: uuid(i + 1), name: 'build-' + (i - 2) })
  if (n !== 14) for (const s of sessions) if (!s.talked) Object.assign(s, { status: 'busy', ready: false, talked: true, said: 2, pct: 27 }) // the tight case: everybody has a room
  if (line !== null) {
    sessions.forEach((s, i) => { if (s.status === 'waiting') Object.assign(s, { status: 'busy', waitingFor: undefined, asked: undefined }); if (i > 0 && i <= line) Object.assign(s, i % 2 ? { status: 'waiting', waitingFor: 'it asked a question', asked: true, ready: false } : { status: 'waiting', waitingFor: 'permission prompt', ready: false }) })
  }
  const c = (i, state, more) => ({ id: 'c:trig_demo' + i, name: 'cloud-' + i, state, at: now - 6 * MIN - 5000, link: 'https://claude.ai/code/session_demo' + i, ...more })
  const over = (i, verdict, mins, gist, more) => c(i, 'idle', { verdict, stopped: now - mins * MIN, gist, read: now - 6 * MIN, ...more })
  const done = (i) => over(i, 'done', 20 + i * 9, 'Pushed its branch. Every check passes.')
  const cloud = [
    c(1, 'running', { at: now - 4 * MIN - 5000 }),
    c(2, 'due', { at: undefined, due: now + 9 * MIN }),
    over(3, 'asked', 6, 'The fixes are in. It asks which of two wordings to keep.', { whom: 'tower', by: 'lead-1', at: now - 3 * MIN - 5000 }),
    over(4, 'paused', 101, 'It started a check run and goes on when that returns.'),
    over(5, 'stuck', 146, 'It stopped on a usage limit.'),
  ]
  while (cloud.length < Math.min(18, clouds)) cloud.push(done(cloud.length + 1))
  if (clouds >= 40) { // with the first eighteen: 24 done, 6 stopped, 3 working, 2 due, 2 paused, 1 stuck, 1 asked, 1 asks him
    cloud.push(c(19, 'running'), c(20, 'running'), c(21, 'due', { due: now - 40 * MIN }), over(22, 'paused', 60, 'It waits for a run.'), over(23, 'asked', 5, 'Which of the two layouts?', { whom: 'you' }))
    for (let i = 24; i <= 29; i++) cloud.push(c(i, 'idle', { stopped: now - (i - 13) * 11 * MIN }))
  }
  while (cloud.length < clouds) cloud.push(done(cloud.length + 1))
  cloud.length = clouds
  const tie = (a, i, made) => ({ a: uuid(a), b: 'c:trig_demo' + i, n: made ? 0 : 1, last: now - 20 * MIN, ...(made ? { made: true } : {}) })
  const ties = [tie(2, 1, true), tie(1, 2, true), tie(1, 3, false), tie(7, 4, true), tie(3, 5, true), tie(1, 6, true)].filter((t) => sessions.some((s) => s.id === t.a) && cloud.some((x) => x.id === t.b))
  const feed = n ? TALK.map(([mins, from, to, summary, more], i) => ({ id: 'm-' + (12 - i), at: now - mins * MIN - 5000, from, to, summary, read: true, ...more })) : []
  return {
    sessions: byName(sessions), hub: n ? uuid(1) : null, total: n ? 45 : 0, feed, cloud, ties,
    pairs: sessions.slice(1, 7).map((s, i) => ({ a: uuid(1), b: s.id, n: 3 + i * 2, last: now - i * 9 * MIN })),
    week: { used: 38, resets: now + 0.66 * 7 * 24 * 60 * MIN, at: now - MIN, up: 3, over: 42 },
    look: clouds ? { any: true, at: now - 3 * MIN - 5000, every: 600000 } : {},
  }
}

// ---- the scenes ----
// Each one gets the tools of `stageHand` below and leaves the crew fit for the next.
const ASKED = 'it asked a question', PERMIT = 'permission prompt'
const SCENES = {
  async mail(d) { // both on the left side
    const m = d.say('build-1', 'build-5', 'The shared header changed, pull first')
    await d.sleep(6)
    d.read(m)
    await d.sleep(1)
  },
  async mailfar(d) { // the coordinator is always on the right
    const m = d.say('lead-1', 'build-1', 'Take the date picker next')
    await d.sleep(6)
    d.read(m)
    await d.sleep(1)
  },
  async ask(d) {
    d.ask('build-1', ASKED)
    await d.sleep(8)
  },
  async answer(d) {
    d.answer('build-1')
    await d.sleep(8)
  },
  async turnback(d) {
    d.ask('build-7', PERMIT)
    await d.sleep(d.at ?? 1.5)
    d.answer('build-7')
    await d.sleep(7)
  },
  async mailline(d) { // to somebody at the door: it lands in the dark room's basket
    d.say('lead-1', 'build-3', 'Hold: build-2 has that file')
    await d.sleep(7)
  },
  async help(d) {
    const s = d.find('build-5'), flow = (...working) => ({ helpers: [], flows: [{ name: 'review', working, done: 4 - working.length }] })
    for (const crew of [flow('review:bugs', 'review:speed'), flow('review:bugs', 'review:speed', 'verify:bugs', 'verify:speed'), { helpers: ['Map the files'], flows: [] }, undefined]) {
      s.crew = crew
      d.show()
      await d.sleep(4)
    }
  },
  async close(d) {
    d.close('lead-2')
    await d.sleep(8)
  },
  async closeline(d) {
    d.close('build-4')
    await d.sleep(7)
  },
  async open(d) {
    const a = d.open()
    await d.sleep(5)
    const b = d.open()
    await d.sleep(0.8) // it goes on from the lift to its room, box and all
    d.answer(b)
    await d.sleep(6)
    d.say('lead-1', a, 'Note 31 is yours')
    d.answer(a)
    await d.sleep(8)
  },
  async three(d) {
    d.ask('build-1', ASKED, false)
    d.ask('build-6', 'dialog open', false)
    d.ask('build-9', PERMIT)
    await d.sleep(16)
    d.answer('build-6')
    await d.sleep(4)
    d.answer('build-1')
    await d.sleep(4)
    d.answer('build-9')
    await d.sleep(8)
  },
  async mailcloud(d) {
    d.say('lead-1', 'cloud-1', 'Start with the file list')
    await d.sleep(6)
  },
  async busiest(d) {
    const was = d.state.hub
    d.state.hub = d.find('build-2').id
    d.show()
    await d.sleep(6)
    d.state.hub = was
    d.show()
    await d.sleep(2)
  },
  async reopen(d) {
    const s = d.close('build-9')
    await d.sleep(1.8)
    d.state.sessions.push(Object.assign(s, { status: 'busy', since: Date.now(), started: Date.now(), asking: undefined }))
    d.show()
    await d.sleep(8)
  },
  async mailmany(d) {
    const sent = [['lead-1', 'build-1', 'Answer build-9 first'], ['build-2', 'lead-1', 'All tests pass on my side'], ['lead-1', 'build-5', 'Push what you have'], ['build-6', 'build-7', 'The import folders moved'], ['lead-1', 'build-8', 'Nothing more for today']].map((m) => d.say(...m))
    await d.sleep(9)
    sent.forEach(d.read)
    await d.sleep(1)
  },
  async clouds(d) { // one cloud through every state
    const c = d.find('cloud-1'), was = { ...c }, end = (verdict, more) => ({ state: 'idle', verdict, stopped: Date.now(), ...more })
    const states = [
      end('asked', { whom: 'you', gist: 'Which of the two layouts?' }), end('asked', { whom: 'tower', by: 'lead-1', gist: 'Which wording to keep?' }), end('paused', { gist: 'It started a check run.' }),
      end('stuck', { gist: 'It stopped on a usage limit.' }), end('done', { gist: 'Pushed its branch.' }), end(undefined), { state: 'unknown' }, { state: 'due', due: Date.now() + 9 * MIN }, { state: 'due', due: Date.now() - 9 * MIN }, was,
    ]
    for (const s of states) {
      for (const k of Object.keys(c)) if (!['id', 'name', 'link'].includes(k)) delete c[k]
      Object.assign(c, { at: Date.now() }, s)
      d.show()
      await d.sleep(3)
    }
  },
  async eight(d) {
    const crew = ['build-1', 'build-2', 'build-5', 'build-6', 'build-7', 'build-8', 'build-9'].slice(0, 8 - d.state.sessions.filter((s) => s.status === 'waiting').length)
    for (const [i, name] of crew.entries()) {
      d.ask(name, i % 2 ? PERMIT : ASKED)
      await d.sleep(2)
    }
    await d.sleep(10)
    for (const name of crew) {
      d.answer(name)
      await d.sleep(2)
    }
    await d.sleep(6)
  },
  async grow(d) { // the thirteenth room does not fit three floors of four
    for (let n = d.rooms(); n < 13; n++) {
      d.answer(d.open(false))
      await d.sleep(6)
    }
    await d.sleep(2)
  },
  async shrink(d) { // five minutes at his desk are five seconds here
    while (d.rooms() > 12) d.close('build-1')
    for (let i = 0; i < 10; i++) {
      await d.sleep(1)
      d.show()
    }
  },
  async fold(d) {
    const was = d.state.cloud, all = crowd(Date.now(), { clouds: 40 }).cloud
    for (const n of [20, 23, 29, 40]) {
      d.state.cloud = all.slice(0, n)
      d.show()
      await d.sleep(3)
    }
    await d.sleep(3)
    d.state.cloud = was
    d.show()
    await d.sleep(4)
  },
  async week(d) { // the coffee: calm, then ahead of the week, then nearly out
    const was = d.state.week
    for (const used of [55, 93, null]) {
      d.state.week = used ? { ...was, used, up: 6 } : was
      d.show()
      await d.sleep(4)
    }
  },
  async look(d) { // the man on the roof asks the cloud, and gets no answer once
    const was = d.state.look
    for (const look of [{ ...was, busy: true }, { ...was, failed: true }, { ...was, busy: true }, { ...was, at: Date.now() }]) {
      d.state.look = look
      d.show()
      await d.sleep(4)
    }
  },
  async steady(d) {
    for (let i = 0; i < 10; i++) {
      d.show()
      await d.sleep(1)
    }
  },
  async lost(d) {
    d.lost(true)
    await d.sleep(6)
    d.fresh() // in the loop the day starts over behind the dark
    d.show()
    await d.sleep(3)
  },
}
// where a scene starts when it runs alone, if that is not the crowded day
const ALONE = {
  answer: (s) => Object.assign(s.sessions.find((x) => x.name === 'build-1'), { status: 'waiting', waitingFor: ASKED, asked: true, since: Date.now() - 5000 }),
  open: (s) => { s.sessions = s.sessions.filter((x) => x.name !== 'lead-2' && x.name !== 'build-7') },
  shrink: (s) => Object.assign(s, crowd(Date.now(), { n: 13 })),
  clouds: (s) => { s.cloud.length = 5 },
}

function stageHand({ apply, sent, lost }, make, at) {
  let k = 100, opened = 0, now = make()
  const find = (x) => [...now.sessions, ...now.cloud].find((s) => s === x || s.name === x || s.id === x)
  const show = () => {
    const here = new Set([...now.sessions, ...now.cloud].map((x) => x.id)), both = (p) => here.has(p.a) && here.has(p.b)
    byName(now.sessions)
    apply(structuredClone({ ...now, pairs: now.pairs.filter(both), ties: now.ties.filter(both) }))
  }
  return {
    at, lost, find, show,
    get state() { return now },
    sleep: (s) => new Promise((done) => setTimeout(done, s * 1000)),
    fresh() { now = make(); opened = 0 },
    // everybody who has something to do has a room; so has everybody who was given one before
    rooms: () => now.sessions.filter((s) => s.talked || s.status !== 'idle').length,
    ask(who, waitingFor, tell = true) {
      Object.assign(find(who), { status: 'waiting', waitingFor, asked: waitingFor === ASKED || undefined, since: Date.now(), ready: false })
      if (tell) show()
    },
    answer(who) {
      Object.assign(find(who), { status: 'busy', waitingFor: undefined, asked: undefined, since: Date.now(), wrote: Date.now(), ready: false })
      show()
    },
    close(who) {
      const s = find(who) ?? now.sessions.find((x) => x.status === 'idle' && x.talked && x.id !== now.hub)
      now.sessions.splice(now.sessions.indexOf(s), 1)
      show()
      return s
    },
    open(tell = true) {
      const t = Date.now(), s = { id: uuid(++k), name: 'build-' + (12 + opened++), status: 'idle', since: t, started: t, folder: 'the-project', ready: true, talked: false }
      now.sessions.push(s)
      if (tell) show()
      return s
    },
    // one message, as the feed tells it: first a snapshot that holds it, then `sent`
    say(from, to, summary) {
      const a = find(from), b = find(to), cloud = b.id.startsWith('c:'), m = { id: 'm-' + ++k, at: Date.now(), from: a.name, to: b.name, summary, read: cloud }
      now.feed = [m, ...now.feed].slice(0, 12)
      now.total++
      for (const s of [a, b]) if (!s.id.startsWith('c:')) Object.assign(s, { said: (s.said ?? 0) + 1, talked: true, ready: false })
      if (!cloud) b.unread = (b.unread ?? 0) + 1
      else {
        let tie = now.ties.find((t) => t.a === a.id && t.b === b.id)
        if (!tie) now.ties.push((tie = { a: a.id, b: b.id, n: 0 }))
        Object.assign(tie, { n: tie.n + 1, last: m.at })
      }
      show()
      sent({ id: m.id, from: a.id, to: b.id })
      return m
    },
    read(m) {
      const s = find(m.to)
      m.read = true
      if (s?.unread) s.unread = s.unread - 1 || undefined
      show()
    },
  }
}

export function start(page, query) {
  const kind = query.get('demo'), scene = SCENES[query.get('scene')], count = (k, d) => (query.has(k) ? Number(query.get(k)) : d), full = kind === 'full'
  const make = () => {
    const state = crowd(Date.now(), { n: count('n', full ? 20 : 14), clouds: count('clouds', full ? 40 : 18), line: count('line', null) })
    if (scene) ALONE[query.get('scene')]?.(state)
    return state
  }
  const d = stageHand(page, make, query.has('at') ? Number(query.get('at')) : null)
  d.show()
  if (scene) return void d.sleep(2).then(() => scene(d))
  if (kind === '' && !['n', 'clouds', 'line', 'mail'].some((k) => query.has(k))) return void loop(d)
  const every = count('mail', kind === 'still' || d.state.sessions.length < 3 ? 0 : 7)
  if (!every) return
  const talk = TALK.filter(([, from, to]) => d.find(from) && d.find(to)) // the day over again, from its first message
  let turn = 0
  setInterval(async () => {
    const [, from, to, summary] = talk.at(-1 - (turn++ % talk.length)), m = d.say(from, to, summary)
    await d.sleep(5)
    d.read(m)
  }, every * 1000)
}
async function loop(d) {
  for (;;) for (const scene of Object.values(SCENES)) {
    await d.sleep(3)
    await scene(d)
  }
}
