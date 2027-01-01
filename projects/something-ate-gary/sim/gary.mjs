// Practice games for Something Ate Gary: the night, the vote, bots that reason over every deal that fits what was said,
// and liars who learn which lies work. The rules are docs/rules.md; check.mjs plays its games again through the real
// engine. Until 2026-12-31 this was a C++ program (in git: sim/gary.hpp). It gives the same numbers within 2 points, many to the digit; the rest is most likely rounding.

// Same order as ROLES in src/game/roles.ts.
export const CARD = ['monster', 'superfan', 'leaver', 'copycat', 'pair', 'psychic', 'thief', 'tech', 'chief', 'guard', 'dragger', 'crew']
export const [MONSTER, SUPERFAN, LEAVER, COPYCAT, PAIR, PSYCHIC, THIEF, TECH, CHIEF, GUARD, DRAGGER, CREW] = CARD.keys()
export const NR = 12, MX = 10, VATS = 3
export const ACCUSE = NR, FAKE_VATS = NR + 1, SAY_SAW = NR + 2, NA = NR + 3
// How liars lie. Lies 0 to NR-1 mean "I am that card". The others: a Psychic who saw a Monster, a Psychic who saw two
// vats, and the card really seen in the vat. They are learned apart for: a Monster with company, a Monster alone (who
// looked in a vat), a Superfan who sees Monsters, a Superfan who sees none (and so needs somebody else out), the Quitter.
export const PACK = 0, LONE = 1, FAN = 2, FAN_ALONE = 3, QUIT = 4, NK = 5
/** On the monster side: knows the Monsters, wins with them. */
export const bad = (r) => r === MONSTER || r === SUPERFAN
/** Lies when dealt it, and never admits to picking it up: the monster side and the Quitter. */
export const hidden = (r) => r <= LEAVER

export class Rng {
  // Seed x + 1 is seed x one draw later: for a second opinion, take seeds at least 1e9 apart.
  constructor(x = 1) { let s = (BigInt(x) * 0x9E3779B97F4A7C15n + 0x1234567n) & 0xFFFFFFFFFFFFFFFFn; this.h = Number(s >> 32n); this.l = Number(s & 0xFFFFFFFFn); this.H = 0; this.L = 0 }
  mul(bh, bl) {
    const ah = this.H, al = this.L, a0 = al & 0xffff, a1 = al >>> 16, b0 = bl & 0xffff, b1 = bl >>> 16
    const p00 = a0 * b0, p01 = a0 * b1, p10 = a1 * b0, p11 = a1 * b1
    const mid = (p00 >>> 16) + (p01 & 0xffff) + (p10 & 0xffff)
    const lo = ((mid << 16) | (p00 & 0xffff)) >>> 0
    const hi = p11 + (p01 >>> 16) + (p10 >>> 16) + (mid >>> 16)
    this.H = (hi + Math.imul(al, bh) + Math.imul(ah, bl)) >>> 0; this.L = lo
  }
  n() {
    let l = this.l + 0x7F4A7C15, h = this.h + 0x9E3779B9; if (l >= 4294967296) { l -= 4294967296; h++ } h >>>= 0; this.h = h; this.l = l
    this.H = (h ^ (h >>> 30)) >>> 0; this.L = (l ^ ((l >>> 30) | (h << 2))) >>> 0; this.mul(0xBF58476D, 0x1CE4E5B9)
    h = this.H; l = this.L; this.H = (h ^ (h >>> 27)) >>> 0; this.L = (l ^ ((l >>> 27) | (h << 5))) >>> 0; this.mul(0x94D049BB, 0x133111EB)
    h = this.H; l = this.L; this.H = (h ^ (h >>> 31)) >>> 0; this.L = (l ^ ((l >>> 31) | (h << 1))) >>> 0
  }
  i(k) { this.n(); return Math.floor(this.H * k / 4294967296) }
  u() { this.n(); return (this.H * 2097152 + (this.L >>> 11)) * (1 / 9007199254740992) }
}
export function mk(N, l) { const cards = l.map((c) => typeof c === 'string' ? CARD.indexOf(c) : c), cnt = new Array(NR).fill(0); for (const r of cards) cnt[r]++; if (cards.length !== N + 3 || cards.includes(-1)) throw new Error('mix ' + l); return { N, cards, cnt } }
const pop = (x) => { let n = 0; while (x) { x &= x - 1; n++ } return n }
// Every deal that fits what was said: weight, the lone Monster's part of it, cards dealt, cards held, vats, who the
// Monsters are, no Monster at the table, no Superfan at the table.
const CAP = 400000
const HW = new Float64Array(CAP), HL = new Float64Array(CAP), HO = new Int8Array(CAP * MX), HF = new Int8Array(CAP * MX), HV = new Int8Array(CAP * 3), HM = new Int32Array(CAP), HN = new Uint8Array(CAP), HX = new Uint8Array(CAP)
// What a player says: card c, targets a and b, results x and y. A Psychic's b < 0 means "I looked at player a"; b >= 0
// means "I looked in vats a and b". A Clone's a is the player dealt the other one, or -1 for the vats.
const claim = () => ({ c: -1, a: -1, b: -1, x: -1, y: -1 })

/** crew, monster, quit: who wins. The Superfan's lone win counts as the monster side's. The Quitter can win beside others. */
export function judge(N, fin, vote) {
  const c = new Array(N).fill(0), out = new Array(N).fill(false); let m = 0, any = false, mo = false, fan = false, oo = false, qo = false, nd = 0, taken = 0
  for (let i = 0; i < N; i++) if (vote[i] >= 0 && vote[i] !== i) c[vote[i]]++
  for (let i = 0; i < N; i++) m = Math.max(m, c[i])
  for (let i = 0; i < N; i++) out[i] = m >= 2 && c[i] === m
  for (let again = true; again;) { again = false; for (let i = 0; i < N; i++) if (out[i] && fin[i] === DRAGGER && vote[i] >= 0 && vote[i] !== i && !out[vote[i]]) { out[vote[i]] = true; taken++; again = true } }
  for (let i = 0; i < N; i++) { any ||= fin[i] === MONSTER; fan ||= fin[i] === SUPERFAN; if (out[i]) { nd++; mo ||= fin[i] === MONSTER; oo ||= fin[i] !== SUPERFAN; qo ||= fin[i] === LEAVER } }
  return { crew: any ? mo : !oo, monster: any ? !mo && !qo : fan && oo, quit: qo, nd, out, taken, any }
}

export class Game {
  constructor(D, P, g, o = {}) {
    this.D = D; this.P = P; this.g = g; this.noise = o.noise ?? 0; this.confess = o.confess ?? true; this.force = o.force; this.N = D.N
    this.kinds = []; for (let r = 0; r < NR; r++) if (D.cnt[r] && !hidden(r)) this.kinds.push(r)
    this.kindsQ = []; for (let r = 0; r < NR; r++) if (D.cnt[r] && !bad(r)) this.kindsQ.push(r)
    this.order = new Array(MX); this.posn = new Array(MX); this.cl = []; for (let i = 0; i < MX; i++) this.cl.push(claim()); this.conf = new Array(MX).fill(false)
    this.disc = []; this.base = []; for (let i = 0; i < MX; i++) { this.disc.push(new Float64Array(NR)); this.base.push(new Float64Array(NK * 2)) }
    this.left = new Array(NR); this.cur = new Int8Array(MX); this.tr = new Array(MX); this.nH = 0; this.loneVat = this.loneSaw = -1
  }
  // Someone who made up a look, or took a card they won't admit to, names another card for player t: what t already said,
  // or else any card that would be no scandal. A made-up Psychic may name the Quitter; a Brain Thief never does.
  ks(role) { return role === PSYCHIC ? this.kindsQ : this.kinds }
  copies(me, t, role) { const c = this.cl[t].c; return this.posn[t] < this.posn[me] && c !== role && !(role === THIEF && c === LEAVER) }
  fakeP(me, t, role, x) { if (bad(x) || (role === THIEF && x === LEAVER)) return 0; if (this.copies(me, t, role)) return this.cl[t].c === x ? 1 : 0; if (x === role) return 0; const k = this.ks(role); let n = 0; for (const r of k) n += r !== role; return 1 / n }
  fakeDraw(me, t, role) { if (this.copies(me, t, role)) return this.cl[t].c; const k = this.ks(role); let x; do x = k[this.g.i(k.length)]; while (x === role); return x }
  // The night, in the order of docs/rules.md. gen: fill in what each acting player learned. Otherwise: how likely what they
  // said is for this deal, 0 if it can't all be true. `act` marks who tells the truth. Monsters and Superfan only look.
  night(orig, vat0, act, gen, s, c, lik) {
    const { N, cl, P } = this; let pT = -1, pP = -1, pH = -1, pC = -1, pG = -1, a1 = -1, a2 = -1
    for (let i = 0; i < N; i++) { s[i] = orig[i]; if (!act[i]) continue; const r = orig[i]; if (r === THIEF) pH = i; else if (r === PSYCHIC) pP = i; else if (r === TECH) pT = i; else if (r === CHIEF) pC = i; else if (r === GUARD) pG = i; else if (r === PAIR) { if (a1 < 0) a1 = i; else a2 = i } }
    for (let k = 0; k < 3; k++) c[k] = vat0[k]
    if (a1 >= 0) { if (gen) { cl[a1].a = a2; if (a2 >= 0) cl[a2].a = a1 } else if (cl[a1].a !== a2 || (a2 >= 0 && cl[a2].a !== a1)) return 0 }
    if (pP >= 0) { const q = cl[pP]
      if (q.b < 0) { if (gen) q.x = s[q.a]; else if (q.x !== s[q.a]) return 0; lik *= (1 - P.psychicVats) / (N - 1) }
      else { if (gen) { q.x = c[q.a]; q.y = c[q.b] } else if (q.x !== c[q.a] || q.y !== c[q.b]) return 0; lik *= P.psychicVats / 3 } }
    if (pH >= 0) { const q = cl[pH], t = s[pH]; s[pH] = s[q.a]; s[q.a] = t
      if (gen) q.x = s[pH]; else if (!hidden(s[pH])) { if (q.x !== s[pH]) return 0 } else lik *= this.fakeP(pH, q.a, THIEF, q.x)
      lik *= 1 / (N - 1) }
    if (pT >= 0) { const q = cl[pT], t = s[q.a]; s[q.a] = s[q.b]; s[q.b] = t }
    if (pC >= 0) { const q = cl[pC], t = s[pC]; s[pC] = c[q.a]; c[q.a] = t }
    if (pG >= 0) { if (gen) cl[pG].x = s[pG]; else if (cl[pG].x !== (hidden(s[pG]) ? GUARD : s[pG])) return 0 }
    return lik
  }
  other(me, not2 = -1) { let t; do t = this.g.i(this.N); while (t === me || t === not2); return t }
  pick(me, c, vats) {
    switch (c.c) {
      case PSYCHIC: if (vats) { const skip = this.g.i(3); c.a = skip === 0 ? 1 : 0; c.b = skip === 2 ? 1 : 2 } else { c.a = this.other(me); c.b = -1 } break
      case THIEF: c.a = this.other(me); break
      case CHIEF: c.a = this.g.i(3); break
      case TECH: c.a = this.other(me); c.b = this.other(me, c.a); if (c.a > c.b) [c.a, c.b] = [c.b, c.a]
    }
  }
  accusable(me, W) { return this.N - 1 - pop(W & ~(1 << me)) }
  // Claiming a card already fully claimed is a tenth as likely. One Clone is enough: two would have named each other.
  setDisc(me) {
    const d = this.disc[me], { D, N, posn, cl, P } = this
    for (let r = 0; r < NR; r++) { let used = 0; for (let j = 0; j < N; j++) if (posn[j] < posn[me] && cl[j].c === r) used++; d[r] = !D.cnt[r] || bad(r) ? 0 : used >= (r === PAIR ? 1 : D.cnt[r]) ? 0.1 : 1 }
    for (let k = 0; k < NK; k++) { let t = 0; for (let a = 0; a <= FAKE_VATS; a++) if (a !== ACCUSE) t += P.mix[k][a] * d[cardOf(a)]; this.base[me][k * 2] = t; this.base[me][k * 2 + 1] = t + P.mix[k][ACCUSE] * d[PSYCHIC] }
  }
  armW(k, a, me, W, saw) {
    const m = this.P.mix[k][a], d = this.disc[me]
    if (a === SAY_SAW) return k === LONE && !bad(saw) ? m * d[saw] : 0
    if (a === ACCUSE && this.accusable(me, W) <= 0) return 0
    if (a === FAKE_VATS && k === LONE && saw === PSYCHIC) return 0
    return m * d[cardOf(a)]
  }
  norm(k, me, W, saw) {
    let t = this.base[me][k * 2 + (this.accusable(me, W) > 0 ? 1 : 0)]
    if (k === LONE) { if (saw === PSYCHIC) t -= this.P.mix[k][FAKE_VATS] * this.disc[me][PSYCHIC]; t += this.armW(k, SAY_SAW, me, W, saw) }
    return t
  }
  // How likely this claim is from a liar of kind k. It must match lie() exactly, or the bots believe the wrong things.
  // W is who the Monsters are, as far as the liar knows: nothing, for the Quitter.
  lieP(k, me, c, W, sawVat, saw) {
    const { D, N } = this
    if (c.c === PAIR && c.a >= 0) return 0 // a false Clone always says the other one is in the vats
    const a = c.c !== PSYCHIC ? c.c : c.b >= 0 ? FAKE_VATS : c.x === MONSTER ? ACCUSE : PSYCHIC
    let d = 1, w = this.armW(k, a, me, W, saw)
    if (a === ACCUSE) { if (W >> c.a & 1) return 0; d = 1 / Math.max(1, this.accusable(me, W)) }
    else if (a === FAKE_VATS) {
      if (c.x === PSYCHIC || c.y === PSYCHIC) return 0
      if (k === LONE) { let seen, made; if (c.a === sawVat) { seen = c.x; made = c.y } else if (c.b === sawVat) { seen = c.y; made = c.x } else return 0; if (seen !== saw) return 0; d = 0.5 * (D.cnt[made] - (made === saw ? 1 : 0)) / (N + 1) }
      else d = 1 / 3 * D.cnt[c.x] / (N + 2) * (D.cnt[c.y] - (c.x === c.y ? 1 : 0)) / (N + 1)
    } else if (a === PSYCHIC || a === THIEF) d = 1 / (N - 1) * this.fakeP(me, c.a, a, c.x)
    else if (a === GUARD) d = c.x === GUARD ? 1 : 0
    if (a < NR && k === LONE && c.c === saw) w += this.armW(k, SAY_SAW, me, W, saw)
    return w <= 0 || d <= 0 ? 0 : w * d / this.norm(k, me, W, saw)
  }
  lie(k, me, W, sawVat, saw) {
    const { g, D } = this
    const w = new Array(NA); let t = 0, arm = -1; for (let a = 0; a < NA; a++) { w[a] = this.armW(k, a, me, W, saw); t += w[a] }
    if (this.force && this.force[0] === k && w[this.force[1]] > 0) arm = this.force[1]
    else { let u = g.u() * t; for (let a = 0; a < NA; a++) { if (w[a] <= 0) continue; arm = a; u -= w[a]; if (u < 0) break } }
    const c = this.cl[me] = claim(); c.c = arm === SAY_SAW ? saw : cardOf(arm)
    this.pick(me, c, arm === FAKE_VATS)
    if (arm === FAKE_VATS) {
      const draw = (gone) => { const left = []; let n = 0; for (let r = 0; r < NR; r++) { left[r] = r === PSYCHIC ? 0 : D.cnt[r] - (r === gone ? 1 : 0); n += left[r] } let u = g.i(n), r = 0; while (u >= left[r]) u -= left[r++]; return r }
      if (k === LONE) { const v = (sawVat + 1 + g.i(2)) % 3, made = draw(saw); c.a = Math.min(v, sawVat); c.b = Math.max(v, sawVat); c.x = c.a === sawVat ? saw : made; c.y = c.b === sawVat ? saw : made }
      else { c.x = draw(-1); c.y = draw(c.x) }
    } else if (arm === ACCUSE) { while (W >> c.a & 1) c.a = this.other(me); c.x = MONSTER }
    else if (c.c === PSYCHIC || c.c === THIEF) c.x = this.fakeDraw(me, c.a, c.c)
    else if (c.c === GUARD) c.x = GUARD
    return arm
  }
  // Every deal that fits what was said. "I'm the Quitter" is never proof: it is one of the lies.
  build() { this.nH = 0; for (let r = 0; r < NR; r++) this.left[r] = this.D.cnt[r]; for (let i = 0; i < this.N; i++) this.setDisc(i); this.spread(0) }
  put(i, r, truth) { if (this.left[r] <= 0) return; this.left[r]--; this.cur[i] = r; this.tr[i] = truth; this.spread(i + 1); this.left[r]++ }
  spread(i) {
    if (i === this.N) { this.leaf(); return }
    if (!this.conf[i]) { if (this.cl[i].c !== LEAVER) this.put(i, this.cl[i].c, true); this.put(i, SUPERFAN, false); this.put(i, LEAVER, false) }
    this.put(i, MONSTER, false)
  }
  leaf() {
    const { N, cur, tr, left, cl } = this; let W = 0, nm = 0, lone = -1, w = 1
    for (let i = 0; i < N; i++) if (cur[i] === MONSTER) { W |= 1 << i; nm++; lone = i }
    if (nm !== 1) lone = -1
    for (let i = 0; i < N; i++) if (!tr[i] && i !== lone) { w *= cur[i] === LEAVER ? this.lieP(QUIT, i, cl[i], 0, -1, -1) : this.lieP(cur[i] === MONSTER ? PACK : W ? FAN : FAN_ALONE, i, cl[i], W, -1, -1); if (w <= 0) return }
    const v = []; for (let r = 0; r < NR; r++) for (let j = 0; j < left[r]; j++) v.push(r)
    const perms = v[0] === v[1] ? (v[1] === v[2] ? P3 : Paab) : v[1] === v[2] ? Pabb : P6
    for (const p of perms) {
      const vv = [v[p[0]], v[p[1]], v[p[2]]]; let hl = 1
      if (lone >= 0) { hl = 0; for (let k = 0; k < 3; k++) hl += this.lieP(LONE, lone, cl[lone], W, k, vv[k]) / 3; if (hl <= 0) continue }
      const n = this.nH, lik = this.night(cur, vv, tr, false, FS, ES, w * hl); if (!(lik > 0)) continue
      if (n >= CAP) throw new Error('cap'); let none = 1, fl = 1
      for (let i = 0; i < N; i++) { HO[n * MX + i] = cur[i]; HF[n * MX + i] = FS[i]; if (FS[i] === MONSTER) none = 0; if (FS[i] === SUPERFAN) fl = 0 }
      HV[n * 3] = vv[0]; HV[n * 3 + 1] = vv[1]; HV[n * 3 + 2] = vv[2]; HW[n] = lik; HL[n] = hl; HM[n] = W; HN[n] = none; HX[n] = fl; this.nH++
    }
  }
  // What a player (or the whole table, me < 0) should believe. hit[j]: voting j out wins for the crew: j is a Monster, or
  // there is no Monster and j is the Superfan. quiet: throwing nobody out wins. A Superfan with no Monster to protect breaks
  // a quiet vote, so that needs no Monster AND no Superfan at the table. selfBad, selfQuit: what I think I hold.
  post(me, orig, W, truth) {
    const { N } = this, q = { tot: 0, monster: new Float64Array(N), hit: new Float64Array(N), quit: new Float64Array(N), none: 0, quiet: 0, selfBad: 0, selfQuit: 0 }, r = me < 0 ? -1 : orig[me]
    const lone = r === MONSTER && W === (1 << me), n = this.nH
    for (let h = 0; h < n; h++) {
      let w = HW[h]; const o = h * MX
      if (me >= 0) {
        if (HO[o + me] !== r) continue
        if (bad(r) && HM[h] !== W) continue
        if (r === THIEF && HO[o + truth[me].a] !== truth[me].x) continue
        if (r === GUARD && HF[o + me] !== truth[me].x) continue
        if (lone) { if (HV[h * 3 + this.loneVat] !== this.loneSaw) continue; w /= HL[h] }
      }
      q.tot += w; if (HN[h]) { q.none += w; if (HX[h]) q.quiet += w }
      for (let j = 0; j < N; j++) { const f = HF[o + j]; if (f === MONSTER) { q.monster[j] += w; q.hit[j] += w } else if (f === LEAVER) q.quit[j] += w; else if (f === SUPERFAN && HN[h]) q.hit[j] += w }
      if (me >= 0) { const f = HF[o + me]; if (bad(f)) q.selfBad += w; else if (f === LEAVER) q.selfQuit += w }
    }
    if (q.tot > 0) { for (let j = 0; j < N; j++) { q.monster[j] /= q.tot; q.hit[j] /= q.tot; q.quit[j] /= q.tot } q.none /= q.tot; q.quiet /= q.tot; q.selfBad /= q.tot; q.selfQuit /= q.tot }
    return q
  }
  /** Is this very deal, with these cards at the end, on the list? */
  lists(orig, fin) { for (let h = 0; h < this.nH; h++) { let same = true; for (let i = 0; same && i < this.N; i++) same = HO[h * MX + i] === orig[i] && HF[h * MX + i] === fin[i]; if (same) return true } return false }
  gum() { return this.noise > 0 ? -this.noise * Math.log(-Math.log(this.g.u() + 1e-12) + 1e-12) : 0 }
  play() { const c = [...this.D.cards]; for (let i = this.N + 2; i > 0; i--) { const j = this.g.i(i + 1), t = c[i]; c[i] = c[j]; c[j] = t } return this.playDeal(c) }
  playDeal(cards) {
    const { N, g, P, order, posn, conf } = this, orig = new Int8Array(MX), vat = [0, 0, 0], fin = new Int8Array(MX), end = [0, 0, 0], act = new Array(MX).fill(false); let W = 0
    for (let i = 0; i < N; i++) { orig[i] = cards[i]; order[i] = i; if (orig[i] === MONSTER) W |= 1 << i }
    for (let k = 0; k < 3; k++) vat[k] = cards[N + k]
    for (let i = N - 1; i > 0; i--) { const j = g.i(i + 1), t = order[i]; order[i] = order[j]; order[j] = t }
    for (let i = 0; i < N; i++) posn[order[i]] = i
    this.loneVat = this.loneSaw = -1
    for (let i = 0; i < N; i++) {
      conf[i] = false; const c = this.cl[i] = claim(); c.c = orig[i]; act[i] = !hidden(orig[i])
      if (act[i]) this.pick(i, c, orig[i] === PSYCHIC && g.u() < P.psychicVats)
      if (W === (1 << i)) { this.loneVat = g.i(3); this.loneSaw = vat[this.loneVat]; c.a = this.loneVat; c.x = this.loneSaw }
    }
    this.night(orig, vat, act, true, fin, end, 1)
    const truth = []; for (let i = 0; i < N; i++) truth.push({ ...this.cl[i] })
    const arm = new Array(N).fill(-1), kind = new Array(N).fill(-1)
    for (let q = 0; q < N; q++) {
      const i = order[q], r = orig[i]; this.setDisc(i)
      if (r === LEAVER) { kind[i] = QUIT; arm[i] = this.lie(QUIT, i, 0, -1, -1) }
      else if (bad(r)) { const k = r === MONSTER ? (this.loneVat >= 0 ? LONE : PACK) : W ? FAN : FAN_ALONE; kind[i] = k; arm[i] = this.lie(k, i, W, this.loneVat, this.loneSaw) }
      else if (r === THIEF && hidden(truth[i].x)) this.cl[i].x = this.fakeDraw(i, this.cl[i].a, THIEF)
      else if (r === GUARD && hidden(truth[i].x)) this.cl[i].x = GUARD
    }
    this.build(); this.h1 = this.nH
    if (this.confess) {
      let any = false; const nc = new Array(MX).fill(false)
      for (let i = 0; i < N; i++) if (orig[i] === MONSTER) { const q = this.post(i, orig, W, truth); if (q.tot > 0 && q.selfBad + q.selfQuit < 0.5) nc[i] = any = true }
      if (any) { for (let i = 0; i < N; i++) conf[i] = nc[i]; this.build() }
    }
    const pub = this.post(-1, orig, W, truth); let top = 0; for (let j = 0; j < N; j++) top = Math.max(top, pub.hit[j])
    const quiet = pub.quiet >= top, vote = new Array(N)
    for (let i = 0; i < N; i++) {
      let q = this.post(i, orig, W, truth); if (q.tot <= 0) q = pub
      const next = (i + 1) % N; let best = next, bs = -1e9
      // thinks they are the Quitter: stay clear of anybody who might pass them; breaking a quiet vote gains nothing
      if (q.selfQuit > 0.5) { if (!quiet) for (let j = 0; j < N; j++) if (j !== i) { const s = -pub.hit[j] + 1e-6 * j; if (s > bs) { bs = s; best = j } } }
      else if (q.selfBad > 0.5) {
        if (quiet) best = q.none > 0.5 ? (i + 2) % N : next
        else for (let j = 0; j < N; j++) if (j !== i) { let s = pub.hit[j] + 1e-6 * j; if (q.none <= 0.5) { s -= 3 * (q.monster[j] > 0.5 ? 1 : 0) + 0.5 * q.monster[j]; s -= 3 * (q.quit[j] > 0.5 ? 1 : 0) + 0.5 * q.quit[j] } if (s > bs) { bs = s; best = j } }
      } else {
        const h = P.herd, cs = (q.quiet + h * pub.quiet) / (1 + h) + this.gum()
        for (let j = 0; j < N; j++) if (j !== i) { const s = (q.hit[j] + h * pub.hit[j]) / (1 + h) + 1e-6 * j + this.gum(); if (s > bs) { bs = s; best = j } }
        if (cs >= bs) best = next
      }
      vote[i] = best
    }
    const v = judge(N, fin, vote)
    return { v, N, fin, orig, truth, arm, kind, vote, quiet, monsterAtTable: v.any, vat, vatEnd: end, W }
  }
}
export const cardOf = (a) => (a < NR ? a : PSYCHIC)
const P3 = [[0, 1, 2]], Paab = [[0, 1, 2], [0, 2, 1], [2, 0, 1]], Pabb = [[0, 1, 2], [1, 0, 2], [1, 2, 0]], P6 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
const FS = new Int8Array(MX), ES = [0, 0, 0]

export function uniform(D) { const mix = []; for (let k = 0; k < NK; k++) { mix.push(new Float64Array(NA)); for (let a = 0; a < NA; a++) if (a === SAY_SAW ? k === LONE : D.cnt[cardOf(a)] && !bad(cardOf(a))) mix[k][a] = 1 } return { mix, herd: 1, psychicVats: 0.3 } }
export function measure(D, P, n, seed, o) {
  const G = new (D.Game ?? Game)(D, P, new Rng(seed), o), s = { n: 0, crew: 0, monster: 0, nobody: 0, noMonster: 0, held: 0, won: 0, dealtHeld: 0, dealtWon: 0, takenHeld: 0, takenWon: 0, quitOnly: 0, rc: 0, rcOut: 0, drag: 0, dragOut: 0, taken: 0, hyps: 0, quiet: 0 }
  for (let i = 0; i < n; i++) { const r = G.play(), v = r.v; s.n++; s.crew += v.crew; s.monster += v.monster; s.quitOnly += !v.crew && !v.monster && v.quit; s.nobody += !v.crew && !v.monster && !v.quit; s.noMonster += !v.any; s.taken += v.taken > 0; s.hyps += G.h1; s.quiet += r.quiet
    for (let j = 0; j < D.N; j++) { const f = r.fin[j]; if (f === LEAVER) { s.held++; s.won += v.out[j]; if (r.orig[j] === LEAVER) { s.dealtHeld++; s.dealtWon += v.out[j] } else if (r.orig[j] === THIEF) { s.takenHeld++; s.takenWon += v.out[j] } } else if (!hidden(f)) { s.rc++; s.rcOut += v.out[j]; if (f === DRAGGER) { s.drag++; s.dragOut += v.out[j] } } } }
  return s
}
// Self-play. Liars shift weight to the lies that win: for the monster side, that their side wins; for the Quitter, that they
// went out, counting only rounds where they still hold the card. The crew always know the current habits of liars, and tune
// how far to follow the table and how often the Psychic checks vats.
export function train(D, iters, batch, seed) {
  const P = uniform(D), lw = [], on = [], non = []; for (let k = 0; k < NK; k++) { lw.push(new Float64Array(NA)); on.push([]); non.push(0); for (let a = 0; a < NA; a++) { on[k][a] = P.mix[k][a] > 0; non[k] += on[k][a] ? 1 : 0 } for (let a = 0; a < NA; a++) P.mix[k][a] /= non[k] }
  const avg = { mix: P.mix.map(() => new Float64Array(NA)), herd: 0, psychicVats: 0 }; let aw = 0, ah = 0, as = 0; const g = new Rng(seed)
  const hs = [0.3, 1, 3, 10], hv = [0, 0, 0, 0], ss = [0.05, 0.3, 0.6, 0.9], sv = [0, 0, 0, 0]
  const smp = (v) => { const w = []; let t = 0; for (let i = 0; i < 4; i++) t += w[i] = Math.exp(v[i]); let u = g.u() * t; for (let i = 0; i < 4; i++) { u -= w[i]; if (u < 0) return i } return 3 }
  const mean = (v, x) => { let t = 0, m = 0; for (let i = 0; i < 4; i++) { const w = Math.exp(v[i]); t += w; m += w * x[i] } return m / t }
  for (let it = 0; it < iters; it++) {
    const sum = [], cn = []; for (let k = 0; k < NK; k++) { sum.push(new Float64Array(NA)); cn.push(new Float64Array(NA)) } const hu = [0, 0, 0, 0], hc = [0, 0, 0, 0], su = [0, 0, 0, 0], sc = [0, 0, 0, 0]
    const Q = { mix: P.mix, herd: 0, psychicVats: 0 }
    for (let b = 0; b < batch; b++) {
      let hi = smp(hv), si = smp(sv); if (g.u() < .1) hi = g.i(4); if (g.u() < .1) si = g.i(4)
      Q.herd = hs[hi]; Q.psychicVats = ss[si]; const r = new (D.Game ?? Game)(D, Q, g).play(); hu[hi] += r.v.crew; hc[hi]++
      for (let i = 0; i < D.N; i++) if (r.orig[i] === PSYCHIC) { su[si] += r.v.crew; sc[si]++ }
      for (let i = 0; i < D.N; i++) if (r.kind[i] >= 0 && r.arm[i] >= 0) { const k = r.kind[i]; if (k === QUIT) { if (r.fin[i] === LEAVER) { sum[k][r.arm[i]] += r.v.out[i]; cn[k][r.arm[i]]++ } } else { sum[k][r.arm[i]] += r.v.monster; cn[k][r.arm[i]]++ } }
    }
    const eta = 4 / Math.sqrt(1 + it * 0.15)
    for (let k = 0; k < NK; k++) {
      let T = 0, C = 0, mx = -1e9, t = 0; for (let a = 0; a < NA; a++) { T += sum[k][a]; C += cn[k][a] } if (C < 20) continue; const m = T / C
      for (let a = 0; a < NA; a++) if (on[k][a]) { if (cn[k][a] > 0) lw[k][a] += eta * ((sum[k][a] + 5 * m) / (cn[k][a] + 5) - m); mx = Math.max(mx, lw[k][a]) }
      for (let a = 0; a < NA; a++) if (on[k][a]) { lw[k][a] = Math.max(lw[k][a] - mx, -5); t += P.mix[k][a] = Math.exp(lw[k][a]) }
      for (let a = 0; a < NA; a++) if (on[k][a]) P.mix[k][a] = 0.98 * P.mix[k][a] / t + 0.02 / non[k]
    }
    let mh = 0, mc = 0, ms = 0, mcs = 0; for (let i = 0; i < 4; i++) { mh += hu[i]; mc += hc[i]; ms += su[i]; mcs += sc[i] } mh /= mc; if (mcs > 0) ms /= mcs
    for (let i = 0; i < 4; i++) { hv[i] += eta * ((hu[i] + 5 * mh) / (hc[i] + 5) - mh); if (mcs > 0) sv[i] += eta * ((su[i] + 5 * ms) / (sc[i] + 5) - ms) }
    if (it >= Math.floor(iters / 3)) { aw++; for (let k = 0; k < NK; k++) for (let a = 0; a < NA; a++) avg.mix[k][a] += P.mix[k][a]; ah += mean(hv, hs); as += mean(sv, ss) }
  }
  for (const r of avg.mix) for (let a = 0; a < NA; a++) r[a] /= aw
  avg.herd = ah / aw; avg.psychicVats = as / aw; return avg
}
/** Every mix of the first eight cards, in the order sim/results/N.json was made in: the seeds hang on it. */
export function oldMixes(N) { const O = [SUPERFAN, PSYCHIC, THIEF, TECH, CHIEF, GUARD], all = [], mc = N === 10 ? 5 : 4; for (let m = 1; m <= 3; m++) for (let c = 0; c <= mc; c++) for (let b = 0; b < 64; b++) { if (m + c + pop(b) !== N + 3) continue; const d = new Array(m).fill(MONSTER); for (let i = 0; i < 6; i++) if (b >> i & 1) d.push(O[i]); for (let i = 0; i < c; i++) d.push(CREW); all.push(d) } return all }
const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r }
const has = (cards, name) => cards.filter((c) => c === name).length
/** Share of deals where Monsters and the Superfan start with more seats than the crew. The Quitter is not crew. Exact, from the counts. */
export function outnumbered(N, cards) {
  const foes = has(cards, 'monster') + has(cards, 'superfan'), quit = has(cards, 'leaver'), crew = N + 3 - foes - quit
  let p = 0
  for (let b = 0; b <= foes; b++) for (let q = 0; q <= quit; q++) if (b > N - b - q) p += choose(foes, b) * choose(quit, q) * choose(crew, N - b - q) / choose(N + 3, N)
  return p
}
/** Share of deals where no player gets a Monster. */
export const noMonsterDealt = (N, cards) => choose(N + 3 - has(cards, 'monster'), N) / choose(N + 3, N)

/** The same at the end of the night, when the Chief may have brought one up from a vat, or put the last one in. Played, not worked out. */
export function noMonsterAtEnd(N, cards, games = 20000) {
  const D = mk(N, cards), g = new Rng(3), G = new Game(D, uniform(D), g), orig = new Int8Array(MX), fin = new Int8Array(MX), act = new Array(MX).fill(false)
  let none = 0
  for (let k = 0; k < games; k++) {
    const c = [...D.cards]
    for (let i = N + 2; i > 0; i--) { const j = g.i(i + 1), t = c[i]; c[i] = c[j]; c[j] = t }
    for (let i = 0; i < N; i++) { orig[i] = c[i]; act[i] = !hidden(c[i]); G.cl[i] = claim(); G.cl[i].c = c[i]; if (act[i]) G.pick(i, G.cl[i], false) }
    G.night(orig, c.slice(N), act, true, fin, [0, 0, 0], 1)
    none += !fin.subarray(0, N).includes(MONSTER)
  }
  return none / games
}
/** Which step of 10 points a share falls in. Many small tables sit right on a step, so luck must not decide it. */
export const stepOf = (share) => Math.floor((share + 0.005) * 10)

/**
 * Chance that a player seen tapping one vat was dealt a Monster. A Monster on its own always taps one; so does the Chief,
 * and a sleeper now and then. With no Chief and few sleepers, that tap would tell the neighbors. Exact, from the counts.
 */
export function vatTell(cards) {
  const asking = ['monster', 'psychic', 'thief', 'tech', 'chief'].filter((c) => has(cards, c)), monsters = has(cards, 'monster')
  const oneVat = asking.filter((c) => c === 'monster' || c === 'chief').length / asking.length // of the harmless questions
  let alone = 1
  for (let i = 0; i < cards.length - 4; i++) alone *= (cards.length - monsters - i) / (cards.length - 1 - i)
  const sleepers = cards.length - asking.reduce((n, c) => n + has(cards, c), 0)
  const fromMonsters = monsters * (alone + (1 - alone) * oneVat)
  return fromMonsters / (fromMonsters + has(cards, 'chief') + sleepers * oneVat)
}
/** The most any mix reached before the newest cards. */
const MOST_TOLD = 0.55

export const NEWEST = ['leaver', 'pair', 'dragger']
/** Every mix with one or two of the newest characters that keeps to plan 005's table limits, by name. */
export function newMixes(N) {
  const old = ['superfan', 'psychic', 'thief', 'tech', 'chief', 'guard'], all = []
  for (let m = 1; m <= 3; m++) for (let c = 0; c <= (N === 10 ? 5 : 4); c++) for (let bits = 0; bits < 64; bits++) for (let nb = 1; nb < 7; nb++) {
    const powers = old.filter((_, i) => bits >> i & 1), newest = NEWEST.filter((_, i) => nb >> i & 1)
    const cards = [...Array(m).fill('monster'), ...powers, ...newest.flatMap((x) => (x === 'pair' ? [x, x] : [x])), ...Array(c).fill('crew')]
    if (cards.length !== N + 3 || new Set(cards).size > 8) continue
    if (powers.includes('guard') && !powers.includes('thief') && !powers.includes('tech')) continue
    if (outnumbered(N, cards) > 0.2 + 1e-9 || noMonsterDealt(N, cards) > 0.2 + 1e-9 || vatTell(cards) > MOST_TOLD) continue
    all.push(cards.sort((a, b) => CARD.indexOf(a) - CARD.indexOf(b)))
  }
  return all
}
const between = (x, least, most) => x >= least && x <= most
/** Plan 005's limits, for bots that are trained and for the same ones voting sloppily. `slack` widens them, to pick what deserves a longer look. Whoever
 * holds the Quitter must go out at least as often as somebody with a crew card, or wanting to go is worth nothing. */
export function passes(trained, sloppy, slack = 0) {
  return [[trained, 0.25], [sloppy, 0.3]].every(([s, monsterLeast]) =>
    between(s.crew, 0.4 - slack, 0.6 + slack) && s.monster >= monsterLeast - slack &&
    (s.quitterWins === undefined || (between(s.quitterWins, 0.1 - slack, 0.5 + slack) && s.quitterWins >= s.crewOut - slack)))
}
export const lies = (P, k) => [...P.mix[k]].map((x, a) => [x, a]).filter(([x]) => x > .04).sort((a, b) => b[0] - a[0]).map(([x, a]) => `${a === ACCUSE ? 'accuse' : a === FAKE_VATS ? 'vats' : a === SAY_SAW ? 'cardItSaw' : CARD[a]} ${x.toFixed(2)}`).join(', ')
