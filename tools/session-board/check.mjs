// End-to-end check of the board against made-up sessions:   node tools/session-board/check.mjs
// It builds a made-up ~/.claude in the temp folder, starts a second board on port 9011 against it, writes messages into
// the made-up transcripts while that board runs, and reads what the page would be sent.
import { spawn } from 'node:child_process'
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
const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000002', C = 'cccccccc-0000-4000-8000-000000000003'
const pipe = (x) => `\\\\.\\pipe\\LOCAL\\cc-msg-${x.repeat(32)}`
const session = (file, sid, name, status, x) =>
  fs.writeFileSync(path.join(home, 'sessions', file), JSON.stringify({ pid: process.pid, sessionId: sid, cwd: 'C:\\sim', name, status, startedAt: Date.now() - 6e5, statusUpdatedAt: Date.now() - 6e4, updatedAt: Date.now(), messagingSocketPath: pipe(x) }))
session('1.json', A, 'sim-a', 'busy', 'a')
session('2.json', B, 'sim-b', 'idle', 'b')
session('3.json', C, 'sim-fresh', 'idle', 'c') // no transcript: should read as ready
fs.writeFileSync(path.join(home, 'sessions', '1.' + 'f'.repeat(64) + '.key'), 'never read')
fs.writeFileSync(path.join(home, 'sessions', '9.json'), '{"pid": 999999, "sessionId": "dead", "name": "dead-pid"') // half-written AND dead
const tp = (sid) => path.join(home, 'projects', 'C--sim', sid + '.jsonl')
const now = () => new Date().toISOString()
const add = (sid, obj) => fs.appendFileSync(tp(sid), JSON.stringify(obj) + '\n')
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

// helpers and a workflow under session a (busy); one unfinished helper under session b (idle), which must not show
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
const folder = (sid, ...rest) => path.join(home, 'projects', 'C--sim', sid, ...rest)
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

const server = spawn(process.execPath, [board, '--home', home, '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] })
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
check(s?.sessions.length === 3 && !s.sessions.some((x) => x.name === 'dead-pid'), 'three open sessions; the half-written, dead-pid file is ignored')
check(s?.sessions.find((x) => x.name === 'sim-fresh')?.ready === true, 'a session with no transcript reads as ready')
check(s?.sessions.find((x) => x.name === 'sim-a')?.pct === 25, `window reading 25% (got ${s?.sessions.find((x) => x.name === 'sim-a')?.pct})`)
check(s?.hub === A || s?.hub === B, 'a coordinator is chosen')
check(events.filter((e) => e.ev === 'sent').length === 0, 'no pulse for history')
const crewOf = (sid) => last().sessions.find((x) => x.id === sid)?.crew
check(JSON.stringify(crewOf(A)?.helpers) === '["helper h1"]', `one plain helper at work under a: the finished one and the one resting are left out (got ${JSON.stringify(crewOf(A)?.helpers)})`)
check(JSON.stringify(crewOf(A)?.flows) === '[{"name":"my-review","working":["review:b"],"done":1}]', `one workflow under a, by name, 1 at work and 1 done; the earlier, finished workflow is left out (got ${JSON.stringify(crewOf(A)?.flows)})`)
check(crewOf(B) === undefined, 'an idle session shows no helpers, whatever its folder lists')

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

// a session closes: its status file goes away
fs.rmSync(path.join(home, 'sessions', '2.json'))
await sleep(1500)
check(last().sessions.length === 2, 'a closed session leaves the board')

req.destroy(); server.kill()
await sleep(300)
fs.rmSync(home, { recursive: true, force: true })
console.log(fail.length ? `\n${fail.length} FAILED` : '\nall passed')
process.exit(fail.length ? 1 : 0)
