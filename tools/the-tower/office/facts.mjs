// The facts, in the board's own words. Pure: it imports nothing and touches no page.
//
//   read(snap, { now, away })              the feed made ready to draw
//   card(facts, snap, ids, { now, away })  the lines of one card
//
// The functions with a name from ../index.html are copies of it. The board page wins: change it there first.
//
// STAND-IN (U2): read() is right for the crowded day. Still to do: every fold of a cloud state but "done", every
// card's rows, and the rest of the board's words for the cloud and the week.

const KNOWN = new Set(['busy', 'idle', 'waiting'])
const STALL_MS = 5 * 60000
const FOLD_AT = 4
const WEEK_MS = 7 * 24 * 3600000

const minutes = (since, now) => Math.floor(Math.max(0, now - since) / 60000)
function howLong(since, now) {
  const min = minutes(since, now)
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
function crewLines(s) {
  const lines = []
  for (const f of s.crew?.flows ?? []) lines.push('Workflow ' + f.name + ': ' + f.working.length + ' at work' + (f.done ? ', ' + f.done + ' done' : ''))
  const n = s.crew?.helpers.length ?? 0
  if (n) lines.push(n === 1 ? '1 helper at work' : n + ' helpers at work')
  return lines
}
const windowWords = (s) => (typeof s.pct !== 'number' ? '' : 'Window ' + Math.round(s.pct) + '%' + (s.pct >= 60 ? ', time to wrap' : ''))
const clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const asksYou = (c) => c.state === 'idle' && c.verdict === 'asked' && c.whom !== 'tower'
const isDone = (c) => c.state === 'idle' && c.verdict === 'done'
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many)

// ---- people ----
const ago = (since, now) => { // the wordings of a length of time, longest first
  const min = minutes(since, now)
  return min < 1 ? ['under a minute', 'under 1 min'] : min < 60 ? [min + ' min'] : [howLong(since, now), Math.floor(min / 60) + ' hr']
}
const askOf = (s) => (lookOf(s) !== 'waiting' ? null : s.asked || s.waitingFor === 'it asked a question' ? 'question' : s.waitingFor === 'permission prompt' ? 'permission' : 'other')

function person(s, snap, now) {
  const look = lookOf(s), mins = minutes(s.since, now), held = heldBy(s, now), wrap = s.pct >= 60, unread = s.unread ?? 0
  const agents = (s.crew?.flows ?? []).reduce((n, f) => n + f.working.length, 0), helpers = s.crew?.helpers.length ?? 0
  const t = ago(s.since, now), ask = askOf(s), busiest = s.id === snap.hub
  const waits = held ? { of: held.of, mins: minutes(held.at, now) } : null
  const state = look === 'ready' ? ['ready, first day', 'ready'] : look === 'waiting' ? ['gone up to you'] : look === 'busy' ? t.map((x) => 'working ' + x) : look === 'idle' ? t.map((x) => 'idle ' + x) : [s.status]
  const extras = []
  if (waits) extras.push([`waits for ${waits.of}, ${waits.mins} min`, `waits, ${waits.mins} min`])
  if (wrap) extras.push(['time to wrap'])
  if (unread) extras.push([unread + ' not read yet', unread + ' not read'])
  if (agents) extras.push([plural(agents, 'agent', 'agents') + ' helping', plural(agents, 'agent', 'agents')])
  if (helpers) extras.push([plural(helpers, 'helper', 'helpers')])
  if (busiest) extras.push(['busiest lately', 'busiest'])
  if (!s.said && look !== 'ready') extras.push(['no messages today'])
  const last = t.at(-1)
  return {
    id: s.id, name: s.name, look, status: s.status, since: s.since, mins, ask,
    pct: typeof s.pct === 'number' ? s.pct : null, wrap, unread, agents, helpers, waits,
    talked: Boolean(s.talked), busiest,
    slab: { state, extras },
    up: ask === 'permission' ? [...t.map((x) => 'wants your OK, ' + x), 'OK? ' + last, last]
      : ask === 'question' ? [...t.map((x) => 'asked you, ' + x), 'asked, ' + last, last]
      : [`${s.waitingFor || 'needs you'}, ${last}`, s.waitingFor || 'needs you', 'needs you'],
    label: [s.name, stateWords(s, now), held ? 'Waiting on ' + held.of : '', ...crewLines(s), windowWords(s), unread ? unread + ' unread' : ''].filter(Boolean).join(', '),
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
const KIND_WORDS = { working: 'working', due: 'to start', late: 'due', done: 'done', asksYou: 'asked you', asked: 'asked', paused: 'paused', stuck: 'stuck', stopped: 'stopped', unknown: 'not known' }
function cloudState(c, kind) {
  const when = c.stopped ? ' ' + clock(c.stopped) : ''
  if (kind === 'due') return ['starts ' + clock(c.due)]
  if (kind === 'late') return ['was due ' + clock(c.due)]
  if (kind === 'asksYou') return ['asked you' + when]
  if (kind === 'asked') return ['asked ' + (c.by ?? 'the quarterback') + when, 'asked ' + (c.by ?? 'the quarterback')]
  if (kind === 'stuck') return ['stuck' + (when && ' since' + when)]
  if (kind === 'stopped') return c.stopped ? ['stopped' + when + ', not read yet', 'stopped' + when] : ['idle']
  if (kind === 'unknown') return ['state not known']
  return [KIND_WORDS[kind] + (kind === 'working' ? '' : when)]
}
function sky(snap, now) {
  const all = snap.cloud ?? [], ties = snap.ties ?? [], name = (id) => snap.sessions.find((s) => s.id === id)?.name
  const one = (c) => {
    const kind = kindOf(c, now), mine = ties.filter((t) => t.b === c.id), maker = name(mine.find((t) => t.made)?.a)
    const lines = [maker ? [`${c.name} from ${maker}`, c.name] : [c.name], cloudState(c, kind), [c.at ? 'checked ' + howLong(c.at, now) + ' ago' : 'not checked yet']]
    const due = c.due ? new Date(c.due) : null
    return { key: c.id, ids: [c.id], count: 1, name: c.name, kind, clockAt: due && (kind === 'due' || kind === 'late') ? [due.getHours(), due.getMinutes()] : null, owners: mine.map((t) => t.a), lines, label: [c.name, 'in the cloud', lines[1][0], lines[2][0]].join(', '), link: c.link ?? null }
  }
  const pictures = all.map(one), done = pictures.filter((p) => p.kind === 'done')
  const fold = (list, kind) => {
    const oldest = Math.min(...all.filter((c) => list.some((p) => p.ids[0] === c.id) && c.at).map((c) => c.at)), lines = [[`${list.length} ${KIND_WORDS[kind]}`], [Number.isFinite(oldest) ? 'oldest check ' + howLong(oldest, now) + ' ago' : 'not checked yet'], []]
    return { key: 'fold:' + kind, ids: list.map((p) => p.ids[0]), count: list.length, name: lines[0][0], kind, clockAt: null, owners: [...new Set(list.flatMap((p) => p.owners))], lines, label: lines[0][0] + ' in the cloud, ' + lines[1][0], link: null }
  }
  if (done.length < FOLD_AT) return pictures.slice(0, 8)
  return [...pictures.filter((p) => p.kind !== 'done').slice(0, 7), fold(done, 'done')]
}

// ---- the rest of the building ----
const daysTo = (t, now) => Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000)
const dateWords = (t) => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
const dayWords = (t, now) => (daysTo(t, now) === 0 ? clock(t) + ' today' : daysTo(t, now) === 1 ? clock(t) + ' tomorrow' : dateWords(t) + ' at ' + clock(t))
function week(w, now) {
  if (!w) return null
  const gone = Math.min(100, Math.max(0, ((now - (w.resets - WEEK_MS)) / WEEK_MS) * 100)), ahead = w.used > gone
  const up = w.over >= 5 ? (w.up > 0 ? 'Up ' + plural(w.up, 'point', 'points') + ' in ' + w.over + ' min' : 'No rise in ' + w.over + ' min') : ''
  return {
    used: w.used, gone, mood: !ahead ? 'calm' : w.used >= 90 ? 'panic' : 'nervous',
    lines: [Math.round(w.used) + '% used', Math.round(gone) + '% of the week gone', up, 'Resets ' + (daysTo(w.resets, now) > 1 ? dateWords(w.resets) : dayWords(w.resets, now))],
    pace: ahead ? 'going faster than the week' : 'behind the week',
    label: 'Weekly limit, ' + Math.round(w.used) + '% used, resets ' + dayWords(w.resets, now),
  }
}
function look(k = {}, now, away) {
  const none = !k.any && !k.busy
  return {
    show: !none && !away, any: Boolean(k.any), busy: Boolean(k.busy), failed: k.failed === 'guard' ? 'guard' : k.failed ? 'cloud' : null,
    button: k.busy ? 'Asking the cloud' : 'Check now',
    words: none ? '' : (
      k.busy ? 'A stopped session’s closing words take about ten seconds each to read.'
      : k.failed === 'guard' ? 'Nothing was asked: the lookout’s guard did not pass its own check.'
      : k.failed ? 'The cloud did not answer the last look.'
      : k.at ? 'The board asked the cloud ' + howLong(k.at, now) + ' ago.'
      : 'The board has not asked the cloud yet.') + (away ? ' Check now works at the laptop only.' : ''),
  }
}

export function read(snap, { now, away }) {
  const people = snap.sessions.map((s) => person(s, snap, now)), here = people.filter((p) => p.look === 'waiting').length, cloud = (snap.cloud ?? []).filter(asksYou).length, n = here + cloud
  return {
    away, people, sky: sky(snap, now),
    need: { n, cloud, big: !n ? 'Nobody needs you' : n === 1 ? '1 needs you' : n + ' need you', small: cloud ? (cloud === n ? (n === 1 ? 'in the cloud' : 'all in the cloud') : cloud + ' of them in the cloud') : !people.length ? 'No sessions are open on this laptop' : '' },
    title: (n ? `(${n}) ` : '') + 'The Office',
    log: { total: snap.total, rows: snap.feed.map((m) => ({ id: m.id, at: m.at, time: clock(m.at), from: m.from, to: m.to, text: m.summary ?? '', tag: !m.read ? 'not read yet' : m.asks === 'open' ? 'not answered yet' : '' })) },
    week: week(snap.week, now), look: look(snap.look, now, away),
  }
}

export function card(facts, snap, ids, { now, away }) {
  if (ids[0] === 'week') return facts.week ? [{ t: 'h3', text: 'This week’s limit' }, { t: 'lead', text: facts.week.lines[0] }] : []
  if (ids.length > 1) return ids.map((id) => ({ t: 'item', id, text: [...snap.sessions, ...(snap.cloud ?? [])].find((x) => x.id === id)?.name ?? '' }))
  const it = facts.people.find((p) => p.id === ids[0]) ?? facts.sky.find((c) => c.ids.includes(ids[0]))
  return it ? [{ t: 'h3', text: it.name }, { t: 'lead', text: it.label }] : []
}
