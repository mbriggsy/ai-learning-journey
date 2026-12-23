// End-to-end check of the board against made-up sessions:   node tools/the-tower/check.mjs
// It builds a made-up ~/.claude in the temp folder, starts a second board on port 9011 against it, writes messages into
// the made-up transcripts while that board runs, and reads what the page would be sent.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const board = fileURLToPath(new URL('./board.mjs', import.meta.url))
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tower-sim-'))
const PORT = 9011
fs.mkdirSync(path.join(home, 'sessions'))
fs.mkdirSync(path.join(home, 'projects', 'C--sim'), { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000002', C = 'cccccccc-0000-4000-8000-000000000003', D = 'dddddddd-0000-4000-8000-000000000004'
const pipe = (x) => `\\\\.\\pipe\\LOCAL\\cc-msg-${x.repeat(32)}`
const session = (file, sid, name, status, x, at = Date.now() - 6e4) =>
  fs.writeFileSync(path.join(home, 'sessions', file), JSON.stringify({ pid: process.pid, sessionId: sid, cwd: 'C:\\sim', name, status, startedAt: Date.now() - 6e5, statusUpdatedAt: at, updatedAt: Date.now(), messagingSocketPath: pipe(x) }))
session('1.json', A, 'sim-a', 'busy', 'a')
session('2.json', B, 'sim-b', 'idle', 'b')
session('3.json', C, 'sim-fresh', 'idle', 'c') // no transcript: should read as ready
session('4.json', D, 'sim-old', 'idle', 'd') // its transcript was last written two days ago
fs.writeFileSync(path.join(home, 'sessions', '1.' + 'f'.repeat(64) + '.key'), 'never read')
fs.writeFileSync(path.join(home, 'sessions', '9.json'), '{"pid": 999999, "sessionId": "dead", "name": "dead-pid"') // half-written AND dead
const tp = (sid) => path.join(home, 'projects', 'C--sim', sid + '.jsonl')
const now = () => new Date().toISOString()
const add = (sid, obj) => fs.appendFileSync(tp(sid), JSON.stringify(obj) + '\n')
// the last line of a turn, and a line he typed
const ends = (sid, text, at = now()) => add(sid, { type: 'assistant', timestamp: at, sessionId: sid, message: { role: 'assistant', stop_reason: 'end_turn', usage: { input_tokens: 1000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, content: [{ type: 'text', text }] } })
const typed = (sid) => add(sid, { type: 'user', timestamp: now(), sessionId: sid, message: { role: 'user', content: 'PRIVATE BODY' }, origin: { kind: 'human' }, promptSource: 'typed' })
const call = (sid, id, to) => add(sid, { type: 'assistant', timestamp: now(), sessionId: sid, message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'SendMessage', input: { to, summary: 'summary of ' + id, message: 'PRIVATE BODY' } }] } })
const result = (sid, id, msg) => ({ type: 'user', timestamp: now(), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text: 'ok' }] }] }, toolUseResult: { success: true, msg_id: msg } })
const origin = (fromSid, name, msg) => ({ kind: 'peer', from: 'uds:' + pipe(fromSid[0]), msg_id: msg, name, body: 'PRIVATE BODY' })

// history, before the board starts: one message a -> b, delivered; plus a housekeeping line that only LOOKS like one
add(A, { type: 'custom-title', customTitle: 'sim-a', sessionId: A })
add(A, { type: 'assistant', timestamp: now(), message: { role: 'assistant', usage: { input_tokens: 100000, cache_read_input_tokens: 150000, cache_creation_input_tokens: 0 }, content: [{ type: 'text', text: 'x' }] } })
call(A, 'toolu_h1', 'sim-b'); add(A, result(A, 'toolu_h1', 'msg-h1'))
add(A, { type: 'api-request-blob', timestamp: now(), blob: JSON.stringify(result(A, 'toolu_zz', 'msg-FAKE')) })
add(B, { type: 'user', isMeta: true, timestamp: now(), sessionId: B, message: { role: 'user', content: 'x' }, origin: origin(A, 'sim-a', 'msg-h1') })
add(B, { type: 'user', timestamp: now(), message: { role: 'user', content: 'helper report' }, origin: { kind: 'peer', name: 'general-purpose', senderTaskId: 't1' } }) // no msg_id: not a message

// a session that asked him something two days ago and has sat since: the board reads that from the transcript's tail
add(D, { type: 'user', timestamp: now(), sessionId: D, message: { role: 'user', content: 'x'.repeat(2 << 20) }, origin: { kind: 'human' } }) // more than the tail holds
ends(D, 'PRIVATE BODY. Which one do you want?', new Date(Date.now() - 2 * 864e5).toISOString())
fs.utimesSync(tp(D), new Date(Date.now() - 2 * 864e5), new Date(Date.now() - 2 * 864e5))

// helpers and a workflow under session a (busy); one unfinished helper under session b (idle), which must not show
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
const folder = (sid, ...rest) => path.join(home, 'projects', 'C--sim', sid, ...rest)

// the cloud, in history: session a listed whom it can message (one cloud session working, one idle), and a HELPER of
// session a scheduled a cloud task. The task's record repeats its whole prompt, which must never reach the page.
const toolLine = (sid, toolUseResult) => ({ type: 'user', timestamp: now(), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_x', content: 'PRIVATE BODY' }] }, toolUseResult })
const listing = (rows) => ({ listing: 'PRIVATE BODY', sections: [{ kind: 'sessions', rows: [{ name: 'sim-b', ref: 'b0b0b0', type: 'interactive', status: 'idle' }, ...rows] }], notes: [] })
const cloudRow = (name, status) => ({ name, ref: 'c0c0c0', type: 'cloud', status })
add(A, toolLine(A, listing([cloudRow('sim-cloud-old', 'running'), cloudRow('sim-cloud-quiet', 'idle')])))
const task = { id: 'trig_sim1', name: 'sim-task', next_run_at: new Date(Date.now() + 36e5).toISOString(), job_config: { prompt: 'PRIVATE BODY' } }
put(folder(A, 'subagents', 'agent-c1.meta.json'), JSON.stringify({ description: 'schedules the cloud task', finished: true }))
put(folder(A, 'subagents', 'agent-c1.jsonl'), JSON.stringify(toolLine(A, { status: 200, json: JSON.stringify({ outcome: 'CREATE_TRIGGER_OUTCOME_CREATED', trigger: task }), summary: 'PRIVATE BODY' })) + '\n')
const helper = (sid, id, meta, lastLine) => {
  put(folder(sid, 'subagents', `agent-${id}.meta.json`), JSON.stringify({ agentType: 'general-purpose', description: 'helper ' + id, ...meta }))
  put(folder(sid, 'subagents', `agent-${id}.jsonl`), JSON.stringify({ type: 'user', message: { role: 'user', content: 'PRIVATE BODY' } }) + '\n' + JSON.stringify(lastLine) + '\n')
}
const midTurn = { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'x' }] } }
const turnOver = { type: 'assistant', message: { role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] } }
helper(A, 'h1', {}, midTurn) // at work
helper(A, 'h2', { finished: true }, midTurn) // says it finished
helper(A, 'h3', {}, turnOver) // its transcript ends on a finished turn
helper(A, 'h5', {}, { type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } }) // stopped by hand
helper(B, 'h4', {}, midTurn) // at work on paper, but its session is idle: it was stopped
const journal = folder(A, 'subagents', 'workflows', 'wf_1', 'journal.jsonl')
put(journal, [{ type: 'launched' }, { type: 'started', key: 'k1', agentId: 'x1', label: 'review:a', phase: 'Review' }, { type: 'started', key: 'k2', agentId: 'x2', label: 'review:b', phase: 'Review' }, { type: 'result', key: 'k1', agentId: 'x1', result: 'PRIVATE BODY' }].map((j) => JSON.stringify(j)).join('\n') + '\n')
put(folder(A, 'subagents', 'workflows', 'wf_1', 'agent-x2.jsonl'), JSON.stringify(midTurn) + '\n')
put(folder(A, 'workflows', 'scripts', 'my-review-wf_1.js'), '// script')
put(folder(A, 'subagents', 'workflows', 'wf_0', 'journal.jsonl'), JSON.stringify({ type: 'started', key: 'k9', agentId: 'x9', label: 'old:a' }) + '\n')
put(folder(A, 'workflows', 'wf_0.json'), '{"status":"completed"}') // an earlier workflow, over

// the weekly limit, as the status bar writes it
fs.writeFileSync(path.join(home, 'statusline-meters.json'), JSON.stringify({ v: 1, at: Date.now() / 1000, five_hour: null, seven_day: { used_percentage: 21, resets_at: Math.round(Date.now() / 1000) + 5 * 86400 } }))

// A stand-in for Claude Code, for the lookout: the board runs it in place of `claude -p`. It answers a states look with
// one run for each task asked about, and a words look with a verdict. While it runs it writes a status file of its
// own, as a real run does, which the board must not show as a session.
const standIn = path.join(home, 'stand-in.mjs')
fs.writeFileSync(standIn, `import fs from 'node:fs'
import path from 'node:path'
const home = ${JSON.stringify(home)}
let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (d) => (prompt += d))
process.stdin.on('end', async () => {
  fs.writeFileSync(path.join(home, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: 'eeeeeeee-0000-4000-8000-00000000000' + (process.pid % 10), name: 'the-lookout-run', status: 'busy', startedAt: Date.now(), updatedAt: Date.now() }))
  const out = (j) => console.log(JSON.stringify(j))
  // is the guard really attached to this run, wrapped so that its failure refuses the call, with nothing pre-approved
  let hook = ''
  try {
    hook = JSON.parse(process.argv[process.argv.indexOf('--settings') + 1]).hooks.PreToolUse[0].hooks[0].command
  } catch {}
  const guarded = hook.endsWith('lookout-guard.mjs" || exit 2') && !process.argv.includes('--allowedTools') && process.argv[process.argv.indexOf('--tools') + 1] === 'RemoteTrigger'
  fs.appendFileSync(path.join(home, 'asked.txt'), (prompt.includes('get_run_log') ? 'words' : 'states') + (guarded ? '' : ':UNGUARDED') + '\\n')
  if (prompt.includes('get_run_log')) {
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'PRIVATE BODY' }] }, tool_use_result: { status: 200, json: '{"session_id":"cse_SIMRUN"}', summary: 'PRIVATE BODY' } })
    out({ type: 'result', result: 'Here it is: ' + JSON.stringify({ verdict: 'asked', whom: 'tower', gist: 'It asks which of two wordings to keep.', extra: 'PRIVATE BODY' }) })
  } else {
    for (const id of prompt.match(/trig_[\\w-]+/g) ?? []) out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'PRIVATE BODY' }] }, tool_use_result: { status: 200, json: JSON.stringify({ trigger_id: id, data: [{ id: 'cse_SIMRUN', title: 'sim-task', status: 'active', worker_status: 'idle', last_event_at: '2026-01-02T03:04:05.000Z' }] }) } })
    out({ type: 'result', result: 'done' })
  }
  await new Promise((r) => setTimeout(r, 1600))
  fs.rmSync(path.join(home, 'sessions', process.pid + '.json'), { force: true })
})
`)

const server = spawn(process.execPath, [board, '--home', home, '--port', String(PORT), '--claude', standIn], { stdio: ['ignore', 'pipe', 'inherit'] })
const events = []
const fail = []
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail.push(what) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
await new Promise((r) => server.stdout.once('data', r))

const req = http.get({ host: '127.0.0.1', port: PORT, path: '/events', headers: { Host: 'localhost:' + PORT } }, (res) => {
  let buf = ''
  res.setEncoding('utf8')
  res.on('data', (d) => {
    buf += d
    let i
    while ((i = buf.indexOf('\n\n')) > -1) {
      const block = buf.slice(0, i); buf = buf.slice(i + 2)
      const ev = /^event: (.+)$/m.exec(block)?.[1], data = /^data: (.+)$/m.exec(block)?.[1]
      if (ev && data) events.push({ ev, data: JSON.parse(data), raw: data })
    }
  })
})
const last = () => events.filter((e) => e.ev === 'snapshot').at(-1)?.data
await sleep(1500)

let s = last()
check(s?.total === 1, `history: 1 message counted (got ${s?.total})`)
check(s?.sessions.length === 4 && !s.sessions.some((x) => x.name === 'dead-pid'), 'four open sessions; the half-written, dead-pid file is ignored')
const stateOf = (sid) => { const x = last().sessions.find((y) => y.id === sid); return x ? x.status + (x.waitingFor ? ': ' + x.waitingFor : '') : 'gone' }
check(stateOf(D) === 'waiting: it asked a question' && !s.sessions.find((x) => x.id === D).ready, `a question asked two days ago still reads as needing him after the board starts (got ${stateOf(D)})`)
check(s?.sessions.find((x) => x.name === 'sim-fresh')?.ready === true, 'a session with no transcript reads as ready')
check(s?.sessions.find((x) => x.name === 'sim-a')?.pct === 25, `window reading 25% (got ${s?.sessions.find((x) => x.name === 'sim-a')?.pct})`)
check(s?.hub === A || s?.hub === B, 'a coordinator is chosen')
check(events.filter((e) => e.ev === 'sent').length === 0, 'no pulse for history')
const crewOf = (sid) => last().sessions.find((x) => x.id === sid)?.crew
check(JSON.stringify(crewOf(A)?.helpers) === '["helper h1"]', `one plain helper at work under a: the finished one and the one resting are left out (got ${JSON.stringify(crewOf(A)?.helpers)})`)
check(JSON.stringify(crewOf(A)?.flows) === '[{"name":"my-review","working":["review:b"],"done":1}]', `one workflow under a, by name, 1 at work and 1 done; the earlier, finished workflow is left out (got ${JSON.stringify(crewOf(A)?.flows)})`)
check(crewOf(B) === undefined, 'an idle session shows no helpers, whatever its folder lists')
check(s?.week?.used === 21 && s.week.resets > Date.now() && s.week.up === 0, `the weekly limit is read from the status bar's file (got ${JSON.stringify(s?.week)})`)
const sky = (name) => last().cloud?.find((c) => c.name === name)
check(sky('sim-cloud-old')?.state === 'running' && !sky('sim-cloud-quiet'), 'cloud: the session the list shows working has a lamp; the idle one nobody wrote to has none')
check(sky('sim-task')?.state === 'due' && sky('sim-task')?.due > Date.now(), `cloud: a task scheduled by a helper has a lamp, not started yet (got ${JSON.stringify(sky('sim-task'))})`)
check(s?.ties?.some((t) => t.a === A && t.b === 'c:trig_sim1' && t.n === 0), 'cloud: a line joins the task to the session whose helper scheduled it')

// live 1: a -> b by NAME; the result line arrives in two halves; delivery follows
call(A, 'toolu_1', 'sim-b')
const line = JSON.stringify(result(A, 'toolu_1', 'msg-1')) + '\n'
fs.appendFileSync(tp(A), line.slice(0, 40)); await sleep(1300); fs.appendFileSync(tp(A), line.slice(40))
await sleep(1500)
s = last()
check(events.some((e) => e.ev === 'sent' && e.data.from === A && e.data.to === B), 'pulse a -> b (addressed by name, line written in two halves)')
check(s.feed[0]?.read === false && s.sessions.find((x) => x.id === B)?.unread === 1, 'shown as not read yet, with 1 waiting at b')
add(B, { type: 'attachment', timestamp: now(), sessionId: B, attachment: { type: 'queued_command', prompt: 'x', origin: origin(A, 'sim-a', 'msg-1') } })
await sleep(1500)
s = last()
check(s.feed[0]?.read === true && !s.sessions.find((x) => x.id === B)?.unread, 'marked read once the arrival line lands (mid-turn form)')

// live 2: b -> a by PIPE address
call(B, 'toolu_2', 'uds:' + pipe('a')); add(B, result(B, 'toolu_2', 'msg-2'))
// live 3: a -> a subagent name that is no session: no pulse, not counted
call(A, 'toolu_3', 'general-purpose'); add(A, result(A, 'toolu_3', 'msg-3'))
// live 4: only the RECEIVING side is ever seen (sender has no transcript): c -> a
add(A, { type: 'user', isMeta: true, timestamp: now(), sessionId: A, message: { role: 'user', content: 'x' }, origin: origin(C, 'sim-fresh', 'msg-4') })
await sleep(1800)
s = last()
const sent = events.filter((e) => e.ev === 'sent')
check(sent.some((e) => e.data.from === B && e.data.to === A), 'pulse b -> a (addressed by pipe)')
check(sent.some((e) => e.data.from === C && e.data.to === A), 'pulse c -> a (only the arrival was on disk)')
check(sent.length === 3, `exactly 3 pulses (got ${sent.length})`)
check(s.total === 4, `4 messages counted: history + 3 live, the subagent send left out (got ${s.total})`)
check(s.pairs.length === 2, `2 pairs: a-b and a-c (got ${s.pairs.length})`)
check(!events.some((e) => e.raw.includes('PRIVATE BODY')), 'no message body ever reached the page')
check(!events.some((e) => e.raw.includes('cc-msg-')), 'no pipe address ever reached the page')
check(!events.some((e) => e.raw.includes('msg-FAKE')), 'the housekeeping look-alike was not counted')

// the closing words: b (idle) ends its turn on a question, and he answers
ends(B, 'PRIVATE BODY. Want me to go on?')
await sleep(1500)
check(stateOf(B) === 'waiting: it asked a question', `a turn that ends on a question reads as needing him (got ${stateOf(B)})`)
session('2.json', B, 'sim-b', 'shell', 'b')
await sleep(1500)
check(stateOf(B) === 'waiting: it asked a question', `the same under the status "shell" (got ${stateOf(B)})`)
typed(B)
await sleep(1500)
check(stateOf(B) === 'idle', `a line he typed puts the lamp out, and "shell" is shown as idle (got ${stateOf(B)})`)
ends(B, 'PRIVATE BODY. The page "Am I done?" is at http://localhost:9010/?demo and `?vault=1` is queued.')
session('2.json', B, 'sim-b', 'idle', 'b')
await sleep(1500)
check(stateOf(B) === 'idle', `a question mark in quoted words, a link or code is not a question (got ${stateOf(B)})`)
// a (busy the whole time: its helpers are out) ends its turn on a question; then a finished task starts it again
ends(A, 'PRIVATE BODY. A or B?\n\nThe helpers are still out.')
await sleep(1500)
check(stateOf(A) === 'waiting: it asked a question', `a question asked while helpers are out shows, though the status stays busy (got ${stateOf(A)})`)
add(A, { type: 'user', timestamp: now(), sessionId: A, message: { role: 'user', content: 'PRIVATE BODY' }, origin: { kind: 'task-notification' } })
await sleep(1500)
check(stateOf(A) === 'busy', `a finished task starts it again, and the lamp reads working (got ${stateOf(A)})`)
// a named helper's note wakes a session with a line that carries no mark: the first tool call after it is the sign
ends(A, 'PRIVATE BODY. Again: A or B?')
await sleep(1500)
add(A, { type: 'user', timestamp: now(), sessionId: A, message: { role: 'user', content: 'Another Claude session sent a message:\n<teammate-message teammate_id="h">PRIVATE BODY</teammate-message>' } })
add(A, { type: 'assistant', timestamp: now(), sessionId: A, message: { role: 'assistant', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_w1', name: 'Read', input: { file_path: 'PRIVATE BODY' } }] } })
await sleep(1500)
check(stateOf(A) === 'busy', `any work after the question puts the lamp out, whatever woke the session (got ${stateOf(A)})`)
// d is answered by a slash command, which writes no typed line: the status going busy after the question is the sign
await sleep(1000)
session('4.json', D, 'sim-old', 'busy', 'd', Date.now())
await sleep(1500)
check(stateOf(D) === 'busy', `a busy stretch that began after the question reads working (got ${stateOf(D)})`)

// the cloud, live: a looks at its task's run (now working), writes to that run by its id, and writes to the idle cloud
// session by name. Neither message can ever be read on this disk.
add(A, toolLine(A, { status: 200, json: JSON.stringify({ trigger_id: 'trig_sim1', data: [{ id: 'cse_SIMRUN', title: '⚡ sim-task', status: 'active', worker_status: 'running' }] }) }))
const receipt = (name) => `“PRIVATE BODY” → ${name} (a Claude session running in the cloud; PRIVATE BODY)`
const cloudSend = (id, to, name, msg, session) => { call(A, id, to); add(A, { ...result(A, id, msg), toolUseResult: { success: true, message: receipt(name), display: 'PRIVATE BODY', msg_id: msg, sentToSession: session } }) }
cloudSend('toolu_c1', 'session_SIMRUN', 'another name for it', 'msg-c1', 'session_SIMRUN')
cloudSend('toolu_c2', 'sim-cloud-quiet [c0c0c0]', 'sim-cloud-quiet', 'msg-c2', 'session_SIMQUIET')
await sleep(1800)
s = last()
const toCloud = events.filter((e) => e.ev === 'sent' && e.data.from === A && e.data.to.startsWith('c:'))
check(sky('sim-task')?.state === 'running' && sky('sim-task')?.at > 0, `cloud: the task reads working once a session has looked at its run (got ${JSON.stringify(sky('sim-task'))})`)
check(toCloud.some((e) => e.data.to === 'c:trig_sim1'), 'cloud: pulse a -> the task, for a message addressed by the run\'s id')
check(toCloud.some((e) => e.data.to === 'c:n:sim-cloud-quiet') && sky('sim-cloud-quiet')?.state === 'idle', 'cloud: pulse a -> the idle cloud session, which gets a lamp for being written to')
check(toCloud.length === 2 && s.total === 6, `cloud: 2 pulses, and 6 messages counted (got ${toCloud.length} and ${s.total})`)
check(s.feed[0]?.read === true && s.feed[1]?.read === true && ['sim-task', 'sim-cloud-quiet'].includes(s.feed[0]?.to), `cloud: both show in the list under the lamp's name, never as "not read yet" (got ${JSON.stringify(s.feed.slice(0, 2))})`)
check(s.sessions.length === 4 && s.pairs.length === 2, 'cloud: no cloud lamp is counted as a session or a pair')
check(!events.some((e) => e.raw.includes('PRIVATE BODY')), 'cloud: no prompt or receipt reached the page')
check(sky('sim-task')?.link === 'https://claude.ai/code/session_SIMRUN' && sky('sim-cloud-quiet')?.link === 'https://claude.ai/code/session_SIMQUIET', `cloud: each lamp carries the link to its own page (got ${sky('sim-task')?.link}, ${sky('sim-cloud-quiet')?.link})`)
// the one action: only the board's own page may ask, and only for a session that is open
const post = (headers, where = '/go?id=nobody') => new Promise((resolve) => { const r = http.request({ host: '127.0.0.1', port: PORT, path: where, method: 'POST', headers: { Host: 'localhost:' + PORT, ...headers } }, (res) => { res.resume(); resolve(res.statusCode) }); r.end() })
check((await post({})) === 403, 'go: refused with no asking page named')
check((await post({ Origin: 'http://evil.example' })) === 403, 'go: refused from another site')
check((await post({ Origin: 'http://localhost:' + PORT })) === 404, 'go: a session that is not open is not found')
// the lookout's guard, asked directly: it is the one thing between a cloud run's log and a tool that can start cloud tasks
const guardFile = fileURLToPath(new URL('./lookout-guard.mjs', import.meta.url))
const guard = (input) => spawnSync(process.execPath, [guardFile], { input }).status
const callOf = (action, tool = 'RemoteTrigger') => JSON.stringify({ tool_name: tool, tool_input: { action } })
check(guard(callOf('list_runs')) === 0 && guard(callOf('get_run_log')) === 0, 'guard: the two actions that only read go through')
check(['create', 'update', 'run', 'get', 'list', 'create_webhook_trigger', undefined].every((a) => guard(callOf(a)) === 2) && guard(callOf('list_runs', 'Bash')) === 2 && guard('not json') === 2 && guard('') === 2, 'guard: every other action, another tool, and a call it cannot read are refused')

// the lookout: the page asks, and the board itself asks the cloud (here, the stand-in) about today's cloud tasks
const asked = () => fs.readFileSync(path.join(home, 'asked.txt'), 'utf8').trim().split('\n')
check((await post({}, '/look')) === 403, 'look: refused with no asking page named')
check((await post({ Origin: 'http://localhost:' + PORT }, '/look')) === 202, 'look: the page starts one')
check((await post({ Origin: 'http://localhost:' + PORT }, '/look')) === 200, 'look: a second one is not started while the first is out')
const before = events.length
await sleep(5500)
const lit = sky('sim-task')
check(lit?.state === 'idle' && lit.stopped === Date.parse('2026-01-02T03:04:05.000Z'), `look: the task reads stopped, at the time the cloud gave (got ${JSON.stringify(lit)})`)
check(lit?.verdict === 'asked' && lit.whom === 'tower' && lit.by === 'sim-a' && lit.gist === 'It asks which of two wordings to keep.', `look: its closing words came to "asked the session that runs it", with one sentence (got ${JSON.stringify(lit)})`)
check(asked().join() === 'states,words', `look: one states look, then one read of the stopped run's words (got ${asked()})`)
check(events.slice(before).every((e) => e.ev !== 'snapshot' || (e.data.sessions.length === 4 && !e.data.sessions.some((x) => x.name === 'the-lookout-run'))), 'look: the lookout\'s own run is never shown as a session')
check(last().look?.at > 0 && !last().look.busy, `look: the page is told when the cloud was last asked (got ${JSON.stringify(last().look)})`)
check(!events.some((e) => e.raw.includes('PRIVATE BODY')), 'look: nothing of the log, and no extra word of the answer, reached the page')
await post({ Origin: 'http://localhost:' + PORT }, '/look')
await sleep(3000)
check(asked().join() === 'states,words,states', `look: words already read for that stop are not read again (got ${asked()})`)
const keptLook = JSON.parse(fs.readFileSync(path.join(home, 'the-tower-lookout.json'), 'utf8')).trig_sim1
check(keptLook?.state === 'idle' && keptLook.words?.verdict === 'asked' && keptLook.run === 'SIMRUN', `look: what it learned is kept in a file, for a board that starts again (got ${JSON.stringify(keptLook)})`)

add(A, toolLine(A, listing([cloudRow('sim-cloud-old', 'idle'), cloudRow('sim-cloud-quiet', 'idle')])))
await sleep(1500)
check(!sky('sim-cloud-old') && sky('sim-cloud-quiet'), 'cloud: a newer list that shows it idle takes the unwritten-to lamp away')

// the workflow's last agent ends, then the workflow closes; the plain helper finishes
fs.appendFileSync(journal, JSON.stringify({ type: 'result', key: 'k2', agentId: 'x2', result: 'x' }) + '\n')
await sleep(1500)
check(JSON.stringify(crewOf(A)?.flows) === '[{"name":"my-review","working":[],"done":2}]', `between waves the workflow stays, with nobody at work (got ${JSON.stringify(crewOf(A)?.flows)})`)
put(folder(A, 'subagents', 'workflows', 'wf_1', 'agent-x3.jsonl'), JSON.stringify(midTurn) + '\n')
fs.appendFileSync(journal, JSON.stringify({ type: 'started', key: 'k2', agentId: 'x3', label: 'review:b', phase: 'Review' }) + '\n')
await sleep(1500)
check(JSON.stringify(crewOf(A)?.flows) === '[{"name":"my-review","working":["review:b"],"done":1}]', `the same call started again is at work, not done (got ${JSON.stringify(crewOf(A)?.flows)})`)
fs.appendFileSync(journal, JSON.stringify({ type: 'result', key: 'k2', agentId: 'x3', result: 'x' }) + '\n')
await sleep(300)
put(folder(A, 'workflows', 'wf_1.json'), '{"status":"completed"}')
put(folder(A, 'subagents', 'agent-h1.meta.json'), JSON.stringify({ description: 'helper h1', finished: true }))
await sleep(1500)
check(crewOf(A) === undefined, 'the workflow and the helper leave once they are over')

// session b wakes with its stopped helper still on disk; a finished workflow under a is resumed
session('2.json', B, 'sim-b', 'busy', 'b')
await sleep(1500)
check(crewOf(B) === undefined, 'a helper that was stopped does not come back when its session gets busy again')
fs.appendFileSync(folder(B, 'subagents', 'agent-h4.jsonl'), JSON.stringify(midTurn) + '\n')
put(folder(A, 'subagents', 'workflows', 'wf_0', 'agent-x8.jsonl'), JSON.stringify(midTurn) + '\n')
fs.appendFileSync(folder(A, 'subagents', 'workflows', 'wf_0', 'journal.jsonl'), JSON.stringify({ type: 'started', key: 'k8', agentId: 'x8', label: 'old:b' }) + '\n')
await sleep(11500) // what looked over is looked at again every ten seconds
check(JSON.stringify(crewOf(B)?.helpers) === '["helper h4"]', `a helper that writes again is back at work (got ${JSON.stringify(crewOf(B)?.helpers)})`)
check(JSON.stringify(crewOf(A)?.flows?.[0]?.working) === '["old:b"]', `a finished workflow that is resumed shows again (got ${JSON.stringify(crewOf(A)?.flows)})`)

// a question between sessions: b asks a, a's unrelated message crosses it, then a answers
const ask = (sid, id, to, message) => add(sid, { type: 'assistant', timestamp: now(), sessionId: sid, message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'SendMessage', input: { to, summary: 'summary of ' + id, message } }] } })
const open = (sid) => last().sessions.find((x) => x.id === sid)
const row = (id) => last().feed.find((m) => m.id === id)
ask(B, 'toolu_q1', 'sim-a', 'Which one do you want, A or B?\n\nPRIVATE BODY, and the context for it.'); add(B, result(B, 'toolu_q1', 'msg-q1'))
call(A, 'toolu_x1', 'sim-b'); add(A, result(A, 'toolu_x1', 'msg-x1')) // sent before a has read the question
add(A, { type: 'user', isMeta: true, timestamp: now(), sessionId: A, message: { role: 'user', content: 'x' }, origin: origin(B, 'sim-b', 'msg-q1') })
await sleep(1500)
check(open(B)?.asking?.[0]?.of === 'sim-a' && open(A)?.owes?.[0]?.by === 'sim-b' && row('msg-q1')?.asks === 'open', `a question from b to a is open, though a message from a crossed it (got ${JSON.stringify([open(B)?.asking, open(A)?.owes, row('msg-q1')?.asks])})`)
check(row('msg-x1') && row('msg-x1').asks === undefined, 'a message with no question in it is not marked')
call(A, 'toolu_x2', 'sim-b'); add(A, result(A, 'toolu_x2', 'msg-x2'))
await sleep(1500)
check(!open(B)?.asking && !open(A)?.owes && row('msg-q1')?.asks === 'answered', `a message back, after the question arrived, answers it (got ${JSON.stringify([open(B)?.asking, open(A)?.owes, row('msg-q1')?.asks])})`)
ask(B, 'toolu_q2', 'sim-a', 'PRIVATE BODY: ready sent. I wait for your "land".'); add(B, result(B, 'toolu_q2', 'msg-q2'))
ask(B, 'toolu_q3', 'sim-a', 'PRIVATE BODY: the page "Am I done?" is at http://localhost:9010/?demo and `?vault=1` is queued.'); add(B, result(B, 'toolu_q3', 'msg-q3'))
await sleep(1500)
ask(B, 'toolu_q4', 'sim-a', 'PRIVATE BODY: three rulings passed on.\n2. **Count from the start? "Yes, from the start."**\nNo reply needed.'); add(B, result(B, 'toolu_q4', 'msg-q4'))
await sleep(1500)
check(row('msg-q4') && row('msg-q4').asks === undefined, `a question passed on with its answer in quotes is not a question to the reader (got ${row('msg-q4')?.asks})`)
check(row('msg-q2')?.asks === 'open' && row('msg-q3')?.asks === undefined, `waiting for the other's "land" is a question; a question mark in quoted words, a link or code is not (got ${row('msg-q2')?.asks}, ${row('msg-q3')?.asks})`)
check(!events.some((e) => e.raw.includes('PRIVATE BODY')), 'questions: no message body reached the page')

// a session closes: its status file goes away
fs.rmSync(path.join(home, 'sessions', '2.json'))
await sleep(1500)
check(last().sessions.length === 3, 'a closed session leaves the board')

req.destroy(); server.kill()
await sleep(300)
fs.rmSync(home, { recursive: true, force: true })
console.log(fail.length ? `\n${fail.length} FAILED` : '\nall passed')
process.exit(fail.length ? 1 : 0)
