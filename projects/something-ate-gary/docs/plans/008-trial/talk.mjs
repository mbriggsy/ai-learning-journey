// Turn-taking of plan 008, as a table-top run. node talk.mjs <people> <rules: plan|literal|fixed> [seeds]
// Time is the round's clock in seconds, steps of 0.1.
const [P, RULES, SEEDS] = [+process.argv[2], process.argv[3], +(process.argv[4] ?? 40)]
const R = {
  // the plan, with the kinder reading wherever its words allow two
  plan:    { resetByAny: true,  lastMachine: true,  prefix: false, hold: false, replyGap: 5,   budget: false, askFree: false },
  // the flowchart's words taken exactly
  literal: { resetByAny: false, lastMachine: false, prefix: false, hold: false, replyGap: 5,   budget: false, askFree: false },
  // the changes proposed in the report: only machines that have opened reply; budget; one reply answers all a person has said since their last;
  // questions outside the two; the second lap at most `lap` lines, and every third of them turns to a person
  fixed:   { resetByAny: true,  lastMachine: true,  prefix: false, opened: true, hold: false, merge: true,  replyGap: 1.2, budget: true,  askFree: true, lap: +(process.env.LAP ?? 10), ask2: true },
  // the other way to fix the reply: the opening starts with it
  prefix:  { resetByAny: true,  lastMachine: true,  prefix: true,  hold: true,  replyGap: 1.2, budget: true,  askFree: true },
}[RULES]
if (process.env.ON) for (const k of process.env.ON.split(',')) R[k] = true
if (process.env.OFF) for (const k of process.env.OFF.split(',')) R[k] = { replyGap: 5 }[k] ?? false

const rngOf = (s) => () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
const CREW = ['Decaf', 'Toner', 'Chirp', 'Moldy', 'Puddles', 'Ounce', 'Snooze', 'Burpee', 'Lint']
const FOLK = [['Vic', 'Ann', 'Bo', 'Di'], ['Alexandrinas', 'Bartholomews', 'Christophers', 'Maximilianos']]
const CARD = ['the Clone', 'the Psychic', 'the Brain Thief', 'the Swap Tech', 'the Chief', 'the Night Guard', 'the Safety Officer', 'the Regular Crew', 'the Regular Crew']
const read = (letters) => Math.min(9, 1.5 + 0.055 * letters)
const story = (names, me, rng) => {
  const pick = (a) => a[Math.floor(rng() * a.length)]
  const other = () => pick(names.filter((n) => n !== me))
  const role = pick(CARD), a = other(); let b = other(); while (b === a && names.length > 2) b = other()
  const night = {
    'the Clone': rng() < .5 ? `The other one is ${a}.` : 'The other one is in a vat.',
    'the Psychic': rng() < .33 ? `I looked at Vat 1 and Vat 3: ${pick(CARD)} and ${pick(CARD)}.` : `I looked at ${a}'s card: ${pick(CARD)}.`,
    'the Brain Thief': `I took ${a}'s card: ${pick(CARD)}.`, 'the Swap Tech': `I swapped ${a}'s card with ${b}'s.`,
    'the Chief': 'I swapped my card with Vat 2.', 'the Night Guard': `At dawn my card was ${pick(CARD)}.`,
  }[role]
  return { text: `I was dealt ${role}.${night ? ' ' + night : ''}`, names: night?.includes(a) ? a : null }
}
const why = (n, rng) => { const p = () => n[Math.floor(rng() * n.length)]; return [`${p()} says Chief too, and there is one.`, `${p()} saw the Monster there.`, `${p()} saw it at ${p()}, and ${p()} swapped it to you.`, `${p()} says you were the Chief.`][Math.floor(rng() * 4)] }

function run(M, mins, scenario, seed) {
  const rng = rngOf(seed * 7919 + M * 101 + mins * 13)
  const folk = FOLK[seed % 2].slice(0, P), crew = CREW.slice().sort(() => rng() - .5).slice(0, M), names = [...folk, ...crew]
  let T = mins * 60, t = 0
  const plan = [] // {t, by}
  const at = (x, by) => plan.push({ t: x, by })
  if (scenario === 'early') folk.forEach((f, i) => at(24 + 7 * i + rng() * 4, f))
  if (scenario === 'dawn') folk.forEach((f) => at(3 + rng() * 15, f))
  if (scenario === 'flood3') folk.forEach((f, i) => { for (let k = 0; k < 10; k++) at(21 + i * .7 + 3 * k, f) })
  if (scenario === 'flood8') folk.forEach((f, i) => { for (let k = 0; k < 10; k++) at(21 + i * 2 + 8 * k, f) })
  if (scenario === 'two4s') { const x = 30 + rng() * 40; at(x, folk[0]); at(x + rng() * 4, folk[1 % P]) }
  if (scenario === 'late') at(T - 20 + rng() * 19, folk[0])
  if (scenario === 'lateWide') at(T - 60 + rng() * 59, folk[0])
  if (scenario === 'pause') folk.forEach((f) => { at(T / 2, f); at(T / 2, f) })
  if (scenario === 'nap') at(T / 2 - 1, folk[0])
  plan.sort((a, b) => a.t - b.t)
  const napAt = { nap: T / 2, napEarly: 30 }[scenario] ?? (scenario === 'napShort' ? 30 : null)
  let napped = false

  const claims = [] // people's, {by,t,names,dur,shown,replyAt,bare,replaced}
  const lines = []  // everything shown {t,end,kind,by,to}
  const opened = [], asked = new Set(), asked2 = new Set(), extra = Object.fromEntries(crew.map((c) => [c, 0])), lastSpoke = {}
  let cur = null, since = 0, lapSince = 0, lastKind = null, doneAt = null, accused = [], overrun = 0, longest = 0, silentCut = 0
  const claimed = new Set()
  const show = (kind, by, letters, to) => {
    if (cur && cur.end > t + 1e-6) silentCut++
    cur = { t, end: t + read(letters), kind, by, to }; lines.push(cur); longest = Math.max(longest, letters)
    if (letters > 153) overrun++
  }
  const next = () => { // next in order after the last machine that spoke
    const i = lastKind ? crew.indexOf(lastKind.by) : -1; return crew[(i + 1) % M] }
  const say = (kind, by, letters, to) => {
    show(kind, by, letters, to); lastSpoke[by] = t; accused = accused.filter((a) => a !== by)
    if (kind === 'open') { opened.push(by); since++ } else if (R.resetByAny || folk.includes(to)) since = 0
    lastKind = { by, kind }
  }
  const joke = () => 30 + Math.floor(rng() * 16)
  const suspect = (by) => { const o = names.filter((n) => n !== by), to = o[Math.floor(rng() * o.length)]; accused.push(to)
    return [to, `I think it's ${to}. ${rng() < .6 ? why(names, rng) : ''}`.length + joke()] }
  const ask = (by) => { const to = folk.find((f) => !claimed.has(f) && !asked.has(f)); asked.add(to)
    return say('ask', by, `${to}, I can't hear you. Tap "Say what I was" on your phone. It doesn't have to be true.`.length, to) }
  const waiting = () => claims.filter((c) => c.shown === undefined && !c.replaced &&
    (!R.hold || t > T - 12 || !claims.some((o) => o.by === c.by && o.shown !== undefined && o.replyAt === undefined)))

  for (; t < T; t = Math.round((t + .1) * 10) / 10) {
    if (napAt !== null && !napped && t >= napAt) { napped = true; t += scenario === 'napShort' ? T - 25 - t : 600; if (T - t < 20) T = t + 60 }
    while (plan.length && plan[0].t <= t && !(napped && plan[0].t > T)) {
      const { by } = plan.shift(); const s = rng() < .3 ? (() => { const o = names.filter((n) => n !== by)[Math.floor(rng() * (names.length - 1))]; return { text: `I think it's ${o}.`, names: o } })() : story(names, by, rng)
      for (const c of claims) if (c.by === by && c.shown === undefined) c.replaced = true
      claims.push({ by, t, names: crew.includes(s.names) ? s.names : null, letters: s.text.length }); claimed.add(by)
    }
    if (t < 20 || (cur && cur.end > t + 1e-6)) continue
    const w = waiting()[0]
    if (w) { w.shown = t; show('person', w.by, w.letters, null); if (!R.lastMachine) lastKind = { by: lastKind?.by, kind: 'person' }; continue }
    if (t > T - 12) continue
    const all = opened.length === M, U = M - opened.length, left = T - 12 - t
    const open = claims.filter((c) => c.shown !== undefined && c.replyAt === undefined && t - c.t >= 4)
    const gap = !all ? 1.2 : open.length ? R.replyGap : 5
    if (cur && t < cur.end + gap - 1e-6) continue
    const room = (letters) => !R.budget || all || left - read(letters) - 1.2 >= 8 * U
    const jokeFor = () => (M >= 6 && opened.length % 2 ? 0 : R.budget && left < 8 * U + 3 ? 0 : joke())
    const doOpen = (who, claim) => {
      let letters = story(names, who, rng).text.length
      if (claim && R.prefix) letters += claim.reply + 1; else letters += jokeFor()
      say('open', who, letters, claim && R.prefix ? claim.by : null)
      if (claim) { claim.replyAt = t; claim.bare = !R.prefix; if (R.prefix) { since = 0; lastKind.kind = 'reply' } }
    }
    // A
    if (open.length && (all || lastKind?.kind !== 'reply') && (!R.opened || opened.length)) {
      const c = open[0], who = R.opened ? (opened.includes(c.names) ? c.names : opened.slice().sort((a, b) => lastSpoke[a] - lastSpoke[b])[0]) : c.names ?? next()
      c.reply ??= (rng() < .5 ? `${c.by}, that fits so far.` : `${c.by}, that can't be true. ${why(names, rng)}`).length
      if (!opened.includes(who)) { doOpen(who, c); continue }
      const letters = c.reply + joke()
      if (room(c.reply)) { say('reply', who, room(letters) ? letters : c.reply, c.by); c.replyAt = t; c.bare = false
        if (R.merge) for (const o of claims) if (o.by === c.by && o.shown !== undefined && o.replyAt === undefined) { o.replyAt = t; o.merged = true }
        continue }
    }
    if (!all) {
      const byAge = opened.slice().sort((a, b) => lastSpoke[a] - lastSpoke[b])
      if (since >= 3 && room(125)) { if (folk.some((f) => !claimed.has(f) && !asked.has(f))) ask(byAge[0]); else { const q = R.askEarly && folk.find((f) => !asked2.has(f)); if (q) { asked2.add(q); say('ask', byAge[0], `${q}, who do you suspect? Tap "Say who I suspect" on your phone.`.length + joke(), q) } else { const [to, l] = suspect(byAge[0]); say('accuse', byAge[0], l, to) } } continue }
      doOpen(crew.find((c) => !opened.includes(c))); continue
    }
    const canAsk = folk.some((f) => !claimed.has(f) && !asked.has(f))
    const order = crew.slice().sort((a, b) => (accused.includes(b) - accused.includes(a)) || lastSpoke[a] - lastSpoke[b])
    if (canAsk && R.askFree) { ask(order[0]); continue }
    const used = Object.values(extra).reduce((a, b) => a + b, 0)
    const again = R.ask2 && folk.find((f) => !asked2.has(f))
    if (again && lapSince >= 3) { asked2.add(again); lapSince = 0; say('ask', order[0], `${again}, who do you suspect? Tap "Say who I suspect" on your phone.`.length + joke(), again); continue }
    const who = R.lap && used >= R.lap ? null : order.find((c) => extra[c] < 2)
    if (who) { extra[who]++; lapSince++; if (canAsk) ask(who); else { const [to, l] = suspect(who); say('accuse', who, l, to) } continue }
    if (!open.length) doneAt ??= t
  }
  const mach = lines.filter((l) => l.kind !== 'person'), end = doneAt ?? T
  // longest stretch with nothing new, and with no person spoken to, up to "nothing to add"
  const gapOf = (ts) => { let g = 0, a = 20; for (const x of [...ts, end]) { if (x > end) break; g = Math.max(g, (napped && a < napAt && x > napAt) ? 0 : x - a); a = x } return g }
  const real = claims.filter((c) => !c.replaced)
  return { opened: opened.length, lastOpen: Math.max(0, ...lines.filter((l) => l.kind === 'open').map((l) => l.t)), lastLine: Math.max(0, ...mach.map((l) => l.t)),
    T, shut: M - opened.length, replaced: claims.length - real.length, made: claims.length,
    unanswered: real.filter((c) => c.shown !== undefined && c.replyAt === undefined).length, unshown: real.filter((c) => c.shown === undefined).length,
    bare: claims.filter((c) => c.bare).length, wait: Math.max(0, ...claims.filter((c) => c.replyAt !== undefined).map((c) => c.replyAt - c.t)),
    waits: claims.filter((c) => c.replyAt !== undefined).map((c) => c.replyAt - c.t),
    own: Math.max(0, ...claims.filter((c) => c.shown !== undefined).map((c) => c.shown - Math.max(20, c.t))),
    quiet: gapOf(lines.map((l) => l.t)), aside: gapOf(lines.filter((l) => l.kind === 'person' || folk.includes(l.to)).map((l) => l.t)),
    done: doneAt, unasked: folk.filter((f) => !claimed.has(f) && !asked.has(f)).length, cut: silentCut, unansFrom: Math.max(0, ...real.filter((c) => c.replyAt === undefined && c.t < T).map((c) => T - c.t)), overrun, longest }
}

const SC = (process.env.SC ?? 'never,early,dawn,flood3,flood8,two4s,late,pause,nap,napEarly,napShort').split(',')
const med = (a) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
const f = (x) => (x === null ? '-' : x.toFixed(0)).padStart(5)
console.log(`people=${P} rules=${RULES} seeds=${SEEDS}  (worst of all seeds unless marked; seconds)`)
console.log('scenario min  M | shut% shutMax lastOpen lastLine | made repl unans unshown bare | waitMed waitMax ownMax | quiet aside | done(med) never% unasked | >153 longest cut | asideMed bare% shut3 unansFrom')
for (const sc of SC) for (const mins of [3, 5, 7]) for (let M = Math.max(1, 3 - P); M <= 10 - P; M++) {
  if (process.env.FEW && ![Math.max(1, 3 - P), 4, 10 - P].includes(M)) continue
  const r = Array.from({ length: SEEDS }, (_, s) => run(M, mins, sc, s + 1)), mx = (k) => Math.max(...r.map((x) => x[k])), sum = (k) => r.reduce((a, x) => a + x[k], 0)
  const d = r.filter((x) => x.done !== null).map((x) => x.done)
  console.log(`${sc.padEnd(9)}${mins} ${String(M).padStart(2)} |${f(100 * r.filter((x) => x.shut).length / SEEDS)}${f(mx('shut'))}   ${f(mx('lastOpen'))}    ${f(mx('lastLine'))} |${f(sum('made') / SEEDS)}${f(sum('replaced') / SEEDS)}${f(mx('unanswered'))}${f(mx('unshown'))}${f(mx('bare'))}  |${f(med(r.flatMap((x) => x.waits)))}  ${f(mx('wait'))}  ${f(mx('own'))} |${f(mx('quiet'))}${f(mx('aside'))} |${d.length ? f(med(d)) : '    -'}${f(100 * (SEEDS - d.length) / SEEDS)}  ${f(mx('unasked'))} |${f(sum('overrun'))}${f(mx('longest'))}${f(mx('cut'))} |${f(med(r.map((x) => x.aside)))}${f(100 * sum('bare') / Math.max(1, sum('made')))}${f(mx('unansFrom'))}`)
}
