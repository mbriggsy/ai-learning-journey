// Shares practice games out over worker threads, at low priority: this is somebody's laptop.
import { constants, cpus, setPriority } from 'node:os'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { DRAGGER, Game, LEAVER, measure, MONSTER, Rng, SUPERFAN, train, uniform } from './gary.mjs'
import { deck } from './copycat.mjs'

export const WORKERS = Number(process.env.GARY_WORKERS ?? Math.max(1, Math.floor(cpus().length / 2)))

/** Runs every job, `done(job, result)` as each one ends. Results don't depend on the order. */
export async function pool(jobs, done) {
  setPriority(constants.priority.PRIORITY_BELOW_NORMAL)
  const queue = [...jobs]
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url))
    let job
    const next = () => { job = queue.shift(); if (job) w.postMessage(job); else void w.terminate().then(ok) }
    w.on('message', (r) => { try { done(job, r); next() } catch (e) { no(e) } })
    w.on('error', no)
    next()
  })))
}

const NOISE = { sloppy: { noise: 0.15 }, verySloppy: { noise: 0.4 } }
/** Shares of games. The Quitter and the Safety Officer only when they are in the mix. */
function shares(D, s) {
  const x = (a, b) => (b ? Math.round((a / b) * 1e4) / 1e4 : 0)
  return {
    crew: x(s.crew, s.n), monster: x(s.monster, s.n), nobody: x(s.nobody, s.n), noMonster: x(s.noMonster, s.n), games: s.n,
    // quitterAlone: only the Quitter wins. quitterWins: of the players who end up holding it. crewOut: how often somebody with a crew card goes.
    ...(D.cnt[LEAVER] ? { quitterAlone: x(s.quitOnly, s.n), quitterWins: x(s.won, s.held), dealtQuitterWins: x(s.dealtWon, s.dealtHeld), crewOut: x(s.rcOut, s.rc) } : {}),
    ...(D.cnt[DRAGGER] ? { takenAlong: x(s.taken, s.n) } : {}),
  }
}

const work = {
  /** 6,000 games each way with briefly trained bots. */
  quick({ n, cards, index }) {
    const D = deck(n, cards), P = train(D, 50, 300, 1000 + index)
    return { quick: shares(D, measure(D, P, 6000, 5000 + index)), quickSloppy: shares(D, measure(D, P, 6000, 9000 + index, NOISE.sloppy)) }
  },
  /** Bots trained again from scratch and for longer, three times over, then fresh games shared among the three. One training
   * can land several points from the next, and a search that looks at a hundred mixes finds the lucky ones. */
  long({ n, cards, index, games }) {
    const D = deck(n, cards), bots = [0, 1, 2].map((k) => train(D, 100, 300, 777000 + index + k * 1e9))
    const look = (seed, all, how) => {
      const parts = bots.map((P, k) => measure(D, P, Math.round(all / 3), seed + index + k * 1e9, how))
      return shares(D, Object.fromEntries(Object.keys(parts[0]).map((f) => [f, parts.reduce((t, s) => t + s[f], 0)])))
    }
    return { trained: look(31000, games), sloppy: look(47000, games, NOISE.sloppy), verySloppy: look(53000, 6000, NOISE.verySloppy) }
  },
  /** One training, with the seeds of the old program: a mix's place in its sorted list. */
  old({ n, cards, index, place }) {
    const D = deck(n, cards), P = train(D, 100, 300, 777000 + index)
    return { trained: shares(D, measure(D, P, 50000, 31000 + place)), sloppy: shares(D, measure(D, P, 50000, 47000 + place, NOISE.sloppy)) }
  },
  beliefs({ n, cards, learned }) {
    const D = deck(n, cards), P = learned ? train(D, 30, 200, 8) : uniform(D), g = new Rng(5), said = {}
    let missed = 0
    const add = (what, p, hit) => { const b = (said[what + Math.min(9, Math.floor(p * 10))] ??= [0, 0, 0]); b[0]++; b[1] += p; b[2] += hit }
    for (let k = 0; k < 50000; k++) {
      const G = new (D.Game ?? Game)(D, P, g, { confess: false }), r = G.play(), none = !r.monsterAtTable, seats = [...r.vote.keys()]
      const hits = (j) => r.fin[j] === MONSTER || (none && r.fin[j] === SUPERFAN)
      const all = G.post(-1, r.orig, r.W, r.truth)
      // The true deal must be on the list.
      if (!G.lists(r.orig, r.fin)) { missed++; continue }
      add('nobody out wins ', all.quiet, none && !seats.some((j) => r.fin[j] === SUPERFAN))
      for (const j of seats) {
        add('the table on a vote ', all.hit[j], hits(j)); add('the table on the Quitter ', all.quit[j], r.fin[j] === LEAVER)
        const q = G.post(j, r.orig, r.W, r.truth), next = (j + 1) % n
        add('I am the Quitter ', q.selfQuit, r.fin[j] === LEAVER); add('I am on the monster side ', q.selfBad, r.fin[j] === MONSTER || r.fin[j] === SUPERFAN)
        add('a player on a vote ', q.hit[next], hits(next)); add('a player on the Quitter ', q.quit[next], r.fin[next] === LEAVER)
      }
    }
    let worst = 0, at = ''
    for (const [what, [k, p, hit]] of Object.entries(said)) if (k > 1500 && Math.abs(p - hit) / k > worst) { worst = Math.abs(p - hit) / k; at = `${what}0%` }
    return { missed, worst, at }
  },
}
if (!isMainThread) parentPort.on('message', (job) => parentPort.postMessage(work[job.do](job)))
