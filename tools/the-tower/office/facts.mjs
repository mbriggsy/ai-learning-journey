// The facts, in the board's own words. Pure: it imports nothing and touches no page.
//
//   read(snap, { now, away })        the feed made ready to draw
//   card(facts, ids, { now, away })  the lines of one card
//
// The first part is copied from ../index.html, under the same names, with the clock handed in as `now`. The board page
// wins: change a rule or a word there first, then here. office-check.mjs holds the two pages together.

const KNOWN = new Set(['busy', 'idle', 'waiting'])
const STALL_MS = 5 * 60000
const FOLD_AT = 4
const WEEK_MS = 7 * 24 * 3600000
const PICTURES = 8 // the most the sky holds
const LATELY = 3 * 3600000 // the board looks this far back for the busiest, and at the whole day when nobody wrote in that time
const LONGEST = 300 // letters. The longest summary seen is 72, and the board cuts a cloud's closing words at 200

// ---- the board's rules and words ----
function howLong(since, now) {
  const min = Math.floor(Math.max(0, now - since) / 60000)
  if (min < 1) return 'under a minute'
  if (min < 60) return min + ' min'
  return Math.floor(min / 60) + ' hr ' + (min % 60) + ' min'
}
const lookOf = (s) => (s.ready ? 'ready' : KNOWN.has(s.status) ? s.status : 'unknown')
function stateWords(s, now) {
  const look = lookOf(s)
  if (look === 'ready') return 'Ready'
  if (look === 'waiting') return 'Needs you: ' + (s.waitingFor || 'waiting')
  if (look === 'busy') return 'Working, ' + howLong(s.since, now)
  if (look === 'idle') return 'Idle, ' + howLong(s.since, now)
  return s.status
}
const heldBy = (s, now) => (s.asking ?? []).filter((x) => now - x.at >= STALL_MS).sort((x, y) => x.at - y.at)[0]
const heldWords = (s, now) => (heldBy(s, now) ? 'Waiting on ' + heldBy(s, now).of : '')
function crewLines(s) {
  const lines = []
  for (const f of s.crew?.flows ?? []) lines.push('Workflow ' + f.name + ': ' + f.working.length + ' at work' + (f.done ? ', ' + f.done + ' done' : ''))
  const n = s.crew?.helpers.length ?? 0
  if (n) lines.push(n === 1 ? '1 helper at work' : n + ' helpers at work')
  return lines
}
const crewCount = (s) => (s.crew ? s.crew.helpers.length + s.crew.flows.reduce((n, f) => n + f.working.length, 0) : 0)
const windowWords = (s) => (typeof s.pct !== 'number' ? '' : 'Window ' + Math.round(s.pct) + '%' + (s.pct >= 60 ? ', time to wrap' : ''))
const sessionLabel = (s, now) => [s.name, stateWords(s, now), heldWords(s, now), ...crewLines(s), windowWords(s), s.unread ? s.unread + ' unread' : ''].filter(Boolean).join(', ')
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many)

const clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const asksYou = (c) => c.state === 'idle' && c.verdict === 'asked' && c.whom !== 'tower'
const isDone = (c) => c.state === 'idle' && c.verdict === 'done'
const VERDICT = { done: 'Done', paused: 'Paused', stuck: 'Stuck' }
function cloudWords(c, now) {
  const checked = c.at ? 'checked ' + howLong(c.at, now) + ' ago' : 'not checked yet'
  if (c.state === 'running') return 'Working, ' + checked
  if (c.state === 'idle' && c.verdict) {
    if (asksYou(c)) return 'Needs you: it asked a question, ' + checked
    const when = c.stopped ? ' ' + clock(c.stopped) : ''
    if (c.verdict === 'asked') return 'Asked ' + (c.by ?? 'the quarterback') + when + ', ' + checked
    return (VERDICT[c.verdict] ?? 'Stopped') + when + ', ' + checked
  }
  if (c.state === 'idle') return (c.stopped ? 'Stopped ' + clock(c.stopped) : 'Idle') + ', ' + checked
  if (c.state === 'due' && c.due) return (c.due > now ? 'Starts ' : 'Was due ') + clock(c.due) + ', ' + checked
  return 'State not known, ' + checked
}
const cloudLabel = (c, now) => c.name + ', in the cloud, ' + cloudWords(c, now)

const daysTo = (t, now) => Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000)
const dateWords = (t) => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
const dayWords = (t, now) => (daysTo(t, now) === 0 ? clock(t) + ' today' : daysTo(t, now) === 1 ? clock(t) + ' tomorrow' : dateWords(t) + ' at ' + clock(t))
const weekGone = (w, now) => Math.min(100, Math.max(0, ((now - (w.resets - WEEK_MS)) / WEEK_MS) * 100))
function weekFullAt(w, now) {
  if (!(w.over >= 20) || !(w.up > 0)) return null
  return now + ((100 - w.used) / (w.up / w.over)) * 60000
}

// ---- people: the office's own short wordings, each a list from the longest to the shortest ----
const minutes = (since, now) => Math.floor(Math.max(0, now - since) / 60000)
const spans = (since, now) => {
  const min = minutes(since, now)
  return min < 1 ? ['under a minute', 'under 1 min'] : min < 60 ? [min + ' min'] : [howLong(since, now), Math.floor(min / 60) + ' hr']
}
// "working 4 min". In its first minute the word alone is the shortest: there is no number yet to lose.
const forNow = (word, since, now) => [...spans(since, now).map((t) => word + ' ' + t), ...(minutes(since, now) < 1 ? [word] : [])]

function askOf(s) {
  if (lookOf(s) !== 'waiting') return null
  return s.asked || s.waitingFor === 'it asked a question' ? 'question' : s.waitingFor === 'permission prompt' ? 'permission' : 'other'
}
function upWords(s, ask, now) {
  const long = minutes(s.since, now) >= 60, t = minutes(s.since, now) < 1 ? ['just now'] : spans(s.since, now), last = t.at(-1)
  if (ask === 'permission') return [...t.map((x) => 'wants your OK, ' + x), 'OK? ' + last, last]
  if (ask === 'question') return [...t.map((x) => (x === 'just now' ? 'asked you just now' : 'asked you, ' + x)), 'asked' + (last === 'just now' ? ' ' : ', ') + last, last]
  const words = s.waitingFor || 'needs you'
  return [...t.map((x) => words + ', ' + x), words, ...(words === 'needs you' ? [] : ['needs you']), ...(long ? [last] : [])]
}

function person(s, snap, now) {
  const look = lookOf(s), held = heldBy(s, now), wrap = s.pct >= 60, unread = s.unread ?? 0, ask = askOf(s), busiest = s.id === snap.hub
  const agents = (s.crew?.flows ?? []).reduce((n, f) => n + f.working.length, 0), helpers = s.crew?.helpers.length ?? 0
  const state = look === 'ready' ? ['ready, first day', 'ready'] : look === 'waiting' ? ['gone up to you'] : look === 'busy' ? forNow('working', s.since, now) : look === 'idle' ? forNow('idle', s.since, now) : [String(s.status)]
  const extras = []
  if (held) extras.push([...spans(held.at, now).map((t) => `waits for ${held.of}, ${t}`), 'waits, ' + spans(held.at, now).at(-1)])
  if (wrap) extras.push(['time to wrap'])
  if (unread) extras.push([unread + ' not read yet', unread + ' not read'])
  if (agents) extras.push([plural(agents, 'agent', 'agents') + ' helping', plural(agents, 'agent', 'agents')])
  if (helpers) extras.push([plural(helpers, 'helper', 'helpers')])
  if (busiest) extras.push([now - (snap.feed[0]?.at ?? 0) < LATELY ? 'busiest lately' : 'busiest today', 'busiest'])
  if (!s.said && look !== 'ready') extras.push(['no messages today'])
  return {
    id: s.id, name: s.name, look, status: s.status, since: s.since, mins: minutes(s.since, now), ask,
    pct: typeof s.pct === 'number' ? s.pct : null, wrap, unread, agents, helpers,
    waits: held ? { of: held.of, mins: minutes(held.at, now) } : null,
    talked: Boolean(s.talked), busiest, slab: { state, extras }, up: ask ? upWords(s, ask, now) : [], label: sessionLabel(s, now),
  }
}

// ---- the cloud ----
function kindOf(c, now) {
  if (c.state === 'running') return 'working'
  if (c.state === 'due' && c.due) return c.due > now ? 'due' : 'late'
  if (c.state !== 'idle') return 'unknown'
  if (isDone(c)) return 'done'
  if (c.verdict === 'asked') return asksYou(c) ? 'asksYou' : 'asked'
  return c.verdict === 'paused' || c.verdict === 'stuck' ? c.verdict : 'stopped'
}
function cloudState(c, kind) {
  const when = c.stopped ? ' ' + clock(c.stopped) : '', by = c.by ?? 'the quarterback'
  if (kind === 'working') return ['working']
  if (kind === 'due') return ['starts ' + clock(c.due)]
  if (kind === 'late') return ['was due ' + clock(c.due)]
  if (kind === 'asksYou') return ['asked you' + when]
  if (kind === 'asked') return ['asked ' + by + when, 'asked ' + by]
  if (kind === 'stuck') return ['stuck' + (when && ' since' + when)]
  if (kind === 'stopped') return c.stopped ? ['stopped' + when + ', not read yet', 'stopped' + when] : ['idle']
  return kind === 'unknown' ? ['state not known'] : [kind + when] // done and paused
}
const one = (snap, now) => (c) => {
  const kind = kindOf(c, now), mine = (snap.ties ?? []).filter((t) => t.b === c.id), due = kind === 'due' || kind === 'late' ? new Date(c.due) : null
  const maker = snap.sessions.find((s) => mine.some((t) => t.made && t.a === s.id))?.name
  return {
    key: c.id, ids: [c.id], count: 1, name: c.name, kind, clockAt: due && [due.getHours(), due.getMinutes()], owners: [...new Set(mine.map((t) => t.a))],
    lines: [[...(maker ? [`${c.name} from ${maker}`] : []), c.name], cloudState(c, kind), c.at ? spans(c.at, now).map((t) => `checked ${t} ago`) : ['not checked yet']],
    label: cloudLabel(c, now), link: c.link ?? null, at: c.at,
  }
}
const FOLD_WORDS = {
  done: ['done'], stopped: ['idle, not read yet', 'idle'], unknown: ['state not known', 'not known'], due: ['not started yet', 'not started'], paused: ['paused'], working: ['working'],
  asked: ['asked another session', 'asked'], stuck: ['stuck'], asksYou: ['asked you'], cannot: ['we cannot tell'],
}
function fold(list, what) {
  const words = FOLD_WORDS[what].map((w) => `${list.length} ${w}`), at = list.map((p) => p.at).filter(Boolean), blank = list.length - at.length
  const kind = what === 'cannot' ? 'unknown' : what === 'due' && list.some((p) => p.kind === 'late') ? 'late' : what
  return { key: 'fold:' + what, ids: list.flatMap((p) => p.ids), count: list.length, name: words[0], kind, clockAt: null, owners: [...new Set(list.flatMap((p) => p.owners))], lines: [words, at, blank], label: '', link: null }
}
// The oldest look at any of them; when some were never looked at, a line of its own says so.
function foldWords(p, now) {
  const [words, at, blank] = p.lines, oldest = at.length ? ['oldest check', 'oldest'].flatMap((what) => spans(Math.min(...at), now).map((t) => `${what} ${t} ago`)) : ['not checked yet'], rest = blank && at.length ? [blank + ' not checked yet'] : []
  return { ...p, lines: [words, oldest, rest], label: [words[0] + ' in the cloud', oldest[0], ...rest].join(', ') }
}
// "The fold rule for clouds": done ones first, then one state at a time, only until eight pictures are enough.
function sky(snap, now) {
  let list = (snap.cloud ?? []).map(one(snap, now))
  const gather = (what, kinds = [what], least = 2) => {
    const those = list.filter((p) => kinds.includes(p.kind))
    if (sumOf(those) < least || those.length < 2) return
    const flat = those.flatMap((p) => p.parts ?? [p]), it = { ...fold(flat, what), parts: flat }, first = list.indexOf(those[0])
    list = list.flatMap((p, i) => (i === first ? [it] : those.includes(p) ? [] : [p]))
  }
  gather('done', ['done'], FOLD_AT)
  const next = [['done'], ['stopped'], ['unknown'], ['due', ['due', 'late']], ['paused'], ['working'], ['asked'], ['stuck'], ['asksYou'], ['cannot', ['stopped', 'unknown']]]
  for (const [what, kinds] of next) if (list.length > PICTURES) gather(what, kinds)
  return list.map(({ parts, at, ...p }) => (parts ? foldWords(p, now) : p))
}
const sumOf = (list) => list.reduce((n, p) => n + p.count, 0)

// ---- the rest of the building ----
function week(w, now) {
  if (!w) return null
  const gone = weekGone(w, now), ahead = w.used > gone
  const up = w.over >= 5 ? (w.up > 0 ? 'Up ' + plural(w.up, 'point', 'points') + ' in ' + w.over + ' min' : 'No rise in ' + w.over + ' min') : ''
  return {
    used: w.used, gone, mood: !ahead ? 'calm' : w.used >= 90 ? 'panic' : 'nervous',
    lines: [Math.round(w.used) + '% used', Math.round(gone) + '% of the week gone', up, 'Resets ' + (daysTo(w.resets, now) > 1 ? dateWords(w.resets) : dayWords(w.resets, now))],
    pace: ahead ? 'going faster than the week' : 'behind the week',
    label: 'Weekly limit, ' + Math.round(w.used) + '% used, resets ' + dayWords(w.resets, now),
  }
}
function look(k, now, away) {
  const none = !k.any && !k.busy
  return {
    show: !none && !away, any: Boolean(k.any), busy: Boolean(k.busy), failed: none || !k.failed ? null : k.failed === 'guard' ? 'guard' : 'cloud',
    button: k.busy ? 'Asking the cloud' : 'Check now',
    words: none ? '' : (
      k.busy ? 'A stopped session’s closing words take about ten seconds each to read.'
      : k.failed === 'guard' ? 'Nothing was asked: the lookout’s guard did not pass its own check.'
      : k.failed ? 'The cloud did not answer the last look.'
      : k.at ? 'The board asked the cloud ' + howLong(k.at, now) + ' ago.'
      : 'The board has not asked the cloud yet.') + (away ? ' Check now works at the laptop only.' : ''),
  }
}
const tagOf = (m) => [m.read ? '' : 'not read yet', m.asks === 'open' ? 'not answered yet' : ''].filter(Boolean).join(', ')

// A name or a summary can be of any length, and thousands of letters hang a page that measures and lays them out. They
// are cut here, once, before anything reads them, and never through the middle of an emoji.
const short = (snap) => JSON.parse(JSON.stringify(snap), (_, v) => (typeof v === 'string' && v.length > LONGEST ? v.slice(0, LONGEST - 1).replace(/[\uD800-\uDBFF]$/, '') + '…' : v))

export function read(whole, { now, away }) {
  const snap = short(whole)
  const people = snap.sessions.map((s) => person(s, snap, now)), cloud = (snap.cloud ?? []).filter(asksYou).length, n = people.filter((p) => p.look === 'waiting').length + cloud
  const inCloud = !cloud ? '' : cloud < n ? cloud + ' of them in the cloud' : n === 1 ? 'in the cloud' : 'all in the cloud'
  return {
    snap, away, people, sky: sky(snap, now),
    need: { n, cloud, big: !n ? 'Nobody needs you' : n === 1 ? '1 needs you' : n + ' need you', small: inCloud || (people.length ? '' : 'No sessions are open on this laptop') },
    title: (n ? `(${n}) ` : '') + 'The Office',
    log: { total: snap.total, rows: snap.feed.map((m) => ({ id: m.id, at: m.at, time: clock(m.at), from: m.from, to: m.to, text: m.summary || '', tag: tagOf(m) })) },
    week: week(snap.week, now), look: look(snap.look ?? {}, now, away),
  }
}

// ---- the cards ----
// The board's own strip, line for line. It speaks of a lamp and a bar; here they are a person, a cloud and an urn.
const row = (label, value) => { const values = [].concat(value ?? []).filter((v) => v !== ''); return values.length ? [{ t: 'row', label, values }] : [] }
const few = (list) => (list.length > 3 ? [...list.slice(0, 3), 'and ' + (list.length - 3) + ' more'] : list)
const item = (text, more) => ({ t: 'item', text, ...more })
const NAMES = 9, CLOUDS = 8 // the most lines its two lists take

function sessionCard(s, snap, now, away) {
  const look = lookOf(s), cloud = snap.cloud ?? [], nameOf = (id) => [...snap.sessions, ...cloud].find((x) => x.id === id)?.name
  const out = [{ t: 'h3', text: s.name }, { t: 'lead', text:
    look === 'ready' ? 'Ready. Open, and not given a turn yet.'
    : look === 'waiting' ? 'Needs you: ' + (s.waitingFor || 'waiting') + '. Waiting ' + howLong(s.since, now) + '.'
    : look === 'busy' ? 'Working for ' + howLong(s.since, now) + ', in one turn.'
    : look === 'idle' ? 'Idle for ' + howLong(s.since, now) + '.'
    : s.status }]
  if (s.asked) out.push({ t: 'cap', text: 'Its last words to you were a question.' })
  if (typeof s.pct === 'number') out.push(
    { t: 'gauge', label: 'Window', text: Math.round(s.pct) + '% full' + (s.pct >= 60 ? ', time to wrap' : ''), pct: s.pct },
    { t: 'cap', text: 'The mark on the bar is the wrap line, at 60%.' })
  out.push(
    ...row('Last wrote', s.wrote ? howLong(s.wrote, now) + ' ago, it or a helper' : ''),
    ...row('Open for', s.started ? howLong(s.started, now) : ''),
    ...row('Folder', s.folder),
    ...row('Messages', s.said ? s.said + ' today' + (s.unread ? ', ' + s.unread + ' not read yet' : '') : 'None today'),
    ...row('Asked', few((s.asking ?? []).map((a) => a.of + ', ' + howLong(a.at, now) + ' ago, no answer yet'))),
    ...row('Asked by', few((s.owes ?? []).map((a) => a.by + ', ' + howLong(a.at, now) + ' ago, not answered yet'))))
  const talks = (snap.pairs ?? []).filter((p) => p.a === s.id || p.b === s.id).sort((x, y) => y.n - x.n)
  out.push(...row('Talks with', [...talks.slice(0, 4).map((p) => nameOf(p.a === s.id ? p.b : p.a) + ', ' + p.n), ...(talks.length > 4 ? ['and ' + (talks.length - 4) + ' more'] : [])]))

  const flows = s.crew?.flows ?? [], helpers = s.crew?.helpers ?? []
  if (flows.length || helpers.length) {
    out.push({ t: 'h4', text: plural(crewCount(s), 'helper', 'helpers') + ' at work' })
    let room = NAMES
    for (const f of flows) {
      out.push(item('Workflow ' + f.name + ': ' + f.working.length + ' at work' + (f.done ? ', ' + f.done + ' done' : '')), ...f.working.slice(0, room).map((x) => item(x)))
      if (f.working.length > room) out.push(item('and ' + (f.working.length - room) + ' more'))
      room = Math.max(0, room - f.working.length)
    }
    out.push(...helpers.slice(0, room).map((x) => item(x)))
    if (helpers.length > room) out.push(item('and ' + plural(helpers.length - room, 'more helper', 'more helpers')))
  }
  const mine = (snap.ties ?? []).filter((t) => t.a === s.id)
  if (mine.length) {
    out.push({ t: 'h4', text: plural(mine.length, 'cloud session', 'cloud sessions') + ' it started, checked or wrote to' })
    for (const t of mine.slice(0, CLOUDS)) {
      const c = cloud.find((x) => x.id === t.b)
      if (c) out.push(item(c.name, { small: cloudWords(c, now), id: c.id }))
    }
    if (mine.length > CLOUDS) out.push(item('and ' + (mine.length - CLOUDS) + ' more'))
  }
  if (!away) out.push({ t: 'cap', text: 'Double-click the person to go to its terminal tab.' })
  return out
}

function cloudLead(c) {
  const at = c.stopped ? ' at ' + clock(c.stopped) : ''
  if (asksYou(c)) return 'A cloud session. Needs you: it asked a question' + at + '.'
  if (c.verdict === 'asked') return 'A cloud session. It asked ' + (c.by ?? 'the quarterback') + ' a question' + at + ', and waits for the answer.'
  if (c.verdict === 'done') return 'A cloud session. Done' + at + ': its closing words say the job is finished.'
  if (c.verdict === 'paused') return 'A cloud session. Paused' + at + ': it says it will go on by itself when a run it started returns.'
  return 'A cloud session. Stuck' + at + ': it stopped on an error or a limit and is not going on.'
}
function cloudCard(c, snap, now, away) {
  const mine = (snap.ties ?? []).filter((t) => t.b === c.id), nameOf = (id) => snap.sessions.find((s) => s.id === id)?.name, every = snap.look?.every
  const out = [{ t: 'h3', text: c.name }, { t: 'lead', text:
    c.state === 'running' ? 'A cloud session. Working when last checked.'
    : c.state === 'idle' && c.verdict ? cloudLead(c)
    : c.state === 'idle' ? (c.stopped ? 'A cloud session. It stopped at ' + clock(c.stopped) + '. Its closing words are not read yet, so the board cannot say whether it finished or is waiting on you.' : 'A cloud session. Idle when last checked.')
    : c.state === 'due' && c.due ? (c.due > now ? 'A cloud task. It starts at ' : 'A cloud task. It was due to start at ') + clock(c.due) + '.'
    : 'A cloud session. Nothing here has checked its state today.' }]
  if (c.state === 'idle' && c.gist) out.push({ t: 'gist', text: c.gist })
  out.push(
    ...row('Checked', c.at ? howLong(c.at, now) + ' ago, at ' + clock(c.at) : 'Not yet'),
    ...row('Words read', c.state === 'idle' && c.read ? howLong(c.read, now) + ' ago' : ''),
    ...row('Started by', mine.filter((t) => t.made).map((t) => nameOf(t.a))),
    ...row('Written to by', mine.filter((t) => t.n).map((t) => nameOf(t.a) + ', ' + plural(t.n, 'message', 'messages'))),
    { t: 'cap', text: c.id.startsWith('c:n:')
      ? 'This one is not a scheduled task, so Check now cannot ask the cloud about it. The picture shows what a session on this laptop last saw.'
      : c.state === 'due' && c.due > now ? 'It has not started, so there is nothing to ask the cloud yet.'
      : every ? 'This is what the cloud said the last time it was asked. The board asks every ' + Math.round(every / 60000) + ' min while cloud work is live, and when you press Check now.'
      : 'This is what the cloud said the last time it was asked, so this picture can be behind. ' + (away ? 'Check now works at the laptop only.' : 'Press Check now, on the roof, to ask again.') })
  if (c.link) out.push({ t: 'cap', text: 'Double-click the cloud to open its page in Claude.' })
  return out
}
function weekCard(w, now) {
  const gone = weekGone(w, now), full = weekFullAt(w, now)
  return [
    { t: 'h3', text: 'This week’s limit' }, { t: 'lead', text: Math.round(w.used) + '% used. It resets ' + dayWords(w.resets, now) + '.' },
    ...row('Week gone', Math.round(gone) + '%, the mark on the urn'),
    ...row('Pace', w.used > gone ? 'Ahead of the week: the urn is past the mark' : 'Behind the week: the urn is short of the mark'),
    ...row('Lately', w.over >= 5 ? (w.up > 0 ? 'Up ' + plural(w.up, 'point', 'points') + ' in the last ' + w.over + ' min' : 'No rise in the last ' + w.over + ' min') : 'The board has only just started watching'),
    ...row('At that rate', full === null ? (w.over >= 20 ? 'It lasts until the reset' : 'Not known yet. The board needs 20 minutes of readings.') : full < w.resets ? 'Full about ' + dayWords(full, now) : 'It lasts until the reset'),
    ...row('Read', w.at ? howLong(w.at, now) + ' ago' : ''),
    { t: 'cap', text: 'This is the figure in Claude Code’s status bar. The board reads it from the file the status bar writes, so it is as new as the last time any session’s bar refreshed.' },
  ]
}

export function card(facts, ids, { now, away }) {
  const { snap } = facts
  if (ids[0] === 'week') return snap.week ? weekCard(snap.week, now) : []
  const cloud = snap.cloud ?? [], s = snap.sessions.find((x) => x.id === ids[0]), c = cloud.find((x) => x.id === ids[0])
  if (ids.length > 1) { // a folded cloud, or the bunch at the end of the line: everybody in it, each one a door
    const picture = facts.sky.find((p) => p.count > 1 && p.ids.includes(ids[0])), all = s ? snap.sessions : cloud
    const names = ids.map((id) => all.find((x) => x.id === id)).filter(Boolean)
    return [{ t: 'h3', text: s ? names.length + (names.length === 1 ? ' more needs you' : ' more need you') : (picture?.name ?? names.length) + ' in the cloud' },
      ...names.map((x) => item(x.name, { small: s ? stateWords(x, now) + ', ' + howLong(x.since, now) : cloudWords(x, now), id: x.id }))]
  }
  return s ? sessionCard(s, snap, now, away) : c ? cloudCard(c, snap, now, away) : []
}
