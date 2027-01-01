// Rough practice games with the Copycat: it plays as the card it copied, and the table weighs every card it may have copied.
import { CHIEF, COPYCAT, CREW, Game, GUARD, hidden, mk, NR, PAIR, PSYCHIC, TECH, THIEF } from './gary.mjs'

/** Copied, these act before anybody else and move cards, so it matters which of the two is the Copycat. */
const EARLY = [THIEF, TECH, CHIEF]

class CopycatGame extends Game {
  play() {
    const { N, g } = this, c = [...this.D.cards]
    for (let i = N + 2; i > 0; i--) { const j = g.i(i + 1), t = c[i]; c[i] = c[j]; c[j] = t }
    const printed = [...c], at = c.indexOf(COPYCAT); let from = -1
    this.copied = CREW; this.cat = -1
    if (at < N) { do from = g.i(N); while (from === at); this.cat = at; this.copied = c[from] }
    c[at] = this.copied
    return { ...this.playDeal(c), printed, from, cat: this.cat, copied: this.copied }
  }
  setDisc(me) { // a liar may claim one more of any card than the list holds
    const D = this.D, cnt = D.cnt.map((k, r) => (k && r !== PAIR ? k + 1 : k))
    this.D = { ...D, cnt }; super.setDisc(me); this.D = D
  }
  build() {
    this.nH = 0; for (let i = 0; i < this.N; i++) this.setDisc(i)
    for (let r = 0; r < NR; r++) if (this.D.cnt[r] || r === CREW) for (let k = 0; k < (EARLY.includes(r) ? 2 : 1); k++) {
      this.guess = r; this.which = k
      this.left = this.D.cnt.map((n, x) => n + (x === r ? 1 : 0)); this.spread(0)
    }
  }
  night(orig, vat0, act, gen, s, c, lik) {
    const { N, cl, P } = this, copied = gen ? this.copied : this.guess, at = []
    for (let i = 0; i < N; i++) { s[i] = orig[i]; if (orig[i] === copied) at.push(i) }
    for (let k = 0; k < 3; k++) c[k] = vat0[k]
    let cat = this.cat
    if (!gen) { // in how many ways this deal comes from one with a Copycat in it
      if (EARLY.includes(copied)) { if (at.length !== 2) return 0; cat = at[this.which]; lik /= N - 1 }
      else { cat = -1; lik *= at.length * (at.length - 1) / (N - 1) + (copied === CREW ? vat0.filter((r) => r === CREW).length : 0); if (!lik) return 0 }
    }
    const turn = {
      [THIEF]: (i) => { const q = cl[i], t = s[i]; s[i] = s[q.a]; s[q.a] = t; if (gen) q.x = s[i]; else if (!hidden(s[i])) { if (q.x !== s[i]) lik = 0 } else lik *= this.fakeP(i, q.a, THIEF, q.x); lik /= N - 1 },
      [TECH]: (i) => { const q = cl[i], t = s[q.a]; s[q.a] = s[q.b]; s[q.b] = t },
      [CHIEF]: (i) => { const q = cl[i], t = s[i]; s[i] = c[q.a]; c[q.a] = t },
    }
    const early = cat >= 0 && EARLY.includes(copied) ? cat : -1, seats = (r) => { const l = []; for (let i = 0; i < N; i++) if (act[i] && orig[i] === r && i !== early) l.push(i); return l }
    // A copied Psychic looks at the same cards as the real one: nothing has moved before either.
    if (early >= 0) turn[copied](early)
    const pair = seats(PAIR)
    for (const i of pair) { const o = pair.find((j) => j !== i) ?? -1; if (gen) cl[i].a = o; else if (cl[i].a !== o) return 0 }
    for (const i of seats(PSYCHIC)) { const q = cl[i]
      if (q.b < 0) { if (gen) q.x = s[q.a]; else if (q.x !== s[q.a]) return 0; lik *= (1 - P.psychicVats) / (N - 1) }
      else { if (gen) { q.x = c[q.a]; q.y = c[q.b] } else if (q.x !== c[q.a] || q.y !== c[q.b]) return 0; lik *= P.psychicVats / 3 } }
    for (const r of EARLY) for (const i of seats(r)) turn[r](i)
    for (const i of seats(GUARD)) if (gen) cl[i].x = s[i]; else if (cl[i].x !== (hidden(s[i]) ? GUARD : s[i])) return 0
    return lik
  }
  // Game.post trusts that nothing moved before the Brain Thief. Here it knows the card its victim was dealt.
  post(me, orig, W, truth) {
    if (me < 0 || orig[me] !== THIEF) return super.post(me, orig, W, truth)
    const t = [...truth]; t[me] = { ...truth[me], x: orig[truth[me].a] }; return super.post(me, orig, W, t)
  }
}

/** A deck for the practice games. The Copycat stays out of the counts: no bot claims it. */
export function deck(N, cards) {
  const D = mk(N, cards)
  if (!D.cnt[COPYCAT]) return D
  if (D.cnt[COPYCAT] > 1) throw new Error('two Copycats')
  D.cnt[COPYCAT] = 0
  return { ...D, Game: CopycatGame }
}

const list = (words) => words.split(' ').flatMap((w) => (/^\d/.test(w) ? Array(+w[0]).fill(w.slice(1)) : [w]))
export const CANDIDATES = [
  [4, '2monster copycat thief chief 2crew'], [4, '2monster copycat 2pair chief crew'], [4, '2monster copycat tech chief dragger crew'],
  [5, '2monster copycat tech chief guard 2crew'], [5, '2monster leaver copycat 2pair psychic tech'], [5, '2monster copycat 2pair chief dragger crew'],
  [6, '2monster superfan copycat psychic thief chief 2crew'], [6, '2monster superfan copycat 2pair thief tech chief'],
  [7, '2monster superfan copycat thief tech chief guard 2crew'], [7, '2monster superfan copycat psychic thief tech guard 2crew'], [7, '2monster superfan copycat 2pair thief tech chief guard'],
  [8, '2monster superfan copycat psychic thief tech guard 3crew'], [8, '2monster leaver copycat 2pair psychic thief guard 2crew'],
  [9, '2monster leaver copycat 2pair psychic thief chief 3crew'], [9, '2monster superfan copycat psychic thief tech guard 4crew'], [9, '2monster superfan copycat thief tech guard dragger 4crew'],
  [10, '2monster superfan copycat 2pair psychic thief tech 4crew'], [10, '2monster leaver copycat 2pair psychic thief tech 4crew'],
].map(([n, w]) => [n, list(w)])
