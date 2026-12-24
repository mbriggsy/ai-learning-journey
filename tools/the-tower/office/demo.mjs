// A made-up crew, so the page can be looked at, tested and pictured without showing a real session. It touches no page
// when it is imported, so Node reads it too: office-check.mjs --serve sends the crowded day as its feed.
//
//   crowd(now, { n, clouds, line })     one snapshot, shaped exactly like the feed's. With no counts it is the crowded
//                                       day: 14 sessions (11 with a room, 3 in the break room), 18 clouds, 2 in line.
//   start({ apply, sent, lost }, query) runs what the address asks for:
//       ?demo          the crowded day, and a message now and then
//       ?demo=still    the crowded day, and nothing happens
//       ?demo=full     20 sessions and 40 clouds
//       &n=6 &clouds=0 &line=3   any other crowd; &mail=30 sends one message every 30 seconds
//
// STAND-IN (U3): the script of scenes (?demo&scene=<name>) is not written yet.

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
  if (clouds >= 40) { // 24 done, 6 stopped, 3 working, 2 due, 2 paused, 1 stuck, 1 asked, 1 asks him
    cloud.push(c(6, 'running'), c(7, 'running'), c(8, 'due', { due: now - 40 * MIN }), over(9, 'paused', 60, 'It waits for a run.'), over(10, 'asked', 5, 'Which of the two layouts?', { whom: 'you' }))
    for (let i = 11; i <= 16; i++) cloud.push(c(i, 'idle', { stopped: now - i * 11 * MIN }))
  }
  while (cloud.length < clouds) cloud.push(done(cloud.length + 1))
  cloud.length = clouds
  const tie = (a, i, made) => ({ a: uuid(a), b: 'c:trig_demo' + i, n: made ? 0 : 1, last: now - 20 * MIN, ...(made ? { made: true } : {}) })
  const ties = [tie(2, 1, true), tie(1, 2, true), tie(1, 3, false), tie(7, 4, true), tie(3, 5, true), tie(1, 6, true)].filter((t) => sessions.some((s) => s.id === t.a) && cloud.some((x) => x.id === t.b))
  const texts = ['Hold: build-2 has that file', 'Pictures are in the record folder', 'Two checks failed, fixing them', 'Take the county picker next', 'Note 30 is built and live', 'Done, pushed, nothing waiting']
  const pairs = [['lead-1', 'build-5'], ['lead-1', 'cloud-1'], ['build-1', 'lead-1'], ['lead-1', 'build-3'], ['build-6', 'lead-1'], ['build-2', 'lead-1']]
  const feed = n ? Array.from({ length: 12 }, (_, i) => ({ id: 'm-' + (12 - i), at: now - (2 + i * 7) * MIN, from: pairs[i % 6][0], to: pairs[i % 6][1], summary: texts[i % 6], read: i !== 0, ...(i === 5 ? { asks: 'open' } : {}) })) : []
  return {
    sessions: byName(sessions), hub: n ? uuid(1) : null, total: n ? 45 : 0, feed, cloud, ties,
    pairs: sessions.slice(1, 7).map((s, i) => ({ a: uuid(1), b: s.id, n: 3 + i * 2, last: now - i * 9 * MIN })),
    week: { used: 38, resets: now + 0.66 * 7 * 24 * 60 * MIN, at: now - MIN, up: 3, over: 42 },
    look: clouds ? { any: true, at: now - 3 * MIN - 5000, every: 600000 } : {},
  }
}

export function start({ apply, sent }, query) {
  const kind = query.get('demo'), count = (k, d) => (query.has(k) ? Number(query.get(k)) : d), full = kind === 'full'
  const state = crowd(Date.now(), { n: count('n', full ? 20 : 14), clouds: count('clouds', full ? 40 : 18), line: count('line', null) })
  apply(structuredClone(state))
  const every = count('mail', kind === 'still' || state.sessions.length < 3 ? 0 : 7)
  if (!every) return
  let k = 100
  setInterval(() => {
    const [a, b] = k % 2 ? [uuid(1), uuid(3)] : [uuid(2), uuid(1)], who = (id) => state.sessions.find((s) => s.id === id)
    const m = { id: 'm-' + ++k, at: Date.now(), from: who(a).name, to: who(b).name, summary: k % 2 ? 'Two checks failed, fixing them' : 'Take the county picker next', read: true }
    state.feed = [m, ...state.feed].slice(0, 12)
    state.total++
    apply(structuredClone(state))
    sent({ id: m.id, from: a, to: b })
  }, every * 1000)
}
